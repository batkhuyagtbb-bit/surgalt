/* surgalt.mn — лабораторийн хөдөлгүүр «pad» (Нийтийн удирдлага). Нийтлэг kit: lab-sim-bizk.js (SGBizKit) ← lab-sim-itk.js (SGLabKit).
   Туршилтын гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-bizk.js-ийн толгойд; дүрэм — tools/labdev/plan/spec-00-common.txt, spec-W5-ban-pad.txt.
   access  — [Д+О] нэг цэгийн үйлчилгээний төвийн тоо, байршил, ажилтан, цахим, явуулын үйлчилгээ: M/M/c хүлээлт, хамралт, хүртээмж, Жини
   budget  — [Т] 3 жилийн төсөв + 10 жилийн өрийн төсөөлөл (түүхий эдийн үнийн 3 хувилбар), төсвийн дүрэм (жишээ тоо)
   data    — [Ш] хоёр бүртгэлийг холбох (блоклох, засварын зай, Жаро–Винклер, босго) ба нийлмэл индекс
   pension — [С] хүн амын 5 насны 18 бүлэг × хүйс, 40 жил: хараат байдал, тэтгэврийн сан
   agency  — [Т] агентлагийн 8 улирал + 2 жишиг: зүйл ангийн төсөв, орон тоо, цахимжуулалт, худалдан авалт, зорилт
   Бүх дүүрэг, бүс, улс, нэр, тоо — СУРГАЛТЫН ЗОХИОМОЛ ӨГӨГДӨЛ; төсвийн дүрмийн тоо нь «жишээ», хуулийн заалт биш. Горим бүр өөрийн «===== нэр =====» хэсэгт:
   цэвэр загвар + M.<нэр>; цэвэр загварыг M.<нэр>.model-д хавсаргана (node-оор шалгахад). Kit-д байхгүй туслах (жигнэсэн Жини, Лоренц, Левенштейн,
   Жаро–Винклер, үеэр нэр үүсгэх) энэ файлд. Файлын төгсгөлд BIZ.engine("pad", M) — нэг л удаа. */
(() => {
"use strict";
const KIT = window.SGLabKit, BIZ = window.SGBizKit; if (!KIT || !BIZ) return;
const { clamp, fin, nf, nfi, keep, seed0, esc, mixc } = KIT, { rx, hash, st, money, pct, sgn } = BIZ;
const M = {}, GRN = "#16a34a", RED = "#dc2626", BLU = "#2563eb", ORG = "#f97316", GRY = "#94a3b8", PUR = "#7c3aed", YEL = "#facc15";
const FAKE = "сургалтын зохиомол өгөгдөл";

/* ======================= нийтлэг туслах ======================= */
const sq = (v) => v * v;
// жигнэсэн Жини: Σᵢ Σⱼ wᵢwⱼ|xᵢ − xⱼ| / (2·μ), w — хэвийн болгосон жин (хүн ам)
function gini(x, w) { const W = w.reduce((a, b) => a + b, 0) || 1, p = w.map((v) => v / W), mu = x.reduce((a, v, i) => a + v * p[i], 0); if (!(mu > 0)) return 0;
  let s = 0; for (let i = 0; i < x.length; i++) for (let j = 0; j < x.length; j++) s += p[i] * p[j] * Math.abs(x[i] - x[j]); return s / (2 * mu); }
// Лоренцын муруй: x-ээр өсөхөөр эрэмбэлж [хүн амын хуримтлагдсан хувь, «хүртээмжийн масс»-ын хуримтлагдсан хувь]
function lorenz(x, w) { const ix = x.map((_, i) => i).sort((a, b) => x[a] - x[b] || a - b), W = w.reduce((a, b) => a + b, 0) || 1, T = x.reduce((a, v, i) => a + v * w[i], 0) || 1;
  const P = [[0, 0]]; let cw = 0, cx = 0; for (const i of ix) { cw += w[i]; cx += x[i] * w[i]; P.push([cw / W, cx / T]); } return P; }
// улаан → шар → ногоон (t ∈ 0…1)
const acol = (t) => { t = clamp(fin(t), 0, 1); return t < 0.5 ? mixc(RED, YEL, t * 2) : mixc(YEL, GRN, (t - 0.5) * 2); };
const kvTile = (c, x, y, w, h, L, s = 16) => { const rh = h / L.length; L.forEach(([a, b, col], i) => { KIT.tx(c, a, x + 2, y + rh * (i + 0.5), { s, c: "#475569", max: w * 0.55 });
  KIT.tx(c, b, x + w - 2, y + rh * (i + 0.5), { s: s + 2, w: 800, a: "right", max: w * 0.45, c: col || "#0f172a" }); }); };

/* ======================= access — үйлчилгээний хүртээмжийн бодлого [Д+О] =======================
   10 × 8 нүд (нүд = 1.5 км), 6 зохиомол дүүрэг (төв нь нягт, интернэт сайн; захын дүүрэг — интернэт муу, ахмад настан олон).
   Зам T = 8 + 6·d минут (d — нүдээр); хамралт = T ≤ 30 мин хүн амын хувь. Оргил цагийн эрэлт = хүн ам·0.8/(250·8)·1.8 /цаг.
   Цахим шилжилт δ = 0.8·(1 − e^(−хөрөнгө/1000))·интернэт²·(1 − 2·ахмад) (ур чадвар интернэттэй хамт өснө); явуулын үйлчилгээ T > 30 мин нүдний биечлэн айлчлалын 0.15·өдөр хэсгийг 20 минутад.
   Иргэн хамгийн ойр төв рүү; төв бүр M/M/c (μ = 4/цаг/ажилтан); тогтворгүй (ρ ≥ 1) бол хүлээлт = 180 мин гэж тэмдэглэнэ.
   Хүртээмж A = 30/(зам + хүлээлт) (1 = нийт 30 мин); цахим A = 3 (10 мин), явуулын A = 1.5 (20 мин). Жини — дүүргийн A-г хүн амаар жигнэнэ.
   Үр ашиг (дундаж A, хамралт, нэгж өртөг) ба тэгш байдлыг (Жини) НЭГ оноонд нийлүүлэхгүй. Зардал (жишээ): төв 450, ажилтан 30, явуулын өдөр/7 хоног 80 сая ₮/жил. */
const AC = { NX: 10, NZ: 8, KM: 1.5, MU: 5, RATE: 0.8 / (250 * 8) * 1.5, CEN: 450, STF: 30, MOB: 80, DIG: 3,
  DN: ["Төв", "Голын эрэг", "Нарлаг", "Хадат", "Улаан тал", "Шинэ суурин"], DC: ["#2563eb", "#0891b2", "#16a34a", "#ca8a04", "#db2777", "#7c3aed"],
  LOC: [["auto", "Автомат: хамралт ихэсгэх"], ["fair", "Тэгш байдал: хамгийн муу дүүргийг сайжруулах"], ["dense", "Хүн ам хамгийн нягт нүднүүд"], ["center", "Бүгдийг төвийн дүүрэгт"]] };
function accData(seed) {
  const R = rx(hash(seed, "acc")), cap = [[4.5 + 0.4 * R.g(), 3.5 + 0.3 * R.g()]], a0 = R() * 2 * Math.PI;
  for (let k = 0; k < 5; k++) { const a = a0 + k * 2 * Math.PI / 5 + 0.25 * R.g(), r = 3.4 + 0.5 * R(); cap.push([clamp(4.5 + r * Math.cos(a) * 1.15, 0.5, 8.5), clamp(3.5 + r * Math.sin(a) * 0.9, 0.5, 6.5)]); }
  const D = cap.map((c, k) => ({ n: AC.DN[k], cap: c, dens: k ? 0.7 + 0.5 * R() : 2.6, net: 0.94, eld: 0.08, pop: 0, cells: [] })), cells = [];
  for (let j = 0; j < AC.NZ; j++) for (let i = 0; i < AC.NX; i++) {
    let b = 0, bd = Infinity; D.forEach((d, k) => { const v = Math.hypot(i - d.cap[0], j - d.cap[1]) / (k ? 1 : 0.62); if (v < bd) { bd = v; b = k; } });
    const pop = Math.round(3000 * D[b].dens * (0.65 + 0.7 * R()) * Math.exp(-0.06 * bd)); cells.push({ i, j, d: b, pop }); D[b].pop += pop; D[b].cells.push(cells.length - 1);
  }
  const N = cells.length, TT = new Float64Array(N * N); for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) TT[a * N + b] = 8 + 6 * Math.hypot(cells[a].i - cells[b].i, cells[a].j - cells[b].j);
  const A = { D, cells, N, TT, pop: cells.reduce((a, c) => a + c.pop, 0) };
  // суулгасан үзэгдэл: суурь төлөвлөгөөнд (3 төв, автомат) зам нь хамгийн урт дүүрэг — интернэт хамгийн муу, ахмад настан хамгийн олон
  const P = accPlan(A, 3, "auto"), tr = D.map((d) => d.cells.reduce((s, ci) => s + cells[ci].pop * accMin(A, ci, P), 0) / (d.pop || 1));
  const ord = [1, 2, 3, 4, 5].sort((a, b) => tr[a] - tr[b] || a - b);
  ord.forEach((k, r) => { D[k].net = clamp(0.86 - 0.12 * r + 0.03 * R.g(), 0.3, 0.9); D[k].eld = clamp(0.09 + 0.025 * r + 0.008 * R.g(), 0.06, 0.22); });
  return A;
}
// нүд ci-ээс төлөвлөгөөний хамгийн ойр төв хүртэлх зам (мин)
const accMin = (A, ci, P) => { let m = Infinity; for (const k of P) { const t = A.TT[ci * A.N + k]; if (t < m) m = t; } return m; };
// байршлын стратеги → нүдний индексүүд (давхардалгүй, тогтвортой эрэмбэ)
function accPlan(A, n, loc) {
  const C = A.cells, N = C.length, plan = [], cov = (P) => { let s = 0; for (let ci = 0; ci < N; ci++) if (accMin(A, ci, P) <= 30) s += C[ci].pop; return s; };
  const tt = (P) => { let s = 0; for (let ci = 0; ci < N; ci++) s += C[ci].pop * accMin(A, ci, P); return s; };
  const dmin = (P) => Math.min(...A.D.map((d) => d.cells.reduce((s, ci) => s + (accMin(A, ci, P) <= 30 ? C[ci].pop : 0), 0) / (d.pop || 1)));
  for (let m = 0; m < n; m++) {
    let best = -1, bv = null;
    for (let k = 0; k < N; k++) {
      if (plan.includes(k)) continue; const P = [...plan, k];
      let v;
      if (loc === "dense") { if (plan.some((q) => Math.hypot(C[q].i - C[k].i, C[q].j - C[k].j) < 2.5)) continue; v = [C[k].pop, 0]; }
      else if (loc === "center") { if (C[k].d !== 0) continue; v = [C[k].pop, 0]; }
      else if (loc === "fair") v = [dmin(P), cov(P)];
      else v = [cov(P), -tt(P)];
      if (!bv || v[0] > bv[0] + 1e-9 || (Math.abs(v[0] - bv[0]) <= 1e-9 && v[1] > bv[1] + 1e-9)) { bv = v; best = k; }
    }
    if (best < 0) for (let k = 0; k < N; k++) if (!plan.includes(k)) { best = k; break; }
    plan.push(best);
  }
  return plan;
}
// o: {staff, dig (сая ₮), mob (өдөр/7 хоног), bud (сая ₮)}
function accEval(A, plan, o) {
  const C = A.cells, ad = 1 - Math.exp(-o.dig / 1000), mf = 0.15 * o.mob, near = C.map((c, ci) => { let b = 0, bt = Infinity; plan.forEach((k, q) => { const t = A.TT[ci * A.N + k]; if (t < bt) { bt = t; b = q; } }); return [b, bt]; });
  const del = A.D.map((d) => clamp(0.8 * ad * d.net * d.net * (1 - 2 * d.eld), 0, 0.95)), lam = plan.map(() => 0), vis = C.map((c, ci) => { const far = near[ci][1] > 30;
    return c.pop * AC.RATE * (1 - del[c.d]) * (far ? 1 - mf : 1); });
  C.forEach((c, ci) => { lam[near[ci][0]] += vis[ci]; });
  const Q = plan.map((k, q) => { const r = BIZ.mmc(lam[q], AC.MU, o.staff); return { k, d: C[k].d, lam: lam[q], rho: r.rho, ok: r.ok, wq: r.ok ? r.wq * 60 : 180 }; });
  const AIn = (ci) => 30 / (near[ci][1] + Q[near[ci][0]].wq);
  const DA = A.D.map((d, k) => { let s = 0, tv = 0, wv = 0, vv = 0, cov = 0; for (const ci of d.cells) { const c = C[ci], far = near[ci][1] > 30, m = far ? mf : 0;
      s += c.pop * (del[k] * AC.DIG + (1 - del[k]) * (m * 1.5 + (1 - m) * AIn(ci))); tv += c.pop * near[ci][1]; wv += vis[ci] * Q[near[ci][0]].wq; vv += vis[ci]; if (!far) cov += c.pop; }
    return { a: s / (d.pop || 1), t: tv / (d.pop || 1), w: vv > 0 ? wv / vv : 0, del: del[k], cov: cov / (d.pop || 1) }; });
  const P = A.pop || 1, w = A.D.map((d) => d.pop), mean = DA.reduce((s, q, k) => s + q.a * w[k], 0) / P, cov = DA.reduce((s, q, k) => s + q.cov * w[k], 0) / P;
  const vT = vis.reduce((a, b) => a + b, 0), wait = vT > 0 ? vis.reduce((s, v, ci) => s + v * Q[near[ci][0]].wq, 0) / vT : 0, dist = C.reduce((s, c, ci) => s + c.pop * (near[ci][1] - 8) / 6, 0) / P * AC.KM;
  const cost = plan.length * AC.CEN + plan.length * o.staff * AC.STF + o.dig + o.mob * AC.MOB, svc = A.pop * 0.8;
  return { Q, DA, near, mean, cov, gini: gini(DA.map((q) => q.a), w), lor: lorenz(DA.map((q) => q.a), w), wait, dist, cost, left: o.bud - cost, unit: cost * 1e6 / svc, unstable: Q.filter((q) => !q.ok).length, del };
}

M.access = (X, K, B) => {
  const st0 = () => ({ seed: 1 }); let S = st0(), A = null, Ak = 0, E = null, Ek = "", anim = -1, show = 5, tt = 0, walk = 0;
  const O = () => { const p = X.p; return { n: clamp(Math.round(fin(+p.nc, 3)), 1, 5), loc: AC.LOC.some((q) => q[0] === p.loc) ? p.loc : "auto", staff: clamp(Math.round(fin(+p.staff, 12)), 2, 25),
    dig: clamp(fin(+p.dig), 0, 3000), mob: clamp(Math.round(fin(+p.mob)), 0, 5), bud: clamp(fin(+p.bud, 6000), 2000, 10000) }; };
  const data = () => { if (Ak !== S.seed || !A) { A = accData(S.seed); Ak = S.seed; Ek = ""; build(); } return A; };
  const calc = () => { data(); const o = O(), k = JSON.stringify([S.seed, o]); if (k !== Ek) { const plan = accPlan(A, o.n, o.loc); E = Object.assign(accEval(A, plan, o), { plan }); Ek = k; } return E; };
  // 3D: 10 × 8 нүдний газрын зураг (өндөр = хүн ам, өнгө = хүртээмж), төвийн барилга, иргэдийн урсгал; ард нь самбар
  const CS = 0.62, MZ = 1.0, cx = (i) => (i - (AC.NX - 1) / 2) * CS, cz = (j) => MZ + (j - (AC.NZ - 1) / 2) * CS;
  K.put(K.plate(AC.NX * CS + 0.5, AC.NZ * CS + 0.5, "#cbd5e1"), 0, -0.12, MZ);
  let MAP = null, built = -1; const DL = AC.DN.map((n) => K.label(n, [0, 0.5, 0])), BLD = [0, 1, 2, 3, 4].map(() => { const g = K.group(K.mesh(K.boxGeo(), "#9a3412"), K.mesh(K.boxGeo(), "#fde68a"));
    g.children[0].scale.set(0.42, 0.55, 0.42); g.children[1].scale.set(0.48, 0.08, 0.48); g.children[1].position.y = 0.55; K.put(g, 0, 0, 0); g.visible = false; return g; });
  const CL = [0, 1, 2, 3, 4].map((q) => K.label(`Төв ${q + 1}`, [0, 1, 0], { wide: true })); // утсанд нуугдана (давхцал)
  const CR = B.crowd(40, { palette: AC.DC, s: 0.55, v: 1.6 }), home = [];
  function build() {
    if (built === S.seed) return; built = S.seed;
    if (!MAP) MAP = B.map({ cells: A.cells.map((c, k) => ({ id: k, at: [cx(c.i), cz(c.j)], w: CS, d: CS, c: "#e2e8f0", h: 0.05 })) });
    A.D.forEach((d, k) => { DL[k].at([cx(d.cap[0]), 0.55, cz(d.cap[1])]); });
    const R = rx(hash(S.seed, "walk")), cum = []; let s = 0; A.cells.forEach((c) => { s += c.pop; cum.push(s); });
    home.length = 0; for (let q = 0; q < 40; q++) { const u = R() * s; let k = cum.findIndex((v) => v >= u); if (k < 0) k = 0; home.push(k); CR.hide(q); }
  }
  const DB = B.dash({ w: 14, h: 6.0, at: [0, 0, -2.9], y: 0.75, cols: 3, rows: 2, title: "Төрийн үйлчилгээний хүртээмж: 6 дүүрэг" });
  const T = [DB.tile(0, 0, 2, 1, null, "Дүүргүүд"), DB.tile(2, 0, 1, 1, null, "Үр ашиг"), DB.tile(0, 1, 2, 1, null, "Төвүүд (оргил цаг, M/M/c)"), DB.tile(2, 1, 1, 1, null, "Тэгш байдал (тусдаа)")];
  function draw() {
    const e = calc(), o = O(), na = Math.min(e.plan.length, Math.ceil(show));
    T[0].set((c, x, y, w, h) => B.draw.tablex(c, x, y, w, h, { cols: ["Дүүрэг", "Хүн ам", "Интернэт", "Цахим", "Зам, мин", "Хүлээлт", "30 мин", "Хүртээмж"],
      rows: A.D.map((d, k) => [d.n, nfi(d.pop), pct(d.net, 0), pct(e.DA[k].del, 0), nf(e.DA[k].t, 0), nf(e.DA[k].w, 0), pct(e.DA[k].cov, 0), nf(e.DA[k].a, 2)]),
      hl: (r, ci) => (ci === 7 ? acol((e.DA[r].a - 0.5) / 2) + "88" : null) }, { cw: [1.4, 1, 0.9, 0.8, 0.9, 0.9, 0.8, 1], s: 15 }));
    T[1].set((c, x, y, w, h) => kvTile(c, x, y, w, h, [["Дундаж хүртээмж", nf(e.mean, 2)], ["Хамралт (30 мин)", pct(e.cov, 1)], ["Дундаж хүлээлт", nf(e.wait, 1) + " мин", e.wait > 30 ? RED : null],
      ["Дундаж зай", nf(e.dist, 1) + " км"], ["Нэгж өртөг", nfi(e.unit) + " ₮"], ["Төсвийн үлдэгдэл", money(e.left * 1e6), e.left < 0 ? RED : GRN]], 15));
    T[2].set((c, x, y, w, h) => B.draw.tablex(c, x, y, w, h, { cols: ["Төв", "Дүүрэг", "λ, хүн/цаг", "Ажилтан", "ρ", "Хүлээлт, мин"],
      rows: e.Q.map((q, i) => [`Төв ${i + 1}`, A.D[q.d].n, nf(q.lam, 1), o.staff, nf(q.rho, 2), q.ok ? nf(q.wq, 1) : "тогтворгүй"]), hl: (r, ci) => (!e.Q[r].ok ? "#fee2e2" : ci === 4 && e.Q[r].rho > 0.9 ? "#fef9c3" : null) },
      { cw: [0.8, 1.3, 1, 0.8, 0.7, 1], s: 15 }));
    T[3].set((c, x, y, w, h) => { const L = e.lor, s = Math.min(w * 0.55, h - 30), x0 = x + 30, y0 = y + 6 + s; c.strokeStyle = "#cbd5e1"; c.lineWidth = 2; c.strokeRect(x0, y0 - s, s, s);
      c.setLineDash([6, 5]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + s, y0 - s); c.stroke(); c.setLineDash([]); c.strokeStyle = PUR; c.lineWidth = 3.5; c.beginPath();
      L.forEach((p, i) => { const px = x0 + p[0] * s, py = y0 - p[1] * s; if (i) c.lineTo(px, py); else c.moveTo(px, py); }); c.stroke();
      KIT.tx(c, "Хүн ам →", x0 + s / 2, y0 + 14, { s: 13, a: "center", c: "#64748b" });
      kvTile(c, x0 + s + 10, y, w - s - 40, h * 0.75, [["Жини", nf(e.gini, 3), e.gini > 0.1 ? RED : null], ["Хамгийн муу", A.D[e.DA.reduce((b, q, k) => (q.a < e.DA[b].a ? k : b), 0)].n],
        ["Хамгийн сайн", A.D[e.DA.reduce((b, q, k) => (q.a > e.DA[b].a ? k : b), 0)].n]], 14); });
    MAP && A.cells.forEach((cl, k) => MAP.set(k, { c: acol((e.DA[cl.d].a - 0.5) / 2), h: 0.04 + cl.pop / 9000 * 0.3 }));
    BLD.forEach((g, q) => { const on = q < na; g.visible = on; CL[q].show(on); if (!on) return; const cl = A.cells[e.plan[q]]; g.position.set(cx(cl.i), 0.04 + cl.pop / 9000 * 0.3, cz(cl.j)); CL[q].at([cx(cl.i), 1.05, cz(cl.j)]); });
    X.bars(A.D.map((d, k) => [d.n, +e.DA[k].a.toFixed(3), acol((e.DA[k].a - 0.5) / 2)]));
    DB.dirty(); ui();
  }
  function ui() { const e = calc(), o = O(); K.ui(`<p style="margin:0"><b>Зардал:</b> ${e.plan.length} төв × ${AC.CEN} + ${e.plan.length * o.staff} ажилтан × ${AC.STF} + цахим ${nfi(o.dig)} + явуулын ${o.mob} × ${AC.MOB} = `
    + `<b>${nfi(e.cost)} сая ₮</b> (төсөв ${nfi(o.bud)}). Үр ашиг (дундаж хүртээмж ${nf(e.mean, 2)}) ба тэгш байдал (Жини ${nf(e.gini, 3)}) тусдаа үнэлэгдэнэ. Тоо бүхэлдээ ${FAKE} (жишээ).</p>`); }
  function verdict() {
    const e = calc(), o = O(), base = accEval(A, e.plan, Object.assign({}, o, { dig: 0 })), nom = accEval(A, e.plan, Object.assign({}, o, { mob: 0 })), wk = e.DA.reduce((b, q, k) => (q.a < e.DA[b].a ? k : b), 0);
    let s = `<b>Хувилбар:</b> ${e.plan.length} төв, ${o.staff} ажилтан/төв, цахим ${nfi(o.dig)} сая ₮, явуулын ${o.mob} өдөр/7 хоног.<br><b>Үр ашиг:</b> дундаж хүртээмж ${nf(e.mean, 2)}, хамралт ${pct(e.cov, 1)}, `
      + `хүлээлт ${nf(e.wait, 1)} мин, нэгж өртөг ${nfi(e.unit)} ₮. <b>Тэгш байдал:</b> Жини ${nf(e.gini, 3)}, хамгийн муу нь «${esc(A.D[wk].n)}» (${nf(e.DA[wk].a, 2)}).<br>`
      + (e.left < 0 ? `<b>Төсөв ${nfi(-e.left)} сая ₮-өөр хэтэрсэн</b> — хувилбар хэрэгжих боломжгүй.<br>` : `Төсвийн үлдэгдэл ${nfi(e.left)} сая ₮.<br>`);
    if (o.dig > 0) s += `<b>Яагаад:</b> цахим хөрөнгө оруулалт дундаж хүртээмжийг ${nf(base.mean, 2)} → ${nf(e.mean, 2)} болгосон ч Жини ${nf(base.gini, 3)} → ${nf(e.gini, 3)}`
      + (e.gini > base.gini + 1e-4 ? " — интернэт сайн дүүрэг илүү ашигласан тул тэгш бус байдал өссөн." : " — хүлээлт буурсан нь бүх дүүрэгт хүрсэн.");
    else s += `<b>Яагаад:</b> цахимгүй үед бүх айлчлал биечлэн — ${e.unstable ? `${e.unstable} төв тогтворгүй (ρ ≥ 1), ` : ""}хүлээлт ${nf(e.wait, 1)} мин.`;
    if (o.mob > 0) s += ` Явуулын үйлчилгээ Жиниг ${nf(nom.gini, 3)} → ${nf(e.gini, 3)} болгосон.`;
    return s;
  }
  function addRow() { const e = calc(), o = O(); X.row([`${e.plan.length} төв · ${AC.LOC.find((q) => q[0] === o.loc)[1].split(":")[0]}`, o.staff, nfi(o.dig), o.mob, +e.mean.toFixed(3), +(e.cov * 100).toFixed(1),
    +e.wait.toFixed(1), +e.gini.toFixed(3), Math.round(e.unit), Math.round(e.left)]); }
  return {
    title: "Үйлчилгээний хүртээмж: төв, ажилтан, цахим, явуулын үйлчилгээ",
    goal: "Зургаан зохиомол дүүргийн иргэдэд нэг цэгийн үйлчилгээ хүргэх бодлогыг сонгоно: төвийн тоо, байршил, ажилтан, цахим ба явуулын үйлчилгээ. "
      + "<b>Үр ашиг</b> (хүлээлт, хамралт, нэгж өртөг) ба <b>тэгш байдлыг</b> (Жини) тусад нь үнэлж төсвийн хязгаарт багтаана.",
    kit: ["Дүүргийн газрын зураг (өндөр = хүн ам, өнгө = хүртээмж)", "Нэг цэгийн үйлчилгээний төв", "Иргэдийн урсгал (хамгийн ойр төв рүү)", "Самбар: дүүрэг, төв, Лоренцын муруй"],
    theory: "<p><b>Хамралт:</b> замын хугацаа ≤ 30 мин хүн амын хувь. <b>Хүлээлт:</b> төв бүр M/M/c — ачаалал ρ = λ/(cμ), Эрлангийн C томьёогоор P(хүлээх), "
      + "W<sub>q</sub> = P(хүлээх)/(cμ − λ); ρ ≥ 1 бол дараалал хязгааргүй өснө.</p><p><b>Хүртээмж</b> A<sub>i</sub> = 1/(зам + хүлээлт) (энд 30-аар үржүүлсэн: 1 = нийт 30 мин). "
      + "<b>Жини</b> = ΣΣ w<sub>i</sub>w<sub>j</sub>|A<sub>i</sub> − A<sub>j</sub>| / (2Ā) — дүүргийн хүн амаар жигнэнэ; 0 = тэгш. Нэгж өртөг = нийт зардал / үйлчилгээний тоо.</p>"
      + "<p>Цахим шилжилт интернэтийн хүртээмж ба насны бүтцээс хамаарна: дундаж сайжрах ч тэгш бус байдал өсөж болно — тиймээс хоёрыг нэг оноонд нийлүүлэхгүй.</p>",
    steps: ["Төвийн тоо, байршлын стратегийг сонгоод хамралт ба хүлээлтийг ажигла.", "Ажилтны тоогоор төв бүрийн ρ-г 1-ээс доош оруул (тогтворгүй мөрийг шалга).",
      "Цахим хөрөнгө оруулалтыг нэмж дундаж хүртээмж ба Жиниг ТУСАД НЬ харьцуул.", "Явуулын үйлчилгээгээр захын дүүргийг дэмж.", "Хувилбаруудыг хүснэгтэд нэмж төсвийн хязгаарт багтсаныг сонго."],
    params: [{ k: "nc", n: "Нэг цэгийн төвийн тоо", min: 1, max: 5, step: 1, v: 3 }, { k: "loc", n: "Байршил", opts: AC.LOC, v: "auto" },
      { k: "staff", n: "Төв бүрийн ажилтан", u: "хүн", min: 2, max: 25, step: 1, v: 12 }, { k: "dig", n: "Цахим үйлчилгээний хөрөнгө оруулалт", u: "сая ₮", min: 0, max: 3000, step: 100, v: 0 },
      { k: "mob", n: "Явуулын үйлчилгээ", u: "өдөр/7 хоног", min: 0, max: 5, step: 1, v: 0 }, { k: "bud", n: "Төсвийн дээд хязгаар", u: "сая ₮/жил", min: 2000, max: 10000, step: 250, v: 4500 }],
    actions: [{ k: "add", n: "Хувилбарыг хүснэгтэд", icon: "plus", pri: true }, { k: "auto", n: "Байршлыг автоматаар (шунахай)", icon: "zap" }, { k: "new", n: "Шинэ хот", icon: "shuffle" }],
    chart: { x: "Дүүрэг", y: "Хүртээмж (1 = 30 мин)", type: "line", series: [{ n: "Хүртээмж", c: BLU }] },
    cols: ["Хувилбар", "Ажилтан", "Цахим, сая₮", "Явуулын", "Дундаж A", "Хамралт, %", "Хүлээлт, мин", "Жини", "Нэгж өртөг, ₮", "Үлдэгдэл, сая₮"],
    view: B.stage(15.2, 6.6, { h: 6.8 }),
    reset() { S = st0(); S.seed = seed0(); anim = -1; show = 5; X.result(null); draw(); },
    onParam(k) { anim = -1; show = 5; X.result(null); X.step(k === "nc" || k === "loc" ? 0 : k === "staff" ? 1 : k === "dig" ? 2 : k === "mob" ? 3 : 4); draw(); },
    onAction(k) {
      if (k === "add") { addRow(); X.result(verdict()); X.step(4); }
      else if (k === "auto") { X.setParam("loc", "auto"); anim = 0; show = 0; X.result(null); draw(); X.step(0); }
      else if (k === "new") { S.seed = seed0(); anim = -1; show = 5; X.result(null); draw(); }
    },
    tick(dt) {
      tt += dt; if (anim >= 0) { anim += dt; const ns = Math.min(5, anim / 0.6); if (Math.ceil(ns) !== Math.ceil(show)) { show = ns; draw(); } else show = ns; if (anim > 3.2) { anim = -1; show = 5; draw(); X.note(`Шунахай байршил: хамралт ${pct(E.cov, 1)}`); } }
      if (!E || !A) return; walk -= dt; if (walk > 0) return; walk = 3.2; const back = Math.floor(tt / 3.2) % 2 === 1;
      home.forEach((k, q) => { const cl = A.cells[k], ci = E.near[k][0], tc = A.cells[E.plan[ci]], jx = ((q * 37) % 7 - 3) * 0.06, jz = ((q * 53) % 5 - 2) * 0.06;
        if (!CR.on(q)) CR.set(q, cx(cl.i) + jx, cz(cl.j) + jz, 0, cl.d);
        else if (back) CR.set(q, cx(cl.i) + jx, cz(cl.j) + jz, 0); else CR.set(q, cx(tc.i) + jx * 1.5, cz(tc.j) + 0.3 + jz, 0); });
    },
    read() { const e = calc(), o = O(); return [["Дундаж хүлээлт", nf(e.wait, 1), "мин"], ["Дундаж зай", nf(e.dist, 1), "км"], ["Хамралт (30 мин)", pct(e.cov, 1)], ["Дундаж хүртээмж", nf(e.mean, 3)],
      ["Жини (дүүргээр)", nf(e.gini, 3)], ["Нэгж өртөг", nfi(e.unit), "₮"], ["Төсвийн үлдэгдэл", nfi(e.left), "сая ₮"], ["Төв / ажилтан", `${e.plan.length} / ${e.plan.length * o.staff}`]]; },
    busy: () => anim >= 0,
    snap: () => ({ seed: S.seed }),
    load(s) { const n = st0(); keep(n, s); n.seed = Math.floor(fin(+n.seed, 1)); if (!(n.seed >= 1 && n.seed <= 4294967295)) return; S = n; anim = -1; show = 5; K.settle(); draw(); },
  };
};
M.access.model = { AC, data: accData, plan: accPlan, evaluate: accEval, gini, lorenz, accMin };

/* ======================= budget — 3 жилийн төсөв, 10 жилийн өрийн төсөөлөл [Т, ганц баг] =======================
   Бүх тоо ДНБ-ий %-иар, ЖИШЭЭ (зохиомол улс). Эхлэл: өр 50 %, тогтворжуулалтын сан 1.5 %, татвар 22 %, зарлага 26 % (6 чиг үүрэг).
   Түүхий эдийн үнэ (100 = урт хугацааны дундаж): 1-р жил өсөлт (~112), 2-р жил уналт (~70) — суулгасан, 3-р жил дундаж руу буцна (0.5, σ 20).
   Түүхий эдийн орлого = 5 %·үнэ/100; төсөвт таамгийн үнээр (өөдрөг 120 / консерватив 90) суулгана: илүүдлийн s %-ийг санд, дутагдлыг сангаас нөхнө.
   Өсөлт g = 3 % + 0.8 пп·(үнэ − 100)/25 + 0.3 пп·(дэд бүтэц 2 жилийн өмнө − 6) − 0.15 пп·(татвар − 22). Бодит хүү r = 2.5 % + 0.1 пп·max(0, өр − 60).
   Өр: d′ = d·(1 + r)/(1 + g) − анхдагч тэнцэл. r < g бол анхдагч тэнцэл 0 байхад ч өр/ДНБ буурна — алдаа биш.
   Дүрэм (жишээ): бүтцийн тэнцэл (үнэ 100, сангийн урсгалгүй) ≥ −2 %; өр ≤ 60 %; нийт зарлагын бодит өсөлт ≤ ДНБ-ий өсөлт. */
const BG = { N: 3, SP: [5.0, 3.5, 7.0, 6.0, 2.0, 2.5], CN: ["Боловсрол", "Эрүүл мэнд", "Нийгмийн хамгаалал", "Дэд бүтэц", "Аюулгүй байдал", "Захиргаа"],
  CC: ["#2563eb", "#16a34a", "#f97316", "#7c3aed", "#64748b", "#ca8a04"], GK: ["gE", "gH", "gS", "gI", "gA", "gD"],
  RN: ["Хойд бүс", "Өмнөд бүс", "Зүүн бүс", "Баруун бүс", "Төв бүс", "Нийслэл бүс"] };
const sumA = (a) => a.reduce((s, v) => s + v, 0);
const budFix = (d) => { const f = (v, a, b, df = 0) => clamp(fin(+v, df), a, b);
  return { g: BG.GK.map((k, i) => Math.round(f(d?.g?.[i] ?? d?.[k], -10, 15, 3))), tax: Math.round(f(d?.tax, -2, 2) * 2) / 2, fund: Math.round(f(d?.fund, 0, 100, 50) / 10) * 10, fc: d?.fc === "opt" || d?.fc === 1 ? 1 : 0 }; };
function budInit(R) {
  const reg = BG.RN.map((n, k) => ({ n, pop: k === 5 ? 0.42 : 0.08 + 0.05 * R(), young: 0.26 + 0.08 * R(), old: 0.06 + 0.05 * R(), area: k === 5 ? 0.02 : 0.1 + 0.15 * R() }));
  const ps = sumA(reg.map((q) => q.pop)), as = sumA(reg.map((q) => q.area)); reg.forEach((q) => { q.pop /= ps; q.area /= as; });
  return { d: 50, f: 1.5, sp: BG.SP.slice(), tau: 22, P: 100, inf: [6, 6], reg };
}
const budG = (P, infL, tau) => 0.03 + 0.008 * (P - 100) / 25 + 0.003 * (infL - 6) - 0.0015 * (tau - 22);
function budStep(w, D, t, R) {
  const d = D[0], z = R.g(), P = clamp(t === 0 ? 112 + 8 * z : t === 1 ? 70 + 7 * z : 100 + 0.5 * (w.P - 100) + 20 * z, 45, 170), tau = clamp(w.tau + d.tax, 15, 30);
  const g = budG(P, w.inf[w.inf.length - 2] ?? 6, tau), sp = w.sp.map((v, i) => v * (1 + d.g[i] / 100) / (1 + g)), S0 = sumA(w.sp), S = sumA(sp);
  const F = d.fc ? 120 : 90, CR = 5 * P / 100, ex = CR - 5 * F / 100, dep = ex > 0 ? d.fund / 100 * ex : 0, wd = ex < 0 ? Math.min(w.f, -ex) : 0;
  const r = 0.025 + 0.001 * Math.max(0, w.d - 60), pb = tau + CR - dep + wd - S, intr = w.d * r / (1 + g), debt = Math.max(0, w.d * (1 + r) / (1 + g) - pb), fund = Math.max(0, w.f * 1.03 / (1 + g) + dep - wd);
  const bal = pb - intr, sbal = tau + 5 - S - intr, spg = S * (1 + g) / S0 - 1, plan = tau + 5 * F / 100 - S - intr;
  const V = [sbal < -2, debt > 60, spg > g + 1e-9], soc = 60 + 4 * (sp[0] - 5) + 4 * (sp[1] - 3.5), pov = clamp(20 - 1.5 * (sp[2] - 7) - 50 * (g - 0.03), 3, 40);
  const msg = [];
  if (d.fc && P < 100) msg.push(`Өөдрөг таамаг (120) ба бодит үнэ ${nfi(P)}: төлөвлөсөн тэнцэл ${nf(plan, 1)} % → бодит ${nf(bal, 1)} %`);
  if (wd > 0.01) msg.push(`Тогтворжуулалтын сангаас ${nf(wd, 1)} % ДНБ гаргав`);
  if (V[0]) msg.push(`Дүрэм зөрчив (жишээ): бүтцийн тэнцэл ${nf(sbal, 1)} % < −2 %`);
  return { world: Object.assign({}, w, { d: debt, f: fund, sp, tau, P, inf: [...w.inf, sp[3]] }),
    out: [{ P, g, tau, S, CR, dep, wd, pb, bal, sbal, plan, debt, fund, r, spg, viol: V.filter(Boolean).length, v1: +V[0], v2: +V[1], v3: +V[2], soc, pov }], msg };
}
// 10 жилийн төсөөлөл: зарлага ДНБ-ий % тогтмол, татвар тогтмол, үнэ = P (жишээ хувилбар), сангийн дүрэм (суурь үнэ 100)
function budProj(w, s, P, n = 10) {
  let d = w.d, f = w.f; const inf = w.inf.slice(), out = [d], S = sumA(w.sp);
  for (let k = 0; k < n; k++) { const g = budG(P, inf[inf.length - 2] ?? 6, w.tau), r = 0.025 + 0.001 * Math.max(0, d - 60), CR = 5 * P / 100, ex = CR - 5, dep = ex > 0 ? s / 100 * ex : 0, wd = ex < 0 ? Math.min(f, -ex) : 0;
    const pb = w.tau + CR - dep + wd - S; d = Math.max(0, d * (1 + r) / (1 + g) - pb); f = Math.max(0, f * 1.03 / (1 + g) + dep - wd); inf.push(w.sp[3]); out.push(d); }
  return out;
}

M.budget = (X, K, B) => {
  const G = BIZ.game({ rounds: BG.N, teams: ["Та"], init: budInit, fix: budFix, ai: () => ({}), step: budStep });
  const dec = () => budFix({ g: BG.GK.map((k) => X.p[k]), tax: X.p.tax, fund: X.p.fund, fc: X.p.fc });
  // 3D: төсвийн бялуу (60 зүсэм), бүсийн газрын зураг (нэг хүнд ногдох зарлага), ард нь самбар
  K.put(K.plate(15, 4.4, "#d5dce6"), 0, -0.12, 1.6);
  const PI = K.inst(K.boxGeo(), 60, { r: 0.45 }), PX = -3.6, PZ = 1.7, PR = 1.7;
  const MP = B.map({ cells: BG.RN.map((n, k) => ({ id: k, at: [2.0 + (k % 3) * 1.55, 0.95 + Math.floor(k / 3) * 1.45], w: 1.45, d: 1.35, c: "#e2e8f0", h: 0.1 })) });
  const RLB = BG.RN.map((n, k) => K.label(n, [2.0 + (k % 3) * 1.55, 0.8, 0.95 + Math.floor(k / 3) * 1.45], { wide: true })); // утсанд нуугдана (давхцал)
  const DB = B.dash({ w: 14, h: 5.9, at: [0, 0, -2.9], y: 0.8, cols: 3, rows: 2, title: "Төсвийн хүрээ ба өрийн замнал (жишээ тоо)" });
  const T = [DB.tile(0, 0, 2, 1, null, "Өр, ДНБ-ий % — түүх ба 10 жилийн төсөөлөл (үнэ 70 / 100 / 130)"), DB.tile(2, 0, 1, 1, null, "Гол үзүүлэлт"), DB.tile(0, 1, 1, 1, null, "Зарлагын бүтэц, ДНБ-ий %"),
    DB.tile(1, 1, 1, 1, null, "Төсвийн дүрэм (жишээ)"), DB.tile(2, 1, 1, 1, null, "Нийгмийн үр дүн")];
  const kpiOf = () => (X.p.ch === "struct" ? "struct" : "debt");
  const hist = () => G.hist.map((h) => h.out[0]);
  const cyc = () => { const H = hist(); if (H.length < 2) return null; const a = H.map((o) => o.spg), b = H.map((o) => o.P - 100); const c = st.corr(a, b); return Number.isFinite(c) ? c : null; };
  function preview() { const w = G.world, d = dec(), tau = clamp(w.tau + d.tax, 15, 30), g0 = budG(100, w.inf[w.inf.length - 2] ?? 6, tau), sp = w.sp.map((v, i) => v * (1 + d.g[i] / 100) / (1 + g0)), S = sumA(sp),
    F = d.fc ? 120 : 90, intr = w.d * (0.025 + 0.001 * Math.max(0, w.d - 60)) / (1 + g0); return { S, plan: tau + 5 * F / 100 - S - intr, sbal: tau + 5 - S - intr, tau, F, spg: S * (1 + g0) / sumA(w.sp) - 1, g0 }; }
  function draw(now) {
    const w = G.world, H = hist(), o = H[H.length - 1], t = G.t, d = dec(), scn = [70, 100, 130].map((P) => budProj(w, d.fund, P)), past = [50, ...H.map((q) => q.debt)];
    T[0].set((c, x, y, wd, h) => B.draw.lines(c, x, y, wd, h, [{ n: "Түүх", pts: past.map((v, i) => [i, v]), c: "#0f172a", w: 4.5, dots: true },
      ...scn.map((p, k) => ({ n: ["Үнэ 70", "Үнэ 100", "Үнэ 130"][k], pts: p.map((v, i) => [t + i, v]), c: [RED, BLU, GRN][k], dash: true }))],
      { s: 15, xl: "Он (0 = эхлэл)", yl: "Өр, %", lines: [{ y: 60, n: "60 % (жишээ)", c: ORG }], yr: [0, Math.max(80, ...scn.flat(), ...past) * 1.05] }));
    const cy = cyc();
    T[1].set((c, x, y, wd, h) => kvTile(c, x, y, wd, h, [["Он", `${t} / ${BG.N}`], ["Нийт тэнцэл", o ? sgn(o.bal, 1) + " %" : "—", o && o.bal < -3 ? RED : null], ["Бүтцийн тэнцэл", o ? sgn(o.sbal, 1) + " %" : "—", o && o.sbal < -2 ? RED : null],
      ["Өр / ДНБ", nf(w.d, 1) + " %", w.d > 60 ? RED : null], ["Тогтворжуулалтын сан", nf(w.f, 1) + " %"], ["Түүхий эдийн үнэ", o ? nfi(o.P) : "—"], ["r / g", o ? `${pct(o.r, 1)} / ${pct(o.g, 1)}` : "—"]], 14));
    T[2].set((c, x, y, wd, h) => B.draw.tablex(c, x, y, wd, h, { cols: ["Чиг үүрэг", "%", "Өсөлт"], rows: BG.CN.map((n, i) => [n, nf(w.sp[i], 2), sgn(d.g[i], 0) + " %"]),
      hl: (r) => BG.CC[r] + "33" }, { cw: [1.8, 0.7, 0.8], s: 14 }));
    const pv = preview(), V = o ? [o.v1, o.v2, o.v3] : [0, 0, 0];
    T[3].set((c, x, y, wd, h) => { const L = [["Бүтцийн тэнцэл ≥ −2 %", V[0]], ["Өр ≤ 60 %", V[1]], ["Зарлагын өсөлт ≤ ДНБ-ий", V[2]]], rh = (h - 30) / 3;
      L.forEach(([n, v], i) => { c.fillStyle = !o ? "#cbd5e1" : v ? RED : GRN; c.beginPath(); c.arc(x + 14, y + rh * (i + 0.5), 10, 0, 2 * Math.PI); c.fill();
        KIT.tx(c, n, x + 32, y + rh * (i + 0.5), { s: 15, w: 700, c: "#334155", max: wd - 40 }); });
      KIT.tx(c, `Зөрчил: ${H.reduce((s, q) => s + q.viol, 0)} · жишээ тоо, хуулийн заалт биш`, x + 2, y + h - 12, { s: 13, c: "#64748b", max: wd - 4 }); });
    T[4].set((c, x, y, wd, h) => kvTile(c, x, y, wd, h, [["Нийгмийн индекс", o ? nf(o.soc, 1) : "60.0"], ["Ядуурал", o ? nf(o.pov, 1) + " %" : "20.0 %"],
      ["Мөчлөг дагалт (corr)", cy == null ? "—" : nf(cy, 2), cy != null && cy > 0.3 ? RED : null], ["Төлөвлөсөн тэнцэл (дараа)", t < BG.N ? sgn(pv.plan, 1) + " %" : "—"]], 14));
    // бялуу
    const sh = w.sp.map((v) => v / sumA(w.sp)); let acc = 0, ci = 0; for (let i = 0; i < 60; i++) { const a = (i + 0.5) / 60; while (ci < 5 && a > acc + sh[ci]) { acc += sh[ci]; ci++; }
      const th = a * 2 * Math.PI; PI.set(i, PX + PR / 2 * Math.cos(th), 0, PZ - PR / 2 * Math.sin(th), PR, 0.18 + 0.05 * w.sp[ci], PR * 0.106, th); PI.color(i, BG.CC[ci]); }
    // бүс: нэг хүнд ногдох зарлага (боловсрол ∝ залуу, нийгмийн ∝ ахмад, дэд бүтэц ∝ талбай, бусад ∝ хүн ам)
    const pc = w.reg.map((q, k) => { const yw = q.young * q.pop / sumA(w.reg.map((z) => z.young * z.pop)), ow = q.old * q.pop / sumA(w.reg.map((z) => z.old * z.pop));
      return (w.sp[0] * yw + w.sp[2] * ow + w.sp[3] * (0.5 * q.area + 0.5 * q.pop) + (w.sp[1] + w.sp[4] + w.sp[5]) * q.pop) / q.pop / sumA(w.sp); });
    const pm = Math.max(...pc), pn = Math.min(...pc); pc.forEach((v, k) => { MP.set(k, { h: 0.1 + 0.9 * v / pm, c: acol((v - pn) / Math.max(1e-9, pm - pn)) }); RLB[k].at([2.0 + (k % 3) * 1.55, 0.25 + 0.9 * v / pm, 0.95 + Math.floor(k / 3) * 1.45]); });
    chart(scn, past); if (now) rows(); DB.dirty(); ui(); X.result(G.done ? verdict() : null);
  }
  function chart(scn, past) { const t = G.t;
    if (kpiOf() === "struct") { X.bars(BG.CN.map((n, i) => [n, +G.world.sp[i].toFixed(2), BG.CC[i]])); return; }
    X.bars(null); X.chartCfg({ x: "Он (0 = эхлэл)", y: "Өр, ДНБ-ий % (жишээ)", type: "both", series: [{ n: "Түүх", c: "#0f172a" }, { n: "Үнэ 70", c: RED }, { n: "Үнэ 100", c: BLU }, { n: "Үнэ 130", c: GRN }],
      xr: [0, t + 10], lines: [{ y: 60, n: "60 % (жишээ)", c: ORG }] });
    X.plotSet(0, past.map((v, i) => [i, +v.toFixed(2)])); scn.forEach((p, k) => X.plotSet(k + 1, p.map((v, i) => [t + i, +v.toFixed(2)]))); }
  const rowOf = (i) => { const o = G.hist[i].out[0], d = G.hist[i].dec[0]; return [i + 1, d.fc ? "өөдрөг" : "консерв.", +o.S.toFixed(2), +o.tau.toFixed(1), Math.round(o.P), +o.bal.toFixed(2), +o.sbal.toFixed(2), +o.debt.toFixed(1), +o.fund.toFixed(2), o.viol]; };
  function rows() { X.clearRows(); for (let i = 0; i < G.t; i++) X.row(rowOf(i)); }
  function ui() { const p = preview(), d = dec(); K.ui(G.done ? `<p style="margin:0">3 жил дууслаа — «Шинэ тоглоом» дарж дахин эхэлнэ. Бүх тоо ${FAKE}, дүрмийн тоо нь жишээ.</p>`
    : `<p style="margin:0"><b>${G.t + 1}-р жилийн төсвийн төсөл:</b> зарлага ${nf(p.S, 2)} %, татвар ${nf(p.tau, 1)} %, түүхий эдийн орлого таамгийн үнээр (${p.F}) ${nf(5 * p.F / 100, 2)} % → `
      + `<b>төлөвлөсөн тэнцэл ${sgn(p.plan, 1)} %</b>, бүтцийн (үнэ 100) ${sgn(p.sbal, 1)} %; зарлагын бодит өсөлт ${sgn(p.spg * 100, 1)} % (ДНБ ~${pct(p.g0, 1)}). `
      + `Илүүдлийн ${d.fund} %-ийг санд. Тоо бүхэлдээ ${FAKE} (жишээ).</p>`); }
  function verdict() {
    const H = hist(), last = H[H.length - 1], vio = H.reduce((s, q) => s + q.viol, 0), dr = H.map((q, i) => [i, q.P]).sort((a, b) => a[1] - b[1])[0], ho = G.hist[dr[0]], od = ho.dec[0].fc, cy = cyc();
    const p100 = budProj(G.world, ho.dec[0].fund, 100), rg = last.r < last.g;
    return `<b>3 жил дууслаа:</b> өр ${nf(50, 0)} → ${nf(last.debt, 1)} % ДНБ, сан ${nf(last.fund, 1)} %, дүрмийн зөрчил ${vio} (жишээ дүрэм). Сүүлийн жилийн тэнцэл ${sgn(last.bal, 1)} %, бүтцийн ${sgn(last.sbal, 1)} %.<br>`
      + `Нийгмийн индекс ${nf(last.soc, 1)}, ядуурал ${nf(last.pov, 1)} %, мөчлөг дагалт ${cy == null ? "—" : nf(cy, 2)}${cy != null && cy > 0.3 ? " (өсөлтийн үед зарлага нэмсэн — мөчлөг дагасан)" : ""}.<br>`
      + `<b>Яагаад:</b> ${dr[0] + 1}-р жилд үнэ ${nfi(dr[1])} болж унасан; ${od ? `өөдрөг таамаг (120) дээр төлөвлөсөн тул орлого ${nf(5 * (120 - dr[1]) / 100, 1)} % ДНБ-ээр дутаж, тэнцэл ${sgn(ho.out[0].plan, 1)} % → ${sgn(ho.out[0].bal, 1)} % болсон`
        : `консерватив таамаг (90) нь уналтын нөлөөг багасгаж, тэнцэл ${sgn(ho.out[0].plan, 1)} % → ${sgn(ho.out[0].bal, 1)} %`}.<br>`
      + `10 жилийн суурь (үнэ 100) төсөөллөөр өр ${nf(p100[10], 1)} %${rg ? `; r (${pct(last.r, 1)}) < g (${pct(last.g, 1)}) тул анхдагч тэнцэл бага зэрэг сөрөг байсан ч өр/ДНБ буурч болно — алдаа биш` : ""}.`;
  }
  return {
    title: "Төсвийн хүрээ: 3 жил, өрийн динамик, тогтворжуулалтын сан",
    goal: "Зохиомол улсын 3 жилийн төсвийг жил бүр батална: 6 чиг үүргийн зарлага, татвар, тогтворжуулалтын сан, түүхий эдийн үнийн таамаг. "
      + "Төсвийн дүрэм (<b>жишээ</b>: бүтцийн алдагдал ≤ 2 %, өр ≤ 60 %) ба 10 жилийн өрийн замналыг үнийн 3 хувилбараар шалгана.",
    kit: ["Төсвийн 3D бялуу (6 чиг үүрэг)", "Бүсийн зураг: нэг хүнд ногдох зарлага", "Өрийн замналын самбар (3 үнийн хувилбар)", "Төсвийн дүрмийн гэрэл"],
    theory: "<p><b>Анхдагч тэнцэл</b> = орлого − хүүгээс бусад зарлага. <b>Өрийн динамик:</b> d<sub>t+1</sub> = d<sub>t</sub>·(1 + r)/(1 + g) − анхдагч тэнцэл (ДНБ-ий %). "
      + "r &lt; g бол тэнцэл 0 байхад ч өр/ДНБ буурна.</p><p><b>Бүтцийн тэнцэл:</b> түүхий эдийн үнийг урт хугацааны дунджаар (100) тооцсон тэнцэл — мөчлөгийн нөлөөг хасна. "
      + "<b>Тогтворжуулалтын сан:</b> таамгаас илүү орлогын s %-ийг хуримтлуулж, дутагдлыг нөхнө. <b>Мөчлөг дагалт:</b> зарлагын өсөлт ба орлогын шокийн корреляц &gt; 0.</p>"
      + "<p>Дэд бүтцийн зарлага өсөлтөд 2 жилийн дараа нөлөөлнө; татвар өсгөх нь өсөлтийг бууруулна. Бүх тоо, дүрэм — <b>сургалтын жишээ</b>.</p>",
    steps: ["Чиг үүрэг бүрийн зарлагын бодит өсөлтийг тохируулна (самбарт төлөвлөсөн тэнцэл харагдана).", "Түүхий эдийн үнийн таамгийг (өөдрөг / консерватив) ба сангийн хувийг сонгоно.",
      "«Жилийг батлах» дарж бодит үнэ, тэнцэл, өрийг уншина.", "Өрийн 10 жилийн төсөөллийг үнийн 3 хувилбараар харьцуулна.", "3 жилийг дуусгаж дүрмийн зөрчил, мөчлөг дагалтын дүгнэлтийг уншина."],
    params: [...BG.GK.map((k, i) => ({ k, n: `${BG.CN[i]}: бодит өсөлт`, u: "%", min: -10, max: 15, step: 1, v: 3 })), { k: "tax", n: "Татварын хувийн өөрчлөлт", u: "пп", min: -2, max: 2, step: 0.5, v: 0 },
      { k: "fund", n: "Илүүдлээс санд", u: "%", min: 0, max: 100, step: 10, v: 50 }, { k: "fc", n: "Түүхий эдийн үнийн таамаг", opts: [["opt", "Өөдрөг (120)"], ["cons", "Консерватив (90)"]], v: "opt" },
      { k: "ch", n: "График", opts: [["debt", "Өр/ДНБ: 3 үнийн хувилбар"], ["struct", "Зарлагын бүтэц"]], v: "debt" }],
    actions: [{ k: "go", n: "Жилийг батлах", icon: "play", pri: true }, { k: "undo", n: "Буцаах", icon: "back" }, { k: "new", n: "Шинэ тоглоом", icon: "shuffle" }],
    chart: { x: "Он (0 = эхлэл)", y: "Өр, ДНБ-ий % (жишээ)", type: "both", series: [{ n: "Түүх", c: "#0f172a" }, { n: "Үнэ 70", c: RED }, { n: "Үнэ 100", c: BLU }, { n: "Үнэ 130", c: GRN }], xr: [0, 10] },
    cols: ["Он", "Таамаг", "Зарлага, %", "Татвар, %", "Үнэ", "Тэнцэл, %", "Бүтцийн, %", "Өр, %", "Сан, %", "Зөрчил"],
    view: B.stage(15.6, 6.4, { h: 6.8 }),
    reset() { G.reset(seed0()); draw(true); },
    onParam(k) { if (k === "ch") X.step(3); else if (k === "fc" || k === "fund") X.step(1); else X.step(0); draw(false); },
    onAction(k) {
      if (k === "go") { if (G.done) { X.note("3 жил дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(dec())[0]; X.row(rowOf(G.t - 1)); X.step(2); if (G.done) X.step(4); draw(false);
        X.note(`${G.t}-р жил: үнэ ${nfi(o.P)}, тэнцэл ${sgn(o.bal, 1)} %, өр ${nf(o.debt, 1)} %${o.viol ? `, зөрчил ${o.viol}` : ""}`, o.viol > 0); }
      else if (k === "undo") { if (!G.undo()) { X.note("Буцаах жил алга"); return; } draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    read() { const o = hist()[G.t - 1], w = G.world, cy = cyc(); return [["Он", `${G.t} / ${BG.N}`], ["Нийт тэнцэл", o ? sgn(o.bal, 1) : "—", "% ДНБ"], ["Өр / ДНБ", nf(w.d, 1), "%"],
      ["Тогтворжуулалтын сан", nf(w.f, 1), "% ДНБ"], ["Дүрмийн зөрчил (жишээ)", nfi(hist().reduce((s, q) => s + q.viol, 0))], ["Нийгмийн индекс", o ? nf(o.soc, 1) : "60.0"], ["Мөчлөг дагалт", cy == null ? "—" : nf(cy, 2)]]; },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else draw(false); },
  };
};
M.budget.model = { BG, fix: budFix, init: budInit, step: budStep, proj: budProj, growth: budG };

/* ======================= data — бүртгэл холбох, нийлмэл индекс [Ш] =======================
   Бүртгэл A (400) ба B (300): B-ийн 220 нь A-ийн хүн (алдаатай), 80 нь шинэ (30 нь A-ийн хэн нэгэнтэй ижил овог, дүүрэгтэй — «ах дүү», худал таарлын эх үүсвэр).
   Нэр нь үеийн хослолоор ҮҮСГЭСЭН (бодит хүн биш); талбар: овог, нэр, төрсөн огноо, дүүрэг, утасны сүүлийн 4 орон. B-ийн алдаа: нэрийн үсгийн алдаа, овог нэр солигдсон,
   хоосон огноо/утас, огнооны алдаа, нүүсэн (хуучирсан) дүүрэг. Харьцуулагч: яг таарах / засварын зай (1 − Левенштейн/урт) / Жаро–Винклер (p = 0.1, ≤ 4 тэмдэгт).
   Оноо = Σ w·s / Σ w (хоосон талбар оролцохгүй); оноо ≥ босго → таарал; [босго − 0.1, босго) → гараар хянах. 120 000 хосын төстэй байдлыг харьцуулагч
   бүрээр НЭГ удаа тооцоод кэшлэнэ. Блок: дүүрэг (нүүсэн хүн алдагдана) / төрсөн он (хоосон, алдаатай он алдагдана).
   Нийлмэл индекс: 6 дүүрэг × 5 үзүүлэлт (5-р нь B бүртгэлийн бүрэн байдал), min-max эсвэл z, жинлэсэн дундаж; жингийн мэдрэмж = тэнцүү жинтэй эрэмбээс зөрсөн байр. */
const RL = { NA: 400, NB: 300, OV: 220, SIB: 30, Y0: 2026,
  S1: ["Ал", "Бал", "Гэр", "Дал", "Жар", "Зол", "Ил", "Лув", "Мөр", "Нар", "Өл", "Сар", "Тэл", "Хул", "Цог", "Чин", "Шар", "Эл", "Ян", "Буй"],
  S2: ["ба", "дар", "гэл", "жав", "зан", "лаг", "мөр", "нан", "рэл", "сүр", "тан", "хүү", "цэл", "чир", "шин", "эн", "ням", "одо"],
  F: ["Нэр", "Төрсөн огноо", "Дүүрэг", "Утас (сүүлийн 4)"], IN: [["Үйлчилгээний хамралт", 1], ["Цахим хэрэглээ", 1], ["Хүлээлт, мин", -1], ["Сэтгэл ханамж", 1], ["Бүртгэлийн бүрэн байдал", 1]] };
/* Левенштейн ба Жаро–Винклер — тэмдэгтийн кодын массив (Uint16Array) дээр, дахин ашиглах буфертэй: 120 000 хос × 4 талбарт
   санах ой хуваарилахгүй, charCodeAt/fill дуудахгүй (JW-ийн «таарсан» тугийг тоолуурын тамгаар цэвэрлэнэ). */
const LV = [new Int32Array(64), new Int32Array(64)], JA = new Int32Array(64), JB = new Int32Array(64), TA = new Uint16Array(64), TB = new Uint16Array(64);
let JS = 0;
function levK(CA, ia, n0, CB, ib, m0) { const n = n0 < 63 ? n0 : 63, m = m0 < 63 ? m0 : 63; if (!n) return m; if (!m) return n; let p = LV[0], q = LV[1]; for (let j = 0; j <= m; j++) p[j] = j;
  for (let i = 1; i <= n; i++) { q[0] = i; const ca = CA[ia + i - 1]; for (let j = 1; j <= m; j++) { const v = p[j - 1] + (ca === CB[ib + j - 1] ? 0 : 1), u = p[j] + 1, w = q[j - 1] + 1; q[j] = v < u ? (v < w ? v : w) : (u < w ? u : w); }
    const t = p; p = q; q = t; } return p[m]; }
function jwK(CA, ia, n0, CB, ib, m0) {
  if (n0 === m0) { let i = 0; while (i < n0 && CA[ia + i] === CB[ib + i]) i++; if (i === n0) return 1; }
  const n = n0 < 64 ? n0 : 64, m = m0 < 64 ? m0 : 64; if (!n || !m) return 0; const r = Math.max(0, Math.floor(Math.max(n, m) / 2) - 1);
  if (++JS > 1e9) { JA.fill(0); JB.fill(0); JS = 1; } const s = JS; let c = 0;
  for (let i = 0; i < n; i++) { const ca = CA[ia + i], hi = m < i + r + 1 ? m : i + r + 1; for (let j = i - r > 0 ? i - r : 0; j < hi; j++) if (JB[j] !== s && ca === CB[ib + j]) { JA[i] = JB[j] = s; c++; break; } }
  if (!c) return 0; let t = 0, k = 0; for (let i = 0; i < n; i++) if (JA[i] === s) { while (JB[k] !== s) k++; if (CA[ia + i] !== CB[ib + k]) t++; k++; }
  const J = (c / n + c / m + (c - t / 2) / c) / 3; let l = 0; while (l < 4 && l < n && l < m && CA[ia + l] === CB[ib + l]) l++; return J + l * 0.1 * (1 - J);
}
const enc1 = (s, T) => { const n = Math.min(s.length, 64); for (let i = 0; i < n; i++) T[i] = s.charCodeAt(i); return n; };
function lev(a, b) { return levK(TA, 0, enc1(a, TA), TB, 0, enc1(b, TB)); }
function jw(a, b) { return a === b ? 1 : jwK(TA, 0, enc1(a, TA), TB, 0, enc1(b, TB)); }
/* Бит-зэрэгцээ хувилбар (≤ 31 тэмдэгт): B мөрийн тэмдэгт бүрийн байрлалын маск MB-ээс JW-ийн цонхонд хамгийн бага чөлөөт байрыг нэг алхамд,
   Левенштейныг Майерсын бит-зэрэгцээ аргаар — үр дүн нь дээрх ерөнхий хувилбартай яг ижил. */
function jwM(CA, ia, n, CB, ib, m, MB, mo) {
  const r = Math.max(0, ((n > m ? n : m) >> 1) - 1); let used = 0, mA = 0, c = 0;
  for (let i = 0; i < n; i++) { const lo = i - r > 0 ? i - r : 0, hi = i + r + 1 < m ? i + r + 1 : m; if (lo >= hi) continue;
    const cand = MB[mo + CA[ia + i]] & ~used & (((1 << hi) - 1) ^ ((1 << lo) - 1)); if (cand) { used |= cand & -cand; mA |= 1 << i; c++; } }
  if (!c) return 0; let t = 0, k = 0; // байр солилт: A-ийн таарсан тэмдэгтүүд (дарааллаар) ↔ B-ийн таарсан байрлалууд (өсөхөөр)
  for (let j = 0; j < m; j++) if (used & (1 << j)) { while (!(mA & (1 << k))) k++; if (CB[ib + j] !== CA[ia + k]) t++; k++; }
  const J = (c / n + c / m + (c - t / 2) / c) / 3; let l = 0; while (l < 4 && l < n && l < m && CA[ia + l] === CB[ib + l]) l++; return J + l * 0.1 * (1 - J);
}
function levM(CA, ia, n, MB, mo, m) {
  let Pv = -1, Mv = 0, sc = m; const hb = 1 << (m - 1);
  for (let i = 0; i < n; i++) { const Eq = MB[mo + CA[ia + i]], Xv = Eq | Mv, Xh = ((((Eq & Pv) + Pv) | 0) ^ Pv) | Eq; let Ph = Mv | ~(Xh | Pv), Mh = Pv & Xh;
    if (Ph & hb) sc++; else if (Mh & hb) sc--; Ph = (Ph << 1) | 1; Mh <<= 1; Pv = Mh | ~(Xv | Ph); Mv = Ph & Xv; }
  return sc;
}
/* бүртгэлийн [овог, нэр, огноо, утас] талбаруудыг нэг массивт тэмдэгтийн дугаараар (цагаан толгойг A ∪ B-ээс): o — эхлэл, l — урт (−1 = хоосон);
   MB[(b·4 + f)·n + тэмдэгт] — B мөрөнд тухайн тэмдэгт байгаа байрлалуудын маск */
const RLF = ["sur", "giv", "bd", "ph"];
function rlEnc(L) {
  const al = new Map(), ix = (c) => { let v = al.get(c); if (v === undefined) al.set(c, (v = al.size)); return v; };
  const one = (R2) => { const n = R2.length, o = new Int32Array(4 * n), l = new Int32Array(4 * n); let tot = 0; for (const p of R2) for (const f of RLF) tot += p[f] == null ? 0 : p[f].length;
    const C = new Uint16Array(tot); let at = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const s = R2[i][RLF[j]], q = i * 4 + j; o[q] = at; if (s == null) { l[q] = -1; continue; } l[q] = s.length; for (let c = 0; c < s.length; c++) C[at++] = ix(s.charCodeAt(c)); }
    return { C, o, l }; };
  const A = one(L.A), B = one(L.B), n = al.size, MB = new Int32Array(B.l.length * n);
  for (let q = 0; q < B.l.length; q++) { const m = B.l[q]; if (m > 31) continue; for (let j = 0; j < m; j++) MB[q * n + B.C[B.o[q] + j]] |= 1 << j; }
  return { A, B, MB, n };
}
/* B-ийн b-р бүртгэлийн f талбарыг A-ийн бүх бүртгэлтэй харьцуулж out[a]-д (Float64 — S0 = (овог + нэр)/2-ыг өмнөх шигээ double-оор нэмнэ);
   kind: 0 — яг таарах, 1 — засварын зай, 2 — Жаро–Винклер; NaN = хоосон. B талын утгыг мөр бүрт нэг удаа уншина. */
function simRow(E, f, b, kind, out) {
  const A = E.A, B = E.B, qb = b * 4 + f, m = B.l[qb], nA = out.length; if (m < 0) { out.fill(NaN); return; }
  const CA = A.C, CB = B.C, AO = A.o, AL = A.l, ib = B.o[qb], MB = E.MB, mo = qb * E.n, fast = m > 0 && m <= 31, den = m > 1 ? m : 1;
  for (let a = 0; a < nA; a++) { const pa = a * 4 + f, n = AL[pa]; if (n < 0) { out[a] = NaN; continue; } const ia = AO[pa];
    if (kind === 0) { let k = 0; if (n === m) while (k < n && CA[ia + k] === CB[ib + k]) k++; out[a] = n === m && k === n ? 1 : 0; }
    else if (!fast || !n || n > 31) out[a] = kind === 1 ? 1 - levK(CA, ia, n, CB, ib, m) / Math.max(n, m, 1) : jwK(CA, ia, n, CB, ib, m);
    else if (kind === 1) out[a] = 1 - levM(CA, ia, n, MB, mo, m) / (n > den ? n : den);
    else { let k = 0; if (n === m) while (k < n && CA[ia + k] === CB[ib + k]) k++; out[a] = n === m && k === n ? 1 : jwM(CA, ia, n, CB, ib, m, MB, mo); } }
}
function rlData(seed) {
  const R = rx(hash(seed, "rl")), Re = R.fork("err"), nm = () => R.pick(RL.S1) + R.pick(RL.S2) + (R() < 0.4 ? R.pick(RL.S2) : ""), pad2 = (v) => String(v).padStart(2, "0");
  const person = () => ({ sur: nm(), giv: nm(), y: R.int(1950, 2005), m: R.int(1, 12), d: R.int(1, 28), dist: R.int(0, 5), ph: String(R.int(0, 9999)).padStart(4, "0"), upd: R.int(2014, 2025) });
  const A = Array.from({ length: RL.NA }, person), B = [], truth = [];
  const typo = (s) => { const i = Re.int(0, s.length - 1), k = Re.int(0, 3), ch = "аэиоуөүнлрс"[Re.int(0, 10)];
    return k === 0 ? s.slice(0, i) + ch + s.slice(i + 1) : k === 1 && s.length > 3 ? s.slice(0, i) + s.slice(i + 1) : k === 2 ? s.slice(0, i) + ch + s.slice(i) : i < s.length - 1 ? s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2) : s + ch; };
  const ov = Re.shuffle([...Array(RL.NA).keys()]).slice(0, RL.OV);
  for (const ai of ov) { const p = Object.assign({}, A[ai]); const e = [];
    if (Re() < 0.25) { p.giv = typo(p.giv); e.push("нэр"); } if (Re() < 0.15) { p.sur = typo(p.sur); e.push("овог"); } if (Re() < 0.06) { [p.sur, p.giv] = [p.giv, p.sur]; e.push("солигдсон"); }
    if (Re() < 0.08) { p.y = null; e.push("огноо хоосон"); } else if (Re() < 0.07) { p.d = clamp(p.d + (Re() < 0.5 ? -1 : 1) * Re.int(1, 9), 1, 28); e.push("огноо"); }
    if (Re() < 0.18) { p.dist = (p.dist + Re.int(1, 5)) % 6; e.push("нүүсэн"); } if (Re() < 0.12) { p.ph = null; e.push("утас хоосон"); } else if (Re() < 0.08) { p.ph = String(Re.int(0, 9999)).padStart(4, "0"); e.push("утас"); }
    p.upd = clamp(p.upd + Re.int(0, 4), 2014, 2025); p.err = e; B.push(p); truth.push(ai); }
  for (let k = 0; k < RL.NB - RL.OV; k++) { const p = person(); if (k < RL.SIB) { const s = A[Re.int(0, RL.NA - 1)]; p.sur = s.sur; p.dist = s.dist; p.y = clamp(s.y + Re.int(-6, 6), 1950, 2005); } p.err = []; B.push(p); truth.push(-1); }
  const ord = Re.shuffle([...Array(RL.NB).keys()]), B2 = ord.map((i) => B[i]), T2 = ord.map((i) => truth[i]);
  const bd = (p) => (p.y == null ? null : `${p.y}${pad2(p.m)}${pad2(p.d)}`); [...A, ...B2].forEach((p) => { p.bd = bd(p); });
  const D = AC.DN.map((n, k) => { const inB = B2.filter((p) => p.dist === k), fill = inB.length ? inB.reduce((s, p) => s + (p.bd != null) + (p.ph != null) + 2, 0) / (inB.length * 4) : 1;
    return { n, v: [60 + 35 * R(), 20 + 60 * R(), 10 + 50 * R(), 50 + 40 * R(), 100 * fill] }; });
  return { A, B: B2, truth: T2, D, nTrue: T2.filter((v) => v >= 0).length };
}
// харьцуулагч бүрийн [нэр, огноо, утас] төстэй байдал (Float32Array, NaN = хоосон); дүүрэг нь 0/1
function rlSims(L, cmp) {
  const nA = L.A.length, nB = L.B.length, N = nA * nB, S0 = new Float32Array(N), S1 = new Float32Array(N), S2 = new Float32Array(N), E = rlEnc(L), kd = cmp === "exact" ? 0 : cmp === "lev" ? 1 : 2;
  const R0 = new Float64Array(nA), R1 = new Float64Array(nA), R2 = new Float64Array(nA), R3 = new Float64Array(nA);
  for (let b = 0; b < nB; b++) { simRow(E, 0, b, kd, R0); simRow(E, 1, b, kd, R1); simRow(E, 2, b, kd, R2); simRow(E, 3, b, kd, R3); const kb = b * nA;
    for (let a = 0; a < nA; a++) { S0[kb + a] = (R0[a] + R1[a]) / 2; S1[kb + a] = R2[a]; S2[kb + a] = R3[a]; } }
  return [S0, S1, S2];
}
/* o: {blk, w: [4], thr}. Нэг гүйлтээр: тоолуур, P/R муруй, хил дээрх 4 таарал (хамгийн бага оноотой) ба гараар хянах 4 хос (хамгийн өндөр),
   3D шугамд таарлуудаас жигд LNK түүвэр — 60 000 хүртэлх мөрийг хадгалж эрэмбэлэхгүй. */
const LNK = 48;
function rlLink(L, S, o) {
  const nA = L.A.length, nB = L.B.length, w = o.w, ws = w[0] + w[1] + w[2] + w[3], w0 = w[0], w1 = w[1], w2 = w[2], w3 = w[3], thr = o.thr, S0 = S[0], S1 = S[1], S2 = S[2];
  const bk = o.blk === "dist" ? 1 : o.blk === "year" ? 2 : 0, dA = L.A.map((p) => p.dist), yA = L.A.map((p) => (p.y == null ? -1 : p.y)), curve = [];
  const thrs = [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95], tpC = new Array(10).fill(0), fpC = new Array(10).fill(0), acc = [], rv = [], ak = [];
  let nc = 0, tp = 0, fp = 0, rev = 0, mBlk = 0, mLow = 0;
  for (let b = 0; b < nB; b++) { const q = L.B[b], t = L.truth[b], qd = q.dist, qy = q.y == null ? -2 : q.y, kb = b * nA;
    for (let a = 0; a < nA; a++) {
      if (bk === 1 ? dA[a] !== qd : bk === 2 ? yA[a] !== qy : false) { if (t === a) mBlk++; continue; }
      nc++; const k = kb + a; let num = 0, den = 0, s = S0[k];
      if (s === s && w0 > 0) { num += w0 * s; den += w0; } s = S1[k]; if (s === s && w1 > 0) { num += w1 * s; den += w1; }
      if (w2 > 0) { num += w2 * (dA[a] === qd ? 1 : 0); den += w2; } s = S2[k]; if (s === s && w3 > 0) { num += w3 * s; den += w3; }
      const sc = ws > 0 && den > 0 ? num / den : 0, tr = t === a;
      for (let i = 0; i < 10 && sc >= thrs[i] - 1e-9; i++) { if (tr) tpC[i]++; else fpC[i]++; }
      if (sc >= thr - 1e-9) { if (tr) tp++; else fp++; ak.push(k);
        if (acc.length < 4 || sc < acc[3][0]) { let i = 0; while (i < acc.length && acc[i][0] <= sc) i++; acc.splice(i, 0, [sc, a, b, tr]); if (acc.length > 4) acc.pop(); } }
      else { if (tr) mLow++; if (sc >= thr - 0.1) { rev++;
        if (rv.length < 4 || sc > rv[3][0]) { let i = 0; while (i < rv.length && rv[i][0] >= sc) i++; rv.splice(i, 0, [sc, a, b, tr, 1]); if (rv.length > 4) rv.pop(); } } }
    } }
  const T = L.nTrue, out = { cmp: nc, tp, fp, rev, acc, rv, miss: { blk: mBlk, low: mLow } };
  out.fn = T - tp; out.prec = tp + fp ? tp / (tp + fp) : 0; out.rec = T ? tp / T : 0; out.f1 = out.prec + out.rec ? 2 * out.prec * out.rec / (out.prec + out.rec) : 0;
  const step = Math.max(1, ak.length / LNK); out.ln = [];
  for (let i = 0; i < LNK; i++) { const j = Math.floor(i * step); if (j >= ak.length) { out.ln.push(null); continue; } const k = ak[j], a = k % nA, b = (k - a) / nA; out.ln.push([a, b, L.truth[b] === a]); }
  thrs.forEach((h, i) => curve.push([h, tpC[i] + fpC[i] ? tpC[i] / (tpC[i] + fpC[i]) : 1, T ? tpC[i] / T : 0])); out.curve = curve; return out;
}
function rlIndex(D, norm, w) {
  const K = RL.IN.length, col = (j) => D.map((d) => d.v[j]), Z = D.map(() => new Array(K).fill(0));
  for (let j = 0; j < K; j++) { const v = col(j), sgn2 = RL.IN[j][1]; if (norm === "z") { const mu = st.mean(v), sd = st.sd(v) || 1; v.forEach((x, i) => { Z[i][j] = sgn2 * (x - mu) / sd; }); }
    else { const [lo, hi] = st.minmax(v), r = hi - lo || 1; v.forEach((x, i) => { Z[i][j] = sgn2 > 0 ? (x - lo) / r : (hi - x) / r; }); } }
  const ws = w.reduce((a, b) => a + b, 0), idx = Z.map((r) => (ws > 0 ? r.reduce((s, v, j) => s + v * w[j], 0) / ws : 0)), rank = (x) => { const o = x.map((_, i) => i).sort((a, b) => x[b] - x[a] || a - b), r = new Array(x.length); o.forEach((i, k) => { r[i] = k + 1; }); return r; };
  const r = rank(idx), eq = Z.map((q) => q.reduce((s, v) => s + v, 0) / K), r0 = rank(eq);
  return { Z, idx, rank: r, rank0: r0, moved: r.filter((v, i) => v !== r0[i]).length, shift: r.reduce((s, v, i) => s + Math.abs(v - r0[i]), 0) };
}

M.data = (X, K, B) => {
  const st0 = () => ({ seed: 1 }); let S = st0(), L = null, Lk = 0, SC = new Map(), E = null, Ek = "", anim = -1;
  const CM = { exact: "Яг таарах", lev: "Засварын зай", jw: "Жаро–Винклер" }, BK = { none: "Блокгүй", dist: "Дүүргээр", year: "Төрсөн оноор" };
  const O = () => { const p = X.p; return { blk: BK[p.blk] ? p.blk : "none", cmp: CM[p.cmp] ? p.cmp : "jw", w: ["wn", "wb", "wd", "wp"].map((k) => clamp(Math.round(fin(+p[k], 1)), 0, 5)),
    thr: clamp(Math.round(fin(+p.thr, 0.8) * 100) / 100, 0.5, 0.95), norm: p.norm === "z" ? "z" : "mm", iw: ["i1", "i2", "i3", "i4", "i5"].map((k) => clamp(Math.round(fin(+p[k], 1)), 0, 5)) }; };
  const data = () => { if (Lk !== S.seed || !L) { L = rlData(S.seed); Lk = S.seed; SC = new Map(); Ek = ""; } return L; };
  const calc = () => { data(); const o = O(), k = JSON.stringify([S.seed, o.blk, o.cmp, o.w, o.thr]); if (!SC.has(o.cmp)) SC.set(o.cmp, rlSims(L, o.cmp));
    if (k !== Ek) { E = rlLink(L, SC.get(o.cmp), o); Ek = k; } return E; };
  let Q = null, Qk = 0; // өгөгдлийн чанар нь зөвхөн seed-ээс хамаарна — нэг удаа тооцно
  const qual = () => { if (Q && Qk === L) return Q; const f = (R2) => R2.reduce((s, p) => s + (p.bd != null) + (p.ph != null) + 2, 0) / (R2.length * 4), tl = (R2) => R2.filter((p) => p.upd >= RL.Y0 - 3).length / R2.length;
    const pr = L.truth.map((a, b) => [a, b]).filter((q) => q[0] >= 0), cons = pr.filter(([a, b]) => L.A[a].dist === L.B[b].dist).length / (pr.length || 1); Qk = L; return (Q = { cA: f(L.A), cB: f(L.B), tA: tl(L.A), tB: tl(L.B), cons }); };
  // 3D: хоёр картын шүүгээ (A зүүн, B баруун), таарсан хосын шугам (ногоон — зөв, улаан — худал); ард нь самбар
  const CAB = (x) => { const g = K.group(K.mesh(K.boxGeo(), "#94a3b8")); g.children[0].scale.set(2.2, 2.0, 0.9); K.put(g, x, 0, 1.4); return g; }; CAB(-3.6); CAB(3.6);
  const DR = K.inst(K.boxGeo(), 48, { r: 0.4 }), NL = LNK; for (let s = 0; s < 2; s++) for (let i = 0; i < 24; i++) { const c = i % 4, r = Math.floor(i / 4), x = (s ? 3.6 : -3.6) - 0.81 + c * 0.54, y = 0.12 + r * 0.31;
    DR.set(s * 24 + i, x, y, 1.86, 0.48, 0.26, 0.04); DR.color(s * 24 + i, s ? "#fde68a" : "#bfdbfe"); }
  const LN = K.inst(K.rodGeo(), NL, { glow: true }); K.label("Бүртгэл A (400)", [-3.6, 2.3, 1.4]); K.label("Бүртгэл B (300)", [3.6, 2.3, 1.4]);
  const dpos = (s, i, n) => { const q = Math.min(23, Math.floor(i / n * 24)), c = q % 4, r = Math.floor(q / 4); return [(s ? 3.6 : -3.6) - 0.81 + c * 0.54, 0.25 + r * 0.31, 1.9]; };
  const DB = B.dash({ w: 14, h: 5.8, at: [0, 0, -2.9], y: 2.3, cols: 3, rows: 2, title: "Бүртгэл холбох ба нийлмэл индекс" });
  const T = [DB.tile(0, 0, 2, 1, null, "Хилийн хосууд (босгын ойр)"), DB.tile(2, 0, 1, 1, null, "Холболтын чанар"), DB.tile(0, 1, 1, 1, null, "Өгөгдлийн чанар"), DB.tile(1, 1, 2, 1, null, "Нийлмэл индекс (6 дүүрэг)")];
  let nShow = NL;
  // шугам: таарсан хосоос жигд түүвэр (rlLink-д бэлдсэн) — «Холбох» хөдөлгөөний үед зөвхөн үүнийг шинэчилнэ
  function lines(e) { for (let i = 0; i < NL; i++) { const z = e.ln[i];
    if (!z || i >= nShow) { LN.hide(i); continue; } LN.seg(i, dpos(0, z[0], L.A.length), dpos(1, z[1], L.B.length), 0.018); LN.color(i, z[2] ? GRN : RED); } }
  function draw() {
    const e = calc(), o = O(), q = qual(), I = rlIndex(L.D, o.norm, o.iw);
    const hr = [...e.acc, ...e.rv], nmA = (a) => `${L.A[a].sur} ${L.A[a].giv}`, nmB = (b) => `${L.B[b].sur} ${L.B[b].giv}`;
    T[0].set((c, x, y, w, h) => B.draw.tablex(c, x, y, w, h, { cols: ["Бүртгэл A", "Бүртгэл B", "Оноо", "Шийдвэр", "Үнэн"], rows: hr.map((z) => [nmA(z[1]), nmB(z[2]), nf(z[0], 3), z[4] ? "гараар" : "таарал", z[3] ? "нэг хүн" : "өөр"]),
      hl: (r, ci) => { const z = hr[r]; return ci === 4 ? (z[3] ? "#dcfce7" : "#fee2e2") : z[4] ? "#fef9c3" : null; } }, { cw: [1.6, 1.6, 0.7, 0.8, 0.8], s: 14 }));
    T[1].set((c, x, y, w, h) => kvTile(c, x, y, w, h, [["Precision", pct(e.prec, 1)], ["Recall", pct(e.rec, 1)], ["F1", nf(e.f1, 3)], ["Харьцуулсан хос", nfi(e.cmp)], ["Гараар хянах", nfi(e.rev)],
      ["Блокоор алдсан", nfi(e.miss.blk), e.miss.blk ? RED : null]], 14));
    T[2].set((c, x, y, w, h) => kvTile(c, x, y, w, h, [["Бүрэн байдал A / B", `${pct(q.cA, 0)} / ${pct(q.cB, 0)}`], ["Нийцэл (дүүрэг)", pct(q.cons, 0)], ["Цаг үе (≤ 3 жил) A / B", `${pct(q.tA, 0)} / ${pct(q.tB, 0)}`],
      ["Бодит давхцал", nfi(L.nTrue)]], 14));
    T[3].set((c, x, y, w, h) => B.draw.tablex(c, x, y, w, h, { cols: ["Дүүрэг", ...RL.IN.map((z) => z[0].split(" ")[0]), "Индекс", "Байр", "Тэнцүү"],
      rows: L.D.map((d, i) => [d.n, ...d.v.map((v) => nf(v, 0)), nf(I.idx[i], 2), String(I.rank[i]), String(I.rank0[i])]), hl: (r, ci) => (ci === 7 && I.rank[r] !== I.rank0[r] ? "#fef9c3" : null) },
      { cw: [1.4, 0.9, 0.9, 0.9, 0.9, 0.9, 0.8, 0.6, 0.7], s: 13 }));
    lines(e);
    X.chartCfg({ x: "Босго", y: "%", type: "both", series: [{ n: "Precision", c: BLU }, { n: "Recall", c: ORG }], xr: [0.5, 0.95], lines: [{ x: o.thr, n: "одоо", c: GRY }] });
    X.plotSet(0, e.curve.map((q2) => [q2[0], +(q2[1] * 100).toFixed(1)])); X.plotSet(1, e.curve.map((q2) => [q2[0], +(q2[2] * 100).toFixed(1)]));
    DB.dirty(); ui();
  }
  function ui() { const o = O(); K.ui(`<p style="margin:0"><b>Холболт:</b> ${esc(BK[o.blk])}, ${esc(CM[o.cmp])}, жин нэр ${o.w[0]} · огноо ${o.w[1]} · дүүрэг ${o.w[2]} · утас ${o.w[3]}, босго ${nf(o.thr, 2)}. `
    + `Нэрс үеийн хослолоор үүсгэсэн — ${FAKE}.</p>`); }
  function verdict() {
    const e = calc(), o = O(), lowE = L.truth.map((a, b) => [a, b]).filter(([a, b]) => a >= 0 && L.B[b].err.length), I = rlIndex(L.D, o.norm, o.iw);
    let why;
    if (e.miss.blk > 0.05 * L.nTrue) why = `${esc(BK[o.blk].toLowerCase())} блоклосноор ${e.miss.blk} жинхэнэ хос огт харьцуулагдаагүй (${o.blk === "dist" ? "нүүсэн хүмүүс" : "огноо хоосон, алдаатай"}) — харьцуулалт ${nfi(e.cmp)} болж хурдассан ч recall буурсан.`;
    else if (o.cmp === "exact" && e.miss.low > 10) why = `яг таарах харьцуулагч нэг үсгийн алдааг 0 гэж үзэх тул ${e.miss.low} жинхэнэ хос босгоос доош орсон (${lowE.length} хос алдаатай бичигдсэн).`;
    else if (e.prec < 0.9) why = `босго ${nf(o.thr, 2)} бага — ижил овог, дүүрэгтэй «ах дүү» мэт ${e.fp} өөр хүн таарал болсон; босгыг өсгөвөл precision өсч recall буурна.`;
    else why = `${e.miss.low} жинхэнэ хос босгоос доош (ихэнх нь хоёр талбар алдаатай); ${e.rev} хосыг гараар хянах бүсэд үлдээх нь precision-ийг алдалгүй recall-ийг нэмнэ.`;
    return `<b>Холболт:</b> precision ${pct(e.prec, 1)}, recall ${pct(e.rec, 1)}, F1 ${nf(e.f1, 3)}; харьцуулсан ${nfi(e.cmp)} хос, гараар хянах ${e.rev}.<br>`
      + `<b>Индекс:</b> ${o.norm === "z" ? "z" : "min-max"} хэвийн болголт, жингээр ${I.moved} дүүргийн байр тэнцүү жинтэйгээс өөрчлөгдсөн (нийт ${I.shift} байр).<br><b>Яагаад:</b> ${why}`;
  }
  return {
    title: "Бүртгэл холбох ба нийлмэл индекс",
    goal: "Хоёр бүртгэлийг (сургалтын зохиомол өгөгдөл) холбож давхардлыг олно: блоклох түлхүүр, харьцуулагч, талбарын жин, босго — <b>худал таарал ба алдсан таарлын</b> тэнцвэр. "
      + "Дараа нь 5 үзүүлэлтийг хэвийн болгон жинлэж дүүргийн <b>нийлмэл индекс</b>, жингийн мэдрэмжийг шалгана.",
    kit: ["Хоёр картын шүүгээ (A 400, B 300)", "Таарсан хосын шугам (ногоон — зөв, улаан — худал)", "Самбар: хилийн хосууд, чанар, индекс"],
    theory: "<p><b>Засварын зай</b> (Левенштейн) — нэг мөрийг нөгөө болгох оруулах, устгах, солих үйлдлийн хамгийн бага тоо; төстэй байдал = 1 − зай/урт. "
      + "<b>Жаро–Винклер:</b> таарсан тэмдэгт ба байр солилтоор J, ижил эхлэлд (≤ 4) нэмэгдэл: JW = J + l·0.1·(1 − J).</p>"
      + "<p><b>Оноо</b> = Σ w<sub>f</sub>s<sub>f</sub> / Σ w<sub>f</sub> (хоосон талбар оролцохгүй). <b>Precision</b> = TP/(TP + FP), <b>recall</b> = TP/(TP + FN), F1 = 2PR/(P + R). "
      + "<b>Блоклох</b> нь хосын тоог эрс бууруулах ч түлхүүр нь алдаатай жинхэнэ хосыг огт харьцуулахгүй.</p>"
      + "<p><b>Нийлмэл индекс:</b> min-max (x − min)/(max − min) эсвэл z = (x − μ)/σ, «бага нь сайн» үзүүлэлтийг эргүүлнэ; I = Σ wⱼzⱼ / Σ wⱼ.</p>",
    steps: ["Блокгүй, Жаро–Винклер, босго 0.8-аар эхэлж precision, recall-ийг уншина.", "Харьцуулагчийг «Яг таарах» болгож алдсан таарлыг ажиглана.",
      "Дүүргээр блоклож харьцуулсан хосын тоо ба recall-ийг харьцуулна.", "Талбарын жин, босгыг тохируулж F1-ийг сайжруулна; «Холбох»-оор дүгнэлт гаргана.", "Индексийн хэвийн болголт, жинг өөрчилж дүүргийн байр хэрхэн солигдохыг ажиглана."],
    params: [{ k: "blk", n: "Блоклох түлхүүр", opts: Object.entries(BK), v: "none" }, { k: "cmp", n: "Харьцуулагч", opts: Object.entries(CM), v: "jw" },
      { k: "wn", n: "Жин: нэр", min: 0, max: 5, step: 1, v: 3 }, { k: "wb", n: "Жин: төрсөн огноо", min: 0, max: 5, step: 1, v: 3 }, { k: "wd", n: "Жин: дүүрэг", min: 0, max: 5, step: 1, v: 1 },
      { k: "wp", n: "Жин: утас", min: 0, max: 5, step: 1, v: 2 }, { k: "thr", n: "Таарлын босго", min: 0.5, max: 0.95, step: 0.05, v: 0.8 },
      { k: "norm", n: "Индексийн хэвийн болголт", opts: [["mm", "Min-max"], ["z", "z-оноо"]], v: "mm" },
      ...RL.IN.map((q, i) => ({ k: "i" + (i + 1), n: "Индексийн жин: " + q[0], min: 0, max: 5, step: 1, v: 1 }))],
    actions: [{ k: "link", n: "Холбох", icon: "play", pri: true }, { k: "add", n: "Хувилбарыг хүснэгтэд", icon: "plus" }, { k: "new", n: "Шинэ бүртгэл", icon: "shuffle" }],
    chart: { x: "Босго", y: "%", type: "both", series: [{ n: "Precision", c: BLU }, { n: "Recall", c: ORG }], xr: [0.5, 0.95] },
    cols: ["Блок", "Харьцуулагч", "Босго", "Хос", "Precision, %", "Recall, %", "F1", "Гараар"],
    view: B.stage(15.2, 6.2, { h: 8.2 }),
    reset() { S = st0(); S.seed = seed0(); anim = -1; nShow = NL; X.result(null); draw(); },
    onParam(k) { anim = -1; nShow = NL; X.result(null); X.step(k === "cmp" ? 1 : k === "blk" ? 2 : ["wn", "wb", "wd", "wp", "thr"].includes(k) ? 3 : k === "norm" || k[0] === "i" ? 4 : 0); draw(); },
    onAction(k) {
      if (k === "link") { anim = 0; nShow = 0; X.result(null); draw(); X.step(3); }
      else if (k === "add") { const e = calc(), o = O(); X.row([BK[o.blk], CM[o.cmp], o.thr, e.cmp, +(e.prec * 100).toFixed(1), +(e.rec * 100).toFixed(1), +e.f1.toFixed(3), e.rev]); }
      else if (k === "new") { S.seed = seed0(); anim = -1; nShow = NL; X.result(null); draw(); }
    },
    tick(dt) { if (anim < 0) return; anim += dt; const n = Math.min(NL, Math.floor(anim * 24)); if (n !== nShow) { nShow = n; lines(calc()); } if (anim > 2.2) { anim = -1; nShow = NL; draw(); X.result(verdict()); } },
    read() { const e = calc(), I = rlIndex(L.D, O().norm, O().iw), q = qual(); return [["Precision", pct(e.prec, 1)], ["Recall", pct(e.rec, 1)], ["F1", nf(e.f1, 3)], ["Харьцуулсан хос", nfi(e.cmp)],
      ["Гараар хянах хос", nfi(e.rev)], ["Бүрэн байдал (B)", pct(q.cB, 1)], ["Индексийн байр солигдсон", `${I.moved} дүүрэг`]]; },
    busy: () => anim >= 0,
    snap: () => ({ seed: S.seed }),
    load(s) { const n = st0(); keep(n, s); n.seed = Math.floor(fin(+n.seed, 1)); if (!(n.seed >= 1 && n.seed <= 4294967295)) return; S = n; anim = -1; nShow = NL; K.settle(); draw(); },
  };
};
M.data.model = { RL, data: rlData, sims: rlSims, link: rlLink, index: rlIndex, lev, jw };

/* ======================= pension — хүн ам ба тэтгэврийн сан, 40 жил [С] =======================
   Хүн ам: 5 насны 18 бүлэг × 2 хүйс (0–4 … 85+). 15+ насны бүлгээс жил бүр 1/5 нь дараагийн бүлэгт шилжинэ (бүлэг доторх жигд тархалт); 0–14 насыг дотооддоо
   НЭГ ЖИЛИЙН 15 когортоор хөтөлнө — эс бөгөөс 1/5-ийн шилжилтээр нярай 3 жилд 15 нас хүрч, төрөлтийн нөлөө шимтгэл төлөгчид хэт эрт орно (харуулахдаа 5 насаар нэгтгэнэ).
   Нас баралт: Гомпертц q = 0.0004 + 0.00002·e^(0.095·нас) (эр ×1.5), дундаж наслалтын өсөлт L жил/10 жил → q·e^(−0.09·L·t/10).
   Төрөлт = TFR/35 · (15–49 насны эмэгтэй), эрэгтэй 51.2 %. Төлөгч = [15, тэтгэврийн нас) насны хүн ам·ажил эрхлэлт·(1 − албан бус); авагч = тэтгэврийн наснаас дээш.
   Цалин W = 1.02^t; тэтгэвэр = W·орлуулалт (цалингаар индексжүүлбэл) эсвэл ·0.86 (үнээр — авагчийн тэтгэвэр бодитоор хуучирна, дундаж). ДНБ = W·ажиллагсад·2.2.
   Сан: F′ = F·1.03 + төлөгч·W·шимтгэл − авагч·тэтгэвэр. Эхний сан = эхний жилийн ДНБ-ий 15 % (жишээ). Бүх тоо — сургалтын зохиомол. */
const PN = { Y: 40, G: 18, GN: ["0–4", "5–9", "10–14", "15–19", "20–24", "25–29", "30–34", "35–39", "40–44", "45–49", "50–54", "55–59", "60–64", "65–69", "70–74", "75–79", "80–84", "85+"],
  P0: { tfr: 2.6, le: 1.5, ret: 60, cr: 14, rr: 45, emp: 70, inf: 30, idx: 0 }, K: ["tfr", "le", "ret", "cr", "rr", "emp", "inf", "idx"] };
const penFix = (p) => ({ tfr: clamp(fin(+p?.tfr, 2.6), 1.5, 3.5), le: clamp(fin(+p?.le, 1.5), 0, 3), ret: clamp(Math.round(fin(+p?.ret, 60)), 55, 67), cr: clamp(fin(+p?.cr, 14), 10, 24),
  rr: clamp(fin(+p?.rr, 45), 30, 60), emp: clamp(fin(+p?.emp, 70), 60, 90), inf: clamp(fin(+p?.inf, 30), 10, 50), idx: p?.idx === "wage" || p?.idx === 1 ? 1 : 0 });
function penInit(seed) {
  const R = rx(hash(seed, "pen")), C = [0, 1].map(() => Array.from({ length: 15 }, () => 33000 * (0.95 + 0.1 * R()))), P = [0, 1].map((s) => new Array(PN.G).fill(0));
  for (let s = 0; s < 2; s++) for (let g = 3; g < PN.G; g++) P[s][g] = 165000 * Math.exp(-0.1 * (g - 3)) * Math.exp(-0.3 * Math.max(0, g - 11) * (s ? 1 : 1.3)) * (0.95 + 0.1 * R());
  return { C, P };
}
const penQ = (age, s, t, le) => Math.min(0.6, (0.0004 + 0.00002 * Math.exp(0.095 * age)) * (s ? 1 : 1.5) * Math.exp(-0.09 * le * t / 10));
const frac = (a, b, lo, hi) => clamp((Math.min(b, hi) - Math.max(a, lo)) / (b - a), 0, 1);
function penRun(seed, p) {
  const I = penInit(seed), C = I.C.map((q) => q.slice()), P = I.P.map((q) => q.slice()), Y = [];
  let F = 0;
  for (let t = 0; t <= PN.Y; t++) {
    // хэмжилт (t-р оны эхэнд)
    const G5 = [0, 1].map((s) => P[s].map((v, g) => (g < 3 ? C[s].slice(g * 5, g * 5 + 5).reduce((a, b) => a + b, 0) : v)));
    let wa = 0, o65 = 0, k = 0, ben = 0, w1564 = 0, tot = 0;
    for (let s = 0; s < 2; s++) for (let g = 0; g < PN.G; g++) { const v = G5[s][g], a = 5 * g, b = g === 17 ? 100 : a + 5; tot += v;
      if (g >= 3 && g <= 12) w1564 += v; if (g >= 13) o65 += v; wa += v * frac(a, b, 15, p.ret); ben += v * frac(a, b, p.ret, 200); if (g < 3) k += v; }
    const W = 1.02 ** t, emp = wa * p.emp / 100, con = emp * (1 - p.inf / 100), gdp = W * emp * 2.2, Cn = con * W * p.cr / 100, Bn = ben * W * p.rr / 100 * (p.idx ? 1 : 0.86);
    if (t === 0) F = 0.15 * gdp;
    Y.push({ t, P: G5.map((q) => q.map((v) => Math.round(v))), tot, kids: k, w1564, o65, dep: o65 / (w1564 || 1), con, ben, rat: ben / (con || 1), gdp, flow: (Cn - Bn) / gdp, F, fp: F / gdp });
    if (t === PN.Y) break;
    F = F * 1.03 + Cn - Bn;
    // нас баралт → шилжилт → төрөлт
    const wom = G5[1].slice(3, 10).reduce((a, b) => a + b, 0), births = p.tfr / 35 * wom;
    for (let s = 0; s < 2; s++) { for (let a = 0; a < 15; a++) C[s][a] *= 1 - penQ(a, s, t, p.le); for (let g = 3; g < PN.G; g++) P[s][g] *= 1 - penQ(5 * g + 2.5, s, t, p.le);
      const out = P[s].map((v, g) => (g >= 3 && g < 17 ? v / 5 : 0)); for (let g = 3; g < 17; g++) { P[s][g] -= out[g]; P[s][g + 1] += out[g]; }
      P[s][3] += C[s][14]; for (let a = 14; a > 0; a--) C[s][a] = C[s][a - 1]; C[s][0] = births * (s ? 0.488 : 0.512); }
  }
  const dep = Y.findIndex((q) => q.F < 0); return { Y, deplete: dep };
}

M.pension = (X, K, B) => {
  const st0 = () => ({ seed: 1, t: 0, run: 0, base: [] }); let S = st0(), E = null, Ek = "", BE = null, BEk = "", acc = 0;
  const O = () => penFix({ tfr: X.p.tfr, le: X.p.le, ret: X.p.ret, cr: X.p.cr, rr: X.p.rr, emp: X.p.emp, inf: X.p.inf, idx: X.p.idx });
  const calc = () => { const o = O(), k = JSON.stringify([S.seed, o]); if (k !== Ek) { E = penRun(S.seed, o); Ek = k; } return E; };
  const base = () => { if (S.base.length !== PN.K.length) return null; const o = penFix(Object.fromEntries(PN.K.map((k, i) => [k, S.base[i]]))), k = JSON.stringify([S.seed, o]);
    if (k !== BEk) { BE = penRun(S.seed, o); BEk = k; } return BE; };
  // 3D: хүн амын суварга (эр зүүн, эм баруун; ногоон 0–14, цэнхэр 15–64, улбар 65+) ба сангийн сав; ард нь самбар
  K.put(K.plate(14, 4.2, "#d5dce6"), 0, -0.12, 1.6);
  const PY = K.inst(K.boxGeo(), 36, { r: 0.45 }), PXc = -2.2, PZ = 1.7; K.label("Эр", [PXc - 2.2, 0.3, PZ + 0.5]); K.label("Эм", [PXc + 2.2, 0.3, PZ + 0.5]);
  const ax = K.mesh(K.boxGeo(), "#334155"); ax.scale.set(0.04, 18 * 0.13 + 0.1, 0.3); K.put(ax, PXc, 0, PZ);
  const TK = K.mesh(K.boxGeo(), X.mat("#93c5fd", { op: 0.25 })), LQ = K.mesh(K.boxGeo(), "#0ea5e9"), DEBT = K.mesh(K.boxGeo(), "#dc2626"); TK.scale.set(1.3, 2.4, 1.3); K.put(TK, 4.4, 0, PZ);
  K.put(LQ, 4.4, 0.01, PZ); K.put(DEBT, 4.4, 0.01, PZ); const TL = K.label("Сан", [4.4, 2.7, PZ]);
  const DB = B.dash({ w: 14, h: 5.6, at: [0, 0, -2.9], y: 1.1, cols: 3, rows: 2, title: "Хүн ам ба тэтгэврийн сан: 40 жил" });
  const T = [DB.tile(0, 0, 2, 1, null, "Сангийн хэмжээ (% ДНБ) ба хараат байдал (%)"), DB.tile(2, 0, 1, 1, null, "Одоогийн он"), DB.tile(0, 1, 1, 1, null, "Насны 3 бүлэг"),
    DB.tile(1, 1, 2, 1, null, "Төлөгч ба авагч (мянга)")];
  const tc = () => clamp(Math.floor(S.t), 0, PN.Y);
  function draw() {
    const e = calc(), b = base(), t = tc(), y = e.Y[t], y0 = e.Y[0], mx = Math.max(...e.Y.flatMap((q) => q.P.flat())) || 1;
    T[0].set((c, x, yy, w, h) => B.draw.lines(c, x, yy, w, h, [{ n: "Сан, % ДНБ", pts: e.Y.map((q) => [q.t, q.fp * 100]), c: BLU }, { n: "Хараат байдал, %", pts: e.Y.map((q) => [q.t, q.dep * 100]), c: ORG },
      ...(b ? [{ n: "Суурь: сан", pts: b.Y.map((q) => [q.t, q.fp * 100]), c: BLU, dash: true }, { n: "Суурь: хараат", pts: b.Y.map((q) => [q.t, q.dep * 100]), c: ORG, dash: true }] : [])],
      { s: 14, xl: "Он", lines: [{ x: t, n: "одоо", c: GRY }, { y: 0, c: "#0f172a" }] }));
    T[1].set((c, x, yy, w, h) => kvTile(c, x, yy, w, h, [["Он", `${t} / ${PN.Y}`], ["Хүн ам", nf(y.tot / 1e6, 2) + " сая"], ["Хараат байдал (65+/15–64)", pct(y.dep, 1)], ["Авагч / төлөгч", nf(y.rat, 2)],
      ["Сангийн тэнцэл", sgn(y.flow * 100, 2) + " % ДНБ", y.flow < 0 ? RED : GRN], ["Сан", nf(y.fp * 100, 1) + " % ДНБ", y.F < 0 ? RED : null], ["Шавхагдах он", e.deplete < 0 ? "40 жилд үгүй" : e.deplete + "-р он", e.deplete >= 0 ? RED : GRN]], 13));
    T[2].set((c, x, yy, w, h) => B.draw.cols(c, x, yy, w, h, [["0–14", y.kids / y.tot * 100, GRN], ["15–64", y.w1564 / y.tot * 100, BLU], ["65+", y.o65 / y.tot * 100, ORG]], { s: 14, fmt: (v) => nf(v, 1) + " %" }));
    T[3].set((c, x, yy, w, h) => B.draw.lines(c, x, yy, w, h, [{ n: "Төлөгч", pts: e.Y.map((q) => [q.t, q.con / 1000]), c: GRN }, { n: "Авагч", pts: e.Y.map((q) => [q.t, q.ben / 1000]), c: RED },
      ...(b ? [{ n: "Суурь: төлөгч", pts: b.Y.map((q) => [q.t, q.con / 1000]), c: GRN, dash: true }] : [])], { s: 14, xl: "Он", lines: [{ x: t, c: GRY }] }));
    for (let s = 0; s < 2; s++) for (let g = 0; g < PN.G; g++) { const v = y.P[s][g] / mx * 2.0, i = s * PN.G + g; PY.set(i, s ? PXc + 0.03 + v / 2 : PXc - 0.03 - v / 2, 0.05 + g * 0.13, PZ, Math.max(0.01, v), 0.11, 0.5);
      PY.color(i, 5 * g >= O().ret ? ORG : g < 3 ? GRN : BLU); }
    const lv = clamp(y.fp / 0.6, 0, 1) * 2.35, dv = clamp(-y.fp / 0.6, 0, 1) * 2.35; LQ.scale.set(1.2, Math.max(0.001, lv), 1.2); DEBT.scale.set(1.2, Math.max(0.001, dv), 1.2); DEBT.visible = dv > 0.002; LQ.visible = lv > 0.002;
    TL.set(y.F < 0 ? `Сан: өр ${nf(-y.fp * 100, 0)} %` : `Сан: ${nf(y.fp * 100, 0)} % ДНБ`);
    X.chartCfg({ x: "Он", y: "% (сан — ДНБ-ий %, хараат байдал)", type: "line", series: [{ n: "Сан, % ДНБ", c: BLU }, { n: "Хараат байдал, %", c: ORG }, { n: "Суурь: сан", c: "#93c5fd" }, { n: "Суурь: хараат", c: "#fdba74" }],
      xr: [0, PN.Y], lines: [{ y: 0, n: "0", c: GRY }] });
    X.plotSet(0, e.Y.slice(0, t + 1).map((q) => [q.t, +(q.fp * 100).toFixed(2)])); X.plotSet(1, e.Y.slice(0, t + 1).map((q) => [q.t, +(q.dep * 100).toFixed(2)]));
    X.plotSet(2, b ? b.Y.map((q) => [q.t, +(q.fp * 100).toFixed(2)]) : []); X.plotSet(3, b ? b.Y.map((q) => [q.t, +(q.dep * 100).toFixed(2)]) : []);
    X.act("run", { n: S.run ? "Түр зогсоох" : "40 жилийг тоглуулах", icon: S.run ? "pause" : "play", on: !!S.run }); DB.dirty(); ui();
  }
  function ui() { const o = O(); K.ui(`<p style="margin:0"><b>Бодлого:</b> TFR ${nf(o.tfr, 1)}, тэтгэврийн нас ${o.ret}, шимтгэл ${nf(o.cr, 0)} %, орлуулалт ${nf(o.rr, 0)} %, ажил эрхлэлт ${nf(o.emp, 0)} %, албан бус ${nf(o.inf, 0)} %, `
    + `индексжүүлэлт ${o.idx ? "цалингаар" : "үнээр"}${S.base.length ? " · суурь хадгалагдсан (тасархай шугам)" : ""}. ${FAKE}.</p>`); }
  function verdict() {
    const e = calc(), o = O(), y = e.Y[PN.Y], y0 = e.Y[0], alt = penRun(S.seed, Object.assign({}, o, { tfr: o.tfr >= 2.5 ? 1.6 : 3.2 })), d10 = (alt.Y[10].con / e.Y[10].con - 1) * 100, d30 = (alt.Y[30].con / e.Y[30].con - 1) * 100, b = base();
    return `<b>40 жил:</b> хараат байдал ${pct(y0.dep, 1)} → ${pct(y.dep, 1)}, авагч/төлөгч ${nf(y0.rat, 2)} → ${nf(y.rat, 2)}; сангийн тэнцэл ${sgn(y.flow * 100, 2)} % ДНБ, `
      + `${e.deplete < 0 ? "сан 40 жилд шавхагдахгүй" : `сан ${e.deplete}-р онд шавхагдана`}.<br>`
      + (b ? `Суурьтай харьцуулбал: ${b.deplete < 0 ? "суурьт шавхагдаагүй" : `суурьт ${b.deplete}-р онд`}; 40-р оны сан ${nf(b.Y[PN.Y].fp * 100, 1)} → ${nf(y.fp * 100, 1)} % ДНБ.<br>` : "")
      + `<b>Яагаад:</b> TFR-г ${nf(o.tfr, 1)} → ${o.tfr >= 2.5 ? "1.6" : "3.2"} болговол төлөгчийн тоо 10-р онд ${sgn(d10, 1)} %, 30-р онд ${sgn(d30, 1)} % өөрчлөгдөнө — `
      + "шинэ төрсөн хүүхэд 15 жилийн дараа л ажиллах насанд хүрнэ. Тэтгэврийн нас, шимтгэл, орлуулалт харин сангийн тэнцэлд шууд нөлөөлнө.";
  }
  return {
    title: "Хүн ам ба тэтгэврийн сан: 40 жилийн хувилбар",
    goal: "5 насны 18 бүлэгтэй зохиомол хүн амыг 40 жилээр насжуулж, төрөлт, наслалт, тэтгэврийн нас, шимтгэл, орлуулалт, ажил эрхлэлтийн бодлого <b>хараат байдал</b> ба "
      + "<b>тэтгэврийн сангийн тэнцэлд</b> хоцрогдолтой хэрхэн нөлөөлөхийг суурь хувилбартай харьцуулна.",
    kit: ["Хүн амын суварга (эр, эм; 18 бүлэг)", "Тэтгэврийн сангийн сав (улаан — өр)", "Самбар: сан, хараат байдал, төлөгч ба авагч"],
    theory: "<p><b>Когорт-бүрэлдэхүүний арга:</b> жил бүр нас баралт → насжилт (5 насны бүлгийн 1/5 нь дараагийн бүлэгт) → төрөлт = TFR/35 · (15–49 насны эмэгтэй). "
      + "<b>Хараат байдал</b> = 65+ / 15–64.</p><p><b>Сан:</b> F<sub>t+1</sub> = F<sub>t</sub>(1 + i) + төлөгч·W·шимтгэл − авагч·W·орлуулалт. Төлөгч = ажиллах насны хүн ам·ажил эрхлэлт·(1 − албан бус). "
      + "Үнээр индексжүүлбэл тэтгэвэр цалингаас хоцорч бодит дүн буурна.</p><p>Төрөлтийн өөрчлөлт 15–20 жилийн дараа л төлөгчийн тоонд хүрнэ; тэтгэврийн нас, шимтгэл шууд нөлөөтэй.</p>",
    steps: ["«40 жилийг тоглуулах» дарж суварга, сангийн замналыг ажиглана.", "«Суурь болгон хадгалах» дарж одоогийн бодлогыг харьцуулах суурь болгоно.",
      "Төрөлтийг (TFR) өөрчилж төлөгчийн тоо хэдэн жилийн дараа өөрчлөгдөхийг харьцуулна.", "Тэтгэврийн нас, шимтгэл, орлуулалт, индексжүүлэлтээр сангийн шавхагдахыг хойшлуулна.",
      "Ажил эрхлэлт ба албан бус хэвшлийн нөлөөг суурьтай харьцуулна."],
    params: [{ k: "tfr", n: "Төрөлтийн нийлбэр коэффициент (TFR)", min: 1.5, max: 3.5, step: 0.1, v: 2.6 }, { k: "le", n: "Дундаж наслалтын өсөлт", u: "жил/10 жил", min: 0, max: 3, step: 0.5, v: 1.5 },
      { k: "ret", n: "Тэтгэврийн нас", min: 55, max: 67, step: 1, v: 60 }, { k: "cr", n: "Шимтгэлийн хувь", u: "%", min: 10, max: 24, step: 1, v: 14 },
      { k: "rr", n: "Орлуулалтын хувь", u: "%", min: 30, max: 60, step: 1, v: 45 }, { k: "emp", n: "Ажил эрхлэлт", u: "%", min: 60, max: 90, step: 1, v: 70 },
      { k: "inf", n: "Албан бус хэвшил", u: "%", min: 10, max: 50, step: 1, v: 30 }, { k: "idx", n: "Индексжүүлэлт", opts: [["price", "Үнээр"], ["wage", "Цалингаар"]], v: "price" }],
    actions: [{ k: "run", n: "40 жилийг тоглуулах", icon: "play", pri: true }, { k: "base", n: "Суурь болгон хадгалах", icon: "tag" }, { k: "new", n: "Шинэ хүн ам", icon: "shuffle" }],
    chart: { x: "Он", y: "% (сан — ДНБ-ий %, хараат байдал)", type: "line", series: [{ n: "Сан, % ДНБ", c: BLU }, { n: "Хараат байдал, %", c: ORG }, { n: "Суурь: сан", c: "#93c5fd" }, { n: "Суурь: хараат", c: "#fdba74" }], xr: [0, PN.Y] },
    cols: ["Хувилбар", "TFR", "Тэтгэврийн нас", "Шимтгэл, %", "Орлуулалт, %", "Хараат 40-р онд, %", "Сан 40-р онд, % ДНБ", "Шавхагдах он"],
    view: B.stage(15, 6.4, { h: 7 }),
    reset() { S = st0(); S.seed = seed0(); X.result(null); draw(); },
    onParam(k) { X.step(k === "tfr" ? 2 : ["ret", "cr", "rr", "idx"].includes(k) ? 3 : k === "emp" || k === "inf" ? 4 : 0); if (tc() >= PN.Y) X.result(verdict()); draw(); },
    onAction(k) {
      if (k === "run") { if (S.run) { S.run = 0; draw(); return; } if (tc() >= PN.Y) S.t = 0; S.run = 1; acc = 0; X.result(null); X.step(0); draw(); }
      else if (k === "base") { const o = O(); S.base = PN.K.map((q) => +o[q]); const e = calc(), y = e.Y[PN.Y];
        X.row(["Суурь", o.tfr, o.ret, o.cr, o.rr, +(y.dep * 100).toFixed(1), +(y.fp * 100).toFixed(1), e.deplete < 0 ? "—" : e.deplete]); X.step(1); X.note("Суурь хадгалагдлаа — тасархай шугамаар харагдана"); draw(); }
      else if (k === "new") { S.seed = seed0(); S.t = 0; S.run = 0; X.result(null); draw(); }
    },
    tick(dt) { if (!S.run) return; acc += dt * 4; if (acc < 1) return; const n = Math.floor(acc); acc -= n; S.t = Math.min(PN.Y, tc() + n); if (S.t >= PN.Y) { S.run = 0; X.result(verdict()); X.step(0); } draw(); },
    read() { const e = calc(), y = e.Y[tc()]; return [["Он", `${tc()} / ${PN.Y}`], ["Хараат байдал (65+/15–64)", pct(y.dep, 1)], ["Авагч / төлөгч", nf(y.rat, 2)], ["Сангийн тэнцэл", sgn(y.flow * 100, 2), "% ДНБ"],
      ["Сан", nf(y.fp * 100, 1), "% ДНБ"], ["Сан шавхагдах он", e.deplete < 0 ? "40 жилд үгүй" : `${e.deplete}-р он`], ["Хүн ам", nf(y.tot / 1e6, 2), "сая"]]; },
    busy: () => !!S.run,
    snap: () => ({ seed: S.seed, t: tc(), run: S.run ? 1 : 0, base: S.base.slice() }),
    load(s) { const n = st0(); keep(n, s); n.seed = Math.floor(fin(+n.seed, 1)); if (!(n.seed >= 1 && n.seed <= 4294967295)) return; n.t = clamp(Math.floor(fin(+n.t)), 0, PN.Y); n.run = n.run ? 1 : 0;
      n.base = Array.isArray(n.base) && n.base.length === PN.K.length && n.base.every((v) => Number.isFinite(+v)) ? n.base.map((v) => +v) : []; S = n; acc = 0; K.settle(); draw(); },
  };
};
M.pension.model = { PN, fix: penFix, run: penRun, init: penInit };

/* ======================= agency — үр дүнд суурилсан төсөв, 8 улирал [Т, ганц агентлаг + 2 жишиг] =======================
   Баг: Та, Альфа (тэнцвэртэй: нээлттэй тендер, сургалт, ил тод), Бета (хурдан: шууд гэрээ, бага зорилт). AI өмнөх улирлын world-ийг л харна.
   Эрэлт D = 7 000·[1, 1.1, 0.95, 1.05]·1.02^t·(1 + 0.05z) (бүх багт ижил); цахим суваг 0.5·явц-ыг автоматаар үйлчилнэ.
   Ажилтан: үр дүнтэй = min(орон тоо, цалин/12); бүтээмж = 110·(0.8 + 0.4·ур чадвар)·√min(1, урсгал/(3·ажилтан))·(1 + 0.3·min(1, хөрөнгө/400)),
   ур чадвар = 1 − e^(−Σсургалт/150) (0.8-аар мартагдана). Гарц = цахим + min(эрэлт + хуримтлал, чадамж); хүлээлт = 3 + 65·хуримтлал/үйлчилсэн өдөр.
   Худалдан авалт: нээлттэй — 2 улирлын дараа, 12 % хямд; шууд — тэр улиралд, 12 % үнэтэй, аудитын зөрчил ~ Poisson(0.15 + 0.9·шууд − 0.006·ил тод).
   Зарлага > дээд хязгаар бол бүгдийг хувиар бууруулна; жилийн эцэст зарцуулаагүйн 50 %-иар дараа жилийн улирлын дээд хязгаар буурна.
   Зорилтын биелэлт амбицаар жигнэгдэнэ: min(гарц, зорилт)/эрэлт — зорилтыг доогуур тавьж «биелүүлэх» нь оноо өгөхгүй.
   Оноо (улирал) = 0.35·биелэлт + 0.25·сэтгэл ханамж + 0.2·аудит + 0.2·min(1, 100 мян ₮/нэгж өртөг); хуримтлагдсан дундаж ×100. Бүх тоо — сургалтын зохиомол. */
const AG = { N: 8, TN: ["Та", "Альфа", "Бета"], CEIL: 1300, WAGE: 12, SEA: [1, 1.1, 0.95, 1.05], DIG: ["none", "start", "fast"], PC: { none: 0, start: 120, fast: 220 },
  P0: { sal: 600, ops: 150, cap: 50, trn: 20, it: 40, staff: 50, dig: 0, proc: 0, tgt: 6, tr: 50 } };
const agFix = (d) => { const f = (k, a, b, st2 = 1) => clamp(Math.round(fin(+d?.[k], AG.P0[k]) / st2) * st2, a, b);
  const dg = typeof d?.dig === "string" ? Math.max(0, AG.DIG.indexOf(d.dig)) : clamp(Math.round(fin(+d?.dig)), 0, 2), pr = d?.proc === "direct" || d?.proc === 1 ? 1 : 0;
  return { sal: f("sal", 300, 900, 10), ops: f("ops", 50, 300, 5), cap: f("cap", 0, 300, 10), trn: f("trn", 0, 100, 5), it: f("it", 0, 200, 10), staff: f("staff", 30, 80), dig: dg, proc: pr,
    tgt: clamp(Math.round(fin(+d?.tgt, 6) * 2) / 2, 2, 12), tr: f("tr", 0, 100, 10) }; };
const agInit = () => ({ tm: AG.TN.map(() => ({ ceil: AG.CEIL, yspent: 0, tc: 60, prog: 0, pend: [], assets: 200, back: 0, viol: 0, cum: 0, n: 0, last: null, dem: 7000 })) });
function agAI(w, t, i) {
  const q = w.tm[i], dem = q.dem * 1.03;
  if (i === 1) return { sal: 55 * AG.WAGE, ops: 165, cap: 40, trn: 40, it: 60, staff: 55, dig: t < 6 ? 1 : 0, proc: 0, tgt: Math.round(dem / 500) / 2 * 0.95, tr: 80 };
  return { sal: 50 * AG.WAGE, ops: 100, cap: 0, trn: 0, it: 20, staff: 50, dig: t < 4 ? 2 : 0, proc: 1, tgt: 4, tr: 20 };
}
function agStep(w, D, t, R) {
  const dem = 7000 * AG.SEA[t % 4] * 1.02 ** t * (1 + 0.05 * clamp(R.g(), -2, 2)), out = [], msg = [];
  w.tm.forEach((q, i) => {
    const d = D[i], proj = q.prog < 1 ? AG.PC[AG.DIG[d.dig]] : 0, want = d.sal + d.ops + d.cap + d.trn + d.it + proj, k = want > q.ceil ? q.ceil / want : 1, sp = want * k;
    if (k < 1 && i === 0) msg.push(`Та: төсөв дээд хязгаараас (${nfi(q.ceil)} сая ₮) давсан — бүх зүйл анги ${pct(k, 0)} болж буурав`);
    const sal = d.sal * k, ops = d.ops * k, buy = (d.cap + d.it) * k, pj = proj * k, staffE = Math.min(d.staff, sal / AG.WAGE);
    // худалдан авалт: нээлттэй — 2 улирлын дараа ×1/0.88, шууд — одоо ×1/1.12
    if (d.proc) { q.assets += buy / 1.12; q.prog = Math.min(1, q.prog + pj / 1.12 / 1000); } else q.pend.push({ t: t + 2, a: buy / 0.88, p: pj / 0.88 });
    q.pend = q.pend.filter((z) => { if (z.t > t) return true; q.assets += z.a; q.prog = Math.min(1, q.prog + z.p / 1000); return false; });
    q.assets *= 0.95; q.tc = 0.8 * q.tc + d.trn * k; const skill = 1 - Math.exp(-q.tc / 150), opsF = Math.sqrt(Math.min(1, ops / (3 * Math.max(1, staffE))));
    const prod = 110 * (0.8 + 0.4 * skill) * opsF * (1 + 0.3 * Math.min(1, q.assets / 400)), onl = dem * 0.5 * q.prog, dIn = dem - onl, capN = staffE * prod;
    const srv = Math.min(dIn + q.back, capN), back = dIn + q.back - srv, output = onl + srv, wait = Math.min(180, 3 + 65 * back / Math.max(1, srv));
    const err = clamp(0.06 - 0.035 * skill - 0.015 * q.prog, 0.01, 0.1), sat = clamp(85 - 0.6 * wait - 250 * err + 10 * q.prog, 0, 100);
    const lam = Math.max(0.02, 0.15 + 0.9 * d.proc - 0.006 * d.tr), v = R.pois(lam); q.viol += v; const audit = Math.max(0, 100 - 12 * q.viol);
    const unit = sp * 1000 / Math.max(1, output), att = Math.min(output, d.tgt * 1000) / dem, ach = output / (d.tgt * 1000);
    const sc = 0.35 * att + 0.25 * sat / 100 + 0.2 * audit / 100 + 0.2 * Math.min(1, 100 / unit); q.cum = (q.cum * q.n + sc) / (q.n + 1); q.n++;
    q.back = back; q.yspent += sp; q.dem = dem; q.last = d;
    const ceil0 = q.ceil; if (t % 4 === 3) { const un = Math.max(0, 4 * q.ceil - q.yspent); q.ceil = Math.max(700, q.ceil - 0.5 * un / 4); q.yspent = 0; if (i === 0 && un > 1) msg.push(`Та: жилд ${nfi(un)} сая ₮ зарцуулаагүй → дараа жилийн улирлын хязгаар ${nfi(q.ceil)} сая ₮`); }
    if (v && i === 0) msg.push(`Та: аудитаар ${v} зөрчил илэрлээ${d.proc ? " (шууд гэрээ)" : ""}`);
    out.push({ dem, out: output, srv, onl, back, wait, err, sat, viol: v, audit, unit, spent: sp, ceil: ceil0, att, ach, score: sc * 100, cum: q.cum * 100, staffE, prog: q.prog, skill, tgt: d.tgt });
  });
  return { world: w, out, msg };
}

M.agency = (X, K, B) => {
  const G = BIZ.game({ rounds: AG.N, teams: AG.TN, init: agInit, fix: agFix, ai: agAI, step: agStep });
  const KP = [{ k: "cum", n: "Хуримтлагдсан оноо", s: "Оноо", f: (v) => nf(v, 1), u: "оноо" }, { k: "att", n: "Амбицаар жигнэсэн биелэлт", s: "Биелэлт", f: (v) => pct(v, 0), u: "%", cv: (v) => v * 100 },
    { k: "sat", n: "Сэтгэл ханамж", s: "Ханамж", f: (v) => nf(v, 0), u: "оноо" }, { k: "unit", n: "Нэгж өртөг", s: "Нэгж, мян₮", f: (v) => nfi(v), u: "мян ₮", cv: (v) => v, up: false },
    { k: "out", n: "Гарц", f: (v) => nfi(v), u: "үйлчилгээ" }, { k: "audit", n: "Аудитын оноо", f: (v) => nf(v, 0), u: "оноо" }, { k: "wait", n: "Хүлээлт", f: (v) => nf(v, 1) + " өдөр", u: "өдөр", up: false }];
  const R0 = B.round(G, { unit: "улирал", kpis: KP, lead: "cum", show: ["att", "sat", "unit", "cum"], at: [0, 0, -3.0], w: 9.4, h: 3.9, y: 2.2, title: "Агентлагуудын онооны самбар",
    goN: "Улирлыг явуулах", row: (i) => { const o = G.hist[i].out[0], d = G.hist[i].dec[0]; return [i + 1, Math.round(o.spent), d.staff, ["—", "эхлүүлэх", "хурдасгах"][d.dig], d.proc ? "шууд" : "нээлттэй", d.tgt,
      Math.round(o.out), +(o.att * 100).toFixed(1), +o.sat.toFixed(0), o.viol, Math.round(o.unit)]; } });
  // 3D: үйлчилгээний танхим — лангуу, ажилтан (тоо ∝ үр дүнтэй орон тоо), иргэдийн дараалал (∝ хуримтлал), цахимжуулалтын явцын багана (3 баг)
  K.put(K.plate(15, 5.2, "#d5dce6"), 0, -0.12, 1.2); const CT = K.put(B.counter({ w: 6, slots: 6 }), -1.6, 0, 0.6);
  const STF = B.crowd(6, { palette: ["#1e3a8a"], s: 1.45 }), CIT = B.crowd(30, { palette: ["#f97316", "#0891b2", "#16a34a", "#db2777"], s: 0.8 });
  const PB = B.bars3d({ n: 3, w: 0.5, d: 0.5, gap: 0.6, h: 2, max: 1, at: [5.2, 0, 0.7], vals: true, fmt: (v) => pct(v, 0) }); K.label("Цахимжуулалтын явц", [5.2, 2.5, 0.7]);
  const kpiOf = () => (KP.some((q) => q.k === X.p.kpi) ? X.p.kpi : "cum");
  const dec = () => agFix({ sal: X.p.sal, ops: X.p.ops, cap: X.p.cap, trn: X.p.trn, it: X.p.it, staff: X.p.staff, dig: X.p.dig, proc: X.p.proc, tgt: X.p.tgt, tr: X.p.tr });
  function scene() {
    const o = G.out()?.[0], ns = Math.round(clamp((o ? o.staffE : 50) / 80 * 6, 1, 6)), nq = Math.round(clamp((o ? o.back : 0) / 120, 0, 30)), cx = -1.6, cz = 0.6, sw = 6 / 6;
    for (let i = 0; i < 6; i++) { if (i < ns) STF.set(i, cx - 3 + sw * (i + 0.5), cz - 0.75, 0); else STF.hide(i); }
    for (let i = 0; i < 30; i++) { if (i < nq) { const l = i % 6, r = Math.floor(i / 6); CIT.set(i, cx - 3 + sw * (l + 0.5), cz + 0.85 + r * 0.42, Math.PI, i % 4); } else CIT.hide(i); }
    PB.set(G.world.tm.map((z) => z.prog), AG.TN);
  }
  function ui() { const d = dec(), q = G.world.tm[0], proj = q.prog < 1 ? AG.PC[AG.DIG[d.dig]] : 0, want = d.sal + d.ops + d.cap + d.trn + d.it + proj;
    K.ui(`<p style="margin:0"><b>Энэ улирлын төсөл:</b> ${nfi(want)} сая ₮ (дээд хязгаар ${nfi(q.ceil)})${want > q.ceil ? " — <b>хэтэрсэн</b>, хувиар бууруулна" : ""}; `
      + `цалин ${nfi(d.sal)} нь ${nfi(Math.min(d.staff, d.sal / AG.WAGE))} / ${d.staff} ажилтныг санхүүжүүлнэ; цахимжуулалт ${pct(q.prog, 0)}. `
      + `Зорилт ${nf(d.tgt, 1)} мянга — биелэлт = min(гарц, зорилт)/эрэлт. ${FAKE}.</p>`); }
  function verdict() {
    const H = G.hist, me = H.map((h) => h.out[0]), rk = G.rank("cum").indexOf(0) + 1, last = me[me.length - 1], avg = (f) => me.reduce((s, o) => s + f(o), 0) / me.length;
    const lowT = H.filter((h) => h.dec[0].tgt * 1000 < 0.8 * h.out[0].dem).length, beta = H.map((h) => h.out[2]), bAch = beta.reduce((s, o) => s + Math.min(1.5, o.ach), 0) / beta.length, bAtt = beta.reduce((s, o) => s + o.att, 0) / beta.length;
    const why = lowT >= 3 ? `${lowT} улиралд зорилтыг эрэлтийн 80 %-иас доош тавьсан — «биелэлт» 100 % харагдах ч амбицаар жигнэсэн биелэлт ${pct(avg((o) => o.att), 0)} л болсон.`
      : last.viol || me.some((o) => o.viol) ? `шууд гэрээ, бага ил тод байдлаас аудитын ${me.reduce((s, o) => s + o.viol, 0)} зөрчил гарч аудитын оноо ${nf(last.audit, 0)} болсон.`
      : avg((o) => o.wait) > 15 ? `хүлээлт дунджаар ${nf(avg((o) => o.wait), 1)} өдөр — үр дүнтэй ажилтан ба бүтээмж эрэлтэд хүрэлцээгүй (хуримтлал ${nfi(last.back)}).`
      : `нэгж өртөг ${nfi(avg((o) => o.unit))} мян ₮, сэтгэл ханамж ${nf(avg((o) => o.sat), 0)}; цахимжуулалт ${pct(last.prog, 0)} хүрч гарцын ${pct(last.onl / last.out, 0)}-ийг цахимаар үйлчилсэн.`;
    return `<b>8 улирал дууслаа: ${rk}-р байр</b> (оноо ${nf(last.cum, 1)}; Альфа ${nf(G.out()[1].cum, 1)}, Бета ${nf(G.out()[2].cum, 1)}).<br>`
      + `Дундаж: гарц ${nfi(avg((o) => o.out))}, биелэлт (амбицаар) ${pct(avg((o) => o.att), 0)}, ханамж ${nf(avg((o) => o.sat), 0)}, нэгж өртөг ${nfi(avg((o) => o.unit))} мян ₮, аудит ${nf(last.audit, 0)}.<br>`
      + `Бета зорилтоо дунджаар ${pct(bAch, 0)} «биелүүлсэн» ч зорилт нь бага тул жигнэсэн биелэлт ${pct(bAtt, 0)}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) { scene(); if (now) PB.settle(); R0.sync(kpiOf()); ui(); X.result(G.done ? verdict() : null); }
  return {
    title: "Агентлагийн удирдлага: үр дүнд суурилсан төсөв, 8 улирал",
    goal: "Төрийн үйлчилгээний агентлагийг 8 улирал удирдана: зүйл ангийн төсөв, орон тоо, цахимжуулалт, худалдан авалтын арга, гүйцэтгэлийн зорилт, ил тод байдал. "
      + "Хоёр жишиг агентлагтай <b>гарц, сэтгэл ханамж, нэгж өртөг, аудит, амбицаар жигнэсэн биелэлтээр</b> харьцуулагдана.",
    kit: ["Үйлчилгээний танхим: лангуу, ажилтан, иргэдийн дараалал", "Цахимжуулалтын явцын багана (3 агентлаг)", "Онооны самбар"],
    theory: "<p><b>Гарц</b> = цахим + min(эрэлт + хуримтлал, ажилтан·бүтээмж); бүтээмж нь сургалт (ур чадвар), урсгал зардлын хүрэлцээ, хөрөнгө/МТ-ээс хамаарна. "
      + "<b>Нэгж өртөг</b> = зарцуулалт / гарц.</p><p><b>Худалдан авалт:</b> нээлттэй тендер 2 улирал удаан ч 12 % хямд; шууд гэрээ хурдан ч үнэтэй, аудитын зөрчлийн эрсдэл өндөр "
      + "(Пуассон, λ = 0.15 + 0.9·шууд − 0.006·ил тод). Жилийн эцэст зарцуулаагүй төсөв дараа жилийн хязгаарыг бууруулна.</p>"
      + "<p><b>Зорилтын биелэлт</b> = min(гарц, зорилт)/эрэлт — амбицгүй зорилт өндөр «биелэлт» харагдуулах ч оноо өгөхгүй (Кэмпбеллийн хууль).</p>",
    steps: ["Зүйл ангийн төсөв, орон тоог дээд хязгаарт багтаан тохируулна.", "Цахимжуулалтын төсөл ба худалдан авалтын аргыг сонгоно.", "Гүйцэтгэлийн зорилт ба ил тод байдлыг тавьж «Улирлыг явуулах» дарна.",
      "Онооны самбар, графикаар жишиг агентлагуудтай харьцуулна.", "«Буцаах»-аар өөр шийдвэр туршина.", "8 улирлыг дуусгаж дүгнэлтийг уншина."],
    params: [{ k: "sal", n: "Цалин", u: "сая ₮", min: 300, max: 900, step: 10, v: 600 }, { k: "ops", n: "Урсгал зардал", u: "сая ₮", min: 50, max: 300, step: 5, v: 150 },
      { k: "cap", n: "Хөрөнгө оруулалт", u: "сая ₮", min: 0, max: 300, step: 10, v: 50 }, { k: "trn", n: "Сургалт", u: "сая ₮", min: 0, max: 100, step: 5, v: 20 },
      { k: "it", n: "Мэдээллийн технологи", u: "сая ₮", min: 0, max: 200, step: 10, v: 40 }, { k: "staff", n: "Орон тоо", u: "хүн", min: 30, max: 80, step: 1, v: 50 },
      { k: "dig", n: "Цахимжуулалтын төсөл", opts: [["none", "Хийхгүй"], ["start", "Эхлүүлэх (120 сая ₮/улирал)"], ["fast", "Хурдасгах (220 сая ₮/улирал)"]], v: "none" },
      { k: "proc", n: "Худалдан авалтын арга", opts: [["open", "Нээлттэй тендер"], ["direct", "Шууд гэрээ"]], v: "open" },
      { k: "tgt", n: "Гүйцэтгэлийн зорилт", u: "мянга үйлчилгээ", min: 2, max: 12, step: 0.5, v: 6 }, { k: "tr", n: "Ил тод байдал", u: "%", min: 0, max: 100, step: 10, v: 50 },
      { k: "kpi", n: "Графикийн үзүүлэлт", opts: KP.map((q) => [q.k, q.n]), v: "cum" }],
    actions: R0.actions,
    chart: { x: "Улирал (1–8)", y: "Хуримтлагдсан оноо", type: "both", series: AG.TN.map((n, i) => ({ n, c: BIZ.TEAM[i] })), xr: [1, AG.N] },
    cols: ["Улирал", "Зарцуулалт, сая₮", "Орон тоо", "Цахим", "Худалдан авалт", "Зорилт, мян", "Гарц", "Биелэлт, %", "Ханамж", "Зөрчил", "Нэгж, мян₮"],
    view: B.stage(15.4, 6.6, { h: 6.4 }),
    reset() { G.reset(seed0()); draw(true); },
    onParam(k) { if (k === "kpi") { R0.chart(kpiOf()); X.step(3); } else { X.step(k === "dig" || k === "proc" ? 1 : k === "tgt" || k === "tr" ? 2 : 0); ui(); } },
    onAction(k) {
      if (k === "go") { if (G.done) { X.note("8 улирал дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const o = G.play(dec())[0]; X.step(2); X.step(3); if (G.done) X.step(5); draw(false);
        X.note(`${G.t}-р улирал: гарц ${nfi(o.out)}, биелэлт ${pct(o.att, 0)}, ханамж ${nf(o.sat, 0)}, байр ${G.rank("cum").indexOf(0) + 1}/3`); }
      else if (k === "undo") { if (!G.undo()) { X.note("Буцаах улирал алга"); return; } X.step(4); draw(true); }
      else if (k === "new") { G.reset(seed0()); draw(true); }
    },
    read() { const o = G.out()?.[0], q = G.world.tm[0]; return [["Улирал", `${G.t} / ${AG.N}`], ["Хуримтлагдсан оноо", nf(q.cum * 100, 1)], ["Гарц", o ? nfi(o.out) : "—"], ["Биелэлт (амбицаар)", o ? pct(o.att, 0) : "—"],
      ["Сэтгэл ханамж", o ? nf(o.sat, 0) : "—"], ["Нэгж өртөг", o ? nfi(o.unit) : "—", "мян ₮"], ["Аудитын оноо", nf(Math.max(0, 100 - 12 * q.viol), 0)], ["Байр", G.t ? `${G.rank("cum").indexOf(0) + 1} / 3` : "—"]]; },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(true); else R0.chart(kpiOf()); },
  };
};
M.agency.model = { AG, fix: agFix, init: agInit, ai: agAI, step: agStep };

BIZ.engine("pad", M);
})();
