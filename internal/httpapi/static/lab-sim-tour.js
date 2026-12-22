/* surgalt.mn — лабораторийн хөдөлгүүр «tour» (Аялал жуулчлал, зочлох үйлчилгээ). Нийтлэг kit: lab-sim-bizk.js (SGBizKit) ← lab-sim-itk.js (SGLabKit).
   Туршилтын гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-bizk.js-ийн толгойд; дүрэм — tools/labdev/plan/spec-00-common.txt.
   hosp     — [Т] 4 буудал (120 өрөө), 8 улирал: ажлын ба амралтын өдрийн үнэ, ресторан, хэлтсийн ажилтан, засвар, маркетинг; RevPAR, GOPPAR, үнэлгээ
   front    — [Д] нэг өдөр 6:00–24:00: 60 өрөөний төлөвийн машин, өрөө үйлчлэгч, шалгагч, хүлээн авах (heap + rx-тэй өөрийн гогцоо)
   compset  — [Т] 4 буудал, 12 сар: 4 сегмент/суваг (гэрээт, шууд, бүлэг, зуучлагч), квот, шимтгэл, MPI/ARI/RGI
   yield    — [О/С] 100 өрөө, 3 үнийн анги: түрүүлж ирсэнд / Литтлвуд / EMSR-b / гар хамгаалалт, 300 шөнийн симуляц
   overbook — [О/С] хэтрүүлэн захиалах хязгаар B, бином ирэлт, 365 шөнийн Монте-Карло + 20 хүсэлтийн шийдвэр (шилжүүлэлтийн дүн шинжилгээ)
   flow     — [Д] 9:00–18:00 жуулчны урсгал: 5 үзмэр, автобусны багц, цагтай тасалбарын квот, нэг чиглэлийн маршрут, оргил цагийн нэмэгдэл
   Бүтэц: горим бүр «===== нэр =====» хэсэгт — цэвэр загвар + M.<нэр> = (X, K, B) => инстанс; цэвэр загварыг M.<нэр>.model-д хавсаргана
   (node-оор тест хийхэд; lab.js үүнийг хэрэглэхгүй). Өгөгдөл бүгд seed-ээс (сургалтын зохиомол өгөгдөл). Файлын төгсгөлд BIZ.engine("tour", M). */
(() => {
"use strict";
const KIT = window.SGLabKit, BIZ = window.SGBizKit; if (!KIT || !BIZ) return;
const { clamp, fin, nf, nfi, seed0, esc } = KIT, { rx, hash, money, pct, sgn, game, des, mci, heap, thin, st, TEAM } = BIZ;
const M = {}, TN = ["Та", "Альфа", "Бета", "Гамма"];
const tr = (n, v, b) => `<tr${b ? ' style="font-weight:800;border-top:1px solid #cbd5e1"' : ""}><td>${esc(n)}</td><td style="text-align:right;white-space:nowrap">${esc(v)}</td></tr>`;
const tb = (cap, rows) => `<table style="width:100%;border-collapse:collapse;margin:6px 0"><caption style="text-align:left;font-weight:800;padding:2px 0">${esc(cap)}</caption>${rows.join("")}</table>`;
const okSeed = (v) => { const s = Math.floor(fin(+v)); return s >= 1 && s <= 4294967295 ? s : 0; };
const K3 = (v) => money(v * 1000), M6 = (v) => money(v * 1e6); // мянга ₮ ба сая ₮-өөр хадгалсан утгыг ₮-өөр харуулна
const hm = (m) => { const v = Math.round(m); return `${String(Math.floor(v / 60) % 24).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`; };
// 4 буудлын фасад (K.inst-ийн цонх): гэрэлтэй цонх = дүүргэлт. at — [[x, z] …], fl давхар × wn цонх
function facades(K, at, o = {}) {
  const fl = o.fl || 6, wn = o.wn || 5, w = o.w || 1.7, d = o.d || 1.3, fh = o.fh || 0.42, n = at.length, body = K.inst(K.boxGeo(), n * 2), win = K.inst(K.boxGeo(), n * fl * wn);
  at.forEach(([x, z], i) => { body.set(i * 2, x, 0.12, z, w, fl * fh + 0.25, d); body.color(i * 2, o.c || "#e2e8f0"); body.set(i * 2 + 1, x, 0.12 + fl * fh + 0.25, z, w + 0.12, 0.1, d + 0.12);
    body.color(i * 2 + 1, TEAM[i % 4]); });
  const lit = (i, frac, c) => { const on = Math.round(clamp(fin(frac), 0, 1) * fl * wn), [x, z] = at[i];
    for (let k = 0; k < fl * wn; k++) { const f = Math.floor(k / wn), j = k % wn, b = (i * fl + f) * wn + j; win.set(b, x - w / 2 + (j + 0.5) * w / wn, 0.12 + 0.18 + f * fh, z + d / 2 + 0.01,
      w / wn * 0.62, fh * 0.55, 0.03); win.color(b, k < on ? c || "#fde047" : "#334155"); } };
  return { body, win, lit, top: 0.12 + fl * fh + 0.35 };
}

/* ======================= hosp — буудал ба ресторан, 8 улирал [Т] =======================
   Улирал = 65 ажлын + 26 амралтын шөнө. Зах зээлийн эрэлт (4 буудал нийт, өрөө/шөнө): ажлын өдөр 300·s_б + 0.3·380·s_а, амралтын өдөр 0.25·300·s_б + 380·s_а;
   s_б = [0.92, 1.05, 0.95, 1.08], s_а = [0.55, 0.95, 1.6, 0.8] (өвөл, хавар, зун, намар), 2-р жил ×1.04; нийт эрэлт × (дундаж үнэ/200)^−0.5.
   Хувь: mci — бизнес [үнэ^−1.3, үнэлгээ^1.6, (1 + G/20)^0.12], амралт [үнэ^−2.4, үнэлгээ^2.4, (1 + G/20)^0.2]; G′ = 0.5·G + маркетинг. Зарсан ≤ 120 (илүүдэл татгалзагдана).
   Хэрэгцээ: өрөө = эзэмшсэн өрөө/өдөр / 4.5, хоол = зочин/өдөр / 14, хүлээн авах = 2 + эзэмшсэн/12. qs = 0.5·min(1, өрөө) + 0.25·min(1, хоол) + 0.25·min(1, хүлээн авах).
   Байдал′ = 0.9·байдал + 0.025·засвар %. Үнэ–чанар = clamp(0.5 + 2·(шударга − ADR)/шударга), шударга = 120 + 30·үнэлгээ (мянга ₮).
   Үнэлгээ′ = 0.7·үнэлгээ + 0.3·(0.8 + 2.4·qs + 1.2·байдал + 0.6·үнэ–чанар). Ресторан: зочид·1.7·0.5·(цэс/100)^−1.4 + гадны 60·(үнэлгээ/4)^1.5·(цэс/100)^−2.2 зочин/өдөр,
   багтаамж = суудал·2.2; дундаж чек 32 мянга·цэс/100, хоолны өртөг 11 мянга (хоолны ажилтан дутвал +25 %-ийн хаягдал).
   Зардал (улиралд): ажилтан 6 / 5.4 / 6 сая ₮, өрөөний хувьсах 28 мянга/шөнө, суудал 0.25 сая ₮, засвар = % × өрөөний орлого, маркетинг, тогтмол 520 сая ₮. */
const HO = { N: 8, RM: 120, NW: 65, NE: 26, SB: [0.92, 1.05, 0.95, 1.08], SL: [0.55, 0.95, 1.6, 0.8], MB: 300, ML: 380, SEA: ["Өвөл", "Хавар", "Зун", "Намар"],
  WG: [6, 5.4, 6], VAR: 28, SEAT: 0.25, FIX: 520, CHK: 32, FOOD: 11,
  D0: { pw: 200, pe: 210, menu: 100, seats: 80, sr: 22, sf: 14, sd: 8, ren: 4, mk: 20 } };
const hoFix = (d) => { const f = (k, a, b, s = 1) => clamp(Math.round(fin(+d?.[k], HO.D0[k]) / s) * s, a, b);
  return { pw: f("pw", 120, 320, 5), pe: f("pe", 120, 360, 5), menu: f("menu", 80, 130, 5), seats: f("seats", 40, 160, 10), sr: f("sr", 10, 40), sf: f("sf", 6, 30), sd: f("sd", 4, 16),
    ren: f("ren", 0, 10), mk: f("mk", 0, 80, 5) }; };
const hoInit = () => ({ tm: TN.map(() => ({ rt: 4, cond: 0.8, G: 30, cum: 0, occ: 0.7, adr: 200 })) });
function hoAI(w, t, i, R) {
  const q = w.tm[i], s = t % 4, sum = HO.SL[s] > 1.2, nz = () => 5 * R.int(-1, 1);
  if (i === 1) return { pw: 240 + nz(), pe: (sum ? 290 : 250) + nz(), menu: 115, seats: 90, sr: 26, sf: 16, sd: 9, ren: 6, mk: 25 };
  if (i === 2) return { pw: 175 + nz(), pe: (sum ? 210 : 185) + nz(), menu: 90, seats: 120, sr: 20, sf: 13, sd: 7, ren: 3, mk: 40 };
  const k = q.occ > 0.88 ? 1.06 : q.occ < 0.65 ? 0.94 : 1, base = clamp(q.adr * k, 150, 280); // Гамма: өмнөх улирлын дүүргэлтээр үнээ засна
  return { pw: Math.round(base / 5) * 5, pe: Math.round(base * (sum ? 1.15 : 1.03) / 5) * 5, menu: 100, seats: 80, sr: clamp(Math.round(14 + 12 * q.occ), 10, 40), sf: 14, sd: 8, ren: 4, mk: 20 };
}
function hoStep(w, D, t, R) {
  const s = t % 4, yr = t >= 4 ? 1.04 : 1, nz = clamp(1 + 0.04 * R.g(), 0.9, 1.1), msg = [], out = [];
  w.tm.forEach((q, i) => { q.G = 0.5 * q.G + D[i].mk; });
  const seg = (day) => { // day 0 — ажлын, 1 — амралтын өдөр; сегмент бүрийн эрэлт → mci хувь
    const p = D.map((d) => (day ? d.pe : d.pw)), avg = p.reduce((a, v) => a + v, 0) / 4, mk = (avg / 200) ** -0.5 * yr * nz;
    const bus = HO.MB * HO.SB[s] * (day ? 0.25 : 1) * mk, lei = HO.ML * HO.SL[s] * (day ? 1 : 0.3) * mk;
    const shB = mci(w.tm.map((q, i) => [p[i], q.rt, 1 + q.G / 20]), [-1.3, 1.6, 0.12]), shL = mci(w.tm.map((q, i) => [p[i], q.rt, 1 + q.G / 20]), [-2.4, 2.4, 0.2]);
    return w.tm.map((_, i) => ({ dem: bus * shB[i] + lei * shL[i], p: p[i] }));
  };
  const WD = seg(0), WE = seg(1);
  w.tm.forEach((q, i) => {
    const d = D[i], a = WD[i], b = WE[i], sw = Math.min(HO.RM, a.dem), se = Math.min(HO.RM, b.dem), sold = sw * HO.NW + se * HO.NE, nights = HO.NW + HO.NE;
    const rej = (a.dem - sw) * HO.NW + (b.dem - se) * HO.NE, roomRev = (sw * d.pw * HO.NW + se * d.pe * HO.NE) * 1000, adr = sold > 0 ? roomRev / sold / 1000 : 0;
    const occDay = sold / nights, guests = occDay * 1.7, needR = occDay / 4.5, needD = 2 + occDay / 12, m = d.menu / 100;
    const outside = 60 * (q.rt / 4) ** 1.5 * m ** -2.2 * (HO.SL[s] ** 0.3), inh = guests * Math.min(0.9, 0.5 * m ** -1.4), dem = inh + outside, cap = d.seats * 2.2, cov = Math.min(dem, cap);
    const needF = Math.max(1, cov / 14), qs = 0.5 * Math.min(1, d.sr / needR) + 0.25 * Math.min(1, d.sf / needF) + 0.25 * Math.min(1, d.sd / needD);
    const fbRev = cov * nights * HO.CHK * m * 1000, food = cov * nights * HO.FOOD * 1000 * (1 + 0.25 * Math.max(0, 1 - d.sf / needF));
    q.cond = clamp(0.9 * q.cond + 0.025 * d.ren, 0, 1); const fair = 120 + 30 * q.rt, vfm = clamp(0.5 + 2 * (fair - adr) / fair, 0, 1);
    q.rt = clamp(0.7 * q.rt + 0.3 * (0.8 + 2.4 * qs + 1.2 * q.cond + 0.6 * vfm), 1, 5);
    const staff = (d.sr * HO.WG[0] + d.sf * HO.WG[1] + d.sd * HO.WG[2]) * 1e6, vr = sold * HO.VAR * 1000, seats = d.seats * HO.SEAT * 1e6, ren = d.ren / 100 * roomRev;
    const gop = roomRev + fbRev - staff - vr - food - seats - ren - d.mk * 1e6 - HO.FIX * 1e6, avail = HO.RM * nights;
    q.cum += gop; q.occ = sold / avail; q.adr = adr || q.adr;
    out.push({ occ: sold / avail, adr, revpar: roomRev / avail / 1000, trevpar: (roomRev + fbRev) / avail / 1000, goppar: gop / avail / 1000, fc: fbRev > 0 ? food / fbRev : 0, rating: q.rt,
      cum: q.cum, gop, roomRev, fbRev, staff, vr, food, seats, ren, mk: d.mk * 1e6, sold, rej, cov: cov * nights, covD: cov, dem, cap, qs, cond: q.cond, vfm, owe: sw / HO.RM, oen: se / HO.RM });
    if (i === 0 && rej > 0.5) msg.push(`Та: ${nfi(rej)} өрөө-шөнийн эрэлтээс татгалзсан (дүүрсэн) — үнээ өсгөх боломж`);
    if (i === 0 && cov < dem - 0.5) msg.push(`Ресторан дүүрч өдөрт ${nfi(dem - cov)} зочин буцсан`);
  });
  return { world: w, out, msg };
}

M.hosp = (X, K, B) => {
  const G = game({ rounds: HO.N, teams: TN, init: hoInit, fix: hoFix, ai: hoAI, step: hoStep });
  const KP = [{ k: "cum", n: "Хуримтлагдсан GOP", s: "GOP", f: (v) => money(v, ""), u: "₮" }, { k: "occ", n: "Дүүргэлт", s: "Дүүрг.", f: (v) => pct(v), u: "%", cv: (v) => v * 100 },
    { k: "adr", n: "ADR (өрөөний дундаж үнэ)", s: "ADR", f: (v) => (v > 0 ? K3(v) : "—"), u: "мянга ₮" }, { k: "revpar", n: "RevPAR", s: "RevPAR", f: (v) => K3(v), u: "мянга ₮" },
    { k: "goppar", n: "GOPPAR", f: (v) => K3(v), u: "мянга ₮" }, { k: "trevpar", n: "Нийт орлого / өрөө", f: (v) => K3(v), u: "мянга ₮" },
    { k: "fc", n: "Хоолны өртгийн %", f: (v) => pct(v), u: "%", cv: (v) => v * 100, up: false }, { k: "rating", n: "Зочны үнэлгээ", s: "Үнэлгээ", f: (v) => nf(v, 2), u: "1–5" }];
  const RB = B.round(G, { unit: "улирал", kpis: KP, lead: "cum", show: ["occ", "revpar", "rating", "cum"], at: [4.1, 0, -2.5], w: 7.4, h: 3.3, y: 1.0, title: "Буудлуудын самбар",
    row: (i) => { const o = G.hist[i].out[0], d = G.hist[i].dec[0]; return [i + 1, d.pw, d.pe, +(o.occ * 100).toFixed(1), Math.round(o.adr), Math.round(o.revpar), Math.round(o.goppar),
      +(o.fc * 100).toFixed(1), +o.rating.toFixed(2)]; } });
  // 3D: 4 буудлын фасад (зүүн), рестораны дэнж (баруун урд), зочид буудал бүрийн үүдэнд
  K.put(K.plate(16, 7.2, "#e7e5e4"));
  const HX = [[-6.9, -1.7], [-4.9, -1.7], [-2.9, -1.7], [-0.9, -1.7]], F = facades(K, HX), crowd = B.crowd(32, { palette: TEAM });
  const tags = HX.map(([x, z], i) => { const t = K.text(TN[i], { h: 0.3, size: 48, color: "#ffffff", bg: TEAM[i] }); K.put(t, x, F.top + 0.58, z + 0.75); return t; });
  const rts = HX.map(([x, z]) => { const t = K.text("үнэлгээ 4.0", { h: 0.24, size: 44, color: "#0f172a", bg: "#ffffff" }); K.put(t, x, F.top + 0.22, z + 0.75); return t; });
  K.put(B.zone(6.6, 2.6, "#fef3c7", "Рестораны дэнж (Та)"), 4.3, 0.12, 1.9);
  const tbl = K.inst(K.rodGeo(), 40), leg = K.inst(K.rodGeo(), 40), TP = (j) => [1.45 + (j % 10) * 0.64, 1.05 + Math.floor(j / 10) * 0.56];
  const rest = K.text("Ресторан: 80 суудал", { h: 0.24, size: 48, color: "#0f172a", bg: "#fde68a" }); K.put(rest, 4.3, 0.95, 3.15);
  const kpiOf = () => (KP.find((q) => q.k === X.p.kpi) ? X.p.kpi : "cum"), rankMe = () => G.rank("cum").indexOf(0) + 1;
  function draw3d(now) {
    const o = G.out(), d = G.t ? G.hist[G.t - 1].dec[0] : hoFix(X.p), n = Math.round(d.seats / 4), u = o ? o[0].covD / Math.max(1, o[0].cap) : 0;
    G.world.tm.forEach((q, i) => { F.lit(i, o ? o[i].occ : 0.7); K.setText(rts[i], `үнэлгээ ${nf(q.rt, 1)}`);
      const k = o ? Math.round(o[i].occ * 8) : 5;
      for (let j = 0; j < 8; j++) { const c = i * 8 + j; if (j < k) crowd.set(c, HX[i][0] - 0.6 + (j % 4) * 0.4, -0.55 + Math.floor(j / 4) * 0.45, 0, i); else crowd.hide(c); } });
    for (let j = 0; j < 40; j++) { if (j >= n) { tbl.hide(j); leg.hide(j); continue; } const [x, z] = TP(j); leg.set(j, x, 0.12, z, 0.05, 0.42, 0.05); leg.color(j, "#78716c");
      tbl.set(j, x, 0.54, z, 0.24, 0.05, 0.24); tbl.color(j, j < Math.round(u * n) ? "#f97316" : "#f8fafc"); }
    K.setText(rest, `Ресторан: ${d.seats} суудал, ачаалал ${pct(u, 0)}`); if (now) crowd.settle();
  }
  function ui() {
    const P = hoFix(X.p), o = G.out()?.[0], s = G.t % 4;
    let h = `<p style="margin:0 0 4px"><b>${G.t < HO.N ? `${G.t + 1}-р улирал (${HO.SEA[s].toLowerCase()})` : "Тоглоом дууссан"}:</b> ажлын өдөр ${esc(K3(P.pw))}, амралтын өдөр ${esc(K3(P.pe))};`
      + ` ажилтан ${P.sr}/${P.sf}/${P.sd} (өрөө/хоол/хүлээн авах), зардал ${esc(M6(P.sr * HO.WG[0] + P.sf * HO.WG[1] + P.sd * HO.WG[2]))}/улирал.</p>`;
    if (o) h += tb(`${G.t}-р улирлын тайлан (Та)`, [tr("Дүүргэлт: ажлын / амралтын өдөр", `${pct(o.owe, 0)} / ${pct(o.oen, 0)}`), tr("Зарсан өрөө-шөнө / татгалзсан", `${nfi(o.sold)} / ${nfi(o.rej)}`),
      tr("ADR · RevPAR", `${o.adr > 0 ? K3(o.adr) : "—"} · ${K3(o.revpar)}`), tr("Өрөөний орлого", money(o.roomRev)), tr("Рестораны орлого", `${money(o.fbRev)} (${nfi(o.covD)} зочин/өдөр)`),
      tr("Ажилтан", money(-o.staff)), tr("Өрөөний хувьсах + хоолны өртөг", money(-o.vr - o.food)), tr("Засвар + маркетинг + суудал", money(-o.ren - o.mk - o.seats)),
      tr("Тогтмол зардал", money(-HO.FIX * 1e6)), tr("GOP · GOPPAR", `${money(o.gop)} · ${K3(o.goppar)}`, 1),
      tr("Үйлчилгээний хүрэлцээ · байдал · үнэ–чанар", `${pct(o.qs, 0)} · ${pct(o.cond, 0)} · ${pct(o.vfm, 0)}`)]);
    K.ui(h);
  }
  function verdict() {
    const H = G.hist, me = H.map((x) => x.out[0]), last = me[me.length - 1], rk = rankMe(), ld = G.rank("cum")[0], n = me.length;
    const occ = me.reduce((a, o) => a + o.occ, 0) / n, rp = me.reduce((a, o) => a + o.revpar, 0) / n, rej = me.reduce((a, o) => a + o.rej, 0), lowQ = me.filter((o) => o.qs < 0.9).length;
    const sumRej = H.filter((x, i) => i % 4 === 2).reduce((a, x) => a + x.out[0].rej, 0); let why;
    if (sumRej > 300) why = `зуны улиралд ${nfi(sumRej)} өрөө-шөнийн эрэлтийг татгалзсан — дүүрсэн шөнө үнийг өсгөвөл дүүргэлт буурахгүйгээр RevPAR өснө (эрэлт > 120 өрөө).`;
    else if (lowQ >= 3) why = `${lowQ} улиралд ажилтны хүрэлцээ 90 %-иас бага байсан тул үнэлгээ ${nf(last.rating, 2)} болж, mci-ийн үнэлгээний зэрэгт (бизнес 1.6, амралт 2.4) эрэлт алдагдсан.`;
    else if (occ < 0.6) why = `дундаж дүүргэлт ${pct(occ)} — амралтын сегментийн үнийн мэдрэмж (−2.4) өндөр тул өвөл, намрын амралтын өдрийн үнийг бууруулах нь RevPAR-ыг өсгөнө.`;
    else why = `дүүргэлт ${pct(occ)}, дундаж RevPAR ${K3(rp)}: улирлын ялгааг үнээр (зун өндөр, өвөл бага) ашиглаж, үйлчилгээний хүрэлцээг хадгалсан нь үнэлгээг ${nf(last.rating, 2)} байлгав.`;
    return `<b>8 улирал дууслаа: ${rk}-р байр.</b> Хуримтлагдсан GOP ${esc(money(last.cum))}${rk > 1 ? ` (тэргүүлэгч ${TN[ld]}: ${esc(money(G.out()[ld].cum))})` : ""}.<br>`
      + `Дундаж дүүргэлт ${pct(occ)}, RevPAR ${esc(K3(rp))}, сүүлийн GOPPAR ${esc(K3(last.goppar))}, татгалзсан эрэлт ${nfi(rej)} өрөө-шөнө.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) { draw3d(now); RB.sync(kpiOf()); ui(); X.result(G.done ? verdict() : null); if (now) K.settle(); }
  const P = (k, n, u, a, b, s, v) => ({ k, n, u, min: a, max: b, step: s, v });
  return {
    title: "Буудал, ресторан: 8 улирал",
    goal: "Зочид буудал, рестораныг 8 улирал удирдаж <b>ажлын ба амралтын өдрийн үнэ, цэс, суудал, хэлтсийн ажилтан, засвар, маркетинг</b>-аар гурван өрсөлдөгчөөс илүү "
      + "<b>хуримтлагдсан GOP</b> олохыг зорино.",
    kit: ["4 буудлын фасад — гэрэлтэй цонх = дүүргэлт", "Буудал бүрийн үүдэнд зочид (дүүргэлтээр)", "Рестораны дэнж — улбар шар ширээ = ачаалал", "Буудлуудын самбар ба үнэлгээ"],
    theory: "<p><b>Үзүүлэлт:</b> дүүргэлт = зарсан / боломжит өрөө-шөнө; ADR = өрөөний орлого / зарсан; <b>RevPAR = ADR × дүүргэлт</b>; GOPPAR = GOP / боломжит өрөө-шөнө.</p>"
      + "<p><b>Эрэлт:</b> улирал × сегмент (бизнес — ажлын өдөр, амралт — амралтын өдөр) × mci(үнэ, үнэлгээ, маркетинг); дүүргэлт ≤ 100 %, илүүдэл татгалзагдана. "
      + "Амралтын сегмент үнэд илүү мэдрэмтгий (−2.4 ба −1.3).</p><p><b>Үнэлгээ</b>′ = 0.7·үнэлгээ + 0.3·f(ажилтны хүрэлцээ, засвар, үнэ–чанар). "
      + "<b>Ресторан:</b> зочдын хэрэглээ + гадны зочин, багтаамж = суудал × 2.2 эргэлт; хоолны өртгийн % = өртөг / борлуулалт.</p>",
    steps: ["Улирлын онцлогийг харж ажлын ба амралтын өдрийн үнийг тавина.", "Ажилтан, цэс, суудлыг хэрэгцээтэй тааруулна (тайлангийн хүрэлцээ ≥ 100 %).",
      "«Үеийг явуулах» дарж улирлыг тоглуулаад RevPAR, GOPPAR-ыг өрсөлдөгчидтэй харьцуулна.", "Графикийн үзүүлэлтийг (дүүргэлт, ADR, үнэлгээ …) сольж шалтгааныг хайна.",
      "«Буцаах»-аар өөр үнэ туршина.", "8 улирлыг дуусгаж дүгнэлтийг уншина."],
    params: [P("pw", "Өрөөний үнэ: ажлын өдөр", "мянга ₮", 120, 320, 5, 200), P("pe", "Өрөөний үнэ: амралтын өдөр", "мянга ₮", 120, 360, 5, 210),
      P("menu", "Цэсний үнийн индекс", "", 80, 130, 5, 100), P("seats", "Рестораны суудал", "", 40, 160, 10, 80), P("sr", "Ажилтан: өрөө", "хүн", 10, 40, 1, 22),
      P("sf", "Ажилтан: хоол", "хүн", 6, 30, 1, 14), P("sd", "Ажилтан: хүлээн авах", "хүн", 4, 16, 1, 8), P("ren", "Засвар шинэчлэлийн нөөц", "% өрөөний орлого", 0, 10, 1, 4),
      P("mk", "Маркетинг", "сая ₮/улирал", 0, 80, 5, 20), { k: "kpi", n: "Графикийн үзүүлэлт", opts: KP.map((q) => [q.k, q.n]), v: "cum" }],
    actions: RB.actions,
    chart: { x: "Улирал (1–8)", y: "Хуримтлагдсан GOP, ₮", type: "both", series: TN.map((n, i) => ({ n, c: TEAM[i] })), xr: [1, HO.N] },
    cols: ["Улирал", "Үнэ: ажл., мян₮", "Үнэ: амр., мян₮", "Дүүрг., %", "ADR, мян₮", "RevPAR, мян₮", "GOPPAR, мян₮", "Хоол, %", "Үнэлгээ"],
    view: B.stage(16, 7.2, { h: 4.6 }),
    reset() { G.reset(seed0()); draw(true); },
    onParam(k) { if (k === "kpi") { RB.chart(kpiOf()); X.step(3); } else { X.step(k === "pw" || k === "pe" ? 0 : 1); ui(); if (k === "seats") draw3d(false); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(hoFix(X.p))[0]; X.step(0); X.step(1); X.step(2); if (G.done) X.step(5);
        draw(false); X.note(`${G.t}-р улирал: дүүргэлт ${pct(o.occ)}, RevPAR ${K3(o.revpar)}, GOP ${money(o.gop)}, байр ${rankMe()}/4`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах улирал алга"); return; } X.step(4); draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    read() {
      const q = G.world.tm[0], o = G.out()?.[0];
      return [["Улирал", `${G.t} / ${HO.N}`], ["Хуримтлагдсан GOP", money(q.cum)], ["Дүүргэлт", o ? pct(o.occ) : "—"], ["ADR", o && o.adr > 0 ? K3(o.adr) : "—"],
        ["RevPAR", o ? K3(o.revpar) : "—"], ["GOPPAR", o ? K3(o.goppar) : "—"], ["Зочны үнэлгээ", nf(q.rt, 2)], ["Байр", G.t ? `${rankMe()} / 4` : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else RB.chart(kpiOf()); },
  };
};
M.hosp.model = { HO, fix: hoFix, init: hoInit, ai: hoAI, step: hoStep };

/* ======================= front — хүлээн авах ба өрөө үйлчилгээ [Д, heap + rx-тэй өөрийн гогцоо] =======================
   60 өрөө (2 давхар × 30). 6:00-д 40 гарах (эзэмшилтэй), 12 үргэлжлүүлэн байрлах, 8 сул бэлэн. Гарах цаг tri(7:00, 10:30, 12:00); ирэх 45 зочин — 80 % tri(13:00, 16:00, 22:00),
   20 % эрт tri(9:00, 11:00, 13:00). Өглөө ирэх зочинд өрөө блоклоно: эхний 8-д сул өрөө, бусдад гарах өрөөнүүдээс (seed-ээр холино) — 3 гарах өрөө блокгүй үлдэнэ.
   Өрөөний төлөв (нэг хүснэгт FR.TR): occ → dirty → cln → (insp) → rdy → occ. Үйлчлэгч 8:00–17:00 (дараа нь 1 жижүүр 23:00 хүртэл): гарсан өрөө 25–35 мин,
   үргэлжлүүлэн байрлах өрөө 15 мин (9:00-өөс), давхар солих +3 мин, дахин цэвэрлэх 15 мин. Шалгагч 9:00–17:30, 5 мин/өрөө; 10 %-д алдаа → дахин цэвэрлэнэ
   (шалгагчгүй бол зочин өөрөө олж гомдоллоно). Хүлээн авах: гарах 3 мин, бүртгэх 5 мин (logn), өглөөний (–14:00) ба оройн ээлжийн ажилтан, нэг FIFO дараалал.
   Эрт бүртгэх: «14:00-өөс» — эрт ирсэн нь 14:00 хүртэл хүлээнэ; «Бэлэн бол үнэгүй»; «30 000 ₮-өөр» (60 % нь зөвшөөрнө). Өрөө хүлээсэн = max(бүртгэсэн, 14:00)-оос хойш.
   Санамсаргүй бүх хэмжигдэхүүн hash(seed, нэр, индекс)-ээс — бодлого солиход ижил (CRN). */
const FR = { R: 60, T0: 360, T1: 1440, TR: { occ: ["dirty"], dirty: ["cln"], cln: ["insp", "rdy"], insp: ["rdy", "dirty"], rdy: ["occ"] },
  SC: { occ: "#94a3b8", dirty: "#ef4444", cln: "#f59e0b", insp: "#a855f7", rdy: "#22c55e", nw: "#2563eb" }, WG: { hk: 10000, fd: 11000, insp: 13000 }, FEE: 30000,
  PRI: [["floor", "Давхрын дарааллаар"], ["arr", "Ирэх зочинтой өрөө түрүүнд"]], EAR: [["std", "14:00-өөс (эрт өгөхгүй)"], ["free", "Бэлэн бол үнэгүй"], ["fee", "30 000 ₮-өөр"]] };
const triInv = (u, a, c, b) => (u < (c - a) / (b - a) ? a + Math.sqrt(u * (b - a) * (c - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - c)));
const frAt = (r, t) => { let s = r.log[0][1], n = 0; for (let k = 1; k < r.log.length && r.log[k][0] <= t; k++) { s = r.log[k][1]; n = k; } return s === "occ" && n > 0 ? "nw" : s; };
function frSim(seed, P) {
  const U = (...g) => (hash(seed, ...g) + 0.5) / 4294967296, ln = (u, m) => m * Math.exp(0.38 * st.PhiInv(u) - 0.07), RS = rx(hash(seed, "rooms"));
  const ord = RS.shuffle([...Array(FR.R).keys()]), rooms = Array.from({ length: FR.R }, (_, i) => ({ i, no: i < 30 ? 101 + i : 171 + i, fl: i < 30 ? 0 : 1, st: "occ", log: [[FR.T0, "occ"]],
    stay: false, blk: -1, re: false, att: 0, svc: false, defect: false, bad: false }));
  ord.slice(40, 52).forEach((i) => { rooms[i].stay = true; }); ord.slice(52).forEach((i) => { rooms[i].st = "rdy"; rooms[i].log[0][1] = "rdy"; });
  const go = (r, s, t) => { if (!FR.TR[r.st]?.includes(s)) throw new Error(`front: ${r.st} → ${s}`); r.st = s; r.log.push([t, s]); };
  const G = ord.slice(0, 40).map((ri) => ({ k: 0, room: ri, t0: triInv(U("dt", ri), 420, 630, 720), ex: !!P.xco && U("ex", ri) < 0.6, svc: ln(U("so", ri), 3) }));
  const A = Array.from({ length: 45 }, (_, j) => { const e = U("ea", j) < 0.2; return { k: 1, j, t0: e ? triInv(U("at", j), 540, 660, 780) : triInv(U("at", j), 780, 960, 1320),
    svc: ln(U("si", j), 5), fee: U("fee", j) < 0.6, room: -1 }; }).sort((a, b) => a.t0 - b.t0 || a.j - b.j);
  const vac = ord.slice(52), deps = RS.shuffle(ord.slice(0, 40)); A.forEach((g, n) => { g.room = n < 8 ? vac[n] : deps[n - 8]; rooms[g.room].blk = G.length; G.push(g); });
  const H = heap((a, b) => a[0] - b[0] || a[1] - b[1]); let seq = 0, fdBusy = 0, inBusy = false, fees = 0; const ev = (t, ty, x) => H.push([t, seq++, ty, x]);
  const dq = [], iq = [], hk = Array.from({ length: P.hk }, () => ({ busy: false, fl: 0 })), jobs = [];
  const fdCap = (t) => (t < 840 ? P.fdM : P.fdE), hkOn = (k, t) => (t >= 480 && t < 1020) || (k === 0 && t >= 1020 && t < 1380), inOn = (t) => !!P.insp && t >= 540 && t < 1050;
  const key = (r) => (P.pri === "arr" ? [r.re ? 0 : 1, r.st === "dirty" ? (r.blk >= 0 ? 0 : 1) : 2, r.st === "dirty" && r.blk >= 0 ? G[r.blk].t0 : r.i, r.i] : [r.re ? 0 : 1, r.i, 0, 0]);
  const less = (a, b) => { for (let k = 0; k < 4; k++) if (a[k] !== b[k]) return a[k] < b[k]; return false; };
  const pick = (t) => { let b = null, bk = null; for (const r of rooms) { if (!(r.st === "dirty" || (r.stay && !r.svc && t >= 540))) continue; const k = key(r); if (!b || less(k, bk)) { b = r; bk = k; } } return b; };
  const deskGo = (t) => { while (fdBusy < fdCap(t) && dq.length) { const n = dq.shift(), g = G[n]; fdBusy++; g.ts = t; g.te = t + g.svc; ev(g.te, 1, n); } };
  const occupy = (g, r, t) => { go(r, "occ", t); g.tRoom = t; g.need = false; g.rw = Math.max(0, t - Math.max(g.te, 840)); g.def = r.defect; if (t < 840 && P.early === "fee") fees += FR.FEE; };
  const ready = (r, t) => { if (r.blk >= 0) { const g = G[r.blk]; if (g.need && t >= g.ent) occupy(g, r, t); } };
  function hkGo(t) {
    hk.forEach((h, k) => { if (h.busy || !hkOn(k, t)) return; const r = pick(t); if (!r) return; h.busy = true; let d;
      if (r.st === "dirty") { d = r.re ? 15 : 25 + 10 * U("cl", r.i); go(r, "cln", t); } else { d = 15; r.svc = true; }
      if (r.fl !== h.fl) { d += 3; h.fl = r.fl; } jobs.push([k, r.i, t, t + d]); ev(t + d, 2, k * 100 + r.i); });
  }
  const inGo = (t) => { if (inBusy || !iq.length || !inOn(t)) return; inBusy = true; ev(t + 5, 3, iq.shift()); };
  G.forEach((g, n) => ev(g.t0, 0, n)); [480, 540, 840, 1020, 1050].forEach((t) => ev(t, 5, t));
  while (H.size()) {
    const [t, , ty, x] = H.pop(); if (t > FR.T1 + 120) break;
    if (ty === 0) { const g = G[x]; if (g.k === 0 && g.ex) { g.tq = g.ts = g.te = t; go(rooms[g.room], "dirty", t); hkGo(t); } else { g.tq = t; dq.push(x); deskGo(t); } }
    else if (ty === 1) { const g = G[x], r = rooms[g.room]; fdBusy--;
      if (g.k === 0) { go(r, "dirty", t); hkGo(t); }
      else { g.ent = P.early === "free" || (P.early === "fee" && g.fee) ? t : Math.max(t, 840); if (t >= g.ent && r.st === "rdy") occupy(g, r, t); else { g.need = true; if (g.ent > t) ev(g.ent, 4, x); } }
      deskGo(t); }
    else if (ty === 2) { const h = hk[Math.floor(x / 100)], r = rooms[x % 100]; h.busy = false;
      if (r.st === "cln") { r.att++; r.bad = U("df", r.i, r.att) < 0.1; if (inOn(t)) { go(r, "insp", t); iq.push(r.i); inGo(t); } else { r.re = false; r.defect = r.bad; go(r, "rdy", t); ready(r, t); } }
      hkGo(t); }
    else if (ty === 3) { const r = rooms[x]; inBusy = false; if (r.bad) { r.re = true; go(r, "dirty", t); hkGo(t); } else { r.re = false; r.defect = false; go(r, "rdy", t); ready(r, t); } inGo(t); }
    else if (ty === 4) { const g = G[x], r = rooms[g.room]; if (g.need && r.st === "rdy") occupy(g, r, t); }
    else { deskGo(t); hkGo(t); if (x === 1050) while (iq.length) { const r = rooms[iq.shift()]; r.defect = r.bad; r.re = false; go(r, "rdy", t); ready(r, t); } inGo(t); }
  }
  const arr = G.filter((g) => g.k === 1), dw = G.filter((g) => g.ts != null && !g.ex).map((g) => g.ts - g.tq);
  arr.forEach((g) => { if (g.tRoom == null) { g.open = true; g.rw = Math.max(0, FR.T1 - Math.max(g.te ?? FR.T1, 840)); } });
  G.forEach((g) => { g.cmp = (g.ts != null && g.ts - g.tq > 15) || (g.k === 1 && (g.rw > 0.01 || !!g.def)); });
  const at14 = arr.filter((g) => { const s = frAt(rooms[g.room], 840); return s === "rdy" || (g.tRoom != null && g.tRoom <= 840); }).length / arr.length;
  const wt = arr.filter((g) => g.rw > 0.01), labor = (P.hk * 9 + 6) * FR.WG.hk + (P.fdM * 8 + P.fdE * 10) * FR.WG.fd + (P.insp ? 8.5 * FR.WG.insp : 0), sold = 57;
  const tl = []; for (let t = FR.T0; t <= FR.T1; t += 10) { let rd = 0, di = 0; rooms.forEach((r) => { const s = frAt(r, t); if (s === "rdy") rd++; else if (s === "dirty" || s === "cln" || s === "insp") di++; });
    tl.push([t, rd, di, arr.filter((g) => g.t0 <= t).length]); }
  return { rooms, G, jobs, tl, at14, dwM: st.mean(dw), dw90: st.quant(dw, 0.9), waited: wt.length, rwM: wt.length ? st.mean(wt.map((g) => g.rw)) : 0, open: arr.filter((g) => g.open).length,
    cmp: G.filter((g) => g.cmp).length, defs: arr.filter((g) => g.def).length, early: arr.filter((g) => g.tRoom != null && g.tRoom < 840).length, fees, labor, cpr: labor / sold,
    tEnd: Math.max(FR.T1, ...jobs.map((j) => j[3])) };
}

M.front = (X, K, B) => {
  const P = X.p, Y0 = 0.12; let seed = 1, R = null, key = "", t = FR.T0, run = false, g10 = 0;
  const par = () => ({ hk: P.hk, insp: !!P.insp, fdM: P.fdM, fdE: P.fdE, pri: P.pri, xco: !!P.xco, early: P.early });
  function calc() { const k = JSON.stringify([seed, par()]); if (k === key) return; key = k; R = frSim(seed, par()); }
  // 3D: 2-р давхар (хойно, өндөрт), 1-р давхар (урд), өрөө бүр өнгөөр; үйлчлэгчийн тэрэг; баруун талд үүдний танхим
  K.put(K.plate(16, 7.2, "#e7e5e4")); K.put(K.plate(7.8, 2.3, "#cbd5e1"), -3.95, Y0, 1.35); K.put(K.plate(7.8, 2.3, "#cbd5e1", { h: 0.1 }), -3.95, 1.0, -1.55);
  const pil = K.inst(K.boxGeo(), 4); [[-7.75, -2.6], [-0.15, -2.6], [-7.75, -0.5], [-0.15, -0.5]].forEach(([x, z], i) => { pil.set(i, x, Y0, z, 0.12, 0.88, 0.12); pil.color(i, "#94a3b8"); });
  const RX = (r) => -7.55 + (r.i % 15) * 0.5, RZ = (r) => (r.fl ? -1.55 : 1.35) + (Math.floor((r.i % 30) / 15) ? 0.62 : -0.62), RY = (r) => (r.fl ? 1.1 : Y0 + 0.12);
  const rm = K.inst(K.boxGeo(), FR.R), cart = K.inst(K.boxGeo(), 8);
  [["1-р давхар", 2.55, Y0 + 0.62], ["2-р давхар", -0.35, 1.62]].forEach(([s, z, y]) => { const tx = K.text(s, { h: 0.26, size: 48, color: "#ffffff", bg: "#334155" }); K.put(tx, -7.1, y, z); });
  const ctr = K.put(B.counter({ w: 2.6, slots: 4 }), 4.3, Y0, -1.5), CX = 4.3, CZ = -1.5;
  K.put(B.sofa({ w: 1.8, c: "#a78bfa" }), 6.4, Y0, 2.6, Math.PI); K.put(B.sofa({ w: 1.8, c: "#a78bfa" }), 2.2, Y0, 2.6, Math.PI); K.put(B.plant({ h: 1 }), 7.6, Y0, -2.6);
  const ppl = B.crowd(40, { palette: ["#0ea5e9", "#f97316", "#ef4444"] }), staff = B.crowd(4, { palette: ["#16a34a"] });
  const brd = K.board({ w: 6.2, h: 1.35, at: [4.4, 0, -3.15], y: 1.75, px: 1100, title: "Хүлээн авахын самбар", draw: (c, W, H) => board(c, W, H) });
  const cnt = (t0) => { const o = { rdy: 0, dirty: 0, cln: 0, insp: 0, occ: 0, nw: 0 }; R.rooms.forEach((r) => { o[frAt(r, t0)]++; }); return o; };
  function board(c, W, H) {
    if (!R) return; const o = cnt(t), q = R.G.filter((g) => g.tq != null && g.tq <= t && (g.ts ?? 1e9) > t).length, wt = R.G.filter((g) => g.k === 1 && g.te <= t && (g.tRoom ?? 1e9) > t).length;
    KIT.tx(c, `${hm(t)}  бэлэн ${o.rdy} · бохир ${o.dirty + o.cln + o.insp} · шинэ зочин ${o.nw}`, 24, 50, { s: 40, w: 800, c: "#1e3a8a", max: W - 48 });
    KIT.tx(c, `Хүлээн авахын дараалал ${q} · өрөө хүлээж буй зочин ${wt}`, 24, 118, { s: 32, c: wt ? "#b91c1c" : "#334155", max: W - 48 });
    KIT.tx(c, "сургалтын зохиомол өгөгдөл", W - 20, H - 16, { s: 18, c: "#94a3b8", a: "right" });
  }
  function scene(now) {
    R.rooms.forEach((r) => { rm.set(r.i, RX(r), RY(r), RZ(r), 0.44, 0.3, 0.52); rm.color(r.i, FR.SC[frAt(r, t)]); });
    for (let k = 0; k < 8; k++) { const j = R.jobs.find((q) => q[0] === k && q[2] <= t && t < q[3]); if (!j) { cart.hide(k); continue; } const r = R.rooms[j[1]];
      cart.set(k, RX(r), RY(r), (r.fl ? -1.55 : 1.35), 0.26, 0.3, 0.2); cart.color(k, "#0ea5e9"); }
    let n = 0; const put = (x, z, ci, ry = 0) => { if (n < 40) ppl.set(n++, x, z, ry, ci); };
    const q = R.G.filter((g) => g.tq != null && g.tq <= t && (g.ts ?? 1e9) > t).sort((a, b) => a.tq - b.tq), at = R.G.filter((g) => g.ts != null && g.ts <= t && g.te > t && !g.ex);
    at.forEach((g, i) => { const s = ctr.slot(i % 4); put(CX + s[0], CZ + s[2], g.k, Math.PI); });
    q.forEach((g, i) => put(CX - 0.9 + (i % 4) * 0.6, CZ + 1.35 + Math.floor(i / 4) * 0.5, g.k, Math.PI));
    R.G.filter((g) => g.k === 1 && g.te <= t && (g.tRoom ?? 1e9) > t).forEach((g, i) => put(1.5 + (i % 10) * 0.62, 1.6 - Math.floor(i / 10) * 0.45, 2));
    for (let i = n; i < 40; i++) ppl.hide(i);
    const nd = t < 840 ? P.fdM : P.fdE; for (let i = 0; i < 4; i++) { if (i < nd) { const s = ctr.srv(i); staff.set(i, CX + s[0], CZ + s[2]); } else staff.hide(i); }
    brd.dirty(); if (now) { ppl.settle(); staff.settle(); }
  }
  function chart() {
    X.chartCfg({ x: "Цаг", y: "Өрөө / зочин", type: "line", xr: [6, 24], series: [{ n: "Бэлэн өрөө", c: "#16a34a" }, { n: "Бохир + цэвэрлэж буй", c: "#ef4444" }, { n: "Ирсэн зочин (хуримт.)", c: "#2563eb" }] });
    for (let s = 0; s < 3; s++) X.plotSet(s, R.tl.map((p) => [+(p[0] / 60).toFixed(3), p[s + 1]]));
  }
  function ui() {
    K.ui(tb(`Өдрийн дүн (${FR.PRI.find((q) => q[0] === P.pri)?.[1] || ""})`, [tr("14:00-д бэлэн блоклосон өрөө", pct(R.at14, 0)), tr("Хүлээн авах: дундаж / p90", `${nf(R.dwM, 1)} / ${nf(R.dw90, 1)} мин`),
      tr("Өрөө хүлээсэн зочин", `${R.waited} (дундаж ${nf(R.rwM, 0)} мин${R.open ? `, ${R.open} нь 24:00 хүртэл өрөөгүй` : ""})`), tr("Эрт бүртгэсэн / хураамж", `${R.early} / ${money(R.fees)}`),
      tr("Шалгалтгүй алдаатай өрөө (зочин олсон)", String(R.defs)), tr("Гомдол (хүлээлт > 15 мин, өрөө бэлэн биш, алдаа)", String(R.cmp)),
      tr("Хөдөлмөрийн зардал", money(R.labor)), tr("Зарагдсан өрөөнд ногдох", money(R.cpr), 1)])
      + `<p style="margin:4px 0 0;font-size:12px">Өнгө: <b style="color:#64748b">саарал</b> эзэмшилтэй · <b style="color:#ef4444">улаан</b> бохир · <b style="color:#d97706">шар</b> цэвэрлэж буй`
      + ` · <b style="color:#a855f7">ягаан</b> шалгалт · <b style="color:#16a34a">ногоон</b> бэлэн · <b style="color:#2563eb">цэнхэр</b> шинэ зочин.</p>`);
  }
  function verdict() {
    const alt = frSim(seed, { ...par(), pri: P.pri === "arr" ? "floor" : "arr" }), a = P.pri === "arr" ? R : alt, f = P.pri === "arr" ? alt : R; let why;
    const n15 = R.G.filter((g) => g.k === 1 && g.ts - g.tq > 15).length;
    if (R.dw90 > 15) why = `хүлээн авахын p90 хүлээлт ${nf(R.dw90, 0)} мин — ${n15} ирэх зочин 15 минутаас удаан хүлээсэн; оройн ээлжид ажилтан нэмэх нь 16:00-ийн оргилыг тайвшруулна.`;
    else if (a.waited < f.waited) why = `ижил өдөр «ирэх зочинтой өрөө түрүүнд» бол ${a.waited}, «давхрын дарааллаар» бол ${f.waited} зочин өрөө хүлээнэ — блоклосон өрөөг ирэх цагийн дарааллаар цэвэрлэхэд`
      + ` 14:00-д бэлэн өрөө ${pct(a.at14, 0)} (давхраар ${pct(f.at14, 0)}).`;
    else if (R.waited > 0) why = `${R.waited} зочин өрөө хүлээсэн: ${P.hk} үйлчлэгчийн 8:00–14:00 цагийн багтаамж (${P.hk * 360} мин) нь 40 гарсан өрөөний ажилд (~${40 * 30} мин) хүрэлцэхгүй.`;
    else why = `бүх зочин өрөөгөө хүлээлгүй авсан; хөдөлмөрийн зардал өрөөнд ${money(R.cpr)} — үйлчлэгч хасаж, эрэмбээр нөхөж болох эсэхийг шалга.`;
    return `<b>Өдөр дууслаа.</b> 14:00-д бэлэн ${pct(R.at14, 0)}, өрөө хүлээсэн ${R.waited} зочин, гомдол ${R.cmp}.<br>Хүлээн авах дундаж ${nf(R.dwM, 1)} мин (p90 ${nf(R.dw90, 1)}),`
      + ` хөдөлмөр ${esc(money(R.cpr))}/өрөө, эрт бүртгэлийн хураамж ${esc(money(R.fees))}.<br><b>Яагаад:</b> ${why}`;
  }
  const end = () => FR.T1;
  function draw(now) { calc(); scene(now); chart(); ui(); X.result(t >= end() - 1e-6 ? verdict() : null); if (now) K.settle(); }
  const runBtn = () => X.act("run", { n: run ? "Түр зогсоох" : "Өдрийг тоглуулах", on: run, icon: run ? "pause" : "play" });
  const I = (k, n, a, b, v, u) => ({ k, n, u, min: a, max: b, step: 1, v });
  return {
    title: "Хүлээн авах ба өрөө үйлчилгээ: нэг өдөр",
    goal: "60 өрөөтэй буудлын нэг өдрийг (6:00–24:00) загварчилж <b>өрөө үйлчлэгч, шалгагч, хүлээн авахын ээлж, цэвэрлэх эрэмбэ, эрт бүртгэх бодлого</b>-оор 14:00-д бэлэн өрөө,"
      + " бүртгэлийн хүлээлт, өрөө хүлээсэн зочин ба хөдөлмөрийн зардлын тэнцвэрийг олно.",
    kit: ["2 давхрын зүсэлт — 60 өрөө төлөвийн өнгөөр", "Үйлчлэгчийн тэрэг (цэнхэр хайрцаг) — цэвэрлэж буй өрөөнд", "Хүлээн авахын тавцан, ажилтан (ногоон)",
      "Дараалал: цэнхэр — гарах, улбар — ирэх, улаан — өрөө хүлээж буй", "Хүлээн авахын самбар"],
    theory: "<p><b>Өрөөний төлөвийн машин:</b> эзэмшилтэй → бохир → цэвэрлэж буй → (шалгалт) → бэлэн → эзэмшилтэй. Гарах нь 7–12 цагт, ирэх нь 13–22 цагт оргилдог тул "
      + "14:00-д хэдэн өрөө бэлэн болохыг үйлчлэгчийн багтаамж ба <b>цэвэрлэх эрэмбэ</b> шийднэ.</p><p><b>Эрэмбэ:</b> «ирэх зочинтой өрөө түрүүнд» — блоклосон өрөөг зочны ирэх цагийн "
      + "дарааллаар; «давхрын дарааллаар» — өрөөний дугаараар (үргэлжлүүлэн байрлах өрөөтэй холилдоно).</p><p><b>Хүлээн авах:</b> FIFO, бүртгэл 5 мин, гаралт 3 мин; "
      + "шуурхай гаралт 60 %-ийг тавцангүй гаргана. Гомдол: хүлээлт > 15 мин, өрөө бэлэн биш, алдаатай өрөө.</p>",
    steps: ["Үйлчлэгч, шалгагч, хүлээн авахын ээлж, эрэмбэ, эрт бүртгэх бодлогыг тохируулна.", "«Өдрийг тоглуулах»-аар өрөөнүүдийн өнгө ба дарааллыг харна (эсвэл «Төгсгөл рүү»).",
      "Эрэмбийг сольж «Хувилбарыг хүснэгтэд» дарж ижил өдрийг харьцуулна.", "Шалгагч ба эрт бүртгэлийн хураамжийн нөлөөг шалгана.", "Өдрийн дүгнэлтийг уншина."],
    params: [I("hk", "Өрөө үйлчлэгч", 2, 8, 3, "хүн"), { k: "insp", n: "Шалгагч (5 мин/өрөө, алдааг барина)", bool: true, v: false }, I("fdM", "Хүлээн авах: өглөөний ээлж (–14:00)", 1, 4, 2, "хүн"),
      I("fdE", "Хүлээн авах: оройн ээлж (14:00–)", 1, 4, 2, "хүн"), { k: "pri", n: "Цэвэрлэх эрэмбэ", opts: FR.PRI, v: "floor" },
      { k: "xco", n: "Шуурхай гаралт (60 % тавцангүй)", bool: true, v: true }, { k: "early", n: "Эрт бүртгэх бодлого", opts: FR.EAR, v: "std" }],
    actions: [{ k: "run", n: "Өдрийг тоглуулах", icon: "play", pri: true }, { k: "skip", n: "Төгсгөл рүү", icon: "zap" }, { k: "add", n: "Хувилбарыг хүснэгтэд", icon: "plus" },
      { k: "new", n: "Шинэ өдөр", icon: "shuffle" }],
    chart: { x: "Цаг", y: "Өрөө / зочин", type: "line", series: [{ n: "Бэлэн өрөө", c: "#16a34a" }, { n: "Бохир + цэвэрлэж буй", c: "#ef4444" }, { n: "Ирсэн зочин (хуримт.)", c: "#2563eb" }] },
    cols: ["Эрэмбэ", "Үйлчлэгч", "Шалгагч", "Хүлээн авах", "Эрт бүртгэл", "14:00 бэлэн, %", "Бүртгэл, мин", "p90, мин", "Өрөө хүлээсэн", "Гомдол", "Хөдөлмөр/өрөө, ₮"],
    view: B.stage(16, 7.2, { h: 4 }),
    reset() { seed = seed0(); key = ""; t = FR.T0; run = false; runBtn(); draw(true); },
    onParam(k) { X.step(k === "pri" ? 2 : k === "insp" || k === "early" ? 3 : 0); draw(false); },
    onAction(k) {
      if (k === "run") { if (t >= end() - 1e-6) t = FR.T0; run = !run; runBtn(); X.step(1); draw(false); }
      else if (k === "skip") { run = false; runBtn(); t = end(); X.step(1); draw(true); X.step(4); }
      else if (k === "add") { X.step(2); X.row([P.pri === "arr" ? "ирэх зочин" : "давхар", P.hk, P.insp ? "тийм" : "үгүй", `${P.fdM}/${P.fdE}`, FR.EAR.find((q) => q[0] === P.early)?.[1] || "",
        Math.round(R.at14 * 100), +R.dwM.toFixed(1), +R.dw90.toFixed(1), R.waited, R.cmp, Math.round(R.cpr)]); }
      else if (k === "new") { seed = seed0(); key = ""; t = FR.T0; run = false; runBtn(); draw(true); }
    },
    tick(dt) {
      if (run) { t = Math.min(end(), t + dt * 30); if (t >= end() - 1e-6) { run = false; runBtn(); X.step(4); X.result(verdict()); } }
      g10 += dt; if (g10 >= 0.1 && run) { g10 = 0; scene(false); }
    },
    read() {
      const o = cnt(t), wt = R.G.filter((g) => g.k === 1 && g.te <= t && (g.tRoom ?? 1e9) > t).length;
      return [["Цаг", hm(t)], ["Бэлэн / бохир өрөө", `${o.rdy} / ${o.dirty + o.cln + o.insp}`], ["14:00-д бэлэн", pct(R.at14, 0)], ["Бүртгэлийн хүлээлт: дундаж", nf(R.dwM, 1), "мин"],
        ["Бүртгэлийн хүлээлт: p90", nf(R.dw90, 1), "мин"], ["Өрөө хүлээж буй / нийт хүлээсэн", `${wt} / ${R.waited}`, "зочин"], ["Гомдол", String(R.cmp)], ["Хөдөлмөр / зарсан өрөө", money(R.cpr)]];
    },
    busy: () => run,
    snap: () => ({ seed, t: +t.toFixed(3), run }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okSeed(s.seed); if (sd) seed = sd; calc();
      t = clamp(fin(+s.t, FR.T0), FR.T0, end()); run = !!s.run && t < end() - 1e-6; runBtn(); draw(true);
    },
  };
};
M.front.model = { FR, sim: frSim, at: frAt };

/* ======================= compset — суваг ба өрсөлдөгчийн багц, 12 сар [Т] =======================
   4 буудал × 150 өрөө, сар бүр 30 шөнө (5, 6-р өдөр — амралтын шөнө). Зах зээлийн эрэлт (өрөө/шөнө, 4 буудалд): гэрээт бизнес 240·s_б (ажлын ×1.25, амралтын ×0.4),
   шууд (амралт) 140·s_а (×0.8 / ×1.6), онлайн зуучлагч 165·s_а (×0.85 / ×1.4), бүлгийн хүсэлт 175·s_г; шөнө бүр зах зээлийн шуугиан e^(0.12·z) (бүх буудалд ижил).
   Хувь — mci (+ багцаас гадуурх буудлууд: жишиг үнэ 180/220/150/230, үнэлгээ 4): бизнес [үнэ^−2, үнэлгээ^1.6]; шууд [(үнэ·(1 − 0.5·хөнгөлөлт))^−2.4, үнэлгээ^2,
   1 + 1.2·хөнгөлөлт]; зуучлагч [үнэ^−2.4, үнэлгээ^2, харагдац (шимтгэл/15)^1.5]; бүлэг [үнэ^−3, үнэлгээ^0.6] (шөнөд ≤ бүлгийн дээд хэмжээ).
   Шууд үнэ > зуучлагчийн үнэ бол шууд эрэлтийн L = min(0.8, 3·(шууд/зуучлагч − 1) − 2·хөнгөлөлт) нь
   зуучлагч руу шилжинэ (квот дүүрсэн бол алдагдана). Дүүргэх дараалал: бүлэг (эрт захиална) → бизнес → зуучлагч (≤ квот) → шууд; багтаамжаас илүүг татгалзана.
   Цэвэр ADR: бизнес ×0.97, шууд ×(1 − 0.5·хөнгөлөлт) − 4 мянга, бүлэг ×1, зуучлагч ×(1 − шимтгэл). Байдал′ = 0.95·байдал + 0.003·хөрөнгө (сая ₮);
   үнэлгээ′ = 0.85·үнэлгээ + 0.15·(2.6 + 1.8·байдал − 1.5·max(0, бүлгийн хувь − 0.3)). Зардал: 45 мянга/эзэмшсэн өрөө, тогтмол 250 сая ₮/сар + хөрөнгө оруулалт.
   MPI, ARI, RGI — бусад 3 буудлын (багцын) дундажтай харьцуулсан ×100. */
const CS = { N: 12, RM: 150, NT: 30, SB: [0.85, 0.95, 1.05, 1.05, 1.05, 0.95, 0.8, 0.85, 1.05, 1.1, 1.05, 0.85], SL: [0.55, 0.6, 0.75, 0.85, 1.05, 1.35, 1.6, 1.55, 1.05, 0.8, 0.65, 0.8],
  SG: [0.6, 0.8, 1.1, 1.2, 1.15, 0.9, 0.7, 0.8, 1.2, 1.25, 1, 0.6], SEG: ["Гэрээт бизнес", "Шууд (амралт)", "Бүлэг", "Онлайн зуучлагч"], SC: ["#2563eb", "#16a34a", "#f59e0b", "#db2777"],
  VAR: 45, FIX: 250, D0: { rb: 180, rl: 220, rg: 150, ro: 230, quota: 30, com: 18, gmax: 40, loy: 5, inv: 15 } };
const csFix = (d) => { const f = (k, a, b, s = 1) => clamp(Math.round(fin(+d?.[k], CS.D0[k]) / s) * s, a, b); const com = Math.round(fin(+d?.com, 18));
  return { rb: f("rb", 120, 260, 5), rl: f("rl", 140, 320, 5), rg: f("rg", 100, 220, 5), ro: f("ro", 140, 320, 5), quota: f("quota", 0, 80, 5), com: [15, 18, 22].includes(com) ? com : 18,
    gmax: f("gmax", 0, 80, 5), loy: f("loy", 0, 15), inv: f("inv", 0, 50, 5) }; };
const csInit = () => ({ tm: TN.map(() => ({ rt: 4, cond: 0.85, cum: 0, occ: 0.75 })) });
function csAI(w, t, i, R) {
  const q = w.tm[i], m = t % 12, k = q.occ > 0.9 ? 1.05 : q.occ < 0.6 ? 0.95 : 1, s = CS.SL[m] > 1.2 ? 1.12 : CS.SL[m] < 0.7 ? 0.92 : 1, r5 = (v) => clamp(Math.round(v / 5) * 5, 100, 320);
  const B = [null, { rb: 200, rl: 250, rg: 170, ro: 260, quota: 15, com: 15, gmax: 20, loy: 10, inv: 25 }, { rb: 170, rl: 235, rg: 150, ro: 215, quota: 70, com: 22, gmax: 30, loy: 0, inv: 15 },
    { rb: 165, rl: 200, rg: 125, ro: 215, quota: 30, com: 18, gmax: 70, loy: 5, inv: 10 }][i], nz = 1 + 0.02 * R.g();
  return { ...B, rb: r5(B.rb * k * nz), rl: r5(B.rl * k * s * nz), ro: r5(B.ro * k * s * nz), rg: r5(B.rg * k) };
}
function csStep(w, D, t, R) {
  const m = t % 12, Rn = R.fork("n", t), msg = [], acc = w.tm.map(() => ({ s: [0, 0, 0, 0], gr: [0, 0, 0, 0], net: [0, 0, 0, 0], den: [0, 0, 0, 0], lk: 0 }));
  // mci-д 5 дахь мөр — багцаас гадуурх буудлууд (жишиг үнэ, үнэлгээ 4): тэдний хувийг хаяна
  const vis = (c) => (c / 15) ** 1.5, ms = (rows, o, e) => mci([...rows, o], e).slice(0, 4), sh = [ms(D.map((d, i) => [d.rb, w.tm[i].rt]), [180, 4], [-2, 1.6]),
    ms(D.map((d, i) => [d.rl * (1 - 0.5 * d.loy / 100), w.tm[i].rt, 1 + 1.2 * d.loy / 100]), [220, 4, 1], [-2.4, 2, 1]), ms(D.map((d, i) => [d.rg, w.tm[i].rt]), [150, 4], [-3, 0.6]),
    ms(D.map((d, i) => [d.ro, w.tm[i].rt, vis(d.com)]), [230, 4, 1.3], [-2.4, 2, 1])];
  const net = (d) => [d.rb * 0.97, d.rl * (1 - 0.5 * d.loy / 100) - 4, d.rg, d.ro * (1 - d.com / 100)], gross = (d) => [d.rb, d.rl * (1 - 0.5 * d.loy / 100), d.rg, d.ro];
  for (let n = 0; n < CS.NT; n++) {
    const we = n % 7 === 5 || n % 7 === 6, z = () => Math.exp(0.12 * Rn.g()), mk = [240 * CS.SB[m] * (we ? 0.4 : 1.25) * z(), 140 * CS.SL[m] * (we ? 1.6 : 0.8) * z(), 175 * CS.SG[m] * z(),
      165 * CS.SL[m] * (we ? 1.4 : 0.85) * z()];
    D.forEach((d, i) => {
      const a = acc[i], L = d.rl > d.ro ? clamp(3 * (d.rl / d.ro - 1) - 2 * d.loy / 100, 0, 0.8) : 0, nt = net(d), gs = gross(d); let cap = CS.RM;
      const take = (s, want, lim = Infinity) => { const x = Math.min(want, lim, cap); cap -= x; a.s[s] += x; a.gr[s] += x * gs[s]; a.net[s] += x * nt[s]; a.den[s] += want - x; return x; };
      take(2, mk[2] * sh[2][i], d.gmax); take(0, mk[0] * sh[0][i]); const dir = mk[1] * sh[1][i]; a.lk += dir * L; take(3, mk[3] * sh[3][i] + dir * L, d.quota); take(1, dir * (1 - L));
    });
  }
  const out = D.map((d, i) => { const a = acc[i], q = w.tm[i], sold = a.s.reduce((x, v) => x + v, 0), avail = CS.RM * CS.NT, gr = a.gr.reduce((x, v) => x + v, 0) * 1000, nr = a.net.reduce((x, v) => x + v, 0) * 1000;
    const gop = nr - sold * CS.VAR * 1000 - CS.FIX * 1e6 - d.inv * 1e6, gsh = sold > 0 ? a.s[2] / sold : 0;
    q.cond = clamp(0.95 * q.cond + 0.003 * d.inv, 0, 1); q.rt = clamp(0.85 * q.rt + 0.15 * (2.6 + 1.8 * q.cond - 1.5 * Math.max(0, gsh - 0.3)), 1, 5); q.cum += gop; q.occ = sold / avail;
    return { occ: sold / avail, adr: sold > 0 ? gr / sold / 1000 : 0, revpar: gr / avail / 1000, nrevpar: nr / avail / 1000, nadr: sold > 0 ? nr / sold / 1000 : 0, gop, cum: q.cum, rating: q.rt,
      mix: a.s.map((v) => (sold > 0 ? v / sold : 0)), rooms: a.s.map((v) => v / CS.NT), den: a.den.map((v) => v), lk: a.lk, sold, gr, nr, com: a.gr[3] * 1000 - a.net[3] * 1000, gsh }; });
  const rel = (k, i) => { const o = out.filter((_, j) => j !== i).reduce((x, q) => x + q[k], 0) / 3; return o > 0 ? out[i][k] / o * 100 : 100; };
  out.forEach((o, i) => { o.mpi = rel("occ", i); o.ari = rel("adr", i); o.rgi = rel("revpar", i); });
  const me = out[0], d0 = D[0];
  if (d0.rl > d0.ro) msg.push(`Таны шууд үнэ зуучлагчийнхаас өндөр — ${nfi(me.lk)} өрөө-шөнийн шууд эрэлт зуучлагч руу шилжсэн`);
  if (me.den[0] + me.den[3] > 100 && me.gsh > 0.25) msg.push(`Бүлэг ${pct(me.gsh, 0)} эзэлж, ${nfi(me.den[0] + me.den[1] + me.den[3])} өндөр үнийн өрөө-шөнийг шахсан`);
  return { world: w, out, msg };
}

M.compset = (X, K, B) => {
  const G = game({ rounds: CS.N, teams: TN, init: csInit, fix: csFix, ai: csAI, step: csStep });
  const KP = [{ k: "cum", n: "Хуримтлагдсан GOP", s: "GOP", f: (v) => money(v, ""), u: "₮" }, { k: "rgi", n: "RGI (RevPAR-ын индекс)", s: "RGI", f: (v) => nf(v, 0), u: "индекс" },
    { k: "mpi", n: "MPI (дүүргэлтийн индекс)", s: "MPI", f: (v) => nf(v, 0), u: "индекс" }, { k: "ari", n: "ARI (ADR-ын индекс)", s: "ARI", f: (v) => nf(v, 0), u: "индекс" },
    { k: "nrevpar", n: "Цэвэр RevPAR", s: "Цэвэр RevPAR", f: (v) => K3(v), u: "мянга ₮" }, { k: "occ", n: "Дүүргэлт", f: (v) => pct(v), u: "%", cv: (v) => v * 100 },
    { k: "adr", n: "ADR", f: (v) => (v > 0 ? K3(v) : "—"), u: "мянга ₮" }, { k: "rating", n: "Үнэлгээ", s: "Үнэлгээ", f: (v) => nf(v, 2), u: "1–5" }];
  const RB = B.round(G, { unit: "сар", kpis: KP, lead: "cum", show: ["rgi", "nrevpar", "rating", "cum"], at: [4.1, 0, -2.5], w: 7.4, h: 3.3, y: 1.0, title: "Өрсөлдөгчийн багц",
    row: (i) => { const o = G.hist[i].out[0], d = G.hist[i].dec[0]; return [i + 1, `${d.rb}/${d.rl}/${d.rg}/${d.ro}`, d.quota, +(o.occ * 100).toFixed(1), Math.round(o.adr), Math.round(o.nrevpar),
      Math.round(o.mpi), Math.round(o.ari), Math.round(o.rgi), o.mix.map((v) => Math.round(v * 100)).join("/")]; } });
  // 3D: 4 буудал (зүүн хойно), сувгийн 4 эх (урд), хоолойгоор урсах зочид (өнгө = суваг), миний сувгийн бүтэц (баруун урд)
  K.put(K.plate(16, 7.2, "#e7e5e4"));
  const HX = [[-6.9, -2.0], [-4.9, -2.0], [-2.9, -2.0], [-0.9, -2.0]], F = facades(K, HX, { fl: 5 }), SX = [-7.1, -5.0, -2.9, -0.8], SZ = 2.4;
  HX.forEach(([x, z], i) => { const t = K.text(TN[i], { h: 0.3, size: 48, color: "#ffffff", bg: TEAM[i] }); K.put(t, x, F.top + 0.3, z + 0.75); });
  const src = K.inst(K.boxGeo(), 4); SX.forEach((x, s) => { src.set(s, x, 0.12, SZ, 1.2, 0.3, 0.6); src.color(s, CS.SC[s]);
    const t = K.text(CS.SEG[s], { h: 0.22, size: 44, color: "#ffffff", bg: CS.SC[s] }); K.put(t, x, 0.62, SZ + 0.32); });
  const pipe = K.inst(K.rodGeo(), 16, { op: 0.45 }), dot = K.inst(K.ballGeo(), 64), A = (s) => [SX[s], 0.3, SZ - 0.3], Bp = (i) => [HX[i][0] + (0.3 * (i - 1.5)) * 0.2, 0.32, HX[i][1] + 0.7];
  const bars = B.bars3d({ n: 4, w: 0.7, d: 0.6, gap: 0.45, h: 1.8, colors: CS.SC, at: [4.3, 0.12, 1.5], vals: true, fmt: (v) => nf(v, 0), lh: 0.26 });
  const lab = K.text("Таны өрөө/шөнө сувгаар", { h: 0.24, size: 44, color: "#0f172a", bg: "#ffffff" }); K.put(lab, 4.3, 2.35, 1.5);
  let fl = Array(16).fill(0), ph = 0;
  const kpiOf = () => (KP.find((q) => q.k === X.p.kpi) ? X.p.kpi : "cum"), rankMe = () => G.rank("cum").indexOf(0) + 1;
  function draw3d() {
    const o = G.out(); fl = Array(16).fill(0); const mx = o ? Math.max(1, ...o.flatMap((q) => q.rooms)) : 1;
    G.world.tm.forEach((q, i) => F.lit(i, o ? o[i].occ : 0.75));
    for (let s = 0; s < 4; s++) for (let i = 0; i < 4; i++) { const k = s * 4 + i, v = o ? o[i].rooms[s] : 0; fl[k] = v / mx; if (v < 0.5) { pipe.hide(k); continue; }
      pipe.seg(k, A(s), Bp(i), 0.02 + 0.07 * v / mx); pipe.color(k, CS.SC[s]); }
    bars.set(o ? o[0].rooms : [0, 0, 0, 0], ["Бизнес", "Шууд", "Бүлэг", "Зуучлагч"]); dots(0);
  }
  function dots(dt) { ph = (ph + dt * 0.3) % 1;
    for (let k = 0; k < 16; k++) { const s = Math.floor(k / 4), i = k % 4, a = A(s), b = Bp(i);
      for (let j = 0; j < 4; j++) { const n = k * 4 + j; if (fl[k] <= 0.01) { dot.hide(n); continue; } const f = (ph + j / 4) % 1;
        dot.set(n, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 0.02, a[2] + (b[2] - a[2]) * f, 0.09); dot.color(n, CS.SC[s]); } } }
  function ui() {
    const P = csFix(X.p), o = G.out()?.[0], L = P.rl > P.ro ? clamp(3 * (P.rl / P.ro - 1) - 2 * P.loy / 100, 0, 0.8) : 0;
    let h = `<p style="margin:0 0 4px"><b>${G.t < CS.N ? `${G.t + 1}-р сар` : "Тоглоом дууссан"}:</b> цэвэр ADR — бизнес ${esc(K3(P.rb * 0.97))}, шууд ${esc(K3(P.rl * (1 - 0.5 * P.loy / 100) - 4))},`
      + ` бүлэг ${esc(K3(P.rg))}, зуучлагч ${esc(K3(P.ro * (1 - P.com / 100)))} (шимтгэл ${P.com} %).${L > 0 ? ` <b style="color:#b91c1c">Шууд үнэ зуучлагчийнхаас өндөр —`
      + ` шууд эрэлтийн ${pct(L, 0)} зуучлагч руу шилжинэ.</b>` : ""}</p>`;
    if (o) h += tb(`${G.t}-р сарын тайлан (Та)`, [tr("Дүүргэлт · ADR · RevPAR", `${pct(o.occ)} · ${o.adr > 0 ? K3(o.adr) : "—"} · ${K3(o.revpar)}`), tr("Цэвэр ADR · цэвэр RevPAR", `${K3(o.nadr)} · ${K3(o.nrevpar)}`),
      tr("MPI · ARI · RGI", `${nf(o.mpi, 0)} · ${nf(o.ari, 0)} · ${nf(o.rgi, 0)}`), tr("Сувгийн бүтэц (бизнес/шууд/бүлэг/зуучлагч)", o.mix.map((v) => pct(v, 0)).join(" / ")),
      tr("Татгалзсан эрэлт (өрөө-шөнө)", o.den.map(nfi).join(" / ")), tr("Зуучлагчид төлсөн шимтгэл", money(o.com)), tr("GOP", money(o.gop), 1), tr("Үнэлгээ", nf(o.rating, 2))]);
    K.ui(h);
  }
  function verdict() {
    const H = G.hist, me = H.map((x) => x.out[0]), n = me.length, rk = rankMe(), ld = G.rank("cum")[0], avg = (k) => me.reduce((a, o) => a + o[k], 0) / n;
    const lk = me.reduce((a, o) => a + o.lk, 0), gsh = avg("gsh"), comS = me.reduce((a, o) => a + o.com, 0), deny = me.reduce((a, o) => a + o.den[0] + o.den[1] + o.den[3], 0); let why;
    if (lk > 500) why = `шууд үнэ зуучлагчийнхаас өндөр байсан сард нийт ${nfi(lk)} өрөө-шөнийн шууд эрэлт зуучлагч руу шилжиж, ${money(comS)} шимтгэл төлсөн — үнийн тэгш байдлыг (паритет) хадгал.`;
    else if (gsh > 0.3 && deny > 1000) why = `бүлэг дунджаар ${pct(gsh, 0)} эзэлж, оргил сард ${nfi(deny)} өрөө-шөнийн илүү үнэтэй эрэлтийг шахсан — бүлгийн шилжүүлэлтийн өртөг`
      + ` (шахагдсан зочны цэвэр ADR − бүлгийн үнэ) эерэг үед л бүлэг ав.`;
    else why = `дундаж RGI ${nf(avg("rgi"), 0)} = MPI ${nf(avg("mpi"), 0)} × ARI ${nf(avg("ari"), 0)} / 100 — дүүргэлт ба үнийн аль нь багцаас хоцорч байгааг индекс тус бүр харуулна.`;
    return `<b>12 сар дууслаа: ${rk}-р байр.</b> Хуримтлагдсан GOP ${esc(money(me[n - 1].cum))}${rk > 1 ? ` (тэргүүлэгч ${TN[ld]}: ${esc(money(G.out()[ld].cum))})` : ""}.<br>`
      + `Дундаж RGI ${nf(avg("rgi"), 0)}, цэвэр RevPAR ${esc(K3(avg("nrevpar")))}, үнэлгээ ${nf(me[n - 1].rating, 2)}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) { draw3d(); RB.sync(kpiOf()); ui(); X.result(G.done ? verdict() : null); if (now) K.settle(); }
  const P = (k, n, u, a, b, s, v) => ({ k, n, u, min: a, max: b, step: s, v });
  return {
    title: "Суваг ба өрсөлдөгчийн багц: 12 сар",
    goal: "Дөрвөн буудал 12 сар <b>гэрээт бизнес, шууд суваг, бүлэг, онлайн зуучлагч</b>-ийн үнэ, квот, шимтгэл, бүлгийн хэмжээ, үнэнч хөтөлбөрөөр өрсөлдөнө. "
      + "<b>RGI</b> ба цэвэр RevPAR-аар багцаас түрүүлж, хуримтлагдсан GOP-оор тэргүүлэхийг зорино.",
    kit: ["4 буудлын фасад — гэрэлтэй цонх = дүүргэлт", "Сувгийн 4 эх (урд): өнгө = суваг", "Хоолой — суваг бүрээс буудал бүрт ирэх өрөө/шөнө (зузаан)", "Таны сувгийн бүтэц (баганууд)",
      "Өрсөлдөгчийн багцын самбар"],
    theory: "<p><b>Багцын индекс</b> (бусад 3 буудлын дундажтай): MPI = дүүргэлт/багцынх·100, ARI = ADR/багцынх·100, <b>RGI = RevPAR/багцынх·100</b> = MPI·ARI/100.</p>"
      + "<p><b>Суваг:</b> цэвэр ADR = ADR·(1 − шимтгэл) − татах өртөг. Зуучлагчийн харагдац шимтгэлтэй хамт өснө, (шимтгэл/15)<sup>1.5</sup>. "
      + "Шууд үнэ зуучлагчийнхаас өндөр бол зочин шууд сувгаар захиалахаа больж зуучлагчаар захиална.</p>"
      + "<p><b>Бүлэг</b> эрт захиалж өрөөг түрүүлж эзэлдэг тул дүүрсэн шөнө илүү үнэтэй бизнес, шууд эрэлтийг шахна (шилжүүлэлтийн өртөг).</p>",
    steps: ["Сегмент бүрийн үнэ, зуучлагчийн квот ба шимтгэлийг тавина.", "«Үеийг явуулах» дарж сарыг тоглуулаад MPI, ARI, RGI-г уншина.",
      "Шууд үнийг зуучлагчийнхаас өндөр болгож хөрвөлтийн уналт, шимтгэлийг харна.", "Оргил сард бүлгийн дээд хэмжээг өөрчилж шахалтыг шалгана.", "«Буцаах»-аар өөр хослол туршина.",
      "12 сарыг дуусгаж дүгнэлтийг уншина."],
    params: [P("rb", "Үнэ: гэрээт бизнес", "мянга ₮", 120, 260, 5, 180), P("rl", "Үнэ: шууд суваг", "мянга ₮", 140, 320, 5, 220), P("rg", "Үнэ: бүлэг", "мянга ₮", 100, 220, 5, 150),
      P("ro", "Үнэ: онлайн зуучлагч", "мянга ₮", 140, 320, 5, 230), P("quota", "Зуучлагчид өгөх квот", "өрөө/шөнө", 0, 80, 5, 30),
      { k: "com", n: "Шимтгэлийн түвшин (харагдац)", opts: [[15, "15 %"], [18, "18 %"], [22, "22 %"]], v: 18 }, P("gmax", "Бүлгийн дээд хэмжээ", "өрөө/шөнө", 0, 80, 5, 40),
      P("loy", "Үнэнч хөтөлбөрийн хөнгөлөлт", "%", 0, 15, 1, 5), P("inv", "Шинэчлэлийн хөрөнгө", "сая ₮/сар", 0, 50, 5, 15),
      { k: "kpi", n: "Графикийн үзүүлэлт", opts: KP.map((q) => [q.k, q.n]), v: "cum" }],
    actions: RB.actions,
    chart: { x: "Сар (1–12)", y: "Хуримтлагдсан GOP, ₮", type: "both", series: TN.map((n, i) => ({ n, c: TEAM[i] })), xr: [1, CS.N] },
    cols: ["Сар", "Үнэ Б/Ш/Бүл/З", "Квот", "Дүүрг., %", "ADR, мян₮", "Цэвэр RevPAR", "MPI", "ARI", "RGI", "Суваг, %"],
    view: B.stage(16, 7.2, { h: 4.4 }),
    reset() { G.reset(seed0()); draw(true); },
    onParam(k) { if (k === "kpi") { RB.chart(kpiOf()); X.step(1); } else { X.step(k === "rl" || k === "ro" ? 2 : k === "gmax" ? 3 : 0); ui(); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(csFix(X.p))[0]; X.step(0); X.step(1); if (G.done) X.step(5);
        draw(false); X.note(`${G.t}-р сар: дүүргэлт ${pct(o.occ)}, RGI ${nf(o.rgi, 0)}, GOP ${money(o.gop)}, байр ${rankMe()}/4`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах сар алга"); return; } X.step(4); draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    tick(dt) { dots(Math.min(dt, 0.1)); },
    read() {
      const q = G.world.tm[0], o = G.out()?.[0];
      return [["Сар", `${G.t} / ${CS.N}`], ["Хуримтлагдсан GOP", money(q.cum)], ["RGI", o ? nf(o.rgi, 0) : "—"], ["MPI · ARI", o ? `${nf(o.mpi, 0)} · ${nf(o.ari, 0)}` : "—"],
        ["Цэвэр RevPAR", o ? K3(o.nrevpar) : "—"], ["Үнэлгээ", nf(q.rt, 2)], ["Байр", G.t ? `${rankMe()} / 4` : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else RB.chart(kpiOf()); },
  };
};
M.compset.model = { CS, fix: csFix, init: csInit, ai: csAI, step: csStep };

/* ======================= yield — үнийн ангиллын хамгаалалт [О/С] =======================
   100 өрөө, 3 анги: 240 / 170 / 120 мянга ₮. Эрэлт D_k = max(0, round(N(μ_k, σ_k))), μ = 22 / 38 / 62, σ = 8 / 11 / 15; захиалах хоног (ирэхээс өмнө, дараалсан цонх — онолын таамаглал) — 1-р анги U(0, 7),
   2-р U(7, 16), 3-р (хямд) U(16, 30). Шөнө бүрийн хүсэлтийг hash(seed, шөнө, анги, j)-ээс үүсгэж нэг удаа эрэмбэлнэ (арга бүрд ижил — CRN).
   Үүрлэсэн хяналт: k-р ангийн хүсэлтийг үлдсэн өрөө > дээд ангиудын хамгаалалт (2-р: y₁, 3-р: y₂) бол авна. Цуцлалт c: захиалга c магадлалаар захиалсан ба ирэх өдрийн
   хооронд цуцлагдаж өрөө буцна. Таамаг μ̂_k = μ_k·(1 + алдаа·ε_k)·(1 − c), ε ~ N(0, 1) (seed-ээр). Литтлвуд: y₁ = μ̂₁ + σ₁·Φ⁻¹(1 − p₂/p₁), y₂ = y₁ + μ̂₂ + σ₂·Φ⁻¹(1 − p₃/p₂);
   EMSR-b: y₂ = μ̂₁₂ + σ₁₂·Φ⁻¹(1 − p₃/p̄), p̄ = (p₁μ̂₁ + p₂μ̂₂)/μ̂₁₂. Дээд хязгаар = цуцлаагүй хүсэлтийг үнээр нь шунахайгаар дүүргэсэн орлого (эргэн харах). */
const YD = { C: 100, P: [240, 170, 120], MU: [22, 38, 62], SG: [8, 11, 15], WIN: [[0, 7], [7, 16], [16, 30]], NN: 300, CC: ["#7c3aed", "#2563eb", "#22c55e"],
  CN: ["1-р анги (240)", "2-р анги (170)", "3-р анги (120)"], MT: [["fcfs", "Түрүүлж ирсэнд"], ["lw", "Литтлвуд"], ["emsr", "EMSR-b"], ["man", "Гар (y₁, y₂)"]] };
// шөнө бүрийн хүсэлт: [хоног (буурах), анги, цуцлах хоног | −1]; E.ev — захиалга ба цуцлалтын үйл явдал хоног буурах эрэмбээр (нэг удаа эрэмбэлнэ)
function ydNights(seed, c) {
  const U = (...g) => (hash(seed, ...g) + 0.5) / 4294967296, N = [];
  for (let n = 0; n < YD.NN; n++) { const E = [];
    for (let k = 0; k < 3; k++) { const D = Math.max(0, Math.round(YD.MU[k] + YD.SG[k] * st.PhiInv(U("d", n, k)))), [a, b] = YD.WIN[k];
      for (let j = 0; j < D; j++) { const d = a + (b - a) * U("t", n, k, j); E.push([d, k, U("c", n, k, j) < c ? d * U("cd", n, k, j) : -1]); } }
    E.sort((x, y) => y[0] - x[0] || x[1] - y[1]); const ev = []; E.forEach((e, j) => { ev.push([e[0], 0, j]); if (e[2] >= 0) ev.push([e[2], 1, j]); });
    ev.sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2]); E.ev = ev; N.push(E); }
  return N;
}
// цэвэр (цуцлалтын дараах) эрэлтээр: μ̂·(1 − c), σ·(1 − c)
const ydProt = (m, err, seed, y1m, y2m, c = 0) => {
  if (m === "fcfs") return [0, 0]; if (m === "man") return [y1m, Math.max(y1m, y2m)];
  const mu = YD.MU.map((v, k) => (1 - c) * Math.max(0.3 * v, v * (1 + err * st.PhiInv((hash(seed, "fc", k) + 0.5) / 4294967296)))), [p1, p2, p3] = YD.P, S = YD.SG.map((v) => v * (1 - c));
  const y1 = clamp(Math.round(mu[0] + S[0] * st.PhiInv(1 - p2 / p1)), 0, YD.C);
  if (m === "lw") return [y1, clamp(Math.round(y1 + Math.max(0, mu[1] + S[1] * st.PhiInv(1 - p3 / p2))), y1, YD.C)];
  const m12 = mu[0] + mu[1], pb = (p1 * mu[0] + p2 * mu[1]) / m12; return [y1, clamp(Math.round(m12 + Math.hypot(S[0], S[1]) * st.PhiInv(1 - p3 / pb)), y1, YD.C)];
};
// нэг шөнийг тоглуулна: тайлбар (curve) хүсвэл хоног бүрийн хуримтлагдсан захиалга, өрөөний дараалал
function ydNight(E, y1, y2, rec) {
  const pr = [0, y1, y2], held = [], cx = []; let rev = 0, rej1 = 0; const sold = [0, 0, 0];
  const ok = new Uint8Array(E.length); let b = 0;
  for (const [d, ty, j] of E.ev) { const k = E[j][1];
    if (ty === 0) { if (YD.C - b > pr[k]) { ok[j] = 1; b++; sold[k]++; if (rec) held.push(j); } else if (k === 0) rej1++; }
    else if (ok[j]) { ok[j] = 2; b--; sold[k]--; if (rec) held.splice(held.indexOf(j), 1); }
    if (rec) cx.push([d, sold.slice(), held.map((q) => E[q][1])]); }
  sold.forEach((v, k) => { rev += v * YD.P[k]; });
  return { rev, sold, rej1, empty: YD.C - b, cx };
}
const ydBound = (E) => { const n = [0, 0, 0]; E.forEach((e) => { if (e[2] < 0) n[e[1]]++; }); let cap = YD.C, r = 0; for (let k = 0; k < 3; k++) { const x = Math.min(cap, n[k]); r += x * YD.P[k]; cap -= x; } return r; };
function ydEval(N, y1, y2) { let rev = 0, rej = 0, emp = 0; for (const E of N) { const o = ydNight(E, y1, y2, false); rev += o.rev; rej += o.rej1; emp += o.empty; } const n = N.length;
  return { rev: rev / n, rej: rej / n, emp: emp / n }; }

M.yield = (X, K, B) => {
  const P = X.p, Y0 = 0.12; let seed = 1, N = null, nk = "", R = null, rk = "", t = 0, run = false, g10 = 0;
  function calc() {
    const k1 = JSON.stringify([seed, P.cx]); if (k1 !== nk) { nk = k1; N = ydNights(seed, P.cx / 100); rk = ""; }
    const pt = ydProt(P.m, P.err / 100, seed, P.y1, P.y2, P.cx / 100), k2 = JSON.stringify([nk, pt]); if (k2 === rk) return; rk = k2;
    const cur = ydEval(N, pt[0], pt[1]), fc = ydEval(N, 0, 0), em = ydProt("emsr", P.err / 100, seed, 0, 0, P.cx / 100), bd = N.reduce((a, E) => a + ydBound(E), 0) / N.length;
    const curve = []; for (let y = 0; y <= 60; y += 2) curve.push([y, ydEval(N, y, Math.max(y, pt[1])).rev]);
    const at = (y) => ydEval(N, clamp(y, 0, YD.C), Math.max(clamp(y, 0, YD.C), pt[1])).rev, flat = [at(pt[0] - 5), at(pt[0] + 5)];
    R = { pt, cur, fc, em, bd, curve, flat, one: ydNight(N[0], pt[0], pt[1], true) };
  }
  // 3D: 10×10 өрөөний хавтан — ангиллын өнгө; хамгаалалт: хүрээ (шар — y₂, улаан — y₁)
  K.put(K.plate(16, 7.2, "#e7e5e4")); K.put(K.plate(6.9, 6.6, "#f8fafc"), -3.4, Y0, 0.15);
  const TX = (i) => -6.2 + (i % 10) * 0.62, TZ = (i) => -2.65 + Math.floor(i / 10) * 0.62, fr = K.inst(K.boxGeo(), YD.C), tile = K.inst(K.boxGeo(), YD.C);
  YD.CN.forEach((s, k) => { const tx = K.text(s, { h: 0.26, size: 48, color: "#ffffff", bg: YD.CC[k] }); K.put(tx, 1.2 + k * 2.15, 0.35, 3.0); });
  const brd = K.board({ w: 6.4, h: 3.0, at: [4.4, 0, -2.2], y: 0.9, px: 1100, title: "Захиалгын самбар", draw: (c, W, H) => board(c, W, H) });
  const cur = () => { const cx = R.one.cx; let s = [0, 0, 0], h = []; for (const q of cx) { if (q[0] < 30 - t - 1e-9) break; s = q[1]; h = q[2]; } return { s, h }; };
  function board(c, W, H) {
    if (!R) return; const o = cur(), [y1, y2] = R.pt, tot = o.s[0] + o.s[1] + o.s[2];
    KIT.tx(c, `Ирэхээс ${nf(Math.max(0, 30 - t), 0)} хоногийн өмнө · захиалсан ${tot}/100`, 24, 48, { s: 36, w: 800, c: "#1e3a8a", max: W - 48 });
    YD.CN.forEach((n, k) => { const y = 108 + k * 62; c.fillStyle = YD.CC[k]; c.fillRect(24, y - 30, 26, 26); KIT.tx(c, `${n}: ${o.s[k]} өрөө`, 64, y - 8, { s: 30, c: "#0f172a", max: W * 0.55 }); });
    KIT.tx(c, `Хамгаалалт: y₁ = ${y1} (1-р ангид), y₂ = ${y2} (1 + 2-т)`, 24, 300, { s: 28, c: "#334155", max: W - 48 });
    KIT.tx(c, `2-р анги нээлттэй: ${100 - tot > y1 ? "тийм" : "хаалттай"} · 3-р анги: ${100 - tot > y2 ? "тийм" : "хаалттай"}`, 24, 350, { s: 28, c: "#334155", max: W - 48 });
    KIT.tx(c, "сургалтын зохиомол өгөгдөл", W - 20, H - 16, { s: 18, c: "#94a3b8", a: "right" });
  }
  function scene() {
    const o = cur(), [y1, y2] = R.pt;
    for (let i = 0; i < YD.C; i++) { const x = TX(i), z = TZ(i), pz = i >= YD.C - y1 ? "#dc2626" : i >= YD.C - y2 ? "#f59e0b" : "#cbd5e1";
      fr.set(i, x, Y0 + 0.12, z, 0.58, 0.05, 0.58); fr.color(i, pz); const k = o.h[i]; tile.set(i, x, Y0 + 0.17, z, 0.46, k == null ? 0.04 : 0.22, 0.46); tile.color(i, k == null ? "#ffffff" : YD.CC[k]); }
    brd.dirty();
  }
  function chart() {
    if (P.ch === "ry") { X.chartCfg({ x: "y₁ (1-р ангид хамгаалах өрөө)", y: "Дундаж орлого, сая ₮/шөнө", type: "line", xr: [0, 60], series: [{ n: "Орлого (300 шөнө)", c: "#7c3aed" },
      { n: "Одоогийн y₁", c: "#dc2626" }] }); X.plotSet(0, R.curve.map(([y, v]) => [y, +(v / 1000).toFixed(3)])); const v = R.cur.rev / 1000; X.plotSet(1, [[R.pt[0], +v.toFixed(3)]]); return; }
    X.chartCfg({ x: "Ирэх хүртэл хоног", y: "Хуримтлагдсан захиалга, өрөө", type: "line", xr: [-30, 0], series: YD.CN.map((n, k) => ({ n, c: YD.CC[k] })) });
    for (let k = 0; k < 3; k++) { const pts = [[-30, 0]]; R.one.cx.forEach((q) => pts.push([+(-q[0]).toFixed(2), q[1][k]])); X.plotSet(k, thin(pts, 110)); }
  }
  function ui() {
    const [y1, y2] = R.pt, d = (v) => sgn((v / R.cur.rev - 1) * 100, 1) + " %";
    K.ui(tb(`300 шөнийн дундаж (${YD.MT.find((q) => q[0] === P.m)?.[1] || ""}: y₁ = ${y1}, y₂ = ${y2})`, [tr("Орлого / шөнө", K3(R.cur.rev)), tr("Түрүүлж ирсэнд зарахаас", pct(R.cur.rev / R.fc.rev - 1)),
      tr("Эргэн харах дээд хязгаарын", pct(R.cur.rev / R.bd)), tr("Татгалзсан 1-р ангийн хүсэлт", nf(R.cur.rej, 1)), tr("Хоосон өрөө", nf(R.cur.emp, 1)),
      tr("y₁ − 5 / y₁ + 5 бол орлого", `${d(R.flat[0])} / ${d(R.flat[1])}`)]) + `<p style="margin:4px 0 0;font-size:12px">EMSR-b (таамгаар): y₁ = ${R.em[0]}, y₂ = ${R.em[1]}.`
      + `${P.m === "man" && P.y2 < P.y1 ? " y₂ < y₁ тул y₂ = y₁ гэж тооцов." : ""}</p>`);
  }
  function verdict() {
    const best = R.curve.reduce((a, q) => (q[1] > a[1] ? q : a)), g = R.cur.rev / R.fc.rev - 1; let why;
    if (g <= 0.002 && P.m !== "fcfs") why = `хамгаалалт ${R.pt[0]}/${R.pt[1]} нь эрэлтээс хэт их эсвэл бага байна — таамгийн алдаа ${P.err} % үед μ̂ хазайж, хамгаалалт буруу тавигдана.`;
    else if (P.m === "fcfs") why = `түрүүлж ирсэнд зарахад хямд анги (30–10 хоногийн өмнө) өрөөг эрт дүүргэж, хожуу ирэх 1-р ангийн ${nf(R.cur.rej, 1)} хүсэлтийг татгалзана — EMSR-b үүнийг хамгаална.`;
    else why = `орлого–y₁ муруйн орой хавтгай: y₁ ±5 өөрчлөхөд ${sgn((R.flat[0] / R.cur.rev - 1) * 100, 1)} / ${sgn((R.flat[1] / R.cur.rev - 1) * 100, 1)} % л өөрчлөгдөнө`
      + ` (муруйн оргил y₁ ≈ ${best[0]}) — ахиу өрөөний хүлээгдэх үнэ цэнэ p₁·P(D₁ > y) ≈ p₂ орчимд удаан өөрчлөгддөг.`;
    return `<b>Нэг шөнийн захиалга дууслаа.</b> 300 шөнийн дундаж орлого ${esc(K3(R.cur.rev))}, түрүүлж ирсэнд зарахаас ${pct(g)}, дээд хязгаарын ${pct(R.cur.rev / R.bd)}.<br>`
      + `Энэ шөнө: ${R.one.sold.join(" / ")} өрөө (анги 1/2/3), хоосон ${R.one.empty}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) { calc(); scene(); chart(); ui(); X.result(t >= 30 - 1e-6 ? verdict() : null); if (now) K.settle(); }
  const runBtn = () => X.act("run", { n: run ? "Түр зогсоох" : "Шөнийн захиалгыг тоглуулах", on: run, icon: run ? "pause" : "play" });
  return {
    title: "Үнийн ангиллын хамгаалалт (EMSR-b)",
    goal: "100 өрөөг 30 хоногийн захиалгын хугацаанд гурван үнийн ангиллаар зарж, <b>хожуу ирэх өндөр үнийн эрэлтэд хэдэн өрөө хамгаалах</b>-ыг Литтлвуд, EMSR-b, "
      + "гар аргаар тогтоож 300 шөнийн дундаж орлогыг түрүүлж ирсэнд зарахтай харьцуулна.",
    kit: ["10×10 өрөөний хавтан — захиалгын ангиллын өнгө", "Хүрээ: шар — y₂ (1 + 2-р ангид), улаан — y₁ (1-р ангид) хамгаалсан", "Захиалгын самбар", "Ангиллын тэмдэглэгээ"],
    theory: "<p><b>Литтлвудын дүрэм:</b> 1-р ангид y өрөө хамгаалах нь P(D₁ > y) ≥ p₂/p₁ үед ашигтай → y₁ = μ₁ + σ₁·Φ<sup>−1</sup>(1 − p₂/p₁).</p>"
      + "<p><b>EMSR-b:</b> дээд ангиудын эрэлтийг нийлүүлж (μ₁₂ = μ₁ + μ₂, σ₁₂ = √(σ₁² + σ₂²)), жигнэсэн үнэ p̄ = (p₁μ₁ + p₂μ₂)/μ₁₂ → "
      + "y₂ = μ₁₂ + σ₁₂·Φ<sup>−1</sup>(1 − p₃/p̄). Үүрлэсэн хяналт: k-р ангийг үлдсэн өрөө > дээд ангиудын хамгаалалт үед зарна; y₂ ≥ y₁.</p>"
      + "<p>Орлого–y муруйн орой хавтгай: оновчтой цэгийн ойролцоо хэдэн өрөөний алдаа бараг нөлөөлдөггүй, харин FCFS (y = 0) ба хэт их хамгаалалт хоёулаа алдагдалтай.</p>",
    steps: ["Аргаа сонгоод хамгаалалт (y₁, y₂) ба 300 шөнийн дундаж орлогыг уншина.", "«Шөнийн захиалгыг тоглуулах»-аар хямд анги эрт, үнэтэй анги хожуу ирэхийг харна.",
      "Графикийг «орлого–y₁ муруй» болгож оройн хавтгайг харна.", "«Эвристик»-ээр EMSR-b утгыг гар горимд тавиад ±5-аар туршина.", "Таамгийн алдаа, цуцлалтыг өсгөж аргуудыг дахин харьцуулна."],
    params: [{ k: "m", n: "Арга", opts: YD.MT, v: "emsr" }, { k: "y1", n: "y₁ — 1-р ангид хамгаалах (гар)", min: 0, max: 60, step: 1, v: 15, u: "өрөө" },
      { k: "y2", n: "y₂ — 1 + 2-р ангид хамгаалах (гар)", min: 0, max: 100, step: 1, v: 50, u: "өрөө" }, { k: "err", n: "Таамгийн алдаа", min: 0, max: 40, step: 5, v: 10, u: "%" },
      { k: "cx", n: "Цуцлалт", min: 0, max: 15, step: 1, v: 5, u: "%" }, { k: "ch", n: "График", opts: [["curve", "Хуримтлагдсан захиалга (энэ шөнө)"], ["ry", "Орлого–y₁ муруй (300 шөнө)"]], v: "curve" }],
    actions: [{ k: "run", n: "Шөнийн захиалгыг тоглуулах", icon: "play", pri: true }, { k: "auto", n: "Эвристик (EMSR-b → гар)", icon: "zap" }, { k: "new", n: "Шинэ эрэлт", icon: "shuffle" }],
    chart: { x: "Ирэх хүртэл хоног", y: "Хуримтлагдсан захиалга, өрөө", type: "line", series: YD.CN.map((n, k) => ({ n, c: YD.CC[k] })) },
    cols: ["Арга", "y₁", "y₂", "Алдаа, %", "Цуцлалт, %", "Орлого, мян₮/шөнө", "FCFS-ээс, %", "Дээд хяз., %", "1-р анги татг.", "Хоосон"],
    view: B.stage(16, 7.2, { h: 4.2 }),
    reset() { seed = seed0(); nk = ""; t = 0; run = false; runBtn(); draw(true); },
    onParam(k) { X.step(k === "m" ? 0 : k === "ch" ? 2 : k === "err" || k === "cx" ? 4 : 3); draw(false); },
    onAction(k) {
      if (k === "run") { if (t >= 30 - 1e-6) t = 0; run = !run; runBtn(); X.step(1); draw(false); }
      else if (k === "auto") { const em = ydProt("emsr", P.err / 100, seed, 0, 0, P.cx / 100); X.setParam("m", "man"); X.setParam("y1", clamp(em[0], 0, 60)); X.setParam("y2", clamp(em[1], 0, 100)); X.step(3);
        draw(false); X.row([YD.MT.find((q) => q[0] === P.m)?.[1] || "", R.pt[0], R.pt[1], P.err, P.cx, Math.round(R.cur.rev), +((R.cur.rev / R.fc.rev - 1) * 100).toFixed(1),
          +((R.cur.rev / R.bd) * 100).toFixed(1), +R.cur.rej.toFixed(1), +R.cur.emp.toFixed(1)]); X.note(`Гар горимд EMSR-b-ийн y₁ = ${P.y1}, y₂ = ${P.y2}-ийг тавилаа`); }
      else if (k === "new") { seed = seed0(); nk = ""; t = 0; run = false; runBtn(); draw(true); }
    },
    tick(dt) {
      if (run) { t = Math.min(30, t + dt * 3); if (t >= 30 - 1e-6) { run = false; runBtn(); X.step(1); X.result(verdict()); } }
      g10 += dt; if (g10 >= 0.1 && run) { g10 = 0; scene(); }
    },
    read() {
      return [["Арга (y₁ / y₂)", `${YD.MT.find((q) => q[0] === P.m)?.[1] || ""} (${R.pt[0]} / ${R.pt[1]})`], ["Дундаж орлого / шөнө", K3(R.cur.rev)], ["Түрүүлж ирсэнд зарахаас", pct(R.cur.rev / R.fc.rev - 1)],
        ["Дээд хязгаарын", pct(R.cur.rev / R.bd)], ["Татгалзсан 1-р анги", nf(R.cur.rej, 1), "хүсэлт/шөнө"], ["Хоосон өрөө", nf(R.cur.emp, 1), "өрөө/шөнө"], ["Захиалгын хоног", `${nf(t, 1)} / 30`]];
    },
    busy: () => run,
    snap: () => ({ seed, t: +t.toFixed(3), run }),
    load(s) { if (!s || typeof s !== "object") return; const sd = okSeed(s.seed); if (sd) seed = sd; t = clamp(fin(+s.t), 0, 30); run = !!s.run && t < 30 - 1e-6; runBtn(); draw(true); },
  };
};
M.yield.model = { YD, nights: ydNights, prot: ydProt, night: ydNight, evalN: ydEval, bound: ydBound };

/* ======================= overbook — хэтрүүлэн захиалах [О/С] =======================
   Багтаамж C = 100, үнэ P = 180 мянга ₮ (Cu — хоосон өрөөний алдагдал), шилжүүлэх зардал Co. Хязгаар B хүртэл захиалга авна (эрэлт хангалттай); захиалга бүр q магадлалаар ирэхгүй
   (hash(seed, шөнө, i) — B, q өөрчлөгдөхөд ижил урсгал). Бүлэг (сонголт): хэмжээ g, үнэ p_g, хамтдаа ирнэ эсвэл ирэхгүй (q); B-д багтана, илүүдэлд эхлээд хувь хүнийг шилжүүлнэ.
   Шөнийн цэвэр орлого = P·байрласан хувь хүн + p_g·g·[ирсэн] − Co·шилжүүлсэн. Хүлээгдэх утгыг биномын pmf-ээр яг, 365 шөнийн Монте-Карлогоор шалгана.
   Томьёо: хамгийн бага x: P(ирэхгүй ≤ x) ≥ Cu/(Cu + Co), ирэхгүй ~ Bin(100 + x, q) → B* = 100 + x.
   Шийдвэрийн горим: оргил шөнийн 20 хүсэлт (seed-ээс). Хүсэлт хүлээн авбал B-ийн доторх хувь хүний захиалгыг шахна. Утга = E[цэвэр | хүсэлттэй] − E[цэвэр | хүсэлтгүй]
   (шилжүүлсэн хувь хүн P + Co алдана) + бусад шөнийн орлого (тэр шөнүүд дүүрээгүй). Бүлгийн шилжүүлэлт = бүлгийн орлого − шахагдсан зочдын хүлээгдэх орлого. */
const OB = { C: 100, P: 180, NN: 365, SEG: ["Бизнес", "Амралт", "Зуучлагч (−18 %)", "Бүлэг"], SC: ["#2563eb", "#16a34a", "#db2777", "#f59e0b"], Q: [0.08, 0.12, 0.15, 0.1] };
function obReq(seed) {
  const R = rx(hash(seed, "rq"));
  return Array.from({ length: 20 }, () => { const s = R.wpick([0.35, 0.3, 0.2, 0.15]), n = s === 0 ? 1 : s === 1 ? R.pick([1, 2]) : s === 2 ? 1 : R.int(6, 15);
    const pr = s === 0 ? R.int(19, 25) * 10 : s === 1 ? R.int(14, 19) * 10 : s === 2 ? R.int(15, 21) * 10 : R.int(11, 15) * 10;
    return { s, n, pr, net: s === 2 ? Math.round(pr * 0.82) : pr, nt: s === 0 ? R.int(1, 3) : s === 1 ? R.int(2, 5) : s === 2 ? R.int(1, 3) : R.int(2, 4), q: OB.Q[s] }; });
}
// ирсэн зочдын тархалт: хувь хүн Bin(n, 1 − q) ⊛ хүсэлт бүр (бүхэлдээ ирнэ / ирэхгүй)
function obDist(n, q, extra) {
  let f = new Float64Array(n + 1); f[0] = 1; for (let i = 0; i < n; i++) { for (let s = i + 1; s >= 1; s--) f[s] = f[s] * q + f[s - 1] * (1 - q); f[0] *= q; }
  for (const [sz, qq] of extra) { const g = new Float64Array(f.length + sz); f.forEach((v, s) => { g[s] += v * qq; g[s + sz] += v * (1 - qq); }); f = g; }
  return f;
}
// хүлээгдэх цэвэр орлого (мянга ₮): хувь хүн + хүсэлтүүд (rq: [{n, net, q}]); илүүдэлд хувь хүн P + Co алдана
function obExp(B, q, co, rq = []) {
  const used = rq.reduce((a, r) => a + r.n, 0), n = Math.max(0, B - used), f = obDist(n, q, rq.map((r) => [r.n, r.q])); let over = 0;
  f.forEach((v, s) => { if (s > OB.C) over += v * (s - OB.C); });
  return OB.P * (1 - q) * n + rq.reduce((a, r) => a + r.net * r.n * (1 - r.q), 0) - (OB.P + co) * over;
}
const obStar = (q, co) => { const cr = OB.P / (OB.P + co); for (let x = 0; x <= 60; x++) if (st.binomCdf(x, OB.C + x, q) >= cr) return OB.C + x; return OB.C + 60; };
const obU = (() => { let k = 0, U = null; return (seed) => { if (k !== seed) { k = seed; U = new Float64Array(OB.NN * 131);
  for (let n = 0; n < OB.NN; n++) { for (let i = 0; i < 130; i++) U[n * 131 + i] = (hash(seed, "s", n, i) + 0.5) / 4294967296; U[n * 131 + 130] = (hash(seed, "g", n) + 0.5) / 4294967296; } } return U; }; })();
function obMC(seed, B, q, co, G) {
  let net = 0, wk = 0, em = 0; const nights = [], U = obU(seed);
  for (let n = 0; n < OB.NN; n++) { const ng = G ? G.n : 0, ni = Math.max(0, B - ng), o = n * 131; let si = 0; for (let i = 0; i < ni; i++) if (U[o + i] >= q) si++;
    const g = G && U[o + 130] >= q ? ng : 0, S = si + g, w = Math.max(0, S - OB.C); net += OB.P * (si - w) + (G ? G.p : 0) * g - co * w; wk += w; em += Math.max(0, OB.C - S);
    nights.push([si, g, w]); }
  return { net: net / OB.NN, wk: wk / OB.NN, em: em / OB.NN, nights };
}

M.overbook = (X, K, B3) => {
  const B = B3, P = X.p, Y0 = 0.12; let seed = 1, RQ = obReq(1), dec = [], t = 0, run = false, R = null, key = "", last = null;
  const grp = () => (P.grp ? { n: P.gsz, p: P.gp } : null);
  function calc() {
    const k = JSON.stringify([seed, P.B, P.q, P.co, P.grp, P.gsz, P.gp]); if (k === key) return; key = k; const q = P.q / 100, G = grp(), rqG = G ? [{ n: G.n, net: G.p, q }] : [];
    const curve = [], mc = []; for (let b = 100; b <= 130; b++) { curve.push([b, obExp(b, q, P.co, rqG)]); }
    for (let b = 100; b <= 130; b += 2) mc.push([b, obMC(seed, b, q, P.co, G).net]);
    const cur = obMC(seed, P.B, q, P.co, G), star = obStar(q, P.co), bestMC = mc.reduce((a, v) => (v[1] > a[1] ? v : a));
    R = { curve, mc, cur, star, bestMC, ex: obExp(P.B, q, P.co, rqG), exStar: obExp(star, q, P.co, rqG) };
  }
  // шийдвэрийн горим: дарааллын дагуу хүлээн авсан хүсэлтүүд → дараагийн хүсэлтийн утга
  const val = (acc, r) => { const q = P.q / 100, A = acc.map((i) => RQ[i]), base = obExp(P.B, q, P.co, A), w = obExp(P.B, q, P.co, [...A, r]);
    return { d: w - base + r.net * r.n * (r.nt - 1) * (1 - r.q), rev: r.net * r.n * (1 - r.q),
      disp: OB.P * (1 - q) * Math.min(r.n, Math.max(0, P.B - A.reduce((a, x) => a + x.n, 0))), ext: r.net * r.n * (r.nt - 1) * (1 - r.q) }; };
  let sk = "", sv = null;
  function score() { const k = JSON.stringify([seed, dec, P.B, P.q, P.co]); if (k === sk) return sv; let my = 0, opt = 0; const am = [], ao = [];
    dec.forEach((d, i) => { const r = RQ[i], vm = val(am, r), vo = val(ao, r); if (d) { my += vm.d; am.push(i); } if (vo.d > 0) { opt += vo.d; ao.push(i); } }); sk = k; sv = { my, opt, n: am.length }; return sv; }
  // 3D: 10×10 өрөө (хувь хүн — цэнхэр, бүлэг — шар, хоосон — цагаан), хүлээн авах тавцан, шилжүүлсэн зочид (улаан)
  K.put(K.plate(16, 7.2, "#e7e5e4"));
  const TX = (i) => -7.1 + (i % 10) * 0.6, TZ = (i) => -2.7 + Math.floor(i / 10) * 0.55, tile = K.inst(K.boxGeo(), OB.C), ppl = B.crowd(30, { palette: ["#ef4444"] });
  const ctr = K.put(B.counter({ w: 2.4, slots: 3 }), 1.6, Y0, -0.4), CX = 1.6, CZ = -0.4;
  K.put(B.zone(5.8, 5.4, "#dbeafe", "Өрөөнүүд"), -4.4, Y0, -0.1);
  const brd = K.board({ w: 5.6, h: 2.4, at: [5.1, 0, -2.5], y: 1.1, px: 1000, title: "Хүлээн авахын самбар", draw: (c, W, H) => board(c, W, H) });
  const night = () => clamp(Math.floor(t), 0, OB.NN - 1);
  function board(c, W, H) {
    if (!R) return; const [si, g, w] = R.cur.nights[night()], sc = score();
    KIT.tx(c, `${night() + 1}-р шөнө · захиалга ${P.B} · ирсэн ${si + g}`, 24, 50, { s: 38, w: 800, c: "#1e3a8a", max: W - 48 });
    KIT.tx(c, `Байрласан ${Math.min(OB.C, si + g)} · хоосон ${Math.max(0, OB.C - si - g)} · шилжүүлсэн ${w}`, 24, 112, { s: 32, c: w ? "#b91c1c" : "#334155", max: W - 48 });
    KIT.tx(c, `365 шөнийн дундаж: ${money(R.cur.net * 1000)} · шилжүүлсэн ${nf(R.cur.wk, 2)}/шөнө`, 24, 172, { s: 28, c: "#334155", max: W - 48 });
    KIT.tx(c, `Хүсэлт ${dec.length}/20 · таны нэмсэн утга ${money(sc.my * 1000)}`, 24, 226, { s: 28, c: "#334155", max: W - 48 });
    KIT.tx(c, "сургалтын зохиомол өгөгдөл", W - 20, H - 16, { s: 18, c: "#94a3b8", a: "right" });
  }
  function scene(now) {
    const [si, g, w] = R.cur.nights[night()], occ = Math.min(OB.C, si + g), gi = Math.min(g, OB.C);
    for (let i = 0; i < OB.C; i++) { tile.set(i, TX(i), Y0 + 0.02, TZ(i), 0.5, i < occ ? 0.3 : 0.06, 0.45); tile.color(i, i < gi ? "#f59e0b" : i < occ ? "#2563eb" : "#ffffff"); }
    for (let i = 0; i < 30; i++) { if (i < w) ppl.set(i, CX - 1.1 + (i % 6) * 0.45, CZ + 1.1 + Math.floor(i / 6) * 0.45, Math.PI); else ppl.hide(i); }
    brd.dirty(); if (now) ppl.settle();
  }
  function chart() {
    X.chartCfg({ x: "Захиалгын хязгаар B", y: "Хүлээгдэх цэвэр орлого, сая ₮/шөнө", type: "line", xr: [100, 130], series: [{ n: "Яг (бином)", c: "#2563eb" },
      { n: "365 шөнийн симуляц", c: "#f97316" }, { n: "Таны B", c: "#dc2626" }, { n: "Томьёоны B*", c: "#16a34a" }] });
    X.plotSet(0, R.curve.map(([b, v]) => [b, +(v / 1000).toFixed(4)])); X.plotSet(1, R.mc.map(([b, v]) => [b, +(v / 1000).toFixed(4)]));
    X.plotSet(2, [[P.B, +(R.ex / 1000).toFixed(4)]]); X.plotSet(3, [[R.star, +(R.exStar / 1000).toFixed(4)]]);
  }
  const rqTxt = (r) => `${OB.SEG[r.s]}: ${r.n} өрөө × ${r.nt} шөнө, ${K3(r.pr)}${r.s === 2 ? ` (цэвэр ${K3(r.net)})` : ""}, ирэхгүй ${pct(r.q, 0)}${r.s === 3 ? " — хамтдаа" : ""}`;
  function ui() {
    const sc = score(), i = dec.length; let h = tb(`B = ${P.B}: хүлээгдэх ${esc(money(R.ex * 1000))}/шөнө`, [tr("Томьёоны B* (Cu/(Cu + Co) = " + nf(OB.P / (OB.P + P.co), 3) + ")", String(R.star)),
      tr("Симуляцийн шилдэг B (365 шөнө, 2-ын алхам)", `${R.bestMC[0]} (${money(R.bestMC[1] * 1000)})`), tr("B*-ийн симуляцийн шилдгээс зөрүү", pct(R.exStar / R.bestMC[1] - 1, 2)),
      tr("Шилжүүлсэн зочин / хоосон өрөө (шөнөд)", `${nf(R.cur.wk, 2)} / ${nf(R.cur.em, 1)}`)]);
    h += `<p style="margin:6px 0 2px"><b>Оргил шөнийн хүсэлт ${Math.min(i + 1, 20)}/20:</b> ${i < 20 ? esc(rqTxt(RQ[i])) : "бүгдийг шийдсэн"}</p>`;
    if (last) h += `<p style="margin:0;font-size:12px">Өмнөх (${esc(OB.SEG[last.r.s])}, ${last.a ? "авсан" : "татгалзсан"}): орлого +${esc(money(last.v.rev * 1000))}, шахагдсан зочид`
      + ` −${esc(money(last.v.disp * 1000))}, бусад шөнө +${esc(money(last.v.ext * 1000))} → нийт ${esc(money(last.v.d * 1000))} — ${(last.v.d > 0) === !!last.a ? "зөв" : "алдаатай"} шийдвэр.</p>`;
    h += `<p style="margin:2px 0 0;font-size:12px">Нэмсэн утга: таны ${esc(money(sc.my * 1000))}, оновчтой ${esc(money(sc.opt * 1000))} (${sc.n} хүсэлт авсан).</p>`; K.ui(h);
  }
  function verdict() {
    const sc = score(), miss = dec.filter((d, i) => { const A = dec.slice(0, i).map((x, j) => (x ? j : -1)).filter((j) => j >= 0); return (val(A, RQ[i]).d > 0) !== !!d; }).length;
    const gi = RQ.map((r, i) => i).filter((i) => RQ[i].s === 3); let why;
    if (gi.some((i) => dec[i]) && gi.some((i) => dec[i] && val(dec.slice(0, i).map((x, j) => (x ? j : -1)).filter((j) => j >= 0), RQ[i]).d < 0))
      why = "хямд бүлгийг оргил шөнө авахад B-ийн доторх 180 мянгын хувь хүнийг шахаж, бүлэг хамтдаа ирдэг тул шилжүүлэх эрсдэл огцом өсдөг — бүлгийн үнэ шахагдсан зочдын хүлээгдэх орлогоос бага байв.";
    else if (Math.abs(P.B - R.star) > 4) why = `B = ${P.B} нь томьёоны B* = ${R.star}-ээс хол — Cu/(Cu + Co) = ${nf(OB.P / (OB.P + P.co), 2)} критик харьцаагаар ирэхгүй зочны тоог тэнцвэржүүл.`;
    else why = `олон шөнийн нэмэлт орлоготой хүсэлт (бусад шөнө дүүрээгүй) оргил шөнийн шахалтыг нөхдөг; муруйн орой хавтгай тул B* ±2 бараг ялгаагүй.`;
    return `<b>20 хүсэлтийг шийдлээ.</b> Нэмсэн утга ${esc(money(sc.my * 1000))} (оновчтой ${esc(money(sc.opt * 1000))}), ${miss} алдаатай шийдвэр.<br>B = ${P.B}: хүлээгдэх ${esc(money(R.ex * 1000))}/шөнө,`
      + ` B* = ${R.star}, шилжүүлсэн ${nf(R.cur.wk, 2)}/шөнө.<br><b>Яагаад:</b> ${why}`;
  }
  function decide(a) { if (dec.length >= 20) { X.note("20 хүсэлтийг бүгдийг шийдсэн — «Шинэ хүсэлтүүд» дарна уу"); return; } const i = dec.length, A = dec.map((x, j) => (x ? j : -1)).filter((j) => j >= 0);
    last = { r: RQ[i], a, v: val(A, RQ[i]) }; dec.push(a ? 1 : 0); X.step(3); if (dec.length === 20) X.step(4); draw(false); }
  function draw(now) { calc(); scene(now); chart(); ui(); X.result(dec.length >= 20 ? verdict() : null); if (now) K.settle(); }
  const runBtn = () => X.act("run", { n: run ? "Түр зогсоох" : "365 шөнийг тоглуулах", on: run, icon: run ? "pause" : "play" });
  return {
    title: "Хэтрүүлэн захиалах оновчтой түвшин",
    goal: "Ирэхгүй зочны магадлалтай үед <b>захиалгын хязгаар B</b>-г хоосон өрөөний алдагдал (Cu) ба шилжүүлэх зардлын (Co) тэнцвэрээр сонгож, оргил шөнийн 20 хүсэлтийг "
      + "<b>шилжүүлэлтийн дүн шинжилгээгээр</b> хүлээн авах эсвэл татгалзана.",
    kit: ["10×10 өрөө — цэнхэр: хувь хүн, шар: бүлэг, цагаан: хоосон", "Хүлээн авах тавцан — улаан хүн: өрөөгүй үлдэж шилжүүлсэн зочин", "Хүлээн авахын самбар"],
    theory: "<p><b>Ирэх зочин</b> ~ Binomial(захиалга, 1 − q). Нэмэлт захиалга ирээд өрөө олдвол +Cu, олдохгүй бол −Co → <b>хамгийн бага x: P(ирэхгүй ≤ x) ≥ Cu/(Cu + Co)</b>, "
      + "ирэхгүй ~ Bin(100 + x, q); B* = 100 + x.</p><p>Хүлээгдэх цэвэр орлогын муруй оройтой боловч орой нь хавтгай — B*-ийн хажуугийн хэдэн B бараг ижил.</p>"
      + "<p><b>Шилжүүлэлт:</b> бүлгийг авахад B-ийн доторх хувь хүний захиалга шахагдана: утга = бүлгийн орлого − шахагдсан зочдын хүлээгдэх орлого − шилжүүлэх эрсдэлийн өсөлт "
      + "+ бусад шөнийн орлого. Бүлэг хамтдаа ирдэг (бие даасан биш) тул тархалт өргөн.</p>",
    steps: ["q ба Co-г тавиад графикаас хүлээгдэх цэвэр орлогын оройг олно.", "«Томьёоны B*» дарж B*-ийг симуляцийн шилдэгтэй харьцуулна.", "«365 шөнийг тоглуулах»-аар шилжүүлсэн зочдыг харна.",
      "Оргил шөнийн 20 хүсэлтийг «Хүлээн авах» / «Татгалзах»-аар шийднэ.", "Дүгнэлтэд таны нэмсэн утгыг оновчтойтой харьцуулна."],
    params: [{ k: "B", n: "Захиалгын хязгаар B", min: 100, max: 130, step: 1, v: 105, u: "захиалга" }, { k: "q", n: "Ирэхгүй байх магадлал q", min: 5, max: 20, step: 1, v: 10, u: "%" },
      { k: "co", n: "Шилжүүлэх зардал Co", min: 200, max: 600, step: 10, v: 350, u: "мянга ₮" }, { k: "grp", n: "Бүлгийн хүсэлт авах (B-д багтана)", bool: true, v: false },
      { k: "gsz", n: "Бүлгийн хэмжээ", min: 10, max: 30, step: 1, v: 20, u: "өрөө" }, { k: "gp", n: "Бүлгийн үнэ", min: 100, max: 180, step: 5, v: 140, u: "мянга ₮" }],
    actions: [{ k: "acc", n: "Хүлээн авах", icon: "check", pri: true }, { k: "den", n: "Татгалзах", icon: "x" }, { k: "undo", n: "Буцаах", icon: "back" },
      { k: "best", n: "Томьёоны B*", icon: "eye" }, { k: "run", n: "365 шөнийг тоглуулах", icon: "play" }, { k: "new", n: "Шинэ хүсэлтүүд", icon: "shuffle" }],
    chart: { x: "Захиалгын хязгаар B", y: "Хүлээгдэх цэвэр орлого, сая ₮/шөнө", type: "line", series: [{ n: "Яг (бином)", c: "#2563eb" }, { n: "365 шөнийн симуляц", c: "#f97316" }] },
    cols: ["B", "q, %", "Co, мян₮", "Бүлэг", "Хүлээгдэх, мян₮/шөнө", "B*", "Шилжүүлсэн/шөнө", "Хоосон/шөнө"],
    view: B.stage(16, 7.2, { h: 4.2 }),
    reset() { seed = seed0(); RQ = obReq(seed); dec = []; last = null; key = ""; t = 0; run = false; runBtn(); draw(true); },
    onParam(k) { X.step(k === "B" ? 0 : 1); draw(false); },
    onAction(k) {
      if (k === "acc" || k === "den") decide(k === "acc");
      else if (k === "undo") { if (!dec.length) { X.note("Буцаах шийдвэр алга"); return; } dec.pop(); last = null; draw(false); }
      else if (k === "best") { X.setParam("B", R.star); X.step(1); draw(false); X.row([P.B, P.q, P.co, P.grp ? `${P.gsz} × ${P.gp}` : "үгүй", Math.round(R.ex), R.star, +R.cur.wk.toFixed(2), +R.cur.em.toFixed(1)]);
        X.note(`B = B* = ${R.star}`); }
      else if (k === "run") { if (t >= OB.NN - 1) t = 0; run = !run; runBtn(); X.step(2); draw(false); }
      else if (k === "new") { seed = seed0(); RQ = obReq(seed); dec = []; last = null; key = ""; t = 0; run = false; runBtn(); draw(true); }
    },
    tick(dt) { if (!run) return; const n0 = night(); t = Math.min(OB.NN - 1, t + dt * 8); if (night() !== n0) scene(true); if (t >= OB.NN - 1) { run = false; runBtn(); } },
    read() {
      const sc = score();
      return [["B · B*", `${P.B} · ${R.star}`], ["Хүлээгдэх цэвэр орлого", money(R.ex * 1000), "/шөнө"], ["365 шөнийн дундаж", money(R.cur.net * 1000), "/шөнө"],
        ["Шилжүүлсэн зочин", nf(R.cur.wk, 2), "/шөнө"], ["Хоосон өрөө", nf(R.cur.em, 1), "/шөнө"], ["B*-ийн симуляцийн шилдгээс зөрүү", pct(R.exStar / R.bestMC[1] - 1, 2)],
        ["Хүсэлт", `${dec.length} / 20`], ["Нэмсэн утга (оновчтой)", `${money(sc.my * 1000)} (${money(sc.opt * 1000)})`]];
    },
    busy: () => run,
    snap: () => ({ seed, dec: dec.slice(), i: dec.length, t: +t.toFixed(3), run }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okSeed(s.seed); if (sd && sd !== seed) { seed = sd; RQ = obReq(seed); key = ""; }
      const d = Array.isArray(s.dec) ? s.dec.slice(0, 20).map((v) => (v ? 1 : 0)) : []; if (JSON.stringify(d) !== JSON.stringify(dec)) { dec = d; last = null; }
      t = clamp(fin(+s.t), 0, OB.NN - 1); run = !!s.run && t < OB.NN - 1; runBtn(); draw(true);
    },
  };
};
M.overbook.model = { OB, req: obReq, dist: obDist, exp: obExp, star: obStar, mc: obMC };

/* ======================= flow — жуулчны урсгал ба даац [Д] =======================
   9:00–18:00 (540 мин), сүүлчийн оролт 16:30. Бие даасан зочин λ(t) = 2.8·(0.55 + 1.3·e^(−((h − 12.5)/1.6)²)) хүн/мин (thinning, rx); автобус 30–45 хүн, 9:30–15:30 давтамжаар —
   шатлаагүй бол хоёр автобус зэрэг ирнэ (ижил тоо), бүлэг g хүнээр хуваагдаж 8 мин зайтай орно. Оргил (11:00–14:00) нэмэгдэл s: бие даасан зочдын 0.3·s нь ирэхгүй, 0.9·s нь
   оргил бус цаг руу шилжинэ, бусад нь (1 + s) үнэ төлнө. Цагтай тасалбарын квот: цаг бүрд ≤ Q оролт, илүүдэл (автобус бүтнээрээ) дараагийн сул цаг руу, 16:30-аас хойш бол алдагдана.
   Маршрут: хаалга (3 эргэх хаалт, 15 с) → 1, 2 заавал; 3, 4, 5 магадлалаар (0.6 / 0.5 / 0.55; автобусны хөтөчтэй бүлэг бүгдийг) → гарц. Нэг чиглэлтэй бол 1→5 дарааллаар,
   зэрэг байх багтаамж 1.6·K, тав тухтай багтаамж 1.2·K (эсрэг урсгалгүй), үзэх хугацаа −10 %; үгүй бол 1-ээс хойш санамсаргүй дараалал, багтаамж 1.3·K. Үзэх хугацаа logn(дундаж, 0.5) — зочин бүрд hash-аар.
   Бөөгнөрлийн индекс = Σ max(0, дотор − K) хүн-минут. Сэтгэл ханамж = 100 − 3·нийт хүлээлт − 120·бөөгнөрөл (орох үеийн дотор/K − 1) − 30·[18:00 гэхэд дуусаагүй];
   орлого (тасалбар 15 000 ₮, автобусны 12 000 ₮) — хоёуланг тусад нь харуулна. */
const FL = { T: 540, LAST: 450, NM: ["Үүдний танхим", "Гол танхим", "Цэцэрлэг", "Үзэсгэлэн", "Ажиглалтын тавцан"], K: [60, 120, 80, 50, 40], DW: [8, 20, 15, 12, 10],
  OPT: [1, 1, 0.6, 0.5, 0.55], C: ["#2563eb", "#7c3aed", "#16a34a", "#db2777", "#0891b2"], PR: 15000, PRB: 12000,
  XY: [[-4.3, 0.7], [-1.0, -1.2], [2.3, 0.9], [4.6, -1.4], [6.4, 1.4]], GATE: [-6.6, 2.2] };
// зочин бүрийн санамсаргүй тоо (seed-ийн кэш): мөр = зочны id (бие даасан 0…2999, автобус 3000 + 50·b + p), багана — нэр бүрд тогтмол
const flRnd = (() => { let k = 0, A = null; const NM = ["sh", "sw", "st", "qf", "op2", "op3", "op4", "sf1", "sf2", "sf3", "sf4", "dw0", "dw1", "dw2", "dw3", "dw4"];
  return (seed) => { if (k !== seed) { k = seed; const R = rx(hash(seed, "flv")); A = new Float64Array(4500 * NM.length); for (let i = 0; i < A.length; i++) A[i] = R(); }
    return (nm, id) => A[(id % 4500) * NM.length + NM.indexOf(nm)]; }; })();
function flSim(seed, P) {
  const W = flRnd(seed), U = (nm, id, e) => W(e == null ? nm : nm + e, id), ln = (u, m) => m * Math.exp(0.47 * st.PhiInv(u) - 0.11), s = P.sur / 100, V = [], lost = { q: 0, s: 0, rev: 0 };
  const Ra = rx(hash(seed, "ind")), lam = (t) => 2.8 * (0.55 + 1.3 * Math.exp(-(((9 + t / 60 - 12.5) / 1.6) ** 2)));
  for (let t = Ra.exp(1 / 5.2), j = 0; t < FL.LAST; t += Ra.exp(1 / 5.2)) { if (Ra() * 5.2 > lam(t)) continue; j++; let tt = t, pr = FL.PR;
    if (s > 0 && t >= 120 && t < 300) { const u = U("sh", j); if (u < 0.3 * s) { lost.s++; lost.rev += FL.PR; continue; }
      if (u < 1.2 * s) tt = U("sw", j) < 0.5 ? 120 * U("st", j) : 300 + 150 * U("st", j); else pr = FL.PR * (1 + s); }
    V.push({ t: tt, k: 0, id: j, pr, u: 1 }); }
  const fq = +P.bus; if (fq > 0) { const nb = Math.floor(360 / fq) + 1;
    for (let b = 0; b < nb; b++) { const t0 = 30 + (P.stag ? b * fq : Math.floor(b / 2) * 2 * fq), n = 30 + Math.floor(16 * (hash(seed, "bs", b) / 4294967296));
      for (let p = 0; p < n; p++) V.push({ t: t0 + 8 * Math.floor(p / P.grp) + 0.02 * (p % P.grp), k: 1, id: 3000 + b * 50 + p, pr: FL.PRB, bus: b, u: p === 0 ? n : 0 }); } }
  V.sort((a, b) => a.t - b.t || a.id - b.id);
  const Q = +P.quota; if (Q > 0) { const used = Array(8).fill(0), mv = new Map(), keep = [];
    for (const v of V) { if (v.k === 1 && !v.u) { const m = mv.get(v.bus); if (m === null) continue; if (m != null) v.t += m; keep.push(v); continue; }
      const z = v.k === 1 ? v.u : 1; let h = Math.floor(v.t / 60); while (h < 8 && used[h] + z > Q) h++;
      if (h >= 8) { if (v.k === 1) { mv.set(v.bus, null); lost.q += z; lost.rev += z * FL.PRB; } else { lost.q++; lost.rev += v.pr; } continue; }
      if (h > Math.floor(v.t / 60)) { const nt = h === 7 ? 420 + 30 * U("qf", v.id) : h * 60 + 60 * U("qf", v.id); if (v.k === 1) mv.set(v.bus, nt - v.t); v.t = nt; } used[h] += z; keep.push(v); }
    V.length = 0; V.push(...keep.filter((v) => v.t < FL.LAST + 40)); V.sort((a, b) => a.t - b.t || a.id - b.id); }
  for (let i = 1; i < V.length; i++) if (V[i].t <= V[i - 1].t) V[i].t = V[i - 1].t + 1e-4;
  const RT = V.map((v) => { let L = [0, 1, ...[2, 3, 4].filter((e) => v.k === 1 || U("op", v.id, e) < FL.OPT[e])];
    if (!P.oneway) { const T = L.slice(1); for (let i = T.length - 1; i > 0; i--) { const j = Math.floor(U("sf", v.id, i) * (i + 1)); [T[i], T[j]] = [T[j], T[i]]; } L = [0, ...T]; }
    return ["gate", ...L.map((e) => "e" + e)]; });
  const DWL = V.map((v) => FL.DW.map((d, e) => ln(U("dw", v.id, e), d * (P.oneway ? 0.9 : 1))));
  const ST = { gate: { c: 3, svc: () => 0.25 } }; FL.K.forEach((K, e) => { ST["e" + e] = { hold: Math.round(K * (P.oneway ? 1.6 : 1.3)), svc: (c) => DWL[c.id][e] }; });
  const S = des({ seed, T: FL.T, maxN: 4000, stations: ST, classes: [{ k: "ind", rate: { times: V.filter((v) => v.k === 0).map((v) => v.t), batch: () => 1 }, route: (c) => RT[c.id] },
    { k: "bus", rate: { times: V.filter((v) => v.k === 1).map((v) => v.t), batch: () => 1 }, route: (c) => RT[c.id] }] });
  const TL = FL.K.map((_, e) => { const a = new Float64Array(FL.T + 1); S.tl("e" + e, 1).forEach(([t, , b]) => { if (t <= FL.T) a[Math.round(t)] = b; }); return a; });
  const KE = FL.K.map((k) => k * (P.oneway ? 1.2 : 1));
  const ut = KE.map((K, e) => {
    let mx = 0, sm = 0, cr = 0;
    for (let t = 0; t <= FL.T; t++) { const b = TL[e][t]; mx = Math.max(mx, b); sm += b; cr += Math.max(0, b - K); } return { mx: mx / K, mean: sm / (FL.T + 1) / K, cr }; });
  let wSum = 0, wN = 0, sat = 0, done = 0, rev = 0; const n = S.cust.length;
  S.cust.forEach((c, i) => { let w = 0, ce = 0, nv = 0; c.path.forEach((p) => { if (p.ts >= 0) { w += p.ts - p.tq; wSum += p.ts - p.tq; wN++; }
      if (p.s[0] === "e" && p.ts >= 0) { const e = +p.s.slice(1); ce += clamp(TL[e][clamp(Math.floor(p.ts), 0, FL.T)] / KE[e] - 1, 0, 1); nv++; } });
    const ok = c.out === "done" && c.tOut <= FL.T + 1e-9; if (ok) done++; rev += V[i] ? V[i].pr : 0; sat += clamp(100 - 3 * w - 120 * (nv ? ce / nv : 0) - (ok ? 0 : 30), 0, 100); });
  const tl = FL.K.map((_, e) => thin(Array.from({ length: Math.floor(FL.T / 6) + 1 }, (_, i) => [9 + i / 10, TL[e][i * 6]]), 90));
  return { S, V, n, ut, KE, cr: ut.reduce((a, u) => a + u.cr, 0), w: wN ? wSum / wN : 0, done: n ? done / n : 0, sat: n ? sat / n : 0, rev, lost, tl, TL,
    buses: V.filter((v) => v.k === 1 && v.u).map((v) => v.t), tEnd: Math.min(S.tEnd, FL.T + 60) };
}

M.flow = (X, K, B) => {
  const P = X.p, Y0 = 0.12; let seed = 1, R = null, key = "", t = 0, run = false, g10 = 0;
  const par = () => ({ quota: +P.quota, bus: +P.bus, stag: !!P.stag, oneway: !!P.oneway, grp: P.grp, sur: P.sur });
  function calc() { const k = JSON.stringify([seed, par()]); if (k === key) return; key = k; R = flSim(seed, par()); FLW.set(R.S); }
  // 3D: ширээн дээрх макет — зам, 5 хийсвэр үзмэр (тойрог = K), хаалга, автобусны зогсоол, жуулчдын урсгал (1 дүрс ≈ 3 зочин үзмэр дотор)
  K.put(K.plate(16, 7.2, "#d9f99d"));
  const pth = K.inst(K.boxGeo(), 6), pts = [FL.GATE, ...FL.XY, [7.8, 2.8]];
  for (let i = 0; i < 6; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0); pth.set(i, (x0 + x1) / 2, Y0, (z0 + z1) / 2, 0.42, 0.015, L, Math.atan2(x1 - x0, z1 - z0));
    pth.color(i, "#e7e5e4"); }
  const rad = FL.K.map((k) => 0.33 * Math.sqrt(k / 10)), disc = K.inst(K.rodGeo(), 5), ring = K.inst(K.rodGeo(), 5, { op: 0.45 });
  const lay = { gate: { q: [FL.GATE[0] - 0.5, FL.GATE[1] + 0.5], dq: [-0.3, 0.12], srv: [0, 1, 2].map((i) => [FL.GATE[0] + (i - 1) * 0.4, FL.GATE[1]]) } };
  FL.XY.forEach(([x, z], e) => { disc.set(e, x, Y0, z, rad[e], 0.1, rad[e]); disc.color(e, KIT.mixc(FL.C[e], "#ffffff", 0.3)); const H = Math.round(FL.K[e] * 1.6), M3 = Math.ceil(H / 3), srv = [];
    for (let j = 0; j < H; j++) { if (j % 3) { srv.push(undefined); continue; } const m = j / 3, a = m * 2.4, r = rad[e] * 0.88 * Math.sqrt((m + 0.5) / M3); srv.push([x + r * Math.cos(a), z + r * Math.sin(a)]); }
    lay["e" + e] = { q: [x - rad[e] - 0.3, z + rad[e] * 0.6], dq: [-0.22, 0.18], srv };
    const tx = K.text(`${e + 1}. ${FL.NM[e]} (K = ${FL.K[e]})`, { h: 0.22, size: 44, color: "#ffffff", bg: FL.C[e] }); K.put(tx, x, 0.75, z + rad[e] + 0.15); });
  const gt = K.inst(K.boxGeo(), 4); for (let i = 0; i < 4; i++) { gt.set(i, FL.GATE[0] + (i - 1.5) * 0.4, Y0, FL.GATE[1] - 0.25, 0.08, 0.55, 0.5); gt.color(i, "#475569"); }
  const gl = K.text("Хаалга", { h: 0.22, size: 44, color: "#ffffff", bg: "#475569" }); K.put(gl, FL.GATE[0], 0.85, FL.GATE[1] - 0.25);
  const FLW = B.flow(null, { entry: [-7.8, 3.0], exit: [7.8, 3.0], st: lay, n: 140, qmax: 12, palette: ["#2563eb", "#f97316"] });
  const bus = K.put(B.truck({ c: "#f59e0b" }), -6.6, Y0, -2.3, 0, 1.6); bus.g.visible = false;
  const brd = K.board({ w: 5.4, h: 1.2, at: [0.5, 0, -3.3], y: 2.0, px: 1000, title: "Урсгалын самбар", draw: (c, W, H) => board(c, W, H) });
  const ins = (tt) => FL.K.map((_, e) => R.TL[e][clamp(Math.round(tt), 0, FL.T)]);
  function board(c, W, H) {
    if (!R) return; const v = ins(t), hot = v.filter((b, e) => b > R.KE[e]).length;
    KIT.tx(c, `${hm(540 + Math.min(t, FL.T))} · дотор ${nfi(v.reduce((a, b) => a + b, 0))} хүн · K-аас хэтэрсэн үзмэр ${hot}`, 24, 50, { s: 36, w: 800, c: hot ? "#b91c1c" : "#1e3a8a", max: W - 48 });
    KIT.tx(c, `Өдөрт ${nfi(R.n)} зочин · орлого ${money(R.rev)} · сэтгэл ханамж ${nf(R.sat, 0)}`, 24, 108, { s: 28, c: "#334155", max: W - 48 });
    KIT.tx(c, "сургалтын зохиомол өгөгдөл", W - 20, H - 14, { s: 17, c: "#94a3b8", a: "right" });
  }
  function scene(now) {
    const v = ins(t); FL.XY.forEach(([x, z], e) => { const f = v[e] / R.KE[e]; ring.set(e, x, Y0 + 0.1, z, rad[e] * 1.05, 0.04, rad[e] * 1.05); ring.color(e, f > 1 ? "#ef4444" : f > 0.8 ? "#f59e0b" : "#22c55e"); });
    bus.g.visible = R.buses.some((b) => b <= t && t < b + 10); FLW.show(Math.min(t, R.tEnd)); brd.dirty(); FLW.settle(); // хурдан урсгал: алхалгүй шууд байрлана
  }
  function chart() {
    X.chartCfg({ x: "Цаг", y: "Үзмэр доторх хүн", type: "line", xr: [9, 18], series: [...FL.NM.map((n, e) => ({ n: `${e + 1}. ${n}`, c: FL.C[e] })),
      ...R.KE.map((k, e) => ({ n: `K${e + 1} = ${nfi(k)}`, c: KIT.mixc(FL.C[e], "#ffffff", 0.55) }))] });
    R.tl.forEach((s, e) => X.plotSet(e, s)); R.KE.forEach((k, e) => X.plotSet(5 + e, [[9, k], [18, k]]));
  }
  function ui() {
    K.ui(tb(`Өдрийн дүн (${nfi(R.n)} зочин${R.lost.q + R.lost.s ? `, ирээгүй ${nfi(R.lost.q + R.lost.s)}` : ""})`, [
      ...FL.NM.map((n, e) => tr(`${e + 1}. ${n}: ашиглалт дээд / дундаж`, `${pct(R.ut[e].mx, 0)} / ${pct(R.ut[e].mean, 0)}`)), tr("Бөөгнөрлийн индекс (K-аас хэтэрсэн)", `${nfi(R.cr)} хүн-мин`),
      tr("Дундаж хүлээлт (хаалга + үзмэр)", `${nf(R.w, 1)} мин`), tr("18:00 гэхэд бүрэн үзсэн", pct(R.done)), tr("Сэтгэл ханамж (0–100)", nf(R.sat, 1), 1),
      tr("Тасалбарын орлого", money(R.rev), 1), tr("Квот / нэмэгдлээр алдсан орлого", money(R.lost.rev))]));
  }
  function verdict() {
    const alt = flSim(seed, { ...par(), quota: +P.quota ? 0 : 300 }), q = +P.quota > 0, a = q ? R : alt, b = q ? alt : R; let why;
    why = `ижил өдөр ${q ? "квотгүй" : "цагт 300 хүний квоттой"} бол орлого ${money(alt.rev)} (одоо ${money(R.rev)}), сэтгэл ханамж ${nf(alt.sat, 0)} (одоо ${nf(R.sat, 0)}) —`
      + ` квот оргил цагийн оролтыг хойшлуулж бөөгнөрлийг ${nfi(b.cr)}-аас ${nfi(a.cr)} хүн-мин болгодог ч ${nfi(a.lost.q)} зочин орж чадахгүй үлддэг.`;
    if (!q && R.cr < 200) why = `бөөгнөрөл бага (${nfi(R.cr)} хүн-мин): K-аас хэтрэлт ховор тул квот хэрэггүй — автобусны давтамж эсвэл бүлгийн хэмжээг өсгөж даацыг шалга.`;
    return `<b>Өдөр дууслаа.</b> Орлого ${esc(money(R.rev))}; сэтгэл ханамж ${nf(R.sat, 0)}/100 (хоёрыг нэг оноонд нийлүүлээгүй).<br>Бөөгнөрлийн индекс ${nfi(R.cr)} хүн-мин,`
      + ` дундаж хүлээлт ${nf(R.w, 1)} мин, бүрэн үзсэн ${pct(R.done)}.<br><b>Яагаад:</b> ${why}`;
  }
  const end = () => R.tEnd;
  function draw(now) { calc(); scene(now); chart(); ui(); X.result(t >= end() - 1e-6 ? verdict() : null); if (now) K.settle(); }
  const runBtn = () => X.act("run", { n: run ? "Түр зогсоох" : "Өдрийг тоглуулах", on: run, icon: run ? "pause" : "play" });
  return {
    title: "Жуулчны урсгал ба даац",
    goal: "Аяллын бүсийн 5 үзмэрээр дамжих нэг өдрийн урсгалыг загварчилж <b>цагтай тасалбарын квот, автобусны давтамж, шаталсан ирэлт, нэг чиглэлийн маршрут, бүлгийн хэмжээ, "
      + "оргил цагийн нэмэгдэл</b>-ээр бөөгнөрлийг бууруулна. Орлого ба сэтгэл ханамжийг тусад нь үнэлнэ.",
    kit: ["Ширээн дээрх макет: зам, 5 хийсвэр үзмэр", "Тойрог: ногоон ≤ 0.8K, шар ≤ K, улаан > K", "Жуулчид: цэнхэр — бие даасан, улбар — автобусны (үзмэр дотор 1 дүрс ≈ 3 хүн)",
      "Хаалга ба автобусны зогсоол", "Урсгалын самбар"],
    theory: "<p><b>Даац:</b> үзмэр бүр тав тухтай багтаамж K ба биет дээд багтаамжтай (1.3K, нэг чиглэлтэй бол 1.6K); дүүрвэл гадаа дараалалд хүлээнэ. "
      + "Бөөгнөрлийн индекс = ∫ max(0, дотор − K) dt (хүн-минут).</p><p><b>Ирэлт:</b> бие даасан зочин оройтой λ(t) + автобусны багц (30–45). Багц ба оргил нь богино хугацаанд "
      + "K-аас хэтрүүлдэг; шаталсан ирэлт, жижиг бүлэг, цагтай квот, оргил цагийн нэмэгдэл ачааллыг жигдэрнэ.</p>"
      + "<p><b>Солилцоо:</b> квот ба нэмэгдэл зочныг хойшлуулж эсвэл буцааж сэтгэл ханамжийг өсгөх боловч орлогыг бууруулж болно — нэг оноонд нийлүүлэхгүй, хоёуланг нь харна.</p>",
    steps: ["Квот, автобусны давтамж, шаталсан ирэлт, нэг чиглэлийн маршрут, бүлгийн хэмжээ, нэмэгдлийг тохируулна.", "«Өдрийг тоглуулах»-аар үзмэрүүдийн тойргийн өнгө ба урсгалыг харна.",
      "Графикт үзмэр доторх хүнийг K-ийн шугамтай харьцуулна.", "«Хувилбарыг хүснэгтэд» дарж квоттой ба квотгүй өдрийг орлого, сэтгэл ханамжаар тусад нь харьцуулна.", "Өдрийн дүгнэлтийг уншина."],
    params: [{ k: "quota", n: "Цагтай тасалбарын квот", opts: [[0, "Үгүй"], [200, "200 / цаг"], [300, "300 / цаг"], [400, "400 / цаг"]], v: 0 },
      { k: "bus", n: "Автобусны давтамж", opts: [[0, "Автобусгүй"], [60, "60 мин тутам"], [40, "40 мин тутам"], [30, "30 мин тутам"]], v: 30 },
      { k: "stag", n: "Шаталсан ирэлт (автобус зэрэг ирэхгүй)", bool: true, v: false }, { k: "oneway", n: "Нэг чиглэлийн маршрут (1 → 5)", bool: true, v: false },
      { k: "grp", n: "Бүлгийн хэмжээ (автобусыг хуваана)", min: 10, max: 45, step: 5, v: 45, u: "хүн" }, { k: "sur", n: "Оргил цагийн (11–14) үнийн нэмэгдэл", min: 0, max: 50, step: 5, v: 0, u: "%" }],
    actions: [{ k: "run", n: "Өдрийг тоглуулах", icon: "play", pri: true }, { k: "skip", n: "Төгсгөл рүү", icon: "zap" }, { k: "add", n: "Хувилбарыг хүснэгтэд", icon: "plus" },
      { k: "new", n: "Шинэ өдөр", icon: "shuffle" }],
    chart: { x: "Цаг", y: "Үзмэр доторх хүн", type: "line", series: FL.NM.map((n, e) => ({ n: `${e + 1}. ${n}`, c: FL.C[e] })) },
    cols: ["Квот", "Автобус", "Шаталсан", "Нэг чиглэл", "Бүлэг", "Нэмэгдэл, %", "Зочин", "Бөөгнөрөл, хүн-мин", "Хүлээлт, мин", "Бүрэн, %", "Сэтгэл ханамж", "Орлого, сая₮"],
    view: B.stage(16, 7.2, { h: 4 }),
    reset() { seed = seed0(); key = ""; t = 0; run = false; runBtn(); draw(true); },
    onParam(k) { X.step(k === "quota" || k === "sur" ? 3 : 0); draw(false); },
    onAction(k) {
      if (k === "run") { if (t >= end() - 1e-6) t = 0; run = !run; runBtn(); X.step(1); draw(false); }
      else if (k === "skip") { run = false; runBtn(); t = end(); X.step(1); draw(true); X.step(4); }
      else if (k === "add") { X.step(2); X.row([+P.quota || "үгүй", +P.bus || "үгүй", P.stag ? "тийм" : "үгүй", P.oneway ? "тийм" : "үгүй", P.grp, P.sur, R.n, Math.round(R.cr), +R.w.toFixed(1),
        +(R.done * 100).toFixed(1), +R.sat.toFixed(1), +(R.rev / 1e6).toFixed(2)]); }
      else if (k === "new") { seed = seed0(); key = ""; t = 0; run = false; runBtn(); draw(true); }
    },
    tick(dt) {
      if (run) { t = Math.min(end(), t + dt * 15); if (t >= end() - 1e-6) { run = false; runBtn(); X.step(4); X.result(verdict()); } }
      g10 += dt; if (g10 >= 0.1 && (run || K.moving)) { g10 = 0; scene(false); }
    },
    read() {
      const v = ins(t);
      return [["Цаг", hm(540 + Math.min(t, FL.T))], ["Үзмэр доторх хүн", nfi(v.reduce((a, b) => a + b, 0)), "хүн"], ["Бөөгнөрлийн индекс", nfi(R.cr), "хүн-мин"],
        ["Дундаж хүлээлт", nf(R.w, 1), "мин"], ["Бүрэн үзсэн", pct(R.done)], ["Сэтгэл ханамж", nf(R.sat, 1), "/100"], ["Тасалбарын орлого", money(R.rev)]];
    },
    busy: () => run,
    snap: () => ({ seed, t: +t.toFixed(3), run }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okSeed(s.seed); if (sd) seed = sd; calc();
      t = clamp(fin(+s.t), 0, end()); run = !!s.run && t < end() - 1e-6; runBtn(); draw(true);
    },
  };
};
M.flow.model = { FL, sim: flSim };

BIZ.engine("tour", M);
})();
