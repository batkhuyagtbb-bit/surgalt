/* surgalt.mn — лабораторийн хөдөлгүүр «fin» (Санхүү, банк). Нийтлэг kit: lab-sim-bizk.js (SGBizKit) ← lab-sim-itk.js (SGLabKit).
   Туршилтын гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-bizk.js-ийн толгойд; дүрэм — tools/labdev/plan/spec-00-common.txt.
   bank   — [Т] 4 банкны актив, пассивын удирдлага, 8 улирал
   invest — [Ш+С] багцын эрсдэл, өгөөж, үр ашигт хил, 60 сарын замнал
   stock  — [бодит цаг, алхамтай] нэг хувьцааны захиалгын дэвтэр, 600 тик
   dash   — [Ш] санхүүгийн тайлангийн самбар: далд асуудлыг оношлох
   score  — [Ш] зээлийн онооны карт: WoE, IV, логит, cutoff
   queue  — [Д] банкны салбарын үйлчилгээ 9:00–18:00
   risk   — [Ш, Монте-Карло] зээлийн багцын эрсдэл (нэг хүчин зүйлт загвар)
   Бүх өгөгдөл seed-ээс үүснэ (сургалтын зохиомол өгөгдөл). Горим бүр өөрийн «===== нэр =====» хэсэгт: цэвэр загвар + M.<нэр> = (X, K, B) => инстанс;
   цэвэр загварыг M.<нэр>.model-д хавсаргана (node-оор тест хийхэд; lab.js үүнийг хэрэглэхгүй). Файлын төгсгөлд BIZ.engine("fin", M) — нэг л удаа. */
(() => {
"use strict";
const KIT = window.SGLabKit, BIZ = window.SGBizKit; if (!KIT || !BIZ) return;
const { clamp, fin, nf, nfi, pack, keep, seed0, esc, tx, rr, rng, C, PAL, table } = KIT;
const { rx, hash, st, money, pct, sgn, game, des, mmc, mnl, cholesky, bin, thin, TEAM } = BIZ;
const M = {}, TN = ["Та", "Альфа", "Бета", "Гамма"], M6 = (v) => money(v * 1e6), M6s = (v) => money(v * 1e6, ""), HD = "#1e3a8a", SUB = "#64748b", INK = "#0f172a";
const sum = (a) => a.reduce((s, v) => s + v, 0), mean = (a) => (a.length ? sum(a) / a.length : 0);
const P2 = (v) => pct(v, 2), P1 = (v) => pct(v, 1), P0 = (v) => pct(v, 0);
// HTML хүснэгт (хажуугийн самбар): бүх текст esc()-ээр
const tr = (n, v, b) => `<tr${b ? ' style="font-weight:800;border-top:1px solid #cbd5e1"' : ""}><td>${esc(n)}</td><td style="text-align:right;white-space:nowrap">${esc(v)}</td></tr>`;
const tb = (cap, rows) => `<table style="width:100%;border-collapse:collapse;margin:6px 0"><caption style="text-align:left;font-weight:800;padding:2px 0">${esc(cap)}</caption>`
  + `${rows.join("")}</table>`;
// хэвийн тархалтын CDF (Зелен–Северо 26.2.17, |алдаа| < 7.5e-8) — st.Phi-ээс ~30 дахин хурдан; 5 000 × 5 нөхцөлт PD-д
const ncdf = (x) => { const z = Math.abs(x), t = 1 / (1 + 0.2316419 * z);
  const y = 0.3989422804014327 * Math.exp(-z * z / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x > 0 ? 1 - y : y; };
const lite = (h) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.45 + 255 * 0.55).toString(16).padStart(2, "0")).join("");

/* ======================= bank — банкны актив, пассивын удирдлага [Т] =======================
   Мөнгө — сая ₮, хүү — ЖИЛИЙН % (улирлын хүү = жилийн / 4). Бодлогын хүү r: 6–14 %, улирал бүр ±1 санамсаргүй алхалт (AI ч, та ч улирлын эхэнд мэднэ).
   Хадгаламжийн хувь = mnl(0.6·(dRate − дундаж) + 0.5·ln(1 + ops/10)); зээлийн эрэлтийн хувь = mnl(−0.5·(lRate − дундаж) − 0.4·(score − 3)).
   (Тодорхойлолтын 6 ба 5 коэффициентыг 10 нэгж хувьд ногдуулав: 1 нэгж хувийн зөрүүнд 6 бол татах хүч e⁶ ≈ 400 дахин — нэг банк бүх зах зээлийг авна.)
   Хадгаламж ба эрэлт наалдамхай: шинэ = 0.4·өмнөх + 0.6·зах зээл·хувь. Зээл ≤ (хадгаламж + өөрийн хөрөнгө)·(1 − liq); улирал бүр 15 % нь эргэн төлөгдөнө.
   Бэлэн нөөц = liq·(хадгаламж + өөрийн хөрөнгө); илүүдэл → үнэт цаас (r − 1 %), дутагдал → банк хоорондын зээл (r + 2 %) — балансын тэнцүүлэгч.
   PD (жилийн) = 2 %·e^(0.35·(3 − score))·(1 + 0.8·(lRate − 17)/17)·(1 + 0.06·(r − 10)) — хүү өндөр бол сөрөг сонголт. Шинэ чанаргүй зээлийн 60 %-д сан;
   чанаргүй зээлийн 25 % нь улирал бүр данснаас хасагдаж, 40 % нь буцаж төлөгдөнө (сан яг хүрэлцэнэ). CAR = өөрийн хөрөнгө / (цэвэр зээл·1.0 + үнэт цаас·0.2)
   ≥ 12 % (сургалтын жишээ); зөрчсөн улиралд 30 сая ₮ торгууль (оноонд), дараагийн улиралд зээлийн багц өсөхгүй. Хадгаламж татах шок 1–2 удаа: татсан мөнгө бэлэн
   нөөцөөс давбал дутууг r + 6 %-иар яаралтай санхүүжүүлнэ. Оноо = хуримтлагдсан ашиг − торгууль. */
const BK = { N: 8, D0: 20000, L0: 16000, FIX: 15, PEN: 30, AMO: 0.15, WO: 0.25, COV: 0.6, TAX: 0.1, EMG: 6, MIN: 0.12, P0: { dRate: 9, lRate: 17, score: 3, liq: 15, ops: 20 } };
const bankFix = (d) => {
  const f = (k, a, b, s) => clamp(Math.round(fin(+d?.[k], BK.P0[k]) / s) * s, a, b);
  return { dRate: f("dRate", 4, 14, 0.5), lRate: f("lRate", 10, 24, 0.5), score: f("score", 1, 5, 1), liq: f("liq", 8, 30, 1), ops: f("ops", 0, 60, 5) };
};
const bankPD = (score, lRate, r) => 0.02 * Math.exp(0.35 * (3 - score)) * (1 + 0.8 * (lRate - 17) / 17) * (1 + 0.06 * (r - 10)); // жилийн магадлал
const bankSvc = (ops) => Math.log(1 + ops / 10);
function bankBal(q, liq) {
  q.cash = liq / 100 * (q.dep + q.eq); const plug = q.dep + q.eq - q.cash - (q.loan + q.npl - q.prov); q.sec = Math.max(0, plug); q.bor = Math.max(0, -plug); return q;
}
function bankInit(R) {
  const qs = R.shuffle([2, 3, 4, 5, 6, 7]).slice(0, R.int(1, 2)).sort((a, b) => a - b);
  return { r: R.int(8, 11), Dm: BK.D0, Lm: BK.L0, rh: [], shock: qs.map((q) => [q, Math.round(60 + 60 * R()) / 1000]),
    tm: TN.map(() => bankBal({ dep: 5000, loan: 4000, npl: 80, prov: 48, eq: 620, cum: 0, pen: 0, brk: 0, car: 0.15, ds: 0.25, ls: 0.25, last: { ...BK.P0 } }, BK.P0.liq)) };
}
// AI өмнөх улирлын world-ийг л харна (r нь улирлын эхэнд зарлагдсан): Альфа — түрэмгий өсөлт, Бета — болгоомжтой, Гамма — CAR-аа харж босгоо тохируулна
function bankAI(w, t, i, R) {
  const r = w.r, q = w.tm[i];
  if (i === 1) return { dRate: r - 0.5, lRate: r + 6, score: q.car < 0.125 ? 3 : 2, liq: 11, ops: 30 };
  if (i === 2) return { dRate: r - 2.5, lRate: r + 8, score: 4, liq: 22, ops: 20 };
  return { dRate: r - 1.5 + 0.5 * R.int(-1, 1), lRate: r + 7, score: q.car < 0.13 ? 4 : 3, liq: 15, ops: 40 };
}
function bankStep(w, D, t, R) {
  const TM = w.tm, n = TM.length, r = w.r, out = [], msg = [], aD = mean(D.map((d) => d.dRate)), aL = mean(D.map((d) => d.lRate)), sw = (w.shock.find((s) => s[0] === t) || [0, 0])[1];
  w.Dm *= 1.015 * (1 + 0.01 * R.g()); w.Lm *= (1.02 - 0.003 * (r - 10)) * (1 + 0.01 * R.g());
  const ds = mnl(D.map((d) => 0.6 * (d.dRate - aD) + 0.5 * bankSvc(d.ops))), ls = mnl(D.map((d) => -0.5 * (d.lRate - aL) - 0.4 * (d.score - 3)));
  if (sw) msg.push(`Хадгаламж татах шок: харилцагчид хадгаламжийн ${pct(sw, 0)}-ийг татав`);
  TM.forEach((q, i) => {
    const d = D[i], pdA = bankPD(d.score, d.lRate, r), pdQ = pdA / 4, dep0 = q.dep, sec0 = q.sec, bor0 = q.bor, eq0 = q.eq, loan0 = q.loan;
    const base = 0.4 * dep0 + 0.6 * w.Dm * ds[i], dep = base * (1 - sw), short = Math.max(0, sw * base - q.cash), emg = short * (r + BK.EMG) / 400;
    const nNpl = loan0 * pdQ, npl = q.npl * (1 - BK.WO) + nNpl, provX = BK.COV * nNpl, perf = loan0 * (1 - pdQ) * (1 - BK.AMO);
    const cap = (dep + eq0) * (1 - d.liq / 100), tgt = 0.4 * loan0 + 0.6 * w.Lm * ls[i], loan = Math.max(perf, Math.min(tgt, cap, q.brk ? loan0 : Infinity));
    const earn0 = loan0 + q.npl - q.prov + sec0, ii = (loan0 + loan) / 2 * d.lRate / 400, si = sec0 * (r - 1) / 400;
    const ie = (dep0 + dep) / 2 * d.dRate / 400 + bor0 * (r + 2) / 400 + emg, opex = BK.FIX + d.ops, ebt = ii + si - ie - provX - opex, tax = BK.TAX * Math.max(0, ebt), ni = ebt - tax;
    Object.assign(q, { dep, loan, npl, prov: BK.COV * npl, eq: eq0 + ni }); bankBal(q, d.liq);
    const net = q.loan + q.npl - q.prov, rwa = net + 0.2 * q.sec, car = rwa > 0 ? q.eq / rwa : 1, brk = car < BK.MIN ? 1 : 0, assets = q.cash + net + q.sec, earn = net + q.sec;
    q.cum += ni; q.pen += brk * BK.PEN; q.brk = brk; q.car = car; q.ds = ds[i]; q.ls = ls[i]; q.last = { ...d };
    out.push({ ...d, r, pd: pdA, dep, loan, npl, prov: q.prov, sec: q.sec, bor: q.bor, cash: q.cash, eq: q.eq, ii, si, ie, emg, provX, opex, tax, ni, newL: loan - perf,
      nim: (ii + si - ie + emg) * 4 / Math.max(1, (earn0 + earn) / 2), ldr: dep > 0 ? loan / dep : 0, npl_r: npl / Math.max(1, loan + npl), car, brk,
      roa: ni * 4 / Math.max(1, assets), roe: eq0 > 1 ? ni * 4 / eq0 : 0, cum: q.cum, pen: q.pen, pts: q.cum - q.pen, ds: ds[i], ls: ls[i], assets, gap: assets - q.dep - q.bor - q.eq });
    if (short > 0.5 && (i === 0 || msg.length < 2)) msg.push(`${TN[i]}: бэлэн нөөц хүрэлцээгүй — ${M6(short)} яаралтай эх үүсвэр (r + 6 %)`);
    if (brk && (i === 0 || msg.length < 2)) msg.push(`${TN[i]}: CAR ${pct(car)} < 12 % — торгууль ${BK.PEN} сая ₮, дараагийн улиралд зээл өсөхгүй`);
  });
  w.rh.push(r); w.r = clamp(r + R.int(-1, 1), 6, 14);
  return { world: w, out, msg };
}

M.bank = (X, K, B) => {
  const G = game({ rounds: BK.N, teams: TN, init: bankInit, fix: bankFix, ai: bankAI, step: bankStep });
  const pc = (v) => v * 100;
  const KP = [{ k: "pts", n: "Оноо (ашиг − торгууль)", s: "Оноо", f: M6s, u: "сая ₮" }, { k: "ni", n: "Цэвэр ашиг (улирлын)", s: "Ашиг", f: M6s, u: "сая ₮" },
    { k: "car", n: "Өөрийн хөрөнгийн хүрэлцээ (CAR)", s: "CAR", f: P1, u: "%", cv: pc }, { k: "nim", n: "Цэвэр хүүгийн маржин (NIM)", s: "NIM", f: P2, u: "%", cv: pc },
    { k: "npl_r", n: "Чанаргүй зээлийн хувь", f: P1, u: "%", cv: pc, up: false }, { k: "ldr", n: "Зээл / хадгаламж", f: P0, u: "%", cv: pc },
    { k: "roe", n: "ROE (жилчилсэн)", f: P1, u: "%", cv: pc }, { k: "roa", n: "ROA (жилчилсэн)", f: P2, u: "%", cv: pc }, { k: "cum", n: "Хуримтлагдсан ашиг", f: M6s, u: "сая ₮" }];
  const R = B.round(G, { unit: "улирал", kpis: KP, lead: "pts", show: ["car", "nim", "ni", "pts"], at: [-2.35, 0, -3.05], w: 9.2, h: 3.9, y: 2.05, title: "Банкуудын онооны самбар",
    row: (i) => { const o = G.hist[i].out[0]; return [i + 1, o.r, o.dRate, o.lRate, o.score, o.liq, o.ops, +(o.nim * 100).toFixed(2), +(o.npl_r * 100).toFixed(1), +(o.car * 100).toFixed(1),
      Math.round(o.ni)]; } });
  // 3D: 4 банкны лангуу, хадгаламж (цайвар) ба зээлийн (тод) багана, онооны самбар, бодлогын хүүний самбар
  const XS = [-5.85, -1.95, 1.95, 5.85], Y0 = 0.12; K.put(K.plate(16, 7.2, "#d5dce6"));
  XS.forEach((x, i) => { K.put(B.counter({ w: 2.7, slots: 2, c: "#e2e8f0" }), x, Y0, -0.55); K.put(K.person({ c: TEAM[i] }), x, Y0, -1.35); });
  const bf = (v) => nf(v / 1000, 1); // тэрбум ₮
  const depB = B.bars3d({ n: 4, w: 0.5, d: 0.5, gap: 3.4, h: 1.7, max: 9000, at: [-0.5, Y0, 1.3], colors: TEAM.map(lite), vals: true, labels: false, fmt: bf });
  const loanB = B.bars3d({ n: 4, w: 0.5, d: 0.5, gap: 3.4, h: 1.7, max: 9000, at: [0.5, Y0, 1.3], vals: true, fmt: bf });
  const rate = K.board({ w: 4.5, h: 3.2, at: [5.35, 0, -3.0], y: 2.2, title: "Бодлогын хүү", draw(c, W, H) {
    const w = G.world, v = [...w.rh, w.r];
    tx(c, "Бодлогын хүү", 22, 34, { s: 32, w: 800, c: HD, max: W * 0.6 }); tx(c, `${nf(w.r, 0)} %`, W - 22, 36, { s: 44, w: 800, c: "#b91c1c", a: "right" });
    tx(c, G.done ? "тоглоом дууссан" : `${G.t + 1}-р улиралд мөрдөнө`, W - 22, 78, { s: 20, w: 600, c: SUB, a: "right" });
    B.draw.lines(c, 14, 96, W - 28, H - 150, [{ pts: v.map((y, i) => [i + 1, y]), c: "#b91c1c", dots: 7 }], { xr: [1, BK.N + 1], yr: [5, 15], s: 22, legend: false,
      lines: w.shock.filter((s) => s[0] < G.t).map((s) => ({ x: s[0] + 1, c: "#f59e0b", n: "шок" })) });
    tx(c, "Багана: хадгаламж (цайвар), зээл (тод) — тэрбум ₮", 22, H - 22, { s: 19, w: 600, c: SUB, max: W - 44 });
  } });
  const kpiOf = () => (KP.find((q) => q.k === X.p.kpi) ? X.p.kpi : "pts"), rankMe = () => G.rank("pts").indexOf(0) + 1;
  function ui() {
    const P = X.p, w = G.world, q = w.tm[0], o = G.out()?.[0], pd = bankPD(P.score, P.lRate, w.r);
    let h = `<p style="margin:0 0 4px"><b>Төлөвлөж буй шийдвэр (${Math.min(G.t + 1, BK.N)}-р улирал, r = ${nf(w.r, 0)} %):</b> хүүгийн зөрүү ${nf(P.lRate - P.dRate, 1)} нэгж хувь;`
      + ` зээлдэгчийн дефолтын магадлал PD = <b>${P2(pd)}</b> жилд (улиралд ${P2(pd / 4)}); зээлийн дээд хэмжээ ≈ ${esc(M6((q.dep + q.eq) * (1 - P.liq / 100)))}`
      + `${q.brk ? " — <b>өмнөх улиралд CAR зөрчсөн тул зээл өсөхгүй</b>" : ""}.</p>`;
    if (o) h += tb(`${G.t}-р улирлын орлогын тайлан (Та)`, [tr("Зээлийн хүүгийн орлого", M6(o.ii)), tr("Үнэт цаасны орлого", M6(o.si)), tr("Хүүгийн зардал", M6(-o.ie)),
      tr("Эрсдэлийн сангийн зардал", M6(-o.provX)), tr("Үйл ажиллагааны зардал", M6(-o.opex)), tr("Татвар (10 %)", M6(-o.tax)), tr("Цэвэр ашиг", M6(o.ni), 1)]);
    h += tb(`Баланс (${G.t ? G.t + "-р улирлын эцэст" : "эхлэл"})`, [tr("Бэлэн нөөц", M6(q.cash)), tr("Зээл (хэвийн)", M6(q.loan)), tr("Чанаргүй зээл", M6(q.npl)),
      tr("Эрсдэлийн сан", M6(-q.prov)), tr("Үнэт цаас", M6(q.sec)), tr("Актив", M6(q.cash + q.loan + q.npl - q.prov + q.sec), 1), tr("Хадгаламж", M6(q.dep)),
      tr("Банк хоорондын зээл", M6(q.bor)), tr("Өөрийн хөрөнгө", M6(q.eq)), tr("Өр + өөрийн хөрөнгө", M6(q.dep + q.bor + q.eq), 1)]);
    K.ui(h);
  }
  function verdict() {
    const me = G.hist.map((h) => h.out[0]), all = (k, i) => sum(G.hist.map((h) => h.out[i][k])), rk = rankMe(), ld = G.rank("pts")[0], last = me[me.length - 1];
    const brk = me.filter((o) => o.brk).length, emg = all("emg", 0), prov = all("provX", 0), ii = all("ii", 0), nim = mean(me.map((o) => o.nim));
    const onim = mean(G.hist.map((h) => mean(h.out.slice(1).map((o) => o.nim)))), ls = mean(me.map((o) => o.ls)), ds = mean(me.map((o) => o.ds));
    let why;
    if (brk) why = `CAR ${brk} улиралд 12 %-иас доош унаж ${M6(brk * BK.PEN)} торгууль төлж, дараагийн улиралд зээлээ өсгөж чадаагүй — зээл түрэмгий өсөхөд эрсдэлээр жигнэсэн`
      + ` актив өөрийн хөрөнгөөс хурдан өсдөг.`;
    else if (emg > 3) why = `хадгаламж татах шокод бэлэн нөөц (liq) хүрэлцээгүй тул ${M6(emg)} яаралтай эх үүсвэрийн хүү төлсөн — нөөцийн хувь бага байх нь хэвийн үед ашигтай ч шокт үнэтэй.`;
    else if (prov > 0.25 * ii) why = `эрсдэлийн сан хүүгийн орлогын ${pct(prov / Math.max(1, ii), 0)}-ийг идсэн: зээлийн босго бага эсвэл хүү өндөр үед PD өсдөг (сөрөг сонголт).`;
    else why = `таны дундаж NIM ${P2(nim)} (өрсөлдөгчид ${P2(onim)}), хадгаламжийн хувь ${P0(ds)}, зээлийн эрэлтийн хувь ${P0(ls)} байв: хүүгийн зөрүү ба зах зээлийн хувийн`
      + ` солилцоо ашгийг тодорхойлсон.`;
    return `<b>Тоглоом дууслаа: ${rk}-р байр.</b> Оноо ${esc(M6(last.pts))}${rk > 1 ? ` (тэргүүлэгч ${TN[ld]}: ${esc(M6(G.out()[ld].pts))})` : ""}.<br>`
      + `Сүүлийн улиралд CAR ${P1(last.car)}, NIM ${P2(last.nim)}, чанаргүй зээл ${P1(last.npl_r)}, ROE ${P1(last.roe)}.<br>`
      + `Баланс улирал бүр тэнцсэн: актив ${esc(M6(last.assets))} = хадгаламж ${esc(M6(last.dep))} + банк хоорондын ${esc(M6(last.bor))} + өөрийн хөрөнгө ${esc(M6(last.eq))}.`
      + `<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) {
    const tm = G.world.tm; depB.set(tm.map((q) => q.dep)); loanB.set(tm.map((q) => q.loan), TN); if (now) { depB.settle(); loanB.settle(); }
    rate.dirty(); R.sync(kpiOf()); ui(); X.result(G.done ? verdict() : null);
  }
  return {
    title: "Банкны удирдлага: 8 улирлын актив, пассив",
    goal: "Дөрвөн банк хадгаламж, зээлийн зах зээлд 8 улирал өрсөлдөнө. Хүү, зээлийн босго, нөөц, үйлчилгээний зардлаа тохируулж, <b>өөрийн хөрөнгийн хүрэлцээг (CAR ≥ 12 %)</b>"
      + " хангасаар <b>хуримтлагдсан ашгаар</b> тэргүүлнэ.",
    kit: ["4 банкны лангуу (Та, Альфа, Бета, Гамма)", "Хадгаламж ба зээлийн 3D багана", "Онооны самбар", "Бодлогын хүүний самбар", "Орлогын тайлан, баланс"],
    theory: "<p><b>Хүүгийн нэгж:</b> бүх хүү жилийн %; улирлын хүүгийн орлого = зээл·хүү / 4. <b>NIM</b> = (хүүгийн орлого − хүүгийн зардал)·4 / хүү өгөх актив.</p>"
      + "<p><b>Зах зээлийн хувь</b> (олон гишүүнт логит): хадгаламж s<sub>i</sub> ∝ e<sup>0.6·(d<sub>i</sub> − d̄) + 0.5·ln(1 + ops/10)</sup>, зээлийн эрэлт ∝ "
      + "e<sup>−0.5·(l<sub>i</sub> − l̄) − 0.4·(score − 3)</sup>.</p><p><b>Зээлийн эрсдэл:</b> PD = 2 %·e<sup>0.35·(3 − score)</sup>·(1 + 0.8·(l − 17)/17)·(1 + 0.06·(r − 10)). "
      + "Хүү өндөр байх тусам эрсдэлтэй зээлдэгч үлддэг (сөрөг сонголт). Шинэ чанаргүй зээлийн 60 %-д эрсдэлийн сан байгуулна.</p>"
      + "<p><b>Хөрвөх чадвар:</b> зээл ≤ (хадгаламж + өөрийн хөрөнгө)·(1 − liq). Шокоор татсан мөнгө бэлэн нөөцөөс давбал r + 6 %-иар санхүүжинэ.</p>"
      + "<p><b>Өөрийн хөрөнгийн хүрэлцээ:</b> CAR = өөрийн хөрөнгө / (зээл·1.0 + үнэт цаас·0.2) ≥ 12 % (сургалтын жишээ). Зөрчвөл 30 сая ₮ торгууль, зээл өсөхгүй.</p>"
      + "<p><b>Баланс:</b> бэлэн нөөц + цэвэр зээл + үнэт цаас = хадгаламж + банк хоорондын зээл + өөрийн хөрөнгө. ROE = 4·цэвэр ашиг / өөрийн хөрөнгө.</p>",
    steps: ["Хадгаламж, зээлийн хүү, зээлийн босго, нөөц, үйлчилгээний зардлаа тохируулна.", "«Үеийг явуулах» дарж улирлыг тоглуулаад самбар, тайлангаа уншина.",
      "Графикийн үзүүлэлтийг (CAR, NIM, чанаргүй зээл …) сольж өрсөлдөгчидтэй харьцуулна.", "Бодлогын хүү өөрчлөгдөхөд хүүгийн зөрүүгээ засна.",
      "«Буцаах»-аар нэг улирлыг буцааж өөр шийдвэр туршина.", "8 улирлыг дуусгаж байр, оноо, дүгнэлтийг уншина."],
    params: [{ k: "dRate", n: "Хадгаламжийн хүү", u: "%", min: 4, max: 14, step: 0.5, v: 9 }, { k: "lRate", n: "Зээлийн хүү", u: "%", min: 10, max: 24, step: 0.5, v: 17 },
      { k: "score", n: "Зээлийн босго (5 = хатуу)", min: 1, max: 5, step: 1, v: 3 }, { k: "liq", n: "Бэлэн нөөц", u: "%", min: 8, max: 30, step: 1, v: 15 },
      { k: "ops", n: "Үйлчилгээ, арын алба", u: "сая ₮", min: 0, max: 60, step: 5, v: 20 }, { k: "kpi", n: "Графикийн үзүүлэлт", opts: KP.map((q) => [q.k, q.n]), v: "pts" }],
    actions: R.actions,
    chart: { x: "Улирал (1–8)", y: "Оноо, сая ₮", type: "both", series: TN.map((n, i) => ({ n, c: TEAM[i] })), xr: [1, BK.N] },
    cols: ["Улирал", "r, %", "Хадг. хүү, %", "Зээлийн хүү, %", "Босго", "Нөөц, %", "Үйлчилгээ, сая₮", "NIM, %", "Чанаргүй, %", "CAR, %", "Ашиг, сая₮"],
    view: B.stage(16, 7.2, { h: 6 }),
    reset() { G.reset(seed0()); draw(true); },
    onParam(k) { if (k === "kpi") { R.chart(kpiOf()); X.step(2); } else { X.step(0); ui(); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const r0 = G.world.r, o = G.play({ dRate: X.p.dRate, lRate: X.p.lRate, score: X.p.score, liq: X.p.liq, ops: X.p.ops })[0]; X.step(0); X.step(1);
        if (G.t >= 2 && G.world.r !== r0) X.step(3); if (G.done) X.step(5);
        draw(false); X.note(`${G.t}-р улирал: ашиг ${M6(o.ni)}, CAR ${pct(o.car)}, байр ${rankMe()}/4`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах улирал алга"); return; } X.step(4); draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    read() {
      const q = G.world.tm[0], o = G.out()?.[0];
      return [["Улирал", `${G.t} / ${BK.N}`], ["Оноо", M6(q.cum - q.pen)], ["CAR", P1(q.car)], ["NIM (сүүлийн)", o ? P2(o.nim) : "—"],
        ["Чанаргүй зээл", P1(q.npl / Math.max(1, q.loan + q.npl))], ["Бодлогын хүү", `${nf(G.world.r, 0)} %`], ["Байр", G.t ? `${rankMe()} / 4` : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else R.chart(kpiOf()); },
  };
};
M.bank.model = { BK, fix: bankFix, init: bankInit, ai: bankAI, step: bankStep, pd: bankPD, teams: TN };

/* ======================= invest — багцын эрсдэл, өгөөж [Ш+С] =======================
   6 зохиомол хөрөнгө (μ/σ жилээр), корреляцийн матриц тогтмол (эерэг тодорхойлогдсон — cholesky шалгана). μ_p = wᵀμ, σ_p = √(wᵀΣw), Шарп = (μ_p − rf)/σ_p.
   Үүл: seed-ийн 2 000 санамсаргүй багц (богино борлуулалтгүй; хөрөнгө бүрийг 40 %-ийн магадлалтай хасаж ирмэгийг хамруулна) — хамгийн их Шарптайг нь «оновчтой».
   Замнал: сарын өгөөж = μ/12 + L·z, L = cholesky(Σ/12); 60 сар; багц ба жишиг 60/40 (дотоод хувьцаа 60, ЗГ бонд 40, жил бүр тэнцвэржүүлнэ).
   Тэнцвэржүүлэлт: үгүй / жил бүр / улирал бүр / ±5 нэгж хувийн зурвас. Сарын VaR95 = −(μ/12 − 1.645·σ/√12); жишгээс зөрөх TE = √((w − b)ᵀΣ(w − b)). */
const IV = { N: ["Мөнгөний зах", "ЗГ бонд", "Компанийн бонд", "Дотоод хувьцаа", "Гадаад хувьцаа", "Үл хөдлөх"], S: ["МЗ", "ЗГБ", "КБ", "ДХ", "ГХ", "ҮХ"],
  MU: [0.04, 0.07, 0.09, 0.14, 0.12, 0.10], SD: [0.01, 0.05, 0.08, 0.22, 0.18, 0.14], T: 60, NC: 2000, BM: [0, 0.4, 0, 0.6, 0, 0], W0: [10, 30, 10, 25, 15, 10],
  RHO: [[1, 0.2, 0.1, 0, 0, 0.05], [0.2, 1, 0.7, -0.1, -0.05, 0.1], [0.1, 0.7, 1, 0.3, 0.25, 0.25], [0, -0.1, 0.3, 1, 0.65, 0.45], [0, -0.05, 0.25, 0.65, 1, 0.35],
    [0.05, 0.1, 0.25, 0.45, 0.35, 1]] };
IV.COV = IV.RHO.map((r, i) => r.map((p, j) => p * IV.SD[i] * IV.SD[j])); IV.L = cholesky(IV.COV.map((r) => r.map((v) => v / 12)));
const ivStat = (w) => { let m = 0, v = 0; for (let i = 0; i < 6; i++) { m += w[i] * IV.MU[i]; for (let j = 0; j < 6; j++) v += w[i] * w[j] * IV.COV[i][j]; } return [m, Math.sqrt(Math.max(0, v))]; };
const ivNorm = (a) => { const v = a.map((x) => Math.max(0, fin(+x))), s = sum(v); return s > 0 ? v.map((x) => x / s) : v.map(() => 1 / v.length); }; // нийлбэр 0 → тэнцүү
function ivCloud(seed) {
  const R = rx(hash(seed, "cloud")), W = [], S = [], U = [];
  for (let k = 0; k < IV.NC; k++) {
    let e = IV.MU.map(() => (R() < 0.4 ? 0 : -Math.log(1 - R()))); if (!sum(e)) e[R.int(0, 5)] = 1;
    const w = ivNorm(e), [m, s] = ivStat(w); W.push(w); U.push(m); S.push(s);
  }
  return { W, U, S };
}
function ivPath(seed) { // 60 × 6 сарын өгөөж
  const R = rx(hash(seed, "path")), L = IV.L, out = [];
  for (let t = 0; t < IV.T; t++) { const z = IV.MU.map(() => R.g()); out.push(IV.MU.map((m, i) => m / 12 + L[i].reduce((a, l, j) => a + l * z[j], 0))); }
  return out;
}
function ivRun(Ret, w, reb) { // үнэ цэнэ (эхлэл = 100), 61 цэг
  let h = w.map((x) => 100 * x); const V = [100];
  Ret.forEach((r, t) => {
    h = h.map((x, i) => x * Math.max(0.05, 1 + r[i])); const v = sum(h), m = t + 1; V.push(v);
    if ((reb === "year" && m % 12 === 0) || (reb === "quarter" && m % 3 === 0) || (reb === "band" && h.some((x, i) => Math.abs(x / v - w[i]) > 0.05))) h = w.map((x) => v * x);
  });
  return V;
}
const ivMdd = (V, t) => { let pk = V[0], d = 0; for (let i = 0; i <= Math.min(t, V.length - 1); i++) { pk = Math.max(pk, V[i]); d = Math.max(d, 1 - V[i] / pk); } return d; };
const ivTe = (w) => { const d = w.map((x, i) => x - IV.BM[i]); return ivStat(d)[1]; };
const IVRB = [["none", "Тэнцвэржүүлэхгүй"], ["year", "Жил бүр"], ["quarter", "Улирал бүр"], ["band", "±5 нэгж хувийн зурвас"]];

M.invest = (X, K, B) => {
  const st = { seed: seed0(), t: IV.T, run: false }; let CL = null, RET = null, V = null, VB = null, ck = "", sk = 0, best = 0;
  const wOf = () => ivNorm(IV.N.map((_, i) => X.p["w" + (i + 1)])), rf = () => fin(+X.p.rf, 4) / 100;
  // 3D: 6 багана (жин) ба самбар (эрсдэл–өгөөжийн үүл, үнэ цэнийн замнал)
  const Y0 = 0.12; K.put(K.plate(15, 6.8, "#d5dce6"));
  const bars = B.bars3d({ n: 6, w: 0.8, d: 0.8, gap: 1.05, h: 2.1, max: 0.6, at: [0, Y0, 1.25], colors: PAL.slice(0, 6), vals: true, fmt: (v) => P0(v) });
  const D = B.dash({ w: 12.4, h: 4.7, at: [0, 0, -2.7], y: 1.05, cols: 2, rows: 1, title: "Багцын самбар" });
  const T1 = D.tile(0, 0, 1, 1, null, "Эрсдэл–өгөөж: 2 000 багц ба CML"), T2 = D.tile(1, 0, 1, 1, null, "60 сарын замнал (эхлэл = 100)");
  const stats = () => { const w = wOf(), [m, s] = ivStat(w); return { w, m, s, sh: s > 0 ? (m - rf()) / s : 0, te: ivTe(w), var: -(m / 12 - 1.645 * s / Math.sqrt(12)) }; };
  function recompute() {
    if (sk !== st.seed) { sk = st.seed; CL = ivCloud(st.seed); RET = ivPath(st.seed); VB = ivRun(RET, IV.BM, "year"); }
    const r = rf(); best = 0; for (let k = 1; k < IV.NC; k++) if ((CL.U[k] - r) / CL.S[k] > (CL.U[best] - r) / CL.S[best]) best = k;
    V = ivRun(RET, wOf(), X.p.rebal);
  }
  const ti = () => clamp(Math.floor(st.t), 0, IV.T);
  function chart() {
    const S = stats(), r = rf();
    if (X.p.view === "path") {
      X.chartCfg({ x: "Сар", y: "Үнэ цэнэ (эхлэл = 100)", type: "line", xr: [0, IV.T], yr: null, series: [{ n: "Таны багц", c: C.blue }, { n: "Жишиг 60/40", c: "#94a3b8" }] });
      X.plotSet(0, V.slice(0, ti() + 1).map((v, i) => [i, v])); X.plotSet(1, VB.slice(0, ti() + 1).map((v, i) => [i, v])); return;
    }
    const bs = CL.S[best], bm = CL.U[best], xm = Math.max(0.24, ...CL.S) * 1.02, sl = bs > 0 ? (bm - r) / bs : 0;
    X.chartCfg({ x: "Эрсдэл σ, % (жилийн)", y: "Хүлээгдэх өгөөж μ, %", type: "scatter", xr: [0, xm * 100], yr: [0, 16],
      series: [{ n: "2 000 багц (300 харуулав)", c: "#cbd5e1" }, { n: "CML", c: "#f59e0b" }, { n: "Хамгийн их Шарп", c: "#e11d48" }, { n: "Таны багц", c: C.blue }] });
    X.plotSet(0, thin(CL.S.map((s, k) => [s * 100, CL.U[k] * 100]), 300));
    X.plotSet(1, Array.from({ length: 24 }, (_, i) => { const s = xm * i / 23; return [s * 100, (r + sl * s) * 100]; }).filter((p) => p[1] <= 16));
    X.plotSet(2, [[bs * 100, bm * 100]]); X.plotSet(3, [[S.s * 100, S.m * 100]]);
  }
  T1.set((c, x, y, w, h) => {
    if (!CL) return; const S = stats(), r = rf(), bs = CL.S[best], bm = CL.U[best], sl = bs > 0 ? (bm - r) / bs : 0, xm = Math.max(0.24, ...CL.S) * 1.02;
    B.draw.scatter(c, x, y, w, h, thin(CL.S.map((s, k) => [s * 100, CL.U[k] * 100, 0]), 700), { s: 22, cc: ["#cbd5e1"], xr: [0, xm * 100], yr: [0, 16], r: 3.2,
      xl: "σ, %", yl: "μ, %", over(sx, sy) {
        c.strokeStyle = "#f59e0b"; c.lineWidth = 3; c.beginPath(); c.moveTo(sx(0), sy(r * 100)); c.lineTo(sx(xm * 100), sy((r + sl * xm) * 100)); c.stroke();
        [[bs, bm, "#e11d48", "макс. Шарп"], [S.s, S.m, C.blue, "та"]].forEach(([a, b, col, n]) => { c.fillStyle = col; c.beginPath(); c.arc(sx(a * 100), sy(b * 100), 10, 0, 7); c.fill();
          tx(c, n, sx(a * 100) + 14, sy(b * 100) - 14, { s: 22, w: 800, c: col, halo: "#ffffff" }); });
      } });
  });
  T2.set((c, x, y, w, h) => {
    if (!V) return; const k = ti() + 1; B.draw.lines(c, x, y, w, h, [{ n: "Таны багц", pts: V.slice(0, k).map((v, i) => [i, v]), c: C.blue }, { n: "Жишиг 60/40", pts: VB.slice(0, k).map((v, i) => [i, v]),
      c: "#94a3b8", dash: true }], { s: 22, xr: [0, IV.T], xl: "сар" });
  });
  function show(settle) {
    const S = stats(); bars.set(S.w, IV.S); if (settle) bars.settle(); D.dirty(); chart();
    const rb = IVRB.find((q) => q[0] === X.p.rebal)?.[1] || "";
    K.ui(`<p style="margin:0"><b>Жин:</b> ${IV.N.map((n, i) => `${esc(n)} ${P0(S.w[i])}`).join(", ")}.</p><p style="margin:4px 0 0"><b>Оновчтой (хамгийн их Шарп ${nf((CL.U[best] - rf()) / CL.S[best], 2)}):</b> `
      + `${IV.S.map((n, i) => `${n} ${P0(CL.W[best][i])}`).join(", ")}. Тэнцвэржүүлэлт: ${esc(rb)}.</p>`);
  }
  function key() { return [st.seed, X.p.rebal, X.p.rf, ...IV.N.map((_, i) => X.p["w" + (i + 1)])].join("|"); }
  function refresh(settle) { const k = key(); if (k !== ck) { ck = k; recompute(); } show(settle); }
  function finish() {
    const S = stats(), f = V[IV.T], b = VB[IV.T], alt = IVRB.map(([k, n]) => [n, ivRun(RET, S.w, k)[IV.T]]), me = alt.find((q) => q[0] === IVRB.find((z) => z[0] === X.p.rebal)?.[1]);
    const no = alt[0][1], dd = (me ? me[1] : f) - no, top = alt.reduce((a, q) => (q[1] > a[1] ? q : a));
    X.row([IVRB.find((q) => q[0] === X.p.rebal)?.[1] || "", +(S.m * 100).toFixed(2), +(S.s * 100).toFixed(2), +S.sh.toFixed(2), +(ivMdd(V, IV.T) * 100).toFixed(1), +f.toFixed(1), +b.toFixed(1)]);
    const why = X.p.rebal === "none" ? `тэнцвэржүүлээгүй тул жин нь өссөн хөрөнгө рүү хазайж, σ загварынхаас өөр болсон; энэ замналд «${top[0]}» хамгийн их (${nf(top[1], 1)}) үнэ цэнэ өгсөн.`
      : `тэнцвэржүүлэлт эцсийн үнэ цэнийг тэнцвэржүүлээгүй хувилбартай харьцуулахад ${sgn(dd, 1)} нэгжээр өөрчилсөн: ${dd < 0 ? "өсөлттэй хөрөнгөө эрт зарж, чиг хандлага үргэлжилсэн"
        : "унасан хөрөнгийг хямдаар авч, өссөнийг зарж, хэлбэлзэл буцсан"} — тиймээс тэнцвэржүүлэлт өгөөжийг заавал өсгөдөггүй, эрсдэлийн бүтцийг л хадгална.`;
    X.result(`<b>60 сарын замнал дууслаа.</b> Таны багц ${nf(f, 1)} (жишиг 60/40: ${nf(b, 1)}); хамгийн их уналт ${P1(ivMdd(V, IV.T))}.<br>Хүлээгдэх өгөөж ${P1(S.m)}, σ ${P1(S.s)},`
      + ` Шарп ${nf(S.sh, 2)} — оновчтой багцын Шарп ${nf((CL.U[best] - rf()) / CL.S[best], 2)}.<br><b>Яагаад:</b> ${why}`);
    X.step(4);
  }
  const btn = () => X.act("run", { n: st.run ? "Түр зогсоох" : "Замнал тоглуулах", icon: st.run ? "pause" : "play" });
  return {
    title: "Хөрөнгө оруулалтын багц: эрсдэл, өгөөж, үр ашигт хил",
    goal: "Зургаан хөрөнгийн жинг тохируулж <b>Шарпын харьцааг</b> өсгөнө; үр ашигт хил, хөрөнгийн зах зээлийн шугамтай (CML) харьцуулж, 60 сарын замналд дахин тэнцвэржүүлэх"
      + " бодлогын нөлөөг туршина.",
    kit: ["6 хөрөнгийн жингийн 3D багана", "Эрсдэл–өгөөжийн самбар (2 000 санамсаргүй багц)", "60 сарын үнэ цэнийн замнал, жишиг 60/40"],
    theory: "<p><b>Багцын өгөөж</b> μ<sub>p</sub> = Σw<sub>i</sub>μ<sub>i</sub>; <b>эрсдэл</b> σ<sub>p</sub> = √(wᵀΣw), Σ<sub>ij</sub> = ρ<sub>ij</sub>σ<sub>i</sub>σ<sub>j</sub>. "
      + "Корреляц 1-ээс бага бол σ<sub>p</sub> жигнэсэн σ-оос бага — тархаалтын ашиг.</p><p><b>Шарпын харьцаа</b> = (μ<sub>p</sub> − r<sub>f</sub>) / σ<sub>p</sub>. "
      + "Хамгийн их Шарптай (шүргэгч) багц ба эрсдэлгүй хөрөнгийг хольсон шулуун — <b>CML</b>: μ = r<sub>f</sub> + Шарп·σ.</p>"
      + "<p><b>Сарын VaR 95 %</b> = −(μ/12 − 1.645·σ/√12). <b>Хамгийн их уналт</b> = max(1 − V<sub>t</sub> / оргил). <b>TE</b> = √((w − b)ᵀΣ(w − b)).</p>"
      + "<p><b>Замнал:</b> r<sub>t</sub> = μ/12 + L·z, LLᵀ = Σ/12 (Холецкийн задаргаа). Дахин тэнцвэржүүлэлт жинг зорилтод буцаана.</p>",
    steps: ["Зургаан хөрөнгийн жинг гулсуураар тохируулна (нийлбэрийг автоматаар 100 % болгоно).", "Самбар, график дээр өөрийн багцыг үүл ба CML-тэй харьцуулна.",
      "«Оновчтой жин» дарж хамгийн их Шарптай багцыг харна.", "Графикийг «60 сарын замнал» болгож замналыг тоглуулна.",
      "Тэнцвэржүүлэх бодлогыг сольж эцсийн үнэ цэнэ, уналтыг харьцуулна.", "«Шинэ замнал» дарж өөр замналд дүгнэлт хэвээр эсэхийг шалгана."],
    params: [...IV.N.map((n, i) => ({ k: "w" + (i + 1), n, u: "%", min: 0, max: 100, step: 5, v: IV.W0[i] })), { k: "rf", n: "Эрсдэлгүй хүү", u: "%", min: 0, max: 8, step: 0.5, v: 4 },
      { k: "rebal", n: "Дахин тэнцвэржүүлэх", opts: IVRB, v: "year" }, { k: "view", n: "График", opts: [["front", "Эрсдэл–өгөөжийн хил"], ["path", "60 сарын замнал"]], v: "front" }],
    actions: [{ k: "run", n: "Замнал тоглуулах", icon: "play", pri: true }, { k: "opt", n: "Оновчтой жин", icon: "zap" }, { k: "new", n: "Шинэ замнал", icon: "shuffle" }],
    chart: { x: "Эрсдэл σ, % (жилийн)", y: "Хүлээгдэх өгөөж μ, %", type: "scatter", series: [{ n: "Багц", c: "#cbd5e1" }] },
    cols: ["Тэнцвэржүүлэлт", "μ, %", "σ, %", "Шарп", "Уналт, %", "Эцэст", "Жишиг"],
    view: B.stage(15, 6.8, { h: 5.6 }),
    reset() { st.seed = seed0(); st.t = IV.T; st.run = false; ck = ""; refresh(true); btn(); X.result(null); },
    onParam(k) { if (k === "view") { X.step(3); chart(); return; } if (/^w/.test(k)) X.step(0); if (k === "rebal") X.step(4); refresh(false); X.step(1); },
    onAction(k) {
      if (k === "run") { if (!st.run && st.t >= IV.T) st.t = 0; st.run = !st.run; if (st.run && X.p.view !== "path") { X.setParam("view", "path"); } X.step(3); btn(); show(false); }
      else if (k === "opt") { CL.W[best].forEach((v, i) => X.setParam("w" + (i + 1), Math.round(v * 20) * 5)); X.step(2); refresh(false);
        X.note(`Оновчтой жин (5 %-иар дугуйлсан): Шарп ${nf(stats().sh, 2)}`); }
      else if (k === "new") { st.seed = seed0(); st.t = IV.T; st.run = false; refresh(false); btn(); X.step(5); X.result(null); }
    },
    tick(dt) {
      if (!st.run) return; const a = ti(); st.t = Math.min(IV.T, st.t + dt * 8);
      if (ti() !== a) { D.dirty(); chart(); } if (st.t >= IV.T) { st.run = false; btn(); finish(); }
    },
    read() {
      if (!V) return []; const S = stats(), k = ti();
      return [["Хүлээгдэх өгөөж μ", P1(S.m)], ["Эрсдэл σ", P1(S.s)], ["Шарпын харьцаа", nf(S.sh, 2)], ["Хамгийн их уналт", P1(ivMdd(V, k))], ["Сарын VaR 95 %", P2(S.var)],
        ["Жишгээс зөрөх (TE)", P1(S.te)], ["Сар", `${k} / ${IV.T}`], ["Үнэ цэнэ: багц / жишиг", `${nf(V[k], 1)} / ${nf(VB[k], 1)}`]];
    },
    busy: () => st.run,
    snap: () => ({ seed: st.seed, t: +st.t.toFixed(3), run: st.run }),
    load(s) {
      keep(st, s); st.seed = clamp(Math.floor(fin(+st.seed, 1)), 1, 4294967295); st.t = clamp(fin(+st.t), 0, IV.T); st.run = !!st.run && st.t < IV.T;
      K.settle(); refresh(true); btn();
    },
  };
};
M.invest.model = { IV, stat: ivStat, norm: ivNorm, cloud: ivCloud, path: ivPath, run: ivRun, mdd: ivMdd, te: ivTe };

/* ======================= stock — захиалгын дэвтэр [бодит цаг, алхамтай] =======================
   Үнэ дотроо БҮХЭЛ «алхам»-аар (1 алхам = 5 ₮). Суурь үнэ цэнэ V = D₁/(r − g), D₁ = 300 ₮, r = 14 %, g₀ = 6 % (V₀ = 3 750 ₮); seed-ийн 5 мэдээгээр g ±0.3…1.0 нэгж хувь.
   Тик бүр (rng-ийг hash(seed, "tk", тик)-ээр дахин seed-лэнэ — хэрэглэгчийн захиалга агентын урсгалыг хөдөлгөхгүй): мэдээ → 40 тикээс хуучин агентын захиалга цуцлагдана → шуугиантай
   (Пуассон 1.6; 15 % нь зах зээлийн, бусад нь дунд үнээс 0–5 алхамд хязгаартай) → суурь үнэлгээч (70 %: дунд үнэ V-ээс ±2 % зөрвөл эсрэг талыг 2–5 алхам давсан хязгаартай)
   → моментум (сүүлийн 20 тикийн налуу > 0.12 алхам/тик бол 40 %-д зах зээлийн) → зах зээл үүсгэгч (тал бүрт ≥ 6 түвшин). Тааруулалт: үнэ, дараа нь цаг (FIFO).
   Хэрэглэгчийн захиалга ord[i] = [тик, тал (0 авах, 1 зарах), төрөл (0 зах зээлийн, 1 хязгаартай, 2 бүгдийг цуцлах), тоо, үнэ (алхам)] нь тикийн ЭХЭНД гүйцэтгэгдэнэ.
   Зах зээлийн захиалга эсрэг тал хоосон бол хэсэгчлэн биелээд үлдэгдэл цуцлагдана. Шимтгэл 0.1 %. Бодит ашиг — дундаж өртгийн аргаар. */
const SK = { N: 600, TK: 5, D1: 300, R: 0.14, G0: 0.06, FEE: 0.001, AGE: 40, MAXO: 60 };
const skV = (g) => SK.D1 / (SK.R - g) / SK.TK; // алхмаар
function skNews(seed) {
  const R = rx(hash(seed, "news")); let g = SK.G0;
  return [0, 1, 2, 3, 4].map((i) => { const t = 50 + i * 110 + R.int(0, 60), d = (R() < 0.5 ? -1 : 1) * (0.003 + 0.007 * R()), g1 = clamp(g + d, 0.04, 0.085), o = [t, g1 - g, g1]; g = g1; return o; });
}
function skRest(E, s, p, q, own, tk) {
  const L = s ? E.A : E.B; let i = 0; while (i < L.length && (s ? L[i].p < p : L[i].p > p)) i++;
  if (L[i]?.p === p) L[i].q.push([E.id++, own, q, tk]); else L.splice(i, 0, { p, q: [[E.id++, own, q, tk]] });
}
function skNew(seed) {
  const E = { seed, t: 0, B: [], A: [], id: 1, news: skNews(seed), g: SK.G0, V: skV(SK.G0), mids: [], vs: [], tr: [], pq: 0, q: 0, last: 0, msg: [],
    pos: 0, cash: 0, avg: 0, real: 0, fee: 0, exQ: 0, exS: 0, exN: 0, slS: 0, slQ: 0, log: [] };
  const R = rx(hash(seed, "init")), v = Math.round(E.V);
  for (let k = 1; k <= 8; k++) { skRest(E, 0, v - k, 10 * R.int(3, 12), 1, 0); skRest(E, 1, v + k, 10 * R.int(3, 12), 1, 0); }
  E.last = v; return E;
}
const skMid = (E) => (E.B.length && E.A.length ? (E.B[0].p + E.A[0].p) / 2 : E.last);
function skBook(E, s, p, x) { // хэрэглэгчийн биелэлт: s = 0 авсан, 1 зарсан; p — алхам
  const P = p * SK.TK, f = SK.FEE * P * x, d = s ? -x : x, sg = s ? -1 : 1; E.fee += f; E.cash -= d * P + f; E.exQ += x; E.exS += sg * P * x; E.exN += sg * x;
  if (E.pos === 0 || Math.sign(E.pos) === sg) { E.avg = (E.avg * Math.abs(E.pos) + P * x) / (Math.abs(E.pos) + x); E.pos += d; return; }
  const c = Math.min(x, Math.abs(E.pos)); E.real += c * (P - E.avg) * Math.sign(E.pos); E.pos += sg * c;
  if (x > c) { E.avg = P; E.pos += sg * (x - c); } else if (!E.pos) E.avg = 0;
}
function skMatch(E, s, lim, qty, px, own) {
  const opp = s ? E.B : E.A; let left = qty, fq = 0, fp = 0;
  while (left > 0 && opp.length) {
    const L = opp[0]; if (lim && (s ? L.p < px : L.p > px)) break;
    while (left > 0 && L.q.length) {
      const o = L.q[0], x = Math.min(left, o[2]); o[2] -= x; left -= x; fq += x; fp += x * L.p;
      E.last = L.p; E.pq += L.p * x; E.q += x; E.tr.push([E.t, L.p, x, s]); if (E.tr.length > 10) E.tr.shift();
      if (own === 0) skBook(E, s, L.p, x); if (o[1] === 0) skBook(E, 1 - s, L.p, x); if (!o[2]) L.q.shift();
    }
    if (!L.q.length) opp.shift();
  }
  if (left > 0 && lim) skRest(E, s, px, left, own, E.t);
  return [fq, fp, left];
}
function skUser(E, o) {
  if (o[2] === 2) { let n = 0; for (const L of [E.B, E.A]) { for (const lv of L) { const k = lv.q.length; lv.q = lv.q.filter((q) => q[1] !== 0); n += k - lv.q.length; } }
    E.B = E.B.filter((l) => l.q.length); E.A = E.A.filter((l) => l.q.length); E.log.push([E.t, 2, n]); return; }
  const m = skMid(E), [fq, fp, left] = skMatch(E, o[1], o[2], o[3], o[4], 0);
  const avg = fq ? fp / fq : 0, sl = fq ? (o[1] ? -1 : 1) * (avg - m) / m * 1e4 : 0; if (fq) { E.slS += sl * fq; E.slQ += fq; }
  E.log.push([E.t, o[1], o[2], o[3], o[4], fq, avg, sl, o[2] ? 0 : left]);
}
function skTick(E) {
  const t = E.t, R = E.R || (E.R = rng(1)); R.seed(hash(E.seed, "tk", t)); // хөнгөн mulberry32: тик бүрд дахин seed
  for (const n of E.news) if (n[0] === t) { E.g = n[2]; E.V = skV(E.g); E.msg.push([t, n[1]]); }
  for (const L of [E.B, E.A]) for (const lv of L) if (lv.q.some((o) => o[1] && t - o[3] >= SK.AGE)) lv.q = lv.q.filter((o) => !o[1] || t - o[3] < SK.AGE);
  E.B = E.B.filter((l) => l.q.length); E.A = E.A.filter((l) => l.q.length);
  let m = skMid(E), n = 0; for (let p = R(); p > 0.2018965 && n < 12; p *= R()) n++; // Пуассон(1.6), e^−1.6 = 0.2019
  for (let k = 0; k < n; k++) {
    const s = R() < 0.5 ? 0 : 1;
    if (R() < 0.15) skMatch(E, s, 0, 10 * R.int(1, 6), 0, 1);
    else { const off = R.int(0, 5); skMatch(E, s, 1, 10 * R.int(2, 15), Math.max(1, s ? Math.ceil(m) + off : Math.floor(m) - off), 1); }
    m = skMid(E);
  }
  if (R() < 0.7) {
    if (m < 0.98 * E.V) skMatch(E, 0, 1, 10 * R.int(5, 20), Math.floor(m) + R.int(2, 5), 1); else if (m > 1.02 * E.V) skMatch(E, 1, 1, 10 * R.int(5, 20), Math.max(1, Math.ceil(m) - R.int(2, 5)), 1);
    m = skMid(E);
  }
  const h = E.mids, sl = h.length >= 20 ? (m - h[h.length - 20]) / 20 : 0;
  if (Math.abs(sl) > 0.12 && R() < 0.4) { skMatch(E, sl > 0 ? 0 : 1, 0, 10 * R.int(2, 8), 0, 1); m = skMid(E); }
  for (const s of [0, 1]) { const L = s ? E.A : E.B; for (let c = 0; L.length < 6 && c < 8; c++) { const ref = L.length ? L[L.length - 1].p : Math.round(m);
    skRest(E, s, Math.max(1, s ? ref + R.int(1, 2) : ref - R.int(1, 2)), 10 * R.int(3, 12), 1, t); } }
  E.mids.push(skMid(E)); E.vs.push(E.V); E.t++;
}
// ord-ийн oi-оос эхлэн t хүртэл гүйцээнэ (захиалга тикийн эхэнд); oi-г буцаана
function skRun(E, ord, oi, to) { for (;;) { while (oi < ord.length && ord[oi][0] === E.t) skUser(E, ord[oi++]); if (E.t >= to) return oi; skTick(E); } }
const skOrd = (a, t) => {
  const o = []; let p = 0;
  for (const q of Array.isArray(a) ? a.slice(0, SK.MAXO) : []) {
    if (!Array.isArray(q) || q.length !== 5) continue; const v = q.map((x) => Math.round(fin(+x)));
    if (v[0] < p || v[0] > t || v[1] < 0 || v[1] > 1 || v[2] < 0 || v[2] > 2) continue; p = v[0]; o.push([v[0], v[1], v[2], clamp(v[3], 0, 500), clamp(v[4], 0, 100000)]);
  }
  return o;
};

M.stock = (X, K, B) => {
  const st = { seed: seed0(), t: 0, run: false, ord: [] }; let E = skNew(st.seed), acc = 0, gt = 0;
  const vw = () => (E.q ? E.pq / E.q : skMid(E)), Pm = () => skMid(E) * SK.TK, pnl = () => E.cash + E.pos * Pm();
  const pf = (v) => `${nfi(v)} ₮`, qf = (v) => (v ? nfi(v) : "—");
  const vbp = () => (E.exQ ? (E.exS - vw() * SK.TK * E.exN) / (vw() * SK.TK * E.exQ) * 1e4 : 0), sbp = () => (E.slQ ? E.slS / E.slQ : 0);
  // 3D: дэвтрийн гүний хана (bid ногоон — зүүн, ask улаан — баруун; төв рүү хамгийн сайн үнэ), арилжааны самбар
  const Y0 = 0.12; K.put(K.plate(15, 6.6, "#d5dce6")); K.put(K.plate(0.12, 2.4, "#334155", { h: 0.6 }), 0, Y0, 1.3);
  const bidB = B.bars3d({ n: 10, w: 0.42, d: 0.6, gap: 0.2, h: 2.2, max: 400, at: [-3.45, Y0, 1.3], colors: Array(10).fill("#16a34a"), vals: true, labels: false, fmt: qf, lh: 0.3 });
  const askB = B.bars3d({ n: 10, w: 0.42, d: 0.6, gap: 0.2, h: 2.2, max: 400, at: [3.45, Y0, 1.3], colors: Array(10).fill("#dc2626"), vals: true, labels: false, fmt: qf, lh: 0.3 });
  const lb = K.label("Авах (bid)", [-3.45, 0, 2.95], { wide: true }), la = K.label("Зарах (ask)", [3.45, 0, 2.95], { wide: true });
  const brd = K.board({ w: 11, h: 3.6, at: [0, 0, -2.6], y: 1.45, px: 1400, title: "Арилжааны самбар", draw(c, W, H) {
    const m = Pm(), o = E.mids.length ? E.mids[0] * SK.TK : m, ch = o ? m / o - 1 : 0;
    tx(c, "Хувьцаа «А»", 24, 36, { s: 34, w: 800, c: HD }); tx(c, `тик ${E.t} / ${SK.N}`, W - 24, 36, { s: 28, w: 700, c: SUB, a: "right" });
    tx(c, pf(m), 24, 104, { s: 64, w: 800, c: INK, max: 400 }); tx(c, `${sgn(ch * 100, 2)} %`, 24, 160, { s: 32, w: 800, c: ch >= 0 ? "#15803d" : "#b91c1c" });
    if (X.p.showV) tx(c, `Суурь үнэ цэнэ V = ${pf(E.V * SK.TK)}`, 24, 204, { s: 26, w: 700, c: "#15803d", max: 400 });
    tx(c, `VWAP ${pf(vw() * SK.TK)}`, 24, 244, { s: 26, w: 700, c: SUB, max: 400 });
    E.msg.slice(-2).forEach((q, i) => tx(c, `Мэдээ (тик ${q[0]}): өсөлтийн хүлээлт ${sgn(q[1] * 100, 1)} н.х.`, 24, 300 + i * 34, { s: 22, w: 700, c: "#b45309", max: 420 }));
    const asks = E.A.slice(0, 5).reverse(), bids = E.B.slice(0, 5), rows = [...asks.map((l) => ["", nfi(l.p * SK.TK), nfi(sum(l.q.map((q) => q[2])))]),
      ...bids.map((l) => [nfi(sum(l.q.map((q) => q[2]))), nfi(l.p * SK.TK), ""])];
    if (rows.length) table(c, 470, 64, 430, Math.min(44, (H - 90) / (rows.length + 1)), ["Авах, ш", "Үнэ, ₮", "Зарах, ш"], rows,
      { s: 22, hl: (k, i) => (i === 0 && k >= asks.length ? "#dcfce7" : i === 2 && k < asks.length ? "#fee2e2" : null) });
    tx(c, "Сүүлийн арилжаа", 930, 80, { s: 26, w: 800, c: HD });
    E.tr.slice(-7).reverse().forEach((q, i) => tx(c, `${q[0]}  ${nfi(q[1] * SK.TK)} ₮ × ${q[2]}`, 930, 118 + i * 33, { s: 23, w: 700, c: q[3] ? "#b91c1c" : "#15803d", m: true, max: 440 }));
    tx(c, `Та: ${E.pos > 0 ? "+" : ""}${nfi(E.pos)} ш · ашиг ${money(pnl())}`, 930, H - 36, { s: 25, w: 800, c: pnl() >= 0 ? "#15803d" : "#b91c1c", max: 450 });
    tx(c, "сургалтын зохиомол өгөгдөл", W - 20, H - 12, { s: 17, w: 600, c: "#94a3b8", a: "right" });
  } });
  function chart() {
    const n = E.mids.length, k = Math.max(1, Math.ceil(n / 150)), mp = [], vp = [];
    for (let i = 0; i < n; i += k) { mp.push([i, E.mids[i] * SK.TK]); vp.push([i, E.vs[i] * SK.TK]); }
    if (n) { mp.push([n - 1, E.mids[n - 1] * SK.TK]); vp.push([n - 1, E.vs[n - 1] * SK.TK]); }
    X.plotSet(0, mp); X.plotSet(1, X.p.showV ? vp : []);
  }
  function draw(settle) {
    const lv = (L) => Array.from({ length: 10 }, (_, i) => (L[i] ? sum(L[i].q.map((q) => q[2])) : 0));
    bidB.set(lv(E.B).reverse()); askB.set(lv(E.A)); if (settle) { bidB.settle(); askB.settle(); }
    brd.dirty(); chart(); X.result(E.t >= SK.N ? verdict() : null);
  }
  function verdict() {
    const P = pnl(), slc = E.slS / 1e4 * Pm(), mv = P + E.fee + slc;
    const why = !E.exQ ? `та арилжаагүй; дунд үнэ ${pf(E.mids[0] * SK.TK)}-аас ${pf(Pm())} болж, V-г ${pf(E.V * SK.TK)} руу дагасан — суурь үнэлгээчид зөрүүг хаадаг.`
      : Math.abs(slc) + E.fee > Math.abs(mv) ? `арилжааны зардал (шимтгэл ${money(E.fee)}, гулсалт ≈ ${money(slc)}) үнийн хөдөлгөөний нөлөөнөөс (${money(mv)}) их байв — `
        + `том зах зээлийн захиалга дэвтрийн хэд хэдэн түвшнийг идэж, хязгаартай захиалга спредийг олдог.`
      : `үнийн хөдөлгөөн (${money(mv)}) зардлаас (шимтгэл ${money(E.fee)}, гулсалт ≈ ${money(slc)}) давамгайлсан: ${mv >= 0 ? "байрлалын чиглэл зөв байв" : "байрлал үнийн эсрэг байв"}.`;
    return `<b>Арилжааны өдөр дууслаа.</b> Нийт ашиг ${esc(money(P))} (бодит ${esc(money(E.real))}, бодит бус ${esc(money(P - E.real + E.fee))}, шимтгэл ${esc(money(E.fee))}).<br>`
      + `Байрлал ${nfi(E.pos)} ш, VWAP-аас ${nf(vbp(), 1)} bp, дундаж гулсалт ${nf(sbp(), 1)} bp.<br><b>Яагаад:</b> ${why}`;
  }
  const btn = () => X.act("run", { n: st.run ? "Түр зогсоох" : E.t >= SK.N ? "Өдөр дууссан" : E.t ? "Үргэлжлүүлэх" : "Арилжаа эхлүүлэх", icon: st.run ? "pause" : "play" });
  function fresh(seed) { st.seed = seed; st.t = 0; st.run = false; st.ord = []; E = skNew(seed); acc = 0; X.clearRows(); draw(true); btn(); }
  return {
    title: "Захиалгын дэвтэр: зах зээлийн ба хязгаартай захиалга",
    goal: "Нэг хувьцааны захиалгын дэвтэр дээр 600 тикийн турш арилжина. Суурь үнэ цэнийг <b>V = D₁/(r − g)</b>-ээр үнэлж, зах зээлийн ба хязгаартай захиалгын"
      + " <b>гулсалт, шимтгэл, VWAP-аас зөрөх</b> зардлыг харьцуулна.",
    kit: ["Дэвтрийн гүний хана (bid ногоон, ask улаан)", "Арилжааны самбар: үнэ, дэвтэр, сүүлийн арилжаа", "Үнэ ба V-ийн график"],
    theory: "<p><b>Суурь үнэ цэнэ</b> (ногдол ашгийн өсөлтийн загвар): V = D₁ / (r − g); D₁ = 300 ₮, r = 14 %, g ≈ 6 % → 3 750 ₮. Мэдээ g-г өөрчлөхөд V үсэрнэ.</p>"
      + "<p><b>Тааруулалт:</b> эхлээд үнэ (авахад хамгийн бага ask), дараа нь цаг (эрт ирсэн нь түрүүлнэ). Зах зээлийн захиалга эсрэг талын түвшнүүдийг дарааллаар нь идэнэ; "
      + "хязгаартай захиалга таны үнээс муугүйг л авч, үлдэгдэл нь дэвтэрт хүлээнэ.</p><p><b>Зөрүү</b> = ask − bid; <b>гулсалт</b> = ±(биелсэн дундаж − дунд үнэ) / дунд үнэ·10<sup>4</sup> bp; "
      + "<b>VWAP</b> = Σ(үнэ·тоо) / Σтоо. Шимтгэл 0.1 %. Нийт ашиг = мөнгө + байрлал·дунд үнэ = бодит + бодит бус − шимтгэл.</p>",
    steps: ["«Арилжаа эхлүүлэх» дарж дэвтэр, үнэ хэрхэн хөдлөхийг ажиглана.", "Зах зээлийн захиалга илгээж гулсалтыг хэмжинэ (тоог 500 болгож давтана).",
      "Хязгаартай захиалгыг дунд үнээс доош тавьж биелэхийг хүлээнэ.", "V-г харуулж, үнэ мэдээний дараа V-г хэрхэн дагахыг ажиглана.",
      "Байрлалаа хааж бодит ашгаа тооцно.", "600 тикийн төгсгөлд ашиг, VWAP-аас зөрүүг дүгнэнэ."],
    params: [{ k: "side", n: "Тал", opts: [["buy", "Авах"], ["sell", "Зарах"]], v: "buy" }, { k: "type", n: "Төрөл", opts: [["mkt", "Зах зээлийн"], ["lim", "Хязгаартай"]], v: "mkt" },
      { k: "qty", n: "Тоо", u: "ш", min: 10, max: 500, step: 10, v: 100 }, { k: "lim", n: "Хязгаарын үнэ (дунд үнээс)", u: "₮", min: -100, max: 100, step: 5, v: -10 },
      { k: "speed", n: "Хурд", u: "×", min: 1, max: 10, step: 1, v: 3 }, { k: "showV", n: "Суурь үнэ цэнэ V-г харуулах", bool: true, v: false }],
    actions: [{ k: "send", n: "Захиалга илгээх", icon: "check", pri: true }, { k: "cancel", n: "Миний захиалгыг цуцлах", icon: "x" },
      { k: "run", n: "Арилжаа эхлүүлэх", icon: "play" }, { k: "new", n: "Шинэ өдөр", icon: "shuffle" }],
    chart: { x: "Тик", y: "Үнэ, ₮", type: "line", xr: [0, SK.N], series: [{ n: "Дунд үнэ", c: C.blue }, { n: "Суурь үнэ цэнэ V", c: "#16a34a" }] },
    cols: ["Тик", "Тал", "Төрөл", "Тоо", "Үнэ, ₮", "Биелсэн", "Дундаж, ₮", "Гулсалт, bp"],
    view: B.stage(15, 6.6, { h: 5.2 }),
    reset() { fresh(seed0()); },
    onParam(k) { if (k === "showV") { if (X.p.showV) X.step(3); brd.dirty(); chart(); } },
    onAction(k) {
      if (k === "send") {
        if (E.t >= SK.N) { X.note("Арилжааны өдөр дууссан — «Шинэ өдөр»"); return; } if (st.ord.length >= SK.MAXO) { X.note(`Нэг өдөрт ${SK.MAXO}-аас олон захиалга өгөхгүй`); return; }
        const s = X.p.side === "sell" ? 1 : 0, lim = X.p.type === "lim" ? 1 : 0, px = lim ? Math.max(1, Math.round(skMid(E)) + Math.round(X.p.lim / SK.TK)) : 0, o = [E.t, s, lim, X.p.qty, px];
        st.ord.push(o); skUser(E, o); const g = E.log[E.log.length - 1]; X.step(lim ? 2 : 1); if (E.pos === 0 && E.exQ) X.step(4);
        X.row([E.t, s ? "Зарах" : "Авах", lim ? "Хязг." : "Зах", o[3], lim ? px * SK.TK : "—", g[5], g[5] ? +(g[6] * SK.TK).toFixed(1) : "—", g[5] ? +g[7].toFixed(1) : "—"]);
        X.note(g[5] ? `Биелсэн ${g[5]} ш, дундаж ${pf(g[6] * SK.TK)}${g[8] ? `; ${g[8]} ш эсрэг тал хоосон тул цуцлагдав` : ""}` : lim ? "Хязгаартай захиалга дэвтэрт хүлээж байна"
          : "Эсрэг тал хоосон — захиалга цуцлагдав"); draw(false);
      } else if (k === "cancel") {
        if (E.t >= SK.N || st.ord.length >= SK.MAXO) { X.note("Цуцлах боломжгүй"); return; } const o = [E.t, 0, 2, 0, 0]; st.ord.push(o); skUser(E, o);
        X.note(`${E.log[E.log.length - 1][2]} хүлээгдэж буй захиалга цуцлагдав`); draw(false);
      } else if (k === "run") { if (E.t >= SK.N) { X.note("Өдөр дууссан — «Шинэ өдөр»"); return; } st.run = !st.run; X.step(0); btn(); }
      else if (k === "new") fresh(seed0());
    },
    tick(dt) {
      if (!st.run) return; acc += dt * 10 * clamp(+X.p.speed || 1, 1, 10); let n = 0;
      while (acc >= 1 && E.t < SK.N) { acc -= 1; skTick(E); n++; } if (n) st.t = E.t;
      gt += dt; if (n && gt > 0.2) { gt = 0; draw(false); }
      if (E.t >= SK.N) { st.run = false; acc = 0; draw(false); btn(); X.step(5); }
    },
    read() {
      const b = E.B[0]?.p, a = E.A[0]?.p, sp = b && a ? (a - b) * SK.TK : NaN;
      return [["Bid / ask", `${b ? nfi(b * SK.TK) : "—"} / ${a ? nfi(a * SK.TK) : "—"}`, "₮"], ["Зөрүү", Number.isFinite(sp) ? `${nfi(sp)} ₮ (${nf(sp / Pm() * 1e4, 0)} bp)` : "—"],
        ["Байрлал", nfi(E.pos), "ш"], ["Дундаж өртөг", E.pos ? pf(E.avg) : "—"], ["Бодит ашиг", money(E.real - E.fee)], ["Бодит бус ашиг", money(E.pos * (Pm() - E.avg))],
        ["VWAP-аас зөрүү", nf(vbp(), 1), "bp"], ["Гулсалт (дундаж)", nf(sbp(), 1), "bp"]];
    },
    busy: () => st.run,
    snap: () => ({ seed: st.seed, t: st.t, run: st.run, ord: st.ord.map((o) => o.slice()) }),
    load(s) {
      const o0 = JSON.stringify(st.ord), t0 = E.t, sd0 = st.seed; keep(st, s);
      st.seed = clamp(Math.floor(fin(+st.seed, 1)), 1, 4294967295); st.t = clamp(Math.round(fin(+st.t)), 0, SK.N); st.ord = skOrd(st.ord, st.t); st.run = !!st.run && st.t < SK.N;
      const n0 = JSON.parse(o0).length, same = st.seed === sd0 && JSON.stringify(st.ord.slice(0, n0)) === o0 && st.ord.slice(n0).every((q) => q[0] >= t0) && st.t >= t0;
      if (same && st.t === t0 && st.ord.length === n0) { btn(); return; }
      if (same) skRun(E, st.ord, n0, st.t); else { E = skNew(st.seed); skRun(E, st.ord, 0, st.t); }
      acc = 0; K.settle(); draw(true); btn();
    },
  };
};
M.stock.model = { SK, V: skV, news: skNews, fresh: skNew, tick: skTick, user: skUser, run: skRun, mid: skMid, ord: skOrd };

/* ======================= dash — санхүүгийн тайлангийн самбар [Ш] =======================
   Зохиомол үйлдвэрлэлийн компани: 3 жил × 12 сар × 3 нэгж (сая ₮). Нэгжийн орлого = суурь·1.012^сар·улирлын хэлбэлзэл; нийт ашгийн маржин 34 / 28 / 40 %.
   Авлага = сарын орлого·12·DSO/365, нөөц = сарын өртөг·12·DIO/365, өглөг = сарын өртөг·12·DPO/365 (DSO 45, DIO 60, DPO 40 хоног). Мөнгө — урсгалын тэнцүүлэгч:
   20 сая ₮-өөс доош орвол богино зээл (эргэлтийн шугам) авч, 70-аас давбал богино зээлээ төлөөд үлдэгдлийг ногдол ашгаар тараана.
   seed дөрвөн далд асуудлын НЭГИЙГ 3-р жилд суулгана: ar — DSO 45 → 80; inv — DIO 60 → 110;
   mgn — нэг нэгжийн нийт ашгийн маржин −11 нэгж хувь; fin — 360 сая ₮-ийн үндсэн хөрөнгийг богино зээлээр санхүүжүүлнэ. Үүсгэсний дараа «шинж тэмдэг» нь
   зөвхөн өөрийн асуудалд ялгарч байгааг шалгаж, үгүй бол дараагийн хувилбарыг (≤ 20) авна. Сарын эргэцийг ×12-оор жилчилж, дундаж үлдэгдлийг ашиглана. */
const DS = { U: ["Нэгж А", "Нэгж Б", "Нэгж В"], R0: [60, 45, 30], GM: [0.34, 0.28, 0.4], DX: [["ar", "Авлага удааширсан"], ["inv", "Нөөц овоорсон"],
  ["mgn", "Нэг нэгжийн маржин шахагдсан"], ["fin", "Богино зээлээр урт хөрөнгө санхүүжүүлсэн"]] };
function dsGen(seed, k) {
  const R = rx(hash(seed, "dash", k)), pr = DS.DX[rx(hash(seed, "prob"))() * 4 | 0][0], uu = R.int(0, 2), M = [], ramp = (m, n) => clamp((m - 23) / n, 0, 1);
  let ar = 200, inv = 178, ap = 118, ppe = 600, cash = 60, std = 40, ltd = 300, eq = 580;
  M.O = { ar, inv, ap, ppe, cash, std, ltd, eq }; // нээлтийн баланс — эхний сарын өөрчлөлт, дундаж үлдэгдэлд
  for (let m = 0; m < 36; m++) {
    const se = 1 + 0.08 * Math.sin(2 * Math.PI * (m + 2) / 12), ru = DS.R0.map((r) => r * 1.012 ** m * se * (1 + 0.03 * R.g()));
    const gu = DS.GM.map((g, u) => g + 0.008 * R.g() - (pr === "mgn" && u === uu ? 0.11 * ramp(m, 6) : 0)), cu = ru.map((r, u) => r * (1 - gu[u]));
    const rev = sum(ru), cogs = sum(cu), opex = 0.16 * rev + 6, dep = ppe * 0.1 / 12, it = std * 0.14 / 12 + ltd * 0.1 / 12, ebt = rev - cogs - opex - dep - it, tax = 0.1 * Math.max(0, ebt), ni = ebt - tax;
    const dso = 45 + 2 * R.g() + (pr === "ar" ? 35 * ramp(m, 8) : 0), dio = 60 + 3 * R.g() + (pr === "inv" ? 50 * ramp(m, 8) : 0), dpo = 40 + 2 * R.g();
    const ar1 = rev * 12 * dso / 365, inv1 = cogs * 12 * dio / 365, ap1 = cogs * 12 * dpo / 365, big = pr === "fin" && m >= 24 && m <= 26 ? 120 : 0, capex = dep * 1.1 + big;
    const cfo = ni + dep - (ar1 - ar) - (inv1 - inv) + (ap1 - ap); let c = cash + cfo - capex - 2 + big, s = std + big; // big — урт хөрөнгийг богино зээлээр
    if (c < 20) { s += 20 - c; c = 20; } else if (c > 70 && s > (pr === "fin" && m >= 24 ? 400 : 0)) { const p = Math.min(c - 70, s); s -= p; c -= p; }
    const div = Math.max(0, c - 70); c -= div; // илүүдэл мөнгийг ногдол ашгаар тараана
    ar = ar1; inv = inv1; ap = ap1; ppe += capex - dep; cash = c; std = s; ltd -= 2; eq += ni - div;
    M.push({ m, ru, cu, rev, cogs, opex, dep, it, tax, ni, ebt, cfo, capex, ar, inv, ap, ppe, cash, std, ltd, eq, dso, dio, dpo });
  }
  return { pr, uu, M };
}
// нэгтгэл: months[] (дундаж үлдэгдэл, урсгалын нийлбэр), u = −1 — компани; эргэцийг жилчилнэ (сарын тоогоор)
function dsAgg(M, ms, u) {
  const L = ms.map((m) => M[m]), P = ms.map((m) => (m > 0 ? M[m - 1] : M.O || M[0])), k = 12 / ms.length, f = (g) => sum(L.map(g)), av = (g) => (mean(L.map(g)) + mean(P.map(g))) / 2;
  const rev = u < 0 ? f((q) => q.rev) : f((q) => q.ru[u]), cogs = u < 0 ? f((q) => q.cogs) : f((q) => q.cu[u]), sh = u < 0 ? 1 : rev / Math.max(1e-9, f((q) => q.rev));
  const ni = f((q) => q.ni) * sh, opex = f((q) => q.opex) * sh, it = f((q) => q.it), ebit = f((q) => q.ebt + q.it), cfo = f((q) => q.cfo) * sh;
  const ta = av((q) => q.cash + q.ar + q.inv + q.ppe) * sh, eq = av((q) => q.eq) * sh, Lq = L[L.length - 1];
  const ca = Lq.cash + Lq.ar + Lq.inv, cl = Lq.ap + Lq.std, dso = av((q) => q.ar) / Math.max(1e-9, f((q) => q.rev) * k) * 365;
  const dio = av((q) => q.inv) / Math.max(1e-9, f((q) => q.cogs) * k) * 365, dpo = av((q) => q.ap) / Math.max(1e-9, f((q) => q.cogs) * k) * 365;
  const nm = rev > 0 ? ni / rev : 0, tu = ta > 0 ? rev * k / ta : 0, lev = eq > 0 ? ta / eq : 0;
  return { rev, cogs, ni, opex, cfo, gm: rev > 0 ? 1 - cogs / rev : 0, nm, tu, lev, roa: nm * tu, roe: nm * tu * lev, cr: cl > 0 ? ca / cl : 0, qr: cl > 0 ? (ca - Lq.inv) / cl : 0,
    de: Lq.eq > 0 ? (Lq.std + Lq.ltd) / Lq.eq : 0, ic: it > 0 ? ebit / it : 0, dso, dio, dpo, ccc: dso + dio - dpo, cn: ni > 0 ? cfo / ni : 0, ppe: Lq.ppe, std: Lq.std,
    dep: f((q) => q.dep) * sh, dAR: (Lq.ar - P[0].ar) * sh, dINV: (Lq.inv - P[0].inv) * sh, dAP: (Lq.ap - P[0].ap) * sh, capex: f((q) => q.capex) * sh };
}
const dsYr = (y) => Array.from({ length: 12 }, (_, i) => y * 12 + i);
// шинж тэмдэг: асуудал бүрийн «ялгарах» шалгуур — бусад гурав нь давхцахгүй байх ёстой
function dsSig(M) {
  const a = dsAgg(M, dsYr(0), -1), c = dsAgg(M, dsYr(2), -1), gu = [0, 1, 2].map((u) => dsAgg(M, dsYr(0), u).gm - dsAgg(M, dsYr(2), u).gm);
  return { ar: c.dso - a.dso >= 20, inv: c.dio - a.dio >= 25, mgn: Math.max(...gu) >= 0.06, fin: c.cr < 1.1 && c.ppe > 1.35 * a.ppe };
}
function dsMake(seed) {
  for (let k = 0; k < 20; k++) { const D = dsGen(seed, k), S = dsSig(D.M); if (S[D.pr] && DS.DX.every(([x]) => x === D.pr || !S[x])) return D; }
  return dsGen(seed, 0);
}

M.dash = (X, K, B) => {
  const st = { seed: seed0(), ok: [], tries: 0, done: 0 }; let D = dsMake(st.seed), sk = st.seed;
  const unit = () => (X.p.unit === "all" ? -1 : clamp(+X.p.unit || 0, 0, 2)), yr = () => clamp(+X.p.year || 3, 1, 3) - 1;
  const A = () => dsAgg(D.M, dsYr(yr()), unit()), A0 = () => (yr() ? dsAgg(D.M, dsYr(yr() - 1), unit()) : null);
  const fx = (v, d = 2) => `${nf(v, d)}×`, dd = (v) => `${nf(v, 0)} хоног`;
  // 3D: том самбар (6 хавтан) + жижиг тайз: үйлдвэр, нөөцийн тавиур (DIO), авлагын хавтас (DSO)
  const Y0 = 0.12; K.put(K.plate(15.6, 6.8, "#d5dce6")); K.put(B.factory({ c: "#0f766e" }), -6.1, Y0, 2.1, 0.3);
  const pal = Array.from({ length: 8 }, (_, i) => K.put(B.pallet({ load: 1 }), -4.2 + (i % 4) * 1.2, Y0, 1.6 + Math.floor(i / 4) * 1.05));
  const docs = K.inst(K.boxGeo(), 14, { r: 0.6 }); for (let i = 0; i < 14; i++) docs.color(i, i % 2 ? "#fde68a" : "#fef3c7");
  const lInv = K.label("Нөөц", [-2.4, 1.0, 2.2], { wide: true }), lAr = K.label("Авлага", [5.2, 1.4, 2.0], { wide: true });
  const BD = B.dash({ w: 13.4, h: 5.4, at: [0, 0, -2.5], y: 0.7, cols: 3, rows: 2, title: "Санхүүгийн самбар" });
  const tile = (c, r, cw, t) => BD.tile(c, r, cw, 1, null, t), TL = [tile(0, 0, 1, "Төлбөрийн чадвар"), tile(1, 0, 1, "ROE"), tile(2, 0, 1, "Мөнгө хөрвөх мөчлөг"),
    tile(0, 1, 1, "Цэвэр ашиг → үйл ажиллагааны мөнгө"), tile(1, 1, 1, "Дюпоны мод"), tile(2, 1, 1, "")];
  const light = (bad, warn) => (bad ? "err" : warn ? "warn" : "ok");
  function tiles() {
    const a = A(), p = A0(), Y = yr() + 1, un = unit() < 0 ? "компани" : DS.U[unit()];
    TL[0].set((c, x, y, w, h) => B.draw.kpi(c, x, y, w, h, { n: `Эргэлтийн харьцаа (${Y}-р жил)`, v: fx(a.cr), d: p ? a.cr - p.cr : undefined, df: p ? `өмнөх жил ${fx(p.cr)}` : "",
      light: light(a.cr < 1, a.cr < 1.4), spark: [0, 1, 2].map((q) => dsAgg(D.M, dsYr(q), -1).cr) }));
    TL[1].set((c, x, y, w, h) => B.draw.kpi(c, x, y, w, h, { n: `ROE — ${un}`, v: P1(a.roe), d: p ? (a.roe - p.roe) * 100 : undefined, df: p ? `өмнөх жил ${P1(p.roe)}` : "",
      light: light(a.roe < 0, a.roe < 0.08), spark: [0, 1, 2].map((q) => dsAgg(D.M, dsYr(q), unit()).roe) }));
    TL[2].set((c, x, y, w, h) => B.draw.kpi(c, x, y, w, h, { n: `DSO ${nf(a.dso, 0)} + DIO ${nf(a.dio, 0)} − DPO ${nf(a.dpo, 0)}`, v: dd(a.ccc), d: p ? a.ccc - p.ccc : undefined, up: false,
      df: p ? `өмнөх жил ${dd(p.ccc)}` : "", light: light(a.ccc > 110, a.ccc > 80), spark: [0, 1, 2].map((q) => dsAgg(D.M, dsYr(q), -1).ccc) }));
    TL[3].set((c, x, y, w, h) => B.draw.waterfall(c, x, y, w, h, [["Цэвэр ашиг", a.ni, "t"], ["Элэгдэл", a.dep], ["Авлага", -a.dAR], ["Нөөц", -a.dINV], ["Өглөг", a.dAP],
      ["CFO", a.cfo, "t"], ["Хөрөнгө", -a.capex]], { s: 18, fmt: (v) => nf(v, 0) }));
    TL[4].set((c, x, y, w, h) => {
      const bx = (bx0, by, bw, n, v, col) => { rr(c, bx0, by, bw, 64, 10); c.fillStyle = col; c.fill(); tx(c, n, bx0 + bw / 2, by + 20, { s: 19, w: 700, c: "#ffffff", a: "center", max: bw - 8 });
        tx(c, v, bx0 + bw / 2, by + 46, { s: 24, w: 800, c: "#ffffff", a: "center", max: bw - 8 }); };
      const bw = (w - 40) / 3; bx(x + w / 2 - bw / 2, y + 6, bw, "ROE", P1(a.roe), HD); c.strokeStyle = "#94a3b8"; c.lineWidth = 3;
      [0, 1, 2].forEach((i) => { c.beginPath(); c.moveTo(x + w / 2, y + 70); c.lineTo(x + 10 + i * (bw + 10) + bw / 2, y + h - 74); c.stroke(); });
      [["Цэвэр маржин", P1(a.nm), "#0f766e"], ["Активын эргэц", fx(a.tu), "#7c3aed"], ["Хөшүүрэг", fx(a.lev), "#b45309"]].forEach(([n, v, col], i) => bx(x + 10 + i * (bw + 10), y + h - 70, bw, n, v, col));
    });
    const rp = X.p.report;
    if (rp === "trend") TL[5].set((c, x, y, w, h) => B.draw.lines(c, x, y, w, h, DS.U.map((n, u) => ({ n, v: D.M.map((q) => (1 - q.cu[u] / q.ru[u]) * 100), c: PAL[u] })),
      { s: 18, xr: [0, 35], xl: "сар", yr: [10, 50] }), "Нэгжийн нийт ашгийн маржин, %");
    else if (rp === "cash") TL[5].set((c, x, y, w, h) => B.draw.cols(c, x, y, w, h, { labels: ["1-р жил", "2-р жил", "3-р жил"], series: [{ n: "Цэвэр ашиг",
      v: [0, 1, 2].map((q) => dsAgg(D.M, dsYr(q), unit()).ni), c: "#0f766e" }, { n: "CFO", v: [0, 1, 2].map((q) => dsAgg(D.M, dsYr(q), unit()).cfo), c: C.blue }] }, { s: 18 }), "Ашиг ба мөнгөн урсгал");
    else if (rp === "dupont") TL[5].set((c, x, y, w, h) => B.draw.tablex(c, x, y, w, h, { cols: ["", "1-р", "2-р", "3-р"], rows: [["Маржин", ...[0, 1, 2].map((q) => P1(dsAgg(D.M, dsYr(q), unit()).nm))],
      ["Эргэц", ...[0, 1, 2].map((q) => fx(dsAgg(D.M, dsYr(q), unit()).tu))], ["Хөшүүрэг", ...[0, 1, 2].map((q) => fx(dsAgg(D.M, dsYr(q), unit()).lev))],
      ["ROE", ...[0, 1, 2].map((q) => P1(dsAgg(D.M, dsYr(q), unit()).roe))]] }, { rh: 40 }), "Дюпон жилээр");
    else TL[5].set((c, x, y, w, h) => B.draw.tablex(c, x, y, w, h, { cols: ["Харьцаа", "1-р", "2-р", "3-р"], rows: [["Түргэн харьцаа", ...[0, 1, 2].map((q) => fx(dsAgg(D.M, dsYr(q), -1).qr))],
      ["Өр / өөрийн хөр.", ...[0, 1, 2].map((q) => fx(dsAgg(D.M, dsYr(q), -1).de))], ["Хүү нөхөх", ...[0, 1, 2].map((q) => fx(dsAgg(D.M, dsYr(q), -1).ic, 1))],
      ["Нийт маржин", ...[0, 1, 2].map((q) => P1(dsAgg(D.M, dsYr(q), unit()).gm))], ["CFO / ашиг", ...[0, 1, 2].map((q) => fx(dsAgg(D.M, dsYr(q), unit()).cn))]] }, { rh: 36 }),
      "Харьцаанууд жилээр");
  }
  function chart() {
    const mo = X.p.level === "month", per = mo ? D.M.map((_, m) => [m]) : [0, 1, 2].map(dsYr), xs = (i) => (mo ? i + 1 : (i + 1) * 12 - 5.5), u = unit(), rp = X.p.report;
    const ag = per.map((ms) => dsAgg(D.M, ms, u)), S = rp === "trend" ? DS.U.map((n, k) => [n, per.map((ms) => dsAgg(D.M, ms, k).gm * 100), PAL[k]])
      : rp === "cash" ? [["Цэвэр ашиг", ag.map((a) => a.ni), "#0f766e"], ["CFO", ag.map((a) => a.cfo), C.blue]]
      : rp === "dupont" ? [["ROE, %", ag.map((a) => a.roe * 100), HD], ["ROA, %", ag.map((a) => a.roa * 100), "#7c3aed"], ["Цэвэр маржин, %", ag.map((a) => a.nm * 100), "#0f766e"]]
      : [["DSO", ag.map((a) => a.dso), "#b45309"], ["DIO", ag.map((a) => a.dio), "#7c3aed"], ["DPO", ag.map((a) => a.dpo), "#0f766e"]];
    X.chartCfg({ x: mo ? "Сар (1–36)" : "Жил (сарын тэнхлэгээр)", y: rp === "trend" ? "Нийт ашгийн маржин, %" : rp === "cash" ? "сая ₮" : rp === "dupont" ? "%" : "хоног",
      type: "both", xr: [1, 36], series: S.map(([n, , c]) => ({ n, c })) });
    S.forEach((s, i) => X.plotSet(i, s[1].map((v, k) => [xs(k), v])));
  }
  function scene() {
    const a = dsAgg(D.M, dsYr(yr()), -1), np = clamp(Math.round(a.dio / 15), 1, 8), nd = clamp(Math.round(a.dso / 7), 1, 14);
    pal.forEach((p, i) => { p.g.visible = i < np; }); for (let i = 0; i < 14; i++) { if (i < nd) docs.set(i, 5.2, Y0 + i * 0.09, 1.9, 1.1, 0.08, 0.8, 0.1 * ((i * 7) % 5 - 2)); else docs.hide(i); }
    lInv.set(`Нөөц ${nf(a.dio, 0)} хоног`); lAr.set(`Авлага ${nf(a.dso, 0)} хоног`);
  }
  function ui() {
    const a = A(), un = unit() < 0 ? "Компани" : DS.U[unit()];
    K.ui(tb(`${un}, ${yr() + 1}-р жил (сая ₮)`, [tr("Орлого", nf(a.rev, 0)), tr("Нийт ашгийн маржин", P1(a.gm)), tr("Цэвэр ашиг", nf(a.ni, 0)), tr("Үйл ажиллагааны мөнгөн урсгал", nf(a.cfo, 0)),
      tr("ROA", P1(a.roa)), tr("Өр / өөрийн хөрөнгө (компани)", fx(a.de)), tr("Хүү нөхөх (компани)", fx(a.ic, 1))])
      + (unit() >= 0 ? `<p style="margin:4px 0 0;font-size:.9em">Баланс нэгжээр хуваагдахгүй: актив, өөрийн хөрөнгийг орлогын хувиар хуваарилав.</p>` : ""));
  }
  function show() { if (sk !== st.seed) { sk = st.seed; D = dsMake(st.seed); } tiles(); chart(); scene(); ui(); BD.dirty(); }
  function evidence() {
    const a = dsAgg(D.M, dsYr(0), -1), c = dsAgg(D.M, dsYr(2), -1), u = D.uu, g0 = dsAgg(D.M, dsYr(0), u).gm, g2 = dsAgg(D.M, dsYr(2), u).gm;
    return { ar: `DSO ${nf(a.dso, 0)} → ${nf(c.dso, 0)} хоног: борлуулалт ашигтай хэвээр ч мөнгө нь авлагад гацаж CFO / ашиг ${nf(a.cn, 2)} → ${nf(c.cn, 2)} болов`,
      inv: `DIO ${nf(a.dio, 0)} → ${nf(c.dio, 0)} хоног: үйлдвэрлэл борлуулалтаас давж нөөц овоорсон, CFO / ашиг ${nf(a.cn, 2)} → ${nf(c.cn, 2)}`,
      mgn: `${DS.U[u]}-ийн нийт ашгийн маржин ${P1(g0)} → ${P1(g2)}; компанийн дундаж ${P1(a.gm)} → ${P1(c.gm)} тул нийлбэр дүнд бүдгэрсэн`,
      fin: `үндсэн хөрөнгө ${nf(a.ppe, 0)} → ${nf(c.ppe, 0)} сая ₮ өссөн ч богино зээл ${nf(c.std, 0)} болж, эргэлтийн харьцаа ${fx(a.cr)} → ${fx(c.cr)} болж 1-д ойртов` }[D.pr];
  }
  return {
    title: "Санхүүгийн тайлангийн самбар: далд асуудлыг оношлох",
    goal: "Гурван жилийн тайлангаас харьцаа, Дюпоны задаргаа, мөнгөн урсгалын самбар угсарч, <b>ашигтай хэрнээ мөнгө муудсан</b> далд шалтгааныг дөрвөн оношоос сонгоно.",
    kit: ["6 хавтантай санхүүгийн самбар", "Үйлдвэр, нөөцийн тавиур, авлагын хавтас", "36 сарын график"],
    theory: "<p><b>Төлбөрийн чадвар:</b> эргэлтийн харьцаа = эргэлтийн хөрөнгө / богино өр; түргэн = (эргэлтийн − нөөц) / богино өр. <b>Хөшүүрэг:</b> өр / өөрийн хөрөнгө, "
      + "хүү нөхөх = EBIT / хүү.</p><p><b>Дюпон:</b> ROE = цэвэр маржин × активын эргэц × хөшүүрэг (актив / өөрийн хөрөнгө). Эргэцийг сарын өгөгдлөөс ×12-оор жилчилж, "
      + "үлдэгдлийг (эхлэл + төгсгөл) / 2 дундажаар авна.</p><p><b>Эргэлтийн мөчлөг:</b> DSO = авлага / орлого·365, DIO = нөөц / өртөг·365, DPO = өглөг / өртөг·365; "
      + "<b>мөнгө хөрвөх мөчлөг = DSO + DIO − DPO</b>.</p><p><b>Мөнгөн урсгал:</b> CFO = цэвэр ашиг + элэгдэл − Δавлага − Δнөөц + Δөглөг. CFO / цэвэр ашиг 1-ээс доош "
      + "удаан байвал ашиг мөнгө болж хувирахгүй байна гэсэн үг.</p>",
    steps: ["Тайлангийн төрөл, жилийг сольж самбарын хавтангуудыг уншина.", "Мөнгө хөрвөх мөчлөг ба CFO / ашгийг жил хооронд харьцуулна.",
      "Нэгжээр шүүж нэгж бүрийн маржиныг харна.", "Түвшинг «сар» болгож өөрчлөлт хэзээ эхэлснийг тогтооно.", "Оношоо сонгож «Шалгах» дарна.", "«Дараагийн компани» дарж өөр компанийг оношилно."],
    params: [{ k: "report", n: "Тайлан", opts: [["ratio", "Харьцаа"], ["dupont", "Дюпон"], ["cash", "Мөнгөн гүйлгээ"], ["trend", "Чиг хандлага"]], v: "ratio" },
      { k: "year", n: "Жил", min: 1, max: 3, step: 1, v: 3 }, { k: "unit", n: "Нэгж", opts: [["all", "Бүх нэгж"], ...DS.U.map((n, i) => [String(i), n])], v: "all" },
      { k: "level", n: "Түвшин", opts: [["year", "Жил"], ["month", "Сар"]], v: "year" }, { k: "diag", n: "Онош", opts: DS.DX, v: "ar" }],
    actions: [{ k: "check", n: "Шалгах", icon: "check", pri: true }, { k: "next", n: "Дараагийн компани", icon: "play" }],
    chart: { x: "Жил", y: "хоног", type: "both", xr: [1, 36], series: [{ n: "DSO" }] },
    cols: ["Компани", "Онош", "Зөв эсэх", "Оролдлого"],
    view: B.stage(15.6, 6.8, { h: 6 }),
    reset() { st.seed = seed0(); st.ok = []; st.tries = 0; st.done = 0; X.result(null); show(); },
    onParam(k) { if (k === "diag") return; X.step(0); if (k === "year") X.step(1); if (k === "unit") X.step(2); if (k === "level" && X.p.level === "month") X.step(3); show(); },
    onAction(k) {
      if (k === "check") {
        if (st.done) { X.note("Энэ компанийг оношилсон — «Дараагийн компани»"); return; } st.tries++; const ok = X.p.diag === D.pr, nm = DS.DX.find((q) => q[0] === X.p.diag)?.[1] || "";
        X.row([st.ok.length + 1, nm, ok ? "зөв" : "буруу", st.tries]); X.step(4);
        if (ok) { st.done = 1; X.result(`<b>Зөв: ${esc(nm)}.</b> ${st.tries} оролдлогоор.<br><b>Нотолгоо:</b> ${esc(evidence())}.<br>Ашиг ба мөнгө хоёрын зөрүүг CFO / цэвэр ашиг, `
          + `мөнгө хөрвөх мөчлөг, эргэлтийн харьцаа гурав хамтдаа ялгаж харуулсан.`); }
        else X.result(`<b>Буруу.</b> ${esc(nm)}-ийн шинж тэмдэг (жишээ нь ${X.p.diag === "ar" ? "DSO-ийн өсөлт" : X.p.diag === "inv" ? "DIO-ийн өсөлт" : X.p.diag === "mgn" ? "нэгжийн маржины уналт"
          : "эргэлтийн харьцаа 1 орчим хүртэл унасан"}) 1 ба 3-р жилийн хооронд тод алга. Мөчлөгийн хавтан, нэгжийн маржин, эргэлтийн харьцааг жил бүрээр харьцуулна уу.`);
      } else if (k === "next") { st.ok.push(st.done); if (st.ok.length > 20) st.ok.shift(); st.seed = seed0(); st.tries = 0; st.done = 0; X.result(null); X.step(5); show(); }
    },
    read() {
      const a = A();
      return [["Компани", `№ ${st.ok.length + 1}`], ["Эргэлтийн харьцаа", fx(a.cr)], ["ROE", P1(a.roe)], ["Мөнгө хөрвөх мөчлөг", nf(a.ccc, 0), "хоног"], ["CFO / цэвэр ашиг", fx(a.cn)],
        ["Оношилсон", `${sum(st.ok) + st.done} / ${st.ok.length + 1}`], ["Оролдлого", String(st.tries)]];
    },
    busy: () => false,
    snap: () => ({ seed: st.seed, ok: st.ok.slice(), tries: st.tries, done: st.done }),
    load(s) {
      keep(st, s); st.seed = clamp(Math.floor(fin(+st.seed, 1)), 1, 4294967295); st.ok = (Array.isArray(st.ok) ? st.ok : []).slice(-20).map((v) => (+v ? 1 : 0));
      st.tries = clamp(Math.round(fin(+st.tries)), 0, 999); st.done = st.done ? 1 : 0; K.settle(); show();
    },
  };
};
M.dash.model = { DS, gen: dsGen, agg: dsAgg, sig: dsSig, make: dsMake, yr: dsYr };

/* ======================= score — зээлийн онооны карт [Ш] =======================
   600 өргөдөл (сургалтын зохиомол өгөгдөл): нас, орлого (сая ₮/сар), ажилласан жил, өр / орлого, өмнөх хугацаа хэтрэлт 0–3+, зээлийн хэмжээ (сая ₮), барьцаа.
   Далд логит z = Σ β·x + N(0, 0.5²); сул гишүүнийг муугийн хувь 13–17 % болохоор тааруулна (бодит 12–18 %, үгүй бол дахин үүсгэнэ). Орлого муу зээлдэгчид илүү дутуу
   (4 % + 6 %), гажуу утга: орлого ×8–15 (0.6 %), өр / орлого 2–5 (0.5 %). 70 / 30 хуваалт. Бүлэг — ТЭНЦҮҮ ӨРГӨНТЭЙ (сургалтын хүрээнд min…max; тайрвал 1–99 %) тул
   гажуу утга бүлгийг эвддэг; хэтрэлт ба барьцаа ангиллаараа. WoE = ln(((сайн + 0.5)/G)/((муу + 0.5)/B)), IV = Σ(%сайн − %муу)·WoE. IV ≥ босготой шинжийн WoE-оор
   логит (ridge 0.01 — төгс тусгаарлалтад ч төгсгөлөг). Оноо = 600 + 20/ln2·(ln odds(сайн) − ln 30): 30 : 1 магадлалд 600, 20 оноо тутам odds хоёр дахина.
   Ашиг (ТЕСТ дээр, бодит үр дүнгээр): батлагдсан сайн зээл +15 %·дүн, муу −60 %·дүн (LGD). Ашиг–cutoff-ийг 450…650 бүх 5-ын алхмаар тооцно. */
const SC = { N: 600, F: ["Нас", "Орлого", "Ажилласан жил", "Өр / орлого", "Өмнөх хэтрэлт", "Зээлийн хэмжээ", "Барьцаа"], CAT: [0, 0, 0, 0, 1, 0, 1],
  MAR: 0.15, LGD: 0.6, PDO: 20, A0: 600, O0: 30, RG: 0.01, LO: 450, HI: 650 };
SC.FAC = SC.PDO / Math.log(2); SC.OFF = SC.A0 - SC.FAC * Math.log(SC.O0);
const scSig = (z) => 1 / (1 + Math.exp(-z));
function scGen(seed) {
  let D = null;
  for (let k = 0; k < 30; k++) {
    const R = rx(hash(seed, "sc", k)), X = [], Z = [], tg = 0.13 + 0.04 * R();
    for (let i = 0; i < SC.N; i++) {
      const age = clamp(Math.round(R.norm(38, 10)), 21, 65), inc = R.logn(1.8 * (1 + 0.012 * (age - 38)), 0.5), ten = Math.min(age - 18, Math.round(R.exp(2 + 0.2 * (age - 21))));
      const dti = clamp(R.logn(0.3, 0.5), 0.02, 1.2), u = R(), del = u < 0.6 ? 0 : u < 0.82 ? 1 : u < 0.93 ? 2 : 3, amt = R.logn(6 * Math.sqrt(inc / 1.8), 0.6), col = R() < 0.4 ? 1 : 0;
      X.push([age, inc, ten, dti, del, amt, col]);
      Z.push(-0.04 * (age - 38) - 1.0 * Math.log(inc / 1.8) - 0.08 * ten + 4.5 * (dti - 0.3) + 0.9 * del - 1.0 * col + 0.4 * Math.log(amt / 6) + R.norm(0, 0.5));
    }
    let lo = -8, hi = 4; for (let it = 0; it < 40; it++) { const a = (lo + hi) / 2; if (mean(Z.map((z) => scSig(a + z))) > tg) hi = a; else lo = a; }
    const Y = Z.map((z) => (R() < scSig(lo + z) ? 1 : 0)), br = mean(Y);
    X.forEach((r, i) => { if (R() < 0.006) r[1] *= 8 + 7 * R(); if (R() < 0.005) r[3] = 2 + 3 * R(); if (R() < 0.04 + 0.06 * Y[i]) r[1] = NaN; if (R() < 0.04) r[2] = NaN; });
    const [tr, te] = st.split(SC.N, 0.7, R.fork("split"));
    D = { X, Y, br, tr, te, k }; if (br >= 0.12 && br <= 0.18) break;
  }
  return D;
}
// o = {miss: "drop" | "med", out: 0 | 1, nb: 3 | 5 | 7, thr}; бүх статистик СУРГАЛТЫН олонлогоос, тестэд зөвхөн хэрэглэнэ
function scFit(D, o) {
  const okR = (i) => D.X[i].every(Number.isFinite), nb = [3, 5, 7].includes(+o.nb) ? +o.nb : 5;
  let tr = D.tr, te = D.te; if (o.miss === "drop") { tr = tr.filter(okR); te = te.filter(okR); }
  const colv = (j) => tr.map((i) => D.X[i][j]).filter(Number.isFinite), med = SC.F.map((_, j) => st.median(colv(j)));
  const lim = SC.F.map((_, j) => (SC.CAT[j] ? null : o.out ? [st.quant(colv(j), 0.01), st.quant(colv(j), 0.99)] : st.minmax(colv(j))));
  const val = (i, j) => { let v = D.X[i][j]; if (!Number.isFinite(v)) v = med[j]; return lim[j] ? clamp(v, lim[j][0], lim[j][1]) : v; };
  const nbF = (j) => (j === 4 ? (nb === 3 ? 3 : 4) : j === 6 ? 2 : nb);
  const binOf = (j, v) => { if (j === 4) return Math.min(v, nbF(4) - 1); if (j === 6) return v ? 1 : 0; const [a, b] = lim[j], w = (b - a) / nb; return w > 0 ? clamp(Math.floor((v - a) / w), 0, nb - 1) : 0; };
  const Bt = tr.map((i) => SC.F.map((_, j) => binOf(j, val(i, j)))), yt = tr.map((i) => D.Y[i]), Gn = yt.filter((y) => !y).length, Bn = yt.length - Gn;
  const woe = [], iv = [], cnt = [];
  SC.F.forEach((_, j) => {
    const g = new Array(nbF(j)).fill(0), b = g.slice(); Bt.forEach((r, k) => { if (yt[k]) b[r[j]]++; else g[r[j]]++; });
    const w = g.map((x, q) => (x + b[q] ? Math.log(((x + 0.5) / Math.max(1, Gn)) / ((b[q] + 0.5) / Math.max(1, Bn))) : 0));
    woe.push(w); cnt.push(g.map((x, q) => x + b[q])); iv.push(sum(g.map((x, q) => (x / Math.max(1, Gn) - b[q] / Math.max(1, Bn)) * w[q])));
  });
  const sel = SC.F.map((_, j) => j).filter((j) => iv[j] >= o.thr), L = sel.length ? st.logit(Bt.map((r) => sel.map((j) => woe[j][r[j]])), yt, { ridge: SC.RG }) : null;
  const b = L && L.ok ? L.b : [Math.log(Math.max(1, Bn) / Math.max(1, Gn)), ...sel.map(() => 0)], k = Math.max(1, sel.length);
  // атрибутын оноо: −FAC·β_j·WoE + (OFF − FAC·β₀)/k  → нийлбэр = OFF − FAC·(β₀ + Σβ·WoE) = OFF + FAC·ln odds(сайн)
  const pts = SC.F.map((_, j) => { const q = sel.indexOf(j); return q < 0 ? null : woe[j].map((w) => -SC.FAC * b[q + 1] * w + (SC.OFF - SC.FAC * b[0]) / k); });
  const score = (bins) => (sel.length ? sum(sel.map((j) => pts[j][bins[j]])) : SC.OFF - SC.FAC * b[0]);
  const St = Bt.map(score), Se = te.map((i) => score(SC.F.map((_, j) => binOf(j, val(i, j))))), ye = te.map((i) => D.Y[i]), A = te.map((i) => D.X[i][5]);
  const rt = st.roc(yt, St.map((s) => -s)), re = st.roc(ye, Se.map((s) => -s));
  const edges = SC.F.map((_, j) => (lim[j] ? Array.from({ length: nb - 1 }, (_, q) => lim[j][0] + (lim[j][1] - lim[j][0]) * (q + 1) / nb) : null));
  return { n: [tr.length, te.length], woe, iv, cnt, sel, b, pts, edges, lim, St, Se, ye, A, auc: [rt.auc, re.auc], ks: re.ks, roc: re.pts, conv: !!(L && L.conv), br: Bn / Math.max(1, yt.length) };
}
function scCut(F, c) {
  let n = 0, bad = 0, pr = 0, rg = 0, rb = 0; const G = F.ye.filter((y) => !y).length, Bn = F.ye.length - G;
  F.Se.forEach((s, i) => { if (s >= c) { n++; bad += F.ye[i]; pr += F.ye[i] ? -SC.LGD * F.A[i] : SC.MAR * F.A[i]; } else if (F.ye[i]) rb++; else rg++; });
  return { ap: n / Math.max(1, F.Se.length), bad: n ? bad / n : 0, prof: pr, n, fpr: G ? rg / G : 0, tpr: Bn ? rb / Bn : 0 };
}
const scGrid = () => Array.from({ length: (SC.HI - SC.LO) / 5 + 1 }, (_, i) => SC.LO + 5 * i);
const scBest = (F) => scGrid().reduce((a, c) => { const p = scCut(F, c).prof; return p > a[1] + 1e-9 ? [c, p] : a; }, [SC.LO, -Infinity]);

M.score = (X, K, B) => {
  const S = { seed: seed0() }; let D = scGen(S.seed), sk = S.seed, F = null, fk = "", an = -1;
  const cfg = () => ({ miss: X.p.miss === "drop" ? "drop" : "med", out: X.p.out ? 1 : 0, nb: +X.p.bins || 5, thr: +X.p.ivthr || 0.02 });
  const fit = () => { if (sk !== S.seed) { sk = S.seed; D = scGen(S.seed); fk = ""; } const c = cfg(), key = JSON.stringify(c); if (key !== fk) { fk = key; F = scFit(D, c); } return F; };
  const cut = () => clamp(Math.round(fin(+X.p.cut, 540) / 5) * 5, SC.LO, SC.HI), N3 = (v) => nf(v, 3);
  // 3D: зангилааны гинж (урд), IV-ийн багана + босгын хавтгай (дунд), онооны картын самбар (ард)
  const Y0 = 0.12; K.put(K.plate(15.6, 6.8, "#d5dce6"));
  const ND = [["d", "Өгөгдөл"], ["c", "Цэвэрлэх"], ["w", "WoE"], ["i", "IV шүүлт"], ["l", "Логит"], ["s", "Оноо"]];
  const NB = B.nodes(ND.map(([id, n], i) => ({ id, n, at: [-6 + i * 2.4, i % 2 ? 2.1 : 2.9], c: i < 3 ? "#0f766e" : i < 5 ? "#7c3aed" : HD })), ND.slice(1).map((q, i) => [ND[i][0], q[0], 1]));
  const ivB = B.bars3d({ n: 7, w: 0.6, d: 0.6, gap: 0.55, h: 2, max: 0.8, at: [0, Y0, 0.2], colors: PAL.slice(0, 7), vals: true, fmt: (v) => nf(v, 2), lh: 0.32 });
  const thrM = K.mesh(K.boxGeo(), "#e11d48"); thrM.scale.set(8.4, 0.03, 0.66); K.put(thrM, 0, Y0, 0.2);
  const lThr = K.label("IV босго", [4.9, 1, 0.2], { wide: true });
  const BD = B.dash({ w: 13.4, h: 4.9, at: [0, 0, -2.6], y: 0.7, cols: 4, rows: 2, title: "Онооны карт" });
  const TL = [BD.tile(0, 0, 2, 2, null, "Атрибутын оноо"), BD.tile(2, 1, 1, 1, null, "Ялгах чадвар"), BD.tile(2, 0, 2, 1, null, "Тестийн онооны тархалт"), BD.tile(3, 1, 1, 1, null, "Cutoff-ийн үр дүн")];
  const binTxt = (F, j) => (j === 4 ? (F.woe[4].length === 3 ? ["0", "1", "2+"] : ["0", "1", "2", "3+"]) : j === 6 ? ["үгүй", "тийм"] : null);
  function tiles(F, R) {
    TL[0].set((c, x, y, w, h) => B.draw.tablex(c, x, y, w, h, { cols: ["Шинж", "IV", "Оноо: бүлэг бүрээр (бага → их утга)"], rows: SC.F.map((n, j) => [n, nf(F.iv[j], 2),
      F.pts[j] ? F.pts[j].map((p, q) => (binTxt(F, j) ? `${binTxt(F, j)[q]}: ` : "") + nf(p, 0)).join(" · ") : "хасагдсан (IV < босго)"]),
      hl: (r) => (F.pts[r] ? null : "#f1f5f9") }, { cw: [1.25, 0.45, 2.6], rh: 44 }));
    TL[1].set((c, x, y, w, h) => B.draw.kpi(c, x, y, w, h, { n: "AUC (тест)", v: N3(F.auc[1]), d: 0, df: `Жини ${nf(2 * F.auc[1] - 1, 2)} · KS ${nf(F.ks, 2)}`,
      light: F.auc[1] >= 0.75 ? "ok" : F.auc[1] >= 0.65 ? "warn" : "err" }));
    const ed = Array.from({ length: 11 }, (_, i) => SC.LO + 20 * i), g = new Array(10).fill(0), b = g.slice(), cu = cut();
    F.Se.forEach((s, i) => { const q = clamp(Math.floor((s - SC.LO) / 20), 0, 9); if (F.ye[i]) b[q]++; else g[q]++; });
    TL[2].set((c, x, y, w, h) => B.draw.cols(c, x, y, w, h, { labels: ed.slice(0, 10).map((e) => (e + 20 <= cu ? `${e}✕` : String(e))),
      series: [{ n: "Сайн", v: g, c: "#16a34a" }, { n: "Муу", v: b, c: "#dc2626" }] }, { stack: true, s: 17 }), `Тестийн онооны тархалт (✕ — бүхэлдээ cutoff ${cu}-аас доош)`);
    TL[3].set((c, x, y, w, h) => B.draw.kpi(c, x, y, w, h, { n: `Ашиг, cutoff ${cu}`, v: M6(R.prof), d: 0, df: `батлах ${P0(R.ap)} · муу ${P1(R.bad)}`,
      light: R.prof >= scBest(F)[1] - 0.5 ? "ok" : R.prof > 0 ? "warn" : "err" }));
  }
  function chart(F, R) {
    const cu = cut();
    if (X.p.view === "profit") {
      X.chartCfg({ x: "Cutoff оноо", y: "Ашиг, сая ₮ (тест)", type: "line", xr: [SC.LO, SC.HI], yr: null, series: [{ n: "Ашиг", c: HD }], lines: [{ x: cu, n: "cutoff", c: "#e11d48" }, { y: 0, c: "#94a3b8" }] });
      X.plotSet(0, scGrid().map((c) => [c, scCut(F, c).prof]));
    } else {
      X.chartCfg({ x: "Татгалзсан сайн (FPR)", y: "Илрүүлсэн муу (TPR)", type: "both", xr: [0, 1], yr: [0, 1], lines: [],
        series: [{ n: "ROC (тест)", c: HD }, { n: "Санамсаргүй", c: "#94a3b8" }, { n: "Cutoff", c: "#e11d48" }] });
      X.plotSet(0, F.roc); X.plotSet(1, [[0, 0], [1, 1]]); X.plotSet(2, [[R.fpr, R.tpr]]);
    }
  }
  function scene(F) {
    ivB.set(F.iv.map((v) => Math.min(v, 0.8)), ["Нас", "Орлого", "Ажил", "Өр/орл", "Хэтрэлт", "Дүн", "Барьцаа"]);
    thrM.position.y = Y0 + clamp(cfg().thr / 0.8, 0, 1) * 2; lThr.set(`IV босго ${cfg().thr}`);
    if (an < 0) ND.forEach(([id], i) => NB.state(id, i === 3 && !F.sel.length ? "bad" : "idle"));
  }
  function show() { const F = fit(), R = scCut(F, cut()); tiles(F, R); chart(F, R); scene(F); BD.dirty(); }
  function why(F, R, bc) {
    const c = cfg(), dr = F.n[0] + F.n[1] < SC.N ? `дутуу утгатай ${SC.N - F.n[0] - F.n[1]} өргөдлийг хассан` : "дутуу утгыг сургалтын медианаар нөхсөн";
    const inc = F.iv[1] < 0.05 && !c.out ? "; орлогын гажуу утга тэнцүү өргөнтэй бүлгийг эвдэж IV-г нь унагасан — 1–99 % тайрахыг оролдоорой" : "";
    const gap = F.auc[0] - F.auc[1] > 0.06 ? `; сургалтын AUC ${N3(F.auc[0])} тестээс мэдэгдэхүйц их — бүлэг олон, муу зээл цөөн үед хэт таарал үүснэ` : "";
    return `${dr}, ${7 - F.sel.length} шинж IV < ${c.thr} тул хасагдав${inc}${gap}. Cutoff ${cut()}-д ашиг ${M6(R.prof)}, оновчтой ${bc[0]}-д ${M6(bc[1])}: `
      + (cut() < bc[0] ? "босго нам тул муу зээлийн алдагдал (60 %) сайн зээлийн хүүгийн орлогоос (15 %) давж байна" : cut() > bc[0] ? "босго өндөр тул ашигтай сайн зээлийг хэт олноор татгалзаж байна"
        : "муу зээлийн ахиу алдагдал сайн зээлийн ахиу орлоготой тэнцэх цэгт ойр байна");
  }
  return {
    title: "Зээлийн онооны карт: WoE, IV, логит, cutoff",
    goal: "600 өргөдлөөс онооны карт угсарч, <b>шалгалтын олонлог дээр</b> AUC, KS-ээр үнэлж, ашгийг хамгийн их болгох <b>cutoff</b> оноог олно.",
    kit: ["Боловсруулалтын 6 зангилаа", "Шинжийн IV-ийн багана ба босго", "Онооны картын самбар", "ROC ба ашиг–cutoff график"],
    theory: "<p><b>WoE</b> = ln(%сайн / %муу) бүлэг бүрт (0.5-ын засвартай); <b>IV</b> = Σ(%сайн − %муу)·WoE — шинжийн ялгах чадвар (0.02-оос бага — сул, 0.1-ээс их — дунд). "
      + "</p><p>Логит регресс WoE утгууд дээр: P(муу) = 1 / (1 + e<sup>−(β₀ + Σβ·WoE)</sup>). <b>Оноо</b> = 600 + 20/ln2·(ln odds − ln 30): 30 : 1 магадлалд 600, "
      + "<b>20 оноо тутам odds хоёр дахина</b> (PDO = 20). Атрибут бүрийн оноог нэмэхэд нийт оноо гарна.</p><p><b>AUC</b> — санамсаргүй сайн, муу хоёрын сайн нь өндөр оноо "
      + "авах магадлал; <b>Жини = 2·AUC − 1</b>; <b>KS</b> — сайн, муугийн хуримтлагдсан тархалтын хамгийн их зөрүү. Үзүүлэлтийг сургалтад бус ШАЛГАЛТЫН 30 %-д тооцно.</p>"
      + "<p><b>Ашиг</b> = Σ батлагдсан сайн: 15 %·дүн − Σ батлагдсан муу: 60 %·дүн (LGD). Ашиг–cutoff муруй монотон биш тул бүх утгаар тооцож оргилыг олно.</p>",
    steps: ["Дутуу утга, гажуу утгын аргаа сонгоно.", "Бүлгийн тоо ба IV босгыг тохируулж самбараас IV, оноог харна.", "«Ажиллуулах» дарж шалгалтын AUC, KS-ийг үнэлнэ.",
      "Cutoff-ийг хөдөлгөж батлах хувь, муугийн хувь, ашгийн тэнцвэрийг ажиглана.", "«Оновчтой cutoff» дарж ашгийн муруйн оргилыг олно.", "«Шинэ өгөгдөл» дарж өөр түүвэр дээр давтана."],
    params: [{ k: "miss", n: "Дутуу утга", opts: [["med", "Медианаар нөхөх"], ["drop", "Хасах"]], v: "med" }, { k: "out", n: "Гажуу утгыг 1–99 %-д тайрах", bool: true, v: true },
      { k: "bins", n: "Бүлгийн тоо", opts: [[3, "3"], [5, "5"], [7, "7"]], v: 5 }, { k: "ivthr", n: "IV босго", opts: [[0.02, "0.02"], [0.1, "0.1"]], v: 0.02 },
      { k: "cut", n: "Cutoff оноо", min: SC.LO, max: SC.HI, step: 5, v: 540 }, { k: "view", n: "График", opts: [["roc", "ROC муруй"], ["profit", "Ашиг–cutoff"]], v: "roc" }],
    actions: [{ k: "run", n: "Ажиллуулах", icon: "play", pri: true }, { k: "best", n: "Оновчтой cutoff", icon: "zap" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Татгалзсан сайн (FPR)", y: "Илрүүлсэн муу (TPR)", type: "both", xr: [0, 1], yr: [0, 1], series: [{ n: "ROC (тест)" }] },
    cols: ["Тохиргоо", "Шинж", "AUC", "Батлах", "Муу", "Ашиг"],
    view: B.stage(15.6, 6.8, { h: 6 }),
    reset() { S.seed = seed0(); an = -1; X.result(null); show(); },
    onParam(k) { if (k === "miss" || k === "out") X.step(0); else if (k === "bins" || k === "ivthr") X.step(1); else if (k === "cut") X.step(3); show(); },
    onAction(k) {
      if (k === "new") { S.seed = seed0(); an = -1; X.result(null); X.step(5); show(); return; }
      const F = fit();
      if (k === "best") { const bc = scBest(F); X.setParam("cut", bc[0]); X.step(4); show(); X.note(`Оновчтой cutoff ${bc[0]}: тестийн ашиг ${M6(bc[1])}`); return; }
      const R = scCut(F, cut()), bc = scBest(F), c = cfg(); an = 0; X.step(2);
      X.row([`${c.miss === "drop" ? "хас" : "мед"}·${c.out ? "тайр" : "—"}·${c.nb}·${c.thr}·${cut()}`, `${F.sel.length}/7`, N3(F.auc[1]), P0(R.ap), P1(R.bad), M6s(R.prof)]);
      X.result(`<b>Шалгалтын олонлог (${F.n[1]} өргөдөл):</b> AUC ${N3(F.auc[1])}, Жини ${N3(2 * F.auc[1] - 1)}, KS ${N3(F.ks)} (сургалт ${N3(F.auc[0])}).<br>`
        + `<b>Cutoff ${cut()}:</b> батлах ${P0(R.ap)}, батлагдсан дахь муу ${P1(R.bad)}, ашиг ${esc(M6(R.prof))}; оновчтой cutoff ${bc[0]}.<br><b>Яагаад:</b> ${esc(why(F, R, bc))}.`);
      show();
    },
    tick(dt) {
      if (an < 0) return; const s0 = Math.floor(an / 0.35); an += dt; const s1 = Math.floor(an / 0.35), F = fit();
      if (s1 !== s0 && s1 < ND.length) NB.pulse(ND[s1 - 1][0], ND[s1][0]);
      ND.forEach(([id], i) => NB.state(id, i < s1 ? (i === 3 && !F.sel.length ? "bad" : "ok") : i === s1 ? "run" : "idle"));
      if (s1 >= ND.length + 3) { an = -1; scene(F); }
    },
    read() {
      const F = fit(), R = scCut(F, cut());
      return [["AUC тест / сургалт", `${N3(F.auc[1])} / ${N3(F.auc[0])}`], ["Жини · KS", `${N3(2 * F.auc[1] - 1)} · ${N3(F.ks)}`], ["Батлах", P1(R.ap)], ["Батлагдсан дахь муу", P1(R.bad)], ["Ашиг (тест)", M6(R.prof)],
        ["Сонгосон шинж", `${F.sel.length} / 7`], ["Сургалт / тест", `${F.n[0]} / ${F.n[1]}`], ["Муугийн хувь (сургалт)", P1(F.br)]];
    },
    busy: () => false,
    snap: () => ({ seed: S.seed }),
    load(s) { keep(S, s); S.seed = clamp(Math.floor(fin(+S.seed, 1)), 1, 4294967295); an = -1; K.settle(); show(); },
  };
};
M.score.model = { SC, gen: scGen, fit: scFit, cut: scCut, best: scBest, grid: scGrid };

/* ======================= queue — банкны салбарын үйлчилгээ 9:00–18:00 [Д] =======================
   t — 9:00-өөс хойших минут (0…540). Мөнгөн гүйлгээ: 48 хүн/цаг, 11–13 ба 16–18 цагт ×2.1 (15 мин налуутай) × (1 − цахим шилжилт); үйлчилгээ логнормаль дундаж 4 мин,
   cv 0.6. Зээлийн зөвлөгөө 4 хүн/цаг, 18 мин (cv 0.5); данс нээх 6 хүн/цаг, 9 мин (cv 0.4) — зөвлөхөөр; «уян» үед теллер ч нээнэ (×1.3 удаан), богино дараалалтайг
   нь сонгоно. Тэвчээр — экспоненциал (дундаж = p). «Ангиллаар» дараалалд богино үйлчилгээтэй анги түрүүлнэ (мөнгөн гүйлгээ > данс > зээл). Эрланг С-ийн таамгийг
   оргил цонхны λ, экспоненциал үйлчилгээ, тогтвортой төлөв гэж үзэж тооцно — загвар нь cv 0.6, тэвчээр, оргилын эхэнд хоосон дараалалтай тул зөрүү хэвийн. */
const QB = { T: 540, K: ["cash", "loan", "acct"], N: ["Мөнгөн гүйлгээ", "Зээлийн зөвлөгөө", "Данс нээх"], KC: ["#2563eb", "#f97316", "#7c3aed"],
  L0: 0.8, PK: 2.1, LN: 4 / 60, AC: 6 / 60, SV: [4, 18, 9], CV: [0.6, 0.5, 0.4], FX: 1.3 };
const qbPeak = (t) => { const w = (a, b) => clamp(Math.min(t - a, b - t) / 15 + 0.5, 0, 1); return Math.max(w(120, 240), w(420, 540)); }; // 0…1
const qbCash = (t, dig) => QB.L0 * (1 + (QB.PK - 1) * qbPeak(t)) * (1 - dig);
function qbSim(seed, p) {
  const dig = clamp(fin(+p.dig) / 100, 0, 0.6), pat = clamp(fin(+p.pat, 20), 10, 40), disc = p.qm === "cls" ? "prio" : "fifo", c1 = clamp(Math.round(fin(+p.c1, 5)), 1, 8);
  const c2 = clamp(Math.round(fin(+p.c2, 3)), 1, 5), flex = !!p.flex, svc = (sc) => (c, R) => R.logn(QB.SV[c.ci] * (sc && c.ci === 2 ? QB.FX : 1), QB.CV[c.ci]);
  const S = des({ seed, T: QB.T, classes: [{ k: "cash", rate: (t) => qbCash(t, dig), max: qbCash(180, dig), route: ["tel"], patience: pat, prio: 2 },
    { k: "loan", rate: QB.LN, route: ["adv"], patience: pat, prio: 0 }, { k: "acct", rate: QB.AC, route: [flex ? ["tel", "adv"] : "adv"], patience: pat, prio: 1 }],
  stations: { tel: { c: c1, svc: svc(1), disc }, adv: { c: c2, svc: svc(0), disc } } });
  const W = [], Wk = [[], [], []], ab = [0, 0, 0], nk = [0, 0, 0], pk = []; let in10 = 0;
  for (const c of S.cust) {
    nk[c.ci]++; const e = c.path[0]; if (c.out === "renege") { ab[c.ci]++; continue; } if (!e || !(e.ts >= 0)) continue;
    const w = e.ts - e.tq; W.push(w); Wk[c.ci].push(w); if (w <= 10) in10++; if (c.ci === 0 && e.s === "tel" && qbPeak(c.tArr) >= 1) pk.push(w);
  }
  const n = S.cust.length, lp = qbCash(180, dig), E = mmc(lp, 1 / QB.SV[0], c1), tl = (nm) => thin(S.tl(nm, 5).map((q) => [+(9 + q[0] / 60).toFixed(3), q[1]]), 110);
  return { S, n, nk, ab, w: st.mean(W), w90: st.quant(W, 0.9), wk: Wk.map((a) => st.mean(a)), in10: n ? in10 / n : 0, abr: n ? sum(ab) / n : 0, u: [S.stat.tel.util, S.stat.adv.util],
    lp, E, pkW: st.mean(pk), pkN: pk.length, tl: [tl("tel"), tl("adv")], tEnd: S.tEnd, unstable: S.unstable, c1, c2 };
}

M.queue = (X, K, B) => {
  const P = X.p, Y0 = 0.12; let seed = seed0(), R = null, key = "", t = 0, run = false, g10 = 0;
  const par = () => ({ c1: P.c1, c2: P.c2, flex: !!P.flex, dig: P.dig, pat: P.pat, qm: P.qm });
  function calc() { const k = JSON.stringify([seed, par()]); if (k === key) return; key = k; R = qbSim(seed, par()); FL.set(R.S); }
  const hh = (m) => { const v = 540 + Math.round(m); return `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`; };
  // 3D: теллерийн лангуу (8 цонх), зөвлөхийн 5 ширээ, хүлээлгийн суудал, үйлчлүүлэгчийн урсгал, самбар
  K.put(K.plate(16, 7.2, "#e2e8f0")); const CX = -3.6, CZ = -1.5, ctr = K.put(B.counter({ w: 7.2, slots: 8, c: "#dbeafe" }), CX, Y0, CZ);
  const tel = Array.from({ length: 8 }, (_, i) => { const s = ctr.srv(i); return K.put(K.person({ c: "#1e3a8a" }), CX + s[0], Y0, CZ + s[2], 0); });
  const AX = (i) => 2.1 + i * 1.35, AZ = -1.6, adv = [];
  for (let i = 0; i < 5; i++) { K.put(B.desk({ w: 1.1, d: 0.7 }), AX(i), Y0, AZ); K.put(B.chair(), AX(i), Y0, AZ + 0.75, Math.PI); adv.push(K.put(K.person({ c: "#9a3412" }), AX(i), Y0, AZ - 0.65)); }
  for (let i = 0; i < 4; i++) K.put(B.sofa(), -5.6 + i * 3.7, Y0, 2.9);
  const lamp = K.inst(K.boxGeo(), 13);
  const Lo = { tel: { q: [-7.2, 0.5], dq: [0.42, 0], srv: Array.from({ length: 8 }, (_, i) => [CX + ctr.slot(i)[0], CZ + ctr.slot(i)[2]]) },
    adv: { q: [1.6, 0.55], dq: [0.42, 0], srv: Array.from({ length: 5 }, (_, i) => [AX(i), AZ + 0.75]) } };
  const FL = B.flow(null, { entry: [-7.8, 2.2], exit: [7.8, 2.2], st: Lo, n: 90, qmax: 14, palette: QB.KC });
  const brd = K.board({ w: 6.4, h: 1.9, at: [0, 0, -3.3], y: 2.3, px: 1100, title: "Салбарын самбар", draw: (c, W, H) => drawBoard(c, W, H) });
  const qAt = (k) => { const q = R.tl[k]; let v = 0; for (const p of q) { if (p[0] > 9 + t / 60 + 1e-9) break; v = p[1]; } return v; };
  function drawBoard(c, W, H) {
    if (!R) return; const done = R.S.cust.filter((q) => q.out === "done" && q.tOut <= t).length, gone = R.S.cust.filter((q) => q.out === "renege" && q.tOut <= t).length;
    tx(c, `${hh(Math.min(t, QB.T + 120))}   ${P.qm === "cls" ? "ангиллаар" : "нэг дараалал"}${P.flex ? " · уян теллер" : ""}`, 24, 40, { s: 36, w: 800, c: HD, max: W - 48 });
    tx(c, `Теллер: ${nfi(qAt(0))} хүлээж байна`, 24, 105, { s: 30, c: QB.KC[0], max: W / 2 - 30 }); tx(c, `Зөвлөх: ${nfi(qAt(1))} хүлээж байна`, W / 2, 105, { s: 30, c: QB.KC[1], max: W / 2 - 24 });
    tx(c, `Үйлчилсэн ${nfi(done)} · орхисон ${nfi(gone)}`, 24, 165, { s: 30, c: "#334155", max: W - 48 });
    tx(c, "сургалтын зохиомол өгөгдөл", W - 20, H - 16, { s: 18, c: "#94a3b8", a: "right" });
  }
  function draw3d() {
    tel.forEach((m, i) => { m.g.visible = i < R.c1; lamp.set(i, CX + ctr.slot(i)[0], Y0 + 1.42, CZ - 0.1, 0.36, 0.05, 0.05); lamp.color(i, i < R.c1 ? "#22c55e" : "#94a3b8"); });
    adv.forEach((m, i) => { m.g.visible = i < R.c2; lamp.set(8 + i, AX(i), Y0 + 0.8, AZ, 0.5, 0.04, 0.5); lamp.color(8 + i, i < R.c2 ? "#22c55e" : "#94a3b8"); });
  }
  function chart() {
    X.chartCfg({ x: "Цаг", y: "Дарааллын урт, хүн", type: "line", xr: [9, 18 + 1], series: [{ n: "Теллер", c: QB.KC[0] }, { n: "Зөвлөх", c: QB.KC[1] }],
      lines: [{ x: 11, n: "оргил", c: "#f59e0b" }, { x: 16, n: "оргил", c: "#f59e0b" }] });
    R.tl.forEach((q, k) => X.plotSet(k, q.filter((p) => p[0] <= 19)));
  }
  const eW = () => (R.E.ok ? R.E.wq : NaN);
  function ui() {
    K.ui(tb(`Өдрийн дүн (${R.n} үйлчлүүлэгч${R.unstable ? ", тогтворгүй — 18:00-оос хойш ч дараалал үлдсэн" : ""})`, QB.N.map((n, k) => tr(n,
      `${nfi(R.nk[k])} ирсэн · хүлээлт ${nf(R.wk[k], 1)} мин · орхисон ${nfi(R.ab[k])}`)).concat([tr("Хүлээлт: дундаж / p90", `${nf(R.w, 1)} / ${nf(R.w90, 1)} мин`, 1),
      tr("Ашиглалт: теллер / зөвлөх", `${P0(R.u[0])} / ${P0(R.u[1])}`), tr("Оргилын λ (гүйлгээ)", `${nf(R.lp * 60, 0)} хүн/цаг`),
      tr("Эрланг С: хүлээх магадлал / Wq", R.E.ok ? `${P0(R.E.pw)} / ${nf(R.E.wq, 1)} мин` : "тогтворгүй (ρ ≥ 1)"), tr("Загвар: оргилын гүйлгээний хүлээлт", `${nf(R.pkW, 1)} мин (${R.pkN} хүн)`)])));
  }
  function verdict() {
    const rho = R.lp * QB.SV[0] / R.c1, d = R.E.ok ? R.pkW - R.E.wq : NaN; let why;
    if (!R.E.ok || rho >= 0.95) why = `оргилд теллерийн ачаалал ρ = λ·4 / c₁ = ${nf(rho, 2)} ≥ 1-д ойр: дараалал оргилын туршид өсөж, ${P1(R.abr)} нь тэвчээр барж орхисон — Эрланг С тогтвортой`
      + ` төлөвийг шаарддаг тул энд хэрэглэгдэхгүй; теллер нэмэх эсвэл цахим шилжилтийг өсгөх хэрэгтэй.`;
    else { const tau = 1 / (R.c1 / QB.SV[0] * (1 - Math.sqrt(rho)) ** 2);
      why = `Эрланг С оргилд ${nf(R.E.wq, 1)} мин гэж таамагласан, загварт ${nf(R.pkW, 1)} мин (зөрүү ${sgn(d, 1)}): үйлчилгээ экспоненциал биш (cv 0.6 → дараалал ≈ (1 + cv²)/2 = 0.68 дахин`
      + ` богино), тогтвортой төлөвт хүрэх хугацаа ≈ 1 / (c·μ·(1 − √ρ)²) = ${nf(tau, 0)} мин${tau > 120 ? " нь 2 цагийн оргилоос урт" : ""}, хүлээж чадаагүй нь орхидог — тиймээс зөрүү хэвийн.`; }
    return `<b>Өдөр дууслаа.</b> ${R.n} үйлчлүүлэгч, дундаж хүлээлт ${nf(R.w, 1)} мин (p90 ${nf(R.w90, 1)}), 10 минутад үйлчлүүлсэн ${P0(R.in10)}, орхисон ${P1(R.abr)}.<br>`
      + `Ашиглалт: теллер ${P0(R.u[0])}, зөвлөх ${P0(R.u[1])}.<br><b>Яагаад:</b> ${why}`;
  }
  const end = () => Math.min(R.tEnd, QB.T + 120);
  function draw(now) { calc(); draw3d(); chart(); ui(); FL.show(t); brd.dirty(); X.result(t >= end() - 1e-6 ? verdict() : null); if (now) { FL.settle(); K.settle(); } }
  const runBtn = () => X.act("run", { n: run ? "Түр зогсоох" : "Өдрийг тоглуулах", on: run, icon: run ? "pause" : "play" });
  return {
    title: "Банкны салбарын үйлчилгээ: дараалал 9:00–18:00",
    goal: "Салбарын нэг өдрийг загварчилж <b>теллер, зөвлөхийн тоо</b>, уян ажиллагаа, цахим шилжилт, дарааллын хэлбэрээр хүлээлт, орхилт, ашиглалтын тэнцвэрийг олж, "
      + "оргил цагийн <b>Эрланг С</b>-ийн таамгийг загвартай харьцуулна.",
    kit: ["Теллерийн 8 цонхтой лангуу (ногоон гэрэл — нээлттэй)", "Зөвлөхийн 5 ширээ", "Хүлээлгийн суудал", "Үйлчлүүлэгчийн урсгал (цэнхэр — гүйлгээ, улбар — зээл, нил — данс)",
      "Салбарын самбар"],
    theory: "<p><b>Ачаалал:</b> ρ = λ / (c·μ); ρ ≥ 1 бол дараалал хязгааргүй өснө. Мөнгөн гүйлгээний ирэлт 11–13, 16–18 цагт 2.1 дахин өсдөг тул өдрийн дунджаар бус "
      + "<b>оргилоор</b> төлөвлөнө.</p><p><b>Эрланг С (M/M/c):</b> хүлээх магадлал P<sub>W</sub>, дундаж хүлээлт W<sub>q</sub> = P<sub>W</sub> / (c·μ − λ). Үйлчилгээ "
      + "экспоненциал биш бол W<sub>q</sub> ≈ (1 + cv²)/2 дахин өөрчлөгдөнө (Аллен–Каннингэм).</p><p><b>Дараалал:</b> нэг дараалал — ирсэн дарааллаар; ангиллаар — богино "
      + "үйлчилгээтэй ангилал түрүүлж дундаж хүлээлт буурах ч урт үйлчилгээтэй ангилал удаан хүлээнэ. <b>Тэвчээр:</b> үүнээс удаан хүлээх болвол үйлчлүүлэгч орхино.</p>",
    steps: ["Теллер, зөвлөхийн тоо, уян ажиллагаа, цахим шилжилтийг тохируулна.", "«Өдрийг тоглуулах» эсвэл «Төгсгөл рүү» дарж урсгалыг харна.",
      "Оргил цагийн дарааллын өсөлтийг графикаас ажиглана.", "Эрланг С-ийн таамгийг загвартай харьцуулна (самбарын хүснэгт).", "«Хувилбарыг хүснэгтэд» дарж хувилбаруудыг ижил өдөрт харьцуулна."],
    params: [{ k: "c1", n: "Теллер c₁", min: 1, max: 8, step: 1, v: 5 }, { k: "c2", n: "Зөвлөх c₂", min: 1, max: 5, step: 1, v: 3 },
      { k: "flex", n: "Уян: теллер данс нээнэ", bool: true, v: false }, { k: "dig", n: "Цахим шилжилт", u: "%", min: 0, max: 60, step: 5, v: 20 },
      { k: "pat", n: "Тэвчээр (дундаж)", u: "мин", min: 10, max: 40, step: 5, v: 20 }, { k: "qm", n: "Дараалал", opts: [["one", "Нэг (ирсэн дарааллаар)"], ["cls", "Ангиллаар (богино нь түрүүлнэ)"]], v: "one" }],
    actions: [{ k: "run", n: "Өдрийг тоглуулах", icon: "play", pri: true }, { k: "skip", n: "Төгсгөл рүү", icon: "zap" }, { k: "add", n: "Хувилбарыг хүснэгтэд", icon: "plus" },
      { k: "new", n: "Шинэ өдөр", icon: "shuffle" }],
    chart: { x: "Цаг", y: "Дарааллын урт, хүн", type: "line", series: [{ n: "Теллер" }, { n: "Зөвлөх" }] },
    cols: ["c₁", "c₂", "Уян", "Цахим", "Дараалал", "Хүлээлт, мин", "p90, мин", "≤ 10 мин", "Орхисон"],
    view: B.stage(16, 7.2, { h: 3.6 }),
    reset() { seed = seed0(); key = ""; t = 0; run = false; runBtn(); draw(true); },
    onParam(k) { X.step(k === "qm" ? 4 : 0); draw(false); },
    onAction(k) {
      if (k === "run") { if (t >= end() - 1e-6) t = 0; run = !run; runBtn(); X.step(1); draw(false); }
      else if (k === "skip") { run = false; runBtn(); t = end(); X.step(3); draw(true); }
      else if (k === "add") { calc(); X.step(4); X.row([R.c1, R.c2, P.flex ? "тийм" : "үгүй", `${nfi(+P.dig)} %`, P.qm === "cls" ? "ангиллаар" : "нэг", nf(R.w, 1), nf(R.w90, 1), P0(R.in10), P1(R.abr)]); }
      else if (k === "new") { seed = seed0(); key = ""; t = 0; run = false; runBtn(); X.result(null); draw(true); }
    },
    tick(dt) {
      if (run) { t = Math.min(end(), t + dt * 12); if (t >= end() - 1e-6) { run = false; runBtn(); X.step(2); X.result(verdict()); } }
      g10 += dt; if (g10 >= 0.1 && (run || K.moving)) { g10 = 0; FL.show(t); brd.dirty(); }
    },
    read() {
      return [["Цаг", hh(Math.min(t, QB.T + 120))], ["Дараалал: теллер / зөвлөх", `${nfi(qAt(0))} / ${nfi(qAt(1))}`, "хүн"], ["Хүлээлт: дундаж / p90", `${nf(R.w, 1)} / ${nf(R.w90, 1)}`, "мин"],
        ["10 минутад үйлчлүүлсэн", P0(R.in10)], ["Ашиглалт: теллер / зөвлөх", `${P0(R.u[0])} / ${P0(R.u[1])}`], ["Орхисон", P1(R.abr)],
        ["Оргил: Эрланг С / загвар", `${R.E.ok ? nf(eW(), 1) : "тогтворгүй"} / ${nf(R.pkW, 1)}`, "мин"]];
    },
    busy: () => run,
    snap: () => ({ seed, t: +t.toFixed(3), run }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = Math.floor(fin(+s.seed)); if (sd >= 1 && sd <= 4294967295) seed = sd; calc();
      t = clamp(fin(+s.t), 0, end()); run = !!s.run && t < end() - 1e-6; runBtn(); draw(true);
    },
  };
};
M.queue.model = { QB, sim: qbSim, cash: qbCash, peak: qbPeak };

/* ======================= risk — зээлийн багцын эрсдэл [Ш, Монте-Карло] =======================
   200 зээлдэгч (сургалтын зохиомол өгөгдөл): зэрэглэл A…E (PD 0.5, 1, 2.5, 6, 15 %; жин 15/25/30/20/10 %), EAD логнормаль (дундаж 50 сая ₮, cv 1), 40 % нь барьцаатай.
   LGD: барьцаагүй = параметр (45 %), барьцаатай = LGD·5/9 (25 %). Топ-10-ын EAD-ийн хувийг параметрээр тааруулна (нийт EAD хэвээр). Стресс: PD × s (≤ 0.99).
   Нэг хүчин зүйлт загвар: дампуурал ⇔ √ρ·Z + √(1 − ρ)·ε < Φ⁻¹(PD) ⇔ U < Φ((Φ⁻¹(PD) − √ρ·Z)/√(1 − ρ)) (U ~ U(0, 1)); нөхцөлт PD-г зэрэглэл бүрт 1 удаа тооцно.
   Z-ийг давхаргажуулна (k-р туршилтад Φ⁻¹((k + u)/n), дараа нь холино), зээлдэгч бүрийн U-г латин гиперкубаар (n давхаргын дунд цэгийн санамсаргүй сэлгэлт) —
   EL-ийн симуляцын алдааг бууруулна. Z, U нь seed ба n-ээс л хамаарна (ρ, стресс өөрчлөхөд ижил тоонууд — CRN), тиймээс ρ-ийн нөлөө цэвэр харагдана.
   5 000 × 200 ≈ 30–50 мс (≤ 60 мс) — кадрт хуваахгүй. */
const RK = { N: 200, PD: [0.005, 0.01, 0.025, 0.06, 0.15], G: ["A", "B", "C", "D", "E"], GW: [0.15, 0.25, 0.3, 0.2, 0.1], GC: ["#16a34a", "#65a30d", "#ca8a04", "#ea580c", "#9f1239"],
  SEC: 0.4, EAD: 50, CV: 1, NB: 24, REP: 20 };
function rkPort(seed) {
  const R = rx(hash(seed, "pf")), g = [], e = [], s = [];
  for (let i = 0; i < RK.N; i++) { g.push(R.wpick(RK.GW)); e.push(R.logn(RK.EAD, RK.CV)); s.push(R() < RK.SEC ? 1 : 0); }
  return { g, e, s };
}
function rkSim(seed, p) {
  const P = rkPort(seed), n = [500, 2000, 5000].includes(+p.n) ? +p.n : 2000, rho = clamp(fin(+p.rho, 0.15), 0, 0.4), sr = Math.sqrt(rho), sq = Math.sqrt(1 - rho);
  const cf = clamp(fin(+p.conc, 20), 5, 50) / 100, ix = P.e.map((_, i) => i).sort((a, b) => P.e[b] - P.e[a] || a - b), tot = sum(P.e), t10 = sum(ix.slice(0, 10).map((i) => P.e[i]));
  const top = new Set(ix.slice(0, 10)), ka = cf * tot / t10, kb = (1 - cf) * tot / (tot - t10), E = P.e.map((v, i) => v * (top.has(i) ? ka : kb));
  const pd = RK.PD.map((q) => Math.min(0.99, q * clamp(fin(+p.stress, 1), 1, 3))), th = pd.map((q) => st.PhiInv(q)), lu = clamp(fin(+p.lgd, 45), 10, 90) / 100, ls = lu * 5 / 9;
  const le = E.map((v, i) => v * (P.s[i] ? ls : lu)), EL = sum(le.map((v, i) => v * pd[P.g[i]])), Rz = rx(hash(seed, "z", n)), Ru = rx(hash(seed, "u", n));
  const Z = Rz.shuffle(Array.from({ length: n }, (_, k) => st.PhiInv((k + Rz()) / n))), L = new Float64Array(n), cnt = new Int32Array(n), cp = new Float64Array(5 * n);
  for (let q = 0; q < 5; q++) for (let k = 0; k < n; k++) cp[q * n + k] = sq > 0 ? ncdf((th[q] - sr * Z[k]) / sq) : pd[q];
  const last = Array.from({ length: RK.REP }, (_, j) => ({ d: new Uint8Array(RK.N), l: 0, z: Z[n - RK.REP + j] })), pm = new Int32Array(n), k0 = n - RK.REP;
  for (let i = 0; i < RK.N; i++) { // зээлдэгч бүрийн U — латин гиперкуб: n давхаргын дунд цэгийг санамсаргүй сэлгэнэ
    for (let k = 0; k < n; k++) pm[k] = k; for (let k = n - 1; k > 0; k--) { const j = Math.floor(Ru() * (k + 1)), x = pm[k]; pm[k] = pm[j]; pm[j] = x; }
    const o = P.g[i] * n, v = le[i];
    for (let k = 0; k < n; k++) if ((pm[k] + 0.5) / n < cp[o + k]) { L[k] += v; cnt[k]++; if (k >= k0) last[k - k0].d[i] = 1; }
  }
  last.forEach((q, j) => { q.l = L[k0 + j]; });
  const S = Float64Array.from(L).sort(), a = [0.95, 0.99, 0.999].includes(+p.conf) ? +p.conf : 0.99, vi = Math.min(n - 1, Math.ceil(a * n) - 1), VaR = S[vi];
  const tail = S.subarray(vi), ES = tail.reduce((x, y) => x + y, 0) / tail.length, ELs = st.mean(Array.from(L)), sd = st.sd(Array.from(L));
  return { n, rho, a, P, E, pd, le, EL, ELs, sd, VaR, ES, EC: VaR - EL, L, S, cnt, last, tot, sh: cf, dm: st.mean(Array.from(cnt)), max: S[n - 1], q999: S[Math.min(n - 1, Math.ceil(0.999 * n) - 1)] };
}
function rkHist(R) { // [[шошго, тоо, өнгө] …]: 0…max(VaR·1.6, 99.9 %) ба сүүлийн баганад түүнээс их
  const hi = Math.max(R.VaR * 1.6, R.q999, 1e-9), w = hi / RK.NB, c = new Array(RK.NB).fill(0);
  for (const v of R.L) c[Math.min(RK.NB - 1, Math.floor(v / w))]++;
  return c.map((v, i) => [nfi(i * w), v, i * w >= R.VaR ? "#dc2626" : (i + 1) * w > R.VaR ? "#f59e0b" : "#2563eb"]);
}

M.risk = (X, K, B) => {
  const P = X.p, Y0 = 0.12; let seed = seed0(), R = null, key = "", t = 0, run = false;
  const par = () => ({ rho: P.rho, n: P.n, conf: P.conf, stress: P.stress, conc: P.conc, lgd: P.lgd });
  function calc() { const k = JSON.stringify([seed, par()]); if (k === key) return false; key = k; R = rkSim(seed, par()); return true; }
  // 3D: 20 × 10 шоо (өндөр ∝ EAD, өнгө — зэрэглэл; тоглуулах үед дампуурсан нь улаан), самбар
  K.put(K.plate(15.6, 7.6, "#d5dce6")); const cubes = K.inst(K.boxGeo(), RK.N, { r: 0.5 }), CXs = (i) => -5.7 + (i % 20) * 0.6, CZs = (i) => -1.6 + Math.floor(i / 20) * 0.6;
  const brd = K.board({ w: 7.4, h: 2.1, at: [0, 0, -3.3], y: 2.0, px: 1100, title: "Багцын эрсдэл", draw: (c, W, H) => drawBoard(c, W, H) });
  const cur = () => (R && t > 0 ? R.last[Math.min(RK.REP - 1, Math.floor(t - 1e-9))] : null);
  function cubesSet() {
    const mx = Math.max(...R.E), tr = cur();
    for (let i = 0; i < RK.N; i++) { const h = 0.08 + 1.4 * Math.sqrt(R.E[i] / mx); cubes.set(i, CXs(i), Y0, CZs(i), 0.46, h, 0.46);
      cubes.color(i, tr ? (tr.d[i] ? "#ef4444" : "#cbd5e1") : RK.GC[R.P.g[i]]); }
  }
  function drawBoard(c, W, H) {
    if (!R) return; const tr = cur(), k = tr ? Math.min(RK.REP, Math.floor(t - 1e-9) + 1) : 0;
    tx(c, tr ? `Туршилт ${R.n - RK.REP + k} / ${R.n}: Z = ${sgn(tr.z, 2)}` : `${R.n} туршилт · ρ = ${nf(R.rho, 2)}`, 24, 42, { s: 36, w: 800, c: HD, max: W - 48 });
    if (tr) { const nd = tr.d.reduce((a, b) => a + b, 0); tx(c, `Дампуурсан ${nd} · алдагдал ${M6(tr.l)}`, 24, 108, { s: 32, c: tr.l >= R.VaR ? "#b91c1c" : "#334155", max: W - 48 });
      tx(c, tr.l >= R.VaR ? `VaR (${pct(R.a, 1)})-аас давсан!` : `VaR ${M6(R.VaR)}-аас доош`, 24, 168, { s: 30, w: 700, c: tr.l >= R.VaR ? "#b91c1c" : "#15803d", max: W - 48 }); }
    else { tx(c, `EL ${M6(R.EL)} · VaR ${M6(R.VaR)} · ES ${M6(R.ES)}`, 24, 108, { s: 30, c: "#334155", max: W - 48 });
      tx(c, "«Симуляц ажиллуулах» — сүүлийн 20 туршилтыг тоглуулна", 24, 168, { s: 26, c: SUB, max: W - 48 }); }
    tx(c, "сургалтын зохиомол өгөгдөл", W - 20, H - 16, { s: 18, c: "#94a3b8", a: "right" });
  }
  function chart() {
    X.chartCfg({ x: "Багцын алдагдал, сая ₮ (бүлгийн доод хил)", y: "Туршилтын тоо", lines: [] }); X.bars(rkHist(R));
  }
  function ui() {
    const gs = RK.G.map((n, q) => { const I = R.E.map((_, i) => i).filter((i) => R.P.g[i] === q); return tr(`${n}: PD ${P1(R.pd[q])}`, `${I.length} зээлдэгч · EAD ${M6(sum(I.map((i) => R.E[i])))}`); });
    K.ui(tb(`Багц (${RK.N} зээлдэгч, EAD ${M6(R.tot)}; топ-10 ${P0(R.sh)})`, gs) + tb(`Алдагдлын тархалт (${R.n} туршилт)`, [tr("EL аналитик = Σ PD·LGD·EAD", M6(R.EL)),
      tr("EL симуляц", `${M6(R.ELs)} (${sgn((R.ELs / R.EL - 1) * 100, 1)} %)`), tr("σ", M6(R.sd)), tr(`VaR ${pct(R.a, 1)}`, M6(R.VaR)), tr("ES (VaR-аас цаашхи дундаж)", M6(R.ES)),
      tr("Эдийн засгийн капитал = VaR − EL", M6(R.EC), 1)]));
  }
  function verdict() {
    const r0 = rkSim(seed, { ...par(), rho: 0 }), r4 = rkSim(seed, { ...par(), rho: 0.4 });
    return `<b>Багцын алдагдал (${R.n} туршилт, ρ = ${nf(R.rho, 2)}):</b> EL ${esc(M6(R.EL))} (симуляц ${esc(M6(R.ELs))}), VaR ${pct(R.a, 1)} ${esc(M6(R.VaR))}, `
      + `ES ${esc(M6(R.ES))}, эдийн засгийн капитал ${esc(M6(R.EC))}.<br><b>Яагаад:</b> ρ = 0 үед дампуурал бие даасан тул олон зээлдэгчийн алдагдал дундажлагдаж VaR ${esc(M6(r0.VaR))}; `
      + `ρ = 0.4 үед нийтлэг хүчин зүйл Z муудахад олон зээлдэгч зэрэг дампуурч сүүл зузаарна — VaR ${esc(M6(r4.VaR))}. EL ρ-оос хамаарахгүй (${esc(M6(R.EL))}), `
      + `харин капитал нь сүүлийг даана${R.sh >= 0.3 ? `; топ-10 зээлдэгч EAD-ийн ${P0(R.sh)}-ийг эзэлж төвлөрөл эрсдэлийг нэмж байна` : ""}.`;
  }
  function draw(now) { calc(); cubesSet(); chart(); ui(); brd.dirty(); X.result(t >= RK.REP - 1e-6 ? verdict() : null); if (now) K.settle(); }
  const runBtn = () => X.act("run", { n: run ? "Түр зогсоох" : "Симуляц ажиллуулах", on: run, icon: run ? "pause" : "play" });
  return {
    title: "Зээлийн багцын эрсдэл: VaR, ES, эдийн засгийн капитал",
    goal: "200 зээлдэгчийн багцын алдагдлыг <b>нэг хүчин зүйлт Монте-Карло</b> загвараар тооцож, хамаарал ρ, стресс, төвлөрөл <b>VaR, ES, капитал</b>-д хэрхэн нөлөөлөхийг харна.",
    kit: ["200 зээлдэгчийн шоо (өндөр — EAD; өнгө — зэрэглэл A ногоон → E улаан)", "Тоглуулах үед дампуурсан нь улаан", "Эрсдэлийн самбар", "Алдагдлын гистограмм"],
    theory: "<p><b>Хүлээгдэх алдагдал:</b> EL = Σ PD·LGD·EAD — дундаж, үнэд (хүүнд) шингэнэ. <b>VaR<sub>α</sub></b> — α магадлалтай давахгүй алдагдал; <b>ES</b> — VaR-аас давсан "
      + "туршилтын дундаж; <b>эдийн засгийн капитал</b> = VaR − EL.</p><p><b>Нэг хүчин зүйлт загвар:</b> зээлдэгч i-ийн хөрөнгө A = √ρ·Z + √(1 − ρ)·ε; A < Φ⁻¹(PD) бол "
      + "дампуурна. Z — эдийн засгийн нийтлэг төлөв, ε — зээлдэгчийн өөрийн шок. Z өгөгдсөн үеийн нөхцөлт PD = Φ((Φ⁻¹(PD) − √ρ·Z)/√(1 − ρ)).</p>"
      + "<p>ρ = 0 бол алдагдал бараг хэвийн тархалттай, нарийн; ρ өсөхөд олон зээлдэгч зэрэг дампуурах магадлал өсч <b>сүүл зузаарна</b>. Төвлөрөл (топ-10-ын хувь) өндөр "
      + "бол цөөн том зээлдэгчийн дампуурал багцыг ганцаараа хөдөлгөнө.</p>",
    steps: ["Хамаарал ρ, туршилтын тоо, итгэх түвшинг сонгоно.", "Гистограмм, VaR (улаан баганууд), EL-ийн аналитик ба симуляцын утгыг харьцуулна.",
      "ρ-г 0-ээс 0.4 хүртэл өсгөж сүүл зузаарахыг ажиглана.", "Стресс (PD-г үржүүлэх), төвлөрөл, LGD-ийн нөлөөг шалгана.", "«Симуляц ажиллуулах» дарж сүүлийн 20 туршилтыг шоон дээр тоглуулна."],
    params: [{ k: "rho", n: "Хамаарал ρ", min: 0, max: 0.4, step: 0.01, v: 0.15, fmt: (v) => nf(v, 2) }, { k: "n", n: "Туршилтын тоо", opts: [[500, "500"], [2000, "2 000"], [5000, "5 000"]], v: 2000 },
      { k: "conf", n: "Итгэх түвшин", opts: [[0.95, "95 %"], [0.99, "99 %"], [0.999, "99.9 %"]], v: 0.99 }, { k: "stress", n: "Стресс: PD ×", min: 1, max: 3, step: 0.25, v: 1, fmt: (v) => nf(v, 2) },
      { k: "conc", n: "Төвлөрөл: топ-10-ын EAD", u: "%", min: 5, max: 50, step: 5, v: 20 }, { k: "lgd", n: "LGD (барьцаагүй)", u: "%", min: 20, max: 70, step: 5, v: 45 }],
    actions: [{ k: "run", n: "Симуляц ажиллуулах", icon: "play", pri: true }, { k: "new", n: "Шинэ багц", icon: "shuffle" }],
    chart: { x: "Багцын алдагдал, сая ₮", y: "Туршилтын тоо" },
    cols: [],
    view: B.stage(15.6, 7.6, { h: 3.4 }),
    reset() { seed = seed0(); key = ""; t = 0; run = false; runBtn(); draw(true); },
    onParam(k) { X.step(k === "rho" ? 2 : k === "n" || k === "conf" ? 1 : 3); if (calc() && t > 0) { t = 0; run = false; runBtn(); } draw(false); },
    onAction(k) {
      if (k === "run") { if (t >= RK.REP - 1e-6) t = 0; run = !run; runBtn(); X.step(4); draw(false); }
      else if (k === "new") { seed = seed0(); key = ""; t = 0; run = false; runBtn(); draw(true); }
    },
    tick(dt) {
      if (!run) return; const k0 = Math.floor(t); t = Math.min(RK.REP, t + dt * 2.5);
      if (Math.floor(t) !== k0 || t >= RK.REP) { cubesSet(); brd.dirty(); }
      if (t >= RK.REP - 1e-6) { run = false; runBtn(); X.result(verdict()); }
    },
    read() {
      const tr0 = cur();
      return [["EL: аналитик / симуляц", `${M6s(R.EL)} / ${M6s(R.ELs)}`, "₮"], ["σ (алдагдал)", M6(R.sd)], [`VaR ${pct(R.a, 1)}`, M6(R.VaR)], ["ES", M6(R.ES)], ["Эдийн засгийн капитал", M6(R.EC)],
        ["Дампуурал (дундаж)", nf(R.dm, 1), "зээлдэгч"], ["Тоглуулж буй туршилт", tr0 ? `${Math.min(RK.REP, Math.floor(t - 1e-9) + 1)} / ${RK.REP}: ${M6(tr0.l)}` : "—"]];
    },
    busy: () => run,
    snap: () => ({ seed, t: +t.toFixed(3), run }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = Math.floor(fin(+s.seed)); if (sd >= 1 && sd <= 4294967295) seed = sd; calc();
      t = clamp(fin(+s.t), 0, RK.REP); run = !!s.run && t < RK.REP - 1e-6; runBtn(); draw(true);
    },
  };
};
M.risk.model = { RK, port: rkPort, sim: rkSim, hist: rkHist };

BIZ.engine("fin", M);
})();
