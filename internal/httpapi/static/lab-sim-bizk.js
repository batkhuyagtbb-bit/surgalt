/* surgalt.mn — бизнес, нийгэм, хүмүүнлэгийн 14 хөдөлгүүрийн (badm, fin, mkt, hrm, opm, mgt, ban, ibz, pad, trd, tour, prl, swk, psy)
   НИЙТЛЭГ KIT: window.SGBizKit (VERSION 1). lab-sim-itk.js (window.SGLabKit)-ийн дээр суурилна; lab.js-ийн SD-ээр itk → bizk → хөдөлгүүр
   дарааллаар ачаалагдана. SGLabKit-ийн функцийг (rng, nf, nfi, pack, keep, gate, tx, wrap, plot, bars, table, heat, K.board, K.inst …) эндээс бүү хай.
     const KIT = window.SGLabKit, BIZ = window.SGBizKit;
     const { clamp, nf, nfi, pack, keep, seed0, esc, tx } = KIT, { rx, hash, st, money, pct, game, des, sdyn, mmc } = BIZ;
     const M = {}; M.firm = (X, K, B, sub) => ({ title, … }); BIZ.engine("badm", M);
   ── А. Бүртгэл ─────────────────────────────────────────────────────────────────────────────────────────────────────────
   engine(key, modes)   modes = {горим: (X, K, B, sub) => инстанс}; K = SGLabKit(X), B = SGBizKit.make(X, K). Танигдахгүй горим, title-гүй инстанс → Error.
   selftest() → string[]  хоосон = бүгд зөв (≈1 с: дотор нь M/M/1-ийн 20 удаагийн DES — хуудас ачаалахад бүү дууд). VERSION = 1. TEAM = 4 багийн өнгө [Та, Альфа, Бета, Гамма].
   ── Б. Цэвэр функц (X шаардахгүй; бүгд SGBizKit.*-д; st.*-ийн функцууд SGBizKit.*-д ч ижил нэрээр бий) ──────────────────────
   формат:  money(v, u = "₮") — ТӨГРӨГӨӨР (сая биш): "1.25 сая ₮" "340 мянга ₮" "2.1 тэрбум ₮" "−5 ₮" "—"; 3 утгат орон, |v| < 999.5 бол бүхэл; u = "" → нэгжгүй.
            pct(frac, d = 1) — ОРОЛТ БУТАРХАЙ: pct(0.125) → "12.5 %"; сөрөг нь "−". sgn(v, d = 1) → "+3.2" | "−1.0" | "0.0". short(v) → "1.2к" "3.4М" "2.1Г" (тэнхлэг).
   санамсаргүй: hash(seed, ...tags) → uint32 ≥ 1 (tags: БҮХЭЛ тоо эсвэл мөр; бутархай нь тайрагдана).
            rx(seed) → R: R() ∈ [0,1) · R.int(a, b) · R.g() · R.pick · R.shuffle (itk.rng-тэй ИЖИЛ урсгал) + R.norm(mu, sd) · R.logn(mean, cv) (арифметик
            дундаж, вариацын коэф.) · R.exp(mean) (ДУНДЖААР) · R.pois(lam) · R.binom(n, p) · R.tri(a, mode, b) · R.bern(p) → 0|1 · R.wpick(жин[]) → индекс (нийлбэр 0 → тэнцүү)
            · R.fork(...tags) → rx(hash(seed, ...tags)) — эцгийн төлөвийг хөдөлгөхгүй, эцгийн ОДООГИЙН төлвөөс үл хамаарна.
   st.* (оролт тоон массив; төгсгөлгүй утгыг алгасна; n хүрэлцэхгүй бол 0 / ok: false; NaN, ±∞ буцаахгүй — «хязгааргүй» статистик BIG = 1e12):
            sum mean sd (түүврийн, n−1) var median quant(a, q) (R-ийн 7-р төрөл) minmax → [min, max] cov corr (хосын аль нэг нь төгсгөлгүй бол алгасна)
            rank → дундаж зэрэглэл (1-ээс) · zscore(вектор) → {Z, mu, sd} | zscore(мөр[][]) → баганаар {Z[][], mu[], sd[]}
            Phi PhiInv (p-г [1e-15, 1−1e-15]-д тайрна) tCdf tInv(p, df) chi2Cdf fCdf binomPmf binomCdf poisCdf lgamma
            tTest(a, b, {paired = false, welch = true}) → {ok, t, df, p, d, mA, mB, sdA, sdB, diff, se, ci: [lo, hi], nA, nB}  (p хоёр талт; хосолсон бол
                 d = dz; b нь ТОО бол нэг түүврийн тест: diff = mA − b). anova(groups[][]) → {ok, F, df1, df2, p, eta2, ssb, ssw, msb, msw, means[], ns[]}
            chi2(table[][]) → {ok, chi2, df, p, V, exp[][], small, n} (Йейтсийн засваргүй; тэг нийлбэртэй мөр, баганыг df-ээс хасна)
            prop2(x1, n1, x2, n2) → {ok, z, p, diff, ci} · wilson(x, n, z = 1.96) → [lo, hi] (n = 0 → [0, 1])
            nFor(d, power = .8, alpha = .05) → n/бүлэг = ⌈2(zα/2 + zβ)²/d² + zα/2²/4⌉ (Гюнтерийн засвар; d ≤ 0 → 0) · power2(d, n, alpha = .05) → 0…1
            ols(X[][] | x[], y[]) → {ok, b[] (b[0] сул гишүүн), se[], t[], p[], r2, adjR2, s, F, pF, dw, resid[], fitted[], vif[], xtxi[][], n, k, df, sse, sst,
                 predict(row) → {y, se (ДУНДЖИЙН), ci: [lo, hi] (дундаж, 95 %), pi: [lo, hi] (шинэ ажиглалт, 95 %)}}; сингуляр, n < k + 1 → ok: false
            logit(X, y01, {iter = 25, ridge = 1e-6}) → {ok, conv, b[], se[], z[], p[], ll, ll0, r2 (МакФадден), prob(row) → P(y = 1)}
            tree(X, y, {depth = 3, minLeaf = 5, kind = "gini" | "mse"}) → {root, leaves (тоо), imp[] (хэвийн), predict(row), probs(row) → [p_анги…],
                 prob(row, c = 1) → тоо, rules() → [{path: [[f, "≤" | ">", thr] …], n, val, dist}]}      (gini: y = 0, 1, 2 … ангийн индекс)
            knn(X, y, k) · nb(X, y) (Гауссын) → {predict(row), probs(row), prob(row, c = 1)} — тэнцвэл бага индекс/ангид
            nbText(docs[][] (токен), y, {alpha = 1}) → {predict(tokens), probs, prob, vocab, top(cls, n = 10) → [[токен, тоо, log-харьцаа] …]}
            kmeans(P[][], k, R, {iter = 50, plus = true}) → {c[][], a[], sse, it, steps: [c …], trace: [sse …] (өсөхгүй)} · hclust(P, k) → a[] (дундаж холбоос;
                 эхний 200 цэг, үлдсэнийг ойрын төвд; a.h = [[i, j, зай, хэмжээ] …] нэгтгэлийн түүх) · silhouette(P, a) → −1…1
            confusion(yT, yP) → {tp, fp, tn, fn, n, acc, prec, rec, tnr, f1} (эерэг = 1) · roc(yT, score) → {ok, pts: [[fpr, tpr] …] (≤ 40), thr[], auc, ks, at(thr)}
            split(n, frac, R) → [train[], test[]] (frac = СУРГАЛТЫН хувь; индекс өсөх эрэмбээр) · kfold(n, k, R) → [[idx …] …]
   санхүү:  npv(rate, cf[]) (cf[0] нь t = 0) · irr(cf) → тоо | NaN (шийдгүй; 0.1-д хамгийн ойр язгуур) · pmt(rate, n, pv) → эерэг төлбөр · cholesky(S) → L | null
   дараалал: mmc(lam, mu, c) → {ok, rho, a, c, pw (Эрланг C), lq, wq, w, l, sl(T)}; тогтворгүй → ok: false, pw = 1, lq = wq = w = l = NaN (nf «—»; графикт
            бүү оруул), sl = 0. c бүхэлчлэгдэнэ. erlangN(lam, mu, T, target) → хамгийн бага c (sl(T) ≥ target), олдохгүй бол 500.
   сонголт: mnl(u[]) · mci(A[][], e[]) (A_i = Π max(x_ij, 1e-9)^e_j; лог орон зайд) · huff(S[], d[], lam = 2) (d ≥ 0.3) → хувь[] (Σ = 1; бүгд хүчингүй → тэнцүү)
   өгөгдөл: agg(rows, by, {нэр: [op, f]}) → [{key, n, нэр…}] (анх гарсан дарааллаар) · pivot(rows, r, c, [op, f]) → {rows[], cols[], v[][], rt[], ct[], tot}
            · bin(vals, n | edges[]) → {edges[], counts[]} (n-гүй бол Стерджес) · heap(cmp) → {push, pop, peek, size()} (тогтворгүй — tie-break-ийг cmp-д)
            · thin(arr, max) → ≤ max элемент (эхний ба сүүлийнхийг үлдээнэ; графикийн цэг цөөлөх)
   sdyn({stocks: {нэр: анхны}, aux(s, t, P) → {…}, flows(s, a, t, P) → {нэр: d/dt}, P, dt = .25, T, method = "rk4" | "euler", min0 = true})
            → {t[], s: {нэр: []}, a: {нэр: []}, n, dt} — алхам бүрийг бичнэ (графикт thin); төгсгөлгүй урсгал → 0.
   game({seed, rounds, teams = ["Та", "Альфа", "Бета", "Гамма"], me = 0, init(R) → world, fix(dec) → dec, ai(world, t, i, R) → dec, step(world, decs[], t, R)
            → {world, out[] (баг бүрийн тоон KPI объект), msg?: [мөр]}})
        → G: seed · rounds · teams · me · t (ТОГЛОСОН үеийн тоо) · done · world · hist [{dec[], out[], msg[]}] (индекс 0-ээс) · my [dec …] · ver (төлөв өөрчлөгдөх
             бүрд +1: load-ийн дараа дахин зурах эсэхийг шалгахад) · out(i = t − 1) → out[] | null · play(dec) → out[] | null (дууссан) · undo() → bool
             · series(k, team = me) → [утга …] (урт t) · rank(k, desc = true) → [багийн индекс] (сүүлийн үеэр; тэнцвэл индексээр) · snap() → {seed, my}
             · load(s) → bool · reset(seed = шинэ)
        t нь ai/step-д 0-ээс эхэлсэн ОДООГИЙН үеийн индекс. init-д rx(hash(seed, 0)), ai-д rx(hash(seed, 1, t, i)), step-д rx(hash(seed, 2, t)).
        world, dec, out — энгийн JSON; kit JSON-хуулбар өгнө (step цэвэр). fix(dec) — талбар бүрийг clamp + бүхэлчил (play ба load хоёуланд).
        AI өмнөх үеийн world-ийг л хардаг. load: seed бүхэл, my ≤ rounds урттай → эхнээс дахин тоглуулна; буруу бол false, төлөв хэвээр; ижил бол юу ч хийхгүй.
   des({seed, T (мин), classes: [{k, rate: (t) → хүн/мин | тоо | {times: [], batch(R) → тоо}, max?: эрчмийн дээд хязгаар, route: [станц | [станц …] …] |
            (c, R) → […], patience: дундаж мин | 0, prio = 0, size?(R) → тоо}], stations: {нэр: {c: тоо | (t) → тоо, svc(c, R) → мин, disc: "fifo" | "prio" |
            "sjf", cap = ∞, pool?: нэгдсэн дарааллын нэр, hold?: c-гийн оронд (үзмэр — зэрэг байх багтаамж)}}, maxN = 6000})
        → S: cust [{id, k, ci, tArr, size, pat, path: [{s, srv, tq, ts, te}], out: "done" | "renege" | "balk" | "open", tOut}] (id = индекс)
             · stat {нэр: {n, served, wq, wq90, lq, util, rho (санал болгосон ачаалал), maxQ, c}} · sys {n, done, renege, balk, open, w, w90, thr (хүн/цаг)}
             · tl(нэр, step = 5) → [[t, q, busy] …] · at(t) → {q: {нэр: [id …]}, srv: {нэр: [id | −1 …]}, n} · unstable · cut (maxN хүрсэн) · T · tEnd · kinds[] · names[]
        Урсгал: ирэлт R.fork("arr", k) (тогтмол бус Пуассон, thinning), тэвчээр R.fork("pat", k), size R.fork("size", k), багц R.fork("bat", k), маршрут
        R.fork("rt") (ирэлтийн дарааллаар), үйлчилгээ — станц бүрийн нэг R-ийг айлчлал бүрд R.seed(hash(hash(seed, "svc", станц), id, айлчлал))
        болгож svc(c, R)-д өгнө — үйлчлэгчийн тоо, дараалал өөрчлөгдөхөд ч ижил (CRN). svc доторх R-ийг гадагш бүү хадгал.
        T-ээс хойш шинэ ирэлт зогсож, дотор байгааг үйлчилж дуусгана (≤ 2T; үлдсэн нь "open"). prio: ИХ нь түрүүлнэ. route-ийн [станц …] элемент — богино
        дараалалтайд (JSQ). pool: ижил pool-той станцууд нэг дараалал хуваалцана (at(t).q[pool]); sjf pool-д fifo. patience — дараалал бүрт.
        unstable = cut || станцын rho ≥ 0.98 || T + T дараа ч үйлчлүүлэгч үлдсэн. Дэмжихгүй: блоклолт, хоёр нөөцийг зэрэг эзлэх — өөрийн гогцоо (heap + rx).
   ── В. B = make(X, K) — туршилт бүрийн 3D/самбарын туслах (суурь y = 0, нүүр +z; кадрт юу ч үүсгэхгүй; X.anim-аар өөрөө хөдөлнө) ──────────────
   B.stage(w = 16, d = 7, {h = 3, dir, target, pad}) → inst.view (K.view-ийн боолт; утсанд дээрээс илүү харна). B.small = K.small. B.TEAM.
   B.dash({w = 14, h = 7.6, at, y, cols = 3, rows = 2, title, note = "сургалтын зохиомол өгөгдөл", px = 1400}) → {board, dirty(),
        tile(c, r, cw = 1, rh = 1, draw(ctx, x, y, w, h), гарчиг?) → {set(draw, гарчиг?)}}  (хавтан бүр хүрээтэй, clip-тэй)
   B.draw.* (ctx, x, y, w, h, өгөгдөл, сонголт) — төгсгөлгүй утгыг алгасна, текстийг багтаана, өгөгдөл null/хоосон бол юу ч зурахгүй;
        сонголтод бүгд s (фонт px) авна; lines-ийн dash: true → тасархай (эсвэл [зураас, зай] массив):
        cols({labels, series: [{n, v[], c, cs[]}]} | [[нэр, утга, өнгө?] …], {stack, vals, fmt, yr, lines: [{y, n, c}]}) · lines([{n, v[] | pts, c, dash, w}], plot-ын
        сонголт + band: [{y0, y1 | x0, x1, c}]) · scatter([[x, y, анги?] …], {cc[], names[], fit, line: [a, b], zones: [{x0, x1, y0, y1, c}], xr, yr, xl, yl})
        · pie([[нэр, утга, өнгө?] …], {donut, center}) · kpi({n, v (мөр), d (өөрчлөлт), df (мөр), up = true, spark[], light: "ok"|"warn"|"err"})
        · gauge({v, min, max, n, t, bands: [[хүртэл, өнгө] …]}) · funnel([[нэр, утга] …]) · waterfall([[нэр, утга, "t" (нийт)?] …], {fmt})
        · gantt([{n, s, e, c, crit, p}], {t0, t1, now}) · boxplot([{n, v[], c}], {pts}) · hist(vals[] | {edges, counts}, {bins, c, line(x) → тоо})
        · tornado([[нэр, бага, их] …], {base, fmt}) · bubble([{x, y, r, n, c}], {xr, yr, xl, yl, mid: [x, y], qn: [зүүн дээд, баруун дээд, зүүн доод, баруун доод], trail: [{pts, c}]})
        · radar({axes[], series: [{n, v[], c}]}, {max}) · tablex({cols[], rows[][], hl(r, c, v) → өнгө | null}, {cw[], rh, fmt})
   B.round(G, {unit = "үе", kpis: [{k, n, s (богино нэр), f: (v) => мөр, u (графикийн нэгж), cv (графикийн утга), up = true}], lead, show: [k …] (самбарт; ≤ 4),
        title, at, w = 7, h = 3.2, y = 1.2, row: (i, G) => [нүд …], goN, hint}) → {board, kpis, actions (go, undo, new), refresh(), chart(k), rows(), sync(k)}
        chart(k) — X.chartCfg (x = үе, цуваа = багууд) + түүхээс plotSet; rows() — X.clearRows → row(i, G); sync(k) = refresh + chart + rows.
   B.crowd(n, {palette, s = 1, v = 2.2 (нэгж/с), parent}) → {set(i, x, z, ry = 0, ci?), hide(i), clear(), settle(), on(i)} — нэг InstancedMesh; анх
        set хийхэд шууд гарч ирнэ (ci-гүй бол палитрын 0), дараагийнх нь зорилтот байрлал (алхана; ci-гүй бол өнгө хэвээр).
   B.flow(S, {entry: [x, z], exit: [x, z], st: {нэр: {q: [x, z], dq: [dx, dz], srv: [[x, z] …]}}, n = 80, qmax = 14, palette}) → {crowd, show(t), settle(), set(S2)}
   B.bars3d({n, w, d, gap, h = 2.2, max, colors, at, labels = true, vals, fmt, lh = 0.45}) → {g, set(vals[], labels[]?), settle()}
     (lh — шошгын үсгийн өндөр; урт шошго баганын зайнаас өргөн болвол өргөнөөр нь багтаана; at[1] — суурь: K.plate дээр бол 0.12)
   B.nodes([{id, n, at: [x, z], c}], [[a, b, w?] …], {bend, v}) → {g (K.graph), state(id, "idle" | "run" | "ok" | "bad"), pulse(a, b), set(id, {h, c, n})}
   B.map({cells: [{id, at: [x, z], w, d, c, h, n}]}) → {set(id, {c, h, n}), link(a, b, w = 1, c), clear()}
   Тавилга — бүгд {g, w, d, h, …} буцаана (K.put(B.desk(), x, 0, z)): desk chair counter({w, slots} → slot(i) хэрэглэгчийн, srv(i) ажилтны цэг) shelf({w, h, levels}
        → slot(level, i, n = 5) → [x, y, z]) till sofa podium plant · truck({c} → load(0…1); урд тал +x) forklift({c} → lift(h)) pallet({load}) machine({c, w} → led(төлөв))
        factory({c} → smoke(on), stack) zone(w, d, c, нэр).
   ── ТОДОРХОЙЛОЛТООС (spec-W0-kit.txt) ЗӨРСӨН / НЭМСЭН (бүгд) ───────────────────────────────────────────────────────────────────
   • Нэмсэн: short, st.tInv, st.lgamma, G.ver, G.my, G.seed, S.cut/tEnd/kinds/names, stat.rho/c, sys.open, ols.pF/df/sse/sst/ci, logit.conv/z/ll0/r2,
     tree.imp/probs, knn/nb.probs, roc.ok/thr, kmeans.trace, hclust a.h, confusion.n/tnr, B.factory, B.small, B.TEAM, TEAM, thin, B.round(show, s, u, cv, row, goN, hint, sync).
   • prob(row) нь tree/knn/nb-д prob(row, c = 1) → ТОО (P(анги c)); бүх ангийн массив = probs(row). logit.prob(row) → P(y = 1).
   • heap.size нь функц (size()). Тавилга бүхэлдээ {g, …} объект буцаана (shelf ганцаар биш). counter нь {slot, srv}. truck урд тал +x (K.car шиг).
   • des: үйлчилгээний хугацааны урсгал айлчлал бүрд тусдаа (станцын R-ийг hash(…, id, айлчлал)-аар дахин seed) — CRN-ийн илүү хатуу хувилбар; rate тоо байж болно;
   • bars3d: шошго үсгийн өндрөөр (lh) хэмжигдэнэ. B.crowd.set-ийн ci орхивол өнгө хэвээр (тодорхойлолтод ci = 0).
     route-д JSQ-ийн [станц …]; hold = c-гийн оронд. tTest-ийн b тоо → нэг түүврийн тест. zscore матриц ч авна. split-ийн frac = СУРГАЛТЫН хувь. */
(() => {
"use strict";
const L = window.SGLab, T = window.THREE, KIT = window.SGLabKit; if (!L || !T || !KIT || window.SGBizKit) return;
const { clamp, lerp, fin, nf, nfi, rng, seed0, tx, rr, meter, plot, table, ticks, font, mixc, C, PAL, TAU } = KIT;
const BIG = 1e12, MINUS = "\u2212", TEAM = ["#2563eb", "#f97316", "#16a34a", "#e11d48"], INK = "#0f172a", SUB = "#64748b", HD = "#1e3a8a";

/* ======================= формат ======================= */
const MU = [[1e12, "их наяд"], [1e9, "тэрбум"], [1e6, "сая"], [1e3, "мянга"]];
function money(v, u = "₮") {
  if (v == null || v === "" || !Number.isFinite(+v)) return "—";
  v = +v; const a = Math.abs(v), t = u ? " " + u : "";
  if (a < 999.5) { const r = Math.round(a); return (r && v < 0 ? MINUS : "") + r + t; }
  let i = MU.findIndex((q) => a >= q[0] * 0.9995), x = +(a / MU[i][0]).toPrecision(3);
  if (x >= 1000 && i > 0) { i--; x = +(a / MU[i][0]).toPrecision(3); }
  return (v < 0 ? MINUS : "") + x + " " + MU[i][1] + t;
}
const fx0 = (v, d) => { const s = Math.abs(v).toFixed(d); return (v < 0 && +s !== 0 ? MINUS : "") + s; };
const pct = (f, d = 1) => f == null || f === "" || !Number.isFinite(+f) ? "—" : fx0(+f * 100, d) + " %";
const sgn = (v, d = 1) => { if (v == null || v === "" || !Number.isFinite(+v)) return "—"; const s = Math.abs(+v).toFixed(d); return +s === 0 ? s : (+v > 0 ? "+" : MINUS) + s; };
const short = (v) => { if (!Number.isFinite(+v)) return "—"; v = +v; const a = Math.abs(v);
  return a >= 1e9 ? +(v / 1e9).toPrecision(3) + "Г" : a >= 1e6 ? +(v / 1e6).toPrecision(3) + "М" : a >= 1e4 ? +(v / 1e3).toPrecision(3) + "к" : String(+v.toPrecision(4)); };

/* ======================= санамсаргүй ======================= */
const mix32 = (h, k) => { k = Math.imul(k | 0, 0xcc9e2d51); k = k << 15 | k >>> 17; h ^= Math.imul(k, 0x1b873593); h = h << 13 | h >>> 19; return (Math.imul(h, 5) + 0xe6546b64) | 0; };
function hash(seed, ...tags) {
  const put = (h, v) => mix32(mix32(h, v >>> 0), Math.floor(v / 4294967296));
  let h = put(0x2545f491, fin(+seed));
  for (const t of tags) { if (typeof t === "string") { h = mix32(h, 0x51ed27 ^ t.length); for (let i = 0; i < t.length; i++) h = mix32(h, t.charCodeAt(i)); } else h = put(mix32(h, 0x7f4a7c15), fin(+t)); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) || 1;
}
// Хёрманы PTRS (lam ≥ 30): хурдан, нарийвчлалтай Пуассон
function ptrs(lam, U) {
  const sl = Math.sqrt(lam), ll = Math.log(lam), b = 0.931 + 2.53 * sl, a = -0.059 + 0.02483 * b, ia = 1.1239 + 1.1328 / (b - 3.4), vr = 0.9277 - 3.6224 / (b - 2);
  for (let n = 0; n < 1000; n++) {
    const u = U() - 0.5, v = U(), us = 0.5 - Math.abs(u), k = Math.floor((2 * a / us + b) * u + lam + 0.43);
    if (us >= 0.07 && v <= vr) return k;
    if (k < 0 || (us < 0.013 && v > us)) continue;
    if (Math.log(v) + Math.log(ia) - Math.log(a / (us * us) + b) <= -lam + k * ll - lgamma(k + 1)) return k;
  }
  return Math.round(lam);
}
function rx(seed) {
  const s0 = (fin(+seed) >>> 0) || 1, R = rng(s0);
  R.norm = (mu = 0, sd = 1) => mu + sd * R.g();
  R.logn = (mean, cv) => { if (!(mean > 0)) return 0; if (!(cv > 0)) return mean; const s2 = Math.log(1 + cv * cv); return Math.exp(Math.log(mean) - s2 / 2 + Math.sqrt(s2) * R.g()); };
  R.exp = (mean = 1) => mean > 0 ? -mean * Math.log(1 - R()) : 0;
  R.pois = (lam) => { if (!(lam > 0)) return 0; if (lam >= 30) return ptrs(lam, R); const Lm = Math.exp(-lam); let k = 0, p = R(); while (p > Lm && k < 500) { k++; p *= R(); } return k; };
  R.binom = (n, p) => {
    n = Math.max(0, Math.floor(fin(+n))); if (!(p > 0) || !n) return 0; if (p >= 1) return n; const q = Math.min(p, 1 - p); let x = 0;
    if (n * q < 30) { const lq = Math.log(1 - q); for (let pos = 0; ;) { pos += Math.floor(Math.log(1 - R()) / lq) + 1; if (pos > n) break; x++; } }
    else x = clamp(Math.round(n * q + Math.sqrt(n * q * (1 - q)) * R.g()), 0, n);
    return p > 0.5 ? n - x : x;
  };
  R.tri = (a, m, b) => { if (!(b > a)) return a; const u = R(), F = (m - a) / (b - a); return u < F ? a + Math.sqrt(u * (b - a) * (m - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - m)); };
  R.bern = (p) => R() < p ? 1 : 0;
  R.wpick = (w) => { let t = 0, last = 0; w.forEach((v, i) => { if (v > 0) { t += v; last = i; } }); if (!(t > 0)) return Math.floor(R() * w.length); let u = R() * t;
    for (let i = 0; i < w.length; i++) if (w[i] > 0 && (u -= w[i]) < 0) return i; return last; };
  R.fork = (...tags) => rx(hash(s0, ...tags));
  return R;
}

/* ======================= тархалтын функц ======================= */
const LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function lgamma(x) { if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x); x -= 1; let a = LG[0]; const t = x + 7.5; for (let i = 1; i < 9; i++) a += LG[i] / (x + i);
  return 0.9189385332046727 + (x + 0.5) * Math.log(t) - t + Math.log(a); }
function betacf(a, b, x) {
  const F = 1e-300, qab = a + b, qap = a + 1, qam = a - 1; let c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < F) d = F; d = 1 / d; let h = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < F) d = F; c = 1 + aa / c; if (Math.abs(c) < F) c = F; d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < F) d = F; c = 1 + aa / c; if (Math.abs(c) < F) c = F; d = 1 / d; const del = d * c; h *= del;
    if (Math.abs(del - 1) < 3e-15) break;
  }
  return h;
}
function ibeta(x, a, b) { if (!(x > 0)) return 0; if (x >= 1) return 1; const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b; }
function gammaP(a, x) {
  if (!(x > 0) || !(a > 0)) return 0; const g = -x + a * Math.log(x) - lgamma(a);
  if (x < a + 1) { let ap = a, s = 1 / a, d = s; for (let n = 0; n < 1000; n++) { ap++; d *= x / ap; s += d; if (Math.abs(d) < Math.abs(s) * 1e-15) break; } return clamp(s * Math.exp(g), 0, 1); }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d; for (let i = 1; i < 1000; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c;
    if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; }
  return clamp(1 - Math.exp(g) * h, 0, 1);
}
const erfc = (x) => { const z = Math.abs(x), t = 1 / (1 + 0.5 * z),
  r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? r : 2 - r; };
const Phi = (z) => { z = +z; return Number.isFinite(z) ? 0.5 * erfc(-z / Math.SQRT2) : z > 0 ? 1 : 0; };
function PhiInv(p) {
  p = clamp(fin(+p, 0.5), 1e-15, 1 - 1e-15);
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239],
    b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783],
    d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const tl = (q) => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); let x;
  if (p < 0.02425) x = tl(Math.sqrt(-2 * Math.log(p))); else if (p > 0.97575) x = -tl(Math.sqrt(-2 * Math.log(1 - p)));
  else { const q = p - 0.5, r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  const e = Phi(x) - p, u = e * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2); return x - u / (1 + x * u / 2);
}
function tCdf(t, df) { t = +t; if (Number.isNaN(t)) return 0.5; if (!Number.isFinite(t)) return t > 0 ? 1 : 0; if (!(df > 0) || df > 1e7) return Phi(t); const p = 0.5 * ibeta(df / (df + t * t), df / 2, 0.5);
  return t > 0 ? 1 - p : p; }
function tInv(p, df) {
  p = clamp(fin(+p, 0.5), 1e-12, 1 - 1e-12); if (!(df > 0) || df > 1e7) return PhiInv(p); let lo = -1, hi = 1;
  for (let i = 0; i < 60 && tCdf(lo, df) > p; i++) lo *= 2; for (let i = 0; i < 60 && tCdf(hi, df) < p; i++) hi *= 2;
  for (let i = 0; i < 200 && hi - lo > 1e-11 * Math.max(1, Math.abs(lo)); i++) { const m = (lo + hi) / 2; if (tCdf(m, df) < p) lo = m; else hi = m; } return (lo + hi) / 2;
}
const chi2Cdf = (x, df) => x > 0 && df > 0 ? gammaP(df / 2, x / 2) : 0;
const fCdf = (f, d1, d2) => f > 0 && d1 > 0 && d2 > 0 ? ibeta(d1 * f / (d1 * f + d2), d1 / 2, d2 / 2) : 0;
function binomPmf(k, n, p) { k = Math.round(fin(+k)); n = Math.round(fin(+n)); if (k < 0 || k > n || n < 0) return 0; if (!(p > 0)) return k === 0 ? 1 : 0; if (p >= 1) return k === n ? 1 : 0;
  return Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log(1 - p)); }
function binomCdf(k, n, p) { k = Math.floor(fin(+k)); n = Math.round(fin(+n)); if (k < 0) return 0; if (k >= n) return 1; if (!(p > 0)) return 1; if (p >= 1) return 0; return clamp(ibeta(1 - p, n - k, k + 1), 0, 1); }
const poisCdf = (k, lam) => { k = Math.floor(fin(+k)); return k < 0 ? 0 : !(lam > 0) ? 1 : clamp(1 - gammaP(k + 1, lam), 0, 1); };

/* ======================= энгийн статистик ======================= */
const arr = (a) => Array.isArray(a) ? a : a && ArrayBuffer.isView(a) ? Array.from(a) : [];
const nums = (a) => { const o = []; for (const v of arr(a)) { const x = +v; if (Number.isFinite(x)) o.push(x); } return o; };
const _sum = (a) => { let s = 0; for (const v of a) s += v; return s; }, _mean = (a) => a.length ? _sum(a) / a.length : 0;
const _var = (a) => { const n = a.length; if (n < 2) return 0; const m = _mean(a); let s = 0; for (const v of a) s += (v - m) * (v - m); return s / (n - 1); };
const _q = (s, q) => { if (!s.length) return 0; const h = (s.length - 1) * clamp(fin(+q, 0.5), 0, 1), i = Math.floor(h); return s[i] + (h - i) * ((s[i + 1] ?? s[i]) - s[i]); };
const sortN = (a) => nums(a).sort((x, y) => x - y);
const pairs = (a, b) => { const A = arr(a), B = arr(b), x = [], y = []; for (let i = 0; i < Math.min(A.length, B.length); i++) { const u = +A[i], v = +B[i];
  if (Number.isFinite(u) && Number.isFinite(v)) { x.push(u); y.push(v); } } return [x, y]; };
const cov = (a, b) => { const [x, y] = pairs(a, b), n = x.length; if (n < 2) return 0; const mx = _mean(x), my = _mean(y); let s = 0; for (let i = 0; i < n; i++) s += (x[i] - mx) * (y[i] - my); return s / (n - 1); };
const corr = (a, b) => { const [x, y] = pairs(a, b), d = Math.sqrt(_var(x) * _var(y)); return d > 0 ? clamp(cov(x, y) / d, -1, 1) : 0; };
function rank(a) { const v = arr(a).map((x) => fin(+x)), ix = v.map((_, i) => i).sort((i, j) => v[i] - v[j] || i - j), r = new Array(v.length);
  for (let i = 0; i < ix.length;) { let j = i; while (j + 1 < ix.length && v[ix[j + 1]] === v[ix[i]]) j++; for (let k = i; k <= j; k++) r[ix[k]] = (i + j) / 2 + 1; i = j + 1; } return r; }
function zscore(X) {
  const A = arr(X);
  if (A.length && Array.isArray(A[0])) { const k = A[0].length, mu = [], sd = []; for (let j = 0; j < k; j++) { const c = nums(A.map((r) => r[j])); mu.push(_mean(c)); sd.push(Math.sqrt(_var(c)));
    } return { Z: A.map((r) => r.map((v, j) => sd[j] > 0 ? (fin(+v, mu[j]) - mu[j]) / sd[j] : 0)), mu, sd }; }
  const c = nums(A), mu = _mean(c), sd = Math.sqrt(_var(c)); return { Z: A.map((v) => sd > 0 ? (fin(+v, mu) - mu) / sd : 0), mu, sd };
}

/* ======================= тест ======================= */
function tTest(a, b, o = {}) {
  const R = { ok: false, t: 0, df: 0, p: 1, d: 0, mA: 0, mB: 0, sdA: 0, sdB: 0, diff: 0, se: 0, ci: [0, 0], nA: 0, nB: 0 }; let se = 0, df = 0;
  if (typeof b === "number" || o.paired) {
    let x; if (typeof b === "number") { x = nums(a); R.mA = _mean(x); R.mB = fin(b); R.sdA = Math.sqrt(_var(x)); x = x.map((v) => v - R.mB); }
    else { const [u, v] = pairs(a, b); R.mA = _mean(u); R.mB = _mean(v); R.sdA = Math.sqrt(_var(u)); R.sdB = Math.sqrt(_var(v)); x = u.map((q, i) => q - v[i]); }
    const n = x.length; R.nA = R.nB = n; if (n < 2) return R; const s = Math.sqrt(_var(x)); R.diff = _mean(x); se = s / Math.sqrt(n); df = n - 1; R.d = s > 0 ? R.diff / s : 0;
  } else {
    const A = nums(a), B2 = nums(b), na = A.length, nb = B2.length; R.nA = na; R.nB = nb; if (na < 2 || nb < 2) return R;
    const va = _var(A), vb = _var(B2), sp2 = ((na - 1) * va + (nb - 1) * vb) / (na + nb - 2); R.mA = _mean(A); R.mB = _mean(B2); R.sdA = Math.sqrt(va); R.sdB = Math.sqrt(vb); R.diff = R.mA - R.mB;
    if (o.welch !== false) { const qa = va / na, qb = vb / nb; se = Math.sqrt(qa + qb); df = qa + qb > 0 ? (qa + qb) ** 2 / (qa * qa / (na - 1) + qb * qb / (nb - 1)) : na + nb - 2; }
    else { se = Math.sqrt(sp2 * (1 / na + 1 / nb)); df = na + nb - 2; }
    R.d = sp2 > 0 ? R.diff / Math.sqrt(sp2) : 0;
  }
  R.ok = true; R.df = df; R.se = se;
  if (se > 0) { R.t = R.diff / se; R.p = clamp(2 * (1 - tCdf(Math.abs(R.t), df)), 0, 1); const q = tInv(0.975, df); R.ci = [R.diff - q * se, R.diff + q * se]; }
  else { R.t = R.diff === 0 ? 0 : Math.sign(R.diff) * BIG; R.p = R.diff === 0 ? 1 : 0; R.ci = [R.diff, R.diff]; }
  return R;
}
function anova(groups) {
  const G = arr(groups).map(nums), ns = G.map((g) => g.length), means = G.map(_mean), N = _sum(ns), k = ns.filter((n) => n > 0).length, all = G.flat(), gm = _mean(all);
  let ssb = 0, ssw = 0; G.forEach((g, i) => { ssb += ns[i] * (means[i] - gm) ** 2; for (const v of g) ssw += (v - means[i]) ** 2; });
  const df1 = k - 1, df2 = N - k, R = { ok: false, F: 0, df1: Math.max(0, df1), df2: Math.max(0, df2), p: 1, eta2: 0, ssb, ssw, msb: 0, msw: 0, means, ns };
  if (df1 < 1 || df2 < 1) return R; R.msb = ssb / df1; R.msw = ssw / df2; R.eta2 = ssb + ssw > 0 ? ssb / (ssb + ssw) : 0; R.ok = R.msw > 0;
  R.F = R.msw > 0 ? R.msb / R.msw : (R.msb > 0 ? BIG : 0); R.p = R.msw > 0 ? clamp(1 - fCdf(R.F, df1, df2), 0, 1) : (R.msb > 0 ? 0 : 1); return R;
}
function chi2(tab) {
  const M = arr(tab).map((r) => arr(r).map((v) => Math.max(0, fin(+v)))), nr = M.length, nc = nr ? Math.max(...M.map((r) => r.length)) : 0, rt = M.map((r) => _sum(r)), ct = [];
  for (let j = 0; j < nc; j++) ct.push(_sum(M.map((r) => r[j] || 0))); const n = _sum(rt); let x = 0, small = 0;
  const E = M.map((r, i) => Array.from({ length: nc }, (_, j) => { const e = n > 0 ? rt[i] * ct[j] / n : 0; if (e > 0) { x += ((r[j] || 0) - e) ** 2 / e; if (e < 5) small++; } return e; }));
  const r2 = rt.filter((v) => v > 0).length, c2 = ct.filter((v) => v > 0).length, df = Math.max(0, (r2 - 1) * (c2 - 1)), m = Math.min(r2, c2) - 1;
  return { ok: df > 0, chi2: x, df, p: df > 0 ? clamp(1 - chi2Cdf(x, df), 0, 1) : 1, V: n > 0 && m > 0 ? Math.sqrt(x / (n * m)) : 0, exp: E, small, n };
}
function prop2(x1, n1, x2, n2) {
  if (!(n1 > 0) || !(n2 > 0)) return { ok: false, z: 0, p: 1, diff: 0, ci: [0, 0] };
  const p1 = clamp(x1 / n1, 0, 1), p2 = clamp(x2 / n2, 0, 1), pp = clamp((x1 + x2) / (n1 + n2), 0, 1), s0 = Math.sqrt(pp * (1 - pp) * (1 / n1 + 1 / n2)), s1 = Math.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2),
    d = p1 - p2, z = s0 > 0 ? d / s0 : 0;
  return { ok: true, z, p: clamp(2 * (1 - Phi(Math.abs(z))), 0, 1), diff: d, ci: [d - 1.959964 * s1, d + 1.959964 * s1] };
}
function wilson(x, n, z = 1.959964) { if (!(n > 0)) return [0, 1]; const p = clamp(x / n, 0, 1), z2 = z * z, dn = 1 + z2 / n, c = (p + z2 / (2 * n)) / dn, h = z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n)) / dn;
  return [Math.max(0, c - h), Math.min(1, c + h)]; }
const nFor = (d, power = 0.8, alpha = 0.05) => { d = Math.abs(fin(+d)); if (!(d > 0)) return 0; const za = PhiInv(1 - alpha / 2), zb = PhiInv(power); return Math.ceil(2 * ((za + zb) / d) ** 2 + za * za / 4); };
const power2 = (d, n, alpha = 0.05) => { if (!(n >= 2)) return alpha; const dl = Math.abs(fin(+d)) * Math.sqrt(n / 2), za = PhiInv(1 - alpha / 2); return clamp(Phi(dl - za) + Phi(-dl - za), 0, 1); };

/* ======================= шугаман алгебр, регресс ======================= */
// inv(A) — диагоналиар масштаблаж (нэгж диагональ) Гаусс–Жорданаар урвуулна; тэргүүлэх элемент < 1e-10 бол сингуляр → null
function inv(A) {
  const n = A.length, D = A.map((r, i) => { const d = Math.abs(r[i]); return d > 0 ? 1 / Math.sqrt(d) : 1; }), M = A.map((r, i) => [...r.map((v, j) => v * D[i] * D[j]), ...r.map((_, j) => +(i === j))]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; if (!(Math.abs(M[p][c]) > 1e-10)) return null;
    [M[c], M[p]] = [M[p], M[c]]; const q = M[c][c]; for (let j = 0; j < 2 * n; j++) M[c][j] /= q;
    for (let r = 0; r < n; r++) if (r !== c && M[r][c]) { const f = M[r][c]; for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j]; }
  }
  return M.map((r, i) => r.slice(n).map((v, j) => v * D[i] * D[j]));
}
function cholesky(S) {
  const n = arr(S).length, Lm = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = fin(+S[i][j]); for (let k = 0; k < j; k++) s -= Lm[i][k] * Lm[j][k];
    if (i === j) { if (!(s > 1e-12 * Math.max(1, Math.abs(S[i][i])))) return null; Lm[i][i] = Math.sqrt(s); } else Lm[i][j] = s / Lm[j][j]; }
  return Lm;
}
const design = (X, y, f = (v) => +v) => { const XA = arr(X), YA = arr(y), rows = [], ys = [];
  for (let i = 0; i < Math.min(XA.length, YA.length); i++) { const r = Array.isArray(XA[i]) ? XA[i].map(Number) : [+XA[i]], v = f(YA[i]);
  if (Number.isFinite(v) && r.every(Number.isFinite)) { rows.push(r); ys.push(v); } } return [rows, ys]; };
function ols(X, y) {
  const [rows, ys] = design(X, y), n = rows.length, k0 = arr(X)[0], k = n ? rows[0].length : Array.isArray(k0) ? k0.length : 1, p = k + 1, Z = () => new Array(p).fill(0);
  const fail = { ok: false, b: Z(), se: Z(), t: Z(), p: Z().map(() => 1), r2: 0, adjR2: 0, s: 0, F: 0, pF: 1, dw: 2, resid: [], fitted: [], vif: new Array(k).fill(1), xtxi: [], n, k, df: 0, sse: 0, sst: 0,
    predict: () => ({ y: 0, se: 0, ci: [0, 0], pi: [0, 0] }) };
  if (n < p || rows.some((r) => r.length !== k)) return fail;
  const A = Array.from({ length: p }, Z), c = Z();
  for (let i = 0; i < n; i++) { const x = [1, ...rows[i]]; for (let a = 0; a < p; a++) { c[a] += x[a] * ys[i]; for (let b = 0; b <= a; b++) A[a][b] += x[a] * x[b]; } }
  for (let a = 0; a < p; a++) for (let b = a + 1; b < p; b++) A[a][b] = A[b][a];
  const Ai = inv(A); if (!Ai) return fail;
  const b = Ai.map((r) => r.reduce((s, v, j) => s + v * c[j], 0)), fitted = rows.map((r) => r.reduce((s, v, j) => s + v * b[j + 1], b[0])), resid = ys.map((v, i) => v - fitted[i]);
  const my = _mean(ys), sse = _sum(resid.map((e) => e * e)), sst = _sum(ys.map((v) => (v - my) ** 2)), df = n - p, s2 = df > 0 ? sse / df : 0, s = Math.sqrt(s2), tq = df > 0 ? tInv(0.975, df) : 0;
  const se = b.map((_, j) => Math.sqrt(Math.max(0, s2 * Ai[j][j]))), t = b.map((v, j) => se[j] > 0 ? v / se[j] : 0), pv = t.map((v, j) => df > 0 && se[j] > 0 ? clamp(2 * (1 - tCdf(Math.abs(v), df)), 0, 1) : 1);
  const r2 = sst > 0 ? clamp(1 - sse / sst, 0, 1) : 0, ssr = Math.max(0, sst - sse), F = k > 0 && df > 0 ? (sse > 1e-14 * sst ? ssr / k / (sse / df) : BIG) : 0;
  let dw = 0; for (let i = 1; i < n; i++) dw += (resid[i] - resid[i - 1]) ** 2; dw = sse > 0 ? dw / sse : 2;
  let vif = new Array(k).fill(1); if (k > 1) { const cs = Array.from({ length: k }, (_, a) => rows.map((r) => r[a])), Ri = inv(cs.map((u) => cs.map((v) => corr(u, v)))); if (Ri) vif = Ri.map((r, j) => Math.max(1, r[j]));
    }
  const predict = (row) => {
    const x = [1, ...arr(row).map((v) => fin(+v))]; let yv = 0, h = 0;
    for (let a = 0; a < p; a++) { yv += b[a] * (x[a] ?? 0); for (let q = 0; q < p; q++) h += (x[a] ?? 0) * Ai[a][q] * (x[q] ?? 0); }
    const sm = s * Math.sqrt(Math.max(0, h)), sp = s * Math.sqrt(1 + Math.max(0, h)); return { y: yv, se: sm, ci: [yv - tq * sm, yv + tq * sm], pi: [yv - tq * sp, yv + tq * sp] };
  };
  return { ok: true, b, se, t, p: pv, r2, adjR2: df > 0 ? 1 - (1 - r2) * (n - 1) / df : r2, s, F, pF: F > 0 ? clamp(1 - fCdf(F, k, df), 0, 1) : 1, dw, resid, fitted, vif, xtxi: Ai, n, k, df, sse, sst, predict };
}
function logit(X, y, o = {}) {
  const [rows, ys] = design(X, y, (v) => (+v > 0 ? 1 : 0)), n = rows.length, k = n ? rows[0].length : 1, p = k + 1, rg = o.ridge ?? 1e-6, b = new Array(p).fill(0);
  const eta = (r) => arr(r).reduce((s, v, j) => s + fin(+v) * (b[j + 1] ?? 0), b[0]), sig = (z) => clamp(1 / (1 + Math.exp(-z)), 1e-12, 1 - 1e-12);
  let H = null, ok = n > p, conv = false;
  for (let r = 0; r < (o.iter || 25) && ok; r++) {
    const g = new Array(p).fill(0), Mx = Array.from({ length: p }, () => new Array(p).fill(0));
    for (let i = 0; i < n; i++) { const x = [1, ...rows[i]], mu = sig(eta(rows[i])), w = mu * (1 - mu);
      for (let a = 0; a < p; a++) { g[a] += x[a] * (ys[i] - mu); for (let c = 0; c <= a; c++) Mx[a][c] += w * x[a] * x[c]; } }
    for (let a = 0; a < p; a++) { Mx[a][a] += rg; g[a] -= rg * b[a]; for (let c = a + 1; c < p; c++) Mx[a][c] = Mx[c][a]; }
    H = inv(Mx); if (!H) { ok = false; break; }
    let mx = 0; for (let a = 0; a < p; a++) { const d = H[a].reduce((s, v, j) => s + v * g[j], 0); b[a] = clamp(b[a] + d, -60, 60); mx = Math.max(mx, Math.abs(d)); }
    if (mx < 1e-9) { conv = true; break; }
  }
  if (!ok || !H) return { ok: false, conv: false, b: b.fill(0), se: new Array(p).fill(0), z: new Array(p).fill(0), p: new Array(p).fill(1), ll: 0, ll0: 0, r2: 0, n, k, prob: () => 0.5 };
  const m0 = clamp(_mean(ys), 1e-12, 1 - 1e-12); let ll = 0, ll0 = 0; rows.forEach((r, i) => { const mu = sig(eta(r)); ll += ys[i] ? Math.log(mu) : Math.log(1 - mu); ll0 += ys[i] ? Math.log(m0) : Math.log(1 - m0); });
  const se = b.map((_, j) => Math.sqrt(Math.max(0, H[j][j]))), z = b.map((v, j) => se[j] > 0 ? v / se[j] : 0);
  return { ok: true, conv, b, se, z, p: z.map((v) => clamp(2 * (1 - Phi(Math.abs(v))), 0, 1)), ll, ll0, r2: ll0 < 0 ? clamp(1 - ll / ll0, 0, 1) : 0, n, k, prob: (r) => sig(eta(r)) };
}

/* ======================= ангилал, бөөгнөрөл ======================= */
const rowsOf = (X) => arr(X).map((r) => (Array.isArray(r) ? r : [r]).map((v) => fin(+v)));
const clsOf = (y, n) => arr(y).slice(0, n).map((v) => Math.max(0, Math.round(fin(+v))));
const d2 = (p, q) => { let s = 0; for (let j = 0; j < p.length; j++) s += (p[j] - (q[j] ?? 0)) ** 2; return s; };
function soft(Lv) { let m = -Infinity; for (const v of Lv) if (v > m) m = v; if (!Number.isFinite(m)) return Lv.map(() => 1 / (Lv.length || 1));
  const e = Lv.map((v) => Number.isFinite(v) ? Math.exp(v - m) : 0), s = _sum(e); return e.map((v) => v / s); }
const argmax = (a) => { let b = 0; a.forEach((v, j) => { if (v > a[b] + 1e-12) b = j; }); return b; };
const clf = (probs) => ({ probs, prob: (r, c = 1) => probs(r)[c] ?? 0, predict: (r) => argmax(probs(r)) });
function tree(X, y, o = {}) {
  const P = rowsOf(X), n = Math.min(P.length, arr(y).length), k = n ? P[0].length : 0, cls = (o.kind || "gini") !== "mse", D = o.depth ?? 3, ml = Math.max(1, o.minLeaf ?? 5);
  const yv = cls ? clsOf(y, n) : arr(y).slice(0, n).map((v) => fin(+v)), C = cls ? Math.max(1, ...yv.map((v) => v + 1)) : 0, imp = new Array(k).fill(0); let leaves = 0;
  const stat = (ix) => {
    const m = ix.length || 1;
    if (cls) { const c = new Array(C).fill(0); for (const i of ix) c[yv[i]]++; let g = 1; c.forEach((v) => { g -= (v / m) ** 2; }); return { imp: g, val: argmax(c), dist: c.map((v) => v / m) }; }
    let s = 0, q = 0; for (const i of ix) { s += yv[i]; q += yv[i] * yv[i]; } return { imp: Math.max(0, q / m - (s / m) ** 2), val: s / m, dist: null };
  };
  const grow = (ix, d) => {
    const S = stat(ix), node = { n: ix.length, val: S.val, dist: S.dist, imp: S.imp, d }; let best = null;
    if (d >= D || ix.length < 2 * ml || S.imp < 1e-12) { leaves++; return node; }
    for (let f = 0; f < k; f++) {
      const s = ix.slice().sort((a, b) => P[a][f] - P[b][f] || a - b), m = s.length, ok = (j) => j >= ml && m - j >= ml && P[s[j - 1]][f] !== P[s[j]][f];
      const take = (j, w) => { const gain = S.imp - w / m; if (!best || gain > best.gain + 1e-12) best = { f, j, gain, thr: (P[s[j - 1]][f] + P[s[j]][f]) / 2, s }; };
      if (cls) { const Lc = new Array(C).fill(0), Rc = new Array(C).fill(0); for (const i of s) Rc[yv[i]]++;
        for (let j = 1; j < m; j++) { const yi = yv[s[j - 1]]; Lc[yi]++; Rc[yi]--; if (!ok(j)) continue; let gl = 1, gr = 1;
        for (let c = 0; c < C; c++) { gl -= (Lc[c] / j) ** 2; gr -= (Rc[c] / (m - j)) ** 2; } take(j, j * gl + (m - j) * gr); } }
      else { let sl = 0, ql = 0, sa = 0, qa = 0; for (const i of s) { sa += yv[i]; qa += yv[i] ** 2; } for (let j = 1; j < m; j++) { const v = yv[s[j - 1]]; sl += v; ql += v * v; if (!ok(j)) continue; const sr = sa - sl;
        take(j, j * (ql / j - (sl / j) ** 2) + (m - j) * ((qa - ql) / (m - j) - (sr / (m - j)) ** 2)); } }
    }
    if (!best || best.gain <= 1e-12) { leaves++; return node; }
    imp[best.f] += best.gain * ix.length; node.f = best.f; node.thr = best.thr; node.l = grow(best.s.slice(0, best.j), d + 1); node.r = grow(best.s.slice(best.j), d + 1); return node;
  };
  const root = grow([...Array(n).keys()], 0), leaf = (r) => { let q = root; while (q.l) q = fin(+arr(r)[q.f]) <= q.thr ? q.l : q.r; return q; }, ti = _sum(imp);
  const rules = () => { const out = [], walk = (q, path) => { if (!q.l) { out.push({ path, n: q.n, val: q.val, dist: q.dist }); return; } walk(q.l, [...path, [q.f, "≤", q.thr]]); walk(q.r, [...path, [q.f, ">", q.thr]]);
    }; walk(root, []); return out; };
  return { root, leaves, imp: imp.map((v) => ti > 0 ? v / ti : 0), rules, predict: (r) => leaf(r).val, probs: (r) => cls ? leaf(r).dist.slice() : [leaf(r).val],
    prob: (r, c = 1) => cls ? leaf(r).dist[c] ?? 0 : leaf(r).val };
}
function knn(X, y, k = 5) {
  const P = rowsOf(X), n = Math.min(P.length, arr(y).length), Y = clsOf(y, n), C = Math.max(1, ...Y.map((v) => v + 1)); k = clamp(Math.round(fin(+k, 5)) || 1, 1, Math.max(1, n));
  return Object.assign(clf((row) => {
    const r = arr(row).map((v) => fin(+v)), bi = [], bd = [];
    for (let i = 0; i < n; i++) { const d = d2(P[i], r); if (bi.length < k) { bi.push(i); bd.push(d); } else if (d < bd[k - 1]) { bi[k - 1] = i; bd[k - 1] = d; } else continue;
      for (let q = bi.length - 1; q > 0 && bd[q - 1] > bd[q]; q--) { [bd[q], bd[q - 1]] = [bd[q - 1], bd[q]]; [bi[q], bi[q - 1]] = [bi[q - 1], bi[q]]; } }
    const c = new Array(C).fill(0); for (const i of bi) c[Y[i]] += 1 / (bi.length || 1); return c;
  }), { k });
}
function nb(X, y) {
  const P = rowsOf(X), n = Math.min(P.length, arr(y).length), Y = clsOf(y, n), C = Math.max(1, ...Y.map((v) => v + 1)), k = n ? P[0].length : 0;
  const G = Array.from({ length: C }, () => ({ n: 0, m: new Array(k).fill(0), v: new Array(k).fill(0) }));
  for (let i = 0; i < n; i++) { const g = G[Y[i]]; g.n++; P[i].forEach((v, j) => { g.m[j] += v; }); } G.forEach((g) => { g.m = g.m.map((v) => g.n ? v / g.n : 0); });
  for (let i = 0; i < n; i++) { const g = G[Y[i]]; P[i].forEach((v, j) => { g.v[j] += (v - g.m[j]) ** 2; }); } let vm = 0; G.forEach((g) => { g.v = g.v.map((v) => g.n ? v / g.n : 0); vm = Math.max(vm, ...g.v); });
  const eps = 1e-9 * vm + 1e-12;
  return Object.assign(clf((row) => { const r = arr(row).map((v) => fin(+v)); return soft(G.map((g) => { if (!g.n) return -Infinity; let s = Math.log(g.n / n);
    for (let j = 0; j < k; j++) { const v = g.v[j] + eps; s -= 0.5 * Math.log(TAU * v) + ((r[j] ?? 0) - g.m[j]) ** 2 / (2 * v); } return s; })); }), { G });
}
function nbText(docs, y, o = {}) {
  const a = o.alpha ?? 1, D = arr(docs), n = Math.min(D.length, arr(y).length), Y = clsOf(y, n), C = Math.max(1, ...Y.map((v) => v + 1)), V = new Map(), W = [], cnt = Array.from({ length: C }, () => []),
    tot = new Array(C).fill(0), nd = new Array(C).fill(0);
  for (let i = 0; i < n; i++) { const c = Y[i]; nd[c]++; for (const t of arr(D[i])) { const s = String(t); let j = V.get(s); if (j == null) { V.set(s, (j = W.length)); W.push(s); } cnt[c][j] = (cnt[c][j] || 0) + 1;
    tot[c]++; } }
  const nv = W.length || 1, lp = (c, j) => Math.log(((cnt[c][j] || 0) + a) / (tot[c] + a * nv));
  const R = clf((toks) => soft(nd.map((m, c) => { if (!m) return -Infinity; let s = Math.log(m / n); for (const t of arr(toks)) { const j = V.get(String(t)); if (j != null) s += lp(c, j); } return s; })));
  R.vocab = W.length;
  R.top = (c, m = 10) => { const js = []; W.forEach((_, j) => { if (cnt[c]?.[j]) js.push(j); });
    const lr = (j) => { let s = 0, q = 0; for (let e = 0; e < C; e++) if (e !== c && nd[e]) { s += Math.exp(lp(e, j)); q++; } return lp(c, j) - Math.log(q ? s / q : 1 / nv); };
    return js.map((j) => [W[j], cnt[c][j], lr(j), j]).sort((u, v) => v[2] - u[2] || v[1] - u[1] || u[3] - v[3]).slice(0, m).map((q) => q.slice(0, 3)); };
  return R;
}
function kmeans(Pts, k, R, o = {}) {
  const P = rowsOf(Pts), n = P.length, it = o.iter || 50; R = R || rx(1); k = clamp(Math.round(fin(+k, 2)) || 1, 1, Math.max(1, n));
  if (!n) return { c: [], a: [], sse: 0, it: 0, steps: [], trace: [] };
  let c = [];
  if (o.plus !== false) { c.push(P[R.int(0, n - 1)].slice()); while (c.length < k) c.push(P[R.wpick(P.map((p) => Math.min(...c.map((q) => d2(p, q)))))].slice()); }
  else c = R.shuffle([...Array(n).keys()]).slice(0, k).map((i) => P[i].slice());
  const a = new Array(n).fill(-1), dd = new Array(n).fill(0), steps = [], trace = []; let sse = 0, r = 0;
  for (; ; r++) {
    let ch = 0; sse = 0; for (let i = 0; i < n; i++) { let b = 0, bd = Infinity; for (let j = 0; j < k; j++) { const d = d2(P[i], c[j]); if (d < bd) { bd = d; b = j; } } if (a[i] !== b) { a[i] = b; ch++; } dd[i] = bd;
      sse += bd; }
    steps.push(c.map((q) => q.slice())); trace.push(sse); if ((!ch && r) || r >= it) break;
    const m = c.map(() => new Array(P[0].length).fill(0)), cn = new Array(k).fill(0); for (let i = 0; i < n; i++) { cn[a[i]]++; P[i].forEach((v, j) => { m[a[i]][j] += v; }); }
    for (let j = 0; j < k; j++) { if (cn[j]) c[j] = m[j].map((v) => v / cn[j]); else { let f = 0; for (let i = 1; i < n; i++) if (dd[i] > dd[f]) f = i; c[j] = P[f].slice(); dd[f] = 0; } }
  }
  return { c, a, sse, it: r + 1, steps, trace };
}
function hclust(Pts, k) {
  const P = rowsOf(Pts), N = P.length, n = Math.min(N, 200), Dm = new Float64Array(n * n), sz = new Array(n).fill(1), act = new Array(n).fill(true), par = [...Array(n).keys()], h = [];
  k = clamp(Math.round(fin(+k, 2)) || 1, 1, Math.max(1, n));
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) Dm[i * n + j] = Dm[j * n + i] = Math.sqrt(d2(P[i], P[j]));
  for (let m = n; m > k; m--) {
    let bi = -1, bj = -1, bd = Infinity; for (let i = 0; i < n; i++) if (act[i]) for (let j = i + 1; j < n; j++) if (act[j] && Dm[i * n + j] < bd) { bd = Dm[i * n + j]; bi = i; bj = j; }
    for (let q = 0; q < n; q++) if (act[q] && q !== bi && q !== bj) Dm[bi * n + q] = Dm[q * n + bi] = (sz[bi] * Dm[bi * n + q] + sz[bj] * Dm[bj * n + q]) / (sz[bi] + sz[bj]);
    h.push([bi, bj, bd, sz[bi] + sz[bj]]); sz[bi] += sz[bj]; act[bj] = false; for (let q = 0; q < n; q++) if (par[q] === bj) par[q] = bi;
  }
  const lab = new Map(), a = new Array(N); for (let i = 0; i < n; i++) { if (!lab.has(par[i])) lab.set(par[i], lab.size); a[i] = lab.get(par[i]); }
  if (N > n) { const cs = [...lab.keys()].map((_, l) => { const m = P[0].map(() => 0); let c = 0;
    for (let i = 0; i < n; i++) if (a[i] === l) { c++; P[i].forEach((v, j) => { m[j] += v; }); } return m.map((v) => v / (c || 1)); });
    for (let i = n; i < N; i++) { let b = 0; cs.forEach((q, j) => { if (d2(P[i], q) < d2(P[i], cs[b])) b = j; }); a[i] = b; } }
  a.h = h; return a;
}
function silhouette(Pts, a) {
  const P = rowsOf(Pts), A = arr(a), n = Math.min(P.length, A.length); if (n < 2 || new Set(A.slice(0, n)).size < 2) return 0; let tot = 0;
  for (let i = 0; i < n; i++) { const s = new Map(), c = new Map(); for (let j = 0; j < n; j++) { if (i === j) continue; s.set(A[j], (s.get(A[j]) || 0) + Math.sqrt(d2(P[i], P[j]))); c.set(A[j], (c.get(A[j]) || 0) + 1);
    } const own = c.get(A[i]) || 0; if (!own) continue; const ai = s.get(A[i]) / own; let bi = Infinity; for (const [l, v] of s) if (l !== A[i]) bi = Math.min(bi, v / c.get(l));
    if (Number.isFinite(bi)) tot += (bi - ai) / Math.max(ai, bi, 1e-12); }
  return tot / n;
}
function confusion(yT, yP) {
  const A = arr(yT), B = arr(yP); let tp = 0, fp = 0, tn = 0, fn = 0;
  for (let i = 0; i < Math.min(A.length, B.length); i++) { const t = +A[i] > 0, p = +B[i] > 0; if (t && p) tp++; else if (p) fp++; else if (t) fn++; else tn++; }
  const n = tp + fp + tn + fn, dv = (x, y) => y > 0 ? x / y : 0, prec = dv(tp, tp + fp), rec = dv(tp, tp + fn);
  return { tp, fp, tn, fn, n, acc: dv(tp + tn, n), prec, rec, tnr: dv(tn, tn + fp), f1: dv(2 * prec * rec, prec + rec) };
}
function roc(yT, score) {
  const [s, t0] = pairs(score, yT), t = t0.map((v) => (v > 0 ? 1 : 0)), P = _sum(t), N = t.length - P, at = (thr) => confusion(t, s.map((v) => (v >= thr ? 1 : 0)));
  if (!P || !N) return { ok: false, pts: [[0, 0], [1, 1]], thr: [Infinity, -Infinity], auc: 0.5, ks: 0, at };
  const ix = s.map((_, i) => i).sort((i, j) => s[j] - s[i] || i - j), full = [[0, 0]], th = [BIG]; let tp = 0, fp = 0, auc = 0, ks = 0;
  for (let i = 0; i < ix.length;) { let j = i; const x0 = fp / N, y0 = tp / P; while (j < ix.length && s[ix[j]] === s[ix[i]]) { if (t[ix[j]]) tp++; else fp++; j++; } const x1 = fp / N, y1 = tp / P;
    auc += (x1 - x0) * (y0 + y1) / 2; ks = Math.max(ks, y1 - x1); full.push([x1, y1]); th.push(s[ix[i]]); i = j; }
  const m = full.length, pick = (A) => m <= 40 ? A : Array.from({ length: 40 }, (_, q) => A[Math.round(q * (m - 1) / 39)]);
  return { ok: true, pts: pick(full), thr: pick(th), auc, ks, at };
}
const split = (n, frac, R) => { const ix = (R || rx(1)).shuffle([...Array(Math.max(0, Math.floor(fin(+n))))].map((_, i) => i)), m = clamp(Math.round(ix.length * fin(+frac, 0.7)), 0, ix.length), by = (a, b) => a - b;
  return [ix.slice(0, m).sort(by), ix.slice(m).sort(by)]; };
const kfold = (n, k, R) => { const ix = (R || rx(1)).shuffle([...Array(Math.max(0, Math.floor(fin(+n))))].map((_, i) => i)); k = Math.max(1, Math.round(fin(+k, 5)));
  return Array.from({ length: k }, (_, f) => ix.filter((_, i) => i % k === f).sort((a, b) => a - b)); };

const st = { sum: (a) => _sum(nums(a)), mean: (a) => _mean(nums(a)), sd: (a) => Math.sqrt(_var(nums(a))), var: (a) => _var(nums(a)), median: (a) => _q(sortN(a), 0.5), quant: (a, q) => _q(sortN(a), q),
  minmax: (a) => { const v = nums(a); return v.length ? [Math.min(...v), Math.max(...v)] : [0, 0]; }, cov, corr, rank, zscore, Phi, PhiInv, tCdf, tInv, chi2Cdf, fCdf, binomPmf, binomCdf, poisCdf, lgamma,
  tTest, anova, chi2, prop2, wilson, nFor, power2, ols, logit, tree, knn, nb, nbText, kmeans, hclust, silhouette, confusion, roc, split, kfold };

/* ======================= санхүү, дараалал, сонголт ======================= */
const npv = (r, cf) => { const q = 1 + Math.max(-0.9999, fin(+r)); let s = 0; arr(cf).forEach((v, t) => { s += fin(+v) / q ** t; }); return s; };
function irr(cf) {
  const G = [-0.99, -0.9, -0.7, -0.5, -0.3, -0.2, -0.1, -0.05, 0, 0.02, 0.05, 0.1, 0.15, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 3, 5, 10], f = (r) => npv(r, cf); let br = null;
  for (let i = 1; i < G.length; i++) { const a = f(G[i - 1]), b = f(G[i]); if (a === 0) return G[i - 1];
    if (a * b < 0 && (!br || Math.abs((G[i - 1] + G[i]) / 2 - 0.1) < Math.abs((br[0] + br[1]) / 2 - 0.1))) br = [G[i - 1], G[i]]; }
  if (!br) return f(G[G.length - 1]) === 0 ? G[G.length - 1] : NaN; let [lo, hi] = br, flo = f(lo);
  for (let i = 0; i < 200 && hi - lo > 1e-13; i++) { const m = (lo + hi) / 2, fm = f(m); if (fm * flo > 0) { lo = m; flo = fm; } else hi = m; } return (lo + hi) / 2;
}
const pmt = (r, n, pv) => { n = Math.max(1, Math.round(fin(+n, 1))); r = fin(+r); pv = fin(+pv); return Math.abs(r) < 1e-12 ? pv / n : pv * r / (1 - (1 + r) ** -n); };
function mmc(lam, mu, c) {
  c = Math.max(1, Math.floor(fin(+c, 1))); const a = lam / mu, rho = a / c;
  if (!(lam >= 0) || !(mu > 0) || !(rho < 1)) return { ok: false, rho: Number.isFinite(rho) ? rho : 1, a: fin(a), c, pw: 1, lq: NaN, wq: NaN, w: NaN, l: NaN, sl: () => 0 };
  let Bk = 1; for (let k = 1; k <= c; k++) Bk = a * Bk / (k + a * Bk);
  const pw = lam > 0 ? Bk / (1 - rho * (1 - Bk)) : 0, wq = lam > 0 ? pw / (c * mu - lam) : 0, w = wq + 1 / mu;
  return { ok: true, rho, a, c, pw, wq, lq: lam * wq, w, l: lam * w, sl: (Tq) => clamp(1 - pw * Math.exp(-(c * mu - lam) * Math.max(0, fin(+Tq))), 0, 1) };
}
const erlangN = (lam, mu, Tq, target) => { if (!(lam > 0) || !(mu > 0)) return 1; for (let c = Math.max(1, Math.floor(lam / mu) + 1); c <= 500; c++) { const q = mmc(lam, mu, c); if (q.ok && q.sl(Tq) >= target) return c;
  } return 500; };
const mnl = (u) => soft(arr(u).map(Number));
const mci = (A, e) => { const E = arr(e); return soft(arr(A).map((r) => arr(r).reduce((s, x, j) => s + fin(+E[j]) * Math.log(Math.max(fin(+x), 1e-9)), 0))); };
const huff = (S, d, lam = 2) => { const Dd = arr(d); return soft(arr(S).map((s, i) => Math.log(Math.max(fin(+s), 1e-9)) - lam * Math.log(Math.max(fin(+Dd[i], 0.3), 0.3)))); };

/* ======================= өгөгдөл ======================= */
const fld = (f) => typeof f === "function" ? f : (r) => r?.[f];
function red(op, v, n) {
  if (op === "count") return n ?? v.length; const x = nums(v); if (!x.length) return 0;
  return op === "sum" ? _sum(x) : op === "mean" ? _mean(x) : op === "min" ? Math.min(...x) : op === "max" ? Math.max(...x) : op === "median" ? _q(x.sort((a, b) => a - b), 0.5) : _sum(x);
}
function agg(rows, by, spec = {}) {
  const kf = fld(by), m = new Map(), out = []; arr(rows).forEach((r, i) => { const k = kf(r, i); let g = m.get(k); if (!g) { m.set(k, (g = { key: k, rs: [] })); out.push(g); } g.rs.push(r); });
  return out.map((g) => { const o = { key: g.key, n: g.rs.length }; for (const [nm, [op, f]] of Object.entries(spec)) { const vf = fld(f); o[nm] = red(op, g.rs.map((r) => vf(r)), g.rs.length); } return o; });
}
function pivot(rows, r, c, [op, f] = ["count"]) {
  const rf = fld(r), cf = fld(c), vf = fld(f ?? ((x) => x)), R = [], Cc = [], ri = new Map(), ci = new Map(), cell = new Map(), all = [], rv = [], cv = [];
  for (const x of arr(rows)) { const a = rf(x), b = cf(x); if (!ri.has(a)) { ri.set(a, R.length); R.push(a); rv.push([]); } if (!ci.has(b)) { ci.set(b, Cc.length); Cc.push(b); cv.push([]); } const i = ri.get(a),
    j = ci.get(b), k = i * 1e6 + j, v = vf(x); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(v); rv[i].push(v); cv[j].push(v); all.push(v); }
  return { rows: R, cols: Cc, v: R.map((_, i) => Cc.map((_, j) => red(op, cell.get(i * 1e6 + j) || []))), rt: rv.map((v) => red(op, v)), ct: cv.map((v) => red(op, v)), tot: red(op, all) };
}
function bin(vals, nb2) {
  const v = nums(vals); let e;
  if (Array.isArray(nb2)) e = nums(nb2).sort((a, b) => a - b);
  else { const n = Math.max(1, Math.round(fin(+nb2, 0)) || Math.ceil(Math.log2(Math.max(1, v.length)) + 1)); let lo = v.length ? Math.min(...v) : 0, hi = v.length ? Math.max(...v) : 1;
    if (!(hi > lo)) { lo -= 0.5; hi += 0.5; } e = Array.from({ length: n + 1 }, (_, i) => lo + (hi - lo) * i / n); }
  const c = new Array(Math.max(0, e.length - 1)).fill(0), m = c.length; if (!m) return { edges: e, counts: c };
  for (const x of v) { if (x < e[0] || x > e[m]) continue; let lo = 0, hi = m - 1; while (lo < hi) { const md = (lo + hi + 1) >> 1; if (x >= e[md]) lo = md; else hi = md - 1; } c[lo]++; }
  return { edges: e, counts: c };
}
function heap(cmp = (a, b) => a - b) {
  const h = [];
  const up = (i) => { const x = h[i]; while (i > 0) { const p = (i - 1) >> 1; if (cmp(x, h[p]) >= 0) break; h[i] = h[p]; i = p; } h[i] = x; };
  const dn = (i) => { const n = h.length, x = h[i]; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && cmp(h[c + 1], h[c]) < 0) c++; if (cmp(h[c], x) >= 0) break; h[i] = h[c]; i = c; } h[i] = x; };
  return { push(x) { h.push(x); up(h.length - 1); }, pop() { if (!h.length) return undefined; const t = h[0], l = h.pop(); if (h.length) { h[0] = l; dn(0); } return t; }, peek: () => h[0], size: () => h.length };
}
const thin = (a, max = 110) => { a = arr(a); if (a.length <= max || max < 2) return a.slice(); return Array.from({ length: max }, (_, i) => a[Math.round(i * (a.length - 1) / (max - 1))]); };

/* ======================= системийн динамик ======================= */
function sdyn(o) {
  const names = Object.keys(o.stocks || {}), dt = o.dt > 0 ? o.dt : 0.25, N = Math.max(1, Math.round(fin(+o.T, 10) / dt)), P = o.P || {}, min0 = o.min0 !== false, rk = (o.method || "rk4") !== "euler";
  const obj = (v) => { const q = {}; names.forEach((k, i) => { q[k] = v[i]; }); return q; };
  const f = (v, t) => { const so = obj(v), a = (o.aux && o.aux(so, t, P)) || {}, fl = o.flows(so, a, t, P) || {}; return [names.map((k) => fin(+fl[k])), a]; };
  const out = { t: [], s: {}, a: {}, n: 0, dt }; names.forEach((k) => { out.s[k] = []; }); let s = names.map((k) => fin(+o.stocks[k]));
  for (let i = 0; i <= N; i++) {
    const t = i * dt, [k1, a1] = f(s, t); out.t.push(t); names.forEach((k, j) => out.s[k].push(s[j])); for (const k of Object.keys(a1)) (out.a[k] ||= []).push(fin(+a1[k])); if (i === N) break;
    let d = k1; if (rk) { const [k2] = f(s.map((v, j) => v + dt / 2 * k1[j]), t + dt / 2), [k3] = f(s.map((v, j) => v + dt / 2 * k2[j]), t + dt / 2), [k4] = f(s.map((v, j) => v + dt * k3[j]), t + dt);
      d = k1.map((v, j) => (v + 2 * k2[j] + 2 * k3[j] + k4[j]) / 6); }
    s = s.map((v, j) => { const q = v + dt * d[j]; return min0 ? Math.max(0, q) : q; });
  }
  out.n = out.t.length; return out;
}

/* ======================= үе шаттай тоглоом ======================= */
const jc = (v) => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
function game(o) {
  const teams = o.teams || ["Та", "Альфа", "Бета", "Гамма"], N = teams.length, me = o.me ?? 0, rounds = Math.max(1, Math.round(o.rounds || 8)), fix = o.fix || ((d) => jc(d));
  const G = { seed: 1, rounds, teams, me, t: 0, done: false, world: null, hist: [], my: [], ver: 0 }; let W = [];
  const fresh = (seed) => ({ seed, world: jc(o.init(rx(hash(seed, 0)))), hist: [], my: [], W: [] });
  const adv = (S, dec) => {
    const t = S.hist.length, decs = []; for (let i = 0; i < N; i++) decs.push(i === me ? dec : jc(fix(o.ai(jc(S.world), t, i, rx(hash(S.seed, 1, t, i))))));
    const r = o.step(jc(S.world), jc(decs), t, rx(hash(S.seed, 2, t))); S.W.push(S.world); S.world = jc(r.world); S.hist.push({ dec: decs, out: jc(r.out), msg: (r.msg || []).map(String) }); S.my.push(dec);
  };
  const commit = (S) => { G.seed = S.seed; G.world = S.world; G.hist = S.hist; G.my = S.my; W = S.W; G.t = S.hist.length; G.done = G.t >= rounds; G.ver++; };
  G.reset = (seed) => { commit(fresh(Math.floor(fin(+seed, 0)) || seed0())); return G; };
  G.play = (dec) => { if (G.done) return null; const S = { seed: G.seed, world: G.world, hist: G.hist, my: G.my, W }; adv(S, jc(fix(jc(dec) || {}))); commit(S); return G.out(); };
  G.undo = () => { if (!G.t) return false; G.world = W.pop(); G.hist.pop(); G.my.pop(); G.t--; G.done = false; G.ver++; return true; };
  G.out = (i = G.t - 1) => G.hist[i]?.out ?? null;
  G.series = (k, team = me) => G.hist.map((h) => fin(+h.out[team]?.[k]));
  G.rank = (k, desc = true) => { const o2 = G.out(), ix = teams.map((_, i) => i); if (!o2) return ix; const v = ix.map((i) => fin(+o2[i]?.[k])); return ix.sort((a, b) => (desc ? v[b] - v[a] : v[a] - v[b]) || a - b); };
  G.snap = () => ({ seed: G.seed, my: jc(G.my) });
  G.load = (s) => {
    if (!s || typeof s !== "object" || !Number.isFinite(+s.seed) || !Array.isArray(s.my ?? []) || (s.my || []).length > rounds) return false;
    const seed = Math.floor(+s.seed); if (seed < 1 || seed > 4294967295) return false;
    try { const my = (s.my || []).map((d) => { if (!d || typeof d !== "object") throw new Error("dec"); return jc(fix(jc(d))); });
      if (seed === G.seed && JSON.stringify(my) === JSON.stringify(G.my)) return true;
      const S = fresh(seed); for (const d of my) adv(S, d); commit(S); return true;
    } catch (e) { return false; }
  };
  return G.reset(o.seed);
}

/* ======================= дискрет үйл явдал ======================= */
function des(o) {
  const seed = Math.floor(fin(+o.seed, 1)) || 1, R = rx(seed), Tz = Math.max(1, fin(+o.T, 480)), maxN = o.maxN || 6000, ST = o.stations || {}, names = Object.keys(ST), CL = o.classes || [], Rrt = R.fork("rt");
  const S = {}, Q = {}; names.forEach((nm, si) => {
    const d = ST[nm], cv = d.hold ?? d.c, cf = typeof cv === "function" ? cv : null, c0 = Math.max(0, Math.round(fin(+cv, 1))), qn = d.pool || nm;
    let cmax = c0; if (cf) for (let m = 0; m <= 2 * Tz; m += Math.max(1, Tz / 400)) cmax = Math.max(cmax, Math.round(fin(+cf(m))));
    S[nm] = { nm, si, d, cf, c0, cmax: Math.max(1, cmax), qn, disc: d.disc || "fifo", cap: d.cap >= 0 ? d.cap : Infinity, slot: new Array(Math.max(1, cmax)).fill(-1), Rv: rx(1), hs: hash(seed, "svc", nm), busy: 0,
      blog: [[0, 0]], n: 0, served: 0, waits: [], work: 0 };
    (Q[qn] ||= { q: [], log: [[0, 0]], mem: [] }).mem.push(nm);
  });
  const capAt = (s, t) => s.cf ? clamp(Math.round(fin(+s.cf(t))), 0, s.cmax) : s.c0;
  // ирэлтийг урьдчилан (анги бүр өөрийн урсгалаар) үүсгэнэ
  const arv = [];
  CL.forEach((cl, ci) => {
    const key = cl.k ?? ci, Ra = R.fork("arr", key), Rp = R.fork("pat", key), Rz = R.fork("size", key), r = cl.rate,
      mk = (t) => ({ t, ci, pat: cl.patience > 0 ? Rp.exp(cl.patience) : 0, size: cl.size ? fin(+cl.size(Rz), 1) : 1 });
    if (r && typeof r === "object" && Array.isArray(r.times)) { const Rb = R.fork("bat", key);
      for (const t0 of r.times) if (t0 >= 0 && t0 < Tz) { const m = Math.max(0, Math.round(fin(r.batch ? +r.batch(Rb) : 1))); for (let j = 0; j < m && arv.length < maxN * 3; j++) arv.push(mk(+t0)); } return; }
    const rf = typeof r === "function" ? r : () => fin(+r); let lm = fin(+cl.max, 0); if (!lm) for (let m = 0; m <= Tz; m += Math.max(0.25, Tz / 600)) lm = Math.max(lm, fin(+rf(m))); lm *= cl.max ? 1 : 1.1;
    if (!(lm > 0)) return;
    for (let t = Ra.exp(1 / lm), m = 0; t < Tz && m < maxN * 3; t += Ra.exp(1 / lm)) if (Ra() * lm <= fin(+rf(t))) { arv.push(mk(t)); m++; }
  });
  arv.sort((a, b) => a.t - b.t || a.ci - b.ci); const cut = arv.length > maxN; if (cut) arv.length = maxN;
  const RT = [], cust = arv.map((a, id) => { const cl = CL[a.ci], c = { id, k: cl.k ?? a.ci, ci: a.ci, tArr: a.t, size: a.size, pat: a.pat, path: [], out: "open", tOut: -1 };
    const rt = typeof cl.route === "function" ? cl.route(c, Rrt) : cl.route; RT[id] = Array.isArray(rt) ? rt : [rt]; return c; }), DD = new Float64Array(cust.length).fill(NaN);
  const H = heap((x, y) => x[0] - y[0] || x[1] - y[1]); let seq = 0, now = 0; const ev = (t, ty, a, b) => H.push([t, seq++, ty, a, b]);
  const qlog = (q, t) => { const L2 = q.log, l = L2[L2.length - 1]; if (l[0] === t) l[1] = q.q.length; else L2.push([t, q.q.length]); q.mx = Math.max(q.mx || 0, q.q.length); };
  const blog = (s, t) => { const L2 = s.blog, l = L2[L2.length - 1]; if (l[0] === t) l[1] = s.busy; else L2.push([t, s.busy]); };
  const svcOf = (c, s, v) => { s.Rv.seed(hash(s.hs, c.id, v)); return Math.max(0, fin(+s.d.svc(c, s.Rv))); };
  const start = (c, s, t) => {
    let j = s.slot.indexOf(-1); if (j < 0) j = 0; const e = c.path[c.path.length - 1], v = c.path.length - 1, dur = e.s === s.nm && DD[c.id] >= 0 ? DD[c.id] : svcOf(c, s, v);
    s.slot[j] = c.id; s.busy++; blog(s, t); e.s = s.nm; e.srv = j; e.ts = t; e.te = t + dur; s.served++; s.waits.push(t - e.tq); s.work += dur; ev(t + dur, 1, c.id, s.si);
  };
  const freeIn = (qn, pref, t) => { const P = pref && S[pref].busy < capAt(S[pref], t) ? S[pref] : null; return P || Q[qn].mem.map((m) => S[m]).find((s) => s.busy < capAt(s, t)) || null; };
  const pick = (s) => { const q = Q[s.qn].q; if (!q.length) return -1; if (s.disc === "fifo" || (s.disc === "sjf" && Q[s.qn].mem.length > 1)) return 0; let b = 0;
    for (let i = 1; i < q.length; i++) { const x = cust[q[i]], y = cust[q[b]]; if (s.disc === "prio" ? fin(+CL[x.ci].prio) > fin(+CL[y.ci].prio) : DD[x.id] < DD[y.id]) b = i; } return b; };
  const dispatch = (s, t) => { while (s.busy < capAt(s, t)) { const i = pick(s); if (i < 0) break; const q = Q[s.qn], id = q.q.splice(i, 1)[0]; qlog(q, t); start(cust[id], s, t); } };
  const jsq = (L2, t) => { let b = null, bv = Infinity; for (const nm of L2) { const s = S[nm]; if (!s) continue; const v = (Q[s.qn].q.length + s.busy + 1) / Math.max(1, capAt(s, t));
    if (v < bv) { bv = v; b = nm; } } return b; };
  const join = (c, tg, t) => {
    const nm = Array.isArray(tg) ? jsq(tg, t) : tg, s = S[nm]; if (!s) throw new Error(`des: «${nm}» станц алга`);
    const q = Q[s.qn], v = c.path.length; s.n++; c.path.push({ s: nm, srv: -1, tq: t, ts: -1, te: -1 }); DD[c.id] = s.disc === "sjf" ? svcOf(c, s, v) : NaN;
    const f = q.q.length ? null : freeIn(s.qn, nm, t); if (f) { start(c, f, t); return; }
    if (q.q.length >= s.cap) { const e = c.path[v]; e.te = t; c.out = "balk"; c.tOut = t; return; }
    q.q.push(c.id); qlog(q, t); if (c.pat > 0) ev(t + c.pat, 2, c.id, v);
  };
  names.forEach((nm) => { const s = S[nm]; if (!s.cf) return; let p = capAt(s, 0); for (let m = 1; m <= 2 * Tz; m++) { const v = capAt(s, m); if (v !== p) ev(m, 3, s.si, 0); p = v; } });
  const Tmax = 2 * Tz;
  for (let ai = 0; ;) { // ирэлт (эрэмбэлэгдсэн) ба heap-ийн үйл явдлыг нийлүүлнэ; ижил хугацаанд ирэлт түрүүлнэ
    const e = H.peek(), ta = ai < cust.length ? cust[ai].tArr : Infinity; if (!e && ta === Infinity) break;
    if (ta <= (e ? e[0] : Infinity)) { if (ta > Tmax) break; now = ta; const c = cust[ai++]; join(c, RT[c.id][0], now); continue; }
    H.pop(); if (e[0] > Tmax) break; now = e[0]; const ty = e[2];
    if (ty === 1) { const c = cust[e[3]], s = S[names[e[4]]], j = s.slot.indexOf(c.id); if (j >= 0) s.slot[j] = -1; s.busy--; blog(s, now); if (c.path.length < RT[c.id].length) join(c, RT[c.id][c.path.length], now);
      else { c.out = "done"; c.tOut = now; } dispatch(s, now); }
    else if (ty === 2) { const c = cust[e[3]], v = e[4], p = c.path[v]; if (c.out === "open" && c.path.length - 1 === v && p.ts < 0) { const q = Q[S[p.s].qn], i = q.q.indexOf(c.id);
      if (i >= 0) { q.q.splice(i, 1); qlog(q, now); } p.te = now; c.out = "renege"; c.tOut = now; } }
    else dispatch(S[names[e[3]]], now);
  }
  const tEnd = Math.max(Tz, now), integ = (L2, t1) => { let a = 0; for (let i = 0; i < L2.length; i++) { const t0 = L2[i][0], t2 = i + 1 < L2.length ? L2[i + 1][0] : t1; if (t0 >= t1) break;
    a += L2[i][1] * (Math.min(t2, t1) - t0); } return a; };
  const capInt = (s, t1) => { if (!s.cf) return s.c0 * t1; let a = 0; for (let m = 0; m < t1; m++) a += capAt(s, m) * Math.min(1, t1 - m); return a; };
  const stat = {}; let uns = cut;
  names.forEach((nm) => { const s = S[nm], q = Q[s.qn], w = Float64Array.from(s.waits).sort(), ci = capInt(s, tEnd), rho = s.work / Math.max(1e-9, capInt(s, Tz)); if (rho >= 0.98) uns = true;
    stat[nm] = { n: s.n, served: s.served, wq: _mean(w), wq90: _q(w, 0.9), lq: integ(q.log, tEnd) / tEnd, util: ci > 0 ? clamp(integ(s.blog, tEnd) / ci, 0, 1) : 0, rho, maxQ: q.mx || 0, c: s.cmax }; });
  const dn = cust.filter((c) => c.out === "done"), ws = Float64Array.from(dn, (c) => c.tOut - c.tArr).sort(), open = cust.filter((c) => c.out === "open").length; if (open) uns = true;
  const sys = { n: cust.length, done: dn.length, renege: cust.filter((c) => c.out === "renege").length, balk: cust.filter((c) => c.out === "balk").length, open, w: _mean(ws), w90: _q(ws, 0.9),
    thr: dn.length / tEnd * 60 };
  const tl = (nm, step = 5) => { const s = S[nm]; if (!s) return []; const ql = Q[s.qn].log, bl = s.blog, out = []; let i = 0, j = 0; step = Math.max(1e-3, fin(+step, 5));
    for (let t = 0; t <= tEnd + 1e-9; t += step) { while (i + 1 < ql.length && ql[i + 1][0] <= t) i++; while (j + 1 < bl.length && bl[j + 1][0] <= t) j++; out.push([t, ql[i][1], bl[j][1]]); } return out; };
  const at = (t) => {
    const q = {}, srv = {}; let n = 0; Object.keys(Q).forEach((k) => { q[k] = []; }); names.forEach((nm) => { srv[nm] = new Array(S[nm].cmax).fill(-1); }); const W2 = [];
    for (const c of cust) { if (c.tArr > t) break; if (c.tOut >= 0 && c.tOut <= t) continue; n++;
      for (const e of c.path) { if (e.tq > t) break; if (e.ts >= 0 && e.ts <= t && t < e.te) { srv[e.s][e.srv] = c.id; break;
      } if (e.tq <= t && (e.ts < 0 ? e.te < 0 || t < e.te : t < e.ts)) { W2.push([S[e.s].qn, e.tq, c.id]); break; } } }
    W2.sort((a, b) => a[1] - b[1] || a[2] - b[2]).forEach((w) => q[w[0]].push(w[2])); return { q, srv, n };
  };
  return { cust, stat, sys, tl, at, unstable: uns, cut, T: Tz, tEnd, kinds: CL.map((c, i) => c.k ?? i), names };
}

/* ======================= B — туршилт бүрийн 3D/самбарын туслах ======================= */
// тэнхлэгийн жижиг туслахууд (B.draw.*)
function yax(c, x, y, w, h, lo, hi, o = {}) {
  const fs = o.s || 20, l = o.l ?? fs * 2.9, b = o.b ?? fs * 1.7, t = o.t ?? fs * 0.7, pw = Math.max(10, w - l - 6), ph = Math.max(10, h - t - b), X0 = x + l, Y0 = y + t;
  if (!(hi > lo)) hi = lo + 1; const sy = (v) => Y0 + ph - (clamp(v, lo, hi) - lo) / (hi - lo) * ph;
  c.save(); c.font = font(fs * 0.9, 600); c.textAlign = "right"; c.textBaseline = "middle"; c.lineWidth = 1;
  for (const v of ticks(lo, hi, Math.max(2, Math.round(ph / (fs * 2.4))))) { const p = sy(v); c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(X0, p); c.lineTo(X0 + pw, p); c.stroke(); c.fillStyle = SUB;
    c.fillText((o.yf || short)(v), X0 - 6, p); }
  c.strokeStyle = "#94a3b8"; c.beginPath(); c.moveTo(X0, sy(Math.max(lo, Math.min(0, hi)))); c.lineTo(X0 + pw, sy(Math.max(lo, Math.min(0, hi)))); c.stroke(); c.restore(); return { X0, Y0, pw, ph, sy, fs, lo, hi };
}
const leg = (c, items, x, y, fs, mw = 1e9) => { let xx = x; c.save(); for (const [n, q] of items) { if (!n) continue; c.font = font(fs, 700); const w = c.measureText(n).width + fs * 1.6;
  if (xx + w > x + mw && xx > x) { xx = x; y += fs * 1.3; } c.fillStyle = q; c.fillRect(xx, y - fs * 0.35, fs * 0.8, fs * 0.7); tx(c, n, xx + fs, y, { s: fs, c: "#334155" }); xx += w + fs * 0.4; } c.restore();
  return y + fs * 1.3; };
const rng2 = (vals, pad = 0.08, z0 = true) => { const v = vals.filter(Number.isFinite); let lo = v.length ? Math.min(...v) : 0, hi = v.length ? Math.max(...v) : 1;
  if (z0) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); } const p = (hi - lo) * pad || Math.abs(hi) * 0.1 || 1; return [lo < 0 || !z0 ? lo - p : lo, hi + p]; };
const DRAW = {
  cols(c, x, y, w, h, d, o = {}) {
    if (Array.isArray(d)) d = { labels: d.map((q) => q[0]), series: [{ v: d.map((q) => q[1]), cs: d.map((q) => q[2]) }] };
    const Lb = d.labels || [], S = (d.series || []).filter((s) => s && s.v), n = Lb.length, st2 = !!o.stack, fs = o.s || 20; if (!n || !S.length) return;
    const ends = []; for (let i = 0; i < n; i++) { let p = 0, q = 0; S.forEach((s) => { const v = +s.v[i]; if (!Number.isFinite(v)) return; if (st2) { if (v >= 0) p += v; else q += v; } else ends.push(v); });
      if (st2) ends.push(p, q); }
    const [lo, hi] = o.yr || rng2(ends.concat((o.lines || []).map((l) => l.y))), named = S.some((s) => s.n), ly = named ? fs * 1.4 : 0, A = yax(c, x, y + ly, w, h - ly, lo, hi, o), gw = A.pw / n,
      bw = st2 ? gw * 0.64 : gw * 0.8 / S.length;
    for (let i = 0; i < n; i++) {
      let p = 0, q = 0; S.forEach((s, k) => { const v = +s.v[i]; if (!Number.isFinite(v)) return; let y0 = 0, y1 = v; if (st2) { if (v >= 0) { y0 = p; y1 = p += v; } else { y0 = q; y1 = q += v; } }
        const bx = st2 ? A.X0 + gw * i + (gw - bw) / 2 : A.X0 + gw * i + gw * 0.1 + bw * k, ya = A.sy(y1), yb = A.sy(y0); c.fillStyle = s.cs?.[i] || s.c || PAL[k % PAL.length];
        c.fillRect(bx, Math.min(ya, yb), Math.max(1, bw - 2), Math.max(1, Math.abs(yb - ya)));
        if (o.vals && !st2) tx(c, (o.fmt || short)(v), bx + bw / 2, v >= 0 ? ya - fs * 0.55 : ya + fs * 0.55, { s: fs * 0.8, a: "center", c: INK, max: bw + gw * 0.15 }); });
      tx(c, String(Lb[i]), A.X0 + gw * (i + 0.5), A.Y0 + A.ph + fs * 0.85, { s: fs * 0.85, a: "center", c: "#334155", max: gw - 4 });
    }
    for (const l of o.lines || []) { if (!Number.isFinite(l.y)) continue; const p = A.sy(l.y); c.strokeStyle = l.c || C.err; c.setLineDash([8, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(A.X0, p);
      c.lineTo(A.X0 + A.pw, p); c.stroke(); c.setLineDash([]); if (l.n) tx(c, l.n, A.X0 + A.pw - 4, p - fs * 0.6, { s: fs * 0.8, a: "right", c: l.c || C.err }); }
    if (named) leg(c, S.map((s, k) => [s.n, s.c || PAL[k % PAL.length]]), x + 4, y + fs * 0.6, fs * 0.85, w - 8);
  },
  lines(c, x, y, w, h, S, o = {}) {
    const P = arr(S).filter((s) => s && typeof s === "object").map((s, k) => ({ pts: arr(s.pts).length ? arr(s.pts) : arr(s.v).map((v, i) => [(o.x0 ?? 0) + i * (o.dx ?? 1), +v]),
      c: s.c || PAL[k % PAL.length], n: s.n, w: s.w || 3.5, dash: Array.isArray(s.dash) ? s.dash : s.dash ? [12, 8] : null, dots: s.dots, fill: s.fill, line: s.line }));
    const band = o.band ? [].concat(o.band) : null;
    return plot(c, x, y, w, h, P, Object.assign({ s: 20 }, o, { over: band ? (sx, sy) => { for (const b of band) { c.fillStyle = b.c || "rgba(37,99,235,.13)";
      if (b.y0 != null) { const a = sy(b.y1), z = sy(b.y0); c.fillRect(0, Math.min(a, z), 1e5, Math.abs(z - a)); } else { const a = sx(b.x0), z = sx(b.x1); c.fillRect(Math.min(a, z), 0, Math.abs(z - a), 1e5);
      } } o.over?.(sx, sy); } : o.over }));
  },
  scatter(c, x, y, w, h, Pts, o = {}) {
    const P = arr(Pts).map((p) => Array.isArray(p) ? p : [p.x, p.y, p.k ?? 0]).filter((p) => Number.isFinite(+p[0]) && Number.isFinite(+p[1])), fs = o.s || 20, cc = o.cc || PAL;
    const xr = o.xr || rng2(P.map((p) => +p[0]), 0.06, false), yr = o.yr || rng2(P.map((p) => +p[1]), 0.08, false);
    const A = plot(c, x, y, w, h, [], Object.assign({ s: fs, legend: false }, o, { xr, yr, over: null }));
    c.save(); c.beginPath(); c.rect(A.X0, A.Y0, A.pw, A.ph); c.clip();
    for (const z of o.zones || []) { c.fillStyle = z.c || "rgba(37,99,235,.12)"; const a = A.sx(z.x0 ?? xr[0]), b = A.sx(z.x1 ?? xr[1]), u = A.sy(z.y1 ?? yr[1]), v = A.sy(z.y0 ?? yr[0]);
      c.fillRect(Math.min(a, b), Math.min(u, v), Math.abs(b - a), Math.abs(v - u)); }
    const r = o.r || Math.max(3, fs * 0.26); for (const p of P) { c.fillStyle = cc[Math.max(0, Math.round(fin(+p[2]))) % cc.length]; c.globalAlpha = o.alpha ?? 0.85; c.beginPath();
      c.arc(A.sx(+p[0]), A.sy(+p[1]), r, 0, TAU); c.fill(); } c.globalAlpha = 1;
    let ln = o.line; if (o.fit) { const f = ols(P.map((p) => [+p[0]]), P.map((p) => +p[1])); if (f.ok) ln = [f.b[0], f.b[1]]; }
    if (ln) { c.strokeStyle = o.lc || INK; c.lineWidth = 2.5; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(A.sx(xr[0]), A.sy(ln[0] + ln[1] * xr[0])); c.lineTo(A.sx(xr[1]), A.sy(ln[0] + ln[1] * xr[1])); c.stroke();
      c.setLineDash([]); }
    o.over?.(A.sx, A.sy); c.restore(); if (o.names) leg(c, o.names.map((n, i) => [n, cc[i % cc.length]]), A.X0 + 8, A.Y0 + fs * 0.7, fs * 0.85, A.pw - 16); return A;
  },
  pie(c, x, y, w, h, d, o = {}) {
    const it = arr(d).filter((q) => +q[1] > 0 && Number.isFinite(+q[1])), tot = _sum(it.map((q) => +q[1])), fs = o.s || 20, side = w > h * 1.25;
    const r = Math.max(8, Math.min(side ? h / 2 : Math.min(w / 2, h * 0.32), side ? w * 0.26 : w / 2) - 6), cx = side ? x + r + 6 : x + w / 2, cy = side ? y + h / 2 : y + r + 6;
    if (!tot) { tx(c, "—", cx, cy, { s: fs * 1.4, a: "center", c: SUB }); return; } let a = -Math.PI / 2;
    it.forEach((q, i) => { const da = q[1] / tot * TAU, col = q[2] || PAL[i % PAL.length]; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, a, a + da); c.closePath(); c.fillStyle = col; c.fill();
      c.strokeStyle = "#ffffff"; c.lineWidth = 2; c.stroke();
      if (da > 0.32) { const m = a + da / 2, rr2 = r * (o.donut ? (1 + o.donut) / 2 : 0.64);
        tx(c, pct(q[1] / tot, 0), cx + Math.cos(m) * rr2, cy + Math.sin(m) * rr2, { s: fs * 0.85, a: "center", c: "#ffffff", halo: "rgba(15,23,42,.45)", hw: 4 }); } a += da; });
    if (o.donut) { c.beginPath(); c.arc(cx, cy, r * o.donut, 0, TAU); c.fillStyle = o.bg || "#f8fafc"; c.fill(); if (o.center) tx(c, o.center, cx, cy, { s: fs * 1.1, w: 800, a: "center", max: r * o.donut * 1.8 }); }
    const lx = side ? cx + r + 18 : x + 6, ly = side ? Math.max(y + fs, cy - it.length * fs * 0.7) : cy + r + fs * 1.1;
    it.forEach((q, i) => { const yy = side ? ly + i * fs * 1.4 : ly + Math.floor(i / 2) * fs * 1.35, xx = side ? lx : lx + (i % 2) * w / 2; c.fillStyle = q[2] || PAL[i % PAL.length];
      c.fillRect(xx, yy - fs * 0.35, fs * 0.7, fs * 0.7); tx(c, `${q[0]} ${pct(q[1] / tot, 0)}`, xx + fs, yy, { s: fs * 0.85, c: "#334155", max: side ? x + w - xx - fs : w / 2 - fs * 1.4 }); });
  },
  kpi(c, x, y, w, h, d, o = {}) {
    const fs = o.s || clamp(h * 0.15, 14, 26), lc = d.light ? (C[d.light] || d.light) : null; tx(c, d.n ?? "", x + 8, y + fs * 0.8, { s: fs, c: SUB, w: 700, max: w - fs * 2.4 });
    if (lc) { c.fillStyle = lc; c.beginPath(); c.arc(x + w - fs * 0.9, y + fs * 0.8, fs * 0.45, 0, TAU); c.fill(); }
    tx(c, d.v ?? "—", x + 8, y + fs * 2.45, { s: fs * 1.85, w: 800, c: INK, max: w - 16 });
    if (Number.isFinite(+d.d)) { const good = (+d.d >= 0) === (d.up !== false); tx(c, d.df ?? sgn(+d.d), x + 8, y + fs * 3.9, { s: fs * 0.95, w: 800, c: +d.d === 0 ? SUB : good ? "#15803d" : "#b91c1c", max: w - 16 }); }
    const sp = nums(d.spark || []); if (sp.length > 1) { const y0 = y + fs * 4.7, sh = y + h - 6 - y0;
      if (sh > 8) { const [a, b] = [Math.min(...sp), Math.max(...sp)]; c.strokeStyle = o.c || C.blue; c.lineWidth = 3; c.beginPath();
      sp.forEach((v, i) => { const px = x + 8 + (w - 16) * i / (sp.length - 1), py = y0 + sh - (b > a ? (v - a) / (b - a) : 0.5) * sh; if (i) c.lineTo(px, py); else c.moveTo(px, py); }); c.stroke(); } }
  },
  gauge(c, x, y, w, h, d, o = {}) {
    const mn = fin(+d.min, 0), mx = fin(+d.max, 1) > mn ? fin(+d.max, 1) : mn + 1, v = clamp(fin(+d.v, mn), mn, mx), fs = o.s || 20, r = Math.max(10, Math.min(w / 2 - 8, h - fs * 2.6)), cx = x + w / 2, cy = y + r + 8,
      ang = (q) => Math.PI + (q - mn) / (mx - mn) * Math.PI;
    let a0 = mn; for (const [to, col] of d.bands || [[mx, C.blue]]) { const t2 = clamp(fin(+to, mx), mn, mx); c.strokeStyle = col; c.lineWidth = r * 0.22; c.beginPath(); c.arc(cx, cy, r * 0.86, ang(a0), ang(t2));
      c.stroke(); a0 = t2; }
    const an = ang(v); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(an) * r * 0.8, cy + Math.sin(an) * r * 0.8); c.stroke(); c.fillStyle = INK; c.beginPath();
    c.arc(cx, cy, 6, 0, TAU); c.fill();
    tx(c, d.t ?? (o.fmt || short)(v), cx, cy + fs * 0.95, { s: fs * 1.3, w: 800, a: "center", max: w - 10 }); if (d.n) tx(c, d.n, cx, cy + fs * 2.2, { s: fs * 0.85, a: "center", c: SUB, max: w - 10 });
  },
  funnel(c, x, y, w, h, d, o = {}) {
    const it = arr(d), n = it.length, fs = o.s || Math.min(22, h / Math.max(1, n) * 0.36), rh = h / Math.max(1, n), mx = Math.max(1e-9, ...it.map((q) => fin(+q[1])));
    it.forEach((q, i) => { const v = fin(+q[1]), bw = Math.max(4, (w * 0.62) * v / mx), yy = y + rh * i; c.fillStyle = q[2] || PAL[i % PAL.length]; rr(c, x + (w * 0.62 - bw) / 2, yy + rh * 0.12, bw, rh * 0.76, 6);
      c.fill();
      tx(c, `${q[0]}: ${(o.fmt || short)(v)}`, x + w * 0.64, yy + rh * 0.4, { s: fs, w: 700, c: INK, max: w * 0.36 });
      if (i) { const p0 = fin(+it[i - 1][1]); tx(c, p0 > 0 ? "→ " + pct(v / p0, 0) : "", x + w * 0.64, yy + rh * 0.78, { s: fs * 0.85, c: SUB, max: w * 0.36 }); } });
  },
  waterfall(c, x, y, w, h, d, o = {}) {
    const it = arr(d).filter((q) => Number.isFinite(+q[1])), n = it.length, fs = o.s || 20; if (!n) return; let cum = 0;
    const seg = it.map((q) => { const v = +q[1]; if (q[2] === "t") { cum = v; return [0, v, 1]; } const a = cum; cum += v; return [a, cum, 0]; });
    const [lo, hi] = rng2(seg.flat().filter((_, i) => i % 3 < 2)), A = yax(c, x, y, w, h, lo, hi, o), gw = A.pw / n;
    seg.forEach(([a, b, t2], i) => { const ya = A.sy(Math.max(a, b)), yb = A.sy(Math.min(a, b)), bx = A.X0 + gw * i + gw * 0.15; c.fillStyle = t2 ? C.blue : b >= a ? "#16a34a" : "#dc2626";
      c.fillRect(bx, ya, gw * 0.7, Math.max(1, yb - ya));
      if (i < n - 1) { c.strokeStyle = "#94a3b8"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(bx + gw * 0.7, A.sy(b)); c.lineTo(bx + gw, A.sy(b)); c.stroke(); c.setLineDash([]); }
      tx(c, (o.fmt || short)(t2 ? b : b - a), bx + gw * 0.35, ya - fs * 0.55, { s: fs * 0.78, a: "center", c: INK, max: gw });
      tx(c, String(it[i][0]), bx + gw * 0.35, A.Y0 + A.ph + fs * 0.85, { s: fs * 0.8, a: "center", c: "#334155", max: gw - 2 }); });
  },
  gantt(c, x, y, w, h, d, o = {}) {
    const it = arr(d).filter((q) => Number.isFinite(+q.s) && Number.isFinite(+q.e)), n = it.length, fs = o.s || 18; if (!n) return;
    const t0 = fin(+o.t0, Math.min(...it.map((q) => +q.s))), t1 = Math.max(t0 + 1e-9, fin(+o.t1, Math.max(...it.map((q) => +q.e)))), lw = w * (o.lw || 0.26), top = fs * 1.4, rh = Math.min((h - top) / n, fs * 2.2),
      sx = (t) => x + lw + (clamp(t, t0, t1) - t0) / (t1 - t0) * (w - lw - 6);
    c.save(); c.font = font(fs * 0.8, 600); c.fillStyle = SUB; c.textAlign = "center"; for (const v of ticks(t0, t1, Math.max(2, Math.round((w - lw) / (fs * 4))))) { c.fillText(short(v), sx(v), y + fs * 0.6);
      c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(sx(v), y + top - 4); c.lineTo(sx(v), y + top + rh * n); c.stroke(); } c.restore();
    it.forEach((q, i) => { const yy = y + top + rh * i; tx(c, q.n ?? "", x, yy + rh / 2, { s: fs * 0.85, c: q.crit ? "#b91c1c" : "#334155", w: q.crit ? 800 : 600, max: lw - 8 }); const a = sx(+q.s), b = sx(+q.e);
      c.fillStyle = q.c || (q.crit ? "#ef4444" : C.blue); rr(c, a, yy + rh * 0.18, Math.max(2, b - a), rh * 0.64, 4); c.fill();
      if (q.p > 0) { c.fillStyle = "rgba(15,23,42,.35)"; c.fillRect(a, yy + rh * 0.62, Math.max(0, (b - a) * clamp(+q.p, 0, 1)), rh * 0.16); } });
    if (Number.isFinite(+o.now)) { c.strokeStyle = C.warn; c.lineWidth = 3; c.beginPath(); c.moveTo(sx(+o.now), y + top - 6); c.lineTo(sx(+o.now), y + top + rh * n); c.stroke(); }
  },
  boxplot(c, x, y, w, h, d, o = {}) {
    const G = arr(d).map((g) => ({ n: g.n, c: g.c, v: sortN(g.v) })), n = G.length, fs = o.s || 20; if (!n) return;
    const all = G.flatMap((g) => g.v), [lo, hi] = o.yr || rng2(all, 0.08, false), A = yax(c, x, y, w, h, lo, hi, o), gw = A.pw / n;
    G.forEach((g, i) => { const cx = A.X0 + gw * (i + 0.5), bw = Math.min(gw * 0.5, 90), col = g.c || PAL[i % PAL.length];
      tx(c, String(g.n ?? ""), cx, A.Y0 + A.ph + fs * 0.85, { s: fs * 0.85, a: "center", c: "#334155", max: gw - 4 }); if (!g.v.length) return;
      const q1 = _q(g.v, 0.25), md = _q(g.v, 0.5), q3 = _q(g.v, 0.75), iq = q3 - q1, wl = g.v.find((v) => v >= q1 - 1.5 * iq), wh = [...g.v].reverse().find((v) => v <= q3 + 1.5 * iq);
      if (o.pts) { c.fillStyle = mixc(col, "#ffffff", 0.35); g.v.forEach((v, k) => { c.beginPath(); c.arc(cx + ((k * 0.618034) % 1 - 0.5) * bw * 1.3, A.sy(v), 3, 0, TAU); c.fill(); }); }
      c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, A.sy(wl)); c.lineTo(cx, A.sy(q1)); c.moveTo(cx, A.sy(q3)); c.lineTo(cx, A.sy(wh)); c.moveTo(cx - bw / 4, A.sy(wl)); c.lineTo(cx + bw / 4, A.sy(wl));
      c.moveTo(cx - bw / 4, A.sy(wh)); c.lineTo(cx + bw / 4, A.sy(wh)); c.stroke();
      c.globalAlpha = 0.75; c.fillStyle = col; c.fillRect(cx - bw / 2, A.sy(q3), bw, Math.max(1, A.sy(q1) - A.sy(q3))); c.globalAlpha = 1; c.strokeRect(cx - bw / 2, A.sy(q3), bw, Math.max(1, A.sy(q1) - A.sy(q3)));
      c.lineWidth = 4; c.beginPath(); c.moveTo(cx - bw / 2, A.sy(md)); c.lineTo(cx + bw / 2, A.sy(md)); c.stroke();
      if (!o.pts) { c.fillStyle = "#b91c1c"; g.v.forEach((v) => { if (v < wl || v > wh) { c.beginPath(); c.arc(cx, A.sy(v), 4, 0, TAU); c.fill(); } }); } });
  },
  hist(c, x, y, w, h, d, o = {}) {
    const H = Array.isArray(d) ? bin(d, o.bins) : d, e = H.edges || [], k = H.counts || [], fs = o.s || 20; if (!k.length) return;
    const A = yax(c, x, y, w, h, 0, Math.max(1, ...k) * 1.1, o), X0 = e[0], X1 = e[e.length - 1], sx = (v) => A.X0 + (v - X0) / ((X1 - X0) || 1) * A.pw;
    k.forEach((v, i) => { c.fillStyle = o.c || C.blue; const a = sx(e[i]), b = sx(e[i + 1]); c.fillRect(a + 1, A.sy(v), Math.max(1, b - a - 2), A.Y0 + A.ph - A.sy(v)); });
    c.save(); c.font = font(fs * 0.8, 600); c.fillStyle = SUB; c.textAlign = "center"; c.textBaseline = "top"; const sk = Math.max(1, Math.ceil(e.length / Math.max(2, A.pw / (fs * 3.6))));
    e.forEach((v, i) => { if (i % sk === 0 || i === e.length - 1) c.fillText((o.xf || short)(v), sx(v), A.Y0 + A.ph + 5); }); c.restore();
    if (o.line) { c.strokeStyle = o.lc || "#dc2626"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 60; i++) { const v = X0 + (X1 - X0) * i / 60, q = fin(+o.line(v)); if (i) c.lineTo(sx(v), A.sy(q));
      else c.moveTo(sx(v), A.sy(q)); } c.stroke(); }
  },
  tornado(c, x, y, w, h, d, o = {}) {
    const it = arr(d).filter((q) => Number.isFinite(+q[1]) && Number.isFinite(+q[2])).map((q, i) => [q[0], +q[1], +q[2], i]).sort((a, b) => Math.abs(b[2] - b[1]) - Math.abs(a[2] - a[1]) || a[3] - b[3]), n = it.length,
      fs = o.s || 20; if (!n) return;
    const base = fin(+o.base, 0), lo = Math.min(base, ...it.map((q) => Math.min(q[1], q[2]))), hi = Math.max(base, ...it.map((q) => Math.max(q[1], q[2]))), lw = w * 0.3,
      sx = (v) => x + lw + (v - lo) / ((hi - lo) || 1) * (w - lw - 10), rh = Math.min(h / n, fs * 2.4);
    it.forEach((q, i) => { const yy = y + rh * i; tx(c, String(q[0]), x, yy + rh / 2, { s: fs * 0.85, c: "#334155", max: lw - 8 });
      [[q[1], "#dc2626"], [q[2], "#16a34a"]].forEach(([v, col]) => { c.fillStyle = col; const a = sx(base), b = sx(v); c.fillRect(Math.min(a, b), yy + rh * 0.18, Math.max(1, Math.abs(b - a)), rh * 0.64); }); });
    c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(sx(base), y); c.lineTo(sx(base), y + rh * n); c.stroke();
    tx(c, (o.fmt || short)(base), sx(base), y + rh * n + fs * 0.7, { s: fs * 0.8, a: "center", c: SUB });
  },
  bubble(c, x, y, w, h, d, o = {}) {
    const it = arr(d).filter((q) => Number.isFinite(+q.x) && Number.isFinite(+q.y)), fs = o.s || 20, xr = o.xr || rng2(it.map((q) => +q.x), 0.12, false), yr = o.yr || rng2(it.map((q) => +q.y), 0.12, false);
    const A = plot(c, x, y, w, h, [], Object.assign({ s: fs, legend: false }, o, { xr, yr, over: null })), mR = Math.max(1e-9, ...it.map((q) => Math.abs(fin(+q.r, 1)))), R0 = Math.min(A.pw, A.ph) * (o.rmax || 0.09);
    c.save(); c.beginPath(); c.rect(A.X0, A.Y0, A.pw, A.ph); c.clip();
    if (o.mid) { const mx = A.sx(o.mid[0]), my = A.sy(o.mid[1]); c.strokeStyle = "#64748b"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(mx, A.Y0); c.lineTo(mx, A.Y0 + A.ph); c.moveTo(A.X0, my);
      c.lineTo(A.X0 + A.pw, my); c.stroke(); c.setLineDash([]);
      (o.qn || []).forEach((s, i) => s && tx(c, s, i % 2 ? A.X0 + A.pw - 8 : A.X0 + 8, i < 2 ? A.Y0 + fs * 0.8 : A.Y0 + A.ph - fs * 0.8,
        { s: fs * 0.85, w: 800, c: "#94a3b8", a: i % 2 ? "right" : "left", max: A.pw / 2 - 12 })); }
    for (const t of o.trail || []) { const p = arr(t.pts).filter((q) => Number.isFinite(+q[0]) && Number.isFinite(+q[1])); if (p.length < 2) continue; c.strokeStyle = t.c || SUB; c.lineWidth = 2.5; c.setLineDash([5, 5]);
      c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(A.sx(q[0]), A.sy(q[1])) : c.moveTo(A.sx(q[0]), A.sy(q[1])))); c.stroke(); c.setLineDash([]); }
    it.forEach((q, i) => { const r = Math.max(4, R0 * Math.sqrt(Math.abs(fin(+q.r, 1)) / mR)), col = q.c || PAL[i % PAL.length], px = A.sx(+q.x), py = A.sy(+q.y); c.globalAlpha = 0.55; c.fillStyle = col; c.beginPath();
      c.arc(px, py, r, 0, TAU); c.fill(); c.globalAlpha = 1; c.strokeStyle = col; c.lineWidth = 2.5; c.stroke();
      if (q.n) tx(c, q.n, px, py - r - fs * 0.5, { s: fs * 0.85, w: 800, a: "center", c: INK, halo: "#ffffff", max: A.pw * 0.4 }); });
    c.restore(); return A;
  },
  radar(c, x, y, w, h, d, o = {}) {
    const ax = arr(d.axes), n = ax.length, S = arr(d.series), fs = o.s || 20; if (n < 3) return;
    const mx = o.max || Math.max(1e-9, ...S.flatMap((s) => nums(s.v))), cx = x + w / 2, cy = y + h / 2 + (S.some((s) => s.n) ? fs * 0.5 : 0), r = Math.max(10, Math.min(w, h) / 2 - fs * 2.2),
      P = (i, f) => [cx + Math.cos(-Math.PI / 2 + i / n * TAU) * r * f, cy + Math.sin(-Math.PI / 2 + i / n * TAU) * r * f];
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 1.5; for (let k = 1; k <= 4; k++) { c.beginPath();
      for (let i = 0; i <= n; i++) { const [px, py] = P(i % n, k / 4); if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); }
    for (let i = 0; i < n; i++) { const [px, py] = P(i, 1), [lx, ly] = P(i, 1.16); c.beginPath(); c.moveTo(cx, cy); c.lineTo(px, py); c.stroke();
      tx(c, String(ax[i]), lx, ly, { s: fs * 0.8, a: Math.abs(lx - cx) < 6 ? "center" : lx > cx ? "left" : "right", c: "#334155", max: w * 0.3 }); }
    S.forEach((s, k) => { const col = s.c || PAL[k % PAL.length]; c.beginPath(); for (let i = 0; i <= n; i++) { const [px, py] = P(i % n, clamp(fin(+arr(s.v)[i % n]) / mx, 0, 1.1)); if (i) c.lineTo(px, py);
      else c.moveTo(px, py); } c.globalAlpha = 0.18; c.fillStyle = col; c.fill(); c.globalAlpha = 1; c.strokeStyle = col; c.lineWidth = 3; c.stroke(); });
    leg(c, S.map((s, k) => [s.n, s.c || PAL[k % PAL.length]]), x + 4, y + fs * 0.6, fs * 0.85, w - 8);
  },
  tablex(c, x, y, w, h, d, o = {}) { const rows = arr(d.rows), cols = arr(d.cols), rh = Math.min(o.rh || 44, h / (rows.length + 1));
    return table(c, x, y, w, rh, cols, rows.map((r) => arr(r).map((v) => typeof v === "number" ? (o.fmt || nf)(v) : String(v ?? ""))),
    { s: o.s || rh * 0.48, cw: o.cw, hl: d.hl ? (k, i) => d.hl(k, i, rows[k][i]) : o.hl }); },
};
// өгөгдөл null/undefined → хоосон (зурахгүй, алдаа шидэхгүй); сонголт null → {}
for (const k of Object.keys(DRAW)) {
  const f = DRAW[k], A = ["cols", "kpi", "gauge", "radar", "tablex"].includes(k) ? () => ({}) : () => [];
  DRAW[k] = (c, x, y, w, h, d, o) => f(c, x, y, w, h, d == null || typeof d !== "object" ? A() : d, o || {});
}

function make(X, K) {
  const root = K.root, fx = [], B = { X, K, TEAM, small: K.small, draw: DRAW };
  const fu = (key, w, d, h, f, ex) => Object.assign({ g: K.group(K.sculpt(key, f)), w, d, h }, ex);
  // stage — тайзыг дэлгэцэнд багтаана (утсанд илүү дээрээс харж гүнийг босоо зайд ашиглана)
  B.stage = (w = 16, d = 7, o = {}) => { const dir = o.dir || (K.small ? [0, 0.62, 1] : [0, 0.5, 1]), m = Math.hypot(...dir), sy = dir[1] / m, cz = Math.hypot(dir[0], dir[2]) / m, H = o.h ?? 3;
    return K.view({ w: w + 0.4, h: Math.max(2, H * cz + d * sy), target: o.target || [0, H * 0.42, 0.3], dir, pad: o.pad }); };
  B.dash = (o = {}) => {
    const w = o.w || 14, h = o.h || 7.6, nc = o.cols || 3, nr = o.rows || 2, TL = [], note = o.note ?? "сургалтын зохиомол өгөгдөл";
    const board = K.board({ w, h, at: o.at || [0, 0, -3.2], y: o.y ?? 0.25, px: o.px || 1400, ry: o.ry, legs: o.legs, title: o.title || "Самбар", draw(c, W, H) {
      const m = 14, hd = o.title ? 54 : m, gw = (W - m) / nc, gh = (H - hd - m) / nr;
      if (o.title) tx(c, o.title, m + 4, 29, { s: 32, w: 800, c: HD, max: W * 0.64 }); if (note) tx(c, note, W - m, o.title ? 29 : H - 10, { s: 19, w: 600, c: "#94a3b8", a: "right", max: W * 0.32 });
      for (const t of TL) { const x = m + t.c * gw, y = hd + t.r * gh, tw = t.cw * gw - m, th = t.rh * gh - m; let yy = y + 8; rr(c, x, y, tw, th, 12); c.fillStyle = "#f8fafc"; c.fill(); c.strokeStyle = "#cbd5e1";
        c.lineWidth = 2; c.stroke();
        if (t.t) { tx(c, t.t, x + 12, y + 21, { s: 23, w: 800, c: "#334155", max: tw - 24 }); yy = y + 38; }
        c.save(); c.beginPath(); c.rect(x + 3, yy, tw - 6, y + th - yy - 3); c.clip(); try { t.f?.(c, x + 10, yy, tw - 20, y + th - yy - 8); } catch (e) { console.error(e); } c.restore(); }
    } });
    return { board, dirty: () => board.dirty(), tile(c, r, cw = 1, rh = 1, f, t) { const q = { c, r, cw, rh, f, t }; TL.push(q); board.dirty(); return { set(g, t2) { q.f = g; if (t2 != null) q.t = t2; board.dirty(); } };
      } };
  };
  B.round = (G, o = {}) => {
    const unit = o.unit || "үе", U = unit[0].toUpperCase() + unit.slice(1), KP = o.kpis || [], lead = o.lead || KP[0]?.k, kd = (k) => KP.find((q) => q.k === k) || KP[0],
      sh = (o.show || KP.map((q) => q.k)).slice(0, 4).map(kd).filter(Boolean);
    const order = () => G.t && lead ? G.rank(lead, kd(lead)?.up !== false) : G.teams.map((_, i) => i);
    const board = K.board({ w: o.w || 7, h: o.h || 3.2, at: o.at || [0, 0, -2.9], y: o.y ?? 1.2, title: o.title || "Онооны самбар", draw(c, W, H) {
      const od = order(), out = G.out(); tx(c, o.title || "Онооны самбар", 22, 34, { s: 32, w: 800, c: HD, max: W * 0.58 });
      tx(c, `${U} ${G.t}/${G.rounds}`, W - 22, 34, { s: 28, w: 800, c: G.done ? "#15803d" : "#334155", a: "right", max: W * 0.36 }); meter(c, 22, 60, W - 44, 10, G.t / G.rounds, G.done ? C.ok : C.blue);
      const rows = od.map((i, r) => [G.t ? String(r + 1) : "—", G.teams[i], ...sh.map((q) => out ? q.f(out[i]?.[q.k]) : "—")]), rh = Math.min(52, (H - 168) / (rows.length + 1));
      const y1 = table(c, 22, 84, W - 44, rh, ["#", "Баг", ...sh.map((q) => q.s || q.n)], rows, { s: Math.min(24, rh * 0.5), cw: [0.45, 1.25, ...sh.map(() => 1)], hl: (k) => (od[k] === G.me ? "#fef9c3" : null) });
      od.forEach((i, r) => { c.fillStyle = TEAM[i % TEAM.length]; c.fillRect(22, 84 + rh * (r + 1) + 3, 6, rh - 6); });
      const msg = G.t ? G.hist[G.t - 1].msg || [] : [o.hint || `«${o.goN || "Үеийг явуулах"}» дарж эхэлнэ`];
      msg.slice(0, 2).forEach((s, i) => tx(c, s, 22, y1 + 26 + i * 28, { s: 21, w: 600, c: "#475569", max: W - 44 }));
      tx(c, "сургалтын зохиомол өгөгдөл", W - 16, H - 14, { s: 17, w: 600, c: "#94a3b8", a: "right" });
    } });
    const R = { board, kpis: KP, refresh: () => board.dirty(), actions: [{ k: "go", n: o.goN || "Үеийг явуулах", icon: "play", pri: true }, { k: "undo", n: "Буцаах", icon: "back" },
      { k: "new", n: "Шинэ тоглоом", icon: "shuffle" }],
      chart(k) { const q = kd(k); if (!q) return; const n = Math.min(4, G.teams.length); X.chartCfg({ x: `${U} (1–${G.rounds})`, y: q.n + (q.u ? ", " + q.u : ""), type: "both",
        series: G.teams.slice(0, n).map((nm, i) => ({ n: nm, c: TEAM[i] })), xr: [1, Math.max(2, G.rounds)] });
        for (let i = 0; i < n; i++) X.plotSet(i, G.series(q.k, i).map((v, t) => [t + 1, q.cv ? fin(+q.cv(v)) : v])); },
      rows() { X.clearRows(); for (let i = 0; i < G.t; i++) X.row(o.row ? o.row(i, G) : [i + 1, ...sh.map((q) => fin(+G.hist[i].out[G.me]?.[q.k]))]); },
      sync(k) { R.refresh(); R.chart(k); R.rows(); } };
    return R;
  };
  B.crowd = (n, o = {}) => {
    const pal = o.palette || PAL, sc = o.s || 1, geo = K.sculpt("bzppl", (s) => s.cyl(0.12, 0.17, 0.6, 0, 0, 0, "#ffffff", { seg: 10 }).sph(0.135, 0, 0.76, 0, "#ffffff", { seg: 10 })).geometry;
    const I = K.inst(geo, n, { r: 0.65, parent: o.parent }), A = new Float32Array(n * 3), Bt = new Float32Array(n * 3), on = new Uint8Array(n); let live = false, ph = 0;
    const put = (i, b) => I.set(i, A[i * 3], b, A[i * 3 + 1], sc, sc, sc, A[i * 3 + 2]);
    const Cr = { n, I, on: (i) => !!on[i],
      set(i, x, z, ry = 0, ci) { if (!(i >= 0 && i < n)) return; const k = i * 3; Bt[k] = fin(x); Bt[k + 1] = fin(z); Bt[k + 2] = fin(ry); if (ci != null || !on[i]) I.color(i, pal[Math.abs((ci ?? 0) | 0) % pal.length]);
        if (!on[i]) { on[i] = 1; A[k] = Bt[k]; A[k + 1] = Bt[k + 1]; A[k + 2] = Bt[k + 2]; put(i, 0); } live = true; },
      hide(i) { if (on[i]) { on[i] = 0; I.hide(i); } }, clear() { for (let i = 0; i < n; i++) Cr.hide(i); }, settle() { A.set(Bt); for (let i = 0; i < n; i++) if (on[i]) put(i, 0); live = false; } };
    fx.push((dt) => { if (!live) return; live = false; ph += dt * 10; const st2 = (o.v || 2.2) * dt;
      for (let i = 0; i < n; i++) { if (!on[i]) continue; const k = i * 3, dx = Bt[k] - A[k], dz = Bt[k + 1] - A[k + 1], d = Math.hypot(dx, dz); let b = 0; A[k + 2] = Bt[k + 2];
        if (d > 1e-3) { const m = Math.min(1, st2 / d); A[k] += dx * m; A[k + 1] += dz * m; b = 0.05 * Math.abs(Math.sin(ph + i)); live = true; } put(i, b); } });
    return Cr;
  };
  B.flow = (S0, o = {}) => {
    const n = o.n || 80, cr = B.crowd(n, { palette: o.palette, s: o.s }), slot = new Map(), free = [...Array(n).keys()].reverse(), gone = [], en = o.entry || [-7, 3], ex = o.exit || [7, 3]; let S = S0;
    fx.push((dt) => { for (let i = gone.length - 1; i >= 0; i--) if ((gone[i].t -= dt) <= 0) { cr.hide(gone[i].s); free.push(gone[i].s); gone.splice(i, 1); } });
    const kIx = () => new Map((S.kinds || []).map((k, i) => [k, i]));
    const F = { crowd: cr, set(S2) { S = S2; slot.forEach((s) => { cr.hide(s); free.push(s); }); slot.clear(); }, settle() { gone.forEach((g) => { cr.hide(g.s); free.push(g.s); }); gone.length = 0; cr.settle(); },
      show(t) {
        if (!S) return; const A = S.at(t), seen = new Set(), ki = kIx(), place = (id, x, z) => { seen.add(id); let s = slot.get(id);
          if (s == null) { s = free.pop(); if (s == null) return; slot.set(id, s); cr.set(s, en[0], en[1], 0, ki.get(S.cust[id]?.k) ?? 0); } cr.set(s, x, z, 0, ki.get(S.cust[id]?.k) ?? 0); };
        for (const [nm, Lo] of Object.entries(o.st || {})) { const q = A.q[nm] || [], dq = Lo.dq || [0.55, 0]; if (Lo.q) q.slice(0, o.qmax || 14).forEach((id, k) => place(id, Lo.q[0] + dq[0] * k, Lo.q[1] + dq[1] * k));
          (A.srv[nm] || []).forEach((id, j) => { const p = Lo.srv?.[j]; if (id >= 0 && p) place(id, p[0], p[1]); }); }
        slot.forEach((s, id) => { if (seen.has(id)) return; slot.delete(id); cr.set(s, ex[0], ex[1]); gone.push({ s, t: 1.4 }); });
      } };
    return F;
  };
  B.bars3d = (o = {}) => {
    const n = o.n || 4, w = o.w || 0.6, d = o.d || 0.6, gap = o.gap ?? 0.35, Hh = o.h || 2.2, g = new T.Group(), cs = o.colors || TEAM, cur = new Float32Array(n), tgt = new Float32Array(n);
    const ms = Array.from({ length: n }, (_, i) => { const m = K.mesh(K.boxGeo(), cs[i % cs.length]); m.position.x = (i - (n - 1) / 2) * (w + gap); m.scale.set(w, 0.001, d); g.add(m); return m; });
    // шошго: үсгийн өндөр тогтмол (lh), урт текст l-ээс өргөн болвол өргөнөөр нь багтаана
    const fit = (t, s, hh, mw) => { K.setText(t, s, { h: hh, w: 0 }); if (t.geometry.parameters.width > mw) K.setText(t, s, { h: 0, w: mw }); };
    const LW = Math.min(w + gap * 0.9, 1.6), VW = Math.min(w + gap * 0.8, 1.2), LH = o.lh || 0.45, VH = LH * 0.85;
    const lab = o.labels === false ? [] : ms.map((m) => { const t = K.text("—", { h: LH, size: 56, color: INK }); t.rotation.x = -Math.PI / 2; t.position.set(m.position.x, 0.02, d / 2 + 0.3); g.add(t); return t; });
    const val = o.vals ? ms.map((m) => { const t = K.text("—", { h: VH, size: 56, color: INK, bg: "#ffffff" }); t.position.set(m.position.x, 0.25, d / 2 + 0.02); g.add(t); return t; }) : [];
    g.position.set(...(o.at || [0, 0, 0])); (o.parent || root).add(g);
    const app = () => ms.forEach((m, i) => { m.scale.y = Math.max(0.001, cur[i]); if (val[i]) val[i].position.y = cur[i] + 0.2; });
    fx.push((dt) => { const f = 1 - Math.exp(-dt * 5); for (let i = 0; i < n; i++) cur[i] += (tgt[i] - cur[i]) * f; app(); });
    return { g, set(v, Lb) { v = arr(v); const mx = o.max || Math.max(1e-9, ...v.map((q) => Math.abs(fin(+q))));
      v.slice(0, n).forEach((q, i) => { q = fin(+q); tgt[i] = Math.abs(q) / mx * Hh; ms[i].material = X.mat(q < 0 ? C.err : cs[i % cs.length]); if (val[i]) fit(val[i], (o.fmt || short)(q), VH, VW); });
      if (Lb) arr(Lb).forEach((s, i) => { if (lab[i]) fit(lab[i], String(s), LH, LW); }); }, settle() { cur.set(tgt); app(); } };
  };
  B.nodes = (Nd, E, o = {}) => {
    const G = K.graph({ v: o.v || 3, r: 0.05, c: "#94a3b8" }), md = {}, ST = { idle: null, run: "info", ok: "ok", bad: "err" };
    for (const q of arr(Nd)) { const m = K.mesh(K.boxGeo(), q.c || C.blue), gp = K.group(m); m.scale.set(0.8, 0.45, 0.8); m.position.y = 0; md[q.id] = m;
      G.node(q.id, { at: [q.at[0], 0, q.at[1]], model: { g: gp, w: 0.9, h: 0.5 }, label: q.n, wide: arr(Nd).length > 6, hr: 0.75 }); }
    for (const [a, b, w] of arr(E)) G.link(a, b, { c: w < 0 ? "#f87171" : "#94a3b8", bend: o.bend || 0, w: Math.abs(fin(+w, 1)) });
    return { g: G, G, state(id, s) { G.nodes[String(id)]?.set({ halo: ST[s] ?? null }); }, pulse(a, b) { return G.send([a, b], { c: C.info, shape: "ball", size: 0.32 }); },
      set(id, q = {}) { const m = md[id], N2 = G.nodes[String(id)]; if (!m || !N2) return; if (q.h != null) m.scale.y = Math.max(0.02, fin(+q.h, 0.45)); if (q.c) m.material = X.mat(q.c);
        if (q.n != null) N2.set({ label: String(q.n) }); } };
  };
  B.map = (o = {}) => {
    const cells = new Map(), links = [];
    for (const q of arr(o.cells)) { const m = K.mesh(K.boxGeo(), q.c || "#cbd5e1"), w = q.w || 1, d = q.d || 1; m.scale.set(w * 0.96, Math.max(0.02, q.h || 0.15), d * 0.96); m.position.set(q.at[0], 0, q.at[1]);
      root.add(m);
      let t = null; if (q.n) { t = K.text(String(q.n), { w: Math.min(w * 0.9, 0.18 * String(q.n).length + 0.3), size: 56, color: INK }); t.rotation.x = -Math.PI / 2; t.position.set(q.at[0], m.scale.y + 0.01, q.at[1]);
        root.add(t); } cells.set(q.id, { m, t, q }); }
    const top = (id) => { const c = cells.get(id); return c ? [c.q.at[0], c.m.scale.y + 0.12, c.q.at[1]] : null; };
    return { set(id, q = {}) { const c = cells.get(id); if (!c) return; if (q.c) c.m.material = X.mat(q.c);
      if (q.h != null) { c.m.scale.y = Math.max(0.02, fin(+q.h, 0.15)); if (c.t) c.t.position.y = c.m.scale.y + 0.01; } if (q.n != null && c.t) K.setText(c.t, String(q.n)); },
      link(a, b, w = 1, c = C.info) { const p = top(a), q = top(b); if (!p || !q) return null; const L2 = K.beam(p, q, { c, r: 0.025 + 0.03 * clamp(fin(+w, 1), 0, 3) }); links.push(L2); return L2; },
      clear() { for (const l of links.splice(0)) { root.remove(l.mesh); } } };
  };
  // ---- тавилга, тоног ----
  B.desk = (o = {}) => { const w = o.w || 1.6, d = o.d || 0.8, c = o.c || "#c8a878"; return fu(`bzdk|${w}|${d}|${c}`, w, d, 0.76,
    (s) => { s.box(w, 0.06, d, 0, 0.7, 0, c); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.box(0.06, 0.7, 0.06, a * (w / 2 - 0.06), 0, b * (d / 2 - 0.06), "#64748b"); }); };
  B.chair = (o = {}) => { const c = o.c || "#334155"; return fu("bzch|" + c, 0.5, 0.5, 0.92,
    (s) => { s.box(0.46, 0.06, 0.44, 0, 0.42, 0, c).box(0.46, 0.44, 0.05, 0, 0.48, -0.2, c).cyl(0.03, 0.03, 0.42, 0, 0, 0, "#94a3b8", { m: 1 }).cyl(0.22, 0.22, 0.03, 0, 0, 0, "#64748b"); }); };
  B.counter = (o = {}) => { const w = o.w || 3, n = Math.max(1, o.slots || 2), d = 0.7, c = o.c || "#e2e8f0", sx = (i) => -w / 2 + w * (i + 0.5) / n;
    return fu(`bzct|${w}|${n}|${c}`, w, d, 1, (s) => { s.box(w, 0.95, d, 0, 0, 0, c).box(w + 0.06, 0.05, d + 0.08, 0, 0.95, 0, "#94a3b8");
      for (let i = 0; i < n; i++) s.box(0.04, 0.3, 0.04, sx(i) + 0.3, 1, -0.1, "#64748b").box(0.4, 0.28, 0.03, sx(i) + 0.3, 1.22, -0.1, "#1e3a8a"); },
      { slot: (i) => [sx(i), 0, d / 2 + 0.45], srv: (i) => [sx(i), 0, -d / 2 - 0.4] }); };
  B.shelf = (o = {}) => { const w = o.w || 2, h = o.h || 1.8, n = Math.max(1, o.levels || 4), d = o.d || 0.5, c = o.c || "#94a3b8", ly = (l) => 0.08 + (h - 0.16) * l / n;
    return fu(`bzsh|${w}|${h}|${n}|${d}|${c}`, w, d, h, (s) => { s.box(0.05, h, d, -w / 2, 0, 0, c).box(0.05, h, d, w / 2, 0, 0, c).box(w, h, 0.03, 0, 0, -d / 2, mixc(c, "#ffffff", 0.4));
      for (let l = 0; l <= n; l++) s.box(w, 0.04, d, 0, ly(l), 0, c); }, { slot: (l, i, m = 5) => [-w / 2 + w * (i + 0.5) / m, ly(clamp(l, 0, n - 1)) + 0.04, 0] }); };
  B.till = (o = {}) => fu("bztl|" + (o.c || ""), 0.5, 0.4, 0.42, (s) => { s.rbox(0.5, 0.14, 0.4, 0.03, 0, 0, 0, o.c || "#334155").box(0.4, 0.04, 0.22, 0, 0.14, 0.06, "#94a3b8").box(0.06, 0.16, 0.04, 0, 0.14, -0.12,
    "#475569").box(0.34, 0.2, 0.03, 0, 0.26, -0.12, "#0ea5e9", { e: 1 }); });
  B.sofa = (o = {}) => { const w = o.w || 1.8, c = o.c || "#64748b"; return fu(`bzsf|${w}|${c}`, w, 0.8, 0.8,
    (s) => { s.rbox(w, 0.42, 0.8, 0.06, 0, 0, 0, c).rbox(w, 0.5, 0.2, 0.06, 0, 0.3, -0.3, mixc(c, "#000000", 0.12)).rbox(0.18, 0.62, 0.8, 0.06, -w / 2 + 0.09, 0, 0, mixc(c, "#000000", 0.12)).rbox(0.18, 0.62, 0.8, 0.06,
    w / 2 - 0.09, 0, 0, mixc(c, "#000000", 0.12)); }); };
  B.podium = (o = {}) => { const w = o.w || 2, d = o.d || 1.2, h = o.h || 0.3, c = o.c || "#1e3a8a";
    return fu(`bzpd|${w}|${d}|${h}|${c}`, w, d, h + 1.1, (s) => { s.box(w, h, d, 0, 0, 0, c).box(w * 0.6, h * 0.5, 0.3, 0, 0, d / 2 + 0.15, mixc(c, "#ffffff", 0.2)).box(0.5, 1, 0.35, w * 0.25, h, 0, "#c8a878").box(0.6,
    0.05, 0.45, w * 0.25, h + 1, 0, "#a16207"); }); };
  B.plant = (o = {}) => { const h = o.h || 1; return fu("bzpl|" + h, 0.5, 0.5, h, (s) => { s.cyl(0.2, 0.15, 0.32, 0, 0, 0, "#c2410c");
    [[0, h * 0.55, 0, 0.26], [0.14, h * 0.72, 0.05, 0.2], [-0.12, h * 0.78, -0.04, 0.19], [0, h * 0.9, 0, 0.17]].forEach(([x, y, z, r]) => s.sph(r, x, y, z, "#16a34a", { seg: 12 }));
    s.cyl(0.03, 0.03, h * 0.6, 0, 0.3, 0, "#3f6212"); }); };
  B.truck = (o = {}) => {
    const c = o.c || "#2563eb", m = fu("bztr|" + c, 1.6, 0.7, 0.8, (s) => { s.rbox(0.45, 0.5, 0.66, 0.05, 0.55, 0.14, 0, c).box(0.04, 0.2, 0.56, 0.78, 0.38, 0, "#bfdbfe", { e: 1 }).box(1.1, 0.06, 0.66, -0.2, 0.14, 0,
      "#475569").box(0.04, 0.4, 0.66, -0.75, 0.2, 0, "#64748b"); for (const [x, z] of [[0.5, -0.33], [0.5, 0.33], [-0.45, -0.33], [-0.45, 0.33]]) s.cyl(0.13, 0.13, 0.1, x, 0.13, z - 0.05, "#1f2937", { rx: Math.PI / 2 });
      });
    const cg = K.mesh(K.boxGeo(), "#d6a461"); cg.position.set(-0.2, 0.2, 0); cg.scale.set(1.05, 0.001, 0.6); m.g.add(cg);
    m.load = (f) => { f = clamp(fin(+f), 0, 1); cg.visible = f > 0.01; cg.scale.y = Math.max(0.001, 0.5 * f); }; m.load(o.load ?? 0.6); return m;
  };
  B.forklift = (o = {}) => { const c = o.c || "#f59e0b", m = fu("bzfk|" + c, 1.2, 0.7, 1.3,
    (s) => { s.rbox(0.8, 0.45, 0.7, 0.05, -0.1, 0.12, 0, c).box(0.06, 1.2, 0.06, -0.4, 0.2, -0.22, "#334155").box(0.06, 1.2, 0.06, -0.4, 0.2, 0.22, "#334155").box(0.6, 0.04, 0.6, -0.1, 1.2, 0, "#334155").box(0.08, 1.4,
    0.5, 0.32, 0.1, 0, "#475569"); for (const [x, z] of [[0.15, -0.36], [0.15, 0.36], [-0.3, -0.36], [-0.3, 0.36]]) s.cyl(0.13, 0.13, 0.1, x, 0.13, z - 0.05, "#1f2937", { rx: Math.PI / 2 }); });
    const fk = K.group(K.sculpt("bzfkf", (s) => s.box(0.6, 0.04, 0.1, 0.65, 0, -0.18, "#64748b").box(0.6, 0.04, 0.1, 0.65, 0, 0.18, "#64748b").box(0.04, 0.5, 0.5, 0.37, 0, 0, "#64748b"))); m.g.add(fk);
    m.lift = (h) => { fk.position.y = clamp(fin(+h, 0.1), 0.05, 1.2); }; m.lift(0.1); return m; };
  B.pallet = (o = {}) => { const ld = clamp(Math.round(fin(+(o.load ?? 1)) * 4), 0, 4), c = o.c || "#d6a461";
    return fu(`bzpt|${ld}|${c}`, 1.1, 0.9, 0.12 + 0.3 * Math.ceil(ld / 2), (s) => { s.box(1.1, 0.12, 0.9, 0, 0, 0, "#b45309");
    for (let i = 0; i < ld; i++) s.box(0.5, 0.28, 0.4, (i % 2 - 0.5) * 0.52, 0.12 + Math.floor(i / 2) * 0.3, 0, c); }); };
  B.machine = (o = {}) => { const w = o.w || 1.4, c = o.c || "#64748b", m = fu(`bzmc|${w}|${c}`, w, 0.9, 1.2,
    (s) => { s.rbox(w, 1, 0.9, 0.05, 0, 0, 0, c).box(w * 0.5, 0.36, 0.03, -w * 0.15, 0.45, 0.45, "#0f172a").box(0.2, 0.2, 0.2, w * 0.3, 1, 0, "#94a3b8").cyl(0.08, 0.08, 0.02, w * 0.32, 0.5, 0.45, "#ef4444",
    { rx: Math.PI / 2 }); });
    const ld = K.led(w * 0.32, 0.8, 0.46, 0.05); m.g.add(ld); m.led = (s) => ld.state(s); return m; };
  B.factory = (o = {}) => {
    const c = o.c || "#2563eb", w = o.w || 2.2, d = o.d || 1.6, m = fu(`bzfc|${c}|${w}|${d}`, w, d, 2,
      (s) => { s.box(w, 0.9, d, 0, 0, 0, "#e2e8f0"); for (let i = 0; i < 3; i++) s.box(w / 3 + 0.01, 0.06, d * 0.98, -w / 3 + i * w / 3, 0.9, 0, c).box(0.05, 0.36, d * 0.98, -w / 2 + (i + 1) * w / 3 - 0.03, 0.9, 0,
      c).box(w / 3 * 0.96, 0.04, d * 0.96, -w / 3 + i * w / 3, 1.08, 0, c, { rz: 0.5, sx: 1.12 });
      s.cyl(0.13, 0.16, 1.7, w * 0.36, 0, -d * 0.26, "#94a3b8").box(0.5, 0.56, 0.02, -w * 0.2, 0, d / 2, "#475569"); [0.12, 0.38].forEach((x) => s.box(0.22, 0.22, 0.02, w * x, 0.48, d / 2, "#bfdbfe", { e: 1 }));
      s.box(w * 0.9, 0.08, 0.02, 0, 0.78, d / 2 + 0.005, c); });
    const P = [0, 1, 2].map(() => { const q = new T.Mesh(K.ballGeo(), X.mat("#cbd5e1", { op: 0.65 })); q.visible = false; m.g.add(q); return q; }); let on = false, t = 0; m.stack = [w * 0.36, 1.75, -d * 0.26];
    fx.push((dt) => { if (!on) return; t += dt; P.forEach((q, i) => { const f = (t * 0.45 + i / 3) % 1; q.visible = true; q.position.set(m.stack[0] + f * 0.25, m.stack[1] + f * 0.9, m.stack[2]);
      q.scale.setScalar(0.12 + f * 0.22); }); });
    m.smoke = (b) => { on = !!b; if (!on) P.forEach((q) => { q.visible = false; }); }; return m;
  };
  B.zone = (w, d, c = "#93c5fd", nm = "") => { const g = K.group(K.mesh(K.boxGeo(), X.mat(c, { op: 0.55 }))); g.children[0].scale.set(w, 0.02, d);
    if (nm) { const t = K.text(nm, { w: Math.min(w * 0.85, 0.2 * nm.length + 0.3), size: 56, color: "#1e293b" }); t.rotation.x = -Math.PI / 2; t.position.set(0, 0.03, d / 2 - 0.25); g.add(t);
    } return { g, w, d, h: 0.02 }; };
  X.anim((dt) => { for (const f of fx) f(dt); });
  return B;
}

/* ======================= бүртгэл, өөрийгөө шалгах ======================= */
function engine(key, modes) {
  L.sim(key, (X, mode, sub) => {
    if (!Object.prototype.hasOwnProperty.call(modes, mode)) throw new Error(`${key}: «${mode}» горим алга`);
    const K = KIT(X), inst = modes[mode](X, K, make(X, K), sub); if (!inst?.title) throw new Error(`${key}.${mode}: инстанс (title) буцаасангүй`); return inst;
  });
}
function selftest() {
  const E = [], near = (n, a, b, tl = 1e-3) => { if (!(Math.abs(a - b) <= tl)) E.push(`${n}: ${a} ≠ ${b}`); }, ok = (n, c) => { if (!c) E.push(n); };
  try {
    near("Phi(1.96)", Phi(1.96), 0.975002); near("PhiInv(0.975)", PhiInv(0.975), 1.959964); near("tCdf(2.086, 20)", tCdf(2.086, 20), 0.975); near("chi2Cdf(3.841, 1)", chi2Cdf(3.841, 1), 0.95);
    near("fCdf(4.351, 1, 20)", fCdf(4.351, 1, 20), 0.95);
    near("npv", npv(0.1, [-100, 60, 60]), 4.1322); near("irr", irr([-100, 60, 60]), 0.130662, 1e-5); near("pmt", pmt(0.01, 12, 1000), 88.8488); near("tInv", tInv(0.975, 20), 2.085963, 1e-4);
    const q1 = mmc(2, 3, 1); near("mmc rho", q1.rho, 0.6667); near("mmc wq", q1.wq, 0.6667); near("mmc(8,3,4) pw", mmc(8, 3, 4).pw, 0.3784); ok("mmc(4,3,1).ok === false", mmc(4, 3, 1).ok === false);
    let c0 = 0, mono = true; for (let l = 0.5; l <= 30; l += 0.5) { const c = erlangN(l, 1, 0.2, 0.8); if (c < c0) mono = false; c0 = c; } ok("erlangN монотон", mono);
    const Rr = rx(7), Xo = [], yo = []; for (let i = 0; i < 30; i++) { const a = Rr() * 10, b = Rr() * 5; Xo.push([a, b]); yo.push(1 + 2 * a - 3 * b); }
    const o1 = ols(Xo, yo); ok("ols.ok", o1.ok); [1, 2, -3].forEach((v, i) => near("ols b" + i, o1.b[i], v, 1e-8)); near("ols r2", o1.r2, 1, 1e-9);
    ok("ols коллинеар → ok: false", ols(Xo.map((r) => [r[0], r[1], 2 * r[0] - r[1]]), yo).ok === false); ok("ols хуурмаг + сул гишүүн → ok: false", ols(Xo.map((r, i) => [r[0], i % 2, 1 - (i % 2)]), yo).ok === false);
    near("chi2", chi2([[10, 20], [20, 10]]).chi2, 6.6667);
    const r42 = rx(42); [0.6011037519201636, 0.44829055899754167, 0.8524657934904099].forEach((v, i) => near(`rx(42)[${i}]`, r42(), v, 1e-12));
    const P1 = rx(5), P2 = rx(5); P1.fork("a"); P1.fork(3, "b"); ok("fork эцгийг хөдөлгөхгүй", P1() === P2()); ok("fork тодорхойлогч", rx(9).fork("x", 2)() === rx(9).fork("x", 2)());
    const mean = (f) => { let s = 0; for (let i = 0; i < 20000; i++) s += f(); return s / 20000; }, Rm = rx(123);
    near("exp дундаж", mean(() => Rm.exp(2)) / 2, 1, 0.02); near("pois(4) дундаж", mean(() => Rm.pois(4)) / 4, 1, 0.02); near("pois(60) дундаж", mean(() => Rm.pois(60)) / 60, 1, 0.02);
    near("logn дундаж", mean(() => Rm.logn(10, 0.5)) / 10, 1, 0.02); near("binom дундаж", mean(() => Rm.binom(40, 0.3)) / 12, 1, 0.02);
    const GD = { rounds: 4, teams: ["Та", "А", "Б"], init: (R) => ({ v: [0, 0, 0], z: R.int(1, 9) }), fix: (d) => ({ x: clamp(Math.round(fin(+d?.x)), 0, 10) }), ai: (w, t, i, R) => ({ x: R.int(0, 10) }),
      step: (w, ds, t, R) => { ds.forEach((d, i) => { w.v[i] += d.x * w.z + R.int(0, 3); }); return { world: w, out: ds.map((d, i) => ({ s: w.v[i], x: d.x })) }; } };
    const g1 = game({ ...GD, seed: 11 }), g2 = game({ ...GD, seed: 11 }); [3, 7, 1].forEach((x) => { g1.play({ x }); g2.play({ x }); }); const w1 = JSON.stringify(g1.world);
    ok("game тодорхойлогч", w1 === JSON.stringify(g2.world));
    g1.undo(); g1.play({ x: 1 }); ok("game undo → play", JSON.stringify(g1.world) === w1);
    const s1 = g1.snap(), g3 = game({ ...GD, seed: 99 }); ok("game load", g3.load(JSON.parse(JSON.stringify(s1))) && JSON.stringify(g3.world) === w1); const v3 = g3.ver;
    ok("game load идэмпотент", g3.load(s1) && g3.ver === v3 && JSON.stringify(g3.snap()) === JSON.stringify(s1));
    ok("game буруу s → false", g3.load({ seed: "x" }) === false && g3.load({ seed: 1, my: Array(9).fill({ x: 1 }) }) === false && g3.load({ seed: 1, my: [5] }) === false && JSON.stringify(g3.world) === w1);
    let sw = 0; for (let k = 0; k < 20; k++) sw += des({ seed: 1000 + k, T: 20000, maxN: 40000, classes: [{ k: "a", rate: 0.8, route: ["s"] }], stations: { s: { c: 1, svc: (c, R) => R.exp(1) } } }).stat.s.wq;
    near("des M/M/1 wq (20 seed)", sw / 20 / 4, 1, 0.12);
    const DC = (c) => des({ seed: 5, T: 240, classes: [{ k: "a", rate: (t) => 1 + 0.5 * Math.sin(t / 40), route: ["x", "y"], patience: 6 }, { k: "b", rate: 0.3, route: ["y"], prio: 1 }],
      stations: { x: { c, svc: (q, R) => R.exp(2) }, y: { c: 2, svc: (q, R) => R.logn(1.5, 0.4), disc: "prio" } } });
    const D1 = DC(2), D2 = DC(2), D3 = DC(3); ok("des ижил seed → ижил cust", JSON.stringify(D1.cust) === JSON.stringify(D2.cust));
    ok("des c өөрчлөхөд tArr хэвээр", JSON.stringify(D1.cust.map((c) => c.tArr)) === JSON.stringify(D3.cust.map((c) => c.tArr)));
    near("mnl Σ", _sum(mnl([1, 2, 3])), 1, 1e-12); near("mci Σ", _sum(mci([[100, 160, 1], [110, 90, 1.2]], [-2.5, 0.35, 0.8])), 1, 1e-12); near("huff Σ", _sum(huff([3, 5, 2], [1, 2, 0.1], 2)), 1, 1e-12);
    const KR = rx(3), Pk = []; for (let i = 0; i < 90; i++) { const c = i % 3; Pk.push([[0, 10, 0][c] + KR.g(), [0, 0, 10][c] + KR.g()]); } const km = kmeans(Pk, 3, rx(4));
    ok("kmeans SSE өсөхгүй", km.trace.every((v, i) => !i || v <= km.trace[i - 1] + 1e-9));
    const Lm = [[2, 0, 0], [0.5, 1.5, 0], [-1, 0.3, 0.8]], Sm = Lm.map((a) => Lm.map((b) => a.reduce((s, v, k) => s + v * b[k], 0))), L2 = cholesky(Sm);
    ok("cholesky", !!L2 && Lm.every((r, i) => r.every((v, j) => Math.abs(v - L2[i][j]) < 1e-9)));
  } catch (e) { E.push("алдаа: " + (e && e.message)); }
  return E;
}

window.SGBizKit = Object.assign({ VERSION: 1, TEAM, engine, selftest, make, money, pct, sgn, short, hash, rx, st, npv, irr, pmt, cholesky, mmc, erlangN, mnl, mci, huff, agg, pivot, bin, heap, thin, sdyn, game, des },
  st);
})();
