/* surgalt.mn — лабораторийн хөдөлгүүр «hrm» (Хүний нөөцийн менежмент). Нийтлэг kit: lab-sim-bizk.js (SGBizKit) ← lab-sim-itk.js (SGLabKit).
   Туршилтын гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-bizk.js-ийн толгойд; дүрэм — tools/labdev/plan/spec-00-common.txt, spec-W4-hrm-opm.txt.
   dept    — [Т] ХН-ийн хэлтсийн 6 жилийн тоглоом, 4 байгууллага нэг хөдөлмөрийн зах зээлд: эргэц, нөхөх хугацаа, бүтээмж, ХН-ийн өгөөж
   plan    — [С] Марковын орон тооны загвар: 4 зэрэглэл, дэвших / гарах / гаднаас авах, эрэлттэй тулгах (детерминистик)
   service — [Т] мэргэжлийн үйлчилгээний пүүсийн хүчин чадал: ашиглалт, хоцрогдолтой ажилд авалт, 2 өрсөлдөгч, 8 улирал
   shift   — [О] ачааллаас ээлжийн хуваарь: Эрланг C-ийн шаардлага, 5 ээлжийн хамралт, шунахай эвристик
   attr    — [Ш] ажлаас гарах эрсдэлийн шийдвэрийн мод (Жини), босго ба ашиг, нэвчилт, тэгш байдлын шалгалт
   Бүтэц: горим бүр «===== нэр =====» хэсэгт — цэвэр загвар + M.<нэр> = (X, K, B) => инстанс; цэвэр загвар M.<нэр>.model-д (node-оор тест хийхэд).
   Kit-д байхгүй туслах (энэ файлд): ar — хуримтлалтай бүхэлчлэл (орон тоо бүхэл, санамсаргүй биш). */
(() => {
"use strict";
const KIT = window.SGLabKit, BIZ = window.SGBizKit; if (!KIT || !BIZ) return;
const { clamp, fin, nf, nfi, seed0, esc, keep, tx, table, mixc } = KIT, { money, pct, sgn, game, mci, rx, st, mmc, erlangN, TEAM } = BIZ;
const M = {}, TN = ["Та", "Альфа", "Бета", "Гамма"], M6 = (v) => money(v * 1e6), M6s = (v) => money(v * 1e6, "");
const lgt = (z) => 1 / (1 + Math.exp(-z));
// ar(acc, түлхүүр, x) — бутархай x-ийг бүхэлчилж, үлдэгдлийг acc-д хуримтлуулна (жишээ нь 3 жил 0.4 хүн → 0, 0, 1)
const ar = (o, k, x) => { const v = fin(o[k]) + Math.max(0, fin(x)), n = Math.floor(v + 1e-9); o[k] = v - n; return n; };
const tr = (n, v, b) => `<tr${b ? ' style="font-weight:800;border-top:1px solid #cbd5e1"' : ""}><td>${esc(n)}</td><td style="text-align:right;white-space:nowrap">${esc(v)}</td></tr>`;
const tb = (cap, rows) => `<table style="width:100%;border-collapse:collapse;margin:6px 0"><caption style="text-align:left;font-weight:800;padding:2px 0">${esc(cap)}</caption>${rows.join("")}</table>`;

/* ======================= dept — хүний нөөцийн хэлтсийн удирдлага [Т] =======================
   4 байгууллага нэг хөдөлмөрийн зах зээлд 6 жил. Мөнгө — сая ₮; зах зээлийн медиан цалин 24 сая ₮/жил (жилд +4 %), ажилтны бүтээгдэхүүн 40 сая ₮/жил.
   Нийт шагнал tr = цалин/100 + 0.6·(хангамж − 8)/100. Ажлын хэрэгцээ = 210·1.03^t хүн; ачаалал = (хэрэгцээ − ажилтан)/хэрэгцээ ∈ [0; 0.6];
   хэрэгцээнээс илүү ажилтан бүтээгдэхүүний ердөө 30 %-ийг өгнө (орон тооны зорилтын солилцоо).
   Оролцоо E′ = 0.6·E + 8 + 14·(1 − e^(−хөтөлбөр/хүн/0.2)) + 9·(1 − e^(−сургалт/600)) + 7·шударга + 0.25·хангамж − 12·ачаалал (0…100).
   Эргэц: logit(q) = −1.6 − 3·(tr − 1) − 0.02·E′ + 0.5·ачаалал. Нэр дэвшигч = урсгал·MCI([tr, нэр хүнд, сонгон шалгаруулалт + 10], [8, 1, 0.4]);
   авах = min(сул орон тоо, 0.15·нэр дэвшигч); нөхөх хугацаа = 20 + 100/(1 + r/2) хоног, r = нэр дэвшигч/сул орон тоо. Гарах, авах тоо — хуримтлалтай бүхэлчлэл.
   Бүтээмж = (1 − 0.2·шинэ ажилтны хувь)·(1 + 0.08·(1 − e^(−сургалт/800)))·(0.85 + 0.3·E′/100) (шинэ ажилтан эхний жилд дунджаар 80 %).
   ХН-ийн өгөөж = ((бүтээмж − 0.94)·ажилтан·40 + зайлсхийсэн эргэцийн зардал − ХН-ийн зардал)/ХН-ийн зардал; 0.94 — хөтөлбөргүй (E = 30) үеийн бүтээмж. */
const DP = { N: 6, SAL: 24, VAL: 40, POOL: 520, HR: 0.15, NEED: 210, HIRE: 1.5, BASE: 0.94, P0: { pay: 100, train: 400, rec: 60, ben: 8, eng: 40, hc: 210 } };
const dpFix = (d) => { const f = (k, a, b) => clamp(Math.round(fin(+d?.[k], DP.P0[k])), a, b);
  return { pay: f("pay", 85, 120), train: f("train", 0, 2000), rec: f("rec", 0, 300), ben: f("ben", 0, 20), eng: f("eng", 0, 200), hc: f("hc", 150, 300) }; };
const dpInit = () => ({ tm: TN.map(() => ({ n: 200, e: 50, rep: 1, acc: { l: 0, h: 0 }, left: 14, cum: 0, q: 0.07, last: { ...DP.P0 } })) });
const dpTr = (d) => d.pay / 100 + 0.6 * (d.ben - 8) / 100;
// оролцоо, эргэц (шийдвэр d, тухайн байгууллагын төлөв q) — step ба самбарын урьдчилсан тооцоо хоёулаа үүнийг хэрэглэнэ
function dpEQ(q, d, y) {
  const t = dpTr(d), need = DP.NEED * 1.03 ** y, load = clamp((need - q.n) / need, 0, 0.6), engP = d.eng / Math.max(1, q.n), fair = clamp((d.pay - 85) / 25, 0, 1);
  const e = clamp(0.6 * q.e + 8 + 14 * (1 - Math.exp(-engP / 0.2)) + 9 * (1 - Math.exp(-d.train / 600)) + 7 * fair + 0.25 * d.ben - 12 * load, 0, 100);
  return { tr: t, load, need, e, q: lgt(-1.6 - 3 * (t - 1) - 0.02 * e + 0.5 * load), q0: lgt(-1.6 - 3 * (t - 1) - 0.6 + 0.5 * load) };
}
// AI нь өмнөх жилийн world-ийг л харна: Альфа — зардал хэмнэгч, Бета — хүнээ тэргүүлэгч, Гамма — тэргүүлэгчийг ±3 %-иар дуурайна
function dpAI(w, t, i, R) {
  if (i === 1) return { pay: 95, train: 250, rec: 40, ben: 6, eng: 20, hc: 205 + 6 * t };
  if (i === 2) return { pay: 101, train: 900, rec: 70, ben: 8, eng: 90, hc: 212 + 6 * t };
  let L = 0; w.tm.forEach((z, j) => { if (z.cum > w.tm[L].cum) L = j; }); const d = w.tm[L].last, nz = () => 1 + 0.03 * (2 * R() - 1);
  return { pay: d.pay * nz(), train: d.train * nz(), rec: d.rec * nz(), ben: d.ben * nz(), eng: d.eng * nz(), hc: Math.max(195, d.hc) };
}
function dpStep(w, D, t, R) {
  const TM = w.tm, sal = DP.SAL * 1.04 ** t, val = DP.VAL * 1.04 ** t, out = [], msg = [];
  const pool = (DP.POOL * (1 + 0.03 * t) + 0.5 * TM.reduce((a, q) => a + q.left, 0)) * clamp(1 + 0.05 * R.g(), 0.85, 1.15);
  const sh = mci(TM.map((q, i) => [dpTr(D[i]), q.rep, D[i].rec + 10]), [8, 1, 0.4]);
  TM.forEach((q, i) => {
    const d = D[i], E = dpEQ(q, d, t), n0 = q.n, left = ar(q.acc, "l", E.q * n0), vac = Math.max(0, d.hc - (n0 - left)), cand = pool * sh[i];
    const hires = ar(q.acc, "h", Math.min(vac, DP.HR * cand)), n1 = n0 - left + hires, fill = 20 + 100 / (1 + cand / Math.max(1, vac) / 2), nav = (n0 + n1) / 2;
    const neff = Math.max(0, nav - 0.5 * hires * fill / 365), newf = hires / Math.max(1, n1), py = sal * d.pay / 100;
    const prod = (1 - 0.2 * newf) * (1 + 0.08 * (1 - Math.exp(-d.train / 800))) * (0.85 + 0.3 * E.e / 100);
    const payroll = nav * py, ben = payroll * d.ben / 100, trn = nav * d.train / 1000, hire = d.rec + hires * DP.HIRE, turn = left * 0.5 * py;
    const x = neff * prod, hr = trn + d.rec + d.eng + ben, outV = val * (Math.min(x, E.need) + 0.3 * Math.max(0, x - E.need)), va = outV - payroll - ben - trn - hire - turn - d.eng;
    const gain = (prod - DP.BASE) * neff * val + Math.max(0, E.q0 - E.q) * n0 * 0.5 * py, roi = hr > 0.5 ? (gain - hr) / hr : 0;
    const rep = clamp(0.7 * q.rep + 0.3 * (0.7 + 0.8 * E.e / 100 + 2 * (E.tr - 1) - 2 * E.q), 0.3, 1.6), tot = payroll + ben + trn + hire + turn + d.eng;
    Object.assign(q, { n: n1, e: E.e, rep, left, q: E.q, cum: q.cum + va, last: { ...d } });
    out.push({ pay: d.pay, train: d.train, rec: d.rec, ben: d.ben, eng: d.eng, hc: d.hc, n: n1, left, hires, vac: Math.max(0, d.hc - n1), cand, q: E.q, fill, e: E.e, prod, rep,
      payroll, benC: ben, trn, hire, turn, hr, outV, va, gain, roi, cpe: tot / Math.max(1, nav), cum: q.cum, load: E.load });
    if (d.hc - n1 > 4) msg.push(`${TN[i]}: ${nfi(d.hc - n1)} сул орон тоо нөхөгдсөнгүй — нэр дэвшигч хүрэлцээгүй`);
    else if (E.q > 0.11) msg.push(`${TN[i]}: эргэц ${pct(E.q)} — ${nfi(left)} хүн гарав`);
  });
  return { world: w, out, msg };
}

M.dept = (X, K, B) => {
  const G = game({ rounds: DP.N, teams: TN, init: dpInit, fix: dpFix, ai: dpAI, step: dpStep });
  const KP = [{ k: "cum", n: "Нэмэгдсэн өртөг (хуримтлагдсан)", s: "Оноо", f: M6s, u: "сая ₮" },
    { k: "q", n: "Сайн дурын эргэц", s: "Эргэц", f: (v) => pct(v), u: "%", cv: (v) => v * 100, up: false },
    { k: "fill", n: "Сул орон тоо нөхөх хугацаа", s: "Нөхөх", f: (v) => nf(v, 0) + " хоног", u: "хоног", up: false },
    { k: "prod", n: "Бүтээмжийн индекс", s: "Бүтээмж", f: (v) => nf(v, 2) }, { k: "cpe", n: "Нэг ажилтны зардал", f: M6s, u: "сая ₮", up: false },
    { k: "roi", n: "ХН-ийн өгөөж", s: "Өгөөж", f: (v) => pct(v, 0), u: "%", cv: (v) => v * 100 }, { k: "e", n: "Оролцооны оноо", f: (v) => nf(v, 0), u: "оноо" }];
  const R = B.round(G, { unit: "жил", kpis: KP, lead: "cum", show: ["q", "prod", "roi", "cum"], at: [0, 0, -3.05], w: 9.4, h: 3.9, y: 2.05, title: "Хөдөлмөрийн зах зээл",
    row: (i) => { const o = G.hist[i].out[0]; return [i + 1, o.pay, o.train, o.rec, o.ben, o.eng, o.hc, o.n, +(o.q * 100).toFixed(1), Math.round(o.fill), +o.prod.toFixed(3), Math.round(o.roi * 100)]; } });
  // 3D: оффисын 60 ширээ (1 ширээ = 5 ажилтан; улбар шар — сул орон тоо), гарах хүн хаалга руу (улаан), шинэ ажилтан суудал руу (ногоон)
  const Y0 = 0.12, NS = 60, NM = 24, sx = (s) => -6.6 + 1.2 * (s % 12), sz = (s) => -1.2 + 0.92 * Math.floor(s / 12), DOOR = [7.6, 3.3];
  K.put(K.plate(16, 7.2, "#d5dce6")); K.put(K.sculpt("hrdoor", (s) => s.box(0.12, 1.5, 1.1, 0, 0, 0, "#64748b").box(0.04, 1.3, 0.9, -0.07, 0.05, 0, "#bae6fd", { e: 1 })), 7.9, Y0, DOOR[1] - 0.3);
  const desk = K.inst(K.boxGeo(), NS, { r: 0.7 }), cr = B.crowd(NS + NM, { palette: ["#2563eb", "#16a34a", "#dc2626"], v: 4.5 });
  const lg = K.text("1 ширээ = 5 ажилтан · улбар шар — сул орон тоо", { w: 5.4, size: 44, color: "#334155" }); lg.rotation.x = -Math.PI / 2; K.put(lg, -3.4, Y0 + 0.01, 3.3);
  let mv = 0;
  const seat = (i, ci) => cr.set(i, sx(i), sz(i) + 0.42, Math.PI, ci);
  function office(now) {
    const q = G.world.tm[0], o = G.out()?.[0], hc = o ? o.hc : q.last.hc, s1 = clamp(Math.round(q.n / 5), 0, NS), sT = clamp(Math.round(Math.max(hc, q.n) / 5), 0, NS);
    for (let i = 0; i < NS; i++) { if (i < sT) { desk.set(i, sx(i), Y0, sz(i), 0.86, 0.46, 0.5); desk.color(i, i < s1 ? "#c8a878" : "#fb923c"); } else desk.hide(i); }
    if (now || !o) { for (let i = 0; i < NS; i++) { if (i < s1) seat(i, 0); else cr.hide(i); } for (let i = NS; i < NS + NM; i++) cr.hide(i); cr.settle(); mv = 0; return; }
    const s0 = clamp(Math.round((o.n - o.hires + o.left) / 5), 0, NS), lv = Math.min(NM, Math.round(o.left / 5)), k0 = Math.max(0, s0 - lv);
    for (let k = 0; k < lv; k++) { const m = NS + k, s = Math.max(0, s0 - 1 - k); cr.hide(m); cr.set(m, sx(s), sz(s) + 0.42, Math.PI, 2); cr.set(m, DOOR[0], DOOR[1], 0); }
    for (let i = 0; i < NS; i++) { if (i >= s1) cr.hide(i); else if (i >= k0) { cr.hide(i); cr.set(i, DOOR[0], DOOR[1], 0, 1); seat(i); } else seat(i, 0); }
    mv = 4.5;
  }
  const kpiOf = () => KP.find((q) => q.k === X.p.kpi) ? X.p.kpi : "cum", rankMe = () => G.rank("cum").indexOf(0) + 1;
  function ui() {
    const P = dpFix(X.p), q = G.world.tm[0], E = dpEQ(q, P, G.t), o = G.out()?.[0], sal = DP.SAL * 1.04 ** G.t * P.pay / 100;
    let h = `<p style="margin:0 0 4px"><b>Энэ жилийн шийдвэрийн урьдчилсан тооцоо:</b> оролцоо ≈ ${nf(E.e, 0)} оноо, эргэц ≈ <b>${pct(E.q)}</b> (≈ ${nfi(E.q * q.n)} хүн гарна),`
      + ` ачаалал ${pct(E.load, 0)}, цалингийн сан ≈ ${esc(M6(q.n * sal * (1 + P.ben / 100)))}.</p>`;
    if (o) h += tb(`${G.t}-р жилийн тайлан (Та)`, [tr("Ажилтан (жилийн эцэст)", `${nfi(o.n)} / ${nfi(o.hc)}`), tr("Гарсан / авсан", `${nfi(o.left)} / ${nfi(o.hires)}`),
      tr("Нэр дэвшигч", nfi(o.cand)), tr("Бүтээгдэхүүний үнэ цэнэ", M6(o.outV)), tr("Цалингийн сан", M6(-o.payroll)), tr("Хангамж", M6(-o.benC)), tr("Сургалт", M6(-o.trn)),
      tr("Сонгон шалгаруулалт, авах", M6(-o.hire)), tr("Эргэцийн зардал (0.5 жилийн цалин)", M6(-o.turn)), tr("Оролцооны хөтөлбөр", M6(-o.eng)), tr("Нэмэгдсэн өртөг", M6(o.va), 1),
      tr("ХН-ийн өгөөж", pct(o.roi, 0), 1)]);
    K.ui(h);
  }
  function verdict() {
    const H = G.hist, me = H.map((h) => h.out[0]), oth = H.flatMap((h) => h.out.slice(1)), avg = (a, f) => a.reduce((s, o) => s + f(o), 0) / Math.max(1, a.length);
    const sum = (f) => me.reduce((s, o) => s + f(o), 0), rk = rankMe(), last = me[me.length - 1], mq = avg(me, (o) => o.q), oq = avg(oth, (o) => o.q), unf = avg(me, (o) => o.vac);
    let why;
    if (mq > oq + 0.015) why = `таны дундаж эргэц ${pct(mq)} нь өрсөлдөгчдийн ${pct(oq)}-оос өндөр: нийт ${nfi(sum((o) => o.left))} хүн гарч, эргэцийн зардал ${esc(M6(sum((o) => o.turn)))} болов`
      + ` — нийт шагнал (цалин + хангамж) эсвэл оролцоо бусдаасаа доогуур байжээ.`;
    else if (unf > 5) why = `жилд дунджаар ${nf(unf, 0)} сул орон тоо нөхөгдөөгүй — нэр дэвшигчийн урсгал (цалин, нэр хүнд, сонгон шалгаруулалтын төсөв) хүрэлцээгүйгээс бүтээгдэхүүн алдагдав.`;
    else if (last.roi < 0) why = `ХН-ийн хөтөлбөрийн зардал (${esc(M6(sum((o) => o.hr)))}) нь бүтээмжийн өсөлт ба зайлсхийсэн эргэцийн үнэ цэнээс (${esc(M6(sum((o) => o.gain)))}) их тул өгөөж сөрөг.`;
    else why = `эргэц ${pct(mq)} (бусад ${pct(oq)}), бүтээмж ${nf(avg(me, (o) => o.prod), 2)} — ХН-ийн зардлын 1 ₮ тутам ${nf(sum((o) => o.gain) / Math.max(1, sum((o) => o.hr)), 2)} ₮-ийн`
      + ` үр өгөөж буцсан (бүтээмжийн өсөлт + зайлсхийсэн эргэц).`;
    return `<b>Тоглоом дууслаа: ${rk}-р байр.</b> Хуримтлагдсан нэмэгдсэн өртөг ${esc(M6(last.cum))}.<br>Дундаж эргэц ${pct(mq)}, нөхөх хугацаа ${nf(avg(me, (o) => o.fill), 0)} хоног,`
      + ` сүүлийн жилийн бүтээмж ${nf(last.prod, 2)}, ХН-ийн өгөөж ${pct(last.roi, 0)}, нэг ажилтны зардал ${esc(M6(last.cpe))}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) { office(now); R.sync(kpiOf()); ui(); X.result(G.done ? verdict() : null); }
  return {
    title: "Хүний нөөцийн хэлтэс: 6 жилийн бодлого",
    goal: "Дөрвөн байгууллага нэг хөдөлмөрийн зах зээлээс ажилтан татна. Цалин, сургалт, сонгон шалгаруулалт, хангамж, оролцооны хөтөлбөр, орон тооны зорилтоо жил бүр шийдэж, "
      + "<b>эргэцийг бууруулж, бүтээмжийг өсгөн</b> хамгийн их нэмэгдсэн өртөг бүтээнэ.",
    kit: ["Оффисын 60 ширээ (1 ширээ = 5 ажилтан), гарах ба шинээр ирэх ажилтан", "Онооны самбар (4 байгууллага)", "Жилийн ХН-ийн тайлан, урьдчилсан тооцоо"],
    theory: "<p><b>Эргэц:</b> logit(q) = −1.6 − 3·(tr − 1) − 0.02·E + 0.5·ачаалал; tr = цалингийн байр суурь + 0.6·(хангамж − 8 %) — нийт шагнал; "
      + "ачаалал = ажлын хэрэгцээнээс дутуу хүний хувь (≤ 60 %). Хэрэгцээ 210 хүнээс жилд 3 % өснө; түүнээс илүү ажилтан бүтээгдэхүүний 30 %-ийг л өгнө.</p>"
      + "<p><b>Оролцоо:</b> E′ = 0.6·E + f(хөтөлбөр/хүн, сургалт, цалингийн шударга байдал, хангамж) − 12·ачаалал — өмнөх жилийнхээ 60 %-ийг авч явдаг тул удаан өөрчлөгдөнө.</p>"
      + "<p><b>Сонгон шалгаруулалт:</b> нэр дэвшигчийн хувь = MCI(tr<sup>8</sup>·нэр хүнд·(төсөв + 10)<sup>0.4</sup>); авах = min(сул орон тоо, 0.15·нэр дэвшигч); "
      + "нөхөх хугацаа = 20 + 100/(1 + r/2) хоног, r = нэр дэвшигч/сул орон тоо. Хүний тоо бүхэл: бутархайг жил дамжуулан хуримтлуулж бөөрөнхийлнө.</p>"
      + "<p><b>Бүтээмж</b> = туршлага (шинэ ажилтан 80 % → 1 жилд 100 %)·сургалт·оролцоо. <b>Эргэцийн зардал</b> = гарсан хүн бүрд 0.5 жилийн цалин.</p>"
      + "<p><b>ХН-ийн өгөөж</b> = (бүтээмжийн өсөлтийн үнэ цэнэ + зайлсхийсэн эргэцийн зардал − ХН-ийн зардал) / ХН-ийн зардал.</p>",
    steps: ["Цалин, сургалт, сонгон шалгаруулалт, хангамж, оролцоо, орон тооны зорилтоо тохируулна.", "«Үеийг явуулах» дарж жилийг тоглуулаад эргэц, нөхөх хугацаа, бүтээмжийг уншина.",
      "Графикийн үзүүлэлтийг сольж гурван өрсөлдөгчтэй харьцуулна.", "Эргэц өндөр бол нийт шагнал, оролцоог; сул орон тоо нөхөгдөхгүй бол сонгон шалгаруулалтыг засна.",
      "«Буцаах»-аар нэг жилийг буцааж өөр бодлого туршина.", "6 жилийг дуусгаж ХН-ийн өгөөж, нэмэгдсэн өртгийн дүгнэлтийг уншина."],
    params: [{ k: "pay", n: "Цалингийн байр суурь (медианаас)", u: "%", min: 85, max: 120, step: 1, v: 100 }, { k: "train", n: "Сургалт", u: "мянга ₮/хүн", min: 0, max: 2000, step: 50, v: 400 },
      { k: "rec", n: "Сонгон шалгаруулалтын төсөв", u: "сая ₮", min: 0, max: 300, step: 5, v: 60 }, { k: "ben", n: "Хангамж (цалингийн сангаас)", u: "%", min: 0, max: 20, step: 1, v: 8 },
      { k: "eng", n: "Оролцооны хөтөлбөр", u: "сая ₮", min: 0, max: 200, step: 5, v: 40 }, { k: "hc", n: "Орон тооны зорилт", u: "хүн", min: 150, max: 300, step: 5, v: 210 },
      { k: "kpi", n: "Графикийн үзүүлэлт", opts: KP.map((q) => [q.k, q.n]), v: "cum" }],
    actions: R.actions,
    chart: { x: "Жил (1–6)", y: "Нэмэгдсэн өртөг, сая ₮", type: "both", series: TN.map((n, i) => ({ n, c: TEAM[i] })), xr: [1, DP.N] },
    cols: ["Жил", "Цалин, %", "Сургалт, мян₮", "Сонгон шалг., сая₮", "Хангамж, %", "Оролцоо, сая₮", "Зорилт", "Ажилтан", "Эргэц, %", "Нөхөх, хоног", "Бүтээмж", "Өгөөж, %"],
    view: B.stage(16, 7.2, { h: 6 }),
    reset() { G.reset(seed0()); draw(true); },
    onParam(k) { if (k === "kpi") { R.chart(kpiOf()); X.step(2); } else { X.step(0); ui(); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(dpFix(X.p))[0]; X.step(0); X.step(1); if (G.t >= 3) X.step(3); if (G.done) X.step(5);
        draw(false); X.note(`${G.t}-р жил: эргэц ${pct(o.q)}, авсан ${nfi(o.hires)}, бүтээмж ${nf(o.prod, 2)}, байр ${rankMe()}/4`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах жил алга"); return; } X.step(4); draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    tick(dt) { if (mv > 0 && (mv -= dt) <= 0) for (let i = NS; i < NS + NM; i++) cr.hide(i); },
    read() {
      const q = G.world.tm[0], o = G.out()?.[0];
      return [["Жил", `${G.t} / ${DP.N}`], ["Ажилтан", nfi(q.n), "хүн"], ["Сайн дурын эргэц", o ? pct(o.q) : "—"], ["Нөхөх хугацаа", o ? nf(o.fill, 0) : "—", "хоног"],
        ["Бүтээмжийн индекс", o ? nf(o.prod, 2) : "—"], ["ХН-ийн өгөөж", o ? pct(o.roi, 0) : "—"], ["Нэмэгдсэн өртөг", M6(q.cum)], ["Байр", G.t ? `${rankMe()} / 4` : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else R.chart(kpiOf()); },
  };
};
M.dept.model = { DP, fix: dpFix, init: dpInit, ai: dpAI, step: dpStep, eq: dpEQ, teams: TN };

/* ======================= plan — Марковын орон тооны загвар [С, детерминистик] =======================
   4 зэрэглэл, n₀ = [120, 60, 24, 6]; n(t+1) = n(t)·P + r(t). P-ийн мөр: [үлдэх, дэвших, гарах] (нийлбэр > 1 бол хэвийн болгоно; захирал дэвшихгүй).
   Эрэлт D(t) = n₀·(1 + өсөлт)^t. «Зорилтод хүргэх» горимд r = эрэлт − дотоод нийлүүлэлт (хуваарилалтаар: зөвхөн доод / холимог 50 % / зөрүүтэй бүхэнд),
   «гар» горимд жилд H хүн (доод 100 % / 70 % + 30 % дээд зөрүүгээр / бүгд зөрүүгээр). Гарах хувийг суурь [14, 10, 8, 10] %-аас бууруулахад
   тогтоон барих хөтөлбөр: хүн тутамд 1 нэгж хувь тутам 0.15 сая ₮/жил. Цалин [20, 32, 50, 90] сая ₮/жил (+3 %/жил). Тооцоо бутархай, харуулахдаа бөөрөнхийлнө.
   Тогтвортой бүтэц: сүүлийн жилийн r тогтмол бол n* = r·(I − P)⁻¹ (P доод гурвалжин тул шууд орлуулна). */
const PL = { Y: 5, N0: [120, 60, 24, 6], SAL: [20, 32, 50, 90], XB: [14, 10, 8, 10], RC: 0.15, NM: ["Мэргэжилтэн", "Ахлах", "Менежер", "Захирал"],
  KEYS: ["p1", "p2", "p3", "x1", "x2", "x3", "x4", "alloc", "grow", "mode", "hire"], AL: ["low", "mix", "gap"], MD: ["auto", "man"] };
const plP = (p) => ({ pr: [p.p1, p.p2, p.p3].map((v) => clamp(fin(+v, 10), 0, 30)), ex: [p.x1, p.x2, p.x3, p.x4].map((v, g) => clamp(fin(+v, PL.XB[g]), 2, 30)),
  alloc: PL.AL.includes(p.alloc) ? p.alloc : "mix", grow: clamp(fin(+p.grow, 4), 0, 15), mode: p.mode === "man" ? "man" : "auto", hire: clamp(Math.round(fin(+p.hire, 25)), 0, 80) });
const plMat = (P) => [0, 1, 2, 3].map((g) => { let pr = g < 3 ? P.pr[g] / 100 : 0, ex = P.ex[g] / 100; const s = pr + ex; if (s > 1) { pr /= s; ex /= s; } return [1 - pr - ex, pr, ex]; });
function plRun(P) {
  const Pm = plMat(P), n = [PL.N0.slice()], D = [PL.N0.slice()], r = [], pro = [], ext = [], ret = [], gr = P.grow / 100, pos = (v) => Math.max(0, v);
  for (let t = 0; t < PL.Y; t++) {
    const c = n[t], s = c.map((v, g) => v * Pm[g][0] + (g ? c[g - 1] * Pm[g - 1][1] : 0)), d1 = PL.N0.map((v) => v * (1 + gr) ** (t + 1)), gap = d1.map((v, g) => v - s[g]);
    let h;
    if (P.mode === "auto") h = gap.map((v, g) => (g === 0 || P.alloc === "gap" ? pos(v) : P.alloc === "mix" ? 0.5 * pos(v) : 0));
    else {
      const up = gap.map((v, g) => (g ? pos(v) : 0)), su = up.reduce((a, b) => a + b, 0), all = gap.map(pos), sa = all.reduce((a, b) => a + b, 0), H = P.hire;
      if (P.alloc === "gap" && sa > 1e-9) h = all.map((v) => H * v / sa);
      else if (P.alloc === "mix" && su > 1e-9) h = up.map((v, g) => (g ? 0.3 * H * v / su : 0.7 * H));
      else h = [H, 0, 0, 0];
    }
    n.push(s.map((v, g) => v + h[g])); D.push(d1); r.push(h); pro.push([0, 1, 2].map((g) => c[g] * Pm[g][1])); ext.push(c.map((v, g) => v * Pm[g][2]));
    ret.push(c.reduce((a, v, g) => a + v * PL.RC * pos(PL.XB[g] - P.ex[g]), 0));
  }
  const pay = n.map((c, t) => c.reduce((a, v, g) => a + v * PL.SAL[g], 0) * 1.03 ** t), rl = r[PL.Y - 1], ns = [];
  for (let g = 0; g < 4; g++) ns.push((rl[g] + (g ? ns[g - 1] * Pm[g - 1][1] : 0)) / Math.max(1e-9, 1 - Pm[g][0]));
  const fill = r.map((h, t) => { const a = pro[t].reduce((x, y) => x + y, 0), b = h[1] + h[2] + h[3]; return a + b > 1e-9 ? a / (a + b) : 1; });
  return { P, Pm, n, D, r, pro, ext, ret, pay, ns, fill, cov: n.map((c, t) => c.map((v, g) => v / D[t][g])), tot: n.map((c, t) => c.reduce((a, b) => a + b, 0) / D[t].reduce((a, b) => a + b, 0)) };
}

M.plan = (X, K, B) => {
  const GC = ["#2563eb", "#7c3aed", "#0891b2", "#ca8a04"], WD = [9.6, 7, 4.4, 2.2], CX = -2.6, FY = (g) => 0.12 + 1.15 * g, PR = WD.map((w) => Math.floor((w - 0.4) / 0.34)), U = 4;
  let S = null, BS = null, t = 0, run = false, base = [], yShown = -1, cnt = [-1, -1, -1, -1, -1, -1, -1, -1];
  // 3D: 4 давхар пирамид (давхар бүр нэг зэрэглэл), дүрс = 4 хүн (өнгөт — бий, саарал — дутуу, улбар шар — илүүдэл); ногоон ↑ дэвших, улаан → гарах, цэнхэр ← авах
  K.put(K.plate(16, 7, "#d5dce6"));
  K.put(K.sculpt("hrpyr", (s) => { for (let g = 0; g < 4; g++) { s.box(WD[g], 0.08, 1.7, CX, FY(g), 0, ["#cbd5e1", "#c4b5fd", "#a5f3fc", "#fde68a"][g]);
    if (g) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.cyl(0.04, 0.04, 1.07, CX + a * (WD[g] / 2 - 0.1), FY(g - 1) + 0.08, b * 0.75, "#64748b", { seg: 8 }); } }));
  const pg = K.sculpt("hrpp", (s) => s.cyl(0.1, 0.14, 0.48, 0, 0, 0, "#ffffff", { seg: 10 }).sph(0.115, 0, 0.6, 0, "#ffffff", { seg: 10 })).geometry;
  const NP = PR.reduce((a, b) => a + 3 * b, 0), ppl = K.inst(pg, NP, { r: 0.6 }), off = PR.map((_, g) => PR.slice(0, g).reduce((a, b) => a + 3 * b, 0));
  const T3 = X.T, cone = K.geo("hrcone", () => new T3.ConeGeometry(1, 1, 14).translate(0, 0.5, 0)), rod = K.inst(K.rodGeo(), 11, { r: 0.5 }), tip = K.inst(cone, 11, { r: 0.5 });
  const ft = [0, 1, 2, 3].map((g) => { const m = K.text("—", { h: 0.3, size: 56, color: "#0f172a", bg: "#ffffff" }); K.put(m, CX, FY(g) + 0.24, 0.9); return m; });
  const lg = K.text("1 дүрс = 4 хүн · ногоон сум — дэвших · улаан — гарах · цэнхэр — гаднаас авах · саарал дүрс — дутуу", { w: 8.6, size: 44, color: "#334155" }); lg.rotation.x = -Math.PI / 2; K.put(lg, CX, 0.13, 2.7);
  const brd = K.board({ w: 3.8, h: 3, at: [6.05, 0, -0.6], y: 0.8, px: 900, title: "Орон тоо", draw: (c, W, H) => board(c, W, H) });
  const arrow = (i, a, b, f, c) => { const r = 0.035 + 0.022 * Math.sqrt(Math.max(0, f)); if (f < 0.05) { rod.hide(i); tip.hide(i); return; }
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), m = [b[0] - d[0] / L * 0.28, b[1] - d[1] / L * 0.28, b[2] - d[2] / L * 0.28];
    rod.seg(i, a, m, r); tip.seg(i, m, b, r * 2.6); rod.color(i, c); tip.color(i, c); };
  const yr = () => clamp(Math.floor(t + 1e-6), 0, PL.Y), lerpN = () => { const a = yr(), b = Math.min(PL.Y, a + 1), f = clamp(t - a, 0, 1); return S.n[a].map((v, g) => v + (S.n[b][g] - v) * f); };
  function board(c, W, H) {
    if (!S) return; const y = yr(), n = S.n[y], D = S.D[y];
    tx(c, `Он ${y} / ${PL.Y}`, 22, 34, { s: 34, w: 800, c: "#1e3a8a" }); tx(c, "сургалтын зохиомол өгөгдөл", W - 18, 34, { s: 20, w: 600, c: "#94a3b8", a: "right", max: W * 0.45 });
    const rows = [0, 1, 2, 3].map((g) => [PL.NM[g], nfi(n[g]), nfi(D[g]), (n[g] - D[g] >= 0 ? "+" : "−") + nfi(Math.abs(n[g] - D[g])), g < 3 && S.Pm[g][1] > 0 ? nf(1 / S.Pm[g][1], 1) : "—"]);
    const y1 = table(c, 18, 64, W - 36, 62, ["Зэрэглэл", "Нөөц", "Эрэлт", "Зөрүү", "Хүлээлт, жил"], rows, { s: 26, cw: [1.5, 0.8, 0.8, 0.8, 1.1], hl: (k, i) => (i === 3 && n[k] < D[k] - 0.5 ? "#fee2e2" : null) });
    tx(c, `Цалингийн сан: ${money(S.pay[y] * 1e6)}`, 22, y1 + 40, { s: 28, w: 700, c: "#334155", max: W - 44 });
    tx(c, y ? `Дотоод нөхөлт: ${pct(S.fill[y - 1], 0)} · тогтоон барих: ${money(S.ret[y - 1] * 1e6)}` : "Дотоод нөхөлт: —", 22, y1 + 82, { s: 26, w: 600, c: "#475569", max: W - 44 });
  }
  function scene() {
    const y = yr(), nn = lerpN(), D = S.D[y];
    for (let g = 0; g < 4; g++) {
      const a = Math.min(3 * PR[g], Math.round(nn[g] / U)), dd = Math.min(3 * PR[g], Math.round(D[g] / U)), key = a * 1000 + dd; if (cnt[g] === key) continue; cnt[g] = key;
      for (let k = 0; k < 3 * PR[g]; k++) { const i = off[g] + k, row = Math.floor(k / PR[g]), col = k % PR[g], show = k < Math.max(a, dd);
        if (!show) { ppl.hide(i); continue; } ppl.set(i, CX - (PR[g] - 1) * 0.17 + col * 0.34, FY(g) + 0.08, 0.35 - row * 0.45);
        ppl.color(i, k < Math.min(a, dd) ? GC[g] : k < a ? "#f97316" : "#e2e8f0"); }
    }
    if (y !== yShown) {
      yShown = y; const q = Math.min(y, PL.Y - 1), pr = S.pro[q], ex = S.ext[q], hr = S.r[q];
      for (let g = 0; g < 4; g++) { K.setText(ft[g], `${PL.NM[g]}: ${nfi(S.n[y][g])} / ${nfi(D[g])}`); const yy = FY(g) + 0.55, L = CX - WD[g] / 2, Rr = CX + WD[g] / 2;
        arrow(4 + g, [Rr + 0.05, yy, 0], [Rr + 1.05, yy, 0], ex[g], "#dc2626"); arrow(7 + g, [L - 0.85, yy, 0], [L - 0.05, yy, 0], hr[g], "#2563eb");
        if (g < 3) { const x = CX + WD[g + 1] / 2 + 0.35; arrow(g, [x, FY(g) + 0.1, 0.55], [x, FY(g + 1) + 0.45, 0.55], pr[g], "#16a34a"); } }
      brd.dirty();
    }
  }
  function chart() {
    X.chartCfg({ x: "Он", y: "Нөөц / эрэлт, %", type: "both", xr: [0, PL.Y], lines: [{ y: 100, n: "Эрэлт", c: "#e11d48" }],
      series: [...PL.NM.map((n, g) => ({ n, c: GC[g] })), { n: "Суурь: нийт", c: "#64748b" }] });
    for (let g = 0; g < 4; g++) X.plotSet(g, S.cov.map((v, y) => [y, v[g] * 100])); X.plotSet(4, BS ? BS.tot.map((v, y) => [y, v * 100]) : []);
  }
  const toNum = (P) => [...P.pr, ...P.ex, PL.AL.indexOf(P.alloc), P.grow, PL.MD.indexOf(P.mode), P.hire], pnum = () => toNum(plP(X.p));
  const fromNum = (a) => { const o = {}; PL.KEYS.forEach((k, i) => { o[k] = k === "alloc" ? PL.AL[clamp(Math.round(a[i]), 0, 2)] : k === "mode" ? PL.MD[clamp(Math.round(a[i]), 0, 1)] : a[i]; }); return plP(o); };
  const sumv = (a) => a.reduce((x, y) => x + y, 0);
  function rowOf(nm, Q) { const y = PL.Y, a = sumv(Q.n[y]), b = sumv(Q.D[y]);
    return [nm, Math.round(a), Math.round(b), Math.round(a - b), Math.round(Q.fill[y - 1] * 100), Math.round(Q.pay[y]), Math.round(sumv(Q.ret))]; }
  function verdict() {
    const y = PL.Y, n = S.n[y], D = S.D[y], gaps = n.map((v, g) => v - D[g]), wg = gaps.reduce((b, v, g) => (v < gaps[b] ? g : b), 0), rt = sumv(S.ret);
    let why;
    if (gaps[wg] < -0.5 && wg > 0) why = `${PL.NM[wg]} зэрэглэлд ${nfi(-gaps[wg])} хүн дутна: доороос дэвших урсгал (${pct(S.Pm[wg - 1][1], 0)} × ${nfi(S.n[y - 1][wg - 1])}) ба `
      + `гарах хувь (${pct(S.Pm[wg][2], 0)}) хоёрын тэнцвэр алдагдсан${S.P.alloc === "low" ? ", гаднаас зөвхөн доод зэрэглэлд авдаг" : ""}.`;
    else if (gaps[wg] < -0.5) why = `мэргэжилтэн ${nfi(-gaps[wg])} дутна — гар горимын авах тоо (${S.P.hire}/жил) гарах ба дэвших урсгалыг нөхөхгүй байна.`;
    else if (rt > 1) why = `бүх зэрэглэл хангагдсан; тогтоон барих хөтөлбөрт 5 жилд ${esc(money(rt * 1e6))} зарцуулж, гарах урсгалыг ${nfi(sumv(S.ext.map((e) => sumv(e))))} хүн хүртэл бууруулсан.`;
    else why = `бүх зэрэглэл хангагдсан: дотоод нөхөлт ${pct(S.fill[y - 1], 0)} — дээд зэрэглэлийн сул орныг ихэвчлэн доороос дэвшүүлж нөхсөн.`;
    return `<b>5 жилийн дүн:</b> нөөц ${nfi(sumv(n))} / эрэлт ${nfi(sumv(D))} хүн; цалингийн сан ${esc(money(S.pay[y] * 1e6))}/жил.<br>Тогтвортой бүтэц `
      + `${S.ns.map((v) => pct(v / Math.max(1e-9, sumv(S.ns)), 0)).join(" : ")} (одоо ${n.map((v) => pct(v / sumv(n), 0)).join(" : ")}).<br><b>Яагаад:</b> ${why}`;
  }
  function calc() { S = plRun(plP(X.p)); cnt = cnt.map(() => -1); yShown = -1; scene(); chart(); X.result(verdict()); }
  function setBase(a) { base = a; BS = a.length ? plRun(fromNum(a)) : null; }
  return {
    title: "Ажиллах хүчний төлөвлөлт: Марковын загвар",
    goal: "Дөрвөн зэрэглэлийн ажиллах хүчний 5 жилийн нөөцийг шилжилтийн матрицаар таамаглаж, <b>эрэлттэй тулгана</b>: дэвшүүлэх, гарах, гаднаас авах бодлогоо тохируулж зөрүүг арилгана.",
    kit: ["4 давхар орон тооны пирамид (1 дүрс = 4 хүн)", "Дэвших, гарах, авах урсгалын сум", "Орон тооны самбар", "Хангалтын график + суурь хувилбар"],
    theory: "<p><b>Марковын загвар:</b> n(t+1) = n(t)·P + r(t). P-ийн мөр бүр: үлдэх + дэвших + гарах = 1 (гулсуурын нийлбэр хэтэрвэл хэвийн болгоно). "
      + "Дотоод нийлүүлэлт s<sub>g</sub> = n<sub>g</sub>·p<sub>үлдэх</sub> + n<sub>g−1</sub>·p<sub>дэвших</sub>.</p>"
      + "<p><b>Зөрүү</b> = эрэлт − дотоод нийлүүлэлт; «зорилтод хүргэх» горимд гаднаас авалт r зөрүүг хуваарилалтын дагуу нөхнө. "
      + "<b>Дэвших дундаж хүлээлт</b> = 1 / дэвшүүлэх хувь (геометр тархалт). <b>Дотоод нөхөлт</b> = дэвшсэн / (дэвшсэн + дээд зэрэглэлд гаднаас авсан).</p>"
      + "<p><b>Тогтвортой бүтэц:</b> r тогтмол бол n* = r·(I − P)<sup>−1</sup>. Тогтоон барих хөтөлбөр: гарах хувийг суурь [14; 10; 8; 10] %-аас 1 нэгжээр бууруулахад хүн тутамд 0.15 сая ₮/жил.</p>",
    steps: ["Дэвшүүлэх, гарах хувиудыг тохируулж шилжилтийн матрицыг байгуулна.", "«Тоглуулах» дарж 5 жилийн өөрчлөлтийг пирамид дээр харна.",
      "«Суурь болгон хадгалах» дарж одоогийн хувилбарыг суурь болгоно.", "Эрэлтийн өсөлт, гаднаас авах хуваарилалтыг өөрчилж суурьтай харьцуулна.",
      "Гарах хувийг суурь түвшнээс бууруулж тогтоон барих зардал ба үр дүнг жинлэнэ.", "«Гар» горимд жилийн авах тоог өөрөө тохируулж автомат горимтой харьцуулна."],
    params: [{ k: "p1", n: "Дэвшүүлэх: мэргэжилтэн → ахлах", u: "%", min: 0, max: 30, step: 1, v: 10 }, { k: "p2", n: "Дэвшүүлэх: ахлах → менежер", u: "%", min: 0, max: 30, step: 1, v: 6 },
      { k: "p3", n: "Дэвшүүлэх: менежер → захирал", u: "%", min: 0, max: 30, step: 1, v: 4 }, { k: "x1", n: "Гарах: мэргэжилтэн", u: "%", min: 2, max: 30, step: 1, v: 14 },
      { k: "x2", n: "Гарах: ахлах", u: "%", min: 2, max: 30, step: 1, v: 10 }, { k: "x3", n: "Гарах: менежер", u: "%", min: 2, max: 30, step: 1, v: 8 },
      { k: "x4", n: "Гарах: захирал", u: "%", min: 2, max: 30, step: 1, v: 10 },
      { k: "alloc", n: "Гаднаас авах хуваарилалт", opts: [["low", "Зөвхөн мэргэжилтэн"], ["mix", "Холимог (дээд зөрүүний 50 %)"], ["gap", "Зөрүүтэй зэрэглэл бүрд"]], v: "mix" },
      { k: "grow", n: "Эрэлтийн өсөлт", u: "%/жил", min: 0, max: 15, step: 1, v: 4 }, { k: "mode", n: "Авах горим", opts: [["auto", "Зорилтод хүргэх (автомат)"], ["man", "Гар (жилд тогтмол)"]], v: "auto" },
      { k: "hire", n: "Гар горимын авах тоо", u: "хүн/жил", min: 0, max: 80, step: 1, v: 25 }],
    actions: [{ k: "run", n: "Тоглуулах", icon: "play", pri: true }, { k: "base", n: "Суурь болгон хадгалах", icon: "tag" }],
    chart: { x: "Он", y: "Нөөц / эрэлт, %", type: "both", series: [...PL.NM.map((n, g) => ({ n, c: GC[g] })), { n: "Суурь: нийт", c: "#64748b" }], xr: [0, PL.Y] },
    cols: ["Хувилбар", "Нөөц (5-р он)", "Эрэлт", "Зөрүү", "Дотоод нөхөлт, %", "Цалингийн сан, сая₮", "Тогтоон барих, сая₮"],
    view: B.stage(16, 6.5, { h: 5, target: [0.4, 2.1, 0.2] }),
    reset() { t = 0; run = false; setBase([]); X.act("run", { n: "Тоглуулах", icon: "play" }); calc(); },
    onParam(k) { calc(); X.step(k[0] === "x" && +X.p[k] < PL.XB[+k[1] - 1] ? 4 : k === "grow" || k === "alloc" ? 3 : k === "mode" || k === "hire" ? 5 : 0); },
    onAction(k) {
      if (k === "run") { if (!run && t >= PL.Y - 1e-6) t = 0; run = !run; X.act("run", { n: run ? "Зогсоох" : "Тоглуулах", icon: run ? "pause" : "play" }); X.step(1); }
      else if (k === "base") { setBase(pnum()); chart(); X.row(rowOf("Суурь", S)); X.step(2); X.note("Одоогийн хувилбар суурь боллоо — параметрээ өөрчилж харьцуулна уу"); }
    },
    tick(dt) {
      if (!run) return; t = Math.min(PL.Y, t + dt * 0.8); scene();
      if (t >= PL.Y) { run = false; X.act("run", { n: "Тоглуулах", icon: "play" }); X.row(rowOf("Хувилбар", S)); }
    },
    read() {
      const y = yr(), n = S.n[y], D = S.D[y], tn = sumv(n), td = sumv(D);
      return [["Он", `${y} / ${PL.Y}`], ["Нөөц / эрэлт", `${nfi(tn)} / ${nfi(td)}`, "хүн"], ["Зөрүү", (tn - td >= 0 ? "+" : "−") + nfi(Math.abs(tn - td)), "хүн"],
        ["Дотоод нөхөлт", y ? pct(S.fill[y - 1], 0) : "—"], ["Дэвших хүлээлт (1→2)", S.Pm[0][1] > 0 ? nf(1 / S.Pm[0][1], 1) : "—", "жил"], ["Цалингийн сан", money(S.pay[y] * 1e6)],
        ["Тогтоон барих зардал", money(sumv(S.ret) * 1e6), "5 жилд"], ["Тогтвортой бүтэц", S.ns.map((v) => nf(v / Math.max(1e-9, sumv(S.ns)) * 100, 0)).join(" : "), "%"]];
    },
    busy: () => run,
    snap: () => ({ t: Math.round(t * 1000) / 1000, run: run ? 1 : 0, base: base.slice() }),
    load(s) {
      const q = keep({ t: 0, run: 0, base: [] }, s), b = Array.isArray(q.base) && q.base.length === PL.KEYS.length && q.base.every((v) => Number.isFinite(+v)) ? q.base.map(Number) : [];
      const nb = b.length ? toNum(fromNum(b)) : [];
      if (JSON.stringify(nb) !== JSON.stringify(base)) { setBase(nb); chart(); }
      t = clamp(fin(+q.t), 0, PL.Y); run = !!q.run && t < PL.Y; X.act("run", { n: run ? "Зогсоох" : "Тоглуулах", icon: run ? "pause" : "play" }); K.settle(); scene();
    },
  };
};
M.plan.model = { PL, params: plP, mat: plMat, run: plRun };

/* ======================= service — мэргэжлийн үйлчилгээний хүчин чадал [Т, пүүс + 2 AI] =======================
   8 улирал, 3 зэрэглэл (зөвлөх, ахлах, түнш); ажилтан бүр улиралд 520 цаг. Мөнгө — сая ₮, тариф — мянга ₮/цаг.
   C = Σ хүн·520·(1 − сургалт − захиргаа [10; 20; 25] % − [түнш: борлуулалт])·туршлага (шинэ ажилтан эхний улиралд 50 %).
   Зах зээл M = 36 000·1.04^t·[0.95; 1; 1.08; 0.97] цаг (±4 %); хувь = MCI([тариф, нэр хүнд, түншийн борлуулалтын цаг + 40], [−2, 1.5, 0.5]);
   эрэлт D = M·хувь + 0.5·хүлээгдэж буй ажил (үйлчлүүлэгчийн тал нь хүлээнэ). Хүргэсэн = min(D, C·min(1.1, зорилт + 0.15)) ≤ 1.1·C; u = хүргэсэн/C.
   u > 0.85 → эргэц +0.5·(u − 0.85), чанар ба нэр хүнд буурна; u < 0.6 → сул зогсолтын зардал = (0.6·C − хүргэсэн)·цагийн цалин; алдсан орлого = (D − хүргэсэн)·тариф.
   АВАХ ШИЙДВЭР ДАРААГИЙН УЛИРАЛД л хүчин чадал болно (world.pipe). Цалин [12; 20; 36], авах зардал [3; 6; 15] сая ₮/хүн, тогтмол 120 сая ₮/улирал. */
const SV = { N: 8, H: 520, M0: 36000, GR: 1.04, SEA: [0.95, 1, 1.08, 0.97], ADM: [0.1, 0.2, 0.25], SAL: [12, 20, 36], HC: [3, 6, 15], FIX: 120, Q0: [0.04, 0.03, 0.01],
  TN: ["Та", "Альфа", "Бета"], GN: ["Зөвлөх", "Ахлах", "Түнш"], P0: { h1: 2, h2: 1, h3: 0, rate: 110, sales: 30, train: 5, util: 80 } };
const svFix = (d) => { const f = (k, a, b) => clamp(Math.round(fin(+d?.[k], SV.P0[k])), a, b);
  return { h1: f("h1", 0, 10), h2: f("h2", 0, 5), h3: f("h3", 0, 2), rate: f("rate", 60, 200), sales: f("sales", 0, 60), train: f("train", 0, 15), util: f("util", 60, 95) }; };
const svInit = () => ({ tm: SV.TN.map(() => ({ hc: [20, 8, 3], pipe: [0, 0, 0], rep: 1, back: 0, acc: { a: 0, b: 0, c: 0 }, cum: 0, u: 0.8, D: 10000, C: 12500, last: { ...SV.P0 } })) });
const svCap = (hc, nw, d) => hc.reduce((a, n, g) => a + Math.max(0, n - 0.5 * nw[g]) * SV.H * Math.max(0.05, 1 - d.train / 100 - SV.ADM[g] - (g === 2 ? d.sales / 100 : 0)), 0);
// AI өмнөх улирлын world-ийг л харна: Альфа — өсөлт (хямд тариф, ашиглалт 90 %), Бета — дээд зэрэглэл (өндөр тариф, ашиглалт 75 %)
function svAI(w, t, i) {
  const q = w.tm[i], a = i === 1 ? { rate: 95, sales: 40, train: 4, util: 90, k: 0.9, per: 420 } : { rate: 140, sales: 30, train: 8, util: 75, k: 0.78, per: 480 };
  const gap = q.D * 1.03 / a.k - q.C, h1 = clamp(Math.round(gap / a.per), 0, 10);
  return { h1, h2: clamp(Math.round(gap / (a.per * 4)), 0, 5), h3: gap > 3000 && t % 3 === 2 ? 1 : 0, rate: a.rate, sales: a.sales, train: a.train, util: a.util };
}
function svStep(w, D, t, R) {
  const TM = w.tm, M0 = SV.M0 * SV.GR ** t * SV.SEA[t % 4] * clamp(1 + 0.04 * R.g(), 0.9, 1.1), out = [], msg = [], nw = TM.map((q) => q.pipe.slice());
  TM.forEach((q, i) => { q.hc = q.hc.map((n, g) => n + nw[i][g]); }); // өмнөх улиралд авсан ажилтан одоо л ирнэ
  const sh = mci(TM.map((q, i) => [D[i].rate, q.rep, q.hc[2] * SV.H * D[i].sales / 100 + 40]), [-2, 1.5, 0.5]);
  TM.forEach((q, i) => {
    const d = D[i], C = svCap(q.hc, nw[i], d), Dm = M0 * sh[i] + 0.5 * q.back, del = Math.min(Dm, C * Math.min(1.1, d.util / 100 + 0.15)), u = C > 0 ? del / C : 0;
    const ppl = q.hc.reduce((a, n) => a + n, 0), sal = q.hc.reduce((a, n, g) => a + n * SV.SAL[g], 0), hire = d.h1 * SV.HC[0] + d.h2 * SV.HC[1] + d.h3 * SV.HC[2];
    const rev = del * d.rate / 1000, trc = ppl * 0.8 * d.train / 5, idle = Math.max(0, 0.6 * C - del) * sal / Math.max(1, ppl * SV.H), prof = rev - sal - hire - trc - SV.FIX;
    const qq = SV.Q0.map((b) => clamp(b + 0.5 * Math.max(0, u - 0.85) - 0.1 * d.train / 100, 0.002, 0.5)), left = q.hc.map((n, g) => Math.min(n, ar(q.acc, "abc"[g], n * qq[g])));
    const qual = clamp(1 - 2 * Math.max(0, u - 0.85) + 0.8 * d.train / 100, 0.3, 1.2), rep = clamp(0.75 * q.rep + 0.25 * qual, 0.4, 1.5), nl = left.reduce((a, b) => a + b, 0);
    Object.assign(q, { hc: q.hc.map((n, g) => n - left[g]), pipe: [d.h1, d.h2, d.h3], rep, back: Dm - del, cum: q.cum + prof, u, D: Dm, C, last: { ...d } });
    out.push({ h1: d.h1, h2: d.h2, h3: d.h3, rate: d.rate, sales: d.sales, train: d.train, util: d.util, c: q.hc[0], s: q.hc[1], p: q.hc[2], arr: nw[i].reduce((a, b) => a + b, 0),
      left: nl, C, D: Dm, del, u, back: Dm - del, rev, sal, hire, trc, idle, lost: (Dm - del) * d.rate / 1000, prof, ppp: prof / Math.max(1, q.hc[2]), turn: nl / Math.max(1, ppl), rep, cum: q.cum });
    if (u > 0.95) msg.push(`${SV.TN[i]}: ашиглалт ${pct(u, 0)} — хэт ачаалал, ${nfi(nl)} хүн гарав`);
    else if (Dm - del > 1500) msg.push(`${SV.TN[i]}: ${nfi(Dm - del)} цаг ажил хүргэгдсэнгүй — хүчин чадал хоцорч байна`);
    else if (u < 0.6) msg.push(`${SV.TN[i]}: ашиглалт ${pct(u, 0)} — сул зогсолт ${M6(idle)}`);
  });
  return { world: w, out, msg };
}

M.service = (X, K, B) => {
  const G = game({ rounds: SV.N, teams: SV.TN, init: svInit, fix: svFix, ai: svAI, step: svStep });
  const KP = [{ k: "cum", n: "Хуримтлагдсан ашиг", s: "Оноо", f: M6s, u: "сая ₮" }, { k: "u", n: "Ашиглалт", s: "Ашиглалт", f: (v) => pct(v, 0), u: "%", cv: (v) => v * 100 },
    { k: "ppp", n: "Нэг түншид ногдох ашиг", s: "Ашиг/түнш", f: M6s, u: "сая ₮" }, { k: "turn", n: "Эргэц (улирлын)", f: (v) => pct(v), u: "%", cv: (v) => v * 100, up: false },
    { k: "back", n: "Хүлээгдэж буй ажил", s: "Хүлээгдэж", f: (v) => nfi(v) + " ц", u: "цаг", up: false }, { k: "rep", n: "Нэр хүнд", f: (v) => nf(v, 2) },
    { k: "lost", n: "Алдсан орлого", f: M6s, u: "сая ₮", up: false }];
  const R = B.round(G, { unit: "улирал", kpis: KP, lead: "cum", show: ["u", "ppp", "back", "cum"], at: [0, 0, -3.05], w: 9.4, h: 3.6, y: 2.05, title: "Үйлчилгээний зах зээл",
    row: (i) => { const o = G.hist[i].out[0]; return [i + 1, `${o.h1}/${o.h2}/${o.h3}`, o.rate, o.sales, o.train, o.util, `${o.c}/${o.s}/${o.p}`, Math.round(o.C), Math.round(o.D), Math.round(o.u * 100),
      Math.round(o.back), Math.round(o.prof)]; } });
  // 3D: 66 ширээ (1 ширээ = 1 ажилтан): ногоон — завгүй, саарал — сул, улаан — хэт ачаалалтай; хаалганы дэргэд дараагийн улиралд ирэх ажилтан, баруун талд хүлээгдэж буй төслийн хайрцаг
  const Y0 = 0.12, NS = 66, NP = 17, NV = 10, sx = (s) => -7 + 1.2 * (s % 11), sz = (s) => -1.5 + 0.8 * Math.floor(s / 11), DOOR = [7.6, 3.25];
  K.put(K.plate(16, 7.2, "#d5dce6"));
  const desk = K.inst(K.boxGeo(), NS, { r: 0.6 }), cr = B.crowd(NS + NP + NV, { palette: ["#2563eb", "#7c3aed", "#ca8a04", "#94a3b8", "#dc2626"], v: 4.5 }), box = K.inst(K.boxGeo(), 42, { r: 0.7 });
  const lg = K.text("ногоон — завгүй · саарал — сул · улаан — хэт ачаалал · хаалганд — дараа улиралд ирэх · хайрцаг = 300 цаг", { w: 9.6, size: 42, color: "#334155" });
  lg.rotation.x = -Math.PI / 2; K.put(lg, -2.3, Y0 + 0.01, 3.3);
  let mv = 0;
  function office(now) {
    const q = G.world.tm[0], o = G.out()?.[0], hc = q.hc, n = Math.min(NS, hc[0] + hc[1] + hc[2]), u = o ? o.u : 0.8, busy = Math.round(Math.min(1, u) * n), hot = u > 0.9;
    const grade = (s) => (s < hc[2] ? 2 : s < hc[2] + hc[1] ? 1 : 0);
    for (let s = 0; s < NS; s++) { if (s >= n) { desk.hide(s); continue; } desk.set(s, sx(s), Y0, sz(s), 0.82, 0.42, 0.46); desk.color(s, s < busy ? (hot ? "#ef4444" : "#22c55e") : "#cbd5e1"); }
    const nb = Math.min(42, Math.round((o ? o.back : 0) / 300));
    for (let k = 0; k < 42; k++) { if (k >= nb) { box.hide(k); continue; } const l = Math.floor(k / 6), c = k % 6;
      box.set(k, 6.5 + (c % 2) * 0.72, Y0 + l * 0.42, -1.2 + Math.floor(c / 2) * 0.62, 0.62, 0.4, 0.5); box.color(k, l % 2 ? "#d6a461" : "#c58b4b"); }
    const pp = q.pipe[0] + q.pipe[1] + q.pipe[2];
    for (let k = 0; k < NP; k++) { const i = NS + k; if (k < pp) cr.set(i, DOOR[0] - 0.45 * (k % 9), DOOR[1] - 0.45 * Math.floor(k / 9), Math.PI / 2, 3); else cr.hide(i); }
    const arr = o ? o.arr : 0, s0 = Math.max(0, n - arr);
    for (let s = 0; s < NS; s++) { if (s >= n) { cr.hide(s); continue; } if (!now && o && s >= s0) { cr.hide(s); cr.set(s, DOOR[0], DOOR[1], 0, grade(s)); cr.set(s, sx(s), sz(s) + 0.36, Math.PI); }
      else cr.set(s, sx(s), sz(s) + 0.36, Math.PI, grade(s)); }
    const lv = !now && o ? Math.min(NV, o.left) : 0;
    for (let k = 0; k < NV; k++) { const i = NS + NP + k; if (k >= lv) { cr.hide(i); continue; } const s = Math.max(0, n - 1 - k);
      cr.hide(i); cr.set(i, sx(s), sz(s) + 0.36, Math.PI, 4); cr.set(i, DOOR[0], DOOR[1] + 0.2, 0); }
    if (now) { cr.settle(); mv = 0; } else mv = 4.5;
  }
  const kpiOf = () => KP.find((q) => q.k === X.p.kpi) ? X.p.kpi : "cum", rankMe = () => G.rank("cum").indexOf(0) + 1;
  function ui() {
    const P = svFix(X.p), q = G.world.tm[0], o = G.out()?.[0], hcN = q.hc.map((n, g) => n + q.pipe[g]), C = svCap(hcN, q.pipe, P);
    let h = `<p style="margin:0 0 4px"><b>Дараагийн улирал:</b> өмнө нь авсан ${nfi(q.pipe[0] + q.pipe[1] + q.pipe[2])} хүн одоо ирж, хүчин чадал ≈ <b>${nfi(C)} цаг</b>`
      + ` (өмнөх эрэлт ${nfi(q.D)} цаг → ашиглалт ≈ ${pct(C > 0 ? Math.min(q.D, C * 1.1) / C : 0, 0)}). Энэ улиралд авах ${P.h1 + P.h2 + P.h3} хүн <b>дараагийн</b> улиралд л ажиллана.</p>`;
    if (o) h += tb(`${G.t}-р улирлын тайлан (Та)`, [tr("Ажилтан (зөвлөх/ахлах/түнш)", `${o.c}/${o.s}/${o.p}`), tr("Хүчин чадал / эрэлт", `${nfi(o.C)} / ${nfi(o.D)} цаг`),
      tr("Хүргэсэн (ашиглалт)", `${nfi(o.del)} цаг (${pct(o.u, 0)})`), tr("Орлого", M6(o.rev)), tr("Цалин", M6(-o.sal)), tr("Ажилд авах", M6(-o.hire)), tr("Сургалт", M6(-o.trc)),
      tr("Тогтмол зардал", M6(-SV.FIX)), tr("Ашиг", M6(o.prof), 1), tr("Алдсан орлого (хүргээгүй)", M6(o.lost)), tr("Сул зогсолтын зардал", M6(o.idle))]);
    K.ui(h);
  }
  function verdict() {
    const H = G.hist, me = H.map((h) => h.out[0]), sum = (f) => me.reduce((s, o) => s + f(o), 0), rk = rankMe(), last = me[me.length - 1];
    const lost = sum((o) => o.lost), idle = sum((o) => o.idle), hot = me.filter((o) => o.u > 0.85).length, lagQ = me.findIndex((o, i) => i && o.u > 0.95 && me[i - 1].u > 0.9);
    let why;
    if (lost > Math.max(idle, 60)) why = `хүчин чадал эрэлтээс хоцорч ${esc(M6(lost))}-ийн ажил хүргэгдсэнгүй${lagQ > 0 ? ` (${lagQ + 1}-р улиралд ашиглалт 95 %-иас давсан)` : ""} — авсан хүн `
      + `дараагийн улиралд, тэгээд ч 50 %-ийн бүтээмжтэй ирдэг тул эрэлтийн өсөлтөөс 1–2 улирал түрүүлж авах ёстой.`;
    else if (idle > 40) why = `ашиглалт 60 %-иас доош унасан улиралд сул зогсолтод ${esc(M6(idle))} зарцуулсан — эрэлтээс хэт түрүүлж авсан эсвэл тариф өндөр байжээ.`;
    else if (hot >= 3) why = `${hot} улиралд ашиглалт 85 %-иас дээш байж эргэц ${pct(sum((o) => o.turn) / me.length)}/улирал болж, нэр хүнд ${nf(last.rep, 2)} хүртэл буурав.`;
    else why = `ашиглалт дунджаар ${pct(sum((o) => o.u) / me.length, 0)} — хэт ачаалал (85 %+) ба сул зогсолт (60 %−) хоёрын хооронд хүчин чадлаа эрэлттэй уялдуулж чадсан.`;
    return `<b>Тоглоом дууслаа: ${rk}-р байр.</b> Хуримтлагдсан ашиг ${esc(M6(last.cum))}, сүүлийн улиралд нэг түншид ${esc(M6(last.ppp))}.<br>`
      + `Дундаж ашиглалт ${pct(sum((o) => o.u) / me.length, 0)}, алдсан орлого ${esc(M6(lost))}, хүлээгдэж буй ажил ${nfi(last.back)} цаг.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) { office(now); R.sync(kpiOf()); ui(); X.result(G.done ? verdict() : null); }
  return {
    title: "Үйлчилгээний пүүсийн хүчин чадал: 8 улирал",
    goal: "Зөвлөх үйлчилгээний пүүсийн ажилтны тоо, тариф, түншийн борлуулалтын цагийг улирал бүр шийдэж, <b>ашиглалтыг 60–85 %-д</b> барин хоёр өрсөлдөгчөөс илүү ашиг олно. "
      + "Ажилд авсан хүн <b>дараагийн улиралд</b> л ирнэ.",
    kit: ["Оффисын 66 ширээ: завгүй, сул, хэт ачаалалтай", "Хаалганы дэргэд ирэх ажилтны дараалал", "Хүлээгдэж буй төслийн хайрцаг", "Онооны самбар (3 пүүс)"],
    theory: "<p><b>Хүчин чадал:</b> C = Σ хүн·520 цаг·(1 − сургалт − захиргаа − түншийн борлуулалт)·туршлага; шинэ ажилтан эхний улиралд 50 %.</p>"
      + "<p><b>Эрэлт:</b> D = зах зээл·хувь + хүлээгдэж буй ажлын 50 %; хувь = MCI(тариф<sup>−2</sup>·нэр хүнд<sup>1.5</sup>·(борлуулалтын цаг + 40)<sup>0.5</sup>).</p>"
      + "<p><b>Ашиглалт</b> u = хүргэсэн / C; хүргэсэн = min(D, C·min(1.1; зорилт + 15 %)). u > 85 % → эргэц ба чанар муудаж нэр хүнд буурна; u < 60 % → сул зогсолтын зардал; "
      + "алдсан орлого = (D − хүргэсэн)·тариф.</p><p><b>Хоцрогдол:</b> авах шийдвэр дараагийн улиралд хүчин чадал болно — эрэлтийн өсөлтийг урьдчилан харж авах нь гол сургамж.</p>",
    steps: ["Ажилд авах тоо, тариф, борлуулалт, сургалт, зорилтот ашиглалтаа тохируулна.", "«Үеийг явуулах» дарж улирлыг тоглуулаад ашиглалт, хүлээгдэж буй ажлыг уншина.",
      "Авсан ажилтан хаалганы дэргэд хүлээж, дараагийн улиралд л ирдэгийг ажиглана.", "Ашиглалт 85 %-иас давбал эрт авч, 60 %-иас доош бол авалтаа зогсооно.",
      "Графикаар нэг түншид ногдох ашгийг өрсөлдөгчидтэй харьцуулна.", "8 улирлыг дуусгаж ашиг, алдсан орлогын дүгнэлтийг уншина."],
    params: [{ k: "h1", n: "Авах: зөвлөх", u: "хүн", min: 0, max: 10, step: 1, v: 2 }, { k: "h2", n: "Авах: ахлах", u: "хүн", min: 0, max: 5, step: 1, v: 1 },
      { k: "h3", n: "Авах: түнш", u: "хүн", min: 0, max: 2, step: 1, v: 0 }, { k: "rate", n: "Цагийн тариф", u: "мянга ₮", min: 60, max: 200, step: 5, v: 110 },
      { k: "sales", n: "Түншийн цаг борлуулалтад", u: "%", min: 0, max: 60, step: 5, v: 30 }, { k: "train", n: "Сургалт (цагийн)", u: "%", min: 0, max: 15, step: 1, v: 5 },
      { k: "util", n: "Зорилтот ашиглалт", u: "%", min: 60, max: 95, step: 5, v: 80 }, { k: "kpi", n: "Графикийн үзүүлэлт", opts: KP.map((q) => [q.k, q.n]), v: "cum" }],
    actions: R.actions,
    chart: { x: "Улирал (1–8)", y: "Хуримтлагдсан ашиг, сая ₮", type: "both", series: SV.TN.map((n, i) => ({ n, c: TEAM[i] })), xr: [1, SV.N] },
    cols: ["Улирал", "Авсан з/а/т", "Тариф, мян₮", "Борлуулалт, %", "Сургалт, %", "Зорилт, %", "Ажилтан з/а/т", "Хүчин чадал, ц", "Эрэлт, ц", "Ашиглалт, %", "Хүлээгдэж, ц", "Ашиг, сая₮"],
    view: B.stage(16, 7.2, { h: 5.6 }),
    reset() { G.reset(seed0()); draw(true); },
    onParam(k) { if (k === "kpi") { R.chart(kpiOf()); X.step(4); } else { X.step(0); ui(); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(svFix(X.p))[0]; X.step(0); X.step(1); if (G.t >= 2) X.step(2); if (o.u > 0.85 || o.u < 0.6) X.step(3); if (G.done) X.step(5);
        draw(false); X.note(`${G.t}-р улирал: ашиглалт ${pct(o.u, 0)}, ашиг ${M6(o.prof)}, хүлээгдэж буй ${nfi(o.back)} цаг`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах улирал алга"); return; } draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    tick(dt) { if (mv > 0 && (mv -= dt) <= 0) for (let k = 0; k < NV; k++) cr.hide(NS + NP + k); },
    read() {
      const q = G.world.tm[0], o = G.out()?.[0];
      return [["Улирал", `${G.t} / ${SV.N}`], ["Ажилтан (з/а/т)", q.hc.join(" / ")], ["Ашиглалт", o ? pct(o.u, 0) : "—"], ["Хүлээгдэж буй ажил", o ? nfi(o.back) : "—", "цаг"],
        ["Нэг түншид ногдох ашиг", o ? M6(o.ppp) : "—"], ["Эргэц (улирлын)", o ? pct(o.turn) : "—"], ["Хуримтлагдсан ашиг", M6(q.cum)], ["Байр", G.t ? `${rankMe()} / 3` : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else R.chart(kpiOf()); },
  };
};
M.service.model = { SV, fix: svFix, init: svInit, ai: svAI, step: svStep, cap: svCap };

/* ======================= shift — ачааллаас ээлжийн хуваарь [О] =======================
   8:00–22:00, 28 хагас цагийн интервал. Дуудлага λ_i (хагас цагт; seed: өглөө ба оройн хоёр оргил). μ = 1/AHT (мин), T — зорилтын хүлээх хугацаа.
   Шаардлага N_i = erlangN(λ_i/30, μ, T, зорилт)/(1 − нөөц коэф.) — Эрланг C-г kit-ийн mmc рекурсээр (факториалгүй).
   Ээлж 8–16, 10–18, 12–20, 14–22, 17–21; ээлжийн дунд 1 интервал завсарлага (хүмүүс хоёр бүлгээр сэлгэнэ). Хамралт_i = тухайн интервалд ажиллаж буй хүн.
   Хүрсэн түвшин = Σλ_i·SL_i / Σλ_i, SL_i = mmc(λ_i, μ, ⌊хамралт·(1 − нөөц)⌋).sl(T) — a = λ/μ ≥ c бол 0. Цалин 12 000 ₮/цаг (завсарлага орно).
   Шунахай эвристик: хамгийн их дутуутай интервалыг хамрах ээлжүүдээс нийт дутууг хамгийн их хамрахыг нь (тэнцвэл индексээр) нэг нэгээр нэмнэ. */
const SH = { NI: 28, SH: [[0, 16, "8–16"], [4, 20, "10–18"], [8, 24, "12–20"], [12, 28, "14–22"], [18, 26, "17–21"]], WAGE: 12000,
  TG: { "80_20": [0.8, 20], "90_20": [0.9, 20], "80_60": [0.8, 60], "70_30": [0.7, 30] }, C: ["#2563eb", "#7c3aed", "#0891b2", "#ca8a04", "#db2777"] };
function shCalls(seed) {
  const R = rx(seed).fork("calls"), a = 0.85 + 0.3 * R(), b = 0.85 + 0.3 * R(), m1 = 10.5 + R.tri(-0.5, 0, 0.5), m2 = 18 + R.tri(-0.5, 0, 0.7), base = 28 + 14 * R();
  return Array.from({ length: SH.NI }, (_, i) => { const h = 8.25 + i / 2;
    return Math.max(5, Math.round((base + 120 * a * Math.exp(-(((h - m1) / 1.2) ** 2)) + 95 * b * Math.exp(-(((h - m2) / 1.3) ** 2))) * (1 + 0.05 * R.g()))); });
}
const shP = (p) => ({ aht: clamp(fin(+p.aht, 5), 4, 8), tg: SH.TG[p.tg] || SH.TG["80_20"], s: [1, 2, 3, 4, 5].map((k) => clamp(Math.round(fin(+p["s" + k])), 0, 30)),
  shr: clamp(fin(+p.shr, 20), 10, 35) / 100 });
function shCov(s) {
  const c = new Array(SH.NI).fill(0);
  SH.SH.forEach(([a, b], k) => { const mid = a + Math.floor((b - a) / 2) - 1; for (let j = 0; j < s[k]; j++) { const br = mid + (j % 2); for (let i = a; i < b; i++) if (i !== br) c[i]++; } });
  return c;
}
const shReq = (lam, P) => lam.map((l) => erlangN(l / 30, 1 / P.aht, P.tg[1] / 60, P.tg[0]) / (1 - P.shr));
function shEval(lam, P, s, N = shReq(lam, P)) {
  const cov = shCov(s), mu = 1 / P.aht, T = P.tg[1] / 60; let under = 0, over = 0, sw = 0, w = 0;
  const sl = lam.map((l, i) => { const c = Math.floor(cov[i] * (1 - P.shr) + 1e-9); return c < 1 ? 0 : mmc(l / 30, mu, c).sl(T); });
  N.forEach((n, i) => { under += Math.max(0, n - cov[i]) * 0.5; over += Math.max(0, cov[i] - n) * 0.5; sw += lam[i] * sl[i]; w += lam[i]; });
  const hrs = SH.SH.reduce((a, [x, y], k) => a + s[k] * (y - x) * 0.5, 0), need = N.reduce((a, b) => a + b, 0) * 0.5;
  return { s: s.slice(), N, cov, sl, under, over, svc: w > 0 ? sw / w : 0, hrs, cost: hrs * SH.WAGE, eff: hrs > 0 ? need / hrs : 0, low: sl.filter((v) => v < P.tg[0] - 1e-9).length };
}
function shGreedy(lam, P, N = shReq(lam, P)) {
  const s = [0, 0, 0, 0, 0], dead = new Set();
  for (let it = 0; it < 220; it++) {
    const cov = shCov(s); let bi = -1, bv = 0.01; N.forEach((n, i) => { if (!dead.has(i) && n - cov[i] > bv + 1e-9) { bv = n - cov[i]; bi = i; } }); if (bi < 0) break;
    let bk = -1, bs = -Infinity;
    SH.SH.forEach(([a, b], k) => { if (bi < a || bi >= b || s[k] >= 30) return; let sc = -0.25 * (b - a) / 16; for (let i = a; i < b; i++) sc += Math.min(1, Math.max(0, N[i] - cov[i]));
      if (sc > bs + 1e-9) { bs = sc; bk = k; } });
    if (bk < 0) dead.add(bi); else s[bk]++;
  }
  return s;
}

M.shift = (X, K, B) => {
  let seed = 1, lam = [], E = null, GR = null, key = "";
  const SC = 0.06, xi = (i) => -7 + 0.5 * i + 0.25, Y0 = 0.12, CZ = -1.7, BZ = (k) => 0.25 + 0.5 * k;
  // 3D: ард — интервал бүрийн хамралтын багана (ногоон — хангалттай, улаан — дутуу) ба шаардлагын хар тэмдэг; урд — 5 ээлжийн блок цагийн тэнхлэг дээр
  K.put(K.plate(16, 7, "#d5dce6"));
  const col = K.inst(K.boxGeo(), SH.NI, { r: 0.6 }), mark = K.inst(K.boxGeo(), SH.NI, { r: 0.4 }), blk = K.inst(K.boxGeo(), 5, { r: 0.6 });
  for (let i = 0; i < SH.NI; i++) mark.color(i, "#0f172a");
  const lab = SH.SH.map(([a], k) => { const m = K.text("—", { h: 0.26, size: 48, color: "#0f172a", bg: "#ffffff" }); m.rotation.x = -Math.PI / 2; K.put(m, -7.5, Y0 + 0.02, BZ(k)); return m; });
  [8, 10, 12, 14, 16, 18, 20, 22].forEach((h) => { const m = K.text(`${h}:00`, { h: 0.26, size: 48, color: "#334155" }); m.rotation.x = -Math.PI / 2; K.put(m, -7 + (h - 8), Y0 + 0.01, 2.75); });
  const lg = K.text("багана — ажиллаж буй хүн · хар зураас — шаардлага · урд — ээлжүүд · сургалтын зохиомол өгөгдөл", { w: 9.2, size: 44, color: "#334155" }); lg.rotation.x = -Math.PI / 2; K.put(lg, 0, Y0 + 0.01, 3.2);
  function calc() {
    const P = shP(X.p), k2 = JSON.stringify([seed, P.aht, P.tg, P.shr]); if (k2 !== key) { key = k2; const N = shReq(lam, P); GR = shEval(lam, P, shGreedy(lam, P, N), N); }
    E = shEval(lam, P, P.s, GR.N);
  }
  function scene() {
    for (let i = 0; i < SH.NI; i++) { const c = Math.min(60, E.cov[i]), n = Math.min(60, E.N[i]);
      if (c > 0) { col.set(i, xi(i), Y0, CZ, 0.4, c * SC, 0.5); col.color(i, E.cov[i] + 1e-9 >= E.N[i] ? "#22c55e" : "#ef4444"); } else col.hide(i);
      mark.set(i, xi(i), Y0 + n * SC, CZ, 0.48, 0.045, 0.58); }
    SH.SH.forEach(([a, b, nm], k) => { const s = E.s[k]; K.setText(lab[k], `${nm}: ${s}`);
      if (s > 0) { blk.set(k, (xi(a) + xi(b - 1)) / 2, Y0, BZ(k), (b - a) * 0.5 - 0.06, 0.05 + s * 0.012, 0.36); blk.color(k, SH.C[k]); } else blk.hide(k); });
  }
  function chart() {
    X.chartCfg({ x: "Цаг", y: "Хүний тоо", type: "line", xr: [8, 22], series: [{ n: "Шаардлага N", c: "#0f172a" }, { n: "Хамралт", c: "#16a34a" }] });
    X.plotSet(0, E.N.map((n, i) => [8.25 + i / 2, +n.toFixed(2)])); X.plotSet(1, E.cov.flatMap((c, i) => [[8 + i / 2, c], [8.5 + i / 2, c]]));
  }
  const rowOf = (nm, Q) => [nm, Q.s.join("/"), Math.round(Q.hrs), +Q.under.toFixed(1), +Q.over.toFixed(1), +(Q.svc * 100).toFixed(1), +(Q.cost / 1e6).toFixed(2), Math.round(Q.eff * 100)];
  function verdict() {
    const P = shP(X.p), ok = E.svc >= P.tg[0], d = GR.cost > 0 ? E.cost / GR.cost - 1 : 0;
    let wi = 0; E.N.forEach((n, i) => { if (n - E.cov[i] > E.N[wi] - E.cov[wi]) wi = i; });
    const hh = (i) => `${8 + Math.floor(i / 2)}:${i % 2 ? "30" : "00"}`;
    const why = E.under > 0.25 ? `хамгийн их дутуу ${hh(wi)}-д: шаардлага ${nf(E.N[wi], 1)}, ажиллаж буй ${E.cov[wi]} хүн — a = λ/μ = ${nf(lam[wi] / 30 * P.aht, 1)} эрланг тул `
      + `${Math.floor(E.cov[wi] * (1 - P.shr))} бэлэн оператор дараалал шингээж чадахгүй (Эрланг C нь шугаман бус).`
      : `бүх интервал хамрагдсан; илүү ${nf(E.over, 1)} хүн-цаг нь ээлжийн тогтмол урт ба оргилын хэлбэр таарахгүйгээс үүссэн — үр ашиг ${pct(E.eff, 0)}.`;
    return `<b>${ok ? "Зорилтод хүрсэн" : "Зорилтод хүрээгүй"}:</b> үйлчилгээний түвшин ${pct(E.svc)} (зорилт ${pct(P.tg[0], 0)} нь ${P.tg[1]} с-д), ${E.low} интервал зорилтоос доош.<br>`
      + `Хуваарьт ${nfi(E.hrs)} хүн-цаг, зардал ${esc(money(E.cost))} — шунахай эвристикийнхээс ${sgn(d * 100)} % (${esc(money(GR.cost))}, ${GR.s.join("/")}).<br><b>Яагаад:</b> ${why}`;
  }
  function draw() { calc(); scene(); chart(); X.result(verdict()); }
  function regen(s) { seed = s; lam = shCalls(seed); key = ""; }
  return {
    title: "Ачааллаас ээлжийн хуваарь: Эрланг C",
    goal: "Дуудлагын төвийн хагас цаг бүрийн ачааллаас шаардлагатай операторын тоог Эрланг C-ээр гаргаж, <b>таван ээлжийн хүний тоог</b> тохируулан үйлчилгээний түвшний зорилтод хамгийн бага зардлаар хүрнэ.",
    kit: ["28 интервалын хамралтын багана (ногоон/улаан)", "Шаардлагын тэмдэг", "Цагийн тэнхлэг дээрх 5 ээлжийн блок", "Шунахай эвристикийн шийд"],
    theory: "<p><b>Эрланг C:</b> a = λ/μ эрланг, c оператор; P(хүлээх) = C(c, a); SL(T) = 1 − C(c, a)·e<sup>−(cμ − λ)T</sup>. a ≥ c бол дараалал хязгааргүй өснө — SL = 0.</p>"
      + "<p><b>Шаардлага:</b> N<sub>i</sub> = min{c : SL(T) ≥ зорилт} / (1 − нөөц коэффициент) — чөлөө, өвчин, сургалтыг нөөц коэффициентээр шингээнэ.</p>"
      + "<p><b>Хамралт:</b> ээлж бүрийн хүн ээлжийнхээ дунд 1 интервал завсарлана. Дутуу/илүү хүн-цаг = Σ|N<sub>i</sub> − хамралт<sub>i</sub>|·0.5 цаг. "
      + "<b>Үр ашиг</b> = Σ шаардлага / хуваарьт цаг.</p><p><b>Шунахай эвристик:</b> хамгийн их дутуутай интервалыг хамрах ээлжид нэг хүн нэмэхийг давтана — хурдан ч оновчтой гэх баталгаагүй.</p>",
    steps: ["Үйлчлэх дундаж хугацаа, зорилт, нөөц коэффициентоо сонгож шаардлагын муруйг харна.", "Таван ээлжийн хүний тоог тохируулж улаан (дутуу) баганыг арилгана.",
      "«Шунахай эвристик» дарж автомат шийдийг өөрийнхтэйгээ харьцуулна.", "«Хувилбарыг хүснэгтэд» дарж зардал, үр ашгийг тэмдэглэнэ.",
      "Зорилтыг 80/20-оос 90/20 болгож шаардлага хэр огцом өсөхийг ажиглана.", "«Шинэ ачаалал» дарж өөр өдрийн ачааллаар дахин хуваарь гаргана."],
    params: [{ k: "aht", n: "Үйлчлэх дундаж хугацаа", u: "мин", min: 4, max: 8, step: 0.5, v: 5 },
      { k: "tg", n: "Үйлчилгээний түвшний зорилт", opts: [["80_20", "80 % нь 20 с-д"], ["90_20", "90 % нь 20 с-д"], ["80_60", "80 % нь 60 с-д"], ["70_30", "70 % нь 30 с-д"]], v: "80_20" },
      ...SH.SH.map(([, , nm], k) => ({ k: "s" + (k + 1), n: `Ээлж ${nm}`, u: "хүн", min: 0, max: 30, step: 1, v: [14, 16, 4, 10, 14][k] })),
      { k: "shr", n: "Нөөц коэффициент", u: "%", min: 10, max: 35, step: 1, v: 20 }],
    actions: [{ k: "auto", n: "Шунахай эвристик", icon: "zap", pri: true }, { k: "add", n: "Хувилбарыг хүснэгтэд", icon: "plus" }, { k: "clear", n: "Цэвэрлэх", icon: "x" },
      { k: "new", n: "Шинэ ачаалал", icon: "shuffle" }],
    chart: { x: "Цаг", y: "Хүний тоо", type: "line", series: [{ n: "Шаардлага N", c: "#0f172a" }, { n: "Хамралт", c: "#16a34a" }], xr: [8, 22] },
    cols: ["Хувилбар", "Ээлж 8/10/12/14/17", "Хүн-цаг", "Дутуу, ц", "Илүү, ц", "Үйлчилгээ, %", "Зардал, сая₮", "Үр ашиг, %"],
    view: B.stage(16, 6.6, { h: 3.2 }),
    reset() { regen(seed0()); draw(); },
    onParam(k) { draw(); X.step(/^s\d$/.test(k) ? 1 : k === "tg" ? 4 : 0); },
    onAction(k) {
      if (k === "auto") { calc(); GR.s.forEach((v, i) => X.setParam("s" + (i + 1), v)); draw(); X.row(rowOf("Шунахай", E)); X.step(2); X.note(`Шунахай шийд: ${GR.s.join(" / ")} хүн, түвшин ${pct(E.svc)}`); }
      else if (k === "add") { X.row(rowOf("Миний", E)); X.step(3); }
      else if (k === "clear") { for (let i = 1; i <= 5; i++) X.setParam("s" + i, 0); draw(); }
      else if (k === "new") { regen(seed0()); draw(); X.step(5); }
    },
    read() {
      const P = shP(X.p);
      return [["Хүрсэн үйлчилгээний түвшин", pct(E.svc), `зорилт ${pct(P.tg[0], 0)}`], ["Дутуу хүн-цаг", nf(E.under, 1), "ц"], ["Илүү хүн-цаг", nf(E.over, 1), "ц"],
        ["Хуваарьт хүн-цаг", nfi(E.hrs), "ц"], ["Цалингийн зардал", money(E.cost)], ["Үр ашиг", pct(E.eff, 0)],
        ["Шунахай шийдээс", GR.cost > 0 ? sgn((E.cost / GR.cost - 1) * 100) + " %" : "—"], ["Зорилтоос доош интервал", `${E.low} / ${SH.NI}`]];
    },
    busy: () => false,
    snap: () => ({ seed }),
    load(s) { const q = keep({ seed: 0 }, s), sd = Math.floor(fin(+q.seed)); if (sd >= 1 && sd <= 4294967295 && sd !== seed) regen(sd); draw(); },
  };
};
M.shift.model = { SH, calls: shCalls, params: shP, cov: shCov, req: shReq, evaluate: shEval, greedy: shGreedy };

/* ======================= attr — ажлаас гарах эрсдэлийн шинжилгээ [Ш] =======================
   400 ажилтан (seed): нас, ажилласан жил, цалингийн харьцаа (зах зээлтэй), илүү цаг, сүүлийн дэвшлээс хойш жил, оролцооны оноо, зайнаас, хэлтэс, хүйс.
   Далд загвар: logit = −2.05 + 2·[илүү цаг > 18 ба дэвшлээс хойш ≥ 2.5] + 0.25·[илүү цаг > 18] + 0.2·[дэвшил ≥ 2.5] + 3·max(0, 0.95 − цалин) − 0.03·(оролцоо − 60)
   + 0.45·[ажилласан < 1.5] − 0.02·(нас − 36) − 0.25·зайнаас → гарсан ≈ 18 %. «Гарах ярилцлагын оноо» — гарсны ДАРАА л мэдэгдэх тул НЭВЧИЛТТЭЙ шинж.
   Дутуу утга: цалин 6 %, оролцоо 9 % (хасах эсвэл сургалтын медианаар нөхөх). st.tree (Жини), 70/30 (R.fork("split")).
   Ашиг(босго) = TP·амжилт·алдах өртөг − (TP + FP)·саналын өртөг (шалгалтын багцад). Тэгш байдал: ln(цалин) ~ эмэгтэй + зэрэглэл + ажилласан жил (st.ols).
   Үзэгдэл seed бүрд: гарсан 15–21 %, харилцан үйлчлэлийн бүлэгт ≥ 2 дахин, түүхий цалингийн зөрүү тохируулснаасаа ≥ 3 нэгжээр их — үгүй бол seed + 1 (≤ 20). */
const AT = { N: 400, BASE: [1.6, 2.2, 3.1, 4.4],
  F: [["ot", "Илүү цаг", "цаг/сар"], ["pr", "Дэвшлээс хойш", "жил"], ["sal", "Цалин / зах зээл", ""], ["eng", "Оролцооны оноо", ""], ["ten", "Ажилласан", "жил"], ["rem", "Зайнаас", ""],
    ["dep", "Хэлтэс", ""], ["age", "Нас", "", 1], ["sex", "Хүйс (эмэгтэй)", "", 1], ["exit", "Гарах ярилцлагын оноо", "", 0, 1]], DEF: [1, 1, 1, 1, 1, 0, 0, 0, 0, 0] };
function atGen(seed) {
  const R = rx(seed).fork("emp"), rows = [];
  for (let i = 0; i < AT.N; i++) {
    const dep = R.int(0, 4), sex = R.bern(0.46), age = clamp(Math.round(R.norm(36, 8.5)), 21, 62), ten = +clamp(R.exp(5.5), 0.1, age - 20).toFixed(1);
    let gr = 1 + (ten > 3 ? 1 : 0) + (ten > 8 ? 1 : 0) + (R() < 0.12 ? 1 : 0); if (sex && gr > 1 && R() < 0.3) gr--;
    const ot = +Math.max(0, R.norm(dep === 1 ? 18 : 13, 8)).toFixed(1), pr = +Math.min(ten, R.exp(3)).toFixed(1), sal = +clamp(R.norm(1, 0.1), 0.72, 1.3).toFixed(2);
    const eng = Math.round(clamp(R.norm(62, 13) - 0.5 * Math.max(0, ot - 20), 5, 100)), rem = R.bern(0.3);
    const z = -2.05 + 2 * (ot > 18 && pr >= 2.5 ? 1 : 0) + 0.25 * (ot > 18 ? 1 : 0) + 0.2 * (pr >= 2.5 ? 1 : 0) + 3 * Math.max(0, 0.95 - sal) - 0.03 * (eng - 60) + 0.45 * (ten < 1.5 ? 1 : 0)
      - 0.02 * (age - 36) - 0.25 * rem;
    const left = R.bern(lgt(z)), exit = +clamp(left ? R.norm(2, 0.45) : R.norm(4.1, 0.45), 1, 5).toFixed(1), gm = clamp(gr, 1, 4);
    const pay = +(AT.BASE[gm - 1] * (1 + 0.02 * ten) * sal * (sex ? 0.97 : 1) * Math.exp(0.04 * R.g())).toFixed(3), ms = R(), me = R();
    rows.push({ ot, pr, sal: ms < 0.06 ? null : sal, eng: me < 0.09 ? null : eng, ten, rem, dep, age, sex, exit, left, gr: gm, pay });
  }
  return rows;
}
function atEq(rows) {
  const F = rows.filter((r) => r.sex), Mm = rows.filter((r) => !r.sex), raw = st.mean(F.map((r) => r.pay)) / Math.max(1e-9, st.mean(Mm.map((r) => r.pay))) - 1;
  const o = st.ols(rows.map((r) => [r.sex, r.gr === 2 ? 1 : 0, r.gr === 3 ? 1 : 0, r.gr === 4 ? 1 : 0, r.ten]), rows.map((r) => Math.log(r.pay)));
  return { raw, adj: o.ok ? Math.exp(o.b[1]) - 1 : 0, p: o.ok ? o.p[1] : 1, nF: F.length, nM: Mm.length };
}
function atData(seed) {
  for (let k = 0; k < 20; k++) {
    const rows = atGen(seed + k), rate = st.mean(rows.map((r) => r.left)), g = (f) => st.mean(rows.filter(f).map((r) => r.left)), eq = atEq(rows);
    const ia = g((r) => r.ot > 18 && r.pr >= 2.5), ib = g((r) => !(r.ot > 18 && r.pr >= 2.5));
    if (rate >= 0.15 && rate <= 0.21 && ia >= 2 * ib && eq.raw < eq.adj - 0.03) return { seed, used: seed + k, rows, rate, eq };
  }
  const rows = atGen(seed); return { seed, used: seed, rows, rate: st.mean(rows.map((r) => r.left)), eq: atEq(rows) };
}
const atP = (p) => ({ miss: p.miss === "drop" ? "drop" : "med", depth: clamp(Math.round(fin(+p.depth, 3)), 1, 6), leaf: clamp(Math.round(fin(+p.leaf, 10)), 5, 40),
  f: AT.F.map((f, j) => (p["f_" + f[0]] == null ? !!AT.DEF[j] : !!p["f_" + f[0]])), thr: clamp(fin(+p.thr, 0.5), 0.1, 0.9), cost: clamp(fin(+p.cost, 3), 0.5, 10),
  succ: clamp(fin(+p.succ, 40), 10, 80) / 100, loss: clamp(fin(+p.loss, 25), 5, 60) });
// загвар: шинж сонголт, дутуу утга, мод, хэмжүүр, ашиг–босго, гүн–нарийвчлал
function atFit(D, P) {
  const fs = AT.F.map((_, j) => j).filter((j) => P.f[j]), v = (r, j) => r[AT.F[j][0]], miss = (i) => fs.some((j) => v(D.rows[i], j) == null);
  let [tr, te] = st.split(D.rows.length, 0.7, rx(D.used).fork("split")); const tr0 = tr;
  if (P.miss === "drop") { tr = tr.filter((i) => !miss(i)); te = te.filter((i) => !miss(i)); }
  const med = fs.map((j) => st.median(tr0.map((i) => v(D.rows[i], j)).filter((x) => x != null)));
  const X = (i) => fs.map((j, q) => { const x = v(D.rows[i], j); return x == null ? med[q] : x; }), y = (i) => D.rows[i].left;
  const Xtr = tr.map(X), ytr = tr.map(y), Xte = te.map(X), yte = te.map(y), fit = (d) => st.tree(Xtr, ytr, { depth: d, minLeaf: P.leaf, kind: "gini" });
  const acc = (T, A, b) => (A.length ? A.reduce((s, r, k) => s + ((T.prob(r, 1) >= 0.5 ? 1 : 0) === b[k] ? 1 : 0), 0) / A.length : 0);
  const T = fit(P.depth), pte = Xte.map((r) => T.prob(r, 1)), cf = st.confusion(yte, pte.map((p) => (p >= P.thr ? 1 : 0))), rc = st.roc(yte, pte);
  const prof = (c) => c.tp * P.succ * P.loss - (c.tp + c.fp) * P.cost, curve = [];
  for (let k = 1; k <= 19; k++) { const th = k / 20; curve.push([th, prof(st.confusion(yte, pte.map((p) => (p >= th ? 1 : 0))))]); }
  let bi = 0; curve.forEach((c, k) => { if (c[1] > curve[bi][1] + 1e-9) bi = k; });
  const leafOf = (r) => { let q = T.root, path = [q]; while (q.l) { q = r[q.f] <= q.thr ? q.l : q.r; path.push(q); } return q; };
  return { fs, tr, te, T, Xte, yte, pte, cf, rc, acc: acc(T, Xte, yte), accTr: acc(T, Xtr, ytr), base: 1 - st.mean(yte), prof: prof(cf), curve, best: curve[bi], leafOf, fit, acc2: acc, Xtr, ytr };
}
function atDepth(F) { return [1, 2, 3, 4, 5, 6].map((d) => { const T = F.fit(d); return [d, F.acc2(T, F.Xtr, F.ytr), F.acc2(T, F.Xte, F.yte)]; }); }

M.attr = (X, K, B) => {
  let seed = 1, D = null, F = null, DC = null, dKey = "", lay = null;
  const Y0 = 0.12, NB = 130, NN = 127, T3 = X.T, fname = (j) => AT.F[F.fs[j]][1], RISK = (p) => mixc("#22c55e", "#ef4444", p);
  // 3D: тавцан дээр хэвтээ шийдвэрийн мод (үндэс ард, навч урд; навчны өнгө — эрсдэл), шалгалтын ажилтнууд навч руугаа өнхөрнө (улаан — гарсан, цэнхэр — үлдсэн); ард нь самбар
  K.put(K.plate(16, 7.2, "#d5dce6"));
  const node = K.inst(K.boxGeo(), NN, { r: 0.5 }), edge = K.inst(K.rodGeo(), NN, { r: 0.6 }), ball = K.inst(K.ballGeo(), NB, { r: 0.4 });
  for (let i = 0; i < NN; i++) edge.color(i, "#64748b");
  const lbl = [0, 1, 2].map(() => { const m = K.text("—", { h: 0.24, size: 48, color: "#0f172a", bg: "#ffffff" }); m.visible = false; K.root.add(m); return m; });
  const dash = B.dash({ w: 15, h: 4.4, at: [0, 0, -3.3], y: 1.05, cols: 4, rows: 2, title: "Ажлаас гарах эрсдэлийн загвар (шалгалтын багц)" });
  const tA = dash.tile(0, 0, 1, 1, null, "Шалгалтын нарийвчлал"), tB = dash.tile(1, 0, 1, 1, null, "AUC"), tC = dash.tile(2, 0, 2, 1, null, "График");
  const tD = dash.tile(0, 1, 1, 1, null, "Төөрөгдлийн матриц"), tE = dash.tile(1, 1, 2, 1, null, "Хамгийн эрсдэлтэй навчнууд"), tF = dash.tile(3, 1, 1, 1, null, "Цалингийн зөрүү (эмэгтэй)");
  function layout() { // навчийг зүүнээс баруун тийш, гүнийг ардаас урагш
    const T = F.T, L = [], md = Math.max(1, ...[0].concat(T.rules().map((r) => r.path.length))), nl = Math.max(1, T.leaves), out = [];
    let k = 0; const walk = (q, d) => { const o = { q, d, i: out.length }; out.push(o); if (q.l) { o.a = walk(q.l, d + 1); o.b = walk(q.r, d + 1); o.x = (o.a.x + o.b.x) / 2; }
      else { o.x = -6.8 + 13.6 * (k++ + 0.5) / nl; L.push(o); } o.z = -1.8 + d * 3.4 / md; return o; };
    walk(T.root, 0); return { all: out, leaves: L, md };
  }
  function scene(anim) {
    lay = layout(); const A = lay.all;
    let ne = 0;
    for (let i = 0; i < NN; i++) { const o = A[i]; if (!o) { node.hide(i); continue; } const leaf = !o.q.l, p = o.q.dist?.[1] ?? 0;
      node.set(i, o.x, Y0, o.z, leaf ? 0.42 : 0.36, leaf ? 0.3 : 0.2, 0.3); node.color(i, leaf ? RISK(clamp(p * 1.6, 0, 1)) : "#475569");
      if (o.a) for (const c of [o.a, o.b]) edge.seg(ne++, [o.x, Y0 + 0.1, o.z], [c.x, Y0 + 0.1, c.z], 0.025); }
    for (let i = ne; i < NN; i++) edge.hide(i);
    lbl.forEach((m, j) => { const o = j === 0 ? A[0] : j === 1 ? A[0].a : A[0].b; if (!o || !o.q.l) { m.visible = false; return; }
      K.setText(m, `${AT.F[F.fs[o.q.f]][1]} ≤ ${nf(o.q.thr, o.q.thr >= 10 ? 0 : 2)}`); m.position.set(o.x, Y0 + 0.62, o.z); m.visible = true; });
    const cnt = new Map(), fin2 = [], st0 = [A[0].x, Y0 + 0.5, A[0].z - 0.2];
    F.Xte.slice(0, NB).forEach((r, k) => { const q = F.leafOf(r), o = lay.leaves.find((l) => l.q === q), c = cnt.get(q) || 0; cnt.set(q, c + 1);
      fin2.push([o.x + ((c % 4) - 1.5) * 0.15, Y0 + 0.07 + 0.14 * Math.floor(c / 12), o.z + 0.32 + (Math.floor(c / 4) % 3) * 0.15]); ball.color(k, F.yte[k] ? "#dc2626" : "#2563eb"); });
    for (let k = fin2.length; k < NB; k++) ball.hide(k);
    const put = (u) => fin2.forEach((p, k) => { const w = clamp(u * 1.7 - (k / NB) * 0.7, 0, 1);
      ball.set(k, st0[0] + (p[0] - st0[0]) * w, st0[1] + (p[1] - st0[1]) * w + 0.6 * Math.sin(Math.PI * w), st0[2] + (p[2] - st0[2]) * w, 0.065); });
    if (anim) K.tween(1.6, put, null, "atb"); else put(1);
  }
  function tiles() {
    const P = atP(X.p), c = F.cf, leak = P.f[9], dr = B.draw;
    tA.set((cx, x, y, w, h) => dr.kpi(cx, x, y, w, h, { n: `${F.te.length} ажилтан`, v: pct(F.acc), d: (F.acc - F.base) * 100, df: `бүгд «үлдэнэ»: ${pct(F.base)}`, light: F.acc - F.base < 0.03 ? "warn" : "ok" }));
    tB.set((cx, x, y, w, h) => dr.kpi(cx, x, y, w, h, { n: leak && F.rc.auc > 0.95 ? "нэвчилт!" : "ROC-ийн доорх талбай", v: nf(F.rc.auc, 3), light: leak && F.rc.auc > 0.95 ? "err" : F.rc.auc > 0.7 ? "ok" : "warn" }));
    if (X.p.view === "profit") tC.set((cx, x, y, w, h) => dr.lines(cx, x, y, w, h, [{ n: "Ашиг, сая ₮", pts: F.curve, c: "#16a34a" }], { s: 18, xr: [0, 1], over: null }), "Ашиг ← босго");
    else tC.set((cx, x, y, w, h) => dr.lines(cx, x, y, w, h, [{ n: "Сургалт", pts: DC.map((r) => [r[0], r[1] * 100]), c: "#2563eb" }, { n: "Шалгалт", pts: DC.map((r) => [r[0], r[2] * 100]), c: "#f97316" }],
      { s: 18, xr: [1, 6] }), "Гүн → нарийвчлал, %");
    tD.set((cx, x, y, w, h) => dr.tablex(cx, x, y, w, h, { cols: ["", "→ гарна", "→ үлдэнэ"], rows: [["Гарсан", nfi(c.tp), nfi(c.fn)], ["Үлдсэн", nfi(c.fp), nfi(c.tn)]] }, { s: 21, cw: [1.1, 1, 1] }));
    const rl = F.T.rules().filter((r) => r.dist).sort((a, b) => b.dist[1] - a.dist[1] || b.n - a.n).slice(0, 3);
    tE.set((cx, x, y, w, h) => { if (!rl.length || !F.fs.length) { tx(cx, "Шинж сонгоогүй — мод нэг навчтай", x, y + 24, { s: 21, c: "#64748b", max: w }); return; }
      rl.forEach((r, i) => { const s = r.path.map(([f, op, t]) => `${AT.F[F.fs[f]][1]} ${op} ${nf(t, t >= 10 ? 0 : 2)}`).join(" ба ") || "бүгд";
        tx(cx, `${pct(r.dist[1], 0)} гарна (n = ${r.n}): ${s}`, x, y + 22 + i * 42, { s: 20, w: i ? 600 : 800, c: i ? "#334155" : "#b91c1c", max: w }); }); });
    tF.set((cx, x, y, w, h) => dr.cols(cx, x, y, w, h, [["Түүхий", D.eq.raw * 100, "#f97316"], ["Тохируулсан", D.eq.adj * 100, "#2563eb"]], { s: 18, vals: true, fmt: (v) => nf(v, 1) + " %" }));
  }
  function chart() {
    if (X.p.view === "profit") { X.chartCfg({ x: "Босго", y: "Ашиг, сая ₮", type: "line", xr: [0, 1], yr: null, lines: [{ x: atP(X.p).thr, n: "Одоогийн босго", c: "#e11d48" }], series: [{ n: "Ашиг", c: "#16a34a" }] });
      X.plotSet(0, F.curve.map(([a, b]) => [a, +b.toFixed(3)])); }
    else { X.chartCfg({ x: "Модны гүн", y: "Нарийвчлал, %", type: "both", xr: [1, 6], yr: null, lines: [{ y: +(F.base * 100).toFixed(2), n: "Бүгд «үлдэнэ»", c: "#e11d48" }],
      series: [{ n: "Сургалт", c: "#2563eb" }, { n: "Шалгалт", c: "#f97316" }] });
      X.plotSet(0, DC.map((r) => [r[0], +(r[1] * 100).toFixed(2)])); X.plotSet(1, DC.map((r) => [r[0], +(r[2] * 100).toFixed(2)])); }
  }
  function verdict() {
    const P = atP(X.p), c = F.cf, w = [], gap = F.accTr - F.acc, top = F.T.rules().filter((r) => r.dist).sort((a, b) => b.dist[1] - a.dist[1] || b.n - a.n)[0];
    if (P.f[9] && F.rc.auc > 0.95) w.push("<b>Анхаар — нэвчилт:</b> «гарах ярилцлагын оноо» ажилтан гарсны ДАРАА л мэдэгддэг тул AUC ≈ 1 нь хуурмаг; таамаглалд ашиглах боломжгүй.");
    if (P.f[7] || P.f[8]) w.push(`<b>Хамгаалагдсан шинж:</b> ${[P.f[7] ? "нас" : "", P.f[8] ? "хүйс" : ""].filter(Boolean).join(", ")}-ийг тогтоон барих шийдвэрийн хувьсагч болговол `
      + "ялгаварлалын эрсдэлтэй (хууль, ёс зүй) — зөвхөн тэгш байдлын шалгалтад ашиглана.");
    if (F.acc - F.base < 0.02) w.push(`Ангилал тэнцвэргүй: бүгдийг «үлдэнэ» гэхэд л ${pct(F.base)} нарийвчлал гарна — precision, recall, AUC-г хар.`);
    let why;
    if (P.f[9] && F.rc.auc > 0.95) why = `модны эхний хуваалт гарах ярилцлагын оноогоор хийгдсэн — үр дүнгээс хойш үүссэн өгөгдөл учир шалгалтад «төгс» харагдана.`;
    else if (gap > 0.05) why = `гүн ${P.depth}, навчны доод хэмжээ ${P.leaf} үед сургалтын нарийвчлал ${pct(F.accTr)} нь шалгалтынхаас ${nf(gap * 100, 1)} нэгжээр их — мод шуугианыг цээжилж (хэт тохиролт) байна.`;
    else if (top && F.fs.length) why = `хамгийн эрсдэлтэй навч «${top.path.map(([f, op, t]) => `${AT.F[F.fs[f]][1]} ${op} ${nf(t, t >= 10 ? 0 : 2)}`).join(" ба ")}» — ${top.n} хүний ${pct(top.dist[1], 0)} нь гарсан`
      + ` (суурь ${pct(D.rate, 0)}): илүү цаг ба дэвшлийн хоцрогдол хамт байхад эрсдэл огцом өснө.`;
    else why = "шинж сонгоогүй тул мод бүх хүнд ижил магадлал өгч байна.";
    return `<b>Шалгалт (${F.te.length} ажилтан):</b> нарийвчлал ${pct(F.acc)} (сургалт ${pct(F.accTr)}), precision ${pct(c.prec)}, recall ${pct(c.rec)}, AUC ${nf(F.rc.auc, 3)}.<br>`
      + `Босго ${nf(P.thr, 2)}: ${c.tp + c.fp} хүнд санал → ашиг ${esc(money(F.prof * 1e6))}; хамгийн их нь босго ${nf(F.best[0], 2)}-д ${esc(money(F.best[1] * 1e6))}.<br>`
      + `Тэгш байдал: эмэгтэйчүүдийн цалин түүхий ${pct(D.eq.raw)}, зэрэглэл ба туршлагаар тохируулсан ${pct(D.eq.adj)} — зөрүүний ихэнх нь зэрэглэлийн бүтцээс.<br>`
      + (w.length ? w.join("<br>") + "<br>" : "") + `<b>Яагаад:</b> ${why}`;
  }
  function calc(anim) {
    const P = atP(X.p); F = atFit(D, P); const k = JSON.stringify([D.used, P.miss, P.leaf, P.f]); if (k !== dKey) { dKey = k; DC = atDepth(F); }
    scene(anim); tiles(); chart(); X.result(verdict());
  }
  function regen(s) { seed = s; D = atData(s); dKey = ""; }
  return {
    title: "Ажлаас гарах эрсдэл: шийдвэрийн мод",
    goal: "400 ажилтны өгөгдлөөс хэн ажлаас гарахыг <b>шийдвэрийн модоор</b> таамаглаж, хэт тохиролт, нэвчилт, тэнцвэргүй ангиллын урхийг таньж, тогтоон барих саналын "
      + "<b>ашигтай босгыг</b> сонгоно; цалингийн тэгш байдлыг шалгана.",
    kit: ["Тавцан дээрх шийдвэрийн мод (навчны өнгө — эрсдэл)", "Навч руугаа өнхрөх 120 шалгалтын ажилтан", "Самбар: нарийвчлал, AUC, төөрөгдлийн матриц, дүрэм, тэгш байдал"],
    theory: "<p><b>Шийдвэрийн мод (CART):</b> зангилаа бүрд Жинигийн бохирдол G = 1 − Σp<sub>k</sub><sup>2</sup>-ийг хамгийн их бууруулах шинж, босгыг сонгоно; гүн ба навчны доод хэмжээ модыг хязгаарлана.</p>"
      + "<p><b>Үнэлгээ:</b> 70 % сургалт / 30 % шалгалт. Precision = TP/(TP + FP), recall = TP/(TP + FN), AUC — ROC муруйн доорх талбай. "
      + "Гарсан ≈ 18 % тул «бүгд үлдэнэ» гэхэд л 82 % нарийвчлал — тэнцвэргүй ангилалд нарийвчлал төөрөгдүүлнэ.</p>"
      + "<p><b>Ашиг(босго)</b> = TP·амжилтын хувь·алдах өртөг − (TP + FP)·саналын өртөг. <b>Нэвчилт:</b> үр дүнгээс хойш мэдэгдэх шинж (гарах ярилцлага) загварт орвол AUC ≈ 1 болно.</p>"
      + "<p><b>Тэгш байдал:</b> ln(цалин) = b₀ + b₁·эмэгтэй + зэрэглэл + ажилласан жил; тохируулсан зөрүү = e<sup>b₁</sup> − 1. Нас, хүйс зэрэг хамгаалагдсан шинжийг шийдвэрт бус, шалгалтад ашиглана.</p>",
    steps: ["Дутуу утгын арга, модны гүн, навчны доод хэмжээг тохируулна.", "Шинжүүдийг асааж унтраагаад шалгалтын нарийвчлал, AUC-г «бүгд үлдэнэ» суурьтай харьцуулна.",
      "Графикийг «Гүн → нарийвчлал» болгож гүн нэмэхэд хэт тохиролт хэрхэн өсөхийг харна.", "«Гарах ярилцлагын оноо»-г асааж нэвчилтийг илрүүлээд унтраана.",
      "Саналын өртөг, амжилт, алдах өртгөөр ашиг–босгыг харж «Ашиг хамгийн их босго» дарна.", "Самбараас хүйсээр цалингийн түүхий ба тохируулсан зөрүүг уншина."],
    params: [{ k: "miss", n: "Дутуу утга", opts: [["med", "Медианаар нөхөх"], ["drop", "Дутуу мөрийг хасах"]], v: "med" },
      { k: "depth", n: "Модны гүн", min: 1, max: 6, step: 1, v: 3 }, { k: "leaf", n: "Навчны доод хэмжээ", u: "хүн", min: 5, max: 40, step: 1, v: 10 },
      ...AT.F.map((f, j) => ({ k: "f_" + f[0], n: `Шинж: ${f[1]}${f[3] ? " (хамгаалагдсан)" : ""}`, bool: true, v: !!AT.DEF[j] })),
      { k: "thr", n: "Шийдвэрийн босго", min: 0.1, max: 0.9, step: 0.05, v: 0.5 }, { k: "cost", n: "Тогтоон барих саналын өртөг", u: "сая ₮", min: 0.5, max: 10, step: 0.5, v: 3 },
      { k: "succ", n: "Саналын амжилтын хувь", u: "%", min: 10, max: 80, step: 5, v: 40 }, { k: "loss", n: "Ажилтан алдах өртөг", u: "сая ₮", min: 5, max: 60, step: 1, v: 25 },
      { k: "view", n: "График", opts: [["depth", "Гүн → нарийвчлал"], ["profit", "Ашиг ← босго"]], v: "depth" }],
    actions: [{ k: "opt", n: "Ашиг хамгийн их босго", icon: "zap", pri: true }, { k: "add", n: "Загварыг хүснэгтэд", icon: "plus" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Модны гүн", y: "Нарийвчлал, %", type: "both", series: [{ n: "Сургалт", c: "#2563eb" }, { n: "Шалгалт", c: "#f97316" }], xr: [1, 6] },
    cols: ["Гүн", "Навчны доод", "Шинж", "Дутуу утга", "Шалгалт, %", "Recall, %", "AUC", "Ашиг, сая₮"],
    view: B.stage(16, 7.2, { h: 5.6 }),
    reset() { regen(seed0()); calc(true); },
    onParam(k) {
      if (k === "view") { tiles(); chart(); X.step(2); return; }
      calc(k === "depth" || k === "leaf" || k === "miss" || k.startsWith("f_"));
      X.step(k === "f_exit" ? 3 : k.startsWith("f_") ? 1 : ["thr", "cost", "succ", "loss"].includes(k) ? 4 : 0);
    },
    onAction(k) {
      if (k === "opt") { X.setParam("thr", F.best[0]); calc(false); X.step(4); X.note(`Босго ${nf(F.best[0], 2)}: ашиг ${money(F.best[1] * 1e6)}`); }
      else if (k === "add") { const P = atP(X.p); X.row([P.depth, P.leaf, F.fs.length, P.miss === "drop" ? "хасах" : "медиан", +(F.acc * 100).toFixed(1), +(F.cf.rec * 100).toFixed(1),
        +F.rc.auc.toFixed(3), +F.prof.toFixed(2)]); X.step(1); }
      else if (k === "new") { regen(seed0()); calc(true); X.step(5); }
    },
    read() {
      const P = atP(X.p);
      return [["Шалгалтын нарийвчлал", pct(F.acc), `суурь ${pct(F.base)}`], ["Сургалтын нарийвчлал", pct(F.accTr)], ["Precision", pct(F.cf.prec)], ["Recall", pct(F.cf.rec)],
        ["AUC", nf(F.rc.auc, 3)], ["Навч / гүн", `${F.T.leaves} / ${P.depth}`], ["Ашиг (босго " + nf(P.thr, 2) + ")", money(F.prof * 1e6)], ["Тохируулсан цалингийн зөрүү", pct(D.eq.adj)]];
    },
    busy: () => false,
    snap: () => ({ seed }),
    load(s) { const q = keep({ seed: 0 }, s), sd = Math.floor(fin(+q.seed)); if (sd >= 1 && sd <= 4294967295 && sd !== seed) { regen(sd); calc(false); } K.settle(); },
  };
};
M.attr.model = { AT, gen: atGen, data: atData, eq: atEq, params: atP, fit: atFit, depth: atDepth };

BIZ.engine("hrm", M);
})();
