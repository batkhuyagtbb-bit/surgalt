/* surgalt.mn — лабораторийн хөдөлгүүр «grsc»: зайнаас тандан судлалын хэрэглээ — олон жилийн мониторинг ба гамшгийн хурдан зураглал (SGGeoKit дээр).
   forest   — ойн бүрхэвчийн цуваа (NBR > босго ба NDVI > 0.5), огтлол ба түймрийн алдагдал (dNBR, USGS-ийн түлэгдлийн зэрэглэл), түймэр, огтлолын
              дараах ургамлын сэргэлт; алдагдал, сэргэлтийн талбай, жилийн хурд, лавлах өөрчлөлттэй харьцуулсан каппа.
   desert   — 1990–2024 оны NDVI, альбедо (Лянгийн томьёо), элсний хамрах хүрээ ба нүүдэл (шугаман спектрийн холимог); NDVI–альбедогийн орон зай ба
              цөлжилтийн зэргийн индекс (DDI), пиксел бүрийн хандлага ба хур тунадасны нөлөөг хассан хандлага (RESTREND), говь-хээрийн хилийн шилжилт.
   glacier  — NDSI > босго ба NIR > 0.11 шүүлтүүрээр цас, мөс ялгах; мөсөн голын талбай, төгсгөлийн өндөр ба ухралт, өндрийн бүсээрх цасны шугам;
              улирлын цас, хогтой мөс, мөсөн голын нуурын алдаа; олон жилийн агшилтын хурдыг лавлахтай харьцуулах.
   water    — MNDWI-ээр нуур, гол, жижиг нуурын усыг зураглах; цэвэр ба булингартай ус; нуурын талбай ба усны түвшний харуулын H-ийн хамаарал
              (талбай–түвшний шулуун, эзлэхүүний өөрчлөлт), хатаж буй жижиг нуурын тоо, жилийн хандлага, улирлын ялгаа.
   urban    — барилгажсан талбай (BU = NDBI − NDVI), мажоритар шүүлтүүр, тэлэлтийн хурд (%/жил), чиглэл (8 салбар), хэлбэрийн үзүүлэлт (нягтрал,
              Шенноны энтропи), гэр хорооллын хувь (бүтцийн шинж — 3 × 3 цонхны хазайлт), гэрэлтэлтийн температураар гадаргын дулааны арал.
   disaster — үер (SAR σ⁰ босго ба оптик зураг + үүл), түймэр (dNBR), хөрсний гулсалт (ΔNDVI + налуугийн шүүлтүүр)-ын өмнө-дараах харьцуулалт;
              хурдан зураглал: нөлөөлсөн талбай, айл өрх, хүн ам, тасарсан зам, босгоны мэдрэмжийн муруй.
   Газар, бүрхэвч, үйл явдал бүгд синтетик (SGGeoKit.terrain, scene, sar; seed-тэй) — «сургалтын утга»; индекс, босгын лавлах нь хэвлэгдсэн аргууд
   (USGS dNBR, Холл NDSI, Шю MNDWI, Лян альбедо, Эванс RESTREND). D (SGGeoData) ашиглахгүй. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T3 = window.THREE;
const { clamp, nf: nfK, pack, seed0, tx, plot, bars: kbars } = KIT, { rx, hash } = BIZ;
const { terrain, grid, gstats, slope, aspect, tpi, fill, d8, acc, costDist, flowPath, scene, idx, accuracy, noise, lut, h2r, classify, sar } = GK;

/* ======================= нийтлэг ======================= */
const GW = 120, GH = 80, NPX = GW * GH, YA = 1990, YB = 2024;
const nf = (v, d) => { if (v == null || !Number.isFinite(+v)) return "—"; v = +v; const a = Math.abs(v); if (a >= 1e7) return nfK(v, d);
  const s = v.toFixed(d ?? (a >= 100 || a === 0 ? 0 : a >= 10 ? 1 : 2)); return +s === 0 ? s.replace("-", "") : s; };
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const bit = (v) => (v ? 1 : 0);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const pc = (v, d = 1) => nf(v * 100, d);
const sgn = (v, d = 1) => (Number.isFinite(v) ? (v > 0 ? "+" : "") + nf(v, d) : "—");
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const keepLog = (s, n, f) => (Array.isArray(s) ? s.slice(-n) : []).filter((r) => Array.isArray(r)).map(f).filter(Boolean);
const yr = (v, d) => Math.round(num(v, YA, YB, d));
const r6 = (v) => (Number.isFinite(v) ? +v.toFixed(4) : 0);
const memo = (M, key, f, max = 8) => { let v = M.get(key); if (v === undefined) { v = f(); M.set(key, v); if (M.size > max) M.delete(M.keys().next().value); } return v; };
const DIRN = ["хойд", "зүүн хойд", "зүүн", "зүүн өмнөд", "өмнөд", "баруун өмнөд", "баруун", "баруун хойд"];
const secOf = (di, dj) => Math.round(((Math.atan2(di, -dj) * 180 / Math.PI + 360) % 360) / 45) % 8;
const cnt = (m) => { let n = 0; for (let k = 0; k < m.length; k++) if (m[k]) n++; return n; };
const kap = (t, p) => accuracy(t, p, 2);
const span = (a) => (a.length ? Math.max(...a) - Math.min(...a) : 0);
function lfit(pts) {
  const Q = pts.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])), n = Q.length; if (n < 2) return { a: NaN, b: NaN, r: NaN, r2: NaN, n };
  let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0; for (const [x, y] of Q) { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
  const dx = n * sxx - sx * sx, dy = n * syy - sy * sy, c = n * sxy - sx * sy, b = dx > 1e-12 ? c / dx : NaN, r = dx > 1e-12 && dy > 1e-12 ? c / Math.sqrt(dx * dy) : NaN;
  return { a: Number.isFinite(b) ? (sy - b * sx) / n : NaN, b, r, r2: r * r, n };
}
// relief — terrain (120 × 120)-аас төвийн 80 мөр; tr — хөндийг зүүнээс баруун тийш эргүүлнэ
function relief(seed, kind, o = {}) {
  const cell = o.cell || 30, t = terrain(seed, { n: GW, kind, relief: o.rel, base: o.base, cell }), j0 = (GW - GH) >> 1, g = grid(GW, GH, 0, cell);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) g.a[j * GW + i] = o.tr ? t.a[i * GW + j + j0] : t.a[(j + j0) * GW + i];
  return g;
}
function blur(m, r = 2) {
  const a = new Float32Array(NPX), o = new Float32Array(NPX);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { let s = 0, n = 0; for (let q = -r; q <= r; q++) { const x = i + q; if (x >= 0 && x < GW) { s += m[j * GW + x]; n++; } } a[j * GW + i] = s / n; }
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { let s = 0, n = 0; for (let q = -r; q <= r; q++) { const y = j + q; if (y >= 0 && y < GH) { s += a[y * GW + i]; n++; } } o[j * GW + i] = s / n; }
  return o;
}
// comps — 4 хөршийн холбоост бүрэлдэхүүн: lab (−1 = маскгүй), sz[], edge[] (захад хүрсэн), big (хамгийн том)
function comps(m) {
  const lab = new Int32Array(NPX).fill(-1), sz = [], edge = [], S = new Int32Array(NPX);
  for (let k0 = 0; k0 < NPX; k0++) { if (!m[k0] || lab[k0] >= 0) continue; const id = sz.length; let n = 0, top = 0, e = 0; S[top++] = k0; lab[k0] = id;
    while (top) { const q = S[--top], i = q % GW, j = (q / GW) | 0; n++; if (i === 0 || j === 0 || i === GW - 1 || j === GH - 1) e = 1;
      if (i > 0 && m[q - 1] && lab[q - 1] < 0) { lab[q - 1] = id; S[top++] = q - 1; } if (i < GW - 1 && m[q + 1] && lab[q + 1] < 0) { lab[q + 1] = id; S[top++] = q + 1; }
      if (j > 0 && m[q - GW] && lab[q - GW] < 0) { lab[q - GW] = id; S[top++] = q - GW; } if (j < GH - 1 && m[q + GW] && lab[q + GW] < 0) { lab[q + GW] = id; S[top++] = q + GW; } }
    sz.push(n); edge.push(e); }
  let big = -1; sz.forEach((v, q) => { if (big < 0 || v > sz[big]) big = q; }); return { lab, sz, edge, big };
}
// maj3 — 3 × 3 мажоритар шүүлтүүр (давуу олонх)
const maj3 = (m) => { const o = new Uint8Array(NPX); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { let s = 0, n = 0;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= GW || y >= GH) continue; n++; s += m[y * GW + x]; } o[j * GW + i] = s * 2 > n ? 1 : 0; } return o; };
const near = (m, i, j) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < GW && y < GH && m[y * GW + x]) return true; } return false; };
// шугаман спектрийн холимогт ангиллын сувгийн ойлт (SGGeoKit.refl-ийг сувгийн өргөнөөр дундажлана)
const OB = ["b1", "b2", "b3", "b4", "b5", "b6", "b7"], BRC = {};
const bandR = (c, b) => { const key = c + b; if (BRC[key] != null) return BRC[key]; const B0 = GK.BANDS.find((x) => x.k === b); let s = 0;
  for (let q = 0; q < 5; q++) s += GK.refl(c, B0.lam + B0.w * (q / 4 - 0.5)); return (BRC[key] = s / 5); };

/* ---------- пиксел зураг (120 × 80 → канвас) ---------- */
let SRC = null, SX = null, SIM = null;
function px(fn) {
  if (!SRC) { SRC = document.createElement("canvas"); SRC.width = GW; SRC.height = GH; SX = SRC.getContext("2d"); SIM = SX.createImageData(GW, GH); }
  const D = SIM.data; for (let k = 0, q = 0; k < NPX; k++, q += 4) { const c = fn(k); D[q] = c[0]; D[q + 1] = c[1]; D[q + 2] = c[2]; D[q + 3] = 255; }
  SX.putImageData(SIM, 0, 0); return SRC;
}
// өнгөт нийлмэл: tc — байгалийн (4-3-2), tcb — тод газарт (цөл), fc — ИУ хуурамч (5-4-3), sw — SWIR2-NIR-R (7-5-4), s6 — SWIR1-NIR-R (6-5-4)
const COMP = { tc: [["b4", 0.3], ["b3", 0.28], ["b2", 0.26]], tcb: [["b4", 0.42], ["b3", 0.38], ["b2", 0.34]], fc: [["b5", 0.55], ["b4", 0.3], ["b3", 0.28]],
  sw: [["b7", 0.45], ["b5", 0.55], ["b4", 0.3]], s6: [["b6", 0.55], ["b5", 0.6], ["b4", 0.35]] };
function comp(s, kind = "tc") {
  const C = COMP[kind] || COMP.tc, A = C.map(([b]) => s.b[b]), H = C.map(([, h]) => h), f = (q, k) => Math.round(255 * Math.pow(clamp(A[q][k] / H[q], 0, 1), 0.8));
  return (k) => [f(0, k), f(1, k), f(2, k)];
}
const icol = (name, lo = -1, hi = 1) => { const T0 = lut(name); return (v) => { const q = Math.round(clamp((v - lo) / (hi - lo), 0, 1) * 255) * 3; return [T0[q], T0[q + 1], T0[q + 2]]; }; };

/* ---------- самбарын элементүүд (канвас 1024 × 640) ---------- */
function bHead(c, W, t, sub) {
  c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 50); tx(c, t, 16, 26, { s: 24, w: 800, c: "#f8fafc", max: W - (sub ? 420 : 32) });
  if (sub) tx(c, sub, W - 16, 26, { s: 18, w: 600, c: "#93c5fd", a: "right", max: 390 });
}
function bMap(c, x, y, w, h, title) {
  c.fillStyle = "#0b1220"; c.fillRect(x - 3, y - 3, w + 6, h + 6); c.save(); c.imageSmoothingEnabled = false; c.drawImage(SRC, x, y, w, h); c.restore();
  if (title) { c.fillStyle = "rgba(15,23,42,.72)"; c.fillRect(x, y, w, 30); tx(c, title, x + 10, y + 15, { s: 18, w: 700, c: "#f8fafc", max: w - 20 }); }
}
function bKeys(c, x, y, w, items, cols = 2, s = 17) {
  const cw = w / cols;
  items.forEach(([t, col], q) => { const xx = x + (q % cols) * cw, yy = y + Math.floor(q / cols) * s * 1.6; c.fillStyle = col; c.fillRect(xx, yy - s * 0.42, s * 1.1, s * 0.84);
    c.strokeStyle = "rgba(15,23,42,.4)"; c.strokeRect(xx + 0.5, yy - s * 0.42 + 0.5, s * 1.1 - 1, s * 0.84 - 1); tx(c, t, xx + s * 1.5, yy, { s, w: 600, c: "#1e293b", max: cw - s * 1.8 }); });
  return y + Math.ceil(items.length / cols) * s * 1.6;
}
function bStat(c, x, y, w, rows, s = 18) {
  rows.forEach(([k, v, col], q) => { const yy = y + q * s * 1.6; tx(c, k, x, yy, { s, w: 600, c: "#475569", max: w * 0.6 }); tx(c, v, x + w, yy, { s, w: 800, c: col || "#0f172a", a: "right", max: w * 0.38 }); });
  return y + rows.length * s * 1.6;
}
function bRamp(c, x, y, w, fn, lo, hi, lab) {
  for (let q = 0; q < w; q += 2) { const v = fn(lo + (hi - lo) * q / w); c.fillStyle = `rgb(${v[0] | 0},${v[1] | 0},${v[2] | 0})`; c.fillRect(x + q, y - 8, 2, 16); }
  c.strokeStyle = "#334155"; c.strokeRect(x + 0.5, y - 7.5, w - 1, 15);
  tx(c, nf(lo, 2), x, y + 22, { s: 15, w: 600, c: "#475569" }); tx(c, nf(hi, 2), x + w, y + 22, { s: 15, w: 600, c: "#475569", a: "right" });
  if (lab) tx(c, lab, x + w / 2, y + 22, { s: 15, w: 700, c: "#0f172a", a: "center", max: w * 0.7 });
}
const bLine = (c, s, y, o = {}) => tx(c, s, 16, y, { s: o.s || 17, w: o.w || 600, c: o.c || "#334155", max: 552 });

/* ---------- 3D тайз: гадарга (+ зураг), хиймэл дагуул (сканердах зурвас), самбар, цэгийн тэмдэг ---------- */
const AT = [-3.6, 0, 0.25], TS = 7.6;
const VIEW = (K) => K.view({ w: 16.6, h: 8.8, target: [0, K.small ? 1.75 : 1.4, 0.3], dir: [0, 0.86, 1] });
function stage(X, K, G, o) {
  const T = G.terrain(o.g, { size: TS, hx: o.hx ?? 2.5, at: AT, color: "elev", pick: o.pick, tag: o.tag || "Газрын гадарга — хиймэл дагуулын зураг наасан" });
  T.g.updateWorldMatrix(true, false);
  const ov = document.createElement("canvas"); ov.width = GW * 4; ov.height = GH * 4; const oc = ov.getContext("2d");
  const B = G.board(1024, 640, { w: 6.7, at: [4.15, 0, 2.4], title: o.board || "Шинжилгээний самбар" });
  const SP = [AT[0] - 0.4, 4.6, -3.1], sat = K.satellite(); K.put(sat, SP[0], SP[1], SP[2], 0.4, 0.42);
  X.tag(sat.g.children[0], o.sat || "Хиймэл дагуул — олон сувгийн оптик мэдрэгч (30 м, нарны синхрон тойрог зам; сургалтын загвар)");
  const sc = X.add(X.box(TS, 0.02, 0.05, "#38bdf8", { e: "#38bdf8", ei: 1.2 }), AT[0], 0, 0), bm = [0, 1].map(() => K.beam([0, 0, 0], [0, 1, 0], { c: "#7dd3fc", r: 0.01, op: 0.4 }));
  const mk = T.mark(0, 0, "#f43f5e", 1), lb = X.label("", [0, 0, 0], { cls: "hot" }); mk.visible = false; lb.show(false);
  let ph = 2, yTop = 0, YW = new Float32Array(NPX), c00 = null, c11 = null;
  const geo = (g) => { yTop = T.yOf(gstats(g).max) + 0.1; T.g.updateWorldMatrix(true, false); c00 = T.c2w(0, 0); c11 = T.c2w(GW - 1, GH - 1); for (let k = 0; k < NPX; k++) YW[k] = T.c2w(k % GW, (k / GW) | 0).y; };
  const hide = () => { sc.visible = false; bm.forEach((b) => b.show(false)); }; hide(); geo(o.g);
  X.anim((dt0, t) => {
    const dt = clamp(dt0, 0, 0.05), y0 = SP[1] + 0.05 * Math.sin(t * 1.2); sat.g.position.y = y0; if (ph > 1) return;
    ph += dt / 2.2; if (ph > 1) { hide(); return; } const z = AT[2] - T.D / 2 + T.D * ph, a = [SP[0] + 0.06, y0 - 0.1, SP[2]];
    sc.position.set(AT[0], yTop, z); sc.visible = true; bm[0].set(a, [AT[0] - TS / 2, yTop, z]); bm[1].set(a, [AT[0] + TS / 2, yTop, z]); bm.forEach((b) => b.show(true));
  });
  return { T, B,
    scan() { ph = 0; },
    set(g, rb = true) { T.set(g, { rebase: rb }); geo(g); },
    paint(fn) { px(fn); oc.imageSmoothingEnabled = false; oc.drawImage(SRC, 0, 0, ov.width, ov.height); T.overlay(ov); },
    draw(fn) { const c = B.ctx; c.save(); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, B.cw, B.ch); fn(c, B.cw, B.ch); c.restore(); B.dirty(); },
    probe(i, j, txt) { if (i == null) { mk.visible = false; lb.show(false); return; } T.place(mk, i, j); mk.visible = true; const p = T.c2w(i, j, 0.55); lb.pos = [p.x, p.y, p.z]; lb.set(txt); lb.show(true); },
    // wp — бөөмсийн хурдан байрлал (нүдний бутархай координат, кадр бүрт шинэ объект үүсгэхгүй)
    wp(i, j, lift, out) { i = clamp(i, 0, GW - 1); j = clamp(j, 0, GH - 1); const a = Math.min(GW - 2, i | 0), b = Math.min(GH - 2, j | 0), fx = i - a, fy = j - b, k = b * GW + a;
      out[0] = c00.x + (c11.x - c00.x) * i / (GW - 1); out[2] = c00.z + (c11.z - c00.z) * j / (GH - 1);
      out[1] = (YW[k] * (1 - fx) + YW[k + 1] * fx) * (1 - fy) + (YW[k + GW] * (1 - fx) + YW[k + GW + 1] * fx) * fy + lift; return out; },
  };
}
// plant — InstancedMesh мод: жагсаалт урт бол жигд түүвэрлэнэ, үлдсэнийг нууна
function plant(I, n, T, pts) {
  const m = Math.min(n, pts.length); for (let q = 0; q < m; q++) { const [i, j, s, tn] = pts[Math.floor(q * pts.length / m)], p = T.c2w(i, j); I.set(q, p.x, p.y, p.z, s, tn || 0); }
  for (let q = m; q < n; q++) I.hide(q);
}
function grid3(seed, step, f) {
  const R = rx(seed), out = [];
  for (let j = 1; j < GH - 1; j += step) for (let i = 1; i < GW - 1; i += step) { const ii = clamp(i + R.int(-1, 1), 0, GW - 1), jj = clamp(j + R.int(-1, 1), 0, GH - 1), v = f(jj * GW + ii, R);
    if (v) out.push([ii, jj, ...v]); }
  return out;
}
function ger(X, tag) {
  const g = new T3.Group(), w = X.cyl(0.07, 0.07, 0.05, "#f8fafc"), r = X.cyl(0.012, 0.078, 0.04, "#e2e8f0"), d = X.box(0.026, 0.036, 0.006, "#c2410c");
  r.position.y = 0.05; d.position.set(0, 0, 0.07); g.add(w, r, d); X.add(g); X.tag(w, tag || "Гэр — айл өрх"); return g;
}
const putAt = (T, obj, i, j, lift = 0) => { const p = T.c2w(i, j, lift); obj.position.set(p.x, p.y, p.z); };

const M = {};

/* ======================= forest — ойн бүрхэвчийн өөрчлөлт (NBR, dNBR) ======================= */
const FC = ["conifer", "broadleaf", "grass", "shrub", "soil", "burn", "water", "drygrass"], FI = Object.fromEntries(FC.map((c, q) => [c, q]));
const FOR = (c) => c === 0 || c === 1;
const SEVB = [-2, 0.1, 0.27, 0.44, 0.66, 2], SEVN = ["Түлээгүй (< 0.10)", "Бага (0.10–0.27)", "Дунд-бага (0.27–0.44)", "Дунд-их (0.44–0.66)", "Их (> 0.66)"];
const SEVC = ["#e2e8f0", "#fde047", "#fb923c", "#dc2626", "#7f1d1d"], SEVR = SEVC.map(h2r);
const sevOf = (d) => Math.max(0, GK.classOf(d, SEVB));
const SUCC = [5, 4, 2, 3, 1], SDUR = [2, 2, 5, 7]; // залгамж: түлэгдэл → нүцгэн хөрс → өвс → сөөг → навчит (хус) ой
function forestWorld(seed) {
  const g = relief(hash(seed, "fo"), "mount", { rel: 300, base: 1250 }), R = rx(hash(seed, "fo", 1)), N = noise(hash(seed, "fo", 2)), s = gstats(g), asp = aspect(g);
  const fl = fill(g), ac = acc(fl, d8(fl)), base = new Uint8Array(NPX);
  for (let k = 0; k < NPX; k++) { const i = k % GW, j = (k / GW) | 0, e = (g.a[k] - s.min) / (s.max - s.min || 1), a = asp.a[k], nth = a < 0 ? 0 : Math.cos(a * Math.PI / 180), n1 = N.fbm(i * 0.05, j * 0.05, { oct: 3 });
    base[k] = ac.a[k] > 180 ? FI.water : e + 0.3 * nth + 0.14 * n1 > 0.45 ? (e > 0.6 || nth > 0.15 ? FI.conifer : FI.broadleaf) : n1 > 0.22 && nth < 0 ? FI.drygrass : FI.grass; }
  const fk = []; for (let k = 0; k < NPX; k++) if (FOR(base[k])) fk.push(k);
  const cuts = [], nc = 7 + R.int(0, 3);
  for (let t = 0; t < 300 && cuts.length < nc && fk.length; t++) { const k = R.pick(fk), i = k % GW, j = (k / GW) | 0, w = R.int(5, 10), h = R.int(4, 7);
    if (i + w >= GW - 1 || j + h >= GH - 1 || cuts.some((c) => Math.abs(c.i - i) < 13 && Math.abs(c.j - j) < 10)) continue; cuts.push({ i, j, w, h, y: R.int(1994, 2021) }); }
  let fc = fk.length ? fk[fk.length >> 1] : NPX >> 1;
  for (let t = 0; t < 80 && fk.length; t++) { const k = R.pick(fk), i = k % GW, j = (k / GW) | 0;
    if (i > 18 && i < GW - 18 && j > 14 && j < GH - 14 && cuts.every((c) => Math.hypot(c.i - i, c.j - j) > 15)) { fc = k; break; } }
  const fy = R.int(2004, 2013), fr = 9 + 4 * R(), fx = fc % GW, fj = (fc / GW) | 0, sev = new Float32Array(NPX);
  for (let k = 0; k < NPX; k++) { if (base[k] === FI.water) continue; const i = k % GW, j = (k / GW) | 0, d = Math.hypot((i - fx) * 0.85, j - fj); if (d > fr * 1.8) continue;
    sev[k] = clamp(1.3 - d / fr + 0.4 * N.fbm(i * 0.12 + 7, j * 0.12, { oct: 3 }), 0, 1) * (FOR(base[k]) ? 1 : 0.8); }
  let pl = null; // нөхөн ойжуулалт (тарьсан нарс) — өвстэй талбайд
  for (let t = 0; t < 160 && !pl; t++) { const i = R.int(4, GW - 14), j = R.int(4, GH - 11); let n = 0;
    for (let b = 0; b < 7; b++) for (let a = 0; a < 10; a++) n += base[(j + b) * GW + i + a] === FI.grass ? 1 : 0;
    if (n > 45 && Math.hypot(i - fx, j - fj) > fr * 2) pl = { i, j, w: 10, h: 7, y: R.int(1995, 2004) }; }
  const stg = (s0, a) => { let q = s0, t = a; while (q < 4 && t >= SDUR[q]) { t -= SDUR[q]; q++; } return SUCC[q]; };
  const CV = new Map();
  function cover(y) {
    return memo(CV, y, () => {
      const c = Uint8Array.from(base);
      if (pl && y >= pl.y) for (let b = 0; b < pl.h; b++) for (let a = 0; a < pl.w; a++) {
        const k = (pl.j + b) * GW + pl.i + a, ag = y - pl.y; if (base[k] === FI.grass) c[k] = ag < 4 ? FI.grass : ag < 10 ? FI.shrub : FI.conifer; }
      for (const ct of cuts) if (y >= ct.y) for (let b = 0; b < ct.h; b++) for (let a = 0; a < ct.w; a++) { const k = (ct.j + b) * GW + ct.i + a; if (FOR(base[k])) c[k] = stg(1, y - ct.y); }
      if (y >= fy) for (let k = 0; k < NPX; k++) { const v = sev[k]; if (v < 0.3) continue;
        if (FOR(c[k])) c[k] = stg(v > 0.72 ? 0 : v > 0.5 ? 1 : 3, y - fy); else if (c[k] !== FI.water && y - fy < 1) c[k] = v > 0.6 ? FI.burn : FI.soil; }
      return c;
    }, 12);
  }
  const burnT = cnt(Uint8Array.from(sev, (v, k) => (v >= 0.3 && base[k] !== FI.water ? 1 : 0))) * 0.0009;
  return { g, base, cuts, fy, sev, pl, cover, burnT };
}
M.forest = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), log: [], ser: 0, pk: null }, SC = new Map(), NT = G.low ? 220 : 420, PXA = 0.0009;
  let W = null, S = null, A = null, c2 = null, N2 = null, DN = null, F1 = null, F2 = null, LO = null, RG = null, ser = null, tc = null, tb = null, ts = null, td = null;
  const sceneAt = (y) => memo(SC, st.seed + "|" + y, () => scene(hash(st.seed, "fo", y), { w: GW, h: GH, cover: W.cover(y), cls: FC, doy: 205, noise: 0.012,
    haze: 0.02 + 0.08 * rx(hash(st.seed, "hz", y))() }), 10);
  const fmask = (s) => { const nb = idx.nbr(s), nv = idx.ndvi(s), m = new Uint8Array(NPX); for (let k = 0; k < NPX; k++) m[k] = nb[k] > +P.thrF && nv[k] > 0.5 ? 1 : 0; return { nb, nv, m }; };
  function build() {
    W = forestWorld(st.seed); SC.clear(); ser = null;
    if (!S) { S = stage(X, K, G, { g: W.g, hx: 1.3, board: "Ойн өөрчлөлтийн шинжилгээ", tag: "Ойт уулын гадарга (3.6 × 2.4 км) — хиймэл дагуулын зураг наасан; дарж цэгийн dNBR уншина",
        pick: (i, j) => { st.pk = [clamp(Math.round(i), 0, GW - 1), clamp(Math.round(j), 0, GH - 1)]; probe(); X.step(2); } });
      tc = G.trees(NT, { kind: "conifer", scale: 0.2 }); tb = G.trees(NT, { kind: "birch", scale: 0.2 }); ts = G.trees(NT >> 1, { kind: "shrub", scale: 0.16 }); td = G.trees(NT >> 1, { kind: "conifer", scale: 0.16 }); }
    else S.set(W.g);
    if (st.ser) series(false); calc(); S.scan();
  }
  function calc() {
    const y1 = +P.y1, y2 = +P.y2, c1 = W.cover(y1), a = fmask(sceneAt(y1)), b = fmask(sceneAt(y2)), thr = +P.thrL; c2 = W.cover(y2); N2 = b.nb; F1 = a.m; F2 = b.m;
    DN = new Float32Array(NPX); LO = new Uint8Array(NPX); RG = new Uint8Array(NPX); const tL = new Uint8Array(NPX), tF = new Uint8Array(NPX), sv = [0, 0, 0, 0, 0];
    for (let k = 0; k < NPX; k++) { const d = a.nb[k] - b.nb[k]; DN[k] = d; LO[k] = F1[k] && d > thr ? 1 : 0; RG[k] = !F1[k] && d < -thr ? 1 : 0; tL[k] = FOR(c1[k]) && !FOR(c2[k]) ? 1 : 0;
      tF[k] = FOR(c2[k]) ? 1 : 0; if (c2[k] !== FI.water) sv[sevOf(d)]++; }
    const aL = kap(tL, LO), aF = kap(tF, F2);
    A = { f1: cnt(F1) * PXA, f2: cnt(F2) * PXA, lo: cnt(LO) * PXA, rg: cnt(RG) * PXA, bu: (sv[1] + sv[2] + sv[3] + sv[4]) * PXA, sv: sv.map((v) => v * PXA), kL: aL.kappa, oaF: aF.oa, dt: y2 - y1 };
    A.rate = A.dt ? (A.f2 - A.f1) / A.dt : NaN; A.pct = A.dt && A.f1 ? A.lo / (A.f1 * Math.abs(A.dt)) * 100 : NaN;
    paint(); board(); trees(); probe(); chart();
  }
  function paint() {
    const v = P.view, s2 = sceneAt(+P.y2), nc = icol("ndvi", -1, 1), t2 = comp(s2, "tc");
    S.paint(v === "sw" ? comp(s2, "sw") : v === "nbr" ? (k) => nc(N2[k]) : v === "dnbr" ? (k) => (DN[k] < 0.1 ? mix3(t2(k), [240, 240, 240], 0.6) : SEVR[sevOf(DN[k])])
      : v === "chg" ? (k) => (LO[k] ? [220, 38, 38] : RG[k] ? [132, 204, 22] : F2[k] ? [21, 83, 45] : mix3(t2(k), [235, 235, 235], 0.55)) : t2);
  }
  function board() {
    S.draw((c, Wc) => {
      bHead(c, Wc, `Ойн өөрчлөлт: ${P.y1} → ${P.y2}`, "dNBR = NBR₁ − NBR₂");
      px((k) => (LO[k] ? [220, 38, 38] : RG[k] ? [132, 204, 22] : F1[k] && F2[k] ? [21, 83, 45] : F2[k] ? [74, 222, 128] : [226, 232, 240])); bMap(c, 16, 62, 552, 368, "Өөрчлөлтийн зураг");
      bKeys(c, 16, 456, 552, [["Ой хэвээр", "#15532d"], ["Ойн алдагдал", "#dc2626"], ["Ургамлын сэргэлт", "#84cc16"], ["Шинэ ой", "#4ade80"], ["Ойгүй", "#e2e8f0"]], 3, 17);
      bLine(c, `NBR = (NIR − SWIR2)/(NIR + SWIR2) · ой: NBR > ${nf(+P.thrF, 2)} ба NDVI > 0.5`, 528, { w: 700, c: "#0f172a" });
      bLine(c, `Алдагдал: Он₁-д ой, dNBR > ${nf(+P.thrL, 2)} · сэргэлт: ойгүй, dNBR < −${nf(+P.thrL, 2)}`, 558);
      bLine(c, "1 пиксел = 30 м (0.09 га) · огтлол — тэгш өнцөгт, түймэр — жигд бус хилтэй", 588);
      bStat(c, 590, 74, 418, [[`Ой, ${P.y1}`, nf(A.f1, 2) + " км²"], [`Ой, ${P.y2}`, nf(A.f2, 2) + " км²"], ["Ойн алдагдал", nf(A.lo, 2) + " км²", "#b91c1c"],
        ["Ургамлын сэргэлт", nf(A.rg, 2) + " км²", "#4d7c0f"], ["Цэвэр өөрчлөлт", sgn(A.rate, 3) + " км²/жил"], ["Жилийн хомсдол", nf(A.pct, 2) + " %"],
        ["Алдагдлын каппа (κ)", nf(A.kL, 2)], ["Ойн маскийн OA", pc(A.oaF) + " %"]], 17);
      tx(c, "dNBR-ийн зэрэглэл (USGS), км²", 590, 362, { s: 18, w: 800, c: "#0f172a" });
      kbars(c, 590, 380, 418, 200, SEVN.slice(1).map((n, q) => [n, A.sv[q + 1], SEVC[q + 1], nf(A.sv[q + 1], 2)]), { s: 15, lw: 0.48 });
      tx(c, `Түлээгүй / өөрчлөгдөөгүй: ${nf(A.sv[0], 2)} км²`, 590, 604, { s: 15, w: 600, c: "#475569", max: 418 });
    });
  }
  function trees() {
    const L4 = [[], [], [], []];
    for (const [i, j, c, s] of grid3(hash(st.seed, 7), 3, (k, R) => [c2[k], 0.75 + 0.5 * R()])) {
      if (c === FI.conifer) L4[0].push([i, j, s, 0]); else if (c === FI.broadleaf) L4[1].push([i, j, s * 0.9, 0.1]); else if (c === FI.shrub) L4[2].push([i, j, s, 0]);
      else if (c === FI.burn) L4[3].push([i, j, s * 0.8, -1]); }
    plant(tc, NT, S.T, L4[0]); plant(tb, NT, S.T, L4[1]); plant(ts, NT >> 1, S.T, L4[2]); plant(td, NT >> 1, S.T, L4[3]);
  }
  function probe() { if (!st.pk) { S.probe(null); return; } const [i, j] = st.pk, k = j * GW + i; S.probe(i, j, `dNBR ${nf(DN[k], 2)} · ${SEVN[sevOf(DN[k])].split(" (")[0]}`); }
  function series(note = true) {
    const pts = []; for (let y = YA; y <= YB; y += 2) pts.push([y, r6(cnt(fmask(sceneAt(y)).m) * PXA)]);
    ser = pts; st.ser = 1; if (note) { chart(); X.note(`Ойн бүрхэвчийн цуваа: ${nf(pts[0][1], 2)} км² (1990) → ${nf(pts[pts.length - 1][1], 2)} км² (2024)`); }
  }
  function chart() { X.plotSet(0, ser || []); X.plotSet(1, st.log.map((r) => [r[1], r[5]])); }
  function score() {
    const Lg = st.log, tb0 = W.burnT, fp = Lg.filter((r) => r[0] < W.fy && r[1] >= W.fy && r[1] - r[0] <= 3);
    const bb = fp.reduce((m, r) => (Math.abs(r[8] / tb0 - 1) < Math.abs(m / tb0 - 1) ? r[8] : m), Infinity);
    const c1 = Lg.some((r) => r[10] >= 0.9), c2 = fp.length > 0 && Math.abs(bb / tb0 - 1) <= 0.3, c3 = Lg.some((r) => r[1] - r[0] >= 5 && r[9] >= 0.7);
    const rp = Lg.filter((r) => r[0] > W.fy && r[1] - r[0] >= 5 && r[7] > 0), c4 = rp.length > 0;
    const ys = Lg.flatMap((r) => [r[0], r[1]]), c5 = !!st.ser && Lg.length >= 3 && span(ys) >= 15, sc = c1 * 20 + c2 * 20 + c3 * 20 + c4 * 20 + c5 * 20;
    const fs = ser ? lfit(ser) : null, lo = Lg.reduce((s, r) => s + (r[1] > r[0] ? r[6] / (r[1] - r[0]) : 0), 0) / (Lg.filter((r) => r[1] > r[0]).length || 1);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Ойн маскийн нарийвчлал OA ≥ 90 % (20): хамгийн сайн ${pc(Math.max(0, ...Lg.map((r) => r[10])))} %<br>` +
      `${ok(c2)} Түймрийн өмнө-дараах хос (≤ 3 жил)-оор түлэгдсэн талбайг ±30 %-д хэмжсэн (20)${fp.length ? `: ${nf(bb, 2)} км², лавлах ${nf(tb0, 2)} км² (${W.fy} он)` : ""}<br>` +
      `${ok(c3)} ≥ 5 жилийн зайтай хосоор ойн алдагдлыг κ ≥ 0.70-аар илрүүлсэн (20)<br>${ok(c4)} Түймрийн дараах ≥ 5 жилийн хосоор ургамлын сэргэлтийг хэмжсэн (20)${rp.length ? `: ${nf(rp[0][7], 2)} км²` : ""}<br>` +
      `${ok(c5)} Ойн бүрхэвчийн цуваа + ≥ 3 бүртгэл, ≥ 15 жилийн хамрах хүрээ (20)${fs ? ` — цувааны хандлага ${sgn(fs.b, 3)} км²/жил` : ""}; бүртгэлийн дундаж алдагдлын хурд ${nf(lo, 3)} км²/жил<br>` +
      "Лавлах (USGS, Кей ба Бенсон 2006): dNBR < 0.10 түлээгүй, 0.10–0.27 бага, 0.27–0.44 дунд-бага, 0.44–0.66 дунд-их, > 0.66 их зэрэглэл; эрүүл шилмүүст ойн NBR ≈ 0.6, шинэ түлэгдэл ≈ −0.3. " +
      "Өвсөөс сөөг рүү шилжих залгамж (NBR буурна) нь «бага зэрэглэлийн алдагдал» мэт харагдана — dNBR-ийг газрын бүрхэвчтэй хамт тайлбарла. Он, газар — сургалтын утга.");
    X.step(5);
  }
  return {
    title: "Ойн талбайн өөрчлөлт: огтлол, түймэр (dNBR), нөхөн сэргэлт",
    goal: "1990–2024 оны зургуудаар <b>ойн бүрхэвчийн цуваа</b> байгуулж, огтлол ба түймрийн <b>ойн алдагдал</b>, түймрийн <b>түлэгдлийн зэрэглэл (dNBR)</b>, " +
      "түймэр, огтлолын дараах <b>ургамлын сэргэлт</b>-ийг илрүүлэх; талбай (км²) ба жилийн хурдыг тооцож, лавлах өөрчлөлттэй харьцуулан нарийвчлалыг (каппа) үнэлэх.",
    kit: ["Олон сувгийн зураг 120 × 80 пиксел (30 м, 3.6 × 2.4 км), 1990–2024, 7–8-р сар", "NIR (B5), SWIR2 (B7), улаан (B4) суваг", "NBR, dNBR, NDVI", "Ойн маскийн босго",
      "Түлэгдлийн зэрэглэлийн хүснэгт (USGS)", "Ойт уулын 3D загвар, мод", "Хиймэл дагуул, сканердах зурвас"],
    theory: "<b>NBR</b> (түлэгдлийн хэвийн индекс) = (NIR − SWIR2)/(NIR + SWIR2): эрүүл ой NIR-д өндөр, SWIR2-т бага ойлттой (NBR ≈ 0.5–0.8), түлэгдсэн газар эсрэгээрээ (NBR < 0). " +
      "<b>dNBR</b> = NBR<sub>өмнө</sub> − NBR<sub>дараа</sub>; эерэг — ургамал алдагдсан, сөрөг — сэргэсэн.<br>" +
      "<b>USGS-ийн зэрэглэл</b> (Кей, Бенсон 2006): < 0.10 түлээгүй, 0.10–0.27 бага, 0.27–0.44 дунд-бага, 0.44–0.66 дунд-их, > 0.66 их.<br>" +
      "<b>Ойн маск:</b> NBR > босго ба NDVI > 0.5 (ус NBR өндөртэй боловч NDVI сөрөг). Өвс (NBR ≈ 0.4) ба навчит ой (≈ 0.53)-н ялгаа бага тул босгыг нарийн тааруулна.<br>" +
      "<b>Хурд:</b> цэвэр өөрчлөлт = (A₂ − A₁)/(t₂ − t₁), км²/жил; жилийн хомсдол = алдагдал/(A₁·Δt)·100 %.<br>" +
      "<b>Хэлбэр:</b> огтлол — тэгш өнцөгт, хурц хилтэй; түймэр — жигд бус, төвдөө их зэрэглэлтэй. <b>Залгамж:</b> түлэгдэл → нүцгэн хөрс (1–2 жил) → өвс → сөөг → хус (≈ 15 жил) — " +
      "Монголын тайгад түймрийн дараа хус, улиас түрүүлж ургадаг; ар энгэрт ой, өвөр энгэрт хээр (ойт хээр).<br>Огтлол, түймрийн он, газар — seed-ээр үүссэн <b>сургалтын утга</b>.",
    safety: "Компьютерийн ажил. Түймрийн талбайн хээрийн шалгалтад шатсан мод унах, үнсэн доорх халуун голомт, утааны аюултай — түймэр бүрэн унтарсныг онцгой байдлын албанаас лавлаж, " +
      "хоёроос доошгүй хүнтэй, холбооны хэрэгсэлтэй яв. Үүл, үүлний ба уулын сүүдэр dNBR-д хуурамч өөрчлөлт өгнө — ижил улирлын (7–8-р сар) зураг харьцуул.",
    steps: ["Байгалийн ба SWIR хуурамч өнгө (7-5-4)-өөр ой, огтлол, түймрийн ул мөрийг танина.", "Ойн босгыг (NBR) тааруулж маскийн OA-г шалгаад «Ойн бүрхэвчийн цуваа» байгуулна.",
      "Түймрийн өмнөх ба дараах оныг сонгож dNBR-ийн зэрэглэл, түлэгдсэн талбайг хэмжин бүртгэнэ.", "≥ 5 жилийн зайтай хосоор огтлолын алдагдал, жилийн хурдыг бүртгэнэ.",
      "Түймрээс хойш 5–15 жилийн хосоор ургамлын сэргэлтийн талбайг хэмжинэ.", "«Дүгнэлт» — оноо ба лавлахтай харьцуулалт."],
    params: [
      { k: "y1", n: "Он₁ (өмнөх зураг)", min: YA, max: YB, step: 1, v: 2000 },
      { k: "y2", n: "Он₂ (дараах зураг)", min: YA, max: YB, step: 1, v: 2024 },
      { k: "thrL", n: "Алдагдлын босго (dNBR >)", min: 0.05, max: 0.6, step: 0.01, v: 0.27 },
      { k: "thrF", n: "Ойн босго (NBR >)", min: 0.3, max: 0.7, step: 0.01, v: 0.46 },
      { k: "view", n: "Гадаргын зураг", opts: [["tc", "Байгалийн өнгө (Он₂)"], ["sw", "SWIR хуурамч өнгө 7-5-4 (Он₂)"], ["nbr", "NBR (Он₂)"], ["dnbr", "dNBR-ийн зэрэглэл"], ["chg", "Өөрчлөлтийн зураг"]], v: "tc" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "ser", n: "Ойн бүрхэвчийн цуваа", icon: "bolt" }, { k: "new", n: "Шинэ газар", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "Ойн талбай, км²", type: "both", series: [{ n: "Ойн бүрхэвчийн цуваа", c: "#15803d" }, { n: "Бүртгэсэн (Он₂)", c: "#dc2626" }] },
    cols: ["Он₁→Он₂", "Ой₁, км²", "Ой₂, км²", "Алдагдал, км²", "Сэргэлт, км²", "dNBR ≥ 0.1, км²", "Өөрчлөлт, км²/жил", "κ"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; st.ser = 0; st.pk = null; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "y1" || k === "y2") { calc(); S.scan(); X.step(2); }
      else if (k === "thrL") { calc(); X.step(3); }
      else if (k === "thrF") { if (st.ser) series(false); calc(); X.step(1); }
      else if (k === "view") { paint(); X.step(0); }
    },
    onAction(k) {
      if (k === "rec") { const y1 = +P.y1, y2 = +P.y2;
        X.row([`${y1}→${y2}`, nf(A.f1, 2), nf(A.f2, 2), nf(A.lo, 2), nf(A.rg, 2), nf(A.bu, 2), sgn(A.rate, 3), nf(A.kL, 2)]);
        st.log.push([y1, y2, +P.thrL, +P.thrF, r6(A.f1), r6(A.f2), r6(A.lo), r6(A.rg), r6(A.bu), r6(A.kL), r6(A.oaF)]); if (st.log.length > 40) st.log.shift();
        chart(); X.note(`Бүртгэв: ${y1} → ${y2} — алдагдал ${nf(A.lo, 2)} км², сэргэлт ${nf(A.rg, 2)} км²`); X.step(3); }
      else if (k === "ser") { series(true); X.step(1); }
      else if (k === "new") { st.seed = seed0(); st.pk = null; build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Харьцуулах он", `${P.y1} → ${P.y2}`], ["Ойн талбай (Он₂)", nf(A?.f2, 2), "км²"], ["Ойн алдагдал", nf(A?.lo, 2), "км²"], ["Ургамлын сэргэлт", nf(A?.rg, 2), "км²"],
      ["dNBR ≥ 0.10 талбай", nf(A?.bu, 2), "км²"], ["Цэвэр өөрчлөлт", sgn(A?.rate, 3), "км²/жил"], ["Алдагдлын каппа", nf(A?.kL, 2)],
      ["Цэгийн dNBR", st.pk && DN ? nf(DN[st.pk[1] * GW + st.pk[0]], 2) : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, ser: st.ser, pk: st.pk }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = keepLog(s.log, 40, (r) => (r.length >= 11 ? [yr(r[0], YA), yr(r[1], YB), num(r[2], 0, 1, 0.27), num(r[3], 0, 1, 0.46), num(r[4], 0, 20, 0), num(r[5], 0, 20, 0),
        num(r[6], 0, 20, 0), num(r[7], 0, 20, 0), num(r[8], 0, 20, 0), num(r[9], -1, 1, 0), num(r[10], 0, 1, 0)] : null));
      st.ser = bit(s.ser); st.pk = Array.isArray(s.pk) && s.pk.length === 2 ? [Math.round(num(s.pk[0], 0, GW - 1, 0)), Math.round(num(s.pk[1], 0, GH - 1, 0))] : null;
      if (sd !== st.seed) { st.seed = sd; build(); } else { ser = null; if (st.ser) series(false); calc(); }
    },
    dispose() { SC.clear(); },
  };
};

/* ======================= desert — цөлжилтийн мониторинг (NDVI, альбедо, элс, DDI, RESTREND) ======================= */
const albedo = (b, k) => 0.356 * b.b2[k] + 0.13 * b.b4[k] + 0.373 * b.b5[k] + 0.085 * b.b6[k] + 0.072 * b.b7[k] - 0.0018; // Лян (2001), Landsat
const DDN = ["Маш хүчтэй", "Хүчтэй", "Дунд", "Сул", "Цөлжилтгүй"], DDC = ["#7f1d1d", "#dc2626", "#f59e0b", "#fde68a", "#16a34a"], DDR = DDC.map(h2r);
const TRB = [-0.03, -0.01, 0.01], TRN = ["Хүчтэй бууралт (< −0.03)", "Бууралт", "Тогтвортой (±0.01)", "Өсөлт (> 0.01)"], TRC = ["#b91c1c", "#f97316", "#e5e7eb", "#16a34a"], TRR = TRC.map(h2r);
const trc = (v) => (v < TRB[0] ? 0 : v < TRB[1] ? 1 : v <= TRB[2] ? 2 : 3);
function desertWorld(seed) {
  const cell = 60, R = rx(hash(seed, "de", 1)), N = noise(hash(seed, "de", 2)), g0 = relief(hash(seed, "de"), "plain", { rel: 45, base: 1180, cell }),
    dn = relief(hash(seed, "de", 3), "dunes", { rel: 16, base: 0, cell });
  const pot = new Float32Array(NPX), deg = new Float32Array(NPX), wash = new Float32Array(NPX), proj = new Float32Array(NPX), tex = new Float32Array(NPX), th = (12 + 26 * R()) * Math.PI / 180;
  const cx = Math.cos(th), cy = Math.sin(th), wells = [[R.int(28, 55), R.int(26, 48)], [R.int(66, 98), R.int(36, 62)]], soum = [R.int(78, 104), R.int(9, 22)], lake = [R.int(18, 36), R.int(8, 20)], ph = R() * 6.28;
  for (let k = 0; k < NPX; k++) { const i = k % GW, j = (k / GW) | 0, v = j / (GH - 1);
    pot[k] = clamp(0.66 - 0.58 * v + 0.12 * N.fbm(i * 0.035, j * 0.035, { oct: 4 }), 0.02, 0.8);
    const dw = Math.min(...wells.map(([a, b]) => Math.hypot(i - a, j - b))), ds = Math.hypot(i - soum[0], j - soum[1]); deg[k] = 0.32 * Math.exp(-dw / 8) + 0.3 * Math.exp(-ds / 7);
    const wx = GW * (0.56 + 0.1 * Math.sin(j / GH * 4 + ph)); wash[k] = Math.exp(-(((i - wx) / 2.2) ** 2));
    proj[k] = i * cx + j * cy + 5 * N.fbm(i * 0.06 + 3, j * 0.06, { oct: 3 }); tex[k] = 1 + 0.05 * N.fbm(i * 0.2, j * 0.2, { oct: 2 }); }
  const vel = 10 + 12 * R(), f0 = 16 + 8 * R(), rain = {}, an = {}; let a0 = 0;
  for (let y = YA; y <= YB; y++) { a0 = 0.35 * a0 + R.g(); an[y] = a0; rain[y] = Math.round(clamp(170 * (1 - 0.0065 * (y - YA)) * (1 + 0.22 * a0), 55, 320)); }
  const fsand = (k, y) => sstep(-2.5, 2.5, f0 + vel * (y - YA) / cell - proj[k]);
  const fveg = (k, y) => clamp(pot[k] * (0.45 + 0.55 * rain[y] / 170) - deg[k] * (0.3 + 0.7 * (y - YA) / 34), 0, 0.85);
  const lakeR = (y) => Math.max(0, 4.6 - 0.11 * (y - YA) + 0.5 * an[y]);
  const E = (c) => OB.map((q) => bandR(c, q));
  // bands — шугаман спектрийн холимог: ургамал (ногоон + хагд) + сөөг + элс + хайрган хөрс; ус — нуур
  function bands(y, s) {
    const Rn = rx(hash(s, "deb", y)), b = {}, fs = new Float32Array(NPX), wt = new Uint8Array(NPX), lr = lakeR(y), Eg = E("grass"), Ed = E("drygrass"), Es = E("sand"), Eo = E("soil"), Eh = E("shrub"), Ew = E("water");
    for (const q of OB) b[q] = new Float32Array(NPX);
    for (let k = 0; k < NPX; k++) { const i = k % GW, j = (k / GW) | 0, s0 = fsand(k, y), v = fveg(k, y) * (1 - s0), sh = 0.35 * wash[k] * (1 - s0), w = Math.hypot(i - lake[0], j - lake[1]) < lr ? 1 : 0;
      fs[k] = s0; wt[k] = w; const so = Math.max(0, 1 - v - sh - s0);
      for (let q = 0; q < 7; q++) b[OB[q]][k] = w ? Ew[q] + 0.004 * Rn.g() : clamp((v * (0.7 * Eg[q] + 0.3 * Ed[q]) + sh * Eh[q] + s0 * Es[q] + so * Eo[q]) * tex[k] + 0.006 * Rn.g(), 0, 1); }
    return { b, fs, wt };
  }
  return { g0, dn, rain, vel, th, wells, soum, lake, fsand, fveg, bands, wash, cell };
}
M.desert = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), log: [], tr: 0, seen: 0 }, SC = new Map(), NP = G.low ? 120 : 240, NG = G.low ? 140 : 260, ND = G.low ? 130 : 280;
  let W = null, S = null, Z = null, cur = null, SM = null, A = null, TR = null, RT = null, trS = null, rtS = null, DD = null, DK = 2, DB = null, sandK = [];
  let sax = null, tuft = null, dust = null, gers = [], wells = [], pp = null, PR = rx(7);
  const VN = { tc: "Байгалийн өнгө (4-3-2)", ndvi: "NDVI", alb: "Альбедо", sand: "Элсэн бүрхэвч (NDVI < 0.12, α > 0.30)", ddi: "Цөлжилтийн зэрэг (DDI)",
    trend: "NDVI-ийн хандлага, 10 жилд", rest: "RESTREND — хур тунадасны нөлөөг хассан хандлага" };
  const at = (y) => memo(SC, st.seed + "|" + y, () => { const r = W.bands(y, st.seed), nv = idx.nd(r.b.b5, r.b.b4), al = new Float32Array(NPX);
    for (let k = 0; k < NPX; k++) al[k] = albedo(r.b, k); return Object.assign(r, { nv, al }); }, 6);
  const bound = (nv, thr) => { const sm = blur(nv, 2); let s = 0; for (let i = 0; i < GW; i++) { let j = GH - 1; while (j > 0 && sm[j * GW + i] < thr) j--; s += GH - 1 - j; } return s / GW * W.cell / 1000; };
  const ddc = (v) => (v < DB[1] ? 0 : v < DB[2] ? 1 : v < DB[3] ? 2 : v < DB[4] ? 3 : 4);
  const terr = (y) => { for (let k = 0; k < NPX; k++) Z.a[k] = W.g0.a[k] + W.dn.a[k] * W.fsand(k, y); };
  function build() {
    W = desertWorld(st.seed); SC.clear(); TR = RT = trS = rtS = null; PR = rx(hash(st.seed, "pr"));
    const r0 = at(YA), Rr = rx(hash(st.seed, "smp0")), p0 = []; for (let q = 0; q < 500; q++) { const k = Rr.int(0, NPX - 1); if (!r0.wt[k]) p0.push([r0.nv[k], r0.al[k]]); }
    const f0 = lfit(p0), d0 = []; DK = f0.b < -0.05 ? -1 / f0.b : 4; for (let k = 0; k < NPX; k++) if (!r0.wt[k]) d0.push(DK * r0.nv[k] - r0.al[k]); DB = classify(d0, 5, "quant");
    if (!Z) Z = grid(GW, GH, 0, W.cell); terr(+P.yr);
    if (!S) { S = stage(X, K, G, { g: Z, hx: 8, board: "Цөлжилтийн мониторинг", tag: "Говь-хээрийн шилжилтийн бүс (7.2 × 4.8 км) — хиймэл дагуулын зураг наасан; элсэн манхан баруунаас нүүнэ" });
      sax = G.trees(NP, { kind: "saxaul", scale: 0.17 }); tuft = G.trees(NG, { kind: "grass", scale: 0.12 }); dust = G.parts(ND, { size: 0.035, color: "#e9c46a" });
      pp = { x: new Float32Array(ND), y: new Float32Array(ND), h: new Float32Array(ND), s: new Float32Array(ND) };
      for (let q = 0; q < 5; q++) gers.push(ger(X, "Гэр — сумын төвийн айл (бэлчээрийн ачаалал төвлөрнө)"));
      for (let q = 0; q < 2; q++) { const g = new T3.Group(), b = X.box(0.12, 0.05, 0.12, "#78716c"), p = X.cyl(0.008, 0.008, 0.22, "#57534e"); p.position.set(0.04, 0.05, 0); g.add(b, p); X.add(g);
        X.tag(b, "Худаг — эргэн тойрондоо малын бэлчээрийн доройтлын голомт (сургалтын загвар)"); wells.push(g); } }
    else S.set(Z);
    gers.forEach((g, q) => putAt(S.T, g, clamp(W.soum[0] + [0, 3, -3, 2, -2][q], 0, GW - 1), clamp(W.soum[1] + [0, 1, 1, -2, -2][q], 0, GH - 1)));
    wells.forEach((g, q) => putAt(S.T, g, W.wells[q][0], W.wells[q][1]));
    if (st.tr) trend(false); calc(); S.scan();
  }
  function calc() {
    const y = +P.yr; cur = at(y); const nv = cur.nv, al = cur.al, tS = new Uint8Array(NPX); SM = new Uint8Array(NPX); DD = new Float32Array(NPX); sandK = []; let sn = 0, sa = 0, n = 0, ns = 0, sev = 0;
    for (let k = 0; k < NPX; k++) { DD[k] = DK * nv[k] - al[k]; if (cur.wt[k]) continue; n++; sn += nv[k]; sa += al[k]; if (nv[k] < 0.12 && al[k] > 0.3) { SM[k] = 1; ns++; }
      if (cur.fs[k] > 0.5) { tS[k] = 1; sandK.push(k); } if (DD[k] < DB[1]) sev++; }
    const Rr = rx(hash(st.seed, "smp", y)), pts = []; for (let q = 0; q < 260; q++) { const k = Rr.int(0, NPX - 1); if (!cur.wt[k]) pts.push([r6(nv[k]), r6(al[k])]); }
    A = { y, P: W.rain[y], nv: sn / n, al: sa / n, sand: ns / n, sk: kap(tS, SM).kappa, bd: bound(nv, +P.thrB), sev: sev / n, pts, fit: lfit(pts) };
    terr(y); S.set(Z, false); paint(); board(); chart(); plants();
  }
  function paint() {
    const v = P.view, tc = comp(cur, "tcb"), nc = icol("ndvi", -1, 1), gc = icol("gray", 0.05, 0.5), F = v === "trend" ? TR : v === "rest" ? RT : null;
    st.seen |= v === "trend" ? 1 : v === "rest" ? 2 : v === "ddi" ? 4 : 0;
    S.paint(v === "ndvi" ? (k) => nc(cur.nv[k]) : v === "alb" ? (k) => gc(cur.al[k]) : v === "sand" ? (k) => (SM[k] ? [234, 179, 8] : mix3(tc(k), [255, 255, 255], 0.5))
      : v === "ddi" ? (k) => (cur.wt[k] ? [37, 99, 235] : DDR[ddc(DD[k])]) : F ? (k) => (cur.wt[k] ? [37, 99, 235] : TRR[trc(F[k])]) : tc);
  }
  function board() {
    S.draw((c, Wc) => {
      const v = P.view, F = v === "trend" ? trS : v === "rest" ? rtS : null;
      bHead(c, Wc, `Цөлжилтийн мониторинг — ${A.y} он`, `Хур тунадас ${nf(A.P, 0)} мм (сургалтын утга)`);
      bMap(c, 16, 62, 552, 368, (v === "trend" || v === "rest") && !TR ? "Хандлага тооцоогүй — байгалийн өнгө" : VN[v]);
      if (v === "ndvi") bRamp(c, 16, 456, 552, icol("ndvi", -1, 1), -1, 1, "NDVI");
      else if (v === "alb") bRamp(c, 16, 456, 552, icol("gray", 0.05, 0.5), 0.05, 0.5, "Альбедо");
      else if (v === "sand") bKeys(c, 16, 456, 552, [["Элс, нүцгэн гадарга", "#eab308"], ["Бусад", "#e2e8f0"]], 2, 17);
      else if (v === "ddi") bKeys(c, 16, 456, 552, DDN.map((t, q) => [t, DDC[q]]).concat([["Ус", "#2563eb"]]), 3, 17);
      else if (F) bKeys(c, 16, 456, 552, TRN.map((t, q) => [`${t.split(" (")[0]} ${pc(F[q], 0)} %`, TRC[q]]), 2, 17);
      else bLine(c, (v === "trend" || v === "rest") ? "«Хандлагын зураг (1990–2024)» товчийг дарна уу" : "Элс — цайвар шар, хайрган говь — бор саарал, хээр — ногоовтор", 456, { w: 700 });
      bLine(c, "Альбедо α = 0.356·B2 + 0.130·B4 + 0.373·B5 + 0.085·B6 + 0.072·B7 − 0.0018 (Лян 2001)", 520, { s: 16 });
      bLine(c, `DDI = k·NDVI − α, k = ${nf(DK, 2)} (1990 оны NDVI–α шулуунаас, анги — 1990 оны квантиль)`, 548, { s: 16 });
      bLine(c, `Энэ оны NDVI–α: α = ${nf(A.fit.a, 3)} ${A.fit.b < 0 ? "−" : "+"} ${nf(Math.abs(A.fit.b), 3)}·NDVI, r = ${nf(A.fit.r, 2)} · 1 пиксел = 60 м`, 576, { s: 16 });
      bStat(c, 590, 74, 418, [["NDVI дундаж", nf(A.nv, 3)], ["Альбедо дундаж", nf(A.al, 3)], ["Элсэн бүрхэвч", pc(A.sand) + " %"], ["Элсний маскийн κ", nf(A.sk, 2)],
        ["Говийн хил (өмнөд захаас)", nf(A.bd, 2) + " км"], ["Маш хүчтэй цөлжилт", pc(A.sev) + " %", "#b91c1c"]], 17);
      const L1 = st.log.slice().sort((a, b) => a[0] - b[0]);
      plot(c, 586, 262, 426, 370, [{ pts: L1.map((r) => [r[0], r[2]]), c: "#16a34a", w: 3, dots: 6, n: "NDVI" }, { pts: L1.map((r) => [r[0], r[3]]), c: "#ea580c", w: 3, dots: 6, n: "Альбедо" }],
        { xr: [YA, YB], yr: [0, 0.5], s: 15, xl: "Он — бүртгэсэн дундаж", lines: [{ x: A.y, c: "#94a3b8" }] });
    });
  }
  function chart() {
    const f = A.fit, ln = []; if (Number.isFinite(f.b)) for (let q = 0; q <= 16; q++) { const x = -0.05 + q * 0.04; ln.push([r6(x), r6(f.a + f.b * x)]); }
    X.plotSet(0, A.pts); X.plotSet(1, ln);
  }
  function plants() {
    const y = +P.yr, Sx = [], Gx = [];
    for (const [i, j, w, v, s] of grid3(hash(st.seed, 8), 3, (k, R) => [W.wash[k] * (1 - cur.fs[k]), W.fveg(k, y) * (1 - cur.fs[k]), 0.7 + 0.6 * R()])) {
      if (w > 0.45) Sx.push([i, j, s, 0]); else if (v > 0.22) Gx.push([i, j, s * (0.6 + v), clamp(v * 3 - 1, -1, 1)]); }
    plant(sax, NP, S.T, Sx); plant(tuft, NG, S.T, Gx);
    for (let q = 0; q < ND; q++) spawn(q);
  }
  function spawn(q) {
    if (!sandK.length) { pp.x[q] = -9; return; } const k = sandK[PR.int(0, sandK.length - 1)];
    pp.x[q] = k % GW + PR() - 0.5; pp.y[q] = ((k / GW) | 0) + PR() - 0.5; pp.h[q] = PR() * 3; pp.s[q] = 2.5 + 3 * PR();
  }
  function trend(note = true) {
    const Y = []; for (let y = YA; y <= YB; y += 2) Y.push(y); const n = Y.length, sN = new Float64Array(NPX), sTN = new Float64Array(NPX), sPN = new Float64Array(NPX);
    let sT = 0, sTT = 0, sP = 0, sPP = 0, sTP = 0;
    for (const y of Y) { const r = at(y), t = y - 2007, p = W.rain[y]; sT += t; sTT += t * t; sP += p; sPP += p * p; sTP += t * p;
      for (let k = 0; k < NPX; k++) { const v = r.nv[k]; sN[k] += v; sTN[k] += t * v; sPN[k] += p * v; } }
    const mt = sT / n, mp = sP / n, vt = sTT / n - mt * mt, vp = sPP / n - mp * mp, ctp = sTP / n - mt * mp; TR = new Float32Array(NPX); RT = new Float32Array(NPX);
    const a = [0, 0, 0, 0], b = [0, 0, 0, 0];
    for (let k = 0; k < NPX; k++) { const mn = sN[k] / n, ctn = sTN[k] / n - mt * mn, cpn = sPN[k] / n - mp * mn, bb = vp > 0 ? cpn / vp : 0;
      TR[k] = ctn / vt * 10; RT[k] = (ctn - bb * ctp) / vt * 10; a[trc(TR[k])]++; b[trc(RT[k])]++; }
    trS = a.map((v) => v / NPX); rtS = b.map((v) => v / NPX); st.tr = 1;
    if (note) X.note(`Хандлага (18 зураг): бууралттай талбай ${pc(trS[0] + trS[1], 0)} %, хур тунадасны нөлөөг хассаны дараа ${pc(rtS[0] + rtS[1], 0)} %`);
  }
  function score() {
    const Lg = st.log, ys = [...new Set(Lg.map((r) => r[0]))], c1 = ys.length >= 6 && span(ys) >= 25, c2 = !!st.tr && (st.seen & 3) === 3;
    const fr = lfit(Lg.map((r) => [r[2], r[3]])), c3 = Lg.length >= 4 && fr.r <= -0.7, thr = +P.thrB, Lb = Lg.filter((r) => Math.abs(r[7] - thr) < 1e-6);
    const fb = lfit(Lb.map((r) => [r[0], r[5]])), tb = (bound(at(YB).nv, thr) - bound(at(YA).nv, thr)) / (YB - YA);
    const c4 = Lb.length >= 4 && Number.isFinite(fb.b) && Math.sign(fb.b) === Math.sign(tb) && Math.abs(fb.b - tb) <= Math.max(0.5 * Math.abs(tb), 0.004);
    const so = Lg.slice().sort((a, b) => a[0] - b[0]), e = so[so.length - 1], c5 = (st.seen & 4) > 0 && so.length >= 2 && e[4] > so[0][4] && e[0] - so[0][0] >= 15;
    const fn = lfit(Lg.map((r) => [r[0], r[2]])), sc = c1 * 20 + c2 * 20 + c3 * 20 + c4 * 20 + c5 * 20, fp = lfit(Lg.map((r) => [r[1], r[2]]));
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ≥ 6 оны зураг, ≥ 25 жилийн хүрээнд бүртгэсэн (20): ${ys.length} он, ${span(ys)} жил<br>` +
      `${ok(c2)} Пиксел бүрийн хандлага ба RESTREND-ийг тооцож хоёуланг нь харсан (20)${trS ? `: бууралт ${pc(trS[0] + trS[1], 0)} % → RESTREND ${pc(rtS[0] + rtS[1], 0)} % (хүний нөлөө — худаг, сумын төв)` : ""}<br>` +
      `${ok(c3)} NDVI ба альбедогийн сөрөг хамаарал r ≤ −0.70 (20): r = ${nf(fr.r, 2)}<br>` +
      `${ok(c4)} Говь-хээрийн хилийн шилжилт (≥ 4 бүртгэл, ижил босго): ${sgn(fb.b * 10, 2)} км/10 жил, лавлах ${sgn(tb * 10, 2)} км/10 жил (20)<br>` +
      `${ok(c5)} DDI-ийн зураг харж, элсэн бүрхэвчийн өсөлтийг ≥ 15 жилээр баталсан (20)${so.length >= 2 ? `: ${pc(so[0][4])} % → ${pc(e[4])} %` : ""}<br>` +
      `NDVI-ийн хандлага (бүртгэл) ${sgn(fn.b * 10, 3)} / 10 жил; NDVI ба хур тунадасны хамаарал r = ${nf(fp.r, 2)}; элсэн манхны нүүдэл (лавлах) ≈ ${nf(W.vel, 0)} м/жил. ` +
      "Лавлах: Говийн хээрийн NDVI 7-р сард ≈ 0.2–0.45, цөлийн < 0.1; элсний альбедо ≈ 0.35–0.45, ногоон хээрийн ≈ 0.18–0.22. Хуурай ба чийглэг жилийг харьцуулбал хуурамч «цөлжилт» гарна — " +
      "олон жилийн хандлага ба хур тунадасны засвар (RESTREND) хэрэгтэй. Утга — сургалтын.");
    X.step(5);
  }
  return {
    title: "Цөлжилтийн мониторинг: NDVI, альбедо, элс, говь-хээрийн хил",
    goal: "1990–2024 оны зургуудаар <b>NDVI</b>, <b>альбедо</b>, <b>элсэн бүрхэвч</b>-ийн өөрчлөлтийг хэмжиж, NDVI–альбедогийн орон зайгаар <b>цөлжилтийн зэрэг (DDI)</b>-ийг зураглах; " +
      "пиксел бүрийн <b>хандлага</b> ба хур тунадасны нөлөөг хассан <b>RESTREND</b>-ээр уур амьсгалын ба хүний нөлөөг ялгах; <b>говь-хээрийн хилийн шилжилт</b>-ийг км/10 жилээр тооцох.",
    kit: ["Олон сувгийн зураг 120 × 80 пиксел (60 м, 7.2 × 4.8 км), 1990–2024, 7-р сар", "Сумын хур тунадасны цуваа (сургалтын)", "NDVI, альбедо (Лян), DDI",
      "Пикселийн шугаман хандлага ба RESTREND", "Элсэн манхан, заг, гэр, худгийн 3D загвар", "Хиймэл дагуул"],
    theory: "<b>NDVI</b> = (NIR − R)/(NIR + R); 60 м пикселд ургамал, хөрс, элсний <b>шугаман холимог</b>: ρ = Σ f<sub>i</sub>·ρ<sub>i</sub> — ургамлын бүрхэц буурахад NDVI буурч, альбедо өснө.<br>" +
      "<b>Альбедо</b> (Лян 2001, Landsat): α = 0.356·B2 + 0.130·B4 + 0.373·B5 + 0.085·B6 + 0.072·B7 − 0.0018.<br>" +
      "<b>DDI</b> (Зэн нар, 2006): NDVI–α орон зайд цөлжилтийн чиглэлд перпендикуляр шугам: DDI = k·NDVI − α, k = −1/налуу; бага DDI — хүчтэй цөлжилт.<br>" +
      "<b>Хандлага:</b> пиксел бүрт NDVI-г оноор шугаман регресс (10 жилийн өөрчлөлт). <b>RESTREND</b> (Эванс, Гиркен 2004): NDVI = a + b·P регрессийн үлдэгдлийн хандлага — " +
      "хур тунадасаар тайлбарлагдахгүй (хүний) доройтлыг ялгана.<br><b>Говь-хээрийн хил:</b> гөлгөршүүлсэн NDVI = босго шугам; өмнөд захаас хойш км. " +
      "Элсэн манхан зонхилох салхиар нүүнэ (Говьд жилд хэдэн арван метр). Хур тунадас, худаг, элсний хурд — <b>сургалтын утга</b>.",
    safety: "Компьютерийн ажил. Говьд хээрийн шалгалт хийхэд ус, түлш, холбоо (хиймэл дагуулын утас), GPS заавал; шороон шуурга, халалтаас сэргийл. " +
      "Ганцаар бүү яв, маршрутаа сумын төвд мэдэгд. Нэг удаагийн хуурай жилийн зургаар цөлжилт гэж дүгнэхгүй — олон жилийн цуваа ба хур тунадастай харьцуул.",
    steps: ["Байгалийн өнгө, NDVI, альбедогоор хээр, говь, элсэн манхан, худгийн орчмыг танина.", "Он солиж ≥ 6 жилд (1990–2024) «Хэмжилт бүртгэх» — NDVI, альбедо, элс, хил.",
      "NDVI–альбедогийн тархалтын график ба DDI-ийн зургийг харна.", "«Хандлагын зураг»-г тооцож, энгийн хандлага ба RESTREND-ийг харьцуулна.",
      "Говь-хээрийн хилийн босгыг тогтвортой барьж хилийн шилжилтийг хэмжинэ.", "«Дүгнэлт»."],
    params: [
      { k: "yr", n: "Зургийн он", min: YA, max: YB, step: 1, v: 1990 },
      { k: "thrB", n: "Говь-хээрийн хилийн NDVI босго", min: 0.1, max: 0.3, step: 0.01, v: 0.18 },
      { k: "view", n: "Гадаргын зураг", opts: [["tc", "Байгалийн өнгө"], ["ndvi", "NDVI"], ["alb", "Альбедо"], ["sand", "Элсэн бүрхэвч"], ["ddi", "Цөлжилтийн зэрэг (DDI)"],
        ["trend", "NDVI-ийн хандлага"], ["rest", "RESTREND"]], v: "tc" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "trend", n: "Хандлагын зураг (1990–2024)", icon: "bolt" }, { k: "new", n: "Шинэ газар", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "NDVI", y: "Альбедо", type: "scatter", series: [{ n: "Пиксел (энэ он)", c: "#a16207" }, { n: "Шугаман хамаарал", c: "#2563eb" }] },
    cols: ["Он", "Хур тунадас, мм", "NDVI дундаж", "Альбедо", "Элс, %", "Говийн хил, км", "Маш хүчтэй цөлжилт, %"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; st.tr = 0; st.seen = 0; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "yr") { calc(); S.scan(); X.step(1); }
      else if (k === "thrB") { calc(); X.step(4); }
      else if (k === "view") { paint(); board(); X.step(P.view === "ddi" ? 2 : P.view === "trend" || P.view === "rest" ? 3 : 0); }
    },
    onAction(k) {
      if (k === "rec") { X.row([A.y, nf(A.P, 0), nf(A.nv, 3), nf(A.al, 3), pc(A.sand), nf(A.bd, 2), pc(A.sev)]);
        st.log.push([A.y, A.P, r6(A.nv), r6(A.al), r6(A.sand), r6(A.bd), r6(A.sev), +P.thrB]); if (st.log.length > 40) st.log.shift();
        board(); X.note(`Бүртгэв: ${A.y} — NDVI ${nf(A.nv, 3)}, альбедо ${nf(A.al, 3)}, элс ${pc(A.sand)} %`); X.step(1); }
      else if (k === "trend") { trend(true); X.setParam("view", "trend"); paint(); board(); X.step(3); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt0) {
      const dt = clamp(dt0, 0, 0.05); if (!dust || !W) return; const cx = Math.cos(W.th), cy = Math.sin(W.th), o = [0, 0, 0];
      for (let q = 0; q < ND; q++) { if (pp.x[q] < -5) { dust.hide(q); continue; } pp.x[q] += cx * dt * pp.s[q]; pp.y[q] += cy * dt * pp.s[q]; pp.h[q] += dt * 4;
        if (pp.x[q] > GW - 1 || pp.y[q] > GH - 1 || pp.h[q] > 9) spawn(q); S.wp(pp.x[q], pp.y[q], 0.02 + 0.09 * Math.abs(Math.sin(pp.h[q] * 1.7)), o); dust.set(q, o[0], o[1], o[2]); }
      dust.flush();
    },
    read: () => [["Он", A ? String(A.y) : "—"], ["Хур тунадас", nf(A?.P, 0), "мм"], ["NDVI дундаж", nf(A?.nv, 3)], ["Альбедо дундаж", nf(A?.al, 3)], ["Элсэн бүрхэвч", pc(A?.sand), "%"],
      ["Говь-хээрийн хил", nf(A?.bd, 2), "км"], ["Маш хүчтэй цөлжилт", pc(A?.sev), "%"], ["Хандлага", TR ? `бууралт ${pc(trS[0] + trS[1], 0)} %` : "тооцоогүй"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, tr: st.tr, seen: st.seen }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = keepLog(s.log, 40, (r) => (r.length >= 8 ? [yr(r[0], YA), num(r[1], 0, 999, 0), num(r[2], -1, 1, 0), num(r[3], 0, 1, 0), num(r[4], 0, 1, 0), num(r[5], 0, 99, 0),
        num(r[6], 0, 1, 0), num(r[7], 0, 1, 0.18)] : null));
      st.tr = bit(s.tr); st.seen = Math.round(num(s.seen, 0, 7, 0));
      if (sd !== st.seed) { st.seed = sd; build(); } else { TR = RT = trS = rtS = null; if (st.tr) trend(false); calc(); }
    },
    dispose() { SC.clear(); },
  };
};

/* ======================= glacier — мөсөн голын мониторинг (NDSI) ======================= */
const GC = ["snow", "ice", "rock", "grass", "shrub", "conifer", "water", "turbid", "drygrass"], GI = Object.fromEntries(GC.map((c, q) => [c, q]));
function glacierWorld(seed) {
  const cell = 60, g = relief(hash(seed, "gl"), "mount", { rel: 1300, base: 2700, cell }), R = rx(hash(seed, "gl", 1)), N = noise(hash(seed, "gl", 2));
  g.a.set(blur(g.a, 1)); // 60 м нүдэнд хурц оргилыг зөөлрүүлнэ
  const tp = tpi(g, 6), asp = aspect(g), sl = slope(g), srt = Float32Array.from(g.a).sort(), q = (p) => srt[Math.floor(clamp(p, 0, 1) * (NPX - 1))];
  const eff = new Float32Array(NPX), base = new Uint8Array(NPX), sn = new Float32Array(NPX), dn = new Float32Array(NPX);
  for (let k = 0; k < NPX; k++) { const a = asp.a[k], nth = a < 0 ? 0 : Math.cos(a * Math.PI / 180), i = k % GW, j = (k / GW) | 0, z = g.a[k];
    eff[k] = z + 1.6 * Math.max(0, -tp.a[k]) + 90 * nth - 5 * Math.max(0, sl.a[k] - 32); sn[k] = 70 * N.fbm(i * 0.09, j * 0.09, { oct: 3 }) + 60 * nth; dn[k] = N.fbm(i * 0.2 + 3, j * 0.2, { oct: 2 });
    base[k] = sl.a[k] > 36 || z > q(0.84) ? GI.rock : z > q(0.55) ? (N.fbm(i * 0.07 + 4, j * 0.07, { oct: 3 }) > 0.15 ? GI.shrub : GI.grass)
      : nth > 0.1 && z < q(0.42) ? GI.conifer : nth < -0.3 ? GI.drygrass : GI.grass; }
  const es = Float32Array.from(eff).sort(), zI0 = es[Math.floor(0.79 * (NPX - 1))], rI = 3.2 + 2.2 * R(), an = {}; let a0 = 0;
  for (let y = YA; y <= YB; y++) { a0 = 0.3 * a0 + R.g(); an[y] = a0; }
  const zI = (y) => zI0 + rI * (y - YA), ELA = (y) => zI0 + 0.45 * (q(1) - zI0) + rI * (y - YA) + 45 * an[y];
  const seas = (d) => 1150 * (1 - sstep(150, 228, d)) + 950 * sstep(255, 292, d);
  const IC = new Map(), ice = (y) => memo(IC, y, () => { const z0 = zI(y), m = new Uint8Array(NPX); for (let k = 0; k < NPX; k++) m[k] = eff[k] > z0 ? 1 : 0; return m; }, 40);
  const I0 = ice(YA), lakeOK = (k) => tp.a[k] < -28 && sl.a[k] < 10;
  function cover(y, d) {
    const m = ice(y), z0 = zI(y), zs = ELA(y) - seas(d), c = new Uint8Array(NPX);
    for (let k = 0; k < NPX; k++) { const z = g.a[k], snow = z + sn[k] > zs;
      if (m[k]) c[k] = snow ? GI.snow : eff[k] < z0 + 90 && tp.a[k] < -15 && dn[k] > -0.15 ? GI.rock : GI.ice;
      else if (I0[k] && lakeOK(k)) c[k] = d >= 165 ? GI.turbid : GI.ice;
      else c[k] = snow ? GI.snow : base[k]; }
    return c;
  }
  const TT = new Map(), term = (y) => memo(TT, y, () => { const cp = comps(ice(y)); let tk = -1; if (cp.big >= 0) for (let k = 0; k < NPX; k++) if (cp.lab[k] === cp.big && (tk < 0 || g.a[k] < g.a[tk])) tk = k;
    return tk < 0 ? [0, 0, NaN] : [tk % GW, (tk / GW) | 0, g.a[tk]]; }, 40);
  return { g, cell, ice, cover, term, rI, zmin: q(0), zmax: q(1), base };
}
M.glacier = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), log: [] }, SC = new Map(), NT = G.low ? 120 : 240;
  let W = null, S = null, cov = null, sc = null, NS = null, MK = null, TM = null, A = null, hist = null, man = null, tcn = null;
  const PXA = 0.0036, late = (d) => d >= 220 && d <= 255;
  const sceneAt = (y, d) => memo(SC, `${st.seed}|${y}|${d}`, () => { const c = W.cover(y, d); return { c, s: scene(hash(st.seed, "gs", y, d), { w: GW, h: GH, cover: c, cls: GC, doy: d, noise: 0.01, lat: 49 }) }; }, 6);
  function build() {
    W = glacierWorld(st.seed); SC.clear();
    if (!S) { S = stage(X, K, G, { g: W.g, hx: 0.65, board: "Мөсөн голын мониторинг", tag: "Өндөр уулын мөсөн голын сав (7.2 × 4.8 км) — хиймэл дагуулын зураг наасан гадарга" });
      man = K.person({ c: "#dc2626" }); K.put(man, 0, 0, 0, 0, 0.1); X.tag(man.g.children[0], "Мөсөн голын судлаач — төгсгөлийн байршлыг GPS-ээр хэмжинэ");
      tcn = G.trees(NT, { kind: "larch", scale: 0.16 }); hist = S.T.line([[0, 0], [1, 0]], "#facc15", { max: 40, r: 0.02, glow: true, lift: 0.04 }); }
    else S.set(W.g);
    plant(tcn, NT, S.T, grid3(hash(st.seed, 4), 3, (k, R) => (W.base[k] === GI.conifer ? [0.7 + 0.5 * R(), 0] : null)));
    calc(); S.scan();
  }
  function calc() {
    const y = +P.yr, d = +P.doy, r = sceneAt(y, d), t = +P.thr, nir = !!P.nir; cov = r.c; sc = r.s; NS = idx.ndsi(sc); const b5 = sc.b.b5; MK = new Uint8Array(NPX); TM = W.ice(y);
    let fs = 0, fw = 0, fd = 0; for (let k = 0; k < NPX; k++) { MK[k] = NS[k] > t && (!nir || b5[k] > 0.11) ? 1 : 0;
      if (MK[k] && !TM[k]) { if (cov[k] === GI.water || cov[k] === GI.turbid) fw++; else fs++; } else if (!MK[k] && TM[k]) fd++; }
    const cp = comps(MK); let tk = -1; if (cp.big >= 0) for (let k = 0; k < NPX; k++) if (cp.lab[k] === cp.big && (tk < 0 || W.g.a[k] < W.g.a[tk])) tk = k;
    const ref = W.term(YA), b0 = Math.floor(W.zmin / 200) * 200, nb = Math.ceil((W.zmax - b0) / 200), bs = Array.from({ length: nb }, () => [0, 0]);
    for (let k = 0; k < NPX; k++) { const q = clamp(Math.floor((W.g.a[k] - b0) / 200), 0, nb - 1); bs[q][0]++; bs[q][1] += MK[k]; }
    const fr = bs.map(([n, m]) => (n ? m / n : 0)); let sla = NaN; if (fr[nb - 1] >= 0.5) { sla = b0; for (let q = nb - 1; q >= 0; q--) if (fr[q] < 0.5) { sla = b0 + (q + 1) * 200; break; } }
    A = { area: cnt(MK) * PXA, kap: kap(TM, MK).kappa, tz: tk >= 0 ? W.g.a[tk] : NaN, ti: tk >= 0 ? tk % GW : -1, tj: tk >= 0 ? (tk / GW) | 0 : -1, sla, fr, b0, nb,
      td: tk >= 0 ? Math.hypot(tk % GW - ref[0], ((tk / GW) | 0) - ref[1]) * W.cell : NaN, fs: fs * PXA, fw: fw * PXA, fd: fd * PXA };
    paint(); board(); place(); chart();
  }
  function paint() {
    const v = P.view, tc = comp(sc, "tc"), nc = icol("div", -1, 1);
    S.paint(v === "s6" ? comp(sc, "s6") : v === "ndsi" ? (k) => nc(-NS[k]) : v === "mask" ? (k) => (MK[k] ? [37, 99, 235] : mix3(tc(k), [230, 230, 230], 0.5)) : tc);
  }
  function board() {
    S.draw((c, Wc) => {
      bHead(c, Wc, `NDSI > ${nf(+P.thr, 2)}${P.nir ? " ба NIR > 0.11" : ""} — ${P.yr} он, ${P.doy}-р өдөр`, "Алдааны зураг");
      px((k) => (MK[k] && TM[k] ? [37, 99, 235] : MK[k] ? (cov[k] === GI.water || cov[k] === GI.turbid ? [220, 38, 38] : [245, 158, 11]) : TM[k] ? [147, 51, 234] : [226, 232, 240]));
      bMap(c, 16, 62, 552, 368, "Лавлах мөсөн голын хилтэй харьцуулалт");
      bKeys(c, 16, 456, 552, [["Зөв: мөсөн гол", "#2563eb"], ["Улирлын цас (илүүдэл)", "#f59e0b"], ["Ус, нуур (илүүдэл)", "#dc2626"], ["Хогтой мөс (орхигдол)", "#9333ea"]], 2, 17);
      bLine(c, "NDSI = (G − SWIR1)/(G + SWIR1) · цас, мөс > 0.4 (Холл 1995); ус NIR < 0.11", 528, { w: 700, c: "#0f172a" });
      bLine(c, `Илүүдэл: цас ${nf(A.fs, 2)} км², ус ${nf(A.fw, 2)} км² · орхигдол ${nf(A.fd, 2)} км² · 1 пиксел = 60 м`, 558);
      bLine(c, "Цасны шугам ≈ тэнцвэрийн шугам (ELA) зөвхөн зуны төгсгөлд (8-р сар – 9-р сарын эхэн)", 588);
      bStat(c, 590, 74, 418, [["Цас, мөсний талбай", nf(A.area, 2) + " км²"], ["Каппа (лавлахтай)", nf(A.kap, 2)], ["Төгсгөлийн өндөр", nf(A.tz, 0) + " м"],
        ["Ухралт (1990 оны төгсгөлөөс)", nf(A.td, 0) + " м"], ["Цасны шугам (≥ 50 %)", Number.isFinite(A.sla) ? nf(A.sla, 0) + " м" : "—"]], 17);
      tx(c, "Өндрийн бүсээрх цасны хувь", 590, 252, { s: 18, w: 800, c: "#0f172a" });
      const L0 = []; for (let q = A.nb - 1; q >= 0 && L0.length < 9; q--) L0.push([`${A.b0 + q * 200}–${A.b0 + (q + 1) * 200} м`, A.fr[q] * 100, A.fr[q] >= 0.5 ? "#2563eb" : "#94a3b8", pc(A.fr[q], 0) + " %"]);
      kbars(c, 590, 268, 418, 350, L0, { s: 15, max: 100, lw: 0.4 });
    });
  }
  function place() {
    if (A.ti >= 0) { S.probe(A.ti, A.tj, `Төгсгөл ${nf(A.tz, 0)} м`); putAt(S.T, man.g, clamp(A.ti + 2, 0, GW - 1), A.tj); man.g.visible = true; } else { S.probe(null); man.g.visible = false; }
    const pts = st.log.filter((r) => late(r[1]) && r[9] >= 0).sort((a, b) => a[0] - b[0]).map((r) => [r[9], r[10]]);
    if (pts.length >= 2) { hist.set(pts); hist.mesh.visible = true; } else hist.mesh.visible = false;
  }
  function chart() { X.plotSet(0, st.log.filter((r) => late(r[1])).map((r) => [r[0], r[4]])); X.plotSet(1, st.log.filter((r) => !late(r[1])).map((r) => [r[0], r[4]])); }
  function score() {
    const Lg = st.log, L1 = Lg.filter((r) => late(r[1]) && r[3]), ys = [...new Set(L1.map((r) => r[0]))];
    const c1 = Lg.some((r) => r[8] >= 0.85), c2 = ys.length >= 4 && span(ys) >= 20;
    const fa = lfit(L1.map((r) => [r[0], r[4]])), ta = lfit(ys.map((y) => [y, cnt(W.ice(y)) * PXA])), a90 = fa.a + fa.b * YA, t90 = ta.a + ta.b * YA;
    const rm = a90 > 0 ? fa.b * 10 / a90 * 100 : NaN, rt = t90 > 0 ? ta.b * 10 / t90 * 100 : NaN, c3 = c2 && Number.isFinite(rm) && Math.abs(rm - rt) <= 0.3 * Math.abs(rt);
    const ft = lfit(L1.filter((r) => Number.isFinite(r[6])).map((r) => [r[0], r[6]])), tt = lfit(ys.map((y) => { const a = W.term(y), b = W.term(YA); return [y, Math.hypot(a[0] - b[0], a[1] - b[1]) * W.cell]; }));
    const c4 = L1.length >= 2 && span(ys) >= 15 && Number.isFinite(ft.b);
    const byY = {}; for (const r of Lg) (byY[r[0]] ||= []).push(r);
    const c5 = Object.values(byY).some((a) => new Set(a.map((r) => r[3])).size > 1 || span(a.map((r) => r[1])) >= 50), sc = c1 * 20 + c2 * 20 + c3 * 20 + c4 * 20 + c5 * 20;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Лавлах хилтэй каппа ≥ 0.85 (20): хамгийн сайн ${nf(Math.max(-1, ...Lg.map((r) => r[8])), 2)}<br>` +
      `${ok(c2)} Зуны төгсгөлийн (220–255-р өдөр, NIR шүүлтүүртэй) зургаар ≥ 4 он, ≥ 20 жилийн хүрээ (20): ${ys.length} он<br>` +
      `${ok(c3)} Талбайн агшилт ${sgn(rm, 1)} %/10 жил, лавлах ${sgn(rt, 1)} %/10 жил (±30 %, 20)<br>` +
      `${ok(c4)} Төгсгөлийн ухралтын хурд ${nf(ft.b, 1)} м/жил (лавлах ${nf(tt.b, 1)} м/жил; хогтой хэлийг NDSI алддаг тул төгсгөл өндөрт гарч болно) (20)<br>` +
      `${ok(c5)} Нэг онд NIR шүүлтүүртэй/шүүлтүүргүй эсвэл ≥ 50 хоногийн зөрүүтэй огноог харьцуулсан (20)<br>` +
      "Лавлах: цас, мөсний NDSI > 0.4 ба NIR (B5) > 0.11 (Холл нар 1995, MODIS-ийн цасны алгоритм); цэвэр ус NDSI ≈ 0.9 боловч NIR < 0.05. " +
      "Монгол Алтайн мөсөн голууд 1990-ээс хойш ≈ 30–40 % агшсан гэж үнэлдэг (ойролцоо); энэ загварын утга — сургалтын.");
    X.step(5);
  }
  return {
    title: "Мөсөн голын мониторинг: NDSI, талбай, төгсгөлийн ухралт, цасны шугам",
    goal: "<b>NDSI</b> ба NIR шүүлтүүрээр цас, мөсийг ялгаж <b>мөсөн голын талбай</b>, <b>төгсгөлийн өндөр, байршил</b>, <b>цасны шугам</b>-ыг олон жилээр хэмжих; " +
      "улирлын цас, хогтой мөс, мөсөн голын нуураас үүсэх алдааг үнэлж, зуны төгсгөлийн зургаар <b>агшилтын хурд</b> (%/10 жил) ба <b>ухралт</b> (м/жил)-ыг тооцох.",
    kit: ["Олон сувгийн зураг 120 × 80 пиксел (60 м, 7.2 × 4.8 км), 1990–2024", "Ногоон (B3), NIR (B5), SWIR1 (B6) суваг", "NDSI, NIR шүүлтүүр", "Лавлах мөсөн голын хил (хээрийн GPS + нарийн зураг)",
      "Өндрийн бүсийн хүснэгт (200 м)", "Уулын 3D загвар, судлаачийн дүрс", "Хиймэл дагуул"],
    theory: "<b>NDSI</b> = (G − SWIR1)/(G + SWIR1): цас, мөс ногоон гэрлийг их, SWIR1 (1.6 мкм)-ийг маш бага ойлгодог (NDSI ≈ 0.8–0.95); үүл SWIR1-д тод тул NDSI бага (≈ 0.2). " +
      "<b>Холлын</b> (1995) босго: NDSI > 0.4 ба <b>NIR > 0.11</b> — ус NDSI өндөр боловч NIR-д бараан тул хасагдана.<br>" +
      "<b>Алдаа:</b> (1) улирлын цас — хавар, намар уулын энгэрийг бүрхэж талбайг хэтрүүлнэ, тиймээс <b>зуны төгсгөл</b>ийн (8-р сар – 9-р сарын эхэн) зургийг харьцуулна; " +
      "(2) <b>хогтой мөс</b> — хэлний доод хэсгийг чулуу бүрхсэн тул NDSI алдана (дулааны суваг, налуугаар нэмж зураглана); (3) мөсөн голын нуур (булингартай).<br>" +
      "<b>Цасны шугам</b> — өндрийн бүс бүрт цасны хувь 50 %-иас давах өндөр; зуны төгсгөлд тэнцвэрийн шугамд (ELA) ойртоно. " +
      "<b>Агшилт</b> = талбайн шугаман хандлага / 1990 оны талбай · 100 (%/10 жил); <b>ухралт</b> — төгсгөлийн шилжилт, м/жил.<br>Газар, мөсөн голын хэмжээ, хурд — <b>сургалтын утга</b>.",
    safety: "Компьютерийн ажил. Мөсөн голын хээрийн ажилд ан цав, цасан гүүр, нуралт, мөсөн голын нуурын тасралт (GLOF), өндрийн өвчний аюултай — олс, хадаас, дуулга, баг (≥ 3 хүн), " +
      "цаг агаарын мэдээ, хөтөчтэй яв. Төгсгөлийн хананд ойртохгүй — мөс нурна.",
    steps: ["Байгалийн ба 6-5-4 хуурамч өнгө (цас цэнхэр)-өөр цас, мөс, чулуу, нуурыг танина.", "NDSI-ийн босго (0.4 орчим) ба NIR шүүлтүүрийг тааруулж каппаг шалгана.",
      "Огноог 6 → 9-р сар болгож улирлын цасны алдааг ажиглаад зуны төгсгөлийг сонгоно.", "Зуны төгсгөлийн зургаар ≥ 4 онд (1990–2024) талбай, төгсгөл, цасны шугамыг бүртгэнэ.",
      "Агшилтын хурд ба ухралтыг графикаас тооцно.", "«Дүгнэлт» — лавлахтай харьцуулалт."],
    params: [
      { k: "yr", n: "Зургийн он", min: YA, max: YB, step: 1, v: 1990 },
      { k: "doy", n: "Огноо (жилийн өдөр)", min: 150, max: 290, step: 5, v: 210 },
      { k: "thr", n: "NDSI босго (>)", min: 0.1, max: 0.8, step: 0.05, v: 0.4 },
      { k: "nir", n: "NIR > 0.11 шүүлтүүр (ус хасах)", bool: true, v: false },
      { k: "view", n: "Гадаргын зураг", opts: [["tc", "Байгалийн өнгө"], ["s6", "Хуурамч өнгө 6-5-4"], ["ndsi", "NDSI"], ["mask", "Цас, мөсний маск"]], v: "tc" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "Цас, мөсний талбай, км²", type: "scatter", series: [{ n: "Зуны төгсгөл (220–255)", c: "#2563eb" }, { n: "Бусад огноо", c: "#f59e0b" }] },
    cols: ["Он", "Өдөр", "NDSI >", "NIR", "Талбай, км²", "Төгсгөл, м", "Ухралт, м", "Цасны шугам, м", "κ"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "yr" || k === "doy") { calc(); S.scan(); X.step(k === "doy" ? 2 : 3); }
      else if (k === "thr" || k === "nir") { calc(); X.step(1); }
      else if (k === "view") { paint(); X.step(0); }
    },
    onAction(k) {
      if (k === "rec") { X.row([+P.yr, +P.doy, nf(+P.thr, 2), P.nir ? "тийм" : "үгүй", nf(A.area, 2), nf(A.tz, 0), nf(A.td, 0), Number.isFinite(A.sla) ? nf(A.sla, 0) : "—", nf(A.kap, 2)]);
        st.log.push([+P.yr, +P.doy, +P.thr, bit(P.nir), r6(A.area), Number.isFinite(A.tz) ? Math.round(A.tz) : 0, Number.isFinite(A.td) ? Math.round(A.td) : 0, Number.isFinite(A.sla) ? A.sla : 0,
          r6(A.kap), A.ti, A.tj]); if (st.log.length > 40) st.log.shift();
        chart(); place(); X.note(`Бүртгэв: ${P.yr}, ${P.doy}-р өдөр — ${nf(A.area, 2)} км², κ = ${nf(A.kap, 2)}`); X.step(late(+P.doy) ? 4 : 3); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Он, огноо", `${P.yr} · ${P.doy}-р өдөр`], ["Цас, мөсний талбай", nf(A?.area, 2), "км²"], ["Каппа (лавлахтай)", nf(A?.kap, 2)], ["Төгсгөлийн өндөр", nf(A?.tz, 0), "м"],
      ["Төгсгөлийн ухралт (1990-ээс)", nf(A?.td, 0), "м"], ["Цасны шугам", nf(A?.sla, 0), "м"], ["Улирлын цасны илүүдэл", nf(A?.fs, 2), "км²"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = keepLog(s.log, 40, (r) => (r.length >= 11 ? [yr(r[0], YA), Math.round(num(r[1], 150, 290, 200)), num(r[2], 0, 1, 0.4), bit(r[3]), num(r[4], 0, 40, 0), num(r[5], 0, 9000, 0),
        num(r[6], 0, 20000, 0), num(r[7], 0, 9000, 0), num(r[8], -1, 1, 0), Math.round(num(r[9], -1, GW - 1, -1)), Math.round(num(r[10], -1, GH - 1, -1))] : null));
      if (sd !== st.seed) { st.seed = sd; build(); } else calc();
    },
    dispose() { SC.clear(); },
  };
};

/* ======================= water — усны талбайн өөрчлөлт (MNDWI, түвшин–талбай) ======================= */
const WC = ["water", "turbid", "wetland", "clay", "grass", "drygrass", "shrub", "urban", "soil"], WI = Object.fromEntries(WC.map((c, q) => [c, q]));
const MON = [[140, "5-р сар (хаврын татам)"], [200, "7-р сар"], [260, "9-р сар"]], MSH = { 140: "5-р сар", 200: "7-р сар", 260: "9-р сар" }, SEAS = { 140: 0.3, 200: 0.12, 260: -0.12 };
function waterWorld(seed) {
  const cell = 60, g = relief(hash(seed, "wa"), "basin", { rel: 130, base: 1500, cell }), R = rx(hash(seed, "wa", 1)), N = noise(hash(seed, "wa", 2));
  let srt = Float32Array.from(g.a).sort(); const q = (p) => srt[Math.floor(clamp(p, 0, 1) * (NPX - 1))];
  const L0 = q(0.3), tr = -(0.045 + 0.05 * R()), an = {}; let a0 = 0; for (let y = YA - 6; y <= YB; y++) { a0 = 0.55 * a0 + 0.32 * R.g(); if (y >= YA) an[y] = a0; }
  const zmax = L0 + 1.2, pits = [];
  for (let t = 0; t < 400 && pits.length < 7; t++) { const i = R.int(6, GW - 7), j = R.int(6, GH - 7), z = g.a[j * GW + i]; if (z < zmax + 4 || z > q(0.85)) continue;
    if (pits.some((p) => Math.hypot(p.i - i, p.j - j) < 12)) continue; pits.push({ i, j, r: 2.3 + 1.8 * R(), d: 1.8 + 1.6 * R(), rim: z, d0: 0.1 + 0.35 * R(), rate: 0.025 + 0.06 * R() }); }
  for (const p of pits) for (let j = Math.max(0, Math.floor(p.j - p.r - 1)); j <= Math.min(GH - 1, Math.ceil(p.j + p.r + 1)); j++)
    for (let i = Math.max(0, Math.floor(p.i - p.r - 1)); i <= Math.min(GW - 1, Math.ceil(p.i + p.r + 1)); i++) { const d = Math.hypot(i - p.i, j - p.j) / p.r; if (d < 1) g.a[j * GW + i] -= p.d * (1 - d * d); }
  srt = Float32Array.from(g.a).sort(); let kmin = 0; for (let k = 1; k < NPX; k++) if (g.a[k] < g.a[kmin]) kmin = k;
  // гол: хойд захаас нуурт хүрэх урсгалын зам (D8, бөглөсөн DEM) — сонгосон эхлэлд хамгийн ойрыг авна
  const fl = fill(g), dir = d8(fl), i0 = R.int(Math.round(GW * 0.3), Math.round(GW * 0.6)), riv = [];
  let path = []; for (let i = 8; i < GW - 8; i += 3) { const pa = flowPath(dir, fl, i, 1), e = pa[pa.length - 1];
    if (e && g.a[e[1] * GW + e[0]] < zmax && (!path.length || Math.abs(i - i0) < Math.abs(path[0][0] - i0))) path = pa; }
  for (const [i, j] of path) { if (g.a[j * GW + i] < zmax - 0.4) break; riv.push(j * GW + i); }
  const soum = (() => { for (let t = 0; t < 200; t++) { const k = R.int(0, NPX - 1); if (g.a[k] > zmax + 1.5 && g.a[k] < zmax + 6) return k; } return 0; })();
  const lev = (y, d) => L0 + tr * (y - YA) + 0.9 * an[y] + (SEAS[d] ?? 0);
  const qf = (y, d) => 1 + 1.6 * an[y] + (d === 140 ? 0.7 : d === 260 ? -0.3 : 0);
  const Z0 = L0 - 3;
  // main — хамгийн гүн цэгээс L-ээс доош холбогдсон нүднүүд (нуур)
  function main(Lv) { const m = new Uint8Array(NPX); if (g.a[kmin] >= Lv) return m; const S = [kmin]; m[kmin] = 1;
    while (S.length) { const k = S.pop(), i = k % GW, j = (k / GW) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
      const kk = y * GW + x; if (!m[kk] && g.a[kk] < Lv) { m[kk] = 1; S.push(kk); } } }
    return m; }
  const pitW = (p, y, d) => p.rim - p.d0 - p.rate * (y - YA) + 0.5 * an[y] + 0.5 * (SEAS[d] ?? 0);
  const CV = new Map();
  function state(y, d) {
    return memo(CV, y * 1000 + d, () => {
      const Lv = lev(y, d), mm = main(Lv), c = new Uint8Array(NPX), wat = new Uint8Array(NPX), sm = new Uint8Array(NPX), qq = qf(y, d), mouth = riv.length ? riv[riv.length - 1] : kmin;
      const mi = mouth % GW, mj = (mouth / GW) | 0, plume = qq > 0 ? 4 + 5 * qq : 0;
      for (let k = 0; k < NPX; k++) { const z = g.a[k], i = k % GW, j = (k / GW) | 0;
        if (mm[k]) { wat[k] = 1; c[k] = Math.hypot(i - mi, j - mj) < plume || (Lv - z < 0.45 && d >= 200) ? WI.turbid : WI.water; }
        else if (z < Lv + 0.5 && z >= Lv && Math.hypot(i - (kmin % GW), j - ((kmin / GW) | 0)) < 60) c[k] = d === 140 ? WI.soil : WI.wetland;
        else if (z < zmax && z >= Lv) c[k] = WI.clay;
        else c[k] = N.fbm(i * 0.06, j * 0.06, { oct: 3 }) > 0.12 ? WI.drygrass : WI.grass; }
      for (const p of pits) { const w = pitW(p, y, d); for (let j = Math.max(0, Math.floor(p.j - p.r)); j <= Math.min(GH - 1, Math.ceil(p.j + p.r)); j++)
        for (let i = Math.max(0, Math.floor(p.i - p.r)); i <= Math.min(GW - 1, Math.ceil(p.i + p.r)); i++) { const k = j * GW + i; if (g.a[k] < w) { c[k] = WI.water; wat[k] = 1; sm[k] = 1; }
          else if (g.a[k] < p.rim - 0.2 && Math.hypot(i - p.i, j - p.j) < p.r) c[k] = WI.clay; } }
      riv.forEach((k, n) => { if (mm[k]) return; if (qq > 0.35 || n % 3 === 0 && qq > 0) { c[k] = WI.water; wat[k] = 1; if (qq > 1.3 && k % GW < GW - 1) { c[k + 1] = WI.water; wat[k + 1] = 1; } }
        else c[k] = WI.wetland; const kb = k % GW > 0 ? k - 1 : k; if (!wat[kb] && c[kb] !== WI.clay) c[kb] = WI.shrub; });
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const i = soum % GW + a, j = ((soum / GW) | 0) + b; if (i >= 0 && j >= 0 && i < GW && j < GH && (a + b) % 2 === 0) c[j * GW + i] = WI.urban; }
      return { c, wat, mm, sm, Lv, H: Math.round((Lv - Z0) * 100 + 2 * R0(y, d)) };
    }, 12);
  }
  const R0 = (y, d) => rx(hash(seed, "H", y, d)).g();
  return { g, cell, state, riv, pits, kmin, soum, lev, zmax, tr, Z0, main };
}
M.water = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), log: [] }, SC = new Map(), PXA = 0.0036;
  let W = null, S = null, s0 = null, sc = null, MI = null, MK = null, A = null, pole = null, hut = null, man = null, ref = null;
  const sceneAt = (y, d) => memo(SC, `${st.seed}|${y}|${d}`, () => scene(hash(st.seed, "ws", y, d), { w: GW, h: GH, cover: W.state(y, d).c, cls: WC, doy: d, noise: 0.01, haze: 0.04 }), 6);
  function build() {
    W = waterWorld(st.seed); SC.clear(); ref = W.state(YA, 200);
    if (!S) { S = stage(X, K, G, { g: W.g, hx: 9, board: "Усны талбайн өөрчлөлт", tag: "Хотгорын нуур, гол, жижиг нуурууд (7.2 × 4.8 км) — хиймэл дагуулын зураг наасан гадарга" });
      pole = new T3.Group(); const pl = X.cyl(0.012, 0.012, 0.55, "#f8fafc"); pole.add(pl); for (let q = 0; q < 5; q++) { const m = X.box(0.03, 0.04, 0.03, "#dc2626"); m.position.y = 0.06 + q * 0.1; pole.add(m); }
      X.add(pole); X.tag(pl, "Усны түвшний харуул (гидрологийн пост) — H-ийг см-ээр уншина");
      hut = new T3.Group(); const hb = X.box(0.2, 0.13, 0.15, "#e2e8f0"), hr = X.box(0.23, 0.03, 0.18, "#1d4ed8"); hr.position.y = 0.13; hut.add(hb, hr); X.add(hut); X.tag(hb, "Гидрологийн харуулын байр");
      man = K.person({ c: "#0891b2" }); K.put(man, 0, 0, 0, 0, 0.1); X.tag(man.g.children[0], "Ажиглагч — түвшинг өдөр бүр 08, 20 цагт уншина"); }
    else S.set(W.g);
    let kp = -1, best = Infinity; const Lm = W.lev(YB, 260) - 0.6;
    for (let k = 0; k < NPX; k++) { const d = Math.abs(W.g.a[k] - Lm) + 0.02 * Math.hypot(k % GW - (W.soum % GW), ((k / GW) | 0) - ((W.soum / GW) | 0)); if (d < best) { best = d; kp = k; } }
    putAt(S.T, pole, kp % GW, (kp / GW) | 0, -0.08); putAt(S.T, hut, W.soum % GW, (W.soum / GW) | 0); putAt(S.T, man.g, clamp(W.soum % GW + 2, 0, GW - 1), (W.soum / GW) | 0);
    calc(); S.scan();
  }
  function calc() {
    const y = +P.yr, d = +P.mon; s0 = W.state(y, d); sc = sceneAt(y, d); MI = idx.mndwi(sc); MK = new Uint8Array(NPX); const t = +P.thr, b4 = sc.b.b4; let nt = 0;
    for (let k = 0; k < NPX; k++) if (MI[k] > t) { MK[k] = 1; if (b4[k] > 0.07) nt++; }
    const cp = comps(MK); let ns = 0, rv = 0;
    cp.sz.forEach((n, q) => { if (q === cp.big) return; if (cp.edge[q]) { rv += n; return; } if (n >= 2) ns++; });
    let am = cp.big >= 0 ? cp.sz[cp.big] : 0; for (const k of W.riv) if (cp.lab[k] === cp.big && cp.big >= 0) { am--; rv++; }
    const nw = cnt(MK);
    A = { H: s0.H, am: am * PXA, ns, rv: rv * PXA, turb: nw ? nt / nw : NaN, kap: kap(s0.wat, MK).kappa, tm: cnt(s0.mm) * PXA };
    paint(); board(); chart();
  }
  function paint() {
    const v = P.view, tc = comp(sc, "tc"), nc = icol("div", -1, 1);
    S.paint(v === "mndwi" ? (k) => nc(-MI[k]) : v === "cls" ? (k) => (MK[k] ? (sc.b.b4[k] > 0.07 ? [180, 140, 60] : [29, 78, 216]) : mix3(tc(k), [235, 235, 235], 0.55))
      : v === "chg" ? (k) => (MK[k] && ref.wat[k] ? [37, 99, 235] : ref.wat[k] ? [220, 38, 38] : MK[k] ? [34, 211, 238] : mix3(tc(k), [235, 235, 235], 0.6)) : tc);
    S.T.sea(v === "tc" ? s0.Lv : null);
  }
  function board() {
    S.draw((c, Wc) => {
      bHead(c, Wc, `Усны талбай — ${P.yr} он, ${MSH[P.mon] || ""}`, `MNDWI > ${nf(+P.thr, 2)}`);
      px((k) => (MK[k] && ref.wat[k] ? [37, 99, 235] : ref.wat[k] ? [220, 38, 38] : MK[k] ? [34, 211, 238] : [226, 232, 240])); bMap(c, 16, 62, 552, 368, "1990 оны 7-р сартай харьцуулалт");
      bKeys(c, 16, 456, 552, [["Ус хэвээр", "#2563eb"], ["Ширгэсэн (1990-д ус)", "#dc2626"], ["Шинэ ус", "#22d3ee"], ["Хуурай газар", "#e2e8f0"]], 2, 17);
      bLine(c, "MNDWI = (G − SWIR1)/(G + SWIR1) · булингартай ус: улаан (B4) > 0.07", 528, { w: 700, c: "#0f172a" });
      bLine(c, `Нуурын хуучин ёроол хужирлаг шавар болж цайрна · 1 пиксел = 60 м (0.36 га)`, 558);
      bLine(c, "Гол, нуурын холбоос нуурын талбайд орохгүйгээр тооцогдоно (голын суваг)", 588);
      bStat(c, 590, 74, 418, [["Түвшин H (харуул)", nf(A.H, 0) + " см"], ["Нуурын талбай", nf(A.am, 2) + " км²"], ["Жижиг нуурын тоо", nf(A.ns, 0)], ["Голын усны талбай", nf(A.rv, 3) + " км²"],
        ["Булингартай ус", pc(A.turb) + " %"], ["Каппа (лавлахтай)", nf(A.kap, 2)]], 17);
      const pts = (m) => st.log.filter((r) => r[1] === m).sort((a, b) => a[0] - b[0]).map((r) => [r[0], r[3]]);
      plot(c, 586, 262, 426, 370, [{ pts: pts(140), c: "#0891b2", w: 3, dots: 6, n: "5-р сар" },
        { pts: pts(200), c: "#1d4ed8", w: 3, dots: 6, n: "7-р сар" }, { pts: pts(260), c: "#a16207", w: 3, dots: 6, n: "9-р сар" }],
        { xr: [YA, YB], s: 15, xl: "Он — нуурын талбай, км²", lines: [{ x: +P.yr, c: "#94a3b8" }] });
    });
  }
  function chart() {
    const pts = st.log.map((r) => [r[2], r[3]]), f = lfit(pts), ln = []; X.plotSet(0, pts);
    if (Number.isFinite(f.b) && pts.length >= 2) { const xs = pts.map((p) => p[0]), a = Math.min(...xs), b = Math.max(...xs);
      for (let q = 0; q <= 10; q++) { const x = a + (b - a) * q / 10; ln.push([r6(x), r6(f.a + f.b * x)]); } }
    X.plotSet(1, ln);
  }
  function score() {
    const Lg = st.log, byM = {}; for (const r of Lg) (byM[r[1]] ||= []).push(r);
    const grp = Object.values(byM).sort((a, b) => new Set(b.map((r) => r[0])).size - new Set(a.map((r) => r[0])).size)[0] || [], ys = [...new Set(grp.map((r) => r[0]))], m0 = grp[0]?.[1] ?? 200;
    const c1 = ys.length >= 5 && span(ys) >= 20, fh = lfit(Lg.map((r) => [r[2], r[3]])), c2 = Lg.length >= 4 && fh.r2 >= 0.85;
    const fa = lfit(grp.map((r) => [r[0], r[3]])), ta = lfit(ys.map((y) => [y, cnt(W.state(y, m0).mm) * PXA])), c3 = c1 && Math.abs(fa.b - ta.b) <= 0.25 * Math.abs(ta.b);
    const so = Lg.slice().sort((a, b) => a[0] - b[0]), e = so[so.length - 1], c4 = so.length >= 2 && e[0] - so[0][0] >= 20 && e[4] < so[0][4];
    const c5 = Lg.some((r) => r[6] >= 0.85) && Object.keys(byM).length >= 2, sc = c1 * 20 + c2 * 20 + c3 * 20 + c4 * 20 + c5 * 20;
    const Hs = Lg.map((r) => r[2]), dH = Hs.length ? (Math.max(...Hs) - Math.min(...Hs)) / 100 : NaN, Am = Lg.length ? Lg.reduce((s, r) => s + r[3], 0) / Lg.length : NaN;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Ижил сарын зургаар ≥ 5 он, ≥ 20 жилийн хүрээ (20): ${MSH[m0] || "—"}, ${ys.length} он<br>` +
      `${ok(c2)} Түвшин–талбайн шулуун r² ≥ 0.85 (20): r² = ${nf(fh.r2, 2)}, dA/dH = ${nf(fh.b * 100, 2)} км²/м<br>` +
      `${ok(c3)} Нуурын талбайн хандлага ${sgn(fa.b, 3)} км²/жил, лавлах ${sgn(ta.b, 3)} км²/жил (±25 %, 20)<br>` +
      `${ok(c4)} Хатсан жижиг нуурыг тоолсон (≥ 20 жилийн зайтай бүртгэлд тоо буурсан) (20)${so.length >= 2 ? `: ${so[0][4]} → ${e[4]}` : ""}<br>` +
      `${ok(c5)} Каппа ≥ 0.85 ба ≥ 2 улирлын зургийг харьцуулсан (20)<br>` +
      `Эзлэхүүний өөрчлөлт ΔV ≈ Ā·ΔH = ${nf(Am, 2)} км² × ${nf(dH, 2)} м ≈ ${nf(Am * dH, 2)} сая м³. ` +
      "Лавлах: MNDWI-ийн босго 0 (Шю 2006); цэвэр ус MNDWI ≈ 0.9, булингартай ≈ 0.9, намаг ≈ −0.15. Монголын олон жижиг нуур 1990–2010 онд ширгэсэн (ойролцоо); энэ загварын утга — сургалтын.");
    X.step(5);
  }
  return {
    title: "Усны талбайн өөрчлөлт: нуурын агшилт, түвшин–талбай, жижиг нуур",
    goal: "<b>MNDWI</b>-ээр нуур, гол, жижиг нууруудын усыг 1990–2024 онд зураглаж <b>нуурын талбайн хандлага</b>, <b>хатаж буй жижиг нуурын тоо</b>, <b>булингар</b>-ыг тодорхойлох; " +
      "харуулын <b>усны түвшин H</b>-тэй харьцуулж <b>талбай–түвшний хамаарал</b>, эзлэхүүний өөрчлөлтийг тооцох; улирлын (5, 7, 9-р сар) ялгааг үнэлэх.",
    kit: ["Олон сувгийн зураг 120 × 80 пиксел (60 м, 7.2 × 4.8 км), 1990–2024", "Ногоон (B3), улаан (B4), SWIR1 (B6) суваг", "MNDWI, усны ангилал", "Усны түвшний харуул (H, см)",
      "Холбоост бүрэлдэхүүнээр нуур тоолох", "Хотгорын 3D загвар, усны гадарга", "Хиймэл дагуул"],
    theory: "<b>MNDWI</b> (Шю 2006) = (G − SWIR1)/(G + SWIR1): SWIR1-д ус бараг бүрэн шингээдэг тул ус > 0, хуурай газар < 0; NDWI-ээс булингартай, гүехэн усыг сайн ялгана.<br>" +
      "<b>Булингар:</b> түдгэлзсэн хэсгүүд улаан сувгийн ойлтыг өсгөнө (B4 > 0.07) — гол цутгалын орчим, салхинд хутгагдсан гүехэн хэсэг.<br>" +
      "<b>Нуурын талбай</b> — хамгийн том холбоост бүрэлдэхүүн; жижиг нуур — захад хүрээгүй тусдаа бүрэлдэхүүн (≥ 2 пиксел); гол — зурагны захаас орж ирсэн суваг.<br>" +
      "<b>Талбай–түвшин:</b> A = a + b·H — хотгорын хэлбэрээс (гипсометр); <b>ΔV ≈ Ā·ΔH</b> (км²·м = сая м³). Хаврын цас хайлалтаар 5-р сард түвшин өндөр, намар бага — " +
      "жил хооронд харьцуулахдаа <b>ижил сарын</b> зургийг ашиглана.<br>Түвшин, хандлага, нуурууд — <b>сургалтын утга</b>.",
    safety: "Компьютерийн ажил. Нуурын хээрийн хэмжилтэд эргийн шавар, хужир (суумтгай), гүн мэдэгдэхгүй ус, хүйтэн уснаас болгоомжил — аврах хантааз, хоёроос доошгүй хүн. " +
      "Хаврын мөс сул — мөсөн дээр бүү гар. Үүл, уулын сүүдэр ус шиг бараан харагдана — өөр огнооны зургаар шалга.",
    steps: ["Байгалийн өнгө ба MNDWI-гаар нуур, гол, жижиг нуур, хужирлаг ёроолыг танина.", "MNDWI-ийн босгыг тааруулж каппаг шалгана.",
      "Ижил сард ≥ 5 онд (1990–2024) «Хэмжилт бүртгэх» — талбай, жижиг нуурын тоо, H.", "Түвшин–талбайн графикаас dA/dH ба эзлэхүүний өөрчлөлтийг тооцно.",
      "5, 7, 9-р сарын зургийг харьцуулж улирлын ба булингарын ялгааг үнэлнэ.", "«Дүгнэлт»."],
    params: [
      { k: "yr", n: "Зургийн он", min: YA, max: YB, step: 1, v: 1990 },
      { k: "mon", n: "Сар", opts: MON, v: 200 },
      { k: "thr", n: "MNDWI босго (>)", min: -0.4, max: 0.6, step: 0.02, v: 0 },
      { k: "view", n: "Гадаргын зураг", opts: [["tc", "Байгалийн өнгө + усны гадарга"], ["mndwi", "MNDWI"], ["cls", "Усны ангилал (цэвэр / булингар)"], ["chg", "1990 онтой харьцуулалт"]], v: "tc" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Түвшин H, см", y: "Нуурын талбай, км²", type: "scatter", series: [{ n: "Бүртгэл", c: "#1d4ed8" }, { n: "Шугаман хамаарал", c: "#dc2626" }] },
    cols: ["Он", "Сар", "H, см", "Нуур, км²", "Жижиг нуур", "Булингар, %", "Гол, км²", "κ"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "yr" || k === "mon") { calc(); S.scan(); X.step(k === "mon" ? 4 : 2); }
      else if (k === "thr") { calc(); X.step(1); }
      else if (k === "view") { paint(); X.step(0); }
    },
    onAction(k) {
      if (k === "rec") { const d = +P.mon; X.row([+P.yr, MSH[d] || "—", nf(A.H, 0), nf(A.am, 2), nf(A.ns, 0), pc(A.turb), nf(A.rv, 3), nf(A.kap, 2)]);
        st.log.push([+P.yr, d, A.H, r6(A.am), A.ns, r6(A.turb), r6(A.kap), r6(A.rv)]); if (st.log.length > 40) st.log.shift();
        chart(); board(); X.note(`Бүртгэв: ${P.yr}, ${MSH[d] || ""} — H = ${A.H} см, нуур ${nf(A.am, 2)} км²`); X.step(2); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Он, сар", `${P.yr} · ${MSH[P.mon] || "—"}`], ["Түвшин H", nf(A?.H, 0), "см"], ["Нуурын талбай", nf(A?.am, 2), "км²"], ["Жижиг нуурын тоо", nf(A?.ns, 0)],
      ["Булингартай ус", pc(A?.turb), "%"], ["Голын усны талбай", nf(A?.rv, 3), "км²"], ["Каппа", nf(A?.kap, 2)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = keepLog(s.log, 40, (r) => (r.length >= 8 ? [yr(r[0], YA), oneOf(r[1], [140, 200, 260], 200), Math.round(num(r[2], -9999, 9999, 0)), num(r[3], 0, 40, 0), Math.round(num(r[4], 0, 99, 0)),
        num(r[5], 0, 1, 0), num(r[6], -1, 1, 0), num(r[7], 0, 40, 0)] : null));
      if (sd !== st.seed) { st.seed = sd; build(); } else calc();
    },
    dispose() { SC.clear(); },
  };
};

/* ======================= urban — хотын тэлэлт (BU, чиглэл, хэлбэр, гэр хороолол, дулааны арал) ======================= */
const UC = ["urban", "asphalt", "soil", "drygrass", "grass", "broadleaf", "conifer", "water"], UI = Object.fromEntries(UC.map((c, q) => [c, q]));
function urbanWorld(seed) {
  const cell = 30, g = relief(hash(seed, "ur"), "valley", { rel: 210, base: 1320, cell, tr: true }), R = rx(hash(seed, "ur", 1)), N = noise(hash(seed, "ur", 2)), sl = slope(g), asp = aspect(g);
  const fl = fill(g), ac = acc(fl, d8(fl)), riv = new Uint8Array(NPX), rr = new Float32Array(NPX); for (let k = 0; k < NPX; k++) { riv[k] = ac.a[k] > 500 ? 1 : 0; rr[k] = R(); }
  const i0 = Math.round(GW * (0.4 + 0.15 * R())); let j0 = 0, zm = Infinity; for (let j = 0; j < GH; j++) { const z = g.a[j * GW + i0]; if (z < zm) { zm = z; j0 = j; } }
  const c0 = [i0, clamp(j0 - 4, 2, GH - 3)], cost = grid(GW, GH, 1, cell); for (let k = 0; k < NPX; k++) cost.a[k] = riv[k] ? 25 : 1 + (sl.a[k] / 6) ** 2;
  const d = costDist(cost, [c0]), pref = R.int(0, 7), pa = pref * Math.PI / 4, sc = new Float32Array(NPX), ord = [];
  for (let k = 0; k < NPX; k++) { const i = k % GW, j = (k / GW) | 0, an = Math.atan2(i - c0[0], -(j - c0[1])), v = d.a[k]; if (!Number.isFinite(v) || riv[k] || sl.a[k] > 24) continue;
    sc[k] = v * (1 - 0.32 * Math.cos(an - pa)) * (1 + 0.22 * N.fbm(i * 0.08, j * 0.08, { oct: 3 })); ord.push(k); }
  ord.sort((a, b) => sc[a] - sc[b]);
  const dev = new Float32Array(NPX).fill(9999), typ = new Uint8Array(NPX), n = ord.length;
  ord.forEach((k, r) => { const q = r / NPX; if (q < 0.1) dev[k] = 1955 + 34 * q / 0.1; else if (q <= 0.42) dev[k] = YA + 34 * Math.pow((q - 0.1) / 0.32, 1 / 1.2); });
  for (let k = 0; k < NPX; k++) { const i = k % GW, j = (k / GW) | 0; typ[k] = dev[k] < YA || (sl.a[k] < 3.5 && N.fbm(i * 0.05 + 9, j * 0.05, { oct: 3 }) > 0.05) ? 0 : 1; }
  const rip = new Uint8Array(NPX); for (let k = 0; k < NPX; k++) if (!riv[k] && near(riv, k % GW, (k / GW) | 0)) rip[k] = 1;
  void n;
  function cover(y) {
    const c = new Uint8Array(NPX);
    for (let k = 0; k < NPX; k++) { const i = k % GW, j = (k / GW) | 0, r = rr[k];
      if (dev[k] <= y) c[k] = typ[k] === 0 ? (i % 7 === 0 || j % 7 === 0 ? UI.asphalt : r < 0.84 ? UI.urban : UI.grass) : r < 0.42 ? UI.urban : r < 0.78 ? UI.soil : UI.drygrass;
      else if (riv[k]) c[k] = UI.water; else if (rip[k]) c[k] = UI.broadleaf;
      else { const a = asp.a[k], nth = a < 0 ? 0 : Math.cos(a * Math.PI / 180); c[k] = nth > 0.35 && sl.a[k] > 9 ? UI.conifer : nth < -0.2 && N.fbm(i * 0.04, j * 0.04, { oct: 3 }) > -0.1 ? UI.drygrass : UI.grass; } }
    return c;
  }
  const built = (y) => Uint8Array.from(dev, (v) => (v <= y ? 1 : 0)), gerM = (y) => Uint8Array.from(dev, (v, k) => (v <= y && typ[k] === 1 ? 1 : 0));
  return { g, cell, c0, pref, dev, typ, riv, rr, cover, built, gerM, sl, asp };
}
M.urban = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), log: [] }, SC = new Map(), NC = G.low ? 600 : 1100, PXA = 0.0009;
  let W = null, S = null, s2 = null, BU1 = null, BU2 = null, M1 = null, M2 = null, GM = null, A = null, city = null, trB = null, trC = null;
  const hid = { x: 0, z: 0, w: 1e-4, d: 1e-4, h: 1e-4 };
  const sceneAt = (y) => memo(SC, st.seed + "|" + y, () => scene(hash(st.seed, "us", y), { w: GW, h: GH, cover: W.cover(y), cls: UC, doy: 215, noise: 0.012, lat: 47.9, haze: 0.05 }), 6);
  // BU = NDBI − NDVI; ус (NDVI < 0) ч BU ≈ 0 өгдөг тул −9 болгож хасна
  const bu = (s) => { const a = idx.ndbi(s), b = idx.ndvi(s), o = new Float32Array(NPX); for (let k = 0; k < NPX; k++) o[k] = b[k] < 0 ? -9 : a[k] - b[k]; return o; };
  const mask = (B0) => { let m = Uint8Array.from(B0, (v) => (v > +P.thr ? 1 : 0)); if (P.maj) m = maj3(m); return m; };
  function build() {
    W = urbanWorld(st.seed); SC.clear();
    if (!S) { S = stage(X, K, G, { g: W.g, hx: 2.6, board: "Хотын тэлэлтийн шинжилгээ", tag: "Голын хөндий дэх хот (3.6 × 2.4 км) — хиймэл дагуулын зураг наасан; барилга Он₂-оор" });
      city = G.city(Array.from({ length: NC }, () => ({ ...hid }))); trB = G.trees(G.low ? 120 : 220, { kind: "broad", scale: 0.17 }); trC = G.trees(G.low ? 120 : 220, { kind: "conifer", scale: 0.17 }); }
    else S.set(W.g);
    const c90 = W.cover(YA);
    plant(trB, G.low ? 120 : 220, S.T, grid3(hash(st.seed, 5), 2, (k, R) => (c90[k] === UI.broadleaf ? [0.7 + 0.5 * R(), 0] : null)));
    plant(trC, G.low ? 120 : 220, S.T, grid3(hash(st.seed, 6), 3, (k, R) => (c90[k] === UI.conifer ? [0.7 + 0.5 * R(), 0] : null)));
    calc(); S.scan();
  }
  function calc() {
    const y1 = +P.y1, y2 = +P.y2, s1 = sceneAt(y1); s2 = sceneAt(y2); BU1 = bu(s1); BU2 = bu(s2); M1 = mask(BU1); M2 = mask(BU2);
    const tB = W.built(y2), tG = W.gerM(y2), a1 = cnt(M1), a2 = cnt(M2), sec = new Array(8).fill(0), secB = new Array(8).fill(0), tsec = new Array(8).fill(0), t1 = W.built(y1), [ci, cj] = W.c0;
    const nv = idx.ndvi(s2), b7 = s2.b.b7, b8 = s2.b.b8; let per = 0, bt = 0, nb = 0, ot = 0, no = 0, ng = 0, lb = 0, lo = 0; GM = new Uint8Array(NPX);
    // LST ≈ BT / ε^¼, ε — NDVI-ийн босгын арга (ойролцоо): хөрс, барилга 0.95 → ургамал 0.985
    const lst = (k) => b8[k] / Math.pow(nv[k] < 0.2 ? 0.95 : nv[k] > 0.5 ? 0.985 : 0.95 + 0.035 * (nv[k] - 0.2) / 0.3, 0.25) - 273.15;
    for (let k = 0; k < NPX; k++) { const i = k % GW, j = (k / GW) | 0, s = secOf(i - ci, j - cj);
      if (M2[k] && !M1[k]) sec[s]++; if (tB[k] && !t1[k]) tsec[s]++;
      if (M2[k]) { secB[s]++; bt += b8[k]; lb += lst(k); nb++; if (i > 0 && !M2[k - 1]) per++; if (i < GW - 1 && !M2[k + 1]) per++; if (j > 0 && !M2[k - GW]) per++; if (j < GH - 1 && !M2[k + GW]) per++;
        let m = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = i + a, yy = j + b; if (x >= 0 && yy >= 0 && x < GW && yy < GH && b7[yy * GW + x] > 0.275) m++; }
        if (m >= 3) { GM[k] = 1; ng++; } }
      else if (s2.cover[k] !== UI.water) { ot += b8[k]; lo += lst(k); no++; } }
    const tot = sec.reduce((s, v) => s + v, 0), dom = sec.indexOf(Math.max(...sec)), tdom = tsec.indexOf(Math.max(...tsec)), sb = secB.reduce((s, v) => s + v, 0);
    const H = sb ? -secB.reduce((s, v) => (v ? s + v / sb * Math.log(v / sb) : s), 0) / Math.log(8) : NaN, Am = a2 * W.cell ** 2, Pm = per * W.cell;
    A = { a1: a1 * PXA, a2: a2 * PXA, dt: y2 - y1, rate: y2 !== y1 && a1 > 0 && a2 > 0 ? Math.log(a2 / a1) / (y2 - y1) * 100 : NaN, kmy: y2 !== y1 ? (a2 - a1) * PXA / (y2 - y1) : NaN,
      sec: sec.map((v) => (tot ? v / tot : 0)), dom: tot ? dom : -1, tdom, comp: Pm > 0 ? 4 * Math.PI * Am / (Pm * Pm) : NaN, H, ger: nb ? ng / nb : NaN, gerT: cnt(tB) ? cnt(tG) / cnt(tB) : NaN,
      uhiB: nb && no ? bt / nb - ot / no : NaN, uhi: nb && no ? lb / nb - lo / no : NaN, kap: kap(tB, M2).kappa };
    paint(); board(); lots(); chart();
  }
  function paint() {
    const v = P.view, tc = comp(s2, "tc"), nc = icol("div", -0.6, 0.6), tcm = icol("heat", 0, 1), b8 = s2.b.b8, st8 = gstats(b8);
    S.paint(v === "sw" ? comp(s2, "s6") : v === "bu" ? (k) => nc(-BU2[k] * 1.6) : v === "chg"
      ? (k) => (M2[k] && M1[k] ? [100, 116, 139] : M2[k] ? [220, 38, 38] : M1[k] ? [250, 204, 21] : mix3(tc(k), [240, 240, 240], 0.55))
      : v === "bt" ? (k) => tcm((b8[k] - st8.min) / ((st8.max - st8.min) || 1)) : tc);
  }
  function board() {
    S.draw((c, Wc) => {
      bHead(c, Wc, `Хотын тэлэлт: ${P.y1} → ${P.y2}`, `BU = NDBI − NDVI > ${nf(+P.thr, 2)}`);
      px((k) => (M2[k] && M1[k] ? (GM[k] ? [148, 163, 184] : [71, 85, 105]) : M2[k] ? (GM[k] ? [251, 146, 60] : [220, 38, 38]) : M1[k] ? [250, 204, 21] : [226, 232, 240]));
      bMap(c, 16, 62, 552, 368, "Барилгажсан талбайн өөрчлөлт");
      const [ci, cj] = W.c0, sx = 16 + (ci + 0.5) * 552 / GW, sy = 62 + (cj + 0.5) * 368 / GH; c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.arc(sx, sy, 7, 0, 6.283); c.stroke();
      bKeys(c, 16, 456, 552, [["Хуучин: орон сууц", "#475569"], ["Хуучин: гэр хороолол", "#94a3b8"], ["Шинэ: орон сууц", "#dc2626"], ["Шинэ: гэр хороолол", "#fb923c"], ["Алдагдсан (алдаа)", "#facc15"],
        ["Барилгагүй", "#e2e8f0"]], 3, 16);
      bLine(c, "NDBI = (SWIR1 − NIR)/(SWIR1 + NIR) · гэр хороолол: 3 × 3 цонхонд SWIR2 > 0.275 пиксел ≥ 3", 524, { w: 700, c: "#0f172a", s: 16 });
      bLine(c, `Хурд r = ln(A₂/A₁)/Δt · нягтрал C = 4πA/P² · энтропи Hₙ = −Σpᵢ ln pᵢ / ln 8 · ○ — хотын төв`, 552, { s: 16 });
      bLine(c, "1 пиксел = 30 м (0.09 га) · гэрэлтэлтийн температур — дулааны ИУ суваг (B8)", 580, { s: 16 });
      const cx = 700, cy = 168, R0 = 96, mx = Math.max(0.01, ...A.sec);
      c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; for (const f of [0.5, 1]) { c.beginPath(); c.arc(cx, cy, R0 * f, 0, 6.283); c.stroke(); }
      A.sec.forEach((v, q) => { const a0 = (q * 45 - 22.5 - 90) * Math.PI / 180, a1 = a0 + Math.PI / 4, r = R0 * v / mx; c.fillStyle = q === A.dom ? "#dc2626" : "#fb923c"; c.beginPath(); c.moveTo(cx, cy);
        c.arc(cx, cy, Math.max(1, r), a0, a1); c.closePath(); c.fill(); });
      ["Х", "З", "Ө", "Б"].forEach((t, q) => tx(c, t, cx + Math.sin(q * Math.PI / 2) * (R0 + 14), cy - Math.cos(q * Math.PI / 2) * (R0 + 14), { s: 16, w: 800, a: "center", c: "#334155" }));
      tx(c, "Шинэ барилгын чиглэл", cx, 62, { s: 16, w: 800, a: "center", c: "#0f172a" });
      bStat(c, 830, 92, 180, [["A₁", nf(A.a1, 2) + " км²"], ["A₂", nf(A.a2, 2) + " км²"], ["Чиглэл", A.dom >= 0 ? DIRN[A.dom] : "—"], ["κ", nf(A.kap, 2)]], 15);
      bStat(c, 590, 300, 418, [["Тэлэлтийн хурд", nf(A.rate, 2) + " %/жил"], ["Өсөлт", sgn(A.kmy, 3) + " км²/жил"], ["Нягтрал C (1 = дугуй)", nf(A.comp, 3)],
        ["Шенноны энтропи Hₙ", nf(A.H, 2)], ["Гэр хорооллын хувь", pc(A.ger) + " %"], ["ΔT гэрэлтэлтийн (BT)", sgn(A.uhiB, 1) + " °C"], ["ΔLST (ε засвартай)", sgn(A.uhi, 1) + " °C", "#b91c1c"]], 17);
    });
  }
  function lots() {
    const y2 = +P.y2, [ci, cj] = W.c0, R = rx(hash(st.seed, 9)); let n = 0;
    for (let j = 1; j < GH - 1 && n < NC; j += 2) for (let i = 1; i < GW - 1 && n < NC; i += 2) { const k = j * GW + i, r = W.rr[k]; if (W.dev[k] > y2) continue; const p = S.T.c2w(i + R() - 0.5, j + R() - 0.5);
      if (W.typ[k] === 0) { const h = 0.08 + 0.42 * Math.exp(-Math.hypot(i - ci, j - cj) / 16) * (0.5 + r); 
        city.set(n++, { x: p.x, z: p.z, w: 0.085, d: 0.06 + 0.04 * r, h: p.y + h, c: r < 0.5 ? "#cbd5e1" : r < 0.8 ? "#e7e5e4" : "#fde68a" }); }
      else city.set(n++, { x: p.x, z: p.z, w: 0.05, d: 0.05, h: p.y + 0.035, c: r < 0.7 ? "#f8fafc" : "#7dd3fc" }); }
    for (let q = n; q < NC; q++) city.set(q, hid);
  }
  function chart() { X.plotSet(0, st.log.map((r) => [r[1], r[3]])); X.plotSet(1, st.log.map((r) => [r[1], r[3] * r[8]])); }
  function score() {
    const Lg = st.log, ys = Lg.flatMap((r) => [r[0], r[1]]), c1 = Lg.some((r) => r[11] >= 0.7);
    const pts = [...new Map(Lg.flatMap((r) => [[r[0], r[2]], [r[1], r[3]]])).entries()], fr = lfit(pts.filter((p) => p[1] > 0).map(([y, a]) => [y, Math.log(a)]));
    const tr = lfit([YA, 2000, 2010, YB].map((y) => [y, Math.log(Math.max(1, cnt(W.built(y))) * PXA)])), c2 = Lg.length >= 3 && span(ys) >= 25 && Math.abs(fr.b - tr.b) <= 0.25 * Math.abs(tr.b);
    const dp = Lg.filter((r) => r[1] - r[0] >= 15), c3 = dp.some((r) => r[6] === dirOf(r));
    const gy = new Set(Lg.map((r) => r[1])), c4 = gy.size >= 2 && Lg.some((r) => Number.isFinite(r[8]) && r[8] > 0);
    const c5 = Lg.some((r) => r[10] > 0), sc = c1 * 20 + c2 * 20 + c3 * 20 + c4 * 20 + c5 * 20, gl = Lg[Lg.length - 1];
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Барилгажсан талбайг лавлахтай κ ≥ 0.70 нарийвчлалтай ялгасан (20): хамгийн сайн ${nf(Math.max(-1, ...Lg.map((r) => r[11])), 2)}<br>` +
      `${ok(c2)} ≥ 3 бүртгэл, ≥ 25 жилийн хүрээ; тэлэлтийн хурд ${nf(fr.b * 100, 2)} %/жил, лавлах ${nf(tr.b * 100, 2)} %/жил (±25 %, 20)<br>` +
      `${ok(c3)} ≥ 15 жилийн хосоор зонхилох тэлэлтийн чиглэлийг зөв тодорхойлсон (20)${dp.length ? `: ${DIRN[dp[0][6]] || "—"}, лавлах ${DIRN[dirOf(dp[0])]}` : ""}<br>` +
      `${ok(c4)} Гэр хорооллын хувийг ≥ 2 онд хэмжсэн (20)${gl ? `: ${pc(gl[8])} %, лавлах ${pc(cnt(W.gerM(gl[1])) / Math.max(1, cnt(W.built(gl[1]))))} %` : ""}<br>` +
      `${ok(c5)} Гадаргын дулааны арлыг (ΔLST > 0) ε засвартай температураар хэмжсэн (20)<br>` +
      "Лавлах: BU = NDBI − NDVI > 0 (Хэ нар 2010); Монголын хотуудын барилгажсан талбай 1990–2020 онд хэд дахин тэлсэн, тэлэлтийн ихэнх нь налуу, хажуугийн аман дахь гэр хороолол (ойролцоо). " +
      "Гэр хорооллын хашаа, нүцгэн хөрс нь хээрийн хөрстэй ижил спектртэй — бүтэц (текстур)-ээр ялгана. Утга — сургалтын.");
    X.step(5);
  }
  const dirOf = (r) => { const a = W.built(r[0]), b = W.built(r[1]), s = new Array(8).fill(0), [ci, cj] = W.c0; for (let k = 0; k < NPX; k++) if (b[k] && !a[k]) s[secOf(k % GW - ci, ((k / GW) | 0) - cj)]++;
    return s.indexOf(Math.max(...s)); };
  return {
    title: "Хотын тэлэлтийн шинжилгээ: талбай, хурд, чиглэл, хэлбэр, гэр хороолол",
    goal: "1990–2024 оны зургуудаас <b>барилгажсан талбай</b>-г (NDBI − NDVI) ялгаж <b>тэлэлтийн хурд</b> (%/жил), <b>чиглэл</b> (8 салбар), <b>хотын хэлбэрийн үзүүлэлт</b> (нягтрал, энтропи)-ийг тооцох; " +
      "бүтцийн шинжээр <b>гэр хорооллын тэлэлт</b>-ийг, гэрэлтэлтийн температураар <b>гадаргын дулааны арал</b>-ыг үнэлэх.",
    kit: ["Олон сувгийн зураг 120 × 80 пиксел (30 м, 3.6 × 2.4 км), 1990–2024, 8-р сар", "NIR (B5), SWIR1 (B6), дулааны ИУ (B8)", "NDBI, NDVI, BU индекс", "Мажоритар шүүлтүүр 3 × 3",
      "Салбарын (8) диаграм, нягтрал, энтропи", "Хотын 3D загвар (орон сууц, гэр)", "Хиймэл дагуул"],
    theory: "<b>NDBI</b> (Жа нар 2003) = (SWIR1 − NIR)/(SWIR1 + NIR): барилга, хөрс > 0, ургамал < 0. <b>BU</b> = NDBI − NDVI (Хэ нар 2010) — ургамлын нөлөөг хасна; ус (NDVI < 0)-ыг тусад нь хасна.<br>" +
      "<b>Мажоритар шүүлтүүр:</b> 3 × 3 цонхны олонхоор пикселийг сольж «давс-перец» шуугианыг арилгана.<br>" +
      "<b>Тэлэлтийн хурд</b> r = ln(A₂/A₁)/Δt · 100 %/жил; <b>чиглэл</b> — төвөөс 8 салбарт шинэ барилгын хувь; <b>нягтрал</b> C = 4πA/P² (дугуй = 1, сарнисан хот → 0); " +
      "<b>Шенноны энтропи</b> Hₙ = −Σpᵢ ln pᵢ / ln n (Е, Ли 2001) — 1-д ойр бол бүх чиглэлд жигд сарнисан тэлэлт (sprawl).<br>" +
      "<b>Гэр хороолол:</b> 30 м пикселд дээвэр, хашааны нүцгэн хөрс, хагд холилдож BU нь хээрийн хөрстэй ойролцоо гарна; хашааны хөрс, хагд SWIR2-т тод (> 0.27), " +
      "орон сууцны дээвэр, асфальт бараан тул 3 × 3 цонхонд тод пикселийн тоогоор (бүтэц) ялгана.<br>" +
      "<b>Дулааны арал:</b> барилгажсан ба барилгагүй талбайн температурын зөрүү. Гэрэлтэлтийн температур (BT) нь ялгаруулах чадвар ε-оос хамаарна " +
      "(барилга ε ≈ 0.92 — BT-г бууруулна), тиймээс LST ≈ BT/ε<sup>¼</sup> засвар (ε — NDVI-ээс) хийсний дараа ΔLST-ээр дүгнэнэ. Хотын өсөлт, утга — <b>сургалтын</b>.",
    safety: "Компьютерийн ажил. Хотод хээрийн шалгалт хийхэд замын хөдөлгөөн, нохой, хувийн өмчид зөвшөөрөлгүй орохоос болгоомжил; айл өрхийн хувийн мэдээллийг нийтлэхгүй. " +
      "Үүл, утаа (өвлийн утаа) зургийг бүдэгрүүлнэ — зуны цэлмэг зургийг ашигла.",
    steps: ["Байгалийн ба 6-5-4 хуурамч өнгөөр орон сууц, гэр хороолол, ногоон бүс, голыг танина.", "BU-ийн босго ба мажоритар шүүлтүүрийг тааруулж каппаг шалгана.",
      "Он₁ ба Он₂-ыг (≥ 15 жил) сонгож талбай, хурд, чиглэлийг бүртгэнэ.", "Нягтрал, энтропи, гэр хорооллын хувийг хэд хэдэн онд харьцуулна.",
      "Гэрэлтэлтийн температурын зургаар дулааны арлыг хэмжинэ.", "«Дүгнэлт»."],
    params: [
      { k: "y1", n: "Он₁", min: YA, max: YB, step: 1, v: YA },
      { k: "y2", n: "Он₂", min: YA, max: YB, step: 1, v: YB },
      { k: "thr", n: "BU босго (NDBI − NDVI >)", min: -0.3, max: 0.3, step: 0.01, v: -0.05 },
      { k: "maj", n: "Мажоритар шүүлтүүр 3 × 3", bool: true, v: false },
      { k: "view", n: "Гадаргын зураг", opts: [["tc", "Байгалийн өнгө (Он₂)"], ["sw", "Хуурамч өнгө 6-5-4"], ["bu", "BU индекс"], ["chg", "Өөрчлөлт Он₁ → Он₂"], ["bt", "Гэрэлтэлтийн температур"]], v: "tc" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ хот", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "Талбай, км²", type: "scatter", series: [{ n: "Барилгажсан (Он₂)", c: "#dc2626" }, { n: "Гэр хороолол", c: "#fb923c" }] },
    cols: ["Он₁→Он₂", "A₁, км²", "A₂, км²", "Хурд, %/жил", "Чиглэл", "Нягтрал", "Энтропи", "Гэр, %", "ΔLST, °C", "κ"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "y1" || k === "y2") { calc(); S.scan(); X.step(2); }
      else if (k === "thr" || k === "maj") { calc(); X.step(1); }
      else if (k === "view") { paint(); X.step(P.view === "bt" ? 4 : 0); }
    },
    onAction(k) {
      if (k === "rec") { X.row([`${P.y1}→${P.y2}`, nf(A.a1, 2), nf(A.a2, 2), nf(A.rate, 2), A.dom >= 0 ? DIRN[A.dom] : "—", nf(A.comp, 3), nf(A.H, 2), pc(A.ger), sgn(A.uhi, 1), nf(A.kap, 2)]);
        st.log.push([+P.y1, +P.y2, r6(A.a1), r6(A.a2), r6(A.rate), r6(A.comp), A.dom, r6(A.H), r6(A.ger), 0, r6(A.uhi), r6(A.kap)]); if (st.log.length > 40) st.log.shift();
        chart(); X.note(`Бүртгэв: ${P.y1} → ${P.y2} — ${nf(A.a2, 2)} км², ${nf(A.rate, 2)} %/жил, чиглэл ${A.dom >= 0 ? DIRN[A.dom] : "—"}`); X.step(3); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ хот (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Харьцуулах он", `${P.y1} → ${P.y2}`], ["Барилгажсан (Он₂)", nf(A?.a2, 2), "км²"], ["Тэлэлтийн хурд", nf(A?.rate, 2), "%/жил"], ["Зонхилох чиглэл", A && A.dom >= 0 ? DIRN[A.dom] : "—"],
      ["Нягтрал C", nf(A?.comp, 3)], ["Энтропи Hₙ", nf(A?.H, 2)], ["Гэр хорооллын хувь", pc(A?.ger), "%"], ["Дулааны арал ΔLST", sgn(A?.uhi, 1), "°C"], ["Каппа", nf(A?.kap, 2)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = keepLog(s.log, 40, (r) => (r.length >= 12 ? [yr(r[0], YA), yr(r[1], YB), num(r[2], 0, 20, 0), num(r[3], 0, 20, 0), num(r[4], -99, 99, 0), num(r[5], 0, 1, 0), Math.round(num(r[6], -1, 7, -1)),
        num(r[7], 0, 1, 0), num(r[8], 0, 1, 0), 0, num(r[10], -50, 50, 0), num(r[11], -1, 1, 0)] : null));
      if (sd !== st.seed) { st.seed = sd; build(); } else calc();
    },
    dispose() { SC.clear(); },
  };
};

/* ======================= disaster — байгалийн гамшгийн хурдан зураглал (үер SAR, түймэр dNBR, гулсалт ΔNDVI) ======================= */
const ZC = ["water", "grass", "drygrass", "crop", "conifer", "broadleaf", "urban", "asphalt", "soil", "burn", "rock", "cloud", "shrub"], ZI = Object.fromEntries(ZC.map((c, q) => [c, q]));
const HZ = [["flood", "Үер (голын татам)"], ["fire", "Хээр, ойн түймэр"], ["slide", "Хөрсний гулсалт, нуралт"]], HZK = HZ.map((h) => h[0]), HZS = { flood: "Үер", fire: "Түймэр", slide: "Гулсалт" };
const HH = 3.3; // өрхийн дундаж хүний тоо (ойролцоо)
function hazWorld(seed) {
  const cell = 30, g = relief(hash(seed, "dz"), "valley", { rel: 280, base: 1150, cell, tr: true }), R = rx(hash(seed, "dz", 1)), N = noise(hash(seed, "dz", 2)), sl = slope(g), asp = aspect(g);
  const rj = new Int16Array(GW), zr = new Float32Array(GW); 
  for (let i = 0; i < GW; i++) { let b = 0, m = Infinity; for (let j = 0; j < GH; j++) { const z = g.a[j * GW + i]; if (z < m) { m = z; b = j; } } rj[i] = b; zr[i] = m; }
  const hr = new Float32Array(NPX), base = new Uint8Array(NPX), fh = (a) => (((a * 2654435761) >>> 0) % 1000) / 1000;
  for (let k = 0; k < NPX; k++) { const i = k % GW, j = (k / GW) | 0, h = g.a[k] - zr[i], a = asp.a[k], nth = a < 0 ? 0 : Math.cos(a * Math.PI / 180), n1 = N.fbm(i * 0.06, j * 0.06, { oct: 3 }); hr[k] = h;
    base[k] = Math.abs(j - rj[i]) <= 1 && h < 0.8 ? ZI.water : sl.a[k] > 33 ? ZI.rock : h > 22 && nth > 0.15 ? ZI.conifer : h < 6 ? (fh((i >> 3) * 131 + (j >> 2) + 7) < 0.45 ? ZI.crop : ZI.grass)
      : nth < -0.2 && n1 > 0 ? ZI.drygrass : n1 > 0.35 ? ZI.shrub : ZI.grass; }
  const roadJ = new Int16Array(GW); for (let i = 0; i < GW; i++) { roadJ[i] = clamp(rj[i] - 6, 1, GH - 2); base[roadJ[i] * GW + i] = ZI.asphalt; }
  const ci = Math.round(GW * (0.42 + 0.12 * R())), lots = [];
  for (let t = 0; t < 2000 && lots.length < 80; t++) { const i = clamp(ci + R.int(-12, 12), 1, GW - 2), j = clamp(rj[i] + R.int(-14, 6), 1, GH - 2), k = j * GW + i, h = hr[k];
    if (h < 0.9 || h > 14 || base[k] === ZI.water || base[k] === ZI.asphalt || lots.some((l) => l.i === i && l.j === j)) continue; lots.push({ i, j, ger: R() < 0.55 }); base[k] = ZI.urban; }
  const hF = 2.4 + 2.2 * R(), fl0 = new Uint8Array(NPX); for (let k = 0; k < NPX; k++) fl0[k] = hr[k] < hF && base[k] !== ZI.water && Math.abs(((k / GW) | 0) - rj[k % GW]) < 30 ? 1 : 0;
  const veg = (c) => c === ZI.grass || c === ZI.drygrass || c === ZI.shrub || c === ZI.conifer || c === ZI.broadleaf;
  let fk = 0; for (let t = 0; t < 300; t++) { const k = R.int(0, NPX - 1); if (base[k] === ZI.conifer && Math.abs(k % GW - ci) < 30) { fk = k; break; } }
  const fx = fk % GW, fy = (fk / GW) | 0, fr = 13 + 6 * R(), sev = new Float32Array(NPX), fi0 = new Uint8Array(NPX);
  for (let k = 0; k < NPX; k++) { if (!veg(base[k]) && base[k] !== ZI.urban) continue; const i = k % GW, j = (k / GW) | 0, d = Math.hypot((i - fx) * 0.7, j - fy);
    sev[k] = clamp(1.25 - d / fr + 0.35 * N.fbm(i * 0.1 + 5, j * 0.1, { oct: 3 }), 0, 1); fi0[k] = sev[k] > 0.25 ? 1 : 0; }
  const fl = fill(g), dir = d8(fl), sc0 = new Uint8Array(NPX), cand = [];
  for (let k = 0; k < NPX; k++) if (sl.a[k] > 22 && hr[k] > 14 && N.fbm((k % GW) * 0.09 + 2, ((k / GW) | 0) * 0.09, { oct: 2 }) > 0.05) cand.push(k);
  const src = []; for (let t = 0; t < 400 && src.length < 7 && cand.length; t++) { const k = R.pick(cand); if (src.every((q) => Math.hypot(q % GW - k % GW, ((q / GW) | 0) - ((k / GW) | 0)) > 10)) src.push(k); }
  for (const k of src) { const p = flowPath(dir, fl, k % GW, (k / GW) | 0), Lm = R.int(7, 13); p.slice(0, Lm).forEach(([i, j], n) => { const kk = j * GW + i; if (base[kk] === ZI.water) return; sc0[kk] = 1;
    if (n < Lm * 0.6 && i < GW - 1 && base[kk + 1] !== ZI.water) sc0[kk + 1] = 1; }); }
  function pair(hz) {
    const pre = Uint8Array.from(base), post = Uint8Array.from(base), Rc = rx(hash(seed, "cl", hz)), truth = hz === "flood" ? fl0 : hz === "fire" ? fi0 : sc0;
    if (hz === "flood") for (let k = 0; k < NPX; k++) { if (fl0[k] && base[k] !== ZI.urban) post[k] = ZI.water; }
    else if (hz === "fire") for (let k = 0; k < NPX; k++) { if (fi0[k] && base[k] !== ZI.urban) post[k] = sev[k] > 0.55 || base[k] === ZI.conifer ? ZI.burn : ZI.soil; }
    else { for (let k = 0; k < NPX; k++) { if (sc0[k]) post[k] = hr[k] > 20 ? ZI.soil : ZI.rock; if (base[k] === ZI.crop && fh((k % GW >> 3) * 131 + ((k / GW | 0) >> 2) + 99) < 0.5) post[k] = ZI.soil; } }
    const cl = new Uint8Array(NPX); if (hz === "flood") { const Nc = noise(hash(seed, "cld")); for (let k = 0; k < NPX; k++) cl[k] = Nc.fbm((k % GW) * 0.05, ((k / GW) | 0) * 0.05, { oct: 3 }) > -0.02 ? 1 : 0; }
    void Rc; return { pre, post, truth, cl, d0: hz === "fire" ? 110 : hz === "slide" ? 185 : 180, d1: hz === "fire" ? 128 : hz === "slide" ? 240 : 200 };
  }
  return { g, cell, sl, hr, rj, roadJ, lots, base, pair, hF };
}
M.disaster = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), log: [] }, SC = new Map(), PXA = 0.0009, NPt = G.low ? 160 : 320, NT = G.low ? 200 : 380;
  let W = null, S = null, Q = null, s0 = null, s1 = null, IX = null, MK = null, A = null, city = null, tcn = null, fx = null, pp = null, PR = rx(3), sens = [];
  const sceneOf = (hz, w) => memo(SC, `${st.seed}|${hz}|${w}`, () => { const q = W.pair(hz), c = w ? q.post : q.pre, cv = w && hz === "flood" ? Uint8Array.from(c, (v, k) => (q.cl[k] ? ZI.cloud : v)) : c;
    return scene(hash(st.seed, "zs", hz, w), { w: GW, h: GH, cover: cv, cls: ZC, doy: w ? q.d1 : q.d0, noise: 0.012, haze: 0.03 }); }, 8);
  const sarOf = (hz, w) => memo(SC, `${st.seed}|sar|${w}`, () => { const q = W.pair("flood"); return sar({ cover: w ? q.post : q.pre, cls: ZC, w: GW }, { seed: hash(st.seed, "sr", w), pol: "VV", look: 4 }); }, 8);
  const thrK = () => (P.haz === "flood" ? "fdb" : P.haz === "fire" ? "bthr" : "sthr");
  function detect(t) {
    const hz = P.haz, m = new Uint8Array(NPX);
    if (hz === "flood" && P.sensor === "sar") { const a = sarOf(hz, 0), b = sarOf(hz, 1); for (let k = 0; k < NPX; k++) m[k] = b[k] < t && !(a[k] < t) ? 1 : 0; }
    else if (hz === "flood") { const a = idx.mndwi(sceneOf(hz, 0)), b = idx.mndwi(sceneOf(hz, 1)), bl = sceneOf(hz, 1).b.b2; for (let k = 0; k < NPX; k++) m[k] = b[k] > 0 && bl[k] < 0.3 && !(a[k] > 0) ? 1 : 0; }
    else if (hz === "fire") { const a = idx.nbr(sceneOf(hz, 0)), b = idx.nbr(sceneOf(hz, 1)); for (let k = 0; k < NPX; k++) m[k] = a[k] - b[k] > t ? 1 : 0; }
    else { const a = idx.ndvi(sceneOf(hz, 0)), b = idx.ndvi(sceneOf(hz, 1)), f = !!P.slf; for (let k = 0; k < NPX; k++) m[k] = b[k] - a[k] < -t && (!f || W.sl.a[k] > 10) ? 1 : 0; }
    return m;
  }
  const hits = (m) => W.lots.filter((l) => near(m, l.i, l.j)).length;
  function build() {
    W = hazWorld(st.seed); SC.clear(); PR = rx(hash(st.seed, "pp"));
    if (!S) { S = stage(X, K, G, { g: W.g, hx: 2.4, board: "Гамшгийн хурдан зураглал", tag: "Голын хөндий, суурин, ой (3.6 × 2.4 км) — хиймэл дагуулын зураг наасан гадарга",
        sat: "Радарын (SAR, C-суваг) ба оптик хиймэл дагуул — үүл нэвтэрч, өдөр шөнөгүй зураг авна (сургалтын загвар)" });
      city = G.city(Array.from({ length: 80 }, () => ({ x: 0, z: 0, w: 1e-4, d: 1e-4, h: 1e-4 }))); tcn = G.trees(NT, { kind: "conifer", scale: 0.18 });
      fx = G.parts(NPt, { size: 0.05, color: "#94a3b8" }); pp = { x: new Float32Array(NPt), y: new Float32Array(NPt), h: new Float32Array(NPt), s: new Float32Array(NPt) }; }
    else S.set(W.g);
    W.lots.forEach((l, q) => { const p = S.T.c2w(l.i, l.j); city.set(q, l.ger ? { x: p.x, z: p.z, w: 0.06, d: 0.06, h: p.y + 0.04, c: "#f8fafc" } : { x: p.x, z: p.z, w: 0.075, d: 0.06, h: p.y + 0.07, c: "#fca5a5" }); });
    for (let q = W.lots.length; q < 80; q++) city.set(q, { x: 0, z: 0, w: 1e-4, d: 1e-4, h: 1e-4 });
    calc(); S.scan();
  }
  function calc() {
    const hz = P.haz; Q = W.pair(hz); const t = +P[thrK()]; MK = detect(t);
    if (hz === "flood" && P.sensor === "sar") { s0 = sarOf(hz, 0); s1 = sarOf(hz, 1); IX = Float32Array.from(s1, (v, k) => v - s0[k]); }
    else { const a = sceneOf(hz, 0), b = sceneOf(hz, 1); s0 = a; s1 = b; const f = hz === "slide" ? idx.ndvi : hz === "fire" ? idx.nbr : idx.mndwi, A0 = f(a), B0 = f(b); IX = Float32Array.from(B0, (v, k) => v - A0[k]); }
    const ac = kap(Q.truth, MK), hm = hits(MK), ht = hits(Q.truth); let rd = 0; for (let i = 0; i < GW; i++) if (MK[W.roadJ[i] * GW + i]) rd++;
    A = { hz, area: cnt(MK) * PXA, kap: ac.kappa, oa: ac.oa, hm, ht, ppl: hm * HH, road: rd * W.cell / 1000, cloud: hz === "flood" ? cnt(Q.cl) / NPX : NaN };
    sens = []; const tv = Array.from({ length: 12 }, (_, q) => (hz === "flood" ? -26 + q * 1.4 : hz === "fire" ? 0.05 + q * 0.055 : 0.05 + q * 0.045));
    if (!(hz === "flood" && P.sensor === "opt")) for (const v of tv) sens.push([r6(v), r6(cnt(detect(v)) * PXA)]);
    paint(); board(); chart(); deco();
  }
  function paint() {
    const v = P.view, hz = P.haz, sarV = hz === "flood" && P.sensor === "sar", g = (a) => { const q = clamp(Math.round((a + 25) / 25 * 255), 0, 255); return [q, q, q]; };
    const pre = sarV ? (k) => g(s0[k]) : comp(s0, "tc"), post = sarV ? (k) => g(s1[k]) : comp(s1, hz === "fire" ? "sw" : "tc"), dc = icol("div", -1, 1);
    S.paint(v === "pre" ? pre : v === "post" ? post : v === "idx" ? (k) => dc(sarV ? clamp(IX[k] / 12, -1, 1) : hz === "fire" ? -IX[k] : -IX[k]) : (k) => (MK[k] ? [220, 38, 38] : mix3(post(k), [240, 240, 240], 0.45)));
  }
  function board() {
    S.draw((c, Wc) => {
      const hz = P.haz, t = +P[thrK()];
      bHead(c, Wc, `${HZS[hz]} — хурдан зураглал`, hz === "flood" ? (P.sensor === "sar" ? `SAR σ⁰ < ${nf(t, 1)} дБ` : "Оптик: MNDWI > 0, үүлний маск") : hz === "fire" ? `dNBR > ${nf(t, 2)}` : `ΔNDVI < −${nf(t, 2)}`);
      px((k) => (MK[k] && Q.truth[k] ? [220, 38, 38] : MK[k] ? [245, 158, 11] : Q.truth[k] ? [124, 58, 237] : Q.cl[k] ? [203, 213, 225] : [241, 245, 249]));
      bMap(c, 16, 62, 552, 368, "Нөлөөлсөн талбай ба айл өрх (лавлахтай)");
      for (const l of W.lots) { const x = 16 + (l.i + 0.5) * 552 / GW, y = 62 + (l.j + 0.5) * 368 / GH, hit = near(MK, l.i, l.j); c.fillStyle = hit ? "#0f172a" : "#16a34a"; c.fillRect(x - 3, y - 3, 6, 6); }
      bKeys(c, 16, 456, 552, [["Зөв зураглагдсан", "#dc2626"], ["Илүүдэл", "#f59e0b"], ["Орхигдол", "#7c3aed"], ["Үүл (оптик)", "#cbd5e1"], ["Айл — нөлөөлсөн", "#0f172a"], ["Айл — аюулгүй", "#16a34a"]], 3, 16);
      bLine(c, hz === "flood" ? "Ус радарын долгионыг толь мэт ойлгож σ⁰ < −18 дБ; үерт автсан барилга давхар ойлтоор тод хэвээр" : hz === "fire" ?
        "NBR = (NIR − SWIR2)/(NIR + SWIR2); хаврын хээрийн түймэрт dNBR бага (0.2–0.4), ойд их (> 0.66)" : "Гулсалт: ургамал хуулагдаж NDVI огцом буурна; хураасан тариалан хуурамч дохио өгнө", 524, { s: 15 });
      bLine(c, `Өмнөх зураг: ${Q.d0}-р өдөр · дараах: ${Q.d1}-р өдөр · 1 пиксел = 30 м · өрх ≈ ${HH} хүн (ойролцоо)`, 552, { s: 15 });
      bLine(c, hz === "flood" ? `Дараах оптик зургийн үүлшил ${pc(A.cloud, 0)} % — үерийн үед оптик мэдрэгч хязгаартай` : "Хурдан зураглал: зураг авснаас хойш 6–24 цагт урьдчилсан зураг гаргана", 580, { s: 15 });
      bStat(c, 590, 74, 418, [["Нөлөөлсөн талбай", nf(A.area, 2) + " км²"], ["Каппа (κ)", nf(A.kap, 2)], ["Нийт нарийвчлал", pc(A.oa) + " %"], ["Нөлөөлсөн айл өрх", nf(A.hm, 0)],
        ["Хүн ам (ойролцоо)", nf(A.ppl, 0)], ["Тасарсан зам", nf(A.road, 2) + " км"]], 17);
      const tl = hz === "flood" ? "σ⁰ босго, дБ" : hz === "fire" ? "dNBR босго" : "ΔNDVI босго";
      plot(c, 586, 290, 426, 340, [{ pts: sens, c: "#dc2626", w: 3, dots: 5, n: "Зураглагдсан талбай" }], { s: 15, xl: `${tl} — талбай, км²`, lines: sens.length ? [{ x: t, c: "#64748b" }] : [] });
      if (!sens.length) tx(c, "Оптик зураг: босгогүй (MNDWI > 0)", 800, 460, { s: 16, w: 700, a: "center", c: "#475569" });
    });
  }
  function chart() { X.plotSet(0, sens); X.chartCfg({ lines: sens.length ? [{ x: +P[thrK()], n: "Одоогийн босго", c: "#64748b" }] : [] }); }
  function deco() {
    const hz = P.haz, burnt = hz === "fire" && P.view !== "pre", post = Q.post;
    plant(tcn, NT, S.T, grid3(hash(st.seed, 3), 3, (k, R) => (W.base[k] === ZI.conifer ? [0.7 + 0.5 * R(), burnt && post[k] === ZI.burn ? -1 : 0] : null)));
    const col = hz === "flood" ? "#93c5fd" : hz === "fire" ? "#57534e" : "#a8a29e"; for (let q = 0; q < NPt; q++) { fx.col(q, col); spawn(q); }
  }
  function spawn(q) {
    const hz = P.haz; let k = -1; for (let t = 0; t < 12; t++) { const c = PR.int(0, NPX - 1); if (hz === "flood" || Q.truth[c]) { k = c; break; } }
    if (k < 0 || P.view === "pre") { pp.x[q] = -9; return; } pp.x[q] = k % GW + PR() - 0.5; pp.y[q] = ((k / GW) | 0) + PR() - 0.5; pp.h[q] = hz === "flood" ? 1.4 * PR() : 0.3 * PR(); pp.s[q] = 0.5 + PR();
  }
  function score() {
    const Lg = st.log, f = (h, fn) => Lg.some((r) => r[0] === h && fn(r));
    const c1 = f(0, (r) => r[1] === 1 && r[4] >= 0.7), c2 = f(0, (r) => r[1] === 0), c3 = f(1, (r) => r[4] >= 0.7), c4 = f(2, (r) => r[1] === 1 && r[4] >= 0.6);
    const ht = [0, 1, 2].map((h) => { const q = W.pair(HZK[h]); return hits(q.truth); }), good = [0, 1, 2].filter((h) => f(h, (r) => ht[h] > 0 && Math.abs(r[5] / ht[h] - 1) <= 0.2));
    const c5 = good.length >= 2, sc = c1 * 20 + c2 * 15 + c3 * 20 + c4 * 20 + c5 * 25;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Үерийг SAR-аар κ ≥ 0.70 нарийвчлалтай зураглав (20)<br>${ok(c2)} Үерийг оптик зургаар зураглаж SAR-тай харьцуулсан — үүлний хязгаарлалт (15)<br>` +
      `${ok(c3)} Түймрийн талбайг dNBR-ээр κ ≥ 0.70 (20)<br>${ok(c4)} Гулсалтыг налуугийн шүүлтүүртэй κ ≥ 0.60 (20)<br>` +
      `${ok(c5)} ≥ 2 аюулын нөлөөлсөн айл өрхийг лавлахаас ±20 %-д тооцсон (25): лавлах — үер ${ht[0]}, түймэр ${ht[1]}, гулсалт ${ht[2]} өрх<br>` +
      "Лавлах: усны σ⁰ (VV) ≈ −20…−25 дБ, хуурай газар −8…−14 дБ; босго ихэвчлэн −15…−18 дБ (эсвэл Оцугийн арга). USGS dNBR > 0.10 — түлэгдсэн. " +
      "Олон улсын гамшгийн дүрмийн (International Charter) хүрээнд хиймэл дагуулын зургийг хэдэн цагийн дотор гаргадаг. Газар, үйл явдал — сургалтын утга.");
    X.step(5);
  }
  return {
    title: "Байгалийн гамшгийн зураглал: үер (SAR), түймэр (dNBR), гулсалт",
    goal: "Үйл явдлын <b>өмнөх ба дараах</b> зургийг харьцуулж <b>үер</b>-ийг радарын (SAR) арын ойлтоор, <b>түймэр</b>-ийг dNBR-ээр, <b>хөрсний гулсалт</b>-ыг ΔNDVI ба налуугаар хурдан зураглах; " +
      "нөлөөлсөн <b>талбай, айл өрх, хүн ам, тасарсан зам</b>-ыг тооцож, босгоны мэдрэмж ба мэдрэгчийн сонголт (оптик ба SAR, үүл)-ын нөлөөг үнэлэх.",
    kit: ["Оптик зураг 120 × 80 пиксел (30 м), өмнө/дараа", "SAR (C-суваг, VV, 4 харц) өмнө/дараа", "dNBR, MNDWI, ΔNDVI", "Налуугийн давхарга (DEM)", "Айл өрх, замын давхарга",
      "Мэдрэмжийн муруй", "Хөндийн 3D загвар, байшин, ой"],
    theory: "<b>Үер (SAR):</b> тайван усны гадарга радарын долгионыг толь мэт ойлгоно — σ⁰ (VV) ≈ −20…−25 дБ; хуурай газар −8…−14 дБ. Шинэ ус = дараах σ⁰ < босго ба өмнөх σ⁰ ≥ босго (байнгын усыг хасна). " +
      "Радар үүл нэвтэрнэ; үерт автсан барилга <b>давхар ойлт</b>оор тод тул суурин доторх усыг алддаг. Оптик (MNDWI > 0) үүлэн доор харахгүй.<br>" +
      "<b>Түймэр:</b> dNBR = NBR<sub>өмнө</sub> − NBR<sub>дараа</sub> > 0.10 (USGS); хаврын хагд өвсний түймэрт dNBR бага, ойд их.<br>" +
      "<b>Гулсалт:</b> ΔNDVI = NDVI<sub>дараа</sub> − NDVI<sub>өмнө</sub> < −босго; тэгш газрын <b>хураасан тариалан</b> хуурамч дохио өгөх тул налуу > 10° шүүлтүүр хэрэглэнэ.<br>" +
      "<b>Нөлөө:</b> айл өрх — зураглагдсан хэсгээс ≤ 1 пиксел (30 м); хүн ам ≈ өрх × 3.3 (ойролцоо); зам — нөлөөлсөн замын пиксел × 30 м. " +
      "<b>Хурдан зураглал</b> нь зураг авснаас хойш хэдэн цагт урьдчилсан зураг гаргаж, дараа нь хээрийн мэдээгээр баталгаажуулна. Үйл явдал, суурин — <b>сургалтын утга</b>.",
    safety: "Компьютерийн ажил. Гамшгийн бүсэд онцгой байдлын албаны зөвшөөрөлгүй бүү ор: үерийн урсгал, эвдэрсэн гүүр, цахилгааны шугам, дахин нурах налуу, түймрийн голомт аюултай. " +
      "Хурдан зураглалын урьдчилсан үр дүнг «баталгаажаагүй» гэж тэмдэглэж түгээнэ.",
    steps: ["Аюулыг сонгож өмнөх ба дараах зургийг харьцуулна.", "Үерийг SAR-аар зураглаж босгыг мэдрэмжийн муруйгаар сонгоно; дараа нь оптик зурагтай харьцуулна.",
      "Түймрийн талбайг dNBR-ийн босгоор зураглана.", "Гулсалтыг ΔNDVI ба налуугийн шүүлтүүрээр зураглана (шүүлтүүргүйг харьцуул).",
      "Аюул бүрд нөлөөлсөн айл өрх, хүн ам, замыг «Хэмжилт бүртгэх».", "«Дүгнэлт»."],
    params: [
      { k: "haz", n: "Аюул", opts: HZ, v: "flood" },
      { k: "sensor", n: "Мэдрэгч (үер)", opts: [["sar", "Радар (SAR, VV)"], ["opt", "Оптик (MNDWI)"]], v: "sar" },
      { k: "fdb", n: "Үерийн босго σ⁰ <, дБ", min: -26, max: -10, step: 0.5, v: -18 },
      { k: "bthr", n: "Түймрийн босго dNBR >", min: 0.05, max: 0.66, step: 0.01, v: 0.1 },
      { k: "sthr", n: "Гулсалтын босго ΔNDVI < −", min: 0.05, max: 0.6, step: 0.01, v: 0.3 },
      { k: "slf", n: "Налуугийн шүүлтүүр (> 10°)", bool: true, v: true },
      { k: "view", n: "Гадаргын зураг", opts: [["pre", "Өмнөх зураг"], ["post", "Дараах зураг"], ["idx", "Өөрчлөлтийн индекс"], ["map", "Аюулын зураг"]], v: "map" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ үйл явдал", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Босго", y: "Зураглагдсан талбай, км²", type: "both", series: [{ n: "Мэдрэмжийн муруй", c: "#dc2626" }] },
    cols: ["Аюул", "Мэдрэгч / шүүлтүүр", "Босго", "Талбай, км²", "κ", "Айл өрх", "Хүн", "Зам, км"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "haz" || k === "sensor") { calc(); S.scan(); X.step(P.haz === "flood" ? 1 : P.haz === "fire" ? 2 : 3); }
      else if (k === "fdb" || k === "bthr" || k === "sthr" || k === "slf") { calc(); X.step(P.haz === "flood" ? 1 : P.haz === "fire" ? 2 : 3); }
      else if (k === "view") { paint(); deco(); X.step(0); }
    },
    onAction(k) {
      if (k === "rec") { const h = HZK.indexOf(P.haz), sb = P.haz === "flood" ? (P.sensor === "sar" ? 1 : 0) : P.haz === "slide" ? bit(P.slf) : 1, t = +P[thrK()];
        const sn = P.haz === "flood" ? (sb ? "SAR" : "Оптик") : P.haz === "slide" ? (sb ? "налуу > 10°" : "шүүлтүүргүй") : "dNBR";
        X.row([HZS[P.haz], sn, nf(t, 2), nf(A.area, 2), nf(A.kap, 2), nf(A.hm, 0), nf(A.ppl, 0), nf(A.road, 2)]);
        st.log.push([h, sb, t, r6(A.area), r6(A.kap), A.hm, r6(A.road)]); if (st.log.length > 40) st.log.shift();
        X.note(`Бүртгэв: ${HZS[P.haz]} — ${nf(A.area, 2)} км², ${A.hm} өрх, κ = ${nf(A.kap, 2)}`); X.step(4); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ үйл явдал (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt0) {
      const dt = clamp(dt0, 0, 0.05); if (!fx || !Q) return; const hz = P.haz, o = [0, 0, 0];
      for (let q = 0; q < NPt; q++) { if (pp.x[q] < -5) { fx.hide(q); continue; }
        if (hz === "flood") { pp.h[q] -= dt * 2.2; pp.x[q] += dt * 0.6; if (pp.h[q] < 0) { spawn(q); pp.h[q] = 1.4; } }
        else if (hz === "fire") { pp.h[q] += dt * 0.35 * pp.s[q]; pp.x[q] += dt * 1.2; if (pp.h[q] > 1.3) spawn(q); }
        else { pp.h[q] += dt * 0.15; if (pp.h[q] > 0.35) spawn(q); }
        S.wp(pp.x[q], pp.y[q], 0.03 + pp.h[q], o); fx.set(q, o[0], o[1], o[2]); }
      fx.flush();
    },
    read: () => [["Аюул", HZS[P.haz]], ["Нөлөөлсөн талбай", nf(A?.area, 2), "км²"], ["Каппа", nf(A?.kap, 2)], ["Нөлөөлсөн айл өрх", nf(A?.hm, 0)], ["Хүн ам (ойролцоо)", nf(A?.ppl, 0)],
      ["Тасарсан зам", nf(A?.road, 2), "км"], ["Үүлшил (оптик)", A && A.hz === "flood" ? pc(A.cloud, 0) + " %" : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = keepLog(s.log, 40, (r) => (r.length >= 7 ? [Math.round(num(r[0], 0, 2, 0)), bit(r[1]), num(r[2], -30, 1, 0), num(r[3], 0, 20, 0), num(r[4], -1, 1, 0), Math.round(num(r[5], 0, 999, 0)),
        num(r[6], 0, 99, 0)] : null));
      if (sd !== st.seed) { st.seed = sd; build(); } else calc();
    },
    dispose() { SC.clear(); },
  };
};

GK.engine("grsc", M);
})();
