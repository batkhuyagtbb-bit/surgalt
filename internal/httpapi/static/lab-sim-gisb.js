/* surgalt.mn — лабораторийн хөдөлгүүр «gisb»: GIS-ийн орон зайн шинжилгээ (салбар gislab). SGGeoKit дээр; SGGeoData ашиглахгүй —
   хот, зам, гол, худаг, дүүрэг, газрын гадарга бүгд seed-ээр үүсгэсэн ЗОХИОМОЛ сургалтын өгөгдөл (орон нутгийн тэгш өнцөгт координат, м: x — зүүн, y — хойд).
   3D тайз: зохиомол DEM гадарга (шинжилгээний зураг гадаргад наагдана) + 3D хот (барилга, өндөр = давхар) + G.board газрын зураг/хүснэгт.
   sjoin    — орон зайн нэгтгэл: цэгийг полигонд тоолох (нийлбэр, дундаж, нягт), хамгийн ойрын объектын атрибут, зайн доторх нэгтгэл (нэгээс олон).
   buffer   — тогтмол ба атрибутаар хувьсах буфер, олон цагираг, нэгтгэсэн/салангид (давхцал), тойргийн ойролцооллын алдаа, хамгаалалтын бүсэд орсон объект.
   overlay  — вектор давхцуулалт (огтлолцол, нэгдэл, ялгавар, адилтгал, тэгш хэмт ялгавар; талбайн тэнцэл) ба олон шалгуурт жинлэсэн давхцуулалт (тохиромж).
   network  — замын сүлжээний граф: Дийкстра (зай/цаг), гүүр хаах, үйлчилгээний бүс, хамгийн ойрын байгууламж (тойруу коэффициент), олон зогсоолтой маршрут.
   auto     — загвар бүтээгч: хэрэгслийн гинж (сонгох → буфер → хасах → талбайн шүүлт)-ийг угсарч шалгах, дүүрэг бүрт багцаар, параметрийн цувааар ажиллуулах.
   py       — Python хэлбэрийн жижиг скрипт (for, if, read, select, buffer, within, near, show): өөрийн задлагч ба тайлбарлагч (eval-гүй, алхмын хязгаартай),
              алдааг мөрийн дугаартай харуулна. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE; if (!KIT || !BIZ || !T) return;
const { clamp, nf, nfi, pack, seed0, tx, esc } = KIT, { rx, hash } = BIZ;
const { terrain, grid, gstats, slope, edt, noise, lut, h2r, cmap, cmapHex, legendBar, textFit, catPal } = GK;
const TAU = Math.PI * 2, D2R = Math.PI / 180;

/* ======================= нийтлэг туслах ======================= */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const MONO = (px, w = 600) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
const EXT = [0, 0, 1920, 1200], CELL = 15, GW = 129, GH = 81; // зохиомол газар 1.92 × 1.2 км, DEM 15 м
const ha = (m2) => m2 / 1e4;

/* ---------- хавтгай геометр (м) — kit-ийн pip/polyArea нь бөмбөрцгийнх тул энд хавтгай томьёо ---------- */
const area2 = (r) => { let s = 0; for (let i = 0, n = r.length; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const parea = (r) => Math.abs(area2(r));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function segPt(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1) : 0; return [a[0] + dx * t, a[1] + dy * t]; }
const segD = (p, a, b) => dist(p, segPt(p, a, b));
function segX(a, b, c, d) {
  const r0 = b[0] - a[0], r1 = b[1] - a[1], s0 = d[0] - c[0], s1 = d[1] - c[1], den = r0 * s1 - r1 * s0; if (Math.abs(den) < 1e-12) return false;
  const t = ((c[0] - a[0]) * s1 - (c[1] - a[1]) * s0) / den, u = ((c[0] - a[0]) * r1 - (c[1] - a[1]) * r0) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}
function inPoly(p, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j];
  if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function lineDist(p, l) { let d = Infinity; for (let s = 0; s < l.length - 1; s++) d = Math.min(d, segD(p, l[s], l[s + 1])); return d; }
const cen = (r) => { let a = 0, x = 0, y = 0; for (let i = 0, n = r.length; i < n; i++) { const p = r[i], q = r[(i + 1) % n], c = p[0] * q[1] - q[0] * p[1]; a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; }
  return Math.abs(a) < 1e-9 ? r[0].slice() : [x / (3 * a), y / (3 * a)]; };
// Сазерленд–Ходжман: a→b векторын ЗҮҮН талыг үлдээнэ (цагийн зүүний эсрэг полигоны дотор)
function clipHalf(poly, a, b) {
  const out = [], n = poly.length, side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  for (let i = 0; i < n; i++) { const P = poly[i], Q = poly[(i + 1) % n], sp = side(P), sq = side(Q);
    if (sp >= 0) out.push(P); if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); } }
  return out;
}
const clipConvex = (poly, clip) => { let o = poly; for (let i = 0; i < clip.length && o.length >= 3; i++) o = clipHalf(o, clip[i], clip[(i + 1) % clip.length]); return o.length >= 3 && parea(o) > 0.5 ? o : null; };
function eraseConvex(poly, clip) { // poly − clip (гүдгэр) → гүдгэр хэсгүүд
  const out = []; let rest = poly;
  for (let i = 0; i < clip.length && rest.length >= 3; i++) { const a = clip[i], b = clip[(i + 1) % clip.length], o = clipHalf(rest, b, a); if (o.length >= 3 && parea(o) > 0.5) out.push(o); rest = clipHalf(rest, a, b); }
  return out;
}
const eraseAll = (pieces, clips) => { let o = pieces; for (const c of clips) o = o.flatMap((p) => eraseConvex(p, c)); return o; };

/* ---------- канвас ---------- */
function frame(ext, x, y, w, h, pad = 10) {
  const s = Math.min((w - 2 * pad) / (ext[2] - ext[0]), (h - 2 * pad) / (ext[3] - ext[1])), ox = x + (w - (ext[2] - ext[0]) * s) / 2, oy = y + (h - (ext[3] - ext[1]) * s) / 2;
  return { s, ext, x, y, w, h, ox, oy, W: (ext[2] - ext[0]) * s, H: (ext[3] - ext[1]) * s, X: (v) => ox + (v - ext[0]) * s, Y: (v) => oy + (ext[3] - v) * s };
}
const ringP = (c, F, r) => { r.forEach((p, i) => (i ? c.lineTo(F.X(p[0]), F.Y(p[1])) : c.moveTo(F.X(p[0]), F.Y(p[1])))); c.closePath(); };
function fillR(c, F, r, fill, stroke, lw = 1, dash) { if (!r || r.length < 3) return; c.beginPath(); ringP(c, F, r); if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = "round"; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); } }
function strokeL(c, F, l, color, lw = 2, dash) { if (!l || l.length < 2) return; c.beginPath(); l.forEach((p, i) => (i ? c.lineTo(F.X(p[0]), F.Y(p[1])) : c.moveTo(F.X(p[0]), F.Y(p[1]))));
  c.strokeStyle = color; c.lineWidth = lw; c.lineJoin = c.lineCap = "round"; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }
function dot(c, x, y, r, fill, stroke = "#ffffff", lw = 1.5) { c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
function circ(c, F, p, r, fill, stroke, lw = 1) { c.beginPath(); c.arc(F.X(p[0]), F.Y(p[1]), Math.max(0.5, r * F.s), 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
function tri(c, x, y, r, fill) { c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y + r * 0.8); c.lineTo(x - r, y + r * 0.8); c.closePath(); c.fillStyle = fill; c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 1.4;
  c.stroke(); }
function sbar(c, F, x, y, ink = "#0f172a", frac = 0.24) {
  const want = F.W * frac / F.s, m = 10 ** Math.floor(Math.log10(Math.max(want, 1e-6))), r = want / m, v = (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * m, L1 = v * F.s;
  for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? "#ffffff" : "#1f2937"; c.fillRect(x + L1 * k / 4, y, L1 / 4, 6); } c.strokeStyle = "#1f2937"; c.lineWidth = 1; c.strokeRect(x, y, L1, 6);
  tx(c, v >= 1000 ? nf(v / 1000) + " км" : nf(v) + " м", x + L1 + 6, y + 3, { s: 12, w: 700, c: ink, halo: "rgba(255,255,255,.85)" });
}
function north(c, x, y, s = 1) { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(0, -12 * s); c.lineTo(6 * s, 7 * s); c.lineTo(0, 3 * s); c.lineTo(-6 * s, 7 * s); c.closePath();
  c.fillStyle = "#0f172a"; c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 1.2; c.stroke(); tx(c, "Х", 0, -19 * s, { s: 11 * s, w: 800, a: "center", halo: "#fff" }); c.restore(); }
function box(c, x, y, w, h, ttl, o = {}) { c.fillStyle = o.bg || "#ffffff"; c.fillRect(x, y, w, h); c.strokeStyle = o.line || "#cbd5e1"; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (ttl) { c.fillStyle = o.hd || "#f1f5f9"; c.fillRect(x + 1, y + 1, w - 2, 26); tx(c, ttl, x + 9, y + 14, { s: 14, w: 800, c: o.hc || "#0f172a", max: w - 18 }); return y + 40; } return y + 12; }
function lns(c, L0, x, y, w, lh = 20, s = 14) { for (const q of L0) { if (!q) { y += lh * 0.5; continue; } const [t, col, wt] = Array.isArray(q) ? q : [q];
  tx(c, t, x, y, { s, w: wt || 600, c: col || "#1e293b", max: w }); y += lh; } return y; }
function title(c, W, t, sub) { c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 34); tx(c, t, 12, 17, { s: 17, w: 800, c: "#f8fafc", max: W * 0.6 });
  if (sub) tx(c, sub, W - 12, 17, { s: 13, w: 600, c: "#cbd5e1", a: "right", max: W * 0.38 }); }
function wrapT(c, s, x, y, w, lh, o = {}) { c.font = FNT(o.s || 13, o.w || 600); const words = String(s).split(" "); let ln = ""; c.fillStyle = o.c || "#1e293b"; c.textAlign = "left"; c.textBaseline = "middle";
  for (const wd of words) { const t = ln ? ln + " " + wd : wd; if (c.measureText(t).width > w && ln) { c.fillText(ln, x, y); y += lh; ln = wd; } else ln = t; } if (ln) { c.fillText(ln, x, y); y += lh; } return y; }
function hbars(c, x, y, w, h, items, o = {}) { // хэвтээ багана [нэр, утга, өнгө]
  const n = items.length || 1, bh = Math.min(22, (h - 4) / n), mx = Math.max(1e-9, ...items.map((q) => q[1])), lw = o.lw || 118;
  items.forEach(([t, v, col], k) => { const yy = y + k * bh; tx(c, t, x, yy + bh / 2, { s: 12, w: 700, max: lw - 6 }); c.fillStyle = col; c.fillRect(x + lw, yy + 3, Math.max(1, (w - lw - 58) * v / mx), bh - 6);
    tx(c, o.fmt ? o.fmt(v) : nf(v), x + lw + Math.max(1, (w - lw - 58) * v / mx) + 5, yy + bh / 2, { s: 12, w: 700, c: "#334155" }); });
}

/* ======================= зохиомол хот (seed) ======================= */
const DNM = ["Алтай", "Гэрэлт", "Хангай", "Тулга", "Өргөө", "Шонхор"]; // зохиомол дүүргийн нэр
const BTN = ["Орон сууц", "Хувийн сууц", "Оффис", "Худалдаа"], BTC = ["#94a3b8", "#d6b38a", "#60a5fa", "#f472b6"];
const LCN = ["Ус", "Ой", "Бэлчээр", "Тариалан", "Суурьшил"], LCC = ["#93c5fd", "#a3cf96", "#e3edc4", "#f3e3a2", "#e5ded6"], LCR = LCC.map(h2r);
const SPD = [50, 35, 20], RCN = ["Төв зам", "Туслах зам", "Гудамж"]; // км/ц — сургалтын утга
const SRC = [["Шатахуун станц", 100], ["Үйлдвэр", 250], ["Хогийн цэг", 400]]; // нөлөөллийн зай, м — сургалтын утга
const WC = new Map();
const toIJ = (x, y) => [clamp(Math.round(x / CELL), 0, GW - 1), clamp(Math.round((EXT[3] - y) / CELL), 0, GH - 1)];
function rastL(m, pts, step = 6) { for (let s = 0; s < pts.length - 1; s++) { const a = pts[s], b = pts[s + 1], n = Math.max(1, Math.ceil(dist(a, b) / step));
  for (let k = 0; k <= n; k++) { const [i, j] = toIJ(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); m[j * GW + i] = 1; } } }
function world(seed) {
  let W = WC.get(seed); if (W) return W;
  const R = rx(hash(seed, "gisb")), ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const XS = [0, 640, 1280, 1920], YS = [0, 600, 1200];
  const C = YS.map((y, b) => XS.map((x, a) => [x + (a % 3 ? (R() - 0.5) * 180 : 0), y + (b === 1 ? (R() - 0.5) * 160 : 0)]));
  const dis = []; for (let b = 0; b < 2; b++) for (let a = 0; a < 3; a++) dis.push({ id: dis.length, name: DNM[dis.length], r: [C[b][a], C[b][a + 1], C[b + 1][a + 1], C[b + 1][a]] });
  const ph = R() * TAU, river = []; for (let x = 0; x <= 1920; x += 60) river.push([x, 376 + 40 * Math.sin(x / 290 + ph) + 13 * Math.sin(x / 97 + 2 * ph)]);
  const ry = (x) => { const k = clamp(Math.floor(x / 60), 0, river.length - 2), t = (x - river[k][0]) / 60; return river[k][1] + (river[k + 1][1] - river[k][1]) * t; };
  // замын сүлжээ: 9 × 6 зангилаа, гол дээр 3 гүүр
  const NX = 9, NY = 6, nodes = [];
  for (let b = 0; b < NY; b++) for (let a = 0; a < NX; a++) nodes.push([40 + a * 230 + (a % 8 ? (R() - 0.5) * 70 : 0), 50 + b * 220 + (R() - 0.5) * 56]);
  const cls = (a0, b0, a1, b1) => ((b0 === b1 && b0 === 3) || (a0 === a1 && a0 === 4) ? 0 : (b0 === b1 && b0 === 1) || (a0 === a1 && (a0 === 1 || a0 === 7)) ? 1 : 2);
  const br = [ri(1, 2), 4, ri(6, 7)], E = [], drop = [];
  const add = (u, v, c, b) => E.push({ u, v, c, br: !!b, len: dist(nodes[u], nodes[v]) });
  for (let b = 0; b < NY; b++) for (let a = 0; a < NX; a++) {
    const u = b * NX + a;
    if (a < NX - 1) { const c = cls(a, b, a + 1, b); if (c === 2 && R() < 0.1) drop.push([u, u + 1, c]); else add(u, u + 1, c); }
    if (b < NY - 1) { const c = cls(a, b, a, b + 1); if (b === 1) { if (br.includes(a)) add(u, u + NX, c, 1); } else if (c === 2 && R() < 0.1) drop.push([u, u + NX, c]); else add(u, u + NX, c); }
  }
  for (let k = 0; k < 5; k++) { let b = ri(0, NY - 2); if (b === 1) b = 3; const a = ri(0, NX - 2), u = b * NX + a; if (!E.some((e) => e.u === u && e.v === u + NX + 1)) add(u, u + NX + 1, 2); }
  const conn = () => { const adj = nodes.map(() => []); for (const e of E) { adj[e.u].push(e.v); adj[e.v].push(e.u); } const seen = new Uint8Array(nodes.length), q = [0]; seen[0] = 1;
    while (q.length) { const u = q.pop(); for (const v of adj[u]) if (!seen[v]) { seen[v] = 1; q.push(v); } } return seen.every(Boolean); };
  if (!conn()) for (const d of drop) add(d[0], d[1], d[2]);
  // барилга: зам дагуу, төв рүү нягт
  const cx = 700 + R() * 520, cy = 560 + R() * 260, bld = []; let guard = 0;
  while (bld.length < 150 && guard++ < 8000) {
    const e = E[Math.floor(R() * E.length)], A = nodes[e.u], B = nodes[e.v], t = 0.14 + 0.72 * R(), sd = R() < 0.5 ? -1 : 1, off = 24 + 24 * R(), L1 = e.len || 1;
    const p = [A[0] + (B[0] - A[0]) * t - (B[1] - A[1]) / L1 * off * sd, A[1] + (B[1] - A[1]) * t + (B[0] - A[0]) / L1 * off * sd];
    if (p[0] < 25 || p[0] > 1895 || p[1] < 25 || p[1] > 1175 || Math.abs(p[1] - ry(p[0])) < 50 || R() > Math.exp(-dist(p, [cx, cy]) / 700) + 0.18) continue;
    if (bld.some((q) => dist(q.p, p) < 26)) continue;
    const ty = R() < 0.45 ? 0 : R() < 0.55 ? 1 : R() < 0.6 ? 2 : 3, fl = ty === 0 ? ri(5, 16) : ty === 1 ? ri(1, 2) : ty === 2 ? ri(3, 12) : ri(1, 4);
    bld.push({ id: bld.length + 1, p, ty, fl, pop: ty === 0 ? fl * ri(5, 9) : ty === 1 ? ri(3, 7) : 0, d: Math.max(0, dis.findIndex((d) => inPoly(p, d.r))) });
  }
  // байгууламж: хамгийн алс цэгийн түүвэр (зангилаан дээр)
  const far = (n, used) => { const out = []; let u = ri(0, nodes.length - 1); while (used.has(u)) u = (u + 7) % nodes.length;
    while (out.length < n) { out.push(u); used.add(u); let best = -1, bd = -1; nodes.forEach((p, v) => { if (used.has(v)) return; const d = Math.min(...out.map((w) => dist(p, nodes[w]))) * (0.75 + 0.5 * R());
      if (d > bd) { bd = d; best = v; } }); u = best; }
    return out; };
  const used = new Set(), sch = far(6, used).map((v, k) => ({ id: k, name: `${k + 1}-р сургууль`, node: v, p: nodes[v].slice(), cap: ri(6, 16) * 100 }));
  const cli = far(4, used).map((v, k) => ({ id: k, name: `Эрүүл мэндийн төв ${k + 1}`, node: v, p: nodes[v].slice() }));
  const wells = []; guard = 0;
  while (wells.length < 9 && guard++ < 3000) { const x = 120 + R() * 1680, y = ry(x) + (R() < 0.5 ? -1 : 1) * (110 + R() * 300); const p = [x, y];
    if (y < 40 || y > 1160 || wells.some((w) => dist(w.p, p) < 150) || bld.some((b) => dist(b.p, p) < 30)) continue; const q = ri(2, 16); wells.push({ id: wells.length + 1, name: `Х-${wells.length + 1}`, p, q,
      r: 30 + 5 * q }); }
  const srcs = []; guard = 0;
  while (srcs.length < 6 && guard++ < 3000) { const p = [100 + R() * 1720, 80 + R() * 1040]; if (Math.abs(p[1] - ry(p[0])) < 80 || srcs.some((s) => dist(s.p, p) < 260)) continue;
    const ty = srcs.length % 3; srcs.push({ id: srcs.length + 1, name: SRC[ty][0], ty, p, r: SRC[ty][1] }); }
  // бүс: үерийн (голын дагуу 6 өнцөгт) ба хамгаалалттай (5 өнцөгт) — хоёулаа гүдгэр, давхцахгүй
  const x0 = 220 + R() * 260, x1 = x0 + 760; let ymn = 1e9, ymx = -1e9; for (let x = x0; x <= x1; x += 20) { ymn = Math.min(ymn, ry(x)); ymx = Math.max(ymx, ry(x)); }
  const ylo = ymn - 115, yhi = ymx + 115, ym = (ylo + yhi) / 2;
  const flood = [[x0, ym], [x0 + 150, ylo], [x1 - 150, ylo], [x1, ym], [x1 - 150, yhi], [x0 + 150, yhi]];
  const pc = [1560 + (R() - 0.5) * 120, 930 + (R() - 0.5) * 90], prot = Array.from({ length: 5 }, (_, k) => { const a = k * TAU / 5 + R() * 0.4; return [pc[0] + 210 * Math.cos(a), pc[1] + 190 * Math.sin(a)]; });
  const rect = (c0, w, h, a) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [c0[0] + x * Math.cos(a) - y * Math.sin(a), c0[1] + x * Math.sin(a) + y * Math.cos(a)]);
  const rot = () => (R() - 0.5) * 0.4;
  const par = [rect([x0 + 210, yhi - 20], 300, 230, rot()), rect([x1 - 70, ym + 10], 250, 300, rot()), rect([pc[0] - 190, pc[1] - 140], 320, 250, rot()), rect([880 + R() * 120, 960], 280, 220, rot())]
    .map((r, k) => ({ id: k + 1, name: `Талбай ${k + 1}`, own: ["Иргэн", "ААН", "Төр", "ААН"][k], r }));
  // растерууд: DEM (голын хөндийтэй), зам ба гол хүртэлх зай, налуу, газрын бүрхэвч
  const rm = new Uint8Array(GW * GH), vm = new Uint8Array(GW * GH); for (const e of E) rastL(rm, [nodes[e.u], nodes[e.v]]); rastL(vm, river);
  const dRoad = edt(rm, GW, GH, CELL), dRiv = edt(vm, GW, GH, CELL);
  const t = terrain(seed, { n: GW, kind: "hill", relief: 55, cell: CELL }), j0 = (t.h - GH) >> 1, dem = grid(GW, GH, 0, CELL); dem.a.set(t.a.subarray(j0 * GW, (j0 + GH) * GW));
  for (let k = 0; k < GW * GH; k++) dem.a[k] -= 26 * Math.exp(-((dRiv.a[k] / 170) ** 2));
  const slp = slope(dem), N = noise(hash(seed, "lc")), lc = grid(GW, GH, 2, CELL), bd = new Float32Array(GW * GH);
  for (const b of bld) { const [i, j] = toIJ(b.p[0], b.p[1]); for (let dj = -4; dj <= 4; dj++) for (let di = -4; di <= 4; di++) { const ii = i + di, jj = j + dj;
    if (ii >= 0 && jj >= 0 && ii < GW && jj < GH && di * di + dj * dj <= 16) bd[jj * GW + ii]++; } }
  for (let j = 0, k = 0; j < GH; j++) for (let i = 0; i < GW; i++, k++) { const x = i * CELL, y = EXT[3] - j * CELL, n = N.fbm(x / 600, y / 600, { oct: 4 });
    lc.a[k] = dRiv.a[k] < 16 ? 0 : bd[k] >= 2 ? 4 : inPoly([x, y], prot) || n > 0.3 ? 1 : n < -0.12 ? 3 : 2; }
  const lcCv = document.createElement("canvas"); lcCv.width = GW; lcCv.height = GH; { const c = lcCv.getContext("2d"), im = c.createImageData(GW, GH);
    for (let k = 0; k < GW * GH; k++) { const q = LCR[lc.a[k]] || LCR[2]; im.data[k * 4] = q[0]; im.data[k * 4 + 1] = q[1]; im.data[k * 4 + 2] = q[2]; im.data[k * 4 + 3] = 255; } c.putImageData(im, 0, 0); }
  W = { seed, dis, river, nodes, E, bld, sch, cli, wells, srcs, flood, prot, par, dem, slp, dRoad, dRiv, lc, lcCv, ry };
  WC.set(seed, W); if (WC.size > 4) WC.delete(WC.keys().next().value); return W;
}
// суурь зураг: бүрхэвч, (дүүрэг), гол, зам; k — шугамын зузааны масштаб
function drawBase(c, F, W, k = 1, o = {}) {
  c.imageSmoothingEnabled = true; c.drawImage(W.lcCv, F.ox, F.oy, F.W, F.H);
  if (o.dis) for (const d of W.dis) fillR(c, F, d.r, null, "rgba(91,33,182,.6)", 1.6 * k, [6 * k, 4 * k]);
  strokeL(c, F, W.river, "#2563eb", 8 * k);
  for (const e of W.E) strokeL(c, F, [W.nodes[e.u], W.nodes[e.v]], "#57534e", [7, 5.5, 4][e.c] * k);
  for (const e of W.E) strokeL(c, F, [W.nodes[e.u], W.nodes[e.v]], e.c === 0 ? "#fde68a" : "#fafaf9", [4, 3, 2][e.c] * k);
}

/* ---------- 3D тайз: DEM гадарга + 3D хот + самбар ---------- */
// өргөн дэлгэц: самбар зүүн, гадарга баруун; нарийн (≤ 560 px): гадарга ард, самбар урд (бараг хэвтээ) — босоо дэлгэцэд томоор
const LAYS = { w: { sz: 5.8, tat: [3.2, 0, -0.35], brd: { w: 6.9, at: [-3.3, 0, 1.55] } }, s: { sz: 5.4, tat: [0, 0, -1.75], brd: { w: 5.8, at: [0, 0, 3.35], tilt: -1.3 } } };
const lay = (K) => (K.small ? LAYS.s : LAYS.w);
const LEL = lut("elev"), hyp = (lo, rng) => (z) => { const q = Math.round(clamp((z - lo) / (rng || 1), 0, 1) * 150 + 20) * 3; return [LEL[q], LEL[q + 1], LEL[q + 2]]; };
const camView = (K, n = 0) => (K.small ? K.view({ w: 6.3, h: 7.2 + n * 0.35, target: [0, 0.45 + n * 0.2, 0.05], dir: [0, 1.2, 1] })
  : K.view({ w: 13.0, h: 6 + n * 0.5, target: [-0.3, 0.6 + n * 0.24, 0], dir: [0, 0.85, 1] }));
function mkScene(X, K, G, o = {}) {
  const cw = G.low ? 768 : 1152, ch = Math.round(cw * 0.625), cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
  const S = { cv, ctx: cv.getContext("2d"), F: frame(EXT, 0, 0, cw, ch, 0), k: cw / 1152, T: null, W: null, city: null, marks: [] };
  const LY = lay(K), SZ = LY.sz, TAT = LY.tat; S.sz = SZ; S.tat = TAT;
  S.brd = G.board(1024, 640, { ...LY.brd, title: o.title || "Газрын зураг" });
  const cg = new T.Group(); K.root.add(cg); const NB = 160;
  const ij = (x, y) => [clamp(x / CELL, 0, GW - 1), clamp((EXT[3] - y) / CELL, 0, GH - 1)];
  S.w3 = (x, y, lift = 0) => { const [i, j] = ij(x, y); return S.T.c2w(i, j, lift); };
  S.ij = ij;
  S.build = (W) => {
    S.W = W; const s = gstats(W.dem);
    if (!S.T) { S.T = G.terrain(W.dem, { size: SZ, hx: 2.4, at: TAT, color: hyp(s.min, s.max - s.min), lift: 0.22, tag: o.tag || "Зохиомол газрын гадарга (DEM)",
        pick: o.pick ? (i, j) => o.pick(i * CELL, EXT[3] - j * CELL) : null });
      S.city = G.city(Array.from({ length: NB }, () => ({ x: TAT[0], z: TAT[2], w: 1e-4, d: 1e-4, h: 1e-4 })), { parent: cg }); X.tag(S.city.g.children[0], "3D хот — барилга (өндөр = давхар)"); }
    else S.T.set(W.dem, { rebase: true });
    const gy = W.bld.map((b) => S.w3(b.p[0], b.p[1]).y), base = Math.min(...gy) - 0.01; cg.position.y = base;
    for (let i = 0; i < NB; i++) { const b = W.bld[i]; if (!b) { S.city.set(i, { x: TAT[0], z: TAT[2], w: 1e-4, d: 1e-4, h: 1e-4 }); continue; } const p = S.w3(b.p[0], b.p[1]), f = b.ty === 1 ? 0.055 : 0.075;
      S.city.set(i, { x: p.x, z: p.z, w: f, d: f * (0.8 + (b.id % 3) * 0.15), h: gy[i] - base + 0.025 + b.fl * 0.013, c: BTC[b.ty] }); }
    for (const q of S.marks) { const [i, j] = ij(q.x, q.y); S.T.place(q.m, i, j); }
  };
  S.color = (i, c) => { if (S.W && S.W.bld[i]) S.city.set(i, { c }); };
  S.mark = (x, y, col, s = 1) => { const [i, j] = ij(x, y), m = S.T.mark(i, j, col, s), q = { m, x, y }; S.marks.push(q); return q; };
  S.move = (q, x, y) => { q.x = x; q.y = y; const [i, j] = ij(x, y); S.T.place(q.m, i, j); };
  S.paint = (fn, base = {}) => { const c = S.ctx; c.fillStyle = "#e7e5e4"; c.fillRect(0, 0, cw, ch); drawBase(c, S.F, S.W, S.k, base); try { fn(c, S.F, S.k); } catch (e) { console.warn(e); } S.T.overlay(cv); };
  S.dispose = () => { K.root.remove(cg); };
  return S;
}
// давхаргын хавтан (тунгалаг) — гадаргын дээр давхарлана
function mkPlates(X, K, G, o) {
  const n = o.names.length, W = o.w, D = o.d, at = o.at, y0 = o.y0, gap = o.gap, cw = G.low ? 384 : 512, ch = Math.round(cw * D / W), g = new T.Group(); g.position.set(at[0], 0, at[2]); K.root.add(g);
  const own = [], P = [];
  for (let i = 0; i < n; i++) {
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const ctx = cv.getContext("2d"), tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
    const geo = new T.PlaneGeometry(W, D), y = y0 + i * gap, mat = new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false });
    const m = new T.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 6 + i; m.userData.zoom = cv; g.add(m); own.push(tex, geo, mat);
    const col = o.cols[i], fr = K.sculpt(`gisb-fr|${W}|${D}|${col}`, (s) => { const t = 0.04, h = 0.03; s.box(W + t, h, t, 0, -h / 2, -D / 2, col).box(W + t, h, t, 0, -h / 2, D / 2, col)
      .box(t, h, D, -W / 2, -h / 2, 0, col).box(t, h, D, W / 2, -h / 2, 0, col); });
    fr.position.y = y; g.add(fr); X.tag(m, o.names[i] + " — дарж томоор харах");
    const lb = X.label(o.names[i], [at[0] - W / 2 - 0.06, y + 0.05, at[2] + D / 2]), lbOn = o.labels !== false && !K.small; lb.show(lbOn);
    P.push({ cv, ctx, tex, mesh: m, fr, lb, lbOn, W: cw, H: ch, col, on: true });
  }
  const top = y0 + (n - 1) * gap, rods = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const r = K.rod(0.018, "#94a3b8"); K.seg(r, [sx * W / 2, 0.4, sz * D / 2], [sx * W / 2, top + 0.02, sz * D / 2]); g.add(r); rods.push(r); }
  return { g, P,
    draw(i, fn) { const p = P[i]; if (!p) return; const c = p.ctx; c.clearRect(0, 0, p.W, p.H); c.fillStyle = "rgba(241,245,249,.22)"; c.fillRect(0, 0, p.W, p.H);
      try { fn(c, frame(EXT, 0, 0, p.W, p.H, 0), p.W / 1152); } catch (e) { console.warn(e); }
      c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 3; c.strokeRect(1.5, 1.5, p.W - 3, p.H - 3); c.fillStyle = p.col; c.fillRect(3, 3, 9, p.H - 6); p.tex.needsUpdate = true; },
    name(i, t) { const p = P[i]; if (p) p.lb.set(t); },
    show(i, b) { const p = P[i]; if (!p) return; p.on = !!b; p.mesh.visible = p.fr.visible = !!b; p.lb.show(!!b && p.lbOn); },
    dispose() { K.root.remove(g); own.forEach((q) => q.dispose()); } };
}

const M = {};

/* ======================= sjoin — орон зайн нэгтгэл ======================= */
const SJOP = { count: "Цэгийг полигонд тоолох (дүүрэг ← барилга)", near: "Хамгийн ойрын объект (барилга ← сургууль)", within: "Зайн доторх нэгтгэл (сургууль ← барилга)" };
const SJS = { count: "Тоолох", near: "Ойрын", within: "Зайн дотор" };
const SJST = { cnt: "Тоо (барилга)", sum: "Нийлбэр: хүн ам", mean: "Дундаж: давхар", dens: "Нягт: хүн/км²" };
const DBIN = [0, 100, 200, 300, 450, 650, 1e9], DBL = ["0–100", "100–200", "200–300", "300–450", "450–650", "> 650"];
M.sjoin = (X, K, B, G) => {
  const P = X.p, SM = K.small, PAL6 = catPal(6), st = { seed: seed0(), log: [], picks: 0, pk: null };
  let W = null, J = null; const sm = [];
  const S = mkScene(X, K, G, { title: "Орон зайн нэгтгэл", tag: "Зохиомол хот — дарж объект шалгана", pick: (x, y) => pick(x, y) });
  const lbl = X.label("", [0, 0, 0], { cls: "hot" }); lbl.show(false);
  function build() {
    W = world(st.seed); S.build(W);
    if (!sm.length) W.sch.forEach((s) => sm.push(S.mark(s.p[0], s.p[1], "#1d4ed8", 1.15))); else W.sch.forEach((s, k) => S.move(sm[k], s.p[0], s.p[1]));
    compute();
  }
  function compute() {
    const R0 = +P.R, D = W.dis.map((d) => ({ n: 0, pop: 0, fl: 0, a: parea(d.r) / 1e6 }));
    for (const b of W.bld) { const q = D[b.d]; q.n++; q.pop += b.pop; q.fl += b.fl; }
    D.forEach((q) => { q.mean = q.n ? q.fl / q.n : NaN; q.dens = q.pop / q.a; });
    const nr = W.bld.map((b) => { let k = 0, bd = Infinity; W.sch.forEach((s, q) => { const d = dist(b.p, s.p); if (d < bd) { bd = d; k = q; } }); return { k, d: bd }; });
    const asg = W.sch.map(() => 0); nr.forEach((q) => asg[q.k]++);
    const wn = W.sch.map((s) => { let n = 0, pop = 0; for (const b of W.bld) if (dist(b.p, s.p) <= R0) { n++; pop += b.pop; } return { n, pop }; });
    const cov = W.bld.map((b) => W.sch.some((s) => dist(b.p, s.p) <= R0)), dd = nr.map((q) => q.d);
    J = { D, nr, asg, wn, cov, mean: dd.reduce((a, b) => a + b, 0) / (dd.length || 1), max: Math.max(...dd), far: dd.filter((d) => d > R0).length, nc: cov.filter((v) => !v).length,
      sumN: wn.reduce((a, q) => a + q.n, 0), hist: DBIN.slice(0, -1).map((a, q) => dd.filter((d) => d >= a && d < DBIN[q + 1]).length),
      dens: D.reduce((m, q, k) => (q.dens > D[m].dens ? k : m), 0), load: asg.reduce((m, v, k) => (v > asg[m] ? k : m), 0) };
    paint();
  }
  const sv = (q) => (P.stat === "cnt" ? q.n : P.stat === "sum" ? q.pop : P.stat === "mean" ? q.mean : q.dens);
  const sfmt = (v) => (P.stat === "mean" ? nf(v, 1) : nfi(v));
  function pkText() {
    const p = st.pk; if (!p || !J) return "";
    if (p.t === "d") { const q = J.D[p.i]; return `${W.dis[p.i].name}: ${q.n} барилга, ${nfi(q.pop)} хүн, ${nfi(q.dens)} хүн/км²`; }
    if (p.t === "b") { const q = J.nr[p.i]; return `Барилга №${W.bld[p.i].id} → ${W.sch[q.k].name}, ${nfi(q.d)} м`; }
    const q = J.wn[p.i]; return `${W.sch[p.i].name}: ≤ ${nfi(+P.R)} м-т ${q.n} барилга, ${nfi(q.pop)} хүн`;
  }
  function pkPos() { const p = st.pk; if (!p) return null; return p.t === "d" ? cen(W.dis[p.i].r) : p.t === "b" ? W.bld[p.i].p : W.sch[p.i].p; }
  function pick(x, y) {
    const op = P.op, near = (L0) => { let i = 0, bd = Infinity; L0.forEach((o, k) => { const d = dist(o.p, [x, y]); if (d < bd) { bd = d; i = k; } }); return i; };
    if (op === "count") { const i = W.dis.findIndex((d) => inPoly([x, y], d.r)); if (i < 0) return; st.pk = { t: "d", i }; }
    else st.pk = op === "near" ? { t: "b", i: near(W.bld) } : { t: "s", i: near(W.sch) };
    st.picks++; X.note(pkText()); X.step(3); paint();
  }
  function paint() {
    const op = P.op;
    W.bld.forEach((b, i) => S.color(i, op === "count" ? PAL6[b.d] : op === "near" ? PAL6[J.nr[i].k] : J.cov[i] ? "#22c55e" : "#ef4444"));
    S.paint((c, F, k) => drawMap(c, F, k, true), { dis: op !== "count" });
    const pp = pkPos(); if (pp) { const v = S.w3(pp[0], pp[1], 0.55); lbl.pos = [v.x, v.y, v.z]; lbl.set(pkText()); lbl.show(true); } else lbl.show(false);
    drawBoard(); chart();
  }
  function drawMap(c, F, k, big) {
    const op = P.op, R0 = +P.R, p = st.pk;
    if (op === "count") { const vs = J.D.map(sv), mx = Math.max(1e-9, ...vs.filter(Number.isFinite));
      W.dis.forEach((d, q) => fillR(c, F, d.r, cmapHex("heat", 0.1 + 0.8 * (Number.isFinite(vs[q]) ? vs[q] / mx : 0)) + "8c", "#4c1d95", 2.4 * k));
      if (p?.t === "d") fillR(c, F, W.dis[p.i].r, null, "#facc15", 6 * k); }
    if (op === "near") W.bld.forEach((b, i) => strokeL(c, F, [b.p, W.sch[J.nr[i].k].p], PAL6[J.nr[i].k], 1.8 * k));
    if (op === "within") W.sch.forEach((s, q) => circ(c, F, s.p, R0, p?.t === "s" && p.i === q ? "rgba(250,204,21,.28)" : "rgba(34,197,94,.15)", "#15803d", 2.2 * k));
    W.bld.forEach((b, i) => { const col = op === "count" ? "#334155" : op === "near" ? PAL6[J.nr[i].k] : J.cov[i] ? "#15803d" : "#dc2626", r = 4.6 * k;
      c.fillStyle = col; c.fillRect(F.X(b.p[0]) - r, F.Y(b.p[1]) - r, 2 * r, 2 * r); });
    if (p?.t === "b") { const b = W.bld[p.i]; strokeL(c, F, [b.p, W.sch[J.nr[p.i].k].p], "#facc15", 5 * k); dot(c, F.X(b.p[0]), F.Y(b.p[1]), 10 * k, null, "#facc15", 4 * k); }
    W.sch.forEach((s, q) => { tri(c, F.X(s.p[0]), F.Y(s.p[1]), 13 * k, op === "near" ? PAL6[q] : "#1d4ed8"); tx(c, String(q + 1), F.X(s.p[0]), F.Y(s.p[1]) + 2 * k, { s: 11 * k, w: 800, a: "center", c: "#fff" }); });
    if (op === "count") W.dis.forEach((d, q) => { const ce = cen(d.r); tx(c, d.name, F.X(ce[0]), F.Y(ce[1]) - 12 * k, { s: (big ? 22 : 25) * k, w: 800, a: "center", c: "#3b0764", halo: "#fff" });
      tx(c, sfmt(sv(J.D[q])), F.X(ce[0]), F.Y(ce[1]) + 14 * k, { s: (big ? 19 : 22) * k, w: 800, a: "center", c: "#7c2d12", halo: "#fff" }); });
  }
  function drawBoard() {
    const c = S.brd.ctx, Wc = 1024, op = P.op, R0 = +P.R; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, Wc, 640);
    title(c, Wc, "Орон зайн нэгтгэл — " + SJS[op], "зохиомол хот · 150 барилга");
    const F = frame(EXT, 6, 40, 600, 380, 4), k = F.s / 0.6; c.fillStyle = "#f8fafc"; c.fillRect(F.ox, F.oy, F.W, F.H); drawBase(c, F, W, k, { dis: op !== "count" }); drawMap(c, F, k, false);
    sbar(c, F, F.ox + 10, F.oy + F.H - 16); north(c, F.ox + F.W - 18, F.oy + 30);
    let y = box(c, 6, 426, 600, 208, "Арга");
    const MT = { count: `Барилга бүрийг 6 дүүргийн полигонтой туяаны аргаар шалгана (150 × 6 = 900 шалгалт). Дүүрэг бүрд нэгтгэл: ${SJST[P.stat]}. Нягт = хүн ам / талбай (км²).`,
      near: `Барилга бүрд 6 сургуулийн шулуун зайг тооцож хамгийн багыг сонгоно (150 × 6 = 900 зай); сургуулийн нэр, зайг барилгын атрибутад нэмнэ (нэг-нэг холболт).`,
      within: `Сургууль бүрийн ${nfi(R0)} м радиус доторх барилгыг тоолж хүн амыг нийлүүлнэ (нэгээс олон холболт). Нэг барилга хоёр сургуульд давхар тоологдож болно.` };
    y = wrapT(c, MT[op], 18, y, 576, 19, { s: 13.5 });
    const L0 = op === "count" ? [[`Нийт: ${W.bld.length} барилга, ${nfi(J.D.reduce((a, q) => a + q.pop, 0))} хүн`, "#334155", 700]]
      : op === "near" ? [[`Дундаж зай ${nfi(J.mean)} м · хамгийн их ${nfi(J.max)} м`, "#334155", 700], [`${nfi(R0)} м-ээс хол: ${J.far} барилга (${nf(J.far / W.bld.length * 100, 1)} %)`, "#b91c1c", 700]]
        : [[`Хамрагдсан: ${W.bld.length - J.nc} / ${W.bld.length} барилга · хамрагдаагүй ${J.nc}`, "#334155", 700], [`Тоологдсон нийт ${J.sumN} — давхардал ${J.sumN - (W.bld.length - J.nc)}`, "#b45309", 700]];
    lns(c, L0, 18, y + 4, 576, 20, 13.5);
    y = box(c, 614, 40, 404, 594, op === "count" ? "Үр дүнгийн хүснэгт: дүүрэг" : op === "near" ? "Сургуульд хуваарилагдсан барилга" : `Сургууль бүрийн ${nfi(R0)} м доторх`);
    c.font = MONO(12.5, 700); const hd = op === "count" ? "Дүүрэг       Барилга  Хүн    Давх.  Хүн/км²" : op === "near" ? "Сургууль        Барилга  Дунд.зай,м" : "Сургууль        Барилга  Хүн   Ачаалал";
    tx(c, hd, 624, y, { s: 12.5, w: 700, m: true, c: "#475569", max: 386 }); y += 22;
    if (op === "count") J.D.forEach((q, i) => { tx(c, `${W.dis[i].name.padEnd(11)} ${String(q.n).padStart(6)}  ${String(q.pop).padStart(5)}  ${nf(q.mean, 1).padStart(5)}  ${nfi(q.dens).padStart(7)}`, 624, y,
      { s: 12.5, w: 600, m: true, max: 386, c: st.pk?.t === "d" && st.pk.i === i ? "#b45309" : "#1e293b" }); y += 21; });
    else W.sch.forEach((s, i) => { const nn = J.nr.filter((q) => q.k === i), md = nn.reduce((a, q) => a + q.d, 0) / (nn.length || 1), w = J.wn[i];
      tx(c, op === "near" ? `${s.name.padEnd(15)} ${String(J.asg[i]).padStart(6)}  ${nfi(md).padStart(8)}` : `${s.name.padEnd(15)} ${String(w.n).padStart(6)}  ${String(w.pop).padStart(4)}  ${nf(w.pop / s.cap * 100,
        0).padStart(5)} %`,
        624, y, { s: 12.5, w: 600, m: true, max: 386, c: st.pk && st.pk.t !== "d" && (st.pk.t === "s" ? st.pk.i : J.nr[st.pk.i].k) === i ? "#b45309" : "#1e293b" }); y += 21; });
    y += 8; const items = op === "count" ? J.D.map((q, i) => [W.dis[i].name, Number.isFinite(sv(q)) ? sv(q) : 0, PAL6[i]]) : op === "near" ? DBL.map((t, i) => [t + " м", J.hist[i], cmapHex("heat", i / 5)])
      : W.sch.map((s, i) => [s.name, J.wn[i].n, "#16a34a"]);
    tx(c, op === "count" ? SJST[P.stat] : op === "near" ? "Ойрын сургууль хүртэлх зай (барилгын тоо)" : "Радиус доторх барилга", 624, y, { s: 13, w: 800, c: "#334155" }); y += 14;
    hbars(c, 624, y, 386, 600 - y + 20, items, { fmt: P.stat === "mean" && op === "count" ? (v) => nf(v, 1) : nfi, lw: 124 });
    S.brd.dirty();
  }
  function chart() {
    const op = P.op;
    if (op === "count") X.bars(J.D.map((q, i) => [W.dis[i].name, +(Number.isFinite(sv(q)) ? sv(q) : 0).toFixed(1), PAL6[i]]));
    else if (op === "near") X.bars(DBL.map((t, i) => [t, J.hist[i], cmapHex("heat", i / 5)]));
    else X.bars(W.sch.map((s, i) => [String(i + 1), J.wn[i].n, "#16a34a"]));
  }
  function rec() {
    const op = P.op, R0 = +P.R;
    if (op === "count") { const vs = J.D.map(sv), i = vs.reduce((m, v, q) => (v > vs[m] ? q : m), 0);
      X.row([SJS[op], SJST[P.stat], "—", `${W.bld.length} / 6 дүүрэг`, sfmt(vs.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0) / 6), `${W.dis[i].name}: ${sfmt(vs[i])}`]);
      st.log.push([op, P.stat, 0, +vs[i].toFixed(2), i]); X.step(1); }
    else if (op === "near") { X.row([SJS[op], "Зай, м", R0, `${J.far} > R`, nfi(J.mean), nfi(J.max)]); st.log.push([op, "d", R0, +J.mean.toFixed(1), J.far]); X.step(2); }
    else { X.row([SJS[op], "Тоо, хүн", R0, `${W.bld.length - J.nc} хамрагдсан`, J.sumN, `давхар ${J.sumN - (W.bld.length - J.nc)}`]); st.log.push([op, "n", R0, J.sumN, J.nc]); X.step(2); }
    if (st.log.length > 40) st.log.shift(); X.note("Холболтын үр дүнг бүртгэв");
  }
  function score() {
    const L1 = st.log, c1 = L1.some((r) => r[0] === "count" && (r[1] === "sum" || r[1] === "dens")), c2 = L1.some((r) => r[0] === "near"),
      c3 = new Set(L1.filter((r) => r[0] === "within").map((r) => r[2])).size >= 2, c4 = st.picks >= 3, c5 = +P.a1 === J.dens, c6 = +P.a2 === J.load;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0), D = J.D[J.dens];
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Дүүрэгт хүн амыг нийлүүлж (нийлбэр эсвэл нягт) бүртгэсэн (20)<br>${ok(c2)} Хамгийн ойрын сургуулийн холболтыг бүртгэсэн (20)<br>` +
      `${ok(c3)} Зайн доторх нэгтгэлийг 2 ба түүнээс олон радиусаар хийсэн (15)<br>${ok(c4)} Газрын зураг дээр ${st.picks} объект шалгасан (≥ 3, 15)<br>` +
      `${ok(c5)} Хамгийн нягт дүүрэг: ${esc(W.dis[J.dens].name)} — ${nfi(D.dens)} хүн/км² (15)<br>${ok(c6)} Хамгийн олон барилгад ойр сургууль: ${esc(W.sch[J.load].name)} — ${J.asg[J.load]} барилга (15)<br>` +
      `Дундаж ойрын зай ${nfi(J.mean)} м. Лавлах: тоолох ба нийлүүлэх нь «нэг полигонд олон цэг» (олон-нэг) холболт; дүүргийн хилийг өөрчлөхөд үр дүн өөрчлөгдөнө (MAUP — өөрчлөгдөх нэгжийн асуудал).`);
    X.step(5);
  }
  return {
    title: "Орон зайн нэгтгэл: цэг-полигон, хамгийн ойрын объект, зайн доторх",
    goal: "Зохиомол хотын <b>барилга, сургууль, дүүрэг</b> давхаргуудыг байршлаар нь холбож (spatial join): цэгийг полигонд <b>тоолох</b> ба атрибутыг <b>нийлүүлэх</b> (хүн ам, дундаж давхар, нягт), " +
      "барилга бүрд <b>хамгийн ойрын сургууль</b>-ийн нэр, зайг холбох, сургууль бүрийн <b>R радиус доторх</b> барилгыг тоолж ачааллыг үнэлэх; хамгийн нягт дүүрэг ба ачаалал ихтэй сургуулийг тодорхойлох.",
    kit: ["Барилга 150 (цэг: төрөл, давхар, хүн)", "Дүүрэг 6 (полигон)", "Сургууль 6 (цэг)", "3D хот ба DEM гадарга", "Нэгтгэлийн хүснэгт, график", "Газрын зураг дээр дарж шалгах"],
    theory: "<b>Орон зайн нэгтгэл</b> нь хоёр давхаргыг нийтлэг түлхүүрээр биш, <b>байршлын харьцаагаар</b> холбоно: дотор (within), огтлолцох, хамгийн ойр, D зайн дотор.<br>" +
      "<b>Цэг полигон дотор</b> — туяаны арга: цэгээс баруун тийш татсан туяа хилийг сондгой тоо удаа огтолвол дотор. " +
      "<b>Нэгтгэл:</b> тоо, нийлбэр, дундаж; <b>нягт</b> = хүн ам / талбай (км²), талбай = шолэйсийн томьёо ½|Σ(x<sub>i</sub>y<sub>i+1</sub> − x<sub>i+1</sub>y<sub>i</sub>)|.<br>" +
      "<b>Хамгийн ойр:</b> d = √(Δx² + Δy²) хамгийн бага объектын атрибутыг авна (нэг-нэг). <b>Зайн дотор:</b> нэг сургуульд олон барилга, нэг барилга олон сургуульд — давхардлыг тооцно.<br>" +
      "Их өгөгдөлд орон зайн индекс (тор, R-мод) шалгалтын тоог багасгана. Өгөгдөл зохиомол (сургалтын утга).",
    safety: "Компьютерийн ажил. Хүн амын тоо, хаяг бүхий өгөгдлийг нэгтгэсэн түвшинд (дүүрэг) нийтэлж, хувь хүнийг таних боломжгүй болгоно. Шулуун зай нь замын бодит зайг дутуу үнэлдэг тул " +
      "үйлчилгээний хүртээмжийн шийдвэрт сүлжээний шинжилгээтэй харьцуулна.",
    steps: ["«Цэгийг полигонд тоолох» — нэгтгэлийн төрлийг (тоо, нийлбэр, дундаж, нягт) сольж «Бүртгэх».", "«Хамгийн ойрын объект» ба «Зайн доторх нэгтгэл» (2 өөр R)-ийг ажиллуулж бүртгэнэ.",
      "Үр дүнгийн хүснэгт, графикаас дүүрэг ба сургуулийг харьцуулна.", "3D хот/газрын зураг дээр дарж дүүрэг, барилга, сургуулийн холбогдсон атрибутыг шалгана (≥ 3).",
      "Хамгийн нягт дүүрэг ба ачаалал ихтэй сургуулийн таамгаа сонгоно.", "«Дүгнэлт» — оноо ба тайлбар."],
    params: [
      { k: "op", n: "Холболтын төрөл", opts: Object.entries(SJOP), v: "count" },
      { k: "stat", n: "Нэгтгэл (дүүрэгт)", opts: Object.entries(SJST), v: "cnt" },
      { k: "R", n: "Радиус R", u: "м", min: 100, max: 800, step: 50, v: 400 },
      { k: "a1", n: "Таамаг: хамгийн нягт дүүрэг", opts: [[-1, "Сонгоогүй"]].concat(DNM.map((t, i) => [i, t])), v: -1 },
      { k: "a2", n: "Таамаг: хамгийн олон барилгад ойр сургууль", opts: [[-1, "Сонгоогүй"]].concat([0, 1, 2, 3, 4, 5].map((i) => [i, `${i + 1}-р сургууль`])), v: -1 },
    ],
    actions: [{ k: "rec", n: "Холболтыг бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Дүүрэг / зайн анги / сургууль", y: "Утга", type: "line", series: [] },
    cols: ["Холболт", "Нэгтгэл", "R, м", "Үр дүн", "Дундаж", "Онцлох"],
    view: camView(K, 0),
    reset() { st.seed = seed0(); st.log = []; st.picks = 0; st.pk = null; X.clearRows(); X.result(null); build(); },
    onParam(k) { if (k === "op") { st.pk = null; X.step(0); } if (k === "a1" || k === "a2") X.step(4); compute(); },
    onAction(k) { if (k === "rec") rec(); else if (k === "new") { st.seed = seed0(); st.pk = null; build(); X.note("Шинэ зохиомол хот (seed) үүсгэв"); } else if (k === "chk") score(); },
    read: () => [["Холболт", SJS[P.op] || "—"], ["Дундаж ойрын зай", nfi(J?.mean), "м"], ["R-ээс хол барилга", String(J?.far ?? 0)], ["R-т хамрагдаагүй", String(J?.nc ?? 0)],
      ["Шалгасан объект", String(st.picks)], ["Бүртгэл", String(st.log.length)], ["Сонгосон", pkText() || "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, picks: st.picks, pk: st.pk }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.picks = Math.round(num(s.picks, 0, 1e6, 0));
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 5).map((r) => [oneOf(r[0], Object.keys(SJOP), "count"), oneOf(r[1], ["cnt", "sum", "mean", "dens", "d", "n"], "cnt"),
        Math.round(num(r[2], 0, 800, 0)), num(r[3], -1e9, 1e9, 0), Math.round(num(r[4], 0, 1e4, 0))]);
      const p = s.pk; st.pk = p && typeof p === "object" && ["d", "b", "s"].includes(p.t) ? { t: p.t, i: Math.round(num(p.i, 0, p.t === "d" ? 5 : p.t === "s" ? 5 : 149, 0)) } : null;
      if (sd !== st.seed) { st.seed = sd; build(); } else compute();
      if (st.pk?.t === "b" && !W.bld[st.pk.i]) { st.pk = null; compute(); }
    },
    dispose() { S.dispose(); },
  };
};

/* ======================= buffer — буферийн шинжилгээ ======================= */
const BFS = { well: "Худгийн эрүүл ахуйн бүс (цэг)", river: "Голын хамгаалалтын бүс (шугам)", fac: "Бохирдлын эх үүсвэрийн нөлөөллийн бүс (цэг)" };
const BFSS = { well: "Худаг", river: "Гол", fac: "Эх үүсвэр" }, RNGC = ["#dc2626", "#f97316", "#facc15", "#a3e635"], RW = 192, RH = 120, RC = 10;
M.buffer = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [], picks: 0, pt: null };
  let W = null, R = null; const RG = new Float32Array(RW * RH), RN = new Uint8Array(RW * RH);
  const rcv = document.createElement("canvas"); rcv.width = RW; rcv.height = RH; const rctx = rcv.getContext("2d"), rim = rctx.createImageData(RW, RH);
  const S = mkScene(X, K, G, { title: "Буферийн шинжилгээ", tag: "Зохиомол газар — дарж төлөвлөсөн барилгын цэг тавина", pick: (x, y) => { st.pt = [x, y]; st.picks++; X.step(4); compute(); X.note(ptText()); } });
  // 3D: эх үүсвэр бүрийн буферийн тунгалаг цилиндр (9 × 4 цагираг) — геометр нэг, масштабаар
  const cyl = new T.CylinderGeometry(1, 1, 1, 48, 1, true); cyl.translate(0, 0.5, 0);
  const cm = RNGC.map((c) => { const m = K.own(c, { r: 0.6, op: 0.3 }); m.side = T.DoubleSide; m.depthWrite = false; return m; }), cyls = [];
  for (let i = 0; i < 36; i++) { const m = new T.Mesh(cyl, cm[i % 4]); m.visible = false; m.renderOrder = 4; K.root.add(m); cyls.push(m); }
  X.tag(cyls[0], "Буферийн бүс (3D)");
  let mk = [], pm = null;
  function build() {
    W = world(st.seed); S.build(W);
    const pts = [...W.wells.map((w) => [w.p, "#0ea5e9"]), ...W.srcs.map((s) => [s.p, "#b91c1c"])];
    if (!mk.length) mk = pts.map(([p, c]) => S.mark(p[0], p[1], c, 0.9)); else pts.forEach(([p], k) => S.move(mk[k], p[0], p[1]));
    if (!pm) pm = S.mark(EXT[2] / 2, EXT[3] / 2, "#facc15", 1.3);
    compute();
  }
  const cur = () => ({ src: P.src, d: +P.d, nr: clamp(Math.round(+P.rings), 1, 4), vary: !!P.vary, diss: !!P.diss, ns: +P.segs });
  function sources(o) {
    if (o.src === "river") return null;
    return (o.src === "well" ? W.wells : W.srcs).map((s) => ({ p: s.p, r: o.vary ? s.r : o.d, name: s.name }));
  }
  const rv = (o, x) => (o.vary ? o.d * (0.6 + 0.8 * x / 1920) : o.d); // голын бүс урсгалын доош өргөсөнө
  // нормчилсон зай q = d / r (n өнцөгт ойролцооллоор): q ≤ m → m-р цагирагт
  function qPt(o, S0, x, y) {
    let q = Infinity, cnt = 0; const a = TAU / o.ns, ca = Math.cos(a / 2);
    if (S0) for (const s of S0) { const dx = x - s.p[0], dy = y - s.p[1], dd = Math.hypot(dx, dy); let th = Math.atan2(dy, dx); th = ((th % a) + a) % a;
      const v = dd * Math.cos(th - a / 2) / (s.r * ca); if (v < q) q = v; if (v <= o.nr) cnt++; }
    else { const L0 = W.river; for (let k = 0; k < L0.length - 1; k++) { const A = L0[k], Bq = L0[k + 1], c = segPt([x, y], A, Bq), t = dist(A, c) / (dist(A, Bq) || 1), r = rv(o, A[0] + (Bq[0] - A[0]) * t);
      const v = dist([x, y], c) / r; if (v < q) q = v; } if (q <= o.nr) cnt = 1; }
    return [q, cnt];
  }
  function compute() {
    const o = cur(), S0 = sources(o), ring = new Float64Array(o.nr); let ov = 0;
    for (let j = 0, k = 0; j < RH; j++) for (let i = 0; i < RW; i++, k++) { const [q, n] = qPt(o, S0, (i + 0.5) * RC, EXT[3] - (j + 0.5) * RC); RG[k] = q; RN[k] = n;
      if (q <= o.nr) ring[Math.max(0, Math.ceil(q) - 1)] += RC * RC; if (n >= 2) ov += RC * RC; }
    const pa = (r) => (o.ns / 2) * r * r * Math.sin(TAU / o.ns);
    let sep = 0; if (S0) for (const s of S0) sep += pa(s.r * o.nr); else for (let k = 0; k < W.river.length - 1; k++) { const A = W.river[k], Bq = W.river[k + 1], r = rv(o, (A[0] + Bq[0]) / 2) * o.nr;
      sep += 2 * r * dist(A, Bq) + pa(r); }
    const bq = W.bld.map((b) => qPt(o, S0, b.p[0], b.p[1])[0]), inB = (m) => W.bld.filter((b, i) => bq[i] <= m && bq[i] > m - 1).length;
    const rb = Array.from({ length: o.nr }, (_, m) => inB(m + 1)), pop = W.bld.reduce((a, b, i) => a + (bq[i] <= o.nr ? b.pop : 0), 0);
    const wq = o.src === "fac" ? W.wells.filter((w) => qPt(o, S0, w.p[0], w.p[1])[0] <= o.nr).length : 0;
    const err = (1 - o.ns * Math.sin(TAU / o.ns) / TAU) * 100, diss = ring.reduce((a, b) => a + b, 0);
    R = { o, S0, ring: Array.from(ring), diss, sep, ov, rb, nb: rb.reduce((a, b) => a + b, 0), pop, wq, err, bq,
      pq: st.pt ? qPt(o, S0, st.pt[0], st.pt[1])[0] : NaN };
    paint();
  }
  function ptText() { if (!st.pt || !R) return ""; const q = R.pq; return q <= R.o.nr ? `Төлөвлөсөн цэг ${Math.max(1, Math.ceil(q))}-р цагирагт — бүсэд ОРСОН` : "Төлөвлөсөн цэг бүсээс гадна — зөвшөөрөгдөнө"; }
  function rast() {
    const o = R.o, d = rim.data;
    for (let k = 0; k < RW * RH; k++) { const q = RG[k]; if (q > o.nr) { d[k * 4 + 3] = 0; continue; } const m = Math.max(0, Math.ceil(q) - 1), c = h2r(RNGC[m]), dbl = RN[k] >= 2 && !o.diss;
      d[k * 4] = dbl ? 124 : c[0]; d[k * 4 + 1] = dbl ? 58 : c[1]; d[k * 4 + 2] = dbl ? 237 : c[2]; d[k * 4 + 3] = dbl ? 150 : 105; }
    rctx.putImageData(rim, 0, 0);
  }
  function poly(p, r, ns) { return Array.from({ length: ns }, (_, k) => [p[0] + r * Math.cos(k * TAU / ns), p[1] + r * Math.sin(k * TAU / ns)]); }
  function drawMap(c, F, k) {
    const o = R.o; c.imageSmoothingEnabled = false; c.drawImage(rcv, F.ox, F.oy, F.W, F.H); c.imageSmoothingEnabled = true;
    if (R.S0) for (const s of R.S0) for (let m = o.nr; m >= 1; m--) { if (o.diss && m < o.nr) continue; fillR(c, F, poly(s.p, s.r * m, o.ns), null, o.diss ? "rgba(127,29,29,.0)" : RNGC[m - 1],
      (m === o.nr ? 2.2 : 1.4) * k); }
    if (!o.diss && !R.S0) for (let q = 0; q < W.river.length - 1; q += 1) { const A = W.river[q]; circ(c, F, A, rv(o, A[0]) * o.nr, null, "rgba(124,58,237,.7)", 1.2 * k); }
    W.bld.forEach((b, i) => { const q = R.bq[i], r = 4.4 * k; c.fillStyle = q <= o.nr ? RNGC[Math.max(0, Math.ceil(q) - 1)] : "#475569"; c.fillRect(F.X(b.p[0]) - r, F.Y(b.p[1]) - r, 2 * r, 2 * r);
      if (q <= o.nr) { c.strokeStyle = "#450a0a"; c.lineWidth = 1.2 * k; c.strokeRect(F.X(b.p[0]) - r, F.Y(b.p[1]) - r, 2 * r, 2 * r); } });
    W.wells.forEach((w) => { dot(c, F.X(w.p[0]), F.Y(w.p[1]), 8 * k, "#0ea5e9", "#fff", 2 * k); if (o.src === "well") tx(c, w.name, F.X(w.p[0]), F.Y(w.p[1]) - 16 * k, { s: 15 * k, w: 800, a: "center", c: "#075985",
      halo: "#fff" }); });
    W.srcs.forEach((s) => { const x = F.X(s.p[0]), y = F.Y(s.p[1]), r = 9 * k; c.fillStyle = "#b91c1c"; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.strokeStyle = "#fff"; c.lineWidth = 2 * k; c.strokeRect(x - r, y - r,
      2 * r, 2 * r);
      if (o.src === "fac") tx(c, s.name, x, y - 18 * k, { s: 14 * k, w: 800, a: "center", c: "#7f1d1d", halo: "#fff" }); });
    if (st.pt) { const x = F.X(st.pt[0]), y = F.Y(st.pt[1]); dot(c, x, y, 11 * k, R.pq <= o.nr ? "#dc2626" : "#22c55e", "#facc15", 4 * k); }
  }
  function paint() {
    const o = R.o; rast();
    W.bld.forEach((b, i) => S.color(i, R.bq[i] <= o.nr ? RNGC[Math.max(0, Math.ceil(R.bq[i]) - 1)] : BTC[b.ty]));
    S.paint((c, F, k) => drawMap(c, F, k));
    const sH = S.T.sH; let n = 0;
    if (R.S0) for (const s of R.S0) { const v = S.w3(s.p[0], s.p[1]); for (let m = 1; m <= o.nr && n < 36; m++) { if (o.diss && m < o.nr) continue; const c = cyls[n++]; c.material = cm[m - 1];
      c.position.set(v.x, v.y - 0.06, v.z); c.scale.set(s.r * m * sH, 0.12 + 0.05 * (o.nr - m), s.r * m * sH); c.visible = true; } }
    for (; n < 36; n++) cyls[n].visible = false;
    if (st.pt && pm) S.move(pm, st.pt[0], st.pt[1]); if (pm) pm.m.visible = !!st.pt;
    drawBoard(); chart();
  }
  function drawBoard() {
    const c = S.brd.ctx, Wc = 1024, o = R.o; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, Wc, 640);
    title(c, Wc, "Буфер — " + BFSS[o.src] + (o.vary ? " (атрибутаар хувьсах)" : ` (тогтмол ${nfi(o.d)} м)`), o.diss ? "нэгтгэсэн (dissolve)" : "салангид");
    const F = frame(EXT, 6, 40, 600, 380, 4), k = F.s / 0.6; c.fillStyle = "#f8fafc"; c.fillRect(F.ox, F.oy, F.W, F.H); drawBase(c, F, W, k); drawMap(c, F, k);
    sbar(c, F, F.ox + 10, F.oy + F.H - 16); north(c, F.ox + F.W - 18, F.oy + 30);
    let y = box(c, 6, 426, 600, 208, "Тойргийг олон өнцөгтөөр ойролцоолох");
    y = wrapT(c, `Буферийн тойргийг ${o.ns} оройтой олон өнцөгтөөр зурна: талбай = n/2 · r² · sin(2π/n). Жинхэнэ тойрог πr²-аас ${nf(R.err, 2)} % бага (n = 8: 10.0 %, 16: 2.6 %, 64: 0.16 %).`, 18, y, 576, 19,
      { s: 13.5 });
    const ra = o.vary ? (R.S0 ? R.S0[0].r : rv(o, 960)) : o.d; y += 4;
    lns(c, [[`Жишээ r = ${nfi(ra)} м: тойрог ${nf(ha(Math.PI * ra * ra), 2)} га · олон өнцөгт ${nf(ha(o.ns / 2 * ra * ra * Math.sin(TAU / o.ns)), 2)} га`, "#334155", 700],
      [`Салангид нийлбэр ${nf(ha(R.sep), 1)} га − нэгтгэсэн ${nf(ha(R.diss), 1)} га = давхцал ${nf(ha(R.sep - R.diss), 1)} га`, "#6d28d9", 700]], 18, y, 576, 20, 13.5);
    y = box(c, 614, 40, 404, 594, "Цагираг тус бүрийн үр дүн");
    c.font = MONO(12.5, 700); tx(c, "Цагираг   Зай, м      Талбай, га  Барилга", 624, y, { s: 12.5, w: 700, m: true, c: "#475569", max: 386 }); y += 22;
    for (let m = 0; m < o.nr; m++) { c.fillStyle = RNGC[m]; c.fillRect(624, y - 7, 12, 14);
      tx(c, `${m + 1}        ${o.vary ? (m + 1) + "×r" : nfi(o.d * m) + "–" + nfi(o.d * (m + 1))}`.padEnd(22) + `${nf(ha(R.ring[m]), 1).padStart(8)}  ${String(R.rb[m]).padStart(6)}`, 642, y, { s: 12.5, w: 600, m: true,
        max: 370 }); y += 21; }
    y += 6; y = lns(c, [[`Нэгтгэсэн талбай: ${nf(ha(R.diss), 1)} га`, "#0f172a", 800], [`Салангид нийлбэр: ${nf(ha(R.sep), 1)} га`, "#334155", 700],
      [R.S0 ? `Давхцсан талбай (≥ 2 бүс): ${nf(ha(R.ov), 1)} га` : "Шугамын буфер — хэрчим бүрийн капсул (2rL + πr²)", "#6d28d9", 700], null,
      [`Бүсэд орсон барилга: ${R.nb} · хүн ам ${nfi(R.pop)}`, "#b91c1c", 800], o.src === "fac" ? [`Бохирдолд өртөх худаг: ${R.wq} / ${W.wells.length}`, "#b91c1c", 800] : null,
      st.pt ? [ptText(), R.pq <= o.nr ? "#b91c1c" : "#15803d", 800] : ["Гадаргад дарж төлөвлөсөн барилгын цэгийг шалгана", "#64748b", 600]], 624, y, 386, 21, 13.5);
    y += 8;
    tx(c, o.vary ? (o.src === "well" ? "r = 30 + 5·Q (дебит, л/с) — сургалтын утга"
      : o.src === "fac" ? "r: шатахуун 100, үйлдвэр 250, хогийн цэг 400 м — сургалтын утга" : "r = d·(0.6 + 0.8·x/X) — урсгалын доош өргөсөнө")
      : "Тогтмол зай: бүх объектод ижил r = d", 624, y, { s: 12.5, w: 600, c: "#475569", max: 386 });
    S.brd.dirty();
  }
  function chart() {
    const o = R.o, L1 = st.log.filter((r) => r[0] === o.src && !r[2] && r[3] === 1 && r[5] === o.ns).sort((a, b) => a[1] - b[1]);
    X.plotSet(0, L1.filter((r) => r[4]).map((r) => [r[1], r[6]])); X.plotSet(1, L1.filter((r) => !r[4]).map((r) => [r[1], r[7]]));
  }
  function rec() {
    const o = R.o; X.row([BFSS[o.src], o.vary ? "атрибут" : nfi(o.d), o.nr, o.diss ? "тийм" : "үгүй", o.ns, +ha(R.diss).toFixed(2), +ha(R.sep).toFixed(2), R.nb, o.src === "fac" ? R.wq : "—"]);
    st.log.push([o.src, o.d, o.vary ? 1 : 0, o.nr, o.diss ? 1 : 0, o.ns, +ha(R.diss).toFixed(2), +ha(R.diss + (R.sep - R.diss)).toFixed(2), R.nb]); if (st.log.length > 40) st.log.shift();
    X.step(1); if (o.vary || o.nr > 1) X.step(2); X.note(`Бүртгэв: ${BFSS[o.src]}, ${nf(ha(R.diss), 1)} га, ${R.nb} барилга`); chart();
  }
  function score() {
    const L1 = st.log, fx = {}; L1.filter((r) => !r[2]).forEach((r) => (fx[r[0]] ||= new Set()).add(r[1]));
    const c1 = Object.values(fx).some((s) => s.size >= 3), c2 = L1.some((r) => r[2]), c3 = L1.some((r) => r[3] >= 3), c4 = L1.some((a) => a[4] && L1.some((b) => !b[4] && b[0] === a[0] && b[1] === a[1] && b[2] === a[2]));
    const c5 = new Set(L1.map((r) => r[5])).size >= 2, rr = L1.find((r) => r[0] === "river" && !r[2] && r[1] === 100 && r[3] === 1), c6 = !!rr && st.picks >= 1;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг төрлийн объектод 3 ба түүнээс олон тогтмол зайгаар буфер хийж бүртгэсэн (20)<br>${ok(c2)} Атрибутаар хувьсах буфер (15)<br>` +
      `${ok(c3)} 3 ба түүнээс олон цагираг (15)<br>${ok(c4)} Ижил буферийг нэгтгэсэн ба салангид хэлбэрээр харьцуулсан (15)<br>${ok(c5)} Тойргийн ойролцооллыг 2 ба түүнээс олон n-ээр туршсан (15)<br>` +
      `${ok(c6)} Голын 100 м хамгаалалтын бүсийг (1 цагираг) бүртгэж, төлөвлөсөн цэгийг шалгасан (20)${rr ? ` — бүсэд ${rr[8]} барилга орсон` : ""}<br>` +
      "Лавлах: олон өнцөгтийн талбайн алдаа 1 − n·sin(2π/n)/(2π): n = 16 → 2.6 %, n = 64 → 0.16 %. " +
      "Давхцсан бүсийг нэгтгэхгүй бол талбай давхар тоологдоно. Хамгаалалтын зай — сургалтын утга; бодит зайг хууль, стандартаас авна.");
    X.step(5);
  }
  return {
    title: "Буферийн шинжилгээ: тогтмол ба хувьсах зай, цагираг, нэгтгэх",
    goal: "Худаг, гол, бохирдлын эх үүсвэрийн эргэн тойронд <b>буфер</b> (тодорхой зайн бүс) байгуулж: <b>тогтмол</b> ба <b>атрибутаар хувьсах</b> зай, <b>олон цагираг</b>, " +
      "<b>нэгтгэсэн</b> (dissolve) ба <b>салангид</b> бүсийн талбайн ялгаа, тойргийг олон өнцөгтөөр ойролцоолох алдааг хэмжих; хамгаалалтын бүсэд орсон барилга, худгийг тоолж, төлөвлөсөн цэгийг шалгах.",
    kit: ["Худаг 9 (дебит → бүсийн радиус)", "Гол (шугам)", "Бохирдлын эх үүсвэр 6 (ангилал → нөлөөллийн зай)", "Барилга 150", "Буферийн растер 10 м", "3D бүсийн цилиндр", "Төлөвлөсөн цэг (дарж тавина)"],
    theory: "<b>Буфер</b> — объектоос d зайн доторх бүх цэгийн олонлог: цэгийн буфер = тойрог, шугамын буфер = хэрчим бүрийн «капсул» (2dL + πd²)-ийн нэгдэл.<br>" +
      "<b>Хувьсах буфер:</b> d = f(атрибут) — жишээ нь худгийн дебит, эх үүсвэрийн ангилал. <b>Цагираг:</b> d, 2d, 3d … (бүсчилсэн нөлөө, зайн бууралт).<br>" +
      "<b>Нэгтгэх (dissolve):</b> давхцсан бүсийн дотоод хилийг арилгана; салангид бүсийн нийлбэр − нэгтгэсэн талбай = давхцал.<br>" +
      "GIS програм тойргийг n оройтой олон өнцөгтөөр зурна: A<sub>n</sub> = (n/2)·r²·sin(2π/n) → n → ∞ үед πr². Бүсийн зай, радиусын томьёо — сургалтын утга.",
    safety: "Компьютерийн ажил. Хээрт худгийн эрүүл ахуйн бүс, голын хамгаалалтын бүсийн хилийг тэмдэгтээр тэмдэглэж, бохирдлын эх үүсвэр (шатахуун, хог)-ийн ойролцоо хамгаалалтын хувцастай ажиллана. " +
      "Шийдвэрт хэрэглэх зайг хууль, стандартаас авч, буферийн зайг тухайн проекцын метрээр (градусаар биш) тооцно.",
    steps: ["Худгийн бүсийг 3 өөр тогтмол зайгаар байгуулж «Бүртгэх».", "«Атрибутаар хувьсах» ба 3–4 цагираг асааж харьцуулна.",
      "«Нэгтгэх»-ийг асааж/унтрааж давхцсан талбайг хэмжинэ; тойргийн оройн тоог сольж алдааг харна.",
      "Голын 100 м хамгаалалтын бүс (1 цагираг)-ийг бүртгэж, бүсэд орсон барилгыг тоолно.", "Гадаргад дарж төлөвлөсөн барилгын цэг тавьж бүсэд орох эсэхийг шалгана.", "«Дүгнэлт» — оноо ба тайлбар."],
    params: [
      { k: "src", n: "Объект", opts: Object.entries(BFS), v: "well" },
      { k: "d", n: "Буферийн зай d", u: "м", min: 25, max: 500, step: 25, v: 100 },
      { k: "vary", n: "Атрибутаар хувьсах зай", bool: true, v: false },
      { k: "rings", n: "Цагирагийн тоо", min: 1, max: 4, step: 1, v: 1 },
      { k: "diss", n: "Нэгтгэх (dissolve)", bool: true, v: true },
      { k: "segs", n: "Тойргийн оройн тоо n", opts: [[8, "8"], [16, "16"], [32, "32"], [64, "64"]], v: 32 },
    ],
    actions: [{ k: "rec", n: "Буферийг бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Буферийн зай d, м", y: "Талбай, га", type: "line", series: [{ n: "Нэгтгэсэн", c: "#dc2626" }, { n: "Салангид нийлбэр", c: "#7c3aed" }] },
    cols: ["Объект", "d, м", "Цагираг", "Нэгтгэсэн", "n", "Талбай, га", "Салангид, га", "Барилга", "Худаг"],
    view: camView(K, 0),
    reset() { st.seed = seed0(); st.log = []; st.picks = 0; st.pt = null; X.clearRows(); X.result(null); build(); },
    onParam(k) { if (k === "diss" || k === "segs") X.step(2); compute(); },
    onAction(k) { if (k === "rec") rec(); else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ зохиомол газар (seed) үүсгэв"); } else if (k === "chk") score(); },
    read: () => [["Нэгтгэсэн талбай", nf(ha(R?.diss), 1), "га"], ["Салангид нийлбэр", nf(ha(R?.sep), 1), "га"], ["Давхцал", nf(ha(R?.ov), 1), "га"], ["Бүсэд орсон барилга", String(R?.nb ?? 0)],
      ["Өртсөн хүн ам", nfi(R?.pop)], ["Ойролцооллын алдаа", nf(R?.err, 2), "%"], ["Төлөвлөсөн цэг", st.pt ? (R?.pq <= R?.o.nr ? "бүсэд орсон" : "бүсээс гадна") : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, picks: st.picks, pt: st.pt }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.picks = Math.round(num(s.picks, 0, 1e6, 0));
      st.pt = Array.isArray(s.pt) && s.pt.length === 2 ? [num(s.pt[0], 0, EXT[2], 960), num(s.pt[1], 0, EXT[3], 600)] : null;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 9).map((r) => [oneOf(r[0], Object.keys(BFS), "well"), Math.round(num(r[1], 25, 500, 100)), r[2] ? 1 : 0,
        Math.round(num(r[3], 1, 4, 1)), r[4] ? 1 : 0, oneOf(r[5], [8, 16, 32, 64], 32), num(r[6], 0, 1e5, 0), num(r[7], 0, 1e5, 0), Math.round(num(r[8], 0, 1e4, 0))]);
      if (sd !== st.seed) { st.seed = sd; build(); } else compute();
    },
    dispose() { S.dispose(); cyls.forEach((m) => K.root.remove(m)); cyl.dispose(); },
  };
};

/* ======================= overlay — давхцуулалт ба олон шалгуурт тохиромж ======================= */
const OVOP = { inter: "Огтлолцол (A ∩ B)", union: "Нэгдэл (A ∪ B)", ident: "Адилтгал (A-г B-ээр хуваах)", erase: "Ялгавар (A − B)", sym: "Тэгш хэмт ялгавар (A △ B)" };
const OVS = { inter: "Огтлолцол", union: "Нэгдэл", ident: "Адилтгал", erase: "Ялгавар", sym: "Тэгш хэмт ялгавар" };
const CRN = ["Налуу", "Замын ойр", "Голоос зай", "Газрын бүрхэвч"], CRC = ["#a16207", "#475569", "#0284c7", "#16a34a"], PCC = { I: "#7c3aed", A: "#f59e0b", B: "#0ea5e9" };
const SCL = ["1–3", "3–5", "5–7", "7–9", "9–10"], SCB = [1, 3, 5, 7, 9, 10.001];
const crit = (W) => {
  if (W.crit) return W.crit; const n = GW * GH, s = [0, 1, 2, 3].map(() => new Float32Array(n)), ex = new Uint8Array(n);
  for (let j = 0, k = 0; j < GH; j++) for (let i = 0; i < GW; i++, k++) {
    const sl = W.slp.a[k], dr = W.dRoad.a[k], dv = W.dRiv.a[k], lc = W.lc.a[k], p = [i * CELL, EXT[3] - j * CELL];
    s[0][k] = sl < 2 ? 10 : sl < 5 ? 8 : sl < 8 ? 6 : sl < 12 ? 3 : 1; s[1][k] = dr < 100 ? 10 : dr < 250 ? 8 : dr < 500 ? 5 : dr < 800 ? 3 : 1;
    s[2][k] = dv < 100 ? 1 : dv < 200 ? 5 : dv < 600 ? 10 : dv < 900 ? 7 : 4; s[3][k] = [0, 2, 8, 5, 6][lc];
    ex[k] = (lc === 0 ? 1 : 0) | (inPoly(p, W.flood) ? 2 : 0) | (inPoly(p, W.prot) ? 4 : 0);
  }
  return (W.crit = { s, ex });
};
M.overlay = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [], picks: 0, pk: null };
  let W = null, V = null, Q = null, C = null; const SC = new Float32Array(GW * GH), LB = new Int32Array(GW * GH);
  const S = mkScene(X, K, G, { title: "Давхцуулалт", tag: "Зохиомол газар — дарж хэсэг/нүдний атрибут шалгана", pick: (x, y) => pick(x, y) });
  const PL = mkPlates(X, K, G, { names: CRN, cols: CRC, w: S.sz * 0.86, d: S.sz * 0.86 * 0.625, at: S.tat, y0: 1.3, gap: 0.46 });
  const scv = document.createElement("canvas"); scv.width = GW; scv.height = GH; const sctx = scv.getContext("2d"), sim = sctx.createImageData(GW, GH);
  const ccv = document.createElement("canvas"); ccv.width = GW; ccv.height = GH; const cctx = ccv.getContext("2d"), cim = cctx.createImageData(GW, GH);
  let flag = null;
  function build() { W = world(st.seed); C = crit(W); S.build(W); if (!flag) flag = S.mark(960, 600, "#facc15", 1.6); vec(); mca(); paint(); }
  const Bz = () => [{ name: "Үерийн бүс", r: W.flood }, { name: "Хамгаалалттай бүс", r: W.prot }];
  function vec() {
    const A = W.par, Bs = Bz(), I = [], AmB = [], BmA = [];
    for (const a of A) for (const b of Bs) { const r = clipConvex(a.r, b.r); if (r) I.push({ r, t: "I", a: a.name, b: b.name }); }
    for (const a of A) for (const r of eraseAll([a.r], Bs.map((b) => b.r))) AmB.push({ r, t: "A", a: a.name, b: "—" });
    for (const b of Bs) for (const r of eraseAll([b.r], A.map((a) => a.r))) BmA.push({ r, t: "B", a: "—", b: b.name });
    const op = P.op, out = op === "inter" ? I : op === "union" ? [...I, ...AmB, ...BmA] : op === "ident" ? [...I, ...AmB] : op === "erase" ? AmB : [...AmB, ...BmA];
    const sa = (L0) => L0.reduce((s, q) => s + parea(q.r), 0);
    V = { out, aA: sa(A), aB: sa(Bs), aI: sa(I), aAmB: sa(AmB), aBmA: sa(BmA), area: sa(out) };
  }
  const wts = () => { const w = [+P.w1, +P.w2, +P.w3, +P.w4], s = w.reduce((a, b) => a + b, 0); return s > 0 ? w.map((v) => v / s) : [0.25, 0.25, 0.25, 0.25]; };
  function mca() {
    const w = wts(), ex = !!P.excl, thr = +P.thr, n = GW * GH, cls = [0, 0, 0, 0, 0];
    for (let k = 0; k < n; k++) { let v = 0; for (let q = 0; q < 4; q++) v += w[q] * C.s[q][k]; SC[k] = ex && C.ex[k] ? -1 : v; const c0 = SC[k] < 0 ? -1 : Math.min(4, Math.max(0, SCB.findIndex((b,
      q) => v >= b && v < SCB[q + 1]))); if (c0 >= 0) cls[c0]++; }
    LB.fill(0); let best = null, nl = 0; const qq = new Int32Array(n);
    for (let k0 = 0; k0 < n; k0++) { if (LB[k0] || !(SC[k0] >= thr)) continue; nl++; let h = 0, t = 0, cnt = 0, sum = 0, sx = 0, sy = 0, bad = 0; qq[t++] = k0; LB[k0] = nl;
      while (h < t) { const k = qq[h++], i = k % GW, j = (k / GW) | 0; cnt++; sum += SC[k]; sx += i; sy += j; if (C.ex[k] & 6) bad++;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= GW || jj >= GH) continue; const kk = jj * GW + ii;
          if (!LB[kk] && SC[kk] >= thr) { LB[kk] = nl; qq[t++] = kk; } } }
      if (!best || cnt > best.n) best = { id: nl, n: cnt, mean: sum / cnt, x: sx / cnt * CELL, y: EXT[3] - sy / cnt * CELL, bad }; }
    const tot = cls.reduce((a, b) => a + b, 0) || 1;
    Q = { w, ex, thr, cls: cls.map((v) => v / tot * 100), best, area: best ? ha(best.n * CELL * CELL) : 0, cand: ha(LB.reduce((a, v) => a + (v ? 1 : 0), 0) * CELL * CELL) };
  }
  function rasters() {
    const d = sim.data, e = cim.data;
    for (let k = 0; k < GW * GH; k++) { const v = SC[k]; if (v < 0) { d[k * 4] = 120; d[k * 4 + 1] = 113; d[k * 4 + 2] = 108; d[k * 4 + 3] = 200; }
      else { const c = cmap("viridis", clamp((v - 1) / 9, 0, 1)); d[k * 4] = c[0]; d[k * 4 + 1] = c[1]; d[k * 4 + 2] = c[2]; d[k * 4 + 3] = 215; }
      const on = Q.best && LB[k] === Q.best.id; e[k * 4] = 250; e[k * 4 + 1] = 204; e[k * 4 + 2] = 21; e[k * 4 + 3] = on ? 235 : 0; }
    sctx.putImageData(sim, 0, 0); cctx.putImageData(cim, 0, 0);
  }
  function drawVec(c, F, k, o = {}) {
    const op = P.op;
    for (const q of V.out) fillR(c, F, q.r, PCC[q.t] + "b0", "#1e1b4b", 1.6 * k);
    if (st.pk?.t === "v" && V.out[st.pk.i]) fillR(c, F, V.out[st.pk.i].r, null, "#facc15", 6 * k);
    for (const a of W.par) fillR(c, F, a.r, null, "#9a3412", 2.4 * k, [9 * k, 6 * k]);
    for (const b of Bz()) fillR(c, F, b.r, null, "#075985", 2.4 * k, [3 * k, 5 * k]);
    if (o.lab !== false) { for (const a of W.par) { const ce = cen(a.r); tx(c, a.name, F.X(ce[0]), F.Y(ce[1]), { s: 17 * k, w: 800, a: "center", c: "#7c2d12", halo: "#fff" }); }
      for (const b of Bz()) { const ce = cen(b.r); tx(c, b.name, F.X(ce[0]), F.Y(ce[1]) + 22 * k, { s: 16 * k, w: 800, a: "center", c: "#0c4a6e", halo: "#fff" }); } }
    void op;
  }
  function drawMca(c, F, k) {
    c.imageSmoothingEnabled = false; c.drawImage(scv, F.ox, F.oy, F.W, F.H); c.drawImage(ccv, F.ox, F.oy, F.W, F.H); c.imageSmoothingEnabled = true;
    if (Q.ex) { fillR(c, F, W.flood, null, "#1e3a8a", 2.4 * k, [8 * k, 5 * k]); fillR(c, F, W.prot, null, "#14532d", 2.4 * k, [8 * k, 5 * k]); }
    if (Q.best) { dot(c, F.X(Q.best.x), F.Y(Q.best.y), 9 * k, "#facc15", "#0f172a", 2.5 * k); tx(c, `${nf(Q.area, 1)} га · ${nf(Q.best.mean, 1)}`, F.X(Q.best.x), F.Y(Q.best.y) - 20 * k, { s: 17 * k, w: 800,
      a: "center", halo: "#fff" }); }
    if (st.pk?.t === "c") dot(c, F.X(st.pk.x), F.Y(st.pk.y), 8 * k, "#ffffff", "#dc2626", 3 * k);
  }
  function plates() {
    const vecP = P.part === "vec"; [0, 1, 2, 3].forEach((i) => PL.show(i, !vecP || i < 2));
    if (vecP) {
      PL.draw(0, (c, F, k) => { for (const a of W.par) { fillR(c, F, a.r, "rgba(245,158,11,.75)", "#7c2d12", 3); const ce = cen(a.r); tx(c, a.name, F.X(ce[0]), F.Y(ce[1]), { s: 22, w: 800, a: "center", halo: "#fff" });
        } void k; });
      PL.draw(1, (c, F) => { for (const b of Bz()) { fillR(c, F, b.r, "rgba(14,165,233,.7)", "#0c4a6e", 3); const ce = cen(b.r); tx(c, b.name, F.X(ce[0]), F.Y(ce[1]), { s: 20, w: 800, a: "center", halo: "#fff" }); } });
      PL.name(0, "A: газрын талбай (4)"); PL.name(1, "B: бүс (2)");
    } else {
      const tmp = document.createElement("canvas"); tmp.width = GW; tmp.height = GH; const tc = tmp.getContext("2d"), im = tc.createImageData(GW, GH);
      for (let q = 0; q < 4; q++) { for (let k = 0; k < GW * GH; k++) { const c = cmap("viridis", (C.s[q][k] - 1) / 9); im.data[k * 4] = c[0]; im.data[k * 4 + 1] = c[1]; im.data[k * 4 + 2] = c[2];
        im.data[k * 4 + 3] = 200; }
        tc.putImageData(im, 0, 0); PL.draw(q, (c, F) => { c.imageSmoothingEnabled = false; c.drawImage(tmp, F.ox, F.oy, F.W, F.H); tx(c, `${CRN[q]} · жин ${nf(Q.w[q] * 100, 0)} %`, 18, 22, { s: 22, w: 800,
          halo: "#fff" }); });
        PL.name(q, `${CRN[q]} (${nf(Q.w[q] * 100, 0)} %)`); }
    }
  }
  function pick(x, y) {
    if (P.part === "vec") { const i = V.out.findIndex((q) => inPoly([x, y], q.r)); if (i < 0) { X.note("Энэ цэгт үр дүнгийн хэсэг алга", true); return; } st.pk = { t: "v", i }; }
    else st.pk = { t: "c", x: Math.round(x), y: Math.round(y) };
    st.picks++; X.note(pkText()); X.step(3); paint();
  }
  function pkText() {
    const p = st.pk; if (!p) return "";
    if (p.t === "v") { const q = V.out[p.i]; return q ? `Хэсэг: A = ${q.a}, B = ${q.b}, ${nf(ha(parea(q.r)), 2)} га` : ""; }
    const [i, j] = toIJ(p.x, p.y), k = j * GW + i; return `Нүд: налуу ${C.s[0][k]}, зам ${C.s[1][k]}, гол ${C.s[2][k]}, бүрхэвч ${C.s[3][k]} → ${SC[k] < 0 ? "хасагдсан" : nf(SC[k], 1)}`;
  }
  function paint() {
    const vp = P.part === "vec"; if (!vp) rasters();
    S.paint((c, F, k) => (vp ? drawVec(c, F, k) : drawMca(c, F, k)));
    if (flag) { flag.m.visible = !vp && !!Q.best; if (Q.best) S.move(flag, Q.best.x, Q.best.y); }
    plates(); drawBoard(); chart();
  }
  function drawBoard() {
    const c = S.brd.ctx, Wc = 1024, vp = P.part === "vec"; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, Wc, 640);
    title(c, Wc, vp ? "Вектор давхцуулалт — " + OVS[P.op] : "Олон шалгуурт жинлэсэн давхцуулалт", vp ? `${V.out.length} хэсэг` : `босго ≥ ${nf(Q.thr, 1)}`);
    const F = frame(EXT, 6, 40, 600, 380, 4), k = F.s / 0.6; c.fillStyle = "#f8fafc"; c.fillRect(F.ox, F.oy, F.W, F.H); drawBase(c, F, W, k);
    if (vp) drawVec(c, F, k, { lab: true }); else drawMca(c, F, k);
    sbar(c, F, F.ox + 10, F.oy + F.H - 16); north(c, F.ox + F.W - 18, F.oy + 30);
    if (vp) {
      let y = box(c, 6, 426, 600, 208, "Талбайн тэнцэл");
      y = lns(c, [[`A = ${nf(ha(V.aA), 2)} га · B = ${nf(ha(V.aB), 2)} га · A ∩ B = ${nf(ha(V.aI), 2)} га`, "#334155", 700],
        [`A ∪ B = A + B − A ∩ B = ${nf(ha(V.aA + V.aB - V.aI), 2)} га  (хэсгүүдээр: ${nf(ha(V.aI + V.aAmB + V.aBmA), 2)} га)`, "#6d28d9", 800],
        [`A − B = ${nf(ha(V.aAmB), 2)} га · B − A = ${nf(ha(V.aBmA), 2)} га · A △ B = ${nf(ha(V.aAmB + V.aBmA), 2)} га`, "#334155", 700],
        [`Адилтгал: A-ийн талбай хадгалагдана (${nf(ha(V.aI + V.aAmB), 2)} = ${nf(ha(V.aA), 2)} га), B-ийн атрибут нэмэгдэнэ`, "#334155", 600]], 18, y, 576, 22, 13.5);
      [["A ∩ B", PCC.I], ["A − B", PCC.A], ["B − A", PCC.B]].forEach(([t, col], q) => { c.fillStyle = col; c.fillRect(18 + q * 150, y + 6, 16, 14); tx(c, t, 40 + q * 150, y + 13, { s: 13, w: 700 }); });
      y = box(c, 614, 40, 404, 594, `Үр дүнгийн хүснэгт: ${OVS[P.op]}`);
      tx(c, "№  A (талбай)  B (бүс)              га", 624, y, { s: 12.5, w: 700, m: true, c: "#475569", max: 386 }); y += 22;
      V.out.slice(0, 18).forEach((q, i) => { c.fillStyle = PCC[q.t]; c.fillRect(624, y - 7, 8, 14); tx(c, `${String(i + 1).padStart(2)} ${q.a.padEnd(10)} ${q.b.padEnd(18)} ${nf(ha(parea(q.r)), 2).padStart(6)}`, 636, y,
        { s: 12.5, w: 600, m: true, max: 376, c: st.pk?.t === "v" && st.pk.i === i ? "#b45309" : "#1e293b" }); y += 20; });
      if (V.out.length > 18) tx(c, `… дахиад ${V.out.length - 18}`, 624, y, { s: 12, c: "#64748b" }); else if (!V.out.length) tx(c, "Үр дүн хоосон", 624, y, { s: 13, w: 700, c: "#b91c1c" });
      tx(c, `Нийт талбай: ${nf(ha(V.area), 2)} га`, 624, 612, { s: 14, w: 800, c: "#0f172a" });
    } else {
      let y = box(c, 6, 426, 600, 208, "Шалгуурын жин ба дахин ангилал (1–10)");
      hbars(c, 18, y - 6, 290, 96, CRN.map((t, q) => [t, +(Q.w[q] * 100).toFixed(1), CRC[q]]), { fmt: (v) => nf(v, 0) + " %", lw: 110 });
      lns(c, ["Налуу: < 2° → 10, < 5° → 8, < 8° → 6, < 12° → 3", "Зам: < 100 м → 10, < 250 → 8, < 500 → 5", "Гол: 200–600 м → 10, < 100 м → 1", "Бүрхэвч: бэлчээр 8, суурьшил 6, тариалан 5, ой 2"],
        318, y, 280, 20, 12);
      tx(c, `S = Σ wᵢ·sᵢ · хязгаарлалт: ${Q.ex ? "үер, хамгаалалттай бүс, ус хасагдсан" : "ашиглаагүй"}`, 18, 616, { s: 13, w: 700, c: Q.ex ? "#15803d" : "#b45309", max: 580 });
      y = box(c, 614, 40, 404, 594, "Тохиромжийн үр дүн");
      y = lns(c, [[`Нэр дэвшигч талбай (S ≥ ${nf(Q.thr, 1)}): ${nf(Q.cand, 1)} га`, "#0f172a", 800],
        Q.best ? [`Хамгийн том талбай: ${nf(Q.area, 2)} га · дундаж S = ${nf(Q.best.mean, 2)}`, "#a16207", 800] : ["Босгыг давсан нүд алга — босгыг бууруул", "#b91c1c", 800],
        Q.best ? [Q.best.bad ? `Анхаар: ${Q.best.bad} нүд үер/хамгаалалттай бүсэд` : "Хязгаарлалттай бүсгүй ✓", Q.best.bad ? "#b91c1c" : "#15803d", 700] : null,
        Q.best ? [`Төв: x = ${nfi(Q.best.x)} м, y = ${nfi(Q.best.y)} м`, "#334155", 600] : null, null, ["Тохиромжийн ангиллын талбай, %", "#334155", 800]], 624, y, 386, 21, 13.5);
      hbars(c, 624, y, 386, 130, SCL.map((t, q) => [t, +Q.cls[q].toFixed(1), cmapHex("viridis", (q + 0.5) / 5)]), { fmt: (v) => nf(v, 1) + " %", lw: 70 });
      y += 140; legendBar(c, "viridis", 1, 10, 624, y, 380, 14, "", { s: 11, color: "#334155" });
      if (st.pk?.t === "c") tx(c, pkText(), 624, y + 50, { s: 12, w: 700, c: "#b45309", max: 386 });
    }
    S.brd.dirty();
  }
  function chart() {
    if (P.part === "vec") X.bars([["A ∩ B", +ha(V.aI).toFixed(2), PCC.I], ["A − B", +ha(V.aAmB).toFixed(2), PCC.A], ["B − A", +ha(V.aBmA).toFixed(2), PCC.B], ["Үр дүн", +ha(V.area).toFixed(2), "#334155"]]);
    else X.bars(SCL.map((t, q) => [t, +Q.cls[q].toFixed(1), cmapHex("viridis", (q + 0.5) / 5)]));
  }
  function rec() {
    if (P.part === "vec") { X.row(["Вектор", OVS[P.op], V.out.length, +ha(V.area).toFixed(2), "—", "—"]); st.log.push(["v", P.op, V.out.length, +ha(V.area).toFixed(3), 0, 0, 0, 0, 0, 0]); X.step(1); }
    else { const w = Q.w.map((v) => Math.round(v * 100)); X.row(["Олон шалгуур", w.join("/"), Q.ex ? "тийм" : "үгүй", Q.best ? +Q.area.toFixed(2) : 0, Q.best ? +Q.best.mean.toFixed(2) : "—",
      Q.best?.bad ? "бүсэд" : "✓"]);
      st.log.push(["m", w.join("/"), Q.ex ? 1 : 0, +Q.area.toFixed(2), Q.best ? +Q.best.mean.toFixed(2) : 0, Q.best?.bad ? 1 : 0, +Q.thr, 0, 0, 0]); X.step(2); if (Q.ex) X.step(4); }
    if (st.log.length > 40) st.log.shift(); X.note("Давхцуулалтын үр дүнг бүртгэв");
  }
  function score() {
    const L1 = st.log, vo = new Set(L1.filter((r) => r[0] === "v").map((r) => r[1])), mm = L1.filter((r) => r[0] === "m");
    const c1 = vo.size >= 3, c2 = vo.has("union") && vo.has("inter"), c3 = new Set(mm.map((r) => r[1])).size >= 2, c4 = mm.some((r) => r[2]), c5 = mm.some((r) => r[2] && r[3] >= 3 && r[4] >= 7 && !r[5]),
      c6 = st.picks >= 2, c7 = L1.length >= 5;
    const sc = (c1 ? 20 : 0) + (c2 ? 10 : 0) + (c3 ? 20 : 0) + (c4 ? 10 : 0) + (c5 ? 20 : 0) + (c6 ? 10 : 0) + (c7 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${vo.size} төрлийн вектор давхцуулалт (≥ 3, 20)<br>${ok(c2)} Нэгдэл ба огтлолцлыг хоёуланг нь хийж талбайн тэнцлийг шалгасан: ` +
      `A ∪ B = ${nf(ha(V.aA + V.aB - V.aI), 2)} га (10)<br>${ok(c3)} 2 ба түүнээс олон жингийн хувилбараар мэдрэмжийг туршсан (20)<br>${ok(c4)} Хязгаарлалтын (хасах) давхарга хэрэглэсэн (10)<br>` +
      `${ok(c5)} ≥ 3 га, дундаж S ≥ 7, хязгаарлалттай бүсгүй талбай олсон (20)<br>${ok(c6)} Газрын зураг дээр ${st.picks} хэсэг/нүд шалгасан (≥ 2, 10)<br>${ok(c7)} ${L1.length} үр дүн бүртгэсэн (≥ 5, 10)<br>` +
      "Лавлах: жинлэсэн давхцуулалт S = Σwᵢsᵢ (Σwᵢ = 1); шалгуурыг ижил хуваарьт (1–10) дахин ангилж, хязгаарлалтыг (0/1) үржүүлнэ. Жин өөрчлөхөд байршил өөрчлөгдвөл шийдвэр жинд мэдрэмтгий.");
    X.step(5);
  }
  return {
    title: "Давхцуулалт: огтлолцол, нэгдэл, ялгавар ба олон шалгуурт тохиромж",
    goal: "Газрын <b>талбай</b> (A) ба <b>бүс</b> (B: үерийн, хамгаалалттай) давхаргыг <b>огтлолцол, нэгдэл, адилтгал, ялгавар, тэгш хэмт ялгавар</b>-аар давхцуулж хэсгүүдийн атрибут, талбайг харьцуулах, " +
      "талбайн тэнцлийг (A ∪ B = A + B − A ∩ B) шалгах; налуу, зам, гол, бүрхэвчийн 4 шалгуурыг <b>жинлэн давхцуулж</b>, хязгаарлалт хэрэглэн барилга барих хамгийн тохиромжтой газрыг сонгох.",
    kit: ["A: газрын талбай 4 (полигон)", "B: үерийн ба хамгаалалттай бүс", "Шалгуурын растер 4 (129 × 81, 15 м)", "Жин, босго, хязгаарлалт", "Давхаргын хавтан (3D)", "Хамгийн том тохиромжтой талбай (тугаар)"],
    theory: "<b>Вектор давхцуулалт:</b> огтлолцол A ∩ B — хоёуланд нь орсон хэсэг, хоёр давхаргын атрибуттай; нэгдэл A ∪ B — бүх хэсэг; адилтгал — A-ийн хүрээнд B-ээр хуваана; ялгавар A − B; " +
      "тэгш хэмт ялгавар A △ B = (A − B) ∪ (B − A). Гүдгэр полигоныг Сазерленд–Ходжманы аргаар тасална.<br>" +
      "<b>Олон шалгуурт шинжилгээ</b> (жинлэсэн давхцуулалт): шалгуур бүрийг нэг хуваарьт (1–10) дахин ангилж, S = Σ w<sub>i</sub>·s<sub>i</sub>, Σw<sub>i</sub> = 1; хязгаарлалт (ус, үер, хамгаалалттай бүс) нь 0. " +
      "Босгоос дээш нүдний холбоотой (4 хөрш) бүлгээс хамгийн томыг сонгоно. Ангиллын хуваарь — сургалтын утга.",
    safety: "Компьютерийн ажил. Давхцуулалтад өөр өөр нарийвчлал, огноотой давхарга хэрэглэвэл «хуурамч жижиг хэсэг» (sliver) үүснэ — нэг координатын систем, ижил масштабтай өгөгдөл ашиглана. " +
      "Жинг мэргэжилтнүүдийн санал, оролцоотойгоор тогтоож, үр дүнг газар дээр нь шалгана.",
    steps: ["«Вектор давхцуулалт»: огтлолцол, нэгдэл, ялгавар … үйлдлүүдийг сольж «Бүртгэх».", "Нэгдэл ба огтлолцлын талбайгаар тэнцлийг шалгана.", "«Олон шалгуур»: жинг өөрчилж 2+ хувилбар бүртгэнэ.",
      "Газрын зураг дээр дарж хэсэг/нүдний атрибутыг уншина.", "Хязгаарлалтыг асааж ≥ 3 га, S ≥ 7 талбай олно.", "«Дүгнэлт» — оноо ба тайлбар."],
    params: [
      { k: "part", n: "Шинжилгээ", opts: [["vec", "Вектор давхцуулалт"], ["mca", "Олон шалгуурт тохиромж"]], v: "vec" },
      { k: "op", n: "Вектор үйлдэл", opts: Object.entries(OVOP), v: "inter" },
      { k: "w1", n: "Жин: налуу", u: "%", min: 0, max: 100, step: 5, v: 25 },
      { k: "w2", n: "Жин: замын ойр", u: "%", min: 0, max: 100, step: 5, v: 25 },
      { k: "w3", n: "Жин: голоос зай", u: "%", min: 0, max: 100, step: 5, v: 25 },
      { k: "w4", n: "Жин: газрын бүрхэвч", u: "%", min: 0, max: 100, step: 5, v: 25 },
      { k: "excl", n: "Хязгаарлалт: ус, үер, хамгаалалттай бүсийг хасах", bool: true, v: false },
      { k: "thr", n: "Тохиромжийн босго S ≥", min: 5, max: 9.5, step: 0.5, v: 7 },
    ],
    actions: [{ k: "rec", n: "Үр дүнг бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хэсэг / тохиромжийн анги", y: "га / %", type: "line", series: [] },
    cols: ["Шинжилгээ", "Үйлдэл / жин", "Хэсэг / хязгаар", "Талбай, га", "Дундаж S", "Бүс"],
    view: camView(K, 3),
    reset() { st.seed = seed0(); st.log = []; st.picks = 0; st.pk = null; X.clearRows(); X.result(null); build(); },
    onParam(k) { if (k === "part" || k === "op") st.pk = null; if (k === "op") vec(); else if (k !== "part") { mca(); if (k === "excl" && P.excl) X.step(4); } paint(); },
    onAction(k) { if (k === "rec") rec(); else if (k === "new") { st.seed = seed0(); st.pk = null; build(); X.note("Шинэ зохиомол газар (seed) үүсгэв"); } else if (k === "chk") score(); },
    read: () => [["Шинжилгээ", P.part === "vec" ? "Вектор" : "Олон шалгуур"], ["Үр дүнгийн хэсэг", String(V?.out.length ?? 0)], ["Үр дүнгийн талбай", nf(ha(V?.area), 2), "га"],
      ["A ∩ B", nf(ha(V?.aI), 2), "га"], ["Тохиромжтой талбай", nf(Q?.area, 2), "га"], ["Дундаж S", Q?.best ? nf(Q.best.mean, 2) : "—"], ["Сонгосон", pkText() || "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, picks: st.picks, pk: st.pk }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.picks = Math.round(num(s.picks, 0, 1e6, 0));
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 10).map((r) => [oneOf(r[0], ["v", "m"], "v"), typeof r[1] === "string" ? r[1].slice(0, 20).replace(/[^\w/]/g, "") : "",
        Math.round(num(r[2], 0, 1e4, 0)), num(r[3], 0, 1e5, 0), num(r[4], 0, 10, 0), r[5] ? 1 : 0, num(r[6], 0, 10, 0), 0, 0, 0]);
      const p = s.pk; st.pk = p && typeof p === "object" ? (p.t === "v" ? { t: "v", i: Math.round(num(p.i, 0, 60, 0)) } : p.t === "c" ? { t: "c", x: Math.round(num(p.x, 0, EXT[2], 0)), y: Math.round(num(p.y, 0, EXT[3],
        0)) } : null) : null;
      if (sd !== st.seed) { st.seed = sd; build(); } else { vec(); mca(); paint(); }
    },
    dispose() { S.dispose(); PL.dispose(); },
  };
};

/* ======================= network — замын сүлжээний шинжилгээ ======================= */
const NTK = { route: "Хамгийн богино зам (A → B)", service: "Үйлчилгээний бүс (хугацаагаар)", closest: "Хамгийн ойрын байгууламж (хуваарилалт)", tour: "Олон зогсоолтой маршрут" };
const NTS = { route: "Зам", service: "Үйлчилгээний бүс", closest: "Ойрын байгууламж", tour: "Маршрут" };
const BANDC = ["#16a34a", "#facc15", "#f97316"];
function netPrep(W) {
  if (W.adj) return; W.adj = W.nodes.map(() => []); W.E.forEach((e, k) => { W.adj[e.u].push([e.v, k]); W.adj[e.v].push([e.u, k]); });
  W.mainBr = W.E.findIndex((e) => e.br && e.u === 13);
  W.att = W.bld.map((b) => { let best = null; W.E.forEach((e, k) => { const A = W.nodes[e.u], B = W.nodes[e.v], c = segPt(b.p, A, B), d = dist(b.p, c); if (!best || d < best.d) best = { e: k, t: dist(A,
    c) / (e.len || 1), d }; }); return best; });
  const R = rx(hash(W.seed, "stops")), st = new Set(); while (st.size < 4) st.add(Math.floor(R() * W.nodes.length)); W.stops = [...st];
}
// Дийкстра (O(n²), 54 зангилаа): srcs = [[зангилаа, шошго]]; wf(e) — ирмэгийн жин; off — хаасан ирмэг
function dijk(W, srcs, wf, off) {
  const n = W.nodes.length, D = new Float64Array(n).fill(Infinity), pr = new Int32Array(n).fill(-1), lab = new Int32Array(n).fill(-1), done = new Uint8Array(n), order = []; let relax = 0;
  for (const [s, l] of srcs) { D[s] = 0; lab[s] = l; }
  for (let it = 0; it < n; it++) { let u = -1; for (let v = 0; v < n; v++) if (!done[v] && D[v] < Infinity && (u < 0 || D[v] < D[u])) u = v; if (u < 0) break; done[u] = 1; order.push(u);
    for (const [v, k] of W.adj[u]) { if (k === off) continue; relax++; const nd = D[u] + wf(W.E[k]); if (nd < D[v]) { D[v] = nd; pr[v] = u; lab[v] = lab[u]; } } }
  return { D, pr, lab, order, relax };
}
const pathOf = (R0, t) => { if (!(R0.D[t] < Infinity)) return []; const p = []; for (let v = t; v >= 0; v = R0.pr[v]) p.unshift(v); return p; };
M.network = (X, K, B, G) => {
  const P = X.p, SM = K.small, PAL = catPal(6), st = { seed: seed0(), log: [], picks: 0, turn: 0 };
  let W = null, N = null, line = null, line2 = null, wp = [], wl = [], tc = 0, rev = 0, fm = [];
  const S = mkScene(X, K, G, { title: "Сүлжээний шинжилгээ", tag: "Замын сүлжээ — дарж зангилаа сонгоно (A, B ээлжлэн)", pick: (x, y) => pick(x, y) });
  const parts = G.parts(54, { size: 0.11, color: "#f8fafc" }); for (let i = 0; i < 54; i++) parts.hide(i); parts.flush();
  const car = new T.Group(); { const b = X.box(0.12, 0.05, 0.07, "#dc2626"), c = X.box(0.06, 0.04, 0.06, "#fef2f2"); c.position.set(-0.01, 0.05, 0); car.add(b, c); K.root.add(car); car.visible = false; X.tag(b,
    "Тээврийн хэрэгсэл — маршрутаар явна"); }
  let mA = null, mB = null;
  const wt = (cost) => (cost === "time" ? (e) => e.len / (SPD[e.c] / 3.6) / 60 : (e) => e.len);
  const off = () => (P.closed ? W.mainBr : -1);
  function build() {
    W = world(st.seed); netPrep(W); S.build(W);
    const fl = [...W.sch.map((s) => [s.p, "#1d4ed8"]), ...W.cli.map((s) => [s.p, "#059669"])];
    if (!fm.length) fm = fl.map(([p, c]) => S.mark(p[0], p[1], c, 0.85)); else fl.forEach(([p], k) => S.move(fm[k], p[0], p[1]));
    if (!mA) { mA = S.mark(0, 0, "#22c55e", 1.4); mB = S.mark(0, 0, "#ef4444", 1.4); }
    if (!line) { line = S.T.line([[0, 0], [1, 1]], "#2563eb", { max: 900, r: 0.022, glow: true, lift: 0.03 }); line2 = S.T.line([[0, 0], [1, 1]], "#a855f7", { max: 900, r: 0.012, lift: 0.025 }); }
    compute();
  }
  const oN = () => clamp(Math.round(+P.o), 0, 53), dN = () => clamp(Math.round(+P.d), 0, 53);
  const fac = () => (P.fac === "cli" ? W.cli : W.sch);
  function attCost(R0, i, wf) { const a = W.att[i], e = W.E[a.e], w = wf(e); if (a.e === off()) return Math.min(R0.D[e.u] + (a.t * w), R0.D[e.v] + (1 - a.t) * w); return Math.min(R0.D[e.u] + a.t * w,
    R0.D[e.v] + (1 - a.t) * w); }
  const tourLen = (seq, dm) => { let s = 0; for (let q = 0; q < seq.length - 1; q++) s += dm[seq[q]][seq[q + 1]]; return s; };
  function compute() {
    const task = P.task, cost = P.cost, wf = wt(cost), o = oN(), d = dN();
    N = { task, cost, o, d };
    if (task === "route") {
      const R1 = dijk(W, [[o, 0]], wf, off()), R2 = dijk(W, [[o, 0]], wt(cost === "time" ? "dist" : "time"), off()), p1 = pathOf(R1, d), p2 = pathOf(R2, d);
      const len = (p) => p.reduce((s, v, q) => (q ? s + dist(W.nodes[p[q - 1]], W.nodes[v]) : 0), 0), tim = (p) => { let s = 0; for (let q = 1; q < p.length;
        q++) { const e = W.E[W.adj[p[q - 1]].find(([v]) => v === p[q])[1]]; s += e.len / (SPD[e.c] / 3.6) / 60; } return s; };
      const stop = R1.order.indexOf(d);
      Object.assign(N, { R: R1, path: p1, alt: p2, L: len(p1), Tm: tim(p1), L2: len(p2), T2: tim(p2), settled: stop < 0 ? R1.order.length : stop + 1, relax: R1.relax, eu: dist(W.nodes[o], W.nodes[d]) });
    } else if (task === "service") {
      const F0 = fac(), R1 = dijk(W, F0.map((f, k) => [f.node, k]), wt("time"), off()), bud = +P.bud, ct = W.bld.map((b, i) => attCost(R1, i, wt("time")));
      let netL = 0; W.E.forEach((e, k) => { if (k === off()) return; const a = R1.D[e.u], b = R1.D[e.v], w = e.len / (SPD[e.c] / 3.6) / 60; netL += e.len * clamp(((bud - a) + (bud - b)) / (2 * w), 0,
        1) * (a <= bud || b <= bud ? 1 : 0); });
      const cov = ct.map((c) => c <= bud), pop = W.bld.reduce((s, b, i) => s + (cov[i] ? b.pop : 0), 0), tp = W.bld.reduce((s, b) => s + b.pop, 0);
      Object.assign(N, { R: R1, bud, ct, cov, netL, nc: cov.filter(Boolean).length, pc: tp ? pop / tp * 100 : 0, path: [], alt: [] });
    } else if (task === "closest") {
      const F0 = fac(), R1 = dijk(W, F0.map((f, k) => [f.node, k]), wf, off()), Rd = dijk(W, F0.map((f, k) => [f.node, k]), wt("dist"), off());
      const al = W.bld.map((b, i) => { const a = W.att[i], e = W.E[a.e], c = attCost(R1, i, wf), l = R1.D[e.u] + a.t * wf(e) <= R1.D[e.v] + (1 - a.t) * wf(e) ? R1.lab[e.u] : R1.lab[e.v];
        const nd = attCost(Rd, i, wt("dist")) + a.d, eu = Math.max(30, dist(b.p, F0[Math.max(0, l)].p)); return { l, c, det: nd / eu }; });
      const per = F0.map((f, k) => { const q = al.filter((a) => a.l === k); return { n: q.length, c: q.reduce((s, a) => s + a.c, 0) / (q.length || 1) }; });
      Object.assign(N, { R: R1, al, per, det: al.reduce((s, a) => s + a.det, 0) / (al.length || 1), path: [], alt: [] });
    } else {
      const pts = [o, ...W.stops.filter((s) => s !== o).slice(0, 4)], dm = pts.map((a) => { const R1 = dijk(W, [[a, 0]], wf, off()); return pts.map((b) => R1.D[b]); });
      const idx = pts.map((_, q) => q), given = [...idx, 0]; let best = null;
      const perm = (a, l) => { if (l === a.length) { const seq = [0, ...a, 0], v = tourLen(seq, dm); if (!best || v < best.v) best = { v, seq }; return; } for (let q = l; q < a.length; q++) { [a[l], a[q]] = [a[q],
        a[l]]; perm(a, l + 1); [a[l], a[q]] = [a[q], a[l]]; } };
      perm(idx.slice(1), 0);
      const nn = [0], left = new Set(idx.slice(1)); while (left.size) { const u = nn[nn.length - 1]; let b = -1; for (const v of left) if (b < 0 || dm[u][v] < dm[u][b]) b = v; nn.push(b); left.delete(b); } nn.push(0);
      const full = (seq) => { const out = []; for (let q = 0; q < seq.length - 1; q++) { const R1 = dijk(W, [[pts[seq[q]], 0]], wf, off()), p = pathOf(R1, pts[seq[q + 1]]); out.push(...(q ? p.slice(1) : p));
        } return out; };
      Object.assign(N, { pts, dm, given: tourLen(given, dm), opt: best.v, nnv: tourLen(nn, dm), seq: best.seq, path: full(best.seq), alt: full(given) });
    }
    tc = 0; rev = 0; paint();
  }
  const unit = (cost) => (cost === "time" ? "мин" : "м"), fv = (v, cost) => (cost === "time" ? nf(v, 1) : nfi(v));
  function dense(p) { const out = []; for (let q = 0; q < p.length - 1; q++) { const A = W.nodes[p[q]], Bq = W.nodes[p[q + 1]], n = Math.max(1, Math.ceil(dist(A, Bq) / 25));
    for (let k = 0; k < n; k++) out.push([A[0] + (Bq[0] - A[0]) * k / n, A[1] + (Bq[1] - A[1]) * k / n]); } if (p.length) out.push(W.nodes[p[p.length - 1]].slice()); return out.slice(0, 900); }
  function pick(x, y) {
    let u = 0, bd = Infinity; W.nodes.forEach((p, k) => { const d = dist(p, [x, y]); if (d < bd) { bd = d; u = k; } });
    if (P.task === "route") { if (st.turn % 2 === 0) X.setParam("o", u); else X.setParam("d", u); st.turn++; }
    else X.setParam("o", u);
    st.picks++; X.step(0); X.note(`Зангилаа ${u} сонгов`); compute();
  }
  function paint() {
    const task = N.task;
    W.bld.forEach((b, i) => S.color(i, task === "service" ? (N.cov[i] ? "#22c55e" : "#94a3b8") : task === "closest" ? PAL[Math.max(0, N.al[i].l)] : BTC[b.ty]));
    S.paint((c, F, k) => drawMap(c, F, k));
    const showP = N.path.length > 1; line.mesh.visible = showP; line2.mesh.visible = N.alt.length > 1 && task !== "service" && task !== "closest";
    if (showP) { const dp = dense(N.path); line.set(dp.map((p) => S.ij(p[0], p[1]))); wp = dp.map((p) => S.w3(p[0], p[1], 0.05).clone()); wl = [0]; for (let q = 1; q < wp.length;
      q++) wl.push(wl[q - 1] + wp[q].distanceTo(wp[q - 1])); }
    else { wp = []; wl = []; }
    if (line2.mesh.visible) line2.set(dense(N.alt).map((p) => S.ij(p[0], p[1])));
    car.visible = wp.length > 1;
    const o = W.nodes[N.o], d = W.nodes[N.d]; S.move(mA, o[0], o[1]); S.move(mB, d[0], d[1]); mB.m.visible = task === "route";
    const R0 = N.R; if (R0) { for (let i = 0; i < 54; i++) parts.hide(i); } parts.flush();
    drawBoard(); chart();
  }
  function drawMap(c, F, k) {
    const task = N.task, R0 = N.R, offE = off();
    if (task === "service") W.E.forEach((e, q) => { if (q === offE) return; const a = R0.D[e.u], b = R0.D[e.v], A = W.nodes[e.u], Bq = W.nodes[e.v], bud = N.bud, w = e.len / (SPD[e.c] / 3.6) / 60;
      for (let s = 0; s < 8; s++) { const t0 = s / 8, t1 = (s + 1) / 8, tm = Math.min(a + (t0 + t1) / 2 * w, b + (1 - (t0 + t1) / 2) * w); if (tm > bud) continue;
        strokeL(c, F, [[A[0] + (Bq[0] - A[0]) * t0, A[1] + (Bq[1] - A[1]) * t0], [A[0] + (Bq[0] - A[0]) * t1, A[1] + (Bq[1] - A[1]) * t1]], BANDC[Math.min(2, Math.floor(tm / bud * 3))], 9 * k); } });
    if (task === "closest") W.E.forEach((e, q) => { if (q === offE) return; const l = R0.D[e.u] <= R0.D[e.v] ? R0.lab[e.u] : R0.lab[e.v]; strokeL(c, F, [W.nodes[e.u], W.nodes[e.v]], PAL[Math.max(0, l)], 7 * k); });
    if (offE >= 0) { const e = W.E[offE], m = [(W.nodes[e.u][0] + W.nodes[e.v][0]) / 2, (W.nodes[e.u][1] + W.nodes[e.v][1]) / 2], x = F.X(m[0]), y = F.Y(m[1]), r = 14 * k;
      c.strokeStyle = "#dc2626"; c.lineWidth = 6 * k; c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); c.stroke(); }
    if (task === "route") { R0.order.slice(0, N.settled).forEach((u) => dot(c, F.X(W.nodes[u][0]), F.Y(W.nodes[u][1]), 7 * k, "rgba(147,197,253,.95)", "#1e3a8a", 1.5 * k)); }
    if (N.alt.length > 1 && (task === "route" || task === "tour")) strokeL(c, F, N.alt.map((v) => W.nodes[v]), "#a855f7", 5 * k, [12 * k, 8 * k]);
    if (N.path.length > 1) strokeL(c, F, N.path.map((v) => W.nodes[v]), task === "route" && N.cost === "time" ? "#dc2626" : "#2563eb", 9 * k);
    W.bld.forEach((b, i) => { const r = 4 * k; c.fillStyle = task === "service" ? (N.cov[i] ? "#16a34a" : "#64748b") : task === "closest" ? PAL[Math.max(0, N.al[i].l)] : "#475569";
      c.fillRect(F.X(b.p[0]) - r, F.Y(b.p[1]) - r, 2 * r, 2 * r); });
    if (task === "service" || task === "closest") fac().forEach((f, q) => { tri(c, F.X(f.p[0]), F.Y(f.p[1]), 15 * k, task === "closest" ? PAL[q] : "#1d4ed8"); });
    if (task === "route") { [[N.o, "A", "#16a34a"], [N.d, "B", "#dc2626"]].forEach(([u, t, col]) => { const p = W.nodes[u]; dot(c, F.X(p[0]), F.Y(p[1]), 13 * k, col, "#fff", 2.5 * k); tx(c, t, F.X(p[0]), F.Y(p[1]) + 1,
      { s: 14 * k, w: 800, a: "center", c: "#fff" }); }); }
    if (task === "tour") N.pts.forEach((u, q) => { const p = W.nodes[u]; dot(c, F.X(p[0]), F.Y(p[1]), 13 * k, q ? "#f59e0b" : "#16a34a", "#fff", 2.5 * k); tx(c, q ? String(q) : "Д", F.X(p[0]), F.Y(p[1]) + 1,
      { s: 14 * k, w: 800, a: "center", c: "#fff" }); });
  }
  function drawBoard() {
    const c = S.brd.ctx, Wc = 1024, task = N.task, u = unit(N.cost); c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, Wc, 640);
    title(c, Wc, "Сүлжээний шинжилгээ — " + NTS[task], `${W.nodes.length} зангилаа · ${W.E.length} ирмэг${P.closed ? " · төв гүүр хаалттай" : ""}`);
    const F = frame(EXT, 6, 40, 600, 380, 4), k = F.s / 0.6; c.fillStyle = "#f8fafc"; c.fillRect(F.ox, F.oy, F.W, F.H); drawBase(c, F, W, k); drawMap(c, F, k);
    sbar(c, F, F.ox + 10, F.oy + F.H - 16); north(c, F.ox + F.W - 18, F.oy + 30);
    let y = box(c, 6, 426, 600, 208, "Дийкстрагийн алгоритм");
    y = wrapT(c, "Эхлэлээс хамгийн бага өртөгтэй (зай эсвэл цаг) шийдэгдээгүй зангилааг сонгож тогтоож, хөршүүдийн өртгийг шинэчилнэ (тайвшруулах). Сөрөг жингүй графд оновчтой зам олдоно.", 18, y, 576, 19, { s: 13.5 });
    lns(c, [[`Жин: ${N.cost === "time" ? "цаг = урт / хурд (төв 50, туслах 35, гудамж 20 км/ц — сургалтын утга)" : "зай = ирмэгийн урт, м"}`, "#334155", 700],
      task === "route" ? [`Тогтоосон зангилаа: ${N.settled} / ${W.nodes.length} · тайвшруулалт ${N.R.relax}`, "#1d4ed8", 700] : [`Олон эх үүсвэртэй Дийкстра: ${fac().length} байгууламжаас зэрэг`, "#1d4ed8", 700]], 18,
        y + 4, 576, 21, 13.5);
    y = box(c, 614, 40, 404, 594, NTK[task]);
    if (task === "route") {
      const ok1 = N.path.length > 1;
      y = lns(c, [ok1 ? [`Сонгосон жин (${N.cost === "time" ? "цаг" : "зай"}):`, "#0f172a", 800] : ["Зам олдсонгүй", "#b91c1c", 800],
        ok1 ? [`  урт ${nfi(N.L)} м · хугацаа ${nf(N.Tm, 1)} мин · ${N.path.length - 1} ирмэг`, N.cost === "time" ? "#dc2626" : "#2563eb", 700] : null,
        [`Нөгөө жин (${N.cost === "time" ? "зай" : "цаг"}) — тасархай ягаан:`, "#0f172a", 800], [`  урт ${nfi(N.L2)} м · хугацаа ${nf(N.T2, 1)} мин`, "#7e22ce", 700], null,
        [`Шулуун зай A–B: ${nfi(N.eu)} м`, "#334155", 700], [`Тойруу коэффициент: ${nf(N.L / Math.max(1, N.eu), 2)}`, "#334155", 700], null,
        [P.closed ? "Төв гүүр хаалттай — зам тойрч байна" : "«Төв гүүрийг хаах»-аар саадын нөлөөг хэмжинэ", P.closed ? "#b91c1c" : "#64748b", 700]], 624, y, 386, 22, 13.5);
    } else if (task === "service") {
      y = lns(c, [[`Хугацааны хязгаар: ${nf(N.bud, 1)} мин (${fac().length} ${P.fac === "cli" ? "эмнэлэг" : "сургууль"})`, "#0f172a", 800],
        [`Хүрэх замын урт: ${nf(N.netL / 1000, 2)} км`, "#334155", 700], [`Хамрагдсан барилга: ${N.nc} / ${W.bld.length}`, "#15803d", 800], [`Хамрагдсан хүн ам: ${nf(N.pc, 1)} %`, "#15803d", 800], null,
        ["Өнгө: хязгаарын ⅓, ⅔, 1 хүртэлх бүс", "#475569", 600]], 624, y, 386, 22, 13.5);
      BANDC.forEach((col, q) => { c.fillStyle = col; c.fillRect(624 + q * 120, y, 18, 12); tx(c, `≤ ${nf(N.bud * (q + 1) / 3, 1)} мин`, 648 + q * 120, y + 6, { s: 12, w: 700 }); });
    } else if (task === "closest") {
      tx(c, `Байгууламж       Барилга  Дунд. ${u}`, 624, y, { s: 12.5, w: 700, m: true, c: "#475569" }); y += 22;
      fac().forEach((f, q) => { c.fillStyle = PAL[q]; c.fillRect(624, y - 7, 10, 14); tx(c, `${f.name.slice(0, 15).padEnd(15)} ${String(N.per[q].n).padStart(6)}  ${fv(N.per[q].c, N.cost).padStart(7)}`, 640, y,
        { s: 12.5, w: 600, m: true, max: 370 }); y += 21; });
      y += 8; lns(c, [[`Дундаж тойруу коэффициент: ${nf(N.det, 2)}`, "#0f172a", 800], ["= сүлжээний зай / шулуун зай (≥ 1)", "#475569", 600]], 624, y, 386, 21, 13.5);
    } else {
      y = lns(c, [[`Агуулах (Д) + ${N.pts.length - 1} зогсоол, буцаж ирнэ`, "#0f172a", 800], [`Өгсөн дараалал 1→2→3→4: ${fv(N.given, N.cost)} ${u}`, "#7e22ce", 700],
        [`Хамгийн ойр хөршийн арга: ${fv(N.nnv, N.cost)} ${u}`, "#334155", 700], [`Оновчтой (24 хувилбар): ${fv(N.opt, N.cost)} ${u}`, "#1d4ed8", 800],
        [`Дараалал: Д → ${N.seq.slice(1, -1).join(" → ")} → Д`, "#1d4ed8", 700], [`Хэмнэлт: ${nf((1 - N.opt / (N.given || 1)) * 100, 1)} %`, "#15803d", 800]], 624, y, 386, 22, 13.5);
    }
    S.brd.dirty();
  }
  function chart() {
    const task = N.task;
    if (task === "closest") X.bars(fac().map((f, q) => [String(q + 1), N.per[q].n, PAL[q]]));
    else if (task === "tour") X.bars([["Өгсөн", +N.given.toFixed(1), "#a855f7"], ["Ойр хөрш", +N.nnv.toFixed(1), "#64748b"], ["Оновчтой", +N.opt.toFixed(1), "#2563eb"]]);
    else if (task === "service") X.bars(BANDC.map((col, q) => [`≤ ${nf(N.bud * (q + 1) / 3, 1)}`, N.ct.filter((v) => v <= N.bud * (q + 1) / 3).length, col]));
    else X.bars([["Зай, км", +(N.L / 1000).toFixed(2), "#2563eb"], ["Цаг, мин", +N.Tm.toFixed(2), "#dc2626"], ["Шулуун, км", +(N.eu / 1000).toFixed(2), "#64748b"]]);
  }
  function rec() {
    const t = N.task, cs = N.cost === "time" ? "цаг" : "зай";
    if (t === "route") { X.row([NTS[t], cs, `${N.o}→${N.d}`, P.closed ? "тийм" : "үгүй", nfi(N.L), nf(N.Tm, 1)]); st.log.push([t, N.cost, N.o, N.d, P.closed ? 1 : 0, Math.round(N.L), +N.Tm.toFixed(2)]); }
    else if (t === "service") { X.row([NTS[t], "цаг", `${nf(N.bud, 1)} мин`, P.closed ? "тийм" : "үгүй", N.nc, nf(N.pc, 1) + " %"]); st.log.push([t, "time", N.bud, 0, P.closed ? 1 : 0, N.nc, +N.pc.toFixed(1)]); }
    else if (t === "closest") { X.row([NTS[t], cs, P.fac === "cli" ? "эмнэлэг" : "сургууль", P.closed ? "тийм" : "үгүй", "—", nf(N.det, 2)]); st.log.push([t, N.cost, P.fac === "cli" ? 1 : 0, 0, P.closed ? 1 : 0, 0,
      +N.det.toFixed(3)]); }
    else { X.row([NTS[t], cs, `Д=${N.o}`, P.closed ? "тийм" : "үгүй", fv(N.given, N.cost), fv(N.opt, N.cost)]); st.log.push([t, N.cost, N.o, 0, P.closed ? 1 : 0, +N.given.toFixed(1), +N.opt.toFixed(1)]); }
    if (st.log.length > 40) st.log.shift(); X.step(t === "route" ? 1 : t === "tour" ? 4 : 3); if (P.closed) X.step(2); X.note("Сүлжээний үр дүнг бүртгэв");
  }
  function score() {
    const L1 = st.log, rt = L1.filter((r) => r[0] === "route"), c1 = rt.some((a) => rt.some((b) => a[1] !== b[1] && a[2] === b[2] && a[3] === b[3] && a[4] === b[4]));
    const c2 = rt.some((a) => a[4] && rt.some((b) => !b[4] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3] && a[5] > b[5]));
    const c3 = new Set(L1.filter((r) => r[0] === "service").map((r) => r[2])).size >= 2, c4 = L1.some((r) => r[0] === "closest"), tr = L1.find((r) => r[0] === "tour"), c5 = !!tr, c6 = st.picks >= 2;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг A–B хосын замыг зай ба цагаар хоёуланг нь бүртгэсэн (20)<br>${ok(c2)} Гүүр хааж зам уртсахыг хэмжсэн (20)<br>` +
      `${ok(c3)} Үйлчилгээний бүсийг 2 ба түүнээс олон хугацаагаар (15)<br>${ok(c4)} Хамгийн ойрын байгууламжийн хуваарилалт (15)<br>${ok(c5)} Олон зогсоолтой маршрутыг оновчлосон${tr ? `: ${nf(tr[5], 0)} → ${nf(tr[6],
        0)}` : ""} (15)<br>` +
      `${ok(c6)} Газрын зураг дээр ${st.picks} зангилаа сонгосон (≥ 2, 15)<br>` +
      `Лавлах: Дийкстра O(V²) (энгийн) эсвэл O((V + E)·log V) (овоолго); хамгийн хурдан зам ≠ хамгийн богино зам; маршрутын бодлого (аялагч худалдаачны) n! хувилбартай тул том n-д ойролцоо арга хэрэглэнэ.`);
    X.step(5);
  }
  return {
    title: "Сүлжээний шинжилгээ: Дийкстра, үйлчилгээний бүс, ойрын байгууламж, маршрут",
    goal: "Зохиомол хотын <b>замын сүлжээ</b>-г граф (зангилаа, ирмэг) болгон <b>Дийкстрагийн алгоритм</b>-аар хамгийн богино ба хамгийн хурдан замыг олох, гүүр хаахад замын өөрчлөлтийг хэмжих, " +
      "сургууль/эмнэлгийн <b>үйлчилгээний бүс</b> (хугацаагаар), барилга бүрийг <b>хамгийн ойрын байгууламж</b>-д хуваарилах (тойруу коэффициент), олон зогсоолтой <b>маршрутыг оновчлох</b>.",
    kit: ["Граф: 54 зангилаа, ~90 ирмэг (3 ангилал, хурд)", "Гол дээр 3 гүүр (төвийнхийг хааж болно)", "Сургууль 6, эмнэлэг 4", "Барилга 150 (замд холбосон)", "3D маршрут ба тээврийн хэрэгсэл"],
    theory: "<b>Граф</b> G = (V, E), ирмэгийн жин w ≥ 0 (урт эсвэл цаг = урт / хурд). <b>Дийкстра:</b> d(s) = 0; хамгийн бага d-тэй тогтоогоогүй u-г сонгож, хөрш v бүрд d(v) = min(d(v), d(u) + w(u, v)).<br>" +
      "<b>Үйлчилгээний бүс:</b> олон эх үүсвэртэй Дийкстрагаар d ≤ T хэсгийг (ирмэгийн хэсгийг оруулан) тодорхойлно. <b>Ойрын байгууламж:</b> зангилаа бүр хамгийн бага d-тэй эх үүсвэрийн шошгыг авна; " +
      "тойруу коэффициент = сүлжээний зай / шулуун зай. " +
      "<b>Маршрут:</b> зогсоолуудын хоорондох хамгийн богино зайн матрицаар бүх дарааллыг (n!) шалгах эсвэл хамгийн ойр хөршийн аргаар ойролцоолно. Хурд — сургалтын утга.",
    safety: "Компьютерийн ажил. Замын сүлжээний өгөгдөлд нэг талын хөдөлгөөн, гүүрний даац, улирлын хаалтыг шинэчилж байх; яаралтай тусламжийн маршрутыг бодит хөдөлгөөний ачааллаар шалгана.",
    steps: ["Газрын зураг дээр A ба B зангилааг сонгож (эсвэл гулсуураар) хамгийн богино замыг «Бүртгэх».", "Жинг «цаг» болгож дахин бүртгэж, дараа нь «Төв гүүрийг хаах»-аар саадын нөлөөг хэмжинэ.",
      "Тойргийн тоо, тойруу коэффициентыг тэмдэглэнэ.", "Үйлчилгээний бүс (2 хугацаа) ба хамгийн ойрын байгууламжийг бүртгэнэ.", "Олон зогсоолтой маршрутыг оновчилж өгсөн дараалалтай харьцуулна.",
        "«Дүгнэлт» — оноо ба тайлбар."],
    params: [
      { k: "task", n: "Шинжилгээ", opts: Object.entries(NTK), v: "route" },
      { k: "cost", n: "Ирмэгийн жин", opts: [["dist", "Зай, м"], ["time", "Цаг, мин"]], v: "dist" },
      { k: "o", n: "A / агуулах (зангилаа)", min: 0, max: 53, step: 1, v: 0 },
      { k: "d", n: "B (зангилаа)", min: 0, max: 53, step: 1, v: 53 },
      { k: "closed", n: "Төв гүүрийг хаах (засвар)", bool: true, v: false },
      { k: "fac", n: "Байгууламж", opts: [["sch", "Сургууль (6)"], ["cli", "Эрүүл мэндийн төв (4)"]], v: "sch" },
      { k: "bud", n: "Үйлчилгээний хугацаа", u: "мин", min: 0.5, max: 6, step: 0.5, v: 2 },
    ],
    actions: [{ k: "rec", n: "Үр дүнг бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Үзүүлэлт", y: "Утга", type: "line", series: [] },
    cols: ["Шинжилгээ", "Жин", "Зангилаа / хязгаар", "Гүүр хаалттай", "Утга 1", "Утга 2"],
    view: camView(K, 0),
    reset() { st.seed = seed0(); st.log = []; st.picks = 0; st.turn = 0; X.clearRows(); X.result(null); build(); },
    onParam(k) { if (k === "closed" && P.closed) X.step(2); compute(); },
    onAction(k) { if (k === "rec") rec(); else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ зохиомол хот (seed) үүсгэв"); } else if (k === "chk") score(); },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (wp.length > 1) { const Lt = wl[wl.length - 1] || 1; tc = (tc + dt * 0.9) % Lt; let q = 1; while (q < wl.length - 1 && wl[q] < tc) q++;
        const a = wp[q - 1], b = wp[q], t = clamp((tc - wl[q - 1]) / ((wl[q] - wl[q - 1]) || 1), 0, 1); car.position.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
        car.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x); }
      if (N && N.task === "route" && N.R) { const n = Math.min(N.settled, Math.floor(rev)); if (rev < N.settled + 1) { rev += dt * 18;
        for (let i = 0; i < n; i++) { const u = N.R.order[i], v = S.w3(W.nodes[u][0], W.nodes[u][1], 0.08); parts.set(i, v.x, v.y, v.z); parts.col(i, i === n - 1 ? "#facc15" : "#93c5fd"); } parts.flush(); } }
    },
    read: () => [["Шинжилгээ", NTS[N?.task] || "—"], ["Замын урт", N?.task === "route" ? nfi(N.L) : "—", "м"], ["Хугацаа", N?.task === "route" ? nf(N.Tm, 1) : "—", "мин"],
      ["Тогтоосон зангилаа", N?.task === "route" ? String(N.settled) : "—"], ["Хамрагдсан хүн ам", N?.task === "service" ? nf(N.pc, 1) : "—", "%"],
      ["Тойруу коэффициент", N?.task === "closest" ? nf(N.det, 2) : N?.task === "route" ? nf(N.L / Math.max(1, N.eu), 2) : "—"], ["Маршрут (оновчтой)", N?.task === "tour" ? fv(N.opt, N.cost) : "—", unit(N?.cost)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, picks: st.picks, turn: st.turn }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.picks = Math.round(num(s.picks, 0, 1e6, 0)); st.turn = Math.round(num(s.turn, 0, 1e6, 0));
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 7).map((r) => [oneOf(r[0], Object.keys(NTK), "route"), oneOf(r[1], ["dist", "time"], "dist"), num(r[2], 0, 60, 0),
        Math.round(num(r[3], 0, 53, 0)), r[4] ? 1 : 0, num(r[5], 0, 1e6, 0), num(r[6], 0, 1e6, 0)]);
      if (sd !== st.seed) { st.seed = sd; build(); } else compute();
    },
    dispose() { S.dispose(); K.root.remove(car); },
  };
};

/* ======================= auto — загвар бүтээгч, хэрэгслийн гинж, багц ======================= */
const TOOLS = { none: "— (хоосон)", clip: "Огтлох: судалгааны дүүрэг", slope: "Сонгох: налуу < S°", road: "Буфер: замаас ≤ D м", river: "Хасах: голоос < Dг м",
  flood: "Хасах: үерийн бүс", prot: "Хасах: хамгаалалттай бүс", lc: "Сонгох: бэлчээр, тариалан", area: "Талбайн шүүлт ≥ A га" };
const TKS = Object.keys(TOOLS), TSH = { clip: "Огтлох", slope: "Налуу", road: "Буфер", river: "Голоос", flood: "Үер", prot: "Хамгаалалт", lc: "Бүрхэвч", area: "Талбай" };
const STC = ["#0ea5e9", "#8b5cf6", "#f59e0b", "#10b981", "#ef4444"];
function dmask(W) {
  if (W.dm) return W.dm; W.dm = W.dis.map((d) => { const m = new Uint8Array(GW * GH); for (let j = 0, k = 0; j < GH; j++) for (let i = 0; i < GW; i++, k++) m[k] = inPoly([i * CELL, EXT[3] - j * CELL], d.r) ? 1 : 0;
    return m; });
  W.fm = new Uint8Array(GW * GH); W.pm = new Uint8Array(GW * GH);
  for (let j = 0, k = 0; j < GH; j++) for (let i = 0; i < GW; i++, k++) { const p = [i * CELL, EXT[3] - j * CELL]; W.fm[k] = inPoly(p, W.flood) ? 1 : 0; W.pm[k] = inPoly(p, W.prot) ? 1 : 0; }
  return W.dm;
}
// бүлгийн шүүлт (4 хөрш): minN нүднээс бага бүлгийг арилгана → бүлгийн тоо
function sieve(m, minN) {
  const n = GW * GH, lab = new Int32Array(n), q = new Int32Array(n); let nl = 0, kept = 0;
  for (let k0 = 0; k0 < n; k0++) { if (!m[k0] || lab[k0]) continue; nl++; let h = 0, t = 0; q[t++] = k0; lab[k0] = nl;
    while (h < t) { const k = q[h++], i = k % GW, j = (k / GW) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= GW || jj >= GH) continue;
      const kk = jj * GW + ii; if (m[kk] && !lab[kk]) { lab[kk] = nl; q[t++] = kk; } } }
    if (t < minN) for (let s = 0; s < t; s++) m[q[s]] = 0; else kept++; }
  return kept;
}
const patches = (m) => sieve(Uint8Array.from(m), 1);
M.auto = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [], runs: 0, batch: [] };
  let W = null, Rn = null, V = null;
  const S = mkScene(X, K, G, { title: "Загвар бүтээгч", tag: "Зохиомол газар — загварын гаралт" });
  const PL = mkPlates(X, K, G, { names: ["Алхам 1", "Алхам 2", "Алхам 3", "Алхам 4", "Алхам 5"], cols: STC, w: S.sz * 0.86, d: S.sz * 0.86 * 0.625, at: S.tat, y0: 1.25, gap: 0.42, labels: false });
  const mcv = document.createElement("canvas"); mcv.width = GW; mcv.height = GH; const mctx = mcv.getContext("2d"), mim = mctx.createImageData(GW, GH);
  const pcv = document.createElement("canvas"); pcv.width = GW; pcv.height = GH; const pctx = pcv.getContext("2d"), pim = pctx.createImageData(GW, GH), pd = pim.data;
  function build() { W = world(st.seed); dmask(W); S.build(W); runOne(false); }
  const model = () => [P.t1, P.t2, P.t3, P.t4, P.t5].map((t) => oneOf(t, TKS, "none"));
  const prm = () => ({ S: +P.S, D: +P.D, Dr: +P.Dr, A: +P.A });
  function validate(md) {
    const E = [], Wn = [], tools = md.filter((t) => t !== "none");
    if (!tools.length) E.push("Загвар хоосон — дор хаяж нэг хэрэгсэл сонгоно уу");
    const fa = md.indexOf("area"), firstSel = md.findIndex((t) => t !== "none" && t !== "area");
    if (fa >= 0 && (firstSel < 0 || fa < firstSel)) Wn.push("Талбайн шүүлт сонголтоос өмнө — бүх газар нэг том бүлэг тул шүүлт нөлөөгүй");
    const seen = new Set(); tools.forEach((t) => { if (seen.has(t)) Wn.push(`«${TSH[t]}» давхардсан — илүүц алхам`); seen.add(t); });
    let gap = false; for (let q = 0, last = -1; q < md.length; q++) if (md[q] !== "none") { if (last >= 0 && q - last > 1) gap = true; last = q; } if (gap) Wn.push("Гинжид хоосон алхам байна — дамжуулалт алгасагдана");
    if (P.bt === "dist" && !tools.includes("clip")) Wn.push("Давталтын хувьсагч (дүүрэг) загварт алга — багцын бүх үр дүн ижил гарна");
    return { E, Wn, ok: !E.length };
  }
  // нэг оролт (дүүрэг k) дээр гинжийг ажиллуулна → алхам бүрийн маск ба талбай
  function exec(md, k, p) {
    const m = new Uint8Array(GW * GH).fill(1), steps = []; let ops = 0;
    for (const t of md) { if (t === "none") continue; const n = GW * GH;
      if (t === "area") sieve(m, Math.ceil(p.A * 1e4 / (CELL * CELL)));
      else for (let q = 0; q < n; q++) { if (!m[q]) continue; ops++;
        if ((t === "clip" && !W.dm[k][q]) || (t === "slope" && !(W.slp.a[q] < p.S)) || (t === "road" && !(W.dRoad.a[q] <= p.D)) || (t === "river" && W.dRiv.a[q] < p.Dr) ||
          (t === "flood" && W.fm[q]) || (t === "prot" && W.pm[q]) || (t === "lc" && !(W.lc.a[q] === 2 || W.lc.a[q] === 3))) m[q] = 0; }
      if (t === "area") ops += n; let c = 0; for (let q = 0; q < n; q++) c += m[q]; steps.push({ t, n: c, a: ha(c * CELL * CELL), m: Uint8Array.from(m) }); }
    const c = steps.length ? steps[steps.length - 1].n : 0; return { steps, m, area: ha(c * CELL * CELL), pt: patches(m), ops };
  }
  function runOne(log) {
    const md = model(); V = validate(md); const k = clamp(Math.round(+P.dk), 0, 5), p = prm();
    Rn = V.ok ? { ...exec(md, k, p), k, md } : { steps: [], m: new Uint8Array(GW * GH), area: 0, pt: 0, ops: 0, k, md };
    if (log) { if (!V.ok) { X.note(V.E[0], true); } else { st.runs++; const key = md.filter((t) => t !== "none").join(",");
      X.row(["1 оролт", key.split(",").map((t) => TSH[t]).join("→"), W.dis[k].name, nf(Rn.area, 2), Rn.pt, nfi(Rn.ops)]);
      st.log.push(["1", key, k, +Rn.area.toFixed(3), Rn.pt, p.D, p.S, p.A]); if (st.log.length > 60) st.log.shift(); X.step(1); if (md.filter((t) => t !== "none").length >= 4) X.step(0); } }
    paint();
  }
  function runBatch() {
    const md = model(); V = validate(md); if (!V.ok) { X.note(V.E[0], true); paint(); return; }
    const key = md.filter((t) => t !== "none").join(","), p = prm(), out = [];
    if (P.bt === "dist") { for (let k = 0; k < 6; k++) { const r = exec(md, k, p); out.push([k, +r.area.toFixed(3), r.pt]); X.row(["Багц: дүүрэг", key.split(",").map((t) => TSH[t]).join("→"), W.dis[k].name, nf(r.area,
      2), r.pt, nfi(r.ops)]); }
      st.log.push(["b", key, 6, +out.reduce((s, r) => s + r[1], 0).toFixed(3), 0, p.D, p.S, p.A]); X.step(2); }
    else { const k = clamp(Math.round(+P.dk), 0, 5); for (let D = 100; D <= 500; D += 100) { const r = exec(md, k, { ...p, D }); out.push([D, +r.area.toFixed(3), r.pt]);
      X.row(["Багц: D цуваа", key.split(",").map((t) => TSH[t]).join("→"), `D = ${D} м`, nf(r.area, 2), r.pt, nfi(r.ops)]); }
      st.log.push(["s", key, k, +out[out.length - 1][1].toFixed(3), key.includes("road") ? 1 : 0, p.D, p.S, p.A]); X.step(3); }
    if (st.log.length > 60) st.log.shift(); st.batch = out; X.note(`Багц: ${out.length} удаа ажиллав`); paint();
  }
  function paint() {
    const d = mim.data, m = Rn.m; for (let q = 0; q < GW * GH; q++) { d[q * 4] = 234; d[q * 4 + 1] = 88; d[q * 4 + 2] = 12; d[q * 4 + 3] = m[q] && V.ok ? 225 : 0; } mctx.putImageData(mim, 0, 0);
    S.paint((c, F, k) => drawMap(c, F, k));
    for (let i = 0; i < 5; i++) { const s = Rn.steps[i]; PL.show(i, !!s); if (!s) continue; PL.name(i, `${i + 1}. ${TSH[s.t]} → ${nf(s.a, 1)} га`);
      const col = h2r(STC[i]); for (let q = 0; q < GW * GH; q++) { pd[q * 4] = col[0]; pd[q * 4 + 1] = col[1]; pd[q * 4 + 2] = col[2]; pd[q * 4 + 3] = s.m[q] ? 210 : 0; } pctx.putImageData(pim, 0, 0);
      PL.draw(i, (c, F) => { c.imageSmoothingEnabled = false; c.drawImage(pcv, F.ox, F.oy, F.W, F.H); fillR(c, F, W.dis[Rn.k].r, null, "#1e1b4b", 3); tx(c, `${i + 1}. ${TOOLS[s.t]}`, 18, 22, { s: 21, w: 800,
        halo: "#fff" }); }); }
    drawBoard(); chart();
  }
  function drawMap(c, F, k) {
    W.dis.forEach((d, q) => fillR(c, F, d.r, q === Rn.k ? null : "rgba(30,27,75,.18)", q === Rn.k ? "#4c1d95" : "rgba(76,29,149,.5)", (q === Rn.k ? 4 : 1.6) * k, q === Rn.k ? null : [6 * k, 4 * k]));
    c.imageSmoothingEnabled = false; c.drawImage(mcv, F.ox, F.oy, F.W, F.H); c.imageSmoothingEnabled = true;
    if (Rn.md.includes("flood")) fillR(c, F, W.flood, null, "#1e3a8a", 2 * k, [8 * k, 5 * k]); if (Rn.md.includes("prot")) fillR(c, F, W.prot, null, "#14532d", 2 * k, [8 * k, 5 * k]);
    const ce = cen(W.dis[Rn.k].r); tx(c, W.dis[Rn.k].name, F.X(ce[0]), F.Y(ce[1]), { s: 20 * k, w: 800, a: "center", c: "#3b0764", halo: "#fff" });
  }
  function drawBoard() {
    const c = S.brd.ctx, Wc = 1024, md = model(), tools = md.filter((t) => t !== "none"); c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, Wc, 640);
    title(c, Wc, "Загвар бүтээгч — хэрэгслийн гинж", `${tools.length} алхам · ${V.ok ? (V.Wn.length ? "анхааруулгатай" : "зөв") : "алдаатай"}`);
    const nodes = [["Оролт", `Дүүрэг: ${W.dis[Rn.k].name}`, "#dbeafe", "#1d4ed8"], ...tools.map((t, q) => [`${q + 1}. ${TSH[t]}`, Rn.steps[q] ? `${nf(Rn.steps[q].a, 1)} га` : "—", "#fef3c7", STC[q]]),
      ["Гаралт", V.ok ? `${nf(Rn.area, 2)} га · ${Rn.pt} бүлэг` : "алдаа", V.ok ? "#dcfce7" : "#fee2e2", V.ok ? "#15803d" : "#b91c1c"]];
    const n = nodes.length, gap = 24, bw = Math.min(150, (1004 - (n - 1) * gap) / n), x0 = (Wc - (n * bw + (n - 1) * gap)) / 2, yb = 56;
    nodes.forEach(([t1, t2, bg, ln], q) => { const x = x0 + q * (bw + gap); c.fillStyle = bg; c.strokeStyle = ln; c.lineWidth = 2.5; c.beginPath(); c.roundRect ? c.roundRect(x, yb, bw, 74,
      q === 0 || q === n - 1 ? 30 : 8) : c.rect(x, yb, bw, 74);
      c.fill(); c.stroke(); tx(c, t1, x + bw / 2, yb + 22, { s: 14, w: 800, a: "center", c: "#0f172a", max: bw - 10 }); tx(c, t2, x + bw / 2, yb + 48, { s: 12.5, w: 700, a: "center", c: ln, max: bw - 10 });
      if (q < n - 1) { const ax = x + bw + 3, ay = yb + 37; c.strokeStyle = "#475569"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + gap - 8, ay); c.stroke(); c.fillStyle = "#475569"; c.beginPath();
        c.moveTo(ax + gap - 4, ay); c.lineTo(ax + gap - 12, ay - 6); c.lineTo(ax + gap - 12, ay + 6); c.closePath(); c.fill(); } });
    let y = 150; const ms = [...V.E.map((t) => ["✗ " + t, "#b91c1c", 800]), ...V.Wn.map((t) => ["! " + t, "#b45309", 700])];
    if (!ms.length) ms.push(["✓ Загвар шалгалтыг давлаа — «Загвар ажиллуулах» эсвэл «Багцаар ажиллуулах»", "#15803d", 700]);
    y = lns(c, ms.slice(0, 4), 16, y, 990, 21, 13.5);
    const p = prm(); tx(c, `Параметр: S = ${nf(p.S, 0)}°, D = ${nfi(p.D)} м, Dг = ${nfi(p.Dr)} м, A = ${nf(p.A, 1)} га · давталт: ${P.bt === "dist" ? "6 дүүрэг" : "D = 100…500 м"}`, 16, 240, { s: 13, w: 700,
      c: "#334155", max: 990 });
    const F = frame(EXT, 6, 256, 500, 378, 4), k = F.s / 0.6; c.fillStyle = "#f8fafc"; c.fillRect(F.ox, F.oy, F.W, F.H); drawBase(c, F, W, k); drawMap(c, F, k); sbar(c, F, F.ox + 8, F.oy + F.H - 14);
    y = box(c, 514, 256, 504, 378, st.batch.length ? (st.batch.length === 6 ? "Сүүлийн багц: дүүрэг бүрээр" : "Сүүлийн багц: D цуваа") : "Багцын үр дүн");
    if (st.batch.length) { const mx = Math.max(1e-6, ...st.batch.map((r) => r[1])); st.batch.forEach((r, q) => { const lb = st.batch.length === 6 ? W.dis[r[0]]?.name || "—" : `D = ${r[0]} м`;
      tx(c, lb, 526, y + q * 40, { s: 13, w: 700, max: 120 }); c.fillStyle = st.batch.length === 6 ? STC[q % 5] : "#f59e0b"; c.fillRect(650, y + q * 40 - 9, Math.max(1, 270 * r[1] / mx), 18);
      tx(c, `${nf(r[1], 2)} га · ${r[2]} бүлэг`, 650 + Math.max(1, 270 * r[1] / mx) + 6, y + q * 40, { s: 12, w: 700, c: "#334155", max: 120 }); }); }
    else lns(c, [["Багцаар ажиллуулахад нэг загварыг 6 дүүрэгт", "#475569"], ["эсвэл 5 өөр D утгад автоматаар давтана.", "#475569"]], 526, y, 480, 22, 13.5);
    S.brd.dirty();
  }
  function chart() {
    if (st.batch.length === 6) X.bars(st.batch.map((r, q) => [W.dis[r[0]]?.name || "—", r[1], STC[q % 5]]));
    else if (st.batch.length) X.bars(st.batch.map((r) => [`${r[0]} м`, r[1], "#f59e0b"]));
    else X.bars(Rn.steps.map((s, q) => [`${q + 1}. ${TSH[s.t]}`, +s.a.toFixed(2), STC[q]]));
  }
  function score() {
    const L1 = st.log, ones = L1.filter((r) => r[0] === "1"), c1 = L1.some((r) => r[1].split(",").length >= 4), c2 = ones.length >= 1, c3 = L1.some((r) => r[0] === "b" && r[1].includes("clip")),
      c4 = L1.some((r) => r[0] === "s" && r[4]), c5 = ones.some((a) => ones.some((b) => a[1] !== b[1] && a[1].split(",").sort().join() === b[1].split(",").sort().join() && a[2] === b[2] && Math.abs(a[3] - b[3]) > 1e-3)),
      c6 = L1.length >= 4;
    const sc = (c1 ? 20 : 0) + (c2 ? 10 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 4 ба түүнээс олон алхамтай загвар угсарсан (20)<br>${ok(c2)} Загварыг нэг оролтод ажиллуулсан (10)<br>` +
      `${ok(c3)} Огтлох алхамтай загварыг 6 дүүрэгт багцаар ажиллуулсан (20)<br>${ok(c4)} Буферийн зайн цуваагаар (D = 100…500 м) мэдрэмжийг шалгасан (20)<br>` +
      `${ok(c5)} Ижил хэрэгслүүдийг өөр дарааллаар ажиллуулж үр дүн өөр гарахыг (жишээ нь талбайн шүүлт ба огтлохын дараалал) харуулсан (15)<br>${ok(c6)} ${L1.length} ажиллуулалт бүртгэсэн (≥ 4, 15)<br>` +
      "Лавлах: загвар бүтээгч нь хэрэгслийн гинжийг баримтжуулж, давталт (iterator)-аар олон өгөгдөлд ижил аргачлалаар дахин ажиллуулна; шүүлт ба огтлох үйлдэл солигддоггүй (дараалал чухал).");
    X.step(5);
  }
  return {
    title: "GIS автоматжуулалт: загвар бүтээгч, хэрэгслийн гинж, багц",
    goal: "Барилгын тохиромжтой газар сонгох <b>хэрэгслийн гинж</b>-ийг (огтлох → налуугаар сонгох → замаас буфер → үер, голыг хасах → талбайн шүүлт) <b>загвар бүтээгч</b>-ээр угсарч шалгах, " +
      "нэг оролтод ажиллуулж алхам бүрийн үр дүнг давхаргын хавтанд харах, загварыг <b>6 дүүрэгт багцаар</b> ба <b>буферийн зайн цуваагаар</b> автоматаар давтах; алхмын дараалал үр дүнд нөлөөлөхийг батлах.",
    kit: ["Хэрэгсэл 8 (огтлох, сонгох, буфер, хасах, талбайн шүүлт)", "Гинжийн 5 үүр", "Загварын шалгалт (алдаа, анхааруулга)", "Давталт: 6 дүүрэг / D цуваа", "Алхам бүрийн 3D хавтан", "Урсгалын диаграм"],
    theory: "<b>Загвар бүтээгч</b> (model builder) нь өгөгдөл → хэрэгсэл → завсрын үр дүн → … → гаралт гэсэн <b>урсгалын граф</b>: аргачлалыг баримтжуулж, давтагдах ажлыг автоматжуулна.<br>" +
      "<b>Давталт:</b> нэг загварыг олон оролт (дүүрэг, жил, хуудас)-д; <b>параметрийн цуваа</b> — нэг параметрийг (D) хувиргаж мэдрэмжийг шалгана. <b>Шалгалт:</b> хоосон загвар, утгагүй дараалал, илүүц алхам.<br>" +
      "Растерын логик: сонгох = маск ∧ нөхцөл, хасах = маск ∧ ¬бүс, талбайн шүүлт = A-аас бага холбоотой бүлгийг (4 хөрш) арилгах. Талбайн шүүлт огтлохоос өмнө бол хил дээр тасарсан жижиг хэсэг үлдэнэ.",
    safety: "Компьютерийн ажил. Автоматжуулсан загварыг их өгөгдөлд ажиллуулахаас өмнө жижиг түүвэр дээр гараар шалгаж, параметр, оролт гаралтын замыг баримтжуулна; эх өгөгдлийг дарж бичихгүй (шинэ гаралт үүсгэнэ).",
    steps: ["Гинжийн 5 үүрт хэрэгсэл сонгож 4+ алхамтай загвар угсарна; шалгалтын мессежийг уншина.", "«Загвар ажиллуулах» — алхам бүрийн талбайг хавтан, диаграмаас уншина.",
      "Давталтыг «6 дүүрэг» болгож «Багцаар ажиллуулах».", "Давталтыг «D цуваа» болгож буферийн зайн мэдрэмжийг шалгана.", "Хэрэгслийн дарааллыг сольж (жишээ: талбайн шүүлт ↔ огтлох) дахин ажиллуулж харьцуулна.",
        "«Дүгнэлт» — оноо ба тайлбар."],
    params: [
      { k: "t1", n: "Алхам 1", opts: Object.entries(TOOLS), v: "clip" },
      { k: "t2", n: "Алхам 2", opts: Object.entries(TOOLS), v: "slope" },
      { k: "t3", n: "Алхам 3", opts: Object.entries(TOOLS), v: "road" },
      { k: "t4", n: "Алхам 4", opts: Object.entries(TOOLS), v: "flood" },
      { k: "t5", n: "Алхам 5", opts: Object.entries(TOOLS), v: "area" },
      { k: "S", n: "Налуу S <", u: "°", min: 2, max: 15, step: 1, v: 6 },
      { k: "D", n: "Замаас D ≤", u: "м", min: 50, max: 600, step: 25, v: 200 },
      { k: "Dr", n: "Голоос Dг ≥", u: "м", min: 50, max: 400, step: 25, v: 150 },
      { k: "A", n: "Хамгийн бага талбай A", u: "га", min: 0.5, max: 10, step: 0.5, v: 2 },
      { k: "dk", n: "Оролт (дүүрэг)", opts: DNM.map((t, i) => [i, t]), v: 0 },
      { k: "bt", n: "Давталт", opts: [["dist", "6 дүүрэг"], ["sweep", "D = 100…500 м"]], v: "dist" },
    ],
    actions: [{ k: "run", n: "Загвар ажиллуулах", icon: "play", pri: true }, { k: "batch", n: "Багцаар ажиллуулах", icon: "rec" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт",
      icon: "check" }],
    chart: { x: "Алхам / дүүрэг / D", y: "Талбай, га", type: "line", series: [] },
    cols: ["Ажиллуулалт", "Гинж", "Оролт", "Талбай, га", "Бүлэг", "Үйлдэл (нүд)"],
    view: camView(K, 4),
    reset() { st.seed = seed0(); st.log = []; st.runs = 0; st.batch = []; X.clearRows(); X.result(null); build(); },
    onParam(k) { if (/^t\d$/.test(k)) X.step(0); runOne(false); },
    onAction(k) { if (k === "run") runOne(true); else if (k === "batch") runBatch(); else if (k === "new") { st.seed = seed0(); st.batch = []; build(); X.note("Шинэ зохиомол газар (seed) үүсгэв");
      } else if (k === "chk") score(); },
    read: () => [["Алхмын тоо", String(Rn?.steps.length ?? 0)], ["Шалгалт", V?.ok ? (V.Wn.length ? `${V.Wn.length} анхааруулга` : "зөв") : "алдаатай"], ["Гаралтын талбай", nf(Rn?.area, 2), "га"],
      ["Бүлгийн тоо", String(Rn?.pt ?? 0)], ["Үйлдэл (нүд)", nfi(Rn?.ops)], ["Ажиллуулалт", String(st.runs)], ["Багц", String(st.batch.length)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, runs: st.runs, batch: st.batch }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.runs = Math.round(num(s.runs, 0, 1e6, 0));
      const key = (v) => (typeof v === "string" ? v.split(",").filter((t) => TKS.includes(t) && t !== "none").slice(0, 5).join(",") : "");
      st.log = arr(s.log, 60).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [oneOf(r[0], ["1", "b", "s"], "1"), key(r[1]), Math.round(num(r[2], 0, 6, 0)), num(r[3], 0, 1e4, 0),
        Math.round(num(r[4], 0, 1e4, 0)), num(r[5], 0, 1e4, 0), num(r[6], 0, 90, 0), num(r[7], 0, 100, 0)]);
      st.batch = arr(s.batch, 6).filter((r) => Array.isArray(r) && r.length >= 3).map((r) => [Math.round(num(r[0], 0, 500, 0)), num(r[1], 0, 1e4, 0), Math.round(num(r[2], 0, 1e4, 0))]);
      if (sd !== st.seed) { st.seed = sd; build(); } else runOne(false);
    },
    dispose() { S.dispose(); PL.dispose(); },
  };
};

/* ======================= py — Python хэлбэрийн жижиг скрипт (өөрийн задлагч, тайлбарлагч) ======================= */
// Хэл: мөр бүр нэг заавар; догол (4 зай) — блок; for x in …: · if/elif/else: · нэр = илэрхийлэл (+=, −=) · дуудлага · # тайлбар.
// Илэрхийлэл: тоо, "мөр", нэр (кирилл болно), f.талбар, a[i], [жагсаалт], + − * / %, == != < <= > >=, and or not, ( ). eval/Function ХЭРЭГЛЭХГҮЙ; алхам ≤ 20 000.
const PYKW = new Set(["for", "in", "if", "elif", "else", "and", "or", "not", "True", "False", "None", "pass"]);
const pyErr = (line, msg) => ({ py: 1, line, msg });
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const tokS = (x) => (!x ? "" : x.t === "str" ? `"${x.v}"` : String(x.v));
function pyLex(s, no) {
  const out = []; let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === " ") { i++; continue; } if (ch === "#") break;
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(s[i + 1] || ""))) { let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; const v = Number(s.slice(i, j)); if (!Number.isFinite(v)) throw pyErr(no,
      `тоо буруу «${s.slice(i, j)}»`);
      out.push({ t: "num", v }); i = j; continue; }
    if (ch === '"' || ch === "'") { let j = i + 1; while (j < s.length && s[j] !== ch) j++; if (j >= s.length) throw pyErr(no, "мөр (string) хаагдаагүй — хашилт дутуу"); out.push({ t: "str", v: s.slice(i + 1, j) });
      i = j + 1; continue; }
    if (/[A-Za-z_\u0400-\u04FF]/.test(ch)) { let j = i; while (j < s.length && /[A-Za-z0-9_\u0400-\u04FF]/.test(s[j])) j++; const w = s.slice(i, j); out.push({ t: PYKW.has(w) ? "kw" : "id", v: w }); i = j; continue; }
    const two = s.slice(i, i + 2); if (["==", "!=", "<=", ">=", "+=", "-="].includes(two)) { out.push({ t: "op", v: two }); i += 2; continue; }
    if ("+-*/%<>=(),:.[]".includes(ch)) { out.push({ t: "op", v: ch }); i++; continue; }
    throw pyErr(no, `танигдахгүй тэмдэгт «${ch}»`);
  }
  return out;
}
function pyExpr(toks, no) {
  const E = { i: 0 }; let depth = 0;
  const pk = () => toks[E.i], isOp = (v) => !!pk() && pk().t === "op" && pk().v === v, isKw = (v) => !!pk() && pk().t === "kw" && pk().v === v;
  E.needOp = (v, m) => { if (!isOp(v)) throw pyErr(no, m || `«${v}» дутуу`); E.i++; };
  E.needKw = (v) => { if (!isKw(v)) throw pyErr(no, `«${v}» түлхүүр үг дутуу`); E.i++; };
  E.need = (t, m) => { const x = pk(); if (!x || x.t !== t) throw pyErr(no, m); E.i++; return x; };
  E.end = () => { if (E.i < toks.length) throw pyErr(no, `илүү тэмдэгт «${tokS(pk())}»`); };
  const or = () => { let a = and(); while (isKw("or")) { E.i++; a = { k: "or", a, b: and() }; } return a; };
  const and = () => { let a = not(); while (isKw("and")) { E.i++; a = { k: "and", a, b: not() }; } return a; };
  const not = () => (isKw("not") ? (E.i++, { k: "not", a: not() }) : cmp());
  const cmp = () => { let a = add(); while (pk() && pk().t === "op" && ["==", "!=", "<", "<=", ">", ">="].includes(pk().v)) { const op = toks[E.i++].v; a = { k: "bin", op, a, b: add() }; } return a; };
  const add = () => { let a = mul(); while (isOp("+") || isOp("-")) { const op = toks[E.i++].v; a = { k: "bin", op, a, b: mul() }; } return a; };
  const mul = () => { let a = un(); while (isOp("*") || isOp("/") || isOp("%")) { const op = toks[E.i++].v; a = { k: "bin", op, a, b: un() }; } return a; };
  const un = () => (isOp("-") ? (E.i++, { k: "neg", a: un() }) : post());
  const post = () => { let a = atom();
    for (;;) {
      if (isOp("(")) { E.i++; const args = []; if (!isOp(")")) { args.push(E.expr()); while (isOp(",")) { E.i++; args.push(E.expr()); } } E.needOp(")", "хаалт «)» хаагдаагүй"); a = { k: "call", f: a, args }; }
      else if (isOp(".")) { E.i++; a = { k: "attr", a, n: E.need("id", "«.»-ийн дараа талбарын нэр").v }; }
      else if (isOp("[")) { E.i++; const ix = E.expr(); E.needOp("]"); a = { k: "idx", a, ix }; }
      else return a;
    } };
  const atom = () => {
    const x = pk(); if (!x) throw pyErr(no, "илэрхийлэл дутуу — мөр дутуу төгссөн"); E.i++;
    if (x.t === "num" || x.t === "str") return { k: "lit", v: x.v };
    if (x.t === "id") return { k: "id", v: x.v };
    if (x.t === "kw") { if (x.v === "True") return { k: "lit", v: true }; if (x.v === "False") return { k: "lit", v: false }; if (x.v === "None") return { k: "lit", v: null };
      throw pyErr(no, `«${x.v}» түлхүүр үг энд байж болохгүй`); }
    if (x.v === "(" || x.v === "[") { if (++depth > 30) throw pyErr(no, "хаалт хэт олон давхар"); if (x.v === "(") { const e = E.expr(); E.needOp(")", "хаалт «)» хаагдаагүй"); depth--; return e; }
      const it = []; if (!isOp("]")) { it.push(E.expr()); while (isOp(",")) { E.i++; it.push(E.expr()); } } E.needOp("]", "хаалт «]» хаагдаагүй"); depth--; return { k: "list", it }; }
    throw pyErr(no, `«${tokS(x)}» энд байж болохгүй`);
  };
  E.expr = () => or();
  return E;
}
function pyParse(src) {
  const raw = String(src).replace(/\r/g, "").split("\n"); if (raw.length > 60) throw pyErr(61, "скрипт хэт урт (≤ 60 мөр)");
  const L0 = [];
  raw.forEach((s0, q) => { const no = q + 1, s = s0.replace(/\t/g, "    "); if (s.length > 160) throw pyErr(no, "мөр хэт урт (≤ 160 тэмдэгт)"); const toks = pyLex(s, no);
    if (toks.length) L0.push({ no, ind: s.match(/^ */)[0].length, toks }); });
  let p = 0;
  const block = (ind) => { const out = []; while (p < L0.length) { const ln = L0[p]; if (ln.ind < ind) break; if (ln.ind > ind) throw pyErr(ln.no, "догол (indent) илүү — өмнөх мөр «:»-ээр төгсөөгүй");
    out.push(stmt(ln)); } return out; };
  const sub = (ln) => { p++; if (p >= L0.length || L0[p].ind <= ln.ind) throw pyErr(ln.no, "«:»-ийн дараа доголтой блок дутуу"); return block(L0[p].ind); };
  const stmt = (ln) => {
    const t0 = ln.toks[0], E = pyExpr(ln.toks, ln.no), kw = t0.t === "kw" ? t0.v : "";
    if (kw === "for") { E.i = 1; const v = E.need("id", "for-ийн дараа хувьсагчийн нэр").v; E.needKw("in"); const it = E.expr(); E.needOp(":", "for мөрийн төгсгөлд «:» дутуу"); E.end(); return { k: "for", no: ln.no, v,
      it, body: sub(ln) }; }
    if (kw === "if") { E.i = 1; const c = E.expr(); E.needOp(":", "if мөрийн төгсгөлд «:» дутуу"); E.end(); const br = [[c, sub(ln)]]; let els = null;
      while (p < L0.length && L0[p].ind === ln.ind && L0[p].toks[0].t === "kw" && (L0[p].toks[0].v === "elif" || L0[p].toks[0].v === "else")) {
        const l2 = L0[p], E2 = pyExpr(l2.toks, l2.no); E2.i = 1;
        if (l2.toks[0].v === "elif") { const c2 = E2.expr(); E2.needOp(":", "elif мөрийн төгсгөлд «:» дутуу"); E2.end(); br.push([c2, sub(l2)]); } else { E2.needOp(":", "else-ийн дараа «:» дутуу"); E2.end();
          els = sub(l2); break; } }
      return { k: "if", no: ln.no, br, els }; }
    if (kw === "elif" || kw === "else") throw pyErr(ln.no, `«${kw}»-ийн өмнө тохирох «if» алга (догол шалга)`);
    if (kw === "pass") { p++; return { k: "pass", no: ln.no }; }
    if (t0.t === "id" && ln.toks[1]?.t === "op" && ["=", "+=", "-="].includes(ln.toks[1].v)) { E.i = 2; const e = E.expr(); E.end(); p++; return { k: "set", no: ln.no, v: t0.v, op: ln.toks[1].v, e }; }
    const e = E.expr(); if (E.i < ln.toks.length && ln.toks[E.i].v === "=") throw pyErr(ln.no, "зөвхөн нэрт утга оноож болно (жишээ: x = 5)"); E.end(); p++; return { k: "expr", no: ln.no, e };
  };
  return { body: block(0), n: raw.length };
}
const PYCOL = { улаан: "#dc2626", ногоон: "#16a34a", цэнхэр: "#2563eb", шар: "#eab308", ягаан: "#c026d3", улбар: "#f97316", хар: "#111827" }, PYCYC = Object.values(PYCOL);
const PYU = { for: "for", if: "if", sp: "орон зайн", sel: "select", show: "зураг" };
const PYLAY = { барилга: "pt", сургууль: "pt", худаг: "pt", дүүрэг: "poly", зам: "line", гол: "line" };
function pyLayer(W, name, no) {
  const mk = (gt, f) => ({ L: 1, name, gt, f });
  if (name === "барилга") return mk("pt", W.bld.map((b) => ({ F: 1, lay: name, gt: "pt", g: b.p, bi: b.id - 1, a: { id: b.id, төрөл: BTN[b.ty], давхар: b.fl, хүн: b.pop, дүүрэг: W.dis[b.d].name } })));
  if (name === "сургууль") return mk("pt", W.sch.map((s) => ({ F: 1, lay: name, gt: "pt", g: s.p, a: { нэр: s.name, сурагч: s.cap } })));
  if (name === "худаг") return mk("pt", W.wells.map((w) => ({ F: 1, lay: name, gt: "pt", g: w.p, a: { нэр: w.name, дебит: w.q, радиус: w.r } })));
  if (name === "дүүрэг") return mk("poly", W.dis.map((d) => ({ F: 1, lay: name, gt: "poly", g: d.r, a: { нэр: d.name, талбай: +ha(parea(d.r)).toFixed(1) } })));
  if (name === "зам") return mk("line", W.E.map((e, k) => ({ F: 1, lay: name, gt: "line", g: [W.nodes[e.u], W.nodes[e.v]], a: { id: k + 1, ангилал: RCN[e.c], урт: Math.round(e.len) } })));
  if (name === "гол") return mk("line", [{ F: 1, lay: name, gt: "line", g: W.river, a: { нэр: "Гол", урт: Math.round(W.river.reduce((s, p, q) => (q ? s + dist(W.river[q - 1], p) : 0), 0)) } }]);
  throw pyErr(no, `«${String(name).slice(0, 30)}» давхарга алга — байгаа: ${Object.keys(PYLAY).join(", ")}`);
}
function pyRun(prog, W) {
  const env = new Map(), out = [], shows = [], marks = new Set(), used = new Set(); let steps = 0, line = 0;
  const cost = (n) => { steps += n; if (steps > 20000) throw pyErr(line, "алхмын хязгаар (20 000) хэтэрлээ — төгсгөлгүй давталт эсвэл хэт их тооцоо"); };
  const tn = (v) => (v === null ? "None" : typeof v === "boolean" ? "үнэн/худал" : typeof v === "number" ? "тоо" : typeof v === "string" ? "мөр"
    : Array.isArray(v) ? "жагсаалт" : v.L ? "давхарга" : v.F ? "объект" : "утга");
  const fmt = (v) => (v === null ? "None" : v === true ? "True" : v === false ? "False" : typeof v === "number" ? (Number.isInteger(v) ? String(v) : String(+v.toFixed(3))) : typeof v === "string" ? v
    : Array.isArray(v) ? "[" + v.slice(0, 12).map(fmt).join(", ") + (v.length > 12 ? ", …" : "") + "]" : v.L ? `<давхарга ${v.name}: ${v.f.length} объект>` : v.F ? `<${v.lay} ${v.a.нэр ?? "№" + (v.a.id ?? "")}>` : "?");
  const truth = (v) => !(v === null || v === false || v === 0 || v === "" || (Array.isArray(v) && !v.length) || (v && v.L && !v.f.length));
  const needNum = (v, f) => { if (typeof v !== "number" || !Number.isFinite(v)) throw pyErr(line, `${f}: тоо хүлээсэн, ${tn(v)} ирсэн`); return v; };
  const needLay = (v, f) => { if (v && v.F) return { L: 1, name: v.lay, gt: v.gt, f: [v] }; if (!v || !v.L) throw pyErr(line, `${f}: давхарга эсвэл объект хүлээсэн, ${tn(v)} ирсэн`); return v; };
  const attr = (f, n) => { if (!f || !f.F) throw pyErr(line, `«.${n}» — зөвхөн объектын талбар уншина (${tn(f)} ирсэн)${f && f.L ? "; for-оор объект бүрийг ав" : ""}`);
    if (!own(f.a, n)) throw pyErr(line, `«${f.lay}» объектод «${n}» талбар алга — байгаа: ${Object.keys(f.a).join(", ")}`); return f.a[n]; };
  const zIn = (p, z) => (z.g.c ? dist(p, z.g.c) <= z.g.r : lineDist(p, z.g.l) <= z.g.r);
  const inside = (p, f) => (f.gt === "zone" ? zIn(p, f) : f.gt === "poly" ? inPoly(p, f.g) : false);
  const fld = (L1, fname, f) => L1.f.map((q) => { const v = attr(q, fname); if (typeof v !== "number") throw pyErr(line, `${f}: «${fname}» тоон талбар биш`); return v; });
  const B = {
    read: (a) => { if (typeof a[0] !== "string") throw pyErr(line, "read(\"нэр\") — давхаргын нэрийг хашилтад бич"); cost(5); return pyLayer(W, a[0], line); },
    count: (a) => { const v = a[0]; if (v && v.L) return v.f.length; if (Array.isArray(v) || typeof v === "string") return v.length; throw pyErr(line, `count: давхарга/жагсаалт хүлээсэн, ${tn(v)} ирсэн`); },
    sum: (a) => agg(a, "sum"), mean: (a) => agg(a, "mean"), max: (a) => agg(a, "max"), min: (a) => agg(a, "min"),
    select: (a) => { const L1 = needLay(a[0], "select"); if (typeof a[1] !== "string") throw pyErr(line, "select(давхарга, \"нөхцөл\") — нөхцөлийг хашилтад бич"); used.add("sel");
      const E = pyExpr(pyLex(a[1], line), line), ex = E.expr(); E.end(); cost(L1.f.length);
      return { ...L1, f: L1.f.filter((q) => truth(ev(ex, q.a))) }; },
    buffer: (a) => { const L1 = needLay(a[0], "buffer"); if (L1.gt === "poly" || L1.gt === "zone") throw pyErr(line, "buffer: цэг эсвэл шугамын давхарга хэрэгтэй"); used.add("sp"); cost(L1.f.length);
      return { L: 1, name: "буфер", gt: "zone", f: L1.f.map((q) => { const r = typeof a[1] === "string" ? attr(q, a[1]) : a[1]; needNum(r, "buffer зай"); if (r <= 0 || r > 2000) throw pyErr(line,
        "buffer: зай 0 < d ≤ 2000 м байх ёстой");
        return { F: 1, lay: "буфер", gt: "zone", g: q.gt === "pt" ? { c: q.g, r } : { l: q.g, r }, a: { ...q.a, зай: r } }; }) }; },
    within: (a) => { const L1 = needLay(a[0], "within"), Z = needLay(a[1], "within"); if (L1.gt !== "pt") throw pyErr(line, "within: эхний аргумент цэгийн давхарга байх ёстой");
      if (Z.gt !== "zone" && Z.gt !== "poly") throw pyErr(line, "within: хоёр дахь аргумент буфер эсвэл полигон байх ёстой"); used.add("sp"); cost(Math.ceil(L1.f.length * Z.f.length / 100));
      return { ...L1, f: L1.f.filter((q) => Z.f.some((z) => inside(q.g, z))) }; },
    near: (a) => { const L1 = needLay(a[0], "near"), T0 = needLay(a[1], "near"); if (L1.gt !== "pt") throw pyErr(line, "near: эхний аргумент цэгийн давхарга"); used.add("sp");
      cost(Math.ceil(L1.f.length * T0.f.length / 100));
      return { ...L1, f: L1.f.map((q) => { let bd = Infinity, bt = null; for (const t of T0.f) { const d = t.gt === "pt" ? dist(q.g, t.g) : t.gt === "line" ? lineDist(q.g, t.g) : inPoly(q.g, t.g) ? 0 : Infinity;
        if (d < bd) { bd = d; bt = t; } }
        return { ...q, a: { ...q.a, зай: Math.round(bd), ойр: bt ? bt.a.нэр ?? bt.a.id ?? "" : "" } }; }) }; },
    dist: (a) => { const [p, q] = a; if (!p?.F || !q?.F || p.gt !== "pt" || q.gt !== "pt") throw pyErr(line, "dist(объект, объект) — хоёр цэг хэрэгтэй"); return Math.round(dist(p.g, q.g)); },
    area: (a) => { const L1 = needLay(a[0], "area"); if (L1.gt === "poly") return ha(L1.f.reduce((s, q) => s + parea(q.g), 0)); if (L1.gt !== "zone") throw pyErr(line, "area: полигон эсвэл буфер хэрэгтэй");
      cost(Math.ceil(L1.f.length * 23)); let n = 0; for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) { const p = [(i + 0.5) * RC, EXT[3] - (j + 0.5) * RC]; if (L1.f.some((z) => zIn(p, z))) n++;
        } return ha(n * RC * RC); },
    show: (a) => { const L1 = needLay(a[0], "show"); if (shows.length >= 10) throw pyErr(line, "show: 10-аас олон давхарга харуулахгүй");
      const c = a[1] == null ? PYCYC[shows.length % PYCYC.length] : typeof a[1] === "string" && own(PYCOL, a[1]) ? PYCOL[a[1]] : null;
      if (!c) throw pyErr(line, `show: өнгө «${fmt(a[1])}» танигдахгүй — ${Object.keys(PYCOL).join(", ")}`); shows.push({ L: L1, c }); used.add("show"); return null; },
    mark: (a) => { const L1 = needLay(a[0], "mark"); for (const q of L1.f) { if (q.bi == null) throw pyErr(line, "mark: зөвхөн барилгын объект тэмдэглэнэ"); marks.add(q.bi); } used.add("show"); return null; },
    print: (a) => { if (out.length < 200) out.push(a.map(fmt).join(" ").slice(0, 140)); return null; },
    round: (a) => { const v = needNum(a[0], "round"), d = a[1] == null ? 0 : clamp(Math.round(needNum(a[1], "round")), 0, 6); return +v.toFixed(d); },
    abs: (a) => Math.abs(needNum(a[0], "abs")), int: (a) => (typeof a[0] === "string" && Number.isFinite(+a[0]) ? Math.trunc(+a[0]) : Math.trunc(needNum(a[0], "int"))),
    str: (a) => fmt(a[0]), len: (a) => B.count(a),
    range: (a) => { const lo = a.length > 1 ? needNum(a[0], "range") : 0, hi = needNum(a.length > 1 ? a[1] : a[0], "range"); if (hi - lo > 2000) throw pyErr(line, "range: ≤ 2000 элемент"); const o = [];
      for (let v = Math.ceil(lo); v < hi; v++) o.push(v); return o; },
  };
  function agg(a, op) {
    let vs; if (Array.isArray(a[0])) vs = a[0].map((v) => needNum(v, op)); else { const L1 = needLay(a[0], op); if (typeof a[1] !== "string") throw pyErr(line,
      `${op}(давхарга, "талбар") — талбарын нэрийг хашилтад бич`); vs = fld(L1, a[1], op); }
    if (!vs.length) return op === "sum" ? 0 : null; return op === "sum" ? vs.reduce((s, v) => s + v, 0) : op === "mean" ? vs.reduce((s, v) => s + v, 0) / vs.length : op === "max" ? Math.max(...vs) : Math.min(...vs);
  }
  function ev(e, sc) {
    cost(1);
    switch (e.k) {
      case "lit": return e.v;
      case "list": return e.it.map((x) => ev(x, sc));
      case "id": if (sc && own(sc, e.v)) return sc[e.v]; if (env.has(e.v)) return env.get(e.v); if (own(B, e.v)) throw pyErr(line, `«${e.v}» нь функц — дуудахдаа хаалт бич: ${e.v}(…)`);
        throw pyErr(line, `«${e.v}» нэр тодорхойгүй${sc ? " (нөхцөлд талбарын нэр: " + Object.keys(sc).join(", ") + ")" : ""}`);
      case "attr": return attr(ev(e.a, sc), e.n);
      case "idx": { const v = ev(e.a, sc), i = ev(e.ix, sc); const A = v && v.L ? v.f : Array.isArray(v) ? v : null; if (!A) throw pyErr(line, `[ ] — ${tn(v)}-г индексжүүлэх боломжгүй`);
        const k = Math.round(needNum(i, "индекс")), kk = k < 0 ? A.length + k : k; if (kk < 0 || kk >= A.length) throw pyErr(line, `индекс ${k} мужаас гадуур (урт ${A.length})`); return A[kk]; }
      case "neg": return -needNum(ev(e.a, sc), "−");
      case "not": return !truth(ev(e.a, sc));
      case "and": { const a = ev(e.a, sc); return truth(a) ? ev(e.b, sc) : a; }
      case "or": { const a = ev(e.a, sc); return truth(a) ? a : ev(e.b, sc); }
      case "bin": { const a = ev(e.a, sc), b = ev(e.b, sc), op = e.op;
        if (op === "==") return a === b; if (op === "!=") return a !== b;
        if (op === "+" && typeof a === "string" && typeof b === "string") return (a + b).slice(0, 500);
        if (["<", "<=", ">", ">="].includes(op) && typeof a === "string" && typeof b === "string") return op === "<" ? a < b : op === "<=" ? a <= b : op === ">" ? a > b : a >= b;
        if (typeof a !== "number" || typeof b !== "number") throw pyErr(line, `«${op}» — ${tn(a)} ба ${tn(b)} хоёрыг хослуулах боломжгүй${op === "+" ? " (тоог мөр болгох: str(x))" : ""}`);
        if ((op === "/" || op === "%") && b === 0) throw pyErr(line, "тэгд хуваах боломжгүй");
        const r = op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : op === "/" ? a / b : op === "%" ? ((a % b) + b) % b : op === "<" ? a < b : op === "<=" ? a <= b : op === ">" ? a > b : a >= b;
        if (typeof r === "number" && !Number.isFinite(r)) throw pyErr(line, "тоо хэт их"); return r; }
      case "call": { if (e.f.k !== "id") throw pyErr(line, "зөвхөн нэрээр функц дуудна"); const fn = own(B, e.f.v) ? B[e.f.v] : null; if (!fn) throw pyErr(line,
        `«${e.f.v}» функц алга — байгаа: ${Object.keys(B).join(", ")}`);
        if (sc && !["count", "len", "round", "abs", "int", "str"].includes(e.f.v)) throw pyErr(line, `нөхцөл дотор «${e.f.v}» дуудаж болохгүй`); return fn(e.args.map((x) => ev(x, sc))); }
    }
    throw pyErr(line, "танигдахгүй илэрхийлэл");
  }
  function exec(body) {
    for (const s of body) { line = s.no; cost(1);
      if (s.k === "set") { const v = ev(s.e); if (s.op === "=") env.set(s.v, v); else { if (!env.has(s.v)) throw pyErr(line, `«${s.v}» нэр тодорхойгүй (${s.op}-ийн өмнө утга оноо)`); const a = env.get(s.v);
        if (typeof a !== "number" || typeof v !== "number") throw pyErr(line, `«${s.op}» — зөвхөн тоонд`); env.set(s.v, s.op === "+=" ? a + v : a - v); } }
      else if (s.k === "expr") ev(s.e);
      else if (s.k === "for") { const it = ev(s.it); const A = it && it.L ? it.f : Array.isArray(it) ? it : null; if (!A) throw pyErr(line, `for: ${tn(it)}-ээр давтах боломжгүй (давхарга эсвэл жагсаалт)`);
        used.add("for");
        for (const v of A) { env.set(s.v, v); exec(s.body); line = s.no; } }
      else if (s.k === "if") { used.add("if"); let done = false; for (const [c, b] of s.br) { line = s.no; if (truth(ev(c))) { exec(b); done = true; break; } } if (!done && s.els) exec(s.els); }
    }
  }
  exec(prog.body);
  return { out, shows, marks, used, steps };
}
// snap-д скриптийг кодлоно: lab.js-ийн cleanData нь " ' < тэмдэгтийг солидог тул хяналтын тэмдэгтээр орлуулж, load-д буцаана
const pyEnc = (s) => s.replace(/"/g, "\u0001").replace(/'/g, "\u0002").replace(/</g, "\u0003");
const pyDec = (s) => s.replace(/[\u0001\u2033]/g, '"').replace(/[\u0002\u02bc]/g, "'").replace(/[\u0003\u2039]/g, "<").replace(/[\u0000-\u0008\u000b-\u001f]/g, "");
const PYEX = {
  read: ["Унших ба шүүх", '# Барилгын давхаргыг уншиж шүүх\nбарилга = read("барилга")\nprint("Нийт барилга:", count(барилга))\nөндөр = select(барилга, "давхар >= 9")\n' +
    'print("9+ давхар:", count(өндөр), "хүн:", sum(өндөр, "хүн"))\nshow(өндөр, "улаан")'],
  buffer: ["Буфер ба орон зайн сонголт", '# Сургуулиас 300 м доторх барилга\nсургууль = read("сургууль")\nбүс = buffer(сургууль, 300)\nбарилга = read("барилга")\nойр = within(барилга, бүс)\n' +
    'print("Хамрагдсан:", count(ойр), "/", count(барилга))\nprint("Хүн ам:", sum(ойр, "хүн"), "· талбай, га:", round(area(бүс), 1))\nshow(бүс, "ногоон")\nshow(ойр, "ногоон")'],
  loop: ["Давталт: дүүрэг бүрээр", '# Дүүрэг бүрийн барилгыг тоолох\nбарилга = read("барилга")\nнийт = 0\nfor д in read("дүүрэг"):\n    n = count(within(барилга, д))\n' +
    '    print(д.нэр, n, "барилга,", round(n / д.талбай, 2), "барилга/га")\n    нийт += n\nprint("Нийт:", нийт)\nshow(read("дүүрэг"))'],
  cond: ["Нөхцөл: худгийн бүс", '# Худаг бүрийн эрүүл ахуйн бүсэд орсон барилга\nбарилга = read("барилга")\nfor х in read("худаг"):\n    бүс = buffer(х, 30 + 5 * х.дебит)\n    дотор = within(барилга, бүс)\n' +
    '    if count(дотор) > 0:\n        print(х.нэр, "бүсэд", count(дотор), "барилга")\n        show(дотор, "улаан")\n    else:\n        print(х.нэр, "цэвэр")\nshow(buffer(read("худаг"), "радиус"), "цэнхэр")'],
  near: ["Хамгийн ойрын объект", '# Оршин суугчтай барилга бүрт хамгийн ойрын сургууль\nб = near(select(read("барилга"), "хүн > 0"), read("сургууль"))\nхол = select(б, "зай > 400")\n' +
    'print("400 м-ээс хол:", count(хол), "· дундаж зай:", round(mean(б, "зай")), "м")\nfor x in хол:\n    mark(x)\nshow(read("сургууль"), "цэнхэр")'],
  bug: ["Алдаатай скрипт (засах)", '# Алдааг олж засаарай (3 алдаа)\nбарилга = read("барилга")\nfor б in барилга\n    if б.давхар > 12:\n        print("Өндөр:", б.давхар + " давхар")\nprint(count(барилгa))'],
};
M.py = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), src: PYEX.read[1], ran: false, runs: 0, ok: 0, err: 0, fixed: 0, lastErr: false, used: [] };
  let W = null, Rs = null, uiBox = null;
  const S = mkScene(X, K, G, { title: "Python хэлбэрийн скрипт", tag: "Скриптийн үр дүн (зохиомол хот)" });
  const tb = X.box(0.9, 0.04, 0.55, "#1f2937"); tb.position.set(-0.3, 0.02, -2.6); K.root.add(tb); tb.visible = !K.small;
  const scr = X.box(0.86, 0.5, 0.03, "#0f172a"); scr.position.set(-0.3, 0.06, -2.85); scr.rotation.x = -0.15; K.root.add(scr); scr.visible = !K.small; X.tag(scr, "Скрипт ажиллуулах компьютер");
  function buildUI() {
    uiBox = X.ui(`<label style="display:block;font-weight:700;margin:4px 0" for="gisb-py">Скрипт (Python хэлбэр; догол — 4 зай)</label>` +
      `<textarea id="gisb-py" rows="12" maxlength="2000" spellcheck="false" autocomplete="off" ` +
      `style="width:100%;box-sizing:border-box;font:13px/1.4 ui-monospace,Consolas,monospace;` +
      `padding:8px;border-radius:10px;border:1px solid #cbd5e1;background:#0f172a;color:#e2e8f0;resize:vertical;tab-size:4">${esc(st.src)}</textarea>` +
      `<div data-pys role="status" aria-live="polite" style="font-size:12.5px;font-weight:700;margin-top:4px"></div>` +
      `<pre data-pyo style="font:12px/1.35 ui-monospace,Consolas,monospace;white-space:pre-wrap;` +
      `max-height:180px;overflow:auto;background:#f1f5f9;border-radius:8px;padding:6px;margin:4px 0 0"></pre>`);
    const ta = uiBox.querySelector("#gisb-py");
    if (ta) { ta.addEventListener("input", () => { st.src = ta.value.slice(0, 2000); });
      ta.addEventListener("keydown", (e) => { if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey) { e.preventDefault(); const a = ta.selectionStart, b = ta.selectionEnd; ta.value = ta.value.slice(0,
        a) + "    " + ta.value.slice(b); ta.selectionStart = ta.selectionEnd = a + 4; st.src = ta.value.slice(0, 2000); }
        else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(true); } }); }
    uiOut();
  }
  function uiOut() {
    if (!uiBox) return; const s = uiBox.querySelector("[data-pys]"), o = uiBox.querySelector("[data-pyo]"); if (!s || !o) return;
    if (!Rs) { s.textContent = "Ctrl + Enter эсвэл «Скрипт ажиллуулах»"; s.style.color = "#475569"; o.textContent = ""; return; }
    if (Rs.e) { s.textContent = `Алдаа — мөр ${Rs.e.line}: ${Rs.e.msg}`; s.style.color = "#b91c1c"; } else { s.textContent = `✓ Амжилттай · ${Rs.steps} алхам · ${Rs.out.length} мөр хэвлэв`; s.style.color = "#15803d"; }
    o.textContent = Rs.out.length ? Rs.out.join("\n") : "(хэвлэсэн зүйлгүй)";
  }
  function build() { W = world(st.seed); S.build(W); if (st.ran) exec(); else { Rs = null; paint(); } }
  function exec() {
    try { const prog = pyParse(st.src), r = pyRun(prog, W); Rs = { ...r, e: null, n: prog.n }; }
    catch (e) { if (e && e.py) Rs = { out: [], shows: [], marks: new Set(), used: new Set(), steps: 0, e: { line: Math.max(1, e.line | 0), msg: String(e.msg) }, n: st.src.split("\n").length };
      else { Rs = { out: [], shows: [], marks: new Set(), used: new Set(), steps: 0, e: { line: 1, msg: "дотоод алдаа — скриптийг хялбарчилна уу" }, n: 1 }; console.warn(e); } }
    paint();
  }
  function run(user) {
    st.ran = true; exec();
    if (user) { st.runs++; if (Rs.e) { st.err++; st.lastErr = true; X.note(`Мөр ${Rs.e.line}: ${Rs.e.msg}`, true); }
      else { st.ok++; if (st.lastErr) { st.fixed++; X.step(4); } st.lastErr = false; for (const u of Rs.used) if (!st.used.includes(u)) st.used.push(u); X.note(`Скрипт амжилттай: ${Rs.out.length} мөр`); X.step(1);
        if (Rs.used.has("for")) X.step(2); if (Rs.used.has("sp")) X.step(3); }
      X.row([PYEX[P.ex]?.[0] || "Өөрийн", Rs.n, Rs.e ? `мөр ${Rs.e.line}` : "✓", Rs.steps, Rs.out.length, Rs.shows.length + Rs.marks.size, [...Rs.used].map((u) => PYU[u] || u).join(", ") || "—"]); }
  }
  function drawShows(c, F, k) {
    if (!Rs) return;
    for (const { L: L1, c: col } of Rs.shows) for (const f of L1.f) {
      if (f.gt === "zone") { if (f.g.c) circ(c, F, f.g.c, f.g.r, col + "33", col, 2 * k); else { c.globalAlpha = 0.3; strokeL(c, F, f.g.l, col, 2 * f.g.r * F.s); c.globalAlpha = 1; } }
      else if (f.gt === "poly") { fillR(c, F, f.g, col + "2e", col, 3 * k); const ce = cen(f.g); tx(c, String(f.a.нэр ?? ""), F.X(ce[0]), F.Y(ce[1]), { s: 18 * k, w: 800, a: "center", c: col, halo: "#fff" }); }
      else if (f.gt === "line") strokeL(c, F, f.g, col, 6 * k);
      else dot(c, F.X(f.g[0]), F.Y(f.g[1]), 7 * k, col, "#fff", 1.6 * k);
    }
    for (const bi of Rs.marks) { const b = W.bld[bi]; if (b) dot(c, F.X(b.p[0]), F.Y(b.p[1]), 11 * k, null, "#facc15", 4 * k); }
  }
  function paint() {
    const bc = new Map(); if (Rs && !Rs.e) for (const { L: L1, c } of Rs.shows) for (const f of L1.f) if (f.bi != null) bc.set(f.bi, c);
    W.bld.forEach((b, i) => S.color(i, Rs?.marks.has(i) ? "#facc15" : bc.get(i) || BTC[b.ty]));
    S.paint((c, F, k) => drawShows(c, F, k)); drawBoard(); uiOut();
  }
  function drawBoard() {
    const c = S.brd.ctx, Wc = 1024; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, Wc, 640);
    title(c, Wc, "Python хэлбэрийн GIS скрипт", Rs ? (Rs.e ? `алдаа: мөр ${Rs.e.line}` : `✓ ${Rs.steps} алхам`) : "ажиллуулаагүй");
    c.fillStyle = "#0f172a"; c.fillRect(6, 40, 500, 594); const lines = st.src.split("\n"), el = Rs?.e?.line || 0, off = Math.max(0, Math.min(lines.length - 26, el - 13));
    for (let q = 0; q < 26 && off + q < lines.length; q++) { const no = off + q + 1, y = 56 + q * 22.4; if (no === el) { c.fillStyle = "rgba(220,38,38,.45)"; c.fillRect(8, y - 11, 496, 22); }
      tx(c, String(no).padStart(2), 14, y, { s: 12.5, w: 600, m: true, c: "#64748b" }); const ln = lines[q + off];
      tx(c, ln, 44, y, { s: 12.5, w: 600, m: true, c: /^\s*#/.test(ln) ? "#94a3b8" : /^\s*(for|if|elif|else)\b/.test(ln) ? "#f9a8d4" : "#e2e8f0", max: 456 }); }
    const F = frame(EXT, 512, 40, 506, 330, 3), k = F.s / 0.6; c.fillStyle = "#f8fafc"; c.fillRect(F.ox, F.oy, F.W, F.H); drawBase(c, F, W, k); drawShows(c, F, k); sbar(c, F, F.ox + 8, F.oy + F.H - 14);
    let y = box(c, 512, 376, 506, 258, "Гаралт (print)", { bg: "#f8fafc" });
    if (Rs?.e) { y = wrapT(c, `Мөр ${Rs.e.line}: ${Rs.e.msg}`, 524, y, 484, 19, { s: 13.5, w: 800, c: "#b91c1c" }); }
    const ol = Rs ? Rs.out.slice(-10) : ["Скриптийг засаад «Скрипт ажиллуулах» (Ctrl + Enter)"]; for (const t of ol) { if (y > 624) break; tx(c, t, 524, y, { s: 12.5, w: 600, m: true, max: 484 }); y += 20; }
    S.brd.dirty();
  }
  function score() {
    const U = new Set(st.used), c1 = st.ok >= 1, c2 = U.has("for"), c3 = U.has("sp"), c4 = U.has("sel") || U.has("if"), c5 = st.fixed >= 1, c6 = U.has("show");
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Скриптийг алдаагүй ажиллуулсан (${st.ok} удаа, 20)<br>${ok(c2)} for давталтаар объект бүрийг боловсруулсан (15)<br>` +
      `${ok(c3)} Орон зайн функц (buffer, within, near) хэрэглэсэн (20)<br>${ok(c4)} Атрибутын нөхцөл (select эсвэл if) хэрэглэсэн (15)<br>${ok(c5)} Алдааг мөрийн мэдээллээр олж зассан (${st.fixed}, 15)<br>` +
      `${ok(c6)} Үр дүнг газрын зураг дээр харуулсан (show/mark) (15)<br>` +
      `Лавлах: скрипт нь давтагдах боловсруулалтыг баримтжуулж дахин ажиллуулах боломж олгоно; алдааны мөрийн дугаар, төрөл (синтакс, нэр, төрөл)-өөс эхэлж засна.`);
    X.step(5);
  }
  return {
    title: "Python ашиглан GIS боловсруулах: скрипт, давталт, орон зайн функц",
    goal: "Python хэлбэрийн <b>скрипт</b> бичиж давхарга <b>унших</b> (read), атрибутаар <b>шүүх</b> (select), <b>буфер</b>, <b>within</b>, <b>near</b> зэрэг орон зайн функц, " +
      "<b>for</b> давталт ба <b>if</b> нөхцөлөөр олон объектыг боловсруулж, үр дүнг 3D хот, газрын зураг дээр харах; алдааны мөрийн мэдээллээр скриптийг засах.",
    kit: ["Скрипт засварлагч (≤ 60 мөр)", "Давхарга: барилга, сургууль, худаг, дүүрэг, зам, гол", "Функц: read, select, buffer, within, near, area, sum, mean, count, show, mark, print",
      "Жишээ скрипт 6 (нэг нь алдаатай)", "Гаралтын консол, газрын зураг"],
    theory: "<b>Синтакс:</b> <code>нэр = илэрхийлэл</code>, <code>for x in давхарга:</code>, <code>if нөхцөл:</code> / <code>elif</code> / <code>else:</code>; блокыг 4 зайгаар доголно; # — тайлбар. " +
      "Объектын талбар: <code>x.давхар</code>; нөхцөлийн мөр: <code>select(барилга, \"давхар >= 9 and хүн > 50\")</code>.<br>" +
      "<b>Орон зайн функц:</b> buffer(давхарга, d эсвэл \"талбар\") → бүс; within(цэгүүд, бүс/полигон) → дотор орсон цэг; near(цэгүүд, бай) → «зай», «ойр» талбар нэмнэ; area(бүс) → га (нэгтгэсэн).<br>" +
      "Энэ тайлбарлагч нь жинхэнэ Python биш, сургалтын жижиг хэл: алхмын хязгаар 20 000, алдаа бүр мөрийн дугаартай (синтакс, нэр, төрөл, тэгд хуваах). Өгөгдөл зохиомол.",
    safety: "Компьютерийн ажил. Жинхэнэ GIS скриптийг эх өгөгдлийн хуулбар дээр туршиж, дарж бичих (overwrite) үйлдлээс өмнө нөөцөлнө; төгсгөлгүй давталтаас сэргийлж жижиг түүвэр дээр шалгана.",
    steps: ["«Унших ба шүүх» жишээг ажиллуулж гаралтыг уншина; нөхцөлийн утгыг өөрчилнө.", "Скриптийг засаад «Скрипт ажиллуулах» (Ctrl + Enter).", "«Давталт» жишээгээр дүүрэг бүрийг for-оор боловсруулна.",
      "«Буфер» / «Нөхцөл» жишээгээр орон зайн функц хэрэглэнэ.", "«Алдаатай скрипт»-ийн 3 алдааг мөрийн мэдээллээр засна.", "«Дүгнэлт» — оноо ба тайлбар."],
    params: [{ k: "ex", n: "Жишээ скрипт (сонгоход засварлагчид ачаална)", opts: Object.entries(PYEX).map(([k, v]) => [k, v[0]]), v: "read" }],
    actions: [{ k: "run", n: "Скрипт ажиллуулах", icon: "play", pri: true }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: null,
    cols: ["Скрипт", "Мөр", "Төлөв", "Алхам", "Хэвлэсэн", "Зураг дээр", "Хэрэглэсэн"],
    view: camView(K, 0),
    reset() { Object.assign(st, { seed: seed0(), src: PYEX[P.ex]?.[1] || PYEX.read[1], ran: false, runs: 0, ok: 0, err: 0, fixed: 0, lastErr: false, used: [] }); X.clearRows(); X.result(null); buildUI(); build(); },
    onParam(k) { if (k === "ex") { st.src = (PYEX[P.ex] || PYEX.read)[1]; st.ran = false; Rs = null; buildUI(); paint(); X.step(0); } },
    onAction(k) { if (k === "run") { const ta = uiBox?.querySelector("#gisb-py"); if (ta) st.src = ta.value.slice(0, 2000); run(true); } else if (k === "new") { st.seed = seed0(); build();
      X.note("Шинэ зохиомол хот (seed) үүсгэв"); } else if (k === "chk") score(); },
    read: () => [["Скриптийн мөр", String(st.src.split("\n").length)], ["Төлөв", !Rs ? "ажиллуулаагүй" : Rs.e ? `алдаа, мөр ${Rs.e.line}` : "амжилттай"], ["Хэвлэсэн мөр", String(Rs?.out.length ?? 0)],
      ["Алхам", String(Rs?.steps ?? 0)], ["Харуулсан давхарга", String(Rs?.shows.length ?? 0)], ["Тэмдэглэсэн барилга", String(Rs?.marks.size ?? 0)], ["Ажиллуулалт", `${st.ok} ✓ / ${st.err} ✗`]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, src: pyEnc(st.src.slice(0, 2000)), ran: st.ran, runs: st.runs, ok: st.ok, err: st.err, fixed: st.fixed, lastErr: st.lastErr, used: st.used }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      if (typeof s.src === "string") st.src = pyDec(s.src).slice(0, 2000); st.ran = !!s.ran;
      for (const k of ["runs", "ok", "err", "fixed"]) st[k] = Math.round(num(s[k], 0, 1e6, 0)); st.lastErr = !!s.lastErr;
      st.used = arr(s.used, 8).filter((u) => ["for", "if", "sp", "sel", "show"].includes(u));
      buildUI(); st.seed = sd; build();
    },
    dispose() { S.dispose(); K.root.remove(tb); K.root.remove(scr); },
  };
};

/* @@MODES@@ */
GK.engine("gisb", M);
})();
