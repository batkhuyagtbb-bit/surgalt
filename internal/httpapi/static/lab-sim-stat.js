/* surgalt.mn — лабораторийн хөдөлгүүр «stat»: Статистик (ангилал «statistics») — их сургуулийн хэрэглээний статистикийн 8 горим.
   prob — Гальтоны 3D самбар (Бернулли → бином → хэвийн ойртолт), Пуассоны процесс (завсрын хугацаа ~ Exp), χ² тохирлын шалгуур
          (ангилал нэгтгэх, est. параметрийн df засвар), их тооны хууль, тархалтын тархалтын индекс
   dist — хэвийн, жигд, экспоненциал, гамма: нягтын 3D гадаргуу (параметрийн нөлөө), түүврийн гистограмм, момент ба MLE (гамма — дигамма/Ньютон),
          Q–Q график, Колмогоров–Смирнов, төв хязгаарын теорем (түүврийн дунджийн тархалт)
   test — Z, t (нэг түүвэр, Уэлчийн хоёр түүвэр, хос), нэг хүчин зүйлийн ANOVA + Тьюкийн HSD (студентчилсэн далайцын тархалт тоон интегралаар),
          p-утга, I/II төрлийн алдааны Монте-Карло, чадлын муруй (төвлөрөлгүй t ба F), 100 итгэлцлийн интервалын хамралт
   reg  — OLS: энгийн шугаман, x₁ + x₂ хавтгай (3D), полином, экспоненциал (Гаусс–Ньютон); R², R²adj, F, t, VIF, leverage, Кукийн зай,
          үлдэгдлийн шинжилгээ, Дурбин–Уотсон, Пирсон ба Спирмен
   mva  — 6 хэмжээст усны чанарын өгөгдөл: PCA (ковариац/корреляц, Якобийн хувийн утга, scree, 3D biplot), факторын шинжилгээ (varimax),
          Уордын иерархик кластер (дендрограмм) ба k-means++ — силуэт, ARI-ээр харьцуулах
   ts   — сарын цуваа: сонгодог задаргаа, ACF/PACF (Дарбин–Левинсон), ADF, ARIMA/SARIMA (CSS + Нелдер–Мид, AIC-аар сонгох), ETS(A,Ad,A),
          ψ-жингийн 95 % таамгийн интервал, MAPE, Льюнг–Бокс — Бокс–Женкинсийн арга зүй (Холт–Винтерсийн MAPE харьцуулалт биш)
   ml   — тоног төхөөрөмжийн эвдрэлийн таамаглал: логистик регресс (IRLS), CART (Жини), санамсаргүй ой (bagging, OOB), градиент бустинг
          (2-р эрэмбийн, XGBoost-маягийн gain ба λ); k-fold CV, ROC/AUC, будлианы матриц, хувьсагчийн ач холбогдол, хэт тохирлын муруй
   samp — 3D хотын 2400 өрх: энгийн санамсаргүй, давхаргат (пропорциональ ба Нейманы), кластер, системтэй түүвэр; FPC, deff, алдааны хязгаар,
          n = z²p(1−p)/e², давтан түүвэрлэлтийн хазайлт ба RMSE, хариу өгөөгүйн хазайлт
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Бүх статистик тооцоо энэ файлд цэвэр JS (гадны сангүй). Өгөгдөл seed-тэй mulberry32-оор
   үүсэх тул хамтрагчид ижил өгөгдөл харна. Өгөгдлийн цэг — InstancedMesh, графикийн хана ба удирдлагын самбар — CanvasTexture (≤ 8 Гц). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, LN2PI = Math.log(TAU);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const pf = (p) => !Number.isFinite(p) ? "—" : p < 1e-4 ? "< 0.0001" : p.toFixed(4);
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.vc) m.vertexColors = true; return m;
};
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 8) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const pick = (v, list, d) => (list.includes(v) ? v : d);
// seed-тэй санамсаргүй тоо (mulberry32); f.g — стандарт хэвийн (Бокс–Мюллер)
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const seedOf = (v, d) => ((+v >>> 0) || d);
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// Марсалья–Цан: Gamma(k, 1)
function rgamma(r, k) {
  if (k < 1) return rgamma(r, k + 1) * Math.pow(r() || 1e-12, 1 / k);
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (let it = 0; it < 1000; it++) { let x, v; do { x = r.g(); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = r() || 1e-12; if (u < 1 - 0.0331 * x * x * x * x || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v; }
  return k;
}

/* ======================= тусгай функц ба тархалтууд ======================= */
function lgam(x) { // Ланцош (g = 7)
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgam(1 - x);
  x -= 1; let a = 0.99999999999980993; const t = x + 7.5;
  const c = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  for (let i = 0; i < 8; i++) a += c[i] / (x + i + 1);
  return 0.5 * LN2PI + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
// зохицуулсан бүрэн бус гамма: доод P(a, x) эсвэл дээд Q(a, x) (цуваа / Лентцийн гинжин бутархай)
function ginc(a, x, upper) {
  if (!(x > 0)) return upper ? 1 : 0; if (!(a > 0)) return upper ? 0 : 1;
  const ln = -x + a * Math.log(x) - lgam(a);
  if (x < a + 1) { let s = 1 / a, t = s; for (let n = 1; n < 600; n++) { t *= x / (a + n); s += t; if (Math.abs(t) < Math.abs(s) * 1e-15) break; } const p = clamp(s * Math.exp(ln), 0, 1); return upper ? 1 - p : p; }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 600; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; }
  const q = clamp(Math.exp(ln) * h, 0, 1); return upper ? q : 1 - q;
}
function betacf(a, b, x) {
  const qab = a + b, qap = a + 1, qam = a - 1, tiny = 1e-300; let c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < tiny) d = tiny; d = 1 / d; let h = d;
  for (let m = 1; m <= 400; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny; c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny; d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny; c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-14) break;
  }
  return h;
}
// зохицуулсан бүрэн бус бета I_x(a, b)
function betaI(a, b, x) {
  if (!(x > 0)) return 0; if (x >= 1) return 1;
  const bt = Math.exp(lgam(a + b) - lgam(a) - lgam(b) + a * Math.log(x) + b * Math.log(1 - x));
  return clamp(x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b, 0, 1);
}
function erfc(x) { // Numerical Recipes erfcc (харьцангуй алдаа < 1.2·10⁻⁷)
  const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? r : 2 - r;
}
const Phi = (z) => 0.5 * erfc(-z / Math.SQRT2), phi = (z) => Math.exp(-z * z / 2) / Math.sqrt(TAU);
function zInv(p) { // Акламын ойролцоолол + Галлейн нэг алхам
  p = clamp(p, 1e-12, 1 - 1e-12);
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155211781];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const tail = (q) => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  let x; if (p < 0.02425) x = tail(Math.sqrt(-2 * Math.log(p))); else if (p > 1 - 0.02425) x = -tail(Math.sqrt(-2 * Math.log(1 - p)));
  else { const q = p - 0.5, r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  const e = Phi(x) - p, u = e * Math.sqrt(TAU) * Math.exp(x * x / 2); return x - u / (1 + x * u / 2);
}
const tCdf = (t, v) => { if (!Number.isFinite(t)) return t > 0 ? 1 : 0; if (v > 1e5) return Phi(t); const q = 0.5 * betaI(v / 2, 0.5, v / (v + t * t)); return t > 0 ? 1 - q : q; };
const tSf = (t, v) => 1 - tCdf(t, v) || (t > 0 ? 0.5 * betaI(v / 2, 0.5, v / (v + t * t)) : 0);
const t2p = (t, v) => betaI(v / 2, 0.5, v / (v + t * t));       // хоёр талт p
const fCdf = (f, a, b) => f <= 0 ? 0 : betaI(a / 2, b / 2, a * f / (a * f + b));
const fSf = (f, a, b) => f <= 0 ? 1 : betaI(b / 2, a / 2, b / (b + a * f));
const chiSf = (x, k) => ginc(k / 2, x / 2, true), chiCdf = (x, k) => ginc(k / 2, x / 2, false);
// өсөх тархалтын функцийн урвуу (хаалт тэлэх + хоёр хуваах)
function qinv(cdf, p, lo, hi) {
  for (let i = 0; i < 60 && cdf(hi) < p; i++) hi = hi + (hi - lo) * 2;
  for (let i = 0; i < 60 && cdf(lo) > p; i++) lo = lo - (hi - lo) * 2;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (cdf(m) < p) lo = m; else hi = m; if (hi - lo < 1e-10 * (1 + Math.abs(m))) break; }
  return (lo + hi) / 2;
}
const tInv = (p, v) => v > 1e5 ? zInv(p) : qinv((t) => tCdf(t, v), p, -8, 8);
const fInv = (p, a, b) => qinv((f) => fCdf(f, a, b), p, 0, 8);
const chiInv = (p, k) => qinv((x) => chiCdf(x, k), p, 0, k + 10);
const dbinom = (k, n, p) => k < 0 || k > n ? 0 : p <= 0 ? +(k === 0) : p >= 1 ? +(k === n) : Math.exp(lgam(n + 1) - lgam(k + 1) - lgam(n - k + 1) + k * Math.log(p) + (n - k) * Math.log(1 - p));
const dpois = (k, m) => k < 0 ? 0 : m <= 0 ? +(k === 0) : Math.exp(k * Math.log(m) - m - lgam(k + 1));
function digamma(x) { let r = 0; while (x < 6) { r -= 1 / x; x += 1; } const f = 1 / (x * x); return r + Math.log(x) - 0.5 / x - f * (1 / 12 - f * (1 / 120 - f * (1 / 252 - f / 240))); }
function trigamma(x) { let r = 0; while (x < 6) { r += 1 / (x * x); x += 1; } const f = 1 / (x * x); return r + 1 / x + f / 2 + f / x * (1 / 6 - f * (1 / 30 - f / 42)); }
// Колмогоровын тархалт: P(Dn > d) (Стивенсийн засвар)
function ksP(d, n) { const s = Math.sqrt(n), l = (s + 0.12 + 0.11 / s) * d; if (l < 0.2) return 1; let q = 0; for (let j = 1; j <= 100; j++) { const t = 2 * (j % 2 ? 1 : -1) * Math.exp(-2 * j * j * l * l); q += t; if (Math.abs(t) < 1e-12) break; } return clamp(q, 0, 1); }
// ∫ f_s(s) g(s) ds, s = √(χ²_ν/ν) — студентчилсэн далайц ба төвлөрөлгүй t-д (Симпсон)
function sInt(v, g, N = 64) {
  if (v > 4000) return g(1);
  const sd = 1 / Math.sqrt(2 * v), lo = Math.max(1e-6, 1 - 9 * sd), hi = 1 + 12 * sd, h = (hi - lo) / N, c0 = (v / 2) * Math.log(v / 2) + Math.LN2 - lgam(v / 2);
  let s = 0; for (let i = 0; i <= N; i++) { const x = lo + i * h, f = Math.exp(c0 + (v - 1) * Math.log(x) - v * x * x / 2) * g(x); s += f * (i === 0 || i === N ? 1 : i % 2 ? 4 : 2); }
  return s * h / 3;
}
// студентчилсэн далайцын тархалт P(Q ≤ q; k, ν) ба урвуу (Тьюкийн HSD)
function ptukey(q, k, v) {
  if (!(q > 0)) return 0;
  const W = (w) => { if (w <= 0) return 0; const a = -8, N = 96, h = 16 / N; let s = 0; for (let i = 0; i <= N; i++) { const z = a + i * h, f = phi(z) * Math.pow(Math.max(0, Phi(z) - Phi(z - w)), k - 1); s += f * (i === 0 || i === N ? 1 : i % 2 ? 4 : 2); } return clamp(k * s * h / 3, 0, 1); };
  return clamp(sInt(v, (s) => W(q * s), 48), 0, 1);
}
const qtukey = (p, k, v) => qinv((q) => ptukey(q, k, v), p, 0.5, 8);
// t шалгуурын чадал: T' = (Z + λ)/s; alt: 2 — хоёр талт, 1 — их, −1 — бага
function powT(lam, v, a, alt) {
  const c = alt === 2 ? tInv(1 - a / 2, v) : tInv(1 - a, v);
  return clamp(sInt(v, (s) => alt === 2 ? Phi(lam - c * s) + Phi(-lam - c * s) : alt > 0 ? Phi(lam - c * s) : Phi(-lam - c * s), 64), 0, 1);
}
// төвлөрөлгүй F (Пуассоны холимог): P(F' > f)
function powF(f, d1, d2, lam) {
  const x = d1 * f / (d1 * f + d2), m = lam / 2, J = Math.ceil(m + 10 * Math.sqrt(m) + 20); let s = 0;
  for (let j = 0; j <= J; j++) s += dpois(j, m) * betaI(d1 / 2 + j, d2 / 2, x);
  return clamp(1 - s, 0, 1);
}

/* ======================= шугаман алгебр, оновчлол ======================= */
function invM(A) {
  const n = A.length, M = A.map((r, i) => { const o = r.slice(); for (let j = 0; j < n; j++) o.push(i === j ? 1 : 0); return o; });
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-13) return null; const tmp = M[c]; M[c] = M[p]; M[p] = tmp;
    const d = M[c][c]; for (let k = 0; k < 2 * n; k++) M[c][k] /= d;
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; if (f) for (let k = 0; k < 2 * n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r) => r.slice(n));
}
// OLS: Xr — мөрүүд (огтлолын 1-ийг агуулсан), y → коэффициент, SE, R², F, leverage
function ols(Xr, y) {
  const n = y.length, p = Xr[0].length, A = Array.from({ length: p }, () => new Array(p).fill(0)), Xy = new Array(p).fill(0);
  for (let i = 0; i < n; i++) { const r = Xr[i]; for (let a = 0; a < p; a++) { Xy[a] += r[a] * y[i]; for (let b = 0; b < p; b++) A[a][b] += r[a] * r[b]; } }
  const Ci = invM(A); if (!Ci) return null;
  const b = Ci.map((row) => row.reduce((s, v, j) => s + v * Xy[j], 0));
  let ym = 0; for (let i = 0; i < n; i++) ym += y[i]; ym /= n;
  let sse = 0, sst = 0; const fit = new Float64Array(n), h = new Float64Array(n);
  for (let i = 0; i < n; i++) { const r = Xr[i]; let f = 0, hv = 0; for (let a = 0; a < p; a++) { f += r[a] * b[a]; for (let c = 0; c < p; c++) hv += r[a] * Ci[a][c] * r[c]; } fit[i] = f; h[i] = hv; sse += (y[i] - f) ** 2; sst += (y[i] - ym) ** 2; }
  const df = n - p, s2 = sse / Math.max(1, df), se = b.map((_, a) => Math.sqrt(Math.max(0, Ci[a][a] * s2)));
  const r2 = sst > 0 ? 1 - sse / sst : 0, r2a = 1 - (1 - r2) * (n - 1) / Math.max(1, df), F = p > 1 ? ((sst - sse) / (p - 1)) / Math.max(1e-300, s2) : NaN;
  return { b, se, s2, sse, sst, r2, r2a, F, pF: p > 1 ? fSf(F, p - 1, df) : NaN, df, fit, h, n, p, Ci };
}
// тэгш хэмт матрицын хувийн утга (Якоби) — буурах дарааллаар; vecs[k] — k-р хувийн вектор
function eigS(A) {
  const n = A.length, a = A.map((r) => r.slice()), V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)));
  for (let sw = 0; sw < 80; sw++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j]; if (off < 1e-22) break;
    for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-16) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = V[k][p], y = V[k][q]; V[k][p] = c * x - s * y; V[k][q] = s * x + c * y; }
    }
  }
  const idx = [...Array(n).keys()].sort((i, j) => a[j][j] - a[i][i]);
  return { vals: idx.map((i) => a[i][i]), vecs: idx.map((i) => { const v = V.map((r) => r[i]); let m = 0; for (const x of v) if (Math.abs(x) > Math.abs(m)) m = x; return m < 0 ? v.map((x) => -x) : v; }) };
}
function ranks(a) {
  const n = a.length, idx = [...Array(n).keys()].sort((i, j) => a[i] - a[j]), r = new Float64Array(n);
  for (let i = 0; i < n;) { let j = i; while (j + 1 < n && a[idx[j + 1]] === a[idx[i]]) j++; const v = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k]] = v; i = j + 1; }
  return r;
}
function corr(a, b) { const n = a.length; let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n; let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; } return sab / Math.sqrt(Math.max(1e-300, saa * sbb)); }
const mean = (a, n = a.length) => { let s = 0; for (let i = 0; i < n; i++) s += a[i]; return s / Math.max(1, n); };
const vari = (a, m = mean(a)) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) ** 2; return s / Math.max(1, a.length - 1); };
// Нелдер–Мид симплекс
function nmin(f, x0, st = 0.1, it = 300) {
  const n = x0.length; if (!n) return { x: [], f: f([]) };
  let S = [x0.slice()]; for (let i = 0; i < n; i++) { const x = x0.slice(); x[i] += st; S.push(x); }
  let Fv = S.map(f);
  for (let k = 0; k < it; k++) {
    const o = [...Fv.keys()].sort((a, b) => Fv[a] - Fv[b]); S = o.map((i) => S[i]); Fv = o.map((i) => Fv[i]);
    if (Math.abs(Fv[n] - Fv[0]) < 1e-9 * (1 + Math.abs(Fv[0]))) break;
    const c = new Array(n).fill(0); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[j] += S[i][j] / n;
    const pt = (t) => c.map((v, j) => v + t * (S[n][j] - v)), xr = pt(-1), fr = f(xr);
    if (fr < Fv[0]) { const xe = pt(-2), fe = f(xe); if (fe < fr) { S[n] = xe; Fv[n] = fe; } else { S[n] = xr; Fv[n] = fr; } }
    else if (fr < Fv[n - 1]) { S[n] = xr; Fv[n] = fr; }
    else { const xc = fr < Fv[n] ? pt(-0.5) : pt(0.5), fc = f(xc);
      if (fc < Math.min(fr, Fv[n])) { S[n] = xc; Fv[n] = fc; } else for (let i = 1; i <= n; i++) { S[i] = S[i].map((v, j) => S[0][j] + 0.5 * (v - S[0][j])); Fv[i] = f(S[i]); } }
  }
  let b = 0; for (let i = 1; i <= n; i++) if (Fv[i] < Fv[b]) b = i; return { x: S[b], f: Fv[b] };
}
// χ² тохирлын шалгуур: хүлээгдэх давтамж < 5 ангиллыг хөрштэй нь нэгтгэнэ; est — үнэлсэн параметрийн тоо
function chi2gof(O, pr, N, est = 0) {
  const cls = []; let o = 0, e = 0, a = 0;
  for (let k = 0; k < O.length; k++) { o += O[k]; e += pr[k] * N; if (e >= 5) { cls.push({ a, b: k, o, e }); o = 0; e = 0; a = k + 1; } }
  if (e > 0 || o > 0) { if (cls.length) { const c = cls[cls.length - 1]; c.b = O.length - 1; c.o += o; c.e += e; } else cls.push({ a, b: O.length - 1, o, e }); }
  let x2 = 0; for (const c of cls) x2 += c.e > 0 ? (c.o - c.e) ** 2 / c.e : 0;
  const df = cls.length - 1 - est; return { cls, x2, df, p: df > 0 ? chiSf(x2, df) : NaN };
}

/* ======================= 2D канвас (графикийн хана, самбар) ======================= */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#e2e8f0"; if (o.mw) { let t = String(s); while (t.length > 3 && c.measureText(t).width > o.mw) t = t.slice(0, -2) + "…"; s = t; } c.fillText(s, x, y); }
function niceT(a, b, n = 5) {
  const span = Math.max(1e-12, b - a), s0 = span / n, m = Math.pow(10, Math.floor(Math.log10(s0))), r = s0 / m, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * m, t = [];
  for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-9 && t.length < 30; v += st) t.push(Math.abs(v) < st * 1e-9 ? 0 : v);
  return t;
}
const tk = (v) => { const a = Math.abs(v); return a >= 1e4 ? (v / 1e3).toFixed(0) + "k" : a >= 100 ? v.toFixed(0) : a >= 10 ? String(+v.toFixed(1)) : String(+v.toFixed(2)); };
// координатын хүрээ: o = {xr, yr, t (гарчиг), xl, yl, nx, ny}; → {sx, sy, x, y, w, h, clip(), un()}
function frame(c, x, y, w, h, o) {
  const [x0, x1] = o.xr, [y0, y1] = o.yr, sx = (v) => x + (v - x0) / ((x1 - x0) || 1) * w, sy = (v) => y + h - (v - y0) / ((y1 - y0) || 1) * h;
  c.fillStyle = "#0f1a2e"; c.fillRect(x, y, w, h); c.lineWidth = 1;
  for (const v of niceT(x0, x1, o.nx || 6)) { const px = sx(v); c.strokeStyle = "#1e2b44"; c.beginPath(); c.moveTo(px, y); c.lineTo(px, y + h); c.stroke(); if (!o.noX) txt(c, tk(v), px, y + h + 15, { a: "center", f: F(16, 600), c: "#94a3b8" }); }
  for (const v of niceT(y0, y1, o.ny || 4)) { const py = sy(v); c.strokeStyle = "#1e2b44"; c.beginPath(); c.moveTo(x, py); c.lineTo(x + w, py); c.stroke(); txt(c, tk(v), x - 7, py, { a: "right", f: F(16, 600), c: "#94a3b8" }); }
  c.strokeStyle = "#475569"; c.strokeRect(x, y, w, h);
  if (o.t) txt(c, o.t, x, y - 18, { f: F(20, 800), c: "#f1f5f9", mw: w + 40 });
  if (o.xl) txt(c, o.xl, x + w, y + h + 38, { a: "right", f: F(16, 700), c: "#cbd5e1" });
  if (o.yl) txt(c, o.yl, x + 8, y + 15, { f: F(16, 700), c: "#cbd5e1" });
  return { sx, sy, x, y, w, h, clip() { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); }, un() { c.restore(); } };
}
function polyl(c, pts, col, lw = 3, dash) { if (pts.length < 2) return; c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = "round"; if (dash) c.setLineDash(dash); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.setLineDash([]); }
const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
// самбарын мөрүүд: [[нэр, утга, өнгө?], …]
function kv(c, rows, x, y, w, lh = 34, fs = 18) { rows.forEach(([n, v, col], i) => { const yy = y + i * lh; txt(c, n, x, yy, { f: F(fs, 600), c: "#94a3b8", mw: w * 0.58 }); txt(c, String(v), x + w, yy, { a: "right", f: F(fs, 800), c: col || "#f8fafc", mw: w * 0.45 }); }); }
function heat(t) { t = clamp(fin(t), 0, 1); const s = [[30, 58, 138], [14, 165, 233], [34, 197, 94], [250, 204, 21], [239, 68, 68]], k = Math.min(3, Math.floor(t * 4)), f = t * 4 - k, a = s[k], b = s[k + 1]; return `rgb(${(a[0] + (b[0] - a[0]) * f) | 0},${(a[1] + (b[1] - a[1]) * f) | 0},${(a[2] + (b[2] - a[2]) * f) | 0})`; }
const CL = ["#3b82f6", "#f97316", "#22c55e", "#e11d48", "#a855f7", "#14b8a6"];

/* ======================= 3D туслах ======================= */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _c = T ? new T.Color() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const CCM = new Map();
function ccol(im, i, css) { let c = CCM.get(css); if (!c) { c = CCM.size < 600 ? new T.Color() : _c; c.setStyle(css); c.convertSRGBToLinear(); if (c !== _c) CCM.set(css, c); } im.setColorAt(i, c); }
const boxG = (w, h, d) => { const g = new T.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return g; };
function dots(X, n, r = 0.085, parent, o = {}) { const im = imesh(X, o.lo ? new T.IcosahedronGeometry(r, 0) : new T.SphereGeometry(r, o.seg || 10, 8), own(X, "#ffffff", { r: 0.35, m: 0.1 }), n, parent); for (let i = 0; i < n; i++) { im.setColorAt(i, X.col("#94a3b8")); hide(im, i); } im.instanceColor.setUsage(T.DynamicDrawUsage); return im; }
function upd(im) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new T.Line(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 2; (o.parent || X.g).add(ln);
  return { ln, a, n, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); } };
}
// хэрчмүүд (LineSegments) — урьдчилан хуваарилсан буфер, өнгөтэй
function segs(X, n, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 6), cl = new Float32Array(n * 6); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setAttribute("color", new T.BufferAttribute(cl, 3)); g.setDrawRange(0, 0);
  const ls = new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: o.op ?? 0.9, toneMapped: false })); ls.frustumCulled = false; (o.parent || X.g).add(ls);
  let k = 0; return { ls, begin() { k = 0; }, add(x0, y0, z0, x1, y1, z1, css) { if (k >= n) return; _c.setStyle(css); _c.convertSRGBToLinear(); a.set([x0, y0, z0, x1, y1, z1], k * 6); cl.set([_c.r, _c.g, _c.b, _c.r, _c.g, _c.b], k * 6); k++; }, end() { g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.setDrawRange(0, k * 2); } };
}
// заагчийн цохилт: InstancedMesh-ийн instanceId-г сүүлийн даралтын туяагаар олно
function ptrTrack(X) {
  const P = { e: null, rc: new T.Raycaster() }, h = (e) => { P.e = { clientX: e.clientX, clientY: e.clientY }; };
  addEventListener("pointerdown", h, true); addEventListener("pointerup", h, true);
  P.hit = (obj) => { if (!P.e) return null; const r = X.ray(P.e); if (!r) return null; P.rc.ray.copy(r); return P.rc.intersectObject(obj, false)[0] || null; };
  P.off = () => { removeEventListener("pointerdown", h, true); removeEventListener("pointerup", h, true); };
  return P;
}
// өгөгдлийн лабораторийн өрөө: шал, арын хана, графикийн хана (дэлгэц), статистик загварын удирдлагын самбар ба консол
function room(X, o = {}) {
  const [fcv, fc] = canvas(1024, 464); fc.fillStyle = "#1c2636"; fc.fillRect(0, 0, 1024, 464); fc.strokeStyle = "#2c3a50"; fc.lineWidth = 2;
  for (let x = 0; x <= 1024; x += 64) { fc.beginPath(); fc.moveTo(x, 0); fc.lineTo(x, 464); fc.stroke(); } for (let y = 0; y <= 464; y += 64) { fc.beginPath(); fc.moveTo(0, y); fc.lineTo(1024, y); fc.stroke(); }
  const floor = new T.Mesh(new T.PlaneGeometry(16.4, 7.4), new T.MeshStandardMaterial({ map: ctex(fcv), roughness: 0.75, metalness: 0.05 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.002; floor.receiveShadow = true; X.g.add(floor);
  X.add(X.box(16.6, 0.14, 7.6, "#0b1120", { r: 0.9 }), 0, -0.14, 0);
  X.add(X.box(16.6, 5.2, 0.14, "#d5dde8", { r: 0.95 }), 0, 0, -3.76);
  const ww = o.ww || 9.6, wh = o.wh || 3.7, wx = o.wx ?? -2.9, wy = 0.95, pw = o.pw || 4.4, ph = o.ph || 3.3, px = o.px ?? 5.3;
  X.add(X.rbox(ww + 0.26, wh + 0.26, 0.1, 0.04, "#0f172a", { r: 0.4 }), wx, wy - 0.13, -3.66);
  const wall = X.screen(ww, wh, { px: 1280, bg: "#0b1220" }); wall.mesh.position.set(wx, wy + wh / 2, -3.6); X.g.add(wall.mesh); X.tag(wall.mesh, o.wtag || "Интерактив графикийн хана");
  X.add(X.rbox(pw + 0.22, ph + 0.22, 0.1, 0.04, "#111827", { r: 0.4 }), px, wy - 0.11, -3.66);
  const panel = X.screen(pw, ph, { px: 1024, bg: "#06121f" }); panel.mesh.position.set(px, wy + ph / 2, -3.6); X.g.add(panel.mesh); X.tag(panel.mesh, "Статистик загварын удирдлагын самбар");
  const desk = X.rbox(2.6, 0.72, 0.9, 0.05, "#334155", { r: 0.5, m: 0.2 }); X.add(desk, px, 0, -2.85); X.tag(desk, "Шинжээчийн консол (гар, хулгана, ажлын станц)");
  X.add(X.box(1.3, 0.03, 0.36, "#0f172a", { r: 0.4 }), px - 0.3, 0.72, -2.8); X.add(X.box(0.16, 0.03, 0.24, "#1e293b"), px + 0.6, 0.72, -2.78);
  const led = X.box(2.4, 0.03, 0.02, "#22d3ee", { e: "#22d3ee", ei: 1.4 }); X.add(led, px, 0.6, -2.39);
  return { wall, panel, dirtyW: true, dirtyP: true };
}
// 3D координатын хайрцаг: шал, ар, зүүн хавтгайн тор; o = {x0,y0,z0,sx,sy,sz,n}
function axes3(X, o) {
  const { x0, y0, z0, sx, sy, sz } = o, n = o.n || 5, P = [];
  for (let i = 0; i <= n; i++) { const f = i / n;
    P.push(x0, y0, z0 + f * sz, x0 + sx, y0, z0 + f * sz, x0 + f * sx, y0, z0, x0 + f * sx, y0, z0 + sz);
    P.push(x0, y0 + f * sy, z0, x0 + sx, y0 + f * sy, z0, x0 + f * sx, y0, z0, x0 + f * sx, y0 + sy, z0);
    P.push(x0, y0 + f * sy, z0, x0, y0 + f * sy, z0 + sz, x0, y0, z0 + f * sz, x0, y0 + sy, z0 + f * sz); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  const ls = new T.LineSegments(g, new T.LineBasicMaterial({ color: X.col("#7c8ba1"), transparent: true, opacity: 0.5, toneMapped: false })); X.g.add(ls);
  const ax = [["#ef4444", sx, 0.035, 0.035, x0 + sx / 2, y0, z0 + sz], ["#22c55e", 0.035, sy, 0.035, x0, y0 + sy / 2, z0 + sz], ["#3b82f6", 0.035, 0.035, sz, x0, y0, z0 + sz / 2]];
  for (const [c, w, h, d, x, y, z] of ax) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), own(X, c, { e: c, ei: 0.5 })); m.position.set(x, y, z); X.g.add(m); }
  const lb = (o.names || ["x", "y", "z"]).map((s, i) => X.label(s, i === 0 ? [x0 + sx + 0.2, y0, z0 + sz] : i === 1 ? [x0, y0 + sy + 0.25, z0 + sz] : [x0 - 0.1, y0, z0 - 0.15]));
  return { ls, lb, map: (u, v, w) => [x0 + u * sx, y0 + v * sy, z0 + w * sz] };
}

const M = {};

/* ======================= prob — Гальтоны самбар, Пуассоны процесс, χ² тохирол ======================= */
M.prob = (X) => {
  const P = X.p, g8 = gate(8), BET = 0.42, LB = 5.4, WB = 4.6, XC = -5.0, YT = 2.55, ZT = -2.25, V0 = 0.45, VP = 3.15, TF = 1.4, CAP = 64, NX = 16, NMAX = 2000;
  const rm = room(X, { wx: 1.0, ww: 6.9, px: 6.05, pw: 2.9 }), W = rm.wall, PN = rm.panel;
  // ---- Гальтоны налуу самбар (локал: u — хөндлөн, −y — самбараар доош, z — гадаргуугийн нормаль)
  const bd = new T.Group(); bd.position.set(XC, YT, ZT); bd.rotation.x = -(Math.PI / 2 - BET); X.g.add(bd);
  const plate = new T.Mesh(new T.BoxGeometry(WB + 0.4, LB + 0.4, 0.1), own(X, "#f1f5f9", { r: 0.7 })); plate.position.set(0, -LB / 2, -0.05); bd.add(plate);
  for (const s of [-1, 1]) { const rl = new T.Mesh(new T.BoxGeometry(0.12, LB + 0.4, 0.34), own(X, "#1e3a8a", { r: 0.5 })); rl.position.set(s * (WB / 2 + 0.2), -LB / 2, 0.12); bd.add(rl); }
  const lip = new T.Mesh(new T.BoxGeometry(WB + 0.4, 0.12, 0.34), own(X, "#1e3a8a", { r: 0.5 })); lip.position.set(0, -LB - 0.14, 0.12); bd.add(lip);
  const cover = new T.Mesh(new T.PlaneGeometry(WB + 0.3, LB + 0.3), own(X, "#bfdbfe", { op: 0.1, r: 0.1 })); cover.position.set(0, -LB / 2, 0.3); bd.add(cover);
  for (const s of [-1, 1]) { const f = new T.Mesh(new T.BoxGeometry(1.2, 0.08, 0.3), own(X, "#475569", { m: 0.5 })); f.position.set(s * 0.68, 0.05, 0.12); f.rotation.z = s * -0.55; bd.add(f); }
  for (const [x, h, z] of [[XC - 2.4, YT, ZT], [XC + 2.4, YT, ZT], [XC - 2.4, YT - (LB + 0.2) * Math.sin(BET) - 0.05, ZT + LB * Math.cos(BET)], [XC + 2.4, YT - (LB + 0.2) * Math.sin(BET) - 0.05, ZT + LB * Math.cos(BET)]]) X.add(X.cyl(0.07, 0.08, h, "#64748b", { m: 0.6 }), x, 0, z);
  X.tag(plate, "Гальтоны самбар (quincunx): мөр бүрт бөмбөлөг баруун тийш p, зүүн тийш 1 − p магадлалтай хазайна");
  const pegG = new T.CylinderGeometry(0.045, 0.045, 0.2, 8); pegG.rotateX(Math.PI / 2); pegG.translate(0, 0, 0.1);
  const pegs = imesh(X, pegG, own(X, "#334155", { m: 0.7, r: 0.3 }), NX * (NX + 1) / 2, bd);
  const walls = imesh(X, boxG(0.03, 1, 0.26), own(X, "#94a3b8", { m: 0.4 }), NX + 2, bd);
  const colG = boxG(1, 1, 1); colG.translate(0, 0, 0.5);
  const cols = imesh(X, colG, own(X, "#ffffff", { r: 0.45, op: 0.85 }), NX + 1, bd);
  const balls = imesh(X, new T.SphereGeometry(0.075, 10, 8), own(X, "#f59e0b", { m: 0.6, r: 0.3 }), CAP, bd);
  for (let i = 0; i < CAP; i++) hide(balls, i);
  for (let k = 0; k <= NX; k++) { ccol(cols, k, "#3b82f6"); hide(cols, k); }
  const eLine = pline(X, NX + 1, "#ef4444", { parent: bd }), nLine = pline(X, 81, "#22d3ee", { parent: bd });
  X.tag(cols, "Хайрцаг k: эмпирик давтамж (багана), бином N·P(X = k) (улаан), хэвийн ойртолт (цэнхэр)");
  // ---- Пуассоны процесс: сервер рүү ирэх хүсэлтийн урсгал
  const ps = new T.Group(); X.g.add(ps); const PX0 = -7.2, PX1 = 0.6, PZ = 1.4, PY = 0.75;
  const pipe = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, PX1 - PX0, 20, 1, true), own(X, "#93c5fd", { op: 0.25, side: true })); pipe.rotation.z = Math.PI / 2; pipe.position.set((PX0 + PX1) / 2, PY, PZ); ps.add(pipe);
  const rack = X.rbox(1.0, 2.4, 1.0, 0.05, "#1f2937", { r: 0.4, m: 0.3 }); rack.position.set(PX1 + 0.6, 0, PZ); ps.add(rack);
  const rl = new T.Mesh(new T.BoxGeometry(0.7, 0.05, 0.02), own(X, "#22c55e", { e: "#22c55e", ei: 1.5 })); rl.position.set(PX1 + 0.6, 1.9, PZ + 0.51); ps.add(rl);
  const src = X.cyl(0.32, 0.32, 0.6, "#0ea5e9", { m: 0.4 }); src.rotation.z = Math.PI / 2; src.position.set(PX0 + 0.5, PY, PZ); ps.add(src);
  const pk = imesh(X, new T.SphereGeometry(0.1, 10, 8), own(X, "#facc15", { e: "#f59e0b", ei: 0.6 }), 80, ps); for (let i = 0; i < 80; i++) hide(pk, i);
  const NB = 24, ibar = imesh(X, boxG(0.26, 1, 0.3), own(X, "#ffffff", { r: 0.5 }), NB, ps); for (let j = 0; j < NB; j++) { ccol(ibar, j, "#38bdf8"); hide(ibar, j); }
  X.tag(rack, "Сервер: Δt интервал бүрт ирсэн хүсэлтийн тоо N(Δt) ~ Poisson(λΔt)"); X.tag(ibar, "Сүүлийн 24 интервалын хүсэлтийн тоо (өндөр ∝ k)");
  const lbT = X.label("", [PX0 + 1.4, 2.25, PZ]);

  let seed = 1, md = "galton", n = 10, p = 0.5, N = 500, kb = new Uint8Array(NMAX), cnt = new Float64Array(64), nd = 0, nrel = 0, acc = 0, tc = 0, run = false;
  const stt = new Float64Array(CAP);
  let pmx = 0.25, arr = new Float64Array(0), ic = new Int32Array(0), mu = 3, lam = 3, dT = 1, tm = 0, kmax = 12, chi = null, done = new Set();
  const dx = () => Math.min(0.42, WB / (n + 2)), dv = () => VP / n, Hc = () => LB - V0 - VP - 0.2;
  function gen() {
    md = pick(P.md, ["galton", "pois"], "galton"); n = clamp(+P.n | 0, 2, NX); p = clamp(+P.p, 0.02, 0.98); N = clamp(+P.N | 0, 20, NMAX); lam = clamp(+P.lam, 0.2, 20); dT = clamp(+P.dt, 0.1, 5); mu = lam * dT;
    const r = rng(seed); kb = new Uint8Array(N); const msk = new Uint32Array(N);
    for (let i = 0; i < N; i++) { let m = 0, k = 0; for (let j = 0; j < n; j++) if (r() < p) { m |= 1 << j; k++; } msk[i] = m; kb[i] = k; }
    gen.msk = msk;
    const rp = rng(seed ^ 0x5bd1e995), Tm = N * dT, a = []; let t = 0; for (;;) { t += -Math.log(1 - rp()) / lam; if (t > Tm || a.length > 200000) break; a.push(t); }
    arr = Float64Array.from(a); ic = new Int32Array(N); for (const v of arr) { const j = Math.floor(v / dT); if (j < N) ic[j]++; }
    kmax = Math.max(4, Math.ceil(mu + 4.5 * Math.sqrt(mu) + 2)); let mx = 0; for (let j = 0; j < N; j++) mx = Math.max(mx, ic[j]); kmax = Math.min(63, Math.max(kmax, mx));
    pmx = Math.max(...pmf()); nd = nrel = 0; acc = 0; tc = 0; tm = 0; run = false; chi = null; layout(); recount(); X.act("run", { n: "Эхлүүлэх", on: false, icon: "play" });
  }
  function layout() {
    bd.visible = md === "galton"; ps.visible = md === "pois"; const ddx = dx(), ddv = dv(); let q = 0;
    for (let r = 0; r < NX; r++) for (let j = 0; j <= r; j++, q++) { if (r < n) put(pegs, q, (j - r / 2) * ddx, -(V0 + r * ddv), 0); else hide(pegs, q); }
    for (let k = 0; k <= NX + 1; k++) { if (k <= n + 1) put(walls, k, (k - (n + 1) / 2) * ddx, -LB, 0, 1, Hc() + 0.1, 1); else hide(walls, k); }
    upd(pegs); upd(walls);
  }
  function recount() {
    cnt.fill(0); if (md === "galton") for (let i = 0; i < nd; i++) cnt[kb[i]]++; else for (let j = 0; j < nd; j++) cnt[Math.min(kmax, ic[j])]++;
    drawBins(); rm.dirtyW = rm.dirtyP = true;
  }
  const pmf = () => { const a = []; if (md === "galton") for (let k = 0; k <= n; k++) a.push(dbinom(k, n, p)); else { let s = 0; for (let k = 0; k < kmax; k++) { const v = dpois(k, mu); a.push(v); s += v; } a.push(Math.max(0, 1 - s)); } return a; };
  function stats() {
    let s = 0, s2 = 0, s3 = 0; const K = md === "galton" ? n : kmax; for (let k = 0; k <= K; k++) s += k * cnt[k]; const m = nd ? s / nd : NaN;
    for (let k = 0; k <= K; k++) { s2 += (k - m) ** 2 * cnt[k]; s3 += (k - m) ** 3 * cnt[k]; }
    const v = nd > 1 ? s2 / (nd - 1) : NaN, g1 = nd > 2 ? (s3 / nd) / Math.pow(s2 / nd, 1.5) : NaN;
    const E = md === "galton" ? n * p : mu, V = md === "galton" ? n * p * (1 - p) : mu, G = md === "galton" ? (1 - 2 * p) / Math.sqrt(V) : 1 / Math.sqrt(mu);
    return { m, v, g1, E, V, G, D: v / m };
  }
  function drawBins() {
    if (md !== "galton") return;
    const pr = pmf(), ddx = dx(), H = Hc(), ref = Math.max(1, N * Math.max(...pr), ...Array.from(cnt.subarray(0, n + 1))), sc = H / ref, base = -LB;
    for (let k = 0; k <= NX; k++) { if (k > n || !cnt[k]) { hide(cols, k); continue; } put(cols, k, (k - n / 2) * ddx, base, 0.02, ddx * 0.82, cnt[k] * sc, 0.22); ccol(cols, k, heat(0.15 + 0.7 * k / n)); }
    upd(cols);
    eLine.set(pr.map((q, k) => [(k - n / 2) * ddx, base + Math.max(1, nd) * q * sc, 0.3]));
    const sg = Math.sqrt(n * p * (1 - p)), pts = []; for (let i = 0; i <= 80; i++) { const k = -0.5 + (n + 1) * i / 80; pts.push([(k - n / 2) * ddx, base + Math.max(1, nd) * phi((k - n * p) / sg) / sg * sc, 0.32]); } nLine.set(pts);
  }
  const BP = [0, 0, 0];
  function ballPos(i, f) {
    const m = gen.msk[i], ddx = dx(), ddv = dv(), S = f * (n + 1), r = Math.min(n, Math.floor(S)), fr = S - r;
    let R = 0; for (let j = 0; j < r; j++) if (m & (1 << j)) R++;
    const uA = (R - r / 2) * ddx, vA = V0 + (r - 0.5) * ddv;
    if (r < n) { const R1 = R + ((m >> r) & 1), uB = (R1 - (r + 1) / 2) * ddx, s = fr * fr * (3 - 2 * fr); BP[0] = lerp(uA, uB, s); BP[1] = -(vA + ddv * fr); BP[2] = 0.085 + 0.12 * Math.sin(Math.PI * fr); return BP; }
    const k = kb[i], top = LB - cnt[k] * Hc() / Math.max(1, N * pmx, cnt[k]); BP[0] = uA; BP[1] = -lerp(vA, Math.max(vA, top - 0.08), fr * fr); BP[2] = 0.085; return BP;
  }
  function land(i) { cnt[kb[i]]++; }
  function runChi() {
    if (nd < 20) { X.note("χ² шалгуурт хамгийн багадаа 20 ажиглалт хэрэгтэй — эхлээд түүвэр цуглуул", true); return; }
    const est = md === "pois" && P.est ? 1 : 0, pr = md === "pois" && est ? (() => { const st = stats(), a = []; let s = 0; for (let k = 0; k < kmax; k++) { const v = dpois(k, st.m); a.push(v); s += v; } a.push(Math.max(0, 1 - s)); return a; })() : pmf();
    const O = Array.from(cnt.subarray(0, pr.length)); chi = chi2gof(O, pr, nd, est); chi.crit = chi.df > 0 ? chiInv(1 - +P.alpha, chi.df) : NaN; chi.rej = chi.p < +P.alpha; chi.est = est; chi.md = md;
    X.step(md === "galton" ? 2 : 4); rm.dirtyW = true;
    const st = stats();
    X.row([md === "galton" ? "Бином (Гальтон)" : `Пуассон${est ? " (λ үнэлсэн)" : ""}`, md === "galton" ? `n = ${n}` : `λΔt = ${nf(mu, 2)}`, md === "galton" ? +p.toFixed(2) : "—", nd, `${nf(st.m, 3)} (${nf(st.E, 3)})`, `${nf(st.v, 3)} (${nf(st.V, 3)})`, +chi.x2.toFixed(3), chi.df, pf(chi.p), chi.rej ? "H0 татгалзав" : "H0 хүлээв"]);
    X.result(`<b>χ² тохирлын шалгуур</b> (${chi.cls.length} ангилал, хүлээгдэх ≥ 5 болтол нэгтгэсэн): χ² = ${nf(chi.x2, 3)}, df = ${chi.df}${est ? " (λ-г өгөгдлөөс үнэлсэн тул −1)" : ""}, χ²<sub>крит</sub>(${+P.alpha}) = ${nf(chi.crit, 3)}, p = ${pf(chi.p)} → ${chi.rej ? `<b>H0-г татгалзана</b> — эмпирик давтамж онолын ${md === "galton" ? "B(n, p)" : "Poisson"} тархалтаас статистикийн хувьд ялгаатай` : "<b>H0-г татгалзах үндэслэлгүй</b> — ажиглалт онолын тархалттай нийцэж байна"}. Түүврийн дундаж ${nf(st.m, 3)} (онол ${nf(st.E, 3)}), дисперс ${nf(st.v, 3)} (онол ${nf(st.V, 3)})${md === "pois" ? `, тархалтын индекс s²/x̄ = ${nf(st.D, 3)} (Пуассонд 1)` : `, np(1 − p) = ${nf(st.V, 2)} ${st.V >= 5 ? "≥ 5 — хэвийн ойртолт хүчинтэй" : "< 5 — хэвийн ойртолт муу"}`}.`);
  }
  function setChart() {
    const cv = P.cv, pr = pmf(), st = stats();
    if (cv === "lln") {
      X.chartCfg({ x: md === "galton" ? "Бернуллийн туршилтын тоо N·n" : "Интервалын тоо", y: md === "galton" ? "p̂ = баруун хазайлтын хувь" : "λ̂, 1/с", type: "line", series: [{ n: md === "galton" ? "p̂" : "λ̂", c: "#2563eb" }, { n: "±1.96σ", c: "#94a3b8" }, { n: "", c: "#94a3b8" }], lines: [{ y: md === "galton" ? p : lam, n: md === "galton" ? "p" : "λ", c: "#dc2626" }], xr: null, yr: null, logy: false });
      const a = [], b = [], c = []; let s = 0; const step = Math.max(1, Math.floor(nd / 150));
      for (let i = 0; i < nd; i++) { s += md === "galton" ? kb[i] : ic[i]; if ((i + 1) % step && i !== nd - 1) continue; const m = i + 1;
        if (md === "galton") { const t = m * n, e = 1.96 * Math.sqrt(p * (1 - p) / t); a.push([t, s / t]); b.push([t, p + e]); c.push([t, p - e]); }
        else { const e = 1.96 * Math.sqrt(lam / (m * dT)); a.push([m, s / (m * dT)]); b.push([m, lam + e]); c.push([m, lam - e]); } }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); return;
    }
    if (cv === "gap" && md === "pois") {
      const tEnd = nd * dT, gaps = []; let prev = 0; for (const v of arr) { if (v > tEnd) break; gaps.push(v - prev); prev = v; }
      const mx = 5 / lam, nb = 20, h = new Float64Array(nb); for (const g of gaps) { const j = Math.floor(g / mx * nb); if (j < nb) h[j]++; }
      X.chartCfg({ x: "Завсрын хугацаа τ, с", y: "Нягт", type: "both", series: [{ n: "Эмпирик", c: "#2563eb" }, { n: "λe^(−λτ)", c: "#dc2626" }], lines: [{ x: 1 / lam, n: "1/λ", c: "#16a34a" }], xr: [0, mx], yr: null, logy: false });
      X.plotSet(0, Array.from(h, (v, j) => [(j + 0.5) * mx / nb, gaps.length ? v / gaps.length / (mx / nb) : 0])); X.plotSet(1, Array.from({ length: 41 }, (_, i) => { const t = i / 40 * mx; return [t, lam * Math.exp(-lam * t)]; })); X.plotSet(2, []); return;
    }
    X.chartCfg({ x: md === "galton" ? "k — баруун хазайлтын тоо (хайрцаг)" : "k — Δt-д ирсэн хүсэлт", y: "Харьцангуй давтамж", type: "both", series: [{ n: "Эмпирик", c: "#2563eb" }, { n: md === "galton" ? "B(n, p)" : "Poisson(λΔt)", c: "#dc2626" }, { n: md === "galton" ? "N(np, np(1−p))" : "", c: "#06b6d4" }], lines: [], xr: null, yr: null, logy: false });
    const K = md === "galton" ? n : kmax; X.plotSet(0, nd ? Array.from({ length: K + 1 }, (_, k) => [k, cnt[k] / nd]) : []); X.plotSet(1, pr.map((q, k) => [k, q]));
    X.plotSet(2, md === "galton" ? Array.from({ length: 61 }, (_, i) => { const k = -0.5 + (n + 1) * i / 60, sg = Math.sqrt(st.V); return [k, phi((k - st.E) / sg) / sg]; }) : []);
  }
  function drawWall() {
    rm.dirtyW = false; const pr = pmf(), st = stats(), K = pr.length - 1;
    W.set((c, w, h) => {
      const ymax = Math.max(...pr, ...Array.from(cnt.subarray(0, K + 1), (v) => nd ? v / nd : 0)) * 1.12;
      const fr = frame(c, 78, 58, 640, h - 140, { xr: [-0.7, K + 0.7], yr: [0, ymax], t: md === "galton" ? `Бином B(${n}; ${p.toFixed(2)}) ба эмпирик давтамж, N = ${nd}` : `Poisson(λΔt = ${nf(mu, 2)}) ба эмпирик, ${nd} интервал`, xl: "k", yl: "P(X = k)" });
      fr.clip(); const bw = Math.max(3, (fr.sx(1) - fr.sx(0)) * 0.7);
      for (let k = 0; k <= K; k++) { const v = nd ? cnt[k] / nd : 0; c.fillStyle = "rgba(59,130,246,.75)"; c.fillRect(fr.sx(k) - bw / 2, fr.sy(v), bw, fr.sy(0) - fr.sy(v)); }
      polyl(c, pr.map((q, k) => [fr.sx(k), fr.sy(q)]), "#ef4444", 2.5); pr.forEach((q, k) => dot(c, fr.sx(k), fr.sy(q), 5, "#ef4444"));
      if (md === "galton") { const sg = Math.sqrt(st.V), pts = []; for (let i = 0; i <= 120; i++) { const k = -0.7 + (K + 1.4) * i / 120; pts.push([fr.sx(k), fr.sy(phi((k - st.E) / sg) / sg)]); } polyl(c, pts, "#22d3ee", 2.5, [8, 6]); }
      fr.un();
      const x0 = 790; txt(c, "χ² тохирлын хүснэгт", x0, 40, { f: F(20, 800), c: "#f1f5f9" });
      if (!chi || chi.md !== md) { txt(c, "«χ² шалгуур» товчийг дарж", x0, 84, { f: F(18, 600), c: "#94a3b8" }); txt(c, "H0: тархалт онолынхтой тохирно", x0, 114, { f: F(18, 600), c: "#94a3b8" }); }
      else {
        txt(c, "k", x0, 76, { f: F(17, 800), c: "#93c5fd" }); txt(c, "O", x0 + 150, 76, { a: "right", f: F(17, 800), c: "#93c5fd" }); txt(c, "E", x0 + 270, 76, { a: "right", f: F(17, 800), c: "#93c5fd" }); txt(c, "(O−E)²/E", x0 + 450, 76, { a: "right", f: F(17, 800), c: "#93c5fd" });
        const rows = chi.cls.slice(0, 11), lh = Math.min(30, (h - 230) / Math.max(1, rows.length));
        rows.forEach((q, i) => { const y = 106 + i * lh, lb = q.a === q.b ? String(q.a) : q.b === K && md === "pois" ? `≥ ${q.a}` : `${q.a}–${q.b}`; txt(c, lb, x0, y, { f: F(17, 600) }); txt(c, String(q.o), x0 + 150, y, { a: "right", f: F(17, 600) }); txt(c, nf(q.e, 1), x0 + 270, y, { a: "right", f: F(17, 600) }); txt(c, nf((q.o - q.e) ** 2 / q.e, 3), x0 + 450, y, { a: "right", f: F(17, 700), c: "#fde68a" }); });
        const yb = h - 104; kv(c, [["χ² / df", `${nf(chi.x2, 3)} / ${chi.df}`], ["χ²крит / p", `${nf(chi.crit, 2)} / ${pf(chi.p)}`, chi.rej ? "#fca5a5" : "#86efac"], ["Шийдвэр (α = " + P.alpha + ")", chi.rej ? "H0 татгалзана" : "H0 хүлээнэ", chi.rej ? "#fca5a5" : "#86efac"]], x0, yb, 450, 32, 18);
      }
    });
  }
  function drawPanel() {
    rm.dirtyP = false; const st = stats();
    PN.set((c, w, h) => {
      txt(c, "УДИРДЛАГЫН САМБАР", 30, 40, { f: F(26, 800), c: "#38bdf8" }); txt(c, md === "galton" ? "Гальтоны самбар · бином" : "Пуассоны процесс", 30, 80, { f: F(22, 700), c: "#fde68a", mw: w - 60 });
      c.fillStyle = "#1e293b"; c.fillRect(30, 104, w - 60, 22); c.fillStyle = run ? "#22c55e" : "#38bdf8"; c.fillRect(30, 104, (w - 60) * nd / Math.max(1, N), 22);
      txt(c, `${nd} / ${N}`, w / 2, 115, { a: "center", f: F(17, 800), c: "#0f172a" });
      kv(c, [["Дундаж x̄ (онол)", `${nf(st.m, 3)} (${nf(st.E, 3)})`], ["Дисперс s² (онол)", `${nf(st.v, 3)} (${nf(st.V, 3)})`], ["Хазгай γ₁ (онол)", `${nf(st.g1, 3)} (${nf(st.G, 3)})`],
        md === "galton" ? ["np(1 − p)", `${nf(st.V, 2)} ${st.V >= 5 ? "≥ 5" : "< 5"}`, st.V >= 5 ? "#86efac" : "#fca5a5"] : ["s²/x̄ (индекс)", nf(st.D, 3)],
        md === "galton" ? ["p̂ (Σk / N·n)", nf(nd ? st.m / n : NaN, 4)] : ["λ̂ = Σk / (N·Δt)", nf(nd ? st.m / dT : NaN, 3) + " /с"],
        ["χ² p-утга", chi && chi.md === md ? pf(chi.p) : "—", chi && chi.md === md ? (chi.rej ? "#fca5a5" : "#86efac") : null]], 30, 168, w - 60, Math.min(52, (h - 190) / 6), 22);
    });
  }
  function frameBalls() {
    if (md !== "galton") return; let q = 0;
    for (let i = nd; i < nrel && q < CAP; i++, q++) { const f = clamp((tc - stt[i % CAP]) / TF, 0, 1), b = ballPos(i, f); put(balls, q, b[0], b[1], b[2]); }
    for (; q < CAP; q++) hide(balls, q); upd(balls);
  }
  function framePois() {
    if (md !== "pois") return; const TT = Math.max(dT * 0.6, 1.2 * clamp(+P.spd, 1, 60) * dT); let q = 0;
    let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] <= tm) lo = m + 1; else hi = m; }
    for (let j = lo; j < arr.length && arr[j] <= tm + TT && q < 80; j++, q++) put(pk, q, lerp(PX0, PX1, 1 - (arr[j] - tm) / TT), PY, PZ);
    for (; q < 80; q++) hide(pk, q); upd(pk);
    const ref = Math.max(1, mu + 3 * Math.sqrt(mu)), x0 = PX0 + 0.3, sp = (PX1 - PX0 - 0.4) / NB;
    for (let j = 0; j < NB; j++) { const idx = nd - NB + j; if (idx < 0) { hide(ibar, j); continue; } const v = ic[idx]; put(ibar, j, x0 + j * sp, 0, PZ - 1.1, 1, Math.max(0.01, 1.6 * v / ref), 1); ccol(ibar, j, heat(clamp(0.5 + (v - mu) / (4 * Math.sqrt(mu) + 1e-9), 0, 1))); }
    upd(ibar); setL(lbT, `t = ${nf(tm, 1)} с · интервал ${nd}/${N} · сүүлийн k = ${nd ? ic[nd - 1] : "—"}`);
  }
  function finish() { run = false; X.act("run", { n: "Эхлүүлэх", on: false, icon: "play" }); X.step(1); setChart(); rm.dirtyW = rm.dirtyP = true; }

  const I = {
    title: "Магадлалын туршилт: Гальтоны самбар (Бернулли → бином → хэвийн), Пуассоны процесс ба χ² тохирлын шалгуур",
    goal: "Налуу <b>Гальтоны самбар</b> дээр n мөр шаас дамжсан бөмбөлгийн хайрцгийн давтамжийг <b>бином B(n, p)</b> ба <b>хэвийн N(np, np(1−p))</b> ойртолттой харьцуулах; серверт ирэх хүсэлтийн <b>Пуассоны процесс</b>-ийн интервалын тоо ~ Poisson(λΔt), завсрын хугацаа ~ Exp(λ) болохыг шалгах; <b>χ² тохирлын шалгуур</b>-аар H0-г α түвшинд шийдэх; <b>их тооны хууль</b>-иар p̂ → p нийлэхийг харах.",
    kit: ["Налуу Гальтоны самбар (quincunx): 2–16 мөр шаа, n + 1 хайрцаг", "2000 хүртэл ган бөмбөлөг (seed-тэй Бернуллийн замнал)", "Сервер рүү ирэх хүсэлтийн урсгал (Пуассоны процесс), интервалын тоолуур", "Графикийн хана: эмпирик ба онолын тархалт, χ² хүснэгт", "Удирдлагын самбар: момент, хазгай, тархалтын индекс"],
    theory: "<p><b>Бернулли → бином:</b> мөр бүрт бөмбөлөг баруун тийш p магадлалтай хазайна (бие даасан Бернуллийн туршилт). Хайрцгийн дугаар X = Σ ξ<sub>i</sub> ~ B(n, p): P(X = k) = C(n, k)·p<sup>k</sup>(1 − p)<sup>n−k</sup>, E X = np, D X = np(1 − p), γ<sub>1</sub> = (1 − 2p)/√(np(1 − p)). <b>Муавр–Лапласын теорем:</b> np(1 − p) ≥ 5 үед X ≈ N(np, np(1 − p)) (тасралтгүйн засвар ±0.5).</p>" +
      "<p><b>Пуассоны процесс</b> (эрчим λ): Δt интервалд ирэх тоо N(Δt) ~ Poisson(μ = λΔt), P(N = k) = μ<sup>k</sup>e<sup>−μ</sup>/k!, E = D = μ (тархалтын индекс s²/x̄ ≈ 1); завсрын хугацаа τ ~ Exp(λ), f(τ) = λe<sup>−λτ</sup>, E τ = 1/λ (санах ойгүй шинж).</p>" +
      "<p><b>χ² тохирлын шалгуур</b> (Пирсон): χ² = Σ (O<sub>k</sub> − E<sub>k</sub>)²/E<sub>k</sub>, E<sub>k</sub> = N·p<sub>k</sub>; E<sub>k</sub> &lt; 5 ангиллыг хөршид нь нэгтгэнэ; df = m − 1 − r (r — өгөгдлөөс үнэлсэн параметр). χ² &gt; χ²<sub>1−α</sub>(df) буюу p &lt; α бол H0-г татгалзана. <b>Их тооны хууль:</b> p̂<sub>N</sub> → p, алдааны хүрээ ±1.96√(p(1 − p)/N). Нэр томьёо — ISO 3534-1:2006 (магадлал ба ерөнхий статистикийн нэр томьёо).</p>",
    safety: "Өгөгдөл seed-тэй загварчлалын туршилт. Бодит туршилтад физик самбарын шаа, налуу, бөмбөлгийн мөргөлдөөн бие даасан байдлыг зөрчиж болно — χ² шалгуураар загварын таамаглалыг шалгах нь үүний тулд. Олон удаа шалгаж «тохирох» үр дүн сонгох (p-hacking) нь I төрлийн алдааг өсгөнө.",
    steps: ["Мөрийн тоо n ба хазайлтын магадлал p-г сонгож, бөмбөлгүүдийг гаргана", "Хайрцгийн давтамжийг B(n, p) ба хэвийн ойртолттой харьцуулна (N бүтэн)", "χ² тохирлын шалгуураар H0: X ~ B(n, p)-г α түвшинд шалгана", "Их тооны хуулийн графикаар p̂ → p нийлэлт ба ±1.96σ хүрээг ажиглана", "Пуассоны процесст шилжиж, интервалын тоог χ²-аар, завсрын хугацааг Exp(λ)-тэй шалгана", "Үр дүнг бүртгэж, хэвийн ойртолтын нөхцөл np(1 − p) ≥ 5-ыг дүгнэнэ"],
    params: [
      { k: "md", n: "Загвар", opts: [["galton", "Гальтоны самбар (бином)"], ["pois", "Пуассоны процесс (хүсэлтийн урсгал)"]], v: "galton" },
      { k: "n", n: "Шааны мөр n", min: 2, max: 16, step: 1, v: 10 },
      { k: "p", n: "Баруун хазайх магадлал p", min: 0.05, max: 0.95, step: 0.01, v: 0.5 },
      { k: "N", n: "Түүврийн хэмжээ N (бөмбөлөг / интервал)", min: 20, max: 2000, step: 10, v: 500 },
      { k: "lam", n: "Эрчим λ", u: "1/с", min: 0.2, max: 12, step: 0.1, v: 3 },
      { k: "dt", n: "Интервал Δt", u: "с", min: 0.2, max: 4, step: 0.1, v: 1 },
      { k: "est", n: "λ-г өгөгдлөөс үнэлэх (df − 1)", bool: true, v: false },
      { k: "alpha", n: "Ач холбогдлын түвшин α", opts: [["0.01", "0.01"], ["0.05", "0.05"], ["0.1", "0.10"]], v: "0.05" },
      { k: "spd", n: "Хурд (бөмбөлөг эсвэл интервал / с)", min: 1, max: 30, step: 1, v: 12 },
      { k: "cv", n: "График", opts: [["dist", "Эмпирик ба онолын тархалт"], ["lln", "Их тооны хууль (p̂, λ̂)"], ["gap", "Завсрын хугацаа (Пуассон)"]], v: "dist" },
    ],
    actions: [{ k: "run", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "all", n: "Бүгдийг шууд гүйцээх", icon: "zap" }, { k: "chi", n: "χ² шалгуур", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "k", y: "Харьцангуй давтамж", type: "both", series: [{ n: "Эмпирик" }, { n: "Онол" }, { n: "Хэвийн" }] },
    cols: ["Загвар", "n / λΔt", "p", "N", "x̄ (онол)", "s² (онол)", "χ²", "df", "p-утга", "Шийдвэр"],
    view: { pos: [0.2, 8.4, 14.2], target: [-0.6, 1.6, -0.6] },
    reset() { seed = newSeed(); done = new Set(); gen(); setChart(); X.result(null); },
    onParam(k) {
      if (k === "cv") { if (P.cv === "lln") X.step(3); if (P.cv === "gap" && md !== "pois") X.note("Завсрын хугацааны график зөвхөн Пуассоны процесст — «Загвар»-ыг сольно уу"); setChart(); return; }
      if (k === "alpha" || k === "spd") { rm.dirtyW = rm.dirtyP = true; return; }
      if (k === "est") { chi = null; rm.dirtyW = rm.dirtyP = true; return; }
      gen(); setChart();
    },
    onAction(k) {
      if (k === "run") { if (nd >= N) gen(); run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run, icon: run ? "pause" : "play" }); if (run) X.step(md === "galton" ? 0 : 4); }
      else if (k === "all") { if (md === "galton") { for (let i = nd; i < N; i++) land(i); nd = nrel = N; frameBalls(); drawBins(); } else { tm = N * dT; nd = N; recount(); framePois(); } X.step(md === "galton" ? 0 : 4); finish(); }
      else if (k === "chi") runChi();
      else if (k === "rec") { const st = stats(); if (!nd) { X.note("Бүртгэх өгөгдөл алга — эхлээд түүвэр цуглуул", true); return; }
        X.row([md === "galton" ? "Бином (Гальтон)" : "Пуассон", md === "galton" ? `n = ${n}` : `λΔt = ${nf(mu, 2)}`, md === "galton" ? +p.toFixed(2) : "—", nd, `${nf(st.m, 3)} (${nf(st.E, 3)})`, `${nf(st.v, 3)} (${nf(st.V, 3)})`, chi && chi.md === md ? +chi.x2.toFixed(3) : "—", chi && chi.md === md ? chi.df : "—", chi && chi.md === md ? pf(chi.p) : "—", chi && chi.md === md ? (chi.rej ? "H0 татгалзав" : "H0 хүлээв") : "шалгаагүй"]);
        done.add(md); if (done.has("galton") && done.has("pois")) X.step(5); }
      else if (k === "new") { seed = newSeed(); gen(); setChart(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const spd = clamp(+P.spd, 1, 30);
      if (run) {
        if (md === "galton") {
          tc += dt; acc += dt * spd; let ch = false;
          while (acc >= 1 && nrel < N && nrel - nd < CAP - 2) { stt[nrel % CAP] = tc; nrel++; acc -= 1; }
          if (nrel >= N) acc = 0;
          while (nd < nrel && tc - stt[nd % CAP] >= TF) { land(nd); nd++; ch = true; }
          frameBalls(); if (ch) { drawBins(); rm.dirtyW = rm.dirtyP = true; }
          if (nd >= N) finish();
        } else {
          tm += dt * spd * dT; const k = Math.min(N, Math.floor(tm / dT)); if (k !== nd) { for (let j = nd; j < k; j++) cnt[Math.min(kmax, ic[j])]++; nd = k; rm.dirtyW = rm.dirtyP = true; }
          framePois(); if (nd >= N) { tm = N * dT; finish(); }
        }
      }
      if ((rm.dirtyW || rm.dirtyP) && g8(dt)) { if (rm.dirtyW) { drawWall(); setChart(); } if (rm.dirtyP) drawPanel(); }
    },
    read() { const st = stats(); return [["Загвар", md === "galton" ? `B(${n}; ${p.toFixed(2)})` : `Poisson(${nf(mu, 2)})`], ["Ажиглалт", `${nd} / ${N}`], ["x̄ / онол", `${nf(st.m, 3)} / ${nf(st.E, 3)}`], ["s² / онол", `${nf(st.v, 3)} / ${nf(st.V, 3)}`], ["χ² p-утга", chi && chi.md === md ? pf(chi.p) : "—"]]; },
    busy: () => run && nd < N,
    snap: () => ({ seed, nd, run, tm }),
    load(s) {
      if (!s) return; const ns = seedOf(s.seed, seed);
      if (ns !== seed) { seed = ns; gen(); }
      const k = clamp(+s.nd | 0, 0, N);
      if (k !== nd) { nd = nrel = k; tc = 0; acc = 0; tm = md === "pois" ? clamp(fin(+s.tm, k * dT), k * dT, N * dT) : 0; recount(); frameBalls(); framePois(); }
      const r = !!s.run && nd < N; if (r !== run) { run = r; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run, icon: run ? "pause" : "play" }); }
      rm.dirtyW = rm.dirtyP = true;
    },
    dispose() { },
  };
  return I;
};

/* ======================= dist — тасралтгүй тархалт: 3D гадаргуу, MLE, Q–Q, KS, ТХТ ======================= */
const DN = { norm: "Хэвийн N(μ, σ²)", unif: "Жигд U(a, b)", exp: "Экспоненциал Exp(x₀, β)", gam: "Гамма Γ(k, θ)" };
function dpdf(d, x, a, s, k) { const y = (x - a) / s; return d === "norm" ? phi(y) / s : d === "unif" ? (y >= 0 && y <= 1 ? 1 / s : 0) : d === "exp" ? (y < 0 ? 0 : Math.exp(-y) / s) : (y <= 0 ? 0 : Math.exp((k - 1) * Math.log(y) - y - lgam(k)) / s); }
function dcdf(d, x, a, s, k) { const y = (x - a) / s; return d === "norm" ? Phi(y) : d === "unif" ? clamp(y, 0, 1) : d === "exp" ? (y <= 0 ? 0 : 1 - Math.exp(-y)) : ginc(k, Math.max(0, y), false); }
function dq(d, u, a, s, k) { u = clamp(u, 1e-9, 1 - 1e-9); return d === "norm" ? a + s * zInv(u) : d === "unif" ? a + s * u : d === "exp" ? a - s * Math.log(1 - u) : a + s * qinv((y) => ginc(k, Math.max(0, y), false), u, 0, k + 10 * Math.sqrt(k) + 5); }
function dmom(d, a, s, k) { return d === "norm" ? [a, s * s, 0, 0] : d === "unif" ? [a + s / 2, s * s / 12, 0, -1.2] : d === "exp" ? [a + s, s * s, 2, 6] : [a + k * s, k * s * s, 2 / Math.sqrt(k), 6 / k]; }
function ddraw(d, r, a, s, k) { return d === "norm" ? a + s * r.g() : d === "unif" ? a + s * r() : d === "exp" ? a - s * Math.log(1 - r()) : a + s * rgamma(r, k); }

M.dist = (X) => {
  const P = X.p, g8 = gate(8), NXs = 72, NZs = 28, SX0 = -7.3, SXW = 7.4, SZ0 = -1.2, SZD = 3.0, HS = 1.8, ZH = 2.75, ZM = 2.25, ZR = 3.2, NBIN = 40, NR = isLow() ? 800 : 2000, RC = 600;
  const rm = room(X), W = rm.wall, PN = rm.panel;
  const ax = axes3(X, { x0: SX0, y0: 0, z0: SZ0, sx: SXW, sy: HS * 1.25, sz: SZD, n: 6, names: ["x", "f(x)", "θ"] });
  const sg = new T.PlaneGeometry(1, 1, NXs - 1, NZs - 1), spos = sg.attributes.position, scol = new Float32Array(NXs * NZs * 3); sg.setAttribute("color", new T.BufferAttribute(scol, 3));
  const surf = new T.Mesh(sg, own(X, "#ffffff", { vc: true, r: 0.55, side: true })); surf.castShadow = true; X.g.add(surf);
  X.tag(surf, "Нягтын гадаргуу f(x; θ): хөндлөн — x, гүн — параметр θ (σ, β эсвэл k), цагаан шугам — одоогийн θ");
  const slice = pline(X, NXs, "#ffffff"), fitL = pline(X, 121, "#f43f5e"), trueL = pline(X, 121, "#fde047");
  const hb = imesh(X, boxG(1, 1, 0.34), own(X, "#60a5fa", { r: 0.5 }), NBIN), mb = imesh(X, boxG(1, 1, 0.3), own(X, "#fb923c", { r: 0.5 }), NBIN);
  for (let i = 0; i < NBIN; i++) { hide(hb, i); hide(mb, i); }
  const rug = dots(X, NR, 0.045, null, { lo: true });
  X.tag(hb, "Түүврийн гистограмм (нягтын масштаб): шар — үнэн f(x), ягаан — MLE-ээр тааруулсан f(x)"); X.tag(mb, "ТХТ: m хэмжээтэй түүврийн дунджийн гистограмм (өөрийн масштаб)");
  const lbS = X.label("", [SX0 + SXW, HS * 1.3, SZ0]);

  let seed = 1, d = "norm", a = 0, s = 1, k = 2, n = 200, x = new Float64Array(0), est = null, ks = null, qq = null, clt = null, dom = [-4, 4], fref = 1, hist = null, seen = new Set();
  const TH = () => d === "gam" ? [0.5, 10, k, "k"] : [0.3, 4, s, d === "norm" ? "σ" : d === "unif" ? "b − a" : "β"];
  const wx = (v) => SX0 + (v - dom[0]) / (dom[1] - dom[0]) * SXW;
  const pn = (q) => d === "norm" ? [["μ", q.a], ["σ", q.s]] : d === "unif" ? [["a", q.a], ["b", q.a + q.s]] : d === "exp" ? [["x₀", q.a], ["β", q.s]] : [["k", q.k], ["θ", q.s]];
  const pstr = (q, dd = 3) => pn(q).map(([nm, v]) => `${nm} = ${nf(v, dd)}`).join(", ");
  function sample() {
    d = pick(P.d, Object.keys(DN), "norm"); a = clamp(+P.loc, -5, 5); s = clamp(+P.sc, 0.3, 4); k = clamp(+P.k, 0.5, 10); n = clamp(+P.n | 0, 10, 2000);
    const r = rng(seed); x = new Float64Array(n); for (let i = 0; i < n; i++) x[i] = ddraw(d, r, a, s, k);
    let lo = dq(d, 0.001, a, s, k), hi = dq(d, 0.999, a, s, k); if (d === "unif") { lo = a - 0.12 * s; hi = a + 1.12 * s; }
    for (let i = 0; i < n; i++) { if (x[i] < lo) lo = x[i]; if (x[i] > hi) hi = x[i]; } const pad = (hi - lo) * 0.04; dom = [lo - pad, hi + pad];
    const q02 = d === "gam" ? dq(d, 0.02, a, s, k) : dom[0]; fref = 1e-9; for (let j = 0; j < 200; j++) { const v = lerp(dom[0], dom[1], j / 199); if (v >= q02) fref = Math.max(fref, dpdf(d, v, a, s, k)); }
    est = null; ks = null; qq = null; clt = null; build(); fitAll(); runClt(false);
  }
  const hY = (f) => (f > 0 ? Math.min(f / fref, 1.25) : 0) * HS;
  function build() {
    const [t0, t1, tc] = TH();
    for (let i = 0; i < NZs; i++) { const th = lerp(t0, t1, i / (NZs - 1)), z = SZ0 + SZD * i / (NZs - 1);
      for (let j = 0; j < NXs; j++) { const xv = lerp(dom[0], dom[1], j / (NXs - 1)), f = d === "gam" ? dpdf(d, xv, a, s, th) : dpdf(d, xv, a, th, k), y = hY(f), q = i * NXs + j;
        spos.setXYZ(q, wx(xv), y, z); _c.setStyle(heat(y / (HS * 1.25))); _c.convertSRGBToLinear(); scol[q * 3] = _c.r; scol[q * 3 + 1] = _c.g; scol[q * 3 + 2] = _c.b; } }
    spos.needsUpdate = true; sg.attributes.color.needsUpdate = true; sg.computeVertexNormals(); sg.computeBoundingSphere();
    const zc = SZ0 + SZD * (tc - t0) / (t1 - t0), pts = []; for (let j = 0; j < NXs; j++) { const xv = lerp(dom[0], dom[1], j / (NXs - 1)); pts.push([wx(xv), hY(dpdf(d, xv, a, s, k)) + 0.02, zc]); } slice.set(pts);
    setL(ax.lb[2], `${TH()[3]}: ${nf(t0, 1)} → ${nf(t1, 1)}`); setL(lbS, `${TH()[3]} = ${nf(tc, 2)}`);
    // гистограмм (Фридман–Диаконис)
    const xs = Float64Array.from(x).sort(), iqr = xs[Math.floor(0.75 * (n - 1))] - xs[Math.floor(0.25 * (n - 1))], h0 = 2 * Math.max(iqr, 1e-6) * Math.pow(n, -1 / 3);
    const nb = clamp(Math.ceil((dom[1] - dom[0]) / h0), 8, NBIN), bw = (dom[1] - dom[0]) / nb, c = new Float64Array(nb);
    for (let i = 0; i < n; i++) c[clamp(Math.floor((x[i] - dom[0]) / bw), 0, nb - 1)]++;
    hist = { nb, bw, dens: Array.from(c, (v) => v / (n * bw)) };
    for (let i = 0; i < NBIN; i++) { if (i >= nb) { hide(hb, i); continue; } put(hb, i, wx(dom[0] + (i + 0.5) * bw), 0, ZH, (SXW / nb) * 0.9, Math.max(0.004, hY(hist.dens[i])), 1); }
    upd(hb);
    const rj = rng(seed ^ 0x2545f491); for (let i = 0; i < NR; i++) { if (i >= n) { hide(rug, i); continue; } put(rug, i, wx(x[i]), 0.05, ZR + (rj() - 0.5) * 0.35); rug.setColorAt(i, X.col(i % 2 ? "#93c5fd" : "#60a5fa")); } upd(rug);
    const tp = []; for (let j = 0; j <= 120; j++) { const xv = lerp(dom[0], dom[1], j / 120); tp.push([wx(xv), hY(dpdf(d, xv, a, s, k)) + 0.02, ZH + 0.18]); } trueL.set(tp);
    rm.dirtyW = rm.dirtyP = true;
  }
  function fitAll() {
    const m = mean(x), v = vari(x, m), sd = Math.sqrt(v); let mn = Infinity, mx = -Infinity; for (const q of x) { if (q < mn) mn = q; if (q > mx) mx = q; }
    let m3 = 0, m4 = 0; for (const q of x) { const e = q - m; m3 += e ** 3; m4 += e ** 4; } const m2 = v * (n - 1) / n, g1 = m3 / n / Math.pow(m2, 1.5), g2 = m4 / n / (m2 * m2) - 3;
    let mom, mle, se;
    if (d === "norm") { mom = { a: m, s: sd, k }; mle = { a: m, s: Math.sqrt(m2), k }; se = [mle.s / Math.sqrt(n), mle.s / Math.sqrt(2 * n)]; }
    else if (d === "unif") { mom = { a: m - Math.sqrt(3) * sd, s: 2 * Math.sqrt(3) * sd, k }; mle = { a: mn, s: mx - mn, k }; se = [(mx - mn) / (n + 1), (mx - mn) / (n + 1)]; }
    else if (d === "exp") { mom = { a: m - sd, s: sd, k }; mle = { a: mn, s: m - mn, k }; se = [(m - mn) / n, (m - mn) / Math.sqrt(n)]; }
    else {
      const my = Math.max(1e-9, m - a); let sl = 0; for (const q of x) sl += Math.log(Math.max(1e-12, q - a)); const S = Math.log(my) - sl / n;
      let kk = S > 0 ? (3 - S + Math.sqrt((S - 3) ** 2 + 24 * S)) / (12 * S) : 1;
      for (let it = 0; it < 30; it++) { const f = Math.log(kk) - digamma(kk) - S, df = 1 / kk - trigamma(kk), nk = kk - f / df; if (!(nk > 0)) break; if (Math.abs(nk - kk) < 1e-10) { kk = nk; break; } kk = nk; }
      mom = { a, s: v / my, k: my * my / v }; mle = { a, s: my / kk, k: kk }; const t1 = trigamma(kk), dn = n * (kk * t1 - 1); se = [Math.sqrt(kk / dn), Math.sqrt(t1 * mle.s * mle.s / dn)];
    }
    est = { m, v, g1, g2, mom, mle, se, th: dmom(d, a, s, k) };
    const fp = []; for (let j = 0; j <= 120; j++) { const xv = lerp(dom[0], dom[1], j / 120); fp.push([wx(xv), hY(dpdf(d, xv, mle.a, mle.s, mle.k)) + 0.03, ZH - 0.18]); } fitL.set(fp);
    // Колмогоров–Смирнов
    const xs = Float64Array.from(x).sort(), useT = P.ks !== "est", pa = useT ? { a, s, k } : mle; let D = 0, at = xs[0];
    for (let i = 0; i < n; i++) { const Fv = dcdf(d, xs[i], pa.a, pa.s, pa.k), e = Math.max((i + 1) / n - Fv, Fv - i / n); if (e > D) { D = e; at = xs[i]; } }
    ks = { D, at, p: ksP(D, n), crit: 1.358 / (Math.sqrt(n) + 0.12 + 0.11 / Math.sqrt(n)), useT, xs };
    const st = Math.max(1, Math.floor(n / 200)), qa = [], qb = []; for (let i = 0; i < n; i += st) { qa.push(dq(d, (i + 0.5) / n, mle.a, mle.s, mle.k)); qb.push(xs[i]); }
    qq = { t: qa, s: qb, r: corr(qa, qb) }; rm.dirtyW = rm.dirtyP = true;
  }
  function runClt(mark = true) {
    const m = clamp(+P.m | 0, 1, 50), r = rng(seed ^ 0x9e3779b9), mu = dmom(d, a, s, k), means = new Float64Array(RC);
    for (let i = 0; i < RC; i++) { let t = 0; for (let j = 0; j < m; j++) t += ddraw(d, r, a, s, k); means[i] = t / m; }
    const mm = mean(means), vv = vari(means, mm); let m3 = 0; for (const q of means) m3 += (q - mm) ** 3; const g1 = m3 / RC / Math.pow(vv * (RC - 1) / RC, 1.5);
    const nb = 30, bw = (dom[1] - dom[0]) / nb, c = new Float64Array(nb); for (const q of means) { const j = Math.floor((q - dom[0]) / bw); if (j >= 0 && j < nb) c[j]++; }
    const mx = Math.max(...c, 1); for (let i = 0; i < NBIN; i++) { if (i >= nb || !c[i]) { hide(mb, i); continue; } put(mb, i, wx(dom[0] + (i + 0.5) * bw), 0, ZM, (SXW / nb) * 0.8, c[i] / mx * HS * 0.9, 1); } upd(mb);
    clt = { m, mm, sd: Math.sqrt(vv), sdT: Math.sqrt(mu[1] / m), g1, g1T: mu[2] / Math.sqrt(m), c, bw, nb, mu: mu[0] }; rm.dirtyW = rm.dirtyP = true;
    if (mark) { X.step(4); X.result(`<b>Төв хязгаарын теорем, m = ${m}:</b> ${RC} түүврийн дундаж — дундаж ${nf(mm, 3)} (онол μ = ${nf(mu[0], 3)}), стандарт алдаа ${nf(clt.sd, 3)} (онол σ/√m = ${nf(clt.sdT, 3)}), хазгай ${nf(g1, 3)} (онол γ₁/√m = ${nf(clt.g1T, 3)}). ${Math.abs(clt.g1T) < 0.2 ? "Дунджийн тархалт хэвийнд ойр." : "Эх тархалт хазгай тул m-ийг өсгөж хэвийн ойртолтыг сайжруулна."}`); }
  }
  function setChart() {
    const cv = P.cv; if (!est) return;
    if (cv === "cdf") { X.chartCfg({ x: "x", y: "F(x)", type: "line", series: [{ n: "Эмпирик Fₙ", c: "#2563eb" }, { n: "F₀(x)", c: "#dc2626" }], lines: ks ? [{ x: ks.at, n: `D = ${nf(ks.D, 3)}`, c: "#16a34a" }] : [], xr: dom, yr: [0, 1], logy: false });
      const xs = ks.xs, st = Math.max(1, Math.floor(n / 250)), e = []; for (let i = 0; i < n; i += st) e.push([xs[i], (i + 1) / n]); X.plotSet(0, e);
      const pa = ks.useT ? { a, s, k } : est.mle; X.plotSet(1, Array.from({ length: 101 }, (_, j) => { const v = lerp(dom[0], dom[1], j / 100); return [v, dcdf(d, v, pa.a, pa.s, pa.k)]; })); return; }
    if (cv === "qq") { X.chartCfg({ x: "Онолын квантиль (MLE)", y: "Түүврийн квантиль", type: "scatter", series: [{ n: "Q–Q", c: "#2563eb" }, { n: "y = x", c: "#dc2626" }], lines: [], xr: null, yr: null, logy: false });
      X.plotSet(0, qq.t.map((t, i) => [t, qq.s[i]])); const lo = Math.min(qq.t[0], qq.s[0]), hi = Math.max(qq.t[qq.t.length - 1], qq.s[qq.s.length - 1]); X.plotSet(1, [[lo, lo], [hi, hi]]); return; }
    if (cv === "clt" && clt) { X.chartCfg({ x: `x̄ (m = ${clt.m})`, y: "Нягт", type: "both", series: [{ n: "Дунджийн гистограмм", c: "#ea580c" }, { n: "N(μ, σ²/m)", c: "#2563eb" }], lines: [{ x: clt.mu, n: "μ", c: "#16a34a" }], xr: dom, yr: null, logy: false });
      X.plotSet(0, Array.from(clt.c, (v, j) => [dom[0] + (j + 0.5) * clt.bw, v / (RC * clt.bw)])); X.plotSet(1, Array.from({ length: 121 }, (_, j) => { const v = lerp(dom[0], dom[1], j / 120); return [v, phi((v - clt.mu) / clt.sdT) / clt.sdT]; })); return; }
    X.chartCfg({ x: "x", y: "Нягт f(x)", type: "line", series: [{ n: "Гистограмм", c: "#2563eb" }, { n: "Үнэн f(x)", c: "#ca8a04" }, { n: "MLE f(x)", c: "#e11d48" }], lines: [], xr: dom, yr: null, logy: false });
    const hp = []; hist.dens.forEach((v, i) => { const x0 = dom[0] + i * hist.bw; hp.push([x0, v], [x0 + hist.bw, v]); }); X.plotSet(0, hp);
    const g = (q) => Array.from({ length: 121 }, (_, j) => { const v = lerp(dom[0], dom[1], j / 120); return [v, fin(Math.min(dpdf(d, v, q.a, q.s, q.k), fref * 3))]; }); X.plotSet(1, g({ a, s, k })); X.plotSet(2, g(est.mle));
  }
  function drawWall() {
    rm.dirtyW = false; if (!est) return;
    W.set((c, w, h) => {
      const FW = 520, FH = 148, X1 = 84, X2 = 730, Y1 = 54, Y2 = 292, dm = Math.max(...hist.dens, fref) * 1.1;
      let f = frame(c, X1, Y1, FW, FH, { xr: dom, yr: [0, dm], t: `${DN[d]} · гистограмм, f(x)`, yl: "f" }); f.clip();
      hist.dens.forEach((v, i) => { const x0 = f.sx(dom[0] + i * hist.bw), x1 = f.sx(dom[0] + (i + 1) * hist.bw); c.fillStyle = "rgba(96,165,250,.7)"; c.fillRect(x0 + 1, f.sy(v), x1 - x0 - 2, f.sy(0) - f.sy(v)); });
      const crv = (q, col, dsh) => polyl(c, Array.from({ length: 161 }, (_, j) => { const v = lerp(dom[0], dom[1], j / 160); return [f.sx(v), f.sy(Math.min(dpdf(d, v, q.a, q.s, q.k), dm * 2))]; }), col, 2.5, dsh);
      crv({ a, s, k }, "#fde047"); crv(est.mle, "#f43f5e", [8, 5]); f.un();
      f = frame(c, X2, Y1, FW, FH, { xr: dom, yr: [0, 1], t: `ECDF ба F₀ · KS D = ${nf(ks.D, 4)}, p = ${pf(ks.p)}`, yl: "F" }); f.clip();
      const xs = ks.xs, st = Math.max(1, Math.floor(n / 300)), e = []; for (let i = 0; i < n; i += st) { e.push([f.sx(xs[i]), f.sy(i / n)], [f.sx(xs[i]), f.sy((i + st) / n)]); } polyl(c, e, "#60a5fa", 2.5);
      const pa = ks.useT ? { a, s, k } : est.mle; polyl(c, Array.from({ length: 161 }, (_, j) => { const v = lerp(dom[0], dom[1], j / 160); return [f.sx(v), f.sy(dcdf(d, v, pa.a, pa.s, pa.k))]; }), "#f43f5e", 2.5);
      const Fa = dcdf(d, ks.at, pa.a, pa.s, pa.k); c.strokeStyle = "#22c55e"; c.lineWidth = 4; c.beginPath(); c.moveTo(f.sx(ks.at), f.sy(Fa)); c.lineTo(f.sx(ks.at), f.sy(clamp(Fa + (Fa < 0.5 ? ks.D : -ks.D), 0, 1))); c.stroke(); f.un();
      const qlo = Math.min(qq.t[0], qq.s[0]), qhi = Math.max(qq.t[qq.t.length - 1], qq.s[qq.s.length - 1]);
      f = frame(c, X1, Y2, FW, FH, { xr: [qlo, qhi], yr: [qlo, qhi], t: `Q–Q (MLE-ийн квантиль) · r = ${nf(qq.r, 4)}`, xl: "онолын квантиль" }); f.clip();
      polyl(c, [[f.sx(qlo), f.sy(qlo)], [f.sx(qhi), f.sy(qhi)]], "#f43f5e", 2); qq.t.forEach((t, i) => dot(c, f.sx(t), f.sy(qq.s[i]), 3.5, "#93c5fd")); f.un();
      if (clt) { const dm2 = Math.max(...Array.from(clt.c, (v) => v / (RC * clt.bw)), phi(0) / clt.sdT) * 1.1;
        f = frame(c, X2, Y2, FW, FH, { xr: dom, yr: [0, dm2], t: `ТХТ: x̄-ийн тархалт, m = ${clt.m} · γ₁ = ${nf(clt.g1, 3)}`, xl: "x̄" }); f.clip();
        Array.from(clt.c).forEach((v, i) => { const x0 = f.sx(dom[0] + i * clt.bw), x1 = f.sx(dom[0] + (i + 1) * clt.bw), y = v / (RC * clt.bw); c.fillStyle = "rgba(251,146,60,.75)"; c.fillRect(x0 + 1, f.sy(y), x1 - x0 - 2, f.sy(0) - f.sy(y)); });
        polyl(c, Array.from({ length: 161 }, (_, j) => { const v = lerp(dom[0], dom[1], j / 160); return [f.sx(v), f.sy(phi((v - clt.mu) / clt.sdT) / clt.sdT)]; }), "#38bdf8", 2.5); f.un(); }
    });
  }
  function drawPanel() {
    rm.dirtyP = false; if (!est) return; const th = est.th;
    PN.set((c, w, h) => {
      txt(c, "УДИРДЛАГЫН САМБАР · ҮНЭЛЭЛТ", 30, 38, { f: F(24, 800), c: "#38bdf8" }); txt(c, `${DN[d]}, n = ${n}`, 30, 76, { f: F(21, 700), c: "#fde68a", mw: w - 60 });
      txt(c, "Параметр", 30, 118, { f: F(18, 800), c: "#93c5fd" }); ["Үнэн", "Момент", "MLE ± SE"].forEach((t, i) => txt(c, t, 380 + i * 215, 118, { a: "right", f: F(18, 800), c: "#93c5fd" }));
      const tr = pn({ a, s, k }), mo = pn(est.mom), ml = pn(est.mle);
      tr.forEach(([nm, v], i) => { const y = 156 + i * 36; txt(c, nm, 30, y, { f: F(19, 700) }); txt(c, nf(v, 3), 380, y, { a: "right", f: F(19, 700) }); txt(c, nf(mo[i][1], 3), 595, y, { a: "right", f: F(19, 700), c: "#fde68a" }); txt(c, `${nf(ml[i][1], 3)} ± ${nf(est.se[i], 3)}`, w - 30, y, { a: "right", f: F(19, 800), c: "#86efac" }); });
      kv(c, [["Дундаж x̄ (онол)", `${nf(est.m, 3)} (${nf(th[0], 3)})`], ["Дисперс s² (онол)", `${nf(est.v, 3)} (${nf(th[1], 3)})`], ["Хазгай γ₁ (онол)", `${nf(est.g1, 3)} (${nf(th[2], 2)})`], ["Илүүдэл эксцесс γ₂ (онол)", `${nf(est.g2, 3)} (${nf(th[3], 2)})`],
        [`KS D (H0: ${ks.useT ? "үнэн параметр" : "MLE параметр"})`, `${nf(ks.D, 4)}, p = ${pf(ks.p)}`, ks.p < 0.05 ? "#fca5a5" : "#86efac"], ["Q–Q корреляц r", nf(qq.r, 4)]], 30, 250, w - 60, Math.min(44, (h - 270) / 6), 20);
    });
  }
  function record() {
    const ml = pn(est.mle), mo = pn(est.mom);
    X.row([DN[d], pstr({ a, s, k }, 2), n, mo.map(([nm, v]) => `${nm} ${nf(v, 3)}`).join(", "), ml.map(([nm, v], i) => `${nm} ${nf(v, 3)}±${nf(est.se[i], 3)}`).join(", "), +ks.D.toFixed(4), pf(ks.p), +qq.r.toFixed(4), clt ? `${nf(clt.g1, 3)} (m = ${clt.m})` : "—"]);
    seen.add(d); X.step(2); X.step(3); if (seen.size >= 3) X.step(5);
  }

  const I = {
    title: "Тасралтгүй тархалт: нягтын 3D гадаргуу, момент ба MLE үнэлэлт, Q–Q, Колмогоров–Смирнов, төв хязгаарын теорем",
    goal: "<b>Хэвийн, жигд, экспоненциал, гамма</b> тархалтын нягт f(x; θ)-ийг параметрээс хамааруулан <b>3D гадаргуугаар</b> судлах; урвуу хувиргалт ба Марсалья–Цаны аргаар n хэмжээтэй түүвэр авч гистограммыг f(x)-тэй харьцуулах; <b>моментын арга ба MLE</b>-ээр параметрийг (стандарт алдаатай) үнэлэх; <b>Q–Q график</b> ба <b>Колмогоров–Смирновын</b> шалгуураар тохирлыг шалгах; <b>төв хязгаарын теорем</b>-ийг түүврийн дунджийн тархалтаар батлах.",
    kit: ["Нягтын 3D гадаргуу f(x; θ) — параметрийн бүтэн хүрээгээр", "Түүврийн 3D гистограмм (Фридман–Диаконисын бин) ба rug цэгүүд", "ТХТ-ийн 600 дунджийн гистограмм", "Графикийн хана: f(x), ECDF/KS, Q–Q, ТХТ", "Удирдлагын самбар: момент, MLE ± SE, γ₁, γ₂"],
    theory: "<p><b>Нягт ба тархалтын функц:</b> хэвийн f = φ((x − μ)/σ)/σ; жигд f = 1/(b − a), a ≤ x ≤ b; экспоненциал f = e<sup>−(x − x₀)/β</sup>/β (β = 1/λ); гамма f = (x − x₀)<sup>k−1</sup>e<sup>−(x − x₀)/θ</sup>/(Γ(k)θ<sup>k</sup>), F = P(k, (x − x₀)/θ) — зохицуулсан бүрэн бус гамма функц. Моментууд: гамма E = kθ, D = kθ², γ₁ = 2/√k, γ₂ = 6/k.</p>" +
      "<p><b>Үнэлэлт:</b> моментын арга — түүврийн моментыг онолынхтой тэнцүүлнэ (гамма: k̂ = x̄²/s², θ̂ = s²/x̄). <b>MLE</b> — ln L(θ) = Σ ln f(x<sub>i</sub>; θ)-ийг максимумчилна: хэвийн μ̂ = x̄, σ̂² = Σ(x − x̄)²/n; жигд â = x<sub>(1)</sub>, b̂ = x<sub>(n)</sub>; экспоненциал x̂₀ = x<sub>(1)</sub>, β̂ = x̄ − x<sub>(1)</sub>; гамма ln k − ψ(k) = ln x̄ − mean(ln x) тэгшитгэлийг Ньютоны аргаар (ψ — дигамма, ψ′ — тригамма), θ̂ = x̄/k̂. SE — Фишерийн мэдээллийн матрицын урвуугаас.</p>" +
      "<p><b>Колмогоров–Смирнов:</b> D<sub>n</sub> = sup|F<sub>n</sub>(x) − F₀(x)|, p ≈ Q<sub>KS</sub>((√n + 0.12 + 0.11/√n)·D), α = 0.05-ийн критик ≈ 1.358/√n. Параметрийг өгөгдлөөс үнэлсэн үед KS-ийн p хэт өндөр (Лиллиефорсын засвар шаардлагатай). <b>Q–Q:</b> x<sub>(i)</sub>-г F̂<sup>−1</sup>((i − 0.5)/n)-тэй харьцуулна; шулуун шугам — тохирол. <b>ТХТ:</b> X̄<sub>m</sub> ≈ N(μ, σ²/m), хазгай γ₁/√m-ээр буурна. Хэвийн тархалтаас хазайлтын шалгуур — ISO 5479, нэр томьёо — ISO 3534-1.</p>",
    safety: "Өгөгдөл seed-тэй сургалтын түүвэр. Бодит хэмжилтийн өгөгдөлд тархалт сонгохдоо физик утга (сөрөг биш хэмжигдэхүүн, хязгаарлагдсан хүрээ), хэмжилтийн нарийвчлал ба цэнзуржсан утгыг тооцно; ганц шалгуурын p-утгаар загвар сонгохгүй, Q–Q ба мэргэжлийн мэдлэгийг хослуулна.",
    steps: ["Тархалт ба параметрийг сонгож нягтын 3D гадаргуугаар нөлөөг ажиглана", "n хэмжээтэй түүвэр авч гистограммыг f(x)-тэй харьцуулна", "Момент ба MLE үнэлэлтийг стандарт алдаатай нь харьцуулна", "Q–Q график ба KS шалгуураар тархалтын тохирлыг шалгана", "ТХТ: m хэмжээтэй түүврийн дунджийн тархалт хэвийнд ойртохыг шалгана", "Гурваас доошгүй тархалтыг бүртгэж харьцуулан дүгнэнэ"],
    params: [
      { k: "d", n: "Тархалт", opts: [["norm", "Хэвийн N(μ, σ²)"], ["unif", "Жигд U(a, b)"], ["exp", "Экспоненциал (x₀, β = 1/λ)"], ["gam", "Гамма Γ(k, θ), x₀"]], v: "norm" },
      { k: "loc", n: "Байршил (μ, a, x₀)", min: -5, max: 5, step: 0.1, v: 0 },
      { k: "sc", n: "Масштаб (σ, b − a, β, θ)", min: 0.3, max: 4, step: 0.05, v: 1 },
      { k: "k", n: "Хэлбэр k (гамма)", min: 0.5, max: 10, step: 0.1, v: 2 },
      { k: "n", n: "Түүврийн хэмжээ n", min: 10, max: 2000, step: 10, v: 200 },
      { k: "m", n: "ТХТ: дунджийн түүврийн хэмжээ m", min: 1, max: 50, step: 1, v: 5 },
      { k: "ks", n: "KS-ийн H0 параметр", opts: [["true", "Урьдчилан өгсөн (үнэн)"], ["est", "Өгөгдлөөс үнэлсэн (MLE)"]], v: "true" },
      { k: "cv", n: "График", opts: [["pdf", "Гистограмм ба f(x)"], ["cdf", "ECDF ба KS"], ["qq", "Q–Q график"], ["clt", "ТХТ: дунджийн тархалт"]], v: "pdf" },
    ],
    actions: [{ k: "new", n: "Шинэ түүвэр авах", pri: true, icon: "shuffle" }, { k: "est", n: "Үнэлэх ба KS шалгах", icon: "check" }, { k: "clt", n: "ТХТ давтах (600 дундаж)", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "x", y: "Нягт", type: "line", series: [{ n: "Гистограмм" }, { n: "Үнэн" }, { n: "MLE" }] },
    cols: ["Тархалт", "Үнэн параметр", "n", "Моментын арга", "MLE ± SE", "KS D", "KS p", "Q–Q r", "x̄-ийн γ₁ (ТХТ)"],
    view: { pos: [0.2, 8.4, 13.6], target: [-0.4, 1.5, -0.6] },
    reset() { seed = newSeed(); seen = new Set(); sample(); setChart(); X.result(null); },
    onParam(key) {
      if (key === "cv") { setChart(); if (P.cv === "qq" || P.cv === "cdf") X.step(3); if (P.cv === "clt") runClt(true); return; }
      if (key === "m") { runClt(true); setChart(); return; }
      if (key === "ks") { fitAll(); setChart(); return; }
      sample(); setChart(); if (key === "loc" || key === "sc" || key === "k" || key === "d") X.step(0);
    },
    onAction(key) {
      if (key === "new") { seed = newSeed(); sample(); setChart(); X.step(1); X.result(null); }
      else if (key === "est") { fitAll(); setChart(); record();
        X.result(`<b>${DN[d]}, n = ${n}:</b> MLE ${pstr(est.mle)} (үнэн ${pstr({ a, s, k })}); моментын арга ${pstr(est.mom)}. KS (H0 — ${ks.useT ? "үнэн параметр" : "MLE параметр, Лиллиефорсын засваргүй тул p хэт өндөр"}): D = ${nf(ks.D, 4)} ${ks.D > ks.crit ? ">" : "≤"} D<sub>0.05</sub> = ${nf(ks.crit, 4)}, p = ${pf(ks.p)} → ${ks.p < 0.05 ? "<b>тохирохгүй</b>" : "тохирно"}. Q–Q r = ${nf(qq.r, 4)}.`); }
      else if (key === "clt") { runClt(true); X.setParam("cv", "clt"); setChart(); }
      else if (key === "rec") { record(); }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); if ((rm.dirtyW || rm.dirtyP) && g8(dt)) { if (rm.dirtyW) drawWall(); if (rm.dirtyP) drawPanel(); } },
    read() { if (!est) return []; return [["Тархалт", DN[d]], ["n", n], ["x̄ / онол", `${nf(est.m, 3)} / ${nf(est.th[0], 3)}`], ["s² / онол", `${nf(est.v, 3)} / ${nf(est.th[1], 3)}`], ["KS D (p)", `${nf(ks.D, 4)} (${pf(ks.p)})`], ["Q–Q r", nf(qq.r, 4)]]; },
    busy: () => false,
    snap: () => ({ seed }),
    load(S) { if (!S) return; const ns = seedOf(S.seed, seed); if (ns !== seed) { seed = ns; sample(); setChart(); } },
    dispose() { },
  };
  return I;
};

/* ======================= test — таамаглал шалгах: Z, t, ANOVA + Тьюки, чадал, I/II алдаа, 100 CI ======================= */
const tpdf = (t, v) => Math.exp(lgam((v + 1) / 2) - lgam(v / 2) - 0.5 * Math.log(v * Math.PI) - (v + 1) / 2 * Math.log(1 + t * t / v));
const fpdf = (x, a, b) => x <= 0 ? 0 : Math.exp((a / 2) * Math.log(a * x) + (b / 2) * Math.log(b) - ((a + b) / 2) * Math.log(a * x + b) - Math.log(x) - (lgam(a / 2) + lgam(b / 2) - lgam((a + b) / 2)));
const TN = { z1: "Нэг түүврийн Z (σ мэдэгдэх)", t1: "Нэг түүврийн t", t2: "Хоёр бие даасан түүврийн t (Уэлч)", tp: "Хос түүврийн t", anova: "Нэг хүчин зүйлийн ANOVA + Тьюки" };
M.test = (X) => {
  const P = X.p, g8 = gate(8), MU0 = 500, NG = 5, NMX = 60, NCI = 100, ZC = 2.75, GX = [-6.1, -4.6, -3.1, -1.6, -0.1], ZG = -0.6, Y0 = 0.3, YH = 2.3;
  const rm = room(X, { wtag: "Графикийн хана: шалгуурын статистикийн тархалт, чадал, итгэлцлийн интервал" }), W = rm.wall, PN = rm.panel;
  for (const x of GX) X.add(X.rbox(1.15, 0.08, 1.5, 0.03, "#1e293b", { r: 0.6 }), x, 0, ZG);
  const pts = dots(X, NG * NMX, 0.07), mbar = imesh(X, new T.BoxGeometry(1.0, 0.045, 1.2), own(X, "#fde047", { e: "#facc15", ei: 0.6 }), NG), cib = imesh(X, boxG(0.1, 1, 0.1), own(X, "#22d3ee", { op: 0.7, e: "#0891b2", ei: 0.5 }), NG);
  for (let j = 0; j < NG; j++) { hide(mbar, j); hide(cib, j); }
  const ref = new T.Mesh(new T.PlaneGeometry(7.4, 1.9), own(X, "#ef4444", { op: 0.16, side: true })); ref.rotation.x = -Math.PI / 2; X.add(ref, -3.1, 1, ZG); X.tag(ref, "H0-ийн хавтгай: μ₀ = 500 г (нэрлэсэн дүүргэлт)");
  const pl = segs(X, NMX, { op: 0.55 }), cis = imesh(X, boxG(0.05, 1, 0.05), own(X, "#ffffff", { e: "#ffffff", ei: 0.25 }), NCI);
  for (let j = 0; j < NCI; j++) { ccol(cis, j, "#e2e8f0"); hide(cis, j); }
  const truth = X.add(X.box(9.2, 0.025, 0.06, "#facc15", { e: "#facc15", ei: 0.8 }), -2.7, 1, ZC); truth.visible = false;
  X.tag(cis, "100 давтан түүврийн (1 − α) итгэлцлийн интервал: улаан — үнэн утгыг хамраагүй");
  const glb = GX.map((x) => X.label("", [x, 0.1, ZG + 0.85]));
  // нарийн жин (лабораторийн балансын загвар) — сүүлийн түүврийн дундаж
  X.add(X.rbox(1.5, 0.34, 1.3, 0.05, "#e5e7eb", { r: 0.4 }), 1.75, 0, 1.6); X.add(X.cyl(0.42, 0.42, 0.04, "#cbd5e1", { m: 0.8, r: 0.25 }), 1.75, 0.34, 1.5);
  const bal = X.screen(0.9, 0.24, { px: 360, bg: "#052e16", fg: "#86efac" }); bal.mesh.position.set(1.75, 0.2, 2.26); X.g.add(bal.mesh); X.tag(bal.mesh, "Аналитик жин (0.01 г): түүврийн дундаж");
  const lbY = X.label("", [GX[0] - 0.75, Y0 + YH + 0.2, ZG]);

  let seed = 1, tt = "t1", alt = 2, al = 0.05, n = 12, dl = 0, sg = 4, sr = 1, kk = 4, rho = 0.7, G = [], R = null, mc = null, ci = null, lo = 480, hi = 520, curve = null;
  const ng = () => tt === "anova" ? kk : tt === "t2" || tt === "tp" ? 2 : 1;
  const yv = (v) => Y0 + (v - lo) / (hi - lo) * YH;
  function rd() { tt = pick(P.tt, Object.keys(TN), "t1"); alt = pick(P.alt, ["2", "1", "-1"], "2") | 0 || 2; if (P.alt === "-1") alt = -1; al = +pick(P.al, ["0.01", "0.05", "0.1"], "0.05"); n = clamp(+P.n | 0, 3, NMX); dl = clamp(+P.dl, -15, 15); sg = clamp(+P.sg, 0.5, 12); sr = clamp(+P.sr, 0.5, 2.5); kk = clamp(+P.kk | 0, 3, NG); rho = clamp(+P.rho, 0, 0.95); }
  // өгөгдөл үүсгэх: buf — урьдчилан хуваарилсан
  function gen(r, d, out) {
    const k = ng(); for (let j = 0; j < k; j++) if (!out[j] || out[j].length !== n) out[j] = new Float64Array(n);
    if (tt === "tp") for (let i = 0; i < n; i++) { const a = r.g(), b = r.g(); out[0][i] = MU0 + sg * a; out[1][i] = MU0 + d + sg * (rho * a + Math.sqrt(1 - rho * rho) * b); }
    else for (let j = 0; j < k; j++) { const m = MU0 + (tt === "anova" ? d * j / (k - 1) : j === k - 1 ? d : 0), s = tt === "t2" && j === 1 ? sg * sr : sg; for (let i = 0; i < n; i++) out[j][i] = m + s * r.g(); }
    out.length = k; return out;
  }
  const pT = (t, v, a) => a === 2 ? t2p(t, v) : a > 0 ? 1 - tCdf(t, v) : tCdf(t, v);
  const pZ = (z, a) => a === 2 ? erfc(Math.abs(z) / Math.SQRT2) : a > 0 ? Phi(-z) : Phi(z);
  // шалгуур: light — Тьюки ба CI-гүй (Монте-Карлод)
  function test(D, light) {
    const k = D.length, m = D.map((g) => mean(g)), v = D.map((g, j) => vari(g, m[j]));
    if (tt === "z1" || tt === "t1") { const se = (tt === "z1" ? sg : Math.sqrt(v[0])) / Math.sqrt(n), st = (m[0] - MU0) / se, df = n - 1, z = tt === "z1";
      const p = z ? pZ(st, alt) : pT(st, df, alt), q = light ? 0 : z ? zInv(1 - al / 2) : tInv(1 - al / 2, df), qc = alt === 2 || light ? q : z ? zInv(1 - al) : tInv(1 - al, df);
      return { m, v, st, df, p, rej: p < al, crit: alt === 2 ? [-qc, qc] : [alt * qc], est: m[0], ci: light ? null : [m[0] - q * se, m[0] + q * se], eff: (m[0] - MU0) / Math.sqrt(v[0]), sym: z ? "z" : "t", truth: MU0 + dl }; }
    if (tt === "t2" || tt === "tp") {
      let st, df, se, est;
      if (tt === "t2") { const a = v[0] / n, b = v[1] / n; se = Math.sqrt(a + b); est = m[1] - m[0]; st = est / se; df = (a + b) ** 2 / (a * a / (n - 1) + b * b / (n - 1)); }
      else { let s = 0, s2 = 0; for (let i = 0; i < n; i++) { const d = D[1][i] - D[0][i]; s += d; s2 += d * d; } est = s / n; const vd = (s2 - n * est * est) / (n - 1); se = Math.sqrt(Math.max(1e-12, vd) / n); st = est / se; df = n - 1; }
      const p = pT(st, df, alt), q = light ? 0 : tInv(1 - al / 2, df), qc = alt === 2 ? q : light ? 0 : tInv(1 - al, df);
      return { m, v, st, df, p, rej: p < al, crit: alt === 2 ? [-qc, qc] : [alt * qc], est, ci: light ? null : [est - q * se, est + q * se], eff: est / (tt === "tp" ? se * Math.sqrt(n) : Math.sqrt((v[0] + v[1]) / 2)), sym: "t", truth: dl };
    }
    const N = k * n, gm = mean(m); let ssb = 0, ssw = 0; for (let j = 0; j < k; j++) { ssb += n * (m[j] - gm) ** 2; for (let i = 0; i < n; i++) ssw += (D[j][i] - m[j]) ** 2; }
    const d1 = k - 1, d2 = N - k, msw = ssw / d2, Fv = (ssb / d1) / Math.max(1e-300, msw), p = fSf(Fv, d1, d2);
    const o = { m, v, st: Fv, df: d1, df2: d2, p, rej: p < al, crit: [light ? 0 : fInv(1 - al, d1, d2)], est: m[k - 1] - m[0], eff: ssb / (ssb + ssw), sym: "F", msw, ssb, ssw, truth: dl };
    if (!light) { const q = qtukey(1 - al, k, d2), hsd = q * Math.sqrt(msw / n), pr = [];
      for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) { const df_ = m[b] - m[a]; pr.push({ a, b, d: df_, lo: df_ - hsd, hi: df_ + hsd, p: 1 - ptukey(Math.abs(df_) / Math.sqrt(msw / n), k, d2), sig: Math.abs(df_) > hsd }); }
      o.q = q; o.hsd = hsd; o.pairs = pr; o.ci = [o.est - hsd, o.est + hsd]; }
    return o;
  }
  // онолын чадал
  const Sk = (k) => k * (k + 1) / (12 * (k - 1));
  function power(d, nn = n) {
    if (tt === "z1") { const l = d * Math.sqrt(nn) / sg, c = alt === 2 ? zInv(1 - al / 2) : zInv(1 - al); return alt === 2 ? Phi(l - c) + Phi(-l - c) : alt > 0 ? Phi(l - c) : Phi(-l - c); }
    if (tt === "t1") return powT(d * Math.sqrt(nn) / sg, nn - 1, al, alt);
    if (tt === "t2") { const se = sg * Math.sqrt((1 + sr * sr) / nn); return powT(d / se, Math.max(2, 2 * nn - 2), al, alt); }
    if (tt === "tp") { const sd = sg * Math.sqrt(1 + 1 - 2 * rho); return powT(d * Math.sqrt(nn) / Math.max(1e-9, sd), nn - 1, al, alt); }
    const k = kk, lam = nn * d * d * Sk(k) / (sg * sg), d2 = k * (nn - 1); return powF(fInv(1 - al, k - 1, d2), k - 1, d2, lam);
  }
  function nFor(target = 0.8) { if (!dl) return NaN; let a = 3, b = 3; while (b < 5000 && power(dl, b) < target) b *= 2; if (b >= 5000) return Infinity; a = Math.max(3, b >> 1); while (b - a > 1) { const m = (a + b) >> 1; if (power(dl, m) >= target) b = m; else a = m; } return b; }
  function dmax() { const se = tt === "anova" ? sg / Math.sqrt(n * Sk(kk)) : tt === "t2" ? sg * Math.sqrt((1 + sr * sr) / n) : tt === "tp" ? sg * Math.sqrt(2 - 2 * rho) / Math.sqrt(n) : sg / Math.sqrt(n); return Math.max(Math.abs(dl) * 1.3, 4.5 * se, 0.5); }
  function mkCurve() { const dm = dmax(), sgn = alt === -1 ? -1 : 1, pts = []; for (let i = 0; i <= 30; i++) { const d = sgn * dm * i / 30; pts.push([d, power(d)]); } curve = { pts, nreq: nFor(), pw: power(dl) }; }
  function sample() {
    rd(); G = gen(rng(seed), dl, []); R = test(G, false); ci = null; mc = null; mkCurve();
    lo = Math.min(MU0, ...G.map((g) => Math.min(...g))) - sg * 0.4; hi = Math.max(MU0, ...G.map((g) => Math.max(...g))) + sg * 0.4;
    draw3D(); rm.dirtyW = rm.dirtyP = true;
  }
  function draw3D() {
    const k = G.length, rj = rng(seed ^ 0x77); let q = 0;
    for (let j = 0; j < NG; j++) {
      if (j >= k) { hide(mbar, j); hide(cib, j); setL(glb[j], ""); continue; }
      const col = tt === "tp" ? (j ? "#f97316" : "#38bdf8") : CL[j];
      for (let i = 0; i < n; i++, q++) { put(pts, q, GX[j] + (rj() - 0.5) * 0.7, yv(G[j][i]), ZG + (rj() - 0.5) * 1.0); ccol(pts, q, col); }
      put(mbar, j, GX[j], yv(R.m[j]), ZG); const se = Math.sqrt(R.v[j] / n), tq = tInv(1 - al / 2, n - 1), a = yv(R.m[j] - tq * se), b = yv(R.m[j] + tq * se); put(cib, j, GX[j] + 0.62, a, ZG, 1, Math.max(0.01, b - a), 1);
      setL(glb[j], tt === "tp" ? (j ? "Тохируулгын дараа" : "Тохируулгын өмнө") : tt === "t2" ? `Шугам ${"AB"[j]}` : tt === "anova" ? `Нийлүүлэгч ${j + 1}` : "Түүвэр");
    }
    for (; q < NG * NMX; q++) hide(pts, q); upd(pts); upd(mbar); upd(cib);
    pl.begin(); if (tt === "tp") { const rj2 = rng(seed ^ 0x77); for (let i = 0; i < n; i++) { const x0 = GX[0] + (rj2() - 0.5) * 0.7, z0 = ZG + (rj2() - 0.5) * 1.0; pl.add(x0, yv(G[0][i]), z0, GX[1], yv(G[1][i]), ZG, G[1][i] > G[0][i] ? "#fb923c" : "#60a5fa"); } } pl.end();
    ref.position.y = yv(MU0); ref.visible = tt !== "anova";
    setL(lbY, `y: ${nf(lo, 1)} … ${nf(hi, 1)} г`); bal.set([`${nf(R.m[G.length - 1], 2)} g`]);
    if (ci) { const sc = 0.55 / ci.hw; truth.visible = true; truth.position.y = 1.15;
      ci.list.forEach(([a, b], j) => { const ya = 1.15 + (a - ci.truth) * sc, yb = 1.15 + (b - ci.truth) * sc; put(cis, j, -7.2 + j * 0.09, Math.max(0.02, ya), ZC, 1, Math.max(0.02, yb - Math.max(0.02, ya)), 1); ccol(cis, j, a <= ci.truth && ci.truth <= b ? "#e2e8f0" : "#ef4444"); }); }
    else { truth.visible = false; for (let j = 0; j < NCI; j++) hide(cis, j); }
    upd(cis);
  }
  function runMC() {
    const Rn = 1000, r0 = rng(seed ^ 0xA11CE), r1 = rng(seed ^ 0xB0B), buf = []; let a0 = 0, a1 = 0;
    for (let i = 0; i < Rn; i++) { if (test(gen(r0, 0, buf), true).p < al) a0++; if (test(gen(r1, dl, buf), true).p < al) a1++; }
    mc = { a: a0 / Rn, pw: a1 / Rn, R: Rn, se: Math.sqrt(al * (1 - al) / Rn) }; X.step(3); rm.dirtyW = rm.dirtyP = true; draw3D();
    X.result(`<b>Монте-Карло, ${Rn} давталт:</b> H0 үнэн (δ = 0) үед татгалзсан хувь α̂ = ${nf(mc.a * 100, 1)} % (онол α = ${al * 100} %, ±${nf(196 * mc.se, 1)} %) — <b>I төрлийн алдаа</b>. δ = ${nf(dl, 2)} г үед чадал 1 − β̂ = ${nf(mc.pw * 100, 1)} % (онол ${nf(curve.pw * 100, 1)} %), <b>II төрлийн алдаа</b> β̂ = ${nf((1 - mc.pw) * 100, 1)} %.${tt === "t2" && sr !== 1 ? " Уэлчийн засвар нь σ тэнцүү бус үед α-г хадгална." : ""}`);
  }
  function runCI() {
    const r = rng(seed ^ 0xC1C1), buf = [], list = []; let cov = 0; const tr = tt === "z1" || tt === "t1" ? MU0 + dl : dl;
    for (let i = 0; i < NCI; i++) { const o = test(gen(r, dl, buf), false); list.push(o.ci); if (o.ci[0] <= tr && tr <= o.ci[1]) cov++; }
    const hw = list.reduce((s, c) => s + (c[1] - c[0]) / 2, 0) / NCI; ci = { list, cov, truth: tr, hw }; draw3D(); X.step(5); rm.dirtyW = rm.dirtyP = true;
    X.result(`<b>100 итгэлцлийн интервал (${(1 - al) * 100} %):</b> ${cov} нь үнэн утгыг (${nf(tr, 2)} г) хамарсан, ${NCI - cov} нь хамраагүй (улаан). Хүлээгдэх хамралт ${(1 - al) * 100} %; биномын хэлбэлзэл ±${nf(196 * Math.sqrt(al * (1 - al) / NCI), 1)} %. Интервалын дундаж хагас өргөн ${nf(hw, 3)} г ∝ 1/√n.`);
  }
  const h0 = () => tt === "anova" ? "H0: μ₁ = … = μ_k" : tt === "t2" ? `H0: μ_B − μ_A = 0, H1: μ_B − μ_A ${alt === 2 ? "≠" : alt > 0 ? ">" : "<"} 0` : tt === "tp" ? `H0: μ_d = 0, H1: μ_d ${alt === 2 ? "≠" : alt > 0 ? ">" : "<"} 0` : `H0: μ = ${MU0}, H1: μ ${alt === 2 ? "≠" : alt > 0 ? ">" : "<"} ${MU0}`;
  const den = (x) => R.sym === "F" ? fpdf(x, R.df, R.df2) : R.sym === "z" ? phi(x) : tpdf(x, R.df);
  const lamOf = () => { if (R.sym === "F") return 0; const se = tt === "z1" ? sg / Math.sqrt(n) : tt === "t1" ? sg / Math.sqrt(n) : tt === "t2" ? sg * Math.sqrt((1 + sr * sr) / n) : sg * Math.sqrt(2 - 2 * rho) / Math.sqrt(n); return dl / se; };
  const xrS = () => R.sym === "F" ? [0, Math.max(6, R.crit[0] * 2, Math.min(R.st * 1.15, 40))] : [-Math.max(4.5, Math.min(Math.abs(R.st) * 1.15, 12), Math.abs(lamOf()) + 3.5), Math.max(4.5, Math.min(Math.abs(R.st) * 1.15, 12), Math.abs(lamOf()) + 3.5)];
  function setChart() {
    if (!R) return; const cv = P.cv;
    if (cv === "power") { X.chartCfg({ x: "Жинхэнэ нөлөө δ, г", y: "Чадал 1 − β", type: "line", series: [{ n: "Онолын чадал", c: "#2563eb" }, { n: "Монте-Карло", c: "#dc2626" }], lines: [{ y: 0.8, n: "0.8", c: "#16a34a" }, { y: al, n: "α", c: "#94a3b8" }, { x: dl, n: "δ", c: "#f59e0b" }], xr: null, yr: [0, 1], logy: false });
      X.plotSet(0, curve.pts); X.plotSet(1, mc ? [[0, mc.a], [dl, mc.pw]] : []); return; }
    if (cv === "ci" && ci) { X.chartCfg({ x: "Давталт", y: "Хамралтын хувь (хуримтлагдсан)", type: "line", series: [{ n: "Хамралт", c: "#2563eb" }], lines: [{ y: 1 - al, n: "1 − α", c: "#dc2626" }], xr: [1, NCI], yr: [0.5, 1], logy: false });
      let c = 0; X.plotSet(0, ci.list.map((q, i) => { if (q[0] <= ci.truth && ci.truth <= q[1]) c++; return [i + 1, c / (i + 1)]; })); return; }
    const [a, b] = xrS(), l = lamOf(), ser = [{ n: `H0: ${R.sym}`, c: "#2563eb" }]; if (R.sym !== "F") ser.push({ n: "H1 (≈ шилжсэн)", c: "#f97316" });
    X.chartCfg({ x: R.sym === "F" ? `F(${R.df}, ${R.df2})` : `${R.sym}${R.sym === "t" ? `(${nf(R.df, 1)})` : ""}`, y: "Нягт", type: "line", series: ser, lines: [...R.crit.map((c) => ({ x: c, n: "крит", c: "#dc2626" })), { x: clamp(R.st, a, b), n: "ажигласан", c: "#16a34a" }], xr: [a, b], yr: null, logy: false });
    X.plotSet(0, Array.from({ length: 121 }, (_, i) => { const x = lerp(a, b, i / 120); return [x, den(x)]; })); if (R.sym !== "F") X.plotSet(1, Array.from({ length: 121 }, (_, i) => { const x = lerp(a, b, i / 120); return [x, den(x - l)]; }));
  }
  function drawWall() {
    rm.dirtyW = false; if (!R) return;
    W.set((c, w, h) => {
      const [a, b] = xrS(), l = lamOf(), ym = Math.max(den(R.sym === "F" ? Math.max(0.3, (R.df - 2) / R.df * R.df2 / (R.df2 + 2)) : 0), 0.05) * 1.15;
      const f = frame(c, 80, 56, 560, 250, { xr: [a, b], yr: [0, ym], t: `${TN[tt]} · ${h0()}`, xl: R.sym === "F" ? "F" : R.sym, yl: "нягт" }); f.clip();
      const shade = (x0, x1, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(f.sx(x0), f.sy(0)); for (let i = 0; i <= 60; i++) { const x = lerp(x0, x1, i / 60); c.lineTo(f.sx(x), f.sy(den(x))); } c.lineTo(f.sx(x1), f.sy(0)); c.closePath(); c.fill(); };
      if (R.sym === "F") shade(R.crit[0], b, "rgba(239,68,68,.45)"); else if (alt === 2) { shade(a, R.crit[0], "rgba(239,68,68,.45)"); shade(R.crit[1], b, "rgba(239,68,68,.45)"); } else if (alt > 0) shade(R.crit[0], b, "rgba(239,68,68,.45)"); else shade(a, R.crit[0], "rgba(239,68,68,.45)");
      const so = clamp(R.st, a, b); if (R.sym === "F" || alt > 0) shade(Math.max(so, R.sym === "F" ? 0 : a), b, "rgba(56,189,248,.35)"); else if (alt < 0) shade(a, so, "rgba(56,189,248,.35)"); else { shade(Math.abs(so), b, "rgba(56,189,248,.35)"); shade(a, -Math.abs(so), "rgba(56,189,248,.35)"); }
      polyl(c, Array.from({ length: 201 }, (_, i) => { const x = lerp(a, b, i / 200); return [f.sx(x), f.sy(den(x))]; }), "#e2e8f0", 3);
      if (R.sym !== "F") polyl(c, Array.from({ length: 201 }, (_, i) => { const x = lerp(a, b, i / 200); return [f.sx(x), f.sy(den(x - l))]; }), "#fb923c", 2.5, [8, 6]);
      c.strokeStyle = "#22c55e"; c.lineWidth = 4; c.beginPath(); c.moveTo(f.sx(so), f.sy(0)); c.lineTo(f.sx(so), f.sy(ym * 0.9)); c.stroke(); f.un();
      txt(c, `${R.sym} = ${nf(R.st, 3)}, df = ${nf(R.df, 1)}${R.df2 ? `, ${R.df2}` : ""}, p = ${pf(R.p)} → ${R.rej ? "H0-г татгалзана" : "H0-г татгалзахгүй"} (α = ${al})`, 80, 360, { f: F(19, 800), c: R.rej ? "#fca5a5" : "#86efac", mw: 600 });
      txt(c, "Улаан — татгалзах муж (α), цэнхэр — p-утгын талбай, улбар шар — H1", 80, 392, { f: F(16, 600), c: "#94a3b8", mw: 600 });
      if (R.ci) txt(c, `${(1 - al) * 100} % CI (${tt === "anova" ? "μ_k − μ₁, Тьюки" : tt === "z1" || tt === "t1" ? "μ" : "нөлөө"}): [${nf(R.ci[0], 3)}; ${nf(R.ci[1], 3)}] г`, 80, 424, { f: F(18, 700), c: "#fde68a", mw: 600 });
      txt(c, `Нөлөөний хэмжээ: ${tt === "anova" ? `η² = ${nf(R.eff, 3)}` : `Коэны d = ${nf(R.eff, 3)}`}`, 80, 456, { f: F(18, 700), c: "#e2e8f0" });
      const pf_ = frame(c, 740, 56, 500, 150, { xr: [Math.min(0, curve.pts[30][0]), Math.max(0, curve.pts[30][0])], yr: [0, 1], t: `Чадлын муруй · 80 %-д n ≥ ${Number.isFinite(curve.nreq) ? curve.nreq : "—"}`, yl: "1 − β" });
      pf_.clip(); polyl(c, [[pf_.x, pf_.sy(0.8)], [pf_.x + pf_.w, pf_.sy(0.8)]], "#22c55e", 1.5, [6, 5]); polyl(c, curve.pts.map(([d, p]) => [pf_.sx(d), pf_.sy(p)]), "#60a5fa", 3);
      dot(c, pf_.sx(dl), pf_.sy(curve.pw), 7, "#f59e0b"); if (mc) { dot(c, pf_.sx(dl), pf_.sy(mc.pw), 6, "#ef4444"); dot(c, pf_.sx(0), pf_.sy(mc.a), 6, "#ef4444"); } pf_.un();
      if (tt === "anova" && R.pairs) {
        const pr = R.pairs, xm = Math.max(...pr.map((q) => Math.max(Math.abs(q.lo), Math.abs(q.hi)))) * 1.1, ff = frame(c, 860, 266, 380, 190, { xr: [-xm, xm], yr: [0, pr.length], t: `Тьюкийн HSD = ${nf(R.hsd, 3)} г (q = ${nf(R.q, 3)})`, ny: 1 });
        ff.clip(); polyl(c, [[ff.sx(0), ff.y], [ff.sx(0), ff.y + ff.h]], "#94a3b8", 1.5, [5, 4]);
        pr.forEach((q, i) => { const y = ff.y + (i + 0.5) * ff.h / pr.length, col = q.sig ? "#f87171" : "#86efac"; polyl(c, [[ff.sx(q.lo), y], [ff.sx(q.hi), y]], col, 3); dot(c, ff.sx(q.d), y, 5, col); }); ff.un();
        pr.forEach((q, i) => txt(c, `${q.b + 1}−${q.a + 1}`, 852, ff.y + (i + 0.5) * ff.h / pr.length, { a: "right", f: F(16, 700), c: "#cbd5e1" }));
      } else if (ci) {
        const ff = frame(c, 740, 266, 500, 190, { xr: [0, NCI], yr: [ci.truth - 2.6 * ci.hw, ci.truth + 2.6 * ci.hw], t: `100 CI: ${ci.cov} хамарсан (${(1 - al) * 100} % хүлээгдэнэ)`, noX: true });
        ff.clip(); polyl(c, [[ff.x, ff.sy(ci.truth)], [ff.x + ff.w, ff.sy(ci.truth)]], "#facc15", 2);
        ci.list.forEach(([a1, b1], i) => { const ok = a1 <= ci.truth && ci.truth <= b1; polyl(c, [[ff.sx(i + 0.5), ff.sy(a1)], [ff.sx(i + 0.5), ff.sy(b1)]], ok ? "#cbd5e1" : "#ef4444", 2.5); }); ff.un();
      } else txt(c, "«100 итгэлцлийн интервал» товчоор хамралтыг шалгана", 740, 330, { f: F(18, 600), c: "#94a3b8", mw: 520 });
    });
  }
  function drawPanel() {
    rm.dirtyP = false; if (!R) return;
    PN.set((c, w, h) => {
      txt(c, "УДИРДЛАГЫН САМБАР · ШАЛГУУР", 30, 38, { f: F(24, 800), c: "#38bdf8" }); txt(c, h0(), 30, 76, { f: F(19, 700), c: "#fde68a", mw: w - 60 });
      const rows = R.m.map((m, j) => [tt === "tp" ? (j ? "Дараа: x̄ (s)" : "Өмнө: x̄ (s)") : tt === "anova" ? `Бүлэг ${j + 1}: x̄ (s)` : tt === "t2" ? `Шугам ${"AB"[j]}: x̄ (s)` : "x̄ (s)", `${nf(m, 2)} (${nf(Math.sqrt(R.v[j]), 2)}) г`]);
      rows.push([`${R.sym}-статистик / df`, `${nf(R.st, 3)} / ${nf(R.df, 1)}${R.df2 ? "; " + R.df2 : ""}`], ["p-утга / α", `${pf(R.p)} / ${al}`, R.rej ? "#fca5a5" : "#86efac"], ["Шийдвэр", R.rej ? "H0-г татгалзана" : "Татгалзах үндэслэлгүй", R.rej ? "#fca5a5" : "#86efac"],
        ["Онолын чадал (δ = " + nf(dl, 1) + ")", `${nf(curve.pw * 100, 1)} %`], ["80 %-ийн чадалд n", Number.isFinite(curve.nreq) ? String(curve.nreq) : "—"]);
      if (mc) rows.push(["МК: α̂ / 1 − β̂", `${nf(mc.a * 100, 1)} / ${nf(mc.pw * 100, 1)} %`, "#fde68a"]);
      kv(c, rows, 30, 122, w - 60, Math.min(44, (h - 140) / rows.length), 20);
    });
  }
  function record() {
    X.row([TN[tt], tt === "anova" ? "μ-ууд ялгаатай" : alt === 2 ? "≠" : alt > 0 ? ">" : "<", tt === "anova" ? `${kk}×${n}` : tt === "t2" || tt === "tp" ? `2×${n}` : n, +dl.toFixed(2), `${R.sym} = ${nf(R.st, 3)}`, tt === "anova" ? `${R.df}; ${R.df2}` : +nf(R.df, 1), pf(R.p), R.rej ? "H0 татгалзав" : "H0 хүлээв",
      tt === "anova" ? `η² ${nf(R.eff, 3)}` : `d ${nf(R.eff, 3)}`, `${nf(curve.pw * 100, 1)} %`, mc ? `${nf(mc.a * 100, 1)} / ${nf(mc.pw * 100, 1)} %` : "—"]);
  }
  function summary() {
    let s = `<b>${TN[tt]}</b> (${h0()}): ${R.sym} = ${nf(R.st, 3)}, df = ${nf(R.df, 1)}${R.df2 ? `; ${R.df2}` : ""}, p = ${pf(R.p)} ${R.rej ? "&lt;" : "≥"} α = ${al} → ${R.rej ? "<b>H0-г татгалзана</b>" : "<b>H0-г татгалзах үндэслэлгүй</b>"}.`;
    if (tt === "anova" && R.pairs) s += ` Тьюкийн HSD = ${nf(R.hsd, 3)} г: ялгаатай хосууд — ${R.pairs.filter((q) => q.sig).map((q) => `${q.b + 1}−${q.a + 1} (p = ${pf(q.p)})`).join(", ") || "алга"}; η² = ${nf(R.eff, 3)}.`;
    else if (R.ci) s += ` ${(1 - al) * 100} % CI: [${nf(R.ci[0], 3)}; ${nf(R.ci[1], 3)}] г; Коэны d = ${nf(R.eff, 3)}.`;
    s += ` Онолын чадал ${nf(curve.pw * 100, 1)} %${Number.isFinite(curve.nreq) ? `, 80 %-ийн чадалд бүлэг бүрт n ≥ ${curve.nreq}` : ""}.`; return s;
  }

  const I = {
    title: "Статистик таамаглал шалгах: Z ба t шалгуур, ANOVA + Тьюкийн HSD, p-утга, I/II төрлийн алдаа, чадал ба итгэлцлийн интервал",
    goal: "Савлах шугамын дүүргэлтийн жингийн (нэрлэсэн μ₀ = 500 г) өгөгдөл дээр <b>H0/H1</b>-ийг томьёолж, <b>Z, нэг түүврийн t, Уэлчийн хоёр түүврийн t, хос t</b> ба <b>нэг хүчин зүйлийн ANOVA</b>-г хийх; p-утга, критик муж, итгэлцлийн интервалаар шийдвэр гаргах; <b>Тьюкийн HSD</b>-ээр аль нийлүүлэгч ялгаатайг тогтоох; <b>Монте-Карло</b>-гоор I төрлийн алдаа α̂ ба чадлыг, <b>чадлын муруй</b>-гаар шаардлагатай n-ийг, <b>100 CI</b>-аар хамралтыг шалгах.",
    kit: ["Дүүргэлтийн шугам: 1–5 бүлгийн жингийн хэмжилт (г), seed-тэй", "Аналитик жин 0.01 г", "3D цэгэн диаграм: бүлгийн дундаж (шар) ба (1 − α) CI (цэнхэр)", "100 давтан түүврийн итгэлцлийн интервалын «ой»", "Графикийн хана: H0/H1 тархалт, татгалзах муж, чадал, Тьюкийн интервал"],
    theory: "<p><b>Шалгуурын статистик:</b> Z = (x̄ − μ₀)/(σ/√n); t = (x̄ − μ₀)/(s/√n), df = n − 1; <b>Уэлч:</b> t = (x̄<sub>B</sub> − x̄<sub>A</sub>)/√(s²<sub>A</sub>/n<sub>A</sub> + s²<sub>B</sub>/n<sub>B</sub>), df — Уэлч–Саттертуэйтийн томьёо; <b>хос:</b> d<sub>i</sub> = y<sub>i</sub> − x<sub>i</sub>, t = d̄/(s<sub>d</sub>/√n). p-утга — H0 үнэн үед ажигласнаас багагүй туйлширсан статистик гарах магадлал; p &lt; α бол H0-г татгалзана. (1 − α) CI: x̄ ± t<sub>1−α/2</sub>·SE.</p>" +
      "<p><b>ANOVA:</b> SS<sub>T</sub> = SS<sub>B</sub> + SS<sub>W</sub>, F = (SS<sub>B</sub>/(k − 1))/(SS<sub>W</sub>/(N − k)), η² = SS<sub>B</sub>/SS<sub>T</sub>. <b>Тьюкийн HSD</b> = q<sub>1−α</sub>(k, N − k)·√(MS<sub>W</sub>/n), q — студентчилсэн далайцын тархалт: P(Q ≤ q) = ∫f<sub>s</sub>(s)·k∫φ(z)[Φ(z) − Φ(z − qs)]<sup>k−1</sup>dz ds (тоон интеграл).</p>" +
      "<p><b>Алдаа ба чадал:</b> I төрөл α = P(H0 татгалзах | H0 үнэн), II төрөл β = P(H0 хүлээх | H1 үнэн), чадал 1 − β. t шалгуурын чадал — төвлөрөлгүй t: T′ = (Z + λ)/√(χ²<sub>ν</sub>/ν), λ = δ/SE; ANOVA — төвлөрөлгүй F, λ = nΣ(μ<sub>j</sub> − μ̄)²/σ² (Пуассоны холимог). Арга зүй — ISO 2854 (дундаж ба дисперсийн үнэлэлт, шалгуур), ISO 16269-4, ISO 5725-2 (давтагдах чанарын ANOVA).</p>",
    safety: "Сургалтын загварчилсан өгөгдөл. Бодит үйлдвэрийн шалгалтад дүүргэлтийн жингийн хууль ёсны шаардлага (OIML R 87, савласан бүтээгдэхүүний тоо хэмжээ), багажийн калибровк, хэмжилтийн тодорхойгүй байдлыг тооцно. Олон шалгуур давтан хийх, өгөгдлийг харсны дараа H1-ийн чиглэл сонгох нь I төрлийн алдааг өсгөнө.",
    steps: ["H0, H1, α ба шалгуурын төрлийг тодорхойлно", "Түүвэр авч шалгуурын статистик, p-утга, CI-аар шийдвэр гаргана", "ANOVA ба Тьюкийн HSD-ээр бүлгүүдийг харьцуулна", "Монте-Карлогоор I төрлийн алдаа α̂ ба чадлыг шалгана", "Чадлын муруйгаар 80 %-ийн чадалд шаардлагатай n-ийг олно", "100 итгэлцлийн интервалын хамралтыг (1 − α)-тай харьцуулна"],
    params: [
      { k: "tt", n: "Шалгуур", opts: [["z1", "Нэг түүврийн Z (σ мэдэгдэх)"], ["t1", "Нэг түүврийн t"], ["t2", "Хоёр түүврийн t (Уэлч)"], ["tp", "Хос түүврийн t"], ["anova", "Нэг хүчин зүйлийн ANOVA + Тьюки"]], v: "t1" },
      { k: "alt", n: "Альтернатив H1", opts: [["2", "Хоёр талт (≠)"], ["1", "Баруун талт (>)"], ["-1", "Зүүн талт (<)"]], v: "2" },
      { k: "al", n: "Ач холбогдлын түвшин α", opts: [["0.01", "0.01"], ["0.05", "0.05"], ["0.1", "0.10"]], v: "0.05" },
      { k: "n", n: "Бүлгийн түүврийн хэмжээ n", min: 3, max: 60, step: 1, v: 12 },
      { k: "dl", n: "Жинхэнэ нөлөө δ (дундажийн шилжилт)", u: "г", min: -15, max: 15, step: 0.5, v: 3 },
      { k: "sg", n: "Стандарт хазайлт σ", u: "г", min: 0.5, max: 12, step: 0.5, v: 4 },
      { k: "sr", n: "σ_B / σ_A (Уэлч)", min: 0.5, max: 2.5, step: 0.1, v: 1 },
      { k: "rho", n: "Хос хэмжилтийн корреляц ρ", min: 0, max: 0.95, step: 0.05, v: 0.7 },
      { k: "kk", n: "ANOVA-гийн бүлгийн тоо k", min: 3, max: 5, step: 1, v: 4 },
      { k: "cv", n: "График", opts: [["null", "H0/H1 тархалт ба критик утга"], ["power", "Чадлын муруй"], ["ci", "100 CI-ийн хамралт"]], v: "null" },
    ],
    actions: [{ k: "new", n: "Түүвэр авах ба шалгах", pri: true, icon: "shuffle" }, { k: "mc", n: "Монте-Карло (1000 давталт)", icon: "play" }, { k: "ci", n: "100 итгэлцлийн интервал", icon: "board" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t", y: "Нягт", type: "line", series: [{ n: "H0" }, { n: "H1" }] },
    cols: ["Шалгуур", "H1", "n", "δ, г", "Статистик", "df", "p-утга", "Шийдвэр", "Нөлөөний хэмжээ", "Чадал (онол)", "α̂ / 1−β̂ (МК)"],
    view: { pos: [0.2, 8.2, 13.8], target: [-0.6, 1.5, -0.4] },
    reset() { seed = newSeed(); sample(); setChart(); X.result(null); },
    onParam(key) {
      if (key === "cv") { if (P.cv === "power") X.step(4); setChart(); return; }
      sample(); setChart(); if (key === "tt" || key === "alt" || key === "al") X.step(0); if (tt === "anova") X.step(2);
    },
    onAction(key) {
      if (key === "new") { seed = newSeed(); sample(); setChart(); X.step(1); if (tt === "anova") X.step(2); X.result(summary()); }
      else if (key === "mc") { runMC(); setChart(); }
      else if (key === "ci") { runCI(); X.setParam("cv", "ci"); setChart(); }
      else if (key === "rec") { record(); X.step(1); X.result(summary()); }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); if ((rm.dirtyW || rm.dirtyP) && g8(dt)) { if (rm.dirtyW) drawWall(); if (rm.dirtyP) drawPanel(); } },
    read() { if (!R) return []; return [["Шалгуур", TN[tt]], [`${R.sym}-статистик`, nf(R.st, 3)], ["p-утга", pf(R.p)], ["Шийдвэр", R.rej ? "H0 татгалзана" : "H0 хүлээнэ"], ["Онолын чадал", `${nf(curve.pw * 100, 1)} %`], ["CI хамралт", ci ? `${ci.cov}/100` : "—"]]; },
    busy: () => false,
    snap: () => ({ seed, mc: !!mc, ci: !!ci }),
    load(S) { if (!S) return; const ns = seedOf(S.seed, seed); if (ns !== seed) { seed = ns; sample(); } if (S.mc && !mc) runMC(); if (S.ci && !ci) runCI(); setChart(); },
    dispose() { },
  };
  return I;
};

/* ======================= reg — регресс ба корреляц: бетоны бат бэх (Абрамсын хууль) ======================= */
M.reg = (X) => {
  const P = X.p, g8 = gate(8), NM = 241, GS = 20, AX = { x0: -7.0, y0: 0, z0: -1.3, sx: 6.6, sy: 2.6, sz: 3.6 }, W1 = [0.3, 0.75], C2 = [220, 500], YR = [0, 60];
  const MN = { lin1: "Энгийн шугаман: f = b₀ + b₁w", lin2: "Олон хүчин зүйлийн: f = b₀ + b₁w + b₂C", poly: "Полином: f = Σbⱼuʲ + b·C", exp: "Экспоненциал (Абрамс): f = a·e^{b(w−0.5)} + c·C" };
  const rm = room(X), W = rm.wall, PN = rm.panel;
  const ax = axes3(X, { ...AX, n: 5, names: ["w/c — ус/цемент", "f_c, МПа", "C — цемент, кг/м³"] });
  const pts = dots(X, NM, 0.08), ptr = ptrTrack(X), rs = segs(X, NM, { op: 0.85 }), wf = segs(X, 2 * GS * (GS + 1), { op: 0.55 });
  const sgeo = new T.PlaneGeometry(1, 1, GS, GS), spos = sgeo.attributes.position, surf = new T.Mesh(sgeo, own(X, "#38bdf8", { op: 0.35, side: true, r: 0.3 })); X.g.add(surf);
  X.tag(surf, "Тааруулсан регрессийн гадаргуу f̂(w, C)"); X.tag(rs.ls, "Үлдэгдэл eᵢ = yᵢ − ŷᵢ (улаан — эерэг, цэнхэр — сөрөг)");
  // шахалтын туршилтын машин (EN 12390-3, 150 мм куб)
  const PXp = 1.5, PZp = 1.3; X.add(X.rbox(1.3, 0.28, 1.0, 0.04, "#1e3a8a", { m: 0.4 }), PXp, 0, PZp); for (const s of [-1, 1]) X.add(X.cyl(0.06, 0.06, 2.1, "#cbd5e1", { m: 0.8, r: 0.25 }), PXp + s * 0.48, 0.28, PZp);
  X.add(X.box(1.25, 0.26, 0.6, "#1e3a8a", { m: 0.4 }), PXp, 2.2, PZp); X.add(X.cyl(0.26, 0.26, 0.06, "#94a3b8", { m: 0.8 }), PXp, 0.28, PZp);
  const pist = X.add(X.cyl(0.18, 0.18, 1.0, "#e2e8f0", { m: 0.9, r: 0.2 }), PXp, 0.7, PZp), cube = X.add(X.box(0.34, 0.34, 0.34, "#a8a29e", { r: 0.95 }), PXp, 0.34, PZp);
  const pscr = X.screen(1.1, 0.55, { px: 440, bg: "#0b1220" }); pscr.mesh.position.set(PXp + 1.2, 0.95, PZp + 0.1); X.g.add(pscr.mesh); X.add(X.cyl(0.03, 0.04, 0.68, "#475569"), PXp + 1.2, 0, PZp + 0.05);
  X.tag(cube, "150 мм бетон куб (EN 12390-3 / MNS): f_c = F/A, A = 22 500 мм²"); X.tag(pscr.mesh, "Шахалтын машины дэлгэц: сонгосон сорьцын ачаалал ба бат бэх");

  let seed = 1, n = 60, w = null, C = null, y = null, N = 0, fitR = null, cmp = null, sel = -1, seen = new Set(), anim = 0;
  const um = (v) => (v - W1[0]) / (W1[1] - W1[0]), vm = (v) => (v - C2[0]) / (C2[1] - C2[0]), ym = (v) => clamp((v - YR[0]) / (YR[1] - YR[0]), -0.05, 1.1);
  const wp = (a, c, f) => [AX.x0 + um(a) * AX.sx, AX.y0 + ym(f) * AX.sy, AX.z0 + vm(c) * AX.sz];
  function gen() {
    n = clamp(+P.n | 0, 15, 200); const r = rng(seed), rho = clamp(+P.rho, 0, 0.95), sg = clamp(+P.sg, 0.5, 8), tr = P.tr === "lin" ? "lin" : "exp", out = !!P.out;
    N = n + (out ? 1 : 0); w = new Float64Array(N); C = new Float64Array(N); y = new Float64Array(N);
    for (let i = 0; i < n; i++) { const z1 = r.g(), z2 = -rho * z1 + Math.sqrt(1 - rho * rho) * r.g(); w[i] = clamp(0.5 + 0.07 * z1, 0.31, 0.74); C[i] = clamp(360 + 50 * z2, 230, 490); y[i] = truth(w[i], C[i], tr) + sg * r.g(); }
    if (out) { w[n] = 0.72; C[n] = 300; y[n] = truth(0.72, 300, tr) + 22; }
    sel = -1; cmp = null;
  }
  const truth = (a, c, tr) => (tr === "lin" ? 30 - 100 * (a - 0.5) : 30 * Math.exp(-3.2 * (a - 0.5))) + 3.5 * (c - 360) / 50;
  const z2 = (c) => (c - 360) / 50, uu = (a) => (a - 0.5) / 0.1;
  const rowOf = (m, a, c, d) => m === "lin1" ? [1, a] : m === "lin2" ? [1, a, z2(c)] : (() => { const r = [1]; for (let j = 1; j <= d; j++) r.push(uu(a) ** j); r.push(z2(c)); return r; })();
  function fit(m) {
    const d = clamp(+P.deg | 0, 2, 5); let o, pred, coef, k, J = null;
    if (m !== "exp") {
      const Xr = Array.from({ length: N }, (_, i) => rowOf(m, w[i], C[i], d)); o = ols(Xr, y); if (!o) return null; k = o.p;
      const nm = m === "lin1" ? ["b₀", "b₁ (w/c)"] : m === "lin2" ? ["b₀", "b₁ (w/c)", "b₂ (C/50)"] : ["b₀", ...Array.from({ length: d }, (_, j) => `b${j + 1} (u^${j + 1})`), "b (C/50)"];
      coef = o.b.map((b, j) => ({ n: nm[j], b, se: o.se[j] })); pred = (a, c) => { const r = rowOf(m, a, c, d); let s = 0; for (let j = 0; j < r.length; j++) s += r[j] * o.b[j]; return s; };
      o.sem = (a, c) => { const r = rowOf(m, a, c, d); let s = 0; for (let i = 0; i < r.length; i++) for (let j = 0; j < r.length; j++) s += r[i] * o.Ci[i][j] * r[j]; return Math.sqrt(Math.max(0, s * o.s2)); };
    } else {
      // Левенберг–Марквардт: θ = [a, b, c]
      let lnOk = true; for (let i = 0; i < N; i++) if (!(y[i] > 0)) lnOk = false;
      let th = [mean(y), -3, 0]; if (lnOk) { const o0 = ols(Array.from({ length: N }, (_, i) => [1, w[i] - 0.5]), Array.from(y, (v) => Math.log(v))); if (o0) th = [Math.exp(o0.b[0]), o0.b[1], 0]; }
      const sse = (t) => { let s = 0; for (let i = 0; i < N; i++) s += (y[i] - (t[0] * Math.exp(t[1] * (w[i] - 0.5)) + t[2] * z2(C[i]))) ** 2; return s; };
      let mu = 1e-3, cur = sse(th);
      for (let it = 0; it < 80; it++) {
        const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], g = [0, 0, 0];
        for (let i = 0; i < N; i++) { const e = Math.exp(th[1] * (w[i] - 0.5)), j = [e, th[0] * (w[i] - 0.5) * e, z2(C[i])], r = y[i] - (th[0] * e + th[2] * j[2]); for (let a = 0; a < 3; a++) { g[a] += j[a] * r; for (let b = 0; b < 3; b++) A[a][b] += j[a] * j[b]; } }
        const Am = A.map((r, a) => r.map((v, b) => v + (a === b ? mu * (A[a][a] || 1) : 0))), Ai = invM(Am); if (!Ai) break;
        const dlt = Ai.map((r) => r[0] * g[0] + r[1] * g[1] + r[2] * g[2]), tn = th.map((v, a) => v + dlt[a]), sn = sse(tn);
        if (sn < cur) { th = tn; mu = Math.max(1e-9, mu / 4); if (cur - sn < 1e-12 * (1 + cur)) { cur = sn; break; } cur = sn; } else mu *= 8;
      }
      J = Array.from({ length: N }, (_, i) => { const e = Math.exp(th[1] * (w[i] - 0.5)); return [e, th[0] * (w[i] - 0.5) * e, z2(C[i])]; });
      const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (const j of J) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) A[a][b] += j[a] * j[b];
      const Ci = invM(A) || [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; k = 3; const df = N - k, s2 = cur / df, ybar = mean(y); let sst = 0; for (let i = 0; i < N; i++) sst += (y[i] - ybar) ** 2;
      pred = (a, c) => th[0] * Math.exp(th[1] * (a - 0.5)) + th[2] * z2(c);
      const fitv = Float64Array.from({ length: N }, (_, i) => pred(w[i], C[i])), h = Float64Array.from(J, (j) => { let s = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) s += j[a] * Ci[a][b] * j[b]; return s; });
      const r2 = 1 - cur / sst; o = { b: th, se: th.map((_, a) => Math.sqrt(Math.max(0, Ci[a][a] * s2))), s2, sse: cur, sst, r2, r2a: 1 - (1 - r2) * (N - 1) / df, F: ((sst - cur) / (k - 1)) / s2, df, fit: fitv, h, n: N, p: k, Ci };
      o.pF = fSf(o.F, k - 1, df); o.sem = (a, c) => { const e = Math.exp(th[1] * (a - 0.5)), j = [e, th[0] * (a - 0.5) * e, z2(c)]; let s = 0; for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) s += j[x] * Ci[x][z] * j[z]; return Math.sqrt(Math.max(0, s * s2)); };
      coef = [{ n: "a (w/c = 0.5 үеийн f_c)", b: th[0], se: o.se[0] }, { n: "b (экспонент)", b: th[1], se: o.se[1] }, { n: "c (C/50)", b: th[2], se: o.se[2] }];
    }
    coef.forEach((q) => { q.t = q.b / (q.se || 1e-300); q.p = t2p(q.t, o.df); });
    const res = Float64Array.from({ length: N }, (_, i) => y[i] - o.fit[i]), s = Math.sqrt(o.s2), cook = new Float64Array(N), sr = new Float64Array(N);
    for (let i = 0; i < N; i++) { const hi = Math.min(0.999, o.h[i]); sr[i] = res[i] / (s * Math.sqrt(1 - hi)); cook[i] = res[i] * res[i] / (k * o.s2) * hi / ((1 - hi) ** 2); }
    let dn = 0, dd = 0; for (let i = 0; i < N; i++) { dd += res[i] * res[i]; if (i) dn += (res[i] - res[i - 1]) ** 2; }
    const r12 = corr(w, C), vif = m === "lin1" ? NaN : 1 / Math.max(1e-9, 1 - r12 * r12);
    const infl = []; for (let i = 0; i < N; i++) if (cook[i] > 4 / N) infl.push(i);
    return { m, k, coef, o, pred, res, sr, cook, s, dw: dn / dd, vif, r12, aic: N * Math.log(o.sse / N) + 2 * (k + 1), infl, d: clamp(+P.deg | 0, 2, 5) };
  }
  function corrs() { const r = corr(w, y), t = r * Math.sqrt((N - 2) / Math.max(1e-12, 1 - r * r)), rs_ = corr(ranks(w), ranks(y)); return { r, p: t2p(t, N - 2), rs: rs_, ps: t2p(rs_ * Math.sqrt((N - 2) / Math.max(1e-12, 1 - rs_ * rs_)), N - 2) }; }
  function refit() {
    const m = pick(P.mdl, Object.keys(MN), "lin2"); fitR = fit(m); if (!fitR) return; fitR.cr = corrs();
    seen.add(m); X.step(0); if (m === "lin1") X.step(1); if (m === "lin2") X.step(2); if (m === "poly" || m === "exp") X.step(3);
    draw3D(); rm.dirtyW = rm.dirtyP = true; pressShow(sel >= 0 ? sel : fitR.infl.length ? fitR.infl[0] : 0);
  }
  function draw3D() {
    const f = fitR; rs.begin();
    for (let i = 0; i < NM; i++) { if (i >= N) { hide(pts, i); continue; } const [x0, y0, z0] = wp(w[i], C[i], y[i]), big = f.cook[i] > 4 / N, sc = big ? 1.55 : i === sel ? 1.4 : 1;
      put(pts, i, x0, y0, z0, sc, sc, sc); ccol(pts, i, i === sel ? "#ffffff" : big ? "#f59e0b" : heat(0.1 + 0.8 * ym(y[i])));
      const yf = wp(w[i], C[i], f.o.fit[i])[1]; rs.add(x0, y0, z0, x0, yf, z0, f.res[i] > 0 ? "#f87171" : "#60a5fa"); }
    rs.end(); upd(pts);
    for (let i = 0; i <= GS; i++) for (let j = 0; j <= GS; j++) { const a = lerp(W1[0], W1[1], j / GS), c = lerp(C2[0], C2[1], i / GS), [x0, y0, z0] = wp(a, c, f.pred(a, c)); spos.setXYZ(i * (GS + 1) + j, x0, y0, z0); }
    spos.needsUpdate = true; sgeo.computeVertexNormals(); sgeo.computeBoundingSphere();
    wf.begin(); for (let i = 0; i <= GS; i++) for (let j = 0; j < GS; j++) { const q = i * (GS + 1) + j, q2 = j * (GS + 1) + i;
      wf.add(spos.getX(q), spos.getY(q), spos.getZ(q), spos.getX(q + 1), spos.getY(q + 1), spos.getZ(q + 1), "#7dd3fc"); wf.add(spos.getX(q2), spos.getY(q2), spos.getZ(q2), spos.getX(q2 + GS + 1), spos.getY(q2 + GS + 1), spos.getZ(q2 + GS + 1), "#7dd3fc"); } wf.end();
  }
  function pressShow(i) { if (!fitR || i < 0 || i >= N) return; anim = 1; pscr.set([`#${i + 1}  w/c ${nf(w[i], 3)}`, `F = ${nf(y[i] * 22.5, 0)} кН`, `f_c = ${nf(y[i], 1)} МПа`]); }
  X.tag(pts, "Бетон куб сорьц: дарж сонгоход үлдэгдэл, leverage, Кукийн зайг харуулна (улбар шар — нөлөөтэй цэг)", () => {
    const h = ptr.hit(pts); if (!h || !fitR || h.instanceId >= N) return; const i = h.instanceId, f = fitR; sel = i; draw3D(); pressShow(i); rm.dirtyP = true;
    X.note(`Сорьц #${i + 1}: w/c ${nf(w[i], 3)}, C ${nf(C[i], 0)} кг/м³, f_c ${nf(y[i], 2)} МПа; ŷ ${nf(f.o.fit[i], 2)}, e ${nf(f.res[i], 2)}, стандартчилсан ${nf(f.sr[i], 2)}, h ${nf(f.o.h[i], 3)} (2p/n = ${nf(2 * f.k / N, 3)}), Кук D ${nf(f.cook[i], 3)} (4/n = ${nf(4 / N, 3)})`); });
  function setChart() {
    const f = fitR; if (!f) return; const cv = P.cv;
    if (cv === "resid") { X.chartCfg({ x: "ŷ, МПа", y: "e = y − ŷ, МПа", type: "scatter", series: [{ n: "Үлдэгдэл", c: "#2563eb" }], lines: [{ y: 0, c: "#64748b" }, { y: 2 * f.s, n: "+2s", c: "#dc2626" }, { y: -2 * f.s, n: "−2s", c: "#dc2626" }], xr: null, yr: null, logy: false }); X.plotSet(0, Array.from({ length: N }, (_, i) => [f.o.fit[i], f.res[i]])); return; }
    if (cv === "qq") { const o = Array.from(f.sr).sort((a, b) => a - b); X.chartCfg({ x: "Хэвийн квантиль", y: "Стандартчилсан үлдэгдэл", type: "scatter", series: [{ n: "Q–Q", c: "#2563eb" }, { n: "y = x", c: "#dc2626" }], lines: [], xr: null, yr: null, logy: false });
      X.plotSet(0, o.map((v, i) => [zInv((i + 0.5) / N), v])); X.plotSet(1, [[-3, -3], [3, 3]]); return; }
    if (cv === "cook") { X.chartCfg({ x: "Сорьцын дугаар", y: "Кукийн зай D", type: "scatter", series: [{ n: "D", c: "#ea580c" }], lines: [{ y: 4 / N, n: "4/n", c: "#dc2626" }], xr: [1, N], yr: null, logy: false }); X.plotSet(0, Array.from(f.cook, (v, i) => [i + 1, v])); return; }
    const cm = mean(C); X.chartCfg({ x: "w/c", y: "f_c, МПа", type: "both", series: [{ n: "Сорьц", c: "#2563eb" }, { n: `f̂ (C = ${nf(cm, 0)})`, c: "#dc2626" }, { n: "95 % CI", c: "#f59e0b" }, { n: "", c: "#f59e0b" }], lines: [], xr: W1, yr: null, logy: false });
    X.plotSet(0, Array.from({ length: N }, (_, i) => [w[i], y[i]])); const tq = tInv(0.975, f.o.df), g = (s) => Array.from({ length: 31 }, (_, j) => { const a = lerp(W1[0], W1[1], j / 30); return [a, f.pred(a, cm) + s * tq * f.o.sem(a, cm)]; });
    X.plotSet(1, g(0)); X.plotSet(2, g(1)); X.plotSet(3, g(-1));
  }
  function drawWall() {
    rm.dirtyW = false; const f = fitR; if (!f) return; const cm = mean(C);
    W.set((c) => {
      const FW = 520, FH = 150, A1 = 84, A2 = 730, B1 = 54, B2 = 292;
      let fr = frame(c, A1, B1, FW, FH, { xr: W1, yr: YR, t: `${MN[f.m]} · R² = ${nf(f.o.r2, 4)}`, yl: "f_c" }); fr.clip();
      const tq = tInv(0.975, f.o.df), band = []; for (let j = 0; j <= 40; j++) { const a = lerp(W1[0], W1[1], j / 40); band.push([a, f.pred(a, cm), f.o.sem(a, cm) * tq]); }
      c.fillStyle = "rgba(245,158,11,.25)"; c.beginPath(); band.forEach(([a, p, e], j) => (j ? c.lineTo(fr.sx(a), fr.sy(p + e)) : c.moveTo(fr.sx(a), fr.sy(p + e)))); for (let j = band.length - 1; j >= 0; j--) c.lineTo(fr.sx(band[j][0]), fr.sy(band[j][1] - band[j][2])); c.closePath(); c.fill();
      for (let i = 0; i < N; i++) dot(c, fr.sx(w[i]), fr.sy(y[i]), f.cook[i] > 4 / N ? 6 : 4, f.cook[i] > 4 / N ? "#f59e0b" : "#93c5fd");
      polyl(c, band.map(([a, p]) => [fr.sx(a), fr.sy(p)]), "#f43f5e", 3); fr.un();
      const fl = Array.from(f.o.fit), fx = [Math.min(...fl) - 1, Math.max(...fl) + 1], ra = Math.max(3 * f.s, ...Array.from(f.res, Math.abs)) * 1.1;
      fr = frame(c, A2, B1, FW, FH, { xr: fx, yr: [-ra, ra], t: `Үлдэгдэл ба ŷ · s = ${nf(f.s, 2)} МПа, DW = ${nf(f.dw, 2)}` }); fr.clip();
      polyl(c, [[fr.x, fr.sy(0)], [fr.x + fr.w, fr.sy(0)]], "#94a3b8", 1.5); for (const s of [-2, 2]) polyl(c, [[fr.x, fr.sy(s * f.s)], [fr.x + fr.w, fr.sy(s * f.s)]], "#ef4444", 1.5, [6, 5]);
      for (let i = 0; i < N; i++) dot(c, fr.sx(f.o.fit[i]), fr.sy(f.res[i]), 4, Math.abs(f.sr[i]) > 2 ? "#f87171" : "#93c5fd"); fr.un();
      const o = Array.from(f.sr).sort((a, b) => a - b), qm = Math.max(3, Math.abs(o[0]), Math.abs(o[N - 1])) * 1.05;
      fr = frame(c, A1, B2, FW, FH, { xr: [-3, 3], yr: [-qm, qm], t: "Стандартчилсан үлдэгдлийн хэвийн Q–Q", xl: "z" }); fr.clip();
      polyl(c, [[fr.sx(-3), fr.sy(-3)], [fr.sx(3), fr.sy(3)]], "#f43f5e", 2); o.forEach((v, i) => dot(c, fr.sx(zInv((i + 0.5) / N)), fr.sy(v), 3.5, "#93c5fd")); fr.un();
      const cmx = Math.max(4 / N * 2, ...Array.from(f.cook)) * 1.1; fr = frame(c, A2, B2, FW, FH, { xr: [0, N + 1], yr: [0, cmx], t: `Кукийн зай · нөлөөтэй (D > 4/n): ${f.infl.length}`, xl: "сорьц" }); fr.clip();
      const bw = Math.max(1.5, FW / (N + 1) * 0.7); for (let i = 0; i < N; i++) { const v = f.cook[i]; c.fillStyle = v > 4 / N ? "#f59e0b" : "#60a5fa"; c.fillRect(fr.sx(i + 1) - bw / 2, fr.sy(v), bw, fr.sy(0) - fr.sy(v)); }
      polyl(c, [[fr.x, fr.sy(4 / N)], [fr.x + fr.w, fr.sy(4 / N)]], "#ef4444", 1.5, [6, 5]); fr.un();
    });
  }
  function drawPanel() {
    rm.dirtyP = false; const f = fitR; if (!f) return;
    PN.set((c, w_, h) => {
      txt(c, "УДИРДЛАГЫН САМБАР · РЕГРЕСС", 30, 38, { f: F(24, 800), c: "#38bdf8" }); txt(c, MN[f.m] + (f.m === "poly" ? ` (d = ${f.d})` : ""), 30, 74, { f: F(18, 700), c: "#fde68a", mw: w_ - 60 });
      ["Коэффициент", "b", "SE", "p"].forEach((t, i) => txt(c, t, i ? 470 + (i - 1) * 180 : 30, 110, { a: i ? "right" : "left", f: F(17, 800), c: "#93c5fd" }));
      const lh = Math.min(30, 210 / f.coef.length); f.coef.forEach((q, i) => { const yy = 140 + i * lh; txt(c, q.n, 30, yy, { f: F(17, 600), mw: 300 }); txt(c, nf(q.b, 3), 470, yy, { a: "right", f: F(17, 700) }); txt(c, nf(q.se, 3), 650, yy, { a: "right", f: F(17, 600), c: "#cbd5e1" }); txt(c, pf(q.p), 830, yy, { a: "right", f: F(17, 700), c: q.p < 0.05 ? "#86efac" : "#fca5a5" }); });
      const y0 = 150 + f.coef.length * lh;
      kv(c, [["R² / R²adj", `${nf(f.o.r2, 4)} / ${nf(f.o.r2a, 4)}`], ["F (p)", `${nf(f.o.F, 1)} (${pf(f.o.pF)})`], ["s (RMSE) / AIC", `${nf(f.s, 2)} МПа / ${nf(f.aic, 1)}`], ["VIF (r₁₂ = " + nf(f.r12, 2) + ")", f.m === "lin1" ? "—" : nf(f.vif, 2), f.vif > 5 ? "#fca5a5" : null],
        ["Дурбин–Уотсон", nf(f.dw, 2)], ["Пирсон r (p) · Спирмен ρ", `${nf(f.cr.r, 3)} (${pf(f.cr.p)}) · ${nf(f.cr.rs, 3)}`]], 30, y0, w_ - 60, Math.min(40, (h - y0 - 10) / 6), 18);
    });
  }
  function rowOfFit(f) { return [MN[f.m].split(":")[0] + (f.m === "poly" ? ` d=${f.d}` : ""), f.k, N, +f.o.r2.toFixed(4), +f.o.r2a.toFixed(4), +f.s.toFixed(3), +f.aic.toFixed(2), `${nf(f.o.F, 1)} (${pf(f.o.pF)})`, f.m === "lin1" ? "—" : +f.vif.toFixed(2), +f.dw.toFixed(2), f.infl.length ? f.infl.map((i) => "#" + (i + 1)).slice(0, 4).join(" ") : "—"]; }

  const I = {
    title: "Регресс ба корреляц: бетоны шахалтын бат бэхийн OLS, олон хүчин зүйлийн 3D хавтгай, полином, Абрамсын экспоненциал загвар",
    goal: "150 мм-ийн бетон кубын 28 хоногийн шахалтын бат бэх f_c-г <b>ус/цементийн харьцаа w/c</b> ба <b>цементийн хэмжээ C</b>-ээр тайлбарлах регрессийн загвар байгуулах: энгийн шугаман, <b>x₁ + x₂ 3D хавтгай</b>, полином, <b>экспоненциал (Абрамсын хууль)</b> — Левенберг–Марквардт; коэффициентийн t, R², R²adj, F, <b>VIF</b> (олон шугаман хамаарал), <b>үлдэгдлийн шинжилгээ</b>, leverage, <b>Кукийн зай</b>; Пирсон ба Спирменийн корреляц; AIC-аар загвар сонгох.",
    kit: ["Бетон куб сорьц 15–200 (w/c, C, f_c), seed-тэй", "Шахалтын туршилтын машин (EN 12390-3 зарчмаар), сорьцын ачаалал кН", "3D координат: w/c × C × f_c, тааруулсан гадаргуу, үлдэгдлийн саваа", "Графикийн хана: тааруулга + 95 % CI, үлдэгдэл, Q–Q, Кукийн зай", "Удирдлагын самбар: коэффициент, SE, p, R², VIF, DW"],
    theory: "<p><b>OLS:</b> b̂ = (XᵀX)<sup>−1</sup>Xᵀy, Cov(b̂) = s²(XᵀX)<sup>−1</sup>, s² = SSE/(n − p); t<sub>j</sub> = b̂<sub>j</sub>/SE<sub>j</sub> ~ t(n − p). R² = 1 − SSE/SST, R²<sub>adj</sub> = 1 − (1 − R²)(n − 1)/(n − p); F = (SSR/(p − 1))/(SSE/(n − p)). AIC = n·ln(SSE/n) + 2(p + 1). Дундаж хариултын CI: ŷ<sub>0</sub> ± t<sub>0.975</sub>·s√(x₀ᵀ(XᵀX)<sup>−1</sup>x₀).</p>" +
      "<p><b>Абрамсын хууль:</b> f_c = A/B<sup>w/c</sup> ⇔ f = a·e<sup>b(w − 0.5)</sup> + c·C — шугаман бус ХБКТ, Левенберг–Марквардт: (JᵀJ + μ·diag)δ = Jᵀr; эхний утгыг ln f-ийн шугаман регрессээс. <b>VIF</b> = 1/(1 − r²<sub>12</sub>) &gt; 5 — олон шугаман хамаарал (коэффициентийн SE томорно). <b>Leverage</b> h<sub>ii</sub> = x<sub>i</sub>ᵀ(XᵀX)<sup>−1</sup>x<sub>i</sub> (&gt; 2p/n — өндөр), <b>Кукийн зай</b> D<sub>i</sub> = e²<sub>i</sub>h<sub>ii</sub>/(p·s²(1 − h<sub>ii</sub>)²) &gt; 4/n — нөлөөтэй. Дурбин–Уотсон DW = Σ(e<sub>t</sub> − e<sub>t−1</sub>)²/Σe² ≈ 2 — автокорреляцгүй.</p>" +
      "<p><b>Корреляц:</b> Пирсон r = s<sub>xy</sub>/(s<sub>x</sub>s<sub>y</sub>), t = r√(n − 2)/√(1 − r²); Спирмен ρ<sub>S</sub> — зэрэглэлийн Пирсон (монотон, шугаман бус хамаарлыг илрүүлнэ). Шулуун шугамын калибровкын функц — ISO/TS 28037; бетоны сорьцын туршилт — EN 12390-3 (MNS EN 12390-3).</p>",
    safety: "Өгөгдөл сургалтын (загварын утга). Бодит шахалтын туршилтад машины хамгаалалтын хаалт, ачааллын хурд (0.6 ± 0.2 МПа/с), сорьцын тэгш байдлыг мөрдөж, бутрах үеийн хэлтэрхийнээс хамгаална. Нөлөөтэй цэгийг шалтгааныг нь тогтоолгүйгээр (буруу хадгалалт, хэмжилтийн алдаа) устгахгүй — тайланд тэмдэглэнэ.",
    steps: ["Сорьцын өгөгдлийг 3D-д ажиглаж Пирсон ба Спирменийн корреляцыг тооцно", "Энгийн шугаман регрессийн коэффициент, R², F-ийг үнэлнэ", "x₁ + x₂ олон хүчин зүйлийн хавтгай ба VIF-ийг шинжилнэ", "Полином ба экспоненциал (Абрамсын) загварыг тааруулна", "Үлдэгдэл, leverage, Кукийн зайгаар нөлөөтэй цэгийг илрүүлнэ", "AIC ба R²adj-аар загваруудыг харьцуулж сонгоно"],
    params: [
      { k: "mdl", n: "Загвар", opts: [["lin1", "Энгийн шугаман (w/c)"], ["lin2", "Олон хүчин зүйлийн (w/c + C) — 3D хавтгай"], ["poly", "Полином (w/c) + C"], ["exp", "Экспоненциал — Абрамсын хууль"]], v: "lin2" },
      { k: "deg", n: "Полиномын зэрэг d", min: 2, max: 5, step: 1, v: 2 },
      { k: "tr", n: "Жинхэнэ хамаарал (өгөгдөл үүсгэх)", opts: [["exp", "Абрамсын (шугаман бус)"], ["lin", "Шугаман"]], v: "exp" },
      { k: "n", n: "Сорьцын тоо n", min: 15, max: 200, step: 5, v: 60 },
      { k: "sg", n: "Хэмжилтийн шуугиан σ", u: "МПа", min: 0.5, max: 8, step: 0.1, v: 2.5 },
      { k: "rho", n: "w/c ба C-ийн хамаарал |ρ|", min: 0, max: 0.95, step: 0.05, v: 0.5 },
      { k: "out", n: "Нөлөөтэй хэт утга нэмэх (буруу хадгалсан сорьц)", bool: true, v: false },
      { k: "cv", n: "График", opts: [["fit", "Тааруулга ба 95 % CI"], ["resid", "Үлдэгдэл ба ŷ"], ["qq", "Үлдэгдлийн Q–Q"], ["cook", "Кукийн зай"]], v: "fit" },
    ],
    actions: [{ k: "fit", n: "Тааруулж бүртгэх", pri: true, icon: "check" }, { k: "cmp", n: "Бүх загварыг харьцуулах (AIC)", icon: "board" }, { k: "new", n: "Шинэ сорьцын багц", icon: "shuffle" }],
    chart: { x: "w/c", y: "f_c, МПа", type: "both", series: [{ n: "Сорьц" }, { n: "f̂" }] },
    cols: ["Загвар", "p", "n", "R²", "R²adj", "s, МПа", "AIC", "F (p)", "VIF", "DW", "Нөлөөтэй цэг"],
    view: { pos: [0.4, 8.2, 13.6], target: [-0.8, 1.4, -0.4] },
    reset() { seed = newSeed(); seen = new Set(); gen(); refit(); setChart(); X.result(null); },
    onParam(key) {
      if (key === "cv") { if (P.cv !== "fit") X.step(4); setChart(); return; }
      if (key === "n" || key === "sg" || key === "rho" || key === "tr" || key === "out") { gen(); if (key === "out" && P.out) X.step(4); }
      refit(); setChart();
    },
    onAction(key) {
      if (key === "fit") { refit(); setChart(); X.row(rowOfFit(fitR)); const f = fitR;
        X.result(`<b>${MN[f.m]}</b>: R² = ${nf(f.o.r2, 4)}, R²adj = ${nf(f.o.r2a, 4)}, s = ${nf(f.s, 2)} МПа, F = ${nf(f.o.F, 1)} (p ${pf(f.o.pF)}), AIC = ${nf(f.aic, 1)}. ${f.coef.map((q) => `${q.n.split(" ")[0]} = ${nf(q.b, 3)} ± ${nf(q.se, 3)} (p ${pf(q.p)})`).join("; ")}. ${f.m !== "lin1" ? `VIF = ${nf(f.vif, 2)}${f.vif > 5 ? " — олон шугаман хамаарал өндөр" : ""}. ` : ""}Пирсон r = ${nf(f.cr.r, 3)}, Спирмен ρ = ${nf(f.cr.rs, 3)}. Нөлөөтэй цэг: ${f.infl.length ? f.infl.map((i) => "#" + (i + 1)).join(", ") : "алга"}.`); }
      else if (key === "cmp") {
        cmp = ["lin1", "lin2", "poly", "exp"].map((m) => fit(m)).filter(Boolean); cmp.forEach((f) => X.row(rowOfFit(f))); const b = cmp.reduce((a, q) => (q.aic < a.aic ? q : a)), b2 = cmp.reduce((a, q) => (q.o.r2a > a.o.r2a ? q : a));
        X.step(5); X.bars(null); X.result(`<b>Загварын харьцуулалт:</b> ${cmp.map((f) => `${MN[f.m].split(":")[0]} — AIC ${nf(f.aic, 1)}, R²adj ${nf(f.o.r2a, 4)}`).join("; ")}. Хамгийн бага AIC — <b>${MN[b.m].split(":")[0]}</b>${b2.m !== b.m ? `, хамгийн өндөр R²adj — ${MN[b2.m].split(":")[0]}` : ""}. ${P.tr === "lin" ? "Өгөгдөл шугаман тул нэмэлт гишүүн AIC-ийг сайжруулахгүй." : "Жинхэнэ хамаарал экспоненциал тул шугаман загварын үлдэгдэлд муруй хэлбэр үлдэнэ."}`); }
      else if (key === "new") { seed = newSeed(); gen(); refit(); setChart(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (anim > 0) { anim = Math.max(0, anim - dt * 1.2); const k = Math.sin((1 - anim) * Math.PI); pist.position.y = 0.7 - 0.02 * k; cube.scale.set(1 + 0.03 * k, 1 - 0.03 * k, 1 + 0.03 * k); }
      if ((rm.dirtyW || rm.dirtyP) && g8(dt)) { if (rm.dirtyW) drawWall(); if (rm.dirtyP) drawPanel(); }
    },
    read() { const f = fitR; if (!f) return []; return [["Загвар", MN[f.m].split(":")[0]], ["R² / R²adj", `${nf(f.o.r2, 4)} / ${nf(f.o.r2a, 4)}`], ["s", nf(f.s, 2), "МПа"], ["AIC", nf(f.aic, 1)], ["VIF", f.m === "lin1" ? "—" : nf(f.vif, 2)], ["Нөлөөтэй цэг", String(f.infl.length)]]; },
    busy: () => false,
    snap: () => ({ seed, sel }),
    load(S) { if (!S) return; const ns = seedOf(S.seed, seed), sl = Number.isInteger(S.sel) ? clamp(S.sel, -1, NM - 1) : -1, s2 = sl < N ? sl : -1; if (ns === seed && s2 === sel && fitR) return; if (ns !== seed) { seed = ns; gen(); } sel = s2; refit(); setChart(); },
    dispose() { ptr.off(); },
  };
  return I;
};

/* ======================= mva — олон хэмжээст: PCA, факторын шинжилгээ (varimax), Уорд ба k-means ======================= */
function varimax(Lm, p, m) {
  const h = Lm.map((r) => Math.sqrt(Math.max(1e-12, r.reduce((s, v) => s + v * v, 0)))), A = Lm.map((r, i) => r.map((v) => v / h[i]));
  for (let sw = 0; sw < 60; sw++) { let mx = 0;
    for (let j = 0; j < m - 1; j++) for (let k = j + 1; k < m; k++) {
      let a = 0, b = 0, cc = 0, d = 0; for (let i = 0; i < p; i++) { const x = A[i][j], y = A[i][k], u = x * x - y * y, v = 2 * x * y; a += u; b += v; cc += u * u - v * v; d += 2 * u * v; }
      const ph = 0.25 * Math.atan2(d - 2 * a * b / p, cc - (a * a - b * b) / p); mx = Math.max(mx, Math.abs(ph)); const co = Math.cos(ph), si = Math.sin(ph);
      for (let i = 0; i < p; i++) { const x = A[i][j], y = A[i][k]; A[i][j] = x * co + y * si; A[i][k] = -x * si + y * co; } }
    if (mx < 1e-7) break; }
  return A.map((r, i) => r.map((v) => v * h[i]));
}
function ari(a, b, n) {
  const ka = Math.max(...a) + 1, kb = Math.max(...b) + 1, t = new Float64Array(ka * kb), ra = new Float64Array(ka), rb = new Float64Array(kb), c2 = (x) => x * (x - 1) / 2;
  for (let i = 0; i < n; i++) { t[a[i] * kb + b[i]]++; ra[a[i]]++; rb[b[i]]++; }
  let s = 0, sa = 0, sb = 0; for (const v of t) s += c2(v); for (const v of ra) sa += c2(v); for (const v of rb) sb += c2(v);
  const e = sa * sb / c2(n), mx = (sa + sb) / 2; return mx - e === 0 ? 1 : (s - e) / (mx - e);
}
M.mva = (X) => {
  const P = X.p, g8 = gate(8), p = 6, NMX = 180, VN = ["pH", "EC", "Булингар", "NO₃⁻", "Хатуулаг", "NH₄⁺"], VU = ["", "мкСм/см", "NTU", "мг/л", "мг-экв/л", "мг/л"];
  const MU = [7.6, 420, 18, 4, 3.2, 0.6], SDv = [0.35, 150, 12, 2.5, 1.1, 0.45], LOv = [6.0, 40, 0.5, 0.05, 0.2, 0.01];
  const LD = [[0.7, -0.2], [0.9, 0.2], [0.1, 0.8], [0.2, 0.75], [0.85, 0.1], [-0.05, 0.85]], SM = [[-1.2, -1.0], [0.6, 0.2], [0.6, 1.6]], STN = ["S1 Тэрэлж (суурь)", "S2 Туул — хотын төв", "S3 ЦБ-ийн доод урсгал"], SC = ["#22c55e", "#3b82f6", "#ef4444"];
  const BC = [-3.4, 1.45, 1.05], BH = 1.3;
  const rm = room(X, { wtag: "Графикийн хана: scree, varimax ачаалал, дендрограмм, силуэт" }), W = rm.wall, PN = rm.panel;
  const cube = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2 * BH, 2 * BH, 2 * BH)), new T.LineBasicMaterial({ color: X.col("#64748b"), transparent: true, opacity: 0.6 })); cube.position.set(...BC); X.g.add(cube);
  for (const [c, a] of [["#ef4444", 0], ["#22c55e", 1], ["#3b82f6", 2]]) { const m = new T.Mesh(new T.BoxGeometry(a === 0 ? 2 * BH : 0.03, a === 1 ? 2 * BH : 0.03, a === 2 ? 2 * BH : 0.03), own(X, c, { e: c, ei: 0.5 })); m.position.set(...BC); X.g.add(m); }
  X.add(X.cyl(BH * 1.1, BH * 1.15, 0.08, "#1e293b", { r: 0.6 }), BC[0], 0, BC[2]);
  const pts = dots(X, NMX, 0.065), ptr = ptrTrack(X), arr = segs(X, 6, { op: 1 }), tips = imesh(X, new T.SphereGeometry(0.06, 10, 8), own(X, "#fde047", { e: "#facc15", ei: 0.8 }), 6);
  const vpos = VN.map(() => [BC[0], BC[1], BC[2]]), vlb = VN.map((s, j) => X.label(s, vpos[j])), alb = ["PC1", "PC2", "PC3"].map((s, i) => X.label(s, [BC[0] + (i === 0 ? BH + 0.2 : 0), BC[1] + (i === 1 ? BH + 0.2 : 0), BC[2] + (i === 2 ? BH + 0.2 : 0)]));
  const scr = imesh(X, boxG(0.32, 1, 0.32), own(X, "#ffffff", { r: 0.5 }), p); for (let j = 0; j < p; j++) hide(scr, j);
  const kai = X.add(X.box(2.6, 0.02, 0.5, "#ef4444", { op: 0.5, e: "#ef4444", ei: 0.3 }), 1.45, 0.4, 1.7); X.tag(scr, "3D scree: хувийн утга λⱼ (улаан хавтгай — Kaiser λ = 1, корреляцын матрицад)"); X.tag(kai, "Kaiser-ийн шалгуур λ = 1");
  // дээж авах станцын загвар (усны дээж авагч, батометр)
  for (let j = 0; j < 3; j++) { const b = X.add(X.cyl(0.14, 0.14, 0.5, SC[j], { r: 0.35, op: 0.8 }), 2.3 + j * 0.42, 0, -2.2); X.add(X.cyl(0.07, 0.07, 0.1, "#0f172a"), 2.3 + j * 0.42, 0.5, -2.2); X.tag(b, `${STN[j]} — усны дээжийн сав (ISO 5667-3: 4 °C-т хадгална)`); }
  X.tag(pts, "Усны дээж: дарахад станц ба 6 үзүүлэлтийг харуулна", () => { const h = ptr.hit(pts); if (!h || !D || h.instanceId >= N) return; const i = h.instanceId; sel = i; draw3D(); X.note(`Дээж #${i + 1} (${STN[D.st[i]]}): ${VN.map((v, j) => `${v} ${nf(D.x[i][j], j === 1 ? 0 : 2)}${VU[j] ? " " + VU[j] : ""}`).join(", ")} · Уорд ${A.wl[i] + 1}, k-means ${A.kl[i] + 1}`); });

  let seed = 1, D = null, N = 0, A = null, ks = null, sel = -1;
  function gen() {
    const nps = clamp(+P.n | 0, 20, 60), sep = clamp(+P.sep, 0, 2), noi = clamp(+P.noi, 0.2, 1.5), r = rng(seed); N = 3 * nps; const x = [], st = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const s = (i / nps) | 0; st[i] = s; const f = [SM[s][0] * sep + r.g(), SM[s][1] * sep + r.g()], row = [];
      for (let j = 0; j < p; j++) { const com = LD[j][0] ** 2 + LD[j][1] ** 2, z = (LD[j][0] * f[0] + LD[j][1] * f[1]) / Math.sqrt(1 + sep * sep * 0.8) + Math.sqrt(Math.max(0.05, 1 - com)) * noi * r.g(); row.push(Math.max(LOv[j], MU[j] + SDv[j] * z)); } x.push(row); }
    D = { x, st }; sel = -1; ks = null;
  }
  function analyze() {
    const n = N, x = D.x, mu = new Array(p).fill(0), sd = new Array(p).fill(0);
    for (const r of x) for (let j = 0; j < p; j++) mu[j] += r[j] / n; for (const r of x) for (let j = 0; j < p; j++) sd[j] += (r[j] - mu[j]) ** 2 / (n - 1); for (let j = 0; j < p; j++) sd[j] = Math.sqrt(sd[j]);
    const Z = x.map((r) => r.map((v, j) => (v - mu[j]) / sd[j])), useC = P.mat !== "cov", Y = useC ? Z : x.map((r) => r.map((v, j) => v - mu[j]));
    const S = Array.from({ length: p }, (_, a) => Array.from({ length: p }, (_, b) => { let s = 0; for (const r of Y) s += r[a] * r[b]; return s / (n - 1); }));
    const R = Array.from({ length: p }, (_, a) => Array.from({ length: p }, (_, b) => { let s = 0; for (const r of Z) s += r[a] * r[b]; return s / (n - 1); }));
    const E = eigS(S), tot = E.vals.reduce((s, v) => s + v, 0), sc = Y.map((r) => [0, 1, 2].map((k) => r.reduce((s, v, j) => s + v * E.vecs[k][j], 0)));
    const lo = Array.from({ length: p }, (_, j) => [0, 1, 2].map((k) => E.vecs[k][j] * Math.sqrt(Math.max(0, E.vals[k])) / (useC ? 1 : sd[j])));
    const ER = eigS(R), Ri = invM(R); let r2 = 0, a2 = 0; if (Ri) for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) if (a !== b) { r2 += R[a][b] ** 2; a2 += (Ri[a][b] / Math.sqrt(Ri[a][a] * Ri[b][b])) ** 2; }
    const ldet = ER.vals.reduce((s, v) => s + Math.log(Math.max(1e-300, v)), 0), bchi = -(n - 1 - (2 * p + 5) / 6) * ldet, bdf = p * (p - 1) / 2;
    const m = clamp(+P.m | 0, 1, 3), L0 = Array.from({ length: p }, (_, j) => Array.from({ length: m }, (_, k) => ER.vecs[k][j] * Math.sqrt(Math.max(0, ER.vals[k])))), Lr = m > 1 ? varimax(L0, p, m) : L0;
    // факторын тэмдгийг эерэг ачааллаар
    for (let k = 0; k < m; k++) { let s = 0; for (let j = 0; j < p; j++) s += Lr[j][k]; if (s < 0) for (let j = 0; j < p; j++) Lr[j][k] = -Lr[j][k]; }
    const h2 = Lr.map((r) => r.reduce((s, v) => s + v * v, 0));
    // Уорд (Ланс–Уильямс, квадрат зай) ба k-means++
    const k = clamp(+P.k | 0, 2, 6), dist = new Float64Array(n * n); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { let s = 0; for (let q = 0; q < p; q++) s += (Z[i][q] - Z[j][q]) ** 2; dist[i * n + j] = dist[j * n + i] = s; }
    const mg = wardTree(dist, n), wl = cutTree(mg, n, k), kl = kmeans(Z, n, k, rng(seed ^ 0x6b6d)), ed = dist.map(Math.sqrt);
    A = { mu, sd, S, R, E, tot, sc, lo, ER, kmo: r2 / (r2 + a2), bchi, bdf, bp: chiSf(bchi, bdf), m, L0, Lr, h2, k, mg, wl, kl, ed, sw: sil(ed, wl, n, k), sk: sil(ed, kl, n, k), aw: ari(wl, D.st, n), ak: ari(kl, D.st, n), kai: ER.vals.filter((v) => v > 1).length, useC };
    draw3D(); rm.dirtyW = rm.dirtyP = true;
  }
  function wardTree(d0, n) {
    const Dm = Float64Array.from(d0), act = new Uint8Array(n).fill(1), sz = new Int32Array(n).fill(1), id = Int32Array.from({ length: n }, (_, i) => i), mg = []; let nx = n;
    for (let s = 0; s < n - 1; s++) {
      let bi = -1, bj = -1, bd = Infinity; for (let i = 0; i < n; i++) if (act[i]) for (let j = i + 1; j < n; j++) if (act[j] && Dm[i * n + j] < bd) { bd = Dm[i * n + j]; bi = i; bj = j; }
      mg.push([id[bi], id[bj], Math.sqrt(bd), sz[bi] + sz[bj]]);
      for (let q = 0; q < n; q++) if (act[q] && q !== bi && q !== bj) { const v = ((sz[bi] + sz[q]) * Dm[bi * n + q] + (sz[bj] + sz[q]) * Dm[bj * n + q] - sz[q] * bd) / (sz[bi] + sz[bj] + sz[q]); Dm[bi * n + q] = Dm[q * n + bi] = v; }
      sz[bi] += sz[bj]; act[bj] = 0; id[bi] = nx++;
    }
    return mg;
  }
  function cutTree(mg, n, k) {
    const par = Int32Array.from({ length: 2 * n }, (_, i) => i), f = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
    for (let s = 0; s < n - k; s++) { par[f(mg[s][0])] = n + s; par[f(mg[s][1])] = n + s; }
    const map = new Map(), lab = new Int32Array(n); for (let i = 0; i < n; i++) { const r = f(i); if (!map.has(r)) map.set(r, map.size); lab[i] = map.get(r); } return lab;
  }
  function kmeans(Z, n, k, r) {
    let best = null;
    for (let rep = 0; rep < 6; rep++) {
      const c = [Z[(r() * n) | 0].slice()], d2 = new Float64Array(n);
      while (c.length < k) { let s = 0; for (let i = 0; i < n; i++) { let m = Infinity; for (const q of c) { let t = 0; for (let j = 0; j < p; j++) t += (Z[i][j] - q[j]) ** 2; m = Math.min(m, t); } d2[i] = m; s += m; } let u = r() * s, i = 0; while (i < n - 1 && (u -= d2[i]) > 0) i++; c.push(Z[i].slice()); }
      const lab = new Int32Array(n); let sse = 0;
      for (let it = 0; it < 100; it++) { let ch = 0; sse = 0;
        for (let i = 0; i < n; i++) { let bm = Infinity, b = 0; for (let q = 0; q < k; q++) { let t = 0; for (let j = 0; j < p; j++) t += (Z[i][j] - c[q][j]) ** 2; if (t < bm) { bm = t; b = q; } } if (lab[i] !== b || it === 0) { ch++; lab[i] = b; } sse += bm; }
        for (let q = 0; q < k; q++) { const s = new Array(p).fill(0); let m = 0; for (let i = 0; i < n; i++) if (lab[i] === q) { m++; for (let j = 0; j < p; j++) s[j] += Z[i][j]; } if (m) c[q] = s.map((v) => v / m); }
        if (!ch) break; }
      if (!best || sse < best.sse) best = { sse, lab: Int32Array.from(lab) };
    }
    const map = new Map(); return best.lab.map((v) => { if (!map.has(v)) map.set(v, map.size); return map.get(v); });
  }
  function sil(ed, lab, n, k) {
    const s = new Float64Array(n), cnt = new Int32Array(k); for (let i = 0; i < n; i++) cnt[lab[i]]++;
    for (let i = 0; i < n; i++) { const sm = new Float64Array(k); for (let j = 0; j < n; j++) if (j !== i) sm[lab[j]] += ed[i * n + j];
      const ci = lab[i]; if (cnt[ci] < 2) { s[i] = 0; continue; } const a = sm[ci] / (cnt[ci] - 1); let b = Infinity; for (let q = 0; q < k; q++) if (q !== ci && cnt[q]) b = Math.min(b, sm[q] / cnt[q]); s[i] = b === Infinity ? 0 : (b - a) / Math.max(a, b); }
    return { s, avg: mean(s) };
  }
  function draw3D() {
    const a = A, mx = Math.max(1e-9, ...a.sc.map((r) => Math.max(Math.abs(r[0]), Math.abs(r[1]), Math.abs(r[2])))), cm = P.col;
    for (let i = 0; i < NMX; i++) { if (i >= N) { hide(pts, i); continue; } const r = a.sc[i], s = i === sel ? 1.7 : 1; put(pts, i, BC[0] + r[0] / mx * BH, BC[1] + r[1] / mx * BH, BC[2] + r[2] / mx * BH, s, s, s);
      ccol(pts, i, i === sel ? "#ffffff" : cm === "ward" ? CL[a.wl[i] % 6] : cm === "km" ? CL[a.kl[i] % 6] : SC[D.st[i]]); }
    upd(pts); arr.begin();
    for (let j = 0; j < p; j++) { const l = a.lo[j], e = [BC[0] + l[0] * BH, BC[1] + l[1] * BH, BC[2] + l[2] * BH]; arr.add(BC[0], BC[1], BC[2], e[0], e[1], e[2], "#fde047"); put(tips, j, e[0], e[1], e[2]); vpos[j][0] = e[0]; vpos[j][1] = e[1] + 0.1; vpos[j][2] = e[2]; }
    arr.end(); upd(tips);
    const pc = a.E.vals.map((v) => v / a.tot * 100); alb.forEach((l, i) => setL(l, `PC${i + 1} (${nf(pc[i], 1)} %)`));
    const vmax = Math.max(...a.ER.vals, 1.5); for (let j = 0; j < p; j++) { put(scr, j, 0.2 + j * 0.5, 0, 1.7, 1, Math.max(0.02, a.ER.vals[j] / vmax * 2.1), 1); ccol(scr, j, a.ER.vals[j] > 1 ? "#38bdf8" : "#64748b"); } upd(scr);
    kai.position.y = 1 / vmax * 2.1; kai.position.x = 1.45;
  }
  function drawWall() {
    rm.dirtyW = false; const a = A; if (!a) return;
    W.set((c, w, h) => {
      let f = frame(c, 74, 52, 360, 160, { xr: [0.4, 6.6], yr: [0, Math.max(...a.ER.vals, 1.2) * 1.15], t: "Scree (корреляцын R) · Kaiser λ > 1", yl: "λ", nx: 6 }); f.clip();
      let cum = 0; a.ER.vals.forEach((v, j) => { c.fillStyle = v > 1 ? "#38bdf8" : "#475569"; c.fillRect(f.sx(j + 1) - 18, f.sy(v), 36, f.sy(0) - f.sy(v)); });
      polyl(c, [[f.x, f.sy(1)], [f.x + f.w, f.sy(1)]], "#ef4444", 2, [6, 5]); polyl(c, a.ER.vals.map((v, j) => [f.sx(j + 1), f.sy(v)]), "#fde047", 2.5); f.un();
      a.ER.vals.forEach((v, j) => { cum += v / p * 100; txt(c, `${nf(cum, 0)}%`, f.sx(j + 1), 250, { a: "center", f: F(16, 700), c: "#cbd5e1" }); });
      // varimax ачааллын дулааны зураг
      const x0 = 530, cw = Math.min(120, 330 / a.m); txt(c, `Факторын ачаалал (PC арга${a.m > 1 ? " + varimax" : ""}), h²`, x0, 34, { f: F(20, 800), c: "#f1f5f9" });
      for (let j = 0; j < p; j++) { const yy = 64 + j * 27; txt(c, VN[j], x0, yy + 12, { f: F(17, 700) }); for (let q = 0; q < a.m; q++) { const v = a.Lr[j][q]; c.fillStyle = v >= 0 ? `rgba(239,68,68,${Math.abs(v)})` : `rgba(59,130,246,${Math.abs(v)})`; c.fillRect(x0 + 120 + q * cw, yy, cw - 4, 24); txt(c, nf(v, 2), x0 + 120 + q * cw + cw / 2 - 2, yy + 12, { a: "center", f: F(16, 800), c: Math.abs(v) > 0.5 ? "#ffffff" : "#e2e8f0" }); }
        txt(c, nf(a.h2[j], 2), x0 + 130 + a.m * cw, yy + 12, { f: F(17, 700), c: "#86efac" }); }
      for (let q = 0; q < a.m; q++) txt(c, `F${q + 1}`, x0 + 120 + q * cw + cw / 2, 240, { a: "center", f: F(16, 800), c: "#93c5fd" }); txt(c, "h²", x0 + 132 + a.m * cw, 240, { f: F(16, 800), c: "#86efac" });
      // дендрограмм
      const mg = a.mg, n = N, hmax = mg[n - 2][2] * 1.05, order = [], xs = new Float64Array(2 * n), ys = new Float64Array(2 * n), stk = [2 * n - 2];
      while (stk.length) { const v = stk.pop(); if (v < n) order.push(v); else { stk.push(mg[v - n][1]); stk.push(mg[v - n][0]); } }
      const dx0 = 74, dw = 700, dy0 = 290, dh = 160; order.forEach((v, i) => { xs[v] = dx0 + (i + 0.5) * dw / n; ys[v] = dy0 + dh; });
      txt(c, `Уордын дендрограмм · k = ${a.k} · силуэт ${nf(a.sw.avg, 3)}, ARI ${nf(a.aw, 3)}`, dx0, dy0 - 22, { f: F(20, 800), c: "#f1f5f9" });
      c.fillStyle = "#0f1a2e"; c.fillRect(dx0, dy0, dw, dh); c.lineWidth = 1.2;
      for (let s = 0; s < n - 1; s++) { const [l, r, hh] = mg[s], id = n + s; xs[id] = (xs[l] + xs[r]) / 2; ys[id] = dy0 + dh - hh / hmax * dh; c.strokeStyle = s >= n - a.k ? "#f8fafc" : "#7dd3fc"; c.beginPath(); c.moveTo(xs[l], ys[l]); c.lineTo(xs[l], ys[id]); c.lineTo(xs[r], ys[id]); c.lineTo(xs[r], ys[r]); c.stroke(); }
      const cut = (mg[n - a.k - 1][2] + mg[n - a.k][2]) / 2; polyl(c, [[dx0, dy0 + dh - cut / hmax * dh], [dx0 + dw, dy0 + dh - cut / hmax * dh]], "#ef4444", 2, [7, 5]);
      order.forEach((v, i) => { c.fillStyle = SC[D.st[v]]; c.fillRect(dx0 + i * dw / n, dy0 + dh + 3, Math.max(1, dw / n), 10); }); txt(c, "доорх өнгө — жинхэнэ станц", dx0 + dw, dy0 + dh + 30, { a: "right", f: F(16, 600), c: "#94a3b8" });
      // силуэт (k-means)
      const sx0 = 840, sw0 = 400; txt(c, `Силуэт: k-means ${nf(a.sk.avg, 3)} · Уорд ${nf(a.sw.avg, 3)}`, sx0, dy0 - 22, { f: F(20, 800), c: "#f1f5f9", mw: 430 });
      c.fillStyle = "#0f1a2e"; c.fillRect(sx0, dy0, sw0, dh); const ord = [...Array(n).keys()].sort((i, j) => a.kl[i] - a.kl[j] || a.sk.s[j] - a.sk.s[i]), bh = dh / n, zx = sx0 + sw0 * 0.25;
      ord.forEach((i, q) => { const v = a.sk.s[i]; c.fillStyle = CL[a.kl[i] % 6]; const x1 = zx + v * sw0 * 0.75; c.fillRect(Math.min(zx, x1), dy0 + q * bh, Math.abs(x1 - zx), Math.max(1, bh)); });
      polyl(c, [[zx, dy0], [zx, dy0 + dh]], "#e2e8f0", 1.5); polyl(c, [[zx + a.sk.avg * sw0 * 0.75, dy0], [zx + a.sk.avg * sw0 * 0.75, dy0 + dh]], "#ef4444", 2, [6, 4]);
      txt(c, "0", zx, dy0 + dh + 14, { a: "center", f: F(16, 600), c: "#94a3b8" }); txt(c, "1", zx + sw0 * 0.75, dy0 + dh + 14, { a: "center", f: F(16, 600), c: "#94a3b8" });
    });
  }
  function drawPanel() {
    rm.dirtyP = false; const a = A; if (!a) return;
    PN.set((c, w, h) => {
      txt(c, "УДИРДЛАГЫН САМБАР · ОЛОН ХЭМЖЭЭСТ", 30, 38, { f: F(24, 800), c: "#38bdf8" }); txt(c, `${N} дээж × 6 үзүүлэлт · ${a.useC ? "корреляцын" : "ковариацын"} PCA`, 30, 74, { f: F(19, 700), c: "#fde68a", mw: w - 60 });
      const pc = a.E.vals.map((v) => v / a.tot * 100);
      kv(c, [["λ₁, λ₂, λ₃", a.E.vals.slice(0, 3).map((v) => nf(v, a.useC ? 2 : 0)).join(", ")], ["Тайлбарласан хувь PC1–3", `${nf(pc[0], 1)} + ${nf(pc[1], 1)} + ${nf(pc[2], 1)} = ${nf(pc[0] + pc[1] + pc[2], 1)} %`], ["Kaiser (λ > 1) бүрэлдэхүүн", String(a.kai)],
        ["KMO (> 0.6 тохиромжтой)", nf(a.kmo, 3), a.kmo > 0.6 ? "#86efac" : "#fca5a5"], ["Бартлетт χ² (df) p", `${nf(a.bchi, 0)} (${a.bdf}) ${pf(a.bp)}`], [`Уорд k = ${a.k}: силуэт / ARI`, `${nf(a.sw.avg, 3)} / ${nf(a.aw, 3)}`], [`k-means k = ${a.k}: силуэт / ARI`, `${nf(a.sk.avg, 3)} / ${nf(a.ak, 3)}`]], 30, 124, w - 60, Math.min(46, (h - 140) / 7), 20);
    });
  }
  function kscan() {
    const out = []; const Z = D.x.map((r) => r.map((v, j) => (v - A.mu[j]) / A.sd[j]));
    for (let k = 2; k <= 6; k++) { const wl = cutTree(A.mg, N, k), kl = kmeans(Z, N, k, rng(seed ^ 0x6b6d)); out.push({ k, sw: sil(A.ed, wl, N, k).avg, sk: sil(A.ed, kl, N, k).avg, aw: ari(wl, D.st, N), ak: ari(kl, D.st, N) }); }
    ks = out; return out;
  }
  function setChart() {
    const a = A; if (!a) return; const cv = P.cv;
    if (cv === "pc12") { X.chartCfg({ x: "PC1", y: "PC2", type: "scatter", series: STN.map((s, i) => ({ n: s.split(" ")[0], c: SC[i] })), lines: [], xr: null, yr: null, logy: false }); STN.forEach((_, s) => X.plotSet(s, a.sc.map((r, i) => [r[0], r[1], D.st[i]]).filter((q) => q[2] === s).map((q) => [q[0], q[1]]))); return; }
    if (cv === "kscan" && ks) { X.chartCfg({ x: "Кластерын тоо k", y: "Дундаж силуэт", type: "both", series: [{ n: "Уорд", c: "#2563eb" }, { n: "k-means", c: "#ea580c" }, { n: "ARI Уорд", c: "#16a34a" }], lines: [], xr: [2, 6], yr: null, logy: false });
      X.plotSet(0, ks.map((q) => [q.k, q.sw])); X.plotSet(1, ks.map((q) => [q.k, q.sk])); X.plotSet(2, ks.map((q) => [q.k, q.aw])); return; }
    X.chartCfg({ x: "Бүрэлдэхүүн", y: "Хувийн утга λ", type: "both", series: [{ n: a.useC ? "λ (R)" : "λ (S) / λ₁", c: "#2563eb" }, { n: "Хуримтлагдсан хувь / 100", c: "#ea580c" }], lines: [{ y: 1, n: "Kaiser", c: "#dc2626" }], xr: [1, 6], yr: null, logy: false });
    let cum = 0; X.plotSet(0, a.E.vals.map((v, j) => [j + 1, a.useC ? v : v / a.E.vals[0]])); X.plotSet(1, a.E.vals.map((v, j) => { cum += v / a.tot; return [j + 1, cum]; }));
  }
  function record() {
    const a = A, pc = a.E.vals.map((v) => v / a.tot * 100);
    X.row([a.useC ? "Корреляц" : "Ковариац", a.E.vals.slice(0, 3).map((v) => nf(v, a.useC ? 2 : 0)).join(", "), +(pc[0] + pc[1] + pc[2]).toFixed(1), a.kai, +a.kmo.toFixed(3), a.m, `${nf(a.sw.avg, 3)} / ${nf(a.aw, 3)}`, `${nf(a.sk.avg, 3)} / ${nf(a.ak, 3)}`, a.k]);
  }

  const I = {
    title: "Олон хэмжээст шинжилгээ: PCA ба 3D biplot, факторын шинжилгээ (varimax), Уордын иерархик кластер ба k-means",
    goal: "Гурван станцын усны дээжийн <b>6 үзүүлэлт</b> (pH, цахилгаан дамжуулал, булингар, нитрат, хатуулаг, аммони)-ийг <b>PCA</b>-аар (ковариац ба корреляцын матриц, Якобийн хувийн утга, scree, Kaiser) бууруулж <b>3D biplot</b>-оор тайлбарлах; <b>KMO</b> ба <b>Бартлеттын</b> шалгуураар өгөгдлийн тохиромжийг шалгах; <b>факторын шинжилгээ</b>-ний varimax ачааллаар «эрдэсжилт» ба «шим тэжээлийн бохирдол» факторыг илрүүлэх; <b>Уордын</b> иерархик кластер (дендрограмм) ба <b>k-means++</b>-ийг силуэт ба ARI-аар харьцуулах.",
    kit: ["3 станц × 20–60 дээж, 6 физик-химийн үзүүлэлт (seed-тэй)", "3D biplot: PC1–PC3 оноо, хувьсагчийн ачааллын сум", "3D scree баганууд ба Kaiser-ийн хавтгай", "Графикийн хана: scree, varimax ачаалал, дендрограмм, силуэт", "Удирдлагын самбар: λ, тайлбарласан хувь, KMO, Бартлетт, ARI"],
    theory: "<p><b>PCA:</b> S = YᵀY/(n − 1) (Y — төвлөрүүлсэн; корреляцын хувилбарт стандартчилсан), S = VΛVᵀ (Якобийн эргүүлэлт). Оноо t = Yv<sub>k</sub>, тайлбарласан хувь λ<sub>k</sub>/Σλ. Ковариацын PCA нэгжээс хамаарна (EC мкСм/см давамгайлна) — өөр нэгжтэй хувьсагчид корреляцын матрицыг хэрэглэнэ. Kaiser: λ &gt; 1 (R-д). Ачаалал (корреляц) = v<sub>jk</sub>√λ<sub>k</sub>/s<sub>j</sub>.</p>" +
      "<p><b>Тохиромж:</b> KMO = Σr²<sub>ij</sub>/(Σr²<sub>ij</sub> + Σa²<sub>ij</sub>), a — хэсэгчилсэн корреляц (R<sup>−1</sup>-ээс); Бартлетт χ² = −(n − 1 − (2p + 5)/6)·ln|R|, df = p(p − 1)/2. <b>Факторын шинжилгээ</b> (үндсэн бүрэлдэхүүний арга): L = V<sub>m</sub>Λ<sub>m</sub><sup>1/2</sup>, h² = ΣL², varimax — Σ<sub>k</sub>[Σ<sub>j</sub>l⁴ − (Σl²)²/p]-г максимумчлах ортогонал эргүүлэлт (Кайзерын хос эргүүлэлт, нормчилсон).</p>" +
      "<p><b>Уорд:</b> нэгтгэхэд SSE-ийн өсөлт хамгийн бага хосыг нийлүүлнэ — Ланс–Уильямс: d(k, i∪j) = [(n<sub>i</sub> + n<sub>k</sub>)d<sub>ki</sub> + (n<sub>j</sub> + n<sub>k</sub>)d<sub>kj</sub> − n<sub>k</sub>d<sub>ij</sub>]/(n<sub>i</sub> + n<sub>j</sub> + n<sub>k</sub>). <b>k-means++</b>: D²-жинтэй эхлэл, Ллойдын давталт, 6 эхлэлээс хамгийн бага SSE. <b>Силуэт</b> s = (b − a)/max(a, b); <b>ARI</b> — жинхэнэ станцтай тохирол (санамсаргүйд 0, бүрэн тохиролд 1). Усны чанарын үзүүлэлт — ISO 5667 (дээж авах), MNS 4586 (гадаргын усны чанар).</p>",
    safety: "Өгөгдөл seed-тэй загварчилсан, жинхэнэ станцын хэмжилт биш. Бодит усны дээжийг ISO 5667-ийн дагуу авч, хадгалж (4 °C, хугацаа), лабораторийн QA/QC-тэй шинжилнэ; бохир усны дээж авахад хувийн хамгаалах хэрэгсэл (бээлий, нүдний шил) заавал хэрэглэнэ.",
    steps: ["KMO ба Бартлеттын шалгуураар өгөгдлийн тохиромжийг шалгана", "PCA: хувийн утга, scree ба Kaiser-ээр бүрэлдэхүүний тоог сонгоно", "3D biplot-оор дээж ба хувьсагчийн ачааллыг тайлбарлана", "Факторын шинжилгээ: varimax ачаалал ба h²-ийг тайлбарлана", "Уорд ба k-means-ийг силуэт, ARI-аар харьцуулна", "k-ийн шүүрдэлтээр кластерын оновчтой тоог сонгож дүгнэнэ"],
    params: [
      { k: "mat", n: "PCA-ийн матриц", opts: [["corr", "Корреляц (стандартчилсан)"], ["cov", "Ковариац (анхны нэгж)"]], v: "corr" },
      { k: "m", n: "Факторын тоо m", min: 1, max: 3, step: 1, v: 2 },
      { k: "k", n: "Кластерын тоо k", min: 2, max: 6, step: 1, v: 3 },
      { k: "col", n: "3D цэгийн өнгө", opts: [["st", "Жинхэнэ станц"], ["ward", "Уордын кластер"], ["km", "k-means кластер"]], v: "st" },
      { k: "n", n: "Станц бүрийн дээж", min: 20, max: 60, step: 5, v: 40 },
      { k: "sep", n: "Станцуудын ялгарал", min: 0, max: 2, step: 0.1, v: 1 },
      { k: "noi", n: "Өвөрмөц шуугиан ψ", min: 0.2, max: 1.5, step: 0.05, v: 0.6 },
      { k: "cv", n: "График", opts: [["scree", "Scree ба хуримтлагдсан хувь"], ["pc12", "PC1–PC2 оноо"], ["kscan", "k-ийн шүүрдэлт (силуэт)"]], v: "scree" },
    ],
    actions: [{ k: "run", n: "Шинжилж бүртгэх", pri: true, icon: "check" }, { k: "ks", n: "k = 2…6 шүүрдэлт", icon: "board" }, { k: "new", n: "Шинэ дээж", icon: "shuffle" }],
    chart: { x: "Бүрэлдэхүүн", y: "λ", type: "both", series: [{ n: "λ" }, { n: "Хуримтлагдсан" }] },
    cols: ["Матриц", "λ₁, λ₂, λ₃", "PC1–3, %", "Kaiser", "KMO", "m", "Уорд: силуэт / ARI", "k-means: силуэт / ARI", "k"],
    view: { pos: [0.3, 8.0, 13.4], target: [-0.6, 1.5, -0.2] },
    reset() { seed = newSeed(); gen(); analyze(); setChart(); X.result(null); },
    onParam(key) {
      if (key === "cv") { if (P.cv === "kscan" && !ks) { kscan(); X.step(5); } if (P.cv === "pc12") X.step(2); setChart(); return; }
      if (key === "col") { draw3D(); X.step(2); return; }
      if (key === "n" || key === "sep" || key === "noi") gen();
      if (key === "k" || key === "n" || key === "sep" || key === "noi") ks = null;
      analyze(); setChart(); if (key === "m" && A.m > 1) X.step(3); if (key === "mat") X.step(1);
    },
    onAction(key) {
      if (key === "run") { analyze(); setChart(); record(); X.step(0); X.step(1); if (A.m > 1) X.step(3); X.step(4); const a = A, pc = a.E.vals.map((v) => v / a.tot * 100);
        const top = (q) => VN.map((v, j) => [v, a.Lr[j][q]]).filter((e) => Math.abs(e[1]) >= 0.6).map((e) => `${e[0]} (${nf(e[1], 2)})`).join(", ") || "—";
        X.result(`<b>${a.useC ? "Корреляцын" : "Ковариацын"} PCA:</b> PC1–PC3 нь ${nf(pc[0] + pc[1] + pc[2], 1)} % тайлбарлав (Kaiser: ${a.kai} бүрэлдэхүүн${a.useC ? "" : "; ковариацад EC давамгайлж PC1 ≈ EC болсон"}). KMO = ${nf(a.kmo, 3)}, Бартлетт p ${pf(a.bp)} → ${a.kmo > 0.6 && a.bp < 0.05 ? "факторын шинжилгээнд тохиромжтой" : "тохиромж сул"}. ${a.m > 1 ? `Varimax: F1 — ${top(0)}; F2 — ${top(1)}.` : ""} Кластер k = ${a.k}: Уорд силуэт ${nf(a.sw.avg, 3)}, ARI ${nf(a.aw, 3)}; k-means силуэт ${nf(a.sk.avg, 3)}, ARI ${nf(a.ak, 3)}.`); }
      else if (key === "ks") { const o = kscan(); X.setParam("cv", "kscan"); setChart(); X.step(5); const b = o.reduce((m, q) => (q.sk > m.sk ? q : m)), bw = o.reduce((m, q) => (q.sw > m.sw ? q : m));
        X.result(`<b>k-ийн шүүрдэлт:</b> ${o.map((q) => `k = ${q.k}: Уорд ${nf(q.sw, 3)} / k-means ${nf(q.sk, 3)}`).join("; ")}. Силуэтээр оновчтой — k-means k = ${b.k}, Уорд k = ${bw.k} (жинхэнэ станц 3). ARI (k = 3): Уорд ${nf(o[1].aw, 3)}, k-means ${nf(o[1].ak, 3)}.`); }
      else if (key === "new") { seed = newSeed(); gen(); analyze(); setChart(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if ((rm.dirtyW || rm.dirtyP) && g8(dt)) { if (rm.dirtyW) drawWall(); if (rm.dirtyP) drawPanel(); }
    },
    read() { const a = A; if (!a) return []; const pc = a.E.vals.map((v) => v / a.tot * 100); return [["PC1–3", nf(pc[0] + pc[1] + pc[2], 1), "%"], ["KMO", nf(a.kmo, 3)], ["Kaiser", String(a.kai)], ["Уорд силуэт / ARI", `${nf(a.sw.avg, 3)} / ${nf(a.aw, 3)}`], ["k-means силуэт / ARI", `${nf(a.sk.avg, 3)} / ${nf(a.ak, 3)}`]]; },
    busy: () => false,
    snap: () => ({ seed, sel }),
    load(S) { if (!S) return; const ns = seedOf(S.seed, seed); if (ns !== seed || !D) { seed = ns; gen(); analyze(); setChart(); } const s2 = Number.isInteger(S.sel) ? clamp(S.sel, -1, N - 1) : -1; if (s2 !== sel) { sel = s2; draw3D(); } },
    dispose() { ptr.off(); },
  };
  return I;
};

/* ======================= ts — хугацааны цуваа: задаргаа, ACF/PACF, ADF, SARIMA (AIC), ETS, таамаг ======================= */
const pmul = (a, b) => { const o = new Array(a.length + b.length - 1).fill(0); for (let i = 0; i < a.length; i++) if (a[i]) for (let j = 0; j < b.length; j++) o[i + j] += a[i] * b[j]; return o; };
const sPoly = (c, L, sgn) => { const o = new Array(L * c.length + 1).fill(0); o[0] = 1; c.forEach((v, i) => (o[L * (i + 1)] = sgn * v)); return o; };
function diffS(y, d, D) { let w = Array.from(y); for (let i = 0; i < D; i++) w = w.slice(12).map((v, t) => v - w[t]); for (let i = 0; i < d; i++) w = w.slice(1).map((v, t) => v - w[t]); return w; }
function acfOf(w, K) { const n = w.length, m = mean(w); let c0 = 0; for (const v of w) c0 += (v - m) ** 2; const r = []; for (let k = 1; k <= K; k++) { let s = 0; for (let t = 0; t + k < n; t++) s += (w[t] - m) * (w[t + k] - m); r.push(s / Math.max(1e-300, c0)); } return r; }
function pacfOf(r) { // Дарбин–Левинсон
  const K = r.length, out = [], ph = new Float64Array(K + 1), pv = new Float64Array(K + 1);
  for (let k = 1; k <= K; k++) { let num = r[k - 1], den = 1; for (let j = 1; j < k; j++) { num -= pv[j] * r[k - 1 - j]; den -= pv[j] * r[j - 1]; } const a = num / (den || 1e-300); ph[k] = a; for (let j = 1; j < k; j++) ph[j] = pv[j] - a * pv[k - j]; for (let j = 1; j <= k; j++) pv[j] = ph[j]; out.push(a); }
  return out;
}
const triOk = (a1, a2) => a1 + a2 < 0.99 && a2 - a1 < 0.99 && Math.abs(a2) < 0.99;
M.ts = (X) => {
  const P = X.p, g8 = gate(8), T0 = 14, H = 24, BX0 = -7.0, BDX = 0.55, BZ0 = -1.35, BZD = 3.9, BH = 2.1, NY = 14, MON = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
  const SEAS = [-0.32, -0.2, -0.24, -0.12, 0.04, 0.24, 0.42, 0.4, 0.14, -0.06, -0.2, -0.1];
  const rm = room(X, { wtag: "Графикийн хана: цуваа ба таамаг, улирлын индекс, ACF, PACF" }), W = rm.wall, PN = rm.panel;
  X.add(X.rbox(12 * BDX + 0.4, 0.06, BZD + 0.4, 0.03, "#111827", { r: 0.6 }), BX0 + 5.5 * BDX, 0, BZ0 + BZD / 2 - 0.1);
  const bars = imesh(X, boxG(BDX * 0.8, 1, 0.16), own(X, "#ffffff", { r: 0.5 }), NY * 12), fb = imesh(X, boxG(BDX * 0.8, 1, 0.16), own(X, "#a78bfa", { op: 0.55, e: "#7c3aed", ei: 0.3 }), 12);
  const fmk = imesh(X, new T.BoxGeometry(BDX * 0.86, 0.035, 0.2), own(X, "#ef4444", { e: "#ef4444", ei: 0.9 }), H), wh = segs(X, H, { op: 0.95 });
  for (let i = 0; i < NY * 12; i++) { bars.setColorAt(i, X.col("#60a5fa")); hide(bars, i); } for (let i = 0; i < 12; i++) hide(fb, i); for (let i = 0; i < H; i++) hide(fmk, i);
  X.tag(bars, "Сарын зорчигчийн тоо: мөр — он, багана — сар (улбар шар — шалгалтын жил)"); X.tag(fb, "Ирэх 12 сарын SARIMA таамаг (ягаан), 95 % интервал — босоо шугам"); X.tag(fmk, "Таамгийн түвшин (улаан тэмдэг) — шалгалтын жилд бодит утгатай харьцуулна");
  X.label("Сар →", [BX0 + 12 * BDX, 0.1, BZ0 + BZD + 0.3]); const lbY = X.label("", [BX0 - 0.6, 0.1, BZ0]), lbF = X.label("", [BX0 - 0.6, 0.1, BZ0 + BZD]);
  // нислэгийн мэдээллийн самбар (FIDS) маягийн жижиг дэлгэц
  const fids = X.screen(2.2, 0.9, { px: 660, bg: "#111827" }); fids.mesh.position.set(1.4, 1.25, 1.2); X.g.add(fids.mesh); X.add(X.cyl(0.04, 0.05, 0.8, "#475569", { m: 0.6 }), 1.4, 0, 1.15); X.tag(fids.mesh, "Ирэх саруудын зорчигчийн таамаг (мян.)");

  let seed = 1, y = null, n = 0, yt = null, dec = null, adf = null, fit = null, ets = null, best = null, sw = 0;
  const tf = () => P.tf === "log", tr = (v) => (tf() ? Math.log(v) : v), itr = (v) => (tf() ? Math.exp(v) : v);
  const ord = () => ({ p: clamp(+P.p | 0, 0, 2), d: clamp(+P.d | 0, 0, 2), q: clamp(+P.q | 0, 0, 2), P: clamp(+P.P | 0, 0, 1), D: clamp(+P.D | 0, 0, 1), Q: clamp(+P.Q | 0, 0, 1) });
  const oStr = (o) => `SARIMA(${o.p},${o.d},${o.q})(${o.P},${o.D},${o.Q})₁₂`;
  function gen() {
    const yrs = clamp(+P.yrs | 0, 6, NY - 1), r = rng(seed), ph = clamp(+P.ph, -0.6, 0.9), sg = clamp(+P.sg, 0.01, 0.1), gr = clamp(+P.gr, -2, 15) / 100;
    n = yrs * 12; y = new Float64Array(n); let u = 0, e0 = 0; const th = 0.3;
    for (let t = -24; t < n; t++) { const e = sg * r.g(); u = ph * u + e + th * e0; e0 = e; if (t >= 0) y[t] = 85 * Math.exp(Math.log(1 + gr) * t / 12 + 0.9 * SEAS[t % 12] + u); }
    fit = ets = best = null;
  }
  function decomp(v) {
    const N = v.length, Tr = new Float64Array(N).fill(NaN); for (let t = 6; t < N - 6; t++) { let s = 0.5 * (v[t - 6] + v[t + 6]); for (let j = -5; j <= 5; j++) s += v[t + j]; Tr[t] = s / 12; }
    const S = new Float64Array(12), c = new Float64Array(12); for (let t = 0; t < N; t++) if (Number.isFinite(Tr[t])) { S[t % 12] += v[t] - Tr[t]; c[t % 12]++; } for (let m = 0; m < 12; m++) S[m] /= Math.max(1, c[m]); const sm = mean(S); for (let m = 0; m < 12; m++) S[m] -= sm;
    const R = []; for (let t = 0; t < N; t++) if (Number.isFinite(Tr[t])) R.push(v[t] - Tr[t] - S[t % 12]); return { Tr, S, rsd: Math.sqrt(vari(R)) };
  }
  function adfT(v, trend) {
    const dv = v.slice(1).map((x, t) => x - v[t]), L = Math.min(12, Math.floor(12 * Math.pow(v.length / 100, 0.25))), rows = [], yy = [];
    for (let t = L; t < dv.length; t++) { const r = [1]; if (trend) r.push(t); r.push(v[t]); for (let i = 1; i <= L; i++) r.push(dv[t - i]); rows.push(r); yy.push(dv[t]); }
    const o = ols(rows, yy); if (!o) return { tau: NaN }; const k = trend ? 2 : 1, tau = o.b[k] / o.se[k], cv = trend ? [-3.96, -3.41, -3.13] : [-3.43, -2.86, -2.57]; return { tau, cv, L, rej: tau < cv[1] };
  }
  function polys(o, x) { let i = 0; const ph = x.slice(i, i += o.p), th = x.slice(i, i += o.q), PH = x.slice(i, i += o.P), TH = x.slice(i, i += o.Q);
    return { ph, th, PH, TH, A: pmul(sPoly(ph, 1, -1), sPoly(PH, 12, -1)), B: pmul(sPoly(th, 1, 1), sPoly(TH, 12, 1)) }; }
  const okP = (u) => (u.ph.length < 2 ? Math.abs(u.ph[0] || 0) < 0.99 : triOk(u.ph[0], u.ph[1])) && (u.th.length < 2 ? Math.abs(u.th[0] || 0) < 0.99 : triOk(-u.th[0], -u.th[1])) && Math.abs(u.PH[0] || 0) < 0.99 && Math.abs(u.TH[0] || 0) < 0.99;
  function css(w, A, B) { const N = w.length, e = new Float64Array(N); let s = 0; for (let t = T0; t < N; t++) { let v = w[t]; for (let i = 1; i < A.length && i <= t; i++) v += A[i] * w[t - i]; for (let j = 1; j < B.length && j <= t; j++) v -= B[j] * e[t - j]; e[t] = v; s += v * v; } return { s, e }; }
  function fitS(v, o, full) {
    const w0 = diffS(v, o.d, o.D), mu = o.d + o.D ? 0 : mean(w0), w = w0.map((x) => x - mu), k = o.p + o.q + o.P + o.Q;
    const f = (x) => { const u = polys(o, x); return okP(u) ? css(w, u.A, u.B).s : 1e12; };
    const r = nmin(f, new Array(k).fill(0), 0.15, full ? 400 : 220), u = polys(o, r.x), ne = w.length - T0, s2 = r.f / ne, cs = css(w, u.A, u.B);
    const out = { o, x: r.x, u, s2, ne, aic: ne * Math.log(s2) + 2 * (k + 1 + (mu ? 1 : 0)), mu, e: cs.e, k };
    if (!full) return out;
    // SE — CSS-ийн тоон Гессиан: Cov ≈ 2σ²H⁻¹
    if (k) { const hs = 1e-3, Hm = Array.from({ length: k }, () => new Array(k).fill(0)), x0 = r.x;
      for (let a = 0; a < k; a++) for (let b = a; b < k; b++) { const g = (da, db) => { const x = x0.slice(); x[a] += da; x[b] += db; return f(x); }; const v2 = (g(hs, hs) - g(hs, -hs) - g(-hs, hs) + g(-hs, -hs)) / (4 * hs * hs); Hm[a][b] = Hm[b][a] = v2; }
      const Hi = invM(Hm); out.se = r.x.map((_, a) => Hi ? Math.sqrt(Math.max(0, 2 * s2 * Hi[a][a])) : NaN); } else out.se = [];
    const re = Array.from(cs.e).slice(T0), rr = acfOf(re, 24), m = re.length; let Q = 0; rr.forEach((q, i) => (Q += q * q / (m - i - 1))); Q *= m * (m + 2); out.lb = { Q, df: Math.max(1, 24 - k), p: chiSf(Q, Math.max(1, 24 - k)) };
    // таамаг: Φ*(B) = a(B)(1 − B)^d(1 − B¹²)^D
    let Ph = u.A; for (let i = 0; i < o.d; i++) Ph = pmul(Ph, [1, -1]); for (let i = 0; i < o.D; i++) Ph = pmul(Ph, sPoly([1], 12, -1));
    const N = v.length, off = o.d + 12 * o.D, yy = Array.from(v, (q) => q - mu), ee = new Float64Array(N + H); for (let t = off; t < N; t++) ee[t] = cs.e[t - off];
    for (let t = N; t < N + H; t++) { let s = 0; for (let i = 1; i < Ph.length; i++) if (t - i >= 0) s -= Ph[i] * yy[t - i]; for (let j = 1; j < u.B.length; j++) if (t - j >= 0) s += u.B[j] * ee[t - j]; yy.push(s); }
    const psi = [1]; for (let j = 1; j < H; j++) { let s = u.B[j] || 0; for (let i = 1; i <= j && i < Ph.length; i++) s -= Ph[i] * psi[j - i]; psi.push(s); }
    let cv = 0; out.fc = []; for (let h = 0; h < H; h++) { cv += psi[h] * psi[h]; const m_ = yy[N + h] + mu, sd = Math.sqrt(s2 * cv); out.fc.push([m_, m_ - 1.96 * sd, m_ + 1.96 * sd]); }
    return out;
  }
  function etsFit(v) {
    const N = v.length, l0 = mean(v.slice(0, 12)), b0 = (mean(v.slice(12, 24)) - l0) / 12, s0 = v.slice(0, 12).map((q) => q - l0);
    const run = (x, keep) => { const [a, b, g, ph] = x; let l = l0, bt = b0, s = s0.slice(), sse = 0; for (let t = 12; t < N; t++) { const f = l + ph * bt + s[t % 12], e = v[t] - f; sse += e * e; const ln = l + ph * bt + a * e; bt = ph * bt + b * e; s[t % 12] += g * e; l = ln; } return keep ? { l, bt, s, sse } : sse; };
    const f = (x) => (x[0] > 0.001 && x[0] < 0.999 && x[1] >= 0 && x[1] < x[0] && x[2] >= 0 && x[2] < 1 - x[0] && x[3] >= 0.8 && x[3] <= 0.98 ? run(x) : 1e12);
    const r = nmin(f, [0.3, 0.03, 0.1, 0.9], 0.05, 300), st = run(r.x, true), fc = []; let cum = 0;
    for (let h = 1; h <= H; h++) { cum += Math.pow(r.x[3], h); fc.push(st.l + cum * st.bt + st.s[(N + h - 1) % 12]); }
    return { x: r.x, sse: st.sse, fc, aic: (N - 12) * Math.log(st.sse / (N - 12)) + 2 * (4 + 2 + 11) };
  }
  const mape = (fcv) => { let s = 0; for (let h = 0; h < 12; h++) s += Math.abs(y[n - 12 + h] - fcv[h]) / y[n - 12 + h]; return s / 12 * 100; };
  function analyze(full = true) {
    yt = Array.from(y, tr); dec = decomp(yt); const o = ord(), w = diffS(yt, o.d, o.D);
    adf = { lv: adfT(yt, true), df: adfT(w, false), acf: acfOf(w, 36), n: w.length }; adf.pacf = pacfOf(adf.acf);
    if (full) { const train = yt.slice(0, n - 12); fit = fitS(train, o, true); fit.fo = fit.fc.map((q) => q.map(itr)); fit.mape = mape(fit.fo.map((q) => q[0])); }
    draw3D(); rm.dirtyW = rm.dirtyP = true;
  }
  function runEts() { const train = yt.slice(0, n - 12); ets = etsFit(train); ets.fo = ets.fc.map(itr); ets.mape = mape(ets.fo); rm.dirtyW = rm.dirtyP = true; }
  function auto() {
    const o = ord(), train = yt.slice(0, n - 12), res = [];
    for (let p = 0; p <= 2; p++) for (let q = 0; q <= 2; q++) for (let P_ = 0; P_ <= 1; P_++) for (let Q_ = 0; Q_ <= 1; Q_++) { const f = fitS(train, { p, d: o.d, q, P: P_, D: o.D, Q: Q_ }, false); res.push(f); }
    res.sort((a, b) => a.aic - b.aic); best = res.slice(0, 5); const b = best[0].o; X.setParam("p", b.p); X.setParam("q", b.q); X.setParam("P", b.P); X.setParam("Q", b.Q); return res.length;
  }
  function draw3D() {
    const yrs = n / 12, vmax = Math.max(...y, ...(fit ? fit.fo.map((q) => Math.min(q[2], q[0] * 3)) : [])) * 1.05, dz = BZD / yrs, hy = (v) => Math.max(0.01, v / vmax * BH);
    for (let i = 0; i < NY * 12; i++) { if (i >= n) { hide(bars, i); continue; } const r = (i / 12) | 0, m = i % 12; put(bars, i, BX0 + m * BDX, 0, BZ0 + r * dz, 1, hy(y[i]), 1); ccol(bars, i, i >= n - 12 ? "#f59e0b" : heat(0.08 + 0.75 * (r / Math.max(1, yrs - 1)))); }
    upd(bars); wh.begin();
    for (let h = 0; h < H; h++) { if (!fit) { hide(fmk, h); continue; } const t = n - 12 + h, r = (t / 12) | 0, m = t % 12, z = BZ0 + Math.min(r, yrs) * dz, [f, lo, hi] = fit.fo[h], x = BX0 + m * BDX;
      put(fmk, h, x, hy(f), z); if (h >= 12) { put(fb, h - 12, x, 0, z, 1, hy(f), 1); wh.add(x + 0.18, hy(lo), z, x + 0.18, hy(hi), z, "#e9d5ff"); } }
    if (!fit) for (let i = 0; i < 12; i++) hide(fb, i); wh.end(); upd(fmk); upd(fb);
    setL(lbY, "1-р он"); setL(lbF, `таамаг (${yrs + 1}-р он)`); lbF.el && 0;
    if (fit) fids.set((c, w, h) => { txt(c, "ТААМАГ · ЗОРЧИГЧ, мян.", 20, 28, { f: F(22, 800), c: "#fbbf24" }); for (let k = 0; k < 6; k++) { const [f, lo, hi] = fit.fo[12 + k], yy = 70 + k * 36; txt(c, `${yrs + 1}-р он ${k + 1}-р сар`, 20, yy, { f: F(19, 700), c: "#e2e8f0" }); txt(c, `${nf(f, 1)}  [${nf(lo, 0)}–${nf(hi, 0)}]`, w - 20, yy, { a: "right", f: F(19, 800), c: "#86efac" }); } });
  }
  function setChart() {
    if (!adf) return; const cv = P.cv;
    if (cv === "acf" || cv === "pacf") { const r = cv === "acf" ? adf.acf : adf.pacf, b = 1.96 / Math.sqrt(adf.n); X.chartCfg({ x: "Лаг k, сар", y: cv === "acf" ? "ACF r_k" : "PACF φ_kk", type: "both", series: [{ n: cv.toUpperCase(), c: "#2563eb" }], lines: [{ y: b, n: "+1.96/√n", c: "#dc2626" }, { y: -b, n: "−1.96/√n", c: "#dc2626" }, { y: 0, c: "#64748b" }], xr: [0, 36], yr: [-1, 1], logy: false });
      X.plotSet(0, r.map((v, i) => [i + 1, v])); return; }
    if (cv === "dec") { X.chartCfg({ x: "Сар", y: tf() ? "Улирлын индекс (лог)" : "Улирлын бүрэлдэхүүн, мян.", type: "both", series: [{ n: "S_m", c: "#7c3aed" }], lines: [{ y: 0, c: "#64748b" }], xr: [1, 12], yr: null, logy: false }); X.plotSet(0, Array.from(dec.S, (v, i) => [i + 1, v])); return; }
    X.chartCfg({ x: "Сар (t)", y: "Зорчигч, мян.", type: "line", series: [{ n: "Бодит", c: "#0f172a" }, { n: "SARIMA", c: "#dc2626" }, { n: "95 %", c: "#fca5a5" }, { n: "", c: "#fca5a5" }, { n: "ETS", c: "#0891b2" }], lines: [{ x: n - 12 + 0.5, n: "шалгалт", c: "#f59e0b" }], xr: [Math.max(1, n - 60), n + 12], yr: null, logy: false });
    X.plotSet(0, Array.from(y, (v, t) => [t + 1, v]).slice(Math.max(0, n - 60)));
    if (fit) { X.plotSet(1, fit.fo.map((q, h) => [n - 11 + h, q[0]])); X.plotSet(2, fit.fo.map((q, h) => [n - 11 + h, q[2]])); X.plotSet(3, fit.fo.map((q, h) => [n - 11 + h, q[1]])); } else [1, 2, 3].forEach((i) => X.plotSet(i, []));
    X.plotSet(4, ets ? ets.fo.map((v, h) => [n - 11 + h, v]) : []);
  }
  function drawWall() {
    rm.dirtyW = false; if (!adf) return;
    W.set((c) => {
      const t0 = Math.max(0, n - 72), ymx = Math.max(...y.slice(t0), ...(fit ? fit.fo.map((q) => Math.min(q[2], q[0] * 2.5)) : [])) * 1.08;
      let f = frame(c, 80, 54, 680, 190, { xr: [t0 + 1, n + 12], yr: [0, ymx], t: `Цуваа ба таамаг · ${fit ? oStr(fit.o) : ""} · MAPE ${fit ? nf(fit.mape, 2) : "—"} %${ets ? ` · ETS ${nf(ets.mape, 2)} %` : ""}`, yl: "мян." }); f.clip();
      if (fit) { c.fillStyle = "rgba(239,68,68,.22)"; c.beginPath(); fit.fo.forEach((q, h) => (h ? c.lineTo(f.sx(n - 11 + h), f.sy(Math.min(q[2], ymx * 2))) : c.moveTo(f.sx(n - 11 + h), f.sy(Math.min(q[2], ymx * 2))))); for (let h = H - 1; h >= 0; h--) c.lineTo(f.sx(n - 11 + h), f.sy(fit.fo[h][1])); c.closePath(); c.fill(); }
      c.fillStyle = "rgba(245,158,11,.12)"; c.fillRect(f.sx(n - 11.5), f.y, f.sx(n + 0.5) - f.sx(n - 11.5), f.h);
      polyl(c, Array.from(y.slice(t0), (v, i) => [f.sx(t0 + i + 1), f.sy(v)]), "#e2e8f0", 2.5);
      polyl(c, Array.from(dec.Tr.slice(t0), (v, i) => [f.sx(t0 + i + 1), f.sy(itr(v))]).filter((q) => Number.isFinite(q[1])), "#fde047", 2, [6, 4]);
      if (fit) polyl(c, fit.fo.map((q, h) => [f.sx(n - 11 + h), f.sy(q[0])]), "#f87171", 3); if (ets) polyl(c, ets.fo.map((v, h) => [f.sx(n - 11 + h), f.sy(v)]), "#22d3ee", 2.5, [8, 5]); f.un();
      const sm = Math.max(...Array.from(dec.S, Math.abs)) * 1.2; f = frame(c, 850, 54, 390, 190, { xr: [0.4, 12.6], yr: [-sm, sm], t: `Улирлын индекс S_m · үлдэгдэл σ ${nf(dec.rsd, 3)}`, nx: 12 }); f.clip();
      dec.S.forEach((v, i) => { c.fillStyle = v >= 0 ? "#a78bfa" : "#60a5fa"; c.fillRect(f.sx(i + 1) - 11, Math.min(f.sy(v), f.sy(0)), 22, Math.abs(f.sy(v) - f.sy(0))); }); f.un();
      const b = 1.96 / Math.sqrt(adf.n), o = ord(); [[adf.acf, 80, "ACF"], [adf.pacf, 700, "PACF"]].forEach(([r, x0, nm]) => {
        const g = frame(c, x0, 304, 540, 150, { xr: [0, 37], yr: [-1, 1], t: `${nm}: (1 − B)${o.d ? "^" + o.d : "⁰"}(1 − B¹²)${o.D ? "" : "⁰"}·${tf() ? "ln y" : "y"} · ±1.96/√n`, xl: "лаг" }); g.clip();
        c.fillStyle = "rgba(34,197,94,.12)"; c.fillRect(g.x, g.sy(b), g.w, g.sy(-b) - g.sy(b)); r.forEach((v, i) => { c.fillStyle = Math.abs(v) > b ? ((i + 1) % 12 ? "#f87171" : "#fbbf24") : "#64748b"; c.fillRect(g.sx(i + 1) - 4, Math.min(g.sy(v), g.sy(0)), 8, Math.abs(g.sy(v) - g.sy(0))); }); g.un(); });
    });
  }
  function drawPanel() {
    rm.dirtyP = false; if (!adf) return; const o = ord();
    PN.set((c, w, h) => {
      txt(c, "УДИРДЛАГЫН САМБАР · БОКС–ЖЕНКИНС", 30, 38, { f: F(24, 800), c: "#38bdf8" }); txt(c, fit ? `${oStr(fit.o)}${tf() ? " · ln y" : ""}` : "загвар тааруулаагүй", 30, 74, { f: F(20, 700), c: "#fde68a", mw: w - 60 });
      const rows = [["ADF τ (түвшин, тренд)", `${nf(adf.lv.tau, 2)} ${adf.lv.rej ? "< " : "≥ "}${adf.lv.cv[1]} → ${adf.lv.rej ? "суурьшсан" : "нэгж язгуур"}`, adf.lv.rej ? "#86efac" : "#fca5a5"], [`ADF τ (d = ${o.d}, D = ${o.D})`, `${nf(adf.df.tau, 2)} → ${adf.df.rej ? "суурьшсан" : "суурьшаагүй"}`, adf.df.rej ? "#86efac" : "#fca5a5"]];
      if (fit) { const nm = [...Array(fit.o.p).keys()].map((i) => `φ${i + 1}`).concat([...Array(fit.o.q).keys()].map((i) => `θ${i + 1}`), fit.o.P ? ["Φ1"] : [], fit.o.Q ? ["Θ1"] : []);
        rows.push(["Коэффициент ± SE", nm.length ? nm.map((s, i) => `${s} ${nf(fit.x[i], 2)}±${nf(fit.se[i], 2)}`).join(" ") : "—"], ["σ̂ (үлдэгдэл) / AIC", `${nf(Math.sqrt(fit.s2), 4)} / ${nf(fit.aic, 1)}`], ["Льюнг–Бокс Q(24) p", `${nf(fit.lb.Q, 1)} (df ${fit.lb.df}) ${pf(fit.lb.p)}`, fit.lb.p > 0.05 ? "#86efac" : "#fca5a5"],
          ["MAPE шалгалт: SARIMA / ETS", `${nf(fit.mape, 2)} / ${ets ? nf(ets.mape, 2) : "—"} %`], ["Ирэх 12 сарын нийт", `${nf(fit.fo.slice(12).reduce((s, q) => s + q[0], 0), 0)} мян.`]); }
      if (best) rows.push(["AIC-ийн шилдэг 3", best.slice(0, 3).map((q) => `(${q.o.p},${q.o.q})(${q.o.P},${q.o.Q}) ${nf(q.aic, 0)}`).join("; ")]);
      kv(c, rows, 30, 120, w - 60, Math.min(46, (h - 136) / rows.length), 18);
    });
  }
  function record() { if (!fit) return; X.row([oStr(fit.o), tf() ? "ln y" : "—", +fit.aic.toFixed(2), +Math.sqrt(fit.s2).toFixed(4), `${nf(fit.lb.Q, 1)} (${pf(fit.lb.p)})`, +fit.mape.toFixed(2), ets ? +ets.mape.toFixed(2) : "—", Math.round(fit.fo.slice(12).reduce((s, q) => s + q[0], 0))]); }

  const I = {
    title: "Хугацааны цуваа: задаргаа, ACF/PACF, ADF суурьшил, SARIMA-г AIC-аар сонгох, ETS ба таамгийн 95 % интервал",
    goal: "Нисэх буудлын <b>сарын зорчигчийн</b> цувааг Бокс–Женкинсийн аргаар шинжлэх: сонгодог <b>задаргаа</b> (тренд, улирал, үлдэгдэл), лог хувиргалт, <b>ADF</b> шалгуураар суурьшил ба (1 − B)<sup>d</sup>(1 − B¹²)<sup>D</sup> ялгавар; <b>ACF/PACF</b>-аар эрэмбэ тодорхойлох; <b>SARIMA(p,d,q)(P,D,Q)₁₂</b>-ийг CSS-ээр үнэлж <b>AIC</b>-аар сонгох; үлдэгдлийг <b>Льюнг–Бокс</b>-оор шалгах; ψ-жингээр <b>95 % таамгийн интервал</b>; сүүлийн 12 сарын шалгалтаар <b>ETS(A,Ad,A)</b>-тэй MAPE-ээр харьцуулах.",
    kit: ["Сарын зорчигчийн цуваа (6–13 жил, seed-тэй: тренд + улирал + ARMA шуугиан)", "3D сар × он баганан диаграм, шалгалтын жил (улбар шар), таамаг (ягаан) ба 95 % интервал", "Нислэгийн мэдээллийн самбар маягийн таамгийн дэлгэц", "Графикийн хана: цуваа/таамаг, улирлын индекс, ACF, PACF", "Удирдлагын самбар: ADF, коэффициент ± SE, AIC, Льюнг–Бокс, MAPE"],
    theory: "<p><b>Задаргаа:</b> y<sub>t</sub> = T<sub>t</sub> + S<sub>t</sub> + R<sub>t</sub>; T — төвлөрсөн 2×12 гулсах дундаж, S<sub>m</sub> — тренд хассан утгын сарын дундаж (Σ = 0). Улирлын далайц түвшинтэй хамт өсвөл ln y-г задлана (үржих загвар). <b>Суурьшил:</b> ADF — Δy<sub>t</sub> = α + δt + γy<sub>t−1</sub> + Σc<sub>i</sub>Δy<sub>t−i</sub> + e<sub>t</sub>, H0: γ = 0 (нэгж язгуур); τ = γ̂/SE-г Маккиннон (1996)-ы критик утгатай (тогтмол + тренд: −3.96, −3.41, −3.13) харьцуулна.</p>" +
      "<p><b>SARIMA:</b> φ(B)Φ(B¹²)(1 − B)<sup>d</sup>(1 − B¹²)<sup>D</sup>y<sub>t</sub> = θ(B)Θ(B¹²)e<sub>t</sub>. Үнэлгээ — нөхцөлт квадратын нийлбэр (CSS) Нелдер–Мидээр, суурьшил/урвуулагдах нөхцөлтэй; SE — CSS-ийн тоон Гессианаас (Cov ≈ 2σ²H<sup>−1</sup>). AIC = n·ln σ̂² + 2(k + 1) — ижил d, D-тэй загваруудыг л харьцуулна. ACF огцом тасрах → MA, PACF тасрах → AR; 12, 24 лагийн оргил → улирлын гишүүн.</p>" +
      "<p><b>Таамаг:</b> ŷ<sub>n+h</sub> — Φ*(B) рекурс (ирээдүйн e = 0), Var(e<sub>n+h</sub>) = σ²Σ<sub>j&lt;h</sub>ψ²<sub>j</sub>, ψ(B) = θ(B)Θ(B¹²)/Φ*(B); ln-д буцааж exp (медиан). <b>Льюнг–Бокс:</b> Q = n(n + 2)Σr²<sub>k</sub>/(n − k) ~ χ²(h − k). <b>ETS(A,Ad,A):</b> ℓ<sub>t</sub> = ℓ<sub>t−1</sub> + φb<sub>t−1</sub> + αe<sub>t</sub>, b<sub>t</sub> = φb<sub>t−1</sub> + βe<sub>t</sub>, s<sub>t</sub> = s<sub>t−12</sub> + γe<sub>t</sub>. ARIMA ба ETS-ийн AIC өөр суурьтай тул шалгалтын MAPE-ээр харьцуулна. MAPE = 100/12·Σ|y − ŷ|/y.</p>",
    safety: "Цуваа seed-тэй загварчилсан (бодит статистик биш). Албан ёсны таамагт өгөгдлийн эх сурвалж, улирлын засварын стандарт арга (X-13ARIMA-SEATS), бүтцийн өөрчлөлт (хил хаалт, шинэ нисэх буудал)-ийг тусгаж, таамгийн тодорхойгүй байдлыг интервалаар заавал мэдээлнэ.",
    steps: ["Цувааг задалж тренд, улирал, хувиргалтын хэрэгцээг тогтооно", "ADF шалгуураар суурьшлыг шалгаж d, D ялгаврыг сонгоно", "ACF/PACF-аар p, q, P, Q-г тодорхойлно", "AIC-аар SARIMA загварыг сонгож параметрийг үнэлнэ", "Үлдэгдлийг Льюнг–Боксоор шалгаж 95 % таамгийн интервал гаргана", "ETS(A,Ad,A)-тэй шалгалтын MAPE-ээр харьцуулж дүгнэнэ"],
    params: [
      { k: "tf", n: "Хувиргалт", opts: [["log", "ln y (үржих улирал)"], ["none", "Хувиргалтгүй"]], v: "log" },
      { k: "d", n: "Энгийн ялгавар d", min: 0, max: 2, step: 1, v: 1 },
      { k: "D", n: "Улирлын ялгавар D (12)", min: 0, max: 1, step: 1, v: 1 },
      { k: "p", n: "AR эрэмбэ p", min: 0, max: 2, step: 1, v: 0 },
      { k: "q", n: "MA эрэмбэ q", min: 0, max: 2, step: 1, v: 1 },
      { k: "P", n: "Улирлын AR P", min: 0, max: 1, step: 1, v: 0 },
      { k: "Q", n: "Улирлын MA Q", min: 0, max: 1, step: 1, v: 1 },
      { k: "yrs", n: "Цувааны урт", u: "жил", min: 6, max: 13, step: 1, v: 10 },
      { k: "gr", n: "Жилийн өсөлт", u: "%", min: -2, max: 15, step: 0.5, v: 6 },
      { k: "ph", n: "Шуугианы AR(1) φ", min: -0.6, max: 0.9, step: 0.05, v: 0.5 },
      { k: "sg", n: "Шуугиан σ (лог)", min: 0.01, max: 0.1, step: 0.005, v: 0.04 },
      { k: "cv", n: "График", opts: [["fc", "Цуваа ба таамаг"], ["acf", "ACF"], ["pacf", "PACF"], ["dec", "Улирлын индекс"]], v: "fc" },
    ],
    actions: [{ k: "fit", n: "Тааруулж таамаглах", pri: true, icon: "check" }, { k: "auto", n: "AIC-аар автоматаар сонгох", icon: "zap" }, { k: "ets", n: "ETS-тэй харьцуулах", icon: "board" }, { k: "new", n: "Шинэ цуваа", icon: "shuffle" }],
    chart: { x: "t", y: "мян.", type: "line", series: [{ n: "Бодит" }, { n: "SARIMA" }] },
    cols: ["Загвар", "Хувиргалт", "AIC", "σ̂", "Льюнг–Бокс Q (p)", "MAPE SARIMA, %", "MAPE ETS, %", "Ирэх 12 сар, мян."],
    view: { pos: [0.2, 8.4, 13.4], target: [-1.2, 1.3, -0.2] },
    reset() { seed = newSeed(); gen(); analyze(true); setChart(); X.result(null); },
    onParam(key) {
      if (key === "cv") { if (P.cv === "acf" || P.cv === "pacf") X.step(2); if (P.cv === "dec") X.step(0); setChart(); return; }
      if (key === "yrs" || key === "gr" || key === "ph" || key === "sg") gen();
      if (key === "tf") { X.step(0); ets = null; } if (key === "d" || key === "D") { X.step(1); best = null; }
      if (key === "tf" || key === "yrs" || key === "gr" || key === "ph" || key === "sg") { ets = null; best = null; }
      analyze(true); setChart();
    },
    onAction(key) {
      if (key === "fit") { analyze(true); setChart(); record(); X.step(4);
        X.result(`<b>${oStr(fit.o)}${tf() ? ", ln y" : ""}:</b> σ̂ = ${nf(Math.sqrt(fit.s2), 4)}, AIC = ${nf(fit.aic, 1)}; Льюнг–Бокс Q(24) = ${nf(fit.lb.Q, 1)}, p = ${pf(fit.lb.p)} → ${fit.lb.p > 0.05 ? "үлдэгдэл цагаан шуугиан" : "<b>үлдэгдэлд автокорреляц үлдсэн</b> — эрэмбийг өөрчил"}. ADF: түвшин τ = ${nf(adf.lv.tau, 2)} (${adf.lv.rej ? "суурьшсан" : "нэгж язгууртай"}), ялгаварласан τ = ${nf(adf.df.tau, 2)} (${adf.df.rej ? "суурьшсан" : "суурьшаагүй"}). Шалгалтын жилийн MAPE = ${nf(fit.mape, 2)} %.`); }
      else if (key === "auto") { const t0 = performance.now(), m = auto(); analyze(true); setChart(); record(); X.step(3); X.step(4);
        X.result(`<b>AIC-ийн хайлт</b> (${m} загвар, d = ${fit.o.d}, D = ${fit.o.D}, ${nf(performance.now() - t0, 0)} мс): ${best.slice(0, 3).map((q) => `${oStr(q.o)} AIC ${nf(q.aic, 1)}`).join("; ")}. Сонгосон загварын шалгалтын MAPE ${nf(fit.mape, 2)} %, Льюнг–Бокс p ${pf(fit.lb.p)}.`); }
      else if (key === "ets") { if (!fit) analyze(true); runEts(); setChart(); record(); X.step(5);
        X.result(`<b>Шалгалтын жил (12 сар):</b> ${oStr(fit.o)} MAPE ${nf(fit.mape, 2)} % ба ETS(A,Ad,A) (α ${nf(ets.x[0], 2)}, β ${nf(ets.x[1], 3)}, γ ${nf(ets.x[2], 2)}, φ ${nf(ets.x[3], 2)}) MAPE ${nf(ets.mape, 2)} % → ${fit.mape <= ets.mape ? "SARIMA" : "ETS"} илүү нарийвчлалтай. AIC-ийн суурь өөр тул загварын ангиллыг AIC-аар биш, шалгалтын алдаагаар харьцуулна.`); }
      else if (key === "new") { seed = newSeed(); gen(); analyze(true); setChart(); X.result(null); }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); if ((rm.dirtyW || rm.dirtyP) && g8(dt)) { if (rm.dirtyW) drawWall(); if (rm.dirtyP) drawPanel(); } },
    read() { if (!fit) return []; return [["Загвар", oStr(fit.o)], ["AIC", nf(fit.aic, 1)], ["Льюнг–Бокс p", pf(fit.lb.p)], ["MAPE шалгалт", nf(fit.mape, 2), "%"], ["ADF τ (түвшин)", nf(adf.lv.tau, 2)]]; },
    busy: () => false,
    snap: () => ({ seed, ets: !!ets }),
    load(S) { if (!S) return; const ns = seedOf(S.seed, seed); if (ns !== seed) { seed = ns; gen(); analyze(true); } if (S.ets && !ets) runEts(); setChart(); rm.dirtyW = rm.dirtyP = true; },
    dispose() { },
  };
  return I;
};

/* ======================= ml — статистик сургалт: логистик, CART, санамсаргүй ой, градиент бустинг ======================= */
const sigm = (z) => 1 / (1 + Math.exp(-clamp(z, -40, 40)));
// CART/XGB мод: kind "gini" (y, давхардсан индекс = bootstrap жин) эсвэл "xgb" (g, h, λ); буцаах: {nodes, imp}
function grow(Xm, p, ids, o, r) {
  const nodes = [null], imp = new Float64Array(p), st = [{ ids, d: 0, id: 0 }], gini = (q) => 2 * q * (1 - q);
  const tot = (a) => { let s1 = 0, s2 = 0; if (o.kind === "gini") for (const i of a) s1 += o.y[i]; else for (const i of a) { s1 += o.g[i]; s2 += o.h[i]; } return [s1, s2]; };
  const leaf = (a, s) => (o.kind === "gini" ? s[0] / a.length : -s[0] / (s[1] + o.lam));
  while (st.length) {
    const { ids: a, d, id } = st.pop(), m = a.length, s = tot(a); let best = null;
    if (d < o.D && m >= 2 * o.minLeaf && !(o.kind === "gini" && (s[0] === 0 || s[0] === m))) {
      let feats = [...Array(p).keys()]; if (o.mtry && o.mtry < p) { for (let i = p - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = feats[i]; feats[i] = feats[j]; feats[j] = t; } feats = feats.slice(0, o.mtry); }
      const base = o.kind === "gini" ? m * gini(s[0] / m) : s[0] * s[0] / (s[1] + o.lam);
      for (const f of feats) {
        const srt = a.slice().sort((u, v) => Xm[u * p + f] - Xm[v * p + f]); let l1 = 0, l2 = 0;
        for (let k = 0; k < m - 1; k++) {
          const i = srt[k]; if (o.kind === "gini") l1 += o.y[i]; else { l1 += o.g[i]; l2 += o.h[i]; }
          const nl = k + 1, nr = m - nl; if (nl < o.minLeaf || nr < o.minLeaf) continue; const xv = Xm[i * p + f], xn = Xm[srt[k + 1] * p + f]; if (xn === xv) continue;
          let gain; if (o.kind === "gini") gain = base - nl * gini(l1 / nl) - nr * gini((s[0] - l1) / nr);
          else { const r1 = s[0] - l1, r2 = s[1] - l2; if (l2 < o.mcw || r2 < o.mcw) continue; gain = 0.5 * (l1 * l1 / (l2 + o.lam) + r1 * r1 / (r2 + o.lam) - base); }
          if (!best || gain > best.gain) best = { f, t: (xv + xn) / 2, gain, k, srt };
        }
      }
    }
    if (!best || best.gain <= 1e-12) { nodes[id] = { v: leaf(a, s), n: m }; continue; }
    imp[best.f] += best.gain; const li = nodes.length; nodes.push(null); const ri = nodes.length; nodes.push(null);
    nodes[id] = { f: best.f, t: best.t, l: li, r: ri, n: m, v: leaf(a, s) };
    st.push({ ids: best.srt.slice(best.k + 1), d: d + 1, id: ri }, { ids: best.srt.slice(0, best.k + 1), d: d + 1, id: li });
  }
  return { nodes, imp };
}
const tpred = (tr, a, off) => { let k = 0; for (let g = 0; g < 64; g++) { const nd = tr.nodes[k]; if (nd.f === undefined) return nd.v; k = a[off + nd.f] <= nd.t ? nd.l : nd.r; } return 0; };
function rocOf(sc, y, ids) {
  const o = ids.slice().sort((a, b) => sc[b] - sc[a]); let P_ = 0; for (const i of ids) P_ += y[i]; const N_ = ids.length - P_, pts = [[0, 0]]; let tp = 0, fp = 0, auc = 0;
  for (let k = 0; k < o.length;) { let j = k, dt = 0, df = 0; while (j < o.length && sc[o[j]] === sc[o[k]]) { if (y[o[j]]) dt++; else df++; j++; } auc += df * (tp + dt / 2); tp += dt; fp += df; pts.push([fp / Math.max(1, N_), tp / Math.max(1, P_)]); k = j; }
  return { pts, auc: auc / Math.max(1, P_ * N_) };
}
M.ml = (X) => {
  const P = X.p, g8 = gate(8), p = 5, NMX = 800, FN = ["Чичиргээ RMS", "Холхивчийн T", "Ачаалал", "Ажилласан цаг", "Тосны цэвэр (ISO 4406)"], FU = ["мм/с", "°C", "%", "мян. ц", "код"];
  const MN = { logit: "Логистик регресс (IRLS)", tree: "Шийдвэрийн мод (CART, Жини)", rf: "Санамсаргүй ой (bagging, mtry = 2)", gb: "Градиент бустинг (2-р эрэмбийн)" };
  const AX = { x0: -6.9, y0: 0, z0: -1.1, sx: 5.8, sy: 2.2, sz: 3.4 }, VR = [0.5, 10], TR = [35, 95], HR = [0, 40];
  const rm = room(X, { wtag: "Графикийн хана: ROC, будлианы матриц, ач холбогдол, хэт тохирол" }), W = rm.wall, PN = rm.panel;
  axes3(X, { ...AX, n: 5, names: ["Чичиргээ, мм/с", "Ажилласан цаг", "Холхивчийн T, °C"] });
  const [hcv, hc] = canvas(256, 256), htex = ctex(hcv), heatP = new T.Mesh(new T.PlaneGeometry(AX.sx, AX.sz), new T.MeshBasicMaterial({ map: htex, transparent: true, opacity: 0.85, toneMapped: false }));
  heatP.rotation.x = -Math.PI / 2; heatP.position.set(AX.x0 + AX.sx / 2, 0.012, AX.z0 + AX.sz / 2); X.g.add(heatP); X.tag(heatP, "Шийдвэрийн гадаргуу P(эвдрэл | чичиргээ, T), бусад хувьсагч — медиан; цагаан шугам — босго");
  const pts = dots(X, NMX, 0.06, null, { seg: 8 }), ptr = ptrTrack(X);
  X.tag(pts, "Насос: дарахад мэдрэгчийн утга, эвдрэлийн магадлалыг харуулна (улаан — эвдэрсэн, ногоон — хэвийн, цагаан — шалгалтад буруу ангилсан)", () => {
    const h = ptr.hit(pts); if (!h || !ev || h.instanceId >= n) return; const i = h.instanceId;
    X.note(`Насос #${i + 1} (${tei.includes(i) ? "шалгалт" : "сургалт"}): ${FN.map((f, j) => `${f} ${nf(Xm[i * p + j], j === 0 ? 2 : 1)} ${FU[j]}`).join(", ")} · бодит ${y[i] ? "эвдэрсэн" : "хэвийн"}, P̂ = ${nf(ev.sc[i], 3)}`); });
  // насос ба чичиргээний мэдрэгч (ISO 10816-3)
  const PXm = 1.7, PZm = 1.6; X.add(X.box(1.9, 0.12, 0.8, "#334155", { m: 0.4 }), PXm, 0, PZm);
  const mot = X.cyl(0.32, 0.32, 0.9, "#1d4ed8", { m: 0.3, r: 0.5 }); mot.rotation.z = Math.PI / 2; X.add(mot, PXm + 0.85, 0.48, PZm);
  const vol = X.cyl(0.36, 0.36, 0.28, "#9ca3af", { m: 0.6 }); vol.rotation.x = Math.PI / 2; X.add(vol, PXm - 0.6, 0.48, PZm - 0.14);
  const sens = X.add(X.box(0.12, 0.12, 0.12, "#f59e0b", { e: "#f59e0b", ei: 0.4 }), PXm + 0.3, 0.8, PZm); X.wire([PXm + 0.3, 0.92, PZm], [PXm + 2.4, 0.75, PZm - 1.6], "#111827", { sag: 0.4, r: 0.02 });
  X.add(X.rbox(0.6, 0.75, 0.4, 0.03, "#0f172a"), PXm + 2.4, 0, PZm - 1.6); X.tag(sens, "Пьезо акселерометр: чичиргээний хурдны RMS 10–1000 Гц (ISO 10816-3: A < 2.3, B < 4.5, C < 7.1 мм/с)"); X.tag(mot, "Төвөөс зугтах насосны цахилгаан хөдөлгүүр");

  let seed = 1, n = 400, Xm = null, y = null, tri = [], tei = [], mdl = null, ev = null, base = null, cvR = null, crv = null, mu = [], sd = [], med = [];
  function gen() {
    n = clamp(+P.n | 0, 200, NMX); const r = rng(seed), nz = clamp(+P.nz, 0, 0.3); Xm = new Float64Array(n * p); y = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const v = clamp(Math.exp(Math.log(2.6) + 0.45 * r.g()), 0.5, 10), T_ = clamp(48 + 2.4 * v + 7 * r.g(), 35, 95), ld = 40 + 60 * r(), h = 40 * r(), oil = clamp(15 + 0.08 * h + 1.4 * r.g(), 12, 23);
      Xm.set([v, T_, ld, h, oil], i * p);
      const z = -3.3 + 0.5 * (v - 2.6) + 0.05 * (T_ - 56) + 2.0 * (v > 4.5 && T_ > 62 ? 1 : 0) + 0.05 * (h - 20) + 0.3 * (oil - 17) + 0.012 * (ld - 70);
      let c = r() < sigm(z) ? 1 : 0; if (r() < nz) c = 1 - c; y[i] = c;
    }
    const ids = shuffleI(n, rng(seed ^ 0x5eed)), nt = Math.round(n * 0.7); tri = ids.slice(0, nt); tei = ids.slice(nt);
    mu = []; sd = []; med = []; for (let f = 0; f < p; f++) { const col = tri.map((i) => Xm[i * p + f]); const m = mean(col); mu.push(m); sd.push(Math.sqrt(vari(col, m)) || 1); med.push(col.sort((a, b) => a - b)[col.length >> 1]); }
    cvR = crv = null;
  }
  const shuffleI = (m, r) => { const a = [...Array(m).keys()]; for (let i = m - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const hp = () => ({ kind: pick(P.mdl, Object.keys(MN), "gb"), D: clamp(+P.dep | 0, 1, 12), B: clamp(+P.B | 0, 5, 100), M: clamp(+P.M | 0, 5, 200), eta: clamp(+P.eta, 0.02, 0.5), lam: clamp(+P.lam, 0, 10) });
  const hpStr = (h) => h.kind === "logit" ? `λ = ${h.lam}` : h.kind === "tree" ? `гүн ${h.D}` : h.kind === "rf" ? `B = ${h.B}, гүн ${h.D}` : `M = ${h.M}, η = ${h.eta}, гүн ${Math.min(h.D, 6)}, λ = ${h.lam}`;
  // сургалт: ids — сургалтын индекс; track — шалгалтын индекс (шатлалын муруйд)
  function train(h, ids, track) {
    const r = rng(seed ^ 0x7a11);
    if (h.kind === "logit") {
      const k = p + 1, row = (i, o) => { o[0] = 1; for (let f = 0; f < p; f++) o[f + 1] = (Xm[i * p + f] - mu[f]) / sd[f]; return o; }, x = new Array(k), b = new Array(k).fill(0); let Hi = null;
      for (let it = 0; it < 30; it++) { const Hm = Array.from({ length: k }, () => new Array(k).fill(0)), g = new Array(k).fill(0);
        for (const i of ids) { row(i, x); let z = 0; for (let a = 0; a < k; a++) z += b[a] * x[a]; const pr = sigm(z), wv = pr * (1 - pr); for (let a = 0; a < k; a++) { g[a] += (y[i] - pr) * x[a]; for (let c = 0; c < k; c++) Hm[a][c] += wv * x[a] * x[c]; } }
        for (let a = 1; a < k; a++) { Hm[a][a] += h.lam; g[a] -= h.lam * b[a]; } Hi = invM(Hm); if (!Hi) break; let mx = 0; for (let a = 0; a < k; a++) { const dlt = Hi[a].reduce((s, v, c) => s + v * g[c], 0); b[a] += dlt; mx = Math.max(mx, Math.abs(dlt)); } if (mx < 1e-8) break; }
      const se = b.map((_, a) => (Hi ? Math.sqrt(Math.max(0, Hi[a][a])) : NaN)), sv = (a, off) => { let z = b[0]; for (let f = 0; f < p; f++) z += b[f + 1] * (a[off + f] - mu[f]) / sd[f]; return sigm(z); };
      return { h, b, se, sv, imp: b.slice(1).map((v, f) => Math.abs(v / (se[f + 1] || 1))) };
    }
    if (h.kind === "tree") { const t = grow(Xm, p, ids, { kind: "gini", y, D: h.D, minLeaf: 5 }, r); return { h, t, sv: (a, off) => tpred(t, a, off), imp: Array.from(t.imp) }; }
    if (h.kind === "rf") {
      const trees = [], imp = new Float64Array(p), vote = new Float64Array(n), cnt = new Uint16Array(n), oob = [], m = ids.length;
      for (let b = 0; b < h.B; b++) { const bs = new Array(m), inb = new Uint8Array(n); for (let k = 0; k < m; k++) { const i = ids[(r() * m) | 0]; bs[k] = i; inb[i] = 1; }
        const t = grow(Xm, p, bs, { kind: "gini", y, D: h.D, minLeaf: 3, mtry: 2 }, r); trees.push(t); for (let f = 0; f < p; f++) imp[f] += t.imp[f];
        let e = 0, c = 0; for (const i of ids) { if (!inb[i]) { vote[i] += tpred(t, Xm, i * p); cnt[i]++; } if (cnt[i]) { c++; if ((vote[i] / cnt[i] >= 0.5 ? 1 : 0) !== y[i]) e++; } } oob.push([b + 1, c ? e / c : NaN]); }
      return { h, trees, oob, sv: (a, off) => { let s = 0; for (const t of trees) s += tpred(t, a, off); return s / trees.length; }, imp: Array.from(imp) };
    }
    const D = Math.min(h.D, 6), F = new Float64Array(n), g = new Float64Array(n), hh = new Float64Array(n), trees = [], imp = new Float64Array(p), stg = [];
    let pb = 0; for (const i of ids) pb += y[i]; pb = clamp(pb / ids.length, 0.01, 0.99); const f0 = Math.log(pb / (1 - pb)); F.fill(f0);
    for (let m = 0; m < h.M; m++) { for (const i of ids) { const q = sigm(F[i]); g[i] = q - y[i]; hh[i] = q * (1 - q); }
      const t = grow(Xm, p, ids, { kind: "xgb", g, h: hh, lam: Math.max(h.lam, 0.1), D, minLeaf: 3, mcw: 1 }, r); trees.push(t); for (let f = 0; f < p; f++) imp[f] += t.imp[f];
      for (let i = 0; i < n; i++) F[i] += h.eta * tpred(t, Xm, i * p);
      if (track && (m % 5 === 4 || m === h.M - 1)) { const ll = (S) => { let s = 0, e = 0; for (const i of S) { const q = clamp(sigm(F[i]), 1e-9, 1 - 1e-9); s -= y[i] ? Math.log(q) : Math.log(1 - q); if ((q >= 0.5 ? 1 : 0) !== y[i]) e++; } return [s / S.length, e / S.length]; }; stg.push([m + 1, ...ll(ids), ...ll(track)]); } }
    return { h, trees, stg, sv: (a, off) => { let z = f0; for (const t of trees) z += h.eta * tpred(t, a, off); return sigm(z); }, imp: Array.from(imp) };
  }
  function evalM(md, thr) {
    const sc = new Float64Array(n); for (let i = 0; i < n; i++) sc[i] = md.sv(Xm, i * p);
    const cm = (S) => { let tp = 0, fp = 0, tn = 0, fn = 0; for (const i of S) { const pr = sc[i] >= thr ? 1 : 0; if (pr && y[i]) tp++; else if (pr) fp++; else if (y[i]) fn++; else tn++; } return { tp, fp, tn, fn, acc: (tp + tn) / S.length }; };
    const te = cm(tei), trn = cm(tri), ro = rocOf(sc, y, tei), prec = te.tp / Math.max(1, te.tp + te.fp), rec = te.tp / Math.max(1, te.tp + te.fn), s = md.imp.reduce((a, v) => a + v, 0) || 1;
    return { sc, te, trn, roc: ro.pts, auc: ro.auc, prec, rec, f1: 2 * prec * rec / Math.max(1e-9, prec + rec), imp: md.imp.map((v) => v / s) };
  }
  function run() { const h = hp(); mdl = train(h, tri, tei); ev = evalM(mdl, clamp(+P.thr, 0.05, 0.95)); if (!base || base.seed !== seed) { const bm = train({ kind: "logit", lam: 0.01 }, tri); base = { seed, ev: evalM(bm, 0.5) }; } draw3D(); rm.dirtyW = rm.dirtyP = true; }
  function draw3D() {
    const thr = clamp(+P.thr, 0.05, 0.95), te = new Uint8Array(n); for (const i of tei) te[i] = 1;
    for (let i = 0; i < NMX; i++) { if (i >= n) { hide(pts, i); continue; } const v = Xm[i * p], T_ = Xm[i * p + 1], hr = Xm[i * p + 3], miss = te[i] && ((ev.sc[i] >= thr ? 1 : 0) !== y[i]), s = miss ? 1.8 : te[i] ? 1.2 : 0.85;
      put(pts, i, AX.x0 + (v - VR[0]) / (VR[1] - VR[0]) * AX.sx, AX.y0 + (hr - HR[0]) / (HR[1] - HR[0]) * AX.sy + 0.05, AX.z0 + (T_ - TR[0]) / (TR[1] - TR[0]) * AX.sz, s, s, s); ccol(pts, i, miss ? "#ffffff" : y[i] ? "#ef4444" : "#22c55e"); }
    upd(pts);
    const G = 64, cw = 256 / G, a = new Float64Array(p); for (let f = 0; f < p; f++) a[f] = med[f]; const img = hc.createImageData(256, 256), pv = new Float64Array(G * G);
    for (let iz = 0; iz < G; iz++) for (let ix = 0; ix < G; ix++) { a[0] = lerp(VR[0], VR[1], (ix + 0.5) / G); a[1] = lerp(TR[0], TR[1], (iz + 0.5) / G); pv[iz * G + ix] = mdl.sv(a, 0); }
    for (let py = 0; py < 256; py++) for (let px = 0; px < 256; px++) { const ix = (px / cw) | 0, iz = (py / cw) | 0, q = pv[iz * G + ix], o = (py * 256 + px) * 4, edge = ix < G - 1 && (pv[iz * G + ix + 1] >= thr) !== (q >= thr) || iz < G - 1 && (pv[(iz + 1) * G + ix] >= thr) !== (q >= thr);
      if (edge) { img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; } else { img.data[o] = 40 + 200 * q; img.data[o + 1] = 170 - 120 * q; img.data[o + 2] = 90 - 50 * q; } img.data[o + 3] = 210; }
    hc.putImageData(img, 0, 0); htex.needsUpdate = true;
  }
  function kfold() {
    const h = hp(), K = 5, ids = shuffleI(n, rng(seed ^ 0xcf)), out = [];
    for (let k = 0; k < K; k++) { const te = ids.filter((_, j) => j % K === k), tr = ids.filter((_, j) => j % K !== k), md = train(h, tr), sc = new Float64Array(n); for (const i of te) sc[i] = md.sv(Xm, i * p);
      let e = 0; for (const i of te) if ((sc[i] >= 0.5 ? 1 : 0) !== y[i]) e++; out.push({ auc: rocOf(sc, y, te).auc, acc: 1 - e / te.length }); }
    const au = out.map((q) => q.auc), ac = out.map((q) => q.acc); cvR = { h, auc: mean(au), sd: Math.sqrt(vari(au)), acc: mean(ac), K }; rm.dirtyP = true; return cvR;
  }
  function curve() {
    const h = hp(), out = [], err = (md, S) => { let e = 0; for (const i of S) if ((md.sv(Xm, i * p) >= 0.5 ? 1 : 0) !== y[i]) e++; return e / S.length; };
    if (h.kind === "gb") { const md = train(Object.assign({}, h, { M: 200 }), tri, tei); md.stg.forEach((q) => out.push([q[0], q[2], q[4]])); crv = { x: "Бустингийн алхам M", pts: out, kind: h.kind }; }
    else if (h.kind === "rf") { for (const B of [5, 10, 20, 40, 70, 100]) { const md = train(Object.assign({}, h, { B }), tri); out.push([B, err(md, tri), err(md, tei), md.oob[md.oob.length - 1][1]]); } crv = { x: "Модны тоо B", pts: out, kind: h.kind }; }
    else if (h.kind === "tree") { for (let D = 1; D <= 12; D++) { const md = train(Object.assign({}, h, { D }), tri); out.push([D, err(md, tri), err(md, tei)]); } crv = { x: "Модны гүн", pts: out, kind: h.kind }; }
    else { for (const lam of [0, 0.1, 1, 3, 10, 30, 100]) { const md = train({ kind: "logit", lam }, tri); out.push([lam, err(md, tri), err(md, tei)]); } crv = { x: "L2 торгууль λ", pts: out, kind: h.kind }; }
    rm.dirtyW = true; return crv;
  }
  function setChart() {
    if (!ev) return; const cv = P.cv;
    if (cv === "imp") { X.chartCfg({ x: "Хувьсагч", y: "Харьцангуй ач холбогдол", type: "line", series: [{ n: "imp" }], lines: [], xr: null, yr: [0, 1], logy: false }); X.bars(FN.map((f, i) => [f.split(" ")[0], +ev.imp[i].toFixed(3), CL[i]])); return; }
    X.bars(null);
    if (cv === "fit" && crv) { X.chartCfg({ x: crv.x, y: "Ангиллын алдаа", type: "both", series: [{ n: "Сургалт", c: "#2563eb" }, { n: "Шалгалт", c: "#dc2626" }, { n: crv.kind === "rf" ? "OOB" : "", c: "#16a34a" }], lines: [], xr: null, yr: null, logy: false });
      X.plotSet(0, crv.pts.map((q) => [q[0], q[1]])); X.plotSet(1, crv.pts.map((q) => [q[0], q[2]])); X.plotSet(2, crv.kind === "rf" ? crv.pts.map((q) => [q[0], q[3]]) : []); return; }
    X.chartCfg({ x: "Хуурамч эерэг хувь (FPR)", y: "Үнэн эерэг хувь (TPR)", type: "line", series: [{ n: `${MN[mdl.h.kind].split(" (")[0]} AUC ${nf(ev.auc, 3)}`, c: "#dc2626" }, { n: `Логистик AUC ${nf(base.ev.auc, 3)}`, c: "#64748b" }, { n: "Санамсаргүй", c: "#cbd5e1" }], lines: [], xr: [0, 1], yr: [0, 1], logy: false });
    X.plotSet(0, ev.roc); X.plotSet(1, base.ev.roc); X.plotSet(2, [[0, 0], [1, 1]]);
  }
  function drawWall() {
    rm.dirtyW = false; if (!ev) return;
    W.set((c) => {
      let f = frame(c, 80, 54, 330, 200, { xr: [0, 1], yr: [0, 1], t: `ROC · AUC ${nf(ev.auc, 3)} (суурь ${nf(base.ev.auc, 3)})`, xl: "FPR", yl: "TPR" }); f.clip();
      polyl(c, [[f.sx(0), f.sy(0)], [f.sx(1), f.sy(1)]], "#475569", 1.5, [6, 5]); polyl(c, base.ev.roc.map(([a, b]) => [f.sx(a), f.sy(b)]), "#94a3b8", 2); polyl(c, ev.roc.map(([a, b]) => [f.sx(a), f.sy(b)]), "#f87171", 3.5);
      const fpr = ev.te.fp / Math.max(1, ev.te.fp + ev.te.tn), tpr = ev.rec; dot(c, f.sx(fpr), f.sy(tpr), 7, "#fde047"); f.un();
      const cx = 470, cy = 70, cs = 92, tthr = clamp(+P.thr, 0.05, 0.95); txt(c, `Будлианы матриц (шалгалт, босго ${tthr})`, cx, 36, { f: F(20, 800), c: "#f1f5f9", mw: 390 });
      const cells = [[ev.te.tn, "TN", "#14532d"], [ev.te.fp, "FP", "#7f1d1d"], [ev.te.fn, "FN", "#7f1d1d"], [ev.te.tp, "TP", "#14532d"]];
      cells.forEach(([v, nm, col], k) => { const x = cx + 120 + (k % 2) * cs, yy = cy + ((k / 2) | 0) * cs; c.fillStyle = col; c.fillRect(x, yy, cs - 6, cs - 6); txt(c, String(v), x + cs / 2 - 3, yy + 38, { a: "center", f: F(30, 800), c: "#ffffff" }); txt(c, nm, x + cs / 2 - 3, yy + 70, { a: "center", f: F(16, 700), c: "#e2e8f0" }); });
      txt(c, "Бодит 0", cx + 110, cy + 42, { a: "right", f: F(16, 700), c: "#cbd5e1" }); txt(c, "Бодит 1", cx + 110, cy + 42 + cs, { a: "right", f: F(16, 700), c: "#cbd5e1" }); txt(c, "Таамаг 0", cx + 120 + cs / 2, cy + 2 * cs + 8, { a: "center", f: F(16, 700), c: "#cbd5e1" }); txt(c, "Таамаг 1", cx + 120 + cs * 1.5, cy + 2 * cs + 8, { a: "center", f: F(16, 700), c: "#cbd5e1" });
      kv(c, [["Нарийвчлал", nf(ev.te.acc, 3)], ["Precision", nf(ev.prec, 3)], ["Recall", nf(ev.rec, 3)], ["F1", nf(ev.f1, 3)]], cx + 340, cy + 10, 200, 40, 18);
      const ix = 80, iy = 320, iw = 360; txt(c, "Хувьсагчийн ач холбогдол", ix, iy - 22, { f: F(20, 800), c: "#f1f5f9" });
      FN.forEach((nm, i) => { const yy = iy + i * 30, v = ev.imp[i]; txt(c, nm, ix, yy + 11, { f: F(16, 700), c: "#cbd5e1", mw: 170 }); c.fillStyle = CL[i]; c.fillRect(ix + 180, yy, v * (iw - 190), 22); txt(c, nf(v, 2), ix + 186 + v * (iw - 190), yy + 11, { f: F(16, 700) }); });
      if (crv) { const ys = crv.pts.flatMap((q) => q.slice(1).filter(Number.isFinite)), ym = Math.max(...ys) * 1.15 || 0.5, xs = crv.pts.map((q) => q[0]);
        f = frame(c, 560, 300, 680, 150, { xr: [Math.min(...xs), Math.max(...xs)], yr: [0, ym], t: `Хэт тохирлын муруй: сургалт (цэнхэр), шалгалт (улаан)${crv.kind === "rf" ? ", OOB (ногоон)" : ""}`, xl: crv.x }); f.clip();
        polyl(c, crv.pts.map((q) => [f.sx(q[0]), f.sy(q[1])]), "#60a5fa", 3); polyl(c, crv.pts.map((q) => [f.sx(q[0]), f.sy(q[2])]), "#f87171", 3); if (crv.kind === "rf") polyl(c, crv.pts.map((q) => [f.sx(q[0]), f.sy(q[3])]), "#4ade80", 2.5, [7, 5]); f.un(); }
      else if (mdl.t) { // модны эхний 3 түвшин
        const nd = mdl.t.nodes, draw = (k, x, yy, w, d) => { const q = nd[k]; if (!q) return; const lbl = q.f === undefined ? `P = ${nf(q.v, 2)} (n ${q.n})` : `${FN[q.f].split(" ")[0]} ≤ ${nf(q.t, 1)}`;
          if (q.f !== undefined && d < 3) { const xl = x - w / 4, xr = x + w / 4, yn = yy + 44; polyl(c, [[x, yy + 14], [xl, yn - 14]], "#475569", 2); polyl(c, [[x, yy + 14], [xr, yn - 14]], "#475569", 2); draw(q.l, xl, yn, w / 2, d + 1); draw(q.r, xr, yn, w / 2, d + 1); }
          c.fillStyle = q.f === undefined ? (q.v >= 0.5 ? "#7f1d1d" : "#14532d") : "#1e3a8a"; c.fillRect(x - w / 2 + 4, yy - 13, w - 8, 26); txt(c, lbl, x, yy, { a: "center", f: F(16, 700), c: "#f8fafc", mw: w - 12 }); };
        txt(c, "CART модны эхний түвшнүүд", 560, 278, { f: F(20, 800), c: "#f1f5f9" }); draw(0, 900, 312, 680, 0); }
      else txt(c, "«Хэт тохирлын муруй» товчоор сургалт ба шалгалтын алдааг харьцуулна", 560, 380, { f: F(18, 600), c: "#94a3b8", mw: 680 });
    });
  }
  function drawPanel() {
    rm.dirtyP = false; if (!ev) return; let prev = 0; for (const i of tri) prev += y[i];
    PN.set((c, w, h) => {
      txt(c, "УДИРДЛАГЫН САМБАР · ЗАГВАР", 30, 38, { f: F(24, 800), c: "#38bdf8" }); txt(c, MN[mdl.h.kind], 30, 74, { f: F(19, 700), c: "#fde68a", mw: w - 60 });
      const rows = [["Гиперпараметр", hpStr(mdl.h)], ["Сургалт / шалгалт (эвдрэлийн хувь)", `${tri.length} / ${tei.length} (${nf(prev / tri.length * 100, 1)} %)`], ["Нарийвчлал сургалт / шалгалт", `${nf(ev.trn.acc, 3)} / ${nf(ev.te.acc, 3)}`, ev.trn.acc - ev.te.acc > 0.08 ? "#fca5a5" : null], ["AUC (шалгалт)", nf(ev.auc, 3), "#86efac"], ["Precision / Recall / F1", `${nf(ev.prec, 2)} / ${nf(ev.rec, 2)} / ${nf(ev.f1, 2)}`]];
      if (mdl.oob) rows.push(["OOB алдаа", nf(mdl.oob[mdl.oob.length - 1][1], 3)]);
      if (mdl.b) rows.push(["β (1σ-ийн өсөлтөд, OR)", mdl.b.slice(1).map((b, f) => `${FN[f].split(" ")[0].slice(0, 6)} ${nf(Math.exp(b), 2)}`).join(" · ")]);
      if (cvR) rows.push([`${cvR.K}-fold CV AUC (±sd)`, `${nf(cvR.auc, 3)} ± ${nf(cvR.sd, 3)}`, "#fde68a"]);
      kv(c, rows, 30, 120, w - 60, Math.min(48, (h - 136) / rows.length), 18);
    });
  }
  function record() { X.row([MN[mdl.h.kind].split(" (")[0], hpStr(mdl.h), +ev.trn.acc.toFixed(3), +ev.te.acc.toFixed(3), +ev.auc.toFixed(3), +ev.prec.toFixed(3), +ev.rec.toFixed(3), +ev.f1.toFixed(3), cvR && cvR.h.kind === mdl.h.kind ? `${nf(cvR.auc, 3)} ± ${nf(cvR.sd, 3)}` : "—", mdl.oob ? +mdl.oob[mdl.oob.length - 1][1].toFixed(3) : "—"]); }
  const stepFor = () => { X.step(0); const k = mdl.h.kind; if (k === "logit") X.step(1); if (k === "tree" || k === "rf") X.step(2); if (k === "gb") X.step(3); };

  const I = {
    title: "Статистик сургалт: логистик регресс, шийдвэрийн мод, санамсаргүй ой, градиент бустинг — CV, ROC/AUC, будлианы матриц",
    goal: "Төвөөс зугтах насосны <b>чичиргээ, холхивчийн температур, ачаалал, ажилласан цаг, тосны цэвэр</b>-ээс 30 хоногт <b>эвдрэх эсэх</b>-ийг таамаглах (predictive maintenance): <b>логистик регресс</b> (IRLS), <b>CART</b> (Жини), <b>санамсаргүй ой</b> (bagging, OOB), <b>градиент бустинг</b> (2-р эрэмбийн, XGBoost-маягийн gain ба λ)-ийг сургаж; 70/30 шалгалт, <b>5-fold CV</b>, <b>ROC/AUC</b>, <b>будлианы матриц</b>, precision/recall-ын босго, <b>хувьсагчийн ач холбогдол</b>, <b>хэт тохирлын муруй</b>-гаар харьцуулах.",
    kit: ["200–800 насосны мэдрэгчийн өгөгдөл, 5 хувьсагч, seed-тэй (харилцан нөлөөтэй шугаман бус эрсдэл)", "3D хувьсагчийн орон зай: чичиргээ × T × цаг; шалгалтын буруу ангилсан цэг (цагаан)", "Шалнын шийдвэрийн гадаргуу P(эвдрэл) ба босгын шугам", "Насос, пьезо акселерометр, өгөгдөл цуглуулагч (DAQ)", "Графикийн хана: ROC, будлианы матриц, ач холбогдол, модны бүтэц / хэт тохирол"],
    theory: "<p><b>Логистик регресс:</b> P(y = 1|x) = σ(β₀ + βᵀz), z — стандартчилсан; IRLS (Ньютон): β ← β + (XᵀWX + λI)<sup>−1</sup>(Xᵀ(y − p) − λβ), W = diag(p(1 − p)); e<sup>β</sup> — 1σ өсөлтөд харьцааны магадлал (OR). <b>CART:</b> хуваалт бүрт Жинийн бохирдол G = 2p(1 − p)-ийн бууралт n·G − n<sub>L</sub>G<sub>L</sub> − n<sub>R</sub>G<sub>R</sub>-г максимумчилна; ач холбогдол — нийлбэр бууралт.</p>" +
      "<p><b>Санамсаргүй ой:</b> B ширхэг bootstrap түүвэр дээр mtry = 2 санамсаргүй хувьсагчаар ургуулсан модны дундаж; түүвэрт ороогүй (OOB, ≈ 36.8 %) ажиглалтаар алдааг үнэлнэ. <b>Градиент бустинг</b> (логистик алдагдал): g = p − y, h = p(1 − p); навчны жин w* = −G/(H + λ), хуваалтын gain = ½[G²<sub>L</sub>/(H<sub>L</sub> + λ) + G²<sub>R</sub>/(H<sub>R</sub> + λ) − G²/(H + λ)]; F ← F + η·f<sub>m</sub>(x).</p>" +
      "<p><b>Үнэлгээ:</b> TPR = TP/(TP + FN) (recall), FPR = FP/(FP + TN), precision = TP/(TP + FP), F1 = 2PR/(P + R); ROC — босгыг гүйлгэх муруй, AUC = P(ŝ<sub>1</sub> &gt; ŝ<sub>0</sub>) (Манн–Уитни). k-fold CV — өгөгдлийг k хэсэгт хувааж ээлжлэн шалгана. Сургалтын алдаа буурч шалгалтынх өсвөл хэт тохирол. Нэр томьёо ба амьдралын мөчлөг — ISO/IEC 22989, ISO/IEC 23053; чичиргээний бүс — ISO 10816-3 (ISO 20816-3).</p>",
    safety: "Өгөгдөл seed-тэй загварчилсан. Бодит засвар үйлчилгээнд загварын таамгийг мэргэжлийн оношилгоогоор (спектр, тосны шинжилгээ) баталгаажуулж, ажиллаж буй насосны мэдрэгч суурилуулахдаа эргэлддэг хэсэгт хамгаалалт ба LOTO (түгжих, шошголох) журмыг мөрдөнө. Эвдрэлийг алгасах (FN) зардал өндөр тул босгыг recall-д тааруулна.",
    steps: ["Өгөгдлийг 3D-д ажиглаж 70/30 сургалт/шалгалтад хуваана", "Логистик регрессийг суурь загвар болгон сургана", "Шийдвэрийн мод ба санамсаргүй ойг (OOB) сургана", "Градиент бустингийг сургаж ROC/AUC, будлианы матрицаар харьцуулна", "k-fold CV ба хэт тохирлын муруйгаар нарийн төвөгтэй байдлыг сонгоно", "Хувьсагчийн ач холбогдол ба босгыг (precision/recall) тайлбарлаж дүгнэнэ"],
    params: [
      { k: "mdl", n: "Загвар", opts: [["logit", "Логистик регресс"], ["tree", "Шийдвэрийн мод (CART)"], ["rf", "Санамсаргүй ой"], ["gb", "Градиент бустинг"]], v: "gb" },
      { k: "dep", n: "Модны гүн (бустингд ≤ 6)", min: 1, max: 12, step: 1, v: 3 },
      { k: "B", n: "Ойн модны тоо B", min: 5, max: 100, step: 5, v: 40 },
      { k: "M", n: "Бустингийн алхам M", min: 5, max: 200, step: 5, v: 80 },
      { k: "eta", n: "Сурах хурд η", min: 0.02, max: 0.5, step: 0.01, v: 0.1 },
      { k: "lam", n: "Регуляризаци λ (L2)", min: 0, max: 10, step: 0.1, v: 1 },
      { k: "thr", n: "Ангиллын босго", min: 0.05, max: 0.95, step: 0.01, v: 0.5 },
      { k: "n", n: "Насосны тоо n", min: 200, max: 800, step: 50, v: 400 },
      { k: "nz", n: "Шошгоны шуугиан", min: 0, max: 0.3, step: 0.01, v: 0.03 },
      { k: "cv", n: "График", opts: [["roc", "ROC муруй"], ["imp", "Хувьсагчийн ач холбогдол"], ["fit", "Хэт тохирлын муруй"]], v: "roc" },
    ],
    actions: [{ k: "train", n: "Сургаж үнэлэх", pri: true, icon: "play" }, { k: "cv", n: "5-fold CV", icon: "check" }, { k: "curve", n: "Хэт тохирлын муруй", icon: "board" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "FPR", y: "TPR", type: "line", series: [{ n: "Загвар" }, { n: "Суурь" }] },
    cols: ["Загвар", "Гиперпараметр", "Нарийвчлал (сургалт)", "Нарийвчлал (шалгалт)", "AUC", "Precision", "Recall", "F1", "CV AUC (±sd)", "OOB алдаа"],
    view: { pos: [0.4, 8.2, 13.4], target: [-0.8, 1.3, -0.2] },
    reset() { seed = newSeed(); base = null; gen(); run(); setChart(); X.result(null); },
    onParam(key) {
      if (key === "cv") { if (P.cv === "imp") X.step(5); if (P.cv === "fit" && !crv) { curve(); X.step(4); } setChart(); return; }
      if (key === "thr") { ev = evalM(mdl, clamp(+P.thr, 0.05, 0.95)); draw3D(); setChart(); rm.dirtyW = rm.dirtyP = true; X.step(5); return; }
      if (key === "n" || key === "nz") { gen(); base = null; }
      crv = null; run(); setChart();
    },
    onAction(key) {
      if (key === "train") { run(); setChart(); record(); stepFor();
        X.result(`<b>${MN[mdl.h.kind]}</b> (${hpStr(mdl.h)}): шалгалтын нарийвчлал ${nf(ev.te.acc, 3)} (сургалт ${nf(ev.trn.acc, 3)}), AUC ${nf(ev.auc, 3)} (логистик суурь ${nf(base.ev.auc, 3)}), precision ${nf(ev.prec, 3)}, recall ${nf(ev.rec, 3)}, F1 ${nf(ev.f1, 3)}. Хамгийн чухал хувьсагч — ${FN[ev.imp.indexOf(Math.max(...ev.imp))]}.${ev.trn.acc - ev.te.acc > 0.08 ? " Сургалт ба шалгалтын зөрүү их — хэт тохирол." : ""}${mdl.oob ? ` OOB алдаа ${nf(mdl.oob[mdl.oob.length - 1][1], 3)}.` : ""}`); }
      else if (key === "cv") { const t0 = performance.now(), o = kfold(); X.step(4); record();
        X.result(`<b>${o.K}-fold CV</b> (${MN[o.h.kind]}, ${hpStr(o.h)}): AUC ${nf(o.auc, 3)} ± ${nf(o.sd, 3)}, нарийвчлал ${nf(o.acc, 3)} (${nf(performance.now() - t0, 0)} мс). CV нь нэг удаагийн 70/30 хуваалтаас тогтвортой үнэлгээ өгнө.`); }
      else if (key === "curve") { const o = curve(); X.setParam("cv", "fit"); setChart(); X.step(4); const bi = o.pts.reduce((b, q) => (q[2] < b[2] ? q : b));
        X.result(`<b>Хэт тохирлын муруй</b> (${o.x}): шалгалтын алдаа хамгийн бага нь ${o.x.toLowerCase()} = ${bi[0]} үед ${nf(bi[2], 3)} (сургалт ${nf(bi[1], 3)}). ${o.kind === "tree" ? "Гүн нэмэгдэхэд сургалтын алдаа 0 руу буурч шалгалтынх өснө." : o.kind === "gb" ? "η бага бол олон алхам хэрэгтэй; хэт олон алхам шалгалтын алдааг өсгөнө." : o.kind === "rf" ? "Ой модны тоо өсөхөд тогтворжино (bagging хэт тохирлыг бууруулна)." : "λ өсөхөд коэффициент агшиж, хэлбэлзэл буурна."}`); }
      else if (key === "new") { seed = newSeed(); base = null; gen(); run(); setChart(); X.result(null); }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); if ((rm.dirtyW || rm.dirtyP) && g8(dt)) { if (rm.dirtyW) drawWall(); if (rm.dirtyP) drawPanel(); } },
    read() { if (!ev) return []; return [["Загвар", MN[mdl.h.kind].split(" (")[0]], ["Нарийвчлал (шалгалт)", nf(ev.te.acc, 3)], ["AUC", nf(ev.auc, 3)], ["Recall", nf(ev.rec, 3)], ["CV AUC", cvR ? nf(cvR.auc, 3) : "—"]]; },
    busy: () => false,
    snap: () => ({ seed, cv: !!cvR, cr: !!crv }),
    load(S) { if (!S) return; const ns = seedOf(S.seed, seed); if (ns !== seed) { seed = ns; base = null; gen(); run(); } if (S.cv && !cvR) kfold(); if (S.cr && !crv) curve(); setChart(); rm.dirtyW = rm.dirtyP = true; },
    dispose() { ptr.off(); },
  };
  return I;
};

/* ======================= samp — түүврийн арга: SRS, давхаргат, кластер, системтэй; 3D хот ======================= */
M.samp = (X) => {
  const P = X.p, g8 = gate(8), g15 = gate(15), NBk = 48, MH = 50, N = NBk * MH, SHB = [0, 8, 18, 32, 48], NA = 18 * MH, RR = 1000;
  const SN = ["H1 Төвийн орон сууц", "H2 Шинэ хороолол", "H3 Гэр хороолол (төв)", "H4 Гэр хороолол (зах)"], SCc = ["#94a3b8", "#a5b4fc", "#d6b98c", "#c2a378"];
  const MUH = [180, 220, 310, 360], SDH = [40, 50, 80, 110], PH = [0.03, 0.12, 0.75, 0.6];
  const DN = { srs: "Энгийн санамсаргүй (SRS)", strp: "Давхаргат — пропорциональ", strn: "Давхаргат — Нейман", clu: "Кластер (хороолол, нэг шатлал)", sys: "Системтэй (алхам k)" };
  const rm = room(X, { wtag: "Графикийн хана: түүврийн тархалт, дизайны харьцуулалт, түүврийн хэмжээ, хуваарилалт" }), W = rm.wall, PN = rm.panel;
  const stOf = (b) => (b < 8 ? 0 : b < 18 ? 1 : b < 32 ? 2 : 3), bx = (b) => -7.0 + ((b / 6) | 0) * 0.98, bz = (b) => -1.45 + (b % 6) * 0.84;
  X.add(X.box(8.0, 0.03, 5.2, "#374151", { r: 0.9 }), -3.57, 0, 0.65);
  const tiles = imesh(X, boxG(0.86, 0.025, 0.74), own(X, "#ffffff", { r: 0.8 }), NBk); for (let b = 0; b < NBk; b++) { put(tiles, b, bx(b), 0.03, bz(b)); ccol(tiles, b, SCc[stOf(b)]); } upd(tiles);
  const apt = imesh(X, boxG(0.115, 0.085, 0.2), own(X, "#ffffff", { r: 0.6 }), NA), gG = new T.CylinderGeometry(0.018, 0.034, 0.06, 7); gG.translate(0, 0.03, 0);
  const ger = imesh(X, gG, own(X, "#ffffff", { r: 0.7 }), N - NA), route = pline(X, 601, "#facc15", { op: 0.8 });
  const hpos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const b = (i / MH) | 0, k = i % MH, cx = bx(b), cz = bz(b); let x, y, z;
    if (i < NA) { const bl = (k / 25) | 0, j = k % 25; x = cx + ((j % 5) - 2) * 0.13; y = 0.04 + ((j / 5) | 0) * 0.09; z = cz + (bl ? 0.17 : -0.17); put(apt, i, x, y, z); }
    else { x = cx + ((k % 10) - 4.5) * 0.078; y = 0.04; z = cz + (((k / 10) | 0) - 2) * 0.13; put(ger, i - NA, x, y, z); }
    hpos.set([x, y + 0.08, z], i * 3); }
  upd(apt); upd(ger);
  X.tag(tiles, "Хороолол (кластер, 50 өрх): өнгө — давхарга H1–H4"); X.tag(apt, "Орон сууцны өрх (H1, H2): шар — түүвэрт орж хариулсан, улаан — хариу өгөөгүй"); X.tag(ger, "Гэр хорооллын өрх (H3, H4): шар — түүвэрт орж хариулсан, улаан — хариу өгөөгүй");
  SN.forEach((s, h) => X.label(s.split(" ")[0], [bx(SHB[h] + 1) + (h === 0 ? -0.2 : 0.3), 0.6, -2.0]));
  // судлаачийн таблет (CAPI) — хээрийн ажлын төлөв
  const tab = X.screen(1.6, 1.0, { px: 512, bg: "#0b1220" }); tab.mesh.position.set(1.6, 1.1, 1.4); tab.mesh.rotation.y = -0.35; X.g.add(tab.mesh); X.add(X.cyl(0.04, 0.05, 0.6, "#475569", { m: 0.6 }), 1.6, 0, 1.35); X.tag(tab.mesh, "Судлаачийн таблет (CAPI): хээрийн ажлын явц");
  tab.set((c, w) => { txt(c, "CAPI · ХЭЭРИЙН АЖИЛ", 18, 26, { f: F(22, 800), c: "#38bdf8" }); txt(c, "Түүвэр аваагүй", 18, 90, { f: F(22, 700), c: "#94a3b8", mw: w - 36 }); txt(c, "«Түүвэр авах» товчийг дарна уу", 18, 130, { f: F(18, 600), c: "#64748b", mw: w - 36 }); });

  let seed = 1, y = null, bn = null, rp = null, pop = null, smp = null, mc = null, cmp = null, rv = 0, perm = new Int32Array(N), bperm = new Int32Array(NBk);
  const stB = new Uint8Array(N), csB = new Uint8Array(NBk);
  const vk = () => (P.v === "p" ? "p" : "y"), cfz = () => zInv(1 - (1 - +pick(P.conf, ["0.9", "0.95", "0.99"], "0.95")) / 2);
  function gen() {
    const r = rng(seed), rho = clamp(+P.icc, 0, 0.4), per = !!P.per, nr = clamp(+P.nr, 0, 0.5); y = new Float64Array(N); bn = new Uint8Array(N); rp = new Float64Array(N);
    for (let b = 0; b < NBk; b++) { const h = stOf(b), u = r.g(); for (let k = 0; k < MH; k++) { const i = b * MH + k, e = r.g(); let v = MUH[h] + SDH[h] * (Math.sqrt(rho) * u + Math.sqrt(1 - rho) * e); if (per && k % 10 === 0) v *= 1.45; y[i] = Math.max(40, v);
      const lz = Math.log(PH[h] / (1 - PH[h])) + 2.4 * Math.sqrt(rho) * u + 0.5 * e; bn[i] = r() < sigm(lz) ? 1 : 0;
      rp[i] = clamp(1 - nr * (h < 2 ? 1.5 : 0.7) * (1 + 0.6 * (y[i] - MUH[h]) / SDH[h]), 0.05, 1); } }
    popStats(); smp = mc = cmp = null; for (let i = 0; i < N; i++) perm[i] = i; for (let b = 0; b < NBk; b++) bperm[b] = b;
  }
  const val = (i) => (vk() === "p" ? bn[i] : y[i]);
  function popStats() {
    const v = Float64Array.from({ length: N }, (_, i) => val(i)), Ym = mean(v), S2 = vari(v, Ym), Nh = [], Sh = [], Yh = [];
    for (let h = 0; h < 4; h++) { const a = v.subarray(SHB[h] * MH, SHB[h + 1] * MH), m = mean(a); Nh.push(a.length); Yh.push(m); Sh.push(Math.sqrt(vari(a, m))); }
    const bm = Array.from({ length: NBk }, (_, b) => mean(v.subarray(b * MH, (b + 1) * MH))), Sb2 = vari(bm); let sw = 0; for (let b = 0; b < NBk; b++) for (let k = 0; k < MH; k++) sw += (v[b * MH + k] - bm[b]) ** 2;
    const icc = (Sb2 - sw / (N - NBk) / MH) / (Sb2 + (MH - 1) / MH * sw / (N - NBk));
    pop = { Ym, S2, Nh, Sh, Yh, Sb2, icc };
  }
  const nOf = () => clamp(+P.n | 0, 30, 600);
  function alloc(n, ney) { const w = pop.Nh.map((Nh, h) => (ney ? Nh * Math.max(1e-9, pop.Sh[h]) : Nh)), s = w.reduce((a, b) => a + b, 0); let nh = w.map((v, h) => clamp(Math.round(n * v / s), 2, pop.Nh[h])); let d = n - nh.reduce((a, b) => a + b, 0);
    for (let g = 0; d !== 0 && g < 100; g++) { const h = g % 4; if (d > 0 && nh[h] < pop.Nh[h]) { nh[h]++; d--; } else if (d < 0 && nh[h] > 2) { nh[h]--; d++; } } return nh; }
  // онолын дисперс (популяцийн утгаар)
  function Vth(des, n) {
    const Vs = (1 - n / N) * pop.S2 / n; if (des === "srs" || des === "sys") return Vs;
    if (des === "clu") { const m = Math.max(2, Math.round(n / MH)); return (1 - m / NBk) * pop.Sb2 / m; }
    const nh = alloc(n, des === "strn"); let v = 0; for (let h = 0; h < 4; h++) { const Wh = pop.Nh[h] / N; v += Wh * Wh * (1 - nh[h] / pop.Nh[h]) * pop.Sh[h] ** 2 / nh[h]; } return v;
  }
  const pshuf = (a, lo, hi, k, r) => { for (let i = 0; i < k; i++) { const j = lo + i + ((r() * (hi - lo - i)) | 0), t = a[lo + i]; a[lo + i] = a[j]; a[j] = t; } };
  const idPerm = () => { for (let i = 0; i < N; i++) perm[i] = i; for (let b = 0; b < NBk; b++) bperm[b] = b; };
  function draw(des, n, r) {
    const sel = [];
    if (des === "srs") { pshuf(perm, 0, N, n, r); for (let i = 0; i < n; i++) sel.push(perm[i]); }
    else if (des === "strp" || des === "strn") { const nh = alloc(n, des === "strn"); for (let h = 0; h < 4; h++) { const lo = SHB[h] * MH, hi = SHB[h + 1] * MH; pshuf(perm, lo, hi, nh[h], r); for (let i = 0; i < nh[h]; i++) sel.push(perm[lo + i]); } }
    else if (des === "clu") { const m = Math.max(2, Math.round(n / MH)); pshuf(bperm, 0, NBk, m, r); for (let j = 0; j < m; j++) for (let k = 0; k < MH; k++) sel.push(bperm[j] * MH + k); }
    else { const k = N / n, r0 = r() * k; for (let j = 0; j < n; j++) sel.push(Math.min(N - 1, Math.floor(r0 + j * k))); }
    return sel;
  }
  function estimate(des, sel, rr) {
    const resp = new Uint8Array(sel.length); for (let j = 0; j < sel.length; j++) resp[j] = rr() < rp[sel[j]] ? 1 : 0; const n = sel.length; let est, V;
    const all = []; sel.forEach((i, j) => { if (resp[j]) all.push(val(i)); }); const s2a = all.length > 1 ? vari(all) : 0;
    if (des === "strp" || des === "strn") { est = 0; V = 0; for (let h = 0; h < 4; h++) { const lo = SHB[h] * MH, hi = SHB[h + 1] * MH, a = [], Wh = pop.Nh[h] / N; let nh = 0; sel.forEach((i, j) => { if (i >= lo && i < hi) { nh++; if (resp[j]) a.push(val(i)); } });
      const m = a.length ? mean(a) : pop.Yh[h]; est += Wh * m; if (a.length > 1) V += Wh * Wh * (1 - nh / pop.Nh[h]) * vari(a, m) / a.length; } }
    else if (des === "clu") { const bm = []; for (let j = 0; j < n; j += MH) { const a = []; for (let k = 0; k < MH; k++) if (resp[j + k]) a.push(val(sel[j + k])); if (a.length) bm.push(mean(a)); } const m = bm.length; est = m ? mean(bm) : NaN; V = m > 1 ? (1 - m / NBk) * vari(bm) / m : NaN; }
    else { est = all.length ? mean(all) : NaN; V = (1 - n / N) * s2a / Math.max(1, all.length); }
    return { est, se: Math.sqrt(Math.max(0, V)), nr: all.length, n, resp, deff: V / Math.max(1e-300, (1 - n / N) * s2a / Math.max(1, all.length)) };
  }
  function sample() {
    idPerm(); const des = pick(P.des, Object.keys(DN), "srs"), n = nOf(), r = rng((seed ^ 0xabc) + (sample.k = (sample.k || 0) + 1) * 7919), sel = draw(des, n, r), e = estimate(des, sel, r), z = cfz();
    let L = 0; const ord = sel.map((i, j) => [i, j]).sort((a, b) => a[0] - b[0]); for (let j = 1; j < ord.length; j++) { const a = ord[j - 1][0] * 3, b = ord[j][0] * 3; L += Math.hypot(hpos[b] - hpos[a], hpos[b + 2] - hpos[a + 2]); }
    smp = { des, n, sel, ...e, ci: [e.est - z * e.se, e.est + z * e.se], ord: ord.map((q) => q[0]), km: L * 0.25, k: sample.k }; rv = 0; paint(0);
    const pts = smp.ord.slice(0, 600).map((i) => [hpos[i * 3], 0.32, hpos[i * 3 + 2]]); route.set(pts); rm.dirtyW = rm.dirtyP = true; return smp;
  }
  function paint(m) {
    const st = stB; st.fill(0); if (smp) for (let j = 0; j < Math.min(m, smp.sel.length); j++) st[smp.sel[j]] = smp.resp[j] ? 1 : 2;
    const vmax = vk() === "p" ? 1 : 520;
    for (let i = 0; i < N; i++) { const css = st[i] === 1 ? "#facc15" : st[i] === 2 ? "#ef4444" : P.show === "val" ? heat(val(i) / vmax) : SCc[stOf((i / MH) | 0)]; if (i < NA) ccol(apt, i, css); else ccol(ger, i - NA, css); }
    upd(apt); upd(ger);
    csB.fill(0); if (smp && smp.des === "clu") for (let j = 0; j < Math.min(m, smp.sel.length); j += MH) csB[(smp.sel[j] / MH) | 0] = 1;
    for (let b = 0; b < NBk; b++) ccol(tiles, b, csB[b] ? "#fde047" : SCc[stOf(b)]); upd(tiles);
  }
  function runMC(des, R, seedX) {
    idPerm(); const n = nOf(), r = rng(seed ^ seedX), z = cfz(), T_ = pop.Ym, est = []; let cov = 0;
    for (let k = 0; k < R; k++) { const e = estimate(des, draw(des, n, r), r); if (!Number.isFinite(e.est)) continue; est.push(e.est); if (Math.abs(e.est - T_) <= z * e.se) cov++; }
    const m = mean(est), v = vari(est, m), Vs = (1 - n / N) * pop.S2 / n; return { des, n, est, bias: m - T_, rmse: Math.sqrt(v + (m - T_) ** 2), se: Math.sqrt(v), cov: cov / est.length, deff: v / Vs, Vth: Vth(des, n) };
  }
  const reqN = () => { const z = cfz(), e = clamp(+P.e, 1, 10) / 100, eA = vk() === "p" ? e : e * pop.Ym, S2 = vk() === "p" ? 0.25 : pop.S2, n0 = z * z * S2 / (eA * eA), n1 = n0 / (1 + (n0 - 1) / N), des = pick(P.des, Object.keys(DN), "srs"), df = Vth(des, 300) / Vth("srs", 300); return { n0, n1, df, nd: Math.min(N, n1 * df), eA }; };
  const fmtV = (v) => (vk() === "p" ? `${nf(v * 100, 1)} %` : `${nf(v, 1)} мян.₮`);
  function setChart() {
    const cv = P.cv;
    if (cv === "ss") { const z = cfz(), des = pick(P.des, Object.keys(DN), "srs"); X.bars(null); X.chartCfg({ x: "Түүврийн хэмжээ n", y: vk() === "p" ? "Алдааны хязгаар e, %-ийн нэгж" : "Алдааны хязгаар e, мян.₮", type: "line", series: [{ n: "SRS", c: "#2563eb" }, { n: DN[des].split(" (")[0], c: "#dc2626" }], lines: [{ y: (vk() === "p" ? 100 : 1) * reqN().eA, n: "зорилт", c: "#16a34a" }], xr: [30, 600], yr: null, logy: false });
      const sc = vk() === "p" ? 100 : 1, g = (d) => Array.from({ length: 58 }, (_, j) => { const n = 30 + j * 10; return [n, sc * z * Math.sqrt(Vth(d, n))]; }); X.plotSet(0, g("srs")); X.plotSet(1, g(des)); return; }
    if (cv === "cmp" && cmp) { X.chartCfg({ x: "Дизайн", y: vk() === "p" ? "RMSE, %-ийн нэгж" : "RMSE, мян.₮", type: "line", series: [{ n: "RMSE" }], lines: [], xr: null, yr: null, logy: false }); X.bars(cmp.map((q, i) => [q.des.toUpperCase(), +((vk() === "p" ? 100 : 1) * q.rmse).toFixed(3), CL[i]])); return; }
    X.bars(null); const sc = vk() === "p" ? 100 : 1;
    X.chartCfg({ x: vk() === "p" ? "Үнэлгээ p̂, %" : "Үнэлгээ ȳ, мян.₮", y: "Харьцангуй давтамж", type: "both", series: [{ n: "Давтан түүвэр", c: "#2563eb" }, { n: "N(Y, V_дизайн)", c: "#dc2626" }], lines: [{ x: sc * pop.Ym, n: "Үнэн", c: "#16a34a" }].concat(smp ? [{ x: sc * smp.est, n: "Энэ түүвэр", c: "#f59e0b" }] : []), xr: null, yr: null, logy: false });
    if (mc) { const h = histo(mc.est, 30); X.plotSet(0, h.map(([x, f]) => [sc * x, f])); const sd = Math.sqrt(mc.Vth), bw = h.length > 1 ? h[1][0] - h[0][0] : 1; X.plotSet(1, Array.from({ length: 61 }, (_, j) => { const x = h[0][0] + (h[h.length - 1][0] - h[0][0]) * j / 60; return [sc * x, phi((x - pop.Ym) / sd) / sd * bw]; })); } else { X.plotSet(0, []); X.plotSet(1, []); }
  }
  function histo(a, nb) { let lo = Infinity, hi = -Infinity; for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; } const w = (hi - lo) / nb || 1, c = new Float64Array(nb); for (const v of a) c[Math.min(nb - 1, Math.floor((v - lo) / w))]++; return Array.from(c, (v, j) => [lo + (j + 0.5) * w, v / a.length]); }
  function drawWall() {
    rm.dirtyW = false; if (!pop) return; const sc = vk() === "p" ? 100 : 1, un = vk() === "p" ? "%" : "мян.₮";
    W.set((c) => {
      if (mc) { const h = histo(mc.est, 30), ym = Math.max(...h.map((q) => q[1])) * 1.2, x0 = h[0][0] - (h[1][0] - h[0][0]), x1 = h[h.length - 1][0] + (h[1][0] - h[0][0]);
        const f = frame(c, 80, 54, 540, 180, { xr: [sc * Math.min(x0, pop.Ym), sc * Math.max(x1, pop.Ym)], yr: [0, ym], t: `${DN[mc.des]}: ${RR} давтан түүврийн тархалт`, xl: un }); f.clip(); const bw = (f.sx(sc * h[1][0]) - f.sx(sc * h[0][0])) * 0.85;
        h.forEach(([x, v]) => { c.fillStyle = "rgba(96,165,250,.8)"; c.fillRect(f.sx(sc * x) - bw / 2, f.sy(v), bw, f.sy(0) - f.sy(v)); }); polyl(c, [[f.sx(sc * pop.Ym), f.y], [f.sx(sc * pop.Ym), f.y + f.h]], "#22c55e", 3); polyl(c, [[f.sx(sc * (pop.Ym + mc.bias)), f.y], [f.sx(sc * (pop.Ym + mc.bias)), f.y + f.h]], "#f59e0b", 2.5, [7, 5]); f.un();
        txt(c, `хазайлт ${nf(sc * mc.bias, 2)} · RMSE ${nf(sc * mc.rmse, 2)} · CI хамралт ${nf(mc.cov * 100, 1)} % · deff ${nf(mc.deff, 2)}`, 80, 262, { f: F(18, 700), c: Math.abs(mc.bias) > 2 * mc.se / Math.sqrt(RR) * 3 ? "#fca5a5" : "#86efac", mw: 560 }); }
      else txt(c, "«1000 давтан түүвэр» товчоор түүврийн тархалт, хазайлт, RMSE-г гаргана", 80, 140, { f: F(18, 600), c: "#94a3b8", mw: 560 });
      if (cmp) { const ym = Math.max(...cmp.map((q) => q.rmse)) * 1.2 * sc, f = frame(c, 740, 54, 500, 180, { xr: [0, 5], yr: [0, ym], t: "Дизайны RMSE (400 давталт) ба deff", noX: true }); f.clip();
        cmp.forEach((q, i) => { c.fillStyle = CL[i]; c.fillRect(f.sx(i + 0.2), f.sy(sc * q.rmse), f.sx(0.6) - f.sx(0), f.sy(0) - f.sy(sc * q.rmse)); }); f.un();
        cmp.forEach((q, i) => { txt(c, q.des.toUpperCase(), f.sx(i + 0.5), 250, { a: "center", f: F(16, 800), c: CL[i] }); txt(c, `deff ${nf(q.deff, 2)}`, f.sx(i + 0.5), 270, { a: "center", f: F(16, 600), c: "#cbd5e1" }); }); }
      else txt(c, "«Дизайнуудыг харьцуулах» — 5 дизайны RMSE ба deff", 740, 140, { f: F(18, 600), c: "#94a3b8", mw: 500 });
      const z = cfz(), des = pick(P.des, Object.keys(DN), "srs"), rq = reqN(), em = sc * z * Math.sqrt(Vth("srs", 30)) * 1.05, f2 = frame(c, 80, 320, 540, 140, { xr: [30, 600], yr: [0, em], t: `Алдааны хязгаар e(n), ${(+P.conf * 100).toFixed(0)} %: SRS (цэнхэр), ${des.toUpperCase()} (улаан)`, xl: "n" });
      f2.clip(); polyl(c, Array.from({ length: 58 }, (_, j) => { const n = 30 + j * 10; return [f2.sx(n), f2.sy(sc * z * Math.sqrt(Vth("srs", n)))]; }), "#60a5fa", 3); polyl(c, Array.from({ length: 58 }, (_, j) => { const n = 30 + j * 10; return [f2.sx(n), f2.sy(sc * z * Math.sqrt(Vth(des, n)))]; }), "#f87171", 3);
      polyl(c, [[f2.x, f2.sy(sc * rq.eA)], [f2.x + f2.w, f2.sy(sc * rq.eA)]], "#22c55e", 2, [6, 5]); f2.un();
      const tx = 740; txt(c, "Давхаргын хуваарилалт (n = " + nOf() + ")", tx, 300, { f: F(20, 800), c: "#f1f5f9" }); ["Давхарга", "N_h", "S_h", "Проп.", "Нейман"].forEach((s, i) => txt(c, s, i ? tx + 210 + (i - 1) * 75 : tx, 330, { a: i ? "right" : "left", f: F(16, 800), c: "#93c5fd" }));
      const np = alloc(nOf(), false), nn = alloc(nOf(), true); for (let h = 0; h < 4; h++) { const yy = 360 + h * 28; txt(c, SN[h].slice(0, 18), tx, yy, { f: F(16, 700), c: SCc[h], mw: 150 }); [pop.Nh[h], nf(sc * pop.Sh[h], 1), np[h], nn[h]].forEach((v, i) => txt(c, String(v), tx + 210 + i * 75, yy, { a: "right", f: F(16, 700) })); }
    });
  }
  function drawPanel() {
    rm.dirtyP = false; if (!pop) return; const sc = vk() === "p" ? 100 : 1, rq = reqN();
    PN.set((c, w, h) => {
      txt(c, "УДИРДЛАГЫН САМБАР · СУДАЛГААНЫ ДИЗАЙН", 30, 38, { f: F(24, 800), c: "#38bdf8" }); txt(c, `${vk() === "p" ? "Сайжруулсан түлш хэрэглэгч өрхийн хувь" : "Өвлийн сарын түлш, эрчим хүчний зардал"} · N = ${N}`, 30, 74, { f: F(18, 700), c: "#fde68a", mw: w - 60 });
      const rows = [["Популяцийн үнэн утга", fmtV(pop.Ym)], ["ICC (хорооллын доторх)", nf(pop.icc, 3)]];
      if (smp) rows.push(["Дизайн / n (хариулсан)", `${smp.des.toUpperCase()} / ${smp.n} (${smp.nr})`], ["Үнэлгээ ± SE", `${fmtV(smp.est)} ± ${nf(sc * smp.se, 2)}`], [`${(+P.conf * 100).toFixed(0)} % CI`, `[${nf(sc * smp.ci[0], 1)}; ${nf(sc * smp.ci[1], 1)}]`, smp.ci[0] <= pop.Ym && pop.Ym <= smp.ci[1] ? "#86efac" : "#fca5a5"], ["deff (үнэлсэн)", nf(smp.deff, 2)], ["Хээрийн замын урт", `≈ ${nf(smp.km, 1)} км`]);
      rows.push([`n₀ = z²S²/e² → FPC → ×deff`, `${Math.ceil(rq.n0)} → ${Math.ceil(rq.n1)} → ${Math.ceil(rq.nd)}`, "#fde68a"]);
      kv(c, rows, 30, 120, w - 60, Math.min(44, (h - 136) / rows.length), 18);
    });
    if (smp) tab.set((c, w, h) => { txt(c, "CAPI · ХЭЭРИЙН АЖИЛ", 18, 26, { f: F(22, 800), c: "#38bdf8" }); kv(c, [["Сонгосон өрх", String(smp.n)], ["Ярилцлага", `${Math.min(smp.n, Math.round(rv))}`], ["Хариу өгсөн", `${nf(smp.nr / smp.n * 100, 0)} %`], ["Зам", `${nf(smp.km, 1)} км`]], 18, 70, w - 36, 42, 20); });
  }
  function rowOf(q, extra) { const sc = vk() === "p" ? 100 : 1; return [DN[q.des], q.n, smp && q === smp ? +(sc * q.est).toFixed(2) : "—", smp && q === smp ? +(sc * q.se).toFixed(3) : +(sc * Math.sqrt(q.Vth || 0)).toFixed(3), smp && q === smp ? `[${nf(sc * q.ci[0], 1)}; ${nf(sc * q.ci[1], 1)}]` : "—", +(sc * pop.Ym).toFixed(2), +q.deff.toFixed(2), extra ? +(sc * extra.bias).toFixed(3) : "—", extra ? +(sc * extra.rmse).toFixed(3) : "—", extra ? `${nf(extra.cov * 100, 1)} %` : "—"]; }
  const dstep = (d) => X.step(d === "srs" ? 1 : d === "strp" || d === "strn" ? 2 : 3);

  const I = {
    title: "Түүврийн арга ба судалгааны дизайн: SRS, давхаргат (пропорциональ, Нейман), кластер, системтэй — deff, алдааны хязгаар, хазайлт",
    goal: "2400 өрхтэй <b>3D хотод</b> (4 давхарга, 48 хороолол-кластер) өвлийн түлш, эрчим хүчний зардал эсвэл сайжруулсан түлш хэрэглэгчийн хувийг үнэлэх судалгааг төлөвлөх: <b>n = z²p(1 − p)/e²</b>, FPC ба <b>дизайны эффект</b>; <b>энгийн санамсаргүй, давхаргат (пропорциональ ба Нейманы хуваарилалт), кластер, системтэй</b> түүвэр авч үнэлгээ, SE, CI-г тооцох; <b>1000 давтан түүврээр</b> хазайлт, RMSE, CI-ийн хамралтыг харьцуулах; хорооллын ICC, үечилсэн дараалал, <b>хариу өгөөгүйн</b> хазайлтыг шинжлэх.",
    kit: ["3D хот: 4 давхарга (орон сууц, гэр хороолол), 48 хороолол × 50 өрх", "Хүн амын жагсаалт (түүврийн хүрээ), өрхийн зардал ба түлшний төрөл (seed-тэй)", "Судлаачийн таблет (CAPI), хээрийн замын урт", "Графикийн хана: түүврийн тархалт, дизайны RMSE, e(n) муруй, хуваарилалтын хүснэгт", "Удирдлагын самбар: үнэлгээ ± SE, CI, deff, шаардлагатай n"],
    theory: "<p><b>SRS (буцаалтгүй):</b> ȳ, V(ȳ) = (1 − n/N)s²/n. <b>Түүврийн хэмжээ:</b> n₀ = z²S²/e² (хувьд S² = p(1 − p) ≤ 0.25), FPC: n = n₀/(1 + (n₀ − 1)/N), нийлмэл дизайнд n·deff. <b>Давхаргат:</b> ȳ<sub>st</sub> = ΣW<sub>h</sub>ȳ<sub>h</sub>, V = ΣW²<sub>h</sub>(1 − n<sub>h</sub>/N<sub>h</sub>)s²<sub>h</sub>/n<sub>h</sub>; пропорциональ n<sub>h</sub> = nN<sub>h</sub>/N, <b>Нейман</b> n<sub>h</sub> = nN<sub>h</sub>S<sub>h</sub>/ΣN<sub>k</sub>S<sub>k</sub> (V-г минимумчилна).</p>" +
      "<p><b>Кластер</b> (нэг шатлал, M = 50): ȳ = Σȳ<sub>j</sub>/m, V = (1 − m/K)s²<sub>b</sub>/m; deff ≈ 1 + (M − 1)ρ, ρ — хорооллын доторх корреляц (ICC). <b>Системтэй:</b> k = N/n алхам, санамсаргүй эхлэл; хүрээний дараалал k-тэй давхцсан үетэй бол (жишээ нь 10 өрх тутмын булангийн том айл) хазайлт ба өндөр хэлбэлзэл. <b>Дизайны эффект</b> deff = V<sub>дизайн</sub>/V<sub>SRS</sub>; RMSE² = хазайлт² + V.</p>" +
      "<p><b>Хариу өгөөгүйн хазайлт:</b> хариулах магадлал давхарга ба зардлаас хамаарвал (орон сууцанд бага, өндөр зардалтай өрх бага) зөвхөн хариулсан өрхийн дундаж хазайна; давхаргат үнэлэгч давхаргын жингээр хэсэгчлэн засна. Нэр томьёо — ISO 3534-4 (судалгааны түүвэр), ISO 20252 (зах зээл, нийгмийн судалгаа); Кохраны «Sampling Techniques» аргачлал.</p>",
    safety: "Популяц ба өрхийн утга seed-тэй загварчилсан. Бодит өрхийн судалгаанд хувийн мэдээллийг нууцлах (Хувь хүний мэдээлэл хамгаалах тухай хууль), мэдээлэл өгөгчийн зөвшөөрөл авах, судлаачийн аюулгүй байдал (өвлийн хүйтэн, гэр хорооллын нохой, шөнийн цаг)-ыг хангана.",
    steps: ["Түүврийн хэмжээг n = z²p(1 − p)/e², FPC ба deff-ээр тооцно", "Энгийн санамсаргүй түүвэр авч дундаж/хувь ба алдааны хязгаарыг үнэлнэ", "Давхаргат түүвэр (пропорциональ ба Нейман)-ийн нарийвчлалыг харьцуулна", "Кластер ба системтэй түүврийн дизайны эффект, үечилсэн хазайлтыг шалгана", "1000 давтан түүврээр хазайлт, RMSE, CI-ийн хамралтыг тооцно", "Хариу өгөөгүйн хазайлтыг үнэлж дизайныг сонгон дүгнэнэ"],
    params: [
      { k: "des", n: "Түүврийн дизайн", opts: [["srs", "Энгийн санамсаргүй (SRS)"], ["strp", "Давхаргат — пропорциональ"], ["strn", "Давхаргат — Нейман"], ["clu", "Кластер (бүтэн хороолол)"], ["sys", "Системтэй (алхам k = N/n)"]], v: "srs" },
      { k: "v", n: "Судлах үзүүлэлт", opts: [["y", "Сарын түлш, эрчим хүчний зардал (дундаж)"], ["p", "Сайжруулсан түлш хэрэглэгчийн хувь"]], v: "y" },
      { k: "n", n: "Түүврийн хэмжээ n (өрх)", min: 30, max: 600, step: 10, v: 200 },
      { k: "conf", n: "Итгэх түвшин", opts: [["0.9", "90 %"], ["0.95", "95 %"], ["0.99", "99 %"]], v: "0.95" },
      { k: "e", n: "Зорилтот алдааны хязгаар e (хувь: %-ийн нэгж, дундаж: %)", min: 1, max: 10, step: 0.5, v: 3 },
      { k: "icc", n: "Хорооллын доторх корреляц ρ", min: 0, max: 0.4, step: 0.01, v: 0.1 },
      { k: "nr", n: "Хариу өгөөгүйн түвшин", min: 0, max: 0.5, step: 0.05, v: 0 },
      { k: "per", n: "Үечилсэн дараалал (10 өрх тутам том айл)", bool: true, v: false },
      { k: "show", n: "3D өнгө", opts: [["st", "Давхарга"], ["val", "Өрхийн утга (дулааны зураг)"]], v: "st" },
      { k: "cv", n: "График", opts: [["dist", "Давтан түүврийн тархалт"], ["ss", "Алдааны хязгаар e(n)"], ["cmp", "Дизайны RMSE"]], v: "dist" },
    ],
    actions: [{ k: "draw", n: "Түүвэр авах", pri: true, icon: "shuffle" }, { k: "mc", n: "1000 давтан түүвэр", icon: "play" }, { k: "cmp", n: "Дизайнуудыг харьцуулах", icon: "board" }, { k: "new", n: "Шинэ хот (популяц)", icon: "zap" }],
    chart: { x: "Үнэлгээ", y: "Давтамж", type: "both", series: [{ n: "Давтан түүвэр" }, { n: "Онол" }] },
    cols: ["Дизайн", "n", "Үнэлгээ", "SE", "CI", "Үнэн утга", "deff", "Хазайлт (МК)", "RMSE (МК)", "CI хамралт (МК)"],
    view: { pos: [0.4, 8.6, 12.8], target: [-1.6, 0.8, 0.2] },
    reset() { seed = newSeed(); sample.k = 0; gen(); paint(0); route.set([]); setChart(); rm.dirtyW = rm.dirtyP = true; X.result(null); },
    onParam(key) {
      if (key === "cv") { if (P.cv === "ss") X.step(0); setChart(); return; }
      if (key === "show") { paint(smp ? Math.round(rv) : 0); return; }
      if (key === "e" || key === "conf") { X.step(0); setChart(); rm.dirtyW = rm.dirtyP = true; return; }
      if (key === "icc" || key === "nr" || key === "per") gen(); else if (key === "v") { popStats(); smp = mc = cmp = null; } else { mc = null; }
      if (smp && (key === "des" || key === "n")) smp = null; if (!smp) { paint(0); route.set([]); }
      setChart(); rm.dirtyW = rm.dirtyP = true;
    },
    onAction(key) {
      if (key === "draw") { const s = sample(); dstep(s.des); X.row(rowOf(Object.assign(s, { Vth: Vth(s.des, s.n) }), null)); setChart(); const sc = vk() === "p" ? 100 : 1;
        X.result(`<b>${DN[s.des]}</b>, n = ${s.n} (хариулсан ${s.nr}): үнэлгээ ${fmtV(s.est)} ± ${nf(sc * s.se, 2)} (SE), ${(+P.conf * 100).toFixed(0)} % CI [${nf(sc * s.ci[0], 1)}; ${nf(sc * s.ci[1], 1)}], алдааны хязгаар ±${nf(sc * cfz() * s.se, 2)}. Үнэн утга ${fmtV(pop.Ym)} — ${s.ci[0] <= pop.Ym && pop.Ym <= s.ci[1] ? "CI хамарсан" : "<b>CI хамраагүй</b>"}. deff ≈ ${nf(s.deff, 2)}; хээрийн зам ≈ ${nf(s.km, 1)} км.`); }
      else if (key === "mc") { const des = pick(P.des, Object.keys(DN), "srs"); mc = runMC(des, RR, 0xD5); X.setParam("cv", "dist"); setChart(); X.step(4); if (+P.nr > 0) X.step(5); rm.dirtyW = rm.dirtyP = true; const sc = vk() === "p" ? 100 : 1;
        X.row(rowOf(mc, mc)); X.result(`<b>${DN[des]}, ${RR} давтан түүвэр (n = ${mc.n}):</b> хазайлт ${nf(sc * mc.bias, 3)}, эмпирик SE ${nf(sc * mc.se, 3)} (онол ${nf(sc * Math.sqrt(mc.Vth), 3)}), RMSE ${nf(sc * mc.rmse, 3)}, CI хамралт ${nf(mc.cov * 100, 1)} % (${(+P.conf * 100).toFixed(0)} % хүлээгдэнэ), deff ${nf(mc.deff, 2)}.${+P.nr > 0 ? " Хариу өгөөгүйгээс үүдэх хазайлт n-ийг өсгөхөд арилахгүй." : ""}${P.per && des === "sys" ? " Үечилсэн дарааллаас системтэй түүвэр хэлбэлзэл ихтэй." : ""}`); }
      else if (key === "cmp") { cmp = Object.keys(DN).map((d, i) => runMC(d, 400, 0xE0 + i)); cmp.forEach((q) => X.row(rowOf(q, q))); X.setParam("cv", "cmp"); setChart(); X.step(3); X.step(4); if (+P.nr > 0) X.step(5); rm.dirtyW = rm.dirtyP = true; const sc = vk() === "p" ? 100 : 1, b = cmp.reduce((a, q) => (q.rmse < a.rmse ? q : a));
        X.result(`<b>Дизайны харьцуулалт (n = ${nOf()}, 400 давталт):</b> ${cmp.map((q) => `${q.des.toUpperCase()} RMSE ${nf(sc * q.rmse, 2)}, deff ${nf(q.deff, 2)}`).join("; ")}. Хамгийн нарийвчлалтай — <b>${DN[b.des]}</b>. Кластер дизайн хээрийн зардлыг бууруулах боловч ρ = ${nf(pop.icc, 2)} үед deff ≈ 1 + 49ρ-ээр нарийвчлал алдана.`); }
      else if (key === "new") { seed = newSeed(); sample.k = 0; gen(); paint(0); route.set([]); setChart(); rm.dirtyW = rm.dirtyP = true; X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (smp && rv < smp.sel.length) { rv = Math.min(smp.sel.length, rv + dt * Math.max(60, smp.sel.length / 1.6)); if (g15(dt) || rv >= smp.sel.length) { paint(Math.round(rv)); rm.dirtyP = true; } }
      if ((rm.dirtyW || rm.dirtyP) && g8(dt)) { if (rm.dirtyW) drawWall(); if (rm.dirtyP) drawPanel(); }
    },
    read() { if (!pop) return []; const r = [["Үнэн утга", fmtV(pop.Ym)], ["ICC", nf(pop.icc, 3)]]; if (smp) r.push(["Үнэлгээ", fmtV(smp.est)], ["SE", nf((vk() === "p" ? 100 : 1) * smp.se, 3)], ["deff", nf(smp.deff, 2)]); return r; },
    busy: () => !!smp && rv < smp.sel.length,
    snap: () => ({ seed, k: smp ? smp.k : 0, mc: !!mc, cmp: !!cmp }),
    load(S) {
      if (!S) return; const ns = seedOf(S.seed, seed), k = clamp(+S.k | 0, 0, 1e6);
      if (ns !== seed) { seed = ns; sample.k = 0; gen(); paint(0); route.set([]); }
      if (k && (!smp || smp.k !== k)) { sample.k = k - 1; sample(); }
      if (S.mc && !mc) mc = runMC(pick(P.des, Object.keys(DN), "srs"), RR, 0xD5); if (S.cmp && !cmp) cmp = Object.keys(DN).map((d, i) => runMC(d, 400, 0xE0 + i));
      setChart(); rm.dirtyW = rm.dirtyP = true;
    },
    dispose() { },
  };
  return I;
};

L.sim("stat", (X, mode, sub) => (M[mode] || M.prob)(X, sub));
})();
