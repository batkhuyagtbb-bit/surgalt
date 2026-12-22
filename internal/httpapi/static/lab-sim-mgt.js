/* surgalt.mn — лабораторийн хөдөлгүүр «mgt» (Менежмент). Нийтлэг kit: lab-sim-bizk.js (SGBizKit) ← lab-sim-itk.js (SGLabKit).
   Туршилтын гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-bizk.js-ийн толгойд; дүрэм — tools/labdev/plan/spec-00-common.txt.
   budget  — [Т] төсөв (үе 0) + 4 улирал: статик ба уян хатан төсөв, 7 зөрүү (таатай = +), MAPE, хүрхрээ
   project — [О+С] 14 ажлын сүлжээ: CPM, PERT + Монте-Карло, шахалт, нөөцийн тэгшитгэл, олсон өртгийн удирдлага (EVM)
   sysdyn  — [С] 104 долоо хоног: чадавхын занга (ажлын нөөц, ядаргаа, чадавх, илрээгүй алдаа), RK4
   game    — [Т] 3 пүүсийн олигополь (Курно), 10 үе: хамгийн сайн хариу, Нэшийн тэнцвэр, HHI
   service — [Т] 8 улирал: үйлчилгээний чанар (M/M/c, 5 хэмжээс), NPS, харилцагч алдах хувь, CLV; «Жишиг» шугамтай
   Бүтэц: горим бүр өөрийн «===== нэр =====» хэсэгт — цэвэр загвар + M.<нэр> = (X, K, B) => инстанс. Цэвэр загварыг M.<нэр>.model-д хавсаргана
   (node-оор тест хийхэд; lab.js үүнийг хэрэглэхгүй). Файлын төгсгөлд BIZ.engine("mgt", M) — нэг л удаа. Өгөгдөл бүгд — сургалтын зохиомол өгөгдөл. */
(() => {
"use strict";
const KIT = window.SGLabKit, BIZ = window.SGBizKit; if (!KIT || !BIZ) return;
const { clamp, fin, nf, nfi, seed0, esc, tx } = KIT, { money, pct, sgn, game, rx, hash, st, sdyn, mmc, TEAM } = BIZ;
const M = {}, M6 = (v) => money(v * 1e6), M6s = (v) => money(v * 1e6, "");
const rstep = (v, a, b, s, d) => clamp(+(Math.round(fin(+v, d) / s) * s).toFixed(4), a, b); // алхмаар бүхэлчилж хүрээнд тайрна
const r1 = (v) => +fin(v).toFixed(1), s1 = (v, d = 1) => nf(fin(v), d); // s1 — хүснэгтийн нүдэнд мөрөөр (lab.js-ийн fmt «2.100» болгодоггүй)
// хүснэгтийн HTML (K.ui-д): мөр бүр [нэр, утга …]; b — тод мөр, c — нүдний өнгө; урт утга (> 14 тэмдэгт) 360 өргөнд мөр шилжинэ
const tbl = (cap, head, rows) => `<table style="width:100%;border-collapse:collapse;margin:4px 0;font-size:.92em">${cap ? `<caption style="text-align:left;font-weight:800;padding:2px 0">${esc(cap)}</caption>` : ""}`
  + (head ? `<tr>${head.map((h, i) => `<th style="text-align:${i ? "right" : "left"}">${esc(h)}</th>`).join("")}</tr>` : "")
  + rows.map((r) => `<tr${r.b ? ' style="font-weight:800;border-top:1px solid #cbd5e1"' : ""}>${r.map((c, i) =>
    `<td style="${i ? "text-align:right" + (String(c).length <= 14 ? ";white-space:nowrap" : "") : ""}${r.c?.[i] ? ";color:" + r.c[i] : ""}">${esc(c)}</td>`).join("")}</tr>`).join("") + "</table>";

/* ======================= budget — төсөв ба зөрүүний шинжилгээ [Т] =======================
   Үе 0 — төсөв батлах (таамаг ба жишиг: борлуулалт, үнэ, материалын норм/үнэ, хөдөлмөрийн норм/тариф, тогтмол зардал; шийдвэр: үнэ, орон тоо).
   Үе 1–4 — улирал: seed-ийн шок (эрэлт ±10 %, материалын зах зээлийн үнэ улиралд +1.5…4 % өснө ±4 %, бүтээмж ±4 %, хэрэглээ ±3 %, тогтмол ±3 %) +
   залруулах шийдвэр (үнэ ±10 %, илүү цаг ≤ 30 % (тариф ×1.5), тогтмол зардал танах ≤ 20 % (дараа улирлуудад бүтээмж 0.6·танасан хувиар буурна,
   хагас нь улирал бүр сэргэнэ), дараа улирлын материалыг одоогийн үнээр урьдчилан авах (хадгалалт +3 %)).
   Эрэлт = D₀·улирлын коэф.·шок·(P / 60)^−2.5; борлуулалт = min(эрэлт, орон тоо·480 цаг·(1 + илүү цаг) / бодит цаг/ш). Мөнгө — сая ₮, үнэ — мянга ₮.
   Зөрүү (таатай = +): хэмжээ (Q_a − Q_b)·CM_b; үнэ (P_a − P_b)·Q_a; мат. үнэ (SP − AP)·AQ; хэрэглээ (SQ − AQ)·SP; тариф (SR − AR)·AH; үр ашиг (SH − AH)·SR;
   тогтмол (төсөв − бодит). Нийлбэр = бодит ашиг − төсөвт ашиг (алгебрын адилтгал; node-оор 1e-6 ✓). Уян хатан төсөв = Q_a·CM_b − тогтмол_b. */
const BG = { N: 4, H: 480, FH: 0.5, OTR: 1.5, EL: -2.5, PREF: 60, SEA: [0.92, 1, 1.1, 0.98], HOLD: 0.03, CCX: 0.6,
  PB: [["qb", "Борлуулалтын төлөвлөгөө", "ш/улирал", 6000, 18000, 500, 12000], ["pb", "Төлөвлөсөн үнэ", "мянга ₮", 40, 90, 1, 60],
    ["mn", "Материалын норм", "кг/ш", 1.5, 3, 0.05, 2], ["mp", "Материалын төлөвлөсөн үнэ", "мянга ₮/кг", 5, 12, 0.1, 8],
    ["lh", "Хөдөлмөрийн норм", "цаг/ш", 2, 4, 0.05, 3], ["lr", "Цагийн тариф", "мянга ₮/цаг", 4, 10, 0.1, 6],
    ["fx", "Тогтмол зардал (орон тооноос бусад)", "сая ₮/улирал", 100, 250, 5, 150], ["hc", "Орон тоо", "хүн", 50, 110, 1, 80]],
  PC: [["dp", "Үнийн залруулга", "%", -10, 10, 1, 0], ["ot", "Илүү цаг (хүчин чадлын)", "%", 0, 30, 1, 0], ["cc", "Тогтмол зардал танах", "%", 0, 20, 1, 0],
    ["fb", "Дараа улирлын материалыг урьдчилан авах", "%", 0, 100, 10, 0]],
  VN: ["Борлуулалтын хэмжээ", "Үнэ", "Материалын үнэ", "Материалын хэрэглээ", "Цагийн тариф", "Хөдөлмөрийн үр ашиг", "Тогтмол зардал"],
  VS: ["Хэмжээ", "Үнэ", "Мат. үнэ", "Хэрэглээ", "Тариф", "Үр ашиг", "Тогтмол"] };
const bgFix = (d) => { const o = {}; for (const [k, , , a, b, s, v] of [...BG.PB, ...BG.PC]) o[k] = rstep(d?.[k], a, b, s, v); return o; };
const bgBud = (b) => { const cm = b.pb - b.mn * b.mp - b.lh * b.lr; return { cm, fb: b.fx + BG.FH * b.hc, pi: b.qb * cm / 1000 - (b.fx + BG.FH * b.hc) }; };
function bgInit(R) {
  const g = () => R.g(), c = (a, lo, hi) => clamp(a, lo, hi);
  const T = { D0: c(12000 * (1 + 0.08 * g()), 10000, 14500), mp0: 8 * c(1 + 0.06 * g(), 0.88, 1.12), dr: 0.015 + 0.025 * R(), mn0: 2 * c(1 + 0.04 * g(), 0.92, 1.08),
    lh0: 3 * c(1 + 0.05 * g(), 0.9, 1.1), lr0: 6 * c(1 + 0.04 * g(), 0.92, 1.08), F0: 150 * c(1 + 0.05 * g(), 0.9, 1.1) };
  // зах зээлийн судалгаа — бодит утгын шуугиантай үнэлгээ (төгс биш)
  const H = { D: T.D0 * (1 + 0.05 * g()), mp: T.mp0 * (1 + 0.04 * g()), dr: Math.max(0, T.dr + 0.006 * g()), mn: T.mn0 * (1 + 0.03 * g()), lh: T.lh0 * (1 + 0.03 * g()),
    lr: T.lr0 * (1 + 0.03 * g()), F: T.F0 * (1 + 0.04 * g()) };
  return { T, H, b: null, fw: { f: 0, p: 0 }, cut: 0, cpa: 0, cpb: 0, ape: 0, n: 0, lost: 0, fav: 0 };
}
const bgZero = () => ({ ph: 0, q: 0, P: 0, dem: 0, Q: 0, lost: 0, AP: 0, AQ: 0, AH: 0, AR: 0, AF: 0, mkt: 0, hu: 0, rev: 0, pa: 0, pb: 0, flex: 0, v: [0, 0, 0, 0, 0, 0, 0], vs: 0,
  cpa: 0, cpb: 0, perf: null, mape: 0, fav: 0, dp: 0, ot: 0, cc: 0, fb: 0 });
function bgStep(w, D, t, R) {
  const d = D[0], msg = [];
  if (t === 0) {
    w.b = { qb: d.qb, pb: d.pb, mn: d.mn, mp: d.mp, lh: d.lh, lr: d.lr, fx: d.fx, hc: d.hc }; const B0 = bgBud(w.b);
    if (d.qb * d.lh > d.hc * BG.H) msg.push(`Төлөвлөгөө хүчин чадлаас (${nfi(d.hc * BG.H / d.lh)} ш) их — илүү цаг шаардагдана`);
    return { world: w, out: [{ ...bgZero(), pb: B0.pi }], msg };
  }
  const T = w.T, b = w.b, gd = R.g(), gm = R.g(), gp = R.g(), gw = R.g(), gf = R.g();
  const P = b.pb * (1 + d.dp / 100), dem = T.D0 * BG.SEA[t - 1] * clamp(1 + 0.1 * gd, 0.75, 1.25) * (P / BG.PREF) ** BG.EL;
  const hu = T.lh0 * clamp(1 + 0.04 * gp, 0.9, 1.1) * (1 + BG.CCX * w.cut), capH = b.hc * BG.H * (1 + d.ot / 100), Q = Math.min(dem, capH / hu), lost = dem - Q;
  const mkt = T.mp0 * (1 + T.dr) ** t * clamp(1 + 0.04 * gm, 0.9, 1.1), AP = w.fw.f * w.fw.p + (1 - w.fw.f) * mkt;
  w.fw = { f: d.fb / 100, p: mkt * (1 + BG.HOLD) }; w.cut = 0.5 * w.cut + d.cc / 100;
  const AQ = Q * T.mn0 * clamp(1 + 0.03 * gw, 0.92, 1.08), AH = Q * hu, reg = Math.min(AH, b.hc * BG.H), LC = (reg + BG.OTR * (AH - reg)) * T.lr0, AR = AH > 0 ? LC / AH : b.lr;
  const B0 = bgBud(b), AF = T.F0 * (1 - d.cc / 100) * clamp(1 + 0.03 * gf, 0.92, 1.08) + BG.FH * b.hc, rev = P * Q / 1000, pa = rev - AQ * AP / 1000 - LC / 1000 - AF;
  const v = [(Q - b.qb) * B0.cm / 1000, (P - b.pb) * Q / 1000, (b.mp - AP) * AQ / 1000, (Q * b.mn - AQ) * b.mp / 1000, (b.lr - AR) * AH / 1000, (Q * b.lh - AH) * b.lr / 1000, B0.fb - AF];
  w.cpa += pa; w.cpb += B0.pi; w.ape += Math.abs(Q - b.qb) / Math.max(1, Q); w.n++; w.lost += lost; w.fav += v.filter((x) => x > 0).length;
  if (lost > 1) msg.push(`Хүчин чадал хүрэлцээгүй: ${nfi(lost)} ш эрэлт алдав`);
  const wi = v.indexOf(Math.min(...v)); if (v[wi] < 0) msg.push(`Хамгийн том таагүй зөрүү — ${BG.VN[wi].toLowerCase()}: ${M6(v[wi])}`);
  return { world: w, out: [{ ph: 1, q: t, P, dem, Q, lost, AP, AQ, AH, AR, AF, mkt, hu, rev, pa, pb: B0.pi, flex: Q * B0.cm / 1000 - B0.fb, v, vs: v.reduce((a, x) => a + x, 0),
    cpa: w.cpa, cpb: w.cpb, perf: w.cpb > 1e-9 ? w.cpa / w.cpb : null, mape: w.ape / w.n, fav: w.fav, dp: d.dp, ot: d.ot, cc: d.cc, fb: d.fb }], msg };
}

M.budget = (X, K, B) => {
  const G = game({ rounds: BG.N + 1, teams: ["Та"], init: bgInit, fix: bgFix, ai: () => ({}), step: bgStep });
  const Y0 = 0.12, TT = 0.83, GR = "#16a34a", RD = "#dc2626", BL = "#2563eb", NV = "#1e3a8a";
  // 3D: хурлын ширээ, 4 оролцогч, ширээн дээрх 9 шаттай 3D хүрхрээ (төсөв → 7 зөрүү → бодит), ард нь самбар
  K.put(K.plate(16, 7.2, "#d5dce6"));
  K.put(K.sculpt("bgtbl", (s) => { s.rbox(10.8, 0.1, 3.1, 0.06, 0, 0.6, 0, "#a47148"); for (const [x, z] of [[-5, -1.3], [5, -1.3], [-5, 1.3], [5, 1.3]]) s.box(0.16, 0.48, 0.16, x, 0, z, "#6b4f3a"); }),
    0, Y0, 0.7);
  [[-6.3, 0.1, Math.PI / 2], [-6.3, 1.3, Math.PI / 2], [6.3, 0.1, -Math.PI / 2], [6.3, 1.3, -Math.PI / 2]]
    .forEach(([x, z, r], i) => K.put(K.person({ c: ["#0f766e", "#7c3aed", "#b45309", "#334155"][i] }), x, Y0, z, r, 0.95));
  const XS = Array.from({ length: 9 }, (_, i) => -4.4 + 1.1 * i), ZB = 0.55, stp = K.inst(K.boxGeo(), 9, { r: 0.5 });
  const lb = ["Төсөв", ...BG.VS, "Бодит"].map((n, i) => { const t = K.text(n, { h: 0.2, size: 48, color: "#1f2937" }); t.rotation.x = -Math.PI / 2; return K.put(t, XS[i], TT + 0.012, ZB + 0.62); });
  const vl = XS.map((x) => K.put(K.text("—", { h: 0.22, size: 48, color: "#0f172a", bg: "#ffffff" }), x, TT + 0.3, ZB));
  const D = B.dash({ w: 11.4, h: 3.5, at: [0, 0, -2.9], y: 2.1, cols: 4, rows: 2, title: "Төсвийн гүйцэтгэлийн самбар", px: 1400 });
  const chOf = () => (["wf", "w1", "w2", "w3", "w4", "pr"].includes(X.p.ch) ? X.p.ch : "wf");
  const qs = () => G.hist.slice(1).map((h) => h.out[0]);
  // хүрхрээний өгөгдөл: «нийт» эсвэл сонгосон улирал (тоглоогүй бол сүүлийнх)
  function wfd() {
    const Q = qs(); if (!Q.length) return null; const k = chOf(), qi = /^w\d$/.test(k) ? Math.min(+k[1], Q.length) - 1 : -1;
    if (qi >= 0) return { lab: `${qi + 1}-р улирал`, pb: Q[qi].pb, v: Q[qi].v, pa: Q[qi].pa };
    return { lab: `${Q.length} улирлын нийт`, pb: Q.reduce((a, o) => a + o.pb, 0), v: BG.VS.map((_, i) => Q.reduce((a, o) => a + o.v[i], 0)), pa: Q.reduce((a, o) => a + o.pa, 0) };
  }
  const o4 = () => G.out()?.[0], live = () => (G.t ? o4() : null);
  D.tile(0, 0, 1, 1, (c, x, y, w, h) => { const o = G.t > 1 ? o4() : null;
    B.draw.kpi(c, x, y, w, h, { n: "Ашгийн гүйцэтгэл", v: o ? pct(o.perf, 0) : "—", light: o?.perf == null ? null : o.perf >= 1 ? "ok" : o.perf >= 0.9 ? "warn" : "err" }); });
  D.tile(1, 0, 1, 1, (c, x, y, w, h) => { const o = G.t > 1 ? o4() : null; B.draw.kpi(c, x, y, w, h, { n: "Таамгийн алдаа (MAPE)", v: o ? pct(o.mape, 1) : "—" }); });
  D.tile(2, 0, 1, 1, (c, x, y, w, h) => { const o = G.t > 1 ? o4() : null, n = (G.t - 1) * 7;
    B.draw.kpi(c, x, y, w, h, { n: "Таатай / таагүй зөрүү", v: o ? `${o.fav} / ${n - o.fav}` : "—" }); });
  D.tile(3, 0, 1, 1, (c, x, y, w, h) => { const L = qs().reduce((a, o) => a + o.lost, 0);
    B.draw.kpi(c, x, y, w, h, { n: "Алдсан борлуулалт", v: G.t > 1 ? `${nfi(L)} ш` : "—", light: G.t > 1 ? (L > 1 ? "warn" : "ok") : null }); });
  D.tile(0, 1, 4, 1, (c, x, y, w, h) => { const W = wfd();
    if (!W) { tx(c, G.t ? "«Улирлыг явуулах» дарахад зөрүүний хүрхрээ энд гарна" : "Эхлээд төсвөө батална", x + w / 2, y + h / 2, { s: 22, a: "center", c: "#64748b", max: w - 20 }); return; }
    B.draw.waterfall(c, x, y, w, h, [["Төсөв", W.pb, "t"], ...BG.VS.map((n, i) => [n, W.v[i]]), ["Бодит", W.pa, "t"]], { s: 19, fmt: (v) => nf(v, 0) }); }, "Хүрхрээ, сая ₮");
  function stairs(now) {
    const W = wfd(); if (!W) { for (let i = 0; i < 9; i++) { stp.hide(i); K.setText(vl[i], "—"); vl[i].position.y = TT + 0.3; } return; }
    const seg = []; let cum = W.pb; seg.push([0, W.pb, BL]); W.v.forEach((v) => { seg.push([cum, cum + v, v >= 0 ? GR : RD]); cum += v; }); seg.push([0, W.pa, NV]);
    const lo = Math.min(0, ...seg.flat().filter((q) => typeof q === "number")), hi = Math.max(1e-9, ...seg.flat().filter((q) => typeof q === "number")), S = 2.1 / Math.max(1e-9, hi - lo);
    const base = TT + 0.02 + (-lo) * S;
    seg.forEach(([a, b, c], i) => { const y0 = base + Math.min(a, b) * S, hh = Math.max(0.015, Math.abs(b - a) * S); stp.set(i, XS[i], y0, ZB, 0.7, hh, 0.7); stp.color(i, c);
      K.setText(vl[i], (i && i < 8 && b - a > 0 ? "+" : "") + nf(i && i < 8 ? b - a : b, 0)); vl[i].position.y = y0 + hh + 0.2; });
    if (now) K.settle();
  }
  function chart() {
    const k = chOf(), Q = qs();
    if (k === "pr") {
      X.bars(null); X.chartCfg({ x: "Улирал", y: "Ашиг, сая ₮", type: "both", xr: [1, BG.N], yr: null, lines: [{ y: 0, c: "#94a3b8" }],
        series: [{ n: "Статик төсөв", c: BL }, { n: "Уян хатан төсөв", c: "#f59e0b" }, { n: "Бодит", c: NV }] });
      X.plotSet(0, Q.map((o) => [o.q, o.pb])); X.plotSet(1, Q.map((o) => [o.q, o.flex])); X.plotSet(2, Q.map((o) => [o.q, o.pa]));
    } else {
      const W = wfd(); X.chartCfg({ x: W ? `Зөрүү — ${W.lab}` : "Зөрүү", y: "сая ₮ (таатай = +)", type: "line", series: [], xr: null, yr: null, lines: [{ y: 0, c: "#94a3b8" }] });
      X.bars(W ? [["Төсөв", r1(W.pb), BL], ...BG.VS.map((n, i) => [n, r1(W.v[i]), W.v[i] >= 0 ? GR : RD]), ["Бодит", r1(W.pa), NV]] : null);
    }
  }
  function rows() { X.clearRows(); qs().forEach((o) => X.row([String(o.q), String(Math.round(o.Q)), s1(o.pb), s1(o.flex), s1(o.pa), ...o.v.map((v) => s1(v))])); }
  function ui() {
    const w = G.world, P = bgFix(X.p), Hh = w.H;
    if (!w.b) {
      const B0 = bgBud(P), cap = P.hc * BG.H / P.lh;
      K.ui(tbl("Зах зээлийн судалгаа (сургалтын зохиомол өгөгдөл)", ["Үзүүлэлт", "Судалгаа", "Таны төсөв"], [
        ["Эрэлт, ш/улирал (60 мянга ₮ үнэд)", `≈ ${nfi(Hh.D)}`, nfi(P.qb)], ["Улирлын хэлбэлзэл", "0.92 · 1.00 · 1.10 · 0.98", "—"],
        ["Материалын үнэ, мянга ₮/кг", `≈ ${nf(Hh.mp, 2)} (+${pct(Hh.dr, 1)}/улирал)`, nf(P.mp, 2)], ["Материалын норм, кг/ш", `≈ ${nf(Hh.mn, 2)}`, nf(P.mn, 2)],
        ["Хөдөлмөрийн норм, цаг/ш", `≈ ${nf(Hh.lh, 2)}`, nf(P.lh, 2)], ["Цагийн тариф, мянга ₮", `≈ ${nf(Hh.lr, 2)}`, nf(P.lr, 2)],
        ["Тогтмол зардал, сая ₮/улирал", `≈ ${nf(Hh.F, 0)}`, nf(P.fx, 0)]])
        + tbl("Төсвийн урьдчилсан тооцоо (улиралд)", null, [["Нэгжийн ахиу ашиг CM = P − норм·үнэ − цаг·тариф", `${nf(B0.cm, 2)} мянга ₮`],
          ["Тогтмол = бусад + 0.5 сая ₮·орон тоо", M6(B0.fb)], ["Хүчин чадал = орон тоо·480 цаг / норм", `${nfi(cap)} ш`, ], Object.assign(["Төсөвт ашиг", M6(B0.pi)], { b: 1 })]));
      return;
    }
    const b = w.b, B0 = bgBud(b), o = live(), Q = o?.ph ? o : null;
    let h = `<p style="margin:0 0 4px"><b>Батлагдсан төсөв:</b> ${nfi(b.qb)} ш × ${nf(b.pb, 0)} мянга ₮, CM ${nf(B0.cm, 2)} мянга ₮/ш, ашиг ${esc(M6(B0.pi))}/улирал; `
      + `орон тоо ${b.hc} (хүчин чадал ≈ ${nfi(b.hc * BG.H / b.lh)} ш). Төсвийн гулсуурын өөрчлөлт одоо нөлөөгүй.</p>`;
    if (Q) h += tbl(`${Q.q}-р улирал: статик ба уян хатан төсөв`, ["", "Статик", "Уян хатан", "Бодит"], [
      ["Борлуулалт, ш", nfi(b.qb), nfi(Q.Q), nfi(Q.Q)], ["Орлого", M6s(b.qb * b.pb / 1000), M6s(Q.Q * b.pb / 1000), M6s(Q.rev)],
      ["Материал", M6s(b.qb * b.mn * b.mp / 1000), M6s(Q.Q * b.mn * b.mp / 1000), M6s(Q.AQ * Q.AP / 1000)],
      ["Хөдөлмөр", M6s(b.qb * b.lh * b.lr / 1000), M6s(Q.Q * b.lh * b.lr / 1000), M6s(Q.AH * Q.AR / 1000)], ["Тогтмол", M6s(B0.fb), M6s(B0.fb), M6s(Q.AF)],
      Object.assign(["Ашиг", M6s(B0.pi), M6s(Q.flex), M6s(Q.pa)], { b: 1 })])
      + tbl("Зөрүү (таатай = +), сая ₮", null, BG.VN.map((n, i) => Object.assign([n, sgn(Q.v[i], 1)], { c: [null, Q.v[i] >= 0 ? "#15803d" : "#b91c1c"] }))
        .concat([Object.assign(["Нийт = бодит − төсөвт", sgn(Q.vs, 1)], { b: 1 })]));
    if (!G.done) h += `<p style="margin:4px 0 0"><b>${G.t}-р улирлын шийдвэр:</b> үнэ ${nf(b.pb * (1 + P.dp / 100), 1)} мянга ₮, илүү цаг ${P.ot} %, тогтмол танах ${P.cc} %,`
      + ` урьдчилан авах ${P.fb} %${G.t === BG.N ? " (4-р улиралд нөлөөгүй)" : ""}.</p>`;
    K.ui(h);
  }
  function verdict() {
    const Q = qs(), w = G.world, T = w.T, b = w.b, last = Q[Q.length - 1], V = BG.VS.map((_, i) => Q.reduce((a, o) => a + o.v[i], 0));
    const dem = Q.reduce((a, o) => a + o.dem, 0), lost = Q.reduce((a, o) => a + o.lost, 0); let k = 0; V.forEach((v, i) => { if (Math.abs(v) > Math.abs(V[k])) k = i; });
    const ex = [
      () => (lost > 0.03 * dem ? `хүчин чадал (${b.hc} хүн·480 цаг) хүрэлцээгүй тул ${nfi(lost)} ш (${pct(lost / dem, 0)}) эрэлт алдсан;`
        : `бодит борлуулалт дунджаар ${nfi(Q.reduce((a, o) => a + o.Q, 0) / Q.length)} ш,`)
        + ` таамаг ${nfi(b.qb)} ш — хэмжээний зөрүүг CM ${nf(bgBud(b).cm, 1)} мянга ₮/ш-ээр үнэлнэ.`,
      () => `үнийн залруулга (дунджаар ${sgn(Q.reduce((a, o) => a + o.dp, 0) / Q.length, 1)} %) зарсан ш бүрийн орлогыг шууд өөрчилсөн.`,
      () => `материалын зах зээлийн үнэ улиралд ${pct(T.dr, 1)} өсч, 4-р улиралд ${nf(Q[Q.length - 1].mkt, 2)} мянга ₮/кг хүрсэн (төсөвт ${nf(b.mp, 2)}); урьдчилан авалт өсөлт 3 %-иас их үед л ашигтай.`,
      () => `бодит хэрэглээ ≈ ${nf(T.mn0, 2)} кг/ш, жишиг ${nf(b.mn, 2)} кг/ш — норм бодит байдлаас ${b.mn < T.mn0 ? "хатуу" : "сул"} тавигдсан.`,
      () => `илүү цагийн 1.5 дахин тариф ба бодит тариф ${nf(T.lr0, 2)} (төсөвт ${nf(b.lr, 2)}) мянга ₮/цаг тарифын зөрүүг үүсгэсэн.`,
      () => `бодит хөдөлмөрийн зарцуулалт ≈ ${nf(T.lh0, 2)} цаг/ш (төсөвт ${nf(b.lh, 2)})${Q.some((o) => o.cc > 0) ? "; зардал танасны дараа бүтээмж буурсан" : ""}.`,
      () => `бусад тогтмол зардал ≈ ${nf(T.F0, 0)} сая ₮ (төсөвт ${nf(b.fx, 0)})${Q.some((o) => o.cc > 0) ? ", танасан хувиар буурсан" : ""}.`];
    return `<b>4 улирал дууслаа.</b> Бодит ашиг ${esc(M6(last.cpa))}, төсөвт ${esc(M6(last.cpb))} — гүйцэтгэл ${pct(last.perf, 0)}; MAPE ${pct(last.mape, 1)}.<br>`
      + `Зөрүүний нийлбэр ${esc(M6(V.reduce((a, v) => a + v, 0)))} = бодит − төсөвт ашиг (${esc(M6(last.cpa - last.cpb))}); таатай ${last.fav}, таагүй ${28 - last.fav}.<br>`
      + `<b>Яагаад:</b> хамгийн том зөрүү — ${BG.VN[k].toLowerCase()} (${esc(M6(V[k]))}): ${ex[k]()}`;
  }
  function draw(now) {
    X.act("go", { n: G.t === 0 ? "Төсвийг батлах" : "Улирлыг явуулах" }); stairs(now); D.dirty(); chart(); rows(); ui(); X.result(G.done ? verdict() : null);
  }
  const pdef = (q) => ({ k: q[0], n: q[1], u: q[2], min: q[3], max: q[4], step: q[5], v: q[6] });
  return {
    title: "Төсөв ба зөрүүний шинжилгээ",
    goal: "Компанийн улирлын төсвийг батлаад 4 улирлын турш гүйцэтгэлийг хянана. <b>Статик ба уян хатан төсөвтэй</b> тулгаж ашгийн зөрүүг 7 шалтгаанд задлан,"
      + " залруулах шийдвэрээр бодит ашгаа төсөвт ойртуулахыг зорино.",
    kit: ["Хурлын ширээ ба 3D хүрхрээ (төсөв → 7 зөрүү → бодит ашиг)", "Төсвийн гүйцэтгэлийн самбар (гүйцэтгэл, MAPE, таатай/таагүй, хүрхрээ)", "Статик ба уян хатан төсвийн хүснэгт"],
    theory: "<p><b>Статик төсөв</b> — төлөвлөсөн хэмжээгээр; <b>уян хатан төсөв</b> — бодит хэмжээгээр дахин тооцсон: Q<sub>a</sub>·CM<sub>b</sub> − тогтмол<sub>b</sub>,"
      + " CM<sub>b</sub> = P<sub>b</sub> − норм·үнэ − цаг·тариф. Бүх зөрүүг <b>таатай = +</b> тэмдгээр:</p><p>хэмжээ = (Q<sub>a</sub> − Q<sub>b</sub>)·CM<sub>b</sub>;"
      + " үнэ = (P<sub>a</sub> − P<sub>b</sub>)·Q<sub>a</sub>; материалын үнэ = (SP − AP)·AQ; хэрэглээ = (SQ − AQ)·SP, SQ = Q<sub>a</sub>·норм;"
      + " тариф = (SR − AR)·AH; үр ашиг = (SH − AH)·SR, SH = Q<sub>a</sub>·цагийн норм; тогтмол = төсөв − бодит.</p>"
      + "<p>Нийлбэр нь <b>бодит ашиг − статик төсөвт ашиг</b>-тай яг тэнцүү. MAPE = (1/n)·Σ|Q<sub>a</sub> − Q<sub>b</sub>| / Q<sub>a</sub> — борлуулалтын таамгийн нарийвчлал.</p>"
      + "<p><b>Загвар:</b> эрэлт = D<sub>0</sub>·улирлын коэф.·(P / 60)<sup>−2.5</sup>·шок; борлуулалт = min(эрэлт, орон тоо·480 цаг·(1 + илүү цаг) / цаг·ш<sup>−1</sup>);"
      + " илүү цагийн тариф ×1.5; тогтмол зардал танавал дараагийн улирлуудад бүтээмж буурна; урьдчилан авсан материал энэ улирлын үнэ + 3 % хадгалалтаар.</p>",
    steps: ["Зах зээлийн судалгааг уншиж борлуулалт, үнэ, норм, тариф, тогтмол зардал, орон тооны төсвөө тавина.", "«Төсвийг батлах» дарна — төсөв улирал бүрийн жишиг болно.",
      "Улирал бүрийн өмнө залруулах шийдвэрээ (үнэ, илүү цаг, зардал танах, урьдчилан авах) гаргаад «Улирлыг явуулах» дарна.",
      "Хүрхрээ, уян хатан төсвийн хүснэгтээс зөрүү бүрийн шалтгааныг уншина.", "4 улирлыг дуусгаж гүйцэтгэл, MAPE, дүгнэлтийг уншина."],
    params: [...BG.PB.map(pdef), ...BG.PC.map(pdef), { k: "ch", n: "График", opts: [["wf", "Хүрхрээ: нийт"], ["w1", "Хүрхрээ: 1-р улирал"], ["w2", "Хүрхрээ: 2-р улирал"],
      ["w3", "Хүрхрээ: 3-р улирал"], ["w4", "Хүрхрээ: 4-р улирал"], ["pr", "Ашиг: статик, уян хатан, бодит"]], v: "wf" }],
    actions: [{ k: "go", n: "Төсвийг батлах", icon: "play", pri: true }, { k: "undo", n: "Буцаах", icon: "back" }, { k: "new", n: "Шинэ тоглоом", icon: "shuffle" }],
    chart: { x: "Зөрүү", y: "сая ₮ (таатай = +)", type: "line", series: [] },
    cols: ["Улирал", "Борлуулалт, ш", "Төсөвт ашиг", "Уян хатан", "Бодит ашиг", ...BG.VS],
    view: B.stage(16, 7.2, { h: 6 }),
    reset() { G.reset(seed0()); draw(true); },
    onParam(k) { if (k === "ch") { chart(); stairs(false); D.dirty(); X.step(3); } else { X.step(G.t ? 2 : 0); ui(); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(bgFix(X.p))[0], m = G.hist[G.t - 1].msg; X.step(0); X.step(1); if (G.t > 1) { X.step(2); X.step(3); } if (G.done) X.step(4); draw(false);
        X.note(G.t === 1 ? `Төсөв батлагдлаа: ашиг ${M6(o.pb)}/улирал${m.length ? " · " + m[0] : ""}` : `${o.q}-р улирал: бодит ашиг ${M6(o.pa)}, зөрүү ${M6(o.vs)}${m.length ? " · " + m[0] : ""}`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах үе алга"); return; } draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    read() {
      const o = G.t > 1 ? o4() : null, b = G.world.b;
      return [["Үе", G.t === 0 ? "төсөв батлаагүй" : `${G.t - 1} / ${BG.N} улирал`], ["Төсөвт ашиг (хуримт.)", o ? M6(o.cpb) : "—"], ["Бодит ашиг (хуримт.)", o ? M6(o.cpa) : "—"],
        ["Ашгийн гүйцэтгэл", o ? pct(o.perf, 0) : "—"], ["Таамгийн алдаа MAPE", o ? pct(o.mape, 1) : "—"], ["Таатай / таагүй зөрүү", o ? `${o.fav} / ${(G.t - 1) * 7 - o.fav}` : "—"],
        ["Хүчин чадал", b ? nfi(b.hc * BG.H / b.lh) : nfi(bgFix(X.p).hc * BG.H / bgFix(X.p).lh), "ш/улирал"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else chart(); },
  };
};
M.budget.model = { BG, fix: bgFix, bud: bgBud, init: bgInit, step: bgStep };

/* ======================= project — эгзэгтэй зам, PERT, олсон өртөг [О+С] =======================
   Сүлжээ seed-ээс: 14 ажил, ирмэг зөвхөн бага индексээс их рүү (DAG; ажил бүр өмнөх 4-өөс 1–2 өмнөх ажилтай; залгамжлагчгүй нь сүүлийнхэд холбогдоно).
   Хугацаа a/m/b (өдөр), t_e = (a + 4m + b)/6, төлөвлөгөөнд d₀ = round(t_e); шахалт d = d₀ − crash ≥ dmin; энгийн өртөг ба шахалтын налуу (сая ₮/өдөр); хүн 1–4.
   Хуваарь: S_i = max(F_өмнөх) + lvl_i (тэгшитгэлийн саатал), F = S + d; хойш дамжилт LS, LF; нөөц хугацаа = LS − S; эгзэгтэй = 0.
   PERT: P(T ≤ D) = Φ((D − T)/√Σσ²) нэг эгзэгтэй зам дээр, σ = (b − a)/6·d/t_e. Монте-Карло: 1 000 туршилт, ажил бүр бета-PERT (α = 1 + 4(m − a)/(b − a))·d/t_e (дундаж = d),
   ижил сүлжээ (саатал орно) → зэрэгцээ замууд нийлэх цэгт хамгийн урт нь сонгогддог тул MC-ийн магадлал PERT-ээс бага (нийлэлтийн хазайлт).
   Тэгшитгэл: цуваа хуваарилалт — индексийн дарааллаар, хүний хэрэглээ хязгаараас хэтрэхгүй хамгийн эрт өдөр. Хоцролтын торгууль 15 сая ₮/өдөр.
   EVM: бодит хугацаа ба өртгийн хэтрэлт seed-ийн тусдаа урсгалаас (fork "act"); PV(t), EV(t), AC(t) ажлын шугаман явцаар; SPI = EV/PV, CPI = EV/AC, EAC = BAC/CPI. */
const PJ = { N: 14, MC: 1000, PEN: 15, V: 8,
  NM: ["Зураг төсөл", "Зөвшөөрөл", "Талбай бэлтгэх", "Суурь", "Хүрээ", "Дээвэр", "Цахилгаан", "Сантехник", "Дулаалга", "Цонх, хаалга", "Дотор засал", "Гадна засал",
    "Тохижилт", "Хүлээлгэн өгөх"] };
let pjNC = null;
function pjNet(seed) {
  if (pjNC && pjNC.seed === seed) return pjNC.T;
  const R = rx(hash(seed, "net")), T = [];
  for (let i = 0; i < PJ.N; i++) {
    const m = R.int(3, 9), a = Math.max(1, m - R.int(1, 2)), b = m + R.int(2, 6), te = (a + 4 * m + b) / 6, d0 = Math.round(te), dmin = Math.max(1, d0 - R.int(1, 3)), pr = [];
    if (i > 0) { const k = i === 1 ? 1 : R.int(1, 2); for (let q = 0; q < k; q++) { const p = R.int(Math.max(0, i - 4), i - 1); if (!pr.includes(p)) pr.push(p); } pr.sort((x, y) => x - y); }
    T.push({ a, m, b, te, d0, dmin, nc: R.int(8, 40), cs: R.int(2, 12), r: R.int(1, 4), pr });
  }
  const hs = new Array(PJ.N).fill(false); T.forEach((t) => t.pr.forEach((p) => { hs[p] = true; }));
  for (let i = 0; i < PJ.N - 1; i++) if (!hs[i] && !T[PJ.N - 1].pr.includes(i)) T[PJ.N - 1].pr.push(i);
  T[PJ.N - 1].pr.sort((x, y) => x - y); pjNC = { seed, T }; return T;
}
const pjDur = (N, crash) => N.map((t, i) => Math.max(t.dmin, t.d0 - (crash[i] | 0)));
function pjFwd(N, d, lvl) { const S = [], F = []; for (let i = 0; i < N.length; i++) { const e = N[i].pr.reduce((m, p) => Math.max(m, F[p]), 0); S[i] = e + (lvl[i] | 0); F[i] = S[i] + d[i]; }
  return { S, F, T: Math.max(...F) }; }
function pjCPM(N, d, lvl) {
  const { S, F, T } = pjFwd(N, d, lvl), n = N.length, LS = new Array(n), LF = new Array(n);
  for (let i = n - 1; i >= 0; i--) { let lf = T; for (let j = i + 1; j < n; j++) if (N[j].pr.includes(i)) lf = Math.min(lf, LS[j] - (lvl[j] | 0)); LF[i] = lf; LS[i] = lf - d[i]; }
  const fl = S.map((s, i) => LS[i] - s), cr = fl.map((f) => f < 1e-9), path = [];
  let k = F.indexOf(T); while (k >= 0) { path.unshift(k); const s0 = S[k] - (lvl[k] | 0); k = N[k].pr.find((p) => cr[p] && Math.abs(F[p] - s0) < 1e-9) ?? -1; }
  return { S, F, LS, LF, fl, cr, T, path };
}
function pjBeta(R, a, m, b) { // бета-PERT түүвэр (Марсалья–Цан гамма; α, β ≥ 1; хэвийн тоо — Бокс–Мюллер, R()-ээс)
  if (b <= a) return m; const al = 1 + 4 * (m - a) / (b - a), be = 1 + 4 * (b - m) / (b - a);
  const gam = (k) => { const dd = k - 1 / 3, c = 1 / Math.sqrt(9 * dd); for (let it = 0; it < 50; it++) {
    const x = Math.sqrt(-2 * Math.log(Math.max(1e-12, R()))) * Math.cos(6.283185307179586 * R()), v = (1 + c * x) ** 3;
    if (v <= 0) continue; const u = Math.max(1e-12, R());
    if (Math.log(u) < 0.5 * x * x + dd - dd * v + dd * Math.log(v)) return dd * v; } return dd; };
  const x = gam(al), y = gam(be); return a + (b - a) * x / (x + y);
}
function pjLevel(N, d, cap) { // цуваа хуваарилалт: хэрэглээ ≤ хязгаар (ажлын хүн хязгаараас их бол тэр ажлыг ганцаар нь)
  const use = new Array(400).fill(0), lvl = new Array(N.length).fill(0), F = [];
  for (let i = 0; i < N.length; i++) { const e = N[i].pr.reduce((m, p) => Math.max(m, F[p]), 0), c = Math.max(cap, N[i].r); let s = e;
    while (s < 380 && Array.from({ length: d[i] }, (_, q) => use[s + q]).some((u) => u + N[i].r > c)) s++;
    for (let q = 0; q < d[i]; q++) use[s + q] += N[i].r; lvl[i] = s - e; F[i] = s + d[i]; }
  return lvl;
}
const pjUse = (N, S, F) => { const T = Math.ceil(Math.max(...F)), u = new Array(T + 1).fill(0); N.forEach((t, i) => { for (let q = Math.floor(S[i]); q < F[i]; q++) u[q] += t.r; }); return u; };
function pjMC(seed, N, d, lvl) {
  const R = rx(hash(seed, "mc")), out = new Array(PJ.MC);
  for (let k = 0; k < PJ.MC; k++) { const dd = N.map((t, i) => pjBeta(R, t.a, t.m, t.b) * d[i] / t.te); out[k] = pjFwd(N, dd, lvl).T; }
  return out;
}
function pjAct(seed, N, d, lvl) {
  const R = rx(hash(seed, "act")), ad = N.map((t, i) => pjBeta(R, t.a, t.m, t.b) * d[i] / t.te), co = N.map(() => clamp(1 + 0.1 * R.g(), 0.85, 1.3));
  return { ad, co, ...pjFwd(N, ad, lvl) };
}
// EVM t өдөрт: төлөвлөгөө (S, d, BC) ба бодит (AS, ad, AC)
function pjEVM(N, P, A, bc, t) {
  let pv = 0, ev = 0, ac = 0; N.forEach((_, i) => { const fp = clamp((t - P.S[i]) / P.d[i], 0, 1), fa = clamp((t - A.S[i]) / A.ad[i], 0, 1); pv += bc[i] * fp; ev += bc[i] * fa; ac += bc[i] * A.co[i] * fa; });
  return { pv, ev, ac };
}

M.project = (X, K, B) => {
  let seed = 1, crash = new Array(PJ.N).fill(0), lvl = new Array(PJ.N).fill(0), t = 0, run = false, hist = [], C = null, ck = "", acc = 0;
  const N = () => pjNet(seed), Y0 = 0.12;
  function calc() {
    const key = `${seed}|${crash.join(",")}|${lvl.join(",")}`; if (key === ck) return C; ck = key;
    const n = N(), d = pjDur(n, crash), P = pjCPM(n, d, lvl), A = pjAct(seed, n, d, lvl), bc = n.map((q, i) => q.nc + crash[i] * q.cs), mc = pjMC(seed, n, d, lvl);
    const sd = Math.sqrt(P.path.reduce((a, i) => a + ((n[i].b - n[i].a) / 6 * d[i] / n[i].te) ** 2, 0)), u = pjUse(n, P.S, P.F);
    C = { n, d, P: { ...P, d }, A, bc, mc, sd, u, bac: bc.reduce((a, b) => a + b, 0), cc: crash.reduce((a, c, i) => a + c * n[i].cs, 0), Tm: Math.ceil(Math.max(P.T, A.T, ...mc.slice(0, 1))) };
    return C;
  }
  const Dp = () => X.p.D, cap = () => X.p.cap;
  const pert = (c) => (c.sd > 1e-9 ? st.Phi((Dp() - c.P.T) / c.sd) : c.P.T <= Dp() ? 1 : 0), pmc = (c) => c.mc.filter((v) => v <= Dp() + 1e-9).length / PJ.MC;
  const pen = (c) => PJ.PEN * Math.max(0, c.P.T - Dp());
  // 3D: барилгын талбай — 10 давхар (EV/BAC-аар ургана), кран, ажилчид (тухайн өдрийн бодит хэрэглээ), ард нь Гантын самбар
  K.put(K.plate(16, 7.2, "#d5dce6")); const BX = -5.2, BZ = 0.5;
  K.put(K.sculpt("pjsite", (s) => { s.box(3.4, 0.06, 2.6, 0, 0, 0, "#a8a29e").box(0.14, 4.2, 0.14, 1.9, 0, -1.2, "#f59e0b").box(3.4, 0.12, 0.12, 0.7, 4.1, -1.2, "#f59e0b")
    .box(0.04, 1.2, 0.04, -0.6, 2.9, -1.2, "#334155"); }), BX, Y0, BZ);
  const fl = K.inst(K.boxGeo(), 10, { r: 0.6 }), crowd = B.crowd(12, { palette: ["#f59e0b", "#2563eb", "#16a34a"], s: 0.8 });
  const D = B.dash({ w: 10, h: 4.8, at: [2.4, 0, -1.5], y: 0.3, cols: 3, rows: 2, title: "Төслийн самбар", px: 1400 });
  D.tile(0, 0, 2, 2, (c, x, y, w, h) => { const q = calc();
    B.draw.gantt(c, x, y, w, h, q.n.map((tk, i) => ({ n: `${i + 1}. ${PJ.NM[i]}`, s: q.P.S[i], e: q.P.F[i], crit: q.P.cr[i], p: clamp((t - q.A.S[i]) / q.A.ad[i], 0, 1) })),
      { t0: 0, t1: Math.max(q.P.T, Dp(), q.A.T) + 1, now: t, s: 17, lw: 0.3 }); }, "Гантын диаграмм (эгзэгтэй — улаан, саарал зураас — бодит явц)");
  D.tile(2, 0, 1, 1, (c, x, y, w, h) => { const q = calc(), late = q.P.T > Dp();
    B.draw.kpi(c, x, y, w, h, { n: `Хугацаа (D = ${Dp()})`, v: `${nf(q.P.T, 0)} өдөр`, d: Dp() - q.P.T, df: `PERT ${pct(pert(q), 0)} · MC ${pct(pmc(q), 0)}`, light: late ? "err" : "ok" }); });
  D.tile(2, 1, 1, 1, (c, x, y, w, h) => { const q = calc(), e = pjEVM(q.n, q.P, q.A, q.bc, t), spi = e.pv > 1e-9 ? e.ev / e.pv : NaN, cpi = e.ac > 1e-9 ? e.ev / e.ac : NaN;
    B.draw.kpi(c, x, y, w, h, { n: `${nf(t, 0)}-р өдөр: SPI · CPI`, v: t > 0 ? `${nf(spi, 2)} · ${nf(cpi, 2)}` : "—", light: t > 0 ? (spi >= 0.98 && cpi >= 0.98 ? "ok" : "warn") : null }); });
  const evAt = (q) => pjEVM(q.n, q.P, q.A, q.bc, t);
  let lastS = -1;
  function scene(force) {
    const q = calc(), e = evAt(q), f = q.bac > 0 ? e.ev / q.bac : 0, k = Math.round(t * 4); if (k === lastS && !force) return; lastS = k;
    for (let i = 0; i < 10; i++) { const p = clamp(f * 10 - i, 0, 1); if (p <= 0) fl.hide(i); else { fl.set(i, BX - 0.3, Y0 + 0.06 + i * 0.36, BZ, 2.2, 0.34 * p, 1.7); fl.color(i, p < 1 ? "#f59e0b" : "#94a3b8"); } }
    let nw = 0; q.n.forEach((tk, i) => { if (t >= q.A.S[i] && t < q.A.F[i]) nw += tk.r; }); nw = Math.min(12, nw);
    for (let i = 0; i < 12; i++) { if (i >= nw) { crowd.hide(i); continue; } const a = i / 12 * Math.PI * 2; crowd.set(i, BX - 0.3 + 1.75 * Math.cos(a), BZ + 1.35 * Math.sin(a), -a, i % 3); }
    D.dirty();
  }
  function chart() {
    const q = calc(), k = ["evm", "res", "mc"].includes(X.p.ch) ? X.p.ch : "evm", Tm = Math.ceil(Math.max(q.P.T, q.A.T, Dp())) + 1;
    if (k === "evm") {
      X.bars(null); X.chartCfg({ x: "Өдөр", y: "Өртөг, сая ₮", type: "line", xr: [0, Tm], yr: null, lines: [{ x: t, c: "#64748b", n: `${nf(t, 0)}-р өдөр` }, { y: q.bac, c: "#94a3b8", n: "BAC" }],
        series: [{ n: "PV (төлөвлөсөн)", c: "#2563eb" }, { n: "EV (олсон)", c: "#16a34a" }, { n: "AC (бодит)", c: "#dc2626" }] });
      const P = [], E = [], A = []; for (let dd = 0; dd <= Tm; dd++) { const v = pjEVM(q.n, q.P, q.A, q.bc, dd); P.push([dd, v.pv]); if (dd <= t) { E.push([dd, v.ev]); A.push([dd, v.ac]); } }
      X.plotSet(0, P); X.plotSet(1, E); X.plotSet(2, A);
    } else if (k === "res") {
      X.bars(null); X.chartCfg({ x: "Өдөр", y: "Хүн", type: "line", xr: [0, Tm], yr: null, lines: [{ y: cap(), c: "#dc2626", n: "Хязгаар" }], series: [{ n: "Хүний хэрэглээ (төлөвлөгөө)", c: "#7c3aed" }] });
      const pts = []; q.u.forEach((v, dd) => { pts.push([dd, v], [dd + 1, v]); }); X.plotSet(0, pts.slice(0, 240));
    } else {
      const lo = Math.floor(Math.min(...q.mc)), hi = Math.ceil(Math.max(...q.mc)), bw = Math.max(1, Math.ceil((hi - lo + 1) / 24)), nb = Math.ceil((hi - lo + 1) / bw), cnt = new Array(nb).fill(0);
      q.mc.forEach((v) => { cnt[Math.min(nb - 1, Math.floor((v - lo) / bw))]++; });
      X.chartCfg({ x: `Төслийн хугацаа, өдөр (D = ${Dp()}: ногоон — дотор)`, y: "Туршилтын тоо (1 000-аас)", type: "line", series: [], xr: null, yr: null, lines: [] });
      X.bars(cnt.map((v, i) => [String(lo + i * bw), v, lo + (i + 1) * bw - 1e-9 <= Dp() ? "#16a34a" : "#dc2626"]));
    }
  }
  function rows() { const q = calc(); X.clearRows(); q.n.forEach((tk, i) => X.row([`${i + 1}. ${PJ.NM[i]}`, String(q.d[i]), String(q.P.S[i]), String(q.P.F[i]), String(q.P.LS[i]), String(q.P.LF[i]),
    String(q.P.fl[i]), q.P.cr[i] ? "тийм" : "", String(tk.r)])); }
  function ui() {
    const q = calc(), i = clamp(X.p.task | 0, 0, PJ.N - 1), tk = q.n[i], room = q.d[i] - tk.dmin, near = q.P.fl.filter((f) => f > 1e-9 && f <= 2).length;
    K.ui(tbl(`${i + 1}. ${PJ.NM[i]} (сургалтын зохиомол өгөгдөл)`, null, [["Өмнөх ажил", tk.pr.length ? tk.pr.map((p) => p + 1).join(", ") : "—"],
      ["a / m / b, өдөр", `${tk.a} / ${tk.m} / ${tk.b}`], ["t_e = (a + 4m + b) / 6", nf(tk.te, 2)], ["Төлөвлөсөн хугацаа (шахсан)", `${q.d[i]} өдөр (${crash[i]})`],
      ["Шахах боломж", room > 0 ? `${room} өдөр, ${tk.cs} сая ₮/өдөр` : "доод хязгаарт"], ["Нөөц хугацаа", `${q.P.fl[i]} өдөр${q.P.cr[i] ? " — эгзэгтэй" : ""}`], ["Хүн", String(tk.r)]])
      + tbl("Төсөл", null, [["Эгзэгтэй зам", q.P.path.map((p) => p + 1).join(" → ")], ["Ойр эгзэгтэй ажил (нөөц ≤ 2)", String(near)],
        ["Шахалтын зардал", M6(q.cc)], [`Хоцролтын торгууль (${PJ.PEN} сая ₮/өдөр)`, M6(pen(q))], Object.assign(["Нийт зардал", M6(q.bac + pen(q))], { b: 1 })]));
  }
  function verdict() {
    const q = calc(), e = evAt(q), spi = e.pv > 1e-9 ? e.ev / e.pv : 1, cpi = e.ac > 1e-9 ? e.ev / e.ac : 1, pp = pert(q), pm = pmc(q);
    const slip = q.P.path.map((i) => [i, q.A.ad[i] - q.d[i]]).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0], over = q.n.map((_, i) => [i, q.bc[i] * (q.A.co[i] - 1)]).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
    const why = Math.abs(pp - pm) >= 0.05 ? `PERT ${pct(pp, 0)} нь зөвхөн нэг эгзэгтэй замыг тооцдог; Монте-Карло ${pct(pm, 0)} — ${q.P.fl.filter((f) => f > 1e-9 && f <= 2).length} ойр эгзэгтэй ажил`
      + ` хоцроход тэдгээрийн зам эгзэгтэй болж нийлэх цэгт хамгийн урт нь сонгогддог (нийлэлтийн хазайлт).`
      : spi < 0.97 ? `эгзэгтэй замын «${PJ.NM[slip[0]]}» ажил төлөвлөснөөс ${nf(slip[1], 1)} өдөр удаж явцыг хоцроосон (SPI ${nf(spi, 2)}).`
        : `хамгийн их өртгийн хэтрэлт «${PJ.NM[over[0]]}» ажилд ${esc(M6(over[1]))} (CPI ${nf(cpi, 2)}); төлөвлөгөөний ${pct(q.bac > 0 ? e.ev / q.bac : 0, 0)} гүйцсэн.`;
    return `<b>${nf(t, 0)}-р өдрийн тайлан.</b> PV ${esc(M6(e.pv))}, EV ${esc(M6(e.ev))}, AC ${esc(M6(e.ac))}: SV ${esc(M6(e.ev - e.pv))}, CV ${esc(M6(e.ev - e.ac))},`
      + ` SPI ${nf(spi, 2)}, CPI ${nf(cpi, 2)}, EAC = BAC / CPI = ${esc(M6(q.bac / Math.max(1e-9, cpi)))} (BAC ${esc(M6(q.bac))}).<br>`
      + `Төлөвлөсөн хугацаа ${nf(q.P.T, 0)} өдөр, бодит ≈ ${nf(q.A.T, 1)}; P(T ≤ ${Dp()}): PERT ${pct(pp, 0)}, Монте-Карло ${pct(pm, 0)}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) { calc(); scene(true); if (now) crowd.settle(); chart(); rows(); ui(); X.result(t > 0 ? verdict() : null);
    X.act("run", { n: run ? "Түр зогсоох" : "Гүйцэтгэл", icon: run ? "pause" : "play", on: run }); }
  const push = () => { hist.push([crash.slice(), lvl.slice()]); if (hist.length > 30) hist.shift(); };
  return {
    title: "Эгзэгтэй зам, PERT, олсон өртөг",
    goal: "14 ажилтай барилгын төслийн <b>эгзэгтэй замыг</b> олж, зорилтот хугацаанд дуусах магадлалыг PERT ба Монте-Карлогоор үнэлнэ. Хугацаа шахах, нөөц тэгшитгэх"
      + " шийдвэрийн зардлыг жиглэж, гүйцэтгэлийг <b>олсон өртгийн</b> (EVM) үзүүлэлтээр хянана.",
    kit: ["Гантын самбар (эгзэгтэй ажил — улаан, өнөөдрийн шугам)", "Явцаар ургах 10 давхар барилгын загвар, кран, ажилчид", "CPM хүснэгт (ES, EF, LS, LF, нөөц хугацаа)"],
    theory: "<p><b>CPM:</b> урагш дамжилт ES = max(EF<sub>өмнөх</sub>), EF = ES + d; хойш дамжилт LF = min(LS<sub>дараах</sub>), LS = LF − d; нөөц хугацаа = LS − ES;"
      + " нөөц хугацаа 0 ажлууд <b>эгзэгтэй зам</b> үүсгэнэ — тэдгээрийн аль нэг хоцорвол төсөл хоцорно.</p>"
      + "<p><b>PERT:</b> t<sub>e</sub> = (a + 4m + b)/6, σ = (b − a)/6; P(T ≤ D) = Φ((D − ΣT<sub>e</sub>) / √Σσ<sup>2</sup>) эгзэгтэй зам дээр."
      + " <b>Монте-Карло</b> 1 000 удаа бүх ажлын хугацааг санамсаргүй сонгож бүтэн сүлжээг дахин тооцно — зэрэгцээ замууд нийлэх цэгт урт нь давамгайлдаг тул магадлал бага гарна.</p>"
      + "<p><b>Шахалт:</b> эгзэгтэй ажлыг хамгийн бага налуутай (сая ₮/өдөр) нь эхэлж; зэрэгцээ эгзэгтэй зам байвал нэгийг шахахад хугацаа буурахгүй."
      + " <b>Нөөцийн тэгшитгэл</b> — хүний хэрэглээ хязгаараас хэтрэхгүйгээр ажлыг хойшлуулна (хугацаа уртасч болно).</p>"
      + "<p><b>EVM:</b> PV — төлөвлөсөн, EV — гүйцэтгэсэн ажлын төсөвт өртөг, AC — бодит зардал; SV = EV − PV, CV = EV − AC, SPI = EV/PV, CPI = EV/AC, EAC = BAC/CPI.</p>",
    steps: ["Хүснэгт ба Гантаас ES, EF, LS, LF, нөөц хугацааг уншиж эгзэгтэй замыг олно.", "Зорилтот хугацаа D-г тавьж PERT ба Монте-Карлогийн магадлалыг харьцуулна.",
      "Ажил сонгоод «1 өдөр шахах» эсвэл «Хамгийн хямдыг шахах» — хугацаа ба зардлын өөрчлөлтийг ажиглана.", "Хүний хязгаарыг тавьж «Нөөц тэгшитгэх» — гистограмм ба хугацааг харьцуулна.",
      "Тайлангийн өдрийг сонгоод «Гүйцэтгэл» дарж PV, EV, AC, SPI, CPI, EAC-ийг уншина."],
    params: [{ k: "task", n: "Ажил", opts: PJ.NM.map((n, i) => [i, `${i + 1}. ${n}`]), v: 0 }, { k: "D", n: "Зорилтот хугацаа D", u: "өдөр", min: 20, max: 100, step: 1, v: 50 },
      { k: "cap", n: "Хүний дээд хязгаар", u: "хүн", min: 3, max: 12, step: 1, v: 8 }, { k: "day", n: "Тайлангийн өдөр", u: "өдөр", min: 0, max: 100, step: 1, v: 30 },
      { k: "ch", n: "График", opts: [["evm", "PV, EV, AC (S муруй)"], ["res", "Хүний хэрэглээ"], ["mc", "Монте-Карлогийн тархалт"]], v: "evm" }],
    actions: [{ k: "crash", n: "1 өдөр шахах", icon: "minus", pri: true }, { k: "auto", n: "Хамгийн хямдыг шахах", icon: "zap" }, { k: "level", n: "Нөөц тэгшитгэх", icon: "users" },
      { k: "run", n: "Гүйцэтгэл", icon: "play" }, { k: "undo", n: "Буцаах", icon: "back" }, { k: "new", n: "Шинэ төсөл", icon: "shuffle" }],
    chart: { x: "Өдөр", y: "Өртөг, сая ₮", type: "line", series: [{ n: "PV (төлөвлөсөн)", c: "#2563eb" }, { n: "EV (олсон)", c: "#16a34a" }, { n: "AC (бодит)", c: "#dc2626" }] },
    cols: ["Ажил", "d", "ES", "EF", "LS", "LF", "Нөөц хугацаа", "Эгзэгтэй", "Хүн"],
    view: B.stage(16, 7.2, { h: 6 }),
    reset() { seed = seed0(); crash.fill(0); lvl.fill(0); hist = []; t = 0; run = false; ck = ""; draw(true); },
    onParam(k) {
      if (k === "day") { if (!run) t = clamp(X.p.day, 0, 100); X.step(4); } else if (k === "D") X.step(1); else if (k === "cap") X.step(3); else if (k === "task") X.step(2);
      draw(false);
    },
    onAction(k) {
      const q0 = calc(), T0 = q0.P.T;
      if (k === "crash") {
        const i = clamp(X.p.task | 0, 0, PJ.N - 1); if (q0.d[i] <= q0.n[i].dmin) { X.note(`${i + 1}. ${PJ.NM[i]}: шахах доод хязгаар (${q0.n[i].dmin} өдөр) — цааш шахахгүй`); return; }
        const wasCr = q0.P.cr[i], fl0 = q0.P.fl[i]; push(); crash[i]++; const q = calc(); X.step(2);
        X.note(q.P.T < T0 ? `${i + 1}. ${PJ.NM[i]} 1 өдөр шахав: ${T0} → ${q.P.T} өдөр, +${q.n[i].cs} сая ₮`
          : wasCr ? `Хугацаа буурсангүй (${q.P.T} өдөр): зэрэгцээ өөр эгзэгтэй зам байна — тэр замыг ч зэрэг шахна`
          : `${i + 1}. ${PJ.NM[i]} эгзэгтэй биш (нөөц ${fl0} өдөр) — хугацаа буурахгүй, зөвхөн +${q.n[i].cs} сая ₮`);
      } else if (k === "auto") {
        const cand = q0.n.map((tk, i) => i).filter((i) => q0.P.cr[i] && q0.d[i] > q0.n[i].dmin);
        if (!cand.length) { X.note("Эгзэгтэй ажлуудыг цааш шахах боломжгүй (доод хязгаарт)"); return; }
        const ok = cand.filter((i) => { const c2 = crash.slice(); c2[i]++; return pjFwd(q0.n, pjDur(q0.n, c2), lvl).T < T0; }).sort((a, b) => q0.n[a].cs - q0.n[b].cs || a - b);
        if (!ok.length) { X.note(`Нэг ажил шахахад хугацаа буурахгүй — зэрэгцээ эгзэгтэй замууд (${cand.map((i) => i + 1).join(", ")}) байна; сонгоод зэрэг шахна`); return; }
        const i = ok[0]; push(); crash[i]++; const q = calc(); X.step(2);
        X.note(`${i + 1}. ${PJ.NM[i]} (налуу ${q.n[i].cs} сая ₮/өдөр) шахав: ${T0} → ${q.P.T} өдөр${q.n[i].cs > PJ.PEN ? " — торгуулиас үнэтэй" : ""}`);
      } else if (k === "level") {
        const pk0 = Math.max(...q0.u); push(); lvl = pjLevel(q0.n, q0.d, cap()); const q = calc(); X.step(3);
        X.note(`Тэгшитгэл: оргил ${pk0} → ${Math.max(...q.u)} хүн, хугацаа ${T0} → ${q.P.T} өдөр`);
      } else if (k === "run") { if (!run && t >= X.p.day - 1e-9) t = 0; run = !run && X.p.day > 0; X.step(4); }
      else if (k === "undo") { const h = hist.pop(); if (!h) { X.note("Буцаах алхам алга"); return; } [crash, lvl] = h; }
      else if (k === "new") { seed = seed0(); crash.fill(0); lvl.fill(0); hist = []; t = 0; run = false; }
      draw(k === "new");
    },
    tick(dt) { if (!run) return; t = Math.min(X.p.day, t + PJ.V * dt); if (t >= X.p.day - 1e-9) { t = X.p.day; run = false; draw(false); return; } scene(false); acc += dt; if (acc > 0.5) { acc = 0; chart(); } },
    read() {
      const q = calc(), e = evAt(q), spi = e.pv > 1e-9 ? e.ev / e.pv : null, cpi = e.ac > 1e-9 ? e.ev / e.ac : null;
      return [["Төслийн хугацаа (CPM)", `${nf(q.P.T, 0)} өдөр`], ["Эгзэгтэй зам", q.P.path.map((p) => p + 1).join("→")], ["P(T ≤ D): PERT / Монте-Карло", `${pct(pert(q), 0)} / ${pct(pmc(q), 0)}`],
        ["Шахалтын зардал", M6(q.cc)], ["Нийт зардал (торгуультай)", M6(q.bac + pen(q))], ["Өдөр", nf(t, 1)],
        ["SPI / CPI", spi == null ? "—" : `${nf(spi, 2)} / ${nf(cpi ?? 1, 2)}`], ["EAC = BAC / CPI", cpi ? M6(q.bac / cpi) : M6(q.bac)]];
    },
    busy: () => run,
    snap: () => ({ seed, crash: crash.slice(), lvl: lvl.slice(), t: +t.toFixed(3), run: run ? 1 : 0 }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = Math.floor(+s.seed); if (sd >= 1 && sd <= 4294967295 && sd !== seed) { seed = sd; hist = []; }
      const n = pjNet(seed), arr = (a, f) => (Array.isArray(a) && a.length === PJ.N && a.every((v) => Number.isFinite(+v)) ? a.map(f) : null);
      crash = arr(s.crash, (v, i) => clamp(Math.round(+v), 0, n[i].d0 - n[i].dmin)) || new Array(PJ.N).fill(0); lvl = arr(s.lvl, (v) => clamp(Math.round(+v), 0, 60)) || new Array(PJ.N).fill(0);
      t = clamp(fin(+s.t), 0, 100); run = !!s.run && t < X.p.day; K.settle(); draw(true);
    },
  };
};
M.project.model = { PJ, net: pjNet, dur: pjDur, fwd: pjFwd, cpm: pjCPM, beta: pjBeta, level: pjLevel, use: pjUse, mc: pjMC, act: pjAct, evm: pjEVM };

/* ======================= sysdyn — чадавхын занга [С] =======================
   Нөөц (долоо хоногоор, RK4, dt = 0.25): B — хийгдээгүй ажил, F — ядаргаа, C — чадавх (индекс, эхэнд 1), E — илрээгүй алдаа, I — хэрэгжиж буй сайжруулалт,
   P1–P3 — ажилд авах 3-р эрэмбийн хоцрогдол (нийт 8 долоо хоног), Nw — шинэ ажилтан (12 долоо хоногт туршлагажина), L — туршлагатай ажилтан (20).
   Хүчин чадал = (L + 0.5·Nw − 0.2·Nw)·40 цаг (шинэ ажилтан хагас бүтээмжтэй, сургах ачаалал 0.2); бүтээмж/цаг q = 0.125·1.5·C/(C + 0.5)·fe(F).
   Дарамт: шаардлагатай цаг = (B / 2 долоо хоног) / q; илүү цаг = clamp(шаардлагатай / ((1 − s)·хүчин чадал) − 1, 0, бодлогын дээд); гүйцэтгэл = min(цаг·q, 2B).
   F′ = (илүү цаг − F) / 4; алдааны хувь = 0.06 + 0.35F + 0.04(1 − C) ∈ [2 %, 60 %]; илрүүлэлт = E / 6 → B (дахин хийх ажил).
   Сайжруулалт: I′ = (s − I) / 8 (хэрэгжих хоцрогдол), C′ = 0.4·I + 0.012 − C / 26 (элэгдэл). fe — хүснэгт (F: 0 → 1, 0.2 → 0.92, 0.4 → 0.78, 0.6 → 0.62),
   шугаман интерполяц, хүрээнээс гадуур clamp. Бүтээмж = сайн гүйцэтгэл / цалинтай цаг·40 (сайжруулалтын цаг орно) — «сайн ажил / хүн·долоо хоног».
   ✓ (node): s = 0 → 4.70-аас 104-р долоо хоногт ≈ 2.3; s = 15 % → 1–12-р долоо хоногт суурийнхаас доогуур, ≈ 16.5-д давж, 52-т 4.18 > 2.79. */
const SY = { T: 104, DT: 0.25, V: 8, OTM: [0, 0.2, 0.4], OTN: ["Илүү цаггүй", "Дунд (≤ 20 %)", "Түрэмгий (≤ 40 %)"], FE: [[0, 1], [0.2, 0.92], [0.4, 0.78], [0.6, 0.62]],
  NO: [["B", "Ажлын нөөц", -4.1, 0.1, "#2563eb"], ["PR", "Цагийн дарамт", -6.9, -1.3, "#f59e0b"], ["OT", "Илүү цаг", -4.6, -2.6, "#f97316"], ["PF", "Гүйцэтгэл", -1.4, -1.5, "#16a34a"],
    ["FA", "Ядаргаа", -7.2, 1.4, "#dc2626"], ["ER", "Алдаа", -5.4, 2.7, "#b91c1c"], ["E", "Илрээгүй алдаа", -2.7, 2.7, "#7c2d12"], ["IM", "Сайжруулалт s", 0.6, 0.4, "#7c3aed"],
    ["CA", "Чадавх", -0.9, 1.9, "#0891b2"]],
  ED: [["B", "PR", 1], ["PR", "OT", 1], ["OT", "PF", 1], ["PF", "B", -1], ["OT", "FA", 1], ["FA", "ER", 1], ["ER", "E", 1], ["E", "B", 1], ["IM", "CA", 1], ["IM", "PF", -1], ["CA", "PF", 1],
    ["CA", "ER", -1]],
  LP: [["Гогцоо тодруулахгүй", [], "«Гогцоо» — гогцоо тодруулах"], ["B1 тэнцвэржүүлэгч: илүү цагаар гүйцээх", ["B", "PR", "OT", "PF"], "B1: илүү цагаар гүйцээх"],
    ["R1 бэхжүүлэгч: ядаргаа → алдаа → дахин хийх ажил", ["B", "PR", "OT", "FA", "ER", "E"], "R1: ядаргаа → алдаа → дахин хийх"],
    ["Сайжруулалт: муудаад сайжирна (s → гүйцэтгэл −, s → чадавх → гүйцэтгэл +)", ["IM", "CA", "PF"], "Сайжруулалт: муудаад сайжирна"]] };
const syTbl = (x, T) => { if (!(x > T[0][0])) return T[0][1];
  for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, b] = T[i - 1], [c, d] = T[i]; return b + (d - b) * (x - a) / (c - a); } return T[T.length - 1][1]; };
function syRun(P) { // P: {s (бутархай), otm, intake, hire}
  const dl = 8 / 3;
  return sdyn({ stocks: { B: 200, F: 0, C: 1, E: 20, I: 0.08, P1: P.hire, P2: 0, P3: 0, Nw: 0, L: 20 }, P, dt: SY.DT, T: SY.T, method: "rk4",
    aux(s, t, p) { const capH = (s.L + 0.3 * s.Nw) * 40, pf = 1.5 * s.C / (s.C + 0.5), fe = syTbl(s.F, SY.FE), q = 0.125 * pf * fe, avail = capH * (1 - p.s);
      const ot = clamp((s.B / 2 / q) / Math.max(1e-9, avail) - 1, 0, p.otm), comp = Math.min(avail * (1 + ot) * q, s.B / 0.5), ef = clamp(0.06 + 0.35 * s.F + 0.04 * (1 - s.C), 0.02, 0.6);
      const paid = (s.L + s.Nw) * 40 * ((1 - p.s) * (1 + ot) + p.s), good = comp * (1 - ef);
      return { pf, fe, q, ot, comp, ef, good, prod: paid > 0 ? good / paid * 40 : 0, pr: s.B / 2 / Math.max(1e-9, avail * q), disc: s.E / 6 }; },
    flows(s, a, t, p) { return { B: p.intake + a.disc - a.comp, E: a.comp * a.ef - a.disc, F: (a.ot - s.F) / 4, I: (p.s - s.I) / 8, C: 0.4 * s.I + 0.012 - s.C / 26,
      P1: -s.P1 / dl, P2: (s.P1 - s.P2) / dl, P3: (s.P2 - s.P3) / dl, Nw: s.P3 / dl - s.Nw / 12, L: s.Nw / 12 }; } });
}

M.sysdyn = (X, K, B) => {
  let t = 0, run = false, base = [], lp = 0, S = null, SB = null, ck = "", bk = "", lastI = -1, acc = 0;
  const pv = () => [X.p.s, X.p.otp, X.p.intake, X.p.hire], obj = (v) => ({ s: clamp(+v[0], 0, 30) / 100, otm: SY.OTM[clamp(Math.round(+v[1]), 0, 2)], intake: clamp(+v[2], 80, 140), hire: clamp(+v[3], 0, 10) });
  function calc() { const k = pv().join("|"); if (k !== ck) { ck = k; S = syRun(obj(pv())); } const b = base.join("|"); if (b !== bk) { bk = b; SB = base.length ? syRun(obj(base)) : null; } }
  const ix = (tt) => clamp(Math.round(tt / SY.DT), 0, S.n - 1), A = (k, tt = t) => S.a[k][ix(tt)], Sv = (k, tt = t) => S.s[k][ix(tt)];
  // 3D: шалтгаан–үр дагаврын диаграмм (зүүн), 4 нөөцийн сав (баруун)
  K.put(K.plate(16, 7.2, "#d5dce6")); const Y0 = 0.12;
  const ND = B.nodes(SY.NO.map(([id, n, x, z, c]) => ({ id, n, at: [x, z], c })), SY.ED, { bend: 0.25 });
  const lpT = K.text(SY.LP[0][2], { h: 0.3, size: 56, color: "#1e3a8a", bg: "#ffffff" }); K.put(lpT, -3.3, Y0 + 0.02, 3.3); lpT.rotation.x = -Math.PI / 2;
  const TK = [["B", "Ажлын нөөц B", 3000, "#2563eb"], ["F", "Ядаргаа F", 0.6, "#dc2626"], ["C", "Чадавх C", 2, "#0891b2"], ["E", "Илрээгүй алдаа E", 400, "#7c2d12"]].map(([k, n, mx, c], i) => {
    const x = 2.3 + 1.6 * i, z = 0.2, shell = K.put(K.mesh(K.geo("sytank", () => new K.T.CylinderGeometry(0.55, 0.55, 2.6, 28, 1, true).translate(0, 1.3, 0)), X.mat("#cbd5e1", { op: 0.35 })), x, Y0, z);
    const liq = K.put(K.mesh(K.geo("syliq", () => new K.T.CylinderGeometry(0.5, 0.5, 1, 28).translate(0, 0.5, 0)), c), x, Y0, z), lb = K.text(n, { h: 0.24, size: 48, color: "#0f172a", bg: "#ffffff" });
    K.put(lb, x, Y0 + 0.02, z + 0.95); lb.rotation.x = -Math.PI / 2; const vl = K.put(K.text("—", { h: 0.26, size: 48, color: "#0f172a", bg: "#ffffff" }), x, Y0 + 2.95, z);
    return { k, mx, shell, liq, vl };
  });
  const fmtS = (k, v) => (k === "B" || k === "E" ? nfi(v) : nf(v, 2));
  function scene(force) {
    const i = ix(t); if (i === lastI && !force) return; lastI = i; const txt = force || i % 16 === 0 || i >= S.n - 1; // текст, график ~2 Гц (canvas texture-ийг кадр бүрд бүү үүсгэ)
    TK.forEach((q) => { const v = S.s[q.k][i], f = clamp(v / q.mx, 0.004, 1); q.liq.scale.y = 2.6 * f; if (txt) K.setText(q.vl, fmtS(q.k, v)); });
    const on = SY.LP[lp][1];
    SY.NO.forEach(([id]) => ND.state(id, on.includes(id) ? "run" : id === "OT" && A("ot") > 0.02 ? "bad" : id === "FA" && Sv("F") > 0.15 ? "bad" : id === "CA" && Sv("C") < 0.7 ? "bad"
      : id === "CA" && Sv("C") > 1.2 ? "ok" : "idle"));
    if (txt) X.chartCfg({ lines: [{ x: t, c: "#64748b", n: `${nf(t, 0)}-р долоо хоног` }] });
  }
  function chart() {
    const k = ["prod", "B", "C"].includes(X.p.ch) ? X.p.ch : "prod", th = (a) => a.filter((_, j) => j % 4 === 0).map((v, j) => [j, v]);
    const ser = k === "prod" ? [["Бүтээмж", S.a.prod], ["Суурь: бүтээмж", SB?.a.prod]] : k === "B" ? [["Ажлын нөөц B", S.s.B], ["Суурь: B", SB?.s.B]]
      : [["Чадавх C", S.s.C], ["Ядаргаа F", S.s.F], ["Суурь: C", SB?.s.C]];
    const cs = k === "C" ? ["#0891b2", "#dc2626", "#94a3b8"] : ["#2563eb", "#94a3b8"], use = ser.filter((q) => q[1]);
    X.chartCfg({ x: "Долоо хоног", y: k === "prod" ? "Сайн ажил / хүн·долоо хоног" : k === "B" ? "Ажил" : "Индекс", type: "line", xr: [0, SY.T], yr: null,
      lines: [{ x: t, c: "#64748b", n: `${nf(t, 0)}-р долоо хоног` }], series: use.map((q, j) => ({ n: q[0], c: cs[ser.indexOf(q)] ?? cs[j] })) });
    use.forEach((q, j) => X.plotSet(j, th(q[1])));
  }
  function ui() {
    const P = obj(pv()), r = (a, b) => [a, b];
    K.ui(tbl(`${nf(t, 0)}-р долоо хоног (сургалтын зохиомол загвар)`, null, [r("Бодлого", `s = ${pct(P.s, 0)}, ${SY.OTN[clamp(Math.round(X.p.otp), 0, 2)]}, ажил ${P.intake}/7 хоног, +${P.hire} хүн`),
      r("Цагийн дарамт (шаардлагатай / боломжит)", nf(A("pr"), 2)), r("Илүү цаг", pct(A("ot"), 0)), r("Ядаргааны нөлөө fe(F)", nf(A("fe"), 2)), r("Чадавхын нөлөө 1.5·C/(C + 0.5)", nf(A("pf"), 2)),
      r("Алдааны хувь", pct(A("ef"), 1)), r("Гүйцэтгэл / сайн", `${nf(A("comp"), 1)} / ${nf(A("good"), 1)} ажил`)])
      + `<p style="margin:4px 0 0"><b>Тодруулсан гогцоо:</b> ${esc(SY.LP[lp][0])}</p>`
      + (SB ? `<p style="margin:4px 0 0"><b>Суурь:</b> s = ${nf(base[0], 0)} %, ${esc(SY.OTN[clamp(Math.round(base[1]), 0, 2)])}, ажил ${nf(base[2], 0)}, +${nf(base[3], 0)} хүн —`
        + ` 104-р долоо хоногт бүтээмж ${nf(SB.a.prod[SB.n - 1], 2)}, B ${nfi(SB.s.B[SB.n - 1])}.</p>` : ""));
  }
  function verdict() {
    const P = obj(pv()), n = S.n - 1, p0 = S.a.prod[0], p1 = S.a.prod[n], f0 = S.a.fe[0], f1 = S.a.fe[n], c0 = S.a.pf[0], c1 = S.a.pf[n], e0 = S.a.ef[0], e1 = S.a.ef[n];
    const lg = [["чадавх", Math.log(c1 / c0)], ["ядаргаа", Math.log(f1 / f0)], ["алдаа", Math.log((1 - e1) / (1 - e0))]].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
    const wk = S.a.prod.findIndex((v, i) => i > 0 && SB && v > SB.a.prod[i]);
    return `<b>104 долоо хоног дууслаа.</b> Бүтээмж ${nf(p0, 2)} → ${nf(p1, 2)} (${sgn((p1 / p0 - 1) * 100, 0)} %), ажлын нөөц ${nfi(S.s.B[n])}, чадавх ${nf(S.s.C[n], 2)}, ядаргаа ${nf(S.s.F[n], 2)}.<br>`
      + (SB ? `Суурьтай: бүтээмж ${nf(SB.a.prod[SB.n - 1], 2)}${wk > 0 && wk < n ? `; энэ хувилбар ${nf(wk * SY.DT, 0)}-р долоо хоногоос суурийг давсан (муудаад сайжирна)` : ""}.<br>` : "")
      + `<b>Яагаад:</b> өөрчлөлтийн хамгийн том хүчин зүйл — ${lg[0]} (лог хувь ${sgn(lg[1] * 100, 0)} %): `
      + (lg[0] === "чадавх" ? `s = ${pct(P.s, 0)} үед тэнцвэрийн чадавх C* = 26·(0.4·s + 0.012) = ${nf(26 * (0.4 * P.s + 0.012), 2)}; `
        + `${P.s < 0.08 ? "сайжруулалтад цаг гаргахгүй бол чадавх элэгдэж бүтээмж унана" : "сайжруулалт 8 долоо хоногийн хоцрогдлоор чадавхыг өсгөсөн"}.`
        : lg[0] === "ядаргаа" ? `дарамтаас илүү цаг ${pct(S.a.ot[n], 0)} болж ядаргаа fe = ${nf(f1, 2)} хүртэл бууруулсан — R1 гогцоо: ядаргаа → алдаа → дахин хийх ажил → дарамт.`
          : `алдааны хувь ${pct(e0, 1)} → ${pct(e1, 1)}: илрээгүй алдаа 6 долоо хоногийн дараа дахин хийх ажил болж нөөцийг өсгөсөн.`);
  }
  function draw() { calc(); scene(true); chart(); ui(); X.result(t >= SY.T - 1e-9 ? verdict() : null); X.act("run", { n: run ? "Түр зогсоох" : "Тоглуулах", icon: run ? "pause" : "play", on: run }); }
  return {
    title: "Чадавхын занга: нөөц–урсгалын загвар",
    goal: "Ажлын ачаалал, илүү цаг, ядаргаа, алдаа, сайжруулалтад зарцуулах цагийн эргэх холбоог 104 долоо хоногоор загварчилж,"
      + " <b>богино хугацааны шахалт урт хугацаанд бүтээмжийг яагаад унагадгийг</b> туршина.",
    kit: ["Шалтгаан–үр дагаврын диаграмм (9 хувьсагч, бэхжүүлэгч ба тэнцвэржүүлэгч гогцоо)", "4 нөөцийн сав: ажлын нөөц, ядаргаа, чадавх, илрээгүй алдаа", "Суурь хувилбартай харьцуулах график"],
    theory: "<p><b>Нөөц ба урсгал:</b> B′ = ирэх ажил + илэрсэн алдаа − гүйцэтгэл; E′ = гүйцэтгэл·алдааны хувь − E/6; F′ = (илүү цаг − F)/4;"
      + " C′ = 0.4·I + 0.012 − C/26, I′ = (s − I)/8 — сайжруулалт 8 долоо хоногийн хоцрогдолтой, чадавх 26 долоо хоногийн тогтмолоор элэгдэнэ.</p>"
      + "<p><b>Дарамт</b> = (B / 2 долоо хоног) / боломжит гүйцэтгэл; дарамт өндөр бол илүү цаг (бодлогын дээд хүртэл). Ядаргааны нөлөө fe(F) — хүснэгтэн функц"
      + " (шугаман интерполяц), алдааны хувь = 0.06 + 0.35·F + 0.04·(1 − C).</p><p><b>Гогцоо:</b> B1 (тэнцвэржүүлэгч) — илүү цаг гүйцэтгэлийг өсгөж нөөцийг бууруулна;"
      + " R1 (бэхжүүлэгч) — илүү цаг → ядаргаа → алдаа → дахин хийх ажил → нөөц өснө. Сайжруулалтын цаг эхэндээ гүйцэтгэлийг бууруулж, чадавхаар дамжин дараа нь өсгөнө —"
      + " <b>«муудаад сайжирна»</b>. Ажилд авах хоцрогдол — 3-р эрэмбийн гинж (8 долоо хоног), шинэ ажилтан хагас бүтээмжтэй, сургах ачаалалтай. Тооцоо RK4, dt = 0.25.</p>",
    steps: ["Сайжруулалтын цаг s = 0-ээр «Тоглуулах» дарж бүтээмж, чадавх хэрхэн өөрчлөгдөхийг ажиглана.", "«Суурь болгох» дарж энэ хувилбарыг хадгална.",
      "s = 15 % болгоод эхний 12 ба 52 дахь долоо хоногийн бүтээмжийг суурьтай харьцуулна.", "Илүү цагийн бодлого, ажил авах хэмжээ, хүн нэмэхийг өөрчилж нөлөөг харна.",
      "«Гогцоо» товчоор гогцоо бүрийг тодруулж аль нь давамгайлж байгааг тайлбарлана."],
    params: [{ k: "s", n: "Сайжруулалтад зарцуулах цаг s", u: "%", min: 0, max: 30, step: 1, v: 0 },
      { k: "otp", n: "Илүү цагийн бодлого", opts: SY.OTN.map((n, i) => [i, n]), v: 1 }, { k: "intake", n: "Ирэх ажил", u: "ажил/7 хоног", min: 80, max: 140, step: 5, v: 100 },
      { k: "hire", n: "Хүн нэмэх (8 долоо хоногийн хоцрогдол)", u: "хүн", min: 0, max: 10, step: 1, v: 0 },
      { k: "ch", n: "График", opts: [["prod", "Бүтээмж"], ["B", "Ажлын нөөц B"], ["C", "Чадавх ба ядаргаа"]], v: "prod" }],
    actions: [{ k: "run", n: "Тоглуулах", icon: "play", pri: true }, { k: "base", n: "Суурь болгох", icon: "tag" }, { k: "loop", n: "Гогцоо", icon: "eye" }],
    chart: { x: "Долоо хоног", y: "Сайн ажил / хүн·долоо хоног", type: "line", xr: [0, SY.T], series: [{ n: "Бүтээмж", c: "#2563eb" }] },
    cols: ["Хувилбар", "s, %", "Илүү цаг", "Ирэх ажил", "Нэмсэн хүн", "Бүтээмж 12", "Бүтээмж 52", "Бүтээмж 104", "B 104"],
    view: B.stage(16, 7.2, { h: 6 }),
    reset() { t = 0; run = false; base = []; lp = 0; draw(); X.clearRows(); },
    onParam(k) { X.step(k === "s" ? 2 : 3); draw(); },
    onAction(k) {
      if (k === "run") { if (!run && t >= SY.T - 1e-9) t = 0; run = !run; X.step(0); draw(); return; }
      if (k === "base") { base = pv().map(Number); calc(); X.step(1); const P = obj(base);
        X.row([`№${X.rows.length + 1}`, String(Math.round(P.s * 100)), SY.OTN[clamp(Math.round(base[1]), 0, 2)], String(P.intake), String(P.hire), s1(S.a.prod[ix(12)], 2), s1(S.a.prod[ix(52)], 2),
          s1(S.a.prod[S.n - 1], 2), String(Math.round(S.s.B[S.n - 1]))]); X.note("Одоогийн хувилбарыг суурь болгож хүснэгтэд нэмэв"); draw(); return; }
      if (k === "loop") { lp = (lp + 1) % SY.LP.length; K.setText(lpT, SY.LP[lp][2]); X.step(4); const on = SY.LP[lp][1];
        SY.ED.forEach(([a, b]) => { if (on.includes(a) && on.includes(b)) ND.pulse(a, b); }); draw(); }
    },
    tick(dt) { if (!run) return; t = Math.min(SY.T, t + SY.V * dt); if (t >= SY.T) { run = false; draw(); return; } scene(false); acc += dt; if (acc > 0.6) { acc = 0; ui(); } },
    read() {
      calc(); const n = S.n - 1;
      return [["Долоо хоног", `${nf(t, 0)} / ${SY.T}`], ["Ажлын нөөц B", nfi(Sv("B")), "ажил"], ["Бүтээмж", nf(A("prod"), 2), "сайн ажил/хүн·7 хоног"], ["Чадавх C", nf(Sv("C"), 2)],
        ["Ядаргаа F", nf(Sv("F"), 2)], ["Илүү цаг / алдааны хувь", `${pct(A("ot"), 0)} / ${pct(A("ef"), 1)}`], ["104-р долоо хоногийн бүтээмж", nf(S.a.prod[n], 2)],
        ["Суурь (104-р долоо хоног)", SB ? nf(SB.a.prod[SB.n - 1], 2) : "—"]];
    },
    busy: () => run,
    snap: () => ({ t: +t.toFixed(3), run: run ? 1 : 0, base: base.slice(), lp }),
    load(s) {
      if (!s || typeof s !== "object") return; t = clamp(fin(+s.t), 0, SY.T); run = !!s.run && t < SY.T; lp = clamp(Math.round(fin(+s.lp)), 0, SY.LP.length - 1); K.setText(lpT, SY.LP[lp][2]);
      base = Array.isArray(s.base) && s.base.length === 4 && s.base.every((v) => Number.isFinite(+v))
        ? [clamp(Math.round(+s.base[0]), 0, 30), clamp(Math.round(+s.base[1]), 0, 2), clamp(+s.base[2], 80, 140), clamp(Math.round(+s.base[3]), 0, 10)] : [];
      lastI = -1; K.settle(); draw();
    },
  };
};
M.sysdyn.model = { SY, tbl: syTbl, run: syRun };

/* ======================= game — олигополийн тоглоом (Курно) [Т] =======================
   3 пүүс, 10 үе. P = max(0, a − b·ΣQ), a = 120 мянга ₮, b = 0.01, ахиу өртөг c = 30 мянга ₮; ашиг = (P − c)·q (мянга ₮ → ₮). q ∈ [0, 4 000], 50-аар.
   Хамгийн сайн хариу q* = (a − c − b·Q₋ᵢ)/(2b); Курно–Нэш q = (a − c)/(b(n + 1)) = 2 250; тохиролцоо q = (a − c)/(2bn) = 1 500; төгс өрсөлдөөн ΣQ = 9 000 (P = c).
   Өрсөлдөгчийн төрлийг тоглогчийн шийдвэрт (dec.ty) хадгалж, AI нь ӨМНӨХ үеийн world-оос уншина — сонголт дараагийн үеэс хэрэгжинэ. 1-р үед өрсөлдөгчид 2 000.
   Богино хараат — өмнөх үеийн бусдын хэмжээнд хамгийн сайн хариу (3 пүүс хэлбэлзэж болно — жигдрүүлэхгүй); өшөө авах — таны өмнөх үеийн хэмжээг дагана
   (1 500–3 000); тэргүүлэгч — Альфа 4 000 (Штакельбергийн q_L = (a − c)/(2b) = 4 500-ийн хязгаар), Бета — хамгийн сайн хариу.
   HHI = Σ(хувь·100)²; үр ашгийн алдагдал = ½·b·(ΣQ − 9 000)² (төгс өрсөлдөөнөөс). ✓ (node): бүгд 2 250 үед ганцаараа өөрчилж ашгаа өсгөж чадахгүй. */
const OG = { N: 10, a: 120, b: 0.01, c: 30, QM: 4000, TN: ["Та", "Альфа", "Бета"], TY: ["Богино хараат", "Өшөө авах", "Тэргүүлэгч"] };
OG.QPC = (OG.a - OG.c) / OG.b; OG.QN = OG.QPC / 4; OG.QC = OG.QPC / 6;
const ogBR = (Qo) => clamp((OG.a - OG.c - OG.b * Qo) / (2 * OG.b), 0, OG.QM);
const ogFix = (d) => ({ q: rstep(d?.q, 0, OG.QM, 50, 2000), ty: clamp(Math.round(fin(+d?.ty, 0)), 0, 2) });
const ogInit = () => ({ q: [2000, 2000, 2000], ty: 0, cum: [0, 0, 0] });
function ogAI(w, t, i) {
  if (t === 0) return { q: 2000, ty: 0 };
  const oth = w.q.reduce((a, v, j) => a + (j === i ? 0 : v), 0);
  if (w.ty === 1) return { q: clamp(w.q[0], OG.QC, 3000), ty: 0 };
  if (w.ty === 2 && i === 1) return { q: OG.QM, ty: 0 };
  return { q: ogBR(oth), ty: 0 };
}
const ogProfit = (q, Q) => (Math.max(0, OG.a - OG.b * Q) - OG.c) * q;
function ogStep(w, D, t) {
  const q = D.map((d) => clamp(fin(+d.q), 0, OG.QM)), Q = q.reduce((a, v) => a + v, 0), P = Math.max(0, OG.a - OG.b * Q), hhi = Q > 0 ? q.reduce((a, v) => a + (100 * v / Q) ** 2, 0) : 0;
  const dwl = 0.5 * OG.b * (Q - OG.QPC) ** 2, msg = [];
  w.ty = D[0].ty; w.q = q; const out = q.map((v, i) => { const pr = (P - OG.c) * v; w.cum[i] += pr; const oth = Q - v;
    return { q: v, Q, P, oth, br: ogBR(oth), profit: pr / 1000, cum: w.cum[i] / 1000, share: Q > 0 ? v / Q : 1 / 3, hhi, dwl: dwl / 1000 }; });
  if (Math.abs(q[0] - out[0].br) >= 100) msg.push(`Таны хамгийн сайн хариу ${nfi(out[0].br)} байсан (бусад ${nfi(out[0].oth)})`);
  if (P <= OG.c) msg.push("Үнэ ахиу өртгөөс доош — бүгд алдагдалтай");
  return { world: w, out, msg };
}

M.game = (X, K, B) => {
  const TC = [TEAM[0], TEAM[1], TEAM[2]], G = game({ rounds: OG.N, teams: OG.TN, init: ogInit, fix: ogFix, ai: ogAI, step: ogStep });
  const KP = [{ k: "cum", n: "Хуримтлагдсан ашиг", s: "Оноо", f: M6s, u: "сая ₮" }, { k: "profit", n: "Үеийн ашиг", s: "Ашиг", f: M6s, u: "сая ₮" },
    { k: "q", n: "Гаргасан хэмжээ", s: "q", f: (v) => nfi(v), u: "ш" }, { k: "share", n: "Зах зээлийн хувь", s: "Хувь", f: (v) => pct(v, 0), u: "%", cv: (v) => v * 100 },
    { k: "P", n: "Зах зээлийн үнэ", f: (v) => nf(v, 1), u: "мянга ₮" }, { k: "hhi", n: "HHI", f: (v) => nfi(v), u: "" }];
  const R = B.round(G, { unit: "үе", kpis: KP, lead: "cum", show: ["q", "profit", "cum"], at: [-3.4, 0, -3.0], w: 8.2, h: 3.8, y: 1.9, title: "Онооны самбар",
    row: (i) => { const o = G.hist[i].out; return [String(i + 1), String(Math.round(o[0].q)), String(Math.round(o[1].q)), String(Math.round(o[2].q)),
      s1(o[0].P), s1(o[0].profit), String(Math.round(o[0].hhi)), s1(o[0].dwl)]; } });
  // 3D: 3 үйлдвэр, хэмжээний 3D багана, баруун талд үнэ ба эрэлтийн муруйн самбар
  const Y0 = 0.12, XS = [-5.2, 0, 5.2]; K.put(K.plate(16, 7.2, "#d5dce6"));
  const fac = XS.map((x, i) => K.put(B.factory({ c: TC[i] }), x - 1.1, Y0, 0.1));
  const bars = B.bars3d({ n: 3, w: 0.7, d: 0.7, gap: 4.5, h: 2.2, max: OG.QM, colors: TC, at: [0.6, Y0, 0.6], vals: true, fmt: (v) => nfi(v), lh: 0.36 });
  const D = B.dash({ w: 6.2, h: 3.8, at: [4.6, 0, -3.0], y: 1.9, cols: 2, rows: 1, title: "Зах зээл", px: 1200 });
  D.tile(0, 0, 1, 1, (c, x, y, w, h) => { const o = G.out()?.[0];
    B.draw.kpi(c, x, y, w, h, { n: G.t ? `${G.t}-р үеийн үнэ` : "Үнэ (эхлэх)", v: o ? `${nf(o.P, 1)} мянга ₮` : "—", d: o ? o.P - OG.c : NaN, df: o ? `ахиу өртгөөс ${sgn(o.P - OG.c, 1)}` : "",
      spark: G.series("P"), light: o ? (o.P > OG.c ? "ok" : "err") : null }); });
  D.tile(1, 0, 1, 1, (c, x, y, w, h) => { const o = G.out()?.[0];
    B.draw.scatter(c, x, y, w, h, [...(o ? [[o.Q, o.P, 0]] : []), [3 * OG.QN, OG.a - 3 * OG.b * OG.QN, 1], [3 * OG.QC, OG.a - 3 * OG.b * OG.QC, 2]],
      { s: 16, line: [OG.a, -OG.b], xr: [0, 12000], yr: [0, OG.a], xl: "ΣQ", yl: "P", cc: ["#dc2626", "#16a34a", "#7c3aed"], names: ["Одоо", "Нэш", "Тохиролцоо"] }); },
    "Эрэлтийн муруй P = 120 − 0.01·ΣQ");
  const kpiOf = () => (X.p.kpi === "br" || KP.some((q) => q.k === X.p.kpi) ? X.p.kpi : "br");
  function brChart() {
    X.chartCfg({ x: "Бусдын нийт хэмжээ Q₋ᵢ", y: "Таны хэмжээ q", type: "both", xr: [0, 8000], yr: [0, OG.QM], lines: null,
      series: [{ n: "Хариу q*", c: "#94a3b8" }, { n: "Нэш", c: "#16a34a" }, { n: "Тохиролцоо", c: "#7c3aed" }, { n: "Та", c: TC[0] }] });
    X.plotSet(0, [[0, OG.QM], [1000, OG.QM], [9000, 0]]); X.plotSet(1, [[2 * OG.QN, OG.QN]]); X.plotSet(2, [[2 * OG.QC, OG.QC]]); X.plotSet(3, G.hist.map((h) => [h.out[0].oth, h.out[0].q]));
  }
  const chart = () => { const k = kpiOf(); if (k === "br") brChart(); else { X.chartCfg({ yr: undefined, lines: null }); R.chart(k); } };
  const rankMe = () => G.rank("cum").indexOf(0) + 1;
  function ui() {
    const w = G.world, P = ogFix(X.p), oth = G.t ? w.q[1] + w.q[2] : 4000, br = ogBR(oth), Qx = P.q + oth, Px = Math.max(0, OG.a - OG.b * Qx);
    K.ui(tbl("Шийдвэрийн тооцоо (сургалтын зохиомол өгөгдөл)", null, [["Өрсөлдөгчдийн өмнөх үеийн нийт хэмжээ", nfi(oth)], ["Түүнд хамгийн сайн хариу q*", nfi(br)],
      ["Таны q ба тэд ижил хэвээр бол үнэ", `${nf(Px, 1)} мянга ₮`], ["Тэгвэл таны ашиг", M6(ogProfit(P.q, Qx) / 1000)], ["Курно–Нэш / тохиролцоо / төгс өрсөлдөөн", "2 250 / 1 500 / 3 000 ш"],
      ["Өрсөлдөгчийн төрөл (дараагийн үеэс)", OG.TY[P.ty]]]) + (G.t ? `<p style="margin:4px 0 0">Одоо хэрэгжиж буй төрөл: <b>${esc(OG.TY[w.ty])}</b>.</p>` : ""));
  }
  function verdict() {
    const H = G.hist.map((h) => h.out), me = H.map((o) => o[0]), n = me.length, last = me[n - 1], rk = rankMe(), avg = (f) => me.reduce((a, o) => a + f(o), 0) / n;
    const aq = avg((o) => o.q), ab = avg((o) => o.br), gap = avg((o) => (ogProfit(o.br, o.oth + o.br) - ogProfit(o.q, o.Q)) / 1000);
    const osc = H.slice(1).reduce((a, o, i) => a + Math.abs(o[1].q - H[i][1].q), 0) / Math.max(1, n - 1);
    const tys = G.my.map((d) => d.ty), mt = [0, 1, 2].sort((a, b) => tys.filter((v) => v === b).length - tys.filter((v) => v === a).length || a - b)[0];
    const why = mt === 1 && aq <= OG.QC * 1.1 ? `«Өшөө авах» өрсөлдөгчид таны хэмжээг дагадаг тул ≈ 1 500 гаргаснаар бүгд тохиролцооны үнэ ${nf(OG.a - OG.b * 3 * OG.QC, 0)} мянга ₮ орчимд байсан —`
      + ` далд тохиролцоо нэг үед ашигтай хазайлтаас урт хугацаанд их ашиг өгнө.`
      : mt === 2 ? `Альфа 4 000 гаргаж тэргүүлсэн: түүнд хамгийн сайн хариу (a − c − b·(4 000 + q_Бета))/(2b) ≈ ${nfi(ogBR(OG.QM + ogBR(OG.QM + 1700)))} — тэргүүлэгчийн давуу тал.`
        : `таны дундаж q ${nfi(aq)} нь хамгийн сайн хариуны дундаж ${nfi(ab)}-аас ${sgn(aq - ab, 0)}; хазайлтаас үе бүр ≈ ${esc(M6(gap))} алдсан`
          + `${osc > 150 ? `; богино хараат өрсөлдөгчид үе бүр дунджаар ${nfi(osc)} ш хэлбэлзсэн (налуу −½ тул сааран Нэш рүү ойртоно)` : ""}.`;
    return `<b>10 үе дууслаа: ${rk}-р байр.</b> Хуримтлагдсан ашиг ${esc(M6(last.cum))}; Нэшийн жишиг 10 × ${esc(M6(ogProfit(OG.QN, 3 * OG.QN) / 1000))},`
      + ` тохиролцоо 10 × ${esc(M6(ogProfit(OG.QC, 3 * OG.QC) / 1000))}.<br>Сүүлийн үе: үнэ ${nf(last.P, 1)} мянга ₮, HHI ${nfi(last.hhi)}, үр ашгийн алдагдал ${esc(M6(last.dwl))}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) { const o = G.out(); bars.set(o ? o.map((q) => q.q) : [2000, 2000, 2000], OG.TN); if (now) bars.settle(); fac.forEach((f, i) => f.smoke(!o || o[i].q > 0));
    R.refresh(); chart(); R.rows(); D.dirty(); ui(); X.result(G.done ? verdict() : null); }
  return {
    title: "Олигополийн тоглоом (Курно–Нэш)",
    goal: "Гурван пүүстэй зах зээлд 10 үе гаргах хэмжээгээ сонгоно. Хамгийн сайн хариу, <b>Курно–Нэшийн тэнцвэр</b>, далд тохиролцоог өрсөлдөгчийн"
      + " өөр стратегитай туршиж, <b>хуримтлагдсан ашгаараа</b> тэргүүлэхийг зорино.",
    kit: ["3 үйлдвэр ба гаргасан хэмжээний 3D багана", "Онооны самбар", "Үнэ ба эрэлтийн муруйн самбар", "Хамгийн сайн хариуны график"],
    theory: "<p><b>Эрэлт:</b> P = a − b·ΣQ (a = 120 мянга ₮, b = 0.01), ахиу өртөг c = 30. Пүүс i-ийн ашиг π = (P − c)·q<sub>i</sub>.</p>"
      + "<p><b>Хамгийн сайн хариу:</b> ∂π/∂q = 0 → q* = (a − c − b·Q<sub>−i</sub>) / (2b) — бусад их гаргах тусам та бага гаргана (налуу −½).</p>"
      + "<p><b>Курно–Нэш:</b> бүгд нэгэн зэрэг хамгийн сайн хариу өгвөл q = (a − c) / (b(n + 1)) = 2 250, P = 52.5. <b>Тохиролцоо</b> (монополь хуваах):"
      + " q = (a − c)/(2bn) = 1 500, P = 75 — гэвч ганцаараа хазайх нь ашигтай (хоригдлын бэрхшээл). <b>Төгс өрсөлдөөн:</b> P = c, ΣQ = 9 000.</p>"
      + "<p><b>HHI</b> = Σ(хувь·100)<sup>2</sup> (3 тэнцүү пүүс → 3 333). Үр ашгийн алдагдал = ½·b·(ΣQ − 9 000)<sup>2</sup>.</p>",
    steps: ["Хажуугийн самбараас өрсөлдөгчдийн өмнөх үеийн хэмжээ ба хамгийн сайн хариуг уншина.", "Хэмжээ q ба өрсөлдөгчийн төрлөө сонгоод «Үеийг явуулах» дарна.",
      "Графикийг «Хамгийн сайн хариу» болгож замналаа Нэшийн цэгтэй харьцуулна.", "«Өшөө авах» төрөлтэй тохиролцооны (1 500) хэмжээг туршина.", "10 үеийг дуусгаж дүгнэлтийг уншина."],
    params: [{ k: "q", n: "Гаргах хэмжээ q", u: "ш", min: 0, max: OG.QM, step: 50, v: 2000 }, { k: "ty", n: "Өрсөлдөгчийн төрөл", opts: OG.TY.map((n, i) => [i, n]), v: 0 },
      { k: "kpi", n: "График", opts: [["br", "Хамгийн сайн хариу (q, Q₋ᵢ)"], ...KP.map((q) => [q.k, q.n])], v: "br" }],
    actions: R.actions,
    chart: { x: "Бусдын нийт хэмжээ Q₋ᵢ", y: "Таны хэмжээ q", type: "both", xr: [0, 8000], yr: [0, OG.QM], series: [{ n: "Хамгийн сайн хариу", c: "#94a3b8" }] },
    cols: ["Үе", "Та, q", "Альфа, q", "Бета, q", "Үнэ, мян₮", "Таны ашиг, сая₮", "HHI", "Алдагдал, сая₮"],
    view: B.stage(16, 7.2, { h: 6 }),
    reset() { G.reset(seed0()); draw(true); },
    onParam(k) { if (k === "kpi") { chart(); X.step(2); } else { X.step(k === "ty" ? 3 : 0); ui(); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(ogFix(X.p)); X.step(0); X.step(1); if (G.done) X.step(4); draw(false);
        X.note(`${G.t}-р үе: үнэ ${nf(o[0].P, 1)} мянга ₮, ашиг ${M6(o[0].profit)}, байр ${rankMe()}/3`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах үе алга"); return; } draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    read() {
      const o = G.out(), w = G.world;
      return [["Үе", `${G.t} / ${OG.N}`], ["Үнэ", o ? `${nf(o[0].P, 1)} мянга ₮` : "—"], ["Таны ашиг (сүүлийн үе)", o ? M6(o[0].profit) : "—"],
        ["Хуримтлагдсан ашиг", M6(w.cum[0] / 1000)], ["HHI", o ? nfi(o[0].hhi) : "—"], ["Үр ашгийн алдагдал", o ? M6(o[0].dwl) : "—"],
        ["Хамгийн сайн хариу (одоо)", nfi(ogBR(G.t ? w.q[1] + w.q[2] : 4000)), "ш"], ["Байр", G.t ? `${rankMe()} / 3` : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else chart(); },
  };
};
M.game.model = { OG, br: ogBR, fix: ogFix, init: ogInit, ai: ogAI, step: ogStep, profit: ogProfit };

/* ======================= service — үйлчилгээний чанар ба харилцагч хадгалалт [Т, ганц баг + жишиг] =======================
   8 улирал; «Жишиг» — тогтмол бодлоготой (9 ажилтан, 16 цаг сургалт, 50 % стандарт, 15 сая гомдол, 20 % өөртөө үйлчлэх) харьцуулах шугам; хоёуланд ижил эрэлтийн шок.
   Хандалт λ = N·1.2·(1 − 0.8·ss)/600 цаг·шок·(1 + 0.6·(1 − FCR)) (шийдэгдээгүй асуудал дахин залгана); AHT = 8 мин·(1 − 0.25·std)·(1 + 0.3·e^(−ур чадвар/10));
   хүлээлт = mmc(λ, 60/AHT, ажилтан) — тогтворгүй бол 60 мин-д тайрч «хэт ачаалал». FCR = 0.5 + 0.38·(1 − e^(−ур чадвар/12)) + 0.06·std.
   Ойлголт (1–7): найдвартай 1 + 6·FCR·(0.8 + 0.2·ES); хариу үйлдэл 1 + 6·e^(−Wq/6); баталгаа 2 + 4.5·(1 − e^(−ур/12))·(0.85 + 0.15·ES); эмпати 6.2 − 2.4ρ − 1.4·std + 0.6·ES;
   биет орчин 4 + 2.2·ss/0.6. Зөрүү = хүлээлт − ойлголт; хүлээлт′ = 0.7·хүлээлт + 0.3·ойлголт + 0.05 (туршлагаар шилжиж, аажмаар өснө).
   CSAT = 0.62 − 0.18·дундаж зөрүү (+ гомдол барагдуулалт 0.12·(1 − e^(−төсөв/15))·(1 − CSAT)); NPS = 220·CSAT − 120; алдах хувь = 0.13 − 0.12·CSAT (+4 пункт хэт ачаалалд) ∈ [1 %, 40 %];
   шинэ харилцагч = 5 %·N·(1 + NPS/150). CLV = сарын орлого 25 мянга ₮·маржин 40 % / сарын алдах хувь.
   Оноо (тодорхойлолтод нэмсэн) — үнэ цэнэ = хуримтлагдсан ашиг + харилцагчийн капитал N·CLV: 8 улиралд хадгалалтын үр нөлөө ашигт бүрэн орж амждаггүй тул.
   Ажилтны сэтгэл ханамж ES ↔ эргэц (0.16 − 0.14·ES) ↔ ур чадвар ↔ чанар. */
const SV = { N: 8, H: 600, CR: 1.2, AHT: 8, WAGE: 9, ARPU: 25, MG: 0.4, N0: 20000, TN: ["Та", "Жишиг"], DN: ["Найдвартай", "Хариу үйлдэл", "Баталгаа", "Эмпати", "Биет орчин"],
  P: [["staff", "Ажилтны тоо", "хүн", 4, 20, 1, 8], ["train", "Сургалт", "цаг/хүн", 0, 40, 2, 8], ["std", "Процессын стандартчилал", "%", 0, 100, 10, 30],
    ["comp", "Гомдол барагдуулах төсөв", "сая ₮/улирал", 0, 50, 5, 10], ["ss", "Өөртөө үйлчлэх суваг", "%", 0, 60, 5, 10]], REF: { staff: 9, train: 16, std: 50, comp: 15, ss: 20 } };
const svFix = (d) => { const o = {}; for (const [k, , , a, b, s, v] of SV.P) o[k] = rstep(d?.[k], a, b, s, v); return o; };
const svInit = () => ({ tm: SV.TN.map(() => ({ N: SV.N0, E: [5.2, 5, 5, 5.2, 4.8], ES: 0.6, sk: 12, cum: 0 })) });
function svStep(w, D, t, R) {
  const eps = clamp(1 + 0.06 * R.g(), 0.85, 1.15), msg = [];
  const out = w.tm.map((q, i) => {
    const d = D[i], ss = d.ss / 100, std = d.std / 100, fcr = clamp(0.5 + 0.38 * (1 - Math.exp(-q.sk / 12)) + 0.06 * std, 0.3, 0.97);
    const lam = q.N * SV.CR * (1 - 0.8 * ss) / SV.H * eps * (1 + 0.6 * (1 - fcr)), aht = SV.AHT * (1 - 0.25 * std) * (1 + 0.3 * Math.exp(-q.sk / 10)), Q = mmc(lam, 60 / aht, d.staff);
    const ov = !Q.ok, wq = ov ? 60 : Math.min(60, Q.wq * 60), rho = ov ? 1 : Q.rho, lq = ov ? 40 : Q.lq;
    const P = [1 + 6 * fcr * (0.8 + 0.2 * q.ES), 1 + 6 * Math.exp(-wq / 6), 2 + 4.5 * (1 - Math.exp(-q.sk / 12)) * (0.85 + 0.15 * q.ES), 6.2 - 2.4 * rho - 1.4 * std + 0.6 * q.ES,
      4 + 2.2 * ss / 0.6].map((v) => clamp(v, 1, 7));
    const E = q.E.slice(), gap = E.map((e, j) => e - P[j]), mg = gap.reduce((a, v) => a + v, 0) / 5, c0 = clamp(0.62 - 0.18 * mg, 0.02, 0.98);
    const csat = clamp(c0 + 0.12 * (1 - Math.exp(-d.comp / 15)) * (1 - c0), 0, 1), nps = clamp(220 * csat - 120, -100, 100), churn = clamp(0.13 - 0.12 * csat + (ov ? 0.04 : 0), 0.01, 0.4);
    const rev = q.N * SV.ARPU * 3 / 1000, cost = d.staff * SV.WAGE + d.staff * d.train * 0.06 + 40 * std + d.comp + 150 * ss, profit = SV.MG * rev - cost;
    const N0 = q.N; q.N = Math.max(0, q.N * (1 - churn) + 0.05 * q.N * Math.max(0, 1 + nps / 150)); q.cum += profit;
    q.ES = 0.6 * q.ES + 0.4 * clamp(0.7 - 0.6 * Math.max(0, rho - 0.7) + 0.25 * (1 - Math.exp(-d.train / 15)) - 0.15 * std + 0.1 * (csat - 0.5), 0, 1);
    const to = clamp(0.16 - 0.14 * q.ES, 0.02, 0.3); q.sk = (1 - to) * 0.75 * q.sk + 0.5 * d.train; q.E = E.map((e, j) => clamp(0.7 * e + 0.3 * P[j] + 0.05, 1, 7));
    if (i === 0 && ov) msg.push(`Хэт ачаалал: ρ ≥ 1 — хүлээлтийг 60 мин-д тайрав, алдах хувь +4 пункт`);
    const clv = SV.ARPU * SV.MG / (churn / 3);
    return { N: N0, N1: q.N, lam, aht, wq, rho, lq, ov: ov ? 1 : 0, fcr, P, E, gap, csat, nps, churn, clv, rev, profit, cum: q.cum, val: q.cum + q.N * clv / 1000, es: q.ES, to, sk: q.sk };
  });
  return { world: w, out, msg };
}

M.service = (X, K, B) => {
  const G = game({ rounds: SV.N, teams: SV.TN, init: svInit, fix: svFix, ai: () => ({ ...SV.REF }), step: svStep });
  const KP = [{ k: "val", n: "Үнэ цэнэ = ашиг + харилцагчийн капитал", s: "Үнэ цэнэ", f: M6s, u: "сая ₮" }, { k: "cum", n: "Хуримтлагдсан ашиг", s: "Ашиг", f: M6s, u: "сая ₮" },
    { k: "nps", n: "NPS", s: "NPS", f: (v) => nf(v, 0), u: "" },
    { k: "churn", n: "Алдах хувь (улиралд)", s: "Алдах", f: (v) => pct(v, 1), u: "%", cv: (v) => v * 100, up: false },
    { k: "clv", n: "Харилцагчийн насан туршийн үнэ цэнэ", s: "CLV", f: (v) => money(v * 1000), u: "мянга ₮" },
    { k: "N1", n: "Харилцагчийн тоо", f: (v) => nfi(v), u: "" }, { k: "wq", n: "Дундаж хүлээлт", f: (v) => `${nf(v, 1)} мин`, u: "мин", up: false }];
  const R = B.round(G, { unit: "улирал", kpis: KP, lead: "val", show: ["nps", "churn", "val"], at: [-3.7, 0, -3.1], w: 7.4, h: 3.6, y: 2.1, title: "Та ба жишиг",
    row: (i) => { const o = G.hist[i].out[0]; return [String(i + 1), String(Math.round(o.N1)), s1(o.wq), s1(o.fcr * 100), s1(o.nps), s1(o.churn * 100), String(Math.round(o.clv)), s1(o.profit)]; } });
  // 3D: үйлчилгээний танхим — 10 цонхтой лангуу, ажилтан (1 дүрс = 1 эсвэл 2 ажилтан), дараалал (дундаж хүлээж буй хүн), өөртөө үйлчлэх терминал; ард нь самбар
  const Y0 = 0.12; K.put(K.plate(16, 7.2, "#d5dce6"));
  const ct = K.put(B.counter({ w: 7.2, slots: 10 }), -1, Y0, -0.7), staff = Array.from({ length: 10 }, (_, i) => { const p = ct.srv(i); return K.put(K.person({ c: "#0f766e" }), -1 + p[0], Y0, -0.7 + p[2], 0, 0.8); });
  const kio = Array.from({ length: 6 }, (_, i) => K.put(K.sculpt("svkiosk", (s) => s.box(0.5, 1.2, 0.4, 0, 0, 0, "#334155").box(0.4, 0.3, 0.04, 0, 0.8, 0.21, "#38bdf8")),
    4.4 + (i % 3) * 0.8, Y0, 1.0 + Math.floor(i / 3) * 1.2));
  const crowd = B.crowd(24, { palette: ["#2563eb", "#e11d48", "#16a34a", "#ca8a04"], s: 0.8 }), ovT = K.text("Хэт ачаалал", { h: 0.42, size: 64, color: "#ffffff", bg: "#b91c1c" });
  K.put(ovT, -1, 2.1, -0.9);
  const D = B.dash({ w: 6.6, h: 3.6, at: [4.3, 0, -3.1], y: 2.1, cols: 2, rows: 1, title: "Үйлчилгээний чанар", px: 1200 });
  D.tile(0, 0, 1, 1, (c, x, y, w, h) => { const o = G.out()?.[0];
    B.draw.radar(c, x, y, w, h, { axes: SV.DN, series: o ? [{ n: "Хүлээлт", v: o.E, c: "#94a3b8" }, { n: "Ойлголт", v: o.P, c: "#2563eb" }] : [{ n: "Хүлээлт", v: G.world.tm[0].E, c: "#94a3b8" }] },
      { max: 7, s: 16 }); }, "5 хэмжээс (1–7)");
  D.tile(1, 0, 1, 1, (c, x, y, w, h) => { const o = G.out()?.[0];
    B.draw.kpi(c, x, y, w, h, { n: "NPS", v: o ? nf(o.nps, 0) : "—", d: o ? o.nps - G.out()[1].nps : NaN, df: o ? `жишгээс ${sgn(o.nps - G.out()[1].nps, 0)}` : "", spark: G.series("nps"),
      light: o ? (o.nps >= 20 ? "ok" : o.nps >= 0 ? "warn" : "err") : null }); }, "Санал болгох индекс");
  const kpiOf = () => (X.p.kpi === "gap" || KP.some((q) => q.k === X.p.kpi) ? X.p.kpi : "nps");
  function chart() {
    const k = kpiOf(); if (k !== "gap") { X.bars(null); X.chartCfg({ yr: undefined, lines: null }); R.chart(k); return; }
    const o = G.out()?.[0]; X.chartCfg({ x: "SERVQUAL хэмжээс", y: "Зөрүү = хүлээлт − ойлголт", type: "line", series: [], xr: null, yr: null, lines: [{ y: 0, c: "#94a3b8" }] });
    X.bars(o ? SV.DN.map((n, j) => [n, r1(o.gap[j] * 10) / 10, o.gap[j] > 0 ? "#dc2626" : "#16a34a"]) : null);
  }
  function scene() {
    const o = G.out()?.[0], P = svFix(X.p), n = P.staff, k = n > 10 ? Math.ceil(n / 2) : n; staff.forEach((m, i) => { m.g.visible = i < k; }); kio.forEach((m, i) => { (m.g || m).visible = i < Math.round(P.ss / 10); });
    ovT.visible = !!o?.ov; const nq = o ? (o.ov ? 24 : clamp(Math.round(o.lq * 2), 0, 24)) : 0;
    for (let i = 0; i < 24; i++) { if (i >= nq) { crowd.hide(i); continue; } crowd.set(i, -3.8 + (i % 12) * 0.5, 0.85 + Math.floor(i / 12) * 0.6, Math.PI, i % 4); }
  }
  function ui() {
    const P = svFix(X.p), q = G.world.tm[0], lam = q.N * SV.CR * (1 - 0.8 * P.ss / 100) / SV.H, aht = SV.AHT * (1 - 0.25 * P.std / 100) * (1 + 0.3 * Math.exp(-q.sk / 10)), mq = mmc(lam, 60 / aht, P.staff);
    const cost = P.staff * SV.WAGE + P.staff * P.train * 0.06 + 40 * P.std / 100 + P.comp + 150 * P.ss / 100;
    K.ui(tbl(`${G.done ? "Эцсийн төлөв" : `${G.t + 1}-р улирлын төлөвлөгөө`} (сургалтын зохиомол өгөгдөл)`, null, [["Харилцагч", nfi(q.N)],
      ["Хандалт (давтан залгалтгүй)", `${nf(lam, 1)} / цаг`], ["Дундаж үйлчилгээ AHT", `${nf(aht, 1)} мин`],
      ["Ачаалал ρ = λ·AHT / (60·ажилтан)", mq.ok ? pct(mq.rho, 0) : "≥ 100 % — хэт ачаалал"], ["Хүлээлт (M/M/c)", mq.ok ? `${nf(Math.min(60, mq.wq * 60), 1)} мин` : "60 мин (тайрсан)"],
      ["Ур чадвар / ажилтны сэтгэл ханамж", `${nf(q.sk, 1)} / ${pct(q.ES, 0)}`], ["Улирлын зардал", M6(cost)]]));
  }
  function verdict() {
    const me = G.hist.map((h) => h.out[0]), rf = G.hist.map((h) => h.out[1]), last = me[me.length - 1], lr = rf[rf.length - 1], gs = SV.DN.map((_, j) => me.reduce((a, o) => a + o.gap[j], 0) / me.length);
    let k = 0; gs.forEach((g, j) => { if (g > gs[k]) k = j; }); const ov = me.filter((o) => o.ov).length, aw = me.reduce((a, o) => a + o.wq, 0) / me.length, af = me.reduce((a, o) => a + o.fcr, 0) / me.length;
    const ex = [`эхний хандалтаар шийдсэн хувь дунджаар ${pct(af, 0)} — сургалт (ур чадвар) ба стандартчилалаар өснө; шийдэгдээгүй асуудал дахин залгаж ачааллыг нэмсэн.`,
      `дундаж хүлээлт ${nf(aw, 1)} мин${ov ? `, ${ov} улиралд хэт ачаалал (ρ ≥ 1)` : ""} — хариу үйлдэл 1 + 6·e<sup>−Wq/6</sup> тул хүлээлт бүр мэдрэгдэнэ.`,
      `ажилтны ур чадвар ${nf(last.sk, 1)}, эргэц улиралд ${pct(last.to, 0)} — сургалтгүй бол ур чадвар эргэцээр алдагдана.`,
      `ачаалал ρ ${pct(last.rho, 0)} ба стандартчилал эмпатийг бууруулдаг (6.2 − 2.4ρ − 1.4·std).`, `өөртөө үйлчлэх суваг бага тул биет орчны ойлголт хүлээлтээс доогуур.`];
    return `<b>8 улирал дууслаа.</b> Үнэ цэнэ ${esc(M6(last.val))} (жишиг ${esc(M6(lr.val))}) = ашиг ${esc(M6(last.cum))} + харилцагчийн капитал ${esc(M6(last.val - last.cum))};`
      + ` NPS ${nf(last.nps, 0)} (жишиг ${nf(lr.nps, 0)}),`
      + ` алдах хувь ${pct(last.churn, 1)}, CLV ${esc(money(last.clv * 1000))}, харилцагч ${nfi(last.N1)}.<br>`
      + `<b>Яагаад:</b> дундаж зөрүү хамгийн их нь «${SV.DN[k]}» (${nf(gs[k], 2)} оноо): ${ex[k]}`;
  }
  function draw(now) { scene(); if (now) crowd.settle(); R.refresh(); chart(); R.rows(); D.dirty(); ui(); X.result(G.done ? verdict() : null); }
  const pdef = (q) => ({ k: q[0], n: q[1], u: q[2], min: q[3], max: q[4], step: q[5], v: q[6] });
  return {
    title: "Үйлчилгээний чанар ба харилцагч хадгалалт",
    goal: "Үйлчилгээний төвийн ажилтан, сургалт, стандартчилал, гомдол барагдуулалт, өөртөө үйлчлэх сувгийг 8 улирал шийдэж, <b>чанарын 5 хэмжээсийн зөрүү → NPS →"
      + " харилцагч алдах → ашиг</b> гинжийг жишиг бодлоготой харьцуулна.",
    kit: ["Үйлчилгээний танхим: 10 цонхтой лангуу, ажилтан, дараалал, өөртөө үйлчлэх терминал", "Та ба жишгийн онооны самбар", "5 хэмжээсийн radar (хүлээлт ба ойлголт)", "NPS самбар"],
    theory: "<p><b>Дараалал:</b> M/M/c — λ = хандалт/цаг, μ = 60/AHT, ρ = λ/(cμ); ρ ≥ 1 бол дараалал хязгааргүй өснө (энд 60 мин-д тайрч «хэт ачаалал»)."
      + " Эрланг C-ээр W<sub>q</sub> = P<sub>w</sub> / (cμ − λ). Эхний хандалтаар шийдэгдээгүй асуудал дахин залгаж λ-г өсгөнө.</p>"
      + "<p><b>SERVQUAL:</b> найдвартай, хариу үйлдэл, баталгаа, эмпати, биет орчин — зөрүү = хүлээлт − ойлголт; хүлээлт өмнөх туршлагаар шилжинэ.</p>"
      + "<p><b>Үйлчилгээ–ашгийн гинж:</b> ажилтны сэтгэл ханамж ↔ эргэц ↔ ур чадвар → чанар → сэтгэл ханамж → NPS = 220·CSAT − 120 → алдах хувь ↓, ам дамжсан шинэ харилцагч ↑."
      + " <b>CLV</b> = сарын орлого·маржин / сарын алдах хувь; <b>үнэ цэнэ</b> = хуримтлагдсан ашиг + N·CLV (харилцагчийн капитал).</p>",
    steps: ["Хажуугийн самбараас ачаалал ρ ба хүлээлтийг уншиж ажилтны тоогоо тавина.", "Сургалт, стандартчилал, гомдлын төсөв, өөртөө үйлчлэх сувгийг сонгоод «Үеийг явуулах» дарна.",
      "Radar-аас аль хэмжээсийн зөрүү их байгааг олж дараагийн улиралд засна.", "Графикаар NPS, алдах хувь, CLV-г жишигтэй харьцуулна.", "8 улирлыг дуусгаж дүгнэлтийг уншина."],
    params: [...SV.P.map(pdef), { k: "kpi", n: "График", opts: [...KP.map((q) => [q.k, q.n]), ["gap", "SERVQUAL зөрүү (сүүлийн улирал)"]], v: "nps" }],
    actions: R.actions,
    chart: { x: "Улирал (1–8)", y: "NPS", type: "both", series: SV.TN.map((n, i) => ({ n, c: TEAM[i] })), xr: [1, SV.N] },
    cols: ["Улирал", "Харилцагч", "Хүлээлт, мин", "FCR, %", "NPS", "Алдах, %", "CLV, мян₮", "Ашиг, сая₮"],
    view: B.stage(16, 7.2, { h: 6 }),
    reset() { G.reset(seed0()); draw(true); },
    onParam(k) { if (k === "kpi") { chart(); X.step(3); } else { X.step(k === "staff" ? 0 : 1); ui(); scene(); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(svFix(X.p)); X.step(0); X.step(1); X.step(2); if (G.done) X.step(4); draw(false);
        X.note(`${G.t}-р улирал: NPS ${nf(o[0].nps, 0)} (жишиг ${nf(o[1].nps, 0)}), хүлээлт ${nf(o[0].wq, 1)} мин, ашиг ${M6(o[0].profit)}`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах улирал алга"); return; } draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    read() {
      const o = G.out()?.[0], r = G.out()?.[1], q = G.world.tm[0];
      return [["Улирал", `${G.t} / ${SV.N}`], ["Харилцагч", nfi(q.N)], ["Хүлээлт / ачаалал", o ? `${nf(o.wq, 1)} мин / ${o.ov ? "хэт ачаалал" : pct(o.rho, 0)}` : "—"],
        ["NPS", o ? nf(o.nps, 0) : "—"], ["Алдах хувь (улиралд)", o ? pct(o.churn, 1) : "—"], ["CLV", o ? money(o.clv * 1000) : "—"], ["Үнэ цэнэ (ашиг + капитал)", o ? M6(o.val) : "—"],
        ["Жишигээс (үнэ цэнэ)", o ? M6(o.val - r.val) : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else chart(); },
  };
};
M.service.model = { SV, fix: svFix, init: svInit, step: svStep };

BIZ.engine("mgt", M);
})();
