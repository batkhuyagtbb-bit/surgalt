/* surgalt.mn — лабораторийн хөдөлгүүр «ban» (Бизнес шинжлэл, загварчлал). Нийтлэг kit: lab-sim-bizk.js (SGBizKit) ← lab-sim-itk.js (SGLabKit).
   Туршилтын гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-bizk.js-ийн толгойд; дүрэм — tools/labdev/plan/spec-00-common.txt, spec-W5-ban-pad.txt.
   flow   — [Ш] зангилаат урсгал: цэвэрлэх → шинж → хэвийн болгох → хуваах → загвар → үнэлэх; k-fold, нэвчилт, хэт тохиролт
   dash   — [Ш] холбогдсон шүүлтүүртэй самбар: 3 000 гүйлгээ, 4 хавтан, тооцоолсон талбар, 5 асуулт
   kpi    — [Ш] одны схем, хэмжүүр ба шүүлтийн хүрээ: оны эхнээс, өмнөх жилийн мөн үе, гулсах дундаж, төсвийн зөрүү, буруу холбоос
   whatif — [Ш] ашгийн хөтлөгчийн мод, Монте-Карло (2 000 туршилт), торнадо
   ml     — [Ш] 2D ангилал (kNN, мод, Байес) ба кластерчлал (k-дундаж, шаталсан): шийдвэрийн хил, тохой, силуэт
   reg    — [Ш] олон хүчин зүйлт регресс: орхигдсон хувьсагчийн хазайлт, VIF, үлдэгдэл, таамаглалын завсар
   Бүх өгөгдөл seed-ээс үүснэ (сургалтын зохиомол жижиглэн худалдааны сүлжээ). Горим бүр өөрийн «===== нэр =====» хэсэгт: цэвэр загвар + M.<нэр>;
   цэвэр загварыг M.<нэр>.model-д хавсаргана (node-оор шалгахад). Kit-д байхгүй туслах (kNN регресс, гурвалжны урвуу тархалт, моднын гүнээр
   таслах, шаталсан кластерын түүхийг k-д таслах) энэ файлд. Файлын төгсгөлд BIZ.engine("ban", M) — нэг л удаа. */
(() => {
"use strict";
const KIT = window.SGLabKit, BIZ = window.SGBizKit; if (!KIT || !BIZ) return;
const { clamp, fin, nf, nfi, pack, keep, seed0, esc, ramp, mixc, C } = KIT, { rx, hash, st, money, pct, sgn, short } = BIZ;
const M = {}, LT = ["А", "Б", "В", "Г", "Д"], ANS = LT.map((n, i) => ["abcde"[i], n]), AIX = (v) => Math.max(0, "abcde".indexOf(String(v)));
const GRN = "#16a34a", RED = "#dc2626", BLU = "#2563eb", ORG = "#f97316", GRY = "#94a3b8", PUR = "#7c3aed";

/* ======================= нийтлэг туслах ======================= */
const sq = (v) => v * v;
const rmseOf = (y, p, ix) => { let s = 0, n = 0; for (const i of ix) { s += sq(y[i] - p[i]); n++; } return n ? Math.sqrt(s / n) : 0; };
// z-хэвийн болголт: сургалтын индексээр (mu, sd) тооцоод бүх мөрөнд хэрэглэнэ
function zfit(X, ix) {
  const k = X[0]?.length || 0, mu = new Array(k).fill(0), sd = new Array(k).fill(0), n = ix.length || 1;
  for (const i of ix) for (let j = 0; j < k; j++) mu[j] += X[i][j] / n;
  for (const i of ix) for (let j = 0; j < k; j++) sd[j] += sq(X[i][j] - mu[j]) / Math.max(1, n - 1);
  const s = sd.map((v) => (v > 1e-12 ? Math.sqrt(v) : 1)); return (r) => r.map((v, j) => (v - mu[j]) / s[j]);
}
// kNN регресс: q мөр бүрд k = 1…K хүртэлх хөршийн дунджийг нэг дор (тэнцвэл бага индекс); out[i][k − 1]
function knnCum(Xtr, ytr, Xq, K) {
  K = Math.max(1, Math.min(K, Xtr.length)); const out = [], bd = new Float64Array(K), by = new Float64Array(K);
  for (const q of Xq) {
    let m = 0;
    for (let j = 0; j < Xtr.length; j++) {
      const r = Xtr[j]; let d = 0; for (let c = 0; c < r.length; c++) { const u = r[c] - q[c]; d += u * u; }
      if (m < K) { let p = m++; while (p > 0 && bd[p - 1] > d) { bd[p] = bd[p - 1]; by[p] = by[p - 1]; p--; } bd[p] = d; by[p] = ytr[j]; }
      else if (d < bd[K - 1]) { let p = K - 1; while (p > 0 && bd[p - 1] > d) { bd[p] = bd[p - 1]; by[p] = by[p - 1]; p--; } bd[p] = d; by[p] = ytr[j]; }
    }
    const o = new Float64Array(K); let s = 0; for (let k = 0; k < K; k++) { s += by[Math.min(k, m - 1)]; o[k] = s / (k + 1); } out.push(o);
  }
  return out;
}
// st.tree-ийн модыг гүнээр таслан таамаглана (шунахай өсгөлт тул D гүнтэй мод = гүн 8-ын модыг D-д тасалсантай яг ижил)
const treeAt = (root, r, d) => { let q = root; while (q.l && q.d < d) q = r[q.f] <= q.thr ? q.l : q.r; return q.val; };
const linPred = (b, r) => { let s = b[0]; for (let j = 0; j < r.length; j++) s += b[j + 1] * r[j]; return s; };
const row = (cells) => cells; // хүснэгтийн мөр (тоо нь lab.js-д 6 орноор)
const ttl = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

/* ======================= flow — зангилаат урсгал, хөндлөн баталгаажуулалт [Ш] =======================
   520 мөр = 52 долоо хоног × 10 дэлгүүр. Борлуулалт = хөл хөдөлгөөн × худалдан авалтын хувь:
   хөл = суурь_s·улирал_t·(1 + 0.008·(хэм − 5))·1.003^t·e^(0.03ε);  хувь = c_s·(үнэ/P0_s)^−1.5·(1 + промо·(0.3 + 2·max(0, 1 − үнэ/P0_s)))·e^(шок_t + u_st + 0.04ε)
   шок_t — бүх дэлгүүрт нийтлэг AR(1) (0.8, σ 0.06), u_st — дэлгүүр бүрийн AR(1) (0.9, σ 0.07): хөрш долоо хоногууд төстэй тул санамсаргүй хуваалтад
   уян загвар (мод, kNN) завсрыг «нөхөж» өөдрөг үнэлгээ өгнө. 3 % мөр ×2.5–4 (давхар бүртгэл).
   Нэвчилттэй шинж «дараа долоо хоногийн буцаалт» = 0.05·борлуулалт·e^(0.04ε) — ирээдүйн мэдээлэл. Сүүлийн 8 долоо хоног — эцсийн шалгалт (ирээдүй),
   тэнд буцаалт мэдэгдэхгүй тул сургалтын дунджаар орлуулна. CV нь эхний 44 долоо хоногт. Гажуу: ln(борлуулалт/хөл)-ийн дэлгүүрийн медианаас |z| > 3 (MAD). */
const FL = { W: 52, S: 10, HOLD: 44, F: [["price", "Үнэ"], ["promo", "Промо"], ["traf", "Хөл хөдөлгөөн"], ["temp", "Агаарын хэм"], ["lag", "Лаг-1"],
  ["sin", "sin(улирал)"], ["cos", "cos(улирал)"], ["px", "Промо×үнэ"], ["leak", "Буцаалт (t+1)"]] };
function flowData(seed) {
  const R = rx(hash(seed, "flow")), Rs = R.fork("st"), Rw = R.fork("wk"), Rn = R.fork("row"), Ro = R.fork("out"), Ru = R.fork("ar"), { W, S } = FL;
  const SH = [], TP = []; let e = 0; for (let t = -1; t < W; t++) { e = 0.8 * e + 0.06 * Rw.g(); SH.push(e); TP.push(4 + 14 * Math.sin(2 * Math.PI * (t + 8) / 52) + 3 * Rw.g()); }
  const SS = Array.from({ length: S }, () => ({ tr: Rs.logn(2400, 0.35), c: 0.09 * (1 + 0.1 * Rs.g()), p0: 5200 + Rs.int(0, 16) * 100, u: 0.16 * Rs.g() }));
  const rows = [], prev = SS.map(() => 0);
  for (let t = -1; t < W; t++) {
    const a = 2 * Math.PI * t / 52, sea = 1 + 0.22 * Math.sin(a) + 0.12 * Math.cos(a);
    SS.forEach((q, s) => {
      const price = Math.round(q.p0 * (1 + 0.07 * Rn.g()) / 10) * 10, promo = Rn.bern(0.2), rel = price / q.p0; q.u = 0.9 * q.u + 0.07 * Ru.g();
      const traf = q.tr * sea * (1 + 0.008 * (TP[t + 1] - 5)) * 1.003 ** t * Math.exp(0.03 * Rn.g());
      const conv = q.c * rel ** -1.5 * (1 + promo * (0.3 + 2 * Math.max(0, 1 - rel))) * Math.exp(SH[t + 1] + q.u + 0.04 * Rn.g());
      let y = traf * conv; const out = t >= 0 && Ro() < 0.03; if (out) y *= 2.5 + 1.5 * Ro();
      if (t >= 0) rows.push({ t, s, price, promo, traf: Math.round(traf), temp: +TP[t + 1].toFixed(1), lag: prev[s], sin: Math.sin(a), cos: Math.cos(a), px: promo * price / 1000,
        leak: 0.05 * y * Math.exp(0.04 * Rn.g()), y, bad: out });
      prev[s] = y;
    });
  }
  for (let s = 0; s < S; s++) { const rs = rows.filter((r) => r.s === s), l = rs.map((r) => Math.log(r.y / r.traf)), md = st.median(l), mad = st.median(l.map((v) => Math.abs(v - md))) * 1.4826 || 1;
    rs.forEach((r, i) => { r.out = Math.abs(l[i] - md) / mad > 3; }); }
  return { rows, nOut: rows.filter((r) => r.out).length };
}
function flowEval(D, o, seed) {
  const fs = FL.F.filter(([k]) => ["price", "promo", "traf", "temp"].includes(k) || (k === "lag" && o.lag) || ((k === "sin" || k === "cos") && o.sea) || (k === "px" && o.px) || (k === "leak" && o.leak));
  const use = D.rows.filter((r) => r.t >= FL.HOLD ? !r.out : !(o.out && r.out)), X0 = use.map((r) => fs.map(([k]) => r[k])), y = use.map((r) => r.y), n = use.length;
  const tr0 = [], ho = []; use.forEach((r, i) => (r.t < FL.HOLD ? tr0 : ho).push(i));
  const kf = o.kf, Rf = rx(hash(seed, "cv", kf)), fid = new Array(FL.W * FL.S); Rf.shuffle([...fid.keys()]).forEach((q, j) => { fid[q] = j % kf; });
  const folds = []; for (let f = 0; f < kf; f++) {
    const tr = [], te = []; for (const i of tr0) { const r = use[i];
      if (o.split === "time") { const b = Math.floor(r.t * (kf + 1) / FL.HOLD); if (b <= f) tr.push(i); else if (b === f + 1) te.push(i); }
      else (fid[r.t * FL.S + r.s] === f ? te : tr).push(i); }
    if (tr.length > fs.length + 2 && te.length) folds.push({ tr, te });
  }
  const fam = o.model, KX = fam === "knn" ? 25 : 8, cx = fam === "knn" ? Array.from({ length: 13 }, (_, i) => 2 * i + 1) : Array.from({ length: 8 }, (_, i) => i + 1);
  const cur = fam === "knn" ? o.kn : o.depth, leakJ = fs.findIndex(([k]) => k === "leak");
  // нэг сургалт → (сургалт, шалгалт) индекс дээрх таамаг; fam-ийн бүх нарийн төвөгтэй байдлаар (cx)
  const fit = (tr, te, hold) => {
    const zs = o.norm ? zfit(X0, tr) : (r) => r, Xt = tr.map((i) => zs(X0[i])), yt = tr.map((i) => y[i]);
    const Xq = te.map((i) => { const r = X0[i].slice(); if (hold && leakJ >= 0) r[leakJ] = st.mean(tr.map((q) => X0[q][leakJ])); return zs(r); });
    const sub = tr.filter((_, j) => j % Math.max(1, Math.ceil(tr.length / 110)) === 0), Xs = sub.map((i) => zs(X0[i]));
    if (fam === "lin") { const m = st.ols(Xt, yt), b = m.ok ? m.b : [st.mean(yt), ...fs.map(() => 0)], im = m.ok ? m.b.slice(1).map((v, j) => Math.abs(v) * st.sd(Xt.map((r) => r[j]))) : fs.map(() => 0);
      return { te: [Xq.map((r) => linPred(b, r))], tr: [Xt.map((r) => linPred(b, r))], trI: tr, imp: im, ok: m.ok }; }
    if (fam === "tree") { const m = st.tree(Xt, yt, { depth: 8, minLeaf: 4, kind: "mse" });
      return { te: cx.map((d) => Xq.map((r) => treeAt(m.root, r, d))), tr: cx.map((d) => Xs.map((r) => treeAt(m.root, r, d))), trI: sub, imp: m.imp, ok: true }; }
    const A = knnCum(Xt, yt, Xq, KX), Bq = knnCum(Xt, yt, Xs, KX);
    return { te: cx.map((k) => A.map((a) => a[Math.min(k, a.length) - 1])), tr: cx.map((k) => Bq.map((a) => a[Math.min(k, a.length) - 1])), trI: sub, imp: null, ok: true };
  };
  const ci = fam === "lin" ? 0 : Math.max(0, cx.indexOf(cur)), cvTr = cx.map(() => []), cvTe = cx.map(() => []), oof = new Map();
  for (const F of folds) { const r = fit(F.tr, F.te, false), P = r.te.length > 1 ? r.te : [r.te[0]];
    P.forEach((p, c) => { cvTe[c].push(Math.sqrt(st.mean(p.map((v, j) => sq(v - y[F.te[j]]))))); cvTr[c].push(Math.sqrt(st.mean(r.tr[c].map((v, j) => sq(v - y[r.trI[j]]))))); });
    F.te.forEach((i, j) => oof.set(i, P[Math.min(ci, P.length - 1)][j])); }
  const H = fit(tr0, ho, true), hp = H.te[Math.min(ci, H.te.length - 1)], hy = ho.map((i) => y[i]), hm = st.mean(hy);
  const hr = Math.sqrt(st.mean(hp.map((v, j) => sq(v - hy[j])))), sse = hp.reduce((s, v, j) => s + sq(v - hy[j]), 0), sst = hy.reduce((s, v) => s + sq(v - hm), 0);
  const cvc = cvTe[Math.min(ci, cvTe.length - 1)];
  return { names: fs.map((q) => q[1]), n: tr0.length, nOut: o.out ? D.rows.filter((r) => r.out && r.t < FL.HOLD).length : 0, nh: ho.length, ok: H.ok,
    cv: st.mean(cvc), cvsd: st.sd(cvc), folds: folds.map((_, f) => [cvTr[Math.min(ci, cvTr.length - 1)][f], cvc[f]]),
    trn: st.mean(cvTr[Math.min(ci, cvTr.length - 1)]), ho: hr, mae: st.mean(hp.map((v, j) => Math.abs(v - hy[j]))), r2: sst > 0 ? 1 - sse / sst : 0,
    curve: fam === "lin" ? null : { x: cx, tr: cvTr.map((a) => st.mean(a)), te: cvTe.map((a) => st.mean(a)) }, imp: H.imp, oofN: oof.size,
    week: Array.from({ length: FL.W }, (_, t) => st.sum(D.rows.filter((r) => r.t === t).map((r) => r.y))) };
}

M.flow = (X, K, B) => {
  const st0 = () => ({ seed: 1 }); let S = st0(), D = null, Ds = -1, E = null, Ek = "", cmp = null, anim = -1;
  const MN = { lin: "Шугаман регресс", tree: "Регрессийн мод", knn: "kNN регресс" }, SN = { rand: "санамсаргүй", time: "цаг хугацаагаар" };
  const opt = () => ({ out: !!X.p.out, lag: !!X.p.lag, sea: !!X.p.sea, px: !!X.p.px, norm: !!X.p.norm, split: X.p.split === "time" ? "time" : "rand", model: MN[X.p.model] ? X.p.model : "lin",
    depth: clamp(Math.round(X.p.depth), 1, 8), kn: clamp(Math.round(X.p.kn) | 1, 1, 25), kf: [3, 5, 10].includes(+X.p.kf) ? +X.p.kf : 5, leak: !!X.p.leak });
  const calc = () => { if (Ds !== S.seed) { D = flowData(S.seed); Ds = S.seed; } const o = opt(), k = JSON.stringify([S.seed, o]); if (k !== Ek) { E = flowEval(D, o, S.seed); Ek = k; cmp = null; } return E; };
  // 3D: урсгалын 7 зангилаа (урд эгнээ), ард нь 3×2 хавтантай самбар
  K.put(K.plate(16, 2.4, "#dbe3ec"), 0, -0.12, 1.9);
  const ND = [["d", "Өгөгдөл"], ["c", "Цэвэрлэх"], ["f", "Шинж"], ["n", "Хэвийн болгох"], ["s", "Хуваах"], ["m", "Загвар"], ["e", "Үнэлэх"]];
  const NB = B.nodes(ND.map(([id, n], i) => ({ id, n, at: [-6.3 + i * 2.1, 1.9], c: GRY })), ND.slice(1).map(([id], i) => [ND[i][0], id]), { v: 3.2 });
  const DB = B.dash({ w: 14, h: 6.6, at: [0, 0, -2.6], y: 0.3, cols: 3, rows: 2, title: "Урсгалын үр дүн" });
  const T = [DB.tile(0, 0, 1, 1, null, "Долоо хоногийн нийт борлуулалт"), DB.tile(1, 0, 1, 1, null, "Fold бүрийн RMSE"), DB.tile(2, 0, 1, 1, null, "Нарийн төвөгтэй байдал"),
    DB.tile(0, 1, 1, 1, null, "Шинжүүд ба ач холбогдол"), DB.tile(1, 1, 1, 1, null, "Үнэлгээ"), DB.tile(2, 1, 1, 1, null, "Санамсаргүй ↔ цаг хугацаа")];
  const nodeOn = (id, o) => id === "c" ? o.out : id === "n" ? o.norm : true;
  function draw() {
    const e = calc(), o = opt(), cl = o.model === "knn" ? "k (хөрш)" : "Модны гүн";
    ND.forEach(([id], i) => { const lit = anim >= 0 && anim * ND.length >= i + 0.5, on = nodeOn(id, o); NB.set(id, { c: lit ? GRN : on ? BLU : GRY, h: on ? 0.45 : 0.18 });
      NB.state(id, lit ? "ok" : "idle"); });
    T[0].set((c, x, y, w, h) => B.draw.lines(c, x, y, w, h, [{ n: "нийт, ш", v: e.week, c: BLU, w: 3 }], { s: 17, band: [{ x0: FL.HOLD - 0.5, x1: FL.W, c: "rgba(249,115,22,.16)" }],
      xl: "долоо хоног (шар — эцсийн шалгалт)" }));
    T[1].set((c, x, y, w, h) => B.draw.cols(c, x, y, w, h, { labels: e.folds.map((_, i) => String(i + 1)), series: [{ n: "сургалт", v: e.folds.map((f) => f[0]), c: GRY },
      { n: "шалгалт", v: e.folds.map((f) => f[1]), c: ORG }] }, { s: 17 }));
    T[2].set((c, x, y, w, h) => { if (!e.curve) { KIT.wrap(c, "Шугаман загварт гүн, k гэх нарийн төвөгтэй байдлын параметр алга — мод эсвэл kNN сонгоно уу.", x + 6, y + 24, w - 12, 26, { s: 19, c: "#475569" }); return; }
      B.draw.lines(c, x, y, w, h, [{ n: "сургалт", pts: e.curve.x.map((v, i) => [v, e.curve.tr[i]]), c: GRY }, { n: "CV шалгалт", pts: e.curve.x.map((v, i) => [v, e.curve.te[i]]), c: ORG }],
        { s: 17, xl: cl, lines: [{ x: o.model === "knn" ? o.kn : o.depth, c: PUR }] }); });
    T[3].set((c, x, y, w, h) => { const im = e.imp, mx = im ? Math.max(1e-9, ...im) : 1;
      KIT.bars(c, x, y, w, h, e.names.map((n, j) => [n, im ? im[j] / mx : 1, n.startsWith("Буцаалт") ? RED : BLU, im ? pct(im[j] / (st.sum(im) || 1), 0) : "идэвхтэй"]), { s: 16, lw: 0.42 }); });
    T[4].set((c, x, y, w, h) => { const L = [["CV RMSE", `${nf(e.cv, 1)} ± ${nf(e.cvsd, 1)}`], ["Сургалтын RMSE", nf(e.trn, 1)], ["Ирээдүйн RMSE", nf(e.ho, 1)], ["MAE (ирээдүй)", nf(e.mae, 1)],
      ["R² (ирээдүй)", nf(e.r2, 3)], ["Мөр / хасагдсан", `${e.n} / ${e.nOut}`]]; const rh = h / L.length;
      L.forEach(([a, b], i) => { KIT.tx(c, a, x + 4, y + rh * (i + 0.5), { s: 19, c: "#475569", max: w * 0.55 }); KIT.tx(c, b, x + w - 4, y + rh * (i + 0.5), { s: 21, w: 800, a: "right", max: w * 0.44 }); }); });
    T[5].set((c, x, y, w, h) => { if (!cmp) { KIT.wrap(c, "«Урсгалыг ажиллуулах» дарахад санамсаргүй ба цаг хугацааны хуваалтын CV-г эцсийн (ирээдүйн) шалгалттай харьцуулна.", x + 6, y + 24, w - 12, 26,
      { s: 19, c: "#475569" }); return; }
      B.draw.cols(c, x, y, w, h, [["CV санамс.", cmp.rand, BLU], ["CV хугацаа", cmp.time, PUR], ["Ирээдүй", e.ho, ORG]], { s: 17, vals: true, fmt: (v) => nf(v, 0) }); });
    DB.dirty(); chart();
  }
  function chart() {
    const e = E, o = opt(); if (!e) return;
    if (e.curve) { X.chartCfg({ x: o.model === "knn" ? "Хөршийн тоо k" : "Модны гүн", y: "RMSE, ш", type: "both", series: [{ n: "Сургалт", c: GRY }, { n: "CV шалгалт", c: ORG }],
      xr: o.model === "knn" ? [1, 25] : [1, 8], lines: [] }); X.plotSet(0, e.curve.x.map((v, i) => [v, e.curve.tr[i]])); X.plotSet(1, e.curve.x.map((v, i) => [v, e.curve.te[i]])); }
    else { X.chartCfg({ x: "Fold", y: "RMSE, ш", type: "both", series: [{ n: "Сургалт", c: GRY }, { n: "Шалгалт", c: ORG }], xr: [1, Math.max(2, e.folds.length)], lines: [] });
      X.plotSet(0, e.folds.map((f, i) => [i + 1, f[0]])); X.plotSet(1, e.folds.map((f, i) => [i + 1, f[1]])); }
  }
  function verdict() {
    const e = calc(), o = opt(), opt2 = { ...o, split: o.split === "time" ? "rand" : "time" }, e2 = flowEval(D, opt2, S.seed);
    cmp = { rand: o.split === "rand" ? e.cv : e2.cv, time: o.split === "time" ? e.cv : e2.cv };
    const gap = (cmp.rand - e.ho) / (e.ho || 1), gapT = (cmp.time - e.ho) / (e.ho || 1);
    let why;
    if (o.leak) why = `«Буцаалт (t+1)» шинж ирээдүйн мэдээлэл тул CV-д RMSE ${nf(e.cv, 1)} гарсан ч ирээдүйд (буцаалт мэдэгдэхгүй) ${nf(e.ho, 1)} болж ${nf(e.ho / (e.cv || 1), 1)} дахин муудлаа.`;
    else if (o.model === "knn" && !o.norm) why = `kNN хэвийн болголтгүй үед зай нь үнийн (≈5 000 ₮) ба хөл хөдөлгөөний нэгжид захирагдаж, промо (0/1) бараг тоологдохгүй — «Хэвийн болгох»-ыг асаагаад харьцуул.`;
    else if (gap < -0.08) why = `санамсаргүй хуваалтын CV (${nf(cmp.rand, 1)}) ирээдүйн алдаанаас (${nf(e.ho, 1)}) ${pct(-gap, 0)}-иар өөдрөг: нэг долоо хоногийн бусад дэлгүүр сургалтад орж нийтлэг шокыг «харуулсан». `
      + `Цаг хугацааны хуваалт ${nf(cmp.time, 1)} (${sgn(gapT * 100, 0)} %) — бодитод ойр.`;
    else why = `цаг хугацааны CV ${nf(cmp.time, 1)}, санамсаргүй CV ${nf(cmp.rand, 1)}, ирээдүй ${nf(e.ho, 1)} ойролцоо — сургалтын алдаа ${nf(e.trn, 1)} тул `
      + (e.trn < 0.6 * e.cv ? "хэт тохиролт ажиглагдаж байна (гүн/k-г өөрчил)." : "загвар тэнцвэртэй.");
    return `<b>Урсгал дууслаа:</b> ${esc(MN[o.model])}${o.model === "tree" ? ` (гүн ${o.depth})` : o.model === "knn" ? ` (k = ${o.kn})` : ""}, ${o.kf}-fold, ${SN[o.split]} хуваалт.<br>`
      + `CV RMSE ${nf(e.cv, 1)} ± ${nf(e.cvsd, 1)} ш, сургалт ${nf(e.trn, 1)}, ирээдүйн 8 долоо хоног ${nf(e.ho, 1)} ш (R² ${nf(e.r2, 2)}).<br>`
      + `Хуваалтын харьцуулалт: санамсаргүй ${nf(cmp.rand, 1)} · цаг хугацаа ${nf(cmp.time, 1)} · ирээдүй ${nf(e.ho, 1)}.<br><b>Яагаад:</b> ${why}`;
  }
  return {
    title: "Өгөгдлийн урсгал ба хөндлөн баталгаажуулалт",
    goal: "Дэлгүүрүүдийн долоо хоногийн борлуулалтыг таамаглах урсгалыг зангилаагаар угсарна. <b>k-fold CV</b>-ийн алдааг ирээдүйн 8 долоо хоногийн бодит алдаатай тулгаж, "
      + "хэт тохиролт, буруу хуваалт, ирээдүйн мэдээлэл нэвчих алдааг илрүүлнэ.",
    kit: ["Урсгалын 7 зангилаа (өгөгдөл → цэвэрлэх → шинж → хэвийн болгох → хуваах → загвар → үнэлэх)", "520 мөр: 52 долоо хоног × 10 дэлгүүр", "Шугаман регресс, регрессийн мод, kNN",
      "Үр дүнгийн самбар (fold, нарийн төвөгтэй байдал, шинжийн ач холбогдол)"],
    theory: "<p><b>k-fold CV:</b> сургалтын өгөгдлийг k хэсэгт хувааж, хэсэг бүрийг ээлжлэн шалгалт болгоно; CV RMSE = (1/k)·Σ RMSE<sub>f</sub>, ± нь fold хоорондын стандарт хазайлт. "
      + "RMSE = √(Σ(y − ŷ)²/n), MAE = Σ|y − ŷ|/n, R² = 1 − SSE/SST.</p><p><b>Цаг хугацааны хуваалт:</b> fold f нь эхний f блокоор сурч, (f + 1)-р блокийг таамаглана — ирээдүйг "
      + "ашиглахгүй. Санамсаргүй хуваалтад нэг долоо хоногийн бусад дэлгүүр сургалтад орж, долоо хоногийн нийтлэг шок «нэвчинэ».</p>"
      + "<p><b>Хэт тохиролт:</b> модны гүн ↑ эсвэл k ↓ үед сургалтын алдаа буурч, шалгалтын алдаа U хэлбэртэй болно. <b>Хэвийн болголт</b> z = (x − μ)/σ-ыг сургалтын fold-оор "
      + "тооцно; шугаман загвар ба модонд нөлөөгүй, kNN-ийн зайд шийдвэрлэх нөлөөтэй.</p><p><b>Нэвчилт (leakage):</b> таамаглах мөчид мэдэгдэхгүй шинж (дараа долоо хоногийн буцаалт) CV-г "
      + "гайхалтай харагдуулж, бодит хэрэглээнд унагана.</p>",
    steps: ["Шинжүүдийг (лаг-1, улирал, промо×үнэ) асааж унтраан CV RMSE-ийн өөрчлөлтийг ажигла.", "Загвар, модны гүн эсвэл k-г өөрчилж нарийн төвөгтэй байдлын муруйгаас хэт тохиролтыг ол.",
      "kNN дээр «Хэвийн болгох»-ыг асааж, унтраан харьцуул.", "Хуваалтыг санамсаргүй ↔ цаг хугацаагаар сольж CV-г ирээдүйн RMSE-тэй тулга.",
      "«Нэвчилттэй шинж»-ийг асаагаад CV ба ирээдүйн алдааг харьцуул.", "«Урсгалыг ажиллуулах» дарж дүгнэлтийг уншаад, хувилбаруудыг хүснэгтэд нэм."],
    params: [{ k: "out", n: "Гажуу утга хасах", bool: true, v: true }, { k: "lag", n: "Шинж: лаг-1 (өмнөх долоо хоног)", bool: true, v: true },
      { k: "sea", n: "Шинж: улирал (sin, cos)", bool: true, v: true }, { k: "px", n: "Шинж: промо × үнэ", bool: true, v: false }, { k: "norm", n: "Хэвийн болгох (z)", bool: true, v: true },
      { k: "split", n: "Хуваалт", opts: [["rand", "Санамсаргүй"], ["time", "Цаг хугацаагаар"]], v: "rand" },
      { k: "model", n: "Загвар", opts: [["lin", "Шугаман регресс"], ["tree", "Регрессийн мод"], ["knn", "kNN регресс"]], v: "tree" },
      { k: "depth", n: "Модны гүн", min: 1, max: 8, step: 1, v: 4 }, { k: "kn", n: "kNN: хөршийн тоо k", min: 1, max: 25, step: 2, v: 7 },
      { k: "kf", n: "k-fold", opts: [[3, "3"], [5, "5"], [10, "10"]], v: 5 }, { k: "leak", n: "Нэвчилттэй шинж (дараа долоо хоногийн буцаалт)", bool: true, v: false }],
    actions: [{ k: "run", n: "Урсгалыг ажиллуулах", icon: "play", pri: true }, { k: "add", n: "Хүснэгтэд нэмэх", icon: "plus" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Модны гүн", y: "RMSE, ш", type: "both", series: [{ n: "Сургалт", c: GRY }, { n: "CV шалгалт", c: ORG }], xr: [1, 8] },
    cols: ["Загвар", "Хуваалт", "k", "Шинж", "CV RMSE", "± sd", "Сургалт", "Ирээдүй", "R²"],
    view: B.stage(16, 6.4, { h: 6.9 }),
    reset() { S = st0(); S.seed = seed0(); anim = -1; X.result(null); draw(); },
    onParam(k) { anim = -1; X.result(null); draw(); if (["lag", "sea", "px"].includes(k)) X.step(0); if (["model", "depth", "kn"].includes(k)) X.step(1); if (k === "norm") X.step(2);
      if (k === "split") X.step(3); if (k === "leak") X.step(4); },
    onAction(k) {
      if (k === "run") { anim = 0; cmp = null; X.result(null); draw(); NB.pulse("d", "c"); X.step(5); }
      else if (k === "add") { const e = calc(), o = opt(); X.row(row([MN[o.model] + (o.model === "tree" ? ` (${o.depth})` : o.model === "knn" ? ` (k=${o.kn})` : ""), SN[o.split], o.kf, e.names.length + (o.leak ? "*" : ""),
        +e.cv.toFixed(1), +e.cvsd.toFixed(1), +e.trn.toFixed(1), +e.ho.toFixed(1), +e.r2.toFixed(3)])); X.step(5); }
      else if (k === "new") { S.seed = seed0(); anim = -1; X.result(null); draw(); }
    },
    tick(dt) {
      if (anim < 0 || anim >= 1) return; const a0 = Math.floor(anim * ND.length); anim = Math.min(1, anim + dt / 3.5); const a1 = Math.floor(anim * ND.length);
      if (a1 !== a0) { if (a1 < ND.length - 1) NB.pulse(ND[a1][0], ND[a1 + 1][0]); draw(); }
      if (anim >= 1) { X.result(verdict()); draw(); X.note(`CV RMSE ${nf(E.cv, 1)} · ирээдүй ${nf(E.ho, 1)} ш`); }
    },
    read() { const e = calc(); return [["CV RMSE", `${nf(e.cv, 1)} ± ${nf(e.cvsd, 1)}`, "ш"], ["Сургалтын RMSE", nf(e.trn, 1), "ш"], ["Ирээдүйн RMSE", nf(e.ho, 1), "ш"],
      ["MAE (ирээдүй)", nf(e.mae, 1), "ш"], ["R² (ирээдүй)", nf(e.r2, 3)], ["Мөр / хасагдсан", `${e.n} / ${e.nOut}`]]; },
    busy: () => false,
    snap: () => ({ seed: S.seed }),
    load(s) { const sd = Math.floor(fin(+s?.seed, 0)); if (!(sd >= 1 && sd <= 4294967295)) return; K.settle(); if (sd !== S.seed) { S.seed = sd; anim = -1; } draw(); },
  };
};
M.flow.model = { FL, data: flowData, evaluate: flowEval, knnCum, treeAt };

/* ======================= dash — холбогдсон шүүлтүүртэй самбар [Ш] =======================
   3 000 гүйлгээ: 24 сар × 5 бүс × 4 ангилал (ангилал бүрд 3 бүтээгдэхүүн) × 3 суваг × сегмент (байгууллага — том сагс). Шоо: сар × бүс × суваг × бүтээгдэхүүн
   (4 320 нүд: борлуулалт, ашиг, захиалга, мөрийн маржины нийлбэр). Маржин % = Σашиг / Σборлуулалт (мөрийн маржины дундаж БИШ).
   Суулгасан үзэгдэл (seed бүрд шалгаж, илрэхгүй бол seed + 1, ≤ 20): P1 хосын байгууллагын (том) захиалгын маржин сүүлийн 6 сард −10 п.п. → жинлэсэн маржин
   хамгийн их буурна; P2 хосын жижиг захиалгын маржин −16 п.п. → мөрийн маржины дундаж хамгийн их буурна (урхи). Хавтан бүр өөрийн хэмжээсийн шүүлтүүрийг
   үл тоож, сонгосныг тодруулна (cross-highlight). Оноо = зөв хариулт − 0.1·илүү үйлдэл (асуулт бүрд шаардлагатай + 2-оос давсан шүүлтүүрийн өөрчлөлт). */
const DS = { R: ["Хойд бүс", "Өмнөд бүс", "Зүүн бүс", "Баруун бүс", "Төв бүс"], C: ["Хүнс", "Гэр ахуй", "Хувцас", "Цахилгаан бараа"], H: ["Дэлгүүр", "Онлайн", "Бөөний"],
  N: 3000, MS: ["sales", "profit", "margin", "orders", "basket"], MN: { sales: "Борлуулалт", profit: "Ашиг", margin: "Маржин %", orders: "Захиалга", basket: "Дундаж сагс" } };
DS.P = DS.C.flatMap((c) => ["А", "Б", "В"].map((l) => `${c} ${l}`));
const dIx = (m, r, h, p) => ((m * 5 + r) * 3 + h) * 12 + p;
function dashGen(seed) {
  const R = rx(hash(seed, "dash")), Rt = R.fork("tx"), Rp = R.fork("plant"), np = 20, pr = Rp.shuffle([...Array(np).keys()]), P1 = pr[0], P2 = pr[1], hot = Rp.int(0, 4);
  const price = DS.P.map((_, p) => [4, 18, 35, 160][Math.floor(p / 3)] * 1000 * (0.7 + 0.25 * (p % 3))), mg0 = [0.18, 0.28, 0.4, 0.15], star = 9 + Rp.int(0, 2);
  const n = 24 * 5 * 3 * 12, S = new Float64Array(n), Pf = new Float64Array(n), N = new Float64Array(n), MS = new Float64Array(n);
  for (let i = 0; i < DS.N; i++) {
    const m = Rt.wpick(Array.from({ length: 24 }, (_, k) => 1 + 0.025 * k)), r = Rt.wpick([1.1, 0.9, 0.8, 0.7, 1.5]), c = Rt.wpick([1.3, 1, 0.9, 0.8]);
    const on = (0.15 + 0.012 * m) * (r === hot && m >= 12 ? 1.9 : 1), h = Rt.wpick([1 - on - 0.15, on, 0.15]), p = c * 3 + Rt.wpick([1.2, 1, 0.8]), biz = Rt.bern(h === 2 ? 0.7 : 0.18);
    const q = biz ? Rt.int(6, 20) : Rt.int(1, 3), s = price[p] * q * (0.92 + 0.16 * Rt()), pair = r * 4 + c;
    let mg = mg0[c] + 0.02 * (p % 3 - 1) + 0.03 * Rt.g() - (biz ? 0.03 : 0) - (p === star ? 0.09 : 0);
    if (m >= 18 && pair === P1 && biz) mg -= 0.1; if (m >= 18 && pair === P2 && !biz) mg -= 0.16;
    const k = dIx(m, r, h, p); S[k] += s; Pf[k] += s * mg; N[k] += 1; MS[k] += mg;
  }
  return { S, Pf, N, MS, P1, P2, hot, star };
}
// шүүлтүүр f = {r, c, h (−1 = бүгд), m0, m1 (сарын [m0, m1))}; by(m, r, h, p) → бүлгийн индекс | −1
function dAgg(D, f, by, nb) {
  const o = Array.from({ length: nb }, () => ({ s: 0, p: 0, n: 0, ms: 0 }));
  for (let m = f.m0; m < f.m1; m++) for (let r = 0; r < 5; r++) { if (f.r >= 0 && r !== f.r) continue;
    for (let h = 0; h < 3; h++) { if (f.h >= 0 && h !== f.h) continue; for (let p = 0; p < 12; p++) { if (f.c >= 0 && Math.floor(p / 3) !== f.c) continue;
      const k = dIx(m, r, h, p); if (!D.N[k]) continue; const g = by(m, r, h, p); if (g < 0) continue; const q = o[g]; q.s += D.S[k]; q.p += D.Pf[k]; q.n += D.N[k]; q.ms += D.MS[k]; } } }
  return o;
}
const dVal = (q, ms) => !q.n ? NaN : ms === "sales" ? q.s : ms === "profit" ? q.p : ms === "margin" ? q.p / q.s : ms === "orders" ? q.n : q.s / q.n;
const dRowAvg = (q) => (q.n ? q.ms / q.n : NaN);
function dashQs(D, seed) {
  const R = rx(hash(seed, "dq")), all = { r: -1, c: -1, h: -1, m0: 0, m1: 24 }, Q = [];
  // хариултын 5 хувилбар: зөв + урхи (байвал) + санамсаргүй бусад; дараалал seed-ээс
  const opts5 = (good, trap, pool) => { const o = [good]; if (trap != null && trap !== good) o.push(trap); for (const v of R.shuffle(pool.slice())) if (o.length < 5 && !o.includes(v)) o.push(v);
    while (o.length < 5) o.push("—"); return R.shuffle(o.map((v, i) => [v, i === 0])); };
  const mk = (text, good, trap, pool, need, fmt = (v) => v) => { const o = opts5(good, trap, pool); Q.push({ text, opts: o.map((q) => (q[0] === "—" ? "—" : fmt(q[0]))), ans: o.findIndex((q) => q[1]), need }); };
  // 1. сүүлийн 6 сард өмнөх жилийн мөн үеэс маржин хамгийн их буурсан бүс–ангиллын хос (жинлэсэн) — урхи: мөрийн маржины дундаж
  const pr = (f) => dAgg(D, f, (m, r, h, p) => r * 4 + Math.floor(p / 3), 20), a1 = pr({ ...all, m0: 18 }), a0 = pr({ ...all, m0: 6, m1: 12 });
  const dw = a1.map((q, i) => dVal(q, "margin") - dVal(a0[i], "margin")), dr = a1.map((q, i) => dRowAvg(q) - dRowAvg(a0[i]));
  const amin = (v) => v.reduce((b, x, i) => (x < v[b] ? i : b), 0), pn = (i) => `${DS.R[Math.floor(i / 4)]} – ${DS.C[i % 4]}`, g1 = amin(dw), t1 = amin(dr);
  mk("Сүүлийн 6 сард өмнөх жилийн мөн үетэй харьцуулахад маржин % хамгийн их буурсан бүс–ангиллын хос аль вэ?", g1, t1, [...Array(20).keys()], 7, pn);
  // 2. сүүлийн 12 сард онлайн борлуулалт өмнөх жилээс хамгийн их өссөн бүс
  const on1 = dAgg(D, { ...all, h: 1, m0: 12 }, (m, r) => r, 5), on0 = dAgg(D, { ...all, h: 1, m1: 12 }, (m, r) => r, 5), gr = on1.map((q, i) => q.s / Math.max(1, on0[i].s) - 1);
  mk("Сүүлийн 12 сард онлайн сувгийн борлуулалт өмнөх жилээс хамгийн их өссөн бүс аль вэ?", gr.indexOf(Math.max(...gr)), null, [0, 1, 2, 3, 4], 3, (i) => DS.R[i]);
  // 3. сүүлийн 12 сарын АШГААР шилдэг бүтээгдэхүүн (урхи: борлуулалтаар шилдэг)
  const pp = dAgg(D, { ...all, m0: 12 }, (m, r, h, p) => p, 12), byP = pp.map((q) => q.p), byS = pp.map((q) => q.s), top = (v) => v.indexOf(Math.max(...v));
  const rk = [...Array(12).keys()].sort((a, b) => byS[b] - byS[a] || a - b);
  mk("Сүүлийн 12 сарын АШГААР хамгийн өндөр бүтээгдэхүүн аль вэ?", top(byP), top(byS), rk.slice(0, 6), 2, (i) => DS.P[i]);
  // 4. {ангилал}-ын бүх хугацааны борлуулалтын хэдэн хувийг {бүс} эзэлдэг вэ? (нийт дүнд эзлэх %)
  const c4 = R.int(0, 3), r4 = R.int(0, 4), sh = dAgg(D, { ...all, c: c4 }, (m, r) => r, 5), tot = st.sum(sh.map((q) => q.s)), v4 = Math.round(1000 * sh[r4].s / tot) / 10;
  const p4 = [-6, -3, 3, 6, 9, 12].map((d) => Math.round((v4 + d) * 10) / 10).filter((v) => v > 0);
  mk(`${DS.C[c4]} ангиллын бүх хугацааны борлуулалтын хэдэн хувийг ${DS.R[r4]} эзэлдэг вэ?`, v4, null, p4, 2, (v) => nf(v, 1) + " %");
  // 5. сүүлийн 6 сард {бүс}-д дундаж сагс хамгийн их ангилал–сувгийн хос (урхи: борлуулалтаар хамгийн их)
  const r5 = R.int(0, 4), cc = dAgg(D, { ...all, r: r5, m0: 18 }, (m, r, h, p) => Math.floor(p / 3) * 3 + h, 12), bk = cc.map((q) => (q.n >= 2 ? q.s / q.n : -1)), bs = cc.map((q) => q.s);
  mk(`Сүүлийн 6 сард дундаж сагс (≥ 2 захиалгатай) хамгийн их ангилал–сувгийн хос аль вэ? (бүс: ${DS.R[r5]})`, top(bk), top(bs), [...Array(12).keys()].filter((i) => bk[i] > 0), 3,
    (i) => `${DS.C[Math.floor(i / 3)]} – ${DS.H[i % 3]}`);
  return { Q, g1, t1, dw, dr };
}
function dashData(seed) {
  for (let k = 0; k < 20; k++) { const D = dashGen(seed + k), q = dashQs(D, seed); if ((q.g1 === D.P1 && q.t1 === D.P2) || k === 19) return Object.assign(D, q, { tries: k + 1 }); }
}

M.dash = (X, K, B) => {
  const st0 = () => ({ seed: 1, task: 0, ok: [-1, -1, -1, -1, -1], acts: [0, 0, 0, 0, 0] }); let S = st0(), D = null, Ds = -1;
  const FK = ["reg", "cat", "chan", "per", "meas", "calc", "tile"], PER = { all: [0, 24], y12: [12, 24], m6: [18, 24] };
  const data = () => { if (Ds !== S.seed) { D = dashData(S.seed); Ds = S.seed; } return D; };
  const F = () => { const [m0, m1] = PER[X.p.per] || PER.all; return { r: X.p.reg === "all" ? -1 : clamp(+X.p.reg | 0, 0, 4), c: X.p.cat === "all" ? -1 : clamp(+X.p.cat | 0, 0, 3),
    h: X.p.chan === "all" ? -1 : clamp(+X.p.chan | 0, 0, 2), m0, m1 }; };
  const ms = () => (DS.MS.includes(X.p.meas) ? X.p.meas : "sales"), calc = () => (["none", "yoy", "share"].includes(X.p.calc) ? X.p.calc : "none");
  const ratio = () => ms() === "margin" || ms() === "basket";
  const fmtV = (v, m = ms()) => (!Number.isFinite(v) ? "өгөгдөлгүй" : m === "margin" ? pct(v, 1) : m === "orders" ? nfi(v) : money(v));
  // тооцоолсон талбар: yoy — өмнөх жилийн мөн үеэс (маржинд п.п.), share — хавтангийн нийтэд эзлэх % (зөвхөн нэмэгддэг хэмжигдэхүүнд)
  function series(f, by, nb) {
    const m = ms(), c = calc(), cur = c === "yoy" ? { ...f, m0: Math.max(12, f.m0) } : f, A = dAgg(D, cur, by, nb), v = A.map((q) => dVal(q, m));
    if (c === "yoy") { const P = dAgg(D, { ...cur, m0: cur.m0 - 12, m1: cur.m1 - 12 }, (mm, r, h, p) => by(mm + 12, r, h, p), nb); return { v: v.map((x, i) => { const y = dVal(P[i], m); return m === "margin" ? x - y : x / y - 1; }), A, u: m === "margin" ? "pp" : "g" }; }
    if (c === "share" && !ratio()) { const t = st.sum(v.filter(Number.isFinite)); return { v: v.map((x) => x / t), A, u: "s" }; }
    return { v, A, u: "" };
  }
  const fmtS = (v, u) => (!Number.isFinite(v) ? "—" : u === "pp" ? sgn(v * 100, 1) + " п.п." : u === "g" ? sgn(v * 100, 1) + " %" : u === "s" ? pct(v, 1) : fmtV(v));
  const K3 = { r: [[0, -1.12], [0, 1.12], [1.75, 0], [-1.75, 0], [0, 0]] };
  // 3D: ард 4 хавтан + асуултын хавтантай самбар, урд нь 5 бүсийн жижиг газрын зураг (өндөр = хэмжигдэхүүн)
  K.put(K.plate(5.8, 3.5, "#dbe3ec"), 0, -0.12, 2.15);
  const MP = B.map({ cells: DS.R.map((n, i) => ({ id: "r" + i, at: [K3.r[i][0], 2.15 + K3.r[i][1]], w: 1.5, d: 0.95, c: "#93c5fd", h: 0.2, n: n.replace(" бүс", "") })) });
  const DB = B.dash({ w: 14, h: 6.4, at: [0, 0, -2.6], y: 0.35, cols: 3, rows: 2, title: "Худалдааны сүлжээний самбар" });
  const T = [DB.tile(0, 0, 2, 1, null, "Сараар"), DB.tile(2, 0, 1, 1, null, "Бүсээр"), DB.tile(0, 1, 1, 1, null, "Ангилал × суваг"), DB.tile(1, 1, 1, 1, null, "Шилдэг бүтээгдэхүүн"),
    DB.tile(2, 1, 1, 1, null, "Асуулт")];
  const score = () => { let s = 0; for (let i = 0; i < 5; i++) { if (S.ok[i] === 1) s += 1; s -= 0.1 * Math.max(0, S.acts[i] - D.Q[i].need - 2) * (S.ok[i] >= 0 ? 1 : 0); } return Math.max(0, s); };
  function draw() {
    data(); const f = F(), m = ms(), u0 = calc(), nm = DS.MN[m] + (u0 === "yoy" ? (m === "margin" ? " (өөрчлөлт)" : " (өсөлт)") : u0 === "share" && !ratio() ? " (эзлэх %)" : "");
    const mon = series({ ...f, m0: 0, m1: 24 }, (mm) => mm, 24), reg = series({ ...f, r: -1 }, (mm, r) => r, 5), hc = series({ ...f, c: -1, h: -1 }, (mm, r, h, p) => Math.floor(p / 3) * 3 + h, 12);
    const tp = series(f, (mm, r, h, p) => p, 12), cur = dAgg(D, f, () => 0, 1)[0];
    T[0].set((c, x, y, w, h) => { const pts = mon.v.map((v, i) => [i + 1, v]).filter((q) => Number.isFinite(q[1]));
      if (!pts.length) { KIT.tx(c, "өгөгдөлгүй", x + w / 2, y + h / 2, { s: 26, a: "center", c: "#94a3b8" }); return; }
      B.draw.lines(c, x, y, w, h, [{ n: nm, pts, c: BLU, w: 3, dots: 4 }], { s: 17, xr: [1, 24], band: [{ x0: f.m0 + 0.5, x1: f.m1 + 0.5, c: "rgba(37,99,235,.10)" }], xl: "сар (1–24; цэнхэр — хугацааны шүүлтүүр)",
        yf: (v) => (mon.u || m === "margin" ? nf(v * 100, 0) : short(v)) }); });
    T[1].set((c, x, y, w, h) => { if (!reg.A.some((q) => q.n)) { KIT.tx(c, "өгөгдөлгүй", x + w / 2, y + h / 2, { s: 26, a: "center", c: "#94a3b8" }); return; }
      B.draw.cols(c, x, y, w, h, DS.R.map((n, i) => [n.replace(" бүс", ""), Number.isFinite(reg.v[i]) ? reg.v[i] : 0, f.r < 0 || f.r === i ? BLU : "#cbd5e1"]),
        { s: 16, vals: true, fmt: (v) => (reg.u || m === "margin" ? nf(v * 100, 1) : short(v)) }); });
    T[2].set((c, x, y, w, h) => { const lw = w * 0.3, th = 26, cw = (w - lw) / 3, rh = (h - th) / 4, vv = hc.v.filter(Number.isFinite);
      DS.H.forEach((n, j) => KIT.tx(c, n, x + lw + cw * (j + 0.5), y + th / 2, { s: 16, a: "center", w: f.h === j ? 800 : 600, c: f.h === j ? BLU : "#334155", max: cw - 4 }));
      DS.C.forEach((n, i) => { KIT.tx(c, n, x, y + th + rh * (i + 0.5), { s: 16, w: f.c === i ? 800 : 600, c: f.c === i ? BLU : "#334155", max: lw - 6 });
        for (let j = 0; j < 3; j++) { const v = hc.v[i * 3 + j], lo = Math.min(...vv), hi = Math.max(...vv), sel = (f.c < 0 || f.c === i) && (f.h < 0 || f.h === j);
          c.fillStyle = !Number.isFinite(v) ? "#f1f5f9" : mixc(ramp(hi > lo ? (v - lo) / (hi - lo) : 0.5, "cool"), "#ffffff", sel ? 0 : 0.65); c.fillRect(x + lw + cw * j + 1, y + th + rh * i + 1, cw - 2, rh - 2);
          KIT.tx(c, Number.isFinite(v) ? (hc.u ? fmtS(v, hc.u) : m === "margin" ? pct(v, 0) : short(v)) : "—", x + lw + cw * (j + 0.5), y + th + rh * (i + 0.5), { s: 16, a: "center", c: "#0f172a", halo: "#ffffff", hw: 4, max: cw - 6 }); } }); });
    T[3].set((c, x, y, w, h) => { const ix = [...Array(12).keys()].filter((i) => Number.isFinite(tp.v[i])).sort((a, b) => tp.v[b] - tp.v[a] || a - b).slice(0, 6);
      if (!ix.length) { KIT.tx(c, "өгөгдөлгүй", x + w / 2, y + h / 2, { s: 26, a: "center", c: "#94a3b8" }); return; } const mx = Math.max(1e-9, ...ix.map((i) => Math.abs(tp.v[i])));
      KIT.bars(c, x, y, w, h, ix.map((i) => [DS.P[i], Math.abs(tp.v[i]) / mx, tp.v[i] < 0 ? RED : BLU, fmtS(tp.v[i], tp.u)]), { s: 16, lw: 0.4 }); });
    T[4].set((c, x, y, w, h) => { const q = D.Q[S.task]; let yy = KIT.wrap(c, `${S.task + 1}/5. ${q.text}`, x + 2, y + 14, w - 4, 22, { s: 17, w: 700 }, 5);
      q.opts.forEach((o, i) => { const done = S.ok[S.task] >= 0, col = done && i === q.ans ? GRN : done && i === AIX(X.p.answer) ? RED : "#334155";
        KIT.tx(c, `${LT[i]}) ${o}`, x + 6, yy + 4, { s: 16, c: col, w: i === AIX(X.p.answer) ? 800 : 600, max: w - 10 }); yy += 22; });
      KIT.tx(c, `Оноо ${nf(score(), 1)} · үйлдэл ${S.acts[S.task]}`, x + 2, y + h - 10, { s: 16, w: 800, c: PUR, max: w - 4 }); });
    const rv = series({ ...f, r: -1 }, (mm, r) => r, 5).v, rmx = Math.max(1e-9, ...rv.filter(Number.isFinite).map(Math.abs));
    DS.R.forEach((_, i) => MP.set("r" + i, { h: 0.06 + 0.5 * (Number.isFinite(rv[i]) ? Math.abs(rv[i]) / rmx : 0), c: f.r < 0 || f.r === i ? (rv[i] < 0 ? "#fca5a5" : "#60a5fa") : "#cbd5e1" }));
    DB.dirty(); chart(mon, reg, hc, tp); ui(cur);
  }
  function chart(mon, reg, hc, tp) {
    const tl = ["mon", "reg", "hc", "top"].includes(X.p.tile) ? X.p.tile : "mon", m = ms(), u = mon.u, y = DS.MN[m] + (u === "pp" ? ", п.п." : u ? ", %" : m === "margin" ? ", %" : "");
    const cv = (v, uu) => (uu ? v * 100 : m === "margin" ? v * 100 : v);
    if (tl === "mon") { X.bars(null); X.chartCfg({ x: "Сар", y, type: "both", series: [{ n: DS.MN[m], c: BLU }], xr: [1, 24] }); X.plotSet(0, mon.v.map((v, i) => [i + 1, cv(v, u)]).filter((q) => Number.isFinite(q[1]))); return; }
    X.chartCfg({ x: tl === "reg" ? "Бүс" : tl === "hc" ? "Ангилал × суваг" : "Бүтээгдэхүүн", y, type: "line", series: [{ n: DS.MN[m], c: BLU }] });
    if (tl === "reg") X.bars(DS.R.map((n, i) => [n.replace(" бүс", ""), fin(cv(reg.v[i], reg.u)), BLU]));
    else if (tl === "hc") X.bars(hc.v.map((v, i) => [`${DS.C[Math.floor(i / 3)].slice(0, 4)}/${DS.H[i % 3].slice(0, 3)}`, fin(cv(v, hc.u)), [BLU, ORG, GRN][i % 3]]));
    else X.bars([...Array(12).keys()].filter((i) => Number.isFinite(tp.v[i])).sort((a, b) => tp.v[b] - tp.v[a] || a - b).slice(0, 6).map((i) => [DS.P[i], fin(cv(tp.v[i], tp.u)), BLU]));
  }
  function ui(cur) {
    const q = D.Q[S.task], li = q.opts.map((o, i) => `<li${S.ok[S.task] >= 0 && i === q.ans ? ' class="ok"' : ""}><b>${LT[i]})</b> ${esc(o)}</li>`).join("");
    const stt = D.Q.map((_, i) => (S.ok[i] === 1 ? "✓" : S.ok[i] === 0 ? "✗" : i === S.task ? "●" : "○")).join(" ");
    K.ui(`<p style="margin:0 0 4px"><b>Асуулт ${S.task + 1}/5:</b> ${esc(q.text)}</p><ol style="margin:0 0 4px;padding-left:4px;list-style:none">${li}</ol>`
      + `<p class="lab-muted" style="margin:0">Явц: ${stt} · шүүлтүүрт ${nfi(cur.n)} гүйлгээ · ${esc(DS.MN[ms()])}: ${esc(fmtV(dVal(cur, ms())))}</p>`);
  }
  function verdict() {
    const nOk = S.ok.filter((v) => v === 1).length;
    const g = D.g1, t = D.t1, pn = (i) => `${DS.R[Math.floor(i / 4)]} – ${DS.C[i % 4]}`;
    const why = `${esc(pn(g))} хосын жинлэсэн маржин ${sgn(D.dw[g] * 100, 1)} п.п. буурсан нь хамгийн их; мөрийн маржины дунджаар бол ${esc(pn(t))} (${sgn(D.dr[t] * 100, 1)} п.п.) гарна — `
      + `тэнд жижиг захиалгын маржин унасан ч борлуулалтад эзлэх жин бага (жинлэсэн ${sgn(D.dw[t] * 100, 1)} п.п.). Маржин % = Σашиг / Σборлуулалт.`;
    return `<b>Самбарын даалгавар дууслаа:</b> ${nOk}/5 зөв, оноо ${nf(score(), 1)} (илүү үйлдэл бүр −0.1).<br>`
      + `Нийт шүүлтүүрийн өөрчлөлт ${S.acts.reduce((a, b) => a + b, 0)}; асуулт бүрийн хамгийн бага: ${D.Q.map((q) => q.need).join(", ")}.<br><b>Яагаад:</b> ${why}`;
  }
  return {
    title: "Холбогдсон шүүлтүүртэй самбар: 5 бизнесийн асуулт",
    goal: "Худалдааны сүлжээний 3 000 гүйлгээгээр 4 хавтантай самбарыг шүүж, тооцоолсон талбар (өсөлт, эзлэх хувь) нэмэн <b>5 асуултад</b> хариулна. Оноо = зөв хариулт − 0.1·илүү үйлдэл.",
    kit: ["Самбар: сараар шугам, бүсээр багана, ангилал × суваг дулааны зураг, шилдэг бүтээгдэхүүн", "5 бүсийн 3D газрын зураг (өндөр = хэмжигдэхүүн)", "Шүүлтүүр: бүс, ангилал, суваг, хугацаа"],
    theory: "<p><b>Хэмжигдэхүүн:</b> борлуулалт Σs, ашиг Σp, <b>маржин % = Σp / Σs</b> (мөр бүрийн маржины энгийн дундаж нь жижиг гүйлгээнд том жин өгч буруу дүгнэлтэд хүргэнэ), "
      + "захиалга n, дундаж сагс = Σs / n.</p><p><b>Тооцоолсон талбар:</b> өмнөх жилээс өсөлт = (Σ<sub>одоо</sub> / Σ<sub>өмнөх жилийн мөн үе</sub>) − 1; маржинд зөрүүг п.п.-ээр; "
      + "нийт дүнд эзлэх % = утга / хавтангийн нийт (зөвхөн нэмэгддэг хэмжигдэхүүнд).</p><p><b>Холбогдсон шүүлтүүр:</b> бүс, ангилал, суваг, хугацааны сонголт бусад хавтанг шүүнэ; "
      + "хавтан өөрийн хэмжээсийн сонголтыг тодруулна. Шүүлтүүрт гүйлгээ үлдэхгүй бол «өгөгдөлгүй».</p>",
    steps: ["Асуултыг уншаад хэрэгтэй хэмжигдэхүүн, хугацааг сонго.", "Шүүлтүүрээр (бүс, ангилал, суваг) хавтангуудыг холбоотойгоор шүү.",
      "Тооцоолсон талбарыг (өсөлт, эзлэх %) хэрэглэ.", "Хариултаа сонгоод «Шалгах» дар.", "«Дараагийн» асуулт руу шилжиж 5 асуултыг дуусга."],
    params: [{ k: "reg", n: "Бүс", opts: [["all", "Бүх бүс"], ...DS.R.map((n, i) => [String(i), n])], v: "all" },
      { k: "cat", n: "Ангилал", opts: [["all", "Бүх ангилал"], ...DS.C.map((n, i) => [String(i), n])], v: "all" },
      { k: "chan", n: "Суваг", opts: [["all", "Бүх суваг"], ...DS.H.map((n, i) => [String(i), n])], v: "all" },
      { k: "per", n: "Хугацаа", opts: [["all", "Бүх 24 сар"], ["y12", "Сүүлийн 12 сар"], ["m6", "Сүүлийн 6 сар"]], v: "all" },
      { k: "meas", n: "Хэмжигдэхүүн", opts: DS.MS.map((k) => [k, DS.MN[k]]), v: "sales" },
      { k: "calc", n: "Тооцоолсон талбар", opts: [["none", "Үгүй"], ["yoy", "Өмнөх жилээс өсөлт %"], ["share", "Нийт дүнд эзлэх %"]], v: "none" },
      { k: "tile", n: "Графикт харуулах хавтан", opts: [["mon", "Сараар"], ["reg", "Бүсээр"], ["hc", "Ангилал × суваг"], ["top", "Шилдэг бүтээгдэхүүн"]], v: "mon" },
      { k: "answer", n: "Хариулт", opts: ANS, v: "a" }],
    actions: [{ k: "check", n: "Шалгах", icon: "check", pri: true }, { k: "next", n: "Дараагийн", icon: "play" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Сар", y: "Борлуулалт", type: "both", series: [{ n: "Борлуулалт", c: BLU }], xr: [1, 24] },
    cols: ["Асуулт", "Хариулт", "Зөв", "Үр дүн", "Үйлдэл", "Оноо"],
    view: B.stage(14.4, 6.4, { h: 6.8 }),
    reset() { S = st0(); S.seed = seed0(); X.result(null); draw(); },
    onParam(k) { if (FK.includes(k) && k !== "tile" && S.ok[S.task] < 0) S.acts[S.task] = Math.min(999, S.acts[S.task] + 1); if (k === "calc") X.step(2); else if (k !== "answer") X.step(1); draw(); },
    onAction(k) {
      data();
      if (k === "check") {
        if (S.ok[S.task] >= 0) { X.note("Энэ асуулт шалгагдсан — «Дараагийн» дарна уу"); return; }
        const q = D.Q[S.task], a = AIX(X.p.answer); S.ok[S.task] = a === q.ans ? 1 : 0;
        X.row([S.task + 1, `${LT[a]}) ${q.opts[a]}`, `${LT[q.ans]}) ${q.opts[q.ans]}`, S.ok[S.task] ? "зөв" : "буруу", S.acts[S.task], +score().toFixed(1)]);
        X.note(S.ok[S.task] ? "Зөв!" : `Буруу — зөв нь ${LT[q.ans]}) ${q.opts[q.ans]}`, !S.ok[S.task]); X.step(3);
        if (S.ok.every((v) => v >= 0)) { X.result(verdict()); X.step(4); } draw();
      } else if (k === "next") {
        if (S.ok.every((v) => v >= 0)) { X.note("Бүх асуулт шалгагдсан — «Шинэ өгөгдөл»-өөр дахин эхэлнэ"); return; }
        do S.task = (S.task + 1) % 5; while (S.ok[S.task] >= 0); X.setParam("answer", "a"); draw();
      } else if (k === "new") { S = st0(); S.seed = seed0(); X.clearRows(); X.result(null); X.setParam("answer", "a"); draw(); }
    },
    read() { data(); const cur = dAgg(D, F(), () => 0, 1)[0]; return [["Асуулт", `${S.task + 1} / 5`], ["Зөв хариулт", `${S.ok.filter((v) => v === 1).length} / ${S.ok.filter((v) => v >= 0).length}`],
      ["Оноо", nf(score(), 1)], ["Энэ асуултын үйлдэл", nfi(S.acts[S.task])], [DS.MN[ms()] + " (шүүлтүүрт)", fmtV(dVal(cur, ms()))], ["Гүйлгээ (шүүлтүүрт)", nfi(cur.n)]]; },
    busy: () => false,
    snap: () => ({ seed: S.seed, task: S.task, ok: S.ok.slice(), acts: S.acts.slice() }),
    load(s) {
      const n = st0(); keep(n, s); n.seed = Math.floor(fin(+n.seed, 1)); if (!(n.seed >= 1 && n.seed <= 4294967295)) return;
      n.task = clamp(Math.round(fin(+n.task)), 0, 4); n.ok = Array.from({ length: 5 }, (_, i) => clamp(Math.round(fin(+n.ok?.[i], -1)), -1, 1));
      n.acts = Array.from({ length: 5 }, (_, i) => clamp(Math.round(fin(+n.acts?.[i])), 0, 999)); S = n; K.settle(); draw();
    },
  };
};
M.dash.model = { DS, data: dashData, agg: dAgg, val: dVal };

/* ======================= kpi — хэмжүүр ба шүүлтийн хүрээ [Ш] =======================
   Одны схем: Баримт (өдөр × бүтээгдэхүүн × дэлгүүр; 2 жил, 2-р он data.last өдрөөр дуусна), хэмжээс Огноо, Бүтээгдэхүүн (ангилалд 1–3), Дэлгүүр (6, 3 бүс);
   Төсөв — сар × ангилал (өөр мөхлөг). Цуваа бүрийн өдрийн нийлбэрийг угтвар нийлбэрээр хадгална → дурын хугацааны нийлбэр O(1).
   Хүрээ = он × сар × бүс ∩ [0, last]. Хэмжүүр: нийт; оны эхнээс = 1-р сарын 1 → хүрээний СҮҮЛИЙН огноо; өмнөх жилийн мөн үе = [d0 − 365, d1 − 365] (1-р онд «—»);
   өсөлт; 3 сарын гулсах дундаж (хүрээний сүүлийн сараар төгсөх 3 сар); төсвийн зөрүү (төсвийг сарын өдрөөр хувааж хүрээнд таарсныг); нийт дүнд эзлэх %.
   Нийт мөр = хэмжүүрийг нийт хүрээнд ДАХИН тооцсон (харьцааны дундаж биш). Зөв холбоос: Төсөв ← Огноо (сар), Бүтээгдэхүүн (ангилал) нэгээс олон — дэлгүүр,
   бүсээр задрахгүй («—»). Буруу: Төсөв ↔ Баримт олноос олон → ангиллын төсөв (бүтээгдэхүүний тоо × хүрээний дэлгүүрийн тоо) дахин тоологдоно. */
const KQ = { RG: ["Хойд бүс", "Төв бүс", "Өмнөд бүс"], ML: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
  MS: [["tot", "Нийт борлуулалт"], ["ytd", "Оны эхнээс"], ["py", "Өмнөх жилийн мөн үе"], ["gr", "Өсөлт %"], ["ma3", "3 сарын гулсах дундаж"], ["bud", "Төсвийн зөрүү %"],
    ["shr", "Нийт дүнд эзлэх %"]] };
KQ.M0 = KQ.ML.map((_, m) => KQ.ML.slice(0, m).reduce((a, b) => a + b, 0)); KQ.MON = KQ.ML.map((_, m) => `${m + 1}-р сар`); KQ.MONg = KQ.MON.map((n) => n + "ын");
KQ.RGg = KQ.RG.map((n) => n + "ийн");
const kMonth = (doy) => { let m = 11; while (m > 0 && KQ.M0[m] > doy) m--; return m; };
function kpiData(seed) {
  const R = rx(hash(seed, "kpi")), Rp = R.fork("str"), Rd = R.fork("day"), Rb = R.fork("bud"), np = [2, 2, 2, 2], a = Rp.int(0, 3), b = (a + 1 + Rp.int(0, 2)) % 4;
  np[a]++; np[b]--; const P = []; np.forEach((n, c) => { for (let j = 0; j < n; j++) P.push({ c, n: `${DS.C[c]} ${"АБВ"[j]}`, b: Rp.logn([90, 60, 45, 120][c] * 1e3, 0.3) }); });
  const S = Array.from({ length: 6 }, (_, i) => ({ r: Math.floor(i / 2), n: `Дэлгүүр ${i + 1}`, k: Rp.logn(1, 0.25) })), last = 365 + Rp.int(240, 330);
  const g = Rp.shuffle([-0.06, 0.04, 0.12, 0.22]), sea = Array.from({ length: 12 }, (_, m) => 1 + 0.18 * Math.cos(2 * Math.PI * (m - 11) / 12) + 0.06 * Rp.g());
  const pre = P.map((p) => S.map((s) => { const q = new Float64Array(731); let acc = 0;
    for (let d = 0; d < 730; d++) { const y = d >= 365 ? 1 : 0, m = kMonth(d % 365), dw = [1.25, 0.9, 0.9, 0.95, 1, 1.2, 1.35][d % 7];
      if (d <= last) acc += p.b * s.k * sea[m] * (y ? 1 + g[p.c] : 1) * dw * Math.exp(0.15 * Rd.g()); q[d + 1] = acc; } return q; }));
  const mSum = (c, y, m) => { let s = 0; P.forEach((p, i) => { if (p.c !== c) return; const a0 = y * 365 + KQ.M0[m], a1 = a0 + KQ.ML[m] - 1; S.forEach((_, j) => { s += pre[i][j][a1 + 1] - pre[i][j][a0]; }); }); return s; };
  const bud = Array.from({ length: 24 * 4 }, (_, k) => { const y = Math.floor(k / 48), m = Math.floor(k / 4) % 12, c = k % 4, base = mSum(c, 0, m);
    return Math.round(base * (y ? 1 + g[c] + 0.08 * Rb.g() + 0.04 : 1 + 0.06 * Rb.g()) / 1e5) * 1e5; });
  return { P, S, np, last, pre, bud, g };
}
// хүрээ: y (0/1), m (−1 = бүх сар), r (−1 = бүх бүс) → [d0, d1] (өгөгдөлд тайрсан) эсвэл null
function kRange(D, y, m) { const a = y * 365 + (m < 0 ? 0 : KQ.M0[m]), b = m < 0 ? y * 365 + 364 : a + KQ.ML[m] - 1, d1 = Math.min(b, D.last); return a <= d1 ? [a, d1] : null; }
const kSum = (D, ser, a, b) => { if (a < 0 || b < a) return 0; let s = 0; const e = Math.min(b, 729) + 1; for (const [i, j] of ser) s += D.pre[i][j][e] - D.pre[i][j][a]; return s; };
// төсөв: сар бүрийг хүрээнд таарсан өдрийн хувиар; fan(c) — категорийн төсөв хэд дахин тоологдох (зөв холбоост 1)
function kBud(D, cats, a, b, fan) { let s = 0; for (let gm = Math.floor(a / 365) * 12 + kMonth(a % 365); gm < 24; gm++) {
  const y = Math.floor(gm / 12), m = gm % 12, m0 = y * 365 + KQ.M0[m], m1 = m0 + KQ.ML[m] - 1; if (m0 > b) break; const ov = Math.min(b, m1) - Math.max(a, m0) + 1; if (ov <= 0) continue;
  for (const c of cats) s += D.bud[gm * 4 + c] * ov / KQ.ML[m] * fan(c); } return s; }
// нэг мөрийн (эсвэл нийт мөрийн) бүх хэмжүүр; it = {ser: [[бүтээгдэхүүн, дэлгүүр] …], cats, rg: [d0, d1], ytd0, store: bool}
function kCell(D, it, o) {
  const [a, b] = it.rg, tot = kSum(D, it.ser, a, b), y = Math.floor(a / 365), ytd = kSum(D, it.ser, y * 365, b), py = y ? kSum(D, it.ser, a - 365, b - 365) : NaN;
  const gm = y * 12 + kMonth(b % 365); let ma3 = NaN; if (gm >= 2) { let s = 0; for (let k = gm - 2; k <= gm; k++) { const yy = Math.floor(k / 12), m0 = yy * 365 + KQ.M0[k % 12];
    s += kSum(D, it.ser, m0, Math.min(m0 + KQ.ML[k % 12] - 1, b)); } ma3 = s / 3; }
  const ns = new Set(it.ser.map((q) => q[1])).size, wrong = o.rel === "bad";
  const bud = !wrong && (it.store || o.r >= 0) ? NaN : kBud(D, it.cats, a, b, (c) => (wrong ? (it.store ? D.np[c] : D.np[c] * ns) : 1));
  return { tot, ytd, py, gr: py > 0 ? tot / py - 1 : NaN, ma3, bud, bv: bud > 0 ? tot / bud - 1 : NaN };
}
function kpiEval(D, o) { // o = {meas, rows, y, m, r, rel, ratio}
  const rg = kRange(D, o.y, o.m), stores = D.S.map((s, j) => j).filter((j) => o.r < 0 || D.S[j].r === o.r), all = [];
  D.P.forEach((p, i) => stores.forEach((j) => all.push([i, j])));
  if (!rg) return { rows: [], tot: null, ns: stores.length, empty: true };
  let items;
  if (o.rows === "cat") items = DS.C.map((n, c) => ({ n, ser: all.filter((q) => D.P[q[0]].c === c), cats: [c], rg }));
  else if (o.rows === "store") items = stores.map((j) => ({ n: D.S[j].n, ser: all.filter((q) => q[1] === j), cats: [0, 1, 2, 3], rg, store: true }));
  else items = (o.m < 0 ? [...Array(12).keys()] : [o.m]).map((m) => ({ n: KQ.MON[m], ser: all, cats: [0, 1, 2, 3], rg: kRange(D, o.y, m) })).filter((q) => q.rg);
  const rows = items.map((it) => ({ n: it.n, ...kCell(D, it, o) })), T = kCell(D, { ser: all, cats: [0, 1, 2, 3], rg }, o), sum = st.sum(rows.map((q) => q.tot));
  rows.forEach((q) => { q.shr = sum > 0 ? q.tot / sum : NaN; }); T.shr = 1;
  const avg = (k) => st.mean(rows.map((q) => q[k]).filter(Number.isFinite));
  if (o.ratio === "avg") { T.gr = rows.some((q) => Number.isFinite(q.gr)) ? avg("gr") : NaN; T.bv = rows.some((q) => Number.isFinite(q.bv)) ? avg("bv") : NaN; T.shr = avg("shr"); }
  // буруу холбоос: мөрийн төсвийн нийлбэр нь нийт мөрөөс өөр байж болно (дэлгүүрээр — ангилал бүр давхар)
  const bOk = kCell(D, { ser: all, cats: [0, 1, 2, 3], rg }, { ...o, rel: "ok", r: -1 }).bud;
  return { rows, tot: T, ns: stores.length, fan: bOk > 0 && Number.isFinite(T.bud) ? T.bud / bOk : 1, rg, sumRows: sum };
}
function kpiTasks(D, seed) {
  const R = rx(hash(seed, "kt")), lm = kMonth(D.last % 365), m1 = R.int(2, Math.min(8, lm - 1)), r1 = R.int(0, 2), m2 = R.int(1, lm - 1), m3 = R.int(0, lm - 1), c4 = R.int(0, 3);
  const ev = (o) => kpiEval(D, { meas: "tot", rows: "cat", y: 1, m: -1, r: -1, rel: "ok", ratio: "sum", ...o });
  const t1 = ev({ m: m1, r: r1 }).tot.ytd, t2 = ev({ m: m2 }).tot.gr, t3 = ev({ m: m3 }).tot.bv, f4 = D.np[c4] * 6;
  const cand = [...new Set([f4, D.np[c4], 6, 2 * f4, f4 + 6, Math.max(1, f4 - 6), 3, 12, 18, 24])].filter((v) => v > 0).slice(0, 5), opts = R.shuffle(cand.slice());
  return [{ k: "ytd", text: `2-р онд ${KQ.RGg[r1]} оны эхнээс өссөн борлуулалт ${money(t1)} болсон сарыг ол (хэмжүүр, он, сар, бүсийг тохируул).`, m: m1, r: r1, v: t1 },
    { k: "gr", text: `2-р оны ${KQ.MONg[m2]} өсөлт %-ийг ангиллаар задлахад НИЙТ мөр ${pct(t2, 1)} гарах ёстой — мөр, нийт мөрийн нэгтгэлийг зөв тохируул.`, m: m2, v: t2 },
    { k: "bud", text: `2-р оны ${KQ.MONg[m3]} төсвийн зөрүү (бүх бүс) ${pct(t3, 1)} гарах тохиргоог ол — холбоосыг шалга.`, m: m3, v: t3 },
    { k: "fan", text: `Буруу (олноос олон) холбоост ${DS.C[c4]} ангиллын төсөв хэд дахин давхар тоологдох вэ? (бүх бүс)`, c: c4, opts: opts.map((v) => "×" + v), ans: opts.indexOf(f4) }];
}

M.kpi = (X, K, B) => {
  const st0 = () => ({ seed: 1, task: 0, ok: [-1, -1, -1, -1] }); let S = st0(), D = null, Ds = -1, TK = null;
  const data = () => { if (Ds !== S.seed) { D = kpiData(S.seed); TK = kpiTasks(D, S.seed); Ds = S.seed; } return D; };
  const O = () => ({ meas: KQ.MS.some((q) => q[0] === X.p.meas) ? X.p.meas : "tot", rows: ["cat", "store", "month"].includes(X.p.rows) ? X.p.rows : "cat", y: X.p.year === "1" ? 0 : 1,
    m: X.p.mon === "all" ? -1 : clamp(+X.p.mon | 0, 0, 11), r: X.p.reg === "all" ? -1 : clamp(+X.p.reg | 0, 0, 2), rel: X.p.rel === "bad" ? "bad" : "ok", ratio: X.p.ratio === "avg" ? "avg" : "sum" });
  const key = (k) => ({ tot: "tot", ytd: "ytd", py: "py", gr: "gr", ma3: "ma3", bud: "bv", shr: "shr" }[k]);
  const fmt = (k, v) => (!Number.isFinite(v) ? "—" : ["gr", "bud", "shr"].includes(k) ? pct(v, 1) : money(v));
  // 3D: схемийн диаграмм (урд), ард нь матриц тайлан + гэрлэн дохио
  const NDS = [["d", "Огноо", [0.3, 0.8]], ["p", "Бүтээгдэхүүн", [3.1, 2.8]], ["s", "Дэлгүүр", [-5.6, 2.5]], ["f", "Баримт", [-2.4, 1.8]], ["b", "Төсөв", [6.0, 1.6]]];
  K.put(K.plate(14.6, 3.1, "#dbe3ec"), 0.4, -0.12, 1.9);
  const NB = B.nodes(NDS.map(([id, n, at]) => ({ id, n, at, c: id === "f" ? BLU : id === "b" ? ORG : "#0891b2" })), [["d", "f"], ["p", "f"], ["s", "f"], ["d", "b"], ["p", "b"], ["f", "b"]], { v: 3 });
  const LK = { db: NB.G.l("d", "b"), pb: NB.G.l("p", "b"), fb: NB.G.l("f", "b") }, PS = Object.fromEntries(NDS.map((q) => [q[0], q[2]]));
  const lab = (a, b, t, f) => { const m = K.text(t, { h: 0.42, size: 64, color: "#0f172a", bg: "#fef9c3" });
    m.position.set(PS[a][0] + (PS[b][0] - PS[a][0]) * f, 0.62, PS[a][1] + (PS[b][1] - PS[a][1]) * f + 0.05); K.root.add(m); return m; };
  const LB = [["d", "f"], ["p", "f"], ["s", "f"], ["d", "b"], ["p", "b"]].flatMap(([a, b]) => [lab(a, b, "1", 0.22), lab(a, b, "∗", 0.78)]), LBad = [lab("f", "b", "∗", 0.14), lab("f", "b", "∗", 0.86)];
  const lamp = ["#ef4444", "#f59e0b", "#22c55e"].map((c, i) => { const q = K.mesh(K.ballGeo(), X.mat("#334155")); q.scale.setScalar(0.17); q.position.set(7.1, 1.55 - i * 0.42, 1.2); K.root.add(q); return q; });
  K.put(K.sculpt("kpitl", (s) => s.box(0.5, 1.4, 0.18, 0, 0.6, -0.12, "#1f2937").cyl(0.05, 0.05, 0.6, 0, 0, -0.12, "#64748b")), 7.1, 0, 1.2);
  const DB = B.dash({ w: 14, h: 6.2, at: [0, 0, -2.6], y: 0.5, cols: 3, rows: 2, title: "Матриц тайлан" });
  const T = [DB.tile(0, 0, 2, 2, null, "Тайлан"), DB.tile(2, 0, 1, 1, null, "Төсвийн гүйцэтгэл"), DB.tile(2, 1, 1, 1, null, "Даалгавар")];
  let E = null;
  function draw() {
    data(); const o = O(); E = kpiEval(D, o); const mk = key(o.meas), mn = KQ.MS.find((q) => q[0] === o.meas)[1], bad = o.rel === "bad";
    NB.state("b", bad ? "bad" : "ok"); LK.fb.g.visible = bad; LK.db.g.visible = LK.pb.g.visible = !bad; LBad.forEach((m) => { m.visible = bad; }); LB.slice(6).forEach((m) => { m.visible = !bad; });
    T[0].set((c, x, y, w, h) => { if (E.empty) { KIT.tx(c, "Энэ хүрээнд өгөгдөлгүй (2-р оны " + KQ.MONg[kMonth(D.last % 365)] + " " + (D.last % 365 - KQ.M0[kMonth(D.last % 365)] + 1) + "-нд дууссан)",
      x + w / 2, y + h / 2, { s: 20, a: "center", c: "#94a3b8", max: w - 10 }); return; }
      const cols = [o.rows === "cat" ? "Ангилал" : o.rows === "store" ? "Дэлгүүр" : "Сар", "Бодит", "Төсөв", mn], R2 = E.rows.map((q) => [q.n, fmt("tot", q.tot), fmt("tot", q.bud), fmt(o.meas, q[mk])]);
      R2.push([o.ratio === "avg" && ["gr", "bud", "shr"].includes(o.meas) ? "Нийт (дундаж)" : "Нийт", fmt("tot", E.tot.tot), fmt("tot", E.tot.bud), fmt(o.meas, E.tot[mk])]);
      B.draw.tablex(c, x, y, w, h, { cols, rows: R2, hl: (r) => (r === R2.length - 1 ? "#fef9c3" : null) }, { cw: [1.3, 1, 1, 1.1], rh: Math.min(46, h / (R2.length + 1)) }); });
    const bv = E.tot?.bv, light = !Number.isFinite(bv) ? null : bv >= 0 ? "ok" : bv > -0.05 ? "warn" : "err";
    T[1].set((c, x, y, w, h) => B.draw.kpi(c, x, y, w, h, { n: bad ? "Төсвийн зөрүү (буруу холбоос!)" : "Төсвийн зөрүү", v: fmt("bud", bv), d: Number.isFinite(bv) ? bv * 100 : null,
      df: E.fan > 1.001 ? `төсөв ×${nf(E.fan, 1)} давхар тоологдлоо` : Number.isFinite(bv) ? "бодит / төсөв − 1" : "төсөв энэ хүрээнд задрахгүй", light: light || undefined }));
    T[2].set((c, x, y, w, h) => { const q = TK[S.task]; let yy = KIT.wrap(c, `${S.task + 1}/4. ${q.text}`, x + 2, y + 14, w - 4, 22, { s: 17 }, 6);
      if (q.opts) q.opts.forEach((v, i) => { KIT.tx(c, `${LT[i]}) ${v}`, x + 6 + (i % 3) * (w / 3), yy + 4 + Math.floor(i / 3) * 22, { s: 16, w: i === AIX(X.p.answer) ? 800 : 600, max: w / 3 - 8 }); });
      KIT.tx(c, `Явц: ${S.ok.map((v, i) => (v === 1 ? "✓" : v === 0 ? "✗" : i === S.task ? "●" : "○")).join(" ")}`, x + 2, y + h - 10, { s: 17, w: 800, c: PUR }); });
    lamp.forEach((q, i) => { q.material = (light === "err" && i === 0) || (light === "warn" && i === 1) || (light === "ok" && i === 2) ? K.lit(["#ef4444", "#f59e0b", "#22c55e"][i], 1.4) : X.mat("#334155"); });
    DB.dirty();
    X.chartCfg({ x: o.rows === "cat" ? "Ангилал" : o.rows === "store" ? "Дэлгүүр" : "Сар", y: "Борлуулалт, сая ₮", type: "line", series: [{ n: "Бодит", c: BLU }, { n: "Төсөв", c: GRY }] });
    X.bars(E.rows.flatMap((q) => [[q.n.replace("-р сар", "").replace("Дэлгүүр ", "Д"), +(q.tot / 1e6).toFixed(2), BLU], ["төсөв", Number.isFinite(q.bud) ? +(q.bud / 1e6).toFixed(2) : 0, bad ? RED : GRY]]));
    ui();
  }
  function ui() { const q = TK[S.task];
    K.ui(`<p style="margin:0 0 4px"><b>Даалгавар ${S.task + 1}/4:</b> ${esc(q.text)}</p>` + (q.opts ? `<p style="margin:0">${q.opts.map((v, i) => `<b>${LT[i]})</b> ${esc(v)}`).join(" · ")}</p>` : "")
      + `<p class="lab-muted" style="margin:4px 0 0">Өгөгдөл 2-р оны ${esc(KQ.MONg[kMonth(D.last % 365)])} ${D.last % 365 - KQ.M0[kMonth(D.last % 365)] + 1}-нд дуусна. Бүтээгдэхүүн: `
      + `${D.np.map((n, c) => esc(DS.C[c]) + " " + n).join(", ")}; дэлгүүр 6 (бүс бүрд 2).</p>`); }
  function check() {
    const q = TK[S.task], o = O();
    if (q.k === "ytd") return o.meas === "ytd" && o.y === 1 && o.m === q.m && o.r === q.r;
    if (q.k === "gr") return o.meas === "gr" && o.y === 1 && o.m === q.m && o.rows === "cat" && o.ratio === "sum" && o.r < 0;
    if (q.k === "bud") return o.meas === "bud" && o.y === 1 && o.m === q.m && o.rel === "ok" && o.r < 0;
    return AIX(X.p.answer) === q.ans;
  }
  function verdict() {
    const q1 = TK[1], a = kpiEval(D, { meas: "gr", rows: "cat", y: 1, m: q1.m, r: -1, rel: "ok", ratio: "avg" }).tot.gr, b = kpiEval(D, { meas: "bud", rows: "cat", y: 1, m: TK[2].m, r: -1, rel: "bad", ratio: "sum" });
    return `<b>Даалгавар дууслаа:</b> ${S.ok.filter((v) => v === 1).length}/4 зөв.<br>Оны эхнээс өссөн дүн нь хүрээний сүүлийн огноо хүртэл хуримтлагдана; өмнөх жилийн мөн үе өдрөөр ижил хугацааг авна.<br>`
      + `<b>Яагаад:</b> ${esc(KQ.MONg[q1.m])} өсөлтийн нийт мөр нийлбэрийн харьцаагаар ${pct(q1.v, 1)}, ангиллын өсөлтийн энгийн дунджаар ${pct(a, 1)} — жижиг ангиллын хурдан өсөлтөд илүү жин өгдөг. `
      + `Буруу холбоост төсөв ×${nf(b.fan, 0)} дахин тоологдож, зөрүү ${pct(TK[2].v, 1)}-ийн оронд ${pct(b.tot.bv, 1)} болно.`;
  }
  return {
    title: "Хэмжүүр ба шүүлтийн хүрээ: одны схем",
    goal: "Баримт ба хэмжээсийн хүснэгтийг холбосон өгөгдлийн загвар дээр хэмжүүрүүдийг (оны эхнээс, өмнөх жилийн мөн үе, гулсах дундаж, төсвийн зөрүү) тооцож, "
      + "<b>4 даалгаварт</b> зорилтот утгыг гаргах тохиргоог олно.",
    kit: ["Одны схем: Баримт, Огноо, Бүтээгдэхүүн, Дэлгүүр, Төсөв (1 ба ∗ холбоос)", "Матриц тайлан (нийт мөртэй)", "Төсвийн гүйцэтгэлийн гэрлэн дохио"],
    theory: "<p><b>Шүүлтийн хүрээ:</b> хэмжүүр бүр мөрийн утга × шүүлтүүрээр (он, сар, бүс) тодорхойлогдсон хүрээнд тооцогдоно. <b>Оны эхнээс</b> = Σ(1-р сарын 1 … хүрээний сүүлийн огноо); "
      + "<b>өмнөх жилийн мөн үе</b> = Σ[d<sub>0</sub> − 365, d<sub>1</sub> − 365]; өсөлт = одоо / өмнөх − 1; 3 сарын гулсах дундаж = (M<sub>t−2</sub> + M<sub>t−1</sub> + M<sub>t</sub>) / 3; "
      + "төсвийн зөрүү = бодит / төсөв − 1.</p><p><b>Нийт мөр</b> нь мөрүүдийн нийлбэр биш — хэмжүүрийг нийт хүрээнд дахин тооцно: харьцааны хувьд Σa / Σb, харин "
      + "харьцааны энгийн дундаж (1/n)·Σ(a<sub>i</sub>/b<sub>i</sub>) өөр, ихэвчлэн буруу.</p><p><b>Мөхлөг ба холбоос:</b> төсөв сар × ангиллаар; түүнийг Огноо, Бүтээгдэхүүн хэмжээсээр "
      + "(1 → ∗) холбоно. Баримттай шууд олноос олон (∗ ↔ ∗) холбовол ангиллын төсөв түүнд хамаарах баримтын цуваа бүрд давхардаж тоологдоно.</p>",
    steps: ["Матриц тайлангийн мөрийг (ангилал, дэлгүүр, сар) ба хэмжүүрийг сонго.", "Он, сар, бүсийн шүүлтүүрээр хүрээг өөрчилж оны эхнээс ба өмнөх жилийн мөн үеийг харьцуул.",
      "Нийт мөрийн нэгтгэлийг (нийлбэрийн харьцаа ↔ харьцааны дундаж) сольж өсөлт %-ийг ажигла.", "Холбоосыг буруу болгоод төсөв хэд дахин давхардахыг тоолж үз.", "4 даалгаврыг «Шалгах»-аар дуусга."],
    params: [{ k: "meas", n: "Хэмжүүр", opts: KQ.MS, v: "tot" }, { k: "rows", n: "Мөр", opts: [["cat", "Ангилал"], ["store", "Дэлгүүр"], ["month", "Сар"]], v: "cat" },
      { k: "year", n: "Он", opts: [["1", "1-р он"], ["2", "2-р он"]], v: "2" }, { k: "mon", n: "Сар", opts: [["all", "Бүх сар"], ...KQ.MON.map((n, m) => [String(m), n])], v: "all" },
      { k: "reg", n: "Бүс", opts: [["all", "Бүх бүс"], ...KQ.RG.map((n, i) => [String(i), n])], v: "all" },
      { k: "rel", n: "Төсвийн холбоос", opts: [["ok", "Зөв: хэмжээсээр, нэгээс олон"], ["bad", "Буруу: баримттай олноос олон"]], v: "ok" },
      { k: "ratio", n: "Нийт мөрийн харьцаа", opts: [["sum", "Нийлбэрийн харьцаа"], ["avg", "Харьцааны дундаж"]], v: "sum" }, { k: "answer", n: "Хариулт (4-р даалгавар)", opts: ANS, v: "a" }],
    actions: [{ k: "check", n: "Шалгах", icon: "check", pri: true }, { k: "next", n: "Дараагийн", icon: "play" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Ангилал", y: "Борлуулалт, сая ₮", type: "line", series: [{ n: "Бодит", c: BLU }, { n: "Төсөв", c: GRY }] },
    cols: ["Даалгавар", "Хэмжүүр", "Нийт мөр", "Үр дүн"],
    view: B.stage(15.4, 6.2, { h: 6.7 }),
    reset() { S = st0(); S.seed = seed0(); X.result(null); draw(); },
    onParam(k) { if (k === "year" || k === "mon" || k === "reg") X.step(1); else if (k === "ratio") X.step(2); else if (k === "rel") X.step(3); else X.step(0); draw(); },
    onAction(k) {
      data();
      if (k === "check") {
        if (S.ok[S.task] >= 0) { X.note("Энэ даалгавар шалгагдсан — «Дараагийн» дарна уу"); return; }
        const good = check(), q = TK[S.task], o = O(); S.ok[S.task] = good ? 1 : 0;
        X.row([S.task + 1, KQ.MS.find((z) => z[0] === o.meas)[1], E.tot ? fmt(o.meas, E.tot[key(o.meas)]) : "—", good ? "зөв" : "буруу"]);
        X.note(good ? "Зөв!" : q.opts ? `Буруу — зөв нь ${LT[q.ans]}) ${q.opts[q.ans]}` : "Буруу — зорилтод хүрэх тохиргоо өөр байна", !good); X.step(4);
        if (S.ok.every((v) => v >= 0)) X.result(verdict()); draw();
      } else if (k === "next") {
        if (S.ok.every((v) => v >= 0)) { X.note("Бүх даалгавар шалгагдсан — «Шинэ өгөгдөл»-өөр дахин эхэлнэ"); return; }
        do S.task = (S.task + 1) % 4; while (S.ok[S.task] >= 0); draw();
      } else if (k === "new") { S = st0(); S.seed = seed0(); X.clearRows(); X.result(null); draw(); }
    },
    read() { if (!E) draw(); const o = O(), t = E.tot; return [["Даалгавар", `${S.task + 1} / 4 (${S.ok.filter((v) => v === 1).length} зөв)`],
      [KQ.MS.find((q) => q[0] === o.meas)[1] + " (нийт мөр)", t ? fmt(o.meas, t[key(o.meas)]) : "—"], ["Бодит борлуулалт", t ? money(t.tot) : "—"], ["Төсөв", t ? money(t.bud) : "—"],
      ["Төсвийн зөрүү", t ? fmt("bud", t.bv) : "—"], ["Мөр", nfi(E.rows.length)], ["Төсөв давхардал", E.fan > 1.001 ? "×" + nf(E.fan, 0) : "үгүй"]]; },
    busy: () => false,
    snap: () => ({ seed: S.seed, task: S.task, ok: S.ok.slice() }),
    load(s) { const n = st0(); keep(n, s); n.seed = Math.floor(fin(+n.seed, 1)); if (!(n.seed >= 1 && n.seed <= 4294967295)) return;
      n.task = clamp(Math.round(fin(+n.task)), 0, 3); n.ok = Array.from({ length: 4 }, (_, i) => clamp(Math.round(fin(+n.ok?.[i], -1)), -1, 1)); S = n; K.settle(); draw(); },
  };
};
M.kpi.model = { KQ, data: kpiData, evaluate: kpiEval, tasks: kpiTasks, range: kRange };

/* ======================= whatif — хөтлөгчийн мод, Монте-Карло [Ш] =======================
   Ашиг = (үнэ − хувьсах)·хэмжээ − тогтмол; хэмжээ = зах зээл·хувь·(үнэ/P0)^−ε; хувьсах = материал + хөдөлмөр + ложистик. 6 тодорхойгүй оролт, тогтмол = 120 сая ₮.
   Оролт бүрд доод/дээд % → a = b·(1 − доод), c = b·(1 + дээд): гурвалжин (a ≤ b ≤ c, магадлалтай = суурь), хэвийн (a, c нь P10, P90), тогтмол.
   2 000 туршилт: нэг seed-ийн стандарт хэвийн Z (2 000 × 6) — параметр солиход ижил тоонууд (CRN); материал↔ложистик: z' = ρ·z₁ + √(1 − ρ²)·z₂, гурвалжинд Φ(z) (Гауссын копул).
   Торнадо: оролт бүрийг өөрийн P10 ба P90-д, бусдыг сууринд. ε > 0 үед үнийн мөр тэгш хэмгүй — зөв. */
const WF = { IN: [["price", "Үнэ", 25000, "₮/ш"], ["mkt", "Зах зээл", 120000, "ш"], ["share", "Зах зээлийн хувь", 0.12, ""], ["mat", "Материал", 9000, "₮/ш"], ["lab", "Хөдөлмөр", 4000, "₮/ш"],
  ["log", "Ложистик", 2500, "₮/ш"]], FIX: 120e6, N: 2000, RG: [[5, 5], [20, 15], [25, 20], [10, 20], [5, 10], [15, 30]] };
const triInv = (u, a, b, c) => { if (!(c > a)) return b; const F = (b - a) / (c - a); return u < F ? a + Math.sqrt(u * (c - a) * (b - a)) : c - Math.sqrt((1 - u) * (c - a) * (c - b)); };
// оролт i-ийн z (стандарт хэвийн) → утга
function wfX(i, z, rg, dist) { const b = WF.IN[i][2], a = b * (1 - rg[i][0] / 100), c = b * (1 + rg[i][1] / 100);
  const v = dist === "const" ? b : dist === "tri" ? triInv(st.Phi(z), a, b, c) : (a + c) / 2 + z * (c - a) / (2 * 1.2815516); return Math.max(v, b * 0.01); }
const wfProfit = (x, eps) => { const [p, m, s, ma, la, lo] = x; return (p - ma - la - lo) * m * s * (p / WF.IN[0][2]) ** -eps - WF.FIX; };
function wfRun(seed, rg, dist, eps, rho) {
  const R = rx(hash(seed, "mc")), Z = new Float64Array(WF.N * 6); for (let k = 0; k < Z.length; k++) Z[k] = R.g();
  const r = clamp(rho, -0.95, 0.95), q = Math.sqrt(1 - r * r), P = new Float64Array(WF.N), X6 = [0, 0, 0, 0, 0, 0], M6 = [0, 0, 0, 0, 0, 0];
  for (let k = 0; k < WF.N; k++) { for (let i = 0; i < 6; i++) { let z = Z[k * 6 + i]; if (i === 5) z = r * Z[k * 6 + 3] + q * z; X6[i] = wfX(i, z, rg, dist); M6[i] += X6[i] / WF.N; } P[k] = wfProfit(X6, eps); }
  const s = Array.from(P).sort((a, b) => a - b), base = WF.IN.map((q2) => q2[2]), pb = wfProfit(base, eps), qz = 1.2815516;
  const tor = WF.IN.map((q2, i) => { const at = (z) => { const x = base.slice(); x[i] = wfX(i, z, rg, dist); return wfProfit(x, eps); }; return [q2[1], at(-qz), at(qz)]; });
  const vc = base[3] + base[4] + base[5], be = WF.FIX / (base[0] - vc), vol = base[1] * base[2];
  return { P, sorted: s, mean: st.mean(s), p10: st.quant(s, 0.1), p50: st.quant(s, 0.5), p90: st.quant(s, 0.9), ploss: s.filter((v) => v < 0).length / WF.N, base: pb, tor, be, vol, M6,
    corr: st.corr(Array.from({ length: 400 }, (_, k) => Z[k * 6 + 3]), Array.from({ length: 400 }, (_, k) => r * Z[k * 6 + 3] + q * Z[k * 6 + 5])) };
}

M.whatif = (X, K, B) => {
  const st0 = () => ({ seed: 1, rg: WF.RG.map((q) => q.slice()) }); let S = st0(), E = null, Ek = "", shown = WF.N, anim = -1, tt = 0;
  const DN = { const: "тогтмол", tri: "гурвалжин", norm: "хэвийн" }, ii = () => clamp(Math.round(fin(+X.p.inp)), 0, 5), dist = () => (DN[X.p.dist] ? X.p.dist : "tri");
  const calc = () => { const k = JSON.stringify([S.seed, S.rg, dist(), +X.p.eps, +X.p.rho]); if (k !== Ek) { E = wfRun(S.seed, S.rg, dist(), fin(+X.p.eps, 1.2), fin(+X.p.rho)); Ek = k; } return E; };
  const M6 = (v) => money(v), hist = (e, n) => { const v = Array.from(e.P.slice(0, n)), pd = e.sorted[WF.N - 1] - e.sorted[0] > 1 ? 0 : 1e6, lo = e.sorted[0] - pd, hi = e.sorted[WF.N - 1] + pd;
    return BIZ.bin(v, Array.from({ length: 31 }, (_, i) => lo + (hi - lo) * i / 30)); };
  // 3D: хөтлөгчийн мод (навч зүүн → ашиг баруун), ард нь самбар
  // багана бүрийн зангилааг гүнээр (z) нь x-д бага зэрэг шилжүүлж шошго давхцахгүй
  const ND = [["pr", "Ашиг", [6.3, 1.9]], ["mg", "Нэгжийн ахиу", [3.3, 1.0]], ["vo", "Хэмжээ", [3.3, 2.6]], ["fx", "Тогтмол", [3.3, 3.3]], ["price", "Үнэ", [0.2, 0.55]],
    ["vc", "Хувьсах", [0.2, 1.4]], ["mkt", "Зах зээл", [0.2, 2.45]], ["share", "Хувь", [0.2, 3.25]], ["mat", "Материал", [-3.2, 0.6]], ["lab", "Хөдөлмөр", [-3.2, 1.45]], ["log", "Ложистик", [-3.2, 2.3]]]
    .map(([id, n, [x, z]]) => [id, n, [id === "pr" ? x : x + (z - 1.9) * 0.85, z]]);
  K.put(K.plate(14.5, 3.4, "#dbe3ec"), 1.4, -0.12, 1.95);
  const NB = B.nodes(ND.map(([id, n, at]) => ({ id, n, at, c: id === "pr" ? GRN : ["mg", "vo", "vc"].includes(id) ? "#0891b2" : BLU })),
    [["mg", "pr"], ["vo", "pr"], ["fx", "pr"], ["price", "mg"], ["vc", "mg"], ["mkt", "vo"], ["share", "vo"], ["mat", "vc"], ["lab", "vc"], ["log", "vc"], ["price", "vo"]], { v: 3 });
  const H0 = {}; let jit = {};
  const DB = B.dash({ w: 14, h: 6.2, at: [0, 0, -2.7], y: 0.5, cols: 3, rows: 2, title: "Монте-Карло: ашгийн тархалт" });
  const T = [DB.tile(0, 0, 2, 1, null, "Ашгийн гистограмм (2 000 туршилт)"), DB.tile(2, 0, 1, 1, null, "Гол үзүүлэлт"), DB.tile(0, 1, 2, 1, null, "Торнадо: P10 ↔ P90, бусад нь суурь"),
    DB.tile(2, 1, 1, 1, null, "Оролтын муж")];
  function draw() {
    const e = calc(), d = dist(), n = Math.max(1, Math.min(WF.N, Math.round(shown))), H = hist(e, n);
    T[0].set((c, x, y, w, h) => { B.draw.hist(c, x, y, w, h, H, { s: 17, c: BLU, xf: (v) => nf(v / 1e6, Math.abs(H.edges[30] - H.edges[0]) < 3e7 ? 1 : 0) });
      KIT.tx(c, `${nfi(n)} туршилт · сая ₮ · улаан шугам = 0`, x + w - 4, y + 10, { s: 15, a: "right", c: "#64748b" });
      const lo = H.edges[0], hi = H.edges[30]; if (lo < 0 && hi > 0) { const px = x + 49.3 + (0 - lo) / (hi - lo) * Math.max(10, w - 55.3); c.strokeStyle = RED; c.lineWidth = 3; c.beginPath(); c.moveTo(px, y + 20); c.lineTo(px, y + h - 30); c.stroke(); } });
    T[1].set((c, x, y, w, h) => { const L = [["Дундаж", M6(e.mean)], ["P10 / P50 / P90", `${nf(e.p10 / 1e6, 1)} / ${nf(e.p50 / 1e6, 1)} / ${nf(e.p90 / 1e6, 1)} сая`], ["P(ашиг < 0)", pct(e.ploss, 1)],
      ["Суурь хувилбар", M6(e.base)], ["Алдагдалгүй хэмжээ", nfi(e.be) + " ш"], ["Тархалт, ε, ρ", `${DN[d]}, ${nf(+X.p.eps, 1)}, ${nf(+X.p.rho, 1)}`]], rh = h / L.length;
      L.forEach(([a, b], i) => { KIT.tx(c, a, x + 2, y + rh * (i + 0.5), { s: 16, c: "#475569", max: w * 0.45 }); KIT.tx(c, b, x + w - 2, y + rh * (i + 0.5), { s: 18, w: 800, a: "right", max: w * 0.55,
        c: i === 2 && e.ploss > 0.2 ? RED : "#0f172a" }); }); });
    T[2].set((c, x, y, w, h) => B.draw.tornado(c, x, y, w, h - 24, e.tor.map((q) => [q[0], q[1] / 1e6, q[2] / 1e6]), { s: 17, base: e.base / 1e6, fmt: (v) => nf(v, 1) + " сая" }));
    T[3].set((c, x, y, w, h) => B.draw.tablex(c, x, y, w, h, { cols: ["Оролт", "Суурь", "−%", "+%"], rows: WF.IN.map((q, i) => [q[1], i === 2 ? pct(q[2], 0) : short(q[2]), S.rg[i][0], S.rg[i][1]]),
      hl: (r) => (r === ii() ? "#fef9c3" : null) }, { cw: [1.5, 1, 0.6, 0.6], s: 16 }));
    const base = WF.IN.map((q) => q[2]), mv = e.M6, vcB = base[3] + base[4] + base[5], vcM = mv[3] + mv[4] + mv[5];
    const rel = { price: mv[0] / base[0], mkt: mv[1] / base[1], share: mv[2] / base[2], mat: mv[3] / base[3], lab: mv[4] / base[4], log: mv[5] / base[5], vc: vcM / vcB,
      mg: (mv[0] - vcM) / (base[0] - vcB), vo: (mv[1] * mv[2]) / (base[1] * base[2]), fx: 1, pr: e.mean / Math.max(1, Math.abs(e.base)) };
    ND.forEach(([id]) => { H0[id] = clamp(0.2 + 0.35 * fin(rel[id], 1), 0.08, 1.3); NB.set(id, { h: H0[id], c: id === "pr" ? (e.mean < 0 ? RED : GRN) : undefined }); });
    jit = d === "const" ? {} : Object.fromEntries(WF.IN.map((q, i) => [q[0], (S.rg[i][0] + S.rg[i][1]) / 200]));
    DB.dirty();
    X.chartCfg({ x: "Ашиг, сая ₮", y: "Туршилтын тоо", type: "line", series: [{ n: "Туршилт", c: BLU }] });
    X.bars(H.counts.map((v, i) => { const m = (H.edges[i] + H.edges[i + 1]) / 2; return [nf(m / 1e6, 1), v, m < 0 ? RED : BLU]; }));
    ui();
  }
  function ui() { const i = ii(), q = WF.IN[i], b = q[2], a = b * (1 - S.rg[i][0] / 100), c = b * (1 + S.rg[i][1] / 100), f = (v) => (i === 2 ? pct(v, 1) : nfi(v) + (q[3] ? " " + q[3] : ""));
    K.ui(`<p style="margin:0"><b>${esc(q[1])}:</b> доод ${esc(f(a))} · суурь ${esc(f(b))} · дээд ${esc(f(c))} (${esc(DN[dist()])})</p>`); }
  function verdict() {
    const e = calc(), t = e.tor.map((q) => [q[0], Math.abs(q[2] - q[1]), q[1] - e.base, q[2] - e.base]).sort((a, b) => b[1] - a[1]), pT = e.tor[0], eps = fin(+X.p.eps, 1.2);
    const asym = Math.abs(pT[2] - e.base) - Math.abs(pT[1] - e.base);
    return `<b>Симуляц дууслаа:</b> дундаж ашиг ${M6(e.mean)} (суурь ${M6(e.base)}), P10 ${M6(e.p10)}, P90 ${M6(e.p90)}; алдагдал хүлээх магадлал ${pct(e.ploss, 1)}.<br>`
      + `Алдагдалгүй хэмжээ ${nfi(e.be)} ш, суурь хэмжээ ${nfi(e.vol)} ш — аюулгүйн зөрүү ${pct(1 - e.be / e.vol, 0)}.<br>`
      + `<b>Яагаад:</b> хамгийн их нөлөөтэй нь «${esc(t[0][0])}» (P10 → P90 ашгийн хүрээ ${M6(t[0][1])}), дараа нь «${esc(t[1][0])}». `
      + (eps > 0 && Math.abs(asym) > 1e5 ? `ε = ${nf(eps, 1)} тул үнийн мөр тэгш хэмгүй: үнэ өсөхөд хэмжээ буурч ашгийн өсөлтийг ${M6(Math.abs(asym))}-өөр сулруулна.`
        : "Оролтуудын нөлөө тэгш хэмтэй (ε = 0 эсвэл тогтмол).");
  }
  return {
    title: "Ашгийн хөтлөгчийн мод ба Монте-Карло",
    goal: "Ашиг = (үнэ − хувьсах өртөг)·хэмжээ − тогтмол зардал загварын 6 тодорхойгүй оролтод муж, тархалт өгч <b>2 000 туршилтаар</b> ашгийн тархалт, алдагдлын магадлал, "
      + "хүчин зүйлсийн нөлөөг (торнадо) шинжилнэ.",
    kit: ["Хөтлөгчийн мод (өндөр = дундаж утга, тодорхойгүй зангилаа чичирнэ)", "Ашгийн гистограмм (30 бүлэг)", "Торнадо диаграмм", "Оролтын мужийн хүснэгт"],
    theory: "<p><b>Загвар:</b> ашиг = (P − V)·Q − F, Q = зах зээл·хувь·(P / P<sub>0</sub>)<sup>−ε</sup>, V = материал + хөдөлмөр + ложистик, F = 120 сая ₮. "
      + "Алдагдалгүй хэмжээ Q* = F / (P − V).</p><p><b>Тархалт:</b> гурвалжин (доод ≤ магадлалтай ≤ дээд) — F<sup>−1</sup>(u) = a + √(u(c − a)(b − a)), u &lt; (b − a)/(c − a); "
      + "хэвийн — доод, дээд нь P10, P90 (σ = (c − a)/(2·1.2816)). Материал ба ложистикийн корреляц ρ-г z₂′ = ρz₁ + √(1 − ρ²)z₂-оор.</p>"
      + "<p><b>Монте-Карло:</b> N = 2 000; P(ашиг &lt; 0) = алдагдалтай туршилтын хувь; P10/P50/P90 — эрэмбэлсэн ашгийн квантиль. <b>Торнадо:</b> оролт бүрийг P10 ба P90-д "
      + "тавьж бусдыг суурьд үлдээн ашгийн өөрчлөлтийг хэмжинэ — ε > 0 үед үнийн нөлөө тэгш хэмгүй.</p>",
    steps: ["Оролтыг сонгоод доод, дээд хувийг тохируул (мужийн хүснэгтэд харагдана).", "Тархалтын хэлбэрийг (тогтмол, гурвалжин, хэвийн) сольж гистограммыг ажигла.",
      "Үнийн мэдрэмж ε ба материал↔ложистикийн корреляц ρ-г өөрчил.", "«Симуляц ажиллуулах» дарж туршилтуудыг хуримтлуул.", "Хувилбаруудыг хүснэгтэд нэмж P(ашиг < 0)-ийг харьцуул."],
    params: [{ k: "inp", n: "Оролт", opts: WF.IN.map((q, i) => [String(i), q[1]]), v: "0" }, { k: "lo", n: "Доод муж", u: "%", min: 0, max: 50, step: 1, v: WF.RG[0][0] },
      { k: "hi", n: "Дээд муж", u: "%", min: 0, max: 50, step: 1, v: WF.RG[0][1] },
      { k: "dist", n: "Тархалт", opts: [["const", "Тогтмол (тодорхой)"], ["tri", "Гурвалжин"], ["norm", "Хэвийн"]], v: "tri" },
      { k: "eps", n: "Үнийн мэдрэмж ε", min: 0, max: 3, step: 0.1, v: 1.2 }, { k: "rho", n: "Корреляц ρ (материал ↔ ложистик)", min: -0.9, max: 0.9, step: 0.1, v: 0.5 }],
    actions: [{ k: "run", n: "Симуляц ажиллуулах", icon: "play", pri: true }, { k: "add", n: "Хувилбарыг хүснэгтэд", icon: "plus" }, { k: "new", n: "Шинэ санамсаргүй тоо", icon: "shuffle" }],
    chart: { x: "Ашиг, сая ₮", y: "Туршилтын тоо", type: "line", series: [{ n: "Туршилт", c: BLU }] },
    cols: ["Тархалт", "ε", "ρ", "Дундаж, сая₮", "P10, сая₮", "P90, сая₮", "P(алдагдал), %"],
    view: B.stage(15.2, 6.2, { h: 6.7 }),
    reset() { S = st0(); S.seed = seed0(); shown = WF.N; anim = -1; X.setParam("inp", "0"); X.setParam("lo", S.rg[0][0]); X.setParam("hi", S.rg[0][1]); X.result(null); draw(); },
    onParam(k, v) {
      if (k === "inp") { const i = ii(); X.setParam("lo", S.rg[i][0]); X.setParam("hi", S.rg[i][1]); X.step(0); }
      else if (k === "lo" || k === "hi") { S.rg[ii()][k === "lo" ? 0 : 1] = clamp(Math.round(fin(+v)), 0, 50); X.step(0); }
      else if (k === "dist") X.step(1); else X.step(2);
      X.result(null); draw();
    },
    onAction(k) {
      if (k === "run") { shown = 0; anim = 0; X.result(null); draw(); X.step(3); }
      else if (k === "add") { const e = calc(); X.row([DN[dist()], +fin(+X.p.eps).toFixed(1), +fin(+X.p.rho).toFixed(1), +(e.mean / 1e6).toFixed(2), +(e.p10 / 1e6).toFixed(2), +(e.p90 / 1e6).toFixed(2),
        +(e.ploss * 100).toFixed(1)]); X.step(4); }
      else if (k === "new") { S.seed = seed0(); shown = WF.N; anim = -1; X.result(null); draw(); }
    },
    tick(dt) {
      tt += dt; for (const id in jit) if (jit[id] > 0 && H0[id]) NB.set(id, { h: H0[id] * (1 + 0.5 * jit[id] * Math.sin(tt * 9 + id.length)) });
      if (anim < 0) return; anim += dt; const n0 = Math.round(shown); shown = Math.min(WF.N, WF.N * anim / 2.5);
      if (Math.round(shown / 100) !== Math.round(n0 / 100) || shown >= WF.N) draw();
      if (shown >= WF.N) { anim = -1; X.result(verdict()); X.note(`P(ашиг < 0) = ${pct(E.ploss, 1)}`); }
    },
    read() { const e = calc(); return [["Дундаж ашиг", M6(e.mean)], ["P10 / P50 / P90", `${nf(e.p10 / 1e6, 1)} / ${nf(e.p50 / 1e6, 1)} / ${nf(e.p90 / 1e6, 1)}`, "сая ₮"], ["P(ашиг < 0)", pct(e.ploss, 1)],
      ["Алдагдалгүй хэмжээ", nfi(e.be), "ш"], ["Суурь ашиг", M6(e.base)], ["Корреляц (түүвэр)", nf(e.corr, 2)]]; },
    busy: () => false,
    snap: () => ({ seed: S.seed, rg: S.rg.map((q) => q.slice()) }),
    load(s) {
      const n = st0(); keep(n, s); n.seed = Math.floor(fin(+n.seed, 1)); if (!(n.seed >= 1 && n.seed <= 4294967295)) return;
      n.rg = WF.RG.map((q, i) => [0, 1].map((j) => clamp(Math.round(fin(+n.rg?.[i]?.[j], q[j])), 0, 50))); S = n; anim = -1; shown = WF.N; K.settle(); draw();
    },
  };
};
M.whatif.model = { WF, run: wfRun, triInv, profit: wfProfit };

/* ======================= ml — ангилал, кластерчлал [Ш] =======================
   240 харилцагч, 2 шинж: x₁ = сарын худалдан авалт (мян ₮, ~300 ± 110), x₂ = сард ирсэн удаа (~8 ± 2.5) — масштаб ~40 дахин ялгаатай тул хэвийн
   болгоогүй kNN, k-дундаж x₂-ыг бараг тоохгүй (мод, Байес масштабд үл хамаарна). 4 дүр зураг нэгж (u, v) орон зайд үүсэж x-д буулгагдана; шуугиан
   тусдаа урсгалаас (дүрс нь тогтвортой). Сургалт/шалгалт — st.split (seed, сургалтын хувь). kNN: хамгийн ойр 25 хөршийг нэг удаа эрэмбэлж бүх k-д;
   мод: гүн 8, minLeaf 1-ээр нэг удаа ургуулж treeAt-аар таслана. Кластер: k-дундаж k = 1…8 (тохой, силуэт); шаталсан — st.hclust(P, 1).h-г НЭГ удаа
   тооцоод cutH-аар k-д таслана (эхний 200 цэг, бусдыг ойрын төвд — kit-ийн hclust(P, k)-тай яг ижил). Нэг гишүүнтэй кластерын силуэт = 0 (kit). */
const ML = { N: 240, NX: 40, NZ: 28, KMAX: 25, F: [["Сарын худалдан авалт", "мян ₮", 300, 110], ["Сард ирсэн удаа", "удаа", 8, 2.5]],
  SC: [["lin", "Шугаман ялгарах"], ["moons", "Саран хэлбэр"], ["circ", "Цагираг"], ["blobs", "3 бөөгнөрөл"]],
  COL: ["#2563eb", "#f97316", "#16a34a", "#7c3aed", "#db2777", "#0891b2", "#ca8a04", "#64748b"] };
const mlNames = (sc) => (sc === "blobs" ? ["Сегмент 1", "Сегмент 2", "Сегмент 3"] : ["Үлдсэн", "Гарсан"]);
function mlData(seed, sc, noise) {
  const R = rx(hash(seed, "ml", sc)), Rn = rx(hash(seed, "mln", sc)), X = [], y = [], s = 0.06 + clamp(fin(+noise), 0, 1);
  for (let i = 0; i < ML.N; i++) {
    let u, v, c;
    if (sc === "moons") { c = i % 2; const t = Math.PI * R(); u = c ? 1 - Math.cos(t) : Math.cos(t); v = c ? 0.5 - Math.sin(t) : Math.sin(t); u = (u - 0.5) * 1.25; v = (v - 0.25) * 1.7; }
    else if (sc === "circ") { c = i % 2; const t = 2 * Math.PI * R(), r = c ? 0.45 : 1.3; u = r * Math.cos(t); v = r * Math.sin(t); }
    else if (sc === "blobs") { c = i % 3; const m = [[-1, -0.95], [-1, 0.95], [1.05, 0]][c]; u = m[0] + 0.3 * R.g(); v = m[1] + 0.3 * R.g(); }
    else { c = i % 2; u = (c ? 0.6 : -0.6) + 0.5 * R.g(); v = (c ? -0.45 : 0.45) + 0.5 * R.g(); }
    u += s * Rn.g(); v += s * Rn.g(); X.push([ML.F[0][2] + ML.F[0][3] * u, ML.F[1][2] + ML.F[1][3] * v]); y.push(c);
  }
  const [a0, a1] = st.minmax(X.map((r) => r[0])), [b0, b1] = st.minmax(X.map((r) => r[1])), pa = (a1 - a0) * 0.04, pb = (b1 - b0) * 0.04;
  return { X, y, C: sc === "blobs" ? 3 : 2, sc, box: [a0 - pa, a1 + pa, b0 - pb, b1 + pb] };
}
// торын оройнууд (i — x₁ өсөх, j — x₂ буурах: самбарын дээд мөр = их x₂)
const mlGrid = (D) => { const G = []; for (let j = 0; j < ML.NZ; j++) for (let i = 0; i < ML.NX; i++) G.push([D.box[0] + (D.box[1] - D.box[0]) * i / (ML.NX - 1), D.box[3] - (D.box[3] - D.box[2]) * j / (ML.NZ - 1)]); return G; };
// mu, sd (n − 1; zfit-тэй ижил) → {f, inv}; хэвийн болгохгүй бол адилтгал
function mlScale(X, on) { if (!on) return { f: (r) => r.slice(), inv: (r) => r.slice() }; const mu = [0, 1].map((j) => st.mean(X.map((r) => r[j]))), sd = [0, 1].map((j) => st.sd(X.map((r) => r[j])) || 1);
  return { f: (r) => r.map((v, j) => (v - mu[j]) / sd[j]), inv: (r) => r.map((v, j) => v * sd[j] + mu[j]) }; }
// kNN: q бүрд хамгийн ойр K сургалтын цэгийн индекс, зай өсөхөөр (тэнцвэл бага индекс — st.knn-ийн k хөрштэй яг ижил)
function knnLists(Ztr, Q, K) {
  K = Math.min(K, Ztr.length); const out = [], bd = new Float64Array(K), bi = new Int32Array(K);
  for (const q of Q) { let m = 0;
    for (let j = 0; j < Ztr.length; j++) { const d = sq(Ztr[j][0] - q[0]) + sq(Ztr[j][1] - q[1]); let p;
      if (m < K) p = m++; else if (d < bd[K - 1]) p = K - 1; else continue;
      while (p > 0 && bd[p - 1] > d) { bd[p] = bd[p - 1]; bi[p] = bi[p - 1]; p--; } bd[p] = d; bi[p] = j; }
    out.push(Int32Array.from(bi.subarray(0, m))); }
  return out;
}
const knnVote = (L, y, k, C) => { const c = new Array(C).fill(0); for (let t = 0; t < Math.min(k, L.length); t++) c[y[L[t]]]++; let b = 0; for (let j = 1; j < C; j++) if (c[j] > c[b]) b = j; return b; };
const oddK = (v) => { const k = clamp(Math.round(fin(+v, 5)), 1, ML.KMAX); return k % 2 ? k : Math.min(ML.KMAX, k + 1); };
function mlCls(D, seed, o) {
  const tp = clamp(Math.round(fin(+o.train, 70) / 10) * 10, 30, 90), [tr, te] = st.split(ML.N, tp / 100, rx(hash(seed, "sp", tp))), S = mlScale(tr.map((i) => D.X[i]), o.norm);
  const Z = D.X.map(S.f), G = mlGrid(D).map(S.f), Ztr = tr.map((i) => Z[i]), ytr = tr.map((i) => D.y[i]), acc = (p, ix) => ix.reduce((s, i) => s + (p[i] === D.y[i] ? 1 : 0), 0) / (ix.length || 1);
  let pred, grid; const curve = [];
  if (o.method === "knn") {
    const k0 = oddK(o.kn), LA = knnLists(Ztr, Z, ML.KMAX), at = (k) => LA.map((L) => knnVote(L, ytr, k, D.C));
    for (let k = 1; k <= ML.KMAX; k += 2) { const p = at(k); curve.push([k, acc(p, tr), acc(p, te)]); }
    pred = at(k0); grid = knnLists(Ztr, G, k0).map((L) => knnVote(L, ytr, k0, D.C));
  } else if (o.method === "tree") {
    const d0 = clamp(Math.round(fin(+o.depth, 3)), 1, 8), T = st.tree(Ztr, ytr, { depth: 8, minLeaf: 1 }), at = (d) => Z.map((r) => treeAt(T.root, r, d));
    for (let d = 1; d <= 8; d++) { const p = at(d); curve.push([d, acc(p, tr), acc(p, te)]); }
    pred = at(d0); grid = G.map((r) => treeAt(T.root, r, d0));
  } else {
    const fit = (a) => st.nb(a.map((i) => Z[i]), a.map((i) => D.y[i]));
    for (let t = 30; t <= 90; t += 10) { const [a, b] = st.split(ML.N, t / 100, rx(hash(seed, "sp", t))), m = fit(a), p = Z.map((r) => m.predict(r)); curve.push([t, acc(p, a), acc(p, b)]); }
    const m = fit(tr); pred = Z.map((r) => m.predict(r)); grid = G.map((r) => m.predict(r));
  }
  return { tr, te, tp, pred, grid, curve, aTr: acc(pred, tr), aTe: acc(pred, te), bad: te.filter((i) => pred[i] !== D.y[i]) };
}
// st.hclust(P, 1).h-ийн эхний (n − k) нэгтгэлийг давтан k бүлэгт таслана — st.hclust(P, k)-тай ижил шошго (анх гарсан дарааллаар)
function cutH(P, h, k) {
  const N = P.length, n = Math.min(N, 200), par = [...Array(n).keys()], a = new Array(N), lab = new Map();
  for (let m = 0; m < Math.min(h.length, n - k); m++) { const [bi, bj] = h[m]; for (let q = 0; q < n; q++) if (par[q] === bj) par[q] = bi; }
  for (let i = 0; i < n; i++) { if (!lab.has(par[i])) lab.set(par[i], lab.size); a[i] = lab.get(par[i]); }
  if (N > n) { const cs = [...lab.keys()].map((_, l) => { const m = P[0].map(() => 0); let c = 0; for (let i = 0; i < n; i++) if (a[i] === l) { c++; P[i].forEach((v, j) => { m[j] += v; }); } return m.map((v) => v / (c || 1)); });
    const d2 = (p, q) => sq(p[0] - q[0]) + sq(p[1] - q[1]); for (let i = n; i < N; i++) { let b = 0; cs.forEach((q, j) => { if (d2(P[i], q) < d2(P[i], cs[b])) b = j; }); a[i] = b; } }
  return a;
}
const nearC = (Cs, r) => { let b = 0, bd = Infinity; Cs.forEach((q, j) => { const d = sq(r[0] - q[0]) + sq(r[1] - q[1]); if (d < bd) { bd = d; b = j; } }); return b; };
function mlSse(Z, a, k) { const m = Array.from({ length: k }, () => [0, 0, 0]); Z.forEach((r, i) => { const q = m[a[i]]; q[0] += r[0]; q[1] += r[1]; q[2]++; });
  let s = 0; Z.forEach((r, i) => { const q = m[a[i]]; s += sq(r[0] - q[0] / q[2]) + sq(r[1] - q[1] / q[2]); }); return { sse: s, cs: m.map((q) => (q[2] ? [q[0] / q[2], q[1] / q[2]] : null)), n: m.map((q) => q[2]) }; }
const mlPur = (a, y, k, C) => { const t = Array.from({ length: k }, () => new Array(C).fill(0)); a.forEach((c, i) => { t[c][y[i]]++; }); return t.reduce((s, r) => s + Math.max(...r), 0) / (a.length || 1); };
function mlClu(D, seed, o) {
  const S = mlScale(D.X, o.norm), Z = D.X.map(S.f), runs = [], hier = o.cm === "hier", h = hier ? st.hclust(Z, 1).h : null;
  for (let k = 1; k <= 8; k++) {
    const km = hier ? null : st.kmeans(Z, k, rx(hash(seed, "km", k, o.init)), { plus: o.init === "plus" }), a = hier ? cutH(Z, h, k) : km.a, q = mlSse(Z, a, k);
    runs.push({ k, a, km, sse: q.sse, sil: k > 1 ? st.silhouette(Z, a) : 0, pur: mlPur(a, D.y, k, D.C), n: q.n });
  }
  return { S, Z, runs, hier };
}

M.ml = (X, K, B) => {
  const st0 = () => ({ seed: 1, it: 0 }); let S = st0(), D = null, Dk = "", E = null, Ek = "", U = null, Uk = "", anim = -1, sw = null, tt = 0;
  const NM = { knn: "kNN", tree: "Мод", nb: "Байес" }, O = () => { const p = X.p; return { task: p.task === "clu" ? "clu" : "cls", sc: ML.SC.some((q) => q[0] === p.scene) ? p.scene : "moons",
    method: NM[p.method] ? p.method : "knn", kn: oddK(p.kn), depth: clamp(Math.round(fin(+p.depth, 3)), 1, 8), noise: clamp(fin(+p.noise, 0.15), 0, 0.6), train: clamp(Math.round(fin(+p.train, 70) / 10) * 10, 30, 90),
    kc: clamp(Math.round(fin(+p.kc, 3)), 2, 8), cm: p.cm === "hier" ? "hier" : "km", init: p.init === "plus" ? "plus" : "rand", norm: !!p.norm }; };
  const data = () => { const o = O(), k = JSON.stringify([S.seed, o.sc, o.noise]); if (k !== Dk) { D = mlData(S.seed, o.sc, o.noise); Dk = k; } return D; };
  const cls = () => { const o = O(), k = JSON.stringify([Dk, o.method, o.kn, o.depth, o.norm, o.train]); data(); if (k !== Ek || !E || E.clu) { E = mlCls(D, S.seed, o); Ek = k; } return E; };
  const clu = () => { const o = O(); data(); const k = JSON.stringify([Dk, o.norm, o.cm, o.init]); if (k !== Uk) { U = mlClu(D, S.seed, o); Uk = k; } return U; };
  // кластерын одоогийн төлөв: k-дундаж — S.it дахь төвүүд (давталт бүрийн хуваарилалт), шаталсан — таслалт
  const cur = () => { const o = O(), u = clu(), r = u.runs[o.kc - 1];
    if (u.hier) { const q = mlSse(u.Z, r.a, o.kc); return { a: r.a, cs: q.cs, sse: q.sse, it: 0, itMax: 0, conv: true, r }; }
    const sp = r.km.steps, itMax = sp.length - 1, it = clamp(S.it, 0, itMax), cs = sp[it], a = u.Z.map((z) => nearC(cs, z));
    return { a, cs, sse: fin(r.km.trace[it]), it, itMax, conv: it >= itMax, r }; };
  // 3D: ширээн дээр 40 × 28 шийдвэрийн хилийн гадаргуу, 240 цэг, кластерын төвийн багана; ард нь самбар
  const FW = 8.4, FD = 3.3, FZ = 1.75, F = K.field(ML.NX, ML.NZ, FW, FD, { op: 0.95 });
  K.put(K.plate(FW + 0.6, FD + 0.5, "#dbe3ec"), 0, -0.12, FZ); K.put(F.mesh, 0, 0.012, FZ);
  const PI = K.inst(K.ballGeo(), ML.N, { r: 0.35 }), CI = K.inst(K.boxGeo(), 8, { r: 0.3 }), CP = Array.from({ length: 8 }, () => null), CT = Array.from({ length: 8 }, () => null);
  K.label(ML.F[0][0] + " →", [FW / 2 - 1.4, 0.05, FZ + FD / 2 + 0.3]); K.label(ML.F[1][0] + " ↑", [-FW / 2 - 0.5, 0.05, FZ - FD / 2 - 0.1]);
  const to3 = (r) => [-FW / 2 + FW * (r[0] - D.box[0]) / (D.box[1] - D.box[0]), FZ - FD / 2 + FD * (D.box[3] - r[1]) / (D.box[3] - D.box[2])];
  const DB = B.dash({ w: 14, h: 6.2, at: [0, 0, -2.7], y: 0.5, cols: 3, rows: 2, title: "Ангилал ба кластерчлал: 240 харилцагч" });
  const T = [DB.tile(0, 0, 2, 2, null, ""), DB.tile(2, 0, 1, 1, null, "Гол үзүүлэлт"), DB.tile(2, 1, 1, 1, null, "")];
  const lite = (c, t = 0.6) => mixc(c, "#ffffff", t);
  function scatter(c, x, y, w, h, grid, pts, cs) {
    const L = 64, Bm = 40, pw = w - L - 8, ph = h - Bm - 6, [x0, x1, y0, y1] = D.box, sx = (v) => x + L + (v - x0) / (x1 - x0) * pw, sy = (v) => y + 6 + (y1 - v) / (y1 - y0) * ph,
      cw = pw / (ML.NX - 1), ch = ph / (ML.NZ - 1);
    for (let j = 0; j < ML.NZ; j++) for (let i = 0; i < ML.NX; i++) { c.fillStyle = lite(ML.COL[grid[j * ML.NX + i]], 0.72);
      c.fillRect(Math.max(x + L, x + L + (i - 0.5) * cw), Math.max(y + 6, y + 6 + (j - 0.5) * ch), cw + 1, ch + 1); }
    for (const [r, col, ring, sm] of pts) { const px = sx(r[0]), py = sy(r[1]); c.beginPath(); c.arc(px, py, sm ? 4.5 : 6, 0, 2 * Math.PI); c.fillStyle = col; c.fill();
      c.lineWidth = sm ? 2.5 : 1.5; c.strokeStyle = sm ? "#ffffff" : "rgba(15,23,42,.45)"; c.stroke(); if (ring) { c.beginPath(); c.arc(px, py, 10, 0, 2 * Math.PI); c.strokeStyle = RED; c.lineWidth = 3; c.stroke(); } }
    (cs || []).forEach((q, j) => { if (!q) return; const px = sx(q[0]), py = sy(q[1]); c.lineWidth = 6; c.strokeStyle = "#0f172a"; c.beginPath(); c.moveTo(px - 11, py - 11); c.lineTo(px + 11, py + 11);
      c.moveTo(px + 11, py - 11); c.lineTo(px - 11, py + 11); c.stroke(); c.lineWidth = 3; c.strokeStyle = ML.COL[j]; c.stroke(); });
    c.strokeStyle = "#475569"; c.lineWidth = 2; c.strokeRect(x + L, y + 6, pw, ph);
    KIT.tx(c, nfi(x0), x + L, y + h - 22, { s: 15, c: "#64748b" }); KIT.tx(c, nfi(x1), x + L + pw, y + h - 22, { s: 15, a: "right", c: "#64748b" });
    KIT.tx(c, `${ML.F[0][0]}, ${ML.F[0][1]}`, x + L + pw / 2, y + h - 22, { s: 16, w: 700, a: "center", c: "#334155", max: pw * 0.6 });
    KIT.tx(c, nf(y1, 0), x + L - 6, y + 14, { s: 15, a: "right", c: "#64748b" }); KIT.tx(c, nf(y0, 0), x + L - 6, y + 6 + ph - 4, { s: 15, a: "right", c: "#64748b" });
    c.save(); c.translate(x + 16, y + 6 + ph / 2); c.rotate(-Math.PI / 2); KIT.tx(c, ML.F[1][0], 0, 0, { s: 16, w: 700, a: "center", c: "#334155", max: ph * 0.8 }); c.restore();
  }
  const kv = (c, x, y, w, h, L) => { const rh = h / L.length; L.forEach(([a, b, red], i) => { KIT.tx(c, a, x + 2, y + rh * (i + 0.5), { s: 16, c: "#475569", max: w * 0.55 });
    KIT.tx(c, b, x + w - 2, y + rh * (i + 0.5), { s: 18, w: 800, a: "right", max: w * 0.45, c: red ? RED : "#0f172a" }); }); };
  let G3 = [], A3 = [], C3 = [];
  function draw() {
    const o = O(); data(); const nm = mlNames(o.sc);
    if (o.task === "cls") {
      const e = cls(), bad = new Set(e.bad), isTe = new Set(e.te), cx = o.method === "knn" ? "Хөршийн тоо k (их — энгийн)" : o.method === "tree" ? "Модны гүн" : "Сургалтын хувь, %";
      const conf = o.method === "knn" ? `k = ${o.kn}` : o.method === "tree" ? `гүн ${o.depth}` : "Гауссын Байес";
      T[0].set((c, x, y, w, h) => scatter(c, x, y, w, h, e.grid, D.X.map((r, i) => [r, ML.COL[D.y[i]], bad.has(i), isTe.has(i)])), `Шийдвэрийн хил: ${NM[o.method]}, ${conf} (40 × 28 тор)`);
      T[1].set((c, x, y, w, h) => kv(c, x, y, w, h, [["Сургалтын нарийвчлал", pct(e.aTr, 1)], ["Шалгалтын нарийвчлал", pct(e.aTe, 1), e.aTr - e.aTe > 0.1], ["Буруу (шалгалт)", `${e.bad.length} / ${e.te.length}`],
        ["Сургалт / шалгалт", `${e.tr.length} / ${e.te.length}`], ["Хэвийн болгосон", o.norm ? "тийм" : "үгүй", !o.norm && o.method === "knn"], ["Анги", nm.join(", ")]]));
      T[2].set((c, x, y, w, h) => B.draw.lines(c, x, y, w, h, [{ n: "Сургалт", pts: e.curve.map((q) => [q[0], q[1] * 100]), c: GRY, dots: true }, { n: "Шалгалт", pts: e.curve.map((q) => [q[0], q[2] * 100]), c: ORG, dots: true }],
        { s: 15, xl: cx, yl: "%", yr: [Math.max(0, Math.floor(Math.min(...e.curve.map((q) => q[2] * 100)) / 10) * 10 - 10), 100] }), "Нарийвчлал ба нарийн төвөгтэй байдал");
      X.chartCfg({ x: cx, y: "Нарийвчлал, %", type: "both", series: [{ n: "Сургалт", c: GRY }, { n: "Шалгалт", c: ORG }], xr: o.method === "knn" ? [1, 25] : o.method === "tree" ? [1, 8] : [30, 90], lines: [] });
      X.plotSet(0, e.curve.map((q) => [q[0], +(q[1] * 100).toFixed(1)])); X.plotSet(1, e.curve.map((q) => [q[0], +(q[2] * 100).toFixed(1)]));
      G3 = e.grid.map((c) => lite(ML.COL[c], 0.45)); A3 = D.X.map((r, i) => [ML.COL[D.y[i]], bad.has(i) ? 2 : isTe.has(i) ? 1 : 0]); C3 = [];
    } else {
      const u = clu(), q = cur(), Cr = q.cs.map((z) => (z ? u.S.inv(z) : null)), Ggrid = mlGrid(D).map(u.S.f), gl = u.hier ? Ggrid.map((g) => q.a[nearC(u.Z, g)]) : Ggrid.map((g) => nearC(q.cs, g));
      const mn = Math.min(...(u.hier ? mlSse(u.Z, q.a, o.kc).n : q.cs.map((_, j) => q.a.filter((v) => v === j).length)));
      T[0].set((c, x, y, w, h) => scatter(c, x, y, w, h, gl, D.X.map((r, i) => [r, ML.COL[q.a[i]], false, false]), Cr),
        u.hier ? `Шаталсан кластер (дундаж холбоос), k = ${o.kc}` : `k-дундаж, k = ${o.kc}: давталт ${q.it} / ${q.itMax}${q.conv ? " (нийлсэн)" : ""}`);
      T[1].set((c, x, y, w, h) => kv(c, x, y, w, h, [["SSE (одоо)", nf(q.sse, o.norm ? 1 : 0)], ["Силуэт (нийлсэн)", nf(q.r.sil, 3), q.r.sil < 0.25], ["Жинхэнэ ангитай таарц", pct(q.r.pur, 1)],
        ["Хамгийн жижиг кластер", nfi(fin(mn)) + " цэг", mn <= 1], ["Хэвийн болгосон", o.norm ? "тийм" : "үгүй", !o.norm], ["Эхлэл", u.hier ? "—" : o.init === "plus" ? "k-дундаж++" : "санамсаргүй"]]));
      const s1 = u.runs[0].sse || 1;
      T[2].set((c, x, y, w, h) => B.draw.lines(c, x, y, w, h, [{ n: "SSE, %", pts: u.runs.map((r) => [r.k, 100 * r.sse / s1]), c: BLU, dots: true }, { n: "Силуэт × 100", pts: u.runs.slice(1).map((r) => [r.k, 100 * r.sil]), c: GRN, dots: true }],
        { s: 15, xl: "Кластерын тоо k", yr: [Math.min(0, ...u.runs.map((r) => 100 * r.sil)), 100] }), "Тохой (SSE) ба силуэт");
      X.chartCfg({ x: "Кластерын тоо k", y: "SSE (k = 1-д харьцуулсан %), силуэт × 100", type: "both", series: [{ n: "SSE, %", c: BLU }, { n: "Силуэт × 100", c: GRN }], xr: [1, 8], lines: [] });
      X.plotSet(0, u.runs.map((r) => [r.k, +(100 * r.sse / s1).toFixed(1)])); X.plotSet(1, u.runs.slice(1).map((r) => [r.k, +(100 * r.sil).toFixed(1)]));
      G3 = gl.map((c) => lite(ML.COL[c], 0.45)); A3 = D.X.map((r, i) => [ML.COL[q.a[i]], 0]); C3 = Cr;
    }
    F.set((i, j) => [0, G3[j * ML.NX + i]]);
    D.X.forEach((r, i) => { const [px, pz] = to3(r), [col, kind] = A3[i]; PI.set(i, px, kind === 2 ? 0.26 : 0.08, pz, kind === 2 ? 0.085 : kind === 1 ? 0.055 : 0.07); PI.color(i, kind === 2 ? "#0f172a" : col); });
    for (let j = 0; j < 8; j++) { const q = C3[j]; if (!q) { CI.hide(j); CT[j] = null; CP[j] = null; continue; } CT[j] = to3(q); if (!CP[j]) CP[j] = CT[j].slice(); CI.color(j, ML.COL[j]); }
    putC(); DB.dirty(); ui();
  }
  function putC() { for (let j = 0; j < 8; j++) if (CP[j]) CI.set(j, CP[j][0], 0.02, CP[j][1], 0.16, 0.62, 0.16); }
  function ui() { const o = O(); K.ui(o.task === "cls"
    ? `<p style="margin:0"><b>Ангилал:</b> ${esc(mlNames(o.sc).join(" / "))}. Дүүрэн цэг — сургалт, цагаан хүрээтэй — шалгалт, улаан цагираг — буруу ангилсан шалгалтын цэг. «Алхам» нь ${o.method === "nb" ? "сургалтын хувийг" : "нарийн төвөгтэй байдлыг"} нэг шат ахиулна.</p>`
    : `<p style="margin:0"><b>Кластерчлал:</b> шошгыг ашиглахгүй. ✕ — кластерын төв. ${O().cm === "hier" ? "Шаталсан арга давталтгүй: нэгтгэлийн түүхийг k-д таслана." : "«Алхам» — k-дундажийн нэг давталт (хуваарилах → төвийг шинэчлэх)."}</p>`); }
  // ангиллын шат: kNN k 25 → 1, мод 1 → 8, Байес сургалтын хувь 30 → 90
  const ladder = (o) => (o.method === "knn" ? ["kn", [25, 21, 17, 13, 9, 7, 5, 3, 1]] : o.method === "tree" ? ["depth", [1, 2, 3, 4, 5, 6, 7, 8]] : ["train", [30, 40, 50, 60, 70, 80, 90]]);
  function addRow() { const o = O(); if (o.task === "cls") { const e = cls(); X.row(["Ангилал", NM[o.method], o.method === "knn" ? "k = " + o.kn : o.method === "tree" ? "гүн " + o.depth : "сургалт " + o.train + " %",
      o.norm ? "тийм" : "үгүй", +(e.aTr * 100).toFixed(1), +(e.aTe * 100).toFixed(1)]); }
    else { const q = cur(); X.row(["Кластер", O().cm === "hier" ? "Шаталсан" : "k-дундаж", `k = ${o.kc}` + (O().cm === "hier" ? "" : `, давт. ${q.it}`), o.norm ? "тийм" : "үгүй", +q.sse.toFixed(1), +q.r.sil.toFixed(3)]); } }
  function stepCls() { const o = O(), [k, L] = ladder(o), i = L.indexOf(+o[k]), nx = L[(i + 1) % L.length]; X.setParam(k, nx); draw(); addRow(); X.step(o.method === "knn" ? 0 : 2); return i + 1 >= L.length - 1; }
  function verdictCls() {
    const o = O(), e = cls(), b = e.curve.reduce((m, q) => (q[2] > m[2] + 1e-9 ? q : m), e.curve[0]), top = o.method === "knn" ? e.curve[0] : e.curve[e.curve.length - 1];
    let s = `<b>${esc(NM[o.method])}:</b> шалгалтын хамгийн өндөр нарийвчлал ${pct(b[2], 1)} — ${o.method === "knn" ? "k = " + b[0] : o.method === "tree" ? "гүн " + b[0] : "сургалт " + b[0] + " %"}`
      + ` (сургалт ${pct(b[1], 1)}). `;
    if (o.method !== "nb") s += `Хамгийн нарийн төвөгтэй үед (${o.method === "knn" ? "k = 1" : "гүн 8"}) сургалт ${pct(top[1], 1)}, шалгалт ${pct(top[2], 1)} — `
      + (top[1] - top[2] > 0.05 ? "<b>хэт тохиролт</b>: сургалтын нарийвчлал загварын чанарыг хэтрүүлнэ.<br>" : "зөрүү бага.<br>");
    if (o.method === "knn" && !o.norm) { const n2 = mlCls(D, S.seed, Object.assign({}, o, { norm: true })); s += `<b>Яагаад:</b> шинж хэвийн болоогүй — «${esc(ML.F[0][0])}» (±${ML.F[0][3]}) «${esc(ML.F[1][0])}»-аас (±${ML.F[1][3]}) ~40 дахин том тул зай нь бараг нэг шинжээр тодорхойлогдоно. `
      + `Хэвийн болговол k = ${o.kn}-д шалгалт ${pct(n2.aTe, 1)} (одоо ${pct(e.aTe, 1)}).`; }
    else if (o.method === "knn") s += "<b>Яагаад:</b> жижиг k шуугианыг цээжилнэ, том k хилийг хэт гөлгөр болгоно; шалгалтын муруйн оргил нь тэнцвэр.";
    else if (o.method === "tree") s += "<b>Яагаад:</b> гүн мод цэг бүрийг тусад нь хуваан шуугианыг цээжилнэ; мод масштабд үл хамаарна (босго нь эрэмбээр).";
    else s += "<b>Яагаад:</b> Гауссын Байес шинж бүрийг анги дотроо хэвийн тархалттай, хоорондоо хамааралгүй гэж үзнэ — саран, цагираг хэлбэрт хил нь хэт энгийн байж болно.";
    return s;
  }
  function verdictClu() {
    const o = O(), u = clu(), q = cur(), bs = u.runs.slice(1).reduce((m, r) => (r.sil > m.sil + 1e-9 ? r : m), u.runs[1]);
    let s = `<b>${u.hier ? "Шаталсан" : "k-дундаж"}, k = ${o.kc}:</b> SSE ${nf(q.sse, 1)}, силуэт ${nf(q.r.sil, 3)}, жинхэнэ ангитай таарц ${pct(q.r.pur, 1)}${u.hier ? "" : `, ${q.itMax} давталтад нийлсэн`}.<br>`
      + `Силуэт хамгийн өндөр нь k = ${bs.k} (${nf(bs.sil, 3)}). Тохой: SSE k-аар үргэлж буурна — огцом буурахаа больсон k-г сонго.<br>`;
    if (!o.norm) { const n2 = mlClu(D, S.seed, Object.assign({}, o, { norm: true })); s += `<b>Яагаад:</b> шинж хэвийн болоогүй — зай нь «${esc(ML.F[0][0])}»-аар тодорхойлогдоно; хэвийн болговол k = ${o.kc}-д таарц ${pct(n2.runs[o.kc - 1].pur, 1)}.`; }
    else if (o.sc === "moons" || o.sc === "circ") s += "<b>Яагаад:</b> k-дундаж гүдгэр, ойролцоо хэмжээтэй бөөгнөрөл таамагладаг — саран, цагираг хэлбэрийг зөв салгаж чадахгүй.";
    else s += "<b>Яагаад:</b> тусгаарлагдсан гүдгэр бөөгнөрөлд силуэт өндөр, k-дундаж сайн ажиллана.";
    return s;
  }
  return {
    title: "Ангилал ба кластерчлал: шийдвэрийн хил, тохой, силуэт",
    goal: "Харилцагчийн 2 шинжээр <b>ангилах</b> (kNN, мод, Байес) ба <b>кластерчлах</b> (k-дундаж, шаталсан): шийдвэрийн хил, хэт тохиролт, шинжийн масштаб, тохой ба силуэтээр k сонгох.",
    kit: ["Шийдвэрийн хилийн гадаргуу (40 × 28 тор)", "240 харилцагчийн цэг (сургалт / шалгалт)", "Кластерын төвийн багана", "Самбар: хил, үзүүлэлт, муруй"],
    theory: "<p><b>kNN:</b> шинэ цэгийг хамгийн ойр k сургалтын цэгийн олонхын ангид; зай нь Евклидийн тул шинжийн масштабад мэдрэмтгий — z = (x − μ)/σ-ээр хэвийн болгоно. "
      + "Хоёр ангид сондгой k тэнцээ үүсгэхгүй. <b>Мод:</b> Жини-гийн цэвэр бус байдлыг бууруулах босгоор хуваана; гүн ихсэх тусам сургалтын алдаа буурч шалгалтынх өснө. "
      + "<b>Гауссын наив Байес:</b> P(анги | x) ∝ P(анги)·Πⱼ N(xⱼ; μ, σ²).</p>"
      + "<p><b>k-дундаж:</b> хуваарилах (ойрын төв) ↔ төвийг дунджаар шинэчлэх; SSE = Σ‖x − төв‖² давталт бүрд өсөхгүй. Эхлэл: санамсаргүй k цэг эсвэл k-дундаж++ (зайны квадраттай пропорциональ магадлалаар). "
      + "<b>Шаталсан:</b> дундаж холбоосоор хамгийн ойр хоёр бүлгийг нэгтгэнэ — нэг удаа тооцоод дурын k-д таслана. "
      + "<b>Силуэт:</b> s = (b − a)/max(a, b), a — өөрийн кластерын дундаж зай, b — хамгийн ойр өөр кластерынх; нэг гишүүнтэй кластерт s = 0.</p>",
    steps: ["«Саран хэлбэр» дээр kNN-ийн k-г 25 → 1 болгон сургалт, шалгалтын нарийвчлалыг харьцуул.", "«Хэвийн болгох»-ыг асааж kNN-ийн хил хэрхэн өөрчлөгдөхийг ажигла (мод, Байест нөлөөгүй).",
      "Модны гүнийг 1 → 8 болгож хэт тохиролтыг ол.", "Кластерчлал руу шилжиж «Алхам»-аар k-дундажийн давталтыг нэг нэгээр нь үз.", "Тохой (SSE) ба силуэтээр k-г сонгож, шаталсан аргатай харьцуул."],
    params: [{ k: "task", n: "Даалгавар", opts: [["cls", "Ангилал (шошготой)"], ["clu", "Кластерчлал (шошгогүй)"]], v: "cls" },
      { k: "scene", n: "Өгөгдлийн дүр зураг", opts: ML.SC, v: "moons" },
      { k: "method", n: "Ангиллын арга", opts: [["knn", "k ойрын хөрш (kNN)"], ["tree", "Шийдвэрийн мод"], ["nb", "Гауссын наив Байес"]], v: "knn" },
      { k: "kn", n: "kNN: хөршийн тоо k", min: 1, max: 25, step: 2, v: 5 }, { k: "depth", n: "Модны гүн", min: 1, max: 8, step: 1, v: 3 },
      { k: "noise", n: "Шуугиан", min: 0, max: 0.6, step: 0.05, v: 0.15 }, { k: "train", n: "Сургалтын хувь", u: "%", min: 30, max: 90, step: 10, v: 70 },
      { k: "kc", n: "Кластерын тоо k", min: 2, max: 8, step: 1, v: 3 }, { k: "cm", n: "Кластерын арга", opts: [["km", "k-дундаж"], ["hier", "Шаталсан (дундаж холбоос)"]], v: "km" },
      { k: "init", n: "k-дундажийн эхлэл", opts: [["rand", "Санамсаргүй"], ["plus", "k-дундаж++"]], v: "rand" }, { k: "norm", n: "Шинжийг хэвийн болгох (z)", bool: true, v: false }],
    actions: [{ k: "step", n: "Алхам", icon: "play", pri: true }, { k: "run", n: "Бүгдийг ажиллуулах", icon: "play" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Хөршийн тоо k (их — энгийн)", y: "Нарийвчлал, %", type: "both", series: [{ n: "Сургалт", c: GRY }, { n: "Шалгалт", c: ORG }], xr: [1, 25] },
    cols: ["Даалгавар", "Арга", "Тохиргоо", "Хэвийн", "Сургалт % | SSE", "Шалгалт % | силуэт"],
    view: B.stage(15.2, 6.2, { h: 6.7 }),
    reset() { S = st0(); S.seed = seed0(); anim = -1; sw = null; X.result(null); draw(); },
    onParam(k) {
      anim = -1; sw = null; X.result(null);
      if (["scene", "noise", "norm", "cm", "init", "kc", "task"].includes(k)) S.it = 0;
      X.step(k === "norm" ? 1 : k === "depth" ? 2 : k === "kc" || k === "cm" ? 4 : k === "init" || O().task === "clu" ? 3 : 0); draw();
    },
    onAction(k) {
      const o = O();
      if (k === "new") { S.seed = seed0(); S.it = 0; anim = -1; sw = null; X.result(null); draw(); return; }
      if (o.task === "cls") {
        if (k === "step") { sw = null; anim = -1; if (stepCls()) X.result(verdictCls()); }
        else { const [p, L] = ladder(o); X.setParam(p, L[0]); X.clearRows(); sw = { p, L, i: 0 }; anim = 0; X.result(null); draw(); addRow(); }
        return;
      }
      const u = clu();
      if (u.hier) { addRow(); X.result(verdictClu()); X.note("Шаталсан арга давталтгүй — нэгтгэлийн түүхийг k-д таслана"); X.step(4); return; }
      const q = cur();
      if (k === "step") { if (q.conv) { X.note("Нийлсэн — төвүүд өөрчлөгдөхгүй. Шинээр эхлэхийн тулд k, эхлэлийг сольж үзнэ үү"); X.result(verdictClu()); return; }
        S.it = q.it + 1; draw(); addRow(); X.step(3); if (cur().conv) X.result(verdictClu()); }
      else { if (q.conv) S.it = 0; anim = 0; X.result(null); draw(); X.step(3); }
    },
    tick(dt) {
      tt += dt; let mv = false; for (let j = 0; j < 8; j++) if (CP[j] && CT[j]) { for (const a of [0, 1]) { const d = CT[j][a] - CP[j][a]; if (Math.abs(d) > 1e-3) { CP[j][a] += d * Math.min(1, dt * 8); mv = true; } } } if (mv) putC();
      if (anim < 0) return; anim += dt; if (anim < 0.45) return; anim = 0;
      if (sw) { sw.i++; if (sw.i >= sw.L.length) { sw = null; anim = -1; X.result(verdictCls()); return; } X.setParam(sw.p, sw.L[sw.i]); draw(); addRow(); return; }
      const q = cur(); if (q.conv || O().task !== "clu") { anim = -1; addRow(); X.result(verdictClu()); return; } S.it = q.it + 1; draw();
    },
    read() {
      const o = O(); data();
      if (o.task === "cls") { const e = cls(); return [["Арга", NM[o.method] + ", " + (o.method === "knn" ? "k = " + o.kn : o.method === "tree" ? "гүн " + o.depth : "сургалт " + o.train + " %")],
        ["Сургалтын нарийвчлал", pct(e.aTr, 1)], ["Шалгалтын нарийвчлал", pct(e.aTe, 1)], ["Буруу ангилсан (шалгалт)", nfi(e.bad.length), "цэг"], ["Сургалт / шалгалт", `${e.tr.length} / ${e.te.length}`],
        ["Хэвийн болгосон", o.norm ? "тийм" : "үгүй"]]; }
      const u = clu(), q = cur(); return [["Кластер", `${u.hier ? "шаталсан" : "k-дундаж"}, k = ${o.kc}`], ["Давталт", u.hier ? "—" : `${q.it} / ${q.itMax}${q.conv ? " (нийлсэн)" : ""}`],
        ["SSE", nf(q.sse, 1)], ["Силуэт (нийлсэн)", nf(q.r.sil, 3)], ["Жинхэнэ ангитай таарц", pct(q.r.pur, 1)], ["Хэвийн болгосон", o.norm ? "тийм" : "үгүй"]];
    },
    busy: () => anim >= 0,
    snap: () => ({ seed: S.seed, it: S.it }),
    load(s) { const n = st0(); keep(n, s); n.seed = Math.floor(fin(+n.seed, 1)); if (!(n.seed >= 1 && n.seed <= 4294967295)) return; n.it = clamp(Math.round(fin(+n.it)), 0, 60);
      S = n; anim = -1; sw = null; CP.fill(null); K.settle(); draw(); },
  };
};
M.ml.model = { ML, data: mlData, cls: mlCls, clu: mlClu, cutH, knnLists, knnVote };

/* ======================= reg — олон хүчин зүйлт регресс [Ш] =======================
   156 долоо хоног: борлуулалт (мян ш) = 300 − 22·үнэ + 30·ln(зар) + 14·өрсөлдөгчийн үнэ + улирал (Q1 −15, Q2 +5, Q3 +25, Q4 −5) + ε, ε — AR(1) ρ = 0.25, σ = 12.
   Үнэ (мян ₮) = 12 + 0.9·z₁ (AR(1) 0.5), өрсөлдөгчийн үнэ = 12.5 + 0.9·(0.6·z₁ + 0.8·z₂) → corr ≈ 0.6: орхивол β̂ үнэ ≈ −22 + 14·0.6 ≈ −13.6 (хазайлт).
   Промо зардал = 2.6 + 1.6·ln(зар) + 0.2·z (бодит нөлөөгүй) → ln(зар)-тай corr ≈ 0.97, VIF ≈ 17. Улирлын 4 хуурмаг + сул гишүүн → XᵀX урвуугүй (ols.ok = false).
   log-log: ln(борлуулалт) ~ ln(үнэ), ln(зар), ln(промо), ln(өрс. үнэ) + хуурмаг — коэффициент нь мэдрэмж; таамаг = exp(…) (медиан). */
const RG = { N: 156, B0: 300, BP: -22, BA: 30, BC: 14, SEA: [-15, 5, 25, -5], SIG: 12, RHO: 0.25, AD0: 1.5,
  V: [["vp", "Үнэ"], ["va", "ln(зар)"], ["vm", "Промо зардал"], ["vc", "Өрсөлдөгчийн үнэ"], ["vs", "Улирал (Q2–Q4)"], ["v4", "Q1 хуурмаг"]] };
function regData(seed) {
  const R = rx(hash(seed, "reg")), D = { p: [], c: [], la: [], m: [], q: [], S: [] }; let zp = R.g(), e = 0;
  for (let t = 0; t < RG.N; t++) {
    zp = 0.5 * zp + Math.sqrt(0.75) * R.g(); const zc = 0.6 * zp + 0.8 * R.g(), la = 0.4 + 0.5 * R.g(), q = Math.floor((t % 52) / 13), p = 12 + 0.9 * zp, c = 12.5 + 0.9 * zc;
    e = RG.RHO * e + Math.sqrt(1 - RG.RHO * RG.RHO) * RG.SIG * R.g();
    D.p.push(p); D.c.push(c); D.la.push(la); D.m.push(Math.max(0.2, 2.6 + 1.6 * la + 0.2 * R.g())); D.q.push(q); D.S.push(RG.B0 + RG.BP * p + RG.BA * la + RG.BC * c + RG.SEA[q] + e);
  }
  D.pm = st.mean(D.p); return D;
}
// v: {vp, va, vm, vc, vs, v4} · tf: "lin" | "log" → {f (st.ols), names[], cols[][], mean[], L, at(price, ad) → мөр}
function regFit(D, v, tf) {
  const L = tf === "log", g = (x) => (L ? Math.log(x) : x), cols = [], names = [], kind = [];
  if (v.vp) { cols.push(D.p.map(g)); names.push(L ? "ln(үнэ)" : "Үнэ"); kind.push("p"); }
  if (v.va) { cols.push(D.la.slice()); names.push("ln(зар)"); kind.push("a"); }
  if (v.vm) { cols.push(D.m.map(g)); names.push(L ? "ln(промо)" : "Промо"); kind.push("m"); }
  if (v.vc) { cols.push(D.c.map(g)); names.push(L ? "ln(өрс. үнэ)" : "Өрс. үнэ"); kind.push("c"); }
  if (v.vs) [1, 2, 3].forEach((k) => { cols.push(D.q.map((x) => (x === k ? 1 : 0))); names.push("Q" + (k + 1)); kind.push("d"); });
  if (v.v4) { cols.push(D.q.map((x) => (x === 0 ? 1 : 0))); names.push("Q1"); kind.push("d"); }
  const X = D.S.map((_, i) => cols.map((c) => c[i])), y = L ? D.S.map(Math.log) : D.S.slice(), f = st.ols(X, y), mean = cols.map((c) => st.mean(c));
  const at = (price, ad) => kind.map((k, j) => (k === "p" ? g(price) : k === "a" ? Math.log(ad) : mean[j]));
  const pred = (price, ad) => { if (!f.ok) return null; const r = f.predict(at(price, ad)), E = (u) => (L ? Math.exp(u) : u); return { y: E(r.y), pi: r.pi.map(E), ci: r.ci.map(E) }; };
  const ip = kind.indexOf("p"); return { f, names, kind, L, pred, bp: ip >= 0 && f.ok ? f.b[ip + 1] : NaN, vmax: f.ok && f.vif.length ? Math.max(...f.vif) : 1 };
}
const RV = (o) => ({ vp: !!o.vp, va: !!o.va, vm: !!o.vm, vc: !!o.vc, vs: !!o.vs, v4: !!o.v4 });
function regTasks(seed, D) {
  const R = rx(hash(seed, "rtk")), T0 = { vp: 1, va: 1, vc: 1, vs: 1 }, bp = (v) => regFit(D, v, "lin").bp, f1 = (b) => "β̂ үнэ ≈ " + nf(b, 1);
  const c1 = [["Өрсөлдөгчийн үнэ", bp({ vp: 1, va: 1, vs: 1 }), true], ["Промо зардал", bp({ vp: 1, va: 1, vc: 1, vs: 1, vm: 1 })], ["ln(зар)", bp({ vp: 1, vc: 1, vs: 1 })],
    ["Улирлын хуурмаг", bp({ vp: 1, va: 1, vc: 1 })], ["Аль нь ч биш", bp(T0)]];
  const o1 = R.shuffle(c1.map((q, i) => [i === 4 ? `${q[0]} — ${f1(q[1])} хэвээр` : `${q[0]} — орхивол ${f1(q[1])}`, i === 0]));
  const M = regFit(D, T0, "lin"), W = regFit(D, { vp: 1, va: 1, vs: 1 }, "lin"), p5 = D.pm * 0.95, fx = (r, k = "pi") => `${nf(r.y, 1)} (${nf(r[k][0], 1)} … ${nf(r[k][1], 1)})`;
  const a = M.pred(p5, RG.AD0), c3 = [fx(a), fx(W.pred(p5, RG.AD0)), fx(a, "ci"), fx(M.pred(D.pm, RG.AD0)), fx(M.pred(D.pm * 1.05, RG.AD0))], o3 = R.shuffle(c3.map((s, i) => [s, i === 0]));
  return [{ q: "Үнийн коэффициентийг хазайлтгүй үнэлэхэд аль хувьсагчийг заавал оруулах вэ? (шугаман загвар; хувьсагчийг асааж, унтрааж β̂ үнийг харьцуул)", opts: o1.map((q) => q[0]), ans: o1.findIndex((q) => q[1]) },
    { q: "Коллинеар байдлыг шийд: бүх VIF < 10, үнэ ба өрсөлдөгчийн үнэ загварт, засварласан R² бүрэн загвараас (5 хувьсагч + улирал) 0.01-ээс илүү буурахгүй. Тохируулаад «Шалгах».", opts: null },
    { q: `Үнийг дунджаас 5 % бууруулбал (${nf(p5, 2)} мян ₮; зар ${nf(RG.AD0, 1)} сая ₮, бусад нь дундаж) долоо хоногийн борлуулалт, 95 %-ийн ТААМАГЛАЛЫН завсар (мян ш) аль нь вэ?`,
      opts: o3.map((q) => q[0]), ans: o3.findIndex((q) => q[1]) }];
}

M.reg = (X, K, B) => {
  const st0 = () => ({ seed: 1, task: 0, ok: [-1, -1, -1] }); let S = st0(), D = null, Dk = 0, TK = null, F = null, Fk = "";
  const O = () => { const p = X.p; return Object.assign(RV(p), { tf: p.tf === "log" ? "log" : "lin", rp: ["fit", "time", "qq"].includes(p.rp) ? p.rp : "fit", pp: clamp(Math.round(fin(+p.pp)), -20, 20),
    pa: clamp(fin(+p.pa, RG.AD0), 0.5, 5), ans: AIX(p.answer) }); };
  const data = () => { if (Dk !== S.seed || !D) { D = regData(S.seed); TK = regTasks(S.seed, D); Dk = S.seed; F = null; Fk = ""; } return D; };
  const fit = () => { data(); const o = O(), k = JSON.stringify([S.seed, RV(o), o.tf]); if (k !== Fk) { F = regFit(D, RV(o), o.tf); Fk = k; } return F; };
  const vstr = (o) => RG.V.filter(([k]) => o[k]).map(([, n]) => n.replace(/ \(.*\)/, "")).join(", ") || "зөвхөн сул гишүүн";
  // 3D: үнэ (x) × ln(зар) (z) × борлуулалт (y) сарнилын үүл + регрессийн хавтгай (бусад нь дундаж) + үлдэгдлийн саваа; ард нь самбар
  const W3 = 7.6, D3 = 3.0, Z3 = 1.9, H3 = 2.3, FL = K.field(12, 10, W3, D3, { op: 0.45 });
  K.put(K.plate(W3 + 0.8, D3 + 0.6, "#dbe3ec"), 0, -0.12, Z3); K.put(FL.mesh, 0, 0, Z3);
  const PI = K.inst(K.ballGeo(), RG.N, { r: 0.35 }), RI = K.inst(K.rodGeo(), RG.N, { glow: true });
  K.label("Үнэ →", [W3 / 2 - 0.5, 0.05, Z3 + D3 / 2 + 0.35]); K.label("ln(зар): их ↑", [W3 / 2 + 0.2, 0.05, Z3 - D3 / 2 - 0.1]); K.label("Борлуулалт ↑", [-W3 / 2 - 0.2, H3 * 0.6, Z3 + D3 / 2]);
  const DB = B.dash({ w: 14, h: 6.0, at: [0, 0, -2.7], y: 0.9, cols: 3, rows: 2, title: "Олон хүчин зүйлт регресс: 156 долоо хоног" });
  const T = [DB.tile(0, 0, 2, 1, null, "Коэффициент"), DB.tile(2, 0, 1, 1, null, "Загварын үзүүлэлт"), DB.tile(0, 1, 1, 1, null, "Бодит ба таамаг"), DB.tile(1, 1, 2, 1, null, "Даалгавар")];
  const QC = ["#2563eb", "#16a34a", "#f97316", "#7c3aed"], f2 = (v, d = 2) => (Number.isFinite(v) ? nf(v, d) : "—"), pf = (v) => (v < 0.001 ? "< 0.001" : nf(v, 3));
  function draw() {
    data(); const o = O(), e = fit(), f = e.f, t = TK[S.task], pr = e.pred(D.pm * (1 + o.pp / 100), o.pa), p0 = e.pred(D.pm, o.pa);
    T[0].set((c, x, y, w, h) => { if (!f.ok) { [["Загварыг тооцох боломжгүй: XᵀX урвуугүй.", RED], [o.vs && o.v4 ? "4 улирлын хуурмаг + сул гишүүн: Q1 + Q2 + Q3 + Q4 = 1 — сул гишүүнтэй яг давхцана" : "Хувьсагчид шугаман хамааралтай", "#334155"],
        ["(хуурмаг хувьсагчийн урхи). Нэг хуурмагийг (жишээ нь Q1) хас.", "#334155"]].forEach(([s, cl], i) => KIT.tx(c, s, x + 4, y + 26 + i * 34, { s: i ? 18 : 21, w: i ? 600 : 800, c: cl, max: w - 8 })); return; }
      B.draw.tablex(c, x, y, w, h, { cols: ["Хувьсагч", "β̂", "SE", "t", "p", "VIF"], rows: ["Сул гишүүн", ...e.names].map((n, j) => [n, f2(f.b[j], e.L ? 3 : 2), f2(f.se[j], e.L ? 3 : 2), f2(f.t[j]), pf(f.p[j]), j ? f2(f.vif[j - 1], 1) : "—"]),
        hl: (r, ci) => (r > 0 && ci === 5 && f.vif[r - 1] >= 10 ? "#fee2e2" : r > 0 && ci === 4 && f.p[r] >= 0.05 ? "#fef9c3" : null) }, { cw: [1.6, 1, 1, 0.8, 0.9, 0.8], s: 15 }); });
    T[1].set((c, x, y, w, h) => { const L = [["R² / засв. R²", f.ok ? `${nf(f.r2, 3)} / ${nf(f.adjR2, 3)}` : "—"], ["F (p)", f.ok && e.names.length ? `${nf(f.F, 1)} (${pf(f.pF)})` : "—"], ["Дурбин–Ватсон", f.ok ? nf(f.dw, 2) : "—"],
      ["Үлдэгдлийн s", f.ok ? nf(f.s, e.L ? 4 : 2) : "—"], [`Таамаг (үнэ ${sgn(o.pp, 0)} %)`, pr ? nf(pr.y, 1) + " мян ш" : "—"], ["95 % таамаглалын завсар", pr ? `${nf(pr.pi[0], 1)} … ${nf(pr.pi[1], 1)}` : "—"],
      ["Өөрчлөлт (үнэ 0 %-иас)", pr && p0 ? sgn(pr.y - p0.y, 1) + " мян ш" : "—"]], rh = h / L.length;
      L.forEach(([a, b], i) => { KIT.tx(c, a, x + 2, y + rh * (i + 0.5), { s: 15, c: "#475569", max: w * 0.5 }); KIT.tx(c, b, x + w - 2, y + rh * (i + 0.5), { s: 17, w: 800, a: "right", max: w * 0.5, c: "#0f172a" }); }); });
    T[2].set((c, x, y, w, h) => { if (!f.ok) return; const E = (u) => (e.L ? Math.exp(u) : u); B.draw.scatter(c, x, y, w, h, f.fitted.map((v, i) => [E(v), D.S[i], D.q[i]]), { s: 14, cc: QC, line: [0, 1], xl: "Таамаг", yl: "Бодит", r: 3.5 }); });
    T[3].set((c, x, y, w, h) => { let yy = y + 4;
      for (const s of wrapTxt(c, t.q, w - 4, 16)) { KIT.tx(c, s, x + 2, yy + 10, { s: 16, w: 700, c: "#0f172a", max: w - 4 }); yy += 21; }
      yy += 4; if (t.opts) t.opts.forEach((s, i) => { const sel = i === o.ans, res = S.ok[S.task] >= 0 && i === t.ans; if (sel) { c.fillStyle = "#fef9c3"; c.fillRect(x, yy, w, 22); }
        KIT.tx(c, `${LT[i]}) ${s}`, x + 4, yy + 11, { s: 15, w: sel ? 800 : 600, c: res ? GRN : "#334155", max: w - 8 }); yy += 23; });
      else KIT.tx(c, `Одоо: max VIF ${f.ok ? nf(e.vmax, 1) : "—"}, засв. R² ${f.ok ? nf(f.adjR2, 3) : "—"}`, x + 4, yy + 12, { s: 16, w: 700, c: "#334155", max: w - 8 });
      KIT.tx(c, `Даалгавар ${S.task + 1} / 3 · ${S.ok.filter((v) => v === 1).length} зөв`, x + 4, y + h - 12, { s: 15, c: "#64748b" });
      if (S.ok[S.task] >= 0) KIT.tx(c, S.ok[S.task] ? "Зөв" : "Буруу", x + w - 4, y + h - 12, { s: 18, w: 800, a: "right", c: S.ok[S.task] ? GRN : RED }); });
    chart(e); scene(e); DB.dirty(); ui();
  }
  function wrapTxt(c, s, w, fs) { c.save(); c.font = `700 ${fs}px sans-serif`; const out = []; let cur = ""; for (const wd of String(s).split(" ")) { const t2 = cur ? cur + " " + wd : wd; if (c.measureText(t2).width > w && cur) { out.push(cur); cur = wd; } else cur = t2; }
    if (cur) out.push(cur); c.restore(); return out.slice(0, 5); }
  function chart(e) { const f = e.f, o = O(); if (!f.ok) { X.chartCfg({ x: "Таамаг", y: "Үлдэгдэл", type: "scatter", series: [{ n: "Үлдэгдэл", c: BLU }], lines: [] }); X.plotSet(0, []); return; }
    if (o.rp === "qq") { const r = f.resid.slice().sort((a, b) => a - b), n = r.length, s = f.s || 1;
      X.chartCfg({ x: "Онолын квантиль (хэвийн)", y: "Стандартчилсан үлдэгдэл", type: "both", series: [{ n: "Үлдэгдэл", c: BLU }, { n: "y = x", c: GRY }], lines: [] });
      X.plotSet(0, r.map((v, i) => [+st.PhiInv((i + 0.5) / n).toFixed(3), +(v / s).toFixed(3)])); X.plotSet(1, [[-3, -3], [3, 3]]); return; }
    const tm = o.rp === "time"; X.chartCfg({ x: tm ? "Долоо хоног" : "Таамаг (тохируулсан утга)", y: "Үлдэгдэл", type: tm ? "both" : "scatter", series: [{ n: "Үлдэгдэл", c: BLU }], lines: [{ y: 0, n: "0", c: GRY }] });
    X.plotSet(0, f.resid.map((v, i) => [tm ? i + 1 : +f.fitted[i].toFixed(e.L ? 4 : 2), +v.toFixed(e.L ? 4 : 2)])); }
  function scene(e) {
    const [p0, p1] = st.minmax(D.p), [a0, a1] = st.minmax(D.la), [s0, s1] = st.minmax(D.S), sx = (p) => -W3 / 2 + W3 * (p - p0) / (p1 - p0), sz = (la) => Z3 - D3 / 2 + D3 * (a1 - la) / (a1 - a0),
      sy = (v) => clamp(0.08 + H3 * (v - s0) / (s1 - s0), 0, H3 + 0.4), f = e.f, E = (u) => (e.L ? Math.exp(u) : u);
    D.S.forEach((v, i) => { const x = sx(D.p[i]), z = sz(D.la[i]), y = sy(v); PI.set(i, x, y, z, 0.07); PI.color(i, QC[D.q[i]]);
      if (f.ok) { const yf = sy(E(f.fitted[i])); if (Math.abs(yf - y) > 0.01) { RI.seg(i, [x, Math.min(y, yf), z], [x, Math.max(y, yf), z], 0.012); RI.color(i, v > E(f.fitted[i]) ? "#16a34a" : RED); } else RI.hide(i); } else RI.hide(i); });
    FL.mesh.visible = f.ok;
    if (f.ok) { const m = e.pred; FL.set((i, j) => { const p = p0 + (p1 - p0) * i / 11, la = a1 - (a1 - a0) * j / 9, r = m(p, Math.exp(la)); return [r ? sy(r.y) : 0, "#8b5cf6"]; }); }
  }
  function ui() { const o = O(), t = TK[S.task]; K.ui(`<p style="margin:0 0 4px"><b>Даалгавар ${S.task + 1} / 3:</b> ${esc(t.q)}</p>` + (t.opts ? `<ol type="A" style="margin:0;padding-left:20px">${t.opts.map((s, i) => `<li${i === o.ans ? ' style="font-weight:700"' : ""}>${esc(s)}</li>`).join("")}</ol>` : "")); }
  function check() { const o = O(), t = TK[S.task]; if (t.opts) return o.ans === t.ans; const e = fit(), full = regFit(D, { vp: 1, va: 1, vm: 1, vc: 1, vs: 1 }, o.tf);
    return e.f.ok && o.vp && o.vc && e.vmax < 10 && e.f.adjR2 >= full.f.adjR2 - 0.01; }
  function verdict() { const n = S.ok.filter((v) => v === 1).length, a = regFit(D, { vp: 1, va: 1, vc: 1, vs: 1 }, "lin"), b = regFit(D, { vp: 1, va: 1, vs: 1 }, "lin"), c = regFit(D, { vp: 1, va: 1, vm: 1, vc: 1, vs: 1 }, "lin");
    return `<b>Дүн: ${n} / 3 зөв.</b><br><b>Орхигдсон хувьсагч:</b> өрсөлдөгчийн үнэ үнэтэй хамааралтай (r = ${nf(st.corr(D.p, D.c), 2)}) тул орхивол β̂ үнэ ${nf(b.bp, 1)} (оруулбал ${nf(a.bp, 1)}) — `
      + `хазайлт ≈ β<sub>өрс</sub>·Cov(үнэ, өрс)/Var(үнэ).<br><b>Коллинеар байдал:</b> промо ба ln(зар) хоёулаа орвол VIF ${nf(c.vmax, 1)} — SE ${nf(Math.sqrt(c.vmax), 1)} дахин томорно; нэгийг нь хас.<br>`
      + "<b>Таамаглалын завсар</b> = ŷ ± t·s·√(1 + x₀ᵀ(XᵀX)⁻¹x₀) нь дундажийн завсраас (1-гүй) үргэлж өргөн — шинэ долоо хоногийн борлуулалтад таамаглалынхыг ашигла."; }
  return {
    title: "Олон хүчин зүйлт регресс: хазайлт, коллинеар байдал, таамаглал",
    goal: "Долоо хоногийн борлуулалтыг үнэ, зар, промо, өрсөлдөгчийн үнэ, улирлаар тайлбарлах регрессийг байгуулж <b>орхигдсон хувьсагчийн хазайлт</b>, <b>VIF</b>, "
      + "хуурмаг хувьсагчийн урхи, үлдэгдлийг шинжлээд <b>95 %-ийн таамаглалын завсартай</b> таамаг гаргана.",
    kit: ["3D сарнилын үүл: үнэ × ln(зар) × борлуулалт", "Регрессийн хавтгай (бусад нь дундаж)", "Үлдэгдлийн саваа (ногоон +, улаан −)", "Коэффициентийн хүснэгт, VIF", "Бодит ба таамгийн график"],
    theory: "<p><b>OLS:</b> β̂ = (XᵀX)⁻¹Xᵀy; SE(β̂ⱼ) = s·√[(XᵀX)⁻¹]ⱼⱼ, t = β̂/SE. R² = 1 − SSE/SST, засварласан R² = 1 − (1 − R²)(n − 1)/(n − k − 1). "
      + "Дурбин–Ватсон ≈ 2(1 − ρ̂) — үлдэгдлийн автокорреляц.</p><p><b>Орхигдсон хувьсагч:</b> жинхэнэ загварт байгаа z-г орхивол β̂ₓ → βₓ + β<sub>z</sub>·Cov(x, z)/Var(x). "
      + "<b>VIF</b>ⱼ = 1/(1 − Rⱼ²) — бусад хувьсагчаар тайлбарлагдах хэмжээ; 10-аас их бол SE хөөрнө. <b>Хуурмаг:</b> k ангилалд k − 1 хуурмаг + сул гишүүн; k хуурмаг бол XᵀX урвуугүй.</p>"
      + "<p><b>Таамаг:</b> ŷ₀ ± t<sub>0.975, n−k−1</sub>·s·√(1 + x₀ᵀ(XᵀX)⁻¹x₀) (шинэ ажиглалт); 1-гүй нь дундажийн итгэлийн завсар. "
      + "log-log загварт коэффициент нь мэдрэмж: үнэ 1 %-иар өсөхөд борлуулалт β %.</p>",
    steps: ["Хувьсагчийг асааж, унтрааж коэффициент ба SE хэрхэн өөрчлөгдөхийг ажигла.", "Өрсөлдөгчийн үнийг оруулж, орхиж β̂ үнийг харьцуул (даалгавар 1).",
      "VIF ≥ 10 мөрийг олж коллинеар байдлыг шийд (даалгавар 2).", "Үлдэгдлийн графикийг (таамаг, цаг, QQ) ба Дурбин–Ватсоныг шалга.", "Үнийг −5 % болгож таамаглалын завсарыг уншаад хариул (даалгавар 3)."],
    params: [{ k: "vp", n: "Үнэ", bool: true, v: true }, { k: "va", n: "ln(зар)", bool: true, v: true }, { k: "vm", n: "Промо зардал", bool: true, v: true },
      { k: "vc", n: "Өрсөлдөгчийн үнэ", bool: true, v: false }, { k: "vs", n: "Улирал (Q2–Q4 хуурмаг)", bool: true, v: true }, { k: "v4", n: "Q1 хуурмаг (4 дэх)", bool: true, v: false },
      { k: "tf", n: "Хувиргалт", opts: [["lin", "Шугаман"], ["log", "log-log"]], v: "lin" },
      { k: "rp", n: "Үлдэгдлийн график", opts: [["fit", "Таамгаас"], ["time", "Цагаас"], ["qq", "QQ (хэвийн)"]], v: "fit" },
      { k: "pp", n: "Таамаглах үнэ (дунджаас)", u: "%", min: -20, max: 20, step: 1, v: 0 }, { k: "pa", n: "Таамаглах зар", u: "сая ₮", min: 0.5, max: 5, step: 0.1, v: RG.AD0 },
      { k: "answer", n: "Хариулт", opts: ANS, v: "a" }],
    actions: [{ k: "check", n: "Шалгах", icon: "check", pri: true }, { k: "next", n: "Дараагийн", icon: "play" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Таамаг (тохируулсан утга)", y: "Үлдэгдэл", type: "scatter", series: [{ n: "Үлдэгдэл", c: BLU }], lines: [{ y: 0, n: "0", c: GRY }] },
    cols: ["Даалгавар", "Хувьсагч", "Засв. R²", "max VIF", "β̂ үнэ", "Үр дүн"],
    view: B.stage(15.2, 6.2, { h: 6.9 }),
    reset() { S = st0(); S.seed = seed0(); X.result(null); draw(); },
    onParam(k) { X.step(k === "vc" ? 1 : k === "vm" || k === "va" ? 2 : k === "rp" || k === "tf" ? 3 : k === "pp" || k === "pa" ? 4 : 0); draw(); },
    onAction(k) {
      data();
      if (k === "check") {
        if (S.ok[S.task] >= 0) { X.note("Энэ даалгавар шалгагдсан — «Дараагийн» дарна уу"); return; }
        const good = check(), o = O(), e = fit(), t = TK[S.task]; S.ok[S.task] = good ? 1 : 0;
        X.row([S.task + 1, vstr(o) + (o.tf === "log" ? " (log)" : ""), e.f.ok ? +e.f.adjR2.toFixed(3) : "—", e.f.ok ? +e.vmax.toFixed(1) : "—", Number.isFinite(e.bp) ? +e.bp.toFixed(2) : "—", good ? "зөв" : "буруу"]);
        X.note(good ? "Зөв!" : t.opts ? `Буруу — зөв нь ${LT[t.ans]}) ${t.opts[t.ans]}` : "Буруу — нөхцөлүүдийг (VIF < 10, үнэ ба өрсөлдөгчийн үнэ, засв. R²) шалга", !good);
        if (S.ok.every((v) => v >= 0)) X.result(verdict()); draw();
      } else if (k === "next") {
        if (S.ok.every((v) => v >= 0)) { X.note("Бүх даалгавар шалгагдсан — «Шинэ өгөгдөл»-өөр дахин эхэлнэ"); return; }
        do S.task = (S.task + 1) % 3; while (S.ok[S.task] >= 0); draw();
      } else if (k === "new") { S = st0(); S.seed = seed0(); X.clearRows(); X.result(null); draw(); }
    },
    read() { const o = O(), e = fit(), f = e.f, pr = e.pred(D.pm * (1 + o.pp / 100), o.pa);
      return [["Загвар", f.ok ? `${e.names.length} хувьсагч${o.tf === "log" ? ", log-log" : ""}` : "тооцох боломжгүй (XᵀX урвуугүй)"], ["β̂ үнэ (SE)", f.ok && Number.isFinite(e.bp) ? `${nf(e.bp, e.L ? 3 : 2)} (${nf(f.se[e.kind.indexOf("p") + 1], e.L ? 3 : 2)})` : "—"],
        ["R² / засв. R²", f.ok ? `${nf(f.r2, 3)} / ${nf(f.adjR2, 3)}` : "—"], ["F", f.ok && e.names.length ? nf(f.F, 1) : "—"], ["Дурбин–Ватсон", f.ok ? nf(f.dw, 2) : "—"], ["max VIF", f.ok ? nf(e.vmax, 1) : "—"],
        ["Таамаг (95 % завсар)", pr ? `${nf(pr.y, 1)} (${nf(pr.pi[0], 1)} … ${nf(pr.pi[1], 1)})` : "—", "мян ш"], ["Даалгавар", `${S.task + 1} / 3 (${S.ok.filter((v) => v === 1).length} зөв)`]]; },
    busy: () => false,
    snap: () => ({ seed: S.seed, task: S.task, ok: S.ok.slice() }),
    load(s) { const n = st0(); keep(n, s); n.seed = Math.floor(fin(+n.seed, 1)); if (!(n.seed >= 1 && n.seed <= 4294967295)) return;
      n.task = clamp(Math.round(fin(+n.task)), 0, 2); n.ok = Array.from({ length: 3 }, (_, i) => clamp(Math.round(fin(+n.ok?.[i], -1)), -1, 1)); S = n; K.settle(); draw(); },
  };
};
M.reg.model = { RG, data: regData, fit: regFit, tasks: regTasks };

BIZ.engine("ban", M);
})();
