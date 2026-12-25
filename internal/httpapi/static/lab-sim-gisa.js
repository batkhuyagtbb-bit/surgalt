/* surgalt.mn — лабораторийн хөдөлгүүр «gisa»: GIS-ийн өгөгдөл ба лавлах систем (салбар gislab, carto). SGGeoKit дээр; SGGeoData ашиглахгүй —
   газар, хот, дүүрэг, скан зураг бүгд seed-ээр үүсгэсэн ЗОХИОМОЛ сургалтын өгөгдөл (орон нутгийн тэгш өнцөгт координат, м: x — зүүн, y — хойд).
   3D тайз: «давхаргын овоо» (давхарга бүр тусдаа тунгалаг хавтан — цэг, шугам, полигон, растер — суурь гадарга / 3D хотын дээр давхарлана) ба
   G.board газрын зураг; crs, proj — G.globe (UTM бүс, проекцын хөгжүүлэх гадарга) ба G.board.
   vector — топологийн шалгалт (давхцал, завсар, дутуу ба хэтэрсэн шугам, давхардсан цэг), тэвчлээр наалдуулж засах, хэт засвар; талбай, периметр, урт.
   raster — нүдний хэмжээ 15–240 м, resample (хамгийн ойрын, билинеар, дундаж, олонх), RMSE, буруу анги, нарийн объект алдагдах; растерын алгебр, дахин ангилах.
   db     — SQL маягийн асуулга бүтээгч: атрибутын нөхцөл, орон зайн нөхцөл (дотор, зайн дотор), хүснэгт холбох (JOIN), торон индекс → газрын зураг, 3D хот.
   crs    — WGS84 ↔ UTM (бүс, хагас бөмбөрцөг), масштабын коэффициент, меридианы ойртолт, бүсийн хил дамнасан зайн алдаа, Пулково-1942 → WGS84 шилжилт.
   proj   — 14 проекц, Тиссогийн эллипс (h, k, s, ω), бөмбөрцөг ба хөгжүүлэх гадарга (цилиндр, конус, хавтгай), талбайн харьцаа, зорилгод тохирох проекц.
   georef — скан зурагт хяналтын цэг (GCP) тавих, Хелмерт / аффин (6 параметр) / 2-р эрэмбийн полином (хамгийн бага квадрат), RMSE, шалгах цэг, resample.
   layers — merge, select, clip, erase, dissolve-ийг 5 алхмаар дараалуулж, алхам бүрийн үр дүнг давхаргын овоонд харах; даалгаврын талбайтай тулгах. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE; if (!KIT || !BIZ || !T) return;
const { clamp, lerp, nf, nfi, pack, seed0, tx } = KIT, { rx, hash } = BIZ;
const { terrain, grid, gstats, classOf, classify, cmap, cmapHex, lut, h2r, r2h, legendBar, textFit, rasterize, slope, proj, tissot, graticule, utm, utmInv, utmZone,
  polyArea, gcPath, catPal, PROJS } = GK;
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;

/* ======================= нийтлэг туслах ======================= */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const MONO = (px, w = 600) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
const EXT = [0, 0, 1920, 1200]; // зохиомол газрын хүрээ, м (1.92 × 1.2 км)
const ha = (m2) => m2 / 1e4;
const sgn = (v, d = 1) => (Number.isFinite(v) ? (v > 0 ? "+" : v < 0 ? "−" : "") + nf(Math.abs(v), d) : "—");

/* ---------- хавтгай геометр (м) ---------- */
const area2 = (r) => { let s = 0; for (let i = 0, n = r.length; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const parea = (r) => Math.abs(area2(r));
const perim = (r, closed = true) => { let s = 0; const n = r.length; for (let i = 0; i < (closed ? n : n - 1); i++) { const a = r[i], b = r[(i + 1) % n]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function segPt(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1) : 0; return [a[0] + dx * t, a[1] + dy * t]; }
const segD = (p, a, b) => dist(p, segPt(p, a, b));
function segX(a, b, c, d) { // хэрчмүүдийн огтлолцол → [x, y] | null (үзүүрийг оруулна)
  const r0 = b[0] - a[0], r1 = b[1] - a[1], s0 = d[0] - c[0], s1 = d[1] - c[1], den = r0 * s1 - r1 * s0; if (Math.abs(den) < 1e-12) return null;
  const t = ((c[0] - a[0]) * s1 - (c[1] - a[1]) * s0) / den, u = ((c[0] - a[0]) * r1 - (c[1] - a[1]) * r0) / den, e = 1e-9;
  return t >= -e && t <= 1 + e && u >= -e && u <= 1 + e ? [a[0] + r0 * t, a[1] + r1 * t] : null;
}
function inPoly(p, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j];
  if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function lineDist(p, l) { let d = Infinity; for (let s = 0; s < l.length - 1; s++) d = Math.min(d, segD(p, l[s], l[s + 1])); return d; }
// Сазерленд–Ходжман: a→b векторын ЗҮҮН талыг үлдээнэ (цагийн зүүний эсрэг полигоны дотор тал)
function clipHalf(poly, a, b) {
  const out = [], n = poly.length, side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  for (let i = 0; i < n; i++) { const P = poly[i], Q = poly[(i + 1) % n], sp = side(P), sq = side(Q);
    if (sp >= 0) out.push(P); if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); } }
  return out;
}
const clipConvex = (poly, clip) => { let o = poly; for (let i = 0; i < clip.length && o.length >= 3; i++) o = clipHalf(o, clip[i], clip[(i + 1) % clip.length]); return o.length >= 3 && parea(o) > 0.01 ? o : null; };
function eraseConvex(poly, clip) { // poly − clip (гүдгэр) → хэсгүүд
  const out = []; let rest = poly;
  for (let i = 0; i < clip.length && rest.length >= 3; i++) { const a = clip[i], b = clip[(i + 1) % clip.length], o = clipHalf(rest, b, a); if (o.length >= 3 && parea(o) > 0.01) out.push(o);
    rest = clipHalf(rest, a, b); }
  return out;
}

/* ---------- канвас: орон нутгийн координатын хүрээ ---------- */
function frame(ext, x, y, w, h, pad = 10) {
  const s = Math.min((w - 2 * pad) / (ext[2] - ext[0]), (h - 2 * pad) / (ext[3] - ext[1])), ox = x + (w - (ext[2] - ext[0]) * s) / 2, oy = y + (h - (ext[3] - ext[1]) * s) / 2;
  return { s, ext, x, y, w, h, ox, oy, W: (ext[2] - ext[0]) * s, H: (ext[3] - ext[1]) * s, X: (v) => ox + (v - ext[0]) * s, Y: (v) => oy + (ext[3] - v) * s,
    inv: (px, py) => [ext[0] + (px - ox) / s, ext[3] - (py - oy) / s] };
}
const ringP = (c, F, r) => { r.forEach((p, i) => (i ? c.lineTo(F.X(p[0]), F.Y(p[1])) : c.moveTo(F.X(p[0]), F.Y(p[1])))); c.closePath(); };
const lineP = (c, F, l) => { l.forEach((p, i) => (i ? c.lineTo(F.X(p[0]), F.Y(p[1])) : c.moveTo(F.X(p[0]), F.Y(p[1])))); };
function fillR(c, F, r, fill, stroke, lw = 1) { if (!r || r.length < 3) return; c.beginPath(); ringP(c, F, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke;
  c.lineWidth = lw; c.lineJoin = "round"; c.stroke(); } }
function strokeL(c, F, l, color, lw = 2, dash) { if (!l || l.length < 2) return; c.beginPath(); lineP(c, F, l); c.strokeStyle = color; c.lineWidth = lw; c.lineJoin = c.lineCap = "round";
  c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }
function dot(c, x, y, r, fill, stroke = "#ffffff", lw = 1.5) { c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
function ringMk(c, x, y, r, col, lw = 3) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = lw + 2.5; c.stroke(); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); }
function sbar(c, F, x, y, ink = "#0f172a", frac = 0.24) {
  const want = F.w * frac / F.s, m = 10 ** Math.floor(Math.log10(Math.max(want, 1e-6))), r = want / m, v = (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * m, L1 = v * F.s;
  for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? "#ffffff" : "#1f2937"; c.fillRect(x + L1 * k / 4, y, L1 / 4, 6); } c.strokeStyle = "#1f2937"; c.lineWidth = 1; c.strokeRect(x, y, L1, 6);
  tx(c, v >= 1000 ? nf(v / 1000) + " км" : nf(v) + " м", x + L1 + 6, y + 3, { s: 13, w: 700, c: ink, halo: "rgba(255,255,255,.85)" });
}
function north(c, x, y, s = 1) { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(0, -14 * s); c.lineTo(7 * s, 8 * s); c.lineTo(0, 3 * s); c.lineTo(-7 * s, 8 * s); c.closePath();
  c.fillStyle = "#0f172a"; c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 1.2; c.stroke(); tx(c, "Х", 0, -22 * s, { s: 12 * s, w: 800, a: "center" }); c.restore(); }
function box(c, x, y, w, h, title, o = {}) { c.fillStyle = o.bg || "#ffffff"; c.fillRect(x, y, w, h); c.strokeStyle = o.line || "#cbd5e1"; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (title) { c.fillStyle = o.hd || "#f1f5f9"; c.fillRect(x + 1, y + 1, w - 2, 26); tx(c, title, x + 9, y + 14, { s: 14, w: 800, c: "#0f172a", max: w - 18 }); return y + 38; } return y + 10; }
function lns(c, L0, x, y, w, lh = 20, s = 14) { for (const q of L0) { if (!q) { y += lh * 0.5; continue; } const [t, col, wt] = Array.isArray(q) ? q : [q]; tx(c, t, x, y, { s, w: wt || 600,
  c: col || "#1e293b", max: w }); y += lh; } return y; }
function title(c, W, t, sub) { c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 34); tx(c, t, 12, 17, { s: 17, w: 800, c: "#f8fafc", max: W * 0.62 });
  if (sub) tx(c, sub, W - 12, 17, { s: 13, w: 600, c: "#cbd5e1", a: "right", max: W * 0.36 }); }
function wrapT(c, s, x, y, w, lh, o = {}) { c.font = FNT(o.s || 14, o.w || 600); const words = String(s).split(" "); let ln = ""; c.fillStyle = o.c || "#1e293b"; c.textAlign = "left"; c.textBaseline = "middle";
  for (const wd of words) { const t = ln ? ln + " " + wd : wd; if (c.measureText(t).width > w && ln) { c.fillText(ln, x, y); y += lh; ln = wd; } else ln = t; } if (ln) { c.fillText(ln, x, y); y += lh; } return y; }

/* ---------- 3D: давхаргын овоо ---------- */
// mkStack — суурийн дээр n тунгалаг хавтан (доороос дээш), өнгөт хүрээ, булангийн багана; хавтан бүр канвас текстуртай (дарж томоор харна);
// нэрийн HTML шошго зөвхөн өргөн дэлгэцэд (нарийн дэлгэцэд давхцахгүйн тулд — товшиход нэр нь гарна)
function mkStack(X, K, G, o) {
  const n = o.names.length, W = o.w, D = o.d, at = o.at, y0 = o.y0 ?? 1.3, gap = o.gap ?? (n <= 3 ? 0.9 : n === 4 ? 0.78 : 0.68), cw = o.cw || (G.low ? 384 : 512);
  const ch = Math.round(cw * D / W), g = new T.Group(); g.position.set(at[0], 0, at[2]); K.root.add(g); const own = [], P = [];
  for (let i = 0; i < n; i++) {
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const ctx = cv.getContext("2d"), tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
    tex.anisotropy = 4; const geo = new T.PlaneGeometry(W, D), y = y0 + i * gap;
    const mat = new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false });
    const m = new T.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 6 + i; m.userData.zoom = cv; g.add(m); own.push(tex, geo, mat);
    const col = o.cols[i], fr = K.sculpt(`gisa-fr|${W}|${D}|${col}`, (s) => { const t = 0.045, h = 0.035; s.box(W + t, h, t, 0, -h / 2, -D / 2, col).box(W + t, h, t, 0, -h / 2, D / 2, col)
      .box(t, h, D, -W / 2, -h / 2, 0, col).box(t, h, D, W / 2, -h / 2, 0, col); });
    fr.position.y = y; g.add(fr); X.tag(m, o.names[i] + " — дарж томоор харах");
    const lb = X.label(o.names[i], [at[0] - W / 2 - 0.08, y + 0.05, at[2] + D / 2]); lb.show(!K.small);
    P.push({ cv, ctx, tex, mesh: m, fr, lb, W: cw, H: ch, y, name: o.names[i], col });
  }
  const top = y0 + (n - 1) * gap;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const r = K.rod(0.022, "#94a3b8"); K.seg(r, [sx * W / 2, 0.3, sz * D / 2], [sx * W / 2, top + 0.02, sz * D / 2]); g.add(r); }
  return { g, P, W, D, at, top,
    draw(i, fn) { const p = P[i]; if (!p) return; const c = p.ctx; c.clearRect(0, 0, p.W, p.H); c.fillStyle = "rgba(241,245,249,.26)"; c.fillRect(0, 0, p.W, p.H);
      try { fn(c, p.W, p.H); } catch (e) { console.error(e); }
      c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 3; c.strokeRect(1.5, 1.5, p.W - 3, p.H - 3); c.fillStyle = p.col; c.fillRect(3, 3, 10, p.H - 6); p.tex.needsUpdate = true; },
    name(i, t) { const p = P[i]; if (!p) return; p.name = t; p.lb.set(t); },
    show(i, b) { const p = P[i]; if (!p) return; p.mesh.visible = p.fr.visible = !!b; p.lb.show(!!b && !K.small); },
    dispose() { K.root.remove(g); own.forEach((q) => q.dispose()); } };
}
// давхаргын овоо ба самбарын нийтлэг байрлал (тавцан x ∈ [−8, 8], z ∈ [−3.5, 3.5])
const LAY = { w: 4.4, d: 2.75, at: [3.7, 0, -0.15], y0: 1.32 };
const BRD = { w: 7.3, at: [-2.75, 0, 1.75] };
const camView = (K, n = 3) => K.view({ w: 13.8, h: 6.6 + n * 0.55, target: [0.15, 1.35 + n * 0.17, 0.15], dir: [0, 0.64, 1] });
// DEM — 129 × 81 нүд (15 м) = EXT; seed|kind-аар кэштэй
const DC = new Map();
function dem(seed, kind, w = 129, h = 81, cell = 15) {
  const key = [seed, kind, w, h, cell].join("|"); let g = DC.get(key); if (g) return g;
  const t = terrain(seed, { n: w, kind, cell }), j0 = (t.h - h) >> 1; g = grid(w, h, 0, cell); g.a.set(t.a.subarray(j0 * w, (j0 + h) * w)); g.kind = kind;
  DC.set(key, g); if (DC.size > 8) DC.delete(DC.keys().next().value); return g;
}
// x, y (м) → DEM-ийн нүд (i, j); j = 0 — хойд зах
const toIJ = (g, x, y) => [clamp(x / g.cell, 0, g.w - 1), clamp(g.h - 1 - y / g.cell, 0, g.h - 1)];
// суурийн гадарга: зөөлөн гипсометр (ногоон → шаргал)
const LEL = lut("elev"), hyp = (lo, rng) => (z) => { const q = Math.round(clamp((z - lo) / (rng || 1), 0, 1) * 150 + 20) * 3; return [LEL[q], LEL[q + 1], LEL[q + 2]]; };
function baseTerrain(G, g, hx = 3) { const s = gstats(g); return G.terrain(g, { size: LAY.w, hx, at: [LAY.at[0], 0, LAY.at[2]], color: hyp(s.min, s.max - s.min), lift: 0.22, tag: "Газрын гадарга (зохиомол DEM)" }); }

const M = {};

/* ======================= vector — топологи, атрибут, урт, талбай ======================= */
const LU = [["Орон сууц", "#fca5a5"], ["Тариалан", "#fde68a"], ["Бэлчээр", "#bbf7d0"], ["Үйлдвэр", "#c4b5fd"], ["Нийтийн", "#a5f3fc"]];
const ETN = { ov: "Давхцал", gap: "Завсар", und: "Дутуу шугам", ovs: "Хэтэрсэн шугам", dup: "Давхардсан цэг" };
const ETC = { ov: "#dc2626", gap: "#ea580c", und: "#7c3aed", ovs: "#db2777", dup: "#0891b2" };
const ETK = Object.keys(ETN), RS = 10; // шалгалтын хайлтын радиус, м
const OWNR = ["Иргэн", "ААН", "Төр"];
// зохиомол кадастр: 6 × 4 нэгж (хамтын оройтой тор), 6 зам, 11 худаг; алдаа (1.5–9 м) ба хууль ёсны ойр объект (11–16 м)-ийг seed-ээр
function vecData(seed) {
  const R = rx(hash(seed, "vec")), NX = 6, NY = 4, x0 = 150, y0 = 110, x1 = 1770, y1 = 1090, N = [];
  for (let j = 0; j <= NY; j++) { N.push([]); for (let i = 0; i <= NX; i++) { const b = i === 0 || i === NX || j === 0 || j === NY;
    N[j].push([lerp(x0, x1, i / NX) + (b ? 0 : (R() - 0.5) * 90), lerp(y0, y1, j / NY) + (b ? 0 : (R() - 0.5) * 70)]); } }
  // дотоод ирмэгүүд (2 нэгжид хамаарна): босоо i = 1…5, хэвтээ j = 1…3
  const edges = []; for (let j = 0; j < NY; j++) for (let i = 1; i < NX; i++) edges.push({ a: [i, j], b: [i, j + 1], P: [i - 1, j], Q: [i, j] });
  for (let j = 1; j < NY; j++) for (let i = 0; i < NX; i++) edges.push({ a: [i, j], b: [i + 1, j], P: [i, j - 1], Q: [i, j] });
  R.shuffle(edges); const eOv = edges[0], eGap = edges[1], eJog = edges[2], ins = new Map(), ek = (a, b) => a.join(",") + "|" + b.join(",");
  const nd = (q) => N[q[1]][q[0]], cen = (c) => [(nd(c)[0] + nd([c[0] + 1, c[1] + 1])[0]) / 2, (nd(c)[1] + nd([c[0] + 1, c[1] + 1])[1]) / 2];
  const mid = (e, t) => [lerp(nd(e.a)[0], nd(e.b)[0], t), lerp(nd(e.a)[1], nd(e.b)[1], t)];
  const nrm = (e, toward) => { const a = nd(e.a), b = nd(e.b), L0 = dist(a, b), n0 = [-(b[1] - a[1]) / L0, (b[0] - a[0]) / L0], m = mid(e, 0.5), c = cen(toward);
    return (c[0] - m[0]) * n0[0] + (c[1] - m[1]) * n0[1] > 0 ? n0 : [-n0[0], -n0[1]]; };
  const errs = [], legit = [], dE = () => 2 + R() * 7, dL = () => 11 + R() * 5;
  // давхцал / завсар: ирмэгийн дунд оройн нэг нэгжийн хуулбарыг шилжүүлнэ
  const mk = (e, kind) => { const m = mid(e, 0.4 + R() * 0.2), own = R() < 0.5 ? "P" : "Q", oth = own === "P" ? "Q" : "P", d = dE(), n0 = nrm(e, kind === "ov" ? e[oth] : e[own]);
    ins.set(ek(e.a, e.b), [m]); errs.push({ t: kind, at: m, d, cell: e[own], m2: [m[0] + n0[0] * d, m[1] + n0[1] * d] }); };
  mk(eOv, "ov"); mk(eGap, "gap");
  { const m1 = mid(eJog, 0.5), L1 = dL(), n0 = nrm(eJog, eJog.Q), m2 = [m1[0] + n0[0] * L1, m1[1] + n0[1] * L1]; ins.set(ek(eJog.a, eJog.b), [m1, m2]); legit.push({ t: "jog", at: m1, d: L1, a: m1, b: m2 }); }
  const between = (a, b) => { const k = ek(a, b); if (ins.has(k)) return ins.get(k).map((p) => [p[0], p[1]]); const r = ins.get(ek(b, a)); return r ? r.slice().reverse().map((p) => [p[0], p[1]]) : []; };
  const par = []; let id = 1;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const cs = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], r = [];
    for (let q = 0; q < 4; q++) { const a = cs[q], b = cs[(q + 1) % 4]; r.push([nd(a)[0], nd(a)[1]]); for (const p of between(a, b)) r.push(p); }
    const reg = Math.round(parea(r));
    for (const e of errs) if (e.cell[0] === i && e.cell[1] === j) for (const p of r) if (dist(p, e.at) < 1e-9) { p[0] = e.m2[0]; p[1] = e.m2[1]; }
    par.push({ id: id++, r, reg, use: R.int(0, LU.length - 1), own: R.int(0, 2) });
  }
  // замууд: гол (j = 2), босоо V1 (дутуу), V2 (хэтэрсэн), V3 (огтлолцох), V4 (Т уулзвар), H2 (j = 3 зүүн хэсэг), C (тупик — хууль ёсны)
  const col = (i, j0, j1) => { const o = []; for (let j = j0; j0 < j1 ? j <= j1 : j >= j1; j += j0 < j1 ? 1 : -1) o.push(nd([i, j]).slice()); return o; };
  const main = []; for (let i = 0; i <= NX; i++) main.push(nd([i, 2]).slice());
  const v1 = col(1, 0, 2), v2 = col(3, 4, 2), v3 = col(5, 0, 4), v4 = col(2, 4, 2), h2 = []; for (let i = 3; i <= NX; i++) h2.push(nd([i, 3]).slice());
  const ext = (l, d) => { const a = l[l.length - 2], b = l[l.length - 1], L0 = dist(a, b), u = [(b[0] - a[0]) / L0, (b[1] - a[1]) / L0]; l[l.length - 1] = [b[0] + u[0] * d, b[1] + u[1] * d]; };
  const dU = dE(), dO = dE(); ext(v1, -dU); ext(v2, dO); errs.push({ t: "und", at: v1[v1.length - 1], d: dU }, { t: "ovs", at: v2[v2.length - 1], d: dO });
  const ca = nd([4, 2]), cb = nd([5, 2]), cs0 = [lerp(ca[0], cb[0], 0.45), lerp(ca[1], cb[1], 0.45)], ht = segPt(cs0, nd([4, 3]), nd([5, 3])), L3 = dL(), cu = dist(cs0, ht);
  const cEnd = [ht[0] + (cs0[0] - ht[0]) * L3 / cu, ht[1] + (cs0[1] - ht[1]) * L3 / cu], cMid = [lerp(cs0[0], cEnd[0], 0.5) + 18, lerp(cs0[1], cEnd[1], 0.5)];
  const cl = [cs0, cMid, cEnd]; legit.push({ t: "cul", at: cEnd, d: lineDist(cEnd, h2) });
  const roads = [{ n: "Төв зам", p: main }, { n: "Баруун гудамж", p: v1 }, { n: "Төв гудамж", p: v2 }, { n: "Зүүн гудамж", p: v3 }, { n: "Сургуулийн гудамж", p: v4 }, { n: "Хойд зам", p: h2 },
    { n: "Тупик (хашааны зам)", p: cl }];
  // худаг: давхардсан (0.6–2.5 м), хууль ёсны хос (11–16 м)
  const wells = []; let guard = 0;
  while (wells.length < 9 && guard++ < 400) { const p = [lerp(x0 + 60, x1 - 60, R()), lerp(y0 + 60, y1 - 60, R())]; if (wells.every((w) => dist(w.p, p) > 140) && roads.every((r) => lineDist(p,
    r.p) > 40)) wells.push({ n: "Х-" + (wells.length + 1), p }); }
  const wd = wells[R.int(0, wells.length - 1)], dd = 0.6 + R() * 1.9, aa = R() * TAU; wells.push({ n: wd.n + "*", p: [wd.p[0] + Math.cos(aa) * dd, wd.p[1] + Math.sin(aa) * dd], dup: true });
  errs.push({ t: "dup", at: wd.p, d: dd });
  let wl = wells.find((w) => w !== wd && !w.dup) || wells[0]; const L2 = dL(), a2 = R() * TAU; wells.push({ n: wl.n.replace("Х-", "Х-") + "б", p: [wl.p[0] + Math.cos(a2) * L2, wl.p[1] + Math.sin(a2) * L2] });
  wl.n += "а"; legit.push({ t: "well", at: wl.p, d: L2 });
  return { par, roads, wells, errs, legit, block: (x1 - x0) * (y1 - y0), bb: [x0, y0, x1, y1] };
}
const vClone = (V) => ({ ...V, par: V.par.map((p) => ({ ...p, r: p.r.map((q) => q.slice()) })), roads: V.roads.map((r) => ({ ...r, p: r.p.map((q) => q.slice()) })), wells: V.wells.map((w) => ({ ...w,
  p: w.p.slice() })) });
// топологийн шалгалт (тэвчлээс үл хамаарна, хайлтын радиус RS): GIS программын дүрмийн шалгалттай ижил зарчим
function vecCheck(V) {
  const E = [], near = (t, p) => E.some((e) => e.t === t && dist(e.at, p) < RS * 2), vs = [];
  V.par.forEach((p, pi) => p.r.forEach((q) => vs.push([q[0], q[1], pi])));
  for (let a = 0; a < vs.length; a++) for (let b = a + 1; b < vs.length; b++) {
    const A = vs[a], B = vs[b]; if (A[2] === B[2]) continue; const d = Math.hypot(A[0] - B[0], A[1] - B[1]); if (d < 1e-6 || d >= RS) continue;
    const t = inPoly(A, V.par[B[2]].r) || inPoly(B, V.par[A[2]].r) ? "ov" : "gap", at = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; if (!near(t, at)) E.push({ t, at, d });
  }
  const Ls = V.roads.map((r) => r.p);
  Ls.forEach((l, li) => { for (const end of [0, 1]) {
    const e = end ? l[l.length - 1] : l[0], e2 = end ? l[l.length - 2] : l[1]; let con = false, dmin = Infinity;
    Ls.forEach((m, mi) => { if (mi !== li) for (let s = 0; s < m.length - 1; s++) { const d = segD(e, m[s], m[s + 1]); if (d < 1e-6) con = true; if (d < dmin) dmin = d; } });
    if (con) continue; let ov = null;
    Ls.forEach((m, mi) => { if (mi !== li) for (let s = 0; s < m.length - 1; s++) { const Xp = segX(e2, e, m[s], m[s + 1]); if (Xp) { const d = dist(Xp, e);
      if (d > 1e-6 && d < RS && (!ov || d < ov.d)) ov = { d, Xp }; } } });
    if (ov) E.push({ t: "ovs", at: e.slice(), d: ov.d }); else if (dmin < RS) E.push({ t: "und", at: e.slice(), d: dmin });
  } });
  for (let a = 0; a < V.wells.length; a++) for (let b = a + 1; b < V.wells.length; b++) { const d = dist(V.wells[a].p, V.wells[b].p); if (d > 1e-6 && d < RS) E.push({ t: "dup", at: V.wells[a].p.slice(), d }); }
  return E;
}
// наалдуулах (snap / integrate) τ м: оройн кластер → дундаж, унжсан үзүүрийг сунгах/тайрах, цэгийн кластер; хууль ёсны ойр объектыг эвдвэл «хэт засвар»
function vecFix(V0, tau) {
  const V = vClone(V0), key = (p) => p[0].toFixed(4) + "," + p[1].toFixed(4), idx = new Map(), pts = [], over = [];
  V.par.forEach((p) => p.r.forEach((q) => { const k = key(q); if (!idx.has(k)) { idx.set(k, pts.length); pts.push(q.slice()); } }));
  const cl = new Int32Array(pts.length).fill(-1), cen = [];
  for (let a = 0; a < pts.length; a++) { if (cl[a] >= 0) continue; const mem = [a]; cl[a] = cen.length;
    for (let b = a + 1; b < pts.length; b++) if (cl[b] < 0 && dist(pts[a], pts[b]) <= tau) { cl[b] = cen.length; mem.push(b); }
    let sx = 0, sy = 0; for (const m of mem) { sx += pts[m][0]; sy += pts[m][1]; } cen.push([sx / mem.length, sy / mem.length]); }
  V.par.forEach((p) => { const r = []; for (const q of p.r) { const c = cen[cl[idx.get(key(q))]], l = r[r.length - 1]; if (!l || l[0] !== c[0] || l[1] !== c[1]) r.push([c[0], c[1]]); }
    while (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]) r.pop(); p.r = r; });
  for (const lg of V0.legit) if (lg.t === "jog" && cl[idx.get(key(lg.a))] === cl[idx.get(key(lg.b))]) over.push({ t: "Жижиг ирмэг (" + nf(lg.d, 1) + " м) устсан", at: lg.at });
  const L0 = V0.roads.map((r) => r.p);
  V0.roads.forEach((r, li) => { for (const end of [0, 1]) {
    const l = r.p, e = end ? l[l.length - 1] : l[0], e2 = end ? l[l.length - 2] : l[1]; let con = false, dmin = Infinity, best = null, ov = null;
    L0.forEach((m, mi) => { if (mi !== li) for (let s = 0; s < m.length - 1; s++) { const q = segPt(e, m[s], m[s + 1]), d = dist(e, q); if (d < 1e-6) con = true; if (d < dmin) { dmin = d; best = q; } } });
    if (con) continue;
    L0.forEach((m, mi) => { if (mi !== li) for (let s = 0; s < m.length - 1; s++) { const Xp = segX(e2, e, m[s], m[s + 1]); if (Xp) { const d = dist(Xp, e);
      if (d > 1e-6 && d <= tau && (!ov || d < ov.d)) ov = { d, Xp }; } } });
    const tgt = ov ? ov.Xp : dmin <= tau ? best : null; if (!tgt) continue; const lq = V.roads[li].p; lq[end ? lq.length - 1 : 0] = [tgt[0], tgt[1]];
    if (li === V0.roads.length - 1 && end === 1) over.push({ t: "Тупик зам буруу холбогдсон (" + nf(dmin, 1) + " м)", at: e.slice() });
  } });
  const W = V.wells, used = new Array(W.length).fill(false), out = [];
  for (let a = 0; a < W.length; a++) { if (used[a]) continue; const mem = [a]; used[a] = true; for (let b = a + 1; b < W.length; b++) if (!used[b] && dist(W[a].p, W[b].p) <= tau) { used[b] = true; mem.push(b); }
    const p = [mem.reduce((s, m) => s + W[m].p[0], 0) / mem.length, mem.reduce((s, m) => s + W[m].p[1], 0) / mem.length]; out.push({ ...W[a], p });
    if (mem.filter((m) => !W[m].dup).length >= 2) over.push({ t: "Хоёр өөр худаг нэгтгэгдсэн (" + nf(dist(W[mem[0]].p, W[mem[1]].p), 1) + " м)", at: p }); }
  V.wells = out; return { V, over };
}

M.vector = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), tau: -1, chk: 0, log: [], meas: [] };
  let V0 = null, V = null, E0 = [], E = [], over = [], T0 = null, stat = {}, mk = [];
  const brd = G.board(1024, 640, { ...BRD, title: "Кадастрын зураг — топологи" });
  const S = mkStack(X, K, G, { ...LAY, names: ["Полигон — газрын нэгж", "Шугам — зам", "Цэг — худаг"], short: ["Полигон", "Шугам", "Цэг"], cols: ["#16a34a", "#475569", "#2563eb"] });
  function build() {
    V0 = vecData(st.seed); E0 = vecCheck(V0);
    const g = dem(st.seed, "plain"); if (!T0) T0 = baseTerrain(G, g, 3); else T0.set(g, { rebase: true }); apply();
  }
  function apply() { // тэвчил хэрэглэсэн эсэхээс хамаарч одоогийн өгөгдөл
    if (st.tau > 0) { const f = vecFix(V0, st.tau); V = f.V; over = f.over; } else { V = V0; over = []; }
    E = vecCheck(V); calc(); draw();
  }
  function calc() {
    const sum = V.par.reduce((s, p) => s + parea(p.r), 0), len = V.roads.reduce((s, r) => s + perim(r.p, false), 0), k = clamp(Math.round(+P.pid), 1, V.par.length) - 1, p = V.par[k];
    stat = { sum, dS: sum - V0.block, len, k, a: parea(p.r), pr: perim(p.r), reg: p.reg, dA: parea(p.r) - p.reg, nv: p.r.length };
  }
  const cnt = (L0) => { const o = {}; for (const e of L0) o[e.t] = (o[e.t] || 0) + 1; return o; };
  const sel = () => { const L0 = st.chk ? E.length ? E : E0 : []; return L0.length ? L0[(clamp(Math.round(+P.err), 1, 8) - 1) % L0.length] : null; };
  function drawMap(c, F, o = {}) {
    const lw = o.lw || 1;
    if (o.poly !== false) for (const p of V.par) { const dA = (parea(p.r) - p.reg) / p.reg;
      fillR(c, F, p.r, P.view === "diff" ? cmapHex("div", clamp(-dA / 0.03, -1, 1)) : LU[p.use][1], "#475569", 1.1 * lw); }
    if (o.road !== false) for (const r of V.roads) { strokeL(c, F, r.p, "#334155", 4.2 * lw); strokeL(c, F, r.p, "#f8fafc", 1.8 * lw); }
    if (o.well !== false) for (const w of V.wells) dot(c, F.X(w.p[0]), F.Y(w.p[1]), 4.2 * lw, "#1d4ed8", "#ffffff", 1.4 * lw);
  }
  function marks(c, F, types, lw = 1) {
    if (!st.chk) return; const L0 = E;
    L0.forEach((e, q) => { if (types && !types.includes(e.t)) return; const x = F.X(e.at[0]), y = F.Y(e.at[1]); ringMk(c, x, y, 12 * lw, ETC[e.t], 3 * lw);
      tx(c, String(q + 1), x + 13 * lw, y - 12 * lw, { s: 13 * lw, w: 800, c: ETC[e.t], halo: "#ffffff" }); });
    if (!types) for (const o of over) { const x = F.X(o.at[0]), y = F.Y(o.at[1]); ringMk(c, x, y, 15 * lw, "#c026d3", 3 * lw); tx(c, "!", x, y, { s: 16 * lw, w: 900, c: "#c026d3", a: "center", halo: "#fff" }); }
  }
  function inset(c, x, y, w, h) {
    const e = sel(), y1 = box(c, x, y, w, h, e ? `Томруулсан №${E.indexOf(e) + 1}: ${ETN[e.t]}, ${nf(e.d, 1)} м` : "Томруулсан харагдац");
    if (!e) { wrapT(c, st.chk ? "Алдаа үлдээгүй — топологи цэвэр." : "«Топологи шалгах» дарж алдааг илрүүлнэ үү.", x + 12, y1 + 40, w - 24, 20); return; }
    const r = Math.max(14, e.d * 2.6), F = frame([e.at[0] - r * 1.25, e.at[1] - r, e.at[0] + r * 1.25, e.at[1] + r], x + 4, y1 - 8, w - 8, h - (y1 - y) + 4, 4);
    c.save(); c.beginPath(); c.rect(x + 2, y1 - 8, w - 4, h - (y1 - y) + 6); c.clip(); c.fillStyle = "#f8fafc"; c.fillRect(x, y1 - 8, w, h);
    for (const p of V.par) { fillR(c, F, p.r, LU[p.use][1] + "cc", null); }
    for (const p of V.par) { fillR(c, F, p.r, null, "#334155", 1.6); for (const q of p.r) dot(c, F.X(q[0]), F.Y(q[1]), 3.2, "#0f172a", null); }
    for (const rd of V.roads) { strokeL(c, F, rd.p, "#475569", 3); for (const q of rd.p) dot(c, F.X(q[0]), F.Y(q[1]), 2.6, "#334155", null); }
    for (const wl of V.wells) dot(c, F.X(wl.p[0]), F.Y(wl.p[1]), 6, "#1d4ed8");
    ringMk(c, F.X(e.at[0]), F.Y(e.at[1]), Math.max(10, e.d * F.s * 0.7), ETC[e.t], 2.5); sbar(c, F, x + 12, y + h - 18, "#0f172a", 0.3); c.restore();
  }
  function draw() {
    const c = brd.ctx, W = brd.cw, H = brd.ch; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H); title(c, W, "Кадастрын хэсэг — вектор өгөгдөл, топологи", "зохиомол өгөгдөл, м");
    const F = frame(EXT, 6, 40, 650, 594, 8); c.fillStyle = "#f8fafc"; c.fillRect(F.ox, F.oy, F.W, F.H); drawMap(c, F);
    const p = V.par[stat.k]; fillR(c, F, p.r, null, "#1d4ed8", 4); const ce = p.r.reduce((s, q) => [s[0] + q[0] / p.r.length, s[1] + q[1] / p.r.length], [0, 0]);
    tx(c, "Н-" + String(p.id).padStart(2, "0"), F.X(ce[0]), F.Y(ce[1]), { s: 14, w: 800, a: "center", c: "#1e3a8a", halo: "#ffffff" });
    marks(c, F); sbar(c, F, F.ox + 10, F.oy + F.H - 18); north(c, F.ox + F.W - 22, F.oy + 34);
    inset(c, 664, 40, 354, 286);
    let y = box(c, 664, 332, 354, 302, "Шалгалт ба хэмжилт"); const c0 = cnt(E0), c1 = cnt(E);
    const L1 = [st.chk ? [`Олдсон алдаа (анх): ${E0.length} — ${ETK.filter((t) => c0[t]).map((t) => ETN[t].toLowerCase() + " " + c0[t]).join(", ")}`, "#0f172a", 700] : ["Топологи шалгаагүй", "#64748b"],
      st.tau > 0 ? [`Засвар τ = ${nf(st.tau, 1)} м: үлдсэн ${E.length}, хэт засвар ${over.length}`, over.length ? "#c026d3" : E.length ? "#b45309" : "#15803d", 700] : ["Засвар хийгээгүй (τ = " + nf(+P.tol,
        1) + " м сонгосон)", "#64748b"],
      [`Σ талбай − блок = ${sgn(stat.dS, 1)} м²`, Math.abs(stat.dS) > 1 ? "#b91c1c" : "#15803d", 700], [`Замын нийт урт: ${nf(stat.len / 1000, 3)} км`], null,
      [`Н-${String(p.id).padStart(2, "0")} · ${LU[p.use][0]} · ${OWNR[p.own]}`, "#1e3a8a", 800], [`Талбай ${nf(ha(stat.a), 4)} га · бүртгэл ${nf(ha(stat.reg), 4)} га`],
      [`Зөрүү ${sgn(stat.dA, 1)} м² (${sgn(stat.dA / stat.reg * 100, 2)} %) · периметр ${nf(stat.pr, 1)} м`, Math.abs(stat.dA) > 1 ? "#b45309" : "#334155"]];
    y = lns(c, L1, 676, y + 2, 330, 21, 13.5);
    const lg = ETK.map((t) => [ETN[t], ETC[t]]); lg.forEach(([t, col], q) => { const xx = 676 + (q % 3) * 112, yy = 590 + Math.floor(q / 3) * 20; ringMk(c, xx + 6, yy, 5, col, 2); tx(c, t, xx + 16, yy,
      { s: 12, w: 700, max: 94 }); });
    brd.dirty();
    S.draw(0, (q, w, h) => { const Fp = frame(EXT, 0, 0, w, h, 6); drawMap(q, Fp, { road: false, well: false, lw: 0.6 }); marks(q, Fp, ["ov", "gap"], 0.7); });
    S.draw(1, (q, w, h) => { const Fp = frame(EXT, 0, 0, w, h, 6); drawMap(q, Fp, { poly: false, well: false, lw: 0.7 }); marks(q, Fp, ["und", "ovs"], 0.7); });
    S.draw(2, (q, w, h) => { const Fp = frame(EXT, 0, 0, w, h, 6); drawMap(q, Fp, { poly: false, road: false, lw: 0.9 }); marks(q, Fp, ["dup"], 0.7); });
    pins();
  }
  function pins() { // алдааны тэмдэг газрын гадарга дээр
    const L0 = st.chk ? E : [], g = T0.grid();
    while (mk.length < Math.max(L0.length, over.length + L0.length)) mk.push(T0.mark(0, 0, "#dc2626", 0.9));
    mk.forEach((m, q) => { const e = L0[q] || over[q - L0.length]; m.visible = !!e; if (!e) return; const [i, j] = toIJ(g, e.at[0], e.at[1]); T0.place(m, i, j);
      m.head.material = X.mat(L0[q] ? ETC[e.t] : "#c026d3", { e: L0[q] ? ETC[e.t] : "#c026d3", ei: 0.35 }); });
  }
  function score() {
    const taus = new Set(st.log.map((r) => r[0])), best = st.log.find((r) => r[2] === 0 && r[3] === 0), c1 = st.chk > 0 && E0.length >= 5, c2 = !!best, c3 = taus.size >= 3;
    const c4 = st.meas.length >= 3, c5 = st.log.some((r) => r[0] < 0) && st.log.some((r) => r[0] > 0), sc = (c1 ? 15 : 0) + (c2 ? 30 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    const mx = Math.max(...V0.errs.map((e) => e.d)), mn = Math.min(...V0.legit.map((e) => e.d));
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Топологийн шалгалтаар 5 төрлийн алдааг илрүүлсэн (15)<br>${ok(c2)} Нэг засвараар бүх алдааг засаж, хэт засваргүй үлдээсэн (30)` +
      (best ? ` — τ = ${nf(best[0], 1)} м` : "") + `<br>${ok(c3)} ${taus.size} өөр тэвчлээр туршиж бүртгэсэн (≥ 3, 15)<br>${ok(c4)} ${st.meas.length} газрын нэгжийн талбай, периметрийг хэмжсэн (≥ 3, 20)<br>` +
      `${ok(c5)} Засварын өмнө ба дараах Σ талбай, урт харьцуулж бүртгэсэн (20)<br>Энэ өгөгдөлд зөв тэвчлийн муж: ${nf(mx, 1)} ≤ τ < ${nf(mn, 1)} м (хамгийн том алдаа ба хамгийн ойр хууль ёсны объект). ` +
      "Тэвчлийг өгөгдлийн нарийвчлалаас (координатын алдаа) их, хамгийн жижиг бодит объектоос бага сонгоно.");
    X.step(5);
  }
  return {
    title: "Вектор өгөгдөл: топологийн алдаа илрүүлж засах, талбай ба урт",
    goal: "Цэг (худаг), шугам (зам), полигон (газрын нэгж) давхаргын <b>топологийн дүрмийг</b> шалгаж давхцал, завсар, дутуу ба хэтэрсэн шугам, давхардсан цэгийг илрүүлэх; " +
      "<b>тэвчил (snap tolerance)</b>-ийг сонгож засаад хэт их тэвчил бодит объектыг эвдэхийг харах; атрибутын хүснэгтийн бүртгэлийн талбайг тооцоолсон талбай, периметртэй харьцуулах.",
    kit: ["Зохиомол кадастр: 24 газрын нэгж, 7 зам, 11 худаг (1.92 × 1.2 км)", "Топологийн шалгалт (хайлтын радиус 10 м)", "Наалдуулах (snap) 0.5–20 м", "Томруулсан харагдац",
      "Давхаргын овоо (полигон, шугам, цэг)", "Атрибутын хүснэгт (бүртгэлийн талбай)"],
    theory: "<b>Вектор загвар:</b> цэг (x, y), шугам (оройн дараалал), полигон (битүү цагираг). <b>Топологи</b> — хөрш объектын хамаарал: хоёр нэгж хил дээрээ ижил оройг хуваалцана, " +
      "зам уулзвартаа холбогдоно. Дүрэм: полигон <i>давхцахгүй</i>, <i>завсаргүй</i>; шугам <i>унжсан үзүүргүй</i> (дутуу — уулзварт хүрээгүй, хэтэрсэн — давж гарсан); цэг давхардахгүй.<br>" +
      "<b>Талбай</b> (Гауссын томьёо): A = ½|Σ(x<sub>i</sub>y<sub>i+1</sub> − x<sub>i+1</sub>y<sub>i</sub>)|; периметр, урт = Σ√(Δx² + Δy²). Нэгжийн талбайн нийлбэр нь блокийн талбайтай тэнцүү байх ёстой: " +
      "Σ − блок = давхцал − завсар.<br><b>Тэвчил τ:</b> τ-аас ойр оройг нэг цэгт нэгтгэж, унжсан үзүүрийг сунгаж/тайрна. τ &lt; алдааны хэмжээ бол засагдахгүй; τ ≥ хамгийн жижиг бодит " +
      "объект (богино ирмэг, ойрхон хоёр худаг, тупик зам) бол <b>хэт засвар</b> — объект устаж, буруу холбогдоно. Тоон утга — сургалтын.",
    safety: "Компьютерийн ажил. Кадастрын өгөгдлийг засахаас өмнө хуулбарыг хадгалж, засварын тэмдэглэл хөтөлнө — газар өмчлөлийн хил хууль зүйн баримт тул автомат засвараар " +
      "бүртгэлийн талбайг бүү өөрчил; маргаантай хилийг хээрийн хэмжилтээр (GNSS, тахеометр) баталгаажуулна. Зам дээр хэмжилт хийхэд тусгах хантааз өмсөж, хөдөлгөөний эсрэг зогсоно.",
    steps: ["Зураг ба давхаргын овоог харж, газрын нэгжийн атрибутыг (талбай, периметр, бүртгэл) уншина.", "«Топологи шалгах» — алдааны жагсаалт, томруулсан харагдацаар алдаа бүрийг шалгана.",
      "Тэвчлийг сонгож «Засах (snap)» → үлдсэн алдаа ба хэт засварыг бүртгэнэ; «Буцаах»-аар эх өгөгдөлд буцна.", "Хамгийн бага 3 өөр тэвчлээр давтаж, зөв мужийг олно.",
      "3 ба түүнээс олон газрын нэгжийн талбай, периметрийг хэмжиж бүртгэнэ.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "tol", n: "Тэвчил (snap), τ", u: "м", min: 0.5, max: 20, step: 0.5, v: 2 },
      { k: "pid", n: "Газрын нэгж №", min: 1, max: 24, step: 1, v: 8 },
      { k: "err", n: "Томруулах алдаа №", min: 1, max: 8, step: 1, v: 1 },
      { k: "view", n: "Полигоны өнгө", opts: [["use", "Газар ашиглалт"], ["diff", "Бүртгэлийн талбайн зөрүү"]], v: "use" },
    ],
    actions: [{ k: "chk_t", n: "Топологи шалгах", icon: "search", pri: true }, { k: "fix", n: "Засах (snap)", icon: "zap" }, { k: "undo", n: "Буцаах", icon: "reset" },
      { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Тэвчил τ, м", y: "Тоо", type: "both", series: [{ n: "Үлдсэн алдаа", c: "#ea580c" }, { n: "Хэт засвар", c: "#c026d3" }] },
    cols: ["τ, м", "Олдсон", "Үлдсэн", "Хэт засвар", "Σ − блок, м²", "Замын урт, км", "Нэгж", "Талбай, га", "Периметр, м"],
    view: camView(K, 3),
    reset() { st.seed = seed0(); st.tau = -1; st.chk = 0; st.log = []; st.meas = []; X.clearRows(); X.result(null); X.plotClear(); build(); },
    onParam(k) {
      if (k === "pid") { calc(); draw(); const id = clamp(Math.round(+P.pid), 1, 24); if (!st.meas.includes(id)) { st.meas.push(id); if (st.meas.length > 24) st.meas.shift(); } X.step(0);
        if (st.meas.length >= 3) X.step(4); }
      else if (k === "err" || k === "view") draw();
      else if (k === "tol") draw();
    },
    onAction(k) {
      if (k === "chk_t") { st.chk++; draw(); X.note(E.length ? `Топологийн алдаа ${E.length}: ${ETK.filter((t) => cnt(E)[t]).map((t) => ETN[t].toLowerCase()).join(", ")}` : "Топологийн алдаа олдсонгүй"); X.step(1); }
      else if (k === "fix") { st.tau = +P.tol; if (!st.chk) st.chk = 1; apply(); X.note(`τ = ${nf(st.tau, 1)} м: үлдсэн алдаа ${E.length}, хэт засвар ${over.length}`, over.length > 0); X.step(2); }
      else if (k === "undo") { st.tau = -1; apply(); X.note("Эх өгөгдөлд буцаав"); }
      else if (k === "rec") { const tau = st.tau > 0 ? st.tau : -1, row = [tau, E0.length, E.length, over.length, +stat.dS.toFixed(2), +(stat.len / 1000).toFixed(4)];
        X.row([tau > 0 ? nf(tau, 1) : "засваргүй", E0.length, st.chk ? E.length : "—", over.length, sgn(stat.dS, 1), nf(stat.len / 1000, 3), "Н-" + String(V.par[stat.k].id).padStart(2, "0"), nf(ha(stat.a),
          4), nf(stat.pr, 1)]);
        st.log.push(row); if (st.log.length > 40) st.log.shift(); if (tau > 0) { X.plot(0, tau, E.length); X.plot(1, tau, over.length); }
        const id = V.par[stat.k].id; if (!st.meas.includes(id)) st.meas.push(id); if (new Set(st.log.filter((r) => r[0] > 0).map((r) => r[0])).size >= 3) X.step(3);
        X.note(`Бүртгэв: ${tau > 0 ? "τ = " + nf(tau, 1) + " м" : "засваргүй"} — үлдсэн ${E.length}, хэт засвар ${over.length}`); }
      else if (k === "new") { st.seed = seed0(); st.tau = -1; st.chk = 0; build(); X.note("Шинэ зохиомол өгөгдөл (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Олдсон алдаа (анх)", st.chk ? String(E0.length) : "—"], ["Үлдсэн алдаа", st.chk ? String(E.length) : "—"], ["Хэт засвар", String(over.length)],
      ["Хэрэглэсэн тэвчил", st.tau > 0 ? nf(st.tau, 1) : "—", "м"], ["Σ талбай − блок", sgn(stat.dS, 1), "м²"], ["Нэгжийн талбай", nf(ha(stat.a), 4), "га"],
      ["Периметр", nf(stat.pr, 1), "м"], ["Замын нийт урт", nf(stat.len / 1000, 3), "км"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, tau: st.tau, chk: st.chk, log: st.log, meas: st.meas }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.tau = s.tau > 0 ? num(s.tau, 0.5, 20, -1) : -1; st.chk = Math.round(num(s.chk, 0, 1e6, 0));
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 6).map((r) => [r[0] > 0 ? num(r[0], 0.5, 20, 1) : -1, Math.round(num(r[1], 0, 99, 0)), Math.round(num(r[2], 0, 99, 0)),
        Math.round(num(r[3], 0, 99, 0)), num(r[4], -1e7, 1e7, 0), num(r[5], 0, 100, 0)]);
      st.meas = arr(s.meas, 24).map((v) => Math.round(num(v, 1, 24, 1))).filter((v, i, a) => a.indexOf(v) === i);
      if (sd !== st.seed) { st.seed = sd; build(); } else apply();
    },
    dispose() { S.dispose(); DC.clear(); },
  };
};

/* ======================= raster — нүд, нягтрал, resample, алгебр, дахин ангилах ======================= */
const LCN = ["Ус (гол)", "Ой", "Бэлчээр", "Тариалан", "Суурин"], LCC = ["#2563eb", "#15803d", "#a3e635", "#facc15", "#dc2626"], LCR = LCC.map(h2r);
const RMN = { near: "Хамгийн ойрын хөрш", bil: "Билинеар", mean: "Дундаж (нэгтгэх)", maj: "Олонх (mode)" }, RMS = { near: "Ойрын", bil: "Билинеар", mean: "Дундаж", maj: "Олонх" };
const ALN = { none: "—", high: "DEM > босго", norm: "(DEM − min) / (max − min)", ndvi: "NDVI = (NIR − Red) / (NIR + Red)", suit: "(налуу < 8°) × (бүрхэвч ∈ {бэлчээр, тариалан})" };
// DEM (15 м) + газрын бүрхэвч (ангилал 0–4: голын нүд — урсгалын хуримтлалаар, 1 нүд өргөн) + Red/NIR ойлт (сургалтын утга)
function rasData(seed) {
  const g = dem(seed, "hill"), { w, h } = g, N = GK.noise(hash(seed, "lc")), R = rx(hash(seed, "lcR")), f = GK.fill(g), A = GK.acc(f, GK.d8(f)), s = gstats(g);
  const lc = grid(w, h, 0, g.cell), red = grid(w, h, 0, g.cell), nir = grid(w, h, 0, g.cell), tc = [0.3 + 0.4 * R(), 0.35 + 0.3 * R()];
  const RF = [[0.04, 0.03], [0.035, 0.32], [0.08, 0.27], [0.06, 0.42], [0.16, 0.2]];
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
    const zn = (g.a[k] - s.min) / ((s.max - s.min) || 1), n = N.fbm(i / 22, j / 22, { oct: 3 }), u = i / (w - 1), v = j / (h - 1), dt = Math.hypot((u - tc[0]) * 1.6, v - tc[1]);
    const c = A.a[k] >= 260 ? 0 : dt < 0.1 + 0.03 * n ? 4 : zn > 0.66 + 0.12 * n ? 1 : zn < 0.42 && n > -0.05 ? 3 : 2;
    lc.a[k] = c; const q = 1 + 0.08 * N.n2(i / 3.1, j / 3.1); red.a[k] = RF[c][0] * q; nir.a[k] = RF[c][1] * (2 - q);
  }
  return { dem: g, lc, red, nir, sl: slope(g) };
}
// resample: f — шинэ нүд / эх нүд (бүхэл); near — төвд хамгийн ойр, bil — төвд билинеар, mean — блокийн дундаж, maj — блокийн олонх (1 м-ээр бүхэлчилсэн)
function resample(g, f, m) {
  if (f <= 1) return { w: g.w, h: g.h, a: Float32Array.from(g.a), cell: g.cell };
  const w = Math.ceil(g.w / f), h = Math.ceil(g.h / f), o = grid(w, h, 0, g.cell * f), cnt = new Map();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const ia = i * f, ib = Math.min(g.w - 1, ia + f - 1), ja = j * f, jb = Math.min(g.h - 1, ja + f - 1), cx = (ia + ib) / 2, cy = (ja + jb) / 2; let v;
    if (m === "near") v = g.a[Math.round(cy) * g.w + Math.round(cx)];
    else if (m === "bil") v = GK.bil(g, cx, cy);
    else { let s = 0, n = 0; cnt.clear(); let best = 0, bv = 0;
      for (let y = ja; y <= jb; y++) for (let x = ia; x <= ib; x++) { const q = g.a[y * g.w + x]; s += q; n++; if (m === "maj") { const r = Math.round(q), c = (cnt.get(r) || 0) + 1; cnt.set(r, c);
        if (c > best) { best = c; bv = r; } } }
      v = m === "mean" ? s / n : bv; }
    o.a[j * w + i] = v;
  }
  return o;
}
const upAt = (r, f, i, j) => r.a[Math.min(r.h - 1, Math.floor(j / f)) * r.w + Math.min(r.w - 1, Math.floor(i / f))];
const isCls = (v) => Math.abs(v - Math.round(v)) < 1e-6 && v >= -1e-6 && v <= 4 + 1e-6;

M.raster = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [], probes: 0 };
  let D = null, T0 = null, cur = null, ds = null;
  const brd = G.board(1024, 640, { ...BRD, title: "Растер шинжилгээ" });
  const S = mkStack(X, K, G, { ...LAY, names: ["Эх растер, 15 м", "Resample", "Растерын алгебр", "Дахин ангилсан DEM"], cols: ["#0f766e", "#2563eb", "#16a34a", "#b45309"] });
  const lcCol = (z, i, j) => { const c = D.lc.a[j * D.lc.w + i]; return LCR[c] ? LCR[c].map((v) => v * 0.82 + 30) : [200, 200, 200]; };
  function build() {
    D = rasData(st.seed); ds = gstats(D.dem);
    if (!T0) T0 = G.terrain(D.dem, { size: LAY.w, hx: 1.6, at: [LAY.at[0], 0, LAY.at[2]], color: lcCol, lift: 0.22, tag: "Газрын гадарга ба бүрхэвч (зохиомол)" });
    else { T0.set(D.dem, { rebase: true }); T0.recolor(lcCol); }
    compute();
  }
  function compute() {
    const f = Math.round(+P.res / 15) || 1, m = P.meth, R = { dem: resample(D.dem, f, m), lc: resample(D.lc, f, m), red: resample(D.red, f, m), nir: resample(D.nir, f, m) };
    const W0 = D.dem.w, H0 = D.dem.h, N0 = W0 * H0, cA = R.dem.cell * R.dem.cell; let se = 0, mx = 0, mis = 0, riv0 = 0;
    for (let j = 0; j < H0; j++) for (let i = 0; i < W0; i++) { const k = j * W0 + i, e = upAt(R.dem, f, i, j) - D.dem.a[k]; se += e * e; mx = Math.max(mx, Math.abs(e));
      const c = upAt(R.lc, f, i, j); if (!isCls(c) || Math.round(c) !== D.lc.a[k]) mis++; if (D.lc.a[k] === 0) riv0++; }
    let inv = 0, riv = 0; for (const v of R.lc.a) { if (!isCls(v)) inv++; else if (Math.round(v) === 0) riv++; }
    const sl = slope(R.dem), alg = grid(R.dem.w, R.dem.h, 0, R.dem.cell); let as = { t: "—", v: NaN, u: "" };
    if (P.alg === "high") { let n = 0; for (let k = 0; k < alg.a.length; k++) { alg.a[k] = R.dem.a[k] > +P.thr ? 1 : 0; n += alg.a[k]; } as = { t: "Талбай (1)", v: n * cA / 1e6, u: "км²", pct: n / alg.a.length * 100 }; }
    else if (P.alg === "norm") { const s = gstats(R.dem); for (let k = 0; k < alg.a.length; k++) alg.a[k] = (R.dem.a[k] - s.min) / ((s.max - s.min) || 1); as = { t: "Дундаж", v: gstats(alg).mean, u: "" }; }
    else if (P.alg === "ndvi") { let n = 0; for (let k = 0; k < alg.a.length; k++) { const a = R.nir.a[k], b = R.red.a[k]; alg.a[k] = a + b > 0 ? (a - b) / (a + b) : 0; if (alg.a[k] > 0.5) n++; }
      as = { t: "Дундаж NDVI", v: gstats(alg).mean, u: "", pct: n / alg.a.length * 100 }; }
    else if (P.alg === "suit") { let n = 0; for (let k = 0; k < alg.a.length; k++) { const c = R.lc.a[k]; alg.a[k] = sl.a[k] < 8 && (c === 2 || c === 3) ? 1 : 0; n += alg.a[k]; }
      as = { t: "Тохиромжтой талбай", v: n * cA / 1e6, u: "км²", pct: n / alg.a.length * 100 }; }
    const br = classify(R.dem.a, clamp(Math.round(+P.ncls), 3, 7), P.cm), rc = grid(R.dem.w, R.dem.h, 0, R.dem.cell), ca = new Array(br.length - 1).fill(0);
    for (let k = 0; k < rc.a.length; k++) { const q = Math.max(0, classOf(R.dem.a[k], br)); rc.a[k] = q; ca[q] += cA; }
    cur = { f, R, rmse: Math.sqrt(se / N0), mx, mis: mis / N0 * 100, inv, riv: riv * cA, riv0: riv0 * 225, sl, alg, as, br, rc, ca, n: R.dem.w * R.dem.h };
    draw();
  }
  const demFn = (v) => { const t = (v - ds.min) / ((ds.max - ds.min) || 1), q = Math.round(clamp(t, 0, 1) * 220) * 3; return [LEL[q], LEL[q + 1], LEL[q + 2]]; };
  const lcFn = (v) => (isCls(v) ? LCR[Math.round(v)] : [217, 70, 239]);
  const rasFn = (src) => (src === "lc" ? lcFn : demFn);
  function algFn() { if (P.alg === "norm") return (v) => cmap("viridis", v); if (P.alg === "ndvi") return (v) => cmap("ndvi", clamp(v, -1, 1));
    if (P.alg === "none") return () => [226, 232, 240]; return (v) => (v > 0.5 ? [22, 163, 74] : [229, 231, 235]); }
  const rclFn = () => (v) => h2r(cmapHex("elev", (v + 0.5) / (cur.br.length - 1) * 0.85));
  function errG() { const g0 = P.src === "lc" ? D.lc : D.dem, o = grid(g0.w, g0.h, 0, 15), r = cur.R[P.src];
    for (let j = 0; j < g0.h; j++) for (let i = 0; i < g0.w; i++) { const k = j * g0.w + i, v = upAt(r, cur.f, i, j);
      o.a[k] = P.src === "lc" ? (!isCls(v) ? 2 : Math.round(v) !== g0.a[k] ? 1 : 0) : v - g0.a[k]; } return o; }
  const errFn = () => (P.src === "lc" ? (v) => (v === 2 ? [217, 70, 239] : v === 1 ? [220, 38, 38] : [226, 232, 240]) : (v) => cmap("div", clamp(-v / 25, -1, 1)));
  function paint(c, g, fn, F, grid0) { // нүд бүрийг тэгш өнцөгтөөр (пикселжилт тод харагдана)
    const cv = rasterize(g, fn, { slot: "gisa" }), cw = g.cell * g.w * F.s, chh = g.cell * g.h * F.s; c.save(); c.beginPath(); c.rect(F.ox, F.oy, F.W, F.H); c.clip();
    c.imageSmoothingEnabled = false; c.drawImage(cv, F.ox, F.oy, cw, chh);
    if (grid0 && g.cell >= 60) { c.strokeStyle = "rgba(15,23,42,.28)"; c.lineWidth = 1; c.beginPath(); for (let i = 0; i <= g.w; i++) { const x = F.ox + i * g.cell * F.s; c.moveTo(x, F.oy); c.lineTo(x, F.oy + chh); }
      for (let j = 0; j <= g.h; j++) { const y = F.oy + j * g.cell * F.s; c.moveTo(F.ox, y); c.lineTo(F.ox + cw, y); } c.stroke(); }
    c.restore();
  }
  const pc = () => { const r = cur.R.dem; return [Math.round(clamp(+P.px, 0, 100) / 100 * (r.w - 1)), Math.round(clamp(+P.py, 0, 100) / 100 * (r.h - 1))]; };
  function draw() {
    const c = brd.ctx, W = brd.cw, H = brd.ch, src = P.src, r = cur.R[src], [pi, pj] = pc(), g15 = src === "lc" ? D.lc : D.dem;
    c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H); title(c, W, `Растер: ${src === "lc" ? "газрын бүрхэвч (ангилал)" : "өндөршил DEM (тасралтгүй)"} · ${P.res} м · ${RMS[P.meth]}`, "зохиомол өгөгдөл");
    const F = frame([0, 0, D.dem.w * 15, D.dem.h * 15], 6, 40, 640, 560, 6), dv = P.disp;
    if (dv === "err") paint(c, errG(), errFn(), F, false); else if (dv === "alg") paint(c, cur.alg, algFn(), F, true); else if (dv === "rcl") paint(c, cur.rc, rclFn(), F, true);
    else paint(c, r, rasFn(src), F, true);
    const cs = r.cell * F.s; c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.strokeRect(F.ox + pi * cs - 1.5, F.oy + pj * cs - 1.5, cs + 3, cs + 3); c.strokeStyle = "#fde047"; c.lineWidth = 1.5;
    c.strokeRect(F.ox + pi * cs - 1.5, F.oy + pj * cs - 1.5, cs + 3, cs + 3); sbar(c, F, F.ox + 10, F.oy + F.H - 18); north(c, F.ox + F.W - 22, F.oy + 34);
    // доод тайлбар
    const lgY = 612; if (dv === "src" && src === "lc") LCN.forEach((t, q) => { c.fillStyle = LCC[q]; c.fillRect(12 + q * 118, lgY - 7, 16, 14); tx(c, t, 32 + q * 118, lgY, { s: 13, w: 700, max: 92 }); });
    else if (dv === "err") { if (src === "lc") [["зөв", "#e2e8f0"], ["өөр анги", "#dc2626"], ["буруу (бутархай) анги", "#d946ef"]].forEach(([t, col], q) => { c.fillStyle = col; c.fillRect(12 + q * 150, lgY - 7, 16, 14);
      tx(c, t, 32 + q * 150, lgY, { s: 13, w: 700, max: 125 }); }); else legendBar(c, (v) => cmap("div", clamp(-v / 25, -1, 1)), -25, 25, 12, lgY - 8, 420, 12, "Зөрүү, м", { s: 12 }); }
    else if (dv === "src" || dv === "rcl") legendBar(c, demFn, ds.min, ds.max, 12, lgY - 8, 420, 12, "Өндөр, м", { s: 12 });
    else if (P.alg === "ndvi") legendBar(c, (v) => cmap("ndvi", v), -0.2, 0.8, 12, lgY - 8, 420, 12, "NDVI", { s: 12 });
    else if (P.alg === "norm") legendBar(c, (v) => cmap("viridis", v), 0, 1, 12, lgY - 8, 420, 12, "Хэвийнжүүлсэн", { s: 12 });
    else if (P.alg !== "none") [["1 (үнэн)", "#16a34a"], ["0 (худал)", "#e5e7eb"]].forEach(([t, col], q) => { c.fillStyle = col; c.fillRect(12 + q * 120, lgY - 7, 16, 14); tx(c, t, 32 + q * 120, lgY,
      { s: 13, w: 700 }); });
    // баруун самбар: нүдний утга (3 × 3), алдаа, алгебр
    let y = box(c, 654, 40, 364, 178, `Нүдний утга (3 × 3) · мөр ${pj + 1}, багана ${pi + 1}`);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const i = pi + a, j = pj + b, x0 = 690 + (a + 1) * 98, y0 = y + (b + 1) * 42, inn = i >= 0 && j >= 0 && i < r.w && j < r.h,
      v = inn ? r.a[j * r.w + i] : NaN;
      c.fillStyle = !inn ? "#f1f5f9" : a === 0 && b === 0 ? "#fef9c3" : "#f8fafc"; c.fillRect(x0, y0, 94, 38); c.strokeStyle = "#94a3b8"; c.strokeRect(x0 + 0.5, y0 + 0.5, 93, 37);
      tx(c, !inn ? "—" : src === "lc" ? (isCls(v) ? String(Math.round(v)) : nf(v, 2) + " ?") : nf(v, 1), x0 + 47, y0 + 19, { s: 15, w: 800, a: "center", m: true,
        c: src === "lc" && inn && !isCls(v) ? "#a21caf" : "#0f172a" }); }
    y = box(c, 654, 226, 364, 408, "Нягтрал ба алдаа");
    const L1 = [[`Нүд ${P.res} м · ${r.w} × ${r.h} = ${nfi(r.w * r.h)} нүд (эх 15 м: ${nfi(D.dem.w * D.dem.h)})`, "#0f172a", 700],
      [`DEM RMSE = ${nf(cur.rmse, 2)} м · хамгийн их зөрүү ${nf(cur.mx, 1)} м`, cur.rmse > 5 ? "#b45309" : "#334155"],
      [`Бүрхэвч: зөрсөн нүд ${nf(cur.mis, 1)} % · буруу анги ${nfi(cur.inv)}`, cur.inv ? "#a21caf" : "#334155", cur.inv ? 800 : 600],
      [`Гол (1 нүд өргөн): ${nf(ha(cur.riv), 1)} га (эх ${nf(ha(cur.riv0), 1)} га)`, cur.riv < cur.riv0 * 0.6 ? "#b91c1c" : "#334155"], null,
      ["Алгебр: " + ALN[P.alg], "#0f172a", 800], [cur.as.t === "—" ? "Илэрхийлэл сонгоогүй" : `${cur.as.t}: ${nf(cur.as.v, cur.as.u ? 3 : 3)} ${cur.as.u}` + (cur.as.pct != null ? ` (${nf(cur.as.pct, 1)} %)` : "")],
      null, [`Дахин ангилсан: ${cur.br.length - 1} анги, ${{ eq: "тэнцүү интервал", quant: "квантиль", jenks: "Женкс" }[P.cm]}`, "#0f172a", 800]];
    y = lns(c, L1, 666, y + 2, 340, 22, 13.5);
    const sh = cur.br.slice(0, -1).map((b, q) => `${nf(b, 0)}–${nf(cur.br[q + 1], 0)} м: ${nf(cur.ca[q] / 1e6, 2)} км²`); for (let q = 0; q < sh.length; q += 2) { tx(c,
      sh[q] + (sh[q + 1] ? "   " + sh[q + 1] : ""), 666, y, { s: 12.5, w: 600, max: 340 }); y += 19; }
    brd.dirty();
    const plate = (i, g, fn, gl) => S.draw(i, (q, w, h) => { const Fp = frame([0, 0, D.dem.w * 15, D.dem.h * 15], 0, 0, w, h, 4); paint(q, g, fn, Fp, gl); });
    plate(0, g15, rasFn(src), false); plate(1, r, rasFn(src), true); plate(2, cur.alg, algFn(), true); plate(3, cur.rc, rclFn(), true);
    S.name(0, `Эх растер, 15 м (${src === "lc" ? "бүрхэвч" : "DEM"})`); S.name(1, `Resample: ${P.res} м, ${RMS[P.meth]}`); S.name(2, P.alg === "none" ? "Алгебр (сонгоогүй)" : "Алгебр: " + ALN[P.alg].split(" =")[0]);
  }
  function score() {
    const L0 = st.log, dr = new Set(L0.filter((r) => r[0] === "dem").map((r) => r[1])), lcB = L0.some((r) => r[0] === "lc" && r[4] > 0), lcN = L0.some((r) => r[0] === "lc" && r[1] > 15 && r[4] === 0);
    const rv = new Set(L0.map((r) => r[1])), al = new Set(L0.filter((r) => r[6] !== "none").map((r) => r[6])), rc = new Set(L0.map((r) => r[8]));
    const c1 = dr.size >= 3, c2 = lcB && lcN, c3 = rv.size >= 2, c4 = al.size >= 2, c5 = rc.size >= 2, c6 = st.probes >= 2;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0), d = L0.filter((r) => r[0] === "dem").sort((a, b) => a[1] - b[1]);
    const t1 = d.length >= 2 ? ` — ${d.map((r) => `${r[1]} м: ${nf(r[3], 2)} м`).join(", ")}` : "";
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} DEM-ийг ${dr.size} нүдний хэмжээгээр resample хийж RMSE бүртгэсэн (≥ 3, 20)${t1}<br>` +
      `${ok(c2)} Ангиллын растерт билинеар/дундаж буруу (бутархай) анги үүсгэж, ойрын/олонх үүсгэхгүйг харьцуулсан (20)<br>${ok(c3)} Нарийн объект (гол)-ын талбайг ≥ 2 нягтралд бүртгэсэн (15)<br>` +
      `${ok(c4)} ${al.size} төрлийн растерын алгебр тооцсон (≥ 2, 20)<br>${ok(c5)} Дахин ангилалтыг ${rc.size} хувилбараар бүртгэсэн (≥ 2, 15)<br>${ok(c6)} Нүдний утгыг ${st.probes} удаа уншсан (≥ 2, 10)<br>` +
      "Лавлах: нүд 2 дахин томроход нүдний тоо 4 дахин цөөрнө; тасралтгүй өгөгдөлд билинеар (эсвэл куб), ангиллын өгөгдөлд зөвхөн хамгийн ойрын хөрш эсвэл олонхын аргыг хэрэглэнэ.");
    X.step(5);
  }
  return {
    title: "Растер өгөгдөл: нягтрал, resample, растерын алгебр, дахин ангилах",
    goal: "Растерын <b>нүдний хэмжээ</b> (15–240 м) ба <b>дахин түүвэрлэх арга</b> (хамгийн ойрын хөрш, билинеар, дундаж, олонх)-аас үр дүн хэрхэн хамаарахыг хэмжих: DEM-ийн RMSE, " +
      "ангиллын растерт буруу анги үүсэх, нарийн объект (гол) алдагдах; <b>растерын алгебр</b> (босго, хэвийнжүүлэх, NDVI, тохиромжтой байдлын үржвэр) ба <b>дахин ангилах</b>-ыг хийж талбайг тооцох.",
    kit: ["Зохиомол DEM 129 × 81 нүд (15 м)", "Газрын бүрхэвчийн растер (5 анги)", "Red, NIR сувгийн ойлт (сургалтын утга)", "Resample: 4 арга", "Растерын алгебр: 4 илэрхийлэл",
      "Дахин ангилах: тэнцүү, квантиль, Женкс", "Давхаргын овоо (эх, resample, алгебр, анги)"],
    theory: "<b>Растер</b> — тэгш нүдний тор; нүд бүр нэг утгатай (тасралтгүй: өндөр, NDVI; ангиллын: бүрхэвчийн код). Нягтрал = нүдний хэмжээ; нүд k дахин томроход нүдний тоо k² дахин цөөрнө.<br>" +
      "<b>Resample:</b> хамгийн ойрын хөрш — утгыг өөрчлөхгүй (ангиллын өгөгдөлд заавал); билинеар — 4 хөршийн жигнэсэн дундаж (тасралтгүй өгөгдөлд гөлгөр, ангиллын кодыг бутархай болгож <i>буруу анги</i> үүсгэнэ); " +
      "дундаж/олонх — блок нэгтгэх. Нүднээс нарийн объект (1 нүд өргөн гол) бүдүүн нүдэнд алдагдана.<br>" +
      "<b>RMSE</b> = √(Σ(z<sub>resample</sub> − z<sub>эх</sub>)²/N). <b>Растерын алгебр:</b> нүд бүрд ижил томьёо: DEM &gt; 1300 → 1/0; NDVI = (NIR − Red)/(NIR + Red); " +
      "логик үржвэр (A AND B) = A × B. <b>Дахин ангилах:</b> тэнцүү интервал, квантиль (анги бүрд ижил тооны нүд), Женкс (ангийн доторх дисперсийг багасгана).",
    safety: "Компьютерийн ажил. Растерыг resample хийхдээ эх файлыг хадгалж, шинэ нүдний хэмжээ ба аргыг метаөгөгдөлд бичнэ; ангиллын растерт билинеар хэрэглэвэл талбайн тооцоо, " +
      "газрын зургийн тайлбар буруу болно. Өөр нягтралтай растеруудыг алгебрт оруулахаас өмнө нэг тор (нүдний хэмжээ, эх цэг) руу шилжүүлнэ.",
    steps: ["Эх DEM ба бүрхэвчийн растерыг харж, нүдний утгыг (3 × 3) уншина.", "DEM-ийг 30, 60, 120, 240 м руу resample хийж, RMSE ба голын талбайг «Хэмжилт бүртгэх».",
      "Бүрхэвчийн растерт билинеар ба хамгийн ойрын хөрш аргыг харьцуулж буруу ангийг бүртгэнэ.", "Растерын алгебрын 2 ба түүнээс олон илэрхийлэл тооцож бүртгэнэ.",
      "DEM-ийг өөр ангийн тоо, аргаар дахин ангилж талбайг харьцуулна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "src", n: "Растер", opts: [["dem", "Өндөршил DEM (тасралтгүй)"], ["lc", "Газрын бүрхэвч (ангилал)"]], v: "dem" },
      { k: "res", n: "Нүдний хэмжээ", opts: [[15, "15 м (эх)"], [30, "30 м"], [60, "60 м"], [120, "120 м"], [240, "240 м"]], v: 60 },
      { k: "meth", n: "Resample арга", opts: Object.entries(RMN), v: "near" },
      { k: "disp", n: "Самбарт харуулах", opts: [["src", "Resample-ийн үр дүн"], ["err", "Алдааны зураг (− эх)"], ["alg", "Алгебрын үр дүн"], ["rcl", "Дахин ангилсан DEM"]], v: "src" },
      { k: "alg", n: "Растерын алгебр", opts: Object.entries(ALN).map(([k, v]) => [k, k === "none" ? "Илэрхийлэлгүй" : v]), v: "high" },
      { k: "thr", n: "Өндрийн босго (DEM > …)", u: "м", min: 1180, max: 1380, step: 5, v: 1280 },
      { k: "ncls", n: "Дахин ангилах: ангийн тоо", min: 3, max: 7, step: 1, v: 5 },
      { k: "cm", n: "Ангиллын арга", opts: [["eq", "Тэнцүү интервал"], ["quant", "Квантиль"], ["jenks", "Женкс (байгалийн зааг)"]], v: "eq" },
      { k: "px", n: "Нүд: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 40 },
      { k: "py", n: "Нүд: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 45 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Нүдний хэмжээ, м", y: "Алдаа", type: "both", series: [{ n: "DEM RMSE, м", c: "#2563eb" }, { n: "Бүрхэвч: зөрсөн нүд, %", c: "#dc2626" }] },
    cols: ["Растер", "Нүд, м", "Арга", "RMSE, м / зөрсөн, %", "Буруу анги", "Гол, га", "Алгебр", "Үр дүн", "Анги"],
    view: camView(K, 4),
    reset() { st.seed = seed0(); st.log = []; st.probes = 0; X.clearRows(); X.result(null); X.plotClear(); build(); },
    onParam(k) {
      if (k === "px" || k === "py") { st.probes++; draw(); X.step(0); }
      else if (k === "disp") draw();
      else { compute(); X.step(k === "res" || k === "meth" ? 1 : k === "alg" || k === "thr" ? 3 : k === "ncls" || k === "cm" ? 4 : 0); if (k === "meth" && P.src === "lc") X.step(2); }
    },
    onAction(k) {
      if (k === "rec") { const src = P.src, e = src === "lc" ? cur.mis : cur.rmse, rcK = clamp(Math.round(+P.ncls), 3, 7) + P.cm;
        X.row([src === "lc" ? "Бүрхэвч" : "DEM", +P.res, RMS[P.meth], nf(e, 2) + (src === "lc" ? " %" : " м"), cur.inv, nf(ha(cur.riv), 1), P.alg === "none" ? "—" : ALN[P.alg].split(" =")[0],
          P.alg === "none" ? "—" : `${nf(cur.as.v, 3)} ${cur.as.u}`.trim(), `${cur.br.length - 1} · ${{ eq: "тэнцүү", quant: "квантиль", jenks: "Женкс" }[P.cm]}`]);
        st.log.push([src, +P.res, P.meth, +e.toFixed(3), cur.inv, +ha(cur.riv).toFixed(2), P.alg, Number.isFinite(cur.as.v) ? +cur.as.v.toFixed(4) : 0, rcK]); if (st.log.length > 50) st.log.shift();
        X.plot(src === "lc" ? 1 : 0, +P.res, +e.toFixed(3)); X.note(`Бүртгэв: ${src === "lc" ? "бүрхэвч" : "DEM"}, ${P.res} м, ${RMS[P.meth]}`); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => { const [pi, pj] = cur ? pc() : [0, 0], r = cur?.R[P.src], v = r ? r.a[pj * r.w + pi] : NaN;
      return [["Нүдний тоо", nfi(r ? r.w * r.h : NaN)], ["DEM RMSE", nf(cur?.rmse, 2), "м"], ["Бүрхэвч: зөрсөн нүд", nf(cur?.mis, 1), "%"], ["Буруу анги", nfi(cur?.inv)],
        ["Голын талбай", nf(ha(cur?.riv), 1), "га"], ["Нүдний утга", P.src === "lc" ? (isCls(v) ? LCN[Math.round(v)] : nf(v, 2) + " (буруу)") : nf(v, 1), P.src === "lc" ? "" : "м"],
        ["Алгебрын үр дүн", cur?.as.t === "—" ? "—" : nf(cur?.as.v, 3), cur?.as.u || ""]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, probes: st.probes }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.probes = Math.round(num(s.probes, 0, 1e6, 0));
      st.log = arr(s.log, 50).filter((r) => Array.isArray(r) && r.length >= 9).map((r) => [oneOf(r[0], ["dem", "lc"], "dem"), oneOf(r[1], [15, 30, 60, 120, 240], 15), oneOf(r[2], Object.keys(RMN), "near"),
        num(r[3], 0, 1e4, 0), Math.round(num(r[4], 0, 1e6, 0)), num(r[5], 0, 1e5, 0), oneOf(r[6], Object.keys(ALN), "none"), num(r[7], -1e6, 1e6, 0),
          typeof r[8] === "string" && /^[3-7](eq|quant|jenks)$/.test(r[8]) ? r[8] : ""]);
      if (sd !== st.seed) { st.seed = sd; build(); } else draw();
    },
    dispose() { S.dispose(); DC.clear(); },
  };
};

/* ======================= db — гео өгөгдлийн сан: атрибутын ба орон зайн асуулга, JOIN, индекс ======================= */
const DNM = ["Наран", "Хүрэл", "Сарнай", "Эрдэнэ", "Мөнх", "Цагаан"]; // зохиомол дүүргийн нэр
const BTY = [["Орон сууц", "#94a3b8"], ["Оффис", "#60a5fa"], ["Худалдаа", "#f472b6"], ["Үйлдвэр", "#a8a29e"], ["Эмнэлэг", "#34d399"]];
const SPN = { none: "Орон зайн нөхцөлгүй", in: "Дүүрэг дотор (ST_Within)", riv: "Голоос ≤ D м (ST_DWithin)", sch: "Сургуулиас ≤ D м (ST_DWithin)", road: "Төв замаас ≤ D м (ST_DWithin)" };
function dbData(seed) {
  const R = rx(hash(seed, "db")), N = [];
  for (let j = 0; j <= 2; j++) { N.push([]); for (let i = 0; i <= 3; i++) { const b = i === 0 || i === 3 || j === 0 || j === 2; N[j].push([i * 640 + (b ? 0 : (R() - 0.5) * 170),
    j * 600 + (b ? 0 : (R() - 0.5) * 130)]); } }
  const names = DNM, dis = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const r = [N[j][i], N[j][i + 1], N[j + 1][i + 1], N[j + 1][i]].map((p) => p.slice()), a = parea(r), pop = Math.round((2500 + R() * 7000) / 10) * 10;
    dis.push({ id: dis.length + 1, name: names[dis.length], r, a, pop, hh: Math.round(pop / (3.2 + 0.6 * R())), dens: pop / (a / 1e6) }); }
  const yc = 300 + R() * 600, A0 = 90 + R() * 90, ph = R() * TAU, river = []; for (let x = 0; x <= 1920; x += 40) river.push([x, clamp(yc + A0 * Math.sin(x / 330 + ph) + 40 * Math.sin(x / 120 + ph * 2), 60, 1140)]);
  const main = N[1].map((p) => p.slice()), roads = [main, [N[0][1], N[1][1], N[2][1]].map((p) => p.slice()), [N[0][2], N[1][2], N[2][2]].map((p) => p.slice())];
  const sch = []; let g = 0; while (sch.length < 9 && g++ < 600) { const p = [80 + R() * 1760, 80 + R() * 1040]; if (sch.every((s) => dist(s.p, p) > 260) && lineDist(p, river) > 50)
    sch.push({ id: sch.length + 1, n: sch.length + 1 + "-р сургууль", p, st: Math.round((600 + R() * 1800) / 10) * 10 }); }
  const bld = []; g = 0;
  while (bld.length < 140 && g++ < 6000) { const p = [40 + R() * 1840, 40 + R() * 1120];
    if (lineDist(p, river) < 28 || roads.some((r) => lineDist(p, r) < 16) || bld.some((b) => dist(b.p, p) < 42) || sch.some((s) => dist(s.p, p) < 40)) continue;
    const ty = R.wpick([0.45, 0.15, 0.2, 0.1, 0.1]), fl = ty === 0 ? R.pick([2, 4, 5, 5, 9, 9, 12, 12, 16]) : ty === 1 ? R.int(3, 20) : ty === 2 ? R.int(1, 5) : ty === 3 ? R.int(1, 3) : R.int(2, 8);
    const d = dis.findIndex((q) => inPoly(p, q.r)); if (d < 0) continue;
    bld.push({ id: bld.length + 1, p, ty, fl, yr: R.int(1960, 2024), d, s: 16 + R() * 16 }); }
  return { dis, river, roads, sch, bld, R };
}
// асуулга: атрибутын нөхцөл эхэлж (predicate pushdown), дараа нь орон зайн; индексгүй — бүх объекттой, индекстэй — 100 м торын нүдээр шүүсэн нэр дэвшигч
function dbRun(Db, q) {
  const att = (b) => (q.ty < 0 || b.ty === q.ty) && (q.fl <= 0 || b.fl >= q.fl) && (q.yr >= 2025 || b.yr < q.yr) && (q.jn !== "dens" || Db.dis[b.d].dens >= q.jv);
  const B0 = Db.bld.filter(att), out = []; let c0 = 0, c1 = 0;
  if (q.sp === "none") return { ids: B0.map((b) => b.id), c0: 0, c1: 0, n0: B0.length };
  if (q.sp === "in") { const D = Db.dis[q.dn], bb = [Math.min(...D.r.map((p) => p[0])), Math.min(...D.r.map((p) => p[1])), Math.max(...D.r.map((p) => p[0])), Math.max(...D.r.map((p) => p[1]))];
    for (const b of B0) { c0 += D.r.length; c1 += 1; const inB = b.p[0] >= bb[0] && b.p[0] <= bb[2] && b.p[1] >= bb[1] && b.p[1] <= bb[3]; if (inB) c1 += D.r.length; if (inB && inPoly(b.p, D.r)) out.push(b.id); }
    return { ids: out, c0, c1, n0: B0.length }; }
  const segs = []; if (q.sp === "sch") for (const s of Db.sch) segs.push([s.p, s.p]); else { const l = q.sp === "riv" ? Db.river : Db.roads[0]; for (let s = 0; s < l.length - 1; s++) segs.push([l[s], l[s + 1]]); }
  const CS = 100, gi = new Map(), key = (i, j) => i * 1000 + j;
  segs.forEach((s, k) => { const i0 = Math.floor((Math.min(s[0][0], s[1][0]) - q.dd) / CS), i1 = Math.floor((Math.max(s[0][0], s[1][0]) + q.dd) / CS), j0 = Math.floor((Math.min(s[0][1], s[1][1]) - q.dd) / CS),
    j1 = Math.floor((Math.max(s[0][1], s[1][1]) + q.dd) / CS); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const kk = key(i, j); if (!gi.has(kk)) gi.set(kk, []); gi.get(kk).push(k); } });
  for (const b of B0) { c0 += segs.length; const L0 = gi.get(key(Math.floor(b.p[0] / CS), Math.floor(b.p[1] / CS))) || []; c1 += 1 + L0.length;
    if (segs.some((s) => segD(b.p, s[0], s[1]) <= q.dd)) out.push(b.id); }
  return { ids: out, c0, c1, n0: B0.length };
}
function dbTasks(Db) {
  const R = rx(hash(Db.R.int(1, 1e9), "task")), T0 = [], same = (a, b) => a.length === b.length && a.every((v, k) => v === b[k]);
  for (let g = 0; g < 60 && T0.length < 1; g++) { const dn = R.int(0, 5), fl = R.pick([5, 6, 8, 9, 10]), q = { ty: 0, fl, yr: 2025, sp: "in", dn, dd: 100, jn: "none", jv: 0 }, r = dbRun(Db, q).ids;
    if (r.length >= 2) T0.push({ q, ids: r, t: `«${Db.dis[dn].name}» дүүрэгт байрлах ${fl} ба түүнээс олон давхар орон сууцны барилгыг сонго.` }); }
  for (let g = 0; g < 60 && T0.length < 2; g++) { const dd = R.pick([100, 125, 150, 175, 200, 250]), yr = R.pick([1980, 1985, 1990, 1995]), q = { ty: -1, fl: 0, yr, sp: "riv", dn: 0, dd, jn: "none",
    jv: 0 }, r = dbRun(Db, q).ids;
    if (r.length >= 2) T0.push({ q, ids: r, t: `Үерийн эрсдэл: голоос ${dd} м дотор орших, ${yr} оноос өмнө ашиглалтад орсон бүх барилга.` }); }
  const ds = Db.dis.map((d) => d.dens).sort((a, b) => a - b);
  for (let g = 0; g < 80 && T0.length < 3; g++) { const k = R.int(2, 4), jv = Math.ceil((ds[k - 1] + 1) / 500) * 500, ty = R.pick([0, 2]), dd = R.pick([150, 200, 250, 300]);
    if (jv > ds[k]) continue; const q = { ty, fl: 0, yr: 2025, sp: "sch", dn: 0, dd, jn: "dens", jv }, r = dbRun(Db, q).ids;
    if (r.length >= 2 && !same(r, dbRun(Db, { ...q, jn: "none" }).ids)) T0.push({ q, ids: r,
      t: `Хүн амын нягтрал ${nfi(jv)} хүн/км²-аас багагүй дүүрэгт, сургуулиас ${dd} м дотор байрлах ${BTY[ty][0].toLowerCase()}ны барилга.` }); }
  while (T0.length < 3) T0.push({ q: { ty: -1, fl: 0, yr: 2025, sp: "none", dn: 0, dd: 100, jn: "none", jv: 0 }, ids: Db.bld.map((b) => b.id), t: "Бүх барилгыг сонго." });
  return T0;
}

M.db = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [], solved: [0, 0, 0], idx: [] };
  let Db = null, TK = [], res = null, city = null, gcv = null, gtex = null; const NB = 140;
  const brd = G.board(1024, 640, { ...BRD, title: "Асуулга ба газрын зураг" });
  const S = mkStack(X, K, G, { ...LAY, y0: 1.38, names: ["Дүүрэг (полигон)", "Зам, гол (шугам)", "Барилга, сургууль (цэг)", "Асуулгын үр дүн"], cols: ["#7c3aed", "#475569", "#0f766e", "#f97316"] });
  { const W = LAY.w, D = LAY.d, pl = K.sculpt(`gisa-pl|${W}|${D}`, (s) => s.rbox(W + 0.24, 0.3, D + 0.24, 0.03, 0, 0, 0, "#3f3a36")); pl.position.set(LAY.at[0], 0, LAY.at[2]); K.root.add(pl);
    gcv = document.createElement("canvas"); gcv.width = 768; gcv.height = 480; gtex = new T.CanvasTexture(gcv); gtex.encoding = T.sRGBEncoding; gtex.anisotropy = 4;
    const gm = new T.Mesh(new T.PlaneGeometry(W, D), K.own("#ffffff", { r: 0.9, map: gtex })); gm.rotation.x = -Math.PI / 2; gm.position.set(LAY.at[0], 0.302, LAY.at[2]); gm.receiveShadow = true; K.root.add(gm);
    X.tag(gm, "Зохиомол хотын суурь зураг");
    const cg = new T.Group(); cg.position.y = 0.305; K.root.add(cg); city = G.city(Array.from({ length: NB }, () => ({ x: LAY.at[0], z: LAY.at[2], w: 1e-4, d: 1e-4, h: 1e-4 })), { parent: cg });
    X.tag(city.g.children[0], "3D хот — барилга (өндөр = давхар)"); }
  const w3 = (p) => [LAY.at[0] - LAY.w / 2 + p[0] / 1920 * LAY.w, LAY.at[2] + LAY.d / 2 - p[1] / 1200 * LAY.d];
  const q = () => ({ ty: P.ty === "all" ? -1 : clamp(Math.round(+P.ty), 0, 4), fl: Math.round(+P.fl), yr: Math.round(+P.yr), sp: P.sp, dn: clamp(Math.round(+P.dn), 0, 5), dd: +P.dd, jn: P.jn, jv: +P.jv });
  function build() {
    Db = dbData(st.seed); TK = dbTasks(Db);
    const lots = Db.bld.map((b) => { const [x, z] = w3(b.p), s = b.s * 1.5 / 1920 * LAY.w; return { x, z, w: s, d: s * (0.8 + (b.id % 3) * 0.15), h: 0.03 * b.fl + 0.02, c: BTY[b.ty][1] }; });
    for (let i = 0; i < NB; i++) city.set(i, lots[i] || { x: LAY.at[0], z: LAY.at[2], w: 1e-4, d: 1e-4, h: 1e-4, c: "#94a3b8" });
    run(false);
  }
  function run(log) {
    const Q = q(); res = dbRun(Db, Q); const set = new Set(res.ids), tk = clamp(Math.round(+P.task), 1, 3) - 1, T1 = TK[tk];
    const ok1 = res.ids.length === T1.ids.length && T1.ids.every((v) => set.has(v));
    Db.bld.forEach((b, i) => { if (i < NB) city.set(i, { c: set.has(b.id) ? "#f97316" : BTY[b.ty][1] }); });
    const byT = BTY.map(() => 0); for (const b of Db.bld) if (set.has(b.id)) byT[b.ty]++; X.bars(BTY.map((t, k) => [t[0], byT[k], t[1]]));
    if (log) {
      if (ok1 && !st.solved[tk]) { st.solved[tk] = 1; X.note(`Даалгавар ${tk + 1} шийдэгдлээ ✓`); } else X.note(`Асуулга: ${res.ids.length} барилга` + (ok1 ? " — даалгавар таарч байна ✓" : ""), false);
      if (Q.sp !== "none") { const k = Q.sp + "|" + (P.idx ? 1 : 0); if (!st.idx.includes(k)) st.idx.push(k); }
      X.row([`${tk + 1}`, sqlShort(Q), res.ids.length, nfi(P.idx ? res.c1 : res.c0), P.idx ? "тийм" : "үгүй", Q.jn === "dens" ? "тийм" : "үгүй", ok1 ? "✓" : "✗"]);
      st.log.push([tk + 1, res.ids.length, P.idx ? res.c1 : res.c0, P.idx ? 1 : 0, Q.jn === "dens" ? 1 : 0, Q.sp, ok1 ? 1 : 0]); if (st.log.length > 40) st.log.shift();
      X.step(1); if (Q.jn === "dens") X.step(2); if (Q.sp !== "none") X.step(3); if (st.solved.every(Boolean)) X.step(4);
    }
    res.ok = ok1; draw();
  }
  function sqlLines(Q) {
    const L0 = ["SELECT b.id, b.төрөл, b.давхар, b.он", "FROM барилга AS b"], W = [];
    if (Q.jn === "dens") L0.push("JOIN хүн_ам AS h ON h.дүүрэг_id = b.дүүрэг_id", "JOIN дүүрэг AS d ON d.id = b.дүүрэг_id");
    if (Q.ty >= 0) W.push(`b.төрөл = '${BTY[Q.ty][0]}'`); if (Q.fl > 0) W.push(`b.давхар >= ${Q.fl}`); if (Q.yr < 2025) W.push(`b.он < ${Q.yr}`);
    if (Q.sp === "in") W.push(`ST_Within(b.geom, (SELECT geom FROM дүүрэг`, `   WHERE нэр = '${Db.dis[Q.dn].name}'))`);
    else if (Q.sp !== "none") W.push(`ST_DWithin(b.geom, ${Q.sp === "riv" ? "гол.geom" : Q.sp === "sch" ? "сургууль.geom" : "зам.geom /* төв */"}, ${Q.dd})`);
    if (Q.jn === "dens") W.push(`h.хүн_ам / (ST_Area(d.geom) / 1e6) >= ${Q.jv}`);
    W.forEach((w, k) => L0.push((k === 0 ? "WHERE " : w.startsWith("   ") ? "  " : "  AND ") + w)); L0[L0.length - 1] += ";"; return L0;
  }
  const sqlShort = (Q) => [Q.ty >= 0 ? BTY[Q.ty][0] : "", Q.fl > 0 ? `≥ ${Q.fl} давхар` : "", Q.yr < 2025 ? `< ${Q.yr} он` : "",
    Q.sp === "in" ? Db.dis[Q.dn].name + " дотор" : Q.sp !== "none" ? `${{ riv: "гол", sch: "сургууль", road: "зам" }[Q.sp]} ≤ ${Q.dd} м` : "",
    Q.jn === "dens" ? `нягт ≥ ${nfi(Q.jv)}` : ""].filter(Boolean).join(", ") || "бүх барилга";
  function drawMap(c, F, o = {}) {
    const Q = q(), set = new Set(res.ids), lw = o.lw || 1, dmax = Math.max(...Db.dis.map((d) => d.dens)), dmin = Math.min(...Db.dis.map((d) => d.dens));
    if (o.dis !== false) { Db.dis.forEach((d, k) => { const t = (d.dens - dmin) / ((dmax - dmin) || 1), on = Q.jn === "dens" && d.dens >= Q.jv;
      fillR(c, F, d.r, Q.jn === "dens" ? (on ? cmapHex("heat", 0.25 + 0.5 * t) : "#e5e7eb") : ["#ede9fe", "#e0f2fe", "#dcfce7", "#fef3c7", "#fce7f3", "#f1f5f9"][k], "#7c3aed", 1.4 * lw); });
      if (Q.sp === "in") fillR(c, F, Db.dis[Q.dn].r, null, "#6d28d9", 4.5 * lw);
      if (o.lab !== false) Db.dis.forEach((d) => { const ce = d.r.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]); tx(c, d.name, F.X(ce[0]), F.Y(ce[1]) - 12 * lw, { s: 15 * lw, w: 800,
        a: "center", c: "#4c1d95", halo: "#ffffff" });
        tx(c, nfi(d.dens) + " хүн/км²", F.X(ce[0]), F.Y(ce[1]) + 6 * lw, { s: 11 * lw, w: 700, a: "center", c: "#475569", halo: "#ffffff" }); }); }
    if (o.lin !== false) {
      if (Q.sp === "riv" || Q.sp === "road") { const l = Q.sp === "riv" ? Db.river : Db.roads[0]; c.globalAlpha = 0.28; strokeL(c, F, l, Q.sp === "riv" ? "#0ea5e9" : "#f59e0b", 2 * Q.dd * F.s); c.globalAlpha = 1; }
      strokeL(c, F, Db.river, "#2563eb", 5 * lw); for (const r of Db.roads) { strokeL(c, F, r, "#475569", 5 * lw); strokeL(c, F, r, "#f8fafc", 2 * lw); } }
    if (o.pt !== false) {
      if (Q.sp === "sch") { c.fillStyle = "rgba(16,185,129,.18)"; for (const s of Db.sch) { c.beginPath(); c.arc(F.X(s.p[0]), F.Y(s.p[1]), Q.dd * F.s, 0, TAU); c.fill(); } }
      for (const b of Db.bld) { const x = F.X(b.p[0]), y = F.Y(b.p[1]), on = set.has(b.id), r = (on ? 4.6 : 3) * lw; if (o.only && !on) continue;
        c.fillStyle = on ? "#f97316" : "#64748b"; c.fillRect(x - r, y - r, 2 * r, 2 * r); if (on) { c.strokeStyle = "#7c2d12"; c.lineWidth = 1.2 * lw; c.strokeRect(x - r, y - r, 2 * r, 2 * r); } }
      if (!o.only) for (const s of Db.sch) { const x = F.X(s.p[0]), y = F.Y(s.p[1]), r = 7 * lw; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y + r * 0.8); c.lineTo(x - r, y + r * 0.8); c.closePath();
        c.fillStyle = "#059669"; c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 1.4 * lw; c.stroke(); } }
  }
  function draw() {
    const c = brd.ctx, W = brd.cw, H = brd.ch, Q = q(), tk = clamp(Math.round(+P.task), 1, 3) - 1; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H);
    title(c, W, "Гео өгөгдлийн сан — асуулга, сонголт", "зохиомол хот");
    const F = frame(EXT, 6, 40, 600, 560, 6); c.fillStyle = "#f8fafc"; c.fillRect(F.ox, F.oy, F.W, F.H); drawMap(c, F); sbar(c, F, F.ox + 10, F.oy + F.H - 18); north(c, F.ox + F.W - 22, F.oy + 34);
    [["Сонгосон", "#f97316"], ["Барилга", "#64748b"], ["Сургууль", "#059669"], ["Гол", "#2563eb"]].forEach(([t, col], k) => { c.fillStyle = col; c.fillRect(14 + k * 140, 612, 14, 14); tx(c, t, 34 + k * 140,
      619, { s: 13, w: 700 }); });
    let y = box(c, 614, 40, 404, 236, "SQL (орон зайн өргөтгөлтэй)", { bg: "#0f172a", hd: "#1e293b" }); c.font = MONO(12.5, 600);
    for (const ln of sqlLines(Q)) { c.fillStyle = /^(SELECT|FROM|JOIN|WHERE)/.test(ln) ? "#93c5fd" : "#e2e8f0"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(textFit(c, ln, 388), 624, y); y += 18.5; }
    y = box(c, 614, 284, 404, 136, `Даалгавар ${tk + 1} / 3` + (st.solved[tk] ? " — шийдсэн ✓" : ""), { hd: st.solved[tk] ? "#dcfce7" : "#fef3c7" });
    wrapT(c, TK[tk].t, 626, y, 380, 19, { s: 13.5, w: 600 });
    y = box(c, 614, 428, 404, 206, "Үр дүн");
    const L1 = [[`${res.ids.length} барилга (атрибутын шүүлтийн дараа ${res.n0})`, "#c2410c", 800], [res.ok ? "Даалгаврын нөхцөлтэй таарч байна ✓" : "Даалгаврын нөхцөлтэй таарахгүй", res.ok ? "#15803d" : "#64748b", 700],
      Q.sp === "none" ? ["Орон зайн нөхцөлгүй — индекс хэрэглэгдэхгүй", "#64748b"] : [`Харьцуулалт: индексгүй ${nfi(res.c0)} · индекстэй ${nfi(res.c1)} (${nf(res.c0 / Math.max(1, res.c1), 1)}×)`, "#334155", 700]];
    y = lns(c, L1, 626, y, 384, 20, 13.5); c.font = MONO(12, 600);
    const rows = Db.bld.filter((b) => res.ids.includes(b.id)).slice(0, 5); tx(c, "id   төрөл        давхар  он    дүүрэг", 626, y + 2, { s: 12, w: 700, m: true, c: "#475569" }); y += 19;
    for (const b of rows) { tx(c, `${String(b.id).padEnd(4)} ${BTY[b.ty][0].padEnd(12).slice(0, 12)} ${String(b.fl).padStart(4)}   ${b.yr}  ${Db.dis[b.d].name}`, 626, y, { s: 12, w: 600, m: true, max: 386 }); y += 18; }
    if (res.ids.length > 5) tx(c, `… дахиад ${res.ids.length - 5} мөр`, 626, y, { s: 12, w: 600, c: "#64748b" });
    brd.dirty();
    const g = gcv.getContext("2d"), Fg = frame(EXT, 0, 0, gcv.width, gcv.height, 0); g.fillStyle = "#e7e5e4"; g.fillRect(0, 0, gcv.width, gcv.height);
    Db.dis.forEach((d, k) => fillR(g, Fg, d.r, ["#ddd6fe", "#bae6fd", "#bbf7d0", "#fde68a", "#fbcfe8", "#e2e8f0"][k], "#7c3aed", 2));
    strokeL(g, Fg, Db.river, "#2563eb", 9); for (const r of Db.roads) { strokeL(g, Fg, r, "#57534e", 9); strokeL(g, Fg, r, "#d6d3d1", 4); } gtex.needsUpdate = true;
    const pl = (i, o) => S.draw(i, (c2, w, h) => drawMap(c2, frame(EXT, 0, 0, w, h, 4), { lw: 0.75, lab: false, ...o }));
    pl(0, { lin: false, pt: false }); pl(1, { dis: false, pt: false }); pl(2, { dis: false, lin: false }); pl(3, { dis: false, lin: false, only: true });
    S.name(3, `Асуулгын үр дүн: ${res.ids.length} барилга`);
  }
  function score() {
    const n = st.solved.filter(Boolean).length, jn = st.log.some((r) => r[4]), sp = new Set(st.log.map((r) => r[5]).filter((v) => v !== "none")),
      ix = [...new Set(st.idx.map((k) => k.split("|")[0]))].some((s) => st.idx.includes(s + "|0") && st.idx.includes(s + "|1"));
    const c2 = jn, c3 = ix, c4 = sp.size >= 2, c5 = st.log.length >= 3, sc = n * 15 + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${st.solved.map((v, k) => `${ok(v)} Даалгавар ${k + 1} (15)`).join("<br>")}<br>${ok(c2)} Хүснэгт холбож (JOIN — хүн_ам) нягтралын нөхцөл хэрэглэсэн (15)<br>` +
      `${ok(c3)} Орон зайн асуулгыг индекстэй ба индексгүй ажиллуулж харьцуулалтын тоог жишсэн (15)<br>` +
      `${ok(c4)} ${sp.size} төрлийн орон зайн нөхцөл ашигласан (≥ 2, 10)<br>${ok(c5)} ${st.log.length} асуулга бүртгэсэн (≥ 3, 15)<br>` +
      "Лавлах: торон/R-модны индекс нэр дэвшигчийг хүрээгээр (bbox) шүүж, нарийн геометр шалгалтыг цөөн объектод л хийдэг тул их өгөгдөлд асуулгыг олон дахин хурдасгана.");
    X.step(5);
  }
  return {
    title: "Гео өгөгдлийн сан: атрибутын ба орон зайн асуулга, JOIN, индекс",
    goal: "Зохиомол хотын <b>барилга, дүүрэг, гол, зам, сургууль</b> хүснэгтүүдээс SQL маягийн <b>асуулга</b> бүтээж (WHERE, ST_Within, ST_DWithin), <b>хүснэгт холбож</b> (JOIN хүн_ам), " +
      "үр дүнг газрын зураг, 3D хот, давхаргын овоон дээр харах; гурван даалгаврыг яг таарах асуулгаар шийдэж, <b>орон зайн индекс</b>-ийн харьцуулалтын тоонд үзүүлэх нөлөөг хэмжих.",
    kit: ["Хүснэгт: барилга (140), дүүрэг (6), хүн_ам, сургууль (9), гол, зам", "Асуулга бүтээгч (атрибут, орон зай, JOIN)", "Торон орон зайн индекс (100 м)", "3D хот (өндөр = давхар)",
      "Давхаргын овоо (полигон, шугам, цэг, үр дүн)"],
    theory: "<b>Атрибутын асуулга:</b> SELECT … FROM барилга WHERE давхар ≥ 9 AND төрөл = 'Орон сууц'. <b>Орон зайн асуулга</b> (OGC SQL-ийн функц): ST_Within(A, B) — A нь B дотор (цэг-полигон: туяаны арга); " +
      "ST_DWithin(A, B, D) — зай ≤ D (цэгээс хэрчим хүртэлх хамгийн бага зай).<br><b>JOIN:</b> хоёр хүснэгтийг нийтлэг түлхүүрээр (дүүрэг_id) холбоно; нягтрал = хүн ам / талбай (км²).<br>" +
      "<b>Индекс:</b> индексгүй бол барилга бүрийг бүх хэрчим/объекттой харьцуулна (N × M); торон эсвэл R-модны индекс нь объектыг хүрээгээр нь нүдэнд бүртгэж зөвхөн ойрын нэр дэвшигчийг шалгана. " +
      "Үр дүнгийн олонлог нь даалгаврын олонлогтой яг тэнцүү байх ёстой (≥ ба &gt;, оны хил анхаар). Өгөгдөл зохиомол.",
    safety: "Компьютерийн ажил. Өгөгдлийн санд хувь хүний мэдээлэл (иргэн, өрх) орсон бол хандах эрх, нууцлалын журмыг мөрдөж, асуулгын үр дүнг нэгтгэсэн байдлаар (дүүргээр) түгээнэ. " +
      "Засах (UPDATE, DELETE) асуулгыг эхлээд SELECT-ээр шалгаж, нөөц хуулбартай ажиллана.",
    steps: ["Газрын зураг, 3D хот, давхаргын овоог харж хүснэгтүүдийг танина.", "Даалгавар 1: атрибутын нөхцөл + «Дүүрэг дотор» → «Асуулга ажиллуулах».",
      "Даалгавар 3: хүн_ам хүснэгтийг холбож (JOIN) нягтралын нөхцөл нэмнэ.", "Даалгавар 2: «Голоос ≤ D м» нөхцөл; индексийг асааж/унтрааж харьцуулалтын тоог жишнэ.",
      "Гурван даалгаврыг бүгдийг нь яг таарах асуулгаар шийднэ.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "task", n: "Даалгавар", opts: [[1, "1. Дүүрэг ба давхар"], [2, "2. Үерийн эрсдэл (гол)"], [3, "3. JOIN: нягтрал ба сургууль"]], v: 1 },
      { k: "ty", n: "WHERE төрөл =", opts: [["all", "Нөхцөлгүй"]].concat(BTY.map((t, k) => [String(k), t[0]])), v: "all" },
      { k: "fl", n: "WHERE давхар ≥ (0 — нөхцөлгүй)", min: 0, max: 20, step: 1, v: 0 },
      { k: "yr", n: "WHERE он < (2025 — нөхцөлгүй)", min: 1960, max: 2025, step: 5, v: 2025 },
      { k: "sp", n: "Орон зайн нөхцөл", opts: Object.entries(SPN), v: "none" },
      { k: "dn", n: "Дүүрэг (ST_Within)", opts: DNM.map((t, k) => [k, t]), v: 0 },
      { k: "dd", n: "Зай D (ST_DWithin)", u: "м", min: 50, max: 600, step: 25, v: 150 },
      { k: "jn", n: "JOIN хүн_ам", opts: [["none", "Холбохгүй"], ["dens", "Нягтрал ≥ …"]], v: "none" },
      { k: "jv", n: "Нягтрал ≥", u: "хүн/км²", min: 2000, max: 30000, step: 500, v: 10000 },
      { k: "idx", n: "Орон зайн индекс (тор)", bool: true, v: true },
    ],
    actions: [{ k: "run", n: "Асуулга ажиллуулах", icon: "play", pri: true }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Барилгын төрөл", y: "Сонгосон тоо", type: "line", series: [] },
    cols: ["Даалгавар", "Нөхцөл", "Үр дүн", "Харьцуулалт", "Индекс", "JOIN", "Таарсан"],
    view: camView(K, 4),
    reset() { st.seed = seed0(); st.log = []; st.solved = [0, 0, 0]; st.idx = []; X.clearRows(); X.result(null); build(); },
    onParam(k) { run(false); if (k === "task") X.step(0); },
    onAction(k) {
      if (k === "run") run(true);
      else if (k === "new") { st.seed = seed0(); st.solved = [0, 0, 0]; build(); X.note("Шинэ зохиомол хот (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => { const Q = q(); return [["Үр дүн", String(res?.ids.length ?? 0), "барилга"], ["Атрибутын шүүлтийн дараа", String(res?.n0 ?? 0)], ["Харьцуулалт (индексгүй)", nfi(res?.c0)],
      ["Харьцуулалт (индекстэй)", nfi(res?.c1)], ["Даалгавартай таарсан", res?.ok ? "тийм" : "үгүй"], ["Шийдсэн даалгавар", st.solved.filter(Boolean).length + " / 3"],
      ["Дүүрэг", Db ? Db.dis[Q.dn].name : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, solved: st.solved, idx: st.idx }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.solved = [0, 1, 2].map((k) => (Array.isArray(s.solved) && s.solved[k] ? 1 : 0));
      st.idx = arr(s.idx, 12).filter((v) => typeof v === "string" && /^(in|riv|sch|road)\|[01]$/.test(v));
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 7).map((r) => [Math.round(num(r[0], 1, 3, 1)), Math.round(num(r[1], 0, 1e4, 0)), Math.round(num(r[2], 0, 1e8, 0)), r[3] ? 1 : 0,
        r[4] ? 1 : 0, oneOf(r[5], Object.keys(SPN), "none"), r[6] ? 1 : 0]);
      if (sd !== st.seed) { st.seed = sd; build(); } else run(false);
    },
    dispose() { S.dispose(); gtex?.dispose(); },
  };
};

/* ======================= crs — координатын систем: WGS84 ↔ UTM, датум, бүсийн хил ======================= */
const WGS = [6378137, 1 / 298.257223563], KRA = [6378245, 1 / 298.3], HEL = [28, -130, -95]; // Пулково-1942 → WGS84: 3 параметрийн ойролцоо шилжилт (сургалтын утга)
function vinc(l1, f1, l2, f2) { // Винсентийн урвуу бодлого (WGS84 эллипсоид дээрх зай, м)
  const [a, f] = WGS, b = a * (1 - f), L = (l2 - l1) * D2R, U1 = Math.atan((1 - f) * Math.tan(f1 * D2R)), U2 = Math.atan((1 - f) * Math.tan(f2 * D2R));
  const sU1 = Math.sin(U1), cU1 = Math.cos(U1), sU2 = Math.sin(U2), cU2 = Math.cos(U2); let lam = L, it = 0, sS = 0, cS = 1, sig = 0, c2A = 1, c2Sm = 0;
  do { const sl = Math.sin(lam), cl = Math.cos(lam); sS = Math.sqrt((cU2 * sl) ** 2 + (cU1 * sU2 - sU1 * cU2 * cl) ** 2); if (sS === 0) return 0; cS = sU1 * sU2 + cU1 * cU2 * cl; sig = Math.atan2(sS, cS);
    const sA = cU1 * cU2 * sl / sS; c2A = 1 - sA * sA; c2Sm = c2A ? cS - 2 * sU1 * sU2 / c2A : 0; const C = f / 16 * c2A * (4 + f * (4 - 3 * c2A)), lp = lam;
    lam = L + (1 - C) * f * sA * (sig + C * sS * (c2Sm + C * cS * (-1 + 2 * c2Sm * c2Sm))); if (Math.abs(lam - lp) < 1e-12) break; } while (++it < 200);
  const u2 = c2A * (a * a - b * b) / (b * b), A = 1 + u2 / 16384 * (4096 + u2 * (-768 + u2 * (320 - 175 * u2))), Bq = u2 / 1024 * (256 + u2 * (-128 + u2 * (74 - 47 * u2)));
  return b * A * (sig - Bq * sS * (c2Sm + Bq / 4 * (cS * (-1 + 2 * c2Sm * c2Sm) - Bq / 6 * c2Sm * (-3 + 4 * sS * sS) * (-3 + 4 * c2Sm * c2Sm))));
}
const ecef = (lon, lat, h, [a, f]) => { const e2 = f * (2 - f), p = lat * D2R, l = lon * D2R, N = a / Math.sqrt(1 - e2 * Math.sin(p) ** 2);
  return [(N + h) * Math.cos(p) * Math.cos(l), (N + h) * Math.cos(p) * Math.sin(l), (N * (1 - e2) + h) * Math.sin(p)]; };
function geod([x, y, z], [a, f]) { const e2 = f * (2 - f), b = a * (1 - f), ep2 = (a * a - b * b) / (b * b), p = Math.hypot(x, y), th = Math.atan2(z * a, p * b);
  const lat = Math.atan2(z + ep2 * b * Math.sin(th) ** 3, p - e2 * a * Math.cos(th) ** 3); return [Math.atan2(y, x) * R2D, lat * R2D]; }
const pul2wgs = (lon, lat) => { const q = ecef(lon, lat, 0, KRA); return geod([q[0] + HEL[0], q[1] + HEL[1], q[2] + HEL[2]], WGS); };
const zWrap = (z) => ((z - 1 + 60) % 60) + 1, cmOf = (z) => z * 6 - 183;
function dms(v, pos, neg) { if (!Number.isFinite(v)) return "—"; const a = Math.abs(v), d = Math.floor(a), m = Math.floor((a - d) * 60), s = ((a - d) * 60 - m) * 60;
  return `${d}°${String(m).padStart(2, "0")}′${s.toFixed(2).padStart(5, "0")}″ ${v >= 0 ? pos : neg}`; }
const fmE = (v) => (Number.isFinite(v) ? nfi(Math.floor(v)) + "." + String(Math.floor((v - Math.floor(v)) * 1000)).padStart(3, "0") : "—");
const CPRE = { ub: [106.92, 47.92, "Улаанбаатар орчим"], khovd: [91.64, 48.01, "Ховд орчим"], dal: [104.42, 43.57, "Даланзадгад орчим"], edge: [107.97, 46.5, "108° (47/48 бүсийн хил) орчим"],
  south: [147.33, -42.88, "Өмнөд хагас: Тасман орчим"] };

M.crs = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [], found: 0 };
  let C = null, tgt = null, zPaint = -1, ang = { y: 0, x: 0 };
  const brd = G.board(1024, 640, { ...BRD, title: "UTM бүсийн зураг" });
  const Gb = G.globe({ r: 1.72, at: [3.85, 2.25, -0.2], tilt: 0, grid: false, amb: 0.5, tag: "WGS84 эллипсоидын загвар — UTM бүсүүд (6°)", paint: (c, W, H) => paintZones(c, W, H) });
  const mA = Gb.marker(0, 0, "#facc15", 0.07), mB = Gb.marker(0, 0, "#f472b6", 0.05), mT = Gb.marker(0, 0, "#22c55e", 0.055);
  const cyl = new T.Mesh(new T.CylinderGeometry(1.72 * 1.004, 1.72 * 1.004, 1.72 * 1.25, 64, 1, true), K.own("#38bdf8", { op: 0.2, side: true, r: 0.3 })); cyl.renderOrder = 4; Gb.spin.add(cyl);
  X.tag(cyl, "Хөндлөн Меркаторын цилиндр — төв меридиан дагуу шүргэнэ");
  { const g = K.sculpt("gisa-gnss", (s) => { for (let q = 0; q < 3; q++) { const a = q * TAU / 3 + 0.4; s.rod([Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42], [0, 1.15, 0], 0.018, "#a16207"); }
      s.cyl(0.05, 0.06, 0.08, 0, 1.12, 0, "#334155").rod([0, 1.18, 0], [0, 1.6, 0], 0.016, "#e2e8f0").cyl(0.17, 0.17, 0.07, 0, 1.6, 0, "#f8fafc").cyl(0.12, 0.17, 0.05, 0, 1.67, 0, "#e5e7eb")
      .box(0.16, 0.22, 0.05, 0.05, 1.3, 0.04, "#1f2937", { rx: -0.3 }).box(0.12, 0.1, 0.01, 0.05, 1.33, 0.07, "#38bdf8", { rx: -0.3, e: 1 }); });
    g.position.set(1.75, 0, 2.15); K.root.add(g); X.tag(g, "GNSS хүлээн авагч (хяналтын цэгийн хэмжилт)"); }
  function paintZones(c, W, H) {
    const X0 = (lo) => (lo + 180) / 360 * W, Y0 = (la) => (90 - la) / 180 * H, z0 = C ? C.zone : 48; c.fillStyle = "#1e3a5f"; c.fillRect(0, 0, W, H);
    for (let z = 1; z <= 60; z++) { c.fillStyle = z === z0 ? "#f59e0b" : z % 2 ? "#24507f" : "#2c5f94"; c.fillRect(X0(-180 + (z - 1) * 6), Y0(84), W / 60 + 0.5, Y0(-80) - Y0(84)); }
    c.fillStyle = "#16324f"; c.fillRect(0, 0, W, Y0(84)); c.fillRect(0, Y0(-80), W, H - Y0(-80));
    c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = W / 2048; for (let la = -80; la <= 84; la += 8) { c.beginPath(); c.moveTo(0, Y0(la)); c.lineTo(W, Y0(la)); c.stroke(); }
    c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 2.5 * W / 2048; c.beginPath(); c.moveTo(0, Y0(0)); c.lineTo(W, Y0(0)); c.stroke();
    c.strokeStyle = "#fde68a"; c.lineWidth = 2 * W / 2048; c.beginPath(); c.moveTo(X0(cmOf(z0)), Y0(84)); c.lineTo(X0(cmOf(z0)), Y0(-80)); c.stroke();
    c.font = FNT(Math.round(15 * W / 2048), 800); c.textAlign = "center"; c.textBaseline = "middle";
    for (let z = 1; z <= 60; z++) for (const la of [4, 48, -40]) { c.fillStyle = z === z0 ? "#0f172a" : "rgba(255,255,255,.8)"; c.fillText(String(z), X0(cmOf(z)), Y0(la)); }
  }
  function calc() {
    const lon = +P.lon, lat = +P.lat, pul = P.dat === "pul", [lw, fw] = pul ? pul2wgs(lon, lat) : [lon, lat], za = utmZone(lw), zone = P.zone === "w" ? zWrap(za - 1) : P.zone === "e" ? zWrap(za + 1) : za;
    const u = utm(lw, fw, zone), back = utmInv(u.e, u.n, zone, u.hemi), rt = vinc(lw, fw, back[0], back[1]), d = 1e-4, e1 = utm(lw + d, fw, zone), e0 = utm(lw - d, fw, zone);
    const Nn = WGS[0] / Math.sqrt(1 - WGS[1] * (2 - WGS[1]) * Math.sin(fw * D2R) ** 2), k = Math.hypot(e1.e - e0.e, e1.n - e0.n) / (2 * d * D2R * Nn * Math.cos(fw * D2R));
    const n1 = utm(lw, fw + d, zone), gam = Math.atan2(n1.e - u.e, n1.n - u.n) * R2D, dl = GK.wrap180(lw - cmOf(zone));
    const bk = +P.base, lb = lw + bk / (111.32 * Math.max(0.05, Math.cos(fw * D2R))), zb = utmZone(lb), ub = utm(lb, fw, zone), ubo = utm(lb, fw, zb), dTrue = vinc(lw, fw, lb, fw);
    const dU = Math.hypot(ub.e - u.e, ub.n - u.n), dMix = Math.hypot(ubo.e - u.e, ubo.n - u.n), shift = pul ? vinc(lon, lat, lw, fw) : 0;
    C = { lon, lat, lw, fw, za, zone, u, rt, k, gam, dl, lb, zb, cross: zb !== zone, dTrue, dU, dMix, ppm: (dU / dTrue - 1) * 1e6, shift, pul, kppm: (k - 1) * 1e6 };
    const tz = tgt.zone, tu = utm(lw, fw, tz); C.tdE = tu.e - tgt.e; C.tdN = tu.n - tgt.n; C.tOk = Math.hypot(C.tdE, C.tdN) < 500 && fw >= 0;
    if (C.tOk && !st.found) { st.found = 1; X.note("Даалгаврын цэгийг оллоо ✓ (500 м дотор)"); X.step(4); }
  }
  function newTarget() { const R = rx(hash(st.seed, "crs")), z = R.int(46, 49), lo = cmOf(z) + (R() - 0.5) * 5, la = 42.5 + R() * 8.5, u = utm(lo, la, z); tgt = { zone: z, e: Math.round(u.e / 10) * 10,
    n: Math.round(u.n / 10) * 10 }; }
  function scene() {
    if (zPaint !== C.zone) { zPaint = C.zone; Gb.repaint(); }
    const ax = Gb.ll(0, cmOf(C.zone) + 90, 1).normalize(); cyl.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), ax);
    mA.position.copy(Gb.ll(C.fw, C.lw, 1.03)); mB.position.copy(Gb.ll(C.fw, C.lb, 1.03)); const tl = utmInv(tgt.e, tgt.n, tgt.zone, "N"); mT.position.copy(Gb.ll(tl[1], tl[0], 1.03));
  }
  function plotTheory() { const pts = []; for (let a = -9; a <= 9; a += 0.5) { const z = utmZone(C.lw), cm = cmOf(z), u0 = utm(cm + a - 1e-4, C.fw, z), u1 = utm(cm + a + 1e-4, C.fw, z),
    Nn = WGS[0] / Math.sqrt(1 - WGS[1] * (2 - WGS[1]) * Math.sin(C.fw * D2R) ** 2); pts.push([a, +((Math.hypot(u1.e - u0.e, u1.n - u0.n) / (2e-4 * D2R * Nn * Math.cos(C.fw * D2R)) - 1) * 1e6).toFixed(1)]); }
    X.plotSet(0, pts); X.plotSet(1, st.log.map((r) => [r[5], r[6]])); }
  function draw() {
    const c = brd.ctx, W = brd.cw, H = brd.ch; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H); title(c, W, `UTM ${C.zone}${C.u.hemi} бүс — төв меридиан ${cmOf(C.zone)}°`, "WGS84 · хөндлөн Меркатор, k₀ = 0.9996");
    const z = C.zone, cm = cmOf(z), la0 = clamp(C.fw - 2.6, -80, 84), la1 = clamp(C.fw + 2.6, -80, 84), ex = [Infinity, Infinity, -Infinity, -Infinity];
    for (let lo = cm - 4.6; lo <= cm + 4.6; lo += 0.2) for (const la of [la0, la1, (la0 + la1) / 2]) { const u = utm(lo, la, z); ex[0] = Math.min(ex[0], u.e); ex[1] = Math.min(ex[1], u.n);
      ex[2] = Math.max(ex[2], u.e); ex[3] = Math.max(ex[3], u.n); }
    const F = frame(ex, 6, 40, 600, 594, 12), U = (lo, la) => { const u = utm(lo, la, z); return [F.X(u.e), F.Y(u.n)]; };
    c.fillStyle = "#f8fafc"; c.fillRect(F.ox, F.oy, F.W, F.H); c.save(); c.beginPath(); c.rect(F.ox, F.oy, F.W, F.H); c.clip();
    c.fillStyle = "rgba(245,158,11,.12)"; c.beginPath(); for (let la = la0; la <= la1 + 1e-9; la += 0.1) { const p = U(cm - 3, la); la === la0 ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]); }
    for (let la = la1; la >= la0 - 1e-9; la -= 0.1) { const p = U(cm + 3, la); c.lineTo(p[0], p[1]); } c.closePath(); c.fill();
    c.strokeStyle = "rgba(37,99,235,.22)"; c.lineWidth = 1; const st0 = 50000;
    for (let e = Math.ceil(ex[0] / st0) * st0; e <= ex[2]; e += st0) { c.beginPath(); c.moveTo(F.X(e), F.oy); c.lineTo(F.X(e), F.oy + F.H); c.stroke(); tx(c, nf(e / 1000) + " км", F.X(e) + 3, F.oy + 10,
      { s: 11, w: 600, c: "#1d4ed8" }); }
    for (let n = Math.ceil(ex[1] / st0) * st0; n <= ex[3]; n += st0) { c.beginPath(); c.moveTo(F.ox, F.Y(n)); c.lineTo(F.ox + F.W, F.Y(n)); c.stroke(); tx(c, nfi(n / 1000) + " км", F.ox + 4, F.Y(n) - 7,
      { s: 11, w: 600, c: "#1d4ed8" }); }
    const mer = (lo, col, lw, dash) => { c.beginPath(); for (let la = la0; la <= la1 + 1e-9; la += 0.1) { const p = U(lo, la); la === la0 ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]);
      } c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); };
    for (let lo = Math.ceil(cm - 4.6); lo <= cm + 4.6; lo++) { mer(lo, "rgba(71,85,105,.55)", 1); const p = U(lo, la0 + 0.15); tx(c, GK.wrap180(lo) + "°", p[0] + 3, p[1], { s: 11, w: 700, c: "#334155" }); }
    for (let la = Math.ceil(la0); la <= la1; la++) { c.beginPath(); for (let lo = cm - 4.6; lo <= cm + 4.6 + 1e-9; lo += 0.1) { const p = U(lo, la); lo === cm - 4.6 ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]); }
      c.strokeStyle = "rgba(71,85,105,.55)"; c.lineWidth = 1; c.stroke(); const p = U(cm - 4.4, la); tx(c, la + "°", p[0], p[1] - 7, { s: 11, w: 700, c: "#334155" }); }
    mer(cm - 3, "#dc2626", 2.5, [10, 6]); mer(cm + 3, "#dc2626", 2.5, [10, 6]); mer(cm, "#b45309", 2.2);
    const a = U(C.lw, C.fw), b = U(C.lb, C.fw); c.strokeStyle = "#db2777"; c.lineWidth = 3; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); dot(c, b[0], b[1], 6, "#f472b6");
    dot(c, a[0], a[1], 8, "#facc15", "#0f172a", 2);
    if (tgt.zone === z) { const t = [F.X(tgt.e), F.Y(tgt.n)]; ringMk(c, t[0], t[1], 11, "#16a34a", 3); tx(c, "Даалгавар", t[0] + 14, t[1], { s: 12, w: 800, c: "#166534", halo: "#fff" }); }
    c.restore(); tx(c, "— — бүсийн хил (±3°)   — төв меридиан   ▬ суурь шугам", 14, 624, { s: 12, w: 700, c: "#334155", max: 580 });
    let y = box(c, 614, 40, 404, 290, "Хувиргалт");
    const L1 = [[`Оролт (${C.pul ? "Пулково-1942" : "WGS84"}): ${nf(C.lon, 4)}°, ${nf(C.lat, 4)}°`, "#0f172a", 800], [`${dms(C.lat, "х.ө.", "ө.ө.")}  ${dms(C.lon, "з.у.", "б.у.")}`, "#334155"],
      C.pul ? [`→ WGS84: ${nf(C.lw, 5)}°, ${nf(C.fw, 5)}° · шилжилт ${nf(C.shift, 1)} м`, "#b45309", 700] : ["Датум: WGS84 (GNSS-ийн координат)", "#64748b"],
      [`UTM ${C.zone}${C.u.hemi}${C.zone !== C.za ? ` (хөрш бүс; өөрийн ${C.za})` : ""}`, "#1d4ed8", 800], [`E = ${fmE(C.u.e)} м`, "#0f172a", 700], [`N = ${fmE(C.u.n)} м`, "#0f172a", 700],
      [`Δλ = ${sgn(C.dl, 3)}° · k = ${nf(C.k, 6)} (${sgn(C.kppm, 0)} ppm)`, Math.abs(C.kppm) > 400 ? "#b45309" : "#334155"], [`Меридианы ойртолт γ = ${sgn(C.gam, 3)}°`],
      [`Тойргийн хувиргалт (UTM → WGS84): ${nf(C.rt * 1000, 3)} мм`, C.rt > 0.01 ? "#b91c1c" : "#15803d"]];
    y = lns(c, L1, 626, y, 384, 22, 13.5);
    y = box(c, 614, 338, 404, 160, `Суурь шугам ${nf(+P.base, 0)} км (зүүн тийш)`);
    const L2 = [[`Эллипсоид дээр: ${nf(C.dTrue, 3)} м`], [`UTM (нэг бүс ${C.zone}): ${nf(C.dU, 3)} м · ${sgn(C.ppm, 0)} ppm`, "#334155", 700],
      C.cross ? [`B цэг ${C.zb}-р бүсэд! Холимог бүсээр: ${nf(C.dMix / 1000, 1)} км`, "#b91c1c", 800] : ["Хоёр цэг нэг бүсэд", "#15803d"],
      C.cross ? ["→ Нэг бүсийн (өргөтгөсөн) координатаар тооцно", "#b91c1c"] : null].filter(Boolean);
    lns(c, L2, 626, y, 384, 22, 13.5);
    y = box(c, 614, 506, 404, 128, "Даалгавар: GNSS-ийн тэмдэглэл", { hd: st.found ? "#dcfce7" : "#fef3c7" });
    lns(c, [[`${tgt.zone}N · E = ${nfi(tgt.e)} м · N = ${nfi(tgt.n)} м`, "#0f172a", 800], ["Энэ цэгийн өргөрөг, уртрагийг гулсуураар олж тавь (≤ 500 м)."],
      [`Одоогийн зөрүү: ΔE = ${sgn(C.tdE / 1000, 2)} км, ΔN = ${sgn(C.tdN / 1000, 2)} км` + (st.found ? " ✓" : ""), st.found ? "#15803d" : "#b45309", 700]], 626, y, 384, 21, 13);
    brd.dirty();
  }
  function refresh() { calc(); scene(); draw(); plotTheory(); }
  function score() {
    const L0 = st.log, zs = new Set(L0.map((r) => r[2])), dl = L0.map((r) => Math.abs(r[5])), sp = dl.length ? Math.max(...dl) - Math.min(...dl) : 0;
    const c1 = L0.length >= 3 && zs.size >= 2, c2 = new Set(dl.map((v) => v.toFixed(1))).size >= 3 && sp >= 2, c3 = L0.some((r) => r[7]), c4 = L0.some((r) => r[8] > 1), c5 = L0.some((r) => r[1] < 0), c6 = !!st.found;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${L0.length} цэгийг ${zs.size} бүсэд хувиргаж бүртгэсэн (≥ 3 цэг, ≥ 2 бүс, 20)<br>` +
      `${ok(c2)} Масштабын алдааг төв меридианаас өөр зайд хэмжиж (зай ${nf(sp, 1)}°) график байгуулсан (≥ 3, ≥ 2°, 20)<br>${ok(c3)} Бүсийн хил дамнасан суурь шугамын холимог бүсийн алдааг илрүүлсэн (20)<br>` +
      `${ok(c4)} Пулково-1942 → WGS84 датумын шилжилтийг хэмжсэн (15)<br>${ok(c5)} Өмнөд хагас бөмбөрцөгт хувиргасан (N + 10 000 000 м, 10)<br>${ok(c6)} GNSS-ийн тэмдэглэлийн цэгийг олсон (15)<br>` +
      "Лавлах: UTM-д k₀ = 0.9996 (төв меридиан дээр −400 ppm), бүсийн хил дээр (Δλ = 3°, 45° өргөрөгт) ≈ +200 ppm; хуучин датумтай координатыг шилжүүлэлгүй хэрэглэхэд 100 гаруй м алдана.");
    X.step(5);
  }
  return {
    title: "Координатын систем: WGS84 ↔ UTM, датум, бүсийн хил дээрх алдаа",
    goal: "<b>Газарзүйн координат</b> (өргөрөг, уртраг, градус) ба <b>проекцын координат</b> (UTM — E, N, метр)-ын хооронд хувиргаж, бүс, хагас бөмбөрцөг, масштабын коэффициент k, " +
      "меридианы ойртолтыг унших; <b>бүсийн хил</b> дамнасан хэмжилтийн алдаа ба <b>датумын шилжилт</b> (Пулково-1942 → WGS84)-ийг хэмжих; GNSS-ийн тэмдэглэлд өгсөн UTM цэгийг олох.",
    kit: ["WGS84 эллипсоид (a = 6 378 137 м, 1/f = 298.257 223 563)", "UTM хувиргалт (Крюгерийн цуваа, мм нарийвчлал)", "Винсентийн зай (эллипсоид)", "Пулково-1942 (Красовскийн эллипсоид) → WGS84",
      "Бөмбөрцөг ба хөндлөн Меркаторын цилиндр", "GNSS хүлээн авагч"],
    theory: "<b>Датум</b> = эллипсоид + байрлал: WGS84 (GNSS), Пулково-1942 (Красовский, a = 6 378 245 м). Ижил тоон координат өөр датумд өөр цэгийг заана — шилжүүлэх: B, L → XYZ → +ΔX, ΔY, ΔZ → B, L " +
      "(3 параметр ойролцоо, сургалтын утга).<br><b>UTM:</b> 60 бүс × 6°, бүсийн дугаар = ⌊(λ + 180)/6⌋ + 1, төв меридиан λ₀ = 6z − 183; E = 500 000 м + …, N (өмнөд хагаст + 10 000 000 м); " +
      "k₀ = 0.9996, k ≈ k₀(1 + ½ cos²φ Δλ²). Монгол 45–50-р бүсэд.<br><b>Меридианы ойртолт</b> γ ≈ Δλ sin φ — торны хойд ба жинхэнэ хойдын өнцөг. " +
      "<b>Бүсийн хил:</b> хоёр бүсийн E, N-ийг холих нь 600 гаруй км алдаа өгнө — нэг бүсэд (өргөтгөсөн бүс) тооцно.",
    safety: "Хээрийн хэмжилт: GNSS хүлээн авагчийг тэнгэр нээлттэй, өндөр хүчдэлийн шугамаас хол газар тавьж, тулгуурыг (штатив) салхинд унахгүй бэхэлнэ; зам дагуу хэмжихэд тусгах хантааз өмсөж, " +
      "аянгатай үед хэмжилтээ зогсооно. Координатын жагсаалтад датум, бүс, хагас бөмбөрцгийг заавал бичнэ.",
    steps: ["Байршлыг сонгож (эсвэл гулсуураар) WGS84 → UTM хувиргалт, k, γ-г уншаад «Хувиргаж бүртгэх».", "Уртрагийг төв меридианаас бүсийн хил хүртэл өөрчилж, масштабын алдааны графикийг байгуулна.",
      "108° орчмын цэгт суурь шугамыг бүсийн хил дамнуулж холимог бүсийн алдааг харж, хөрш бүсийн тохиргоогоор засна.", "Датумыг «Пулково-1942» болгож шилжилтийг хэмжинэ; өмнөд хагас бөмбөрцгийн цэгийг хувиргана.",
      "GNSS-ийн тэмдэглэлийн UTM цэгийн өргөрөг, уртрагийг олно.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "pre", n: "Байршил", opts: [["cus", "Гулсуураар"]].concat(Object.entries(CPRE).map(([k, v]) => [k, v[2]])), v: "ub" },
      { k: "lon", n: "Уртраг λ", u: "°", min: -180, max: 180, step: 0.01, v: 106.92 },
      { k: "lat", n: "Өргөрөг φ", u: "°", min: -80, max: 84, step: 0.01, v: 47.92 },
      { k: "zone", n: "UTM бүс", opts: [["auto", "Өөрийн бүс (автомат)"], ["w", "Баруун хөрш бүс (−1)"], ["e", "Зүүн хөрш бүс (+1)"]], v: "auto" },
      { k: "dat", n: "Оролтын датум", opts: [["wgs", "WGS84 (GNSS)"], ["pul", "Пулково-1942 (хуучин топозураг)"]], v: "wgs" },
      { k: "base", n: "Суурь шугам (зүүн тийш)", u: "км", min: 1, max: 50, step: 1, v: 10 },
    ],
    actions: [{ k: "rec", n: "Хувиргаж бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ даалгаврын цэг", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Төв меридианаас Δλ, °", y: "Масштабын алдаа (k − 1), ppm", type: "both", series: [{ n: "Онол (энэ өргөрөгт)", c: "#2563eb" }, { n: "Бүртгэсэн", c: "#dc2626" }] },
    cols: ["λ, °", "φ, °", "Бүс", "E, м", "N, м", "Δλ, °", "k − 1, ppm", "Суурь, ppm", "Холимог бүс", "Датумын шилжилт, м"],
    view: K.view({ w: 12.6, h: 7.4, target: [0, 1.75, 0.2], dir: [0, 0.55, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.found = 0; X.clearRows(); X.result(null); newTarget(); refresh(); },
    onParam(k) {
      if (k === "pre") { const p = CPRE[P.pre]; if (p) { X.setParam("lon", p[0]); X.setParam("lat", p[1]); } }
      else if (k === "lon" || k === "lat") { if (P.pre !== "cus") X.setParam("pre", "cus"); }
      refresh(); X.step(k === "zone" ? 2 : k === "dat" ? 3 : k === "lon" ? 1 : 0);
    },
    onAction(k) {
      if (k === "rec") { X.row([nf(C.lon, 4), nf(C.lat, 4), C.zone + C.u.hemi, fmE(C.u.e), fmE(C.u.n), sgn(C.dl, 2), sgn(C.kppm, 0), sgn(C.ppm, 0), C.cross ? `${nf(C.dMix / 1000, 1)} км` : "—",
        C.pul ? nf(C.shift, 1) : "—"]);
        st.log.push([+C.lon.toFixed(4), +C.lat.toFixed(4), C.zone, +C.u.e.toFixed(3), +C.u.n.toFixed(3), +C.dl.toFixed(3), +C.kppm.toFixed(1), C.cross ? 1 : 0, +C.shift.toFixed(2)]);
        if (st.log.length > 40) st.log.shift(); plotTheory(); X.note(`Бүртгэв: ${C.zone}${C.u.hemi}, k − 1 = ${sgn(C.kppm, 0)} ppm`); X.step(0); }
      else if (k === "new") { st.seed = seed0(); st.found = 0; newTarget(); refresh(); X.note("Шинэ даалгаврын цэг"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (!C) return; const ty = -(90 + C.lw) * D2R, tx0 = clamp(C.fw - 24, -55, 55) * D2R;
      let d = ty - ang.y; d -= TAU * Math.round(d / TAU); ang.y += d * Math.min(1, dt * 3); ang.x += (tx0 - ang.x) * Math.min(1, dt * 3); Gb.spin.rotation.y = ang.y; Gb.g.rotation.x = ang.x; },
    read: () => [["UTM бүс", C ? C.zone + C.u.hemi : "—"], ["E (зүүн)", C ? fmE(C.u.e) : "—", "м"], ["N (хойд)", C ? fmE(C.u.n) : "—", "м"], ["Масштаб k", nf(C?.k, 6)],
      ["Меридианы ойртолт", nf(C?.gam, 3), "°"], ["Суурь шугамын алдаа", nf(C?.ppm, 0), "ppm"], ["Датумын шилжилт", nf(C?.shift, 1), "м"], ["Даалгавар", st.found ? "олсон" : "олоогүй"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, found: st.found }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.found = s.found ? 1 : 0;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 9).map((r) => [num(r[0], -180, 180, 0), num(r[1], -80, 84, 0), Math.round(num(r[2], 1, 60, 1)), num(r[3], -1e7, 2e7, 0),
        num(r[4], -1e7, 2e7, 0), num(r[5], -180, 180, 0), num(r[6], -1e6, 1e6, 0), r[7] ? 1 : 0, num(r[8], 0, 1e4, 0)]);
      newTarget(); refresh();
    },
    dispose() { cyl.geometry.dispose(); },
  };
};

/* ======================= proj — газрын зургийн проекц, Тиссогийн эллипс ======================= */
const PGOAL = { nav: "Навигаци: тогтмол азимутын (локсодром) чиг шулуун, өнцөг хадгалагдана", area: "Сэдэвчилсэн зураг: улс орны талбайг зөв харьцуулах",
  polar: "Туйлын бүсийн зураг (Арктик, Антарктид)", mid: "Дунд өргөргийн, зүүнээс баруун тийш сунасан улс (Монгол)", dist: "Нэг төвөөс бүх цэг хүртэлх зайг зөв хэмжих",
  gc: "Их тойргийн (хамгийн богино) маршрут шулуун зураас болох" };
const KN0 = { "цилиндр": "cyl", "конус": "cone", "азимут": "az", "псевдо": "ps" };
function pOpt(pj, lon0, c0) { const P0 = proj(pj), k = P0.kind;
  return k === "конус" ? { lon0, lat0: c0, lat1: clamp(c0 - 10, -85, 85), lat2: clamp(c0 + 10, -85, 85) } : k === "азимут" ? { lon0, lat0: c0 } : { lon0, lat0: 0 }; }
function goalOk(g, pj, c0) { const p = proj(pj);
  return g === "nav" ? pj === "merc" : g === "area" ? p.prop === "тэнцүү талбайт" : g === "polar" ? p.kind === "азимут" && Math.abs(c0) >= 60 : g === "mid" ? p.kind === "конус" && c0 >= 35 && c0 <= 60
    : g === "dist" ? pj === "aeqd" : pj === "gnom"; }
const circ = (lon, lat, km, n = 40) => Array.from({ length: n + 1 }, (_, q) => GK.dest([lon, lat], q / n * 360, km));
const patch = (lo, la0, la1) => { const r = []; for (let x = lo; x <= lo + 20; x += 2) r.push([x, la0]); for (let y = la0; y <= la1; y += 2) r.push([lo + 20, y]); for (let x = lo + 20; x >= lo; x -= 2) r.push([x, la1]);
  for (let y = la1; y >= la0; y -= 2) r.push([lo, y]); return r; };
function rhumb(a, b, n = 64) { const psi = (f) => Math.log(Math.tan(Math.PI / 4 + f * D2R / 2)), p0 = psi(a[1]), p1 = psi(b[1]);
  return Array.from({ length: n + 1 }, (_, q) => { const t = q / n, ps = p0 + (p1 - p0) * t; return [a[0] + (b[0] - a[0]) * t, (2 * Math.atan(Math.exp(ps)) - Math.PI / 2) * R2D]; }); }
const plen = (pts) => { let s = 0; for (let q = 1; q < pts.length; q++) s += GK.hav(pts[q - 1], pts[q]); return s; };

M.proj = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { log: [], goals: [], tries: 0 };
  let p = null, tv = null, pa = null, ang = { y: 0, x: 0 }, coneKey = "";
  const brd = G.board(1024, 640, { ...BRD, title: "Проекцын зураг" }), r0 = 1.6;
  const Gb = G.globe({ r: r0, at: [3.85, 2.3, -0.25], tilt: 0, grid: false, amb: 0.55, tag: "Бөмбөрцөг — тэнцүү тойрог (Тиссогийн индикатрис)", paint: (c, W, H) => paintG(c, W, H) });
  const sm = K.own("#f59e0b", { op: 0.22, side: true, r: 0.4 }), up = new T.Vector3(0, 1, 0), zA = new T.Vector3(0, 0, 1);
  const sCyl = new T.Mesh(new T.CylinderGeometry(r0 * 1.006, r0 * 1.006, r0 * 2.3, 64, 1, true), sm), sTm = new T.Mesh(new T.CylinderGeometry(r0 * 1.006, r0 * 1.006, r0 * 1.5, 64, 1, true), sm);
  const sCone = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 64, 1, true), sm), sPl = new T.Mesh(new T.CircleGeometry(r0 * 1.25, 48), sm); [sCyl, sTm, sCone, sPl].forEach((m) => { m.renderOrder = 4; Gb.spin.add(m); });
  X.tag(sCyl, "Хөгжүүлэх гадарга (цилиндр)"); X.tag(sCone, "Хөгжүүлэх гадарга (конус — 2 стандарт параллель)"); X.tag(sPl, "Хөгжүүлэх гадарга (шүргэгч хавтгай)"); X.tag(sTm, "Хөндлөн цилиндр");
  function paintG(c, W, H) {
    const X0 = (lo) => (lo + 180) / 360 * W, Y0 = (la) => (90 - la) / 180 * H, lw = W / 2048; c.fillStyle = "#1e3a5f"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(255,255,255,.4)"; c.lineWidth = 1.5 * lw; for (let lo = -180; lo <= 180; lo += 15) { c.beginPath(); c.moveTo(X0(lo), 0); c.lineTo(X0(lo), H); c.stroke(); }
    for (let la = -75; la <= 75; la += 15) { c.beginPath(); c.moveTo(0, Y0(la)); c.lineTo(W, Y0(la)); c.stroke(); } c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 3 * lw; c.beginPath(); c.moveTo(0,
      Y0(0)); c.lineTo(W, Y0(0)); c.stroke();
    const ring = (pts, fill, stroke) => { c.beginPath(); let pr = null; for (const q of pts) { const x = X0(q[0]), y = Y0(q[1]); if (!pr || Math.abs(x - pr) > W / 2) c.moveTo(x, y); else c.lineTo(x, y); pr = x; }
      if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2 * lw; c.stroke(); } };
    for (let la = -60; la <= 75; la += 15 * 2) for (let lo = -165; lo <= 165; lo += 30) ring(circ(lo, la, 450), "rgba(250,204,21,.55)", "#fde047");
    if (pa) { ring(pa.A, "rgba(56,189,248,.35)", "#38bdf8"); ring(pa.B, "rgba(244,114,182,.35)", "#f472b6"); }
  }
  const sVal = (t) => (P.show === "w" ? cmapHex("heat", clamp(t.omega / 60, 0, 1)) : cmapHex("div", clamp(-Math.log2(t.s) / 3, -1, 1)));
  function calc() {
    const lon0 = +P.lon0, c0 = +P.c0; p = proj(P.pj, pOpt(P.pj, lon0, c0)); tv = tissot(p, +P.plon, +P.plat);
    const lo = GK.wrap180(lon0 + 15); pa = { A: patch(lo, 0, 20), B: patch(lo, 60, 80) };
    const pr = (r) => { const o = []; for (const q of r) { const f = p.fwd(q[0], q[1]); if (!f) return NaN; o.push(f); } return parea(o); };
    pa.rP = pr(pa.B) / pr(pa.A); pa.rT = polyArea(pa.B) / polyArea(pa.A);
    const A = [GK.wrap180(lon0 - 70), 35], Bp = [GK.wrap180(lon0 + 60), 58]; pa.gc = gcPath(A, Bp, 64); pa.rh = rhumb(A, [A[0] + GK.wrap180(Bp[0] - A[0]), Bp[1]], 64); pa.dg = plen(pa.gc); pa.dr = plen(pa.rh);
    let mo = 0, s0 = Infinity, s1 = 0; for (let la = -60; la <= 60; la += 30) for (let lo2 = -150; lo2 <= 150; lo2 += 30) { const t = tissot(p, GK.wrap180(lon0 + lo2), la); if (!t) continue;
      mo = Math.max(mo, t.omega); s0 = Math.min(s0, t.s); s1 = Math.max(s1, t.s); }
    pa.mo = mo; pa.s0 = s0; pa.s1 = s1;
  }
  function scene() {
    const k = KN0[p.kind] || "ps", c0 = +P.c0, lon0 = +P.lon0; sCyl.visible = k === "cyl" && P.pj !== "tmerc"; sTm.visible = P.pj === "tmerc"; sCone.visible = k === "cone"; sPl.visible = k === "az";
    sTm.quaternion.setFromUnitVectors(up, Gb.ll(0, lon0 + 90, 1).normalize());
    if (k === "cone") { const key = String(c0); if (key !== coneKey) { coneKey = key; const f1 = clamp(c0 - 10, -85, 85) * D2R, f2 = clamp(c0 + 10, -85, 85) * D2R, y1 = r0 * Math.sin(f1),
      y2 = r0 * Math.sin(f2), q1 = r0 * Math.cos(f1),
      q2 = r0 * Math.cos(f2), sl = (q2 - q1) / ((y2 - y1) || 1e-6), yA = y1 - 0.55 * r0 * Math.sign(c0 || 1), yB = y2 + 0.5 * r0 * Math.sign(c0 || 1), rA = Math.max(0.02, q1 + (yA - y1) * sl),
        rB = Math.max(0.02, q1 + (yB - y1) * sl);
      const top = Math.max(yA, yB), bot = Math.min(yA, yB); sCone.geometry.dispose(); sCone.geometry = new T.CylinderGeometry(top === yA ? rA : rB, top === yA ? rB : rA, top - bot, 64, 1, true);
        sCone.position.y = (top + bot) / 2; } }
    if (k === "az") { const n = Gb.ll(c0, lon0, 1).normalize(); sPl.quaternion.setFromUnitVectors(zA, n); sPl.position.copy(n).multiplyScalar(r0 * 1.004); }
    Gb.repaint();
  }
  function draw() {
    const c = brd.ctx, W = brd.cw, H = brd.ch; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H); title(c, W, `${p.label} — ${p.kind}, ${p.prop}`, "λ₀ = " + P.lon0 + "°");
    const Mp = GK.map2d(c, { x: 6, y: 40, w: 640, h: 560, proj: p, pad: 10 }); c.fillStyle = "#f8fafc"; c.fillRect(6, 40, 640, 560); Mp.bg("#dbeafe").grat(15, { color: "rgba(30,64,175,.35)" });
    for (let la = -75; la <= 75; la += 15 * 2) for (let lo = -165; lo <= 165; lo += 30) { const t = tissot(p, GK.wrap180(lo), la); if (!t) continue; Mp.poly(circ(GK.wrap180(lo), la, 450), sVal(t),
      "rgba(15,23,42,.55)", 0.8); }
    Mp.poly(pa.A, "rgba(56,189,248,.35)", "#0284c7", 2).poly(pa.B, "rgba(244,114,182,.35)", "#db2777", 2); Mp.text(GK.centroid(pa.A), "А", { size: 15, color: "#075985" }).text(GK.centroid(pa.B), "Б",
      { size: 15, color: "#9d174d" });
    Mp.line(pa.gc, "#7c3aed", 2.6).line(pa.rh, "#ea580c", 2.2, [8, 5]);
    if (tv) Mp.poly(circ(+P.plon, +P.plat, 700, 48), null, "#0f172a", 3); Mp.pt([+P.plon, +P.plat], 4.5, "#facc15", "#0f172a").frame();
    const lg = P.show === "w" ? [["ω = 0°", cmapHex("heat", 0)], ["30°", cmapHex("heat", 0.5)], ["≥ 60°", cmapHex("heat", 1)]] : [["s = ⅛", cmapHex("div", 1)], ["s = 1", cmapHex("div", 0)], ["s = 8",
      cmapHex("div", -1)]];
    lg.forEach(([t, col], q) => { c.fillStyle = col; c.fillRect(12 + q * 92, 612, 16, 14); c.strokeStyle = "#475569"; c.strokeRect(12.5 + q * 92, 612.5, 15, 13); tx(c, t, 32 + q * 92, 619, { s: 12.5, w: 700 }); });
    tx(c, "— их тойрог   - - локсодром", 300, 619, { s: 12.5, w: 700, c: "#4c1d95" });
    let y = box(c, 654, 40, 364, 250, `Тиссогийн эллипс: ${nf(+P.plat, 0)}°, ${nf(+P.plon, 0)}°`);
    const L1 = tv ? [[`h (меридиан дагуу) = ${nf(tv.h, 4)}`], [`k (параллель дагуу) = ${nf(tv.k, 4)}`], [`s = h·k·sin θ′ (талбай) = ${nf(tv.s, 4)}`, Math.abs(tv.s - 1) < 1e-3 ? "#15803d" : "#b45309", 800],
      [`ω (өнцгийн хамгийн их гажилт) = ${nf(tv.omega, 2)}°`, tv.omega < 0.01 ? "#15803d" : "#b45309", 800], [`a = ${nf(tv.a, 4)}, b = ${nf(tv.b, 4)}, a/b = ${nf(tv.a / tv.b, 3)}`],
      [tv.omega < 0.01 ? "Тэнцүү өнцөгт (конформ) — тойрог хэвээр" : Math.abs(tv.s - 1) < 1e-3 ? "Тэнцүү талбайт — талбай хадгалагдана" : "Талбай ба өнцөг хоёулаа гажина", "#1d4ed8", 700]]
      : [["Энэ цэг проекцын хүрээнээс гадна", "#b91c1c", 700]];
    y = lns(c, L1, 666, y, 340, 22, 13.5); tx(c, `Тор (±60°): ω ≤ ${nf(pa.mo, 1)}°, s ${nf(pa.s0, 2)}…${nf(pa.s1, 2)}`, 666, y + 4, { s: 13, w: 700, c: "#475569", max: 340 });
    y = box(c, 654, 298, 364, 150, "Талбай ба зай");
    lns(c, [[`Б/А талбай: зураг дээр ${nf(pa.rP, 3)} · бодит ${nf(pa.rT, 3)}`, Math.abs(pa.rP / pa.rT - 1) < 0.01 ? "#15803d" : "#b91c1c", 800],
      [`Их тойрог ${nfi(pa.dg)} км · локсодром ${nfi(pa.dr)} км (+${nf((pa.dr / pa.dg - 1) * 100, 1)} %)`], [`Б (60–80°) нь А (0–20°)-аас ${nf(1 / pa.rT, 2)} дахин бага (бодит)`, "#475569"]], 666, y, 340, 22, 13.5);
    const g = P.goal, okG = goalOk(g, P.pj, +P.c0); y = box(c, 654, 456, 364, 178, "Зорилго", { hd: st.goals.includes(g) ? "#dcfce7" : "#fef3c7" });
    y = wrapT(c, PGOAL[g], 666, y, 340, 19, { s: 13.5, w: 700 }); lns(c, [[`Сонгосон: ${p.label}`], [st.goals.includes(g) ? "Шийдсэн ✓" : "«Зорилгыг шалгах» дарж сонголтоо батална",
      st.goals.includes(g) ? "#15803d" : "#64748b", 700],
      [`Шийдсэн зорилго: ${st.goals.length} / 6`, "#334155"]], 666, y + 4, 340, 21, 13); void okG;
    brd.dirty();
  }
  function chart() { const h = [], k = [], s = []; for (let la = 0; la <= 85; la += 5) { const t = tissot(p, +P.lon0, la); if (!t) continue; const cl = (v) => clamp(v, 0.01, 1000);
    h.push([la, +cl(t.h).toFixed(4)]); k.push([la, +cl(t.k).toFixed(4)]); s.push([la, +cl(t.s).toFixed(4)]); } X.plotSet(0, h); X.plotSet(1, k); X.plotSet(2, s); }
  function refresh() { calc(); scene(); draw(); chart(); }
  function score() {
    const L0 = st.log, kinds = new Set(L0.map((r) => proj(r[0]).kind).filter((k) => k !== "псевдо")), lats = new Set(L0.map((r) => r[2])), pjs = new Set(L0.map((r) => r[0]));
    const c1 = kinds.size >= 3, c2 = lats.size >= 3, c3 = L0.some((r) => r[6] < 0.05 && Math.abs(r[5] - 1) > 0.05) && L0.some((r) => Math.abs(r[5] - 1) < 0.01 && r[6] > 1), ng = Math.min(3,
      st.goals.length), c5 = pjs.size >= 2;
    const sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + ng * 10 + (c5 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Цилиндр, конус, азимутын проекцод хэмжсэн (${kinds.size} төрөл, 25)<br>${ok(c2)} ${lats.size} өөр өргөрөгт Тиссогийн утга бүртгэсэн (≥ 3, 15)<br>` +
      `${ok(c3)} Тэнцүү өнцөгт (ω = 0, s ≠ 1) ба тэнцүү талбайт (s = 1, ω &gt; 0) проекцыг жишсэн (15)<br>${ok(ng >= 3)} Зорилгод тохирох проекц: ${st.goals.length} шийдсэн (3 × 10)<br>` +
      `${ok(c5)} Б/А талбайн харьцааг ${pjs.size} проекцод бүртгэж бодит ${nf(pa.rT, 3)}-тай жишсэн (≥ 2, 15)<br>` +
      `Лавлах: Меркаторт s = sec²φ (60°-д 4, 80°-д 33); ямар ч проекц өнцөг ба талбайг зэрэг хадгалж чадахгүй (Гауссын теорем).`);
    X.step(5);
  }
  return {
    title: "Газрын зургийн проекц: Тиссогийн эллипсээр гажилтыг харьцуулах",
    goal: "Цилиндр, конус, азимутын болон псевдо проекцыг бөмбөрцөг дээрх <b>хөгжүүлэх гадарга</b>-тай нь харж, <b>Тиссогийн эллипс</b>-ээр (h, k, s, ω) талбай, өнцөг, зайн гажилтыг хэмжих; " +
      "өндөр ба нам өргөргийн ижил хэмжээтэй талбайн харьцаа, их тойрог ба локсодромыг харьцуулж, <b>зорилгод тохирох проекц</b>-ийг сонгох.",
    kit: ["14 проекц (R = 1 бөмбөрцөг)", "Тиссогийн индикатрис (тоон уламжлал)", "Бөмбөрцөг ба хөгжүүлэх гадарга (цилиндр, конус, хавтгай)", "Туршилтын талбай А (0–20°), Б (60–80°)",
      "Их тойрог ба локсодром", "6 зорилгын даалгавар"],
    theory: "Бөмбөрцөг дээрх жижиг тойрог проекцод <b>Тиссогийн эллипс</b> болно: a, b — хамгийн их, бага масштаб; h — меридиан, k — параллель дагуух масштаб; <b>s = a·b</b> — талбайн масштаб; " +
      "<b>ω = 2·arcsin((a − b)/(a + b))</b> — өнцгийн хамгийн их гажилт.<br><b>Тэнцүү өнцөгт (конформ)</b>: a = b, ω = 0 (Меркатор, Ламбертын конус, стереографик). <b>Тэнцүү талбайт</b>: s = 1 " +
      "(Ламбертын цилиндр, Альберс, Мольвейде, синусоид). <b>Тэнцүү зайт</b>: нэг чиглэлд масштаб 1 (азимутын тэнцүү зайт — төвөөс). Гномон — их тойрог шулуун; Меркатор — локсодром шулуун.<br>" +
      "Хөгжүүлэх гадарга: цилиндр (экватор/меридианд шүргэнэ), конус (2 стандарт параллельд огтлоно — гажилт тэдгээрийн хооронд бага), хавтгай (нэг цэгт шүргэнэ).",
    safety: "Компьютерийн ажил. Талбай, нягтралыг харьцуулах сэдэвчилсэн зураг тэнцүү талбайт проекцтой байх ёстой; Меркаторын зураг дээр өндөр өргөргийн улсын хэмжээг харьцуулж " +
      "дүгнэлт гаргахгүй. Өөр проекцтой давхаргыг GIS программд нэг проекц руу шилжүүлсний дараа л давхарлана.",
    steps: ["Проекцыг сонгож бөмбөрцөг дээрх хөгжүүлэх гадарга ба зураг дээрх Тиссогийн эллипсийг харна.", "Цэгийн өргөрөгийг 0 → 80° өөрчилж h, k, s, ω-г 3 ба түүнээс олон өргөрөгт «Хэмжилт бүртгэх».",
      "Цилиндр, конус, азимутын проекц тус бүрээр давтана; тэнцүү өнцөгт ба тэнцүү талбайт проекцыг жишнэ.", "А ба Б талбайн харьцаа, их тойрог ба локсодромыг харьцуулна.",
      "Зорилго бүрд тохирох проекц (ба төв өргөрөг)-ийг сонгож «Зорилгыг шалгах».", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "pj", n: "Проекц", opts: PROJS.map((k) => { const q = proj(k); return [k, `${q.label} (${q.kind})`]; }), v: "merc" },
      { k: "lon0", n: "Төв меридиан λ₀", u: "°", min: -180, max: 180, step: 15, v: 15 },
      { k: "c0", n: "Төв өргөрөг (азимут: төв; конус: φ₁,₂ = c ∓ 10°)", u: "°", min: -90, max: 90, step: 5, v: 45 },
      { k: "plat", n: "Хэмжих цэг: өргөрөг", u: "°", min: -85, max: 85, step: 5, v: 60 },
      { k: "plon", n: "Хэмжих цэг: уртраг", u: "°", min: -180, max: 180, step: 5, v: 30 },
      { k: "show", n: "Эллипсийн өнгө", opts: [["s", "Талбайн масштаб s"], ["w", "Өнцгийн гажилт ω"]], v: "s" },
      { k: "goal", n: "Зорилго", opts: Object.keys(PGOAL).map((k) => [k, PGOAL[k].split(":")[0].split(" (")[0]]), v: "nav" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "goal", n: "Зорилгыг шалгах", icon: "check" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Өргөрөг φ, ° (төв меридиан дагуу)", y: "Масштаб (лог)", type: "line", logy: true, series: [{ n: "h — меридиан", c: "#2563eb" }, { n: "k — параллель", c: "#16a34a" }, { n: "s — талбай", c: "#dc2626" }] },
    cols: ["Проекц", "Төрөл", "Шинж", "φ, °", "h", "k", "s", "ω, °", "Б/А (зураг)", "Б/А (бодит)"],
    view: K.view({ w: 12.6, h: 7.4, target: [0, 1.75, 0.2], dir: [0, 0.55, 1] }),
    reset() { st.log = []; st.goals = []; st.tries = 0; X.clearRows(); X.result(null); refresh(); },
    onParam(k) { refresh(); X.step(k === "pj" ? 0 : k === "plat" || k === "plon" ? 1 : k === "goal" ? 4 : 2); },
    onAction(k) {
      if (k === "rec") { if (!tv) { X.note("Энэ цэг проекцын хүрээнээс гадна — өөр цэг сонгоно уу", true); return; }
        X.row([p.label, p.kind, p.prop, +P.plat, nf(tv.h, 4), nf(tv.k, 4), nf(tv.s, 4), nf(tv.omega, 2), nf(pa.rP, 3), nf(pa.rT, 3)]);
        st.log.push([P.pj, +P.c0, +P.plat, +tv.h.toFixed(5), +tv.k.toFixed(5), +tv.s.toFixed(5), +tv.omega.toFixed(4), Number.isFinite(pa.rP) ? +pa.rP.toFixed(4) : 0]); if (st.log.length > 40) st.log.shift();
        X.note(`Бүртгэв: ${p.label}, φ = ${P.plat}° — s = ${nf(tv.s, 3)}, ω = ${nf(tv.omega, 1)}°`); X.step(3); }
      else if (k === "goal") { st.tries++; const g = P.goal, o = goalOk(g, P.pj, +P.c0); if (o && !st.goals.includes(g)) st.goals.push(g);
        X.note(o ? `Зөв: ${p.label} — ${PGOAL[g].split(":")[0]}` : `${p.label} энэ зорилгод тохиромжгүй (${p.prop}) — дахин сонго`, !o); draw(); X.step(4); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); const ty = -(90 + +P.lon0) * D2R, tx0 = clamp(+P.c0 * 0.7 - 15, -55, 55) * D2R; let d = ty - ang.y; d -= TAU * Math.round(d / TAU);
      ang.y += d * Math.min(1, dt * 3); ang.x += (tx0 - ang.x) * Math.min(1, dt * 3); Gb.spin.rotation.y = ang.y; Gb.g.rotation.x = ang.x; },
    read: () => [["Проекц", p ? p.label : "—"], ["Шинж", p ? p.prop : "—"], ["h", nf(tv?.h, 4)], ["k", nf(tv?.k, 4)], ["s (талбай)", nf(tv?.s, 4)], ["ω (өнцөг)", nf(tv?.omega, 2), "°"],
      ["Б/А талбай (зураг)", nf(pa?.rP, 3)], ["Шийдсэн зорилго", st.goals.length + " / 6"]],
    busy: () => false,
    snap: () => pack({ log: st.log, goals: st.goals, tries: st.tries }),
    load(s) {
      if (!s || typeof s !== "object") return; st.tries = Math.round(num(s.tries, 0, 1e6, 0)); st.goals = arr(s.goals, 6).filter((g, i, a) => PGOAL[g] && a.indexOf(g) === i);
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [oneOf(r[0], PROJS, "merc"), num(r[1], -90, 90, 0), num(r[2], -85, 85, 0), num(r[3], 0, 1e4, 1), num(r[4], 0, 1e4, 1),
        num(r[5], 0, 1e6, 1), num(r[6], 0, 180, 0), num(r[7], 0, 1e4, 0)]);
      refresh();
    },
    dispose() { sCone.geometry.dispose(); sCyl.geometry.dispose(); sTm.geometry.dispose(); sPl.geometry.dispose(); },
  };
};

/* ======================= georef — геореференс: GCP, Хелмерт / аффин / полином, RMSE, resample ======================= */
const TRN = { hel: ["Хелмерт (ижил хэлбэр), 4 параметр", 2, 4], aff: ["Аффин, 6 параметр", 3, 6], pol2: ["2-р эрэмбийн полином, 12 параметр", 6, 12] };
const SW = 900, SH = 600; // скан зургийн хэмжээ, px
// жижиг шугаман систем (Гаусс, хэсэгчилсэн тэргүүлэгч элемент); сингуляр → null
function solve(A, b) { const n = b.length, M0 = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M0[r][c]) > Math.abs(M0[p][c])) p = r; if (Math.abs(M0[p][c]) < 1e-10) return null; [M0[c], M0[p]] = [M0[p], M0[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = M0[r][c] / M0[c][c]; for (let k = c; k <= n; k++) M0[r][k] -= f * M0[c][k]; } }
  return M0.map((r, i) => r[n] / r[i]); }
const basis = (t, u, v) => (t === "pol2" ? [1, u, v, u * v, u * u, v * v] : [1, u, v]);
// хамгийн бага квадрат: src [[u, v]] → dst [[x, y]]; Хелмерт — хамтын 4 үл мэдэгдэгч, бусад нь x, y тус тусдаа
function lsq(t, src, dst) {
  const n = src.length; if (n < TRN[t][1]) return null;
  if (t === "hel") { const A = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], b = [0, 0, 0, 0];
    for (let i = 0; i < n; i++) { const [u, v] = src[i], [x, y] = dst[i], r1 = [u, -v, 1, 0], r2 = [v, u, 0, 1];
      for (let a = 0; a < 4; a++) { b[a] += r1[a] * x + r2[a] * y; for (let c = 0; c < 4; c++) A[a][c] += r1[a] * r1[c] + r2[a] * r2[c]; } }
    const s = solve(A, b); return s && ((u, v) => [s[0] * u - s[1] * v + s[2], s[1] * u + s[0] * v + s[3]]); }
  const m = basis(t, 0, 0).length, A = Array.from({ length: m }, () => new Array(m).fill(0)), bx = new Array(m).fill(0), by = new Array(m).fill(0);
  for (let i = 0; i < n; i++) { const f = basis(t, src[i][0], src[i][1]); for (let a = 0; a < m; a++) { bx[a] += f[a] * dst[i][0]; by[a] += f[a] * dst[i][1]; for (let c = 0; c < m; c++) A[a][c] += f[a] * f[c]; } }
  const sx = solve(A, bx), sy = solve(A, by); if (!sx || !sy) return null;
  return (u, v) => { const f = basis(t, u, v); let x = 0, y = 0; for (let a = 0; a < m; a++) { x += sx[a] * f[a]; y += sy[a] * f[a]; } return [x, y]; };
}
const pxN = (p) => [(p[0] - SW / 2) / (SW / 2), -(p[1] - SH / 2) / (SW / 2)], mN = (p) => [(p[0] - 960) / 960, (p[1] - 600) / 960];
function grData(seed) {
  const R = rx(hash(seed, "geo")), th = (3 + 4 * R()) * (R() < 0.5 ? -1 : 1) * D2R, s0 = 0.4 * (1 + (R() - 0.5) * 0.04), an = 1 + (R() - 0.5) * 0.03, sh = (R() - 0.5) * 0.03;
  const w = [0, 0, 0, 0].map(() => (R() - 0.5) * 7), c0 = [SW / 2 + (R() - 0.5) * 30, SH / 2 + (R() - 0.5) * 20];
  const fwd = (x, y) => { const X0 = x - 960, Y0 = y - 600, u = X0 / 960, v = Y0 / 600, a = (Math.cos(th) * X0 - Math.sin(th) * Y0) * s0 * an + sh * Y0 * s0, b = (Math.sin(th) * X0 + Math.cos(th) * Y0) * s0;
    return [c0[0] + a + w[0] * u * u + w[1] * u * v, c0[1] - b + w[2] * v * v + w[3] * u * v]; };
  const ew = [0, 1, 2].map((k) => { const y = 260 + k * 340 + (R() - 0.5) * 80, d = (R() - 0.5) * 90; return [[0, y - d], [1920, y + d]]; });
  const ns = [0, 1, 2].map((k) => { const x = 380 + k * 580 + (R() - 0.5) * 120, d = (R() - 0.5) * 110; return [[x - d, 0], [x + d, 1200]]; });
  const yc = 430 + R() * 300, ph = R() * TAU, riv = []; for (let x = 0; x <= 1920; x += 30) riv.push([x, yc + 140 * Math.sin(x / 420 + ph) + 30 * Math.sin(x / 130)]);
  const feats = []; ew.forEach((e, a) => ns.forEach((n2, b) => { const X0 = segX(e[0], e[1], n2[0], n2[1]); if (X0) feats.push({ n: `Уулзвар ${a + 1}-${b + 1}`, p: X0, k: "x" }); }));
  ns.forEach((n2, b) => { for (let q = 0; q < riv.length - 1; q++) { const X0 = segX(n2[0], n2[1], riv[q], riv[q + 1]); if (X0) { feats.push({ n: `Гүүр (${b + 1}-р зам)`, p: X0, k: "b" }); break; } } });
  let g = 0; while (feats.length < 13 && g++ < 300) { const p = [200 + R() * 1520, 150 + R() * 900]; if (feats.every((f) => dist(f.p, p) > 220) && lineDist(p,
    riv) > 60) feats.push({ n: feats.some((f) => f.k === "m") ? "Худаг" : "Хөшөө", p, k: feats.some((f) => f.k === "m") ? "w" : "m" }); }
  const sym = feats.filter((f) => f.k !== "x"); R.shuffle(sym); const bad = new Set(sym.slice(0, 2).map((f) => f.n));
  feats.forEach((f) => { const t = fwd(f.p[0], f.p[1]), a = R() * TAU, bl = bad.has(f.n) ? 14 + R() * 14 : 0, nz = [R.g() * 0.35, R.g() * 0.35]; f.bad = bad.has(f.n);
    f.sym = [t[0] + Math.cos(a) * bl + nz[0], t[1] + Math.sin(a) * bl + nz[1]]; f.tp = t; const e = 2 + R() * 4, b2 = R() * TAU; f.auto = [f.sym[0] + Math.cos(b2) * e, f.sym[1] + Math.sin(b2) * e]; });
  const blk = []; for (let q = 0; q < 26; q++) { const p = [80 + R() * 1760, 80 + R() * 1040]; if (lineDist(p, riv) > 50 && ew.every((e) => lineDist(p, e) > 30) && ns.every((e) => lineDist(p,
    e) > 30)) blk.push([p, 30 + R() * 40, 20 + R() * 30]); }
  return { fwd, th, s0, ew, ns, riv, feats, blk, R };
}
function scanDraw(Dg) { // хуучин цаасан зургийн скан (зохиомол): шар цаас, нугалаас, толбо, нарийн тор
  const cv = document.createElement("canvas"); cv.width = SW; cv.height = SH; const c = cv.getContext("2d"), R = rx(hash(Dg.R.int(1, 1e9), "paper")), F = Dg.fwd;
  c.fillStyle = "#efe3c2"; c.fillRect(0, 0, SW, SH); for (let q = 0; q < 26; q++) { c.fillStyle = `rgba(150,110,50,${0.03 + R() * 0.05})`; c.beginPath(); c.arc(R() * SW, R() * SH, 20 + R() * 90, 0, TAU); c.fill(); }
  const L0 = (pts, col, lw) => { c.beginPath(); pts.forEach((p, i) => { const q = F(p[0], p[1]); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.strokeStyle = col; c.lineWidth = lw;
    c.lineJoin = c.lineCap = "round"; c.stroke(); };
  const dens = (a, b) => Array.from({ length: 41 }, (_, q) => [lerp(a[0], b[0], q / 40), lerp(a[1], b[1], q / 40)]);
  c.setLineDash([2, 4]); for (let x = 0; x <= 1920; x += 240) L0(dens([x, 0], [x, 1200]), "rgba(80,60,40,.35)", 1); for (let y = 0; y <= 1200; y += 240) L0(dens([0, y], [1920, y]), "rgba(80,60,40,.35)", 1);
    c.setLineDash([]);
  L0(Dg.riv, "#5b8fb9", 7); L0(Dg.riv, "#8fb6d6", 3);
  for (const e of Dg.ew.concat(Dg.ns)) { const d = dens(e[0], e[1]); L0(d, "#5a3b22", 6.5); L0(d, "#e9cf9a", 3.2); }
  for (const [p, w0, h0] of Dg.blk) { const q = [F(p[0] - w0 / 2, p[1] - h0 / 2), F(p[0] + w0 / 2, p[1] - h0 / 2), F(p[0] + w0 / 2, p[1] + h0 / 2), F(p[0] - w0 / 2, p[1] + h0 / 2)];
    c.beginPath(); q.forEach((r, i) => (i ? c.lineTo(r[0], r[1]) : c.moveTo(r[0], r[1]))); c.closePath(); c.fillStyle = "#6b4f3a"; c.fill(); }
  for (const f of Dg.feats) { const [x, y] = f.sym; if (f.k === "b") { c.strokeStyle = "#1f2937"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 7, y - 5); c.lineTo(x + 7, y - 5); c.moveTo(x - 7, y + 5);
    c.lineTo(x + 7, y + 5); c.stroke(); }
    else if (f.k === "m") { c.fillStyle = "#1f2937"; c.beginPath(); c.moveTo(x, y - 7); c.lineTo(x + 6, y + 5); c.lineTo(x - 6, y + 5); c.closePath(); c.fill(); }
    else if (f.k === "w") { c.strokeStyle = "#1e3a8a"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.stroke(); c.fillStyle = "#1e3a8a"; c.fillRect(x - 1.2, y - 1.2, 2.4, 2.4); } }
  c.font = "italic 600 15px Georgia, serif"; c.fillStyle = "#3f2d1d"; for (const f of Dg.feats) if (f.k !== "x") c.fillText(f.k === "b" ? "гүүр" : f.k === "m" ? "хөшөө" : "худаг", f.sym[0] + 9, f.sym[1] - 8);
  c.strokeStyle = "rgba(120,90,50,.3)"; c.lineWidth = 2; c.beginPath(); c.moveTo(SW * 0.5 + 6, 0); c.lineTo(SW * 0.5 - 4, SH); c.moveTo(0, SH * 0.52); c.lineTo(SW, SH * 0.49); c.stroke();
  const im = c.getImageData(0, 0, SW, SH); for (let k = 0; k < im.data.length; k += 4) { const n = (R() - 0.5) * 14; im.data[k] += n; im.data[k + 1] += n; im.data[k + 2] += n; } c.putImageData(im, 0, 0);
  return { cv, data: c.getImageData(0, 0, SW, SH).data };
}

M.georef = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), gcp: [], log: [], badRm: 0, rs: [] };
  let Dg = null, scan = null, T0 = null, fit = null, rect = null, dB = false, tB = 0;
  const brd = G.board(1024, 640, { ...BRD, title: "Геореференс" }), ow = G.low ? 256 : 384, oh = Math.round(ow / 1.6), ocv = document.createElement("canvas"); ocv.width = ow; ocv.height = oh;
  const octx = ocv.getContext("2d"), oim = octx.createImageData(ow, oh);
  const S = mkStack(X, K, G, { ...LAY, names: ["Лавлах вектор (газрын координат, м)", "Ректификацласан зураг", "Скан зураг (пикселийн координат)"], cols: ["#0f766e", "#2563eb", "#a16207"] });
  const tie = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: X.col("#f59e0b"), transparent: true, opacity: 0.9 })); tie.geometry.setAttribute("position",
    new T.BufferAttribute(new Float32Array(13 * 6), 3));
  tie.renderOrder = 9; K.root.add(tie);
  const fsel = () => clamp(Math.round(+P.gf), 1, Dg.feats.length) - 1, cur = () => { const f = Dg.feats[fsel()]; return [f.auto[0] + +P.dx, f.auto[1] + +P.dy]; };
  const gp = (g) => { const f = Dg.feats[g.f]; return [f.auto[0] + g.dx, f.auto[1] + g.dy]; };
  const G3 = () => [0, 2, 7].map((f) => ({ f, dx: 0, dy: 0 })); // эхлэл: 3 уулзвар (автомат байрлал) — чөлөөний зэрэг 0
  function build(sync = true) { Dg = grData(st.seed); scan = scanDraw(Dg); const g = dem(st.seed, "plain"); if (!T0) T0 = baseTerrain(G, g, 3); else T0.set(g, { rebase: true }); if (sync) syncSl(); compute(); }
  function syncSl() { const g = st.gcp.find((q) => q.f === fsel()); X.setParam("dx", g ? g.dx : 0); X.setParam("dy", g ? g.dy : 0); }
  function compute() {
    const t = P.tr, G0 = st.gcp.filter((g) => g.f < Dg.feats.length), src = G0.map((g) => pxN(gp(g))), dst = G0.map((g) => Dg.feats[g.f].p), fw = lsq(t, src, dst), iv = lsq(t, dst.map(mN), G0.map((g) => pxN(gp(g))));
    const mpx = 1 / Dg.s0; fit = { t, n: G0.length, ok: !!fw && !!iv, res: [], rmse: NaN, cp: NaN, ncp: 0, mx: NaN, bad: G0.filter((g) => Dg.feats[g.f].bad).length, dof: 2 * G0.length - TRN[t][2] };
    if (fit.ok) { let se = 0; G0.forEach((g, k) => { const q = fw(src[k][0], src[k][1]), r = [q[0] - dst[k][0], q[1] - dst[k][1]].map((v) => (Math.abs(v) < 1e-6 ? 0 : v)); fit.res.push({ f: g.f, r,
      d: Math.hypot(r[0], r[1]) }); se += r[0] ** 2 + r[1] ** 2; });
      fit.rmse = Math.sqrt(se / G0.length); fit.rmsePx = fit.rmse / mpx; fit.mx = Math.max(...fit.res.map((r) => r.d)); let sc = 0, nc = 0;
      Dg.feats.forEach((f, k) => { if (G0.some((g) => g.f === k)) return; const q = fw(...pxN(f.tp)); sc += (q[0] - f.p[0]) ** 2 + (q[1] - f.p[1]) ** 2; nc++; }); fit.cp = nc ? Math.sqrt(sc / nc) : NaN; fit.ncp = nc;
      const f0 = lsq(t, G0.map((g) => pxN(Dg.feats[g.f].tp)), dst); let s0 = 0; if (f0) dst.forEach((d, k) => { const q = f0(...pxN(Dg.feats[G0[k].f].tp)); s0 += (q[0] - d[0]) ** 2 + (q[1] - d[1]) ** 2; });
      fit.ideal = f0 ? Math.sqrt(s0 / G0.length) / mpx : NaN; fit.inv = iv; rectify(); if (!st.rs.includes(P.rs)) st.rs.push(P.rs); }
    draw(); drawP(); ties();
  }
  function rectify() { // гаралтын нүд бүрийн газрын координатаас скан руу (урвуу хувиргалт) → хамгийн ойрын / билинеар
    const D0 = scan.data, o = oim.data, bil = P.rs === "bil";
    for (let j = 0; j < oh; j++) for (let i = 0; i < ow; i++) { const x = (i + 0.5) / ow * 1920, y = 1200 - (j + 0.5) / oh * 1200, q = fit.inv(...mN([x, y])), px = q[0] * SW / 2 + SW / 2,
      py = -q[1] * SW / 2 + SH / 2, k = (j * ow + i) * 4;
      if (!(px >= 0 && py >= 0 && px < SW - 1 && py < SH - 1)) { o[k] = 203; o[k + 1] = 213; o[k + 2] = 225; o[k + 3] = 255; continue; }
      if (!bil) { const s = (Math.round(py) * SW + Math.round(px)) * 4; o[k] = D0[s]; o[k + 1] = D0[s + 1]; o[k + 2] = D0[s + 2]; o[k + 3] = 255; continue; }
      const x0 = Math.floor(px), y0 = Math.floor(py), fx = px - x0, fy = py - y0, s = (y0 * SW + x0) * 4, s1 = s + 4, s2 = s + SW * 4, s3 = s2 + 4;
      for (let c = 0; c < 3; c++) o[k + c] = (D0[s + c] * (1 - fx) + D0[s1 + c] * fx) * (1 - fy) + (D0[s2 + c] * (1 - fx) + D0[s3 + c] * fx) * fy; o[k + 3] = 255; }
    octx.putImageData(oim, 0, 0); rect = ocv;
  }
  function refVec(c, F, lw = 1, lab = true) {
    const pl = (pts, col, w) => strokeL(c, F, pts, col, w * lw); pl(Dg.riv, "#0284c7", 3); for (const e of Dg.ew.concat(Dg.ns)) pl(e, "#0f766e", 2.2);
    Dg.feats.forEach((f, k) => { const x = F.X(f.p[0]), y = F.Y(f.p[1]), on = st.gcp.some((g) => g.f === k); dot(c, x, y, (on ? 5 : 3.5) * lw, on ? "#f59e0b" : "#0f766e", "#ffffff", 1.2 * lw);
      if (lab) tx(c, String(k + 1), x + 6 * lw, y - 7 * lw, { s: 12 * lw, w: 800, c: "#134e4a", halo: "#ffffff" }); });
  }
  function draw() {
    const c = brd.ctx, W = brd.cw, H = brd.ch, f = Dg.feats[fsel()], cp = cur(), mpx = 1 / Dg.s0; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H);
    title(c, W, `Геореференс — ${TRN[P.tr][0]}`, "зохиомол скан зураг");
    // скан
    const sx = 6, sy = 40, sw = 510, shh = 340, k0 = Math.min(sw / SW, shh / SH), ox = sx + (sw - SW * k0) / 2, oy = sy + (shh - SH * k0) / 2; c.fillStyle = "#cbd5e1"; c.fillRect(sx, sy, sw, shh);
      c.drawImage(scan.cv, ox, oy, SW * k0, SH * k0);
    st.gcp.forEach((g) => { const p = gp(g), x = ox + p[0] * k0, y = oy + p[1] * k0, r = fit.ok ? fit.res.find((q) => q.f === g.f) : null;
      if (r) { const ex = r.r[0] / mpx * 10 * k0, ey = -r.r[1] / mpx * 10 * k0; c.strokeStyle = "#dc2626"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + ex, y + ey); c.stroke(); }
      c.strokeStyle = "#f59e0b"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 7, y); c.lineTo(x + 7, y); c.moveTo(x, y - 7); c.lineTo(x, y + 7); c.stroke(); tx(c, String(g.f + 1), x + 5, y - 9, { s: 12,
        w: 800, c: "#9a3412", halo: "#fff" }); });
    { const x = ox + cp[0] * k0, y = oy + cp[1] * k0; ringMk(c, x, y, 10, "#2563eb", 2.5); }
    tx(c, "Скан (px) · улаан сум — үлдэгдэл ×10", sx + 8, sy + shh - 12, { s: 12, w: 700, c: "#1e293b", halo: "rgba(255,255,255,.85)" });
    // томруулагч (×6)
    const zx = 6, zy = 388, zw = 250, zh = 246, Z = 6; c.save(); c.beginPath(); c.rect(zx, zy, zw, zh); c.clip(); c.fillStyle = "#cbd5e1"; c.fillRect(zx, zy, zw, zh); c.imageSmoothingEnabled = true;
    c.drawImage(scan.cv, cp[0] - zw / Z / 2, cp[1] - zh / Z / 2, zw / Z, zh / Z, zx, zy, zw, zh); c.strokeStyle = "#2563eb"; c.lineWidth = 1.5; c.beginPath();
    c.moveTo(zx + zw / 2, zy); c.lineTo(zx + zw / 2, zy + zh); c.moveTo(zx, zy + zh / 2); c.lineTo(zx + zw, zy + zh / 2); c.stroke(); ringMk(c, zx + zw / 2, zy + zh / 2, 9, "#2563eb", 2); c.restore();
    c.strokeStyle = "#475569"; c.strokeRect(zx + 0.5, zy + 0.5, zw - 1, zh - 1); tx(c, `${fsel() + 1}. ${f.n} · ×${Z}`, zx + 8, zy + 14, { s: 12.5, w: 800, c: "#0f172a", halo: "#fff", max: zw - 16 });
    tx(c, `Курсор: ${nf(cp[0], 1)}, ${nf(cp[1], 1)} px`, zx + 8, zy + zh - 12, { s: 12, w: 700, c: "#0f172a", halo: "#fff" });
    // үр дүнгийн мэдээлэл
    let y = box(c, 262, 388, 254, 246, "Хувиргалт");
    const L1 = [[`GCP: ${fit.n} (хамгийн багадаа ${TRN[P.tr][1]})`, fit.n >= TRN[P.tr][1] ? "#0f172a" : "#b91c1c", 800], fit.ok ? [`Чөлөөний зэрэг: ${fit.dof}`,
      fit.dof === 0 ? "#b45309" : "#334155"] : ["Хувиргалт тооцогдоогүй", "#b91c1c"],
      fit.ok ? [`RMSE = ${nf(fit.rmse, 2)} м (${nf(fit.rmsePx, 2)} px)`, fit.rmsePx <= 1.5 ? "#15803d" : "#b45309", 800] : null, fit.ok ? [`Хамгийн их үлдэгдэл ${nf(fit.mx, 2)} м`] : null,
      fit.ok ? [`Шалгах цэг (${fit.ncp}): RMSE ${nf(fit.cp, 2)} м`, fit.cp <= 3 ? "#15803d" : "#b91c1c", 800] : null, fit.ok && fit.dof === 0 ? ["RMSE = 0 нь нарийвчлалыг батлахгүй!", "#b45309", 700] : null,
      [`Resample: ${P.rs === "bil" ? "билинеар" : "хамгийн ойрын"}`], [`Масштаб ≈ ${nf(mpx, 2)} м/px`, "#64748b"]].filter(Boolean);
    lns(c, L1, 272, y, 236, 21, 12.5);
    // ректификаци + лавлах вектор
    const Fr = frame(EXT, 524, 40, 494, 310, 2); c.fillStyle = "#cbd5e1"; c.fillRect(524, 40, 494, 310);
    if (fit.ok && rect) { c.save(); c.imageSmoothingEnabled = P.rs === "bil"; c.drawImage(rect, Fr.ox, Fr.oy, Fr.W, Fr.H); c.restore(); c.globalAlpha = 0.9; refVec(c, Fr, 0.8, false); c.globalAlpha = 1; }
    else { refVec(c, Fr, 1, true); tx(c, `GCP хүрэлцэхгүй (${TRN[P.tr][1]}-аас доошгүй)`, 771, 195, { s: 15, w: 800, a: "center", c: "#b91c1c", halo: "#fff" }); }
    tx(c, fit.ok ? "Ректификацласан зураг + лавлах вектор (ногоон)" : "Лавлах вектор (газрын координат)", 532, 338, { s: 12, w: 700, halo: "rgba(255,255,255,.85)" });
    y = box(c, 524, 358, 494, 276, "Үлдэгдэл (GCP бүр, м)");
    tx(c, "№   объект                vx      vy      |v|", 534, y, { s: 12, w: 700, m: true, c: "#475569" }); y += 18;
    const rs = fit.ok ? fit.res : st.gcp.map((g) => ({ f: g.f, r: [NaN, NaN], d: NaN })), wi = fit.ok && fit.res.length ? fit.res.reduce((a, b) => (b.d > a.d ? b : a)) : null;
    for (const r of rs.slice(0, 11)) { const nm = Dg.feats[r.f].n; tx(c,
      `${String(r.f + 1).padEnd(3)} ${nm.padEnd(20).slice(0, 20)} ${nf(r.r[0], 1).padStart(6)}  ${nf(r.r[1], 1).padStart(6)}  ${nf(r.d, 2).padStart(6)}`, 534, y,
      { s: 12, w: 600, m: true, c: r === wi && r.d > 4 ? "#b91c1c" : "#0f172a", max: 476 }); y += 18; }
    if (!rs.length) tx(c, "GCP алга — объект сонгож курсороо тааруулаад «GCP нэмэх».", 534, y + 6, { s: 13, w: 600, c: "#64748b", max: 476 });
    brd.dirty(); dB = false;
  }
  function drawP() {
    S.draw(0, (q, w, h) => refVec(q, frame(EXT, 0, 0, w, h, 4), 0.9, true));
    S.draw(1, (q, w, h) => { const Fp = frame(EXT, 0, 0, w, h, 4); if (fit.ok && rect) { q.drawImage(rect, Fp.ox, Fp.oy, Fp.W, Fp.H); } else tx(q, "Хувиргалт хийгдээгүй", w / 2, h / 2, { s: 26, w: 800,
      a: "center", c: "#f8fafc", halo: "#0f172a" }); });
    S.draw(2, (q, w, h) => { const k1 = Math.min(w / SW, h / SH), ox = (w - SW * k1) / 2, oy = (h - SH * k1) / 2; q.globalAlpha = 0.92; q.drawImage(scan.cv, ox, oy, SW * k1, SH * k1); q.globalAlpha = 1;
      st.gcp.forEach((g) => { const p = gp(g), x = ox + p[0] * k1, y = oy + p[1] * k1; q.strokeStyle = '#ea580c'; q.lineWidth = 3; q.beginPath(); q.moveTo(x - 9, y); q.lineTo(x + 9, y); q.moveTo(x, y - 9);
        q.lineTo(x, y + 9); q.stroke();
        tx(q, String(g.f + 1), x + 7, y - 11, { s: 15, w: 800, c: '#9a3412', halo: '#fff' }); }); });
  }
  function ties() { // GCP-ийн скан дээрх байрлалаас лавлах дээрх байрлал руу 3D холбох шугам
    const a = tie.geometry.attributes.position, W = LAY.w, D = LAY.d, at = LAY.at, Pp = S.P, k1 = Math.min(Pp[2].W / SW, Pp[2].H / SH); let n = 0;
    for (const g of st.gcp.slice(0, 13)) { const p = gp(g), u = ((Pp[2].W - SW * k1) / 2 + p[0] * k1) / Pp[2].W, v = ((Pp[2].H - SH * k1) / 2 + p[1] * k1) / Pp[2].H, f = Dg.feats[g.f], Fp = frame(EXT, 0, 0,
      Pp[0].W, Pp[0].H, 4);
      const u2 = Fp.X(f.p[0]) / Pp[0].W, v2 = Fp.Y(f.p[1]) / Pp[0].H; a.setXYZ(n * 2, at[0] - W / 2 + u * W, Pp[2].y, at[2] - D / 2 + v * D); a.setXYZ(n * 2 + 1, at[0] - W / 2 + u2 * W, Pp[0].y,
        at[2] - D / 2 + v2 * D); n++; }
    tie.geometry.setDrawRange(0, n * 2); a.needsUpdate = true; tie.geometry.computeBoundingSphere();
  }
  function score() {
    const L0 = st.log, a4 = L0.filter((r) => r[0] === "aff" && r[1] >= 4), c1 = a4.length > 0, c2 = a4.some((r) => r[6] === 0 && r[2] <= Math.max(1, r[7] + 0.5)), c3 = !!st.badRm,
      p6 = L0.some((r) => r[0] === "pol2" && r[1] >= 6), c4 = p6 && c1;
    const c5 = L0.some((r) => r[4] > 0 && r[4] <= 3), c6 = st.rs.length >= 2, sc = (c1 ? 15 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    const bb = a4.length ? a4.reduce((a, b) => (b[2] < a[2] ? b : a)) : null, ba = bb ? bb[2] : NaN;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 4 ба түүнээс олон GCP-ээр аффин хувиргалт хийж бүртгэсэн (15)<br>` +
      `${ok(c2)} Курсорыг нарийвчлан тааруулж аффины RMSE-г онолын доод хязгаараас ≤ 0.5 px зөрүүтэй болгосон (20)` +
      (Number.isFinite(ba) ? ` — хамгийн сайн ${nf(ba, 2)} px (энэ цэгүүдийн доод хязгаар ${nf(bb[7], 2)} px)` : "")
        + `<br>${ok(c3)} Буруу таньсан (тэмдэгт нь шилжсэн) цэгийг үлдэгдлээр нь олж хассан (20)<br>${ok(c4)} 2-р эрэмбийн полиномыг ≥ 6 GCP-ээр хийж аффинтай жишсэн (15)<br>` +
      `${ok(c5)} Шалгах цэгийн RMSE ≤ 3 м хүрсэн (бие даасан нарийвчлал, 15)<br>${ok(c6)} Хамгийн ойрын ба билинеар дахин түүвэрлэлтийг харьцуулсан (15)<br>` +
      "Лавлах: RMSE ≤ 0.5–1 пиксел нь сайн; GCP-г бүх талбайд жигд тараана; цэгийн тоо параметрийн тоотой тэнцүү бол RMSE = 0 боловч нарийвчлалыг харуулахгүй — шалгах цэгээр батална.");
    X.step(5);
  }
  return {
    title: "Геореференс: хяналтын цэг, аффин ба полином хувиргалт, RMSE",
    goal: "Координатгүй <b>скан зурагт хяналтын цэг (GCP)</b> тавьж (объектыг таньж, курсорыг томруулагчаар нарийвчлан тааруулж), <b>Хелмерт, аффин (6 параметр), 2-р эрэмбийн полином</b> хувиргалтыг " +
      "хамгийн бага квадратаар тооцох; GCP бүрийн <b>үлдэгдэл, RMSE</b>, бие даасан <b>шалгах цэг</b>-ийн алдаагаар чанарыг үнэлж, буруу таньсан цэгийг хасах; зургийг <b>дахин түүвэрлэж</b> лавлах вектортой давхцуулах.",
    kit: ["Зохиомол хуучин зургийн скан 900 × 600 px (эргэлт, масштаб, цаасны гажилт)", "Лавлах вектор (газрын координат, м)", "13 таних объект (уулзвар, гүүр, хөшөө, худаг)", "Томруулагч ×6, курсор ±12 px",
      "Хелмерт / аффин / полином (хамгийн бага квадрат)", "Ректификаци: хамгийн ойрын, билинеар"],
    theory: "<b>Аффин:</b> x = a₀ + a₁u + a₂v, y = b₀ + b₁u + b₂v — 6 параметр (шилжилт, эргэлт, 2 масштаб, налалт), ≥ 3 GCP. <b>Хелмерт:</b> x = a·u − b·v + c, y = b·u + a·v + d — 4 параметр, хэлбэр хадгална. " +
      "<b>2-р эрэмбийн полином:</b> + uv, u², v² гишүүн — 12 параметр, ≥ 6 GCP; цаасны муруйлтыг засна, гэхдээ цөөн цэгт хэт тохирно.<br><b>Хамгийн бага квадрат:</b> (AᵀA)p = Aᵀb. " +
      "<b>Үлдэгдэл</b> v = f(GCP) − жинхэнэ; <b>RMSE</b> = √(Σ(v<sub>x</sub>² + v<sub>y</sub>²)/n). Чөлөөний зэрэг = 2n − параметр; 0 бол RMSE = 0 (хянах боломжгүй). " +
      "<b>Шалгах цэг</b> — тохируулгад ороогүй цэгийн алдаа (жинхэнэ нарийвчлал).<br><b>Дахин түүвэрлэх:</b> гаралтын нүд бүрийг урвуу хувиргалтаар скан руу буулгаж утга авна (ойрын — хурц, билинеар — гөлгөр).",
    safety: "Компьютерийн ажил. Хуучин зургийн тэмдэгт (гүүр, хөшөө) уншигдахуйц болгох үүднээс шилжүүлэгддэг тул GCP-г замын уулзвар зэрэг тодорхой цэгт тавина; хээрт GNSS-ээр хэмжихдээ " +
      "уулзвар дээр хөдөлгөөний аюулгүй байдлыг хангаж (тусгах хантааз, туслагч), явган хүний гарцаар явна.",
    steps: ["Объект (уулзвар) сонгож томруулагч дээр курсорыг Δx, Δy-ээр яг төвд нь тааруулаад «GCP нэмэх».",
      "Уулзвар, гүүр, хөшөө зэрэг 6–8 GCP-ийг зургийн бүх хэсэгт тарааж аффин хувиргалтын RMSE, үлдэгдлийг уншаад «Хувиргалт бүртгэх».",
      "Хамгийн их үлдэгдэлтэй (тэмдэгт нь шилжсэн) цэгийг олж хасаад дахин бүртгэнэ.", "Полином (≥ 6 GCP) ба Хелмертыг аффинтай харьцуулж, шалгах цэгийн RMSE-г жишнэ.",
      "Дахин түүвэрлэлтийн 2 аргаар ректификацласан зургийг лавлах вектортой харьцуулна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "gf", n: "Объект (хяналтын цэг)", opts: Array.from({ length: 13 }, (_, k) => [k + 1, `${k + 1}`]), v: 1 },
      { k: "dx", n: "Курсор Δx", u: "px", min: -12, max: 12, step: 0.5, v: 0 },
      { k: "dy", n: "Курсор Δy", u: "px", min: -12, max: 12, step: 0.5, v: 0 },
      { k: "tr", n: "Хувиргалт", opts: Object.entries(TRN).map(([k, v]) => [k, v[0]]), v: "aff" },
      { k: "rs", n: "Дахин түүвэрлэх", opts: [["near", "Хамгийн ойрын хөрш"], ["bil", "Билинеар"]], v: "near" },
    ],
    actions: [{ k: "add", n: "GCP нэмэх / шинэчлэх", icon: "plus", pri: true }, { k: "del", n: "Энэ GCP-г хасах", icon: "minus" }, { k: "worst", n: "Их үлдэгдэлтэйг хасах", icon: "x" },
      { k: "rec", n: "Хувиргалт бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ скан", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "GCP-ийн тоо", y: "RMSE, м", type: "both", series: [{ n: "GCP RMSE", c: "#2563eb" }, { n: "Шалгах цэгийн RMSE", c: "#dc2626" }] },
    cols: ["Хувиргалт", "GCP", "RMSE, px", "RMSE, м", "Шалгах цэг, м", "Их үлдэгдэл, м", "Чөлөөний зэрэг", "Resample"],
    view: camView(K, 3),
    reset() { st.seed = seed0(); st.gcp = G3(); st.log = []; st.badRm = 0; st.rs = []; X.clearRows(); X.result(null); X.plotClear(); build(); },
    onParam(k) {
      if (k === "gf") { syncSl(); dB = true; X.step(0); }
      else if (k === "dx" || k === "dy") dB = true;
      else { compute(); X.step(k === "tr" ? 3 : 4); }
    },
    onAction(k) {
      if (k === "add") { const f = fsel(), g = st.gcp.find((q) => q.f === f); if (g) { g.dx = +P.dx; g.dy = +P.dy; } else { if (st.gcp.length >= 13) return; st.gcp.push({ f, dx: +P.dx, dy: +P.dy }); }
        compute(); X.note(`GCP ${f + 1} (${Dg.feats[f].n}) — нийт ${st.gcp.length}`); X.step(0); if (st.gcp.length >= 4) X.step(1); }
      else if (k === "del") { const f = fsel(), i = st.gcp.findIndex((q) => q.f === f); if (i < 0) { X.note("Энэ объект GCP биш", true); return; } if (Dg.feats[f].bad) st.badRm = 1; st.gcp.splice(i, 1);
        compute(); X.step(2); }
      else if (k === "worst") { if (!fit.ok || !fit.res.length) { X.note("Хувиргалт тооцогдоогүй байна", true); return; } const w = fit.res.reduce((a, b) => (b.d > a.d ? b : a)); if (Dg.feats[w.f].bad) st.badRm = 1;
        st.gcp = st.gcp.filter((q) => q.f !== w.f); compute(); X.note(`Хасав: ${w.f + 1}. ${Dg.feats[w.f].n} (|v| = ${nf(w.d, 1)} м)`); X.step(2); }
      else if (k === "rec") { if (!fit.ok) { X.note(`GCP хүрэлцэхгүй — ${TRN[P.tr][1]}-аас доошгүй`, true); return; }
        X.row([TRN[P.tr][0].split(",")[0], fit.n, nf(fit.rmsePx, 2), nf(fit.rmse, 2), nf(fit.cp, 2), nf(fit.mx, 2), fit.dof, P.rs === "bil" ? "билинеар" : "ойрын"]);
        st.log.push([P.tr, fit.n, +fit.rmsePx.toFixed(3), +fit.rmse.toFixed(3), Number.isFinite(fit.cp) ? +fit.cp.toFixed(3) : 0, +fit.mx.toFixed(3), fit.bad,
          Number.isFinite(fit.ideal) ? +fit.ideal.toFixed(3) : 0]); if (st.log.length > 40) st.log.shift();
        X.plot(0, fit.n, +fit.rmse.toFixed(3)); if (Number.isFinite(fit.cp)) X.plot(1, fit.n, +fit.cp.toFixed(3)); X.note(`Бүртгэв: ${fit.n} GCP, RMSE ${nf(fit.rmsePx, 2)} px`); X.step(1); }
      else if (k === "new") { st.seed = seed0(); st.gcp = G3(); st.badRm = 0; build(); X.note("Шинэ скан зураг (seed)"); }
      else if (k === "chk") score();
    },
    read: () => [["GCP-ийн тоо", String(st.gcp.length)], ["RMSE", fit?.ok ? nf(fit.rmsePx, 2) : "—", "px"], ["RMSE (газар дээр)", fit?.ok ? nf(fit.rmse, 2) : "—", "м"],
      ["Шалгах цэгийн RMSE", fit?.ok ? nf(fit.cp, 2) : "—", "м"], ["Хамгийн их үлдэгдэл", fit?.ok ? nf(fit.mx, 2) : "—", "м"], ["Чөлөөний зэрэг", fit?.ok ? String(fit.dof) : "—"],
      ["Объект", Dg ? Dg.feats[fsel()].n : "—"]],
    tick(dt) { dt = clamp(dt, 0, 0.05); tB += dt; if (dB && tB >= 0.1) { tB = 0; draw(); } },
    busy: () => false,
    snap: () => pack({ seed: st.seed, gcp: st.gcp, log: st.log, badRm: st.badRm, rs: st.rs }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.badRm = s.badRm ? 1 : 0; st.rs = arr(s.rs, 2).filter((v, i, a) => (v === "near" || v === "bil") && a.indexOf(v) === i);
      st.gcp = arr(s.gcp, 13).filter((g) => g && typeof g === "object").map((g) => ({ f: Math.round(num(g.f, 0, 12, 0)), dx: num(g.dx, -12, 12, 0), dy: num(g.dy, -12, 12, 0) })).filter((g, i,
        a) => a.findIndex((q) => q.f === g.f) === i);
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 7).map((r) => [oneOf(r[0], Object.keys(TRN), "aff"), Math.round(num(r[1], 0, 13, 0)), num(r[2], 0, 1e4, 0), num(r[3], 0, 1e5, 0),
        num(r[4], 0, 1e5, 0), num(r[5], 0, 1e5, 0), Math.round(num(r[6], 0, 13, 0)), num(r[7], 0, 1e4, 0)]);
      if (sd !== st.seed) { st.seed = sd; build(false); } else compute();
    },
    dispose() { S.dispose(); tie.geometry.dispose(); tie.material.dispose(); },
  };
};

/* ======================= layers — давхаргын үйлдлүүд: merge, select, clip, erase, dissolve ======================= */
const LUL = [["res", "Орон сууц", "#f59e0b"], ["com", "Худалдаа", "#ef4444"], ["grn", "Ногоон байгууламж", "#22c55e"], ["ind", "Үйлдвэр", "#8b5cf6"], ["agr", "Тариалан", "#a3a635"]];
const OWL = [["st", "Төр", "#2563eb"], ["pr", "Хувь хүн", "#ea580c"], ["co", "Аж ахуйн нэгж", "#0d9488"]];
const OPS = [["none", "— (алгасах)"], ["merge", "Merge — Б-г нэгтгэх"], ["select", "Select — атрибутаар сонгох"], ["clip", "Clip — төслийн талбайгаар хайчлах"],
  ["erase", "Erase — замын бүсийг хасах"], ["dissolve", "Dissolve — талбараар уусгах"]];
const OPN = { none: "алгассан", merge: "Merge", select: "Select", clip: "Clip", erase: "Erase", dissolve: "Dissolve" }, OPK = OPS.map((o) => o[0]);
const SELS = LUL.map((l) => [`lu:${l[0]}`, `Газар ашиглалт = ${l[1]}`]).concat(OWL.map((o) => [`own:${o[0]}`, `Эзэмшил = ${o[1]}`]));
const FLD = { lu: ["Газар ашиглалт", LUL], own: ["Эзэмшил", OWL] }, fv = (fld, k) => FLD[fld][1].find((q) => q[0] === k) || ["?", "—", "#94a3b8"];
const CANON = ["merge", "select", "clip", "erase", "dissolve"];
function lyData(seed) {
  const R = rx(hash(seed, "lay")), nx = 8, ny = 5, cw = 210, chh = 200, x0 = 120, y0 = 100, N = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const b = !i || !j || i === nx || j === ny; N.push([x0 + i * cw + (b ? 0 : (R() - 0.5) * cw * 0.34), y0 + j * chh + (b ? 0 : (R() - 0.5) * chh * 0.34)]); }
  const nd = (i, j) => N[j * (nx + 1) + i], zt = R.shuffle([0, 1, 2, 3, 4, R.int(0, 4)]), zs = zt.map((t) => [x0 + R() * nx * cw, y0 + R() * ny * chh, t]);
  const OB = [[0.05, 0.75, 0.2], [0.1, 0.2, 0.7], [0.8, 0.1, 0.1], [0.25, 0.05, 0.7], [0.35, 0.6, 0.05]], A = [], B = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const r = [nd(i, j), nd(i + 1, j), nd(i + 1, j + 1), nd(i, j + 1)].map((p) => p.slice()), c = [(r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2];
    let lt = zs.reduce((a, z) => (dist(c, z) < dist(c, a) ? z : a))[2]; if (R() < 0.15) lt = R.int(0, 4);
    const ow = OWL[R.wpick(OB[lt])][0], L0 = i < 4 ? A : B, id = `${i < 4 ? "А" : "Б"}-${String(L0.length + 1).padStart(2, "0")}`;
    L0.push({ id, lay: i < 4 ? "А" : "Б", lu: LUL[lt][0], own: ow, rs: [r] });
  }
  const ce = [960 + (R() - 0.5) * 160, 600 + (R() - 0.5) * 80], ax = 520 + R() * 120, ay = 300 + R() * 70, a0 = R() * TAU;
  const pa = Array.from({ length: 9 }, (_, k) => { const t = a0 + k * TAU / 9; return [ce[0] + ax * Math.cos(t), ce[1] + ay * Math.sin(t)]; });
  const hy = [[-300, 380 + R() * 180], [2220, 520 + R() * 220]]; if (R() < 0.5) hy.reverse();
  const band = (w) => { const [p, q] = hy, L1 = dist(p, q), d = [(q[0] - p[0]) / L1, (q[1] - p[1]) / L1], n = [-d[1] * w, d[0] * w];
    const b = [[p[0] + n[0], p[1] + n[1]], [p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]]]; return area2(b) < 0 ? b.reverse() : b; };
  return { A, B, pa, hy, band, R, ab: Array.from({ length: ny + 1 }, (_, j) => nd(4, j).slice()) };
}
function bbox(r) { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const p of r) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return [a, b, c, d]; }
const bbOv = (p, q, t) => p[0] <= q[2] + t && q[0] <= p[2] + t && p[1] <= q[3] + t && q[1] <= p[3] + t;
// объектын гадна хил: олон хэсэгтэй (clip/erase/dissolve) объектын дотоод нийтлэг ирмэгийг хасна; нийлсэн хэсгийн тоо (multipart)
function bnd(f) {
  if (f._b) return f._b; const rs = f.rs, T = 0.05, segs = [], par = rs.map((_, i) => i), fnd = (i) => (par[i] === i ? i : (par[i] = fnd(par[i]))), bb = rs.map(bbox);
  rs.forEach((r, i) => { const near = []; for (let j = 0; j < rs.length; j++) if (j !== i && bbOv(bb[i], bb[j], T)) near.push(j);
    for (let e = 0; e < r.length; e++) { const a = r[e], b = r[(e + 1) % r.length], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (L2 < 1e-6) continue; const ts = [0, 1];
      for (const j of near) for (const v of rs[j]) { const t = ((v[0] - a[0]) * dx + (v[1] - a[1]) * dy) / L2; if (t > 1e-6 && t < 1 - 1e-6 && segD(v, a, b) < T) ts.push(t); }
      ts.sort((p, q) => p - q);
      for (let k = 0; k < ts.length - 1; k++) { if (ts[k + 1] - ts[k] < 1e-6) continue; const p = [a[0] + dx * ts[k], a[1] + dy * ts[k]], q = [a[0] + dx * ts[k + 1], a[1] + dy * ts[k + 1]],
        m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        let sh = -1; for (const j of near) { const rj = rs[j]; for (let s = 0; s < rj.length; s++) if (segD(m, rj[s], rj[(s + 1) % rj.length]) < T) { sh = j; break; } if (sh >= 0) break; }
        if (sh >= 0) { const x = fnd(i), y = fnd(sh); if (x !== y) par[x] = y; } else segs.push([p, q]); } } });
  let parts = 0; rs.forEach((_, i) => { if (fnd(i) === i) parts++; }); return (f._b = { segs, parts });
}
const fArea = (f) => f.rs.reduce((s, r) => s + parea(r), 0);
// дараалсан үйлдэл: оролт А (Б нь merge хийхэд нэмэгдэнэ) → алхам бүрийн гаралт, анхааруулга
function lyRun(Dl, ops, o) {
  let cur = Dl.A, merged = false, dis = null; const out = [], band = Dl.band(o.buf), [sf, sv] = o.sel.split(":");
  const fin = (op, w, skip) => { const a = cur.reduce((s, f) => s + (f._a ?? (f._a = fArea(f))), 0); out.push({ op, fs: cur, n: cur.length, a, w, skip: !!skip, dis }); };
  for (const op of ops) { let w = "";
    if (op === "none") { fin(op, "", true); continue; }
    if (op === "merge") { if (merged) w = "Б аль хэдийн нэгдсэн (давхар merge)"; else if (dis) { w = "Уусгасан давхаргад Б-г нэмэв — атрибут таарахгүй"; cur = cur.concat(Dl.B); merged = true;
      } else { cur = cur.concat(Dl.B); merged = true; } }
    else if (op === "select") { if (dis && dis !== sf) { w = `«${FLD[sf][0]}» талбар dissolve-ийн дараа алга`; cur = []; } else cur = cur.filter((f) => f[sf] === sv); }
    else if (op === "clip") cur = cur.map((f) => ({ ...f, _a: undefined, _b: undefined, rs: f.rs.map((r) => clipConvex(r, Dl.pa)).filter(Boolean) })).filter((f) => f.rs.length);
    else if (op === "erase") cur = cur.map((f) => ({ ...f, _a: undefined, _b: undefined, rs: f.rs.flatMap((r) => (clipConvex(r, band) ? eraseConvex(r, band) : [r])) })).filter((f) => f.rs.length);
    else if (op === "dissolve") { if (dis) w = "Дахин уусгав"; const m = new Map(); let miss = 0;
      for (const f of cur) { const k = f[o.dsF]; if (k === undefined) { miss++; continue; } if (!m.has(k)) m.set(k, { id: fv(o.dsF, k)[1], [o.dsF]: k, rs: [], dis: o.dsF }); m.get(k).rs.push(...f.rs); }
      if (miss) w = `«${FLD[o.dsF][0]}» талбаргүй ${miss} объект орхигдов`; cur = [...m.values()]; dis = o.dsF; }
    if (!cur.length && !w) w = "Хоосон үр дүн"; fin(op, w);
  }
  return { inp: { op: "inp", fs: Dl.A.concat(Dl.B), n: Dl.A.length + Dl.B.length, a: fArea({ rs: Dl.A.concat(Dl.B).flatMap((f) => f.rs) }) }, out, merged };
}
const fCol = (f) => (f.dis ? fv(f.dis, f[f.dis])[2] : fv("lu", f.lu)[2]);
function drawLy(c, F, L0, Dl, buf, o = {}) {
  const lw = o.lw || 1, fs = L0 ? L0.fs : [];
  for (const f of fs) for (const r of f.rs) fillR(c, F, r, fCol(f) + (o.dim ? "55" : "c8"));
  c.beginPath(); for (const f of fs) for (const [p, q] of bnd(f).segs) { c.moveTo(F.X(p[0]), F.Y(p[1])); c.lineTo(F.X(q[0]), F.Y(q[1])); }
  c.strokeStyle = o.dim ? "rgba(30,41,59,.35)" : "#1e293b"; c.lineWidth = 1.1 * lw; c.lineJoin = "round"; c.stroke();
  if (o.ab) strokeL(c, F, Dl.ab, "#0f172a", 3 * lw, [8 * lw, 5 * lw]);
  if (o.ctx !== false) { fillR(c, F, Dl.band(buf), "rgba(100,116,139,.22)", "rgba(71,85,105,.8)", 1 * lw); strokeL(c, F, Dl.hy, "#475569", 2.4 * lw, [10 * lw, 6 * lw]);
    fillR(c, F, Dl.pa, null, "#7c3aed", 2.6 * lw); }
  if (o.lab) for (const f of fs.slice(0, 60)) { const r = f.rs.reduce((a, b) => (parea(b) > parea(a) ? b : a)), cx = r.reduce((s, p) => s + p[0], 0) / r.length, cy = r.reduce((s, p) => s + p[1], 0) / r.length;
    if (f.dis || fs.length <= 24) tx(c, f.dis ? `${f.id} · ${nf(ha(f._a ?? fArea(f)), 1)} га` : f.id, F.X(cx), F.Y(cy), { s: (f.dis ? 13 : 11) * lw, w: 800, a: "center", c: "#0f172a", halo: "#ffffff", max: 150 * lw }); }
}

M.layers = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), log: [] }; let Dl = null, T0 = null, Rn = null, tgt = null, TG = null, dB = false, tB = 0;
  const brd = G.board(1024, 640, { ...BRD, title: "Давхаргын үйлдэл" });
  const S = mkStack(X, K, G, { ...LAY, gap: 0.56, names: ["Оролт: А ба Б", "1-р алхам", "2-р алхам", "3-р алхам", "4-р алхам", "5-р алхам"],
    cols: ["#475569", "#2563eb", "#0d9488", "#ca8a04", "#ea580c", "#c026d3"] });
  const ops = () => [P.s1, P.s2, P.s3, P.s4, P.s5].map((v) => oneOf(v, OPK, "none")), opt = () => ({ sel: P.sel, dsF: P.dsF, buf: +P.buf });
  function newTask() { const R = rx(hash(st.seed, "task")), bufs = [20, 30, 40, 50, 60, 70], c = [];
    for (const s of SELS) { const t = { sel: s[0], dsF: s[0].startsWith("lu") ? "own" : "lu", buf: bufs[R.int(0, 5)] }, r = lyRun(Dl, CANON, t).out[4]; if (r.n >= 2 && r.a > 4e4) c.push([t, r]); }
    const pk = c.length ? c[R.int(0, c.length - 1)] : [{ sel: "lu:res", dsF: "own", buf: 40 }, null]; tgt = pk[0]; TG = pk[1] || lyRun(Dl, CANON, tgt).out[4]; }
  function build() { Dl = lyData(st.seed); const g = dem(st.seed, "plain"); if (!T0) T0 = baseTerrain(G, g, 2); else T0.set(g, { rebase: true }); newTask(); run(true); }
  const fin = () => Rn.out[4];
  function match() { const f = fin(); if (!f || !f.dis || f.dis !== tgt.dsF || f.n !== TG.n) return false;
    return TG.fs.every((g) => { const q = f.fs.find((h) => h[tgt.dsF] === g[tgt.dsF]); return q && Math.abs(q._a - g._a) <= Math.max(50, g._a * 0.003); }); }
  function run(now) { Rn = lyRun(Dl, ops(), opt()); Rn.ok = match(); if (now) draw(); else dB = true; X.bars([["Оролт", +ha(Rn.inp.a).toFixed(2), "#475569"]].concat(Rn.out.map((r,
    i) => [`${i + 1}. ${OPN[r.op]}`, +ha(r.a).toFixed(2),
    S.P[i + 1].col]))); }
  const tDesc = () => { const [f, v] = tgt.sel.split(":"); return `А ба Б давхаргаас «${FLD[f][0]} = ${fv(f, v)[1]}» нэгжүүдийн төслийн талбай доторх, хурдны замын тэнхлэгээс ${tgt.buf} м-ийн ` +
    `хамгаалалтын бүсээс гадуурх хэсгийг «${FLD[tgt.dsF][0]}»-ээр уусгаж бүлэг бүрийн талбайг ол.`; };
  function draw() {
    dB = false; const c = brd.ctx, W = brd.cw, H = brd.ch, lastE = Rn.out.reduce((a, r, i) => (r.skip ? a : i + 1), 0), vw = P.vw === "fin" ? lastE : clamp(+P.vw || 0, 0, 5),
      L0 = vw ? Rn.out[vw - 1] : Rn.inp; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H);
    title(c, W, vw ? `${vw}-р алхмын гаралт — ${OPN[L0.op]}` : "Оролт: А ба Б давхарга", "зохиомол өгөгдөл");
    const F = frame(EXT, 8, 40, 600, 380, 6); c.fillStyle = "#f8fafc"; c.fillRect(8, 40, 600, 380); drawLy(c, F, L0, Dl, +P.buf, { lab: true, ab: !vw });
    if (L0.skip) tx(c, "Энэ алхам алгасагдсан — өмнөх гаралт", 308, 230, { s: 13, w: 700, a: "center", c: "#64748b", halo: "#fff" });
    c.fillStyle = 'rgba(255,255,255,.82)'; c.fillRect(8, 40, 600, 22); c.fillRect(8, 398, 600, 22); sbar(c, F, 16, 406, '#0f172a', 0.16); let lx = 16; const lg = L0.dis ? FLD[L0.dis][1] : LUL;
    for (const l of lg) { c.fillStyle = l[2]; c.fillRect(lx, 45, 12, 12); tx(c, l[1], lx + 16, 51, { s: 11.5, w: 700, c: '#0f172a' }); lx += 30 + c.measureText(l[1]).width; }
    tx(c, 'ягаан — төслийн талбай · саарал — замын буфер · тасархай — А/Б хил', 600, 409, { s: 11.5, w: 700, a: 'right', c: '#334155', max: 400 });
    // атрибутын хүснэгт
    let y = box(c, 8, 426, 600, 208, `Атрибутын хүснэгт — ${L0.n} объект, ${nf(ha(L0.a), 2)} га`);
    const dis = !!L0.dis, hd = dis ? `${FLD[L0.dis][0].padEnd(20)} хэсэг   талбай, га` : "ID     давх.  газар ашиглалт       эзэмшил         хэсэг  талбай, га";
    tx(c, hd, 18, y, { s: 12, w: 700, m: true, c: "#475569", max: 580 }); y += 18;
    const rows = L0.fs.slice().sort((a, b) => (b._a ?? 0) - (a._a ?? 0));
    for (const f of rows.slice(0, 7)) { const b2 = bnd(f), a = f._a ?? fArea(f);
      const t = dis ? `${f.id.padEnd(20).slice(0, 20)} ${String(b2.parts).padStart(5)}   ${nf(ha(a), 2).padStart(9)}`
        : `${f.id.padEnd(6)} ${(f.lay || "").padEnd(5)}  ${fv("lu", f.lu)[1].padEnd(20).slice(0, 20)} ${fv("own", f.own)[1].padEnd(15).slice(0, 15)} ${String(b2.parts).padStart(5)}  ${nf(ha(a), 2).padStart(9)}`;
      tx(c, t, 18, y, { s: 12, w: 600, m: true, c: "#0f172a", max: 580 }); y += 18; }
    if (rows.length > 7) tx(c, `… бас ${rows.length - 7} мөр (томоор: хавтан дээр дарна)`, 18, y, { s: 12, w: 600, c: "#64748b" });
    if (!rows.length) tx(c, "Хоосон — сонголтын нөхцөл, үйлдлийн дарааллыг шалга.", 18, y + 4, { s: 13, w: 700, c: "#b91c1c" });
    // үйлдлийн дараалал
    y = box(c, 616, 40, 402, 338, "Үйлдлийн дараалал (model builder)");
    tx(c, `0. Оролт А (${Dl.A.length}) + Б (${Dl.B.length}) · ${nf(ha(Rn.inp.a), 1)} га`, 628, y, { s: 13, w: 700, c: "#475569", max: 380 }); y += 26;
    Rn.out.forEach((r, i) => { const on = vw === i + 1, sk = r.skip; if (on) { c.fillStyle = "#e0f2fe"; c.fillRect(620, y - 13, 394, 44); }
      c.fillStyle = S.P[i + 1].col; c.fillRect(624, y - 10, 5, 38);
      const ex = r.op === "select" ? " · " + (SELS.find((q) => q[0] === P.sel) || ["", ""])[1] : r.op === "erase" ? ` · ${P.buf} м` : r.op === "dissolve" ? " · " + FLD[P.dsF][0] : "";
      tx(c, `${i + 1}. ${sk ? "— алгассан" : OPN[r.op]}${ex}`,
        636, y, { s: 13.5, w: 800, c: sk ? "#94a3b8" : "#0f172a", max: 372 });
      tx(c, r.w ? `⚠ ${r.w}` : `→ ${r.n} объект · ${nf(ha(r.a), 2)} га${r.dis ? " · уусгасан" : ""}`, 636, y + 18, { s: 12, w: 700, c: r.w ? "#b91c1c" : "#334155", max: 372 }); y += 50; });
    y = box(c, 616, 384, 402, 250, "Даалгавар", { hd: Rn.ok ? "#dcfce7" : "#fef3c7" });
    y = wrapT(c, tDesc(), 628, y, 380, 18, { s: 12.5, w: 600, c: "#0f172a" }) + 6;
    lns(c, [[Rn.ok ? "✓ Эцсийн гаралт даалгавартай таарч байна" : "✗ Эцсийн гаралт даалгавартай таарахгүй", Rn.ok ? "#15803d" : "#b45309", 800],
      [`Хүлээгдэх: ${TG.n} бүлэг · ${nf(ha(TG.a), 2)} га (ойролцоо)`, "#334155"], [`Таны: ${fin().n} объект · ${nf(ha(fin().a), 2)} га`, "#334155"],
      [`Бүртгэсэн хувилбар: ${st.log.length}`, "#64748b"]], 628, y, 380, 20, 12.5);
    brd.dirty();
    S.draw(0, (q, w, h) => drawLy(q, frame(EXT, 0, 0, w, h, 4), Rn.inp, Dl, +P.buf, { lw: 0.8, ab: true }));
    Rn.out.forEach((r, i) => S.draw(i + 1, (q, w, h) => { const Fq = frame(EXT, 0, 0, w, h, 4); if (r.skip) { tx(q, "алгассан (өмнөх гаралт дамжина)", w / 2, h / 2, { s: 24, w: 800, a: "center",
      c: "#f8fafc", halo: "#334155" }); return; }
      drawLy(q, Fq, r, Dl, +P.buf, { lw: 0.8, ctx: r.op === "clip" || r.op === "erase" }); }));
    Rn.out.forEach((r, i) => S.name(i + 1, `${i + 1}. ${r.skip ? "алгассан" : OPN[r.op]} — ${r.n} объект`));
  }
  function score() {
    const o = ops(), eff = o.filter((v) => v !== "none"), c1 = Rn.ok, have = CANON.filter((k) => eff.includes(k)).length, c2 = have * 5;
    const c3 = eff[eff.length - 1] === "dissolve" && Rn.out.every((r) => !r.w) && new Set(eff).size === eff.length, c4 = st.log.length >= 3;
    const c5 = st.log.some((a, i) => st.log.some((b, j) => j > i && a[0] !== b[0] && a[0].split(">").sort().join() === b[0].split(">").sort().join() && Math.abs(a[2] - b[2]) <= Math.max(0.01, a[2] * 0.001)));
    const sc = (c1 ? 40 : 0) + c2 + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Эцсийн гаралт даалгавартай таарсан: бүлэг ба талбай (40)<br>${ok(have === 5)} Шаардлагатай 5 үйлдэл — ${have}/5 (${c2}/25)<br>` +
      `${ok(c3)} Dissolve хамгийн сүүлд, давхардалгүй, анхааруулгагүй (15)<br>${ok(c4)} 3 ба түүнээс олон хувилбарыг бүртгэсэн (10)<br>` +
      `${ok(c5)} Ижил үйлдлийг өөр дарааллаар хийж үр дүн нь ижил гарахыг шалгасан (жишээ нь clip ↔ erase) (10)<br>` +
      "Лавлах: clip, erase, select нь хоорондоо сэлгэж болно; merge-ийг эхэнд хийхгүй бол Б хайчлагдахгүй үлдэнэ; dissolve хийсний дараа бусад атрибут алга болох тул сүүлд нь хийнэ.");
    X.step(5);
  }
  return {
    title: "Давхаргын үйлдлүүд: clip, dissolve, merge, select, erase",
    goal: "Хоёр зэргэлдээ нэгж талбарын давхарга (А, Б)-аас <b>merge, select, clip, erase, dissolve</b> үйлдлийг <b>дараалуулан</b> (model builder шиг) гүйцэтгэж, алхам бүрийн гаралтыг " +
      "3D давхаргын овоонд харж, атрибутын хүснэгт, талбайгаар <b>үр дүнг шалгах</b>; үйлдлийн дараалал үр дүнд хэрхэн нөлөөлөхийг (сэлгэх ба сэлгэж болохгүй) тогтоох.",
    kit: ["Нэгж талбарын 2 давхарга А, Б (20 + 20 полигон, зохиомол)", "Төслийн талбайн хил (полигон)", "Хурдны замын тэнхлэг — буфер", "5 алхамт үйлдлийн дараалал", "Атрибутын хүснэгт, талбай (га)"],
    theory: "<b>Merge</b> — ижил бүтэцтэй давхаргуудыг нэг болгоно. <b>Select</b> — атрибутын нөхцөлөөр (жишээ нь газар ашиглалт = Орон сууц) объект шүүнэ. " +
      "<b>Clip</b> — хайчлах полигоны доторх хэсгийг үлдээнэ (атрибут хадгална). <b>Erase</b> — тухайн бүсийн (энд замын буфер) доторх хэсгийг хасна. " +
      "<b>Dissolve</b> — ижил утгатай объектуудыг нийтлэг хилийг арилгаж нэгтгэнэ; бусад атрибут алга болно, нэг объект олон хэсэгтэй (multipart) байж болно.<br>" +
      "<b>Дараалал:</b> select, clip, erase нь хоорондоо сэлгэх боломжтой (үр дүн ижил), харин merge ба dissolve-ийн байрлал үр дүнг өөрчилнө. Талбай = Σ полигоны талбай (Гауссын томьёо).",
    safety: "Компьютерийн ажил. Үйлдлийг анхны өгөгдөл дээр биш, хуулбар дээр хийж, алхам бүрийн гаралтыг тусад нь хадгална (буцааж шалгах боломжтой).",
    steps: ["Даалгаврыг уншиж, 1–5-р алхамд үйлдэл сонгоно (эхлэл: merge, clip).", "Select-ийн нөхцөл, буферийн өргөн, dissolve-ийн талбарыг тохируулна.",
      "Алхам бүрийн гаралтыг самбар ба 3D давхаргаас харж атрибутын хүснэгт, талбайг шалгана.", "Даалгавартай таарсан бол «Хувилбар бүртгэх»; дарааллыг сэлгэж дахин бүртгэнэ.",
      "Сэлгэж болохгүй дарааллыг (merge сүүлд, dissolve эхэнд) туршиж ялгааг тайлбарлана.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "s1", n: "1-р алхам", opts: OPS, v: "merge" }, { k: "s2", n: "2-р алхам", opts: OPS, v: "clip" }, { k: "s3", n: "3-р алхам", opts: OPS, v: "none" },
      { k: "s4", n: "4-р алхам", opts: OPS, v: "none" }, { k: "s5", n: "5-р алхам", opts: OPS, v: "none" },
      { k: "sel", n: "Select-ийн нөхцөл", opts: SELS, v: "lu:res" },
      { k: "buf", n: "Замын буфер (тэнхлэгээс)", u: "м", min: 10, max: 100, step: 10, v: 30 },
      { k: "dsF", n: "Dissolve-ийн талбар", opts: [["own", "Эзэмшил"], ["lu", "Газар ашиглалт"]], v: "own" },
      { k: "vw", n: "Самбарт харах", opts: [["fin", "Эцсийн гаралт"], ["0", "Оролт А + Б"], ["1", "1-р алхам"], ["2", "2-р алхам"], ["3", "3-р алхам"], ["4", "4-р алхам"], ["5", "5-р алхам"]], v: "fin" },
    ],
    actions: [{ k: "rec", n: "Хувилбар бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ өгөгдөл, даалгавар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Алхам", y: "Талбай, га", type: "line", series: [] },
    cols: ["Дараалал", "Объект", "Хэсэг", "Талбай, га", "Буфер, м", "Таарсан"],
    view: camView(K, 5),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) { run(); X.step(/^s\d$/.test(k) ? 0 : k === "vw" ? 2 : 1); },
    onAction(k) {
      if (k === "rec") { const f = fin(), eff = ops().filter((v) => v !== "none"), key = eff.join(">") || "none", pt = f.fs.reduce((s, q) => s + bnd(q).parts, 0);
        X.row([eff.map((v) => OPN[v]).join(" → ") || "—", f.n, pt, nf(ha(f.a), 2), +P.buf, Rn.ok ? "✓" : "✗"]);
        st.log.push([key.slice(0, 60), f.n, +ha(f.a).toFixed(3), Rn.ok ? 1 : 0]); if (st.log.length > 30) st.log.shift(); X.note(`Бүртгэв: ${f.n} объект, ${nf(ha(f.a), 2)} га`); X.step(3);
        if (st.log.length >= 2) X.step(4); draw(); }
      else if (k === "new") { st.seed = seed0(); st.log = []; build(); X.note("Шинэ өгөгдөл ба даалгавар (seed)"); }
      else if (k === "chk") score();
    },
    read: () => { const f = Rn ? fin() : null; return [["Эцсийн объект", f ? String(f.n) : "—"], ["Хэсгийн тоо", f ? String(f.fs.reduce((s, q) => s + bnd(q).parts, 0)) : "—"],
      ["Эцсийн талбай", f ? nf(ha(f.a), 2) : "—", "га"], ["Оролтын талбай", Rn ? nf(ha(Rn.inp.a), 2) : "—", "га"], ["Даалгавар", Rn ? (Rn.ok ? "таарсан" : "таараагүй") : "—"],
      ["Анхааруулга", Rn ? String(Rn.out.filter((r) => r.w).length) : "—"]]; },
    tick(dt) { dt = clamp(dt, 0, 0.05); tB += dt; if (dB && tB >= 0.1) { tB = 0; draw(); } },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 30).filter((r) => Array.isArray(r) && r.length >= 4 && typeof r[0] === "string" && /^(none|[a-z>]{1,60})$/.test(r[0]) && r[0].split(">").every((v) => OPK.includes(v)))
        .map((r) => [r[0].slice(0, 60), Math.round(num(r[1], 0, 999, 0)), num(r[2], 0, 1e4, 0), r[3] ? 1 : 0]);
      if (sd !== st.seed) { st.seed = sd; build(); } else run();
    },
    dispose() { S.dispose(); },
  };
};

GK.engine("gisa", M);
})();
