/* surgalt.mn — лабораторийн хөдөлгүүр «gcrb»: газрын зураг зүй — СЭДЭВЧИЛСЭН ЗУРАГ ЗОХИОХ (SGGeoKit дээр). Бүх горим нэг зохиомол бүс нутаг дээр:
   seed-ээр үүсгэсэн 19.2 × 12 км хөндий (DEM 129 × 81 нүд, 150 м), гол мөрөн (D8, Стралер), далантай нуур, 8 суурин (баг), зам, газар ашиглалт, ургамал, хүн ам.
   veg   — ургамлын зураг: талбайн дээжийн квадрат (зүйлийн бүрэлдэхүүн, бүрхэц) → бүлгэмдэл, хил (Тиссен ↔ орчны төсөө), өнгө + хээ/тэмдэгт, NDVI-ээс бүрхэц (FVC).
   hydro — ус зүйн зураг: голын шугамын өргөн (эрэмбэ / зарцуулга), сав газар ба ус хагалбар, нуурын изобат, усны цэгийн тэмдэг, голын нэрийг урсгалын дагуу.
   pop   — хүн амын зураг: хороплет, цэгэн (1 цэг = N хүн), пропорциональ тойрог (√P, Фланнери), дасиметр (газар ашиглалтаар дахин хуваарилах) — алдааг харьцуулах.
   econ  — эдийн засгийн зураг: бүс бүр дээр бялуу/багана диаграмм, салбарын бүтэц, аж ахуйн нэгжийн тэмдэгт, бүтээгдэхүүний урсгал, давхцлыг арилгах.
   trans — тээврийн зураг: замын ангиллын шугамын тэмдэг (хүрээтэй), ерөнхийлөлт (Дуглас–Пойкер), ачааны урсгал, изохрон, схем (метро, 45°).
   iso   — изошугамын зураг: станцын утгаас изошугамыг гараар татах (ирмэгийн шугаман интерполяц), дүрэм (огтлолцохгүй), интервал ≥ RMSE, автоматтай тулгах.
   atlas — атлас: 6 хуудасны нэгдсэн масштаб, домог, тэмдэг, суурь, дараалал, индекс тор, агуулга — уялдааг шалгах.
   Тоон утга (хүн ам, эдийн засаг, ачаа, NDVI, хурд) — сургалтын, зохиомол бүс нутаг. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T3 = window.THREE; if (!KIT || !BIZ || !T3) return;
const { clamp, nf, nfi, pack, seed0, tx, rng } = KIT, { hash } = BIZ;
const { terrain, grid, gclone, gstats, hillshade, slope, aspect, fill, d8, acc, streams, strahler, basin, snapPour, contours, interp, delaunay, cvRmse, costDist, edt, noise,
  lut, cmap, cmapHex, r2h, legendBar, rasterize, D8 } = GK;

/* ======================= нийтлэг ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const NW = 129, NH = 81, CELL = 150, CA = CELL * CELL / 1e6, NN = NW * NH; // нүд 150 м → 19.2 × 12 км, нүдний талбай 0.0225 км²
const GRD = grid(NW, NH, 0, CELL), RC = new Map();
const TNM = ["Баянбулаг", "Хужирт", "Улаанхад", "Цагаандэл", "Шивээт", "Бургастай", "Модот", "Хармагтай", "Өлзийт", "Сайхан", "Тахилт", "Хөндийт"];
const RNM = ["Баян гол", "Хар ус", "Шивээтийн гол", "Бургастын гол", "Хүйтний гол", "Цагаан гол"], LKN = ["Хөх нуур", "Цагаан нуур", "Хар нуур", "Шавартай нуур"];
const kij = (k) => [k % NW, (k / NW) | 0];
const nbr = (k, d) => { const i = k % NW + D8[d][0], j = ((k / NW) | 0) + D8[d][1]; return i < 0 || j < 0 || i >= NW || j >= NH ? -1 : j * NW + i; };
function maskG(m) { const g = grid(NW, NH, 0, CELL); for (let k = 0; k < NN; k++) g.a[k] = m[k] ? 1 : 0; return g; }
const lines0 = (g, lv) => { const o = []; for (const c of contours(g, lv)) for (const l of c.lines) o.push(l); return o; };
// өртгийн гадаргаас эх үүсвэр рүү хамгийн эгц уруудах зам (Дийкстрагийн зай буурах чиглэлээр)
function descend(C, k) { const out = [k]; let cur = k; for (let s = 0; s < 900; s++) { const v = C.a[cur]; if (!(v > 0)) break; let b = -1, bv = v;
  for (let d = 0; d < 8; d++) { const q = nbr(cur, d); if (q < 0) continue; const x = C.a[q]; if (x === x && x < bv) { bv = x; b = q; } } if (b < 0) break; out.push(b); cur = b; } return out; }
const pathLen = (p) => { let s = 0; for (let q = 1; q < p.length; q++) { const a = p[q - 1], b = p[q]; s += a % NW !== b % NW && ((a / NW) | 0) !== ((b / NW) | 0) ? 1.4142 : 1; } return s * CELL / 1000; };
function chaikin(p, it = 2) { for (let r = 0; r < it && p.length > 2; r++) { const o = [p[0]]; for (let q = 0; q < p.length - 1; q++) { const a = p[q], b = p[q + 1];
  o.push(a.map((v, m) => v * 0.75 + b[m] * 0.25), a.map((v, m) => v * 0.25 + b[m] * 0.75)); } o.push(p[p.length - 1]); p = o; } return p; }
function segD(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1) : 0; return Math.hypot(p[0] - a[0] - dx * t,
  p[1] - a[1] - dy * t); }
const lineD = (p, l) => { let d = Infinity; for (let q = 1; q < l.length; q++) d = Math.min(d, segD(p, l[q - 1], l[q])); return d; };
function segX(a, b, c, d) { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-12) return false;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1; }
// Дуглас–Пойкер (eps — нүдээр)
function dp(p, eps) { if (p.length < 3 || !(eps > 0)) return p; const kp = new Uint8Array(p.length), stk = [[0, p.length - 1]]; kp[0] = kp[p.length - 1] = 1;
  while (stk.length) { const [a, b] = stk.pop(); let md = -1, mi = -1; for (let q = a + 1; q < b; q++) { const d = segD(p[q], p[a], p[b]); if (d > md) { md = d; mi = q; } }
    if (md > eps) { kp[mi] = 1; stk.push([a, mi], [mi, b]); } }
  return p.filter((_, q) => kp[q]); }
const hexRGB = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const plen = (p) => { let s = 0; for (let q = 1; q < p.length; q++) s += Math.hypot(p[q][0] - p[q - 1][0], p[q][1] - p[q - 1][1]); return s; };

/* ---------- зохиомол бүс нутаг (seed-ээр, кэштэй) ---------- */
// ургамлын бүлгэмдэл (бодит үнэн), NDVI-ийн суурь утга (7-р сар, сургалтын)
const VG = [
  { n: "Хуш-шинэсэн ой", c: "#1f5f3a", pt: "tri", sp: ["Сибирь хуш", "Сибирь шинэс", "Ногоон хөвд"] },
  { n: "Шинэс-хусан ой", c: "#4c9a52", pt: "trc", sp: ["Сибирь шинэс", "Цагаан хус", "Ойн үетэн"] },
  { n: "Уулын нуга", c: "#a6dcb8", pt: "tick", sp: ["Бэлчир", "Уулын улалж", "Уулын үетэн"] },
  { n: "Хялгана-хиагт хээр", c: "#ecd77a", pt: "dot", sp: ["Хялгана", "Хиаг", "Ерхөг"] },
  { n: "Харгана-агьт бутлаг хээр", c: "#d29a5c", pt: "shr", sp: ["Харгана", "Агь", "Таана"] },
  { n: "Голын татмын бургаст нуга", c: "#5fb8a5", pt: "rip", sp: ["Бургас", "Нугын үетэн", "Улалж"] },
  { n: "Улалжит намгархаг нуга", c: "#82b6e0", pt: "marsh", sp: ["Улалж", "Цахилдаг", "Хөвд"] },
];
const NDV = [0.74, 0.66, 0.55, 0.32, 0.24, 0.62, 0.52], NDV0 = 0.06, NDV1 = 0.82; // бүрхэцийн «үнэн» загварын NDVI хөрс / бүрэн (сургалтын)
const LC = [["Ус", "#60a5fa"], ["Ой", "#2f7d4a"], ["Нуга", "#a7e3b5"], ["Хээр, бэлчээр", "#efe2a2"], ["Тариалан", "#f4b860"], ["Суурин", "#e05a4f"], ["Хад, чулуу", "#b8b2aa"]];
// 3 × 3 дундаж (жижиг овгор, хонхрыг гөлгөрүүлж бүс нутгийн масштабын рельеф үлдээнэ)
function smooth(g, it) { const w = g.w, h = g.h, b = new Float32Array(g.a.length);
  for (let r = 0; r < it; r++) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, n = 0; for (let dj = -1; dj <= 1; dj++) { const y = j + dj; if (y < 0 || y >= h) continue;
    for (let di = -1; di <= 1; di++) { const x = i + di; if (x < 0 || x >= w) continue; s += g.a[y * w + x]; n++; } } b[j * w + i] = s / n; } g.a.set(b); } return g; }
function region(seed) {
  let R = RC.get(seed); if (R) return R;
  const w = NW, h = NH, n = NN, Rn = rng(hash(seed, "reg")), N = noise(hash(seed, "nz"));
  const t = terrain(hash(seed, "dem"), { n: w, kind: "valley", cell: CELL }), j0 = (t.h - h) >> 1, g = grid(w, h, 0, CELL); g.a.set(t.a.subarray(j0 * w, (j0 + h) * w)); smooth(g, 2);
  const f = fill(g), dir = d8(f), A = acc(f, dir), sl = slope(g), asp = aspect(g), hs = hillshade(g, { z: 3 }), s = gstats(g), rg = (s.max - s.min) || 1;
  const mask = streams(A, 45), ord = strahler(dir, mask, f), down = (k) => (dir[k] < 0 ? -1 : nbr(k, dir[k]));
  const ups = (k) => { const o = []; for (let d = 0; d < 8; d++) { const q = nbr(k, d); if (q >= 0 && mask[q] && down(q) === k) o.push(q); } return o; };
  let maxA = 0, out = 0; for (let k = 0; k < n; k++) if (mask[k] && A.a[k] > maxA) { maxA = A.a[k]; out = k; }
  const stem = (k0) => { const p = [k0]; let cur = k0; for (let q = 0; q < 3000; q++) { const u = ups(cur); if (!u.length) break; let b = u[0]; for (const x of u) if (A.a[x] > A.a[b]) b = x; p.push(b); cur = b; }
    return p.reverse(); };
  const main = stem(out), onM = new Set(main), tr = []; for (const k of main) for (const u of ups(k)) if (!onM.has(u) && ord[u] >= 2) tr.push([A.a[u], u, k]);
  tr.sort((a, b) => b[0] - a[0]); const rn = Rn.shuffle(RNM.slice());
  const rivN = [{ n: rn[0], p: main }].concat(tr.slice(0, 3).map(([, u, k], q) => ({ n: rn[q + 1], p: stem(u).concat([k]) })));
  // нуур: голын дунд хэсэгт далан — усны түвшинг 1 м-ээр өсгөж талбайг хязгаарлана
  const lk = new Uint8Array(n), cand = []; let lev = NaN;
  for (let k = 0; k < n; k++) { const [i, j] = kij(k); if (ord[k] >= 2 && A.a[k] > 0.08 * maxA && A.a[k] < 0.45 * maxA && i > 16 && i < w - 17 && j > 14 && j < h - 15) cand.push(k); }
  if (cand.length) { // «ус дүүргэх»: хамгийн нам нүднээс эхлэн өндрийн дарааллаар нэмнэ (хэлбэр нь өндрийн шугамыг дагана)
    const k0 = cand[Math.floor(Rn() * cand.length)], tgt = Math.round(70 + Rn() * 80), fr = [k0], inF = new Uint8Array(n); inF[k0] = 1; let m = 0, zt = -Infinity;
    while (fr.length && m < tgt) { let b = 0; for (let q = 1; q < fr.length; q++) if (g.a[fr[q]] < g.a[fr[b]]) b = q; const k = fr[b]; fr[b] = fr[fr.length - 1]; fr.pop();
      lk[k] = 1; m++; zt = Math.max(zt, g.a[k]); const [i, j] = kij(k); if (i < 3 || j < 3 || i > w - 4 || j > h - 4) break;
      for (let d = 0; d < 8; d += 2) { const q = nbr(k, d); if (q >= 0 && !inF[q]) { inF[q] = 1; fr.push(q); } } }
    lev = zt + 0.4; }
  const dep = grid(w, h, -1, CELL), gW = gclone(g); let ln = 0, dmax = 0, vol = 0;
  for (let k = 0; k < n; k++) if (lk[k]) { const d = lev - g.a[k]; dep.a[k] = d; gW.a[k] = lev; ln++; vol += d * CELL * CELL; if (d > dmax) dmax = d; }
  const lake = ln > 8 ? { n: ln, area: ln * CA, lev, dmax, vol: vol / 1e6, name: Rn.pick(LKN), shore: lines0(maskG(lk), [0.5]) } : null; if (!lake) lk.fill(0);
  const big = new Uint8Array(n); for (let k = 0; k < n; k++) big[k] = ord[k] >= 2 || lk[k] ? 1 : 0; const dR = edt(big, w, h, CELL), dL = lake ? edt(lk, w, h, CELL) : null;
  // суурин: хавтгай, голоос 350 м орчим, нам дор газар; хоорондоо ≥ 2.4 км
  const cs = []; for (let k = 0; k < n; k++) { const [i, j] = kij(k); if (lk[k] || mask[k] || i < 6 || j < 6 || i > w - 7 || j > h - 7) continue;
    cs.push([(sl.a[k] < 6 ? 1 : 0) - Math.abs(dR.a[k] - 350) / 1400 - (g.a[k] - s.min) / rg * 0.9 + 0.3 * N.n2(i / 6, j / 6), k]); }
  cs.sort((a, b) => b[0] - a[0]); const pk = [];
  for (const [, k] of cs) { const [i, j] = kij(k); if (pk.every((q) => (q[0] - i) ** 2 + (q[1] - j) ** 2 > 256)) pk.push([i, j, k]); if (pk.length >= 8) break; }
  const tn = Rn.shuffle(TNM.slice()), P0 = Math.round((4500 + Rn() * 5000) / 10) * 10;
  const towns = pk.map(([i, j, k], q) => ({ i, j, k, n: tn[q], pop: q ? Math.max(260, Math.round(P0 * 0.45 / q ** 0.9 * (0.75 + 0.5 * Rn()) / 10) * 10) : P0 }));
  towns.sort((a, b) => b.pop - a.pop); towns.forEach((tw, q) => (tw.cap = q === 0));
  // баг (засаг захиргааны нэгж): налуугаар жинлэсэн зайгаар хамгийн ойр суурин
  const cost = grid(w, h, 1, CELL); for (let k = 0; k < n; k++) cost.a[k] = 1 + sl.a[k] / 5 + (lk[k] ? 3 : 0) + (ord[k] >= 3 ? 1.5 : 0);
  const CD = towns.map((tw) => costDist(cost, [[tw.i, tw.j]])), unit = new Uint8Array(n);
  for (let k = 0; k < n; k++) { let b = 0, bv = Infinity; for (let q = 0; q < CD.length; q++) { const v = CD[q].a[k]; if (v < bv) { bv = v; b = q; } } unit[k] = b; }
  const ub = towns.map((_, q) => { const m = new Uint8Array(n); for (let k = 0; k < n; k++) m[k] = unit[k] === q ? 1 : 0; return lines0(maskG(m), [0.5]); });
  // ургамал, газар ашиглалт, NDVI
  const veg = new Uint8Array(n), lc = new Uint8Array(n), ndvi = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    if (lk[k]) { veg[k] = 255; ndvi[k] = -0.2; continue; }
    const [i, j] = kij(k), zn = (g.a[k] - s.min) / rg + 0.07 * N.fbm(i / 9, j / 9, { oct: 3 }), a = asp.a[k], no = a >= 0 ? Math.cos(a * D2R) : 0, sd = sl.a[k], wet = N.n2(i / 5 + 40, j / 5);
    let v = 3;
    if ((dL && dL.a[k] < 420 && sd < 4) || (dR.a[k] < 170 && sd < 2.5 && zn < 0.42 && wet > 0.1)) v = 6;
    else if (dR.a[k] < 330 && zn < 0.62) v = 5;
    else if (zn > 0.84) v = 2;
    else if (no > 0.2 && sd > 5 && zn > 0.4) v = zn > 0.66 ? 0 : 1;
    else if (no < -0.1 && sd > 11) v = 4;
    veg[k] = v; ndvi[k] = clamp(NDV[v] + 0.05 * N.n2(i / 2.3, j / 2.3) + (v === 3 ? 0.04 * no : 0), 0.02, 0.9);
    lc[k] = v <= 1 ? 1 : v === 3 || v === 4 ? 3 : 2;
    if (sd > 24) lc[k] = 6; else if (v === 3 && sd < 3 && dR.a[k] < 2600 && zn < 0.5 && N.n2(i / 8 + 9, j / 8 - 3) > 0.12) lc[k] = 4;
  }
  // хүн ам (үнэн): суурин дээр 94 %, үлдсэн нь бэлчээр, нугын малчин өрх (усанд ойр)
  const popG = new Float32Array(n);
  towns.forEach((tw) => { const r = 0.7 + Math.sqrt(tw.pop / 1000) * 0.85, R2 = Math.ceil(r + 1), cells = []; let sw = 0;
    for (let j = tw.j - R2; j <= tw.j + R2; j++) for (let i = tw.i - R2; i <= tw.i + R2; i++) { if (i < 0 || j < 0 || i >= w || j >= h) continue; const k = j * w + i, d = Math.hypot(i - tw.i, j - tw.j);
      if (d > r || lk[k]) continue; const wt = Math.exp(-(d * d) / (r * r * 0.5)); cells.push([k, wt]); sw += wt; lc[k] = 5; }
    tw.r = r; for (const [k, wt] of cells) popG[k] += tw.pop * 0.94 * wt / sw; });
  const WR = [0, 0.15, 1.4, 1, 0.5, 0, 0], uw = towns.map(() => 0), rp = towns.map((tw) => tw.pop * 0.06 + 150 + Rn() * 300);
  for (let k = 0; k < n; k++) uw[unit[k]] += WR[lc[k]] * Math.exp(-dR.a[k] / 3500);
  for (let k = 0; k < n; k++) popG[k] += rp[unit[k]] * WR[lc[k]] * Math.exp(-dR.a[k] / 3500) / (uw[unit[k]] || 1);
  const U = towns.map((tw) => ({ n: tw.n, cells: 0, pop: 0, si: 0, sj: 0, lc: new Float32Array(7) }));
  for (let k = 0; k < n; k++) { const u = U[unit[k]], [i, j] = kij(k); u.cells++; u.pop += popG[k]; u.si += i; u.sj += j; u.lc[lc[k]]++; }
  U.forEach((u, q) => { u.area = u.cells * CA; u.dens = u.pop / (u.area || 1); let ci = u.si / (u.cells || 1), cj = u.sj / (u.cells || 1);
    if (unit[Math.round(cj) * w + Math.round(ci)] !== q) { let bd = Infinity, bk = towns[q].k; for (let k = 0; k < n; k++) if (unit[k] === q) { const [i, j] = kij(k), d = (i - ci) ** 2 + (j - cj) ** 2;
      if (d < bd) { bd = d; bk = k; } }
      [ci, cj] = kij(bk); }
    u.ci = ci; u.cj = cj; });
  // зам: Примын мод (суурингууд), 2 нэмэлт хээрийн зам, баруун–зүүн захыг сумын төвөөр дайрах улсын зам
  const nT = towns.length, inT = [0], E = [];
  while (inT.length < nT) { let b = null; for (const a of inT) for (let q = 0; q < nT; q++) if (!inT.includes(q)) { const v = CD[a].a[towns[q].k]; if (!b || v < b[0]) b = [v, a, q]; } inT.push(b[2]); E.push([b[1],
    b[2], 1]); }
  const ex = []; for (let a = 0; a < nT; a++) for (let b = a + 1; b < nT; b++) if (!E.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) ex.push([CD[a].a[towns[b].k], a, b]);
  ex.sort((p, q) => p[0] - q[0]); ex.slice(0, 2).forEach(([, a, b]) => E.push([a, b, 2]));
  let wk = -1, ek = -1, wv = Infinity, ev = Infinity; for (let j = 4; j < h - 4; j++) { const a = j * w, b = j * w + w - 1; if (CD[0].a[a] < wv) { wv = CD[0].a[a]; wk = a; } if (CD[0].a[b] < ev) { ev = CD[0].a[b];
    ek = b; } }
  const roads = E.map(([a, b, cls]) => ({ a, b, cls, p: descend(CD[a], towns[b].k).reverse() }));
  roads.unshift({ a: nT, b: 0, cls: 0, p: descend(CD[0], wk) }, { a: 0, b: nT + 1, cls: 0, p: descend(CD[0], ek).reverse() });
  roads.forEach((r) => { r.len = pathLen(r.p); r.sm = chaikin(r.p.map(kij), 2); });
  R = { seed, g, gW, f, dir, A, sl, asp, hs, s, rg, mask, ord, rivN, lk, dep, lake, dR, towns, unit, ub, U, veg, lc, ndvi, popG, roads, rv: {}, out, CD };
  RC.set(seed, R); if (RC.size > 4) RC.delete(RC.keys().next().value); return R;
}
// голын сүлжээ (босго — нүдээр): тогтмол эрэмбийн хэсгүүд (гөлгөрүүлсэн [i, j, A]), эрэмбэ бүрийн урт
function rivers(R, thr) {
  const key = Math.round(thr); if (R.rv[key]) return R.rv[key];
  const mask = key === 45 ? R.mask : streams(R.A, key), ord = key === 45 ? R.ord : strahler(R.dir, mask, R.f), down = (k) => (R.dir[k] < 0 ? -1 : nbr(k, R.dir[k]));
  const hasUp = (k) => { for (let d = 0; d < 8; d++) { const q = nbr(k, d); if (q >= 0 && mask[q] && down(q) === k) return true; } return false; };
  const vis = new Uint8Array(NN), pcs = [], lenO = [0, 0, 0, 0, 0, 0, 0, 0, 0]; let omax = 1, Amax = 1, tot = 0, nc = 0;
  for (let k0 = 0; k0 < NN; k0++) { if (!mask[k0] || hasUp(k0)) continue; let cur = k0, o = ord[k0], pts = [];
    while (cur >= 0 && mask[cur]) { if (ord[cur] !== o && pts.length) { pts.push(cur); pcs.push({ o, k: pts }); pts = []; o = ord[cur]; } pts.push(cur); if (vis[cur]) break; vis[cur] = 1; cur = down(cur); }
    if (pts.length > 1) pcs.push({ o, k: pts }); }
  for (const pc of pcs) { omax = Math.max(omax, pc.o); pc.len = pathLen(pc.k); lenO[Math.min(8, pc.o)] += pc.len; tot += pc.len; for (const k of pc.k) Amax = Math.max(Amax, R.A.a[k]);
    pc.p = chaikin(pc.k.map((k) => [k % NW, (k / NW) | 0, R.A.a[k]]), 2); }
  for (let k = 0; k < NN; k++) if (mask[k]) nc++;
  pcs.sort((a, b) => a.o - b.o);
  return (R.rv[key] = { mask, ord, pcs, omax, Amax, lenO, tot, nc });
}

/* ---------- канвас: нүдний координат (i, j) → px ---------- */
function frm(x, y, w, h) { const s = Math.min(w / (NW - 1), h / (NH - 1)), ox = x + (w - (NW - 1) * s) / 2, oy = y + (h - (NH - 1) * s) / 2;
  return { s, ox, oy, W: (NW - 1) * s, H: (NH - 1) * s, X: (i) => ox + i * s, Y: (j) => oy + j * s, inv: (px, py) => [(px - ox) / s, (py - oy) / s] }; }
const clipF = (c, F, fn) => { c.save(); c.beginPath(); c.rect(F.ox, F.oy, F.W, F.H); c.clip(); try { fn(); } catch (e) { console.error(e); } c.restore(); };
function rast(c, F, fn, sm = false) { const cv = rasterize(GRD, (v, i, j) => fn(j * NW + i, i, j), { slot: "gcrb" });
  clipF(c, F, () => { c.imageSmoothingEnabled = sm; c.drawImage(cv, F.X(-0.5), F.Y(-0.5), F.s * NW, F.s * NH); }); }
function pl(c, F, p, col, lw, dash) { if (!p || p.length < 2) return; c.beginPath(); c.moveTo(F.X(p[0][0]), F.Y(p[0][1])); for (let q = 1; q < p.length; q++) c.lineTo(F.X(p[q][0]), F.Y(p[q][1]));
  c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = c.lineCap = "round"; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }
const LEL = lut("elev");
function hyps(R, k, f = 1) { const q = (Math.round(clamp((R.g.a[k] - R.s.min) / R.rg, 0, 1) * 150) + 40) * 3; return [(LEL[q] * 0.8 + 50) * f, (LEL[q + 1] * 0.8 + 50) * f, (LEL[q + 2] * 0.8 + 50) * f]; }
const shf = (R, k, a = 0.7, b = 0.42) => a + b * R.hs.a[k];
function pBase(c, F, R, kind = "gray") {
  if (kind === "white") { c.fillStyle = "#fbfaf7"; c.fillRect(F.ox, F.oy, F.W, F.H); return; }
  rast(c, F, (k) => { const f = shf(R, k); if (kind === "gray") { const q = 214 * f; return [q, q, q * 0.98]; } const h0 = hyps(R, k, f);
    return kind === "pale" ? [h0[0] * 0.55 + 112, h0[1] * 0.55 + 112, h0[2] * 0.55 + 112] : h0; }, true);
}
const RIVC = "#1f6fd1";
function pRiv(c, F, R, o = {}) {
  const RV = rivers(R, o.thr || 45), u = F.s / 5, wm = o.wm || "ord", wx = (o.wmax || 4) * u, w0 = 0.7 * u, col = o.col || RIVC;
  const wO = (q) => (wm === "one" ? w0 * 1.7 : w0 + (wx - w0) * (q - 1) / Math.max(1, RV.omax - 1)), wQ = (A) => w0 + (wx - w0) * Math.sqrt(A / RV.Amax);
  for (const pc of RV.pcs) { const p = pc.p;
    if (wm === "q") { c.strokeStyle = col; c.lineCap = "round"; for (let q = 1; q < p.length; q++) { c.beginPath(); c.moveTo(F.X(p[q - 1][0]), F.Y(p[q - 1][1])); c.lineTo(F.X(p[q][0]), F.Y(p[q][1]));
      c.lineWidth = wQ(p[q][2]); c.stroke(); } }
    else pl(c, F, p, col, wO(pc.o)); }
  RV.wO = wO; RV.wQ = wQ; return RV;
}
function pLake(c, F, R, o = {}) { const LK = R.lake; if (!LK) return; const u = F.s / 5;
  rast(c, F, (k) => { if (!R.lk[k]) return null; if (!o.tint) return [150, 199, 240]; const t = clamp(R.dep.a[k] / LK.dmax, 0, 1); return [200 - 150 * t, 226 - 120 * t, 250 - 70 * t]; });
  for (const l of LK.shore) pl(c, F, l, "#1e40af", 1.2 * u);
  if (o.name !== false) { let si = 0, sj = 0, m = 0; for (let k = 0; k < NN; k++) if (R.lk[k]) { si += k % NW; sj += (k / NW) | 0; m++; }
    tx(c, LK.name, F.X(si / m), F.Y(sj / m), { s: 11 * u, w: 700, c: "#1e3a8a", a: "center", halo: "rgba(255,255,255,.85)" }); }
}
const RDS = [["#d92d20", 4.2, null, "Улсын чанартай хатуу хучилттай зам"], ["#f5b301", 2.8, null, "Орон нутгийн сайжруулсан зам"], ["#57534e", 1.3, [5, 3], "Хээрийн шороон зам"]];
function pRoads(c, F, R, o = {}) { const u = F.s / 5, P = R.roads.map((r) => (o.tol ? dp(r.sm, o.tol / CELL) : r.sm));
  if (o.cas !== false) R.roads.forEach((r, q) => { if (r.cls < 2) pl(c, F, P[q], "#1f2937", (RDS[r.cls][1] + 1.8) * u); });
  for (const cl of [2, 1, 0]) R.roads.forEach((r, q) => { if (r.cls === cl) pl(c, F, P[q], RDS[cl][0], RDS[cl][1] * u, RDS[cl][2] && RDS[cl][2].map((v) => v * u)); });
  return P; }
function pTowns(c, F, R, o = {}) { const u = F.s / 5, fs = (o.fs || 11.5) * u;
  for (const t of R.towns) { const x = F.X(t.i), y = F.Y(t.j), r = (t.cap ? 4.6 : 3.2) * u; c.beginPath(); if (o.sym === "s") c.rect(x - r, y - r, 2 * r, 2 * r); else c.arc(x, y, r, 0, TAU);
    c.fillStyle = t.cap ? "#111827" : "#ffffff"; c.fill(); c.strokeStyle = "#111827"; c.lineWidth = 1.3 * u; c.stroke();
    if (t.cap) { c.beginPath(); c.arc(x, y, r * 0.42, 0, TAU); c.fillStyle = "#ffffff"; c.fill(); }
    if (o.lab !== false) tx(c, t.n, x + r + 2.5 * u, y - r * 0.9, { s: t.cap ? fs * 1.1 : fs, w: t.cap ? 800 : 700, c: "#111827", halo: "rgba(255,255,255,.9)" }); } }
function pUnits(c, F, R, col = "#7c3aed", lw = 1.3) { const u = F.s / 5; for (const ls of R.ub) for (const l of ls) pl(c, F, l, col, lw * u, [6 * u, 3 * u, 1.5 * u, 3 * u]); }
// хээ/тэмдэгтийн хавтан (14 × 14 px)
const TILE = {};
function tile(pt, ink) { const key = pt + ink; let t = TILE[key]; if (t) return t; t = TILE[key] = document.createElement("canvas"); t.width = t.height = 14;
  const c = t.getContext("2d"); c.strokeStyle = c.fillStyle = ink; c.lineWidth = 1.1; c.lineCap = "round";
  const tri = (x, y) => { c.beginPath(); c.moveTo(x, y - 3.2); c.lineTo(x + 2.6, y + 1.6); c.lineTo(x - 2.6, y + 1.6); c.closePath(); c.fill(); c.fillRect(x - 0.4, y + 1.6, 0.8, 1.6); };
  const two = (f) => { f(3.5, 3.5); f(10.5, 10.5); };
  if (pt === "tri") two(tri); else if (pt === "trc") { tri(3.5, 4); c.beginPath(); c.arc(10.5, 10.5, 2.1, 0, TAU); c.stroke(); }
  else if (pt === "tick") two((x, y) => { c.beginPath(); c.moveTo(x - 1, y - 2); c.lineTo(x - 1, y + 2); c.moveTo(x + 1, y - 2); c.lineTo(x + 1, y + 2); c.stroke(); });
  else if (pt === "dot") two((x, y) => { c.beginPath(); c.arc(x, y, 1.1, 0, TAU); c.fill(); });
  else if (pt === "shr") two((x, y) => { c.beginPath(); c.arc(x, y + 1.5, 2.4, Math.PI, 0); c.stroke(); });
  else if (pt === "rip") { c.beginPath(); c.arc(3.5, 3.5, 1.9, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(9.5, 8.5); c.lineTo(9.5, 12.5); c.moveTo(11.5, 8.5); c.lineTo(11.5, 12.5); c.stroke(); }
  else if (pt === "marsh") two((x, y) => { c.beginPath(); c.moveTo(x - 2.8, y); c.lineTo(x + 2.8, y); c.stroke(); });
  return t; }
// ангиллын растерыг өнгө / өнгө + хээ / зөвхөн хээ (хар цагаан)-ээр будах
function pCls(c, F, cls, pal, sym) { clipF(c, F, () => { const s = F.s;
  for (let q = 0; q < pal.length; q++) { c.beginPath(); let any = false;
    for (let k = 0; k < NN; k++) if (cls[k] === q) { const i = k % NW, j = (k / NW) | 0; c.rect(F.X(i - 0.5) - 0.3, F.Y(j - 0.5) - 0.3, s + 0.6, s + 0.6); any = true; }
    if (!any) continue; c.fillStyle = sym === "bw" ? "#ffffff" : pal[q].c; c.fill();
    if (sym !== "col") { c.fillStyle = c.createPattern(tile(pal[q].pt, sym === "bw" ? "#111827" : "rgba(17,24,39,.55)"), "repeat"); c.fill(); } } }); }
function pathText(c, pts, str, o = {}) { // текстийг полилайны дагуу (уншихад зүүнээс баруун тийш), дунд хэсэгт
  if (pts.length < 2) return null; if (pts[pts.length - 1][0] < pts[0][0]) pts = pts.slice().reverse();
  const cum = [0]; for (let q = 1; q < pts.length; q++) cum.push(cum[q - 1] + Math.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]));
  const Lt = cum[cum.length - 1]; c.font = o.font; const ch = [...str], ws = ch.map((x) => c.measureText(x).width + (o.sp || 1)), W = ws.reduce((a, b) => a + b, 0); if (W > Lt * 0.95) return null;
  const at = (s) => { let q = 1; while (q < cum.length - 1 && cum[q] < s) q++; const t = (s - cum[q - 1]) / ((cum[q] - cum[q - 1]) || 1); return [pts[q - 1][0] + (pts[q][0] - pts[q - 1][0]) * t,
    pts[q - 1][1] + (pts[q][1] - pts[q - 1][1]) * t]; };
  let s = (Lt - W) / 2; const out = []; c.textAlign = "center"; c.textBaseline = "middle";
  ch.forEach((x, q) => { const m = s + ws[q] / 2, a = at(Math.max(0, m - 4)), b = at(Math.min(Lt, m + 4)), an = Math.atan2(b[1] - a[1], b[0] - a[0]), p = at(m), off = o.off || 6;
    const px = p[0] + Math.sin(an) * off, py = p[1] - Math.cos(an) * off; c.save(); c.translate(px, py); c.rotate(an); c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,.85)"; c.strokeText(x, 0, 0);
    c.fillStyle = o.col || "#1e40af"; c.fillText(x, 0, 0); c.restore(); out.push([px, py]); s += ws[q]; });
  return out; }

/* ---------- самбар, домог ---------- */
const MR = [12, 44, 640, 400];
function sheet(brd, t, sub) { const c = brd.ctx, W = brd.cw, H = brd.ch; c.fillStyle = "#eef2f7"; c.fillRect(0, 0, W, H); c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 36);
  tx(c, t, 12, 18, { s: 18, w: 800, c: "#f8fafc", max: W * 0.64 }); if (sub) tx(c, sub, W - 12, 18, { s: 13, w: 600, c: "#cbd5e1", a: "right", max: W * 0.32 }); return c; }
function mapOn(c, ov) { const [x, y, w, h] = MR; c.fillStyle = "#ffffff"; c.fillRect(x - 4, y - 4, w + 8, h + 8); c.drawImage(ov, x, y, w, h); c.strokeStyle = "#0f172a"; c.lineWidth = 1.5;
  c.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1); return frm(x, y, w, h); }
function card(c, x, y, w, h, t) { c.fillStyle = "#ffffff"; c.fillRect(x, y, w, h); c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (!t) return y + 12; c.fillStyle = "#f1f5f9"; c.fillRect(x + 1, y + 1, w - 2, 26); tx(c, t, x + 10, y + 14, { s: 14, w: 800, c: "#0f172a", max: w - 20 }); return y + 38; }
function lns(c, L0, x, y, w, lh = 20, s = 13.5) { for (const q of L0) { if (!q) { y += lh * 0.5; continue; } const [t, col, wt] = Array.isArray(q) ? q : [q]; tx(c, t, x, y, { s, w: wt || 600, c: col || "#1e293b",
  max: w }); y += lh; } return y; }
function lgd(c, x, y, w, items, o = {}) { const lh = o.lh || 21, fs = o.s || 13;
  for (const it of items) { const [t, col, kd = "box", ex] = it, yy = y + lh / 2;
    if (kd === "line") { c.strokeStyle = col; c.lineWidth = ex?.lw || 3; c.lineCap = "round"; c.setLineDash(ex?.dash || []); c.beginPath(); c.moveTo(x + 2, yy); c.lineTo(x + 26, yy); c.stroke(); c.setLineDash([]);
      if (ex?.cas) { c.strokeStyle = ex.cas; c.lineWidth = ex.lw - 1.8; c.beginPath(); c.moveTo(x + 2, yy); c.lineTo(x + 26, yy); c.stroke(); } }
    else if (kd === "dot") { c.beginPath(); c.arc(x + 14, yy, ex?.r || 5, 0, TAU); c.fillStyle = col; c.fill(); c.strokeStyle = "#1f2937"; c.lineWidth = 1; c.stroke(); }
    else if (kd === "fn") ex(c, x + 14, yy);
    else { c.fillStyle = col; c.fillRect(x, yy - 7, 28, 14); if (ex?.pat) { c.fillStyle = c.createPattern(ex.pat, "repeat"); c.fillRect(x, yy - 7, 28, 14); }
      c.strokeStyle = "rgba(15,23,42,.45)"; c.lineWidth = 1; c.strokeRect(x + 0.5, yy - 6.5, 27, 13); }
    tx(c, t, x + 36, yy, { s: fs, w: 600, c: "#1e293b", max: w - 40 }); y += lh; }
  return y; }
function sbar(c, F, x, y) { const mpp = CELL / F.s, want = F.W * 0.2 * mpp, m = 10 ** Math.floor(Math.log10(want)), r = want / m, v = (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * m, L1 = v / mpp;
  c.fillStyle = "rgba(255,255,255,.82)"; c.fillRect(x - 5, y - 9, L1 + 62, 22);
  for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? "#ffffff" : "#1f2937"; c.fillRect(x + L1 * k / 4, y, L1 / 4, 5); } c.strokeStyle = "#1f2937"; c.lineWidth = 1; c.strokeRect(x, y, L1, 5);
  tx(c, v >= 1000 ? nf(v / 1000) + " км" : nf(v) + " м", x + L1 + 6, y + 3, { s: 12, w: 700, c: "#0f172a" }); }
function north(c, x, y, s = 1) { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(0, -13 * s); c.lineTo(7 * s, 8 * s); c.lineTo(0, 3 * s); c.lineTo(-7 * s, 8 * s); c.closePath();
  c.fillStyle = "#0f172a"; c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 1.2; c.stroke(); tx(c, "Х", 0, -20 * s, { s: 12 * s, w: 800, a: "center", halo: "rgba(255,255,255,.9)" }); c.restore(); }

/* ---------- 3D тайз: гадарга (сэдэвчилсэн зургийг наасан) + газрын зургийн самбар ---------- */
function scene(X, K, G, title) {
  const sm = K.small, cw = G.low ? 512 : 640, ch = cw * 5 / 8, ov = document.createElement("canvas"); ov.width = cw; ov.height = ch;
  const L0 = sm ? { ts: 8.2, ta: [0, 0, 1.0], b: { w: 8.3, at: [0, 0.55, -2.85], tilt: -0.12 } } : { ts: 8.3, ta: [-3.35, 0, 0.55], b: { w: 7.0, at: [4.6, 0, -0.45], tilt: -0.36 } };
  const brd = G.board(1024, 640, { ...L0.b, title });
  return { ov, oc: ov.getContext("2d"), OF: frm(0, 0, cw, ch), L: L0, brd,
    view: sm ? K.view({ w: 9, h: 11.4, target: [0, 2.75, 0.2], dir: [0, 0.6, 1] }) : K.view({ w: 18, h: 7.8, target: [0.6, 1.45, 0.35], dir: [0, 0.82, 1] }) };
}
const terr = (G, R, S, pick, tag) => G.terrain(R.gW, { size: S.L.ts, hx: 4, at: S.L.ta, color: "elev", pick, tag, lift: 0.22 });
// T.g-ийн хүүхэд биетийг нүдний (i, j) байрлалд (локал координат)
const placeIn = (T, o, i, j) => { if (o.parent !== T.g) T.g.add(o); T.place(o, clamp(i, 0, NW - 1), clamp(j, 0, NH - 1)); return o; };

const M = {};

/* ======================= veg — ургамлын зураг ======================= */
M.veg = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), pl: [], log: [], last: -1 };
  let R = null, T = null, vf = null, pred = null, PB = [], stat = { n: 0 }, pls = [];
  const S = scene(X, K, G, "Ургамлын зураг"), ov = S.ov, oc = S.oc, brd = S.brd, mk = [];
  const quad = K.sculpt("gcrb-quad", (s) => { const a = 0.15, t = 0.012, col = "#f8fafc"; s.box(a, t, t, 0, 0.02, -a / 2, col).box(a, t, t, 0, 0.02, a / 2, col).box(t, t, a, -a / 2, 0.02, 0, col)
    .box(t, t, a, a / 2, 0.02, 0, col); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.cyl(0.006, 0.006, 0.07, x * a / 2, 0, z * a / 2, "#b45309"); });
  X.tag(quad, "Талбайн дээжийн квадрат (1 × 1 м, өвслөг ургамал)"); quad.visible = false;
  const NT = G.low ? [80, 100, 40, 70] : [170, 210, 80, 140], TR = ["conifer", "larch", "birch", "shrub"].map((kd, q) => G.trees(NT[q], { kind: kd, shadow: false }));
  const fvT = (k) => 100 * clamp((R.ndvi[k] - NDV0) / (NDV1 - NDV0), 0, 1) ** 2;
  const fvc = (k) => 100 * clamp((R.ndvi[k] - +P.nmin) / ((+P.nmax - +P.nmin) || 0.01), 0, 1) ** 2;
  const COV = [[10, "#f3ead2"], [30, "#d9e8a6"], [50, "#9fcf75"], [70, "#5aa84f"], [101, "#1f7a3a"]], CVT = ["< 10 %", "10–30 %", "30–50 %", "50–70 %", "> 70 %"];
  const covCol = (v) => { for (const [b, col] of COV) if (v < b) return col; return COV[4][1]; };
  function survey(i, j) { const k = j * NW + i, v = R.veg[k], r = rng(hash(st.seed, "pl", k)), pc = [35 + r() * 25, 14 + r() * 14, 5 + r() * 9].map(Math.round);
    return { k, i, j, v, sp: VG[v].sp, pc, cov: Math.round(clamp(fvT(k) + r.g() * 4, 2, 98)) }; }
  function build() { R = region(st.seed); vf = null;
    if (!T) T = terr(G, R, S, onPick, "Газрын гадарга — дарж талбайн дээжийн цэг (квадрат) тавина"); else T.set(R.gW, { rebase: true });
    plant(); classify(); }
  function plant() { const r = rng(hash(st.seed, "tr")), pools = [[], [], [], []];
    for (let k = 0; k < NN; k++) { const v = R.veg[k]; if (v === 0) pools[0].push(k); if (v === 0 || v === 1) pools[1].push(k); if (v === 1) pools[2].push(k); if (v === 4 || v === 5) pools[3].push(k); }
    TR.forEach((tr, q) => { const pool = pools[q]; for (let m = 0; m < tr.count; m++) { if (!pool.length) { tr.hide(m); continue; } const k = pool[Math.floor(r() * pool.length)];
      const p = T.c2w(clamp(k % NW + r() - 0.5, 0, NW - 1), clamp(((k / NW) | 0) + r() - 0.5, 0, NH - 1)); tr.set(m, p.x, p.y, p.z, (q === 3 ? 0.06 : 0.1) * (0.75 + 0.5 * r()), (r() - 0.5) * 0.5); } }); }
  function feats() { if (vf) return; vf = new Float32Array(NN * 4);
    for (let k = 0; k < NN; k++) { const a = R.asp.a[k], no = a >= 0 ? Math.cos(a * D2R) : 0; vf[k * 4] = (R.g.a[k] - R.s.min) / R.rg / 0.08; vf[k * 4 + 1] = no * Math.min(1, R.sl.a[k] / 6) / 0.35;
      vf[k * 4 + 2] = R.ndvi[k] / 0.06; vf[k * 4 + 3] = Math.min(R.dR.a[k], 1200) / 250; } }
  function classify() {
    pls = st.pl.map(([i, j]) => survey(i, j)); pred = new Uint8Array(NN).fill(255); stat = { n: pls.length, oa: NaN, ka: NaN, nc: new Set(pls.map((p) => p.v)).size, rm: NaN, cov: NaN };
    const env = P.meth === "env"; if (env) feats();
    if (pls.length) {
      for (let k = 0; k < NN; k++) { if (R.veg[k] === 255) continue; const i = k % NW, j = (k / NW) | 0; let b = 0, bd = Infinity;
        for (let q = 0; q < pls.length; q++) { const p = pls[q]; let d = (i - p.i) ** 2 + (j - p.j) ** 2;
          if (env) { d /= 324; const a = k * 4, c2 = p.k * 4; for (let m = 0; m < 4; m++) d += (vf[a + m] - vf[c2 + m]) ** 2; } if (d < bd) { bd = d; b = q; } }
        pred[k] = pls[b].v; }
      const cm = Array.from({ length: 7 }, () => new Float64Array(7)); let n0 = 0, okc = 0;
      for (let k = 0; k < NN; k++) { const t = R.veg[k]; if (t === 255) continue; cm[t][pred[k]]++; n0++; if (t === pred[k]) okc++; }
      let pe = 0; for (let q = 0; q < 7; q++) { let rs = 0, cs = 0; for (let m = 0; m < 7; m++) { rs += cm[q][m]; cs += cm[m][q]; } pe += rs * cs; } pe /= n0 * n0;
      stat.oa = okc / n0 * 100; stat.ka = (okc / n0 - pe) / ((1 - pe) || 1); }
    if (pls.length >= 3) { let se = 0; for (const p of pls) se += (fvc(p.k) - p.cov) ** 2; stat.rm = Math.sqrt(se / pls.length); }
    let sc = 0, nn = 0; for (let k = 0; k < NN; k++) if (R.veg[k] !== 255) { sc += fvc(k); nn++; } stat.cov = sc / (nn || 1);
    PB = []; if (pls.length) for (let q = 0; q < 7; q++) { const m = new Uint8Array(NN); let any = 0; for (let k = 0; k < NN; k++) if (pred[k] === q) { m[k] = 1; any = 1; } if (any) PB.push(...lines0(maskG(m), [0.5])); }
    draw(); marks();
  }
  function draw() {
    const c = oc, F = S.OF, u = F.s / 5, sh = P.show; c.clearRect(0, 0, ov.width, ov.height);
    if (sh === "comm") { if (pls.length) { pBase(c, F, R, "white"); pCls(c, F, pred, VG, P.sym); for (const l of PB) pl(c, F, l, P.sym === "bw" ? "#111827" : "rgba(30,41,59,.85)", 1.1 * u); }
      else pBase(c, F, R, "hyps"); }
    else if (sh === "cover") rast(c, F, (k) => (R.veg[k] === 255 ? null : hexRGB(covCol(fvc(k)))));
    else rast(c, F, (k) => (R.veg[k] === 255 ? null : cmap("ndvi", R.ndvi[k])), true);
    pLake(c, F, R); pRiv(c, F, R, { wm: "ord", wmax: 3 }); pTowns(c, F, R, { lab: true, fs: 10 });
    pls.forEach((p, q) => { const x = F.X(p.i), y = F.Y(p.j), r = 5.5 * u; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = q === st.last ? "#facc15" : "#ffffff"; c.fill();
      c.strokeStyle = "#111827"; c.lineWidth = 1.4 * u; c.stroke(); tx(c, String(q + 1), x, y + 0.5, { s: 8 * u, w: 800, a: "center", c: "#111827" }); });
    T.overlay(ov); board();
  }
  function board() {
    const VN = { comm: "бүлгэмдлийн зураг", cover: "ургамлын бүрхэц (NDVI-ээс)", ndvi: "NDVI (хиймэл дагуулын зураг)" };
    const c = sheet(brd, "Ургамлын зураг — " + VN[P.show], "зохиомол бүс нутаг"), BF = mapOn(c, ov); sbar(c, BF, BF.ox + 12, BF.oy + BF.H - 14); north(c, BF.ox + BF.W - 22, BF.oy + 30);
    let y = card(c, 664, 44, 348, 300, "Домог");
    if (P.show === "comm") { const it = VG.map((v) => [v.n, P.sym === "bw" ? "#ffffff" : v.c, "box", P.sym === "col" ? null : { pat: tile(v.pt, P.sym === "bw" ? "#111827" : "rgba(17,24,39,.55)") }]);
      y = lgd(c, 674, y - 4, 330, it, { lh: 24, s: 12.5 }); }
    else if (P.show === "cover") { y = lgd(c, 674, y - 4, 330, CVT.map((t, q) => ["Бүрхэц " + t, COV[q][1]]), { lh: 24 });
      y = lns(c, [`FVC = ((NDVI − ${nf(+P.nmin, 2)}) / (${nf(+P.nmax, 2)} − ${nf(+P.nmin, 2)}))²`], 674, y + 10, 330, 20, 12.5); }
    else { legendBar(c, "ndvi", -0.2, 0.9, 680, y + 6, 310, 16, "NDVI", { s: 12, color: "#1e293b" }); y = lns(c, ["Ногоон ургамал: NIR их, улаан бага → NDVI өндөр"], 674, y + 56, 330, 20, 12.5); }
    lgd(c, 674, 292, 330, [["Дээжийн цэг (квадрат)", "#ffffff", "dot", { r: 6 }], ["Гол, нуур", RIVC, "line", { lw: 2.5 }]], { lh: 22, s: 12.5 });
    y = card(c, 664, 352, 348, 280, "Хээрийн дээж ба нарийвчлал"); const p = pls[st.last];
    const Lc = [[`Цэг: ${stat.n} · ялгасан бүлгэмдэл ${stat.nc} / 7`, "#0f172a", 700],
      [stat.n ? `Нийт нарийвчлал ${nf(stat.oa, 1)} % · каппа ${nf(stat.ka, 2)}` : "Гадарга дээр дарж дээж авна уу", stat.oa >= 80 ? "#15803d" : "#b45309", 700],
      [`Хил: ${P.meth === "env" ? "орчны төсөө (рельеф + NDVI)" : "Тиссений олон өнцөгт"}`], [`Бүрхэц: зураг − хээр RMSE ${nf(stat.rm, 1)} %`, stat.rm <= 8 ? "#15803d" : "#334155"], null];
    if (p) Lc.push([`№${st.last + 1}: ${VG[p.v].n}`, "#1e3a8a", 800], [`${p.sp[0]} ${p.pc[0]} % · ${p.sp[1]} ${p.pc[1]} % · ${p.sp[2]} ${p.pc[2]} %`], [`Проектив бүрхэц ${p.cov} % · NDVI ${nf(R.ndvi[p.k], 2)}`]);
    lns(c, Lc, 676, y + 2, 324, 21, 13);
    c.fillStyle = "#ffffff"; c.fillRect(12, 452, 640, 180); c.strokeStyle = "#cbd5e1"; c.strokeRect(12.5, 452.5, 639, 179);
    lns(c, [["Зураг зохиох дараалал", "#0f172a", 800], "1. Квадратад зүйл бүрийн бүрхэцийг (%) бүртгэж, давамгай 2 зүйлээр бүлгэмдэл нэрлэнэ.",
      "2. Цэгүүдийн хоорондох хилийг зайгаар (Тиссен) эсвэл рельеф, чийг, NDVI-ийн төсөөгөөр татна.",
      "3. Уламжлалт өнгө + хээ/тэмдэгт: хар цагаан хэвлэлд ч ангилал ялгагдана.", "4. NDVI-ийн хөрс ба бүрэн бүрхэцийн утгыг хээрийн бүрхэцээр тааруулна."], 24, 474, 616, 26, 13.5);
    brd.dirty();
  }
  function marks() { while (mk.length < pls.length) mk.push(T.mark(0, 0, "#ffffff", 0.75));
    mk.forEach((m, q) => { const p = pls[q]; m.visible = !!p; if (!p) return; T.place(m, p.i, p.j); m.head.material = X.mat(VG[p.v].c, { e: VG[p.v].c, ei: 0.3 }); });
    const p = pls[st.last]; quad.visible = !!p; if (p) placeIn(T, quad, p.i, p.j); }
  function onPick(i, j) { add(i, j, true); }
  function add(i, j, msg) { const k = j * NW + i; if (R.veg[k] === 255) { if (msg) X.note("Нуурын усан дээр квадрат тавих боломжгүй", true); return false; }
    if (st.pl.length >= 40) { if (msg) X.note("Хамгийн ихдээ 40 дээжийн цэг", true); return false; } if (st.pl.some(([a,
      b]) => Math.abs(a - i) < 2 && Math.abs(b - j) < 2)) { if (msg) X.note("Энэ газар дээж аль хэдийн авсан", true); return false; }
    st.pl.push([i, j]); st.last = st.pl.length - 1; if (msg) { classify(); const p = pls[st.last]; X.note(`№${st.last + 1}: ${p.sp[0]} ${p.pc[0]} %, ${p.sp[1]} ${p.pc[1]} % → ${VG[p.v].n}`); }
    X.step(0); if (st.pl.length >= 12) X.step(1); return true; }
  function score() {
    const Lg = st.log, c1 = Lg.some((r) => r[0] >= 12 && r[4] >= 6), c2 = Lg.some((a) => a[1] === "thi" && Lg.some((b) => b[1] === "env" && b[0] === a[0]));
    const best = Lg.reduce((m, r) => Math.max(m, r[2]), 0), c3 = best >= 80, c4 = Lg.some((r) => r[6] !== "col"), c5 = Lg.some((r) => r[7] === "cover" && r[5] <= 8);
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 25 : 0);
    const pr = Lg.filter((a) => a[1] === "thi").map((a) => [a, Lg.find((b) => b[1] === "env" && b[0] === a[0])]).find((q) => q[1]);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 12-оос олон цэгээр 6-аас олон бүлгэмдэл ялгаж бүртгэсэн (20)<br>${ok(c2)} Нэг цэгийн тоогоор хил татах 2 аргыг харьцуулсан (20)` +
      (pr ? ` — Тиссен ${nf(pr[0][2], 1)} % → орчны төсөө ${nf(pr[1][2], 1)} %` : "") + `<br>${ok(c3)} Нийт нарийвчлал ≥ 80 % (20) — хамгийн сайн ${nf(best, 1)} %<br>` +
      `${ok(c4)} Хээ/тэмдэгттэй (хар цагаан хэвлэлд ялгагдах) зураг бүртгэсэн (15)<br>${ok(c5)} Бүрхэцийн зургийг хээрийн хэмжилттэй RMSE ≤ 8 %-д тааруулсан (25)<br>` +
      `Энэ загварын «үнэн» утга: NDVI хөрс ${NDV0}, бүрэн бүрхэц ${NDV1} (сургалтын утга). Тиссений хил зөвхөн зайд тулгуурлаж, энгэр, хөндийн ургамлын ялгааг алддаг; ` +
      "рельеф, чийг, хиймэл дагуулын зургаар хил татахад цөөн цэгээр ч нарийвчлал өсдөг.");
    X.step(5);
  }
  return {
    title: "Ургамлын зураг: хээрийн дээжээс бүлгэмдэл, хил, тэмдэглэгээ, бүрхэц",
    goal: "Хээрийн <b>дээжийн квадрат</b>-аар зүйлийн бүрэлдэхүүн, бүрхэцийг хэмжиж <b>ургамлын бүлгэмдэл</b> ялгах; бүлгэмдлийн <b>хил</b>-ийг зайгаар (Тиссен) ба рельеф, NDVI-ийн " +
      "төсөөгөөр татаж нарийвчлалыг (OA, каппа) харьцуулах; уламжлалт өнгө + <b>хээ/тэмдэгт</b>-ээр зураг зохиох; NDVI-ээс <b>бүрхэцийн зураг</b> гаргаж хээрийн хэмжилтээр тааруулах.",
    kit: ["Зохиомол бүс нутаг 19.2 × 12 км (DEM 150 м)", "Дээжийн квадрат 1 × 1 м (≤ 40 цэг)", "Хиймэл дагуулын NDVI (7-р сар)", "7 бүлгэмдлийн уламжлалт өнгө, хээ",
      "Хил татах 2 арга", "Нарийвчлалын үнэлгээ (OA, каппа)"],
    theory: "<b>Дараалал:</b> (1) квадрат (өвслөгт 1 × 1 м, ойд 10 × 10 м) — зүйл бүрийн бүрхэц, нийт проектив бүрхэц; (2) давамгай ба дэд давамгай зүйлээр бүлгэмдэл нэрлэнэ " +
      "(«хялгана-хиагт хээр»); (3) хил — цэгүүдийн хооронд <i>Тиссений олон өнцөгт</i> (зөвхөн зай) эсвэл <i>орчны төсөө</i>: рельеф (өндөр, энгэрийн чиглэл), голоос зай, NDVI-гээр; " +
      "(4) тэмдэглэгээ: ой — ногоон, хээр — шаргал, нуга — цайвар ногоон, намаг — цэнхэр; хээ: гурвалжин — шилмүүст ой, цэг — хээр, нум — бут, хэвтээ зураас — намаг.<br>" +
      "NDVI = (NIR − Red)/(NIR + Red). Бүрхэц <b>FVC = ((NDVI − NDVI<sub>хөрс</sub>)/(NDVI<sub>бүрэн</sub> − NDVI<sub>хөрс</sub>))²</b> (Карлсон, Рипли, 1997).<br>" +
      "Нарийвчлал: OA = зөв нүд / бүх нүд; каппа κ = (p<sub>o</sub> − p<sub>e</sub>)/(1 − p<sub>e</sub>) — санамсаргүй таарлыг хассан. Тоон утга — сургалтын.",
    safety: "Хээрийн ажил: эгц хажуу, хад цохио, намаг, голын гаталгад болгоомжил; хоёроос доошгүй хүнтэй явж, маршрутаа үлдээнэ. Ойд хачиг — урт ханцуй, хамгаалах шүршигч; " +
      "аянгатай үед өндөрлөг, ганц модноос зайл. Тусгай хамгаалалттай газарт ургамлын дээжийг зөвшөөрөлгүй түүхгүй.",
    steps: ["Гадарга дээр дарж (эсвэл «5 цэг нэмэх») квадрат тавьж зүйлийн бүрэлдэхүүн, бүрхэцийг уншина.", "Цэгүүдийг хойд, өмнөд энгэр, хөндий, оргилд хуваарилж 12-оос олон болгоно.",
      "Хил татах аргыг Тиссен ↔ орчны төсөө болгож, тус бүрд «Зураг бүртгэх».", "Тэмдэглэгээг «өнгө + хээ» эсвэл «зөвхөн хээ» болгож бүртгэнэ.",
      "«Бүрхэц» зураглалд NDVI хөрс ба бүрэн бүрхэцийг тааруулж RMSE-г ≤ 8 % болгоно.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "show", n: "Зураглал", opts: [["comm", "Бүлгэмдлийн зураг"], ["cover", "Бүрхэцийн зураг (NDVI-ээс)"], ["ndvi", "NDVI (хиймэл дагуул)"]], v: "comm" },
      { k: "meth", n: "Хил татах арга", opts: [["thi", "Тиссен (ойрын цэг)"], ["env", "Орчны төсөө (рельеф + NDVI)"]], v: "thi" },
      { k: "sym", n: "Тэмдэглэгээ", opts: [["col", "Зөвхөн өнгө"], ["pat", "Өнгө + хээ, тэмдэгт"], ["bw", "Зөвхөн хээ (хар цагаан)"]], v: "col" },
      { k: "nmin", n: "NDVI: ил хөрс", min: 0, max: 0.2, step: 0.01, v: 0.14 },
      { k: "nmax", n: "NDVI: бүрэн бүрхэц", min: 0.6, max: 0.95, step: 0.01, v: 0.7 },
    ],
    actions: [{ k: "rnd", n: "5 цэг нэмэх", icon: "plus", pri: true }, { k: "rec", n: "Зураг бүртгэх", icon: "rec" }, { k: "clr", n: "Цэгүүдийг арилгах", icon: "x" },
      { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Дээжийн цэгийн тоо", y: "Нийт нарийвчлал, %", type: "both", series: [{ n: "Тиссен", c: "#f97316" }, { n: "Орчны төсөө", c: "#16a34a" }] },
    cols: ["Цэг", "Хил", "OA, %", "Каппа", "Бүлгэмдэл", "Бүрхэц RMSE, %", "NDVI хөрс–бүрэн", "Тэмдэглэгээ"],
    view: S.view,
    reset() { st.seed = seed0(); st.pl = []; st.log = []; st.last = -1; X.clearRows(); X.result(null); X.plotClear(); build(); },
    onParam(k) { if (k === "meth") { classify(); X.step(2); } else if (k === "sym") { draw(); if (P.sym !== "col") X.step(3); } else if (k === "nmin" || k === "nmax") { classify(); X.step(4); } else draw(); },
    onAction(k) {
      if (k === "rnd") { const r = rng(hash(st.seed, "rnd", st.pl.length)); let m = 0; for (let t = 0; t < 60 && m < 5; t++) if (add(2 + Math.floor(r() * (NW - 4)), 2 + Math.floor(r() * (NH - 4)), false)) m++;
        classify(); X.note(m ? `${m} цэгт дээж авав (санамсаргүй)` : "Шинэ цэг нэмэх боломжгүй", !m); }
      else if (k === "rec") { if (!stat.n) { X.note("Эхлээд дээжийн цэг тавина уу", true); return; }
        const row = [stat.n, P.meth, +stat.oa.toFixed(2), +stat.ka.toFixed(3), stat.nc, Number.isFinite(stat.rm) ? +stat.rm.toFixed(2) : 99, P.sym, P.show];
        X.row([stat.n, P.meth === "env" ? "Орчны төсөө" : "Тиссен", nf(stat.oa, 1), nf(stat.ka, 2), `${stat.nc} / 7`, nf(stat.rm, 1), `${nf(+P.nmin, 2)}–${nf(+P.nmax, 2)}`,
          { col: "өнгө", pat: "өнгө + хээ", bw: "хээ" }[P.sym]]);
        st.log.push(row); if (st.log.length > 40) st.log.shift(); X.plot(P.meth === "env" ? 1 : 0, stat.n, +stat.oa.toFixed(2)); X.note(`Бүртгэв: ${stat.n} цэг, OA ${nf(stat.oa, 1)} %`); X.step(2); }
      else if (k === "clr") { st.pl = []; st.last = -1; classify(); }
      else if (k === "new") { st.seed = seed0(); st.pl = []; st.last = -1; build(); X.note("Шинэ бүс нутаг (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Дээжийн цэг", String(stat.n)], ["Ялгасан бүлгэмдэл", `${stat.nc} / 7`], ["Нийт нарийвчлал", nf(stat.oa, 1), "%"], ["Каппа", nf(stat.ka, 2)],
      ["Бүрхэц: зураг − хээр RMSE", nf(stat.rm, 1), "%"], ["Дундаж бүрхэц (зураг)", nf(stat.cov, 1), "%"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, pl: st.pl, log: st.log, last: st.last }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.pl = arr(s.pl, 40).filter((q) => Array.isArray(q) && q.length >= 2).map((q) => [Math.round(num(q[0], 0, NW - 1, 0)), Math.round(num(q[1], 0, NH - 1, 0))]);
      st.last = Math.round(num(s.last, -1, st.pl.length - 1, -1));
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [Math.round(num(r[0], 0, 40, 0)), oneOf(r[1], ["thi", "env"], "thi"), num(r[2], 0, 100, 0), num(r[3], -1, 1, 0),
        Math.round(num(r[4], 0, 7, 0)), num(r[5], 0, 100, 99), oneOf(r[6], ["col", "pat", "bw"], "col"), oneOf(r[7], ["comm", "cover", "ndvi"], "comm")]);
      if (sd !== st.seed) { st.seed = sd; build(); } else classify();
    },
    dispose() {},
  };
};
/* ======================= hydro — ус зүйн зураг ======================= */
M.hydro = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), pour: null, log: [] };
  let R = null, T = null, RV = null, bas = null, stat = {}, wp = null, follow = NaN, flowW = [], tP = [];
  const S = scene(X, K, G, "Ус зүйн зураг"), ov = S.ov, oc = S.oc, brd = S.brd, NP = G.low ? 70 : 150, parts = G.parts(NP, { size: 0.06, color: "#bfe3ff" });
  const gauge = K.sculpt("gcrb-gauge", (s) => s.box(0.08, 0.06, 0.07, 0, 0, 0, "#e2e8f0").box(0.09, 0.012, 0.08, 0, 0.06, 0, "#1d4ed8").cyl(0.005, 0.005, 0.16, 0.07, 0, 0.02, "#f8fafc")
    .box(0.012, 0.1, 0.004, 0.07, 0.02, 0.026, "#ef4444"));
  X.tag(gauge, "Усны харуул (гидрологийн пост): усны түвшин, зарцуулга хэмжинэ");
  let pourM = null, wpM = [];
  const qSp = 3; // хувийн урсац, л/с·км² (сургалтын утга)
  function build() { R = region(st.seed); wp = null; flowW = [];
    if (!T) T = terr(G, R, S, onPick, "Газрын гадарга — дарж сав газрын цутгалын цэг (адаг) сонгоно"); else T.set(R.gW, { rebase: true });
    pts(); flowW = R.rivN.map((rv) => rv.p.filter((_, q) => q % 2 === 0 || q === rv.p.length - 1).map((k) => T.c2w(k % NW, (k / NW) | 0, 0.035)));
    const r = rng(hash(st.seed, "fp")); tP = Array.from({ length: NP }, () => { const q = Math.floor(r() * flowW.length); return [q, r() * (flowW[q].length - 1)]; });
    basinCalc(); draw(); }
  function pts() { // усны цэгүүд: булаг (голын эх), худаг (сууринд ойр), усны харуул (сумын төвийн доод талд гол дээр)
    const sp = R.rivN.map((rv) => kij(rv.p[0])), r = rng(hash(st.seed, "wl")), wl = R.towns.slice(1, 6).map((t) => [clamp(t.i + (r() < 0.5 ? -2 : 2), 1, NW - 2), clamp(t.j + (r() < 0.5 ? -2 : 2), 1, NH - 2)]);
    const cap = R.towns[0], mn = R.rivN[0].p; let gk = mn[0], bd = Infinity; for (const k of mn) { const [i, j] = kij(k), d = (i - cap.i) ** 2 + (j - cap.j) ** 2; if (d < bd && !R.lk[k]) { bd = d; gk = k; } }
    wp = { sp, wl, gk: kij(gk) }; placeIn(T, gauge, wp.gk[0] + 0.6, wp.gk[1] + 0.6); }
  function basinCalc() { RV = rivers(R, +P.thr); bas = null;
    if (st.pour) { const [pi, pj] = snapPour(R.A, st.pour[0], st.pour[1], 3), m = basin(R.dir, R.f, pi, pj); let n = 0, zs = 0, nr = 0; for (let k = 0; k < NN; k++) if (m[k]) { n++; zs += R.g.a[k];
      if (RV.mask[k]) nr++; }
      const Ab = n * CA; bas = { m, pi, pj, n, A: Ab, z: zs / (n || 1), L: nr * CELL * 1.12 / 1000, Q: qSp * Ab / 1000, div: lines0(maskG(m), [0.5]) }; bas.dd = bas.L / (Ab || 1); }
    stat = { tot: RV.tot, dd: RV.tot / (NN * CA), omax: RV.omax, niso: 0 }; }
  function draw() {
    const c = oc, F = S.OF, u = F.s / 5; c.clearRect(0, 0, ov.width, ov.height); pBase(c, F, R, "pale");
    if (bas) { rast(c, F, (k) => (bas.m[k] ? [251, 191, 36, 60] : null)); for (const l of bas.div) { pl(c, F, l, "rgba(255,255,255,.8)", 4.2 * u); pl(c, F, l, "#9a3412", 2.2 * u, [9 * u, 3 * u, 2 * u, 3 * u]); } }
    const rv = pRiv(c, F, R, { wm: P.wm, wmax: +P.wmax, thr: +P.thr });
    pLake(c, F, R, { tint: true, name: false });
    const LK = R.lake; stat.niso = 0;
    if (LK) { const lv = []; for (let d = +P.iso; d < LK.dmax; d += +P.iso) lv.push(d); stat.niso = lv.length;
      for (const cc of contours(R.dep, lv)) for (const l of cc.lines) { pl(c, F, l, "#1e3a8a", 0.9 * u, [3 * u, 2 * u]); if (l.length > 12) { const p = l[Math.floor(l.length / 3)];
        tx(c, nf(cc.level, 0), F.X(p[0]), F.Y(p[1]), { s: 8.5 * u, w: 700, c: "#1e3a8a", a: "center", halo: "rgba(219,234,254,.95)" }); } }
      let si = 0, sj = 0, m = 0, dk = -1, dm = -1; for (let k = 0; k < NN; k++) if (R.lk[k]) { si += k % NW; sj += (k / NW) | 0; m++; if (R.dep.a[k] > dm) { dm = R.dep.a[k]; dk = k; } }
      const [di, dj] = kij(dk); tx(c, `${LK.name}`, F.X(si / m), F.Y(sj / m) - 9 * u, { s: 11.5 * u, w: 800, c: "#1e3a8a", a: "center", halo: "rgba(255,255,255,.85)" });
      c.beginPath(); c.arc(F.X(di), F.Y(dj), 1.6 * u, 0, TAU); c.fillStyle = "#1e3a8a"; c.fill(); tx(c, nf(LK.dmax, 1), F.X(di) + 3 * u, F.Y(dj) + 6 * u, { s: 8.5 * u, w: 800, c: "#1e3a8a" }); }
    pTowns(c, F, R, { fs: 10 });
    if (P.pts) { const sy = (x, y, kd) => { c.lineWidth = 1.3 * u; c.strokeStyle = "#1d4ed8";
        if (kd === 0) { c.beginPath(); c.arc(x, y, 3 * u, 0, TAU); c.fillStyle = "#ffffff"; c.fill(); c.stroke(); c.beginPath(); c.moveTo(x + 3 * u, y); c.quadraticCurveTo(x + 6 * u, y + 3 * u, x + 9 * u, y + 1 * u);
          c.stroke(); }
        else if (kd === 1) { c.beginPath(); c.arc(x, y, 3.2 * u, 0, TAU); c.fillStyle = "#1d4ed8"; c.fill(); c.beginPath(); c.arc(x, y, 1.1 * u, 0, TAU); c.fillStyle = "#ffffff"; c.fill(); }
        else { c.fillStyle = "#1d4ed8"; c.fillRect(x - 3.5 * u, y - 3.5 * u, 7 * u, 7 * u); c.beginPath(); c.moveTo(x, y - 3.5 * u); c.lineTo(x, y - 11 * u); c.lineTo(x + 6 * u, y - 9 * u); c.lineTo(x, y - 7 * u);
          c.fill(); } };
      wp.sp.forEach(([i, j]) => sy(F.X(i), F.Y(j), 0)); wp.wl.forEach(([i, j]) => sy(F.X(i), F.Y(j), 1)); sy(F.X(wp.gk[0]), F.Y(wp.gk[1]), 2); }
    // голын нэр: урсгалын дагуу (муруй) эсвэл хэвтээ; «дагах хувь» = шошгоны цэгүүдээс голын шугам хүртэл ≤ үсгийн өндөр
    let fsum = 0, fn = 0; const fs = 11 * u, font = `italic 700 ${fs}px Manrope, system-ui, sans-serif`;
    R.rivN.forEach((rvn, q) => { const pp = chaikin(rvn.p.map(kij), 2).map(([i, j]) => [F.X(i), F.Y(j)]), n0 = pp.length, seg = pp.slice(Math.floor(n0 * (q ? 0.25 : 0.3)), Math.ceil(n0 * (q ? 0.8 : 0.75)));
      let lp = null; if (P.lab === "flow") lp = pathText(c, seg, rvn.n, { font, col: "#1e40af", off: 6 * u, sp: 1.5 * u });
      if (!lp) { const m = seg[Math.floor(seg.length / 2)] || pp[Math.floor(n0 / 2)]; c.font = font; const W = c.measureText(rvn.n).width; tx(c, rvn.n, m[0], m[1] - 7 * u, { s: fs, w: 700, c: "#1e40af", a: "center",
        halo: "rgba(255,255,255,.85)" });
        lp = []; for (let t = 0; t <= 8; t++) lp.push([m[0] - W / 2 + W * t / 8, m[1] - 7 * u]); }
      for (const p of lp) { fn++; if (lineD(p, pp) <= fs * 1.05) fsum++; } });
    follow = fn ? fsum / fn * 100 : NaN;
    if (bas) { const x = F.X(bas.pi), y = F.Y(bas.pj); c.beginPath(); c.arc(x, y, 4.5 * u, 0, TAU); c.fillStyle = "#dc2626"; c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 1.5 * u; c.stroke(); }
    T.overlay(ov); board(rv); marks();
  }
  function board(rv) {
    const c = sheet(brd, "Ус зүйн зураг", "зохиомол сав газар"), BF = mapOn(c, ov); sbar(c, BF, BF.ox + 12, BF.oy + BF.H - 14); north(c, BF.ox + BF.W - 22, BF.oy + 30);
    let y = card(c, 664, 44, 348, 318, "Домог"); const om = rv.omax, items = [];
    if (P.wm === "ord") for (let o = 1; o <= om; o++) items.push([`Гол — ${o}-р эрэмбэ (Стралер)`, RIVC, "line", { lw: Math.max(1, rv.wO(o) * 5 / S.OF.s) }]);
    else if (P.wm === "q") for (const f of [0.05, 0.25, 1]) items.push([`Гол — Q ≈ ${nf(qSp * rv.Amax * f * CA / 1000, 2)} м³/с`, RIVC, "line", { lw: Math.max(1, rv.wQ(rv.Amax * f) * 5 / S.OF.s) }]);
    else items.push(["Гол, горхи (нэг өргөн)", RIVC, "line", { lw: 2.4 }]);
    items.push(["Нуур — гүнээр (изобат)", "#7fa8e0"], ["Ус хагалбар (сав газрын хил)", "#9a3412", "line", { lw: 2.2, dash: [9, 3, 2, 3] }]);
    if (P.pts) items.push(["Булаг", "#ffffff", "dot", { r: 4 }], ["Худаг", "#1d4ed8", "dot", { r: 4 }], ["Усны харуул", "#1d4ed8", "fn", (q, x, yy) => { q.fillStyle = "#1d4ed8"; q.fillRect(x - 4, yy - 4, 8, 8); }]);
    lgd(c, 674, y - 4, 330, items.slice(0, 11), { lh: 23, s: 12.5 });
    y = card(c, 664, 370, 348, 262, "Хэмжилт");
    lns(c, [[bas ? `Сав газар: ${nf(bas.A, 1)} км² · Q ≈ ${nf(bas.Q, 2)} м³/с` : "Гадарга дээр дарж цутгалын цэг сонгоно уу", bas ? "#0f172a" : "#b45309", 700],
      [bas ? `Голын урт ${nf(bas.L, 1)} км · нягтшил ${nf(bas.dd, 2)} км/км²` : `Голын босго ${nf(+P.thr * CA, 1)} км²`],
      [`Бүх зураг: голын урт ${nf(stat.tot, 0)} км, нягтшил ${nf(stat.dd, 2)} км/км²`], [`Хамгийн их эрэмбэ: ${stat.omax}`],
      R.lake ? [`${R.lake.name}: ${nf(R.lake.area, 2)} км², гүн ${nf(R.lake.dmax, 1)} м, изобат ${stat.niso}`] : ["Нуургүй"],
      [`Голын нэр голыг дагах: ${nf(follow, 0)} %`, follow >= 90 ? "#15803d" : "#b45309", 700]], 676, y + 2, 324, 22, 13);
    c.fillStyle = "#ffffff"; c.fillRect(12, 452, 640, 180); c.strokeStyle = "#cbd5e1"; c.strokeRect(12.5, 452.5, 639, 179);
    lns(c, [["Ус зүйн зургийн дүрэм", "#0f172a", 800], "• Голын шугам эхээсээ адаг руу аажим өргөсөнө: эрэмбэ эсвэл зарцуулгаар (Q).", "• Ус хагалбар — сав газрын хил, цэг-зураасан шугам.",
      "• Голын нэрийг налуу (italic) цэнхэр үсгээр урсгалын дагуу, голын дээгүүр бичнэ.", "• Изобатын интервал тогтмол; нуурын хамгийн их гүнийг цэгээр тэмдэглэнэ."], 24, 474, 616, 26, 13.5);
    brd.dirty(); }
  function marks() { if (!pourM) pourM = T.mark(0, 0, "#dc2626", 1.1); pourM.visible = !!bas; if (bas) T.place(pourM, bas.pi, bas.pj);
    const L1 = P.pts ? wp.sp.map((q) => [q, "#7dd3fc"]).concat(wp.wl.map((q) => [q, "#1d4ed8"])) : []; while (wpM.length < L1.length) wpM.push(T.mark(0, 0, "#1d4ed8", 0.6));
    wpM.forEach((m, q) => { const e = L1[q]; m.visible = !!e; if (!e) return; T.place(m, e[0][0], e[0][1]); m.head.material = X.mat(e[1], { e: e[1], ei: 0.3 }); }); gauge.visible = !!P.pts; }
  function onPick(i, j) { st.pour = [i, j]; basinCalc(); draw(); X.step(0); X.note(bas ? `Сав газар: ${nf(bas.A, 1)} км², Q ≈ ${nf(bas.Q, 2)} м³/с` : "Сав газар олдсонгүй"); }
  function score() {
    const Lg = st.log, c1 = Lg.some((r) => r[1] > 0), c2 = new Set(Lg.map((r) => r[0])).size >= 3, c3 = Lg.some((r) => r[4] !== "one"), c4 = Lg.some((r) => r[5] === "flow" && r[6] >= 90);
    const c5 = Lg.some((r) => r[7] >= 3 && r[7] <= 8), c6 = Lg.some((r) => r[8]), sc = (c1 ? 15 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0) + (c6 ? 15 : 0);
    const by = [...new Set(Lg.map((r) => r[0]))].sort((a, b) => a - b).map((t) => Lg.find((r) => r[0] === t));
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Сав газар, ус хагалбарыг тогтоож бүртгэсэн (15)<br>${ok(c2)} 3-аас олон голын босгоор нягтшлыг харьцуулсан (20)` +
      (c2 ? " — " + by.map((r) => `${nf(r[0] * CA, 1)} км²: ${nf(r[2], 2)} км/км²`).join(", ") : "") + `<br>${ok(c3)} Шугамын өргөнийг эрэмбэ эсвэл зарцуулгаар өгсөн (15)<br>` +
      `${ok(c4)} Голын нэрийг урсгалын дагуу байрлуулсан (дагах ≥ 90 %) (15)<br>${ok(c5)} Изобатын интервалыг 3–8 шугам гарахаар сонгосон (20)<br>${ok(c6)} Усны цэгийн тэмдэг (булаг, худаг, харуул) оруулсан (15)<br>` +
      `Голын нягтшил — сүлжээний ерөнхийлөлтөөс (босго) хамаарна: зурагт ямар босгоор (хамгийн жижиг сав газар) гол татсанаа заавал бичнэ. Хувийн урсац ${qSp} л/с·км² — сургалтын утга.`);
    X.step(5); }
  return {
    title: "Ус зүйн зураг: гол, сав газар, ус хагалбар, нуурын изобат, нэрийн байрлал",
    goal: "Голын сүлжээг DEM-ээс гаргаж <b>шугамын өргөн</b>-ийг Стралерын эрэмбэ эсвэл <b>зарцуулга</b>-аар өгөх; цутгалын цэгээс <b>сав газар, ус хагалбар</b> тогтоож талбай, голын нягтшлыг хэмжих; " +
      "нуурын <b>изобат</b>-ын интервал сонгох; усны цэгийн уламжлалт тэмдэг, <b>голын нэрийг урсгалын дагуу</b> байрлуулах.",
    kit: ["Зохиомол сав газар 19.2 × 12 км (DEM 150 м)", "D8 урсгал, хуримтлал, Стралерын эрэмбэ", "Далантай нуурын гүний тор", "Усны цэгийн тэмдэг", "Усны харуул (3D)", "Урсгалын хөдөлгөөн (бөөмс)"],
    theory: "<b>Голын сүлжээ:</b> хуримтлал ≥ босго (хамгийн жижиг сав газар) нүд — гол. <b>Стралерын эрэмбэ:</b> эх — 1; ижил эрэмбийн 2 гол нийлэхэд +1, өөр бол ихийг нь авна.<br>" +
      "<b>Шугамын өргөн:</b> эрэмбээр (шатлалтай) эсвэл зарцуулгаар Q = q·A (q — хувийн урсац, л/с·км²; A — сав газрын талбай) — өргөн ∝ √Q, эхнээс адаг руу аажим өргөснө.<br>" +
      "<b>Сав газар:</b> цутгалын цэгт урсах бүх нүд; хил нь <i>ус хагалбар</i>. Голын нягтшил D = ΣL / A (км/км²).<br>" +
      "<b>Изобат</b> — тэнцүү гүний шугам; интервал тогтмол, 3–8 шугам. <b>Нэр:</b> голын нэрийг налуу цэнхэр үсгээр голын муруйг дагуулж, дээр нь (баруунаас зүүн биш, зүүнээс баруун уншигдахаар) бичнэ.",
    safety: "Хээрийн ус зүйн хэмжилт: голд хөвөгч хантаазтай, олсоор бэхлэгдэн ордог; урсгалын хурд 1 м/с-ээс их, гүн өвдөгнөөс дээш бол гатлахгүй. Үерийн үед гол, сайр дагуу буудаллахгүй. " +
      "Мөсөн дээр 10 см-ээс нимгэн бол гарахгүй.",
    steps: ["Гадарга дээр дарж (эсвэл «Адаг руу») цутгалын цэг сонгож сав газар, ус хагалбарыг харна.", "Голын босгыг 0.5 → 4 км² болгож тус бүрд «Хэмжилт бүртгэх» — нягтшлыг харьцуулна.",
      "Шугамын өргөнийг эрэмбэ эсвэл зарцуулгаар өгнө.", "Голын нэрийг «урсгалын дагуу» байрлуулж, дагах хувийг шалгана.", "Изобатын интервалыг 3–8 шугам гарахаар сонгож, усны цэгийн тэмдгийг асаана.",
      "«Дүгнэлт» — оноо."],
    params: [
      { k: "wm", n: "Голын шугамын өргөн", opts: [["one", "Нэг өргөнтэй"], ["ord", "Стралерын эрэмбээр"], ["q", "Зарцуулгаар (Q ∝ A)"]], v: "one" },
      { k: "wmax", n: "Хамгийн өргөн шугам", u: "px", min: 2, max: 10, step: 1, v: 5 },
      { k: "thr", n: "Голын босго (сав газрын талбай)", opts: [[22, "0.5 км²"], [45, "1 км²"], [90, "2 км²"], [180, "4 км²"]], v: 45 },
      { k: "iso", n: "Изобатын интервал", opts: [[1, "1 м"], [2, "2 м"], [5, "5 м"], [10, "10 м"]], v: 1 },
      { k: "lab", n: "Голын нэрийн байрлал", opts: [["hor", "Хэвтээ"], ["flow", "Урсгалын дагуу (муруй)"]], v: "hor" },
      { k: "pts", n: "Усны цэгийн тэмдэг (булаг, худаг, харуул)", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "out", n: "Адаг руу (бүх сав газар)", icon: "target" }, { k: "new", n: "Шинэ газар", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Голын босго, км²", y: "Голын нягтшил, км/км²", type: "both", series: [{ n: "Бүх зураг", c: "#2563eb" }, { n: "Сав газар", c: "#9a3412" }] },
    cols: ["Босго, км²", "Сав газар, км²", "Нягтшил, км/км²", "Q, м³/с", "Өргөн", "Нэр", "Дагах, %", "Изобат", "Усны цэг"],
    view: S.view,
    reset() { st.seed = seed0(); st.pour = null; st.log = []; X.clearRows(); X.result(null); X.plotClear(); build(); },
    onParam(k) { if (k === "thr") { basinCalc(); X.step(1); } if (k === "wm" && P.wm !== "one") X.step(2); if (k === "lab" && P.lab === "flow") X.step(3); if (k === "iso" || k === "pts") X.step(4); draw(); },
    onAction(k) {
      if (k === "rec") { const row = [+P.thr, bas ? +bas.A.toFixed(2) : 0, +stat.dd.toFixed(3), bas ? +bas.Q.toFixed(3) : 0, P.wm, P.lab, Number.isFinite(follow) ? Math.round(follow) : 0, stat.niso, P.pts ? 1 : 0];
        X.row([nf(+P.thr * CA, 1), bas ? nf(bas.A, 1) : "—", bas ? nf(bas.dd, 2) : nf(stat.dd, 2), bas ? nf(bas.Q, 2) : "—", { one: "нэг", ord: "эрэмбэ", q: "зарцуулга" }[P.wm],
          P.lab === "flow" ? "дагуу" : "хэвтээ", nf(follow, 0), stat.niso, P.pts ? "тийм" : "үгүй"]);
        st.log.push(row); if (st.log.length > 40) st.log.shift(); X.plot(0, +(+P.thr * CA).toFixed(2), +stat.dd.toFixed(3)); if (bas) X.plot(1, +(+P.thr * CA).toFixed(2), +bas.dd.toFixed(3));
        X.note(`Бүртгэв: босго ${nf(+P.thr * CA, 1)} км², нягтшил ${nf(stat.dd, 2)} км/км²`); if (new Set(st.log.map((r) => r[0])).size >= 3) X.step(1); }
      else if (k === "out") { onPick(R.out % NW, (R.out / NW) | 0); }
      else if (k === "new") { st.seed = seed0(); st.pour = null; build(); X.note("Шинэ бүс нутаг (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (!flowW.length) return;
      for (let q = 0; q < NP; q++) { const p = tP[q], W = flowW[p[0]]; if (!W || W.length < 2) { parts.hide(q); continue; } p[1] += dt * 4.5; if (p[1] >= W.length - 1) p[1] = 0;
        const a = Math.floor(p[1]), t = p[1] - a, A0 = W[a], B0 = W[Math.min(W.length - 1, a + 1)]; parts.set(q, A0.x + (B0.x - A0.x) * t, A0.y + (B0.y - A0.y) * t, A0.z + (B0.z - A0.z) * t); }
      parts.flush(); },
    read: () => [["Сав газрын талбай", bas ? nf(bas.A, 1) : "—", "км²"], ["Цутгалын цэгийн зарцуулга", bas ? nf(bas.Q, 2) : "—", "м³/с"], ["Сав газрын голын нягтшил", bas ? nf(bas.dd, 2) : "—", "км/км²"],
      ["Голын нийт урт (зураг)", nf(stat.tot, 0), "км"], ["Хамгийн их эрэмбэ", String(stat.omax)], ["Нуурын талбай", R?.lake ? nf(R.lake.area, 2) : "—", "км²"],
      ["Нуурын хамгийн их гүн", R?.lake ? nf(R.lake.dmax, 1) : "—", "м"], ["Изобатын тоо", String(stat.niso)], ["Нэр голыг дагах", nf(follow, 0), "%"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, pour: st.pour, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.pour = Array.isArray(s.pour) && s.pour.length >= 2 ? [Math.round(num(s.pour[0], 0, NW - 1, 0)), Math.round(num(s.pour[1], 0, NH - 1, 0))] : null;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 9).map((r) => [oneOf(r[0], [22, 45, 90, 180], 45), num(r[1], 0, 1e4, 0), num(r[2], 0, 100, 0), num(r[3], 0, 1e4, 0),
        oneOf(r[4], ["one", "ord", "q"], "one"), oneOf(r[5], ["hor", "flow"], "hor"), num(r[6], 0, 100, 0), Math.round(num(r[7], 0, 99, 0)), r[8] ? 1 : 0]);
      if (sd !== st.seed) { st.seed = sd; build(); } else { basinCalc(); draw(); }
    },
    dispose() {},
  };
};

/* ======================= pop — хүн амын зураг ======================= */
const PBR = [0, 15, 30, 60, 120, 250, 1e9], PCOL = ["#fff5e6", "#fdd9a8", "#fcae6b", "#f7804a", "#e0452b", "#a51d12"], PBT = ["< 15", "15–30", "30–60", "60–120", "120–250", "> 250"];
const DBR = [0, 0.5, 2, 10, 50, 250, 1500, 1e9], DCOL = ["#f7f4ee", "#f6e7c4", "#f3cd8a", "#ee9d52", "#df6431", "#b72d1d", "#6d0f0a"], DBT = ["< 0.5", "0.5–2", "2–10", "10–50", "50–250", "250–1500", "> 1500"];
const WD = [0, 0.2, 1.3, 1, 0.6, 0, 0], WBS = [1, 3, 10, 30, 100, 300, 1000]; // дасиметрийн хөдөөгийн харьцангуй жин (ус, ой, нуга, хээр, тариалан, —, хад)
const clsOf = (v, br) => { for (let q = 0; q < br.length - 1; q++) if (v < br[q + 1]) return q; return br.length - 2; };
M.pop = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), log: [] };
  let R = null, T = null, est = null, stat = {}, dots = [];
  const S = scene(X, K, G, "Хүн амын зураг"), ov = S.ov, oc = S.oc, brd = S.brd, EX = { sqrt: 0.5, flan: 0.57, lin: 1 }, MN = { choro: "Хороплет", dot: "Цэгэн", sym: "Пропорциональ тойрог", dasy: "Дасиметр" };
  const HN = 260, hm = new T3.InstancedMesh(K.boxGeo(), K.own("#ffffff", { r: 0.8 }), HN), m4 = new T3.Matrix4(); hm.castShadow = hm.receiveShadow = true; X.tag(hm, "Суурингийн барилга, байшин (зохиомол)");
  const cg = K.geo("gcrb-cyl", () => new T3.CylinderGeometry(1, 1, 1, 28).translate(0, 0.5, 0)), cmat = K.own("#dc2626", { op: 0.82, r: 0.5 }), cyl = [];
  for (let q = 0; q < 8; q++) { const m = new T3.Mesh(cg, cmat); m.visible = false; X.tag(m, "Пропорциональ багана — өндөр ба суурь ∝ суурингийн хүн ам"); cyl.push(m); }
  function dasy(wb) { // нэгжийн хүн амыг газар ашиглалтын жингээр нүдэнд хуваарилна → [үнэлгээ, буруу хуваарилсан %]
    const e = new Float32Array(NN), sw = R.U.map(() => 0), wt = (k) => (R.lc[k] === 5 ? wb : WD[R.lc[k]]);
    for (let k = 0; k < NN; k++) sw[R.unit[k]] += wt(k);
    let ab = 0, tt = 0; for (let k = 0; k < NN; k++) { const u = R.unit[k]; e[k] = sw[u] > 0 ? R.U[u].pop * wt(k) / sw[u] : 0; ab += Math.abs(e[k] - R.popG[k]); tt += R.popG[k]; }
    return [e, ab / (2 * tt) * 100]; }
  function choroErr() { let ab = 0, tt = 0; for (let k = 0; k < NN; k++) { const u = R.U[R.unit[k]]; ab += Math.abs(u.pop / u.cells - R.popG[k]); tt += R.popG[k]; } return ab / (2 * tt) * 100; }
  function build() { R = region(st.seed); if (!T) T = terr(G, R, S, null, "Газрын гадарга — суурин, баг (засаг захиргааны нэгж)"); else T.set(R.gW, { rebase: true });
    stat.errC = choroErr(); stat.best = Math.min(...WBS.map((w) => dasy(w)[1])); X.chartCfg({ lines: [{ y: +stat.errC.toFixed(2), n: "Хороплет (жигд нягт)", c: "#64748b" }] });
    town3d(); calc(); }
  function town3d() { if (hm.parent !== T.g) T.g.add(hm); const r = rng(hash(st.seed, "hs")), cs = T.W / (NW - 1), o = T.g.position; let n = 0;
    for (const t of R.towns) { const nh = clamp(Math.round(t.pop / 170), 6, 50);
      for (let q = 0; q < nh && n < HN; q++, n++) { const a = r() * TAU, rr = t.r * Math.sqrt(r()) * 0.95, p = T.c2w(clamp(t.i + Math.cos(a) * rr, 0, NW - 1), clamp(t.j + Math.sin(a) * rr, 0, NH - 1));
        const tall = t.cap && rr < t.r * 0.45 && r() < 0.5, w = cs * (tall ? 0.55 : 0.42), h = tall ? cs * (0.9 + r() * 1.2) : cs * (0.3 + r() * 0.2);
        m4.makeScale(w, h, w * (0.8 + 0.4 * r())); m4.setPosition(p.x - o.x, p.y - o.y - 0.004, p.z - o.z); hm.setMatrixAt(n, m4); hm.setColorAt(n, X.col(tall ? "#cbd5e1" : r() < 0.5 ? "#f1e7d0" : "#fef3c7")); } }
    for (; n < HN; n++) { m4.makeScale(0, 0, 0); hm.setMatrixAt(n, m4); } hm.instanceMatrix.needsUpdate = true; if (hm.instanceColor) hm.instanceColor.needsUpdate = true; }
  function calc() {
    const [e, er] = dasy(+P.wb), F = S.OF, u = F.s / 5, r = rng(hash(st.seed, "dot")), N = +P.dotv; est = e; dots = [];
    stat.er = er; stat.tot = R.U.reduce((s, x) => s + x.pop, 0);
    const cum = R.U.map(() => []), tot = R.U.map(() => 0); for (let k = 0; k < NN; k++) { const q = R.unit[k]; if (e[k] > 0) { tot[q] += e[k]; cum[q].push([tot[q], k]); } }
    R.U.forEach((U0, q) => { const nd = Math.round(U0.pop / N), L1 = cum[q]; for (let m = 0; m < nd && L1.length; m++) { const x = r() * tot[q]; let lo = 0, hi = L1.length - 1;
      while (lo < hi) { const md = (lo + hi) >> 1; if (L1[md][0] < x) lo = md + 1; else hi = md; } const k = L1[lo][1], i = k % NW + r() - 0.5, j = ((k / NW) | 0) + r() - 0.5; dots.push([i, j, F.X(i), F.Y(j)]); } });
    const d = +P.dsz * u, H = new Map(), key = (a, b) => a * 4096 + b; let ovn = 0;
    dots.forEach((p, q) => { const kk = key(Math.floor(p[2] / d), Math.floor(p[3] / d)); if (!H.has(kk)) H.set(kk, []); H.get(kk).push(q); });
    for (let q = 0; q < dots.length; q++) { const p = dots[q], a = Math.floor(p[2] / d), b = Math.floor(p[3] / d); let hit = false;
      for (let da = -1; da <= 1 && !hit; da++) for (let db = -1; db <= 1 && !hit; db++) for (const o of H.get(key(a + da, b + db)) || []) if (o !== q && Math.hypot(dots[o][2] - p[2],
        dots[o][3] - p[3]) < d) { hit = true; break; }
      if (hit) ovn++; }
    stat.nd = dots.length; stat.ov = dots.length ? ovn / dots.length * 100 : NaN;
    const ps = R.towns.map((t) => t.pop), pmx = Math.max(...ps), pmn = Math.min(...ps); stat.ar = (pmx / pmn) ** (2 * EX[P.scal]) / (pmx / pmn); stat.pmx = pmx;
    draw(); }
  function draw() {
    const c = oc, F = S.OF, u = F.s / 5, m = P.meth, e2 = EX[P.scal]; c.clearRect(0, 0, ov.width, ov.height);
    if (m === "choro") rast(c, F, (k) => hexRGB(PCOL[clsOf(R.U[R.unit[k]].dens, PBR)]));
    else if (m === "dasy") rast(c, F, (k) => hexRGB(DCOL[clsOf(est[k] / CA, DBR)]));
    else pBase(c, F, R, "gray");
    pLake(c, F, R, { name: false }); pRiv(c, F, R, { wm: "ord", wmax: 2.4, col: "#3b82f6" }); pUnits(c, F, R, "#4c1d95", 1.5);
    if (m === "dot") { const d = +P.dsz * u; c.fillStyle = "#111827"; c.beginPath(); for (const p of dots) { c.moveTo(p[2] + d / 2, p[3]); c.arc(p[2], p[3], d / 2, 0, TAU); } c.fill(); }
    if (m === "sym") R.towns.slice().sort((a, b) => b.pop - a.pop).forEach((t) => { const r = +P.rmax * u * (t.pop / stat.pmx) ** e2; c.beginPath(); c.arc(F.X(t.i), F.Y(t.j), Math.max(1, r), 0, TAU);
      c.fillStyle = "rgba(220,38,38,.55)"; c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 1.2 * u; c.stroke(); tx(c, nfi(t.pop), F.X(t.i), F.Y(t.j), { s: 9 * u, w: 800, a: "center", c: "#111827",
        halo: "rgba(255,255,255,.85)" }); });
    R.U.forEach((U0) => { tx(c, U0.n, F.X(U0.ci), F.Y(U0.cj) - 5 * u, { s: 10.5 * u, w: 800, a: "center", c: "#3b0764", halo: "rgba(255,255,255,.85)" });
      if (m === "choro") tx(c, nf(U0.dens, 0) + " хүн/км²", F.X(U0.ci), F.Y(U0.cj) + 7 * u, { s: 9 * u, w: 700, a: "center", c: "#111827", halo: "rgba(255,255,255,.85)" }); });
    T.overlay(ov); board(); vis3d(); }
  function board() {
    const c = sheet(brd, "Хүн амын зураг — " + MN[P.meth], "нэг өгөгдөл, 4 арга"), BF = mapOn(c, ov), m = P.meth; sbar(c, BF, BF.ox + 12, BF.oy + BF.H - 14); north(c, BF.ox + BF.W - 22, BF.oy + 30);
    let y = card(c, 664, 44, 348, 250, "Домог");
    if (m === "choro") y = lgd(c, 674, y - 4, 330, PBT.map((t, q) => [t + " хүн/км²", PCOL[q]]), { lh: 24 });
    else if (m === "dasy") y = lgd(c, 674, y - 4, 330, DBT.map((t, q) => [t + " хүн/км²", DCOL[q]]), { lh: 24 });
    else if (m === "dot") { y = lgd(c, 674, y - 4, 330, [[`1 цэг = ${P.dotv} хүн`, "#111827", "dot", { r: +P.dsz }]], { lh: 26 });
      y = lns(c, [`Цэгийн тоо: ${stat.nd}`, [`Давхацсан цэг: ${nf(stat.ov, 0)} %`, stat.ov >= 10 && stat.ov <= 60 ? "#15803d" : "#b45309", 700], "Цэгийг газар ашиглалтын жингээр байрлуулав"], 680, y + 10, 320, 22, 13); }
    else { const vs = [stat.pmx, stat.pmx / 4, stat.pmx / 16].map((v) => Math.round(v / 100) * 100 || 100), e2 = EX[P.scal], cx = 744, by = 250;
      vs.forEach((v) => { const r = +P.rmax * (v / stat.pmx) ** e2; c.beginPath(); c.arc(cx, by - r, Math.max(1, r), 0, TAU); c.strokeStyle = "#b91c1c"; c.lineWidth = 1.2; c.fillStyle = "rgba(220,38,38,.18)";
        c.fill(); c.stroke();
        c.beginPath(); c.moveTo(cx, by - 2 * r); c.lineTo(cx + 70, by - 2 * r); c.strokeStyle = "#64748b"; c.lineWidth = 0.8; c.stroke(); tx(c, nfi(v) + " хүн", cx + 74, by - 2 * r, { s: 12, w: 700 }); });
      lns(c, [[{ sqrt: "r ∝ √P (талбай ∝ P)", flan: "r ∝ P^0.57 (Фланнери)", lin: "r ∝ P (талбай ∝ P²!)" }[P.scal], "#0f172a", 700], `Талбай/хүн амын харьцаа: ${nf(stat.ar, 2)}`], 680, y + 2, 320, 22, 13); }
    y = card(c, 664, 302, 348, 330, "Баг бүрийн хүн ам");
    c.font = "700 12px Manrope, system-ui, sans-serif"; tx(c, "Баг", 676, y, { s: 12, w: 800, c: "#475569" }); tx(c, "Хүн", 870, y, { s: 12, w: 800, c: "#475569", a: "right" }); tx(c, "км²", 930, y, { s: 12, w: 800,
      c: "#475569", a: "right" });
    tx(c, "хүн/км²", 1002, y, { s: 12, w: 800, c: "#475569", a: "right" }); y += 20;
    R.U.forEach((U0) => { tx(c, U0.n, 676, y, { s: 12.5, w: 700, max: 130 }); tx(c, nfi(U0.pop), 870, y, { s: 12.5, w: 600, a: "right" }); tx(c, nf(U0.area, 1), 930, y, { s: 12.5, w: 600, a: "right" });
      tx(c, nf(U0.dens, 1), 1002, y, { s: 12.5, w: 600, a: "right" }); y += 20; });
    lns(c, [[`Нийт: ${nfi(stat.tot)} хүн`, "#0f172a", 800]], 676, y + 4, 330, 20, 13);
    c.fillStyle = "#ffffff"; c.fillRect(12, 452, 640, 180); c.strokeStyle = "#cbd5e1"; c.strokeRect(12.5, 452.5, 639, 179);
    tx(c, "Буруу байрлуулсан хүн ам (бодит тархалттай харьцуулсан)", 24, 470, { s: 14, w: 800 });
    const bars = [["Хороплет (жигд нягт)", stat.errC, "#64748b"], [`Дасиметр (жин ${P.wb})`, stat.er, "#dc2626"]], mx = Math.max(...bars.map((b) => b[1]), 1);
    bars.forEach(([t, v, col], q) => { const yy = 494 + q * 34; tx(c, t, 24, yy + 10, { s: 13, w: 700, max: 190 }); c.fillStyle = col; c.fillRect(220, yy, 340 * v / mx, 20); tx(c, nf(v, 1) + " %", 226 + 340 * v / mx,
      yy + 10, { s: 13, w: 800 }); });
    lns(c, ["Хороплет нэгж дотор жигд гэж үздэг; дасиметр нь хүн амыг суурин, бэлчээрт төвлөрүүлнэ.", "Цэгэн зурагт N-ийг хамгийн нягт газарт цэг дөнгөж нийлэхээр сонгоно (Маккей)."],
      24, 582, 616, 22, 12.5);
    brd.dirty(); }
  function vis3d() { const cs = T.W / (NW - 1), e2 = EX[P.scal];
    cyl.forEach((m, q) => { const t = R.towns[q]; m.visible = P.meth === "sym" && !!t; if (!t) return; placeIn(T, m, t.i, t.j); const rw = +P.rmax * (t.pop / stat.pmx) ** e2 / 5 * cs; m.scale.set(rw,
      0.12 + 1.5 * t.pop / stat.pmx, rw); }); }
  function score() {
    const Lg = st.log, ms = new Set(Lg.map((r) => r[0])), c1 = ms.size >= 4, c2 = Lg.some((r) => r[0] === "dasy" && r[2] < stat.errC && r[2] <= stat.best + 3);
    const c3 = Lg.some((r) => r[0] === "dot" && r[4] >= 10 && r[4] <= 60 && r[3] >= 100), c4 = Lg.some((r) => r[0] === "sym" && r[7] !== "lin"), c5 = new Set(Lg.filter((r) => r[0] === "dasy").map((r) => r[1])).size >= 3;
    const sc = (c1 ? 20 : 0) + (c2 ? 25 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0), bd = Lg.filter((r) => r[0] === "dasy").sort((a, b) => a[2] - b[2])[0];
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 4 аргаар (хороплет, цэгэн, тойрог, дасиметр) зурж бүртгэсэн (20) — ${ms.size}/4<br>` +
      `${ok(c2)} Дасиметрээр хороплетоос бага алдаатай, хамгийн сайнд ойр (≤ +3 %) жин олсон (25)` + (bd ? ` — жин ${bd[1]}: ${nf(bd[2], 1)} % (хороплет ${nf(stat.errC, 1)} %)` : "") +
      `<br>${ok(c3)} Цэгэн зурагт цэгийн утгыг давхцал 10–60 %, цэг ≥ 100 байхаар сонгосон (20)<br>${ok(c4)} Пропорциональ тойргийг талбайгаар (√P) эсвэл Фланнерийн засвартай зурсан (15)<br>` +
      `${ok(c5)} Дасиметрийн 3-аас олон жинг туршсан (20)<br>Энэ өгөгдөлд хамгийн бага алдаа ≈ ${nf(stat.best, 1)} %. ` +
      `r ∝ P үед тойргийн талбай P²-аар өсч том суурийг хэт томоор харуулна (харьцаа ${nf((stat.pmx / Math.min(...R.towns.map((t) => t.pop))), 0)}× → ` +
      `${nf((stat.pmx / Math.min(...R.towns.map((t) => t.pop))) ** 2, 0)}×). Хүн амын тоо — сургалтын, зохиомол.`);
    X.step(5); }
  return {
    title: "Хүн амын зураг: хороплет, цэгэн, пропорциональ тойрог, дасиметр",
    goal: "Нэг хүн амын өгөгдлийг (8 баг) <b>хороплет</b>, <b>цэгэн</b> (1 цэг = N хүн), <b>пропорциональ тойрог</b>, <b>дасиметр</b> аргаар дүрсэлж харьцуулах; цэгийн утга, тойргийн масштабыг " +
      "(√P, Фланнери) зөв сонгох; газар ашиглалтаар хүн амыг дахин хуваарилж бодит тархалттай харьцуулсан <b>алдааг</b> хэмжих.",
    kit: ["Зохиомол бүс нутаг: 8 баг, 8 суурин", "Газар ашиглалт (суурин, нуга, хээр, тариалан, ой, ус)", "Бодит тархалт (нүдээр) — шалгах үнэн", "Цэг байрлуулах алгоритм", "3D суурин, пропорциональ багана"],
    theory: "<b>Хороплет</b> — нэгжийн нягт D = P/A (хүн/км²); нэгж дотор жигд гэж үзнэ (нийт тоогоор биш, нягтаар будна). <b>Цэгэн</b> — 1 цэг = N хүн; N-ийг хамгийн нягт газарт цэгүүд дөнгөж " +
      "нийлж эхлэхээр (Маккейн номограмм) сонгоно; бага N — хот хар толбо болно, их N — хөдөөгийн хүн ам алга болно. <b>Пропорциональ тойрог</b> — талбай ∝ P: r = r<sub>max</sub>(P/P<sub>max</sub>)<sup>0.5</sup>; " +
      "хүн том тойргийг дутуу үнэлдэг тул Фланнери r ∝ P<sup>0.57</sup>; r ∝ P бол талбай P²-аар өсөж хэтрүүлнэ.<br><b>Дасиметр</b> — нэгжийн хүн амыг туслах давхаргаар (газар ашиглалт) нүдэнд дахин " +
      "хуваарилна: P<sub>i</sub> = P<sub>нэгж</sub>·w<sub>i</sub>/Σw (ус, хад — 0). Алдаа = Σ|үнэлгээ − бодит|/(2·Σбодит) — буруу газар байрлуулсан хүн амын хувь. Тоо — сургалтын.",
    safety: "Хүн амын тооллогын өгөгдөл хувь хүний нууцад хамаарна: жижиг нэгжид (цөөн өрх) тоог нэгтгэж, хувь хүн, өрхийг танигдахаар зураглахгүй. Хээрийн судалгаанд өрхийн зөвшөөрлийг авна.",
    steps: ["Хороплет зургаас багийн нягтыг уншина.", "Цэгэн зурагт 1 цэгийн утга, диаметрийг сонгож давхцлыг 10–60 % болгоно, «Зураг бүртгэх».", "Пропорциональ тойргийг r ∝ P → √P → Фланнери болгож харьцуулна.",
      "Дасиметрт суурин : хээрийн жинг 3-аас олон утгаар туршиж алдааг бүртгэнэ.", "4 аргыг харьцуулж хамгийн тохиромжтойг сонгоно.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "meth", n: "Арга", opts: [["choro", "Хороплет — нягт, хүн/км²"], ["dot", "Цэгэн — 1 цэг = N хүн"], ["sym", "Пропорциональ тойрог"], ["dasy", "Дасиметр — газар ашиглалтаар"]], v: "choro" },
      { k: "dotv", n: "Цэгэн: 1 цэг =", opts: [[25, "25 хүн"], [50, "50 хүн"], [100, "100 хүн"], [250, "250 хүн"], [500, "500 хүн"]], v: 250 },
      { k: "dsz", n: "Цэгийн диаметр", u: "px", min: 1.5, max: 5, step: 0.5, v: 2.5 },
      { k: "scal", n: "Тойргийн масштаб", opts: [["lin", "Радиусаар: r ∝ P"], ["sqrt", "Талбайгаар: r ∝ √P"], ["flan", "Фланнери: r ∝ P^0.57"]], v: "lin" },
      { k: "rmax", n: "Хамгийн том тойрог", u: "px", min: 10, max: 40, step: 2, v: 24 },
      { k: "wb", n: "Дасиметр: суурин / хээрийн жин", opts: WBS.map((w) => [w, String(w) + (w === 1 ? " (жигд)" : "")]), v: 3 },
    ],
    actions: [{ k: "rec", n: "Зураг бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "log₁₀ (суурин : хээрийн жин)", y: "Буруу байрлуулсан хүн ам, %", type: "both", series: [{ n: "Дасиметр", c: "#dc2626" }] },
    cols: ["Арга", "Тохиргоо", "Алдаа, %", "Цэгийн тоо", "Давхцал, %", "Талбай / хүн ам"],
    view: S.view,
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); X.plotClear(); build(); },
    onParam(k) { if (k === "meth") { draw(); X.step(P.meth === "choro" ? 0 : P.meth === "dot" ? 1 : P.meth === "sym" ? 2 : 3); } else if (k === "wb" || k === "dotv" || k === "dsz" || k === "scal") calc(); else draw(); },
    onAction(k) {
      if (k === "rec") { const m = P.meth, err = m === "choro" ? stat.errC : m === "sym" ? NaN : stat.er;
        const set = m === "dot" ? `1 цэг = ${P.dotv}, ${nf(+P.dsz, 1)} px` : m === "sym" ? { lin: "r ∝ P", sqrt: "r ∝ √P", flan: "r ∝ P^0.57" }[P.scal] : m === "dasy" ? `жин ${P.wb}` : "нягт, 6 анги";
        X.row([MN[m], set, nf(err, 1), m === "dot" ? stat.nd : "—", m === "dot" ? nf(stat.ov, 0) : "—", m === "sym" ? nf(stat.ar, 2) : "—"]);
        st.log.push([m, +P.wb, Number.isFinite(err) ? +err.toFixed(2) : 0, stat.nd, Number.isFinite(stat.ov) ? +stat.ov.toFixed(1) : 0, +stat.ar.toFixed(3), +P.dotv, P.scal]); if (st.log.length > 40) st.log.shift();
        if (m === "dasy") { X.plot(0, +Math.log10(+P.wb).toFixed(3), +err.toFixed(2)); if (new Set(st.log.filter((r) => r[0] === "dasy").map((r) => r[1])).size >= 3) X.step(3); }
        if (new Set(st.log.map((r) => r[0])).size >= 4) X.step(4); X.note(`Бүртгэв: ${MN[m]} — ${set}`); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ бүс нутаг (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Нийт хүн ам", nfi(stat.tot), "хүн"], ["Хороплетын алдаа (жигд нягт)", nf(stat.errC, 1), "%"], ["Дасиметрийн алдаа", nf(stat.er, 1), "%"], ["Цэгийн тоо", String(stat.nd ?? 0)],
      ["Давхацсан цэг", nf(stat.ov, 0), "%"], ["Тойргийн талбай / хүн амын харьцаа", nf(stat.ar, 2)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [oneOf(r[0], ["choro", "dot", "sym", "dasy"], "choro"), oneOf(r[1], WBS, 1), num(r[2], 0, 100, 0),
        Math.round(num(r[3], 0, 1e5, 0)), num(r[4], 0, 100, 0), num(r[5], 0, 1e6, 1), oneOf(r[6], [25, 50, 100, 250, 500], 250), oneOf(r[7], ["lin", "sqrt", "flan"], "lin")]);
      if (sd !== st.seed) { st.seed = sd; build(); } else calc();
    },
    dispose() {},
  };
};

/* ======================= econ — эдийн засгийн зураг ======================= */
const SEC = [["Мал аж ахуй", "#a16207"], ["Газар тариалан", "#facc15"], ["Уул уурхай", "#57534e"], ["Аж үйлдвэр", "#7c3aed"], ["Үйлчилгээ", "#0ea5e9"]];
const ENT = { mine: ["Нүүрсний уурхай", 2], mine2: ["Жоншны уурхай", 2], power: ["Дулааны цахилгаан станц", 3], mill: ["Гурилын үйлдвэр", 3], meat: ["Мах боловсруулах үйлдвэр", 3],
  farm: ["Тариалангийн аж ахуй", 1], dairy: ["Сүүний ферм", 0], tour: ["Жуулчны бааз", 4] };
// баг бүрийн бүтээгдэхүүн (тэрбум ₮), аж ахуйн нэгж, урсгал (мян. тн/жил) — сургалтын утга
function econ(R) { if (R.ec) return R.ec;
  const r = rng(hash(R.seed, "ec")), nT = R.towns.length, mu = 1 + Math.floor(r() * (nT - 1)), mu2 = 1 + ((mu + 2) % (nT - 1));
  const U = R.U.map((u, q) => { const past = (u.lc[2] + u.lc[3]) * CA, crop = u.lc[4] * CA, heads = past * 0.06 * (0.8 + 0.5 * r());
    const v = [heads * 0.4, crop * 0.135 * (0.8 + 0.4 * r()), q === mu ? 6 + 8 * r() : q === mu2 ? 0.8 + 1.2 * r() : 0, q === 0 ? 1.5 + 1.5 * r() : 0.04 + 0.15 * r(), u.pop * 6e-4];
    return { v, tot: v.reduce((a, b) => a + b, 0), heads, crop }; });
  const site = (q, fn) => { let b = R.towns[q].k, bv = -Infinity; for (let k = 0; k < NN; k++) if (R.unit[k] === q && !R.lk[k]) { const v = fn(k); if (v > bv) { bv = v; b = k; } } return kij(b); };
  const far = (q) => (k) => { const [i, j] = kij(k), d = Math.hypot(i - R.towns[q].i, j - R.towns[q].j); return (d > 4 ? 0 : -99) - Math.hypot(i - R.U[q].ci, j - R.U[q].cj) * 0.4 + R.sl.a[k] * 0.3; };
  const cap = R.towns[0], t1 = R.towns[1], cq = U.reduce((b, x, q) => (x.crop > U[b].crop ? q : b), 0), ent = [];
  ent.push({ t: "mine", ij: site(mu, far(mu)), v: U[mu].v[2], q: mu }, { t: "mine2", ij: site(mu2, far(mu2)), v: U[mu2].v[2], q: mu2 },
    { t: "power", ij: [clamp(cap.i + 3, 0, NW - 1), clamp(cap.j - 2, 0, NH - 1)], v: U[0].v[3] * 0.45, q: 0 }, { t: "mill", ij: [clamp(cap.i - 3, 0, NW - 1), clamp(cap.j + 2, 0, NH - 1)], v: U[0].v[3] * 0.3, q: 0 },
    { t: "meat", ij: [clamp(t1.i + 2, 0, NW - 1), clamp(t1.j + 2, 0, NH - 1)], v: 0.4 + 0.3 * r(), q: 1 },
    { t: "farm", ij: site(cq, (k) => (R.lc[k] === 4 ? 10 : 0) - Math.hypot(k % NW - R.U[cq].ci, ((k / NW) | 0) - R.U[cq].cj) * 0.2), v: U[cq].v[1], q: cq },
    { t: "dairy", ij: site(2 % nT, (k) => (R.veg[k] === 5 ? 5 : 0) - Math.hypot(k % NW - R.towns[2 % nT].i, ((k / NW) | 0) - R.towns[2 % nT].j) * 0.3), v: 0.2 + 0.2 * r(), q: 2 % nT });
  if (R.lake) { let b = 0, bv = -Infinity; for (let k = 0; k < NN; k++) if (!R.lk[k] && R.dR.a[k] < 200) { const [i, j] = kij(k); let nl = 0; for (let d = 0; d < 8; d++) { const q = nbr(k, d);
    if (q >= 0 && R.lk[q]) nl++; } if (nl > bv) { bv = nl; b = k; } }
    ent.push({ t: "tour", ij: kij(b), v: 0.15 + 0.2 * r(), q: R.unit[b] }); }
  const E = (t) => ent.find((e) => e.t === t), fl = [];
  U.forEach((x, q) => { if (x.crop > 0.4) fl.push({ k: "Үр тариа", a: [R.U[q].ci, R.U[q].cj], b: E("mill").ij, v: x.crop * 0.15, col: "#ca8a04" });
    if (q !== 1) fl.push({ k: "Мал, мах", a: [R.U[q].ci, R.U[q].cj], b: E("meat").ij, v: x.heads * 0.01, col: "#a16207" }); });
  fl.push({ k: "Нүүрс", a: E("mine").ij, b: E("power").ij, v: 40 + 40 * r(), col: "#292524" }, { k: "Нүүрс (экспорт)", a: E("mine").ij, b: [NW - 1,
    R.roads[1].p.length ? kij(R.roads[1].p[R.roads[1].p.length - 1])[1] : NH / 2], v: 120 + 180 * r(), col: "#292524" });
  return (R.ec = { U, ent, fl, mu }); }
function icon(c, kd, x, y, s, col) { c.save(); c.translate(x, y); c.beginPath(); c.arc(0, 0, s, 0, TAU); c.fillStyle = col; c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = Math.max(1, s * 0.14); c.stroke();
  c.fillStyle = "#ffffff"; c.strokeStyle = "#ffffff"; const q = s * 0.55; c.lineWidth = Math.max(1, s * 0.16); c.lineCap = "round"; c.beginPath();
  if (kd === "mine" || kd === "mine2") { c.moveTo(-q, -q); c.lineTo(q, q); c.moveTo(q, -q); c.lineTo(-q, q); c.stroke(); c.beginPath(); c.moveTo(-q * 1.1, -q * 0.6); c.lineTo(-q * 0.6, -q * 1.1); c.moveTo(q * 1.1,
    -q * 0.6); c.lineTo(q * 0.6, -q * 1.1); c.stroke(); }
  else if (kd === "power") { c.moveTo(q * 0.2, -q * 1.1); c.lineTo(-q * 0.6, q * 0.1); c.lineTo(0, q * 0.1); c.lineTo(-q * 0.2, q * 1.1); c.lineTo(q * 0.6, -q * 0.1); c.lineTo(0, -q * 0.1); c.closePath(); c.fill(); }
  else if (kd === "mill" || kd === "farm") { c.moveTo(0, q * 1.1); c.lineTo(0, -q); c.stroke(); for (let m = 0; m < 3; m++) { c.beginPath(); c.ellipse(-q * 0.35, -q * 0.6 + m * q * 0.55, q * 0.32, q * 0.17, -0.6, 0,
    TAU);
      c.ellipse(q * 0.35, -q * 0.6 + m * q * 0.55, q * 0.32, q * 0.17, 0.6, 0, TAU); c.fill(); } }
  else if (kd === "meat") { c.moveTo(-q, q); c.lineTo(-q, -q * 0.2); c.lineTo(-q * 0.33, -q * 0.7); c.lineTo(-q * 0.33, -q * 0.2); c.lineTo(q * 0.33, -q * 0.7); c.lineTo(q * 0.33, -q * 0.2); c.lineTo(q, -q * 0.7);
    c.lineTo(q, q); c.closePath(); c.fill(); }
  else if (kd === "dairy") { c.moveTo(0, -q * 1.1); c.quadraticCurveTo(q, q * 0.2, 0, q); c.quadraticCurveTo(-q, q * 0.2, 0, -q * 1.1); c.fill(); }
  else { c.moveTo(-q, q * 0.7); c.lineTo(0, -q); c.lineTo(q, q * 0.7); c.closePath(); c.fill(); }
  c.restore(); }
M.econ = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), disp: 0, log: [] };
  let R = null, T = null, E = null, Dg = [], stat = {};
  const S = scene(X, K, G, "Эдийн засгийн зураг"), ov = S.ov, oc = S.oc, brd = S.brd, cols = [];
  for (let q = 0; q < 8; q++) { const g0 = new T3.Group(), bx = SEC.map((s) => K.mesh(K.boxGeo(), s[1])); bx.forEach((b) => g0.add(b)); X.tag(g0, "3D диаграмм — салбар бүрийн бүтээгдэхүүн (өндөр ∝ тэрбум ₮)");
    cols.push({ g: g0, bx }); }
  const fac = K.sculpt("gcrb-fac", (s) => s.box(0.2, 0.09, 0.13, 0, 0, 0, "#cbd5e1").box(0.2, 0.025, 0.13, 0, 0.09, 0, "#64748b").cyl(0.016, 0.02, 0.24, 0.06, 0, 0.03, "#9ca3af"));
  const mine = K.sculpt("gcrb-mine", (s) => s.box(0.018, 0.22, 0.018, -0.05, 0, 0, "#475569").box(0.018, 0.22, 0.018, 0.05, 0, 0, "#475569").box(0.13, 0.018, 0.03, 0, 0.21, 0, "#475569")
    .cyl(0.035, 0.035, 0.012, 0, 0.23, 0, "#b91c1c").cone(0.12, 0.08, 0.16, 0, 0.02, "#292524"));
  X.tag(fac, "Дулааны цахилгаан станц (яндангаас утаа)"); X.tag(mine, "Нүүрсний уурхайн босоо амны цамхаг ба овоолго");
  const NS = G.low ? 16 : 30, smoke = G.parts(NS, { size: 0.09, color: "#d1d5db" }), sm0 = Array.from({ length: NS }, (_, q) => q / NS); let smO = null;
  function build() { R = region(st.seed); E = econ(R); if (!T) T = terr(G, R, S, null, "Газрын гадарга — баг, аж ахуйн нэгж"); else T.set(R.gW, { rebase: true });
    const tot = SEC.map((_, s) => E.U.reduce((a, x) => a + x.v[s], 0)); X.bars(SEC.map((s, q) => [s[0], +tot[q].toFixed(2), s[1]])); stat.tot = tot.reduce((a, b) => a + b, 0); stat.sec = tot;
    const pw = E.ent.find((e) => e.t === "power"), mn = E.ent.find((e) => e.t === "mine"); placeIn(T, fac, pw.ij[0], pw.ij[1]); placeIn(T, mine, mn.ij[0], mn.ij[1]);
    smO = T.c2w(pw.ij[0], pw.ij[1], 0.24); smO.x += 0.06; smO.z += 0.03; layout(); }
  function layout() {
    const F = S.OF, u = F.s / 5, tmax = Math.max(...E.U.map((x) => x.tot)), vmax = Math.max(...E.U.map((x) => Math.max(...x.v))), bw = 5 * u;
    Dg = E.U.map((x, q) => { const x0 = F.X(R.U[q].ci), y0 = F.Y(R.U[q].cj); let r;
      if (P.dg === "bar") { const H = P.size === "prop" ? +P.dmax * u * Math.max(...x.v) / vmax : +P.dmax * u * 0.8; r = Math.max(bw * 2.9, H / 2 + 2 * u); }
      else r = P.size === "prop" ? +P.dmax / 2 * u * Math.sqrt(x.tot / tmax) : +P.dmax / 2 * u * 0.75;
      return { q, x0, y0, x: x0, y: y0, r }; });
    if (st.disp && P.dg !== "icon") for (let it = 0; it < 120; it++) { let mv = false;
      for (let a = 0; a < Dg.length; a++) for (let b = a + 1; b < Dg.length; b++) { const A = Dg[a], Bq = Dg[b], dx = Bq.x - A.x, dy = Bq.y - A.y, d = Math.hypot(dx, dy) || 0.01, need = A.r + Bq.r + 3 * u;
        if (d < need) { const pu = (need - d) / 2, ux = dx / d, uy = dy / d; A.x -= ux * pu; A.y -= uy * pu; Bq.x += ux * pu; Bq.y += uy * pu; mv = true; } }
      for (const D0 of Dg) { D0.x = clamp(D0.x, F.ox + D0.r, F.ox + F.W - D0.r); D0.y = clamp(D0.y, F.oy + D0.r, F.oy + F.H - D0.r); } if (!mv) break; }
    let ovn = 0; if (P.dg !== "icon") for (let a = 0; a < Dg.length; a++) for (let b = a + 1; b < Dg.length; b++) if (Math.hypot(Dg[a].x - Dg[b].x, Dg[a].y - Dg[b].y) < Dg[a].r + Dg[b].r) ovn++;
    stat.ov = ovn; stat.min = P.dg === "icon" ? NaN : Math.min(...Dg.map((d) => d.r * 2)) / u; stat.fl = E.fl.reduce((a, f) => a + f.v, 0);
    draw(); }
  const order = (x) => (P.ord === "size" ? SEC.map((_, s) => s).sort((a, b) => x.v[b] - x.v[a]) : [0, 1, 2, 3, 4]);
  function draw() {
    const c = oc, F = S.OF, u = F.s / 5; c.clearRect(0, 0, ov.width, ov.height);
    rast(c, F, (k) => { const h0 = hexRGB(LC[R.lc[k]][1]), f = shf(R, k, 0.82, 0.22); return [(h0[0] * 0.45 + 140) * f, (h0[1] * 0.45 + 140) * f, (h0[2] * 0.45 + 140) * f]; }, true);
    pLake(c, F, R, { name: false }); pRiv(c, F, R, { wm: "ord", wmax: 2.2, col: "#60a5fa" }); pRoads(c, F, R, { cas: false }); pUnits(c, F, R, "#6d28d9", 1.3); pTowns(c, F, R, { fs: 9.5 });
    if (P.flow) { const vm = Math.max(...E.fl.map((f) => f.v));
      E.fl.slice().sort((a, b) => b.v - a.v).forEach((f) => { const A = [F.X(f.a[0]), F.Y(f.a[1])], Bq = [F.X(f.b[0]), F.Y(f.b[1])], wd = Math.max(1, 12 * u * f.v / vm), dx = Bq[0] - A[0], dy = Bq[1] - A[1];
        const cx = (A[0] + Bq[0]) / 2 - dy * 0.2, cy = (A[1] + Bq[1]) / 2 + dx * 0.2, an = Math.atan2(Bq[1] - cy, Bq[0] - cx), hs = Math.max(6 * u, wd * 2.2);
        c.strokeStyle = c.fillStyle = f.col; c.globalAlpha = 0.78; c.lineWidth = wd; c.lineCap = "butt"; c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo(cx, cy, Bq[0] - Math.cos(an) * hs * 0.8,
          Bq[1] - Math.sin(an) * hs * 0.8); c.stroke();
        c.beginPath(); c.moveTo(Bq[0], Bq[1]); c.lineTo(Bq[0] - Math.cos(an - 0.5) * hs, Bq[1] - Math.sin(an - 0.5) * hs); c.lineTo(Bq[0] - Math.cos(an + 0.5) * hs, Bq[1] - Math.sin(an + 0.5) * hs); c.closePath();
          c.fill(); c.globalAlpha = 1; }); }
    if (P.dg === "icon") { const vm = Math.max(...E.ent.map((e) => e.v)); E.ent.forEach((e) => icon(c, e.t, F.X(e.ij[0]), F.Y(e.ij[1]),
      (P.size === "prop" ? +P.dmax / 2 * Math.sqrt(e.v / vm) : +P.dmax * 0.3) * u + 3 * u, SEC[ENT[e.t][1]][1])); }
    else { const vmax = Math.max(...E.U.map((x) => Math.max(...x.v))), bw = 5 * u;
      Dg.forEach((D0) => { const x = E.U[D0.q]; if (Math.hypot(D0.x - D0.x0, D0.y - D0.y0) > 2) { c.beginPath(); c.moveTo(D0.x0, D0.y0); c.lineTo(D0.x, D0.y); c.strokeStyle = "#334155"; c.lineWidth = 1 * u; c.stroke();
          c.beginPath(); c.arc(D0.x0, D0.y0, 2 * u, 0, TAU); c.fillStyle = "#334155"; c.fill(); }
        if (P.dg === "pie") { let a = -Math.PI / 2; for (const s of order(x)) { const da = x.v[s] / (x.tot || 1) * TAU; if (da <= 0) continue; c.beginPath(); c.moveTo(D0.x, D0.y); c.arc(D0.x, D0.y, D0.r, a, a + da);
          c.closePath();
            c.fillStyle = SEC[s][1]; c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 0.8 * u; c.stroke(); a += da; } c.beginPath(); c.arc(D0.x, D0.y, D0.r, 0, TAU); c.strokeStyle = "#1f2937"; c.lineWidth = 0.8 * u;
              c.stroke(); }
        else { const H = P.size === "prop" ? +P.dmax * u : +P.dmax * u * 0.8 / (Math.max(...x.v) / vmax || 1), base = D0.y + D0.r * 0.6;
          c.fillStyle = "rgba(255,255,255,.75)"; c.fillRect(D0.x - bw * 2.9, base - D0.r * 1.5, bw * 5.8, D0.r * 1.5 + 2 * u);
          order(x).forEach((s, m) => { const h = H * x.v[s] / vmax; c.fillStyle = SEC[s][1]; c.fillRect(D0.x - bw * 2.5 + m * bw, base - h, bw * 0.9, h); });
          c.beginPath(); c.moveTo(D0.x - bw * 2.7, base); c.lineTo(D0.x + bw * 2.7, base); c.strokeStyle = "#111827"; c.lineWidth = 1 * u; c.stroke(); } }); }
    T.overlay(ov); board(); vis3d(); }
  function board() {
    const c = sheet(brd, "Эдийн засгийн зураг", "тэрбум ₮, сургалтын утга"), BF = mapOn(c, ov); sbar(c, BF, BF.ox + 12, BF.oy + BF.H - 14); north(c, BF.ox + BF.W - 22, BF.oy + 30);
    let y = card(c, 664, 44, 348, 320, "Домог");
    if (P.dg === "icon") y = lgd(c, 674, y - 4, 330, E.ent.map((e) => [ENT[e.t][0], SEC[ENT[e.t][1]][1], "fn", (q, x, yy) => icon(q, e.t, x, yy, 9, SEC[ENT[e.t][1]][1])]), { lh: 24, s: 12.5 });
    else { y = lgd(c, 674, y - 4, 330, SEC.map((s) => [s[0], s[1]]), { lh: 22, s: 12.5 });
      if (P.size === "prop" && P.dg === "pie") { const tmax = Math.max(...E.U.map((x) => x.tot)); [tmax, tmax / 4].forEach((v, q) => { const r = +P.dmax / 2 * Math.sqrt(v / tmax); c.beginPath(); c.arc(700,
        y + 28 - r + 20, r, 0, TAU);
          c.strokeStyle = "#334155"; c.lineWidth = 1; c.stroke(); tx(c, nf(v, 1) + " тэрбум ₮", 740 + q * 0, y + 48 - 2 * r + q * 0, { s: 12, w: 700 }); }); y += 62; }
      else y = lns(c, [P.dg === "pie" ? "Бүх бялуу ижил хэмжээтэй (бүтэц л харуулна)" : "Баганын өндөр — нэг масштаб (бүх багт)"], 676, y + 8, 330, 20, 12.5); }
    if (P.flow) lgd(c, 674, Math.max(y + 2, 262), 330, [["Үр тариа, мах, нүүрс — зузаан ∝ ачаа", "#a16207", "line", { lw: 6 }], ["Нүүрс (экспорт)", "#292524", "line", { lw: 9 }]], { lh: 24, s: 12.5 });
    y = card(c, 664, 372, 348, 260, "Салбарын бүтэц ба шалгалт");
    let x0 = 676; const W0 = 324; stat.sec.forEach((v, q) => { const w = W0 * v / (stat.tot || 1); c.fillStyle = SEC[q][1]; c.fillRect(x0, y, w, 18); x0 += w; }); y += 28;
    const lead = stat.sec.indexOf(Math.max(...stat.sec));
    lns(c, [[`Нийт ${nf(stat.tot, 1)} тэрбум ₮ · тэргүүлэх: ${SEC[lead][0]} ${nf(stat.sec[lead] / stat.tot * 100, 0)} %`, "#0f172a", 700],
      [`Диаграммын давхцал: ${P.dg === "icon" ? "—" : stat.ov}`, stat.ov === 0 ? "#15803d" : "#b45309", 700], [`Хамгийн жижиг диаграмм: ${nf(stat.min, 0)} px`, stat.min >= 8 ? "#15803d" : "#b45309"],
      [`Салбарын дараалал: ${P.ord === "fix" ? "тогтмол (12 цагаас, цагийн зүүний дагуу)" : "нэгж бүрд өөр"}`], [`Урсгалын нийт ачаа: ${nf(stat.fl, 0)} мян. тн/жил`],
      [st.disp ? "Диаграммыг шилжүүлж, заагч шугамаар холбосон" : "Диаграмм нэгжийн төвд"]], 676, y + 2, 324, 22, 13);
    c.fillStyle = "#ffffff"; c.fillRect(12, 452, 640, 180); c.strokeStyle = "#cbd5e1"; c.strokeRect(12.5, 452.5, 639, 179);
    tx(c, "Баг бүрийн бүтээгдэхүүн, тэрбум ₮", 24, 468, { s: 14, w: 800 }); const tm = Math.max(...E.U.map((x) => x.tot));
    E.U.forEach((x, q) => { const yy = 484 + q * 18, w = 380 * x.tot / tm; tx(c, R.U[q].n, 24, yy + 7, { s: 12, w: 700, max: 120 }); let xx = 150;
      SEC.forEach((s, m) => { const ww = w * x.v[m] / (x.tot || 1); c.fillStyle = s[1]; c.fillRect(xx, yy, ww, 14); xx += ww; }); tx(c, nf(x.tot, 1), xx + 6, yy + 7, { s: 12, w: 700 }); });
    brd.dirty(); }
  function vis3d() { const F = S.OF, tmax = Math.max(...E.U.map((x) => x.tot)), cs = T.W / (NW - 1), w = cs * 1.6;
    cols.forEach((cl, q) => { const D0 = Dg[q], x = E.U[q]; cl.g.visible = !!D0 && P.dg !== "icon"; if (!cl.g.visible) return; const [i, j] = F.inv(D0.x, D0.y); placeIn(T, cl.g, i, j); let yy = 0;
      order(x).forEach((s, m) => { const b = cl.bx[s], h = Math.max(0.002, 1.3 * x.v[s] / tmax); if (P.dg === "bar") { b.position.set((m - 2) * w * 0.55, 0, 0); b.scale.set(w * 0.5, h, w * 0.5);
        } else { b.position.set(0, yy, 0); b.scale.set(w, h, w); yy += h; } }); }); }
  function score() {
    const Lg = st.log, c1 = Lg.some((r) => r[0] === "pie" && r[1] === "prop" && r[2] === "fix"), c2 = Lg.some((r) => r[0] === "bar"), c3 = Lg.some((r) => r[0] !== "icon" && r[3] === 0);
    const c4 = Lg.some((r) => r[0] !== "icon" && r[1] === "prop" && r[4] >= 8), c5 = Lg.some((r) => r[5]), c6 = Lg.some((r) => r[0] === "icon");
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Бялуу диаграммыг хэмжээ ∝ нийт бүтээгдэхүүн, салбарын тогтмол дараалалтай зурсан (20)<br>${ok(c2)} Багана диаграммтай харьцуулсан (15)<br>` +
      `${ok(c3)} Диаграмм давхцалгүй (хэмжээ эсвэл шилжүүлэлтээр) (20)<br>${ok(c4)} Хамгийн жижиг диаграмм ≥ 8 px (пропорциональ үед) (15)<br>${ok(c5)} Бүтээгдэхүүний урсгалыг (зузаан ∝ ачаа) харуулсан (15)<br>` +
      `${ok(c6)} Аж ахуйн нэгжийн тэмдэгт зураг бүртгэсэн (15)<br>Нийт бүтээгдэхүүн ${nf(stat.tot, 1)} тэрбум ₮ — салбарын бүтэц, ачааны хэмжээ сургалтын утга. ` +
      "Бялууны салбарыг бүх нэгжид ижил дарааллаар (12 цагаас цагийн зүүний дагуу) байрлуулахад нэгжүүдийг шууд харьцуулж болно.");
    X.step(5); }
  return {
    title: "Эдийн засгийн зураг: диаграмм-зураг, салбарын бүтэц, тэмдэгт, урсгал",
    goal: "Баг бүрийн эдийн засгийн <b>салбарын бүтэц</b>-ийг бялуу, <b>багана диаграмм</b>-аар газрын зураг дээр байрлуулах; диаграммын хэмжээг нийт бүтээгдэхүүнтэй пропорциональ болгох, " +
      "салбарын <b>тогтмол дараалал</b>, <b>давхцлыг арилгах</b>; аж ахуйн нэгжийн <b>тэмдэгт</b>, бүтээгдэхүүний <b>урсгалын зураг</b> (зузаан ∝ ачаа) зохиох.",
    kit: ["8 багийн эдийн засаг (5 салбар, тэрбум ₮)", "8 аж ахуйн нэгж (уурхай, станц, үйлдвэр, ферм)", "Бүтээгдэхүүний урсгал (мян. тн/жил)", "3D диаграмм-багана", "Газар ашиглалтын суурь"],
    theory: "<b>Диаграмм-зураг (картодиаграмм)</b> — нутаг дэвсгэрийн нэгж бүр дээр диаграмм: бялуу — бүтэц (хувь), багана — хэмжээ. Бялууны талбай ∝ нийт утга → r = r<sub>max</sub>√(V/V<sub>max</sub>); " +
      "хамгийн жижиг нь ≥ 8 px байх ёстой. Салбарыг бүх нэгжид <i>ижил дарааллаар</i>, 12 цагаас цагийн зүүний дагуу. Давхцвал — хэмжээг багасгах эсвэл диаграммыг шилжүүлж заагч шугамаар холбоно.<br>" +
      "<b>Тэмдэгт арга</b> — цэгэн объект (уурхай, үйлдвэр) — геометр/дүрст тэмдэг, өнгө = салбар, хэмжээ ∝ үйлдвэрлэл. <b>Урсгалын зураг</b> — сум, зузаан ∝ ачааны хэмжээ (мян. тн/жил). Утга — сургалтын.",
    safety: "Компьютерийн ажил. Аж ахуйн нэгжийн нууц мэдээллийг (орлого, борлуулалт) жижиг нэгжид задлан харуулахгүй — статистикийн нууцлалын дүрэм. Уурхай, үйлдвэрт хээрийн ажил хийхэд " +
      "аюулгүй байдлын зааварчилгаа авч, хамгаалах хувцас (малгай, гутал) өмсөнө.",
    steps: ["Бялуу диаграммын зургаас салбарын бүтцийг уншина.", "Хэмжээг «пропорциональ», дарааллыг «тогтмол» болгоно.", "Давхцлыг хэмжээгээр эсвэл «Давхцлыг арилгах»-аар засаж «Зураг бүртгэх».",
      "Багана диаграмм, аж ахуйн нэгжийн тэмдэгт зурагтай харьцуулна.", "«Бүтээгдэхүүний урсгал»-ыг асааж ачааны чиглэлийг уншина.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "dg", n: "Дүрслэл", opts: [["pie", "Бялуу (дугуй) диаграмм"], ["bar", "Багана диаграмм"], ["icon", "Аж ахуйн нэгжийн тэмдэгт"]], v: "pie" },
      { k: "size", n: "Хэмжээ", opts: [["fix", "Тогтмол хэмжээ"], ["prop", "Нийт бүтээгдэхүүнтэй пропорциональ"]], v: "fix" },
      { k: "dmax", n: "Диаграммын хамгийн их хэмжээ", u: "px", min: 12, max: 48, step: 2, v: 40 },
      { k: "ord", n: "Салбарын дараалал", opts: [["size", "Хэмжээгээр (нэгж бүрд өөр)"], ["fix", "Тогтмол (12 цагаас)"]], v: "size" },
      { k: "flow", n: "Бүтээгдэхүүний урсгал", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Зураг бүртгэх", icon: "rec", pri: true }, { k: "disp", n: "Давхцлыг арилгах", icon: "move" }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Салбар", y: "Бүтээгдэхүүн, тэрбум ₮", type: "line", series: [] },
    cols: ["Дүрслэл", "Хэмжээ", "Дараалал", "Давхцал", "Хамгийн жижиг, px", "Урсгал"],
    view: S.view,
    reset() { st.seed = seed0(); st.disp = 0; st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) { if (k === "flow") { draw(); if (P.flow) X.step(4); } else { layout(); if (k === "size" || k === "ord") X.step(1); if (k === "dg" && P.dg !== "pie") X.step(3); } },
    onAction(k) {
      if (k === "rec") { X.row([{ pie: "бялуу", bar: "багана", icon: "тэмдэгт" }[P.dg], P.size === "prop" ? "пропорциональ" : "тогтмол", P.ord === "fix" ? "тогтмол" : "өөр", P.dg === "icon" ? "—" : stat.ov,
          nf(stat.min, 0), P.flow ? "тийм" : "үгүй"]);
        st.log.push([P.dg, P.size, P.ord, P.dg === "icon" ? -1 : stat.ov, Number.isFinite(stat.min) ? +stat.min.toFixed(1) : 0, P.flow ? 1 : 0]); if (st.log.length > 40) st.log.shift();
        X.note(`Бүртгэв: давхцал ${P.dg === "icon" ? "—" : stat.ov}`); if (stat.ov === 0 && P.dg !== "icon") X.step(2); }
      else if (k === "disp") { st.disp = st.disp ? 0 : 1; layout(); X.act("disp", { n: st.disp ? "Төвд буцаах" : "Давхцлыг арилгах" });
        X.note(st.disp ? `Шилжүүлэв: давхцал ${stat.ov}` : "Диаграммыг нэгжийн төвд буцаав"); }
      else if (k === "new") { st.seed = seed0(); st.disp = 0; build(); X.note("Шинэ бүс нутаг (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (!smO) return; for (let q = 0; q < NS; q++) { sm0[q] = (sm0[q] + dt * 0.25) % 1; const t = sm0[q]; smoke.set(q, smO.x + t * 0.25 + Math.sin(q * 7.1 + t * 6) * 0.02,
      smO.y + t * 0.9, smO.z + Math.cos(q * 3.3) * 0.03 * t); }
      smoke.flush(); },
    read: () => [["Нийт бүтээгдэхүүн", nf(stat.tot, 1), "тэрбум ₮"], ["Тэргүүлэх салбар", stat.sec ? SEC[stat.sec.indexOf(Math.max(...stat.sec))][0] : "—"], ["Диаграммын давхцал",
      P.dg === "icon" ? "—" : String(stat.ov)],
      ["Хамгийн жижиг диаграмм", nf(stat.min, 0), "px"], ["Урсгалын нийт ачаа", nf(stat.fl, 0), "мян. тн/жил"], ["Аж ахуйн нэгж", String(E ? E.ent.length : 0)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, disp: st.disp, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.disp = s.disp ? 1 : 0;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 6).map((r) => [oneOf(r[0], ["pie", "bar", "icon"], "pie"), oneOf(r[1], ["fix", "prop"], "fix"), oneOf(r[2], ["size", "fix"], "size"),
        Math.round(num(r[3], -1, 99, 0)), num(r[4], 0, 999, 0), r[5] ? 1 : 0]);
      if (sd !== st.seed) { st.seed = sd; build(); } else layout();
      X.act("disp", { n: st.disp ? "Төвд буцаах" : "Давхцлыг арилгах" });
    },
    dispose() {},
  };
};

/* ======================= trans — тээврийн сүлжээний зураг ======================= */
const VSP = [80, 50, 30], RCL = ["#dc2626", "#2563eb", "#16a34a"]; // хурд, км/ц (сургалтын) · схемийн шугамын өнгө
const ISC = ["#1a9850", "#66bd63", "#a6d96a", "#d9ef8b", "#fee08b", "#fdae61", "#f46d43", "#d73027"];
M.trans = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), log: [] };
  let R = null, T = null, tmin = null, ISO = [], stat = {}, eF = [], roadW = [], vs = [];
  const S = scene(X, K, G, "Тээврийн сүлжээний зураг"), ov = S.ov, oc = S.oc, brd = S.brd, NV = G.low ? 6 : 10, trucks = [];
  for (let q = 0; q < NV; q++) { const m = K.sculpt("gcrb-truck", (s) => s.box(0.09, 0.04, 0.045, -0.015, 0.004, 0, "#f59e0b").box(0.035, 0.045, 0.045, 0.05, 0.004, 0, "#1e3a8a")); K.root.add(m);
    X.tag(m, "Ачааны машин (хурд — замын ангиллаар)"); trucks.push(m); }
  const VN = { topo: "замын ангилал", flow: "ачааны урсгал", iso: "изохрон", sch: "схем (метро хэлбэр)" };
  function build() { R = region(st.seed); if (!T) T = terr(G, R, S, null, "Газрын гадарга — замын сүлжээ"); else T.set(R.gW, { rebase: true });
    flows(); const r = rng(hash(st.seed, "tk")), ord = R.roads.map((x, q) => q).filter((q) => R.roads[q].cls < 2);
    roadW = R.roads.map((rd) => rd.sm.filter((_, q) => q % 2 === 0 || q === rd.sm.length - 1).map(([i, j]) => T.c2w(i, j, 0.012)));
    vs = trucks.map((_, q) => { const e = ord[q % ord.length]; return [e, r() * (roadW[e].length - 1), r() < 0.5 ? 1 : -1]; }); calc(); }
  function flows() { // таталцлын загвар: T = k·Pa·Pb / t^1.6, хамгийн хурдан замаар хуваарилна (тн/хоног, сургалтын)
    const nT = R.towns.length, n = nT + 2, D = Array.from({ length: n }, () => new Array(n).fill(Infinity)), NX = Array.from({ length: n }, () => new Array(n).fill(-1)), EI = Array.from({ length: n },
      () => new Array(n).fill(-1));
    for (let a = 0; a < n; a++) D[a][a] = 0;
    R.roads.forEach((rd, q) => { const t = rd.len / VSP[rd.cls]; if (t < D[rd.a][rd.b]) { D[rd.a][rd.b] = D[rd.b][rd.a] = t; EI[rd.a][rd.b] = EI[rd.b][rd.a] = q; NX[rd.a][rd.b] = rd.b; NX[rd.b][rd.a] = rd.a; } });
    for (let m = 0; m < n; m++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (D[a][m] + D[m][b] < D[a][b]) { D[a][b] = D[a][m] + D[m][b]; NX[a][b] = NX[a][m]; }
    const Pp = R.towns.map((t) => t.pop).concat([30000, 60000]), r = rng(hash(st.seed, "fl")); eF = R.roads.map(() => 0);
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { if (!Number.isFinite(D[a][b])) continue; const v = a >= nT && b >= nT ? 300 + 400 * r() : 2.2e-6 * Pp[a] * Pp[b] / Math.max(0.2, D[a][b]) ** 1.6;
      let cur = a; for (let s = 0; s < n && cur !== b; s++) { const nx = NX[cur][b]; if (nx < 0) break; const e = EI[cur][nx]; if (e >= 0) eF[e] += v; cur = nx; } }
    stat.fmax = Math.max(...eF); }
  function calc() {
    const off = +P.off, cost = grid(NW, NH, 0, CELL), rc = new Int8Array(NN).fill(-1), cap = R.towns[0];
    for (const rd of R.roads) for (const k of rd.p) if (rc[k] < 0 || rd.cls < rc[k]) rc[k] = rd.cls;
    for (let k = 0; k < NN; k++) cost.a[k] = R.lk[k] ? 0 : rc[k] >= 0 ? 60 / (VSP[rc[k]] * 1000) : 60 / (off * 1000) * (1 + R.sl.a[k] / 12) * (R.ord[k] >= 3 ? 3 : 1);
    tmin = costDist(cost, [[cap.i, cap.j]]); const lv = []; for (let m = +P.iso; m <= 120; m += +P.iso) lv.push(m); ISO = contours(tmin, lv);
    let tot = 0, p30 = 0, a60 = 0; const cur = new Float64Array(25); for (let k = 0; k < NN; k++) { const t = tmin.a[k], p = R.popG[k]; tot += p; if (t <= 30) p30 += p; if (t <= 60) a60 += CA; for (let m = 0; m < 25;
      m++) if (t <= m * 5) cur[m] += p; }
    stat.p30 = p30 / tot * 100; stat.a60 = a60; X.plotSet(0, Array.from(cur, (v, m) => [m * 5, +(v / tot * 100).toFixed(2)]));
    let n0 = 0, n1 = 0, l0 = 0, l1 = 0; for (const rd of R.roads) { const s = dp(rd.sm, +P.gen / CELL); n0 += rd.sm.length; n1 += s.length; l0 += plen(rd.sm); l1 += plen(s); }
    stat.ret = n1 / n0 * 100; stat.lch = (l1 / l0 - 1) * 100; stat.len = R.roads.reduce((a, rd) => a + rd.len, 0);
    let dv = 0, dl = 0, ls = 0; for (const rd of R.roads) { const sp = schem(rd), A = sp[0], Z = sp[sp.length - 1], ca = Math.atan2(Z[1] - A[1], Z[0] - A[0]);
      for (let q = 1; q < sp.length; q++) { const L1 = Math.hypot(sp[q][0] - sp[q - 1][0], sp[q][1] - sp[q - 1][1]), an = Math.atan2(sp[q][1] - sp[q - 1][1], sp[q][0] - sp[q - 1][0]);
        dv += Math.abs(((an - ca) * 180 / Math.PI + 540) % 360 - 180) * L1; dl += L1; ls += L1; } }
    stat.dev = dl ? dv / dl : 0; stat.slr = ls * CELL / 1000 / (stat.len || 1);
    draw(); }
  const nodeIJ = (q) => (q < R.towns.length ? [R.towns[q].i, R.towns[q].j] : null);
  function schem(rd) { const A = nodeIJ(rd.a) || kij(rd.p[0]), Z = nodeIJ(rd.b) || kij(rd.p[rd.p.length - 1]);
    if (!P.oct) return [A, Z]; const dx = Z[0] - A[0], dy = Z[1] - A[1], m = Math.min(Math.abs(dx), Math.abs(dy)); return [A, [A[0] + Math.sign(dx) * m, A[1] + Math.sign(dy) * m], Z]; }
  function draw() {
    const c = oc, F = S.OF, u = F.s / 5, v = P.view; c.clearRect(0, 0, ov.width, ov.height);
    if (v === "iso") { const iv = +P.iso; rast(c, F, (k) => { const t = tmin.a[k]; if (!(t === t)) return null; const b = Math.min(ISC.length - 1, Math.floor(t / iv)), h0 = hexRGB(ISC[b]), f = shf(R, k, 0.8, 0.25);
      return [h0[0] * f, h0[1] * f, h0[2] * f]; }, false); }
    else pBase(c, F, R, v === "sch" ? "white" : v === "flow" ? "gray" : "pale");
    if (v !== "sch") { pLake(c, F, R, { name: false }); pRiv(c, F, R, { wm: "ord", wmax: 2.2, col: "#60a5fa" }); }
    if (v === "topo") { const Ps = pRoads(c, F, R, { tol: +P.gen, cas: true });
      R.roads.forEach((rd) => { for (let q = 1; q < rd.p.length - 1; q++) { const k = rd.p[q]; if (R.ord[k] >= 2 && !R.lk[k]) { const [i, j] = kij(k), [i2, j2] = kij(rd.p[q + 1]), an = Math.atan2(j2 - j, i2 - i);
        c.save(); c.translate(F.X(i), F.Y(j)); c.rotate(an); c.fillStyle = "#ffffff"; c.strokeStyle = "#111827"; c.lineWidth = 1 * u; c.fillRect(-4 * u, -3.5 * u, 8 * u, 7 * u); c.strokeRect(-4 * u, -3.5 * u, 8 * u,
          7 * u); c.restore(); break; } } });
      if (+P.gen > 0) Ps.forEach((p) => p.forEach(([i, j]) => { c.beginPath(); c.arc(F.X(i), F.Y(j), 1.3 * u, 0, TAU); c.fillStyle = "#111827"; c.fill(); })); }
    else if (v === "flow") { R.roads.forEach((rd) => pl(c, F, rd.sm, "#9ca3af", 1.2 * u)); const fm = stat.fmax || 1;
      R.roads.map((rd, q) => q).sort((a, b) => eF[a] - eF[b]).forEach((q) => { const rd = R.roads[q], w = Math.max(1, +P.wsc * u * eF[q] / fm); pl(c, F, rd.sm, "rgba(185,28,28,.72)", w);
        const m = rd.sm[Math.floor(rd.sm.length / 2)]; if (eF[q] > fm * 0.12) tx(c, nf(eF[q], 0), F.X(m[0]), F.Y(m[1]) - w / 2 - 6 * u, { s: 9 * u, w: 800, a: "center", c: "#7f1d1d", halo: "rgba(255,255,255,.9)" });
          }); }
    else if (v === "iso") { R.roads.forEach((rd) => pl(c, F, rd.sm, RDS[rd.cls][0], (rd.cls ? 1.4 : 2.2) * u));
      for (const cc of ISO) for (const l of cc.lines) { pl(c, F, l, "#1f2937", (cc.level % 60 === 0 ? 1.8 : 1) * u); if (l.length > 16) { const p = l[Math.floor(l.length / 2)];
        tx(c, nf(cc.level, 0) + "′", F.X(p[0]), F.Y(p[1]), { s: 9 * u, w: 800, a: "center", c: "#111827", halo: "rgba(255,255,255,.9)" }); } } }
    else { R.roads.forEach((rd) => { const sp = schem(rd); pl(c, F, sp, "#ffffff", (rd.cls ? 5.5 : 7) * u); pl(c, F, sp, RCL[rd.cls], (rd.cls ? 3.4 : 4.8) * u); });
      R.towns.forEach((t) => { const x = F.X(t.i), y = F.Y(t.j), r = (t.cap ? 6 : 4) * u; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = "#ffffff"; c.fill(); c.strokeStyle = "#111827";
        c.lineWidth = (t.cap ? 2.4 : 1.6) * u; c.stroke();
        tx(c, t.n, x + r + 3 * u, y, { s: 10 * u, w: 800, c: "#111827", halo: "rgba(255,255,255,.95)" }); }); }
    if (v !== "sch") pTowns(c, F, R, { fs: 10 });
    T.overlay(ov); board(); }
  function board() {
    const c = sheet(brd, "Тээврийн зураг — " + VN[P.view], "хурд, ачаа — сургалтын утга"), BF = mapOn(c, ov); if (P.view !== "sch") { sbar(c, BF, BF.ox + 12, BF.oy + BF.H - 14); north(c, BF.ox + BF.W - 22, BF.oy + 30); }
    let y = card(c, 664, 44, 348, 300, "Домог"); const v = P.view;
    if (v === "topo") y = lgd(c, 674, y - 4, 330, [[RDS[0][3], RDS[0][0], "line", { lw: 7, cas: RDS[0][0] }], [RDS[1][3], RDS[1][0], "line", { lw: 5.5, cas: RDS[1][0] }],
      [RDS[2][3], RDS[2][0], "line", { lw: 1.6, dash: [5, 3] }], ["Гүүр", "#ffffff", "fn", (q, x, yy) => { q.fillStyle = "#fff"; q.strokeStyle = "#111827"; q.fillRect(x - 6, yy - 5, 12, 10); q.strokeRect(x - 6,
        yy - 5, 12, 10); }],
      ["Сумын төв / тосгон", "#111827", "dot", { r: 5 }]], { lh: 26, s: 12.5 });
    else if (v === "flow") { y = lgd(c, 674, y - 4, 330, [[`${nf(stat.fmax, 0)} тн/хоног`, "#b91c1c", "line", { lw: +P.wsc }], [`${nf(stat.fmax / 2, 0)} тн/хоног`, "#b91c1c", "line", { lw: +P.wsc / 2 }],
      [`${nf(stat.fmax / 8, 0)} тн/хоног`, "#b91c1c", "line", { lw: Math.max(1, +P.wsc / 8) }]], { lh: 30, s: 12.5 }); y = lns(c, ["Зузаан ∝ ачааны эргэлт (хоёр чиглэл)", "Таталцлын загвар + транзит"], 676, y + 8,
        324, 20, 12.5); }
    else if (v === "iso") { const iv = +P.iso; y = lgd(c, 674, y - 4, 330, ISC.slice(0, Math.min(8, Math.ceil(120 / iv))).map((col, q) => [`${q * iv}–${(q + 1) * iv} мин`, col]), { lh: 22, s: 12.5 }); }
    else y = lgd(c, 674, y - 4, 330, [["Улсын чанартай зам", RCL[0], "line", { lw: 5 }], ["Орон нутгийн зам", RCL[1], "line", { lw: 4 }], ["Хээрийн зам", RCL[2], "line", { lw: 4 }],
      ["Буудал (суурин)", "#ffffff", "dot", { r: 5 }]], { lh: 26, s: 12.5 });
    y = card(c, 664, 352, 348, 280, "Хэмжилт");
    lns(c, [[`Замын нийт урт ${nf(stat.len, 1)} км`, "#0f172a", 700], [`Ерөнхийлөлт ${nf(+P.gen, 0)} м: орой ${nf(stat.ret, 0)} %, урт ${nf(stat.lch, 1)} %`,
      stat.ret < 60 && Math.abs(stat.lch) < 5 ? "#15803d" : "#334155"],
      [`30 мин-д хүрэх хүн ам: ${nf(stat.p30, 1)} %`], [`60 мин-д хүрэх талбай: ${nf(stat.a60, 0)} км²`], [`Замгүй газрын хурд: ${P.off} км/ц`], [`Хамгийн их ачаа: ${nf(stat.fmax, 0)} тн/хоног`],
      [`Схем: чиглэлийн гажилт ${nf(stat.dev, 1)}°, урт ×${nf(stat.slr, 2)}`, P.oct ? "#15803d" : "#334155"]], 676, y + 2, 324, 22, 13);
    c.fillStyle = "#ffffff"; c.fillRect(12, 452, 640, 180); c.strokeStyle = "#cbd5e1"; c.strokeRect(12.5, 452.5, 639, 179);
    lns(c, [["Тээврийн зургийн дүрэм", "#0f172a", 800], "• Замын шатлал: өргөн, өнгө, хүрээ (casing) — эхлээд бүх хүрээ, дараа нь дүүргэлт (уулзвар цэвэр).",
      "• Ерөнхийлөлт: Дуглас–Пойкер — тэвчлээс бага муруйлтыг хасна (урт бага зэрэг богиносно).", "• Урсгалын зураг: зузаан ∝ ачаа; изохрон: сумын төвөөс тэнцүү хугацааны шугам.",
      "• Схем: геометрийг орхиж холбоос, дарааллыг хадгална (45°-ын чиглэл)."], 24, 474, 616, 26, 13.5);
    brd.dirty(); }
  function score() {
    const Lg = st.log, c1 = Lg.some((r) => r[0] === "topo" && r[1] > 0 && r[2] < 60 && Math.abs(r[3]) < 5), c2 = Lg.some((r) => r[0] === "flow");
    const c3 = new Set(Lg.filter((r) => r[0] === "iso").map((r) => r[6])).size >= 2, c4 = Lg.some((r) => r[0] === "sch" && r[7]), c5 = new Set(Lg.map((r) => r[0])).size >= 4;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 25 : 0), io = Lg.filter((r) => r[0] === "iso");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Замыг ерөнхийлж оройг < 60 % болгоод уртыг < 5 % өөрчилсөн (20)<br>${ok(c2)} Ачааны урсгалын зураг бүртгэсэн (15)<br>` +
      `${ok(c3)} Изохроныг 2-оос олон замгүй хурдаар харьцуулсан (20)` + (io.length ? " — " + io.slice(-3).map((r) => `${r[6]} км/ц: 30 мин-д ${nf(r[4], 0)} %`).join(", ") : "") +
      `<br>${ok(c4)} Схем зургийг 45°-ын чиглэлээр шулуутгасан (20)<br>${ok(c5)} 4 зураглалыг бүгдийг бүртгэсэн (25)<br>` +
      "Схем зураг байршлын нарийвчлалыг золиосолж холбоос, буудлын дарааллыг тод харуулна; изохрон нь хүртээмжийг (эмнэлэг, сургууль) төлөвлөхөд хэрэглэгдэнэ. Хурд, ачаа — сургалтын утга.");
    X.step(5); }
  return {
    title: "Тээврийн сүлжээний зураг: замын ангилал, ерөнхийлөлт, урсгал, изохрон, схем",
    goal: "Замын <b>ангиллын шатлал</b>-ыг шугамын тэмдгээр (өргөн, өнгө, хүрээ) харуулах; <b>Дуглас–Пойкер</b>-ээр ерөнхийлж оройн тоо ба уртын өөрчлөлтийг хэмжих; ачааны <b>урсгалын зураг</b> " +
      "(зузаан ∝ ачаа), сумын төвөөс <b>изохрон</b> (хүрэх хугацаа) байгуулах; сүлжээг <b>схем (метро)</b> хэлбэрт хялбарчилж гажилтыг үнэлэх.",
    kit: ["Зохиомол сүлжээ: 3 ангиллын зам, 8 суурин, 2 гарц", "Ерөнхийлөлт (Дуглас–Пойкер)", "Таталцлын урсгалын загвар", "Хугацааны өртгийн гадарга (изохрон)", "Схемчлэл (45°)", "3D ачааны машин"],
    theory: "<b>Шатлал:</b> улсын чанартай зам — өргөн, улаан, хар хүрээтэй; орон нутгийн — шар; хээрийн — тасархай. Хүрээг (casing) бүх замд эхлээд, дүүргэлтийг дараа нь зурна.<br>" +
      "<b>Дуглас–Пойкер:</b> төгсгөлийн хоёр цэгийг холбосон шулуунаас хамгийн хол оройг ε-оос хол бол хадгалж, хоёр хэсэгт давтана.<br>" +
      "<b>Урсгал:</b> T<sub>ab</sub> = k·P<sub>a</sub>·P<sub>b</sub>/t<sub>ab</sub><sup>1.6</sup> " +
      "— хамгийн хурдан замаар хуваарилна; шугамын зузаан ∝ T. <b>Изохрон:</b> хугацааны өртөг = 1/хурд (зам — 80/50/30 км/ц, замгүй — налуугаар удаашрах), Дийкстра; тэнцүү хугацааны шугам.<br>" +
      "<b>Схем:</b> зангилааг шулуун/45°-ын хэрчмээр холбож байршлыг гажуудуулна (чиглэлийн гажилт ≤ 22.5°). Утга — сургалтын.",
    safety: "Замын хээрийн хэмжилт (хөдөлгөөний тооллого, GNSS): тусгах хантааз, замын хажуугийн аюулгүй бүсэд зогсож, хөдөлгөөний эсрэг харж ажиллана. Хээрийн замд жолоодохдоо хурдаа хасч, " +
      "гол гатлахдаа гүнийг урьдчилан шалгана.",
    steps: ["«Замын ангилал» зураглалд шугамын тэмдгийг уншина.", "Ерөнхийлөлтийн тэвчлийг өсгөж оройн тоо < 60 %, уртын өөрчлөлт < 5 % болох утгыг олж бүртгэнэ.",
      "«Ачааны урсгал» — хамгийн ачаалалтай хэсгийг олно.", "«Изохрон» — замгүй газрын хурдыг 2-оос олон утгаар харьцуулж бүртгэнэ.", "«Схем» — 45°-ын чиглэлийг асааж гажилтыг бүртгэнэ.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "view", n: "Зураглал", opts: [["topo", "Замын ангилал (топографийн)"], ["flow", "Ачааны урсгал (зузаан = ачаа)"], ["iso", "Изохрон (хүрэх хугацаа)"], ["sch", "Схем (метро хэлбэр)"]], v: "topo" },
      { k: "gen", n: "Ерөнхийлөлтийн тэвчил (Дуглас–Пойкер)", u: "м", min: 0, max: 1500, step: 150, v: 0 },
      { k: "wsc", n: "Урсгалын хамгийн их зузаан", u: "px", min: 4, max: 24, step: 2, v: 14 },
      { k: "iso", n: "Изохроны интервал", opts: [[10, "10 мин"], [15, "15 мин"], [20, "20 мин"], [30, "30 мин"]], v: 15 },
      { k: "off", n: "Замгүй газрын хурд", u: "км/ц", min: 4, max: 30, step: 2, v: 12 },
      { k: "oct", n: "Схем: 45°-ын чиглэлд шулуутгах", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Зураг бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Сумын төв хүртэлх хугацаа, мин", y: "Хүрэх хүн ам, %", type: "line", series: [{ n: "Хуримтлагдсан хүн ам", c: "#16a34a" }] },
    cols: ["Зураглал", "Тэвчил, м", "Орой, %", "Урт, %", "30 мин, %", "Ачаа max, тн/хоног", "Замгүй хурд", "Гажилт, °"],
    view: S.view,
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) { if (k === "view") { draw(); X.step(P.view === "topo" ? 0 : P.view === "flow" ? 2 : P.view === "iso" ? 3 : 4); } else if (k === "wsc") draw(); else { calc(); if (k === "gen") X.step(1);
      if (k === "oct") X.step(4); } },
    onAction(k) {
      if (k === "rec") { const v = P.view; X.row([VN[v], nf(+P.gen, 0), nf(stat.ret, 0), nf(stat.lch, 1), nf(stat.p30, 1), nf(stat.fmax, 0), `${P.off} км/ц`, v === "sch" ? nf(stat.dev, 1) : "—"]);
        st.log.push([v, +P.gen, +stat.ret.toFixed(1), +stat.lch.toFixed(2), +stat.p30.toFixed(1), Math.round(stat.fmax), +P.off, P.oct ? 1 : 0]); if (st.log.length > 40) st.log.shift();
        X.note(`Бүртгэв: ${VN[v]}`); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ бүс нутаг (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (!vs.length) return;
      vs.forEach((s, q) => { const W = roadW[s[0]], m = trucks[q]; if (!W || W.length < 2) { m.visible = false; return; } s[1] += s[2] * dt * VSP[R.roads[s[0]].cls] / 22;
        if (s[1] >= W.length - 1) { s[1] = W.length - 1.001; s[2] = -1; } else if (s[1] <= 0) { s[1] = 0; s[2] = 1; }
        const a = Math.floor(s[1]), t = s[1] - a, A0 = W[a], B0 = W[Math.min(W.length - 1, a + 1)]; m.visible = true; m.position.set(A0.x + (B0.x - A0.x) * t, A0.y + (B0.y - A0.y) * t, A0.z + (B0.z - A0.z) * t);
        m.rotation.y = -Math.atan2((B0.z - A0.z) * s[2], (B0.x - A0.x) * s[2]); }); },
    read: () => [["Замын нийт урт", nf(stat.len, 1), "км"], ["Оройн тоо (ерөнхийлсөн)", nf(stat.ret, 0), "%"], ["Уртын өөрчлөлт", nf(stat.lch, 1), "%"], ["30 мин-д хүрэх хүн ам", nf(stat.p30, 1), "%"],
      ["60 мин-д хүрэх талбай", nf(stat.a60, 0), "км²"], ["Хамгийн их ачаа", nf(stat.fmax, 0), "тн/хоног"], ["Схемийн чиглэлийн гажилт", nf(stat.dev, 1), "°"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [oneOf(r[0], ["topo", "flow", "iso", "sch"], "topo"), num(r[1], 0, 1500, 0), num(r[2], 0, 100, 100), num(r[3], -100, 100, 0),
        num(r[4], 0, 100, 0), num(r[5], 0, 1e6, 0), num(r[6], 4, 30, 12), r[7] ? 1 : 0]);
      if (sd !== st.seed) { st.seed = sd; build(); } else calc();
    },
    dispose() {},
  };
};

/* ======================= iso — изошугамын зураг ======================= */
const IVR = { t: { n: "Изотерм", q: "7-р сарын дундаж агаарын темп.", u: "°C", st: { s: 0.5, m: 1, l: 2 }, cm: "temp", d: 1, sd: 0.2 },
  p: { n: "Изохиет", q: "Жилийн хур тунадас", u: "мм", st: { s: 10, m: 25, l: 50 }, cm: "prec", d: 0, sd: 8 },
  b: { n: "Изобар", q: "Далайн түвшинд шилжүүлсэн даралт", u: "гПа", st: { s: 1, m: 2, l: 4 }, cm: "div", d: 1, sd: 0.3 } };
const IMN = { tin: "Шугаман (TIN)", idw: "IDW (p = 2)", nn: "Ойрын станц" };
M.iso = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), hand: [], log: [], guide: 0 };
  let R = null, T = null, pts = [], tin = null, au = null, lv = [], cv = {}, hs = {}, edges = [], cand = [], ref = new Map();
  const S = scene(X, K, G, "Изошугамын зураг"), ov = S.ov, oc = S.oc, brd = S.brd, inst = { t: [], p: [], b: [] }, hm = [];
  const MK = { t: (s) => { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.box(0.008, 0.1, 0.008, x * 0.028, 0, z * 0.028, "#e5e7eb"); s.box(0.08, 0.065, 0.07, 0, 0.1, 0, "#f8fafc").box(0.09, 0.01, 0.08,
    0, 0.165, 0, "#cbd5e1"); },
    p: (s) => s.cyl(0.006, 0.006, 0.07, 0, 0, 0, "#64748b").cyl(0.026, 0.024, 0.08, 0, 0.07, 0, "#cbd5e1").cyl(0.027, 0.027, 0.006, 0, 0.15, 0, "#94a3b8"),
    b: (s) => s.cyl(0.005, 0.005, 0.22, 0, 0, 0, "#94a3b8").box(0.05, 0.05, 0.03, 0, 0.03, 0, "#334155").sph(0.012, 0.035, 0.22, 0, "#e2e8f0").sph(0.012, -0.035, 0.22, 0, "#e2e8f0").box(0.07, 0.004, 0.004, 0, 0.22, 0,
      "#94a3b8") };
  const MKN = { t: "Метеорологийн бүхээг (агаарын термометр)", p: "Тунадас хэмжигч", b: "Цаг уурын шон (барометр, анемометр)" };
  const V = () => IVR[P.v], stp = () => V().st[P.step];
  function truth(k) { const [i, j] = kij(k), z = R.gW.a[k], N = noise(hash(st.seed, "iso", P.v));
    if (P.v === "t") return 26.5 - 0.0065 * z - 0.9 * i / NW + 0.25 * N.n2(i / 14, j / 14);
    if (P.v === "p") { const a = R.asp.a[k], ww = a >= 0 ? -Math.cos((a - 315) * D2R) * Math.min(1, R.sl.a[k] / 8) : 0; return 150 + 0.2 * (z - R.s.min) + 45 * Math.max(0, ww) + 40 * j / NH + 12 * N.n2(i / 10, j / 10); }
    const r = rng(hash(st.seed, "low")), cx = (0.3 + 0.4 * r()) * NW, cy = (0.3 + 0.4 * r()) * NH; return 1016 - 11 * Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / (2 * 35 * 35)) + 0.03 * i + 0.4 * N.n2(i / 20, j / 20); }
  function build() { R = region(st.seed); if (!T) T = terr(G, R, S, onPick, "Газрын гадарга — дарж миний изошугамын орой нэмнэ"); else T.set(R.gW, { rebase: true });
    const r = rng(hash(st.seed, "stn")); cand = []; for (let t = 0; t < 4000 && cand.length < 40; t++) { const i = 3 + Math.floor(r() * (NW - 6)), j = 3 + Math.floor(r() * (NH - 6)), k = j * NW + i;
      if (R.lk[k] || cand.some((c) => (c[0] - i) ** 2 + (c[1] - j) ** 2 < 64)) continue; cand.push([i, j, r.g()]); }
    data(); }
  function data() { // станцын утга, TIN, автомат интерполяц, хөндлөн шалгалт
    const v = V(); pts = cand.slice(0, +P.n).map(([i, j, e]) => { const val = truth(j * NW + i) + e * v.sd; return { x: i, y: j, v: +val.toFixed(v.d) }; });
    tin = interp(pts, NW, NH, { method: "tin" }); edges = []; const seen = new Set(); for (const tr of delaunay(pts)) for (let q = 0; q < 3; q++) { const a = tr[q], b = tr[(q + 1) % 3],
      key = a < b ? a + "|" + b : b + "|" + a;
      if (!seen.has(key)) { seen.add(key); edges.push([a, b]); } }
    cv = {}; for (const m of ["tin", "idw", "nn"]) cv[m] = cvRmse(pts, { method: m, p: 2 }); ref = new Map(); auto(); }
  function auto() { au = P.meth === "tin" ? tin : interp(pts, NW, NH, { method: P.meth, p: 2 }); const s = gstats(pts.map((p) => p.v)), d = stp(); lv = []; for (let x = Math.ceil(s.min / d) * d; x <= s.max + 1e-9;
    x += d) lv.push(+x.toFixed(3));
    if (lv.length > 40) lv = lv.slice(0, 40); evalH(); }
  const curL = () => lv[clamp(Math.round(+P.lv) - 1, 0, Math.max(0, lv.length - 1))];
  const refL = (L) => { const key = P.v + "|" + P.n + "|" + L; if (!ref.has(key)) ref.set(key, lines0(tin, [L])); return ref.get(key); };
  const mine = () => st.hand.filter((h) => h.v === P.v && h.p.length >= 1);
  function evalH() { const H = mine(); let dsum = 0, dn = 0, wrong = 0, cross = 0, nl = 0;
    for (const h of H) { if (h.p.length < 2) continue; nl++; const rl = refL(h.L), sm = []; h.p.forEach((p, q) => { sm.push(p); if (q) sm.push([(p[0] + h.p[q - 1][0]) / 2, (p[1] + h.p[q - 1][1]) / 2]); });
      if (rl.length) for (const p of sm) { let d = Infinity; for (const l of rl) d = Math.min(d, lineD(p, l)); dsum += d * CELL / 1000; dn++; }
      for (let q = 1; q < h.p.length; q++) for (const [a, b] of edges) { const A = pts[a], Bq = pts[b]; if ((A.v - h.L) * (Bq.v - h.L) > 0 && segX(h.p[q - 1], h.p[q], [A.x, A.y], [Bq.x, Bq.y])) wrong++; } }
    for (let a = 0; a < H.length; a++) for (let b = a + 1; b < H.length; b++) if (H[a].L !== H[b].L) for (let q = 1; q < H[a].p.length; q++) for (let m = 1; m < H[b].p.length; m++) if (segX(H[a].p[q - 1], H[a].p[q],
      H[b].p[m - 1], H[b].p[m])) cross++;
    hs = { nl, dev: dn ? dsum / dn : NaN, wrong, cross }; draw(); }
  function vcol(x) { const s = gstats(pts.map((p) => p.v)), t = clamp((x - s.min) / ((s.max - s.min) || 1), 0, 1); return cmap(V().cm, V().cm === "div" ? 1 - 2 * t : t); }
  function draw() {
    const c = oc, F = S.OF, u = F.s / 5, sh = P.show, d = stp(), v = V(); c.clearRect(0, 0, ov.width, ov.height);
    if (sh === "hand") pBase(c, F, R, "hyps");
    else rast(c, F, (k) => { const x = au.a[k]; if (!(x === x)) { const q = 225 * shf(R, k, 0.8, 0.2); return [q, q, q]; } const b = (Math.floor(x / d) + 0.5) * d, col = vcol(b), f = shf(R, k, 0.85, 0.2);
      return [col[0] * f, col[1] * f, col[2] * f]; });
    pLake(c, F, R, { name: false });
    if (sh === "hand") for (const [a, b] of edges) pl(c, F, [[pts[a].x, pts[a].y], [pts[b].x, pts[b].y]], "rgba(71,85,105,.45)", 0.8 * u, [3 * u, 3 * u]);
    if (sh !== "hand") for (const cc of contours(au, lv)) for (const l of cc.lines) { pl(c, F, l, sh === "both" ? "#1d4ed8" : "#1f2937", 1.1 * u); if (l.length > 14) { const p = l[Math.floor(l.length / 2)];
      tx(c, nf(cc.level, v.d), F.X(p[0]), F.Y(p[1]), { s: 9 * u, w: 800, a: "center", c: "#111827", halo: "rgba(255,255,255,.9)" }); } }
    if (st.guide) { const L = curL(); for (const [a, b] of edges) { const A = pts[a], Bq = pts[b]; if ((A.v - L) * (Bq.v - L) < 0) { const t = (L - A.v) / (Bq.v - A.v), x = F.X(A.x + (Bq.x - A.x) * t),
      y = F.Y(A.y + (Bq.y - A.y) * t);
      c.beginPath(); c.arc(x, y, 2.6 * u, 0, TAU); c.strokeStyle = "#ea580c"; c.lineWidth = 1.4 * u; c.stroke(); } } }
    for (const h of mine()) { const cur = h.L === curL(); pl(c, F, h.p, "#ffffff", 4.4 * u); pl(c, F, h.p, cur ? "#dc2626" : "#9f1239", 2.4 * u);
      h.p.forEach((p) => { c.beginPath(); c.arc(F.X(p[0]), F.Y(p[1]), 2 * u, 0, TAU); c.fillStyle = "#dc2626"; c.fill(); });
      const e = h.p[h.p.length - 1]; tx(c, nf(h.L, v.d), F.X(e[0]) + 5 * u, F.Y(e[1]) - 5 * u, { s: 9.5 * u, w: 800, c: "#9f1239", halo: "rgba(255,255,255,.95)" }); }
    pts.forEach((p) => { const x = F.X(p.x), y = F.Y(p.y); c.beginPath(); c.arc(x, y, 2.6 * u, 0, TAU); c.fillStyle = "#111827"; c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 1 * u; c.stroke();
      tx(c, nf(p.v, v.d), x + 3.5 * u, y - 4 * u, { s: 8.5 * u, w: 700, c: "#111827", halo: "rgba(255,255,255,.9)" }); });
    T.overlay(ov); board(); place3d(); }
  function board() {
    const v = V(), c = sheet(brd, `${v.n}ийн зураг — ${v.q}, ${v.u}`, "станцын хэмжилт"), BF = mapOn(c, ov), d = stp(); sbar(c, BF, BF.ox + 12, BF.oy + BF.H - 14); north(c, BF.ox + BF.W - 22, BF.oy + 30);
    let y = card(c, 664, 44, 348, 210, "Домог"); const s = gstats(pts.map((p) => p.v));
    legendBar(c, (x) => vcol(x), s.min, s.max, 680, y + 8, 310, 16, v.u, { s: 12, color: "#1e293b" });
    y = lgd(c, 674, y + 48, 330, [[`Изошугам (интервал ${nf(d, v.d)} ${v.u})`, "#1f2937", "line", { lw: 1.5 }], ["Миний татсан шугам", "#dc2626", "line", { lw: 3 }], ["Цаг уурын станц, утга", "#111827", "dot",
      { r: 3.5 }],
      ["Станц хоорондын гурвалжны ирмэг", "#94a3b8", "line", { lw: 1, dash: [3, 3] }]], { lh: 22, s: 12.5 });
    y = card(c, 664, 262, 348, 370, "Хэмжилт ба дүрэм"); const L = curL(), okI = d >= cv[P.meth];
    lns(c, [[`Станц ${pts.length} · изошугам ${lv.length} · одоо татах: ${nf(L, v.d)} ${v.u}`, "#0f172a", 700],
      [`Хөндлөн шалгалт RMSE: TIN ${nf(cv.tin, 2)}, IDW ${nf(cv.idw, 2)}, ойрын ${nf(cv.nn, 2)}`], [`Интервал ${nf(d, v.d)} ${okI ? "≥" : "<"} RMSE ${nf(cv[P.meth], 2)} (${IMN[P.meth]})`, okI ? "#15803d" : "#b91c1c",
        700], null,
      [`Миний шугам: ${hs.nl} · дундаж хазайлт ${nf(hs.dev, 2)} км`, hs.dev <= 0.6 ? "#15803d" : "#b45309", 700], [`Буруу ирмэгийг огтолсон: ${hs.wrong}`, hs.wrong ? "#b91c1c" : "#15803d"],
      [`Өөр түвшний шугамтай огтлолцсон: ${hs.cross}`, hs.cross ? "#b91c1c" : "#15803d"], null, ["Гар арга: гурвалжны ирмэг дээр", "#0f172a", 700], ["x = x₁ + (L − v₁)/(v₂ − v₁)·(x₂ − x₁)"],
      ["Шугам зөвхөн L-ийг хүрээлсэн ирмэгийг огтолно;", "#334155"], ["өөр түвшний изошугам хоорондоо огтлолцохгүй.", "#334155"]], 676, y + 2, 324, 22, 13);
    c.fillStyle = "#ffffff"; c.fillRect(12, 452, 640, 180); c.strokeStyle = "#cbd5e1"; c.strokeRect(12.5, 452.5, 639, 179);
    lns(c, [["Изошугам татах дараалал", "#0f172a", 800], "1. Станцуудыг гурвалжнаар холбоно (ирмэг бүрийн 2 утга).", "2. Ирмэг бүрд L түвшний цэгийг шугаман интерполяцаар олно.",
      "3. Цэгүүдийг гөлгөр муруйгаар холбоно — өндөр утгыг нэг талд нь үлдээнэ.", "4. Интервал тогтмол, интерполяцын алдаанаас (RMSE) бага биш."], 24, 474, 616, 26, 13.5);
    brd.dirty(); }
  function place3d() { for (const kd of ["t", "p", "b"]) { const L0 = inst[kd]; if (kd === P.v) while (L0.length < pts.length) { const m = K.sculpt("gcrb-st-" + kd, MK[kd]); X.tag(m, MKN[kd]); L0.push(m); }
      L0.forEach((m, q) => { const p = pts[q]; m.visible = kd === P.v && !!p; if (m.visible) placeIn(T, m, p.x, p.y); }); }
    const H = mine().find((h) => h.L === curL()), vx = H ? H.p : []; while (hm.length < vx.length) hm.push(T.mark(0, 0, "#dc2626", 0.55));
    hm.forEach((m, q) => { m.visible = q < vx.length; if (m.visible) T.place(m, vx[q][0], vx[q][1]); }); }
  function onPick(i, j) { if (P.show === "auto") { X.note("«Гараар татах» эсвэл «Харьцуулах» горимд шугам татна", true); return; } const L = curL(); if (L === undefined) return;
    let h = st.hand.find((x) => x.v === P.v && x.L === L); if (!h) { if (st.hand.length >= 6) st.hand.shift(); h = { v: P.v, L, p: [] }; st.hand.push(h); }
    if (h.p.length >= 30) { X.note("Нэг шугамд ≤ 30 орой", true); return; } h.p.push([i, j]); evalH(); X.step(1); }
  function score() {
    const Lg = st.log, c1 = Lg.some((r) => r[5] >= 2 && r[6] <= 0.6), c2 = Lg.some((r) => r[5] >= 2 && r[7] === 0), c3 = Lg.some((r) => r[8] === "both"), c4 = Lg.some((r) => r[2] >= r[4]);
    const c5 = new Set(Lg.map((r) => r[0])).size >= 2, sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 2-оос олон изошугамыг гараар ≤ 0.6 км хазайлттай татсан (25)<br>${ok(c2)} Дүрэм зөрчөөгүй: буруу ирмэг ба огтлолцол 0 (20)<br>` +
      `${ok(c3)} Гар ба автомат шугамыг харьцуулсан (15)<br>${ok(c4)} Интервалыг хөндлөн шалгалтын RMSE-ээс багагүй сонгосон (20)<br>${ok(c5)} 2-оос олон хэмжигдэхүүнээр (изотерм, изохиет, изобар) зурсан (20)<br>` +
      "Гар аргын лавлах шугам — гурвалжны (TIN) шугаман интерполяц. Агаарын темпийн босоо градиент −6.5 °C/км (стандарт агаар мандал); хур тунадас салхин талын энгэрт их — утга сургалтын.");
    X.step(5); }
  return {
    title: "Изошугамын зураг: станцын утгаас гараар ба интерполяцаар татах, интервал",
    goal: "Цаг уурын станцын утгаас <b>изошугам</b>-ыг (изотерм, изохиет, изобар) <b>гараар</b> — гурвалжны ирмэг дээр шугаман интерполяцаар — татах; <b>дүрэм</b> (буруу ирмэг огтлохгүй, " +
      "өөр түвшний шугам огтлолцохгүй)-ийг шалгах; <b>интервал</b>-ыг хөндлөн шалгалтын алдаатай харьцуулж сонгох; автомат интерполяцтай (TIN, IDW, ойрын станц) тулгах.",
    kit: ["8–40 цаг уурын станц (3D багаж)", "Станцын гурвалжин (Делоне)", "Интерполяц: TIN, IDW, ойрын станц", "Хөндлөн шалгалт (нэгийг хасах)", "Гараар татах хэрэгсэл (дарж орой нэмэх)"],
    theory: "<b>Изошугам</b> — ижил утгатай цэгүүдийг холбосон шугам: изотерм (темп.), изохиет (тунадас), изобар (даралт). <b>Гар арга:</b> станцуудыг гурвалжнаар холбож, L түвшинг хүрээлсэн " +
      "(v₁ < L < v₂) ирмэг бүр дээр x = x₁ + (L − v₁)/(v₂ − v₁)·(x₂ − x₁) цэгийг олж гөлгөр холбоно.<br><b>Дүрэм:</b> изошугам огтлолцохгүй, салаалахгүй; битүү эсвэл зургийн хүрээнд төгсөнө; " +
      "өндөр утга үргэлж нэг талд. <b>Интервал</b> тогтмол; интерполяцын алдаа (RMSE)-аас бага интервал хуурамч нарийвчлал үзүүлнэ.<br>" +
      "<b>IDW:</b> v = Σ(v<sub>i</sub>/d<sub>i</sub><sup>p</sup>)/Σ(1/d<sub>i</sub><sup>p</sup>). " +
      "Агаарын темп. өндрөөр −6.5 °C/км буурна. Утга — сургалтын.",
    safety: "Цаг уурын станцад: аянгатай үед шон, багажид ойртохгүй; өвөл мөстсөн шатаар болгоомжтой; термометрийн бүхээгийн хаалгыг богино онгойлгож (нар, биеийн дулаан нөлөөлнө) уншина.",
    steps: ["Хэмжигдэхүүн, станцын тоог сонгож станцын утгыг уншина.", "«Гараар татах» горимд гадарга дээр дарж сонгосон түвшний изошугамын оройг нэмнэ (ирмэгийн интерполяцаар).",
      "2-оос олон түвшинд шугам татаж дүрмийг шалгана, «Шалгаж бүртгэх».", "Интервалыг RMSE-тэй харьцуулж сонгоно.", "«Харьцуулах» горимд автомат шугамтай тулгаж, өөр хэмжигдэхүүнээр давтана.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "v", n: "Хэмжигдэхүүн", opts: [["t", "Изотерм — 7-р сарын темп., °C"], ["p", "Изохиет — жилийн тунадас, мм"], ["b", "Изобар — даралт, гПа"]], v: "t" },
      { k: "n", n: "Станцын тоо", min: 8, max: 40, step: 2, v: 16 },
      { k: "step", n: "Интервал", opts: [["s", "Жижиг"], ["m", "Дунд"], ["l", "Том"]], v: "s" },
      { k: "meth", n: "Автомат интерполяц", opts: [["tin", "Шугаман (TIN)"], ["idw", "IDW (p = 2)"], ["nn", "Ойрын станц"]], v: "tin" },
      { k: "show", n: "Харагдац", opts: [["hand", "Гараар татах"], ["auto", "Автомат"], ["both", "Харьцуулах (гар + автомат)"]], v: "hand" },
      { k: "lv", n: "Татах изошугам №", min: 1, max: 9, step: 1, v: 3 },
    ],
    actions: [{ k: "rec", n: "Шалгаж бүртгэх", icon: "rec", pri: true }, { k: "guide", n: "Ирмэгийн интерполяц харуулах", icon: "eye" }, { k: "undo", n: "Сүүлийн оройг хасах", icon: "reset" },
      { k: "clr", n: "Миний шугамуудыг арилгах", icon: "x" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Станцын тоо", y: "Хөндлөн шалгалтын RMSE", type: "both", series: [{ n: "TIN", c: "#2563eb" }, { n: "IDW", c: "#f97316" }, { n: "Ойрын станц", c: "#64748b" }] },
    cols: ["Хэмжигдэхүүн", "Станц", "Интервал", "Арга", "RMSE", "Интервал ≥ RMSE", "Миний шугам", "Хазайлт, км", "Дүрэм зөрчил"],
    view: S.view,
    reset() { st.seed = seed0(); st.hand = []; st.log = []; st.guide = 0; X.clearRows(); X.result(null); X.plotClear(); build(); X.act("guide", { n: "Ирмэгийн интерполяц харуулах" }); },
    onParam(k) { if (k === "v" || k === "n") { data(); X.step(0); } else if (k === "step" || k === "meth") { auto(); X.step(3); } else { evalH(); if (k === "show" && P.show === "both") X.step(4); } },
    onAction(k) {
      if (k === "rec") { const v = V(), d = stp(), rm = cv[P.meth], viol = hs.wrong + hs.cross;
        X.row([v.n, pts.length, `${nf(d, v.d)} ${v.u}`, IMN[P.meth], nf(rm, 2), d >= rm ? "✓" : "✗", hs.nl, nf(hs.dev, 2), viol]);
        st.log.push([P.v, pts.length, d, P.meth, Number.isFinite(rm) ? +rm.toFixed(3) : 99, hs.nl, Number.isFinite(hs.dev) ? +hs.dev.toFixed(3) : 99, viol, P.show]); if (st.log.length > 40) st.log.shift();
        ["tin", "idw", "nn"].forEach((m, q) => { if (Number.isFinite(cv[m])) X.plot(q, pts.length, +cv[m].toFixed(3)); }); if (hs.nl >= 2) X.step(2); X.note(`Бүртгэв: хазайлт ${nf(hs.dev, 2)} км, зөрчил ${viol}`); }
      else if (k === "guide") { st.guide = st.guide ? 0 : 1; X.act("guide", { n: st.guide ? "Интерполяцыг нуух" : "Ирмэгийн интерполяц харуулах" }); draw(); }
      else if (k === "undo") { const h = st.hand.find((x) => x.v === P.v && x.L === curL()); if (h && h.p.length) { h.p.pop(); if (!h.p.length) st.hand.splice(st.hand.indexOf(h), 1); evalH(); } }
      else if (k === "clr") { st.hand = st.hand.filter((h) => h.v !== P.v); evalH(); }
      else if (k === "new") { st.seed = seed0(); st.hand = []; build(); X.note("Шинэ өгөгдөл (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Станц", String(pts.length)], ["Интервал", nf(stp(), V().d), V().u], ["Изошугамын тоо", String(lv.length)], ["Татах түвшин", nf(curL(), V().d), V().u],
      ["Миний шугам: дундаж хазайлт", nf(hs.dev, 2), "км"], ["Дүрэм зөрчил", String((hs.wrong || 0) + (hs.cross || 0))], ["Хөндлөн шалгалт RMSE", nf(cv[P.meth], 2), V().u]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, hand: st.hand, log: st.log, guide: st.guide }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.guide = s.guide ? 1 : 0;
      st.hand = arr(s.hand, 6).filter((h) => h && typeof h === "object" && Array.isArray(h.p)).map((h) => ({ v: oneOf(h.v, ["t", "p", "b"], "t"), L: num(h.L, -1e4, 1e4, 0),
        p: h.p.slice(0, 30).filter((q) => Array.isArray(q) && q.length >= 2).map((q) => [Math.round(num(q[0], 0, NW - 1, 0)), Math.round(num(q[1], 0, NH - 1, 0))]) }));
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 9).map((r) => [oneOf(r[0], ["t", "p", "b"], "t"), Math.round(num(r[1], 0, 40, 0)), num(r[2], 0, 100, 1), oneOf(r[3], ["tin", "idw", "nn"],
        "tin"),
        num(r[4], 0, 1e4, 99), Math.round(num(r[5], 0, 9, 0)), num(r[6], 0, 1e4, 99), Math.round(num(r[7], 0, 1e4, 0)), oneOf(r[8], ["hand", "auto", "both"], "hand")]);
      if (sd !== st.seed) { st.seed = sd; build(); } else evalH();
      X.act("guide", { n: st.guide ? "Интерполяцыг нуух" : "Ирмэгийн интерполяц харуулах" });
    },
    dispose() {},
  };
};

/* ======================= atlas — атлас боловсруулах ======================= */
const PG = [{ k: "loc", n: "Байршил, засаг захиргаа" }, { k: "rel", n: "Рельеф" }, { k: "hyd", n: "Ус зүй" }, { k: "veg", n: "Ургамлан нөмрөг" }, { k: "pop", n: "Хүн ам" }, { k: "eco", n: "Эдийн засаг" }];
const BQ = [0, 2, 4, 5], ABC = ["А", "Б", "В", "Г", "Д", "Е"], LGN = { r: "баруун", b: "доор", n: "домоггүй" }, BSN = { gray: "саарал", hyps: "гипсометр", white: "цагаан" };
M.atlas = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), pg: [], pos: [], idx: 0, toc: 0, chk: 0, log: [] };
  let R = null, T = null, iss = {}, REL = null;
  const ovc = document.createElement("canvas"); ovc.width = G.low ? 512 : 640; ovc.height = ovc.width * 5 / 8; const oc = ovc.getContext("2d"), OF = frm(0, 0, ovc.width, ovc.height);
  const LT = SM ? { ts: 6.2, ta: [0, 0, 1.7] } : { ts: 6.2, ta: [-4.4, 0, 1.25] };
  const cards = PG.map((p) => G.board(512, 352, { w: SM ? 2.5 : 2.3, at: [0, 0, 0], tilt: -0.12, frame: false, title: "Атласын хуудас: " + p.n }));
  const cnt = G.board(1024, 640, SM ? { w: 7.6, at: [0, 4.85, -3.25], tilt: -0.05, title: "Агуулга, индекс, уялдаа" } : { w: 6.3, at: [3.75, 0, 1.15], tilt: -1.0, title: "Агуулга, индекс, уялдаа" });
  const shelf = K.sculpt(`gcrb-shelf|${SM ? 1 : 0}`, (s) => { if (SM) s.box(8.4, 0.08, 0.5, 0, 2.62, 0, "#8b6b4a").box(8.4, 0.08, 0.5, 0, 0.62, 0, "#8b6b4a"); else s.box(15.2, 0.1, 0.6, 0, 1.72, 0, "#8b6b4a");
    for (const x of SM ? [-4.1, 4.1] : [-7.5, 0, 7.5]) s.box(0.1, SM ? 2.7 : 1.75, 0.1, x, 0, 0, "#6b4f36"); });
  shelf.position.set(0, 0, SM ? -3.05 : -2.95); K.root.add(shelf); X.tag(shelf, "Атласын хуудсуудыг дарааллаар нь өлгөх тавиур");
  const placeCards = () => cards.forEach((b, q) => { const p = st.pos[q] - 1, sel = q === +P.pg; if (SM) b.g.position.set(-2.7 + (p % 3) * 2.7, p < 3 ? 2.72 : 0.72, -2.95);
    else b.g.position.set(-6.25 + p * 2.5, 1.82 + (sel ? 0.12 : 0), -2.85); });
  function fresh() { const r = rng(hash(st.seed, "atl")); st.pg = PG.map(() => ({ sc: r.pick([100, 150, 200]), lg: r.pick(["r", "b", "n"]), sym: r.pick(["c", "s"]), base: r.pick(["gray", "hyps", "white"]),
    mel: r() < 0.5 }));
    st.pg[0].sc = 100; st.pg[1].sc = 150; let p; do p = r.shuffle([1, 2, 3, 4, 5, 6]); while (p.every((v, q) => v === q + 1)); st.pos = p; st.idx = 0; st.toc = 0; st.chk = 0; }
  function build() { R = region(st.seed); REL = null; if (!T) T = G.terrain(R.gW, { size: LT.ts, hx: 4, at: LT.ta, color: "elev", tag: "Бүс нутгийн загвар — индекс тор", lift: 0.2 }); else T.set(R.gW,
    { rebase: true }); all(); }
  function check() { const pg = st.pg, same = (f, L0 = pg) => L0.every((p) => f(p) === f(L0[0]));
    iss = { sc: same((p) => p.sc), lg: same((p) => p.lg) && pg[0].lg !== "n", sym: same((p) => p.sym), base: same((p) => p.base, BQ.map((q) => pg[q])), mel: pg.every((p) => p.mel),
      ord: st.pos.every((v, q) => v === q + 1), idx: !!st.idx, toc: !!st.toc };
    iss.n = Object.values(iss).filter((v) => v === false).length; }
  const gref = (i, j) => ABC[clamp(Math.floor(i / ((NW - 1) / 6)), 0, 5)] + (clamp(Math.floor(j / ((NH - 1) / 4)), 0, 3) + 1);
  function idxGrid(c, F, u) { c.save(); c.strokeStyle = "rgba(190,18,60,.8)"; c.lineWidth = 1 * u; c.setLineDash([4 * u, 3 * u]);
    for (let q = 1; q < 6; q++) { const x = F.X(q * (NW - 1) / 6); c.beginPath(); c.moveTo(x, F.oy); c.lineTo(x, F.oy + F.H); c.stroke(); }
    for (let q = 1; q < 4; q++) { const y = F.Y(q * (NH - 1) / 4); c.beginPath(); c.moveTo(F.ox, y); c.lineTo(F.ox + F.W, y); c.stroke(); } c.setLineDash([]);
    for (let q = 0; q < 6; q++) tx(c, ABC[q], F.X((q + 0.5) * (NW - 1) / 6), F.oy + 7 * u, { s: 9 * u, w: 800, a: "center", c: "#be123c", halo: "rgba(255,255,255,.9)" });
    for (let q = 0; q < 4; q++) tx(c, String(q + 1), F.ox + 5 * u, F.Y((q + 0.5) * (NH - 1) / 4), { s: 9 * u, w: 800, a: "center", c: "#be123c", halo: "rgba(255,255,255,.9)" }); c.restore(); }
  function pageMap(c, F, q, pg) { const u = F.s / 5, k = PG[q].k, bs = BQ.includes(q) ? pg.base : "white";
    if (k === "rel") { pBase(c, F, R, "hyps"); if (!REL) { const s = R.s, lvl = []; for (let z = Math.ceil(s.min / 50) * 50; z < s.max; z += 50) lvl.push(z); REL = lines0(R.g, lvl); } for (const l of REL) pl(c, F, l,
      "rgba(120,72,30,.55)", 0.8 * u); }
    else if (k === "veg") { pBase(c, F, R, "white"); pCls(c, F, R.veg, VG, "col"); }
    else pBase(c, F, R, bs);
    if (k === "loc") { R.U.forEach((U0, m) => rast(c, F, (kk) => (R.unit[kk] === m ? [...hexRGB(["#fde68a", "#bbf7d0", "#bfdbfe", "#fbcfe8", "#ddd6fe", "#fed7aa", "#a5f3fc", "#e9d5ff"][m % 8]), 110] : null)));
      pUnits(c, F, R, "#6d28d9", 1.6); pRoads(c, F, R, { cas: true }); }
    pLake(c, F, R, { tint: k === "hyd", name: k === "hyd" || k === "loc" }); pRiv(c, F, R, { wm: k === "hyd" ? "ord" : "one", wmax: 4, col: RIVC });
    if (k === "pop") { const mx = Math.max(...R.towns.map((t) => t.pop)); R.towns.forEach((t) => { c.beginPath(); c.arc(F.X(t.i), F.Y(t.j), 22 * u * Math.sqrt(t.pop / mx), 0, TAU); c.fillStyle = "rgba(220,38,38,.5)";
      c.fill(); c.strokeStyle = "#fff"; c.stroke(); }); }
    if (k === "eco") { const E = econ(R); E.U.forEach((x, m) => { let a = -Math.PI / 2; const X0 = F.X(R.U[m].ci), Y0 = F.Y(R.U[m].cj), r = 9 * u; SEC.forEach((s, n) => { const da = x.v[n] / (x.tot || 1) * TAU;
      if (da <= 0) return;
      c.beginPath(); c.moveTo(X0, Y0); c.arc(X0, Y0, r, a, a + da); c.closePath(); c.fillStyle = s[1]; c.fill(); a += da; }); }); }
    pTowns(c, F, R, { sym: pg.sym, fs: 10, lab: k !== "veg" }); if (st.idx) idxGrid(c, F, u); }
  const PLG = { loc: () => [["Багийн хил", "#6d28d9", "line", { lw: 2, dash: [6, 3] }], ["Улсын зам", "#d92d20", "line", { lw: 3 }]], rel: () => [["Өндрийн шугам 50 м", "#78481e", "line", { lw: 1.5 }], ["Нам",
    "#9ccf86"], ["Өндөр", "#c9a46b"]],
    hyd: () => [["Гол (эрэмбээр)", RIVC, "line", { lw: 3 }], ["Нуур (гүнээр)", "#7fa8e0"]], veg: () => VG.slice(0, 5).map((v) => [v.n, v.c]), pop: () => [["Суурингийн хүн ам (√P)", "rgba(220,38,38,.5)", "dot",
      { r: 6 }]],
    eco: () => SEC.map((s) => [s[0], s[1]]) };
  function drawPage(q) { const b = cards[q], c = b.ctx, W = b.cw, H = b.ch, pg = st.pg[q], pos = st.pos[q], sel = q === +P.pg;
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); c.fillStyle = "#1e3a5f"; c.fillRect(0, 0, W, 30); tx(c, `${pos}. ${PG[q].n}`, 10, 15, { s: 15, w: 800, c: "#f8fafc", max: W - 120 });
    tx(c, "Атлас", W - 10, 15, { s: 12, w: 600, c: "#cbd5e1", a: "right" });
    const mw = Math.round(351 * 100 / pg.sc), mh = Math.round(mw * 80 / 128), mx = 12, my = 38, F = frm(mx, my, mw, mh); c.save(); c.beginPath(); c.rect(mx, my, mw, mh); c.clip(); pageMap(c, F, q, pg); c.restore();
    c.strokeStyle = "#0f172a"; c.lineWidth = 1.2; c.strokeRect(mx - 0.5, my - 0.5, mw + 1, mh + 1);
    if (pg.mel) { sbar(c, F, mx + 6, my + mh - 10); north(c, mx + mw - 14, my + 22, 0.7); }
    tx(c, `1:${nfi(pg.sc * 1000)}`, mx, my + mh + 12, { s: 11, w: 700, c: "#334155" });
    if (pg.lg !== "n") { const items = PLG[PG[q].k]().concat([["Суурин", "#111827", "fn", (cc, x, yy) => { cc.beginPath(); if (pg.sym === "s") cc.rect(x - 4, yy - 4, 8, 8); else cc.arc(x, yy, 4, 0, TAU);
      cc.fillStyle = "#fff"; cc.fill();
      cc.strokeStyle = "#111827"; cc.lineWidth = 1.3; cc.stroke(); }]]);
      if (pg.lg === "r") { tx(c, "Домог", 378, 46, { s: 12, w: 800 }); lgd(c, 374, 54, 136, items, { lh: 18, s: 10 }); }
      else { tx(c, "Домог", 12, my + mh + 30, { s: 12, w: 800 }); items.slice(0, 6).forEach((it, m) => lgd(c, 12 + (m % 3) * 166, my + mh + 36 + Math.floor(m / 3) * 18, 160, [it], { lh: 18, s: 10 })); } }
    tx(c, `— ${pos} —`, W / 2, H - 10, { s: 11, w: 700, c: "#64748b", a: "center" });
    if (sel) { c.strokeStyle = "#facc15"; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); } b.dirty(); }
  function drawCnt() { const c = cnt.ctx, W = cnt.cw; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, cnt.ch); c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 38);
    tx(c, "Атласын агуулга, индекс ба уялдааны шалгалт", 14, 19, { s: 18, w: 800, c: "#f8fafc", max: W - 28 });
    let y = card(c, 12, 48, 300, 270, "Агуулга");
    if (st.toc) PG.map((p, q) => [st.pos[q], p.n]).sort((a, b) => a[0] - b[0]).forEach(([v, n]) => { tx(c, n, 24, y + 4, { s: 14, w: 700, max: 220 }); tx(c, "х. " + v, 300, y + 4, { s: 14, w: 700, a: "right" });
      y += 30; });
    else lns(c, [["«Агуулга үүсгэх» дарна уу", "#b45309", 700]], 24, y + 4, 280);
    y = card(c, 12, 326, 300, 306, "Газар нэрийн индекс");
    if (st.idx) { const nm = R.towns.map((t) => [t.n, gref(t.i, t.j)]); if (R.lake) { let k0 = 0; for (let k = 0; k < NN; k++) if (R.lk[k]) { k0 = k; break; } nm.push([R.lake.name, gref(...kij(k0))]); }
      nm.push(...R.rivN.slice(0, 2).map((rv) => [rv.n, gref(...kij(rv.p[Math.floor(rv.p.length / 2)]))])); nm.sort((a, b) => a[0].localeCompare(b[0], "mn"));
      nm.slice(0, 12).forEach(([n, g]) => { tx(c, n, 24, y + 2, { s: 13, w: 600, max: 200 }); tx(c, g, 300, y + 2, { s: 13, w: 800, a: "right", c: "#be123c" }); y += 21; }); }
    else lns(c, [["Индекс тор (А–Е × 1–4) нэмээгүй", "#b45309", 700]], 24, y + 4, 280);
    y = card(c, 324, 48, 688, 300, "Хэв маягийн хүснэгт (хуудас бүр)"); const hd = ["Хуудас", "Масштаб", "Домог", "Суурин", "Суурь", "Масшт./хойд"], cx = [336, 560, 680, 780, 870, 960];
    hd.forEach((h, m) => tx(c, h, cx[m], y, { s: 12.5, w: 800, c: "#475569", a: m ? "center" : "left" })); y += 22;
    const maj = (f) => { const cn = {}; st.pg.forEach((p) => (cn[f(p)] = (cn[f(p)] || 0) + 1)); return Object.keys(cn).sort((a, b) => cn[b] - cn[a])[0]; };
    const mS = maj((p) => String(p.sc)), mL = maj((p) => p.lg), mY = maj((p) => p.sym), mB = maj((p) => (BQ.includes(st.pg.indexOf(p)) ? p.base : "—"));
    PG.map((p, q) => q).sort((a, b) => st.pos[a] - st.pos[b]).forEach((q) => { const p = st.pg[q], bad = (b0) => (b0 ? "#b91c1c" : "#0f172a"); if (q === +P.pg) { c.fillStyle = "#fef9c3"; c.fillRect(330, y - 11, 676,
      22); }
      tx(c, `${st.pos[q]}. ${PG[q].n}`, cx[0], y, { s: 13, w: 700, max: 210 }); tx(c, "1:" + nfi(p.sc * 1000), cx[1], y, { s: 13, w: 700, a: "center", c: bad(String(p.sc) !== mS) });
      tx(c, LGN[p.lg], cx[2], y, { s: 13, w: 700, a: "center", c: bad(p.lg !== mL || p.lg === "n") }); tx(c, p.sym === "s" ? "дөрвөлжин" : "тойрог", cx[3], y, { s: 13, w: 700, a: "center", c: bad(p.sym !== mY) });
      tx(c, BQ.includes(q) ? BSN[p.base] : "(сэдэв)", cx[4], y, { s: 13, w: 700, a: "center", c: bad(BQ.includes(q) && p.base !== mB) }); tx(c, p.mel ? "✓" : "✗", cx[5], y, { s: 14, w: 800, a: "center",
        c: bad(!p.mel) }); y += 26; });
    y = card(c, 324, 356, 688, 276, `Уялдааны шалгалт${st.chk ? ` — асуудал ${iss.n}` : ""}`);
    if (!st.chk) lns(c, [["«Уялдаа шалгах» дарж хуудсуудын нэгдмэл байдлыг шалгана.", "#b45309", 700], "Масштаб, домог, тэмдэг, суурь, масштабын шугам, дараалал, индекс, агуулга."], 336, y + 4, 660, 24, 14);
    else { const L0 = [[iss.sc, "Бүх хуудас ижил масштабтай (индекс тор, зай харьцуулах)"], [iss.lg, "Домог нэг байрлалд, бүх хуудсанд бий"], [iss.sym, "Суурин газрын тэмдэг ижил"],
        [iss.base, "Сэдэвчилсэн хуудасны суурь зураг ижил"], [iss.mel, "Хуудас бүрт масштабын шугам, хойд зүг"], [iss.ord, "Дараалал: байршил → байгаль → нийгэм, эдийн засаг"], [iss.idx,
          "Индекс тор ба нэрийн жагсаалт"], [iss.toc, "Агуулга"]];
      L0.forEach(([o, t], m) => { tx(c, (o ? "✓ " : "✗ ") + t, 336 + (m % 2) * 336, y + 6 + Math.floor(m / 2) * 30, { s: 13.5, w: 700, c: o ? "#15803d" : "#b91c1c", max: 326 }); }); }
    cnt.dirty(); }
  function terrDraw() { const c = oc, F = OF, u = F.s / 5; c.clearRect(0, 0, ovc.width, ovc.height); pBase(c, F, R, "pale"); pLake(c, F, R, { name: false }); pRiv(c, F, R, { wm: "ord", wmax: 3 }); pRoads(c, F, R, {});
    pTowns(c, F, R, { fs: 11 }); if (st.idx) idxGrid(c, F, u * 1.3); T.overlay(ovc); }
  function all() { check(); placeCards(); PG.forEach((_, q) => drawPage(q)); drawCnt(); terrDraw(); }
  function selParams() { const p = st.pg[+P.pg]; if (!p) return; X.setParam("sc", p.sc); X.setParam("lg", p.lg); X.setParam("sym", p.sym); X.setParam("base", p.base); X.setParam("mel", !!p.mel); X.setParam("pos",
    st.pos[+P.pg]); }
  function score() { check(); const W0 = { sc: 15, lg: 15, sym: 10, base: 10, mel: 10, ord: 20, idx: 10, toc: 10 }, N0 = { sc: "Масштаб нэгдсэн", lg: "Домог нэгдсэн, бүх хуудсанд", sym: "Суурингийн тэмдэг ижил",
      base: "Сэдэвчилсэн хуудасны суурь ижил", mel: "Масштабын шугам, хойд зүг бүх хуудсанд", ord: "Хуудасны логик дараалал", idx: "Индекс тор ба нэрийн жагсаалт", toc: "Агуулга" };
    let sc = 0; const L0 = Object.keys(W0).map((k) => { if (iss[k]) sc += W0[k]; return `${ok(iss[k])} ${N0[k]} (${W0[k]})`; });
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${L0.join("<br>")}<br>Бүртгэл: ${st.log.length}. Атласын хуудсууд нэг масштаб, нэг домог, нэг тэмдэглэгээтэй байхад уншигч хуудас хооронд шууд харьцуулж, ` +
      "индекс тороор газар нэрийг бүх хуудаснаас олно. Дараалал: ерөнхий (байршил) → байгалийн (рельеф, ус, ургамал) → нийгэм, эдийн засаг.");
    X.step(5); }
  return {
    title: "Атлас боловсруулах: нэгдсэн масштаб, домог, тэмдэг, дараалал, индекс",
    goal: "Нэг бүс нутгийн 6 сэдэвчилсэн хуудсыг <b>атлас</b> болгон угсрах: хуудас бүрийн <b>масштаб</b>, <b>домгийн байрлал</b>, суурингийн <b>тэмдэг</b>, суурь зураг, масштабын шугам/хойд зүгийг " +
      "нэгтгэх; <b>агуулгын дараалал</b>-ыг логик болгох; <b>индекс тор</b> ба газар нэрийн жагсаалт, <b>агуулга</b> гаргаж хуудсуудын <b>уялдаа</b>-г шалгах.",
    kit: ["6 атласын хуудас (байршил, рельеф, ус зүй, ургамал, хүн ам, эдийн засаг)", "Хэв маягийн хүснэгт", "Индекс тор А–Е × 1–4", "Уялдааны шалгалт (8 дүрэм)", "Бүс нутгийн 3D загвар"],
    theory: "<b>Атлас</b> — нэг зорилго, нэг төлөвлөгөөгөөр зохиосон газрын зургийн цогц. <b>Нэгдмэл байдал:</b> (1) суурь зургийн масштаб ижил — хуудас хооронд талбай, зайг шууд харьцуулна; " +
      "(2) домог нэг байрлалд, ижил тэмдэг (суурин, гол, хил) — уншигч дахин сурахгүй; (3) суурь зураг (сүүдэрлэлт, гол, хил) ижил; (4) масштабын шугам, хойд зүг хуудас бүрт.<br>" +
      "<b>Дараалал:</b> ерөнхий/байршил → байгалийн (рельеф, уур амьсгал, ус, хөрс, ургамал) → хүн ам → эдийн засаг. <b>Индекс тор</b> — үсэг × тоо (А–Е × 1–4); газар нэрийн жагсаалтад нүдийг заана.",
    safety: "Компьютерийн ажил. Атласт ашигласан өгөгдөл бүрийн эх сурвалж, огноог бичнэ; хилийн мэдээллийг албан ёсны эх сурвалжаас авна. Хэвлэхийн өмнө өнгийг хар цагаан болон өнгө ялгах чадвар " +
      "сул уншигчдад шалгана.",
    steps: ["«Уялдаа шалгах» дарж хуудас хоорондын зөрүүг хэв маягийн хүснэгтээс уншина.", "Хуудас сонгож масштаб, домог, тэмдэг, суурийг тохируулаад «Хуудсанд хэрэглэх» (эсвэл «Бүх хуудсанд»).",
      "Хуудас бүрийн байрыг (№) логик дараалалд оруулна.", "«Индекс тор» ба «Агуулга үүсгэх».", "Дахин шалгаж асуудлыг 0 болгоод «Бүртгэх».", "«Дүгнэлт» — оноо."],
    params: [
      { k: "pg", n: "Хуудас", opts: PG.map((p, q) => [q, p.n]), v: 0 },
      { k: "sc", n: "Масштаб", opts: [[100, "1:100 000"], [150, "1:150 000"], [200, "1:200 000"]], v: 100 },
      { k: "lg", n: "Домгийн байрлал", opts: [["r", "Баруун талд"], ["b", "Доор"], ["n", "Домоггүй"]], v: "r" },
      { k: "sym", n: "Суурингийн тэмдэг", opts: [["c", "Тойрог"], ["s", "Дөрвөлжин"]], v: "c" },
      { k: "base", n: "Сэдэвчилсэн хуудасны суурь", opts: [["gray", "Саарал сүүдэрлэлт"], ["hyps", "Гипсометрийн өнгө"], ["white", "Цагаан"]], v: "gray" },
      { k: "mel", n: "Масштабын шугам, хойд зүг", bool: true, v: true },
      { k: "pos", n: "Атлас дахь байр (хуудас №)", min: 1, max: 6, step: 1, v: 1 },
    ],
    actions: [{ k: "apply", n: "Хуудсанд хэрэглэх", icon: "check", pri: true }, { k: "all", n: "Хэв маягийг бүх хуудсанд", icon: "layers" }, { k: "chkp", n: "Уялдаа шалгах", icon: "search" },
      { k: "idx", n: "Индекс тор", icon: "grid" }, { k: "toc", n: "Агуулга үүсгэх", icon: "list" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ атлас", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт",
        icon: "check" }],
    chart: null,
    cols: ["Асуудал", "Масштаб", "Домог", "Тэмдэг", "Суурь", "Масшт./хойд", "Дараалал", "Индекс", "Агуулга"],
    view: SM ? K.view({ w: 8.8, h: 10.6, target: [0, 4.6, 0.2], dir: [0, 0.38, 1] }) : K.view({ w: 16.8, h: 7.8, target: [0, 1.65, 0.3], dir: [0, 0.78, 1] }),
    reset() { st.seed = seed0(); fresh(); st.log = []; X.clearRows(); X.result(null); build(); selParams(); },
    onParam(k) { if (k === "pg") { selParams(); all(); } },
    onAction(k) {
      const q = +P.pg;
      if (k === "apply") { const p = st.pg[q]; Object.assign(p, { sc: +P.sc, lg: P.lg, sym: P.sym, base: P.base, mel: !!P.mel }); const np = clamp(Math.round(+P.pos), 1, 6), o = st.pg.findIndex((_,
        m) => st.pos[m] === np);
        if (o >= 0 && o !== q) { st.pos[o] = st.pos[q]; st.pos[q] = np; } all(); X.step(1); if (st.pos[q] !== q + 1) X.note(`«${PG[q].n}» → ${st.pos[q]}-р хуудас`); else X.step(2); }
      else if (k === "all") { st.pg.forEach((p, m) => { Object.assign(p, { sc: +P.sc, lg: P.lg, sym: P.sym, mel: !!P.mel }); if (BQ.includes(m)) p.base = P.base; }); all(); X.step(1);
        X.note("Хэв маягийг 6 хуудсанд хэрэглэв"); }
      else if (k === "chkp") { st.chk++; all(); X.step(0); X.note(iss.n ? `Уялдааны асуудал: ${iss.n}` : "Атлас уялдаатай — асуудалгүй", iss.n > 0); }
      else if (k === "idx") { st.idx = st.idx ? 0 : 1; all(); if (st.idx) X.step(3); }
      else if (k === "toc") { st.toc = 1; all(); X.step(3); }
      else if (k === "rec") { check(); X.row([iss.n, ok(iss.sc), ok(iss.lg), ok(iss.sym), ok(iss.base), ok(iss.mel), ok(iss.ord), ok(iss.idx), ok(iss.toc)]);
        st.log.push([iss.n, +iss.sc, +iss.lg, +iss.sym, +iss.base, +iss.mel, +iss.ord, +iss.idx, +iss.toc]); if (st.log.length > 40) st.log.shift(); if (!iss.n) X.step(4); X.note(`Бүртгэв: асуудал ${iss.n}`); }
      else if (k === "new") { st.seed = seed0(); fresh(); build(); selParams(); X.note("Шинэ атлас (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Уялдааны асуудал", String(iss.n ?? "—")], ["Масштаб", iss.sc ? "нэгдсэн" : "янз бүр"], ["Домог", iss.lg ? "нэгдсэн" : "зөрүүтэй"], ["Хуудасны дараалал", iss.ord ? "логик" : "буруу"],
      ["Индекс тор", st.idx ? "бий" : "үгүй"], ["Агуулга", st.toc ? "бий" : "үгүй"], ["Сонгосон хуудас", `${PG[+P.pg]?.n || "—"} (х. ${st.pos[+P.pg] ?? "—"})`]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, pg: st.pg, pos: st.pos, idx: st.idx, toc: st.toc, chk: st.chk, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      if (Array.isArray(s.pg) && s.pg.length === 6) st.pg = s.pg.map((p) => ({ sc: oneOf(p?.sc, [100, 150, 200], 100), lg: oneOf(p?.lg, ["r", "b", "n"], "r"), sym: oneOf(p?.sym, ["c", "s"], "c"),
        base: oneOf(p?.base, ["gray", "hyps", "white"], "gray"), mel: !!p?.mel }));
      const pos = arr(s.pos, 6).map((v) => Math.round(num(v, 1, 6, 1))); if (pos.length === 6 && new Set(pos).size === 6) st.pos = pos;
      st.idx = s.idx ? 1 : 0; st.toc = s.toc ? 1 : 0; st.chk = Math.round(num(s.chk, 0, 1e6, 0));
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 9).map((r) => r.slice(0, 9).map((v, m) => (m ? (v ? 1 : 0) : Math.round(num(v, 0, 8, 0)))));
      if (sd !== st.seed) { st.seed = sd; build(); } else all();
    },
    dispose() {},
  };
};

GK.engine("gcrb", M);
})();
