/* surgalt.mn — лабораторийн хөдөлгүүр «gclm»: цаг уур, уур амьсгалын лаборатори (уур амьсгалын бүсчлэл, дулаарал, ган, цөлжилт, халуун).
   koppen  — станцын сарын T, P-ээс Уолтер–Лийтийн климатограмм, Кёппений шийдвэрийн модоор ангиллыг хэрэглэгч өөрөө сонгож шалгана;
             бөмбөрцөг дээр D.climate ЗАГВАРААС (3° тор) бүсийн тархалт, бүлгийн талбайн хувь — лавлах утгатай харьцуулна; нууц цэг (seed), бөмбөрцөг дээр дарах.
   warm    — температурын аномали ба CO₂ (Килингийн муруй)-ийн СУРГАЛТЫН цуваа (ойролцоо): шугаман хандлага, T ~ ln CO₂ регресс; мөс-альбедо, усны уурын
             холбоотой Будыкогийн энергийн тэнцвэрийн загвар (90 өргөргийн бүс) — тэнцвэрийн мэдрэмж, мөсөн бүрхүүлийн хил (3D бөмбөрцөг дээр багасна).
   drought — сарын хур тунадасны 40 жилийн цуваа (станцын норм + seed аномали) → SPI-1/3/6/12 (гамма → хэвийн), гангийн үйл явдал (тоо, үргэлжлэх хугацаа,
             хэмжээ, эрчим), хөрсний чийг (хувин загвар) ба NDVI-тэй корреляц.
   desert  — P/PET хуурайшлын индекс: Торнтвейт, Харгривс, ФАО-56 Пенман–Монтейт (салхи, чийгшил), UNEP-ийн ангилал, хур тунадасны хэлбэлзэл (CV), мэдрэмжийн туршилт.
   heat    — хотын дулааны арал (цагийн явц, ногоон байгууламж), Ротфуссын халуунхны индекс (психрометрийн хэмжилтээс), халуун давалгааны тодорхойлолт
             (TX90p ба үнэмлэхүй босго, HWN/HWF/HWD/HWA), эрүүл мэндийн эрсдэлийн зураг (аюул × өртөлт × эмзэг байдал).
   dmap    — Монголын сар бүрийн SPI-ийн растер (D.MN.climate норм + seed аномали), NDVI аномали, гангийн бүсийн талбай ба төвийн шилжилт (3D DEM дээр). */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE;
const { clamp, lerp, nf, pack, seed0, tx, plot } = KIT, { rx, hash, st: ST } = BIZ;
const { cmap, cmapHex, lut, legendBar, textFit, h2r, insol, gstats } = GK;

/* ======================= нийтлэг туслахууд ======================= */
const D2R = Math.PI / 180, R2D = 180 / Math.PI, TAU = Math.PI * 2;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const sum = (a) => { let s = 0; for (const v of a) s += v; return s; }, mean = (a) => (a.length ? sum(a) / a.length : NaN);
const DIM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MID = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349];
const MS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
const R2 = (seed, ...tags) => rx(hash(seed, ...tags));
const sgn = (v, d = 1) => { if (!Number.isFinite(v)) return "—"; const a = Math.abs(v); return a < 0.5 * 10 ** -d ? (0).toFixed(d) : (v > 0 ? "+" : "−") + a.toFixed(d); };
const arrN = (v, n, a, b, d) => (Array.isArray(v) ? v.slice(0, n).map((x) => num(x, a, b, d)) : []);
// гамма тархалт: P(a, x) — регуляржсан доод бүрэн бус гамма (χ²-ийн тархалтаар); Томын (1958) ойролцоо ҮМҮ үнэлгээ; урвуу — хоёртын хайлт
const gP = (a, x) => (x > 0 ? ST.chi2Cdf(2 * x, 2 * a) : 0);
function gfit(xs) {
  const nz = xs.filter((v) => v > 0), n = xs.length, q = n ? (n - nz.length) / n : 0;
  if (nz.length < 3) return { a: 1, b: Math.max(1e-3, mean(nz) || 1), q };
  const m = mean(nz), A = Math.log(m) - mean(nz.map(Math.log)), a = A > 1e-6 ? Math.min(200, (1 + Math.sqrt(1 + 4 * A / 3)) / (4 * A)) : 200;
  return { a, b: m / a, q };
}
const spiOf = (x, f) => clamp(ST.PhiInv(clamp(f.q + (1 - f.q) * gP(f.a, x / f.b), 1e-6, 1 - 1e-6)), -3.5, 3.5);
function ginv(u, a, b) {
  let lo = 0, hi = Math.max(1e-3, a * b * 6); for (let k = 0; k < 40 && gP(a, hi / b) < u; k++) hi *= 2;
  for (let k = 0; k < 44; k++) { const m = (lo + hi) / 2; if (gP(a, m / b) < u) lo = m; else hi = m; } return (lo + hi) / 2;
}
// шугаман хандлага: [[x, y] …] → {b (налуу), a, r2, n}
function trend(pts) {
  const P = pts.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])), n = P.length; if (n < 3) return { b: NaN, a: NaN, r2: NaN, n };
  const r = ST.ols(P.map((p) => p[0]), P.map((p) => p[1])); return r.ok ? { b: r.b[1], a: r.b[0], r2: r.r2, n, se: r.se[1] } : { b: NaN, a: NaN, r2: NaN, n };
}
// өдрийн урт (цаг) — сарын дунд өдрөөр
const dayLen = (lat, m) => { const s = GK.sun(clamp(lat, -66, 66), MID[m]); return Number.isFinite(s.dayLen) ? s.dayLen : 12; };
// ---- канвас ----
const bg = (c, W, H, col = "#f8fafc") => { c.fillStyle = col; c.fillRect(0, 0, W, H); };
const box = (c, x, y, w, h, fill, stroke) => { c.fillStyle = fill; c.fillRect(x, y, w, h); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); } };
const T1 = (c, s, x, y, px, col = "#0f172a", a = "left", w = 700, max) => tx(c, s, x, y, { s: px, w, c: col, a, b: "middle", max });
/* Уолтер–Лийтийн климатограмм: T (°C, зүүн тэнхлэг) ба P (мм, баруун; 10 °C = 20 мм, 100 мм-ээс дээш 1:10 шахна). P < 2T — хуурай үе (улбар шар) */
function climo(c, x, y, w, h, t, p, o = {}) {
  const fs = o.fs || 15, l = fs * 2.6, r = fs * 3, tp = fs * 1.4, bt = fs * 1.7, pw = w - l - r, ph = h - tp - bt;
  const yp = (P) => (P <= 100 ? P / 2 : 50 + (P - 100) / 20), lo = Math.min(0, Math.floor(Math.min(...t) / 10) * 10), hi = Math.max(30, Math.ceil(Math.max(...t, ...p.map(yp)) / 10) * 10);
  const X0 = x + l, Y = (v) => y + tp + ph - (v - lo) / (hi - lo) * ph, Xm = (m) => X0 + (m + 0.5) / 12 * pw;
  box(c, X0, y + tp, pw, ph, "#ffffff", "#94a3b8"); c.lineWidth = 1;
  for (let v = lo; v <= hi; v += 10) { c.strokeStyle = v === 0 ? "#64748b" : "#e2e8f0"; c.beginPath(); c.moveTo(X0, Y(v)); c.lineTo(X0 + pw, Y(v)); c.stroke();
    T1(c, String(v), X0 - 5, Y(v), fs * 0.85, "#b91c1c", "right", 600); if (v >= 0) T1(c, String(v <= 50 ? v * 2 : 100 + (v - 50) * 20), X0 + pw + 5, Y(v), fs * 0.85, "#1d4ed8", "left", 600); }
  for (let m = 0; m < 12; m++) T1(c, MS[m], Xm(m), y + tp + ph + fs * 0.75, fs * 0.8, "#475569", "center", 600);
  // хуурай/чийглэг үе — сар бүрийн хооронд 24 дэд алхам
  for (let q = 0; q < 11 * 8; q++) { const m = q / 8, a = Math.floor(m), f = m - a, tv = lerp(t[a], t[a + 1], f), pv = yp(lerp(p[a], p[a + 1], f)), xx = Xm(m);
    if (Math.abs(pv - Math.max(tv, 0)) < 0.05 && pv < 0.05) continue; c.fillStyle = pv < tv ? "rgba(245,158,11,.55)" : "rgba(59,130,246,.25)";
    c.fillRect(xx, Math.min(Y(pv), Y(tv)), pw / 96 + 0.6, Math.abs(Y(pv) - Y(tv))); }
  const line = (vals, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); vals.forEach((v, m) => (m ? c.lineTo(Xm(m), Y(v)) : c.moveTo(Xm(m), Y(v)))); c.stroke(); };
  line(p.map(yp), "#1d4ed8", fs * 0.2); line(t, "#dc2626", fs * 0.22);
  if (o.title) T1(c, o.title, x + 4, y + fs * 0.6, fs, "#0f172a", "left", 800, w - 8);
  T1(c, "°C", X0 - 4, y + tp - fs * 0.35, fs * 0.8, "#b91c1c", "right"); T1(c, "мм", X0 + pw + 4, y + tp - fs * 0.35, fs * 0.8, "#1d4ed8");
}
// газрын бүрхэвч, нуурыг тэгш өнцөгт проекцын канваст зурах зам
function landPath(c, D, W, H) {
  const pp = (poly) => { poly.forEach(([lo, la], q) => { const px = (lo + 180) / 360 * W, py = (90 - la) / 180 * H; if (q) c.lineTo(px, py); else c.moveTo(px, py); }); c.closePath(); };
  c.beginPath(); for (const ct of D.W.cont) for (const pl of ct.polys || [ct.poly]) pp(pl); for (const s of D.W.isl) pp(s.poly);
  return (lakes) => { c.beginPath(); for (const lk of D.W.lakes) if (lk.poly && lk.poly.length > 2) pp(lk.poly); if (lakes) c.fill(); };
}
/* ---- 3D багаж (K.sculpt — нэг геометр) ---- */
const mkScreen = (K) => K.sculpt("gclm-scr", (s) => {
  for (const [x, z] of [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]]) s.box(0.07, 1.5, 0.07, x, 0, z, "#d6d3d1");
  s.box(1.05, 0.82, 0.8, 0, 1.5, 0, "#f8fafc"); for (let k = 0; k < 6; k++) s.box(1.07, 0.035, 0.03, 0, 1.56 + k * 0.125, 0.41, "#cbd5e1", { rx: 0.5 });
  s.box(1.2, 0.07, 0.95, 0, 2.32, 0, "#f1f5f9").box(0.06, 0.5, 0.06, 0, 1.68, 0.2, "#dc2626");
});
const mkGauge = (K) => K.sculpt("gclm-rg", (s) => { s.cyl(0.05, 0.05, 0.8, 0, 0, 0, "#57534e").cyl(0.2, 0.2, 0.7, 0, 0.8, 0, "#cbd5e1", { m: 1 }).cyl(0.23, 0.2, 0.08, 0, 1.5, 0, "#94a3b8", { m: 1 }); });
const mkMast = (K, h = 3) => K.sculpt("gclm-mast" + h, (s) => { s.cyl(0.05, 0.06, h, 0, 0, 0, "#9ca3af", { m: 1 }).box(0.5, 0.06, 0.5, 0, 0, 0, "#57534e").cyl(0.025, 0.025, 0.5, 0.25, h - 0.6, 0, "#9ca3af", { m: 1,
  rz: 1.57 })
  .box(0.12, 0.3, 0.05, 0.5, h - 0.75, 0, "#e5e7eb"); });
const mkCups = (K) => K.sculpt("gclm-cups", (s) => { s.cyl(0.04, 0.04, 0.12, 0, 0, 0, "#374151", { m: 1 });
  for (let k = 0; k < 3; k++) { const a = k * TAU / 3, x = Math.cos(a) * 0.32, z = Math.sin(a) * 0.32; s.rod([0, 0.08, 0], [x, 0.08, z], 0.012, "#64748b", { m: 1 }).sph(0.07, x, 0.08, z, "#111827", { sx: 0.6 }); } });
const mkPost = (K, w, h, col) => K.sculpt(`gclm-post|${w}|${h}|${col}`, (s) => s.cyl(0.04, 0.04, h, 0, 0, 0, "#57534e").box(w, 0.32, 0.04, 0, h, 0, col));

const M = {};

/* ======================= koppen — Кёппений ангилал ======================= */
const KCOL = { Af: "#0000fe", Am: "#0077ff", Aw: "#46a9fa", As: "#7cc4fb", BWh: "#fe0000", BWk: "#fe9695", BSh: "#f5a301", BSk: "#ffdb63", Csa: "#ffff00", Csb: "#c6c700",
  Csc: "#969600", Cwa: "#96ff96", Cwb: "#63c764", Cwc: "#329633", Cfa: "#c6ff4e", Cfb: "#66ff33", Cfc: "#33c701", Dsa: "#ff00fe", Dsb: "#c600c7", Dsc: "#963295", Dsd: "#966495",
  Dwa: "#abb1ff", Dwb: "#5a77db", Dwc: "#4c51b5", Dwd: "#320087", Dfa: "#00ffff", Dfb: "#38c7ff", Dfc: "#007e7d", Dfd: "#00455e", ET: "#b2b2b2", EF: "#686868" };
const KCODES = Object.keys(KCOL), GRP = ["A", "B", "C", "D", "E"], GCOL = { A: "#1d4ed8", B: "#f59e0b", C: "#16a34a", D: "#8b5cf6", E: "#94a3b8" };
const GREF = { A: 19, B: 29, C: 15, D: 22, E: 15 };   // дэлхийн хуурай газрын хувь — ойролцоо лавлах (1980–2016 оны ажиглалтын зураглал)
const CW = 180, CH = 90; let CLC = null;
// B-ийн босго P_B (мм): 20·T̄ + 280 (жилийн хурын ≥ 70 % зун) | + 140 | + 0 (≥ 70 % өвөл)
function pB(t, p, lat) {
  const S = lat >= 0 ? [3, 4, 5, 6, 7, 8] : [9, 10, 11, 0, 1, 2], Pn = sum(p), Ps = sum(S.map((i) => p[i])), Pw = Pn - Ps;
  return { pb: 20 * mean(t) + (Pw >= 0.7 * Pn ? 0 : Ps >= 0.7 * Pn ? 280 : 140), add: Pw >= 0.7 * Pn ? 0 : Ps >= 0.7 * Pn ? 280 : 140, ps: Ps, pw: Pw, S };
}
// D.climate загвараас 2° торын климатын кэш (хуурай газар): Кёппен, T̄, P, хамгийн дулаан/хүйтэн сар, P/P_B, биом
function climCache(D) {
  if (CLC) return CLC;
  const N = CW * CH, land = D.landMask(CW, CH), kc = new Int16Array(N).fill(-1), ta = new Float32Array(N).fill(NaN), pa = new Float32Array(N).fill(NaN), tw = new Float32Array(N).fill(NaN);
  const tc = new Float32Array(N).fill(NaN), rb = new Float32Array(N).fill(NaN), bc = new Array(N).fill(null), fr = { A: 0, B: 0, C: 0, D: 0, E: 0 }; let tot = 0;
  for (let j = 0; j < CH; j++) { const lat = 90 - (j + 0.5) * 180 / CH, w = Math.cos(lat * D2R);
    for (let i = 0; i < CW; i++) { const k = j * CW + i; if (!land[k]) continue; const lon = -180 + (i + 0.5) * 360 / CW, y = D.climYear(lon, lat), q = D.koppen(y.t, y.p, lat);
      kc[k] = KCODES.indexOf(q.code); ta[k] = mean(y.t); pa[k] = sum(y.p); tw[k] = Math.max(...y.t); tc[k] = Math.min(...y.t); rb[k] = pa[k] / Math.max(1, pB(y.t, y.p, lat).pb);
      bc[k] = D.biomeTP(ta[k], pa[k], tw[k] < 0 || lat < -62, tw[k]).col; fr[q.code[0]] += w; tot += w; } }
  for (const g of GRP) fr[g] = tot ? fr[g] / tot * 100 : 0;
  CLC = { land, kc, ta, pa, tw, tc, rb, bc, fr }; return CLC;
}
// растерыг (CW × CH) хуурай газрын хилээр тасалж бөмбөрцгийн канваст: далайн нүдийг хөршийн өнгөөр дүүргээд газрын замаар clip
function paintRaster(c, D, W, H, colOf) {
  const C = climCache(D), cv = document.createElement("canvas"); cv.width = CW; cv.height = CH; const x = cv.getContext("2d"), im = x.createImageData(CW, CH), d = im.data, has = new Uint8Array(CW * CH);
  for (let k = 0; k < CW * CH; k++) { if (C.kc[k] < 0) continue; const col = colOf(k); if (!col) continue; d[k * 4] = col[0]; d[k * 4 + 1] = col[1]; d[k * 4 + 2] = col[2]; d[k * 4 + 3] = 255; has[k] = 1; }
  for (let it = 0; it < 2; it++) { const h2 = has.slice(); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const k = j * CW + i; if (h2[k]) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = (i + a + CW) % CW, jj = j + b; if (jj < 0 || jj >= CH) continue; const q = jj * CW + ii; if (!h2[q]) continue;
      d.copyWithin(k * 4, q * 4, q * 4 + 4); has[k] = 1; break; } } }
  x.putImageData(im, 0, 0); c.fillStyle = "#16263d"; c.fillRect(0, 0, W, H); const lakes = landPath(c, D, W, H); c.save(); c.clip(); c.fillStyle = "#d6c79a"; c.fillRect(0, 0, W, H); c.imageSmoothingEnabled = false;
    c.drawImage(cv, 0, 0, W, H); c.restore();
  c.strokeStyle = "rgba(15,23,42,.55)"; c.lineWidth = W / 1400; c.stroke(); c.fillStyle = "#3b82c4"; lakes(true);
}
M.koppen = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, STN = D.STN, SK = STN.map((_, i) => "s" + i);
  const L2 = { A: ["f", "m", "w", "s"], B: ["W", "S"], C: ["s", "w", "f"], D: ["s", "w", "f"], E: ["T", "F"] }, L3 = { A: ["-"], B: ["h", "k"], C: ["a", "b", "c"], D: ["a", "b", "c", "d"], E: ["-"] };
  const st = { seed: seed0(), mys: 1, pick: null, log: [], maps: [], picks: 0 };
  let S = null, res = null, C = null, mk = null, rot = 0;
  // 3D: бөмбөрцөг (тавиуртай), самбар, цаг уурын станцын хашлага, хур тунадас хэмжигч
  const gl = G.globe({ r: 2.25, at: [-3.75, 3.05, -0.7], paint: (c, W, H) => paintMap(c, W, H) });
  X.add(K.sculpt("gclm-gstand", (s) => s.cyl(0.9, 1.1, 0.18, 0, 0, 0, "#3f3a36").cyl(0.07, 0.07, 0.65, 0, 0.18, 0, "#a8a29e", { m: 1 })), -3.75, 0, -0.7);
  X.tag(gl.mesh, "Бөмбөрцөг — Кёппений бүс (загварчилсан, 2°); дарж цэг сонгоно", () => pickGlobe());
  const bd = G.board(1024, 640, { w: 7.6, at: [3.55, 0, -0.9], tilt: -0.2, title: "Климатограмм ба шийдвэрийн мод" });
  X.add(mkScreen(K), -0.35, 0, 1.9, 0.2); X.add(mkGauge(K), 0.75, 0, 2.3); const lS = K.label("Цаг уурын хашлага", [-0.35, 2.7, 1.9], { wide: true });
  const ov = X.overlay({ title: "", w: SM ? 172 : 300, h: SM ? 52 : 70 });
  function sample() {
    const v = P.stn;
    if (v === "x" || v === "g") { // загвараас: нууц (seed) эсвэл бөмбөрцөг дээр сонгосон цэг
      let at = v === "g" ? st.pick : null;
      if (!at) { const Cc = climCache(D), R = R2(st.seed, st.mys), land = []; for (let k = 0; k < CW * CH; k++) if (Cc.kc[k] >= 0 && Math.abs(90 - (Math.floor(k / CW) + 0.5) * 180 / CH) < 75) land.push(k);
        const k = land[Math.floor(R() * land.length)], i = k % CW, j = Math.floor(k / CW); at = [+(-180 + (i + R()) * 360 / CW).toFixed(2), +(90 - (j + R()) * 180 / CH).toFixed(2)]; }
      const y = D.climYear(at[0], at[1]); return { name: v === "g" ? `Сонгосон цэг (${nf(at[1], 1)}°, ${nf(at[0], 1)}°)` : `Нууц цэг №${st.mys}`, at, elev: Math.max(0, Math.round(D.W.elev(at[0], at[1]))),
        t: y.t.map((q) => +q.toFixed(1)), p: y.p.map((q) => +q.toFixed(1)), kind: v === "g" ? 2 : 1 };
    }
    const s = STN[Math.max(0, SK.indexOf(v))]; return { name: s.name, at: s.at, elev: s.elev, t: s.t, p: s.p, kind: 0 };
  }
  function calc() {
    S = sample(); const t = S.t, p = S.p, lat = S.at[1], b = pB(t, p, lat), q = D.koppen(t, p, lat), Wn = b.S.map((i) => (i + 6) % 12);
    C = { code: q.code, name: q.name, tm: mean(t), pn: sum(p), tw: Math.max(...t), tc: Math.min(...t), pb: b.pb, add: b.add, ps: b.ps, pw: b.pw, pmin: Math.min(...p),
      psn: Math.min(...b.S.map((i) => p[i])), psx: Math.max(...b.S.map((i) => p[i])), pwn: Math.min(...Wn.map((i) => p[i])), pwx: Math.max(...Wn.map((i) => p[i])), m10: t.filter((v) => v >= 10).length };
    res = null; X.chartCfg({ series: [{ n: "T, °C", c: "#dc2626" }, { n: "P/2, мм (10 °C = 20 мм)", c: "#1d4ed8" }] });
    X.plotSet(0, t.map((v, m) => [m + 1, v])); X.plotSet(1, p.map((v, m) => [m + 1, v / 2]));
    if (mk) gl.spin.remove(mk); mk = S.kind === 1 ? null : gl.marker(lat, S.at[0], "#ef4444", 0.08); rot = -Math.PI / 2 - S.at[0] * D2R;
    lS.set(S.kind === 1 ? "Нууц цэгийн өгөгдөл" : S.name + " — станц"); draw();
  }
  function pickGlobe() {
    const ray = G.ray(); if (!ray) return; const c0 = new T.Vector3(); gl.mesh.getWorldPosition(c0); const oc = ray.origin.clone().sub(c0), bq = oc.dot(ray.direction), cq = oc.lengthSq() - gl.r * gl.r, dq = bq * bq - cq;
    if (dq < 0) return; const pt = ray.origin.clone().addScaledVector(ray.direction, -bq - Math.sqrt(dq)), lp = gl.spin.worldToLocal(pt), lat = Math.asin(clamp(lp.y / gl.r, -1, 1)) * R2D, lon = Math.atan2(-lp.z,
      lp.x) * R2D;
    if (!D.W.isLand(lon, lat)) { X.note("Далай — хуурай газар дээр дарна уу", true); return; }
    st.pick = [+lon.toFixed(2), +lat.toFixed(2)]; st.picks++; if (P.stn !== "g") X.setParam("stn", "g"); fixPicks(); calc(); X.step(4);
  }
  function fixPicks() { // 1-р үсгээс хамаарч 2, 3-р үсгийн боломжит сонголтыг харуулна (хариу биш — бүтэц)
    const g = P.l1, a2 = g === "?" ? null : ["?"].concat(L2[g]), a3 = g === "?" ? null : ["?"].concat(L3[g]);
    X.paramVis("l2", true, a2); X.paramVis("l3", true, a3);
    if (a2 && !a2.includes(P.l2)) X.setParam("l2", "?"); if (a3 && !a3.includes(P.l3)) X.setParam("l3", "?");
  }
  const myCode = () => (P.l1 === "?" || P.l2 === "?" || P.l3 === "?" ? "" : P.l1 + P.l2 + (P.l3 === "-" ? "" : P.l3));
  function check() {
    const u = myCode(); if (!u) { X.note("Гурван алхмын үсгийг бүгдийг сонгоно уу", true); return; }
    const c = C.code, ok3 = [u[0] === c[0], u[1] === c[1], (u[2] || "") === (c[2] || "")], good = u === c;
    res = { u, good, ok3 }; if (S.kind === 1 && !mk) mk = gl.marker(S.at[1], S.at[0], "#ef4444", 0.08);
    const first = !st.log.some((r) => r[0] === S.name && r[1] === S.kind);
    if (first) { st.log.push([S.name, S.kind, c, u, ok3.filter(Boolean).length, +S.at[1].toFixed(2)]); if (st.log.length > 40) st.log.shift(); }
    X.row([S.name, nf(C.tm, 1), nf(C.pn, 0), nf(C.pb, 0), u, c, good ? "✓ зөв" : `✗ (${ok3.map((b) => (b ? "✓" : "✗")).join("")})`]);
    X.note(good ? `Зөв: ${c} — ${C.name}` : `Буруу: таных ${u}, зөв нь ${c} (${C.name})`, !good); X.step(good ? 2 : 1); draw();
  }
  function paintMap(c, W, H) {
    const m = P?.map || "k", Cc = climCache(D), G2 = { A: h2r(GCOL.A), B: h2r(GCOL.B), C: h2r(GCOL.C), D: h2r(GCOL.D), E: h2r(GCOL.E) }, KR = KCODES.map((k) => h2r(KCOL[k]));
    paintRaster(c, D, W, H, (k) => (m === "g" ? G2[KCODES[Cc.kc[k]][0]] : m === "r" ? cmap("div", clamp(Math.log2(Cc.rb[k]) / 2, -1, 1)) : m === "tc"
      ? cmap("temp", clamp((Cc.tc[k] + 40) / 70, 0, 1)) : KR[Cc.kc[k]]));
  }
  function legend() {
    const c = ov.ctx, W = ov.W, H = ov.H, m = P.map, Cc = climCache(D); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H); const LB = { s: 11, color: "#e2e8f0" };
    if (m === "r") { ov.title(SM ? "P / P_B (загвар)" : "Хуурайшлын харьцаа P / P_B (загвар): < 1 — B бүс"); legendBar(c, (t) => cmap("div", clamp(Math.log2(t) / 2, -1, 1)), 0.25, 4, 10, 8, W - 20, 14, "", LB); return; }
    if (m === "tc") { ov.title(SM ? "Хүйтэн сарын T, °C" : "Хамгийн хүйтэн сарын T, °C (C/D хил −3, A 18)"); legendBar(c, (t) => cmap("temp", clamp((t + 40) / 70, 0, 1)), -40, 30, 10, 8, W - 20, 14, "", LB); return; }
    ov.title(SM ? "Бүлгийн талбай, % (загвар)" : "Кёппений бүлэг — хуурай газрын талбай, % (загварчилсан)");
    const bw = (W - 16) / 5; c.font = FNT(11, 700); c.textAlign = "center"; c.textBaseline = "top";
    GRP.forEach((g, q) => { const x = 8 + q * bw; c.fillStyle = GCOL[g]; c.fillRect(x + 2, 4, bw - 4, 14); c.fillStyle = "#e2e8f0"; c.fillText(SM ? `${g} ${nf(Cc.fr[g], 0)}` : `${g} ${nf(Cc.fr[g], 0)}%`, x + bw / 2, 22);
      if (!SM) { c.fillStyle = "#94a3b8"; c.fillText(`лавл. ${GREF[g]}`, x + bw / 2, 38); } });
  }
  function draw() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, fs = SM ? 22 : 19; bg(c, W, H, "#fbfaf7"); const hid = S.kind === 1 && !res;
    climo(c, 10, 6, 452, H - 70, S.t, S.p, { fs, title: hid ? S.name : S.name + (S.kind === 0 ? ` · ${nf(S.at[1], 1)}°, ${nf(S.elev, 0)} м` : "") });
    T1(c, `T̄ = ${nf(C.tm, 1)} °C · P = ${nf(C.pn, 0)} мм/жил`, 14, H - 50, fs * 0.95, "#0f172a", "left", 700, 440);
    T1(c, `${hid ? "Өргөрөг " + nf(S.at[1], 0) + "° (" + (S.at[1] >= 0 ? "хойд" : "өмнөд") + " хагас)" : "Загварын/станцын норм"}`, 14, H - 24, fs * 0.8, "#475569", "left", 600, 440);
    // шийдвэрийн мод — алхам бүрийн асуулт ба тоон утга; шалгасны дараа замыг будна
    const x0 = 476, w0 = W - x0 - 10, code = C.code, g = code[0], path = res ? g : null, rh = (H - 60) / 6;
    T1(c, "Кёппений шийдвэрийн мод", x0, 20, fs * 1.05, "#0f172a", "left", 800, w0);
    const node = (k, q, val, on, yes) => { const y = 40 + k * rh, act = res && on, col = act ? (yes ? "#dcfce7" : "#f1f5f9") : "#ffffff";
      box(c, x0, y, w0, rh - 8, col, act ? "#16a34a" : "#cbd5e1"); T1(c, q, x0 + 8, y + rh * 0.28, fs * 0.82, "#0f172a", "left", 700, w0 - 16);
      T1(c, val, x0 + 8, y + rh * 0.62, fs * 0.8, "#334155", "left", 600, w0 - 16); if (act) T1(c, yes ? "ТИЙМ" : "ҮГҮЙ", x0 + w0 - 8, y + rh * 0.28, fs * 0.8, yes ? "#15803d" : "#64748b", "right", 800); };
    const reached = (k) => ({ 0: true, 1: g !== "E", 2: g !== "E" && g !== "B", 3: g === "C" || g === "D", 4: g !== "E", 5: g !== "E" && g !== "A" })[k];
    node(0, "1. Хамгийн дулаан сар < 10 °C? → E (ET: > 0 °C; EF: ≤ 0 °C)", `Хамгийн дулаан сар = ${nf(C.tw, 1)} °C`, reached(0), g === "E");
    node(1, `2. P < P_B? → B (W: P < P_B/2, үгүй бол S)`, `P = ${nf(C.pn, 0)} мм; P_B = 20·${nf(C.tm, 1)} + ${C.add} = ${nf(C.pb, 0)} мм`, reached(1), g === "B");
    node(2, "3. Хамгийн хүйтэн сар ≥ 18 °C? → A (f: Pмин ≥ 60; m: P ≥ 25(100 − Pмин))", `Хамгийн хүйтэн сар = ${nf(C.tc, 1)} °C; Pмин = ${nf(C.pmin, 0)} мм`, reached(2), g === "A");
    node(3, "4. Хамгийн хүйтэн сар > −3 °C? → C, үгүй бол D", `Хамгийн хүйтэн сар = ${nf(C.tc, 1)} °C`, reached(3), g === "C");
    node(4, "5. 2-р үсэг: s — зун хуурай · w — өвөл хуурай · f · B: W/S", `Зун: ${nf(C.psn, 0)}–${nf(C.psx, 0)} мм/сар · өвөл: ${nf(C.pwn, 0)}–${nf(C.pwx, 0)} мм/сар`, reached(4), !!path);
    node(5, "6. 3-р үсэг: a ≥ 22 °C · b ≥ 4 сар ≥ 10 °C · c · d ≤ −38 °C · B: h T̄ ≥ 18", `≥ 10 °C сар: ${C.m10} · дулаан ${nf(C.tw, 1)} · хүйтэн ${nf(C.tc, 1)} °C`, reached(5), !!path);
    if (res) { box(c, x0, H - 22 - fs, w0, fs + 14, res.good ? "#16a34a" : "#dc2626"); T1(c, `${res.good ? "✓" : "✗"} Таных: ${res.u} · Зөв: ${code} — ${C.name}`, x0 + 8, H - 15 - fs / 2, fs * 0.85, "#ffffff", "left",
      800, w0 - 16); }
    else T1(c, `Таны сонголт: ${myCode() || "—"} (дараа нь «Шалгах»)`, x0 + 8, H - 15 - fs / 2, fs * 0.85, "#475569", "left", 700, w0 - 16);
    bd.dirty();
  }
  function score() {
    const Lg = st.log, n = Lg.length, ex = Lg.filter((r) => r[2] === r[3]).length, grp = new Set(Lg.map((r) => r[2][0])), md = Lg.filter((r) => r[1] > 0), mdOk = md.some((r) => r[2] === r[3]);
    const acc = n ? ex / n * 100 : 0, c1 = n >= 6, c2 = grp.size >= 4, c3 = n >= 3 && acc >= 70, c4 = md.length >= 2 && mdOk, c5 = st.maps.length >= 2;
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0), Cc = climCache(D);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${n} цэгийг ангилж шалгасан (≥ 6, 25)<br>${ok(c2)} ${grp.size} үндсэн бүлэг (${[...grp].sort().join(", ") || "—"}) хамрагдсан (≥ 4, 20)<br>` +
      `${ok(c3)} Анхны оролдлогын бүрэн зөв: ${ex}/${n} = ${nf(acc, 0)} % (≥ 70 %, 25); үсгээр: ${nf(n ? sum(Lg.map((r) => r[4])) / (3 * n) * 100 : 0, 0)} %<br>` +
      `${ok(c4)} Загварын (нууц/сонгосон) ${md.length} цэг, дор хаяж нэг нь зөв (≥ 2, 15)<br>${ok(c5)} Бөмбөрцгийн ${st.maps.length} давхаргыг харсан (≥ 2, 15)<br>` +
      `Бүлгийн талбай (загвар / лавлах ойролцоо, %): ${GRP.map((g) => `${g} ${nf(Cc.fr[g], 0)}/${GREF[g]}`).join(" · ")} — загвар нь бүдүүвч тул B, A илүү, E бага гарна.`);
    X.step(5);
  }
  const MAPS = ["k", "g", "r", "tc"];
  return {
    title: "Кёппений ангилал: климатограмм, шийдвэрийн мод, бүсийн тархалт",
    goal: "Станцын сарын дундаж температур (T) ба хур тунадас (P)-аас <b>Уолтер–Лийтийн климатограмм</b> байгуулж, <b>Кёппений шийдвэрийн мод</b>-оор уур амьсгалын бүсийг " +
      "алхам алхмаар <b>өөрөө тодорхойлж</b> шалгах; бөмбөрцөг дээр бүсийн тархалт, бүлгийн талбайн хувийг лавлах утгатай харьцуулах.",
    kit: ["25 станцын климатын норм (ойролцоо)", "Уур амьсгалын загвар D.climate (нууц цэг, бөмбөрцөг)", "Цаг уурын хашлага, хур тунадас хэмжигч", "Бөмбөрцөг (2° тор, 4 давхарга)", "Климатограмм ба шийдвэрийн мод"],
    theory: "<b>Кёппен–Гейгер (Коттек 2006):</b> E — хамгийн дулаан сар < 10 °C (ET > 0, EF ≤ 0). B — жилийн хур P < P<sub>B</sub> = 20·T̄ + 280 (хурын ≥ 70 % зун), + 140 (жигд), + 0 (≥ 70 % өвөл); " +
      "W: P < P<sub>B</sub>/2, S; h: T̄ ≥ 18 °C, k. A — хамгийн хүйтэн сар ≥ 18 °C: f (Pмин ≥ 60 мм), m (P ≥ 25(100 − Pмин)), w/s. C — хамгийн хүйтэн сар > −3 °C, D — ≤ −3 °C.<br>" +
      "2-р үсэг (C, D): s — зуны хамгийн хуурай сар < 40 мм ба өвлийн хамгийн чийглэгийн 1/3-ээс бага; w — өвлийн хамгийн хуурай сар зуны хамгийн чийглэгийн 1/10-ээс бага; f — бусад.<br>" +
      "3-р үсэг: a — хамгийн дулаан сар ≥ 22 °C; b — ≥ 4 сар ≥ 10 °C; d — хамгийн хүйтэн сар ≤ −38 °C (D); c — бусад. Зун/өвлийг өргөргөөр (өмнөд хагаст 10–3-р сар зун).<br>" +
      "<b>Климатограмм:</b> 10 °C = 20 мм хуваарьтай; P-ийн муруй T-ээс доош бол хуурай үе (улбар шар). Бөмбөрцөг ба нууц цэг — <b>загварчилсан</b> уур амьсгал (ойролцоо).",
    safety: "Компьютерийн ажил. Станцын норм — ойролцоо сургалтын утга; загварын (2°) зураг нь уулархаг, эргийн нарийн бүсийг гөлгөрүүлнэ. Бодит шийдвэрт албан ёсны 30 жилийн нормыг ашиглана.",
    steps: ["Станц сонгож климатограмм ба шийдвэрийн модны утгуудыг уншина.", "1–3-р үсгийг сонгоод «Шалгах» — алдаатай алхмыг модноос олно.",
      "Дор хаяж 6 цэгийг (4 бүлгээс) зөв ангилна.", "Бөмбөрцгийн давхаргыг (бүс, бүлэг, P/P_B, хүйтэн сар) сольж тархалтыг харьцуулна.",
      "Нууц цэг эсвэл бөмбөрцөг дээр дарсан цэгийг ангилна.", "«Дүгнэлт» — оноо ба лавлахтай харьцуулалт."],
    params: [
      { k: "stn", n: "Цэг", opts: STN.map((s, i) => [SK[i], s.name]).concat([["x", "Нууц цэг (загвар, seed)"], ["g", "Бөмбөрцөг дээр дарсан цэг (загвар)"]]), v: "s0" },
      { k: "l1", n: "1-р үсэг (бүлэг)", opts: [["?", "— сонгох —"], ["A", "A — халуун бүс"], ["B", "B — хуурай бүс"], ["C", "C — дулаан сэрүүн бүс"], ["D", "D — эх газрын хүйтэн бүс"], ["E", "E — туйлын бүс"]], v: "?" },
      { k: "l2", n: "2-р үсэг", opts: [["?", "— сонгох —"], ["f", "f — жилийн турш чийглэг"], ["m", "m — муссоны"], ["w", "w — өвөл хуурай"], ["s", "s — зун хуурай"], ["W", "W — цөл"],
        ["S", "S — хээр (хагас хуурай)"], ["T", "T — тундр"], ["F", "F — мөнх мөс"]], v: "?" },
      { k: "l3", n: "3-р үсэг", opts: [["?", "— сонгох —"], ["-", "(3-р үсэггүй)"], ["h", "h — халуун, T̄ ≥ 18 °C"], ["k", "k — хүйтэн, T̄ < 18 °C"], ["a", "a — халуун зун"], ["b", "b — дулаан зун"],
        ["c", "c — сэрүүн, богино зун"], ["d", "d — хэт хүйтэн өвөл"]], v: "?" },
      { k: "map", n: "Бөмбөрцгийн давхарга", opts: [["k", "Кёппений бүс (30 анги)"], ["g", "Үндсэн 5 бүлэг"], ["r", "Хуурайшлын харьцаа P/P_B"], ["tc", "Хамгийн хүйтэн сарын T"]], v: "k" },
    ],
    actions: [{ k: "chk", n: "Шалгах", icon: "check", pri: true }, { k: "mys", n: "Шинэ нууц цэг", icon: "shuffle" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Сар", y: "T, °C ба P/2, мм", type: "line", xr: [1, 12], series: [{ n: "T, °C", c: "#dc2626" }, { n: "P/2, мм", c: "#1d4ed8" }] },
    cols: ["Цэг", "T̄, °C", "P, мм", "P_B, мм", "Таных", "Зөв", "Үр дүн"],
    view: K.view({ w: 14.2, h: 6.2, target: [0.1, 2.6, -0.3], dir: [0, 0.32, 1] }),
    reset() { st.seed = seed0(); st.mys = 1; st.pick = null; st.log = []; st.maps = ["k"]; st.picks = 0; X.clearRows(); X.result(null); climCache(D); gl.repaint(); legend(); fixPicks(); calc(); },
    onParam(k) {
      if (k === "stn") { calc(); X.step(0); }
      else if (k === "l1" || k === "l2" || k === "l3") { if (k === "l1") fixPicks(); res = null; draw(); }
      else if (k === "map") { if (!st.maps.includes(P.map)) st.maps.push(P.map); gl.repaint(); legend(); X.step(3); }
    },
    onAction(k) {
      if (k === "chk") check();
      else if (k === "mys") { st.mys++; if (P.stn !== "x") X.setParam("stn", "x"); ["l1", "l2", "l3"].forEach((q) => X.setParam(q, "?")); fixPicks(); calc(); X.note(`Нууц цэг №${st.mys}`); X.step(4); }
      else if (k === "res") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); const s = gl.spin.rotation, d = Math.atan2(Math.sin(rot - s.y), Math.cos(rot - s.y)); s.y += d * Math.min(1, dt * 3); },
    read: () => [["Цэг", S ? S.name : "—"], ["Жилийн дундаж T", nf(C?.tm, 1), "°C"], ["Жилийн хур", nf(C?.pn, 0), "мм"], ["Хамгийн дулаан сар", nf(C?.tw, 1), "°C"],
      ["Хамгийн хүйтэн сар", nf(C?.tc, 1), "°C"], ["Хуурайшлын босго P_B", nf(C?.pb, 0), "мм"], ["Таны код", myCode() || "—"], ["Шалгалт", res ? (res.good ? "зөв" : "буруу") : "шалгаагүй"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, mys: st.mys, pick: st.pick, log: st.log, maps: st.maps, picks: st.picks, chk: res ? 1 : 0 }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.mys = Math.round(num(s.mys, 1, 1e6, 1)); st.picks = Math.round(num(s.picks, 0, 1e6, 0));
      st.pick = Array.isArray(s.pick) && s.pick.length === 2 ? [num(s.pick[0], -180, 180, 0), num(s.pick[1], -90, 90, 0)] : null;
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 6).map((r) => [String(r[0]).slice(0, 60), Math.round(num(r[1], 0, 2, 0)),
        oneOf(r[2], KCODES, "BSk"), String(r[3]).replace(/[^A-Za-z]/g, "").slice(0, 3), Math.round(num(r[4], 0, 3, 0)), num(r[5], -90, 90, 0)]);
      st.maps = (Array.isArray(s.maps) ? s.maps.slice(0, 4) : ["k"]).filter((m) => MAPS.includes(m)); fixPicks(); calc(); legend(); gl.repaint(); if (s.chk && myCode()) check0();
    },
    dispose() {},
  };
  function check0() { const u = myCode(), c = C.code; res = { u, good: u === c, ok3: [u[0] === c[0], u[1] === c[1], (u[2] || "") === (c[2] || "")] };
    if (S.kind === 1 && !mk) mk = gl.marker(S.at[1], S.at[0], "#ef4444", 0.08); draw(); }
};

/* ======================= warm — дэлхийн дулаарал, холбоо ======================= */
// температурын аномали (°C, 1951–1980 оны дундажтай харьцуулсан) — 5 жилийн тулгуур цэг, ОЙРОЛЦОО; жил бүрийн хэлбэлзэл seed-ээр (сургалтын цуваа)
const TKN = [[1880, -0.17], [1885, -0.22], [1890, -0.27], [1895, -0.25], [1900, -0.2], [1905, -0.3], [1910, -0.38], [1915, -0.3], [1920, -0.27], [1925, -0.2], [1930, -0.14], [1935, -0.13],
  [1940, -0.02], [1945, 0.02], [1950, -0.06], [1955, -0.05], [1960, -0.02], [1965, -0.06], [1970, 0.01], [1975, 0.03], [1980, 0.18], [1985, 0.2], [1990, 0.33], [1995, 0.4], [2000, 0.45],
  [2005, 0.6], [2010, 0.68], [2015, 0.84], [2020, 1.02], [2024, 1.2]];
const tKnot = (y) => { for (let q = 1; q < TKN.length; q++) if (y <= TKN[q][0]) { const [a, va] = TKN[q - 1], [b, vb] = TKN[q], f = (y - a) / (b - a); return lerp(va, vb, (1 - Math.cos(Math.PI * f)) / 2);
  } return TKN[TKN.length - 1][1]; };
const co2Of = (y) => 316.9 + 0.72 * (y - 1960) + 0.0145 * (y - 1960) ** 2;   // жилийн дундаж ppm (1960 ≈ 317, 2024 ≈ 422)
const SEAS = [0, 0.6, 1.4, 2.5, 3, 2.3, 0.8, -1.3, -3, -3.2, -2, -0.8];         // улирлын хэлбэлзэл (ургамлын фотосинтез), ppm — ойролцоо
// Будыкогийн энергийн тэнцвэрийн загвар: 90 бүс (x = sin φ, хагас бөмбөрцөг тэгш хэмтэй), Q·s(x)(1 − α) = OLR − C(T̄ − T)
const EN = 90, EQ = 340, EA = 235.5, BPL = 2.85, BWV = 1.3, ECT = 2.9, EAW = 0.3, EAI = 0.55, ECAP = 7, F2X = 5.35 * Math.log(2);
const ES = Array.from({ length: EN }, (_, k) => { const x = (k + 0.5) / EN; return 1 - 0.482 * (3 * x * x - 1) / 2; });
const alb = (t) => EAW + (EAI - EAW) * clamp(-t / 30, 0, 1);
let EB0 = null;
function ebmBase() {   // суурь (CO₂ 280 ppm, бүх холбоотой) тэнцвэр — тэгшитгэлийг шууд давталтаар
  if (EB0) return EB0; const B = BPL - BWV, T0 = new Float64Array(EN).fill(10);
  for (let it = 0; it < 4000; it++) { const Tm = mean(T0); let mx = 0; for (let k = 0; k < EN; k++) { const v = (EQ * ES[k] * (1 - alb(T0[k])) - EA + B * 14 + ECT * Tm) / (B + ECT), d = v - T0[k]; T0[k] += 0.5 * d;
    mx = Math.max(mx, Math.abs(d)); } if (mx < 1e-9) break; }
  EB0 = { T: Array.from(T0), O: Array.from(T0, (t) => EA + B * (t - 14)), al: Array.from(T0, alb) }; EB0.Tm = mean(EB0.T); EB0.ice = iceLat(EB0.T); return EB0;
}
function iceLat(T) { if (T[0] < -10) return 0; for (let k = 0; k < EN - 1; k++) if (T[k + 1] < -10) { const f = (T[k] + 10) / (T[k] - T[k + 1]); return Math.asin(clamp((k + 0.5 + f) / EN, 0, 1)) * R2D; } return 90; }
M.warm = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, E0 = ebmBase();
  const st = { seed: seed0(), log: [], T: E0.T.slice(), yr: 0 };
  let TS = [], CS = [], AN = [], fit = null, Tm = E0.Tm, ice = E0.ice, conv = true, dTdt = 0, lastIce = -1, rpAcc = 1, base = null;
  // 3D: бөмбөрцөг (мөсөн бүрхүүл), CO₂-ийн шинжлэгч (хэт улаан туяаны), агаарын дээжийн колбо, самбар
  const gl = G.globe({ r: 2.0, at: [-4.3, 2.75, -0.7], tilt: 0, paint: (c, W, H) => paintG(c, W, H) }); gl.g.rotation.x = 0.5;   // хойд туйлыг камер руу хазайлгана
  X.add(K.sculpt("gclm-gstand2", (s) => s.cyl(0.8, 1, 0.16, 0, 0, 0, "#3f3a36").cyl(0.06, 0.06, 0.6, 0, 0.16, 0, "#a8a29e", { m: 1 })), -4.3, 0, -0.7);
  const bd = G.board(1024, 640, { w: 7.6, at: [3.5, 0, -0.9], tilt: -0.2, title: "Цуваа, хандлага, энергийн тэнцвэр" });
  const dev = X.device({ w: 2.2, h: 1.2, d: 1.3, color: "#e2e8f0", screen: { w: 1.6, h: 0.5, px: 320, bg: "#06281c", fg: "#7dffb2" }, label: "CO₂ шинжлэгч", knobs: [[-0.75, 0.22], [0.75, 0.22]] });
  X.add(dev.g, -1.2, 0, 1.6, 0.25);
  const fl = X.add(X.sphere(0.42, X.glass(), { seg: 28 }), 0.55, 0.5, 2.0); X.add(X.cyl(0.07, 0.07, 0.45, X.glass()), 0.55, 0.85, 2.0); X.add(X.cyl(0.11, 0.11, 0.12, "#1f2937"), 0.55, 1.28, 2.0);
  X.add(X.cyl(0.32, 0.36, 0.1, "#57534e"), 0.55, 0, 2.0); X.tag(fl, "Агаарын дээжийн колбо — CO₂-ийн хэмжилт");
  const tube = X.wire([0.55, 1.3, 2.0], [-0.4, 0.9, 1.75], "#475569", { sag: 0.35, r: 0.025 }); X.tag(tube, "Дээжийн хоолой");
  const lI = K.label("", [-4.3, 5.05, -0.7], { cls: "hot" });
  function data() {
    const R = R2(st.seed, 7); let e = 0; TS = []; for (let y = 1880; y <= 2024; y++) { e = 0.55 * e + 0.075 * Math.sqrt(1 - 0.3025) * R.g(); TS.push([y, +(tKnot(y) + e).toFixed(3)]); }
    const Rc = R2(st.seed, 8); CS = []; for (let y = 1958; y <= 2024; y++) for (let m = 0; m < 12; m++) { if (y === 1958 && m < 2) continue; const f = y + (m + 0.5) / 12;
      CS.push([+f.toFixed(3), +(co2Of(f) + SEAS[m] + 0.12 * Rc.g()).toFixed(2)]); }
    AN = []; for (let y = 1959; y <= 2024; y++) { const ms = CS.filter((p) => Math.floor(p[0]) === y).map((p) => p[1]), t = TS.find((p) => p[0] === y); AN.push([y, mean(ms), t[1]]); }
  }
  const win = () => { let a = +P.y0, b = +P.y1; if (P.ser !== "t") { a = Math.max(a, 1959); b = Math.max(b, a + 5); } if (b < a + 5) b = Math.min(2024, a + 5); return [a, b]; };
  function analyze() {
    const [a, b] = win(), s = P.ser;
    if (s === "t") { const f = trend(TS.filter((p) => p[0] >= a && p[0] <= b)); fit = { s, a, b, v: f.b * 10, r2: f.r2, n: f.n, u: "°C/10 жил", line: [[a, f.a + f.b * a], [b, f.a + f.b * b]] }; }
    else if (s === "c") { const f = trend(AN.filter((p) => p[0] >= a && p[0] <= b).map((p) => [p[0], p[1]]));
      fit = { s, a, b, v: f.b, r2: f.r2, n: f.n, u: "ppm/жил", line: [[a, f.a + f.b * a], [b + 1, f.a + f.b * (b + 1)]] }; }
    else { const Q = AN.filter((p) => p[0] >= a && p[0] <= b).map((p) => [Math.log(p[1] / 280), p[2]]), f = trend(Q), xs = Q.map((q) => q[0]);
      fit = { s, a, b, v: f.b * Math.LN2, r2: f.r2, n: f.n, u: "°C / CO₂ 2 дахин", line: [[Math.min(...xs), f.a + f.b * Math.min(...xs)], [Math.max(...xs), f.a + f.b * Math.max(...xs)]], k: f.b }; }
    chart(); draw();
  }
  function chart() {
    const s = P.ser, [a, b] = win();
    if (s === "t") { X.chartCfg({ x: "Он", y: "Аномали, °C", type: "line", xr: [1880, 2024], series: [{ n: "Температурын аномали (сургалтын цуваа)", c: "#dc2626" }, { n: `Хандлага ${a}–${b}`, c: "#0f172a" }] });
      X.plotSet(0, TS); }
    else if (s === "c") { X.chartCfg({ x: "Он", y: "CO₂, ppm", type: "line", xr: [1958, 2025], series: [{ n: "CO₂ сарын дундаж (сургалтын цуваа)", c: "#16a34a" }, { n: `Хандлага ${a}–${b}`, c: "#0f172a" }] });
      X.plotSet(0, CS.filter((_, q) => q % 2 === 0)); }
    else { X.chartCfg({ x: "ln(CO₂ / 280)", y: "Аномали, °C", type: "scatter", xr: undefined, series: [{ n: "Жил бүр (1959–2024)", c: "#7c3aed" }, { n: "Шугаман хамаарал", c: "#0f172a" }] });
      X.plotSet(0, AN.filter((p) => p[0] >= a && p[0] <= b).map((p) => [Math.log(p[1] / 280), p[2]])); }
    if (fit) { const [p0, p1] = fit.line, pts = []; for (let q = 0; q <= 10; q++) pts.push([lerp(p0[0], p1[0], q / 10), lerp(p0[1], p1[1], q / 10)]); X.plotSet(1, pts); }
  }
  // ---- энергийн тэнцвэрийн загвар: алхам 0.2 жил ----
  function ebmStep(n) {
    const T0 = st.T, F = 5.35 * Math.log(+P.co2 / 280), Bf = BPL - (P.wv ? BWV : 0), Q = EQ * +P.sol / 100, up = n > 0; let mx = 0;
    for (let s = 0; s < Math.max(1, n); s++) { const m = mean(T0); mx = 0;
      for (let k = 0; k < EN; k++) { const a = P.ice ? alb(T0[k]) : E0.al[k], d = (Q * ES[k] * (1 - a) - (E0.O[k] + Bf * (T0[k] - E0.T[k]) - F) + ECT * (m - T0[k])) / ECAP;
        if (up) T0[k] = clamp(T0[k] + d * 0.2, -90, 80); if (Math.abs(d) > mx) mx = Math.abs(d); } if (up) st.yr += 0.2; }
    dTdt = mx; conv = mx < 2e-4; Tm = mean(T0); ice = iceLat(T0);
  }
  function settle() { for (let q = 0; q < 80 && !conv; q++) ebmStep(100); st.T = st.T.map((v) => +v.toFixed(5)); ebmStep(0); paintIce(true); draw(); }
  function paintG(c, W, H) {
    if (!base) { base = document.createElement("canvas"); base.width = W; base.height = H; const b = base.getContext("2d"), Cc = climCache(D); paintRaster(b, D, W, H, (k) => h2r(Cc.bc[k])); }
    c.drawImage(base, 0, 0); const il = ice, y0 = (90 - il) / 180 * H, y1 = (90 + il) / 180 * H, fz = 7 / 180 * H;
    for (const [ya, yb, dn] of [[0, y0, 1], [y1, H, -1]]) { const g = c.createLinearGradient(0, dn > 0 ? yb + fz : ya - fz, 0, dn > 0 ? yb - fz * 0.3 : ya + fz * 0.3);
      g.addColorStop(0, "rgba(241,245,249,0)"); g.addColorStop(1, "rgba(241,245,249,.96)"); c.fillStyle = g; c.fillRect(0, dn > 0 ? 0 : ya - fz, W, dn > 0 ? yb + fz : H - ya + fz); }
  }
  function paintIce(force) { if (force || Math.abs(ice - lastIce) > 0.25) { lastIce = ice; gl.repaint(); } }
  function draw() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, fs = SM ? 21 : 18; bg(c, W, H, "#fbfaf7"); const s = P.ser, [a, b] = win(), h1 = H * 0.5;
    const S0 = s === "t" ? TS : s === "c" ? CS : AN.filter((p) => p[0] >= a && p[0] <= b).map((p) => [Math.log(p[1] / 280), p[2]]), col = s === "t" ? "#dc2626" : s === "c" ? "#16a34a" : "#7c3aed";
    const ser = [{ pts: S0, c: col, w: s === "c" ? 1.6 : 2.4, line: s !== "tc", dots: s === "tc" }]; if (fit) ser.push({ pts: fit.line, c: "#0f172a", w: 3.5, dash: [10, 6] });
    T1(c, s === "t" ? "Дэлхийн дундаж температурын аномали, °C (сургалтын цуваа)" : s === "c" ? "Агаар мандлын CO₂, ppm — Килингийн муруй (сургалтын цуваа)" : "Аномали ~ ln(CO₂/280), 1959–2024",
      12, 18, fs, "#0f172a", "left", 800, W - 24);
    const pr = plot(c, 6, 32, W - 12, h1 - 34, ser, { s: fs * 0.8, xr: s === "t" ? [1880, 2024] : s === "c" ? [1958, 2025] : undefined, lines: s === "tc" ? [] : [{ x: a, c: "#94a3b8" }, { x: b, c: "#94a3b8" }] });
    if (fit && pr) T1(c, `${a}–${b}: ${sgn(fit.v, s === "c" ? 2 : 2)} ${fit.u} · R² ${nf(fit.r2, 2)}`, pr.X0 + 10, 50, fs * 0.9, "#0f172a", "left", 800, pr.pw - 20);
    // энергийн тэнцвэр: өргөргийн профиль
    const pts = st.T.map((t, k) => [Math.asin((k + 0.5) / EN) * R2D, t]), p0 = E0.T.map((t, k) => [Math.asin((k + 0.5) / EN) * R2D, t]);
    T1(c, `Энергийн тэнцвэрийн загвар: T(өргөрөг) · ${conv ? "тэнцвэрт" : "шилжилт " + nf(st.yr, 0) + " жил"}`, 12, h1 + 14, fs, "#0f172a", "left", 800, W * 0.62);
    plot(c, 6, h1 + 26, W * 0.62, H - h1 - 30, [{ pts: p0, c: "#94a3b8", w: 2.5, dash: [8, 6] }, { pts, c: "#ea580c", w: 3.5 }], { s: fs * 0.78, xr: [0, 90], yr: [-45, 35], lines: [{ y: -10, c: "#38bdf8" }, { x: ice,
      c: "#0ea5e9" }] });
    const x2 = W * 0.64 + 8, w2 = W - x2 - 10, F = 5.35 * Math.log(+P.co2 / 280), dT = Tm - E0.Tm, lam = Math.abs(dT) > 0.05 ? F / dT : NaN; let y = h1 + 22;
    const ln = (t, v, cl = "#0f172a") => { T1(c, t, x2, y, fs * 0.8, "#475569", "left", 600, w2 * 0.62); T1(c, v, x2 + w2, y, fs * 0.85, cl, "right", 800, w2 * 0.4); y += fs * 1.32; };
    ln("CO₂ / Нар", `${nf(+P.co2, 0)} ppm · ${nf(+P.sol, 1)} %`); ln("Албадлага ΔF", `${sgn(F, 2)} Вт/м²`); ln("Планк (сөрөг)", "−3.2"); ln("Усны уур + үүл", P.wv ? "+1.65" : "+0.35", P.wv ? "#ea580c" : "#64748b");
    ln("Мөс-альбедо", P.ice ? "идэвхтэй" : "унтраасан", P.ice ? "#0284c7" : "#64748b"); ln("T̄ / ΔT", `${nf(Tm, 2)} · ${sgn(dT, 2)} °C`, dT > 0 ? "#dc2626" : "#1d4ed8");
    ln("Мөсөн хил", `${nf(ice, 1)}° (суурь ${nf(E0.ice, 1)}°)`, "#0284c7"); ln("λ = ΔF/ΔT", Number.isFinite(lam) ? `${nf(-lam, 2)} Вт/м²/K` : "—");
    bd.dirty(); dev.scr.set([`${nf(co2Now(), 1)} ppm`, s === "c" ? "Килинг" : "CO₂"]); lI.set(`Мөсөн хил ${nf(ice, 1)}°`);
  }
  const co2Now = () => (CS.length ? CS[CS.length - 1][1] : NaN);
  function rec() {
    if (!conv) X.note("Загвар тэнцвэрт хүрээгүй — «Тэнцвэрт хүргэх» дарна уу", true);
    const dT = Tm - E0.Tm; X.row(["Тэнцвэр", `CO₂ ${nf(+P.co2, 0)}, ${nf(+P.sol, 1)} %, уур ${P.wv ? "✓" : "✗"}, мөс ${P.ice ? "✓" : "✗"}`, `T̄ ${nf(Tm, 2)} °C`, `ΔT ${sgn(dT, 2)}`,
      `мөсөн хил ${nf(ice, 1)}°${conv ? "" : " (шилжилт)"}`]);
    st.log.push(["e", +P.co2, P.wv ? 1 : 0, P.ice ? 1 : 0, +P.sol, +Tm.toFixed(3), +ice.toFixed(2), conv ? 1 : 0]); if (st.log.length > 40) st.log.shift(); X.step(4);
  }
  function fitRec() {
    analyze(); if (!fit || !Number.isFinite(fit.v)) { X.note("Хандлага тооцох өгөгдөл хүрэлцэхгүй", true); return; }
    X.row([fit.s === "t" ? "T хандлага" : fit.s === "c" ? "CO₂ өсөлт" : "T ~ ln CO₂", `${fit.a}–${fit.b}`, `${sgn(fit.v, 2)} ${fit.u}`, `R² ${nf(fit.r2, 2)}`, `n = ${fit.n}`]);
    st.log.push([fit.s, fit.a, fit.b, +fit.v.toFixed(4), +fit.r2.toFixed(3)]); if (st.log.length > 40) st.log.shift(); X.step(fit.s === "t" ? 0 : fit.s === "c" ? 1 : 2);
    X.note(`${fit.a}–${fit.b}: ${sgn(fit.v, 2)} ${fit.u}`);
  }
  function score() {
    const Lg = st.log, tr = Lg.filter((r) => r[0] === "t"), cr = Lg.filter((r) => r[0] === "c"), tc = Lg.filter((r) => r[0] === "tc"), eq = Lg.filter((r) => r[0] === "e" && r[7] && r[4] === 100);
    const lng = tr.find((r) => r[2] - r[1] >= 100), rct = tr.find((r) => r[2] - r[1] <= 50 && r[2] >= 2015), ce = cr.find((r) => r[2] <= 1990), cl = cr.find((r) => r[1] >= 2000);
    const full = (co2) => eq.find((r) => Math.abs(r[1] - co2) < 1 && r[2] && r[3]), b2 = full(280), d2 = full(560), ecs = b2 && d2 ? d2[5] - b2[5] : NaN;
    const cfg = new Set(eq.filter((r) => Math.abs(r[1] - 560) < 1).map((r) => r[2] + "" + r[3])), c1 = !!(lng && rct), c2 = !!(ce && cl), c3 = tc.length > 0;
    const c4 = ecs >= 2 && ecs <= 4.5, c5 = cfg.size >= 2, c6 = !!(b2 && d2), sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0) + (c6 ? 10 : 0);
    const fb = [...cfg].map((k) => { const r = eq.filter((q) => Math.abs(q[1] - 560) < 1 && q[2] + "" + q[3] === k).pop(); const b0 = eq.find((q) => Math.abs(q[1] - 280) < 1 && q[2] + "" + q[3] === k);
      return `${k[0] === "1" ? "уур ✓" : "уур ✗"}/${k[1] === "1" ? "мөс ✓" : "мөс ✗"}: ΔT ${sgn(r[5] - (b0 ? b0[5] : E0.Tm), 2)} °C`; });
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Температурын хандлага: урт (≥ 100 жил) ${lng ? sgn(lng[3], 2) : "—"} ба сүүлийн (≤ 50 жил) ${rct ? sgn(rct[3], 2) : "—"} °C/10 жил (20); ` +
      `лавлах ≈ +0.08 ба +0.19…0.20<br>${ok(c2)} CO₂-ийн өсөлт: эрт ${ce ? nf(ce[3], 2) : "—"}, сүүлд ${cl ? nf(cl[3], 2) : "—"} ppm/жил (15); лавлах 1960-аад ≈ 0.9, 2010-аад ≈ 2.4<br>` +
      `${ok(c3)} T ~ ln CO₂: ${tc.length ? sgn(tc[tc.length - 1][3], 2) : "—"} °C / 2 дахин (15) — бусад хий, аэрозоль ч нөлөөлдөг тул шууд мэдрэмж биш (TCR ≈ 1.8, 1.2–2.4)<br>` +
      `${ok(c4)} Загварын тэнцвэрийн мэдрэмж (CO₂ 280 → 560, бүх холбоо): ${Number.isFinite(ecs) ? sgn(ecs, 2) : "—"} °C (лавлах 2.5–4, ≈ 3; 20)<br>` +
      `${ok(c5)} Холбооны ${cfg.size} хувилбарыг 560 ppm-д харьцуулсан (≥ 2, 20)${fb.length ? ": " + fb.join("; ") : ""}<br>` +
      `${ok(c6)} Мөсөн хил: ${b2 ? nf(b2[6], 1) : "—"}° → ${d2 ? nf(d2[6], 1) : "—"}° (10). Сургалтын цуваа ба загвар — ойролцоо.`);
    X.step(5);
  }
  return {
    title: "Дэлхийн дулаарал: цуваа, хандлага, мөс-альбедо ба усны уурын холбоо",
    goal: "Дэлхийн дундаж температурын аномали ба агаар мандлын <b>CO₂</b>-ийн цуваанаас (Килингийн муруй) <b>хандлага</b>-ыг тооцож, T ~ ln CO₂ хамаарлыг үнэлэх; " +
      "<b>энергийн тэнцвэрийн загвар</b>-аар CO₂ 2 дахин өсөхөд тэнцвэрийн температур, <b>мөсөн бүрхүүлийн хил</b> хэрхэн өөрчлөгдөх, эерэг (усны уур, мөс-альбедо) ба сөрөг (Планк) холбооны хувь нэмрийг хэмжих.",
    kit: ["Температурын аномалийн цуваа 1880–2024 (сургалтын, ойролцоо)", "CO₂-ийн сарын цуваа 1958–2024 (сургалтын)", "CO₂ шинжлэгч, агаарын дээжийн колбо", "Будыкогийн энергийн тэнцвэрийн загвар (90 бүс)",
      "Бөмбөрцөг (мөсөн бүрхүүл)"],
    theory: "<b>Хандлага:</b> хамгийн бага квадратын шулуун T = a + b·он; b·10 — °C/10 жил. <b>Килингийн муруй:</b> жилийн өсөлт + улирлын хэлбэлзэл (хойд хагасын ургамал хавар-зун CO₂ шингээнэ).<br>" +
      "<b>Албадлага:</b> ΔF = 5.35·ln(C/C₀) Вт/м² (2 дахин — 3.71). <b>Тэнцвэр:</b> ΔT = ΔF/λ, λ = λ<sub>Планк</sub> (3.2, сөрөг холбоо) −" +
      " λ<sub>уур+бууралт</sub> (1.3) − λ<sub>үүл</sub> (0.35) − λ<sub>альбедо</sub>.<br>" +
      "<b>Загвар (Будыко):</b> C·dT/dt = Q·s(φ)·(1 − α(T)) − [OLR₀ + B(T − T₀) − ΔF] + k(T̄ − T); Q = 340 Вт/м², s = 1 − 0.482·P₂(sin φ), k = 2.9, C = 7 Вт·жил/м²/K; " +
      "α = 0.30 (T ≥ 0 °C) → 0.55 (T ≤ −30 °C); мөсөн хил — жилийн дундаж −10 °C. Мөс-альбедо унтраавал α суурийн утгаараа үлдэнэ.<br>" +
      "<b>Анхаар:</b> цуваа нь бодит хэмжилтийн <b>ойролцоо сургалтын</b> хувилбар (1951–1980 оны дундажтай харьцуулсан); загвар — бүдүүвч, далайн гүний дулаан шингээлтгүй.",
    safety: "Компьютерийн ажил. Хандлагыг богино (< 20 жил) хугацаагаар тооцвол Эль-Ниньо, галт уулын нөлөөгөөр буруу дүгнэлт гарна. Загварын тоо нь сургалтын — уур амьсгалын бодлогын " +
      "шийдвэрт IPCC-ийн үнэлгээг ашиглана.",
    steps: ["Температурын цуваанд урт (≥ 100 жил) ба сүүлийн (≤ 50 жил) хугацааны хандлагыг тооцно.", "CO₂-ийн цуваанд эрт ба сүүлийн 10 жилийн өсөлтийн хурдыг харьцуулна.",
      "«T ба ln CO₂» хамаарлын налууг тооцно.", "Загварт CO₂-ийг 280 → 560 ppm болгож тэнцвэрт хүргэнэ — мөсөн хил багасна.",
      "Усны уур, мөс-альбедогийн холбоог унтрааж/асааж тэнцвэрийг бүртгэнэ.", "«Дүгнэлт» — оноо ба лавлахтай харьцуулалт."],
    params: [
      { k: "ser", n: "Цуваа", opts: [["t", "Температурын аномали (жил)"], ["c", "CO₂ — Килингийн муруй (сар)"], ["tc", "T ба ln(CO₂) хамаарал"]], v: "t" },
      { k: "y0", n: "Хандлагын эхлэл", u: "он", min: 1880, max: 2014, step: 1, v: 1975 },
      { k: "y1", n: "Хандлагын төгсгөл", u: "он", min: 1890, max: 2024, step: 1, v: 2024 },
      { k: "co2", n: "Загвар: CO₂", u: "ppm", min: 180, max: 1120, step: 10, v: 280 },
      { k: "sol", n: "Загвар: нарны цацраг", u: "%", min: 94, max: 104, step: 0.5, v: 100 },
      { k: "wv", n: "Усны уурын холбоо (эерэг)", bool: true, v: true },
      { k: "ice", n: "Мөс-альбедогийн холбоо (эерэг)", bool: true, v: true },
    ],
    actions: [{ k: "fit", n: "Хандлага тооцох", icon: "rec", pri: true }, { k: "eq", n: "Тэнцвэрт хүргэх", icon: "play" }, { k: "rec", n: "Тэнцвэрийг бүртгэх", icon: "plus" },
      { k: "new", n: "Шинэ цуваа (seed)", icon: "shuffle" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "Аномали, °C", type: "line", series: [{ n: "Аномали", c: "#dc2626" }, { n: "Хандлага", c: "#0f172a" }] },
    cols: ["Шинжилгээ", "Үе / нөхцөл", "Үр дүн", "R² / ΔT", "Тайлбар"],
    view: K.view({ w: 14.4, h: 6.2, target: [0, 2.5, -0.3], dir: [0, 0.32, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.T = E0.T.slice(); st.yr = 0; fit = null; X.clearRows(); X.result(null); data(); ebmStep(0); analyze(); paintIce(true); },
    onParam(k) {
      if (k === "ser" || k === "y0" || k === "y1") { analyze(); }
      else { st.yr = 0; conv = false; X.step(k === "co2" ? 3 : 4); }
    },
    onAction(k) {
      if (k === "fit") fitRec(); else if (k === "eq") { settle(); X.note(`Тэнцвэр: T̄ ${nf(Tm, 2)} °C, мөсөн хил ${nf(ice, 1)}°`); } else if (k === "rec") rec();
      else if (k === "new") { st.seed = seed0(); data(); analyze(); X.note("Шинэ сургалтын цуваа (seed)"); } else if (k === "res") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!conv) { ebmStep(Math.max(1, Math.round(dt * 50))); rpAcc += dt; if (rpAcc > 0.2 || conv) { rpAcc = 0; paintIce(conv); draw(); } }
      gl.spin.rotation.y += dt * 0.12;
    },
    read: () => [["Хандлага", fit ? `${sgn(fit.v, 2)} ${fit.u}` : "—"], ["R²", nf(fit?.r2, 2)], ["Сүүлийн CO₂", nf(co2Now(), 1), "ppm"], ["Загвар T̄", nf(Tm, 2), "°C"],
      ["ΔT (суурьтай)", sgn(Tm - E0.Tm, 2), "°C"], ["Мөсөн хил", nf(ice, 1), "°"], ["Загварын төлөв", conv ? "тэнцвэрт" : "шилжилт"]],
    busy: () => !conv,
    snap: () => pack({ seed: st.seed, log: st.log, T: st.T.map((v) => +v.toFixed(4)), yr: +st.yr.toFixed(2) }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed) && s.seed !== st.seed) { st.seed = s.seed; data(); }
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && (r.length === 5 || r.length === 8)).map((r) => (r.length === 5
        ? [oneOf(r[0], ["t", "c", "tc"], "t"), Math.round(num(r[1], 1880, 2024, 1975)), Math.round(num(r[2], 1880, 2024, 2024)), num(r[3], -50, 50, 0), num(r[4], 0, 1, 0)]
        : ["e", num(r[1], 180, 1120, 280), r[2] ? 1 : 0, r[3] ? 1 : 0, num(r[4], 94, 104, 100), num(r[5], -90, 80, 14), num(r[6], 0, 90, 70), r[7] ? 1 : 0]));
      const Tq = arrN(s.T, EN, -90, 80, 0); if (Tq.length === EN) st.T = Tq; st.yr = num(s.yr, 0, 1e6, 0); ebmStep(0); conv = dTdt < 2e-4; analyze(); paintIce(true);
    },
    dispose() {},
  };
};

/* ======================= drought — SPI ба гангийн шинжилгээ ======================= */
// Торнтвейтийн PET (мм/сар): I = Σ(T/5)^1.514, a = f(I); T ≥ 26.5 °C — Уиллмоттын хэлбэр; өдрийн урт, сарын өдрөөр засна. heatI — тогтмол I (нормоос)
function thw(t, lat, heatI) {
  const I = heatI ?? sum(t.map((v) => (v > 0 ? (v / 5) ** 1.514 : 0))), a = 6.75e-7 * I ** 3 - 7.71e-5 * I ** 2 + 1.792e-2 * I + 0.49239;
  return t.map((v, q) => { const m = q % 12; if (v <= 0 || I <= 0) return 0; const e = v >= 26.5 ? -415.85 + 32.24 * v - 0.43 * v * v : 16 * (10 * v / I) ** a;
    return Math.max(0, e) * dayLen(lat, m) / 12 * DIM[m] / 30; });
}
const heatIdx = (t) => sum(t.map((v) => (v > 0 ? (v / 5) ** 1.514 : 0)));
const SPIC = [[2, "Хэт чийглэг", "#1e3a8a"], [1.5, "Маш чийглэг", "#2563eb"], [1, "Дунд зэрэг чийглэг", "#60a5fa"], [-0.99, "Хэвийн", "#cbd5e1"], [-1.49, "Дунд зэргийн ган", "#fbbf24"],
  [-1.99, "Хүчтэй ган", "#f97316"], [-99, "Хэт хүчтэй ган", "#b91c1c"]];
const spiCls = (v) => (!Number.isFinite(v) ? -1 : v >= 2 ? 0 : v >= 1.5 ? 1 : v >= 1 ? 2 : v > -1 ? 3 : v > -1.5 ? 4 : v > -2 ? 5 : 6);
const SPIN = [2.3, 4.4, 9.2, 68.2, 9.2, 4.4, 2.3];   // хэвийн тархалтын онолын давтамж, %
// SPI-k: k сарын нийлбэрийг хуанлийн сар бүрээр гамма тархалтад тааруулж стандарт хэвийн рүү
function spiSeries(p, k) {
  const n = p.length, S = new Array(n).fill(NaN), out = new Array(n).fill(NaN), fits = [];
  for (let t = k - 1; t < n; t++) { let s = 0; for (let q = 0; q < k; q++) s += p[t - q]; S[t] = s; }
  for (let m = 0; m < 12; m++) { const xs = []; for (let t = m; t < n; t += 12) if (Number.isFinite(S[t])) xs.push(S[t]); const f = gfit(xs); fits.push(f);
    for (let t = m; t < n; t += 12) if (Number.isFinite(S[t])) out[t] = spiOf(S[t], f); }
  return { spi: out, S, fits };
}
// гангийн үйл явдал (Маккий 1993): SPI < 0 тасралтгүй үе, дор хаяж нэг сар ≤ босго
function events(spi, thr) {
  const ev = []; let a = -1;
  for (let t = 0; t <= spi.length; t++) { const v = spi[t], neg = Number.isFinite(v) && v < 0;
    if (neg && a < 0) a = t; if (!neg && a >= 0) { const seg = spi.slice(a, t), mn = Math.min(...seg); if (mn <= thr) { const mg = -sum(seg); ev.push({ a, b: t - 1, d: t - a, mag: mg, int: mg / (t - a), pk: mn });
      } a = -1; } }
  return ev;
}
M.drought = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, MS0 = D.MN.stations, SKD = MS0.map((_, i) => "m" + i), Y0 = 1985, NY = 40, N = NY * 12;
  const st = { seed: seed0(), log: [], cmp: [], dm: [], play: 0 };
  let Pm = [], Tm = [], PET = [], SMo = [], NDV = [], NDA = [], R = null, EV = [], cur = 0, acc = 0, info = null;
  // 3D: тал хээрийн гадарга, өвс, хур тунадас хэмжигч, хэмжээст цилиндр, хөрсний чийгийн мэдрэгч, самбар
  const tg = GK.terrain(4242, { n: 65, kind: "plain", relief: 40, cell: 60 }), g2 = GK.grid(65, 41, 0, 60); g2.a.set(tg.a.subarray(12 * 65, 53 * 65));
  const NZ = new Float32Array(g2.a.length); { const nz = GK.noise(7); for (let j = 0; j < 41; j++) for (let i = 0; i < 65; i++) NZ[j * 65 + i] = nz.fbm(i / 9, j / 9, { oct: 4 }); }
  let fv = 0.5; const TR = G.terrain(g2, { size: 7.2, hx: 6, at: [-3.55, 0, 0.1], color: (z, i, j) => { const f = clamp(fv + 0.28 * NZ[j * 65 + i], 0, 1);
    return [lerp(196, 92, f), lerp(170, 150, f), lerp(112, 62, f)]; },
    tag: "Тал хээр — сонгосон сарын ургамлын байдал (NDVI)" });
  const NG = G.low ? 220 : 520, gr = G.trees(NG, { kind: "grass", scale: 1.1 }), GP = []; { const Rg = rx(99); for (let q = 0; q < NG; q++) GP.push([1 + Rg() * 62, 1 + Rg() * 38, 0.7 + Rg() * 0.6]); }
  const bd = G.board(1024, 640, { w: 7.0, at: [3.85, 0, -1.0], tilt: -0.2, title: "SPI-ийн цуваа, гамма тааруулалт" });
  X.add(mkGauge(K), 1.35, 0, 2.3); const cy = X.vessel("cyl", { r: 0.16, h: 1.5, color: "#7dd3fc", level: 0.2, marks: 100 }); X.add(cy.g, 2.1, 0, 2.45); X.tag(cy.g, "Хэмжээст цилиндр — сарын хур тунадас, мм");
  const tdr = X.device({ w: 1.3, h: 0.8, d: 0.6, color: "#fde68a", screen: { w: 1, h: 0.36, px: 240, bg: "#0b2a1a", fg: "#86efac" }, label: "Хөрсний чийг" }); X.add(tdr.g, 0.45, 0, 2.75, -0.15);
  X.add(K.sculpt("gclm-tdr", (s) => s.rod([0, 0, 0], [0, -0.6, 0], 0.012, "#cbd5e1", { m: 1 }).rod([0.12, 0, 0], [0.12, -0.6, 0], 0.012, "#cbd5e1", { m: 1 })), -1.3, TR.zAt(48, 32) + 0.3, 1.4);
  X.wire([-1.25, TR.zAt(48, 32) + 0.32, 1.4], [0.25, 0.4, 2.6], "#1f2937", { sag: 0.25, r: 0.02 });
  const lC = K.label("", [-3.55, 1.9, 0.1], { cls: "hot" });
  const stn = () => MS0[Math.max(0, SKD.indexOf(P.stn))];
  function gen() {
    const s = stn(), si = Math.max(0, SKD.indexOf(P.stn)), Rz = R2(st.seed, 31, si), Re = R2(st.seed, 32, si), lat = s.at[1], Pa = sum(s.p), HI = heatIdx(s.t);
    const shp = s.p.map((v) => clamp(0.6 + 0.04 * v, 0.6, 3.5)), q0 = s.p.map((v) => clamp(0.35 * Math.exp(-v / 3), 0, 0.3)), ep = new Float32Array(N);
    for (let e = 0, ne = 3 + Re.int(0, 2); e < ne; e++) { const a = Re.int(6, N - 16), d = Re.int(4, 14), amp = 1.1 + Re() * 0.9; for (let t = a; t < Math.min(N, a + d);
      t++) ep[t] -= amp * Math.sin(Math.PI * (t - a + 0.5) / d) ** 0.5; }
    let z1 = 0, z2 = 0; Pm = []; Tm = []; const zz = [];
    for (let t = 0; t < N; t++) { z1 = 0.45 * z1 + Math.sqrt(1 - 0.2025) * Rz.g(); z2 = 0.92 * z2 + Math.sqrt(1 - 0.8464) * Rz.g(); const z = 0.82 * z1 + 0.4 * z2 + ep[t]; zz.push(z);
      const m = t % 12, u = ST.Phi(z / 1.08), a = shp[m], b = Math.max(0.05, s.p[m]) / a; Pm.push(u < q0[m] ? 0 : +ginv((u - q0[m]) / (1 - q0[m]), a, b).toFixed(1));
      Tm.push(+(s.t[m] + 0.03 * (t / 12 - 20) + (m >= 4 && m <= 8 ? -0.8 * z : 0) + 1.2 * Rz.g()).toFixed(1)); }
    PET = thw(Tm, lat, HI); SMo = []; let S = 50, sn = 0;
    for (let rep = 0; rep < 2; rep++) for (let t = 0; t < (rep ? N : 12); t++) { const T0 = Tm[t], p = Pm[t]; let rain = p; if (T0 < -1) { sn += p; rain = 0; } else { rain = p + sn; sn = 0; }
      const e = PET[t]; S = rain >= e ? Math.min(100, S + rain - e) : S * Math.exp(-(e - rain) / 100); if (rep) SMo.push(+S.toFixed(1)); }
    const nmax = clamp(0.05 + 0.0018 * Pa, 0.1, 0.65), Rn = R2(st.seed, 33, si); NDV = [];
    for (let t = 0; t < N; t++) { const m = t % 12, se = clamp((0.5 * SMo[t] + 0.5 * SMo[Math.max(0, t - 1)]) / 60, 0, 1);
      NDV.push(+(0.06 + (nmax - 0.06) * GK.green(MID[m]) * (0.35 + 0.65 * se) + 0.012 * Rn.g()).toFixed(3)); }
    const mm = Array.from({ length: 12 }, (_, m) => mean(NDV.filter((_, t) => t % 12 === m))); NDA = NDV.map((v, t) => +(v - mm[t % 12]).toFixed(3));
    void zz; calc();
  }
  function calc() {
    const k = +P.k; R = spiSeries(Pm, k); EV = events(R.spi, +P.thr);
    const gs = []; for (let t = 0; t < N; t++) { const m = t % 12; if (m >= 4 && m <= 8 && Number.isFinite(R.spi[t])) gs.push(t); }
    const sp = gs.map((t) => R.spi[t]), cnt = new Array(7).fill(0); let nn = 0; for (const v of R.spi) { const c = spiCls(v); if (c >= 0) { cnt[c]++; nn++; } }
    info = { rSM: ST.corr(sp, gs.map((t) => SMo[t])), rND: ST.corr(sp, gs.map((t) => NDA[t])), freq: cnt.map((c) => (nn ? c / nn * 100 : 0)), below: nn ? R.spi.filter((v) => v <= +P.thr).length / nn * 100 : 0,
      nEv: EV.length, dMean: EV.length ? mean(EV.map((e) => e.d)) : 0, mMax: EV.length ? Math.max(...EV.map((e) => e.mag)) : 0, pk: EV.length ? Math.min(...EV.map((e) => e.pk)) : NaN,
      dMax: EV.length ? Math.max(...EV.map((e) => e.d)) : 0, iMax: EV.length ? Math.max(...EV.map((e) => e.int)) : 0 };
    chart(); cursor();
  }
  function chart() {
    const c2 = P.cmp === "sm", z = (a) => { const m = mean(a), s = ST.sd(a) || 1; return a.map((v) => (v - m) / s); }, cmpS = z(c2 ? SMo : NDA);
    X.chartCfg({ x: "Он", y: "SPI / стандартчилсан утга", type: "line", lines: [{ y: +P.thr, n: "босго", c: "#dc2626" }],
      series: [{ n: `SPI-${P.k}`, c: "#b45309" }, { n: c2 ? "Хөрсний чийг (z)" : "NDVI аномали (z)", c: c2 ? "#0e7490" : "#16a34a" }] });
    X.plotSet(0, R.spi.map((v, t) => [+(Y0 + t / 12).toFixed(3), v]).filter((p) => Number.isFinite(p[1]))); X.plotSet(1, cmpS.map((v, t) => [+(Y0 + t / 12).toFixed(3), +v.toFixed(3)]));
  }
  function cursor() {
    cur = clamp((+P.yr - Y0) * 12 + +P.mo - 1, 0, N - 1); const v = R.spi[cur], m = cur % 12, nd = NDV[cur], nmx = Math.max(...NDV);
    fv = clamp(nd / (nmx || 1), 0, 1) * (m >= 4 && m <= 8 ? 1 : 0.35); TR.recolor();
    for (let q = 0; q < NG; q++) { const [i, j, s0] = GP[q], p = TR.c2w(i, j, 0); gr.set(q, p.x, p.y, p.z, s0 * (0.35 + 0.75 * fv), clamp(0.9 - 1.4 * fv, -0.4, 0.9)); }
    cy.setLevel(clamp(Pm[cur] / 100, 0, 1)); tdr.scr.set([`${nf(SMo[cur], 0)} %`, "эзэлхүүний"]);
    const cl = spiCls(v); lC.set(`${Y0 + Math.floor(cur / 12)}.${MS[m]}: SPI-${P.k} = ${nf(v, 2)}${cl >= 0 ? " · " + SPIC[cl][1] : ""}`);
    if (Number.isFinite(v) && v <= +P.thr && !st.dm.includes(cur)) { st.dm.push(cur); if (st.dm.length > 50) st.dm.shift(); X.step(3); }
    draw();
  }
  function draw() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, fs = SM ? 21 : 18, s = stn(), k = +P.k; bg(c, W, H, "#fbfaf7");
    T1(c, `SPI-${k} — ${s.name}, ${Y0}–${Y0 + NY - 1} (сургалтын цуваа)`, 12, 18, fs, "#0f172a", "left", 800, W - 24);
    const x0 = 52, y0 = 36, w0 = W - x0 - 12, h0 = H * 0.46, Y = (v) => y0 + h0 / 2 - clamp(v, -3, 3) / 3 * (h0 / 2), bw = w0 / N;
    box(c, x0, y0, w0, h0, "#ffffff", "#cbd5e1"); for (const e of EV) { c.fillStyle = "rgba(239,68,68,.12)"; c.fillRect(x0 + e.a * bw, y0, (e.d) * bw, h0); }
    for (let t = 0; t < N; t++) { const v = R.spi[t]; if (!Number.isFinite(v)) continue; c.fillStyle = SPIC[spiCls(v)][2]; const y = Y(v), yz = Y(0);
      c.fillRect(x0 + t * bw, Math.min(y, yz), Math.max(1, bw), Math.abs(y - yz)); }
    for (const v of [-3, -2, -1, 0, 1, 2, 3]) { c.strokeStyle = v === 0 ? "#475569" : "#e2e8f0"; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, Y(v)); c.lineTo(x0 + w0, Y(v)); c.stroke();
      T1(c, String(v), x0 - 6, Y(v), fs * 0.75, "#475569", "right", 600); }
    c.strokeStyle = "#dc2626"; c.setLineDash([8, 5]); c.lineWidth = 2; c.beginPath(); c.moveTo(x0, Y(+P.thr)); c.lineTo(x0 + w0, Y(+P.thr)); c.stroke(); c.setLineDash([]);
    for (let y = Y0; y <= Y0 + NY; y += 5) T1(c, String(y), x0 + (y - Y0) * 12 * bw, y0 + h0 + fs * 0.7, fs * 0.72, "#475569", "center", 600);
    c.strokeStyle = "#0f172a"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x0 + (cur + 0.5) * bw, y0); c.lineTo(x0 + (cur + 0.5) * bw, y0 + h0); c.stroke();
    // гамма тааруулалт — курсорын хуанлийн сар
    const m = cur % 12, f = R.fits[m], xs = []; for (let t = m; t < N; t += 12) if (Number.isFinite(R.S[t])) xs.push(R.S[t]);
    const gx = 12, gy = y0 + h0 + fs * 1.8, gw = W * 0.5 - 20, gh = H - gy - 8, mx = Math.max(1, ...xs) * 1.1, nb = 10, hb = new Array(nb).fill(0); for (const v of xs) hb[Math.min(nb - 1, Math.floor(v / mx * nb))]++;
    T1(c, `${MS[m]}-р сар, ${k} сарын нийлбэр: гамма α = ${nf(f.a, 2)}, β = ${nf(f.b, 1)} мм, q₀ = ${nf(f.q * 100, 0)} %`, gx, gy, fs * 0.8, "#0f172a", "left", 700, gw);
    const px0 = gx + 6, py0 = gy + fs * 0.9, pw = gw - 12, ph = gh - fs * 2.2, hm = Math.max(...hb, 1); box(c, px0, py0, pw, ph, "#ffffff", "#cbd5e1");
    hb.forEach((v, q) => { c.fillStyle = "#93c5fd"; const hh = v / hm * ph * 0.9; c.fillRect(px0 + q * pw / nb + 2, py0 + ph - hh, pw / nb - 4, hh); });
    c.strokeStyle = "#1d4ed8"; c.lineWidth = 3; c.beginPath(); const dx = mx / nb; let pk = 0; const pdf = []; for (let q = 0; q <= 60;
      q++) { const x = Math.max(1e-3, q / 60 * mx), d = (1 - f.q) * (gP(f.a, (x + dx / 2) / f.b) - gP(f.a, Math.max(0, x - dx / 2) / f.b)) * xs.length; pdf.push(d); pk = Math.max(pk, d); }
    pdf.forEach((d, q) => { const xx = px0 + q / 60 * pw, yy = py0 + ph - d / Math.max(hm, pk) * ph * 0.9; if (q) c.lineTo(xx, yy); else c.moveTo(xx, yy); }); c.stroke();
    const cx = R.S[cur]; if (Number.isFinite(cx)) { const xx = px0 + clamp(cx / mx, 0, 1) * pw; c.strokeStyle = "#0f172a"; c.beginPath(); c.moveTo(xx, py0); c.lineTo(xx, py0 + ph); c.stroke();
      T1(c, `x = ${nf(cx, 0)} мм → H = ${nf((f.q + (1 - f.q) * gP(f.a, cx / f.b)) * 100, 0)} % → SPI ${nf(R.spi[cur], 2)}`, gx, py0 + ph + fs * 0.75, fs * 0.78, "#0f172a", "left", 700, gw); }
    // давтамж: ажигласан ба онолын
    const fx = W * 0.5 + 8, fw = W - fx - 12, fy = gy, fh = gh * 0.62, bw2 = fw / 7; T1(c, "SPI ангиллын давтамж, %: ажигласан / онолын", fx, fy, fs * 0.8, "#0f172a", "left", 700, fw);
    const fm = Math.max(...info.freq.slice(0, 3), ...info.freq.slice(4), 12); SPIC.forEach(([, nm, col], q) => { if (q === 3) { T1(c, `хэвийн ${nf(info.freq[3], 0)}`, fx + q * bw2 + bw2 / 2, fy + fh, fs * 0.62,
      "#475569", "center", 600, bw2); return; }
      const h1 = info.freq[q] / fm * (fh - fs * 1.8), h2 = SPIN[q] / fm * (fh - fs * 1.8), xb = fx + q * bw2; c.fillStyle = col; c.fillRect(xb + 4, fy + fh - fs * 0.6 - h1, bw2 / 2 - 5, h1);
      c.fillStyle = "#94a3b8"; c.fillRect(xb + bw2 / 2 + 1, fy + fh - fs * 0.6 - h2, bw2 / 2 - 5, h2); T1(c, nf(info.freq[q], 1), xb + bw2 / 2, fy + fh, fs * 0.62, "#0f172a", "center", 700, bw2); void nm; });
    const ty = fy + fh + fs * 1.1; T1(c, `Босго ${nf(+P.thr, 1)}: ${info.nEv} үйл явдал · дундаж ${nf(info.dMean, 1)} сар · хамгийн урт ${info.dMax} сар`, fx, ty, fs * 0.78, "#0f172a", "left", 700, fw);
    T1(c, `Хамгийн их хэмжээ ${nf(info.mMax, 1)} · эрчим ${nf(info.iMax, 2)} · оргил ${nf(info.pk, 2)}`, fx, ty + fs * 1.15, fs * 0.78, "#0f172a", "left", 700, fw);
    T1(c, `r(SPI, хөрсний чийг) = ${nf(info.rSM, 2)} · r(SPI, NDVI) = ${nf(info.rND, 2)} (5–9-р сар)`, fx, ty + fs * 2.3, fs * 0.78, "#0f172a", "left", 700, fw);
    bd.dirty();
  }
  function rec() {
    const s = stn(), si = SKD.indexOf(P.stn), k = +P.k, I = info;
    X.row([s.name, `SPI-${k}`, nf(+P.thr, 1), I.nEv, nf(I.dMean, 1), nf(I.mMax, 1), nf(I.pk, 2), nf(I.below, 1), nf(I.rSM, 2), nf(I.rND, 2)]);
    st.log.push([si, k, +P.thr, I.nEv, +I.dMean.toFixed(2), +I.mMax.toFixed(2), Number.isFinite(I.pk) ? +I.pk.toFixed(2) : 0, +I.below.toFixed(2), +(I.rSM || 0).toFixed(3), +(I.rND || 0).toFixed(3)]);
    if (st.log.length > 40) st.log.shift(); if (!st.cmp.includes(P.cmp)) st.cmp.push(P.cmp); X.note(`Бүртгэв: SPI-${k}, ${I.nEv} үйл явдал`); X.step(1);
  }
  function score() {
    const Lg = st.log, byS = {}; for (const r of Lg) (byS[r[0]] ||= []).push(r);
    const ks = Object.values(byS).map((a) => new Set(a.map((r) => r[1])).size), thS = Object.values(byS).some((a) => { const m = {}; for (const r of a) (m[r[1]] ||= new Set()).add(r[2]);
      return Object.values(m).some((q) => q.size >= 2); });
    const r1 = Lg.filter((r) => r[2] === -1), fq = r1.find((r) => Math.abs(r[7] - 15.9) <= 6), c1 = Math.max(0, ...ks) >= 3, c2 = st.cmp.length >= 2, c3 = thS, c4 = !!fq, c5 = Object.keys(byS).length >= 2,
      c6 = st.dm.length >= 1;
    const sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    const best = (j) => { const a = Lg.slice().sort((p, q) => q[j] - p[j])[0]; return a ? `SPI-${a[1]} (r = ${nf(a[j], 2)})` : "—"; };
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг станцад ${Math.max(0, ...ks)} хугацааны масштабаар SPI тооцсон (≥ 3, 25) — хөрсний чийгтэй хамгийн сайн: ${best(8)}, NDVI-тэй: ${best(9)}<br>` +
      `${ok(c2)} Хөрсний чийг ба NDVI-тэй хоёуланг нь харьцуулсан (15)<br>${ok(c3)} Нэг масштабд 2 өөр босгоор үйл явдлыг тоолсон (15)<br>` +
      `${ok(c4)} SPI ≤ −1 сарын хувь ${fq ? nf(fq[7], 1) : "—"} % — онолын 15.9 %-тай ойр (±6, 15): гамма → хэвийн хувиргалт зөв<br>${ok(c5)} ${Object.keys(byS).length} станц (≥ 2, 15)<br>` +
      `${ok(c6)} Гантай ${st.dm.length} сарыг курсороор шалгасан (≥ 1, 15). Лавлах: SPI-1–3 — хөрсний чийг, SPI-3–6 — ургамал, SPI-12 — гол, гүний ус.`);
    X.step(5);
  }
  return {
    title: "Гангийн судалгаа: SPI, гангийн үйл явдал, хөрсний чийг ба NDVI",
    goal: "Станцын сарын хур тунадасны 40 жилийн цуваанаас <b>хур тунадасны стандарт индекс (SPI)</b>-ийг 1, 3, 6, 12 сарын масштабаар (гамма → стандарт хэвийн) тооцож, " +
      "<b>гангийн давтамж, үргэлжлэх хугацаа, хэмжээ, эрчим</b>-ийг тодорхойлох; SPI-г <b>хөрсний чийг</b> ба <b>ургамлын индекс (NDVI)</b>-тэй харьцуулж аль масштаб нь тохирохыг олох.",
    kit: ["Монголын 15 станцын норм (ойролцоо)", "40 жилийн сарын цуваа (seed — сургалтын)", "Хур тунадас хэмжигч, хэмжээст цилиндр", "Хөрсний чийгийн мэдрэгч (хувин загвар)", "Тал хээрийн гадарга, өвс (NDVI)"],
    theory: "<b>SPI (Маккий 1993):</b> k сарын нийлбэр x-ийг хуанлийн сар бүрээр гамма тархалтад тааруулна: g(x) = x<sup>α−1</sup>e<sup>−x/β</sup>/(β<sup>α</sup>Γ(α)); " +
      "Томын ойролцоо үнэлгээ A = ln x̄ − (Σ ln x)/n, α = (1 + √(1 + 4A/3))/(4A), β = x̄/α. Тэг хурын хувь q: H(x) = q + (1 − q)G(x); SPI = Φ⁻¹(H(x)).<br>" +
      "<b>Ангилал:</b> ≥ 2 хэт чийглэг · 1.5–2 маш · 1–1.5 дунд · −1…1 хэвийн · −1…−1.5 дунд зэргийн ган (онолын 9.2 %) · −1.5…−2 хүчтэй (4.4 %) · ≤ −2 хэт хүчтэй (2.3 %).<br>" +
      "<b>Үйл явдал:</b> SPI < 0 тасралтгүй үе, дор хаяж нэг удаа ≤ босго; хэмжээ = −ΣSPI, эрчим = хэмжээ/үргэлжлэх хугацаа.<br>" +
      "<b>Хөрсний чийг:</b> хувин загвар (100 мм), Торнтвейтийн PET, P ≥ PET бол дүүрнэ, үгүй бол S·e<sup>−(PET−P)/100</sup>; цас хөлдүү үед хуримтлагдана. NDVI нь 2 сарын чийгээс хамаарна (сургалтын загвар).",
    safety: "Компьютерийн ажил. Цуваа — сургалтын (seed); бодит гангийн мэдээнд ≥ 30 жилийн нормтой станцын өгөгдөл, хөрсний чийгийн хэмжилт, хиймэл дагуулын NDVI-г хослуулна. " +
      "Хээрийн хэмжилтэд ган, гангийн үед түймрийн аюул, ус, нарны хамгаалалтаа бэлтгэнэ.",
    steps: ["Станц сонгож SPI-3-ыг тооцож самбарын цуваа, гамма тааруулалтыг уншина.", "«Бүртгэх» — SPI-1, 3, 6, 12-ыг ээлжлэн бүртгэнэ.",
      "Хөрсний чийг ба NDVI-тэй харьцуулж корреляцыг тэмдэглэнэ.", "Он, сарыг сольж (эсвэл «Тоглуулах») гантай сарыг газар дээр харна.",
      "Босгыг −1 → −1.5 → −2 болгож үйл явдлын тоог харьцуулна; өөр станцад давтана.", "«Дүгнэлт» — оноо ба лавлахтай харьцуулалт."],
    params: [
      { k: "stn", n: "Станц", opts: MS0.map((s, i) => [SKD[i], s.name]), v: "m0" },
      { k: "k", n: "SPI-ийн масштаб", opts: [[1, "SPI-1 (1 сар)"], [3, "SPI-3 (3 сар)"], [6, "SPI-6 (6 сар)"], [12, "SPI-12 (12 сар)"]], v: 3 },
      { k: "thr", n: "Гангийн босго", opts: [[-1, "−1.0 (дунд зэрэг)"], [-1.5, "−1.5 (хүчтэй)"], [-2, "−2.0 (хэт хүчтэй)"]], v: -1 },
      { k: "cmp", n: "Харьцуулах", opts: [["sm", "Хөрсний чийг"], ["ndvi", "Ургамлын индекс (NDVI) аномали"]], v: "sm" },
      { k: "yr", n: "Он", u: "", min: Y0, max: Y0 + NY - 1, step: 1, v: 2000 },
      { k: "mo", n: "Сар", u: "", min: 1, max: 12, step: 1, v: 7 },
    ],
    actions: [{ k: "rec", n: "SPI бүртгэх", icon: "rec", pri: true }, { k: "play", n: "Тоглуулах / зогсоох", icon: "play" }, { k: "new", n: "Шинэ цуваа (seed)", icon: "shuffle" }, { k: "res", n: "Дүгнэлт",
      icon: "check" }],
    chart: { x: "Он", y: "SPI", type: "line", series: [{ n: "SPI", c: "#b45309" }, { n: "Харьцуулалт", c: "#0e7490" }] },
    cols: ["Станц", "Индекс", "Босго", "Үйл явдал", "Дундаж, сар", "Хэмжээ (их)", "Оргил", "≤ босго, %", "r хөрс", "r NDVI"],
    view: K.view({ w: 15.4, h: 6.4, target: [0.2, 2.0, -0.2], dir: [0, 0.46, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.cmp = []; st.dm = []; st.play = 0; X.clearRows(); X.result(null); gen(); },
    onParam(k) {
      if (k === "stn") { gen(); X.step(0); } else if (k === "k" || k === "thr") { calc(); X.step(k === "thr" ? 4 : 1); } else if (k === "cmp") { chart(); if (!st.cmp.includes(P.cmp)) st.cmp.push(P.cmp); X.step(2); }
      else cursor();
    },
    onAction(k) {
      if (k === "rec") rec(); else if (k === "play") { st.play = st.play ? 0 : 1; acc = 0; X.act("play", { on: !!st.play }); }
      else if (k === "new") { st.seed = seed0(); gen(); X.note("Шинэ сургалтын цуваа (seed)"); } else if (k === "res") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!st.play) return; acc += dt; if (acc < 0.25) return; acc = 0; let t = cur + 1; if (t >= N) { t = N - 1; st.play = 0; X.act("play", { on: false }); }
      X.setParam("yr", Y0 + Math.floor(t / 12)); X.setParam("mo", t % 12 + 1); cursor();
    },
    read: () => [["Курсор", `${Y0 + Math.floor(cur / 12)} он ${MS[cur % 12]}-р сар`], [`SPI-${P.k}`, nf(R?.spi[cur], 2)], ["Сарын хур", nf(Pm[cur], 1), "мм"], ["Хөрсний чийг", nf(SMo[cur], 0), "%"],
      ["NDVI", nf(NDV[cur], 3)], ["Гангийн үйл явдал", String(info?.nEv ?? 0)], ["Хамгийн урт ган", nf(info?.dMax, 0), "сар"], ["r (SPI, хөрсний чийг)", nf(info?.rSM, 2)]],
    busy: () => !!st.play,
    snap: () => pack({ seed: st.seed, log: st.log, cmp: st.cmp, dm: st.dm, play: st.play }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 10).map((r) => [Math.round(num(r[0], 0, MS0.length - 1, 0)), oneOf(r[1], [1, 3, 6, 12], 3),
        oneOf(r[2], [-1, -1.5, -2], -1), Math.round(num(r[3], 0, 999, 0)), num(r[4], 0, 480, 0), num(r[5], 0, 999, 0), num(r[6], -9, 9, 0), num(r[7], 0, 100, 0), num(r[8], -1, 1, 0), num(r[9], -1, 1, 0)]);
      st.cmp = (Array.isArray(s.cmp) ? s.cmp : []).filter((v) => v === "sm" || v === "ndvi").slice(0, 2); st.dm = arrN(s.dm, 50, 0, N - 1, 0).map(Math.round);
      st.play = s.play ? 1 : 0; X.act("play", { on: !!st.play }); if (sd !== st.seed) { st.seed = sd; gen(); } else cursor();
    },
    dispose() {},
  };
};

/* ======================= desert — хуурайшлын индекс P/PET ======================= */
const e0 = (t) => 0.6108 * Math.exp(17.27 * t / (t + 237.3));   // ханасан уурын даралт, кПа
const UNEP = [[0.05, "Хэт хуурай", "#b91c1c"], [0.2, "Хуурай", "#ea580c"], [0.5, "Хагас хуурай", "#f59e0b"], [0.65, "Хуурай, хагас чийглэг", "#a3e635"], [99, "Чийглэг", "#16a34a"]];
const unep = (ai) => (!Number.isFinite(ai) ? -1 : UNEP.findIndex((u) => ai < u[0]));
// PET (мм/сар): th — Торнтвейт; hg — Харгривс (1985); pm — ФАО-56 Пенман–Монтейт (сарын, Rs = 0.16√ΔT·Ra)
function petOf(kind, t, s, o) {
  const lat = s.at[1], z = Math.max(0, s.elev || 0);
  if (kind === "th") return thw(t, lat);
  return t.map((T0, m) => { const Ra = insol(lat, MID[m]), tx0 = T0 + o.dtr / 2, tn = T0 - o.dtr / 2;
    if (kind === "hg") return Math.max(0, 0.0023 * Math.max(0, T0 + 17.8) * Math.sqrt(o.dtr) * 0.408 * Ra) * DIM[m];
    const es = (e0(tx0) + e0(tn)) / 2, ea = es * o.rh / 100, Rs = 0.16 * Math.sqrt(o.dtr) * Ra, Rso = (0.75 + 2e-5 * z) * Ra, Rns = 0.77 * Rs, sig = 4.903e-9;
    const Rnl = sig * ((tx0 + 273.16) ** 4 + (tn + 273.16) ** 4) / 2 * (0.34 - 0.14 * Math.sqrt(ea)) * (1.35 * Math.min(1, Rs / Math.max(1e-6, Rso)) - 0.35), Rn = Rns - Rnl;
    const Gs = 0.14 * (T0 - t[(m + 11) % 12]), dl = 4098 * e0(T0) / (T0 + 237.3) ** 2, Pa = 101.3 * ((293 - 0.0065 * z) / 293) ** 5.26, ga = 0.000665 * Pa;
    const et = (0.408 * dl * (Rn - Gs) + ga * 900 / (T0 + 273) * o.u2 * (es - ea)) / (dl + ga * (1 + 0.34 * o.u2)); return Math.max(0, et) * DIM[m]; });
}
M.desert = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, WN = ["Каир", "Дубай", "Лос-Анжелес", "Перт", "Лхас", "Лондон", "Сингапур"];
  const SL = D.MN.stations.concat(WN.map((n) => D.STN.find((s) => s.name === n)).filter(Boolean)), SKE = SL.map((_, i) => "d" + i), GOBI = ["Даланзадгад", "Сайншанд", "Замын-Үүд"], WEST = ["Ховд", "Улаангом", "Өлгий",
    "Алтай"];
  const st = { seed: seed0(), log: [] }; const MN = { th: "Торнтвейт", hg: "Харгривс", pm: "Пенман–Монтейт" };
  let S = null, cal = null, pan = 1, acc = 0;
  // 3D: элсэн манхантай говь, заг, ууршилтын тогоо (A анги), анемометр, хур тунадас хэмжигч, элсний бөөм, самбар
  const tg = GK.terrain(777, { n: 97, kind: "dunes", cell: 40 }), g2 = GK.grid(97, 61, 0, 40); g2.a.set(tg.a.subarray(18 * 97, 79 * 97)); const gs = gstats(g2);
  const TR = G.terrain(g2, { size: 7.2, hx: 3, at: [-3.55, 0, 0.1], color: (z) => { const f = clamp((z - gs.min) / ((gs.max - gs.min) || 1), 0, 1); return [lerp(196, 236, f), lerp(156, 204, f), lerp(98, 142, f)]; },
    tag: "Говийн гадарга — элсэн манхан" });
  const HY = new Float32Array(97 * 61); for (let j = 0; j < 61; j++) for (let i = 0; i < 97; i++) HY[j * 97 + i] = TR.c2w(i, j, 0).y;
  const NS = G.low ? 26 : 60, sx = G.trees(NS, { kind: "saxaul", scale: 1.25 }), SP = []; { const Rg = rx(55); for (let q = 0; q < NS; q++) SP.push([2 + Rg() * 92, 2 + Rg() * 56, 0.6 + 0.6 * Rg(), Rg()]); }
  const NP = G.low ? 140 : 380, pt = G.parts(NP, { size: 0.06, color: "#d9b77a" }), PP = []; { const Rp = rx(56); for (let q = 0; q < NP; q++) PP.push([Rp() * 96, 2 + Rp() * 56, Rp() * TAU, 0.5 + Rp()]); }
  const bd = G.board(1024, 640, { w: 7.0, at: [3.85, 0, -1.0], tilt: -0.2, title: "Ус, дулааны тэнцэл ба хуурайшлын индекс" });
  const pg = new T.Group(); X.add(pg, 0.95, 0, 2.3); pg.add(K.sculpt("gclm-pan", (s) => { s.box(1.5, 0.12, 1.5, 0, 0, 0, "#a16207"); for (const x of [-0.5, 0, 0.5]) s.box(0.06, 0.1, 1.45, x, 0.12, 0, "#854d0e");
    s.cyl(0.62, 0.62, 0.25, 0, 0.22, 0, "#cbd5e1", { m: 1, open: true }).cyl(0.62, 0.62, 0.02, 0, 0.22, 0, "#94a3b8", { m: 1 }); }));
  const wm = K.own("#38bdf8", { r: 0.1, op: 0.82 }), wat = new T.Mesh(K.geo("gclm-disc", () => new T.CircleGeometry(0.6, 32)), wm); wat.rotation.x = -Math.PI / 2; pg.add(wat);
    X.tag(pg, "Ууршилтын тогоо (A анги) — ууршилтыг шууд хэмжинэ");
  X.add(mkMast(K, 1.9), 2.6, 0, 2.45); const cups = X.add(mkCups(K), 2.6, 1.92, 2.45); X.tag(cups, "Анемометр — 2 м-ийн салхины хурд");
  X.add(mkGauge(K), 0.05, 0, 2.75); const lA = K.label("", [-3.55, 1.9, 0.1], { cls: "hot" });
  function defaults() { const s = SL[Math.max(0, SKE.indexOf(P.stn))], pa = sum(s.p), tw = Math.max(...s.t), tc = Math.min(...s.t);
    X.setParam("u2", GOBI.includes(s.name) ? 4.5 : WEST.includes(s.name) ? 3.5 : 3); X.setParam("rh", clamp(Math.round((35 + 0.02 * pa) / 5) * 5, 25, 80));
    X.setParam("dtr", clamp(Math.round(7 + 9 * (1 - Math.min(1, pa / 900)) + 0.05 * (tw - tc)), 6, 18)); }
  function calc() {
    S = SL[Math.max(0, SKE.indexOf(P.stn))]; const t = S.t.map((v) => v + +P.dT), p = S.p.map((v) => v * (1 + +P.dP / 100)), o = { u2: +P.u2, rh: +P.rh, dtr: +P.dtr };
    const pet = petOf(P.pet, t, S, o), Pn = sum(p), En = sum(pet), ai = En > 0 ? Pn / En : 99, all = { th: sum(petOf("th", t, S, o)), hg: sum(petOf("hg", t, S, o)), pm: sum(petOf("pm", t, S, o)) };
    const si = SKE.indexOf(P.stn), Rr = R2(st.seed, 41, si), cvT = clamp(0.1 + 3.2 / Math.sqrt(Math.max(1, sum(S.p))), 0.12, 0.9), a = 1 / cvT ** 2, yrs = [];
    for (let y = 0; y < 30; y++) yrs.push(ginv(clamp(Rr(), 1e-4, 1 - 1e-4), a, Pn / a)); const cv = ST.sd(yrs) / (mean(yrs) || 1) * 100;
    cal = { t, p, pet, Pn, En, ai, cls: unep(ai), all, yrs, cv, def: sum(pet.map((e, m) => Math.max(0, e - p[m]))) };
    X.chartCfg({ x: "Сар", y: "мм/сар", type: "line", xr: [1, 12], series: [{ n: "Хур тунадас P", c: "#1d4ed8" }, { n: `PET (${MN[P.pet]})`, c: "#ea580c" }] });
    X.plotSet(0, p.map((v, m) => [m + 1, +v.toFixed(1)])); X.plotSet(1, pet.map((v, m) => [m + 1, +v.toFixed(1)]));
    scene(); draw();
  }
  function scene() {
    const f = clamp(Math.log10(Math.max(cal.ai, 0.02) / 0.02) / Math.log10(50), 0, 1), nOn = Math.round(NS * (0.05 + 0.95 * f * f));
    for (let q = 0; q < NS; q++) { const [i, j, s0] = SP[q]; if (q >= nOn) { sx.hide(q); continue; } const w = TR.c2w(i, j, 0); sx.set(q, w.x, w.y, w.z, s0 * (0.5 + 0.7 * f), clamp(0.7 - f, -0.3, 0.8)); }
    lA.set(`P/PET = ${nf(cal.ai, 2)} · ${cal.cls >= 0 ? UNEP[cal.cls][1] : "—"}`);
  }
  function draw() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, fs = SM ? 21 : 18, C0 = cal; bg(c, W, H, "#fbfaf7");
    T1(c, `${S.name}: P = ${nf(C0.Pn, 0)} мм, PET = ${nf(C0.En, 0)} мм (${MN[P.pet]})`, 12, 18, fs, "#0f172a", "left", 800, 560);
    const x0 = 46, y0 = 40, w0 = 520, h0 = H - y0 - 60, mx = Math.max(10, ...C0.p, ...C0.pet) * 1.1, Y = (v) => y0 + h0 - v / mx * h0, bw = w0 / 12;
    box(c, x0, y0, w0, h0, "#ffffff", "#cbd5e1"); for (const v of [0, mx * 0.25, mx * 0.5, mx * 0.75]) { c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(x0, Y(v)); c.lineTo(x0 + w0, Y(v)); c.stroke();
      T1(c, nf(v, 0), x0 - 5, Y(v), fs * 0.72, "#475569", "right", 600); }
    for (let m = 0; m < 12; m++) { const xb = x0 + m * bw, p = C0.p[m], e = C0.pet[m]; if (e > p) { c.fillStyle = "rgba(234,88,12,.15)"; c.fillRect(xb, Y(e), bw, Y(p) - Y(e)); }
      c.fillStyle = "#3b82f6"; c.fillRect(xb + bw * 0.12, Y(p), bw * 0.36, y0 + h0 - Y(p)); c.fillStyle = "#f97316"; c.fillRect(xb + bw * 0.52, Y(e), bw * 0.36, y0 + h0 - Y(e));
      T1(c, MS[m], xb + bw / 2, y0 + h0 + fs * 0.7, fs * 0.72, "#475569", "center", 600); }
    T1(c, `■ P   ■ PET   ▒ ус дутагдал ${nf(C0.def, 0)} мм/жил`, x0, H - 18, fs * 0.8, "#334155", "left", 700, w0);
    // UNEP-ийн шкал (лог)
    const ax = 600, aw = W - ax - 16, ay = 56, L10 = (v) => ax + clamp(Math.log10(v / 0.01) / Math.log10(300), 0, 1) * aw; T1(c, "Хуурайшлын индекс AI = P/PET (UNEP)", ax, 26, fs * 0.9, "#0f172a", "left", 800, aw);
    let xa = ax; UNEP.forEach(([u, nm, col]) => { const xb = L10(Math.min(u, 3)); c.fillStyle = col; c.fillRect(xa, ay, xb - xa, 34); T1(c, nm, (xa + xb) / 2, ay + 50, fs * 0.6, "#0f172a", "center", 700, xb - xa - 2);
      xa = xb; });
    for (const v of [0.01, 0.05, 0.2, 0.5, 0.65, 1, 3]) T1(c, String(v), L10(v), ay - 9, fs * 0.6, "#475569", "center", 600);
    for (const r of st.log.slice(-12)) { const xx = L10(Math.max(0.01, r[9])); c.fillStyle = "#334155"; c.fillRect(xx - 1.5, ay + 34, 3, 10); }
    const xm = L10(Math.max(0.01, C0.ai)); c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(xm, ay + 36); c.lineTo(xm - 9, ay + 52); c.lineTo(xm + 9, ay + 52); c.fill();
    T1(c, `AI = ${nf(C0.ai, 3)} → ${C0.cls >= 0 ? UNEP[C0.cls][1] : "—"}`, ax, ay + 80, fs * 0.95, C0.cls >= 0 ? UNEP[C0.cls][2] : "#0f172a", "left", 800, aw);
    T1(c, `PET: Торнтвейт ${nf(C0.all.th, 0)} · Харгривс ${nf(C0.all.hg, 0)} · П–М ${nf(C0.all.pm, 0)} мм`, ax, ay + 108, fs * 0.72, "#334155", "left", 700, aw);
    // жилийн хур — 30 жил (сургалтын), CV
    const by = ay + 132, bh = H - by - 46, ym = Math.max(...C0.yrs) * 1.1, bw2 = aw / 30; box(c, ax, by, aw, bh, "#ffffff", "#cbd5e1");
    C0.yrs.forEach((v, q) => { c.fillStyle = v < C0.Pn * 0.7 ? "#ea580c" : "#60a5fa"; const hh = v / ym * bh; c.fillRect(ax + q * bw2 + 1, by + bh - hh, bw2 - 2, hh); });
    const yMean = by + bh - mean(C0.yrs) / ym * bh; c.strokeStyle = "#0f172a"; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(ax, yMean); c.lineTo(ax + aw, yMean); c.stroke(); c.setLineDash([]);
    T1(c, `Жилийн хур, 30 жил (сургалтын): CV = ${nf(C0.cv, 0)} %`, ax, by + bh + fs * 0.9, fs * 0.78, "#0f172a", "left", 700, aw);
    T1(c, `ΔT ${sgn(+P.dT, 1)} °C · ΔP ${sgn(+P.dP, 0)} % · салхи ${nf(+P.u2, 1)} м/с · RH ${nf(+P.rh, 0)} %`, ax, by + bh + fs * 2, fs * 0.72, "#475569", "left", 600, aw);
    bd.dirty();
  }
  function rec() {
    const si = SKE.indexOf(P.stn), C0 = cal;
    X.row([S.name, MN[P.pet], sgn(+P.dT, 1), sgn(+P.dP, 0), nf(+P.u2, 1), nf(+P.rh, 0), nf(C0.Pn, 0), nf(C0.En, 0), nf(C0.ai, 3), C0.cls >= 0 ? UNEP[C0.cls][1] : "—", nf(C0.cv, 0)]);
    st.log.push([si, P.pet, +P.dT, +P.dP, +P.u2, +P.rh, +P.dtr, +C0.Pn.toFixed(1), +C0.En.toFixed(1), +C0.ai.toFixed(4), +C0.cv.toFixed(1)]); if (st.log.length > 50) st.log.shift();
    X.note(`Бүртгэв: AI = ${nf(C0.ai, 3)} (${C0.cls >= 0 ? UNEP[C0.cls][1] : "—"})`); X.step(1); draw();
  }
  function score() {
    const Lg = st.log, base = Lg.filter((r) => r[2] === 0 && r[3] === 0), by = (f) => { const m = {}; for (const r of Lg) (m[f(r)] ||= []).push(r); return m; };
    const m3 = Object.values(by((r) => r[0])).find((a) => new Set(a.filter((r) => r[2] === 0 && r[3] === 0).map((r) => r[1])).size >= 3), cls = new Set(base.map((r) => unep(r[9])));
    const sens = Object.values(by((r) => r[0] + "|" + r[1])).map((a) => { const b0 = a.find((r) => r[2] === 0 && r[3] === 0), t1 = a.find((r) => r[2] !== 0 && r[3] === 0), p1 = a.find((r) => r[3] !== 0 && r[2] === 0);
      return b0 && t1 && p1 ? { t: (t1[9] / b0[9] - 1) * 100 / t1[2], p: (p1[9] / b0[9] - 1) * 100 / (p1[3] / 10) } : null; }).find(Boolean);
    const wind = Object.values(by((r) => r[0] + "|pm|" + r[5] + "|" + r[2] + "|" + r[3])).map((a) => a.filter((r) => r[1] === "pm")).find((a) => new Set(a.map((r) => r[4])).size >= 2);
    const hum = Object.values(by((r) => r[0] + "|" + r[4] + "|" + r[2] + "|" + r[3])).map((a) => a.filter((r) => r[1] === "pm")).find((a) => new Set(a.map((r) => r[5])).size >= 2);
    const cvS = new Set(Lg.map((r) => r[0])), c1 = !!m3, c2 = cls.size >= 3, c3 = !!sens, c4 = !!wind, c5 = cvS.size >= 2, c6 = !!hum,
      sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0) + (c6 ? 10 : 0);
    let wtxt = ""; if (wind) { const a = wind.slice().sort((p, q) => p[4] - q[4]), lo = a[0], hi = a[a.length - 1]; wtxt = ` — ${nf(lo[4], 1)} → ${nf(hi[4], 1)} м/с: PET ${sgn((hi[8] / lo[8] - 1) * 100, 0)} %`; }
    let mtxt = ""; if (m3) { const g = (k) => m3.find((r) => r[1] === k && r[2] === 0 && r[3] === 0);
      mtxt = ` — PET: Т ${nf(g("th")[8], 0)}, Х ${nf(g("hg")[8], 0)}, П–М ${nf(g("pm")[8], 0)} мм (хүйтэн хуурай газарт Торнтвейт бага гаргана)`; }
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг станцад PET-ийн 3 аргыг харьцуулсан (25)${mtxt}<br>${ok(c2)} UNEP-ийн ${cls.size} өөр ангиллын станц (≥ 3, 20)<br>` +
      `${ok(c3)} Мэдрэмж: ${sens ? `AI ${sgn(sens.t, 1)} %/°C, ${sgn(sens.p, 1)} % / +10 % хур` : "дулаарал ба хурын өөрчлөлтийг тус тусад нь бүртгэнэ"} (20)<br>` +
      `${ok(c4)} Салхины нөлөө (Пенман–Монтейт)${wtxt} (15)<br>${ok(c5)} ${cvS.size} станцын хурын хэлбэлзэл (CV) — хуурай бүсэд CV > 30 % (10)<br>${ok(c6)} Агаарын чийгшлийн нөлөө (П–М) (10)<br>` +
      `Лавлах: Монголын говь AI ≈ 0.05–0.2 (хуурай), Улаанбаатар орчим ≈ 0.3–0.5; UNEP-ийн хил 0.05 / 0.2 / 0.5 / 0.65.`);
    X.step(5);
  }
  return {
    title: "Цөлжилтийн уур амьсгалын хүчин зүйл: P/PET, ууршилт, хэлбэлзэл, салхи",
    goal: "Станцын сарын T, P-ээс <b>боломжит ууршилт (PET)</b>-ыг Торнтвейт, Харгривс, Пенман–Монтейтын аргаар тооцож, <b>хуурайшлын индекс AI = P/PET</b> ба UNEP-ийн ангиллыг тогтоох; " +
      "дулаарал, хур тунадасны бууралт, <b>салхи</b>, агаарын чийгшлийн нөлөө, жилийн хурын <b>хэлбэлзэл (CV)</b>-ийг хэмжиж цөлжилтөд аль хүчин зүйл илүү нөлөөлөхийг үнэлэх.",
    kit: ["22 станцын норм (ойролцоо)", "PET-ийн 3 томьёо", "Ууршилтын тогоо (A анги), анемометр, хур тунадас хэмжигч", "Салхи, чийгшил, хоногийн далайц (сургалтын утга)", "Говийн гадарга, заг, элсний бөөм"],
    theory: "<b>Торнтвейт:</b> PET = 16·(L/12)(N/30)(10T/I)<sup>a</sup>, I = Σ(T/5)<sup>1.514</sup> — зөвхөн температур." +
      " <b>Харгривс:</b> ET₀ = 0.0023·Ra·(T + 17.8)·√(Tмакс − Tмин) (Ra — агаар мандлын дээд хилийн цацраг).<br>" +
      "<b>ФАО-56 Пенман–Монтейт:</b> ET₀ = [0.408Δ(Rn − G) + γ·900/(T + 273)·u₂(e<sub>s</sub> − e<sub>a</sub>)] / [Δ + γ(1 + 0.34u₂)] — цацраг, салхи u₂, уурын дутагдал e<sub>s</sub> − e<sub>a</sub>.<br>" +
      "<b>AI = P/PET (UNEP 1992):</b> < 0.05 хэт хуурай · 0.05–0.2 хуурай · 0.2–0.5 хагас хуурай · 0.5–0.65 хуурай, хагас чийглэг · ≥ 0.65 чийглэг. Хуурай газрын хурын хэлбэлзэл их (CV = σ/x̄ > 30 %).<br>" +
      "<b>Салхи:</b> u₂ өсөхөд уурын тээвэрлэлт нэмэгдэж PET өснө; u₂ ≳ 4.5 м/с үед нарийн элс хөдөлж (салхины элэгдэл) ургамлын бүрхэвч сийрэгжинэ. Салхи, чийгшил, хоногийн далайц — <b>сургалтын утга</b>.",
    safety: "Компьютерийн ажил. Хээрийн хэмжилтэд (ууршилтын тогоо, анемометр) говийн халуун, шороон шуурга, усны хангамжийг тооцож, нүд, амьсгалын замаа хамгаална. " +
      "Цөлжилтийн үнэлгээнд уур амьсгалаас гадна бэлчээрийн ачаалал, хөрсний доройтлыг хамт авна.",
    steps: ["Станц сонгож гурван аргаар PET, AI-г тооцон «Бүртгэх».", "Өөр өөр бүсийн 3-аас олон станцыг (говь, хангай, дэлхийн) харьцуулна.",
      "ΔT = +2 °C ба ΔP = −20 %-ийг тус тусад нь тавьж мэдрэмжийг бүртгэнэ.", "Пенман–Монтейт аргаар салхи, агаарын чийгшлийг өөрчилнө.",
      "Жилийн хурын хэлбэлзэл (CV)-ийг харьцуулна.", "«Дүгнэлт» — оноо ба лавлахтай харьцуулалт."],
    params: [
      { k: "stn", n: "Станц", opts: SL.map((s, i) => [SKE[i], s.name]), v: "d2" },
      { k: "pet", n: "PET-ийн арга", opts: [["th", "Торнтвейт (T)"], ["hg", "Харгривс (T, ΔT, Ra)"], ["pm", "Пенман–Монтейт (ФАО-56)"]], v: "pm" },
      { k: "u2", n: "Салхины хурд (2 м)", u: "м/с", min: 0.5, max: 8, step: 0.5, v: 4.5 },
      { k: "rh", n: "Агаарын харьцангуй чийгшил", u: "%", min: 15, max: 85, step: 5, v: 40 },
      { k: "dtr", n: "Хоногийн температурын далайц", u: "°C", min: 4, max: 20, step: 1, v: 15 },
      { k: "dT", n: "Дулаарал ΔT", u: "°C", min: 0, max: 4, step: 0.5, v: 0 },
      { k: "dP", n: "Хурын өөрчлөлт ΔP", u: "%", min: -40, max: 20, step: 5, v: 0 },
    ],
    actions: [{ k: "rec", n: "Тооцоо бүртгэх", icon: "rec", pri: true }, { k: "def", n: "Станцын анхны утга", icon: "reset" }, { k: "new", n: "Шинэ цуваа (seed)", icon: "shuffle" }, { k: "res", n: "Дүгнэлт",
      icon: "check" }],
    chart: { x: "Сар", y: "мм/сар", type: "line", xr: [1, 12], series: [{ n: "P", c: "#1d4ed8" }, { n: "PET", c: "#ea580c" }] },
    cols: ["Станц", "Арга", "ΔT", "ΔP, %", "u₂", "RH", "P, мм", "PET, мм", "AI", "UNEP", "CV, %"],
    view: K.view({ w: 15.4, h: 6.4, target: [0.2, 2.0, -0.2], dir: [0, 0.46, 1] }),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); calc(); },
    onParam(k) {
      if (k === "stn") { defaults(); calc(); X.step(1); } else { calc(); X.step(k === "pet" ? 0 : k === "dT" || k === "dP" ? 2 : 3); }
    },
    onAction(k) {
      if (k === "rec") rec(); else if (k === "def") { defaults(); X.setParam("dT", 0); X.setParam("dP", 0); calc(); }
      else if (k === "new") { st.seed = seed0(); calc(); X.note("Шинэ сургалтын цуваа (seed)"); X.step(4); } else if (k === "res") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); const u = +P.u2; cups.rotation.y -= dt * u * 2.2;
      pan -= dt * (cal ? cal.En : 800) / 1800 * 0.25; if (pan < 0.3) pan = 1; wat.position.y = 0.24 + 0.2 * pan;
      const fa = clamp((u - 4.5) / 3.5, 0, 1), on = Math.round(NP * fa); acc += dt;
      for (let q = 0; q < NP; q++) { const p = PP[q]; if (q >= on) { pt.hide(q); continue; } p[0] += dt * u * 2.4 * p[3]; if (p[0] > 95) p[0] -= 95; p[2] += dt * 9 * p[3];
        const i = Math.floor(p[0]), j = Math.round(p[1]), y = HY[j * 97 + i] + 0.05 + 0.18 * Math.abs(Math.sin(p[2])), x = -3.55 - 3.6 + 7.2 * p[0] / 96, z = 0.1 - TR.D / 2 + TR.D * p[1] / 60;
        pt.set(q, x, y, z); } pt.flush();
    },
    read: () => [["Станц", S ? S.name : "—"], ["Жилийн хур P", nf(cal?.Pn, 0), "мм"], ["PET", nf(cal?.En, 0), "мм"], ["AI = P/PET", nf(cal?.ai, 3)], ["UNEP-ийн ангилал", cal && cal.cls >= 0 ? UNEP[cal.cls][1] : "—"],
      ["Усны дутагдал", nf(cal?.def, 0), "мм"], ["Хурын хэлбэлзэл CV", nf(cal?.cv, 0), "%"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-50) : []).filter((r) => Array.isArray(r) && r.length >= 11).map((r) => [Math.round(num(r[0], 0, SL.length - 1, 0)), oneOf(r[1], ["th", "hg", "pm"], "pm"),
        num(r[2], 0, 4, 0), num(r[3], -40, 20, 0), num(r[4], 0.5, 8, 3), num(r[5], 15, 85, 40), num(r[6], 4, 20, 12), num(r[7], 0, 9999, 0), num(r[8], 0, 9999, 0), num(r[9], 0, 99, 0), num(r[10], 0, 200, 0)]);
      calc();
    },
    dispose() {},
  };
};

/* ======================= heat — халуун давалгаа, хотын дулааны арал ======================= */
// Ротфуссын (NWS) халуунхны индекс: эхлээд Стедманы энгийн хэлбэр, ≥ 80 °F бол бүтэн регресс + засвар
function hiC(tc, rh) {
  const Tf = tc * 1.8 + 32, s0 = 0.5 * (Tf + 61 + (Tf - 68) * 1.2 + rh * 0.094); let h = (s0 + Tf) / 2;
  if (h >= 80) { h = -42.379 + 2.04901523 * Tf + 10.14333127 * rh - 0.22475541 * Tf * rh - 6.83783e-3 * Tf * Tf
      - 5.481717e-2 * rh * rh + 1.22874e-3 * Tf * Tf * rh + 8.5282e-4 * Tf * rh * rh - 1.99e-6 * Tf * Tf * rh * rh;
    if (rh < 13 && Tf >= 80 && Tf <= 112) h -= ((13 - rh) / 4) * Math.sqrt((17 - Math.abs(Tf - 95)) / 17); else if (rh > 85 && Tf >= 80 && Tf <= 87) h += ((rh - 85) / 10) * ((87 - Tf) / 5); }
  return (h - 32) / 1.8;
}
const HIC = [[27, "Хэвийн", "#86efac"], [32, "Болгоомжтой", "#fde047"], [41, "Маш болгоомжтой", "#fb923c"], [54, "Аюултай", "#ef4444"], [999, "Онц аюултай", "#7f1d1d"]];
const hiCls = (h) => (!Number.isFinite(h) ? -1 : HIC.findIndex((q) => h < q[0]));
const LCN = ["Барилгажсан", "Хөдөө (тариалан, бэлчээр)", "Цэцэрлэгт хүрээлэн", "Гол, ус"], LCC = ["#94a3b8", "#bef264", "#16a34a", "#38bdf8"];
const NXH = 64, NYH = 40, RSK = [[0, "#eef2f7"], [0.2, "#fde68a"], [0.45, "#fb923c"], [0.7, "#dc2626"], [1, "#6b1010"]].map(([t, c]) => [t, h2r(c)]);
const grad = (S, t) => { let i = 0; while (i < S.length - 2 && t > S[i + 1][0]) i++; const [t0, a] = S[i], [t1, b] = S[i + 1], u = clamp((t - t0) / (t1 - t0), 0, 1); return [0, 1, 2].map((q) => lerp(a[q], b[q], u)); };
function blur(a, r) { const o = new Float32Array(a.length), t = new Float32Array(a.length);
  for (let j = 0; j < NYH; j++) for (let i = 0; i < NXH; i++) { let s = 0, n = 0; for (let q = -r; q <= r; q++) { const x = i + q; if (x < 0 || x >= NXH) continue; s += a[j * NXH + x]; n++; } t[j * NXH + i] = s / n; }
  for (let j = 0; j < NYH; j++) for (let i = 0; i < NXH; i++) { let s = 0, n = 0; for (let q = -r; q <= r; q++) { const y = j + q; if (y < 0 || y >= NYH) continue; s += t[y * NXH + i]; n++; } o[j * NXH + i] = s / n;
    } return o; }
M.heat = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, CT = [["Улаанбаатар", 13, 50, 30], ["Бээжин", 9, 62, 35], ["Токио", 7, 72, 33], ["Каир", 11, 45, 40], ["Дубай", 9, 55, 44], ["Мумбай", 5, 80, 34], ["Нью-Йорк", 8, 65, 32]];
  const CS = CT.map(([n, dtr, rh, ta]) => Object.assign({ dtr, rh, ta }, D.STN.find((s) => s.name === n))).filter((c) => c.t), CK = CS.map((_, i) => "c" + i), NN = NXH * NYH, ND = 92;
  const st = { seed: seed0(), log: [], risk: 0 };
  let F = null, ser = null, TF = new Float32Array(NN), RF = new Float32Array(NN), HF = new Float32Array(NN), RK = new Float32Array(NN), meas = null, hw = null;
  // 3D: хотын гадарга (давхарга өнгө), барилга, хэмжигч хүн, аспирацийн психрометр, самбар
  const g0 = GK.grid(NXH, NYH, 0, 250), TR = G.terrain(g0, { size: 7.2, hx: 1, at: [-0.7, 0, 1.0], base: true, shade: false, color: (z, i, j) => colAt(i, j),
    pick: (i, j) => { X.setParam("px", Math.round(i / (NXH - 1) * 100)); X.setParam("py", Math.round(j / (NYH - 1) * 100)); measure(); X.step(0); }, tag: "Хот — дарж хэмжилтийн цэг сонгоно" });
  const mk = TR.mark(0, 0, "#7c3aed", 1.3), lM = K.label("", [0, 0, 0], { cls: "hot" }), LOTS = [];
  for (let j = 1; j < NYH - 1; j += 2) for (let i = 1; i < NXH - 1; i += 2) LOTS.push([i, j]);
  const cityM = G.city(LOTS.map(([i, j]) => ({ x: -TR.W / 2 + TR.W * i / (NXH - 1), z: -TR.D / 2 + TR.D * j / (NYH - 1), w: 1e-3, d: 1e-3, h: 0.01 })), { parent: TR.g });
  cityM.g.position.y = TR.yOf(0) + 0.002; const NT = G.low ? 60 : 140, trs = G.trees(NT, { kind: "broad", scale: 0.28, parent: TR.g });
  const bd = G.board(1024, 640, { w: 7.8, at: [-0.3, 0, -2.35], tilt: -0.12, title: "Халуун давалгаа, дулааны арал, халуунхны индекс" });
  const ps = new T.Group(); X.add(ps, 3.65, 0, 2.2, -0.35);
  ps.add(K.sculpt("gclm-psy", (s) => { s.box(0.7, 0.08, 0.4, 0, 0, 0, "#57534e").cyl(0.025, 0.025, 1.6, 0, 0.08, -0.1, "#9ca3af", { m: 1 }).box(0.5, 0.14, 0.2, 0, 1.7, -0.05, "#e5e7eb")
    .cyl(0.12, 0.12, 0.08, 0, 1.84, -0.05, "#cbd5e1", { m: 1 }); for (const x of [-0.13, 0.13]) s.cyl(0.035, 0.035, 1.05, x, 0.6, 0, "#e0f2fe").sph(0.05, x, 0.56, 0, x > 0 ? "#bfdbfe" : "#e2e8f0"); }));
  const colM = X.mat("#dc2626", { e: "#7f1d1d", ei: 0.3 }), col1 = new T.Mesh(K.rodGeo(), colM), col2 = new T.Mesh(K.rodGeo(), colM); col1.position.set(-0.13, 0.6, 0.036); col2.position.set(0.13, 0.6, 0.036);
  col1.scale.set(0.018, 0.5, 0.018); col2.scale.set(0.018, 0.4, 0.018); ps.add(col1, col2); X.tag(ps, "Аспирацийн психрометр — хуурай ба нойтон термометр");
  const city = () => CS[Math.max(0, CK.indexOf(P.city))];
  function fields() { // хотын бүтэц (seed): нягтрал, ногоон, ус, хүн ам, ахмад настны хувь
    const R = R2(st.seed, 51), nz = GK.noise(hash(st.seed, 52)), rho = new Float32Array(NN), veg = new Float32Array(NN), cls = new Uint8Array(NN), pop = new Float32Array(NN), eld = new Float32Array(NN);
    const cs = [[32 + R.g() * 2, 19 + R.g() * 1.5, 8.5, 1], [16 + R() * 8, 12 + R() * 6, 3.5, 0.55], [42 + R() * 10, 26 + R() * 6, 4, 0.5]], ph = R() * TAU, an = Array.from({ length: 5 }, (_,
      q) => q * TAU / 5 + R() * 0.6);
    const parks = Array.from({ length: 4 }, () => [cs[0][0] + R.g() * 9, cs[0][1] + R.g() * 6, 1.6 + R() * 1.6]);
    for (let j = 0; j < NYH; j++) for (let i = 0; i < NXH; i++) { const k = j * NXH + i; let d = 0; for (const [x, y, s, w] of cs) d += w * Math.exp(-((i - x) ** 2 + (j - y) ** 2) / (2 * s * s));
      const dx = i - cs[0][0], dy = j - cs[0][1], r0 = Math.hypot(dx, dy); let rd = 0; for (const a of an) { const l = Math.abs(-Math.sin(a) * dx + Math.cos(a) * dy), al = Math.cos(a) * dx + Math.sin(a) * dy;
        if (al > 0) rd = Math.max(rd, Math.exp(-l * l / 0.8)); }
      let r = clamp(d + 0.3 * rd * Math.exp(-r0 / 16) + 0.14 * nz.fbm(i / 7, j / 7, { oct: 3 }) - 0.1, 0, 1); const yr = 27 + 4 * Math.sin(i / 9 + ph), wtr = Math.abs(j - yr) < 1.1;
      const pk = parks.some(([x, y, s]) => (i - x) ** 2 + (j - y) ** 2 < s * s); cls[k] = wtr ? 3 : pk ? 2 : r > 0.33 ? 0 : 1; if (wtr) r = 0; else if (pk) r *= 0.1;
      rho[k] = r; veg[k] = wtr ? 0 : pk ? 0.85 : 0.65 - 0.55 * r; pop[k] = cls[k] > 1 ? 0 : 14000 * r ** 1.4 + 40;
        eld[k] = clamp(0.1 + 0.06 * nz.fbm(i / 11 + 9, j / 11, { oct: 3 }) + 0.05 * Math.exp(-r0 * r0 / 60), 0.05, 0.25); }
    F = { rho, veg, cls, pop, eld, rs: blur(rho, 2), pk: blur(Float32Array.from(cls, (c) => (c === 2 ? 1 : 0)), 2), ws: blur(Float32Array.from(cls, (c) => (c === 3 ? 1 : 0)), 1) };
    LOTS.forEach(([i, j], q) => { const k = j * NXH + i, r = rho[k], on = cls[k] === 0 && r > 0.36;   // байршил тогтмол — зөвхөн өндөр, өнгө (шинэ геометргүй)
      cityM.set(q, on ? { w: 0.12, d: 0.12, h: 0.04 + 0.5 * r * r * (0.5 + Math.abs(nz.n2(i * 0.7, j * 0.7))), c: r > 0.7 ? "#cbd5e1" : "#e7e5e4" } : { w: 1e-3, d: 1e-3, h: 0.01 }); });
    const tc = []; for (let k = 0; k < NN; k++) if (cls[k] === 2 || (cls[k] === 1 && rho[k] < 0.05 && R() < 0.035)) tc.push(k);
    for (let q = 0; q < NT; q++) { if (!tc.length) { trs.hide(q); continue; } const k = tc.splice(Math.floor(R() * tc.length), 1)[0], i = k % NXH, j = (k / NXH) | 0;
      trs.set(q, -TR.W / 2 + TR.W * (i + R() - 0.5) / (NXH - 1), TR.yOf(0), -TR.D / 2 + TR.D * (j + R() - 0.5) / (NYH - 1), 0.8 + 0.5 * R(), cls[k] === 2 ? 0 : 0.4); }
  }
  function series() { // зун (6–8-р сар, 92 өдөр): суурь 30 жил (1991–2020) ба сүүлийн жил (халуун давалгаатай, seed)
    const c = city(), ci = CK.indexOf(P.city), R = R2(st.seed, 61, ci), Rb = R2(7, 62, ci), sd = c.name === "Улаанбаатар" ? 3.1 : 2.4, tm = [];
    for (let d = 0; d < ND; d++) { const doy = 152 + d, mf = (doy - 15) / 30.44, m0 = Math.floor(mf), f = mf - m0; tm.push(lerp(c.t[clamp(m0, 0, 11)], c.t[clamp(m0 + 1, 0, 11)], f)); }
    const base = []; for (let y = 0; y < 30; y++) { let a = 0; const row = []; for (let d = 0; d < ND; d++) { a = 0.7 * a + Math.sqrt(0.51) * sd * Rb.g(); row.push(tm[d] + c.dtr / 2 + a - 0.3); } base.push(row); }
    const thr = (q) => Array.from({ length: ND }, (_, d) => { const v = []; for (const row of base) for (let w = -7; w <= 7; w++) { const e = d + w; if (e >= 0 && e < ND) v.push(row[e]); } return ST.quant(v, q); });
    const inj = new Float32Array(ND); for (let e = 0, ne = 2 + R.int(0, 1); e < ne; e++) { const a = R.int(3, ND - 10), l = R.int(3, 8), amp = 4 + 3 * R(); for (let d = a; d < Math.min(ND, a + l);
      d++) inj[d] += amp * Math.sin(Math.PI * (d - a + 0.5) / l) ** 0.6; }
    let a = 0; const tx0 = [], tn = [], td = [];
    for (let d = 0; d < ND; d++) { a = 0.7 * a + Math.sqrt(0.51) * sd * R.g(); const x = tm[d] + c.dtr / 2 + a + inj[d] + 0.6 + +P.dT; tx0.push(+x.toFixed(2)); tn.push(+(x - c.dtr - 0.25 * inj[d]).toFixed(2));
      td.push(+(tm[d] - (100 - c.rh) / 5 + 0.25 * a + 0.6 * R.g()).toFixed(2)); }
    ser = { tx: tx0, tn, td, p90: thr(0.9), p95: thr(0.95), tm };
  }
  function heatwaves() {
    const th = P.def === "abs" ? new Array(ND).fill(+P.tabs) : ser[P.def], nd = +P.nd, ev = []; let a = -1;
    for (let d = 0; d <= ND; d++) { const hot = d < ND && ser.tx[d] > th[d]; if (hot && a < 0) a = d; if (!hot && a >= 0) { if (d - a >= nd) ev.push([a, d - 1]); a = -1; } }
    const days = ev.flatMap(([p, q]) => ser.tx.slice(p, q + 1)), hott = ev.length ? ev.reduce((b, e) => (mean(ser.tx.slice(e[0], e[1] + 1)) > mean(ser.tx.slice(b[0], b[1] + 1)) ? e : b)) : null;
    hw = { ev, th, n: ev.length, f: days.length, dmax: ev.length ? Math.max(...ev.map(([p, q]) => q - p + 1)) : 0, amp: hott ? Math.max(...ser.tx.slice(hott[0], hott[1] + 1)) : NaN, mag: days.length ? mean(days) : NaN,
      hot: ser.tx.filter((v) => v >= +P.tabs).length, himax: Math.max(...ser.tx.map((v, d) => hiC(v, rhOf(v, ser.td[d], 0)))) };
  }
  const rhOf = (t, td, u) => clamp(100 * e0(td) * (1 - 0.06 * u) / e0(t), 5, 100);
  function temps() { // сонгосон өдөр, цагийн агаарын T, RH, HI талбар
    const d = clamp(Math.round(+P.day) - 1, 0, ND - 1), h = +P.hr, tx0 = ser.tx[d], tn = ser.tn[d], Tr = (tx0 + tn) / 2 + (tx0 - tn) / 2 * Math.cos(TAU * (h - 15) / 24), ng = Math.cos(TAU * (h - 2) / 24) * 0.5 + 0.5;
    const uhi = 1.5 + 3.8 * ng, g = +P.grn / 100, ve = new Float32Array(NN); for (let k = 0; k < NN; k++) ve[k] = F.veg[k] + (F.cls[k] === 0 ? g * (1 - F.veg[k]) : 0); const vs = blur(ve, 2);
    let mx = -99, mn = 99; for (let k = 0; k < NN; k++) { const U = clamp(1.15 * F.rs[k] - 0.6 * (vs[k] - 0.3), 0, 1), t = Tr + uhi * U - 1.2 * F.pk[k] - 0.9 * F.ws[k]; TF[k] = t; RF[k] = rhOf(t, ser.td[d], U);
      HF[k] = hiC(t, RF[k]);
      mx = Math.max(mx, t); mn = Math.min(mn, t); }
    const t15 = (tx0 + tn) / 2 + (tx0 - tn) / 2, hz = new Float32Array(NN), pm = Math.max(...F.pop); for (let k = 0; k < NN; k++) { const U = clamp(1.15 * F.rs[k] - 0.6 * (vs[k] - 0.3), 0, 1), t = t15 + 1.5 * U;
      hz[k] = clamp((hiC(t, rhOf(t, ser.td[d], U)) - 27) / 27, 0, 1); RK[k] = hz[k] * (0.6 * F.pop[k] / pm + 0.4 * (F.eld[k] - 0.05) / 0.2); }
    const ca = (250 * 250) / 1e6; let hiA = 0, hiP = 0; for (let k = 0; k < NN; k++) if (RK[k] >= 0.45) { hiA += ca; hiP += F.pop[k] * ca; }
    meas = Object.assign(meas || {}, { d, h, Tr, uhi, mx, mn, hiA, hiP, urb: mean(Array.from(TF).filter((_, k) => F.cls[k] === 0)), rur: mean(Array.from(TF).filter((_, k) => F.cls[k] === 1)) });
    TR.recolor(); measure(true); draw();
  }
  function colAt(i, j) {
    if (!F) return [200, 200, 200]; const k = j * NXH + i, L0 = P.lay;
    const lc = h2r(LCC[F.cls[k]]); if (L0 === "lc") return lc; if (L0 === "risk") return grad(RSK, clamp(RK[k] / 0.8, 0, 1));
    if (L0 === "hi") { const c = hiCls(HF[k]); return h2r(HIC[Math.max(0, c)][2]); }
    const tc = cmap("temp", clamp(0.47 + (TF[k] - meas.rur) / 5, 0, 1)); return [0, 1, 2].map((q) => lerp(lc[q], tc[q], 0.72));
  }
  function measure(quiet) {
    const i = Math.round(+P.px / 100 * (NXH - 1)), j = Math.round(+P.py / 100 * (NYH - 1)), k = j * NXH + i, t = TF[k], rh = RF[k], c = city(), Pa = 101.3 * ((293 - 0.0065 * c.elev) / 293) ** 5.26;
    const ea = rh / 100 * e0(t); let lo = -10, hi = t; for (let q = 0; q < 40; q++) { const m = (lo + hi) / 2; if (e0(m) - 6.62e-4 * Pa * (t - m) < ea) lo = m; else hi = m; } const tw = (lo + hi) / 2;
    Object.assign(meas, { i, j, k, t, rh, tw, hi: HF[k], cls: F.cls[k] }); TR.place(mk, i, j); const top = TR.c2w(i, j, 0.62); lM.at([top.x, top.y, top.z]);
    lM.set(`T ${nf(t, 1)} · Tн ${nf(tw, 1)} °C · RH ${nf(rh, 0)} % · HI ${nf(HF[k], 1)}`); col1.scale.y = clamp((t + 10) / 60, 0.05, 1) * 0.95; col2.scale.y = clamp((tw + 10) / 60, 0.05, 1) * 0.95; if (!quiet) draw();
  }
  function draw() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, fs = SM ? 21 : 18, C0 = city(), m = meas; bg(c, W, H, "#fbfaf7");
    T1(c, `${C0.name}: зуны өдрийн хамгийн их T (сургалтын цуваа) · ${P.def === "abs" ? "босго " + nf(+P.tabs, 0) + " °C" : (P.def === "p90" ? "90" : "95") + "-р хувь (1991–2020)"}`, 12, 18, fs * 0.92, "#0f172a",
      "left", 800, W * 0.6 - 16);
    const pts = ser.tx.map((v, d) => [d + 1, v]), th = hw.th.map((v, d) => [d + 1, v]);
    const pr = plot(c, 6, 30, W * 0.6, H * 0.5, [{ pts: ser.tn.map((v, d) => [d + 1, v]), c: "#60a5fa", w: 2 }, { pts: th, c: "#dc2626", w: 2.5, dash: [8, 5] }, { pts, c: "#ea580c", w: 3 }],
      { s: fs * 0.72, xr: [1, ND], lines: [{ x: m.d + 1, c: "#0f172a" }] });
    if (pr) for (const [a, b] of hw.ev) { c.fillStyle = "rgba(239,68,68,.16)"; const x1 = pr.sx(a + 0.5), x2 = pr.sx(b + 1.5); c.fillRect(x1, pr.Y0, x2 - x1, pr.ph); }
    T1(c, `HWN ${hw.n} · HWF ${hw.f} өдөр · HWD ${hw.dmax} · HWA ${nf(hw.amp, 1)} °C · ≥ ${nf(+P.tabs, 0)} °C: ${hw.hot} өдөр`, 14, H * 0.5 + 44, fs * 0.8, "#0f172a", "left", 700, W * 0.6 - 20);
    // хоногийн явц: хот ба хөдөө (өдөр d)
    const hrs = Array.from({ length: 25 }, (_, h) => h), d = m.d, tx0 = ser.tx[d], tn = ser.tn[d], Trh = (h) => (tx0 + tn) / 2 + (tx0 - tn) / 2 * Math.cos(TAU * (h - 15) / 24);
    const uh = (h) => 1.5 + 3.8 * (Math.cos(TAU * (h - 2) / 24) * 0.5 + 0.5), Uc = clamp(1.15 * Math.max(...F.rs) - 0.6 * (0.21 - 0.3), 0, 1);
    plot(c, 6, H * 0.5 + 74, W * 0.6, H * 0.5 - 78, [{ pts: hrs.map((h) => [h, Trh(h)]), c: "#16a34a", w: 2.5 }, { pts: hrs.map((h) => [h, Trh(h) + uh(h) * Uc]), c: "#dc2626", w: 3 }],
      { s: fs * 0.7, xr: [0, 24], lines: [{ x: m.h, c: "#0f172a" }] });
    T1(c, "— хөдөө", 14, H * 0.5 + 66, fs * 0.72, "#16a34a", "left", 800); T1(c, "— хотын төв (агаарын T, °C; хэвтээ — цаг)", 14 + fs * 4.6, H * 0.5 + 66, fs * 0.72, "#dc2626", "left", 800, W * 0.6 - 30 - fs * 4.6);
    // халуунхны индексийн хүснэгт (T × RH)
    const tx1 = W * 0.62 + 8, tw0 = W - tx1 - 10, Ts = [26, 28, 30, 32, 34, 36, 38, 40, 42], Rs = [20, 30, 40, 50, 60, 70, 80], cw = tw0 / (Rs.length + 1), ch = (H * 0.56 - 40) / (Ts.length + 1);
    T1(c, "Халуунхны индекс HI, °C", tx1, 18, fs * 0.85, "#0f172a", "left", 800, tw0);
    Rs.forEach((r, q) => T1(c, r + "%", tx1 + (q + 1.5) * cw, 40 + ch / 2, fs * 0.6, "#475569", "center", 700));
    Ts.forEach((t, p) => { const y = 40 + (p + 1) * ch; T1(c, t + "°", tx1 + cw / 2, y + ch / 2, fs * 0.62, "#475569", "center", 700);
      Rs.forEach((r, q) => { const v = hiC(t, r), cl = hiCls(v); box(c, tx1 + (q + 1) * cw, y, cw - 1, ch - 1, HIC[Math.max(0, cl)][2]);
        T1(c, nf(v, 0), tx1 + (q + 1.5) * cw, y + ch / 2, fs * 0.55, cl >= 3 ? "#ffffff" : "#0f172a", "center", 700); }); });
    if (m.t >= 25) { const mq = Ts.findIndex((t) => m.t < t + 1) + 1 || Ts.length, mr = clamp(Math.round((m.rh - 20) / 10), 0, Rs.length - 1) + 1; c.strokeStyle = "#0f172a"; c.lineWidth = 3;
      c.strokeRect(tx1 + mr * cw, 40 + mq * ch, cw - 1, ch - 1); }
    let y = H * 0.56 + 18; const ln = (t, v, cl = "#0f172a") => { T1(c, t, tx1, y, fs * 0.72, "#475569", "left", 600, tw0 * 0.58); T1(c, v, tx1 + tw0, y, fs * 0.78, cl, "right", 800, tw0 * 0.42); y += fs * 1.18; };
    const hc = hiCls(m.hi); ln("Цэг", LCN[m.cls]); ln("T / нойтон", `${nf(m.t, 1)} / ${nf(m.tw, 1)} °C`); ln("RH · HI", `${nf(m.rh, 0)} % · ${nf(m.hi, 1)} °C`, hc >= 0 ? (hc >= 2 ? "#dc2626" : "#0f172a") : "#0f172a");
    ln("Ангилал", hc >= 0 ? HIC[hc][1] : "—"); ln("Дулааны арал (хот − хөдөө)", `${sgn(m.urb - m.rur, 1)} °C`, "#dc2626"); ln("Эрсдэл өндөр бүс", `${nf(m.hiA, 1)} км² · ${nf(m.hiP / 1000, 0)} мян. хүн`);
    bd.dirty();
  }
  function recM() {
    const m = meas; X.row(["Хэмжилт", `${LCN[m.cls]} (${P.px}, ${P.py}) · ${m.d + 1}-р өдөр ${P.hr} цаг${+P.grn ? ` · ногоон +${P.grn} %` : ""}`, nf(m.t, 1), `${nf(m.rh, 0)} %`, nf(m.hi, 1),
      hiCls(m.hi) >= 0 ? HIC[hiCls(m.hi)][1] : "—", `нойтон ${nf(m.tw, 1)} °C`]);
    st.log.push(["m", +P.px, +P.py, m.cls, m.d, +P.hr, +m.t.toFixed(2), +m.rh.toFixed(1), +m.hi.toFixed(2), +P.grn]); if (st.log.length > 60) st.log.shift(); X.step(m.cls === 0 ? 1 : 0);
  }
  function recH() {
    X.row(["Халуун давалгаа", `${P.def === "abs" ? "≥ " + nf(+P.tabs, 0) + " °C" : P.def === "p90" ? "TX90p" : "TX95p"}, ≥ ${P.nd} өдөр${+P.dT ? `, ΔT +${P.dT}` : ""}`, nf(hw.amp, 1), `HWN ${hw.n}`, `HWF ${hw.f}`,
      `HWD ${hw.dmax}`, `хэт халуун ${hw.hot} өдөр`]);
    st.log.push(["h", P.def, +P.tabs, +P.nd, +P.dT, hw.n, hw.f, hw.dmax, Number.isFinite(hw.amp) ? +hw.amp.toFixed(2) : 0]); if (st.log.length > 60) st.log.shift(); X.step(3);
  }
  function score() {
    const Lg = st.log, ms = Lg.filter((r) => r[0] === "m"), hs = Lg.filter((r) => r[0] === "h"), key = (r) => r[4] + "|" + r[5] + "|" + r[9];
    const pair = (f) => { const g = {}; for (const r of ms.filter(f)) (g[key(r)] ||= []).push(r); return Object.values(g).map((a) => { const u = a.filter((r) => r[3] === 0), q = a.filter((r) => r[3] === 1);
      return u.length && q.length ? { h: a[0][5], v: mean(u.map((r) => r[6])) - mean(q.map((r) => r[6])) } : null; }).filter(Boolean); };
    const pr = pair(() => true), day = pr.find((p) => p.h >= 11 && p.h <= 17), ngt = pr.find((p) => p.h >= 21 || p.h <= 5), c1 = pr.length > 0, c2 = !!(day && ngt);
    const c3 = ms.length >= 3 && ms.some((r) => hiCls(r[8]) >= 2), defs = new Set(hs.filter((r) => r[4] === 0).map((r) => r[1])), c4 = defs.size >= 2;
    const gr = {}; for (const r of ms.filter((q) => q[3] === 0)) (gr[r[1] + "|" + r[2] + "|" + r[4] + "|" + r[5]] ||= []).push(r);
    const mit = Object.values(gr).map((a) => { const z = a.find((r) => r[9] === 0), g = a.filter((r) => r[9] >= 20).pop(); return z && g ? g[6] - z[6] : null; }).find((v) => v !== null && v !== undefined);
    const c5 = Number.isFinite(mit), w0 = hs.find((r) => r[4] === 0), w1 = hs.find((r) => r[4] > 0 && w0 && r[1] === w0[1]), c6 = !!w1 && st.risk > 0;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0), dl = (q) => (q === "abs" ? "үнэмлэхүй босго" : q === "p90" ? "TX90p" : "TX95p");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Хотын дулааны арал: ${pr.length ? pr.map((p) => `${p.h} цагт ${sgn(p.v, 1)} °C`).join(", ") : "хот ба хөдөөд нэг өдөр, цагт хэмжинэ"} (20)<br>` +
      `${ok(c2)} Өдөр ба шөнийн дулааны аралыг харьцуулсан (15) — шөнө илүү (барилга дулаан хадгална); лавлах 1–3 °C өдөр, 3–7 °C шөнө<br>` +
      `${ok(c3)} ${ms.length} хэмжилт, «Маш болгоомжтой» буюу түүнээс дээш халуунхны индекс илэрсэн (15)<br>` +
      `${ok(c4)} Халуун давалгааг ${defs.size} тодорхойлолтоор (${[...defs].map(dl).join(", ") || "—"}) тоолсон (≥ 2, 20)<br>` +
      `${ok(c5)} Ногоон байгууламжийн нөлөө: ${c5 ? sgn(mit, 1) + " °C" : "барилгажсан цэгт ногоон 0 ба ≥ 20 %-иар хэмжинэ"} (15)<br>` +
      `${ok(c6)} Эрсдэлийн зураг харсан ба дулаарлын хувилбарт (ΔT > 0) давалгааг дахин тоолсон (15)${w0 && w1 ? `: HWN ${w0[5]} → ${w1[5]}, HWF ${w0[6]} → ${w1[6]}` : ""}.`);
    X.step(5);
  }
  return {
    title: "Хэт халалт: халуунхны индекс, халуун давалгаа, хотын дулааны арал, эрсдэлийн зураг",
    goal: "Хотын янз бүрийн цэгт <b>психрометр</b>-ээр хуурай ба нойтон термометрийн заалт авч харьцангуй чийгшил, <b>халуунхны индекс (Ротфусс)</b>-ийг тооцох; <b>хотын дулааны арал</b>-ын эрчмийг өдөр, шөнө, " +
      "ногоон байгууламжийн нөлөөгөөр хэмжих; зуны өдрийн цуваанаас <b>халуун давалгаа</b>-г хоёр тодорхойлолтоор тоолж, <b>эрүүл мэндийн эрсдэлийн зураг</b>-ийг (аюул × өртөлт × эмзэг байдал) унших.",
    kit: ["7 хотын климатын норм (ойролцоо)", "Хотын загвар 16 × 10 км (seed — сургалтын)", "Аспирацийн психрометр", "Зуны өдрийн цуваа + 1991–2020 суурь (сургалтын)", "Халуунхны индексийн хүснэгт"],
    theory: "<b>Халуунхны индекс (Ротфусс 1990, NWS):</b> HI = −42.379 + 2.049T + 10.143R − 0.2248TR − 6.838·10⁻³T² − 5.482·10⁻²R² + 1.229·10⁻³T²R + 8.528·10⁻⁴TR² − 1.99·10⁻⁶T²R² (°F, R — %); " +
      "HI < 80 °F бол Стедманы энгийн хэлбэр. Ангилал (°C): 27–32 болгоомжтой · 32–41 маш болгоомжтой · 41–54 аюултай · ≥ 54 онц аюултай.<br>" +
      "<b>Психрометр:</b> e = e<sub>s</sub>(T<sub>н</sub>) − 6.62·10⁻⁴·p·(T − T<sub>н</sub>), RH = e/e<sub>s</sub>(T)." +
      " <b>Халуун давалгаа:</b> ≥ 3 дараалсан өдөр T<sub>макс</sub> > 90-р хувь (15 өдрийн цонх, 1991–2020) " +
      "эсвэл үнэмлэхүй босго; HWN — тоо, HWF — нийт өдөр, HWD — хамгийн урт, HWA — хамгийн халуун давалгааны оргил (Перкинс, Александер 2013).<br>" +
      "<b>Дулааны арал:</b> барилга, асфальт дулаан хуримтлуулж шөнө аажим хөрнө; ногоон, ус сэрүүцүүлнэ. <b>Эрсдэл</b> = аюул (HI) × (0.6·хүн амын нягт + 0.4·ахмад настны хувь). Хот, цуваа — сургалтын.",
    safety: "Хээрийн хэмжилтийг халуун өдөр 11–16 цагт удаан бүү хий: малгай, ус, сүүдэр; толгой эргэх, дотор муухайрах бол даруй сэрүүн газар амраана. " +
      "Халуунхны индекс шууд нарны туяанд 8 °C хүртэл өндөр болно. Ахмад настан, хүүхэд, архаг өвчтэй хүмүүст эрсдэл өндөр.",
    steps: ["Барилгажсан ба хөдөөгийн цэгт (дарж эсвэл X, Y гулсуураар) хэмжилт бүртгэнэ.", "Нэг өдөр 15 цаг ба 2 цагт хэмжиж дулааны арлын өдөр/шөнийн ялгааг харна.",
      "Халуун өдөр халуунхны индексийн ангиллыг хүснэгтээс уншина.", "Халуун давалгааг TX90p ба үнэмлэхүй босгоор тоолж бүртгэнэ.",
      "Ногоон байгууламж нэмэх, дулаарлын хувилбар, эрсдэлийн зургийг шалгана.", "«Дүгнэлт» — оноо ба лавлахтай харьцуулалт."],
    params: [
      { k: "city", n: "Хот", opts: CS.map((c, i) => [CK[i], c.name]), v: "c0" },
      { k: "lay", n: "Зураглал", opts: [["t", "Агаарын температур"], ["hi", "Халуунхны индекс"], ["risk", "Эрүүл мэндийн эрсдэл (15 цаг)"], ["lc", "Газрын бүрхэвч"]], v: "t" },
      { k: "day", n: "Зуны өдөр (6.1 → 8.31)", u: "", min: 1, max: ND, step: 1, v: 40 },
      { k: "hr", n: "Цаг", u: "ц", min: 0, max: 23, step: 1, v: 15 },
      { k: "px", n: "Цэг: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "py", n: "Цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 48 },
      { k: "grn", n: "Ногоон байгууламж нэмэх (барилгажсан бүсэд)", u: "%", min: 0, max: 40, step: 5, v: 0 },
      { k: "def", n: "Халуун давалгааны босго", opts: [["p90", "90-р хувь (TX90p)"], ["p95", "95-р хувь (TX95p)"], ["abs", "Үнэмлэхүй босго"]], v: "p90" },
      { k: "tabs", n: "Үнэмлэхүй босго", u: "°C", min: 26, max: 46, step: 1, v: 30 },
      { k: "nd", n: "Дараалсан өдөр (хамгийн бага)", u: "өдөр", min: 2, max: 6, step: 1, v: 3 },
      { k: "dT", n: "Дулаарлын хувилбар ΔT", u: "°C", min: 0, max: 3, step: 0.5, v: 0 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "hw", n: "Халуун давалгааг бүртгэх", icon: "plus" }, { k: "new", n: "Шинэ хот, цуваа (seed)", icon: "shuffle" }, { k: "res", n: "Дүгнэлт",
      icon: "check" }],
    chart: { x: "Зуны өдөр", y: "°C", type: "line", series: [{ n: "Tмакс", c: "#ea580c" }, { n: "Босго", c: "#dc2626" }, { n: "HI (өдрийн их)", c: "#7c3aed" }] },
    cols: ["Төрөл", "Нөхцөл", "T, °C", "RH / HWN", "HI / HWF", "Ангилал / HWD", "Тайлбар"],
    view: K.view({ w: 9.4, h: 7.8, target: [0.2, 2.0, 0.2], dir: [0, 0.62, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.risk = 0; X.clearRows(); X.result(null); fields(); full(); },
    onParam(k) {
      if (k === "city") { X.setParam("tabs", city().ta); full(); } else if (k === "dT") { full(); X.step(4); }
      else if (k === "def" || k === "tabs" || k === "nd") { heatwaves(); chart(); draw(); X.step(3); }
      else if (k === "lay") { if (P.lay === "risk") st.risk = 1; TR.recolor(); X.step(P.lay === "risk" ? 4 : 0); }
      else if (k === "px" || k === "py") measure(); else { temps(); X.step(k === "hr" ? 1 : k === "grn" ? 4 : 2); }
    },
    onAction(k) {
      if (k === "rec") recM(); else if (k === "hw") recH(); else if (k === "new") { st.seed = seed0(); fields(); full(); X.note("Шинэ хот, цуваа (seed)"); } else if (k === "res") score();
    },
    read: () => [["Цэг", meas ? LCN[meas.cls] : "—"], ["Агаарын T", nf(meas?.t, 1), "°C"], ["Нойтон термометр", nf(meas?.tw, 1), "°C"], ["Харьцангуй чийгшил", nf(meas?.rh, 0), "%"],
      ["Халуунхны индекс", nf(meas?.hi, 1), "°C"], ["Дулааны арал (хот − хөдөө)", sgn(meas ? meas.urb - meas.rur : NaN, 1), "°C"], ["Халуун давалгаа (HWN / HWF)", hw ? `${hw.n} / ${hw.f}` : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, risk: st.risk }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.risk = s.risk ? 1 : 0;
      st.log = (Array.isArray(s.log) ? s.log.slice(-60) : []).filter((r) => Array.isArray(r) && (r[0] === "m" ? r.length >= 10 : r[0] === "h" && r.length >= 9)).map((r) => (r[0] === "m"
        ? ["m", num(r[1], 0, 100, 50), num(r[2], 0, 100, 50), Math.round(num(r[3], 0, 3, 0)), Math.round(num(r[4], 0, ND - 1, 0)), Math.round(num(r[5], 0, 23, 15)), num(r[6], -30, 70, 20), num(r[7], 0, 100, 50),
          num(r[8], -30, 99, 20), num(r[9], 0, 40, 0)]
        : ["h", oneOf(r[1], ["p90", "p95", "abs"], "p90"), num(r[2], 26, 46, 30), Math.round(num(r[3], 2, 6, 3)), num(r[4], 0, 3, 0), Math.round(num(r[5], 0, 99, 0)), Math.round(num(r[6], 0, 92, 0)),
          Math.round(num(r[7], 0, 92, 0)), num(r[8], -30, 70, 0)]));
      if (sd !== st.seed) { st.seed = sd; fields(); } full();
    },
    dispose() {},
  };
  function full() { series(); heatwaves(); chart(); temps(); }
  function chart() { X.plotSet(0, ser.tx.map((v, d) => [d + 1, v])); X.plotSet(1, hw.th.map((v, d) => [d + 1, +v.toFixed(2)])); X.plotSet(2, ser.tx.map((v, d) => [d + 1, +hiC(v, rhOf(v, ser.td[d], 0)).toFixed(2)])); }
};

/* ======================= dmap — гангийн орон зайн тархалт: SPI ба NDVI-ийн аномали ======================= */
const DMZ = { desert: 0.025, dsteppe: 0.05, steppe: 0.07, fsteppe: 0.06, taiga: 0.035, alpine: 0.04 };   // NDVI-ийн SPI-д мэдрэмж (сургалтын)
const DMG = [0, 0, 0, 0.3, 0.6, 0.9, 1, 1, 0.7, 0.35, 0, 0], DMA = [0, 0, 0.1, 0.6, 1.1, 1.6, 1.9, 1.7, 1.2, 0.8, 0.4, 0.2], DMR = 0.4;
const DMM = [4, 5, 6, 7, 8, 9, 10], DTH = ["-1", "-1.5", "-2"], DIRS = ["хойд", "зүүн хойд", "зүүн", "зүүн өмнөд", "өмнөд", "баруун өмнөд", "баруун", "баруун хойд"];
const BRBG = [[0, "#8c510a"], [0.25, "#d8b365"], [0.5, "#f5f5f5"], [0.75, "#5ab4ac"], [1, "#01665e"]].map(([t, c]) => [t, h2r(c)]);
const gam = (p) => clamp(0.8 + p / 18, 0.8, 5);   // сарын хурын гамма хэлбэр α (CV = 1/√α) — сургалтын
let DMB = null;
function dmBase(D) {   // Монголын 96 × 46 нүд: станцын нормын IDW (6 ойр, −6 °C/км, хур +5 %/100 м), бүс, аймаг, нүдний талбай
  if (DMB) return DMB; const g = D.MN.dem(96), w = g.w, h = g.h, S = D.MN.stations, [x0, y0, x1, y1] = g.bbox, dlo = (x1 - x0) / w, dla = (y1 - y0) / h, C = [], KI = new Int32Array(w * h).fill(-1);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, z = g.a[k]; if (z !== z) continue; const [lo, la] = D.gridLL(g, i, j);
    const nb = S.map((s) => [s, GK.hav([lo, la], s.at)]).sort((a, b) => a[1] - b[1]).slice(0, 6), p = new Float32Array(12); let sw = 0;
    for (const [s, d] of nb) { const wt = 1 / (d + 8) ** 2, dz = z - s.elev; sw += wt; for (let m = 0; m < 12; m++) p[m] += wt * s.p[m] * clamp(1 + 0.0005 * dz, 0.5, 2); }
    for (let m = 0; m < 12; m++) p[m] = Math.max(0.3, p[m] / sw); const zn = D.MN.zoneAt(lo, la), am = D.MN.aimagAt(lo, la); KI[k] = C.length;
    C.push({ i, j, lo, la, p, zk: zn ? zn.k : "steppe", zn: zn ? zn.name : "—", am: am ? D.MN.aimag.indexOf(am) : -1, A: dlo * 111.32 * Math.cos(la * D2R) * dla * 110.57 }); }
  const AA = new Float64Array(D.MN.aimag.length); for (const c of C) if (c.am >= 0) AA[c.am] += c.A;
  return (DMB = { g, w, h, C, KI, AA, x0, y0, x1, y1, dlo, dla, Atot: sum(C.map((c) => c.A)) });
}
function dmGen(B, seed) {   // 14 сар (өмнөх 11-р сараас): орон зайн хамааралтай далд хэмжигдэхүүн z + хөдөлгөөнт гангийн голомт → гамма (Вилсон–Хилферти)
  const R = R2(seed, 71), nz = GK.noise(hash(seed, 72)), C = B.C, n = C.length, sc = 0.85 + 0.3 * R(), sg = 320 + 140 * R(), br = (25 + 75 * R()) * D2R, sp = 110 + 110 * R();
  let c = [93 + 11 * R(), 43.2 + 2.8 * R()]; const cen = [], Y = new Float32Array(n), X = new Float32Array(n * 14), nf = new Float32Array(n);
  for (let q = 0; q < 14; q++) { const m = (q + 10) % 12; cen.push(c.slice()); if (q >= 5) c = [clamp(c[0] + sp * Math.sin(br) / (111.32 * Math.cos(c[1] * D2R)), 89, 118), clamp(c[1] + sp * Math.cos(br) / 110.57,
    42.5, 51)];
    let s = 0, s2 = 0; for (let e = 0; e < n; e++) { const v = nz.fbm(C[e].lo * 0.68 / 3.2 + q * 3.1, C[e].la / 3.2 - q * 1.7, { oct: 3 }); nf[e] = v; s += v; s2 += v * v; }
    const mu = s / n, sd = Math.sqrt(Math.max(1e-9, s2 / n - mu * mu)), [cx, cy] = cen[q], kx = 111.32 * Math.cos(cy * D2R);
    for (let e = 0; e < n; e++) { const Ce = C[e], dx = (Ce.lo - cx) * kx, dy = (Ce.la - cy) * 110.57, y = (q ? DMR * Y[e] : 0) + Math.sqrt(1 - DMR * DMR) * (nf[e] - mu) / sd; Y[e] = y;
      const z = y - DMA[m] * sc * Math.exp(-(dx * dx + dy * dy) / (2 * sg * sg)), mu0 = Ce.p[m], r = 1 / (9 * gam(mu0)), b = 1 - r + z * Math.sqrt(r); X[q * n + e] = Math.max(0.02 * mu0, b > 0 ? mu0 * b * b * b : 0); } }
  const S1 = new Float32Array(n * 12).fill(NaN), S3 = new Float32Array(n * 12).fill(NaN), ND = new Float32Array(n * 12).fill(NaN);
  for (const M1 of DMM) { const m = M1 - 1, q = m + 2; for (let e = 0; e < n; e++) { const Ce = C[e], mu0 = Ce.p[m], a = gam(mu0), sg3 = [];
      const s1 = clamp(ST.PhiInv(clamp(gP(a, X[q * n + e] * a / mu0), 1e-6, 1 - 1e-6)), -3.5, 3.5); let m3 = 0, v3 = 0, x3 = 0;
      for (let b = 0; b < 3; b++) { const u = Ce.p[(m - b + 12) % 12]; m3 += u; sg3.push(u / Math.sqrt(gam(u))); v3 += sg3[b] ** 2; x3 += X[(q - b) * n + e]; }
      v3 += 2 * (DMR * sg3[0] * sg3[1] + DMR * sg3[1] * sg3[2] + DMR * DMR * sg3[0] * sg3[2]); const a3 = m3 * m3 / v3, s3 = clamp(ST.PhiInv(clamp(gP(a3, x3 * a3 / m3), 1e-6, 1 - 1e-6)), -3.5, 3.5);
      S1[e * 12 + m] = s1; S3[e * 12 + m] = s3; ND[e * 12 + m] = DMG[m] * (DMZ[Ce.zk] ?? 0.05) * (0.65 * s3 + 0.35 * s1) + 0.012 * nz.n2(Ce.lo * 1.3 + m, Ce.la * 1.3); } }
  return { X, S1, S3, ND, cen: cen.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2)]) };
}
M.dmap = (X, K, B0, G, D) => {
  const P = X.p, SM = K.small, B = dmBase(D), C = B.C, n = C.length, st = { seed: seed0(), log: [], seen: ["spi"], play: 0 };
  let Q = null, SS = {}, cur = null, acc = 0, rr = NaN;
  const mi = () => clamp(Math.round(+P.mon), 4, 10) - 1, SPI = (si) => (si === "1" ? Q.S1 : Q.S3), thr = () => +P.thr;
  // 3D: Монголын рельеф (өнгө = сонгосон давхарга), 15 станц, гангийн төв ба замнал, хэмжих хэрэгсэл, самбар
  const TR = G.terrain(B.g, { size: 8.4, hx: 45, at: [-0.35, 0, 1.15], color: (z, i, j) => colAt(i, j),
    pick: (i, j) => { const e = near(D.gridLL(B.g, i, j)); X.setParam("lon", +(Math.round(C[e].lo * 4) / 4).toFixed(2)); X.setParam("lat", +(Math.round(C[e].la * 4) / 4).toFixed(2)); probe(); X.step(4); },
    tag: "Монголын газрын гадарга — дарж нүдийг сонгоно" });
  const SMK = D.MN.stations.map((s) => { const e = near(s.at), m = TR.mark(C[e].i, C[e].j, "#94a3b8", 0.9); return { e, m }; });
  const mk = TR.mark(0, 0, "#7c3aed", 1.25), mc = TR.mark(0, 0, "#111827", 1.7), trk = TR.line([[0, 0], [0, 0]], "#111827", { max: 7, r: 0.03, lift: 0.08 });
  const lC = K.label("", [0, 0, 0], { cls: "hot" }), lK = K.label("", [0, 0, 0], { wide: true });
  X.add(mkScreen(K), 4.5, 0, 1.6, -0.5); X.add(mkGauge(K), 4.35, 0, 2.9);
  const bd = G.board(1024, 640, { w: 7.8, at: [-0.3, 0, -2.4], tilt: -0.12, title: "Гангийн зураг: SPI, NDVI-ийн аномали, хамрах талбай" });
  function near(ll) { const [lo, la] = ll, i = Math.floor((lo - B.x0) / B.dlo), j = Math.floor((B.y1 - la) / B.dla); if (i >= 0 && j >= 0 && i < B.w && j < B.h && B.KI[j * B.w + i] >= 0) return B.KI[j * B.w + i];
    let b = 0, bd2 = 1e18; for (let e = 0; e < n; e++) { const d = (C[e].lo - lo) ** 2 * 0.5 + (C[e].la - la) ** 2; if (d < bd2) { bd2 = d; b = e; } } return b; }
  function gen() { Q = dmGen(B, st.seed); SS = {}; for (const si of ["1", "3"]) for (const th of DTH) SS[si + th] = DMM.map((M1) => { const S = SPI(si), m = M1 - 1, t = +th, cl = [0, 0, 0], am = {};
      let A = 0, sx = 0, sy = 0; for (let e = 0; e < n; e++) { const v = S[e * 12 + m], c = C[e]; if (v <= t) { A += c.A; sx += c.A * c.lo; sy += c.A * c.la; if (c.am >= 0) am[c.am] = (am[c.am] || 0) + c.A; }
        if (v <= -2) cl[2] += c.A; else if (v <= -1.5) cl[1] += c.A; else if (v <= -1) cl[0] += c.A; }
      return { M1, A, pct: A / B.Atot * 100, cen: A > 0 ? [sx / A, sy / A] : null, cl, am }; }); upd(); }
  const statM = () => SS[P.si + P.thr][mi() - 3], statOf = (si, th, M1) => SS[si + th][M1 - 4];
  function shift(si, th, M1) { const a = M1 > 4 ? statOf(si, th, M1 - 1).cen : null, b = statOf(si, th, M1).cen; if (!a || !b) return null; return { km: GK.hav(a, b), dir: DIRS[Math.round(GK.bearing(a, b) / 45) % 8] }; }
  function corrM(m) { const a = [], b = []; for (let e = 0; e < n; e++) { a.push(Q.ND[e * 12 + m]); b.push(Q.S3[e * 12 + m]); } return ST.corr(a, b); }
  function valOf(e, m, L0) { const S = SPI(P.si); if (L0 === "spi") return S[e * 12 + m]; if (L0 === "ndvi") return Q.ND[e * 12 + m]; const x = Q.X[(m + 2) * n + e]; return L0 === "p" ? x : x / C[e].p[m] * 100; }
  function colOfV(v, L0) { if (L0 === "spi") return h2r(SPIC[Math.max(0, spiCls(v))][2]); if (L0 === "ndvi") return grad(BRBG, clamp(0.5 + v / 0.24, 0, 1));
    if (L0 === "pct") return cmap("div", clamp((v - 100) / 100, -1, 1)); return cmap("prec", clamp(v / 120, 0, 1)); }
  function colAt(i, j) { if (!Q) return [190, 190, 190]; const e = B.KI[j * B.w + i]; return e < 0 ? [90, 90, 90] : colOfV(valOf(e, mi(), P.lay), P.lay); }
  function upd() {   // сар, давхарга, босго өөрчлөгдөхөд: гадарга, станц, төв, замнал, самбар, график
    const m = mi(), s0 = statM(), S = SPI(P.si); rr = corrM(m); TR.recolor();
    for (const q of SMK) { const v = S[q.e * 12 + m], hx = SPIC[Math.max(0, spiCls(v))][2]; q.m.head.material = X.mat(hx, { e: hx, ei: 0.25 }); }
    const pts = DMM.map((M1) => statOf(P.si, P.thr, M1)).filter((s) => s.M1 <= m + 1 && s.cen).map((s) => { const e = near(s.cen); return [C[e].i, C[e].j]; });
    trk.set(pts.length >= 2 ? pts : [pts[0] || [0, 0], pts[0] || [0, 0]]); mc.visible = !!s0.cen;
    if (s0.cen) { const e = near(s0.cen), p = TR.c2w(C[e].i, C[e].j, 0.5); TR.place(mc, C[e].i, C[e].j); lC.at([p.x, p.y, p.z]).set(`Гангийн төв · ${nf(s0.pct, 0)} %`).show(true); } else lC.show(false);
    chart(); probe(true); draw();
  }
  function probe(quiet) {
    const e = near([+P.lon, +P.lat]), c = C[e], m = mi(), x = Q.X[(m + 2) * n + e], a = gam(c.p[m]);
    cur = { e, c, m, x, a, b: c.p[m] / a, g: gP(a, x * a / c.p[m]), s1: Q.S1[e * 12 + m], s3: Q.S3[e * 12 + m], nd: Q.ND[e * 12 + m], pct: x / c.p[m] * 100 };
    TR.place(mk, c.i, c.j); const p = TR.c2w(c.i, c.j, 0.42); lK.at([p.x, p.y, p.z]).set(`SPI-${P.si} ${sgn(P.si === "1" ? cur.s1 : cur.s3, 2)} · ${nf(cur.pct, 0)} %`);
    if (!quiet) draw();
  }
  const pj = (x, y, w, h) => (lo, la) => [x + (lo - B.x0) / (B.x1 - B.x0) * w, y + (B.y1 - la) / (B.y1 - B.y0) * h];
  function mapA(c, x, y, w, h, m, L0, o = {}) {   // нүдний зураг + гангийн хүрээ + хил
    const cw = w / B.w, ch = h / B.h, S = SPI(P.si), t = thr(); for (let e = 0; e < n; e++) { const q = C[e], col = colOfV(L0 === "spi" ? S[e * 12 + m] : valOf(e, m, L0), L0);
      c.fillStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`; c.fillRect(x + q.i * cw, y + q.j * ch, cw + 0.6, ch + 0.6); }
    const dr = (e) => e >= 0 && S[e * 12 + m] <= t; c.beginPath();
    for (let e = 0; e < n; e++) { if (!dr(e)) continue; const q = C[e], X0 = x + q.i * cw, Y0 = y + q.j * ch, nb = (di, dj) => { const i = q.i + di, j = q.j + dj;
      return i < 0 || j < 0 || i >= B.w || j >= B.h ? -1 : B.KI[j * B.w + i]; };
      if (!dr(nb(1, 0))) { c.moveTo(X0 + cw, Y0); c.lineTo(X0 + cw, Y0 + ch); } if (!dr(nb(-1, 0))) { c.moveTo(X0, Y0); c.lineTo(X0, Y0 + ch); }
      if (!dr(nb(0, 1))) { c.moveTo(X0, Y0 + ch); c.lineTo(X0 + cw, Y0 + ch); } if (!dr(nb(0, -1))) { c.moveTo(X0, Y0); c.lineTo(X0 + cw, Y0); } }
    c.strokeStyle = "#111827"; c.lineWidth = o.lw || 2; c.stroke(); const P0 = pj(x, y, w, h); c.beginPath(); D.MN.outline.forEach((ll, k) => { const [a, b] = P0(ll[0], ll[1]); if (k) c.lineTo(a, b);
      else c.moveTo(a, b); });
    c.closePath(); c.strokeStyle = "#475569"; c.lineWidth = o.lw ? 1 : 1.6; c.stroke(); return P0;
  }
  function draw() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, fs = SM ? 21 : 18, m = mi(), M1 = m + 1, L0 = P.lay, s0 = statM(), sh = shift(P.si, P.thr, M1), LN = { spi: `SPI-${P.si}`, pct: "Хур, нормын %", ndvi: "NDVI-ийн аномали",
      p: "Хур, мм" };
    bg(c, W, H, "#fbfaf7"); T1(c, `${M1}-р сар · ${LN[L0]} · ган: SPI-${P.si} ≤ ${P.thr} (хар хүрээ) · сургалтын загвар`, 12, 18, fs * 0.92, "#0f172a", "left", 800, W - 24);
    const mw = 596, mh = mw * B.h / B.w, P0 = mapA(c, 12, 34, mw, mh, m, L0);
    const tr = DMM.map((q) => statOf(P.si, P.thr, q)).filter((s) => s.cen && s.M1 <= M1); c.strokeStyle = "#111827"; c.lineWidth = 3; c.beginPath();
    tr.forEach((s, k) => { const [a, b] = P0(s.cen[0], s.cen[1]); if (k) c.lineTo(a, b); else c.moveTo(a, b); }); c.stroke();
    tr.forEach((s) => { const [a, b] = P0(s.cen[0], s.cen[1]), me = s.M1 === M1; c.fillStyle = me ? "#facc15" : "#111827"; c.beginPath(); c.arc(a, b, me ? 9 : 5, 0, TAU); c.fill(); c.stroke();
      T1(c, String(s.M1), a + 10, b - 10, fs * 0.72, "#0f172a", "left", 800); });
    { const [a, b] = P0(cur.c.lo, cur.c.la); c.strokeStyle = "#7c3aed"; c.lineWidth = 3; c.strokeRect(a - 7, b - 7, 14, 14); }
    const lx = 620; if (L0 === "spi") SPIC.forEach((q, k) => { box(c, lx, 40 + k * 26, 20, 20, q[2]);
      T1(c, ["≥ 2", "1.5…2", "1…1.5", "±1", "−1…−1.5", "−1.5…−2", "≤ −2"][k], lx + 26, 50 + k * 26, fs * 0.62, "#334155", "left", 700); });
    else if (L0 === "ndvi") legendBar(c, (v) => colOfV(v, "ndvi"), -0.12, 0.12, lx, 40, 22, 200, "", { s: fs * 0.62 });
    else if (L0 === "pct") legendBar(c, (v) => colOfV(v, "pct"), 0, 200, lx, 40, 22, 200, "%", { s: fs * 0.62 }); else legendBar(c, (v) => colOfV(v, "p"), 0, 120, lx, 40, 22, 200, "мм", { s: fs * 0.62 });
    // баруун багана: талбай, төв, шилжилт, хамаарал, аймаг
    const rx0 = 706, rw = W - rx0 - 12; let y = 44; const ln = (t, v, cl = "#0f172a") => { T1(c, t, rx0, y, fs * 0.72, "#475569", "left", 600, rw * 0.55); T1(c, v, rx0 + rw, y, fs * 0.8, cl, "right", 800, rw * 0.45);
      y += fs * 1.2; };
    ln("Гантай талбай", `${nf(s0.A / 1000, 0)} мян. км²`, "#b91c1c"); ln("Нутгийн хувь", `${nf(s0.pct, 1)} %`, "#b91c1c");
    ln("Дунд · хүчтэй · хэт", s0.cl.map((v) => nf(v / B.Atot * 100, 0)).join(" · ") + " %"); ln("Гангийн төв", s0.cen ? `${nf(s0.cen[0], 1)}° з.у., ${nf(s0.cen[1], 1)}° х.ө.` : "—");
    ln("Өмнөх сараас", sh ? `${nf(sh.km, 0)} км ${sh.dir} тийш` : "—"); ln("r (NDVI-ийн аном., SPI-3)", nf(rr, 2), "#15803d");
    const tops = Object.entries(s0.am).filter(([k]) => D.MN.aimag[+k] && B.AA[+k] > 1500).map(([k, v]) => [D.MN.aimag[+k].name, v / B.AA[+k] * 100]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    y += 4; T1(c, "Хамгийн их хамрагдсан аймаг", rx0, y, fs * 0.72, "#0f172a", "left", 800, rw); y += fs * 1.1; for (const [nm, v] of tops) ln(nm, `${nf(v, 0)} %`);
    if (!tops.length) ln("—", "—");
    y += 2; T1(c, `Нүд: ${cur.c.zn} бүс · P ${nf(cur.x, 0)} / норм ${nf(cur.c.p[m], 0)} мм`, rx0, y, fs * 0.66, "#334155", "left", 700, rw); y += fs * 1.05;
    T1(c, `G(x) = ${nf(cur.g, 3)} → SPI-1 ${sgn(cur.s1, 2)} · SPI-3 ${sgn(cur.s3, 2)}`, rx0, y, fs * 0.66, "#334155", "left", 700, rw);
    // доод мөр: сар бүрийн жижиг зураг + хувь
    const gy = 34 + mh + 16, gw = (W - 24 - 6 * 8) / 7, gh = gw * B.h / B.w;
    DMM.forEach((q, k) => { const x = 12 + k * (gw + 8), s = statOf(P.si, P.thr, q); T1(c, `${q}-р сар`, x + gw / 2, gy + 8, fs * 0.7, q === M1 ? "#b91c1c" : "#334155", "center", 800);
      mapA(c, x, gy + 18, gw, gh, q - 1, "spi", { lw: 1 }); if (q === M1) { c.strokeStyle = "#b91c1c"; c.lineWidth = 3; c.strokeRect(x - 3, gy + 15, gw + 6, gh + 6); }
      T1(c, `${nf(s.pct, 0)} %`, x + gw / 2, gy + gh + 30, fs * 0.72, "#b91c1c", "center", 800); });
    // хамрах талбайн багана (ангиллаар)
    const by = gy + gh + 46, bh = H - by - 10; T1(c, `SPI-${P.si} ≤ −1 талбай ангиллаар: шар — дунд, улбар — хүчтэй, улаан — хэт`, 14, by + 4, fs * 0.66, "#334155", "left", 700, W - 28);
    DMM.forEach((q, k) => { const s = statOf(P.si, P.thr, q), x = 12 + k * (gw + 8); let y1 = by + bh;
      s.cl.forEach((v, r) => { const hh = Math.min(v / B.Atot * bh * 1.2, y1 - by - 12); box(c, x + gw * 0.3, y1 - hh, gw * 0.4, hh, SPIC[4 + r][2]); y1 -= hh; }); });
    c.strokeStyle = "#64748b"; c.setLineDash([6, 5]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(12, by + bh - 15.9 / 100 * bh * 1.2); c.lineTo(W - 12, by + bh - 15.9 / 100 * bh * 1.2); c.stroke(); c.setLineDash([]);
    T1(c, "онолын 15.9 % (SPI ≤ −1)", W - 14, by + bh - 15.9 / 100 * bh * 1.2 - 9, fs * 0.6, "#475569", "right", 700);
    bd.dirty();
  }
  function chart() { for (const [k, th] of DTH.entries()) X.plotSet(k, DMM.map((q) => [q, +statOf(P.si, th, q).pct.toFixed(2)])); X.plotSet(3, DMM.map((q) => [q, 15.9])); }
  function rec() {
    const s0 = statM(), M1 = mi() + 1, sh = shift(P.si, P.thr, M1);
    X.row([`${M1}-р сар`, `SPI-${P.si} ≤ ${P.thr}`, nf(s0.A / 1000, 0), nf(s0.pct, 1), s0.cen ? `${nf(s0.cen[0], 1)}°, ${nf(s0.cen[1], 1)}°` : "—", sh ? `${nf(sh.km, 0)} км ${sh.dir}` : "—", nf(rr, 2)]);
    st.log.push(["m", M1, P.si, +P.thr, +(s0.A / 1000).toFixed(1), +s0.pct.toFixed(2), s0.cen ? +s0.cen[0].toFixed(2) : 0, s0.cen ? +s0.cen[1].toFixed(2) : 0, P.lay, Number.isFinite(rr) ? +rr.toFixed(3) : 0]);
    if (st.log.length > 80) st.log.shift(); X.step(P.lay === "ndvi" ? 3 : st.log.filter((r) => r[0] === "m").length > 1 ? 1 : 0);
  }
  function recC() {
    const u = cur, s = P.si === "1" ? u.s1 : u.s3; X.row([`${u.m + 1}-р сар · нүд`, `${nf(u.c.lo, 2)}°, ${nf(u.c.la, 2)}° (${u.c.zn})`, `P ${nf(u.x, 0)} мм`, `${nf(u.pct, 0)} %`, `SPI-${P.si} ${sgn(s, 2)}`,
      spiCls(s) >= 0 ? SPIC[spiCls(s)][1] : "—", `NDVI ${sgn(u.nd, 3)}`]);
    st.log.push(["c", +u.c.lo.toFixed(2), +u.c.la.toFixed(2), u.m + 1, P.si, +s.toFixed(3), +u.pct.toFixed(1), +P.thr]); if (st.log.length > 80) st.log.shift(); X.step(4);
  }
  function score() {
    const ms = st.log.filter((r) => r[0] === "m"), cs = st.log.filter((r) => r[0] === "c"), mons = new Set(ms.map((r) => r[1])), c1 = mons.size >= 4;
    const con = ms.find((r) => ms.some((q) => q[1] === r[1] - 1 && q[2] === r[2] && q[3] === r[3])), c2 = !!con;
    const c3 = ms.some((r) => ms.some((q) => q[1] === r[1] && q[2] !== r[2])), c5 = ms.some((r) => ms.some((q) => q[1] === r[1] && q[2] === r[2] && q[3] !== r[3]));
    const nd = ms.find((r) => r[8] === "ndvi"), c4 = !!nd && st.seen.includes("ndvi"), c6 = cs.some((r) => r[5] <= r[7]) && cs.some((r) => r[5] > r[7]);
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0), pk = ms.length ? ms.reduce((a, b) => (b[5] > a[5] ? b : a)) : null;
    let stxt = ""; if (con) { const a = ms.find((q) => q[1] === con[1] - 1 && q[2] === con[2] && q[3] === con[3]);
      if (a[5] > 0 && con[5] > 0) stxt = `: ${a[1]} → ${con[1]}-р сар ${nf(GK.hav([a[6], a[7]], [con[6], con[7]]), 0)} км ${DIRS[Math.round(GK.bearing([a[6], a[7]], [con[6], con[7]]) / 45) % 8]} тийш`; }
    const g0 = Q.cen[5], g1 = Q.cen[12], gk = GK.hav(g0, g1);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${mons.size} сарын гангийн талбайг бүртгэсэн (≥ 4, 20)${pk ? ` — оргил ${pk[1]}-р сар, ${nf(pk[5], 0)} %` : ""}<br>` +
      `${ok(c2)} Дараалсан сарын гангийн төвийн шилжилт (20)${stxt}<br>${ok(c3)} Нэг сарыг SPI-1 ба SPI-3-аар харьцуулсан (15) — SPI-3 удаан хуримтлагдаж, удаан арилна<br>` +
      `${ok(c4)} NDVI-ийн аномалийг SPI-тэй харьцуулсан (15)${nd ? `: r = ${nf(nd[9], 2)}` : ""} — ургамал хур тунадаснаас 1–3 сар хоцорч хариу үзүүлнэ<br>` +
      `${ok(c5)} Гангийн босгыг өөрчилж талбайг харьцуулсан (15)<br>${ok(c6)} Гантай ба гангүй нүдийг газрын зураг дээрээс шалгасан (15)<br>` +
      `Лавлах: хэвийн тархалтад SPI ≤ −1 ≈ 15.9 %, ≤ −1.5 ≈ 6.7 %, ≤ −2 ≈ 2.3 % талбай; түүнээс их бол ган өргөн тархсан жил. ` +
      `Загварын голомт 4 → 10-р сард ≈ ${nf(gk, 0)} км ${DIRS[Math.round(GK.bearing(g0, g1) / 45) % 8]} тийш шилжсэн (seed).`);
    X.step(5);
  }
  return {
    title: "Гангийн орон зайн тархалт: SPI ба ургамлын индексийн аномалийн зураг, сар бүрийн шилжилт",
    goal: "Монголын нутгийг 96 × 46 нүдээр хувааж, сар бүрийн хур тунадаснаас <b>SPI-1, SPI-3</b>-ийн зураг гаргаж, <b>гангийн бүсийн хамрах талбай</b> (км², %), ангилал, " +
      "<b>гангийн төвийн сар бүрийн шилжилт</b>, <b>NDVI-ийн аномали</b>-тай хамаарлыг тодорхойлох; аль аймаг илүү өртсөнийг унших.",
    kit: ["Монголын өндрийн загвар 96 × 46 (≈ 25 км)", "15 станцын норм → нүдний норм (IDW, өндрийн засвар)", "Нэг жилийн сарын хур (seed — сургалтын)", "NDVI-ийн аномали (бүсийн мэдрэмж — сургалтын)",
      "Аймаг, байгалийн бүсийн хил (бүдүүвч)"],
    theory: "<b>SPI (Макки 1993):</b> нүд, сар бүрийн хурын тархалтыг гамма G(x; α, β)-аар илэрхийлж, SPI = Φ⁻¹(G(x)); α — хэлбэр (CV = 1/√α), β = норм/α. " +
      "<b>SPI-3:</b> 3 сарын нийлбэр; гамма параметрийг моментоор (дундаж Σμ, дисперс Σσ² + сарын хоорондын хамаарал) олно. Ангилал: ≤ −1 дунд, ≤ −1.5 хүчтэй, ≤ −2 хэт ган.<br>" +
      "<b>Хамрах талбай:</b> A = Σ нүдний талбай (Δλ·111.3·cos φ · Δφ·110.6 км²), SPI ≤ босго. <b>Гангийн төв</b> — гантай нүднүүдийн талбайгаар жигнэсэн дундаж; " +
      "шилжилт = хоёр сарын төвийн хоорондох их тойргийн зай ба чиглэл.<br><b>NDVI-ийн аномали</b> = NDVI − олон жилийн дундаж; хээрт хурд хамгийн мэдрэмтгий, цөл, тайгад сул. " +
      "Сарын хур — норм ба seed-ээс гамма тархалтаар үүсгэсэн сургалтын өгөгдөл.",
    safety: "Компьютерийн ажил. Гангийн зураг нь бэлчээр, усны хангамжийн шийдвэрт ашиглагдах тул албан ёсны мэдээг (цаг уурын алба) үндэс болгоно; энэ загвар — сургалтын.",
    steps: ["Сар сонгож SPI-3 зураг дээр гангийн бүсийг (хар хүрээ) харж «Сарыг бүртгэх».", "4-өөс олон сарыг дараалан бүртгэж (эсвэл «Тоглуулах») талбай, төвийн шилжилтийг харна.",
      "Нэг сарыг SPI-1 ба SPI-3-аар, мөн өөр босгоор бүртгэнэ.", "NDVI-ийн аномалийн давхаргаар SPI-тэй хамаарлыг (r) бүртгэнэ.", "Газрын зураг дээр дарж гантай ба гангүй нүдийг бүртгэнэ.",
      "«Дүгнэлт» — оноо ба лавлахтай харьцуулалт."],
    params: [
      { k: "mon", n: "Сар", u: "-р сар", min: 4, max: 10, step: 1, v: 7 },
      { k: "si", n: "Индекс", opts: [["1", "SPI-1 (1 сар)"], ["3", "SPI-3 (3 сар)"]], v: "3" },
      { k: "lay", n: "Давхарга", opts: [["spi", "SPI (ангилал)"], ["pct", "Хур, нормын %"], ["ndvi", "NDVI-ийн аномали"], ["p", "Сарын хур, мм"]], v: "spi" },
      { k: "thr", n: "Гангийн босго", opts: [["-1", "SPI ≤ −1 (дунд)"], ["-1.5", "SPI ≤ −1.5 (хүчтэй)"], ["-2", "SPI ≤ −2 (хэт)"]], v: "-1" },
      { k: "lon", n: "Нүд: уртраг", u: "°", min: 88, max: 119.75, step: 0.25, v: 103 },
      { k: "lat", n: "Нүд: өргөрөг", u: "°", min: 41.75, max: 52, step: 0.25, v: 45.5 },
    ],
    actions: [{ k: "rec", n: "Сарыг бүртгэх", icon: "rec", pri: true }, { k: "cell", n: "Нүдийг бүртгэх", icon: "plus" }, { k: "play", n: "Тоглуулах / зогсоох", icon: "play" },
      { k: "new", n: "Шинэ жил (seed)", icon: "shuffle" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Сар", y: "Гантай талбай, %", type: "line", series: [{ n: "≤ −1", c: "#f59e0b" }, { n: "≤ −1.5", c: "#ea580c" }, { n: "≤ −2", c: "#b91c1c" }, { n: "Онолын 15.9 %", c: "#94a3b8" }] },
    cols: ["Сар", "Нөхцөл", "Талбай, мян. км² / нүд", "Хувь, % / хур", "Төв / SPI", "Шилжилт / ангилал", "r / NDVI"],
    view: K.view({ w: 9.6, h: 7.9, target: [0.1, 2.1, 0.3], dir: [0, 0.62, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.seen = ["spi"]; st.play = 0; X.act("play", { on: false }); X.clearRows(); X.result(null); gen(); },
    onParam(k) {
      if (k === "lon" || k === "lat") { probe(); X.step(4); return; } if (k === "lay" && !st.seen.includes(P.lay)) st.seen.push(P.lay);
      upd(); X.step(k === "lay" && P.lay === "ndvi" ? 3 : k === "si" || k === "thr" ? 2 : 1);
    },
    onAction(k) {
      if (k === "rec") rec(); else if (k === "cell") recC(); else if (k === "play") { st.play = st.play ? 0 : 1; acc = 0; if (st.play && mi() >= 9) X.setParam("mon", 4); X.act("play", { on: !!st.play });
        if (st.play) upd(); }
      else if (k === "new") { st.seed = seed0(); gen(); X.note("Шинэ жил (seed)"); } else if (k === "res") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!st.play) return; acc += dt; if (acc < 1.1) return; acc = 0; const m = mi() + 2;
      if (m > 10) { st.play = 0; X.act("play", { on: false }); return; } X.setParam("mon", m); upd(); X.step(1);
    },
    read: () => [["Сар", `${mi() + 1}-р сар`], ["Гантай талбай", nf(statM().A / 1000, 0), "мян. км²"], ["Нутгийн хувь", nf(statM().pct, 1), "%"],
      ["Төвийн шилжилт", (() => { const s = shift(P.si, P.thr, mi() + 1); return s ? `${nf(s.km, 0)} км ${s.dir}` : "—"; })()], ["Нүдний SPI", sgn(P.si === "1" ? cur?.s1 : cur?.s3, 2)],
      ["Нүдний хур (нормын %)", nf(cur?.pct, 0), "%"], ["r (NDVI-ийн аном., SPI-3)", nf(rr, 2)]],
    busy: () => !!st.play,
    snap: () => pack({ seed: st.seed, log: st.log, seen: st.seen, play: st.play }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.seen = (Array.isArray(s.seen) ? s.seen.slice(0, 4) : ["spi"]).filter((q) => ["spi", "pct", "ndvi", "p"].includes(q));
      st.log = (Array.isArray(s.log) ? s.log.slice(-80) : []).filter((r) => Array.isArray(r) && (r[0] === "m" ? r.length >= 10 : r[0] === "c" && r.length >= 8)).map((r) => (r[0] === "m"
        ? ["m", Math.round(num(r[1], 4, 10, 7)), oneOf(r[2], ["1", "3"], "3"), +oneOf(String(r[3]), DTH, "-1"), num(r[4], 0, 2000, 0), num(r[5], 0, 100, 0), num(r[6], 0, 130, 0), num(r[7], 0, 60, 0), oneOf(r[8],
          ["spi", "pct", "ndvi", "p"], "spi"), num(r[9], -1, 1, 0)]
        : ["c", num(r[1], 87, 120, 103), num(r[2], 41, 53, 46), Math.round(num(r[3], 4, 10, 7)), oneOf(r[4], ["1", "3"], "3"), num(r[5], -3.5, 3.5, 0), num(r[6], 0, 999, 100), +oneOf(String(r[7]), DTH, "-1")]));
      st.play = s.play ? 1 : 0; X.act("play", { on: !!st.play }); if (sd !== st.seed || !Q) { st.seed = sd; gen(); } else upd();
    },
    dispose() {},
  };
};

GK.engine("gclm", M);
})();
