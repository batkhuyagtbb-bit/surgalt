/* surgalt.mn — лабораторийн хөдөлгүүр «ibz» (Олон улсын бизнес). Нийтлэг kit: lab-sim-bizk.js (SGBizKit) ← lab-sim-itk.js (SGLabKit).
   Туршилтын гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-bizk.js-ийн толгойд; дүрэм — tools/labdev/plan/spec-00-common.txt.
   global — [Т] 4 компани, 3 бүс, 2 үйлдвэр, ханшийн эрсдэл, 8 улирал
   hedge  — [Ш, Монте-Карло] экспортын хэлцэл: төлбөрийн нөхцөл ба ханшийн хамгаалалт
   entry  — [Ш+С] зах зээлд нэвтрэх хэлбэр: 8 зах зээл, 4 хэлбэр, 300 шокын замнал
   gvc    — [О] үнэ цэнийн сүлжээ: 3 шат × 5 улс, гаалийн тариф, гарал үүслийн дүрэм
   trade  — [Ш] худалдааны самбар: 12 түнш × 8 бүлэг × 10 жил, 5 даалгавар
   Улс, валют бүгд зохиомол («А…З улс», «E-валют», «W-валют»); бүх өгөгдөл seed-ээс (сургалтын зохиомол өгөгдөл). Ханшийг «₮ / 1 валют» гэж тэмдэглэнэ.
   Горим бүр өөрийн «===== нэр =====» хэсэгт: цэвэр загвар + M.<нэр> = (X, K, B) => инстанс; цэвэр загварыг M.<нэр>.model-д хавсаргана (node-оор тест хийхэд). */
(() => {
"use strict";
const KIT = window.SGLabKit, BIZ = window.SGBizKit; if (!KIT || !BIZ) return;
const { clamp, fin, nf, nfi, keep, seed0, esc, tx, C, PAL } = KIT;
const { rx, hash, st, money, pct, sgn, game, mci, bin, thin, TEAM } = BIZ;
const M = {}, TN = ["Та", "Альфа", "Бета", "Гамма"], M6 = (v) => money(v * 1e6), M6s = (v) => money(v * 1e6, ""), HD = "#1e3a8a", SUB = "#64748b", INK = "#0f172a";
const sum = (a) => a.reduce((s, v) => s + v, 0), mean = (a) => (a.length ? sum(a) / a.length : 0);
const P1 = (v) => pct(v, 1), P0 = (v) => pct(v, 0), okSeed = (v) => { const s = Math.floor(fin(+v)); return s >= 1 && s <= 4294967295 ? s : 0; };
// HTML хүснэгт (хажуугийн самбар): бүх текст esc()-ээр
const tr = (n, v, b) => `<tr${b ? ' style="font-weight:800;border-top:1px solid #cbd5e1"' : ""}><td>${esc(n)}</td><td style="text-align:right;white-space:nowrap">${esc(v)}</td></tr>`;
const tb = (cap, rows) => `<table style="width:100%;border-collapse:collapse;margin:6px 0"><caption style="text-align:left;font-weight:800;padding:2px 0">${esc(cap)}</caption>`
  + `${rows.join("")}</table>`;

/* ======================= global — олон улсын компани: 3 бүс, 2 үйлдвэр [Т] =======================
   Бүс: Дотоод (₮), Зүүн (E-валют), Баруун (W-валют). Үйлдвэр: дотоод (50 мянга ₮/нэгж, 8 000 нэгж/улирал), зүүн (80 E/нэгж, 6 000). Баруунд үйлдвэр алга —
   хоёр үйлдвэрээс импортлоно. Хуваарилалт: дотоод үйлдвэрийн aD %, зүүн үйлдвэрийн aE % нь Баруун руу, үлдсэн нь өөрийн бүсэд (хувиар тул хүчин чадлаас хэтрэхгүй).
   Захиалгаар үйлдвэрлэнэ: борлуулалт = min(эрэлт, нийлүүлэлт). Баруун дахь борлуулалтыг хоёр үйлдвэрт нийлүүлэлтийн хувиар хуваана.
   Эрэлт: бүсийн багтаамж M₀·1.015^t·(дундаж үнэ / суурь үнэ)^−1; хувь = mci(үнэ / суурь, 1 + маркетинг/10; −3, 0.3) — орон нутгийн үнээр өрсөлдөнө.
   Ханш (₮ / 1 валют): ln S′ = ln S + N(0, 0.04²) + 0.1·(ln S̄ − ln S); S̄_E = 500, S̄_W = 3 000. Хүү: ₮ 10 %, E 4 %, W 6 % (жилийн; энгийн хүү, улиралд /4).
   Forward = S₀·(1 + 0.10/4)/(1 + i/4). Тээвэр: дотоод→Дотоод 3 мянга ₮, дотоод→Баруун 8 мянга ₮, зүүн→Зүүн 6 E, зүүн→Баруун 10 E. Баруун руу импортын тариф
   τ_D, τ_E ∈ 5–15 % (seed) — Баруун дахь борлуулалтын үнээс W-ээр. Тогтмол зардал: дотоод 250 сая ₮, зүүн 400 000 E; маркетинг сая ₮-өөр.
   world, out-д дүн бүрийг ОРОН НУТГИЙН валютаар (₮, E, W) хадгалж, ₮ руу ганц glConv()-д хөрвүүлнэ: хамгаалсан хувь h нь цэвэр E, W урсгалыг forward-оор,
   үлдсэнийг улирлын эцсийн спотоор. Ханшийн нөлөө = хөрвүүлсэн ашиг − улирлын эхний спотоор хөрвүүлсэн ашиг. */
const GL = { N: 8, R: ["Дотоод", "Зүүн", "Баруун"], CU: ["₮", "E", "W"], SB: { E: 500, W: 3000 }, I: { T: 0.1, E: 0.04, W: 0.06 }, M0: [14000, 12000, 10000], PR: [120000, 240, 45],
  CD: 50000, KD: 8000, CE: 80, KE: 6000, TR: { DD: 3000, DW: 8000, EE: 6, EW: 10 }, FD: 250e6, FE: 400000, P0: { pT: 120, pE: 240, pW: 45, aD: 30, aE: 50, mT: 30, mE: 30, mW: 30, hedge: 0 } };
const glFix = (d) => {
  const f = (k, a, b, s) => clamp(Math.round(fin(+d?.[k], GL.P0[k]) / s) * s, a, b);
  return { pT: f("pT", 80, 160, 5), pE: f("pE", 160, 320, 10), pW: f("pW", 30, 60, 1), aD: f("aD", 0, 100, 5), aE: f("aE", 0, 100, 5), mT: f("mT", 0, 100, 5), mE: f("mE", 0, 100, 5),
    mW: f("mW", 0, 100, 5), hedge: f("hedge", 0, 100, 25) };
};
const glFwd = (S) => ({ E: S.E * (1 + GL.I.T / 4) / (1 + GL.I.E / 4), W: S.W * (1 + GL.I.T / 4) / (1 + GL.I.W / 4) });
// НЭГ хөрвүүлэлт: n = {T, E, W} орон нутгийн цэвэр урсгал → ₮ (сая); h = хамгаалсан хувь 0…1
function glConv(n, S0, S1, h) {
  const F = glFwd(S0), r = (c) => h * F[c] + (1 - h) * S1[c], pr = n.T + n.E * r("E") + n.W * r("W"), base = n.T + n.E * S0.E + n.W * S0.W;
  return { pr: pr / 1e6, fx: (pr - base) / 1e6, rE: r("E"), rW: r("W") };
}
function glInit(R) {
  const S = { E: GL.SB.E * Math.exp(R.norm(0, 0.05)), W: GL.SB.W * Math.exp(R.norm(0, 0.05)) };
  return { S, Sh: [[S.E, S.W]], tau: { D: 0.05 + 0.01 * R.int(0, 10), E: 0.05 + 0.01 * R.int(0, 10) }, last: null, cum: [0, 0, 0, 0] };
}
function glAI(w, t, i, R) {
  const L = w.last, sh = L ? L.sh[i] : [0.25, 0.25, 0.25], j = (v, s) => v * (1 + R.norm(0, s));
  if (i === 1) return { pT: j(115, 0.02), pE: j(230, 0.02), pW: j(43, 0.02), aD: 40, aE: 50, mT: 30, mE: 30, mW: 30, hedge: 100 };
  if (i === 2) return { pT: j(130, 0.02), pE: j(260, 0.02), pW: j(49, 0.02), aD: 30, aE: 60, mT: 55, mE: 50, mW: 50, hedge: 0 };
  const ad = (k, p0) => p0 * (sh[k] < 0.22 ? 0.96 : sh[k] > 0.3 ? 1.04 : 1); // Гамма: хувиа 25 % орчим барина
  return { pT: ad(0, L ? L.p[i][0] / 1000 : 120), pE: ad(1, L ? L.p[i][1] : 240), pW: ad(2, L ? L.p[i][2] : 45), aD: 25, aE: 70, mT: 35, mE: 35, mW: 35, hedge: 50 };
}
function glStep(w, D, t, R) {
  const S0 = w.S, S1 = { E: 0, W: 0 };
  for (const c of ["E", "W"]) S1[c] = Math.exp(Math.log(S0[c]) + R.norm(0, 0.04) + 0.1 * (Math.log(GL.SB[c]) - Math.log(S0[c])));
  const P = D.map((d) => [d.pT * 1000, d.pE, d.pW]), mk = D.map((d) => [d.mT, d.mE, d.mW]), out = [], sh = [[], [], [], []];
  const dem = GL.R.map((_, r) => {
    const pb = mean(P.map((p) => p[r])), Mr = GL.M0[r] * 1.015 ** t * (pb / GL.PR[r]) ** -1, s = mci(P.map((p, i) => [p[r] / GL.PR[r], 1 + mk[i][r] / 10]), [-3, 0.3]);
    s.forEach((v, i) => { sh[i][r] = v; }); return s.map((v) => Mr * v);
  });
  const tot = sum(dem.map((a) => sum(a)));
  D.forEach((d, i) => {
    const supD = GL.KD * (1 - d.aD / 100), supE = GL.KE * (1 - d.aE / 100), wD = GL.KD * d.aD / 100, wE = GL.KE * d.aE / 100, supW = wD + wE;
    const sT = Math.min(dem[0][i], supD), sE = Math.min(dem[1][i], supE), sW = Math.min(dem[2][i], supW), fD = supW > 0 ? sW * wD / supW : 0, fE = sW - fD;
    const n = { T: P[i][0] * sT - GL.CD * (sT + fD) - GL.TR.DD * sT - GL.TR.DW * fD - GL.FD - (d.mT + d.mE + d.mW) * 1e6,
      E: P[i][1] * sE - GL.CE * (sE + fE) - GL.TR.EE * sE - GL.TR.EW * fE - GL.FE, W: P[i][2] * sW * (1 - w.tau.D * fD / Math.max(1e-9, sW) - w.tau.E * fE / Math.max(1e-9, sW)) };
    const tw = sW > 0 ? P[i][2] * (w.tau.D * fD + w.tau.E * fE) : 0, cv = glConv(n, S0, S1, d.hedge / 100), sold = sT + sE + sW;
    out.push({ pr: cv.pr, fx: cv.fx, cum: w.cum[i] + cv.pr, sh: sold / tot, shT: sh[i][0], shE: sh[i][1], shW: sh[i][2], sT, sE, sW, fD, fE, nT: n.T, nE: n.E, nW: n.W, tw,
      lost: dem[0][i] - sT + dem[1][i] - sE + dem[2][i] - sW, util: (sT + fD) / GL.KD, utilE: (sE + fE) / GL.KE, rE: cv.rE, rW: cv.rW });
  });
  const msg = [`Ханш: 1 E = ${nfi(S1.E)} ₮ (${sgn((S1.E / S0.E - 1) * 100, 1)} %), 1 W = ${nfi(S1.W)} ₮ (${sgn((S1.W / S0.W - 1) * 100, 1)} %)`];
  return { world: { S: S1, Sh: [...w.Sh, [S1.E, S1.W]], tau: w.tau, last: { p: P, sh }, cum: out.map((o) => o.cum) }, out, msg };
}

M.global = (X, K, B) => {
  const G = game({ rounds: GL.N, teams: TN, init: glInit, fix: glFix, ai: glAI, step: glStep });
  const pc = (v) => v * 100;
  const KP = [{ k: "cum", n: "Хуримтлагдсан ашиг", s: "Нийт ашиг", f: M6s, u: "сая ₮" }, { k: "pr", n: "Улирлын ашиг (₮)", s: "Ашиг", f: M6s, u: "сая ₮" },
    { k: "fx", n: "Ханшийн нөлөө", s: "Ханш", f: M6s, u: "сая ₮" }, { k: "sh", n: "Нийт зах зээлийн хувь", s: "Хувь", f: P1, u: "%", cv: pc },
    { k: "shT", n: "Дотоод бүсийн хувь", f: P1, u: "%", cv: pc }, { k: "shE", n: "Зүүн бүсийн хувь", f: P1, u: "%", cv: pc }, { k: "shW", n: "Баруун бүсийн хувь", f: P1, u: "%", cv: pc }];
  const RB = B.round(G, { unit: "улирал", kpis: KP, lead: "cum", show: ["sh", "fx", "pr", "cum"], at: [-3.3, 0, -3.0], w: 8.6, h: 3.6, y: 2.0, title: "Компаниудын самбар",
    row: (i) => { const o = G.hist[i].out[0], d = G.hist[i].dec[0]; return [i + 1, d.pT, d.pE, d.pW, d.aD, d.aE, d.hedge, +(o.sh * 100).toFixed(1), +o.fx.toFixed(1), +o.pr.toFixed(1)]; } });
  // 3D: 3 хийсвэр бүс (B.map), 2 үйлдвэр, урсгалын нум, ханшийн самбар
  const Y0 = 0.12; K.put(K.plate(16, 7.2, "#d5dce6"));
  const MP = B.map({ cells: [{ id: "T", at: [-4.6, 1.4], w: 3.6, d: 2.4, c: "#bfdbfe", h: 0.15, n: "Дотоод" }, { id: "E", at: [4.6, 1.4], w: 3.6, d: 2.4, c: "#fde68a", h: 0.15, n: "Зүүн" },
    { id: "W", at: [0, 2.2], w: 3.6, d: 2.2, c: "#ddd6fe", h: 0.15, n: "Баруун" }] });
  const fD = K.put(B.factory({ c: "#1d4ed8" }), -4.6, Y0, -0.6, 0, 0.6), fE = K.put(B.factory({ c: "#b45309" }), 4.6, Y0, -0.6, 0, 0.6);
  const fxB = K.board({ w: 5, h: 3.4, at: [5.3, 0, -3.0], y: 2.0, title: "Ханш", draw(c, W, H) {
    const w = G.world, S = w.Sh;
    tx(c, "Ханш (₮ / 1 валют)", 22, 34, { s: 30, w: 800, c: HD, max: W * 0.6 }); tx(c, `E ${nfi(w.S.E)} · W ${nfi(w.S.W)}`, W - 22, 36, { s: 30, w: 800, c: INK, a: "right", max: W * 0.4 });
    B.draw.lines(c, 14, 70, W - 28, H - 130, [{ n: "E (S̄ = 500)", pts: S.map((q, i) => [i, q[0] / GL.SB.E * 100]), c: "#b45309", dots: 6 },
      { n: "W (S̄ = 3 000)", pts: S.map((q, i) => [i, q[1] / GL.SB.W * 100]), c: "#7c3aed", dots: 6 }], { xr: [0, GL.N], s: 20, lines: [{ y: 100, c: "#94a3b8" }] });
    tx(c, `Индекс: 100 = дундаж. Тариф Баруун руу: ${P0(w.tau.D)} (дотоод), ${P0(w.tau.E)} (зүүн)`, 22, H - 22, { s: 18, w: 600, c: SUB, max: W - 44 });
  } });
  const kpiOf = () => (KP.find((q) => q.k === X.p.kpi) ? X.p.kpi : "cum"), rankMe = () => G.rank("cum").indexOf(0) + 1;
  function scene() {
    const o = G.out()?.[0], d = G.t ? G.hist[G.t - 1].dec[0] : glFix(X.p);
    [["T", "shT"], ["E", "shE"], ["W", "shW"]].forEach(([id, k], r) => MP.set(id, { h: 0.15 + (o ? o[k] : 0.25) * 2.4, n: `${GL.R[r]} ${o ? P0(o[k]) : "—"}` }));
    MP.clear(); MP.link("T", "W", 0.4 + 2.6 * d.aD / 100, "#1d4ed8"); MP.link("E", "W", 0.4 + 2.6 * d.aE / 100, "#b45309");
    fD.smoke?.(!!o && o.util > 0.05); fE.smoke?.(!!o && o.utilE > 0.05);
  }
  function ui() {
    const p = X.p, w = G.world, F = glFwd(w.S), o = G.out()?.[0];
    let h = `<p style="margin:0 0 4px"><b>${Math.min(G.t + 1, GL.N)}-р улирлын forward ханш:</b> 1 E = ${esc(nf(F.E, 1))} ₮, 1 W = ${esc(nf(F.W, 0))} ₮ (спот ${esc(nfi(w.S.E))} / `
      + `${esc(nfi(w.S.W))}); үнэ ₮-өөр: Дотоод ${esc(money(p.pT * 1000))}, Зүүн ≈ ${esc(money(p.pE * w.S.E))}, Баруун ≈ ${esc(money(p.pW * w.S.W))}.</p>`;
    if (o) h += tb(`${G.t}-р улирал: орон нутгийн валютаар → ₮`, [tr("Дотоод: цэвэр урсгал", money(o.nT)), tr("Зүүн: цэвэр урсгал (үйлдвэр + борлуулалт)", money(o.nE, "E")),
      tr("Баруун: орлого − тариф", money(o.nW, "W")), tr("Баруун руу тариф", money(o.tw, "W")), tr("Хөрвүүлэх ханш E / W", `${nf(o.rE, 1)} / ${nf(o.rW, 0)} ₮`),
      tr("Ханшийн нөлөө", M6(o.fx)), tr("Ашиг (₮)", M6(o.pr), 1), tr("Борлуулалт: Дотоод / Зүүн / Баруун", `${nfi(o.sT)} / ${nfi(o.sE)} / ${nfi(o.sW)}`),
      tr("Хангагдаагүй эрэлт", `${nfi(o.lost)} нэгж`)]);
    K.ui(h);
  }
  function verdict() {
    const me = G.hist.map((q) => q.out[0]), rk = rankMe(), fx = sum(me.map((o) => o.fx)), cum = me[me.length - 1].cum, ld = G.rank("cum")[0];
    // хамгаалалтын хувилбар: үйл ажиллагаа өөрчлөгдөхгүй тул нөлөөг хадгалсан урсгал, ханшаар яг тооцно
    const alt = (h) => sum(G.hist.map((q, t) => { const o = q.out[0], S0 = { E: G.world.Sh[t][0], W: G.world.Sh[t][1] }, S1 = { E: G.world.Sh[t + 1][0], W: G.world.Sh[t + 1][1] };
      return glConv({ T: o.nT, E: o.nE, W: o.nW }, S0, S1, h).pr; }));
    const h0 = alt(0), h1 = alt(1), lost = sum(me.map((o) => o.lost)), nE = sum(me.map((o) => Math.abs(o.nE))) * GL.SB.E / 1e6, nW = sum(me.map((o) => o.nW)) * GL.SB.W / 1e6;
    let why = `ханшийн нөлөө нийт ${M6(fx)}: хамгаалалтгүй бол ашиг ${M6(h0)}, бүрэн хамгаалсан бол ${M6(h1)} байх байсан — forward нь ханшийн савлагааг арилгах ч `
      + `хүүгийн зөрүүгээр (₮ 10 % > E 4 %, W 6 %) ханшийг бага зэрэг өндөр түгжинэ.`;
    if (nE < 0.3 * Math.abs(nW)) why += ` Зүүн бүсийн зардал, орлого хоёулаа E-валютаар тул цэвэр E урсгал бага — байгалийн хамгаалалт.`;
    if (lost > 0.1 * sum(me.map((o) => o.sT + o.sE + o.sW))) why += ` Хуваарилалтаас болж ${nfi(lost)} нэгж эрэлт хангагдаагүй.`;
    return `<b>Тоглоом дууслаа: ${rk}-р байр.</b> Хуримтлагдсан ашиг ${esc(M6(cum))}${rk > 1 ? ` (тэргүүлэгч ${TN[ld]}: ${esc(M6(G.out()[ld].cum))})` : ""}.<br>`
      + `Нийт зах зээлийн хувь (сүүлийн улирал) ${P1(me[me.length - 1].sh)}.<br><b>Яагаад:</b> ${esc(why)}`;
  }
  function draw(now) { scene(); fxB.dirty(); RB.sync(kpiOf()); ui(); X.result(G.done ? verdict() : null); if (now) K.settle(); }
  const D = () => ({ pT: X.p.pT, pE: X.p.pE, pW: X.p.pW, aD: X.p.aD, aE: X.p.aE, mT: X.p.mT, mE: X.p.mE, mW: X.p.mW, hedge: X.p.hedge });
  return {
    title: "Олон улсын компани: 3 бүс, 2 үйлдвэр, ханшийн эрсдэл",
    goal: "Дөрвөн компани гурван бүсэд 8 улирал өрсөлдөнө. Орон нутгийн үнэ, <b>үйлдвэрээс бүс рүү хуваарилалт</b>, маркетинг, <b>forward хамгаалалтаа</b> тохируулж ₮-өөр "
      + "хуримтлагдсан ашгаар тэргүүлнэ.",
    kit: ["3 хийсвэр бүс (өндөр — таны хувь)", "Дотоод, зүүн үйлдвэр", "Баруун руу урсгалын нум", "Компаниудын самбар", "Ханшийн самбар"],
    theory: "<p><b>Ханшийн эрсдэл:</b> орлого, зардал өөр валютаар байвал ₮-өөр ашиг ханшаар савлана. Ханш «₮ / 1 валют»: S өсөх нь гадаад валют чангарах (экспортлогчид ашигтай).</p>"
      + "<p><b>Forward:</b> F = S·(1 + i<sub>₮</sub>·T)/(1 + i<sub>гадаад</sub>·T) — хүүгийн паритет. Хамгаалсан хувь h нь цэвэр урсгалыг F-ээр, үлдсэн нь улирлын эцсийн спотоор "
      + "хөрвүүлнэ. <b>Байгалийн хамгаалалт:</b> тухайн валютаар зардалтай бол цэвэр урсгал (тиймээс эрсдэл) багасна.</p>"
      + "<p><b>Өрсөлдөөн:</b> бүс бүрд хувь ∝ (үнэ / суурь)<sup>−3</sup>·(1 + маркетинг/10)<sup>0.3</sup> — орон нутгийн валютын үнээр. Баруунд үйлдвэр байхгүй тул "
      + "импортын тариф (5–15 %) ба тээвэр төлнө.</p><p><b>Хүчин чадал:</b> борлуулалт = min(эрэлт, нийлүүлэлт); хуваарилалт буруу бол нэг бүсэд эрэлт хангагдахгүй, нөгөөд "
      + "хүчин чадал сул үлдэнэ.</p>",
    steps: ["Гурван бүсийн үнийг орон нутгийн валютаар тогтооно.", "Үйлдвэр бүрээс Баруун руу явуулах хувь, маркетингаа сонгоно.", "Forward хамгаалах хувиа сонгоно.",
      "«Үеийг явуулах» дарж улирлыг тоглуулаад тайлан, ханшийн самбарыг уншина.", "Графикийн үзүүлэлтийг сольж өрсөлдөгчидтэй харьцуулна.", "8 улирлыг дуусгаж дүгнэлтийг уншина."],
    params: [{ k: "pT", n: "Үнэ: Дотоод", u: "мянга ₮", min: 80, max: 160, step: 5, v: 120 }, { k: "pE", n: "Үнэ: Зүүн", u: "E", min: 160, max: 320, step: 10, v: 240 },
      { k: "pW", n: "Үнэ: Баруун", u: "W", min: 30, max: 60, step: 1, v: 45 }, { k: "aD", n: "Дотоод үйлдвэр → Баруун", u: "%", min: 0, max: 100, step: 5, v: 30 },
      { k: "aE", n: "Зүүн үйлдвэр → Баруун", u: "%", min: 0, max: 100, step: 5, v: 50 }, { k: "mT", n: "Маркетинг: Дотоод", u: "сая ₮", min: 0, max: 100, step: 5, v: 30 },
      { k: "mE", n: "Маркетинг: Зүүн", u: "сая ₮", min: 0, max: 100, step: 5, v: 30 }, { k: "mW", n: "Маркетинг: Баруун", u: "сая ₮", min: 0, max: 100, step: 5, v: 30 },
      { k: "hedge", n: "Forward-оор хамгаалах", u: "%", min: 0, max: 100, step: 25, v: 0 }, { k: "kpi", n: "Графикийн үзүүлэлт", opts: KP.map((q) => [q.k, q.n]), v: "cum" }],
    actions: RB.actions,
    chart: { x: "Улирал (1–8)", y: "Хуримтлагдсан ашиг, сая ₮", type: "both", series: TN.map((n, i) => ({ n, c: TEAM[i] })), xr: [1, GL.N] },
    cols: ["Улирал", "Үнэ ₮ (мянга)", "Үнэ E", "Үнэ W", "Дотоод→Б, %", "Зүүн→Б, %", "Хамгаалалт, %", "Хувь, %", "Ханш, сая₮", "Ашиг, сая₮"],
    view: B.stage(16, 7.2, { h: 6 }),
    reset() { G.reset(seed0()); draw(true); },
    onParam(k) { if (k === "kpi") { RB.chart(kpiOf()); X.step(4); } else { X.step(k === "hedge" ? 2 : k[0] === "p" ? 0 : 1); ui(); scene(); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(D())[0]; X.step(3); if (G.done) X.step(5);
        draw(false); X.note(`${G.t}-р улирал: ашиг ${M6(o.pr)} (ханшийн нөлөө ${M6(o.fx)}), байр ${rankMe()}/4`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах улирал алга"); return; } draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    read() {
      const o = G.out()?.[0], w = G.world;
      return [["Улирал", `${G.t} / ${GL.N}`], ["Хуримтлагдсан ашиг", M6(w.cum[0])], ["Сүүлийн улирлын ашиг", o ? M6(o.pr) : "—"], ["Ханшийн нөлөө (сүүлийн)", o ? M6(o.fx) : "—"],
        ["Зах зээлийн хувь", o ? P1(o.sh) : "—"], ["Ханш E / W", `${nfi(w.S.E)} / ${nfi(w.S.W)}`, "₮"], ["Байр", G.t ? `${rankMe()} / 4` : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else RB.chart(kpiOf()); },
  };
};
M.global.model = { GL, fix: glFix, init: glInit, ai: glAI, step: glStep, conv: glConv, fwd: glFwd, teams: TN };

/* ======================= hedge — экспортын хэлцэл: төлбөрийн нөхцөл ба ханшийн хамгаалалт [Ш, Монте-Карло] =======================
   Экспортлогч 1 сая W-валютын авлагатай, T = хоног / 360 (энгийн хүү, ACT/360 хаа сайгүй). Ханш S — «₮ / 1 W-валют».
   F = S·(1 + i_d·T)/(1 + i_f·T). Put-ийн шимтгэл — Гарман–Кольхаген, хорогдуулгыг энгийн хүүгээр: P = K·D_d·Φ(−d₂) − S·D_f·Φ(−d₁), D = 1/(1 + i·T),
   d₁ = (ln(S·D_f/(K·D_d)) + σ²T/2)/(σ√T) (тиймээс put–call паритет F-тэй нийцнэ). 500 замнал: S_T = S·exp((i_d − i_f − σ²/2)·T + σ√T·z).
   Төлбөрийн нөхцөл: урьдчилгаа — 3 % хөнгөлөлттэй мөнгийг t = 0-д спотоор хөрвүүлж i_d-ээр T хүртэл байршуулна (ханш, төлөгдөхгүйн эрсдэлгүй, хамгаалалт хэрэггүй);
   аккредитив — шимтгэл 1.2 %; инкассо — шимтгэл 0.3 %, төлөгдөхгүй 1.5 % (тодорхойлолтод тоо өгөөгүй — сургалтын жишээ); нээлттэй данс — төлөгдөхгүй 4 %.
   Шимтгэлийг t = 0-д спотоор тооцож хүүтэй нь T-д хасна: fee·A·S·(1 + i_d·T); put-ийн шимтгэл мөн адил. Төлөгдөөгүй бол хамгаалалт ХЭВЭЭР: forward-ийн w·A-г
   S_T-ээр худалдаж аваад F-ээр нийлүүлнэ (w·A·(F − S_T)), put-ийн төлбөр A·max(K − S_T, 0). Төлөгдөхгүй үйл явдал замнал бүрд нэг U-гаар (стратеги бүрд ижил — CRN).
   Эргэлтийн хөрөнгийн өртөг = A·S·i_d·T (T-д төлөгдөх нөхцөлүүдэд; урьдчилгаанд 0) — мэдээллийн үзүүлэлт, орлогоос дахин хасахгүй. */
const HG = { A: 1e6, NP: 500, TM: [["pre", "Урьдчилгаа (−3 %)"], ["lc", "Аккредитив (шимтгэл 1.2 %)"], ["col", "Инкассо (0.3 %, төлөгдөхгүй 1.5 %)"], ["open", "Нээлттэй данс (төлөгдөхгүй 4 %)"]],
  FEE: { pre: 0, lc: 0.012, col: 0.003, open: 0 }, PD: { pre: 0, lc: 0, col: 0.015, open: 0.04 }, DISC: 0.03,
  HS: [["none", "Хамгаалахгүй"], ["f50", "Forward 50 %"], ["f100", "Forward 100 %"], ["put", "Put опцион"]], HC: ["#64748b", "#0891b2", "#1d4ed8", "#7c3aed"] };
function hgPrem(S, K, T, id, ifr, sg) {
  const Dd = 1 / (1 + id * T), Df = 1 / (1 + ifr * T), v = sg * Math.sqrt(T), d1 = (Math.log(S * Df / (K * Dd)) + v * v / 2) / v;
  return K * Dd * st.Phi(-(d1 - v)) - S * Df * st.Phi(-d1);
}
const hgPar = (p) => ({ term: HG.FEE[p.term] != null ? p.term : "open", ten: +p.ten === 180 ? 180 : 90, S: clamp(fin(+p.S, 3000), 2500, 3500), id: clamp(fin(+p.id, 12), 8, 16) / 100,
  ifr: clamp(fin(+p.ifr, 4), 2, 6) / 100, sg: clamp(fin(+p.sg, 10), 5, 20) / 100, K: clamp(fin(+p.K, 3000), 2500, 3500) });
// ₮ орлого (T-д) стратеги h, замнал k: sT — S_T, paid — төлөгдсөн эсэх
function hgRev(q, F, prem, h, sT, paid) {
  const A = HG.A, T = q.ten / 360, g = 1 + q.id * T;
  if (q.term === "pre") return (1 - HG.DISC) * A * q.S * g;
  const w = h === "f50" ? 0.5 : h === "f100" ? 1 : 0, put = h === "put";
  let v = (paid ? A * sT : 0) + w * A * (F - sT); // forward: w·A·(F − S_T) төлөгдсөн эсэхээс үл хамаарна
  if (put) v += A * Math.max(q.K - sT, 0) - prem * A * g;
  return v - HG.FEE[q.term] * A * q.S * g;
}
function hgEval(seed, p) {
  const q = hgPar(p), T = q.ten / 360, F = q.S * (1 + q.id * T) / (1 + q.ifr * T), prem = hgPrem(q.S, q.K, T, q.id, q.ifr, q.sg), R = rx(hash(seed, "z")), Rd = rx(hash(seed, "np"));
  const ST = Array.from({ length: HG.NP }, () => q.S * Math.exp((q.id - q.ifr - q.sg * q.sg / 2) * T + q.sg * Math.sqrt(T) * R.g())), PD = Array.from({ length: HG.NP }, () => Rd() < HG.PD[q.term]);
  const V = HG.HS.map(([h]) => ST.map((s, k) => hgRev(q, F, prem, h, s, !PD[k]) / 1e6));
  const S5 = V.map((v) => ({ m: st.mean(v), sd: v.every((x) => Math.abs(x - v[0]) < 1e-9) ? 0 : st.sd(v), q5: st.quant(v, 0.05), min: Math.min(...v) }));
  return { q, T, F, prem, ST, PD, V, S5, wc: q.term === "pre" ? 0 : HG.A * q.S * q.id * T / 1e6, el: HG.PD[q.term] * HG.A * F / 1e6, nd: PD.filter(Boolean).length };
}

M.hedge = (X, K, B) => {
  const S = { seed: seed0() }; let E = null, ek = "", an = 0, ai = 0;
  const hi = () => Math.max(0, HG.HS.findIndex((h) => h[0] === X.p.hedge)), ev = () => { const k = JSON.stringify([S.seed, hgPar(X.p)]); if (k !== ek) { ek = k; E = hgEval(S.seed, X.p); } return E; };
  // 3D: экспортлогч–банк–импортлогч гурвалжин, алхамчилсан урсгал; стратегиудын σ-ийн багана; урсгалын самбар
  const Y0 = 0.12; K.put(K.plate(16, 7.2, "#d5dce6"));
  const NB = B.nodes([{ id: "x", n: "Экспортлогч", at: [-5.2, 1.6], c: "#1d4ed8" }, { id: "b", n: "Банк", at: [0, -0.9], c: "#0f766e" }, { id: "m", n: "Импортлогч", at: [5.2, 1.6], c: "#b45309" }],
    [["x", "b", 1], ["b", "m", 1], ["x", "m", 1]]);
  const sdB = B.bars3d({ n: 4, w: 0.7, d: 0.7, gap: 0.7, h: 1.6, at: [0, Y0, 2.85], colors: HG.HC, vals: true, fmt: (v) => nf(v, 1), lh: 0.3 });
  const FLW = { pre: [["m", "x", "Урьдчилгаа төлбөр (−3 %)", "$"], ["x", "m", "Бараа илгээнэ", "g"], ["x", "m", "Баримт илгээнэ", "d"]],
    lc: [["m", "b", "Импортлогч аккредитив нээлгэнэ", "d"], ["b", "x", "Банк төлбөрийн баталгаа өгнө", "d"], ["x", "m", "Бараа илгээнэ", "g"], ["x", "b", "Баримтаа банкинд өгнө", "d"],
      ["m", "b", "Импортлогч төлж баримтаа авна", "$"], ["b", "x", "Банк экспортлогчид төлнө", "$"]],
    col: [["x", "m", "Бараа илгээнэ", "g"], ["x", "b", "Баримтаа банкаар дамжуулна", "d"], ["m", "b", "Импортлогч төлж баримт авна (эсвэл татгалзана)", "$"], ["b", "x", "Банк шилжүүлнэ", "$"]],
    open: [["x", "m", "Бараа, баримт илгээнэ", "g"], ["m", "x", "Хугацааны эцэст төлнө (эсвэл төлөхгүй)", "$"]] };
  const flow = () => FLW[hgPar(X.p).term];
  const brd = K.board({ w: 10.4, h: 2.6, at: [0, 0, -3.1], y: 2.3, px: 1300, title: "Хэлцлийн урсгал", draw(c, W, H) {
    const e = ev(), f = flow(), a = ai % f.length;
    tx(c, HG.TM.find((t) => t[0] === e.q.term)[1], 22, 34, { s: 28, w: 800, c: HD, max: W * 0.5 - 30 });
    f.forEach((s, i) => tx(c, `${i + 1}. ${s[2]}`, 22, 78 + i * 34, { s: 22, w: i === a ? 800 : 500, c: i === a ? "#b45309" : "#334155", max: W * 0.5 - 30 }));
    B.draw.tablex(c, W * 0.52, 16, W * 0.46, H - 56, { cols: ["Стратеги", "Дундаж", "σ", "5 %"], rows: HG.HS.map(([, n], i) => [n, nf(e.S5[i].m, 0), nf(e.S5[i].sd, 1), nf(e.S5[i].q5, 0)]),
      hl: (r) => (r === hi() ? "#fef9c3" : null) }, { cw: [1.6, 1, 0.8, 1], rh: 40 });
    tx(c, "сая ₮, T-д · сургалтын зохиомол өгөгдөл", W - 16, H - 14, { s: 17, w: 600, c: "#94a3b8", a: "right" });
  } });
  function chart() {
    const e = ev();
    if (X.p.view === "line") {
      const xs = Array.from({ length: 41 }, (_, i) => e.q.S * (0.8 + 0.01 * i));
      X.chartCfg({ x: "Хугацааны эцсийн ханш S_T, ₮ / 1 W", y: "Орлого (төлөгдсөн), сая ₮", type: "line", xr: [xs[0], xs[40]], yr: null, lines: [{ x: e.F, n: "F", c: "#94a3b8" }],
        series: HG.HS.map(([, n], i) => ({ n, c: HG.HC[i] })) });
      HG.HS.forEach(([h], i) => X.plotSet(i, xs.map((s) => [s, hgRev(e.q, e.F, e.prem, h, s, true) / 1e6])));
      return;
    }
    const all = e.V.flat().filter((v, k) => !e.PD[k % HG.NP]), lo = Math.min(...all), hi0 = Math.max(...all), nb = 24, w = Math.max(1e-6, (hi0 - lo) / nb);
    X.chartCfg({ x: "₮ орлого T-д, сая ₮ (бүлгийн төв; төлөгдөөгүй нь эхний бүлэгт)", y: "Замналын тоо (500-аас)", type: "both", xr: null, yr: null, lines: [],
      series: HG.HS.map(([, n], i) => ({ n, c: HG.HC[i] })) });
    e.V.forEach((v, i) => { const c = new Array(nb).fill(0); v.forEach((x) => c[clamp(Math.floor((x - lo) / w), 0, nb - 1)]++); X.plotSet(i, c.map((n, j) => [lo + (j + 0.5) * w, n])); });
  }
  function scene(now) { const e = ev(); sdB.set(e.S5.map((s) => s.sd), ["Үгүй", "F 50", "F 100", "Put"]); if (now) sdB.settle(); }
  function ui() {
    const e = ev(), s = e.S5[hi()];
    K.ui(tb(`Үнэ, хүү (T = ${e.q.ten} хоног)`, [tr("Спот S", `${nfi(e.q.S)} ₮ / 1 W`), tr("Forward F = S·(1 + i_d·T)/(1 + i_f·T)", `${nf(e.F, 1)} ₮ / 1 W`),
      tr(`Put-ийн шимтгэл (K = ${nfi(e.q.K)})`, `${nf(e.prem, 1)} ₮ / 1 W · нийт ${M6(e.prem * HG.A / 1e6)}`), tr("Эргэлтийн хөрөнгийн өртөг = A·S·i_d·T", M6(e.wc)),
      tr("Төлөгдөхгүйн хүлээгдэх алдагдал ≈ p·A·F", M6(e.el))]) + tb(`Сонгосон: ${HG.HS[hi()][1]}`, [tr("Дундаж", M6(s.m)), tr("σ", M6(s.sd)), tr("5 %-ийн квантиль", M6(s.q5)),
      tr("Хамгийн муу", M6(s.min)), tr("Төлөгдөөгүй замнал", `${e.nd} / ${HG.NP}`)]));
  }
  function show(now) { ev(); chart(); scene(now); ui(); brd.dirty(); }
  function why(e) {
    const i = hi(), s = e.S5, b = s.reduce((a, x, j) => (x.q5 > s[a].q5 ? j : a), 0);
    if (e.q.term === "pre") return `урьдчилгаанд мөнгө t = 0-д ирж спотоор хөрвөнө — ханш, төлөгдөхгүйн эрсдэл алга (σ = 0), үнэ нь 3 % хөнгөлөлт ${M6(HG.DISC * HG.A * e.q.S / 1e6)}`;
    let w = `5 %-ийн муу хувилбараар хамгийн сайн нь «${HG.HS[b][1]}» (${M6(s[b].q5)}); forward 100 % σ-г ${M6(s[2].sd)} хүртэл бууруулна`;
    if (HG.PD[e.q.term] > 0) w += ` — гэхдээ ${P1(HG.PD[e.q.term])} магадлалтай төлөгдөхгүй бол forward-ийг ханшаар хаах шаардлага гарч эрсдэл үлдэнэ`;
    if (i === 3) w += `; put нь доод хязгаарыг K = ${nfi(e.q.K)}-д барьж дээшлэх боломжийг үлдээх ч шимтгэл ${M6(e.prem * HG.A * (1 + e.q.id * e.T) / 1e6)}`;
    return w;
  }
  return {
    title: "Экспортын хэлцэл: төлбөрийн нөхцөл ба ханшийн хамгаалалт",
    goal: "1 сая W-валютын экспортын авлагад <b>төлбөрийн нөхцөл</b> ба <b>хамгаалалтын стратеги</b> сонгож, 500 ханшийн замналаар ₮ орлогын дундаж, σ, 5 %-ийн муу хувилбарыг харьцуулна.",
    kit: ["Экспортлогч–банк–импортлогчийн гурвалжин (бараа, баримт, мөнгөний алхам)", "Стратегиудын орлогын σ (сая ₮)", "Хэлцлийн урсгал ба стратегийн хүснэгт"],
    theory: "<p><b>Тэмдэглэгээ:</b> ханш S = ₮ / 1 W-валют; хүү энгийн, T = хоног / 360. <b>Forward</b> F = S·(1 + i<sub>₮</sub>·T)/(1 + i<sub>W</sub>·T) — хүүгийн паритет; "
      + "100 % forward нь орлогыг F·A-д түгжинэ.</p><p><b>Put опцион</b> (W-г K-ээр зарах эрх, Гарман–Кольхаген): P = K·D<sub>₮</sub>·Φ(−d₂) − S·D<sub>W</sub>·Φ(−d₁). "
      + "Доод хязгаар өгөх ба дээшлэх боломжийг үлдээнэ, харин шимтгэл төлнө.</p><p><b>Төлбөрийн нөхцөл:</b> урьдчилгаа — экспортлогчид хамгийн аюулгүй (хөнгөлөлттэй); "
      + "аккредитив — банк баталгаа өгнө (шимтгэл); инкассо — баримтыг банк дамжуулна, импортлогч татгалзаж болно; нээлттэй данс — импортлогчид хамгийн тааламжтай, "
      + "экспортлогчид хамгийн эрсдэлтэй.</p><p><b>Анхаар:</b> төлөгдөөгүй авлагыг forward-оор хамгаалсан бол гэрээгээ ханшаар хаана — хамгаалалт өөрөө эрсдэл болно.</p>",
    steps: ["Төлбөрийн нөхцөл ба хугацааг сонгоно.", "Хамгаалалтын стратегиа сонгож самбарын хүснэгтээс дундаж, σ, 5 %-ийг харьцуулна.",
      "Спот, хүү, σ, strike-ийг өөрчилж forward, put-ийн үнэд хэрхэн нөлөөлөхийг харна.", "График «S_T-ээс хамаарсан орлого»-д стратегиудын төлбөрийн шугамыг харьцуулна.",
      "«Хувилбарыг мөр болгох» дарж хувилбаруудыг хүснэгтэд цуглуулна.", "«Шинэ замнал» дарж өөр 500 замналаар шалгана."],
    params: [{ k: "term", n: "Төлбөрийн нөхцөл", opts: HG.TM, v: "open" }, { k: "hedge", n: "Хамгаалалт", opts: HG.HS, v: "none" },
      { k: "ten", n: "Хугацаа", opts: [[90, "90 хоног"], [180, "180 хоног"]], v: 90 }, { k: "S", n: "Спот S", u: "₮ / 1 W", min: 2500, max: 3500, step: 50, v: 3000 },
      { k: "id", n: "Хүү ₮ (i_d)", u: "%", min: 8, max: 16, step: 0.5, v: 12 }, { k: "ifr", n: "Хүү W (i_f)", u: "%", min: 2, max: 6, step: 0.5, v: 4 },
      { k: "sg", n: "Ханшийн хэлбэлзэл σ", u: "%", min: 5, max: 20, step: 1, v: 10 }, { k: "K", n: "Put-ийн strike K", u: "₮ / 1 W", min: 2500, max: 3500, step: 50, v: 3000 },
      { k: "view", n: "График", opts: [["hist", "Орлогын тархалт (4 стратеги)"], ["line", "S_T-ээс хамаарсан орлого"]], v: "hist" }],
    actions: [{ k: "add", n: "Хувилбарыг мөр болгох", icon: "plus", pri: true }, { k: "new", n: "Шинэ замнал", icon: "shuffle" }],
    chart: { x: "₮ орлого, сая ₮", y: "Замналын тоо", type: "both", series: HG.HS.map(([, n], i) => ({ n, c: HG.HC[i] })) },
    cols: ["Нөхцөл", "Хамгаалалт", "T", "Дундаж, сая₮", "σ, сая₮", "5 %, сая₮", "Хамгийн муу, сая₮"],
    view: B.stage(16, 7.2, { h: 4.2 }),
    reset() { S.seed = seed0(); X.result(null); show(true); },
    onParam(k) { X.step(k === "term" || k === "ten" ? 0 : k === "hedge" ? 1 : k === "view" ? 3 : 2); if (k === "term") ai = 0; show(false); },
    onAction(k) {
      if (k === "new") { S.seed = seed0(); X.step(5); show(false); return; }
      const e = ev(), s = e.S5[hi()]; X.step(4);
      X.row([HG.TM.find((t) => t[0] === e.q.term)[1].split(" (")[0], HG.HS[hi()][1], `${e.q.ten} хоног`, nf(s.m, 1), nf(s.sd, 1), nf(s.q5, 1), nf(s.min, 1)]);
      X.result(`<b>${esc(HG.TM.find((t) => t[0] === e.q.term)[1])}, ${esc(HG.HS[hi()][1])}:</b> дундаж ${esc(M6(s.m))}, σ ${esc(M6(s.sd))}, 5 % ${esc(M6(s.q5))}, `
        + `хамгийн муу ${esc(M6(s.min))}.<br>Forward ${nf(e.F, 1)} ₮ / 1 W, эргэлтийн хөрөнгийн өртөг ${esc(M6(e.wc))}, төлөгдөхгүйн хүлээгдэх алдагдал ${esc(M6(e.el))}.`
        + `<br><b>Яагаад:</b> ${esc(why(e))}.`);
    },
    tick(dt) {
      an += dt; if (an < 1.1) return; an = 0; const f = flow(); ai = (ai + 1) % f.length; const [a, b, , ty] = f[ai];
      NB.g.send([a, b], { c: ty === "$" ? "#16a34a" : ty === "g" ? "#b45309" : "#e2e8f0", shape: ty === "$" ? "ball" : "box", size: ty === "g" ? 0.4 : 0.3 });
      NB.state("x", a === "x" || b === "x" ? "run" : "idle"); NB.state("b", a === "b" || b === "b" ? "run" : "idle"); NB.state("m", a === "m" || b === "m" ? "run" : "idle"); brd.dirty();
    },
    read() {
      const e = ev(), s = e.S5[hi()];
      return [["Forward F", nf(e.F, 1), "₮ / 1 W"], ["₮ орлого: дундаж", M6(s.m)], ["σ", M6(s.sd)], ["5 %-ийн квантиль", M6(s.q5)], ["Хамгийн муу", M6(s.min)],
        ["Эргэлтийн хөрөнгийн өртөг", M6(e.wc)], ["Төлөгдөхгүйн хүлээгдэх алдагдал", M6(e.el)], ["Put-ийн шимтгэл", `${nf(e.prem, 1)} ₮ / 1 W`]];
    },
    busy: () => false,
    snap: () => ({ seed: S.seed }),
    load(s) { keep(S, s); S.seed = okSeed(S.seed) || 1; K.settle(); show(true); },
  };
};
M.hedge.model = { HG, prem: hgPrem, rev: hgRev, eval: hgEval, par: hgPar };

/* ======================= entry — гадаад зах зээлд нэвтрэх хэлбэр [Ш+С] =======================
   8 зохиомол зах зээл (А…З улс; seed-ээс): багтаамж 5–40 тэрбум ₮/жил, өсөлт 2–10 %, 4 зай 0–10 (соёл, захиргаа, газарзүй, эдийн засаг), жилийн шокын магадлал
   2–15 %, импортын тариф 0–20 %. Борлуулалт_t = багтаамж·(1 + g)^t·нэвтрэлт(t)·e^(−0.15·Σw·зай) (сая ₮); нэвтрэлт(t) = p_max·(1 − e^(−t/τ)),
   p_max = 0.05 + 0.10·(1 − e^(−I/400)) (I — хөрөнгө оруулалт, сая ₮). Нийт ашгийн маржин 30 %.
   Хэлбэр: экспорт — ашиг = борлуулалт·(30 % − тариф − 6 % тээвэр), хөрөнгө 0.3·I; лиценз — роялти 5 % (лицензийн эзэмшигч орон нутгийнх тул тариф, тээвэргүй),
   хөрөнгө 50; хамтарсан 50 % — ашгийн 50 % (орон нутагт үйлдвэрлэж 35 % маржин), зайн нөлөө ×0.6, хөрөнгө 0.5·(I + 600); охин компани — бүрэн ашиг (35 %),
   хөрөнгө I + 600. Шок тохиолдсон жилд борлуулалт буурна (экспорт, лиценз −30 %, хамтарсан −50 %, охин −60 %) ба орон нутгийн хөрөнгийн 40 % (хамтарсанд өөрийн
   хувийн) үнэгүйдэнэ; шокийн дараа түвшин жил бүр зөрүүнийхээ талаар сэргэнэ. Замнал бүр эрэлтийн түвшний тодорхойгүй байдалтай
   (логнормаль, cv ≈ 0.3). 6 жил, 12 %-иар хорогдуулна; 6-р жилийн эцэст үлдсэн хөрөнгийн 60 %-ийг буцааж авна. Шокийг 300 замналаар тооцно (хорогдуулгын хүүд
   нэмэгдэл НЭМЭХГҮЙ — эрсдэлийг хоёр давхар тооцохгүй). Шокийн U(0, 1) нь зах зээл, замнал, жилээр тогтмол (хэлбэр, хөрөнгө өөрчлөхөд ижил — CRN). */
const EN = { N: 8, NP: 300, Y: 6, R: 0.12, GM: 0.3, GL: 0.35, TRN: 0.06, ROY: 0.05, SET: 600, DN: ["Соёл", "Захиргаа", "Газарзүй", "Эдийн засаг"],
  MO: [["exp", "Экспорт"], ["lic", "Лиценз"], ["jv", "Хамтарсан (50 %)"], ["sub", "Охин компани"]], TAU: { exp: 2, lic: 1.5, jv: 2, sub: 2.5 },
  SH: { exp: 0.3, lic: 0.3, jv: 0.5, sub: 0.6 }, MC: ["#0891b2", "#16a34a", "#f59e0b", "#7c3aed"] };
EN.NM = ["А", "Б", "В", "Г", "Д", "Е", "Ж", "З"].map((c) => `${c} улс`);
function enMk(seed) {
  const R = rx(hash(seed, "mk"));
  return EN.NM.map((n, j) => ({ n, cap: 500 * R.int(10, 80), g: 0.02 + 0.01 * R.int(0, 8), d: EN.DN.map(() => R.int(0, 10)), ps: 0.02 + 0.01 * R.int(0, 13), tf: 0.01 * R.int(0, 20),
    ...(() => { const Rk = rx(hash(seed, "sh", j)); return { U: Array.from({ length: EN.NP }, () => Array.from({ length: EN.Y }, () => Rk())), Z: Array.from({ length: EN.NP }, () => Rk.g()) }; })() }));
}
const enCap = (mo, I) => (mo === "exp" ? 0.3 * I : mo === "lic" ? 50 : mo === "jv" ? 0.5 * (I + EN.SET) : I + EN.SET);
// нэг зах зээл, хэлбэр: замнал бүрийн NPV ба жилийн мөнгөн урсгал (дундаж, 5 %, 95 % — хуримтлагдсан хорогдуулсан)
function enEval(mk, mo, I, w, full) { // full = false → зөвхөн дундаж, P(<0), нөхөх хугацаа (32 хувилбарын эрэмбэд)
  const cap = enCap(mo, I), loc = mo === "jv" || mo === "sub", sh = mo === "jv" ? 0.5 : 1, ex = (mo === "jv" ? 0.6 : 1) * 0.15 * sum(w.map((v, k) => v * mk.d[k]));
  const DF = Math.exp(-ex), pm = 0.05 + 0.1 * (1 - Math.exp(-I / 400)), mar = mo === "exp" ? EN.GM - mk.tf - EN.TRN : mo === "lic" ? EN.ROY : EN.GL;
  const base = Array.from({ length: EN.Y }, (_, t) => mk.cap * (1 + mk.g) ** (t + 1) * pm * (1 - Math.exp(-(t + 1) / EN.TAU[mo])) * DF), NPV = [], CUM = [], CF = new Array(EN.Y).fill(0);
  for (let k = 0; k < EN.NP; k++) {
    let v = -cap, ast = loc ? cap : 0, lv = 1; const cum = [v], dz = Math.exp(0.3 * mk.Z[k] - 0.045); // замналын эрэлтийн түвшин (логнормаль, cv ≈ 0.3)
    for (let t = 0; t < EN.Y; t++) { const s = mk.U[k][t] < mk.ps; if (s) lv *= 1 - EN.SH[mo]; const cf = base[t] * dz * lv * mar * sh; lv += (1 - lv) * 0.5; if (s && loc) ast *= 0.6;
      CF[t] += cf / EN.NP;
      v += cf / (1 + EN.R) ** (t + 1); if (t === EN.Y - 1) v += 0.6 * ast / (1 + EN.R) ** EN.Y; cum.push(v); }
    NPV.push(v); if (full) CUM.push(cum);
  }
  let pb = 0, acc = -cap; // нөхөх хугацаа (дундаж CF, хорогдуулаагүй); 0 = 6 жилд нөхөгдөхгүй
  for (let t = 0; t < EN.Y && !pb; t++) { const prev = acc; acc += CF[t]; if (acc >= 0 && CF[t] > 0) pb = t + clamp(-prev / CF[t], 0, 1) || 0.01; }
  const band = full ? Array.from({ length: EN.Y + 1 }, (_, t) => { const a = CUM.map((c) => c[t]); return [mean(a), st.quant(a, 0.05), st.quant(a, 0.95)]; }) : null;
  return { npv: mean(NPV), sd: full ? st.sd(NPV) : 0, pneg: NPV.filter((v) => v < 0).length / EN.NP, q5: full ? st.quant(NPV, 0.05) : 0, pb, cap, DF, sales: base[EN.Y - 1], band };
}
const enAll = (M, I, w) => M.map((mk) => EN.MO.map(([mo]) => enEval(mk, mo, I, w)));

M.entry = (X, K, B) => {
  const S = { seed: seed0() }; let MK = enMk(S.seed), sk = S.seed, AL = null, ak = "";
  const w = () => ["w1", "w2", "w3", "w4"].map((k) => clamp(fin(+X.p[k], 0.25), 0, 1)), I = () => clamp(fin(+X.p.inv, 400), 100, 1500);
  const mj = () => clamp(Math.round(fin(+X.p.mkt)), 0, EN.N - 1), mi = () => Math.max(0, EN.MO.findIndex((q) => q[0] === X.p.mode));
  const all = () => { if (sk !== S.seed) { sk = S.seed; MK = enMk(S.seed); } const k = JSON.stringify([S.seed, I(), w()]); if (k !== ak) { ak = k; AL = enAll(MK, I(), w()); } return AL; };
  let ck = "", CE = null; const cur = () => { all(); const k = `${ak}|${mj()}|${mi()}`; if (k !== ck) { ck = k; CE = enEval(MK[mj()], EN.MO[mi()][0], I(), w(), true); } return CE; };
  // 3D: 8 «арал» (өндөр — багтаамж, өнгө — шокын эрсдэл) + эх орон, сонгосон руу нум
  const Y0 = 0.12; K.put(K.plate(16, 7.2, "#bae6fd"));
  const AT = [[-5.6, -1.6], [-1.9, -2.2], [1.9, -2.2], [5.6, -1.6], [-6.2, 1.6], [-2.6, 2.2], [2.6, 2.2], [6.2, 1.6]];
  const MP = B.map({ cells: [{ id: "home", at: [0, 0], w: 2.4, d: 1.6, c: "#1e3a8a", h: 0.3, n: "Эх орон" }, ...AT.map((a, j) => ({ id: "m" + j, at: a, w: 2.2, d: 1.5, c: "#cbd5e1", h: 0.2, n: EN.NM[j] }))] });
  const risk = (p) => { const f = clamp((p - 0.02) / 0.13, 0, 1); return `#${[[34, 239], [197, 68], [94, 68]].map(([a, b]) => Math.round(a + (b - a) * f).toString(16).padStart(2, "0")).join("")}`; };
  function scene() {
    MK.forEach((mk, j) => MP.set("m" + j, { h: 0.15 + mk.cap / 40000 * 1.6, c: risk(mk.ps), n: `${mk.n}${j === mj() ? " ●" : ""}` }));
    MP.clear(); MP.link("home", "m" + mj(), 1.5, EN.MC[mi()]);
  }
  function chart() {
    const A = all(), m = mi();
    if (X.p.view === "path") {
      const b = cur().band; X.chartCfg({ x: "Жил", y: "Хуримтлагдсан хорогдуулсан мөнгөн урсгал, сая ₮", type: "both", xr: [0, EN.Y], yr: null, lines: [{ y: 0, c: "#94a3b8" }],
        series: [{ n: "Дундаж", c: EN.MC[m] }, { n: "5 % (муу)", c: "#dc2626" }, { n: "95 % (сайн)", c: "#16a34a" }] });
      [0, 1, 2].forEach((i) => X.plotSet(i, b.map((q, t) => [t, q[i]]))); return;
    }
    X.chartCfg({ x: `Зах зээл (${EN.MO[m][1]})`, y: "Хүлээгдэх NPV, сая ₮", lines: [{ y: 0, c: "#94a3b8" }] });
    X.bars(A.map((r, j) => [EN.NM[j].split(" ")[0], Math.round(r[m].npv), r[m].npv < 0 ? "#dc2626" : j === mj() ? EN.MC[m] : "#94a3b8"]));
  }
  function ui() {
    const mk = MK[mj()], r = all()[mj()];
    K.ui(tb(`${mk.n} (сургалтын зохиомол өгөгдөл)`, [tr("Багтаамж", M6(mk.cap)), tr("Өсөлт", P0(mk.g)), tr("Зай: соёл / захиргаа / газарзүй / эдийн засаг", mk.d.join(" / ")),
      tr("Шокын магадлал (жилд)", P0(mk.ps)), tr("Импортын тариф", P0(mk.tf))]) + tb("Хэлбэр бүрээр (300 замнал)", EN.MO.map(([, n], i) => tr(n,
      `NPV ${M6s(r[i].npv)} · P(<0) ${P0(r[i].pneg)} · хөрөнгө ${M6s(r[i].cap)}`, i === mi()))));
  }
  const pbT = (p) => (p ? `${nf(p, 1)} жил` : "6 жилд нөхөгдөхгүй");
  function show() { all(); scene(); chart(); ui(); }
  const rank = () => all().flatMap((r, j) => r.map((e, i) => ({ j, i, e }))).sort((a, b) => b.e.npv - a.e.npv);
  function why() {
    const e = cur(), mk = MK[mj()], r = all()[mj()], b = r.reduce((a, x, i) => (x.npv > r[a].npv ? i : a), 0), m = EN.MO[mi()][0];
    let s = `зайн коэффициент e^(−0.15·Σw·зай) = ${nf(e.DF, 2)}`;
    if (m === "exp" && mk.tf + EN.TRN > 0.15) s += `; тариф ${P0(mk.tf)} + тээвэр 6 % маржины ихэнхийг идэж байна`;
    if (m === "sub" && e.pneg > 0.2) s += `; охин компани шокт бүрэн өртөж (${P0(mk.ps)}/жил) хөрөнгө нь ${P0(e.pneg)} магадлалтай нөхөгдөхгүй`;
    if (m === "jv") s += `; орон нутгийн түнш зайн нөлөөг ×0.6 болгосон ч ашгийн тал нь түншид`;
    return `${s}. Энэ зах зээлд хамгийн өндөр хүлээгдэх NPV — ${EN.MO[b][1]} (${M6(r[b].npv)})`;
  }
  const I4 = (k, n, v) => ({ k, n, min: 0, max: 1, step: 0.25, v, fmt: (x) => nf(x, 2) });
  return {
    title: "Гадаад зах зээлд нэвтрэх: хэлбэр, зай, эрсдэл",
    goal: "8 зохиомол зах зээлээс сонгож <b>экспорт, лиценз, хамтарсан, охин компани</b> хэлбэрийн 6 жилийн хүлээгдэх NPV, алдагдал хүлээх магадлал, нөхөх хугацааг 300 шокын замналаар "
      + "харьцуулна.",
    kit: ["8 «арал» (өндөр — багтаамж, өнгө — шокын эрсдэл: ногоон → улаан)", "Эх орноос сонгосон зах зээл рүү нум", "8 зах зээлийн хүлээгдэх NPV-ийн график"],
    theory: "<p><b>Зай (CAGE):</b> соёл, захиргаа, газарзүй, эдийн засгийн зай борлуулалтыг e<sup>−0.15·Σw·зай</sup> дахин бууруулна; жин w нь бүтээгдэхүүнд аль зай хэр чухлыг илэрхийлнэ.</p>"
      + "<p><b>Хэлбэр:</b> экспорт — хөрөнгө бага ч тариф, тээвэр төлнө; лиценз — эрсдэл, хөрөнгө хамгийн бага, орлого роялти 5 %; хамтарсан — түнш зайг багасгаж хөрөнгө, "
      + "ашгаа хуваана; охин компани — бүрэн хяналт, бүрэн ашиг, их хөрөнгө, шокт бүрэн өртөнө.</p><p><b>NPV</b> = −хөрөнгө + Σ CF<sub>t</sub>/1.12<sup>t</sup> + үлдэгдэл. "
      + "Эрсдэлийг шокийн замналаар (300) тооцсон тул хорогдуулгын хүүд эрсдэлийн нэмэгдэл НЭМЭХГҮЙ — эс бөгөөс хоёр давхар тооцно. P(NPV < 0) ба 5 %-ийн замнал сүүлийг харуулна.</p>",
    steps: ["Зах зээлээ сонгож багтаамж, зай, эрсдэлийг уншина.", "Бүтээгдэхүүндээ тохирох зайн жинг тохируулна.", "Нэвтрэх хэлбэр ба хөрөнгө оруулалтаа сонгоно.",
      "«Хувилбарыг мөр болгох» дарж хүлээгдэх NPV, P(NPV < 0), нөхөх хугацааг хүснэгтэд цуглуулна.", "График «Замнал»-д мөнгөн урсгалын тархалтыг харна.",
      "«Шилдэг хувилбар» дарж 32 хувилбарын эрэмбийг харна."],
    params: [{ k: "mkt", n: "Зах зээл", opts: EN.NM.map((n, j) => [j, n]), v: 0 }, { k: "mode", n: "Нэвтрэх хэлбэр", opts: EN.MO, v: "exp" },
      { k: "inv", n: "Хөрөнгө оруулалт I", u: "сая ₮", min: 100, max: 1500, step: 50, v: 400 }, I4("w1", "Жин: соёлын зай", 0.25), I4("w2", "Жин: захиргааны зай", 0.25),
      I4("w3", "Жин: газарзүйн зай", 0.25), I4("w4", "Жин: эдийн засгийн зай", 0.25), { k: "view", n: "График", opts: [["npv", "8 зах зээлийн NPV"], ["path", "Замнал (сонгосон)"]], v: "npv" }],
    actions: [{ k: "add", n: "Хувилбарыг мөр болгох", icon: "plus", pri: true }, { k: "best", n: "Шилдэг хувилбар", icon: "zap" }, { k: "new", n: "Шинэ зах зээлүүд", icon: "shuffle" }],
    chart: { x: "Зах зээл", y: "Хүлээгдэх NPV, сая ₮" },
    cols: ["Зах зээл", "Хэлбэр", "I, сая₮", "E[NPV], сая₮", "P(NPV<0)", "Нөхөх хугацаа", "Хөрөнгө, сая₮"],
    view: B.stage(16, 7.2, { h: 2.6 }),
    reset() { S.seed = seed0(); X.result(null); show(); },
    onParam(k) { X.step(k === "mkt" ? 0 : k[0] === "w" ? 1 : k === "view" ? 4 : 2); show(); },
    onAction(k) {
      if (k === "new") { S.seed = seed0(); X.result(null); X.step(0); show(); return; }
      if (k === "best") {
        const r = rank(), top = r.slice(0, 5); X.step(5);
        X.result(`<b>32 хувилбарын эрэмбэ (хүлээгдэх NPV):</b><br>${top.map((q, i) => `${i + 1}. ${esc(EN.NM[q.j])} — ${esc(EN.MO[q.i][1])}: ${esc(M6(q.e.npv))}, P(<0) ${P0(q.e.pneg)}`).join("<br>")}`
          + `<br>Таны сонголт ${r.findIndex((q) => q.j === mj() && q.i === mi()) + 1}-р байрт. <b>Яагаад:</b> ${esc(why())}.`);
        return;
      }
      const e = cur(); X.step(3);
      X.row([EN.NM[mj()], EN.MO[mi()][1], nfi(I()), nf(e.npv, 0), P0(e.pneg), pbT(e.pb), nf(e.cap, 0)]);
      X.result(`<b>${esc(EN.NM[mj()])}, ${esc(EN.MO[mi()][1])}:</b> хүлээгдэх NPV ${esc(M6(e.npv))} (5 % замнал ${esc(M6(e.q5))}), P(NPV < 0) ${P0(e.pneg)}, нөхөх хугацаа ${esc(pbT(e.pb))}.`
        + `<br><b>Яагаад:</b> ${esc(why())}.`);
    },
    read() {
      const e = cur();
      return [["Хүлээгдэх NPV", M6(e.npv)], ["P(NPV < 0)", P0(e.pneg)], ["NPV-ийн 5 %", M6(e.q5)], ["Нөхөх хугацаа", pbT(e.pb)], ["Хөрөнгө", M6(e.cap)],
        ["Зайн коэффициент", nf(e.DF, 2)], ["6-р жилийн борлуулалт", M6(e.sales)]];
    },
    busy: () => false,
    snap: () => ({ seed: S.seed }),
    load(s) { keep(S, s); S.seed = okSeed(S.seed) || 1; K.settle(); show(); },
  };
};
M.entry.model = { EN, mk: enMk, eval: enEval, all: enAll, cap: enCap };

/* ======================= gvc — үнэ цэнийн сүлжээ: 3 шат × 5 улс [О] =======================
   Улс А, Б, В, Г, Д (зохиомол); чөлөөт худалдааны бүс (ЧХБ) = {А, Б, Г}; эцсийн зах зээл — Г улс. Seed-ээс: цалин (мянга ₮/цаг), бүтээмж, цахилгааны CO₂ (кг/кВт·ц),
   газарзүй тогтмол (тайзны нэгж; зай = 0.8 мянган км/нэгж; Д хамгийн алс). Шат i (түүхий эд, эд анги, угсралт): цаг H = 2, 4, 2; материал 25, 8, 4 мянга ₮; жин 3, 2, 1.5 кг; 8, 5, 3 кВт·ц; 3, 5, 4 хоног.
   Шатны өртөг (нэмүү өртөг) = цалин·H/бүтээмж + материал. Тээвэр = жин·зай·2 мянга ₮/(кг·мянган км); хугацаа = зай/0.6 + хил (нэг улс 0, ЧХБ дотор 1, бусад 4 хоног);
   CO₂ = кВт·ц·эрчим + жин·зай·0.06. Гаалийн тариф шатлан өснө: түүхий эд 0 %, эд анги 5 %, эцсийн бүтээгдэхүүн 15 % — импортын CIF үнээс (хуримтлагдсан өртөг + тээвэр);
   хоёулаа ЧХБ-д эсвэл нэг улсад бол 0. FOB = угсралтын улсаас гарах хуримтлагдсан өртөг (тээвэр, эд ангийн тарифыг оруулаад).
   RVC = ЧХБ-ийн улсад хийсэн шатуудын нэмүү өртөг / FOB (НЭГ томьёо); угсралт ЧХБ-д ба RVC ≥ 40 % бол эцсийн тариф 0; Г улсад угсарвал тариф 0.
   Хүргэгдсэн өртөг = FOB + эцсийн тээвэр + эцсийн тариф. Seed бүрд «хямд цалинтай улсыг (В/Д) орхиж бүсэд үлдэх нь ашигтай» байхыг шалгана: зөвхөн үйлдвэрлэлийн
   өртгөөр хамгийн хямд хувилбар хамгийн хямд цалинтай улсыг ашигладаг ч бүх шат нь ЧХБ-д байх хамгийн хямд хүргэгдсэн өртөг тэр улсыг ашигласан аль ч
   хувилбараас бага; эс бөгөөс дараагийн k (≤ 20). */
const GV = { C: ["А", "Б", "В", "Г", "Д"], FTA: [1, 1, 0, 1, 0], MK: 3, ST: ["Түүхий эд", "Эд анги", "Угсралт"], H: [2, 4, 2], MT: [25, 8, 4], W: [3, 2, 1.5], KWH: [8, 5, 3],
  PD: [3, 5, 4], XY: [[-2.6, -1.8], [-1.6, 1.9], [2.0, -1.6], [-5.0, 0.2], [5.8, 1.2]], TF: [0, 0.05, 0.15], RATE: 2, SPD: 0.6, CT: 0.06, RVC: 0.4, KM: 0.8, SC: ["#0f766e", "#7c3aed", "#b45309"],
  OB: [["cost", "Хүргэгдсэн өртөг"], ["time", "Хугацаа"], ["co2", "CO₂"], ["mix", "Жигнэсэн: 0.5·өртөг + 0.25·хугацаа + 0.25·CO₂"]] };
const gvBor = (a, b) => (a === b ? 0 : GV.FTA[a] && GV.FTA[b] ? 1 : 4), gvFree = (a, b) => a === b || (GV.FTA[a] && GV.FTA[b]);
function gvEval(C, s) {
  const d = (a, b) => Math.hypot(C[a].x - C[b].x, C[a].z - C[b].z) * GV.KM, r = { va: [], tr: [], tf: [0, 0], time: 0, co2: 0 };
  let cum = 0, vin = 0;
  for (let i = 0; i < 3; i++) {
    const c = C[s[i]], v = c.w * GV.H[i] / c.p + GV.MT[i]; r.va.push(v); cum += v; if (GV.FTA[s[i]]) vin += v; r.time += GV.PD[i]; r.co2 += GV.KWH[i] * c.g;
    if (i < 2) { const k = d(s[i], s[i + 1]), t = GV.W[i] * k * GV.RATE; r.tr.push(t); cum += t; r.time += k / GV.SPD + gvBor(s[i], s[i + 1]); r.co2 += GV.W[i] * k * GV.CT;
      if (!gvFree(s[i], s[i + 1])) { r.tf[i] = GV.TF[i] * cum; cum += r.tf[i]; } }
  }
  r.fob = cum; r.rvc = vin / cum; const k = d(s[2], GV.MK), t = GV.W[2] * k * GV.RATE; r.tr.push(t); r.time += k / GV.SPD + gvBor(s[2], GV.MK); r.co2 += GV.W[2] * k * GV.CT;
  r.orig = s[2] === GV.MK || (GV.FTA[s[2]] === 1 && r.rvc >= GV.RVC); r.tfF = r.orig ? 0 : GV.TF[2] * (cum + t); r.cost = cum + t + r.tfF; r.tariff = r.tf[0] + r.tf[1] + r.tfF;
  r.prod = sum(r.va); return r;
}
const gvAll = (C) => Array.from({ length: 125 }, (_, q) => { const s = [Math.floor(q / 25), Math.floor(q / 5) % 5, q % 5]; return { s, ...gvEval(C, s) }; });
function gvGen(seed) {
  let out = null;
  for (let k = 0; k < 20; k++) {
    const R = rx(hash(seed, "gv", k)), u = (a, b) => a + (b - a) * R();
    const C = [{ w: u(10, 14), p: u(1.1, 1.3), g: u(0.35, 0.5) }, { w: u(6.5, 9), p: u(0.95, 1.1), g: u(0.6, 0.8) }, { w: u(5, 7), p: u(0.8, 1), g: u(0.7, 0.9) },
      { w: u(12, 17), p: u(1.2, 1.4), g: u(0.25, 0.35) }, { w: u(2, 4), p: u(0.6, 0.8), g: u(0.8, 1) }].map((c, i) => ({ n: GV.C[i] + " улс", ...c, x: GV.XY[i][0], z: GV.XY[i][1] }));
    const A = gvAll(C), ch = C.reduce((a, c, i) => (c.w / c.p < C[a].w / C[a].p ? i : a), 0), byP = A.reduce((a, x) => (x.prod < a.prod ? x : a));
    const mn = (f) => A.filter(f).reduce((a, x) => Math.min(a, x.cost), Infinity), inR = mn((x) => x.s.every((c) => GV.FTA[c])), wCh = mn((x) => x.s.includes(ch));
    out = { C, A, ch, k, inR, wCh, ok: byP.s.includes(ch) && inR < wCh };
    if (out.ok) break;
  }
  return out;
}
function gvObj(A, ob) {
  const mn = (k) => Math.min(...A.map((x) => x[k])), m = { cost: mn("cost"), time: mn("time"), co2: mn("co2") };
  return A.map((x) => (ob === "time" ? x.time : ob === "co2" ? x.co2 : ob === "mix" ? 0.5 * x.cost / m.cost + 0.25 * x.time / m.time + 0.25 * x.co2 / m.co2 : x.cost));
}

M.gvc = (X, K, B) => {
  const S = { seed: seed0(), hist: [], shown: 0 }; let D = gvGen(S.seed), sk = S.seed, ph = 0;
  const gen = () => { if (sk !== S.seed) { sk = S.seed; D = gvGen(S.seed); } return D; }, sel = () => ["s1", "s2", "s3"].map((k) => clamp(Math.round(fin(+X.p[k])), 0, 4));
  const ob = () => (GV.OB.some((q) => q[0] === X.p.obj) ? X.p.obj : "cost"), qi = (s) => s[0] * 25 + s[1] * 5 + s[2];
  const rankOf = (s) => { const V = gvObj(gen().A, ob()), q = qi(s), v = V[q]; return 1 + V.filter((x, i) => x < v - 1e-12 || (Math.abs(x - v) <= 1e-12 && i < q)).length; };
  const bestQ = () => { const V = gvObj(gen().A, ob()); return V.reduce((a, v, i) => (v < V[a] - 1e-12 ? i : a), 0); };
  const cfgN = (s) => s.map((c) => GV.C[c]).join(" → ") + " → Г";
  // 3D: 5 улс (ЧХБ — ногоон), 3 үйлдвэр, шатны урсгал + чингэл; ард нь өртгийн задаргааны самбар
  const Y0 = 0.12; K.put(K.plate(16, 7.2, "#bae6fd"));
  const MP = B.map({ cells: GV.C.map((n, i) => ({ id: "c" + i, at: GV.XY[i], w: 2.4, d: 1.8, c: GV.FTA[i] ? "#bbf7d0" : "#e2e8f0", h: 0.2, n: `${n} улс${i === GV.MK ? " · зах зээл" : ""}` })) });
  const FAC = GV.ST.map((_, i) => K.put(B.factory({ c: GV.SC[i] }), 0, 0, 0, 0, 0.26)), box = K.inst(K.boxGeo(), 3, { r: 0.6 });
  const brd = K.board({ w: 9.6, h: 2.8, at: [0, 0, -3.2], y: 2.4, px: 1300, title: "Өртгийн задаргаа", draw(c, W, H) {
    const r = gvEval(gen().C, sel());
    tx(c, `${cfgN(sel())}: хүргэгдсэн өртөг ${nf(r.cost, 1)} мянга ₮`, 22, 34, { s: 28, w: 800, c: HD, max: W - 44 });
    B.draw.waterfall(c, 14, 60, W - 28, H - 104, [[GV.ST[0], r.va[0]], ["Тээвэр", r.tr[0]], [GV.ST[1], r.va[1]], ["Тээвэр", r.tr[1]], ["Тариф 5 %", r.tf[1]], [GV.ST[2], r.va[2]],
      ["FOB", r.fob, "t"], ["Тээвэр", r.tr[2]], ["Тариф 15 %", r.tfF], ["Хүргэгдсэн", r.cost, "t"]], { s: 18, fmt: (v) => nf(v, 1) });
    tx(c, `RVC ${P0(r.rvc)} ${r.orig ? "— гарал үүсэл хангасан (тариф 0)" : "— 40 %-иас бага эсвэл ЧХБ-ээс гадна"} · мянга ₮/нэгж · сургалтын зохиомол өгөгдөл`, 22, H - 20,
      { s: 18, w: 600, c: SUB, max: W - 44 });
  } });
  const top = (i) => { const c = gen().C[i]; return [c.x, 0.45, c.z]; };
  function scene(now) {
    const C = gen().C, s = sel();
    s.forEach((ci, i) => { const c = C[ci], same = s.filter((x, j) => x === ci && j < i).length; FAC[i].g.position.set(c.x - 0.75 + 0.75 * i, 0.22, c.z - 0.62 + 0.12 * same); });
    MP.clear(); [[s[0], s[1]], [s[1], s[2]], [s[2], GV.MK]].forEach(([a, b], i) => { if (a !== b) MP.link("c" + a, "c" + b, 1.2, GV.SC[i]); });
    if (now) K.settle();
  }
  function moveBoxes() {
    const s = sel(), L = [[s[0], s[1]], [s[1], s[2]], [s[2], GV.MK]];
    L.forEach(([a, b], i) => { if (a === b) { box.set(i, 0, -5, 0, 0.001); return; } const p = top(a), q = top(b), f = (ph + i / 3) % 1;
      box.set(i, p[0] + (q[0] - p[0]) * f, 0.5, p[2] + (q[2] - p[2]) * f, 0.34, 0.26, 0.26); box.color(i, GV.SC[i]); });
  }
  function chart() {
    const A = gen().A, s = sel(), q = qi(s), P = [];
    A.forEach((x, i) => { if (!A.some((y) => y.cost <= x.cost && y.time <= x.time && (y.cost < x.cost || y.time < x.time))) P.push(i); });
    X.chartCfg({ x: "Хүргэгдсэн өртөг, мянга ₮ / нэгж", y: "Хугацаа, хоног", type: "scatter", xr: null, yr: null, lines: [],
      series: [{ n: "125 хувилбар", c: "#94a3b8" }, { n: "Парето хил", c: "#16a34a" }, { n: "Таны сонголт", c: "#e11d48" }] });
    X.plotSet(0, A.map((x) => [x.cost, x.time])); X.plotSet(1, P.map((i) => A[i]).sort((a, b) => a.cost - b.cost).map((x) => [x.cost, x.time])); X.plotSet(2, [[A[q].cost, A[q].time]]);
  }
  function ui() {
    const D2 = gen(), s = sel();
    K.ui(tb("Улсууд (сургалтын зохиомол өгөгдөл)", D2.C.map((c, i) => tr(`${c.n}${GV.FTA[i] ? " · ЧХБ" : ""}${i === GV.MK ? " · зах зээл" : ""}`,
      `цалин ${nf(c.w, 1)} · бүтээмж ${nf(c.p, 2)} · ажлын цагийн өртөг ${nf(c.w / c.p, 1)}`))) + tb("Шат бүрийн нэмүү өртөг (мянга ₮)", GV.ST.map((n, i) => tr(`${n} — ${GV.C[s[i]]} улс`,
      nf(gvEval(D2.C, s).va[i], 1)))));
  }
  function show(now) { gen(); scene(now); moveBoxes(); chart(); ui(); brd.dirty(); }
  function why(s) {
    const D2 = gen(), r = gvEval(D2.C, s), A = D2.A, b = A[bestQ()], ch = D2.ch, alt = A.reduce((a, x) => (x.s.includes(ch) && x.cost < a.cost ? x : a), { cost: Infinity });
    let w = `хамгийн хямд цалинтай ${GV.C[ch]} улсыг ашиглавал хамгийн бага хүргэгдсэн өртөг ${nf(alt.cost, 1)} (${cfgN(alt.s)}), бүх шатаа ЧХБ-д байлгавал ${nf(D2.inR, 1)} мянга ₮`;
    if (!r.orig) w += `; таны сонголтод RVC ${P0(r.rvc)} тул эцсийн 15 %-ийн тариф ${nf(r.tfF, 1)} мянга ₮ нэмэгдсэн`;
    if (r.tf[1] > 0) w += `; эд анги ЧХБ-ийн хилээр гарсан тул 5 %-ийн тариф ${nf(r.tf[1], 1)}`;
    return `${w}. «${GV.OB.find((q) => q[0] === ob())[1]}» зорилгоор оновчтой нь ${cfgN(b.s)}`;
  }
  const opts = GV.C.map((n, i) => [i, `${n} улс${GV.FTA[i] ? " (ЧХБ)" : ""}`]);
  return {
    title: "Үнэ цэнийн сүлжээ: шат, улс, гарал үүслийн дүрэм",
    goal: "Түүхий эд, эд анги, угсралтын шатыг 5 зохиомол улсад байршуулж, <b>хүргэгдсэн өртөг, хугацаа, CO₂</b>-ыг тооцоолж, гарал үүслийн дүрмээр (RVC ≥ 40 %) тарифаас "
      + "чөлөөлөгдөх нь хямд цалингаас илүү ашигтай эсэхийг 125 хувилбараас олно.",
    kit: ["5 улсын газрын зураг (ногоон — чөлөөт худалдааны бүс)", "3 үйлдвэр (шат бүрийн өнгөөр)", "Чингэлгийн урсгал", "Өртгийн задаргааны самбар"],
    theory: "<p><b>Шатны өртөг</b> = цалин·цаг / бүтээмж + материал — хямд цалин бага бүтээмжтэй бол давуу тал багасна.</p><p><b>Тарифын шатлал:</b> түүхий эд 0 %, эд анги 5 %, "
      + "эцсийн бүтээгдэхүүн 15 % — боловсруулалт ихсэх тусам тариф өснө.</p><p><b>Гарал үүслийн дүрэм:</b> RVC = бүсийн доторх нэмүү өртөг / FOB үнэ. Угсралт бүсэд хийгдэж "
      + "RVC ≥ 40 % бол эцсийн бүтээгдэхүүн тарифгүй орно. Тиймээс нэг шатыг хямд улсад шилжүүлэхэд хэмнэлт нь тарифын алдагдлаас бага байж болно.</p>"
      + "<p><b>Парето хил:</b> өртөг ба хугацааны аль нэгийг дордуулахгүйгээр нөгөөг сайжруулах боломжгүй хувилбарууд.</p>",
    steps: ["Шат бүрийн улсыг сонгоно.", "Самбарын задаргаанаас тээвэр, тариф, RVC-г уншина.", "«Хувилбарыг турших» дарж үр дүнг хүснэгтэд нэмнэ.",
      "Зорилгыг (өртөг, хугацаа, CO₂, жигнэсэн) сольж эрэмбэ хэрхэн өөрчлөгдөхийг харна.", "«Оновчтойг харуулах» дарж 125 хувилбарын шилдгийг харна.", "«Шинэ улсууд» дарж дахин."],
    params: [{ k: "s1", n: "Түүхий эд", opts, v: 1 }, { k: "s2", n: "Эд анги", opts, v: 4 }, { k: "s3", n: "Угсралт", opts, v: 0 }, { k: "obj", n: "Зорилго", opts: GV.OB, v: "cost" }],
    actions: [{ k: "try", n: "Хувилбарыг турших", icon: "check", pri: true }, { k: "best", n: "Оновчтойг харуулах", icon: "eye" }, { k: "new", n: "Шинэ улсууд", icon: "shuffle" }],
    chart: { x: "Хүргэгдсэн өртөг, мянга ₮ / нэгж", y: "Хугацаа, хоног", type: "scatter", series: [{ n: "125 хувилбар" }] },
    cols: ["Сүлжээ", "Өртөг, мянга₮", "Тариф", "RVC", "Хоног", "CO₂, кг", "Эрэмбэ"],
    view: B.stage(16, 7.2, { h: 3.4 }),
    reset() { S.seed = seed0(); S.hist = []; S.shown = 0; X.result(null); show(true); },
    onParam(k) { X.step(k === "obj" ? 3 : 0); if (k !== "obj") X.step(1); show(false); },
    onAction(k) {
      if (k === "new") { S.seed = seed0(); S.hist = []; S.shown = 0; X.clearRows(); X.result(null); X.step(5); show(true); return; }
      const s = sel(), r = gvEval(gen().C, s), rk = rankOf(s);
      if (k === "try") { S.hist.push(s); if (S.hist.length > 30) S.hist.shift(); X.step(2);
        X.row([cfgN(s), nf(r.cost, 1), nf(r.tariff, 1), P0(r.rvc), nf(r.time, 1), nf(r.co2, 1), `${rk} / 125`]);
        X.result(`<b>${esc(cfgN(s))}:</b> хүргэгдсэн өртөг ${nf(r.cost, 1)} мянга ₮, тариф ${nf(r.tariff, 1)}, RVC ${P0(r.rvc)}, ${nf(r.time, 1)} хоног, CO₂ ${nf(r.co2, 1)} кг — `
          + `эрэмбэ ${rk} / 125.<br><b>Яагаад:</b> ${esc(why(s))}.`); return; }
      if (!S.hist.length) { X.note("Эхлээд дор хаяж нэг хувилбар туршина уу"); return; }
      S.shown = 1; X.step(4); const V = gvObj(gen().A, ob()), ix = V.map((v, i) => i).sort((a, b) => V[a] - V[b] || a - b).slice(0, 5), A = gen().A;
      X.result(`<b>«${esc(GV.OB.find((q) => q[0] === ob())[1])}» зорилгоор шилдэг 5:</b><br>${ix.map((i, n) => `${n + 1}. ${esc(cfgN(A[i].s))} — ${nf(A[i].cost, 1)} мянга ₮, `
        + `${nf(A[i].time, 1)} хоног, CO₂ ${nf(A[i].co2, 1)}, RVC ${P0(A[i].rvc)}`).join("<br>")}<br>Таны сонголт ${rk}-р байрт. <b>Яагаад:</b> ${esc(why(s))}.`);
    },
    tick(dt) { ph = (ph + dt * 0.25) % 1; moveBoxes(); },
    read() {
      const s = sel(), r = gvEval(gen().C, s), V = gvObj(gen().A, ob()), b = V[bestQ()], v = V[qi(s)];
      return [["Хүргэгдсэн өртөг", nf(r.cost, 1), "мянга ₮"], ["Тариф", nf(r.tariff, 1), "мянга ₮"], ["RVC", `${P0(r.rvc)}${r.orig ? " (тарифгүй)" : ""}`],
        ["Хугацаа", nf(r.time, 1), "хоног"], ["CO₂", nf(r.co2, 1), "кг"], ["Эрэмбэ", `${rankOf(s)} / 125`], ["Оновчтойгоос зөрүү", P1(b > 0 ? v / b - 1 : 0)],
        ["Туршсан", String(S.hist.length)]];
    },
    busy: () => false,
    snap: () => ({ seed: S.seed, hist: S.hist.map((s) => s.slice()), shown: S.shown }),
    load(s) {
      keep(S, s); S.seed = okSeed(S.seed) || 1; S.shown = S.shown ? 1 : 0;
      S.hist = (Array.isArray(S.hist) ? S.hist : []).filter((h) => Array.isArray(h) && h.length === 3).slice(-30).map((h) => h.map((c) => clamp(Math.round(fin(+c)), 0, 4)));
      show(true);
    },
  };
};
M.gvc.model = { GV, gen: gvGen, eval: gvEval, all: gvAll, obj: gvObj };

/* ======================= trade — худалдааны самбар: 12 түнш × 8 бүлэг × 10 жил [Ш] =======================
   «Манай улс» ба 12 зохиомол түнш (А…М улс; сургалтын зохиомол өгөгдөл). Түнш j: ДНБ (логнормаль, жилийн өсөлт 1–6 %), зай 0.8–12 мянган км.
   Урсгал (сая ₮): экспорт X_jkt = 0.6·ДНБ_jt^0.9 / зай_j^1.1·h_k·u_jk·p_kt·e^ε, импорт M_jkt = 0.6·ДНБ_jt^0.9 / зай_j^1.1·a_jk·p_kt·e^ε (ε ~ N(0, 0.1²));
   h — манай давуу тал (эрдэс, мал аж ахуй өндөр; хагас seed-д хүнс эсвэл нэхмэл ч), a_jk — түншийн давуу тал, u_jk — 0 эсвэл эерэг (зарим бүлэгт худалдаа алга). Үнэ p_kt = санамсаргүй алхалт (σ 4 %).
   Суулгасан үзэгдэл (seed бүрд үүсгээд шалгана, болохгүй бол k + 1, ≤ 20): (1) нэг түншээс 5-р жилээс импорт жил бүр +25 % (тэнцэл хамгийн муудна);
   (2) экспортод эрдэс давамгай (HHI өндөр); (3) RCA_k = (X_k/X)/(W_k/W), W — дэлхийн экспортын бүтэц (тогтмол); RCA 0.9–1.1 хооронд бүлэг байвал дахин үүсгэнэ;
   (4) t* жилд эрдсийн үнэ −28 % → худалдааны нөхцөл (экспортын / импортын үнийн индекс, суурь жилийн жингээр) хамгийн их унана; (5) нэг түнш таталцлын загвараас
   ×3 эсвэл ×0.33 хазайна. ln(худалдаа_jt) ~ ln ДНБ_jt + ln зай_j регресс (st.ols) түнш × жилээр; нэг түнш 2 жил хоригтой (худалдаа 0) — ln 0 тул регрессээс хасна;
   түншийн үлдэгдэл = түүний жилүүдийн дундаж. Даалгавар 1, 5-ын хариу — «Түнш», 2 — «Бүлэг», 4 — «Жил», 3 — «Хариу» (RCA > 1 бүлгийн тоо, 10-р жил). */
const TD = { NP: 12, NG: 8, NY: 10, P: ["А", "Б", "В", "Г", "Д", "Е", "Ж", "З", "И", "К", "Л", "М"].map((c) => `${c} улс`),
  G: ["Эрдэс бүтээгдэхүүн", "Мал аж ахуй", "Хүнс", "Нэхмэл", "Машин тоног", "Химийн бүтээгдэхүүн", "Барилгын материал", "Цахилгаан бараа"],
  W: [0.12, 0.05, 0.1, 0.08, 0.25, 0.14, 0.08, 0.18], H: [9, 3, 0.35, 0.35, 0.12, 0.25, 0.3, 0.08],
  T: ["Тэнцэл нь 1-ээс 10-р жилийн хооронд хамгийн их муудсан түншийг ол («Түнш»).", "Экспортын HHI-г тооцож, хамгийн төвлөрсөн бүлгийг ол («Бүлэг»; 10-р жил).",
    "10-р жилд RCA > 1 бүлэг хэд байгааг ол («Хариу»).", "Худалдааны нөхцөл хамгийн их муудсан жилийг ол («Жил»).",
    "ln(худалдаа) ~ ln(ДНБ) + ln(зай) регрессээс хамгийн том үлдэгдэлтэй түншийг ол («Түнш»)."] };
function tdGen(seed) {
  let D = null;
  for (let k = 0; k < 20; k++) {
    const R = rx(hash(seed, "td", k)), P = TD.NP, G = TD.NG, Y = TD.NY;
    const gdp = Array.from({ length: P }, () => R.logn(60, 1)), gr = Array.from({ length: P }, () => 0.01 + 0.05 * R()), dist = Array.from({ length: P }, () => 0.8 + 11.2 * R());
    const H = TD.H.slice(); if (R() < 0.5) H[2 + R.int(0, 1)] = 1.6; // хагас seed-д хүнс эсвэл нэхмэл ч давуу талтай (RCA > 1 бүлгийн тоо 2 эсвэл 3)
    const a = Array.from({ length: P }, () => TD.W.map((w) => w * R.logn(1, 0.4))), u = Array.from({ length: P }, () => H.map((h) => (R() < 0.15 ? 0 : h * R.logn(1, 0.3))));
    const ts = 2 + R.int(1, 7), pr = [TD.G.map(() => 1)]; for (let t = 1; t < Y; t++) pr.push(pr[t - 1].map((p, g) => p * Math.exp(R.norm(0, 0.04)) * (g === 0 && t === ts ? 0.72 : 1)));
    const big = gdp.map((g, j) => [g ** 0.9 / dist[j] ** 1.1, j]).sort((p, q) => q[0] - p[0]).map((q) => q[1]); // импортын өсөлтийг томоохон 4 түншийн нэгд
    const sur = big[R.int(0, 3)], out = (sur + 1 + R.int(0, P - 2)) % P, fo = R() < 0.5 ? 3 : 0.33, emb = [0, 1, 2].map((q) => (out + 1 + q) % P).find((j) => j !== sur);
    const GD = gdp.map((g, j) => Array.from({ length: Y }, (_, t) => g * (1 + gr[j]) ** t)), X = [], Mm = [];
    for (let j = 0; j < P; j++) { X.push([]); Mm.push([]); const f = (j === out ? fo : 1) * 0.6 / dist[j] ** 1.1;
      for (let t = 0; t < Y; t++) { const z = j === emb && (t === 6 || t === 7) ? 0 : 1, gv = GD[j][t] ** 0.9 * f * z, sg = j === sur && t >= 4 ? 1.25 ** (t - 3) : 1;
        X[j].push(u[j].map((h, g) => gv * h * pr[t][g] * Math.exp(R.norm(0, 0.1)))); Mm[j].push(a[j].map((w, g) => gv * w * 8 * pr[t][g] * sg * Math.exp(R.norm(0, 0.1)))); } }
    D = { k, GD, dist, X, M: Mm, pr, ts, sur, out, emb }; Object.assign(D, tdStats(D));
    const s2 = (v, f = (x) => x) => { const o = v.map((x, i) => [f(x), i]).sort((p, q) => q[0] - p[0]); return o; };
    const dB = s2(D.dB, (x) => -x), sh = s2(D.sh[Y - 1]), dT = s2(D.dToT, (x) => -x), rs = s2(D.res, Math.abs);
    D.ok = dB[0][1] === sur && dB[0][0] > 1.15 * dB[1][0] && sh[0][0] > 1.3 * sh[1][0] && D.rca[Y - 1].every((r) => Math.abs(r - 1) > 0.1) && dT[0][1] === ts && dT[0][0] > 1.5 * dT[1][0]
      && rs[0][1] === out && rs[0][0] > 1.3 * rs[1][0];
    if (D.ok) break;
  }
  return D;
}
function tdStats(D) {
  const P = TD.NP, Y = TD.NY, xs = (t) => TD.G.map((_, g) => sum(D.X.map((r) => r[t][g]))), ms = (t) => TD.G.map((_, g) => sum(D.M.map((r) => r[t][g])));
  const B = D.X.map((r, j) => r.map((x, t) => sum(x) - sum(D.M[j][t]))), dB = B.map((b) => b[Y - 1] - b[0]);
  const sh = Array.from({ length: Y }, (_, t) => { const v = xs(t), s = sum(v); return v.map((x) => x / s); }), hhi = sh.map((s) => sum(s.map((x) => x * x)));
  const rca = sh.map((s) => s.map((x, g) => x / TD.W[g])), w0x = sh[0], v0 = ms(0), w0m = v0.map((x) => x / sum(v0));
  const tot = D.pr.map((p) => 100 * sum(p.map((q, g) => q * w0x[g])) / sum(p.map((q, g) => q * w0m[g]))), dToT = tot.map((v, t) => (t ? v - tot[t - 1] : 0));
  const rows = [], yv = [], who = [];
  for (let j = 0; j < P; j++) for (let t = 0; t < Y; t++) { const T = sum(D.X[j][t]) + sum(D.M[j][t]); if (T > 0) { rows.push([Math.log(D.GD[j][t]), Math.log(D.dist[j])]); yv.push(Math.log(T)); who.push(j); } }
  const L = st.ols(rows, yv), res = Array.from({ length: P }, (_, j) => { const r = L.ok ? L.resid.filter((_, i) => who[i] === j) : []; return r.length ? mean(r) : 0; });
  return { B, dB, sh, hhi, rca, tot, dToT, L, res, nObs: yv.length, tx: (t) => sum(xs(t)), tm: (t) => sum(ms(t)) };
}

M.trade = (X, K, B) => {
  const Z5 = () => [0, 0, 0, 0, 0], S = { seed: seed0(), task: 0, ok: Z5(), tries: 0 }; let D = tdGen(S.seed), sk = S.seed;
  const gen = () => { if (sk !== S.seed) { sk = S.seed; D = tdGen(S.seed); } return D; }, yr = () => clamp(Math.round(fin(+X.p.year, 10)), 1, 10) - 1;
  const pj = () => clamp(Math.round(fin(+X.p.partner)), 0, TD.NP - 1), gk = () => clamp(Math.round(fin(+X.p.group)), 0, TD.NG - 1), f0 = (v) => nf(v, 0);
  // 3D: самбар (6 хавтан) + 12 түншийн цагираг (нумын зузаан — сонгосон жилийн худалдаа)
  K.put(K.plate(16, 7.2, "#d5dce6"));
  const RG = TD.P.map((n, j) => { const a = -Math.PI / 2 + (j + 0.5) * 2 * Math.PI / TD.NP; return [6.3 * Math.cos(a), 1.75 + 1.45 * Math.sin(a)]; });
  const MP = B.map({ cells: [{ id: "h", at: [0, 1.75], w: 2, d: 0.9, c: HD, h: 0.35, n: "Манай улс" }, ...RG.map((p, j) => ({ id: "p" + j, at: p, w: 1.5, d: 0.75, c: "#e2e8f0", h: 0.15, n: TD.P[j] }))] });
  const BD = B.dash({ w: 13.4, h: 4.6, at: [0, 0, -2.9], y: 0.9, cols: 3, rows: 2, title: "Худалдааны самбар" });
  const TL = [BD.tile(0, 0, 1, 1, null, "Тэнцэл"), BD.tile(1, 0, 1, 1, null, "Экспортын бүтэц"), BD.tile(2, 0, 1, 1, null, "RCA"), BD.tile(0, 1, 1, 1, null, "Худалдааны нөхцөл"),
    BD.tile(1, 1, 1, 1, null, "Таталцлын загвар"), BD.tile(2, 1, 1, 1, null, "Даалгавар")];
  function tiles() {
    const d = gen(), t = yr(), j = pj(), sh = d.sh[t];
    TL[0].set((c, x, y, w, h) => B.draw.kpi(c, x, y, w, h, { n: `${TD.P[j]}, ${t + 1}-р жил`, v: M6(d.B[j][t]), d: t ? d.B[j][t] - d.B[j][t - 1] : 0, df: `нийт ${M6(d.tx(t) - d.tm(t))}`,
      spark: d.B[j], light: d.B[j][t] < 0 ? "warn" : "ok" }));
    TL[1].set((c, x, y, w, h) => B.draw.cols(c, x, y, w, h, TD.G.map((n, g) => [n.split(" ")[0], sh[g] * 100, g === gk() ? "#e11d48" : PAL[g % PAL.length]]),
      { s: 16, fmt: (v) => nf(v, 0) }), `Экспортын бүтэц, % (HHI ${nf(d.hhi[t], 3)})`);
    TL[2].set((c, x, y, w, h) => B.draw.cols(c, x, y, w, h, TD.G.map((n, g) => [n.split(" ")[0], d.rca[t][g], d.rca[t][g] > 1 ? "#16a34a" : "#94a3b8"]),
      { s: 16, fmt: (v) => nf(v, 1), lines: [{ y: 1, n: "1", c: "#e11d48" }] }), `RCA, ${t + 1}-р жил`);
    TL[3].set((c, x, y, w, h) => B.draw.lines(c, x, y, w, h, [{ n: "Нөхцөл", v: d.tot, c: HD }], { s: 16, xr: [0, 9], yr: null }), "Худалдааны нөхцөл (1-р жил = 100)");
    const pts = []; for (let q = 0; q < TD.NP; q++) { const T = sum(d.X[q][t]) + sum(d.M[q][t]); if (T > 0 && d.L.ok) pts.push([d.L.b[0] + d.L.b[1] * Math.log(d.GD[q][t]) + d.L.b[2] * Math.log(d.dist[q]),
      Math.log(T), q === j ? 1 : 0]); }
    TL[4].set((c, x, y, w, h) => B.draw.scatter(c, x, y, w, h, pts, { s: 16, cc: ["#64748b", "#e11d48"], xl: "загвар", yl: "бодит ln", fit: false }), `Таталцал: R² ${nf(d.L.r2 || 0, 2)}`);
    TL[5].set((c, x, y, w, h) => { tx(c, `${S.task + 1} / 5`, x + 10, y + 26, { s: 26, w: 800, c: HD }); const words = TD.T[S.task].split(" "); let line = "", yy = y + 60;
      for (const wd of words) { if ((line + " " + wd).length > 36) { tx(c, line, x + 10, yy, { s: 18, c: INK, max: w - 20 }); yy += 24; line = wd; } else line = line ? line + " " + wd : wd; }
      tx(c, line, x + 10, yy, { s: 18, c: INK, max: w - 20 }); tx(c, `Зөв: ${sum(S.ok)} · оролдлого ${S.tries}`, x + 10, y + h - 16, { s: 18, c: SUB }); }, "Даалгавар");
  }
  function ring(now) {
    const d = gen(), t = yr(), T = d.X.map((r, j) => sum(r[t]) + sum(d.M[j][t])), mx = Math.max(...T, 1e-9);
    MP.clear(); T.forEach((v, j) => { MP.set("p" + j, { c: d.B[j][t] < 0 ? "#fecaca" : "#bbf7d0", h: j === pj() ? 0.45 : 0.15 });
      if (v > 0) MP.link("h", "p" + j, 0.2 + 2.8 * v / mx, j === pj() ? "#e11d48" : C.info); });
    if (now) K.settle();
  }
  function chart() {
    const d = gen(), t = yr(), j = pj(), v = X.p.view, yrs = (a) => a.map((q, i) => [i + 1, q]);
    if (v === "struct" || v === "rca") {
      X.chartCfg({ x: "Бүлэг", y: v === "rca" ? `RCA, ${t + 1}-р жил` : `Экспортын хувь, % (${t + 1}-р жил)`, lines: v === "rca" ? [{ y: 1, n: "RCA = 1", c: "#e11d48" }] : [] });
      X.bars(TD.G.map((n, g) => [n.split(" ")[0], v === "rca" ? +d.rca[t][g].toFixed(3) : +(d.sh[t][g] * 100).toFixed(2), g === gk() ? "#e11d48" : "#2563eb"])); return;
    }
    X.bars([]);
    if (v === "terms") { X.chartCfg({ x: "Жил", y: "Индекс (1-р жил = 100)", type: "both", xr: [1, 10], yr: null, lines: [{ y: 100, c: "#94a3b8" }], series: [{ n: "Худалдааны нөхцөл", c: HD }] });
      X.plotSet(0, yrs(d.tot)); return; }
    if (v === "gravity") {
      const pts = [], sel = []; for (let q = 0; q < TD.NP; q++) for (let s = 0; s < TD.NY; s++) { const T = sum(d.X[q][s]) + sum(d.M[q][s]); if (!(T > 0) || !d.L.ok) continue;
        const p = [+(d.L.b[0] + d.L.b[1] * Math.log(d.GD[q][s]) + d.L.b[2] * Math.log(d.dist[q])).toFixed(4), +Math.log(T).toFixed(4)]; (q === j ? sel : pts).push(p); }
      X.chartCfg({ x: "Загварын ln(худалдаа)", y: "Бодит ln(худалдаа)", type: "scatter", xr: null, yr: null, lines: [], series: [{ n: "Түнш × жил", c: "#94a3b8" }, { n: TD.P[j], c: "#e11d48" }] });
      X.plotSet(0, pts); X.plotSet(1, sel); return;
    }
    X.chartCfg({ x: "Жил", y: `${TD.P[j]}, сая ₮`, type: "both", xr: [1, 10], yr: null, lines: [{ y: 0, c: "#94a3b8" }],
      series: [{ n: "Экспорт", c: "#16a34a" }, { n: "Импорт", c: "#dc2626" }, { n: "Тэнцэл", c: HD }] });
    X.plotSet(0, yrs(d.X[j].map(sum))); X.plotSet(1, yrs(d.M[j].map(sum))); X.plotSet(2, yrs(d.B[j]));
  }
  function show(now) { gen(); tiles(); ring(now); chart(); BD.dirty(); }
  const truth = () => { const d = gen(), Y = TD.NY - 1, am = (v, f) => v.reduce((a, x, i) => (f(x) > f(v[a]) ? i : a), 0);
    return [am(d.dB, (x) => -x), am(d.sh[Y], (x) => x), d.rca[Y].filter((r) => r > 1).length, am(d.dToT, (x) => -x), am(d.res, Math.abs)]; };
  const given = () => [pj(), gk(), clamp(Math.round(fin(+X.p.ans)), 0, 8), yr(), pj()][S.task];
  function evid() {
    const d = gen(), Y = TD.NY - 1, a = truth()[S.task];
    return [`${TD.P[a]}-ийн тэнцэл ${M6(d.B[a][0])} → ${M6(d.B[a][Y])} (${M6(d.dB[a])}) — 5-р жилээс импорт огцом өссөн`,
      `${TD.G[a]} экспортын ${P0(d.sh[Y][a])}-ийг эзэлж HHI = ${nf(d.hhi[Y], 3)} (0.25-аас их — өндөр төвлөрөл)`,
      `RCA > 1: ${TD.G.filter((_, g) => d.rca[Y][g] > 1).join(", ")} — эдгээрийн экспорт дахь хувь дэлхийн бүтцээс их`,
      `${a + 1}-р жилд нөхцөл ${nf(d.tot[a - 1] || 100, 1)} → ${nf(d.tot[a], 1)}: экспортын гол бүлэг (эрдэс)-ийн үнэ унасан`,
      `${TD.P[a]}-ийн дундаж үлдэгдэл ${sgn(d.res[a], 2)} (e^${nf(d.res[a], 2)} ≈ ${nf(Math.exp(d.res[a]), 1)} дахин); ДНБ, зайгаар таамаглахаас ${d.res[a] > 0 ? "их" : "бага"} худалдаатай — `
        + `тэг урсгалтай ${TD.NP * TD.NY - d.nObs} ажиглалтыг (ln 0) хассан`][S.task];
  }
  return {
    title: "Худалдааны самбар: тэнцэл, бүтэц, RCA, нөхцөл, таталцал",
    goal: "12 зохиомол түнштэй 10 жилийн худалдааны өгөгдлөөс самбар угсарч, <b>5 даалгаврыг</b> (тэнцэл, HHI, RCA, худалдааны нөхцөл, таталцлын үлдэгдэл) тооцоолж шийднэ.",
    kit: ["6 хавтантай худалдааны самбар", "12 түншийн цагираг (нумын зузаан — худалдаа, ногоон/улаан — ашиг/алдагдалтай тэнцэл)"],
    theory: "<p><b>Тэнцэл</b> = экспорт − импорт. <b>HHI</b> = Σ s<sub>k</sub>² (s — бүлгийн хувь): 1/8 = 0.125 бол жигд, 0.25-аас их — төвлөрсөн.</p>"
      + "<p><b>RCA</b> (илэрсэн харьцангуй давуу тал) = (X<sub>k</sub>/X) / (W<sub>k</sub>/W): улсын экспорт дахь бүлгийн хувийг дэлхийн экспорт дахь хувьтай харьцуулна; > 1 — давуу тал.</p>"
      + "<p><b>Худалдааны нөхцөл</b> = экспортын үнийн индекс / импортын үнийн индекс × 100 (суурь жилийн жингээр). Буурвал нэг нэгж экспортоор бага импорт авна.</p>"
      + "<p><b>Таталцлын загвар:</b> ln(худалдаа) = β₀ + β₁·ln ДНБ + β₂·ln зай + ε; β₂ < 0. Тэг урсгалын ln тодорхойгүй тул регрессээс хасна. Том үлдэгдэл — гэрээ, хил, "
      + "соёлын онцлог зэрэг загварт ороогүй хүчин зүйл.</p>",
    steps: ["Даалгаврыг уншаад тохирох харагдацыг сонгоно.", "Жил, түнш, бүлгийг сольж самбар, графикаас тоог уншина.", "Хариугаа (түнш, бүлэг, жил эсвэл «Хариу») сонгоно.",
      "«Шалгах» дарна.", "«Дараагийн» дарж 5 даалгаврыг дуусгана."],
    params: [{ k: "view", n: "Харагдац", opts: [["bal", "Тэнцэл (түншээр)"], ["struct", "Экспортын бүтэц"], ["rca", "RCA"], ["terms", "Худалдааны нөхцөл"], ["gravity", "Таталцал"]], v: "bal" },
      { k: "year", n: "Жил", min: 1, max: 10, step: 1, v: 10 }, { k: "partner", n: "Түнш", opts: TD.P.map((n, j) => [j, n]), v: 0 },
      { k: "group", n: "Бүлэг", opts: TD.G.map((n, g) => [g, n]), v: 0 }, { k: "ans", n: "Хариу (3-р даалгавар: RCA > 1 бүлгийн тоо)", opts: Array.from({ length: 9 }, (_, i) => [i, String(i)]), v: 0 }],
    actions: [{ k: "check", n: "Шалгах", icon: "check", pri: true }, { k: "next", n: "Дараагийн", icon: "play" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Жил", y: "сая ₮", type: "both", xr: [1, 10], series: [{ n: "Экспорт" }] },
    cols: ["Даалгавар", "Хариу", "Зөв эсэх", "Оролдлого"],
    view: B.stage(16, 7.2, { h: 5.2 }),
    reset() { S.seed = seed0(); S.task = 0; S.ok = Z5(); S.tries = 0; X.result(null); show(true); },
    onParam(k) { X.step(k === "view" ? 0 : k === "ans" ? 2 : 1); show(false); },
    onAction(k) {
      if (k === "new") { S.seed = seed0(); S.task = 0; S.ok = Z5(); S.tries = 0; X.result(null); show(true); return; }
      if (k === "next") { S.task = (S.task + 1) % 5; S.tries = 0; X.result(null); X.step(4); show(false); return; }
      S.tries++; const ok = given() === truth()[S.task], g = given(); X.step(3);
      const lab = [TD.P[g], TD.G[g], String(g), `${g + 1}-р жил`, TD.P[g]][S.task]; if (ok) S.ok[S.task] = 1;
      X.row([S.task + 1, lab, ok ? "зөв" : "буруу", S.tries]);
      X.result(ok ? `<b>Зөв.</b> ${esc(evid())}.` : `<b>Буруу (${esc(lab)}).</b> Харагдацыг «${esc(["Тэнцэл", "Экспортын бүтэц", "RCA", "Худалдааны нөхцөл", "Таталцал"][S.task])}» болгож дахин харна уу.`);
      tiles(); BD.dirty();
    },
    read() {
      const d = gen(), t = yr(), j = pj(), g = gk();
      return [["Даалгавар", `${S.task + 1} / 5`], [`Тэнцэл (${TD.P[j]}, ${t + 1}-р жил)`, M6(d.B[j][t])], [`HHI (${t + 1}-р жил)`, nf(d.hhi[t], 3)], [`RCA: ${TD.G[g]}`, nf(d.rca[t][g], 2)],
        ["Худалдааны нөхцөл", nf(d.tot[t], 1)], ["Таталцал R²", nf(d.L.r2 || 0, 2)], ["Зөв", `${sum(S.ok)} / 5`], ["Оролдлого", String(S.tries)]];
    },
    busy: () => false,
    snap: () => ({ seed: S.seed, task: S.task, ok: S.ok.slice(), tries: S.tries }),
    load(s) {
      keep(S, s); S.seed = okSeed(S.seed) || 1; S.task = clamp(Math.round(fin(+S.task)), 0, 4); S.tries = clamp(Math.round(fin(+S.tries)), 0, 999);
      S.ok = Z5().map((_, i) => (Array.isArray(S.ok) && +S.ok[i] ? 1 : 0)); show(true);
    },
  };
};
M.trade.model = { TD, gen: tdGen, stats: tdStats };

BIZ.engine("ibz", M);
})();
