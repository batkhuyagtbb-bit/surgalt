/* surgalt.mn — лабораторийн хөдөлгүүр «badm» (Бизнесийн удирдлага). Нийтлэг kit: lab-sim-bizk.js (SGBizKit) ← lab-sim-itk.js (SGLabKit).
   Туршилтын гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-bizk.js-ийн толгойд; дүрэм — tools/labdev/plan/spec-00-common.txt.
   firm    — [Т] компанийн удирдлагын 8 улирлын тоглоом, 4 баг: татах хүчний (MCI) эрэлт, нөөц, орлогын тайлан, баланс, мөнгөн урсгал, ROE
   compete — [Т] байршлын зураглал ба сегментийн өрсөлдөөн            (W1 нэмнэ)
   diffuse — [С] агентад суурилсан тархалт ба Бассын загвар            (W1 нэмнэ)
   startup — [С] жижиг бизнесийн алдагдалгүй цэг, мөнгөний нөөц        (W1 нэмнэ)
   strat   — [Т] бизнесийн багц ба туршлагын муруй                     (W1 нэмнэ)
   Бүтэц: горим бүр өөрийн «===== нэр =====» хэсэгт — цэвэр загвар (тогтмол, fix, init, ai, step …) + M.<нэр> = (X, K, B, sub) => инстанс.
   Цэвэр загварыг M.<нэр>.model-д хавсаргана (node-оор тест хийхэд; lab.js үүнийг хэрэглэхгүй). Файлын төгсгөлд BIZ.engine("badm", M) — нэг л удаа. */
(() => {
"use strict";
const KIT = window.SGLabKit, BIZ = window.SGBizKit; if (!KIT || !BIZ) return;
const { clamp, fin, nf, nfi, seed0, esc, pack } = KIT, { money, pct, sgn, game, mci, mnl, rx, npv, pmt, TEAM } = BIZ;
const M = {}, TN = ["Та", "Альфа", "Бета", "Гамма"], M6 = (v) => money(v * 1e6), M6s = (v) => money(v * 1e6, "");

/* ======================= firm — компанийн удирдлагын симуляц [Т] =======================
   Зах зээл M_t = 36 000·1.02^t·[0.95, 1, 1.05, 1.1][t mod 4]·(1 ± 3 % шуугиан). Татах хүч A_i = P^−2.5·(G_i + 20)^0.35·Q_i^0.8, хувь = MCI;
   G = 0.5·G₋₁ + маркетинг; Q = 1 + 0.35·ln(1 + ΣСХ/200). Борлуулалт = min(эрэлт, үйлдвэрлэл + нөөц); хангагдаагүй эрэлтийн 50 % нь нөөцтэй
   өрсөлдөгчид хувиар шилжинэ. Мөнгө — сая ₮, үнэ — мянга ₮/ш. Хувьсах өртөг 48 мянга ₮/ш (хүчин чадлын 90 %-иас дээш хэсэгт +30 %), тогтмол 150,
   хадгалалт 4 мянга ₮/ш, элэгдэл 40, зээлийн хүү 4 %/улирал, яаралтай зээл 8 %, татвар 10 % (сургалтын жишээ хувь). Нөөцийг жигнэсэн дундаж өртгөөр.
   Үнийн илтгэгчийг тодорхойлолтын −2.2-оос −2.5 болгосон: тэнцүү хувьтай үед үнэ +10 % → хувь −16.8 % (−2.2-д −14.9 %, шалгуур −15…−20 %). */
const FM = { N: 8, CAP: 12000, M0: 36000, SEA: [0.95, 1, 1.05, 1.1], EXP: [-2.5, 0.35, 0.8], VC: 48, FIX: 150, HOLD: 4, DEP: 40, IR: 0.04, OD: 0.08, TAX: 0.1,
  P0: { price: 100, prod: 9000, mkt: 80, rd: 40, loan: 0 } };
const firmFix = (d) => {
  const f = (k, a, b) => clamp(Math.round(fin(+d?.[k], FM.P0[k])), a, b);
  return { price: f("price", 60, 140), prod: f("prod", 0, FM.CAP), mkt: f("mkt", 0, 300), rd: f("rd", 0, 200), loan: f("loan", -200, 400) };
};
const firmInit = () => ({ tm: TN.map(() => ({ cash: 300, inv: 1000, iv: 48, ppe: 800, debt: 300, od: 0, cap: 848, re: 0, gw: 160, crd: 0, cum: 0, sh: 0.25, dsh: 0.25, ni: 0, last: { ...FM.P0 } })) });
const mkt0 = (t) => FM.M0 * 1.02 ** t * FM.SEA[t % 4];
// AI нь өмнөх улирлын world-ийг л харна: Альфа — өртгийн тэргүүлэгч, Бета — ялгаралт, Гамма — өмнөх улирлын тэргүүлэгчийг ±3 %-иар дуурайна
function firmAI(w, t, i, R) {
  const TM = w.tm, q = TM[i], ap = TM.reduce((a, z) => a + z.last.price, 0) / TM.length; let d;
  if (i === 1) d = { price: 0.94 * ap, mkt: 50, rd: 20 };
  else if (i === 2) d = { price: 1.1 * ap, mkt: 100, rd: 110 };
  else { let L = 0; TM.forEach((z, j) => { if (z.ni > TM[L].ni) L = j; }); const ld = TM[L].last, nz = () => 1 + 0.03 * (2 * R() - 1); d = { price: ld.price * nz(), mkt: ld.mkt * nz(), rd: ld.rd * nz() }; }
  d.prod = (mkt0(t) * q.dsh - q.inv) * 1.05; d.loan = q.cash < 60 ? 150 : q.cash > 700 && q.debt > 0 ? -100 : 0; return d;
}
function firmStep(w, D, t, R) {
  const TM = w.tm, n = TM.length, M0 = mkt0(t) * clamp(1 + 0.03 * R.g(), 0.92, 1.08), out = [], msg = [];
  TM.forEach((q, i) => { q.gw = 0.5 * q.gw + D[i].mkt; q.crd += D[i].rd; });
  const sh = mci(TM.map((q, i) => [D[i].price, q.gw + 20, 1 + 0.35 * Math.log(1 + q.crd / 200)]), FM.EXP), dem = sh.map((s) => M0 * s);
  const av = TM.map((q, i) => q.inv + D[i].prod), s1 = dem.map((d, i) => Math.min(d, av[i])), left = av.map((a, i) => a - s1[i]);
  const pool = 0.5 * dem.reduce((a, d, i) => a + d - s1[i], 0), ws = sh.map((s, i) => (left[i] > 1e-6 ? s : 0)), wt = ws.reduce((a, b) => a + b, 0);
  const sales = s1.map((v, i) => v + (wt > 0 ? Math.min(left[i], pool * ws[i] / wt) : 0)), tot = sales.reduce((a, b) => a + b, 0), dt = dem.reduce((a, b) => a + b, 0);
  TM.forEach((q, i) => {
    const d = D[i], vc = (FM.VC * Math.min(d.prod, 0.9 * FM.CAP) + FM.VC * 1.3 * Math.max(0, d.prod - 0.9 * FM.CAP)) / 1000, units = q.inv + d.prod, avg = units > 0 ? (q.iv + vc) / units : 0;
    const cogs = avg * sales[i], inv = units - sales[i], iv = Math.max(0, q.iv + vc - cogs), rev = d.price * sales[i] / 1000, hold = FM.HOLD * inv / 1000, dep = Math.min(FM.DEP, q.ppe);
    const iDebt = FM.IR * q.debt, iOd = FM.OD * q.od, ebt = rev - cogs - FM.FIX - d.mkt - d.rd - hold - dep - iDebt - iOd, tax = FM.TAX * Math.max(0, ebt), ni = ebt - tax, eq0 = q.cap + q.re;
    const loan = Math.max(d.loan, -Math.min(q.debt, Math.max(0, q.cash))), cfo = rev - vc - FM.FIX - d.mkt - d.rd - hold - iDebt - iOd - tax, od0 = q.od;
    let cash = q.cash + cfo + loan, od = q.od, odNew = 0;
    if (cash < 0) { odNew = -cash; od += odNew; cash = 0; } else if (od > 0) { const r = Math.min(cash, od); od -= r; cash -= r; } // мөнгө < 0 → торгуультай яаралтай зээл
    Object.assign(q, { cash, inv, iv, ppe: q.ppe - dep, debt: q.debt + loan, od, re: q.re + ni, cum: q.cum + ni, sh: tot > 0 ? sales[i] / tot : 1 / n, dsh: dt > 0 ? dem[i] / dt : 1 / n, ni, last: { ...d } });
    const eq = q.cap + q.re, assets = cash + iv + q.ppe, liab = q.debt + od;
    out.push({ price: d.price, prod: d.prod, mkt: d.mkt, rd: d.rd, loan, dem: dem[i], sales: sales[i], lost: dem[i] - s1[i], inv, share: q.sh, rev, cogs, vc, hold, dep, int: iDebt + iOd, iod: iOd,
      tax, ebt, ni, cash, iv, ppe: q.ppe, debt: q.debt, od, eq, assets, liab, cfo, cff: loan + od - od0, roe: eq0 > 1 ? ni * 4 / eq0 : 0, cum: q.cum, gap: assets - liab - eq });
    if (odNew > 0.5) msg.push(`${TN[i]}: мөнгө дутаж ${M6(odNew)} яаралтай зээл авав (8 %)`);
    if (dem[i] - s1[i] > 200) msg.push(`${TN[i]}: нөөц дутаж ${nfi(dem[i] - s1[i])} ш эрэлт бусдад шилжлээ`);
  });
  return { world: w, out, msg };
}

M.firm = (X, K, B) => {
  const G = game({ rounds: FM.N, teams: TN, init: firmInit, fix: firmFix, ai: firmAI, step: firmStep });
  const KP = [{ k: "cum", n: "Хуримтлагдсан ашиг", s: "Оноо", f: M6s, u: "сая ₮" }, { k: "share", n: "Зах зээлийн хувь", s: "Хувь", f: (v) => pct(v, 1), u: "%", cv: (v) => v * 100 },
    { k: "ni", n: "Цэвэр ашиг (улирлын)", s: "Ашиг", f: M6s, u: "сая ₮" }, { k: "cash", n: "Мөнгө", s: "Мөнгө", f: M6s, u: "сая ₮" }, { k: "rev", n: "Орлого", f: M6s, u: "сая ₮" },
    { k: "roe", n: "ROE (жилчилсэн)", f: (v) => pct(v, 0), u: "%", cv: (v) => v * 100 }];
  const R = B.round(G, { unit: "улирал", kpis: KP, lead: "cum", show: ["share", "ni", "cash", "cum"], at: [0, 0, -3.05], w: 9.4, h: 3.9, y: 2.05, title: "Онооны самбар",
    row: (i) => { const o = G.hist[i].out[0]; return [i + 1, o.price, o.prod, o.mkt, o.rd, Math.round(o.sales), +(o.share * 100).toFixed(1), Math.round(o.ni), Math.round(o.cash)]; } });
  // 3D: 4 үйлдвэр, борлуулалтаар ачаалагдах ачааны машин, зах зээлийн хувийн багана, ард нь онооны самбар
  const XS = [-5.85, -1.95, 1.95, 5.85], TZ = 1.05, Y0 = 0.12; K.put(K.plate(16, 7.2, "#d5dce6")); // Y0 — хавтангийн дээд гадарга
  const fac = XS.map((x, i) => K.put(B.factory({ c: TEAM[i] }), x, Y0, -0.75)), trk = XS.map((x, i) => K.put(B.truck({ c: TEAM[i] }), x - 0.75, Y0, TZ, -Math.PI / 2));
  const bars = B.bars3d({ n: 4, w: 0.6, d: 0.6, gap: 3.3, h: 2, max: 0.5, at: [0.85, Y0, 1.3], vals: true, fmt: (v) => pct(v, 0) });
  let drive = 0;
  const kpiOf = () => KP.find((q) => q.k === X.p.kpi) ? X.p.kpi : "cum";
  const rankMe = () => G.rank("cum").indexOf(0) + 1;
  function ui() {
    const P = X.p, mg = P.price - FM.VC, fc = FM.FIX + P.mkt + P.rd + FM.DEP, o = G.out()?.[0], q = G.world.tm[0];
    const tr = (n, v, b) => `<tr${b ? ' style="font-weight:800;border-top:1px solid #cbd5e1"' : ""}><td>${esc(n)}</td><td style="text-align:right;white-space:nowrap">${esc(v)}</td></tr>`;
    const tb = (cap, rows) => `<table style="width:100%;border-collapse:collapse;margin:6px 0"><caption style="text-align:left;font-weight:800;padding:2px 0">${esc(cap)}</caption>${rows.join("")}</table>`;
    let h = `<p style="margin:0 0 4px"><b>Төлөвлөж буй шийдвэр:</b> нэгжийн ахиу ашиг ${nf(mg)} мянга ₮ (${pct(mg / P.price, 0)}); тогтмол + маркетинг + СХ + элэгдэл = ${esc(M6(fc))}`
      + ` → алдагдалгүй цэг ≈ <b>${mg > 0 ? nfi(fc * 1000 / mg) + " ш" : "хүрэхгүй"}</b>.</p>`;
    if (o) h += tb(`${G.t}-р улирлын орлогын тайлан (Та)`, [tr("Борлуулалтын орлого", M6(o.rev)), tr("Борлуулсан бүтээгдэхүүний өртөг", M6(-o.cogs)), tr("Тогтмол зардал", M6(-FM.FIX)),
      tr("Маркетинг", M6(-o.mkt)), tr("Судалгаа, хөгжүүлэлт", M6(-o.rd)), tr("Нөөц хадгалалт", M6(-o.hold)), tr("Элэгдэл", M6(-o.dep)), tr("Хүүгийн зардал", M6(-o.int)), tr("Татвар (10 %)", M6(-o.tax)),
      tr("Цэвэр ашиг", M6(o.ni), 1)]) + tb("Мөнгөн урсгал", [tr("Үйл ажиллагааны", M6(o.cfo)), tr("Санхүүжилтийн (зээл ±)", M6(o.cff)), tr("Цэвэр өөрчлөлт", M6(o.cfo + o.cff), 1)]);
    h += tb(`Баланс (${G.t ? G.t + "-р улирлын эцэст" : "эхлэл"})`, [tr("Мөнгө", M6(q.cash)), tr(`Бараа материал (${nfi(q.inv)} ш)`, M6(q.iv)), tr("Үндсэн хөрөнгө", M6(q.ppe)), tr("Актив", M6(q.cash + q.iv + q.ppe), 1),
      tr("Зээл", M6(q.debt)), tr("Яаралтай зээл", M6(q.od)), tr("Өөрийн хөрөнгө", M6(q.cap + q.re)), tr("Өр + өөрийн хөрөнгө", M6(q.debt + q.od + q.cap + q.re), 1)]);
    K.ui(h);
  }
  function verdict() {
    const H = G.hist, me = H.map((h) => h.out[0]), sum = (f) => me.reduce((a, o) => a + f(o), 0), rk = rankMe(), ld = G.rank("cum")[0], last = me[me.length - 1];
    const lost = sum((o) => o.lost), lostM = sum((o) => o.lost * Math.max(0, o.price - FM.VC) / 1000), hold = sum((o) => o.hold), iod = sum((o) => o.iod), dem = sum((o) => o.dem);
    const ap = sum((o) => o.price) / me.length, op = H.reduce((a, h) => a + h.out.slice(1).reduce((b, o) => b + o.price, 0) / 3, 0) / H.length, sh = sum((o) => o.share) / me.length;
    const am = sum((o) => o.mkt) / me.length, om = H.reduce((a, h) => a + h.out.slice(1).reduce((b, o) => b + o.mkt, 0) / 3, 0) / H.length;
    let why;
    if (lost > 0.02 * dem && lostM >= Math.max(hold, iod)) why = `нөөц дутсанаас ${nfi(lost)} ш эрэлт (${pct(lost / dem, 0)}) өрсөлдөгчдөд шилжиж,`
      + ` ойролцоогоор ${M6(lostM)} ахиу ашиг алдсан — үйлдвэрлэлээ эрэлтийн таамгаас доош тавьжээ.`;
    else if (hold > 25 && hold >= iod) why = `илүүдэл нөөц хадгалахад ${M6(hold)} зарцуулсан — үйлдвэрлэл эрэлтээс давжээ (нэгж бүр улиралд 4 мянга ₮).`;
    else if (iod > 8) why = `мөнгө дутаж 8 %-ийн яаралтай зээлийн хүүд ${M6(iod)} төлсөн — зээлээ эрт авах нь хямд.`;
    else why = `таны дундаж үнэ ${nf(ap, 0)} мянга ₮ нь өрсөлдөгчдийн ${nf(op, 0)}-аас ${sgn((ap / op - 1) * 100, 0)} %, маркетинг ${nf(am, 0)} (бусад ${nf(om, 0)}) сая ₮ байсан;`
      + ` үнийн мэдрэмж −2.5 тул хувь дунджаар ${pct(sh)} болж, нэгжийн ахиу ашиг ${pct((ap - FM.VC) / ap, 0)} байлаа.`;
    return `<b>Тоглоом дууслаа: ${rk}-р байр.</b> Хуримтлагдсан ашиг ${esc(M6(last.cum))}${rk > 1 ? ` (тэргүүлэгч ${TN[ld]}: ${esc(M6(G.out()[ld].cum))})` : ""}.<br>`
      + `Дундаж зах зээлийн хувь ${pct(sh)}, сүүлийн улирлын ROE ${pct(last.roe, 0)}, мөнгө ${esc(M6(last.cash))}.<br>`
      + `Баланс улирал бүр тэнцсэн: актив ${esc(M6(last.assets))} = өр ${esc(M6(last.liab))} + өөрийн хөрөнгө ${esc(M6(last.eq))}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) {
    const o = G.out(), tm = G.world.tm; bars.set(tm.map((q) => q.sh), TN); if (now) { bars.settle(); drive = 0; trk.forEach((t) => { t.g.position.z = TZ; }); }
    fac.forEach((f, i) => f.smoke((o ? o[i].prod : FM.P0.prod) > 0)); trk.forEach((t, i) => t.load(o ? o[i].sales / FM.CAP : 0.6));
    R.sync(kpiOf()); ui(); X.result(G.done ? verdict() : null);
  }
  return {
    title: "Компанийн удирдлага: 8 улирлын шийдвэр",
    goal: "Дөрвөн компани нэг зах зээлд 8 улирал өрсөлдөнө. Үнэ, үйлдвэрлэл, маркетинг, судалгаа хөгжүүлэлт, зээлийн шийдвэрээ улирал бүр гаргаж, <b>хуримтлагдсан цэвэр ашгаар</b> тэргүүлэхийг зорино.",
    kit: ["4 үйлдвэр (Та, Альфа, Бета, Гамма) — ачааны машин нь борлуулалтаар ачаалагдана", "Зах зээлийн хувийн 3D багана", "Онооны самбар", "Орлогын тайлан, баланс, мөнгөн урсгал"],
    theory: "<p><b>Эрэлт:</b> M<sub>t</sub> = 36 000·1.02<sup>t</sup>·улирлын коэффициент [0.95; 1; 1.05; 1.1]. Хувь нь татах хүчний (MCI) загвараар: "
      + "A<sub>i</sub> = P<sub>i</sub><sup>−2.5</sup>·(G<sub>i</sub> + 20)<sup>0.35</sup>·Q<sub>i</sub><sup>0.8</sup>, хувь<sub>i</sub> = A<sub>i</sub> / ΣA. "
      + "Сурталчилгааны нэр хүнд G = 0.5·G<sub>−1</sub> + маркетинг (хагас нь улирал бүр мартагдана); чанар Q = 1 + 0.35·ln(1 + ΣСХ / 200).</p>"
      + "<p><b>Нөөц:</b> борлуулалт = min(эрэлт, үйлдвэрлэл + нөөц); дутсан эрэлтийн 50 % нь нөөцтэй өрсөлдөгчид шилжинэ. Хүчин чадлын 90 %-иас (10 800 ш) дээш "
      + "үйлдвэрлэсэн нэгж бүр 30 % илүү өртөгтэй.</p><p><b>Санхүү:</b> цэвэр ашиг = орлого − борлуулсан бүтээгдэхүүний өртөг − тогтмол (150) − маркетинг − СХ − хадгалалт − элэгдэл (40) − хүү − татвар (10 %). "
      + "Мөнгө хасах руу орвол 8 %-ийн яаралтай зээл автоматаар авна. <b>Актив = өр + өөрийн хөрөнгө</b> улирал бүр тэнцэнэ. ROE = 4·цэвэр ашиг / өөрийн хөрөнгө.</p>"
      + "<p><b>Ахиу ашиг ба алдагдалгүй цэг:</b> Q<sub>BEP</sub> = тогтмол зардал / (P − V). Үнэ өсгөхөд нэгжийн ахиу ашиг өсөх ч хувь буурна — оновчтой үнэ нь P* ≈ V·e / (e − 1), "
      + "e = 2.5·(1 − хувь).</p>",
    steps: ["Үнэ, үйлдвэрлэл, маркетинг, судалгаа хөгжүүлэлт, зээлийн шийдвэрээ гулсуураар тохируулна.", "«Үеийг явуулах» дарж улирлыг тоглуулаад онооны самбар, санхүүгийн тайланг уншина.",
      "Графикийн үзүүлэлтийг (хувь, мөнгө, ROE …) сольж өрсөлдөгчидтэй харьцуулна.", "Нөөц дутсан эсвэл хэт их үлдсэн бол дараагийн улирлын үйлдвэрлэлээ засна.",
      "«Буцаах»-аар нэг улирлыг буцааж өөр шийдвэр туршина.", "8 улирлыг дуусгаж, байр, хуримтлагдсан ашгийн дүгнэлтийг уншина."],
    params: [{ k: "price", n: "Үнэ", u: "мянга ₮", min: 60, max: 140, step: 1, v: 100 }, { k: "prod", n: "Үйлдвэрлэх хэмжээ", u: "ш", min: 0, max: FM.CAP, step: 100, v: 9000 },
      { k: "mkt", n: "Маркетинг", u: "сая ₮", min: 0, max: 300, step: 5, v: 80 }, { k: "rd", n: "Судалгаа, хөгжүүлэлт", u: "сая ₮", min: 0, max: 200, step: 5, v: 40 },
      { k: "loan", n: "Зээл авах (+) / төлөх (−)", u: "сая ₮", min: -200, max: 400, step: 10, v: 0 }, { k: "kpi", n: "Графикийн үзүүлэлт", opts: KP.map((q) => [q.k, q.n]), v: "cum" }],
    actions: R.actions,
    chart: { x: "Улирал (1–8)", y: "Хуримтлагдсан ашиг, сая ₮", type: "both", series: TN.map((n, i) => ({ n, c: TEAM[i] })), xr: [1, FM.N] },
    cols: ["Улирал", "Үнэ, мян₮", "Үйлдвэрлэл, ш", "Маркетинг, сая₮", "СХ, сая₮", "Борлуулалт, ш", "Хувь, %", "Цэвэр ашиг, сая₮", "Мөнгө, сая₮"],
    view: B.stage(16, 7.2, { h: 6 }),
    reset() { G.reset(seed0()); draw(true); },
    onParam(k) { if (k === "kpi") { R.chart(kpiOf()); X.step(2); } else { X.step(0); ui(); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play({ price: X.p.price, prod: X.p.prod, mkt: X.p.mkt, rd: X.p.rd, loan: X.p.loan })[0]; X.step(0); X.step(1); if (G.t >= 4) X.step(3); if (G.done) X.step(5);
        draw(false); drive = 1; X.note(`${G.t}-р улирал: цэвэр ашиг ${M6(o.ni)}, хувь ${pct(o.share)}, байр ${rankMe()}/4`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах улирал алга"); return; } X.step(4); draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    tick(dt) { if (drive <= 0) return; drive = Math.max(0, drive - dt / 2.4); const z = TZ + 2.1 * Math.sin(Math.PI * (1 - drive)); trk.forEach((t) => { t.g.position.z = z; }); },
    read() {
      const q = G.world.tm[0], o = G.out()?.[0];
      return [["Улирал", `${G.t} / ${FM.N}`], ["Хуримтлагдсан ашиг", M6(q.cum)], ["Зах зээлийн хувь", pct(q.sh)], ["Мөнгө", M6(q.cash)], ["Нөөц", nfi(q.inv), "ш"],
        ["ROE (жилчилсэн)", o ? pct(o.roe, 0) : "—"], ["Байр", G.t ? `${rankMe()} / 4` : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else R.chart(kpiOf()); },
  };
};
M.firm.model = { FM, fix: firmFix, init: firmInit, ai: firmAI, step: firmStep, teams: TN };

/* ======================= compete — W1 ======================= */
/* Байршлын зураглал [Т], 6 жил, 4 баг. x — гүйцэтгэл 0–10, y — хэмжээ 0–10. 3 сегментийн хүслийн цэг жил бүр (+0.5, −0.3)·хурд шилжиж, хэмжээ
   5/8/12 %-иар өснө. U = −1.2·зай² − β·(P − P_ref)/P_ref + 1.5·танигдалт + 1.0·хүртээмж − 0.3·нас; сегмент бүрд MNL + «худалдан авахгүй» сонголт
   (U₀ = 0.8) — хол бүтээгдэхүүний хувь ≈ 0 (log авахгүй), хоёр сегментийн дунд «гацсан» бүтээгдэхүүн exp-ийн гүдгэрээс болж аль алинд нь сул.
   Танигдалт′ = 0.7·aw + (1 − 0.7·aw)·(1 − e^(−сурталчилгаа/60)); хүртээмж ижил хэлбэрээр борлуулалтын сүлжээний зардлаас. Шилжилт ≤ 1.5 нэгж/жил:
   kit-ийн fix(dec) world-ийг харахгүй тул хязгаарыг step-д тавив (AI, тоглогч, дахин тоглуулалт ижил); СХ = 30 сая·зай². Нас′ = нас·(1 − 0.5·шилжилт/1.5) + 1.
   Нэгжийн өртөг 5 + 1.1·x + 0.7·(10 − y) мянга ₮, тогтмол 120 сая/жил (сургалтын жишээ). */
const CP = { N: 6, MV: 1.5, RD: 30, U0: 0.8, FIX: 120, P0: { perf: 4, size: 6, price: 26, promo: 50, sales: 50 },
  SEG: [{ n: "Хэмнэлттэй", x: 2, y: 8, v: 0.5, g: 0.05, m: 90000, pr: 20, b: 6, c: "#0891b2" }, { n: "Дунд", x: 4.5, y: 5.5, v: 0.8, g: 0.08, m: 70000, pr: 28, b: 4, c: "#7c3aed" },
    { n: "Дээд", x: 6.5, y: 3, v: 1, g: 0.12, m: 40000, pr: 38, b: 2.5, c: "#ca8a04" }] };
const cpIdeal = (w, j, t) => { const s = CP.SEG[j]; return [clamp(w.sx[j] + 0.5 * s.v * t, 0, 10), clamp(w.sy[j] - 0.3 * s.v * t, 0, 10)]; };
const cpCost = (x, y) => 5 + 1.1 * x + 0.7 * (10 - y);
const cpFix = (d) => { const f = (k, a, b, q = 1) => clamp(Math.round(fin(+d?.[k], CP.P0[k]) / q) * q, a, b);
  return { perf: +f("perf", 0, 10, 0.1).toFixed(1), size: +f("size", 0, 10, 0.1).toFixed(1), price: f("price", 10, 60, 0.5), promo: f("promo", 0, 150, 5), sales: f("sales", 0, 150, 5) }; };
const cpInit = (R) => ({ sx: CP.SEG.map((s) => +(s.x + (R() - 0.5) * 0.4).toFixed(2)), sy: CP.SEG.map((s) => +(s.y + (R() - 0.5) * 0.4).toFixed(2)),
  tm: [[4, 6], [2, 8], [6.5, 3], [3.2, 6.8]].map(([x, y]) => ({ x, y, x0: x, y0: y, aw: 0.45, acc: 0.45, age: 1.5, cum: 0, sh: 0.25, ni: 0, rd: 0, mv: 0 })) });
// AI өмнөх жилийн world-ийг л харна (хүслийн цэгийн шилжилт олон нийтэд мэдэгдэх судалгаа): Альфа — Хэмнэлттэйд хямдаар, Бета — Дээдийг
// хагас жилээр урьдчилан, Гамма — Дунд руу жилд ≤ 1 нэгжээр (хоцорч гацах эрсдэлтэй)
function cpAI(w, t, i, R) {
  const q = w.tm[i], nz = () => 1 + 0.03 * (2 * R() - 1);
  if (i === 1) { const [x, y] = cpIdeal(w, 0, t); return { perf: x, size: y, price: Math.max(cpCost(x, y) * 1.3, CP.SEG[0].pr * 0.92), promo: 40, sales: 70 }; }
  if (i === 2) { const [x, y] = cpIdeal(w, 2, t + 0.5); return { perf: x, size: y, price: CP.SEG[2].pr * 1.05 * nz(), promo: 70, sales: 50 }; }
  const [x, y] = cpIdeal(w, 1, t), dx = x - q.x, dy = y - q.y, L = Math.hypot(dx, dy), k = L > 1 ? 1 / L : 1;
  return { perf: q.x + dx * k, size: q.y + dy * k, price: CP.SEG[1].pr * nz(), promo: 50 * nz(), sales: 50 * nz() };
}
function cpStep(w, D, t, R) {
  const TM = w.tm, out = [], msg = [], units = [0, 0, 0, 0], ss = [];
  TM.forEach((q, i) => {
    const d = D[i]; let dx = d.perf - q.x, dy = d.size - q.y; const L = Math.hypot(dx, dy), k = L > CP.MV ? CP.MV / L : 1; dx *= k; dy *= k; const mv = Math.hypot(dx, dy);
    Object.assign(q, { x: +clamp(q.x + dx, 0, 10).toFixed(4), y: +clamp(q.y + dy, 0, 10).toFixed(4), rd: CP.RD * mv * mv, mv, age: q.age * (1 - 0.5 * Math.min(1, mv / CP.MV)) + 1,
      aw: 0.7 * q.aw + (1 - 0.7 * q.aw) * (1 - Math.exp(-d.promo / 60)), acc: 0.7 * q.acc + (1 - 0.7 * q.acc) * (1 - Math.exp(-d.sales / 60)) });
    if (i === 0 && k < 1) msg.push(`Та: шилжилтийг ${CP.MV} нэгжээр хязгаарлав, СХ ${M6(q.rd)}`);
  });
  CP.SEG.forEach((S, j) => {
    const [ix, iy] = cpIdeal(w, j, t), M = S.m * (1 + S.g) ** t * clamp(1 + 0.04 * R.g(), 0.9, 1.1);
    const u = TM.map((q, i) => -1.2 * ((q.x - ix) ** 2 + (q.y - iy) ** 2) - S.b * (D[i].price - S.pr) / S.pr + 1.5 * q.aw + q.acc - 0.3 * q.age);
    const sh = mnl([CP.U0, ...u]).slice(1); ss.push(sh); sh.forEach((v, i) => { units[i] += M * v; });
  });
  const tot = units.reduce((a, b) => a + b, 0);
  TM.forEach((q, i) => {
    const d = D[i], uc = cpCost(q.x, q.y), rev = d.price * units[i] / 1000, cogs = uc * units[i] / 1000, ni = rev - cogs - CP.FIX - d.promo - d.sales - q.rd;
    const ds = CP.SEG.map((_, j) => { const [ix, iy] = cpIdeal(w, j, t); return Math.hypot(q.x - ix, q.y - iy); }), near = ds.indexOf(Math.min(...ds));
    Object.assign(q, { cum: q.cum + ni, ni, sh: tot > 0 ? units[i] / tot : 0.25 });
    out.push({ perf: q.x, size: q.y, price: d.price, promo: d.promo, sales: d.sales, rd: q.rd, mv: q.mv, units: units[i], share: q.sh, rev, cogs, uc, ni, cum: q.cum,
      aw: q.aw, acc: q.acc, age: q.age, dist: ds[near], near, d0: ds[0], d1: ds[1], d2: ds[2], s0: ss[0][i], s1: ss[1][i], s2: ss[2][i] });
  });
  const lo = out.reduce((b, o, i) => (o.ni < out[b].ni ? i : b), 0); if (out[lo].ni < 0) msg.push(`${TN[lo]}: ${M6(out[lo].ni)} алдагдал — ${CP.SEG[out[lo].near].n} сегментээс ${nf(out[lo].dist, 1)} зайтай`);
  return { world: w, out, msg };
}

M.compete = (X, K, B) => {
  const T3 = K.T, G = game({ rounds: CP.N, teams: TN, init: cpInit, fix: cpFix, ai: cpAI, step: cpStep });
  const KP = [{ k: "cum", n: "Хуримтлагдсан ашиг", s: "Оноо", f: M6s, u: "сая ₮" }, { k: "share", n: "Зах зээлийн хувь", s: "Хувь", f: (v) => pct(v, 1), u: "%", cv: (v) => v * 100 },
    { k: "ni", n: "Жилийн ашиг", s: "Ашиг", f: M6s, u: "сая ₮" }, { k: "dist", n: "Ойрын хүслийн цэг хүртэлх зай", s: "Зай", f: (v) => nf(v, 2), u: "нэгж", up: false },
    { k: "aw", n: "Танигдалт", f: (v) => pct(v, 0), u: "%", cv: (v) => v * 100 }];
  const R = B.round(G, { unit: "жил", kpis: KP, lead: "cum", show: ["share", "ni", "dist", "cum"], at: [0, 0, -3.05], w: 9.4, h: 3.9, y: 2.05, title: "Онооны самбар",
    row: (i) => { const o = G.hist[i].out[0];
      return [String(i + 1), o.perf, o.size, o.price, o.promo, o.sales, Math.round(o.rd), Math.round(o.units), +(o.share * 100).toFixed(1), Math.round(o.ni), Math.round(o.cum)]; } });
  // 3D: ширээн дээрх зураглал (1 нэгж = 1 дм өргөнөөр, 0.58 дм гүнээр), сегментийн тойрог (жижиг нь — ирэх жилийнх), 4 бүтээгдэхүүний шон (өндөр ∝ хувь), мөр
  const Y0 = 0.12, TY = Y0 + 0.03, MX = (v) => -7.2 + v, MZ = (v) => 2.9 - 0.58 * v, flat = (m, x, z, y = TY + 0.01) => { m.rotation.x = -Math.PI / 2; return K.put(m, x, y, z); };
  K.put(K.plate(16, 7.2, "#d5dce6"));
  K.put(K.sculpt("cmgrid", (s) => { s.box(10.3, 0.02, 6.1, 0, 0, 0, "#f8fafc");
    for (let i = 0; i <= 10; i++) s.box(0.025, 0.01, 5.8, -5 + i, 0.02, 0, i % 5 ? "#cbd5e1" : "#94a3b8").box(10, 0.01, 0.025, 0, 0.02, -2.9 + 0.58 * i, i % 5 ? "#cbd5e1" : "#94a3b8"); }), -2.2, Y0, 0);
  flat(K.text("Гүйцэтгэл →", { h: 0.3, size: 56, color: "#334155" }), -2.2, 3.3);
  const ya = K.text("Хэмжээ →", { h: 0.3, size: 56, color: "#334155" }); ya.rotation.set(-Math.PI / 2, 0, Math.PI / 2); K.put(ya, -7.55, TY + 0.01, 0);
  const ringG = K.geo("cmring", () => new T3.TorusGeometry(1, 0.05, 8, 48).rotateX(Math.PI / 2));
  const rings = CP.SEG.map((S) => { const m = K.put(K.mesh(ringG, X.mat(S.c, { e: S.c, ei: 0.45 }))), nx = K.put(K.mesh(ringG, X.mat(S.c, { op: 0.5 })));
    m.scale.set(1, 1, 0.58); nx.scale.set(0.3, 1, 0.3 * 0.58); return { m, nx, lb: flat(K.text(S.n, { h: 0.34, size: 56, color: S.c, bg: "#ffffff" }), 0, 0) }; });
  const plan = K.put(K.mesh(ringG, X.mat(TEAM[0], { op: 0.55 }))); plan.scale.set(0.42, 1, 0.42 * 0.58);
  const poles = TEAM.map((c, i) => {
    const g = new T3.Group(), rod = K.mesh(K.rodGeo(), c), top = K.mesh(K.ballGeo(), c), lb = K.text(TN[i], { h: 0.24, size: 56, color: "#0f172a", bg: "#ffffff" });
    const base = K.mesh(K.geo("cmdisc", () => new T3.CylinderGeometry(0.26, 0.3, 0.05, 24).translate(0, 0.025, 0)), c); rod.scale.set(0.08, 1, 0.08); top.scale.setScalar(0.19);
    g.add(base, rod, top, lb); K.put(g); return { g, rod, top, lb, h: 0.5, tr: K.trace(CP.N + 1, c, 0.03) };
  });
  const setH = (p, h) => { p.h = h; p.rod.scale.y = h; p.top.position.y = h; p.lb.position.y = h + 0.4; };
  const bars = B.bars3d({ n: 4, w: 0.55, d: 0.55, gap: 0.45, h: 2, at: [5.45, Y0, 1.1], vals: true, fmt: (v) => nf(v, 0), lh: 0.36 });
  flat(K.text("Хуримтлагдсан ашиг, сая ₮", { h: 0.26, size: 56, color: "#334155" }), 5.45, 2.75);
  const kpiOf = () => (X.p.kpi === "map" || KP.some((q) => q.k === X.p.kpi) ? X.p.kpi : "cum");
  const rankMe = () => G.rank("cum").indexOf(0) + 1, cur = () => Math.min(G.t, CP.N - 1);
  // хэрэглэгчийн төлөвлөж буй шилжилт (step-ийн хязгаартай ижил)
  function planned() { const q = G.world.tm[0], d = cpFix(X.p); let dx = d.perf - q.x, dy = d.size - q.y; const L = Math.hypot(dx, dy), k = L > CP.MV ? CP.MV / L : 1;
    return { x: clamp(q.x + dx * k, 0, 10), y: clamp(q.y + dy * k, 0, 10), mv: L * k, cut: k < 1, d }; }
  function mapChart() {
    X.chartCfg({ x: "Гүйцэтгэл (0–10)", y: "Хэмжээ (0–10)", type: "both", xr: [0, 10], yr: [0, 10], lines: null, series: [...CP.SEG.map((S) => ({ n: S.n, c: S.c })), ...TN.map((n, i) => ({ n, c: TEAM[i] }))] });
    CP.SEG.forEach((_, j) => X.plotSet(j, Array.from({ length: cur() + 1 }, (_, t) => cpIdeal(G.world, j, t))));
    G.world.tm.forEach((q, i) => X.plotSet(3 + i, [[q.x0, q.y0], ...G.hist.map((h) => [h.out[i].perf, h.out[i].size])]));
  }
  const chart = () => { const k = kpiOf(); if (k === "map") mapChart(); else { X.chartCfg({ yr: undefined, lines: null }); R.chart(k); } };
  function ui() {
    const w = G.world, q = w.tm[0], pl = planned(), uc = cpCost(pl.x, pl.y), t = cur();
    const td = (v, b) => `<td style="text-align:right;white-space:nowrap${b ? ";font-weight:800" : ""}">${esc(v)}</td>`;
    let h = `<p style="margin:0 0 4px"><b>${G.done ? "Тоглоом дууссан" : `${G.t + 1}-р жилийн зах зээлийн судалгаа`}</b> (сургалтын зохиомол өгөгдөл)</p>`
      + `<table style="width:100%;border-collapse:collapse;margin:4px 0"><tr><th style="text-align:left">Сегмент</th><th>Хүслийн цэг</th><th>Хэмжээ, мян ш</th><th>P<sub>ref</sub></th><th>β</th><th>Зай</th></tr>`;
    CP.SEG.forEach((S, j) => { const [ix, iy] = cpIdeal(w, j, t), dd = Math.hypot(pl.x - ix, pl.y - iy);
      h += `<tr><td style="color:${S.c};font-weight:800">${esc(S.n)}</td>${td(nf(ix, 1) + "; " + nf(iy, 1))}${td(nf(S.m * (1 + S.g) ** t / 1000, 0))}${td(nf(S.pr, 0))}${td(nf(S.b, 1))}${td(nf(dd, 2), dd < 1)}</tr>`; });
    h += `</table><p style="margin:4px 0 0"><b>Төлөвлөж буй байрлал:</b> (${nf(q.x, 1)}; ${nf(q.y, 1)}) → (${nf(pl.x, 1)}; ${nf(pl.y, 1)}), шилжилт ${nf(pl.mv, 2)} нэгж`
      + `${pl.cut ? " — <b>1.5 нэгжээр хязгаарлагдана</b>" : ""}; СХ ≈ ${esc(M6(CP.RD * pl.mv * pl.mv))}. Нэгжийн өртөг ${nf(uc, 1)} мянга ₮ → ахиу ашиг <b>${nf(pl.d.price - uc, 1)}</b> мянга ₮/ш.</p>`;
    K.ui(h);
  }
  function verdict() {
    const me = G.hist.map((h) => h.out[0]), n = me.length, avg = (f) => me.reduce((a, o) => a + f(o), 0) / n, rk = rankMe(), ld = G.rank("cum")[0], last = me[n - 1];
    const stuck = me.filter((o) => { const d = [o.d0, o.d1, o.d2].sort((a, b) => a - b); return d[0] > 0.6 && d[1] - d[0] < 0.8; }).length, aD = avg((o) => o.dist);
    const rv = G.hist.map((h) => h.out.slice(1)), oAw = rv.reduce((a, r) => a + r.reduce((b, o) => b + o.aw + o.acc, 0) / 3, 0) / n, mAw = avg((o) => o.aw + o.acc);
    const prem = avg((o) => o.price / CP.SEG[o.near].pr - 1), bN = avg((o) => CP.SEG[o.near].b);
    let why;
    if (stuck >= 2) why = `${stuck} жил хоёр сегментийн дунд «гацсан» (хоёр хүслийн цэг хүртэлх зай бараг тэнцүү, дунджаар ${nf(aD, 2)}): −1.2·d² нь хоёр сегментэд зэрэг`
      + ` e<sup>${nf(-1.2 * aD * aD, 2)}</sup> ≈ ${pct(Math.exp(-1.2 * aD * aD), 0)} болтол татах хүчийг бууруулсан — нэгийг нь сонгох нь илүү.`;
    else if (aD > 0.9) why = `хүслийн цэгээс дунджаар ${nf(aD, 2)} нэгж хол байсан: ашигт байдлын −1.2·d² = ${nf(-1.2 * aD * aD, 2)} нь худалдан авах магадлалыг`
      + ` ${nf(Math.exp(1.2 * aD * aD), 1)} дахин бууруулна — цэг жил бүр (+0.5; −0.3)·хурдаар шилждэгийг урьдчилан дагах хэрэгтэй.`;
    else if (Math.abs(prem) > 0.12) why = `үнэ тань ойрын сегментийн жишиг үнээс ${sgn(prem * 100, 0)} % зөрсөн; β = ${nf(bN, 1)} тул ашигт байдал ${nf(-bN * prem, 2)}-оор өөрчлөгдөж,`
      + ` ${prem > 0 ? "хувь буурсан ч нэгжийн ахиу ашиг өссөн" : "хувь өссөн ч нэгжийн ахиу ашиг багассан"}.`;
    else why = `байрлал ойр (дундаж зай ${nf(aD, 2)}) байсан тул ялгааг танигдалт + хүртээмж гаргасан: таных ${nf(mAw, 2)}, өрсөлдөгчдийнх ${nf(oAw, 2)}`
      + ` (ашигт байдалд 1.5 ба 1.0 жинтэй).`;
    return `<b>Тоглоом дууслаа: ${rk}-р байр.</b> Хуримтлагдсан ашиг ${esc(M6(last.cum))}${rk > 1 ? ` (тэргүүлэгч ${TN[ld]}: ${esc(M6(G.out()[ld].cum))})` : ""}.<br>`
      + `Дундаж хувь ${pct(avg((o) => o.share))}, СХ-ийн нийт зардал ${esc(M6(me.reduce((a, o) => a + o.rd, 0)))}, эцсийн байрлал (${nf(last.perf, 1)}; ${nf(last.size, 1)}).<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) {
    const w = G.world, t = cur(), o = G.out(), pl = planned();
    rings.forEach((r, j) => { const [x, y] = cpIdeal(w, j, t), [x2, y2] = cpIdeal(w, j, t + 1); r.m.position.set(MX(x), TY, MZ(y)); r.nx.position.set(MX(x2), TY, MZ(y2));
      r.nx.visible = !G.done && t + 1 < CP.N; r.lb.position.set(MX(x), TY + 0.012, MZ(y) + 0.8); });
    plan.visible = !G.done; plan.position.set(MX(pl.x), TY + 0.005, MZ(pl.y));
    poles.forEach((p, i) => { const q = w.tm[i], to = [MX(q.x), TY, MZ(q.y)], h = 0.3 + 3.2 * (o ? o[i].share : 0.12);
      p.tr.set([[q.x0, q.y0], ...G.hist.map((hh) => [hh.out[i].perf, hh.out[i].size])].map(([x, y]) => [MX(x), TY + 0.012, MZ(y)]));
      if (now) { p.g.position.set(...to); setH(p, h); } else { K.move(p.g, to, 0.9); const h0 = p.h; K.tween(0.9, (f) => setH(p, h0 + (h - h0) * f), null, "cmh" + i); } });
    bars.set(w.tm.map((q) => q.cum), TN); if (now) bars.settle();
    R.refresh(); chart(); R.rows(); ui(); X.result(G.done ? verdict() : null);
  }
  return {
    title: "Байршлын зураглал ба сегментийн өрсөлдөөн",
    goal: "Гурван сегменттэй зах зээлд бүтээгдэхүүнээ <b>гүйцэтгэл ба хэмжээгээр</b> байршуулж, жил бүр шилжих хүслийн цэгийг дагана. Үнэ, сурталчилгаа,"
      + " борлуулалтын сүлжээгээ тохируулж 6 жилийн <b>хуримтлагдсан ашгаар</b> өрсөлдөгчдөөс түрүүлэхийг зорино.",
    kit: ["Ширээн дээрх байршлын зураглал (10 × 10 тор)", "3 сегментийн хүслийн цэгийн тойрог ба ирэх жилийн чиглэл", "4 бүтээгдэхүүний шон (өндөр нь зах зээлийн хувь)",
      "Хуримтлагдсан ашгийн 3D багана", "Онооны самбар"],
    theory: "<p><b>Ашигт байдал:</b> U<sub>ij</sub> = −1.2·d<sub>ij</sub><sup>2</sup> − β<sub>j</sub>·(P<sub>i</sub> − P<sub>ref,j</sub>)/P<sub>ref,j</sub> + 1.5·танигдалт<sub>i</sub>"
      + " + 1.0·хүртээмж<sub>i</sub> − 0.3·нас<sub>i</sub>; d — бүтээгдэхүүнээс сегментийн хүслийн цэг хүртэлх зай. Сегмент бүрд хувь = e<sup>U<sub>i</sub></sup> / (e<sup>U<sub>0</sub></sup> + Σe<sup>U</sup>)"
      + " (U<sub>0</sub> = 0.8 — худалдан авахгүй байх сонголт).</p><p><b>Хүслийн цэг</b> жил бүр (+0.5; −0.3)·хурдаар шилжинэ (хурд 0.5 / 0.8 / 1.0), сегментийн хэмжээ 5 / 8 / 12 %-иар өснө."
      + " Нэг жилд ≤ 1.5 нэгж шилжинэ; судалгаа хөгжүүлэлт = 30 сая ₮·(шилжилт)<sup>2</sup>, шилжүүлбэл бүтээгдэхүүн «залуужина».</p>"
      + "<p><b>Танигдалт:</b> aw′ = 0.7·aw + (1 − 0.7·aw)·(1 − e<sup>−сурталчилгаа/60</sup>); хүртээмж ижил хэлбэрээр. Нэгжийн өртөг = 5 + 1.1·x + 0.7·(10 − y) мянга ₮."
      + " e<sup>−1.2·d²</sup> гүдгэр тул хоёр сегментийн дунд байрлах нь аль алинд нь сул — «гацах» эрсдэл.</p>",
    steps: ["Хажуугийн самбараас энэ жилийн сегментийн хүслийн цэг, хэмжээ, жишиг үнийг уншина.", "Гүйцэтгэл, хэмжээгээр бүтээгдэхүүнээ байршуулна (жилд ≤ 1.5 нэгж).",
      "Үнэ, сурталчилгаа, борлуулалтын сүлжээг шийдээд «Үеийг явуулах» дарна.", "Зураглал ба онооны самбараас хувь, ашгаа харж байрлалаа засна.", "6 жилийг дуусгаж байр, дүгнэлтийг уншина."],
    params: [{ k: "perf", n: "Гүйцэтгэл (зорилтот)", u: "", min: 0, max: 10, step: 0.1, v: 4 }, { k: "size", n: "Хэмжээ (зорилтот)", u: "", min: 0, max: 10, step: 0.1, v: 6 },
      { k: "price", n: "Үнэ", u: "мянга ₮", min: 10, max: 60, step: 0.5, v: 26 }, { k: "promo", n: "Сурталчилгаа", u: "сая ₮", min: 0, max: 150, step: 5, v: 50 },
      { k: "sales", n: "Борлуулалтын сүлжээ", u: "сая ₮", min: 0, max: 150, step: 5, v: 50 },
      { k: "kpi", n: "График", opts: [["map", "Байршлын зураглал"], ...KP.map((q) => [q.k, q.n])], v: "map" }],
    actions: R.actions,
    chart: { x: "Гүйцэтгэл (0–10)", y: "Хэмжээ (0–10)", type: "both", xr: [0, 10], yr: [0, 10], series: [...CP.SEG.map((S) => ({ n: S.n, c: S.c })), ...TN.map((n, i) => ({ n, c: TEAM[i] }))] },
    cols: ["Жил", "Гүйцэтгэл", "Хэмжээ", "Үнэ, мян₮", "Сурт., сая₮", "Сүлжээ, сая₮", "СХ, сая₮", "Борлуулалт, ш", "Хувь, %", "Ашиг, сая₮", "Хуримт., сая₮"],
    view: B.stage(16, 7.2, { h: 6 }),
    reset() { G.reset(seed0()); draw(true); },
    onParam(k) { if (k === "kpi") { chart(); X.step(3); } else { X.step(1); ui(); const pl = planned(); plan.position.set(MX(pl.x), TY + 0.005, MZ(pl.y)); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(cpFix(X.p))[0]; X.step(0); X.step(1); X.step(2); if (G.t >= 2) X.step(3); if (G.done) X.step(4);
        draw(false); X.note(`${G.t}-р жил: хувь ${pct(o.share)}, ашиг ${M6(o.ni)}, байр ${rankMe()}/4`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах жил алга"); return; } draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    read() {
      const q = G.world.tm[0], o = G.out()?.[0];
      return [["Жил", `${G.t} / ${CP.N}`], ["Хуримтлагдсан ашиг", M6(q.cum)], ["Зах зээлийн хувь", pct(q.sh)], ["Байрлал (гүйцэтгэл; хэмжээ)", `${nf(q.x, 1)}; ${nf(q.y, 1)}`],
        ["Ойрын хүслийн цэг хүртэл", o ? `${nf(o.dist, 2)} (${CP.SEG[o.near].n})` : "—"], ["Танигдалт / хүртээмж", `${pct(q.aw, 0)} / ${pct(q.acc, 0)}`], ["Байр", G.t ? `${rankMe()} / 4` : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else chart(); },
  };
};
M.compete.model = { CP, ideal: cpIdeal, cost: cpCost, fix: cpFix, init: cpInit, ai: cpAI, step: cpStep, teams: TN };

/* ======================= diffuse — W1 ======================= */
/* Агентад суурилсан тархалт [С, стохастик], 60 сар. 400 агент 20×20 торонд (4 хөрш, тор нь цагираг хэлбэрээр битүү) + агент бүрээс 5 %-ийн
   магадлалтай нэг алсын холбоос. Сар бүр (сарын эхний төлвөөр, синхрон) P(авах) = p·adv + q·(эзэмшигч хөршийн хувь). Агент бүр seed-ээс төлөх
   хүсэлтэй (WTP ~ логнормаль, дундаж 5 сая ₮, cv 0.35); WTP < үнэ бол зах зээлд ороогүй (тодорхойлолтод үнэ зөвхөн мөнгөн урсгалд байсныг
   зах зээлийн багтаамжид ч нөлөөлүүлэв: эс бөгөөс хамгийн өндөр үнэ үргэлж оновчтой болно).
   Шийдсэн агент хүлээлгийн жагсаалтад орж, сарын хүчин чадлаар FIFO-оор (нэг сард шийдсэн нь seed-ийн дарааллаар) үйлчлүүлнэ; үлдсэний 30 % нь
   сар бүр татгалзана. Хөршид зөвхөн эзэмшигч нөлөөлнө. Санамсаргүй тоо бүгд seed-ээс урьдчилан (сар × агент) — параметр солиход ижил (CRN).
   Басс: N·F(t), F(t) = (1 − e^(−(p′+q)t)) / (1 + (q/p′)·e^(−(p′+q)t)), p′ = p·adv, N — WTP ≥ үнэ агентын тоо; оргил t* = ln(q/p′)/(p′ + q), q ≤ p′ бол оргилгүй.
   Мөнгө (сая ₮, сар бүр): (үнэ − 2)·борлуулалт − тогтмол 2 − сурталчилгаа 2·adv − хүчин чадлын зардал 0.15·cap (сургалтын жишээ). */
const DF = { N: 20, T: 60, LR: 0.05, AB: 0.3, VC: 2, FIX: 2, ADV: 2, CAPC: 0.15, ST: ["#cbd5e1", "#f59e0b", "#2563eb", "#ef4444", "#64748b"],
  P: [["p", 0.005, 0.05, 0.02], ["q", 0.1, 0.8, 0.4], ["adv", 0.5, 3, 1], ["cap", 5, 60, 15], ["price", 2, 8, 4]] };
// seed → сүлжээ ба бүх санамсаргүй тоо (сүүлийн seed-ийг кэшлэнэ)
const dfRand = (() => { let key = 0, C = null; return (seed) => {
  if (key === seed && C) return C;
  const R = rx(seed), Rn = R.fork("net"), Ru = R.fork("u"), Ra = R.fork("ab"), Ro = R.fork("ord"), Rw = R.fork("wtp"), N = DF.N, n = N * N, far = [];
  const nb = Array.from({ length: n }, (_, i) => { const x = i % N, y = Math.floor(i / N); return [(x + 1) % N + y * N, (x + N - 1) % N + y * N, x + (y + 1) % N * N, x + (y + N - 1) % N * N]; });
  for (let i = 0; i < n; i++) if (Rn() < DF.LR) { const j = (i + Rn.int(1, n - 1)) % n; if (!nb[i].includes(j)) { nb[i].push(j); nb[j].push(i); far.push([i, j]); } }
  const U = new Float64Array(DF.T * n), A = new Float64Array(DF.T * n); for (let k = 0; k < U.length; k++) { U[k] = Ru(); A[k] = Ra(); }
  const W = Array.from({ length: n }, () => Rw.logn(5, 0.35));
  key = seed; return (C = { nb, far, U, A, W, ord: Array.from({ length: DF.T }, () => Ro.shuffle([...Array(n).keys()])) });
}; })();
function dfRun(seed, P) {
  const { nb, U, A, W, ord } = dfRand(seed), n = DF.N * DF.N, pa = P.p * P.adv, qa = P.q;
  const st = Uint8Array.from(W, (w) => (w >= P.price ? 0 : 4)), tDec = new Int16Array(n).fill(-1), tEnd = new Int16Array(n).fill(-1), Q = [], nm = st.reduce((a, v) => a + (v ? 0 : 1), 0);
  const S = { dec: [0], own: [0], wait: [0], lost: [0], sales: [0], nd: [0], cash: [0] }; let cash = 0, lost = 0, own = 0, dec = 0;
  for (let t = 1; t <= DF.T; t++) {
    const s0 = st.slice(), b = (t - 1) * n; let nd = 0, ab = 0;
    for (const i of ord[t - 1]) { if (s0[i]) continue; const L = nb[i]; let k = 0; for (const j of L) if (s0[j] === 2) k++;
      if (U[b + i] < Math.min(1, pa + qa * k / L.length)) { st[i] = 1; tDec[i] = t; Q.push(i); nd++; } }
    const sv = Math.min(P.cap, Q.length); for (const i of Q.splice(0, sv)) { st[i] = 2; tEnd[i] = t; }
    for (let k = Q.length - 1; k >= 0; k--) { const i = Q[k]; if (A[b + i] < DF.AB) { st[i] = 3; tEnd[i] = t; Q.splice(k, 1); ab++; } }
    dec += nd; own += sv; lost += ab; cash += (P.price - DF.VC) * sv - DF.FIX - DF.ADV * P.adv - DF.CAPC * P.cap;
    S.dec.push(dec); S.own.push(own); S.wait.push(Q.length); S.lost.push(lost); S.sales.push(sv); S.nd.push(nd); S.cash.push(cash);
  }
  const bass = (t) => { const e = Math.exp(-(pa + qa) * t); return pa > 0 ? nm * (1 - e) / (1 + qa / pa * e) : 0; }, half = (a) => { const i = a.findIndex((v) => v >= nm / 2); return nm && i >= 0 ? i : null; };
  const bs = S.dec.map((_, t) => bass(t));
  return Object.assign(S, { st, tDec, tEnd, nm, pa, qa, bass: bs, pk: S.nd.reduce((b, v, i) => (v > S.nd[b] ? i : b), 1), bpk: qa > pa ? Math.log(qa / pa) / (pa + qa) : null,
    h50: half(S.dec), b50: half(bs), mx: Math.max(...S.nd) });
}

M.diffuse = (X, K, B) => {
  const n = DF.N * DF.N; let seed = seed0(), t = 0, run = false, base = [], key = "", S = null, SB = null, lastF = -1;
  const pv = () => DF.P.map(([k, a, b, d]) => clamp(fin(+X.p[k], d), a, b)), obj = (v) => Object.fromEntries(DF.P.map(([k], i) => [k, v[i]]));
  function calc() { const k = seed + "|" + pv().join(",") + "|" + base.join(","); if (k === key) return; key = k; S = dfRun(seed, obj(pv())); SB = base.length ? dfRun(seed, obj(base)) : null; lastF = -1; }
  const tf = () => Math.floor(t);
  // 3D: 400 хавтан (өнгө = төлөв), алсын холбоос, үйлдвэр ба хүлээлгийн дараалал, самбар
  const Y0 = 0.12, GX = (i) => -4 + (i % DF.N - 9.5) * 0.34, GZ = (i) => (Math.floor(i / DF.N) - 9.5) * 0.33, flat = (m, x, z) => { m.rotation.x = -Math.PI / 2; return K.put(m, x, Y0 + 0.01, z); };
  K.put(K.plate(16, 7.2, "#d5dce6"));
  const tiles = K.inst(K.boxGeo(), n, { r: 0.6 }), lnk = K.inst(K.rodGeo(), 60, { glow: true }); for (let i = 0; i < 60; i++) lnk.color(i, "#8b5cf6");
  const fac = K.put(B.factory({ c: "#2563eb" }), 1.55, Y0, 2.1), crowd = B.crowd(22, { palette: ["#f59e0b"], s: 0.8 });
  flat(K.text("Хүлээлгийн жагсаалт", { h: 0.26, size: 56, color: "#334155" }), 5.2, 3.45);
  const D = B.dash({ w: 7.2, h: 4.5, at: [3.95, 0, -1.75], y: 0.3, cols: 2, rows: 2, title: "Тархалтын самбар", px: 1200 });
  D.tile(0, 0, 1, 1, (c, x, y, w, h) => B.draw.kpi(c, x, y, w, h, { n: `${tf()}-р сар: эзэмшигч`, v: pct(S.own[tf()] / n, 0), spark: S.own.slice(0, tf() + 1) }));
  D.tile(1, 0, 1, 1, (c, x, y, w, h) => { const v = S.cash[tf()]; B.draw.kpi(c, x, y, w, h, { n: "Хуримтлагдсан мөнгө", v: M6(v), light: v < 0 ? "err" : "ok", spark: S.cash.slice(0, tf() + 1) }); });
  D.tile(0, 1, 2, 1, (c, x, y, w, h) => B.draw.lines(c, x, y, w, h, [{ n: "Агент (шийдсэн)", v: S.dec.slice(0, tf() + 1), c: "#2563eb" }, { n: "Басс", v: S.bass, c: "#f97316", dash: true },
    { n: "Эзэмшигч", v: S.own.slice(0, tf() + 1), c: "#16a34a" }], { s: 18, xr: [0, DF.T], yr: [0, n] }), "S муруй: агент ба Бассын томьёо");
  function scene(force) {
    const f = tf(); if (f === lastF && !force) return; lastF = f;
    for (let i = 0; i < n; i++) { const d = S.tDec[i], e = S.tEnd[i]; let s = S.st[i] === 4 ? 4 : 0; if (d >= 0 && d <= f) s = e < 0 || e > f ? 1 : S.st[i];
      tiles.set(i, GX(i), Y0, GZ(i), 0.3, [0.05, 0.12, 0.2, 0.03, 0.02][s], 0.3); tiles.color(i, DF.ST[s]); }
    const w = S.wait[f]; for (let k = 0; k < 22; k++) { if (k < w) crowd.set(k, 3.15 + 0.4 * (k % 11), 2.55 + 0.5 * Math.floor(k / 11), Math.PI / 2); else crowd.hide(k); }
    fac.smoke(S.sales[f] > 0); D.dirty(); X.chartCfg({ lines: [{ x: f, c: "#64748b", n: `${f}-р сар` }] });
  }
  function links() { const F = dfRand(seed).far; for (let k = 0; k < 60; k++) { if (k < F.length) { const [a, b] = F[k]; lnk.seg(k, [GX(a), 0.36, GZ(a)], [GX(b), 0.36, GZ(b)], 0.011); } else lnk.hide(k); } }
  const CH = { cum: ["Авагч, хүн", [["Агент (шийдсэн)", "#2563eb", "dec"], ["Басс N·F(t)", "#f97316", "bass"], ["Эзэмшигч", "#16a34a", "own"]], "dec"],
    sales: ["Сард, ш", [["Шинэ эрэлт", "#2563eb", "nd"], ["Борлуулалт", "#16a34a", "sales"]], "sales"], cash: ["Хуримтлагдсан мөнгө, сая ₮", [["Мөнгө", "#2563eb", "cash"]], "cash"] };
  function chart() {
    const [yl, L, bk] = CH[X.p.ch] || CH.cum, ser = L.map(([nm, c]) => ({ n: nm, c })); if (SB) ser.push({ n: "Суурь", c: "#94a3b8" });
    X.chartCfg({ x: "Сар", y: yl, type: "line", xr: [0, DF.T], yr: undefined, lines: [{ x: tf(), c: "#64748b", n: `${tf()}-р сар` }], series: ser });
    L.forEach(([, , k], i) => X.plotSet(i, S[k].map((v, j) => [j, v]))); if (SB) X.plotSet(L.length, SB[bk].map((v, j) => [j, v]));
  }
  function ui() {
    const P = obj(pv()), r = (a, b) => `<tr><td>${a}</td><td style="text-align:right;white-space:nowrap">${b}</td></tr>`;
    let h = `<table style="width:100%;border-collapse:collapse"><caption style="text-align:left;font-weight:800">Загвар ба томьёо (сургалтын зохиомол өгөгдөл)</caption>`
      + r("Зах зээлийн багтаамж N (WTP ≥ үнэ)", `${S.nm} / ${n}`) + r("p′ = p·adv · q", `${nf(S.pa, 4)} · ${nf(S.qa, 3)}`)
      + r("Оргил: агент / Басс", `${S.pk}-р сар / ${S.bpk == null ? "оргилгүй (q ≤ p′)" : nf(S.bpk, 1) + "-р сар"}`)
      + r("50 %-д хүрэх: агент / Басс", `${S.h50 ?? "хүрэхгүй"} / ${S.b50 ?? "хүрэхгүй"}`) + r("Оргил сарын эрэлт · хүчин чадал", `${S.mx} · ${nf(P.cap, 0)} ш/сар`)
      + r("Алдсан (60 сар)", `${nfi(S.lost[DF.T])} хүн`) + r("Мөнгө (60 сар)", esc(M6(S.cash[DF.T]))) + "</table>";
    if (SB) h += `<p style="margin:6px 0 0"><b>Суурь</b> (p ${nf(base[0], 3)}, q ${nf(base[1], 2)}, adv ${nf(base[2], 1)}, хүчин чадал ${nf(base[3], 0)}, үнэ ${nf(base[4], 1)}):`
      + ` эзэмшигч ${SB.own[DF.T]}, алдсан ${SB.lost[DF.T]}, мөнгө ${esc(M6(SB.cash[DF.T]))}.</p>`;
    K.ui(h);
  }
  function verdict() {
    const P = obj(pv()), lost = S.lost[DF.T], dec = S.dec[DF.T], own = S.own[DF.T]; let why;
    if (lost > 0.1 * Math.max(1, dec)) why = `хүчин чадал ${nf(P.cap, 0)} ш/сар нь оргил сарын эрэлтээс (${S.mx}) бага байсан тул ${lost} хүн (${pct(lost / dec, 0)}) хүлээгээд татгалзаж,`
      + ` ≈ ${esc(M6(lost * (P.price - DF.VC)))} ахиу ашиг алдагдсан; хүчин чадлын нэг нэгж сард 0.15 сая ₮ л зардалтай.`;
    else if (S.h50 != null && S.b50 != null && Math.abs(S.h50 - S.b50) >= 3) why = `агентын загвар 50 %-д ${S.h50}-р сард, Бассын томьёо ${S.b50}-р сард хүрэв: ам дамжсан нөлөө`
      + ` зөвхөн 4 хөрш ба ${dfRand(seed).far.length} алсын холбоосоор дамждаг тул ${S.h50 > S.b50 ? "бөөгнөрөлд «гацаж» удааширсан" : "эхний бөөгнөрлүүд хурдан тэлсэн"} — Басс бүх хүн бүгдтэйгээ холбоотой гэж үздэг.`;
    else why = `үнэ ${nf(P.price, 1)} сая ₮ үед ${n - S.nm} агентын төлөх хүсэл хүрэлцээгүй;`
      + ` нэгжийн ахиу ашиг ${nf(P.price - DF.VC, 1)} × ${own} ш = ${esc(M6((P.price - DF.VC) * own))} нь тогтмол, сурталчилгаа, хүчин чадлын нийт`
      + ` ${esc(M6(DF.T * (DF.FIX + DF.ADV * P.adv + DF.CAPC * P.cap)))} зардлыг ${S.cash[DF.T] >= 0 ? "давсан" : "нөхөж чадаагүй"}.`;
    return `<b>60 сар дууслаа.</b> Эзэмшигч ${own} (багтаамж ${S.nm}-ийн ${pct(own / Math.max(1, S.nm), 0)}), алдсан борлуулалт ${lost}, хуримтлагдсан мөнгө ${esc(M6(S.cash[DF.T]))}.<br>`
      + `Оргил: агент ${S.pk}-р сар, Басс ${S.bpk == null ? "оргилгүй" : nf(S.bpk, 1) + "-р сар"}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw() { calc(); links(); scene(true); chart(); ui(); X.result(t >= DF.T ? verdict() : null); X.act("run", { n: run ? "Түр зогсоох" : "Тоглуулах", icon: run ? "pause" : "play", on: run }); }
  return {
    title: "Шинэ бүтээгдэхүүний тархалт (агент ба Басс)",
    goal: "400 хэрэглэгчийн агентын торонд шинэ бүтээгдэхүүн хэрхэн тархахыг 60 сараар тоглуулж, <b>S муруйг Бассын томьёотой</b> тулгана."
      + " Хүчин чадал, үнэ, сурталчилгааны шийдвэр алдсан борлуулалт ба мөнгөн урсгалд хэрхэн нөлөөлөхийг харьцуулна.",
    kit: ["20 × 20 агентын хавтан (цайвар — аваагүй, шар — хүлээж буй, цэнхэр — эзэмшигч, улаан — татгалзсан, бараан — үнэ төлөх хүслээс өндөр)", "Алсын холбоосууд (ягаан)",
      "Үйлдвэр ба хүлээлгийн дараалал", "Тархалтын самбар (S муруй, мөнгө)"],
    theory: "<p><b>Агентын дүрэм:</b> сар бүр аваагүй агент P = p·adv + q·k/хөршийн тоо магадлалтай шийднэ (k — эзэмшигч хөрш). Төлөх хүсэл (WTP) нь үнээс бага агент зах зээлд ордоггүй."
      + " Хүчин чадлаас хэтэрсэн нь хүлээлгийн жагсаалтад орж, сар бүр 30 % нь татгалзана.</p>"
      + "<p><b>Бассын загвар:</b> F(t) = (1 − e<sup>−(p+q)t</sup>) / (1 + (q/p)·e<sup>−(p+q)t</sup>); оргил t* = ln(q/p) / (p + q). q ≤ p бол оргилгүй — эхнээсээ буурна."
      + " Тулгахдаа p-г p·adv, багтаамжийг WTP ≥ үнэ агентын тоо N гэж авна. Басс хүн бүр бүх хүнтэй холбоотой гэж үздэг бол агентын загварт нөлөө зөвхөн хөршөөр (+ 5 % алсын холбоос) дамжина.</p>"
      + "<p><b>Мөнгөн урсгал:</b> (үнэ − 2)·борлуулалт − 2 − 2·adv − 0.15·хүчин чадал (сая ₮/сар).</p>",
    steps: ["p, q, сурталчилгааг тохируулж тархалтын хурдыг таамаглана.", "«Тоглуулах» дарж 60 сарын тархалтыг хавтан дээр ажиглана.", "Агентын S муруйг Бассын томьёотой графикаар тулгана.",
      "Хүчин чадал, үнийг өөрчилж алдсан борлуулалт, мөнгөн урсгалыг харьцуулна.", "Нэг хувилбарыг «Суурь» болгоод өөр бодлоготой харьцуулна."],
    params: [{ k: "p", n: "Шинийг санаачлагчийн коэффициент p", u: "", min: 0.005, max: 0.05, step: 0.001, v: 0.02 }, { k: "q", n: "Дуурайгчийн коэффициент q", u: "", min: 0.1, max: 0.8, step: 0.01, v: 0.4 },
      { k: "adv", n: "Сурталчилгааны эрчим", u: "×", min: 0.5, max: 3, step: 0.1, v: 1 }, { k: "cap", n: "Хүчин чадал", u: "ш/сар", min: 5, max: 60, step: 1, v: 15 },
      { k: "price", n: "Үнэ", u: "сая ₮", min: 2, max: 8, step: 0.1, v: 4 },
      { k: "ch", n: "График", opts: [["cum", "Хуримтлагдсан авагч (агент ба Басс)"], ["sales", "Сарын эрэлт ба борлуулалт"], ["cash", "Хуримтлагдсан мөнгө"]], v: "cum" }],
    actions: [{ k: "run", n: "Тоглуулах", icon: "play", pri: true }, { k: "end", n: "Төгсгөл рүү", icon: "zap" }, { k: "base", n: "Суурь болгон хадгалах", icon: "tag" }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "Сар", y: "Авагч, хүн", type: "line", xr: [0, DF.T], series: CH.cum[1].map(([nm, c]) => ({ n: nm, c })) },
    cols: ["Хувилбар", "p", "q", "adv", "Хүчин чадал", "Үнэ", "Эзэмшигч", "Алдсан", "Мөнгө, сая₮"],
    view: B.stage(16, 7.2, { h: 4.8 }),
    reset() { seed = seed0(); t = 0; run = false; base = []; key = ""; draw(); },
    onParam(k) { if (k === "ch") { chart(); X.step(2); return; } calc(); scene(true); chart(); ui(); X.result(t >= DF.T ? verdict() : null); X.step(["p", "q", "adv"].includes(k) ? 0 : 3); },
    onAction(k) {
      if (k === "run") { if (!run && t >= DF.T) t = 0; run = !run; if (run) X.step(1); draw(); }
      else if (k === "end") { run = false; t = DF.T; X.step(2); draw(); }
      else if (k === "base") { base = pv(); calc(); draw(); X.step(4); const P = obj(base); X.row(["Суурь", P.p, P.q, P.adv, P.cap, P.price, S.own[DF.T], S.lost[DF.T], +S.cash[DF.T].toFixed(1)]);
        X.note("Одоогийн хувилбар суурь болов — графикт саарлаар"); }
      else if (k === "new") { seed = seed0(); t = 0; run = false; draw(); X.note("Шинэ seed: сүлжээ ба санамсаргүй тоо шинэчлэгдэв"); }
    },
    tick(dt) { if (!run) return; t = Math.min(DF.T, t + dt * 6); if (t >= DF.T) { run = false; X.step(2); draw(); } else scene(false); },
    read() {
      const f = tf();
      return [["Сар", `${f} / ${DF.T}`], ["Эзэмшигч", `${S.own[f]} (${pct(S.own[f] / n, 0)})`], ["Оргил сар (агент / Басс)", `${S.pk} / ${S.bpk == null ? "оргилгүй" : nf(S.bpk, 1)}`],
        ["Хүлээлгийн жагсаалт", nfi(S.wait[f]), "хүн"], ["Алдсан борлуулалт", nfi(S.lost[f]), "ш"], ["Хуримтлагдсан мөнгө", M6(S.cash[f])]];
    },
    busy: () => run,
    snap: () => ({ seed, t: +t.toFixed(3), run: run ? 1 : 0, base: base.slice() }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = Math.floor(+s.seed); if (sd >= 1 && sd <= 4294967295) seed = sd;
      t = clamp(fin(+s.t), 0, DF.T); run = !!s.run && t < DF.T;
      base = Array.isArray(s.base) && s.base.length === DF.P.length && s.base.every((v) => Number.isFinite(+v)) ? s.base.map((v, i) => clamp(+v, DF.P[i][1], DF.P[i][2])) : [];
      K.settle(); crowd.settle(); draw();
    },
  };
};
M.diffuse.model = { DF, rand: dfRand, run: dfRun };

/* ======================= startup — W1 ======================= */
/* Жижиг үйлчилгээний цэг [С], 24 сар (сургалтын зохиомол өгөгдөл). Мөнгө — сая ₮, үнэ — мянга ₮/үйлчилгээ.
   Өдрийн эрэлт = урсгал·h(цаг)·хөрвөлт·(1 − e^(−t/3))·(1 + 0.1·sin(2π(t − 4)/12))·(1 + ε_t), ε ∈ [−8 %; 8 %] seed-ээс;
   хөрвөлт = 0.14·(7/P)^1.4·(1 + 0.25·ln(1 + маркетинг)); h(цаг) = (1 − e^(−цаг/7)) / (1 − e^(−12/7)) — ачаалалтай цагийг эхэлж хамарна (12 цагт 1).
   Хүчин чадал = ажилтан·цаг·12 үйлчилгээ/өдөр; борлуулалт = 30·min(эрэлт, хүчин чадал). V = 2.4 мянга ₮; F = түрээс + цалин (8 мянга ₮/цаг)
   + маркетинг + ашиглалт 0.8. Хөрөнгө оруулалт = байршлын засвар + 1.5·ажилтан; элэгдэл = хөрөнгө оруулалт/48; зээл 1.6 %/сар, 24 сарын аннуитет.
   BEP = F/(P − V) үйлчилгээ/сар (P ≤ V → хүрэхгүй); нөхөх хугацаа — Σ үйл ажиллагааны CF ≥ хөрөнгө оруулалт; NPV = −I + Σ CF_t / 1.012^t.
   Мөнгө < 0 болсон сараас «дампуурсан» (тооцоо сөрөг үлдэгдлээр үргэлжилнэ, тод тэмдэглэнэ). */
const SU = { N: 24, V: 2.4, PREF: 7, CONV: 0.14, SVC: 12, WAGE: 8, UTIL: 0.8, IR: 0.016, DR: 0.012,
  LOC: [["c", "Хотын төв", 8, 900, 45], ["n", "Хороолол", 2.5, 450, 28], ["o", "Захын хороолол", 1, 200, 20]],
  P: [["li", 0, 2, 1], ["price", 4, 12, 7], ["staff", 1, 6, 1], ["hours", 8, 16, 10], ["loan", 0, 100, 20], ["eq", 20, 80, 40], ["mkt", 0, 5, 1]] };
function suRun(seed, P) {
  const L = SU.LOC[P.li], Rz = rx(seed).fork("nz"), eps = Array.from({ length: SU.N }, () => (2 * Rz() - 1) * 0.08), capex = L[4] + 1.5 * P.staff;
  const hf = (1 - Math.exp(-P.hours / 7)) / (1 - Math.exp(-12 / 7)), conv = SU.CONV * (SU.PREF / P.price) ** 1.4 * (1 + 0.25 * Math.log(1 + P.mkt)), capD = P.staff * P.hours * SU.SVC;
  const F = L[2] + P.staff * P.hours * 30 * SU.WAGE / 1000 + P.mkt + SU.UTIL, pay = P.loan > 0 ? pmt(SU.IR, SU.N, P.loan) : 0, dep = capex / 48, bepQ = P.price > SU.V ? F * 1000 / (P.price - SU.V) : null;
  let cash = P.eq + P.loan - capex, bal = P.loan, cum = 0, ccf = 0, bep = null, run = cash < 0 ? 0 : null, pb = null;
  const S = { cash: [cash], cum: [0], sales: [0], dem: [0], cf: [0] };
  for (let t = 1; t <= SU.N; t++) {
    const dd = L[3] * hf * conv * (1 - Math.exp(-t / 3)) * (1 + 0.1 * Math.sin(2 * Math.PI * (t - 4) / 12)) * (1 + eps[t - 1]), q = 30 * Math.min(dd, capD);
    const cf = q * (P.price - SU.V) / 1000 - F, int = bal * SU.IR; bal = Math.max(0, bal - (pay - int)); cash += cf - pay; cum += cf - int - dep; ccf += cf;
    if (bep == null && bepQ != null && q >= bepQ) bep = t; if (run == null && cash < 0) run = t; if (pb == null && ccf >= capex) pb = t;
    S.cash.push(cash); S.cum.push(cum); S.sales.push(q); S.dem.push(30 * dd); S.cf.push(cf);
  }
  return Object.assign(S, { capex, F, pay, dep, hf, conv, capD, bepQ, bep, run, pb, c0: P.eq + P.loan - capex, npv: npv(SU.DR, [-capex, ...S.cf.slice(1)]) });
}

M.startup = (X, K, B) => {
  let seed = seed0(), t = 0, run = false, base = [], key = "", S = null, SB = null, lastF = -1, tau = 0;
  const pv = () => SU.P.map(([k, a, b, d], i) => (i ? clamp(fin(+X.p[k], d), a, b) : Math.max(0, SU.LOC.findIndex((q) => q[0] === X.p.loc))));
  const obj = (v) => Object.fromEntries(SU.P.map(([k], i) => [k, v[i]])), tf = () => Math.floor(t), dead = () => S.run != null && tf() >= S.run;
  function calc() { const k = seed + "|" + pv().join(",") + "|" + base.join(","); if (k === key) return; key = k; S = suRun(seed, obj(pv())); SB = base.length ? suRun(seed, obj(base)) : null; lastF = -1; }
  // 3D: гудамж, үйлчилгээний цэг (лангуу, ажилтан), үйлчлүүлэгчдийн урсгал, байршлын барилгууд, самбар
  const Y0 = 0.12, flat = (m, x, z) => { m.rotation.x = -Math.PI / 2; return K.put(m, x, Y0 + 0.03, z); };
  K.put(K.plate(16, 7.2, "#d5dce6")); K.put(B.zone(16, 1.3, "#94a3b8"), 0, Y0, 2.85); K.put(B.zone(6.4, 3.4, "#fde68a", "Үйлчилгээний цэг"), -1.6, Y0, 0.25);
  const ctr = K.put(B.counter({ w: 3.6, slots: 3 }), -1.6, Y0, -0.35), staff = Array.from({ length: 6 }, (_, i) => K.put(K.person({ c: "#0f766e" }), -1.6 + (i - 2.5) * 0.6, Y0, -1.25, 0, 0.8));
  const sign = K.text(SU.LOC[1][1], { h: 0.42, size: 64, color: "#ffffff", bg: "#1e3a8a" }); K.put(sign, -1.6, 2.15, -1.6);
  const bld = [[[-6.6, 9], [-5.3, 11], [-4.0, 8]], [[-6.6, 4], [-5.2, 5]], [[-6.3, 0], [-4.6, 0]]].map((L) => L.map(([x, f]) => K.put(f ? K.building({ floors: f, c: "#a5b4c8" }) : K.house(), x, Y0, -2.6)));
  const crowd = B.crowd(18, { palette: ["#2563eb", "#e11d48", "#16a34a", "#ca8a04", "#7c3aed"], s: 0.85 });
  const D = B.dash({ w: 6.8, h: 4.4, at: [4.35, 0, -1.65], y: 0.3, cols: 2, rows: 2, title: "Бизнесийн самбар", px: 1200 });
  D.tile(0, 0, 1, 1, (c, x, y, w, h) => { const v = S.cash[tf()]; B.draw.kpi(c, x, y, w, h, { n: `${tf()}-р сар: мөнгө`, v: M6(v), light: v < 0 ? "err" : "ok", df: dead() ? "дампуурсан" : "", d: dead() ? -1 : NaN }); });
  D.tile(1, 0, 1, 1, (c, x, y, w, h) => { const q = S.sales[Math.max(1, tf())], b = S.bepQ;
    B.draw.gauge(c, x, y, w, h, { v: q, min: 0, max: Math.max(1, (b || q) * 1.6, q * 1.1), n: b ? `BEP ${nfi(b)}/сар` : "BEP хүрэхгүй", t: nfi(q),
      bands: b ? [[b, "#ef4444"], [1e12, "#22c55e"]] : [[1e12, "#ef4444"]] }, { s: 18 }); }, "Борлуулалт ба BEP");
  D.tile(0, 1, 2, 1, (c, x, y, w, h) => B.draw.lines(c, x, y, w, h, [{ n: "Мөнгө", v: S.cash.slice(0, tf() + 1), c: "#2563eb" }, { n: "Хуримт. ашиг", v: S.cum.slice(0, tf() + 1), c: "#16a34a" }],
    { s: 18, xr: [0, SU.N], lines: [{ y: 0, c: "#94a3b8" }] }), "Мөнгөн үлдэгдэл ба хуримтлагдсан ашиг, сая ₮");
  function scene(force) {
    const f = tf(); if (f === lastF && !force) return; lastF = f; const P = obj(pv());
    staff.forEach((m, i) => { m.g.visible = i < P.staff; }); bld.forEach((L, i) => L.forEach((m) => { m.g.visible = i === P.li; }));
    K.setText(sign, dead() ? "Мөнгө дууссан" : SU.LOC[P.li][1], { bg: dead() ? "#b91c1c" : "#1e3a8a" }); D.dirty();
    X.chartCfg({ lines: [{ y: 0, c: "#94a3b8" }, { x: f, c: "#64748b", n: `${f}-р сар` }] });
  }
  // үйлчлүүлэгч: гудамжнаас орж лангуунд үйлчлүүлээд гарна (хөдөлгөөн зөвхөн харагдац — тооцоонд оролцохгүй)
  const PATH = [[-7.6, 2.95], [-2.4, 2.75], [-2.2, 1.35], [-1.6, 0.35], [-1.0, 1.35], [-0.8, 2.75], [7.6, 2.95]];
  function walk(dt) {
    tau += dt; const f = Math.max(1, tf()), P = obj(pv()), dd = S.dem[f] / 30, sv = Math.min(dd, S.capD), nv = dead() ? 0 : Math.round(18 * clamp(sv / 140, 0.1, 1)),
      qn = Math.round(6 * clamp(dd / Math.max(1, S.capD) - 1, 0, 1));
    for (let i = 0; i < 18; i++) {
      if (i >= nv + qn) { crowd.hide(i); continue; }
      if (i >= nv) { const k = i - nv; crowd.set(i, -1.6 + (k % 3 - 1) * 0.5, 1.0 + 0.45 * Math.floor(k / 3) + 0.4, Math.PI); continue; } // дараалал (хүчин чадал хүрэлцэхгүй)
      const ph = (tau / 14 + i / Math.max(1, nv)) % 1; if (ph < 0.015 || ph > 0.985) { crowd.hide(i); continue; }
      const u = ph * (PATH.length - 1), j = Math.min(PATH.length - 2, Math.floor(u)), r = u - j, a = PATH[j], b = PATH[j + 1], sl = (i % 3 - 1) * 1.1 * (j === 2 || j === 3 ? r : j === 4 ? 1 - r : 0);
      crowd.set(i, a[0] + (b[0] - a[0]) * r + sl, a[1] + (b[1] - a[1]) * r, Math.atan2(b[0] - a[0], b[1] - a[1]));
    }
  }
  function chart() {
    const ser = [{ n: "Мөнгөн үлдэгдэл", c: "#2563eb" }, { n: "Хуримтлагдсан ашиг", c: "#16a34a" }]; if (SB) ser.push({ n: "Суурь: мөнгө", c: "#93c5fd" }, { n: "Суурь: ашиг", c: "#86efac" });
    X.chartCfg({ x: "Сар", y: "сая ₮", type: "line", xr: [0, SU.N], yr: undefined, lines: [{ y: 0, c: "#94a3b8" }, { x: tf(), c: "#64748b", n: `${tf()}-р сар` }], series: ser });
    X.plotSet(0, S.cash.map((v, i) => [i, v])); X.plotSet(1, S.cum.map((v, i) => [i, v])); if (SB) { X.plotSet(2, SB.cash.map((v, i) => [i, v])); X.plotSet(3, SB.cum.map((v, i) => [i, v])); }
  }
  const mo = (v, z) => (v == null ? z : v === 0 ? "нээхээс өмнө" : `${v}-р сар`);
  function ui() {
    const P = obj(pv()), r = (a, b) => `<tr><td>${a}</td><td style="text-align:right;white-space:nowrap">${esc(b)}</td></tr>`;
    K.ui(`<table style="width:100%;border-collapse:collapse"><caption style="text-align:left;font-weight:800">Төлөвлөгөө (сургалтын зохиомол өгөгдөл)</caption>`
      + r("Хөрөнгө оруулалт (засвар, тоног)", M6(S.capex)) + r("Эхний мөнгө = өөрийн + зээл − хөрөнгө оруулалт", M6(S.c0))
      + r("Тогтмол зардал F (түрээс, цалин, маркетинг, ашиглалт)", M6(S.F) + "/сар") + r("Зээлийн сарын төлбөр", M6(S.pay))
      + r("Хөрвөлт · хүчин чадал", `${pct(S.conv, 1)} · ${nfi(S.capD)} үйлч./өдөр`) + r("Нэгжийн ахиу ашиг P − V", `${nf(P.price - SU.V, 1)} мянга ₮`)
      + r("BEP = F / (P − V)", S.bepQ ? `${nfi(S.bepQ)} үйлч./сар` : "хүрэхгүй (P ≤ V)") + "</table>"
      + (SB ? `<p style="margin:6px 0 0"><b>Суурь</b> (${esc(SU.LOC[base[0]][1])}, ${nf(base[1], 1)} мянга ₮, ${base[2]} ажилтан, ${base[3]} цаг): NPV ${esc(M6(SB.npv))},`
        + ` мөнгө ${esc(M6(SB.cash[SU.N]))}, мөнгө дуусах ${esc(mo(SB.run, "үгүй"))}.</p>` : ""));
  }
  function verdict() {
    const P = obj(pv()), lostQ = S.dem.reduce((a, d, i) => a + Math.max(0, d - S.sales[i]), 0), dem = S.dem.reduce((a, b) => a + b, 0), avgQ = S.sales.slice(1).reduce((a, b) => a + b, 0) / SU.N;
    let why;
    if (S.run != null) why = S.run === 0 ? `хөрөнгө оруулалт ${esc(M6(S.capex))} нь өөрийн хөрөнгө + зээлээс (${esc(M6(P.eq + P.loan))}) их — нээхээс өмнө мөнгө дутсан.`
      : `эхний мөнгө ${esc(M6(S.c0))} нь эхний саруудын алдагдлыг (танигдах ramp 1 − e<sup>−t/3</sup>: 1-р сард ердөө ${pct(1 - Math.exp(-1 / 3), 0)}) даасангүй —`
        + ` ${S.run}-р сард мөнгө 0-ээс доош орсон; нөөц мөнгөө нэмэх эсвэл тогтмол зардлаа (${esc(M6(S.F))}/сар) бууруулах хэрэгтэй.`;
    else if (!S.bepQ) why = `үнэ ${nf(P.price, 1)} мянга ₮ нь хувьсах өртгөөс (${SU.V}) бага/тэнцүү — үйлчилгээ бүр алдагдалтай тул BEP хүрэхгүй.`;
    else if (lostQ > 0.1 * dem) why = `хүчин чадал (${nfi(S.capD)}/өдөр) эрэлтээс бага байсан тул ${nfi(lostQ)} үйлчилгээ (${pct(lostQ / dem, 0)}) алдаж,`
      + ` ≈ ${esc(M6(lostQ * (P.price - SU.V) / 1000))} ахиу ашиг алдсан.`;
    else why = `сард дунджаар ${nfi(avgQ)} үйлчилгээ нь BEP ${nfi(S.bepQ)}-ээс ${sgn((avgQ / S.bepQ - 1) * 100, 0)} % ${avgQ >= S.bepQ ? "дээгүүр" : "доогуур"};`
      + ` тогтмол зардлын ${pct(SU.LOC[P.li][2] / S.F, 0)} нь түрээс, ${pct(P.staff * P.hours * 30 * SU.WAGE / 1000 / S.F, 0)} нь цалин.`;
    return `<b>24 сар дууслаа${S.run != null ? " — дампуурсан" : ""}.</b> NPV ${esc(M6(S.npv))}, мөнгөн үлдэгдэл ${esc(M6(S.cash[SU.N]))}, хуримтлагдсан ашиг ${esc(M6(S.cum[SU.N]))}.<br>`
      + `BEP хүрсэн: ${esc(mo(S.bep, "хүрээгүй"))}, нөхөх хугацаа: ${S.pb ? S.pb + " сар" : "24 сараас урт"}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw() { calc(); scene(true); chart(); ui(); X.result(t >= SU.N ? verdict() : null); X.act("run", { n: run ? "Түр зогсоох" : "Тоглуулах", icon: run ? "pause" : "play", on: run }); }
  return {
    title: "Жижиг бизнес: алдагдалгүй цэг, мөнгөний нөөц",
    goal: "Жижиг үйлчилгээний цэг нээж <b>24 сар</b> ажиллуулна. Байршил, үнэ, ажилтан, ажлын цаг, санхүүжилтээ сонгож алдагдалгүй цэгт (BEP)"
      + " хэзээ хүрэх, <b>мөнгө дуусахгүй</b> эсэх, хөрөнгө оруулалт хэзээ нөхөгдөхийг туршина.",
    kit: ["Үйлчилгээний цэг (лангуу, ажилтан)", "Гудамжны хүний урсгал ба дараалал", "Байршлын барилгууд", "Бизнесийн самбар (мөнгө, BEP хэмжүүр, мөнгөн урсгал)"],
    theory: "<p><b>Алдагдалгүй цэг:</b> Q<sub>BEP</sub> = F / (P − V) — тогтмол зардлыг нэгжийн ахиу ашгаар нөхөх борлуулалт. P ≤ V бол хүрэхгүй.</p>"
      + "<p><b>Эрэлт:</b> өдрийн урсгал × ажлын цагийн хамрах хувь × хөрвөлт; хөрвөлт = 0.14·(7/P)<sup>1.4</sup>·(1 + 0.25·ln(1 + маркетинг)); шинэ цэг аажмаар"
      + " танигдана: 1 − e<sup>−t/3</sup>; улирлын ±10 % ба ±8 % шуугиантай. Хүчин чадал = ажилтан × цаг × 12 үйлчилгээ.</p>"
      + "<p><b>Санхүү:</b> зээлийн аннуитет PMT = L·r / (1 − (1 + r)<sup>−24</sup>), r = 1.6 %; мөнгө = эхний мөнгө + Σ(CF − PMT) — 0-ээс доош орвол дампуурал."
      + " NPV = −I + Σ CF<sub>t</sub> / 1.012<sup>t</sup>; нөхөх хугацаа — ΣCF ≥ I болох сар.</p>",
    steps: ["Байршил, үнэ, ажилтан, ажлын цагаа сонгоно.", "Өөрийн хөрөнгө, зээлээр хөрөнгө оруулалт ба эхний мөнгөө тооцно.", "«Тоглуулах» дарж 24 сарыг ажиглана: мөнгө 0-ээс доош орох эсэх.",
      "BEP, нөхөх хугацаа, NPV-г уншиж нэг хувилбарыг «Суурь» болгоно.", "Өөр байршил, үнээр суурьтай харьцуулна."],
    params: [{ k: "loc", n: "Байршил", opts: [["c", "Хотын төв (түрээс 8 сая, 900 хүн/өдөр)"], ["n", "Хороолол (2.5 сая, 450 хүн/өдөр)"], ["o", "Захын хороолол (1 сая, 200 хүн/өдөр)"]], v: "n" },
      { k: "price", n: "Үнэ", u: "мянга ₮", min: 4, max: 12, step: 0.1, v: 7 }, { k: "staff", n: "Ажилтан", u: "хүн", min: 1, max: 6, step: 1, v: 1 },
      { k: "hours", n: "Ажлын цаг", u: "цаг/өдөр", min: 8, max: 16, step: 1, v: 10 }, { k: "loan", n: "Зээл (1.6 %/сар, 24 сар)", u: "сая ₮", min: 0, max: 100, step: 5, v: 20 },
      { k: "eq", n: "Өөрийн хөрөнгө", u: "сая ₮", min: 20, max: 80, step: 5, v: 40 }, { k: "mkt", n: "Маркетинг", u: "сая ₮/сар", min: 0, max: 5, step: 0.1, v: 1 }],
    actions: [{ k: "run", n: "Тоглуулах", icon: "play", pri: true }, { k: "end", n: "Төгсгөл рүү", icon: "zap" }, { k: "base", n: "Суурь болгон хадгалах", icon: "tag" }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "Сар", y: "сая ₮", type: "line", xr: [0, SU.N], series: [{ n: "Мөнгөн үлдэгдэл", c: "#2563eb" }, { n: "Хуримтлагдсан ашиг", c: "#16a34a" }] },
    cols: ["Хувилбар", "Байршил", "Үнэ", "Ажилтан", "Цаг", "BEP, үйлч./сар", "Мөнгө дуусах", "Нөхөх, сар", "NPV, сая₮"],
    view: B.stage(16, 7.2, { h: 5 }),
    reset() { seed = seed0(); t = 0; run = false; base = []; key = ""; tau = 0; draw(); crowd.settle(); },
    onParam(k) { calc(); scene(true); chart(); ui(); X.result(t >= SU.N ? verdict() : null); X.step(["loan", "eq"].includes(k) ? 1 : 0); if (base.length) X.step(4); },
    onAction(k) {
      if (k === "run") { if (!run && t >= SU.N) t = 0; run = !run; if (run) X.step(2); draw(); }
      else if (k === "end") { run = false; t = SU.N; X.step(2); draw(); }
      else if (k === "base") { base = pv(); calc(); draw(); X.step(3); X.row(["Суурь", SU.LOC[base[0]][1], base[1], base[2], base[3], SB.bepQ ? Math.round(SB.bepQ) : "—", mo(SB.run, "үгүй"), SB.pb || "> 24",
        +SB.npv.toFixed(1)]); X.note("Одоогийн хувилбар суурь болов — графикт цайвар өнгөөр"); }
      else if (k === "new") { seed = seed0(); t = 0; run = false; draw(); X.note("Шинэ seed: эрэлтийн ±8 % шуугиан шинэчлэгдэв"); }
    },
    tick(dt) { walk(dt); if (!run) return; t = Math.min(SU.N, t + dt * 2.4); if (t >= SU.N) { run = false; X.step(3); draw(); } else scene(false); },
    read() {
      const f = tf();
      return [["Сар", `${f} / ${SU.N}`], ["Нэгжийн ахиу ашиг", `${nf(obj(pv()).price - SU.V, 1)} мянга ₮`], ["BEP", S.bepQ ? nfi(S.bepQ) : "хүрэхгүй", S.bepQ ? "үйлч./сар" : ""],
        ["BEP хүрсэн сар", mo(S.bep, "хүрээгүй")], ["Мөнгө дуусах сар", mo(S.run, "дуусахгүй")], ["Нөхөх хугацаа", S.pb ? `${S.pb} сар` : "24 сараас урт"],
        ["NPV (24 сар, 1.2 %/сар)", M6(S.npv)], ["Мөнгөн үлдэгдэл", M6(S.cash[f]) + (dead() ? " — дампуурсан" : "")]];
    },
    busy: () => run,
    snap: () => ({ seed, t: +t.toFixed(3), run: run ? 1 : 0, base: base.slice() }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = Math.floor(+s.seed); if (sd >= 1 && sd <= 4294967295) seed = sd;
      t = clamp(fin(+s.t), 0, SU.N); run = !!s.run && t < SU.N;
      base = Array.isArray(s.base) && s.base.length === SU.P.length && s.base.every((v) => Number.isFinite(+v))
        ? s.base.map((v, i) => (i ? clamp(+v, SU.P[i][1], SU.P[i][2]) : clamp(Math.round(+v), 0, 2))) : [];
      K.settle(); draw(); crowd.settle();
    },
  };
};
M.startup.model = { SU, run: suRun };
/* ======================= strat — W1 ======================= */
/* Бизнесийн багц [Т, ганц баг], 6 жил (сургалтын зохиомол өгөгдөл). M — мянган ш, P ба c — мянга ₮/ш, мөнгө — сая ₮.
   4 нэгж: зах зээлийн өсөлт g₀ = 14 / 11 / 3 / 1 %, харьцангуй хувь rs = s / L (L — хамгийн том өрсөлдөгчийн хувь 20 %) = 0.4 / 1.6 / 2.0 / 0.5.
   Зах зээл төлөвшинө: g_t = g₀·0.92^t, M′ = M·(1 + g_t); жилийн эрэлтийн шуугиан ±4 % (seed). Үнэ жилд 5 % буурна.
   Туршлагын муруй c = c₀·((Q_хуримтлал + V) / Q₀)^log₂0.8, Q₀ = 5·V₀ > 0. Ашиг op = S − V·c − F.
   Төсөв = өмнөх жилийн Σop-ийн 30 % (1-р жилд эхлэлийн төлвөөр); I_i = төсөв·w_i, w = гулсуур / Σ (Σ = 0 → тэнцүү). Ургац хураавал I = 0 (мөнгө
   хэмнэгдэнэ), үнэ +4 %, хувь жилд 4 %-иар (харьцангуй) буурна. Шаардлагатай = 0.6·g·S; Δs = k·(I − шаардлагатай) / S, k = 0.5·(0.25 + 5g) —
   тодорхойлолтын тогтмол k-г өсөлтөөр жигнэв (хурдан өсөх зах зээлд хувь олох, алдах хялбар; тогтмол k-д «бүгдийг үнээ рүү» хэт ашигтай гарсан);
   өсөхөд ×(1 − s / 0.6) ханалт; |Δs| ≤ 6 пункт/жил; s ∈ [1 %, 60 %].
   Оноо = Σ(op − I) / 1.1^(t+1) + TV; TV = Σ max(0, op_дараагийн жил)·(5 + 20·g) / 1.1⁶ — 6-р жилийн ЭЦСИЙН төлвөөр (сүүлийн жилийн хөрөнгө оруулалт ч тооцогдоно).
   Тэнцвэртэй үнэлгээний карт (0–100): санхүү — ашгийн маржин / 40 %; хэрэглэгч — орлогоор жигнэсэн зах зээлийн хувь / 50 %; дотоод процесс —
   туршлагаар буурсан өртөг / 40 %; суралцахуй ба өсөлт — шинэ бизнесийн (А, Б) орлогын хувь / 80 %.
   ✓ (node, seed 7 ба 12345): тэнцвэртэй 35/35/20/10 ≈ 13.0 тэрбум > бүгдийг од руу ≈ 10.5 > бүгдийг үнээ рүү ≈ 7.8. */
const SG = { N: 6, R: 0.1, B: 0.3, RQ: 0.6, K: 0.5, CAP: 0.6, DM: 0.06, HV: 1.04, HE: 0.04, GD: 0.92, PD: 0.95, LC: Math.log2(0.8), L: 0.2, NZ: 0.04, MID: [1, 0.07],
  A0: [35, 35, 20, 10], QN: ["Асуулт", "Од", "Нохой", "Саалийн үнээ"],
  U: [{ k: "А", n: "Ухаалаг төхөөрөмж", g: 0.14, s: 0.08, M: 100, P: 50, c: 42, F: 30, col: "#7c3aed" },
    { k: "Б", n: "Цахим үйлчилгээ", g: 0.11, s: 0.32, M: 150, P: 40, c: 28, F: 120, col: "#d97706" },
    { k: "В", n: "Хүнсний үйлдвэр", g: 0.03, s: 0.40, M: 250, P: 30, c: 19, F: 200, col: "#16a34a" },
    { k: "Г", n: "Хэвлэл", g: 0.01, s: 0.10, M: 120, P: 25, c: 23, F: 25, col: "#64748b" }] };
SG.U.forEach((U) => { U.Q0 = 5 * U.M * U.s; });
const sgAt = (U, q, t, hv, e = 1) => { const g = U.g * SG.GD ** t, V = q.M * q.s * e, P = U.P * SG.PD ** t * (hv ? SG.HV : 1), c = U.c * ((q.Qc + V) / U.Q0) ** SG.LC, S = V * P;
  return { g, V, P, c, S, op: S - V * c - U.F }; };
const sgQd = (rs, g) => (g >= SG.MID[1] ? (rs >= SG.MID[0] ? 1 : 0) : (rs >= SG.MID[0] ? 3 : 2));
const sgFix = (d) => { const o = {}; for (let i = 0; i < 4; i++) { o["a" + i] = clamp(Math.round(fin(+d?.["a" + i], SG.A0[i])), 0, 100); o["h" + i] = +d?.["h" + i] === 1 ? 1 : 0; } return o; };
const sgW = (d) => { const a = [0, 1, 2, 3].map((i) => d["a" + i]), s = a.reduce((x, y) => x + y, 0); return s > 0 ? a.map((v) => v / s) : [0.25, 0.25, 0.25, 0.25]; };
const sgInit = () => { const u = SG.U.map((U) => ({ s: U.s, M: U.M, Qc: U.Q0 })); return { u, bud: SG.B * SG.U.reduce((a, U, i) => a + sgAt(U, u[i], 0, 0).op, 0), npv: 0 }; };
const sgTV = (w, t) => SG.U.reduce((a, U, i) => { const o = sgAt(U, w.u[i], t, 0); return a + Math.max(0, o.op) * (5 + 20 * o.g); }, 0) / (1 + SG.R) ** t;
const sgBsc = (u) => { const S = u.reduce((a, o) => a + o.S, 0) || 1, f = (v, m) => +(clamp(v / m, 0, 1) * 100).toFixed(1);
  return [f(u.reduce((a, o) => a + o.op, 0) / S, 0.4), f(u.reduce((a, o) => a + o.s1 * o.S, 0) / S, 0.5), f(u.reduce((a, o, i) => a + (1 - o.c / SG.U[i].c) * o.S, 0) / S, 0.4),
    f((u[0].S + u[1].S) / S, 0.8)]; };
function sgStep(w, D, t, R) {
  const d = D[0], wt = sgW(d), bud = w.bud, eps = SG.U.map(() => clamp(1 + SG.NZ * R.g(), 1 - 2 * SG.NZ, 1 + 2 * SG.NZ)), msg = [];
  const u = SG.U.map((U, i) => {
    const q = w.u[i], hv = d["h" + i], o = sgAt(U, q, t, hv, eps[i]), I = hv ? 0 : bud * wt[i], req = SG.RQ * o.g * o.S, s0 = q.s;
    let ds = SG.K * (0.25 + 5 * o.g) * (I - req) / Math.max(1e-9, o.S); if (ds > 0) ds *= 1 - s0 / SG.CAP; if (hv) ds -= SG.HE * s0;
    ds = clamp(ds, -SG.DM, SG.DM); q.s = clamp(s0 + ds, 0.01, SG.CAP); q.Qc += o.V; q.M *= 1 + o.g;
    const a = sgQd(s0 / SG.L, o.g), b = sgQd(q.s / SG.L, U.g * SG.GD ** (t + 1)); if (a !== b) msg.push(`${U.k}: ${SG.QN[a]} → ${SG.QN[b]}`);
    return { ...o, hv, I, req, s: s0, s1: q.s, rs: s0 / SG.L, rs1: q.s / SG.L, net: o.op - I };
  });
  const S = u.reduce((a, o) => a + o.S, 0), op = u.reduce((a, o) => a + o.op, 0), I = u.reduce((a, o) => a + o.I, 0), net = op - I, pv = net / (1 + SG.R) ** (t + 1);
  w.npv += pv; w.bud = SG.B * Math.max(0, op); const tv = sgTV(w, t + 1);
  return { world: w, out: [{ u, S, op, I, net, bud, nb: w.bud, pv, npv: w.npv, tv, score: w.npv + tv, f: sgBsc(u) }], msg };
}
// ижил seed дээр өөр стратегийг дахин тоглуулах (game-ийн step-ийн R = rx(hash(seed, 2, t)) — дүгнэлтийн харьцуулалтад)
function sgPlay(seed, decs) { const w = sgInit(); let o = null; decs.forEach((d, t) => { o = sgStep(w, [sgFix(d)], t, rx(BIZ.hash(seed, 2, t))).out[0]; }); return o; }

M.strat = (X, K, B) => {
  const T3 = K.T, tx = KIT.tx, U = SG.U, G = game({ rounds: SG.N, teams: ["Та"], init: sgInit, fix: sgFix, ai: () => ({}), step: sgStep });
  const W0 = sgInit(), U0 = U.map((u, i) => ({ ...sgAt(u, W0.u[i], 0, 0), s1: u.s })), F0 = sgBsc(U0), SC0 = sgTV(W0, 0);
  // 3D: ширээн дээрх 2×2 матриц (rs 0–3 → x, g 0–16 % → z), нэгжийн бөмбөлөг (радиус ∝ √борлуулалт) ба замнал, ирэх жилийн хөрөнгө оруулалтын багана, самбар
  const Y0 = 0.12, TY = Y0 + 0.03, MX = (rs) => -7 + 2.5 * clamp(rs, 0, 3), MZ = (g) => 2.7 - 32.5 * clamp(g, 0, 0.16), flat = (m, x, z, y = TY + 0.01) => { m.rotation.x = -Math.PI / 2; return K.put(m, x, y, z); };
  const x0 = MX(0), x1 = MX(3), xm = MX(SG.MID[0]), z0 = MZ(0.16), z1 = MZ(0), zm = MZ(SG.MID[1]);
  K.put(K.plate(16, 7.2, "#d5dce6"));
  K.put(K.sculpt("sgmat", (s) => {
    s.box(x1 - x0 + 0.3, 0.02, z1 - z0 + 0.3, (x0 + x1) / 2, 0, (z0 + z1) / 2, "#ffffff");
    [[x0, xm, z0, zm, "#ede9fe"], [xm, x1, z0, zm, "#fef3c7"], [x0, xm, zm, z1, "#e2e8f0"], [xm, x1, zm, z1, "#dcfce7"]]
      .forEach(([a, b, c, e, col]) => s.box(b - a - 0.04, 0.01, e - c - 0.04, (a + b) / 2, 0.015, (c + e) / 2, col));
    s.box(0.05, 0.012, z1 - z0, xm, 0.022, (z0 + z1) / 2, "#475569").box(x1 - x0, 0.012, 0.05, (x0 + x1) / 2, 0.022, zm, "#475569");
  }), 0, Y0, 0);
  // квадрантын нэр: дээд хоёр — матрицын ар талд (бөмбөлөг халхлахгүй), «Нохой» — дундын шугамын доор (Г-гийн замаас зайтай), «Саалийн үнээ» — урд ирмэгт
  [[(x0 + xm) / 2, z0 - 0.32], [(xm + x1) / 2, z0 - 0.32], [x0 + 0.65, zm + 0.25], [x1 - 1.0, z1 - 0.25]].forEach(([x, z], i) => flat(K.text(SG.QN[i], { h: 0.3, size: 56, color: "#64748b" }), x, z));
  flat(K.text("Харьцангуй зах зээлийн хувь →", { h: 0.28, size: 56, color: "#334155" }), (x0 + x1) / 2, z1 + 0.62);
  [0, 1, 2, 3].forEach((v) => flat(K.text(String(v), { h: 0.24, size: 48, color: "#475569" }), MX(v), z1 + 0.3));
  const ya = K.text("Зах зээлийн өсөлт →", { h: 0.28, size: 56, color: "#334155" }); ya.rotation.set(-Math.PI / 2, 0, Math.PI / 2); K.put(ya, x0 - 0.68, TY + 0.01, (z0 + z1) / 2);
  [0, 0.07, 0.14].forEach((g) => flat(K.text(`${Math.round(g * 100)} %`, { h: 0.22, size: 48, color: "#475569" }), x0 - 0.3, MZ(g)));
  const rOf = (S) => clamp(0.115 * Math.sqrt(Math.max(0, S) / 100), 0.1, 0.85);
  const balls = U.map((u) => { const g = new T3.Group(), b = K.mesh(K.ballGeo(), u.col), lb = K.text(u.k, { h: 0.3, size: 56, color: "#0f172a", bg: "#ffffff" });
    g.add(b, lb); K.put(g); return { g, b, lb, r: 0.3, tr: K.trace(SG.N + 1, u.col, 0.028) }; });
  const setR = (q, r) => { q.r = r; q.b.scale.setScalar(r); q.b.position.y = r; q.lb.position.y = 2 * r + 0.25; };
  const inv = B.bars3d({ n: 4, w: 0.5, d: 0.5, gap: 0.65, h: 1.1, colors: U.map((u) => u.col), at: [4.4, Y0, 2.15], vals: true, fmt: (v) => nf(v, 0), lh: 0.32 });
  flat(K.text("Ирэх жилийн хөрөнгө оруулалт, сая ₮", { h: 0.24, size: 56, color: "#334155" }), 4.4, 3.3);
  // самбар: оноо, тэнцвэртэй үнэлгээний карт, нэгж бүрийн цэвэр мөнгөн урсгал
  const D = B.dash({ w: 6.8, h: 4.4, at: [4.4, 0, -1.65], y: 0.3, cols: 2, rows: 2, title: "Багцын самбар", px: 1200 });
  D.tile(0, 0, 1, 1, (c, x, y, w, h) => { const o = G.out()?.[0], p = G.t > 1 ? G.hist[G.t - 2].out[0].score : SC0, dd = o ? o.score - p : NaN;
    B.draw.kpi(c, x, y, w, h, { n: G.t ? `${G.t}-р жилийн эцэст` : "Эхлэлийн үнэлгээ", v: M6(o ? o.score : SC0), d: dd, df: o ? `${dd >= 0 ? "+" : ""}${M6(dd)}` : "", spark: [SC0, ...G.series("score")] }); },
    "Оноо = NPV + үлдэгдэл үнэ цэнэ");
  D.tile(1, 0, 1, 1, (c, x, y, w, h) => { const o = G.out()?.[0];
    B.draw.radar(c, x, y, w, h, { axes: ["Санхүү", "Хэрэглэгч", "Дотоод процесс", "Суралцахуй"], series: [{ n: "Эхлэл", v: F0, c: "#94a3b8" }, ...(o ? [{ n: `${G.t}-р жил`, v: o.f, c: "#2563eb" }] : [])] },
      { max: 100, s: 18 }); }, "Тэнцвэртэй үнэлгээний карт");
  D.tile(0, 1, 2, 1, (c, x, y, w, h) => {
    if (!G.t) { tx(c, "«Жилийг явуулах» дарахад нэгж бүрийн цэвэр мөнгөн урсгал энд гарна", x + w / 2, y + h / 2, { s: 20, a: "center", c: "#64748b", max: w - 20 }); return; }
    B.draw.cols(c, x, y, w, h, { labels: G.hist.map((_, i) => `${i + 1}-р жил`), series: U.map((u, i) => ({ n: u.k, v: G.hist.map((hh) => hh.out[0].u[i].net), c: u.col })) },
      { stack: true, s: 18, lines: [{ y: 0, c: "#475569" }] }); }, "Цэвэр мөнгөн урсгал (ашиг − хөрөнгө оруулалт), сая ₮");
  // k-р жилийн эцсийн төлөв (k = 0 — эхлэл): харьцангуй хувь, өсөлт, тухайн жилийн борлуулалт
  const st = (k) => U.map((u, i) => (k === 0 ? { rs: u.s / SG.L, g: u.g, S: U0[i].S } : { rs: G.hist[k - 1].out[0].u[i].rs1, g: u.g * SG.GD ** k, S: G.hist[k - 1].out[0].u[i].S }));
  const chOf = () => (["mat", "cf", "sh"].includes(X.p.ch) ? X.p.ch : "mat");
  // хэрэглэгчийн төлөвлөж буй хуваарилалт (step-тэй ижил томьёо, шуугиангүй)
  function prev() {
    const d = sgFix(X.p), wt = sgW(d), w = G.world, t = G.t;
    return U.map((u, i) => { const hv = d["h" + i], o = sgAt(u, w.u[i], t, hv); return { ...o, hv, wt: wt[i], I: hv ? 0 : w.bud * wt[i], req: SG.RQ * o.g * o.S, rs: w.u[i].s / SG.L }; });
  }
  const zeroW = () => { const d = sgFix(X.p); return d.a0 + d.a1 + d.a2 + d.a3 === 0; };
  function plan(now) { const o = G.done ? G.out()[0].u : prev(); inv.set(o.map((q) => q.I), U.map((u) => u.k)); if (now) inv.settle(); }
  function chart() {
    const k = chOf(), ser = U.map((u) => ({ n: u.k, c: u.col })), P = Array.from({ length: G.t + 1 }, (_, j) => st(j));
    if (k === "mat") {
      X.chartCfg({ x: "Харьцангуй зах зээлийн хувь (s / L)", y: "Зах зээлийн өсөлт, %", type: "both", xr: [0, 3], yr: [0, 16], lines: [{ x: 1, c: "#64748b" }, { y: 7, c: "#64748b" }], series: ser });
      U.forEach((_, i) => X.plotSet(i, P.map((p) => [p[i].rs, p[i].g * 100])));
    } else if (k === "cf") {
      X.chartCfg({ x: "Жил", y: "Цэвэр мөнгөн урсгал, сая ₮", type: "both", xr: [1, SG.N], yr: undefined, lines: [{ y: 0, c: "#94a3b8" }], series: [...ser, { n: "Нийт", c: "#0f172a" }] });
      U.forEach((_, i) => X.plotSet(i, G.hist.map((hh, t) => [t + 1, hh.out[0].u[i].net]))); X.plotSet(4, G.hist.map((hh, t) => [t + 1, hh.out[0].net]));
    } else {
      X.chartCfg({ x: "Жил", y: "Зах зээлийн хувь, %", type: "both", xr: [0, SG.N], yr: undefined, lines: null, series: ser });
      U.forEach((_, i) => X.plotSet(i, P.map((p, j) => [j, p[i].rs * SG.L * 100])));
    }
  }
  function rows() { X.clearRows(); G.hist.forEach((hh, i) => { const o = hh.out[0];
    X.row([String(i + 1), ...o.u.map((q) => nf(q.s1 * 100, 1)), nfi(o.op), nfi(o.I), nfi(o.net), nfi(o.score)]); }); }
  function ui() {
    const p = prev(), w = G.world, td = (v, col) => `<td style="text-align:right;white-space:nowrap${col ? ";font-weight:800;color:" + col : ""}">${esc(v)}</td>`;
    let h = `<p style="margin:0 0 4px"><b>${G.done ? "Тоглоом дууссан — эцсийн төлөв" : `${G.t + 1}-р жилийн төлөвлөгөө`}</b> (сургалтын зохиомол өгөгдөл)</p>`
      + `<table style="width:100%;border-collapse:collapse;font-size:.92em;margin:4px 0"><tr><th style="text-align:left">Нэгж · байрлал · өсөлт g · харьц. хувь rs</th>`
      + `<th style="text-align:right">Борлуулалт, ₮</th><th style="text-align:right">Хувиа барихад, ₮</th><th style="text-align:right">Төлөвлөсөн, ₮</th></tr>`;
    p.forEach((o, i) => { h += `<tr style="border-top:1px solid #e2e8f0"><td><b style="color:${U[i].col}">${esc(U[i].k + " · " + U[i].n)}</b><br><span style="color:#64748b">`
      + `${esc(SG.QN[sgQd(o.rs, o.g)])} · g ${pct(o.g, 1)} · rs ${nf(o.rs, 2)}</span></td>`
      + `${td(M6s(o.S))}${td(M6s(o.req))}${td(o.hv ? "хураана" : M6s(o.I), o.hv || o.I < o.req ? "#b91c1c" : "#15803d")}</tr>`; });
    h += `</table><p style="margin:4px 0 0">Хөрөнгө оруулалтын төсөв <b>${esc(M6(w.bud))}</b> (өмнөх жилийн ашгийн 30 %). Хуваарилалт: `
      + `${esc(p.map((o, i) => `${U[i].k} ${o.hv ? "хураана" : pct(o.wt, 0)}`).join(", "))}${zeroW() ? " (бүх жин 0 → тэнцүү)" : ""}. `
      + `Төлөвлөсөн нь хувиа барих хэмжээнээс бага (улаан) бол хувь буурна.</p>`;
    K.ui(h);
  }
  function verdict() {
    const H = G.hist.map((hh) => hh.out[0]), last = H[H.length - 1], my = G.my, n = my.length;
    const wA = U.map((_, i) => my.reduce((a, d) => a + (d["h" + i] ? 0 : sgW(d)[i]), 0) / n), hvN = U.map((_, i) => my.filter((d) => d["h" + i]).length);
    const ref = (d) => sgPlay(G.seed, Array(SG.N).fill(d)).score, bal = ref({}), star = ref({ a0: 0, a1: 100, a2: 0, a3: 0 }), cow = ref({ a0: 0, a1: 0, a2: 100, a3: 0 });
    const sh = (i) => `${pct(U[i].s, 0)} → ${pct(last.u[i].s1, 0)}`;
    let why;
    if (wA[1] >= 0.6) why = `хөрөнгө оруулалтын ${pct(wA[1], 0)}-ийг «Од» Б руу чиглүүлсэн: Б-ийн хувь ${sh(1)} болсон ч ханалтаас (×(1 − s / 0.6)) болж нэмэлт мөнгө бүрийн өгөөж буурсан,`
      + ` харин А-гийн хувь ${sh(0)} болж ирээдүйн «од»-гүй үлдсэн.`;
    else if (wA[2] + wA[3] >= 0.5) why = `хөрөнгө оруулалтын ${pct(wA[2] + wA[3], 0)} нь өсөлт багатай В, Г руу очсон: тэнд k = 0.5·(0.25 + 5g) бага тул мөнгө хувь болох нь удаан,`
      + ` үлдэгдэл үнэ цэнийн үржүүлэгч (5 + 20g) ч бага. Өсөж буй А-гийн хувь ${sh(0)}, Б-ийнх ${sh(1)} болсон.`;
    else if (hvN[0] + hvN[1] > 0) why = `өсөлттэй нэгжээс (А, Б) нийт ${hvN[0] + hvN[1]} удаа ургац хураасан: богино хугацааны мөнгө нэмэгдсэн ч хувь нь буурч (А ${sh(0)}, Б ${sh(1)}),`
      + ` хамгийн өндөр үржүүлэгчтэй үлдэгдэл үнэ цэнэ ${esc(M6(last.tv))} болж багассан.`;
    else if (hvN[2] >= 3) why = `«Саалийн үнээ» В-г ${hvN[2]} жил хураасан: үнэ +4 % мөнгө авчирсан ч хувь ${sh(2)} болж, хамгийн том ашгийн эх үүсвэрийн ирээдүйн ашиг буурсан —`
      + ` үнээг «барих» нь хямд (жилд ердөө 0.6·g·S ≈ ${esc(M6(last.u[2].req))}).`;
    else why = `мөнгийг өсөлттэй нэгжүүдэд төвлөрүүлж (А + Б ${pct(wA[0] + wA[1], 0)}), В-гийн хувийг барьсан (${sh(2)}): том хувьтай нэгж туршлагын муруйгаар хурдан хямдарч`
      + ` (Б-ийн нэгжийн өртөг ${pct(1 - last.u[1].c / U[1].c, 0)} буурсан) үнийн жилийн 5 %-ийн бууралтыг нөхсөн${hvN[3] ? `, Г-г хураасан нь хөрөнгө оруулалтыг хэмнэсэн` : ""}.`;
    return `<b>6 жил дууслаа.</b> Оноо ${esc(M6(last.score))} = мөнгөн урсгалын NPV ${esc(M6(last.npv))} + үлдэгдэл үнэ цэнэ ${esc(M6(last.tv))}.<br>`
      + `Ижил нөхцөлд: тэнцвэртэй 35/35/20/10 — ${esc(M6(bal))}, бүгдийг од руу — ${esc(M6(star))}, бүгдийг саалийн үнээ рүү — ${esc(M6(cow))}.<br>`
      + `Тэнцвэртэй үнэлгээний карт (100-аас): санхүү ${nf(last.f[0], 0)}, хэрэглэгч ${nf(last.f[1], 0)}, дотоод процесс ${nf(last.f[2], 0)}, суралцахуй ${nf(last.f[3], 0)}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) {
    const k = G.t, P = Array.from({ length: k + 1 }, (_, j) => st(j));
    balls.forEach((q, i) => { const S = P[k][i], to = [MX(S.rs), TY, MZ(S.g)], r = rOf(S.S); q.tr.set(P.map((p) => [MX(p[i].rs), TY + 0.012, MZ(p[i].g)]));
      if (now) { q.g.position.set(...to); setR(q, r); } else { K.move(q.g, to, 0.9); const r0 = q.r; K.tween(0.9, (f) => setR(q, r0 + (r - r0) * f), null, "sgr" + i); } });
    plan(now); D.dirty(); chart(); rows(); ui(); X.result(G.done ? verdict() : null);
  }
  return {
    title: "Бизнесийн багц: өсөлт–хувийн матриц ба туршлагын муруй",
    goal: "Дөрвөн бизнес нэгжтэй компанийн хөрөнгө оруулалтын төсвийг 6 жил хуваарилна. Өсөлт–хувийн матрицаар нэгж бүрийн байрлалыг уншиж,"
      + " <b>мөнгөн урсгалын NPV + үлдэгдэл үнэ цэнийн</b> оноогоо хамгийн их болгохыг зорино.",
    kit: ["Ширээн дээрх өсөлт–хувийн 2×2 матриц (Асуулт, Од, Нохой, Саалийн үнээ)", "4 бизнес нэгжийн бөмбөлөг (радиус ∝ √борлуулалт) ба замнал",
      "Ирэх жилийн хөрөнгө оруулалтын 3D багана", "Багцын самбар: оноо, тэнцвэртэй үнэлгээний карт, мөнгөн урсгал"],
    theory: "<p><b>Өсөлт–хувийн матриц:</b> босоо тэнхлэг — зах зээлийн өсөлт g, хэвтээ — харьцангуй хувь rs = s / L (L — хамгийн том өрсөлдөгчийн хувь, 20 %)."
      + " Хуваах шугам: rs = 1 ба g = 7 % (салбарын дундаж). <b>Од</b> — өсөлт, хувь хоёул өндөр; <b>Саалийн үнээ</b> — өсөлт бага, хувь өндөр (мөнгө өгдөг);"
      + " <b>Асуулт</b> — өсөлт өндөр, хувь бага (мөнгө шаарддаг); <b>Нохой</b> — хоёул бага.</p>"
      + "<p><b>Хувийн динамик:</b> хувиа барихад жилд 0.6·g·S хөрөнгө оруулалт хэрэгтэй; Δs = k·(I − 0.6·g·S) / S, k = 0.5·(0.25 + 5g) — хурдан өсөх зах зээлд хувь олох,"
      + " алдах хялбар. Хувь өсөхөд ×(1 − s / 0.6) ханалт, жилд ±6 пунктээс хэтрэхгүй. Зах зээлийн өсөлт жил бүр 0.92 дахин буурна (төлөвшил), үнэ 5 % буурна.</p>"
      + "<p><b>Туршлагын муруй:</b> c = c<sub>0</sub>·(Q<sub>хуримтлал</sub> / Q<sub>0</sub>)<sup>log₂0.8</sup> — хуримтлагдсан үйлдвэрлэл 2 дахин өсөхөд нэгжийн өртөг 20 % буурна;"
      + " том хувьтай нэгж хурдан хямдарна.</p>"
      + "<p><b>Төсөв ба ургац хураах:</b> хөрөнгө оруулалтын төсөв = өмнөх жилийн нийт ашгийн 30 %; гулсуурын жинг нийлбэрт нь хувааж хуваарилна (бүгд 0 бол тэнцүү)."
      + " «Ургац хураах» нэгжид хөрөнгө оруулахгүй (мөнгө хэмнэгдэнэ), үнийг 4 % өсгөх тул хувь жилд 4 %-иар буурна.</p>"
      + "<p><b>Оноо</b> = Σ(ашиг − хөрөнгө оруулалт) / 1.1<sup>t</sup> + үлдэгдэл үнэ цэнэ; үлдэгдэл = Σ max(0, дараагийн жилийн ашиг)·(5 + 20·g) / 1.1<sup>6</sup>."
      + " <b>Тэнцвэртэй үнэлгээний карт:</b> санхүү (ашгийн маржин), хэрэглэгч (жигнэсэн зах зээлийн хувь), дотоод процесс (туршлагаар буурсан өртөг),"
      + " суралцахуй ба өсөлт (шинэ бизнес А, Б-ийн орлогын хувь).</p>",
    steps: ["Хажуугийн самбараас 4 нэгжийн өсөлт, харьцангуй хувь, хувиа барихад шаардлагатай хөрөнгийг уншина.",
      "Хөрөнгө оруулалтын жинг 4 гулсуураар хуваарилна; өсөлт багатай нэгжид «ургац хураах»-ыг авч үзнэ.",
      "«Жилийг явуулах» дарж бөмбөлгүүд матрицад хэрхэн шилжихийг ажиглана.", "Графикийг матриц / мөнгөн урсгал / зах зээлийн хувь руу сольж харьцуулна.",
      "«Буцаах»-аар өөр хуваарилалт (бүгдийг од руу, бүгдийг үнээ рүү …) туршина.", "6 жилийг дуусгаж оноо, тэнцвэртэй үнэлгээний картын дүгнэлтийг уншина."],
    params: [...U.map((u, i) => ({ k: "a" + i, n: `${u.k} · ${u.n} (жин)`, u: "", min: 0, max: 100, step: 5, v: SG.A0[i] })),
      ...U.map((u, i) => ({ k: "h" + i, n: `${u.k} — ургац хураах`, bool: true, v: false })),
      { k: "ch", n: "График", opts: [["mat", "Өсөлт–хувийн матриц"], ["cf", "Цэвэр мөнгөн урсгал"], ["sh", "Зах зээлийн хувь"]], v: "mat" }],
    actions: [{ k: "go", n: "Жилийг явуулах", icon: "play", pri: true }, { k: "undo", n: "Буцаах", icon: "back" }, { k: "new", n: "Шинэ тоглоом", icon: "shuffle" }],
    chart: { x: "Харьцангуй зах зээлийн хувь (s / L)", y: "Зах зээлийн өсөлт, %", type: "both", xr: [0, 3], yr: [0, 16], series: U.map((u) => ({ n: u.k, c: u.col })) },
    cols: ["Жил", "А хувь, %", "Б хувь, %", "В хувь, %", "Г хувь, %", "Ашиг, сая₮", "Хөрөнгө оруулалт, сая₮", "Цэвэр урсгал, сая₮", "Оноо, сая₮"],
    view: B.stage(16, 7.2, { h: 6 }),
    reset() { G.reset(seed0()); draw(true); },
    onParam(k) { if (k === "ch") { chart(); X.step(3); } else { X.step(1); ui(); plan(false); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(sgFix(X.p))[0], m = G.hist[G.t - 1].msg; X.step(0); X.step(1); X.step(2); if (G.done) X.step(5); draw(false);
        X.note(`${G.t}-р жил: ашиг ${M6(o.op)}, хөрөнгө оруулалт ${M6(o.I)}, оноо ${M6(o.score)}${m.length ? " · " + m.join(", ") : ""}`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах жил алга"); return; } X.step(4); draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    read() {
      const o = G.out()?.[0], f = o ? o.f : F0;
      return [["Жил", `${G.t} / ${SG.N}`], ["Оноо (NPV + үлдэгдэл үнэ цэнэ)", M6(o ? o.score : SC0)], ["Мөнгөн урсгалын NPV", M6(o ? o.npv : 0)], ["Үлдэгдэл үнэ цэнэ", M6(o ? o.tv : SC0)],
        ["Хөрөнгө оруулалтын төсөв", M6(G.world.bud)], ["Санхүү / хэрэглэгч", `${nf(f[0], 0)} / ${nf(f[1], 0)}`, "оноо (100)"], ["Дотоод процесс / суралцахуй", `${nf(f[2], 0)} / ${nf(f[3], 0)}`, "оноо (100)"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else chart(); },
  };
};
M.strat.model = { SG, at: sgAt, quad: sgQd, fix: sgFix, w: sgW, init: sgInit, tv: sgTV, bsc: sgBsc, step: sgStep, play: sgPlay };

BIZ.engine("badm", M);
})();
