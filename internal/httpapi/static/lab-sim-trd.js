/* surgalt.mn — лабораторийн хөдөлгүүр «trd» (Худалдаа). Нийтлэг kit: lab-sim-bizk.js (SGBizKit) ← lab-sim-itk.js (SGLabKit).
   Туршилтын гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-bizk.js-ийн толгойд; дүрэм — tools/labdev/plan/spec-00-common.txt.
   stock — [С] дэлгүүрийн 12 барааны min–max нөөц, 30 хоног: хүргэх хугацаа, баглаа, хадгалах хугацаа (FIFO), хорогдол, GMROI
   chain — [Т] 4 сүлжээ, 6 жил: шинэ салбарын байршил, Хаффын загвар (λ = 1.8), өөрийн салбаруудын булаалт
   store — [Т] ганц дэлгүүр + жишиг, 8 долоо хоног: үнийн имиж, цагийн бүсийн ажилтан, хөрвөлт, сагс, NPS
   sales — [О+Т] борлуулалтын баг, 4 улирал: 3 сегментийн цагийн хуваарилалт, хариу муруй, шагналын схем, авлага, 5 151 хуваарилалтын тооллого
   queue — [Д] супермаркетын касс (энгийн, шуурхай, өөртөө үйлчлэх), нэгдсэн ба тусдаа дараалал, тавиур нөхөлт
   Бүтэц: горим бүр «===== нэр =====» хэсэгт — цэвэр загвар + M.<нэр> = (X, K, B) => инстанс; цэвэр загварыг M.<нэр>.model-д хавсаргана
   (node-оор тест хийхэд; lab.js үүнийг хэрэглэхгүй). Өгөгдөл бүгд seed-ээс (сургалтын зохиомол өгөгдөл). Файлын төгсгөлд BIZ.engine("trd", M). */
(() => {
"use strict";
const KIT = window.SGLabKit, BIZ = window.SGBizKit; if (!KIT || !BIZ) return;
const { clamp, fin, nf, nfi, seed0, esc } = KIT, { rx, hash, money, pct, sgn, game, des, huff, thin, st, TEAM } = BIZ;
const M = {}, TN = ["Та", "Альфа", "Бета", "Гамма"];
const tr = (n, v, b) => `<tr${b ? ' style="font-weight:800;border-top:1px solid #cbd5e1"' : ""}><td>${esc(n)}</td><td style="text-align:right;white-space:nowrap">${esc(v)}</td></tr>`;
const tb = (cap, rows) => `<table style="width:100%;border-collapse:collapse;margin:6px 0"><caption style="text-align:left;font-weight:800;padding:2px 0">${esc(cap)}</caption>${rows.join("")}</table>`;
const okSeed = (v) => { const s = Math.floor(fin(+v)); return s >= 1 && s <= 4294967295 ? s : 0; };

/* ======================= stock — дэлгүүрийн нөөц [С] =======================
   12 бараа (эхний 4 нь 3–7 хоног хадгалагдах түргэн мууддаг; FIFO багцаар), өдрийн эрэлт Пуассон (долоо хоногийн хэв маягтай), хүргэх хугацаа 1–4 хоног,
   баглаа 6/12/24, тавиурын багтаамж (илүүдэл нь арын агуулахад орж нэгж бүр 80 ₮-ийн давхар зөөлт). Өдрийн эцэст нөөцийн байрлал (гарт + замд) ≤ min бол
   max хүртэл баглаагаар (дээш) дугуйлж захиална; мөнгийг захиалахдаа төсвөөс хасна (төсөв дутвал баглааны бүхэл тоогоор багасгана).
   Хямдрал асаалттай бол дуусахын өмнөх өдөр тэр багцын бараа −30 %, нэмэлт эрэлт Pois(0.5·d) зөвхөн тэр багцад. Хадгалалтын зардал өдөрт өртгийн 0.08 %. */
const SK = { N: 12, D: 30, WK: [0.9, 0.92, 0.95, 1, 1.12, 1.3, 1.15], HAND: 80, HOLD: 0.0008, MD: 0.7,
  NM: ["Сүү", "Тараг", "Талх", "Жимс, ногоо", "Гурил", "Будаа", "Элсэн чихэр", "Ургамлын тос", "Гоймон", "Цай", "Саван", "Угаалгын нунтаг"] };
function skItems(seed) {
  const R = rx(hash(seed, "sku"));
  return SK.NM.map((n, i) => {
    const per = i < 4, d = per ? R.int(16, 36) : R.int(5, 18), p = 100 * (per ? R.int(25, 60) : R.int(30, 150)), m = 0.22 + 0.1 * R();
    const L = per ? R.int(1, 2) : R.int(2, 4), pack = per ? R.pick([6, 12]) : R.pick([12, 24]), life = per ? R.int(3, 7) : 0;
    return { n, per, d, p, c: Math.round(p * (1 - m)), L, pack, life, cap: Math.max(2 * pack, Math.round(d * (per ? 2.5 : 5) / pack) * pack), sd: Math.sqrt(d + (0.13 * d) ** 2) };
  });
}
// автомат бодлого: min = d·L + z·σ·√L; max = min + хангалтын өдөр (түргэн мууддагт хадгалах хугацаанаас богино)
const skAuto = (q, z) => { const mn = Math.round(q.d * q.L + z * q.sd * Math.sqrt(q.L)); return [mn, mn + Math.max(q.pack, Math.round(q.d * (q.per ? clamp(q.life - 1, 2, 4) : 6)))]; };
const skInit = (q) => [Math.round(q.d * 1.5), Math.round(q.d * 4)];
const skFix = (p, d) => { const a = clamp(Math.round(fin(+p?.[0], d[0])), 0, 200), b = clamp(Math.round(fin(+p?.[1], d[1])), 0, 400); return [Math.min(a, b), Math.max(a, b)]; };
function skDemand(seed, it) {
  const R = rx(seed), dow = hash(seed, "dow") % 7;
  return { D: it.map((q, i) => { const r = R.fork("dem", i); return Array.from({ length: SK.D }, (_, d) => r.pois(q.d * SK.WK[(d + dow) % 7])); }),
    MD: it.map((q, i) => { const r = R.fork("md", i); return Array.from({ length: SK.D }, () => r.pois(0.5 * q.d)); }) };
}
function skSim(it, D, MD, pol, md, bud) {
  let spent = 0; const S = it.map((q) => ({ b: [{ q: Math.round(q.d * (q.L + 1.5)), e: q.per ? q.life - 1 : 1e9 }], pipe: [] }));
  const o = it.map(() => ({ oh: [], ip: [], dem: [], sold: [], lost: [], shr: [], arr: [], near: [], rev: [], ovf: [], ord: [] })), sp = [], blk = [], oh0 = S.map((s) => s.b[0].q);
  for (let d = 0; d < SK.D; d++) {
    let nb = 0;
    it.forEach((q, i) => {
      const s = S[i], O = o[i], shelf0 = Math.min(q.cap, s.b.reduce((a, b) => a + b.q, 0)); let ar = 0, shr = 0, sold = 0, rev = 0;
      s.pipe = s.pipe.filter((p) => { if (p.d !== d) return true; s.b.push({ q: p.q, e: q.per ? d + q.life : 1e9 }); ar += p.q; return false; });
      s.b = s.b.filter((b) => { if (b.e > d) return true; shr += b.q; return false; });
      let dem = D[i][d];
      for (const b of s.b) { if (!dem) break; const k = Math.min(dem, b.q); b.q -= k; dem -= k; sold += k; rev += k * q.p * (md && q.per && b.e === d + 1 ? SK.MD : 1); }
      const lost = dem;
      if (md && q.per) { let ex = MD[i][d]; for (const b of s.b) { if (!ex) break; if (b.e !== d + 1) continue; const k = Math.min(ex, b.q); b.q -= k; ex -= k; sold += k; rev += k * q.p * SK.MD; } }
      s.b = s.b.filter((b) => b.q > 0);
      const oh = s.b.reduce((a, b) => a + b.q, 0), ip = oh + s.pipe.reduce((a, p) => a + p.q, 0), [mn, mx] = pol[i]; let qq = 0;
      if (ip <= mn && mx > ip) {
        qq = Math.ceil((mx - ip) / q.pack) * q.pack; const room = Math.max(0, Math.floor((bud - spent) / (q.pack * q.c)) * q.pack);
        if (qq > room) { qq = room; nb++; } if (qq > 0) { s.pipe.push({ d: d + q.L, q: qq }); spent += qq * q.c; }
      }
      O.oh.push(oh); O.ip.push(ip + qq); O.dem.push(D[i][d]); O.sold.push(sold); O.lost.push(lost); O.shr.push(shr); O.arr.push(ar); O.rev.push(rev); O.ord.push(qq);
      O.ovf.push(Math.max(0, ar - Math.max(0, q.cap - shelf0))); O.near.push(q.per && s.b.some((b) => b.e <= d + 2) ? 1 : 0);
    });
    sp.push(spent); blk.push(nb);
  }
  return { o, sp, blk, oh0 };
}
function skKpi(it, S, td) {
  const r = { dem: 0, sold: 0, lost: 0, lostV: 0, lostM: 0, so: 0, rev: 0, cogs: 0, shr: 0, shrV: 0, hand: 0, inv: 0, blk: 0, spent: td ? S.sp[td - 1] : 0 };
  it.forEach((q, i) => { const o = S.o[i]; for (let d = 0; d < td; d++) {
    r.dem += o.dem[d]; r.sold += o.sold[d]; r.lost += o.lost[d]; r.lostV += o.lost[d] * q.p; r.lostM += o.lost[d] * (q.p - q.c); r.so += o.lost[d] > 0 ? 1 : 0; r.rev += o.rev[d];
    r.cogs += o.sold[d] * q.c; r.shr += o.shr[d]; r.shrV += o.shr[d] * q.c; r.hand += o.ovf[d] * SK.HAND; r.inv += o.oh[d] * q.c; } });
  for (let d = 0; d < td; d++) r.blk += S.blk[d];
  r.hold = r.inv * SK.HOLD; r.inv /= Math.max(1, td); r.gm = r.rev - r.cogs; r.osa = td ? 1 - r.so / (SK.N * td) : NaN;
  r.turn = r.inv > 0 && td ? r.cogs / r.inv : NaN; r.gmroi = r.inv > 0 && td ? r.gm / r.inv : NaN; r.net = r.gm - r.shrV - r.hand - r.hold; return r;
}

M.stock = (X, K, B) => {
  const P = X.p, Y0 = 0.12; let seed = 1, it = [], DM = null, pol = [], S = null, key = "", t = 0, run = false, shown = -1;
  const sel = () => clamp(Math.round(fin(+P.sku)), 0, SK.N - 1), eff = () => (P.pol === "auto" ? it.map((q) => skAuto(q, +P.z)) : pol);
  const td = () => clamp(Math.floor(t + 1e-9), 0, SK.D);
  function build(s) { seed = s; it = skItems(seed); DM = skDemand(seed, it); pol = it.map(skInit); key = ""; }
  function calc() { const E = eff(), k = JSON.stringify([seed, E, !!P.md, +P.bud]); if (k === key) return; key = k; S = skSim(it, DM.D, DM.MD, E, !!P.md, +P.bud * 1e6); }
  // 3D: 12 нүдтэй тавиур (дээд эгнээ — түргэн мууддаг), арын агуулах, хүргэлтийн машин, самбар
  K.put(K.plate(16, 7.2, "#d5dce6"));
  const SH = K.put(B.shelf({ w: 7.4, h: 2.5, levels: 3, d: 0.62 }), -3.9, Y0, -0.9), cell = (k) => SH.slot(2 - Math.floor(k / 4), k % 4, 4);
  const box = K.inst(K.boxGeo(), 72, { parent: SH.g }), lamp = K.inst(K.boxGeo(), 12, { parent: SH.g });
  for (let k = 0; k < SK.N; k++) { const [x, y] = cell(k); lamp.set(k, x, y - 0.035, 0.27, 1.6, 0.03, 0.06);
    const tl = K.text(SK.NM[k], { h: 0.15, size: 48, color: "#0f172a", bg: "#ffffff" }); tl.position.set(x, y - 0.13, 0.33); SH.g.add(tl); }
  K.put(B.zone(3.6, 2.4, "#cbd5e1", "Арын агуулах"), 2.2, Y0, 0.2);
  const crate = K.inst(K.boxGeo(), 30), TRK = K.put(B.truck({ c: "#0891b2" }), 5.9, Y0, 2.1, Math.PI);
  const dash = B.dash({ w: 7, h: 3.1, at: [3.9, 0, -3.1], y: 1.05, cols: 3, rows: 2, title: "Нөөцийн самбар" });
  const tl = [dash.tile(0, 0), dash.tile(1, 0), dash.tile(0, 1), dash.tile(1, 1), dash.tile(2, 0, 1, 2, null, "Нөөц / max")];
  function draw3d(d, anim) {
    let back = 0, arr = 0;
    it.forEach((q, i) => {
      const oh = d ? S.o[i].oh[d - 1] : S.oh0[i], sh = Math.min(oh, q.cap), n = sh > 0 ? Math.max(1, Math.round(6 * sh / q.cap)) : 0, near = d ? S.o[i].near[d - 1] : 0, [x, y] = cell(i);
      back += oh - sh; if (d) arr += S.o[i].arr[d - 1];
      for (let j = 0; j < 6; j++) { const b = i * 6 + j; if (j < n) { box.set(b, x + (j - 2.5) * 0.28, y, 0.02, 0.24, 0.34, 0.42); box.color(b, near ? "#facc15" : q.per ? "#38bdf8" : "#a78bfa"); } else box.hide(b); }
      lamp.color(i, !oh ? "#ef4444" : near ? "#facc15" : "#22c55e");
    });
    const nc = Math.min(30, Math.ceil(back / 30));
    for (let j = 0; j < 30; j++) { if (j < nc) { crate.set(j, 0.9 + (j % 6) * 0.52, Y0 + Math.floor(j / 12) * 0.42, -0.5 + (Math.floor(j / 6) % 2) * 0.62, 0.44, 0.4, 0.5); crate.color(j, "#c58b4b"); }
      else crate.hide(j); }
    TRK.load(Math.min(1, arr / 400)); if (anim && arr > 0) { TRK.g.position.x = 9.6; K.move(TRK, [5.9, Y0, 2.1], 1.1); }
  }
  function board(k, d) {
    const kp = (n, v, light, sp) => (c, x, y, w, h) => B.draw.kpi(c, x, y, w, h, { n, v, light, spark: sp });
    const sp = (f) => Array.from({ length: d }, (_, j) => f(skKpi(it, S, j + 1)));
    tl[0].set(kp("Тавиур дээр байх", pct(k.osa), !d ? null : k.osa >= 0.97 ? "ok" : k.osa >= 0.9 ? "warn" : "err", d > 1 ? sp((r) => r.osa) : null));
    tl[1].set(kp("GMROI", nf(k.gmroi, 2), null, null)); tl[2].set(kp("Алдсан борлуулалт", money(k.lostV), k.lostV > 0 ? "warn" : null, null));
    tl[3].set(kp("Хорогдол", money(k.shrV), k.shrV > 0 ? "warn" : null, null));
    const E = eff(); tl[4].set((c, x, y, w, h) => B.draw.cols(c, x, y, w, h, it.map((q, i) => { const oh = d ? S.o[i].oh[d - 1] : S.oh0[i];
      return [String(i + 1), E[i][1] > 0 ? oh / E[i][1] : 0, !oh ? "#ef4444" : q.per ? "#38bdf8" : "#a78bfa"]; }), { s: 18, yr: [0, 1.6], lines: [{ y: 1, n: "max", c: "#64748b" }] }));
  }
  function chart() {
    const i = sel(), q = it[i], E = eff()[i], d = td(), o = S.o[i];
    X.chartCfg({ x: "Өдөр", y: `${q.n}, ш`, type: "line", xr: [0, SK.D], lines: [{ y: E[0], n: "min", c: "#ef4444" }, { y: E[1], n: "max", c: "#16a34a" }],
      series: [{ n: "Гарт байгаа нөөц", c: "#2563eb" }, { n: "Нөөцийн байрлал (гарт + замд)", c: "#7c3aed" }, { n: "Эрэлт", c: "#94a3b8" }] });
    X.plotSet(0, [[0, S.oh0[i]], ...o.oh.slice(0, d).map((v, j) => [j + 1, v])]); X.plotSet(1, o.ip.slice(0, d).map((v, j) => [j + 1, v]));
    X.plotSet(2, o.dem.slice(0, d).map((v, j) => [j + 1, v]));
  }
  function ui(k) {
    const E = eff(), i0 = sel(), d = td(), dr = skFix([P.mn, P.mx], [0, 0]);
    const rows = it.map((q, i) => { const oh = d ? S.o[i].oh[d - 1] : S.oh0[i];
      return `<tr style="${i === i0 ? "background:#fef9c3;font-weight:700" : ""}"><td>${i + 1}. ${esc(q.n)}</td><td>${q.d}</td><td>${q.L}</td><td>${q.pack}</td><td>${q.per ? q.life + " х" : "—"}</td>`
        + `<td style="white-space:nowrap">${E[i][0]}–${E[i][1]}</td><td style="text-align:right;color:${oh ? "inherit" : "#b91c1c"}">${nfi(oh)}</td></tr>`; }).join("");
    let h = `<table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="text-align:left"><th>Бараа</th><th>d</th><th>L</th><th>Баглаа</th><th>Хадгалах</th>`
      + `<th>min–max</th><th>Нөөц</th></tr></thead><tbody>${rows}</tbody></table>`;
    if (P.pol !== "auto" && (dr[0] !== pol[i0][0] || dr[1] !== pol[i0][1])) h += `<p style="margin:6px 0 0"><b>Ноорог:</b> ${esc(it[i0].n)} — min ${dr[0]}, max ${dr[1]}`
      + ` (одоо ${pol[i0][0]}–${pol[i0][1]}). «Min–max-ийг хэрэглэх» дарна.</p>`;
    h += tb(`${d}-р өдрийн эцэст (бүх бараа)`, [tr("Борлуулалтын орлого", money(k.rev)), tr("Борлуулсан барааны өртөг", money(-k.cogs)), tr("Нийт ашиг", money(k.gm), 1),
      tr("Хорогдол (өртгөөр)", money(-k.shrV)), tr("Арын агуулахын давхар зөөлт", money(-k.hand)), tr("Хадгалалтын зардал", money(-k.hold)), tr("Цэвэр үр дүн", money(k.net), 1),
      tr("Төсөв хүрэлцээгүй захиалга", nfi(k.blk) + " удаа")]);
    K.ui(h);
  }
  function verdict(k) {
    const lostM = k.lostM, sh = k.shrV, ha = k.hand; let why;
    if (k.blk > 0 && k.blk >= 3) why = `төсөв ${k.blk} удаа хүрэлцээгүй тул захиалга багассан — эхний өдрүүдэд хэт өндөр max нь мөнгийг удаан эргэлттэй бараанд «царцаасан».`;
    else if (lostM >= Math.max(sh, ha)) why = `нөөц тасарсан өдрүүдэд ${nfi(k.lost)} ш эрэлт хангагдаагүй (${money(lostM)} нийт ашиг алдсан) — min нь хүргэх хугацааны эрэлт (d·L) ба аюулгүйн нөөцийг хангахгүй байна.`;
    else if (sh >= ha) why = `түргэн мууддаг бараанаас ${nfi(k.shr)} ш хугацаа дуусч ${money(sh)} хорогдол гарсан — max нь хадгалах хугацаанд зарагдах хэмжээнээс их байна.`;
    else why = `тавиурын багтаамжаас илүү ирсэн бараа арын агуулахад орж ${money(ha)} давхар зөөлтийн зардал гарсан — max-ийг тавиурын багтаамжид ойртуул.`;
    return `<b>30 хоног дууслаа.</b> Тавиур дээр байх ${pct(k.osa)}, алдсан борлуулалт ${esc(money(k.lostV))}, хорогдол ${esc(money(k.shrV))}.<br>`
      + `Нийт ашиг ${esc(money(k.gm))}, дундаж нөөц ${esc(money(k.inv))} → GMROI ${nf(k.gmroi, 2)}, эргэц ${nf(k.turn, 2)} удаа (30 хоногт).<br>`
      + `Төсвийн үлдэгдэл ${esc(money(+P.bud * 1e6 - k.spent))}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) {
    calc(); const d = td(), k = skKpi(it, S, d); draw3d(d, !now && d > shown && d > 0); shown = d; board(k, d); chart(); ui(k); X.result(d >= SK.D ? verdict(k) : null);
    if (now) { K.settle(); TRK.g.position.set(5.9, Y0, 2.1); }
  }
  const runBtn = () => X.act("run", { n: run ? "Түр зогсоох" : "30 хоногийг тоглуулах", on: run, icon: run ? "pause" : "play" });
  const syncSl = () => { const E = eff()[sel()]; X.setParam("mn", E[0]); X.setParam("mx", E[1]); };
  return {
    title: "Дэлгүүрийн нөөц: min–max бодлого ба GMROI",
    goal: "Арван хоёр барааны <b>захиалах цэг (min)</b> ба <b>дээд түвшин (max)</b>-ийг тохируулж 30 хоногт тавиур хоосрохгүй, хорогдол бага, нөөцөд оруулсан мөнгөний өгөөж (GMROI) өндөр байхыг зорино.",
    kit: ["12 нүдтэй тавиур — дээд эгнээ түргэн мууддаг (шар = хугацаа дөхсөн, улаан = хоосон)", "Арын агуулах (тавиурт багтаагүй бараа)", "Хүргэлтийн машин", "Нөөцийн самбар"],
    theory: "<p><b>Нөөцийн байрлал</b> IP = гарт байгаа + замд яваа захиалга. Өдрийн эцэст IP ≤ min бол max хүртэл захиална: Q = ⌈(max − IP) / баглаа⌉·баглаа. "
      + "Замд яваа захиалгыг тооцохгүй бол дараагийн өдөр дахин (давхар) захиална.</p><p><b>Автомат бодлого:</b> min = d·L + z·σ·√L — хүргэх хугацааны дундаж эрэлт ба аюулгүйн нөөц "
      + "(z = 1.65 ≈ 95 % үйлчилгээний түвшин). Түргэн мууддаг барааны багцыг FIFO-оор зарна; хадгалах хугацаа дуусвал хорогдол болно.</p>"
      + "<p><b>Үзүүлэлт:</b> эргэц = борлуулсан барааны өртөг / дундаж нөөц; <b>GMROI</b> = нийт ашиг / дундаж нөөцийн өртөг; тавиур дээр байх % = эрэлт бүрэн хангагдсан бараа-өдрийн хувь.</p>",
    steps: ["Бараа сонгож min, max-ийг тохируулаад «Min–max-ийг хэрэглэх» дарна.", "«30 хоногийг тоглуулах» эсвэл «1 өдөр»-өөр нөөцийн замналыг харна.",
      "«Томьёогоор бүгдийг» дарж z-ээс хамаарах автомат бодлоготой харьцуулна.", "Хямдрал ба худалдан авалтын төсвийн нөлөөг туршина.", "30 хоногийн дүгнэлт ба GMROI-г уншина."],
    params: [{ k: "sku", n: "Бараа", opts: SK.NM.map((n, i) => [i, `${i + 1}. ${n}`]), v: 0 }, { k: "mn", n: "Захиалах цэг (min)", u: "ш", min: 0, max: 200, step: 1, v: 30 },
      { k: "mx", n: "Дээд түвшин (max)", u: "ш", min: 0, max: 400, step: 1, v: 80 },
      { k: "pol", n: "Бодлого", opts: [["man", "Гараар (min–max)"], ["auto", "Автомат: min = d·L + z·σ·√L"]], v: "man" },
      { k: "z", n: "Үйлчилгээний түвшин z", min: 0, max: 3, step: 0.05, v: 1.65 }, { k: "md", n: "Хямдрал: дуусахын өмнөх өдөр −30 %", bool: true, v: false },
      { k: "bud", n: "Худалдан авалтын төсөв (30 хоног)", u: "сая ₮", min: 10, max: 50, step: 1, v: 32 }],
    actions: [{ k: "set", n: "Min–max-ийг хэрэглэх", icon: "check", pri: true }, { k: "auto", n: "Томьёогоор бүгдийг", icon: "zap" }, { k: "run", n: "30 хоногийг тоглуулах", icon: "play" },
      { k: "step", n: "1 өдөр", icon: "timer" }, { k: "new", n: "Шинэ эрэлт", icon: "shuffle" }],
    chart: { x: "Өдөр", y: "Нөөц, ш", type: "line", series: [{ n: "Гарт байгаа нөөц" }, { n: "Нөөцийн байрлал" }, { n: "Эрэлт" }] },
    cols: ["Бодлого", "z", "Хямдрал", "Тавиур дээр, %", "Алдсан, ш", "Хорогдол, ш", "GMROI", "Цэвэр, сая ₮"],
    view: B.stage(16, 7.2, { h: 4.2 }),
    reset() { build(seed0()); t = 0; run = false; runBtn(); syncSl(); shown = -1; draw(true); },
    onParam(k) {
      if (k === "sku") syncSl();
      if (k === "mn" || k === "mx") { X.step(0); ui(skKpi(it, S, td())); return; }
      if (k === "pol" || k === "z") { X.step(2); syncSl(); } if (k === "md" || k === "bud") X.step(3); draw(false);
    },
    onAction(k) {
      if (k === "set") { const i = sel(); pol[i] = skFix([P.mn, P.mx], pol[i]); if (P.pol === "auto") X.setParam("pol", "man"); syncSl(); X.step(0); draw(false);
        X.note(`${it[i].n}: min ${pol[i][0]}, max ${pol[i][1]}`); }
      else if (k === "auto") { pol = it.map((q) => skAuto(q, +P.z)); X.setParam("pol", "man"); syncSl(); X.step(2); draw(false); X.note(`Томьёогоор (z = ${nf(+P.z, 2)}) 12 барааны min–max тавив`); }
      else if (k === "run") { if (td() >= SK.D) { t = 0; shown = -1; } run = !run; runBtn(); X.step(1); draw(false); }
      else if (k === "step") { run = false; runBtn(); t = Math.min(SK.D, td() + 1); X.step(1); draw(false); }
      else if (k === "new") { build(seed0()); t = 0; run = false; runBtn(); syncSl(); shown = -1; draw(true); }
      if (td() >= SK.D && k !== "new") { X.step(4); if (k === "run" || k === "step") { const q = skKpi(it, S, SK.D);
        X.row([P.pol === "auto" ? "автомат" : "гар", +P.z, P.md ? "тийм" : "үгүй", +(q.osa * 100).toFixed(1), q.lost, q.shr, +q.gmroi.toFixed(2), +(q.net / 1e6).toFixed(2)]); } }
    },
    tick(dt) { if (!run) return; t = Math.min(SK.D, t + dt * 2.5); if (t >= SK.D) { run = false; runBtn(); X.step(4); const q = skKpi(it, S, SK.D);
      X.row([P.pol === "auto" ? "автомат" : "гар", +P.z, P.md ? "тийм" : "үгүй", +(q.osa * 100).toFixed(1), q.lost, q.shr, +q.gmroi.toFixed(2), +(q.net / 1e6).toFixed(2)]); }
      if (td() !== shown) draw(false); },
    read() {
      const d = td(), k = skKpi(it, S, d);
      return [["Өдөр", `${d} / ${SK.D}`], ["Тавиур дээр байх", pct(k.osa)], ["Алдсан борлуулалт", money(k.lostV)], ["Хорогдол", money(k.shrV)],
        ["Эргэц (30 хоногт)", nf(k.turn, 2), "удаа"], ["GMROI", nf(k.gmroi, 2)], ["Төсвийн үлдэгдэл", money(+P.bud * 1e6 - k.spent)]];
    },
    busy: () => run,
    snap: () => ({ seed, pol: pol.map((p) => [p[0], p[1]]), t: +t.toFixed(4), run }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okSeed(s.seed); if (sd && sd !== seed) build(sd);
      if (Array.isArray(s.pol) && s.pol.length === SK.N) pol = s.pol.map((p, i) => skFix(Array.isArray(p) ? p : [], pol[i]));
      t = clamp(fin(+s.t), 0, SK.D); run = !!s.run && t < SK.D; runBtn(); shown = td(); draw(true);
    },
  };
};
M.stock.model = { SK, items: skItems, auto: skAuto, demand: skDemand, sim: skSim, kpi: skKpi };

/* ======================= chain — сүлжээ дэлгүүр, Хаффын загвар [Т] =======================
   Хот: 12 хороолол (хүн ам 8–24 мянга, орлогын индекс 0.7–1.4), 10 боломжит байршил (түрээс хорооллын орлогоос). Хороолол k-ийн жилийн худалдан авалт
   V_k = хүн ам·0.6 сая ₮·орлого·1.02^t. P_ks = A_s·d_ks^−1.8 / (Σ A·d^−1.8 + уламжлалт худалдаа A₀ = 700 (d₀ = 1 км)); A = талбай^0.8·(үнэ/100)^−2.2·нэр төрөл·
   (1 + 0.08·ln(1 + промо/20))·(өөрийн брэнд 25 %-иас дээш бол буурна); шинэ салбар эхний жилдээ 0.85. Нийт ашгийн хувь = 1 − 0.78/(үнэ/100) + 0.1·өөрийн брэнд ± нэр төрөл.
   Зардал (сая ₮/м²/жил): түрээс 0.22–0.6, ажилтан 0.7·нэр төрөл, бусад 0.35; хөрөнгө оруулалт 2 сая ₮/м² (10 жилээр элэгдэнэ). Мөнгө < 0 → 12 %-ийн яаралтай зээл.
   Нэг байршилд хоёр сүлжээ зэрэг нээвэл хоёулаа нээгдэнэ (step-ийн дүрэм) — Хаффын загвар тэднийг зэрэгцээ салбар гэж үзнэ. */
const CH = { N: 6, LAM: 1.8, SPC: 1, A0: 700, D0: 1, STAFF: 0.55, OTH: 0.25, CAPEX: 2, LIFE: 10, IR: 0.12, GROW: 0.02,
  AS: [["Өргөн", 1.15, 1.1, -0.01], ["Стандарт", 1, 1, 0], ["Хязгаарлагдмал", 0.84, 0.9, 0.015]], P0: { site: 0, area: 800, price: 100, as: 1, promo: 30, ob: 15 },
  XY: Array.from({ length: 12 }, (_, k) => [+(-5.6 + (k % 4) * 3.73).toFixed(2), +(-1.55 + Math.floor(k / 4) * 2.1).toFixed(2)]) }; // хорооллын төв (км = нэгж), байршил тогтмол
const chFix = (d) => { const f = (k, a, b, s = 1) => clamp(Math.round(fin(+d?.[k], CH.P0[k]) / s) * s, a, b);
  return { site: f("site", 0, 10), area: f("area", 300, 1500, 100), price: f("price", 90, 110), as: f("as", 0, 2), promo: f("promo", 0, 200, 5), ob: f("ob", 0, 40) }; };
function chInit(R) {
  const ds = CH.XY.map(([x, z]) => ({ x, z, pop: R.int(8, 24), inc: +(0.7 + 0.7 * R()).toFixed(2) }));
  const sites = R.shuffle([...Array(12).keys()]).slice(0, 10).map((k) => { const d = ds[k];
    return { k, x: +(d.x + (R() - 0.5) * 1.6).toFixed(2), z: +(d.z + (R() - 0.5) * 0.7).toFixed(2), rent: +(0.22 + 0.3 * (d.inc - 0.7) / 0.7 + 0.08 * R()).toFixed(3) }; })
    .sort((a, b) => a.z - b.z || a.x - b.x);
  const s0 = R.shuffle([...Array(10).keys()]).slice(0, 4);
  return { ds, sites, fl: [], tm: TN.map((_, i) => ({ st: [{ s: s0[i], a: 800, y0: -1, cx: 800 * CH.CAPEX, last: 0, cur: 0 }], cash: 1500, debt: 0, inv: 800 * CH.CAPEX, cum: 0, roi: 0 })) };
}
const chA = (q, d, s, t) => s.a ** 0.8 * (d.price / 100) ** -2.2 * CH.AS[d.as][1] * (1 + 0.08 * Math.log(1 + d.promo / 20)) * (1 - 0.6 * Math.max(0, d.ob / 100 - 0.25)) * (s.y0 === t ? 0.85 : 1);
const chDist = (w, k, s) => Math.hypot(w.ds[k].x - w.sites[s].x, w.ds[k].z - w.sites[s].z);
// AI — өмнөх жилийн world-оос: шинэ салбарын «боломж» = хороолол бүрт 1000 м² салбар нэмэхэд татах худалдан авалт (бусдын татах хүчийг 1.0 гэж үзнэ)
function chPot(w, j, area) {
  let v = 0; const An = area ** 0.8;
  w.ds.forEach((dd, k) => { let all = CH.A0 / CH.D0 ** CH.LAM; w.tm.forEach((q) => q.st.forEach((s) => { all += s.a ** 0.8 / Math.max(0.3, chDist(w, k, s.s)) ** CH.LAM; }));
    const mine = An / Math.max(0.3, chDist(w, k, j)) ** CH.LAM; v += dd.pop * dd.inc * mine / (all + mine); });
  return v;
}
function chAI(w, t, i, R) {
  const q = w.tm[i], TY = [null, { area: 1000, price: 97, as: 1, promo: 40, ob: 20, ev: 1, f: () => 1 }, { area: 1400, price: 105, as: 0, promo: 60, ob: 10, ev: 2, f: (s) => w.ds[s.k].inc },
    { area: 500, price: 93, as: 2, promo: 20, ob: 35, ev: 1, f: (s) => 0.4 / s.rent }][i], d = { ...TY, site: 0 };
  d.area = TY.area + 100 * R.int(-1, 1);
  if ((t + i) % TY.ev === 0 && q.cash > d.area * CH.CAPEX * 0.5 && q.roi > -0.05) {
    let b = -1, bv = -Infinity; w.sites.forEach((s, j) => { const v = chPot(w, j, d.area) * TY.f(s) * (1 + 0.04 * R.g()); if (v > bv) { bv = v; b = j; } }); d.site = b + 1;
  }
  return d;
}
function chStep(w, D, t, R) {
  const g = (1 + CH.GROW) ** t * clamp(1 + 0.02 * R.g(), 0.95, 1.05), msg = [], ST = [];
  w.tm.forEach((q, i) => { const d = D[i]; q.capex = 0; if (d.site > 0) { const cx = d.area * CH.CAPEX; q.st.push({ s: d.site - 1, a: d.area, y0: t, cx, last: 0, cur: 0 }); q.capex = cx; q.inv += cx; } });
  for (let j = 1; j <= 10; j++) { const who = D.map((d, i) => (d.site === j ? i : -1)).filter((i) => i >= 0); if (who.length > 1)
    msg.push(`${j}-р байршилд ${who.map((i) => TN[i]).join(", ")} зэрэг нээв — бүгд ажиллана`); }
  w.tm.forEach((q, i) => q.st.forEach((s) => { s.last = s.cur; s.cur = 0; ST.push({ i, s, A: chA(q, D[i], s, t) }); }));
  const fl = w.ds.map(() => [-1, -1, 0]);
  w.ds.forEach((dd, k) => {
    const V = dd.pop * 1000 * CH.SPC * dd.inc * g, sh = huff([...ST.map((x) => x.A), CH.A0], [...ST.map((x) => chDist(w, k, x.s.s)), CH.D0], CH.LAM);
    ST.forEach((x, n) => { x.s.cur += V * sh[n] * D[x.i].price / 100; if (V * sh[n] > fl[k][2]) fl[k] = [x.i, x.s.s, +(V * sh[n]).toFixed(1)]; });
  });
  w.fl = fl; const tot = ST.reduce((a, x) => a + x.s.cur, 0), out = [];
  w.tm.forEach((q, i) => {
    const d = D[i], AS = CH.AS[d.as], sales = q.st.reduce((a, s) => a + s.cur, 0), ar = q.st.reduce((a, s) => a + s.a, 0), mg = 1 - 0.78 / (d.price / 100) + 0.1 * d.ob / 100 + AS[3];
    const old = q.st.filter((s) => s.y0 < t && s.last > 0), comp = old.length ? old.reduce((a, s) => a + s.cur, 0) / old.reduce((a, s) => a + s.last, 0) - 1 : null;
    const gm = sales * mg, rent = q.st.reduce((a, s) => a + s.a * w.sites[s.s].rent, 0), staff = ar * CH.STAFF * AS[2], oth = ar * CH.OTH, dep = q.st.reduce((a, s) => a + s.cx / CH.LIFE, 0);
    const int = q.debt * CH.IR, op = gm - rent - staff - oth - d.promo - dep - int; let cash = q.cash + op + dep - q.capex, debt = q.debt, em = 0;
    if (cash < 0) { em = -cash; debt += em; cash = 0; } else if (debt > 0) { const r = Math.min(cash, debt); debt -= r; cash -= r; }
    Object.assign(q, { cash, debt, cum: q.cum + op, roi: op / q.inv });
    out.push({ site: d.site, area: d.area, price: d.price, sales, ar, spm: ar > 0 ? sales / ar : 0, comp, gm: sales > 0 ? gm / sales : 0, gmv: gm, share: tot > 0 ? sales / tot : 0.25, rent, staff, oth,
      promo: d.promo, dep, int, op, roi: q.roi, cum: q.cum, cash, debt, nst: q.st.length, capex: q.capex });
    if (em > 0.5) msg.push(`${TN[i]}: мөнгө дутаж ${money(em * 1e6)} яаралтай зээл (12 %)`);
  });
  return { world: w, out, msg };
}

M.chain = (X, K, B) => {
  const G = game({ rounds: CH.N, teams: TN, init: chInit, fix: chFix, ai: chAI, step: chStep }), M6 = (v) => money(v * 1e6), M6s = (v) => money(v * 1e6, "");
  const KP = [{ k: "cum", n: "Хуримтлагдсан ашиг", s: "Оноо", f: M6s, u: "сая ₮" }, { k: "share", n: "Зах зээлийн хувь (сүлжээнүүдийн дунд)", s: "Хувь", f: (v) => pct(v), u: "%", cv: (v) => v * 100 },
    { k: "spm", n: "Борлуулалт / м²", s: "₮/м²", f: M6s, u: "сая ₮/м²" }, { k: "roi", n: "Хөрөнгийн өгөөж (ROI)", s: "ROI", f: (v) => pct(v), u: "%", cv: (v) => v * 100 },
    { k: "comp", n: "Хуучин салбаруудын өсөлт", s: "Өсөлт", f: (v) => pct(v), u: "%", cv: (v) => v * 100 }, { k: "gm", n: "Нийт ашгийн %", f: (v) => pct(v), u: "%", cv: (v) => v * 100 },
    { k: "sales", n: "Борлуулалт", f: M6s, u: "сая ₮" }];
  const R = B.round(G, { unit: "жил", kpis: KP, lead: "cum", show: ["share", "spm", "roi", "cum"], at: [0, 0, -3.3], w: 7.6, h: 3.4, y: 1.25, title: "Онооны самбар",
    row: (i) => { const o = G.hist[i].out[0]; return [i + 1, o.site || "—", o.site ? o.area : "—", o.price, o.nst, +(o.spm).toFixed(2), +(o.share * 100).toFixed(1), Math.round(o.op), Math.round(o.cum)]; } });
  const Mp = B.map({ cells: CH.XY.map((p, k) => ({ id: k, at: p, w: 3.5, d: 1.95, h: 0.05, c: "#e2e8f0" })) });
  const dl = CH.XY.map((p, k) => { const t = K.text(`${k + 1}-р хороолол`, { h: 0.2, size: 48, color: "#334155" }); t.rotation.x = -Math.PI / 2; K.put(t, p[0] - 0.95, 0.06, p[1] - 0.72); return t; });
  const pads = Array.from({ length: 10 }, (_, j) => { const t = K.text(String(j + 1), { h: 0.4, size: 56, color: "#ffffff", bg: "#334155" }); t.rotation.x = -Math.PI / 2; K.put(t); return t; });
  const box = K.inst(K.boxGeo(), 32), flow = K.inst(K.rodGeo(), 12, { glow: true }), OFF = [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]];
  const kpiOf = () => (KP.find((q) => q.k === X.p.kpi) ? X.p.kpi : "cum"), rankMe = () => G.rank("cum").indexOf(0) + 1;
  function draw3d() {
    const w = G.world, hOf = (k) => 0.05 + w.ds[k].pop / 120, mx = Math.max(1, ...w.fl.map((f) => f[2]));
    w.ds.forEach((d, k) => { Mp.set(k, { h: hOf(k), c: KIT.mixc("#f1f5f9", "#93c5fd", (d.inc - 0.7) / 0.7) }); dl[k].position.y = hOf(k) + 0.01; });
    w.sites.forEach((s, j) => pads[j].position.set(s.x, hOf(s.k) + 0.012, s.z));
    let n = 0; w.tm.forEach((q, i) => q.st.forEach((s) => { if (n >= 32) return; const p = w.sites[s.s], o = OFF[i]; box.set(n, p.x + o[0], hOf(p.k), p.z + o[1], 0.42, 0.2 + s.a / 1500 * 0.9, 0.42);
      box.color(n, TEAM[i]); n++; }));
    for (let j = n; j < 32; j++) box.hide(j);
    w.ds.forEach((d, k) => { const f = w.fl[k]; if (!f || f[0] < 0) { flow.hide(k); return; } const p = w.sites[f[1]], o = OFF[f[0]];
      flow.seg(k, [d.x, hOf(k) + 0.06, d.z], [p.x + o[0], hOf(p.k) + 0.12, p.z + o[1]], 0.025 + 0.06 * f[2] / mx); flow.color(k, TEAM[f[0]]); });
  }
  function ui() {
    const w = G.world, q = w.tm[0], o = G.out()?.[0], P = X.p;
    let h = `<p style="margin:0 0 4px"><b>Төлөвлөж буй шийдвэр:</b> ${P.site > 0 ? `${P.site}-р байршилд ${nfi(P.area)} м² салбар (хөрөнгө оруулалт ${esc(M6(P.area * CH.CAPEX))},`
      + ` түрээс ${esc(M6(P.area * w.sites[P.site - 1].rent))}/жил)` : "шинэ салбаргүй"}; үнийн индекс ${P.price}, ${esc(CH.AS[P.as][0].toLowerCase())} нэр төрөл.</p>`;
    h += `<table style="width:100%;border-collapse:collapse;font-size:12px"><caption style="text-align:left;font-weight:800">Боломжит байршил (түрээс, сая ₮/м²/жил)</caption>`
      + `<tr style="text-align:left"><th>#</th><th>Хороолол</th><th>Хүн ам</th><th>Орлого</th><th>Түрээс</th><th>Салбарууд</th></tr>`
      + w.sites.map((s, j) => { const who = w.tm.map((t2, i) => t2.st.filter((x) => x.s === j).length ? TN[i] : "").filter(Boolean).join(", ");
        return `<tr${+P.site === j + 1 ? ' style="background:#fef9c3"' : ""}><td>${j + 1}</td><td>${s.k + 1}</td><td>${w.ds[s.k].pop} мян</td><td>${nf(w.ds[s.k].inc, 2)}</td>`
          + `<td>${nf(s.rent, 2)}</td><td>${esc(who || "—")}</td></tr>`; }).join("") + "</table>";
    if (o) h += tb(`${G.t}-р жилийн тайлан (Та, ${q.st.length} салбар, ${nfi(o.ar)} м²)`, [tr("Борлуулалт", M6(o.sales)), tr("Нийт ашиг", M6(o.gmv)), tr("Түрээс", M6(-o.rent)), tr("Ажилтан", M6(-o.staff)),
      tr("Бусад зардал", M6(-o.oth)), tr("Промо", M6(-o.promo)), tr("Элэгдэл", M6(-o.dep)), tr("Хүү", M6(-o.int)), tr("Үйл ажиллагааны ашиг", M6(o.op), 1),
      tr("Хуучин салбаруудын өсөлт", o.comp == null ? "—" : pct(o.comp)), tr("Мөнгө / яаралтай зээл", `${M6(o.cash)} / ${M6(o.debt)}`)]);
    if (o) h += `<p style="margin:4px 0 0;font-size:12px">${q.st.map((s, j) => `${j + 1}) ${s.s + 1}-р байршил, ${nfi(s.a)} м²: ${esc(M6(s.cur))}`
      + (s.last > 0 ? ` (${sgn((s.cur / s.last - 1) * 100, 0)} %)` : "")).join("<br>")}</p>`;
    K.ui(h);
  }
  function verdict() {
    const H = G.hist, me = H.map((x) => x.out[0]), last = me[me.length - 1], rk = rankMe(), ld = G.rank("cum")[0], opened = me.filter((o) => o.site > 0).length;
    const cm = me.filter((o) => o.comp != null), cAvg = cm.length ? cm.reduce((a, o) => a + o.comp, 0) / cm.length : 0, spm = last.spm, s0 = me[0].spm;
    let why;
    if (opened >= 3 && cAvg < -0.03) why = `${opened} шинэ салбар нээсэн ч хуучин салбаруудын борлуулалт дунджаар ${pct(cAvg)} өөрчлөгдсөн — шинэ салбарууд ойр хорооллын өөрийн`
      + ` худалдан авагчийг булааж (Хаффын P_ij-ийн хуваагчид өөрийн салбар нэмэгдсэн), м²-ийн борлуулалт ${M6(s0)}-аас ${M6(spm)} болсон.`;
    else if (last.roi < 0.05) why = `хөрөнгө оруулалт (${M6(H.reduce((a, x) => a + x.out[0].capex, 0))}) ба түрээсийн зардал м²-ийн борлуулалтаас (${M6(spm)}) давсан —`
      + ` талбайг багасгах эсвэл түрээс багатай, хүн ам ихтэй байршил сонго.`;
    else why = `м²-ийн борлуулалт ${M6(spm)}, нийт ашгийн хувь ${pct(last.gm)} — үнийн индекс ${last.price} нь татах хүчийг (үнэ)^−2.2-оор,`
      + ` ахиу ашгийг 1 − 0.78/(үнэ/100)-аар тодорхойлж, ROI ${pct(last.roi)} болов.`;
    return `<b>6 жил дууслаа: ${rk}-р байр.</b> Хуримтлагдсан ашиг ${esc(M6(last.cum))}${rk > 1 ? ` (тэргүүлэгч ${TN[ld]}: ${esc(M6(G.out()[ld].cum))})` : ""}.<br>`
      + `${last.nst} салбар, сүлжээнүүдийн дундах хувь ${pct(last.share)}, ROI ${pct(last.roi)}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) { draw3d(); R.sync(kpiOf()); ui(); X.result(G.done ? verdict() : null); if (now) K.settle(); }
  return {
    title: "Сүлжээ дэлгүүр: байршил ба Хаффын загвар",
    goal: "Дөрвөн сүлжээ 12 хорооллын хотод 6 жил өрсөлдөнө. Шинэ салбарын <b>байршил, талбай</b>, үнэ, нэр төрөл, промо, өөрийн брэндийн шийдвэрээр <b>хуримтлагдсан ашгаар</b> тэргүүлэхийг зорино.",
    kit: ["Хотын зураглал: 12 хороолол (өндөр = хүн ам, цэнхэр = орлого)", "10 боломжит байршил (дугаартай)", "4 сүлжээний салбар (өнгө = сүлжээ, өндөр = талбай)",
      "Хороолол бүрийн гол худалдан авагчийн урсгал", "Онооны самбар"],
    theory: "<p><b>Хаффын загвар:</b> P<sub>ij</sub> = A<sub>j</sub>·d<sub>ij</sub><sup>−λ</sup> / Σ<sub>k</sub> A<sub>k</sub>·d<sub>ik</sub><sup>−λ</sup>, λ = 1.8. "
      + "Татах хүч A = талбай<sup>0.8</sup>·(үнэ/100)<sup>−2.2</sup>·нэр төрөл·промо; хуваагчид уламжлалт худалдаа (A₀ = 700, d₀ = 1 км) орно.</p>"
      + "<p><b>Булаалт:</b> өөрийн шинэ салбар хуваагчийг өсгөж хуучин салбаруудын хувийг бууруулна — хуучин салбаруудын өсөлт (харьцуулж болох борлуулалт) үүнийг илтгэнэ.</p>"
      + "<p><b>Ашиг:</b> нийт ашгийн хувь = 1 − 0.78/(үнэ/100) + 0.1·өөрийн брэнд; зардал = түрээс + ажилтан (0.7 сая ₮/м²) + бусад (0.35) + промо + элэгдэл (2 сая ₮/м² / 10 жил). "
      + "ROI = үйл ажиллагааны ашиг / нийт хөрөнгө оруулалт.</p>",
    steps: ["Байршлын хүснэгтээс хүн ам ихтэй, түрээс боломжийн байршил ба талбайг сонгоно.", "«Үеийг явуулах» дарж жилийг тоглуулаад онооны самбар, тайланг уншина.",
      "Графикийн үзүүлэлтийг (м²-ийн борлуулалт, ROI …) сольж өрсөлдөгчидтэй харьцуулна.", "Шинэ салбар нээсний дараах хуучин салбаруудын өсөлтөөр булаалтыг шалгана.",
      "«Буцаах»-аар өөр байршил туршина.", "6 жилийг дуусгаж дүгнэлтийг уншина."],
    params: [{ k: "site", n: "Шинэ салбарын байршил", opts: [[0, "Үгүй"], ...Array.from({ length: 10 }, (_, j) => [j + 1, `${j + 1}-р байршил`])], v: 0 },
      { k: "area", n: "Талбай", u: "м²", min: 300, max: 1500, step: 100, v: 800 }, { k: "price", n: "Үнийн индекс", min: 90, max: 110, step: 1, v: 100 },
      { k: "as", n: "Нэр төрөл", opts: CH.AS.map((a, i) => [i, a[0]]), v: 1 }, { k: "promo", n: "Промо", u: "сая ₮/жил", min: 0, max: 200, step: 5, v: 30 },
      { k: "ob", n: "Өөрийн брэнд", u: "%", min: 0, max: 40, step: 1, v: 15 }, { k: "kpi", n: "Графикийн үзүүлэлт", opts: KP.map((q) => [q.k, q.n]), v: "cum" }],
    actions: R.actions,
    chart: { x: "Жил (1–6)", y: "Хуримтлагдсан ашиг, сая ₮", type: "both", series: TN.map((n, i) => ({ n, c: TEAM[i] })), xr: [1, CH.N] },
    cols: ["Жил", "Байршил", "Талбай, м²", "Үнэ", "Салбар", "Борл./м², сая₮", "Хувь, %", "Ашиг, сая₮", "Хуримт., сая₮"],
    view: B.stage(16, 7.4, { h: 4.6 }),
    reset() { G.reset(seed0()); draw(true); },
    onParam(k) { if (k === "kpi") { R.chart(kpiOf()); X.step(2); } else { X.step(0); ui(); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const P = X.p, o = G.play({ site: P.site, area: P.area, price: P.price, as: P.as, promo: P.promo, ob: P.ob })[0]; X.step(0); X.step(1);
        if (G.hist.some((x) => x.out[0].site > 0) && o.comp != null) X.step(3); if (G.done) X.step(5);
        if (P.site > 0) X.setParam("site", 0); draw(false); X.note(`${G.t}-р жил: борлуулалт ${M6(o.sales)}, ашиг ${M6(o.op)}, байр ${rankMe()}/4`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах жил алга"); return; } X.step(4); draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    read() {
      const q = G.world.tm[0], o = G.out()?.[0];
      return [["Жил", `${G.t} / ${CH.N}`], ["Хуримтлагдсан ашиг", M6(q.cum)], ["Салбар", `${q.st.length}`], ["Борлуулалт / м²", o ? M6(o.spm) : "—"],
        ["Зах зээлийн хувь", o ? pct(o.share) : "—"], ["ROI", o ? pct(o.roi) : "—"], ["Байр", G.t ? `${rankMe()} / 4` : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else R.chart(kpiOf()); },
  };
};
M.chain.model = { CH, fix: chFix, init: chInit, ai: chAI, step: chStep, teams: TN };

/* ======================= store — дэлгүүрийн менежер, 8 долоо хоног [Т] =======================
   «Та» ба «Жишиг» (тогтмол сайн дадал: үнэ 100, ажилтныг урсгалд хувь тэнцүүлж, хорогдлын хяналттай) ижил зах зээл, ижил шуугиантай.
   Үнийн имиж PI = Σ w_k·үнэ_k/100 (гол нэрийн бараа w = 0.7); имиж′ = 0.5·имиж + 0.5·PI^−2 (хэрэглэгч аажим мэдэрнэ). Сурталчилгаа G = 0.5·G₋₁ + зардал.
   Хөл хөдөлгөөн = 6 000·улирал·имиж·(1 + 0.12·ln(1 + G/0.8))·шуугиан; цагийн бүсэд 25/35/40 %. Бүс бүрийн хөрвөлт = c₀(үйлчилгээ)·r/(r + 3)·бэлэн байдал,
   r = ажилтны цаг / (урсгал/100) — хотгор функц тул ижил нийт цагийг урсгалтай пропорциональ хуваахад хөрвөлт хамгийн их. Бэлэн байдал = 0.9 + 0.08·(1 − e^(−H/300)).
   Нэг гүйлгээний бараа_k = 6·жин_k·(үнэ_k/100)^ε_k (ε: гол нэрийн −2.5, бусад −1.2); өртөг суурь үнийн 75 %. Хорогдол борлуулалтын 2.5 % (хяналттай 1 % + 1.2 сая ₮). */
const SO = { N: 8, BASE: 6000, SEA: [0.96, 1, 0.98, 1.04, 1.08, 1, 1.06, 1.14], BAND: [0.25, 0.35, 0.4], BN: ["Өглөө", "Өдөр", "Орой"], R0: 3, ITEMS: 6,
  CAT: ["Гол нэрийн бараа", "Хүнсний бусад", "Ахуйн бараа", "Бэлэн хоол"], SW: [0.35, 0.3, 0.2, 0.15], EL: [-2.5, -1.2, -1.2, -1.2], IW: [0.55, 0.15, 0.15, 0.15],
  P0: [2500, 3500, 5000, 4200], C0: [0.74, 0.79, 0.83], WAGE: [7000, 8000, 9500], SVC: ["Энгийн", "Стандарт", "Дээд"], STAFF0: 2e6, RENT: 5e6, SHRC: 1.2e6, TGT: 4.5e6,
  D0: { k1: 100, k2: 100, k3: 100, k4: 100, hm: 150, hd: 150, he: 150, svc: 1, shr: 0, adv: 0.8 }, BM: { k1: 100, k2: 100, k3: 100, k4: 100, hm: 120, hd: 170, he: 190, svc: 1, shr: 1, adv: 0.8 } };
const soFix = (d) => { const f = (k, a, b, s = 1) => clamp(Math.round(fin(+d?.[k], SO.D0[k]) / s) * s, a, b);
  return { k1: f("k1", 85, 115), k2: f("k2", 85, 115), k3: f("k3", 85, 115), k4: f("k4", 85, 115), hm: f("hm", 40, 400, 5), hd: f("hd", 40, 400, 5), he: f("he", 40, 400, 5), svc: f("svc", 0, 2),
    shr: f("shr", 0, 1), adv: +clamp(Math.round(fin(+d?.adv, SO.D0.adv) * 10) / 10, 0, 5).toFixed(1) }; };
const soInit = () => ({ tm: [0, 1].map(() => ({ img: 1, ad: 1.6, cum: 0 })) });
// имижийн хөл хөдөлгөөнд үзүүлэх нөлөө тэгш бус: үнэ өсөхөд PI^−5 (огцом алдагдал), буурахад 1 + 1.2·(1 − PI) (өрсөлдөгч дагаж буулгадаг тул хязгаартай)
const soImg = (PI) => (PI >= 1 ? PI ** -5 : 1 + 1.2 * (1 - PI));
// нэг долоо хоногийн загвар (цэвэр; q-г өөрчилнө): ✓ шалгуурт ч ашиглана
function soWeek(q, d, t, nz) {
  const ix = [d.k1, d.k2, d.k3, d.k4].map((v) => v / 100), PI = ix.reduce((a, v, k) => a + SO.IW[k] * v, 0); q.img = 0.5 * q.img + 0.5 * soImg(PI); q.ad = 0.5 * q.ad + d.adv;
  const traffic = SO.BASE * SO.SEA[t % SO.N] * q.img * (1 + 0.12 * Math.log(1 + q.ad / 0.8)) * nz, H = d.hm + d.hd + d.he, avail = 0.9 + 0.08 * (1 - Math.exp(-H / 300)), hb = [d.hm, d.hd, d.he];
  let trx = 0, cov = 0; const cb = SO.BAND.map((s, b) => { const T = traffic * s, r = hb[b] / (T / 100), f = r / (r + SO.R0), c = SO.C0[d.svc] * f * avail; cov += s * f; trx += T * c; return c; });
  const it = SO.SW.map((s, k) => SO.ITEMS * s * ix[k] ** SO.EL[k] * (d.svc === 2 ? 1.05 : 1)), ipt = it.reduce((a, v) => a + v, 0);
  const basket = it.reduce((a, v, k) => a + v * SO.P0[k] * ix[k], 0), gmT = it.reduce((a, v, k) => a + v * SO.P0[k] * (ix[k] - 0.75), 0), sales = trx * basket;
  const shrink = sales * (d.shr ? 0.01 : 0.025), labor = H * SO.WAGE[d.svc] + SO.STAFF0, ctrl = d.shr ? SO.SHRC : 0, adv = d.adv * 1e6, gm = trx * gmT;
  const profit = gm - shrink - labor - SO.RENT - ctrl - adv, nps = clamp(-30 + 60 * cov + 10 * d.svc + 150 * (avail - 0.9) - 60 * (PI - 1), -100, 100);
  return { traffic, conv: traffic > 0 ? trx / traffic : 0, cb, trx, basket, ipt, sales, gm, shrink, labor, ctrl, adv, profit, nps, spl: sales / H, H, PI, avail, cov };
}
function soStep(w, D, t, R) {
  const nz = clamp(1 + 0.04 * R.g(), 0.9, 1.1), out = [], msg = [];
  w.tm.forEach((q, i) => { const o = soWeek(q, D[i], t, nz); q.cum += o.profit; out.push({ ...o, cum: q.cum, gap: o.profit - SO.TGT }); });
  const a = out[0], b = out[1]; if (a.conv < b.conv - 0.02) msg.push(`Хөрвөлт жишгээс ${nf((b.conv - a.conv) * 100, 1)} пунктээр бага — оргил цагт ажилтан хүрэлцэхгүй байж магадгүй`);
  if (a.profit < SO.TGT) msg.push(`Ашиг зорилтоос ${money(SO.TGT - a.profit)}-өөр дутуу`);
  return { world: w, out, msg };
}

M.store = (X, K, B) => {
  const TS = ["Та", "Жишиг"], G = game({ rounds: SO.N, teams: TS, init: soInit, fix: soFix, ai: () => ({ ...SO.BM }), step: soStep }), Y0 = 0.12;
  const KP = [{ k: "cum", n: "Хуримтлагдсан ашиг", s: "Оноо", f: (v) => money(v, ""), u: "₮" }, { k: "conv", n: "Хөрвөлт", s: "Хөрвөлт", f: (v) => pct(v), u: "%", cv: (v) => v * 100 },
    { k: "basket", n: "Сагсны дүн", s: "Сагс", f: (v) => money(v, ""), u: "₮" }, { k: "nps", n: "NPS", s: "NPS", f: (v) => nf(v, 0), u: "оноо" },
    { k: "traffic", n: "Хөл хөдөлгөөн", f: (v) => nfi(v), u: "хүн" }, { k: "ipt", n: "Нэг гүйлгээний барааны тоо", f: (v) => nf(v, 2), u: "ш" },
    { k: "spl", n: "Хөдөлмөрийн цагийн борлуулалт", f: (v) => money(v, ""), u: "₮/цаг" }, { k: "profit", n: "Долоо хоногийн ашиг", f: (v) => money(v, ""), u: "₮" }];
  const R = B.round(G, { unit: "долоо хоног", kpis: KP, lead: "cum", show: ["conv", "basket", "nps", "cum"], at: [3.75, 0, -3.05], w: 7.6, h: 3.3, y: 1.1, title: "Дэлгүүр ба жишиг",
    row: (i) => { const o = G.hist[i].out[0], d = G.hist[i].dec[0]; return [i + 1, d.k1, d.hm + d.hd + d.he, nfi(o.traffic), +(o.conv * 100).toFixed(1), Math.round(o.basket), +o.nps.toFixed(0),
      +(o.profit / 1e6).toFixed(2)]; } });
  // 3D: дэлгүүрийн зүсэлт — тавиурууд, касс, худалдан авагч (цагийн бүсээр), ажилтан
  K.put(K.plate(16, 7.2, "#e7e2d8")); K.put(B.zone(8.6, 5.6, "#f1f5f9", "Худалдааны танхим"), -3.4, Y0, 0.4);
  [-6.2, -3.4, -0.6].forEach((x) => { K.put(B.shelf({ w: 2.2, h: 1.6, levels: 3, c: "#94a3b8" }), x, Y0, -1.6); K.put(B.shelf({ w: 2.2, h: 1.3, levels: 2, c: "#a8a29e" }), x, Y0, 0.4); });
  // касс эргүүлсэн: кассчин камер талд (+z), худалдан авагчийн дараалал танхим талд (−z)
  [2.4, 5.3].forEach((x) => { K.put(B.counter({ w: 2.2, slots: 2 }), x, Y0, 1.75, Math.PI); K.put(B.till(), x - 0.55, Y0 + 0.95, 1.85, Math.PI); K.put(B.till(), x + 0.55, Y0 + 0.95, 1.85, Math.PI); });
  const cust = B.crowd(40, { palette: ["#2563eb", "#f97316", "#7c3aed", "#0891b2", "#db2777"] }), staff = B.crowd(12, { palette: ["#16a34a"] });
  const RP = rx(77), LN = [1.85, 2.95, 4.75, 5.85], SP = Array.from({ length: 40 }, (_, i) => (i % 3 === 2 ? [LN[Math.floor(i / 3) % 4], 0.95 - 0.45 * Math.floor(i / 12)]
    : [-7.3 + RP() * 7.6, RP() < 0.55 ? -1.15 + RP() * 0.9 : 0.85 + RP() * 0.4]));
  const STP = [[1.85, 2.5], [2.95, 2.5], [4.75, 2.5], [5.85, 2.5], [-6.2, -0.85], [-3.4, -0.85], [-0.6, -0.85], [-4.8, 1.0], [-2, 1.0], [-7.2, 1.0], [0.3, 1.0], [-5, -0.3]];
  const sign = K.text("Өглөө", { h: 0.42, size: 64, color: "#0f172a", bg: "#fde68a" }); K.put(sign, -3.4, 2.55, -1.75);
  let band = -1, ph = 0;
  const kpiOf = () => (KP.find((q) => q.k === X.p.kpi) ? X.p.kpi : "cum");
  const hrs = () => { const d = G.t ? G.hist[G.t - 1].dec[0] : soFix(X.p); return [d.hm, d.hd, d.he]; };
  function crowd(b, now) {
    band = b; const o = G.out()?.[0], tr0 = o ? o.traffic : SO.BASE, per = tr0 * SO.BAND[b] / 7 / 4, n = clamp(Math.round(per / 3), 2, 40), h = hrs()[b], ns = clamp(Math.round(h / 7 / 4 / 1.1), 1, 12);
    for (let i = 0; i < 40; i++) { if (i < n) cust.set(i, SP[i][0], SP[i][1], 0, i % 5); else cust.hide(i); }
    for (let i = 0; i < 12; i++) { if (i < ns) staff.set(i, STP[i][0], STP[i][1]); else staff.hide(i); }
    K.setText(sign, `${SO.BN[b]}: ~${nfi(per)} хүн/цаг, ${ns} ажилтан`); if (now) { cust.settle(); staff.settle(); }
  }
  function ui() {
    const P = soFix(X.p), H = P.hm + P.hd + P.he, sh = [P.hm, P.hd, P.he].map((v) => v / H), o = G.out(), d = G.t ? G.hist[G.t - 1].dec : null;
    let h = `<p style="margin:0 0 4px"><b>Ажилтны цаг:</b> нийт ${nfi(H)} цаг/долоо хоног — өглөө ${pct(sh[0], 0)}, өдөр ${pct(sh[1], 0)}, орой ${pct(sh[2], 0)}`
      + ` (урсгал 25/35/40 %). Үнийн имиж PI = ${nf(P.k1 / 100 * 0.7 + (P.k2 + P.k3 + P.k4) / 100 * 0.1, 3)}.</p>`;
    if (o) { const r3 = (n, f) => `<tr><td>${esc(n)}</td><td style="text-align:right">${esc(f(o[0]))}</td><td style="text-align:right;color:#64748b">${esc(f(o[1]))}</td></tr>`;
      h += `<table style="width:100%;border-collapse:collapse;margin:6px 0"><caption style="text-align:left;font-weight:800">${G.t}-р долоо хоног</caption>`
        + `<tr><th></th><th style="text-align:right">Та</th><th style="text-align:right">Жишиг</th></tr>`
        + [["Хөл хөдөлгөөн", (q) => nfi(q.traffic)], ["Хөрвөлт (өглөө/өдөр/орой)", (q) => q.cb.map((c) => nf(c * 100, 0)).join("/") + " %"], ["Гүйлгээ", (q) => nfi(q.trx)],
          ["Сагсны дүн", (q) => money(q.basket)], ["Нэг гүйлгээний бараа", (q) => nf(q.ipt, 2)], ["Борлуулалт", (q) => money(q.sales)], ["Нийт ашиг", (q) => money(q.gm)],
          ["Хорогдол", (q) => money(-q.shrink)], ["Хөдөлмөр", (q) => money(-q.labor)], ["Түрээс, бусад", () => money(-SO.RENT)], ["Хяналт + сурталчилгаа", (q) => money(-q.ctrl - q.adv)],
          ["Ашиг", (q) => money(q.profit)], ["NPS", (q) => nf(q.nps, 0)]].map(([n, f]) => r3(n, f)).join("") + "</table>";
      if (d) h += `<p style="margin:0;font-size:12px;color:#64748b">Жишгийн шийдвэр: үнэ 100, цаг ${d[1].hm}/${d[1].hd}/${d[1].he}, ${SO.SVC[d[1].svc].toLowerCase()} үйлчилгээ, хорогдлын хяналттай.</p>`; }
    K.ui(h);
  }
  function verdict() {
    const H = G.hist, me = H.map((x) => x.out[0]), bm = H.map((x) => x.out[1]), sum = (a, f) => a.reduce((s, o) => s + f(o), 0), n = H.length;
    const cm = sum(me, (o) => o.conv) / n, cb = sum(bm, (o) => o.conv) / n, pm = sum(me, (o) => o.profit), pb = sum(bm, (o) => o.profit), hit = me.filter((o) => o.profit >= SO.TGT).length;
    const dm = H[n - 1].dec[0], Hm = dm.hm + dm.hd + dm.he, eq = soWeek({ img: 1, ad: 1.6 }, { ...dm, hm: Hm / 3, hd: Hm / 3, he: Hm / 3 }, 0, 1).conv, pr = soWeek({ img: 1, ad: 1.6 },
      { ...dm, hm: Hm * 0.25, hd: Hm * 0.35, he: Hm * 0.4 }, 0, 1).conv;
    let why;
    if (cm < cb - 0.01) why = `таны дундаж хөрвөлт ${pct(cm)} нь жишгийн ${pct(cb)}-аас бага: сүүлийн долоо хоногийн ${nfi(Hm)} цагийг тэнцүү хуваавал ${pct(eq)}, урсгалд`
      + ` пропорциональ (25/35/40) хуваавал ${pct(pr)} болно — r/(r + 3) хотгор тул оргил бүсэд цаг нэмэх нь илүү өгөөжтэй.`;
    else if (pm < pb) why = `хөрвөлт ойролцоо (${pct(cm)} ба ${pct(cb)}) боловч ахиу ашиг, хорогдол эсвэл хөдөлмөрийн зардлаар жишгээс хоцорлоо:`
      + ` хорогдол ${money(sum(me, (o) => o.shrink))} (жишиг ${money(sum(bm, (o) => o.shrink))}), хөдөлмөр ${money(sum(me, (o) => o.labor))}.`;
    else why = `үнийн имиж ба цагийн хуваарилалт тэнцвэртэй: хөрвөлт ${pct(cm)}, NPS ${nf(sum(me, (o) => o.nps) / n, 0)} — гол нэрийн барааны үнийн мэдрэмж −2.5 тул түүний`
      + ` үнийн өөрчлөлт хөл хөдөлгөөнд хамгийн их нөлөөлдөг.`;
    return `<b>8 долоо хоног дууслаа.</b> Нийт ашиг ${esc(money(pm))} (жишиг ${esc(money(pb))}), зорилтод ${hit}/8 долоо хоног хүрсэн.<br>`
      + `Дундаж хөрвөлт ${pct(cm)}, сагс ${esc(money(sum(me, (o) => o.basket) / n))}, хөдөлмөрийн цагийн борлуулалт ${esc(money(sum(me, (o) => o.spl) / n))}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) { R.sync(kpiOf()); ui(); X.result(G.done ? verdict() : null); crowd(Math.max(0, band), now); if (now) K.settle(); }
  const P = (k, n, u, a, b, s, v) => ({ k, n, u, min: a, max: b, step: s, v });
  return {
    title: "Дэлгүүрийн менежер: 8 долоо хоног",
    goal: "Нэг дэлгүүрийг 8 долоо хоног удирдаж <b>үнийн имиж, цагийн бүсийн ажилтан, үйлчилгээ, хорогдлын хяналт</b>-аар хөл хөдөлгөөн, хөрвөлт, сагс, NPS-ийг өсгөн долоо хоног бүр"
      + " 4.5 сая ₮-ийн ашгийн зорилтод хүрэхийг зорино. «Жишиг» дэлгүүр ижил зах зээлд тогтмол дадлаар ажиллана.",
    kit: ["Дэлгүүрийн зүсэлт: тавиурууд, 2 касс", "Худалдан авагчид — цагийн бүсээр (өглөө, өдөр, орой) солигдоно", "Ажилтан (ногоон)", "Дэлгүүр ба жишгийн самбар"],
    theory: "<p><b>Хөл хөдөлгөөн</b> = суурь·улирал·үнийн имиж·сурталчилгаа. Үнийн имиж PI = Σ w<sub>k</sub>·үнэ<sub>k</sub>/100, гол нэрийн барааны жин 0.7; имиж нь PI<sup>−2</sup>-ийг "
      + "долоо хоног бүр хагасаар шингээнэ.</p><p><b>Хөрвөлт</b><sub>b</sub> = c₀·r<sub>b</sub>/(r<sub>b</sub> + 3)·бэлэн байдал, r<sub>b</sub> = ажилтны цаг / (урсгал/100). "
      + "Функц хотгор тул ижил нийт цагт хамгийн их хөрвөлт нь h<sub>b</sub> ∝ урсгал<sub>b</sub> үед гарна.</p>"
      + "<p><b>Сагс</b> = Σ бараа<sub>k</sub>·үнэ<sub>k</sub>, бараа<sub>k</sub> ∝ (үнэ<sub>k</sub>/100)<sup>ε<sub>k</sub></sup>, ε = −2.5 (гол нэрийн) / −1.2. "
      + "Ашиг = нийт ашиг − хорогдол − хөдөлмөр − түрээс − хяналт − сурталчилгаа.</p>",
    steps: ["Ангиллын үнэ, гурван цагийн бүсийн ажилтны цаг, үйлчилгээ, хорогдлын хяналт, сурталчилгааг тохируулна.", "«Үеийг явуулах» дарж долоо хоногийг тоглуулна.",
      "Хөрвөлт, сагс, NPS-ийг жишигтэй графикаар харьцуулна.", "Ижил нийт цагийг оргил (орой) бүсэд шилжүүлж хөрвөлтийн өөрчлөлтийг харна.", "«Буцаах»-аар өөр хувилбар туршина.",
      "8 долоо хоногийг дуусгаж дүгнэлтийг уншина."],
    params: [P("k1", "Үнэ: гол нэрийн бараа", "индекс", 85, 115, 1, 100), P("k2", "Үнэ: хүнсний бусад", "индекс", 85, 115, 1, 100), P("k3", "Үнэ: ахуйн бараа", "индекс", 85, 115, 1, 100),
      P("k4", "Үнэ: бэлэн хоол", "индекс", 85, 115, 1, 100), P("hm", "Ажилтны цаг: өглөө", "цаг/7 хоног", 40, 400, 5, 150), P("hd", "Ажилтны цаг: өдөр", "цаг/7 хоног", 40, 400, 5, 150),
      P("he", "Ажилтны цаг: орой", "цаг/7 хоног", 40, 400, 5, 150), { k: "svc", n: "Үйлчилгээний стандарт", opts: SO.SVC.map((n, i) => [i, n]), v: 1 },
      { k: "shr", n: "Хорогдлын хяналт (2.5 % → 1 %, 1.2 сая ₮)", bool: true, v: false }, P("adv", "Сурталчилгаа", "сая ₮/7 хоног", 0, 5, 0.1, 0.8),
      { k: "kpi", n: "Графикийн үзүүлэлт", opts: KP.map((q) => [q.k, q.n]), v: "cum" }],
    actions: R.actions,
    chart: { x: "Долоо хоног (1–8)", y: "Хуримтлагдсан ашиг, ₮", type: "both", series: TS.map((n, i) => ({ n, c: TEAM[i] })), xr: [1, SO.N] },
    cols: ["7 хоног", "Гол бараа", "Цаг", "Хөл хөдөлгөөн", "Хөрвөлт, %", "Сагс, ₮", "NPS", "Ашиг, сая₮"],
    view: B.stage(16, 7.2, { h: 4.4 }),
    reset() { G.reset(seed0()); ph = 0; draw(true); },
    onParam(k) { if (k === "kpi") { R.chart(kpiOf()); X.step(2); } else { if (k === "hm" || k === "hd" || k === "he") X.step(3); else X.step(0); ui(); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(soFix(X.p))[0]; X.step(0); X.step(1); if (G.t >= 2) X.step(2); if (G.done) X.step(5);
        draw(false); X.note(`${G.t}-р долоо хоног: ашиг ${money(o.profit)}, хөрвөлт ${pct(o.conv)}, NPS ${nf(o.nps, 0)}`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах долоо хоног алга"); return; } X.step(4); draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    tick(dt) { ph += dt; const b = Math.floor(ph / 3.5) % 3; if (b !== band) crowd(b, false); },
    read() {
      const o = G.out()?.[0];
      return [["Долоо хоног", `${G.t} / ${SO.N}`], ["Хуримтлагдсан ашиг", money(G.world.tm[0].cum)], ["Хөл хөдөлгөөн", o ? nfi(o.traffic) : "—", "хүн"], ["Хөрвөлт", o ? pct(o.conv) : "—"],
        ["Сагсны дүн", o ? money(o.basket) : "—"], ["NPS", o ? nf(o.nps, 0) : "—"], ["Зорилтоос", o ? money(o.gap) : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else R.chart(kpiOf()); },
  };
};
M.store.model = { SO, fix: soFix, init: soInit, week: soWeek, step: soStep };

/* ======================= sales — борлуулалтын баг, 4 улирал [О+Т] =======================
   6 борлуулагч × 480 цаг. Сегмент s: борлуулалт = тоо·дээд·харилцаа·(1 − e^(−k·уулзалт/харилцагч)), уулзалт = цаг·хувь / (цаг/уулзалт).
   Хөнгөлөлт d: хэмжээ ×(1 + ε_s·d), үнэ ×(1 − d), нийт ашиг = хэмжээ·(gm₀ − d). Шагналын схем: тогтмол — хүчин чармайлт 0.9; орлогоос комисс — 1.08, гэхдээ
   борлуулагч өөрөө +4 пункт хөнгөлөлт өгнө; ашгаас комисс — 1.05, нэмэлт хөнгөлөлтгүй; квот — 1.04, +2 пункт. Хэмжээний урамшуулал: харилцагчийн улирлын худалдан авалт
   (лог-хэвийн, cv 0.6; 15 квантилаар; гол харилцагч гэрээтэй тул хамаарахгүй) босгоос их бол хувь буцаана, босгын 75–100 %-д байгаа нь (r/4 %)·0.6 магадлалаар босго хүртэл нэмж авна.
   Төлбөрийн хугацаа 0/30/60: хэмжээ, авлагын хоног, найдваргүй авлага өснө (жижиг дунд, шинэд илүү); авлагын санхүүжилт 3 %/улирал.
   Улирал хооронд: харилцаа′ = 0.7·харилцаа + 0.3·(0.75 + 0.35·хариу); шинэ харилцагчийн 6 % нь жижиг дунд болно; шинэ сегментийн боломж 4 үе шаттай (10/30/60/90 %) pipeline-д орно.
   Таамаг F = өмнөх улирлын гол + жижиг дундын борлуулалт + жигнэсэн pipeline; нарийвчлал = 1 − |F − бодит| / бодит. */
const SL = { N: 4, H: 2880, SEA: [0.95, 1, 1, 1.1], QUOTA: 3400, FIN: 0.03, W: [0.1, 0.3, 0.6, 0.9],
  SEG: [["Гол харилцагч", 12, 180, 0.3, 6, 0.18, 0.8], ["Жижиг, дунд", 80, 22, 0.22, 3.5, 0.28, 1.5], ["Шинэ", 200, 6, 0.35, 2.5, 0.3, 3]],
  TM: [[1, 1.03, 1.05], [1, 1.08, 1.14], [1, 1.06, 1.1]], DSO: [[10, 36, 64], [14, 42, 72], [12, 40, 70]], BAD: [[0.001, 0.003, 0.006], [0.004, 0.015, 0.035], [0.006, 0.02, 0.045]],
  SCH: [["Тогтмол цалин", 0.9, 0, 9], ["Орлогоос комисс (3 %)", 1.08, 0.04, 6], ["Ашгаас комисс (12 %)", 1.05, 0, 6], ["Квот давсан урамшуулал", 1.04, 0.02, 7]],
  D0: { a: 34, b: 33, c: 33, disc: 5, thr: 60, reb: 0, term: 1, sch: 1 }, BM: { a: 34, b: 33, c: 33, disc: 5, thr: 60, reb: 0, term: 1, sch: 1 } };
const slFix = (d) => { const f = (k, a, b) => clamp(Math.round(fin(+d?.[k], SL.D0[k])), a, b);
  return { a: f("a", 0, 100), b: f("b", 0, 100), c: f("c", 0, 100), disc: f("disc", 0, 20), thr: f("thr", 0, 100), reb: f("reb", 0, 8), term: f("term", 0, 2), sch: f("sch", 0, 3) }; };
const slShare = (d) => { const s = d.a + d.b + d.c; return s > 0 ? [d.a / s, d.b / s, d.c / s] : [1 / 3, 1 / 3, 1 / 3]; };
const QZ = Array.from({ length: 15 }, (_, j) => st.PhiInv((j + 0.5) / 15)), QS = Math.sqrt(Math.log(1 + 0.36));
// нэг улирлын үр дүн (цэвэр): w — улирлын эхэн дэх төлөв, sh — цагийн хувь [3]
function slEval(w, d, t, nz, sh = slShare(d)) {
  const S = SL.SCH[d.sch], de = d.disc / 100 + S[2], H = SL.H * S[1], r = d.reb / 100, seg = [];
  let rev = 0, gm = 0, reb = 0, bad = 0, ar = 0;
  SL.SEG.forEach((g, s) => {
    const n = s === 1 ? w.nS : g[1], m = H * sh[s] / g[4] / n, resp = 1 - Math.exp(-g[3] * m);
    let vol = n * g[2] * w.rel[s] * resp * SL.SEA[t % 4] * nz * SL.TM[s][d.term] * (1 + g[6] * de), el = 0, gain = 0; const mean = vol / n;
    if (r > 0 && mean > 0 && s > 0) { const p = Math.min(1, r / 0.04) * 0.6; for (const z of QZ) { const x = mean * Math.exp(QS * z - QS * QS / 2);
      if (x >= d.thr) el += x; else if (x >= 0.75 * d.thr) { gain += p * (d.thr - x); el += p * d.thr; } } el *= n / 15; gain *= n / 15; }
    vol += gain; const rv = vol * (1 - de), rb = r * el * (1 - de), bd = rv * SL.BAD[s][d.term], a2 = rv * SL.DSO[s][d.term] / 91;
    rev += rv; gm += vol * (g[5] - de); reb += rb; bad += bd; ar += a2; seg.push({ n, m, resp, rev: rv, gm: vol * (g[5] - de) });
  });
  const fin2 = ar * SL.FIN, pay = 6 * S[3] + [0, 0.03 * rev, 0.12 * Math.max(0, gm - reb), 0.1 * Math.max(0, rev - SL.QUOTA)][d.sch];
  return { seg, rev, gm, reb, bad, ar, fin: fin2, pay, contrib: gm - reb - bad - fin2 - pay, dso: rev > 0 ? ar / rev * 91 : 0, badp: rev > 0 ? bad / rev : 0, de };
}
const slFc = (w) => w.run[0] + w.run[1] + w.P.reduce((a, v, i) => a + v * SL.W[i], 0);
function slRoll(w, o) { // улирлын эцсийн төлөвийн шилжилт
  [0, 1].forEach((s) => { w.rel[s] = +(0.7 * w.rel[s] + 0.3 * (0.75 + 0.35 * o.seg[s].resp)).toFixed(6); });
  w.nS = Math.min(120, w.nS + Math.round(200 * o.seg[2].resp * 0.06)); const cr = o.seg[2].rev * 1.6, P = w.P;
  w.P = [cr * 0.4, P[0] * 0.5 + cr * 0.3, P[1] * 0.5 + cr * 0.2, P[2] * 0.6 + cr * 0.1].map((v) => +v.toFixed(3)); w.run = [o.seg[0].rev, o.seg[1].rev].map((v) => +v.toFixed(3));
}
const slInit = () => { const w = { nS: 80, rel: [1, 1, 1], P: [0, 0, 0, 0], run: [0, 0], cum: 0 }; const o = slEval(w, SL.BM, 3, 1); slRoll(w, o); w.rel = [1, 1, 1]; w.nS = 80; return w; };
function slStep(w0, D, t, R) {
  const nz = clamp(1 + 0.03 * R.g(), 0.92, 1.08), out = [], msg = [], W2 = [];
  w0.tm.forEach((w, i) => { const F = slFc(w), o = slEval(w, D[i], t, nz), acc = o.rev > 0 ? clamp(1 - Math.abs(F - o.rev) / o.rev, 0, 1) : 0; slRoll(w, o); w.cum += o.contrib;
    out.push({ ...o, seg: o.seg.map((s) => ({ rev: s.rev, resp: s.resp, m: s.m })), F, acc, cum: w.cum, nS: w.nS }); W2.push(w); });
  const a = out[0]; if (D[0].sch === 1 && D[0].disc + 4 > 12) msg.push(`Орлогоос комисс: борлуулагчид нэмж 4 пункт хөнгөлөлт өгч бодит хөнгөлөлт ${nf(a.de * 100, 0)} % болов`);
  if (a.reb > 0.15 * a.gm) msg.push(`Хэмжээний урамшуулал нийт ашгийн ${pct(a.reb / Math.max(1, a.gm), 0)}-ийг идэв — босго дэндүү бага`);
  return { world: w0, out, msg };
}

M.sales = (X, K, B) => {
  const TS = ["Та", "Жишиг"], G = game({ rounds: SL.N, teams: TS, init: () => ({ tm: [slInit(), slInit()] }), fix: slFix, ai: () => ({ ...SL.BM }), step: slStep });
  const M6 = (v) => money(v * 1e6), M6s = (v) => money(v * 1e6, ""); let best = null, bestKey = "";
  const KP = [{ k: "cum", n: "Хуримтлагдсан ахиу ашиг (урамшууллын дараа)", s: "Оноо", f: M6s, u: "сая ₮" }, { k: "rev", n: "Орлого", s: "Орлого", f: M6s, u: "сая ₮" },
    { k: "contrib", n: "Улирлын ахиу ашиг", s: "Ахиу", f: M6s, u: "сая ₮" }, { k: "dso", n: "Авлага цуглуулах хоног", s: "DSO", f: (v) => nf(v, 0), u: "хоног" },
    { k: "badp", n: "Найдваргүй авлага", f: (v) => pct(v, 2), u: "%", cv: (v) => v * 100 }, { k: "acc", n: "Таамгийн нарийвчлал", s: "Таамаг", f: (v) => pct(v, 0), u: "%", cv: (v) => v * 100 }];
  const R = B.round(G, { unit: "улирал", kpis: KP, lead: "cum", show: ["rev", "contrib", "dso", "acc"], at: [0, 0, -3.2], w: 7.6, h: 3.3, y: 1.25, title: "Борлуулалтын самбар",
    row: (i) => { const o = G.hist[i].out[0], d = G.hist[i].dec[0], s = slShare(d); return [i + 1, s.map((v) => Math.round(v * 100)).join("/"), d.disc, ["0", "30", "60"][d.term],
      ["тогтмол", "орлого", "ашиг", "квот"][d.sch], Math.round(o.rev), Math.round(o.contrib), +o.dso.toFixed(0), +(o.acc * 100).toFixed(0)]; } });
  // 3D: 3 сегментийн талбай, харилцагчийн блок, 6 борлуулагч хуваарилагдана
  const XS = [-5.3, 0, 5.3], ZC = 0.7; XS.forEach((x, s) => K.put(B.zone(4.6, 3.4, ["#bfdbfe", "#bbf7d0", "#fde68a"][s], SL.SEG[s][0]), x, 0, ZC));
  const kb = K.inst(K.boxGeo(), 12), sb = K.inst(K.boxGeo(), 120), nb = K.inst(K.boxGeo(), 200), reps = B.crowd(6, { palette: ["#1e3a8a"] });
  const grid = (i, nx, gx, gz, x0, z0) => [x0 + (i % nx - (nx - 1) / 2) * gx, z0 + Math.floor(i / nx) * gz];
  const kpiOf = () => (KP.find((q) => q.k === X.p.kpi) ? X.p.kpi : "cum");
  function draw3d(now) {
    const w = G.world.tm[0], o = G.out()?.[0], d = G.t ? G.hist[G.t - 1].dec[0] : slFix(X.p), sh = slShare(d), res = o ? o.seg.map((s) => s.resp) : [0.8, 0.75, 0.6];
    for (let i = 0; i < 12; i++) { const [x, z] = grid(i, 4, 0.95, 0.75, XS[0], ZC - 1.1); kb.set(i, x, 0.02, z, 0.6, 0.25 + 0.5 * w.rel[0], 0.5);
      kb.color(i, w.rel[0] >= 0.98 ? "#16a34a" : w.rel[0] >= 0.9 ? "#f59e0b" : "#dc2626"); }
    for (let i = 0; i < 120; i++) { if (i >= w.nS) { sb.hide(i); continue; } const [x, z] = grid(i, 12, 0.33, 0.3, XS[1], ZC - 1.3); sb.set(i, x, 0.02, z, 0.24, 0.22, 0.22);
      sb.color(i, i < 80 ? "#16a34a" : "#22c55e"); }
    const won = Math.round(200 * res[2] * 0.06); for (let i = 0; i < 200; i++) { const [x, z] = grid(i, 20, 0.2, 0.26, XS[2], ZC - 1.3); nb.set(i, x, 0.02, z, 0.13, 0.13, 0.13);
      nb.color(i, i < won ? "#16a34a" : i < 200 * res[2] ? "#f59e0b" : "#94a3b8"); }
    const cnt = sh.map((v) => Math.floor(v * 6)); let left = 6 - cnt.reduce((a, v) => a + v, 0); sh.map((v, s) => [v * 6 - cnt[s], s]).sort((a, b) => b[0] - a[0] || a[1] - b[1])
      .forEach(([, s]) => { if (left > 0) { cnt[s]++; left--; } });
    let k = 0; cnt.forEach((c, s) => { for (let j = 0; j < c; j++, k++) reps.set(k, XS[s] - 1.4 + j * 0.55, ZC + 0.95, 0); }); if (now) reps.settle();
  }
  function ui() {
    const P = slFix(X.p), sh = slShare(P), w = G.world.tm[0], o = G.out()?.[0], e = slEval(w, P, G.t % 4, 1, sh);
    let h = `<p style="margin:0 0 4px"><b>Цагийн хуваарилалт:</b> ${SL.SEG.map((g, s) => `${esc(g[0].toLowerCase())} ${pct(sh[s], 0)} (${nf(e.seg[s].m, 1)} уулзалт/харилцагч)`).join(", ")}`
      + `${P.a + P.b + P.c !== 100 ? " — нийлбэрийг 100 % болгож хэвийн болгов" : ""}. Бодит хөнгөлөлт ${pct(e.de, 0)}.</p>`
      + `<p style="margin:0 0 4px">Энэ улирлын тооцоо (шуугиангүй): орлого ${esc(M6(e.rev))}, ахиу ашиг ${esc(M6(e.contrib))}; таамаг (pipeline) ${esc(M6(slFc(w)))}.</p>`;
    if (best && best.key === bestKey) h += `<p style="margin:0 0 4px;color:#1e3a8a"><b>Оновчтой хуваарилалт</b> (5 151 хувилбар, 1 %-ийн алхам, бусад шийдвэр хэвээр): `
      + `${best.s.join("/")} % → ахиу ашиг ${esc(M6(best.v))} (таных ${esc(M6(best.cur))}, зөрүү ${pct(best.cur > 0 ? best.v / best.cur - 1 : 0)}). Зөвхөн энэ улирлын`
      + ` ахиу ашгаар — шинэ харилцагч жижиг дунд болох урт хугацааны өгөөж орохгүй.</p>`;
    if (o) h += tb(`${G.t}-р улирал (Та)`, [tr("Орлого", M6(o.rev)), ...o.seg.map((s, i) => tr(`  ${SL.SEG[i][0]}`, M6(s.rev))), tr("Нийт ашиг (хөнгөлөлтийн дараа)", M6(o.gm)),
      tr("Хэмжээний урамшуулал", M6(-o.reb)), tr("Найдваргүй авлага", M6(-o.bad)), tr("Авлагын санхүүжилт", M6(-o.fin)), tr("Цалин + урамшуулал", M6(-o.pay)), tr("Ахиу ашиг", M6(o.contrib), 1),
      tr("Авлагын хоног / найдваргүй", `${nf(o.dso, 0)} хоног / ${pct(o.badp, 2)}`), tr("Таамаг → бодит", `${M6(o.F)} → ${M6(o.rev)} (${pct(o.acc, 0)})`)]);
    K.ui(h);
  }
  function verdict() {
    const H = G.hist, me = H.map((x) => x.out[0]), bm = H.map((x) => x.out[1]), sum = (a, f) => a.reduce((s, o) => s + f(o), 0), cm = sum(me, (o) => o.contrib), cb = sum(bm, (o) => o.contrib);
    const d = H[H.length - 1].dec[0], o = me[me.length - 1], S = SL.SCH[d.sch]; let why;
    if (d.sch === 1) why = `орлогоос комисс авдаг борлуулагчид хаалт хийхийн тулд нэмж 4 пункт хөнгөлсөн (бодит ${pct(o.de, 0)}): хөнгөлөлтийн пункт бүр нийт ашгийн хувиас`
      + ` шууд хасагддаг тул ахиу ашиг ${M6(o.contrib)} болов. Ашгаас комисс ийм сэдэлгүй.`;
    else if (o.reb > 0.1 * o.gm) why = `хэмжээний урамшуулал ${M6(o.reb)} — босго ${d.thr} сая ₮ нь жижиг, дунд болон шинэ харилцагчдын ердийн худалдан авалтаас бага тул ямар ч байсан авах байсан`
      + ` худалдан авалтад хувь буцаасан.`;
    else if (d.term === 2) why = `60 хоногийн төлбөр борлуулалтыг өсгөсөн ч найдваргүй авлага ${pct(o.badp, 2)}, авлагын хоног ${nf(o.dso, 0)} болж санхүүжилтийн зардал ${M6(o.fin)} гарсан.`;
    else why = `уулзалтын хариу 1 − e<sup>−k·m</sup> буурах өгөөжтэй: гол харилцагчид ${nf(o.seg[0].m, 1)}, шинэд ${nf(o.seg[2].m, 1)} уулзалт/харилцагч — `
      + `ахиу цагийн өгөөжийг тэнцүүлэхэд оновчтой (${S[0].toLowerCase()}).`;
    return `<b>4 улирал дууслаа.</b> Хуримтлагдсан ахиу ашиг ${esc(M6(cm))} (жишиг ${esc(M6(cb))}).<br>`
      + `Орлого ${esc(M6(sum(me, (q) => q.rev)))}, дундаж авлагын хоног ${nf(sum(me, (q) => q.dso) / me.length, 0)}, таамгийн нарийвчлал ${pct(sum(me, (q) => q.acc) / me.length, 0)}.<br><b>Яагаад:</b> ${why}`;
  }
  function runBest() {
    const w = G.world.tm[0], P = slFix(X.p), key = JSON.stringify([G.seed, G.t, P]); bestKey = key; if (best && best.key === key) return best;
    let bv = -Infinity, bs = null; for (let a = 0; a <= 100; a++) for (let b = 0; a + b <= 100; b++) { const v = slEval(w, P, G.t % 4, 1, [a / 100, b / 100, (100 - a - b) / 100]).contrib;
      if (v > bv + 1e-9) { bv = v; bs = [a, b, 100 - a - b]; } }
    best = { key, s: bs, v: bv, cur: slEval(w, P, G.t % 4, 1).contrib }; return best;
  }
  function draw(now) { R.sync(kpiOf()); bestKey = JSON.stringify([G.seed, G.t, slFix(X.p)]); draw3d(now); ui(); X.result(G.done ? verdict() : null); if (now) K.settle(); }
  const PR = (k, n, u, a, b, s, v) => ({ k, n, u, min: a, max: b, step: s, v });
  return {
    title: "Борлуулалтын баг: хуваарилалт ба шагнал",
    goal: "Зургаан борлуулагчийн цагийг <b>гол, жижиг дунд, шинэ харилцагчдад</b> хуваарилж, хөнгөлөлт, хэмжээний урамшуулал, төлбөрийн хугацаа, шагналын схемээр 4 улиралд"
      + " <b>урамшууллын дараах ахиу ашгийг</b> хамгийн их болгоно.",
    kit: ["Гурван сегментийн харилцагчийн талбай (12 / 80+ / 200)", "6 борлуулагч — хуваарилалтаар байршина", "Борлуулалтын самбар (Та ба жишиг)"],
    theory: "<p><b>Хариу муруй:</b> борлуулалт<sub>s</sub> = дээд<sub>s</sub>·(1 − e<sup>−k<sub>s</sub>·уулзалт/харилцагч</sup>) — буурах өгөөж; оновчтой хуваарилалтад ахиу цагийн "
      + "ахиу ашиг сегмент бүрд тэнцүү.</p><p><b>Хөнгөлөлт</b> хэмжээг (1 + ε·d)-ээр өсгөх ч нийт ашгийн хувийг d-ээр бууруулна. <b>Шагнал:</b> орлогоос комисс авсан борлуулагч хөнгөлөлтөөр "
      + "хаалт хийх сэдэлтэй; ашгаас комисс энэ сэдлийг арилгана.</p><p><b>Авлага:</b> DSO = авлага / орлого·91; найдваргүй авлага төлбөрийн хугацаагаар өснө. "
      + "<b>Жигнэсэн таамаг</b> = Σ үе шатны боломж·магадлал (10/30/60/90 %).</p>",
    steps: ["Гурван сегментийн цагийн хувь ба хөнгөлөлт, урамшуулал, төлбөрийн хугацаа, шагналын схемийг сонгоно.", "«Үеийг явуулах» дарж улирлыг тоглуулна.",
      "«Оновчтойг харуулах»-аар 5 151 хуваарилалтаас шилдгийг өөрийнхтэй харьцуулна.", "Шагналын схемийг сольж бодит хөнгөлөлт ба ахиу ашгийн өөрчлөлтийг харна.",
      "«Буцаах»-аар өөр хувилбар туршина.", "4 улирлыг дуусгаж дүгнэлтийг уншина."],
    params: [PR("a", "Цаг: гол харилцагч", "%", 0, 100, 1, 34), PR("b", "Цаг: жижиг, дунд", "%", 0, 100, 1, 33), PR("c", "Цаг: шинэ", "%", 0, 100, 1, 33),
      PR("disc", "Хөнгөлөлт", "%", 0, 20, 1, 5), PR("thr", "Хэмжээний урамшууллын босго", "сая ₮/улирал", 0, 100, 5, 60), PR("reb", "Хэмжээний урамшуулал", "%", 0, 8, 1, 0),
      { k: "term", n: "Төлбөрийн хугацаа", opts: [[0, "0 хоног"], [1, "30 хоног"], [2, "60 хоног"]], v: 1 }, { k: "sch", n: "Шагналын схем", opts: SL.SCH.map((s, i) => [i, s[0]]), v: 1 },
      { k: "kpi", n: "Графикийн үзүүлэлт", opts: KP.map((q) => [q.k, q.n]), v: "cum" }],
    actions: [...R.actions, { k: "best", n: "Оновчтойг харуулах", icon: "eye" }],
    chart: { x: "Улирал (1–4)", y: "Хуримтлагдсан ахиу ашиг, сая ₮", type: "both", series: TS.map((n, i) => ({ n, c: TEAM[i] })), xr: [1, SL.N] },
    cols: ["Улирал", "Цаг, %", "Хөнг., %", "Төлбөр", "Схем", "Орлого, сая₮", "Ахиу, сая₮", "DSO", "Таамаг, %"],
    view: B.stage(16, 7.2, { h: 4.4 }),
    reset() { G.reset(seed0()); best = null; draw(true); },
    onParam(k) { if (k === "kpi") { R.chart(kpiOf()); return; } if (k === "sch") X.step(3); else X.step(0); bestKey = JSON.stringify([G.seed, G.t, slFix(X.p)]); ui(); draw3d(false); },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(slFix(X.p))[0]; X.step(0); X.step(1); if (G.done) X.step(5); draw(false); X.note(`${G.t}-р улирал: орлого ${M6(o.rev)}, ахиу ашиг ${M6(o.contrib)}`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах улирал алга"); return; } X.step(4); draw(true); }
      else if (k === "new") { G.reset(seed0()); best = null; draw(true); }
      else if (k === "best") {
        if (!G.t) { X.note("Эхлээд нэг улирал тоглоод дараа нь оновчтойтой харьцуулна"); return; }
        if (G.done) { X.note("Тоглоом дууссан — оновчтойг дараагийн тоглоомд харна"); return; }
        const b = runBest(); X.step(2); ui(); X.note(`Оновчтой: ${b.s.join("/")} % → ${M6(b.v)} (таных ${M6(b.cur)})`);
      }
    },
    read() {
      const w = G.world.tm[0], o = G.out()?.[0];
      return [["Улирал", `${G.t} / ${SL.N}`], ["Хуримтлагдсан ахиу ашиг", M6(w.cum)], ["Орлого", o ? M6(o.rev) : "—"], ["Авлагын хоног", o ? nf(o.dso, 0) : "—", "хоног"],
        ["Найдваргүй авлага", o ? pct(o.badp, 2) : "—"], ["Таамгийн нарийвчлал", o ? pct(o.acc, 0) : "—"], ["Жижиг, дунд харилцагч", nfi(w.nS)]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else R.chart(kpiOf()); },
  };
};
M.sales.model = { SL, fix: slFix, share: slShare, eval: slEval, init: slInit, step: slStep, fc: slFc };

/* ======================= queue — касс ба тавиур нөхөлт [Д] =======================
   10:00–21:00 (660 мин). Ирэлт λ(t) = k·(2.7 + 1.4·e^(−(h−13)²) + 4·e^(−((h−18.5)/1.3)²)) хүн/мин; сагс 1–40 бараа (logn 13, cv 0.75); дэлгүүр хэсэх logn(4 + 0.55·бараа, 0.45) мин.
   Касс: энгийн (20 с + 3 с/бараа), шуурхай (≤ 10 бараа, ижил хурд), өөртөө үйлчлэх (≤ 15 бараа, 30 с + 6 с/бараа, 8 %-д 1 мин туслалцаа; үргэлж нэг дараалалтай).
   Худалдан авагч тохирох дарааллуудаас хамгийн богиныг (ачааллаар хэвийн болгосон) сонгоно. Тусдаа: касс бүр өөрийн дараалалтай, ойрын 2 эгнээг л харна; нэгдсэн: төрөл бүр нэг дараалал (pool).
   Тэвчээр: дараалал N·(касс) хүрсэн бол сагсаа орхино. Үйлчилгээний хугацаа зөвхөн худалдан авагчаас хамаарна (hash) — хоёр горимд ижил (CRN).
   Тавиур: 6 ангилал, багтаамж = өдрийн дундаж цагийн эрэлт·1.8; F мин тутам дүүргэнэ (0.75 ажилтны цаг). Хэсэж дуусахад сагсны бараа ангиллаар хасагдана, хоосон бол алдагдана.
   Бараа дундаж 2 500 ₮, нийт ашиг 22 %; ажилтны цаг 12 000 ₮ (төсвөөс дээш 1.5×), өөртөө үйлчлэх касс 30 000 ₮/өдөр. */
const QU = { T: 660, ITEM: 2500, GM: 0.22, WAGE: 12000, SELF: 30000, SH: [0.24, 0.2, 0.18, 0.16, 0.12, 0.1], DAY: 35000, RST: 0.75,
  CAT: ["Хүнс", "Сүү, өндөг", "Жимс, ногоо", "Ундаа", "Ахуйн", "Бусад"], TY: ["Энгийн", "Шуурхай", "Өөртөө"], TC: ["#2563eb", "#f97316", "#16a34a"] };
function quSim(seed, P) {
  const pool = P.qm === "pool", N = P.pat, kL = 0.95 + 0.1 * rx(hash(seed, "lam"))(), U = (...g) => (hash(seed, ...g) + 0.5) / 4294967296, nzv = (id) => Math.exp(0.2 * st.PhiInv(U("sv", id)) - 0.02);
  const lam = (t) => { const h = 10 + t / 60; return kL * (2.7 + 1.4 * Math.exp(-((h - 13) ** 2)) + 4 * Math.exp(-(((h - 18.5) / 1.3) ** 2))); };
  const reg = (c) => (20 + 3 * c.size) / 60 * nzv(c.id), slf = (c) => (30 + 6 * c.size) / 60 * nzv(c.id) + (U("as", c.id) < 0.08 ? 1 : 0);
  const ST = { shop: { hold: 3000, svc: (c, R) => R.logn(4 + 0.55 * c.size, 0.45) } }, RG = [], EX = [];
  if (pool) { ST.reg = { c: P.c1, svc: reg, cap: N * P.c1 }; RG.push("reg"); if (P.c2) { ST.exp = { c: P.c2, svc: reg, cap: N * P.c2 }; EX.push("exp"); } }
  else { for (let i = 0; i < P.c1; i++) { ST["r" + i] = { c: 1, svc: reg, cap: N }; RG.push("r" + i); } for (let i = 0; i < P.c2; i++) { ST["e" + i] = { c: 1, svc: reg, cap: N }; EX.push("e" + i); } }
  if (P.c3) ST.self = { c: P.c3, svc: slf, cap: N * P.c3 };
  // тусдаа горимд худалдан авагч бүх эгнээг биш, ойрын хоёр кассыг л харж богинохыг сонгоно; төрөл хооронд мөн богинохыг (ачааллаар хэвийн болгосон)
  const route = (c) => { const nb = (A) => { if (pool || A.length <= 2) return A; const i = Math.floor(U("ln", c.id) * A.length); return [A[i], A[(i + 1) % A.length]]; };
    const L = [...nb(RG), ...(c.size <= 10 ? nb(EX) : []), ...(c.size <= 15 && P.c3 ? ["self"] : [])]; return ["shop", L.length === 1 ? L[0] : L]; };
  const S = des({ seed, T: QU.T, classes: [{ k: "c", rate: lam, route, size: (R) => clamp(Math.round(R.logn(13, 0.75)), 1, 40) }], stations: ST });
  const ty = (nm) => (nm === "self" ? 2 : nm[0] === "e" ? 1 : 0), W = [], lost = [0, 0], served = [0, 0, 0];
  for (const c of S.cust) { const e = c.path[1]; if (!e) continue; if (e.ts >= 0) { W.push(e.ts - e.tq); served[ty(e.s)]++; } if (c.out === "balk") lost[0] += c.size; }
  const util = [0, 1, 2].map((k) => { const L = S.names.filter((nm) => nm !== "shop" && ty(nm) === k); return L.length ? L.reduce((a, nm) => a + S.stat[nm].util, 0) / L.length : NaN; });
  // тавиурын нөөц: хэсэж дуусах хугацааны дарааллаар хасна, F мин тутам дүүргэнэ
  const cap = QU.SH.map((s) => Math.round(QU.DAY * s / 11 * 1.8)), stk = cap.slice(), ev = S.cust.filter((c) => c.path[0] && c.path[0].te >= 0).map((c) => [c.path[0].te, c.size, c.id])
    .sort((a, b) => a[0] - b[0] || a[2] - b[2]), F = P.rf, grid = [], G5 = 5, ls = [0, 0, 0, 0, 0, 0]; let nr = 0, nextR = F, j = 0;
  for (let g = 0; g <= QU.T; g += G5) {
    while (j < ev.length && ev[j][0] <= g) { const [te, sz] = ev[j++]; while (nextR <= te && nextR < QU.T) { cap.forEach((v, k) => { stk[k] = v; }); nr++; nextR += F; }
      let cum = 0; QU.SH.forEach((s, k) => { const n = Math.round(sz * (cum + s)) - Math.round(sz * cum); cum += s; const got = Math.min(n, stk[k]); stk[k] -= got; ls[k] += n - got; }); }
    while (nextR <= g && nextR < QU.T) { cap.forEach((v, k) => { stk[k] = v; }); nr++; nextR += F; }
    grid.push(stk.map((v, k) => +(v / cap[k]).toFixed(3)));
  }
  lost[1] = ls.reduce((a, v) => a + v, 0);
  const lanes = P.c1 + P.c2, hrs = lanes * 11 + Math.ceil(P.c3 / 4) * 11 + nr * QU.RST, over = Math.max(0, hrs - P.bud), cost = (hrs + 0.5 * over) * QU.WAGE + P.c3 * QU.SELF;
  const items = S.cust.reduce((a, c) => a + (c.out === "done" ? c.size : 0), 0) - lost[1], gm = items * QU.ITEM * QU.GM;
  const qt = [0, 1, 2].map((k) => { const L = S.names.filter((nm) => nm !== "shop" && ty(nm) === k), A = L.map((nm) => S.tl(nm, 6));
    return A.length ? A[0].filter((p) => p[0] <= QU.T + 1e-9).map((p, i) => [p[0], A.reduce((a, r) => a + (r[i] ? r[i][1] : 0), 0)]) : []; });
  const n = S.cust.length, bk = S.sys.balk;
  return { S, n, w: st.mean(W), w90: st.quant(W, 0.9), util, served, bk, ab: n ? bk / n : 0, lostQ: lost[0] * QU.ITEM, lostS: lost[1] * QU.ITEM, ls, nr, hrs, over, cost, gm, net: gm - cost,
    qt, grid, unstable: S.unstable, tEnd: Math.min(S.tEnd, 2 * QU.T) };
}

M.queue = (X, K, B) => {
  const P = X.p, Y0 = 0.12; let seed = 1, R = null, key = "", t = 0, run = false, g10 = 0;
  const par = () => ({ c1: P.c1, c2: P.c2, c3: P.c3, qm: P.qm, pat: P.pat, rf: +P.rf, bud: P.bud });
  function calc() { const k = JSON.stringify([seed, par()]); if (k === key) return; key = k; R = quSim(seed, par()); FL[0].set(P.qm === "pool" ? null : R.S); FL[1].set(P.qm === "pool" ? R.S : null); }
  // 3D: тавиур (6 ангилал), өөртөө үйлчлэх касс, 8 энгийн + 3 шуурхай эгнээ, худалдан авагчийн урсгал
  K.put(K.plate(16, 7.2, "#e7e2d8"));
  const SHX = [-6.4, -4, -1.6], SHZ = [-2.2, -0.4], shel = [], fill = K.inst(K.boxGeo(), 60), lampS = K.inst(K.boxGeo(), 6);
  for (let k = 0; k < 6; k++) { const s = K.put(B.shelf({ w: 2, h: 1.2, levels: 2 }), SHX[k % 3], Y0, SHZ[Math.floor(k / 3)]); shel.push(s);
    const tl = K.text(QU.CAT[k], { h: 0.2, size: 48, color: "#0f172a", bg: "#ffffff" }); tl.position.set(SHX[k % 3], Y0 + 1.35, SHZ[Math.floor(k / 3)] + 0.05); K.put(tl, tl.position.x, tl.position.y, tl.position.z); }
  const LX = (i) => 0.55 + i * 0.62, EXx = (i) => 5.75 + i * 0.62, KX = (i) => -7.1 + i * 0.78, cnt = K.inst(K.boxGeo(), 19), lampL = K.inst(K.boxGeo(), 19);
  const spots = []; for (let i = 0; i < 24; i++) spots.push([-7.4 + i * 0.28, -1.3], [-7.4 + i * 0.28, 0.5]);
  const L0 = { shop: { srv: spots }, self: { q: [-1.2, 1.7], dq: [-0.42, 0], srv: Array.from({ length: 8 }, (_, i) => [KX(i), 2.35]) } }, Lsep = { ...L0 }, Lpool = { ...L0 };
  for (let i = 0; i < 8; i++) Lsep["r" + i] = { q: [LX(i), 1.0], dq: [0, -0.42], srv: [[LX(i), 1.55]] };
  for (let i = 0; i < 3; i++) Lsep["e" + i] = { q: [EXx(i), 1.0], dq: [0, -0.42], srv: [[EXx(i), 1.55]] };
  Lpool.reg = { q: [2.7, 0.75], dq: [0, -0.38], srv: Array.from({ length: 8 }, (_, i) => [LX(i), 1.55]) }; Lpool.exp = { q: [EXx(1), 0.75], dq: [0, -0.38], srv: [0, 1, 2].map((i) => [EXx(i), 1.55]) };
  const pal = ["#2563eb", "#f97316", "#7c3aed", "#0891b2", "#db2777"], FL = [B.flow(null, { entry: [-7.8, 3.2], exit: [7.8, 3.2], st: Lsep, n: 110, qmax: 9, palette: pal }),
    B.flow(null, { entry: [-7.8, 3.2], exit: [7.8, 3.2], st: Lpool, n: 110, qmax: 12, palette: pal })];
  const brd = K.board({ w: 6.6, h: 1.9, at: [4.2, 0, -3.1], y: 1.7, px: 1100, title: "Кассын самбар", draw: (c, W, H) => drawBoard(c, W, H) });
  const hh = (m) => { const v = 600 + Math.round(m); return `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`; };
  function drawBoard(c, W, H) {
    if (!R) return; const qs = R.qt.map((q) => { const i = clamp(Math.round(t / 6), 0, Math.max(0, q.length - 1)); return q.length ? q[i][1] : 0; });
    const done = R.S.cust.filter((q) => q.out === "done" && q.tOut <= t).length, bk = R.S.cust.filter((q) => q.out === "balk" && q.tOut <= t).length;
    KIT.tx(c, `${hh(Math.min(t, QU.T))}  ${P.qm === "pool" ? "нэгдсэн" : "тусдаа"} дараалал`, 24, 40, { s: 36, w: 800, c: "#1e3a8a", max: W - 48 });
    QU.TY.forEach((n, k) => KIT.tx(c, `${n}: ${nfi(qs[k])} хүлээж байна`, 24 + k * (W - 48) / 3, 110, { s: 28, c: QU.TC[k], max: (W - 48) / 3 - 10 }));
    KIT.tx(c, `Үйлчилсэн ${nfi(done)} · орхисон ${nfi(bk)}`, 24, 175, { s: 30, c: "#334155", max: W - 48 });
    KIT.tx(c, "сургалтын зохиомол өгөгдөл", W - 20, H - 18, { s: 18, c: "#94a3b8", a: "right" });
  }
  function draw3d() {
    for (let i = 0; i < 8; i++) { const on = i < P.c1; cnt.set(i, LX(i), Y0, 2.0, 0.34, 0.8, 0.8); cnt.color(i, on ? "#cbd5e1" : "#94a3b8"); lampL.set(i, LX(i), Y0 + 0.8, 2.0, 0.2, 0.06, 0.2);
      lampL.color(i, on ? QU.TC[0] : "#475569"); }
    for (let i = 0; i < 3; i++) { const on = i < P.c2; cnt.set(8 + i, EXx(i), Y0, 2.0, 0.34, 0.8, 0.8); cnt.color(8 + i, on ? "#fed7aa" : "#94a3b8"); lampL.set(8 + i, EXx(i), Y0 + 0.8, 2.0, 0.2, 0.06, 0.2);
      lampL.color(8 + i, on ? QU.TC[1] : "#475569"); }
    for (let i = 0; i < 8; i++) { const on = i < P.c3; cnt.set(11 + i, KX(i), Y0, 2.75, 0.42, 1.0, 0.3); cnt.color(11 + i, on ? "#bbf7d0" : "#94a3b8"); lampL.set(11 + i, KX(i), Y0 + 1.0, 2.75, 0.3, 0.05, 0.25);
      lampL.color(11 + i, on ? QU.TC[2] : "#475569"); }
  }
  function shelves() {
    const g = R.grid[clamp(Math.round(Math.min(t, QU.T) / 5), 0, R.grid.length - 1)];
    for (let k = 0; k < 6; k++) { const n = Math.round(g[k] * 10), s = shel[k];
      for (let j = 0; j < 10; j++) { const b = k * 10 + j; if (j < n) { const [x, y] = s.slot(j < 5 ? 0 : 1, j % 5, 5); fill.set(b, s.g.position.x + x, Y0 + y, s.g.position.z, 0.3, 0.32, 0.36);
        fill.color(b, QU.TC[0]); } else fill.hide(b); }
      lampS.set(k, s.g.position.x, Y0 + 0.02, s.g.position.z + 0.3, 1.9, 0.04, 0.06); lampS.color(k, g[k] <= 0.001 ? "#ef4444" : g[k] < 0.25 ? "#facc15" : "#22c55e"); }
  }
  function chart() {
    X.chartCfg({ x: "Цаг", y: "Дарааллын урт, хүн", type: "line", xr: [10, 21], series: QU.TY.map((n, k) => ({ n, c: QU.TC[k] })) });
    R.qt.forEach((q, k) => X.plotSet(k, q.map((p) => [+(10 + p[0] / 60).toFixed(3), p[1]])));
  }
  function ui() {
    const fx = (v) => (Number.isFinite(v) ? pct(v, 0) : "—");
    K.ui(tb(`Өдрийн дүн (${R.n} худалдан авагч${R.unstable ? ", тогтворгүй — дараалал өдрийн эцэст ч үлдсэн" : ""})`, [
      tr("Хүлээлт: дундаж / p90", `${nf(R.w, 1)} / ${nf(R.w90, 1)} мин`), tr("Ашиглалт: энгийн / шуурхай / өөртөө", `${fx(R.util[0])} / ${fx(R.util[1])} / ${fx(R.util[2])}`),
      tr("Үйлчилсэн: энгийн / шуурхай / өөртөө", R.served.map(nfi).join(" / ")), tr("Сагсаа орхисон", `${nfi(R.bk)} (${pct(R.ab)})`),
      tr("Алдсан борлуулалт: дараалал", money(R.lostQ)), tr("Алдсан борлуулалт: тавиур хоосон", money(R.lostS)),
      tr("Ажилтны цаг (касс + туслах + нөхөлт)", `${nf(R.hrs, 1)} цаг${R.over > 0 ? ` (төсвөөс ${nf(R.over, 1)} илүү)` : ""}`), tr("Ажилтан + өөртөө үйлчлэх кассын зардал", money(R.cost)),
      tr("Нийт ашиг (зарагдсан бараа)", money(R.gm)), tr("Цэвэр үр дүн", money(R.net), 1)]) + `<p style="margin:4px 0 0;font-size:12px">Тавиур нөхөлт ${R.nr} удаа;`
      + ` тасарсан бараа: ${QU.CAT.map((n, k) => `${esc(n.toLowerCase())} ${nfi(R.ls[k])}`).join(", ")}.</p>`);
  }
  function verdict() {
    const alt = quSim(seed, { ...par(), qm: P.qm === "pool" ? "sep" : "pool" }), pw = P.qm === "pool" ? R.w : alt.w, sw = P.qm === "pool" ? alt.w : R.w, lostM = (R.lostQ + R.lostS) * QU.GM; let why;
    if (R.lostS * QU.GM > R.cost * 0.3 && R.lostS >= R.lostQ) why = `тавиур ${R.nr} удаа л нөхөгдөж оройн оргилд бараа тасарсан (${money(R.lostS)}) — нөхөлтийг ойртуулах нь`
      + ` ${QU.RST} цаг/удаа зардлаас хямд.`;
    else if (R.ab > 0.03) why = `оргил цагт дараалал тэвчээрийн хязгаар (${P.pat}) хүрч ${pct(R.ab)} нь сагсаа орхисон — касс нэмэх зардал (${money(11 * QU.WAGE)}/өдөр) нь`
      + ` орхисон ${nfi(Math.ceil(11 * QU.WAGE / (13 * QU.ITEM * QU.GM)))} сагсны ашигтай тэнцэнэ.`;
    else if (pw <= sw) why = `ижил өдөр ${P.qm === "pool" ? "тусдаа" : "нэгдсэн"} дараалалтай бол дундаж хүлээлт ${nf(alt.w, 2)} мин (одоо ${nf(R.w, 2)}) — нэгдсэн дараалалд нэг касс сул`
      + ` байхад нөгөөд хүн хүлээдэггүй тул ачаалал жигдэрнэ.`;
    else why = `ижил өдөр нэгдсэн ${nf(pw, 2)}, тусдаа ${nf(sw, 2)} мин — энэ өдөр нэгдсэн дараалал давуу болсонгүй: оргилд сагс орхилт (${pct(R.ab)}) хоёр горимд өөр хүмүүсийг`
      + ` дараалалд оруулсан. Хэд хэдэн «Шинэ өдөр»-өөр дунджийг харьцуул.`;
    return `<b>Өдөр дууслаа.</b> Дундаж хүлээлт ${nf(R.w, 1)} мин (p90 ${nf(R.w90, 1)}), орхисон ${pct(R.ab)}, алдсан нийт ашиг ${esc(money(lostM))}.<br>`
      + `Ажилтны зардал ${esc(money(R.cost))}, цэвэр үр дүн ${esc(money(R.net))}.<br><b>Яагаад:</b> ${why}`;
  }
  const end = () => Math.min(R.tEnd, QU.T + 60);
  function draw(now) { calc(); draw3d(); shelves(); chart(); ui(); FL.forEach((f) => f.show(t)); brd.dirty(); X.result(t >= end() - 1e-6 ? verdict() : null); if (now) { FL.forEach((f) => f.settle()); K.settle(); } }
  const runBtn = () => X.act("run", { n: run ? "Түр зогсоох" : "Өдрийг тоглуулах", on: run, icon: run ? "pause" : "play" });
  const I = (k, n, a, b, v, u) => ({ k, n, u, min: a, max: b, step: 1, v });
  return {
    title: "Кассын дараалал ба тавиур нөхөлт",
    goal: "Супермаркетын нэг өдрийг загварчилж <b>энгийн, шуурхай, өөртөө үйлчлэх кассын тоо</b>, нэгдсэн эсвэл тусдаа дараалал, тавиур нөхөх давтамжаар хүлээлт, сагс орхилт,"
      + " алдсан борлуулалт ба ажилтны зардлын тэнцвэрийг олно.",
    kit: ["Тавиур — 6 ангилал (шар = бага, улаан = хоосон)", "8 энгийн, 3 шуурхай эгнээ (гэрэлтэй нь нээлттэй)", "Өөртөө үйлчлэх 8 касс", "Худалдан авагчийн урсгал", "Кассын самбар"],
    theory: "<p><b>Дараалал:</b> λ(t) оройн оргилтой; c касстай үед ρ = λ/(c·μ). Нэгдсэн дараалал (M/G/c) нь тусдаа c дарааллаас (c × M/G/1) дунджаар бага хүлээлттэй — "
      + "сул касс байхад өөр дараалалд хүн хүлээхгүй. Тусдаа эгнээнд худалдан авагч ойрын 2 эгнээнээс л сонгож, сагсны хэмжээг урьдчилан мэдэхгүй.</p>"
      + "<p><b>Кассын хурд:</b> энгийн 20 с + 3 с/бараа; өөртөө үйлчлэх 30 с + 6 с/бараа (8 %-д туслалцаа). "
      + "Шуурхай касс ≤ 10 бараатай сагсыг ялгаж том сагсны ард хүлээх хугацааг бууруулна.</p>"
      + "<p><b>Тэвчээр:</b> дараалал N-ээс урт бол сагсаа орхино. <b>Тавиур:</b> F мин тутам нөхнө; хоосон ангиллын бараа алдагдана.</p>",
    steps: ["Кассын тоо, дарааллын хэлбэр, тэвчээр, нөхөх давтамжийг тохируулна.", "«Өдрийг тоглуулах»-аар урсгалыг харна (эсвэл «Төгсгөл рүү»).",
      "«Хувилбарыг хүснэгтэд» дарж тусдаа ба нэгдсэн дарааллыг ижил өдөрт харьцуулна.", "Тавиур нөхөх давтамж ба ажилтны цагийн төсвийн нөлөөг шалгана.", "Өдрийн дүгнэлтийг уншина."],
    params: [I("c1", "Энгийн касс", 1, 8, 4), I("c2", "Шуурхай касс (≤ 10 бараа)", 0, 3, 1), I("c3", "Өөртөө үйлчлэх касс (≤ 15 бараа)", 0, 8, 4),
      { k: "qm", n: "Дараалал", opts: [["sep", "Тусдаа (касс бүр)"], ["pool", "Нэгдсэн (төрөл бүр нэг)"]], v: "sep" }, I("pat", "Тэвчээр: дараалал N хүнээс урт бол орхино", 3, 15, 8, "хүн"),
      { k: "rf", n: "Тавиур нөхөх давтамж", opts: [[30, "30 мин"], [60, "60 мин"], [120, "2 цаг"], [240, "4 цаг"]], v: 60 }, I("bud", "Ажилтны цагийн төсөв", 30, 160, 90, "цаг/өдөр")],
    actions: [{ k: "run", n: "Өдрийг тоглуулах", icon: "play", pri: true }, { k: "skip", n: "Төгсгөл рүү", icon: "zap" }, { k: "add", n: "Хувилбарыг хүснэгтэд", icon: "plus" },
      { k: "new", n: "Шинэ өдөр", icon: "shuffle" }],
    chart: { x: "Цаг", y: "Дарааллын урт, хүн", type: "line", series: QU.TY.map((n, k) => ({ n, c: QU.TC[k] })) },
    cols: ["Дараалал", "Энгийн", "Шуурхай", "Өөртөө", "N", "Нөхөлт, мин", "Хүлээлт, мин", "p90, мин", "Орхисон, %", "Алдсан, сая₮", "Цэвэр, сая₮"],
    view: B.stage(16, 7.2, { h: 3.6 }),
    reset() { seed = seed0(); key = ""; t = 0; run = false; runBtn(); draw(true); },
    onParam(k) { if (k === "rf" || k === "bud") X.step(3); else X.step(0); draw(false); },
    onAction(k) {
      if (k === "run") { if (t >= end() - 1e-6) t = 0; run = !run; runBtn(); X.step(1); draw(false); }
      else if (k === "skip") { run = false; runBtn(); t = end(); X.step(1); draw(true); X.step(4); }
      else if (k === "add") { X.step(2); X.row([P.qm === "pool" ? "нэгдсэн" : "тусдаа", P.c1, P.c2, P.c3, P.pat, +P.rf, +R.w.toFixed(2), +R.w90.toFixed(2), +(R.ab * 100).toFixed(1),
        +((R.lostQ + R.lostS) / 1e6).toFixed(2), +(R.net / 1e6).toFixed(2)]); }
      else if (k === "new") { seed = seed0(); key = ""; t = 0; run = false; runBtn(); draw(true); }
    },
    tick(dt) {
      if (run) { t = Math.min(end(), t + dt * 15); if (t >= end() - 1e-6) { run = false; runBtn(); X.step(4); X.result(verdict()); } }
      g10 += dt; if (g10 >= 0.1 && (run || K.moving)) { g10 = 0; FL.forEach((f) => { f.show(t); f.settle(); }); shelves(); brd.dirty(); } // 15 мин/с: алхалгүй шууд байрлана
    },
    read() {
      const qs = R.qt.map((q) => { const i = clamp(Math.round(t / 6), 0, Math.max(0, q.length - 1)); return q.length ? q[i][1] : 0; });
      return [["Цаг", hh(Math.min(t, QU.T + 60))], ["Дараалал (энгийн / шуурхай / өөртөө)", qs.map(nfi).join(" / "), "хүн"], ["Хүлээлт: дундаж", nf(R.w, 1), "мин"], ["Хүлээлт: p90", nf(R.w90, 1), "мин"],
        ["Сагсаа орхисон", pct(R.ab)], ["Алдсан борлуулалт", money(R.lostQ + R.lostS)], ["Ажилтны зардал", money(R.cost)], ["Цэвэр үр дүн", money(R.net)]];
    },
    busy: () => run,
    snap: () => ({ seed, t: +t.toFixed(3), run }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okSeed(s.seed); if (sd) seed = sd; calc();
      t = clamp(fin(+s.t), 0, end()); run = !!s.run && t < end() - 1e-6; runBtn(); draw(true);
    },
  };
};
M.queue.model = { QU, sim: quSim };

BIZ.engine("trd", M);
})();
