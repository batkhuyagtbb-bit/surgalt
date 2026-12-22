/* surgalt.mn — лабораторийн хөдөлгүүр «mkt» (Маркетинг). Нийтлэг kit: lab-sim-bizk.js (SGBizKit) ← lab-sim-itk.js (SGLabKit).
   Туршилтын гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-bizk.js-ийн толгойд; дүрэм — tools/labdev/plan/spec-00-common.txt, spec-W3-mkt-prl.txt.
   digital — [Т] дижитал маркетинг: 8 долоо хоног, 4 зар сурталчлагч, хайлтын зарын дуудлага, хайлтын оновчлол, сошиал, имэйл
   mix     — [Ш/О] маркетингийн холимог: 4 сегментийн хэсэгчилсэн ашигтай байдал, олон гишүүнт логит, каннибалчлал
   strat   — [Т] брэндийн юүлүүр: 8 улирал, 4 брэнд, сурталчилгааны хуримтлагдах нөлөө, промо ба жишиг үнэ
   shelf   — [О] планограмм: 4 түвшин × 12 нүд, 10 бараа, тасалдал, шунахай ба хос солилтын хайлт
   rfm     — [Ш] RFM сегмент, когорт, CLV, кампанит ажлын нэмэгдэл орлого
   web     — [Ш] веб аналитик: юүлүүр, хамаарлын 5 загвар, A/B тест ба «шагайх» алдаа
   Бүтэц: горим бүр өөрийн «===== нэр =====» хэсэгт — цэвэр загвар + M.<нэр> = (X, K, B) => инстанс; цэвэр загварыг M.<нэр>.model-д хавсаргана.
   Брэнд, платформын нэр бичихгүй: «хайлтын зар», «сошиал суваг» гэх мэт ерөнхий нэр. Өгөгдөл бүгд seed-ээс (сургалтын зохиомол өгөгдөл). */
(() => {
"use strict";
const KIT = window.SGLabKit, BIZ = window.SGBizKit; if (!KIT || !BIZ) return;
const { clamp, fin, nf, nfi, pack, keep, seed0, esc, tx, rr, meter, table, heat, ramp, mixc } = KIT;
const { rx, hash, st, money, pct, sgn, game, mnl, TEAM } = BIZ;
const M = {}, TN = ["Та", "Альфа", "Бета", "Гамма"], M6s = (v) => money(v, "").replace(/ $/, ""), sum = (a) => a.reduce((s, v) => s + v, 0);
// хажуугийн самбарын жижиг хүснэгт (утгуудыг esc-ээр)
const tr = (cells, b) => `<tr${b ? ' style="font-weight:800;border-top:1px solid #cbd5e1"' : ""}>${cells.map((c, i) => `<td${i ? ' style="text-align:right;white-space:nowrap"' : ""}>${esc(c)}</td>`).join("")}</tr>`;
const tb = (cap, head, rows) => `<table style="width:100%;border-collapse:collapse;margin:6px 0;font-size:13px"><caption style="text-align:left;font-weight:800;padding:2px 0">${esc(cap)}</caption>`
  + (head ? `<tr>${head.map((h, i) => `<th style="text-align:${i ? "right" : "left"};color:#475569;font-weight:700">${esc(h)}</th>`).join("")}</tr>` : "") + rows.join("") + "</table>";
const sh4 = (a) => { const t = sum(a); return t > 0 ? a.map((v) => v / t) : a.map(() => 1 / a.length); }; // хуваарь 0 → тэнцүү
const cylG = (K) => K.geo("mktcyl", () => new K.T.CylinderGeometry(1, 1, 1, 32).translate(0, 0.5, 0));
const floorTxt = (K, s, x, z, h = 0.3, c = "#1e293b", y = 0.13) => { const t = K.text(s, { h, size: 56, color: c }); t.rotation.x = -Math.PI / 2; t.position.set(x, y, z); K.root.add(t); return t; };

/* ======================= digital — дижитал маркетингийн симуляц [Т] =======================
   Долоо хоногийн төсөв 20 сая ₮ 4 сувагт. Хайлтын зар: эрэмбэ = үнийн санал × QS, байрын CTR = [7, 4, 2.5, 1.5] %·QS/7, CPC = доод өрсөлдөгчийн
   эрэмбэ / QS + 10 ₮ (хоёрдугаар үнэ, үнийн саналаас ихгүй); сүүлчийнх нь нөөц эрэмбэ (600)-аар. QS аажим өснө: QS′ = QS + 0.35·(зорилт − QS).
   Төсөв дуусвал сэтгэгдэл тасарна (үйлчлэх хувь f = min(1, төсөв / боломжит зардал)). Хайлтын оновчлол: 3 долоо хоногийн хоцрогдол, S = 0.95·S + I.
   Сошиал: ханалт cap·(1 − e^(−imp/cap)), ядаргаа CTR·0.92^нас. Имэйл: бүртгэлээс гарах 0.4 %·f^1.6 нэг илгээлтэд. Сургалтын жишээ коэффициентүүд. */
const DG = { N: 8, BUD: 20e6, Q: [300000, 140000], POS: [0.07, 0.04, 0.025, 0.015], RES: 600, CRS: [0.018, 0.038], CPM: [4000, 9000], AUD: [3e6, 2.5e5],
  CTRS: [0.01, 0.018], CRSO: [0.013, 0.026], FAT: 0.08, REF: 1.5e6, ORG: 32000, CRO: 0.028, OPEN: 0.22, CLK: 0.12, CRE: 0.06, SUBC: 2500, LIST0: 40000,
  MG: 0.42, NEW: [0.75, 0.6, 0.7, 0.2], REP: 3.2, P0: { sea: 45, seo: 15, soc: 30, eml: 10, bid: 900, qe: 10, kw: 0, tgt: 0, fr: 0, freq: 2 } };
const DCH = ["Хайлтын зар", "Хайлтын оновчлол", "Сошиал", "Имэйл"], DCC = ["#2563eb", "#16a34a", "#db2777", "#f59e0b"];
const dgFix = (d) => {
  const f = (k, a, b) => clamp(Math.round(fin(+d?.[k], DG.P0[k])), a, b);
  return { sea: f("sea", 0, 100), seo: f("seo", 0, 100), soc: f("soc", 0, 100), eml: f("eml", 0, 100), bid: f("bid", 200, 3000), qe: f("qe", 0, 30), kw: f("kw", 0, 1), tgt: f("tgt", 0, 1),
    fr: f("fr", 0, 1), freq: f("freq", 1, 5) };
};
const dgInit = (R) => ({ aov: Math.round(100000 * (0.9 + 0.2 * R()) / 1000) * 1000, tm: TN.map(() => ({ qs: 5, pipe: [0, 0, 0], seo: 0, age: 0, list: DG.LIST0, cum: 0, roas: [1, 1, 1, 1], dec: null })) });
// AI зөвхөн өмнөх долоо хоногийн world-ийг харна: Альфа — тогтмол үнийн санал, Бета — сувгийн ROAS-аар тохируулагч, Гамма — түрэмгий
function dgAI(w, t, i, R) {
  if (i === 1) return { sea: 50, seo: 15, soc: 25, eml: 10, bid: 900, qe: 10, kw: 0, tgt: 0, fr: t % 4 === 3 ? 1 : 0, freq: 2 };
  if (i === 3) return { sea: 65, seo: 5, soc: 25, eml: 5, bid: 2200 * (1 + 0.05 * R.g()), qe: 5, kw: 0, tgt: 0, fr: 1, freq: 4 };
  const q = w.tm[i], d = q.dec ? { ...q.dec } : { sea: 40, seo: 20, soc: 30, eml: 10, bid: 1000, qe: 15, kw: 1, tgt: 1, fr: 0, freq: 2 };
  if (q.dec) {
    const S = [d.sea, d.seo, d.soc, d.eml], ix = [0, 1, 2, 3], best = ix.reduce((a, b) => (q.roas[b] > q.roas[a] ? b : a)), live = ix.filter((k) => S[k] >= 10 && k !== 1);
    const worst = live.length ? live.reduce((a, b) => (q.roas[b] < q.roas[a] ? b : a)) : best;
    if (worst !== best && t < 5) { S[worst] -= 10; S[best] += 10; } [d.sea, d.seo, d.soc, d.eml] = S;
    d.bid *= q.roas[0] > 2.2 ? 1.1 : q.roas[0] < 1.4 ? 0.88 : 1;
  }
  d.fr = q.age >= 3 ? 1 : 0; return d;
}
function dgStep(w, D, t, R) {
  const tm = w.tm, vol = clamp(1 + 0.06 * R.g(), 0.85, 1.15) * (1 + 0.03 * t), SH = D.map((d) => sh4([d.sea, d.seo, d.soc, d.eml])), B = DG.BUD, msg = [];
  tm.forEach((q, i) => { const d = D[i], g = clamp(3.2 + 0.16 * d.qe + (d.kw ? 1.6 : 0), 1, 10); q.qs = clamp(q.qs + 0.35 * (g - q.qs), 1, 10); });
  // 1. хайлтын зарын дуудлага: оролцогчдыг эрэмбээр (тэнцвэл индексээр)
  const bs = D.map((d, i) => B * SH[i][0] * (1 - d.qe / 100)), live = [0, 1, 2, 3].filter((i) => bs[i] > 1000), sc = D.map((d, i) => d.bid * tm[i].qs);
  const ord = live.slice().sort((a, b) => sc[b] - sc[a] || a - b), pos = [0, 0, 0, 0], S = tm.map(() => ({}));
  ord.forEach((i, r) => {
    const d = D[i], q = tm[i], nx = r + 1 < ord.length ? sc[ord[r + 1]] : DG.RES, cpc = Math.min(d.bid, nx / q.qs + 10), ctr = DG.POS[r] * q.qs / 7, Q = DG.Q[d.kw] * vol;
    const pot = Q * ctr * cpc, f = pot > 0 ? Math.min(1, bs[i] / pot) : 0, clk = Q * ctr * f; pos[i] = r + 1;
    S[i].s = { imp: Q * f, clk, sp: clk * cpc, cv: clk * DG.CRS[d.kw] * (0.85 + 0.03 * q.qs), cpc, f };
  });
  // 2. хайлтын оновчлол (3 долоо хоногийн хоцрогдол), 3. сошиал, 4. имэйл
  tm.forEach((q, i) => { const I = B * SH[i][1]; q.pipe.push(I); q.seo = 0.95 * q.seo + q.pipe.shift() / 1e6; });
  const seoT = sum(tm.map((q) => q.seo)), socAvg = sum(SH.map((s) => s[2])) / 4, out = [];
  tm.forEach((q, i) => {
    const d = D[i], s = S[i].s || { imp: 0, clk: 0, sp: 0, cv: 0, cpc: 0, f: 1 }, qe = B * SH[i][0] * d.qe / 100, Iseo = B * SH[i][1];
    const oc = DG.ORG * vol * q.seo / (seoT + 20), o = { imp: oc / 0.04, clk: oc, sp: Iseo, cv: oc * DG.CRO };
    let bso = B * SH[i][2], fr = d.fr; if (fr && bso < DG.REF) fr = 0; if (fr) { bso -= DG.REF; q.age = 0; }
    const cpm = DG.CPM[d.tgt] * (0.9 + 0.4 * socAvg), raw = bso / cpm * 1000, cap = DG.AUD[d.tgt] * 3, eff = cap * (1 - Math.exp(-raw / cap)), ctrS = DG.CTRS[d.tgt] * (1 - DG.FAT) ** q.age;
    const so = { imp: raw, clk: eff * ctrS, sp: bso + (fr ? DG.REF : 0), cv: 0 }; so.cv = so.clk * DG.CRSO[d.tgt]; const age0 = q.age; q.age++;
    const be = B * SH[i][3], l0 = q.list, op = q.list * DG.OPEN * (1 - 0.08 * (d.freq - 1)) * d.freq, u = 0.004 * d.freq ** 1.6;
    const e = { imp: q.list * d.freq, clk: op * DG.CLK, sp: be, cv: 0 }; e.cv = e.clk * DG.CRE; q.list = Math.max(0, q.list * (1 - u) ** d.freq + be / DG.SUBC);
    const C = [s, o, so, e], imp = sum(C.map((c) => c.imp)), clk = sum(C.map((c) => c.clk)), conv = sum(C.map((c) => c.cv)), spend = sum(C.map((c) => c.sp)) + qe, rev = conv * w.aov;
    const contrib = rev * DG.MG - spend, nw = sum(C.map((c, k) => c.cv * DG.NEW[k])), cac = nw > 0 ? spend / nw : 0; q.cum += contrib;
    q.roas = C.map((c, k) => (c.sp + (k ? 0 : qe) > 0 ? c.cv * w.aov / (c.sp + (k ? 0 : qe)) : 0)); q.dec = { ...d };
    out.push({ sea: d.sea, seo: d.seo, soc: d.soc, eml: d.eml, bid: d.bid, qe: d.qe, kw: d.kw, tgt: d.tgt, fr, freq: d.freq, imp, clk, ctr: imp > 0 ? clk / imp : 0, cpc: s.cpc, conv,
      cr: clk > 0 ? conv / clk : 0, cpa: conv > 0 ? spend / conv : 0, roas: spend > 0 ? rev / spend : 0, rev, spend, contrib, cum: q.cum, cac, ltvcac: cac > 0 ? w.aov * DG.MG * DG.REP / cac : 0,
      qs: q.qs, pos: pos[i], f: s.f, list: q.list, dl: l0 > 0 ? q.list / l0 - 1 : 0, seoS: q.seo, age: age0, ctrS, sc: sc[i],
      i0: C[0].imp, i1: C[1].imp, i2: C[2].imp, i3: C[3].imp, k0: C[0].clk, k1: C[1].clk, k2: C[2].clk, k3: C[3].clk, c0: C[0].cv, c1: C[1].cv, c2: C[2].cv, c3: C[3].cv,
      s0: C[0].sp + qe, s1: C[1].sp, s2: C[2].sp, s3: C[3].sp });
    if (bs[i] > 1000 && s.f < 0.98) msg.push(`${TN[i]}: хайлтын зарын төсөв дуусч сэтгэгдлийн ${pct(1 - s.f, 0)} тасарлаа`);
    if (d.fr && !fr) msg.push(`${TN[i]}: сошиал төсөв бүтээлч шинэчлэхэд (1.5 сая ₮) хүрсэнгүй`);
  });
  return { world: w, out, msg };
}

M.digital = (X, K, B) => {
  const G = game({ rounds: DG.N, teams: TN, init: dgInit, fix: dgFix, ai: dgAI, step: dgStep });
  const KP = [{ k: "cum", n: "Хуримтлагдсан ахиу ашиг", s: "Оноо", f: M6s, u: "сая ₮", cv: (v) => v / 1e6 }, { k: "roas", n: "ROAS (орлого / зардал)", s: "ROAS", f: (v) => nf(v, 2) },
    { k: "cpa", n: "Нэг хөрвөлтийн өртөг (CPA)", s: "CPA", f: (v) => (v > 0 ? money(v) : "—"), u: "мянга ₮", cv: (v) => v / 1000, up: false },
    { k: "conv", n: "Хөрвөлт (захиалга)", s: "Хөрвөлт", f: nfi }, { k: "ctr", n: "CTR (даралт / сэтгэгдэл)", f: (v) => pct(v, 2), u: "%", cv: (v) => v * 100 },
    { k: "cpc", n: "CPC (хайлтын зар)", f: (v) => (v > 0 ? money(v) : "—"), u: "₮", up: false }, { k: "cr", n: "Хөрвөлтийн хувь", f: (v) => pct(v, 2), u: "%", cv: (v) => v * 100 },
    { k: "imp", n: "Сэтгэгдэл", f: (v) => money(v, ""), u: "мянга", cv: (v) => v / 1000 }, { k: "ltvcac", n: "LTV / CAC", f: (v) => nf(v, 2) }];
  const R = B.round(G, { unit: "долоо хоног", kpis: KP, lead: "cum", show: ["cum", "roas", "cpa", "conv"], at: [-4.05, 0, -2.75], w: 7.5, h: 3.9, y: 1.35, goN: "Долоо хоногийг явуулах",
    row: (i) => { const o = G.hist[i].out[0]; return [i + 1, o.sea, o.bid, +o.qs.toFixed(1), o.pos || "—", +(o.ctr * 100).toFixed(2), Math.round(o.cpc), Math.round(o.conv),
      +(o.cpa / 1000).toFixed(1), +o.roas.toFixed(2), +(o.contrib / 1e6).toFixed(1)]; } });
  K.put(K.plate(16, 7.2, "#d5dce6"));
  // хайлтын үр дүнгийн хуудас: дуудлагын байрлалууд ба органик үр дүн
  const serp = K.board({ w: 7.2, h: 3.9, at: [4.2, 0, -2.75], y: 1.35, px: 1100, title: "Хайлтын үр дүнгийн хуудас", draw(c, W, H) {
    const o = G.out(); tx(c, "Хайлтын үр дүнгийн хуудас", 22, 34, { s: 32, w: 800, c: "#1e3a8a", max: W * 0.6 });
    rr(c, 22, 62, W - 44, 50, 25); c.fillStyle = "#f1f5f9"; c.fill(); c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.stroke();
    tx(c, "гэр ахуйн цахилгаан бараа", 50, 87, { s: 24, w: 600, c: "#334155", max: W - 120 });
    if (!o) { tx(c, "Дуудлага эхлээгүй — долоо хоногийг явуулна уу", 22, 150, { s: 24, w: 600, c: "#64748b", max: W - 44 }); return; }
    const ads = [0, 1, 2, 3].filter((i) => o[i].pos > 0).sort((a, b) => o[a].pos - o[b].pos);
    let y = 138; tx(c, "Зар", 22, y, { s: 20, w: 800, c: "#b45309" }); tx(c, "эрэмбэ = санал × QS · CPC · CTR", W - 22, y, { s: 19, w: 600, c: "#64748b", a: "right", max: W * 0.6 });
    ads.forEach((i, r) => { const q = o[i], yy = y + 22 + r * 50; c.fillStyle = i === 0 ? "#fef9c3" : "#ffffff"; c.fillRect(18, yy, W - 36, 46); c.fillStyle = TEAM[i]; c.fillRect(18, yy, 7, 46);
      tx(c, `${r + 1}. ${TN[i]} — ${money(q.bid)} × ${nf(q.qs, 1)} = ${nfi(q.sc)}`, 36, yy + 23, { s: 23, w: 700, c: "#0f172a", max: W * 0.55 });
      tx(c, `${money(q.cpc)} · ${pct(DG.POS[r] * q.qs / 7, 1)}${q.f < 0.98 ? " · төсөв " + pct(q.f, 0) : ""}`, W - 30, yy + 23, { s: 21, w: 700, c: q.f < 0.98 ? "#b91c1c" : "#334155", a: "right", max: W * 0.4 }); });
    y += 34 + Math.max(1, ads.length) * 50; tx(c, "Органик үр дүн (хайлтын оновчлол)", 22, y, { s: 20, w: 800, c: "#15803d", max: W - 44 });
    const st2 = G.world.tm.map((q) => q.seo), tot = sum(st2) + 20; [0, 1, 2, 3].sort((a, b) => st2[b] - st2[a] || a - b).forEach((i, r) => { const yy = y + 22 + r * 34;
      meter(c, 140, yy + 6, W - 330, 16, st2[i] / tot * 2.2, TEAM[i]); tx(c, TN[i], 26, yy + 14, { s: 21, w: 700, max: 110 });
      tx(c, pct(st2[i] / tot, 0) + " даралт", W - 24, yy + 14, { s: 20, a: "right", max: 170 }); });
    tx(c, "сургалтын зохиомол өгөгдөл", W - 16, H - 14, { s: 17, w: 600, c: "#94a3b8", a: "right" });
  } });
  // 4 сувгийн юүлүүр: сэтгэгдэл → даралт → хөрвөлт (дискний радиус ∝ √утга)
  const FX = [-5.5, -1.85, 1.85, 5.5], FZ = 1.35, LV = [[1.25, 0.32], [0.72, 0.28], [0.25, 0.3]], disc = FX.map((x, c) => LV.map(([y, h], l) => {
    const m = K.mesh(cylG(K), X.mat(mixc(DCC[c], "#ffffff", l * 0.25), l ? {} : { op: 0.75 })); m.position.set(x, y, FZ); m.scale.set(0.2, h, 0.2); K.root.add(m); return m; }));
  FX.forEach((x, c) => floorTxt(K, DCH[c], x, FZ + 1.55, 0.3));
  const vt = FX.map((x) => { const t = K.text("—", { h: 0.3, size: 56, color: "#0f172a", bg: "#ffffff" }); t.position.set(x, 1.95, FZ); K.root.add(t); return t; });
  const cur = FX.map(() => [0.2, 0.2, 0.2]);
  const kpiOf = () => (KP.some((q) => q.k === X.p.kpi) ? X.p.kpi : "cum"), rankMe = () => G.rank("cum").indexOf(0) + 1;
  const dec = () => dgFix({ sea: X.p.sea, seo: X.p.seo, soc: X.p.soc, eml: X.p.eml, bid: X.p.bid, qe: X.p.qe, kw: X.p.kw, tgt: X.p.tgt, fr: X.p.fr ? 1 : 0, freq: X.p.freq });
  function funnels(now) {
    const o = G.out()?.[0], V = [0, 1, 2, 3].map((c) => (o ? [o["i" + c], o["k" + c], o["c" + c]] : [0, 0, 0])), mx = [0, 1, 2].map((l) => Math.max(1, ...V.map((v) => v[l])));
    const tgt = V.map((v) => v.map((q, l) => 0.1 + [1.45, 0.95, 0.6][l] * Math.sqrt(q / mx[l])));
    const from = cur.map((r) => r.slice()), app = (k) => disc.forEach((L, c) => L.forEach((m, l) => { const r = from[c][l] + (tgt[c][l] - from[c][l]) * k; cur[c][l] = r; m.scale.x = m.scale.z = r; }));
    if (now) app(1); else K.tween(0.8, app, null, "dgf");
    vt.forEach((t, c) => K.setText(t, o ? `${nfi(V[c][2])} хөрвөлт` : "—"));
  }
  function ui() {
    const d = dec(), S = sh4([d.sea, d.seo, d.soc, d.eml]), o = G.out()?.[0], q = G.world.tm[0];
    let h = tb("Төлөвлөж буй хуваарилалт (долоо хоногт 20 сая ₮)", ["Суваг", "Хувь", "Төсөв"], DCH.map((n, c) => tr([n, pct(S[c], 0), money(DG.BUD * S[c])])));
    h += `<p style="margin:2px 0;font-size:13px">Хайлтын зарын ${d.qe} % нь зарын чанарт; QS ${nf(q.qs, 1)} → зорилт ${nf(clamp(3.2 + 0.16 * d.qe + (d.kw ? 1.6 : 0), 1, 10), 1)}. `
      + `Имэйлийн жагсаалт ${nfi(q.list)}; бүтээлчийн нас ${q.age} долоо хоног (CTR ×${nf((1 - DG.FAT) ** q.age, 2)}).</p>`;
    if (o) h += tb(`${G.t}-р долоо хоногийн сувгууд (Та)`, ["Суваг", "Даралт", "Хөрвөлт", "Зардал", "CPA"], DCH.map((n, c) => tr([n, nfi(o["k" + c]), nfi(o["c" + c]), money(o["s" + c]),
      o["c" + c] > 0.5 ? money(o["s" + c] / o["c" + c]) : "—"])).concat([tr(["Нийт", nfi(o.clk), nfi(o.conv), money(o.spend), o.conv > 0 ? money(o.cpa) : "—"], 1)]));
    K.ui(h);
  }
  function verdict() {
    const H = G.hist.map((h) => h.out[0]), rk = rankMe(), last = H[H.length - 1], ld = G.rank("cum")[0], s = (f) => sum(H.map(f));
    const chCpa = [0, 1, 2, 3].map((c) => { const cv = s((o) => o["c" + c]), sp = s((o) => o["s" + c]); return sp > 1e5 && cv > 1 ? sp / cv : null; });
    const fl = s((o) => (o.sea > 0 ? 1 - o.f : 0)) / H.length, l0 = DG.LIST0, maxAge = Math.max(...H.map((o) => o.age)), ok = chCpa.map((v, c) => [v, c]).filter((q) => q[0] != null);
    let why;
    if (last.list < 0.75 * l0) why = `имэйлийг долоо хоногт олон илгээснээр жагсаалт ${nfi(l0)}-аас ${nfi(last.list)} болж ${pct(1 - last.list / l0, 0)} багассан — `
      + `давтамж f-д бүртгэлээс гарах хувь f<sup>1.6</sup>-аар өсдөг.`;
    else if (fl > 0.2) why = `хайлтын зарын төсөв дунджаар ${pct(fl, 0)}-д нь дуусч сэтгэгдэл тасарсан; үнийн санал өндөр, QS бага байх тусам CPC өсч ижил төсөвт цөөн даралт ногддог.`;
    else if (maxAge >= 4 && s((o) => o.soc) / H.length > 15) why = `сошиал бүтээлчийг ${maxAge} долоо хоног шинэчлээгүй тул CTR ${pct(1 - (1 - DG.FAT) ** maxAge, 0)}-иар унасан (ядаргаа).`;
    else if (ok.length > 1) { const b = ok.reduce((a, q) => (q[0] < a[0] ? q : a)), w = ok.reduce((a, q) => (q[0] > a[0] ? q : a));
      why = `сувгуудын CPA-г харьцуулбал ${DCH[b[1]].toLowerCase()} ${money(b[0])}, ${DCH[w[1]].toLowerCase()} ${money(w[0])} — `
        + `хөрвөлт нэг бүрийн ахиу ашиг ${money(G.world.aov * DG.MG)} тул CPA үүнээс доош сувагт төсөв шилжүүлэх нь ашигтай.`;
      if (s((o) => o.seo) > 0 && b[1] === 1) why += " Хайлтын оновчлол 3 долоо хоногийн дараа л үр дүнгээ өгдөг ч хуримтлагдсаар хямд болдог."; }
    else why = `ROAS ${nf(last.roas, 2)}: нэг төгрөгийн зардалд ${nf(last.roas, 2)} ₮ орлого, ахиу ашгийн хувь ${pct(DG.MG, 0)} тул ROAS ${nf(1 / DG.MG, 2)}-оос дээш л ашигтай.`;
    return `<b>Тоглоом дууслаа: ${rk}-р байр.</b> Хуримтлагдсан ахиу ашиг ${esc(money(last.cum))}${rk > 1 ? ` (тэргүүлэгч ${TN[ld]}: ${esc(money(G.out()[ld].cum))})` : ""}.<br>`
      + `Нийт хөрвөлт ${nfi(s((o) => o.conv))}, дундаж CPA ${esc(money(s((o) => o.spend) / Math.max(1, s((o) => o.conv))))}, сүүлийн долоо хоногийн LTV/CAC ${nf(last.ltvcac, 2)}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) { R.sync(kpiOf()); serp.dirty(); funnels(now); ui(); X.result(G.done ? verdict() : null); }
  const pr = (k, n, u, min, max, step, v) => ({ k, n, u, min, max, step, v });
  return {
    title: "Дижитал маркетинг: 4 сувгийн төсөв, хайлтын зарын дуудлага",
    goal: "Дөрвөн зар сурталчлагч 8 долоо хоног өрсөлдөнө. Долоо хоногийн 20 сая ₮-ийг хайлтын зар, хайлтын оновчлол, сошиал, имэйлд хувааж, "
      + "<b>хуримтлагдсан ахиу ашгаар</b> (орлого × 42 % − зардал) тэргүүлэхийг зорино.",
    kit: ["Онооны самбар (4 баг)", "Хайлтын үр дүнгийн хуудас: 4 зарын байр, органик үр дүн", "4 сувгийн 3D юүлүүр: сэтгэгдэл → даралт → хөрвөлт", "Сувгийн тайлан (CPA, ROAS, LTV/CAC)"],
    theory: "<p><b>Хайлтын зарын дуудлага:</b> эрэмбэ = үнийн санал × чанарын оноо (QS 1–10). Байрын CTR = [7; 4; 2.5; 1.5] %·QS / 7. Хоёрдугаар үнийн зарчмаар "
      + "CPC = доод өрсөлдөгчийн эрэмбэ / өөрийн QS + 10 ₮. QS нь зарын чанарт оруулсан хөдөлмөр ба «яг» тааруулалтаар аажим өснө: QS′ = QS + 0.35·(зорилт − QS). "
      + "Төсөв дуусахад зар харагдахаа болино (сэтгэгдэл тасарна).</p><p><b>Хайлтын оновчлол</b> 3 долоо хоногийн хоцрогдолтой хуримтлагдана: S<sub>t</sub> = 0.95·S<sub>t−1</sub> + I<sub>t−3</sub>, "
      + "органик даралт ∝ S / (ΣS + 20).</p><p><b>Сошиал:</b> CTR нь бүтээлчийг шинэчлээгүй долоо хоног бүр 8 %-иар буурна; нарийн зорилтот үзэгчид цөөн тул давтамж хурдан ханана: "
      + "үр дүнтэй сэтгэгдэл = cap·(1 − e<sup>−imp/cap</sup>).</p><p><b>Имэйл:</b> f давтамжид нэг илгээлтийн бүртгэлээс гарах хувь 0.4 %·f<sup>1.6</sup>.</p>"
      + "<p><b>Үзүүлэлт:</b> CTR = даралт / сэтгэгдэл; CPA = зардал / хөрвөлт; ROAS = орлого / зардал; LTV / CAC = насан туршийн ахиу ашиг / шинэ хэрэглэгч татах өртөг (≥ 3 бол эрүүл).</p>",
    steps: ["Төсвийн 4 сувгийн хувь, хайлтын зарын үнийн санал, түлхүүр үгийн тааруулалтыг тохируулна.", "«Долоо хоногийг явуулах» дарж хайлтын үр дүнгийн хуудас дээрх байр, CPC-г уншина.",
      "Хайлтын оновчлолд хөрөнгө оруулаад 3 долоо хоногийн дараах органик даралтыг ажиглана.", "Сошиал бүтээлчийг шинэчилж, имэйлийн давтамжийн жагсаалтад үзүүлэх нөлөөг харна.",
      "Графикийн үзүүлэлтийг (ROAS, CPA, LTV/CAC) сольж өрсөлдөгчидтэй харьцуулна.", "8 долоо хоногийг дуусгаж дүгнэлтийг уншина."],
    params: [pr("sea", "Хайлтын зар", "%", 0, 100, 5, 45), pr("seo", "Хайлтын оновчлол", "%", 0, 100, 5, 15), pr("soc", "Сошиал суваг", "%", 0, 100, 5, 30), pr("eml", "Имэйл", "%", 0, 100, 5, 10),
      pr("bid", "Үнийн санал (нэг даралтад)", "₮", 200, 3000, 50, 900), pr("qe", "Зарын чанарт (хайлтын төсвөөс)", "%", 0, 30, 5, 10),
      { k: "kw", n: "Түлхүүр үгийн тааруулалт", opts: [[0, "Өргөн (их хандалт)"], [1, "Яг (зорилтот)"]], v: 0 }, { k: "tgt", n: "Сошиал зорилтот бүлэг", opts: [[0, "Өргөн"], [1, "Нарийн"]], v: 0 },
      { k: "fr", n: "Бүтээлч шинэчлэх (1.5 сая ₮)", bool: true, v: false }, pr("freq", "Имэйлийн давтамж", "удаа/7 хоног", 1, 5, 1, 2),
      { k: "kpi", n: "Графикийн үзүүлэлт", opts: KP.map((q) => [q.k, q.n]), v: "cum" }],
    actions: R.actions,
    chart: { x: "Долоо хоног (1–8)", y: "Хуримтлагдсан ахиу ашиг, сая ₮", type: "both", series: TN.map((n, i) => ({ n, c: TEAM[i] })), xr: [1, DG.N] },
    cols: ["7 хоног", "Хайлт, %", "Санал, ₮", "QS", "Байр", "CTR, %", "CPC, ₮", "Хөрвөлт", "CPA, мян₮", "ROAS", "Ахиу ашиг, сая₮"],
    view: B.stage(16, 7.2, { h: 5.4 }),
    reset() { G.reset(seed0()); K.settle(); draw(true); },
    onParam(k) { if (k === "kpi") { R.chart(kpiOf()); X.step(4); } else ui(); },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const d = dec(), o = G.play(d)[0]; X.step(0); X.step(1); if (G.t >= 4 && G.hist.some((h) => h.out[0].seo > 0)) X.step(2); if (o.fr || d.freq !== 2) X.step(3); if (G.done) X.step(5);
        draw(false); X.note(`${G.t}-р долоо хоног: ${nfi(o.conv)} хөрвөлт, ROAS ${nf(o.roas, 2)}, ахиу ашиг ${money(o.contrib)}, байр ${rankMe()}/4`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах долоо хоног алга"); return; } draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    read() {
      const q = G.world.tm[0], o = G.out()?.[0];
      return [["Долоо хоног", `${G.t} / ${DG.N}`], ["Ахиу ашиг (хуримтлагдсан)", money(q.cum)], ["ROAS", o ? nf(o.roas, 2) : "—"], ["CPA", o && o.conv > 0 ? money(o.cpa) : "—"],
        ["Хайлтын байр / QS", `${o?.pos || "—"} / ${nf(q.qs, 1)}`], ["Имэйлийн жагсаалт", nfi(q.list)], ["Байр", G.t ? `${rankMe()} / 4` : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else R.chart(kpiOf()); },
  };
};
M.digital.model = { DG, fix: dgFix, init: dgInit, ai: dgAI, step: dgStep, teams: TN };

/* ======================= mix — маркетингийн холимог [Ш/О] =======================
   4 сегмент; хэсэгчилсэн ашигтай байдал: брэнд 3 түвшин, чанар 3, савлагаа 2, үнэ шугаман (β·(P − 25)), суваг — сегмент бүрийн хүртээмж (U += ln r).
   Сонголт = олон гишүүнт логит, «авахгүй» U₀ = 0. Ашиг = Σ хэмжээ·хувь·(P·(1 − сувгийн маржин) − хүргэлт − өртөг) − тогтмол. Үнэ — мянга ₮, ашиг — сая ₮/сар.
   Онцолсон шинж (мессеж) манай бүтээгдэхүүний тэр шинжийн ашигтай байдлыг ×1.2. 2 бүтээгдэхүүн нэг тавиурыг хуваана: хүртээмж ×0.65 тус бүрд
   (үгүй бол ижил 2 бүтээгдэхүүн IIA-аар хувиа 2 дахин өсгөнө). Каннибалчлал = 2-р бүтээгдэхүүнгүй ба түүнтэй үеийн 1-рийн борлуулалтын зөрүү. */
const MXS = ["Үнэ хэмнэгч", "Чанар эрхэмлэгч", "Тав тух хайгч", "Залуу, онлайн"], MXC = ["#0891b2", "#7c3aed", "#ca8a04", "#db2777"];
const MXQ = ["Энгийн", "Стандарт", "Дээд зэрэг"], MXK = ["Стандарт", "Эко"], MXCH = ["Супермаркет", "Мэргэжлийн дэлгүүр", "Онлайн"], MXM = ["Чанар", "Хямд үнэ", "Эко савлагаа", "Брэнд"];
const MXN = ["Манай", "Манай 2", "Альфа", "Бета", "Гамма"], MXPC = [TEAM[0], "#60a5fa", TEAM[1], TEAM[2], TEAM[3]];
const MX = { SZ: [42000, 24000, 20000, 14000], BR: [[0, 0.2, 0.4], [0, 0.6, 1.2], [0, 0.4, 0.7], [0, 0.3, 0.2]], QL: [[0, 0.4, 0.6], [0, 1, 2], [0, 0.7, 1.1], [0, 0.6, 1]],
  PK: [0.1, 0.3, 0.2, 0.8], BP: [-0.16, -0.05, -0.08, -0.1], RCH: [[0.9, 0.3, 0.4], [0.6, 0.9, 0.5], [0.8, 0.5, 0.7], [0.4, 0.3, 0.95]], ASC: 0.6, REF: 25,
  COST: [8, 12, 17], ECO: 1.5, CM: [0.22, 0.3, 0.12], FUL: [0, 0, 4.5], FIX: 120, FIX2: 45, OWNB: 1, PMIN: 12, PMAX: 55, SPLIT: Math.log(0.65),
  COMP: [[2, 2, 0, 36, 0], [1, 1, 1, 26, 2], [0, 0, 0, 17, 0]] }; // өрсөлдөгч: [брэнд, чанар, савлагаа, үнэ, суваг]
function mixWorld(seed) {
  const R = rx(hash(seed, "mix")), n = () => clamp(1 + 0.15 * R.g(), 0.6, 1.4);
  const seg = MX.SZ.map((sz, s) => ({ sz: Math.round(sz * clamp(1 + 0.12 * R.g(), 0.75, 1.25) / 100) * 100, br: MX.BR[s].map((v) => v * n()), ql: MX.QL[s].map((v) => v * n()),
    pk: [0, MX.PK[s] * n()], bp: MX.BP[s] * n(), rch: MX.RCH[s].map((v) => clamp(v * n(), 0.1, 1)) }));
  return { seed, seg, comp: MX.COMP.map((c) => [c[0], c[1], c[2], c[3] + R.int(-2, 2), c[4]]) };
}
const mixU = (g, b, q, k, p, c, m) => MX.ASC + g.br[b] * (m === 3 ? 1.2 : 1) + g.ql[q] * (m === 0 ? 1.2 : 1) + g.pk[k] * (m === 2 ? 1.2 : 1) + g.bp * (p - MX.REF) * (m === 1 ? 1.2 : 1) + Math.log(g.rch[c]);
const mixM = (p, q, k, c) => p * (1 - MX.CM[c]) - MX.FUL[c] - MX.COST[q] - (k ? MX.ECO : 0); // нэгжийн ахиу ашиг, мянга ₮
const mixFix = (d) => { const f = (k, a, b, v) => clamp(Math.round(fin(+d?.[k], v)), a, b);
  return { q: f("q", 0, 2, 1), k: f("k", 0, 1, 0), p: f("p", MX.PMIN, MX.PMAX, 28), c: f("c", 0, 2, 0), m: f("m", 0, 3, 0), two: f("two", 0, 1, 0), q2: f("q2", 0, 2, 0), p2: f("p2", MX.PMIN, MX.PMAX, 18) }; };
function mixEval(W, d) {
  const o = { seg: [], u1: 0, u2: 0, u1no: 0, tot: 0, comp: [0, 0, 0] };
  W.seg.forEach((g) => {
    const E = W.comp.map((x) => Math.exp(mixU(g, x[0], x[1], x[2], x[3], x[4], -1))), sp = d.two ? MX.SPLIT : 0, e0 = Math.exp(mixU(g, MX.OWNB, d.q, d.k, d.p, d.c, d.m));
    const e1 = e0 * Math.exp(sp), e2 = d.two ? Math.exp(mixU(g, MX.OWNB, d.q2, d.k, d.p2, d.c, d.m) + sp) : 0, den = 1 + e1 + e2 + sum(E), sh = [e1 / den, e2 / den, ...E.map((v) => v / den), 1 / den];
    o.seg.push(sh); o.u1 += g.sz * sh[0]; o.u2 += g.sz * sh[1]; o.u1no += g.sz * e0 / (1 + e0 + sum(E)); o.tot += g.sz; E.forEach((v, j) => { o.comp[j] += g.sz * v / den; });
  });
  o.m1 = mixM(d.p, d.q, d.k, d.c); o.m2 = mixM(d.p2, d.q2, d.k, d.c); o.cann = d.two ? o.u1no - o.u1 : 0; o.share = (o.u1 + o.u2) / o.tot;
  o.profit = (o.u1 * o.m1 + o.u2 * o.m2) / 1000 - MX.FIX - (d.two ? MX.FIX2 : 0); return o;
}
// бүх хослолын тооллого (2-р бүтээгдэхүүн өөр чанартай — шугамын өргөтгөл): 3·2·44·3·4 үндсэн × (1 + 2·15) хоёр дахь ≈ 1.5·10^5 үнэлгээ; дараа нь үнийг ±1-ээр нарийвчилна
function mixBest(W) {
  const G = W.seg, base = G.map((g) => 1 + sum(W.comp.map((x) => Math.exp(mixU(g, x[0], x[1], x[2], x[3], x[4], -1))))), P2 = [];
  for (let p = MX.PMIN; p <= MX.PMAX; p += 3) P2.push(p);
  let best = { v: -Infinity, d: null }, n = 0;
  const val = (e1, m1, e2, m2) => { let v = 0; for (let s = 0; s < 4; s++) v += G[s].sz * (e1[s] * m1 + (e2 ? e2[s] * m2 : 0)) / (base[s] + e1[s] + (e2 ? e2[s] : 0)); n++; return v / 1000; };
  const ex = (b, q, k, p, c, m) => G.map((g) => Math.exp(mixU(g, b, q, k, p, c, m)));
  for (let c = 0; c < 3; c++) for (let k = 0; k < 2; k++) for (let m = 0; m < 4; m++) {
    const T2 = [0, 1, 2].map((q2) => P2.map((p2) => [ex(MX.OWNB, q2, k, p2, c, m).map((v) => v * Math.exp(MX.SPLIT)), mixM(p2, q2, k, c), q2, p2]));
    for (let q = 0; q < 3; q++) for (let p = MX.PMIN; p <= MX.PMAX; p++) {
      const e1 = ex(MX.OWNB, q, k, p, c, m), m1 = mixM(p, q, k, c); let v = val(e1, m1) - MX.FIX;
      if (v > best.v) best = { v, d: { q, k, p, c, m, two: 0, q2: 0, p2: 18 } };
      const e1s = e1.map((v2) => v2 * Math.exp(MX.SPLIT));
      for (const row of T2) for (const [e2, m2, q2, p2] of row) { if (q2 === q) continue; v = val(e1s, m1, e2, m2) - MX.FIX - MX.FIX2; if (v > best.v) best = { v, d: { q, k, p, c, m, two: 1, q2, p2 } }; }
    }
  }
  const b = best.d; for (let a = -1; a <= 1; a++) for (let z = -1; z <= 1; z++) { const d = mixFix({ ...b, p: b.p + a, p2: b.p2 + z }), v = mixEval(W, d).profit; n++; if (v > best.v + 1e-9) best = { v, d }; }
  best.n = n; return best;
}

M.mix = (X, K, B) => {
  const st = { seed: seed0(), n: 0, best: 0 }; let W = mixWorld(st.seed), BEST = null, E = null, key = "";
  const dec = () => mixFix({ q: X.p.q, k: X.p.k, p: X.p.p, c: X.p.c, m: X.p.m, two: X.p.two ? 1 : 0, q2: X.p.q2, p2: X.p.p2 });
  const best = () => (BEST ||= mixBest(W)), gap = () => { const b = best().v; return Math.abs(b) > 1e-9 ? Math.max(0, (b - E.profit) / Math.abs(b)) : 0; };
  const wtp = (g) => [(g.ql[2] - g.ql[0]) / -g.bp, (g.pk[1] - g.pk[0]) / -g.bp, (g.br[2] - g.br[MX.OWNB]) / -g.bp]; // мянга ₮
  K.put(K.plate(16, 7.2, "#d5dce6"));
  const dash = B.dash({ w: 7.4, h: 4.3, at: [-4.25, 0, -2.75], y: 0.75, cols: 2, rows: 2, title: "Сегмент ба хэсэгчилсэн ашигтай байдал" });
  dash.tile(0, 0, 2, 1, (c, x, y, w, h) => { if (!E) return;
    B.draw.tablex(c, x, y, w, h, { cols: ["Сегмент", "Хэмжээ", ...MXN.map((n, j) => (j === 1 && !X.p.two ? "" : n)), "Авахгүй"],
      rows: W.seg.map((g, s) => [MXS[s], nfi(g.sz), ...E.seg[s].map((v, j) => (j === 1 && !X.p.two ? "" : pct(v, 0)))]),
      hl: (r, i) => (i === 2 ? "#dbeafe" : null) }, { s: 21, cw: [1.7, 1, 0.9, 0.9, 0.9, 0.9, 0.9, 1] }); }, "Сонголтын хувь (олон гишүүнт логит)");
  dash.tile(0, 1, 1, 1, (c, x, y, w, h) => B.draw.cols(c, x, y, w, h, { labels: MXS.map((n) => n.split(/[ ,]/)[0]), series: [{ n: "Дээд чанар", v: W.seg.map((g) => wtp(g)[0]), c: "#7c3aed" },
    { n: "Эко", v: W.seg.map((g) => wtp(g)[1]), c: "#16a34a" }] }, { s: 19, vals: true, fmt: (v) => nf(v, 1) }), "Төлөх хүсэл, мянга ₮");
  dash.tile(1, 1, 1, 1, (c, x, y, w, h) => { if (!E) return; const hh = h / 2;
    B.draw.kpi(c, x, y, w / 2 - 4, hh, { n: "Ашиг, сар", v: money(E.profit * 1e6), light: E.profit > 0 ? "ok" : "err" }, { s: 19 });
    B.draw.kpi(c, x + w / 2 + 4, y, w / 2 - 4, hh, { n: "Хувь", v: pct(E.share, 1) }, { s: 19 });
    B.draw.kpi(c, x, y + hh, w / 2 - 4, hh, { n: "Каннибалчлал", v: X.p.two ? nfi(E.cann) + " ш" : "—", light: E.cann > 0.3 * E.u2 && X.p.two ? "warn" : null }, { s: 19 });
    B.draw.kpi(c, x + w / 2 + 4, y + hh, w / 2 - 4, hh, { n: "Оновчтойгоос", v: st.best || st.n ? "−" + pct(gap(), 1) : "?" }, { s: 19 }); }, "Үр дүн");
  // тавиур: 5 бүтээгдэхүүн (хайрцгийн өндөр = чанар), үнийн шошго; урд нь 4 сегментийн 40 хүн сонголтоороо алхана
  const SX = 3.95, SZ = -2.3, SS = 1.22, shelf = K.put(B.shelf({ w: 6.2, h: 1.9, levels: 2, d: 0.7, c: "#94a3b8" }), SX, 0.12, SZ, 0, SS);
  const box = MXN.map((n, j) => { const m = K.mesh(K.boxGeo(), MXPC[j]), p = shelf.slot(1, j, 5); m.position.set(p[0], p[1], p[2]); shelf.g.add(m); return m; });
  const eco = MXN.map((n, j) => { const m = K.mesh(K.boxGeo(), "#16a34a"), p = shelf.slot(1, j, 5); m.position.set(p[0], p[1], p[2] + 0.24); m.scale.set(0.74, 0.08, 0.06); shelf.g.add(m); return m; });
  const tag = MXN.map((n, j) => { const t = K.text("—", { h: 0.2, size: 56, color: "#0f172a", bg: "#fef9c3" }), p = shelf.slot(0, j, 5); t.position.set(p[0], p[1] + 0.55, 0.37); shelf.g.add(t); return t; });
  MXN.forEach((n, j) => { const t = K.text(n, { h: 0.2, size: 56, color: "#ffffff", bg: MXPC[j] }), p = shelf.slot(0, j, 5); t.position.set(p[0], p[1] + 0.25, 0.37); shelf.g.add(t); });
  const crowd = B.crowd(40, { palette: MXC, v: 2.6 }); floorTxt(K, "Авахгүй", -6.1, 0.5, 0.32, "#64748b");
  MXS.forEach((n, s) => floorTxt(K, n, -6.9 + s * 1.9, 3.25, 0.22, MXC[s]));
  const slotX = (j) => SX + SS * shelf.slot(1, j, 5)[0];
  function scene(now) {
    const d = dec(); box.forEach((m, j) => { const q = j === 0 ? d.q : j === 1 ? d.q2 : W.comp[j - 2][1], kk = j < 2 ? d.k : W.comp[j - 2][2], on = j !== 1 || !!d.two;
      m.visible = eco[j].visible = on; tag[j].visible = on; m.scale.set(0.74, 0.42 + 0.14 * q, 0.42); eco[j].visible = on && !!kk; eco[j].position.y = shelf.slot(1, j, 5)[1] + 0.42 + 0.14 * q - 0.12;
      K.setText(tag[j], `${j === 0 ? d.p : j === 1 ? d.p2 : W.comp[j - 2][3]} мян ₮`); });
    const cnt = [0, 0, 0, 0, 0, 0];
    E.seg.forEach((sh, s) => { const raw = sh.map((v) => v * 10), n = raw.map(Math.floor); let left = 10 - sum(n); const ord = raw.map((v, j) => [v - n[j], j]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
      for (let i = 0; left > 0; i++, left--) n[ord[i][1]]++; let id = s * 10;
      n.forEach((k, j) => { for (let i = 0; i < k; i++, id++) { const r = cnt[j]++, x = j < 5 ? slotX(j) + ((r % 3) - 1) * 0.3 : -6.6 + (r % 4) * 0.36,
          z = j < 5 ? -1.25 + Math.floor(r / 3) * 0.34 : 1.0 + Math.floor(r / 4) * 0.36;
        crowd.set(id, x, z, Math.PI, s); } }); });
    if (now) crowd.settle();
  }
  function chart() {
    const d = dec();
    if (X.p.gr === "curve") { const pts = []; for (let p = MX.PMIN; p <= MX.PMAX; p++) pts.push([p, mixEval(W, { ...d, p }).profit]);
      X.bars(null); X.chartCfg({ x: "Үнэ, мянга ₮", y: "Ашиг, сая ₮ / сар", type: "line", series: [{ n: "Ашиг (бусад сонголт тогтмол)", c: TEAM[0] }],
        xr: [MX.PMIN, MX.PMAX], yr: null, lines: [{ x: d.p, n: "одоо", c: "#e11d48" }] });
      X.plotSet(0, pts); }
    else { X.chartCfg({ x: "Сегмент", y: "Манай хувь, %", type: "line", series: [], xr: null, yr: [0, 100], lines: [] });
      X.bars([...MXS.map((n, s) => [n, +((E.seg[s][0] + E.seg[s][1]) * 100).toFixed(1), MXC[s]]), ["Нийт", +(E.share * 100).toFixed(1), TEAM[0]]]); }
  }
  function ui() {
    const d = dec(), dz = BEST?.d, rows = W.seg.map((g, s) => { const w = wtp(g); return tr([MXS[s], nfi(g.sz), pct(E.seg[s][0] + E.seg[s][1], 0), nf(w[0], 1), nf(w[1], 1), nf(w[2], 1)]); });
    let h = tb("Сегментүүд (төлөх хүсэл — мянга ₮)", ["Сегмент", "Хэмжээ", "Манай", "Дээд чанар", "Эко", "Тэргүүлэгч брэнд"], rows);
    h += `<p style="margin:4px 0;font-size:13px">Нэгжийн ахиу ашиг: 1-р ${nf(E.m1, 1)} мянга ₮${d.two ? `, 2-р ${nf(E.m2, 1)} мянга ₮` : ""} (сувгийн маржин ${pct(MX.CM[d.c], 0)}`
      + `${MX.FUL[d.c] ? ", хүргэлт 4.5 мянга ₮" : ""}). Тогтмол зардал ${MX.FIX}${d.two ? " + " + MX.FIX2 : ""} сая ₮/сар.`
      + `${d.two && d.q2 === d.q ? " <b>Хоёр бүтээгдэхүүн ижил чанартай</b> — шугамын өргөтгөл биш, зөвхөн тавиурын зай нэмэгдэнэ." : ""}</p>`;
    if (st.best && dz) h += `<p style="margin:4px 0;font-size:13px"><b>Оновчтой:</b> ${esc(MXQ[dz.q])}, ${esc(MXK[dz.k].toLowerCase())} савлагаа, ${dz.p} мянга ₮, ${esc(MXCH[dz.c].toLowerCase())}, `
      + `мессеж «${esc(MXM[dz.m])}»${dz.two ? `, 2-р: ${esc(MXQ[dz.q2].toLowerCase())} ${dz.p2} мянга ₮` : ", 2-р бүтээгдэхүүнгүй"} → ${esc(money(BEST.v * 1e6))}/сар.</p>`;
    K.ui(h);
  }
  function fresh(now) {
    const d = dec(), k2 = [st.seed, ...Object.values(d), X.p.gr].join(); E = mixEval(W, d); if (k2 === key && !now) return; key = k2;
    scene(now); chart(); ui(); dash.dirty();
  }
  const regen = () => { st.seed = seed0(); st.n = st.best = 0; W = mixWorld(st.seed); BEST = null; fresh(true); };
  const row = () => { const d = dec(); st.n++; X.row([st.n, MXQ[d.q], MXK[d.k], d.p, MXCH[d.c], MXM[d.m], d.two ? `${MXQ[d.q2]}, ${d.p2}` : "—", +(E.share * 100).toFixed(1),
    Math.round(E.u1 + E.u2), Math.round(E.cann), +E.profit.toFixed(1)]); };
  return {
    title: "Маркетингийн холимог: сегментийн сонголтын загвар",
    goal: "Дөрвөн сегментийн хэрэглэгчид гурван өрсөлдөгчийн бүтээгдэхүүн ба «авахгүй» сонголтын дундаас сонгоно. Чанар, савлагаа, үнэ, суваг, мессежээ тохируулж "
      + "<b>сарын ашгийг хамгийн их</b> болгож, 2 дахь бүтээгдэхүүний <b>каннибалчлалыг</b> (өөрийн борлуулалтаа идэх) тооцно.",
    kit: ["Хэсэгчилсэн ашигтай байдлын самбар (4 сегмент)", "3D тавиур: 5 бүтээгдэхүүн, үнийн шошго", "4 сегментийн 40 хэрэглэгч — сонголтоороо алхана", "Бүх хослолын тооллого (≈10⁵ хувилбар)"],
    theory: "<p><b>Ашигтай байдал:</b> U<sub>sj</sub> = c + брэнд<sub>s</sub> + чанар<sub>s</sub> + савлагаа<sub>s</sub> + β<sub>s</sub>·(P − 25) + ln(хүртээмж<sub>s,суваг</sub>); "
      + "онцолсон шинжийн хэсэг ×1.2. «Авахгүй» сонголт U<sub>0</sub> = 0.</p><p><b>Олон гишүүнт логит:</b> хувь<sub>sj</sub> = e<sup>U<sub>sj</sub></sup> / (1 + Σ<sub>k</sub> e<sup>U<sub>sk</sub></sup>). "
      + "Шинэ бүтээгдэхүүн нэмэхэд бусад бүх сонголтын хувь <i>пропорциональ</i> буурна (IIA шинж) — тиймээс манай 1-р бүтээгдэхүүнээс ч хувь авна.</p>"
      + "<p><b>Төлөх хүсэл (WTP):</b> шинжийн ашигтай байдлын зөрүү / |β| — жишээ нь дээд чанарын нэмэгдэл = (U<sub>дээд</sub> − U<sub>энгийн</sub>) / |β| мянга ₮.</p>"
      + "<p><b>Ашиг</b> = Σ<sub>s</sub> хэмжээ<sub>s</sub>·хувь<sub>s</sub>·(P·(1 − сувгийн маржин) − хүргэлт − өртөг) − тогтмол. <b>Каннибалчлал</b> = 1-р бүтээгдэхүүний борлуулалт "
      + "(2-р бүтээгдэхүүнгүй) − (2-р бүтээгдэхүүнтэй). Хоёр бүтээгдэхүүн нэг сувгийн тавиурын зайг хуваах тул тус бүрийн хүртээмж ×0.65 (U += ln 0.65), нэмэлт тогтмол 45 сая ₮/сар.</p>",
    steps: ["Сегмент бүрийн хэмжээ, төлөх хүслийг самбараас уншина.", "Чанар, савлагаа, үнэ, суваг, мессежийг сольж сегментийн хувь хэрхэн өөрчлөгдөхийг ажиглана.",
      "Графикийг «Ашиг – үнэ» болгож энэ хослолын оновчтой үнийг олно.", "2 дахь бүтээгдэхүүн нэмж каннибалчлалыг тооцно.", "«Хувилбарыг хүснэгтэд» дарж хувилбаруудаа харьцуулна.",
      "«Оновчтойг харуулах» дарж бүх хослолын тооллоготой харьцуулна."],
    params: [{ k: "q", n: "Чанар", opts: MXQ.map((n, i) => [i, n]), v: 1 }, { k: "k", n: "Савлагаа", opts: MXK.map((n, i) => [i, n]), v: 0 },
      { k: "p", n: "Үнэ", u: "мянга ₮", min: MX.PMIN, max: MX.PMAX, step: 1, v: 28 }, { k: "c", n: "Суваг", opts: MXCH.map((n, i) => [i, n]), v: 0 },
      { k: "m", n: "Мессеж (онцлох шинж)", opts: MXM.map((n, i) => [i, n]), v: 0 }, { k: "two", n: "2 дахь бүтээгдэхүүн", bool: true, v: false },
      { k: "q2", n: "2-р бүтээгдэхүүний чанар", opts: MXQ.map((n, i) => [i, n]), v: 0 }, { k: "p2", n: "2-р бүтээгдэхүүний үнэ", u: "мянга ₮", min: MX.PMIN, max: MX.PMAX, step: 1, v: 18 },
      { k: "gr", n: "График", opts: [["seg", "Сегмент бүрийн хувь"], ["curve", "Ашиг – үнийн муруй"]], v: "seg" }],
    actions: [{ k: "add", n: "Хувилбарыг хүснэгтэд", icon: "plus", pri: true }, { k: "best", n: "Оновчтойг харуулах", icon: "eye" }, { k: "new", n: "Шинэ зах зээл", icon: "shuffle" }],
    chart: { x: "Сегмент", y: "Манай хувь, %", type: "line", series: [] },
    cols: ["№", "Чанар", "Савлагаа", "Үнэ, мян₮", "Суваг", "Мессеж", "2-р бүтээгдэхүүн", "Хувь, %", "Борлуулалт, ш/сар", "Каннибалчлал, ш", "Ашиг, сая₮/сар"],
    view: B.stage(16, 7.2, { h: 5.2 }),
    reset: () => regen(),
    onParam(k) { fresh(false); if (k === "gr" && X.p.gr === "curve") X.step(2); else if (k === "two" || k === "q2" || k === "p2") { if (X.p.two) X.step(3); } else if (k !== "gr") X.step(1); },
    onAction(k) {
      if (k === "add") { row(); X.step(0); X.step(4); X.note(`Хувилбар ${st.n}: ашиг ${money(E.profit * 1e6)}/сар, хувь ${pct(E.share)}`); }
      else if (k === "best") {
        if (!st.n) { X.note("Эхлээд дор хаяж нэг хувилбараа «Хувилбарыг хүснэгтэд» нэмнэ үү"); return; }
        const b = best(), d = b.d, e = mixEval(W, d); st.best = 1; X.step(5); ui(); dash.dirty();
        const cur = E.profit, why = d.two ? `2-р бүтээгдэхүүн ${nfi(mixEval(W, d).u2)} ш нэмж ${nfi(e.cann)} ш-ийг 1-рээс идсэн ч тогтмол ${MX.FIX2} сая ₮-ийг нөхөх ахиу ашиг өгсөн`
          : `2-р бүтээгдэхүүн нэмбэл 1-рийн борлуулалтыг идэж, тогтмол ${MX.FIX2} сая ₮-ийг нөхөхгүй`;
        X.result(`<b>Бүх хослол (${nfi(b.n)} үнэлгээ):</b> ${esc(MXQ[d.q])} чанар, ${esc(MXK[d.k].toLowerCase())} савлагаа, ${d.p} мянга ₮, ${esc(MXCH[d.c].toLowerCase())}, `
          + `мессеж «${esc(MXM[d.m])}»${d.two ? `, 2-р бүтээгдэхүүн ${esc(MXQ[d.q2].toLowerCase())} ${d.p2} мянга ₮` : ""} → <b>${esc(money(b.v * 1e6))}/сар</b>.<br>`
          + `Таны одоогийн хувилбар ${esc(money(cur * 1e6))} — оновчтойгоос ${pct(gap(), 1)} доогуур.<br><b>Яагаад:</b> ${why}; нэгжийн ахиу ашиг ${nf(e.m1, 1)} мянга ₮, `
          + `хамгийн их хувьтай сегмент — ${esc(MXS[e.seg.map((s, i) => [s[0] + s[1], i]).sort((a, b2) => b2[0] - a[0] || a[1] - b2[1])[0][1]])}.`);
      } else if (k === "new") { regen(); X.clearRows(); X.result(null); }
    },
    read() {
      return [["Зах зээлийн хувь", pct(E.share)], ["Борлуулалт", nfi(E.u1 + E.u2), "ш/сар"], ["Ашиг", money(E.profit * 1e6), "/сар"], ["Каннибалчлал", X.p.two ? nfi(E.cann) : "—", "ш/сар"],
        ["Нэгжийн ахиу ашиг", nf(E.m1, 1), "мянга ₮"], ["Оновчтойгоос зөрүү", st.best || st.n ? pct(gap(), 1) : "—"]];
    },
    busy: () => false,
    snap: () => pack(st),
    load(s) { const s0 = st.seed; keep(st, s); st.seed = clamp(Math.floor(fin(st.seed, 1)), 1, 4294967295); st.n = clamp(Math.round(fin(st.n)), 0, 999); st.best = st.best ? 1 : 0;
      if (st.seed !== s0) { W = mixWorld(st.seed); BEST = null; key = ""; } K.settle(); fresh(true); if (st.best) { best(); ui(); } },
  };
};
M.mix.model = { MX, world: mixWorld, evaluate: mixEval, best: mixBest, fix: mixFix };

/* ======================= strat — брэндийн юүлүүр [Т] =======================
   Төлөв (хүн амын хувь): танигдалт A → авч үзэх C → илүүд үзэх P → худалдан авагч B → үнэнч L. Зар: Ad = 0.6·Ad₋₁ + зар, f = Ad²/(Ad² + 250²),
   A′ = A + (1 − A)·0.5·f − 0.08·A. C, P-ийн шилжилт брэндийн харьцангуй хүчээр (mci; 4·хувь ≤ 1.5): C′ = C + 0.4·(A′ − C)·4s − 0.06·C, P′ = P + 0.35·(C′ − P)·4s − 0.07·P.
   Промо гүн δ = 0.25·промо/(промо + 150): бодит үнэ a = индекс·(1 − δ); жишиг үнэ ref′ = 0.7·ref + 0.3·a; илүүд үзэлтэд (a/ref)^−4 (a > ref) эсвэл ^−1.5
   (алдагдлаас зайлсхийх), (a/зах зээлийн дундаж)^−1.5; худалдан авалтад (ref/a)^1.5 (a > ref) эсвэл ^0.3.
   Худалдан авалтын хувь ∝ түгээлт·(0.7·P + 0.2·(C − P)·(1 + 10δ) + 0.6·(A − C)·δ + L)·(a/ā)^−2.5, категори 0.6·400 000 хүн × 3 ш (промо категорийг тэлнэ).
   Промо зардал = хөнгөлөлтийн өртөг (ахиу ашгийг энгийн үнээр тооцоод промог зардалд хасна).
   Маркетингийн өгөөж = (ахиу ашиг − зар, промо, хөтөлбөргүй үеийн ахиу ашиг − зардал)/зардал (бусдын шийдвэр, шуугиан ижил). Оноо = Σ ашиг + 0.5·Δ брэндийн үнэ цэнэ. */
const SG = { N: 8, POP: 400000, BUYQ: 0.6, UNITS: 3, P0: 10000, UC: 5000, FIX: 120, K: 250, BVK: 20, P: { ad: 200, promo: 100, idx: 100, dist: 70, crm: 40 } };
const SGT = ["Танигдалт", "Авч үзэх", "Илүүд үзэх", "Худалдан авагч", "Үнэнч"];
const sgFix = (d) => { const f = (k, a, b) => clamp(Math.round(fin(+d?.[k], SG.P[k])), a, b);
  return { ad: f("ad", 0, 600), promo: f("promo", 0, 400), idx: f("idx", 80, 120), dist: f("dist", 40, 100), crm: f("crm", 0, 200) }; };
const sgInit = (R) => ({ tm: TN.map(() => { const A = 0.45 + 0.2 * R(), C = 0.6 * A, P = 0.4 * C;
  return { A, C, P, L: 0.5 * P, B: 0.15, ad: 300, ref: 100, q: clamp(1 + 0.08 * R.g(), 0.85, 1.15), cum: 0, bv0: 100 * A * P * SG.BVK, bei: 100 * A * P, last: null }; }) });
function sgCore(w0, D, nz) {
  const w = JSON.parse(JSON.stringify(w0)), tm = w.tm, n = tm.length;
  const del = D.map((d) => 0.25 * d.promo / (d.promo + 150)), a = D.map((d, i) => d.idx * (1 - del[i])), avgA = sum(a) / n, avgI = sum(D.map((d) => d.idx)) / n;
  tm.forEach((q, i) => { q.ad = 0.6 * q.ad + D[i].ad; const f = q.ad ** 2 / (q.ad ** 2 + SG.K ** 2); q.f = f; q.A = clamp(q.A + (1 - q.A) * 0.5 * f - 0.08 * q.A, 0, 1); });
  const sC = BIZ.mci(tm.map((q, i) => [q.ad + 30, D[i].dist]), [0.5, 1]);
  tm.forEach((q, i) => { q.C = clamp(q.C + 0.4 * (q.A - q.C) * Math.min(1.5, n * sC[i]) - 0.06 * q.C, 0, q.A); });
  const sP = BIZ.mci(tm.map((q, i) => [q.q, (a[i] / q.ref) ** (a[i] > q.ref ? 1.6 : 0.6), a[i] / avgA, D[i].crm + 20, q.ad + 30]), [1.5, -2.5, -1.5, 0.15, 0.25]);
  tm.forEach((q, i) => { q.P = clamp(q.P + 0.35 * (q.C - q.P) * Math.min(1.5, n * sP[i]) - 0.07 * q.P, 0, q.C); });
  const raw = tm.map((q, i) => (D[i].dist / 100) ** 0.7 * (q.ref / a[i]) ** (a[i] > q.ref ? 1.5 : 0.3)
    * (0.7 * q.P + 0.2 * (q.C - q.P) * (1 + 10 * del[i]) + 0.6 * (q.A - q.C) * del[i] + 1.0 * q.L) * (a[i] / avgA) ** -2.5), rt = sum(raw) || 1;
  const pool = SG.BUYQ * (1 + 0.3 * sum(del) / n) * clamp(1 + 0.03 * nz, 0.9, 1.1), out = [];
  tm.forEach((q, i) => {
    const d = D[i], sh = raw[i] / rt, B = clamp(pool * sh, 0, 1), vol = SG.POP * B * SG.UNITS, gm = vol * (SG.P0 * d.idx / 100 - SG.UC) / 1e6, dc = 3.5 * (d.dist - 40);
    const spend = d.ad + d.promo + d.crm, profit = gm - spend - dc - SG.FIX; q.L = clamp(0.75 * q.L + 0.3 * B * (0.4 + 0.9 * d.crm / (d.crm + 60)), 0, q.P); q.B = B; q.ref = 0.7 * q.ref + 0.3 * a[i];
    const bei = 100 * q.A * q.P * (d.idx / avgI), bv = bei * SG.BVK; q.bei = bei; q.cum += profit; q.last = { ...d };
    out.push({ ...d, share: sh, A: q.A, C: q.C, P: q.P, B, L: q.L, f: q.f, del: del[i], ref: q.ref, a: a[i], vol, gm, profit, cum: q.cum, bei, bv, score: q.cum + 0.5 * (bv - q.bv0), spend, dc });
  });
  return { world: w, out };
}
function sgAI(w, t, i, R) {
  if (i === 1) return { ad: 320, promo: 40, idx: 108, dist: 75, crm: 60 };
  if (i === 2) return { ad: 90, promo: 300, idx: 98, dist: 85, crm: 20 };
  const tm = w.tm; if (!tm[0].last) return { ad: 200, promo: 120, idx: 100, dist: 70, crm: 40 };
  let L = 0; tm.forEach((q, j) => { if (q.cum > tm[L].cum) L = j; }); const ld = tm[L].last, nz = () => 1 + 0.05 * (2 * R() - 1);
  return { ad: ld.ad * nz(), promo: ld.promo * nz(), idx: ld.idx * (1 + 0.02 * (2 * R() - 1)), dist: ld.dist, crm: ld.crm * nz() };
}
function sgStep(w, D, t, R) {
  const nz = R.g(), r = sgCore(w, D, nz), msg = [];
  r.out.forEach((o, i) => { const D0 = D.map((d, j) => (j === i ? { ...d, ad: 0, promo: 0, crm: 0 } : d)), b = sgCore(w, D0, nz).out[i]; o.mroi = o.spend > 0 ? (o.gm - b.gm - o.spend) / o.spend : 0; });
  r.out.forEach((o, i) => { if (o.ref < 92) msg.push(`${TN[i]}: жишиг үнэ ${nf(o.ref, 0)} болж буурав — энгийн үнэ «үнэтэй» санагдана`); });
  return { world: r.world, out: r.out, msg };
}

M.strat = (X, K, B) => {
  const G = game({ rounds: SG.N, teams: TN, init: sgInit, fix: sgFix, ai: sgAI, step: sgStep }), M6 = (v) => money(v * 1e6);
  const KP = [{ k: "score", n: "Оноо (ашиг + 0.5·Δ брэндийн үнэ цэнэ)", s: "Оноо", f: (v) => M6s(v * 1e6), u: "сая ₮" }, { k: "share", n: "Зах зээлийн хувь", s: "Хувь", f: (v) => pct(v, 1), u: "%", cv: (v) => v * 100 },
    { k: "bei", n: "Брэндийн үнэ цэнийн индекс", s: "Индекс", f: (v) => nf(v, 1) }, { k: "mroi", n: "Маркетингийн өгөөж (MROI)", s: "MROI", f: (v) => pct(v, 0), u: "%", cv: (v) => v * 100 },
    { k: "profit", n: "Улирлын ашиг", f: (v) => M6s(v * 1e6), u: "сая ₮" }, { k: "A", n: "Танигдалт", f: (v) => pct(v, 0), u: "%", cv: (v) => v * 100 },
    { k: "P", n: "Илүүд үзэх", f: (v) => pct(v, 1), u: "%", cv: (v) => v * 100 }, { k: "ref", n: "Жишиг үнэ (индекс)", f: (v) => nf(v, 1) }];
  const R = B.round(G, { unit: "улирал", kpis: KP, lead: "score", show: ["score", "share", "bei", "mroi"], at: [-4.35, 0, -2.75], w: 7.2, h: 3.9, y: 1.35,
    row: (i) => { const o = G.hist[i].out[0]; return [i + 1, o.ad, o.promo, o.idx, o.dist, o.crm, +(o.share * 100).toFixed(1), +(o.A * 100).toFixed(0), +(o.P * 100).toFixed(1), +o.bei.toFixed(1),
      Math.round(o.profit), +(o.mroi * 100).toFixed(0)]; } });
  K.put(K.plate(16, 7.2, "#d5dce6"));
  // сурталчилгааны самбар: S хэлбэрийн хариу муруй, 4 брэндийн цэг; жишиг үнэ
  const bb = K.board({ w: 5.4, h: 3.0, at: [4.95, 0, -2.85], y: 1.75, px: 1000, title: "Сурталчилгааны самбар", draw(c, W, H) {
    tx(c, "Сурталчилгааны хариу: f = Ad² / (Ad² + 250²)", 20, 30, { s: 27, w: 800, c: "#1e3a8a", max: W - 40 }); const tm = G.world.tm;
    const pts = []; for (let x = 0; x <= 1000; x += 20) pts.push([x, x * x / (x * x + SG.K ** 2)]);
    B.draw.lines(c, 10, 52, W * 0.64, H - 62, [{ n: "f(Ad)", pts, c: "#64748b", w: 3 }], { xr: [0, 1000], yr: [0, 1], s: 19, xl: "Хуримтлагдсан зар, сая ₮", legend: false,
      over: (sx, sy) => tm.forEach((q, i) => { const v = Math.min(1000, q.ad); c.fillStyle = TEAM[i]; c.beginPath(); c.arc(sx(v), sy(v * v / (v * v + SG.K ** 2)), i ? 9 : 13, 0, 7); c.fill(); }) });
    const x0 = W * 0.67, o = G.out(); tx(c, "Жишиг үнэ / промо гүн", x0, 74, { s: 21, w: 800, c: "#334155", max: W - x0 - 12 });
    tm.forEach((q, i) => { const y = 112 + i * 64; c.fillStyle = TEAM[i]; c.fillRect(x0, y - 16, 8, 32); tx(c, TN[i], x0 + 16, y - 6, { s: 20, w: 700, max: 110 });
      tx(c, `${nf(q.ref, 1)} · ${o ? pct(o[i].del, 0) : "—"}`, W - 14, y - 6, { s: 20, w: 800, a: "right", c: q.ref < 92 ? "#b91c1c" : "#0f172a", max: 150 });
      meter(c, x0 + 16, y + 12, W - x0 - 30, 9, (q.ref - 70) / 50, q.ref < 92 ? "#ef4444" : TEAM[i]); });
    tx(c, "сургалтын зохиомол өгөгдөл", W - 14, H - 12, { s: 16, w: 600, c: "#94a3b8", a: "right" });
  } });
  // 5 шатлалт юүлүүр: давхарга бүр 4 брэндийн өнгөт хэсэгтэй (өргөн ∝ хувь)
  const FXc = 2.4, FZ = 1.35, TY = [1.72, 1.34, 0.96, 0.58, 0.2];
  const seg = TY.map((y) => TN.map((n, i) => { const m = K.mesh(K.boxGeo(), TEAM[i]); m.position.set(FXc, y, FZ); m.scale.set(0.01, 0.3, 0.8); K.root.add(m); return m; }));
  SGT.forEach((n, l) => { const t = K.text(n, { h: 0.24, size: 56, color: "#1e293b", bg: "#ffffff" }); t.position.set(FXc - 3.75, TY[l] + 0.15, FZ + 0.42); K.root.add(t); });
  const cw = TY.map(() => [0, 0, 0, 0]);
  function funnel(now) {
    const tm = G.world.tm, V = tm.map((q) => [q.A, q.C, q.P, q.B, q.L]), sc = Math.min(2.6, 6.2 / Math.max(1, sum(V.map((v) => v[0]))));
    const tgt = TY.map((y, l) => V.map((v) => v[l] * sc)), from = cw.map((r) => r.slice());
    const app = (k) => TY.forEach((y, l) => { const w = from[l].map((v, i) => v + (tgt[l][i] - v) * k), tot = sum(w); let x = FXc - tot / 2;
      w.forEach((v, i) => { cw[l][i] = v; const m = seg[l][i]; m.scale.x = Math.max(0.005, v - 0.02); m.position.x = x + v / 2; x += v; }); });
    if (now) app(1); else K.tween(0.9, app, null, "sgf");
  }
  const kpiOf = () => (KP.some((q) => q.k === X.p.kpi) ? X.p.kpi : "score"), rankMe = () => G.rank("score").indexOf(0) + 1;
  const dec = () => sgFix({ ad: X.p.ad, promo: X.p.promo, idx: X.p.idx, dist: X.p.dist, crm: X.p.crm });
  function ui() {
    const d = dec(), q = G.world.tm[0], del = 0.25 * d.promo / (d.promo + 150), a = d.idx * (1 - del), ad2 = 0.6 * q.ad + d.ad;
    let h = `<p style="margin:0 0 4px;font-size:13px"><b>Төлөвлөж буй:</b> хуримтлагдсан зар ${nf(ad2, 0)} сая ₮ → f = ${nf(ad2 * ad2 / (ad2 * ad2 + SG.K ** 2), 2)}; промо гүн ${pct(del, 0)}, `
      + `бодит үнэ ${nf(a, 1)} (жишиг ${nf(q.ref, 1)} → ${nf(0.7 * q.ref + 0.3 * a, 1)}). Түгээлтийн зардал ${nf(3.5 * (d.dist - 40), 0)} сая ₮, нийт маркетинг ${d.ad + d.promo + d.crm} сая ₮.</p>`;
    h += tb("Юүлүүр (хүн амын хувь)", ["Шат", ...TN], SGT.map((n, l) => tr([n, ...G.world.tm.map((z) => pct([z.A, z.C, z.P, z.B, z.L][l], 1))])));
    const o = G.out()?.[0]; if (o) h += tb(`${G.t}-р улирал (Та)`, null, [tr(["Ахиу ашиг", M6(o.gm)]), tr(["Маркетинг + түгээлт + тогтмол", M6(-(o.spend + o.dc + SG.FIX))]), tr(["Ашиг", M6(o.profit)], 1),
      tr(["Маркетингийн өгөөж (MROI)", pct(o.mroi, 0)])]);
    K.ui(h);
  }
  function verdict() {
    const H = G.hist.map((h) => h.out[0]), last = H[H.length - 1], rk = rankMe(), ld = G.rank("score")[0], s = (f) => sum(H.map(f)), n = H.length;
    const minRef = Math.min(...H.map((o) => o.ref)), avgF = s((o) => o.f) / n, promo = s((o) => o.promo), ad = s((o) => o.ad), mr = s((o) => o.mroi * o.spend) / Math.max(1, s((o) => o.spend));
    let why;
    const iMin = H.findIndex((o) => o.ref === minRef), mxP = Math.max(...H.map((o) => o.promo));
    if (minRef < 93 && iMin < n - 1 && last.promo < 0.5 * mxP) why = `промо жишиг үнийг ${iMin + 1}-р улиралд ${nf(minRef, 0)} хүртэл бууруулсан; `
      + `промо багасахад бодит үнэ жишгээс дээгүүр гарч «алдагдал» мэт санагдсан тул хувь `
      + `${pct(H[iMin].share, 1)}-иас ${pct(last.share, 1)} болж унасан (алдагдлаас зайлсхийх: (a / ref)-ийн нөлөө үнэ жишгээс дээш үед хүчтэй).`;
    else if (minRef < 92 && promo > ad) why = `промо зардал (${M6(promo)}) зараас (${M6(ad)}) их байсан тул жишиг үнэ ${nf(minRef, 0)} хүртэл унаж, промогүйгээр борлуулах боломж алдагдсан; `
      + `брэндийн индекс ${nf(H[0].bei, 1)} → ${nf(last.bei, 1)}.`;
    else if (avgF < 0.3) why = `хуримтлагдсан зар S муруйн доод хэсэгт (дундаж f = ${nf(avgF, 2)}) байсан — зар бага үед нөлөө нь зардлын квадратаар л өсдөг тул танигдалт ${pct(H[0].A, 0)} → ${pct(last.A, 0)}.`;
    else if (avgF > 0.85) why = `хуримтлагдсан зар ханалтын хэсэгт (дундаж f = ${nf(avgF, 2)}) — нэмэлт зар бараг нөлөөгүй тул жигнэсэн маркетингийн өгөөж ${pct(mr, 0)} болсон.`;
    else why = `жигнэсэн маркетингийн өгөөж ${pct(mr, 0)}: зар, промо, хөтөлбөргүй үеийн ахиу ашигтай харьцуулбал нэг төгрөг бүр ${nf(1 + mr, 2)} ₮ ахиу ашиг авчирсан; `
      + ` брэндийн индекс ${nf(H[0].bei, 1)} → ${nf(last.bei, 1)}.`;
    return `<b>Тоглоом дууслаа: ${rk}-р байр.</b> Оноо ${esc(M6(last.score))} (хуримтлагдсан ашиг ${esc(M6(last.cum))} + 0.5 × брэндийн үнэ цэнийн өөрчлөлт ${esc(M6(last.bv - G.world.tm[0].bv0))})`
      + `${rk > 1 ? `; тэргүүлэгч ${TN[ld]}: ${esc(M6(G.out()[ld].score))}` : ""}.<br>Зах зээлийн хувь ${pct(last.share)}, танигдалт ${pct(last.A, 0)}, үнэнч ${pct(last.L, 1)}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) { R.sync(kpiOf()); bb.dirty(); funnel(now); ui(); X.result(G.done ? verdict() : null); }
  const pr = (k, n, u, min, max, step, v) => ({ k, n, u, min, max, step, v });
  return {
    title: "Маркетингийн стратеги: брэндийн юүлүүр, 8 улирал",
    goal: "Дөрвөн брэнд 8 улирал өрсөлдөнө. Брэнд бүтээх зар, промо, үнэ, түгээлт, харилцагчийн хөтөлбөрөөр танигдалт → авч үзэх → илүүд үзэх → худалдан авалт → үнэнч байдлын "
      + "юүлүүрийг удирдаж <b>оноогоор</b> (хуримтлагдсан ашиг + 0.5·брэндийн үнэ цэнийн өөрчлөлт) тэргүүлнэ.",
    kit: ["Онооны самбар (4 брэнд)", "5 шатлалт 3D юүлүүр (брэнд бүрийн өнгөт давхарга)", "Сурталчилгааны самбар: S хэлбэрийн хариу муруй, жишиг үнэ", "Улирлын ашиг, маркетингийн өгөөж"],
    theory: "<p><b>Сурталчилгааны хуримтлал:</b> Ad<sub>t</sub> = 0.6·Ad<sub>t−1</sub> + зар<sub>t</sub>; хариу f = Ad² / (Ad² + K²), K = 250 — бага зар бараг нөлөөгүй, "
      + "дунд хэсэгт хамгийн их ахиу нөлөө, их зарын үед ханалт (S муруй).</p><p><b>Танигдалт:</b> A′ = A + (1 − A)·0.5·f − 0.08·A (мартагдал). Авч үзэх, илүүд үзэх "
      + "шилжилт нь брэндийн харьцангуй хүчээр (MCI): хувь<sub>i</sub> = Πx<sub>ij</sub><sup>e<sub>j</sub></sup> / Σ<sub>k</sub>Πx<sub>kj</sub><sup>e<sub>j</sub></sup>.</p>"
      + "<p><b>Промо ба жишиг үнэ:</b> промо гүн δ = 0.25·промо / (промо + 150), бодит үнэ a = индекс·(1 − δ); жишиг үнэ ref′ = 0.7·ref + 0.3·a. Промо энэ улиралд "
      + "борлуулалт өсгөх ч жишиг үнийг бууруулж, дараагийн улиралд энгийн үнийг «үнэтэй» болгоно. Алдагдлаас зайлсхийх: илүүд үзэлтэд (a / ref)<sup>−4</sup> (үнэ жишгээс дээш), (a / ref)<sup>−1.5</sup> (доош).</p>"
      + "<p><b>Брэндийн үнэ цэнийн индекс</b> = 100·A·P·(үнийн индекс / дундаж). <b>Маркетингийн өгөөж</b> (MROI) = (ахиу ашиг − зар, промо, хөтөлбөргүй үеийн ахиу ашиг − зардал) / зардал.</p>",
    steps: ["Зар, промо, үнийн индекс, түгээлт, харилцагчийн хөтөлбөрийг тохируулна.", "«Үеийг явуулах» дарж юүлүүрийн давхарга бүр хэрхэн өөрчлөгдөхийг ажиглана.",
      "Сурталчилгааны самбар дээр өөрийн цэг S муруйн аль хэсэгт байгааг олно.", "Промог 2–3 улирал дараалан өсгөж жишиг үнэ, илүүд үзэх хувь хэрхэн буурахыг харна.",
      "Графикийн үзүүлэлтийг (MROI, брэндийн индекс) сольж харьцуулна.", "8 улирлыг дуусгаж дүгнэлтийг уншина."],
    params: [pr("ad", "Брэнд бүтээх зар", "сая ₮", 0, 600, 10, 200), pr("promo", "Идэвхжүүлэлт (промо)", "сая ₮", 0, 400, 10, 100), pr("idx", "Үнийн индекс", "", 80, 120, 1, 100),
      pr("dist", "Түгээлт (хүртээмж)", "%", 40, 100, 5, 70), pr("crm", "Харилцагчийн хөтөлбөр", "сая ₮", 0, 200, 10, 40), { k: "kpi", n: "Графикийн үзүүлэлт", opts: KP.map((q) => [q.k, q.n]), v: "score" }],
    actions: R.actions,
    chart: { x: "Улирал (1–8)", y: "Оноо, сая ₮", type: "both", series: TN.map((n, i) => ({ n, c: TEAM[i] })), xr: [1, SG.N] },
    cols: ["Улирал", "Зар", "Промо", "Үнэ", "Түгээлт, %", "Хөтөлбөр", "Хувь, %", "Танигдалт, %", "Илүүд үзэх, %", "Индекс", "Ашиг, сая₮", "MROI, %"],
    view: B.stage(16, 7.2, { h: 5.4 }),
    reset() { G.reset(seed0()); K.settle(); draw(true); },
    onParam(k) { if (k === "kpi") { R.chart(kpiOf()); X.step(4); } else ui(); },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(dec())[0]; X.step(0); X.step(1); X.step(2); if (G.hist.filter((h) => h.out[0].promo >= 200).length >= 2) X.step(3); if (G.done) X.step(5);
        draw(false); X.note(`${G.t}-р улирал: хувь ${pct(o.share)}, ашиг ${M6(o.profit)}, MROI ${pct(o.mroi, 0)}, байр ${rankMe()}/4`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах улирал алга"); return; } draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    read() {
      const q = G.world.tm[0], o = G.out()?.[0];
      return [["Улирал", `${G.t} / ${SG.N}`], ["Оноо", o ? M6(o.score) : "—"], ["Зах зээлийн хувь", o ? pct(o.share) : "—"], ["Танигдалт / илүүд үзэх", `${pct(q.A, 0)} / ${pct(q.P, 1)}`],
        ["Жишиг үнэ", nf(q.ref, 1)], ["MROI", o ? pct(o.mroi, 0) : "—"], ["Байр", G.t ? `${rankMe()} / 4` : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else R.chart(kpiOf()); },
  };
};
M.strat.model = { SG, fix: sgFix, init: sgInit, ai: sgAI, step: sgStep, core: sgCore, teams: TN };

/* ======================= shelf — планограмм [О] =======================
   Гондол 4 түвшин × 12 нүд (нүд = 10 см); 10 бараа, 4 ангилал. Төлөвлөгөө = [[түвшин, эгнээ] × 10], түвшин бүрд Σ өргөн·эгнээ ≤ 12.
   Эрэлт_i = суурь·[0.7, 1.0, 0.85, 0.55][түвшин]·эгнээ^0.2·(1 + 0.08·нөхөх ангилал нэг түвшинд)·(үнэ 9-өөр төгсвөл 1.04). Нөөц = эгнээ·гүн (өдөр бүр дүүргэнэ);
   эрэлт > нөөц → тасалдал, алдсан борлуулалтын 30 % нь ижил ангиллын нөөцтэй бараанд шилжинэ (тавиургүй барааных ч). Түвшин дотор ангиллаар эрэмбэлж байрлуулна.
   auto — нүдэнд ногдох ахиу ашгаар шунахай; best — шунахай + 4 санамсаргүй эхлэлээс нэг бараа ба хос (түвшин солих, эгнээ шилжүүлэх) хайлт. */
const SHF = { LV: [0.7, 1.0, 0.85, 0.55], CAP: 12, MAXF: 6, SUB: 0.3, COMP: 0.08, P9: 1.04 };
const SHN = [["Кофе (үр)", 0, 12000, 8, 6], ["Шуурхай кофе", 0, 6000, 14, 8], ["Ногоон цай", 0, 4500, 7, 8], ["Жигнэмэг", 1, 3500, 18, 6], ["Шоколад", 1, 5000, 12, 10],
  ["Ус 0.5 л", 2, 1200, 30, 6], ["Жүүс 1 л", 2, 4500, 9, 4], ["Газтай ундаа", 2, 2500, 16, 5], ["Чипс", 3, 3000, 20, 5], ["Самар", 3, 6500, 7, 8]]; // [нэр, ангилал, үнэ, суурь эрэлт, гүн]
const SHC = ["Кофе, цай", "Жигнэмэг, чихэр", "Ундаа", "Хөнгөн зууш"], SHCC = ["#92400e", "#db2777", "#0891b2", "#ca8a04"], SHL = ["Дээд", "Нүдний түвшин", "Бүсэлхий", "Доод"];
function shWorld(seed) {
  const R = rx(hash(seed, "shelf"));
  return { seed, sku: SHN.map(([n, c, p0, d0, dp], i) => { const p9 = R() < 0.5, p = Math.max(1000, Math.round(p0 * (0.9 + 0.2 * R()) / 1000) * 1000) - (p9 ? 10 : 0);
    return { n, c, p, p9, mg: Math.round(p * (0.18 + 0.17 * R()) / 10) * 10, d: +(d0 * (0.8 + 0.4 * R())).toFixed(1), dp: clamp(dp + R.int(-1, 1), 3, 12), w: i === 6 || i === 7 || R() < 0.15 ? 2 : 1,
      h: 0.3 + 0.25 * R() }; }) };
}
const shUsed = (W, plan) => { const u = [0, 0, 0, 0]; plan.forEach(([L, f], i) => { u[L] += W.sku[i].w * f; }); return u; };
const shOk = (W, plan) => shUsed(W, plan).every((v) => v <= SHF.CAP);
function shEval(W, plan) {
  const S = W.sku, n = S.length, on = plan.map((q) => q[1] > 0), cats = [0, 1, 2, 3].map((L) => new Set(S.filter((s, i) => on[i] && plan[i][0] === L).map((s) => s.c)));
  const r = S.map((s, i) => { const [L, f] = plan[i], adj = on[i] && cats[L].has(s.c ^ 1) ? 1 : 0, D = on[i] ? s.d * SHF.LV[L] * f ** 0.2 * (1 + SHF.COMP * adj) * (s.p9 ? SHF.P9 : 1) : s.d * 0.85;
    const stock = f * s.dp, sold = Math.min(D, stock); return { D, stock, sold, lost: D - sold, sub: 0, adj }; });
  [0, 1, 2, 3].forEach((c) => { const ix = S.map((s, i) => i).filter((i) => S[i].c === c), pool = SHF.SUB * sum(ix.map((i) => r[i].lost)), sp = ix.map((i) => (on[i] ? r[i].stock - r[i].sold : 0)), t = sum(sp);
    if (t > 0) ix.forEach((i, k) => { r[i].sub = Math.min(sp[k], pool * sp[k] / t); }); });
  const o = { r, cat: [0, 0, 0, 0], profit: 0, rev: 0, cells: sum(shUsed(W, plan)), D: 0, lost: 0, stock: 0, moved: 0 };
  r.forEach((q, i) => { const u = q.sold + q.sub, pf = u * S[i].mg; q.pf = pf; o.cat[S[i].c] += pf; o.profit += pf; o.rev += u * S[i].p; o.moved += u;
    if (on[i]) { o.D += q.D; o.lost += q.lost; o.stock += q.stock; } });
  o.so = o.D > 0 ? o.lost / o.D : 0; o.rpm = o.cells > 0 ? o.rev / (o.cells * 0.1) : 0; o.turn = o.stock > 0 ? o.moved / o.stock : 0; return o;
}
const shCopy = (p) => p.map((q) => q.slice());
function shGreedy(W, start) {
  const S = W.sku; let plan = start ? shCopy(start) : S.map(() => [1, 0]), cur = shEval(W, plan).profit, n = 0;
  for (let it = 0; it < 80; it++) {
    let best = null;
    S.forEach((s, i) => { const [L0, f] = plan[i]; if (f >= SHF.MAXF) return; for (const L of f > 0 ? [L0] : [0, 1, 2, 3]) { const c = shCopy(plan); c[i] = [L, f + 1]; if (!shOk(W, c)) continue;
      const v = (shEval(W, c).profit - cur) / s.w; n++; if (v > 1e-9 && (!best || v > best.v)) best = { v, c }; } });
    if (!best) break; plan = best.c; cur = shEval(W, plan).profit;
  }
  return { plan, v: cur, n };
}
function shLocal(W, plan0, cap) {
  let plan = shCopy(plan0), cur = shEval(W, plan).profit, n = 0, imp = true; const N = plan.length;
  const tryc = (c) => { if (!shOk(W, c)) return false; n++; const v = shEval(W, c).profit; if (v > cur + 1e-9) { plan = c; cur = v; return true; } return false; };
  while (imp && n < cap) {
    imp = false;
    for (let i = 0; i < N && n < cap; i++) for (let L = 0; L < 4; L++) for (let f = 0; f <= SHF.MAXF; f++) {
      if (plan[i][0] === L && plan[i][1] === f) continue; const c = shCopy(plan); c[i] = [L, f]; if (tryc(c)) imp = true; }
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N && n < cap; j++) {
      let c = shCopy(plan); [c[i][0], c[j][0]] = [c[j][0], c[i][0]]; if (tryc(c)) imp = true;
      for (const [a, b] of [[i, j], [j, i]]) { c = shCopy(plan); if (c[a][1] > 0 && c[b][1] < SHF.MAXF) { c[a][1]--; c[b][1]++; if (tryc(c)) imp = true; } }
    }
  }
  return { plan, v: cur, n };
}
function shBest(W) {
  const R = rx(hash(W.seed, "best")), g = shGreedy(W); let b = shLocal(W, g.plan, 40000), n = g.n + b.n;
  for (let k = 0; k < 4; k++) { const st0 = W.sku.map(() => [R.int(0, 3), 0]); const s = shGreedy(W, st0.map((q) => [q[0], 0])); W.sku.forEach((x, i) => { if (s.plan[i][1] === 0) s.plan[i][0] = st0[i][0]; });
    const l = shLocal(W, s.plan, 30000); n += s.n + l.n; if (l.v > b.v + 1e-9) b = l; }
  return { plan: b.plan, v: b.v, n };
}
const shPlan0 = () => SHN.map((q, i) => [[1, 2, 0, 3][i % 4], 1]);

M.shelf = (X, K, B) => {
  const st = { seed: seed0(), plan: shPlan0(), hist: [], best: 0 }; let W = shWorld(st.seed), E = null, BEST = null;
  const best = () => (BEST ||= shBest(W)), gapB = () => { const b = best().v; return b > 0 ? Math.max(0, (b - E.profit) / b) : 0; };
  K.put(K.plate(16, 7.2, "#d5dce6"));
  const dash = B.dash({ w: 6.2, h: 4.5, at: [-4.75, 0, -2.75], y: 0.6, cols: 2, rows: 2, title: "Планограммын тайлан (өдөрт)" });
  dash.tile(0, 0, 2, 1, (c, x, y, w, h) => { if (!E) return; const S = W.sku;
    B.draw.tablex(c, x, y, w, h, { cols: ["Бараа", "Түв.", "Эгн.", "Эрэлт", "Нөөц", "Тасалд.", "Ашиг, ₮"], rows: S.map((s, i) => { const q = E.r[i], [L, f] = st.plan[i];
      return [s.n, f ? String(4 - L) : "—", f, nf(q.D, 1), f ? q.stock : 0, f ? nf(q.lost, 1) : "—", nfi(q.pf)]; }),
      hl: (r, i) => (i === 5 && E.r[r].lost > 0.5 && st.plan[r][1] > 0 ? "#fecaca" : i === 0 ? mixc(SHCC[S[r].c], "#ffffff", 0.75) : null) }, { s: 18, rh: 30, cw: [2.2, 0.8, 0.8, 1, 0.9, 1, 1.3] }); },
    "Бараа бүр (түвшин: 4 — дээд … 1 — доод)");
  dash.tile(0, 1, 1, 1, (c, x, y, w, h) => { if (E) B.draw.cols(c, x, y, w, h, E.cat.map((v, k) => [SHC[k].split(",")[0], v / 1000, SHCC[k]]), { s: 18, vals: true, fmt: (v) => nf(v, 1) }); }, "Ангиллын ашиг, мянга ₮");
  dash.tile(1, 1, 1, 1, (c, x, y, w, h) => { if (!E) return; const hh = h / 2;
    B.draw.kpi(c, x, y, w, hh, { n: "Ашиг / өдөр", v: money(E.profit), light: st.best ? (gapB() < 0.02 ? "ok" : "warn") : null }, { s: 19 });
    B.draw.kpi(c, x, y + hh, w, hh, { n: st.best ? "Оновчтойгоос" : "Тасалдал", v: st.best ? "−" + pct(gapB(), 1) : pct(E.so, 1) }, { s: 19 }); }, "Үр дүн");
  // гондол: 4 түвшин × 12 нүд, эгнээ бүр нэг хайрцаг (K.inst), урд нь нүдний түвшинд худалдан авагч
  const GX = 2.55, GZ = -2.2, GS = 1.0, gon = K.put(B.shelf({ w: 7.2, h: 3.1, levels: 4, d: 0.9, c: "#94a3b8" }), GX, 0.12, GZ, 0, GS);
  const box = K.inst(K.boxGeo(), 48, { parent: gon.g }), name = SHN.map(() => { const t = K.text("—", { h: 0.15, size: 56, color: "#0f172a", bg: "#ffffff" }); gon.g.add(t); t.visible = false; return t; });
  SHL.forEach((n, L) => { const t = K.text(n, { h: 0.18, size: 56, color: "#334155" }), p = gon.slot(3 - L, 0, 12); t.position.set(-3.6 - 0.75, p[1] + 0.3, 0.3); gon.g.add(t); });
  const per = K.put(K.person({ c: "#475569" }), GX - 2.0, 0.12, -0.75, Math.PI, 1);
  function scene() {
    const S = W.sku; let k = 0;
    for (let L = 0; L < 4; L++) {
      const ix = S.map((s, i) => i).filter((i) => st.plan[i][0] === L && st.plan[i][1] > 0).sort((a, b) => S[a].c - S[b].c || a - b); let cell = 0;
      ix.forEach((i) => { const s = S[i], f = st.plan[i][1], first = gon.slot(3 - L, cell, 12);
        for (let e = 0; e < f && cell + s.w <= SHF.CAP; e++) { const a = gon.slot(3 - L, cell, 12), b = gon.slot(3 - L, cell + s.w - 1, 12), q = E.r[i];
          const fill = q.stock > 0 ? clamp(1 - q.sold / q.stock * 0.6, 0.35, 1) : 1;
          box.set(k, (a[0] + b[0]) / 2, a[1], 0.02, 0.6 * s.w - 0.06, s.h * 1.3, 0.82 * fill); box.color(k, q.lost > 0.5 ? mixc(SHCC[s.c], "#ef4444", 0.35) : SHCC[s.c]); k++; cell += s.w; }
        const t = name[i]; K.setText(t, s.n); t.visible = true; t.position.set(first[0] + 0.25, first[1] - 0.06, 0.47); });
    }
    for (let j = k; j < 48; j++) box.hide(j); SHN.forEach((q, i) => { if (!st.plan[i][1]) name[i].visible = false; });
  }
  function chart() {
    X.chartCfg({ x: "Оролдлого", y: "Ашиг, мянга ₮ / өдөр", type: "both", series: [{ n: "Таны төлөвлөгөө", c: TEAM[0] }], xr: [0, Math.max(5, st.hist.length)],
      lines: st.best ? [{ y: best().v / 1000, n: "оновчтой", c: "#16a34a" }] : [] });
    X.plotSet(0, st.hist.map((v, i) => [i + 1, v / 1000]));
  }
  function ui() {
    const u = shUsed(W, st.plan), s = W.sku[clamp(Math.round(fin(+X.p.sku)), 0, 9)];
    let h = `<p style="margin:0 0 4px;font-size:13px"><b>${esc(s.n)}</b> (${esc(SHC[s.c])}): үнэ ${nfi(s.p)} ₮${s.p9 ? " (9-өөр төгссөн)" : ""}, маржин ${nfi(s.mg)} ₮, өргөн ${s.w} нүд, `
      + `гүн ${s.dp} ш/эгнээ, суурь эрэлт ${nf(s.d, 1)} ш/өдөр.</p>`;
    h += tb("Түвшний дүүргэлт (12 нүд)", ["Түвшин", "Нүд", "Ангилал"], SHL.map((n, L) => tr([n, `${u[L]} / 12`,
      [...new Set(W.sku.filter((x, i) => st.plan[i][0] === L && st.plan[i][1] > 0).map((x) => SHC[x.c]))].join(", ") || "—"])));
    if (st.best) { const b = best(); h += tb(`Оновчтой төлөвлөгөө (${nfi(b.plan.length)} бараа, ${money(b.v)}/өдөр)`, ["Бараа", "Түвшин", "Эгнээ"],
      W.sku.map((x, i) => tr([x.n, b.plan[i][1] ? SHL[b.plan[i][0]] : "—", b.plan[i][1]]))); }
    K.ui(h);
  }
  function fresh() { E = shEval(W, st.plan); scene(); chart(); ui(); dash.dirty(); }
  const attempt = (what) => { st.hist.push(Math.round(E.profit)); if (st.hist.length > 30) st.hist.shift(); X.row([st.hist.length, what, Math.round(E.profit), nfi(E.rpm), +(E.so * 100).toFixed(1), +E.turn.toFixed(2),
    st.best ? +(gapB() * 100).toFixed(1) : "—"]); chart(); };
  const syncSel = () => { const i = clamp(Math.round(fin(+X.p.sku)), 0, 9); X.setParam("level", st.plan[i][0]); X.setParam("fac", st.plan[i][1]); };
  const regen = () => { st.seed = seed0(); st.plan = shPlan0(); st.hist = []; st.best = 0; W = shWorld(st.seed); BEST = null; fresh(); syncSel(); };
  return {
    title: "Планограмм: тавиурын байршуулалт ба ангиллын ашиг",
    goal: "Дөрвөн түвшин × 12 нүдтэй гондолд 10 барааг байршуулж <b>өдрийн ангиллын ашгийг</b> хамгийн их болгоно: нүдний түвшин, эгнээний тоо (нөөц), нөхөх ангиллыг "
      + "зэрэгцүүлэх, тасалдлын хоорондох тэнцвэрийг олно.",
    kit: ["3D гондол: 4 түвшин × 12 нүд, бараа бүр өнгөт хайрцаг", "Нүдний түвшинд зогсох худалдан авагч", "Планограммын тайлан (эрэлт, нөөц, тасалдал, ашиг)", "Шунахай ба хос солилтын хайлт"],
    theory: "<p><b>Эрэлт:</b> D<sub>i</sub> = суурь·k<sub>түвшин</sub>·эгнээ<sup>0.2</sup>·(1 + 0.08·нөхөх ангилал)·(1.04 хэрэв үнэ 9-өөр төгссөн); k = [0.7; 1.0; 0.85; 0.55] "
      + "(дээд, нүдний, бүсэлхий, доод). Эгнээ нэмэхэд харагдах байдал бага зэрэг (0.2 зэрэг) өсөх ч нөөц шугаман өснө.</p><p><b>Нөөц ба тасалдал:</b> нөөц = эгнээ·гүн; "
      + "D > нөөц бол тасалдал, алдсан борлуулалтын 30 % нь ижил ангиллын нөөцтэй бараанд шилжинэ.</p><p><b>Хязгаар:</b> түвшин бүрд Σ өргөн·эгнээ ≤ 12 нүд. "
      + "<b>Нөхөх ангилал:</b> кофе ↔ жигнэмэг, ундаа ↔ зууш нэг түвшинд байвал +8 %.</p><p><b>Үзүүлэлт:</b> шугаман метрийн орлого = орлого / эзэлсэн урт (нүд = 0.1 м); "
      + "эргэц = борлуулалт / нөөц; шунахай эвристик нүдэнд ногдох ахиу ашгаар эгнээ нэмнэ — дотоод харилцан нөлөөг (нөхөх ангилал) алгасах тул оновчтой биш байж болно.</p>",
    steps: ["Самбараас барааны ангилал, маржин, эрэлт, өргөнийг уншина.", "Бараа, түвшин, эгнээг сонгож «Байрлуулах» дарна.",
      "Нөхөх ангиллыг (кофе ↔ жигнэмэг, ундаа ↔ зууш) нэг түвшинд байрлуулж ашгийн өсөлтийг харна.", "Тасалдал ихтэй (улаан) барааны эгнээг нэмж нөөцийг өсгөнө.",
      "«Эвристик»-ийн үр дүнг өөрийн төлөвлөгөөтэй харьцуулна.", "«Оновчтойг харуулах» дарж хайлтын үр дүнгээс зөрүүг үнэлнэ."],
    params: [{ k: "sku", n: "Бараа", opts: SHN.map((q, i) => [i, q[0]]), v: 0 }, { k: "level", n: "Түвшин", opts: SHL.map((n, L) => [L, n]), v: 1 },
      { k: "fac", n: "Эгнээний тоо", u: "", min: 0, max: SHF.MAXF, step: 1, v: 1 }],
    actions: [{ k: "set", n: "Байрлуулах", icon: "check", pri: true }, { k: "clear", n: "Тавиурыг цэвэрлэх", icon: "x" }, { k: "auto", n: "Эвристик", icon: "zap" },
      { k: "best", n: "Оновчтойг харуулах", icon: "eye" }, { k: "new", n: "Шинэ бараа", icon: "shuffle" }],
    chart: { x: "Оролдлого", y: "Ашиг, мянга ₮ / өдөр", type: "both", series: [{ n: "Таны төлөвлөгөө", c: TEAM[0] }] },
    cols: ["№", "Үйлдэл", "Ашиг, ₮/өдөр", "Орлого, ₮/м", "Тасалдал, %", "Эргэц", "Оновчтойгоос, %"],
    view: B.stage(16, 7.2, { h: 4.8 }),
    reset: () => regen(),
    onParam(k) { if (k === "sku") syncSel(); ui(); },
    onAction(k) {
      const i = clamp(Math.round(fin(+X.p.sku)), 0, 9), S = W.sku;
      if (k === "set") {
        const c = shCopy(st.plan); c[i] = [clamp(Math.round(fin(+X.p.level)), 0, 3), clamp(Math.round(fin(+X.p.fac)), 0, SHF.MAXF)];
        if (!shOk(W, c)) { const u = shUsed(W, c)[c[i][0]]; X.note(`${SHL[c[i][0]]} түвшинд ${u} нүд хэрэгтэй — 12-оос хэтэрлээ`, true); return; }
        const p0 = E.profit; st.plan = c; fresh(); attempt(`${S[i].n}: ${SHL[c[i][0]].toLowerCase()}, ${c[i][1]} эгнээ`); X.step(0); X.step(1);
        if (E.r.some((q, j) => q.adj && st.plan[j][1] > 0)) X.step(2); if (E.profit > p0 && E.r[i].lost < 0.5 && c[i][1] > 1) X.step(3);
        X.note(`Ашиг ${money(E.profit)}/өдөр (${E.profit >= p0 ? "+" : "−"}${money(Math.abs(E.profit - p0))})`);
      } else if (k === "clear") { st.plan = st.plan.map((q) => [q[0], 0]); fresh(); attempt("Цэвэрлэв"); syncSel(); }
      else if (k === "auto") { const g = shGreedy(W); st.plan = g.plan; fresh(); attempt("Эвристик (шунахай)"); syncSel(); X.step(4);
        X.note(`Шунахай: ${nfi(g.n)} үнэлгээ, ашиг ${money(E.profit)}/өдөр`); }
      else if (k === "best") {
        if (!st.hist.length) { X.note("Эхлээд дор хаяж нэг төлөвлөгөө оролдоно уу («Байрлуулах» эсвэл «Эвристик»)"); return; }
        const b = best(), g = shGreedy(W); st.best = 1; fresh(); X.step(5);
        const off = b.plan.map((q, j) => [q, j]).filter(([q, j]) => q[1] > 0 && W.sku.some((s, z) => z !== j && b.plan[z][1] > 0 && b.plan[z][0] === q[0] && s.c === (W.sku[j].c ^ 1))).length;
        X.result(`<b>Хайлтын шилдэг төлөвлөгөө:</b> ${esc(money(b.v))}/өдөр (${nfi(b.n)} үнэлгээ); шунахай эвристик ${esc(money(g.v))}; таных ${esc(money(E.profit))} — `
          + `зөрүү ${pct(gapB(), 1)}.<br>Шилдэг төлөвлөгөөнд ${off} бараа нөхөх ангилалтайгаа нэг түвшинд, `
          + `нүдний түвшинд ${esc(b.plan.map((q, j) => [q, j]).filter(([q]) => q[0] === 1 && q[1] > 0).map(([, j]) => W.sku[j].n).join(", ") || "—")}.<br>`
          + `<b>Яагаад:</b> ${g.v < b.v - 1 ? `шунахай арга нэг удаад нэг эгнээ нэмэхдээ ангиллыг зэрэгцүүлэх (+8 %) ба түвшин солихын нөлөөг харахгүй тул ${esc(money(b.v - g.v))}/өдөр алдсан`
            : "энэ бараанд шунахай арга ч шилдэгтэй ойролцоо"}; `
          + `тасалдал ${pct(shEval(W, b.plan).so, 1)} — нөөц ба нүдний ашгийн тэнцвэр.`);
        chart(); attempt("Оновчтойтой харьцуулав");
      } else if (k === "new") { regen(); X.clearRows(); X.result(null); }
    },
    read() {
      const bc = E.cat.map((v, c) => [v, c]).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0];
      return [["Ашиг", money(E.profit), "/өдөр"], ["Шилдэг ангилал", `${SHC[bc[1]]}: ${money(bc[0])}`], ["Шугаман метрийн орлого", money(E.rpm), "/м"], ["Тасалдал", pct(E.so, 1)],
        ["Эргэц", nf(E.turn, 2), "/өдөр"], ["Дүүргэлт", `${E.cells} / 48 нүд`], ["Оновчтойгоос зөрүү", st.best ? pct(gapB(), 1) : "—"]];
    },
    busy: () => false,
    snap: () => pack(st),
    load(s) {
      const s0 = st.seed; keep(st, s); st.seed = clamp(Math.floor(fin(+st.seed, 1)), 1, 4294967295); st.best = st.best ? 1 : 0;
      const P = Array.isArray(st.plan) ? st.plan : [];
      st.plan = SHN.map((q, i) => { const a = Array.isArray(P[i]) ? P[i] : [1, 0]; return [clamp(Math.round(fin(+a[0], 1)), 0, 3), clamp(Math.round(fin(+a[1])), 0, SHF.MAXF)]; });
      st.hist = (Array.isArray(st.hist) ? st.hist : []).slice(-30).map((v) => Math.round(fin(+v)));
      if (st.seed !== s0) { W = shWorld(st.seed); BEST = null; }
      for (let L = 0; L < 4; L++) for (let i = 9; i >= 0 && shUsed(W, st.plan)[L] > SHF.CAP; i--) while (st.plan[i][0] === L && st.plan[i][1] > 0 && shUsed(W, st.plan)[L] > SHF.CAP) st.plan[i][1]--;
      K.settle(); fresh();
    },
  };
};
M.shelf.model = { SHF, world: shWorld, evaluate: shEval, greedy: shGreedy, local: shLocal, best: shBest, used: shUsed };

/* ======================= rfm [Ш]: RFM сегментчлэл, когорт, CLV, хөнгөлөлтийн кампанит ажил =======================
   500 хэрэглэгч × 18 сар (өдрөөр; «өнөөдөр» = 18-р сарын дунд). Хэрэглэгч бүрд нууц: сард худалдан авах эрчим λ, сар бүрийн орхих магадлал d,
   сагсны дүн, хөнгөлөлтөд мэдрэмж. R, F, M-ийг ЭРЭМБЭЭР 5 бүлэгт (тэнцүү утгыг индексээр хуваана) → 6 сегмент. Кампанит ажил (30 хоног) хүлээгдэх утгаар:
   p0 = амьд·(1 − e^−λ) — «угаасаа авах байсан»; p1 = p0 + (1 − p0)·u (амьд) эсвэл буцаах магадлал (орхисон); ашиг = p1·b·(маржин − δ) − p0·b·маржин − холбоо. */
const RF = { N: 500, NOW: 525, MG: 0.35, CC: 300, DR: 0.1, OFF: [0.05, 0.1, 0.2], UP: [0.1, 0.2, 0.3], WB: 0.8, WBT: 300, BUD: [10000, 150000, 5000, 60000] };
const RFS = ["Тэргүүлэгч", "Үнэнч", "Боломжит", "Шинэ", "Эрсдэлтэй", "Идэвхгүй"], RFB = ["Тэргүүл", "Үнэнч", "Боломж", "Шинэ", "Эрсдэл", "Идэвхгүй"];
const RFC = ["#7c3aed", "#2563eb", "#0891b2", "#16a34a", "#f97316", "#94a3b8"], RFQ = ["1–3", "4–6", "7–9", "10–12", "13–15", "16–18"];
const rfSeg = (r, f) => (r >= 4 && f >= 4 ? 0 : r <= 2 && f >= 3 ? 4 : f >= 4 ? 1 : r >= 4 && f <= 2 ? 3 : r >= 3 ? 2 : 5);
function rfWorld(seed) {
  const R = rx(hash(seed, "rfm")), cu = [], N = RF.N, NOW = RF.NOW;
  for (let i = 0; i < N; i++) {
    const a = Math.min(17, Math.floor(18 * R() ** 0.75)), lam = clamp(R.logn(0.5, 0.8), 0.04, 4), dch = clamp(R.logn(0.07, 0.8), 0.005, 0.6);
    const bk = Math.round(clamp(R.logn(60000, 0.5), 12000, 400000) / 100) * 100, sens = clamp(R.logn(1, 0.45), 0.2, 3), act = new Array(18).fill(0);
    const d0 = a * 30 + Math.floor(R() * (a === 17 ? 15 : 30)); let alive = 1, f = 0, m = 0, last = d0;
    for (let t = a; t < 18 && alive; t++) {
      const k = R.pois(lam) + (t === a ? 1 : 0);
      for (let j = 0; j < k; j++) { const d = t === a && j === k - 1 ? d0 : t * 30 + Math.floor(R() * 30); if (d >= NOW || d < d0) continue;
        f++; m += bk * clamp(1 + 0.25 * R.g(), 0.4, 2); last = Math.max(last, d); act[t] = 1; }
      if (R() < dch) alive = 0;
    }
    cu.push({ a, lam, dch, bk, sens, alive, f, m: Math.round(m), rec: NOW - last, ten: (NOW - d0) / 30, act });
  }
  const sc = (key) => { const o = cu.map((c, i) => i).sort((x, y) => key(cu[x]) - key(cu[y]) || x - y), s = new Array(N); o.forEach((i, k) => { s[i] = 1 + Math.floor(k * 5 / N); }); return [s, o]; };
  const [rS, rO] = sc((c) => -c.rec), [fS, fO] = sc((c) => c.f), [mS] = sc((c) => c.m), rk = new Array(N), fk = new Array(N);
  rO.forEach((i, k) => { rk[i] = k; }); fO.forEach((i, k) => { fk[i] = k; });
  cu.forEach((c, i) => { c.r = rS[i]; c.fs = fS[i]; c.ms = mS[i]; c.seg = rfSeg(c.r, c.fs); c.rk = rk[i] / N; c.fk = fk[i] / N;
    c.mY = c.m / Math.max(c.ten, 3) * 12 * RF.MG; c.rY = c.alive * (1 - c.dch) ** 12; c.p0 = c.alive * (1 - Math.exp(-c.lam)); });
  const seg = RFS.map((n, s) => { const g = cu.filter((c) => c.seg === s), k = g.length || 1, mm = sum(g.map((c) => c.mY)) / k, r = sum(g.map((c) => c.rY)) / k;
    return { n: g.length, rec: sum(g.map((c) => c.rec)) / k, f: sum(g.map((c) => c.f)) / k, m: sum(g.map((c) => c.m)) / k, mY: mm, r, clv: g.length ? mm * r / (1 + RF.DR - r) : 0,
      alive: sum(g.map((c) => c.alive)) / k }; });
  // когорт: улирлын бүлэг × анхны худалдан авалтаас хойшх сар (0…17); сүүлийн (18-р) сар бүрэн бус
  const coh = RFQ.map((q, g) => Array.from({ length: 18 }, (_, o) => { let n = 0, x = 0, part = 0;
    cu.forEach((c) => { if (Math.floor(c.a / 3) !== g || c.a + o > 17) return; n++; x += c.act[c.a + o]; if (c.a + o === 17) part = 1; });
    return n ? [x / n, part, n] : null; }));
  const ord = R.fork("ord").shuffle(cu.map((c, i) => i)), f1 = cu.filter((c) => c.f === 1), f1s = [1, 2, 3, 4, 5].map((s) => f1.filter((c) => c.fs === s).length);
  return { seed, cu, seg, coh, ord, f1: f1.length, f1s };
}
const rfCamp = (W, mask, o, bud) => {
  const d = RF.OFF[o], up = RF.UP[o], cap = Math.floor(bud / RF.CC), S = RFS.map(() => ({ n: 0, p1: 0, p0: 0, rv: 0, rv0: 0, pf: 0, disc: 0, sub: 0 })), hit = [];
  let n = 0, sel = 0;
  for (const i of W.ord) {
    const c = W.cu[i]; if (!(mask >> c.seg & 1)) continue; sel++; if (n >= cap) continue; n++; hit.push(i);
    const wb = c.alive ? 0 : RF.WB * up * Math.min(1, c.f / 4) * Math.exp(-c.rec / RF.WBT) * c.sens;
    const p1 = c.alive ? c.p0 + (1 - c.p0) * Math.min(0.9, up * c.sens) : Math.min(0.9, wb), q = S[c.seg];
    q.n++; q.p1 += p1; q.p0 += c.p0; q.rv += p1 * c.bk * (1 - d); q.rv0 += c.p0 * c.bk; q.disc += p1 * c.bk * d; q.sub += c.p0 * c.bk * d;
    q.pf += p1 * c.bk * (RF.MG - d) - c.p0 * c.bk * RF.MG - RF.CC;
  }
  const T = (k) => sum(S.map((q) => q[k])), cost = n * RF.CC, disc = T("disc"), pf = T("pf"), inc = T("rv") - T("rv0");
  return { mask, o, bud, n, sel, hit, S, p1: T("p1"), p0: T("p0"), rv: T("rv"), rv0: T("rv0"), inc, cg: inc - pf - cost, disc, sub: T("sub"), cost, pf, roi: cost + disc > 0 ? pf / (cost + disc) : 0 };
};
const rfBest = (W, bud) => { let b = null; for (let mask = 1; mask < 64; mask++) for (let o = 0; o < 3; o++) { const e = rfCamp(W, mask, o, bud); if (!b || e.pf > b.pf + 1e-9) b = e; } return b; };
const rfNames = (mask) => RFS.filter((n, s) => mask >> s & 1).join(", ") || "—";

M.rfm = (X, K, B) => {
  const st = { seed: seed0(), ran: [], bst: 0, n: 0 }; let W = rfWorld(st.seed), E = null, P = null, BEST = null;
  const mask = () => RFS.reduce((m, n, s) => m | (X.p["s" + s] ? 1 << s : 0), 0), off = () => clamp(Math.round(fin(+X.p.off, 1)), 0, 2);
  const bud = () => clamp(Math.round(fin(+X.p.bud, RF.BUD[3]) / RF.BUD[2]) * RF.BUD[2], RF.BUD[0], RF.BUD[1]);
  const best = (b) => (BEST && BEST.bud === b ? BEST : (BEST = rfBest(W, b)));
  const k1 = (v) => nfi(v / 1000);
  K.put(K.plate(16, 7.2, "#d5dce6"));
  const dash = B.dash({ w: 7.2, h: 4.6, at: [-4.3, 0, -2.75], y: 0.6, cols: 2, rows: 2, title: "Хэрэглэгчийн самбар: RFM сегмент, когорт, кампанит ажил" });
  dash.tile(0, 0, 1, 1, (c, x, y, w, h) => {
    const m = mask(); B.draw.tablex(c, x, y, w, h, { cols: ["Сегмент", "Хүн", "R, өдөр", "F", "M, мян.₮", "Хадг./жил", "CLV, мян.₮"],
      rows: W.seg.map((q, s) => [RFS[s], String(q.n), nfi(q.rec), nf(q.f, 1), k1(q.m), pct(q.r, 0), k1(q.clv)]),
      hl: (r, i) => (i === 0 ? mixc(RFC[r], "#ffffff", m >> r & 1 ? 0.45 : 0.82) : null) }, { s: 17, rh: 40, cw: [1.9, 0.7, 0.9, 0.6, 1, 1, 1.1] }); }, "Сегментүүд (R, F, M — дундаж; хадгалалт — загварын)");
  dash.tile(1, 0, 1, 1, (c, x, y, w, h) => {
    const lw = 74, th = 24, cw = (w - lw) / 18, ch = (h - th - 26) / 6;
    for (let o = 0, sp = cw >= 22 ? 1 : 2; o < 18; o += sp) tx(c, String(o), x + lw + (o + 0.5) * cw, y + th / 2, { s: 13, a: "center", c: "#475569" });
    W.coh.forEach((r, g) => { tx(c, `${RFQ[g]} сар`, x + 4, y + th + (g + 0.5) * ch, { s: 14, c: "#334155", max: lw - 6 });
      r.forEach((q, o) => { if (!q) return; const xx = x + lw + o * cw, yy = y + th + g * ch, t = o ? q[0] / 0.5 : 1;
        c.fillStyle = q[1] ? "#cbd5e1" : ramp(t, "cool"); c.fillRect(xx, yy, cw - 1.5, ch - 1.5);
        if (cw >= 26) tx(c, String(Math.round(q[0] * 100)), xx + cw / 2, yy + ch / 2, { s: Math.min(13, cw * 0.42), a: "center", c: q[1] ? "#64748b" : t > 0.5 ? "#ffffff" : "#0f172a" }); }); });
    tx(c, "мөр — анхны худалдан авалтын сар · багана — түүнээс хойшх сар · саарал — бүрэн бус сар", x + 4, y + h - 12, { s: 13, c: "#64748b", max: w - 8 }); },
    "Когорт: сардаа худалдан авсан хувь, %");
  dash.tile(0, 1, 1, 1, (c, x, y, w, h) => {
    if (!E) { const q = P; tx(c, "Кампанит ажил туршаагүй", x + w / 2, y + h * 0.3, { s: 22, w: 800, a: "center", c: "#64748b" });
      tx(c, `Сонгосон ${q.sel} хүн · хүрэх ${q.n} · холбоо ${money(q.cost)}`, x + w / 2, y + h * 0.5, { s: 17, a: "center", c: "#334155", max: w - 12 }); return; }
    B.draw.waterfall(c, x, y, w, h, [["Хариу", E.rv], ["Угаасаа", -E.rv0], ["Нэм. орлого", E.inc, "t"], ["Өртөг", -E.cg], ["Холбоо", -E.cost], ["Нэм. ашиг", E.pf, "t"]],
      { s: 17, fmt: (v) => k1(v) }); }, "Кампанит ажил (30 хоног), мянга ₮");
  dash.tile(1, 1, 1, 1, (c, x, y, w, h) => {
    const hw = w / 2, hh = h / 2, q = E;
    B.draw.kpi(c, x, y, hw, hh, { n: "Нэмэгдэл ашиг", v: q ? money(q.pf) : "—", light: q ? (q.pf > 0 ? "ok" : "err") : null }, { s: 17 });
    B.draw.kpi(c, x + hw, y, hw, hh, { n: "ROI", v: q ? pct(q.roi, 0) : "—" }, { s: 17 });
    B.draw.kpi(c, x, y + hh, hw, hh, { n: "Хүрсэн / сонгосон", v: q ? `${q.n} / ${q.sel}` : `${P.n} / ${P.sel}` }, { s: 17 });
    B.draw.kpi(c, x + hw, y + hh, hw, hh, { n: "Угаасаа авах байсанд хөнгөлөлт", v: q ? money(q.sub) : "—", light: q && q.sub > Math.max(0, q.pf) ? "warn" : null }, { s: 17 }); },
    "Үр дүн");
  // R–F талбай: x — R эрэмбэ (баруун тийш саяхан), z — F эрэмбэ (хойш нь олон удаа); 5 × 5 квинтилийн тор; бөмбөлгийн хэмжээ — M оноо
  const FX0 = 1.05, FW = 5.8, FZ0 = 2.85, FD = 5.8;
  K.put(K.plate(FW, FD, "#f8fafc", { h: 0.04, grid: 5, line: "#94a3b8" }), FX0 + FW / 2, 0.12, FZ0 - FD / 2);
  for (let q = 0; q < 5; q++) { floorTxt(K, String(q + 1), FX0 + FW * (q + 0.5) / 5, FZ0 + 0.22, 0.2, "#475569", 0.14); floorTxt(K, String(q + 1), FX0 - 0.2, FZ0 - FD * (q + 0.5) / 5, 0.2, "#475569", 0.14); }
  floorTxt(K, "R оноо (саяхан авсан →)", FX0 + FW / 2, FZ0 + 0.52, 0.24, "#1e293b", 0.14);
  const fl = floorTxt(K, "F оноо (олон удаа →)", FX0 - 0.5, FZ0 - FD / 2, 0.24, "#1e293b", 0.14); fl.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  const dots = K.inst(K.ballGeo(), RF.N), yc = new Float32Array(RF.N), y1 = new Float32Array(RF.N);
  const put = (i) => { const c = W.cu[i], r = 0.045 + 0.012 * c.ms; dots.set(i, FX0 + FW * (c.rk + 0.5 / RF.N), 0.16 + r + yc[i], FZ0 - FD * (c.fk + 0.5 / RF.N), r); };
  function scene() {
    const m = mask(), hit = new Set(P.hit);
    W.cu.forEach((c, i) => { dots.color(i, m >> c.seg & 1 ? RFC[c.seg] : mixc(RFC[c.seg], "#ffffff", 0.6)); y1[i] = hit.has(i) ? 0.35 : 0; });
    const y0 = Float32Array.from(yc);
    K.tween(0.6, (t) => { for (let i = 0; i < RF.N; i++) { yc[i] = y0[i] + (y1[i] - y0[i]) * t; put(i); } }, null, "rfm");
  }
  function chart() {
    const k = X.p.ch; X.chartCfg({ x: "Сегмент", type: "line", series: [], xr: null, yr: null, lines: [],
      y: k === "clv" ? "CLV, мянга ₮" : k === "ret" ? (E ? "Нэмэгдэл ашиг, мянга ₮" : "Нэмэгдэл ашиг (туршаагүй)") : "Хэрэглэгч, хүн" });
    X.bars(RFS.map((n, s) => [RFB[s], k === "clv" ? Math.round(W.seg[s].clv / 1000) : k === "ret" ? (E ? +(E.S[s].pf / 1000).toFixed(1) : 0) : W.seg[s].n, RFC[s]]));
  }
  function ui() {
    const m = mask(), f = W.f1s;
    let h = `<p style="margin:0 0 4px;font-size:13px">Сонгосон: <b>${esc(rfNames(m))}</b> — ${P.sel} хүн; төсөв ${esc(money(P.bud))} хүрэлцэх нь ${P.n} хүн `
      + `(холбоо ${RF.CC} ₮/хүн; хүрэлцэхгүй бол санамсаргүй тогтмол дарааллаар).</p>`;
    h += tb("Оноо ба сегментийн дүрэм", ["Сегмент", "Дүрэм", "Хүн"], RFS.map((n, s) => tr([n, ["R ≥ 4, F ≥ 4", "R = 3, F ≥ 4", "R ≥ 3, бусад", "R ≥ 4, F ≤ 2", "R ≤ 2, F ≥ 3", "R ≤ 2, F ≤ 2"][s], W.seg[s].n])));
    h += `<p style="margin:4px 0;font-size:13px">F = 1 (ганц удаа авсан) ${W.f1} хүн: эрэмбээр хуваахад F-оноо 1-д ${f[0]}, 2-т ${f[1]}${f[2] ? `, 3-т ${f[2]}` : ""} — `
      + "ижил зан төлөвтэй хүмүүс өөр оноо авдаг тул заагийн сегментийг болгоомжтой тайлбарлана.</p>";
    K.ui(h);
  }
  function fresh() { P = rfCamp(W, mask(), off(), bud()); scene(); chart(); ui(); dash.dirty(); }
  const regen = () => { st.seed = seed0(); st.ran = []; st.bst = 0; st.n = 0; W = rfWorld(st.seed); E = null; BEST = null; fresh(); };
  const why = (q) => {
    const S = q.S.map((v, s) => [v, s]).filter(([v]) => v.n), hi = S.slice().sort((a, b) => b[0].pf - a[0].pf || a[1] - b[1])[0], lo = S.slice().sort((a, b) => a[0].pf - b[0].pf || a[1] - b[1])[0];
    if (!hi) return "";
    let s = `хамгийн өгөөжтэй нь ${RFS[hi[1]]} (${money(hi[0].pf)}; хүн бүрт ${money(hi[0].pf / hi[0].n)})`;
    if (lo[1] !== hi[1]) s += `, хамгийн муу нь ${RFS[lo[1]]} (${money(lo[0].pf)})`;
    const L = lo[0]; if (L.pf < 0 && L.sub > 0) s += `: тэдний ${pct(L.p0 / L.n, 0)} нь хөнгөлөлтгүйгээр ч авах байсан тул ${money(L.sub)} хөнгөлөлт татаас болж, нэмэгдэл ахиу ашгаас их байна`;
    return s;
  };
  return {
    title: "Хэрэглэгчийн самбар: RFM сегмент, когорт ба кампанит ажил",
    goal: "500 хэрэглэгчийн 18 сарын худалдан авалтаас R, F, M оноо, 6 сегмент, когортын хадгалалт, CLV-г уншиж, 30 хоногийн хөнгөлөлтийн кампанит ажлыг "
      + "<b>нэмэгдэл ашгаар</b> хамгийн өгөөжтэй болгох сегмент, санал, төсвийг сонгоно.",
    kit: ["3D R–F талбай: 500 хэрэглэгч (өнгө — сегмент, хэмжээ — M оноо, өргөгдсөн — кампанит ажлаар хүрэх)", "Самбар: сегментийн хүснэгт, когортын дулааны зураг",
      "Кампанит ажлын нэмэгдэл ашгийн шат", "Сургалтын зохиомол өгөгдөл (seed)"],
    theory: "<p><b>RFM:</b> R — сүүлд авснаас хойшх хоног, F — худалдан авалтын тоо, M — нийт дүн. Тус бүрийг <b>эрэмбээр</b> 5 тэнцүү бүлэгт хувааж 1–5 оноо өгнө "
      + "(тэнцүү утгыг индексээр хуваана — F = 1 олон тул ижил хүмүүс 1 ба 2 оноо авна). Сегмент: Тэргүүлэгч (R, F ≥ 4), Эрсдэлтэй (R ≤ 2, F ≥ 3), Үнэнч (F ≥ 4), "
      + "Шинэ (R ≥ 4, F ≤ 2), Боломжит (R ≥ 3, бусад), Идэвхгүй (R, F ≤ 2).</p><p><b>Когорт:</b> анхны худалдан авалтын улирал × түүнээс хойшх сар; нүд = тэр сард авсан хувь. "
      + "Сүүлийн сар (өнөөдөр 18-р сарын дунд) бүрэн бус тул саарал — шууд харьцуулж болохгүй.</p><p><b>CLV ≈ m·r / (1 + d − r)</b>: m — жилийн ахиу ашиг "
      + "(маржин 35 %), r — жилийн хадгалалт, d = 10 % хорогдуулга.</p><p><b>Кампанит ажил:</b> p<sub>0</sub> — хөнгөлөлтгүйгээр 30 хоногт авах магадлал, "
      + "p<sub>1</sub> = p<sub>0</sub> + (1 − p<sub>0</sub>)·u (идэвхтэй) эсвэл буцаах магадлал (орхисон). Нэмэгдэл ашиг = Σ[p<sub>1</sub>·b·(0.35 − δ) − "
      + "p<sub>0</sub>·b·0.35] − 300 ₮·хүрсэн хүн. «Угаасаа авах байсан» худалдан авалтад өгсөн хөнгөлөлт нь алдагдал. Коэффициентүүд сургалтын жишээ.</p>",
    steps: ["Сегментийн хэмжээ ба CLV-г графикаар харьцуулна.", "Зорилтот сегмент, санал, төсвийг сонгоно.", "«Кампанит ажлыг турших» дарж нэмэгдэл ашгийг уншина.",
      "Тэргүүлэгчдэд хөнгөлөлт өгөхөд гарах татаасыг харна.", "Эрсдэлтэй эсвэл Идэвхгүй сегментийг буцаах кампанит ажлыг туршина.", "«Оновчтой хослол»-той харьцуулна."],
    params: RFS.map((n, s) => ({ k: "s" + s, n, bool: true, v: s === 0 })).concat([
      { k: "off", n: "Санал (хөнгөлөлт)", opts: RF.OFF.map((d, o) => [o, `${Math.round(d * 100)} %`]), v: 1 },
      { k: "bud", n: "Төсөв (холбоо барих)", u: "₮", min: RF.BUD[0], max: RF.BUD[1], step: RF.BUD[2], v: RF.BUD[3] },
      { k: "ch", n: "График", opts: [["size", "Сегментийн хэмжээ"], ["clv", "CLV"], ["ret", "Кампанит ажлын өгөөж"]], v: "size" }]),
    actions: [{ k: "run", n: "Кампанит ажлыг турших", icon: "play", pri: true }, { k: "best", n: "Оновчтой хослол", icon: "eye" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Сегмент", y: "Хэрэглэгч, хүн", type: "line", series: [] },
    cols: ["№", "Сегмент", "Санал", "Хүрсэн", "Хариу", "Угаасаа", "Нэм. орлого, мян.₮", "Нэм. ашиг, мян.₮", "ROI, %"],
    view: B.stage(16, 7.2, { h: 4.8 }),
    reset: () => regen(),
    onParam(k) { if (k === "ch") { chart(); X.step(0); return; } fresh(); X.step(1); },
    onAction(k) {
      if (k === "run") {
        const m = mask(); if (!m) { X.note("Дор хаяж нэг сегмент сонгоно уу", true); return; }
        st.ran = [m, off(), bud()]; st.n++; E = rfCamp(W, m, st.ran[1], st.ran[2]); fresh(); X.step(2);
        if (m & 1 && E.S[0].pf < 0) X.step(3); if (m & 48) X.step(4);
        X.row([st.n, RFB.filter((n, s) => m >> s & 1).join(", "), `${Math.round(RF.OFF[E.o] * 100)} %`, E.n, +E.p1.toFixed(1), +E.p0.toFixed(1),
          +(E.inc / 1000).toFixed(1), +(E.pf / 1000).toFixed(1), Math.round(E.roi * 100)]);
        X.result(`<b>Кампанит ажил:</b> ${esc(rfNames(m))}, ${Math.round(RF.OFF[E.o] * 100)} % санал, ${E.n} хүнд хүрэв (сонгосон ${E.sel}).<br>`
          + `Хариу ≈ ${nf(E.p1, 1)} худалдан авалт, үүнээс ${nf(E.p0, 1)} нь угаасаа авах байсан; нэмэгдэл орлого ${esc(money(E.inc))}, нэмэгдэл ашиг <b>${esc(money(E.pf))}</b> (ROI ${pct(E.roi, 0)}).<br>`
          + `<b>Яагаад:</b> ${esc(why(E))}.`);
        X.note(`Нэмэгдэл ашиг ${money(E.pf)}`);
      } else if (k === "best") {
        if (!E) { X.note("Эхлээд нэг кампанит ажил туршина уу («Кампанит ажлыг турших»)"); return; }
        const b = best(E.bud); st.bst = 1; X.step(5);
        X.result(`<b>Оновчтой хослол</b> (${esc(money(E.bud))} төсөвт, 63 × 3 хувилбар): ${esc(rfNames(b.mask))}, ${Math.round(RF.OFF[b.o] * 100)} % санал — нэмэгдэл ашиг `
          + `<b>${esc(money(b.pf))}</b>; таных ${esc(money(E.pf))}.<br><b>Яагаад:</b> ${esc(why(b))}.<br>`
          + `Их хөнгөлөлт хариуг өсгөвч маржинг ${Math.round(RF.OFF[2] * 100)} пп-ээр бууруулж, угаасаа авах хүмүүст ч өгөгдөнө — нэмэгдэл орлого ≠ нэмэгдэл ашиг.`);
        X.note(`Оновчтой: ${money(b.pf)}`);
      } else if (k === "new") { regen(); X.clearRows(); X.result(null); }
    },
    read() {
      const tc = W.seg.map((q, s) => [q.clv, s]).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0];
      return [["Сонгосон", `${P.sel} хүн`, `${RFS.filter((n, s) => mask() >> s & 1).length} сегмент`], ["Хүрэх", `${P.n} хүн`, money(P.cost)],
        ["Нэмэгдэл орлого", E ? money(E.inc) : "—"], ["Нэмэгдэл ашиг", E ? money(E.pf) : "—"], ["ROI", E ? pct(E.roi, 0) : "—"],
        ["Хамгийн их CLV", `${RFS[tc[1]]}: ${money(tc[0])}`], ["F = 1 хэрэглэгч", `${W.f1} (${pct(W.f1 / RF.N, 0)})`],
        ["Оновчтой", st.bst && E ? money(best(E.bud).pf) : "—"]];
    },
    busy: () => false,
    snap: () => pack(st),
    load(s) {
      const s0 = st.seed; keep(st, s); st.seed = clamp(Math.floor(fin(+st.seed, 1)), 1, 4294967295); st.bst = st.bst ? 1 : 0; st.n = clamp(Math.round(fin(+st.n)), 0, 1e6);
      const r = Array.isArray(st.ran) && st.ran.length === 3 ? st.ran.map((v) => Math.round(fin(+v))) : null;
      st.ran = r && r[0] >= 1 && r[0] < 64 ? [r[0], clamp(r[1], 0, 2), clamp(Math.round(r[2] / RF.BUD[2]) * RF.BUD[2], RF.BUD[0], RF.BUD[1])] : [];
      if (st.seed !== s0) { W = rfWorld(st.seed); BEST = null; }
      E = st.ran.length ? rfCamp(W, st.ran[0], st.ran[1], st.ran[2]) : null; if (!E) st.bst = 0;
      fresh(); K.settle();
    },
  };
};
M.rfm.model = { RF, world: rfWorld, campaign: rfCamp, best: rfBest, segment: rfSeg };

/* ======================= web [Ш]: веб аналитик — юүлүүр, хамаарлын загвар, A/B тест =======================
   30 хоног. Шинэ зочин өдөрт ≈ 600 (7 хоногийн хэлбэлзэлтэй); замнал 1–4 хүрэлцэх цэг (P = .45/.3/.15/.1), эхний эх сурвалж W1, дараагийнх 40 %
   ижил эсвэл W2 (доод юүлүүрийн суваг); хүрэлцэх цэг хоорондын зай ⌈exp(2.5 хоног)⌉. Хандалт бүр 5 шатны юүлүүрээр: үргэлжлэх магадлал CT·(эхний хоёр
   алхамд санаа зорилго)·(утсанд 0.88); суулгасан алдаа — нэг төхөөрөмжийн төлбөрийн нэг алхамд ×0.42 (seed-ээр). Хөрвөсөн замнал хамаарлын загварт орно.
   A/B: өдөр бүр n/2 + n/2, B-ийн үнэн өсөлт L ∈ {0, 8, 12, 18 %} (seed-ээр, тест дуусахад нээгдэнэ). */
const WEB = { D: 30, U: 600, NK: [0.45, 0.3, 0.15, 0.1], W1: [0.25, 0.25, 0.3, 0.08, 0.12], W2: [0.25, 0.2, 0.1, 0.15, 0.3], MOB: [0.55, 0.5, 0.8, 0.45, 0.4],
  INT: [1.1, 1, 0.7, 1.3, 1.2], CT: [0.42, 0.3, 0.55, 0.72], MOBF: 0.88, BUG: 0.42, WK: [1, 1, 1, 1, 0.95, 0.8, 0.85], HL: 7, MDE: 0.1, LIFT: [0, 0.08, 0.12, 0.18], AA: 200 };
const WSRC = ["Хайлтын зар", "Органик хайлт", "Сошиал суваг", "Имэйл", "Шууд"], WSB = ["Зар", "Органик", "Сошиал", "Имэйл", "Шууд"], WDEV = ["Компьютер", "Утас"];
const WST = ["Нүүр хуудас", "Бүтээгдэхүүн", "Сагс", "Төлбөр", "Баталгаажуулалт"], WSC = ["#2563eb", "#16a34a", "#db2777", "#7c3aed", "#64748b"], WDC = ["#2563eb", "#f97316"];
const WATT = [["last", "Сүүлийн хүрэлцэх цэг"], ["first", "Эхний хүрэлцэх цэг"], ["lin", "Шугаман"], ["decay", "Хугацааны бууралт (7 хоног)"], ["pos", "Байрлалын (40-20-40)"]];
const WTR = [0, 1, 2, 3].map((q) => `${WST[q]} → ${WST[q + 1]}`);
function webWorld(seed) {
  const R = rx(hash(seed, "web")), bugDev = R.int(0, 1), bugStep = 2 + R.int(0, 1), lift = WEB.LIFT[R.int(0, 3)];
  const sd = WSRC.map(() => WDEV.map(() => ({ ses: 0, bnc: 0, pg: 0, cv: 0 }))), reach = WDEV.map(() => [0, 0, 0, 0, 0]), day = Array.from({ length: WEB.D }, () => [0, 0]), conv = [];
  for (let d = 0; d < WEB.D; d++) {
    const nu = R.pois(WEB.U * WEB.WK[d % 7]);
    for (let u = 0; u < nu; u++) {
      const k = 1 + R.wpick(WEB.NK); let s = R.wpick(WEB.W1), dd = d; const dev = R() < WEB.MOB[s] ? 1 : 0, tp = [];
      for (let j = 0; j < k; j++) {
        if (j) { dd += Math.ceil(R.exp(2.5)); if (dd >= WEB.D) break; s = R() < 0.4 ? s : R.wpick(WEB.W2); }
        tp.push([s, dd]);
        const it = WEB.INT[s] * (1 + 0.3 * j) * (j === k - 1 ? 1.25 : 1); let q = 0;
        for (; q < 4; q++) { const c = WEB.CT[q] * (q < 2 ? it : 1) * (dev ? WEB.MOBF : 1) * (dev === bugDev && q === bugStep ? WEB.BUG : 1); if (R() >= Math.min(0.95, c)) break; }
        const pg = q + 1 + R.pois(q ? 0.9 : 0.35), a = sd[s][dev];
        a.ses++; a.pg += pg; if (pg === 1) a.bnc++; for (let z = 0; z <= q; z++) reach[dev][z]++; day[dd][0]++;
        if (q === 4) { a.cv++; day[dd][1]++; conv.push(tp); break; }
      }
    }
  }
  return { seed, bugDev, bugStep, lift, sd, reach, day, conv, ans: bugDev * 4 + bugStep };
}
// хамаарлын загвар: хөрвөлт бүрийн жингийн нийлбэр = 1 → Σ гавьяа = нийт хөрвөлт
function webAttr(W, m) {
  const cr = [0, 0, 0, 0, 0];
  for (const tp of W.conv) {
    const k = tp.length, dc = tp[k - 1][1]; let w;
    if (m === "first") w = tp.map((t, i) => (i === 0 ? 1 : 0));
    else if (m === "lin") w = tp.map(() => 1 / k);
    else if (m === "decay") { const r = tp.map((t) => 2 ** (-(dc - t[1]) / WEB.HL)), s = sum(r); w = r.map((v) => v / s); }
    else if (m === "pos") w = k === 1 ? [1] : k === 2 ? [0.5, 0.5] : tp.map((t, i) => (i === 0 || i === k - 1 ? 0.4 : 0.2 / (k - 2)));
    else w = tp.map((t, i) => (i === k - 1 ? 1 : 0));
    tp.forEach((t, i) => { cr[t[0]] += w[i]; });
  }
  return cr;
}
const webAbP = (P) => ({ n: clamp(Math.round(fin(+P.abn, 2000) / 100) * 100, 200, 6000), d: clamp(Math.round(fin(+P.abd, 14)), 1, 28), p: clamp(fin(+P.abp, 3), 1, 10) / 100,
  a: [0.01, 0.05, 0.1].includes(+P.aba) ? +P.aba : 0.05 });
const webZ = (xA, nA, xB, nB) => {
  const pb = (xA + xB) / Math.max(1, nA + nB), se = Math.sqrt(pb * (1 - pb) * (1 / Math.max(1, nA) + 1 / Math.max(1, nB))), z = se > 0 ? (xB / Math.max(1, nB) - xA / Math.max(1, nA)) / se : 0;
  return { z, p: clamp(2 * (1 - st.Phi(Math.abs(z))), 0, 1) }; };
// A/B: day хоногийн хуримтлагдсан тоо (өдөр бүрийн өгөгдөл seed, параметрээс тодорхойлогдоно)
function webAB(W, A, day) {
  let nA = 0, xA = 0, nB = 0, xB = 0; const path = [], h = Math.floor(A.n / 2);
  for (let t = 0; t < day; t++) { const R = rx(hash(W.seed, "ab", t, A.n, Math.round(A.p * 1000))); nA += h; nB += h; xA += R.binom(h, A.p); xB += R.binom(h, A.p * (1 + W.lift)); path.push(webZ(xA, nA, xB, nB).p); }
  const zz = webZ(xA, nA, xB, nB); return { nA, xA, nB, xB, z: zz.z, p: zz.p, path };
}
const webN = (A) => { const pb = A.p * (1 + WEB.MDE / 2), dl = A.p * WEB.MDE, za = st.PhiInv(1 - A.a / 2), zb = st.PhiInv(0.8); return Math.ceil(2 * (za + zb) ** 2 * pb * (1 - pb) / (dl * dl)); };
// 200 A/A симуляц: өдөр бүр шагайхад (дурын өдөр p < α) ба зөвхөн эцэст нь шалгахад хуурамч эерэгийн хувь
function webAA(W, A) {
  const R = rx(hash(W.seed, "aa", A.n, Math.round(A.p * 1000), A.d)), h = Math.floor(A.n / 2); let pk = 0, fx = 0;
  for (let s = 0; s < WEB.AA; s++) { let nA = 0, xA = 0, xB = 0, hit = 0, last = 1;
    for (let t = 0; t < A.d; t++) { nA += h; xA += R.binom(h, A.p); xB += R.binom(h, A.p); last = webZ(xA, nA, xB, nA).p; if (last < A.a) hit = 1; }
    pk += hit; fx += last < A.a ? 1 : 0; }
  return { peek: pk / WEB.AA, fix: fx / WEB.AA };
}
const webDim = (W, dim) => {
  const S = (cells) => cells.reduce((o, a) => ({ ses: o.ses + a.ses, bnc: o.bnc + a.bnc, pg: o.pg + a.pg, cv: o.cv + a.cv }), { ses: 0, bnc: 0, pg: 0, cv: 0 });
  if (dim === "dev") return WDEV.map((n, d) => [n, S(W.sd.map((r) => r[d])), WDC[d], n]);
  if (dim === "sd") return W.sd.flatMap((r, s) => r.map((a, d) => [`${WSB[s]} · ${d ? "утас" : "комп."}`, a, mixc(WSC[s], "#ffffff", d ? 0.45 : 0), `${WSB[s].slice(0, 3)}·${d ? "У" : "К"}`]));
  return W.sd.map((r, s) => [WSRC[s], S(r), WSC[s], WSB[s]]);
};
const webMet = (a, m) => (m === "bnc" ? (a.ses ? a.bnc / a.ses : 0) : m === "pps" ? (a.ses ? a.pg / a.ses : 0) : m === "cr" ? (a.ses ? a.cv / a.ses : 0) : a.ses);

M.web = (X, K, B) => {
  const st = { seed: seed0(), day: 0, ok: 0, tries: 0 }; let W = webWorld(st.seed), AA = null, AAk = "", AB = null;
  const ND = 60, PX = [-6.55, -4.1, -1.65, 0.8, 3.25], XS = -7.7, XE = 4.5, V = 2.0, TC = (XE - XS) / V + 1.6, PZ = -1.45, PY = 0.55;
  const A = () => webAbP(X.p), tot = () => webDim(W, "dev").reduce((o, [, a]) => ({ ses: o.ses + a.ses, bnc: o.bnc + a.bnc, pg: o.pg + a.pg, cv: o.cv + a.cv }), { ses: 0, bnc: 0, pg: 0, cv: 0 });
  const aa = () => { const a = A(), k = [W.seed, a.n, a.p, a.d, a.a].join("|"); if (k !== AAk) { AA = webAA(W, a); AAk = k; } return AA; };
  const attM = () => (WATT.some((q) => q[0] === X.p.att) ? X.p.att : "last"), cont = (d, q) => (W.reach[d][q] ? W.reach[d][q + 1] / W.reach[d][q] : 0);
  K.put(K.plate(16, 7.2, "#d5dce6"));
  const pages = WST.map((n, i) => K.board({ w: 2.05, h: 1.75, at: [PX[i], 0, -2.6], y: 0.95, px: 520, title: `${i + 1}. ${n}`, draw(c, Wd, H) {
    const bug = st.ok && i === W.bugStep, r0 = Math.max(1, W.reach[0][0], W.reach[1][0]);
    c.fillStyle = bug ? "#fee2e2" : "#f1f5f9"; c.fillRect(0, 0, Wd, 84); tx(c, `${i + 1}. ${n}`, 18, 43, { s: 42, w: 800, c: "#0f172a", max: Wd - 30 });
    WDEV.forEach((dn, d) => { const y = 124 + d * 162, v = W.reach[d][i], f = v / r0;
      tx(c, `${dn}: ${nfi(v)}`, 18, y, { s: 34, w: 800, c: WDC[d], max: Wd - 30 });
      c.fillStyle = "#e2e8f0"; c.fillRect(18, y + 26, Wd - 36, 30); c.fillStyle = WDC[d]; c.fillRect(18, y + 26, Math.max(2, (Wd - 36) * f), 30);
      tx(c, i < 4 ? `дараагийн алхамд ${pct(cont(d, i), 0)}` : `хөрвөлт ${pct(v / Math.max(1, W.reach[d][0]), 1)}`, 18, y + 88, { s: 31, w: 700, c: "#334155", max: Wd - 30 }); });
    if (bug) { c.strokeStyle = "#dc2626"; c.lineWidth = 10; c.strokeRect(5, 5, Wd - 10, H - 10); } } }));
  const abB = K.board({ w: 3.3, h: 2.3, at: [6.05, 0, -2.25], ry: -0.35, y: 0.75, px: 820, title: "A/B тест", draw(c, Wd, H) {
    const a = A(), q = AB, N = webN(a), h = Math.floor(a.n / 2);
    tx(c, "A/B тест: төлбөрийн хуудасны шинэ загвар", 20, 38, { s: 36, w: 800, c: "#0f172a", max: Wd - 40 });
    tx(c, `Өдөр ${st.day} / ${a.d} · өдөрт ${nfi(a.n)} хандалт · α = ${a.a}`, 20, 88, { s: 29, c: "#475569", max: Wd - 40 });
    [["A (одоогийн)", q ? q.xA : 0, q ? q.nA : 0, "#64748b"], ["B (шинэ)", q ? q.xB : 0, q ? q.nB : 0, "#2563eb"]].forEach(([n, x, m, col], k) => {
      const y = 146 + k * 66; tx(c, n, 20, y, { s: 31, w: 700, c: col }); tx(c, `${nfi(x)} / ${nfi(m)} = ${m ? pct(x / m, 2) : "—"}`, Wd - 20, y, { s: 31, w: 700, a: "right", c: "#0f172a" }); });
    tx(c, q && st.day ? `z = ${nf(q.z, 2)} · p = ${nf(q.p, 3)} ${q.p < a.a ? "< α" : "≥ α"}` : "Тест эхлээгүй", 20, 290, { s: 30, w: 800, c: q && st.day && q.p < a.a ? "#16a34a" : "#0f172a", max: Wd - 40 });
    tx(c, `Шаардлагатай n = ${nfi(N)} / бүлэг; төлөвлөсөн ${nfi(h * a.d)}`, 20, 336, { s: 25, c: h * a.d >= N ? "#16a34a" : "#b45309", max: Wd - 40 });
    if (q && q.path.length) B.draw.lines(c, 20, 360, Wd - 40, H - 370, [{ n: "p", pts: q.path.map((p, t) => [t + 1, p]), c: "#2563eb" }],
      { s: 20, xr: [1, Math.max(2, a.d)], yr: [0, 1], band: [{ y0: 0, y1: a.a, c: "rgba(22,163,74,.18)" }] }); } });
  // зочдын цэг: тодорхойлогч курсор — i-р цэгийн c-р тойргийн хувь заяа = алтан огтлолын дараалал, төхөөрөмжийн юүлүүрийн хуримтлагдсан магадлалаар
  const dots = K.inst(K.ballGeo(), ND, { shadow: false }); let tau = 0;
  const fate = (d, q) => { let f = 0; for (let z = 1; z <= 4; z++) if (q < W.reach[d][z] / Math.max(1, W.reach[d][0])) f = z; return f; };
  K.each((dt) => { tau += Math.min(0.1, fin(dt));
    for (let i = 0; i < ND; i++) {
      const g = tau + i / ND * TC, cyc = Math.floor(g / TC), u = g - cyc * TC, d = i % 3 === 0 ? 0 : 1, q = ((i + 1) * 0.6180339887 + cyc * 0.7548776662) % 1, f = fate(d, q);
      const tf = ((f === 4 ? XE : PX[f]) - XS) / V;
      if (u <= tf) { dots.set(i, XS + V * u, PY + 0.04 * Math.sin(6 * u + i), PZ, 0.1); dots.color(i, f === 4 && u > (PX[4] - XS) / V ? "#16a34a" : WDC[d]); }
      else if (f < 4 && u < tf + 1.4) { const e = Math.min(1, (u - tf) / 0.8); dots.set(i, PX[f], PY - (PY - 0.2) * e * e, PZ + 0.8 * e, 0.1); dots.color(i, mixc(WDC[d], "#94a3b8", Math.round(e * 4) / 4)); }
      else dots.hide(i);
    } });
  floorTxt(K, "Зочид: цэнхэр — компьютер, улбар — утас; унасан цэг — тэр алхамд гарсан", -1.6, -0.35, 0.22, "#334155", 0.14);
  function chart() {
    const k = X.p.ch, a = A();
    if (k === "dim" || k === "att") {
      const met = X.p.met, nm = { ses: "Хандалт", bnc: "Буцах хувь, %", pps: "Хуудас / хандалт", cr: "Хөрвөлт, %" }[met] || "Хандалт";
      X.chartCfg({ x: k === "att" ? "Эх сурвалж" : "Хэмжээс", y: k === "att" ? `Гавьяа (хөрвөлт): ${WATT.find((q) => q[0] === attM())[1]}` : nm, type: "line", series: [], xr: null, yr: null, lines: [] });
      if (k === "att") { const cr = webAttr(W, attM()); X.bars(WSB.map((n, s) => [n, +cr[s].toFixed(1), WSC[s]])); }
      else X.bars(webDim(W, X.p.dim).map(([, v, c, n]) => [n, +(webMet(v, met) * (met === "bnc" || met === "cr" ? 100 : 1)).toFixed(2), c]));
      return;
    }
    X.bars(null);
    if (k === "pv") {
      X.chartCfg({ x: "Өдөр", y: "p-утга (хуримтлагдсан)", type: "line", xr: [1, Math.max(2, a.d)], yr: [0, 1], series: [{ n: "p-утга", c: "#2563eb" }], lines: [{ y: a.a, n: `α = ${a.a}`, c: "#16a34a" }] });
      X.plotSet(0, AB ? AB.path.map((p, t) => [t + 1, +p.toFixed(4)]) : []);
    } else {
      X.chartCfg({ x: "Юүлүүрийн алхам (1 — нүүр … 5 — баталгаа)", y: "Эхний алхмаас үлдсэн, %", type: "both", xr: [1, 5], yr: [0, 100], lines: [],
        series: WDEV.map((n, d) => ({ n, c: WDC[d] })) });
      WDEV.forEach((n, d) => X.plotSet(d, W.reach[d].map((v, z) => [z + 1, +(v / Math.max(1, W.reach[d][0]) * 100).toFixed(2)])));
    }
  }
  function ui() {
    const met = X.p.met, rows = webDim(W, X.p.dim), cr = WATT.map(([m]) => webAttr(W, m)), a = A(), N = webN(a), h = Math.floor(a.n / 2), z = aa();
    let s = tb(`Хэмжээс (30 хоног) — сонгосон: ${{ ses: "хандалт", bnc: "буцах хувь", pps: "хуудас/хандалт", cr: "хөрвөлт" }[met] || "хандалт"}`, ["", "Хандалт", "Буцах", "Хуудас", "Хөрвөлт"],
      rows.map(([n, q]) => tr([n, nfi(q.ses), pct(webMet(q, "bnc"), 0), nf(webMet(q, "pps"), 2), pct(webMet(q, "cr"), 1)])));
    s += tb(`Хамаарлын загвар: ${W.conv.length} хөрвөлтийн гавьяа`, ["", "Сүүл", "Эхн", "Шуг", "Буур", "40-20-40"],
      WSB.map((n, i) => tr([n, ...cr.map((c) => nf(c[i], 0))])).concat(tr(["Нийт", ...cr.map((c) => nf(sum(c), 0))], true)));
    s += `<p style="margin:4px 0;font-size:13px"><b>A/B:</b> n = 2·(z<sub>α/2</sub> + z<sub>β</sub>)²·p̄(1 − p̄)/δ² = <b>${nfi(N)}</b> / бүлэг (MDE 10 %, чадал 80 %); `
      + `төлөвлөсөн ${nfi(h)} × ${a.d} = ${nfi(h * a.d)} — ${h * a.d >= N ? "хүрэлцэнэ" : `хүрэлцэхгүй (≈ ${Math.ceil(N / Math.max(1, h))} хоног хэрэгтэй)`}. `
      + `200 A/A симуляц: өдөр бүр шагайвал хуурамч эерэг <b>${pct(z.peek, 1)}</b>, зөвхөн эцэст ${pct(z.fix, 1)} (α = ${a.a}).</p>`;
    K.ui(s);
  }
  function fresh() { const a = A(); st.day = clamp(st.day, 0, a.d); AB = webAB(W, a, st.day); chart(); ui(); pages.forEach((p) => p.dirty()); abB.dirty(); }
  const regen = () => { st.seed = seed0(); st.day = 0; st.ok = 0; st.tries = 0; W = webWorld(st.seed); AAk = ""; fresh(); };
  const abRow = (what) => { const a = A(); X.row([st.day, what, `${nfi(AB.xA)}/${nfi(AB.nA)}`, `${nfi(AB.xB)}/${nfi(AB.nB)}`, +AB.z.toFixed(2), +AB.p.toFixed(4), AB.p < a.a ? "B ялсан" : "ялгаагүй"]); };
  return {
    title: "Веб аналитик: юүлүүр, хамаарлын загвар ба A/B тест",
    goal: "30 хоногийн хандалтыг эх сурвалж, төхөөрөмжөөр задлан <b>юүлүүрийн асуудалтай алхмыг</b> олж, 5 хамаарлын загварын гавьяаг харьцуулж, "
      + "A/B тестийн түүврийг тооцоолон «өдөр бүр шагайх»-ын хуурамч эерэгийг ойлгоно.",
    kit: ["5 хуудасны самбар: төхөөрөмж бүрийн хандалт ба дараагийн алхамд үргэлжлэх хувь", "Урсах зочдын цэг — гарсан алхамдаа унана", "A/B тестийн самбар (z, p, түүврийн хэмжээ)",
      "Сургалтын зохиомол өгөгдөл (seed)"],
    theory: "<p><b>Хэмжигдэхүүн:</b> буцах хувь = ганц хуудас үзсэн хандалт / хандалт; хөрвөлт = баталгаажуулалтад хүрсэн хандалт / хандалт (сүүлийн хүрэлцэх цэгээр).</p>"
      + "<p><b>Хамаарлын загвар</b> (хөрвөлт бүрийн жингийн нийлбэр = 1): сүүлийн, эхний, шугаман (1/k), хугацааны бууралт (жин 2<sup>−Δt/7</sup>), байрлалын 40-20-40. "
      + "Эхний загвар сошиал зэрэг танилцуулах сувгийг, сүүлийнх шууд ба имэйлийг өсгөнө.</p><p><b>A/B:</b> z = (p<sub>B</sub> − p<sub>A</sub>)/√(p̄(1 − p̄)(1/n<sub>A</sub> + 1/n<sub>B</sub>)); "
      + "n = 2·(z<sub>α/2</sub> + z<sub>β</sub>)²·p̄(1 − p̄)/δ², δ = суурь·10 %, чадал 80 %. Өдөр бүр p-г шалгаж p &lt; α болмогц зогсоох нь олон удаагийн тест — "
      + "хуурамч эерэг α-аас хэд дахин их болно (200 A/A симуляцаар).</p>",
    steps: ["Хэмжээс, хэмжигдэхүүнийг сольж эх сурвалж, төхөөрөмжийг харьцуулна.", "Хамаарлын 5 загварыг сольж сувгийн гавьяаг харьцуулна (нийлбэр тогтмол).",
      "Юүлүүрийг төхөөрөмжөөр харьцуулж асуудалтай алхмыг заана.", "A/B тестийн өдрийн хандалт, хугацааг шаардлагатай n-д хүргэнэ.",
      "Өдөр бүр шагайж p-утгын замнал ба хуурамч эерэгийг харна.", "Тестийг төлөвлөсөн хугацаагаар дуусгаж дүгнэнэ."],
    params: [{ k: "dim", n: "Хэмжээс", opts: [["src", "Эх сурвалж"], ["dev", "Төхөөрөмж"], ["sd", "Эх сурвалж × төхөөрөмж"]], v: "src" },
      { k: "met", n: "Хэмжигдэхүүн", opts: [["ses", "Хандалт"], ["bnc", "Буцах хувь"], ["pps", "Хуудас / хандалт"], ["cr", "Хөрвөлт"]], v: "ses" },
      { k: "att", n: "Хамаарлын загвар", opts: WATT, v: "last" },
      { k: "abn", n: "A/B: өдрийн хандалт", u: "", min: 200, max: 6000, step: 100, v: 2000 }, { k: "abd", n: "A/B: хугацаа", u: "хоног", min: 1, max: 28, step: 1, v: 14 },
      { k: "abp", n: "A/B: суурь хөрвөлт", u: "%", min: 1, max: 10, step: 0.5, v: 3 }, { k: "aba", n: "A/B: α", opts: [[0.01, "0.01"], [0.05, "0.05"], [0.1, "0.10"]], v: 0.05 },
      { k: "ans", n: "Юүлүүрийн асуудал", opts: WDEV.flatMap((dn, d) => WTR.map((t, q) => [d * 4 + q, `${dn}: ${t}`])), v: 0 },
      { k: "ch", n: "График", opts: [["fun", "Юүлүүр (төхөөрөмжөөр)"], ["dim", "Хэмжээсийн багана"], ["att", "Хамаарлын гавьяа"], ["pv", "A/B p-утгын замнал"]], v: "fun" }],
    actions: [{ k: "peek", n: "Өдөр бүр шагайх", icon: "eye" }, { k: "run", n: "Тестийг дуусгах", icon: "play", pri: true }, { k: "check", n: "Асуудлыг заах", icon: "check" },
      { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }],
    chart: { x: "Юүлүүрийн алхам (1 — нүүр … 5 — баталгаа)", y: "Эхний алхмаас үлдсэн, %", type: "both", series: WDEV.map((n, d) => ({ n, c: WDC[d] })) },
    cols: ["Өдөр", "Үйлдэл", "A: хөрв./n", "B: хөрв./n", "z", "p", "Дүгнэлт"],
    view: B.stage(16, 7.2, { h: 4.8 }),
    reset: () => regen(),
    onParam(k) {
      if (k === "abn" || k === "abd" || k === "abp" || k === "aba") { st.day = 0; const a = A(); if (Math.floor(a.n / 2) * a.d >= webN(a)) X.step(3); }
      if (k === "dim" || k === "met") X.step(0); if (k === "att") X.step(1);
      fresh();
    },
    onAction(k) {
      const a = A();
      if (k === "peek" || k === "run") {
        if (st.day >= a.d) { X.note("Тест дууссан — A/B параметрийг өөрчилбөл шинээр эхэлнэ"); return; }
        st.day = k === "peek" ? st.day + 1 : a.d; fresh(); const z = aa();
        if (k === "peek") {
          X.step(4); abRow("шагайв");
          X.result(`<b>${st.day}-р өдөр:</b> p = ${nf(AB.p, 3)} ${AB.p < a.a ? `&lt; α = ${a.a} — энд зогсоовол «B ялсан» гэж дүгнэнэ` : `≥ α = ${a.a}`}.<br>`
            + `200 A/A симуляцаар (ялгаагүй хоёр хувилбар) өдөр бүр шагайж p &lt; α болмогц зогсоовол хуурамч эерэг ${pct(z.peek, 1)}, зөвхөн ${a.d}-р өдөр шалгавал ${pct(z.fix, 1)}.<br>`
            + "<b>Яагаад:</b> өдөр бүрийн шалгалт нь олон удаагийн тест — p-утга санамсаргүй хэлбэлзэж, α-г нэг удаа ч давах магадлал хуримтлагдана.");
        } else {
          X.step(5); abRow("дуусгав");
          const N = webN(a), n = AB.nA, pb = a.p * (1 + WEB.MDE / 2), pw = BIZ.Phi(a.p * WEB.MDE / Math.sqrt(2 * pb * (1 - pb) / Math.max(1, n)) - BIZ.PhiInv(1 - a.a / 2)), sig = AB.p < a.a;
          const tru = W.lift > 0 ? (sig ? "зөв илрүүлэв" : "үнэн нөлөөг алдав (II төрлийн алдаа)") : sig ? "хуурамч эерэг (I төрлийн алдаа)" : "зөв — ялгаа байхгүй";
          X.result(`<b>A/B тест ${a.d} хоног:</b> A ${nfi(AB.xA)}/${nfi(AB.nA)} (${pct(AB.xA / Math.max(1, AB.nA), 2)}), B ${nfi(AB.xB)}/${nfi(AB.nB)} (${pct(AB.xB / Math.max(1, AB.nB), 2)}); `
            + `z = ${nf(AB.z, 2)}, p = ${nf(AB.p, 3)} → ${sig ? "B ялсан" : "ялгаа батлагдсангүй"}.<br>Үнэн өсөлт: ${W.lift ? "+" + pct(W.lift, 0) : "0"} — ${tru}.<br>`
            + `<b>Яагаад:</b> шаардлагатай n = ${nfi(N)} / бүлэг, цуглуулсан ${nfi(n)} → ${n >= N ? "хүрэлцсэн" : `10 % өсөлтийг илрүүлэх чадал ≈ ${pct(pw, 0)}`}; `
            + `өдөр бүр шагайвал хуурамч эерэг ${pct(z.peek, 0)} болох байсан.`);
        }
      } else if (k === "check") {
        const v = clamp(Math.round(fin(+X.p.ans)), 0, 7), d = W.bugDev, q = W.bugStep;
        if (v !== W.ans) { st.tries++; X.note("Буруу — «Юүлүүр» графикаар хоёр төхөөрөмжийн алхам бүрийн үргэлжлэх хувийг харьцуулна уу", true); ui(); return; }
        st.ok = 1; fresh(); X.step(2);
        const c1 = cont(d, q), c2 = cont(1 - d, q), oth = [0, 1, 2, 3].filter((z) => z !== q).map((z) => cont(d, z) / Math.max(1e-9, cont(1 - d, z)));
        const down = q < 3 ? W.reach[d][4] / Math.max(1, W.reach[d][q + 1]) : 1, extra = W.reach[d][q] * (c1 / WEB.BUG - c1) * down;
        X.result(`<b>Зөв${st.tries ? ` (${st.tries + 1} дахь оролдлогоор)` : ""}:</b> ${WDEV[d]} дээр «${esc(WTR[q])}» алхамд үргэлжлэх хувь ${pct(c1, 0)}, ${WDEV[1 - d]} дээр ${pct(c2, 0)}.<br>`
          + `<b>Яагаад:</b> бусад алхамд хоёр төхөөрөмжийн харьцаа ${nf(Math.min(...oth), 2)}–${nf(Math.max(...oth), 2)}, энэ алхамд ${nf(c1 / Math.max(1e-9, c2), 2)} — `
          + `зөвхөн нэг төхөөрөмжийн нэг алхам огцом унавал техникийн алдааны шинж.<br>Засвал 30 хоногт ≈ ${nfi(extra)} нэмэлт хөрвөлт.`);
      } else if (k === "new") { regen(); X.clearRows(); X.result(null); }
    },
    read() {
      const t = tot(), cr = webAttr(W, attM()), top = cr.indexOf(Math.max(...cr)), a = A(), N = webN(a);
      return [["Хандалт (30 хоног)", nfi(t.ses)], ["Хөрвөлт", pct(t.ses ? t.cv / t.ses : 0, 2)], ["Буцах хувь", pct(t.ses ? t.bnc / t.ses : 0, 1)],
        ["Хуудас / хандалт", nf(t.ses ? t.pg / t.ses : 0, 2)], ["Гавьяа: тэргүүлэх", `${WSB[top]} ${nf(cr[top], 0)}`, `/ ${W.conv.length}`],
        ["A/B", st.day ? `${st.day}/${a.d} хоног, p = ${nf(AB.p, 3)}` : "эхлээгүй"], ["Шаардлагатай n", nfi(N), "/ бүлэг"], ["Юүлүүрийн асуудал", st.ok ? "олсон" : "—"]];
    },
    busy: () => false,
    snap: () => pack(st),
    load(s) {
      const s0 = st.seed; keep(st, s); st.seed = clamp(Math.floor(fin(+st.seed, 1)), 1, 4294967295); st.day = clamp(Math.round(fin(+st.day)), 0, 28);
      st.ok = st.ok ? 1 : 0; st.tries = clamp(Math.round(fin(+st.tries)), 0, 1e6);
      if (st.seed !== s0) { W = webWorld(st.seed); AAk = ""; }
      fresh(); K.settle();
    },
  };
};
M.web.model = { WEB, world: webWorld, attribution: webAttr, ab: webAB, n: webN, aa: webAA, models: WATT };

BIZ.engine("mkt", M);
})();
