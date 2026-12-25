/* surgalt.mn — лабораторийн хөдөлгүүр «gppa»: хүн амын газарзүй — тархалт, нягтшил, нас-хүйсийн бүтэц, өсөлт, төрөлт/нас баралт, пирамид (SGGeoKit + SGGeoData).
   Нийтлэг загвар (СУРГАЛТЫН): 13 улсын 1950–2025 оны нийт төрөлтийн коэффициент (TFR), дундаж наслалт (e0)-ын ОЙРОЛЦОО зангилаагаар когорт-бүрэлдэхүүний
   аргаар (5 насны 18 бүлэг × хүйс, Брассын логит амьдралын хүснэгт, төрөлтийн насны бүтэц, цэвэр шилжилт) пирамид үүсгэж, 2025 оны нийт хүн амаар масштаблана.
   Дэлхийн хүн амын тор (1°) — эх газрын нийт хүн амыг (ойролцоо) уур амьсгал, өндөр, эргээс зай, голын хөндий, 40 том хотын жингээр хуваарилсан бүдүүвч.
   world  — бөмбөрцөг дээрх хүн амын тархалт: эх газрын багана, шөнийн талын хотын гэрэл; өргөрөг, өндөр, эргээс зай, температур, хур тунадасны ангиар хүн ам ба
            газрын хувь, төвлөрлийн индекс, хойд хагас; цэгийн хэмжилт, 40 том хотын хувь, нууц цэгийн нягтшлыг хүчин зүйлсээр таах (seed).
   dens   — сургалтын муж (65 × 65 нүд, 2 км): нягтшил = хүн ам / талбай, физиологийн нягт (тариалангийн талбайд); хороплет, цэгэн зураг, 3D багана; тэнцүү завсар,
            квантиль, Женкс, стандарт хазайлтаар ангилах; нэгжийн хэмжээ ба бүсчлэлийн хувилбараар MAUP; 13 улсын арифметик/физиологийн нягт.
   agesex — хоёр улсын 3D пирамид: 0–14, 15–64, 65+ хувь, хамааралтай хүн амын (нийт, хүүхдийн, ахмадын) коэффициент, хөгшрөлтийн индекс, хүйсийн харьцаа
            (нийт, 0–4, 65+), медиан нас; он (1950–2025)-оор харьцуулах; нууц улсыг үзүүлэлтээр таних (seed).
   growth — экспоненциал ба логистик загвар, OLS-оор r, K тохируулах, давхарлах хугацаа ба 70/r дүрэм, шилжилтийн нөлөө; хүн ам зүйн шилжилтийн 5 үе шат (CBR, CDR),
            3D хүн амын цамхаг ба хүний дүрс.
   vital  — CBR, CDR, IMR, TFR, e0, байгалийн өсөлт; тосгоны 1 жилийн бүртгэл (Пуассон, seed) — түүврийн хэлбэлзэл; нас баралтын бүдүүн ба стандартчилсан коэффициент;
            CBR–CDR тархалтын диаграмм, дэлхийн зураг дээр пропорциональ тэмдэг.
   pyr    — тооллогын хүснэгтээс пирамид байгуулах (нууц улс, seed), хэлбэр (тэлэх, тогтвортой, агших) ангилах; когорт-бүрэлдэхүүний аргаар 20–50 жил төсөөлөх
            (TFR, e0, шилжилтийн хувилбар), хүн амын инерц (TFR → 2.1); 3D пирамид (одоо — хатуу, төсөөлөл — тунгалаг). */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE; if (!KIT || !BIZ || !T) return;
const { clamp, lerp, nf, nfi, pack, seed0, esc, tx } = KIT, { rx, hash } = BIZ;
const { cmapHex, map2d, rasterize, classify, h2r, terrain, gstats, slope, textFit, legendBar, cmap } = GK;

/* ---------- нийтлэг ---------- */
const D2R = Math.PI / 180, TAU = Math.PI * 2, RE = 6371;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const sum = (a) => { let s = 0; for (const v of a) s += v; return s; };
const NOTE = "Улсын тоо баримт, загвар — ойролцоо, сургалтын утга (албан ёсны статистик биш)";
const pct = (v, d = 1) => (Number.isFinite(v) ? nf(v, d) + " %" : "—");
const big = (v) => (!Number.isFinite(v) ? "—" : v >= 1000 ? nf(v / 1000, 2) + " тэрбум" : v >= 1 ? nf(v, v >= 100 ? 0 : 1) + " сая" : nfi(v * 1000) + " мянга");
const wPi = (a) => a - TAU * Math.floor((a + Math.PI) / TAU);
const intIn = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d);
const arrN = (a, n, lo, hi) => (Array.isArray(a) ? a.slice(0, n).map((v) => num(v, lo, hi, lo)) : []);

/* ---------- хүн ам зүйн загвар: амьдралын хүснэгт (Брассын логит), когорт-бүрэлдэхүүн ---------- */
const AG = 18, AGN = Array.from({ length: AG }, (_, a) => (a < AG - 1 ? `${a * 5}–${a * 5 + 4}` : "85+"));
// Брассын «ерөнхий стандарт» l(x), нас 0, 1, 5, 10 … 100 (бөөрөнхийлсөн, сургалтын)
const LSA = [1, 0.8499, 0.7691, 0.7502, 0.7362, 0.713, 0.6826, 0.6525, 0.6223, 0.5898, 0.5534, 0.5106, 0.4585, 0.3965, 0.321, 0.238, 0.156, 0.0843, 0.034, 0.0094, 0.0015, 0.0001];
const YSA = LSA.map((l, k) => (k ? 0.5 * Math.log((1 - l) / l) : 0));
const FS = [0.07, 0.22, 0.27, 0.21, 0.14, 0.07, 0.02];   // 15–19 … 45–49 насны төрөлтийн хувь (Σ = 1)
const MIGP = [0.07, 0.04, 0.04, 0.1, 0.2, 0.19, 0.12, 0.08, 0.05, 0.04, 0.03, 0.02, 0.01, 0.01, 0, 0, 0, 0];
const LTC = new Map();
// ltab(e0) → {e0, q0 (нялхсын), l[22], L[18] (5Lx; 85+ — T85), S[17] (амьд үлдэх харьцаа), Sb (төрөлт → 0–4), m[18] (насны нас баралтын коэф.)}
function ltab(e0) {
  e0 = clamp(Math.round(e0 * 10) / 10, 18, 92); let r = LTC.get(e0); if (r) return r;
  const be = 1 + 0.3 * clamp((e0 - 45) / 35, 0, 1);
  const calc = (al) => {
    const l = LSA.map((_, k) => (k ? 1 / (1 + Math.exp(2 * (al + be * YSA[k]))) : 1)), q0 = 1 - l[1], a0 = Math.min(0.33, 0.05 + 3 * q0), Lg = new Array(AG);
    Lg[0] = l[1] + a0 * q0 + 2 * (l[1] + l[2]); for (let a = 1; a < AG - 1; a++) Lg[a] = 2.5 * (l[a + 1] + l[a + 2]);
    let t85 = l[21] * 2.5; for (let k = 18; k < 21; k++) t85 += 2.5 * (l[k] + l[k + 1]); Lg[AG - 1] = t85; return { l, Lg, q0, e0: sum(Lg) };
  };
  let lo = -5, hi = 3; for (let it = 0; it < 44; it++) { const m = (lo + hi) / 2; if (calc(m).e0 > e0) lo = m; else hi = m; }
  const c = calc((lo + hi) / 2), Lg = c.Lg, S = new Array(AG - 1), mx = new Array(AG);
  for (let a = 0; a < AG - 2; a++) S[a] = Lg[a + 1] / Lg[a]; S[AG - 2] = Lg[AG - 1] / (Lg[AG - 2] + Lg[AG - 1]);
  for (let a = 0; a < AG - 1; a++) mx[a] = ((a ? c.l[a + 1] : 1) - c.l[a + 2]) / Lg[a]; mx[AG - 1] = c.l[18] / Lg[AG - 1];
  r = { e0: c.e0, q0: c.q0, l: c.l, L: Lg, S, Sb: Lg[0] / 5, m: mx }; LTC.set(e0, r); if (LTC.size > 500) LTC.delete(LTC.keys().next().value); return r;
}
const tot = (P) => sum(P.m) + sum(P.f);
// 5 жилийн алхам: P = {m[18], f[18]}, r = {tfr, e0, gap (эм − эр e0), srb (төрөлтийн хүйсийн харьцаа), mig (‰/жил)}
function proj5(P, r) {
  const lm = ltab(r.e0 - r.gap / 2), lf = ltab(r.e0 + r.gap / 2), m = new Array(AG).fill(0), f = new Array(AG).fill(0);
  for (let a = 0; a < AG - 2; a++) { m[a + 1] = P.m[a] * lm.S[a]; f[a + 1] = P.f[a] * lf.S[a]; }
  m[AG - 1] = (P.m[AG - 2] + P.m[AG - 1]) * lm.S[AG - 2]; f[AG - 1] = (P.f[AG - 2] + P.f[AG - 1]) * lf.S[AG - 2];
  let B = 0; for (let a = 3; a < 10; a++) B += r.tfr * FS[a - 3] * (P.f[a] + f[a]) / 2;
  const pm = r.srb / (1 + r.srb); m[0] = B * pm * lm.Sb; f[0] = B * (1 - pm) * lf.Sb;
  const t0 = tot(P), D = t0 + B - sum(m) - sum(f), net = (r.mig || 0) / 1000 * t0 * 5;
  if (net) for (let a = 0; a < AG; a++) { m[a] = Math.max(0, m[a] + net * MIGP[a] * 0.52); f[a] = Math.max(0, f[a] + net * MIGP[a] * 0.48); }
  return { m, f, B, D, N: net };
}
// жилийн коэффициент (‰) — тухайн төлөв ба хувь
function rates(P, r) {
  const lm = ltab(r.e0 - r.gap / 2), lf = ltab(r.e0 + r.gap / 2), N = tot(P) || 1; let B = 0, Dd = 0;
  for (let a = 3; a < 10; a++) B += r.tfr * FS[a - 3] / 5 * P.f[a];
  for (let a = 0; a < AG; a++) Dd += lm.m[a] * P.m[a] + lf.m[a] * P.f[a];
  const pm = r.srb / (1 + r.srb);
  return { cbr: B / N * 1000, cdr: Dd / N * 1000, nir: (B - Dd) / N * 1000, imr: (lm.q0 * pm + lf.q0 * (1 - pm)) * 1000, B, Dd, e0m: lm.e0, e0f: lf.e0, tfr: r.tfr, e0: r.e0 };
}
// үзүүлэлтүүд: хувь, хамааралтай хүн амын коэффициент, хүйсийн харьцаа, медиан нас
function ind(P) {
  const N = tot(P) || 1, g = (a0, a1, s) => { let v = 0; for (let a = a0; a <= a1; a++) v += s === "m" ? P.m[a] : s === "f" ? P.f[a] : P.m[a] + P.f[a]; return v; };
  const ch = g(0, 2), wk = g(3, 12), old = g(13, AG - 1); let cum = 0, med = NaN;
  for (let a = 0; a < AG; a++) { const v = P.m[a] + P.f[a]; if (cum + v >= N / 2) { med = a * 5 + (a < AG - 1 ? 5 : 10) * (N / 2 - cum) / (v || 1); break; } cum += v; }
  return { N, ch: ch / N * 100, wk: wk / N * 100, old: old / N * 100, dep: (ch + old) / (wk || 1) * 100, cdep: ch / (wk || 1) * 100, odep: old / (wk || 1) * 100,
    aidx: old / (ch || 1) * 100, sr: sum(P.m) / (sum(P.f) || 1) * 100, sr0: P.m[0] / (P.f[0] || 1) * 100, sr65: g(13, AG - 1, "m") / (g(13, AG - 1, "f") || 1) * 100, med,
    base: (P.m[0] + P.f[0]) / ((P.m[4] + P.f[4]) || 1) };
}
const SHK = ["exp", "sta", "con"], SHN = { exp: "Тэлэх (өргөн суурьтай)", sta: "Тогтвортой (баганан)", con: "Агших (нарийн суурьтай)" };
const shapeOf = (P) => { const I = ind(P); return I.ch >= 33 && I.base >= 1.05 ? "exp" : I.ch < 18 || (I.base < 0.9 && I.old > 14) ? "con" : "sta"; };
const STN5 = ["1 — өндөр тогтвортой", "2 — эрт өсөлт", "3 — хожуу өсөлт", "4 — бага тогтвортой", "5 — буурах"];
const stageOf = (cbr, cdr) => (cdr >= 22 && cbr - cdr < 12 ? 1 : cbr > 28 ? 2 : cbr > 15 ? 3 : cbr >= cdr - 1 ? 4 : 5);

/* ---------- 13 улсын сургалтын өгөгдөл (ойролцоо): зангилааны он YK; pop — 2025 (сая), area — мян. км², ar — тариалангийн газар %, urb — хотын хүн ам %,
   gap — эмэгтэй − эрэгтэйн e0, srb — төрөлтийн хүйсийн харьцаа (1985 оноос), mig — цэвэр шилжилт ‰/жил, rf — лавлах [медиан нас, CBR, CDR, IMR] ---------- */
const YK = [1950, 1970, 1990, 2005, 2025];
const CN = [
  ["ner", "Нигер", 8.1, 17.6, 27, 1267, 13, 17, [7.3, 7.5, 7.7, 7.6, 6.1], [32, 36, 44, 53, 63], 2, 1.05, 0, [15, 44, 8, 60]],
  ["nga", "Нигери", 8.7, 9.1, 232, 924, 37, 54, [6.4, 6.6, 6.5, 6, 4.5], [33, 40, 46, 49, 54], 1, 1.05, -0.3, [18, 35, 12, 70]],
  ["egy", "Египет", 30.8, 26.8, 116, 1002, 3, 43, [6.6, 5.9, 4.6, 3.2, 2.8], [42, 50, 62, 69, 71], 4.5, 1.05, -0.3, [24, 22, 6, 16]],
  ["ind", "Энэтхэг", 78.9, 21.5, 1450, 3287, 52, 37, [5.9, 5.6, 4, 2.9, 2], [41, 48, 58, 65, 72], 3, 1.08, -0.4, [29, 16, 7, 25]],
  ["bgd", "Бангладеш", 90.3, 23.7, 174, 148, 59, 41, [6.4, 6.9, 4.5, 2.7, 1.9], [39, 45, 57, 67, 74], 3.5, 1.05, -2, [27, 18, 5.5, 23]],
  ["chn", "Хятад", 104, 35, 1410, 9597, 12, 66, [5.8, 6.1, 2.3, 1.6, 1], [44, 58, 69, 74, 78], 5.5, 1.11, -0.2, [39, 6.4, 7.9, 5]],
  ["jpn", "Япон", 138.3, 36.2, 124, 378, 11.5, 92, [3, 2.1, 1.55, 1.3, 1.2], [60, 72, 79, 82, 85], 6, 1.05, 1, [49, 6, 13, 1.7]],
  ["ita", "Итали", 12.6, 42.5, 59, 302, 23, 72, [2.4, 2.4, 1.3, 1.3, 1.2], [66, 71, 77, 81, 84], 4, 1.05, 2, [48, 6.4, 12, 2.4]],
  ["rus", "ОХУ", 60, 57, 144, 17098, 7.5, 75, [2.9, 2, 1.9, 1.3, 1.4], [58, 68, 69, 65, 73], 10, 1.05, 1, [40, 8.5, 13, 4]],
  ["usa", "АНУ", -98, 39, 340, 9834, 17, 83, [3.3, 2.5, 2, 2.05, 1.6], [68, 71, 75, 77, 79], 5.5, 1.05, 3, [38, 11, 9.2, 5.4]],
  ["bra", "Бразил", -51.9, -10.8, 212, 8516, 7, 88, [6.1, 5, 2.8, 2, 1.6], [48, 58, 66, 72, 76], 6.5, 1.05, 0, [34, 12, 7, 12]],
  ["aus", "Австрали", 134, -25.3, 27, 7692, 4, 86, [3.1, 2.9, 1.9, 1.8, 1.6], [69, 71, 77, 81, 84], 4, 1.05, 8, [38, 11, 6.5, 3]],
  ["mng", "Монгол", 103.8, 46.9, 3.5, 1564, 0.8, 69, [5.5, 7.3, 4.2, 2.1, 2.6], [43, 52, 59, 65, 71], 9, 1.05, -1, [29, 19, 6, 13]],
].map(([k, name, lon, lat, pop, area, ar, urb, tfr, e0, gap, srb, mig, rf]) => ({ k, name, at: [lon, lat], pop, area, ar, urb, tfr, e0, gap, srb, mig, rf }));
const CK = CN.map((c) => c.k), cOf = (k) => CN.find((c) => c.k === k) || CN[0], COPT = CN.map((c) => [c.k, c.name]);
const kn = (arr, y) => { if (y <= YK[0]) return arr[0]; for (let i = 1; i < YK.length; i++) if (y <= YK[i]) return lerp(arr[i - 1], arr[i], (y - YK[i - 1]) / (YK[i] - YK[i - 1])); return arr[arr.length - 1]; };
const rOf = (c, y) => ({ tfr: kn(c.tfr, y), e0: kn(c.e0, y), gap: c.gap, srb: y >= 1985 ? c.srb : 1.05, mig: y >= 1990 ? c.mig : c.mig * 0.3 });
const HC = {};
// hist(c) → 1950, 1955 … 2025 (16 төлөв: {y, m, f (сая), B, D (өмнөх 5 жилийн төрөлт, нас баралт)}) — 1950 оны тогтвортой хүн амаас
function hist(c) {
  if (HC[c.k]) return HC[c.k];
  let P = { m: new Array(AG).fill(1), f: new Array(AG).fill(1) }; const r0 = Object.assign(rOf(c, 1950), { mig: 0 });
  for (let i = 0; i < 40; i++) { const q = proj5(P, r0), s = tot(q) || 1; P = { m: q.m.map((v) => v / s), f: q.f.map((v) => v / s) }; }
  const H = [{ y: 1950, m: P.m, f: P.f, B: 0, D: 0 }];
  for (let y = 1950; y < 2025; y += 5) { const q = proj5(P, rOf(c, y + 2.5)); P = { m: q.m, f: q.f }; H.push({ y: y + 5, m: q.m, f: q.f, B: q.B, D: q.D }); }
  const k = c.pop / tot(H[H.length - 1]); for (const h of H) { h.m = h.m.map((v) => v * k); h.f = h.f.map((v) => v * k); h.B *= k; h.D *= k; }
  return (HC[c.k] = H);
}
const atY = (c, y) => hist(c)[clamp(Math.round((y - 1950) / 5), 0, 15)];
// хувилбарын төсөөлөл: 2025 оноос n алхам; o = {tfr, de0 (2025-аас нэмэгдэх e0), mig}; TFR-ийг 15 жилд шугамаар шилжүүлнэ
function future(c, steps, o, y0 = 2025) {
  const r0 = rOf(c, y0); let P = atY(c, y0); const out = [{ y: y0, m: P.m, f: P.f, B: 0, D: 0 }];
  for (let s = 0; s < steps; s++) { const t = o.inst ? 1 : Math.min(1, (s + 0.5) / 3), q = proj5(P, { tfr: lerp(r0.tfr, o.tfr, t), e0: r0.e0 + o.de0 * Math.min(1, (s + 0.5) / steps), gap: r0.gap,
      srb: r0.srb, mig: o.mig });
    P = { m: q.m, f: q.f }; out.push({ y: y0 + 5 * (s + 1), m: q.m, f: q.f, B: q.B, D: q.D }); }
  return out;
}

/* ---------- дэлхийн хүн амын тор 360 × 180 (1°) ---------- */
// эх газрын нийт хүн ам, сая (2024 орчим, ойролцоо; Хойд Америкт Төв Америк, Карибыг оруулав; aus = Далайн орнууд)
const WCT = { asia: 4750, africa: 1480, europe: 745, nam: 600, sam: 440, aus: 46, ant: 0 };
const WCN = { asia: "Ази", africa: "Африк", europe: "Европ", nam: "Хойд Америк", sam: "Өмнөд Америк", aus: "Австрали, Далайн орнууд", ant: "Антарктид" };
const WCC = { asia: "#ef4444", africa: "#f59e0b", europe: "#3b82f6", nam: "#22c55e", sam: "#a855f7", aus: "#14b8a6", ant: "#94a3b8" };
const WK = ["asia", "africa", "europe", "nam", "sam", "aus"];
let WPC = null;
function contGuess(lon, lat) {
  if (lat < -60) return "ant"; if (lon < -25) return lat > 9 || (lon < -78 && lat > 7) ? "nam" : "sam";
  if ((lon >= 110 && lat < -10) || (lon > 140 && lat < 0) || lon < -150) return "aus";
  if (lat < 37 && lon < 52 && !(lon > 34 && lat > 12)) return "africa"; if (lat >= 36 && lon < 40 && !(lon > 26 && lat < 42)) return "europe"; return "asia";
}
function wpop(D) {
  if (WPC) return WPC;
  const w = 360, h = 180, N = w * h, dem = D.worldDem(w, h), land = D.landMask(w, h), c0 = D.climRaster(0), c6 = D.climRaster(6);
  const lat = new Float32Array(N), lon = new Float32Array(N), Tm = new Float32Array(N), Pa = new Float32Array(N), E = new Float32Array(N), dist = new Float32Array(N).fill(1e9);
  const cont = new Int8Array(N).fill(-1), riv = new Uint8Array(N), wgt = new Float32Array(N), pop = new Float32Array(N), area = new Float32Array(N), U = new Float32Array(N);
  const cs = (g, lo, la) => { const x = (lo + 180) / 360 * g.w - 0.5, y = (90 - la) / 180 * g.h - 0.5, i = clamp(Math.round(x), 0, g.w - 1), j = clamp(Math.round(y), 0, g.h - 1); return g.a[j * g.w + i]; };
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
    lat[k] = 90 - (j + 0.5); lon[k] = -180 + (i + 0.5); area[k] = RE * RE * D2R * Math.abs(Math.sin((lat[k] + 0.5) * D2R) - Math.sin((lat[k] - 0.5) * D2R));
    if (!land[k]) { dist[k] = 0; continue; } E[k] = Math.max(0, dem.a[k] || 0);
    const t0 = cs(c0.t, lon[k], lat[k]), t6 = cs(c6.t, lon[k], lat[k]); Tm[k] = (t0 + t6) / 2; Pa[k] = 6 * (cs(c0.p, lon[k], lat[k]) + cs(c6.p, lon[k], lat[k]));
  }
  // эргээс зай (км): 2 удаагийн шатрын зай, уртрагаар тойрно; нүдний хагасыг хасна
  const dy = 111.195, dxj = (j) => Math.max(2, dy * Math.cos((90 - (j + 0.5)) * D2R));
  for (let j = 0; j < h; j++) { const dx = dxj(j), dg = Math.hypot(dx, dy); for (let i = 0; i < w; i++) { const k = j * w + i; let v = dist[k]; if (!v) continue;
    v = Math.min(v, dist[j * w + ((i + w - 1) % w)] + dx); if (j) v = Math.min(v, dist[k - w] + dy, dist[(j - 1) * w + ((i + w - 1) % w)] + dg, dist[(j - 1) * w + ((i + 1) % w)] + dg); dist[k] = v; } }
  for (let j = h - 1; j >= 0; j--) { const dx = dxj(j), dg = Math.hypot(dx, dy); for (let i = w - 1; i >= 0; i--) { const k = j * w + i; let v = dist[k]; if (!v) continue;
    v = Math.min(v, dist[j * w + ((i + 1) % w)] + dx); if (j < h - 1) v = Math.min(v, dist[k + w] + dy, dist[(j + 1) * w + ((i + 1) % w)] + dg, dist[(j + 1) * w + ((i + w - 1) % w)] + dg); dist[k] = v; } }
  for (let k = 0; k < N; k++) if (land[k]) dist[k] = Math.max(0, dist[k] - 0.5 * dy);
  // гол мөрний хөндий
  for (const r of D.W.rivers) for (let q = 1; q < r.line.length; q++) { const a = r.line[q - 1], b = r.line[q], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4) + 1;
    for (let s = 0; s <= n; s++) { const lo = a[0] + (b[0] - a[0]) * s / n, la = a[1] + (b[1] - a[1]) * s / n, i = clamp(Math.floor(lo + 180), 0, w - 1), j = clamp(Math.floor(90 - la), 0, h - 1); riv[j * w + i] = 1; } }
  // эх газар: олон өнцөгт → арал → бүдүүвч дүрэм
  const CS = D.W.cont, bbs = CS.map((c) => c.polys.map((p) => GK.bbox(p))), IS = D.W.isl, ibb = IS.map((s) => GK.bbox(s.poly)), CKX = CS.map((c) => c.k);
  const inB = (b, lo, la) => lo >= b[0] && lo <= b[2] && la >= b[1] && la <= b[3];
  for (let k = 0; k < N; k++) { if (!land[k]) continue; const lo = lon[k], la = lat[k]; let ck = null;
    for (let q = 0; q < CS.length && !ck; q++) for (let p = 0; p < CS[q].polys.length; p++) if (inB(bbs[q][p], lo, la) && GK.pip([lo, la], CS[q].polys[p])) { ck = CS[q].k; break; }
    if (!ck) for (let q = 0; q < IS.length; q++) if (inB(ibb[q], lo, la) && GK.pip([lo, la], IS[q].poly)) { ck = IS[q].cont; break; }
    cont[k] = Math.max(0, CKX.indexOf(ck && WCT[ck] !== undefined ? ck : contGuess(lo, la))); }
  // байршлын жин: дулаан, чийг, өндөр, эрэг, гол, шуугиан
  for (let k = 0; k < N; k++) { if (!land[k]) continue; const t = Tm[k], p = Pa[k], al = Math.abs(lat[k]), tr = al < 25 ? 1 : al < 35 ? 0.4 : 0;
    const fT = Math.exp(-(((t - 19) / 10.5) ** 2)) * (t < -3 ? 0.08 : 1), fP = (p / (p + 450)) ** 1.6, fE = Math.exp(-Math.max(0, E[k] - (300 + 1500 * tr)) / 1000), fC = 0.3 + Math.exp(-dist[k] / 300);
    const nz = 0.6 + 0.8 * ((hash(k, 7) % 1000) / 1000), rf = t > 23 && p > 1800 ? 0.4 : 1; wgt[k] = (fT * fP * fE * fC * rf + (riv[k] ? 0.45 * fT * fE : 0)) * nz; }
  for (const c of D.W.cities) { const i = clamp(Math.floor(c.at[0] + 180), 0, w - 1), j = clamp(Math.floor(90 - c.at[1]), 0, h - 1), k = j * w + i; if (land[k]) U[k] += c.pop; }
  const cw = {}, cu = {}; for (let k = 0; k < N; k++) if (land[k]) { const ck = CKX[cont[k]]; cw[ck] = (cw[ck] || 0) + wgt[k]; cu[ck] = (cu[ck] || 0) + U[k]; }
  const cinf = {}; for (const ck of CKX) cinf[ck] = { pop: 0, area: 0, x: 0, y: 0, z: 0 };
  for (let k = 0; k < N; k++) { if (!land[k]) continue; const ck = CKX[cont[k]], Tt = WCT[ck] || 0, R = Math.max(0, Tt - (cu[ck] || 0)); pop[k] = Tt ? U[k] + R * wgt[k] / (cw[ck] || 1) : 0;
    const I = cinf[ck], f = lat[k] * D2R, l = lon[k] * D2R; I.pop += pop[k]; I.area += area[k]; I.x += pop[k] * Math.cos(f) * Math.cos(l); I.y += pop[k] * Math.cos(f) * Math.sin(l); I.z += pop[k] * Math.sin(f); }
  for (const ck of CKX) { const I = cinf[ck], r = Math.hypot(I.x, I.y, I.z) || 1; I.lat = Math.asin(I.z / r) / D2R; I.lon = Math.atan2(I.y, I.x) / D2R; I.dens = I.pop * 1e6 / (I.area || 1); }
  const dens = new Float32Array(N); let P0 = 0, A0 = 0; for (let k = 0; k < N; k++) { dens[k] = land[k] ? pop[k] * 1e6 / area[k] : NaN; if (land[k]) { P0 += pop[k]; A0 += area[k]; } }
  return (WPC = { w, h, N, lat, lon, Tm, Pa, E, dist, cont, CKX, land, pop, area, dens, riv, cinf, P0, A0 });
}
// хүчин зүйлийн анги
const WF = {
  lat: { n: "Өргөрөг", u: "°", b: [-60, -40, -20, 0, 20, 40, 60, 90], lab: ["60–40° ө.ө.", "40–20° ө.ө.", "20–0° ө.ө.", "0–20° х.ө.", "20–40° х.ө.", "40–60° х.ө.", "60–90° х.ө."], v: (W, k) => W.lat[k] },
  elev: { n: "Өндөр", u: "м", b: [0, 100, 200, 500, 1000, 2000, 9e3], lab: ["0–100 м", "100–200 м", "200–500 м", "0.5–1 км", "1–2 км", "> 2 км"], v: (W, k) => W.E[k] },
  coast: { n: "Эргээс зай", u: "км", b: [0, 100, 200, 500, 1000, 4e3], lab: ["< 100 км", "100–200 км", "200–500 км", "0.5–1 мян. км", "> 1 мян. км"], v: (W, k) => W.dist[k] },
  temp: { n: "Жилийн дундаж температур", u: "°C", b: [-60, -5, 5, 15, 22, 50], lab: ["< −5 °C", "−5…5 °C", "5…15 °C", "15…22 °C", "> 22 °C"], v: (W, k) => W.Tm[k] },
  prec: { n: "Жилийн хур тунадас", u: "мм", b: [0, 250, 500, 1000, 2000, 2e4], lab: ["< 250 мм", "250–500 мм", "0.5–1 мян. мм", "1–2 мян. мм", "> 2 мян. мм"], v: (W, k) => W.Pa[k] },
};
const WFK = Object.keys(WF);
function wagg(W, fk) {
  const F = WF[fk], n = F.lab.length, p = new Array(n).fill(0), a = new Array(n).fill(0); let pN = 0;
  for (let k = 0; k < W.N; k++) { if (!W.land[k] || W.cont[k] < 0 || W.CKX[W.cont[k]] === "ant") continue; const v = F.v(W, k); let c = n - 1; for (let q = 0; q < n; q++) if (v < F.b[q + 1]) { c = q; break; }
    p[c] += W.pop[k]; a[c] += W.area[k]; if (W.lat[k] > 0) pN += W.pop[k]; }
  const P = sum(p) || 1, A = sum(a) || 1;
  return { n, lab: F.lab, ps: p.map((v) => v / P * 100), as: a.map((v) => v / A * 100), ci: p.map((v, q) => (a[q] > 0 ? (v / P) / (a[q] / A) : NaN)), pN: pN / P * 100 };
}

/* ---------- 3D туслахууд ---------- */
// туяа × бөмбөрцөг → [lat, lon] | null
const _v1 = new T.Vector3(), _v2 = new T.Vector3(), _v3 = new T.Vector3();
function globeHit(Gb, ray) {
  if (!ray) return null; Gb.mesh.getWorldPosition(_v1); const r = Gb.r; _v2.subVectors(ray.origin, _v1);
  const b = _v2.dot(ray.direction), c = _v2.lengthSq() - r * r, dsc = b * b - c; if (dsc < 0) return null; const t = -b - Math.sqrt(dsc); if (t < 0) return null;
  _v3.copy(ray.direction).multiplyScalar(t).add(ray.origin); Gb.spin.worldToLocal(_v3); const R0 = _v3.length() || 1;
  return [Math.asin(clamp(_v3.y / R0, -1, 1)) / D2R, Math.atan2(-_v3.z, _v3.x) / D2R];
}
// бөмбөрцгийг (lat, lon) цэгээр нь камер (+z) руу зөөлөн эргүүлнэ
function facer(Gb, k = 0.8) {
  let ty = 0, tx0 = 0;
  return { to(lat, lon) { ty = -(lon + 90) * D2R; tx0 = clamp(lat, -70, 70) * D2R * k; },
    tick(dt, now) { const r = Gb.spin.rotation, f = now ? 1 : Math.min(1, dt * 3); r.y += wPi(ty - r.y) * f; Gb.g.rotation.x += (tx0 - Gb.g.rotation.x) * f; } };
}
// тэгш өнцөгт торын канвас дээр олон өнцөгт
function gpath(c, W, H, ring) {
  let pv = null; for (const p of ring) { const x = (p[0] + 180) / 360 * W, y = (90 - p[1]) / 180 * H; if (pv === null || Math.abs(x - pv) > W / 2) c.moveTo(x, y); else c.lineTo(x, y); pv = x; }
  c.closePath();
}
// самбар + толгой мөр (гарчиг баруун тийш: зүүн дээд буланг overlay халхалдаг)
function mkBoard(G, K, o) {
  const B = G.board(o.cw || 1024, o.ch || 640, { w: o.w, at: o.at, tilt: o.tilt, title: o.title }); if (o.ry) B.g.rotation.y = o.ry;
  B.draw = (head, fn) => { const c = B.ctx, w = B.cw, h = B.ch; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, w, h); c.fillStyle = "#0f172a"; c.fillRect(0, 0, w, 46);
    tx(c, head, w - 16, 23, { s: 22, c: "#f8fafc", a: "right", max: w - 40 }); try { fn(c, w, h); } catch (e) { console.error(e); }
    tx(c, NOTE, w - 12, h - 12, { s: 12, w: 600, c: "#64748b", a: "right", max: w - 24 }); B.dirty(); };
  return B;
}
// 3D пирамид: 18 насны бүлэг × 2 хүйс (InstancedMesh); ghost — тунгалаг давхарга (төсөөлөл, харьцуулалт)
function pyr3d(K, o) {
  const g = new T.Group(); g.position.set(...(o.at || [0, 0, 0])); K.root.add(g);
  const H = o.h || 3.6, W = o.w || 2.4, d = o.d || 0.5, hh = H / AG, gap = 0.12, solid = K.inst(K.boxGeo(), AG * 2, { parent: g, r: 0.6 }), ghost = K.inst(K.boxGeo(), AG * 2, { parent: g, op: 0.32 });
  const spine = K.sculpt("gppa-spine|" + H, (s) => s.box(0.16, H + 0.08, d * 1.1, 0, 0, 0, "#334155").box(W * 2 + 0.6, 0.06, d * 1.6, 0, -0.06, 0, "#475569"));
  g.add(spine); const lab = [];
  for (const a of [0, 4, 8, 12, 16]) { const t = K.text(a ? String(a * 5) : "0", { h: 0.2, color: "#f8fafc", bg: "#334155" }); t.position.set(0, (a + 0.5) * hh, d * 0.58); g.add(t); lab.push(t); }
  const MC = o.mc || "#3b82f6", FC = o.fc || "#ec4899";
  for (let a = 0; a < AG; a++) { solid.color(a, MC); solid.color(AG + a, FC); ghost.color(a, o.gm || "#93c5fd"); ghost.color(AG + a, o.gf || "#f9a8d4"); }
  const put = (I, P, mx, dz) => { for (let a = 0; a < AG; a++) { const wm = Math.max(0.002, P.m[a] / mx * W), wf = Math.max(0.002, P.f[a] / mx * W), y = a * hh + 0.01;
    I.set(a, -gap - wm / 2, y, dz, wm, hh * 0.9, d); I.set(AG + a, gap + wf / 2, y, dz, wf, hh * 0.9, d); } };
  return { g, H, W,
    set(P, Q, mx) { if (!P) { solid.clear(); } else put(solid, P, mx, 0); if (Q) put(ghost, Q, mx, d * 0.08); else ghost.clear(); },
    maxOf: (...Ps) => { let m = 1e-9; for (const P of Ps) if (P) for (let a = 0; a < AG; a++) m = Math.max(m, P.m[a], P.f[a]); return m; },
    solid, ghost };
}
// 2D пирамид канвас дээр: P — хатуу, Q — хүрээ (харьцуулалт); pct — хувиар
function drawPyr(c, x, y, w, h, P, Q, o = {}) {
  const NP = o.pct ? tot(P) || 1 : 1, NQ = Q && o.pct ? tot(Q) || 1 : 1, vals = []; for (let a = 0; a < AG; a++) { vals.push(P.m[a] / NP, P.f[a] / NP); if (Q) vals.push(Q.m[a] / NQ, Q.f[a] / NQ); }
  const mx = Math.max(1e-9, ...vals) * 1.05, cx = x + w / 2, lw = 44, half = (w - lw) / 2, rh = (h - 22) / AG, fs = Math.min(13, rh * 0.8);
  c.font = FNT(fs, 600); c.textAlign = "center"; c.textBaseline = "middle";
  for (let a = 0; a < AG; a++) { const yy = y + (AG - 1 - a) * rh, wm = P.m[a] / NP / mx * half, wf = P.f[a] / NP / mx * half;
    if (o.nA == null || a < o.nA) { c.fillStyle = o.mc || "#3b82f6"; c.fillRect(cx - lw / 2 - wm, yy + 1, wm, rh - 2); c.fillStyle = o.fc || "#ec4899"; c.fillRect(cx + lw / 2, yy + 1, wf, rh - 2); }
    if (Q) { c.strokeStyle = "#0f172a"; c.lineWidth = 1.6; const qm = Q.m[a] / NQ / mx * half, qf = Q.f[a] / NQ / mx * half;
      c.strokeRect(cx - lw / 2 - qm, yy + 1, qm, rh - 2); c.strokeRect(cx + lw / 2, yy + 1, qf, rh - 2); }
    if (a % (rh < 12 ? 2 : 1) === 0) { c.fillStyle = "#334155"; c.fillText(AGN[a], cx, yy + rh / 2); } }
  c.fillStyle = "#475569"; c.font = FNT(13, 700); const yb = y + h - 9; c.textAlign = "left"; c.fillText("← Эрэгтэй", x + 2, yb); c.textAlign = "right"; c.fillText("Эмэгтэй →", x + w - 2, yb);
  c.textAlign = "center"; c.fillText(o.pct ? `зах: ${nf(mx * 100, 1)} %` : `зах: ${nf(mx, mx < 1 ? 2 : 1)} сая`, cx, yb); return mx;
}
// улсын хүн ам зүйн хураангуй (тухайн он)
function cstat(c, y) { const H = atY(c, y), r = rOf(c, y), R = rates(H, r), I = ind(H); return { H, r, R, I, shape: shapeOf(H), stage: stageOf(R.cbr, R.cdr) }; }

const M = {};

/* ======================= world — дэлхийн хүн амын тархалт ======================= */
const DCL = [0, 1, 10, 50, 200, 1e9], DCN = ["< 1", "1–10", "10–50", "50–200", "> 200"];
const lat$ = (v) => (Number.isFinite(v) ? `${nf(Math.abs(v), 1)}° ${v >= 0 ? "х.ө." : "ө.ө."}` : "—");
const lon$ = (v) => (Number.isFinite(v) ? `${nf(Math.abs(v), 1)}° ${v >= 0 ? "з.у." : "б.у."}` : "—");
const cellK = (W, lat, lon) => clamp(Math.floor(90 - lat), 0, W.h - 1) * W.w + clamp(Math.floor(((lon + 180) % 360 + 360) % 360), 0, W.w - 1);
const dclass = (d) => { for (let q = 0; q < 5; q++) if (d < DCL[q + 1]) return q; return 4; };
M.world = (X, K, B, G, D) => {
  const W = wpop(D), SM = K.small, P = X.p, DG = { w: W.w, h: W.h, a: W.dens };
  const st = { seed: seed0(), done: 0, pts: [], city: 0, qn: 0, qok: 0, mq: -1, cts: 0, ans: 0 };
  let A = null, fk = "lat", lastLay = "";
  const lay = () => P.lay || "dens";
  function gpaint(c, Wc, Hc) {
    const L0 = lay(), cv = rasterize(DG, (v, i, j) => { const k = j * W.w + i; if (!W.land[k]) return null; const t = W.Tm[k], p = W.Pa[k];
      if (L0 === "cont") { const h = h2r(WCC[W.CKX[W.cont[k]]] || "#94a3b8"); return [h[0] * 0.8 + 30, h[1] * 0.8 + 30, h[2] * 0.8 + 30, 255]; }
      const base = t < -8 ? [232, 238, 242] : p < 250 ? [214, 192, 150] : p < 500 ? [196, 190, 128] : t > 20 ? [72, 128, 66] : [104, 150, 88];
      if (L0 === "phys") return [...base, 255];
      const d = v, u = clamp(Math.log10(Math.max(d, 0.1) + 1) / 3.2, 0, 1), hc = cmap("heat", u);
      return [lerp(base[0] * 0.55, hc[0], u ** 0.7), lerp(base[1] * 0.55, hc[1], u ** 0.7), lerp(base[2] * 0.55, hc[2], u ** 0.7), 255]; }, { slot: "gppa-wd" });
    c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, Wc, Hc); const lw = Wc / 2048;
    c.strokeStyle = "rgba(255,255,255,.45)"; c.lineWidth = 1.4 * lw; for (const q of D.W.cont) for (const p of q.polys) { c.beginPath(); gpath(c, Wc, Hc, p); c.stroke(); }
  }
  function npaint(c, Wc, Hc) {
    const cv = rasterize(DG, (v) => (v > 3 ? [255, 206, 120, Math.round(clamp(Math.log10(v) / 3, 0, 1) ** 1.6 * 235)] : null), { slot: "gppa-wn" });
    c.imageSmoothingEnabled = true; c.globalCompositeOperation = "lighter"; c.drawImage(cv, 0, 0, Wc, Hc);
    for (const q of D.W.cities) { const x = (q.at[0] + 180) / 360 * Wc, y = (90 - q.at[1]) / 180 * Hc, r = (2 + Math.sqrt(q.pop) * 1.6) * Wc / 1024, gr = c.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(255,236,170,.95)"); gr.addColorStop(1, "rgba(255,180,80,0)"); c.fillStyle = gr; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
    c.globalCompositeOperation = "source-over";
  }
  const Gb = G.globe({ r: SM ? 1.9 : 2.3, at: SM ? [0, 5.3, -1.8] : [-3.9, 2.95, -0.6], tilt: 0, paint: gpaint, night: npaint, amb: 0.12 });
  X.tag(Gb.mesh, "Дэлхийн бөмбөрцөг — дарж цэгийн хүн амын нягтшил, уур амьсгалыг хэмжинэ", () => { const h = globeHit(Gb, G.ray()); if (h) probe(h[0], h[1]); });
  const aim = facer(Gb), cols = K.inst(K.rodGeo(), WK.length, { parent: Gb.spin, r: 0.45 });
  WK.forEach((ck, i) => { const I = W.cinf[ck]; cols.color(i, WCC[ck]); cols.seg(i, Gb.ll(I.lat, I.lon, 0.99), Gb.ll(I.lat, I.lon, 1.02 + 0.55 * I.pop / 4750), Gb.r * 0.028); });
  for (const q of D.W.cities) Gb.marker(q.at[1], q.at[0], "#fde047", Gb.r * (0.008 + 0.0026 * Math.sqrt(q.pop)));
  const mP = Gb.marker(0, 0, "#22d3ee", Gb.r * 0.03), mQ = Gb.marker(0, 0, "#f472b6", Gb.r * 0.04); mP.visible = mQ.visible = false;
  const bd = mkBoard(G, K, { w: SM ? 7.4 : 7.8, at: SM ? [0, 0, 1.3] : [3.5, 0, 0.5], tilt: SM ? -0.62 : -0.5, title: "Хүн амын тархалт" });
  function sunSet() { const t = P.lt || "term"; if (t === "day") Gb.setSun(null); else if (t === "night") Gb.setSun([-0.25, 0.15, -1]); else Gb.setSun([1, 0.25, 0.3]); }
  function measure() { fk = oneOf(P.fac, WFK, "lat"); A = wagg(W, fk); X.bars(A.lab.map((l, q) => [l, +A.ps[q].toFixed(2), A.ci[q] > 1 ? "#ef4444" : "#3b82f6"])); draw(); }
  const top = () => { let b = 0; A.ps.forEach((v, q) => { if (v > A.ps[b]) b = q; }); return b; };
  function draw() {
    const F = WF[fk];
    bd.draw(`${F.n}: хүн ам ба хуурай газрын хувь`, (c, w, h) => {
      const x0 = 18, y0 = 62, pw = 580, rh = Math.min(70, (h - 150) / A.n), lw = 150, bw = pw - lw - 70, mx = Math.max(...A.ps, ...A.as, 1);
      tx(c, `Хойд хагаст: ${pct(A.pN)} · хамгийн их: ${A.lab[top()]}`, x0, y0 + 4, { s: 19, w: 800, c: "#0f172a", max: pw });
      for (let q = 0; q < A.n; q++) { const y = y0 + 30 + q * rh; tx(c, A.lab[q], x0, y + rh * 0.38, { s: 16, w: 700, c: "#334155", max: lw - 6 });
        c.fillStyle = "#f97316"; c.fillRect(x0 + lw, y + 4, A.ps[q] / mx * bw, rh * 0.36); c.fillStyle = "#94a3b8"; c.fillRect(x0 + lw, y + 6 + rh * 0.36, A.as[q] / mx * bw, rh * 0.3);
        tx(c, `${nf(A.ps[q], 1)} %`, x0 + lw + A.ps[q] / mx * bw + 6, y + 4 + rh * 0.18, { s: 14, w: 700, c: "#9a3412" });
        tx(c, `× ${nf(A.ci[q], 2)}`, x0 + pw - 4, y + rh * 0.38, { s: 15, w: 800, c: A.ci[q] > 1 ? "#b91c1c" : "#1d4ed8", a: "right" }); }
      const ly = y0 + 34 + A.n * rh; c.fillStyle = "#f97316"; c.fillRect(x0, ly, 16, 12); tx(c, "хүн ам", x0 + 22, ly + 6, { s: 14, c: "#334155" });
      c.fillStyle = "#94a3b8"; c.fillRect(x0 + 110, ly, 16, 12); tx(c, "хуурай газар", x0 + 132, ly + 6, { s: 14, c: "#334155" });
      tx(c, "× — төвлөрлийн индекс (хүн амын хувь / газрын хувь)", x0 + 260, ly + 6, { s: 13, w: 600, c: "#64748b", max: pw - 260 });
      const tx0 = 628, ty0 = 62; tx(c, "Эх газар", tx0, ty0 + 4, { s: 17, w: 800, c: "#0f172a" }); tx(c, "сая · %  · хүн/км²", w - 18, ty0 + 4, { s: 13, w: 700, c: "#64748b", a: "right" });
      WK.forEach((ck, i) => { const I = W.cinf[ck], y = ty0 + 34 + i * 40, sel = ck === P.ct; if (sel) { c.fillStyle = "#fef3c7"; c.fillRect(tx0 - 6, y - 16, w - tx0 - 6, 34); }
        c.fillStyle = WCC[ck]; c.fillRect(tx0, y - 7, 14, 14); tx(c, WCN[ck], tx0 + 20, y, { s: 15, w: sel ? 800 : 600, c: "#0f172a", max: 170 });
        tx(c, `${nfi(I.pop)} · ${nf(I.pop / W.P0 * 100, 1)} · ${nf(I.dens, 0)}`, w - 18, y, { s: 15, w: 700, c: "#334155", a: "right", max: 170 }); });
      const qy = ty0 + 34 + WK.length * 40 + 8;
      if (st.mq >= 0) { const k = st.mq; c.fillStyle = "#fdf2f8"; c.fillRect(tx0 - 6, qy, w - tx0 - 6, 128); tx(c, "Нууц цэг (ягаан)", tx0, qy + 18, { s: 16, w: 800, c: "#9d174d" });
        tx(c, `${lat$(W.lat[k])}, ${lon$(W.lon[k])}`, tx0, qy + 42, { s: 14, w: 700, c: "#334155", max: w - tx0 - 16 });
        tx(c, `T ${nf(W.Tm[k], 1)} °C · хур ${nfi(W.Pa[k])} мм`, tx0, qy + 66, { s: 14, w: 700, c: "#334155", max: w - tx0 - 16 });
        tx(c, `Өндөр ${nfi(W.E[k])} м · эргээс ${nfi(W.dist[k])} км`, tx0, qy + 90, { s: 14, w: 700, c: "#334155", max: w - tx0 - 16 });
        tx(c, `Таасан: ${st.qok} / ${st.qn}`, tx0, qy + 114, { s: 14, w: 800, c: "#9d174d" }); }
      else tx(c, `Дэлхий: ${big(W.P0)} · ${nf(W.P0 * 1e6 / W.A0, 0)} хүн/км²`, tx0, qy + 16, { s: 15, w: 700, c: "#334155", max: w - tx0 - 16 });
    });
  }
  function probe(la, lo, quiet) {
    const k = cellK(W, la, lo); mP.position.copy(Gb.ll(la, lo, 1.02)); mP.visible = true; if (quiet) return k;
    st.pts.push([+la.toFixed(2), +lo.toFixed(2)]); if (st.pts.length > 12) st.pts.shift(); row(k, la, lo); X.step(2); return k;
  }
  function row(k, la, lo) { const land = W.land[k]; X.row([`${lat$(la)}, ${lon$(lo)}`, land ? WCN[W.CKX[W.cont[k]]] : "далай", land ? nf(W.dens[k], 1) : "0", land ? nf(W.Tm[k], 1) : "—",
    land ? nfi(W.Pa[k]) : "—", land ? nfi(W.E[k]) : "—", land ? nfi(W.dist[k]) : "0"]); }
  function front() { Gb.g.updateMatrixWorld(true); Gb.mesh.getWorldPosition(_v1); _v3.set(_v1.x, _v1.y, _v1.z + Gb.r); Gb.spin.worldToLocal(_v3); const R0 = _v3.length() || 1;
    return [Math.asin(clamp(_v3.y / R0, -1, 1)) / D2R, Math.atan2(-_v3.z, _v3.x) / D2R]; }
  function quiz() { const R = rx(hash(st.seed, 11, st.qn + st.mq + 2)); let k = -1;
    for (let it = 0; it < 4000; it++) { const kk = Math.floor(R() * W.N); if (W.land[kk] && W.CKX[W.cont[kk]] !== "ant" && R() < Math.cos(W.lat[kk] * D2R)) { k = kk; break; } }
    st.mq = k; showQ(); draw(); }
  function showQ() { mQ.visible = st.mq >= 0; if (st.mq >= 0) { mQ.position.copy(Gb.ll(W.lat[st.mq], W.lon[st.mq], 1.03)); if (!P.spin) aim.to(W.lat[st.mq], W.lon[st.mq]); } }
  function focus(now) { const I = W.cinf[P.ct] || W.cinf.asia; if (!P.spin) aim.to(I.lat, I.lon); if (now) aim.tick(0, true); }
  function score() {
    const nf0 = [...WFK].filter((_, q) => st.done & (1 << q)).length, Ag = wagg(W, "lat"), cN = Math.abs(st.ans - Ag.pN) <= 6, ncts = [0, 1, 2, 3, 4, 5].filter((q) => st.cts & (1 << q)).length;
    const c1 = nf0 >= 3, c2 = st.pts.length >= 5, c3 = st.ans > 0 && cN, c4 = st.city > 0, c5 = st.qok >= 2, c6 = ncts >= 3;
    const sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 20 : 0) + (c6 ? 15 : 0), Ae = wagg(W, "elev"), Ac = wagg(W, "coast");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${nf0} хүчин зүйлээр ангилж хэмжсэн (≥ 3, 25)<br>${ok(c2)} Бөмбөрцөг дээр ${st.pts.length} цэг хэмжсэн (≥ 5, 15)<br>` +
      `${ok(c3)} Хойд хагасын хувийг таасан (±6, 15) — таамаг ${st.ans ? st.ans + " %" : "—"}, загвар ${pct(Ag.pN)}<br>${ok(c4)} 40 том хотын хувийг тооцсон (10)` +
      `${st.city ? ` — ${pct(st.city)}` : ""}<br>${ok(c5)} Нууц цэгийн нягтшлыг ${st.qok}/${st.qn} удаа зөв таасан (≥ 2, 20)<br>${ok(c6)} ${ncts} эх газрыг харьцуулсан (≥ 3, 15)<br>` +
      `Загвар: 0–100 м өндөрт ${pct(Ae.ps[0])}, эргээс 100 км дотор ${pct(Ac.ps[0])}. Лавлах (ойролцоо): хойд хагаст ≈ 88–90 %, 20–40° х.ө.-т ≈ 50 %, ` +
      `эргээс 100 км дотор ≈ 40 %, далайн түвшнээс 100 м хүртэлх өндөрт ≈ 1/3 (Коэн, Смолл, 1998).`);
    X.step(5);
  }
  return {
    title: "Дэлхийн хүн амын тархалт: өргөрөг, өндөр, эрэг, уур амьсгал",
    goal: "Бөмбөрцөг дээр <b>хүн амын тархалт</b>-ыг (нягтшлын давхарга, шөнийн талын хотын гэрэл, эх газрын багана) ажиглаж, хүн амыг <b>өргөрөг, өндөр, эргээс зай, " +
      "температур, хур тунадас</b>-аар ангилан хүн амын хувийг хуурай газрын хувьтай харьцуулж <b>төвлөрлийн индекс</b> тооцох; цэг бүрд нягтшил ба байгалийн нөхцөлийг " +
      "хэмжиж, нууц цэгийн нягтшлыг хүчин зүйлсээр нь таах; 40 том хотын хувийг тооцох.",
    kit: ["Дэлхийн бөмбөрцөг (өдөр/шөнө, хотын гэрэл)", "Хүн амын тор 1° (≈ 8.1 тэрбум, ойролцоо загвар)", "Эх газрын хүн амын багана", "40 том хот (хотын бүс)", "Ангиллын самбар"],
    theory: "<b>Нягтшил</b> = хүн ам / талбай (хүн/км²). <b>Төвлөрлийн индекс</b> = (ангийн хүн амын хувь) / (ангийн газрын хувь): > 1 — хүн ам татагддаг, < 1 — сийрэг.<br>" +
      "Хүн ам хуурай газрын ≈ 10 %-д л нягт суурьшсан: дулаан-сэрүүн, хангалттай чийгтэй, нам дор, эрэг ба голын хөндий (Нил, Ганга, Хуанхэ) — газар тариалан, тээвэр, " +
      "худалдаа; хүйтэн (туйл, тундр), хуурай (цөл), өндөр уул, халуун чийглэг ширэнгэн ой сийрэг.<br>Түүх, эдийн засаг, хотжилт (40 том хот ≈ 7 %) ч нөлөөлнө — " +
      "загвар нь байгалийн хүчин зүйл + хотын жингээр бүдүүвчилсэн (сургалтын).",
    safety: "Компьютерийн ажил. Хүн амын тор нь эх газрын нийт хүн амыг (ойролцоо) байгалийн хүчин зүйлээр хуваарилсан бүдүүвч загвар — улсын хил, албан тооллогыг орлохгүй; " +
      "бодит судалгаанд тооллогын нэгж (засаг захиргаа) ба хиймэл дагуулын шөнийн гэрлийн өгөгдлийг хослуулна.",
    steps: ["Бөмбөрцгийг нягтшлын давхаргаар харж, шөнийн талын хотын гэрэл ба эх газрын баганыг ажиглана.", "Хүчин зүйлийг сольж «Ангиар хэмжих» — хүн ам, газрын хувь, индекс.",
      "Бөмбөрцөг дээр дарж (эсвэл «Урд талын цэг») 5-аас олон цэгт нягтшил, уур амьсгалыг хэмжинэ.", "«Нууц цэг» — нөхцөлөөр нь нягтшлыг таана, «Таамаг шалгах».",
      "Хойд хагасын хувийг таамаглаж, «40 том хот»-ын хувийг тооцно.", "«Дүгнэлт» — оноо ба лавлахтай харьцуулалт."],
    params: [
      { k: "fac", n: "Хүчин зүйл", opts: WFK.map((k) => [k, WF[k].n]), v: "lat" },
      { k: "lay", n: "Бөмбөрцгийн давхарга", opts: [["dens", "Хүн амын нягтшил"], ["phys", "Байгалийн нөхцөл"], ["cont", "Эх газар"]], v: "dens" },
      { k: "lt", n: "Гэрэлтүүлэг", opts: [["term", "Өдөр/шөнийн хил"], ["night", "Шөнийн тал (хотын гэрэл)"], ["day", "Бүтэн өдөр"]], v: "term" },
      { k: "spin", n: "Бөмбөрцгийг эргүүлэх", bool: true, v: false },
      { k: "ct", n: "Эх газар (харах)", opts: WK.map((k) => [k, WCN[k]]), v: "asia" },
      { k: "guess", n: "Нууц цэгийн нягтшил, хүн/км²", opts: [[-1, "— сонгоогүй"]].concat(DCN.map((t, q) => [q, t])), v: -1 },
      { k: "ansN", n: "Таамаг: хойд хагаст хүн амын", opts: [[0, "— сонгоогүй"], [50, "≈ 50 %"], [65, "≈ 65 %"], [80, "≈ 80 %"], [90, "≈ 90 %"]], v: 0 },
    ],
    actions: [{ k: "meas", n: "Ангиар хэмжих", icon: "rec", pri: true }, { k: "pt", n: "Урд талын цэг хэмжих", icon: "search" }, { k: "city", n: "40 том хот", icon: "board" },
      { k: "quiz", n: "Нууц цэг", icon: "shuffle" }, { k: "test", n: "Таамаг шалгах", icon: "check" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Анги", y: "Хүн амын хувь, %", type: "line", series: [] },
    cols: ["Цэг / хэмжилт", "Эх газар", "Нягт, хүн/км²", "T, °C", "Хур, мм/жил", "Өндөр, м", "Эргээс, км"],
    view: SM ? K.view({ w: 8.2, h: 10.6, target: [0, 3.4, -0.3], dir: [0, 0.3, 1] }) : K.view({ w: 15.2, h: 6.8, target: [-0.3, 2.4, 0], dir: [0, 0.3, 1] }),
    reset() { st.seed = seed0(); st.done = 0; st.pts = []; st.city = 0; st.qn = st.qok = 0; st.mq = -1; st.cts = 1; st.ans = 0; mP.visible = false; X.clearRows(); X.result(null);
      lastLay = lay(); Gb.repaint(); sunSet(); showQ(); focus(true); measure(); },
    onParam(k) {
      if (k === "fac") { measure(); X.step(1); }
      else if (k === "lay") { if (lastLay !== lay()) { lastLay = lay(); Gb.repaint(); } X.step(0); }
      else if (k === "lt") { sunSet(); X.step(0); }
      else if (k === "spin") { if (!P.spin) focus(); }
      else if (k === "ct") { const q = WK.indexOf(P.ct); if (q >= 0) st.cts |= 1 << q; focus(); draw(); }
      else if (k === "ansN") { st.ans = +P.ansN || 0; X.step(4); }
    },
    onAction(k) {
      if (k === "meas") { const q = WFK.indexOf(fk), b = top(); st.done |= 1 << q; X.row([`${WF[fk].n} (анги)`, A.lab[b], `хүн ам ${nf(A.ps[b], 1)} %`, `газар ${nf(A.as[b], 1)} %`,
        `индекс ${nf(A.ci[b], 2)}`, `хойд ${nf(A.pN, 1)} %`, "—"]); X.note(`${WF[fk].n}: хамгийн их — ${A.lab[b]} (${nf(A.ps[b], 1)} %)`); X.step(1); }
      else if (k === "pt") { const [la, lo] = front(); probe(la, lo); }
      else if (k === "city") { const s = sum(D.W.cities.map((q) => q.pop)); st.city = s / W.P0 * 100; X.row(["40 том хот", "бүх эх газар", `${nf(s, 0)} сая`, `${nf(st.city, 1)} %`, "—", "—", "—"]);
        X.note(`40 том хотод ${nf(s, 0)} сая хүн — дэлхийн ${nf(st.city, 1)} %`); X.step(4); }
      else if (k === "quiz") { quiz(); X.note("Ягаан нууц цэгийн нөхцөлийг самбараас уншиж нягтшлыг таана уу"); X.step(3); }
      else if (k === "test") { if (st.mq < 0) { X.note("Эхлээд «Нууц цэг» дарна уу", true); return; } const g = +P.guess; if (!(g >= 0)) { X.note("Нягтшлын ангийг сонгоно уу", true); return; }
        const k0 = st.mq, d = W.dens[k0], c = dclass(d), good = c === g; st.qn++; if (good) st.qok++; row(k0, W.lat[k0], W.lon[k0]);
        X.note(`${good ? "Зөв" : "Буруу"}: ${nf(d, 1)} хүн/км² (${DCN[c]})`, !good); quiz(); X.step(3); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (P.spin) Gb.spin.rotation.y += dt * 0.18; else aim.tick(dt); },
    read() {
      const b = A ? top() : 0, lp = st.pts[st.pts.length - 1], k = lp ? cellK(W, lp[0], lp[1]) : -1;
      return [["Хүчин зүйл", WF[fk].n], ["Хамгийн их хүн амтай анги", A ? A.lab[b] : "—"], ["Түүний хүн амын хувь", nf(A?.ps[b], 1), "%"], ["Газрын хувь", nf(A?.as[b], 1), "%"],
        ["Төвлөрлийн индекс", nf(A?.ci[b], 2)], ["Хойд хагаст", nf(A?.pN, 1), "%"], ["Сүүлийн цэгийн нягтшил", k >= 0 && W.land[k] ? nf(W.dens[k], 1) : "—", "хүн/км²"],
        ["Нууц цэг: таасан", `${st.qok} / ${st.qn}`]];
    },
    busy: () => false,
    snap: () => pack({ seed: st.seed, done: st.done, pts: st.pts, city: st.city, qn: st.qn, qok: st.qok, mq: st.mq, cts: st.cts, ans: st.ans }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seed = okS(s.seed) ? s.seed : st.seed; st.done = intIn(s.done, 0, 31, 0); st.cts = intIn(s.cts, 0, 63, 1);
      st.pts = (Array.isArray(s.pts) ? s.pts.slice(-12) : []).filter((p) => Array.isArray(p) && p.length >= 2).map((p) => [num(p[0], -90, 90, 0), num(p[1], -180, 180, 0)]);
      st.city = num(s.city, 0, 100, 0); st.qn = intIn(s.qn, 0, 1e5, 0); st.qok = Math.min(st.qn, intIn(s.qok, 0, 1e5, 0)); st.ans = oneOf(s.ans, [0, 50, 65, 80, 90], 0);
      const mq = intIn(s.mq, -1, W.N - 1, -1); st.mq = mq >= 0 && W.land[mq] ? mq : -1;
      const lp = st.pts[st.pts.length - 1]; if (lp) probe(lp[0], lp[1], true); else mP.visible = false; showQ(); measure();
    },
    dispose() {},
  };
};

/* ======================= dens — нягтшил, хороплет, MAUP ======================= */
const RN = 64, RCELL = 2, RA = RCELL * RCELL, CC5 = ["#ffffb2", "#fecc5c", "#fd8d3c", "#f03b20", "#bd0026"];
const RKN = { valley: "Голын хөндий", coast: "Далайн эрэг", hill: "Толгодтой тал" }, RKK = Object.keys(RKN);
const ZS = [4, 8, 16], ZSCH = { grid: "Тэгш өнцөгт тор", shift: "Тор (хагас нүдээр шилжүүлсэн)", vor: "Жигд бус (Вороной)" }, ZSK = Object.keys(ZSCH);
const CMN = { eq: "Тэнцүү завсар", quant: "Квантиль", jenks: "Байгалийн завсар (Женкс)", sd: "Стандарт хазайлт" }, CMK = Object.keys(CMN);
const RC = new Map();
// сургалтын муж: 64 × 64 нүд (2 км) — хөдөөгийн суурь нягт (өндөр, налуу) + хотууд (Ципфийн хэмжээ, гауссын тархалт), тариалангийн газар
function region(seed, kind) {
  const key = seed + "|" + kind; let r = RC.get(key); if (r) return r;
  const t = terrain(seed, { n: 65, kind }), g = { w: RN, h: RN, a: new Float32Array(RN * RN), cell: t.cell }; for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) g.a[j * RN + i] = t.a[j * 65 + i];
  const S = slope(g), s0 = gstats(g), R = rx(hash(seed, kind.length, 31)), N = RN * RN, dens = new Float32Array(N), arab = new Uint8Array(N), sea = new Uint8Array(N);
  const zmin = kind === "coast" ? 0 : s0.min, zr = (s0.max - zmin) || 1;
  for (let k = 0; k < N; k++) { const z = g.a[k]; if (kind === "coast" && z < 0) { sea[k] = 1; dens[k] = NaN; continue; } const zn = clamp((z - zmin) / zr, 0, 1), sl = S.a[k];
    dens[k] = 26 * Math.exp(-2.2 * zn) / (1 + (sl / 22) ** 2) * (0.55 + 0.9 * R()); arab[k] = sl < 14 && zn < 0.55 && R() < 0.85 ? 1 : 0; }
  const nt = 6 + R.int(0, 3), towns = [], P1 = 3.2e5 * (0.75 + 0.5 * R());
  for (let q = 0; q < nt; q++) { let bi = -1, bs = -1; for (let it = 0; it < 40; it++) { const i = R.int(3, RN - 4), j = R.int(3, RN - 4), k = j * RN + i; if (sea[k]) continue;
      const sc = (1 - clamp((g.a[k] - zmin) / zr, 0, 1)) * (S.a[k] < 6 ? 1 : 0.3) * (0.5 + R()) - towns.reduce((a, o) => a + (Math.hypot(o.i - i, o.j - j) < 7 ? 1 : 0), 0); if (sc > bs) { bs = sc; bi = k; } }
    if (bi < 0) continue; const p = P1 / Math.pow(q + 1, 1.05), rr = 0.9 + 0.55 * Math.log10(p / 1e4); towns.push({ i: bi % RN, j: Math.floor(bi / RN), p, r: rr }); }
  for (const o of towns) { const nrm = o.p / (TAU * o.r * o.r * RA), R3 = Math.ceil(o.r * 3.2);
    for (let j = Math.max(0, o.j - R3); j <= Math.min(RN - 1, o.j + R3); j++) for (let i = Math.max(0, o.i - R3); i <= Math.min(RN - 1, o.i + R3); i++) { const k = j * RN + i; if (sea[k]) continue;
      const v = nrm * Math.exp(-((i - o.i) ** 2 + (j - o.j) ** 2) / (2 * o.r * o.r)); dens[k] += v; if (v > 300) arab[k] = 0; } }
  let pop = 0, land = 0, ar = 0; for (let k = 0; k < N; k++) if (!sea[k]) { pop += dens[k] * RA; land += RA; if (arab[k]) ar += RA; }
  r = { g, S, dens, arab, sea, towns, pop, land, ar, kind }; RC.set(key, r); if (RC.size > 4) RC.delete(RC.keys().next().value); return r;
}
// бүсчлэл: zone id (−1 = далай), бүсийн хүн ам, талбай, нягт
function zoning(Rg, s, sch, seed) {
  const N = RN * RN, id = new Int16Array(N).fill(-1); let nz = 0;
  if (sch === "vor") { const R = rx(hash(seed, s, 77)), nc = (RN / s) ** 2, C = []; for (let q = 0; q < nc; q++) C.push([R() * RN, R() * RN]); nz = nc;
    for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) { let b = 0, bd = 1e9;
      for (let q = 0; q < nc; q++) { const d = (C[q][0] - i - 0.5) ** 2 + (C[q][1] - j - 0.5) ** 2; if (d < bd) { bd = d; b = q; } } id[j * RN + i] = b; } }
  else { const o = sch === "shift" ? s / 2 : 0, nx = Math.ceil((RN + o) / s); nz = nx * nx;
    for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) id[j * RN + i] = Math.floor((j + o) / s) * nx + Math.floor((i + o) / s); }
  const Z = Array.from({ length: nz }, () => ({ pop: 0, n: 0, ar: 0, ci: 0, cj: 0 }));
  for (let j = 0, k = 0; j < RN; j++) for (let i = 0; i < RN; i++, k++) { if (Rg.sea[k]) { id[k] = -1; continue; } const z = Z[id[k]]; z.pop += Rg.dens[k] * RA; z.n++; z.ci += i; z.cj += j; if (Rg.arab[k]) z.ar += RA; }
  const zs = []; Z.forEach((z, q) => { if (z.n) { z.area = z.n * RA; z.d = z.pop / z.area; z.ci /= z.n; z.cj /= z.n; z.q = q; zs.push(z); } });
  const ds = zs.map((z) => z.d), mean = sum(ds) / (ds.length || 1), sd = Math.sqrt(sum(ds.map((v) => (v - mean) ** 2)) / (ds.length || 1));
  return { id, Z, zs, s, sch, mx: Math.max(...ds), mn: Math.min(...ds), mean, cv: sd / (mean || 1) * 100 };
}
M.dens = (X, K, B, G) => {
  const SM = K.small, P = X.p, SZ = SM ? 6.0 : 6.2, AT = SM ? [0, 0, 0.6] : [-3.4, 0, 0];
  const st = { seed: seed0(), log: [], views: 0, phys: 0, ans: "", probe: null };
  let Rg = null, Zn = null, br = null, Tm = null, tKey = "", ov = document.createElement("canvas"); ov.width = ov.height = 256;
  const NPT = G.low ? 700 : 1500, dots = G.parts(NPT, { size: G.low ? 0.07 : 0.055, color: "#1e293b" }), cols = K.inst(K.boxGeo(), 300, { r: 0.55 });
  const bd = mkBoard(G, K, SM ? { w: 7.0, at: [0, 3.5, -2.8], tilt: -0.12, title: "Нягтшлын зураг" } : { w: 7.4, at: [3.8, 0, 0], tilt: -0.5, title: "Нягтшлын зураг" });
  const lbl = K.label("", [0, 0, 0], { cls: "hot" }); lbl.show(false);
  const cls = (d) => { if (!br) return 0; for (let q = 0; q < 5; q++) if (d <= br[q + 1]) return q; return 4; };
  function build() {
    Rg = region(st.seed, oneOf(P.kind, RKK, "valley")); const key = Rg.kind + "|" + st.seed;
    if (!Tm || key !== tKey) { Tm?.dispose(); tKey = key; Tm = G.terrain(Rg.g, { size: SZ, hx: 0.7, at: AT, sea: Rg.kind === "coast" ? 0 : null, color: () => [235, 235, 235],
      pick: (i, j) => { st.probe = [i, j]; probeLbl(); X.step(1); }, tag: "Сургалтын муж (128 × 128 км) — дарж нүд ба бүсийн нягтшлыг хэмжинэ" }); }
    zone();
  }
  function zone() { Zn = zoning(Rg, +P.zs || 8, oneOf(P.sch, ZSK, "grid"), st.seed); br = classify(Zn.zs.map((z) => z.d), 5, oneOf(P.cm, CMK, "quant")); paint(); }
  function paint() {
    const c = ov.getContext("2d"), px = 256 / RN, show = P.show || "choro", g = Rg.g, s0 = gstats(g), im = c.createImageData(256, 256), Dd = im.data;
    for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) { const k = j * RN + i, z = Zn.id[k]; let col;
      if (z < 0) col = [43, 108, 176]; else if (show === "choro") col = h2r(CC5[cls(Zn.Z[z].d)]);
      else { const u = clamp((g.a[k] - s0.min) / ((s0.max - s0.min) || 1), 0, 1); 
        col = Rg.arab[k] ? [lerp(196, 170, u), lerp(214, 180, u), lerp(140, 130, u)] : [lerp(150, 200, u), lerp(170, 185, u), lerp(120, 165, u)]; }
      for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) { const q = ((j * px + y) * 256 + i * px + x) * 4; Dd[q] = col[0]; Dd[q + 1] = col[1]; Dd[q + 2] = col[2]; Dd[q + 3] = 255; } }
    c.putImageData(im, 0, 0); c.strokeStyle = "rgba(15,23,42,.8)"; c.lineWidth = 1.2; c.beginPath();
    for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) { const k = j * RN + i, z = Zn.id[k];
      if (i < RN - 1 && Zn.id[k + 1] !== z) { c.moveTo((i + 1) * px, j * px); c.lineTo((i + 1) * px, (j + 1) * px); }
      if (j < RN - 1 && Zn.id[k + RN] !== z) { c.moveTo(i * px, (j + 1) * px); c.lineTo((i + 1) * px, (j + 1) * px); } }
    c.stroke(); for (const o of Rg.towns) { c.fillStyle = "#0f172a"; c.beginPath(); c.arc((o.i + 0.5) * px, (o.j + 0.5) * px, 2 + Math.log10(o.p / 1e4) * 1.5, 0, TAU); c.fill(); }
    Tm.overlay(ov); layDots(show === "dots"); layCols(show === "bars"); probeLbl(); draw(); chart();
  }
  function layDots(on) {
    if (!on) { for (let i = 0; i < NPT; i++) dots.hide(i); dots.flush(); return; }
    const ppd = Math.max(100, Math.ceil(Rg.pop / NPT / 100) * 100), R = rx(hash(st.seed, 5)); let acc = 0, n = 0; st.ppd = ppd;
    for (let k = 0; k < RN * RN && n < NPT; k++) { if (Rg.sea[k]) continue; acc += Rg.dens[k] * RA / ppd;
      while (acc >= 1 && n < NPT) { acc -= 1; const p = Tm.c2w((k % RN) + R() - 0.5, Math.floor(k / RN) + R() - 0.5, 0.03); dots.set(n++, p.x, p.y, p.z); } }
    for (let i = n; i < NPT; i++) dots.hide(i); dots.flush();
  }
  function layCols(on) {
    cols.clear(); if (!on) return; const cw = SZ / (RN - 1), mx = Zn.mx || 1;
    Zn.zs.slice(0, 300).forEach((z, q) => { const p = Tm.c2w(z.ci, z.cj, 0), wd = Math.sqrt(z.n) * cw * 0.5, hh = 0.04 + 2.2 * z.d / mx; cols.set(q, p.x, p.y, p.z, wd, hh, wd); cols.color(q, CC5[cls(z.d)]); });
  }
  function probeLbl() {
    if (!st.probe || !Tm) { lbl.show(false); return; } const [i, j] = st.probe, k = j * RN + i, z = Zn.id[k], p = Tm.c2w(i, j, 0.5);
    lbl.at([p.x, p.y, p.z]).set(z < 0 ? "Далай" : `Нүд ${nf(Rg.dens[k], 0)} · бүс ${nf(Zn.Z[z].d, 0)} хүн/км²`).show(true);
  }
  function draw() {
    const cty = P.brd === "cty";
    bd.draw(cty ? "Улсын арифметик ба физиологийн нягт (ойролцоо)" : `${ZSCH[Zn.sch]}, ${Zn.s * RCELL} км — ${CMN[oneOf(P.cm, CMK, "quant")]}`, (c, w, h) => {
      if (cty) { const rows = CN.map((q) => [q.name, q.pop * 1e3 / q.area, q.pop * 1e3 / (q.area * q.ar / 100)]).sort((a, b) => b[2] - a[2]), mx = rows[0][2], y0 = 66, rh = (h - 110) / rows.length;
        tx(c, "Улс", 20, y0, { s: 15, w: 800, c: "#334155" }); tx(c, "арифметик · физиологийн, хүн/км²", w - 20, y0, { s: 14, w: 700, c: "#64748b", a: "right" });
        rows.forEach(([n, a, f], q) => { const y = y0 + 22 + q * rh; tx(c, n, 20, y + rh / 2, { s: 15, w: 700, c: "#0f172a", max: 150 });
          c.fillStyle = "#94a3b8"; c.fillRect(180, y + 3, Math.max(2, a / mx * (w - 420)), rh * 0.35); c.fillStyle = "#16a34a"; c.fillRect(180, y + 5 + rh * 0.35, Math.max(2, f / mx * (w - 420)), rh * 0.35);
          tx(c, `${nfi(a)} · ${nfi(f)}`, w - 20, y + rh / 2, { s: 15, w: 700, c: "#334155", a: "right" }); }); return; }
      const mx0 = 20, my0 = 60, ms = Math.min(h - 110, 480); c.imageSmoothingEnabled = false; c.drawImage(ov, mx0, my0, ms, ms); c.imageSmoothingEnabled = true; c.strokeStyle = "#0f172a"; c.strokeRect(mx0, my0, ms, ms);
      const x1 = mx0 + ms + 26, ww = w - x1 - 16; tx(c, "Нягтшил, хүн/км²", x1, my0 + 8, { s: 16, w: 800, c: "#0f172a", max: ww });
      const cnt = [0, 0, 0, 0, 0]; for (const z of Zn.zs) cnt[cls(z.d)]++;
      for (let q = 0; q < 5; q++) { const y = my0 + 30 + q * 30; c.fillStyle = CC5[q]; c.fillRect(x1, y, 26, 22); c.strokeStyle = "#64748b"; c.strokeRect(x1, y, 26, 22);
        tx(c, `${nf(br[q], 0)} – ${nf(br[q + 1], 0)}  (${cnt[q]})`, x1 + 34, y + 11, { s: 15, w: 700, c: "#334155", max: ww - 34 }); }
      const yy = my0 + 196, ln = [["Хүн ам", big(Rg.pop / 1e6)], ["Хуурай газар", `${nfi(Rg.land)} км²`], ["Арифметик нягт", `${nf(Rg.pop / Rg.land, 1)} хүн/км²`],
        ["Физиологийн нягт", st.phys ? `${nf(Rg.pop / (Rg.ar || 1), 1)} хүн/км²` : "«Физиологийн нягт» дар"], ["Бүсийн тоо", String(Zn.zs.length)],
        ["Бүсийн нягт: их / бага", `${nf(Zn.mx, 0)} / ${nf(Zn.mn, 1)}`], ["Вариацын коэф.", `${nf(Zn.cv, 0)} %`]];
      ln.forEach(([a, b], q) => { tx(c, a, x1, yy + q * 30, { s: 14, w: 600, c: "#64748b", max: ww * 0.5 }); tx(c, b, w - 16, yy + q * 30, { s: 15, w: 800, c: "#0f172a", a: "right", max: ww * 0.55 }); });
      if (P.show === "dots") tx(c, `1 цэг = ${nfi(st.ppd || 0)} хүн`, x1, yy + ln.length * 30 + 4, { s: 14, w: 700, c: "#334155", max: ww });
    });
  }
  function chart() {
    const L0 = st.log.filter((r) => r[1] === "grid").sort((a, b) => a[0] - b[0]);
    X.plotSet(0, L0.map((r) => [r[0] * RCELL, r[3]])); X.plotSet(1, L0.map((r) => [r[0] * RCELL, r[4]])); X.plotSet(2, L0.map((r) => [r[0] * RCELL, r[6]]));
  }
  function score() {
    const L0 = st.log, sizes = new Set(L0.filter((r) => r[1] === "grid").map((r) => r[0])), bySz = {}; for (const r of L0) (bySz[r[0]] ||= new Set()).add(r[1]);
    const c1 = sizes.size >= 3, c2 = Object.values(bySz).some((s) => s.size >= 2), ms = new Set(L0.map((r) => r[2])), c3 = ms.has("eq") && ms.has("quant"), c4 = (st.views & 7) === 7, c5 = st.phys > 0;
    const best = CN.map((q) => [q.k, q.pop / (q.area * q.ar / 100)]).sort((a, b) => b[1] - a[1])[0][0], c6 = st.ans === best;
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 10 : 0) + (c6 ? 20 : 0), gl = L0.filter((r) => r[1] === "grid").sort((a, b) => a[0] - b[0]);
    const t1 = c1 ? ` — ${gl[0][0] * RCELL} км: их ${nf(gl[0][3], 0)}, ${gl[gl.length - 1][0] * RCELL} км: их ${nf(gl[gl.length - 1][3], 0)} хүн/км² (нэгж томрох тусам туйлын утга зөөлөрнө)` : "";
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэгжийн 3 хэмжээгээр хэмжсэн — масштабын нөлөө (25)${t1}<br>${ok(c2)} Нэг хэмжээнд өөр бүсчлэлээр хэмжсэн — бүсчлэлийн нөлөө (20)<br>` +
      `${ok(c3)} Тэнцүү завсар ба квантилийг харьцуулсан (15)<br>${ok(c4)} Хороплет, цэгэн зураг, 3D баганыг бүгдийг үзсэн (10)<br>${ok(c5)} Физиологийн нягтыг тооцсон (10)` +
      `${c5 ? ` — ${nf(Rg.pop / (Rg.ar || 1), 0)} хүн/км² (арифметик ${nf(Rg.pop / Rg.land, 0)})` : ""}<br>${ok(c6)} Физиологийн нягт хамгийн өндөр улсыг зөв сонгосон (20) — ${esc(cOf(best).name)}<br>` +
      "MAUP: нэгжийн хэмжээ (масштаб) ба хил (бүсчлэл) өөрчлөгдөхөд ижил өгөгдлөөс өөр нягт, өөр зураг гарна — дүгнэлтэд нэгжийг заавал заана.");
    X.step(5);
  }
  return {
    title: "Хүн амын нягтшил: хороплет, цэгэн зураг, 3D багана ба MAUP",
    goal: "Сургалтын мужийн хүн амын <b>нягтшил</b>-ыг (хүн/км²) өөр хэмжээ, өөр хилтэй нутаг дэвсгэрийн нэгжээр нэгтгэж, <b>хороплет, цэгэн зураг, 3D багана</b>-аар " +
      "дүрслэх; <b>тэнцүү завсар, квантиль, Женкс</b>-ийн ангиллаар зураг хэрхэн өөрчлөгдөхийг, нэгжийн хэмжээ ба бүсчлэлийн нөлөөг (<b>MAUP</b>) хэмжих; " +
      "<b>арифметик ба физиологийн нягт</b>-ыг тооцож улсуудыг харьцуулах.",
    kit: ["Сургалтын муж 64 × 64 нүд (2 км, seed)", "Нэгж: 8, 16, 32 км; тэгш өнцөгт, шилжүүлсэн, жигд бус бүсчлэл", "Ангиллын 4 арга (5 анги)", "Цэгэн зураг, 3D багана",
      "13 улсын тариалангийн газрын хувь (ойролцоо)"],
    theory: "<b>Арифметик нягт</b> = хүн ам / нийт талбай. <b>Физиологийн нягт</b> = хүн ам / тариалангийн талбай — газрын даац, хүнсний дарамтыг илүү харуулна " +
      "(Египет: арифметик ≈ 116, физиологийн ≈ 3 900 хүн/км²).<br><b>Хороплет</b> нь харьцаа (нягт, хувь)-г л харуулна — нийт тоог биш; <b>цэгэн зураг</b> (1 цэг = N хүн) " +
      "тархалтын байршлыг, <b>3D багана</b> — хэмжээг.<br><b>Ангилал:</b> тэнцүү завсар — ижил өргөн (хазайлттай өгөгдөлд ихэнх нэгж 1 ангид); квантиль — анги бүрт ижил тооны нэгж; " +
      "Женкс — анги доторх вариацыг багасгана.<br><b>MAUP</b> (өөрчлөгдөх нутаг дэвсгэрийн нэгжийн асуудал): масштабын нөлөө — нэгж томрох тусам ялгаа дундажлагдана; " +
      "бүсчлэлийн нөлөө — ижил хэмжээтэй ч хил өөр бол үр дүн өөр.",
    safety: "Компьютерийн ажил. Сургалтын муж нь зохиомол (seed) — бодит засаг захиргааны нэгж биш. Хороплетоор шийдвэр гаргахдаа нэгжийн хэмжээ, ангиллын аргыг " +
      "заавал бичиж, нийт тоог нягттай хольж бүү харьцуул.",
    steps: ["Мужийн хэлбэрийг сонгож, хороплетыг харна; гадарга дээр дарж нүд ба бүсийн нягтыг хэмжинэ.", "Нэгжийн хэмжээг 8 → 16 → 32 км болгож тус бүрд «Хэмжилт бүртгэх».",
      "Ижил хэмжээнд бүсчлэлийг (шилжүүлсэн, жигд бус) сольж бүртгэнэ.", "Ангиллын аргыг (тэнцүү завсар ↔ квантиль) сольж, дүрслэлийг (цэг, 3D багана) харьцуулна.",
      "«Физиологийн нягт», улсын самбараас физиологийн нягт хамгийн өндөр улсыг сонгоно.", "«Дүгнэлт» — оноо ба MAUP-ийн дүгнэлт."],
    params: [
      { k: "kind", n: "Мужийн хэлбэр", opts: RKK.map((k) => [k, RKN[k]]), v: "valley" },
      { k: "zs", n: "Нэгжийн хэмжээ", opts: ZS.map((s) => [s, `${s * RCELL} × ${s * RCELL} км`]), v: 8 },
      { k: "sch", n: "Бүсчлэл", opts: ZSK.map((k) => [k, ZSCH[k]]), v: "grid" },
      { k: "cm", n: "Ангиллын арга", opts: CMK.map((k) => [k, CMN[k]]), v: "quant" },
      { k: "show", n: "Дүрслэл", opts: [["choro", "Хороплет"], ["dots", "Цэгэн зураг"], ["bars", "3D багана"]], v: "choro" },
      { k: "brd", n: "Самбар", opts: [["map", "Мужийн зураг, үзүүлэлт"], ["cty", "Улсуудын нягт"]], v: "map" },
      { k: "ans", n: "Физиологийн нягт хамгийн өндөр улс", opts: [["", "— сонгоогүй"]].concat(COPT), v: "" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "phys", n: "Физиологийн нягт", icon: "search" }, { k: "new", n: "Шинэ муж", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Нэгжийн хэмжээ, км", y: "Нягтшил, хүн/км²", type: "both", series: [{ n: "Хамгийн их бүс", c: "#dc2626" }, { n: "Хамгийн бага бүс", c: "#2563eb" }, { n: "Вариацын коэф., %", c: "#64748b" }] },
    cols: ["Муж", "Бүсчлэл", "Нэгж, км", "Ангилал", "Бүс", "Их, хүн/км²", "Бага", "Вариац, %"],
    view: SM ? K.view({ w: 7.8, h: 9.6, target: [0, 3.7, 0], dir: [0, 0.42, 1] }) : K.view({ w: 16.6, h: 7.6, target: [0.2, 1.3, 0.2], dir: [0, 0.72, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.views = 1; st.phys = 0; st.ans = ""; st.probe = null; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind") { st.probe = null; build(); X.step(0); }
      else if (k === "zs" || k === "sch") { zone(); X.step(k === "zs" ? 1 : 2); }
      else if (k === "cm") { zone(); X.step(3); }
      else if (k === "show") { st.views |= { choro: 1, dots: 2, bars: 4 }[P.show] || 0; paint(); X.step(3); }
      else if (k === "brd") draw();
      else if (k === "ans") { st.ans = oneOf(P.ans, CK, ""); X.step(4); }
    },
    onAction(k) {
      if (k === "rec") { const cm = oneOf(P.cm, CMK, "quant"); X.row([RKN[Rg.kind], ZSCH[Zn.sch], Zn.s * RCELL, CMN[cm], Zn.zs.length, nf(Zn.mx, 0), nf(Zn.mn, 1), nf(Zn.cv, 0)]);
        st.log.push([Zn.s, Zn.sch, cm, +Zn.mx.toFixed(1), +Zn.mn.toFixed(2), Zn.zs.length, +Zn.cv.toFixed(1)]); if (st.log.length > 40) st.log.shift(); chart();
        X.note(`Бүртгэв: ${Zn.s * RCELL} км, ${ZSCH[Zn.sch]} — их ${nf(Zn.mx, 0)} хүн/км²`); X.step(1); }
      else if (k === "phys") { st.phys++; draw(); X.row([RKN[Rg.kind], "Физиологийн нягт", "—", "—", "—", nf(Rg.pop / (Rg.ar || 1), 1), nf(Rg.pop / Rg.land, 1), "—"]);
        X.note(`Тариалангийн газар ${nfi(Rg.ar)} км² (${nf(Rg.ar / Rg.land * 100, 0)} %) → ${nf(Rg.pop / (Rg.ar || 1), 0)} хүн/км²`); X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.probe = null; build(); X.note("Шинэ муж (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read() {
      const pr = st.probe, k = pr ? pr[1] * RN + pr[0] : -1, z = k >= 0 ? Zn.id[k] : -1;
      return [["Хүн ам", big(Rg.pop / 1e6)], ["Арифметик нягт", nf(Rg.pop / Rg.land, 1), "хүн/км²"], ["Физиологийн нягт", st.phys ? nf(Rg.pop / (Rg.ar || 1), 1) : "—", "хүн/км²"],
        ["Бүсийн тоо", String(Zn.zs.length)], ["Хамгийн их бүс", nf(Zn.mx, 0), "хүн/км²"], ["Хамгийн бага бүс", nf(Zn.mn, 1), "хүн/км²"], ["Вариацын коэф.", nf(Zn.cv, 0), "%"],
        ["Сонгосон нүд / бүс", z >= 0 ? `${nf(Rg.dens[k], 0)} / ${nf(Zn.Z[z].d, 0)}` : "—", "хүн/км²"]];
    },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, views: st.views, phys: st.phys, ans: st.ans, probe: st.probe }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 7).map((r) => [oneOf(r[0], ZS, 8), oneOf(r[1], ZSK, "grid"), oneOf(r[2], CMK, "quant"),
        num(r[3], 0, 1e6, 0), num(r[4], 0, 1e6, 0), Math.round(num(r[5], 0, 400, 0)), num(r[6], 0, 1e4, 0)]);
      st.views = intIn(s.views, 0, 7, 1); st.phys = intIn(s.phys, 0, 1e5, 0); st.ans = oneOf(s.ans, CK, "");
      st.probe = Array.isArray(s.probe) && s.probe.length === 2 ? [intIn(s.probe[0], 0, RN - 1, 0), intIn(s.probe[1], 0, RN - 1, 0)] : null;
      if (sd !== st.seed) { st.seed = sd; build(); } else paint();
    },
    dispose() { RC.clear(); },
  };
};

/* ======================= agesex — нас, хүйсийн бүтэц ======================= */
// жижиг бөмбөрцөг: эх газрыг энгийн өнгөөр (улсын тэмдэглэгээнд)
function miniGlobe(G, D, at, r, tag) {
  return G.globe({ r, at, tilt: 0, grid: false, tag, paint: (c, W, H) => { c.fillStyle = "#1e4f86"; c.fillRect(0, 0, W, H); c.fillStyle = "#d9cfae"; c.strokeStyle = "rgba(15,23,42,.5)"; c.lineWidth = W / 1400;
    for (const q of D.W.cont) for (const p of q.polys) { c.beginPath(); gpath(c, W, H, p); c.fill(); c.stroke(); } for (const s of D.W.isl) { c.beginPath(); gpath(c, W, H, s.poly); c.fill(); } } });
}
const MYS = "mys";
M.agesex = (X, K, B, G, D) => {
  const SM = K.small, P = X.p, PW = SM ? 1.25 : 1.6, PH = SM ? 3.0 : 3.4;
  const st = { seed: seed0(), log: [], mok: 0, mtry: 0, dans: "" };
  const pA = pyr3d(K, { at: SM ? [-1.85, 0, 0.9] : [-5.0, 0, 0.7], w: PW, h: PH }), pB = pyr3d(K, { at: SM ? [1.85, 0, 0.9] : [-1.3, 0, 0.7], w: PW, h: PH, mc: "#0d9488", fc: "#f59e0b" });
  const lA = K.label("", [0, 0, 0]), lB = K.label("", [0, 0, 0]);
  const Gb = SM ? null : miniGlobe(G, D, [-3.15, 4.75, -2.4], 0.95, "Бөмбөрцөг — харьцуулж буй улсууд"), aim = Gb ? facer(Gb, 0.6) : null;
  const mA = Gb ? Gb.marker(0, 0, "#3b82f6", 0.07) : null, mB = Gb ? Gb.marker(0, 0, "#f59e0b", 0.07) : null;
  if (!SM) { K.put(K.person({ c: "#3b82f6" }), -7.3, 0, 1.3, 0.4, 0.9); K.put(K.person({ c: "#ec4899", skin: "#d9a074" }), 1.0, 0, 1.3, -0.4, 0.85); }
  const bd = mkBoard(G, K, SM ? { w: 7.0, at: [0, 3.7, -2.6], tilt: -0.12, title: "Нас, хүйсийн үзүүлэлт" } : { w: 7.0, at: [4.1, 0, 0.3], tilt: -0.5, title: "Нас, хүйсийн үзүүлэлт" });
  let SA = null, SB = null;
  const mys = () => { const R = rx(hash(st.seed, 41, st.mtry)); return { c: CN[R.int(0, CN.length - 1)], y: [2000, 2010, 2015, 2025][R.int(0, 3)] }; };
  const yr = () => clamp(Math.round((+P.year || 2025) / 5) * 5, 1950, 2025);
  function upd() {
    const y = yr(), cA = cOf(P.a); SA = Object.assign(cstat(cA, y), { name: cA.name, k: cA.k, y });
    if (P.b === MYS) { const m = mys(); SB = Object.assign(cstat(m.c, m.y), { name: `Нууц улс (${m.y} он)`, k: MYS, y: m.y }); }
    else { const cB = cOf(P.b); SB = Object.assign(cstat(cB, y), { name: cB.name, k: cB.k, y }); }
    const pc = P.unit !== "abs", nA = pc ? tot(SA.H) : 1, nB = pc ? tot(SB.H) : 1, sc = (S, n) => ({ m: S.H.m.map((v) => v / n), f: S.H.f.map((v) => v / n) });
    const A2 = sc(SA, nA), B2 = sc(SB, nB), mx = pA.maxOf(A2, B2); pA.set(A2, null, mx); pB.set(B2, null, mx);
    const ta = pA.g.position, tb = pB.g.position; lA.at([ta.x, PH + 0.35, ta.z]).set(`${SA.name} · ${SA.y}`); lB.at([tb.x, PH + 0.35, tb.z]).set(SB.k === MYS ? SB.name : `${SB.name} · ${SB.y}`);
    if (Gb) { const cA2 = cOf(SA.k); mA.position.copy(Gb.ll(cA2.at[1], cA2.at[0], 1.03)); mB.visible = SB.k !== MYS;
      if (SB.k !== MYS) { const cB2 = cOf(SB.k); mB.position.copy(Gb.ll(cB2.at[1], cB2.at[0], 1.03)); aim.to((cA2.at[1] + cB2.at[1]) / 2, cA2.at[0]); } else aim.to(cA2.at[1], cA2.at[0]); }
    draw(); chart();
  }
  const ROWS = [["Нийт хүн ам", (S) => big(S.I.N)], ["0–14 нас", (S) => pct(S.I.ch)], ["15–64 нас", (S) => pct(S.I.wk)], ["65+ нас", (S) => pct(S.I.old)],
    ["Нийт ачааллын коэф.", (S) => nf(S.I.dep, 1)], ["Хүүхдийн ачаалал", (S) => nf(S.I.cdep, 1)], ["Ахмадын ачаалал", (S) => nf(S.I.odep, 1)], ["Хөгшрөлтийн индекс", (S) => nf(S.I.aidx, 0)],
    ["Хүйсийн харьцаа (нийт)", (S) => nf(S.I.sr, 1)], ["… 0–4 насанд", (S) => nf(S.I.sr0, 1)], ["… 65+ насанд", (S) => nf(S.I.sr65, 1)], ["Медиан нас", (S) => nf(S.I.med, 1)],
    ["Пирамидын хэлбэр", (S) => SHN[S.shape].split(" (")[0]]];
  function draw() {
    bd.draw("Нас, хүйсийн бүтцийн харьцуулалт", (c, w, h) => {
      const x0 = 20, y0 = 62, rh = (h - 112) / (ROWS.length + 1), cA = w * 0.56, cB = w - 20;
      tx(c, "Үзүүлэлт", x0, y0, { s: 15, w: 800, c: "#64748b" }); tx(c, SA.name, cA, y0, { s: 16, w: 800, c: "#1d4ed8", a: "right", max: w * 0.22 });
      tx(c, SB.name, cB, y0, { s: 16, w: 800, c: "#b45309", a: "right", max: w * 0.24 });
      ROWS.forEach(([n, f], q) => { const y = y0 + (q + 1) * rh; if (q % 2 === 0) { c.fillStyle = "#eef2f7"; c.fillRect(x0 - 6, y - rh / 2, w - 28, rh); }
        tx(c, n, x0, y, { s: 15, w: 600, c: "#334155", max: w * 0.33 }); tx(c, f(SA), cA, y, { s: 16, w: 800, c: "#0f172a", a: "right", max: w * 0.2 });
        tx(c, f(SB), cB, y, { s: 16, w: 800, c: "#0f172a", a: "right", max: w * 0.22 }); });
      tx(c, "Ачаалал = (0–14 + 65+) / (15–64) × 100 · Хүйсийн харьцаа = эрэгтэй / эмэгтэй × 100", x0, h - 34, { s: 13, w: 600, c: "#64748b", max: w - 40 });
    });
  }
  function chart() {
    const sr = (S) => S.H.m.map((v, a) => [a * 5 + 2.5, +(v / (S.H.f[a] || 1) * 100).toFixed(2)]).filter((p) => Number.isFinite(p[1]));
    X.chartCfg({ series: [{ n: SA.name, c: "#2563eb" }, { n: SB.name, c: "#d97706" }, { n: "Тэнцүү (100)", c: "#94a3b8" }] }); X.plotSet(0, sr(SA)); X.plotSet(1, sr(SB)); X.plotSet(2, [[0, 100], [87.5, 100]]);
  }
  function rec(S) { X.row([S.k === MYS ? "Нууц улс" : S.name, S.y, nf(S.I.ch, 1), nf(S.I.old, 1), nf(S.I.dep, 1), `${nf(S.I.cdep, 0)} / ${nf(S.I.odep, 0)}`, nf(S.I.sr65, 1), nf(S.I.med, 1),
    SHN[S.shape].split(" (")[0]]); if (S.k !== MYS) { st.log.push([S.k, S.y, +S.I.dep.toFixed(2), +S.I.sr0.toFixed(2), +S.I.med.toFixed(2)]); if (st.log.length > 40) st.log.shift(); } }
  function score() {
    const L0 = st.log, ks = new Set(L0.map((r) => r[0])), byK = {}; for (const r of L0) (byK[r[0]] ||= new Set()).add(r[1]);
    const c1 = ks.size >= 4, c2 = Object.values(byK).some((s) => s.size >= 2), c3 = st.mok > 0, c4 = L0.some((r) => r[3] >= 107), c5 = L0.some((r) => r[4] < 20) && L0.some((r) => r[4] > 40);
    const top = L0.length ? L0.reduce((a, b) => (b[2] > a[2] ? b : a)) : null, c6 = L0.length >= 3 && top && st.dans === top[0];
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 25 : 0) + (c4 ? 10 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${ks.size} улсын бүтцийг хэмжсэн (≥ 4, 20)<br>${ok(c2)} Нэг улсыг өөр онуудад харьцуулсан (15)<br>` +
      `${ok(c3)} Нууц улсыг үзүүлэлтээр нь таньсан (25) — ${st.mok}/${st.mtry} оролдлого<br>${ok(c4)} Төрөлтийн хүйсийн харьцаа өндөр (0–4 насанд ≥ 107) улсыг илрүүлсэн (10)<br>` +
      `${ok(c5)} Залуу (медиан < 20) ба хөгшин (> 40) хүн амыг хоёуланг нь хэмжсэн (15)<br>${ok(c6)} Бүртгэснээс ачаалал хамгийн их улсыг зөв сонгосон (15)` +
      `${top ? ` — ${esc(cOf(top[0]).name)} ${top[1]}: ${nf(top[2], 1)}` : ""}<br>Лавлах (ойролцоо): медиан нас Нигер ≈ ${cOf("ner").rf[0]}, Япон ≈ ${cOf("jpn").rf[0]}, Монгол ≈ ${cOf("mng").rf[0]}; ` +
      "байгалийн төрөлтийн хүйсийн харьцаа ≈ 105; 65+ насанд эмэгтэйчүүд олонх (эрэгтэйн наслалт богино).");
    X.step(5);
  }
  return {
    title: "Хүн амын нас, хүйсийн бүтэц: ачаалал, хүйсийн харьцаа, медиан нас",
    goal: "Хоёр улсын (эсвэл нууц улсын) <b>нас, хүйсийн бүтэц</b>-ийг 3D пирамидаар харьцуулж, <b>0–14, 15–64, 65+</b> насны хувь, <b>хамааралтай хүн амын (ачааллын) коэффициент</b> " +
      "(нийт, хүүхдийн, ахмадын), <b>хөгшрөлтийн индекс</b>, <b>хүйсийн харьцаа</b> (нийт, төрөлт, 65+), <b>медиан нас</b>-ыг хэмжих; 1950–2025 оны өөрчлөлтийг харж, " +
      "нууц улсыг үзүүлэлтээр нь таних.",
    kit: ["13 улсын нас-хүйсийн бүтэц (когорт-бүрэлдэхүүний сургалтын загвар)", "3D пирамид × 2", "Бөмбөрцөг (байршил)", "Үзүүлэлтийн самбар", "Хүйсийн харьцааны график"],
    theory: "<b>Ачааллын коэффициент</b> = (0–14 + 65+) / 15–64 × 100: хүүхдийн = 0–14 / 15–64 × 100, ахмадын = 65+ / 15–64 × 100. <b>Хөгшрөлтийн индекс</b> = 65+ / 0–14 × 100.<br>" +
      "<b>Хүйсийн харьцаа</b> = эрэгтэй / эмэгтэй × 100: төрөлтөд ≈ 105 (биологийн), насжих тусам буурна (эрэгтэйн нас баралт өндөр); ≥ 108 бол хүйс сонгох нөлөө " +
      "(Хятад, Энэтхэг), насанд хүрэгчдэд эрэгтэй шилжигчид их бол харьцаа өснө.<br><b>Медиан нас</b> — хүн амыг тэнцүү хоёр хуваах нас: < 20 залуу, 20–30 дунд, > 30 хөгширч буй.",
    safety: "Компьютерийн ажил. Улсын бүтэц нь ойролцоо TFR, наслалтын зангилаагаар үүсгэсэн СУРГАЛТЫН загвар — дайн, өлсгөлөн, шилжилтийн огцом үзэгдлийг агуулахгүй; " +
      "албан ёсны тооллого, хүн ам зүйн судалгааг орлохгүй.",
    steps: ["А ба Б улсыг сонгож, 3D пирамид ба самбарын үзүүлэлтийг харьцуулна.", "«Хэмжих» — хоёр улсын үзүүлэлтийг хүснэгтэд бүртгэнэ; 4-өөс олон улс хэмжинэ.",
      "Оны гулсуураар (1950 → 2025) нэг улсын бүтэц хэрхэн өөрчлөгдсөнийг бүртгэнэ.", "Б-д «Нууц улс» сонгож, А-г сольж харьцуулан «Таамаг»-аас улсыг сонгож «Таних».",
      "Ачаалал хамгийн их улсыг сонгоно.", "«Дүгнэлт» — оноо ба лавлах."],
    params: [
      { k: "a", n: "А улс", opts: COPT, v: "ner" },
      { k: "b", n: "Б улс", opts: COPT.concat([[MYS, "Нууц улс (seed)"]]), v: "jpn" },
      { k: "year", n: "Он", min: 1950, max: 2025, step: 5, v: 2025 },
      { k: "unit", n: "Пирамидын хуваарь", opts: [["pct", "Хувиар (улс бүр 100 %)"], ["abs", "Тоогоор (сая хүн)"]], v: "pct" },
      { k: "guess", n: "Таамаг: нууц улс", opts: [["", "— сонгоогүй"]].concat(COPT), v: "" },
      { k: "dmax", n: "Ачаалал хамгийн их (бүртгэснээс)", opts: [["", "— сонгоогүй"]].concat(COPT), v: "" },
    ],
    actions: [{ k: "rec", n: "Хэмжих", icon: "rec", pri: true }, { k: "test", n: "Таних", icon: "check" }, { k: "mys", n: "Шинэ нууц улс", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Нас", y: "Хүйсийн харьцаа (эр/эм × 100)", type: "line", series: [{ n: "А", c: "#2563eb" }, { n: "Б", c: "#d97706" }, { n: "Тэнцүү (100)", c: "#94a3b8" }] },
    cols: ["Улс", "Он", "0–14, %", "65+, %", "Ачаалал", "Хүүх./ахм.", "Хүйс 65+", "Медиан", "Хэлбэр"],
    view: SM ? K.view({ w: 7.8, h: 9.4, target: [0, 3.9, 0], dir: [0, 0.3, 1] }) : K.view({ w: 15.6, h: 7.4, target: [-0.4, 2.6, 0.2], dir: [0, 0.3, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.mok = st.mtry = 0; st.dans = ""; X.clearRows(); X.result(null); upd(); if (aim) aim.tick(0, true); },
    onParam(k) {
      if (k === "a" || k === "b" || k === "year" || k === "unit") { upd(); X.step(k === "year" ? 2 : k === "b" && P.b === MYS ? 3 : 0); }
      else if (k === "dmax") { st.dans = oneOf(P.dmax, CK, ""); X.step(4); }
    },
    onAction(k) {
      if (k === "rec") { rec(SA); rec(SB); X.note(`Бүртгэв: ${SA.name} ачаалал ${nf(SA.I.dep, 0)}, ${SB.name} ${nf(SB.I.dep, 0)}`); X.step(1); }
      else if (k === "test") { if (P.b !== MYS) { X.note("Б-д «Нууц улс» сонгоно уу", true); return; } if (!P.guess) { X.note("Таамгаа сонгоно уу", true); return; }
        const m = mys(), good = P.guess === m.c.k; if (good) { st.mok++; X.note(`Зөв! Нууц улс — ${m.c.name} (${m.y})`); } else X.note("Буруу — үзүүлэлтийг дахин харьцуулна уу", true); X.step(3); }
      else if (k === "mys") { st.mtry++; if (P.b !== MYS) X.setParam("b", MYS); upd(); X.note("Шинэ нууц улс"); }
      else if (k === "chk") score();
    },
    tick(dt) { if (aim) aim.tick(clamp(dt, 0, 0.05)); },
    read: () => [["А: ачааллын коэф.", nf(SA?.I.dep, 1)], ["А: медиан нас", nf(SA?.I.med, 1), "нас"], ["А: 65+ хүйсийн харьцаа", nf(SA?.I.sr65, 1)], ["Б: ачааллын коэф.", nf(SB?.I.dep, 1)],
      ["Б: медиан нас", nf(SB?.I.med, 1), "нас"], ["Б: 0–4 хүйсийн харьцаа", nf(SB?.I.sr0, 1)], ["Нууц улс таньсан", `${st.mok} / ${st.mtry}`]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, mok: st.mok, mtry: st.mtry, dans: st.dans }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seed = okS(s.seed) ? s.seed : st.seed; st.mtry = intIn(s.mtry, 0, 1e5, 0); st.mok = intIn(s.mok, 0, 1e5, 0); st.dans = oneOf(s.dans, CK, "");
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 5).map((r) => [oneOf(r[0], CK, "ner"), intIn(r[1], 1950, 2025, 2025),
        num(r[2], 0, 300, 0), num(r[3], 0, 200, 0), num(r[4], 0, 90, 0)]);
      upd();
    },
    dispose() {},
  };
};

/* ======================= growth — өсөлтийн загвар, хүн ам зүйн шилжилт ======================= */
// дэлхийн хүн ам, тэрбум (НҮБ-ын ойролцоо утга)
const WHY = [1950, 1955, 1960, 1965, 1970, 1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020, 2025];
const WHP = [2.5, 2.77, 3.02, 3.34, 3.7, 4.08, 4.44, 4.86, 5.33, 5.74, 6.15, 6.54, 6.99, 7.43, 7.84, 8.16];
const GY = Array.from({ length: 31 }, (_, i) => 1950 + 5 * i);
const STC = ["#64748b", "#ef4444", "#f59e0b", "#22c55e", "#3b82f6"];
M.growth = (X, K, B, G) => {
  const SM = K.small, P = X.p, NPP = G.low ? 48 : 80;
  const st = { seed: seed0(), log: [], stg: [], fitd: [] };
  const colI = K.inst(K.boxGeo(), GY.length, { r: 0.55 }), sp = SM ? 0.205 : 0.2, x0 = SM ? -3.1 : -6.9, z0 = SM ? 0.2 : 0.1, HMX = SM ? 2.9 : 3.2;
  const curve = K.trace(GY.length, "#0f172a", 0.025, { glow: false }), kPlane = K.mesh(K.boxGeo(), K.own("#a855f7", { op: 0.25 })); K.root.add(kPlane);
  const pgeo = K.sculpt("gppa-man", (s) => s.cyl(0.06, 0.085, 0.25, 0, 0, 0, "#ffffff").sph(0.065, 0, 0.33, 0, "#ffffff")).geometry, ppl = K.inst(pgeo, NPP, { r: 0.6 });
  const cur = K.mesh(K.boxGeo(), K.own("#0f172a", { op: 0.35 })); K.root.add(cur);
  const bd = mkBoard(G, K, SM ? { w: 7.0, at: [0, 3.6, -2.6], tilt: -0.12, title: "Хүн ам зүйн шилжилт" } : { w: 7.0, at: [4.1, 0, 0.3], tilt: -0.5, title: "Хүн ам зүйн шилжилт" });
  const lbl = K.label("", [0, 0, 0], { cls: "hot" });
  const src = () => (P.src === "world" ? null : cOf(P.src)), unit = () => (src() ? "сая" : "тэрбум");
  // эх сурвалжийн цуваа 1950–2025 ба шилжилтийн коэффициент (CBR, CDR)
  function data() { const c = src(); if (!c) return WHY.map((y, i) => [y, WHP[i]]); return hist(c).map((h) => [h.y, tot(h)]); }
  function vital() { const c = src(); if (!c) return []; const H = hist(c); return H.slice(1).map((h, i) => { const pm = (tot(H[i]) + tot(h)) / 2 || 1; return [h.y - 2.5, h.B / 5 / pm * 1000, h.D / 5 / pm * 1000]; }); }
  const reff = () => ((+P.r || 0) + (+P.mig || 0) / 10) / 100;
  function model(t) { const d = data(), P0 = d[0][1], r = reff(), dt = t - 1950; if (P.mdl === "exp") return P0 * Math.exp(r * dt);
    const Kc = (+P.K || 2) * d[d.length - 1][1]; return Kc / (1 + (Kc - P0) / P0 * Math.exp(-r * dt)); }
  const ty = () => clamp(Math.round((+P.t || 2025) / 5) * 5, 1950, 2100);
  function upd() {
    const d = data(), v = vital(), all = GY.map((y) => model(y)), dm = d[d.length - 1][1], mx = Math.min(Math.max(...all.filter(Number.isFinite), dm) * 1.05, dm * 2.6);
    const ht = (p) => 0.03 + HMX * clamp(p / mx, 0, 1.15);
    GY.forEach((y, i) => { const dv = y <= 2025 ? d[(y - 1950) / 5][1] : all[i], x = x0 + i * sp; colI.set(i, x, 0, z0, sp * 0.78, ht(dv), 0.5);
      let col = "#93c5fd"; if (y <= 2025) { const vv = v.find((q) => Math.abs(q[0] - (y - 2.5)) < 0.1); col = vv ? STC[stageOf(vv[1], vv[2]) - 1] : "#475569"; } colI.color(i, y === ty() ? "#0f172a" : col); });
    curve.set(GY.map((y, i) => [x0 + i * sp, ht(all[i]), z0 + 0.3]));
    const lg = P.mdl === "logi", Kc = (+P.K || 2) * d[d.length - 1][1]; kPlane.visible = lg; if (lg) { kPlane.position.set(x0 + (GY.length - 1) * sp / 2, ht(Kc), z0); kPlane.scale.set(GY.length * sp, 0.012, 0.9); }
    const yc = ty(), pc = yc <= 2025 ? d[(yc - 1950) / 5][1] : model(yc), n = Math.round(clamp(pc / mx, 0, 1) * NPP), cols = SM ? 16 : 20, R = rx(hash(st.seed, 9));
    for (let i = 0; i < NPP; i++) { if (i >= n) { ppl.hide(i); continue; } const cx = i % cols, cz = Math.floor(i / cols);
      ppl.set(i, x0 + 0.1 + cx * (SM ? 0.38 : 0.31), 0, z0 + 0.85 + cz * 0.34 + (cx % 2) * 0.05, 1.1, 1.1, 1.1, R() * 6);
      ppl.color(i, ["#2563eb", "#db2777", "#16a34a", "#f59e0b"][i % 4]); }
    const ic = (yc - 1950) / 5; cur.position.set(x0 + ic * sp, 0, z0); cur.scale.set(sp * 0.95, ht(pc) + 0.15, 0.62);
    lbl.at([x0 + ic * sp, ht(pc) + 0.45, z0]).set(`${yc}: ${nf(pc, 2)} ${unit()}`);
    X.plotSet(0, d); X.plotSet(1, GY.map((y, i) => [y, +all[i].toPrecision(5)]).filter((p) => Number.isFinite(p[1]))); draw();
  }
  function draw() {
    const c0 = src(), v = vital(), yc = Math.min(2025, ty()), vv = v.find((q) => Math.abs(q[0] - (yc - 2.5)) < 0.1) || v[v.length - 1];
    bd.draw(c0 ? `${c0.name}: төрөлт, нас баралт (загвар)` : "Хүн ам зүйн шилжилтийн загвар", (c, w, h) => {
      const x1 = 26, y1 = 70, pw = (c0 ? w * 0.5 : w - 60), ph = h - 160, X1 = (s) => x1 + s / 5 * pw, Y1 = (r) => y1 + ph - r / 50 * ph;
      for (let s = 0; s < 5; s++) { c.fillStyle = s % 2 ? "#f1f5f9" : "#e2e8f0"; c.fillRect(X1(s), y1, pw / 5, ph); tx(c, String(s + 1), X1(s + 0.5), y1 + 14, { s: 16, w: 800, c: STC[s], a: "center" }); }
      const cbr = (s) => (s < 2 ? 38 : s < 4 ? lerp(38, 12, (s - 2) / 2) : 10), cdr = (s) => (s < 1 ? 35 : s < 2.6 ? lerp(35, 10, (s - 1) / 1.6) : s < 4 ? lerp(10, 9, (s - 2.6) / 1.4) : lerp(9, 12, (s - 4)));
      c.fillStyle = "rgba(34,197,94,.25)"; c.beginPath(); for (let s = 0; s <= 5; s += 0.05) c.lineTo(X1(s), Y1(cbr(s))); for (let s = 5; s >= 0; s -= 0.05) c.lineTo(X1(s), Y1(cdr(s))); c.fill();
      for (const [f, col] of [[cbr, "#dc2626"], [cdr, "#1f2937"]]) { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); for (let s = 0; s <= 5; s += 0.05) c.lineTo(X1(s), Y1(f(s))); c.stroke(); }
      c.strokeStyle = "#2563eb"; c.lineWidth = 2.5; c.setLineDash([8, 6]); c.beginPath();
      for (let s = 0; s <= 5; s += 0.05) { const pp = 1 / (1 + Math.exp(-(s - 2.6) * 1.8)); c.lineTo(X1(s), y1 + ph - pp * ph * 0.9); } c.stroke(); c.setLineDash([]);
      tx(c, "CBR", X1(0.2), Y1(41), { s: 14, w: 800, c: "#dc2626" }); tx(c, "CDR", X1(0.2), Y1(31), { s: 14, w: 800, c: "#1f2937" }); tx(c, "хүн ам", X1(4.2), y1 + ph * 0.2, { s: 14, w: 800, c: "#2563eb" });
      tx(c, "‰", x1 - 4, y1 + 6, { s: 13, w: 700, c: "#64748b", a: "right" }); tx(c, "Үе шат: " + STN5.map((s) => s.split(" — ")[1]).join(" · "), x1, h - 58, { s: 13, w: 700, c: "#334155", max: w - 50 });
      if (vv && c0) { const ox = x1 + pw + 34, ow = w - ox - 18, sg = stageOf(vv[1], vv[2]); tx(c, `${Math.round(vv[0] + 2.5)} он орчим`, ox, y1 + 6, { s: 17, w: 800, c: "#0f172a", max: ow });
        [["CBR", nf(vv[1], 1) + " ‰"], ["CDR", nf(vv[2], 1) + " ‰"], ["Байгалийн өсөлт", nf((vv[1] - vv[2]) / 10, 2) + " %"], ["TFR", nf(rOf(c0, vv[0]).tfr, 2)], ["e0", nf(rOf(c0, vv[0]).e0, 1) + " нас"],
          ["Шилжилт", nf(c0.mig, 1) + " ‰"]].forEach(([a, b], q) => { tx(c, a, ox, y1 + 40 + q * 32, { s: 15, w: 600, c: "#64748b", max: ow * 0.5 });
            tx(c, b, w - 18, y1 + 40 + q * 32, { s: 16, w: 800, c: "#0f172a", a: "right" }); });
        const yy = y1 + 40 + 6 * 32 + 10; c.fillStyle = STC[sg - 1]; c.fillRect(ox, yy, ow, 6);
        tx(c, P.stg && st.stg.includes(c0.k) ? `Үе шат: ${STN5[sg - 1]}` : "Үе шатыг тодорхойлно уу", ox, yy + 24, { s: 14, w: 800, c: "#334155", max: ow });
        v.forEach((q) => { const s = stageOf(q[1], q[2]) - 0.5, xx = X1(clamp(s, 0, 5) + (q[0] - 1950) / 75 * 0.6 - 0.3); c.fillStyle = "#0f172a"; c.beginPath(); c.arc(xx, Y1(q[1]), 3, 0, TAU); c.fill(); }); }
    });
  }
  function fit() {
    const d = data(), t = d.map((p) => p[0] - 1950), y = d.map((p) => p[1]), n = d.length, ls = (xs, ys) => { const mx = sum(xs) / n, my = sum(ys) / n; let a = 0, b = 0;
      for (let i = 0; i < n; i++) { a += (xs[i] - mx) * (ys[i] - my); b += (xs[i] - mx) ** 2; } const s = a / (b || 1); return { s, i0: my - s * mx }; };
    let res;
    if (P.mdl === "exp") { const f = ls(t, y.map(Math.log)), r = f.s, P0 = Math.exp(f.i0); res = { r: r * 100, K: +P.K, rm: Math.sqrt(sum(t.map((tt, i) => (P0 * Math.exp(r * tt) - y[i]) ** 2)) / n) }; }
    else { let best = null; for (let m = 1.05; m <= 6; m += 0.05) { const Kc = m * y[n - 1], f = ls(t, y.map((v) => Math.log(Math.max(1e-6, Kc / v - 1)))), r = -f.s, A = (Kc - y[0]) / y[0];
        const e = Math.sqrt(sum(t.map((tt, i) => (Kc / (1 + A * Math.exp(-r * tt)) - y[i]) ** 2)) / n); if (r > 0 && (!best || e < best.rm)) best = { r: r * 100, K: m, rm: e }; } res = best || { r: 1, K: 2, rm: NaN }; }
    X.setParam("mig", 0); X.setParam("r", clamp(Math.round(res.r * 20) / 20, 0, 4)); if (P.mdl !== "exp") X.setParam("K", clamp(Math.round(res.K * 10) / 10, 1.1, 6)); upd();
    X.row([src()?.name || "Дэлхий", P.mdl === "exp" ? "Тохируулга: экспоненциал" : "Тохируулга: логистик", nf(res.r, 2), P.mdl === "exp" ? "—" : nf(res.K, 1) + "×", `RMSE ${nf(res.rm, 3)}`, "—", "—"]);
    const key = (P.src || "world") + "|" + P.mdl; if (!st.fitd.includes(key)) st.fitd.push(key); if (st.fitd.length > 30) st.fitd.shift();
    X.note(`r = ${nf(res.r, 2)} %/жил${P.mdl === "exp" ? "" : `, K = ${nf(res.K, 1)} × одоогийн`}; RMSE ${nf(res.rm, 3)} ${unit()}`); X.step(1);
  }
  function dbl() {
    const y0 = ty(), p0 = model(y0), r = reff() * 100; let td = NaN; for (let dt = 0.1; dt <= 400; dt += 0.1) if (model(y0 + dt) >= 2 * p0) { td = dt; break; }
    const rule = r > 0 ? 70 / r : NaN, err = Number.isFinite(td) && Number.isFinite(rule) ? (rule / td - 1) * 100 : NaN;
    X.row([src()?.name || "Дэлхий", P.mdl === "exp" ? "Экспоненциал" : "Логистик", nf(r, 2), P.mdl === "exp" ? "—" : nf(+P.K, 1) + "×", Number.isFinite(td) ? nf(td, 1) + " жил" : "∞", nf(rule, 1), nf(err, 1)]);
    st.log.push([P.mdl === "exp" ? 1 : 0, +r.toFixed(3), Number.isFinite(td) ? +td.toFixed(2) : -1, +(+P.mig || 0).toFixed(1), p0 > ((+P.K || 2) * data()[15][1]) / 2 ? 1 : 0]); if (st.log.length > 40) st.log.shift();
    X.note(Number.isFinite(td) ? `Хоёр дахин өсөх хугацаа ${nf(td, 1)} жил; 70/r = ${nf(rule, 1)} жил` : "Хоёр дахин өсөхгүй — даацын хязгаар (K)-д ойртсон", !Number.isFinite(td)); X.step(2);
  }
  function score() {
    const L0 = st.log, rs = new Set(L0.filter((q) => q[0] === 1 && q[2] > 0 && Math.abs((70 / q[1]) / q[2] - 1) < 0.05).map((q) => q[1])), md = new Set(st.fitd.map((k) => k.split("|")[1]));
    const c1 = md.has("exp") && md.has("logi"), c2 = rs.size >= 2, c3 = st.stg.length >= 2, c4 = L0.some((q) => q[3] !== 0), c5 = L0.some((q) => q[0] === 0 && q[4]), sr = new Set(st.fitd.map((k) => k.split("|")[0]));
    const c6 = sr.has("world") && sr.size >= 2, sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 25 : 0) + (c4 ? 10 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Экспоненциал ба логистик загварыг тохируулсан (20)<br>${ok(c2)} ${rs.size} өөр r-д давхарлах хугацааг 70/r-тэй харьцуулсан (≥ 2, ±5 %, 20)<br>` +
      `${ok(c3)} ${st.stg.length} улсын шилжилтийн үе шатыг зөв тодорхойлсон (≥ 2, 25)<br>${ok(c4)} Цэвэр шилжилтийн нөлөөг туршсан (10)<br>${ok(c5)} Логистик өсөлт K/2-оос хойш удаашрахыг хэмжсэн (10)<br>` +
      `${ok(c6)} Дэлхий ба улсыг хоёуланг нь тохируулсан (15)<br>Лавлах: T<sub>2</sub> = ln 2 / r ≈ 69.3 / r(%) — «70-ын дүрэм»; дэлхийн өсөлт 1960-аад онд ≈ 2.1 %/жил (T<sub>2</sub> ≈ 33 жил), ` +
      "одоо ≈ 0.9 % (≈ 78 жил); НҮБ-ын дунд хувилбар — 2080-аад онд ≈ 10.3 тэрбумд оргилно (ойролцоо).");
    X.step(5);
  }
  return {
    title: "Хүн амын өсөлт: экспоненциал, логистик загвар ба хүн ам зүйн шилжилт",
    goal: "Дэлхий ба улсын хүн амын 1950–2025 оны цуваанд <b>экспоненциал</b> ба <b>логистик</b> загвар тохируулж (r, даац K), <b>хоёр дахин өсөх хугацаа</b>-г загвараас хэмжин " +
      "<b>70/r</b> дүрэмтэй харьцуулах; байгалийн өсөлт ба <b>цэвэр шилжилт</b>-ийн нөлөөг турших; төрөлт, нас баралтын коэффициентоор улсын <b>хүн ам зүйн шилжилтийн үе шат</b>-ыг тодорхойлох.",
    kit: ["Дэлхийн хүн ам 1950–2025 (НҮБ, ойролцоо)", "13 улсын загварын цуваа", "3D хүн амын цамхаг (5 жил тутам), хүний дүрс", "Шилжилтийн 5 үе шатын бүдүүвч", "OLS тохируулга"],
    theory: "<b>Экспоненциал:</b> P(t) = P<sub>0</sub>·e<sup>rt</sup>, r = (төрөлт − нас баралт + цэвэр шилжилт)/хүн ам. <b>Давхарлах хугацаа</b> T<sub>2</sub> = ln 2 / r ≈ 70 / r(%).<br>" +
      "<b>Логистик:</b> P(t) = K / (1 + ((K − P<sub>0</sub>)/P<sub>0</sub>)·e<sup>−rt</sup>) — өсөлт K/2 үед хамгийн хурдан, дараа нь даац K-д ойртож удаашрана.<br>" +
      "<b>Хүн ам зүйн шилжилт:</b> 1 — төрөлт, нас баралт өндөр (өсөлт бага); 2 — нас баралт буурч өсөлт хурдсана; 3 — төрөлт буурна; 4 — хоёул бага, өсөлт тогтворжино; " +
      "5 — төрөлт нас баралтаас доош (хүн ам цөөрнө).",
    safety: "Компьютерийн ажил. Загвар нь хялбарчилсан — бодит өсөлт нийгэм, эдийн засаг, бодлогоос хамаарна; урт хугацааны экспоненциал таамаг бодит бус. " +
      "Улсын цуваа нь сургалтын загвар (ойролцоо).",
    steps: ["Эх сурвалж (дэлхий/улс), загварыг сонгож цамхаг, графикийг харна.", "«Тохируулах» — экспоненциал ба логистикийн r, K-г OLS-оор олно.",
      "Оны заагчаар цэг сонгож «Давхарлах хугацаа» — 70/r-тэй харьцуулна; r-г өөрчилж давтана.", "Цэвэр шилжилтийг өөрчилж нөлөөг бүртгэнэ.",
      "Улсын CBR, CDR-ээр шилжилтийн үе шатыг сонгож «Үе шат шалгах».", "«Дүгнэлт» — оноо."],
    params: [
      { k: "src", n: "Эх сурвалж", opts: [["world", "Дэлхий (НҮБ, ойролцоо)"]].concat(COPT), v: "world" },
      { k: "mdl", n: "Загвар", opts: [["exp", "Экспоненциал"], ["logi", "Логистик"]], v: "exp" },
      { k: "r", n: "Өсөлтийн хурд r", u: "%/жил", min: 0, max: 4, step: 0.05, v: 1.7 },
      { k: "K", n: "Даац K (2025 оны × )", u: "×", min: 1.1, max: 6, step: 0.1, v: 1.6 },
      { k: "mig", n: "Цэвэр шилжилт", u: "‰/жил", min: -10, max: 10, step: 0.5, v: 0 },
      { k: "t", n: "Он (заагч)", min: 1950, max: 2100, step: 5, v: 2025 },
      { k: "stg", n: "Улсын шилжилтийн үе шат (заагчийн онд)", opts: [[0, "— сонгоогүй"]].concat(STN5.map((s, q) => [q + 1, s])), v: 0 },
    ],
    actions: [{ k: "fit", n: "Тохируулах", icon: "play", pri: true }, { k: "dbl", n: "Давхарлах хугацаа", icon: "rec" }, { k: "stage", n: "Үе шат шалгах", icon: "check" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "Хүн ам", type: "both", series: [{ n: "Өгөгдөл", c: "#0f172a" }, { n: "Загвар", c: "#dc2626" }] },
    cols: ["Эх сурвалж", "Загвар", "r, %", "K", "T₂ / RMSE", "70/r", "Зөрүү, %"],
    view: SM ? K.view({ w: 7.8, h: 9.4, target: [0, 3.8, 0], dir: [0, 0.32, 1] }) : K.view({ w: 15.6, h: 7.2, target: [-0.5, 2.3, 0.4], dir: [0, 0.36, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.stg = []; st.fitd = []; X.clearRows(); X.result(null); X.chartCfg({ y: `Хүн ам, ${unit()}` }); upd(); },
    onParam(k) {
      if (k === "src") { X.chartCfg({ y: `Хүн ам, ${unit()}` }); upd(); X.step(0); }
      else if (k === "stg") draw();
      else { upd(); if (k === "mig") X.step(3); else if (k === "t") X.step(2); }
    },
    onAction(k) {
      if (k === "fit") fit();
      else if (k === "dbl") dbl();
      else if (k === "stage") { const c0 = src(); if (!c0) { X.note("Улс сонгоно уу (дэлхийн цуваанд CBR, CDR-ийн загвар байхгүй)", true); return; } if (!(+P.stg > 0)) { X.note("Үе шатаа сонгоно уу", true); return; }
        const v = vital(), yc = Math.min(2025, ty()), vv = v.find((q) => Math.abs(q[0] - (yc - 2.5)) < 0.1) || v[v.length - 1], sg = stageOf(vv[1], vv[2]), good = +P.stg === sg;
        if (good && !st.stg.includes(c0.k)) st.stg.push(c0.k); X.note(good ? `Зөв: ${STN5[sg - 1]}` : `Буруу — CBR ${nf(vv[1], 1)}, CDR ${nf(vv[2], 1)} ‰-ийг дахин харна уу`, !good); draw(); X.step(4); }
      else if (k === "chk") score();
    },
    read() {
      const yc = ty(), d = data(), pc = yc <= 2025 ? d[(yc - 1950) / 5][1] : model(yc), r = reff() * 100;
      return [["Он", String(yc)], ["Хүн ам", nf(pc, 3), unit()], ["Загварын хүн ам", nf(model(yc), 3), unit()], ["Үйлчлэх r (шилжилттэй)", nf(r, 2), "%/жил"],
        ["70/r", r > 0 ? nf(70 / r, 1) : "∞", "жил"], ["Тохируулга", String(st.fitd.length)], ["Үе шат зөв", String(st.stg.length)]];
    },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, stg: st.stg, fitd: st.fitd }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seed = okS(s.seed) ? s.seed : st.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 5)
        .map((r) => [r[0] ? 1 : 0, num(r[1], -10, 10, 0), num(r[2], -1, 1e4, -1), num(r[3], -10, 10, 0), r[4] ? 1 : 0]);
      st.stg = (Array.isArray(s.stg) ? s.stg.slice(0, 13) : []).filter((k) => CK.includes(k));
      st.fitd = (Array.isArray(s.fitd) ? s.fitd.slice(-30) : []).filter((k) => typeof k === "string" && /^(world|[a-z]{3})\|(exp|logi)$/.test(k));
      X.chartCfg({ y: `Хүн ам, ${unit()}` }); upd();
    },
    dispose() {},
  };
};

/* ======================= vital — төрөлт, нас баралт, тосгоны бүртгэл ======================= */
// ДЭМБ-ын дэлхийн стандарт хүн ам (100 000-д), 0–4 … 85+
const WHO = [8860, 8690, 8600, 8470, 8220, 7930, 7610, 7150, 6590, 6040, 5370, 4550, 3720, 2960, 2210, 1520, 910, 635];
const VIN = { cbr: ["Төрөлтийн коэф. (CBR)", "‰"], cdr: ["Нас баралтын коэф. (CDR)", "‰"], imr: ["Нялхсын эндэгдэл (IMR)", "‰"], tfr: ["Нийт төрөлтийн коэф. (TFR)", "хүүхэд"],
  e0: ["Дундаж наслалт (e0)", "нас"], nir: ["Байгалийн өсөлт", "‰"] };
const VIK = Object.keys(VIN), VSZ = [500, 2000, 10000, 50000];
const vval = (R, k) => (k === "cbr" ? R.cbr : k === "cdr" ? R.cdr : k === "imr" ? R.imr : k === "tfr" ? R.tfr : k === "e0" ? (R.e0m + R.e0f) / 2 : R.nir);
const asdr = (S) => { const lm = ltab(S.r.e0 - S.r.gap / 2), lf = ltab(S.r.e0 + S.r.gap / 2); let s = 0; for (let a = 0; a < AG; a++) { const n = S.H.m[a] + S.H.f[a];
  s += WHO[a] * (n > 0 ? (lm.m[a] * S.H.m[a] + lf.m[a] * S.H.f[a]) / n : (lm.m[a] + lf.m[a]) / 2); } return s / sum(WHO) * 1000; };
M.vital = (X, K, B, G, D) => {
  const SM = K.small, P = X.p, VX = SM ? 0 : -3.9, VZ = SM ? 0.9 : 0.4, VW = SM ? 6.6 : 6.2, VD = SM ? 4.4 : 5.0;
  const st = { seed: seed0(), nat: [], vil: null, vlog: [], std: [], ans: "", run: 0 };
  K.put(K.plate(VW, VD, "#c8d6a4", { h: 0.06 }), VX, 0, VZ);
  const RL = rx(4711), lots = []; for (let q = 0; q < 56; q++) { let x, z, tries = 0; do { x = VX + (RL() - 0.5) * (VW - 0.6); z = VZ + (RL() - 0.5) * (VD - 0.6); tries++; }
    while (Math.hypot(x - VX, z - VZ) < 0.9 && tries < 20);
    lots.push({ x, z, w: 0.3 + RL() * 0.14, d: 0.28 + RL() * 0.12, h: 0.22 + RL() * 0.2, c: ["#f8ead2", "#cbd5e1", "#fcd34d", "#fca5a5", "#a7f3d0"][q % 5] }); }
  G.city(lots); const reg = K.put(K.building({ floors: 3, c: "#cbd5e1" }), VX, 0.06, VZ, 0, 0.7); X.tag(reg.g || reg, "Иргэний бүртгэлийн газар — төрөлт, нас баралтыг бүртгэнэ");
  const NE = 60, ev = G.parts(NE, { size: SM ? 0.16 : 0.13, add: true }), evs = []; for (let i = 0; i < NE; i++) ev.hide(i); ev.flush();
  const lbl = K.label("", [VX, 1.6, VZ], { cls: "hot" }); lbl.show(false);
  const bd = mkBoard(G, K, SM ? { w: 7.0, at: [0, 3.3, -2.6], tilt: -0.12, title: "Төрөлт, нас баралтын газарзүй" } : { w: 7.2, at: [3.9, 0, 0.3], tilt: -0.5, title: "Төрөлт, нас баралтын газарзүй" });
  let S = null, anim = null;
  const yr = () => clamp(Math.round((+P.year || 2025) / 5) * 5, 1950, 2025);
  function upd() { const c = cOf(P.cty); S = Object.assign(cstat(c, yr()), { c, y: yr() }); draw(); chart(); }
  function draw() {
    const ik = oneOf(P.ind, VIK, "cbr"), y = yr(), vals = CN.map((q) => vval(cstat(q, y).R, ik)), vmx = Math.max(...vals.map(Math.abs), 1e-6);
    bd.draw(`${VIN[ik][0]}, ${y} он`, (c, w, h) => {
      const Mp = map2d(c, { x: 10, y: 52, w: w * 0.64, h: h * 0.56, bbox: [-170, -56, 180, 78], pad: 4 }); Mp.bg("#cfe6f5"); for (const q of D.W.cont) for (const p of q.polys) Mp.poly(p, "#efe7cf", "#94a3b8", 1);
      CN.forEach((q, i) => { const v = vals[i], col = ik === "nir" && v < 0 ? "#2563eb" : ik === "e0" ? "#16a34a" : "#dc2626"; Mp.sym(q.at, Math.abs(v), vmx, 26, q.k === S.c.k ? "#f59e0b" : col);
        Mp.text(q.at, nf(v, ik === "tfr" ? 1 : 0), { size: 13, dy: -Math.sqrt(Math.abs(v) / vmx) * 26 - 9, color: "#0f172a" }); });
      Mp.frame("#334155", 1.5);
      const ox = w * 0.66 + 12, ow = w - ox - 14, R = S.R; tx(c, S.c.name, ox, 70, { s: 18, w: 800, c: "#0f172a", max: ow });
      [["CBR", nf(R.cbr, 1) + " ‰"], ["CDR", nf(R.cdr, 1) + " ‰"], ["Байгалийн өсөлт", nf(R.nir / 10, 2) + " %"], ["IMR", nf(R.imr, 1) + " ‰"], ["TFR", nf(R.tfr, 2)],
        ["e0 эр / эм", `${nf(R.e0m, 1)} / ${nf(R.e0f, 1)}`], ["Стандарт. CDR", st.std.some((q) => q[0] === S.c.k && q[1] === y) ? nf(asdr(S), 1) + " ‰" : "—"], ["Үе шат", STN5[S.stage - 1].split(" — ")[0]]]
        .forEach(([a, b], q) => { tx(c, a, ox, 104 + q * 32, { s: 14, w: 600, c: "#64748b", max: ow * 0.5 }); tx(c, b, w - 14, 104 + q * 32, { s: 16, w: 800, c: "#0f172a", a: "right", max: ow * 0.5 }); });
      const vy = h * 0.56 + 70, V = st.vil; tx(c, "Тосгоны 1 жилийн бүртгэл", 16, vy, { s: 17, w: 800, c: "#0f172a" });
      if (!V) tx(c, "«Тосгоны бүртгэл» дарж жилийн төрөлт, нас баралтыг тоолно", 16, vy + 30, { s: 14, w: 600, c: "#64748b", max: w * 0.62 });
      else { const sh = anim ? clamp(anim.t / anim.T, 0, 1) : 1, b = Math.round(V.b * sh), d0 = Math.round(V.d * sh), i0 = Math.round(V.i0 * sh);
        tx(c, `${cOf(V.k).name}, ${nfi(V.n)} хүн · төрөлт ${b} · нас баралт ${d0} · нялх ${i0}`, 16, vy + 30, { s: 15, w: 700, c: "#334155", max: w * 0.64 });
        if (!anim) tx(c, `CBR ${nf(V.b / V.n * 1000, 1)} · CDR ${nf(V.d / V.n * 1000, 1)} · IMR ${V.b ? nf(V.i0 / V.b * 1000, 0) : "—"} ‰ (улс: ${nf(V.cbr, 1)} / ${nf(V.cdr, 1)} / ${nf(V.imr, 0)})`, 16, vy + 60,
          { s: 15, w: 800, c: "#0f172a", max: w * 0.64 }); }
    });
  }
  function chart() {
    const y = yr(); X.plotSet(0, st.nat.map((r) => [r[2], r[3]])); X.plotSet(1, [[0, 0], [40, 40]]); X.plotSet(2, [[+S.R.cbr.toFixed(2), +S.R.cdr.toFixed(2)]]);
    X.chartCfg({ x: `CBR, ‰ (${y})`, xr: [0, 60], yr: [0, 40] });
  }
  function village() {
    const n = +P.vn || 2000, R = rx(hash(st.seed, n, S.y, CK.indexOf(S.c.k), st.run++)), N0 = tot(S.H), lm = ltab(S.r.e0 - S.r.gap / 2), lf = ltab(S.r.e0 + S.r.gap / 2); let b = 0, d = 0;
    for (let a = 0; a < AG; a++) { const nm = Math.round(n * S.H.m[a] / N0), nfm = Math.round(n * S.H.f[a] / N0); d += R.pois(lm.m[a] * nm) + R.pois(lf.m[a] * nfm);
      if (a >= 3 && a < 10) b += R.pois(S.r.tfr * FS[a - 3] / 5 * nfm); }
    const q0 = S.R.imr / 1000, i0 = R.binom(b, q0); st.vil = { k: S.c.k, y: S.y, n, b, d, i0, cbr: +S.R.cbr.toFixed(2), cdr: +S.R.cdr.toFixed(2), imr: +S.R.imr.toFixed(1) };
    st.vlog.push([S.c.k, n, +(b / n * 1000).toFixed(2), +(d / n * 1000).toFixed(2), st.vil.cbr, st.vil.cdr]); if (st.vlog.length > 40) st.vlog.shift();
    X.row([`${S.c.name} — тосгон`, S.y, nfi(n), `${b} / ${d} / ${i0}`, nf(b / n * 1000, 1), nf(d / n * 1000, 1), b ? nf(i0 / b * 1000, 0) : "—", nf((b - d) / n * 1000, 1)]);
    // хөдөлгөөн: төрөлт — ногоон (байшингаас бүртгэл рүү), нас баралт — саарал
    evs.length = 0; const nb = Math.min(30, b), nd = Math.min(30, d), RV = rx(hash(st.seed, 3, st.run));
    for (let i = 0; i < nb + nd; i++) { const L0 = lots[RV.int(0, lots.length - 1)]; evs.push({ x: L0.x, z: L0.z, y: L0.h + 0.1, t0: RV() * 2.4, bth: i < nb }); ev.col(i, i < nb ? "#4ade80" : "#94a3b8"); }
    for (let i = nb + nd; i < NE; i++) ev.hide(i); ev.flush(); anim = { t: 0, T: 3.2 }; lbl.show(true); draw();
    X.note(`${nfi(n)} хүнтэй тосгон: ${b} төрөлт, ${d} нас баралт, ${i0} нялхсын эндэгдэл`); X.step(2);
  }
  function score() {
    const ks = new Set(st.nat.map((r) => r[0])), szs = new Set(st.vlog.map((r) => r[1])), bigv = st.vlog.filter((r) => r[1] >= 10000);
    const c1 = ks.size >= 4, c2 = szs.size >= 2, c3 = bigv.some((r) => Math.abs(r[2] / (r[4] || 1) - 1) < 0.15 && Math.abs(r[3] / (r[5] || 1) - 1) < 0.2), sk = new Set(st.std.map((q) => q[0]));
    const c4 = sk.size >= 2, c5 = st.ans === "age", byK = {}; for (const r of st.nat) (byK[r[0]] ||= new Set()).add(r[1]); const c6 = Object.values(byK).some((s) => s.size >= 2);
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0), J = cstat(cOf("jpn"), 2025), Nn = cstat(cOf("ner"), 2025);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${ks.size} улсын коэффициентыг хэмжсэн (≥ 4, 20)<br>${ok(c2)} Тосгоны бүртгэлийг ${szs.size} хэмжээгээр хийсэн — жижиг түүврийн хэлбэлзэл (≥ 2, 20)<br>` +
      `${ok(c3)} Том тосгон (≥ 10 000)-ы бүдүүн коэффициент улсынхтай ойр (±15–20 %, 15)<br>${ok(c4)} ${sk.size} улсын стандартчилсан нас баралтыг тооцсон (≥ 2, 20)<br>` +
      `${ok(c5)} Японы CDR өндөр байгаагийн шалтгааныг зөв тайлбарласан (15) — Япон: CDR ${nf(J.R.cdr, 1)}, стандарт ${nf(asdr(J), 1)}; Нигер: CDR ${nf(Nn.R.cdr, 1)}, стандарт ${nf(asdr(Nn), 1)} ‰<br>` +
      `${ok(c6)} Нэг улсыг өөр онд харьцуулсан (10)<br>Лавлах (ойролцоо, 2023): Нигер CBR ≈ ${cOf("ner").rf[1]}, Япон CDR ≈ ${cOf("jpn").rf[2]}, Монгол IMR ≈ ${cOf("mng").rf[3]} ‰; ` +
      "орлуулах төрөлт TFR ≈ 2.1; IMR-ийн 95 % итгэлийн муж жижиг тосгонд маш өргөн.");
    X.step(5);
  }
  return {
    title: "Төрөлт, нас баралтын газарзүй: CBR, CDR, IMR, TFR, наслалт",
    goal: "Улсуудын <b>төрөлтийн (CBR), нас баралтын (CDR) коэффициент</b>, <b>нялхсын эндэгдэл (IMR)</b>, <b>нийт төрөлтийн коэффициент (TFR)</b>, <b>дундаж наслалт</b>, " +
      "<b>байгалийн өсөлт</b>-ийг газрын зураг ба CBR–CDR диаграммаар харьцуулах; тосгоны 1 жилийн бүртгэлээс коэффициентыг тоолж түүврийн хэлбэлзлийг мэдрэх; " +
      "<b>бүдүүн ба насаар стандартчилсан</b> нас баралтыг харьцуулж насны бүтцийн нөлөөг тайлбарлах.",
    kit: ["13 улсын хүн ам зүйн сургалтын загвар (1950–2025)", "Тосгоны 3D загвар, иргэний бүртгэл", "Пуассоны санамсаргүй үзэгдэл (seed)", "ДЭМБ-ын дэлхийн стандарт хүн ам",
      "Пропорциональ тэмдэгтэй дэлхийн зураг"],
    theory: "<b>CBR</b> = жилийн төрөлт / дундаж хүн ам × 1000; <b>CDR</b> = нас баралт / хүн ам × 1000; <b>байгалийн өсөлт</b> = CBR − CDR (‰; /10 → %).<br>" +
      "<b>IMR</b> = 1 хүртэлх насны нас баралт / амьд төрөлт × 1000. <b>TFR</b> = 5·Σ насны төрөлтийн коэф. (15–49) — эмэгтэйд ногдох хүүхэд; ≈ 2.1 — орлуулах түвшин.<br>" +
      "<b>Стандартчилсан CDR</b> = Σ w<sub>x</sub>·m<sub>x</sub> — насны коэффициентыг нэг стандарт бүтцээр жигнэнэ: хөгшин хүн амтай (Япон) улсын бүдүүн CDR өндөр боловч " +
      "стандартчилсан нь бага.<br>Жижиг хүн амд үзэгдэл цөөн тул коэффициент санамсаргүйгээр их хэлбэлзэнэ (Пуассон: σ ≈ √n).",
    safety: "Компьютерийн ажил. Тоо нь ойролцоо, сургалтын загвар — албан ёсны хүн ам зүйн статистик биш. Бодит бүртгэлд хувь хүний мэдээллийн нууцлалыг хамгаална.",
    steps: ["Улс, оныг сонгож «Улсын коэффициент» — CBR–CDR диаграммд нэмнэ; 4-өөс олон улс хэмжинэ.", "Газрын зургийн үзүүлэлтийг сольж бүс нутгийн ялгааг харна.",
      "Тосгоны хэмжээг сонгож «Тосгоны бүртгэл» — төрөлт, нас баралтыг тоолж коэффициент тооцно; хэмжээг өөрчилж давтана.",
      "«Стандартчлах» — Япон, Нигерийн бүдүүн ба стандартчилсан CDR-ийг харьцуулна.", "Асуултад хариулна.", "«Дүгнэлт» — оноо ба лавлах."],
    params: [
      { k: "cty", n: "Улс", opts: COPT, v: "ner" },
      { k: "year", n: "Он", min: 1950, max: 2025, step: 5, v: 2025 },
      { k: "ind", n: "Газрын зургийн үзүүлэлт", opts: VIK.map((k) => [k, VIN[k][0]]), v: "cbr" },
      { k: "vn", n: "Тосгоны хүн ам", opts: VSZ.map((v) => [v, `${nfi(v)} хүн`]), v: 2000 },
      { k: "ans", n: "Япон CDR Нигерээс өндөр шалтгаан", opts: [["", "— сонгоогүй"], ["age", "Хүн ам нь хөгшин (насны бүтэц)"], ["health", "Эрүүл мэндийн тусламж муу"],
        ["imr", "Нялхсын эндэгдэл их"], ["mig", "Цагаачлал их"]], v: "" },
    ],
    actions: [{ k: "nat", n: "Улсын коэффициент", icon: "rec", pri: true }, { k: "vil", n: "Тосгоны бүртгэл", icon: "play" }, { k: "std", n: "Стандартчлах", icon: "search" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "CBR, ‰", y: "CDR, ‰", type: "scatter", series: [{ n: "Хэмжсэн улсууд", c: "#dc2626" }, { n: "CBR = CDR (өсөлтгүй)", c: "#94a3b8" }, { n: "Сонгосон", c: "#f59e0b" }] },
    cols: ["Улс", "Он", "Хүн ам / N", "Төрөлт / нас б. / нялх", "CBR, ‰", "CDR, ‰", "IMR, ‰", "Өсөлт, ‰"],
    view: SM ? K.view({ w: 7.8, h: 9.2, target: [0, 3.6, 0], dir: [0, 0.34, 1] }) : K.view({ w: 15.2, h: 7.0, target: [-0.3, 1.9, 0.3], dir: [0, 0.48, 1] }),
    reset() { st.seed = seed0(); st.nat = []; st.vil = null; st.vlog = []; st.std = []; st.ans = ""; st.run = 0; anim = null; for (let i = 0; i < NE; i++) ev.hide(i); ev.flush(); lbl.show(false);
      X.clearRows(); X.result(null); upd(); },
    onParam(k) { if (k === "ans") { st.ans = oneOf(P.ans, ["age", "health", "imr", "mig"], ""); X.step(4); } else { upd(); if (k === "ind") X.step(1); } },
    onAction(k) {
      if (k === "nat") { const R = S.R; X.row([S.c.name, S.y, big(S.I.N), "—", nf(R.cbr, 1), nf(R.cdr, 1), nf(R.imr, 1), nf(R.nir, 1)]);
        st.nat = st.nat.filter((r) => !(r[0] === S.c.k && r[1] === S.y)); st.nat.push([S.c.k, S.y, +R.cbr.toFixed(2), +R.cdr.toFixed(2)]); if (st.nat.length > 40) st.nat.shift(); chart();
        X.note(`${S.c.name} ${S.y}: CBR ${nf(R.cbr, 1)}, CDR ${nf(R.cdr, 1)} ‰ — ${STN5[S.stage - 1]}`); X.step(0); }
      else if (k === "vil") village();
      else if (k === "std") { const a = asdr(S); if (!st.std.some((q) => q[0] === S.c.k && q[1] === S.y)) st.std.push([S.c.k, S.y]); if (st.std.length > 30) st.std.shift();
        X.row([`${S.c.name} — стандартчилсан`, S.y, "ДЭМБ стандарт", "—", "—", nf(a, 1), "—", "—"]); X.note(`${S.c.name}: бүдүүн CDR ${nf(S.R.cdr, 1)} ‰ → стандартчилсан ${nf(a, 1)} ‰`); draw(); X.step(3); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05); if (!anim) return; anim.t += dt; const tt = anim.t;
      evs.forEach((e, i) => { const u = clamp((tt - e.t0) / 0.8, 0, 1); if (u <= 0 || u >= 1) { ev.hide(i); return; }
        const x = lerp(e.x, VX, u), z = lerp(e.z, VZ, u), y = e.y + Math.sin(u * Math.PI) * 0.9 + (e.bth ? 0.3 * u : 0);
        ev.set(i, x, y, z); }); ev.flush();
      if (st.vil) lbl.set(`Төрөлт ${Math.round(st.vil.b * clamp(tt / anim.T, 0, 1))} · нас баралт ${Math.round(st.vil.d * clamp(tt / anim.T, 0, 1))}`);
      if (Math.floor(tt * 6) !== Math.floor((tt - dt) * 6)) draw(); if (tt >= anim.T) { anim = null; for (let i = 0; i < NE; i++) ev.hide(i); ev.flush(); draw(); }
    },
    read: () => [["CBR", nf(S?.R.cbr, 1), "‰"], ["CDR", nf(S?.R.cdr, 1), "‰"], ["Байгалийн өсөлт", nf(S ? S.R.nir / 10 : NaN, 2), "%"], ["IMR", nf(S?.R.imr, 1), "‰"], ["TFR", nf(S?.R.tfr, 2)],
      ["Дундаж наслалт", nf(S ? (S.R.e0m + S.R.e0f) / 2 : NaN, 1), "нас"], ["Тосгон: CBR / CDR", st.vil ? `${nf(st.vil.b / st.vil.n * 1000, 1)} / ${nf(st.vil.d / st.vil.n * 1000, 1)}` : "—", "‰"]],
    busy: () => !!anim,
    snap: () => pack({ seed: st.seed, nat: st.nat, vil: st.vil, vlog: st.vlog, std: st.std, ans: st.ans, run: st.run }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seed = okS(s.seed) ? s.seed : st.seed; st.run = intIn(s.run, 0, 1e6, 0); st.ans = oneOf(s.ans, ["age", "health", "imr", "mig"], "");
      st.nat = (Array.isArray(s.nat) ? s.nat.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 4)
        .map((r) => [oneOf(r[0], CK, "ner"), intIn(r[1], 1950, 2025, 2025), num(r[2], 0, 80, 0), num(r[3], 0, 80, 0)]);
      st.vlog = (Array.isArray(s.vlog) ? s.vlog.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 6).map((r) => [oneOf(r[0], CK, "ner"), oneOf(r[1], VSZ, 2000), num(r[2], 0, 500, 0),
        num(r[3], 0, 500, 0), num(r[4], 0, 80, 0), num(r[5], 0, 80, 0)]);
      st.std = (Array.isArray(s.std) ? s.std.slice(-30) : []).filter((q) => Array.isArray(q) && q.length >= 2).map((q) => [oneOf(q[0], CK, "ner"), intIn(q[1], 1950, 2025, 2025)]);
      const v = s.vil; st.vil = v && typeof v === "object" ? { k: oneOf(v.k, CK, "ner"), y: intIn(v.y, 1950, 2025, 2025), n: oneOf(v.n, VSZ, 2000), b: intIn(v.b, 0, 1e6, 0), d: intIn(v.d, 0, 1e6, 0),
        i0: intIn(v.i0, 0, 1e6, 0), cbr: num(v.cbr, 0, 80, 0), cdr: num(v.cdr, 0, 80, 0), imr: num(v.imr, 0, 400, 0) } : null;
      anim = null; lbl.show(false); upd();
    },
    dispose() {},
  };
};

/* ======================= pyr — пирамид байгуулах, унших, когорт төсөөлөл ======================= */
const HZ = [20, 30, 40, 50];
M.pyr = (X, K, B, G) => {
  const SM = K.small, P = X.p, PW = SM ? 1.45 : 2.2, PH = SM ? 3.1 : 4.0;
  const st = { seed: seed0(), cls: [], mok: 0, mtry: 0, log: [], built: [] };
  const py = pyr3d(K, { at: SM ? [0, 0, 0.9] : [-3.7, 0, 0.6], w: PW, h: PH, d: 0.6 }), lbl = K.label("", [0, 0, 0]);
  if (!SM) { K.put(K.person({ c: "#3b82f6" }), -7.0, 0, 1.4, 0.5, 0.95); K.put(K.person({ c: "#ec4899", skin: "#d9a074" }), -0.4, 0, 1.4, -0.5, 0.9); }
  const bd = mkBoard(G, K, SM ? { w: 7.0, at: [0, 3.6, -2.6], tilt: -0.12, title: "Хүн амын пирамид" } : { w: 7.2, at: [3.9, 0, 0.3], tilt: -0.5, title: "Хүн амын пирамид" });
  let base = null, fut = null, ani = null;
  const mys = () => { const R = rx(hash(st.seed, 61, st.mtry)); return { c: CN[R.int(0, CN.length - 1)], y: [1975, 1990, 2005, 2025][R.int(0, 3)] }; };
  const yr = () => clamp(Math.round((+P.year || 2025) / 5) * 5, 1950, 2025);
  const keyOf = () => (P.src === MYS ? `m${st.mtry}` : `${P.src}|${yr()}`);
  function setBase() {
    if (P.src === MYS) { const m = mys(); base = { c: m.c, y: m.y, name: "Нууц улс", H: atY(m.c, m.y), mys: true }; }
    else { const c = cOf(P.src), y = yr(); base = { c, y, name: c.name, H: atY(c, y), mys: false }; }
    fut = null; ani = null; show(); draw(); chart();
  }
  const isBuilt = () => st.built.includes(keyOf());
  function show(nA = AG, Q = fut ? fut[fut.length - 1] : null) {
    const pc = P.view !== "abs", sc = (H, n0 = AG) => { const n = pc ? tot(H) : 1; return { m: H.m.map((v, a) => (a < n0 ? v / n : 0)), f: H.f.map((v, a) => (a < n0 ? v / n : 0)) }; };
    const A2 = isBuilt() || nA < AG ? sc(base.H, nA) : null, Q2 = Q ? sc(Q) : null, mx = py.maxOf(sc(base.H), Q2);
    const scaf = !A2 && !Q2 ? { m: new Array(AG).fill(mx * 0.45), f: new Array(AG).fill(mx * 0.45) } : null; py.set(A2, Q2 || scaf, mx);
    const t = py.g.position; lbl.at([t.x, PH + 0.4, t.z]).set(Q ? `${base.name}: ${base.y} → ${Q.y}` : isBuilt() ? `${base.name}, ${base.y}` : `${base.name}: «Пирамид байгуулах»`);
  }
  function draw() {
    const H = base.H, I0 = ind(H), Q = fut ? fut[fut.length - 1] : null, I1 = Q ? ind(Q) : null, b = isBuilt() || ani?.kind === "build";
    bd.draw(`${base.name}, ${base.y} он — тооллогын хүснэгт (мян. хүн)`, (c, w, h) => {
      const x0 = 16, y0 = 58, rh = (h - 120) / (AG + 1), cw = 128; tx(c, "Нас", x0, y0, { s: 14, w: 800, c: "#64748b" }); tx(c, "Эрэгтэй", x0 + cw + 70, y0, { s: 14, w: 800, c: "#1d4ed8", a: "right" });
      tx(c, "Эмэгтэй", x0 + cw * 2 + 70, y0, { s: 14, w: 800, c: "#be185d", a: "right" });
      for (let a = AG - 1; a >= 0; a--) { const y = y0 + (AG - a) * rh, hl = ani?.kind === "build" && a === ani.a;
        if (hl || a % 2 === 0) { c.fillStyle = hl ? "#fde68a" : "#eef2f7"; c.fillRect(x0 - 4, y - rh / 2, cw * 2 + 82, rh); }
        tx(c, AGN[a], x0, y, { s: 13, w: 700, c: "#334155" }); tx(c, nfi(H.m[a] * 1000), x0 + cw + 70, y, { s: 13, w: 700, c: "#0f172a", a: "right" });
        tx(c, nfi(H.f[a] * 1000), x0 + cw * 2 + 70, y, { s: 13, w: 700, c: "#0f172a", a: "right" }); }
      const px = x0 + cw * 2 + 100, pw = w - px - 16;
      if (b) drawPyr(c, px, y0 - 6, pw, h - 150, H, Q, { pct: P.view !== "abs", nA: ani?.kind === "build" ? ani.a + 1 : AG });
      else { c.fillStyle = "#e2e8f0"; c.fillRect(px, y0, pw, h - 160); tx(c, "Хүснэгтээс пирамид байгуулна уу", px + pw / 2, y0 + (h - 160) / 2, { s: 17, w: 700, c: "#475569", a: "center", max: pw - 20 }); }
      const yy = h - 74, f = (I) => `0–14: ${nf(I.ch, 1)} % · 65+: ${nf(I.old, 1)} % · ачаалал ${nf(I.dep, 0)} · медиан ${nf(I.med, 1)}`;
      tx(c, `${base.y}: ${b ? f(I0) : "—"}`, px, yy, { s: 14, w: 700, c: "#334155", max: pw });
      if (I1) tx(c, `${Q.y}: ${f(I1)} · ${nf((I1.N / I0.N - 1) * 100, 0)} %`, px, yy + 24, { s: 14, w: 800, c: "#0f172a", max: pw });
    });
  }
  function chart() {
    const pts = base.mys ? [] : hist(base.c).filter((h) => h.y <= base.y).map((h) => [h.y, +tot(h).toPrecision(5)]);
    X.plotSet(0, pts); X.plotSet(1, fut ? fut.map((h) => [h.y, +tot(h).toPrecision(5)]) : []);
  }
  function scen(mom) { return mom ? { tfr: 2.1, de0: 0, mig: 0, inst: true } : { tfr: +P.tfr || 2, de0: +P.de0 || 0, mig: +P.mig || 0 }; }
  function project(mom) {
    if (!isBuilt()) { X.note("Эхлээд «Пирамид байгуулах»", true); return; } const hz = mom ? 50 : +P.hz || 30, o = scen(mom);
    fut = future(base.c, hz / 5, o, base.y); st.lastO = o; ani = { kind: "proj", t: 0, i: 0, mom, hz, o }; X.step(mom ? 4 : 3);
  }
  function finishProj() {
    const a = ani; ani = null; const Q = fut[fut.length - 1], I0 = ind(base.H), I1 = ind(Q), fac = I1.N / I0.N; show(); draw(); chart();
    X.row([base.name, base.y, a.mom ? "Инерц: TFR → 2.1" : `TFR ${nf(a.o.tfr, 1)}, e0 +${nf(a.o.de0, 0)}, шилж. ${nf(a.o.mig, 1)}‰`, `${a.hz} жил`, big(I0.N), big(I1.N), nf((fac - 1) * 100, 1),
      nf(I1.old, 1), SHN[shapeOf(Q)].split(" (")[0]]);
    st.log.push([base.mys ? "mys" : base.c.k, base.y, +a.o.tfr.toFixed(2), +a.o.de0.toFixed(1), +a.o.mig.toFixed(1), a.hz, +fac.toFixed(4), a.mom ? 1 : 0, +I0.ch.toFixed(1)]); if (st.log.length > 40) st.log.shift();
    X.note(a.mom ? `Инерц: TFR шууд 2.1 болсон ч ${a.hz} жилд хүн ам ${nf(fac, 2)} дахин` : `${a.hz} жилийн дараа ${big(I1.N)} (${nf((fac - 1) * 100, 0)} %), 65+ ${nf(I1.old, 1)} %`);
  }
  function score() {
    const L0 = st.log, hz = new Set(L0.filter((r) => !r[7]).map((r) => r[5])), tf = L0.filter((r) => !r[7]).map((r) => r[2]), c1 = st.cls.length >= 2, c2 = hz.size >= 2;
    const c3 = tf.length >= 2 && Math.max(...tf) - Math.min(...tf) >= 1, momR = L0.filter((r) => r[7] && r[8] >= 25), c4 = momR.some((r) => r[6] > 1.2), c5 = st.mok > 0, c6 = L0.length >= 3;
    const sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0), mm = momR.length ? momR.reduce((a, b) => (b[6] > a[6] ? b : a)) : null;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${st.cls.length} пирамидын хэлбэрийг зөв ангилсан (≥ 2, 25)<br>${ok(c2)} ${hz.size} өөр хугацаагаар төсөөлсөн (≥ 2, 15)<br>` +
      `${ok(c3)} Төрөлтийн ялгаатай (ΔTFR ≥ 1) хувилбарыг харьцуулсан (15)<br>${ok(c4)} Залуу хүн амын (0–14 ≥ 25 %) инерцийг хэмжсэн (20)` +
      `${mm ? ` — ${esc(mm[0] === "mys" ? "нууц улс" : cOf(mm[0]).name)}: 50 жилд × ${nf(mm[6], 2)}` : ""}<br>${ok(c5)} Нууц улсын пирамидыг зөв ангилсан (10)<br>${ok(c6)} ${L0.length} төсөөлөл бүртгэсэн (≥ 3, 15)<br>` +
      "Лавлах: тэлэх пирамид — өндөр төрөлт (Нигер, Нигери); баганан — орлуулах төрөлтөд ойр; агших — төрөлт удаан хугацаанд < 2.1 (Япон, Итали, Хятад). " +
      "Инерц: залуу бүтэцтэй улсад TFR = 2.1 болсон ч хүн ам 30–60 % өсдөг (сургалтын загвар).");
    X.step(5);
  }
  return {
    title: "Хүн амын пирамид: байгуулах, хэлбэрийг унших, ирээдүйг төсөөлөх",
    goal: "Тооллогын <b>нас-хүйсийн хүснэгт</b>-ээс пирамид байгуулж, хэлбэрээр нь (<b>тэлэх, тогтвортой, агших</b>) ангилах; <b>когорт-бүрэлдэхүүний арга</b>-аар " +
      "(амьд үлдэх харьцаа, төрөлт, шилжилт) 20–50 жилийн дараах бүтцийг төрөлт, наслалт, шилжилтийн хувилбараар төсөөлөх; <b>хүн амын инерц</b>-ийг хэмжих; нууц улсын пирамидыг унших.",
    kit: ["Тооллогын хүснэгт (5 насны 18 бүлэг × хүйс)", "3D пирамид (одоо — хатуу, төсөөлөл — тунгалаг)", "Когорт-бүрэлдэхүүний загвар (Брассын логит амьдралын хүснэгт)", "13 улс + нууц улс (seed)"],
    theory: "<b>Хэлбэр:</b> тэлэх — суурь өргөн (0–14 > 33 %), өндөр төрөлт; тогтвортой — баганан, төрөлт орлуулах түвшинд ойр; агших — суурь нарийн, хөгшрөлт.<br>" +
      "<b>Когорт-бүрэлдэхүүн:</b> P<sub>x+5</sub>(t+5) = P<sub>x</sub>(t)·<sub>5</sub>L<sub>x+5</sub>/<sub>5</sub>L<sub>x</sub> (амьд үлдэх); 0–4 = 5·Σ f<sub>x</sub>·W̄<sub>x</sub>·L<sub>0</sub>/5 (төрөлт); " +
      "+ цэвэр шилжилт.<br><b>Инерц:</b> залуу бүтэцтэй хүн амд төрөх насны эмэгтэйчүүд олон тул TFR = 2.1 болсон ч хүн ам хэдэн арван жил өснө.",
    safety: "Компьютерийн ажил. Пирамид нь ойролцоо зангилаагаар үүсгэсэн СУРГАЛТЫН загвар — дайн, өвчин, огцом шилжилтийг агуулахгүй; төсөөлөл бол таамаг бус «хэрэв … бол» хувилбар.",
    steps: ["Улс (эсвэл нууц улс), оныг сонгоод «Пирамид байгуулах» — хүснэгтээс бүлэг бүрийг байгуулна.", "Хэлбэрийг сонгож «Хэлбэр шалгах».",
      "TFR, наслалт, шилжилт, хугацааг тохируулж «Төсөөлөх» — 3D-д тунгалаг пирамид.", "Залуу хүн амтай улсад «Инерц (TFR → 2.1)» хэмжинэ.", "Өөр хугацаа, өөр TFR-ээр давтана.",
      "«Дүгнэлт» — оноо ба лавлах."],
    params: [
      { k: "src", n: "Улс", opts: COPT.concat([[MYS, "Нууц улс (seed)"]]), v: "ner" },
      { k: "year", n: "Суурь он", min: 1950, max: 2025, step: 5, v: 2025 },
      { k: "shp", n: "Пирамидын хэлбэр", opts: [["", "— сонгоогүй"]].concat(SHK.map((k) => [k, SHN[k]])), v: "" },
      { k: "tfr", n: "Төсөөллийн TFR", min: 0.8, max: 7.5, step: 0.1, v: 2.1 },
      { k: "de0", n: "Наслалтын өсөлт", u: "жил", min: 0, max: 15, step: 1, v: 5 },
      { k: "mig", n: "Цэвэр шилжилт", u: "‰/жил", min: -10, max: 10, step: 0.5, v: 0 },
      { k: "hz", n: "Хугацаа", opts: HZ.map((v) => [v, `${v} жил`]), v: 30 },
      { k: "view", n: "Хуваарь", opts: [["pct", "Хувиар"], ["abs", "Тоогоор (сая)"]], v: "pct" },
    ],
    actions: [{ k: "build", n: "Пирамид байгуулах", icon: "play", pri: true }, { k: "cls", n: "Хэлбэр шалгах", icon: "check" }, { k: "proj", n: "Төсөөлөх", icon: "rec" },
      { k: "mom", n: "Инерц (TFR → 2.1)", icon: "search" }, { k: "mys", n: "Шинэ нууц улс", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "Хүн ам, сая", type: "line", series: [{ n: "Түүх (загвар)", c: "#0f172a" }, { n: "Төсөөлөл", c: "#dc2626" }] },
    cols: ["Улс", "Он", "Хувилбар", "Хугацаа", "Эхэнд", "Төгсгөлд", "Өөрчлөлт, %", "65+, %", "Хэлбэр"],
    view: SM ? K.view({ w: 7.6, h: 9.4, target: [0, 3.8, 0], dir: [0, 0.3, 1] }) : K.view({ w: 15.6, h: 7.4, target: [-0.2, 2.6, 0.3], dir: [0, 0.3, 1] }),
    reset() { st.seed = seed0(); st.cls = []; st.mok = st.mtry = 0; st.log = []; st.built = []; X.clearRows(); X.result(null); setBase(); },
    onParam(k) {
      if (k === "src" || k === "year") { setBase(); X.step(0); }
      else if (k === "view") { show(); draw(); }
      else if (k === "shp") X.step(1);
    },
    onAction(k) {
      if (k === "build") { if (ani) return; ani = { kind: "build", t: 0, a: 0 }; show(1); draw(); X.step(0); }
      else if (k === "cls") { if (!isBuilt()) { X.note("Эхлээд «Пирамид байгуулах»", true); return; } if (!P.shp) { X.note("Хэлбэрээ сонгоно уу", true); return; }
        const s = shapeOf(base.H), good = P.shp === s, key = keyOf(); if (good && !st.cls.includes(key)) { st.cls.push(key); if (base.mys) st.mok++; } if (st.cls.length > 30) st.cls.shift();
        X.note(good ? `Зөв: ${SHN[s]}${base.mys ? ` — ${base.c.name}, ${base.y}` : ""}` : "Буруу — суурь (0–4), 0–14 ба 65+ хувийг харна уу", !good); X.step(1); }
      else if (k === "proj") project(false);
      else if (k === "mom") project(true);
      else if (k === "mys") { st.mtry++; if (P.src !== MYS) X.setParam("src", MYS); setBase(); X.note("Шинэ нууц улс — хүснэгтээс пирамид байгуулна уу"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!ani) return; ani.t += dt;
      if (ani.kind === "build") { const a = Math.min(AG - 1, Math.floor(ani.t / 0.12)); if (a !== ani.a) { ani.a = a; show(a + 1, null); draw(); }
        if (ani.t >= AG * 0.12) { ani = null; if (!isBuilt()) st.built.push(keyOf()); if (st.built.length > 40) st.built.shift(); show(); draw(); } }
      else { const i = Math.min(fut.length - 1, Math.floor(ani.t / 0.45)); if (i !== ani.i) { ani.i = i; show(AG, fut[i]); }
        if (ani.t >= fut.length * 0.45) finishProj(); }
    },
    read() {
      const I0 = ind(base.H), Q = fut ? fut[fut.length - 1] : null, I1 = Q ? ind(Q) : null;
      return [["Суурь хүн ам", big(I0.N)], ["0–14 / 65+", `${nf(I0.ch, 1)} / ${nf(I0.old, 1)}`, "%"], ["Медиан нас", nf(I0.med, 1), "нас"], ["Пирамид", isBuilt() ? "байгуулсан" : "байгуулаагүй"],
        ["Төсөөллийн хүн ам", I1 ? big(I1.N) : "—"], ["Өөрчлөлт", I1 ? nf((I1.N / I0.N - 1) * 100, 1) : "—", "%"], ["Зөв ангилсан", String(st.cls.length)]];
    },
    busy: () => !!ani,
    snap: () => pack({ seed: st.seed, cls: st.cls, mok: st.mok, mtry: st.mtry, log: st.log, built: st.built, fut: fut ? { hz: (fut.length - 1) * 5, o: st.lastO || null } : null }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seed = okS(s.seed) ? s.seed : st.seed; st.mtry = intIn(s.mtry, 0, 1e5, 0); st.mok = intIn(s.mok, 0, 1e5, 0);
      const ks = (a, n) => (Array.isArray(a) ? a.slice(-n) : []).filter((k) => typeof k === "string" && k.length < 24 && /^(m\d+|[a-z]{3}\|\d{4})$/.test(k));
      st.cls = ks(s.cls, 30); st.built = ks(s.built, 40);
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 9).map((r) => [oneOf(r[0], CK.concat(["mys"]), "ner"), intIn(r[1], 1950, 2025, 2025),
        num(r[2], 0, 10, 2), num(r[3], 0, 20, 0), num(r[4], -20, 20, 0), oneOf(r[5], HZ.concat([50]), 30), num(r[6], 0, 20, 1), r[7] ? 1 : 0, num(r[8], 0, 100, 0)]);
      setBase();
      const f = s.fut; if (f && typeof f === "object" && f.o && typeof f.o === "object" && isBuilt()) {
        const o = { tfr: num(f.o.tfr, 0.5, 8, 2), de0: num(f.o.de0, 0, 20, 0), mig: num(f.o.mig, -20, 20, 0), inst: !!f.o.inst };
        fut = future(base.c, oneOf(f.hz, HZ, 30) / 5, o, base.y); st.lastO = o; show(); draw(); chart(); }
    },
    dispose() {},
  };
};

GK.engine("gppa", M);
})();
