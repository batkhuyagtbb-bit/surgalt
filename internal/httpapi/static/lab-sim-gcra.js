/* surgalt.mn — лабораторийн хөдөлгүүр «gcra»: картографи — газрын зураг ЗОХИОХ (SGGeoKit + SGGeoData). Тайз: 3D биет (гадарга, бөмбөрцөг, геологийн
   блок) + ар/хажуу талын газрын зургийн самбар (G.board), хэрэглэгч зургийн агуулга, элемент, өнгө, ангиллыг сонгож хэмжинэ.
   basics — газрын зургийн элемент (гарчиг, домог, масштаб, хойд зүг, координатын тор, эх сурвалж)-ийг хуудсанд байрлуулж давхцал, халхалтыг шалгах;
            алдаатай зургийн (seed) алдааг олох; масштабаар генерализаци (Дуглас–Пекер, хүлцэл = 0.5 мм × M) ба Тёпферийн хуультай харьцуулах.
   phys   — дэлхийн физик зураг: гипсометр + батиметрийн шатлал, сүүдэржүүлэлт, гол нуур (D.worldDem); бөмбөрцөг дээр дарж цэг, өндөр уншиж объект
            олох (seed), их тойргийн зай ба тэгш өнцөгт зураг дээрх зай, профиль.
   pol    — улс төр/засаг захиргааны зураг: зохиомол эх газарт хил тогтоох зарчим (байгалийн, меридиан/параллель, тэнцүү зай), Монголын аймгууд
            (D.MN.aimag); дөрвөн өнгөний бодлого (хөрш ялгаатай), нийслэл/төвийн тэмдэг, шошгыг давхцалгүй байрлуулах.
   topo   — топографийн зураг: изошугамын интервал (масштабын стандарт), үндсэн/зузаан/нэмэлт изошугам, уламжлалт тэмдэг, км тор; A–B зай, азимут,
            өндөр, налуу, профиль; торын нүдээр талбай хэмжих.
   geol   — геологийн зураг: G.block-оос газрын гадаргад гарсан давхаргын зураг, олон улсын стратиграфийн өнгөөр нас тодорхойлох, суналт/уналтын
            тэмдэг (луужин-налуу хэмжигч), хагарлын төрөл, огтлол.
   clim   — уур амьсгалын зураг: изотерм (интервал), изохиет, Кёппений өнгө (D.koppen), климатограмм ба салхины сарнайг зураг дээр давхцалгүй
            байрлуулах, үл мэдэгдэх станцын Кёппений ангийг климатограммаар тодорхойлох.
   hypso  — гипсометрийн өнгөний шатлал: тэнцүү/квантиль/natural breaks (Женкс)/стандарт ангилал, GVF, натурал ба хиймэл өнгө, сүүдэржүүлэлт +
            өндрийн шугам, гипсографын муруй (Монгол, дэлхий). */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, TH = window.THREE;
const { clamp, lerp, nf, pack, seed0, tx } = KIT, { rx } = BIZ;
const { terrain, gstats, grid, gsample, contours, map2d, textFit, cmap, h2r, r2h, hillshade, slope, classify, classOf, profile, hav, pip, costDist, tpi,
  fill, d8, acc, noise, rasterize } = GK;

/* ---------- нийтлэг ---------- */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const intIn = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d);
const ok = (b) => (b ? "✓" : "✗");
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const sum = (a) => { let s = 0; for (const v of a) s += v; return s; };
const D2R = Math.PI / 180, KMD = 111.195;
const NOTE = "Өгөгдөл, хэлбэр ойролцоо — сургалтын утга (албан ёсны хил, статистик биш)";
const nfK = (v) => (Number.isFinite(+v) ? String(Math.round(+v)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") : "—");
const niceStep = (v) => { const m = 10 ** Math.floor(Math.log10(Math.max(v, 1e-6))), r = v / m; return (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * m; };
const llS = (lon, lat) => `${nf(Math.abs(lat), 1)}° ${lat >= 0 ? "х.ө." : "ө.ө."}, ${nf(Math.abs(lon), 1)}° ${lon >= 0 ? "з.у." : "б.у."}`;
const rhit = (a, b) => a && b && a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
const mixRGB = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// өнгөний цэгүүдээр (hex[]) t ∈ 0…1 → [r, g, b]
const ramp = (stops) => { const C = stops.map(h2r); return (t) => { const u = clamp(t, 0, 1) * (C.length - 1), k = Math.min(C.length - 2, Math.floor(u)); return mixRGB(C[k], C[k + 1], u - k); }; };
// гипсометр + батиметрийн стандарт шатлал (физик зураг)
const HB = [-11000, -6000, -4000, -2000, -200, 0, 200, 500, 1000, 2000, 3000, 4000, 5000, 9000];
const HC = ["#08306b", "#0b4a8f", "#2171b5", "#4292c6", "#9ecae1", "#3f9b4f", "#8cc66d", "#e6e29a", "#e0b96a", "#c98d4a", "#a3623a", "#8a5a4a", "#f4f4f4"], HRGB = HC.map(h2r);
const HN = HB.slice(0, -1).map((b, q) => (q === 0 ? "< −6000" : q === HB.length - 2 ? "> 5000" : `${nfK(b)}…${nfK(HB[q + 1])}`.replace(/-/g, "−")));
const hcls = (z) => { for (let q = HB.length - 2; q >= 0; q--) if (z >= HB[q]) return q; return 0; };

// Дуглас–Пекер (тэгш өнцөгт проекц, cos φ засвар; eps — км). closed — битүү олон өнцөгт
function dp(pts, eps, closed) {
  const src = closed ? pts.concat([pts[0]]) : pts, n = src.length; if (n < 3 || !(eps > 0)) return pts.slice();
  let la = 0; for (const p of src) la += p[1]; const kx = Math.cos(la / n * D2R) * KMD, Pp = src.map((p) => [p[0] * kx, p[1] * KMD]);
  const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const stk = [[0, n - 1]];
  if (closed) { let mi = 0, mx = -1; for (let i = 1; i < n - 1; i++) { const d = Math.hypot(Pp[i][0] - Pp[0][0], Pp[i][1] - Pp[0][1]); if (d > mx) { mx = d; mi = i; } } keep[mi] = 1; stk.length = 0; stk.push([0, mi],
    [mi, n - 1]); }
  while (stk.length) { const [a, b] = stk.pop(); const [x1, y1] = Pp[a], [x2, y2] = Pp[b], dx = x2 - x1, dy = y2 - y1, Ln = Math.hypot(dx, dy); let mx = -1, mi = -1;
    for (let i = a + 1; i < b; i++) { const d = Ln > 1e-9 ? Math.abs(dy * (Pp[i][0] - x1) - dx * (Pp[i][1] - y1)) / Ln : Math.hypot(Pp[i][0] - x1, Pp[i][1] - y1); if (d > mx) { mx = d; mi = i; } }
    if (mi > 0 && mx > eps) { keep[mi] = 1; stk.push([a, mi], [mi, b]); } }
  const out = src.filter((_, i) => keep[i]); if (closed) out.pop(); return out;
}
const plen = (pts, closed) => { let s = 0; for (let i = 1; i < pts.length; i++) s += hav(pts[i - 1], pts[i]); if (closed && pts.length > 2) s += hav(pts[pts.length - 1], pts[0]); return s; };
// DSatur — хөрш ялгаатай өнгө (adj — хөршийн жагсаалт) → өнгөний индекс[]
function dsatur(adj) {
  const n = adj.length, col = new Array(n).fill(-1);
  for (let s = 0; s < n; s++) { let b = -1, bs = -1, bd = -1;
    for (let v = 0; v < n; v++) { if (col[v] >= 0) continue; const sat = new Set(adj[v].map((u) => col[u]).filter((c) => c >= 0)).size, d = adj[v].length; if (sat > bs || (sat === bs && d > bd)) { b = v; bs = sat;
      bd = d; } }
    const used = new Set(adj[b].map((u) => col[u])); let c = 0; while (used.has(c)) c++; col[b] = c; }
  return col;
}
const conflicts = (adj, col) => { let n = 0; adj.forEach((a, u) => a.forEach((v) => { if (v > u && col[u] >= 0 && col[u] === col[v]) n++; })); return n; };
// шошго байрлуулах: тэмдгийн эргэн тойронд 8 байрлалаас давхцал хамгийн бага (auto) эсвэл бүгдийг төвд нь (center) → {rects, over}
function labels(c, items, auto, fs) {
  c.font = FNT(fs, 700); const R = [], OFF = [[1, -1], [1, 1], [-1, -1], [-1, 1], [1, 0], [-1, 0], [0, -1], [0, 1]];
  const sy = items.map((q) => [q.x - q.r, q.y - q.r, 2 * q.r, 2 * q.r]);
  for (const q of items) { const w = c.measureText(q.t).width + 4, h = fs * 1.15; let best = null, bs = 1e9;
    for (const [ox, oy] of auto ? OFF : [[0, 0]]) { const x = auto ? q.x + (ox > 0 ? q.r + 2 : ox < 0 ? -q.r - 2 - w : -w / 2) : q.x - w / 2, y = auto ? q.y + (oy > 0 ? q.r : oy < 0 ? -q.r - h : -h / 2) : q.y - h / 2;
      const r = [x, y, w, h]; let s = 0; for (const o of R) if (rhit(r, o)) s += 10; for (const o of sy) if (rhit(r, o)) s += 3; if (s < bs) { bs = s; best = r; } if (!s) break; }
    R.push(best); }
  let over = 0, sym = 0; for (let a = 0; a < R.length; a++) { for (let b = a + 1; b < R.length; b++) if (rhit(R[a], R[b])) over++; if (sy.some((o) => rhit(R[a], o))) sym++; }
  return { rects: R, over, sym };
}
function drawLabels(c, items, L0, fs, color = "#0f172a") {
  c.font = FNT(fs, 700); c.textAlign = "left"; c.textBaseline = "top"; c.lineJoin = "round";
  items.forEach((q, n) => { const r = L0.rects[n]; c.strokeStyle = "rgba(255,255,255,.92)"; c.lineWidth = fs * 0.3; c.strokeText(q.t, r[0] + 2, r[1] + 1); c.fillStyle = color; c.fillText(q.t, r[0] + 2, r[1] + 1); });
}
// хойд зүгийн сум (rot — радиан; 0 = дээш)
function narrow(c, x, y, s = 1, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.moveTo(0, -22 * s); c.lineTo(10 * s, 12 * s); c.lineTo(0, 5 * s); c.closePath(); c.fillStyle = "#0f172a"; c.fill();
  c.beginPath(); c.moveTo(0, -22 * s); c.lineTo(-10 * s, 12 * s); c.lineTo(0, 5 * s); c.closePath(); c.fillStyle = "#ffffff"; c.fill(); c.strokeStyle = "#0f172a"; c.lineWidth = 1.4; c.stroke();
  c.font = FNT(14 * s, 800); c.textAlign = "center"; c.textBaseline = "bottom"; c.fillStyle = "#0f172a"; c.fillText("Х", 0, -24 * s); c.restore();
}
// шугаман масштаб: pxkm — 1 км-т ногдох px, maxPx; mult — алдаатай шошгын үржвэр → км
function sbar(c, x, y, pxkm, maxPx, mult = 1, fs = 13) {
  const km = niceStep(maxPx / pxkm * 0.8), Lp = km * pxkm;
  for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? "#ffffff" : "#1f2937"; c.fillRect(x + Lp * k / 4, y, Lp / 4, 7); } c.strokeStyle = "#1f2937"; c.lineWidth = 1; c.strokeRect(x, y, Lp, 7);
  c.font = FNT(fs, 700); c.fillStyle = "#0f172a"; c.textBaseline = "bottom";
  for (const [t, s] of [[0, "0"], [0.5, nfK(km * mult / 2)], [1, nfK(km * mult) + " км"]]) { c.textAlign = t === 0 ? "left" : t === 1 ? "right" : "center"; c.fillText(s, x + Lp * t, y - 2); }
  return km;
}
const box = (c, r, fill = "rgba(255,255,255,.93)", stroke = "#94a3b8") => { c.fillStyle = fill; c.fillRect(r[0], r[1], r[2], r[3]); c.strokeStyle = stroke; c.lineWidth = 1; c.strokeRect(r[0] + 0.5, r[1] + 0.5,
  r[2] - 1, r[3] - 1); };

/* ---------- тайз: 3D биет + самбар. Өргөн дэлгэцэд зэрэгцээ; нарийн (≤ 560 px) дэлгэцэд биет урд, самбар ард өндөрт ---------- */
function stage(X, K, G, title, kind = "terr") {
  const sm = K.small, B = G.board(1024, 640, { w: sm ? 7.4 : 7.6, at: sm ? [0, 0.5, -2.45] : [3.95, 0, 0.15], tilt: sm ? -0.22 : -0.62, title });
  const glb = kind === "globe", gr = sm ? 1.45 : 2.25;
  return { B, sm, at: sm ? [0, 0, 1.55] : [-3.95, 0, 0.25], size: sm ? 7.2 : 7.4, gr, gat: sm ? [0, gr + 0.1, 1.4] : [-3.95, gr + 0.45, 0.1],
    view: sm ? K.view({ w: 8.2, h: glb ? 8.6 : 9.2, target: [0, glb ? 2.6 : 2.3, -0.4], dir: [0, 0.6, 1] }) : K.view({ w: 16.4, h: glb ? 7.2 : 6.4, target: [0, glb ? 1.9 : 1.3, 0], dir: [0, 0.82, 1] }) };
}
// самбарын толгой (гарчиг баруун тийш — зүүн дээд буланг 3D-ийн цонх халхалж болно), доод зурвас
function bhead(B, head) { const c = B.ctx, w = B.cw; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, w, B.ch); c.fillStyle = "#0f172a"; c.fillRect(0, 0, w, 40); tx(c, head, w - 14, 20, { s: 20, c: "#f8fafc", a: "right",
  max: w - 28 }); }
function bnote(B, s = NOTE) { tx(B.ctx, s, B.cw - 10, B.ch - 9, { s: 11, w: 600, c: "#64748b", a: "right", max: B.cw - 20 }); B.dirty(); }
// бөмбөрцөг дээр дарсан цэг → [lon, lat] | null
const _iv = TH ? new TH.Matrix4() : null;
function gpick(G, Gb) {
  const r = G.ray(); if (!r) return null; Gb.mesh.updateWorldMatrix(true, false); _iv.copy(Gb.mesh.matrixWorld).invert(); const ray = r.clone().applyMatrix4(_iv);
  const p = ray.intersectSphere(new TH.Sphere(new TH.Vector3(), Gb.r), new TH.Vector3()); if (!p) return null;
  return [Math.atan2(-p.z, p.x) / D2R, Math.asin(clamp(p.y / Gb.r, -1, 1)) / D2R];
}
// бөмбөрцгийг (lon, lat) цэгээр камер руу эргүүлэх
function gface(Gb, lon, lat) { Gb.spin.rotation.y = (-90 - lon) * D2R; Gb.g.rotation.x = clamp(lat - 22, -60, 60) * D2R; }
// дэлхийн DEM (360 × 180) + сүүдэр — кэш
let WDC = null;
function wdem(D) { if (WDC) return WDC; const g = D.worldDem(360, 180), hs = hillshade(g, { z: 40 }); return (WDC = { g, hs, s: gstats(g) }); }
// физик зургийн растер өнгө (шатлал + сүүдэр)
const physFn = (W0, shade) => (v, i, j) => { const c = HRGB[hcls(v)], f = shade && v > 0 ? clamp(0.62 + 0.55 * W0.hs.a[j * W0.g.w + i], 0.5, 1.12) : 1; return [c[0] * f, c[1] * f, c[2] * f]; };
// Монголын суурь: DEM (хилээс гадна загварын суурь), аймгийн хөршлөл (160 × 80 торонд)
let MNC = null;
function mnBase(D) {
  if (MNC) return MNC; const MN = D.MN, g = D.MN.dem(192), s = gstats(g), base = Math.round(s.min - 170);
  const v = { w: g.w, h: g.h, a: g.a.map((z) => (z === z ? z : base)), cell: g.cell, bbox: g.bbox.slice() }, A = MN.aimag, AW = 160, AH = 80, bb = MN.bbox;
  const ord = A.map((a, q) => q).sort((p, q) => A[p].area - A[q].area), bx = A.map((a) => { const b = [1e9, 1e9, -1e9, -1e9]; for (const p of a.polys) for (const [x, y] of p) { b[0] = Math.min(b[0], x);
    b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; });
  const id = new Int8Array(AW * AH).fill(-1);
  for (let j = 0; j < AH; j++) for (let i = 0; i < AW; i++) { const lon = bb[0] + (i + 0.5) * (bb[2] - bb[0]) / AW, lat = bb[3] - (j + 0.5) * (bb[3] - bb[1]) / AH, pt = [lon, lat];
    for (const q of ord) { const b = bx[q]; if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) continue; const a = A[q];
      if (a.polys.some((p) => pip(pt, p)) && !(a.holes || []).some((h) => pip(pt, h))) { id[j * AW + i] = q; break; } } }
  const adj = A.map(() => new Set());
  for (let j = 0; j < AH; j++) for (let i = 0; i < AW; i++) { const a = id[j * AW + i]; if (a < 0) continue;
    for (const [di, dj] of [[1, 0], [0, 1]]) { const ii = i + di, jj = j + dj; if (ii >= AW || jj >= AH) continue; const b = id[jj * AW + ii]; if (b >= 0 && b !== a) { adj[a].add(b); adj[b].add(a); } } }
  return (MNC = { g, v, s, base, adj: adj.map((q) => [...q].sort((p, r) => p - r)) });
}
const MNB = [86.9, 41.1, 120.7, 52.6];
const MHB = [500, 1000, 1500, 2000, 2500, 3000, 4500], MHC = ["#8cc66d", "#d9df8f", "#e6c77a", "#d2a05a", "#b07a45", "#8a5a4a"], MHRGB = MHC.map(h2r);
const mhFn = (v) => MHRGB[clamp(classOf(v, MHB), 0, 5)];

const M = {};

/* ======================= basics — газрын зургийн элемент, зохиомж, генерализаци ======================= */
M.basics = (X, K, B, G, D) => {
  if (!D) throw new Error("gcra: SGGeoData алга");
  const MN = D.MN, mb = mnBase(D), P = X.p, S = stage(X, K, G, "Газрын зургийн хуудас"), BD = S.B;
  const SC = [1e6, 5e6, 1e7, 2.5e7, 5e7], EL = ["title", "legend", "scale", "north", "grid"];
  const ELN = { title: "Гарчиг", legend: "Домог", scale: "Масштаб", north: "Хойд зүг", grid: "Координатын тор" };
  const TYN = { phys: "Физик газрын зураг", adm: "Засаг захиргааны хуваарь", them: "Хүн амын нягтшил" };
  const ERRN = { title: "гарчиг зургийн агуулгатай таарахгүй", legend: "домгийн нэг ангийн өнгө зурагтай таарахгүй", scale: "шугаман масштабын тоо 2 дахин буруу",
    north: "хойд зүгийн сум урагш заасан", grid: "өргөргийн шошго доош өсч байна" };
  const st = { seed: seed0(), err: [], errN: 0, found: [], fa: 0, log: [] };
  const lines0 = [{ p: MN.outline, c: true }].concat(MN.rivers.map((r) => ({ p: r.line, c: false }))), n0 = sum(lines0.map((q) => q.p.length)), GC = new Map();
  const gen = (s) => { let r = GC.get(s); if (r) return r; const tol = 0.5e-6 * s, ls = lines0.map((q) => dp(q.p, tol, q.c)); r = { tol, ls, n: sum(ls.map((q) => q.length)), per: plen(ls[0], true) }; GC.set(s, r);
    return r; };
  const nT = (s) => gen(1e6).n * Math.sqrt(1e6 / s);
  const acol = dsatur(mb.adj), APAL = ["#fbb4ae", "#b3cde3", "#ccebc5", "#fed9a6", "#decbe4"];
  const DB = [0, 1, 2, 4, 10, 1e6], DC = ["#fff5eb", "#fdd0a2", "#fd8d3c", "#d94801", "#7f2704"], dens = (a) => a.pop / Math.max(0.1, a.area);
  // 3D: Монголын рельеф + наасан нарийвчилсан зураг (эх өгөгдөл) + генерализацилсан хил (шар)
  const OW = G.low ? 1024 : 1536, OH = Math.round(OW * (mb.v.h - 1) / (mb.v.w - 1)), ocv = document.createElement("canvas"); ocv.width = OW; ocv.height = OH;
  const oc = ocv.getContext("2d"), dl = (mb.g.bbox[2] - mb.g.bbox[0]) / mb.g.w, dt = (mb.g.bbox[3] - mb.g.bbox[1]) / mb.g.h;
  const OM = map2d(oc, { x: 0, y: 0, w: OW, h: OH, bbox: [mb.g.bbox[0] + dl / 2, mb.g.bbox[1] + dt / 2, mb.g.bbox[2] - dl / 2, mb.g.bbox[3] - dt / 2], pad: 0 });
  const T3 = G.terrain(mb.v, { size: S.size, hx: 45, at: S.at, color: () => [220, 220, 220], lift: 0.05, tag: "Монгол орны рельеф — нарийвчилсан эх өгөгдөл (хар хил), генерализаци (шар)" });
  const comp = K.sculpt("gcra-cmp", (s) => s.cyl(0.36, 0.38, 0.06, 0, 0, 0, "#e2e8f0").cone(0.11, 0.5, 0, 0.07, 0, "#dc2626", { rx: -Math.PI / 2 }).cone(0.11, 0.5, 0, 0.07, 0, "#334155", { rx: Math.PI / 2 }));
  K.put(comp, S.at[0] + S.size / 2 - 0.55, 0, S.at[2] + T3.D / 2 + 0.55); X.tag(comp, "Луужин — бодит хойд зүг (−z)");
  function overlay() {
    const g0 = gen(+P.scale); oc.fillStyle = "#cfcabd"; oc.fillRect(0, 0, OW, OH); OM.raster(mb.g, mhFn, 1);
    for (const r of MN.rivers) OM.line(r.line, "#1d4ed8", 2.2); for (const l of MN.lakes) if (l.poly) OM.poly(l.poly, "#3b82f6", "#1e3a8a", 1);
    OM.poly(MN.outline, null, "#111827", 3); OM.line(g0.ls[0].concat([g0.ls[0][0]]), "#facc15", 4, [10, 6]); T3.overlay(ocv);
  }
  let lay = null;
  function draw() {
    const c = BD.ctx, W = BD.cw, H = BD.ch, ty = P.type, E = new Set(st.err), g0 = gen(+P.scale); c.fillStyle = "#fbfaf6"; c.fillRect(0, 0, W, H);
    const top = P.title === "top" ? 54 : 12, bot = P.title === "bottom" ? 54 : 12, Mp = map2d(c, { x: 12, y: top, w: W - 24, h: H - top - bot, bbox: MNB, pad: 2 });
    Mp.bg("#e9e6dc"); const items = [];
    if (ty === "phys") { Mp.raster(mb.g, mhFn, 1); for (const l of g0.ls.slice(1)) Mp.line(l, "#1d4ed8", 1.8); for (const l of MN.lakes) if (l.poly) Mp.poly(l.poly, "#60a5fa", "#1e3a8a", 1);
      MHC.forEach((col, q) => items.push({ t: `${nfK(MHB[q])}–${nfK(MHB[q + 1])} м`, c: col })); items.push({ t: "Гол", c: "#1d4ed8", line: true }); }
    else if (ty === "adm") { MN.aimag.forEach((a, q) => { for (const p of a.polys) Mp.poly(p, APAL[acol[q] % 5], "#475569", 1); });
      for (const a of MN.aimag) Mp.pt(a.at, a.k === MN.aimag[21].k ? 6 : 3.6, a.k === MN.aimag[21].k ? "#dc2626" : "#0f172a", "#ffffff");
      items.push({ t: "Аймгийн хил", c: "#475569", line: true }, { t: "Аймгийн төв", c: "#0f172a" }, { t: "Нийслэл", c: "#dc2626" }, { t: "Улсын хил", c: "#7f1d1d", line: true }); }
    else { MN.aimag.forEach((a) => { const q = clamp(classOf(dens(a), DB), 0, 4); for (const p of a.polys) Mp.poly(p, DC[q], "#ffffff", 1); });
      DC.forEach((col, q) => items.push({ t: q === 4 ? "> 10 хүн/км²" : `${DB[q]}–${DB[q + 1]} хүн/км²`, c: col })); }
    Mp.poly(g0.ls[0], null, "#7f1d1d", 2.6);
    if (P.grid) { c.save(); c.strokeStyle = "rgba(51,65,85,.45)"; c.lineWidth = 1; for (let lo = 90; lo <= 120; lo += 5) Mp.line([[lo, 41], [lo, 52.6]], "rgba(51,65,85,.45)", 1);
      for (let la = 42; la <= 52; la += 2) Mp.line([[86.9, la], [120.7, la]], "rgba(51,65,85,.45)", 1); c.restore();
      for (let lo = 90; lo <= 120; lo += 5) Mp.text([lo, 52.3], lo + "° з.у.", { size: 11, w: 600, color: "#334155" });
      for (let la = 42; la <= 52; la += 2) Mp.text([87.6, la], (E.has("grid") ? 94 - la : la) + "°", { size: 11, w: 600, color: "#334155", align: "left", dy: -7 }); }
    if (E.has("legend") && items.length > 1) { const q = items.findIndex((it) => !it.line); if (q >= 0) items[q] = Object.assign({}, items[q], { c: "#7c3aed" }); }
    // элементүүд
    const R = {}; c.font = FNT(14, 600);
    if (P.title !== "none") { const t = "МОНГОЛ УЛС — " + TYN[E.has("title") ? (ty === "phys" ? "them" : "phys") : ty]; c.font = FNT(24, 800); const tw = c.measureText(t).width + 24;
      R.title = [W / 2 - tw / 2, P.title === "top" ? 8 : H - 48, tw, 40]; box(c, R.title, "#ffffff", "#cbd5e1"); tx(c, t, W / 2, R.title[1] + 20, { s: 24, w: 800, a: "center" }); }
    const corner = (pos, w, h) => [pos[1] === "l" ? 18 : W - 18 - w, pos[0] === "t" ? 18 : H - 18 - h, w, h];
    if (P.legend !== "none") { c.font = FNT(14, 600); const lw = Math.max(110, ...items.map((q) => c.measureText(q.t).width)) + 46, lh = items.length * 21 + 34;
      R.legend = corner(P.legend, lw, lh); box(c, R.legend); tx(c, "Тайлбар", R.legend[0] + 10, R.legend[1] + 14, { s: 14, w: 800 });
      items.forEach((q, n) => { const y = R.legend[1] + 36 + n * 21; if (q.line) { c.strokeStyle = q.c; c.lineWidth = 3; c.beginPath(); c.moveTo(R.legend[0] + 10, y); c.lineTo(R.legend[0] + 34, y); c.stroke(); }
        else { c.fillStyle = q.c; c.fillRect(R.legend[0] + 10, y - 7, 24, 14); c.strokeStyle = "#64748b"; c.strokeRect(R.legend[0] + 10.5, y - 6.5, 23, 13); }
        tx(c, q.t, R.legend[0] + 42, y, { s: 13, w: 600, max: lw - 50 }); }); }
    const pxkm = Mp.s / KMD;
    if (P.sbar !== "none") { R.scale = corner(P.sbar, 250, 58); box(c, R.scale); tx(c, "М 1:" + nfK(+P.scale), R.scale[0] + 10, R.scale[1] + 14, { s: 13, w: 800 });
      sbar(c, R.scale[0] + 12, R.scale[1] + 40, pxkm, 220, E.has("scale") ? 2 : 1, 12); }
    if (P.north !== "none") { R.north = corner(P.north, 54, 70); box(c, R.north); narrow(c, R.north[0] + 27, R.north[1] + 42, 1, E.has("north") ? Math.PI : 0); }
    if (P.source) { c.font = FNT(12, 600); const t = "Эх сурвалж: Natural Earth (хялбаршуулсан), сургалтын бүдүүвч · 2026", tw = c.measureText(t).width + 16;
      R.source = [W / 2 - tw / 2, H - 30, tw, 22]; box(c, R.source, "rgba(255,255,255,.85)", "#e2e8f0"); tx(c, t, W / 2, H - 19, { s: 12, w: 600, a: "center", c: "#475569" }); }
    // зохиомжийн шалгалт
    const ks = Object.keys(R); let ov = 0; const pairs = [];
    for (let a = 0; a < ks.length; a++) for (let b = a + 1; b < ks.length; b++) if (rhit(R[ks[a]], R[ks[b]])) { ov++; pairs.push(ELN[ks[a]] || "Эх сурвалж", ELN[ks[b]] || "Эх сурвалж"); }
    let cov = 0; if (R.legend) { let n = 0, inn = 0; const r = R.legend; for (let a = 0; a < 10; a++) for (let b = 0; b < 6; b++) { const q = Mp.ll(r[0] + (a + 0.5) / 10 * r[2], r[1] + (b + 0.5) / 6 * r[3]); n++;
      if (q && MN.inside(q[0], q[1])) inn++; } cov = inn / n * 100; }
    for (const k of ks) if (ov && pairs.includes(ELN[k] || "Эх сурвалж")) { c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.setLineDash([8, 5]); c.strokeRect(R[k][0] - 2, R[k][1] - 2, R[k][2] + 4, R[k][3] + 4);
      c.setLineDash([]); }
    const nE = (P.title !== "none") + (P.legend !== "none") + (P.sbar !== "none") + (P.north !== "none") + !!P.grid + !!P.source;
    lay = { R, ov, cov, nE, g0 }; BD.dirty();
  }
  function score() {
    const sc = new Set(st.log.map((r) => r[0])), ty = new Set(st.log.map((r) => r[6])), best = st.log.find((r) => r[3] === 6 && r[4] === 0 && r[5] < 10);
    const c1 = lay.nE === 6, c2 = !!best || (lay.ov === 0 && lay.cov < 10 && lay.nE >= 4), c3 = st.errN > 0 && st.err.length === 0 && st.fa <= 1, c4 = sc.size >= 3, c5 = ty.size >= 2;
    const s = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 25 : 0) + (c4 ? 20 : 0) + (c5 ? 15 : 0);
    const gl = [...sc].sort((a, b) => a - b).map((m) => { const q = gen(m); return `1:${nfK(m)} — ${q.n} орой (Тёпфер ${nf(nT(m), 0)})`; }).join("; ");
    X.result(`<b>Дүгнэлт — ${s}/100</b><br>${ok(c1)} Зургийн 6 элемент бүгд байгаа (${lay.nE}/6) (20)<br>${ok(c2)} Элементүүд давхцаагүй, домог газрын агуулгыг < 10 % халхалсан (20)` +
      `<br>${ok(c3)} Алдаатай зургийн ${st.errN} алдааг бүгдийг олсон (${st.found.length} олсон, ${st.err.length} үлдсэн, буруу тэмдэглэсэн ${st.fa}; ≤ 1) (25)` +
      `<br>${ok(c4)} ${sc.size} масштабаар генерализаци бүртгэсэн (≥ 3, 20)` +
      (gl ? `: ${gl}` : "") + `<br>${ok(c5)} ${ty.size} төрлийн зураг зохиосон (≥ 2, 15)<br>Лавлах: Тёпферийн хууль n<sub>f</sub> = n<sub>a</sub>·√(M<sub>a</sub>/M<sub>f</sub>); хүлцэл 0.5 мм нь 1:10 000 000-д 5 км.`);
    X.step(5);
  }
  function newErr() { const R = rx(st.seed * 7 + 13), pool = EL.slice(); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    st.err = pool.slice(0, 2 + Math.floor(R() * 2)); st.errN = st.err.length; st.found = []; st.fa = 0; }
  const chart0 = () => { X.chartCfg({ series: [{ n: "Дуглас–Пекер (бүртгэсэн)", c: "#2563eb" }, { n: "Тёпферийн хууль", c: "#f97316" }] }); X.plotSet(1, SC.map((s) => [s / 1e6, +nT(s).toFixed(1)]));
    X.plotSet(0, [...new Map(st.log.map((r) => [r[0], r[2]])).entries()].sort((a, b) => a[0] - b[0]).map(([s, n]) => [s / 1e6, n])); };
  return {
    title: "Газрын зургийн элемент, зохиомж ба генерализаци",
    goal: "Газрын зургийн <b>6 элемент</b>-ийг (гарчиг, домог, масштаб, хойд зүг, координатын тор, эх сурвалж) хуудсанд байрлуулж <b>давхцал, халхалт</b>-гүй зохиомж олох; " +
      "алдаатай зургийн алдааг тодорхойлж засах; зорилтот масштабаар <b>генерализаци</b> (Дуглас–Пекер) хийж оройн тоог Тёпферийн хуультай харьцуулах.",
    kit: ["Монгол орны 3D рельеф (D.MN.dem)", "Зургийн хуудас 1024 × 640 (самбар)", "Зургийн 3 төрөл: физик, засаг захиргаа, сэдэвчилсэн", "Дуглас–Пекерийн хялбаршуулалт", "Луужин (бодит хойд зүг)"],
    theory: "<b>Элементүүд:</b> гарчиг (юу, хаана, хэзээ), домог (зураг дээрх бүх тэмдэг, өнгө), масштаб (тоон 1:M ба шугаман — зургийг томруулж/жижигрүүлэхэд шугаман нь үнэн хэвээр), " +
      "хойд зүг, координатын тор (өргөрөг хойш өснө), эх сурвалж, огноо. Элементүүд хоорондоо болон гол агуулгатай давхцахгүй, тэнцвэртэй байрлана.<br>" +
      "<b>Генерализаци</b> — масштаб жижгэрэхэд дүрсийг хялбаршуулах. Дуглас–Пекер: шугамын эхний ба сүүлийн цэгийг холбосон хэрчмээс хамгийн хол цэг хүлцлээс (ε) хол бол үлдээж, " +
      "хоёр хэсэгт давтана. ε = 0.5 мм × M (зураг дээр ялгагдах хамгийн бага хэмжээ).<br><b>Тёпферийн хууль:</b> n<sub>f</sub> = n<sub>a</sub>·√(M<sub>a</sub>/M<sub>f</sub>) — зорилтот зурагт үлдэх объектын тоо.",
    safety: "Компьютерийн ажил. Хил, хэлбэр нь бүдүүвч (сургалтын утга) — албан ёсны хилийн зураг биш. Хэвлэх зурагт эх сурвалж, огноог заавал бичнэ.",
    steps: ["Зургийн төрлийг сонгож, элемент бүрийн байрлалыг тохируулна.", "Давхцал (улаан хүрээ) ба домгийн халхалтыг 0 болгоно.", "Алдаатай элементийг сонгож «Алдаа гэж тэмдэглэх» — бүх алдааг олно.",
      "Зорилтот масштабыг 1:1 сая → 1:50 сая болгож, тус бүрд «Бүртгэх».", "Өөр төрлийн зураг зохиож бүртгэнэ.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "type", n: "Зургийн төрөл", opts: [["phys", "Физик (өндөршил)"], ["adm", "Засаг захиргааны"], ["them", "Сэдэвчилсэн (хүн амын нягтшил)"]], v: "phys" },
      { k: "scale", n: "Зорилтот масштаб", opts: SC.map((s) => [s, "1:" + nfK(s)]), v: 1e7 },
      { k: "title", n: "Гарчиг", opts: [["top", "Дээд талд"], ["bottom", "Доод талд"], ["none", "Байхгүй"]], v: "top" },
      { k: "legend", n: "Домог", opts: [["br", "Баруун доод"], ["bl", "Зүүн доод"], ["tr", "Баруун дээд"], ["tl", "Зүүн дээд"], ["none", "Байхгүй"]], v: "br" },
      { k: "sbar", n: "Масштаб", opts: [["bl", "Зүүн доод"], ["br", "Баруун доод"], ["tl", "Зүүн дээд"], ["none", "Байхгүй"]], v: "bl" },
      { k: "north", n: "Хойд зүгийн сум", opts: [["tr", "Баруун дээд"], ["tl", "Зүүн дээд"], ["br", "Баруун доод"], ["none", "Байхгүй"]], v: "tr" },
      { k: "grid", n: "Координатын тор", bool: true, v: true },
      { k: "source", n: "Эх сурвалж, огноо", bool: true, v: false },
      { k: "el", n: "Шалгах элемент", opts: EL.map((e) => [e, ELN[e]]), v: "title" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "flag", n: "Алдаа гэж тэмдэглэх", icon: "flag" }, { k: "bad", n: "Шинэ алдаатай зураг", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт",
      icon: "check" }],
    chart: { x: "Масштабын хуваарь M, сая", y: "Оройн тоо", type: "both", series: [{ n: "Дуглас–Пекер (бүртгэсэн)", c: "#2563eb" }, { n: "Тёпферийн хууль", c: "#f97316" }] },
    cols: ["Масштаб", "Хүлцэл, км", "Орой", "Тёпфер", "Хилийн урт, км", "Элемент", "Давхцал", "Халхалт, %", "Төрөл"],
    view: S.view,
    reset() { st.seed = seed0(); st.log = []; newErr(); X.clearRows(); X.result(null); overlay(); draw(); chart0(); },
    onParam(k) { if (k === "scale") { overlay(); X.step(3); } if (k !== "el") draw(); if (["title", "legend", "sbar", "north", "grid", "source"].includes(k)) X.step(0); if (k === "type") X.step(0);
      if (lay.ov === 0 && lay.cov < 10 && lay.nE >= 4) X.step(1); },
    onAction(k) {
      if (k === "rec") { const g0 = lay.g0, s = +P.scale; X.row(["1:" + nfK(s), nf(g0.tol, 1), g0.n, nf(nT(s), 0), nfK(g0.per), `${lay.nE}/6`, lay.ov, nf(lay.cov, 0), TYN[P.type]]);
        st.log.push([s, +g0.tol.toFixed(2), g0.n, lay.nE, lay.ov, +lay.cov.toFixed(1), P.type]); if (st.log.length > 40) st.log.shift(); chart0(); X.step(3); if (new Set(st.log.map((r) => r[6])).size > 1) X.step(4);
        X.note(`Бүртгэв: 1:${nfK(s)} — ${g0.n} орой`); }
      else if (k === "flag") { const e = P.el; if (st.err.includes(e)) { st.err = st.err.filter((q) => q !== e); st.found.push(e); X.note(`Зөв: ${ELN[e]} — ${ERRN[e]}. Засагдлаа.`); draw();
        if (!st.err.length) X.step(2); }
        else if (st.found.includes(e)) X.note(`${ELN[e]} аль хэдийн засагдсан`, true); else { st.fa++; X.note(`${ELN[e]} зөв байна — буруу тэмдэглэлээ`, true); } }
      else if (k === "bad") { st.seed = seed0(); newErr(); draw(); X.note(`Шинэ алдаатай зураг: ${st.errN} алдаа нуугдсан`); }
      else if (k === "chk") score();
    },
    read: () => { const g0 = gen(+P.scale); return [["Зорилтот масштаб", "1:" + nfK(+P.scale)], ["Хүлцэл (0.5 мм × M)", nf(g0.tol, 1), "км"], ["Оройн тоо (эх " + n0 + ")", String(g0.n)],
      ["Тёпферийн хууль", nf(nT(+P.scale), 0)], ["Хилийн урт", nfK(g0.per), "км"], ["Элемент", `${lay ? lay.nE : 0}/6`], ["Давхцал", String(lay ? lay.ov : 0)], ["Домгийн халхалт", nf(lay?.cov, 0), "%"],
      ["Олсон алдаа", `${st.found.length}/${st.errN}`]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, err: st.err, errN: st.errN, found: st.found, fa: st.fa, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      const el = (a) => (Array.isArray(a) ? [...new Set(a.filter((q) => EL.includes(q)))] : []); st.err = el(s.err); st.found = el(s.found).filter((q) => !st.err.includes(q));
      st.errN = intIn(s.errN, 0, 5, st.err.length + st.found.length); st.fa = intIn(s.fa, 0, 1e5, 0);
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 7).map((r) => [oneOf(r[0], SC, 1e7), num(r[1], 0, 100, 0), intIn(r[2], 0, 1e5, 0), intIn(r[3], 0, 6, 0),
        intIn(r[4], 0, 20, 0), num(r[5], 0, 100, 0), oneOf(r[6], ["phys", "adm", "them"], "phys")]);
      overlay(); draw(); chart0();
    },
    dispose() {},
  };
};

/* ======================= phys — дэлхийн физик газрын зураг унших ======================= */
M.phys = (X, K, B, G, D) => {
  if (!D) throw new Error("gcra: SGGeoData алга");
  const W = D.W, W0 = wdem(D), P = X.p, S = stage(X, K, G, "Физик газрын зураг", "globe"), BD = S.B;
  const REG = { world: ["Дэлхий", [-180, -60, 180, 80]], asia: ["Ази", [25, -10, 150, 75]], africa: ["Африк", [-20, -36, 55, 38]], europe: ["Европ", [-25, 34, 45, 72]],
    nam: ["Хойд Америк", [-170, 5, -50, 75]], sam: ["Өмнөд Америк", [-85, -57, -32, 14]], aus: ["Австрали, Далайн орнууд", [105, -48, 180, 0]] };
  // объектын сан (оргил, гүн, нуур, цөл, голын амсар)
  const POOL = [];
  for (const r of W.ranges) if (r.peak) POOL.push({ n: r.peak.name, at: r.peak.at, k: "оргил", tol: 350 });
  for (const o of W.ocean) if (o.depthMax) POOL.push({ n: o.depthMax.name, at: o.depthMax.at, k: "далайн хамгийн гүн цэг", tol: 450 });
  for (const l of W.lakes) POOL.push({ n: l.name, at: l.at, k: "нуур", tol: 350 });
  for (const d of W.deserts) POOL.push({ n: d.name, at: d.at, k: "цөл", tol: 600 });
  for (const r of W.rivers.slice(0, 14)) POOL.push({ n: r.name + " (амсар)", at: r.line[r.line.length - 1], k: "голын амсар", tol: 350 });
  const st = { seed: seed0(), found: [], marks: [], A: null, B: null, regs: [], tgt: [] };
  let cur = [0, 0], prof = null;
  // бөмбөрцөг
  const gcv = rasterize(W0.g, physFn(W0, true), { slot: "gcra-gl" });
  const Gb = G.globe({ r: S.gr, at: S.gat, tilt: 0, grid: true, paint(c, w, h) { c.imageSmoothingEnabled = true; c.drawImage(gcv, 0, 0, w, h); c.strokeStyle = "#1d4ed8"; c.lineWidth = w / 900;
    for (const r of W.rivers) { c.beginPath(); r.line.forEach(([lo, la], q) => { const x = (lo + 180) / 360 * w, y = (90 - la) / 180 * h; if (q) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); } } });
  X.tag(Gb.mesh, "Бөмбөрцөг — дарж цэг сонгоно", () => { const q = gpick(G, Gb); if (q) { X.setParam("lon", Math.round(q[0] * 2) / 2); X.setParam("lat", clamp(Math.round(q[1] * 2) / 2, -80, 80)); setCur(true);
    X.step(0); } });
  const mC = Gb.marker(0, 0, "#facc15", S.gr * 0.045), mA = Gb.marker(0, 0, "#2563eb", S.gr * 0.035), mB = Gb.marker(0, 0, "#dc2626", S.gr * 0.035), arc = Gb.arc([0, 0], [1, 1], "#facc15", 0.06);
  const lbl = X.label("", [0, 0, 0], { cls: "hot" });
  const elev = (lon, lat) => D.sample(W0.g, lon, lat);
  function targets() { const R = rx(st.seed * 3 + 1), idx = POOL.map((_, q) => q); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    st.tgt = idx.slice(0, 5).map((q) => { const t = POOL[q], la0 = Math.floor(t.at[1] - 2 - R() * 6), lo0 = Math.floor(t.at[0] - 2 - R() * 6); return [q, lo0, la0]; }); }
  function setCur(face) {
    cur = [+P.lon, +P.lat]; mC.position.copy(Gb.ll(cur[1], cur[0], 1.03)); if (face) gface(Gb, cur[0], cur[1]);
    const w = mC.getWorldPosition(new TH.Vector3()); lbl.pos = [w.x, w.y + 0.25, w.z]; const z = elev(cur[0], cur[1]); lbl.set(`${nfK(z)} м`); draw();
  }
  function setAB() {
    mA.visible = !!st.A; mB.visible = !!st.B; if (st.A) mA.position.copy(Gb.ll(st.A[1], st.A[0], 1.02)); if (st.B) mB.position.copy(Gb.ll(st.B[1], st.B[0], 1.02));
    arc.mesh.visible = !!(st.A && st.B); prof = null;
    if (st.A && st.B) { arc.set(st.A, st.B, 0.05); const pts = GK.gcPath(st.A, st.B, 120), d = hav(st.A, st.B), pr = pts.map((p, q) => [+(d * q / 120).toFixed(1), Math.round(elev(p[0], p[1]))]);
      const ex = W0.g.w / 360, mapKm = Math.hypot(GK.wrap180(st.B[0] - st.A[0]), st.B[1] - st.A[1]) * KMD; prof = { d, mapKm, pr, min: Math.min(...pr.map((q) => q[1])), max: Math.max(...pr.map((q) => q[1])), ex };
      X.plotSet(0, pr); X.plotSet(1, [[0, 0], [+d.toFixed(1), 0]]); } else { X.plotSet(0, []); X.plotSet(1, []); }
  }
  function draw() {
    const c = BD.ctx, Wc = BD.cw, Hc = BD.ch, rg = REG[P.region]; bhead(BD, "Физик газрын зураг — " + rg[0]);
    const Mp = map2d(c, { x: 10, y: 46, w: 760, h: 574, bbox: rg[1], pad: 2 }); Mp.bg("#9ecae1"); Mp.raster(W0.g, physFn(W0, !!P.shade), 1, { smooth: true });
    for (const k of W.cont) for (const p of k.polys) Mp.poly(p, null, "rgba(30,41,59,.55)", 0.8);
    if (P.water) { for (const r of W.rivers) Mp.line(r.line, "#1d4ed8", 1.4); for (const l of W.lakes) Mp.poly(l.poly, "#4292c6", "#1e3a8a", 0.8); }
    Mp.grat(rg[0] === "Дэлхий" ? 30 : 10, { labels: true, color: "rgba(30,41,59,.28)", size: 10 }); Mp.scale(); Mp.north();
    if (st.A && st.B) { Mp.line(GK.gcPath(st.A, st.B, 64), "#facc15", 3); Mp.line([st.A, st.B], "#0f172a", 1.5, [6, 4]); }
    if (st.A) { Mp.pt(st.A, 6, "#2563eb"); Mp.text(st.A, "A", { size: 14, dx: 10, dy: -10 }); } if (st.B) { Mp.pt(st.B, 6, "#dc2626"); Mp.text(st.B, "B", { size: 14, dx: 10, dy: -10 }); }
    for (const q of st.found) { const t = POOL[st.tgt[q]?.[0]]; if (t) { Mp.pt(t.at, 5, "#16a34a"); Mp.text(t.at, t.n, { size: 11, dy: -12, max: 160 }); } }
    const a = Mp.xy(cur[0], cur[1]); if (a) { c.strokeStyle = "#111827"; c.lineWidth = 2; c.beginPath(); c.moveTo(a[0] - 12, a[1]); c.lineTo(a[0] + 12, a[1]); c.moveTo(a[0], a[1] - 12); c.lineTo(a[0], a[1] + 12);
      c.stroke();
      c.strokeStyle = "#facc15"; c.beginPath(); c.arc(a[0], a[1], 7, 0, 6.29); c.stroke(); }
    // баруун самбар: шатлал, даалгавар
    const x0 = 786; tx(c, "Өндөр / гүн, м", x0, 62, { s: 14, w: 800 });
    for (let q = HC.length - 1, y = 76; q >= 0; q--, y += 19) { c.fillStyle = HC[q]; c.fillRect(x0, y, 26, 17); c.strokeStyle = "#64748b"; c.strokeRect(x0 + 0.5, y + 0.5, 25, 16);
      tx(c, HN[q], x0 + 32, y + 9, { s: 12, w: 600, max: 200 }); if (q === hcls(elev(cur[0], cur[1]))) { c.strokeStyle = "#dc2626"; c.lineWidth = 2.5; c.strokeRect(x0 - 2, y - 1, 30, 19); c.lineWidth = 1; } }
    let y = 340; tx(c, "Олох объект (≈ 10° × 10° муж)", x0, y, { s: 13, w: 800, max: 230 }); y += 20;
    st.tgt.forEach(([q, lo0, la0], n) => { const t = POOL[q], f = st.found.includes(n); tx(c, `${f ? "✓" : n + 1 + "."} ${t.k}${f ? ": " + t.n : ""}`, x0, y, { s: 12, w: 700, c: f ? "#15803d" : "#0f172a", max: 230 });
      tx(c, `${la0}…${la0 + 10}° өрг., ${lo0}…${lo0 + 10}° урт.`.replace(/-/g, "−"), x0 + 14, y + 16, { s: 11, w: 600, c: "#475569", max: 220 }); y += 38; });
    bnote(BD, "Рельеф: 1° нүдтэй бүдүүвч DEM (ойролцоо) · " + NOTE);
  }
  function score() {
    const ms = st.marks, good = ms.filter((m) => m[3] === m[4]).length, nF = st.found.length;
    const c1 = nF >= 3, c2 = good >= 3, c3 = !!prof && prof.d > 1000, c4 = !!prof && prof.min < 0 && prof.max > 0, c5 = st.regs.length >= 2;
    const s = Math.min(35, nF * 7 + (c1 ? 14 : 0)) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${Math.min(100, s)}/100</b><br>${ok(c1)} ${nF}/5 объект олсон (≥ 3, 35)<br>${ok(c2)} Өнгөний шатлалаас өндрийг зөв уншсан: ${good}/${ms.length} (≥ 3, 20)` +
      `<br>${ok(c3)} A–B зайг хэмжсэн${prof ? `: их тойрог ${nfK(prof.d)} км, тэгш өнцөгт зураг дээр ${nfK(prof.mapKm)} км (${nf((prof.mapKm / prof.d - 1) * 100, 0)} %)` : ""} (> 1 000 км, 15)` +
      `<br>${ok(c4)} Профиль хуурай газар ба далайг дайрсан${prof ? ` (${nfK(prof.min)} … ${nfK(prof.max)} м)` : ""} (15)<br>${ok(c5)} ${st.regs.length} мужийн зургийг уншсан (≥ 2, 15)` +
      `<br>Лавлах: Эверест 8 849 м, Мариан суваг (Челленджерийн гүн) ≈ −10 935 м; тэгш өнцөгт проекцод өндөр өргөрөгт зай сунана (k = 1/cos φ).`);
    X.step(5);
  }
  const regAdd = () => { if (!st.regs.includes(P.region)) { st.regs.push(P.region); if (st.regs.length > 7) st.regs.shift(); } };
  return {
    title: "Дэлхийн физик газрын зураг: өндөр, координат, зай уншиж объект олох",
    goal: "Физик зургийн <b>өндөршлийн будаг</b> (гипсометр), далайн гүний шатлал, сүүдэржүүлэлт, гол нуураас <b>өндөр, координат</b> уншиж даалгаврын объектыг (оргил, гүн, нуур, цөл, " +
      "голын амсар) олох; хоёр цэгийн <b>их тойргийн зай</b>-г зураг дээрх шулуун зайтай харьцуулж, <b>профиль</b> байгуулах.",
    kit: ["Бөмбөрцөг (дарж цэг сонгоно)", "Дэлхийн DEM 360 × 180 (1°, ойролцоо)", "Гипсометр/батиметрийн 13 шатлал", "7 мужийн физик зураг", "Их тойргийн профиль"],
    theory: "<b>Гипсометрийн будаг:</b> өндрийн муж бүр өнгөтэй — нам тал ногоон, өндөрлөг шар-бор, өндөр уул бор-цагаан; далай гүн тусам бараан цэнхэр. Өндрийг өнгөөр <i>муж</i>-аар уншина.<br>" +
      "<b>Координат:</b> өргөрөг φ (−90…90°, х.ө./ө.ө.), уртраг λ (−180…180°, з.у./б.у.). <b>Их тойргийн зай:</b> d = 2R·asin√(sin²(Δφ/2) + cos φ₁ cos φ₂ sin²(Δλ/2)), R = 6 371 км.<br>" +
      "Тэгш өнцөгт (equirectangular) зураг дээр шулуун зай = √(Δλ² + Δφ²)·111.2 км — өндөр өргөрөгт хэт их, хамгийн богино зам (их тойрог) муруй харагдана.",
    safety: "Компьютерийн ажил. DEM нь 1° нүдтэй бүдүүвч: оргилын өндөр бага гарч болно — лавлах утгыг атласаас шалга.",
    steps: ["Бөмбөрцөг дээр дарж (эсвэл уртраг, өргөрөгөөр) цэг сонгоно.", "Цэгийн өнгөөр өндрийн шатлалыг сонгоод «Тэмдэглэх» — объект олдвол ✓.", "Даалгаврын 5 объектоос 3-аас олныг олно.",
      "«A цэг», «B цэг»-ээр зай хэмжиж, профилийг уншина.", "Өөр мужийн зургийг нээнэ.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "region", n: "Муж", opts: Object.keys(REG).map((k) => [k, REG[k][0]]), v: "world" },
      { k: "lon", n: "Уртраг λ", u: "°", min: -180, max: 180, step: 0.5, v: 87 },
      { k: "lat", n: "Өргөрөг φ", u: "°", min: -80, max: 80, step: 0.5, v: 28 },
      { k: "guess", n: "Уншсан өндрийн шатлал", opts: HN.map((t, q) => [q, t + " м"]).reverse(), v: 5 },
      { k: "shade", n: "Сүүдэржүүлэлт", bool: true, v: true },
      { k: "water", n: "Гол, нуур", bool: true, v: true },
    ],
    actions: [{ k: "mark", n: "Тэмдэглэх", icon: "flag", pri: true }, { k: "seta", n: "A цэг", icon: "pin" }, { k: "setb", n: "B цэг", icon: "pin" }, { k: "next", n: "Шинэ даалгавар", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай A → B, км", y: "Өндөр / гүн, м", type: "line", series: [{ n: "Их тойргийн профиль", c: "#92400e" }, { n: "Далайн түвшин", c: "#2563eb" }] },
    cols: ["Цэг", "Уншсан шатлал", "DEM, м", "Шатлал зөв", "Объект"],
    view: S.view,
    reset() { st.seed = seed0(); st.found = []; st.marks = []; st.A = st.B = null; st.regs = [P.region]; targets(); X.clearRows(); X.result(null); setAB(); setCur(true); },
    onParam(k) { if (k === "lon" || k === "lat") { setCur(true); X.step(0); } else { if (k === "region") { regAdd(); X.step(4); } draw(); } },
    onAction(k) {
      if (k === "mark") { const z = elev(cur[0], cur[1]), tc = hcls(z), gq = +P.guess; let hit = -1;
        st.tgt.forEach(([q], n) => { if (hit < 0 && !st.found.includes(n) && hav(cur, POOL[q].at) <= POOL[q].tol) hit = n; });
        if (hit >= 0) st.found.push(hit); st.marks.push([+cur[0].toFixed(1), +cur[1].toFixed(1), Math.round(z), gq, tc]); if (st.marks.length > 40) st.marks.shift();
        X.row([llS(cur[0], cur[1]), HN[gq], nfK(z), gq === tc ? "✓" : "✗ (" + HN[tc] + ")", hit >= 0 ? POOL[st.tgt[hit][0]].n : "—"]);
        X.note(hit >= 0 ? `Олдлоо: ${POOL[st.tgt[hit][0]].n}` : gq === tc ? "Шатлал зөв — даалгаврын объект энд биш" : `Шатлал буруу: DEM ${nfK(z)} м`, hit < 0 && gq !== tc); X.step(1);
          if (st.found.length >= 3) X.step(2); draw(); }
      else if (k === "seta" || k === "setb") { st[k === "seta" ? "A" : "B"] = [+cur[0].toFixed(2), +cur[1].toFixed(2)]; setAB(); draw(); if (st.A && st.B) X.step(3); }
      else if (k === "next") { st.seed = seed0(); st.found = []; targets(); draw(); X.note("Шинэ 5 объект"); }
      else if (k === "chk") score();
    },
    read: () => { const z = elev(cur[0], cur[1]); return [["Цэг", llS(cur[0], cur[1])], ["Өндөр / гүн (DEM)", nfK(z), "м"], ["Өнгөний шатлал", HN[hcls(z)], "м"],
      ["A–B их тойрог", prof ? nfK(prof.d) : "—", "км"], ["Тэгш өнцөгт зураг дээр", prof ? nfK(prof.mapKm) : "—", "км"], ["Олсон объект", `${st.found.length}/5`]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, found: st.found, marks: st.marks, A: st.A, B: st.B, regs: st.regs }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; targets();
      st.found = (Array.isArray(s.found) ? [...new Set(s.found)] : []).filter((q) => Number.isInteger(q) && q >= 0 && q < 5);
      st.marks = (Array.isArray(s.marks) ? s.marks.slice(-40) : []).filter((m) => Array.isArray(m) && m.length >= 5).map((m) => [num(m[0], -180, 180, 0), num(m[1], -90, 90, 0), num(m[2], -12000, 9000, 0),
        intIn(m[3], 0, 12, 0), intIn(m[4], 0, 12, 0)]);
      const pt = (p) => (Array.isArray(p) && p.length >= 2 ? [num(p[0], -180, 180, 0), num(p[1], -90, 90, 0)] : null); st.A = pt(s.A); st.B = pt(s.B);
      st.regs = (Array.isArray(s.regs) ? s.regs : []).filter((r) => r in REG).slice(0, 7); setAB(); setCur(true);
    },
    dispose() {},
  };
};

/* ======================= pol — улс төр, засаг захиргааны зураг ======================= */
// зохиомол эх газар: төвд өндөр, захад далай; 50 %-ийн хуваарь = далайн түвшин; хуурай газар 0…3 200 м, далай 0…−2 500 м (8 км нүд)
function fland(seed, n = 97) {
  const N = noise(seed), g = grid(n, n, 0, 8000);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const u = i / (n - 1) * 2 - 1, v = j / (n - 1) * 2 - 1, r = Math.hypot(u * 0.92, v * 1.08);
    g.a[k] = 0.8 - r * r * 1.1 + 0.45 * N.fbm(u * 1.7 + 3.1, v * 1.7 + 7.3, { oct: 5 }) + 0.5 * N.ridged(u * 2.3 + 11, v * 2.3 + 5, { oct: 4 }) * Math.max(0, 1 - r); }
  const srt = Float32Array.from(g.a).sort(), z0 = srt[Math.floor(srt.length * 0.52)], mx = (srt[srt.length - 1] - z0) || 1, mn = (z0 - srt[0]) || 1;
  for (let k = 0; k < g.a.length; k++) { const d = g.a[k] - z0; g.a[k] = d > 0 ? d / mx * 3200 : d / mn * 2500; }
  return g;
}
M.pol = (X, K, B, G, D) => {
  if (!D) throw new Error("gcra: SGGeoData алга");
  const MN = D.MN, mb = mnBase(D), P = X.p, S = stage(X, K, G, "Улс төрийн газрын зураг"), BD = S.B, NA = MN.aimag.length, FN = 97, CK = 8000;
  const PAL = ["#f4a582", "#92c5de", "#b8e186", "#fddc84", "#c2a5cf"], PRGB = PAL.map(h2r), PN = ["Улбар", "Цэнхэр", "Ногоон", "Шар", "Нил ягаан"], CN = "АБВГДЕЖЗ";
  const RN = { nat: "Байгалийн (нуруу, гол)", geom: "Геометр (меридиан, параллель)", eq: "Тэнцүү зай (Вороной)" };
  const st = { seed: seed0(), colF: new Array(8).fill(-1), colM: new Array(NA).fill(-1), man: 0, log: [] };
  let g = null, riv = null, rdg = null, caps = [], lab = null, adjF = [], info = null, TF = null, TM = null, bF = null, bX = null, mk = [];
  const UP = 300, HID = (T, on) => { T.g.position.y = on ? S.at[1] : UP; T.g.visible = on; };
  const fict = () => P.area !== "mn";
  // эх газар, гол, нуруу, нийслэлүүд (seed)
  function land() {
    g = fland(st.seed, FN); const f = fill(g), dir = d8(f), A = acc(f, dir), tp = tpi(g, 3), ts = gstats(tp); riv = new Uint8Array(FN * FN); rdg = new Uint8Array(FN * FN);
    for (let k = 0; k < FN * FN; k++) { if (g.a[k] <= 0) continue; if (A.a[k] > 70) riv[k] = 1; if (tp.a[k] > ts.sd * 0.9 && g.a[k] > 500) rdg[k] = 1; }
    const R = rx(st.seed * 5 + 3); caps = [];
    for (let t = 0; t < 6000 && caps.length < 8; t++) { const i = 6 + Math.floor(R() * (FN - 12)), j = 6 + Math.floor(R() * (FN - 12)), z = g.a[j * FN + i];
      if (z > 60 && z < 1600 && !riv[j * FN + i] && caps.every(([a, b]) => Math.hypot(a - i, b - j) > 15 - t / 800)) caps.push([i, j]); }
    while (caps.length < 8) caps.push(caps[caps.length - 1] || [48, 48]);
  }
  // хил тогтоох: зарчмаар нүд бүрийг нийслэлд оноох → lab (Int8, −1 = далай/эзэнгүй)
  function partition() {
    const n = Math.round(+P.ncty), C = caps.slice(0, n), N2 = FN * FN; lab = new Int8Array(N2).fill(-1);
    if (P.rule === "nat") { const cg = grid(FN, FN, 0, CK); for (let k = 0; k < N2; k++) cg.a[k] = g.a[k] <= 0 ? NaN : 1 + (rdg[k] ? 30 : 0) + (riv[k] ? 30 : 0);
      const ds = C.map((c) => costDist(cg, [c])); for (let k = 0; k < N2; k++) { if (g.a[k] <= 0) continue; let b = -1, bv = Infinity; ds.forEach((d, q) => { const v = d.a[k]; if (v === v && v < bv) { bv = v; b = q;
        } }); lab[k] = b; } }
    else if (P.rule === "eq") { for (let j = 0, k = 0; j < FN; j++) for (let i = 0; i < FN; i++, k++) { if (g.a[k] <= 0) continue; let b = 0, bv = Infinity; C.forEach(([a, c],
      q) => { const d = (a - i) ** 2 + (c - j) ** 2; if (d < bv) { bv = d; b = q; } }); lab[k] = b; } }
    else { const box = new Array(n); const split = (ids, x0, y0, x1, y1, ax) => { if (ids.length === 1) { box[ids[0]] = [x0, y0, x1, y1]; return; }
        const s = ids.slice().sort((p, q) => C[p][ax] - C[q][ax]), m = s.length >> 1, cut = Math.round((C[s[m - 1]][ax] + C[s[m]][ax]) / 2);
        if (ax === 0) { split(s.slice(0, m), x0, y0, cut, y1, 1); split(s.slice(m), cut, y0, x1, y1, 1); } else { split(s.slice(0, m), x0, y0, x1, cut, 0); split(s.slice(m), x0, cut, x1, y1, 0); } };
      split(C.map((_, q) => q), 0, 0, FN, FN, 0);
      for (let j = 0, k = 0; j < FN; j++) for (let i = 0; i < FN; i++, k++) if (g.a[k] > 0) lab[k] = box.findIndex((b) => i >= b[0] && i < b[2] && j >= b[1] && j < b[3]); }
    const adj = C.map(() => new Set()), segs = [], cnt = new Array(n).fill(0); let nat = 0, ne = 0;
    for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) { const k = j * FN + i, a = lab[k]; if (a >= 0) cnt[a]++;
      for (const [di, dj] of [[1, 0], [0, 1]]) { const ii = i + di, jj = j + dj; if (ii >= FN || jj >= FN) continue; const k2 = jj * FN + ii, b = lab[k2]; if (a < 0 || b < 0 || a === b) continue;
        adj[a].add(b); adj[b].add(a); ne++; if (rdg[k] || rdg[k2] || riv[k] || riv[k2]) nat++;
        segs.push({ a, b, l: di ? [[i + 0.5, j - 0.5], [i + 0.5, j + 0.5]] : [[i - 0.5, j + 0.5], [i + 0.5, j + 0.5]] }); } }
    adjF = adj.map((q) => [...q].sort((p, r) => p - r)); info = { n, segs, len: ne * CK / 1000, nat: ne ? nat / ne * 100 : 0, area: cnt.map((c) => c * (CK / 1000) ** 2) };
  }
  const cols = () => (fict() ? st.colF.slice(0, info.n) : st.colM), adj = () => (fict() ? adjF : mb.adj);
  function stats() { const c = cols(), a = adj(), conf = conflicts(a, c), un = c.filter((v) => v < 0).length, used = new Set(c.filter((v) => v >= 0)).size; return { conf, un, used }; }
  const tcol = (z, i, j) => { const k = j * FN + i, q = lab ? lab[k] : -1; if (z <= 0) return [70, 120, 180]; if (riv[k]) return [60, 110, 200];
    const base = mixRGB([140, 175, 110], [175, 140, 100], clamp(z / 2500, 0, 1)); if (q < 0) return base; const cc = st.colF[q]; return cc >= 0 ? mixRGB(base, PRGB[cc], 0.72) : mixRGB(base, [230, 230, 230], 0.5); };
  // 3D
  function build3d() {
    TF?.dispose(); TF = G.terrain(g, { size: S.size, hx: 22, at: S.at, color: tcol, sea: 0, lift: 0.08, tag: "Зохиомол эх газар — дарж улсыг сонгоно",
      pick: (i, j) => { const q = lab[j * FN + i]; if (q >= 0) { X.setParam("unit", q + 1); X.setParam("col", st.colF[q]); draw(); } else X.note("Далай эсвэл эзэнгүй газар", true); } });
    bF = null; bX = null; mk = caps.map(([i, j], q) => { const m = TF.mark(i, j, "#b91c1c", 1.1); m.visible = q < +P.ncty; return m; });
  }
  const ocv = document.createElement("canvas"); ocv.width = G.low ? 1024 : 1536; ocv.height = Math.round(ocv.width * (mb.v.h - 1) / (mb.v.w - 1));
  const oc = ocv.getContext("2d"), dl = (mb.g.bbox[2] - mb.g.bbox[0]) / mb.g.w, dtt = (mb.g.bbox[3] - mb.g.bbox[1]) / mb.g.h;
  const OM = map2d(oc, { x: 0, y: 0, w: ocv.width, h: ocv.height, bbox: [mb.g.bbox[0] + dl / 2, mb.g.bbox[1] + dtt / 2, mb.g.bbox[2] - dl / 2, mb.g.bbox[3] - dtt / 2], pad: 0 });
  TM = G.terrain(mb.v, { size: S.size, hx: 45, at: S.at, color: () => [220, 220, 220], lift: 0.05, tag: "Монгол орны аймгууд — дарж аймгийг сонгоно",
    pick: (i, j) => { const q = D.gridLL(mb.g, i, j), a = MN.aimagAt(q[0], q[1]); if (a) { const u = MN.aimag.indexOf(a); X.setParam("unit", u + 1); X.setParam("col", st.colM[u]); draw(); } } });
  function overlayMN() { oc.fillStyle = "#cfcabd"; oc.fillRect(0, 0, ocv.width, ocv.height); const s = stats(), bad = new Set();
    mb.adj.forEach((a, u) => a.forEach((v) => { if (st.colM[u] >= 0 && st.colM[u] === st.colM[v]) { bad.add(u); bad.add(v); } }));
    MN.aimag.forEach((a, q) => { for (const p of a.polys) OM.poly(p, st.colM[q] >= 0 ? PAL[st.colM[q]] : "#e7e5e4", "#334155", 1.4); });
    MN.aimag.forEach((a, q) => { if (bad.has(q)) for (const p of a.polys) OM.poly(p, null, "#dc2626", 4); }); OM.poly(MN.outline, null, "#7f1d1d", 4); TM.overlay(ocv); return s; }
  function scene3d() {
    const f = fict(); HID(TF, f); HID(TM, !f);
    if (f) { TF.recolor(tcol); const ok0 = info.segs.filter((q) => !(st.colF[q.a] >= 0 && st.colF[q.a] === st.colF[q.b])).map((q) => q.l),
      bad = info.segs.filter((q) => st.colF[q.a] >= 0 && st.colF[q.a] === st.colF[q.b]).map((q) => q.l);
      if (bF) bF.set(ok0); else bF = TF.segs(ok0, "#7f1d1d", { lift: 0.03 }); if (bX) bX.set(bad); else bX = TF.segs(bad, "#ff1a1a", { lift: 0.05 });
      mk.forEach((m, q) => (m.visible = q < info.n)); }
    else overlayMN();
  }
  function draw() {
    const c = BD.ctx, W = BD.cw, s = stats(), u = clamp(Math.round(+P.unit) - 1, 0, fict() ? info.n - 1 : NA - 1); bhead(BD, fict() ? "Зохиомол эх газар — " + RN[P.rule] : "Монгол Улсын засаг захиргааны хуваарь");
    let L0 = null;
    if (fict()) { const x0 = 12, y0 = 48, sz = 568, k = sz / FN, rc = rasterize(g, (z, i, j) => tcol(z, i, j), { slot: "gcra-pol" }); c.imageSmoothingEnabled = false; c.drawImage(rc, x0, y0, sz, sz);
      c.imageSmoothingEnabled = true;
      c.lineCap = "round"; for (const q of info.segs) { const bad = st.colF[q.a] >= 0 && st.colF[q.a] === st.colF[q.b]; c.strokeStyle = bad ? "#dc2626" : "#7f1d1d"; c.lineWidth = bad ? 4 : 2;
        c.beginPath(); c.moveTo(x0 + (q.l[0][0] + 0.5) * k, y0 + (q.l[0][1] + 0.5) * k); c.lineTo(x0 + (q.l[1][0] + 0.5) * k, y0 + (q.l[1][1] + 0.5) * k); c.stroke(); }
      const it = caps.slice(0, info.n).map(([i, j], q) => ({ x: x0 + (i + 0.5) * k, y: y0 + (j + 0.5) * k, r: 7, t: `${CN[q]} улс` }));
      it.forEach((q) => { c.fillStyle = "#b91c1c"; c.beginPath(); for (let a = 0; a < 10; a++) { const r = a % 2 ? 3.2 : 8, an = -Math.PI / 2 + a * Math.PI / 5; c.lineTo(q.x + Math.cos(an) * r, q.y + Math.sin(an) * r);
        } c.fill(); });
      L0 = labels(c, it, P.lab === "auto", 15); drawLabels(c, it, L0, 15);
      const cp = caps[u]; c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.arc(x0 + (cp[0] + 0.5) * k, y0 + (cp[1] + 0.5) * k, 13, 0, 6.29); c.stroke();
      let y = 64; const xr = 600; tx(c, "Улс", xr, y, { s: 13, w: 800 }); tx(c, "Талбай, мян. км²", xr + 150, y, { s: 13, w: 800 }); tx(c, "Хөрш", xr + 320, y, { s: 13, w: 800 }); y += 24;
      for (let q = 0; q < info.n; q++) { const cc = st.colF[q]; c.fillStyle = cc >= 0 ? PAL[cc] : "#e5e7eb"; c.fillRect(xr, y - 9, 22, 18); c.strokeStyle = q === u ? "#0f172a" : "#94a3b8";
        c.lineWidth = q === u ? 2.5 : 1; c.strokeRect(xr, y - 9, 22, 18);
        tx(c, `${CN[q]} улс`, xr + 30, y, { s: 13, w: q === u ? 800 : 600 }); tx(c, nf(info.area[q] / 1000, 1), xr + 150, y, { s: 13, w: 600 }); tx(c, String(adjF[q].length), xr + 320, y, { s: 13, w: 600 }); y += 26; }
      y += 10; for (const [t, v] of [["Хилийн нийт урт", nfK(info.len) + " км"], ["Байгалийн хилийн хувь", nf(info.nat, 0) + " %"]]) { tx(c, t, xr, y, { s: 13, w: 600, c: "#334155" }); tx(c, v, W - 16, y, { s: 14,
        w: 800, a: "right" }); y += 24; } }
    else { const Mp = map2d(c, { x: 12, y: 46, w: W - 24, h: 470, bbox: MNB, pad: 2 }); Mp.bg("#e7e5df");
      const bad = new Set(); mb.adj.forEach((a, q) => a.forEach((v) => { if (st.colM[q] >= 0 && st.colM[q] === st.colM[v]) { bad.add(q); bad.add(v); } }));
      MN.aimag.forEach((a, q) => { for (const p of a.polys) Mp.poly(p, st.colM[q] >= 0 ? PAL[st.colM[q]] : "#f1f5f9", "#475569", 1.2); });
      MN.aimag.forEach((a, q) => { if (bad.has(q) || q === u) for (const p of a.polys) Mp.poly(p, null, bad.has(q) ? "#dc2626" : "#0f172a", 3.5); }); Mp.poly(MN.outline, null, "#7f1d1d", 3);
      const it = MN.aimag.map((a, q) => { const p = Mp.xy(a.at[0], a.at[1]); return { x: p[0], y: p[1], r: q === 21 ? 7 : 4, t: q === 21 ? "Улаанбаатар" : a.center }; });
      it.forEach((q, n) => { if (n === 21) { c.fillStyle = "#b91c1c"; c.beginPath(); for (let a = 0; a < 10; a++) { const r = a % 2 ? 3 : 7.5, an = -Math.PI / 2 + a * Math.PI / 5; c.lineTo(q.x + Math.cos(an) * r,
        q.y + Math.sin(an) * r); } c.fill(); }
        else { c.fillStyle = "#ffffff"; c.strokeStyle = "#0f172a"; c.lineWidth = 1.6; c.beginPath(); c.arc(q.x, q.y, 4, 0, 6.29); c.fill(); c.stroke(); } });
      L0 = labels(c, it, P.lab === "auto", 12); drawLabels(c, it, L0, 12);
      tx(c, `Сонгосон: ${MN.aimag[u].name} аймаг (төв ${MN.aimag[u].center}), хөрш ${mb.adj[u].length}`, 16, 540, { s: 15, w: 700, max: W - 32 }); }
    const yb = fict() ? 520 : 570; tx(c, `Зөрчил (хөрш ижил өнгө): ${s.conf} · Будаагүй: ${s.un} · Өнгө: ${s.used}`, fict() ? 600 : 16, yb, { s: 14, w: 800, c: s.conf ? "#b91c1c" : "#0f172a",
      max: fict() ? 410 : W - 32 });
    tx(c, `Шошго: давхцал ${L0.over}, тэмдэгтэй давхцал ${L0.sym}`, fict() ? 600 : 16, yb + 24, { s: 13, w: 600, c: "#334155", max: fict() ? 410 : W - 32 });
    info.lab = L0; info.s = s; bnote(BD, fict() ? "Зохиомол эх газар (seed) — сургалтын бүдүүвч" : NOTE);
  }
  function all(re) { if (re) { land(); build3d(); } partition(); scene3d(); draw(); }
  function score() {
    const Lg = st.log, f1 = Lg.find((r) => r[0] === "fict" && r[3] === 0 && r[4] === 0 && r[5] <= 4), m1 = Lg.find((r) => r[0] === "mn" && r[3] === 0 && r[4] === 0 && r[5] <= 4);
    const rules = new Map(); Lg.filter((r) => r[0] === "fict").forEach((r) => rules.set(r[1], r[7])); const la = Lg.find((r) => r[8] === "auto" && r[9] === 0 && r[10] === 0);
    const c1 = !!f1, c2 = !!m1, c3 = rules.size >= 2, c4 = !!la, c5 = st.man >= 5, s = (c1 ? 25 : 0) + (c2 ? 25 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${s}/100</b><br>${ok(c1)} Зохиомол эх газрыг ≤ 4 өнгөөр зөрчилгүй будсан (25)<br>${ok(c2)} Монголын ${NA} нэгжийг ≤ 4 өнгөөр зөрчилгүй будсан (25)` +
      `<br>${ok(c3)} Хил тогтоох ${rules.size} зарчмыг харьцуулсан (≥ 2, 20)${rules.size ? ": " + [...rules].map(([k, v]) => `${RN[k]} — байгалийн хил ${nf(v, 0)} %`).join("; ") : ""}` +
      `<br>${ok(c4)} Шошгыг давхцалгүй (тэмдэгтэй ч) байрлуулсан (15)<br>${ok(c5)} Өнгийг гараар ${st.man} удаа оноосон (≥ 5, 15)` +
      `<br>Лавлах: дөрвөн өнгөний теорем (Аппель–Хакен, 1976) — хавтгай дээрх ямар ч зургийг хөрш нь ялгаатай 4 өнгөөр будаж болно.`);
    X.step(5);
  }
  return {
    title: "Улс төрийн газрын зураг: хил тогтоох зарчим, дөрвөн өнгө, тэмдэглэгээ",
    goal: "Зохиомол эх газарт <b>хил тогтоох зарчим</b>-уудыг (байгалийн — нуруу, гол; геометр — меридиан, параллель; тэнцүү зай) харьцуулах; улс, аймгийг <b>хөрш нь ялгаатай ≤ 4 өнгө</b>-өөр " +
      "будах; нийслэл, төвийн тэмдэг, шошгыг давхцалгүй байрлуулах (Монголын аймгууд).",
    kit: ["Зохиомол эх газар (seed, 8 км нүд)", "Монголын 22 засаг захиргааны нэгж (бүдүүвч)", "5 өнгөний палитр", "Шошго байрлуулах (8 байрлал)", "DSatur будах алгоритм"],
    theory: "<b>Хил:</b> байгалийн (усны хагалбар, нурууны оройн шугам, голын гольдрол — тодорхой, хамгаалахад хялбар), геометр (меридиан, параллель — хүн ам сийрэг нутагт, колоничлолын үед), " +
      "тэнцүү зайн (хоёр төвийн дундуур). <b>Дөрвөн өнгө:</b> хөрш (нийтлэг хилтэй) нэгж ялгаатай өнгөтэй, нэг цэгээр шүргэлцэх нь хөрш биш; 4 өнгө хангалттай.<br>" +
      "<b>DSatur:</b> хамгийн олон өөр өнгийн хөрштэй нэгжийг эхэлж, боломжит хамгийн бага дугаартай өнгөөр будна. <b>Шошго:</b> тэмдгийн баруун дээд байрлал тэргүүн, давхцвал бусад 7 байрлал; " +
      "нийслэлийг од, бусад төвийг тойргоор.",
    safety: "Компьютерийн ажил. Монголын хил бүдүүвч (сургалтын утга); зохиомол эх газрын хил бодит улсыг төлөөлөхгүй.",
    steps: ["Хил тогтоох зарчмыг сонгож, хилийн урт, байгалийн хилийн хувийг харна.", "Нэгжийг (дарж эсвэл дугаараар) сонгоод өнгийг гараар онооно.", "Зөрчил 0, ≤ 4 өнгөтэй болгоод «Бүртгэх».",
      "«Монгол» хэсэгт аймгуудыг будаж, шошгыг «Автомат» байрлуулна.", "Өөр зарчмаар давтаж харьцуулна.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "area", n: "Зураг", opts: [["fict", "Зохиомол эх газар"], ["mn", "Монгол — аймгууд"]], v: "fict" },
      { k: "rule", n: "Хил тогтоох зарчим", opts: Object.keys(RN).map((k) => [k, RN[k]]), v: "nat" },
      { k: "ncty", n: "Улсын тоо", min: 5, max: 8, step: 1, v: 6 },
      { k: "unit", n: "Сонгосон нэгж №", min: 1, max: NA, step: 1, v: 1 },
      { k: "col", n: "Өнгө", opts: [[-1, "Өнгөгүй"]].concat(PN.map((t, q) => [q, t])), v: -1 },
      { k: "lab", n: "Шошго", opts: [["center", "Тэмдгийн төвд"], ["auto", "Автомат (давхцалгүй)"]], v: "center" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "auto", n: "Автомат будах (DSatur)", icon: "wand" }, { k: "clr", n: "Өнгө арилгах", icon: "x" },
      { k: "new", n: "Шинэ эх газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: null,
    cols: ["Зураг", "Зарчим", "Нэгж", "Зөрчил", "Будаагүй", "Өнгө", "Хилийн урт, км", "Байгалийн, %", "Шошгын давхцал"],
    view: S.view,
    reset() { st.seed = seed0(); st.colF.fill(-1); st.colM.fill(-1); st.man = 0; st.log = []; X.clearRows(); X.result(null); all(true); },
    onParam(k) {
      if (k === "rule" || k === "ncty") { partition(); scene3d(); draw(); X.step(0); }
      else if (k === "area") { scene3d(); draw(); if (!fict()) X.step(3); }
      else if (k === "unit") { const u = Math.round(+P.unit) - 1; X.setParam("col", fict() ? st.colF[clamp(u, 0, 7)] : st.colM[clamp(u, 0, NA - 1)]); draw(); }
      else if (k === "col") { const u = Math.round(+P.unit) - 1, cc = Math.round(+P.col); if (fict() && u >= info.n) { X.note(`Улсын тоо ${info.n} — 1…${info.n} нэгж сонгоно уу`, true); return; }
        (fict() ? st.colF : st.colM)[u] = clamp(cc, -1, 4); if (cc >= 0) st.man++; scene3d(); draw(); X.step(1); }
      else if (k === "lab") { draw(); X.step(3); }
    },
    onAction(k) {
      if (k === "rec") { const s = info.s, f = fict(); X.row([f ? "Зохиомол" : "Монгол", f ? RN[P.rule] : "—", f ? info.n : NA, s.conf, s.un, s.used, f ? nfK(info.len) : "—", f ? nf(info.nat, 0) : "—",
        `${info.lab.over} / ${info.lab.sym}`]);
        st.log.push([f ? "fict" : "mn", f ? P.rule : "-", f ? info.n : NA, s.conf, s.un, s.used, f ? Math.round(info.len) : 0, f ? +info.nat.toFixed(1) : 0, P.lab, info.lab.over, info.lab.sym]);
        if (st.log.length > 40) st.log.shift(); if (!s.conf && !s.un && s.used <= 4) X.step(2); if (new Set(st.log.filter((r) => r[0] === "fict").map((r) => r[1])).size > 1) X.step(4);
        X.note(s.conf ? `Бүртгэв — ${s.conf} зөрчил байна` : `Бүртгэв — зөрчилгүй, ${s.used} өнгө`, !!s.conf); }
      else if (k === "auto") { const c = dsatur(adj()); if (fict()) c.forEach((v, q) => (st.colF[q] = v % 5)); else c.forEach((v, q) => (st.colM[q] = v % 5)); scene3d(); draw();
        X.note(`DSatur: ${new Set(c).size} өнгө`); }
      else if (k === "clr") { if (fict()) st.colF.fill(-1); else st.colM.fill(-1); X.setParam("col", -1); scene3d(); draw(); }
      else if (k === "new") { st.seed = seed0(); st.colF.fill(-1); all(true); X.note("Шинэ зохиомол эх газар"); }
      else if (k === "chk") score();
    },
    read: () => { const s = info?.s || stats(), f = fict(), u = clamp(Math.round(+P.unit) - 1, 0, f ? (info?.n || 8) - 1 : NA - 1);
      return [["Сонгосон нэгж", f ? `${CN[u]} улс` : MN.aimag[u].name], ["Зөрчил", String(s.conf)], ["Будаагүй нэгж", String(s.un)], ["Хэрэглэсэн өнгө", String(s.used)],
        ["Хилийн урт", f ? nfK(info?.len) : "—", f ? "км" : ""], ["Байгалийн хил", f ? nf(info?.nat, 0) : "—", f ? "%" : ""], ["Шошгын давхцал", String(info?.lab ? info.lab.over + info.lab.sym : 0)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, colF: st.colF, colM: st.colM, man: st.man, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed, re = sd !== st.seed; st.seed = sd;
      const ca = (a, n) => Array.from({ length: n }, (_, q) => intIn(Array.isArray(a) ? a[q] : -1, -1, 4, -1)); st.colF = ca(s.colF, 8); st.colM = ca(s.colM, NA); st.man = intIn(s.man, 0, 1e6, 0);
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 11).map((r) => [oneOf(r[0], ["fict", "mn"], "fict"), oneOf(r[1], ["nat", "geom", "eq", "-"], "-"),
        intIn(r[2], 0, 40, 0), intIn(r[3], 0, 200, 0), intIn(r[4], 0, 40, 0), intIn(r[5], 0, 5, 0), intIn(r[6], 0, 1e6, 0), num(r[7], 0, 100, 0), oneOf(r[8], ["center", "auto"], "center"), intIn(r[9], 0, 500, 0),
          intIn(r[10], 0, 500, 0)]);
      all(re);
    },
    dispose() {},
  };
};

/* ======================= topo — топографийн зураг ======================= */
M.topo = (X, K, B, G) => {
  const P = X.p, S = stage(X, K, G, "Топографийн зураг"), BD = S.B, N = 129, CELL = 30, KR = { hill: [220, "Толгодтой"], valley: [380, "Голын хөндий"], mount: [520, "Уулархаг"] };
  const SCS = [25000, 50000, 100000], STD = { 25000: 5, 50000: 10, 100000: 20 }, CIS = [5, 10, 20, 40];
  const st = { seed: seed0(), log: [], prof: [] };
  let g = null, g2 = null, F = null, riv = [], road = [], vil = [0, 0], spots = [], E0 = 0, N0 = 0, CT = null, ctKey = "", T3 = null, trees = null, city = null, rd3 = null, ab3 = null, mA = null, mB = null, cur = null;
  const LEL = GK.lut("elev"), zr = { lo: 0, hi: 1 }, hyp = (z) => { const q = Math.round(clamp((z - zr.lo) / ((zr.hi - zr.lo) || 1), 0, 1) * 200) * 3; return [LEL[q], LEL[q + 1], LEL[q + 2]]; };
  function world() {
    const kd = P.kind; g = terrain(st.seed, { n: N, kind: kd, cell: CELL, relief: KR[kd][0] }); const s = gstats(g); zr.lo = s.min; zr.hi = s.max;
    g2 = grid(65, 65, 0, CELL * 2); for (let j = 0; j < 65; j++) for (let i = 0; i < 65; i++) g2.a[j * 65 + i] = g.a[j * 2 * N + i * 2];
    const f = fill(g), dir = d8(f), A = acc(f, dir), SL = slope(g), Nz = noise(st.seed + 7); let mk = 0;
    for (let k = 1; k < N * N; k++) if (A.a[k] > A.a[mk]) mk = k;
    riv = []; let c = mk, guard = 0; while (guard++ < 600) { const i = c % N, j = (c / N) | 0; riv.push([i, j]); let b = -1, bv = 40;
      for (let q = 0; q < 8; q++) { const ii = i + GK.D8[q][0], jj = j + GK.D8[q][1]; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue; const k2 = jj * N + ii, d = dir[k2];
        if (d >= 0 && ii + GK.D8[d][0] === i && jj + GK.D8[d][1] === j && A.a[k2] > bv) { bv = A.a[k2]; b = k2; } } if (b < 0) break; c = b; }
    F = new Uint8Array(N * N); const rs = new Set(riv.map(([i, j]) => j * N + i));
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) F[k] = !rs.has(k) && SL.a[k] < 28 && Nz.fbm(i / N * 3.2, j / N * 3.2, { oct: 4 }) > 0.12 ? 1 : 0;
    let bv = 1e9; for (const [i, j] of riv.slice(Math.floor(riv.length * 0.2), Math.floor(riv.length * 0.8))) { const v = SL.a[j * N + i]; if (i > 10 && j > 10 && i < N - 10 && j < N - 10 && v < bv) { bv = v; vil = [i,
      j]; } }
    if (bv === 1e9) vil = riv[Math.floor(riv.length / 2)] || [64, 64];
    const cg = grid(N, N, 0, CELL); for (let k = 0; k < N * N; k++) cg.a[k] = 1 + (SL.a[k] / 6) ** 2 + (rs.has(k) ? 25 : 0); const cd = costDist(cg, [vil]);
    let e = [0, 0], ev = Infinity; for (let j = 0; j < N; j++) { const v = cd.a[j * N]; if (v < ev) { ev = v; e = [0, j]; } }
    road = [e]; c = e[1] * N + e[0]; guard = 0; while (guard++ < 800) { const i = c % N, j = (c / N) | 0; if (i === vil[0] && j === vil[1]) break; let b = -1, bb = cd.a[c];
      for (const [di, dj] of GK.D8) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue; const v = cd.a[jj * N + ii]; if (v < bb) { bb = v; b = jj * N + ii; } } if (b < 0) break;
        c = b; road.push([c % N, (c / N) | 0]); }
    spots = []; for (const [a, b2] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { let m = -1, mv = -1e9; for (let j = b2 * 64; j < b2 * 64 + 64; j++) for (let i = a * 64; i < a * 64 + 64; i++) { const v = g.a[j * N + i];
      if (v > mv) { mv = v; m = j * N + i; } } spots.push([m % N, (m / N) | 0, mv]); }
    spots.sort((p, q) => q[2] - p[2]); const R = rx(st.seed); E0 = 400 + Math.floor(R() * 90); N0 = 5300 + Math.floor(R() * 90); ctKey = "";
  }
  function iso() { const key = st.seed + "|" + P.kind + "|" + P.ci + "|" + !!P.sup; if (key === ctKey) return; ctKey = key; const ci = +P.ci, s = gstats(g2), stp = P.sup ? ci / 2 : ci, lv = [];
    for (let z = Math.ceil(s.min / stp) * stp; z <= s.max; z += stp) lv.push(z); CT = contours(g2, lv).map((c) => ({ level: c.level, lines: c.lines.map((l) => l.map(([x, y]) => [x * 2, y * 2])) })); }
  const ctype = (lv) => { const ci = +P.ci; return Math.abs(lv / (ci * 5) - Math.round(lv / (ci * 5))) < 1e-6 ? 2 : Math.abs(lv / ci - Math.round(lv / ci)) < 1e-6 ? 1 : 0; };
  // топографийн зургийн агуулга (самбар ба 3D-д наах канваст)
  function drawMap(c, x0, y0, sz, o) {
    const k = sz / (N - 1), X0 = (i) => x0 + i * k, Y0 = (j) => y0 + j * k; c.save(); c.beginPath(); c.rect(x0, y0, sz, sz); c.clip(); c.fillStyle = "#fbfaf3"; c.fillRect(x0, y0, sz, sz);
    const fr = rasterize({ w: N, h: N, a: Float32Array.from(F) }, (v) => (v ? [196, 228, 176, 255] : null), { slot: "gcra-for" }); c.imageSmoothingEnabled = true; c.drawImage(fr, x0 - k / 2, y0 - k / 2, sz + k,
      sz + k);
    if (o.tree) { c.fillStyle = "#3f7d32"; for (let j = 3; j < N; j += 6) for (let i = 3 + (j % 12 ? 3 : 0); i < N; i += 6) if (F[j * N + i]) { c.beginPath(); c.arc(X0(i), Y0(j), 1.6 * k / 4.4 + 0.6, 0, 6.29);
      c.fill(); } }
    for (const lv of CT) { const t = ctype(lv.level); c.strokeStyle = "#9a5b2a"; c.lineWidth = (t === 2 ? 2.2 : t === 1 ? 1 : 0.8) * o.lw; c.setLineDash(t === 0 ? [5 * o.lw, 4 * o.lw] : []);
      for (const ln of lv.lines) { c.beginPath(); ln.forEach(([x, y], q) => (q ? c.lineTo(X0(x), Y0(y)) : c.moveTo(X0(x), Y0(y)))); c.stroke(); } }
    c.setLineDash([]);
    if (o.lab) for (const lv of CT) { if (ctype(lv.level) !== 2) continue; for (const ln of lv.lines) { if (ln.length < 24) continue; const m = ln.length >> 1, a = ln[m - 2], b = ln[m + 2];
      let an = Math.atan2((b[1] - a[1]), (b[0] - a[0])); if (an > Math.PI / 2) an -= Math.PI; if (an < -Math.PI / 2) an += Math.PI; c.save(); c.translate(X0(ln[m][0]), Y0(ln[m][1])); c.rotate(an);
      tx(c, nfK(lv.level), 0, 0, { s: 11 * o.lw, w: 700, a: "center", c: "#7c3f12", halo: "#fbfaf3", hw: 4 }); c.restore(); } }
    c.lineJoin = c.lineCap = "round"; c.strokeStyle = "#2563eb"; c.lineWidth = 3 * o.lw; c.beginPath(); riv.forEach(([i, j], q) => (q ? c.lineTo(X0(i), Y0(j)) : c.moveTo(X0(i), Y0(j)))); c.stroke();
    for (const [w, col] of [[5, "#1f2937"], [3, "#f97316"]]) { c.strokeStyle = col; c.lineWidth = w * o.lw; c.beginPath(); road.forEach(([i, j], q) => (q ? c.lineTo(X0(i), Y0(j)) : c.moveTo(X0(i), Y0(j)))); c.stroke();
      }
    const R = rx(st.seed + 11); c.fillStyle = "#111827"; for (let q = 0; q < 9; q++) { const i = vil[0] + (R() - 0.5) * 9, j = vil[1] + (R() - 0.5) * 9; c.fillRect(X0(i) - 3 * o.lw, Y0(j) - 3 * o.lw, 6 * o.lw,
      6 * o.lw); }
    spots.forEach(([i, j, z], q) => { if (q === 0) { c.fillStyle = "#111827"; c.beginPath(); c.moveTo(X0(i), Y0(j) - 7 * o.lw); c.lineTo(X0(i) + 6 * o.lw, Y0(j) + 4 * o.lw); c.lineTo(X0(i) - 6 * o.lw,
      Y0(j) + 4 * o.lw); c.closePath(); c.fill(); }
      else { c.fillStyle = "#111827"; c.beginPath(); c.arc(X0(i), Y0(j), 2.4 * o.lw, 0, 6.29); c.fill(); } tx(c, nf(z, 1), X0(i) + 7 * o.lw, Y0(j) - 6 * o.lw, { s: 11 * o.lw, w: 700, halo: "#fbfaf3", hw: 3 }); });
    if (o.grid) { const cpk = 1000 / CELL; c.strokeStyle = "rgba(15,23,42,.55)"; c.lineWidth = 1; for (let q = 0; q * cpk <= N; q++) { const p = q * cpk; c.beginPath(); c.moveTo(X0(p), y0); c.lineTo(X0(p), y0 + sz);
      c.moveTo(x0, Y0(p)); c.lineTo(x0 + sz, Y0(p)); c.stroke();
      tx(c, String((E0 + q) % 100).padStart(2, "0"), X0(p) + 3, y0 + 9, { s: 11 * o.lw, w: 700, c: "#0f172a", halo: "#fbfaf3", hw: 3 }); tx(c, String((N0 - q) % 100).padStart(2, "0"), x0 + 3, Y0(p) - 7, { s: 11 * o.lw,
        w: 700, c: "#0f172a", halo: "#fbfaf3", hw: 3 }); } }
    if (o.ab && cur) { c.strokeStyle = "#dc2626"; c.lineWidth = 2.4; c.setLineDash([8, 5]); c.beginPath(); c.moveTo(X0(cur.a[0]), Y0(cur.a[1])); c.lineTo(X0(cur.b[0]), Y0(cur.b[1])); c.stroke(); c.setLineDash([]);
      for (const [p, t] of [[cur.a, "A"], [cur.b, "B"]]) { c.fillStyle = t === "A" ? "#2563eb" : "#dc2626"; c.beginPath(); c.arc(X0(p[0]), Y0(p[1]), 6, 0, 6.29); c.fill(); tx(c, t, X0(p[0]) + 9, Y0(p[1]) - 9, { s: 15,
        w: 800, halo: "#ffffff", hw: 4 }); } }
    c.restore(); c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.strokeRect(x0, y0, sz, sz);
  }
  const ocv = document.createElement("canvas"); ocv.width = ocv.height = G.low ? 768 : 1024; const oc = ocv.getContext("2d");
  function build3d() {
    const key = st.seed + "|" + P.kind; if (T3 && T3._k === key) return; T3?.dispose(); trees?.g.parent?.remove(trees.g); city?.g.parent?.remove(city.g); rd3 = ab3 = null;
    T3 = G.terrain(g, { size: S.size, hx: 2.2, at: S.at, color: hyp, lift: 0.1, tag: "Газрын гадарга — дарж A эсвэл B цэгийг байрлуулна", pick: (i, j) => {
      const u = Math.round(i / (N - 1) * 100), v = Math.round(j / (N - 1) * 100); if (P.pk === "b") { X.setParam("bx", u); X.setParam("by", v); } else { X.setParam("ax", u); X.setParam("ay", v); } measure(); later();
        X.step(2); } });
    T3._k = key; mA = T3.mark(0, 0, "#2563eb", 1); mB = T3.mark(0, 0, "#dc2626", 1);
    const fc = []; for (let j = 2; j < N; j += 4) for (let i = 2; i < N; i += 4) if (F[j * N + i]) fc.push([i, j]); const R = rx(st.seed + 3), nT = Math.min(fc.length, G.low ? 140 : 320);
    trees = G.trees(Math.max(1, nT), { kind: "conifer", scale: 0.16 }); for (let q = 0; q < nT; q++) { const [i, j] = fc[Math.floor(R() * fc.length)], p = T3.c2w(i + R() - 0.5, j + R() - 0.5); trees.set(q, p.x,
      p.y - 0.01, p.z, 0.7 + R() * 0.5, R() - 0.5); }
    if (!nT) trees.hide(0);
    const R2 = rx(st.seed + 11), lots = []; for (let q = 0; q < 9; q++) { const p = T3.c2w(vil[0] + (R2() - 0.5) * 9, vil[1] + (R2() - 0.5) * 9); lots.push({ x: p.x, z: p.z, w: 0.1, d: 0.08, h: 0.07, c: "#e7e5e4" }); }
    const vp = T3.c2w(vil[0], vil[1]); city = G.city(lots); city.g.position.y = vp.y - 0.02;
    rd3 = T3.line(road.filter((_, q) => q % 2 === 0 || q === road.length - 1), "#f97316", { max: 420, lift: 0.02 }); ab3 = T3.line([[0, 0], [1, 1]], "#facc15", { max: 2, lift: 0.04 });
  }
  function overlay() { drawMap(oc, 0, 0, ocv.width, { lw: ocv.width / 1024 * 1.3, lab: true, grid: true, tree: false }); T3.overlay(ocv); }
  function measure() {
    const a = [clamp(+P.ax, 0, 100) / 100 * (N - 1), clamp(+P.ay, 0, 100) / 100 * (N - 1)], b = [clamp(+P.bx, 0, 100) / 100 * (N - 1), clamp(+P.by, 0, 100) / 100 * (N - 1)];
    const za = GK.bil(g, a[0], a[1]), zb = GK.bil(g, b[0], b[1]), dx = (b[0] - a[0]) * CELL, dy = (b[1] - a[1]) * CELL, d = Math.hypot(dx, dy), az = (Math.atan2(dx, -dy) / D2R + 360) % 360;
    const pr = profile(g, [a[0], a[1]], [b[0], b[1]], 120), cr = [], ci = +P.ci; let lo = 1e9, hi = -1e9;
    for (let q = 1; q < pr.length; q++) { const z1 = pr[q - 1].z, z2 = pr[q].z; for (let lv = Math.ceil(Math.min(z1, z2) / ci) * ci; lv <= Math.max(z1, z2); lv += ci) { if (lv === z1 && q > 1) continue;
      const t = (lv - z1) / ((z2 - z1) || 1); cr.push([+((pr[q - 1].d + (pr[q].d - pr[q - 1].d) * t)).toFixed(1), lv]); } }
    for (const p of pr) { lo = Math.min(lo, p.z); hi = Math.max(hi, p.z); }
    cur = { a, b, za, zb, d, az, cm: d / +P.scale * 100, sl: d > 0 ? Math.atan(Math.abs(zb - za) / d) / D2R : 0, n: cr.length, lo, hi };
    X.plotSet(0, pr.map((p) => [+p.d.toFixed(1), +p.z.toFixed(1)])); X.plotSet(1, cr);
    T3.place(mA, a[0], a[1]); T3.place(mB, b[0], b[1]); ab3.set([a, b]);
  }
  function draw() {
    iso(); const c = BD.ctx, W = BD.cw; bhead(BD, `Топографийн зураг М 1:${nfK(+P.scale)} · изошугамын интервал ${P.ci} м`); drawMap(c, 12, 48, 572, { lw: 1, lab: true, grid: true, tree: true, ab: true });
    const x = 604; let y = 62; tx(c, "Уламжлалт тэмдэг", x, y, { s: 14, w: 800 }); y += 20;
    const sig = [["Ой", (cx, cy) => { c.fillStyle = "#c4e4b0"; c.fillRect(cx, cy - 7, 30, 14); c.fillStyle = "#3f7d32"; c.beginPath(); c.arc(cx + 9, cy, 2, 0, 6.29); c.arc(cx + 21, cy, 2, 0, 6.29); c.fill(); }],
      ["Гол", (cx, cy) => { c.strokeStyle = "#2563eb"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 30, cy); c.stroke(); }],
      ["Шороон зам", (cx, cy) => { c.strokeStyle = "#1f2937"; c.lineWidth = 5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 30, cy); c.stroke(); c.strokeStyle = "#f97316"; c.lineWidth = 3; c.stroke(); }],
      ["Суурин (байшин)", (cx, cy) => { c.fillStyle = "#111827"; c.fillRect(cx + 4, cy - 3, 6, 6); c.fillRect(cx + 16, cy - 3, 6, 6); }],
      ["Зузаан изошугам (5 × интервал)", (cx, cy) => { c.strokeStyle = "#9a5b2a"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 30, cy); c.stroke(); }],
      ["Үндсэн изошугам", (cx, cy) => { c.strokeStyle = "#9a5b2a"; c.lineWidth = 1; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 30, cy); c.stroke(); }],
      ["Нэмэлт (½ интервал)", (cx, cy) => { c.strokeStyle = "#9a5b2a"; c.lineWidth = 0.8; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 30, cy); c.stroke(); c.setLineDash([]); }],
      ["Геодезийн цэг, өндрийн тэмдэг", (cx, cy) => { c.fillStyle = "#111827"; c.beginPath(); c.moveTo(cx + 8, cy - 7); c.lineTo(cx + 14, cy + 4); c.lineTo(cx + 2, cy + 4); c.closePath(); c.fill(); c.beginPath();
        c.arc(cx + 24, cy, 2.4, 0, 6.29); c.fill(); }],
      ["Км тор (1 км)", (cx, cy) => { c.strokeStyle = "rgba(15,23,42,.55)"; c.lineWidth = 1; c.strokeRect(cx + 4, cy - 7, 22, 14); }]];
    for (const [t, f] of sig) { f(x, y); tx(c, t, x + 40, y, { s: 12, w: 600, max: 370 }); y += 22; }
    y += 8; tx(c, "Хэмжилт A → B", x, y, { s: 14, w: 800 }); y += 22;
    const m = cur, rows = [["Зураг дээрх зай", nf(m.cm, 2) + " см"], ["Газар дээрх зай", nfK(m.d) + " м"], ["Азимут (торын)", nf(m.az, 0) + "°"], ["Өндөр A / B", `${nf(m.za, 1)} / ${nf(m.zb, 1)} м`],
      ["Налуу A–B (дундаж)", `${nf(m.sl, 1)}° (${nf(Math.tan(m.sl * D2R) * 100, 1)} %)`], ["Огтолсон изошугам", String(m.n)],
      ["A-ийн координат (E, N)", `${nfK(E0 * 1000 + m.a[0] * CELL)}, ${nfK(N0 * 1000 - m.a[1] * CELL)} м`]];
    for (const [t, v] of rows) { tx(c, t, x, y, { s: 12, w: 600, c: "#334155" }); tx(c, v, W - 14, y, { s: 13, w: 800, a: "right" }); y += 20; }
    const sd = STD[+P.scale], okc = sd === +P.ci; tx(c, okc ? `✓ ${P.ci} м — М 1:${nfK(+P.scale)}-ийн стандарт интервал` : `Стандарт интервал М 1:${nfK(+P.scale)}: ${sd} м`, x, y + 8, { s: 12, w: 700,
      c: okc ? "#15803d" : "#b45309", max: 400 });
    bnote(BD, "Зохиомол газар (seed), 3.84 × 3.84 км — сургалтын утга");
  }
  let wKey = "";
  // канвас зурах (самбар, наах зураг) хүнд — параметр бүрт биш, дараагийн кадрт нэг удаа (tick)
  let dOv = false, dDr = false; const later = (ov) => { if (ov) dOv = true; dDr = true; };
  function all(re) { const key = st.seed + "|" + P.kind; if (re || key !== wKey) { wKey = key; world(); } build3d(); measure(); later(true); }
  function score() {
    const Lg = st.log.filter((r) => r[0] === "m"), Ar = st.log.filter((r) => r[0] === "a");
    const c1 = Lg.some((r) => STD[r[1]] === r[2]), c2 = Lg.some((r) => Math.abs(r[3]) <= r[2] / 2), c3 = st.prof.length >= 2, c4 = Ar.some((r) => Math.abs(r[3]) < 15), c5 = new Set(Lg.map((r) => r[1])).size >= 2,
      c6 = new Set(st.log.map((r) => r[4])).size >= 2;
    const s = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0), best = Lg.reduce((b, r) => (b && Math.abs(b[3]) <= Math.abs(r[3]) ? b : r), null);
    X.result(`<b>Дүгнэлт — ${s}/100</b><br>${ok(c1)} Масштабын стандарт интервалаар (1:25 000 — 5 м, 1:50 000 — 10 м, 1:100 000 — 20 м) зурсан (20)` +
      `<br>${ok(c2)} A цэгийн өндрийг изошугамаас ½ интервалын нарийвчлалтай уншсан${best ? ` (хамгийн бага алдаа ${nf(best[3], 1)} м)` : ""} (20)<br>${ok(c3)} ${st.prof.length} профиль бүртгэсэн (≥ 2, 20)` +
      `<br>${ok(c4)} Ойн талбайг палеткаар хэмжсэн, алдаа < 15 %${Ar.length ? ` (${nf(Ar[Ar.length - 1][3],
        1)} %)` : ""} (15)<br>${ok(c5)} 2 ба түүнээс олон масштабаар бүртгэсэн (15)<br>${ok(c6)} 2 төрлийн рельефт хэмжсэн (10)` +
      `<br>Лавлах: зай = зураг дээрх зай × M; налуу tan α = h/d; зузаан изошугам тав дахь бүр.`);
    X.step(5);
  }
  return {
    title: "Топографийн зураг: тэмдэг, изошугам, зай, азимут, профиль",
    goal: "Топографийн зургийн <b>уламжлалт тэмдэг</b>, <b>изошугам</b>ыг (үндсэн, зузаан, нэмэлт) масштабын стандарт интервалаар зохиож, зураг дээрээс <b>зай, азимут, өндөр, налуу, координат</b> уншиж, " +
      "изошугамын огтлолцлоор <b>профиль</b> байгуулах; ойн талбайг палеткаар хэмжих.",
    kit: ["3D газрын загвар (seed, 3.84 × 3.84 км, 30 м нүд)", "Изошугам 5–40 м интервал", "Уламжлалт 9 тэмдэг, км тор", "A, B цэг (гадаргад дарна)", "Палетк (250 м нүд)"],
    theory: "<b>Изошугам</b> — ижил өндрийн цэгүүдийг холбосон шугам; интервал (h) — хөрш шугамын өндрийн зөрүү: 1:25 000 — 5 м, 1:50 000 — 10 м, 1:100 000 — 20 м (тал газарт хагас). " +
      "<b>Зузаан</b> — 5 дахь бүр, өндрийн тоотой; <b>нэмэлт</b> — ½h, тасархай (тэгш газрын жижиг хэлбэр).<br>" +
      "<b>Зай:</b> D = d·M. <b>Налуу:</b> tan α = Δh/D (шугам ойр — эгц). <b>Азимут</b> — хойд зүгээс цагийн зүүний дагуу (торын хойд зүг). " +
      "<b>Профиль</b> — A–B шугам изошугамтай огтлолцох цэг бүрийн зай ба өндрөөр.<br>" +
      "<b>Палетк:</b> талбай ≈ (бүтэн нүд + ½·хэсэгчилсэн нүд) × нүдний талбай.",
    safety: "Хээрт зураг, луужинтай ажиллахдаа соронзон хазайлтыг (Монголд ≈ 0…−5°) засна; эгц налуу (> 30°), хадан цохионы тэмдэг бүхий газраар маршрут бүү төлөвлө.",
    steps: ["Масштабыг сонгоод стандарт изошугамын интервалыг тохируулна.", "A цэгийн өндрийг изошугамаас уншиж «Уншсан өндөр»-өөр оруулна.",
      "A, B цэгийг гадаргад дарж (эсвэл гулсуураар) зай, азимут, налуу, профиль уншина.",
      "«Хэмжилт бүртгэх» — 2-оос олон профиль.", "«Талбай хэмжих (палетк)» — ойн талбай.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "kind", n: "Рельеф", opts: Object.keys(KR).map((k) => [k, KR[k][1]]), v: "hill" },
      { k: "scale", n: "Масштаб", opts: SCS.map((s) => [s, "1:" + nfK(s)]), v: 25000 },
      { k: "ci", n: "Изошугамын интервал", opts: CIS.map((v) => [v, v + " м"]), v: 10 },
      { k: "sup", n: "Нэмэлт изошугам (½ интервал)", bool: true, v: false },
      { k: "pk", n: "Гадаргад дарахад", opts: [["a", "A цэг"], ["b", "B цэг"]], v: "a" },
      { k: "ax", n: "A: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 22 }, { k: "ay", n: "A: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 30 },
      { k: "bx", n: "B: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 78 }, { k: "by", n: "B: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 70 },
      { k: "hread", n: "A-ийн уншсан өндөр", u: "м", min: 1000, max: 2200, step: 1, v: 1300 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "area", n: "Талбай хэмжих (палетк)", icon: "grid" }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт",
      icon: "check" }],
    chart: { x: "Зай A → B, м", y: "Өндөр, м", type: "line", series: [{ n: "DEM профиль", c: "#92400e" }, { n: "Изошугамаас байгуулсан", c: "#2563eb" }] },
    cols: ["Масштаб", "Интервал, м", "A: уншсан / үнэн, м", "Газар, м", "Зураг, см", "Азимут, °", "Налуу, °", "Талбай, км²"],
    view: S.view,
    reset() { st.seed = seed0(); st.log = []; st.prof = []; X.clearRows(); X.result(null); all(true); },
    tick() { if (dOv) { dOv = false; iso(); overlay(); } if (dDr) { dDr = false; draw(); } },
    onParam(k) {
      if (k === "kind") { all(true); X.step(0); }
      else if (k === "ci" || k === "sup" || k === "scale") { measure(); later(true); X.step(0); }
      else if (k === "hread") { later(); X.step(1); }
      else if (k !== "pk") { measure(); later(); X.step(2); }
    },
    onAction(k) {
      if (k === "rec") { const m = cur, e = +P.hread - m.za; X.row(["1:" + nfK(+P.scale), +P.ci, `${nfK(+P.hread)} / ${nf(m.za, 1)}`, nfK(m.d), nf(m.cm, 2), nf(m.az, 0), nf(m.sl, 1), "—"]);
        st.log.push(["m", +P.scale, +P.ci, +e.toFixed(1), P.kind]); const key = [P.ax, P.ay, P.bx, P.by].join(","); if (!st.prof.includes(key)) st.prof.push(key);
        if (st.log.length > 50) st.log.shift(); if (st.prof.length > 20) st.prof.shift(); X.note(`Бүртгэв: A-ийн өндрийн алдаа ${nf(e, 1)} м`, Math.abs(e) > +P.ci / 2); X.step(3); }
      else if (k === "area") { const cs = 250 / CELL, n = Math.ceil((N - 1) / cs); let full = 0, part = 0, tot = 0;
        for (let k2 = 0; k2 < F.length; k2++) tot += F[k2];
        for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { let f = 0, t = 0; for (let j = Math.floor(b * cs); j < Math.min(N, Math.floor((b + 1) * cs)); j++) for (let i = Math.floor(a * cs); i < Math.min(N,
          Math.floor((a + 1) * cs)); i++) { t++; f += F[j * N + i]; }
          if (!t) continue; const r = f / t; if (r > 0.9) full++; else if (r > 0.1) part++; }
        const est = (full + part / 2) * 0.0625, tru = tot * CELL * CELL / 1e6, err = tru > 0 ? (est / tru - 1) * 100 : 0;
        X.row(["палетк 250 м", "—", "—", "—", "—", "—", "—", `${nf(est, 2)} / ${nf(tru, 2)} (${nf(err, 1)} %)`]); st.log.push(["a", 0, 0, +err.toFixed(1), P.kind]); if (st.log.length > 50) st.log.shift();
        X.note(`Палетк: бүтэн ${full}, хэсэгчилсэн ${part} нүд → ${nf(est, 2)} км² (үнэн ${nf(tru, 2)})`); X.step(4); }
      else if (k === "new") { st.seed = seed0(); all(true); X.note("Шинэ газар (seed)"); }
      else if (k === "chk") score();
    },
    read: () => (cur ? [["Зураг дээрх зай", nf(cur.cm, 2), "см"], ["Газар дээрх зай", nfK(cur.d), "м"], ["Азимут", nf(cur.az, 0), "°"], ["Өндөр A", nf(cur.za, 1), "м"], ["Өндөр B", nf(cur.zb, 1), "м"],
      ["Налуу", nf(cur.sl, 1), "°"], ["Уншсан өндрийн алдаа", nf(+P.hread - cur.za, 1), "м"]] : []),
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, prof: st.prof }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed, re = sd !== st.seed; st.seed = sd;
      st.log = (Array.isArray(s.log) ? s.log.slice(-50) : []).filter((r) => Array.isArray(r) && r.length >= 5).map((r) => [oneOf(r[0], ["m", "a"], "m"), oneOf(r[1], SCS.concat([0]), 0), oneOf(r[2], CIS.concat([0]), 0),
        num(r[3], -5000, 5000, 0), oneOf(r[4], Object.keys(KR), "hill")]);
      st.prof = (Array.isArray(s.prof) ? s.prof.slice(-20) : []).filter((q) => typeof q === "string" && q.length < 40); all(re);
    },
    dispose() {},
  };
};

/* ======================= geol — геологийн зургийн уншлага ======================= */
// олон улсын стратиграфийн хуваарь (ICS 2023, сая жил; өнгө — CGMW стандарт)
const ICS = [["Кембрий", "#7fa056", 538.8], ["Ордовик", "#009270", 485.4], ["Силур", "#b3e1b6", 443.8], ["Девон", "#cb8c37", 419.2], ["Карбон", "#67a599", 358.9], ["Перм", "#f04028", 298.9],
  ["Триас", "#812b92", 251.9], ["Юра", "#34b2c9", 201.4], ["Цэрд", "#7fc64e", 145], ["Палеоген", "#fd9a52", 66], ["Неоген", "#ffe619", 23.03], ["Дөрөвдөгч", "#f9f97f", 2.58]];
M.geol = (X, K, B, G) => {
  const P = X.p, S = stage(X, K, G, "Геологийн зураг"), BD = S.B, NU = 6, MW = 150, MH = 82, ARB = ["#e41a1c", "#377eb8", "#4daf4a", "#984ea3", "#ff7f00", "#a65628"];
  const FT = { normal: "Хэвийн (суулт)", reverse: "Урвуу (түлхэлт)", strike: "Хэвтээ шилжилт" }, PATS = ["sand", "shale", "lime", "coal"];
  const st = { seed: seed0(), ages: new Array(NU).fill(-1), sd: [], ft: "", secs: [], sch: [] };
  let cfg = null, blk = null, top = null, tst = null, UM = null, w = 0, d = 0, H = 0, tr = 0, stas = [], flags = [], fl = [], clin = null, plate = null;
  const bw = S.size * 0.88, bd = S.size * 0.5;
  function make() {
    const R = rx(st.seed * 11 + 5), s0 = Math.floor(R() * 6), dip = 10 + Math.floor(R() * 22), sa = Math.floor(R() * 360), types = Object.keys(FT);
    cfg = { s0, dip, sa, amp: R() < 0.5 ? 0 : 0.16, wl: 4.6, ft: types[Math.floor(R() * 3)], fx: (R() - 0.5) * bw * 0.35, hs: Array.from({ length: NU }, () => 0.22 + R() * 0.1),
      pats: Array.from({ length: NU }, () => PATS[Math.floor(R() * 4)]) };
    top = terrain(st.seed, { n: 65, kind: "hill", cell: 60 }); tst = gstats(top);
    stas = []; for (let t = 0; t < 400 && stas.length < 4; t++) { const x = (R() - 0.5) * bw * 0.8, z = (R() - 0.5) * bd * 0.7; if (Math.abs(x - cfg.fx) < 0.9) continue; if (stas.every((q) => Math.hypot(q[0] - x,
      q[1] - z) > 1.2)) stas.push([x, z]); }
    while (stas.length < 4) stas.push([-bw * 0.3 + stas.length * 0.5, 0]);
  }
  const colOf = (k) => (P.scheme === "arb" ? ARB[k] : ICS[cfg.s0 + k][1]);
  const surf = (x, z) => H - tr + (gsample(top, x / w + 0.5, z / d + 0.5) - tst.min) / ((tst.max - tst.min) || 1) * tr;
  // давхаргын хэвлэлийн орон нутгийн уналт (нугалааны засвартай): {dip, dAz, strike}
  function att(x, z) { const sa = cfg.sa * D2R, u = x * Math.cos(sa) + z * Math.sin(sa), dydu = -Math.tan(cfg.dip * D2R) - cfg.amp * (2 * Math.PI / cfg.wl) * Math.sin(2 * Math.PI * u / cfg.wl);
    let az = Math.atan2(Math.cos(sa), -Math.sin(sa)) / D2R; if (dydu > 0) az += 180; az = (az + 360) % 360; return { dip: Math.atan(Math.abs(dydu)) / D2R, dAz: az, strike: (az + 270) % 360 }; }
  function build() {
    blk?.dispose?.(); const layers = cfg.hs.map((h, k) => ({ h, color: colOf(k), name: String(k + 1), pat: cfg.pats[k] }));
    blk = G.block({ w: bw, d: bd, layers, dip: cfg.dip, strike: cfg.sa, fold: cfg.amp ? { amp: cfg.amp, wl: cfg.wl } : null, fault: { x: cfg.fx, dipDeg: 66, throw: 0.36, type: cfg.ft }, top, at: S.at });
    blk.g.children.forEach((m) => X.tag(m, "Геологийн блок — давхаргын гаршил, хагарал"));
    w = blk.w; d = blk.d; H = blk.H; tr = Math.min(H * 0.4, 1.2); UM = new Int8Array(MW * MH);
    for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) { const x = ((i + 0.5) / MW - 0.5) * w, z = ((j + 0.5) / MH - 0.5) * d; UM[j * MW + i] = blk.lay(x, surf(x, z) - 1e-4, z); }
    fl = []; for (let j = 0; j <= 40; j++) { const z = (j / 40 - 0.5) * d; let pv = null; for (let i = 0; i <= 300; i++) { const x = (i / 300 - 0.5) * w, f = x - cfg.fx - (H - surf(x, z)) / Math.tan(66 * D2R);
      if (pv != null && Math.sign(f) !== Math.sign(pv)) { fl.push([x, z]); break; } pv = f; } }
    flags.forEach((f) => f.parent?.remove(f)); flags = stas.map(([x, z], q) => { const m = K.sculpt("gcra-flag" + q, (s) => s.cyl(0.018, 0.018, 0.42, 0, 0, 0, "#334155").box(0.16, 0.1, 0.012, 0.08, 0.3, 0, ["#ef4444",
      "#f59e0b", "#22c55e", "#3b82f6"][q]));
      K.put(m, S.at[0] + x, S.at[1] + surf(x, z), S.at[2] + z); X.tag(m, `Станц ${q + 1} — луужин-налуу хэмжигчээр хэмжинэ`); return m; });
    if (!clin) { clin = new TH.Group(); plate = K.sculpt("gcra-clin", (s) => s.box(0.62, 0.025, 0.36, 0, 0, 0.18, "#cbd5e1").cyl(0.13, 0.13, 0.02, 0, 0.025, 0.18, "#f8fafc").box(0.24, 0.012, 0.03, 0, 0.045, 0.18,
      "#dc2626"));
      const hinge = K.sculpt("gcra-hng", (s) => s.box(0.7, 0.03, 0.03, 0, 0, 0, "#1f2937")); clin.add(hinge, plate); K.put(clin, 0, 0, 0); X.tag(plate, "Луужин-налуу хэмжигч — таны уншсан суналт, уналтаар эргэнэ"); }
    tool();
  }
  function tool() { const q = clamp(Math.round(+P.sta) - 1, 0, 3), [x, z] = stas[q]; clin.position.set(S.at[0] + x, S.at[1] + surf(x, z) + 0.12, S.at[2] + z); clin.rotation.y = (90 - +P.strk) * D2R;
    plate.rotation.x = +P.dipr * D2R; }
  function sdSym(c, x, y, a, s = 1) { const r = (a.strike) * D2R, L = 16 * s, dx = Math.sin(r), dy = -Math.cos(r), tr2 = (a.dAz) * D2R;
    c.strokeStyle = "#0f172a"; c.lineWidth = 2.4 * s; c.beginPath(); c.moveTo(x - dx * L, y - dy * L); c.lineTo(x + dx * L, y + dy * L); c.moveTo(x, y); c.lineTo(x + Math.sin(tr2) * 8 * s, y - Math.cos(tr2) * 8 * s);
      c.stroke();
    tx(c, nf(a.dip, 0), x + Math.sin(tr2) * 17 * s, y - Math.cos(tr2) * 17 * s, { s: 12 * s, w: 800, a: "center", halo: "#ffffff", hw: 3 }); }
  function draw() {
    const c = BD.ctx, Wc = BD.cw; bhead(BD, "Геологийн зураг ба огтлол — " + (P.scheme === "arb" ? "дурын өнгө" : "олон улсын насны өнгө"));
    const x0 = 12, y0 = 48, mw = 600, mh = Math.round(600 * d / w), ki = mw / MW, kj = mh / MH;
    for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) { c.fillStyle = colOf(UM[j * MW + i]); c.fillRect(x0 + i * ki, y0 + j * kj, ki + 0.6, kj + 0.6); }
    c.strokeStyle = "rgba(15,23,42,.28)"; c.lineWidth = 0.8; for (let j = 0; j < MH; j++) for (let i = 1; i < MW; i++) if (UM[j * MW + i] !== UM[j * MW + i - 1]) { c.beginPath(); c.moveTo(x0 + i * ki, y0 + j * kj);
      c.lineTo(x0 + i * ki, y0 + (j + 1) * kj); c.stroke(); }
    const mx = (x) => x0 + (x / w + 0.5) * mw, my = (z) => y0 + (z / d + 0.5) * mh, known = st.ft === cfg.ft;
    if (fl.length > 1) { c.strokeStyle = "#111827"; c.lineWidth = 3.2; c.beginPath(); fl.forEach(([x, z], q) => (q ? c.lineTo(mx(x), my(z)) : c.moveTo(mx(x), my(z)))); c.stroke();
      if (known) for (let q = 2; q < fl.length; q += 6) { const X1 = mx(fl[q][0]), Y1 = my(fl[q][1]); c.fillStyle = "#111827";
        if (cfg.ft === "normal") c.fillRect(X1 + 2, Y1 - 1.5, 9, 3); else if (cfg.ft === "reverse") { c.beginPath(); c.moveTo(X1 + 2, Y1 - 6); c.lineTo(X1 + 11, Y1); c.lineTo(X1 + 2, Y1 + 6); c.fill(); }
        else { c.lineWidth = 2; c.beginPath(); c.moveTo(X1 - 8, Y1 - 10); c.lineTo(X1 - 8, Y1 + 2); c.lineTo(X1 - 12, Y1 - 3); c.moveTo(X1 + 8, Y1 + 10); c.lineTo(X1 + 8, Y1 - 2); c.lineTo(X1 + 12, Y1 + 3); c.stroke();
          } } }
    stas.forEach(([x, z], q) => { sdSym(c, mx(x), my(z), att(x, z)); tx(c, String(q + 1), mx(x) - 12, my(z) + 12, { s: 13, w: 800, c: "#b91c1c", halo: "#ffffff", hw: 3 }); });
    const zs = (clamp(+P.sec, 0, 100) / 100 - 0.5) * d; c.strokeStyle = "#dc2626"; c.lineWidth = 2; c.setLineDash([9, 5]); c.beginPath(); c.moveTo(x0, my(zs)); c.lineTo(x0 + mw, my(zs)); c.stroke(); c.setLineDash([]);
    tx(c, "I", x0 + 6, my(zs) - 9, { s: 13, w: 800, c: "#dc2626", halo: "#fff", hw: 3 }); tx(c, "I′", x0 + mw - 16, my(zs) - 9, { s: 13, w: 800, c: "#dc2626", halo: "#fff", hw: 3 });
    narrow(c, x0 + mw - 22, y0 + 36, 0.8); c.strokeStyle = "#0f172a"; c.lineWidth = 1.6; c.strokeRect(x0, y0, mw, mh);
    // огтлол I–I′
    const sy = y0 + mh + 34, sh = BD.ch - sy - 28, vs = sh / H; tx(c, "Огтлол I–I′ · босоо өсгөлт ×" + nf(vs / (mw / w), 1), x0, sy - 12, { s: 13, w: 800 });
    for (let i = 0; i < 200; i++) { const x = ((i + 0.5) / 200 - 0.5) * w, ys = surf(x, zs); for (let q = 0; q < 40; q++) { const y = (q + 0.5) / 40 * H; if (y > ys) break; c.fillStyle = colOf(blk.lay(x, y, zs));
      c.fillRect(x0 + i * mw / 200, sy + sh - (q + 1) / 40 * sh, mw / 200 + 0.6, sh / 40 + 0.6); } }
    c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i <= 200; i++) { const x = (i / 200 - 0.5) * w, yy = sy + sh - surf(x, zs) / H * sh; if (i) c.lineTo(x0 + i * mw / 200, yy);
      else c.moveTo(x0, yy); } c.stroke();
    // стратиграфийн хуваарь, домог
    const xr = 630; tx(c, "Олон улсын стратиграфийн хуваарь", xr, 60, { s: 13, w: 800, max: 380 });
    ICS.slice().reverse().forEach(([n, col, a], q) => { const y = 76 + q * 25; c.fillStyle = col; c.fillRect(xr, y, 150, 23); c.strokeStyle = "#475569"; c.strokeRect(xr + 0.5, y + 0.5, 149, 22);
      tx(c, n, xr + 8, y + 12, { s: 12, w: 700 }); tx(c, nf(a, a < 10 ? 2 : 1) + " сая жил", xr + 160, y + 12, { s: 11, w: 600, c: "#475569" }); });
    let y = 390; tx(c, "Зургийн нэгж (доороос дээш)", xr, y, { s: 13, w: 800 }); y += 18;
    for (let k = 0; k < NU; k++) { const yy = y + (NU - 1 - k) * 24, cc = st.ages[k]; c.fillStyle = colOf(k); c.fillRect(xr, yy, 30, 20); c.strokeStyle = k === Math.round(+P.unit) - 1 ? "#dc2626" : "#475569";
      c.lineWidth = k === Math.round(+P.unit) - 1 ? 2.5 : 1;
      c.strokeRect(xr + 0.5, yy + 0.5, 29, 19); tx(c, `${k + 1}`, xr + 15, yy + 10, { s: 12, w: 800, a: "center" }); tx(c, cc >= 0 ? "→ " + ICS[cc][0] : "→ ?", xr + 40, yy + 10, { s: 12, w: 700,
        c: cc >= 0 ? "#0f172a" : "#94a3b8" }); }
    c.lineWidth = 1; bnote(BD, "Зохиомол блок (seed); насны хил ICS 2023 — сургалтын зураг");
  }
  const angE = (a, b) => { const e = Math.abs(((a - b) % 360 + 540) % 360 - 180); return Math.min(e, Math.abs(180 - e)); };
  function score() {
    const okA = st.ages.filter((a, k) => a === cfg.s0 + k).length, gd = st.sd.filter(([q, s, dp0]) => { const a = att(...stas[q]); return angE(s, a.strike) <= 10 && Math.abs(dp0 - a.dip) <= 5; }).length;
    const c1 = okA >= 5, c2 = gd >= 2, c3 = st.ft === cfg.ft, c4 = st.secs.length >= 2, c5 = st.sch.length >= 2, s = Math.min(30, okA * 5) + (c2 ? 25 : 0) + (c3 ? 20 : 0) + (c4 ? 10 : 0) + (c5 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${s}/100</b><br>${ok(c1)} Нэгжийн насыг өнгөөр зөв тодорхойлсон: ${okA}/6 (≥ 5, 30; нэг бүр 5) — үнэн: ${cfg.hs.map((_, k) => `${k + 1} = ${ICS[cfg.s0 + k][0]}`).join(", ")}` +
      `<br>${ok(c2)} Суналт/уналтыг ±10° / ±5° нарийвчлалтай хэмжсэн станц: ${gd} (≥ 2, 25)<br>${ok(c3)} Хагарлын төрөл: ${st.ft ? FT[st.ft] : "тодорхойлоогүй"} (үнэн: ${FT[cfg.ft]}) (20)` +
      `<br>${ok(c4)} ${st.secs.length} огтлол бүртгэсэн (≥ 2, 10)<br>${ok(c5)} Насны стандарт ба дурын өнгийг харьцуулсан (15)` +
      `<br>Давхаргын уналт ${cfg.dip}°${cfg.amp ? " (нугалаатай)" : ""}; хуучин давхарга доор (Стенсений хууль).`);
    X.step(5);
  }
  return {
    title: "Геологийн зураг: насны өнгө, суналт-уналт, хагарал, огтлол",
    goal: "Блок загварын гадаргад гарсан давхаргуудын <b>геологийн зураг</b>-аас нэгж бүрийн <b>насыг олон улсын стандарт өнгө</b>-өөр тодорхойлох; станцуудад <b>суналт, уналт</b>-ыг " +
      "луужин-налуу хэмжигчээр хэмжиж зургийн тэмдэгтэй тулгах; <b>хагарлын төрөл</b>-ийг шилжилтээр тогтоож, <b>огтлол</b>-оор шалгах.",
    kit: ["Геологийн блок (6 давхарга, хагарал, seed)", "Геологийн зураг 150 × 82", "Олон улсын стратиграфийн хуваарь (12 үе)", "Луужин-налуу хэмжигч", "4 хэмжилтийн станц (туг)"],
    theory: "<b>Насны өнгө</b> (CGMW): Кембрий — ногоон-саарал, Девон — бор, Перм — улаан, Триас — нил ягаан, Юра — цэнхэр, Цэрд — ногоон, Палеоген — улбар шар, Неоген — шар. " +
      "<b>Стенсений хууль:</b> хэвтээ давхаргад доод нь хуучин.<br><b>Суналт</b> — давхаргын хавтгай ба хэвтээ хавтгайн огтлолцлын азимут; <b>уналт</b> — хамгийн их налуугийн өнцөг; " +
      "тэмдэг: урт зураас — суналт, богино — уналтын чиг, тоо — уналтын өнцөг (баруун гарын дүрмээр уналт суналтын баруун талд).<br>" +
      "<b>Хагарал:</b> хэвийн — өлгөөтэй жигүүр доошилсон (сунал), урвуу — дээшилсэн (шахалт), хэвтээ шилжилт — хэвтээ чигт; зураг дээр хэвийнд — суусан талд зураас, урвуу — гурвалжин, хэвтээ — хос сум.",
    safety: "Хээрийн зураглалд хадан цохио, нуранги бүхий гаршилд дуулга өмсөж, ганцаар бүү яв; луужинг төмөр алх, утаснаас холдуулж хэмжинэ.",
    steps: ["Насны стандарт өнгөөр нэгж бүрийн үеийг сонгоод «Нас тэмдэглэх».", "Станц сонгож, луужин-налуу хэмжигчийг давхаргын гаршилтай тааруулан суналт, уналтыг бүртгэнэ.",
      "Блок ба зургаас хагарлын шилжилтийг харж төрлийг тодорхойлно.", "Огтлолын шугамыг 2 байрлалд зөөж бүртгэнэ.", "Өнгийг «дурын» болгон харьцуулна.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "scheme", n: "Өнгө", opts: [["ics", "Олон улсын насны өнгө"], ["arb", "Дурын өнгө"]], v: "ics" },
      { k: "unit", n: "Зургийн нэгж №", min: 1, max: NU, step: 1, v: 1 },
      { k: "age", n: "Нэгжийн нас (үе)", opts: ICS.map((q, n) => [n, q[0]]), v: 0 },
      { k: "sta", n: "Станц №", min: 1, max: 4, step: 1, v: 1 },
      { k: "strk", n: "Суналт (азимут)", u: "°", min: 0, max: 355, step: 5, v: 0 },
      { k: "dipr", n: "Уналт", u: "°", min: 0, max: 80, step: 1, v: 20 },
      { k: "ft", n: "Хагарлын төрөл", opts: Object.keys(FT).map((k) => [k, FT[k]]), v: "normal" },
      { k: "sec", n: "Огтлолын шугам: хойноос", u: "%", min: 0, max: 100, step: 1, v: 50 },
    ],
    actions: [{ k: "age", n: "Нас тэмдэглэх", icon: "rec", pri: true }, { k: "sd", n: "Суналт/уналт бүртгэх", icon: "compass" }, { k: "flt", n: "Хагарал тодорхойлох", icon: "check" },
      { k: "sec", n: "Огтлол бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ блок", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: null,
    cols: ["Үйлдэл", "Нэгж / станц", "Таны утга", "Тайлбар"],
    view: S.view,
    reset() { st.seed = seed0(); st.ages.fill(-1); st.sd = []; st.ft = ""; st.secs = []; st.sch = [P.scheme]; X.clearRows(); X.result(null); make(); build(); draw(); },
    onParam(k) {
      if (k === "scheme") { if (!st.sch.includes(P.scheme)) st.sch.push(P.scheme); build(); draw(); X.step(4); }
      else if (k === "sta" || k === "strk" || k === "dipr") { tool(); X.step(1); }
      else if (k === "unit" || k === "sec") draw();
    },
    onAction(k) {
      const u = clamp(Math.round(+P.unit) - 1, 0, NU - 1), q = clamp(Math.round(+P.sta) - 1, 0, 3);
      if (k === "age") { st.ages[u] = clamp(Math.round(+P.age), 0, 11); X.row(["Нас", `Нэгж ${u + 1}`, ICS[st.ages[u]][0], "тэмдэглэв"]); draw(); X.step(0); }
      else if (k === "sd") { const a = att(...stas[q]), s = +P.strk, dp0 = +P.dipr; st.sd = st.sd.filter((r) => r[0] !== q).concat([[q, s, dp0]]);
        X.row(["Суналт/уналт", `Станц ${q + 1}`, `${s}° / ${dp0}°`, `алдаа ${nf(angE(s, a.strike), 0)}° / ${nf(Math.abs(dp0 - a.dip), 0)}°`]); X.note(`Станц ${q + 1}: суналтын алдаа ${nf(angE(s, a.strike),
          0)}°, уналтын ${nf(Math.abs(dp0 - a.dip), 0)}°`); X.step(1); }
      else if (k === "flt") { st.ft = P.ft; const r = st.ft === cfg.ft; X.row(["Хагарал", "—", FT[st.ft], r ? "зөв" : "буруу"]);
        X.note(r ? "Зөв — зураг дээр хагарлын тэмдэг гарлаа" : "Буруу — шилжилтийн чигийг дахин хар", !r); draw(); X.step(2); }
      else if (k === "sec") { const v = Math.round(+P.sec); if (!st.secs.includes(v)) st.secs.push(v); if (st.secs.length > 12) st.secs.shift(); X.row(["Огтлол", `${v} %`, "I–I′", `${st.secs.length} байрлал`]);
        X.step(3); }
      else if (k === "new") { st.seed = seed0(); st.ages.fill(-1); st.sd = []; st.ft = ""; make(); build(); draw(); X.note("Шинэ блок (seed)"); }
      else if (k === "chk") score();
    },
    read: () => { const u = clamp(Math.round(+P.unit) - 1, 0, NU - 1), q = clamp(Math.round(+P.sta) - 1, 0, 3);
      return [["Сонгосон нэгж", String(u + 1)], ["Тэмдэглэсэн нас", st.ages[u] >= 0 ? ICS[st.ages[u]][0] : "—"], ["Насжуулсан нэгж", `${st.ages.filter((a) => a >= 0).length}/6`],
        ["Станц", String(q + 1)], ["Хэмжигч: суналт / уналт", `${nf(+P.strk, 0)}° / ${nf(+P.dipr, 0)}°`], ["Хагарал", st.ft ? FT[st.ft] : "—"], ["Огтлол", String(st.secs.length)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, ages: st.ages, sd: st.sd, ft: st.ft, secs: st.secs, sch: st.sch }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed, re = sd !== st.seed; st.seed = sd;
      st.ages = Array.from({ length: NU }, (_, k) => intIn(Array.isArray(s.ages) ? s.ages[k] : -1, -1, 11, -1));
      st.sd = (Array.isArray(s.sd) ? s.sd.slice(0, 4) : []).filter((r) => Array.isArray(r) && r.length >= 3).map((r) => [intIn(r[0], 0, 3, 0), num(r[1], 0, 360, 0), num(r[2], 0, 90, 0)]);
      st.ft = oneOf(s.ft, Object.keys(FT).concat([""]), ""); st.secs = (Array.isArray(s.secs) ? s.secs.slice(-12) : []).filter((v) => Number.isInteger(v) && v >= 0 && v <= 100);
      st.sch = (Array.isArray(s.sch) ? s.sch : []).filter((v) => v === "ics" || v === "arb").slice(0, 2); if (re) make(); build(); tool(); draw();
    },
    dispose() {},
  };
};

/* ======================= clim — уур амьсгалын зураг зохиох ======================= */
let CLC = null;
// 120 × 60 (3°) уур амьсгалын тор: жилийн, 1, 7-р сарын T, жилийн P, Кёппений код (хуурай газар) — D.climRaster-аас, кэш
function climC(D) {
  if (CLC) return CLC; const w = 120, h = 60, N = w * h, R = []; for (let m = 0; m < 12; m++) R.push(D.climRaster(m, w, h));
  const f = () => new Float32Array(N), C = { w, h, N, tY: f(), t1: f(), t7: f(), pY: f(), kc: new Array(N).fill(""), land: D.landMask(w, h), bbox: R[0].t.bbox || [-180, -90, 180, 90] };
  for (let k = 0; k < N; k++) { const t12 = R.map((r) => r.t.a[k]), p12 = R.map((r) => r.p.a[k]); C.tY[k] = sum(t12) / 12; C.t1[k] = t12[0]; C.t7[k] = t12[6]; C.pY[k] = sum(p12);
    if (C.land[k]) C.kc[k] = D.koppen(t12, p12, 90 - (Math.floor(k / w) + 0.5) * 180 / h).code; }
  C.g = (a) => ({ w, h, a, cell: 1, bbox: C.bbox }); return (CLC = C);
}
const KCOL = { Af: "#0000fe", Am: "#0077ff", Aw: "#46a9fa", As: "#46a9fa", BWh: "#fe0000", BWk: "#fe9695", BSh: "#f5a301", BSk: "#ffdb63", Csa: "#ffff00", Csb: "#c6c700", Csc: "#969600",
  Cwa: "#96ff96", Cwb: "#63c764", Cwc: "#329632", Cfa: "#c6ff4e", Cfb: "#66ff33", Cfc: "#33c701", Dsa: "#ff00fe", Dsb: "#c600c7", Dsc: "#963296", Dsd: "#966496", Dwa: "#abb1ff",
  Dwb: "#5a77db", Dwc: "#4c51b5", Dwd: "#320087", Dfa: "#00ffff", Dfb: "#38c7ff", Dfc: "#007e7d", Dfd: "#00455e", ET: "#b2b2b2", EF: "#686868" };
// мини климатограмм (Уолтер–Лит: P тэнхлэг = 2 × T тэнхлэг)
function climo(c, r, s, title) {
  box(c, r, "rgba(255,255,255,.96)", "#64748b"); const [x, y, w, h] = r, l = x + 26, b = y + h - 14, t0 = y + 22, pw = w - 34, ph = b - t0, Tmin = -30, Tmax = 40, ty = (v) => b - (clamp(v, Tmin,
    Tmax) - Tmin) / (Tmax - Tmin) * ph;
  tx(c, title, x + 6, y + 11, { s: 12, w: 800, max: w - 12 }); const z0 = ty(0); c.fillStyle = "rgba(37,99,235,.55)";
  for (let m = 0; m < 12; m++) { const v = s.p[m] / 2, yy = ty(Math.min(v, Tmax)); c.fillRect(l + m * pw / 12 + 1, yy, pw / 12 - 2, z0 - yy); }
  c.strokeStyle = "#dc2626"; c.lineWidth = 2; c.beginPath(); s.t.forEach((v, m) => (m ? c.lineTo(l + (m + 0.5) * pw / 12, ty(v)) : c.moveTo(l + 0.5 * pw / 12, ty(v)))); c.stroke();
  c.strokeStyle = "#94a3b8"; c.lineWidth = 1; c.beginPath(); c.moveTo(l, z0); c.lineTo(l + pw, z0); c.stroke(); c.strokeRect(l, t0, pw, ph);
  for (const v of [-20, 0, 20, 40]) tx(c, String(v), l - 3, ty(v), { s: 9, w: 600, a: "right", c: "#b91c1c" });
  tx(c, `${nf(sum(s.t) / 12, 1)} °C · ${nfK(sum(s.p))} мм`, x + w - 6, y + h - 6, { s: 9, w: 700, a: "right", c: "#334155" });
}
// салхины сарнай (сургалтын бүдүүвч: пассат, баруун салхи, туйлын зүүн салхи, муссон) → 8 чигийн давтамж
function rose(lon, lat) {
  const a = Math.abs(lat), f = new Array(8).fill(0.4), nh = lat >= 0;
  if (lon > 65 && lon < 145 && lat > 5 && lat < 45) { f[4] += 1.6; f[5] += 1.2; f[0] += 1.4; f[1] += 1.1; }
  else if (a < 25) { if (nh) { f[1] += 2.2; f[2] += 1.2; } else { f[3] += 2.2; f[2] += 1.2; } }
  else if (a < 35) for (let q = 0; q < 8; q++) f[q] += 0.4;
  else if (a < 65) { f[6] += 2.2; f[nh ? 5 : 7] += 1.4; } else { f[2] += 1.8; f[nh ? 1 : 3] += 1.1; }
  const s = sum(f); return f.map((v) => v / s);
}
function drawRose(c, x, y, R, fr) { c.fillStyle = "rgba(255,255,255,.85)"; c.beginPath(); c.arc(x, y, R * 1.05, 0, 6.29); c.fill(); c.strokeStyle = "#475569"; c.lineWidth = 1; c.stroke();
  const mx = Math.max(...fr); c.fillStyle = "rgba(124,58,237,.75)"; fr.forEach((v, q) => { const an = q * Math.PI / 4, r = R * v / mx, a1 = an - 0.28, a2 = an + 0.28; c.beginPath(); c.moveTo(x, y);
    c.lineTo(x + Math.sin(a1) * r, y - Math.cos(a1) * r); c.lineTo(x + Math.sin(a2) * r, y - Math.cos(a2) * r); c.closePath(); c.fill(); }); }
M.clim = (X, K, B, G, D) => {
  if (!D) throw new Error("gcra: SGGeoData алга");
  const C = climC(D), STN = D.STN, P = X.p, S = stage(X, K, G, "Уур амьсгалын зураг", "globe"), BD = S.B, KK = Object.keys(D.KOPPEN);
  const LY = { tY: "Жилийн дундаж T (изотерм)", t1: "1-р сарын T (изотерм)", t7: "7-р сарын T (изотерм)", p: "Жилийн хур (изохиет)", k: "Кёппений ангилал" };
  const REG = { world: ["Дэлхий", [-180, -58, 180, 80]], eur: ["Евразиа", [-15, 0, 150, 75]], afr: ["Африк", [-20, -36, 55, 38]], amr: ["Америк", [-170, -56, -30, 75]], aus: ["Австрали", [105, -48, 180, 0]] };
  const PB = [0, 100, 250, 500, 1000, 2000, 3000, 13000], PC = ["#8c510a", "#d8b365", "#f6e8c3", "#c7eae5", "#5ab4ac", "#2b8cbe", "#08306b"], PRGB = PC.map(h2r);
  const tFn = (v) => cmap("temp", clamp((v + 40) / 75, 0, 1)), pFn = (v) => PRGB[clamp(classOf(v, PB), 0, 6)];
  const st = { seed: seed0(), ins: [], kg: "", log: [] };
  let unk = 0, lay = null;
  const arr = () => (P.layer === "p" ? C.pY : P.layer === "t1" ? C.t1 : P.layer === "t7" ? C.t7 : C.tY);
  const kFn = (v, i, j) => { const k = C.kc[j * C.w + i]; return k ? h2r(KCOL[k] || "#cccccc") : [214, 232, 245]; };
  function isoL(levels) { const g = C.g(arr()), out = []; for (const cc of contours(g, levels)) for (const ln of cc.lines) out.push({ v: cc.level, p: ln.map(([x, y]) => [-180 + (x + 0.5) * 3, 90 - (y + 0.5) * 3]) });
    return out; }
  const levels = (lo, hi) => { if (P.layer === "p") return [100, 250, 500, 1000, 2000, 3000]; const iv = +P.iv, L0 = []; for (let v = Math.ceil(lo / iv) * iv; v <= hi; v += iv) L0.push(v); return L0; };
  const lfn = () => (P.layer === "k" ? kFn : P.layer === "p" ? pFn : tFn);
  // бөмбөрцөг
  let gIso = [];
  const Gb = G.globe({ r: S.gr, at: S.gat, tilt: 0, grid: true, paint(c, w, h) { const cv = rasterize(C.g(arr()), lfn(), { slot: "gcra-cl" }); c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, w, h);
    c.strokeStyle = "rgba(15,23,42,.7)"; c.lineWidth = w / 1200; for (const l of gIso) { c.beginPath(); l.p.forEach(([lo, la], q) => { const x = (lo + 180) / 360 * w, y = (90 - la) / 180 * h; if (q) c.lineTo(x, y);
      else c.moveTo(x, y); }); c.stroke(); } } });
  const mk = [0, 1, 2, 3].map(() => Gb.marker(0, 0, "#f59e0b", S.gr * 0.04));
  const scr = K.sculpt("gcra-scr", (s) => s.box(0.05, 0.9, 0.05, -0.22, 0, -0.17, "#e5e7eb").box(0.05, 0.9, 0.05, 0.22, 0, -0.17, "#e5e7eb").box(0.05, 0.9, 0.05, -0.22, 0, 0.17, "#e5e7eb")
    .box(0.05, 0.9, 0.05, 0.22, 0, 0.17, "#e5e7eb").box(0.62, 0.5, 0.48, 0, 0.9, 0, "#f8fafc").box(0.7, 0.05, 0.56, 0, 1.4, 0, "#e2e8f0").cyl(0.1, 0.1, 0.42, 0.62, 0, 0.1, "#94a3b8").cyl(0.11, 0.1, 0.03, 0.62, 0.42,
      0.1, "#475569"));
  K.put(scr, S.sm ? 2.6 : S.gat[0] + S.gr + 1.0, 0, S.sm ? 2.4 : 1.9, -0.4, S.sm ? 0.8 : 1); X.tag(scr, "Цаг уурын хайрцаг (термометр) ба хур тунадас хэмжигч");
  function repaint() { const g = C.g(arr()), s = gstats(g); gIso = P.layer === "k" ? [] : isoL(levels(s.min, s.max)); Gb.repaint(); }
  function place(Mp, x0, y0, w0, h0) {
    const R = [], items = st.ins.map((q) => STN[q]), bw = 132, bh = 86; let over = 0;
    for (const s of items) { const a = Mp.xy(s.at[0], s.at[1]); if (!a) { R.push(null); continue; } let best = null, bs = 1e9;
      const cand = P.place === "fix" ? [[18, -bh - 14]] : [[18, -bh - 14], [-bw - 18, -bh - 14], [18, 14], [-bw - 18, 14], [-bw / 2, -bh - 26], [-bw / 2, 26], [40, -bh / 2], [-bw - 40, -bh / 2]];
      for (const [dx, dy] of cand) { const r = [clamp(a[0] + dx, x0, x0 + w0 - bw), clamp(a[1] + dy, y0, y0 + h0 - bh), bw, bh]; let sc = 0; for (const o of R) if (o && rhit(r, o)) sc += 10;
        for (const t of items) { const b2 = Mp.xy(t.at[0], t.at[1]); if (b2 && rhit(r, [b2[0] - 6, b2[1] - 6, 12, 12])) sc += 3; } if (sc < bs) { bs = sc; best = r; } if (!sc) break; }
      R.push(best); }
    for (let a = 0; a < R.length; a++) for (let b = a + 1; b < R.length; b++) if (R[a] && R[b] && rhit(R[a], R[b])) over++;
    return { R, over, items };
  }
  function draw() {
    const c = BD.ctx, W = BD.cw, rg = REG[P.region]; bhead(BD, `Уур амьсгалын зураг — ${LY[P.layer]} · ${rg[0]}`);
    const mx0 = 12, my0 = 48, mw = 722, mh = 430, Mp = map2d(c, { x: mx0, y: my0, w: mw, h: mh, bbox: rg[1], pad: 2 }); Mp.bg("#d6e8f5"); Mp.raster(C.g(arr()), lfn(), 1, { smooth: P.layer !== "k" });
    for (const k of D.W.cont) for (const p of k.polys) Mp.poly(p, null, "rgba(15,23,42,.6)", 1);
    let nL = 0; const vs = []; for (let k = 0; k < C.N; k++) { const lo = -180 + (k % C.w + 0.5) * 3, la = 90 - (Math.floor(k / C.w) + 0.5) * 3;
      if (lo >= rg[1][0] && lo <= rg[1][2] && la >= rg[1][1] && la <= rg[1][3]) vs.push(arr()[k]); }
    const s = gstats(vs);
    if (P.layer !== "k") { const lv = levels(s.min, s.max); nL = lv.length; for (const l of isoL(lv)) { Mp.line(l.p, P.layer === "p" ? "#0c4a6e" : "#1f2937", 1.3); const m = l.p[l.p.length >> 1];
        if (l.p.length > 8 && m[0] > rg[1][0] && m[0] < rg[1][2] && m[1] > rg[1][1] && m[1] < rg[1][3]) Mp.text(m, nfK(l.v), { size: 11, color: "#0f172a" }); } }
    Mp.grat(P.region === "world" ? 30 : 15, { labels: true, color: "rgba(15,23,42,.18)", size: 10 });
    const L0 = place(Mp, mx0, my0, mw, mh);
    L0.items.forEach((sn, q) => { const r = L0.R[q], a = Mp.xy(sn.at[0], sn.at[1]); if (!r || !a) return; c.strokeStyle = "#0f172a"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(a[0], a[1]);
      c.lineTo(clamp(a[0], r[0], r[0] + r[2]), clamp(a[1], r[1], r[1] + r[3])); c.stroke(); climo(c, r, sn, sn.name); c.fillStyle = "#dc2626"; c.beginPath(); c.arc(a[0], a[1], 4.5, 0, 6.29); c.fill();
      if (P.rose) drawRose(c, a[0], a[1], 22, rose(sn.at[0], sn.at[1])); });
    if (L0.over) L0.R.forEach((r, q) => { if (r && L0.R.some((o, n) => n !== q && o && rhit(r, o))) { c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.setLineDash([7, 4]); c.strokeRect(r[0] - 2, r[1] - 2, r[2] + 4,
      r[3] + 4); c.setLineDash([]); } });
    c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; c.strokeRect(mx0, my0, mw, mh);
    // домог
    const ly = 496; if (P.layer === "k") { const pres = [...new Set(C.kc.filter((k, q) => k && vs.length && (() => { const lo = -180 + (q % C.w + 0.5) * 3, la = 90 - (Math.floor(q / C.w) + 0.5) * 3;
      return lo >= rg[1][0] && lo <= rg[1][2] && la >= rg[1][1] && la <= rg[1][3]; })()))].sort().slice(0, 24);
      pres.forEach((k, q) => { const x = mx0 + (q % 8) * 90, y = ly + Math.floor(q / 8) * 26; c.fillStyle = KCOL[k] || "#ccc"; c.fillRect(x, y, 22, 16); c.strokeStyle = "#475569"; c.strokeRect(x + 0.5, y + 0.5, 21,
        15); tx(c, k, x + 28, y + 8, { s: 12, w: 700 }); }); }
    else if (P.layer === "p") PC.forEach((col, q) => { const x = mx0 + q * 102; c.fillStyle = col; c.fillRect(x, ly, 96, 16); tx(c, q === 6 ? "> 3000" : `${PB[q]}–${PB[q + 1]}`, x + 48, ly + 30, { s: 11, w: 600,
      a: "center" }); })
    else GK.legendBar(c, (v) => tFn(v), -40, 35, mx0, ly, 520, 16, "°C", { s: 12 });
    if (P.layer !== "k") tx(c, `Шугамын тоо: ${nL}${P.layer === "p" ? "" : ` (интервал ${P.iv} °C)`} · ${nL >= 5 && nL <= 14 ? "уншигдахуйц" : nL < 5 ? "хэт цөөн" : "хэт олон"}`, mx0, 590, { s: 13, w: 700,
      c: nL >= 5 && nL <= 14 ? "#15803d" : "#b45309" });
    tx(c, `Климатограмм: ${st.ins.length} · давхцал: ${L0.over}`, mx0 + 420, 590, { s: 13, w: 700, c: L0.over ? "#b91c1c" : "#0f172a" });
    // үл мэдэгдэх станц
    const u = STN[unk]; tx(c, "Үл мэдэгдэх станц X", 748, 62, { s: 14, w: 800 }); climo(c, [748, 74, 264, 190], u, `X: ${nf(Math.abs(u.at[1]), 0)}° ${u.at[1] >= 0 ? "х.ө." : "ө.ө."}, ${nfK(u.elev)} м`);
    tx(c, st.kg ? `Таны хариу: ${st.kg}` : "Кёппений ангийг сонгоно уу", 748, 282, { s: 13, w: 700, c: "#334155" });
    const t12 = u.t, p12 = u.p; let y = 310; for (const [t, v] of [["Хамгийн хүйтэн сар", nf(Math.min(...t12), 1) + " °C"], ["Хамгийн дулаан сар", nf(Math.max(...t12), 1) + " °C"], ["Жилийн хур",
      nfK(sum(p12)) + " мм"],
      ["Хамгийн хуурай сар", nfK(Math.min(...p12)) + " мм"], ["Хуурай сар (P < 2T)", String(t12.filter((v, m) => p12[m] < 2 * v).length)]]) { tx(c, t, 748, y, { s: 12, w: 600, c: "#475569" }); tx(c, v, 1012, y,
        { s: 12, w: 800, a: "right" }); y += 21; }
    lay = { nL, over: L0.over }; bnote(BD, "Загварчилсан уур амьсгал 3° (ойролцоо); салхины сарнай — сургалтын бүдүүвч");
  }
  function chartStn() { const s = STN[clamp(Math.round(+P.stn), 0, STN.length - 1)]; X.plotSet(0, s.t.map((v, m) => [m + 1, v])); X.plotSet(1, s.p.map((v, m) => [m + 1, +(v / 2).toFixed(1)])); }
  function markers() { mk.forEach((m, q) => { const s = STN[st.ins[q]]; m.visible = !!s; if (s) m.position.copy(Gb.ll(s.at[1], s.at[0], 1.03)); }); const r = REG[P.region][1]; gface(Gb, (r[0] + r[2]) / 2,
    (r[1] + r[3]) / 2); }
  function score() {
    const Lg = st.log, kn = D.koppen(STN[unk].t, STN[unk].p, STN[unk].at[1]).code, c1 = Lg.some((r) => r[0] !== "k" && r[0] !== "p" && r[2] >= 5 && r[2] <= 14), c2 = Lg.some((r) => r[3] >= 3 && r[4] === 0);
    const c3 = st.kg === kn, c3b = !c3 && st.kg && st.kg[0] === kn[0], c4 = Lg.some((r) => r[5] && r[3] >= 1), c5 = new Set(Lg.map((r) => r[0])).size >= 3;
    const s = (c1 ? 20 : 0) + (c2 ? 25 : 0) + (c3 ? 25 : c3b ? 12 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${s}/100</b><br>${ok(c1)} Изотермийн интервалыг уншигдахуйц (5–14 шугам) сонгосон (20)<br>${ok(c2)} ≥ 3 климатограммыг давхцалгүй байрлуулсан (25)` +
      `<br>${ok(c3)} Станц X-ийн Кёппений анги: таны ${st.kg || "—"}, үнэн ${kn} — ${D.KOPPEN[kn] || ""} (${STN[unk].name})${c3b ? " (бүлэг зөв, 12)" : ""} (25)` +
      `<br>${ok(c4)} Салхины сарнайг зураг дээр нэмсэн (15)<br>${ok(c5)} ${new Set(Lg.map((r) => r[0])).size} давхаргын зураг бүртгэсэн (≥ 3, 15)` +
      `<br>Лавлах: Кёппен — A: хүйтэн сар ≥ 18 °C, C/D хил −3 °C, E: дулаан сар < 10 °C, B — хуурайшлын босго.`);
    X.step(5);
  }
  return {
    title: "Уур амьсгалын зураг: изотерм, изохиет, Кёппен, климатограмм",
    goal: "Уур амьсгалын зургийг <b>зохиох</b>: изотермийн интервалыг уншигдахуйц сонгох, изохиет ба <b>Кёппений өнгө</b>-ийг харьцуулах, <b>климатограмм</b> ба салхины сарнайг станц дээр " +
      "давхцалгүй байрлуулах; нэр нь нууцлагдсан станцын Кёппений ангийг климатограммаас тодорхойлох.",
    kit: ["Бөмбөрцөг (сонгосон давхарга)", "Уур амьсгалын загвар 3° тор (ойролцоо)", "25 станцын норм (D.STN)", "Кёппен–Гейгерийн ангилал", "Цаг уурын хайрцаг, хур хэмжигч"],
    theory: "<b>Изотерм</b> — ижил температурын шугам, <b>изохиет</b> — ижил хур тунадасны шугам. Интервал хэт бага бол шугам нийлж уншигдахгүй, хэт их бол хэв шинж алдагдана.<br>" +
      "<b>Климатограмм (Уолтер–Лит):</b> T (°C) ба P/2 (мм) нэг тэнхлэгт — P &lt; 2T сар хуурай (Госсений дүрэм).<br>" +
      "<b>Кёппен:</b> A — халуун чийглэг (хамгийн хүйтэн сар ≥ 18 °C), B — хуурай (P &lt; босго), C — сэрүүн (−3…18 °C), D — эх газрын (хүйтэн сар &lt; −3 °C, дулаан сар ≥ 10 °C), " +
      "E — туйлын (дулаан сар &lt; 10 °C); 2-р үсэг: f — жигд чийглэг, w — өвөл хуурай, s — зун хуурай, W/S — цөл/хээр; 3-р үсэг: a/b/c/d — зуны дулаан.",
    safety: "Компьютерийн ажил. Загварын тор 3° — уулархаг нутагт станцын утгаас зөрнө (ойролцоо); салхины сарнай бүдүүвч.",
    steps: ["Давхарга, мужийг сонгоод изотермийн интервалыг 5–14 шугамтай болгоно.", "Станц сонгоод «Климатограмм нэмэх» — 3-аас олныг давхцалгүй байрлуулна.", "Салхины сарнайг асааж бүртгэнэ.",
      "Станц X-ийн климатограммаар Кёппений ангийг сонгоод «Кёппен тодорхойлох».", "Өөр давхаргуудыг (изохиет, Кёппен) бүртгэнэ.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "layer", n: "Давхарга", opts: Object.keys(LY).map((k) => [k, LY[k]]), v: "tY" },
      { k: "region", n: "Муж", opts: Object.keys(REG).map((k) => [k, REG[k][0]]), v: "world" },
      { k: "iv", n: "Изотермийн интервал", opts: [[2, "2 °C"], [5, "5 °C"], [10, "10 °C"]], v: 2 },
      { k: "stn", n: "Станц", opts: STN.map((s, q) => [q, s.name]), v: 0 },
      { k: "place", n: "Климатограммын байрлал", opts: [["auto", "Автомат (давхцалгүй)"], ["fix", "Үргэлж баруун дээд"]], v: "fix" },
      { k: "rose", n: "Салхины сарнай", bool: true, v: false },
      { k: "kg", n: "Станц X: Кёппен", opts: KK.map((k) => [k, `${k} — ${D.KOPPEN[k]}`]), v: KK[0] },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "add", n: "Климатограмм нэмэх", icon: "plus" }, { k: "rem", n: "Сүүлийнхийг хасах", icon: "x" },
      { k: "kpn", n: "Кёппен тодорхойлох", icon: "check" }, { k: "new", n: "Шинэ станц X", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Сар", y: "T, °C · P/2, мм", type: "both", xr: [1, 12], series: [{ n: "T, °C", c: "#dc2626" }, { n: "P/2, мм", c: "#2563eb" }] },
    cols: ["Давхарга", "Муж", "Шугам", "Климатограмм", "Давхцал", "Сарнай", "Кёппен (X)"],
    view: S.view,
    reset() { st.seed = seed0(); st.ins = []; st.kg = ""; st.log = []; unk = Math.floor(rx(st.seed)() * STN.length); X.clearRows(); X.result(null); repaint(); markers(); draw(); chartStn(); },
    onParam(k) {
      if (k === "layer" || k === "iv") { repaint(); draw(); X.step(k === "iv" ? 0 : 4); }
      else if (k === "region") { markers(); draw(); X.step(0); }
      else if (k === "stn") chartStn();
      else if (k === "place" || k === "rose") { draw(); X.step(k === "rose" ? 2 : 1); }
    },
    onAction(k) {
      if (k === "rec") { X.row([LY[P.layer], REG[P.region][0], P.layer === "k" ? "—" : lay.nL, st.ins.length, lay.over, P.rose ? "тийм" : "үгүй", st.kg || "—"]);
        st.log.push([P.layer, P.region, lay.nL, st.ins.length, lay.over, P.rose ? 1 : 0]); if (st.log.length > 40) st.log.shift(); X.note("Бүртгэв"); if (P.rose) X.step(2); }
      else if (k === "add") { const q = clamp(Math.round(+P.stn), 0, STN.length - 1); if (st.ins.includes(q)) { X.note("Энэ станц аль хэдийн нэмэгдсэн", true); return;
        } if (st.ins.length >= 4) { X.note("Хамгийн ихдээ 4 климатограмм", true); return; }
        st.ins.push(q); markers(); draw(); chartStn(); X.step(1); }
      else if (k === "rem") { st.ins.pop(); markers(); draw(); }
      else if (k === "kpn") { st.kg = P.kg; draw(); X.note(`Станц X: ${st.kg} гэж тодорхойлов`); X.step(3); }
      else if (k === "new") { st.seed = seed0(); unk = Math.floor(rx(st.seed)() * STN.length); st.kg = ""; draw(); X.note("Шинэ үл мэдэгдэх станц"); }
      else if (k === "chk") score();
    },
    read: () => { const s = STN[clamp(Math.round(+P.stn), 0, STN.length - 1)]; return [["Станц", s.name], ["Жилийн дундаж T", nf(sum(s.t) / 12, 1), "°C"], ["Жилийн хур", nfK(sum(s.p)), "мм"],
      ["Кёппен (станц)", D.koppen(s.t, s.p, s.at[1]).code], ["Изошугамын тоо", lay ? String(lay.nL) : "—"], ["Климатограмм / давхцал", `${st.ins.length} / ${lay ? lay.over : 0}`], ["Станц X: хариу", st.kg || "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, ins: st.ins, kg: st.kg, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; unk = Math.floor(rx(st.seed)() * STN.length);
      st.ins = (Array.isArray(s.ins) ? [...new Set(s.ins)] : []).filter((q) => Number.isInteger(q) && q >= 0 && q < STN.length).slice(0, 4); st.kg = oneOf(s.kg, KK.concat([""]), "");
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 6).map((r) => [oneOf(r[0], Object.keys(LY), "tY"), oneOf(r[1], Object.keys(REG), "world"), intIn(r[2], 0, 200,
        0),
        intIn(r[3], 0, 4, 0), intIn(r[4], 0, 10, 0), r[5] ? 1 : 0]);
      repaint(); markers(); draw(); chartStn();
    },
    dispose() {},
  };
};

/* ======================= hypso — гипсометрийн өнгөний шатлал, ангиллын интервал ======================= */
M.hypso = (X, K, B, G, D) => {
  if (!D) throw new Error("gcra: SGGeoData алга");
  const P = X.p, S = stage(X, K, G, "Өндөршлийн зураг"), BD = S.B, mb = mnBase(D), W0 = wdem(D);
  const MTH = { eq: "Тэнцүү интервал", quant: "Квантиль (тэнцүү тоо)", jenks: "Natural breaks (Женкс)", std: "Стандарт шатлал" };
  const PALS = { nat: ["Натурал (ногоон → бор → цагаан)", ["#3f9b4f", "#8cc66d", "#e6e29a", "#e0b96a", "#c98d4a", "#a3623a", "#8a5a4a", "#f4f4f4"]],
    spec: ["Хиймэл (спектр)", ["#5e3c99", "#2b83ba", "#abdda4", "#ffffbf", "#fdae61", "#d7191c"]], mono: ["Нэг өнгөний шатлал", ["#fff7ec", "#fdd49e", "#fc8d59", "#b30000", "#4a0f0f"]] };
  const STDB = [0, 200, 500, 1000, 1500, 2000, 3000, 4000, 5000, 6000, 9000];
  const st = { seed: seed0(), log: [] };
  let R = null, T3 = null, tKey = "", CT = null, cur = null;
  // мужийн өгөгдөл: g (NaN — хамаарахгүй), утгууд (хуурай газар) + жин (cos φ), гипсографын муруй
  function region() {
    if (R && R.k === P.region) return R; const mn = P.region === "mn", g = mn ? mb.g : W0.g, vals = [], wts = [], all = [], aw = [];
    for (let j = 0; j < g.h; j++) { const lat = g.bbox[3] - (j + 0.5) * (g.bbox[3] - g.bbox[1]) / g.h, cw = Math.cos(lat * D2R);
      for (let i = 0; i < g.w; i++) { const z = g.a[j * g.w + i]; if (z !== z) continue; all.push(z); aw.push(cw); if (mn || z > 0) { vals.push(z); wts.push(cw); } } }
    const curve = (v, w) => { const o = v.map((z, q) => [z, w[q]]).sort((a, b) => b[0] - a[0]), tw = sum(w); let c = 0; const out = []; let nx = 0;
      for (const [z, ww] of o) { c += ww; const p = c / tw * 100; if (p >= nx) { out.push([+p.toFixed(2), Math.round(z)]); nx += 1; } } return out; };
    const wmed = (() => { const o = vals.map((z, q) => [z, wts[q]]).sort((a, b) => a[0] - b[0]), tw = sum(wts); let c = 0; for (const [z, ww] of o) { c += ww; if (c >= tw / 2) return z; } return NaN; })();
    const s = gstats(vals); let lw = 0; for (let q = 0; q < all.length; q++) if (all[q] > 0) lw += aw[q];
    return (R = { k: P.region, mn, g, vals, wts, s, med: wmed, curve: curve(all, aw), land: lw / (sum(aw) || 1) * 100, hs: mn ? hillshade(mb.v, { z: 30 }) : W0.hs, cs: new Map() });
  }
  function breaks() {
    const r = region(), k = Math.round(+P.k), m = P.method, key = m + "|" + k; let br = r.cs.get(key); if (br) return br;
    if (m === "std") { br = [r.s.min].concat(STDB.filter((b) => b > r.s.min && b < r.s.max)).concat([r.s.max]); } else br = classify(r.vals, k, m);
    br = br.map((b) => Math.round(b)); for (let q = 1; q < br.length; q++) if (br[q] <= br[q - 1]) br[q] = br[q - 1] + 1; r.cs.set(key, br); return br;
  }
  function gvf(br) { const r = region(), n = br.length - 1, sm = new Float64Array(n), cnt = new Float64Array(n), ar = new Float64Array(n); let mu = 0, tw = 0;
    r.vals.forEach((z, q) => { const w = r.wts[q], c = clamp(classOf(z, br), 0, n - 1); sm[c] += z * w; cnt[c] += w; mu += z * w; tw += w; }); mu /= tw || 1;
    let sdam = 0, sdcm = 0; r.vals.forEach((z, q) => { const w = r.wts[q], c = clamp(classOf(z, br), 0, n - 1); sdam += w * (z - mu) ** 2; sdcm += w * (z - sm[c] / (cnt[c] || 1)) ** 2; });
    for (let c = 0; c < n; c++) ar[c] = cnt[c] / (tw || 1) * 100; return { gvf: sdam > 0 ? 1 - sdcm / sdam : 0, ar: Array.from(ar) }; }
  const pal = () => ramp(PALS[P.pal][1]);
  function colFn(br) { const r = region(), n = br.length - 1, f = pal(), C = Array.from({ length: n }, (_, q) => f(n > 1 ? q / (n - 1) : 0.5));
    return { C, fn: (z, i, j) => { const k = j * r.g.w + i, v = r.g.a[k]; if (v !== v) return [150, 146, 138]; if (!r.mn && v <= 0) return mixRGB([158, 202, 225], [8, 48, 107], clamp(-v / 6000, 0, 1));
      return C[clamp(classOf(v, br), 0, n - 1)]; } }; }
  function build3d() {
    const r = region(), key = P.region + "|" + P.hx; if (T3 && key === tKey) return; T3?.dispose(); CT = null; tKey = key;
    T3 = G.terrain(r.mn ? mb.v : r.g, { size: S.size, hx: (r.mn ? 40 : 150) * +P.hx, at: S.at, color: () => [200, 200, 200], sea: r.mn ? null : 0, lift: 0.06,
      tag: r.mn ? "Монгол орны рельеф (ойролцоо DEM)" : "Дэлхийн рельеф (1°, ойролцоо)" });
  }
  function apply() {
    const r = region(), br = breaks(), cf = colFn(br), G0 = gvf(br); build3d(); T3.shade(!!P.shade); T3.recolor(cf.fn);
    if (P.iso) { const ls = []; for (const c of contours(r.mn ? mb.g : r.g, br.slice(1, -1))) for (const l of c.lines) ls.push(l); if (CT) CT.set(ls); else CT = T3.segs(ls, "#3b2a1a", { op: 0.75, lift: 0.02 });
      CT.mesh.visible = true; }
    else if (CT) CT.mesh.visible = false;
    cur = { br, cf, gvf: G0.gvf, ar: G0.ar }; X.chartCfg({ lines: br.slice(1, -1).map((b) => ({ y: b, c: "#94a3b8" })).concat([{ y: Math.round(+P.med), n: "Таны медиан", c: "#dc2626" }]) });
    X.plotSet(0, r.curve); draw();
  }
  function draw() {
    const r = region(), c = BD.ctx, W = BD.cw, { br, cf } = cur, n = br.length - 1; bhead(BD, `Өндөршлийн зураг — ${MTH[P.method]}, ${n} анги · ${r.mn ? "Монгол" : "Дэлхий"}`);
    const Mp = map2d(c, { x: 12, y: 48, w: 680, h: 372, bbox: r.mn ? MNB : [-180, -60, 180, 84], pad: 2 }); Mp.bg(r.mn ? "#e7e5df" : "#9ecae1");
    const sh = !!P.shade, A = r.hs.a, gw = r.g.w; Mp.raster(r.g, (v, i, j) => { const col = cf.fn(v, i, j), f = sh && (r.mn || v > 0) ? clamp(0.55 + 0.6 * A[j * gw + i], 0.45, 1.15) : 1; return [col[0] * f, col[1] * f,
      col[2] * f]; }, 1, { smooth: !r.mn });
    if (P.iso) for (const cc of contours(r.g, br.slice(1, -1))) for (const l of cc.lines) Mp.line(l.map(([x, y]) => D.gridLL(r.g, x, y)), "rgba(59,42,26,.8)", 1);
    if (r.mn) Mp.poly(D.MN.outline, null, "#7f1d1d", 2.4); else for (const k of D.W.cont) for (const p of k.polys) Mp.poly(p, null, "rgba(15,23,42,.45)", 0.8);
    c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; c.strokeRect(12, 48, 680, 372);
    // домог: анги, талбайн хувь
    const xr = 712; tx(c, "Өндөр, м · талбай, %", xr, 62, { s: 14, w: 800 }); const lh = Math.min(30, 300 / n);
    for (let q = n - 1, y = 80; q >= 0; q--, y += lh) { c.fillStyle = r2h(cf.C[q]); c.fillRect(xr, y, 34, lh - 4); c.strokeStyle = "#64748b"; c.strokeRect(xr + 0.5, y + 0.5, 33, lh - 5);
      tx(c, `${nfK(br[q])}…${nfK(br[q + 1])}`.replace(/-/g, "−"), xr + 42, y + lh / 2 - 2, { s: 12, w: 600, max: 150 }); const bw = cur.ar[q] / 100 * 110; c.fillStyle = "#64748b"; c.fillRect(xr + 196, y + 3, bw,
        lh - 10);
      tx(c, nf(cur.ar[q], 1), xr + 200 + bw, y + lh / 2 - 2, { s: 11, w: 700 }); }
    tx(c, `GVF = ${nf(cur.gvf, 3)}`, xr, 400, { s: 16, w: 800, c: "#1d4ed8" });
    // гистограм + хил
    const hx0 = 12, hy0 = 446, hw = 680, hh = 150, nb = 60, lo = r.s.min, hi = r.s.max, hb = new Float64Array(nb); r.vals.forEach((z, q) => { hb[clamp(Math.floor((z - lo) / ((hi - lo) || 1) * nb), 0,
      nb - 1)] += r.wts[q]; });
    const hm = Math.max(...hb) || 1; tx(c, "Өндрийн гистограм ба ангиллын хил", hx0, hy0 - 12, { s: 13, w: 800 });
    for (let b = 0; b < nb; b++) { const z = lo + (b + 0.5) / nb * (hi - lo), q = clamp(classOf(z, br), 0, n - 1); c.fillStyle = r2h(cf.C[q]); const h = hb[b] / hm * hh; c.fillRect(hx0 + b * hw / nb, hy0 + hh - h,
      hw / nb - 1, h); }
    c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; for (const b of br.slice(1, -1)) { const x = hx0 + (b - lo) / ((hi - lo) || 1) * hw; c.beginPath(); c.moveTo(x, hy0 - 2); c.lineTo(x, hy0 + hh); c.stroke(); }
    c.strokeRect(hx0, hy0, hw, hh); tx(c, nfK(lo) + " м", hx0, hy0 + hh + 10, { s: 11, w: 600 }); tx(c, nfK(hi) + " м", hx0 + hw, hy0 + hh + 10, { s: 11, w: 600, a: "right" });
    let y = 440; for (const [t, v] of [["Медиан (уншсан)", nfK(+P.med) + " м"], ["Өнгө", PALS[P.pal][0]], ["Сүүдэр / өндрийн шугам",
      `${P.shade ? "тийм" : "үгүй"} / ${P.iso ? "тийм" : "үгүй"}`]].concat(r.mn ? [] : [["Хуурай газар (муруйгаас)", nf(r.land, 1) + " %"]])) {
      tx(c, t, xr, y, { s: 12, w: 600, c: "#475569" }); tx(c, v, W - 12, y + 18, { s: 13, w: 800, a: "right", max: 290 }); y += 42; }
    bnote(BD, r.mn ? "DEM ойролцоо (D.MN.dem) · " + NOTE : "Дэлхийн DEM 1° (ойролцоо) · хиймэл ангилал зөвхөн хуурай газарт");
  }
  function score() {
    const Lg = st.log, by = new Map(); Lg.forEach((r) => { const k = r[0] + "|" + r[2]; (by.get(k) || by.set(k, new Map()).get(k)).set(r[1], r[3]); });
    const g3 = [...by.entries()].find(([, m]) => m.size >= 3), pals = new Set(Lg.map((r) => r[4])), c1 = !!g3, c2 = pals.has("nat") && (pals.has("spec") || pals.has("mono"));
    const c3 = Lg.some((r) => Math.abs(r[6] - r[7]) <= Math.max(100, Math.abs(r[7]) * 0.05)), c4 = Lg.some((r) => r[5] === 1), c5 = new Set(Lg.map((r) => r[0])).size >= 2;
    const s = (c1 ? 30 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 15 : 0);
    const t1 = g3 ? " — " + [...g3[1]].sort((a, b) => b[1] - a[1]).map(([m, v]) => `${MTH[m]}: GVF ${nf(v, 3)}`).join(", ") : "";
    X.result(`<b>Дүгнэлт — ${s}/100</b><br>${ok(c1)} Нэг муж, нэг ангийн тоонд 3-аас олон аргыг харьцуулсан (30)${t1}<br>${ok(c2)} Натурал ба хиймэл/нэг өнгөний шатлалыг харьцуулсан (15)` +
      `<br>${ok(c3)} Гипсографын муруйгаас медиан өндрийг ±100 м (эсвэл 5 %) нарийвчлалтай уншсан (20)<br>${ok(c4)} Сүүдэржүүлэлт ба өндрийн шугамыг хослуулсан (20)<br>${ok(c5)} Хоёр мужийн зураг бүртгэсэн (15)` +
      `<br>Лавлах: дэлхийн хуурай газар ≈ 29 %, хуурай газрын дундаж өндөр ≈ 840 м, далайн дундаж гүн ≈ −3 700 м; Монголын дундаж өндөр ≈ 1 580 м.`);
    X.step(5);
  }
  return {
    title: "Өндөршлийн зураг: гипсометрийн шатлал, ангиллын арга, сүүдэржүүлэлт",
    goal: "Нэг DEM-ийг <b>тэнцүү интервал, квантиль, natural breaks (Женкс), стандарт шатлал</b>-аар ангилж зураг хэрхэн өөрчлөгдөхийг харьцуулах (GVF, ангийн талбай); <b>натурал ба хиймэл</b> " +
      "өнгө, <b>сүүдэржүүлэлт + өндрийн шугам</b> хослуулж өндөршлийн зураг зохиох; <b>гипсографын муруй</b>-аас медиан өндөр уншиж шалгах.",
    kit: ["3D рельеф: Монгол (D.MN.dem) эсвэл дэлхий (1°)", "4 ангиллын арга, 3–9 анги", "3 өнгөний шатлал", "Сүүдэржүүлэлт (азимут 315°, 45°)", "Гистограм, гипсографын муруй"],
    theory: "<b>Тэнцүү интервал:</b> (max − min)/k — ойлгомжтой, гэхдээ ихэнх талбай 1–2 ангид орж болно. <b>Квантиль:</b> анги бүрт ижил талбай — зураг «тэгш», хил нь санамсаргүй тоо.<br>" +
      "<b>Natural breaks (Женкс):</b> ангийн доторх дисперсийг багасгана; <b>GVF</b> = 1 − SDCM/SDAM (1-д ойр — сайн). <b>Стандарт шатлал</b> (0, 200, 500, 1000, 1500, 2000, 3000 м …) — " +
      "атлас хооронд харьцуулах боломжтой.<br><b>Натурал өнгө:</b> ногоон (нам) → шар → бор → цагаан (өндөр) — уламжлалт, ойлгомжтой («ногоон = ургамал» гэж буруу ойлгогдож болно); хиймэл спектр — " +
      "ялгаа тод, гэхдээ уншихад домог шаардана.<br><b>Гипсографын муруй:</b> z-ээс өндөр талбайн хуримтлагдсан хувь (cos φ жинтэй).",
    safety: "Компьютерийн ажил. DEM нь бүдүүвч (ойролцоо): өндрийн утга, хувь сургалтын.",
    steps: ["Мужийг сонгож, ангиллын аргыг солин GVF, ангийн талбайг харьцуулна.", "Арга бүрд «Бүртгэх» (ижил ангийн тоогоор).", "Өнгийг натурал ↔ хиймэл ↔ нэг өнгө болгон сольж бүртгэнэ.",
      "Сүүдэржүүлэлт ба өндрийн шугамыг хослуулна.", "Гипсографын муруйгаас медиан өндрийг уншиж гулсуураар оруулаад бүртгэнэ.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "region", n: "Муж", opts: [["mn", "Монгол"], ["world", "Дэлхий"]], v: "mn" },
      { k: "method", n: "Ангиллын арга", opts: Object.keys(MTH).map((k) => [k, MTH[k]]), v: "eq" },
      { k: "k", n: "Ангийн тоо", min: 3, max: 9, step: 1, v: 6 },
      { k: "pal", n: "Өнгө", opts: Object.keys(PALS).map((k) => [k, PALS[k][0]]), v: "nat" },
      { k: "shade", n: "Сүүдэржүүлэлт", bool: true, v: true },
      { k: "iso", n: "Өндрийн шугам (ангийн хилээр)", bool: true, v: false },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 3, step: 0.5, v: 1.5 },
      { k: "med", n: "Медиан өндөр (муруйгаас уншсан)", u: "м", min: 0, max: 3000, step: 10, v: 1000 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хуримтлагдсан талбай (z-ээс өндөр), %", y: "Өндөр, м", type: "line", xr: [0, 100], series: [{ n: "Гипсографын муруй", c: "#92400e" }] },
    cols: ["Муж", "Арга", "Анги", "GVF", "Бага анги, %", "Их анги, %", "Өнгө", "Сүүдэр + шугам", "Медиан: уншсан / үнэн, м"],
    view: S.view,
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); apply(); },
    onParam(k) {
      if (k === "med") { X.chartCfg({ lines: cur.br.slice(1, -1).map((b) => ({ y: b, c: "#94a3b8" })).concat([{ y: Math.round(+P.med), n: "Таны медиан", c: "#dc2626" }]) }); X.plotSet(0, region().curve); draw();
        X.step(4); }
      else { apply(); X.step(k === "method" || k === "k" || k === "region" ? 0 : k === "pal" ? 2 : k === "shade" || k === "iso" ? 3 : 0); }
    },
    onAction(k) {
      if (k === "rec") { const r = region(), mn = Math.min(...cur.ar), mx = Math.max(...cur.ar), both = P.shade && P.iso ? 1 : 0;
        X.row([r.mn ? "Монгол" : "Дэлхий", MTH[P.method], cur.br.length - 1, nf(cur.gvf, 3), nf(mn, 1), nf(mx, 1), PALS[P.pal][0], both ? "тийм" : "үгүй", `${nfK(+P.med)} / ${nfK(r.med)}`]);
        st.log.push([P.region, P.method, cur.br.length - 1, +cur.gvf.toFixed(4), P.pal, both, Math.round(+P.med), Math.round(r.med)]); if (st.log.length > 50) st.log.shift();
        X.note(`Бүртгэв: ${MTH[P.method]} — GVF ${nf(cur.gvf, 3)}`); X.step(1); }
      else if (k === "chk") score();
    },
    read: () => { const r = region(); return [["Анги", String(cur ? cur.br.length - 1 : 0)], ["GVF", nf(cur?.gvf, 3)], ["Хамгийн бага анги", nf(cur ? Math.min(...cur.ar) : NaN, 1), "%"],
      ["Хамгийн их анги", nf(cur ? Math.max(...cur.ar) : NaN, 1), "%"], ["Дундаж өндөр", nfK(r.s.mean), "м"], ["Өндрийн муж", `${nfK(r.s.min)} … ${nfK(r.s.max)}`, "м"], ["Таны медиан", nfK(+P.med), "м"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-50) : []).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [oneOf(r[0], ["mn", "world"], "mn"), oneOf(r[1], Object.keys(MTH), "eq"), intIn(r[2], 1, 12, 6),
        num(r[3], -1, 1, 0), oneOf(r[4], Object.keys(PALS), "nat"), r[5] ? 1 : 0, num(r[6], -1e4, 1e4, 0), num(r[7], -1e4, 1e4, 0)]);
      apply();
    },
    dispose() {},
  };
};

GK.engine("gcra", M);
})();
