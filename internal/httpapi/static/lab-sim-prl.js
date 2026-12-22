/* surgalt.mn — лабораторийн хөдөлгүүр «prl» (Олон нийттэй харилцаа). Нийтлэг kit: lab-sim-bizk.js (SGBizKit) ← lab-sim-itk.js (SGLabKit).
   Туршилтын гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-bizk.js-ийн толгойд; дүрэм — tools/labdev/plan/spec-00-common.txt, spec-W3-mkt-prl.txt.
   viral  — [С/О] сошиал сүлжээн дэх тархалт: 150 зангилаа, 4 бүлгэм, 6 нөлөөлөгч, бие даасан цуврал, 200 давталт, шунахай сонголт
   poll   — [Ш] санал асуулгын самбар: 12 давалгаа, жинлэлт, deff, алдааны хязгаар, 5 даалгавар
   text   — [Ш] бичвэр ангилал: үүсгэсэн 240 бичвэр, токенизаци, TF-IDF, түлхүүр үгийн дүрэм ба энгийн Байес
   reput  — [Т] нэр хүнд: 5 оролцогч тал, PESO суваг, амлалт ба гүйцэтгэл, 8 улирал, 3 байгууллага
   crisis — [Т] хямралын харилцаа: 3 кейс, 6 үе шат (72 цаг), стратеги × хариуцлагын таарлын хүснэгт, цуурхал
   Бүтэц: горим бүр өөрийн «===== нэр =====» хэсэгт — цэвэр загвар + M.<нэр> = (X, K, B) => инстанс; цэвэр загварыг M.<нэр>.model-д хавсаргана.
   Бүх байгууллага, үйл явдал, бичвэр зохиомол, нэргүй; брэнд, платформын нэр бичихгүй («сошиал сүлжээ» г.м.). Өгөгдөл seed-ээс (сургалтын зохиомол өгөгдөл). */
(() => {
"use strict";
const KIT = window.SGLabKit, BIZ = window.SGBizKit; if (!KIT || !BIZ) return;
const { clamp, fin, nf, nfi, pack, keep, seed0, esc, tx, ramp, mixc, heat } = KIT;
const { rx, hash, st, money, pct, sgn, game, TEAM } = BIZ;
const M = {}, sum = (a) => a.reduce((s, v) => s + v, 0);
// хажуугийн самбарын жижиг хүснэгт (утгуудыг esc-ээр)
const tr = (cells, b) => `<tr${b ? ' style="font-weight:800;border-top:1px solid #cbd5e1"' : ""}>${cells.map((c, i) => `<td${i ? ' style="text-align:right;white-space:nowrap"' : ""}>${esc(c)}</td>`).join("")}</tr>`;
const tb = (cap, head, rows) => `<table style="width:100%;border-collapse:collapse;margin:6px 0;font-size:13px"><caption style="text-align:left;font-weight:800;padding:2px 0">${esc(cap)}</caption>`
  + (head ? `<tr>${head.map((h, i) => `<th style="text-align:${i ? "right" : "left"};color:#475569;font-weight:700">${esc(h)}</th>`).join("")}</tr>` : "") + rows.join("") + "</table>";
const floorTxt = (K, s, x, z, h = 0.3, c = "#1e293b", y = 0.13) => { const t = K.text(s, { h, size: 56, color: c }); t.rotation.x = -Math.PI / 2; t.position.set(x, y, z); K.root.add(t); return t; };
const P = (s) => `<p style="margin:4px 0;font-size:13px">${s}</p>`;

/* ======================= viral [С/О]: сошиал сүлжээн дэх тархалт =======================
   150 зангилаа: 4 бүлгэм × 36 гишүүн (дотор 0.12, хооронд 0.008 магадлалтай ирмэг) + 6 нөлөөлөгч (18–45 холбоо, 70 % нь «гэр» бүлгэмд).
   Бие даасан цуврал: шинээр идэвхжсэн зангилаа хөрш бүрийг НЭГ удаа оролдоно, p = 0.1·агуулга·цаг (нөлөөлөгчийн сул холбоос ×0.6).
   Түүвэрлэлт: «амьд ирмэгийн» тэгшитгэлээр — цуврал бүрд ирмэгийн чиглэл бүрт нэг U(0,1) (CRN: эхлүүлэгч, агуулга солиход ижил санамсаргүй тоо). */
const VR = { N: 150, C: 4, IN: 6, PIN: 0.12, POUT: 0.008, BASE: 0.1, WEAK: 0.6, CT: [0.8, 1.3, 1.5], CC: [0.5e6, 1e6, 2.5e6], TM: [1, 0.9, 1.2, 0.6],
  IP: 120000, OP: 200000, MC: 200, BE: 50, EMV: 1500, DT: 0.55, CH: 40 };
const VCN = ["А", "Б", "В", "Г"], VCC = ["#2563eb", "#16a34a", "#f97316", "#7c3aed"], VCT = ["Мэдээлэл", "Сэтгэл хөдлөл", "Видео"], VTM = ["Өглөө", "Үд", "Орой", "Шөнө"];
const VCX = [[-5.3, -1.55], [-1.9, -1.55], [-5.3, 1.75], [-1.9, 1.75]];
const vrName = (k) => (k < VR.IN ? `Нөлөөлөгч ${k + 1}` : `${VCN[k - VR.IN]} бүлгэмийн гишүүн`);
function vrWorld(seed) {
  const R = rx(hash(seed, "viral")), N = VR.N, nm = (N - VR.IN) / VR.C, com = [], E = [], pe = [], adj = Array.from({ length: N }, () => []), pos = [];
  const add = (a, b, w) => { const e = E.length; E.push([a, b]); pe.push(VR.BASE * w); adj[a].push([b, e, 0]); adj[b].push([a, e, 1]); };
  for (let i = 0; i < N - VR.IN; i++) com.push(Math.floor(i / nm));
  for (let i = 0; i < N - VR.IN; i++) for (let j = i + 1; j < N - VR.IN; j++) if (R() < (com[i] === com[j] ? VR.PIN : VR.POUT)) add(i, j, 1);
  for (let k = 0; k < VR.IN; k++) {
    const v = N - VR.IN + k, h = k % VR.C, d = R.int(18, 45), got = new Set(); com.push(h);
    while (got.size < d) { const c = R() < 0.7 ? h : R.int(0, VR.C - 1), m = c * nm + R.int(0, nm - 1); if (!got.has(m)) { got.add(m); add(v, m, VR.WEAK); } }
    for (let q = 0; q < k; q++) if (R() < 0.3) add(N - VR.IN + q, v, VR.WEAK);
  }
  const deg = adj.map((a) => a.length);
  for (let i = 0; i < N; i++) {
    if (i < N - VR.IN) { const c = VCX[com[i]], a = (i % nm) * 2.39996 + R() * 0.3, r = 0.25 + 1.15 * Math.sqrt(R()); pos.push([c[0] + Math.cos(a) * r, 0.3, c[1] + Math.sin(a) * r * 0.9]); }
    else { const c = VCX[com[i]], k = i - (N - VR.IN); pos.push([c[0] + (-3.6 - c[0]) * 0.62 + (k >= VR.C ? 0.55 : 0), 0.55, c[1] + (0.1 - c[1]) * 0.62 + (k >= VR.C ? 0.35 : 0)]); }
  }
  const reps = [0, 1, 2, 3].map((c) => { const m = []; for (let i = c * nm; i < (c + 1) * nm; i++) m.push(i); m.sort((a, b) => deg[a] - deg[b] || a - b); return m[m.length >> 1]; });
  const opt = [0, 1, 2, 3, 4, 5].map((k) => N - VR.IN + k).concat(reps), price = opt.map((v, k) => (k < VR.IN ? VR.IP * deg[v] : VR.OP));
  return { seed, E, pe, adj, com, deg, pos, opt, price };
}
const vrU = (W, rs) => { const R = rx(rs), U = new Float32Array(2 * W.E.length); for (let i = 0; i < U.length; i++) U[i] = R(); return U; };
// нэг цуврал: at[v] — идэвхжсэн алхам (−1 — үгүй), par[v] — дамжуулсан ирмэг, cum — алхам бүрийн хуримтлагдсан тоо
function vrRun(W, seeds, m, U, full) {
  const N = VR.N, at = new Int16Array(N).fill(-1), par = full ? new Int32Array(N).fill(-1) : null; let fr = [];
  for (const s of seeds) if (at[s] < 0) { at[s] = 0; fr.push(s); }
  const cum = [fr.length]; let t = 0;
  while (fr.length) {
    const nx = [];
    for (const u of fr) for (const [v, e, dr] of W.adj[u]) if (at[v] < 0 && U[2 * e + dr] < W.pe[e] * m) { at[v] = t + 1; if (par) par[v] = e; nx.push(v); }
    if (!nx.length) break; t++; fr = nx; cum.push(cum[t - 1] + nx.length);
  }
  return { at, par, cum, n: cum[cum.length - 1], T: t };
}
const vrCom = (W, at) => { const c = [0, 0, 0, 0]; at.forEach((a, i) => { if (a >= 0 && i < VR.N - VR.IN) c[W.com[i]]++; }); return c; };
const vrExp = (W, at) => { let n = 0; for (let i = 0; i < VR.N; i++) if (at[i] >= 0 || W.adj[i].some(([v]) => at[v] >= 0)) n++; return n; };
const vrCost = (W, ks, ct) => sum([...new Set(ks)].map((k) => W.price[k])) + VR.CC[ct];
function vrAgg(list) {
  const n = list.length, T = Math.max(...list.map((r) => r.cum.length)), cum = Array.from({ length: T }, (_, t) => sum(list.map((r) => r.cum[Math.min(t, r.cum.length - 1)])) / n);
  const v = list.map((r) => r.n).sort((a, b) => a - b), mu = sum(v) / n, sd = Math.sqrt(sum(v.map((x) => (x - mu) ** 2)) / Math.max(1, n - 1));
  return { n, mu, sd, lo: v[Math.floor(0.05 * (n - 1))], hi: v[Math.ceil(0.95 * (n - 1))], cum };
}
// шунахай: алхам бүрд дундаж хүрээг хамгийн их өсгөх эхлүүлэгч (ижил 50 цуврал, төсөвт багтах); job = {k, cand, …} кадраар хуваана
function vrGreedyJob(W, m, ct, bud, seeds) {
  const Us = Array.from({ length: VR.BE }, (_, r) => vrU(W, hash(W.seed, "be", r))), node = (ks) => ks.map((k) => W.opt[k]);
  // evN — зангилааны дугаараар (таны сонголт), ev — opt индексээр (нэр дэвшигч k ∈ 0…9)
  const evN = (nodes) => sum(Us.map((U) => vrRun(W, nodes, m, U).n)) / VR.BE, ev = (ks) => evN(node(ks));
  const J = { pick: [], i: 0, bestK: -1, bestV: -1, n: 0, mine: evN(seeds), done: false, v: 0,
    step() { // нэг нэр дэвшигчийг үнэлнэ
      if (J.done) return; const k = J.i, left = 2 - J.pick.length, cheap = Math.min(...W.price.filter((p, q) => !J.pick.includes(q) && q !== k));
      if (!J.pick.includes(k) && vrCost(W, J.pick.concat(k), ct) + left * cheap <= bud) { const v = ev(J.pick.concat(k)); J.n += VR.BE; if (v > J.bestV + 1e-9) { J.bestV = v; J.bestK = k; } }
      J.i++;
      if (J.i >= W.opt.length) { if (J.bestK < 0) J.bestK = W.price.map((p, q) => [p, q]).filter(([, q]) => !J.pick.includes(q)).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][1];
        J.pick.push(J.bestK); J.v = J.bestV; J.i = 0; J.bestK = -1; J.bestV = -1; if (J.pick.length === 3) { J.done = true; J.v = ev(J.pick); J.cum = vrAgg(Us.map((U) => vrRun(W, node(J.pick), m, U))).cum; } } } };
  return J;
}

M.viral = (X, K, B) => {
  const st = { seed: seed0(), runSeed: 0, t: 0, run: 0, k: 0, mc: 0, bst: 0 }; let W = vrWorld(st.seed), RUN = null, MC = null, BE = null, job = null, acc = 0;
  const cache = { mc: ["", null], be: ["", null] }; // [түлхүүр, үр дүн] — хамтрагчийн snap бүрд дахин тооцохгүй
  const ks = () => [X.p.s1, X.p.s2, X.p.s3].map((v) => clamp(Math.round(fin(+v)), 0, 9)), ct = () => clamp(Math.round(fin(+X.p.ct, 1)), 0, 2), tm = () => clamp(Math.round(fin(+X.p.tm)), 0, 3);
  const mult = () => VR.CT[ct()] * VR.TM[tm()], seeds = () => [...new Set(ks().map((k) => W.opt[k]))], bud = () => clamp(fin(+X.p.bud, 10), 2, 20) * 1e6, cost = () => vrCost(W, ks(), ct());
  K.put(K.plate(16, 7.2, "#d5dce6"));
  VCX.forEach((c, i) => floorTxt(K, `${VCN[i]} бүлгэм`, c[0], c[1] + (i < 2 ? -1.55 : 1.6), 0.26, VCC[i], 0.14));
  const nodes = K.inst(K.ballGeo(), VR.N), edges = K.inst(K.rodGeo(), 900, { shadow: false });
  const dash = B.dash({ w: 6.2, h: 4.4, at: [4.55, 0, -2.75], y: 0.6, cols: 1, rows: 2, title: "Кампанит ажлын тархалт" });
  dash.tile(0, 0, 1, 1, (c, x, y, w, h) => {
    const one = RUN ? vrCom(W, RUN.at.map((a) => (a >= 0 && a <= st.t ? a : -1))) : [0, 0, 0, 0], mu = MC ? MC.com : null;
    B.draw.cols(c, x, y, w, h, { labels: VCN.map((n) => `${n} бүлгэм`), series: [{ n: "Нэг цуврал", v: one, c: "#f97316" }].concat(mu ? [{ n: "Дундаж (200)", v: mu, c: "#2563eb" }] : []) },
      { s: 18, vals: true, fmt: (v) => nf(v, 0), yr: [0, 36] }); }, "Бүлгэм тус бүрийн хүрээ (36 гишүүнээс)");
  dash.tile(0, 1, 1, 1, (c, x, y, w, h) => {
    const n = RUN ? sum(RUN.cum.slice(0, st.t + 1).slice(-1)) : 0, q = w / 3;
    B.draw.kpi(c, x, y, q, h, { n: "Хүрсэн (нэг цуврал)", v: RUN ? `${n} (${pct(n / VR.N, 0)})` : "—" }, { s: 18 });
    B.draw.kpi(c, x + q, y, q, h, { n: "Дундаж ± σ (200)", v: MC ? `${nf(MC.mu, 1)} ± ${nf(MC.sd, 1)}` : "—" }, { s: 18 });
    B.draw.kpi(c, x + 2 * q, y, q, h, { n: "Шунахайгаас зөрүү", v: BE?.done ? pct(Math.max(0, (BE.v - BE.mine) / Math.max(1e-9, BE.v)), 1) : "—", light: BE?.done ? (BE.v - BE.mine < 0.03 * BE.v ? "ok" : "warn") : null },
      { s: 18 }); }, "Үр дүн");
  function paint() {
    const at = RUN ? RUN.at : null, sd = new Set(seeds()), lit = new Set();
    for (let i = 0; i < VR.N; i++) {
      const p = W.pos[i], inf = i >= VR.N - VR.IN, a = at && at[i] >= 0 && at[i] <= st.t ? at[i] : -1, r = (inf ? 0.16 : 0.085) * (a >= 0 ? 1.35 : 1);
      nodes.set(i, p[0], p[1] + (a >= 0 ? 0.08 : 0), p[2], r);
      nodes.color(i, a === 0 || (!RUN && sd.has(i)) ? "#facc15" : a > 0 ? ramp(clamp(a / 7, 0, 1) * 0.8 + 0.2, "heat") : mixc(VCC[W.com[i]], "#ffffff", inf ? 0.25 : 0.55));
      if (a > 0 && RUN.par[i] >= 0) lit.add(RUN.par[i]);
    }
    W.E.forEach(([u, v], e) => { if (e >= 900) return; const on = lit.has(e); edges.seg(e, W.pos[u], W.pos[v], on ? 0.03 : 0.009); edges.color(e, on ? "#f97316" : "#cbd5e1"); });
    for (let e = W.E.length; e < 900; e++) edges.hide(e);
    dash.dirty();
  }
  function chart() {
    const s = [{ n: "Нэг цуврал", c: "#f97316" }, { n: "Дундаж (200)", c: "#2563eb" }, { n: "Шунахай (50)", c: "#16a34a" }];
    X.chartCfg({ x: "Алхам", y: "Хуримтлагдсан хүрээ, хүн", type: "both", series: s, xr: [0, Math.max(6, RUN ? RUN.T : 0, MC ? MC.cum.length - 1 : 0)] });
    if (RUN) X.plotSet(0, RUN.cum.slice(0, st.t + 1).map((v, t) => [t, v])); if (MC) X.plotSet(1, MC.cum.map((v, t) => [t, +v.toFixed(2)]));
    if (BE?.done) X.plotSet(2, BE.cum.map((v, t) => [t, +v.toFixed(2)]));
  }
  function ui() {
    const sel = ks(), c = cost(), b = bud();
    let h = tb("Эхлүүлэгч болох боломжтой хүмүүс", ["", "Бүлгэм", "Холбоо", "Үнэ"], W.opt.map((v, k) => tr([`${sel.includes(k) ? "✓ " : ""}${vrName(k)}`, VCN[W.com[v]], W.deg[v], money(W.price[k])])));
    h += P(`Агуулга: ${esc(VCT[ct()])} (×${VR.CT[ct()]}, ${esc(money(VR.CC[ct()]))}), цаг: ${esc(VTM[tm()])} (×${VR.TM[tm()]}) → холбоос бүрийн магадлал ${nf(VR.BASE * mult(), 3)} `
      + `(нөлөөлөгчийнх ${nf(VR.BASE * VR.WEAK * mult(), 3)}). Нийт өртөг <b>${esc(money(c))}</b> / төсөв ${esc(money(b))}${c > b ? " — <b>хэтэрсэн</b>" : ""}.`);
    if (new Set(sel).size < 3) h += P("Анхаар: ижил эхлүүлэгчийг давхар сонгосон — нэг л удаа тоологдоно.");
    K.ui(h);
  }
  function fresh() { if (st.runSeed && !RUN) RUN = vrRun(W, seeds(), mult(), vrU(W, st.runSeed), true); if (RUN) st.t = clamp(st.t, 0, RUN.T); paint(); chart(); ui(); }
  const mcJob = () => { const m = mult(), sd = seeds(), L = []; return { kind: "mc", r: 0,
    step() { for (let q = 0; q < VR.CH && this.r < VR.MC; q++, this.r++) L.push(vrRun(W, sd, m, vrU(W, hash(W.seed, "mc", this.r)))); },
    get done() { return this.r >= VR.MC; }, fin() { const a = vrAgg(L); a.com = [0, 1, 2, 3].map((c) => sum(L.map((r) => vrCom(W, r.at)[c])) / L.length); return a; } }; };
  const ckey = () => JSON.stringify([st.seed, ks(), ct(), tm(), bud()]);
  const runMC = () => { const k = ckey(); if (cache.mc[0] !== k) { const j = mcJob(); while (!j.done) j.step(); cache.mc = [k, j.fin()]; } return cache.mc[1]; };
  const runBest = () => { const k = ckey(); if (cache.be[0] !== k) { const J = vrGreedyJob(W, mult(), ct(), bud(), seeds()); while (!J.done) J.step(); cache.be = [k, J]; } return cache.be[1]; };
  const row = (what, n, T) => { st.k++; X.row([st.k, what, ks().map((k) => vrName(k).replace(" бүлгэмийн гишүүн", "-гишүүн")).join(", "), VCT[ct()], VTM[tm()], +nf(n, 1), T, Math.round(cost() / Math.max(1, n))]); };
  const finishRun = () => { st.run = 0; const n = RUN.n, ex = vrExp(W, RUN.at); row("Нэг цуврал", n, RUN.T);
    X.result(`<b>Нэг цуврал:</b> ${n} хүн (${pct(n / VR.N, 0)}) ${RUN.T} алхамд хуваалцав; харсан нь ${ex} (оролцоо ${pct(n / Math.max(1, ex), 0)}), өртөг/хүрэлт ${esc(money(cost() / n))}.<br>`
      + `<b>Яагаад:</b> цуврал бүрд холбоос бүр санамсаргүй «амьд» эсэх нь өөр тул ижил тохиргоо дахин ${MC ? `${nf(MC.lo, 0)}–${nf(MC.hi, 0)} (90 %) хооронд` : "огт өөр"} үр дүн өгнө — `
      + "дүгнэлтийг «200 давталт»-ын дунджаар хийнэ."); X.step(1); };
  const comWhy = (cm) => { const sc = new Set(seeds().map((v) => W.com[v])), on = cm.filter((v, c) => sc.has(c)), off = cm.filter((v, c) => !sc.has(c));
    return off.length ? `эхлүүлэгчтэй бүлгэмд дунджаар ${nf(sum(on) / on.length, 1)}, эхлүүлэгчгүйд ${nf(sum(off) / off.length, 1)} хүн — бүлгэм хоорондын ирмэг цөөн (0.008) тул `
      + "тархалт голдуу нөлөөлөгчийн гүүрээр л дамждаг" : "дөрвөн бүлгэм бүгд эхлүүлэгчтэй тул бүлгэм хоорондын цөөн ирмэгээс үл хамаарна"; };
  const finishMC = (a) => { MC = a; cache.mc = [ckey(), a]; st.mc = 1; row("200 давталт", a.mu, a.cum.length - 1); X.step(2);
    X.result(`<b>200 давталтын дундаж:</b> ${nf(a.mu, 1)} хүн (σ ${nf(a.sd, 1)}, 90 % нь ${nf(a.lo, 0)}–${nf(a.hi, 0)}); өртөг/хүрэлт ${esc(money(cost() / Math.max(1, a.mu)))}.<br>`
      + `Бүлгэмүүдэд: ${a.com.map((v, c) => `${VCN[c]} ${nf(v, 1)}`).join(", ")}.<br><b>Яагаад:</b> R ≈ дундаж зэрэг × p = ${nf(sum(W.deg.slice(0, VR.N - VR.IN)) / (VR.N - VR.IN) * VR.BASE * mult(), 2)} `
      + `(1-ээс ${sum(W.deg.slice(0, VR.N - VR.IN)) / (VR.N - VR.IN) * VR.BASE * mult() < 1 ? "бага — тархалт эхлүүлэгчийн ойр орчимд унтарна" : "их — бүлгэмийн дотор өргөн тархана"}); ${comWhy(a.com)}.`); };
  const finishBest = (J) => { BE = J; cache.be = [ckey(), J]; st.bst = 1; row("Шунахай (50)", J.v, J.cum.length - 1); X.step(3);
    const gap = Math.max(0, (J.v - J.mine) / Math.max(1e-9, J.v)), cs = J.pick.map((k) => W.com[W.opt[k]]);
    X.result(`<b>Шунахай сонголт</b> (${nfi(J.n)} цуврал): ${esc(J.pick.map(vrName).join(", "))} — дундаж ${nf(J.v, 1)}; таных ${nf(J.mine, 1)} `
      + `(${J.mine >= J.v ? "шунахайгаас илүү эсвэл тэнцүү: шунахай арга оновчтойг баталгаажуулахгүй" : `зөрүү ${pct(gap, 1)}`}).<br>`
      + `<b>Яагаад:</b> хүрээ нь буурах өгөөжтэй — ${new Set(cs).size === 3 ? "шунахай арга 3 өөр бүлгэмийг сонгож давхцлаас зайлсхийв" : "давхцлыг тооцоод ч өндөр зэрэгтэй нөлөөлөгчийн хүрээ давамгайлав"}; `
      + `ижил бүлгэмийн хоёр эхлүүлэгч нэг хүмүүст давхар хүрдэг. (1 − 1/e) ≈ 63 %-ийн баталгаа нь зөвхөн нэгж өртөгтэй, яг үнэлгээтэй үед л хүчинтэй; `
      + "энд төсвийн хязгаар, «хамгийн хямд»-аар нөхөх дүрэм, 50 цувралын үнэлгээтэй тул шунахай нь зөвхөн жишиг."); };
  const regen = () => { st.seed = seed0(); st.runSeed = 0; st.t = 0; st.run = 0; st.k = 0; st.mc = 0; st.bst = 0; W = vrWorld(st.seed); RUN = MC = BE = job = null; fresh(); };
  return {
    title: "Сошиал сүлжээн дэх тархалт: эхлүүлэгч, агуулга, цаг",
    goal: "150 хүний сүлжээнд 3 эхлүүлэгч, агуулга, нийтлэх цагийг төсөвт багтааж сонгон <b>дундаж хүрээг</b> хамгийн их болгоно; нэг удаагийн цувралын хэлбэлзлийг "
      + "200 давталтын дундажтай, өөрийн сонголтыг шунахай сонголттой харьцуулна.",
    kit: ["3D граф: 4 бүлгэм, 6 нөлөөлөгч (том бөмбөлөг), идэвхжилт долгионоор (алхмаар өнгө)", "Тархалтын самбар: бүлгэм бүрийн хүрээ, дундаж ± σ",
      "Бие даасан цувралын 200 давталт ба шунахай сонголт", "Сургалтын зохиомол сүлжээ (seed)"],
    theory: "<p><b>Бие даасан цуврал:</b> алхам бүрд шинээр идэвхжсэн хүн хөрш бүрийг НЭГ удаа p магадлалтай идэвхжүүлнэ; p = 0.1 × агуулга (мэдээлэл 0.8, сэтгэл хөдлөл 1.3, "
      + "видео 1.5) × цаг (өглөө 1, үд 0.9, орой 1.2, шөнө 0.6); нөлөөлөгчийн олон сул холбоос ×0.6.</p><p><b>Сүлжээ:</b> бүлгэмийн дотор 0.12, хооронд 0.008 магадлалтай ирмэг — "
      + "бүлгэм хоорондын гүүр цөөн. R ≈ дундаж зэрэг × p: 1-ээс бага бол тархалт унтарна.</p><p><b>Санамсаргүй байдал:</b> нэг цувралын үр дүн хэлбэлзэл ихтэй тул Монте-Карлогийн "
      + "дундаж (200) ба 90 %-ийн завсраар дүгнэнэ.</p><p><b>Шунахай сонголт:</b> алхам бүрд дундаж хүрээг хамгийн их нэмэх эхлүүлэгчийг (50 ижил цуврал дээр) нэмнэ; хүрээ "
      + "буурах өгөөжтэй тул нэгж өртөгтэй, яг үнэлгээтэй үед л шунахай нь оновчтойн ≥ 63 %-д хүрнэ; энд төсвийн хязгаар, «хамгийн хямд»-аар нөхөх дүрэм, "
      + "50 цувралын Монте-Карлогийн үнэлгээтэй тул энэ баталгаа хүчингүй — шунахай нь зөвхөн жишиг. Нөлөөлөгчийн үнэ = 120 мянга ₮ × холбоо.</p>",
    steps: ["Эхлүүлэгч, агуулга, цагийг төсөвт багтааж сонгоно.", "«Нэг цуврал» ажиллуулж тархалтын долгионыг ажиглана.", "«200 давталт»-аар дундаж хүрээ, хэлбэлзлийг тооцоолно.",
      "«Шунахай сонголт»-той харьцуулж зөрүүг үнэлнэ."],
    params: [1, 2, 3].map((q) => ({ k: "s" + q, n: `Эхлүүлэгч ${q}`, opts: Array.from({ length: 10 }, (_, k) => [k, vrName(k)]), v: [6, 7, 0][q - 1] })).concat([
      { k: "ct", n: "Агуулга", opts: VCT.map((n, i) => [i, `${n} (×${VR.CT[i]})`]), v: 1 }, { k: "tm", n: "Нийтлэх цаг", opts: VTM.map((n, i) => [i, `${n} (×${VR.TM[i]})`]), v: 0 },
      { k: "bud", n: "Төсөв", u: "сая ₮", min: 2, max: 20, step: 0.5, v: 10 }]),
    actions: [{ k: "run", n: "Нэг цуврал", icon: "play", pri: true }, { k: "mc", n: "200 давталт", icon: "flask" }, { k: "best", n: "Шунахай сонголт", icon: "zap" },
      { k: "new", n: "Шинэ сүлжээ", icon: "shuffle" }],
    chart: { x: "Алхам", y: "Хуримтлагдсан хүрээ, хүн", type: "both", series: [{ n: "Нэг цуврал", c: "#f97316" }, { n: "Дундаж (200)", c: "#2563eb" }, { n: "Шунахай (50)", c: "#16a34a" }] },
    cols: ["№", "Үйлдэл", "Эхлүүлэгч", "Агуулга", "Цаг", "Хүрсэн", "Алхам", "₮ / хүрэлт"],
    view: B.stage(16, 7.2, { h: 4.8 }),
    reset: () => regen(),
    onParam(k) {
      if (k !== "bud") { st.runSeed = 0; st.t = 0; st.run = 0; RUN = null; } st.mc = 0; st.bst = 0; MC = null; BE = null; job = null;
      X.plotClear(); fresh(); X.step(0);
    },
    onAction(k) {
      if (job || st.run) { X.note("Тооцоо явагдаж байна — түр хүлээнэ үү"); return; }
      if (k === "new") { regen(); X.plotClear(); X.clearRows(); X.result(null); return; }
      if (cost() > bud()) { X.note(`Өртөг ${money(cost())} төсөв ${money(bud())}-өөс хэтэрлээ — хямд эхлүүлэгч эсвэл агуулга сонгоно уу`, true); return; }
      if (k === "run") { st.runSeed = hash(st.seed, "run", st.k + 1); st.t = 0; st.run = 1; acc = 0; RUN = vrRun(W, seeds(), mult(), vrU(W, st.runSeed), true); paint(); chart(); }
      else if (k === "mc") { job = mcJob(); X.note("200 давталт тооцоолж байна…"); }
      else if (k === "best") { job = vrGreedyJob(W, mult(), ct(), bud(), seeds()); job.kind = "best"; X.note("Шунахай сонголт: 3 × 10 нэр дэвшигч × 50 цуврал…"); }
    },
    tick(dt) {
      if (st.run && RUN) { acc += dt; while (acc >= VR.DT && st.run) { acc -= VR.DT; if (st.t < RUN.T) { st.t++; paint(); chart(); } if (st.t >= RUN.T) finishRun(); } }
      if (job) { job.step(); if (job.kind === "best" && job.done) { finishBest(job); job = null; chart(); dash.dirty(); }
      else if (job.kind === "mc" && job.done) { finishMC(job.fin()); job = null; chart(); dash.dirty(); } }
    },
    read() {
      const n = RUN ? RUN.cum[Math.min(st.t, RUN.cum.length - 1)] : 0, cm = RUN ? vrCom(W, RUN.at.map((a) => (a >= 0 && a <= st.t ? a : -1))) : null;
      const ex = RUN ? vrExp(W, RUN.at.map((a) => (a >= 0 && a <= st.t ? a : -1))) : 0;
      return [["Хүрсэн", RUN ? `${n} (${pct(n / VR.N, 0)})` : "—"], ["Алхам", RUN ? `${st.t} / ${RUN.T}` : "—"], ["Бүлгэм А·Б·В·Г", cm ? cm.join(" · ") : "—"],
        ["Өртөг / хүрэлт", money(cost() / Math.max(1, MC ? MC.mu : n || 1))], ["Оролцоо (хуваалцсан / харсан)", RUN ? pct(n / Math.max(1, ex), 0) : "—"],
        ["Олсон хэвлэлийн үнэ цэнэ", RUN ? money(Math.max(0, ex - seeds().length) * VR.EMV) : "—"], ["Дундаж (200)", MC ? `${nf(MC.mu, 1)} ± ${nf(MC.sd, 1)}` : "—"],
        ["Шунахайгаас зөрүү", BE?.done ? pct(Math.max(0, (BE.v - BE.mine) / Math.max(1e-9, BE.v)), 1) : "—"]];
    },
    busy: () => !!(st.run || job),
    snap: () => pack(st),
    load(s) {
      const s0 = st.seed; keep(st, s); st.seed = clamp(Math.floor(fin(+st.seed, 1)), 1, 4294967295); st.runSeed = Math.max(0, Math.floor(fin(+st.runSeed)));
      st.t = clamp(Math.round(fin(+st.t)), 0, 200); st.run = st.run && st.runSeed ? 1 : 0; st.k = clamp(Math.round(fin(+st.k)), 0, 1e6); st.mc = st.mc ? 1 : 0; st.bst = st.bst ? 1 : 0;
      if (st.seed !== s0) W = vrWorld(st.seed);
      RUN = st.runSeed ? vrRun(W, seeds(), mult(), vrU(W, st.runSeed), true) : null; job = null; acc = 0;
      MC = st.mc ? runMC() : null; BE = st.bst ? runBest() : null;
      K.settle(); fresh();
    },
  };
};
M.viral.model = { VR, world: vrWorld, run: vrRun, U: vrU, cost: vrCost, agg: vrAgg, greedy: vrGreedyJob };

/* ======================= poll [Ш]: санал асуулгын самбар =======================
   12 давалгаа, n 400–1500. Далд итгэл L_t: санамсаргүй алхам (σ 1.2 пп) + нэг давалгаанаас эхлэх −6 пп бодит уналт (seed-ээр).
   Бүлэг: нас 3 × бүс 3 (хүн амын хувь мэдэгдэнэ); түүвэр хазайлттай (залуу, хөдөө дутуу) → пост-стратификацийн жин w_g = W_g / (n_g / n).
   deff = 1 + CV²(жин), үр дүнтэй n = n / deff; итгэх завсар — Вилсон (жинлэсэн бол үр дүнтэй n-ээр; p = 0, 1-д ч зөв). */
const PL = { NW: 12, AGE: [0.38, 0.37, 0.25], REG: [0.48, 0.3, 0.22], AB: [0.6, 1.05, 1.45], RB: [1.25, 0.9, 0.65], AE: [-8, 0, 9], RE: [3, -1, -4], DROP: -6, Z: { 90: 1.6449, 95: 1.96, 99: 2.5758 } };
const PAG = ["18–34 нас", "35–54 нас", "55+ нас"], PRG = ["Нийслэл", "Аймгийн төв", "Сум, хөдөө"], PGC = ["#2563eb", "#16a34a", "#f97316", "#cbd5e1"];
const PGRP = [["all", "Бүгд"], ["a0", PAG[0]], ["a1", PAG[1]], ["a2", PAG[2]], ["r0", PRG[0]], ["r1", PRG[1]], ["r2", PRG[2]]], PABC = ["А", "Б", "В", "Г"];
const plIn = (g, c) => g === "all" || (g[0] === "a" ? Math.floor(c / 3) === +g[1] : c % 3 === +g[1]); // c = нас·3 + бүс
function plWorld(seed) {
  const R = rx(hash(seed, "poll")), drop = R.int(4, 10), pop = [], sb = []; let L = R.int(46, 56);
  for (let c = 0; c < 9; c++) { pop.push(PL.AGE[Math.floor(c / 3)] * PL.REG[c % 3]); sb.push(pop[c] * PL.AB[Math.floor(c / 3)] * PL.RB[c % 3]); }
  const sbt = sum(sb), wv = [];
  for (let w = 0; w < PL.NW; w++) {
    if (w) L += 1.2 * R.g(); const lv = L + (w >= drop ? PL.DROP : 0), n = Math.round(R.int(400, 1500) / 10) * 10, cells = [];
    let left = n; for (let c = 0; c < 9; c++) { const k = c === 8 ? left : Math.min(left, R.binom(left, sb[c] / sum(sb.slice(c)) * 1)); cells.push(k); left -= k; }
    wv.push({ L: lv, n, c: cells.map((k, c) => { const p = clamp((lv + PL.AE[Math.floor(c / 3)] + PL.RE[c % 3]) / 100, 0.02, 0.98); return [k, R.binom(k, p)]; }) });
  }
  const T = plTasks(R.fork("task"), { seed, pop, sb: sb.map((v) => v / sbt), wv, drop });
  return { seed, pop, sb: sb.map((v) => v / sbt), wv, drop, T };
}
// est(W, w, g, wt) → {x, n, p, ne, deff} — g бүлгийн доторх үнэлгээ; жинлэсэн бол W_g-ийг бүлгийн дотор хэвийн болгоно
function plEst(W, w, g, wt) {
  const C = W.wv[w].c, ix = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => plIn(g, c) && C[c][0] > 0), n = sum(ix.map((c) => C[c][0])), x = sum(ix.map((c) => C[c][1]));
  if (!wt || !n) return { x, n, p: n ? x / n : 0, ne: n, deff: 1 };
  const Wt = sum(ix.map((c) => W.pop[c])), p = sum(ix.map((c) => W.pop[c] / Wt * C[c][1] / C[c][0])), wr = ix.map((c) => W.pop[c] / Wt / (C[c][0] / n));
  const deff = 1 + sum(ix.map((c, j) => C[c][0] * (wr[j] - 1) ** 2)) / n; return { x, n, p, ne: n / deff, deff };
}
const plCI = (e, z) => (e.n ? st.wilson(e.p * e.ne, e.ne, z) : [0, 1]);
// 4 хувилбар: зөв + 3 төөрөгдүүлэгч (формат давхцвал төөрөгдүүлэгчийг ×1.3-аар шилжүүлнэ), seed-ээр холино
const plOpts = (R, ok, alt, fmt) => {
  const v = [ok].concat(alt), F = [fmt(ok)];
  for (let i = 1; i < 4; i++) { for (let g = 0; g < 12 && F.includes(fmt(v[i])); g++) v[i] = v[i] * 1.3 + (v[i] === 0 ? 1 : 0); F.push(fmt(v[i])); }
  const o = R.shuffle([0, 1, 2, 3]); return { opts: o.map((k) => F[k]), ans: o.indexOf(0) };
};
function plTasks(R, W) {
  const T = [], adj = R() < 0.5, a = adj ? W.drop - 1 : R.pick([0, 1, 2].map((d) => (d + W.drop + 2) % (PL.NW - 1)).filter((q) => q + 1 !== W.drop)), b = a + 1;
  // 1 — хоёр давалгааны өөрчлөлт (жинлээгүй, нийт)
  const e1 = plEst(W, a, "all", 0), e2 = plEst(W, b, "all", 0), pr = st.prop2(e2.x, e2.n, e1.x, e1.n), bk = pr.p < 0.01 ? 0 : pr.p < 0.05 ? 1 : pr.p < 0.1 ? 2 : 3;
  T.push({ q: `${a + 1} → ${b + 1}-р давалгаа: нийт итгэлийн өөрчлөлтийн (жинлээгүй) хоёр хувийн тестийн p-утга аль завсарт вэ?`, opts: ["p < 0.01", "0.01 ≤ p < 0.05", "0.05 ≤ p < 0.10", "p ≥ 0.10"],
    ans: bk, why: `Δ = ${sgn(pr.diff * 100, 1)} пп, z = ${nf(pr.z, 2)}, p = ${nf(pr.p, 4)}; далд (үнэн) түвшин ${sgn(W.wv[b].L - W.wv[a].L, 1)} пп өөрчлөгдсөн`
      + `${W.drop === b ? " (үүнээс −6 пп нь бодит уналт)" : " (санамсаргүй шилжилт)"}.`, w: [a, b], g: "all" });
  // 2 — дэд бүлгийн алдааны хязгаар
  const w2 = R.int(0, PL.NW - 1), g2 = "a0", s2 = plEst(W, w2, g2, 0), all2 = plEst(W, w2, "all", 0), m2 = 196 * Math.sqrt(s2.p * (1 - s2.p) / Math.max(1, s2.n)), mA = 196 * Math.sqrt(all2.p * (1 - all2.p) / all2.n);
  const o2 = plOpts(R, m2, [mA, m2 * 2, m2 / 2], (v) => `± ${nf(v, 1)} пп`);
  T.push({ q: `${w2 + 1}-р давалгаа, ${PAG[0]} (жинлээгүй, 95 %): алдааны хязгаар хэд вэ?`, ...o2, why: `n = ${s2.n}, p̂ = ${pct(s2.p, 1)} → 1.96·√(p̂(1 − p̂)/n) = ± ${nf(m2, 1)} пп; `
    + `нийт түүврийн (n = ${all2.n}) ± ${nf(mA, 1)} пп-ийг дэд бүлэгт хэрэглэвэл хэт итгэлтэй болно.`, w: [w2], g: g2 });
  // 3 — жинлэсэн − жинлээгүй
  const w3 = R.int(0, PL.NW - 1), u3 = plEst(W, w3, "all", 0), q3 = plEst(W, w3, "all", 1), d3 = (q3.p - u3.p) * 100, f3 = (v) => `${sgn(v, 1)} пп`;
  const o3 = plOpts(R, d3, [-d3 + (Math.abs(d3) < 0.4 ? 1.5 : 0), d3 * 2 + (Math.abs(d3) < 0.4 ? 2.5 : 0), d3 / 2 - (Math.abs(d3) < 0.4 ? 1.2 : 0)], f3);
  T.push({ q: `${w3 + 1}-р давалгаа (нийт): жинлэсэн үнэлгээ жинлээгүйгээс хэдээр ялгаатай вэ?`, ...o3, why: `жинлээгүй ${pct(u3.p, 1)}, жинлэсэн ${pct(q3.p, 1)} → ${f3(d3)}; `
    + "түүвэрт залуучууд, хөдөөгийнхөн дутуу, тэдний итгэл өөр тул жингүй үнэлгээ хазайна.", w: [w3], g: "all" });
  // 4 — deff ба үр дүнтэй n
  const w4 = R.int(0, PL.NW - 1), q4 = plEst(W, w4, "all", 1), o4 = plOpts(R, q4.ne, [q4.n, q4.n * q4.deff, q4.n / q4.deff ** 2], (v) => `≈ ${nfi(v)}`);
  T.push({ q: `${w4 + 1}-р давалгаа: жинлэлтийн дараах үр дүнтэй түүврийн хэмжээ хэд вэ?`, ...o4, why: `deff = 1 + CV²(жин) = ${nf(q4.deff, 3)} → n / deff = ${q4.n} / ${nf(q4.deff, 3)} ≈ ${nfi(q4.ne)}; `
    + `алдааны хязгаар √deff = ${nf(Math.sqrt(q4.deff), 2)} дахин өргөснө.`, w: [w4], g: "all" });
  // 5 — тасалсан тэнхлэгийн «худал хүчин зүйл»
  const va = plEst(W, 0, "all", 1).p * 100, vb = plEst(W, PL.NW - 1, "all", 1).p * 100, y0 = Math.floor(Math.min(va, vb) - 3), lf = (Math.abs(vb - va) / (Math.min(va, vb) - y0)) / (Math.abs(vb - va) / Math.min(va, vb));
  const o5 = plOpts(R, lf, [1, lf / 2 < 1.2 ? lf + 3 : lf / 2, lf * 1.6], (v) => nf(v, 1));
  T.push({ q: `1 ба 12-р давалгааг тэнхлэг ${y0}-аас эхэлсэн графикт харьцуулбал «худал хүчин зүйл» (графикийн өөрчлөлт / өгөгдлийн өөрчлөлт) хэд вэ?`, ...o5,
    why: `өгөгдөл ${nf(va, 1)} → ${nf(vb, 1)} %; бага утгын баганын өндөр ${nf(Math.min(va, vb) - y0, 1)} (тэнхлэг ${y0}-аас) тул LF = ${nf(Math.min(va, vb), 1)} / ${nf(Math.min(va, vb) - y0, 1)} = ${nf(lf, 1)}; `
      + "тэнхлэгийг 0-ээс эхлүүлбэл LF = 1.", w: [0, PL.NW - 1], g: "all", y0 });
  return T;
}

M.poll = (X, K, B) => {
  const st0 = { seed: seed0(), task: 0, ok: 0, tries: 0 }, S = st0; let W = plWorld(S.seed);
  const wv = () => clamp(Math.round(fin(+X.p.wave, 12)), 1, PL.NW) - 1, grp = () => (PGRP.some((q) => q[0] === X.p.grp) ? X.p.grp : "all"), z = () => PL.Z[+X.p.cf] || 1.96;
  const est = (w) => plEst(W, w, grp(), X.p.wt ? 1 : 0), cur = () => est(wv()), moe = (e) => { const c = plCI(e, z()); return (c[1] - c[0]) / 2; };
  K.put(K.plate(16, 7.2, "#d5dce6"));
  const dash = B.dash({ w: 8.4, h: 4.6, at: [-3.4, 0, -2.75], y: 0.55, cols: 2, rows: 2, title: "Санал асуулгын самбар" });
  dash.tile(0, 0, 1, 1, (c, x, y, w, h) => {
    const E = Array.from({ length: PL.NW }, (_, q) => est(q)), C = E.map((e) => plCI(e, z())), P2 = E.map((e, q) => [q + 1, e.p * 100]), vals = C.flat().map((v) => v * 100);
    const yr = X.p.zero ? [0, 100] : [Math.floor(Math.min(...vals) - 2), Math.ceil(Math.max(...vals) + 2)];
    B.draw.lines(c, x, y, w, h, [{ n: "үнэлгээ", pts: P2, c: "#1e3a8a", dots: true }, { n: "дээд", pts: C.map((q, i) => [i + 1, q[1] * 100]), c: "#93c5fd", dash: true },
      { n: "доод", pts: C.map((q, i) => [i + 1, q[0] * 100]), c: "#93c5fd", dash: true }], { s: 17, xr: [1, PL.NW], yr, band: [{ x0: wv() + 0.6, x1: wv() + 1.4, c: "rgba(250,204,21,.25)" }] }); },
    "Итгэлийн хандлага, % (тасархай — итгэх завсар)");
  dash.tile(1, 0, 1, 1, (c, x, y, w, h) => {
    const C = W.wv[wv()].c, n = W.wv[wv()].n;
    B.draw.tablex(c, x, y, w, h, { cols: ["Нас \\ бүс", ...PRG.map((r) => r.split(" ")[0]), "Түүвэр/хүн ам"], rows: PAG.map((a, i) => [a, ...[0, 1, 2].map((r) => {
      const q = C[i * 3 + r]; return q[0] ? `${q[0]}: ${pct(q[1] / q[0], 0)}` : "0"; }), `${pct(sum([0, 1, 2].map((r) => C[i * 3 + r][0])) / n, 0)} / ${pct(PL.AGE[i], 0)}`]),
      hl: (r, i) => (i === 0 ? mixc(PGC[r], "#ffffff", 0.7) : null) }, { s: 17, rh: 44, cw: [1.3, 1.1, 1.1, 1.1, 1.4] }); }, "Сонгосон давалгааны түүвэр: n ба итгэлийн хувь");
  dash.tile(0, 1, 1, 1, (c, x, y, w, h) => {
    const T = W.T[S.task]; if (!T) { tx(c, "Бүх 5 даалгавар дууслаа", x + w / 2, y + h / 2, { s: 26, w: 800, a: "center", c: "#16a34a" }); return; }
    const yy = KIT.wrap(c, `${S.task + 1}/5. ${T.q}`, x + 10, y + 22, w - 20, 26, { s: 18, w: 700, c: "#0f172a" }, 4);
    T.opts.forEach((o, i) => { tx(c, `${PABC[i]}) ${o}`, x + 18, yy + 10 + i * 30, { s: 18, c: +X.p.ans === i ? "#1d4ed8" : "#334155", w: +X.p.ans === i ? 800 : 600, max: w - 30 }); }); }, "Даалгавар");
  dash.tile(1, 1, 1, 1, (c, x, y, w, h) => {
    const e = cur(), hw = w / 2, hh = h / 2;
    B.draw.kpi(c, x, y, hw, hh, { n: `Үнэлгээ (${+X.p.cf} %)`, v: `${pct(e.p, 1)} ± ${nf(moe(e) * 100, 1)}` }, { s: 17 });
    B.draw.kpi(c, x + hw, y, hw, hh, { n: "n / үр дүнтэй n", v: `${e.n} / ${nfi(e.ne)}` }, { s: 17 });
    B.draw.kpi(c, x, y + hh, hw, hh, { n: "deff", v: nf(e.deff, 2), light: e.deff > 1.5 ? "warn" : null }, { s: 17 });
    B.draw.kpi(c, x + hw, y + hh, hw, hh, { n: "Даалгавар", v: `${Math.min(S.task, 5)} / 5`, light: S.task >= 5 ? "ok" : null }, { s: 17 }); }, "Үзүүлэлт");
  // 100 хүн: сонгосон давалгааны түүврийн бүтэц (жинлэсэн бол хүн амын бүтэц); өнгө — нас, сонгоогүй бүлэг саарал
  const crowd = B.crowd(100, { palette: PGC, v: 3 });
  function people() {
    const C = W.wv[wv()].c, n = W.wv[wv()].n, sh = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((c) => (X.p.wt ? W.pop[c] : C[c][0] / n)), cnt = sh.map((v) => Math.floor(v * 100)), g = grp();
    let left = 100 - sum(cnt); sh.map((v, c) => [v * 100 - cnt[c], c]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, c]) => { if (left > 0) { cnt[c]++; left--; } });
    let i = 0; cnt.forEach((k, c) => { for (let j = 0; j < k; j++, i++) crowd.set(i, 2.7 + (i % 10) * 0.5, -1.5 + Math.floor(i / 10) * 0.48, Math.PI, plIn(g, c) ? Math.floor(c / 3) : 3); });
  }
  floorTxt(K, "100 хүн: түүврийн бүтэц (жинлэвэл — хүн амын)", 4.95, 3.3, 0.24, "#334155", 0.14);
  function chart() {
    const E = Array.from({ length: PL.NW }, (_, q) => est(q)), C = E.map((e) => plCI(e, z())), vals = C.flat().map((v) => v * 100);
    X.chartCfg({ x: "Давалгаа", y: "Итгэл, %", type: "both", xr: [1, PL.NW], yr: X.p.zero ? [0, 100] : [Math.floor(Math.min(...vals) - 2), Math.ceil(Math.max(...vals) + 2)],
      series: [{ n: "Үнэлгээ", c: "#1e3a8a" }, { n: "Дээд хязгаар", c: "#93c5fd" }, { n: "Доод хязгаар", c: "#93c5fd" }] });
    X.plotSet(0, E.map((e, q) => [q + 1, +(e.p * 100).toFixed(2)])); X.plotSet(1, C.map((q, i) => [i + 1, +(q[1] * 100).toFixed(2)])); X.plotSet(2, C.map((q, i) => [i + 1, +(q[0] * 100).toFixed(2)]));
  }
  function ui() {
    const g = grp(), ch = Array.from({ length: PL.NW - 1 }, (_, q) => { const a = plEst(W, q, g, 0), b = plEst(W, q + 1, g, 0); return [q, st.prop2(b.x, b.n, a.x, a.n)]; });
    const sig = ch.filter(([, r]) => r.p < 0.05).length;
    let h = tb(`Дараалсан давалгааны өөрчлөлт (${PGRP.find((q) => q[0] === g)[1]}, жинлээгүй)`, ["", "Δ, пп", "p"],
      ch.map(([q, r]) => tr([`${q + 1} → ${q + 2}`, sgn(r.diff * 100, 1), nf(r.p, 3) + (r.p < 0.05 ? " *" : "")])));
    h += P(`<b>Олон харьцуулалт:</b> 11 хосыг тус бүр α = 0.05-аар шалгахад ялгаагүй байсан ч ядаж нэг «*» гарах магадлал 1 − 0.95<sup>11</sup> ≈ 43 %; Бонферрони: p &lt; 0.05/11 ≈ 0.0045. `
      + `Одоо ${sig} хос «*».`);
    const T = W.T[S.task]; if (T) h += P(`<b>Даалгавар ${S.task + 1}/5:</b> ${esc(T.q)}<br>${T.opts.map((o, i) => `${PABC[i]}) ${esc(o)}`).join("<br>")}`);
    K.ui(h);
  }
  function fresh() { chart(); ui(); people(); dash.dirty(); }
  const regen = () => { S.seed = seed0(); S.task = 0; S.ok = 0; S.tries = 0; W = plWorld(S.seed); fresh(); };
  return {
    title: "Санал асуулгын самбар: алдааны хязгаар, жин, хандлага",
    goal: "12 давалгааны санал асуулгаар итгэлийн хандлагыг уншиж, <b>5 даалгаврыг</b> шийднэ: бодит өөрчлөлтийг санамсаргүй хэлбэлзлээс ялгах, дэд бүлгийн алдааны хязгаар, "
      + "жинлэлтийн нөлөө, deff ба үр дүнтэй n, тасалсан тэнхлэгийн төөрөгдөл.",
    kit: ["Самбар: хандлага + итгэх завсар, түүврийн нас × бүсийн хүснэгт, даалгавар, үзүүлэлт", "100 хүний бүлэг: түүврийн бүтэц (жинлэвэл хүн амын бүтэц)",
      "Хоёр хувийн тест, Вилсоны завсар, пост-стратификацийн жин", "Сургалтын зохиомол өгөгдөл (seed)"],
    theory: "<p><b>Алдааны хязгаар:</b> z·√(deff·p(1 − p)/n), z = 1.645 / 1.96 / 2.576 (90 / 95 / 99 %). Завсрыг Вилсоны томьёогоор (p = 0 эсвэл 1 үед ч зөв).</p>"
      + "<p><b>Жинлэлт:</b> бүлэг бүрийн жин w<sub>g</sub> = хүн амын хувь / түүврийн хувь; жинлэсэн үнэлгээ = Σ W<sub>g</sub>·p̂<sub>g</sub>. deff = 1 + CV²(w), үр дүнтэй n = n/deff.</p>"
      + "<p><b>Өөрчлөлт:</b> хоёр хувийн z тест: z = (p̂<sub>2</sub> − p̂<sub>1</sub>)/√(p̄(1 − p̄)(1/n<sub>1</sub> + 1/n<sub>2</sub>)). 11 хосыг шалгавал олон харьцуулалтын засвар хэрэгтэй.</p>"
      + "<p><b>Худал хүчин зүйл</b> (Тафт): графикт харагдах өөрчлөлт / өгөгдлийн өөрчлөлт; тэнхлэгийг тасалбал 1-ээс их болно.</p>",
    steps: ["Хоёр давалгааны өөрчлөлтийн ач холбогдлыг тестлэнэ.", "Дэд бүлгийн алдааны хязгаарыг тооцно.", "Жинлэсэн ба жинлээгүй үнэлгээг харьцуулна.",
      "deff ба үр дүнтэй n-ийг тооцно.", "Тасалсан тэнхлэгийн «худал хүчин зүйл»-ийг үнэлнэ."],
    params: [{ k: "wave", n: "Давалгаа", u: "", min: 1, max: PL.NW, step: 1, v: PL.NW }, { k: "grp", n: "Бүлэг", opts: PGRP, v: "all" }, { k: "wt", n: "Жинлэх", bool: true, v: false },
      { k: "cf", n: "Итгэх түвшин", opts: [[90, "90 %"], [95, "95 %"], [99, "99 %"]], v: 95 }, { k: "zero", n: "Тэнхлэг 0-ээс", bool: true, v: true },
      { k: "ans", n: "Хариулт", opts: PABC.map((a, i) => [i, a]), v: 0 }],
    actions: [{ k: "check", n: "Хариу шалгах", icon: "check", pri: true }, { k: "new", n: "Шинэ судалгаа", icon: "shuffle" }],
    chart: { x: "Давалгаа", y: "Итгэл, %", type: "both", series: [{ n: "Үнэлгээ", c: "#1e3a8a" }, { n: "Дээд хязгаар", c: "#93c5fd" }, { n: "Доод хязгаар", c: "#93c5fd" }] },
    cols: ["Даалгавар", "Хариулт", "Зөв", "Оролдлого", "Тайлбар"],
    view: B.stage(16, 7.2, { h: 4.8 }),
    reset: () => regen(),
    onParam() { fresh(); },
    onAction(k) {
      if (k === "new") { regen(); X.clearRows(); X.result(null); return; }
      const T = W.T[S.task]; if (!T) { X.note("Бүх даалгавар дууссан — «Шинэ судалгаа»"); return; }
      const a = clamp(Math.round(fin(+X.p.ans)), 0, 3), ok = a === T.ans; S.tries++;
      X.row([S.task + 1, `${PABC[a]}) ${T.opts[a]}`, ok ? "тийм" : "үгүй", S.tries, ok ? T.why.slice(0, 120) : "—"]);
      if (!ok) { X.note(`Буруу. ${S.task === 0 ? "Давалгаа, бүлгийг сонгож хүснэгтийн тоогоор тооцно уу" : "Параметрээр давалгаа, бүлэг, жинг тохируулж самбараас уншина уу"}`, true); fresh(); return; }
      X.step(S.task); S.ok++;
      X.result(`<b>Даалгавар ${S.task + 1} зөв:</b> ${esc(T.opts[T.ans])}.<br><b>Яагаад:</b> ${esc(T.why)}<br>`
        + `${S.task === 0 && W.T.length ? `Олон давалгааг ээлж дараалан шалгавал санамсаргүй «*» гарах эрсдэл өсдөг.` : ""}`);
      S.task++; S.tries = 0; fresh();
    },
    read() {
      const e = cur(), c = plCI(e, z()), u = plEst(W, wv(), grp(), 0), q = plEst(W, wv(), grp(), 1);
      return [["Давалгаа", `${wv() + 1} (n = ${e.n})`], ["Үнэлгээ", `${pct(e.p, 1)} ± ${nf(moe(e) * 100, 1)} пп`], ["Итгэх завсар", `[${nf(c[0] * 100, 1)}; ${nf(c[1] * 100, 1)}] %`],
        ["deff / үр дүнтэй n", `${nf(q.deff, 2)} / ${nfi(q.ne)}`], ["Жинлэсэн − жинлээгүй", `${sgn((q.p - u.p) * 100, 1)} пп`], ["Даалгавар", `${Math.min(S.task, 5)} / 5`],
        ["Зөв хариулт", `${S.ok}`]];
    },
    busy: () => false,
    snap: () => pack(S),
    load(s) {
      const s0 = S.seed; keep(S, s); S.seed = clamp(Math.floor(fin(+S.seed, 1)), 1, 4294967295); S.task = clamp(Math.round(fin(+S.task)), 0, 5);
      S.ok = clamp(Math.round(fin(+S.ok)), 0, 5); S.tries = clamp(Math.round(fin(+S.tries)), 0, 1e6);
      if (S.seed !== s0) W = plWorld(S.seed); K.settle(); fresh(); crowd.settle();
    },
  };
};
M.poll.model = { PL, world: plWorld, est: plEst, ci: plCI, tasks: plTasks };

/* ======================= text [Ш]: бичвэр ангилал =======================
   240 богино бичвэрийг загвар өгүүлбэр + ~140 үгийн сангаас ҮҮСГЭНЭ (нэргүй «байгууллага»-ын тухай; 4 сэдэв × 3 өнгө аяс, 15 % нь өөр сэдвийн үг,
   10 % нь холимог өнгө аястай). 30 хоногт тараана; seed-ээр сонгосон 3 өдөр сөрөг бичвэр огцом өснө. Дамжлага: \p{L} токен → жижиг үсэг → зогсох үг →
   дагавар тайрах (язгуур ≥ 3 үсэг) → n-грамм → доод df (сургалтын олонлогоор) → ангилагч. Үзүүлэлтийг ШАЛГАЛТЫН олонлог дээр. */
const TXW = {
  top: [["үйлчилгээ үйлчилгээг үйлчилгээний үйлчилгээнд", "ажилтан ажилтантай ажилтнууд", "хүлээлгэ хүлээлгийн", "дугаар дугаарын", "салбар салбарт салбарын",
    "харилцагч харилцагчийн харилцагчид", "хариулт хариултыг", "зөвлөгөө зөвлөгөөг"],
  ["үнэ үнийн үнээр", "төлбөр төлбөрийн төлбөрийг", "хямдрал хямдралын", "шимтгэл шимтгэлийг", "тариф тарифын тарифыг", "зардал зардлыг", "хөнгөлөлт хөнгөлөлтийг хөнгөлөлтийн", "мөнгө мөнгөөр"],
  ["аюулгүй аюулгүйн", "осол ослын", "хамгаалалт хамгаалалтын", "эрсдэл эрсдэлийг эрсдэлийн", "шалгалт шалгалтыг шалгалтын", "дүрэм дүрмийг", "гэмтэл гэмтлийн", "хяналт хяналтыг хяналтын"],
  ["байгаль байгалийн", "бохирдол бохирдлыг", "хог хогийг хогийн", "агаар агаарын", "мод модыг модны", "утаа утааг утааны", "ногоон ногооны", "ус усыг усны"]],
  tone: [["сайн", "сайжирсан", "найрсаг", "хурдан", "талархаж", "гайхалтай", "тохиромжтой", "ханамжтай", "итгэлтэй", "баярлалаа"],
    ["мэдээлэл мэдээллийг", "зарлал", "өөрчлөлт өөрчлөлтийн", "хуваарь хуваарийг", "танилцуулав", "мэдэгдэв", "төлөвлөгөө", "хурал хурлын", "тайлан тайланг", "шинэчлэл"],
    ["муу", "удаан", "гомдол гомдлоо", "буруу", "хэтэрхий", "асуудал асуудлыг", "дундуур", "хангалтгүй", "дордсон", "хариуцлагагүй"]],
  stop: "энэ тэр нь бол ч их маш байна байсан юм гэж болон ба дээр одоо бас манай бид та л шүү өнөөдөр бүх".split(" "), org: ["байгууллага", "байгууллагын", "байгууллагад"] };
const TXS = ["ийн", "ийг", "ний", "ууд", "үүд", "аар", "ээр", "оор", "өөр", "тай", "тэй", "той", "аас", "ээс", "оос", "өөс", "ын", "ыг", "нд", "д"].sort((a, b) => b.length - a.length);
const TXSTOP = new Set(TXW.stop), TXT = ["Үйлчилгээ", "Үнэ", "Аюулгүй байдал", "Байгаль орчин"], TXN = ["Эерэг", "Төвийг сахисан", "Сөрөг"];
const TXC = [["#2563eb", "#f97316", "#dc2626", "#16a34a"], ["#16a34a", "#64748b", "#dc2626"]];
function txWorld(seed) {
  const R = rx(hash(seed, "text")), pick = (a) => a[Math.floor(R() * a.length)], form = (g) => pick(pick(g).split(" ")), spike = R.int(6, 24), docs = [];
  const dw = Array.from({ length: 30 }, (_, d) => (d >= spike && d < spike + 3 ? 3 : 1)), dt = sum(dw);
  for (let i = 0; i < 240; i++) {
    let u = R() * dt, day = 0; while (day < 29 && u >= dw[day]) { u -= dw[day]; day++; }
    const t = R.int(0, 3), sp = dw[day] > 1, o = R() < (sp ? 0.8 : 0.3) ? 2 : R() < 0.5 ? 0 : 1, w = [];
    if (R() < 0.5) w.push(pick(["энэ", "манай", "өнөөдөр", "бид"])); w.push(pick(TXW.org));
    w.push(form(TXW.top[t])); if (R() < 0.5) w.push(form(TXW.top[t])); if (R() < 0.15) w.push(form(TXW.top[(t + R.int(1, 3)) % 4]));
    if (R() < 0.4) w.push(pick(["маш", "их"])); w.push(form(TXW.tone[o].map((s) => s))); if (R() < 0.4) w.push(form(TXW.tone[o])); if (R() < 0.1) w.push(form(TXW.tone[(o + R.int(1, 2)) % 3]));
    for (let k = R.int(0, 2); k > 0; k--) w.splice(R.int(1, w.length), 0, pick(TXW.stop)); w.push(pick(["байна", "байсан", "юм"]));
    const W2 = w.map((s, j) => (j === 0 ? s[0].toUpperCase() + s.slice(1) : R() < 0.08 ? s.toUpperCase() : R() < 0.08 ? s[0].toUpperCase() + s.slice(1) : s));
    docs.push({ s: W2.join(" ") + pick([".", "!", "."]), t, o, day });
  }
  return { seed, docs, spike, perm: R.fork("split").shuffle(docs.map((d, i) => i)) };
}
// дагавар тайрагч: урт дагаврыг түрүүлж, язгуур ≥ 3 үсэг; «г» зөвхөн давхар эгшгийн дараа (үйлчилгээг → үйлчилгээ)
const txStem = (w) => { for (const s of TXS) if (w.endsWith(s) && [...w].length - [...s].length >= 3) return w.slice(0, w.length - s.length);
  return /([аэиоуөүяеё])\1г$/u.test(w) && w.length >= 5 ? w.slice(0, -1) : w; };
function txTok(s, o) {
  let t = String(s).match(/\p{L}+/gu) || []; if (o.low) t = t.map((w) => w.toLowerCase()); if (o.stop) t = t.filter((w) => !TXSTOP.has(w.toLowerCase())); if (o.stem) t = t.map(txStem);
  return o.ng === 2 ? t.concat(t.slice(1).map((w, i) => `${t[i]}_${w}`)) : t;
}
// fit: сургалтын олонлог → үгийн сан (df ≥ mindf), idf, анги бүрийн TF-IDF шилдэг үг, Байесын тоо; predict(tokens) → {c, inf (бүх анги −∞)}
function txFit(W, o) {
  const y = (d) => (o.tg ? d.o : d.t), C = o.tg ? 3 : 4, nTr = Math.round(240 * o.tr), tr = W.perm.slice(0, nTr), te = W.perm.slice(nTr), toks = W.docs.map((d) => txTok(d.s, o));
  const df = new Map(); tr.forEach((i) => new Set(toks[i]).forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
  const V = new Map([...df].filter(([, n]) => n >= o.df)), nV = V.size || 1, idf = (w) => Math.log(nTr / V.get(w)),
    cnt = Array.from({ length: C }, () => new Map()), tot = new Array(C).fill(0), nd = new Array(C).fill(0), tf = Array.from({ length: C }, () => new Map());
  tr.forEach((i) => { const c = y(W.docs[i]); nd[c]++; toks[i].forEach((w) => { if (!V.has(w)) return; cnt[c].set(w, (cnt[c].get(w) || 0) + 1); tot[c]++; tf[c].set(w, (tf[c].get(w) || 0) + idf(w)); }); });
  const top = tf.map((m) => [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 5)), kw = top.map((L) => new Set(L.map((q) => q[0]))), maj = nd.indexOf(Math.max(...nd));
  const a = o.al, predict = (tk) => {
    let sc;
    if (o.clf === "kw") { sc = kw.map((S) => tk.filter((w) => S.has(w)).length); if (!Math.max(...sc)) return { c: maj, inf: false }; }
    else sc = nd.map((m, c) => { if (!m) return -Infinity; let s = Math.log(m / nTr);
      for (const w of tk) { if (!V.has(w)) continue; const q = cnt[c].get(w) || 0; s += a > 0 || q > 0 ? Math.log((q + a) / (tot[c] + a * nV)) : -Infinity; } return s; });
    const mx = Math.max(...sc); if (mx === -Infinity) return { c: maj, inf: true }; let b = -1; sc.forEach((v, c) => { if (v === mx && (b < 0 || nd[c] > nd[b])) b = c; }); return { c: b, inf: false };
  };
  const P = te.map((i) => predict(toks[i])), cm = Array.from({ length: C }, () => new Array(C).fill(0)); te.forEach((i, k) => { cm[y(W.docs[i])][P[k].c]++; });
  const pc = cm.map((r, c) => { const tp = r[c], fp = sum(cm.map((q) => q[c])) - tp, fn = sum(r) - tp, p = tp + fp ? tp / (tp + fp) : 0, rc = tp + fn ? tp / (tp + fn) : 0;
    return { p, r: rc, f: p + rc ? 2 * p * rc / (p + rc) : 0, n: sum(r) }; });
  const acc = te.length ? sum(cm.map((r, c) => r[c])) / te.length : 0, mac = (k) => sum(pc.map((q) => q[k])) / C;
  return { C, tr, te, P, cm, pc, acc, mp: mac("p"), mr: mac("r"), mf: mac("f"), V: V.size, top, inf: P.filter((q) => q.inf).length, predict, toks, maj };
}
// 30 хоногийн сөрөг дурдагдал: өнгө аясын ангилагчаар (ижил тохиргоо) бүх бичвэрийг ангилж өдөр бүрийн сөрөг хувь;
// босго — p-график: p̄ + 2·√(p̄(1 − p̄)/n_өдөр) (өдрийн тоо цөөн бол өргөн)
function txNeg(W, o) {
  const F = txFit(W, Object.assign({}, o, { tg: 1 })), n = new Array(30).fill(0), x = new Array(30).fill(0);
  W.docs.forEach((d, i) => { n[d.day]++; if (F.predict(F.toks[i]).c === 2) x[d.day]++; });
  const s = n.map((m, d) => (m ? x[d] / m : 0)), pb = sum(x) / Math.max(1, sum(n)), th = n.map((m) => Math.min(1, pb + 2 * Math.sqrt(pb * (1 - pb) / Math.max(1, m))));
  return { s, th, pb, hit: s.map((v, d) => [v, d]).filter(([v, d]) => n[d] > 0 && v > th[d]).map(([, d]) => d), n };
}

M.text = (X, K, B) => {
  const S = { seed: seed0() }; let W = txWorld(S.seed), F = null, NG = null, NGk = "", tau = 0;
  const opt = () => ({ low: X.p.low ? 1 : 0, stop: X.p.stop ? 1 : 0, stem: X.p.stem ? 1 : 0, ng: +X.p.ng === 2 ? 2 : 1, df: clamp(Math.round(fin(+X.p.df, 1)), 1, 5),
    clf: X.p.clf === "kw" ? "kw" : "nb", al: clamp(fin(+X.p.al, 1), 0, 2), tg: X.p.tg === "tone" ? 1 : 0, tr: clamp(fin(+X.p.tr, 70), 50, 90) / 100 });
  const neg = () => { const o = opt(), k = JSON.stringify([S.seed, o.low, o.stop, o.stem, o.ng, o.df, o.clf, o.al, o.tr]); if (k !== NGk) { NG = txNeg(W, o); NGk = k; } return NG; };
  const names = () => (F.C === 3 ? TXN : TXT), cols = () => TXC[F.C === 3 ? 1 : 0];
  K.put(K.plate(16, 7.2, "#d5dce6"));
  const dash = B.dash({ w: 10.4, h: 3.9, at: [-1.6, 0, -2.85], y: 0.75, cols: 3, rows: 1, title: "Бичвэр ангиллын үнэлгээ (шалгалтын олонлог)" });
  dash.tile(0, 0, 1, 1, (c, x, y, w, h) => {
    if (!F) return; const N = names(), lw = 120, th = 34; heat(c, x + lw, y + th, w - lw - 6, h - th - 6, F.cm, { ramp: "cool", txt: (v) => String(v), min: 0 });
    N.forEach((n, i) => { tx(c, n, x + 4, y + th + (i + 0.5) * (h - th - 6) / F.C, { s: 15, w: 700, c: cols()[i], max: lw - 8 });
      tx(c, n.slice(0, 6), x + lw + (i + 0.5) * (w - lw - 6) / F.C, y + th / 2, { s: 14, a: "center", c: cols()[i], max: (w - lw) / F.C - 4 }); }); },
    "Төөрөгдлийн матриц (мөр — үнэн, багана — таамаг)");
  dash.tile(1, 0, 1, 1, (c, x, y, w, h) => { if (F) B.draw.tablex(c, x, y, w, h, { cols: ["Анги", "P", "R", "F1", "n"], rows: F.pc.map((q, i) => [names()[i], nf(q.p, 2), nf(q.r, 2), nf(q.f, 2), String(q.n)])
    .concat([["Макро", nf(F.mp, 2), nf(F.mr, 2), nf(F.mf, 2), String(F.te.length)]]), hl: (r, i) => (i === 0 && r < F.C ? mixc(cols()[r], "#ffffff", 0.75) : null) }, { s: 17, rh: 40, cw: [2, 1, 1, 1, 0.8] }); },
    "Анги бүрийн нарийвчлал, бүрэн илрүүлэлт, F1");
  dash.tile(2, 0, 1, 1, (c, x, y, w, h) => { const q = neg(); B.draw.lines(c, x, y, w, h, [{ n: "сөрөг %", v: q.s.map((v) => v * 100), c: "#dc2626", dots: true },
    { n: "босго", v: q.th.map((v) => v * 100), c: "#f97316", dash: true }], { s: 16, x0: 1, xr: [1, 30], yr: [0, 100] }); }, "Сөрөг дурдагдал, % (тасархай — p-графикийн босго)");
  // дамжлага: тууз → ангилагчийн хаалга → ангийн сав; баримт бүр шалгалтын нэг бичвэр (таамгийн өнгөтэй шошго, зөв/буруу цэг)
  const belt = K.put(K.conveyor({ l: 7.4, w: 1.1, y: 0.7 }), -3.6, 0, 1.25), gate = K.put(K.mesh(K.boxGeo(), "#334155"), -1.6, 0, 1.25);
  gate.scale.set(0.25, 1.9, 1.5); const gt = K.text("Ангилагч", { h: 0.26, size: 56, color: "#ffffff", bg: "#334155" }); gt.position.set(-1.6, 2.05, 1.25); K.root.add(gt);
  const BX = [1.4, 3.0, 4.6, 6.2], bins = BX.map((x) => { const m = K.mesh(K.boxGeo(), "#94a3b8"); m.position.set(x, 0.12, 1.25); m.scale.set(1.35, 0.45, 1.35); K.root.add(m); return m; });
  const blab = BX.map((x) => { const t = K.text("—", { h: 0.24, size: 56, color: "#0f172a", bg: "#ffffff" }); t.position.set(x, 0.95, 2.05); K.root.add(t); return t; });
  const ND = 10, docs = Array.from({ length: ND }, () => { const d = K.doc({ c: "#ffffff", bar: "#94a3b8" }); d.g.rotation.x = -Math.PI / 2; d.g.scale.setScalar(0.7); K.root.add(d.g); return d; });
  const tags = K.inst(K.boxGeo(), ND * 2, { shadow: false }), TL = 9.5, V0 = 1.2;
  K.each((dt) => { tau += Math.min(0.1, fin(dt)); belt.roll(Math.min(0.1, fin(dt)) * V0); if (!F || !F.te.length) return;
    for (let i = 0; i < ND; i++) {
      const g = tau * V0 + i / ND * TL, cyc = Math.floor(g / TL), u = g - cyc * TL, k = (i + cyc * ND) % F.te.length, p = F.P[k].c, ok = p === (opt().tg ? W.docs[F.te[k]].o : W.docs[F.te[k]].t);
      let x, y = 0.75, z = 1.25; const bx = BX[Math.min(p, F.C - 1)];
      if (u < 7.3) x = -7.2 + u; else { const e = Math.min(1, (u - 7.3) / 2.2); x = 0.1 + (bx - 0.1) * e; y = 0.75 + 0.6 * Math.sin(Math.PI * e) - (e > 0.8 ? (e - 0.8) * 2.5 : 0); }
      docs[i].g.position.set(x, y, z); docs[i].g.visible = u < 9.4; const past = x > -1.6;
      if (past && u < 9.4) { tags.set(2 * i, x, y + 0.03, z + 0.18, 0.4, 0.04, 0.16); tags.color(2 * i, cols()[p]);
        tags.set(2 * i + 1, x + 0.3, y + 0.03, z - 0.25, 0.1, 0.06, 0.1); tags.color(2 * i + 1, ok ? "#16a34a" : "#dc2626"); }
      else { tags.hide(2 * i); tags.hide(2 * i + 1); }
    } });
  function scene() { const N = names(); BX.forEach((x, i) => { const on = i < F.C; bins[i].visible = blab[i].visible = on; if (on) { bins[i].material = X.mat(cols()[i]); K.setText(blab[i], N[i]); } }); }
  function chart() {
    if (X.p.ch === "neg") { const q = neg(); X.bars(null); X.chartCfg({ x: "Өдөр", y: "Сөрөг дурдагдал, %", type: "both", xr: [1, 30], yr: [0, 100], lines: [],
      series: [{ n: "Сөрөг %", c: "#dc2626" }, { n: "Босго p̄ + 2σ", c: "#f97316" }] });
      X.plotSet(0, q.s.map((v, d) => [d + 1, +(v * 100).toFixed(1)])); X.plotSet(1, q.th.map((v, d) => [d + 1, +(v * 100).toFixed(1)])); return; }
    X.chartCfg({ x: "Анги", y: "F1 (шалгалтын олонлог)", type: "line", series: [], xr: null, yr: [0, 1], lines: [{ y: +F.mf.toFixed(3), n: "макро F1", c: "#1e3a8a" }] });
    X.bars(F.pc.map((q, i) => [names()[i], +q.f.toFixed(3), cols()[i]]));
  }
  function ui() {
    const o = opt(), d = W.docs[F.te[0] ?? 0], tk = txTok(d.s, o);
    let h = P(`<b>Жишээ:</b> «${esc(d.s)}» → ${esc(tk.slice(0, 14).join(" · ") || "—")}`);
    h += tb("Анги бүрийн шилдэг 5 үг (TF-IDF = tf·log(N/df), сургалтын олонлог)", ["Анги", "Үгс"], F.top.map((L, c) => tr([names()[c], L.map((q) => q[0]).join(", ") || "—"])));
    h += P(`Үгийн сан ${F.V} (доод df ${o.df}); сургалт ${F.tr.length}, шалгалт ${F.te.length}. ${o.clf === "nb" && o.al === 0 ? `<b>α = 0:</b> ангид огт гараагүй үг log(0) = −∞ өгнө — `
      + `${F.inf} бичвэрт бүх анги −∞ болж олонх анги руу оров.` : ""}`);
    const q = neg(); h += P(`Сөрөг дурдагдал: дундаж p̄ = ${pct(q.pb, 0)}, босго p̄ + 2√(p̄(1 − p̄)/n<sub>өдөр</sub>); огцом өсөлт: ${q.hit.length ? q.hit.map((d) => `${d + 1}-р өдөр`).join(", ") : "илрээгүй"}.`);
    K.ui(h);
  }
  function fresh() { F = txFit(W, opt()); scene(); chart(); ui(); dash.dirty(); }
  const regen = () => { S.seed = seed0(); W = txWorld(S.seed); NGk = ""; fresh(); };
  return {
    title: "Бичвэр ангилал: токен, TF-IDF, түлхүүр үг ба энгийн Байес",
    goal: "240 бичвэрийг <b>сэдэв</b> эсвэл <b>өнгө аясаар</b> ангилах дамжлагыг угсарч (жижиг үсэг, зогсох үг, дагавар, n-грамм, доод df), түлхүүр үгийн дүрэм ба энгийн "
      + "Байесыг шалгалтын олонлог дээр нарийвчлал, макро F1-ээр харьцуулж, 30 хоногийн сөрөг дурдагдлын огцом өсөлтийг илрүүлнэ.",
    kit: ["Дамжлага: тууз → ангилагч → ангийн сав (шошго — таамаг, цэг — зөв/буруу)", "Самбар: төөрөгдлийн матриц, анги бүрийн P/R/F1, сөрөг дурдагдлын 30 хоног",
      "Токенизаци (\\p{L}), дагавар тайрагч, TF-IDF, олон гишүүнт Байес", "Үүсгэсэн 240 бичвэр (сургалтын зохиомол өгөгдөл)"],
    theory: "<p><b>Дамжлага:</b> үсгийн дараалал (\\p{L}) → жижиг үсэг → зогсох үг хасах → дагавар тайрах (язгуур ≥ 3 үсэг үлдэнэ; «ажилтнууд» → «ажилтн» шиг алдаа гарна) → "
      + "1 эсвэл 1–2 грамм → сургалтын олонлогт df ≥ доод df үг л үлдэнэ.</p><p><b>TF-IDF</b> = tf·log(N/df): олон бичвэрт гардаг үг (жишээ нь «байгууллага») бага жинтэй. "
      + "Түлхүүр үгийн дүрэм: анги бүрийн шилдэг 5 TF-IDF үгийн давхцлаар.</p><p><b>Энгийн Байес:</b> log P(c) + Σ log((n<sub>c,w</sub> + α)/(N<sub>c</sub> + α·V)); "
      + "α = 0 үед ангид гараагүй үг log(0) = −∞. Сургалтын үгийн сангаас гадуурх үгийг алгасна.</p><p><b>Үзүүлэлт</b> (шалгалтын олонлог): нарийвчлал, анги бүрийн P = TP/(TP + FP), "
      + "R = TP/(TP + FN), F1, макро дундаж. Сөрөг дурдагдлын огцом өсөлт: өдрийн хувь &gt; дундаж + 2σ.</p>",
    steps: ["Жижиг үсэг, зогсох үг, дагавар тайрахыг асааж нарийвчлалын өөрчлөлтийг харна.", "n-грамм ба доод df-ээр үгийн сангийн хэмжээг өөрчилнө.",
      "Түлхүүр үгийн дүрэм ба энгийн Байесыг харьцуулна.", "α = 0 болгож log(0)-ын нөлөөг харна.", "Өнгө аясаар ангилж сөрөг дурдагдлын огцом өсөлтийг олно."],
    params: [{ k: "low", n: "Жижиг үсэг", bool: true, v: false }, { k: "stop", n: "Зогсох үг хасах", bool: true, v: false }, { k: "stem", n: "Дагавар тайрах", bool: true, v: false },
      { k: "ng", n: "n-грамм", opts: [[1, "1"], [2, "1–2"]], v: 1 }, { k: "df", n: "Доод df", u: "", min: 1, max: 5, step: 1, v: 1 },
      { k: "clf", n: "Ангилагч", opts: [["kw", "Түлхүүр үгийн дүрэм"], ["nb", "Энгийн Байес"]], v: "nb" }, { k: "al", n: "Байесын α", u: "", min: 0, max: 2, step: 0.25, v: 1 },
      { k: "tg", n: "Зорилт", opts: [["topic", "Сэдэв (4)"], ["tone", "Өнгө аяс (3)"]], v: "topic" }, { k: "tr", n: "Сургалтын хувь", u: "%", min: 50, max: 90, step: 10, v: 70 },
      { k: "ch", n: "График", opts: [["f1", "Анги бүрийн F1"], ["neg", "Сөрөг дурдагдал (30 хоног)"]], v: "f1" }],
    actions: [{ k: "new", n: "Шинэ бичвэрүүд", icon: "shuffle" }],
    chart: { x: "Анги", y: "F1 (шалгалтын олонлог)", type: "line", series: [] },
    cols: ["Тохиргоо", "Үгийн сан", "Нарийвчлал", "Макро F1"],
    view: B.stage(16, 7.2, { h: 4.8 }),
    reset: () => regen(),
    onParam(k) {
      const a0 = F ? F.acc : 0; fresh(); const o = opt();
      if (k !== "ch") X.row([`${o.low ? "жиж." : ""}${o.stop ? " зогс." : ""}${o.stem ? " дагав." : ""} ${o.ng === 2 ? "1–2гр" : "1гр"} df${o.df} ${o.clf === "kw"
        ? "дүрэм" : `Байес α${o.al}`} ${o.tg ? "аяс" : "сэдэв"} ${Math.round(o.tr * 100)}%`.trim(),
        F.V, +(F.acc * 100).toFixed(1), +F.mf.toFixed(3)]);
      if (k === "low" || k === "stop" || k === "stem") X.step(0); if (k === "ng" || k === "df") X.step(1); if (k === "clf") X.step(2); if (k === "al" && o.al === 0 && o.clf === "nb") X.step(3);
      if (o.tg && neg().hit.length && (k === "tg" || k === "ch")) X.step(4);
      if (k === "tg") X.result(`<b>Зорилт: ${o.tg ? "өнгө аяс (3 анги)" : "сэдэв (4 анги)"}</b> — нарийвчлал ${pct(F.acc, 1)}, макро F1 ${nf(F.mf, 3)}.<br>`
        + `<b>Яагаад:</b> ангийн тоо, ялгах үгс өөр тул өмнөх зорилттой шууд харьцуулахгүй; санамсаргүй таавал ${pct(1 / F.C, 0)}.`);
      else if (k !== "ch") X.result(`<b>${o.tg ? "Өнгө аяс" : "Сэдэв"}:</b> нарийвчлал ${pct(F.acc, 1)} (өмнө ${pct(a0, 1)}), макро F1 ${nf(F.mf, 3)}, үгийн сан ${F.V}.<br>`
        + `<b>Яагаад:</b> ${o.clf === "nb" && o.al === 0 && F.inf ? `α = 0 тул ${F.inf} бичвэрт log(0) = −∞ гарч олонх анги руу оров`
          : F.acc > a0 + 1e-9 ? "энэ алхам ижил утгатай хэлбэрүүдийг нэгтгэж эсвэл шуугиан хасаж, сургалтын үг шалгалтад илүү таарав"
          : F.acc < a0 - 1e-9 ? "энэ алхам ялгах мэдээлэл агуулсан үгийг хасаж эсвэл үгийн санг хэт сийрэг болгов" : "энэ өөрчлөлт шалгалтын бичвэрийн таамгийг өөрчилсөнгүй"}.`);
    },
    onAction(k) { if (k === "new") { regen(); X.clearRows(); X.result(null); } },
    read() {
      const q = neg(), r = [["Нарийвчлал", pct(F.acc, 1)], ["Макро P / R / F1", `${nf(F.mp, 2)} / ${nf(F.mr, 2)} / ${nf(F.mf, 2)}`], ["Үгийн сан", `${F.V}`]];
      F.top.forEach((L, c) => r.push([`Шилдэг үг: ${names()[c]}`, L.slice(0, 3).map((x) => x[0]).join(", ") || "—"]));
      r.push(["Сөрөг дурдагдал (30 хоног)", q.hit.length ? `огцом өсөлт: ${q.hit.map((d) => d + 1).join(", ")}-р өдөр` : "огцом өсөлтгүй", `p̄ ${pct(q.pb, 0)}`]); return r;
    },
    busy: () => false,
    snap: () => pack(S),
    load(s) { const s0 = S.seed; keep(S, s); S.seed = clamp(Math.floor(fin(+S.seed, 1)), 1, 4294967295); if (S.seed !== s0) { W = txWorld(S.seed); NGk = ""; } K.settle(); fresh(); },
  };
};
M.text.model = { world: txWorld, tok: txTok, stem: txStem, fit: txFit, neg: txNeg };

/* ======================= reput [Т]: оролцогч талууд ба нэр хүндийн индекс =======================
   3 байгууллага (Та, Альфа, Бета) 8 улирал. 5 тал k: итгэл T_k ∈ [0, 100], жин = хүч × сонирхол. Улирлын төсөв 120 сая ₮ (PESO + нийгмийн хариуцлага + дотоод).
   Хүрээ_k = Σ_c √b_c·хэрэглээ[k][c]; ΔT_k = 1.1·Σ_c √b_c·хэрэглээ·итгэмж_c·таарал[k][мессеж]·(1 + 0.15·(амлалт − 3)) + НХ, дотоод − 5 %·T_k − торгууль_k.
   Торгууль ХОЦРОГДОЛТОЙ: зөрүүний өр D′ = 0.5·D + max(0, амлалт − гүйцэтгэл) (өмнөх улирлынх), торгууль = 3·D·мэдрэмж_k. Гүйцэтгэл (1–5) seed-ийн замнал + 2 «жижиг асуудал». */
const RP = { N: 8, BUD: 120, K: 1.1, FG: 0.05, PEN: 3, BO: 0.15, CR: [0.3, 1, 0.8, 0.5], W: [0.72, 0.72, 0.6, 0.45, 0.42],
  USE: [[0.3, 1, 0.5, 0.4], [0.9, 0.5, 0.9, 0.6], [0.1, 0.7, 0.1, 0.6], [0.2, 0.3, 0.5, 0.9], [0.4, 0.5, 0.6, 0.3]],
  FIT: [[0.6, 0.4, 0.8, 1], [1, 1, 0.5, 0.6], [0.6, 0.3, 1, 0.4], [0.6, 0.5, 0.8, 0.8], [0.4, 0.5, 1, 0.4]], CSR: [0, 0.2, 0.4, 0.3, 1], INT: [0, 0.1, 0, 1, 0.1], SEN: [1, 1.2, 0.8, 0.6, 0.6] };
const RPS = ["Хэвлэл", "Харилцагч", "Зохицуулагч", "Ажилтан", "Орон нутаг"], RPC = ["Төлбөртэй", "Олсон", "Хуваалцсан", "Өөрийн"], RPM = ["Чанар", "Үнэ цэнэ", "Хариуцлага", "Инноваци"];
const RTN = ["Та", "Альфа", "Бета"], RWS = sum(RP.W);
const rpFix = (d) => { const f = (k, a, b, v) => clamp(Math.round(fin(+d?.[k], v)), a, b), o = { p: f("p", 0, 60, 30), e: f("e", 0, 60, 30), s: f("s", 0, 60, 20), o: f("o", 0, 60, 20),
  msg: f("msg", 0, 3, 0), csr: f("csr", 0, 30, 10), int: f("int", 0, 20, 10), prom: f("prom", 1, 5, 3) }, t = o.p + o.e + o.s + o.o + o.csr + o.int;
  if (t > RP.BUD) { const q = RP.BUD / t; ["p", "e", "s", "o", "csr", "int"].forEach((k) => { o[k] = Math.floor(o[k] * q); }); } return o; };
function rpInit(R) {
  return { tm: RTN.map((n, i) => ({ T: RP.W.map(() => Math.round(clamp(48 + 6 * R.g(), 35, 62))), D: 0, prev: null,
    perf: (() => { const b = clamp(3.4 + 0.25 * R.g(), 2.9, 3.9), iss = [R.int(1, 7), R.int(1, 7)], p = [];
      for (let t = 0; t < RP.N; t++) p.push(+clamp(b + 0.2 * R.g() + (iss.includes(t) ? -1.2 : 0), 1, 5).toFixed(2)); return p; })(),
    reach: 0, pos: 0, neg: 0 })) };
}
function rpAI(w, t, i, R) {
  if (i === 1) return { p: 25, e: 30, s: 25, o: 20, msg: [0, 2, 2, 3][t % 4], csr: 10, int: 10, prom: 3 };
  return { p: 60 - (t > 3 ? 10 : 0), e: 0, s: 20, o: 20, msg: 1, csr: 0, int: 0, prom: t < 4 ? 5 : 4 };
}
function rpStep(w, D, t, R) {
  const out = [], msg = [], rch = [];
  w.tm.forEach((q, i) => {
    const d = D[i], b = [d.p, d.e, d.s, d.o], sq = b.map((v) => Math.sqrt(v)), boost = 1 + RP.BO * (d.prom - 3);
    q.D = 0.5 * q.D + (q.prev ? Math.max(0, q.prev[0] - q.prev[1]) : 0); const pen = RP.PEN * q.D;
    let pos = 0, reach = 0;
    q.T = q.T.map((T, k) => { const r = sum(sq.map((v, c) => v * RP.USE[k][c])), imp = RP.K * sum(sq.map((v, c) => v * RP.USE[k][c] * RP.CR[c])) * RP.FIT[k][d.msg] * boost;
      const csr = 0.9 * Math.sqrt(d.csr) * RP.CSR[k] + 1.1 * Math.sqrt(d.int) * RP.INT[k]; reach += r * RP.W[k]; pos += (imp + csr) * RP.W[k];
      return +clamp(T + imp + csr - RP.FG * T - pen * RP.SEN[k] + 0.6 * R.g(), 0, 100).toFixed(2); });
    q.prev = [d.prom, q.perf[t]]; q.reach = reach; q.pos = pos; q.neg = pen * RWS + (q.perf[t] < 2.6 ? 6 : 0); rch.push(reach);
    if (q.perf[t] < 2.6 && i === 0) msg.push(`${t + 1}-р улирал: үйл ажиллагааны жижиг асуудал (гүйцэтгэл ${nf(q.perf[t], 1)}) — амлалттай зөрвөл дараагийн улиралд торгууль`);
  });
  const tr = sum(rch) || 1;
  w.tm.forEach((q, i) => { const d = D[i], idx = sum(q.T.map((T, k) => T * RP.W[k])) / RWS;
    out.push({ idx: +idx.toFixed(2), sov: q.reach / tr, tone: (q.pos - q.neg) / Math.max(1e-9, q.pos + q.neg), gap: +(d.prom - q.perf[t]).toFixed(2), pen: +(RP.PEN * q.D).toFixed(2),
      T: q.T.slice(), perf: q.perf[t], spend: d.p + d.e + d.s + d.o + d.csr + d.int }); });
  return { world: w, out, msg };
}

M.reput = (X, K, B) => {
  const G = game({ rounds: RP.N, teams: RTN, init: rpInit, fix: rpFix, ai: rpAI, step: rpStep });
  const KP = [{ k: "idx", n: "Нэр хүндийн индекс (Σ жин·T)", s: "Индекс", f: (v) => nf(v, 1) }, { k: "sov", n: "Дуу хоолойн эзлэх хувь", s: "Дуу хоолой", f: (v) => pct(v, 0), u: "%", cv: (v) => v * 100 },
    { k: "tone", n: "Өнгө аясын тэнцэл", s: "Өнгө аяс", f: (v) => sgn(v * 100, 0), u: "", cv: (v) => v * 100 }, { k: "gap", n: "Амлалт − гүйцэтгэл", s: "Зөрүү", f: (v) => sgn(v, 1), up: false },
    { k: "pen", n: "Итгэлгүйн торгууль", f: (v) => nf(v, 1), up: false }];
  const R = B.round(G, { unit: "улирал", kpis: KP, lead: "idx", show: ["idx", "sov", "tone", "gap"], at: [-4.35, 0, -2.75], w: 7.2, h: 3.9, y: 1.35, goN: "Улирлыг явуулах",
    row: (i) => { const o = G.hist[i].out[0], d = G.hist[i].dec[0]; return [i + 1, `${d.p}/${d.e}/${d.s}/${d.o}`, RPM[d.msg], d.csr, d.int, d.prom, +o.idx.toFixed(1), +(o.sov * 100).toFixed(0),
      +(o.tone * 100).toFixed(0), +o.gap.toFixed(1)]; } });
  K.put(K.plate(16, 7.2, "#d5dce6"));
  // 5 талын тулгуур багана (өндөр = итгэл), 4 сувгийн ялгаруулагчаас туяа (зузаан ∝ √төсөв·хэрэглээ)
  const PX = [1.2, 2.75, 4.3, 5.85, 7.2], PZ = [-1.6, -2.4, -2.6, -2.4, -1.6], EX = [1.6, 3.4, 5.2, 7.0], EZ = 2.2;
  const cyl = K.geo("rpcyl", () => new K.T.CylinderGeometry(1, 1, 1, 28).translate(0, 0.5, 0)), pil = K.inst(cyl, 5), cap = K.inst(K.boxGeo(), 5, { shadow: false }), rays = K.inst(K.rodGeo(), 20, { glow: true });
  const plab = RPS.map((n, k) => { const t = K.text(n, { h: 0.24, size: 56, color: "#0f172a", bg: "#ffffff" }); t.position.set(PX[k], 0.25, PZ[k] + 0.75); K.root.add(t); return t; });
  const pval = RPS.map(() => { const t = K.text("—", { h: 0.26, size: 56, color: "#1e3a8a" }); K.root.add(t); return t; });
  RPC.forEach((n, c) => { K.put(K.mesh(K.boxGeo(), ["#e11d48", "#16a34a", "#2563eb", "#f59e0b"][c]), EX[c], 0.12, EZ).scale.set(0.5, 0.35, 0.5); floorTxt(K, n, EX[c], EZ + 0.55, 0.22, "#334155", 0.14); });
  const ht = RPS.map(() => 0.05);
  function scene(now) {
    const T = G.world.tm[0].T, d = G.t ? G.hist[G.t - 1].dec[0] : rpFix({}), h1 = T.map((v) => 0.05 + 2.6 * v / 100);
    const set = (e) => { RPS.forEach((n, k) => { const h = ht[k] + (h1[k] - ht[k]) * e; pil.set(k, PX[k], 0.12, PZ[k], 0.32, h, 0.32); pil.color(k, ramp(T[k] / 100 * 0.85 + 0.1, "sig"));
      cap.set(k, PX[k], 0.12 + h, PZ[k], 0.7, 0.04, 0.7); cap.color(k, "#334155"); pval[k].position.set(PX[k], 0.35 + h, PZ[k]); } ); };
    RPS.forEach((n, k) => K.setText(pval[k], nf(T[k], 0)));
    const b = [d.p, d.e, d.s, d.o];
    RPC.forEach((n, c) => RPS.forEach((m, k) => { const i = c * 5 + k, r = 0.008 + 0.006 * Math.sqrt(b[c]) * RP.USE[k][c];
      if (b[c] > 0 && RP.USE[k][c] > 0.25) { rays.seg(i, [EX[c], 0.5, EZ], [PX[k], 0.12 + h1[k] * 0.6, PZ[k]], r); rays.color(i, ["#e11d48", "#16a34a", "#2563eb", "#f59e0b"][c]); } else rays.hide(i); }));
    if (now) { set(1); h1.forEach((v, k) => { ht[k] = v; }); } else K.tween(0.7, (e) => { set(e); if (e >= 1) h1.forEach((v, k) => { ht[k] = v; }); }, null, "rp");
  }
  const kpiOf = () => (KP.some((q) => q.k === X.p.kpi) ? X.p.kpi : "idx"), rankMe = () => G.rank("idx").indexOf(0) + 1;
  const dec = () => rpFix({ p: X.p.p, e: X.p.e, s: X.p.s, o: X.p.o, msg: X.p.msg, csr: X.p.csr, int: X.p.int, prom: X.p.prom });
  function ui() {
    const q = G.world.tm[0], d = dec(), tot = d.p + d.e + d.s + d.o + d.csr + d.int, raw = ["p", "e", "s", "o", "csr", "int"].reduce((s, k) => s + clamp(Math.round(fin(+X.p[k])), 0, 60), 0);
    let h = tb("Оролцогч тал (Та)", ["Тал", "Жин", "Итгэл", "Таарал"], RPS.map((n, k) => tr([n, nf(RP.W[k] / RWS, 2), nf(q.T[k], 1), nf(RP.FIT[k][d.msg], 1)])));
    h += P(`Төсөв ${tot} / ${RP.BUD} сая ₮${raw > RP.BUD ? ` — <b>${raw}-ийг ${RP.BUD}-д багтаахаар хувь тэнцүү бууруулна</b>` : ""}. Итгэлгүйн өр ${nf(q.D, 2)} → дараагийн улирлын торгууль ≈ `
      + `${nf(RP.PEN * (0.5 * q.D + (q.prev ? Math.max(0, q.prev[0] - q.prev[1]) : 0)), 1)}.`);
    K.ui(h);
  }
  // дүгнэлт: тэргүүлэгчтэй (эсвэл 2-р байртай) хүчин зүйлээр харьцуулна — итгэмжийн жигнэсэн суваг, мессежийн таарал, торгууль, НХ + дотоод
  const fac = (i) => { const Hd = G.hist.map((x) => x.dec[i]), Ho = G.hist.map((x) => x.out[i]), n = Math.max(1, Hd.length);
    return { cr: sum(Hd.map((d) => sum([d.p, d.e, d.s, d.o].map((v, c) => Math.sqrt(v) * RP.CR[c])))) / n, ft: sum(Hd.map((d) => sum(RP.W.map((w, k) => w * RP.FIT[k][d.msg])) / RWS)) / n,
      pen: sum(Ho.map((o) => o.pen)), ci: sum(Hd.map((d) => Math.sqrt(d.csr) + Math.sqrt(d.int))) / n, pk: Math.max(...Ho.map((o) => o.idx)), ip: Ho.findIndex((o) => o.idx === Math.max(...Ho.map((q) => q.idx))) }; };
  function verdict() {
    const H = G.hist.map((x) => x.out[0]), last = H[H.length - 1], rk = rankMe(), rkL = G.rank("idx"), ot = rk > 1 ? rkL[0] : rkL[1], me = fac(0), o = fac(ot), on = RTN[ot];
    const F = [["pen", me.pen - o.pen, `нийт итгэлгүйн торгууль ${nf(me.pen, 1)} (${on}: ${nf(o.pen, 1)}) — гүйцэтгэлээс их амласан нь эхэндээ мессежийн нөлөөг 15 %/түвшин өсгөсөн ч `
        + `нэг улирлын дараа өр болж хуримтлагдав${me.ip < H.length - 1 ? ` (индекс ${me.ip + 1}-р улиралд ${nf(me.pk, 1)} байгаад унасан)` : ""}`, 5],
      ["cr", o.cr - me.cr, `итгэмжээр жигнэсэн сувгийн хүч Σ√b·итгэмж = ${nf(me.cr, 1)} (${on}: ${nf(o.cr, 1)}) — төлбөртэй сувгийн итгэмж 0.3, олсон сувгийнх 1.0`, 0.8],
      ["ft", o.ft - me.ft, `мессежийн жигнэсэн таарал ${nf(me.ft, 2)} (${on}: ${nf(o.ft, 2)}) — жин ихтэй хэвлэл, харилцагчид таарах тулгуурыг сонгоогүй`, 0.04],
      ["ci", o.ci - me.ci, `нийгмийн хариуцлага ба дотоод харилцаа (Σ√) ${nf(me.ci, 1)} (${on}: ${nf(o.ci, 1)}) — орон нутаг, ажилтны итгэл үүгээр л өсдөг`, 0.6]];
    const w = F.map(([k, d, t, sc]) => [rk > 1 ? d / sc : -d / sc, t]).sort((a, b) => b[0] - a[0])[0];
    const why = w[0] > 1 ? w[1] : `гол хүчин зүйлсээр ${on}-тай ойролцоо (итгэмжийн суваг ${nf(me.cr, 1)} / ${nf(o.cr, 1)}, таарал ${nf(me.ft, 2)} / ${nf(o.ft, 2)}) — зөрүүг санамсаргүй `
      + "хэлбэлзэл ба гүйцэтгэлийн замнал үүсгэв";
    return `<b>8 улирал дууслаа: ${rk}-р байр.</b> Нэр хүндийн индекс ${nf(last.idx, 1)}${rk > 1 ? `; тэргүүлэгч ${RTN[rkL[0]]}: ${nf(G.out()[rkL[0]].idx, 1)}` : `; 2-р байр ${on}: ${nf(G.out()[ot].idx, 1)}`}.<br>`
      + `Дуу хоолой ${pct(last.sov, 0)}, өнгө аяс ${sgn(last.tone * 100, 0)}, амлалт − гүйцэтгэл ${sgn(last.gap, 1)}.<br><b>Яагаад${rk > 1 ? " хоцорсон" : " тэргүүлсэн"}:</b> ${why}.`;
  }
  function draw(now) { R.sync(kpiOf()); scene(now); ui(); X.result(G.done ? verdict() : null); }
  const pr = (k, n, u, min, max, step, v) => ({ k, n, u, min, max, step, v });
  return {
    title: "Нэр хүнд: оролцогч талууд, PESO суваг, амлалт ба гүйцэтгэл",
    goal: "Гурван байгууллага 8 улирал өрсөлдөнө. Улирлын 120 сая ₮-ийг төлбөртэй, олсон, хуваалцсан, өөрийн суваг, нийгмийн хариуцлага, дотоод харилцаанд хувааж, мессеж "
      + "ба амлалтын түвшинг сонгон <b>нэр хүндийн индексээр</b> тэргүүлнэ — гүйцэтгэлээс их амлахаас болгоомжил.",
    kit: ["5 талын тулгуур багана (өндөр, өнгө — итгэл)", "4 сувгийн туяа (зузаан ∝ √төсөв·хэрэглээ)", "Онооны самбар (3 байгууллага)", "Сургалтын зохиомол гүйцэтгэлийн замнал (seed)"],
    theory: "<p><b>Нэр хүндийн индекс</b> = Σ жин<sub>k</sub>·T<sub>k</sub> / Σ жин (жин = хүч × сонирхол). <b>PESO:</b> төлбөртэй (итгэмж 0.3), олсон (1.0), хуваалцсан (0.8), "
      + "өөрийн (0.5) суваг; хүрээ = √төсөв (буурах өгөөж) × талын сувгийн хэрэглээ.</p><p><b>ΔT</b> = 1.1·Σ √b·хэрэглээ·итгэмж·мессежийн таарал·(1 + 0.15·(амлалт − 3)) + "
      + "нийгмийн хариуцлага (орон нутаг, зохицуулагч) + дотоод харилцаа (ажилтан) − 5 % мартагдал − торгууль.</p><p><b>Амлалт ба гүйцэтгэл:</b> зөрүүг талууд нэг улирлын "
      + "дараа мэдэрнэ: өр D′ = 0.5·D + max(0, амлалт − гүйцэтгэл), торгууль = 3·D — хэт амлах нь эхэндээ индексийг өсгөж, дараа нь унагана. Дуу хоолой = өөрийн хүрээ / Σ хүрээ.</p>",
    steps: ["Төсвийг PESO суваг, нийгмийн хариуцлага, дотоод харилцаанд хуваана.", "Талуудын жин, таарлыг харж мессежийн тулгуурыг сонгоно.", "«Улирлыг явуулах» дарж тулгуур баганын өөрчлөлтийг харна.",
      "Амлалтын түвшинг 5 болгож хэдэн улирлын дараах торгуулийг ажиглана.", "8 улирлыг дуусгаж дүгнэлтийг уншина."],
    params: [pr("p", "Төлбөртэй суваг", "сая ₮", 0, 60, 5, 30), pr("e", "Олсон суваг (хэвлэл)", "сая ₮", 0, 60, 5, 30), pr("s", "Хуваалцсан суваг (сошиал)", "сая ₮", 0, 60, 5, 20),
      pr("o", "Өөрийн суваг", "сая ₮", 0, 60, 5, 20), { k: "msg", n: "Мессежийн тулгуур", opts: RPM.map((n, i) => [i, n]), v: 0 }, pr("csr", "Нийгмийн хариуцлага", "сая ₮", 0, 30, 5, 10),
      pr("int", "Дотоод харилцаа", "сая ₮", 0, 20, 5, 10), pr("prom", "Амлалтын түвшин", "", 1, 5, 1, 3), { k: "kpi", n: "Графикийн үзүүлэлт", opts: KP.map((q) => [q.k, q.n]), v: "idx" }],
    actions: R.actions,
    chart: { x: "Улирал (1–8)", y: "Нэр хүндийн индекс", type: "both", series: RTN.map((n, i) => ({ n, c: TEAM[i] })), xr: [1, RP.N] },
    cols: ["Улирал", "P/E/S/O", "Мессеж", "НХ", "Дотоод", "Амлалт", "Индекс", "Дуу хоолой, %", "Өнгө аяс", "Зөрүү"],
    view: B.stage(16, 7.2, { h: 5.2 }),
    reset() { G.reset(seed0()); K.settle(); draw(true); },
    onParam(k) { if (k === "kpi") R.chart(kpiOf()); else { ui(); X.step(k === "msg" ? 1 : 0); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(dec())[0]; X.step(2); if (G.hist.filter((x) => x.dec[0].prom >= 5).length >= 2 && o.pen > 0) X.step(3); if (G.done) X.step(4);
        draw(false); X.note(`${G.t}-р улирал: индекс ${nf(o.idx, 1)}, дуу хоолой ${pct(o.sov, 0)}, торгууль ${nf(o.pen, 1)}, байр ${rankMe()}/3`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах улирал алга"); return; } draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    read() {
      const q = G.world.tm[0], o = G.out()?.[0], idx = sum(q.T.map((T, k) => T * RP.W[k])) / RWS;
      return [["Улирал", `${G.t} / ${RP.N}`], ["Нэр хүндийн индекс", nf(idx, 1)], ["Дуу хоолой", o ? pct(o.sov, 0) : "—"], ["Өнгө аяс", o ? sgn(o.tone * 100, 0) : "—"],
        ["Амлалт − гүйцэтгэл", o ? sgn(o.gap, 1) : "—"], ["Хамгийн бага итгэл", `${RPS[q.T.indexOf(Math.min(...q.T))]}: ${nf(Math.min(...q.T), 0)}`], ["Байр", G.t ? `${rankMe()} / 3` : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else R.chart(kpiOf()); K.settle(); },
  };
};
M.reput.model = { RP, fix: rpFix, init: rpInit, ai: rpAI, step: rpStep, teams: RTN };

/* ======================= crisis [Т]: хямралын харилцаа (SCCT), 6 үе шат — 72 цаг =======================
   3 зохиомол кейс: бүтээгдэхүүний гэмтэл (урьдчилан сэргийлж болох — хариуцлага өндөр), цуурхал (байгууллага хохирогч — бага), осол (санамсаргүй — дунд).
   Үе шат бүрд: мэдэгдэл гаргах эсэх, стратеги, 5 бүрдэл, төлөөлөгч, суваг. ТААРЛЫГ ХҮСНЭГТЭЭР (CFIT[кейс][стратеги], CCW[кейс][бүрдэл]) — if-ийн гинж биш.
   ΔT = 7·таарал·бүрэн байдал·хурд·итгэмж·өсөх зай (эхний 2 цагт чимээгүй бол дараагийн мэдэгдэл ×0.8); чимээгүй −8, өмнөх мэдэгдэлтэй зөрвөл −10, амласан мэдээлэл өгөөгүй −4; хямралын шууд нөлөө, цуурхал −8·R.
   Цуурхал R′ = R + β·R(1 − R)(1 − нөхөлт) − γ·залруулга. game() ганц багтай (["Та"]); кейсийг init нь X.p.case-ээс авна (snap = G.snap()). */
const CR = { NS: 6, T0: 68, A: 7, SIL: 8, CON: 10, BRK: 4, RUM: 8, GAM: 0.12, HRS: [0, 2, 6, 12, 24, 48, 72], SP0: [1, 1.25, 1.5], ERO: [6, 4, 3, 2, 1.5, 1],
  BET: [0.6, 0.8, 0.9, 1, 1.1, 1.1], NJ: 28, FI: 0.8 };
const CSE = ["Бүтээгдэхүүний гэмтэл", "Цуурхал", "Осол"], CRS = ["өндөр", "бага", "дунд"], CSEV = [1, 0.5, 0.75], CR0 = [0.08, 0.22, 0.06], CBK = [1, 1.6, 0.9];
const CST = ["Үгүйсгэх", "Багасгах", "Сэргээх", "Бэхжүүлэх"], CCP = ["Хүлээн зөвшөөрөх", "Өрөвдөх", "Баримт", "Арга хэмжээ", "Дараагийн мэдээлэл"], CCL = ["Х", "Ө", "Б", "А", "Д"];
const CSP = ["Гүйцэтгэх захирал", "Хэвлэлийн төлөөлөгч", "Техникийн мэргэжилтэн", "Хуулийн зөвлөх"], CSPS = ["Захирал", "Төлөөлөгч", "Мэргэжилтэн", "Хуульч"];
const CCH = ["Хэвлэлийн бага хурал", "Албан ёсны вэб мэдэгдэл", "Сошиал суваг"], CCHS = ["Бага хурал", "Вэб", "Сошиал"], CSPK = ["#1e3a8a", "#0f766e", "#b45309", "#475569"];
const CHR = CR.HRS.slice(0, CR.NS).map((h, k) => `${h}–${CR.HRS[k + 1]} цаг`);
// ТААРАЛ[кейс][стратеги] (SCCT): хариуцлага өндөр → сэргээх; хохирогч → худал мэдээллийг үгүйсгэх (уучлал гуйх нь буруу); санамсаргүй → багасгах
const CFIT = [[-1, -0.4, 1, 0.25], [1, 0.3, -0.6, 0.4], [-0.7, 0.8, 0.6, 0.35]];
// БҮРДЛИЙН ЖИН[кейс][бүрдэл] — цуурхалд «хүлээн зөвшөөрөх» нь гэм буруугаа хүлээсэн мэт харагдана (сөрөг жин)
const CCW = [[0.3, 0.2, 0.15, 0.25, 0.1], [-0.35, 0.05, 0.45, 0.2, 0.3], [0.15, 0.3, 0.2, 0.2, 0.15]];
// итгэмж[кейс][төлөөлөгч], сувгийн итгэмж, сувгийн хүрээ (цуурхал тархаж буй орчинд), мэдээллийн нөхөлтийн жин[бүрдэл]
const CSPC = [[1.2, 0.9, 1, 0.6], [0.95, 1, 1.2, 0.85], [1.15, 0.9, 1.05, 0.6]], CCHC = [1.1, 0.95, 0.95], CCHR = [0.55, 0.3, 1], CFW = [0.05, 0.1, 0.4, 0.2, 0.25];
// ЗӨРЧИЛ[өмнөх мэдэгдлийн стратеги][одоогийн]: үгүйсгээд багасгах/уучлал гуйх, уучлал гуйгаад үгүйсгэх/багасгах
const CCON = [[0, 1, 1, 0], [0, 0, 0, 0], [1, 1, 0, 0], [0, 0, 0, 0]];
const CDSC = ["Байгууллагын гэр ахуйн цахилгаан хэрэгслийн нэг багц халж гэмтсэн тухай хэрэглэгчид мэдээлж эхэлсэн; чанарын хяналтын алдаа байж болзошгүй.",
  "Сошиал сувгаар «байгууллагын хүнсний бүтээгдэхүүн хортой» гэсэн нотолгоогүй мэдээлэл тарж байна; шинжилгээнд зөрчил илрээгүй.",
  "Байгууллагын агуулахад цахилгааны гэнэтийн гэмтлээс гал гарч, хоёр ажилтан бага зэрэг түлэгдсэн."];
const CSTX = ["Тархаж буй мэдээлэл бодит байдалд нийцэхгүй байна.", "Тохиолдол хязгаарлагдмал бөгөөд санаатай бус гарсан.", "Бид уучлалт гуйж, учирсан хохирлыг бүрэн барагдуулна.",
  "Манай байгууллага олон жил чанар, аюулгүй байдлыг эрхэмлэж ирсэн."];
const CCTX = [["Манай бүтээгдэхүүний нэг багцад гэмтэл илэрснийг хүлээн зөвшөөрч байна.", "Хүндрэл учирсан хэрэглэгчдэдээ гүнээ харамсаж байна.",
  "Шалгалтаар тухайн багцын 3 % нь гэмтэлтэй болох нь тогтоогдсон.", "Тухайн багцыг худалдаанаас татаж, үнийг буцаан олгоно."],
["Манай буруугаас ийм ойлголт үүссэнийг хүлээн зөвшөөрч байна.", "Санаа зовсон хэрэглэгчдээ ойлгож байна.",
  "Хараат бус лабораторийн шинжилгээгээр бүтээгдэхүүн стандартад нийцсэн нь нотлогдсон.", "Шинжилгээний дүнг бүрэн эхээр нь нийтэд нээлттэй байршуулна."],
["Манай агуулахад гал гарсныг баталж байна.", "Түлэгдсэн ажилтнууд болон тэдний ар гэрийнхэнд гүнээ харамсаж байна.",
  "Гал цахилгааны гэнэтийн гэмтлээс үүссэн бөгөөд бүрэн унтарсан.", "Ажилтнуудад эмчилгээ, тусламж үзүүлж, хараат бус шалгалт хийлгэнэ."]];
// мэдээний гарчиг[кейс][стратеги] — зохиомол, нэргүй
const CHL = [["Байгууллага гэмтлийг үгүйсгэв — хэрэглэгчдийн гомдол үргэлжилсээр", "Байгууллага «цөөн тохиолдол» гэж тайлбарлав",
  "Байгууллага уучлалт гуйж, гэмтэлтэй багцаа эргүүлэн татна", "Байгууллага чанарын өмнөх амжилтаа онцлов"],
["Байгууллага худал мэдээллийг баримтаар няцаав", "Байгууллага «ноцтой зүйл болоогүй» гэв", "Байгууллага уучлалт гуйсан нь цуурхлыг баталсан мэт харагдав",
  "Байгууллага итгэлцлийн түүхээ сануулав"],
["Байгууллага осолд хамааралгүй гэв — шүүмжлэл өрнөв", "Байгууллага ослыг урьдчилан таамаглах боломжгүй байсныг тайлбарлав",
  "Байгууллага нэрвэгдсэн ажилтнуудад нөхөн олговор олгоно", "Байгууллага аюулгүй ажиллагааны түүхээ онцлов"]];
const CHS = ["Байгууллага чимээгүй байна — асуулт олширсоор", "Хариулт алга: олон нийт тайлбар хүлээж байна", "Амласан мэдээлэл ирсэнгүй — сэтгүүлчид дахин асууж байна",
  "Байгууллагын мэдэгдлүүд хоорондоо зөрчилдөв", "Цуурхал сошиал сувгаар хурдацтай тархаж байна", "Мэдэгдэл хоосон — асуултад хариулсангүй"];
const CWHY = ["хариуцлага өндөр кейст үгүйсгэх, багасгах нь хариуцлагаас зугтсан мэт харагдаж, мэдэгдэл бүр итгэлийг бууруулав",
  "байгууллага хохирогч байхад уучлал гуйх нь гэм буруугаа хүлээсэн мэт харагдаж, цуурхлыг баталгаажуулав",
  "санамсаргүй ослыг үгүйсгэх нь нэрвэгдэгсдийг үл тоосон мэт харагдаж, мэдэгдэл итгэлийг бууруулав"];
const crFix = (d = {}) => ({ say: d.say ? 1 : 0, s: clamp(Math.round(fin(+d.s, 1)), 0, 3), b: [0, 1, 2, 3, 4].map((i) => (Array.isArray(d.b) && d.b[i] ? 1 : 0)),
  sp: clamp(Math.round(fin(+d.sp, 1)), 0, 3), ch: clamp(Math.round(fin(+d.ch, 1)), 0, 2) });
const crInit = (c, R) => { const T = +(CR.T0 + R.int(-3, 3)).toFixed(2), r = +(CR0[c] * (0.85 + 0.3 * R())).toFixed(4);
  return { c, T, R: r, T0: T, R0: r, mR: r, fi: 1, ls: null, prom: 0, sil: 0, fill: 0, P: +clamp(0.4 * CSEV[c] + 0.7 * r, 0.04, 1).toFixed(3) }; };
// бүрэн байдал = эерэг жинтэй бүрдлийн хувь (0…1); сөрөг жинтэй бүрдэл (цуурхалд «хүлээн зөвшөөрөх») стратегиас үл хамааран тусдаа хасна
const crComp = (c, b) => sum(CCW[c].map((w, i) => Math.max(0, w) * (b[i] ? 1 : 0))) / sum(CCW[c].map((w) => Math.max(0, w)));
const crHarm = (c, b) => sum(CCW[c].map((w, i) => Math.min(0, w) * (b[i] ? 1 : 0)));
const crText = (c, d, k0) => { const k = clamp(k0, 0, CR.NS - 1), nx = `Дараагийн мэдээллийг ${CR.HRS[k + 1] - CR.HRS[k]} цагийн дотор өгнө.`;
  return [d.b[0] ? CCTX[c][0] : "", d.b[1] ? CCTX[c][1] : "", CSTX[d.s], d.b[2] ? CCTX[c][2] : "", d.b[3] ? CCTX[c][3] : "", d.b[4] ? nx : ""].filter(Boolean).join(" "); };
const crNJ = (P) => clamp(Math.round(3 + 25 * fin(P)), 0, CR.NJ);
function crStep(w, D, t, R) {
  const d = D[0], c = w.c, k = clamp(t, 0, CR.NS - 1), say = d.say === 1, fit = CFIT[c][d.s], comp = say ? crComp(c, d.b) : 0, cred = CSPC[c][d.sp] * CCHC[d.ch];
  const raw = say ? CR.A * (fit * comp + crHarm(c, d.b)) * (k === 0 ? CR.SP0[d.ch] : w.fi) * cred : 0, stmt = raw * (raw >= 0 ? clamp((85 - w.T) / 40, 0.15, 1.5) : clamp(w.T / 60, 0.3, 1.2));
  const con = say && w.ls && CCON[w.ls.s][d.s] ? 1 : 0, brk = !say && w.prom ? 1 : 0;
  const fill = say ? Math.max(sum(CFW.map((v, i) => v * d.b[i])) * (0.6 + 0.4 * CCHR[d.ch]), 0.3 * w.fill) : 0.3 * w.fill;
  const corr = say ? d.b[2] * CCHR[d.ch] * CSPC[c][d.sp] * Math.max(0, fit) : 0;
  const R1 = clamp(w.R + CR.BET[k] * CBK[c] * w.R * (1 - w.R) * (1 - fill) - CR.GAM * corr, 0.005, 0.95);
  const ero = CR.ERO[k] * CSEV[c], rl = CR.RUM * R1, sil = say ? 0 : CR.SIL, cp = con * CR.CON, bp = brk * CR.BRK, ns = say ? 0 : w.sil + 1;
  const T1 = clamp(w.T - ero - rl + stmt - sil - cp - bp + 0.6 * R.g(), 0, 100), tone = clamp(Math.round(6 * (stmt - sil - cp - bp) - 60 * R1), -100, 100);
  const P = clamp(0.4 * CSEV[c] * (1 - k / CR.NS) + 0.7 * R1 + 0.12 * ns + 0.15 * con, 0.04, 1);
  const msg = [say ? (con ? CHS[3] : comp > 0.05 ? CHL[c][d.s] : CHS[5]) : brk ? CHS[2] : CHS[(k + c) % 2]]; if (R1 > 0.45 && R1 > w.R) msg.push(CHS[4]);
  return { world: { c, T: +T1.toFixed(2), R: +R1.toFixed(4), T0: w.T0, R0: w.R0, mR: Math.max(w.mR, +R1.toFixed(4)), fi: k === 0 ? (say ? 1 : CR.FI) : w.fi, ls: say ? { s: d.s, b: d.b.slice() } : w.ls,
    prom: say ? d.b[4] : 0, sil: ns, fill: +fill.toFixed(4), P: +P.toFixed(3) },
  out: [{ idx: +T1.toFixed(2), rum: +(R1 * 100).toFixed(2), tone, P: +P.toFixed(3), dT: +(T1 - w.T).toFixed(2), stmt: +stmt.toFixed(2), ero: +ero.toFixed(2), rl: +rl.toFixed(2),
    sil, con: cp, brk: bp, fit, comp: +comp.toFixed(3), say: say ? 1 : 0 }], msg };
}
// жишиг төлөвлөгөө: таарал хамгийн их стратеги, эерэг жинтэй бүх бүрдэл, итгэмж хамгийн их төлөөлөгч, 3 сувгаас шилдэг; үе бүрд мэдэгдэл (ижил seed — CRN)
const crBench = (seed, c) => { const am = (a) => a.indexOf(Math.max(...a)), s = am(CFIT[c]), sp = am(CSPC[c]), b = CCW[c].map((w) => (w > 0 ? 1 : 0)); let best = null;
  [0, 1, 2].forEach((ch) => { const g = game({ seed, rounds: CR.NS, teams: ["Та"], init: (R) => crInit(c, R), fix: crFix, ai: () => ({}), step: crStep });
    for (let k = 0; k < CR.NS; k++) g.play({ say: 1, s, b, sp, ch });
    const H = g.hist.map((h) => h.out[0]), v = H[H.length - 1].idx; if (!best || v > best.v) best = { v, s, sp, ch, b, rl: sum(H.map((o) => o.rl)), pos: sum(H.map((o) => Math.max(0, o.stmt))) }; });
  return best; };

M.crisis = (X, K, B) => {
  const caseOf = () => clamp(Math.round(fin(+X.p.case)), 0, 2); let cs = 0, nJ = 0, tau = 0;
  const G = game({ rounds: CR.NS, teams: ["Та"], init: (R) => crInit(cs, R), fix: crFix, ai: () => ({}), step: crStep });
  const dec = () => crFix({ say: X.p.say, s: X.p.s, b: [X.p.a, X.p.e, X.p.f, X.p.m, X.p.n], sp: X.p.sp, ch: X.p.ch }), outs = () => G.hist.map((h) => h.out[0]);
  const CHC = { x: "Үе шат (0 = хямрал эхэлсэн)", y: "Индекс / цуурхал, %", type: "both", series: [{ n: "Нэр хүндийн индекс", c: "#1e3a8a" }, { n: "Цуурхлын хүрээ, %", c: "#dc2626" }],
    xr: [0, CR.NS], yr: [0, 100] };
  K.put(K.plate(16, 7.2, "#d5dce6"));
  // мэдээний самбар: сүүлийн 6 гарчиг (зүүн тууз — өнгө аяс), доор нь сүүлийн мэдэгдлийн эх
  const news = K.board({ w: 6.6, h: 3.9, at: [-4.55, 0, -2.75], y: 1.35, px: 1100, title: "Мэдээний самбар", draw(c, W, H) {
    const w = G.world; tx(c, "Мэдээний самбар", 22, 34, { s: 32, w: 800, c: "#1e3a8a", max: W * 0.55 });
    tx(c, `${CSE[w.c]} · ${G.t}/${CR.NS} үе шат`, W - 22, 34, { s: 22, w: 700, c: "#64748b", a: "right", max: W * 0.42 });
    const L = []; G.hist.forEach((h, i) => h.msg.forEach((m) => L.push([i, m, h.out[0].tone])));
    if (!L.length) { KIT.wrap(c, `${CDSC[w.c]} Хямрал дөнгөж эхэллээ — эхний 2 цагийн мэдэгдлийг бэлтгэнэ үү.`, 22, 96, W - 44, 34, { s: 25, w: 600, c: "#334155" }, 6); return; }
    L.slice(-6).reverse().forEach(([i, m, tn], r) => { const y = 62 + r * 58; c.fillStyle = r ? "#ffffff" : "#fef9c3"; c.fillRect(18, y, W - 36, 52);
      c.fillStyle = tn >= 15 ? "#16a34a" : tn <= -15 ? "#dc2626" : "#94a3b8"; c.fillRect(18, y, 8, 52);
      tx(c, CHR[i], 36, y + 17, { s: 17, w: 700, c: "#64748b" }); tx(c, m, 36, y + 40, { s: 22, w: 700, c: "#0f172a", max: W - 64 }); });
    const ld = G.my.map((d, i) => [d, i]).filter(([d]) => d.say).pop(), y0 = 62 + 6 * 58 + 8; c.fillStyle = "#eef2ff"; c.fillRect(18, y0, W - 36, H - y0 - 14);
    if (!ld) { tx(c, "Мэдэгдэл хараахан гараагүй", 30, y0 + 28, { s: 20, w: 700, c: "#64748b" }); return; }
    tx(c, `Сүүлийн мэдэгдэл (${CHR[ld[1]]}, ${CSP[ld[0].sp]}, ${CCHS[ld[0].ch]}):`, 30, y0 + 24, { s: 19, w: 800, c: "#1e3a8a", max: W - 60 });
    KIT.wrap(c, `«${crText(w.c, ld[0], ld[1])}»`, 30, y0 + 52, W - 60, 25, { s: 19, w: 600, c: "#1e293b" }, Math.max(1, Math.floor((H - y0 - 70) / 25)));
  } });
  const dash = B.dash({ w: 6.4, h: 3.9, at: [4.55, 0, -2.75], y: 1.35, cols: 2, rows: 2, title: "Хямралын самбар" });
  dash.tile(0, 0, 1, 1, (c, x, y, w, h) => { const H = outs(), o = H[H.length - 1], T = G.world.T;
    B.draw.kpi(c, x, y, w, h, { n: "Индекс 0–100", v: nf(T, 1), d: o ? o.dT : null, spark: [G.world.T0, ...H.map((q) => q.idx)], light: T >= 55 ? "ok" : T >= 35 ? "warn" : "err" },
      { s: 20 }); }, "Нэр хүнд");
  dash.tile(1, 0, 1, 1, (c, x, y, w, h) => { const H = outs(), o = H[H.length - 1], R = G.world.R, dr = o ? o.rum - (H.length > 1 ? H[H.length - 2].rum : G.world.R0 * 100) : null;
    B.draw.kpi(c, x, y, w, h, { n: `Хүрээ · сэтгүүлч ${crNJ(G.world.P)}`, v: pct(R, 0), d: dr, df: dr == null ? null : `${sgn(dr, 1)} пп`, up: false,
      spark: [G.world.R0 * 100, ...H.map((q) => q.rum)], light: R < 0.15 ? "ok" : R < 0.4 ? "warn" : "err" }, { s: 20 }); }, "Цуурхал");
  dash.tile(0, 1, 2, 1, (c, x, y, w, h) => { const H = outs(), q = G.world;
    B.draw.lines(c, x, y, w, h, [{ n: "индекс", pts: [[0, q.T0], ...H.map((o, i) => [i + 1, o.idx])], c: "#1e3a8a", dots: true },
      { n: "цуурхал, %", pts: [[0, q.R0 * 100], ...H.map((o, i) => [i + 1, o.rum])], c: "#dc2626", dots: true }], { s: 17, xr: [0, CR.NS], yr: [0, 100], nx: CR.NS, xf: (v) => `${CR.HRS[Math.round(v)] ?? ""} ц` }); },
  "Индекс (хөх) ба цуурхал, % (улаан) — хямрал эхэлснээс хойшх цаг");
  // индэр, микрофон, төлөөлөгч (өнгө — хэн), сэтгүүлчид (тоо = дарамт), камерын гэрэл
  const PZ = -2.2; K.put(B.podium({ w: 1.6, d: 1.2, h: 0.12, c: "#1e3a8a" }), 0, 0, PZ);
  const mic = K.inst(K.rodGeo(), 1, { shadow: false }), mh = K.inst(K.ballGeo(), 1), led = K.inst(K.ballGeo(), 1, { glow: true, shadow: false });
  mic.seg(0, [0.3, 1.17, PZ], [0.12, 1.4, PZ - 0.06], 0.014); mic.color(0, "#334155"); mh.set(0, 0.1, 1.43, PZ - 0.07, 0.055, 0.075, 0.055); mh.color(0, "#111827");
  led.set(0, 0.4, 1.2, PZ + 0.17, 0.03, 0.03, 0.03);
  const sg = new K.T.Group(); sg.position.y = 0.12; K.root.add(sg); const spk = B.crowd(1, { palette: CSPK, parent: sg, s: 1.3 });
  const onAir = K.text("—", { h: 0.24, size: 56, color: "#ffffff", bg: "#64748b" }); onAir.position.set(0, 2.15, PZ); K.root.add(onAir);
  const cT = floorTxt(K, "—", 0.2, 3.0, 0.3, "#1e3a8a");
  const JP = []; [[1.75, 7], [2.45, 9], [3.15, 12]].forEach(([r, n], q) => { for (let j = 0; j < n; j++) { const a = -1.05 + 2.1 * (j + 0.5) / n;
    JP.push([0.2 + r * Math.sin(a), PZ + 0.3 + r * Math.cos(a), a, q * 10 + Math.abs(a)]); } }); JP.sort((p, q) => p[3] - q[3]);
  const jc = B.crowd(CR.NJ, { palette: ["#64748b", "#0f766e", "#7c2d12", "#334155"], v: 2.4 }), fl = K.inst(K.ballGeo(), CR.NJ, { glow: true, shadow: false }), fo = new Uint8Array(CR.NJ);
  for (let i = 0; i < CR.NJ; i++) fl.color(i, "#fde68a");
  K.each((dt) => { tau += Math.min(0.1, fin(dt)); const P = G.world.P;
    for (let i = 0; i < CR.NJ; i++) { const on = i < nJ && ((tau * 0.7 + i * 0.6180339) % 1) < 0.02 + 0.07 * P ? 1 : 0; if (on === fo[i]) continue; fo[i] = on;
      if (on) fl.set(i, JP[i][0] - 0.16 * Math.sin(JP[i][2]), 0.86, JP[i][1] - 0.16 * Math.cos(JP[i][2]), 0.07, 0.07, 0.07); else fl.hide(i); } });
  function scene(now) {
    const w = G.world, last = G.my[G.my.length - 1], said = !!last && last.say === 1; nJ = crNJ(w.P);
    for (let i = 0; i < CR.NJ; i++) { if (i < nJ) jc.set(i, JP[i][0], JP[i][1], JP[i][2] + Math.PI, i % 4); else jc.hide(i); }
    if (said) spk.set(0, -0.12, PZ - 0.2, 0, last.sp); else spk.hide(0); led.color(0, said ? "#ef4444" : "#64748b");
    K.setText(onAir, G.t ? `${CHR[G.t - 1]}: ${said ? CST[last.s] : "чимээгүй"}` : "Хямрал эхэллээ", { bg: said ? CSPK[last.sp] : G.t ? "#b91c1c" : "#64748b" });
    K.setText(cT, `Кейс: ${CSE[w.c]} · хариуцлага ${CRS[w.c]}`);
    if (now) { jc.settle(); spk.settle(); } news.dirty(); dash.dirty();
  }
  const chart = () => { const q = G.world, H = outs(); X.chartCfg(CHC); X.plotSet(0, [[0, q.T0], ...H.map((o, i) => [i + 1, o.idx])]);
    X.plotSet(1, [[0, +(q.R0 * 100).toFixed(2)], ...H.map((o, i) => [i + 1, o.rum])]); };
  const rows = () => { X.clearRows(); G.hist.forEach((h, i) => { const d = h.dec[0], o = h.out[0], s = d.say === 1;
    X.row([CHR[i], s ? CST[d.s] : "Чимээгүй", s ? d.b.map((v, j) => (v ? CCL[j] : "–")).join("") : "—", s ? CSPS[d.sp] : "—", s ? CCHS[d.ch] : "—", s ? sgn(o.fit, 1) : "—",
      sgn(o.dT, 1), +o.idx.toFixed(1), +o.rum.toFixed(1), o.tone]); }); };
  function ui() {
    const w = G.world, d = dec(), k = Math.min(G.t, CR.NS - 1); let h = P(`<b>Кейс: ${esc(CSE[w.c])}</b> (сургалтын зохиомол). ${esc(CDSC[w.c])}`);
    if (G.done) { K.ui(h + P("72 цаг дууслаа — дүгнэлтийг уншина уу, эсвэл «Шинэ тоглоом» дарна уу.")); return; }
    h += P(`<b>Дараагийн үе шат: ${CHR[k]}.</b> Нэр хүнд ${nf(w.T, 1)}, цуурхлын хүрээ ${pct(w.R, 0)}, сэтгүүлч ${crNJ(w.P)}.`);
    const warn = []; if (d.say && w.ls && CCON[w.ls.s][d.s]) warn.push(`өмнөх «${CST[w.ls.s]}» мэдэгдэлтэй зөрчилдөнө (−${CR.CON})`);
    if (!d.say) warn.push(`чимээгүй үе шат (−${CR.SIL})${w.prom ? `, өмнө амласан мэдээллээ өгөхгүй (−${CR.BRK})` : ""}`);
    if (d.say) h += `<div style="margin:6px 0;padding:6px 8px;border-left:4px solid ${CSPK[d.sp]};background:#f1f5f9;font-size:13px"><b>Мэдэгдлийн төсөл</b> — `
      + `${esc(CSP[d.sp])}, ${esc(CCH[d.ch])}:<br>«${esc(crText(w.c, d, k))}»</div>`;
    if (warn.length) h += P(`<b style="color:#b91c1c">Анхаар:</b> ${warn.join("; ")}.`);
    K.ui(h);
  }
  // дүгнэлт: жишиг төлөвлөгөөтэй (ижил seed) харьцуулж, алдагдлын хамгийн том хүчин зүйлийг «яагаад» болгоно
  function verdict() {
    const w = G.world, c = w.c, H = outs(), bn = crBench(G.seed, c), cnt = [0, 0, 0, 0], L = (k) => sum(H.map((o) => o[k])); G.my.forEach((d) => { if (d.say) cnt[d.s]++; });
    const ms = Math.max(...cnt) ? cnt.indexOf(Math.max(...cnt)) : -1, pos = sum(H.map((o) => Math.max(0, o.stmt))), neg = -sum(H.map((o) => Math.min(0, o.stmt)));
    const nS = H.filter((o) => o.sil).length, nC = H.filter((o) => o.con).length, good = CCW[c].map((v, j) => (v > 0 ? CCP[j].toLowerCase() : "")).filter(Boolean).join(", ");
    const F = [[L("sil") + L("brk"), `${nS} үе шатанд чимээгүй байсан${H[0].sil ? " (эхний 2 цагт чимээгүй байсан тул түүхийг бусад тогтоож, дараагийн мэдэгдэл бүр ×0.8)" : ""} — мэдээллийн хоосон орон зайг цуурхал `
        + `нөхөж, үе бүрд −${CR.SIL}${L("brk") ? `, амласан мэдээллээ өгөөгүй −${nf(L("brk"), 0)}` : ""}`],
      [neg, `${CWHY[c]} (нийт −${nf(neg, 1)})`], [L("con"), `байр сууриа ${nC} удаа эргүүлсэн (жишээ нь эхлээд үгүйсгээд дараа нь уучлал гуйх) — тус бүр −${CR.CON}`],
      [L("rl") - bn.rl, `цуурхал ${pct(w.mR, 0)} хүртэл тархаж −${nf(L("rl"), 1)} авчирсан (жишиг: −${nf(bn.rl, 1)}) — баримт, дараагийн мэдээллийн амлалт, хүрээ өргөн суваг цуурхлыг дардаг`],
      [bn.pos - pos - neg, `мэдэгдлийн эерэг нөлөө +${nf(pos, 1)} нь жишгийн +${nf(bn.pos, 1)}-ээс бага — энэ кейст тохирох бүрдэл (${good}), итгэмж өндөр төлөөлөгч `
        + `(${CSP[bn.sp].toLowerCase()}) дутуу`]].sort((a, b) => b[0] - a[0]);
    const loss = [["хямралын шууд нөлөө", L("ero")], ["цуурхал", L("rl")], ["чимээгүй", L("sil")], ["амлалт тасалсан", L("brk")], ["зөрчил", L("con")],
      ["таарахгүй мэдэгдэл", neg]].filter((q) => q[1] > 0.05);
    const why = F[0][0] > 3 ? F[0][1] : `шийдвэрүүд жишигтэй ойролцоо (${sgn(w.T - bn.v, 1)}) — үлдсэн зөрүүг санамсаргүй хэлбэлзэл үүсгэв`;
    return `<b>72 цаг дууслаа.</b> Нэр хүндийн индекс ${nf(w.T0, 1)} → <b>${nf(w.T, 1)}</b>; ижил seed дээрх жишиг төлөвлөгөө («${CST[bn.s]}», `
      + `${bn.b.map((v, j) => (v ? CCL[j] : "")).join("")} бүрдэл, ${CSP[bn.sp].toLowerCase()}, ${CCH[bn.ch].toLowerCase()}, үе бүрд мэдэгдэл): ${nf(bn.v, 1)}.<br>`
      + `Кейс «${CSE[c]}»: хариуцлага ${CRS[c]} — таарах стратеги «${CST[bn.s]}»; `
      + `${ms < 0 ? "та нэг ч мэдэгдэл гаргаагүй" : `таны голлон хэрэглэсэн «${CST[ms]}»-ийн таарал ${sgn(CFIT[c][ms], 1)}`}.<br>`
      + `Задаргаа: ${loss.map(([n, v]) => `${n} −${nf(v, 1)}`).join(", ")}; мэдэгдлийн эерэг нөлөө +${nf(pos, 1)}.<br><b>Яагаад:</b> ${why}.<br>`
      + `Цуурхал: эхэнд ${pct(w.R0, 0)} → эцэст ${pct(w.R, 0)} (дээд цэг ${pct(w.mR, 0)}).`;
  }
  function draw(now) { rows(); chart(); scene(now); ui(); X.result(G.done ? verdict() : null); }
  const opt = (k, n, list, v) => ({ k, n, opts: list.map((q, i) => [i, q]), v }), bo = (k, n, v) => ({ k, n, bool: true, v });
  return {
    title: "Хямралын харилцаа: эхний 72 цаг",
    goal: "Зохиомол байгууллагад хямрал үүслээ. 6 үе шатанд (0–2 … 48–72 цаг) мэдэгдэл гаргах эсэх, стратеги, мэдэгдлийн бүрдэл, төлөөлөгч, сувгаа сонгож "
      + "<b>нэр хүндийн индексийг</b> хамгаалж, цуурхлын тархалтыг дарна. Зөв стратеги кейсээс хамаарна.",
    kit: ["Индэр, микрофон, төлөөлөгч (өнгө — хэн ярьж байна)", "Сэтгүүлчид (тоо = мэдээллийн дарамт), камерын гэрэл", "Мэдээний самбар: зохиомол гарчиг, сүүлийн мэдэгдэл",
      "Хямралын самбар: индекс, цуурхал", "Сургалтын зохиомол 3 кейс (нэргүй)"],
    theory: "<p><b>Нөхцөл байдлын хямралын харилцааны онол (SCCT):</b> олон нийт байгууллагад ногдуулах хариуцлагаар хямралыг ангилна — <b>хохирогч</b> (цуурхал: бага), "
      + "<b>санамсаргүй</b> (осол: дунд), <b>урьдчилан сэргийлж болох</b> (гэмтэл: өндөр). Хариуцлага өндөр байх тусам <b>сэргээх</b> (уучлал, нөхөн олговор) хэрэгтэй; "
      + "хохирогч байхад худал мэдээллийг баримтаар <b>үгүйсгэх</b> нь зөв — уучлал гуйх нь гэм буруугаа хүлээсэн мэт харагдана; санамсаргүй үед <b>багасгах</b> "
      + "(санаатай бус, хяналтаас гадуур гэж тайлбарлах); <b>бэхжүүлэх</b> нь туслах стратеги.</p><p><b>ΔT</b> = 7 · таарал[кейс][стратеги] · бүрдлийн бүрэн байдал · хурд · "
      + "итгэмж (төлөөлөгч × суваг) · өсөх зай; кейст хортой бүрдэл (цуурхалд «хүлээн зөвшөөрөх») стратегиас үл хамааран тусдаа хасагдана. "
      + "Хурд: эхний 2 цагт ×1.0 (бага хурал) … ×1.5 (сошиал суваг); эхний 2 цагт чимээгүй бол түүхийг бусад тогтоож, дараагийн мэдэгдэл бүр ×0.8. Чимээгүй −8/үе шат, өмнөх мэдэгдэлтэй зөрвөл −10, амласан "
      + "дараагийн мэдээллийг өгөөгүй бол −4; хямралын шууд нөлөө ба цуурхал (−8·R) үе бүрд хасагдана.</p><p><b>Цуурхал:</b> R′ = R + β·R·(1 − R)·(1 − мэдээллийн нөхөлт) "
      + "− γ·залруулга. Нөхөлт — баримт, дараагийн мэдээллийн амлалт, арга хэмжээ … × сувгийн хүрээ; залруулга — баримт × сувгийн хүрээ × төлөөлөгчийн итгэмж × таарал "
      + "(эерэг хэсэг).</p>",
    steps: ["Кейсийг сонгож, байгууллагын хариуцлагын түвшинг тодорхойлно.", "Стратеги, мэдэгдлийн бүрдэл, төлөөлөгч, сувгийг сонгож мэдэгдлийн төслийг уншина.",
      "«Үе шатыг явуулах» дарж мэдээ, сэтгүүлчдийн тоо, индекс ба цуурхлын өөрчлөлтийг харна.", "Чимээгүй байх, байр сууриа өөрчлөхийн үр дагаврыг ажиглана.",
      "72 цагийг (6 үе шат) дуусгаж, жишиг төлөвлөгөөтэй харьцуулсан дүгнэлтийг уншина."],
    params: [opt("case", "Кейс", ["Бүтээгдэхүүний гэмтэл (урьдчилан сэргийлж болох)", "Цуурхал (байгууллага хохирогч)", "Осол (санамсаргүй)"], 0),
      bo("say", "Энэ үе шатанд мэдэгдэл гаргах", true), opt("s", "Стратеги", CST, 1), bo("a", "Бүрдэл: хүлээн зөвшөөрөх", false), bo("e", "Бүрдэл: өрөвдөх", true),
      bo("f", "Бүрдэл: баримт", true), bo("m", "Бүрдэл: арга хэмжээ", false), bo("n", "Бүрдэл: дараагийн мэдээлэл", false), opt("sp", "Төлөөлөгч", CSP, 1), opt("ch", "Суваг", CCH, 1)],
    actions: [{ k: "go", n: "Үе шатыг явуулах", icon: "play", pri: true }, { k: "undo", n: "Буцаах", icon: "back" }, { k: "new", n: "Шинэ тоглоом", icon: "shuffle" }],
    chart: CHC,
    cols: ["Үе шат", "Мэдэгдэл", "Бүрдэл", "Төлөөлөгч", "Суваг", "Таарал", "ΔT", "Нэр хүнд", "Цуурхал, %", "Өнгө аяс"],
    view: B.stage(16, 7.2, { h: 5.2 }),
    reset() { cs = caseOf(); G.reset(seed0()); K.settle(); draw(true); },
    onParam(k) {
      if (k === "case") { cs = caseOf(); if (G.world.c !== cs) { G.reset(G.seed); K.settle(); draw(true); X.note(`Кейс: ${CSE[cs]} — 72 цаг эхнээс эхэллээ`); } X.step(0); return; }
      ui(); X.step(1);
    },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("72 цаг дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(dec())[0]; X.step(2); if (!o.say || o.con) X.step(3); if (G.done) X.step(4); draw(false);
        X.note(`${CHR[G.t - 1]}: индекс ${nf(o.idx, 1)} (${sgn(o.dT, 1)}), цуурхал ${nf(o.rum, 0)} %, сэтгүүлч ${crNJ(o.P)}`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах үе шат алга"); return; } draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    read() {
      const w = G.world, o = G.out()?.[0];
      return [["Үе шат", `${G.t} / ${CR.NS}${G.t < CR.NS ? ` (дараагийнх ${CHR[G.t]})` : ""}`], ["Нэр хүндийн индекс", nf(w.T, 1)], ["Цуурхлын хүрээ", pct(w.R, 0)],
        ["Өнгө аяс", o ? sgn(o.tone, 0) : "—"], ["Сэтгүүлчид (дарамт)", `${crNJ(w.P)} хүн`], ["Чимээгүй үе", String(G.hist.filter((h) => !h.dec[0].say).length)],
        ["Зөрчил", String(G.hist.filter((h) => h.out[0].con > 0).length)]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; cs = caseOf(); if (G.world.c !== cs) G.reset(G.seed); G.load(s); if (G.ver !== v) draw(true); K.settle(); },
  };
};
M.crisis.model = { CR, CFIT, CCW, CCON, init: crInit, fix: crFix, step: crStep, comp: crComp, harm: crHarm, bench: crBench, text: crText };

BIZ.engine("prl", M);
})();
