/* surgalt.mn — лабораторийн хөдөлгүүр «grsb»: зайнаас тандан судлал — спектрийн индекс, ангилал, цаг хугацааны цуваа (SGGeoKit дээр).
   ndwi    — усны индекс NDWI (ногоон − ойрын ИУ) ба MNDWI (ногоон − SWIR1): хистограммаас босго (гараар, Оцугийн арга), лавлах масктай
             харьцуулсан нарийвчлал (OA, каппа); хотгорын нуурын түвшин улирлаар өөрчлөгдөхөд усны талбайг огноо бүрээр хэмжинэ.
   ndbi    — барилгажилтын индекс NDBI (SWIR1 − NIR): дангаар, NDBI − NDVI, NDBI ба NDVI, + нүцгэн хөрсний индекс (BSI); хөрс, хагдыг
             барилга гэж андуурах алдаа, улирлын нөлөө, барилгажсан талбайн нарийвчлал.
   landuse — газрын бүрхэвч → ашиглалт: холбоост бүрэлдэхүүний хэлбэр (өргөн, тэгш өнцөгт байдал), хотоор хүрээлэгдсэн байдал, хот хүртэлх
             зайгаар орон зайн дүрэм; лавлах эсвэл ангилсан бүрхэвч, мажоритар шүүлтүүр, ангилал бүрийн нарийвчлал.
   crop    — 12 улаан буудайн талбайн 8 хоногийн NDVI цуваа: үүлний QA ба огцом уналтын шүүлт, тэгшилсэн муруй, фенологийн үе (SOS, оргил, EOS),
             ган, хортон, хожуу тариалалтыг таних, ургацыг регрессээр таамаглах.
   ts      — 6 цэгийн 20 жилийн (2005–2024, 16 хоног) NDVI цуваа: үүл, цас шүүх, гармоник улирал + шугаман хандлага, нэг огцом таслалын хайлт
             (BFAST-маягийн supF), өөрчлөлтийн төрөл (түймэр, уурхай, усалгаа, доройтол, ногоорол).
   ai      — машин сургалт: санамсаргүй ой (cls.rf), k-хөрш (cls.knn), нэг далд давхаргатай нейрон сүлжээ (JS, Adam); сургалт/шалгах дээж
             (санамсаргүй пиксел, полигон), шинжийн сонголт, стандартчилал, алдааны матриц, сургалтын муруй.
   Зураг, бүрхэвч бүгд синтетик (SGGeoKit.scene, landcover; seed-тэй) — «сургалтын утга»; спектрийн муруй нь бодит хэлбэртэй жишиг. D ашиглахгүй. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit;
const { clamp, nf: nfK, pack, seed0, tx, plot, heat, bars: kbars } = KIT, { rx, hash } = BIZ;
const { terrain, grid, gstats, landcover, scene, idx, cls, accuracy, edt, noise, green, SPEC, OPT, h2r, lut } = GK;

/* ======================= нийтлэг ======================= */
const GW = 120, GH = 72, NPX = GW * GH, CELL = 30, PXA = CELL * CELL / 1e6; // 30 м пиксел = 0.0009 км²
// nf — KIT.nf шиг, гэхдээ 0.001-ээс бага утгыг экспонентгүй (0.000) бичнэ
const nf = (v, d) => { if (v == null || !Number.isFinite(+v)) return "—"; v = +v; const a = Math.abs(v); if (a >= 1e7) return nfK(v, d);
  const s = v.toFixed(d ?? (a >= 100 || a === 0 ? 0 : a >= 10 ? 1 : 2)); return +s === 0 ? s.replace("-", "") : s; };
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const bit = (v) => (v ? 1 : 0);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const md = (doy) => { let d = Math.round(doy), m = 0; while (m < 11 && d > MD[m]) { d -= MD[m]; m++; } return [m + 1, Math.max(1, d)]; };
const dTxt = (doy) => { if (!Number.isFinite(doy)) return "—"; const [m, d] = md(doy); return `${m}-р сарын ${d}`; };
const dSh = (doy) => { if (!Number.isFinite(doy)) return "—"; const [m, d] = md(doy); return `${String(m).padStart(2, "0")}.${String(d).padStart(2, "0")}`; };
const pc = (v, d = 1) => nf(v * 100, d);
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const keepLog = (s, n, f) => (Array.isArray(s) ? s.slice(-n) : []).filter((r) => Array.isArray(r)).map(f).filter(Boolean);
const sgn = (v, d = 1) => (Number.isFinite(v) ? (v > 0 ? "+" : "") + nf(v, d) : "—");

function blur(m, r = 2) {
  const a = new Float32Array(NPX), o = new Float32Array(NPX);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { let s = 0, n = 0; for (let q = -r; q <= r; q++) { const x = i + q; if (x >= 0 && x < GW) { s += m[j * GW + x]; n++; } } a[j * GW + i] = s / n; }
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { let s = 0, n = 0; for (let q = -r; q <= r; q++) { const y = j + q; if (y >= 0 && y < GH) { s += a[y * GW + i]; n++; } } o[j * GW + i] = s / n; }
  return o;
}
// relief — 120 × 120 гадаргаас төвийн 72 мөр (30 м); low (0/1 маск, ус) — тэр хэсгийг зөөлөн доош (м)
function relief(seed, kind, rel, low, depth = 4) {
  const t = terrain(hash(seed, "grsb", kind), { n: GW, kind, relief: rel, cell: CELL }), j0 = (GW - GH) >> 1, g = grid(GW, GH, 0, CELL);
  g.a.set(t.a.subarray(j0 * GW, (j0 + GH) * GW)); if (low) { const b = blur(low, 2); for (let k = 0; k < NPX; k++) g.a[k] -= depth * b[k]; }
  return g;
}
const maskOf = (cov, names, set) => { const ids = names.map((c, q) => (set.includes(c) ? q : -1)).filter((q) => q >= 0), m = new Uint8Array(NPX);
  for (let k = 0; k < NPX; k++) if (ids.includes(cov[k])) m[k] = 1; return m; };

/* ---------- пиксел зураг (120 × 72 → канвас) ---------- */
let SRC = null, SX = null, SIM = null;
function px(fn) {
  if (!SRC) { SRC = document.createElement("canvas"); SRC.width = GW; SRC.height = GH; SX = SRC.getContext("2d"); SIM = SX.createImageData(GW, GH); }
  const D = SIM.data; for (let k = 0, q = 0; k < NPX; k++, q += 4) { const c = fn(k); D[q] = c[0]; D[q + 1] = c[1]; D[q + 2] = c[2]; D[q + 3] = 255; }
  SX.putImageData(SIM, 0, 0); return SRC;
}
const blit = (c, x, y, w, h) => { c.save(); c.imageSmoothingEnabled = false; c.drawImage(SRC, x, y, w, h); c.restore(); };
// өнгөт нийлмэл: tc — байгалийн (R-G-B), fc — хуурамч (NIR-R-G), sw — SWIR1-NIR-R (барилга ягаан, ургамал ногоон)
const COMP = { tc: [["b4", 0.3], ["b3", 0.28], ["b2", 0.26]], fc: [["b5", 0.55], ["b4", 0.3], ["b3", 0.28]], sw: [["b6", 0.5], ["b5", 0.55], ["b4", 0.3]] };
function comp(s, kind = "tc") {
  const C = COMP[kind] || COMP.tc, A = C.map(([b]) => s.b[b]), H = C.map(([, h]) => h), f = (q, k) => Math.round(255 * Math.pow(clamp(A[q][k] / H[q], 0, 1), 0.8));
  return (k) => [f(0, k), f(1, k), f(2, k)];
}
const icol = (name, lo = -1, hi = 1) => { const T0 = lut(name); return (v) => { const q = Math.round(clamp((v - lo) / (hi - lo), 0, 1) * 255) * 3; return [T0[q], T0[q + 1], T0[q + 2]]; }; };
const CRGB = {}; const crgb = (c) => CRGB[c] || (CRGB[c] = h2r((SPEC[c] || SPEC.soil).col));

/* ---------- самбарын элементүүд (канвас 1024 × 576) ---------- */
function bHead(c, W, t, sub) {
  c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 50); tx(c, t, 18, 26, { s: 25, w: 800, c: "#f8fafc", max: W - (sub ? 400 : 36) });
  if (sub) tx(c, sub, W - 18, 26, { s: 19, w: 600, c: "#93c5fd", a: "right", max: 360 });
}
function bMap(c, x, y, w, h, title) {
  c.fillStyle = "#0b1220"; c.fillRect(x - 3, y - 3, w + 6, h + 6); blit(c, x, y, w, h);
  if (title) { c.fillStyle = "rgba(15,23,42,.72)"; c.fillRect(x, y, w, 30); tx(c, title, x + 10, y + 15, { s: 18, w: 700, c: "#f8fafc", max: w - 20 }); }
}
function bKeys(c, x, y, w, items, cols = 2, s = 18) {
  const cw = w / cols;
  items.forEach(([t, col], q) => { const xx = x + (q % cols) * cw, yy = y + Math.floor(q / cols) * s * 1.55; c.fillStyle = col; c.fillRect(xx, yy - s * 0.42, s * 1.1, s * 0.84);
    c.strokeStyle = "rgba(15,23,42,.4)"; c.strokeRect(xx + 0.5, yy - s * 0.42 + 0.5, s * 1.1 - 1, s * 0.84 - 1); tx(c, t, xx + s * 1.5, yy, { s, w: 600, c: "#1e293b", max: cw - s * 1.8 }); });
  return y + Math.ceil(items.length / cols) * s * 1.55;
}
function bStat(c, x, y, w, rows, s = 20) {
  rows.forEach(([k, v, col], q) => { const yy = y + q * s * 1.55; tx(c, k, x, yy, { s, w: 600, c: "#475569", max: w * 0.64 }); tx(c, v, x + w, yy, { s, w: 800, c: col || "#0f172a", a: "right", max: w * 0.34 }); });
  return y + rows.length * s * 1.55;
}

/* ---------- 3D тайз: гадарга (+ зураг), хиймэл дагуул (сканердах зурвас, туяа), самбар ---------- */
const ZT = 0.9, TS = 8.8;
const VIEW = (K) => K.view({ w: 13.4, h: 9.8, target: [0, 2.2, -1.2], dir: [0, 0.8, 1] });
function stage(X, K, G, o) {
  const T = G.terrain(o.g, { size: TS, hx: o.hx ?? 3, at: [0, 0, ZT], color: "elev", pick: o.pick, tag: o.tag || "Газрын гадарга — хиймэл дагуулын зураг наасан" });
  const ov = document.createElement("canvas"); ov.width = GW * 4; ov.height = GH * 4; const oc = ov.getContext("2d");
  const B = G.board(1024, 576, { w: 9.4, at: [0, 1, -2.2], tilt: -0.3, title: o.board || "Шинжилгээний самбар" });
  const SP = [-5.75, 4.2, 0.2], sat = K.satellite(); K.put(sat, SP[0], SP[1], SP[2], 0.5, 0.42);
  X.tag(sat.g.children[0], "Хиймэл дагуул — олон сувгийн оптик мэдрэгч (30 м, сургалтын загвар)");
  const sc = X.add(X.box(TS, 0.02, 0.05, "#38bdf8", { e: "#38bdf8", ei: 1.2 }), 0, 0, 0), bm = [0, 1].map(() => K.beam([0, 0, 0], [0, 1, 0], { c: "#7dd3fc", r: 0.01, op: 0.4 }));
  let ph = 2, yTop = T.yOf(gstats(o.g).max) + 0.1; const hide = () => { sc.visible = false; bm.forEach((b) => b.show(false)); }; hide();
  X.anim((dt0, t) => {
    const dt = clamp(dt0, 0, 0.05), y0 = SP[1] + 0.05 * Math.sin(t * 1.2); sat.g.position.y = y0; if (ph > 1) return;
    ph += dt / 2.2; if (ph > 1) { hide(); return; } const z = ZT - T.D / 2 + T.D * ph, a = [SP[0] + 0.06, y0 - 0.1, SP[2]];
    sc.position.set(0, yTop, z); sc.visible = true; bm[0].set(a, [-TS / 2, yTop, z]); bm[1].set(a, [TS / 2, yTop, z]); bm.forEach((b) => b.show(true));
  });
  return { T, B, ov, oc, sat,
    scan() { ph = 0; },
    set(g) { T.set(g, { rebase: true }); yTop = T.yOf(gstats(g).max) + 0.1; },
    paint(fn, post) { px(fn); oc.imageSmoothingEnabled = false; oc.drawImage(SRC, 0, 0, ov.width, ov.height); post?.(oc, ov.width / GW); T.overlay(ov); },
    draw(fn) { const c = B.ctx; c.save(); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, B.cw, B.ch); fn(c, B.cw, B.ch); c.restore(); B.dirty(); },
  };
}
// хот, мод (InstancedMesh-ийг нэг удаа үүсгээд байрлалыг сольдог)
function deco(G, T, o = {}) {
  const NC = G.low ? 220 : 360, NT = G.low ? 150 : 280, hid = { x: 0, z: 0, w: 1e-4, d: 1e-4, h: 1e-4 }, city = G.city(Array.from({ length: NC }, () => ({ ...hid })));
  const tb = G.trees(NT, { kind: "broad", scale: 0.2 }), tc = G.trees(NT, { kind: "conifer", scale: 0.2 }), CC = ["#e2e8f0", "#cbd5e1", "#f1f5f9", "#d6d3d1", "#fde68a", "#fecaca"];
  const D = {
    city(cov, ids, seed, step = 3) { const R = rx(seed); let n = 0;
      for (let j = 1; j < GH - 1 && n < NC; j += step) for (let i = 1; i < GW - 1 && n < NC; i += step) { if (!ids.includes(cov[j * GW + i])) continue;
        const p = T.c2w(i, j), s = 0.11 + 0.07 * R(); city.set(n++, { x: p.x, z: p.z, w: s, d: s * (0.8 + 0.4 * R()), h: p.y + 0.05 + 0.26 * R() ** 2, c: CC[R.int(0, 5)] }); }
      for (let q = n; q < NC; q++) city.set(q, hid); },
    trees(cov, bIds, cIds, seed, step = 3) { const R = rx(seed), put = (I, ids) => { let n = 0;
        for (let j = 1; j < GH - 1 && n < NT; j += step) for (let i = 1; i < GW - 1 && n < NT; i += step) { const ii = clamp(i + R.int(-1, 1), 0, GW - 1), jj = clamp(j + R.int(-1, 1), 0, GH - 1);
          if (!ids.includes(cov[jj * GW + ii])) continue; const p = T.c2w(ii, jj); I.set(n++, p.x, p.y, p.z, 0.8 + 0.5 * R(), 0); }
        for (let q = n; q < NT; q++) I.hide(q); };
      put(tb, bIds); put(tc, cIds); },
  };
  return D;
}
// Оцугийн босго (−1…1 мужид 200 баган)
function otsu(a, lo = -1, hi = 1, nb = 200) {
  const h = new Array(nb).fill(0); for (let k = 0; k < a.length; k++) h[clamp(Math.floor((a[k] - lo) / (hi - lo) * nb), 0, nb - 1)]++;
  let sum = 0; for (let i = 0; i < nb; i++) sum += i * h[i];
  let w0 = 0, s0 = 0, best = -1, bt = nb >> 1; for (let i = 0; i < nb; i++) { w0 += h[i]; if (!w0) continue; const w1 = a.length - w0; if (!w1) break; s0 += i * h[i];
    const v = w0 * w1 * (s0 / w0 - (sum - s0) / w1) ** 2; if (v > best) { best = v; bt = i; } }
  return lo + (bt + 1) * (hi - lo) / nb;
}
const bsiOf = (s) => { const { b2, b4, b5, b6 } = s.b, o = new Float32Array(b2.length);
  for (let k = 0; k < o.length; k++) { const a = b6[k] + b4[k], b = b5[k] + b2[k]; o[k] = a + b > 1e-9 ? (a - b) / (a + b) : 0; } return o; };

const M = {};

/* ======================= ndwi — усны индекс, нуурын улирлын талбай ======================= */
const LKN = ["water", "turbid", "wetland", "soil", "grass", "drygrass", "sand", "urban", "snow"];
function lakeWorld(seed) {
  const g = relief(seed, "basin", 60), R = rx(hash(seed, "lake")), srt = Float32Array.from(g.a).sort(), q = (p) => srt[Math.floor(p * (NPX - 1))];
  const lo = q(0.1 + 0.05 * R()), hi = q(0.26 + 0.07 * R()), rain = 0.08 + 0.14 * R(), melt = 150 + 18 * R();
  const lc = landcover(hash(seed, "lake", 2), { kind: "steppe", w: GW, h: GH }), map = lc.cls.map((c) => Math.max(0, LKN.indexOf(c === "water" || c === "wetland" ? "grass" : c)));
  const f = (d) => clamp(0.52 + 0.48 * sstep(118, melt, d) - 0.95 * sstep(melt + 8, 305, d) + rain * Math.exp(-(((d - 214) / 20) ** 2)), 0, 1);
  const N = noise(hash(seed, "lake", 3)), sn = Float32Array.from({ length: NPX }, (_, k) => 7 * N.fbm((k % GW) * 0.08, ((k / GW) | 0) * 0.08, { oct: 3 }));
  return { g, lo, hi, q, sn, zmin: srt[0], lev: (d) => lo + (hi - lo) * f(d), base: Uint8Array.from(lc.cover, (c) => map[c]) };
}
// lakeCover — ус: гүн, шавартай гүехэн, ургамал дундах гүехэн (үерт автсан намаг, ургамлын улиралд); хуурай: эргийн нойтон нуга, ширгэсэн ёроол, хаврын цас
function lakeCover(W, doy) {
  const L0 = W.lev(doy), c = new Uint8Array(NPX), wet = new Uint8Array(NPX), gs = doy >= 135 && doy <= 270, zs = doy < 140 ? W.q(0.97 - 0.3 * (140 - doy) / 20) : Infinity;
  for (let k = 0; k < NPX; k++) { const z = W.g.a[k], d = L0 - z;
    if (d > 0) { c[k] = d > 2 ? 0 : d > 0.8 || !gs ? 1 : 2; wet[k] = 1; } else if (d > -0.7 && gs) c[k] = 4; else if (z + W.sn[k] > zs) c[k] = 8; else if (z < W.hi) c[k] = 3;
    else c[k] = W.base[k]; }
  return { c, wet, L: L0 };
}
M.ndwi = (X, K, B, G) => {
  const P = X.p, IXN = { ndwi: "NDWI", mndwi: "MNDWI" }, st = { seed: seed0(), log: [], ot: null, oN: 0 }, SC = new Map();
  let W = null, S = null, cov = null, sc = null, I = null, pr = null, A = null, aP = 0, aT = 0;
  function sceneAt() {
    const key = st.seed + "|" + P.doy + "|" + P.haze; let s = SC.get(key);
    if (!s) { s = scene(hash(st.seed, "ndwi", +P.doy), { w: GW, h: GH, cover: cov.c, cls: LKN, doy: +P.doy, haze: +P.haze, noise: 0.008 }); SC.set(key, s); if (SC.size > 6) SC.delete(SC.keys().next().value); }
    return s;
  }
  function build() {
    W = lakeWorld(st.seed); SC.clear(); st.ot = null;
    if (!S) S = stage(X, K, G, { g: W.g, hx: 4, board: "Усны индексийн шинжилгээ", tag: "Хотгорын нуур — хиймэл дагуулын зураг наасан гадарга" }); else S.set(W.g);
    date();
  }
  function date() { cov = lakeCover(W, +P.doy); sc = sceneAt(); calc(); S.scan(); }
  function calc() {
    I = P.idx === "mndwi" ? idx.mndwi(sc) : idx.ndwi(sc); const t = +P.thr; pr = new Uint8Array(NPX); let n = 0, m = 0;
    for (let k = 0; k < NPX; k++) { if (I[k] > t) { pr[k] = 1; n++; } m += cov.wet[k]; }
    A = accuracy(cov.wet, pr, 2); aP = n * PXA; aT = m * PXA; hist(); paint(); board();
  }
  function hist() {
    const nb = 50, a = new Array(nb).fill(0), w = a.slice(), l = a.slice(), xs = (b) => +(-1 + (b + 0.5) * 2 / nb).toFixed(3);
    for (let k = 0; k < NPX; k++) { const b = clamp(Math.floor((I[k] + 1) / 2 * nb), 0, nb - 1); a[b]++; if (cov.wet[k]) w[b]++; else l[b]++; }
    X.plotSet(0, a.map((v, b) => [xs(b), v])); X.plotSet(1, w.map((v, b) => [xs(b), v])); X.plotSet(2, l.map((v, b) => [xs(b), v]));
    X.chartCfg({ lines: [{ x: +P.thr, n: "Босго", c: "#e11d48" }].concat(st.ot != null ? [{ x: st.ot, n: "Оцу", c: "#7c3aed" }] : []) });
  }
  function paint() {
    const v = P.view, tc = comp(sc, v === "fc" ? "fc" : "tc"), ic = icol("div");
    S.paint(v === "idx" ? (k) => ic(I[k]) : v === "mask" ? (k) => (pr[k] ? [37, 99, 235] : mix3(tc(k), [235, 235, 235], 0.55)) : tc);
    S.T.sea(v === "tc" || v === "fc" ? cov.L : null);
  }
  const errE = () => (aT > 0 ? (aP / aT - 1) * 100 : NaN);
  function board() {
    S.draw((c, Wc) => {
      bHead(c, Wc, `${IXN[P.idx]} > ${nf(+P.thr, 2)} — ${dTxt(+P.doy)}`, "Алдааны зураг ба нарийвчлал");
      px((k) => (cov.wet[k] ? (pr[k] ? [37, 99, 235] : [245, 158, 11]) : pr[k] ? [220, 38, 38] : [226, 232, 240])); bMap(c, 18, 64, 540, 324, "Лавлах масктай харьцуулалт");
      bKeys(c, 18, 414, 540, [["Зөв ус", "#2563eb"], ["Алдсан ус (орхигдол)", "#f59e0b"], ["Хуурамч ус (илүүдэл)", "#dc2626"], ["Зөв хуурай газар", "#e2e8f0"]], 2, 18);
      tx(c, P.idx === "mndwi" ? "MNDWI = (G − SWIR1) / (G + SWIR1)" : "NDWI = (G − NIR) / (G + NIR)", 18, 490, { s: 21, w: 800, c: "#0f172a", max: 540 });
      tx(c, `Босго ${nf(+P.thr, 2)}${st.ot != null ? ` · Оцу ${nf(st.ot, 2)}` : ""} · манан ${nf(+P.haze, 2)} · 1 пиксел = 30 м`, 18, 526, { s: 18, w: 600, c: "#475569", max: 540 });
      const e = errE();
      bStat(c, 584, 80, 420, [["Нийт нарийвчлал (OA)", pc(A.oa) + " %"], ["Каппа (κ)", nf(A.kappa, 3)], ["Ус: хэрэглэгчийн (UA)", pc(A.ua[1]) + " %"], ["Ус: үйлдвэрлэгчийн (PA)", pc(A.pa[1]) + " %"],
        ["Ангилсан / лавлах ус", `${nf(aP, 2)} / ${nf(aT, 2)} км²`], ["Талбайн алдаа", sgn(e, 1) + " %", Math.abs(e) <= 5 ? "#15803d" : "#b91c1c"]], 19);
      const pts = (q) => st.log.filter((r) => r[0] === q).map((r) => [r[2], r[4]]).sort((a, b) => a[0] - b[0]);
      plot(c, 580, 316, 428, 252, [{ pts: pts(0), c: "#2563eb", w: 3, dots: 6, n: "NDWI" }, { pts: pts(1), c: "#0d9488", w: 3, dots: 6, n: "MNDWI" }],
        { xr: [115, 305], s: 16, xl: "Жилийн өдөр — бүртгэсэн усны талбай, км²", lines: [{ x: +P.doy, c: "#94a3b8" }] });
    });
  }
  function score() {
    const Lg = st.log, ix = new Set(Lg.map((r) => r[0])), best = Lg.reduce((m, r) => Math.max(m, r[7]), -1), thr = new Map();
    for (const r of Lg) { const k = r[0] + "|" + r[2] + "|" + r[3]; if (!thr.has(k)) thr.set(k, new Set()); thr.get(k).add(r[1]); }
    const byI = [0, 1].map((q) => Lg.filter((r) => r[0] === q)), spans = byI.map((a) => { const d = [...new Set(a.map((r) => r[2]))]; return d.length >= 3 ? Math.max(...d) - Math.min(...d) : 0; });
    const qi = spans[1] > spans[0] ? 1 : 0, ser = byI[qi].slice().sort((a, b) => a[4] - b[4]), lo = ser[0], hi = ser[ser.length - 1];
    const c1 = ix.size >= 2, c2 = best >= 0.9, c3 = st.oN > 0 || Math.max(0, ...[...thr.values()].map((s) => s.size)) >= 3, c4 = Math.max(...spans) >= 90;
    const c5 = Lg.some((r) => r[5] > 0 && Math.abs(r[4] / r[5] - 1) <= 0.05), sc0 = c1 * 20 + c2 * 25 + c3 * 15 + c4 * 25 + c5 * 15;
    const t4 = c4 && lo && hi ? ` — ${IXN[qi ? "mndwi" : "ndwi"]}: хамгийн бага ${nf(lo[4], 2)} км² (${dTxt(lo[2])}), хамгийн их ${nf(hi[4], 2)} км² (${dTxt(hi[2])}); лавлах ${nf(lo[5], 2)} → ${nf(hi[5], 2)} км²` : "";
    X.result(`<b>Дүгнэлт — ${sc0}/100</b><br>${ok(c1)} NDWI ба MNDWI-г хоёуланг нь бүртгэсэн (20)<br>${ok(c2)} Каппа ≥ 0.90 хүрсэн: хамгийн сайн ${nf(best, 3)} (25)<br>` +
      `${ok(c3)} Оцугийн автомат босго эсвэл нэг зурагт ≥ 3 босго харьцуулсан (15)<br>${ok(c4)} Нуурын талбайг ≥ 3 огноонд, ≥ 90 хоногийн зайтай хэмжсэн (25)${t4}<br>` +
      `${ok(c5)} Талбайн алдаа ≤ 5 % (15)<br>Лавлах (сургалтын жишиг, NDWI / MNDWI): цэвэр ус ≈ 0.8 / 0.96, шавартай ус ≈ 0.5 / 0.95, үерт автсан намаг ≈ −0.55 / −0.15 (NDWI илрүүлэхгүй), ` +
      "хаврын цас ≈ 0.07 / 0.86 (MNDWI хуурамч ус), хуурай газар < −0.15 / < −0.25; манан ихсэхэд хуурай газрын индекс өсөж, босго шилжинэ.");
    X.step(5);
  }
  return {
    title: "NDWI ба MNDWI: усны босго, нуурын талбайн улирлын өөрчлөлт",
    goal: "Олон сувгийн зургаас <b>усны индекс</b> (NDWI, MNDWI) тооцож, хистограммаас ус ба хуурай газрыг ялгах <b>босго</b> тавих (гараар ба Оцугийн аргаар); " +
      "лавлах масктай харьцуулж <b>нарийвчлал, каппа</b>-г үнэлэх; хотгорын нуурын талбайг 5–10-р сарын хэд хэдэн огноонд хэмжиж <b>улирлын өөрчлөлт</b>-ийг тодорхойлох.",
    kit: ["Олон сувгийн зураг 120 × 72 пиксел (30 м, 3.6 × 2.16 км)", "Ногоон (B3), ойрын ИУ (B5), SWIR1 (B6) суваг", "Индексийн хистограмм, босго", "Лавлах усны маск (хээрийн ба нарийн зургаар)",
      "Огноо: 5-р сараас 10-р сар", "Хиймэл дагуулын загвар, сканердах зурвас"],
    theory: "<b>NDWI</b> (Макфитерс, 1996) = (G − NIR)/(G + NIR): ус ногоон гэрлийг бага зэрэг ойлгож, ойрын ИУ-ыг бараг бүрэн шингээдэг тул ус > 0, ургамал, хөрс < 0.<br>" +
      "<b>MNDWI</b> (Шю, 2006) = (G − SWIR1)/(G + SWIR1): SWIR1 (1.6 мкм)-д ус маш бараан тул шавартай, гүехэн ус, ургамал дундах (үерт автсан) усыг сайн илрүүлж, барилгын «хуурамч ус»-ыг багасгадаг; " +
      "харин хаврын <b>цас</b>-ыг ус гэж андуурдаг (цасанд MNDWI ≈ 0.86, NDWI ≈ 0.07 — NDWI-ийн босгыг 0.2 орчим болгоход цас хасагдана).<br>" +
      "<b>Босго:</b> онолын 0 нь цэвэр агаарт л тохирно; манан (агаарын тархалт) богино долгионы сувгийг өсгөдөг тул хуурай газрын индекс " +
      "өсөж, босго шилжинэ. <b>Оцугийн арга</b> хистограммыг хоёр ангид хувааж, ангийн хоорондын вариацыг хамгийн их болгох босгыг олно.<br>" +
      "<b>Нарийвчлал:</b> OA = зөв пиксел / нийт; κ = (p<sub>o</sub> − p<sub>e</sub>)/(1 − p<sub>e</sub>) — санамсаргүй таарцыг хассан; UA — хэрэглэгчийн (илүүдлийн алдаа), PA — үйлдвэрлэгчийн (орхигдлын алдаа).<br>" +
      "<b>Улирал:</b> хаврын цас хайлалтаар нуурын түвшин 6-р сард оргилдож, зуны ууршилтаар буурна (бороогоор түр сэргэнэ). Пиксел 30 м = 0.0009 км². Зураг, түвшин — сургалтын (синтетик) утга.",
    safety: "Компьютерийн ажил. Хээрийн шалгалтад нуурын эрэг шавартай, намагтай — гүн нь мэдэгдэхгүй газар бүү ор, хоёулаа явж, аврах хэрэгсэлтэй бай. " +
      "Үүл, үүлний ба уулын сүүдэр ус шиг бараан харагдана — дүгнэлтээ өөр огнооны зураг, хээрийн GPS цэгээр баталгаажуул.",
    steps: ["Байгалийн ба хуурамч өнгийн зургаас нуур, эргийн намаг, ширгэсэн ёроолыг танина.", "Хистограммын ус ба хуурай газрын хоёр оргилын хоорондох хотгорт босго тавьж, «Хэмжилт бүртгэх».",
      "«Оцугийн автомат босго»-г гарын босготой харьцуулж, манан нэмэгдэхэд босго хэрхэн шилжихийг ажиглана.", "Огноог 120 → 300 болгон дор хаяж 3 улиралд нуурын талбайг бүртгэнэ.",
      "NDWI ба MNDWI-г ижил огноонд харьцуулна (намаг, шавартай ус).", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "idx", n: "Индекс", opts: [["ndwi", "NDWI — ногоон ба ойрын ИУ"], ["mndwi", "MNDWI — ногоон ба SWIR1"]], v: "ndwi" },
      { k: "thr", n: "Босго (индекс >)", min: -0.6, max: 0.8, step: 0.02, v: 0 },
      { k: "doy", n: "Зургийн огноо (жилийн өдөр)", min: 120, max: 300, step: 5, v: 160 },
      { k: "haze", n: "Агаарын бүдэгшил (манан)", min: 0, max: 0.6, step: 0.05, v: 0.1 },
      { k: "view", n: "Гадаргын зураг", opts: [["tc", "Байгалийн өнгө (R-G-B)"], ["fc", "Хуурамч өнгө (NIR-R-G)"], ["idx", "Индексийн зураг"], ["mask", "Ангилсан усны маск"]], v: "tc" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "otsu", n: "Оцугийн автомат босго", icon: "bolt" }, { k: "new", n: "Шинэ газар", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Индексийн утга", y: "Пикселийн тоо", type: "line", series: [{ n: "Бүгд", c: "#64748b" }, { n: "Ус (лавлах)", c: "#2563eb" }, { n: "Хуурай газар", c: "#a16207" }] },
    cols: ["Огноо", "Индекс", "Босго", "Манан", "Ус, км²", "Лавлах, км²", "Алдаа, %", "OA, %", "κ"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; st.oN = 0; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "doy" || k === "haze") { date(); X.step(k === "doy" ? 3 : 2); }
      else if (k === "idx" || k === "thr") { calc(); X.step(k === "idx" ? 4 : 1); }
      else if (k === "view") { paint(); X.step(0); }
    },
    onAction(k) {
      if (k === "rec") { const e = errE();
        X.row([dSh(+P.doy), IXN[P.idx], nf(+P.thr, 2), nf(+P.haze, 2), nf(aP, 3), nf(aT, 3), sgn(e, 1), pc(A.oa), nf(A.kappa, 3)]);
        st.log.push([P.idx === "mndwi" ? 1 : 0, +P.thr, +P.doy, +P.haze, +aP.toFixed(4), +aT.toFixed(4), +(A.oa || 0).toFixed(4), +(Number.isFinite(A.kappa) ? A.kappa : 0).toFixed(4)]);
        if (st.log.length > 60) st.log.shift(); board(); X.step(1); X.note(`Бүртгэв: ${dTxt(+P.doy)} — ${nf(aP, 2)} км², κ = ${nf(A.kappa, 3)}`); }
      else if (k === "otsu") { st.ot = +otsu(I).toFixed(3); st.oN++; X.setParam("thr", clamp(Math.round(st.ot / 0.02) * 0.02, -0.6, 0.8)); calc(); X.step(2); X.note(`Оцугийн босго: ${nf(st.ot, 3)}`); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Огноо", dTxt(+P.doy)], ["Нуурын түвшин (ёроолоос)", nf(cov ? cov.L - W.zmin : NaN, 1), "м"], ["Ангилсан усны талбай", nf(aP, 3), "км²"], ["Лавлах талбай", nf(aT, 3), "км²"],
      ["Нийт нарийвчлал (OA)", pc(A?.oa), "%"], ["Каппа (κ)", nf(A?.kappa, 3)], ["Оцугийн босго", st.ot == null ? "—" : nf(st.ot, 3)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, ot: st.ot, oN: st.oN }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = keepLog(s.log, 60, (r) => (r.length >= 8 ? [bit(r[0]), num(r[1], -1, 1, 0), num(r[2], 100, 366, 160), num(r[3], 0, 1, 0), num(r[4], 0, 20, 0), num(r[5], 0, 20, 0), num(r[6], 0, 1, 0),
        num(r[7], -1, 1, 0)] : null));
      st.oN = Math.round(num(s.oN, 0, 1e6, 0)); if (sd !== st.seed) { st.seed = sd; build(); }
      st.ot = typeof s.ot === "number" ? num(s.ot, -1, 1, null) : null; if (cov) { calc(); }
    },
    dispose() { SC.clear(); },
  };
};

/* ======================= ndbi — барилгажилтын индекс, хөрсний андуурал ======================= */
const BUK = [["urban", "Хот ба захын хороолол"], ["rural", "Тосгон ба тариалангийн бүс"], ["mixed", "Холимог газар (ой, тариалан, хот)"]];
const BUM = [["ndbi", "NDBI > t (дангаар)"], ["bu", "NDBI − NDVI > t (BU)"], ["and", "NDBI > t ба NDVI < v"], ["bsi", "NDBI > t, NDVI < v, BSI < b"]];
const BGRP = [["Барилга", "#dc2626", ["urban", "asphalt"]], ["Хөрс", "#92400e", ["soil", "sand"]], ["Хагд", "#d4a017", ["drygrass"]],
  ["Ургамал", "#16a34a", ["grass", "crop", "broadleaf", "conifer", "wetland", "shrub"]]];
const BCN = { urban: "Барилга", asphalt: "Асфальт", soil: "Нүцгэн хөрс", drygrass: "Хагд өвс", grass: "Ногоон өвс", crop: "Тариалан", broadleaf: "Навчит мод", conifer: "Шилмүүст",
  water: "Ус", wetland: "Намаг", sand: "Элс" };
M.ndbi = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), log: [] }, SC = new Map(), MK = BUM.map((m) => m[0]), KK = BUK.map((m) => m[0]);
  let lc = null, S = null, D = null, sc = null, NB = null, NV = null, BS = null, tr = null, pr = null, A = null, conf = {}, aP = 0, aT = 0;
  function build() {
    lc = landcover(hash(st.seed, "ndbi"), { kind: P.kind, w: GW, h: GH }); tr = maskOf(lc.cover, lc.cls, ["urban", "asphalt"]);
    const g = relief(st.seed, "plain", 24, maskOf(lc.cover, lc.cls, ["water"]), 3);
    if (!S) { S = stage(X, K, G, { g, hx: 4, board: "Барилгажилтын индекс", tag: "Хот, захын бүс — хиймэл дагуулын зураг наасан гадарга" }); D = deco(G, S.T); } else S.set(g);
    D.city(lc.cover, [lc.cls.indexOf("urban")], hash(st.seed, 3)); D.trees(lc.cover, [lc.cls.indexOf("broadleaf")], [lc.cls.indexOf("conifer")], hash(st.seed, 4)); SC.clear(); date();
  }
  function date() {
    const key = st.seed + "|" + P.kind + "|" + P.doy; sc = SC.get(key);
    if (!sc) { sc = scene(hash(st.seed, "ndbi", +P.doy), { w: GW, h: GH, cover: lc.cover, cls: lc.cls, doy: +P.doy, noise: 0.01 }); SC.set(key, sc); if (SC.size > 6) SC.delete(SC.keys().next().value); }
    NB = idx.ndbi(sc); NV = idx.ndvi(sc); BS = bsiOf(sc); calc(); S.scan();
  }
  function calc() {
    const t = +P.t, v = +P.v, b = +P.b, m = P.meth; pr = new Uint8Array(NPX); let n = 0, m0 = 0;
    for (let k = 0; k < NPX; k++) { const y = m === "bu" ? NB[k] - NV[k] > t : NB[k] > t && (m === "ndbi" || NV[k] < v) && (m !== "bsi" || BS[k] < b); if (y) { pr[k] = 1; n++; } m0 += tr[k]; }
    A = accuracy(tr, pr, 2); aP = n * PXA; aT = m0 * PXA; conf = {};
    lc.cls.forEach((c, q) => { let a = 0, p = 0; for (let k = 0; k < NPX; k++) if (lc.cover[k] === q) { a++; p += pr[k]; } if (a) conf[c] = p / a; });
    scatter(); paint(); board();
  }
  function scatter() {
    const R = rx(hash(st.seed, 9));
    BGRP.forEach(([, , set], q) => { const ids = set.map((c) => lc.cls.indexOf(c)).filter((x) => x >= 0), all = []; for (let k = 0; k < NPX; k++) if (ids.includes(lc.cover[k])) all.push(k);
      const pts = [], sp = Math.max(1, Math.floor(all.length / 90)); for (let x = R.int(0, sp - 1); x < all.length && pts.length < 90; x += sp) pts.push([+NV[all[x]].toFixed(3), +NB[all[x]].toFixed(3)]);
      X.plotSet(q, pts); });
    const bu = P.meth === "bu"; X.plotSet(4, bu ? Array.from({ length: 25 }, (_, q) => { const x = -0.25 + q * 0.05; return [+x.toFixed(2), +(x + +P.t).toFixed(3)]; }) : []);
    X.chartCfg({ lines: bu ? [] : [{ y: +P.t, n: "NDBI = t", c: "#e11d48" }].concat(P.meth === "ndbi" ? [] : [{ x: +P.v, n: "NDVI = v", c: "#0f766e" }]) });
  }
  function paint() {
    const v = P.view, ic = icol("div"), tc = comp(sc, "tc");
    S.paint(v === "ndbi" ? (k) => ic(-NB[k] * 2) : v === "tc" || v === "sw" || v === "fc" ? comp(sc, v) :
      (k) => (tr[k] ? (pr[k] ? [220, 38, 38] : [124, 58, 237]) : pr[k] ? [245, 158, 11] : mix3(tc(k), [240, 240, 240], 0.5)));
  }
  const soilC = () => { const a = ["soil", "sand"].filter((c) => conf[c] != null); return a.length ? a.reduce((s, c) => s + conf[c], 0) / a.length : NaN; };
  const errE = () => (aT > 0 ? (aP / aT - 1) * 100 : NaN);
  function board() {
    S.draw((c, Wc) => {
      bHead(c, Wc, `${BUM[MK.indexOf(P.meth)][1]} — ${dTxt(+P.doy)}`, "Барилгажсан талбайн нарийвчлал");
      const tc = comp(sc, "tc"); px((k) => (tr[k] ? (pr[k] ? [220, 38, 38] : [124, 58, 237]) : pr[k] ? [245, 158, 11] : mix3(tc(k), [240, 240, 240], 0.5)));
      bMap(c, 18, 64, 540, 324, "Ангилал ба лавлах барилгажилт");
      bKeys(c, 18, 414, 540, [["Зөв барилга", "#dc2626"], ["Алдсан барилга", "#7c3aed"], ["Хуурамч барилга (хөрс, хагд…)", "#f59e0b"], ["Бусад газар", "#cbd5e1"]], 2, 18);
      tx(c, "NDBI = (SWIR1 − NIR)/(SWIR1 + NIR) · BU = NDBI − NDVI", 18, 490, { s: 19, w: 800, c: "#0f172a", max: 540 });
      tx(c, "BSI = ((SWIR1 + R) − (NIR + B)) / ((SWIR1 + R) + (NIR + B))", 18, 524, { s: 18, w: 600, c: "#475569", max: 540 });
      const e = errE(), sc0 = soilC();
      bStat(c, 584, 80, 420, [["Нийт нарийвчлал (OA) · κ", `${pc(A.oa)} % · ${nf(A.kappa, 2)}`], ["Барилга: UA / PA", `${pc(A.ua[1], 0)} / ${pc(A.pa[1], 0)} %`],
        ["Барилгажсан (анг. / лавл.)", `${nf(aP, 2)} / ${nf(aT, 2)} км²`], ["Талбайн алдаа", sgn(e, 1) + " %", Math.abs(e) <= 10 ? "#15803d" : "#b91c1c"],
        ["Хөрсийг барилга гэсэн", pc(sc0, 0) + " %", sc0 <= 0.15 ? "#15803d" : "#b91c1c"]], 19);
      tx(c, "Бүрхэвч тус бүрээс «барилга» гэж ангилсан хувь", 584, 340, { s: 17, w: 800, c: "#334155", max: 424 });
      const list = lc.cls.filter((q) => conf[q] != null && q !== "water" && q !== "wetland").slice(0, 7).map((q) => [BCN[q] || q, conf[q] * 100, q === "urban" || q === "asphalt" ? "#dc2626" : "#f59e0b",
        nf(conf[q] * 100, 0) + " %"]);
      kbars(c, 584, 356, 424, 212, list, { max: 100, s: 17 });
    });
  }
  function score() {
    const Lg = st.log, nd = Lg.filter((r) => r[1] === 0), cb = Lg.filter((r) => r[1] > 0), kN = nd.reduce((m, r) => Math.max(m, r[7]), -1), kC = cb.reduce((m, r) => Math.max(m, r[7]), -1);
    const byK = new Map(); for (const r of Lg) { if (!byK.has(r[0])) byK.set(r[0], new Set()); byK.get(r[0]).add(r[5]); }
    const span = Math.max(0, ...[...byK.values()].map((s) => Math.max(...s) - Math.min(...s)));
    const c1 = nd.length > 0, c2 = cb.length > 0 && (kC >= kN + 0.08 || kC >= 0.8), c3 = Lg.some((r) => r[8] <= 0.15 && r[11] >= 0.7), c4 = span >= 60, c5 = Lg.some((r) => r[10] > 0 && Math.abs(r[9] / r[10] - 1) <= 0.1);
    const s0 = c1 * 15 + c2 * 25 + c3 * 20 + c4 * 20 + c5 * 20;
    X.result(`<b>Дүгнэлт — ${s0}/100</b><br>${ok(c1)} Зөвхөн NDBI-ээр ангилж бүртгэсэн (15): хамгийн сайн κ = ${nf(kN, 3)}<br>` +
      `${ok(c2)} NDVI/BSI-тэй хослуулж каппаг ≥ 0.08-аар сайжруулсан эсвэл κ ≥ 0.80 (25): хослолын κ = ${nf(kC, 3)}<br>` +
      `${ok(c3)} Нүцгэн хөрсний андуурлыг ≤ 15 % болгож, барилгын PA ≥ 70 % хадгалсан (20)<br>${ok(c4)} Ижил газрыг ≥ 60 хоногийн зайтай 2 улиралд харьцуулсан (20)<br>` +
      `${ok(c5)} Барилгажсан талбайн алдаа ≤ 10 % (20)<br>Лавлах (сургалтын жишиг): NDBI — барилга ≈ 0.14, асфальт ≈ 0.13, нүцгэн хөрс ≈ 0.18, хагд ≈ 0.12, зуны ногоон өвс ≈ −0.15; ` +
      "NDVI — хөрс ≈ 0.19, барилга ≈ 0.10; BSI — хөрс ≈ 0.21, барилга ≈ 0.13. Хөрс SWIR1-д барилгаас ч их ойлттой тул NDBI дангаараа хөрсийг барилга гэж андуурна.");
    X.step(5);
  }
  return {
    title: "NDBI: барилгажсан талбайг ялгах, NDVI ба BSI-тэй хослуулах",
    goal: "SWIR1 ба ойрын ИУ-аар <b>барилгажилтын индекс (NDBI)</b> тооцож, барилгажсан талбайг ялгах; нүцгэн хөрс, хагд өвсийг барилга гэж <b>андуурах</b> алдааг хэмжих; " +
      "<b>NDVI</b>, <b>BSI</b>-тэй хослуулж, улирлыг сонгож хотын барилгажсан талбайн <b>нарийвчлал</b>-ыг (UA, PA, κ, талбай) сайжруулах.",
    kit: ["Олон сувгийн зураг 120 × 72 (30 м)", "SWIR1 (B6), ойрын ИУ (B5), улаан (B4), хөх (B2)", "NDBI, NDVI, BSI индекс", "Шинжийн орон зай NDVI – NDBI (график)", "Лавлах барилгажилтын маск",
      "Хотын 3D загвар (барилга, мод)"],
    theory: "<b>NDBI</b> (Жа нар, 2003) = (SWIR1 − NIR)/(SWIR1 + NIR): бетон, асфальт, дээвэр SWIR1-д ойрын ИУ-аас их ойлттой (> 0), ургамал эсрэгээрээ (< 0).<br>" +
      "<b>Асуудал:</b> нүцгэн хөрс, хагд өвс, хавар хагалсан тариалан ч SWIR1-д тод тул NDBI > 0 — хөрс барилгаас ч их утгатай байж болно.<br>" +
      "<b>Хослол:</b> BU = NDBI − NDVI (ургамлыг хасна); NDBI > t ба NDVI < v (хоёр босго); <b>BSI</b> = ((SWIR1 + R) − (NIR + B))/((SWIR1 + R) + (NIR + B)) — нүцгэн хөрс хамгийн өндөр " +
      "тул BSI < b нөхцөлөөр хөрсийг хасна.<br><b>Улирал:</b> зун ургамал ногоон үед NDVI ялгаа хамгийн их; хавар, намар хагдарсан өвс барилгатай төстэй болно.<br>" +
      "<b>Нарийвчлал:</b> UA (хэрэглэгчийн) — «барилга» гэсэн пикселийн хэд нь үнэхээр барилга; PA (үйлдвэрлэгчийн) — бодит барилгын хэдийг олсон. Утгууд — сургалтын (синтетик).",
    safety: "Компьютерийн ажил. Хотын хээрийн шалгалтад замын хөдөлгөөн, барилгын талбайн аюулаас болгоомжил, хувийн эзэмшилд зөвшөөрөлгүй бүү нэвтэр. " +
      "Барилгажсан талбайн тоог газрын зохион байгуулалтын шийдвэрт ашиглахаас өмнө өндөр нягтралын зураг, кадастрын өгөгдлөөр баталгаажуул.",
    steps: ["SWIR1-NIR-R ба байгалийн өнгийн зургаас барилга, хөрс, ургамлыг танина.", "«NDBI > t» аргаар босгыг тааруулж, «Хэмжилт бүртгэх».",
      "Шинжийн орон зайн (NDVI – NDBI) график дээр хөрс ба барилгын давхцлыг харж, хослол (BU, NDBI ба NDVI, + BSI) аргыг туршина.", "Нүцгэн хөрсний андуурлыг ≤ 15 % болгох босгыг олж бүртгэнэ.",
      "Огноог (улирлыг) сольж, ижил газрыг дахин бүртгэнэ.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "kind", n: "Газар", opts: BUK, v: "urban" },
      { k: "meth", n: "Арга", opts: BUM, v: "ndbi" },
      { k: "t", n: "Босго t (NDBI эсвэл BU)", min: -0.3, max: 0.4, step: 0.01, v: 0.05 },
      { k: "v", n: "NDVI-ийн дээд хязгаар v", min: 0, max: 0.6, step: 0.02, v: 0.3 },
      { k: "b", n: "BSI-ийн дээд хязгаар b", min: -0.1, max: 0.4, step: 0.01, v: 0.2 },
      { k: "doy", n: "Зургийн огноо (жилийн өдөр)", min: 110, max: 290, step: 10, v: 200 },
      { k: "view", n: "Гадаргын зураг", opts: [["tc", "Байгалийн өнгө"], ["sw", "SWIR1-NIR-R нийлмэл"], ["ndbi", "NDBI-ийн зураг"], ["res", "Ангиллын үр дүн"]], v: "sw" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "NDVI", y: "NDBI", type: "scatter", xr: [-0.3, 1], yr: [-0.6, 0.45], series: BGRP.map(([n, c]) => ({ n, c })).concat([{ n: "BU", c: "#e11d48" }]) },
    cols: ["Газар", "Арга", "t", "v", "b", "Огноо", "OA, %", "κ", "Хөрс→барилга, %", "Талбай, км²", "Лавлах, км²"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); vis(); build(); },
    onParam(k) {
      if (k === "kind") { build(); X.step(0); } else if (k === "doy") { date(); X.step(4); } else if (k === "view") { paint(); X.step(0); }
      else { if (k === "meth") vis(); calc(); X.step(k === "meth" ? 2 : 1); }
    },
    onAction(k) {
      if (k === "rec") { const e = errE(), s0 = soilC(), mi = MK.indexOf(P.meth);
        X.row([BUK[KK.indexOf(P.kind)][1].split(" ")[0], ["NDBI", "BU", "NDBI+NDVI", "+BSI"][mi], nf(+P.t, 2), mi >= 2 ? nf(+P.v, 2) : "—", mi === 3 ? nf(+P.b, 2) : "—", dSh(+P.doy),
          pc(A.oa), nf(A.kappa, 3), pc(s0, 0), nf(aP, 3), nf(aT, 3)]);
        st.log.push([KK.indexOf(P.kind), mi, +P.t, +P.v, +P.b, +P.doy, +(A.oa || 0).toFixed(4), +(Number.isFinite(A.kappa) ? A.kappa : 0).toFixed(4), +(Number.isFinite(s0) ? s0 : 1).toFixed(4),
          +aP.toFixed(4), +aT.toFixed(4), +(Number.isFinite(A.pa[1]) ? A.pa[1] : 0).toFixed(4)]);
        if (st.log.length > 60) st.log.shift(); X.step(s0 <= 0.15 ? 3 : 1); X.note(`Бүртгэв: κ = ${nf(A.kappa, 3)}, хөрсний андуурал ${pc(s0, 0)} %${Number.isFinite(e) ? `, талбайн алдаа ${sgn(e, 1)} %` : ""}`); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Нийт нарийвчлал (OA)", pc(A?.oa), "%"], ["Каппа (κ)", nf(A?.kappa, 3)], ["Барилга: UA", pc(A?.ua[1]), "%"], ["Барилга: PA", pc(A?.pa[1]), "%"],
      ["Барилгажсан талбай", nf(aP, 3), "км²"], ["Лавлах талбай", nf(aT, 3), "км²"], ["Хөрсийг барилга гэсэн", pc(soilC()), "%"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = keepLog(s.log, 60, (r) => (r.length >= 12 ? [Math.round(num(r[0], 0, 2, 0)), Math.round(num(r[1], 0, 3, 0)), num(r[2], -1, 1, 0), num(r[3], -1, 1, 0), num(r[4], -1, 1, 0),
        num(r[5], 1, 366, 200), num(r[6], 0, 1, 0), num(r[7], -1, 1, 0), num(r[8], 0, 1, 1), num(r[9], 0, 20, 0), num(r[10], 0, 20, 0), num(r[11], 0, 1, 0)] : null));
      vis(); if (sd !== st.seed) { st.seed = sd; build(); } else if (lc) calc();
    },
    dispose() { SC.clear(); },
  };
  function vis() { X.paramVis("v", P.meth === "and" || P.meth === "bsi"); X.paramVis("b", P.meth === "bsi"); }
};

/* ======================= landuse — бүрхэвч → ашиглалт (орон зайн дүрэм) ======================= */
const LUC = ["urban", "asphalt", "crop", "soil", "grass", "drygrass", "broadleaf", "conifer", "water"];
const LUN = [["Суурьшил", "#dc2626"], ["Зам, тээвэр", "#334155"], ["Тариалан", "#eab308"], ["Бэлчээр", "#a3c76a"], ["Ногоон байгууламж", "#22c55e"], ["Ой", "#166534"], ["Усан сан", "#2563eb"],
  ["Барилгын талбай", "#f97316"]];
const LUD = [0, 1, 2, 3, 3, 3, 5, 5, 6]; // бүрхэвч → ашиглалт, дүрэмгүй шууд хөрвүүлэлт
const LURGB = LUN.map((q) => h2r(q[1])), N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// luWorld — ашиглалт (хот, гудамж, зам, тариалангийн талбай, бэлчээр, ой, гол, нуур, барилгын талбай) ба түүний бүрхэвч
function luWorld(seed) {
  const N = noise(hash(seed, "lu")), R = rx(hash(seed, "lu", 1)), use = new Uint8Array(NPX), cov = new Uint8Array(NPX), C = (s) => LUC.indexOf(s);
  const put = (i, j, u, c) => { i = Math.round(i); j = Math.round(j); if (i >= 0 && j >= 0 && i < GW && j < GH) { const k = j * GW + i; use[k] = u; cov[k] = C(c); } };
  const fb = (i, j, f, s = 0) => N.fbm(i / GW * f + s, j / GH * f - s, { oct: 4 });
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) put(i, j, 3, fb(i, j, 3) > 0.1 ? "drygrass" : "grass");
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (j < GH * (0.3 + 0.06 * N.n2(i / 25, 2)) && i < GW * (0.56 + 0.05 * N.n2(j / 20, 5)) && fb(i, j, 2.5, 3) > -0.2)
    put(i, j, 5, fb(i, j, 4, 7) > 0.05 ? "broadleaf" : "conifer");
  const fy0 = Math.round(GH * 0.4), FX = Math.floor(GW * 0.36), fw = 9, fh = 7;
  for (let j = fy0 - 1; j < GH - 1; j++) for (let i = 1; i <= FX + 1; i++) put(i, j, 3, "grass");
  for (let y = fy0; y + fh <= GH - 2; y += fh + 1) for (let x = 2; x + fw <= FX; x += fw + 1) { const c = R.pick(["crop", "crop", "soil", "soil", "drygrass"]);
    for (let j = y; j < y + fh; j++) for (let i = x; i < x + fw; i++) put(i, j, 2, c); }
  const ph = R() * 6.28; for (let j = 0; j < GH; j++) { const cx = GW * (0.47 + 0.04 * Math.sin(j / GH * 5 + ph)); for (let i = Math.floor(cx - 1.3); i <= cx + 1.3; i++) put(i, j, 6, "water"); }
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (Math.hypot((i - GW * 0.2) / 4.5, (j - GH * 0.17) / 3.5) * (1 + 0.2 * N.n2(i / 6, j / 6)) < 1) put(i, j, 6, "water");
  const ux = GW * 0.73, uy = GH * 0.45, ur = GW * 0.15, inTown = (i, j) => Math.hypot((i - ux) / ur, (j - uy) / (ur * 0.85)) * (1 + 0.12 * N.n2(i / 12, j / 12)) < 1;
  const sx = Math.round(ux) % 7, sy = Math.round(uy) % 7;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (inTown(i, j)) { if (i % 7 === sx || j % 7 === sy) put(i, j, 1, "asphalt"); else put(i, j, 0, "urban"); }
  for (let q = 0; q < 2; q++) { const a = R() * 6.28, r0 = ur * (0.2 + 0.3 * R()), px0 = ux + Math.cos(a) * r0, py0 = uy + Math.sin(a) * r0 * 0.85, rr = 2.5 + 1.2 * R(), c = q ? "broadleaf" : "grass";
    for (let j = Math.floor(py0 - rr); j <= py0 + rr; j++) for (let i = Math.floor(px0 - rr); i <= px0 + rr; i++) if (Math.hypot(i - px0, j - py0) <= rr && cov[j * GW + i] === C("urban")) put(i, j, 4, c); }
  for (let q = 0; q < 3; q++) { const a = 2.1 * q + R() * 1.4; let r0 = 0.5; while (r0 < 2 && inTown(ux + Math.cos(a) * ur * r0, uy + Math.sin(a) * ur * 0.85 * r0)) r0 += 0.02;
    const cx = ux + Math.cos(a) * (ur * r0 + 3.2), cy = uy + Math.sin(a) * (ur * 0.85 * r0 + 3.2), w = R.int(4, 5), h = R.int(4, 5);
    for (let j = Math.round(cy - h / 2); j < Math.round(cy - h / 2) + h; j++) for (let i = Math.round(cx - w / 2); i < Math.round(cx - w / 2) + w; i++)
      if (i >= 0 && j >= 0 && i < GW && j < GH && use[j * GW + i] === 3) put(i, j, 7, "soil"); }
  const jH = Math.round(GH * 0.72), iV = Math.round(GW * 0.93);
  for (let i = FX + 2; i < GW; i++) put(i, jH + Math.round(1.2 * N.n2(i / 30, 5)), 1, "asphalt");
  for (let j = 0; j < GH; j++) put(iV + Math.round(1.2 * N.n2(j / 30, 8)), j, 1, "asphalt");
  for (let i = 1; i <= FX + 2; i++) put(i, fy0 - 3, 1, "soil");
  for (let j = fy0 - 3; j < jH - 1; j++) put(FX + 2, j, 1, "soil");
  return { use, cov };
}
// majority — 3 × 3 мажоритар шүүлтүүр (дийлэнх ≥ 5 бол солино)
function majority(cv, nc) {
  const o = new Uint8Array(NPX), h = new Uint8Array(nc);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { h.fill(0);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) h[cv[clamp(j + dj, 0, GH - 1) * GW + clamp(i + di, 0, GW - 1)]]++;
    const k = j * GW + i; let b = cv[k]; for (let c = 0; c < nc; c++) if (h[c] > h[b]) b = c; o[k] = h[b] >= 5 ? b : cv[k]; }
  return o;
}
// luRules — бүрхэвчийн холбоост бүрэлдэхүүн (8 хөрш) бүрд: R1 зам (өргөн), R4 барилгын талбай (суурьшил хүртэлх зай), R2 тариалан (тэгш өнцөгт), R3 ногоон байгууламж (хүрээлэл)
function luRules(cv, o) {
  const pred = new Uint8Array(NPX); for (let k = 0; k < NPX; k++) pred[k] = LUD[cv[k]];
  if (!o.r1 && !o.r2 && !o.r3 && !o.r4) return pred;
  const lab = new Int32Array(NPX).fill(-1), Q = new Int32Array(NPX), comps = [], C = (s) => LUC.indexOf(s);
  for (let s0 = 0; s0 < NPX; s0++) { if (lab[s0] >= 0) continue; const c = cv[s0], id = comps.length; let h = 0, t = 0, i0 = GW, i1 = 0, j0 = GH, j1 = 0; Q[t++] = s0; lab[s0] = id;
    while (h < t) { const k = Q[h++], i = k % GW, j = (k / GW) | 0; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const x = i + di, y = j + dj; if ((di || dj) && x >= 0 && y >= 0 && x < GW && y < GH) { const q = y * GW + x;
        if (lab[q] < 0 && cv[q] === c) { lab[q] = id; Q[t++] = q; } } } }
    comps.push({ c, n: t, px: Q.slice(0, t), rect: t / ((i1 - i0 + 1) * (j1 - j0 + 1)) }); }
  const din = {}; for (const c of [C("soil"), C("asphalt")]) { const m = new Uint8Array(NPX); for (let k = 0; k < NPX; k++) m[k] = cv[k] !== c ? 1 : 0; din[c] = edt(m, GW, GH, CELL).a; }
  // суурьшил = барилга + түүний дэргэдэх гудамж (хотоос гадуурх хурдны замыг тооцохгүй)
  const um = new Uint8Array(NPX); for (let k = 0; k < NPX; k++) um[k] = cv[k] === 0 ? 1 : 0; const du = edt(um, GW, GH, CELL).a, isU = (q) => cv[q] === 0 || (cv[q] === 1 && du[q] <= CELL * 1.5);
  for (const cp of comps) { const c = LUC[cp.c]; let u = -1;
    if (o.r1 && (c === "soil" || c === "asphalt") && cp.n >= 12) { let m = 0; for (const k of cp.px) m = Math.max(m, din[cp.c][k]); if (2 * m - CELL <= o.wmax) u = 1; }
    if (u < 0 && o.r4 && c === "soil") { let m = Infinity; for (const k of cp.px) m = Math.min(m, du[k]); if (m <= o.dcon) u = 7; }
    if (u < 0 && o.r2 && (c === "crop" || c === "soil" || c === "drygrass") && cp.n >= 30 && cp.rect >= o.rect) u = 2;
    if (u < 0 && o.r3 && (c === "grass" || c === "broadleaf")) { let a = 0, b = 0;
      for (const k of cp.px) { const i = k % GW, j = (k / GW) | 0; for (const [di, dj] of N4) { const x = i + di, y = j + dj; if (x < 0 || y < 0 || x >= GW || y >= GH) continue; const q = y * GW + x;
        if (lab[q] === lab[k]) continue; b++; if (isU(q)) a++; } }
      if (b && a / b * 100 >= o.encl) u = 4; }
    if (u >= 0) for (const k of cp.px) pred[k] = u; }
  return pred;
}
M.landuse = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), log: [] }, RN = ["R1 зам (өргөн)", "R2 тариалан (хэлбэр)", "R3 ногоон байгууламж", "R4 барилгын талбай"];
  let W = null, S = null, D = null, sc = null, cl = null, cv = null, pr = null, A = null;
  const opts = () => ({ r1: !!P.r1, r2: !!P.r2, r3: !!P.r3, r4: !!P.r4, wmax: +P.wmax, rect: +P.rect, encl: +P.encl, dcon: +P.dcon });
  function build() {
    W = luWorld(st.seed); cl = null; sc = scene(hash(st.seed, "lus"), { w: GW, h: GH, cover: W.cov, cls: LUC, doy: 200, noise: 0.035 });
    const g = relief(st.seed, "plain", 22, Uint8Array.from(W.cov, (c) => (c === 8 ? 1 : 0)), 3);
    if (!S) { S = stage(X, K, G, { g, hx: 4, board: "Газрын ашиглалтын ангилал", tag: "Хот, тариалан, бэлчээр — хиймэл дагуулын зураг наасан гадарга" }); D = deco(G, S.T); } else S.set(g);
    D.city(W.cov, [0], hash(st.seed, 3)); D.trees(W.cov, [6], [7], hash(st.seed, 4)); source(); S.scan();
  }
  function classified() {
    const R = rx(hash(st.seed, "lus", 1)), smp = {};
    LUC.forEach((c, q) => { const all = []; for (let k = 0; k < NPX; k++) if (W.cov[k] === q) all.push(k); R.shuffle(all); if (all.length) smp[c] = all.slice(0, 25).map((k) => [k % GW, (k / GW) | 0]); });
    const p = cls.mindist(sc, smp), o = new Uint8Array(NPX); for (let k = 0; k < NPX; k++) o[k] = Math.max(0, LUC.indexOf(p.names[p[k]])); return o;
  }
  function source() { if (P.src === "cls") { cl ||= classified(); cv = cl; } else cv = W.cov; if (P.maj) cv = majority(cv, LUC.length); run(); }
  function run() { pr = luRules(cv, opts()); A = accuracy(W.use, pr, 8); paint(); board(); }
  function paint() {
    const v = P.view;
    S.paint(v === "tc" ? comp(sc, "tc") : v === "cov" ? (k) => crgb(LUC[cv[k]]) : v === "truth" ? (k) => LURGB[W.use[k]]
      : v === "err" ? (k) => (pr[k] === W.use[k] ? mix3(LURGB[pr[k]], [240, 240, 240], 0.7) : [220, 38, 38]) : (k) => LURGB[pr[k]]);
  }
  const PA = (u) => A?.pa?.[u];
  function board() {
    S.draw((c, Wc) => {
      bHead(c, Wc, `Ашиглалт: ${[P.r1, P.r2, P.r3, P.r4].filter(Boolean).length}/4 дүрэм · ${P.src === "cls" ? "ангилсан бүрхэвч" : "лавлах бүрхэвч"}${P.maj ? " + мажоритар" : ""}`, "OA, каппа, PA");
      px((k) => LURGB[pr[k]]); bMap(c, 18, 64, 540, 324, "Ашиглалтын ангилал (орон зайн дүрмээр)");
      bKeys(c, 18, 412, 540, LUN, 3, 16);
      const o = opts(); [`${ok(o.r1)} ${RN[0]} ≤ ${nf(o.wmax, 0)} м`, `${ok(o.r2)} ${RN[1]} ≥ ${nf(o.rect, 2)}`, `${ok(o.r3)} ${RN[2]} ≥ ${nf(o.encl, 0)} %`, `${ok(o.r4)} ${RN[3]} ≤ ${nf(o.dcon, 0)} м`]
        .forEach((t, q) => tx(c, t, 18 + (q % 2) * 272, 500 + Math.floor(q / 2) * 32, { s: 17, w: 700, c: "#334155", max: 264 }));
      bStat(c, 584, 80, 420, [["Нийт нарийвчлал (OA)", pc(A.oa) + " %"], ["Каппа (κ)", nf(A.kappa, 3)]], 20);
      tx(c, "Ангилал тус бүрийн үйлдвэрлэгчийн нарийвчлал (PA)", 584, 158, { s: 17, w: 800, c: "#334155", max: 424 });
      kbars(c, 584, 174, 424, 392, LUN.map(([n, col], u) => [n, Number.isFinite(PA(u)) ? PA(u) * 100 : 0, col, Number.isFinite(PA(u)) ? nf(PA(u) * 100, 0) + " %" : "—"]), { max: 100, s: 17, lw: 0.42 });
    });
  }
  function score() {
    const Lg = st.log, base = (r) => !r[2] && !r[3] && !r[4] && !r[5], mx = (q) => Lg.reduce((m, r) => Math.max(m, r[q]), 0), b0 = Lg.find(base);
    const c1 = !!b0, c2 = mx(12) >= 0.9, c3 = mx(13) >= 0.9, c4 = Lg.some((r) => r[14] >= 0.8 && r[15] >= 0.8), c5 = Lg.some((r) => r[0] === 1 && r[10] >= 0.83);
    const bst = Lg.reduce((m, r) => (!m || r[11] > m[11] ? r : m), null), s0 = c1 * 15 + c2 * 20 + c3 * 20 + c4 * 20 + c5 * 25;
    X.result(`<b>Дүгнэлт — ${s0}/100</b><br>${ok(c1)} Дүрэмгүй шууд хөрвүүлэлтийг (суурь) бүртгэсэн (15)${b0 ? `: OA ${pc(b0[10])} %, κ ${nf(b0[11], 3)}` : ""}<br>` +
      `${ok(c2)} Зам, тээврийн PA ≥ 90 % (шороон зам — нарийн, урт хэлбэр) (20): ${pc(mx(12), 0)} %<br>` +
      `${ok(c3)} Тариалангийн PA ≥ 90 % (уриншийн хөрс, хадлангийн хагд — тэгш өнцөгт талбай) (20): ${pc(mx(13), 0)} %<br>` +
      `${ok(c4)} Ногоон байгууламж ба барилгын талбайн PA ≥ 80 % (хотын орчин, зай) (20)<br>${ok(c5)} Ангилсан (алдаатай) бүрхэвчээс дүрэм, шүүлтүүрээр OA ≥ 83 % (25)<br>` +
      `Хамгийн сайн: OA ${pc(bst?.[10])} %, κ ${nf(bst?.[11], 3)}. Лавлах: ижил «нүцгэн хөрс» бүрхэвч зам, уриш, барилгын талбай гэсэн 3 өөр ашиглалт байж болно — хэлбэр, хэмжээ, орчин л ялгана; ` +
      "мажоритар шүүлтүүр давс-перец маягийн алдааг арилгах боловч 1 пикселийн нарийн замыг устгадаг.");
    X.step(5);
  }
  return {
    title: "Газрын бүрхэвчээс ашиглалт руу: орон зайн дүрмээр ангилах",
    goal: "<b>Газрын бүрхэвч</b> (өвс, хөрс, асфальт, мод …) ба <b>газрын ашиглалт</b> (суурьшил, зам, тариалан, бэлчээр, ногоон байгууламж, барилгын талбай)-ын ялгааг ойлгож, " +
      "бүрхэвчийн ангиллыг <b>орон зайн нөхцөл</b> — бүрэлдэхүүний өргөн, тэгш өнцөгт хэлбэр, хотоор хүрээлэгдсэн байдал, суурьшил хүртэлх зай — ашиглан ашиглалтын ангилал болгох; " +
      "дүрэм бүрийн нарийвчлалд үзүүлэх нөлөөг хэмжих.",
    kit: ["Бүрхэвчийн зураг 120 × 72 (30 м): лавлах ба ангилсан (хамгийн ойрын дундаж)", "Холбоост бүрэлдэхүүн (8 хөрш), зайн хувиргалт", "Орон зайн 4 дүрэм, босго", "Мажоритар шүүлтүүр 3 × 3",
      "Лавлах ашиглалтын зураг, алдааны матриц"],
    theory: "<b>Бүрхэвч</b> — гадаргын физик төлөв (зургаас шууд ангилна); <b>ашиглалт</b> — хүний үйл ажиллагаа. Нэг бүрхэвч олон ашиглалттай: нүцгэн хөрс = шороон зам, уриш, барилгын талбай; " +
      "өвс = бэлчээр эсвэл цэцэрлэгт хүрээлэн; хагд = бэлчээр эсвэл хадлан.<br><b>R1 зам:</b> хөрс/асфальтын бүрэлдэхүүний өргөн ≈ 2·max(d) − Δ ≤ W (d — хилээс дотогш зай, Δ = 30 м), ≥ 12 пиксел.<br>" +
      "<b>R2 тариалан:</b> тэгш өнцөгт байдал = талбай / хүрээлсэн тэгш өнцөгт ≥ ρ, ≥ 30 пиксел (2.7 га).<br>" +
      "<b>R3 ногоон байгууламж:</b> өвс, модны бүрэлдэхүүний хилийн хөршийн ≥ E % нь суурьшил (барилга, хотын гудамж). " +
      "<b>R4 барилгын талбай:</b> хөрсний бүрэлдэхүүн суурьшлаас ≤ D м.<br><b>Мажоритар шүүлтүүр:</b> 3 × 3 цонхны дийлэнх (≥ 5) ангиллаар солино. Бодит ажилд ашиглалтыг хээрийн ба кадастрын мэдээллээр шалгадаг. " +
      "Газрын зураг — сургалтын (синтетик) утга.",
    safety: "Компьютерийн ажил. Газрын ашиглалтын хээрийн шалгалтад хувийн эзэмшлийн газар, барилгын талбайд зөвшөөрөлгүй бүү нэвтэр; замын хөдөлгөөнөөс болгоомжил. " +
      "Ашиглалтын зургийг газрын маргаан, татварын шийдвэрт кадастрын өгөгдөлгүйгээр бүү ашигла.",
    steps: ["Бүх дүрмийг унтраасан үед шууд хөрвүүлэлтийг «Хэмжилт бүртгэх» — суурь нарийвчлал.", "R1 замын дүрмийг асааж, өргөний босгоор шороон замыг ялгана.",
      "R2-оор тэгш өнцөгт талбайг (уриш, хадлан) тариалан болгож, R4-өөр хотын захын хөрсийг барилгын талбай болгоно.", "R3-аар хотын доторх өвс, модыг ногоон байгууламж болгож, PA-г шалгана.",
      "«Ангилсан бүрхэвч» дээр давтаж, мажоритар шүүлтүүрийн давуу ба сул талыг харьцуулна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "src", n: "Бүрхэвчийн эх", opts: [["ref", "Лавлах бүрхэвч"], ["cls", "Ангилсан бүрхэвч (алдаатай)"]], v: "ref" },
      { k: "maj", n: "Мажоритар шүүлтүүр 3 × 3", bool: true, v: false },
      { k: "r1", n: "R1: нарийн хөрс, асфальт → зам", bool: true, v: false },
      { k: "r2", n: "R2: тэгш өнцөгт талбай → тариалан", bool: true, v: false },
      { k: "r3", n: "R3: хотоор хүрээлэгдсэн ногоо → ногоон байгууламж", bool: true, v: false },
      { k: "r4", n: "R4: хотын захын хөрс → барилгын талбай", bool: true, v: false },
      { k: "wmax", n: "R1: замын хамгийн их өргөн", u: "м", min: 30, max: 150, step: 15, v: 60 },
      { k: "rect", n: "R2: тэгш өнцөгт байдал ≥", min: 0.5, max: 1, step: 0.05, v: 0.85 },
      { k: "encl", n: "R3: хотоор хүрээлэгдсэн хувь ≥", u: "%", min: 20, max: 90, step: 10, v: 50 },
      { k: "dcon", n: "R4: суурьшил хүртэлх зай ≤", u: "м", min: 30, max: 300, step: 30, v: 120 },
      { k: "view", n: "Гадаргын зураг", opts: [["use", "Ашиглалт (дүрмээр)"], ["cov", "Бүрхэвч"], ["truth", "Лавлах ашиглалт"], ["err", "Алдаа"], ["tc", "Хиймэл дагуулын зураг"]], v: "use" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "all", n: "Бүх дүрмийг асаах", icon: "zap" }, { k: "new", n: "Шинэ газар", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Ашиглалтын ангилал", y: "PA, %", type: "line", yr: [0, 100], series: [] },
    cols: ["Эх", "Маж.", "Дүрэм", "OA, %", "κ", "Зам PA", "Тариа PA", "Ногоон PA", "Барилгын т. PA"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); build(); bars(); },
    onParam(k) {
      if (k === "src" || k === "maj") { source(); X.step(4); } else if (k === "view") paint(); else { run(); X.step(k === "r1" || k === "wmax" ? 1 : k === "r3" || k === "encl" ? 3 : 2); }
      bars();
    },
    onAction(k) {
      if (k === "rec") { const o = opts(), rs = [o.r1, o.r2, o.r3, o.r4].map((b, q) => (b ? "R" + (q + 1) : "")).filter(Boolean).join(" ") || "—", f = (u) => (Number.isFinite(PA(u)) ? PA(u) : 0);
        X.row([P.src === "cls" ? "ангилсан" : "лавлах", P.maj ? "тийм" : "үгүй", rs, pc(A.oa), nf(A.kappa, 3), pc(PA(1), 0), pc(PA(2), 0), pc(PA(4), 0), pc(PA(7), 0)]);
        st.log.push([P.src === "cls" ? 1 : 0, bit(P.maj), bit(o.r1), bit(o.r2), bit(o.r3), bit(o.r4), o.wmax, o.rect, o.encl, o.dcon, +(A.oa || 0).toFixed(4),
          +(Number.isFinite(A.kappa) ? A.kappa : 0).toFixed(4), +f(1).toFixed(4), +f(2).toFixed(4), +f(4).toFixed(4), +f(7).toFixed(4)]);
        if (st.log.length > 60) st.log.shift(); X.step(0); X.note(`Бүртгэв: OA ${pc(A.oa)} %, κ = ${nf(A.kappa, 3)}`); }
      else if (k === "all") { for (const q of ["r1", "r2", "r3", "r4"]) X.setParam(q, true); run(); bars(); X.step(3); }
      else if (k === "new") { st.seed = seed0(); build(); bars(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Бүрхэвчийн эх", P.src === "cls" ? "ангилсан" : "лавлах"], ["Идэвхтэй дүрэм", `${[P.r1, P.r2, P.r3, P.r4].filter(Boolean).length} / 4`], ["Нийт нарийвчлал (OA)", pc(A?.oa), "%"],
      ["Каппа (κ)", nf(A?.kappa, 3)], ["Зам: PA", pc(PA(1)), "%"], ["Тариалан: PA", pc(PA(2)), "%"], ["Ногоон байгууламж: PA", pc(PA(4)), "%"], ["Барилгын талбай: PA", pc(PA(7)), "%"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = keepLog(s.log, 60, (r) => (r.length >= 16 ? r.slice(0, 16).map((v, q) => (q < 6 ? bit(v) : num(v, q < 10 ? 0 : -1, q === 6 || q === 9 ? 1000 : q === 8 ? 100 : 1, 0))) : null));
      if (sd !== st.seed) { st.seed = sd; build(); } else if (W) source(); bars();
    },
    dispose() {},
  };
  function bars() { if (A) X.bars(LUN.map(([n, col], u) => [n.split(" ")[0].replace(",", ""), Number.isFinite(PA(u)) ? +(PA(u) * 100).toFixed(1) : 0, col])); }
};

/* ======================= crop — NDVI-ийн фенологи, ургацын таамаг ======================= */
const CST = [["ok", "Хэвийн"], ["drought", "Ган (усны дутагдал)"], ["pest", "Хортон шавж"], ["late", "Хожуу тариалалт"]], CSK = CST.map((c) => c[0]);
const NF = 12, NCAL = 6, OBS = Array.from({ length: 26 }, (_, q) => 98 + 8 * q); // 8 хоног тутмын зураг (doy 98…298)
const CRC = { soil: [139, 108, 76], crop: [64, 132, 46], straw: [214, 186, 112], stub: [196, 172, 120], grass: [112, 146, 76], dry: [186, 168, 122], road: [168, 150, 120] };
function cropWorld(seed) {
  const R = rx(hash(seed, "crop")), half = () => R.shuffle(["drought", "pest", "late", "ok", "ok", "ok"]), stt = half().concat(half()), F = [];
  for (let q = 0; q < NF; q++) { const col = q % 4, row = (q / 4) | 0, s = stt[q], sow = 140 + R.int(-5, 6) + (s === "late" ? 20 : 0), sos = sow + 16;
    const len = 92 + R.int(-6, 6) - (s === "drought" ? 18 : s === "late" ? 12 : 0), pk = (0.8 + 0.06 * R()) * (s === "drought" ? 0.6 + 0.08 * R() : s === "late" ? 0.88 : 1);
    F.push({ id: q + 1, x0: 4 + col * 29, y0: 3 + row * 23, w: 26, h: 20, s, sow, sos, eos: sos + len, pk, pd: 192 + R.int(0, 22), pf: s === "pest" ? 0.32 + 0.12 * R() : 0, base: 0.15 + 0.03 * R() }); }
  const nd = (f, d) => { const g = 1 / (1 + Math.exp(-(d - f.sos) / 6)) - 1 / (1 + Math.exp(-(d - f.eos) / 7)), p = f.pf ? 1 - f.pf * sstep(f.pd, f.pd + 8, d) * (1 - 0.35 * sstep(f.pd + 10, f.pd + 40, d)) : 1;
    return f.base + (f.pk - f.base) * clamp(g, 0, 1) * p; };
  const cl = OBS.map(() => { const u = R(); return u < 0.55 ? 0 : u < 0.85 ? 0.35 : 0.8; });
  for (const f of F) { let S0 = 0; for (let d = 98; d <= 298; d++) S0 += Math.max(0, nd(f, d) - f.base); f.S = S0; f.y = Math.max(0.2, (0.18 + 0.031 * S0) * (1 + 0.05 * R.g()));
    f.o = OBS.map((d, q) => { const c = R() < cl[q], v = nd(f, d) + 0.015 * R.g(); return c ? [v * (0.15 + 0.45 * R()), R() < 0.8 ? 1 : 0, 1] : [v, 0, 0]; }); }
  const fi = new Int8Array(NPX).fill(-1); for (const f of F) for (let j = f.y0; j < f.y0 + f.h; j++) for (let i = f.x0; i < f.x0 + f.w; i++) fi[j * GW + i] = f.id - 1;
  return { F, nd, cl, fi };
}
// cropProc — талбайн цуваа: шүүлт → өдөр тутмын шугаман интерполяц → 3 удаагийн гулсах дундаж (9 хоног) → SOS, оргил, EOS (далайцын 50 %), ΣNDVI (0.15-аас дээш)
function cropProc(f, filt) {
  let p = f.o.map((o, q) => [OBS[q], o[0], o[1]]); if (filt !== "none") p = p.filter((x) => !x[2]);
  if (filt === "spike") for (let it = 0; it < 2; it++) p = p.filter((x, q, a) => { const nb = [a[q - 1], a[q + 1]].filter(Boolean);
    return !nb.length || x[1] >= 0.75 * nb.reduce((s, y) => s + y[1], 0) / nb.length - 0.02; });
  const n = 201, sm = new Float32Array(n); let q = 0;
  for (let d = 98; d <= 298; d++) { if (!p.length) { sm[d - 98] = 0.15; continue; } while (q < p.length - 2 && p[q + 1][0] <= d) q++; const a = p[q], b = p[Math.min(p.length - 1, q + 1)];
    sm[d - 98] = d <= a[0] || b[0] <= a[0] ? a[1] : d >= b[0] ? b[1] : a[1] + (b[1] - a[1]) * (d - a[0]) / (b[0] - a[0]); }
  for (let it = 0; it < 3; it++) { const c = Float32Array.from(sm); for (let d = 0; d < n; d++) { let s = 0; for (let e = -4; e <= 4; e++) s += c[clamp(d + e, 0, n - 1)]; sm[d] = s / 9; } }
  let base = Infinity, peak = -Infinity, pos = 0; for (let d = 0; d < n; d++) { if (sm[d] < base) base = sm[d]; if (sm[d] > peak) { peak = sm[d]; pos = d; } }
  const th = base + 0.5 * (peak - base); let sos = 0, eos = n - 1, S0 = 0; while (sos < pos && sm[sos] < th) sos++; while (eos > pos && sm[eos] < th) eos--;
  for (let d = 0; d < n; d++) S0 += Math.max(0, sm[d] - 0.15);
  return { p, sm, base, peak, pos: pos + 98, sos: sos + 98, eos: eos + 98, S: S0 };
}
M.crop = (X, K, B, G) => {
  const P = X.p, FL = { none: "шүүлтгүй", qa: "QA үүл", spike: "QA + огцом уналт" }, st = { seed: seed0(), rec: [], fit: 0, play: false, pt: 0 };
  let W = null, S = null, tg = null, cld = null, cur = null, fr = null, PZ = [], yh = [], N = null;
  const NT = G.low ? 12 : 20, PR = { peak: "Оргил NDVI", sum: "ΣNDVI (улирлын нийлбэр)" }, xv = (r) => (P.pred === "peak" ? r.peak : r.S);
  function build() {
    W = cropWorld(st.seed); N = noise(hash(st.seed, "cropn")); const g = relief(st.seed, "plain", 14);
    if (!S) { S = stage(X, K, G, { g, hx: 4, board: "Газар тариалангийн мониторинг", tag: "Улаан буудайн талбайнууд — дарж талбай сонгоно", pick: (i, j) => {
      const q = W.fi[clamp(Math.round(j), 0, GH - 1) * GW + clamp(Math.round(i), 0, GW - 1)]; if (q >= 0) { X.setParam("fld", q + 1); calc(); X.step(0); } } });
      tg = G.trees(NF * NT, { kind: "grass", scale: 0.9 }); cld = G.cloud(5, { at: [0, 0, ZT], spread: 3.6, y: 2.4 }); }
    else S.set(g);
    calc(); S.scan();
  }
  const fld = () => W.F[clamp(Math.round(+P.fld), 1, NF) - 1];
  function regress() {
    const xs = PZ.slice(0, NCAL).map(xv), ys = W.F.slice(0, NCAL).map((f) => f.y), o = BIZ.ols(xs, ys); if (!o || !o.ok) return null;
    const rmse = Math.sqrt(o.resid.reduce((s, e) => s + e * e, 0) / xs.length);
    return { a: o.b[0], b: o.b[1], r2: o.r2, rmse, xs, ys, f: (x) => o.b[0] + o.b[1] * x };
  }
  function calc() {
    PZ = W.F.map((f) => cropProc(f, P.filt)); cur = PZ[fld().id - 1]; fr = st.fit ? regress() : null;
    yh = PZ.map((r) => (fr ? Math.max(0, fr.f(xv(r))) : NaN));
    chart(); scene3(); board();
  }
  function chart() {
    const f = fld(); X.plotSet(0, f.o.map((o, q) => [OBS[q], +o[0].toFixed(3)])); X.plotSet(1, cur.p.map((x) => [x[0], +x[1].toFixed(3)]));
    X.plotSet(2, Array.from({ length: 51 }, (_, q) => [98 + q * 4, +cur.sm[q * 4].toFixed(3)]));
    X.chartCfg({ lines: [{ x: +P.doy, n: "", c: "#94a3b8" }, { x: cur.sos, n: "SOS", c: "#16a34a" }, { x: cur.eos, n: "EOS", c: "#b45309" }] });
  }
  const oi = () => clamp(Math.round((+P.doy - 98) / 8), 0, OBS.length - 1);
  function scene3() {
    const d = +P.doy, q0 = oi(), v = P.view, ic = icol("ndvi"), vir = icol("viridis", 0.6, 2.4), gg = green(d, 135, 255);
    S.paint((k) => { const q = W.fi[k], i = k % GW, j = (k / GW) | 0, tex = 1 + 0.07 * N.fbm(i * 0.11, j * 0.11, { oct: 3 }); let c;
      if (q < 0) { const road = i % 29 === 2 || j % 23 === 1;
        if (v === "ndvi") c = ic(road ? 0.12 : 0.15 + 0.4 * gg); else if (v === "yield") c = road ? [150, 150, 150] : [205, 205, 205]; else c = road ? CRC.road : mix3(CRC.dry, CRC.grass, gg * 0.85); }
      else { const f = W.F[q], nv = W.nd(f, d);
        if (v === "ndvi") c = ic(nv + 0.02 * N.n2(i * 0.7, j * 0.7)); else if (v === "yield") c = Number.isFinite(yh[q]) ? vir(yh[q]) : [160, 160, 160];
        else { const g = clamp((nv - f.base) / (0.85 - f.base), 0, 1), sen = sstep(f.eos - 28, f.eos + 4, d), row = 1 + 0.06 * Math.sin(i * 2.4);
          c = (d > f.eos + 12 ? CRC.stub : mix3(CRC.soil, mix3(CRC.crop, CRC.straw, sen), g)).map((x) => x * row); }
        if (f.o[q0][2] && v !== "yield") c = mix3(c, [246, 248, 250], 0.55 + 0.35 * clamp(0.5 + N.fbm(i * 0.08 + q0, j * 0.08, { oct: 3 }), 0, 1)); }
      return c.map((x) => clamp(Math.round(x * (q < 0 && v !== "yield" ? tex : 1)), 0, 255)); },
    (c, s) => { c.font = FNT(Math.round(5.2 * s), 800); c.textAlign = "center"; c.textBaseline = "middle"; const sel = fld().id;
      for (const f of W.F) { const x = (f.x0 + f.w / 2) * s, y = (f.y0 + f.h / 2) * s; c.lineWidth = 4; c.strokeStyle = "rgba(15,23,42,.8)"; c.strokeText(String(f.id), x, y);
        c.fillStyle = f.id === sel ? "#fde047" : "#ffffff"; c.fillText(String(f.id), x, y); if (f.id === sel) { c.strokeStyle = "#fde047"; c.lineWidth = 3; c.strokeRect(f.x0 * s, f.y0 * s, f.w * s, f.h * s); } } });
    let n = 0; const ga = Math.ceil(Math.sqrt(NT * 26 / 20)), gb = Math.ceil(NT / ga);
    for (const f of W.F) { const nv = W.nd(f, d), g = clamp((nv - f.base) / (0.85 - f.base), 0, 1), sen = sstep(f.eos - 28, f.eos + 4, d), cut = d > f.eos + 12;
      for (let a = 0; a < ga; a++) for (let b = 0; b < gb; b++) { if (n >= NF * NT || a * gb + b >= NT) continue; if (cut || g < 0.08) { tg.hide(n++); continue; }
        const p = S.T.c2w(f.x0 + (a + 0.5) * f.w / ga, f.y0 + (b + 0.5) * f.h / gb); tg.set(n++, p.x, p.y, p.z, 0.25 + 0.9 * g, clamp(sen * 1.2, 0, 1)); } }
    for (; n < NF * NT; n++) tg.hide(n);
    cld.g.visible = W.cl[q0] > 0;
  }
  function board() {
    S.draw((c, Wc) => {
      const f = fld(); bHead(c, Wc, `Талбай ${f.id} · ${dTxt(+P.doy)} · ${FL[P.filt]}`, st.fit ? "Ургацын регресс (сорилын 1–6)" : "«Регресс тооцох» дарна уу");
      const vir = icol("viridis", 0.6, 2.4), ic = icol("ndvi"); px((k) => { const q = W.fi[k]; return q < 0 ? [226, 232, 240] : Number.isFinite(yh[q]) ? vir(yh[q]) : ic(0.2 + 0.6 * clamp(PZ[q].S / 70, 0, 1)); });
      bMap(c, 18, 64, 540, 324, st.fit ? "Ургацын таамаг, т/га (* сорилын — хэмжсэн хаалтанд)" : "Улирлын ΣNDVI (регрессээс өмнө)");
      for (const g of W.F) { const x = 18 + (g.x0 + g.w / 2) * 4.5, y = 64 + (g.y0 + g.h / 2) * 4.5 + 6, cal = g.id <= NCAL, H = "rgba(15,23,42,.85)";
        tx(c, `${g.id}${cal ? "*" : ""}`, x, y - 22, { s: 19, w: 800, c: g.id === f.id ? "#fde047" : "#ffffff", a: "center", halo: H });
        tx(c, st.fit ? nf(yh[g.id - 1], 2) : nf(PZ[g.id - 1].S, 0), x, y, { s: 18, w: 700, c: "#ffffff", a: "center", halo: H });
        if (cal) tx(c, `(${nf(g.y, 2)})`, x, y + 21, { s: 15, w: 600, c: "#fef08a", a: "center", halo: H }); }
      tx(c, "* сорилын талбай — ургацыг хээрт хэмжсэн (т/га, хаалтанд)", 18, 414, { s: 17, w: 600, c: "#334155", max: 540 });
      bStat(c, 18, 450, 540, [["SOS · оргил · EOS", `${dSh(cur.sos)} · ${dSh(cur.pos)} · ${dSh(cur.eos)}`], ["Оргил NDVI · ΣNDVI", `${nf(cur.peak, 2)} · ${nf(cur.S, 1)}`],
        ["Улирлын урт", `${nf(cur.eos - cur.sos, 0)} хоног`]], 18);
      const xr = P.pred === "peak" ? [0.4, 0.95] : [10, 75];
      plot(c, 580, 64, 428, 380, [{ pts: fr ? fr.xs.map((x, q) => [x, fr.ys[q]]) : [], c: "#2563eb", dots: 7, line: false, n: "Сорилын талбай" },
        { pts: fr ? xr.map((x) => [x, fr.f(x)]) : [], c: "#dc2626", w: 3, n: "Регресс" },
        { pts: fr ? PZ.slice(NCAL).map((r, q) => [xv(r), yh[NCAL + q]]) : [], c: "#f59e0b", dots: 6, line: false, n: "Таамаг (7–12)" }],
        { xr, yr: [0.4, 2.6], s: 16, xl: PR[P.pred], yl: "Ургац, т/га" });
      tx(c, fr ? `y = ${nf(fr.a, 3)} + ${nf(fr.b, 4)}·x   R² = ${nf(fr.r2, 3)}   RMSE = ${nf(fr.rmse, 2)} т/га` : "Регресс тооцоогүй", 584, 470, { s: 18, w: 800, c: "#0f172a", max: 424 });
      tx(c, `Сонгосон талбайн таамаг: ${fr ? nf(yh[f.id - 1], 2) + " т/га" : "—"}${f.id <= NCAL ? ` · хэмжсэн ${nf(f.y, 2)} т/га` : ""}`, 584, 504, { s: 17, w: 600, c: "#334155", max: 424 });
      const cq = W.cl[oi()]; tx(c, `Энэ огнооны зураг: ${cq ? "үүлтэй (магадлал " + nf(cq * 100, 0) + " %)" : "цэлмэг"}`, 584, 536, { s: 17, w: 600, c: cq ? "#b45309" : "#15803d", max: 424 });
    });
  }
  function score() {
    const R0 = st.rec, dg = R0.filter((r) => r[1] >= 0), okd = dg.filter((r) => CSK[r[1]] === W.F[r[0] - 1].s).length, pr = R0.filter((r) => r[0] > NCAL && r[8] > 0);
    const mape = pr.length ? pr.reduce((s, r) => s + Math.abs(r[8] / W.F[r[0] - 1].y - 1), 0) / pr.length : NaN;
    const c1 = R0.length >= 6, c2 = R0.some((r) => r[2] > 0), c3 = !!(st.fit && fr && fr.r2 >= 0.7), c4 = dg.length >= 4 && okd / dg.length >= 0.75, c5 = pr.length >= 3 && mape <= 0.12;
    const s0 = c1 * 20 + c2 * 15 + c3 * 20 + c4 * 20 + c5 * 25, tru = W.F.map((f) => `${f.id}: ${CST[CSK.indexOf(f.s)][1].split(" ")[0].toLowerCase()} ${nf(f.y, 2)}`).join("; ");
    X.result(`<b>Дүгнэлт — ${s0}/100</b><br>${ok(c1)} ≥ 6 талбайн фенологийг бүртгэсэн (20): ${R0.length}<br>${ok(c2)} Үүлний шүүлт хэрэглэсэн (15)<br>` +
      `${ok(c3)} Ургацын регресс R² ≥ 0.70 (20): ${nf(fr?.r2, 3)}<br>${ok(c4)} Талбайн төлөвийг ≥ 4 талбайд, ≥ 75 % зөв оношилсон (20): ${okd}/${dg.length}<br>` +
      `${ok(c5)} Таамаглах талбайн (7–12, ≥ 3) ургацын дундаж харьцангуй алдаа ≤ 12 % (25): ${pc(mape)} %<br>Лавлах (бодит төлөв, ургац т/га): ${tru}. ` +
      "Ган — оргил NDVI бага, улирал богино; хортон — оргилын дараа огцом уналт; хожуу тариалалт — SOS 2–3 долоо хоногоор хоцорно.");
    X.step(5);
  }
  const playBtn = () => X.act("play", st.play ? { n: "Зогсоох", icon: "pause" } : { n: "Улирлыг үзүүлэх", icon: "play" });
  return {
    title: "Газар тариалангийн мониторинг: NDVI-ийн фенологи ба ургацын таамаг",
    goal: "12 улаан буудайн талбайн 8 хоног тутмын <b>NDVI цуваа</b>-г үүлнээс шүүж тэгшилж, <b>фенологийн үе</b> (ургалтын эхлэл SOS, оргил, төгсгөл EOS)-ийг тодорхойлох; " +
      "<b>ган, хортон, хожуу тариалалт</b>-ыг муруйн хэлбэрээр таних; сорилын талбайн хэмжсэн ургацаар <b>регресс</b> байгуулж бусад талбайн ургацыг урьдчилан тооцох.",
    kit: ["8 хоног тутмын олон сувгийн зураг (4–10-р сар, 26 огноо)", "Үүлний QA маск", "12 талбай (6 нь сорилын, хээрийн ургацтай)", "NDVI-ийн муруй, тэгшитгэл", "Шугаман регресс (OLS)",
      "Талбайн 3D загвар (ургамал)"],
    theory: "<b>NDVI</b> = (NIR − R)/(NIR + R): ногоон биомасс ихсэх тусам өснө (нүцгэн хөрс ≈ 0.15, өтгөн тариа ≈ 0.85).<br><b>Фенологи:</b> соёолох → бутлах → түрүүлэх (оргил) → боловсрох → хураах. " +
      "SOS/EOS — далайцын 50 %-ийг давах/буух өдөр (босгын арга); ΣNDVI — хөрсний түвшнээс (0.15) дээших NDVI-ийн улирлын нийлбэр (≈ нийт фотосинтез, биомасс).<br>" +
      "<b>Үүл:</b> үүл NDVI-г огцом бууруулна; QA маск нимгэн үүлийг заримдаа алгасдаг тул " +
      "хөршөөсөө огцом доош унасан утгыг (огцом уналт) нэмж шүүнэ, дараа нь шугаман интерполяц + гулсах дундаж (9 хоног).<br>" +
      "<b>Регресс:</b> ургац = a + b·x (x — оргил NDVI эсвэл ΣNDVI), сорилын талбайгаар тохируулна; " +
      "R², RMSE-ээр үнэлнэ. ΣNDVI нь ган ба хортны нөлөөг оргилоос илүү бүрэн тусгадаг.<br>Ургац, цуваа — сургалтын утга (улаан буудайн ургац ≈ 1–2 т/га).",
    safety: "Компьютерийн ажил. Хээрийн сорил (ургац тайрах, дээж авах)-д тариалангийн техник, комбайн ажиллаж буй талбайд бүү ор; пестицид цацсан талбайд хамгаалах хувцас, бээлий өмс. " +
      "Ургацын таамгийг даатгал, худалдааны шийдвэрт хээрийн хэмжилтгүйгээр бүү ашигла.",
    steps: ["Гадарга дээр дарж (эсвэл гулсуураар) талбай сонгож, NDVI цуваа ба үүлтэй огноог харна.", "QA ба огцом уналтын шүүлт асааж, тэгшилсэн муруйгаас SOS, оргил, EOS-ийг уншина.",
      "«Регресс тооцох» — сорилын 6 талбайгаар ургацын тэгшитгэл; ΣNDVI ба оргил NDVI-г харьцуулна.", "Талбай бүрийн төлөвийг (хэвийн, ган, хортон, хожуу) сонгоод «Талбай бүртгэх» (≥ 6 талбай).",
      "«Улирлыг үзүүлэх» — ургамлын өсөлт, боловсрол, хураалтыг 3D-д харна.", "«Дүгнэлт» — оноо ба бодит төлөв, ургацтай харьцуулалт."],
    params: [
      { k: "fld", n: "Талбай (1–6 — сорилын)", min: 1, max: NF, step: 1, v: 1 },
      { k: "doy", n: "Зургийн огноо (жилийн өдөр)", min: 98, max: 298, step: 8, v: 202 },
      { k: "filt", n: "Үүлний шүүлт", opts: [["none", "Шүүлтгүй"], ["qa", "QA маск"], ["spike", "QA + огцом уналтын шүүлт"]], v: "none" },
      { k: "pred", n: "Регрессийн хувьсагч", opts: [["sum", "ΣNDVI (улирлын нийлбэр)"], ["peak", "Оргил NDVI"]], v: "sum" },
      { k: "dx", n: "Талбайн төлөв (таны дүгнэлт)", opts: CST, v: "ok" },
      { k: "view", n: "Гадаргын зураг", opts: [["rgb", "Байгалийн өнгө"], ["ndvi", "NDVI-ийн зураг"], ["yield", "Ургацын таамаг"]], v: "rgb" },
    ],
    actions: [{ k: "rec", n: "Талбай бүртгэх", icon: "rec", pri: true }, { k: "fit", n: "Регресс тооцох", icon: "zap" }, { k: "play", n: "Улирлыг үзүүлэх", icon: "play" },
      { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Жилийн өдөр (doy)", y: "NDVI", type: "line", xr: [95, 300], yr: [0, 1], series: [{ n: "Ажиглалт", c: "#94a3b8" }, { n: "Шүүсэн", c: "#2563eb" }, { n: "Тэгшилсэн", c: "#16a34a" }] },
    cols: ["Талбай", "Төлөв (таны)", "Шүүлт", "SOS", "Оргил", "NDVI", "EOS", "ΣNDVI", "Таамаг, т/га"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.rec = []; st.fit = 0; st.play = false; X.clearRows(); X.result(null); playBtn(); build(); },
    onParam(k) {
      if (k === "doy") { scene3(); chart(); board(); } else if (k === "view") scene3(); else if (k === "dx") X.step(3); else { calc(); X.step(k === "filt" ? 1 : k === "pred" ? 2 : 0); }
    },
    onAction(k) {
      if (k === "rec") { const f = fld(), q = CSK.indexOf(P.dx), y = st.fit ? yh[f.id - 1] : NaN;
        st.rec = st.rec.filter((r) => r[0] !== f.id).concat([[f.id, q, ["none", "qa", "spike"].indexOf(P.filt), cur.sos, cur.pos, +cur.peak.toFixed(4), cur.eos, +cur.S.toFixed(2),
          Number.isFinite(y) ? +y.toFixed(3) : -1]]).slice(-NF);
        X.row([f.id + (f.id <= NCAL ? "*" : ""), CST[q][1].split(" ")[0], FL[P.filt], dSh(cur.sos), dSh(cur.pos), nf(cur.peak, 2), dSh(cur.eos), nf(cur.S, 1), Number.isFinite(y) ? nf(y, 2) : "—"]);
        X.step(3); X.note(`Талбай ${f.id}: «${CST[q][1]}» гэж бүртгэв`); }
      else if (k === "fit") { st.fit = 1; calc(); X.step(2); X.note(fr ? `Регресс: R² = ${nf(fr.r2, 3)}, RMSE = ${nf(fr.rmse, 2)} т/га` : "Регресс тооцогдсонгүй", !fr); }
      else if (k === "play") { st.play = !st.play; st.pt = 0; if (st.play && +P.doy >= 298) { X.setParam("doy", 98); scene3(); chart(); board(); } playBtn(); if (st.play) X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.fit = 0; st.rec = []; build(); X.note("Шинэ талбайнууд (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt0) {
      const dt = clamp(dt0, 0, 0.05); if (cld?.g.visible) cld.drift(dt, 0.25); if (!st.play) return;
      st.pt += dt; if (st.pt < 0.4) return; st.pt = 0; const d = +P.doy + 8;
      if (d > 298) { st.play = false; playBtn(); return; } X.setParam("doy", d); scene3(); chart(); board();
    },
    read: () => { const f = W ? fld() : null, o = f ? f.o[oi()] : null;
      return [["Талбай", f ? `${f.id} (${f.id <= NCAL ? "сорилын" : "таамаглах"})` : "—"], ["Огноо", dTxt(+P.doy)], ["Ажиглалт (NDVI)", o ? nf(o[0], 2) + (o[1] ? " · QA: үүл" : "") : "—"],
        ["Ургалтын эхлэл (SOS)", dTxt(cur?.sos)], ["Оргил NDVI", nf(cur?.peak, 2)], ["Ургалтын төгсгөл (EOS)", dTxt(cur?.eos)], ["ΣNDVI", nf(cur?.S, 1)],
        ["Таамаг ургац", st.fit && f ? nf(yh[f.id - 1], 2) : "—", "т/га"], ["Хэмжсэн ургац", f && f.id <= NCAL ? nf(f.y, 2) : "—", "т/га"]]; },
    busy: () => st.play,
    snap: () => pack({ seed: st.seed, rec: st.rec, fit: st.fit }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.fit = bit(s.fit);
      st.rec = keepLog(s.rec, NF, (r) => (r.length >= 9 ? [Math.round(num(r[0], 1, NF, 1)), Math.round(num(r[1], -1, 3, -1)), Math.round(num(r[2], 0, 2, 0)), num(r[3], 98, 298, 98),
        num(r[4], 98, 298, 98), num(r[5], 0, 1, 0), num(r[6], 98, 298, 98), num(r[7], 0, 300, 0), num(r[8], -1, 10, -1)] : null));
      if (sd !== st.seed) { st.seed = sd; build(); } else if (W) calc();
    },
    dispose() { st.play = false; },
  };
};

/* ======================= ts — пикселийн цаг хугацааны цуваа (улирал + хандлага + огцом өөрчлөлт) ======================= */
const TSK = [["stable", "Тогтвортой"], ["degr", "Аажим доройтол"], ["green", "Ногоорол (аажим сэргэлт)"], ["fire", "Түймэр ба сэргэлт"], ["mine", "Ил уурхай"], ["irrig", "Усалгаатай тариалан"]];
const TKK = TSK.map((q) => q[0]), TY0 = 2005, TNY = 20, TPY = 23, TN = TNY * TPY, FCRIT = 12, TR = 4.5;
const SPOS = [[0.17, 0.26], [0.5, 0.2], [0.83, 0.27], [0.19, 0.73], [0.5, 0.77], [0.81, 0.71]], SNM = ["A", "B", "C", "D", "E", "F"];
const SCOL = ["#f43f5e", "#f59e0b", "#a855f7", "#06b6d4", "#3b82f6", "#84cc16"], TFL = { none: "шүүлтгүй", qa: "QA маск", spike: "QA + огцом уналт" };
const seas = (doy) => Math.exp(-(((doy - 205) / 48) ** 2));
function tsWorld(seed) {
  const R = rx(hash(seed, "ts")), N = noise(hash(seed, "tsn")), fi = R.int(0, 2), ii = R.int(3, 5), rest = R.shuffle(["stable", "degr", "green", "mine"]), typ = [];
  for (let q = 0; q < 6; q++) typ.push(q === fi ? "fire" : q === ii ? "irrig" : rest.shift());
  const ya = Array.from({ length: TNY + 1 }, () => 1 + 0.03 * R.g());
  const S = typ.map((ty, q) => ({ q, ty, i: Math.round(SPOS[q][0] * GW), j: Math.round(SPOS[q][1] * GH), north: q < 3, base: q < 3 ? 0.2 + 0.03 * R() : 0.13 + 0.03 * R(),
    amp: q < 3 ? 0.5 + 0.06 * R() : 0.36 + 0.06 * R(), tb: TY0 + 3.3 + R() * 11.4, sl: ty === "degr" ? -(0.024 + 0.01 * R()) : ty === "green" ? 0.022 + 0.01 * R() : 0 }));
  const tv = (s, t) => { const u = t - TY0, doy = (t - Math.floor(t)) * 365; let a = s.amp * ya[clamp(Math.floor(u), 0, TNY)], b = s.base;
    if (s.ty === "degr" || s.ty === "green") { a *= 1 + s.sl * u; b += 0.1 * s.sl * u; }
    else if (t >= s.tb) { const d = t - s.tb;
      if (s.ty === "fire") { const A = 1 - 0.78 * Math.exp(-d / 4); a *= A; b *= 0.55 + 0.45 * A; } else if (s.ty === "mine") { const f = sstep(0, 0.5, d); a *= 1 - 0.92 * f; b *= 1 - 0.35 * f; }
      else if (s.ty === "irrig") a *= 1 + 0.65 * sstep(0, 0.4, d); }
    return b + a * seas(doy); };
  for (const s of S) { s.t = new Float32Array(TN); s.v = new Float32Array(TN); s.qa = new Uint8Array(TN); s.bad = new Uint8Array(TN);
    for (let y = 0; y < TNY; y++) for (let q = 0; q < TPY; q++) { const k = y * TPY + q, doy = 8 + 16 * q, t = TY0 + y + doy / 365; let v = tv(s, t) + 0.012 * R.g(), qa = 0, bad = 0;
      if ((doy < 90 || doy > 300) && R() < 0.4) { v = -0.04 + 0.1 * R(); bad = 1; qa = R() < 0.9 ? 1 : 0; } else if (R() < 0.14) { v *= 0.15 + 0.45 * R(); bad = 1; qa = R() < 0.72 ? 1 : 0; }
      s.t[k] = t; s.v[k] = v; s.qa[k] = qa; s.bad[k] = bad; } }
  const cov = new Uint8Array(NPX), tex = new Float32Array(NPX), sid = new Int8Array(NPX).fill(-1), sd = new Float32Array(NPX);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i, f = N.fbm(i / GW * 3, j / GH * 3, { oct: 4 }), nb = GH * (0.47 + 0.08 * N.n2(i / 30, 3));
    cov[k] = j < nb ? (f > -0.25 ? 0 : 1) : f > 0.12 ? 2 : 1; tex[k] = N.fbm(i * 0.13, j * 0.13, { oct: 3 });
    for (const s of S) { const d = Math.hypot(i - s.i, j - s.j); if (d <= TR + 0.5) { sid[k] = s.q; sd[k] = d; cov[k] = s.north ? 0 : 1; } } }
  return { S, tv, cov, tex, sid, sd, ya };
}
// tsMap — зуны оргил (doy 205) NDVI: суурь бүрхэвч + цэгийн загвар (уурхай тэлнэ, усалгаа — дугуй талбай)
function tsMap(W, yr) {
  const t = yr + 205 / 365, ya = W.ya[clamp(yr - TY0, 0, TNY)], o = new Float32Array(NPX), BN = [0.72, 0.53, 0.33];
  for (let k = 0; k < NPX; k++) { o[k] = BN[W.cov[k]] * ya + 0.04 * W.tex[k]; const q = W.sid[k]; if (q < 0) continue; const s = W.S[q];
    const r = s.ty === "mine" ? (t >= s.tb ? Math.min(TR, 1.6 + 0.8 * (t - s.tb)) : -1) : TR; if (W.sd[k] <= r) o[k] = W.tv(s, t) + 0.02 * W.tex[k]; }
  return o;
}
// lsq — хамгийн бага квадрат (нормал тэгшитгэл + Гауссын арилгалт); A — n × p мөрөөр → {b, rss} | null
function lsq(A, y, n, p) {
  const w = p + 1, Mx = new Float64Array(p * w);
  for (let r = 0; r < n; r++) { const o = r * p, yy = y[r]; for (let a = 0; a < p; a++) { const xa = A[o + a]; if (!xa) continue; for (let b = a; b < p; b++) Mx[a * w + b] += xa * A[o + b]; Mx[a * w + p] += xa * yy; } }
  for (let a = 0; a < p; a++) for (let b = 0; b < a; b++) Mx[a * w + b] = Mx[b * w + a];
  for (let c = 0; c < p; c++) { let pv = c; for (let r = c + 1; r < p; r++) if (Math.abs(Mx[r * w + c]) > Math.abs(Mx[pv * w + c])) pv = r; if (Math.abs(Mx[pv * w + c]) < 1e-12) return null;
    if (pv !== c) for (let k = 0; k < w; k++) { const t = Mx[c * w + k]; Mx[c * w + k] = Mx[pv * w + k]; Mx[pv * w + k] = t; }
    for (let r = 0; r < p; r++) if (r !== c) { const f = Mx[r * w + c] / Mx[c * w + c]; if (f) for (let k = c; k < w; k++) Mx[r * w + k] -= f * Mx[c * w + k]; } }
  const b = new Float64Array(p); for (let a = 0; a < p; a++) b[a] = Mx[a * w + p] / Mx[a * w + a];
  let rss = 0; for (let r = 0; r < n; r++) { let f = 0; for (let a = 0; a < p; a++) f += A[r * p + a] * b[a]; rss += (y[r] - f) ** 2; }
  return { b, rss };
}
// tsFit — шүүлт → y = a + b·(t − 2015)/10 + Σ гармоник [+ алхам + налуу (t ≥ τ)]; τ-г ±2 жилийн захаас дотор хайж supF-ээр шалгана (BFAST-маягийн)
function tsFit(s, filt, H, brk) {
  let keep = []; for (let k = 0; k < TN; k++) if (filt === "none" || !s.qa[k]) keep.push(k);
  if (filt === "spike") for (let it = 0; it < 2; it++) keep = keep.filter((k, q, a) => { const nb = [a[q - 2], a[q - 1], a[q + 1], a[q + 2]].filter((x) => x != null).map((x) => s.v[x]).sort((u, v) => u - v);
    return nb.length < 2 || s.v[k] >= (nb[(nb.length - 1) >> 1] + nb[nb.length >> 1]) / 2 - 0.08; });
  const p0 = 2 + 2 * H, n = keep.length, ts = keep.map((k) => s.t[k]), y = Float64Array.from(keep, (k) => s.v[k]);
  const row = (t, A, o) => { A[o] = 1; A[o + 1] = (t - 2015) / 10; for (let h = 1; h <= H; h++) { const w = 2 * Math.PI * h * t; A[o + 2 * h] = Math.cos(w); A[o + 2 * h + 1] = Math.sin(w); } };
  const A0 = new Float64Array(n * p0); ts.forEach((t, r) => row(t, A0, r * p0)); const f0 = n > p0 + 4 ? lsq(A0, y, n, p0) : null;
  let best = null;
  if (brk && f0) { const p = p0 + 2, A = new Float64Array(n * p); ts.forEach((t, r) => row(t, A, r * p));
    for (let c = 0; c < n; c += 2) { const tau = ts[c]; if (tau < TY0 + 2 || tau > TY0 + TNY - 2) continue;
      for (let r = 0; r < n; r++) { const on = ts[r] >= tau; A[r * p + p0] = on ? 1 : 0; A[r * p + p0 + 1] = on ? (ts[r] - tau) / 10 : 0; }
      const f = lsq(A, y, n, p); if (!f) continue; const F = ((f0.rss - f.rss) / 2) / (f.rss / Math.max(1, n - p)); if (!best || F > best.F) best = { F, tau, b: f.b }; } }
  const sig = !!(best && best.F > FCRIT), b = sig ? best.b : f0?.b, tau = sig ? best.tau : NaN;
  const sea = (t) => { if (!b) return NaN; let v = 0; for (let h = 1; h <= H; h++) { const w = 2 * Math.PI * h * t; v += b[2 * h] * Math.cos(w) + b[2 * h + 1] * Math.sin(w); } return v; };
  const trd = (t) => (b ? b[0] + b[1] * (t - 2015) / 10 + (sig && t >= tau ? b[p0] + b[p0 + 1] * (t - tau) / 10 : 0) : NaN);
  return { keep, n, ts, y, ok: !!f0, trend: f0 ? f0.b[1] : NaN, amp: b ? Math.hypot(b[2], b[3]) : NaN, supF: best ? best.F : NaN, sig, tau, d: sig ? best.b[p0] : NaN, sea, trd,
    rmse: f0 ? Math.sqrt(f0.rss / Math.max(1, n - p0)) : NaN };
}
M.ts = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), rec: [], play: false, pt: 0, fireOn: -1 };
  let W = null, S = null, D = null, F = null, MAP = null, marks = [], labs = [], heaps = [];
  const si = () => Math.max(0, SNM.indexOf(P.site));
  function build() {
    W = tsWorld(st.seed); st.fireOn = -1; const g = relief(st.seed, "hill", 70);
    if (!S) { S = stage(X, K, G, { g, hx: 2.6, board: "Цаг хугацааны цувааны шинжилгээ", tag: "Ой, хээр — 6 ажиглалтын цэг (дарж сонгоно)", pick: (i, j) => {
      let b = -1, bd = 9; W.S.forEach((s) => { const d = Math.hypot(i - s.i, j - s.j); if (d < bd) { bd = d; b = s.q; } }); if (b >= 0) { X.setParam("site", SNM[b]); calc(); X.step(0); } } });
      D = deco(G, S.T); marks = SNM.map((_, q) => S.T.mark(0, 0, SCOL[q], 1.4)); labs = marks.map((m, q) => K.label(SNM[q], m.head));
      heaps = [0, 1, 2].map((q) => X.add(X.box(0.16 + 0.05 * q, 0.07 + 0.03 * q, 0.13, "#8b7d6b"), 0, -5, 0)); }
    else S.set(g);
    W.S.forEach((s, q) => S.T.place(marks[q], s.i, s.j)); const ms = W.S.find((s) => s.ty === "mine");
    heaps.forEach((h, q) => { const p = S.T.c2w(ms.i + [-2.5, 2.4, 0.3][q], ms.j + [1.8, 1.2, -2.6][q]); h.position.set(p.x, p.y - 0.01, p.z); });
    year(); calc(); S.scan();
  }
  function calc() { const s = W.S[si()]; F = tsFit(s, P.filt, Math.round(+P.harm), !!P.brk); marks.forEach((m, q) => m.scale.setScalar(q === si() ? 1.5 : 1)); chart(); board(); }
  function chart() {
    const s = W.S[si()], all = BIZ.thin(Array.from({ length: TN }, (_, k) => [+s.t[k].toFixed(3), +s.v[k].toFixed(3)]), 280);
    X.plotSet(0, all); X.plotSet(1, BIZ.thin(F.ts.map((t, r) => [+t.toFixed(3), +F.y[r].toFixed(3)]), 280));
    X.plotSet(2, F.ok ? Array.from({ length: 280 }, (_, q) => { const t = TY0 + q * TNY / 279; return [+t.toFixed(3), +(F.trd(t) + F.sea(t)).toFixed(3)]; }) : []);
    X.chartCfg({ lines: [{ x: +P.yr + 0.56, n: "", c: "#94a3b8" }].concat(F.sig ? [{ x: F.tau, n: "τ", c: "#e11d48" }] : []) });
  }
  function year() {
    const yr = +P.yr, t = yr + 205 / 365; MAP = tsMap(W, yr); paint();
    const fs = W.S.find((s) => s.ty === "fire"), on = t >= fs.tb && t - fs.tb < 4.5 ? 1 : 0, ms = W.S.find((s) => s.ty === "mine");
    if (on !== st.fireOn) { st.fireOn = on; const cv = Uint8Array.from(W.cov); if (on) for (let k = 0; k < NPX; k++) if (W.sid[k] === fs.q) cv[k] = 1; D.trees(cv, [], [0], hash(st.seed, 4)); }
    heaps.forEach((h, q) => { h.visible = t >= ms.tb + q * 1.5; }); board();
  }
  const forest = (k) => W.cov[k] === 0;
  function paint() {
    const v = P.view, yr = +P.yr, t = yr + 205 / 365, ic = icol("ndvi"), dv = icol("div"), M0 = v === "chg" ? tsMap(W, TY0) : null;
    S.paint((k) => { const x = MAP[k]; if (v === "ndvi") return ic(x); if (v === "chg") return dv((x - M0[k]) * 2.5);
      let c = mix3([150, 128, 100], forest(k) ? [36, 86, 46] : [92, 142, 62], clamp((x - 0.12) / 0.6, 0, 1)); const q = W.sid[k];
      if (q >= 0) { const s = W.S[q];
        if (s.ty === "fire" && t >= s.tb) c = mix3(c, [52, 42, 38], clamp(1.3 * 0.78 * Math.exp(-(t - s.tb) / 4), 0, 1));
        else if (s.ty === "mine" && t >= s.tb && W.sd[k] <= Math.min(TR, 1.6 + 0.8 * (t - s.tb))) c = [158 + 10 * W.tex[k], 150, 140]; }
      return c.map((u) => clamp(Math.round(u), 0, 255)); },
    (c, s) => { const ir = W.S.find((q) => q.ty === "irrig"); if (t >= ir.tb) { c.strokeStyle = "rgba(240,253,244,.8)"; c.lineWidth = 2; c.beginPath(); c.arc((ir.i + 0.5) * s, (ir.j + 0.5) * s, TR * s, 0, 7); c.stroke();
        c.beginPath(); c.moveTo((ir.i + 0.5) * s, (ir.j + 0.5) * s); c.lineTo((ir.i + 0.5 + TR * Math.cos(yr)) * s, (ir.j + 0.5 + TR * Math.sin(yr)) * s); c.stroke(); } });
  }
  function board() {
    if (!F) return;
    S.draw((c, Wc) => {
      const s = W.S[si()], yr = +P.yr, ic = icol("ndvi"); bHead(c, Wc, `Цэг ${SNM[s.q]} · ${TFL[P.filt]} · ${P.harm} гармоник${P.brk ? " + таслал" : ""}`, `Зуны NDVI: ${yr} он`);
      px((k) => ic(MAP[k])); bMap(c, 18, 64, 540, 324, `Зуны оргил NDVI — ${yr} он`);
      for (const q of W.S) { const x = 18 + (q.i + 0.5) * 4.5, y = 64 + (q.j + 0.5) * 4.5; c.strokeStyle = q.q === s.q ? "#fde047" : "#ffffff"; c.lineWidth = q.q === s.q ? 4 : 2;
        c.beginPath(); c.arc(x, y, TR * 4.5 + 3, 0, 7); c.stroke(); tx(c, SNM[q.q], x + TR * 4.5 + 6, y - 12, { s: 20, w: 800, c: q.q === s.q ? "#fde047" : "#ffffff", halo: "rgba(15,23,42,.85)" }); }
      bStat(c, 18, 414, 540, [["Ашигласан / хассан ажиглалт", `${F.n} / ${TN - F.n}`], ["Хандлага (10 жилд, таслалгүй загвар)", sgn(F.trend, 3), F.trend < 0 ? "#b91c1c" : "#15803d"],
        ["Улирлын далайц (1-р гармоник)", nf(F.amp, 2)], ["Огцом өөрчлөлт", F.sig ? `${nf(F.tau, 1)} он, ${sgn(F.d, 2)}` : P.brk ? "илрээгүй" : "хайгаагүй", F.sig ? "#b91c1c" : "#0f172a"],
        ["supF / эгзэгтэй утга (5 %)", `${nf(F.supF, 1)} / ${FCRIT}`]], 18);
      const ds = F.ok ? BIZ.thin(F.ts.map((t, r) => [t, F.y[r] - F.sea(t)]), 200) : [], tl = F.ok ? Array.from({ length: 160 }, (_, q) => { const t = TY0 + q * TNY / 159; return [t, F.trd(t)]; }) : [];
      plot(c, 580, 64, 428, 300, [{ pts: ds, c: "#94a3b8", dots: 3, line: false, n: "Улирлыг хассан" }, { pts: tl, c: "#dc2626", w: 3, n: "Хандлага + таслал" }],
        { xr: [TY0, TY0 + TNY], yr: [-0.2, 0.8], s: 15, xl: "Он", lines: F.sig ? [{ x: F.tau, c: "#e11d48", n: "τ" }] : [] });
      plot(c, 580, 384, 428, 180, [{ pts: F.ok ? Array.from({ length: 74 }, (_, q) => [q * 5, F.sea(2015 + q * 5 / 365)]) : [], c: "#16a34a", w: 3, n: "Улирлын бүрэлдэхүүн" }],
        { xr: [0, 365], yr: [-0.45, 0.45], s: 15, xl: "Жилийн өдөр" });
    });
  }
  function score() {
    const last = new Map(); for (const r of st.rec) last.set(r[0], r); const L0 = [...last.values()], ty = (r) => W.S[r[0]].ty;
    const okN = L0.filter((r) => TKK[r[1]] === ty(r)).length, bs = W.S.filter((s) => s.ty === "fire" || s.ty === "mine" || s.ty === "irrig");
    const bOk = bs.filter((s) => { const r = last.get(s.q); return r && r[6] > 0 && Math.abs(r[6] - s.tb) <= 1; }).length;
    const rd = last.get(W.S.find((s) => s.ty === "degr").q), rg = last.get(W.S.find((s) => s.ty === "green").q);
    const c1 = L0.length >= 6, c2 = st.rec.some((r) => r[2] > 0), c3 = okN >= 5, c4 = bOk === bs.length, c5 = !!(rd && rg && rd[5] < 0 && rg[5] > 0);
    const s0 = c1 * 15 + c2 * 15 + c3 * 35 + c4 * 20 + c5 * 15;
    const tru = W.S.map((s) => `${SNM[s.q]} — ${TSK[TKK.indexOf(s.ty)][1].toLowerCase()}${["fire", "mine", "irrig"].includes(s.ty) ? ` (${nf(s.tb, 1)} он)` : ""}`).join("; ");
    X.result(`<b>Дүгнэлт — ${s0}/100</b><br>${ok(c1)} 6 цэгийг бүгдийг бүртгэсэн (15): ${L0.length}<br>${ok(c2)} Үүл, цасны шүүлт хэрэглэсэн (15)<br>` +
      `${ok(c3)} Өөрчлөлтийн төрлийг ≥ 5 цэгт зөв тодорхойлсон (35): ${okN}/6<br>${ok(c4)} Түймэр, уурхай, усалгааны огцом өөрчлөлтийг ±1 жилийн нарийвчлалтай илрүүлсэн (20): ${bOk}/${bs.length}<br>` +
      `${ok(c5)} Доройтлын хандлага сөрөг, ногоорлын хандлага эерэг (15)<br>Лавлах: ${tru}. Шүүлтгүй үед цас, үүл цувааг доош татаж хандлага, таслалыг хуурамчаар гаргана; ` +
      "түймрийн дараа NDVI огцом унаад хэдэн жил аажим сэргэдэг, уурхай сэргэдэггүй, усалгаа улирлын далайцыг огцом нэмэгдүүлдэг.");
    X.step(5);
  }
  const playBtn = () => X.act("play", st.play ? { n: "Зогсоох", icon: "pause" } : { n: "Жилүүдийг үзүүлэх", icon: "play" });
  return {
    title: "Цаг хугацааны цуваа: улирал, хандлага, огцом өөрчлөлт",
    goal: "6 цэгийн 20 жилийн (2005–2024, 16 хоног тутам) <b>NDVI цуваа</b>-г цас, үүлнээс <b>шүүж</b>, гармоник <b>улирлын бүрэлдэхүүн</b>, шугаман <b>хандлага</b>, " +
      "<b>огцом өөрчлөлт</b> (таслал)-ийг загварчлах; таслалын он, хэмжээ, хандлагын тэмдгээр өөрчлөлтийн <b>төрөл</b>-ийг (түймэр, уурхай, усалгаа, доройтол, ногоорол) тодорхойлох.",
    kit: ["20 жилийн 460 зураг (16 хоног тутам), QA маск", "6 цэг: хойд хэсэг — ой, өмнөд — хээр", "Гармоник регресс (1–3), шугаман хандлага", "Таслалын хайлт (алхам + налуу), supF шинжүүр",
      "Жил бүрийн NDVI-ийн зураг, 3D гадарга"],
    theory: "<b>Загвар:</b> NDVI(t) = a + b·t + Σ<sub>h</sub> [c<sub>h</sub>cos(2πht) + s<sub>h</sub>sin(2πht)] + ε — гармоник нь улирлыг, b нь урт хугацааны хандлагыг илэрхийлнэ.<br>" +
      "<b>Огцом өөрчлөлт:</b> τ мөчөөс хойш алхам δ ба налуу γ нэмж, τ бүрд F = ((RSS₀ − RSS₁)/2) / (RSS₁/(n − p)) тооцно; хамгийн их F (supF) эгзэгтэй утгаас (≈ 12, 5 %) их бол таслал бий " +
      "(BFAST, Chow шинжүүрийн санаа).<br><b>Шүүлт:</b> үүл, цас NDVI-г бууруулдаг тул QA маск, дараа нь хөршүүдийн медианаас огцом доош унасан утгыг хасна.<br>" +
      "<b>Төрөл:</b> түймэр — огцом уналт + аажим сэргэлт (эерэг налуу); уурхай — огцом уналт, сэргэлтгүй; усалгаа — огцом өсөлт (далайц ихсэнэ); доройтол/ногоорол — таслалгүй сөрөг/эерэг хандлага. " +
      "Цуваа — сургалтын (синтетик) утга.",
    safety: "Компьютерийн ажил. Өөрчлөлтийг хээрт шалгахдаа түймэрт өртсөн ойд унасан мод, шатсан хөрсний нүх, ил уурхайн хана, овоолгоос болгоомжил; уурхайн талбайд зөвшөөрөлгүй бүү нэвтэр. " +
      "Нэг пикселийн цувааны дүгнэлтийг өндөр нягтралын зураг, хээрийн мэдээллээр баталгаажуул.",
    steps: ["Цэг сонгож (гадарга дээр дарж эсвэл жагсаалтаас), шүүлтгүй цувааг харна — цас, үүлний уналт.", "QA ба огцом уналтын шүүлтийг асааж, загварын тохирлыг харьцуулна.",
      "Гармоникийн тоо, таслалын хайлтаар хандлага, τ, supF-ийг уншина.", "Он сольж (эсвэл «Жилүүдийг үзүүлэх») NDVI-ийн зураг, 3D-д өөрчлөлтийг харна.",
      "Цэг бүрийн өөрчлөлтийн төрлийг сонгоод «Цэг бүртгэх» (6 цэг).", "«Дүгнэлт» — оноо ба бодит төрөлтэй харьцуулалт."],
    params: [
      { k: "site", n: "Ажиглалтын цэг", opts: SNM.map((s, q) => [s, `${s} — ${q < 3 ? "хойд (ой)" : "өмнөд (хээр)"}`]), v: "A" },
      { k: "yr", n: "Зургийн он", min: TY0, max: TY0 + TNY - 1, step: 1, v: TY0 + TNY - 1 },
      { k: "filt", n: "Үүл, цасны шүүлт", opts: [["none", "Шүүлтгүй"], ["qa", "QA маск"], ["spike", "QA + огцом уналтын шүүлт"]], v: "none" },
      { k: "harm", n: "Гармоникийн тоо", min: 1, max: 3, step: 1, v: 2 },
      { k: "brk", n: "Огцом өөрчлөлт хайх", bool: true, v: true },
      { k: "typ", n: "Өөрчлөлтийн төрөл (таны дүгнэлт)", opts: TSK, v: "stable" },
      { k: "view", n: "Гадаргын зураг", opts: [["rgb", "Байгалийн өнгө"], ["ndvi", "NDVI-ийн зураг"], ["chg", "2005 оноос хойших өөрчлөлт"]], v: "rgb" },
    ],
    actions: [{ k: "rec", n: "Цэг бүртгэх", icon: "rec", pri: true }, { k: "play", n: "Жилүүдийг үзүүлэх", icon: "play" }, { k: "new", n: "Шинэ газар", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "NDVI", type: "scatter", xr: [TY0, TY0 + TNY], yr: [-0.1, 1], series: [{ n: "Бүх ажиглалт", c: "#cbd5e1" }, { n: "Ашигласан", c: "#2563eb" }, { n: "Загвар", c: "#dc2626" }] },
    cols: ["Цэг", "Төрөл (таны)", "Шүүлт", "Гарм.", "Хандлага/10ж", "Таслал, он", "supF", "δ"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.rec = []; st.play = false; X.clearRows(); X.result(null); playBtn(); build(); },
    onParam(k) {
      if (k === "yr") { year(); chart(); X.step(3); } else if (k === "view") paint(); else if (k === "typ") X.step(4);
      else { calc(); X.step(k === "filt" ? 1 : k === "site" ? 0 : 2); }
    },
    onAction(k) {
      if (k === "rec") { const q = si(), ti = TKK.indexOf(P.typ);
        st.rec = st.rec.filter((r) => r[0] !== q).concat([[q, ti, ["none", "qa", "spike"].indexOf(P.filt), Math.round(+P.harm), bit(P.brk), +(Number.isFinite(F.trend) ? F.trend : 0).toFixed(4),
          F.sig ? +F.tau.toFixed(2) : 0, +(Number.isFinite(F.supF) ? Math.min(F.supF, 9999) : 0).toFixed(1), F.sig ? +F.d.toFixed(3) : 0]]).slice(-6);
        X.row([SNM[q], TSK[ti][1], TFL[P.filt], String(P.harm), sgn(F.trend, 3), F.sig ? nf(F.tau, 1) : "—", nf(F.supF, 1), F.sig ? sgn(F.d, 2) : "—"]);
        X.step(4); X.note(`Цэг ${SNM[q]}: «${TSK[ti][1]}» гэж бүртгэв`); }
      else if (k === "play") { st.play = !st.play; st.pt = 0; if (st.play && +P.yr >= TY0 + TNY - 1) { X.setParam("yr", TY0); year(); chart(); } playBtn(); if (st.play) X.step(3); }
      else if (k === "new") { st.seed = seed0(); st.rec = []; build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt0) {
      if (!st.play) return; st.pt += clamp(dt0, 0, 0.05); if (st.pt < 0.7) return; st.pt = 0; const y = +P.yr + 1;
      if (y > TY0 + TNY - 1) { st.play = false; playBtn(); return; } X.setParam("yr", y); year(); chart();
    },
    read: () => [["Цэг", P.site], ["Ашигласан ажиглалт", F ? `${F.n} / ${TN}` : "—"], ["Хандлага (10 жилд)", sgn(F?.trend, 3)], ["Улирлын далайц", nf(F?.amp, 2)],
      ["Огцом өөрчлөлт", F?.sig ? nf(F.tau, 1) + " он" : "илрээгүй"], ["Өөрчлөлтийн хэмжээ (δ)", F?.sig ? sgn(F.d, 2) : "—"], ["supF", nf(F?.supF, 1)], ["Загварын RMSE", nf(F?.rmse, 3)]],
    busy: () => st.play,
    snap: () => pack({ seed: st.seed, rec: st.rec }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.rec = keepLog(s.rec, 6, (r) => (r.length >= 9 ? [Math.round(num(r[0], 0, 5, 0)), Math.round(num(r[1], 0, 5, 0)), Math.round(num(r[2], 0, 2, 0)), Math.round(num(r[3], 1, 3, 2)), bit(r[4]),
        num(r[5], -5, 5, 0), num(r[6], 0, 2100, 0), num(r[7], 0, 9999, 0), num(r[8], -2, 2, 0)] : null));
      if (sd !== st.seed) { st.seed = sd; build(); } else if (W) { calc(); year(); }
    },
    dispose() { st.play = false; },
  };
};

/* ======================= ai — машин сургалтаар ангилах (RF, kNN, нейрон сүлжээ) ======================= */
const AIF = [["opt", "7 оптик суваг (зун)"], ["idx", "+ NDVI, NDWI, NDBI"], ["mt", "+ хаврын 7 суваг (олон огноо)"], ["all", "+ дулааны суваг (B8, К)"]];
const AIA = [["rf", "Санамсаргүй ой"], ["knn", "k-хөрш (kNN)"], ["nn", "Нейрон сүлжээ (1 далд давхарга)"]], AIK = AIA.map((q) => q[0]), AFK = AIF.map((q) => q[0]);
const AISH = { rf: "RF", knn: "kNN", nn: "NN" }, RFT = [1, 2, 5, 10, 20, 40];
function mlpNew(d, H, C, R) {
  const s1 = Math.sqrt(6 / (d + H)), s2 = Math.sqrt(6 / (H + C)), P0 = [Float64Array.from({ length: H * d }, () => (2 * R() - 1) * s1), new Float64Array(H),
    Float64Array.from({ length: C * H }, () => (2 * R() - 1) * s2), new Float64Array(C)];
  return { d, H, C, P: P0, m: P0.map((a) => new Float64Array(a.length)), v: P0.map((a) => new Float64Array(a.length)), G: P0.map((a) => new Float64Array(a.length)), t: 0, h: new Float64Array(H),
    z: new Float64Array(C), dh: new Float64Array(H) };
}
function mlpFwd(N, x) {
  const { d, H, C, h, z } = N, [W1, b1, W2, b2] = N.P;
  for (let a = 0; a < H; a++) { let s = b1[a]; for (let i = 0; i < d; i++) s += W1[a * d + i] * x[i]; h[a] = Math.tanh(s); }
  let mx = -Infinity; for (let c = 0; c < C; c++) { let s = b2[c]; for (let a = 0; a < H; a++) s += W2[c * H + a] * h[a]; z[c] = s; if (s > mx) mx = s; }
  let S0 = 0; for (let c = 0; c < C; c++) { z[c] = Math.exp(z[c] - mx); S0 += z[c]; } for (let c = 0; c < C; c++) z[c] /= S0; return z;
}
const amax = (z) => { let b = 0; for (let c = 1; c < z.length; c++) if (z[c] > z[b]) b = c; return b; };
// mlpEpoch — нэг эрин: холих, 32-ийн багц, кросс-энтропи, Adam (lr = 0.01)
function mlpEpoch(N, Xs, ys, R, lr = 0.01) {
  const { d, H, C, G: G0, dh } = N, [gW1, gb1, gW2, gb2] = G0, W2 = N.P[2], ix = R.shuffle(Xs.map((_, q) => q)); let loss = 0;
  for (let b0 = 0; b0 < ix.length; b0 += 32) { G0.forEach((g) => g.fill(0)); const bs = Math.min(32, ix.length - b0);
    for (let q = b0; q < b0 + bs; q++) { const x = Xs[ix[q]], y = ys[ix[q]], p = mlpFwd(N, x), h = N.h; loss -= Math.log(Math.max(1e-9, p[y])); dh.fill(0);
      for (let c = 0; c < C; c++) { const dz = p[c] - (c === y ? 1 : 0); gb2[c] += dz; for (let a = 0; a < H; a++) { gW2[c * H + a] += dz * h[a]; dh[a] += dz * W2[c * H + a]; } }
      for (let a = 0; a < H; a++) { const da = dh[a] * (1 - h[a] * h[a]); gb1[a] += da; for (let i = 0; i < d; i++) gW1[a * d + i] += da * x[i]; } }
    N.t++; const c1 = 1 - 0.9 ** N.t, c2 = 1 - 0.999 ** N.t;
    N.P.forEach((w, q) => { const g = G0[q], m = N.m[q], v = N.v[q]; for (let i = 0; i < w.length; i++) { const gi = g[i] / bs; m[i] = 0.9 * m[i] + 0.1 * gi; v[i] = 0.999 * v[i] + 0.001 * gi * gi;
      w[i] -= lr * (m[i] / c1) / (Math.sqrt(v[i] / c2) + 1e-8); } }); }
  return loss / Math.max(1, ix.length);
}
M.ai = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), ss: 1, log: [] };
  let lc = null, S = null, D = null, s1 = null, s2 = null, FE = null, PS = null, BD = null, SM = null, map = null, A = null, At = null, oaTr = NaN, cur = [], tr = null, NN = null, cnt = 0;
  const NCL = () => lc.cls.length, nmC = (c) => BCN[c] || c;
  function build() {
    lc = landcover(hash(st.seed, "ai"), { kind: "rural", w: GW, h: GH });
    s1 = scene(hash(st.seed, "ai", 1), { w: GW, h: GH, cover: lc.cover, cls: lc.cls, doy: 200, noise: 0.02 }); s2 = scene(hash(st.seed, "ai", 2), { w: GW, h: GH, cover: lc.cover, cls: lc.cls, doy: 135, noise: 0.02 });
    const g = relief(st.seed, "plain", 20, maskOf(lc.cover, lc.cls, ["water"]), 3);
    if (!S) { S = stage(X, K, G, { g, hx: 4, board: "Машин сургалтын ангилал", tag: "Тосгон, тариалангийн бүс — ангилсан зураг наасан гадарга" }); D = deco(G, S.T); } else S.set(g);
    D.city(lc.cover, [lc.cls.indexOf("urban")], hash(st.seed, 3)); D.trees(lc.cover, [lc.cls.indexOf("broadleaf")], [], hash(st.seed, 4)); feats(); sample(); S.scan();
  }
  function feats() {
    const L0 = []; OPT.forEach((b) => L0.push([b.toUpperCase(), s1.b[b]]));
    if (P.feat !== "opt") L0.push(["NDVI", idx.ndvi(s1)], ["NDWI", idx.ndwi(s1)], ["NDBI", idx.ndbi(s1)]);
    if (P.feat === "mt" || P.feat === "all") OPT.forEach((b) => L0.push([b.toUpperCase() + "′", s2.b[b]]));
    if (P.feat === "all") L0.push(["B8", s1.b.b8]);
    if (P.z) for (const q of L0) { const a = q[1]; let m = 0, v = 0; for (let k = 0; k < NPX; k++) m += a[k]; m /= NPX; for (let k = 0; k < NPX; k++) v += (a[k] - m) ** 2; const sd = Math.sqrt(v / NPX) || 1;
      q[1] = Float32Array.from(a, (x) => (x - m) / sd); }
    FE = L0; BD = L0.map((_, q) => "f" + q); PS = { w: GW, h: GH, b: Object.fromEntries(L0.map((q, i) => ["f" + i, q[1]])) };
  }
  const vec = (k) => FE.map((q) => q[1][k]);
  function sample() {
    const R = rx(hash(st.seed, "smp", st.ss, P.samp, +P.n, +P.test)), n = +P.n, nte = Math.max(2, Math.round(n * +P.test / 100)), trn = [], tst = [];
    for (let c = 0; c < NCL(); c++) { const all = []; for (let k = 0; k < NPX; k++) if (lc.cover[k] === c) all.push(k); if (all.length < 4) continue; let got;
      if (P.samp === "pix") got = R.shuffle(all).slice(0, n);
      else { got = []; const used = new Uint8Array(NPX); let tries = 0;
        while (got.length < n && tries++ < 14) { const s0 = all[R.int(0, all.length - 1)]; if (used[s0]) continue; const lim = Math.min(n - got.length, Math.ceil(n / 2)), Q = [s0]; used[s0] = 1;
          for (let h = 0; h < Q.length && Q.length < lim; h++) { const k = Q[h], i = k % GW, j = (k / GW) | 0;
            for (const [di, dj] of N4) { const x = i + di, y = j + dj, q = y * GW + x; if (x >= 0 && y >= 0 && x < GW && y < GH && !used[q] && lc.cover[q] === c && Q.length < lim) { used[q] = 1; Q.push(q); } } }
          got.push(...Q); } }
      R.shuffle(got); const m = Math.min(nte, got.length >> 1); got.slice(0, m).forEach((k) => tst.push([k, c])); got.slice(m).forEach((k) => trn.push([k, c])); }
    SM = { trn, tst }; run();
  }
  const smpObj = () => { const o = {}; for (const [k, c] of SM.trn) (o[lc.cls[c]] ||= []).push([k % GW, (k / GW) | 0]); return o; };
  const toCls = (p) => { const ix = p.names.map((nm) => lc.cls.indexOf(nm)); return Uint8Array.from(p, (v) => ix[v] ?? 0); };
  const accOf = (L1, f) => (L1.length ? L1.filter(([k, c]) => f(k) === c).length / L1.length : NaN);
  function finish(m) {
    map = m; A = accuracy(lc.cover, map, NCL()); At = accuracy(Uint8Array.from(SM.tst, (q) => q[1]), Uint8Array.from(SM.tst, (q) => map[q[0]]), NCL());
    oaTr = accOf(SM.trn, (k) => map[k]); paint(); board(); chart();
  }
  function run() {
    tr = null; cur = []; const alg = P.alg, so = smpObj();
    if (alg === "rf") { const T0 = Math.round(+P.trees), PT = SM.trn.concat(SM.tst), nt = SM.trn.length, mso = {}, rr = (t) => rx(hash(st.seed, "rf", st.ss, t));
      // муруйд: зөвхөн дээжийн пикселүүдээс бүрдсэн жижиг «зураг» (хурдан), бүтэн зургийг сүүлийн (T0) загвараар л ангилна
      const mini = { w: PT.length, h: 1, b: Object.fromEntries(BD.map((b, i) => [b, Float32Array.from(PT, ([k]) => FE[i][1][k])])) };
      SM.trn.forEach(([, c], q) => (mso[lc.cls[c]] ||= []).push([q, 0]));
      for (const t of RFT.filter((x) => x < T0).concat([T0])) { const m = toCls(cls.rf(mini, mso, { trees: t, depth: 8, bands: BD }, rr(t)));
        cur.push([t, nt ? SM.trn.filter(([, c], q) => m[q] === c).length / nt : NaN, SM.tst.length ? SM.tst.filter(([, c], q) => m[nt + q] === c).length / SM.tst.length : NaN]); }
      finish(toCls(cls.rf(PS, so, { trees: T0, depth: 8, bands: BD }, rr(T0)))); }
    else if (alg === "knn") { const T = SM.trn.map(([k, c]) => [vec(k), c]);
      const nbr = (x) => T.map(([v, c]) => { let e = 0; for (let i = 0; i < x.length; i++) e += (x[i] - v[i]) ** 2; return [e, c]; }).sort((a, b) => a[0] - b[0]);
      const vote = (ds, kk) => { const v = new Array(NCL()).fill(0); for (let q = 0; q < Math.min(kk, ds.length); q++) v[ds[q][1]] += 1 + 1e-6 / (1 + q); return amax(v); };
      const Dtr = SM.trn.map(([k]) => nbr(vec(k))), Dte = SM.tst.map(([k]) => nbr(vec(k))), fr = (Dl, L1, kk) => (L1.length ? L1.filter(([, c], q) => vote(Dl[q], kk) === c).length / L1.length : NaN);
      for (let kk = 1; kk <= 15; kk += 2) cur.push([kk, fr(Dtr, SM.trn, kk), fr(Dte, SM.tst, kk)]);
      finish(toCls(cls.knn(PS, so, Math.round(+P.k), BD))); }
    else { const R = rx(hash(st.seed, "nn", st.ss, Math.round(+P.hid))), Xs = SM.trn.map(([k]) => vec(k)), ys = SM.trn.map((q) => q[1]), Xt = SM.tst.map(([k]) => vec(k)), yt = SM.tst.map((q) => q[1]);
      NN = mlpNew(FE.length, Math.round(+P.hid), NCL(), R); tr = { ep: 0, E: Math.round(+P.ep), R, Xs, ys, Xt, yt, t: 0 }; map = null; A = null; At = null; oaTr = NaN; chart(); board(); }
  }
  function nnStep(ms) {
    const t0 = performance.now(), acc = (Xa, ya) => (Xa.length ? Xa.filter((x, q) => amax(mlpFwd(NN, x)) === ya[q]).length / Xa.length : NaN);
    while (tr && tr.ep < tr.E && (ms == null || performance.now() - t0 < ms)) { mlpEpoch(NN, tr.Xs, tr.ys, tr.R); tr.ep++; if (tr.ep % 5 === 0 || tr.ep === tr.E) cur.push([tr.ep, acc(tr.Xs, tr.ys), acc(tr.Xt, tr.yt)]); }
    if (tr && tr.ep >= tr.E) { tr = null; const m = new Uint8Array(NPX), x = new Array(FE.length);
      for (let k = 0; k < NPX; k++) { for (let i = 0; i < FE.length; i++) x[i] = FE[i][1][k]; m[k] = amax(mlpFwd(NN, x)); } finish(m); }
  }
  function chart() {
    const XL = { rf: ["Модны тоо", [0, 42]], knn: ["Хөршийн тоо k", [0, 16]], nn: ["Сургалтын эрин", [0, Math.max(20, Math.round(+P.ep))]] }[P.alg];
    X.chartCfg({ x: XL[0], xr: XL[1] }); X.plotSet(0, cur.filter((r) => Number.isFinite(r[1])).map((r) => [r[0], +(r[1] * 100).toFixed(1)]));
    X.plotSet(1, cur.filter((r) => Number.isFinite(r[2])).map((r) => [r[0], +(r[2] * 100).toFixed(1)]));
  }
  function paint() {
    const v = P.view, tc = comp(s1, "tc");
    S.paint(v === "tc" || !map ? tc : v === "truth" ? (k) => crgb(lc.cls[lc.cover[k]]) : v === "err" ? (k) => (map[k] === lc.cover[k] ? mix3(tc(k), [240, 240, 240], 0.6) : [220, 38, 38])
      : (k) => crgb(lc.cls[map[k]]), v === "tc" ? null : (c, s) => { for (const [L1, col] of [[SM.trn, "#ffffff"], [SM.tst, "#0f172a"]]) {
        c.fillStyle = col; c.strokeStyle = col === "#ffffff" ? "#0f172a" : "#ffffff"; c.lineWidth = 1;
        for (const [k] of L1) { const x = (k % GW) * s, y = ((k / GW) | 0) * s; c.fillRect(x + 0.5, y + 0.5, s - 1, s - 1); c.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1); } } });
  }
  function board() {
    S.draw((c, Wc) => {
      const nc = NCL(), busy = !!tr; bHead(c, Wc, `${AIA[AIK.indexOf(P.alg)][1]} · ${FE.length} шинж${P.z ? " (z)" : ""} · ${P.samp === "pix" ? "санамсаргүй пиксел" : "полигон"}`,
        busy ? `Сургаж байна: ${tr.ep}/${tr.E} эрин` : `Сургалт ${SM.trn.length} · шалгалт ${SM.tst.length} пиксел`);
      if (map) { px((k) => crgb(lc.cls[map[k]])); bMap(c, 18, 64, 540, 324, "Ангилсан зураг (цагаан — сургалтын, хар — шалгах дээж)");
        for (const [L1, col] of [[SM.trn, "#ffffff"], [SM.tst, "#0f172a"]]) { c.fillStyle = col; for (const [k] of L1) c.fillRect(18 + (k % GW) * 4.5 + 0.5, 64 + ((k / GW) | 0) * 4.5 + 0.5, 3.5, 3.5); } }
      else { c.fillStyle = "#e2e8f0"; c.fillRect(18, 64, 540, 324); tx(c, busy ? "Нейрон сүлжээг сургаж байна…" : "Ангилал хийгээгүй", 288, 226, { s: 22, w: 700, c: "#475569", a: "center" }); }
      bKeys(c, 18, 412, 540, lc.cls.map((q, i) => [`${i + 1} ${nmC(q)}`, SPEC[q]?.col || "#94a3b8"]), 3, 16);
      tx(c, `Шинж: ${FE.map((q) => q[0]).join(", ")}`, 18, 500, { s: 15, w: 600, c: "#475569", max: 540 });
      bStat(c, 18, 530, 540, [["OA: сургалт · шалгалт · бүх зураг", `${pc(oaTr, 0)} · ${pc(At?.oa, 0)} · ${pc(A?.oa, 0)} %`]], 18);
      tx(c, "Шалгах дээжийн алдааны матриц (мөр — үнэн, багана — ангилсан)", 584, 76, { s: 16, w: 800, c: "#334155", max: 424 });
      const cs = 360 / nc, x0 = 628, y0 = 112;
      if (At) { heat(c, x0, y0, 360, 360, At.cm.map((r) => { const s = r.reduce((a, b) => a + b, 0) || 1; return r.map((v) => v / s); }), { min: 0, max: 1, ramp: "cool", txt: (v, i, j) => String(At.cm[i][j]) }); }
      else { c.fillStyle = "#e2e8f0"; c.fillRect(x0, y0, 360, 360); }
      for (let q = 0; q < nc; q++) { tx(c, String(q + 1), x0 - 14, y0 + (q + 0.5) * cs, { s: 15, w: 800, c: "#334155", a: "center" });
        tx(c, String(q + 1), x0 + (q + 0.5) * cs, y0 - 12, { s: 15, w: 800, c: "#334155", a: "center" }); }
      bStat(c, 584, 500, 424, [["Шалгалтын OA · κ", `${pc(At?.oa)} % · ${nf(At?.kappa, 3)}`], ["Бүх зургийн OA · κ", `${pc(A?.oa)} % · ${nf(A?.kappa, 3)}`]], 18);
    });
  }
  function score() {
    const Lg = st.log, al = new Set(Lg.map((r) => r[0])), best = Lg.reduce((m, r) => Math.max(m, r[11]), 0);
    const c1 = al.size >= 3, c2 = best >= 0.9, c3 = Lg.some((a) => Lg.some((b) => a[0] === b[0] && b[4] >= 2 * a[4]));
    const c4 = Lg.some((a) => Lg.some((b) => a[0] === b[0] && a[3] === b[3] && (a[1] !== b[1] || a[2] !== b[2])));
    const c5 = new Set(Lg.map((r) => r[3])).size >= 2, s0 = c1 * 25 + c2 * 20 + c3 * 15 + c4 * 20 + c5 * 20;
    const gap = (q) => { const a = Lg.filter((r) => r[3] === q); return a.length ? a.reduce((s, r) => s + (r[11] - r[12]), 0) / a.length : NaN; };
    X.result(`<b>Дүгнэлт — ${s0}/100</b><br>${ok(c1)} Гурван алгоритмыг (RF, kNN, NN) бүгдийг бүртгэсэн (25)<br>${ok(c2)} Шалгалтын OA ≥ 90 % (20): хамгийн сайн ${pc(best)} %<br>` +
      `${ok(c3)} Дээжийн тоог ≥ 2 дахин өөрчилж харьцуулсан (15)<br>${ok(c4)} Шинж эсвэл стандартчиллыг өөрчилж харьцуулсан (20)<br>${ok(c5)} Санамсаргүй пиксел ба полигон дээжийг харьцуулсан (20)<br>` +
      `Шалгалтын OA − бүх зургийн OA: пиксел ${pc(gap(0))} пункт, полигон ${pc(gap(1))} пункт — полигоны доторх хөрш пикселүүд хоорондоо төстэй (орон зайн автокорреляц) тул ` +
      "шалгалтын нарийвчлалыг хэтрүүлдэг. Дулааны суваг (Кельвин) стандартчлалгүй бол k-хөрш, нейрон сүлжээнд бусад шинжийг дарж алдааг ихэсгэдэг; санамсаргүй ой хэмжээсээс хамаардаггүй.");
    X.step(5);
  }
  return {
    title: "Машин сургалтаар ангилах: санамсаргүй ой, k-хөрш, нейрон сүлжээ",
    goal: "Олон сувгийн зургийг <b>санамсаргүй ой</b>, <b>k-хөрш</b>, <b>нейрон сүлжээ</b>-гээр ангилах; <b>сургалтын ба шалгах дээж</b>-ийг (санамсаргүй пиксел, полигон) бэлтгэж, " +
      "<b>алдааны матриц</b>, нарийвчлал (OA, κ)-аар үнэлэх; шинжийн сонголт, стандартчилал, дээжийн тоо, загварын параметрийн нөлөөг сургалтын муруйгаар харьцуулах.",
    kit: ["Зун (7-р сар) ба хаврын (5-р сар) олон сувгийн зураг 120 × 72", "Индекс (NDVI, NDWI, NDBI), дулааны суваг", "Лавлах бүрхэвч (9 анги)", "Санамсаргүй ой, k-хөрш, нейрон сүлжээ (JS)",
      "Алдааны матриц, сургалтын муруй"],
    theory: "<b>Санамсаргүй ой:</b> олон шийдвэрийн мод — мод бүр дээжийн санамсаргүй давталт (bootstrap), зангилаа бүрт шинжийн санамсаргүй дэд олонлог; ангиллыг саналаар. Шинжийн хэмжээсээс хамаарахгүй.<br>" +
      "<b>k-хөрш:</b> шинжийн орон зайд хамгийн ойр k сургалтын пикселийн олонхоор; зай (Евклид) нь хэмжээстэй тул <b>стандартчилал</b> (z = (x − μ)/σ) чухал.<br>" +
      "<b>Нейрон сүлжээ:</b> оролт → далд давхарга (tanh) → softmax; кросс-энтропи алдааг Adam аргаар бууруулна; эрин бүрт сургалтын ба шалгах нарийвчлалыг харж хэт тааруулалтыг (overfitting) илрүүлнэ.<br>" +
      "<b>Дээж:</b> сургалтын дээжээр загварыг сургаж, <b>тусдаа</b> шалгах дээжээр үнэлнэ. Полигоноор авсан хөрш пикселүүд хоорондоо төстэй тул шалгах дээж ижил полигоноос бол нарийвчлал хэтэрнэ.<br>" +
      "<b>Олон огноо:</b> хаврын зураг тариалан (хөрс) ба навчит модыг (ногоон) ялгана. Зураг — сургалтын (синтетик) утга.",
    safety: "Компьютерийн ажил. Сургалтын дээжийг хээрт цуглуулахдаа хувийн эзэмшлийн газар, тариалангийн талбайд зөвшөөрөлгүй бүү нэвтэр. " +
      "Загварын нарийвчлалыг зөвхөн бие даасан шалгах дээжээр мэдээл; сургалтын дээжийн нарийвчлалыг үр дүн гэж бүү танилцуул.",
    steps: ["«Санамсаргүй ой»-гоор 7 оптик сувгаар ангилж, алдааны матриц ба «Хэмжилт бүртгэх».", "k-хөрш ба нейрон сүлжээгээр давтаж, сургалтын муруйг (мод, k, эрин) харьцуулна.",
      "Шинжийг (индекс, хаврын суваг, дулааны суваг) нэмж, стандартчиллыг асааж/унтрааж бүртгэнэ.", "Дээжийн тоог өөрчилж (жишээ нь 10 → 40) нарийвчлалын өөрчлөлтийг бүртгэнэ.",
      "Полигон дээж рүү шилжүүлж, шалгалтын ба бүх зургийн нарийвчлалын зөрүүг харна.", "«Дүгнэлт» — оноо ба дүгнэлт."],
    params: [
      { k: "alg", n: "Алгоритм", opts: AIA, v: "rf" },
      { k: "feat", n: "Шинж (суваг)", opts: AIF, v: "opt" },
      { k: "z", n: "Стандартчилах (z-оноо)", bool: true, v: false },
      { k: "samp", n: "Дээж авах арга", opts: [["pix", "Санамсаргүй пиксел (давхаргалсан)"], ["poly", "Полигон (бөөгнөрсөн пиксел)"]], v: "pix" },
      { k: "n", n: "Анги тус бүрийн дээж", min: 10, max: 60, step: 10, v: 30 },
      { k: "test", n: "Шалгах дээжийн хувь", u: "%", min: 20, max: 50, step: 10, v: 30 },
      { k: "trees", n: "Модны тоо (RF)", min: 5, max: 40, step: 5, v: 15 },
      { k: "k", n: "Хөршийн тоо k (kNN)", min: 1, max: 15, step: 2, v: 5 },
      { k: "hid", n: "Далд нейроны тоо (NN)", min: 4, max: 32, step: 4, v: 12 },
      { k: "ep", n: "Сургалтын эрин (NN)", min: 20, max: 200, step: 20, v: 100 },
      { k: "view", n: "Гадаргын зураг", opts: [["cls", "Ангилсан зураг"], ["truth", "Лавлах бүрхэвч"], ["err", "Алдаа"], ["tc", "Байгалийн өнгө"]], v: "cls" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "rs", n: "Шинэ дээж", icon: "reset" }, { k: "new", n: "Шинэ газар", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Модны тоо", y: "Нарийвчлал (OA), %", type: "line", xr: [0, 42], yr: [30, 100], series: [{ n: "Сургалтын", c: "#94a3b8" }, { n: "Шалгалтын", c: "#2563eb" }] },
    cols: ["Алгоритм", "Шинж", "z", "Дээж", "n", "Параметр", "OA сург., %", "OA шалг., %", "OA зураг, %", "κ шалг."],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.ss = 1; st.log = []; X.clearRows(); X.result(null); vis(); build(); },
    onParam(k) {
      if (k === "view") { paint(); return; }
      if (k === "feat" || k === "z") { feats(); run(); X.step(2); } else if (k === "samp" || k === "n" || k === "test") { sample(); X.step(k === "samp" ? 4 : 3); }
      else if (k === "alg") { vis(); run(); X.step(1); } else if ((k === "trees" && P.alg === "rf") || (k === "k" && P.alg === "knn") || ((k === "hid" || k === "ep") && P.alg === "nn")) { run(); X.step(1); }
    },
    onAction(k) {
      if (k === "rec") { if (tr || !map) { X.note("Нейрон сүлжээний сургалт дуусаагүй байна — түр хүлээнэ үү", true); return; }
        const ai = AIK.indexOf(P.alg), pv = P.alg === "rf" ? `${P.trees} мод` : P.alg === "knn" ? `k = ${P.k}` : `${P.hid} нейрон, ${P.ep} эрин`;
        X.row([AISH[P.alg], AIF[AFK.indexOf(P.feat)][1], P.z ? "тийм" : "үгүй", P.samp === "pix" ? "пиксел" : "полигон", String(P.n), pv, pc(oaTr), pc(At.oa), pc(A.oa), nf(At.kappa, 3)]);
        st.log.push([ai, AFK.indexOf(P.feat), bit(P.z), P.samp === "pix" ? 0 : 1, +P.n, +P.test, +P.trees, +P.k, +P.hid, +P.ep, +(oaTr || 0).toFixed(4), +(At.oa || 0).toFixed(4), +(A.oa || 0).toFixed(4),
          +(Number.isFinite(At.kappa) ? At.kappa : 0).toFixed(4)]);
        if (st.log.length > 60) st.log.shift(); X.step(1); X.note(`Бүртгэв: ${AISH[P.alg]} — шалгалтын OA ${pc(At.oa)} %, бүх зураг ${pc(A.oa)} %`); }
      else if (k === "rs") { st.ss = (st.ss % 9999) + 1; sample(); S.scan(); X.note("Шинэ дээж авав"); }
      else if (k === "new") { st.seed = seed0(); st.ss = 1; build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick() {
      if (!tr) return; nnStep(8); if (!tr) return; if ((cnt = (cnt + 1) % 4) === 0) { chart(); board(); }
    },
    read: () => [["Алгоритм", AISH[P.alg]], ["Шинжийн тоо", String(FE ? FE.length : 0)], ["Сургалт / шалгах дээж", SM ? `${SM.trn.length} / ${SM.tst.length}` : "—"], ["Сургалтын OA", pc(oaTr), "%"],
      ["Шалгалтын OA", pc(At?.oa), "%"], ["Шалгалтын κ", nf(At?.kappa, 3)], ["Бүх зургийн OA", pc(A?.oa), "%"], ["NN сургалт", tr ? `${tr.ep} / ${tr.E} эрин` : P.alg === "nn" ? "дууссан" : "—"]],
    busy: () => !!tr,
    snap: () => pack({ seed: st.seed, ss: st.ss, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.ss = Math.round(num(s.ss, 1, 9999, 1));
      st.log = keepLog(s.log, 60, (r) => (r.length >= 14 ? [Math.round(num(r[0], 0, 2, 0)), Math.round(num(r[1], 0, 3, 0)), bit(r[2]), bit(r[3]), num(r[4], 1, 100, 10), num(r[5], 0, 100, 30),
        num(r[6], 1, 100, 20), num(r[7], 1, 30, 5), num(r[8], 1, 64, 12), num(r[9], 1, 500, 100), num(r[10], 0, 1, 0), num(r[11], 0, 1, 0), num(r[12], 0, 1, 0), num(r[13], -1, 1, 0)] : null));
      vis(); if (sd !== st.seed || !lc) { st.seed = sd; build(); } else { feats(); sample(); } if (tr) nnStep(null);
    },
    dispose() { tr = null; },
  };
  function vis() { X.paramVis("trees", P.alg === "rf"); X.paramVis("k", P.alg === "knn"); X.paramVis("hid", P.alg === "nn"); X.paramVis("ep", P.alg === "nn"); }
};

GK.engine("grsb", M);
})();
