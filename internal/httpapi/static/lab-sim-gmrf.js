/* surgalt.mn — лабораторийн хөдөлгүүр «gmrf»: геоморфологи — голын үйл ажиллагаа ба газрын гадаргын хувьсал (SGGeoKit дээр).
   valley  — V хөндий: суурь түвшин (нуур) доогуур бол эргэлтийн цэг (knickpoint) өгсөж хөндий гүнзгийрнэ, хажуу ухарна; хөндлөн ба уртааш
             профиль, хотойлтын индекс; цаг хугацааны гулсуур 0–1 сая жил (streamPower + diffuse + erodeThermal, кадрт хэсэгчлэн).
   canyon  — Хавцал: өргөгдлийн дор антецедент гол зүсэнэ; давхарга бүрт өөр K ба налуугийн босго (хатуу — цохио, зөөлөн — налуу) → шатлалт
             хажуу; геологийн хөндлөн зүсэлт, зүсэлтийн хурд E = U − Δz/Δt, тогтвортой төлөв (E ≈ U).
   erosion — Өгөршил ба элэгдэл: физик (хөлдөлт-гэсэлт) ба химийн өгөршил (Пельтьегийн бүс), ус, салхи, мөс, таталцлын элэгдлийн хурдыг
             чулуулаг, налуу, ургамалжилт, уур амьсгалаас; туршилтын талбай, элэгдлийн шон (erodeHydro, erodeThermal, diffuse).
   fluvial — Лабораторийн суваг (flume): насос, гидрометрийн эргүүлэг (v = a + b·N), ёроолын хурдас; Хьюлстремийн муруй дээр элэгдэх, зөөгдөх,
             тунах бүс; ёроолын ачааны хавх ба жинлэгдэх ачааны дээж (Роузын тоо, Фергюсон–Черчийн тунах хурд).
   depo    — Тунах цилиндр: Стоксын хууль (температур → зуурамтгай чанар), Рейнольдсын тоо, холимог дээжийн ангилагдал ба давхарлал, давстай
             усны флокуляц; нуурын саван дахь хурдасны тархалт (L = U·h / w).
   delta   — Дельта: хурдасны хэсгүүдийг сувгаар чиглүүлэх бууруулсан загвар — амсрын далан, салаа, далан (levee); давалгаа (эргийн диффуз),
             түрлэг (эрэгт перпендикуляр сунгалт); Галловейн гурвалжин — сэрвээ, нуман, хошуу, түрлэгийн; ангиллаа таамаглаж шалгана.
   terrace — Голын дэнж: хөндлөн огтлолын загвар (хажуугийн шилжилт, огтлол, дүүрэлт, налуугийн диффуз) + 3D хөндий; суурь түвшний уналт,
             өргөгдөл, уур амьсгалын мөчлөг; дэнжийн өндөр ба нас (OSL дээж), огтлолын хурд.
   evol    — Гадаргын хувьсал: өргөгдөл + голын элэгдэл + налуугийн диффуз (landEvo), 0–5 сая жил; тогтвортой төлөв, гипсометрийн муруй ба интеграл,
             Дэвисийн шат, өргөгдөл зогссоны дараах изостаз.
   Загварын коэффициент (K, κ, элэгдлийн томьёо) — «сургалтын утга»; g, ρ, μ(T) (Фогель), Стокс, Фергюсон–Черч — лавлах томьёо. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE; if (!KIT || !BIZ || !T) return;
const { clamp, lerp, nf, pack, seed0, tx, panel } = KIT, { rx, hash } = BIZ;
const { noise, grid, gstats, fill, d8, acc, streamPower, diffuse, erodeThermal, erodeHydro, landEvo, lut, h2r, D8 } = GK;
const D2R = Math.PI / 180, R2D = 180 / Math.PI, SQ2 = Math.SQRT2, DL = D8.map(([a, b]) => (a && b ? SQ2 : 1));

/* ---------- нийтлэг ---------- */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const arr = (v, n) => (Array.isArray(v) ? v.slice(-n) : []);
const ok = (b) => (b ? "✓" : "✗");
const ka = (y) => nf(y / 1000, Math.abs(y) < 1e4 ? 1 : 0);
const thin = (a, n) => BIZ.thin(a, n);
const LEL = lut("elev"), hyp = (lo, rng) => (z) => { const q = Math.round(clamp((z - lo) / (rng || 1), 0, 1) * 219) * 3; return [LEL[q], LEL[q + 1], LEL[q + 2]]; };
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const WATER = [46, 128, 222];

// mkRun — алхамчилсан загвар: алхам бүрийн Grid-ийн хуулбар (цаг хугацааны гулсуурт), кадрт ≤ ms мс; s-р алхам нь (seed, параметр)-ээс тодорхойлогдоно
function mkRun(o) {
  const R = { g: null, fr: [], ex: [], done: 0 };
  const one = () => { o.step(R.g, R.done); R.done++; R.fr.push(Float32Array.from(R.g.a)); if (o.extra) R.ex.push(o.extra(R.g, R.done)); };
  R.start = () => { R.g = o.init(); R.fr = [Float32Array.from(R.g.a)]; R.ex = o.extra ? [o.extra(R.g, 0)] : []; R.done = 0; };
  R.work = (ms) => { if (R.done >= o.n) return; const t0 = performance.now(); do one(); while (R.done < o.n && performance.now() - t0 < ms); };
  R.sync = (upto) => { while (R.done < Math.min(upto, o.n)) one(); };
  return R;
}
// evo — mkRun + цаг хугацааны гулсуур (X.p[o.tk], 1 нэгж = o.tu жил) + «Хугацааг гүйлгэх» + G.terrain (дэлгэц ≤ 10 Гц, тооцоо ≤ 8 мс/кадр)
function evo(X, G, o) {
  const P = X.p, g10 = KIT.gate(10), E = { run: null, T: null, dg: grid(o.w, o.h, 0, o.cell), shown: -1, need: true, play: false, hx: 0, key: "" };
  const tmax = o.n * o.dt / o.tu, idxOf = (v) => Math.round(clamp(+v, 0, tmax) * o.tu / o.dt);
  E.tmax = tmax;
  E.idx = () => Math.min(E.run.done, idxOf(P[o.tk]));
  E.lag = () => idxOf(P[o.tk]) > E.run.done;
  E.restart = (key) => { E.run = mkRun(o); E.run.start(); E.shown = -1; E.need = true; E.key = key; };
  E.build = () => { const hx = +P.hx; if (E.T && E.hx === hx) return; E.T?.dispose(); E.hx = hx; E.dg.a.set(E.run.fr[E.idx()]); o.pre?.(E.dg, E.idx());
    E.T = G.terrain(E.dg, { size: o.size || 10, hx, at: o.at || [0, 0, 0.1], color: o.color, sea: o.sea ? o.sea() : null, tag: o.tag, zref: o.zref ? o.zref() : undefined }); E.T.g.updateMatrixWorld(true);
      o.built?.(E.T); E.need = true; };
  E.show = (s) => { E.shown = s; E.need = false; E.dg.a.set(E.run.fr[s]); o.pre?.(E.dg, s); E.T.set(E.dg); o.show(E.dg, s); };
  E.setPlay = (on) => { E.play = !!on; if (on && idxOf(P[o.tk]) >= o.n) X.setParam(o.tk, 0); X.act("play", { n: on ? "Зогсоох" : "Хугацааг гүйлгэх", icon: on ? "pause" : "play", on: !!on }); };
  E.tick = (dt) => {
    dt = clamp(dt, 0, 0.05); const t0 = performance.now(), due = g10(dt);
    if (E.play) { let v = Math.min(tmax, +P[o.tk] + tmax / (o.secs || 14) * dt); v = Math.min(v, E.run.done * o.dt / o.tu); X.setParam(o.tk, +v.toFixed(4)); if (v >= tmax) E.setPlay(false); }
    const s = E.idx(); if (due && (s !== E.shown || E.need)) E.show(s);
    if (E.run.done < o.n) E.run.work(Math.max(1, 7 - (performance.now() - t0)));
  };
  E.sync = () => { E.run.sync(idxOf(P[o.tk])); E.show(E.idx()); };
  return E;
}
// хөндлөн профиль: ёроол (lo…hi доторх хамгийн нам цэг), ирмэг (налуу < 5° ба ёроолоос ≥ 2 м, эсвэл уруудаж эхэлсэн), гүн, өргөн, хажуугийн налуу
function xsec(z, cell, lo, hi) {
  let i0 = lo; for (let i = lo; i <= hi; i++) if (z[i] < z[i0]) i0 = i;
  const rim = (dir) => { let i = i0; for (let n = 0; n < z.length; n++) { const q = i + dir; if (q < 0 || q >= z.length) return i; const s = (z[q] - z[i]) / cell;
    if (s < 0 || (s < 0.087 && z[i] - z[i0] > 2)) return i; i = q; } return i; };
  const rL = rim(-1), rR = rim(1), sl = (r) => Math.atan((z[r] - z[i0]) / (Math.max(1, Math.abs(r - i0)) * cell)) * R2D;
  return { i0, rL, rR, z0: z[i0], depth: Math.max(0, Math.min(z[rL], z[rR]) - z[i0]), width: (rR - rL) * cell, slope: (sl(rL) + sl(rR)) / 2 };
}
// гол суваг: jOut мөрийн хамгийн их хуримтлалтай нүднээс дээш хамгийн их хуримтлалтай донороор → эхээс амсар хүртэлх нүднүүд
function mainPath(g, jOut) {
  const f = fill(g), dir = d8(f), A = acc(f, dir).a, { w, h } = g; let k = jOut * w, best = -1;
  for (let i = 0; i < w; i++) { const q = jOut * w + i; if (A[q] > best) { best = A[q]; k = q; } }
  const path = [k];
  for (let s = 0; s < w * h; s++) { const ci = k % w, cj = (k / w) | 0; let nb = -1, nv = 1.5;
    for (let q = 0; q < 8; q++) { const ii = ci + D8[q][0], jj = cj + D8[q][1]; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const n = jj * w + ii;
      if (dir[n] === ((q + 4) & 7) && A[n] > nv) { nv = A[n]; nb = n; } }
    if (nb < 0) break; path.push(nb); k = nb; }
  return { path: path.reverse(), A };
}
// уртааш профиль [[зай м, z]], хотойлтын индекс (0 — шулуун, > 0 — хотгор), эргэлтийн цэг (хамгийн их уналт)
function longProf(g, path) {
  const { w } = g, lp = []; let d = 0;
  for (let q = 0; q < path.length; q++) { const k = path[q]; if (q) { const a = path[q - 1]; d += (a % w !== k % w && ((a / w) | 0) !== ((k / w) | 0) ? SQ2 : 1) * g.cell; } lp.push([d, g.a[k]]); }
  const n = lp.length, Lp = n ? lp[n - 1][0] : 0, z0 = n ? lp[0][1] : 0, z1 = n ? lp[n - 1][1] : 0; let ar = 0, kq = -1, ks = 0;
  for (let q = 1; q < n; q++) { const [da, za] = lp[q - 1], [db, zb] = lp[q], ca = z0 + (z1 - z0) * da / (Lp || 1), cb = z0 + (z1 - z0) * db / (Lp || 1); ar += ((ca - za) + (cb - zb)) / 2 * (db - da); }
  for (let q = 2; q < n - 4; q++) { const s = (lp[q - 2][1] - lp[q + 2][1]) / Math.max(1, lp[q + 2][0] - lp[q - 2][0]); if (s > ks) { ks = s; kq = q; } }
  return { lp, L: Lp, conc: Lp > 0 && z0 - z1 > 1 ? 2 * ar / (Lp * (z0 - z1)) : 0, kq, ks, kd: kq >= 0 ? Lp - lp[kq][0] : 0 };
}
// хажуугийн самбар дээрх жижиг хүснэгт
function info(c, x, y, w, h, title, rows) {
  const y0 = panel(c, x, y, w, h, { t: title, s: 20 }), lh = Math.min(31, (y + h - y0 - 6) / Math.max(1, rows.length));
  rows.forEach(([k, v, hl], q) => { const yy = y0 + lh * (q + 0.5); tx(c, k, x + 14, yy, { s: 16, w: 600, c: "#475569", max: w * 0.56 });
    tx(c, v, x + w - 14, yy, { s: 17, w: 800, c: hl || "#0f172a", a: "right", max: w * 0.42 }); });
}
const bgB = (bd, title) => { const c = bd.ctx; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, bd.cw, bd.ch); tx(c, title, 22, 26, { s: 23, w: 800, c: "#1e3a8a", max: bd.cw - 44 }); return c; };
// хувьсах налуугийн босготой нуралт (erodeThermal-ийн хувилбар: нүд бүрт өөр tan)
const SCR = {};
function talusL(g, tal, it = 2) {
  const { w, h, a } = g, c = g.cell, N = w * h, dl = SCR.t && SCR.t.length >= N ? SCR.t : (SCR.t = new Float32Array(N));
  for (let r = 0; r < it; r++) {
    dl.fill(0, 0, N);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = j * w + i, z = a[k], tl = tal(k); let tot = 0, mx = 0;
      for (let q = 0; q < 8; q++) { const ii = i + D8[q][0], jj = j + D8[q][1]; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const ex = z - a[jj * w + ii] - tl * DL[q] * c;
        if (ex > 0) { tot += ex; if (ex > mx) mx = ex; } }
      if (!tot) continue; const mv = 0.25 * mx; dl[k] -= mv;
      for (let q = 0; q < 8; q++) { const ii = i + D8[q][0], jj = j + D8[q][1]; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const n = jj * w + ii, ex = z - a[n] - tl * DL[q] * c;
        if (ex > 0) dl[n] += mv * ex / tot; }
    }
    for (let k = 0; k < N; k++) a[k] += dl[k];
  }
}
const camT = (K, w, h, ty, tz = -0.4) => K.view({ w, h, target: [0, K.small ? ty + 1.2 : ty, tz], dir: [0, 0.95, 1] });

const M = {};

/* ======================= valley — V хөндийн үүсэл ======================= */
M.valley = (X, K, B, G) => {
  const LOW = G.low, W = LOW ? 65 : 97, H = LOW ? 44 : 65, CELL = LOW ? 75 : 50, DT = 5000, NS = 200, JO = 3;
  const RK = { soft: ["Сул хурдас", 8e-6], sand: ["Элсэн чулуу", 3e-6], gran: ["Боржин", 1.2e-6] }, RKO = Object.keys(RK), XRC = ["#f97316", "#16a34a", "#7c3aed"];
  const P = X.p, st = { seed: seed0(), log: [], xr: [], seenL: 0 };
  let mt = { t: 0, depth: 0, width: 0, slope: 0, wd: 0, conc: 0, kd: 0, grad: 0, dist: 0 }, ACC = null, path = [], lpr = null, lp0 = [], river = null, cut = null, mk = [], hy = hyp(0, 1), ck = "";
  const color = (z, i, j) => { const c = hy(z), a = ACC ? ACC[j * W + i] : 0; if (a < 160) return c; return mixc(c, WATER, clamp(0.4 + Math.log10(a / 160) * 0.35, 0.4, 0.92)); };
  const lake = (g) => { const b = +P.base - 2; for (let k = 0; k < 3 * W; k++) if (g.a[k] > b) g.a[k] = b; };
  const jSt = () => Math.round(H - 2 - (H - 3 - JO) * +P.st / 100);
  function init() {
    const N = noise(hash(st.seed, 11)), g = grid(W, H, 0, CELL), ph = (st.seed % 97) / 15;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const v = j / (H - 1), x = i * CELL / 3840, y = j * CELL / 3840, cx = (W - 1) / 2 + W / 24 * Math.sin(v * 5 + ph), d = Math.abs(i - cx) * CELL;
      g.a[j * W + i] = 340 + 80 * v + 0.018 * d - 10 * Math.exp(-((d / 80) ** 2)) + 6 * N.fbm(x * 3, y * 3, { oct: 4 });
    }
    lake(g); return g;
  }
  const step = (g) => { streamPower(g, { K: RK[P.rock][1], m: 0.5, n: 1, U: 0, dt: DT }); diffuse(g, +P.kap, DT); erodeThermal(g, { talus: 0.6, it: 2 }); lake(g); };
  const bd = G.board(1024, 400, { w: 9.5, at: [0, 0, -4.15], tilt: -0.12, title: "Хөндийн хөндлөн огтлол" });
  const lbK = K.label("Эргэлтийн цэг", [0, -9, 0], { wide: true }), lbS = K.label("Огтлол", [0, -9, 0]);
  const E = evo(X, G, { w: W, h: H, cell: CELL, dt: DT, n: NS, tk: "t", tu: 1000, init, step, color, sea: () => +P.base - 1,
    tag: "Голын хөндийн загвар — цаг хугацааны гулсуураар хувьслыг ажиглана",
    built(T) { river = T.line([[W >> 1, 0], [W >> 1, 1]], "#38bdf8", { max: 150, r: 0.028, glow: true }); cut = T.line([[0, 0], [1, 0]], "#f8fafc", { max: W, r: 0.011, glow: true });
      mk = [T.mark(0, 0, "#f59e0b", 0.7), T.mark(0, 0, "#f59e0b", 0.7), T.mark(0, 0, "#ef4444", 0.9)]; },
    pre(g) { const m = mainPath(g, JO); ACC = m.A; path = m.path; },
    show: (g, s) => measure(g, s) });
  const key = () => [st.seed, P.rock, P.base, P.kap, LOW ? 1 : 0].join("|");
  function restart() { hy = hyp(+P.base - 10, 470 - +P.base); st.xr = []; E.restart(key()); const g0 = grid(W, H, 0, CELL); g0.a.set(E.run.fr[0]); lp0 = longProf(g0, mainPath(g0, JO).path).lp.map(([d,
    z]) => [d / 1000, z]);
    E.build(); if (E.T) E.T.sea(+P.base - 1); }
  function rowOf(fr, js) { const r = new Float32Array(W); for (let i = 0; i < W; i++) r[i] = fr[js * W + i]; return r; }
  function measure(g, s) {
    const js = jSt(), row = rowOf(g.a, js), pc = path.find((k) => ((k / W) | 0) === js), ic = pc != null ? pc % W : W >> 1;
    const x = xsec(row, CELL, Math.max(0, ic - 5), Math.min(W - 1, ic + 5)); lpr = longProf(g, path);
    const q = path.indexOf(pc), lp = lpr.lp, a = lp[Math.max(0, q - 3)], b = lp[Math.min(lp.length - 1, q + 3)];
    mt = { t: s * DT, depth: x.depth, width: x.width, slope: x.slope, wd: x.width / Math.max(1, x.depth), conc: lpr.conc, kd: lpr.kd / 1000,
      grad: q >= 0 && a && b && b[0] > a[0] ? (a[1] - b[1]) / (b[0] - a[0]) * 1000 : 0, dist: q >= 0 ? lp[q][0] / 1000 : 0, x, js, row };
    const T = E.T; river.set(thin(path.map((k) => [k % W, (k / W) | 0]), 150)); cut.set(Array.from({ length: W }, (_, i) => [i, js]));
    T.place(mk[0], x.rL, js); T.place(mk[1], x.rR, js); const kk = lpr.kq >= 0 ? path[lpr.kq] : -1; mk[2].visible = kk >= 0 && lpr.ks > 0.04;
    if (kk >= 0) { T.place(mk[2], kk % W, (kk / W) | 0); const p = T.c2w(kk % W, (kk / W) | 0, 0.55); lbK.at([p.x, p.y, p.z]); lbK.set(`Эргэлтийн цэг · ${nf(lpr.ks * 100, 0)} %`); } lbK.show(mk[2].visible);
    const p2 = T.c2w(W - 1, js, 0.35); lbS.at([p2.x, p2.y, p2.z]);
    board(); chart();
  }
  function board() {
    const c = bgB(bd, `Хөндлөн огтлол — эхээс ${nf(mt.dist, 2)} км · t = ${ka(mt.t)} мян. жил`), x = mt.x, cw = bd.cw, ch = bd.ch;
    const S = [{ pts: Array.from(mt.row, (z, i) => [(i - x.i0) * CELL / 1000, z]), c: "#7c4a26", w: 4, fill: true, n: "Одоо" }];
    st.xr.forEach((t, q) => { const f = E.run.fr[Math.round(t * 1000 / DT)]; if (f) S.push({ pts: Array.from(rowOf(f, mt.js), (z, i) => [(i - x.i0) * CELL / 1000, z]), c: XRC[q % 3], w: 2.5, dash: [9, 6],
      n: `${nf(t, 0)} мян. жил` }); });
    KIT.plot(c, 10, 44, cw * 0.66, ch - 50, S, { s: 17, xl: "Голоос зай, км", yl: "Өндөр, м", lines: [{ y: +P.base, c: "#2563eb", n: "Суурь түвшин" }] });
    const shape = mt.depth < 15 ? "гүехэн суваг" : mt.wd < 6 ? "V хэлбэр" : mt.wd < 14 ? "өргөн V" : "U/тэгш ёроол";
    info(c, cw * 0.685, 44, cw * 0.305, ch - 52, "Хэмжилт", [["Гүн", nf(mt.depth, 0) + " м"], ["Өргөн", nf(mt.width, 0) + " м"], ["Хажуу", nf(mt.slope, 1) + "°"],
      ["Өргөн/гүн", nf(mt.wd, 1)], ["Хэлбэр", shape, "#b45309"], ["Эргэлтийн цэг", nf(mt.kd, 2) + " км"]]);
    bd.dirty();
  }
  function chart() {
    if (P.chart === "l") {
      if (ck !== "l") { ck = "l"; X.chartCfg({ x: "Эхээс зай, км", y: "Өндөр, м", series: [{ n: "Одоогийн уртааш профиль", c: "#2563eb" }, { n: "Анхны (t = 0)", c: "#94a3b8" }] }); }
      X.plotSet(0, thin(lpr.lp.map(([d, z]) => [+(d / 1000).toFixed(3), +z.toFixed(1)]), 120)); X.plotSet(1, thin(lp0, 120));
    } else {
      const k = "x" + st.xr.join(","), xs = (f) => Array.from(rowOf(f, mt.js), (z, i) => [+((i - mt.x.i0) * CELL / 1000).toFixed(3), +z.toFixed(1)]);
      if (ck !== k) { ck = k; X.chartCfg({ x: "Голоос зай, км", y: "Өндөр, м", series: [{ n: `Одоо`, c: "#7c4a26" }].concat(st.xr.map((t, q) => ({ n: `${nf(t, 0)} мян. жил`, c: XRC[q % 3] }))) }); }
      X.plotSet(0, xs(E.dg.a)); st.xr.forEach((t, q) => { const f = E.run.fr[Math.round(t * 1000 / DT)]; X.plotSet(q + 1, f ? xs(f) : []); });
    }
  }
  function score() {
    const Lg = st.log, by = {}; for (const r of Lg) (by[r[0] + "|" + r[1]] ||= []).push(r);
    const g3 = Object.values(by).find((a) => new Set(a.map((r) => r[2])).size >= 3 && a.slice().sort((p, q) => p[2] - q[2]).every((r, i, s) => !i || r[3] >= s[i - 1][3] - 2));
    const c1 = !!g3, c2 = !!st.seenL && Lg.some((r) => r[6] > 0.1);
    const late = Lg.filter((r) => r[2] >= 4e5), bases = {}; for (const r of late) (bases[r[0]] ||= {})[r[1]] = Math.max(bases[r[0]]?.[r[1]] ?? 0, r[3]);
    const bb = Object.values(bases).find((o) => Object.keys(o).length >= 2), c3 = !!bb && (() => { const ks = Object.keys(bb).map(Number).sort((a, b) => a - b); return bb[ks[0]] > bb[ks[ks.length - 1]]; })();
    const c4 = new Set(Lg.map((r) => r[0])).size >= 2, c5 = Lg.some((r) => r[4] >= 15 && r[5] < 8);
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0);
    const t1 = g3 ? ` — ${g3.slice().sort((p, q) => p[2] - q[2]).map((r) => `${ka(r[2])} мян. жил: ${nf(r[3], 0)} м`).join(", ")}` : "";
    const t3 = bb ? ` — ${Object.entries(bb).map(([b, d]) => `суурь ${b} м: гүн ${nf(d, 0)} м`).join(", ")}` : "";
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг хувилбарт 3 ба түүнээс олон хугацаанд хөндий гүнзгийрснийг бүртгэсэн (25)${t1}<br>` +
      `${ok(c2)} Уртааш профилийг харж, хотгор (хотойлт > 0.1) профиль үүссэнийг бүртгэсэн (20)<br>${ok(c3)} Суурь түвшин доогуур бол хөндий гүн болохыг ≥ 400 мян. жилд харьцуулсан (20)${t3}<br>` +
      `${ok(c4)} 2 ба түүнээс олон чулуулагт харьцуулсан (15)<br>${ok(c5)} V хэлбэр (хажуу ≥ 15°, өргөн/гүн < 8)-ийг хэмжсэн (20)<br>` +
      `Лавлах: голын элэгдэл E = K·A<sup>m</sup>·S<sup>n</sup> (m ≈ 0.5, n ≈ 1); хажуу нь нуралтын босго (≈ 30°) хүртэл эгцэрч V хэлбэр үүснэ, суурь түвшин бол элэгдлийн доод хил.`);
    X.step(5);
  }
  const lagRow = () => (E.lag() ? [["Тооцоолж байна", nf(E.run.done / NS * 100, 0), "%"]] : []);
  return {
    title: "Хөндийн үүсэл: V хөндий, уртааш профиль, суурь түвшин",
    goal: "Өндөрлөгийг зүсэн урсах голын <b>хөндий гүнзгийрч, хажуу ухрах</b>-ыг 1 сая жилийн загвараар ажиглах; хөндийн <b>хөндлөн профиль</b>-ийг (гүн, өргөн, налуу) " +
      "хэд хэдэн хугацаанд хэмжиж харьцуулах; голын <b>уртааш профиль</b>, эргэлтийн цэг (knickpoint)-ийн өгсөлт, <b>суурь түвшин</b> ба чулуулгийн нөлөөг тогтоох.",
    kit: ["Өндөрлөг ба нуурын загвар (DEM, 50 м нүд)", "Голын элэгдлийн загвар (stream power)", "Налуугийн диффуз ба нуралт", "Цаг хугацааны гулсуур (0–1 сая жил)", "Хөндлөн огтлолын самбар, хэмжилтийн шон"],
    theory: "<b>Голын зүсэлт:</b> ∂z/∂t = −K·A<sup>m</sup>·S<sup>n</sup> (A — ус хурах талбай, S — уналт). Суурь түвшин (нуур, далай) — гол түүнээс доош зүсэхгүй. " +
      "Суурь түвшин бууравал амсарт уналт ихсэж <b>эргэлтийн цэг</b> үүсэн дээш өгсөнө.<br><b>V хөндий:</b> гол ёроолоо зүсэхэд хажуу нь нуралт, гулсалт, налуугийн диффуз " +
      "(∂z/∂t = κ∇²z)-ээр ухарч, эгц V хэлбэр (налуу ≈ нуралтын босго 30°) үүснэ. Цаг хугацаа өнгөрөх тусам уналт багасч, уртааш профиль <b>хотгор</b> (тэгширсэн) болно.<br>" +
      "<b>Хотойлтын индекс</b> = 2·(хөвч ба профилийн хоорондох талбай)/(L·ΔZ): 0 — шулуун, 0.3–0.6 — тэгширсэн гол. K, κ — сургалтын утга.",
    safety: "Хээрийн хэмжилтэд эгц хөндийн хажуу, нуралттай ирмэгээс хол байж, голыг гатлахдаа гүн, хурдыг шалгана. Үерийн үед хөндийн ёроолд байрлахгүй.",
    steps: ["Хугацааг 0 → 1000 мян. жил хүртэл гүйлгэж (эсвэл гулсуураар) хөндий гүнзгийрэхийг ажиглана.", "Ижил газарт 3 ба түүнээс олон хугацаанд «Хэмжилт бүртгэх».",
      "«График: уртааш профиль»-д шилжиж хотойлт, эргэлтийн цэгийг уншина.", "Суурь түвшинг өөрчилж (жишээ нь 300 → 100 м) дахин хэмжинэ.", "Чулуулгийг сольж харьцуулна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "rock", n: "Чулуулаг (элэгдэмтгий байдал K)", opts: RKO.map((k) => [k, RK[k][0]]), v: "sand" },
      { k: "base", n: "Суурь түвшин (нуурын түвшин)", u: "м", min: 50, max: 350, step: 25, v: 150 },
      { k: "kap", n: "Налуугийн диффуз κ", u: "м²/жил", min: 0.005, max: 0.1, step: 0.005, v: 0.02 },
      { k: "t", n: "Хугацаа", u: "мян. жил", min: 0, max: 1000, step: 5, v: 400 },
      { k: "st", n: "Хөндлөн огтлол: эхээс амсар руу", u: "%", min: 10, max: 90, step: 5, v: 55 },
      { k: "chart", n: "График", opts: [["x", "Хөндлөн профиль"], ["l", "Уртааш профиль"]], v: "x" },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 5, step: 0.5, v: 2.5 },
    ],
    actions: [{ k: "play", n: "Хугацааг гүйлгэх", icon: "play" }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Голоос зай, км", y: "Өндөр, м", type: "line", series: [{ n: "Одоо", c: "#7c4a26" }] },
    cols: ["Чулуулаг", "Суурь, м", "t, мян. жил", "Гүн, м", "Өргөн, м", "Хажуу, °", "Өргөн/гүн", "Хотойлт"],
    view: camT(K, 12.5, 10.5, 1.2, -0.2),
    reset() { st.seed = seed0(); st.log = []; st.seenL = 0; X.clearRows(); X.result(null); E.setPlay(false); restart(); E.show(E.idx()); },
    onParam(k) {
      if (k === "rock" || k === "base" || k === "kap") { restart(); X.step(k === "base" ? 3 : k === "rock" ? 4 : 0); }
      else if (k === "hx") E.build();
      else if (k === "t") X.step(0);
      else if (k === "chart") { if (P.chart === "l") { st.seenL = 1; X.step(2); } E.need = true; }
      else E.need = true;
    },
    onAction(k) {
      if (k === "play") E.setPlay(!E.play);
      else if (k === "rec") {
        if (E.lag()) { X.note("Энэ хугацааны тооцоо дуусаагүй байна — түр хүлээнэ үү", true); return; }
        X.row([RK[P.rock][0], nf(+P.base, 0), ka(mt.t), nf(mt.depth, 0), nf(mt.width, 0), nf(mt.slope, 1), nf(mt.wd, 1), nf(mt.conc, 2)]);
        st.log.push([P.rock, +P.base, mt.t, +mt.depth.toFixed(1), +mt.slope.toFixed(1), +mt.wd.toFixed(2), +mt.conc.toFixed(3), +P.st]); if (st.log.length > 40) st.log.shift();
        const tk = Math.round(mt.t / 1000); if (!st.xr.includes(tk) && tk > 0) { st.xr.push(tk); if (st.xr.length > 3) st.xr.shift(); }
        E.need = true; X.note(`Бүртгэв: ${ka(mt.t)} мян. жил — гүн ${nf(mt.depth, 0)} м`); X.step(1);
      }
      else if (k === "new") { st.seed = seed0(); restart(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick: (dt) => E.tick(dt),
    read: () => [["Хугацаа", ka(mt.t), "мян. жил"], ["Хөндийн гүн", nf(mt.depth, 0), "м"], ["Хөндийн өргөн (ирмэгээр)", nf(mt.width, 0), "м"], ["Хажуугийн дундаж налуу", nf(mt.slope, 1), "°"],
      ["Өргөн / гүн", nf(mt.wd, 1)], ["Голын уналт (огтлолд)", nf(mt.grad, 1), "‰"], ["Уртааш профилийн хотойлт", nf(mt.conc, 2)], ["Эргэлтийн цэг (амсраас)", nf(mt.kd, 2), "км"]].concat(lagRow()),
    busy: () => E.play,
    snap: () => pack({ seed: st.seed, log: st.log, xr: st.xr, seenL: st.seenL }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [oneOf(r[0], RKO, "sand"), num(r[1], 0, 1000, 150), num(r[2], 0, 1e6, 0), num(r[3], -1e4, 1e4, 0),
        num(r[4], 0, 90, 0), num(r[5], 0, 1e4, 0), num(r[6], -2, 2, 0), num(r[7], 0, 100, 50)]);
      st.seenL = s.seenL ? 1 : 0; if (sd !== st.seed) st.seed = sd;
      if (key() !== E.key) restart();
      st.xr = arr(s.xr, 3).map((v) => Math.round(num(v, 0, 1000, 0) / 5) * 5); ck = ""; E.sync();
    },
    dispose() {},
  };
};

/* ======================= canyon — хавцлын үүсэл ======================= */
M.canyon = (X, K, B, G) => {
  const LOW = G.low, W = LOW ? 65 : 97, H = LOW ? 44 : 65, CELL = LOW ? 60 : 40, DT = 5000, NS = 200, JO = 3, TH = 45, ZT = 150, KS = 5e-5, NL = 12;
  const LAY = [["Шохойн чулуу", 1, "#c9b48f"], ["Шаварлаг занар", 0, "#9c5b3b"], ["Элсэн чулуу", 1, "#c8763e"], ["Алевролит", 0, "#8a5640"], ["Доломит", 1, "#b9a07a"], ["Аргиллит", 0, "#6e4536"]];
  const BASE = ["Боржин (суурь)", 2, "#6b6470"], LRGB = LAY.map((l) => h2r(l[2])), BRGB = h2r(BASE[2]);
  const layOf = (zr) => { const k = Math.floor((ZT - zr) / TH); return k < 0 ? 0 : k >= NL ? -1 : k; };
  const lay = (k) => (k < 0 ? BASE : LAY[k % 6]), hard = (k) => lay(k)[1], Kf = (h, c) => (h === 2 ? 0.5 / c : h ? 1 / c : 1);
  const P = X.p, st = { seed: seed0(), log: [] }, ZB = new Float32Array(W * H), LI = new Int8Array(W * H), TAL = [0.6, 0.6, 0.7];
  let mt = { t: 0, depth: 0, E: 0, zt: 0, bench: 0, nl: 0, row: new Float32Array(W), ic: W >> 1, R: 10, lays: [] }, ACC = null, path = [], tS = 0, river = null, cut = null, ck = "";
  const color = (z, i, j) => { const k = layOf(z - +P.U / 1000 * tS), c = k < 0 ? BRGB : LRGB[k % 6], a = ACC ? ACC[j * W + i] : 0;
    return a < 160 ? c : mixc(c, WATER, clamp(0.45 + Math.log10(a / 160) * 0.3, 0.45, 0.9)); };
  const lake = (g) => { for (let k = 0; k < 3 * W; k++) g.a[k] = -2; };
  const jSt = () => Math.round(H - 2 - (H - 3 - JO) * +P.st / 100);
  function init() {
    const N = noise(hash(st.seed, 21)), g = grid(W, H, 0, CELL), ph = (st.seed % 89) / 13;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const v = j / (H - 1), cx = (W - 1) / 2 + W / 20 * Math.sin(v * 4.5 + ph), d = Math.abs(i - cx) * CELL;
      g.a[j * W + i] = 90 + 50 * v + 0.012 * d - 8 * Math.exp(-((d / 70) ** 2)) + 3 * N.fbm(i * CELL / 1200, j * CELL / 1200, { oct: 4 }); }
    lake(g); return g;
  }
  function step(g, s) {
    const U = +P.U / 1000, t = s * DT, c = +P.ctr, a = g.a, N = W * H; ZB.set(a);
    for (let k = 0; k < N; k++) LI[k] = hard(layOf(a[k] - U * t));
    streamPower(g, { K: KS, m: 0.5, n: 1, U, dt: DT });
    for (let k = 3 * W; k < N; k++) if (a[k] !== ZB[k]) { const z0 = ZB[k] + U * DT; a[k] = z0 - (z0 - a[k]) * Kf(LI[k], c); }
    TAL[1] = 0.6 * Math.pow(c, 0.65); TAL[0] = 0.6 / Math.pow(c, 0.08); TAL[2] = TAL[1] * 1.15;
    talusL(g, (k) => TAL[LI[k]], 2); diffuse(g, 0.004, DT); lake(g);
  }
  const bd = G.board(1024, 420, { w: 9.5, at: [0, 0, -4.15], tilt: -0.12, title: "Хавцлын геологийн зүсэлт" });
  const lbS = K.label("Огтлол", [0, -9, 0]);
  const E = evo(X, G, { w: W, h: H, cell: CELL, dt: DT, n: NS, tk: "t", tu: 1000, init, step, color, sea: () => -1,
    tag: "Давхаргат өндөрлөг ба хавцал — давхарга бүр өөр хатуулагтай",
    built(T) { river = T.line([[W >> 1, 0], [W >> 1, 1]], "#38bdf8", { max: 150, r: 0.028, glow: true }); cut = T.line([[0, 0], [1, 0]], "#f8fafc", { max: W, r: 0.011, glow: true }); },
    pre(g, s) { tS = s * DT; const m = mainPath(g, JO); ACC = m.A; path = m.path; },
    show: (g, s) => measure(g, s) });
  const key = () => [st.seed, P.U, P.ctr, LOW ? 1 : 0].join("|");
  function restart() { E.restart(key()); E.build(); }
  // огтлолын хэмжилт: ёроол, ирмэг (±R доторх хамгийн өндөр), гүн, шат (эгц > 35° → тэгш < 15° → эгц), ил гарсан давхарга
  function cross(fr, js, ic, tt) {
    const R = Math.round(900 / CELL), lo = Math.max(0, ic - 5), hi = Math.min(W - 1, ic + 5), U = +P.U / 1000; let i0 = lo;
    for (let i = lo; i <= hi; i++) if (fr[js * W + i] < fr[js * W + i0]) i0 = i;
    const z = (i) => fr[js * W + clamp(i, 0, W - 1)], zt = z(i0); let mL = zt, mR = zt, iL = i0, iR = i0;
    for (let i = Math.max(0, i0 - R); i < i0; i++) if (z(i) > mL) { mL = z(i); iL = i; }
    for (let i = i0 + 1; i <= Math.min(W - 1, i0 + R); i++) if (z(i) > mR) { mR = z(i); iR = i; }
    let bench = 0; const ls = new Set();
    for (const [a, b, d] of [[i0, iL, -1], [i0, iR, 1]]) { let ph = 0;
      for (let i = a; i !== b; i += d) { const sd = Math.atan(Math.abs(z(i + d) - z(i)) / CELL) * R2D; ls.add(layOf(z(i) - U * tt));
        if (sd > 35) { if (ph === 2) bench++; ph = 1; } else if (sd < 15 && ph === 1) ph = 2; } }
    return { zt, i0, depth: Math.max(0, Math.min(mL, mR) - zt), bench: bench / 2, lays: [...ls].sort((p, q) => (p < 0 ? 99 : p) - (q < 0 ? 99 : q)), R };
  }
  function measure(g, s) {
    const js = jSt(), pc = path.find((k) => ((k / W) | 0) === js), ic = pc != null ? pc % W : W >> 1, x = cross(g.a, js, ic, s * DT), U = +P.U / 1000;
    const s0 = Math.max(0, s - 10), x0 = s0 < s ? cross(E.run.fr[s0], js, ic, s0 * DT) : x, Ei = s0 < s ? (U - (x.zt - x0.zt) / ((s - s0) * DT)) * 1000 : 0;
    const row = new Float32Array(W); for (let i = 0; i < W; i++) row[i] = g.a[js * W + i];
    mt = { t: s * DT, depth: x.depth, E: Ei, zt: x.zt, bench: x.bench, nl: x.lays.length, row, ic: x.i0, R: x.R, lays: x.lays, js };
    river.set(thin(path.map((k) => [k % W, (k / W) | 0]), 150)); cut.set(Array.from({ length: W }, (_, i) => [i, js]));
    const p = E.T.c2w(W - 1, js, 0.35); lbS.at([p.x, p.y, p.z]);
    board(); chart(s, js, ic);
  }
  function board() {
    const U = +P.U / 1000, c = bgB(bd, `Геологийн хөндлөн зүсэлт · t = ${ka(mt.t)} мян. жил · нийт өргөгдөл ${nf(U * mt.t, 0)} м`), cw = bd.cw, ch = bd.ch, row = mt.row;
    const x0 = Math.max(0, mt.ic - mt.R - 3), x1 = Math.min(W - 1, mt.ic + mt.R + 3), pts = []; for (let i = x0; i <= x1; i++) pts.push([(i - mt.ic) * CELL / 1000, row[i]]);
    let zmn = Infinity, zmx = -Infinity; for (const q of pts) { zmn = Math.min(zmn, q[1]); zmx = Math.max(zmx, q[1]); }
    const yr = [zmn - Math.max(40, (zmx - zmn) * 0.3), zmx + 15], sh = U * tS;
    KIT.plot(c, 10, 42, cw * 0.68, ch - 48, [{ pts, c: "#1f2937", w: 3 }], { s: 16, yr, xl: "Голоос зай, км", yl: "Өндөр, м", over: (sx, sy) => {
      const xa = sx(pts[0][0]), xb = sx(pts[pts.length - 1][0]); c.save(); c.beginPath(); c.moveTo(xa, sy(yr[0])); for (const q of pts) c.lineTo(sx(q[0]), sy(q[1])); c.lineTo(xb, sy(yr[0])); c.closePath(); c.clip();
      const band = (zt, zb, col) => { const a = sy(Math.min(zt, yr[1] + 50)), b = sy(Math.max(zb, yr[0] - 50)); if (b > a) { c.fillStyle = col; c.fillRect(xa, a, xb - xa, b - a); } };
      band(1e5, ZT - TH + sh, LAY[0][2]); for (let k = 1; k < NL; k++) band(ZT - k * TH + sh, ZT - (k + 1) * TH + sh, LAY[k % 6][2]); band(ZT - NL * TH + sh, -1e5, BASE[2]);
      c.strokeStyle = "rgba(15,23,42,.3)"; c.lineWidth = 1; for (let k = 1; k <= NL; k++) { const yy = sy(ZT - k * TH + sh); c.beginPath(); c.moveTo(xa, yy); c.lineTo(xb, yy); c.stroke(); }
      c.fillStyle = "#2563eb"; c.fillRect(sx(0) - 7, sy(mt.zt + 4), 14, Math.max(3, sy(mt.zt) - sy(mt.zt + 4))); c.restore();
      c.strokeStyle = "#111827"; c.lineWidth = 3; c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(sx(q[0]), sy(q[1])) : c.moveTo(sx(q[0]), sy(q[1])))); c.stroke(); } });
    const lx = cw * 0.7, ly = 44, lw = cw * 0.29; panel(c, lx, ly, lw, ch - 52, { t: "Ил гарсан давхарга", s: 19 });
    mt.lays.slice(0, 6).forEach((k, q) => { const L0 = lay(k), yy = ly + 58 + q * 30; c.fillStyle = L0[2]; c.fillRect(lx + 14, yy - 10, 26, 20); c.strokeStyle = "#475569"; c.strokeRect(lx + 14.5, yy - 9.5, 25, 19);
      tx(c, `${L0[0]} — ${L0[1] === 2 ? "маш хатуу" : L0[1] ? "хатуу" : "зөөлөн"}`, lx + 48, yy, { s: 15, w: 600, c: "#1f2937", max: lw - 60 }); });
    const yb = ly + 58 + Math.min(6, mt.lays.length) * 30 + 6;
    tx(c, `Гүн ${nf(mt.depth, 0)} м · шат ${nf(mt.bench, 1)}`, lx + 14, yb, { s: 16, w: 800, c: "#0f172a", max: lw - 28 });
    tx(c, `E = ${nf(mt.E, 2)} мм/жил · U = ${nf(+P.U, 2)} мм/жил`, lx + 14, yb + 26, { s: 16, w: 800, c: "#b45309", max: lw - 28 });
    bd.dirty();
  }
  function chart(s, js, ic) {
    if (ck !== "c") { ck = "c"; X.chartCfg({ x: "Хугацаа, мян. жил", y: "м", series: [{ n: "Хавцлын гүн", c: "#7c2d12" }, { n: "Нийт өргөгдөл U·t", c: "#2563eb" }] }); }
    const d = [], u = [], U = +P.U / 1000; for (let q = 0; q <= s; q += 2) { d.push([q * DT / 1000, +cross(E.run.fr[q], js, ic, q * DT).depth.toFixed(1)]); u.push([q * DT / 1000, +(U * q * DT).toFixed(1)]); }
    X.plotSet(0, d); X.plotSet(1, u);
  }
  function score() {
    const Lg = st.log, by = {}; for (const r of Lg) (by[r[0] + "|" + r[1]] ||= []).push(r);
    const g3 = Object.values(by).find((a) => new Set(a.map((r) => r[2])).size >= 3 && a.slice().sort((p, q) => p[2] - q[2]).every((r, i, z) => !i || r[3] >= z[i - 1][3] - 3));
    const lo = Lg.filter((r) => r[1] <= 1 && r[2] >= 3e5), hi = Lg.filter((r) => r[1] >= 4 && r[2] >= 3e5), bL = Math.max(-1, ...lo.map((r) => r[5])), bH = Math.max(-1, ...hi.map((r) => r[5]));
    const c2 = lo.length > 0 && hi.length > 0 && bH > bL;
    let c3 = false, t3 = ""; for (const a of Lg) for (const b of Lg) if (a[1] === b[1] && Math.abs(a[2] - b[2]) <= 5e4 && b[0] > a[0] && b[3] > a[3]) { c3 = true;
      t3 = ` — U ${nf(a[0], 1)}: ${nf(a[3], 0)} м, U ${nf(b[0], 1)}: ${nf(b[3], 0)} м`; }
    const ss = Lg.find((r) => r[0] > 0 && r[2] >= 5e5 && Math.abs(r[4] - r[0]) / r[0] < 0.3), c1 = !!g3, c4 = !!ss;
    const sc = (c1 ? 25 : 0) + (c2 ? 25 : 0) + (c3 ? 25 : 0) + (c4 ? 25 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг хувилбарт 3 ба түүнээс олон хугацаанд хавцал гүнзгийрснийг бүртгэсэн (25)<br>` +
      `${ok(c2)} Давхаргын ялгаа (харьцаа 1 ба ≥ 4)-ыг харьцуулж, ялгаатай үед шат олон болохыг тогтоосон (25)${c2 ? ` — шат ${nf(bL, 1)} → ${nf(bH, 1)}` : ""}<br>` +
      `${ok(c3)} Өргөгдлийн хурдыг харьцуулж, хурдан өргөгдөхөд хавцал гүн болохыг тогтоосон (25)${t3}<br>` +
      `${ok(c4)} Тогтвортой төлөвт зүсэлтийн хурд өргөгдлийн хурдтай тэнцэхийг (|E − U|/U < 30 %) хэмжсэн (25)${ss ? ` — E = ${nf(ss[4], 2)}, U = ${nf(ss[0], 2)} мм/жил` : ""}<br>` +
      "Лавлах: зүсэлтийн хурд E = U − dz/dt; Колорадо голын Их хавцалд ≈ 0.1–0.3 мм/жил (сүүлийн 5–6 сая жил, ойролцоо).");
    X.step(5);
  }
  return {
    title: "Хавцлын үүсэл: өргөгдөл, зүсэлт, ялгавартай элэгдэл",
    goal: "Өргөгдөж буй давхаргат өндөрлөгийг гол зүсэн <b>хавцал</b> үүсэхийг ажиглах; <b>хатуу ба зөөлөн давхарга</b>-ын ялгавартай элэгдлээр хажуу <b>шатлалт</b> " +
      "(цохио — тавцан) болохыг огтлол дээр тогтоох; хавцлын гүнийг хугацаанд хэмжиж <b>зүсэлтийн хурд</b>-ыг тооцож, өргөгдлийн хурдтай харьцуулах.",
    kit: ["Давхаргат өндөрлөгийн загвар (12 давхарга + боржин суурь)", "Голын элэгдэл (давхарга бүрт өөр K)", "Налуугийн босго (хатуу — цохио, зөөлөн — налуу)", "Геологийн хөндлөн зүсэлтийн самбар",
      "Цаг хугацааны гулсуур (0–1 сая жил)"],
    theory: "<b>Антецедент гол:</b> газар өргөгдөхөд урьд байсан гол урсгалаа хадгалж, өргөгдөлтэй зэрэгцэн зүсэнэ. Ёроолын өндрийн өөрчлөлт dz/dt = U − E, " +
      "иймд <b>E = U − dz/dt</b>. Удаан хугацаанд E → U (<b>тогтвортой төлөв</b>) — хавцлын гүн өргөгдөлтэй хамт өснө.<br>" +
      "<b>Ялгавартай элэгдэл:</b> хатуу давхарга (шохойн чулуу, элсэн чулуу, доломит) удаан элэгдэж, эгц цохио үүсгэнэ; зөөлөн (занар, алевролит, аргиллит) хурдан " +
      "элэгдэж, зөөлөн налуу, тавцан болно → <b>шатлалт хажуу</b>. Давхаргын K-ийн харьцаа ба налуугийн босго — сургалтын утга.",
    safety: "Хавцлын ирмэг нурж болзошгүй — ирмэгээс 2 м-ээс ойртохгүй. Хавцлын ёроолд гэнэтийн үер (шуурганы ус) хурдан ирдэг тул бороотой үед доош бүү ор.",
    steps: ["Хугацааг гүйлгэж хавцал гүнзгийрэхийг ажиглана; огтлолыг гулсуураар сонгоно.", "3 ба түүнээс олон хугацаанд «Хэмжилт бүртгэх» — гүн, зүсэлтийн хурд.",
      "Хатуу/зөөлөн харьцааг 1 ба 6–10 болгож шатлалыг харьцуулна.", "Өргөгдлийн хурдыг өөрчилж (0.5 ↔ 1.5 мм/жил) ижил хугацаанд гүнийг харьцуулна.",
      "≥ 500 мян. жилд E ба U-г харьцуулж тогтвортой төлөвийг тогтооно.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "U", n: "Өргөгдлийн хурд U", u: "мм/жил", min: 0, max: 2, step: 0.1, v: 1 },
      { k: "ctr", n: "Хатуу/зөөлөн давхаргын K харьцаа", u: "×", min: 1, max: 10, step: 1, v: 6 },
      { k: "t", n: "Хугацаа", u: "мян. жил", min: 0, max: 1000, step: 5, v: 500 },
      { k: "st", n: "Хөндлөн огтлол: эхээс амсар руу", u: "%", min: 10, max: 90, step: 5, v: 60 },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 5, step: 0.5, v: 2 },
    ],
    actions: [{ k: "play", n: "Хугацааг гүйлгэх", icon: "play" }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, мян. жил", y: "м", type: "line", series: [{ n: "Хавцлын гүн", c: "#7c2d12" }, { n: "Нийт өргөгдөл U·t", c: "#2563eb" }] },
    cols: ["U, мм/жил", "K харьцаа", "t, мян. жил", "Гүн, м", "Зүсэлт E, мм/жил", "Шат", "Давхарга"],
    view: camT(K, 12.5, 10.5, 1.2, -0.2),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); E.setPlay(false); restart(); E.show(E.idx()); },
    onParam(k) {
      if (k === "U" || k === "ctr") { restart(); X.step(k === "ctr" ? 2 : 3); }
      else if (k === "hx") E.build(); else { E.need = true; if (k === "t") X.step(0); }
    },
    onAction(k) {
      if (k === "play") E.setPlay(!E.play);
      else if (k === "rec") {
        if (E.lag()) { X.note("Энэ хугацааны тооцоо дуусаагүй байна — түр хүлээнэ үү", true); return; }
        X.row([nf(+P.U, 1), nf(+P.ctr, 0), ka(mt.t), nf(mt.depth, 0), nf(mt.E, 2), nf(mt.bench, 1), String(mt.nl)]);
        st.log.push([+P.U, +P.ctr, mt.t, +mt.depth.toFixed(1), +mt.E.toFixed(3), mt.bench, mt.nl]); if (st.log.length > 40) st.log.shift();
        X.note(`Бүртгэв: ${ka(mt.t)} мян. жил — гүн ${nf(mt.depth, 0)} м, E = ${nf(mt.E, 2)} мм/жил`); X.step(1); if (mt.t >= 5e5) X.step(4);
      }
      else if (k === "new") { st.seed = seed0(); restart(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick: (dt) => E.tick(dt),
    read: () => [["Хугацаа", ka(mt.t), "мян. жил"], ["Хавцлын гүн", nf(mt.depth, 0), "м"], ["Зүсэлтийн хурд E (50 мян. жилээр)", nf(mt.E, 2), "мм/жил"], ["Өргөгдлийн хурд U", nf(+P.U, 2), "мм/жил"],
      ["Голын ёроолын өндөр", nf(mt.zt, 0), "м"], ["Хажуугийн шат (дундаж)", nf(mt.bench, 1)], ["Ил гарсан давхарга", String(mt.nl)], ["Нийт өргөгдөл", nf(+P.U * mt.t / 1000, 0), "м"]]
      .concat(E.lag() ? [["Тооцоолж байна", nf(E.run.done / NS * 100, 0), "%"]] : []),
    busy: () => E.play,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 7).map((r) => [num(r[0], 0, 2, 1), num(r[1], 1, 10, 1), num(r[2], 0, 1e6, 0), num(r[3], 0, 1e4, 0), num(r[4], -100, 100, 0),
        num(r[5], 0, 50, 0), Math.round(num(r[6], 0, 20, 0))]);
      if (key() !== E.key) restart(); ck = ""; E.sync();
    },
    dispose() {},
  };
};

/* ======================= evol — газрын гадаргын хувьсал ======================= */
M.evol = (X, K, B, G) => {
  const LOW = G.low, N = LOW ? 65 : 97, CELL = LOW ? 150 : 100, DT = 20000, NS = 250, STG = ["Залуу", "Бие гүйцсэн", "Хөгшин"];
  const P = X.p, st = { seed: seed0(), log: [] }, hy = hyp(0, 1200);
  let mt = { t: 0, mean: 0, max: 0, rel: 0, hi: 0.5, sl: 0, dd: 0, dz: 0, er: 0, stg: 0, up: 1 }, ACC = null, ck = "";
  const stg = (hi) => (hi >= 0.6 ? 0 : hi >= 0.35 ? 1 : 2), isUp = (t) => t < +P.ts * 1e6;
  const color = (z, i, j) => { const c = hy(z), a = ACC ? ACC[j * N + i] : 0, th = 2e5 / (CELL * CELL); return a < th ? c : mixc(c, WATER, clamp(0.4 + Math.log10(a / th) * 0.3, 0.4, 0.9)); };
  const edge = (g) => { const a = g.a; for (let q = 0; q < N; q++) { a[q] = 0; a[(N - 1) * N + q] = 0; a[q * N] = 0; a[q * N + N - 1] = 0; } };
  const mean = (a) => { let s = 0; for (let k = 0; k < a.length; k++) s += a[k]; return s / a.length; };
  function init() {
    const Nz = noise(hash(st.seed, 31)), g = grid(N, N, 0, CELL), pl = P.init === "plat";
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * CELL / 3840, y = j * CELL / 3840; g.a[j * N + i] = pl ? 800 + 25 * Nz.fbm(x * 2, y * 2, { oct: 4 }) : 5 + 5 * Nz.fbm(x * 3,
      y * 3, { oct: 4 }); }
    edge(g); return g;
  }
  function step(g, s) {
    const t = s * DT, up = isUp(t), iso = !!P.iso && !up, m0 = iso ? mean(g.a) : 0;
    landEvo(g, { K: +P.K * 1e-6, m: 0.5, n: 1, U: up ? +P.U / 1000 : 0, kappa: +P.kap, dt: DT, talus: 0.7 }, 1); edge(g);
    if (iso) { const e = m0 - mean(g.a); if (e > 0) for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) g.a[j * N + i] += 0.82 * e; }
  }
  const extra = (g) => { const s = gstats(g); return [s.mean, s.max, s.max > s.min ? (s.mean - s.min) / (s.max - s.min) : 0]; };
  const bd = G.board(1024, 420, { w: 9.5, at: [0, 0, -6.2], tilt: -0.12, title: "Гипсометрийн муруй" });
  const E = evo(X, G, { w: N, h: N, cell: CELL, dt: DT, n: NS, tk: "t", tu: 1e6, init, step, extra, color, sea: () => 1, size: 9, at: [0, 0, -1], secs: 16,
    tag: "Гадаргын хувьслын загвар — өргөгдөл, голын элэгдэл, налуугийн диффуз",
    pre(g) { const f = fill(g), A = acc(f, d8(f)); ACC = A.a; },
    show: (g, s) => measure(g, s) });
  const key = () => [st.seed, P.init, P.U, P.K, P.kap, P.ts, P.iso ? 1 : 0, LOW ? 1 : 0].join("|");
  function restart() { E.restart(key()); E.build(); }
  function hypso(a) { const v = Array.from(a).sort((p, q) => p - q), mn = v[0], mx = v[v.length - 1], o = []; for (let q = 0; q <= 40; q++) { const z = v[Math.min(v.length - 1,
    Math.floor(q / 40 * (v.length - 1)))]; o.push([+(1 - q / 40).toFixed(3), mx > mn ? +((z - mn) / (mx - mn)).toFixed(3) : 0]); } return o; }
  function measure(g, s) {
    const ex = E.run.ex, x = ex[s], s0 = Math.max(0, s - 5), dz = s > s0 ? (x[0] - ex[s0][0]) / ((s - s0) * DT) * 1000 : 0, t = s * DT, up = isUp(t);
    const sl = gstats(GK.slope(g)).mean, th = 2e5 / (CELL * CELL); let nc = 0; for (let k = 0; k < ACC.length; k++) if (ACC[k] >= th) nc++;
    mt = { t, mean: x[0], max: x[1], rel: x[1], hi: x[2], sl, dd: nc * CELL * 1.13 / 1000 / (N * N * CELL * CELL / 1e6), dz, er: (up ? +P.U : 0) - dz, stg: stg(x[2]), up: up ? 1 : 0 };
    board(g); chart(s);
  }
  function board(g) {
    const c = bgB(bd, `Гипсометрийн муруй · t = ${nf(mt.t / 1e6, 2)} сая жил`), cw = bd.cw, ch = bd.ch;
    KIT.plot(c, 10, 42, cw * 0.6, ch - 48, [{ pts: hypso(E.run.fr[0]), c: "#94a3b8", w: 2.5, dash: [8, 6], n: "t = 0" }, { pts: hypso(g.a), c: "#b45309", w: 4, fill: true, n: "Одоо" }],
      { s: 16, xr: [0, 1], yr: [0, 1], xl: "Харьцангуй талбай a/A", yl: "Харьцангуй өндөр h/H" });
    info(c, cw * 0.625, 42, cw * 0.365, ch - 50, "Үзүүлэлт", [["Гипсометрийн интеграл", nf(mt.hi, 2)], ["Шат (Страхлер)", STG[mt.stg], "#b45309"], ["Дундаж өндөр", nf(mt.mean, 0) + " м"],
      ["Хамгийн их", nf(mt.max, 0) + " м"], ["Дундаж налуу", nf(mt.sl, 1) + "°"], ["Өргөгдөл", mt.up ? nf(+P.U, 2) + " мм/жил" : "зогссон", mt.up ? "#16a34a" : "#dc2626"]]);
    bd.dirty();
  }
  function chart(s) {
    const k = "e" + P.ts; if (ck !== k) { ck = k; X.chartCfg({ x: "Хугацаа, сая жил", y: "Өндөр, м", lines: [{ x: +P.ts, n: "Өргөгдөл зогсов", c: "#dc2626" }],
      series: [{ n: "Дундаж өндөр", c: "#b45309" }, { n: "Хамгийн их өндөр", c: "#7c3aed" }] }); }
    const a = [], b = []; for (let q = 0; q <= s; q += 2) { const x = E.run.ex[q]; a.push([+(q * DT / 1e6).toFixed(3), +x[0].toFixed(1)]); b.push([+(q * DT / 1e6).toFixed(3), +x[1].toFixed(1)]); }
    X.plotSet(0, a); X.plotSet(1, b);
  }
  function score() {
    const Lg = st.log, ss = Lg.filter((r) => r[9] && r[4] >= 1 && Math.abs(r[10]) < 0.1 * Math.max(0.05, r[1])), c1 = ss.length > 0;
    let c2 = false, c3 = false, t2 = "", t3 = "";
    for (const a of ss) for (const b of ss) { if (a[2] === b[2] && a[0] === b[0] && b[1] > a[1] && b[6] > a[6]) { c2 = true; t2 = ` — U ${nf(a[1], 1)}: ${nf(a[6], 0)} м → U ${nf(b[1], 1)}: ${nf(b[6], 0)} м`; }
      if (a[1] === b[1] && a[0] === b[0] && b[2] > a[2] && b[6] < a[6]) { c3 = true; t3 = ` — K ${nf(a[2], 0)}: ${nf(a[6], 0)} м → K ${nf(b[2], 0)}: ${nf(b[6], 0)} м`; } }
    const c4 = Lg.some((r) => !r[9] && (r[8] === 2 || Lg.some((q) => q[9] && q[0] === r[0] && q[1] === r[1] && q[2] === r[2] && q[6] > r[6] * 1.2))), c5 = new Set(Lg.map((r) => r[8])).size >= 2;
    const sc = (c1 ? 25 : 0) + (c2 ? 25 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Тогтвортой төлөв (өргөгдлийн үед |dz/dt| < 0.1·U, t ≥ 1 сая жил)-ийг бүртгэсэн (25)<br>` +
      `${ok(c2)} Тогтвортой төлөвт U их бол рельеф өндөр болохыг харьцуулсан (25)${t2}<br>${ok(c3)} K их (сул чулуулаг) бол рельеф нам болохыг харьцуулсан (20)${t3}<br>` +
      `${ok(c4)} Өргөгдөл зогссоны дараа рельеф буурч хөгширснийг бүртгэсэн (20)<br>${ok(c5)} 2 ба түүнээс олон хөгжлийн шатыг (HI) тодорхойлсон (10)<br>` +
      "Лавлах: тогтвортой төлөвт голын уналт S = (U/K)<sup>1/n</sup>·A<sup>−m/n</sup> тул рельеф ∝ U/K (n = 1); HI > 0.6 — залуу, 0.35–0.6 — бие гүйцсэн, < 0.35 — хөгшин (Страхлер).");
    X.step(5);
  }
  return {
    title: "Газрын гадаргын хувьсал: өргөгдөл, голын элэгдэл, налуугийн диффуз",
    goal: "Газрын гадаргын <b>хувьслын загвар</b>-аар (өргөгдөл + голын элэгдэл + налуугийн диффуз) сая жилийн өөрчлөлтийг ажиглах: рельеф өсөж <b>тогтвортой төлөв</b>-д хүрэх, " +
      "өргөгдлийн хурд ба чулуулгийн элэгдэмтгий байдлын нөлөө, өргөгдөл зогссоны дараа гадарга <b>хөгшрөх</b>-ийг гипсометрийн муруй, интегралаар тогтоох.",
    kit: ["Гадаргын хувьслын загвар (landEvo: stream power + диффуз + нуралт)", "9.6 × 9.6 км талбай, 100 м нүд", "Цаг хугацааны гулсуур (0–5 сая жил)", "Гипсометрийн муруйн самбар", "Изостазын тэнцвэржилт (сонголт)"],
    theory: "<b>Хувьслын тэгшитгэл:</b> ∂z/∂t = U − K·A<sup>m</sup>·S<sup>n</sup> + κ∇²z (U — өргөгдөл, K — элэгдэмтгий байдал, κ — налуугийн диффуз).<br>" +
      "<b>Тогтвортой төлөв:</b> элэгдэл өргөгдөлтэй тэнцэхэд (dz/dt ≈ 0) рельеф тогтворжино; рельеф ∝ U/K. Өргөгдөл зогсвол рельеф аажмаар буурна; " +
      "<b>изостаз</b> (ρ<sub>царцдас</sub>/ρ<sub>манти</sub> ≈ 2.7/3.3 = 0.82) элэгдсэн массын ≈ 82 %-ийг нөхөн өргөдөг тул бууралт удаашрна.<br>" +
      "<b>Гипсометрийн интеграл</b> HI = (z̄ − z<sub>min</sub>)/(z<sub>max</sub> − z<sub>min</sub>): Дэвисийн мөчлөгийн залуу (> 0.6), бие гүйцсэн (0.35–0.6), хөгшин (< 0.35) шат. K, κ — сургалтын утга.",
    safety: "Компьютерийн загвар: бодит газарт уур амьсгал, чулуулгийн олон янз байдал, хагарал, мөстлөг нөлөөлнө. Загварын хугацааны алхам (20 мян. жил) нь богино үйл явдлыг (үер, нуралт) харуулахгүй.",
    steps: ["Тэгш талаас эхэлж хугацааг гүйлгэнэ — рельеф өсөж голын сүлжээ үүснэ.", "≥ 1.5 сая жилд тогтвортой төлөвийг «Хэмжилт бүртгэх».",
      "Өргөгдлийн хурд эсвэл K-г өөрчилж ижил хугацаанд харьцуулна.", "Өргөгдөл зогссоны дараах (жишээ нь 4.5 сая жил) хөгшрөлтийг бүртгэнэ.", "Изостазыг асааж бууралтын хурдыг харьцуулна.",
        "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "init", n: "Эхний гадарга", opts: [["low", "Тэгш тал (далайн түвшинд ойр)"], ["plat", "Өргөгдсөн өндөрлөг (800 м)"]], v: "low" },
      { k: "U", n: "Өргөгдлийн хурд U", u: "мм/жил", min: 0, max: 2, step: 0.1, v: 1 },
      { k: "K", n: "Элэгдэмтгий байдал K", u: "×10⁻⁶", min: 2, max: 40, step: 1, v: 10 },
      { k: "kap", n: "Налуугийн диффуз κ", u: "м²/жил", min: 0.01, max: 0.2, step: 0.01, v: 0.05 },
      { k: "ts", n: "Өргөгдөл үргэлжлэх хугацаа", u: "сая жил", min: 0.5, max: 5, step: 0.25, v: 3 },
      { k: "iso", n: "Изостаз (өргөгдөл зогссоны дараа)", bool: true, v: false },
      { k: "t", n: "Хугацаа", u: "сая жил", min: 0, max: 5, step: 0.02, v: 2 },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 4, step: 0.5, v: 1.5 },
    ],
    actions: [{ k: "play", n: "Хугацааг гүйлгэх", icon: "play" }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, сая жил", y: "Өндөр, м", type: "line", series: [{ n: "Дундаж өндөр", c: "#b45309" }, { n: "Хамгийн их өндөр", c: "#7c3aed" }] },
    cols: ["Эхлэл", "U, мм/жил", "K·10⁻⁶", "κ, м²/жил", "t, сая жил", "Дундаж, м", "Хамгийн их, м", "HI", "Шат"],
    view: camT(K, 12.5, 12, 1.1, -1.2),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); E.setPlay(false); restart(); E.show(E.idx()); },
    onParam(k) {
      if (["init", "U", "K", "kap", "ts", "iso"].includes(k)) { restart(); X.step(k === "iso" ? 4 : k === "U" || k === "K" ? 2 : 0); }
      else if (k === "hx") E.build(); else { E.need = true; if (k === "t") X.step(0); }
    },
    onAction(k) {
      if (k === "play") E.setPlay(!E.play);
      else if (k === "rec") {
        if (E.lag()) { X.note("Энэ хугацааны тооцоо дуусаагүй байна — түр хүлээнэ үү", true); return; }
        X.row([P.init === "plat" ? "Өндөрлөг" : "Тал", nf(+P.U, 1), nf(+P.K, 0), nf(+P.kap, 2), nf(mt.t / 1e6, 2), nf(mt.mean, 0), nf(mt.max, 0), nf(mt.hi, 2), STG[mt.stg]]);
        st.log.push([P.init, +P.U, +P.K, +P.kap, mt.t / 1e6, +mt.mean.toFixed(1), +mt.max.toFixed(1), +mt.hi.toFixed(3), mt.stg, mt.up, +mt.dz.toFixed(4)]); if (st.log.length > 40) st.log.shift();
        X.note(`Бүртгэв: ${nf(mt.t / 1e6, 2)} сая жил — HI ${nf(mt.hi, 2)} (${STG[mt.stg]})`); X.step(mt.up ? 1 : 3);
      }
      else if (k === "new") { st.seed = seed0(); restart(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick: (dt) => E.tick(dt),
    read: () => [["Хугацаа", nf(mt.t / 1e6, 2), "сая жил"], ["Дундаж өндөр", nf(mt.mean, 0), "м"], ["Хамгийн их өндөр (рельеф)", nf(mt.max, 0), "м"], ["Дундаж налуу", nf(mt.sl, 1), "°"],
      ["Гипсометрийн интеграл", nf(mt.hi, 2)], ["Хөгжлийн шат", STG[mt.stg]], ["Дундаж өндрийн өөрчлөлт dz/dt", nf(mt.dz, 3), "мм/жил"], ["Элэгдлийн хурд", nf(mt.er, 3), "мм/жил"],
      ["Голын нягтшил", nf(mt.dd, 2), "км/км²"]].concat(E.lag() ? [["Тооцоолж байна", nf(E.run.done / NS * 100, 0), "%"]] : []),
    busy: () => E.play,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 11).map((r) => [oneOf(r[0], ["low", "plat"], "low"), num(r[1], 0, 2, 1), num(r[2], 2, 40, 10), num(r[3], 0.01, 0.2, 0.05),
        num(r[4], 0, 5, 0), num(r[5], -1e4, 1e4, 0), num(r[6], -1e4, 1e4, 0), num(r[7], 0, 1, 0.5), Math.round(num(r[8], 0, 2, 1)), r[9] ? 1 : 0, num(r[10], -100, 100, 0)]);
      if (key() !== E.key) restart(); ck = ""; E.sync();
    },
    dispose() {},
  };
};

/* ======================= erosion — өгөршил ба элэгдлийн хүчин зүйл ======================= */
M.erosion = (X, K, B, G) => {
  const LOW = G.low, W = LOW ? 61 : 81, H = LOW ? 24 : 31, CELL = LOW ? 8 / 3 : 2, NCH = 10, NT = LOW ? 60 : 120, NPT = LOW ? 150 : 300;
  // [нэр, K (усны элэгдэмтгий), химийн мэдрэг, хөлдөлтийн мэдрэг, дотоод үрэлтийн өнцөг φ°, өнгө] — сургалтын утга
  const RK = { gran: ["Боржин", 0.25, 0.5, 0.5, 45, "#b9aea4"], bas: ["Базальт", 0.3, 0.8, 0.45, 42, "#5f5b58"], sand: ["Элсэн чулуу", 0.6, 0.35, 0.9, 36, "#d6a86c"],
    lime: ["Шохойн чулуу", 0.45, 1.8, 0.6, 40, "#d8d2bf"], shale: ["Шаварлаг занар", 0.9, 0.7, 1, 30, "#7d7468"], loess: ["Лёсс (сул хурдас)", 1.6, 0.6, 0.7, 28, "#caa978"] }, RKO = Object.keys(RK);
  const AG = { water: "Ус (борооны урсац)", wind: "Салхи (дефляц)", ice: "Мөс (хөлдөлт-гэсэлт)", grav: "Таталцал (нуралт, гулсалт)" }, AGO = Object.keys(AG);
  const AGS = { water: "Ус", wind: "Салхи", ice: "Мөс", grav: "Таталцал" }, AGC = { water: "#2563eb", wind: "#d97706", ice: "#0891b2", grav: "#7c3aed" };
  const DOM = ["химийн", "физик", "холимог", "сул"], PINS = [0.14, 0.32, 0.5, 0.68, 0.86];
  const P = X.p, st = { seed: seed0(), log: [], nrun: 0, last: null };
  let g0 = null, gd = grid(W, H, 0, CELL), Tm = null, run = null, res = null, DM = null, dsc = 1, pinM = [], pinL = [], trees = null, parts = null, ppos = [], ck = "", stale = false;
  const cur = () => ({ ag: P.ag, rock: P.rock, sl: +P.sl, cov: +P.cov, T: +P.T, Pm: +P.Pm, u: +P.u, yr: +P.yr });
  function weath(r, T0, Pm) { const R = RK[r], wc = R[2] * Math.pow(2, (T0 - 15) / 10) * Math.pow(Pm / 1000, 0.8) * (T0 < 0 ? 0.3 : 1), wf = R[3] * Math.exp(-(((T0 + 2) / 7) ** 2)) * Math.min(1, Pm / 500);
    return { wc, wf, dom: wc < 0.12 && wf < 0.12 ? 3 : wc > wf * 1.2 ? 0 : wf > wc * 1.2 ? 1 : 2 }; }
  // элэгдлийн хурд, мм/жил (сургалтын томьёо: ус — RUSLE маягийн R·K·LS·C, салхи ∝ u³, мөс ∝ хөлдөлт-гэсэлт, таталцал — φ-ийн босго)
  function rate(o) {
    const R = RK[o.rock], th = o.sl * D2R, w = weath(o.rock, o.T, o.Pm);
    if (o.ag === "water") return 0.3 * Math.pow(o.Pm / 1000, 1.5) * R[1] * Math.pow(Math.sin(th) / Math.sin(10 * D2R), 1.3) * Math.exp(-0.04 * o.cov) * (1 + 0.3 * (w.wc + w.wf));
    if (o.ag === "wind") return 0.15 * Math.pow(o.u / 8, 3) * R[1] * clamp(1 - o.Pm / 500, 0.03, 1) * Math.exp(-0.07 * o.cov) * (1 + 0.3 * Math.sin(th));
    if (o.ag === "ice") return 0.5 * w.wf * Math.pow(Math.sin(th) / Math.sin(20 * D2R), 0.7) * Math.exp(-0.015 * o.cov) * (o.T < 8 ? 1 : 0.1);
    const rr = Math.tan(th) / Math.tan(Math.min(80, R[4] * (1 + 0.15 * o.cov / 100)) * D2R);
    return 0.01 * Math.sin(th) * (1 + o.Pm / 1000) + (rr > 1 ? 2.5 * Math.pow(rr - 1, 1.2) * (0.5 + o.Pm / 1000) : 0);
  }
  function plot0(sl) {
    const N = noise(hash(st.seed, 41)), g = grid(W, H, 0, CELL), tn = Math.tan(sl * D2R);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = i * CELL, y = j * CELL;
      g.a[j * W + i] = (H - 1 - j) * CELL * tn * (1 + 0.08 * Math.sin(i / W * 3.1)) + 1.4 * N.fbm(x / 34, y / 34, { oct: 4 }) + 0.5 * N.fbm(x / 9, y / 9,
        { oct: 3 }) + 2.2 * Math.exp(-(((x - 0.3 * W * CELL) / 18) ** 2 + ((y - 0.45 * H * CELL) / 14) ** 2)); }
    return g;
  }
  function deflate(g, o) { const a = g.a, c = 1 - 0.8 * o.cov / 100; for (let j = 0; j < H; j++) for (let i = 1; i < W; i++) { const k = j * W + i, s = (a[k] - a[k - 1]) / CELL;
    a[k] += s > 0 ? -0.03 * (s + 0.15) * c : 0.012 * Math.min(1, -s) * c; } }
  function frost(g, o, R) { const a = g.a; for (let n = 0; n < 160; n++) { const i = 1 + Math.floor(R() * (W - 2)), j = 1 + Math.floor(R() * (H - 2)), k = j * W + i, s = (a[k] - a[k + W]) / CELL;
    if (s > 0.3) { const d = 0.08 * R() * RK[o.rock][3]; a[k] -= d; a[k + W] += d * 0.9; } } }
  function chunk() {
    const o = run.o, g = run.g, R0 = RK[o.rock];
    if (o.ag === "water") erodeHydro(g, run.R, { drops: LOW ? 350 : 600, erode: 0.3 * Math.exp(-0.02 * o.cov), deposit: 0.3, radius: 2, cap: 4 });
    else if (o.ag === "wind") deflate(g, o);
    else if (o.ag === "ice") { erodeThermal(g, { talus: Math.tan(Math.max(15, R0[4] - 10) * D2R), k: 0.4, it: 2 }); frost(g, o, run.R); }
    else { erodeThermal(g, { talus: Math.tan(R0[4] * (1 + 0.15 * o.cov / 100) * D2R), k: 0.5, it: 3 }); diffuse(g, 0.02, 1); }
    run.k++;
  }
  // хэв маягийг (загвар) элэгдлийн хурдаар масштаблана: нийт элэгдсэн эзлэхүүн = E · хугацаа · талбай
  function finish() {
    const o = run.o, g = run.g, N = W * H, E = rate(o), w = weath(o.rock, o.T, o.Pm); let Vs = 0, mx = 0;
    for (let k = 0; k < N; k++) { const d = g.a[k] - g0.a[k]; if (d < 0) Vs -= d; if (Math.abs(d) > mx) mx = Math.abs(d); }
    const f = Vs > 1e-9 ? E / 1000 * o.yr * N / Vs : 0; DM = new Float32Array(N); for (let k = 0; k < N; k++) DM[k] = (g.a[k] - g0.a[k]) * f * 1000;
    const vis = mx > 1e-6 ? clamp(1.5 / mx, 0.3, 30) : 1; for (let k = 0; k < N; k++) gd.a[k] = g0.a[k] + (g.a[k] - g0.a[k]) * vis;
    const sv = Array.from(DM, Math.abs).sort((p, q) => p - q); dsc = Math.max(1e-6, sv[Math.floor(sv.length * 0.97)]);
    const pins = PINS.map((v) => -DM[Math.round(v * (H - 1)) * W + (W >> 1)]);
    res = { o, E, w, pins, mean: pins.reduce((p, q) => p + q, 0) / pins.length, mx: Math.max(...DM.map((v) => -v)) }; st.last = { ...o, n: run.n };
    run = null; stale = false; Tm.set(gd); legend(); board(); X.step(1);
  }
  function startRun(sync) { const o = cur(); if (!g0 || +o.sl !== g0.sl) build(); run = { o, k: 0, t: 0, g: GK.gclone(g0), R: rx(hash(st.seed, st.nrun, 7)), n: st.nrun }; st.nrun++; res = null; DM = null; st.last = null;
    if (sync) { while (run.k < NCH) chunk(); finish(); } }
  const RGB = () => h2r((RK[P.rock] || RK.sand)[5]);
  let rgb = RGB();
  const color = (z, i, j) => { const fz = (z / 2) % 1, c0 = fz < 0.1 ? mixc(rgb, [60, 45, 30], 0.22) : rgb; if (!DM) return c0; const v = DM[j * W + i] / dsc; return v < 0 ? mixc(c0, [214, 40, 40],
    clamp(-v, 0, 1) * 0.85) : mixc(c0, [37, 99, 235], clamp(v, 0, 1) * 0.8); };
  function build() {
    g0 = plot0(+P.sl); g0.sl = +P.sl; gd.a.set(g0.a); DM = null; res = null; st.last = null;
    if (!Tm || Tm._hx !== +P.hx) { Tm?.dispose(); Tm = G.terrain(gd, { size: 9, hx: +P.hx, at: [-0.6, 0, 0.8], color, tag: "Элэгдлийн туршилтын талбай (160 × 60 м)" }); Tm.g.updateMatrixWorld(true); Tm._hx = +P.hx;
      pinM = PINS.map((v) => Tm.mark(W >> 1, Math.round(v * (H - 1)), "#e5e7eb", 0.55)); }
    else Tm.set(gd, { rebase: true });
    PINS.forEach((v, q) => { Tm.place(pinM[q], W >> 1, Math.round(v * (H - 1))); const p = Tm.c2w(W >> 1, Math.round(v * (H - 1)), 0.32); pinL[q].at([p.x, p.y, p.z]); });
    veg(); legend(); board();
  }
  function veg() { const R = rx(hash(st.seed, 43)), n = Math.round(+P.cov / 100 * NT);
    for (let q = 0; q < NT; q++) { const i = 1 + R() * (W - 3), j = 1 + R() * (H - 3), s = 0.3 + 0.25 * R(); if (q >= n) { trees.hide(q); continue; }
      const p = Tm.c2w(i, j, 0); trees.set(q, p.x, p.y, p.z, s, R() - 0.5); } }
  trees = G.trees(NT, { kind: "shrub" }); pinL = PINS.map((v, q) => K.label(`Ш${q + 1}`, [0, -9, 0], { wide: true }));
  // цаг уурын багаж: салхи хэмжүүр (аяга), борооны хэмжүүр, термометрийн бүхээг
  const mast = new T.Group(); mast.position.set(5.2, 0, 1.2); X.g.add(mast);
  mast.add(X.cyl(0.03, 0.03, 2.6, "#94a3b8", { m: 0.6 })); const cups = new T.Group(); cups.position.y = 2.6; mast.add(cups);
  for (let q = 0; q < 3; q++) { const a = q * Math.PI * 2 / 3, arm = X.box(0.42, 0.02, 0.02, "#cbd5e1"); arm.position.set(Math.cos(a) * 0.21, 0, Math.sin(a) * 0.21); arm.rotation.y = -a; cups.add(arm);
    const cup = X.sphere(0.07, "#1e293b", { seg: 12 }); cup.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42); cups.add(cup); }
  const box = X.box(0.6, 0.55, 0.45, "#f8fafc"); box.position.set(5.6, 0.9, -0.4); X.g.add(box); const leg = X.box(0.05, 0.9, 0.05, "#94a3b8"); leg.position.set(5.6, 0, -0.4); X.g.add(leg);
  const rg = X.cyl(0.12, 0.1, 0.45, "#cbd5e1", { m: 0.5 }); rg.position.set(4.8, 0, 2.2); X.g.add(rg);
  X.tag(box, "Термометрийн бүхээг — агаарын температур"); X.tag(rg, "Борооны хэмжүүр — хур тунадас"); X.tag(mast, "Аягат салхи хэмжүүр — салхины хурд");
  parts = G.parts(NPT, { size: 0.06, color: "#93c5fd" }); for (let q = 0; q < NPT; q++) ppos.push([0, -9, 0, 0]);
  const bd = G.board(1024, 420, { w: 9.5, at: [-0.6, 0.7, -3.5], tilt: -0.12, title: "Өгөршлийн бүс (Пельтье)" });
  for (const sx of [-4.4, 3.2]) { const lg = X.box(0.1, 0.78, 0.1, "#57534e"); lg.position.set(sx, 0, -3.55); X.g.add(lg); }
  const ov = X.overlay({ title: "", w: K.small ? 172 : 260, h: K.small ? 60 : 56, hidden: true });
  function legend() {
    const c = ov.ctx, Wv = ov.W, Hv = ov.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, Wv, Hv);
    if (!DM) { ov.show(false); return; }
    ov.show(true); ov.title(K.small ? "Элэгдэл, мм" : `Элэгдэл (улаан) / хуримтлал (хөх), мм · ${res.o.yr} жил`);
    GK.legendBar(c, (v) => (v < 0 ? mixc([200, 200, 200], [214, 40, 40], clamp(-v / dsc, 0, 1)) : mixc([200, 200, 200], [37, 99, 235], clamp(v / dsc, 0, 1))), -dsc, dsc, 10, 8, Wv - 20, 14, "", { s: 11,
      color: "#e2e8f0" });
  }
  function board() {
    const c = bgB(bd, `Өгөршлийн бүс (Пельтье) — ${RK[P.rock][0]}`), cw = bd.cw, ch = bd.ch, w = weath(P.rock, +P.T, +P.Pm);
    KIT.plot(c, 10, 42, cw * 0.62, ch - 48, [{ pts: [], c: "#000" }], { s: 16, xr: [-15, 30], yr: [0, 2500], xl: "Жилийн дундаж температур, °C", yl: "Хур тунадас, мм/жил", legend: false, over: (sx, sy) => {
      for (let a = 0; a < 45; a++) for (let b = 0; b < 25; b++) { const T0 = -15 + a + 0.5, Pm = (b + 0.5) * 100, q = weath(P.rock, T0, Pm), cc = q.dom === 0 ? [22, 163, 74] : q.dom === 1 ? [14, 165,
        233] : q.dom === 2 ? [168, 85, 247] : [226, 232, 240];
        const al = q.dom === 3 ? 0.5 : clamp(0.25 + 0.5 * Math.max(q.wc, q.wf), 0.25, 0.85); c.fillStyle = `rgba(${cc[0]},${cc[1]},${cc[2]},${al})`; c.fillRect(sx(T0 - 0.5), sy(Pm + 50),
          sx(T0 + 0.5) - sx(T0 - 0.5) + 1, sy(Pm - 50) - sy(Pm + 50) + 1); }
      for (const r of st.log) { c.fillStyle = "#334155"; c.beginPath(); c.arc(sx(r[4]), sy(r[5]), 5, 0, 7); c.fill(); }
      c.fillStyle = "#dc2626"; c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.arc(sx(+P.T), sy(+P.Pm), 9, 0, 7); c.fill(); c.stroke(); } });
    info(c, cw * 0.645, 42, cw * 0.345, ch - 50, "Өгөршил ба элэгдэл", [["Химийн өгөршил", nf(w.wc, 2), "#16a34a"], ["Физик (хөлдөлт-гэсэлт)", nf(w.wf, 2), "#0284c7"], ["Давамгайлал", DOM[w.dom], "#7c3aed"],
      ["Хүчин зүйл", AGS[res ? res.o.ag : P.ag]], ["Элэгдэл", res ? nf(res.E, 3) + " мм/жил" : stale ? "дахин ажиллуулна" : "—", "#b91c1c"], ["Шонгийн дундаж", res ? nf(res.mean, 2) + " мм" : "—"]]);
    bd.dirty();
  }
  function chart() { const L0 = st.log.slice(-8); X.bars(L0.map((r) => [`${AGS[r[0]]}·${RK[r[1]][0].split(" ")[0].slice(0, 6)}·${r[2]}°`, +r[7].toFixed(4), AGC[r[0]]])); }
  // бөөмс: бороо, тоос, цас, чулууны хэлтэрхий (туршилтын үед)
  function animParts(dt) {
    const ag = run ? run.o.ag : null, col = { water: "#93c5fd", wind: "#d6a86c", ice: "#f8fafc", grav: "#78716c" }[ag];
    if (!run) { if (parts._on) { for (let q = 0; q < NPT; q++) parts.hide(q); parts.flush(); parts._on = false; } return; }
    parts._on = true; const w0 = Tm.W, d0 = Tm.D, cx = -0.6, cz = 0.8, ys = (p) => Tm.yOf(gd.a[clamp(Math.round((p[2] - cz + d0 / 2) / d0 * (H - 1)), 0, H - 1) * W +
      clamp(Math.round((p[0] - cx + w0 / 2) / w0 * (W - 1)), 0, W - 1)]);
    for (let q = 0; q < NPT; q++) { const p = ppos[q];
      if (p[3] <= 0) { const u = (q * 0.618 + run.t * 0.37) % 1, v = (q * 0.382 + run.t * 0.13) % 1; p[0] = cx + (u - 0.5) * w0 * (ag === "wind" ? 0.2 : 1); p[2] = cz + (v - 0.5) * d0;
        p[1] = ys(p) + (ag === "water" ? 1.5 + (q % 7) * 0.2 : ag === "ice" ? 0.6 + (q % 5) * 0.15 : 0.12); p[3] = 1; parts.col(q, col); }
      if (ag === "water") p[1] -= 7 * dt; else if (ag === "ice") { p[1] -= 0.5 * dt; p[0] += Math.sin(p[2] * 3 + q) * 0.3 * dt; }
      else if (ag === "wind") { p[0] += (2.5 + (q % 5) * 0.4) * dt; p[1] = ys(p) + 0.1 + 0.2 * Math.abs(Math.sin(p[0] * 2 + q)); }
      else { p[2] += (0.8 + (q % 4) * 0.4) * dt; p[1] = ys(p) + 0.06; }
      if ((ag === "water" || ag === "ice") && p[1] < ys(p)) p[3] = 0; if (Math.abs(p[0] - cx) > w0 / 2 || Math.abs(p[2] - cz) > d0 / 2) p[3] = 0;
      parts.set(q, p[0], p[1], p[2]); }
    parts.flush();
  }
  function score() {
    const Lg = st.log, k5 = (r) => [r[1], r[2], r[3], r[4], r[5]].join("|"), byS = {}; for (const r of Lg) (byS[k5(r)] ||= new Set()).add(r[0]);
    const c1 = Object.values(byS).some((s) => s.size >= 3);
    const pair = (f, same) => { for (const a of Lg) for (const b of Lg) if (a !== b && same.every((q) => a[q] === b[q]) && f(a, b)) return [a, b]; return null; };
    const p2 = pair((a, b) => a[1] !== b[1], [0, 2, 3, 4, 5]), p3 = pair((a, b) => b[2] > a[2] && b[7] > a[7], [0, 1, 3, 4, 5]), p4 = pair((a, b) => b[3] > a[3] && b[7] < a[7], [0, 1, 2, 4, 5]);
    const c2 = !!p2, c3 = !!p3, c4 = !!p4, c5 = Lg.some((r) => r[6] === 0) && Lg.some((r) => r[6] === 1);
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0), f = (r) => `${AGS[r[0]]}, ${RK[r[1]][0]}, ${r[2]}°, ${r[3]} %: ${nf(r[7], 3)} мм/жил`;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Ижил нөхцөлд 3 ба түүнээс олон хүчин зүйлийн элэгдлийг харьцуулсан (25)<br>` +
      `${ok(c2)} Чулуулгийн нөлөөг харьцуулсан (20)${p2 ? ` — ${f(p2[0])} ↔ ${f(p2[1])}` : ""}<br>${ok(c3)} Налуу их бол элэгдэл их болохыг тогтоосон (20)${p3 ? ` — ${f(p3[0])} → ${f(p3[1])}` : ""}<br>` +
      `${ok(c4)} Ургамалжилт элэгдлийг бууруулахыг тогтоосон (15)${p4 ? ` — ${f(p4[0])} → ${f(p4[1])}` : ""}<br>${ok(c5)} Химийн ба физик өгөршил давамгайлах уур амьсгалыг хоёуланг нь бүртгэсэн (20)<br>` +
      "Лавлах: усны элэгдэл RUSLE A = R·K·LS·C·P (R — борооны эрчим, K — хөрс/чулуулгийн элэгдэмтгий, LS — налуу, C — ургамал); химийн өгөршил 10 °C-ээр ≈ 2 дахин хурдсана; " +
      "хөрс үүсэх хурд ≈ 0.01–0.1 мм/жил (ойролцоо).");
    X.step(5);
  }
  const pinsTxt = () => (res ? res.pins.map((v) => nf(v, 2)).join(" · ") : "—");
  return {
    title: "Элэгдлийн процесс: өгөршил, ус, салхи, мөс, таталцлын элэгдэл",
    goal: "Туршилтын талбай дээр <b>физик ба химийн өгөршил</b>-ийг уур амьсгалаар (Пельтьегийн бүс) харьцуулж, <b>элэгдлийн хүчин зүйл</b> (ус, салхи, мөс, таталцал)-ийн " +
      "элэгдлийн хурдыг элэгдлийн шонгоор хэмжих; хурд нь <b>чулуулаг, налуу, ургамалжилт</b>-аас хэрхэн хамаарахыг тогтоох.",
    kit: ["Налуугийн туршилтын талбай (160 × 60 м)", "Элэгдлийн шон (5 ширхэг)", "Аягат салхи хэмжүүр, борооны хэмжүүр, термометрийн бүхээг", "Өгөршлийн бүсийн диаграмм (Пельтье)", "6 төрлийн чулуулаг"],
    theory: "<b>Өгөршил</b> — чулуулаг байрандаа задрах: <b>физик</b> (хөлдөлт-гэсэлт — ус мөс болоход ≈ 9 % тэлж хагарлыг томруулна, температурын хэлбэлзэл) ба " +
      "<b>химийн</b> (уусах, исэлдэх, гидролиз; шохойн чулуу CaCO₃ + H₂O + CO₂ → Ca²⁺ + 2HCO₃⁻). Химийн өгөршил халуун чийглэгт, физик нь 0 °C орчим чийгтэй уур амьсгалд давамгайлна.<br>" +
      "<b>Элэгдэл</b> — өгөршсөн материал зөөгдөх: ус (урсац, RUSLE A = R·K·LS·C), салхи (дефляц ∝ u³, хуурай, ургамалгүй үед), мөс (хөлдөлт-гэсэлт, хэлтэрхий), " +
      "таталцал (налуу дотоод үрэлтийн өнцөг φ-ээс эгц бол нуралт). Энд хурдыг томьёогоор, хэв маягийг загвараар тооцно — коэффициент нь сургалтын утга.",
    safety: "Хээрийн талбайд элэгдлийн шонг суулгахдаа налуугийн дээд талаас доош бүү гүй (нуралт, чулуу өнхрөх). Эгц налуу, хагархай хаданд хамгаалалтын малгай өмсөнө.",
    steps: ["Чулуулаг, налуу, ургамал, уур амьсгалыг сонгож өгөршлийн бүсийг самбараас уншина.", "Хүчин зүйлийг (ус, салхи, мөс, таталцал) сольж тус бүрд «Туршилт ажиллуулах» → «Хэмжилт бүртгэх».",
      "Ижил хүчин зүйлд чулуулгийг сольж харьцуулна.", "Налуугийн өнцгийг өөрчилж (10° → 40°) хэмжинэ.", "Ургамлан бүрхэвчийг өөрчилж (0 → 80 %) харьцуулна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "ag", n: "Элэгдлийн хүчин зүйл", opts: AGO.map((k) => [k, AG[k]]), v: "water" },
      { k: "rock", n: "Чулуулаг", opts: RKO.map((k) => [k, RK[k][0]]), v: "sand" },
      { k: "sl", n: "Налуугийн өнцөг", u: "°", min: 5, max: 45, step: 5, v: 20 },
      { k: "cov", n: "Ургамлан бүрхэвч", u: "%", min: 0, max: 100, step: 10, v: 30 },
      { k: "T", n: "Жилийн дундаж температур", u: "°C", min: -15, max: 30, step: 1, v: 2 },
      { k: "Pm", n: "Жилийн хур тунадас", u: "мм", min: 50, max: 2500, step: 50, v: 350 },
      { k: "u", n: "Салхины дундаж хурд", u: "м/с", min: 2, max: 20, step: 1, v: 8 },
      { k: "yr", n: "Туршилтын хугацаа", opts: [[10, "10 жил"], [100, "100 жил"], [1000, "1000 жил"]], v: 100 },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 3, step: 0.5, v: 1 },
    ],
    actions: [{ k: "run", n: "Туршилт ажиллуулах", icon: "play", pri: true }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ талбай", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Туршилт", y: "Элэгдэл, мм/жил", type: "line", series: [] },
    cols: ["Хүчин зүйл", "Чулуулаг", "Налуу, °", "Ургамал, %", "T, °C", "Хур, мм", "Өгөршил", "Шонгийн дундаж, мм", "Элэгдэл, мм/жил"],
    view: K.view({ w: 13, h: 10, target: [-0.4, K.small ? 2.2 : 1.1, -0.2], dir: [0.45, 0.8, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.nrun = 0; st.last = null; run = null; X.clearRows(); X.result(null); X.bars([]); rgb = RGB(); build(); },
    onParam(k) {
      if (k === "sl" || k === "hx") { run = null; build(); X.step(3); }
      else if (k === "rock") { rgb = RGB(); if (res) stale = true; Tm.recolor(color); board(); X.step(2); }
      else if (k === "cov") { veg(); if (res) stale = true; board(); X.step(4); }
      else { if (res) stale = true; board(); if (k === "T" || k === "Pm") X.step(0); }
    },
    onAction(k) {
      if (k === "run") { if (run) return; startRun(false); X.note(`${AGS[P.ag]}: туршилт эхэллээ (${P.yr} жил)`); }
      else if (k === "rec") {
        if (!res) { X.note(run ? "Туршилт дуусаагүй байна" : "Эхлээд «Туршилт ажиллуулах»", true); return; }
        const o = res.o; X.row([AGS[o.ag], RK[o.rock][0], o.sl, o.cov, o.T, o.Pm, DOM[res.w.dom], nf(res.mean, 2), nf(res.E, 3)]);
        st.log.push([o.ag, o.rock, o.sl, o.cov, o.T, o.Pm, res.w.dom, +res.E.toFixed(5), o.u]); if (st.log.length > 40) st.log.shift(); chart(); board();
        X.note(`Бүртгэв: ${AGS[o.ag]} — ${nf(res.E, 3)} мм/жил`); if (stale) X.note("Анхаар: параметр өөрчлөгдсөн — бүртгэсэн нь сүүлийн туршилтын утга");
      }
      else if (k === "new") { st.seed = seed0(); run = null; build(); X.note("Шинэ талбай (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); cups.rotation.y += (+P.u * 0.6) * dt;
      if (run) { const t0 = performance.now(); run.t += dt; while (run.k < NCH && run.k < run.t / 2.4 * NCH + 1 && performance.now() - t0 < 6) chunk(); if (run.k >= NCH && run.t >= 2.4) finish(); }
      animParts(dt);
    },
    read: () => [["Туршилт", run ? `явж байна ${nf(Math.min(run.k / NCH, run.t / 2.4) * 100, 0)} %` : res ? "дууссан" : "эхлээгүй"], ["Элэгдлийн хурд", res ? nf(res.E, 3) : "—", "мм/жил"],
      ["Шонгийн дундаж бууралт", res ? nf(res.mean, 2) : "—", "мм"], ["Шон Ш1…Ш5", pinsTxt(), "мм"], ["Хамгийн их элэгдэл (талбайд)", res ? nf(res.mx, 1) : "—", "мм"],
      ["Химийн өгөршлийн индекс", nf(weath(P.rock, +P.T, +P.Pm).wc, 2)], ["Физик өгөршлийн индекс", nf(weath(P.rock, +P.T, +P.Pm).wf, 2)], ["Давамгайлах өгөршил", DOM[weath(P.rock, +P.T, +P.Pm).dom]]],
    busy: () => !!run,
    snap: () => pack({ seed: st.seed, log: st.log, nrun: st.nrun, last: st.last }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 9).map((r) => [oneOf(r[0], AGO, "water"), oneOf(r[1], RKO, "sand"), num(r[2], 5, 45, 20), num(r[3], 0, 100, 30),
        num(r[4], -15, 30, 2), num(r[5], 50, 2500, 350), Math.round(num(r[6], 0, 3, 3)), num(r[7], 0, 1e3, 0), num(r[8], 2, 20, 8)]);
      st.nrun = Math.round(num(s.nrun, 0, 1e6, 0)); const l = s.last && typeof s.last === "object" ? s.last : null; run = null;
      if (sd !== st.seed) { st.seed = sd; } rgb = RGB(); build(); chart();
      if (l) { const o = { ag: oneOf(l.ag, AGO, "water"), rock: oneOf(l.rock, RKO, "sand"), sl: num(l.sl, 5, 45, 20), cov: num(l.cov, 0, 100, 30), T: num(l.T, -15, 30, 2), Pm: num(l.Pm, 50, 2500, 350),
        u: num(l.u, 2, 20, 8), yr: oneOf(l.yr, [10, 100, 1000], 100) }, n = Math.round(num(l.n, 0, 1e6, 0));
        if (o.sl !== g0.sl) { g0 = plot0(o.sl); g0.sl = o.sl; }
        run = { o, k: 0, t: 0, g: GK.gclone(g0), R: rx(hash(st.seed, n, 7)), n }; while (run.k < NCH) chunk(); finish(); stale = JSON.stringify(o) !== JSON.stringify(cur()); board(); }
    },
    dispose() {},
  };
};

/* ======================= fluvial — суваг (flume) дээрх Хьюлстремийн туршилт ======================= */
M.fluvial = (X, K, B, G) => {
  const LOW = G.low, NG = LOW ? 80 : 160, NI = LOW ? 30 : 60, NP = LOW ? 140 : 280, FZ = 0.6, FW = 0.9, FY = 0.9, DH = 0.32, X0 = -4.6, X1 = 4.2, BX0 = -1.9, BX1 = 2.3, TX = 2.9;
  const DS = [0.002, 0.01, 0.05, 0.2, 0.5, 1, 4, 16, 64], DN = ["шавар", "лаг (тоос)", "лаг (бүдүүн)", "нарийн элс", "дунд элс", "бүдүүн элс", "хайрга (жижиг)", "хайрга", "чулуу (хайргатас)"];
  const ZN = ["Тунах", "Зөөгдөх", "Элэгдэх"], ZC = ["#ca8a04", "#0891b2", "#dc2626"], A0 = 0.8, B0 = 25, TS = 30, FEED = 20, QH = 0.6; // QH: Q (л/с) = 0.6·v (см/с), b 0.3 м, h 0.2 м
  // Хьюлстремийн муруй (сургалтын ойролцоо томьёо, d — мм, v — см/с, гүн ≈ 1 м)
  const vE = (d) => 2.52 * Math.pow(d, -0.571) + 35 * Math.sqrt(d), vD = (d) => 9 * Math.pow(d, 0.75);
  // тунах хурд — Фергюсон–Чёрч (байгалийн ширхэг), м/с
  const wF = (d) => { const D = d / 1000, R = 1.65, g = 9.81, nu = 1e-6; return R * g * D * D / (18 * nu + Math.sqrt(0.75 * 1.0 * R * g * D * D * D)); };
  const P = X.p, st = { seed: seed0(), log: [], nm: 0, feed: false, last: null };
  let meas = null, trapM = 0, ph = 0; const WC0 = X.col("#3b82f6"), WC1 = X.col("#8a6a3a");
  const cal = () => 0.9 + 0.2 * rx(hash(st.seed, 3))();
  const S = () => { const d = +P.d, v = Math.pow(400, (+P.pump - 1) / 99) * cal(), w = wF(d) * 100, us = 0.07 * v, Pr = w / (0.4 * us), ve = vE(d), vd = vD(d), z = v >= ve ? 2 : v >= vd ? 1 : 0;
    const fs = clamp((2.5 - Pr) / 1.7, 0, 1), qe = z === 2 ? Math.min(400, 40 * Math.pow(v / ve - 1, 1.5)) : 0, qf = st.feed && z >= 1 ? FEED : 0, q = qe + qf;
    return { d, v, w, us, Pr, ve, vd, z, fs, qe, qf, q, qb: q * (1 - fs), qs: q * fs, N: Math.max(0, (v - A0) / B0), Q: QH * v, L: w > 1e-6 ? v * 20 / w : Infinity }; };
  const mode = (Pr) => (Pr > 2.5 ? "ёроолын ачаа (өнхрөх, үсрэх)" : Pr > 1.2 ? "холимог (үсрэх + жинлэгдэх)" : Pr > 0.8 ? "жинлэгдэх ачаа" : "бүрэн жинлэгдэх (угаагдах ачаа)");
  // ---------- 3D: суваг, насос, хаалт, барьц, дээж авагч, хурд хэмжүүрийн тэрэг ----------
  const Lf = X1 - X0, xc = (X0 + X1) / 2;
  for (const lx of [-4.2, -0.2, 3.8]) for (const s of [-1, 1]) { const lg = X.box(0.08, FY - 0.08, 0.08, "#475569", { m: 0.5 }); lg.position.set(lx, 0, FZ + s * 0.5); X.g.add(lg); }
  const floor = X.box(Lf + 0.2, 0.08, FW + 0.1, "#334155", { m: 0.3 }); floor.position.set(xc, FY - 0.08, FZ); X.g.add(floor);
  for (const s of [-1, 1]) { const wl = X.box(Lf, 0.62, 0.025, X.glass()); wl.position.set(xc, FY - 0.02, FZ + s * FW / 2); X.g.add(wl);
    const rl = X.box(Lf, 0.03, 0.05, "#94a3b8", { m: 0.7 }); rl.position.set(xc, FY + 0.6, FZ + s * FW / 2); X.g.add(rl); }
  const bed = X.box(BX1 - BX0, 0.06, FW - 0.04, K.own("#c8a978", { r: 0.95 })); bed.position.set((BX0 + BX1) / 2, FY, FZ); X.g.add(bed);
  X.tag(bed, "Туршилтын хэсгийн ёроол — сонгосон ширхэгийн хурдас");
  const wbox = X.box(Lf - 0.05, DH, FW - 0.04, K.own("#3b82f6", { r: 0.1, op: 0.26 })); wbox.position.set(xc, FY, FZ); X.g.add(wbox);
  const wsurf = G.water(Lf - 0.05, FW - 0.04, FY + DH, { at: [xc, 0, FZ], opacity: 0.45, amp: 0.008, color: "#3b82f6" });
  const tank = X.box(0.8, FY + 0.7, 1.3, "#1e3a5f", { m: 0.2 }); tank.position.set(X0 - 0.45, 0, FZ); X.g.add(tank); X.tag(tank, "Оролтын сав — урсгалыг тайвшруулна");
  const pump = X.cyl(0.2, 0.2, 0.36, "#1d4ed8", { m: 0.4 }); pump.position.set(X0 - 0.4, 0, FZ + 1.05); X.g.add(pump); X.tag(pump, "Насос — урсгалын хурдыг тохируулна");
  X.g.add(X.tube([[X0 - 0.4, 0.36, FZ + 1.05], [X0 - 0.4, FY + 0.9, FZ + 0.9], [X0 - 0.45, FY + 0.85, FZ + 0.2]], 0.05, "#64748b"));
  X.g.add(X.tube([[X1 + 0.15, 0.4, FZ], [X1 + 0.6, 0.2, FZ + 0.6], [X0 - 0.4, 0.12, FZ + 1.05]], 0.05, "#64748b"));
  const gate = X.box(0.04, DH + 0.06, FW - 0.04, "#94a3b8", { m: 0.6 }); gate.position.set(X1 - 0.03, FY, FZ); X.g.add(gate); X.tag(gate, "Сүүлийн хаалт — гүнийг 20 см барина");
  const trap = X.box(0.5, 0.32, FW - 0.06, X.glass()); trap.position.set(TX, FY - 0.4, FZ); X.g.add(trap); X.tag(trap, "Ёроолын ачааны барьц — 30 с-д цугларсан хурдасыг жигнэнэ");
  const tfill = X.box(0.46, 0.3, FW - 0.1, "#a16207"); tfill.position.set(TX, FY - 0.39, FZ); tfill.scale.y = 0.001; X.g.add(tfill);
  const bot = X.vessel("cyl", { r: 0.09, h: 0.5, marks: 10, color: "#bfdbfe", level: 0.1 }); bot.g.position.set(TX + 0.55, 0, FZ + 0.9); X.g.add(bot.g);
  X.tag(bot.glass || bot.g, "Жинлэгдэх ачааны дээж авагч — 1 л усны хурдсыг шүүж жигнэнэ");
  X.g.add(X.tube([[TX + 0.5, FY + 0.12, FZ + FW / 2 - 0.05], [TX + 0.55, FY + 0.55, FZ + 0.7], [TX + 0.55, 0.55, FZ + 0.9]], 0.018, "#e2e8f0"));
  const hop = X.cyl(0.22, 0.05, 0.32, "#78716c", { open: true, m: 0.3 }); hop.position.set(-3.6, FY + 0.75, FZ); X.g.add(hop); X.tag(hop, "Хурдас тэжээгч — будсан хурдас асгана");
  const car = new T.Group(); car.position.set(0.9, 0, FZ); X.g.add(car);
  const cb = X.box(0.34, 0.08, FW + 0.14, "#0f172a", { m: 0.4 }); cb.position.y = FY + 0.62; car.add(cb);
  const rod = X.cyl(0.014, 0.014, 0.56, "#cbd5e1", { m: 0.8 }); rod.position.y = FY + 0.12; car.add(rod);
  const prop = new T.Group(); prop.position.set(-0.04, FY + 0.15, 0); car.add(prop); prop.add(X.sphere(0.03, "#f59e0b", { seg: 12 }));
  for (let q = 0; q < 3; q++) { const bl = X.box(0.012, 0.08, 0.03, "#f59e0b"); bl.geometry.translate(0, -0.04, 0); bl.rotation.x = q * Math.PI * 2 / 3; prop.add(bl); }
  const scr = X.screen(0.5, 0.22, { px: 256 }); scr.mesh.position.set(0, FY + 0.82, FW / 2 + 0.08); car.add(scr.mesh); X.tag(car, "Урсгалын хурд хэмжүүр (сэнстэй): v = a + b·N");
  // ширхэг (InstancedMesh): ёроолынх NG, тэжээгчийнх NI
  const GI = K.inst(K.ballGeo(), NG + NI, { r: 0.85 }), gx = new Float32Array(NG + NI), gy = new Float32Array(NG + NI), gz = new Float32Array(NG + NI), gm = new Uint8Array(NG + NI);
  const gh = new Float32Array(NG * 2), gph = new Float32Array(NG + NI); let rad = 0.03, spawn = 0;
  const parts = G.parts(NP, { size: 0.045, color: "#a16207" }), px = new Float32Array(NP), py = new Float32Array(NP), pz = new Float32Array(NP);
  function grains() {
    const R = rx(hash(st.seed, 11)), d = +P.d; rad = clamp(0.006 + 0.0125 * (Math.log10(d) + 3), 0.008, 0.07);
    const cols = d < 0.06 ? ["#8b7355", "#7c6a55", "#9a8466"] : d < 2 ? ["#d6b98a", "#c8a978", "#e0c79c", "#b89668"] : ["#8d8a86", "#a8a29e", "#78716c", "#b5aa9a"];
    bed.material.color.copy(X.col(d < 0.06 ? "#8b7355" : d < 2 ? "#c8a978" : "#8d8a86"));
    for (let q = 0; q < NG; q++) { gh[q * 2] = BX0 + 0.05 + R() * (BX1 - BX0 - 0.1); gh[q * 2 + 1] = FZ + (R() - 0.5) * (FW - 0.14); gx[q] = gh[q * 2]; gz[q] = gh[q * 2 + 1]; gy[q] = FY + 0.06 + rad * 0.7; gm[q] = 0;
      gph[q] = R() * 6.28; GI.set(q, gx[q], gy[q], gz[q], rad * (0.8 + 0.4 * R())); GI.color(q, cols[q % cols.length]); }
    for (let q = NG; q < NG + NI; q++) { gm[q] = 0; GI.hide(q); GI.color(q, "#7c2d12"); }
    for (let q = 0; q < NP; q++) { px[q] = X0 + R() * Lf; py[q] = FY + 0.08 + R() * (DH - 0.1); pz[q] = FZ + (R() - 0.5) * (FW - 0.1); }
  }
  // ---------- Хьюлстремийн самбар ----------
  const bd = G.board(1024, 600, { w: 6.4, at: [0, 1.05, -1.5], tilt: -0.1, title: "Хьюлстремийн муруй" });
  for (const sx of [-2.9, 2.9]) { const lg = X.box(0.1, 1.12, 0.1, "#57534e"); lg.position.set(sx, 0, -1.55); X.g.add(lg); }
  function board() {
    const s = S(), c = bgB(bd, "Хьюлстремийн муруй — элэгдэх, зөөгдөх, тунах бүс"), cw = bd.cw, ch = bd.ch, ds = [];
    for (let k = 0; k <= 60; k++) ds.push(10 ** (-3 + k * 5 / 60));
    KIT.plot(c, 8, 44, cw * 0.64, ch - 50, [{ pts: ds.map((d) => [d, vE(d)]), c: "#dc2626", w: 4 }, { pts: ds.map((d) => [d, vD(d)]), c: "#ca8a04", w: 4, dash: [10, 6] }],
      { s: 16, logx: true, logy: true, xr: [0.001, 100], yr: [0.1, 1000], xl: "Ширхэгийн хэмжээ d, мм", yl: "Урсгалын хурд v, см/с", legend: false, over: (sx, sy) => {
        for (let k = 0; k < 60; k++) { const d0 = ds[k], d1 = ds[k + 1], dm = Math.sqrt(d0 * d1), x0 = sx(d0), x1 = sx(d1) + 1;
          c.fillStyle = "rgba(220,38,38,.10)"; c.fillRect(x0, sy(1000), x1 - x0, sy(vE(dm)) - sy(1000));
          c.fillStyle = "rgba(8,145,178,.12)"; c.fillRect(x0, sy(vE(dm)), x1 - x0, sy(Math.max(0.1, vD(dm))) - sy(vE(dm)));
          c.fillStyle = "rgba(202,138,4,.12)"; c.fillRect(x0, sy(Math.max(0.1, vD(dm))), x1 - x0, sy(0.1) - sy(Math.max(0.1, vD(dm)))); }
        tx(c, "ЭЛЭГДЭХ", sx(0.02), sy(400), { s: 18, w: 800, c: "#b91c1c" }); tx(c, "ЗӨӨГДӨХ", sx(0.012), sy(8), { s: 18, w: 800, c: "#0e7490" });
        tx(c, "ТУНАХ", sx(8), sy(0.4), { s: 18, w: 800, c: "#a16207" });
        for (const r of st.log) { c.fillStyle = ZC[r[3]]; c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); c.arc(sx(r[0]), sy(clamp(r[2], 0.1, 1000)), 6, 0, 7); c.fill(); c.stroke(); }
        c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.beginPath(); c.arc(sx(s.d), sy(clamp(s.v, 0.1, 1000)), 10, 0, 7); c.stroke(); } });
    info(c, cw * 0.655, 44, cw * 0.335, ch - 52, "Одоогийн нөхцөл", [["Ширхэг d", nf(s.d, s.d < 0.1 ? 3 : 1) + " мм"], ["Тунах хурд w", nf(s.w, s.w < 0.1 ? 4 : 2) + " см/с", "#7c3aed"],
      ["Элэгдэх босго", nf(s.ve, 1) + " см/с", "#dc2626"], ["Тунах босго", nf(s.vd, s.vd < 1 ? 3 : 1) + " см/с", "#a16207"], ["Роузын тоо P", nf(s.Pr, s.Pr < 1 ? 3 : 1)],
      ["Хэмжилт", String(st.log.length)]]);
    bd.dirty();
  }
  function chart() { X.plotSet(0, st.log.map((r) => [r[2], r[5] / TS])); X.plotSet(1, st.log.map((r) => [r[2], r[6] * QH * r[2] / 1000])); }
  let scrK = "";
  function screenUpd(s) { const k = nf(s.N, 2); if (k === scrK) return; scrK = k; scr.set([`N = ${k} эрг/с`]); }
  function score() {
    const Lg = st.log, by = {}; for (const r of Lg) (by[r[0]] ||= []).push(r);
    const thr = []; for (const d of Object.keys(by)) { const rs = by[d], no = rs.filter((r) => r[3] < 2).map((r) => r[2]), ye = rs.filter((r) => r[3] === 2).map((r) => r[2]);
      if (no.length && ye.length) { const a = Math.max(...no), b = Math.min(...ye); if (b > a) thr.push([+d, Math.sqrt(a * b), vE(+d)]); } }
    const c1 = thr.filter((t) => Math.abs(t[1] / t[2] - 1) < 0.35).length >= 3;
    const fine = Lg.filter((r) => r[0] <= 0.01 && r[3] < 2), sand = Lg.filter((r) => r[0] >= 0.2 && r[0] <= 0.5 && r[3] === 2), c2 = fine.some((a) => sand.some((b) => a[2] >= b[2]));
    const c3 = Lg.some((r) => r[7] && r[3] === 0) && Lg.some((r) => r[7] && r[3] === 1), c4 = Lg.some((r) => r[4] > 2.5 && r[5] > 0) && Lg.some((r) => r[4] < 1.2 && r[6] > 0), c5 = Lg.length >= 6;
    const sc = (c1 ? 30 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 3 ба түүнээс олон ширхэгийн элэгдэх босгыг хүрээлж тогтоосон, муруйгаас ±35 % дотор (30)` +
      (thr.length ? "<br>&nbsp;&nbsp;" + thr.map((t) => `d ${nf(t[0], t[0] < 0.1 ? 3 : 1)} мм: хэмжсэн ≈ ${nf(t[1], 1)}, муруй ${nf(t[2], 1)} см/с`).join("; ") : "") +
      `<br>${ok(c2)} Нарийн шавар, лаг элснээс хэцүү элэгддэг (муруйн хонхор) болохыг харуулсан (20)<br>${ok(c3)} Тэжээгчтэй үед тунах ба зөөгдөх бүсийг хоёуланг нь ажигласан (20)` +
      `<br>${ok(c4)} Ёроолын ачаа (P > 2.5) ба жинлэгдэх ачаа (P < 1.2)-г хоёуланг нь хэмжсэн (20)<br>${ok(c5)} 6 ба түүнээс олон хэмжилт (10)<br>` +
      "Лавлах: элсний (0.2–0.5 мм) элэгдэх босго ≈ 20–30 см/с — хамгийн бага; шавар наалдамхай тул ≈ 1 м/с хүртэл; Роузын тоо P = w / (κ·u*), κ = 0.4.");
    X.step(5);
  }
  return {
    title: "Голын элэгдэл: Хьюлстремийн муруй, ёроолын ба жинлэгдэх ачаа",
    goal: "Лабораторийн <b>суваг (flume)</b> дээр урсгалын хурдыг хэмжүүрээр хэмжиж, ширхэгийн хэмжээ бүрт <b>элэгдэх, зөөгдөх, тунах</b> бүсийг тогтоон " +
      "<b>Хьюлстремийн муруй</b> дээр цэг тавих; <b>ёроолын ачаа</b>-г барьцаар, <b>жинлэгдэх ачаа</b>-г дээжээр хэмжих.",
    kit: ["Ус эргэлтийн суваг (8.8 м загвар, өргөн 0.3 м, гүн 0.2 м)", "Насос, оролтын сав, сүүлийн хаалт", "Сэнстэй урсгалын хурд хэмжүүр (тэрэгтэй)", "Ёроолын ачааны барьц, жин",
      "Жинлэгдэх ачааны дээж авагч (1 л)", "Хурдас тэжээгч (будсан хурдас)", "Хьюлстремийн самбар"],
    theory: "Урсгал ширхэгийг хөдөлгөх эсэх нь хурд v ба ширхэгийн хэмжээ d-ээс хамаарна. <b>Хьюлстремийн муруй</b>: элсийг (0.2–0.5 мм) хамгийн бага хурдаар элэгдүүлнэ; " +
      "том ширхэг хүнд тул, шавар (d < 0.01 мм) наалдамхай, ёроол гөлгөр тул илүү их хурд шаардана. Хөдөлсөн ширхэг <b>тунах босго</b>-оос доош хурдад л тунана.<br>" +
      "Тунах хурд w (Фергюсон–Чёрч): w = R·g·D² / (18ν + √(0.75·R·g·D³)), R = 1.65. Динамик хурд u* ≈ 0.07·v. <b>Роузын тоо</b> P = w/(0.4·u*): P > 2.5 — ёроолын ачаа (өнхрөх, үсрэх), " +
      "P < 1.2 — жинлэгдэх ачаа. Хурд хэмжүүр: v = a + b·N (a = 0.8 см/с, b = 25 см/эрг). Ачааны коэффициент нь сургалтын утга.",
    safety: "Насосыг ус дүүргэсний дараа асаана; цахилгаан утас, залгуурыг уснаас хол байлгана. Сувагт гараа хийхээс өмнө насосыг унтраа.",
    steps: ["Ширхгийн хэмжээг сонгож, насосыг бага чадлаас эхлүүлнэ.", "Тэрэгний дэлгэцээс эргэлт N-ийг уншиж v = a + b·N-ээр хурдыг тооцно.",
      "Чадлыг алхам алхмаар нэмж, ширхэг хөдөлж эхлэх (элэгдэх) хурдыг тогтооно — «Хэмжилт (30 с)».", "Ширхгийн хэмжээг сольж (шавар … хайрга) давтана — муруйн хонхрыг олно.",
      "Хурдас тэжээгчийг асааж тунах ба зөөгдөх бүсийг ажиглана; ёроолын ба жинлэгдэх ачааг харьцуулна.", "«Дүгнэлт» — оноо ба муруйтай харьцуулалт."],
    params: [
      { k: "pump", n: "Насосны чадал", u: "%", min: 1, max: 100, step: 1, v: 60 },
      { k: "d", n: "Ширхэгийн хэмжээ", opts: DS.map((d, i) => [d, `${d} мм — ${DN[i]}`]), v: 0.5 },
    ],
    actions: [{ k: "meas", n: "Хэмжилт (30 с)", icon: "rec", pri: true }, { k: "feed", n: "Хурдас тэжээгч асаах", icon: "play" }, { k: "new", n: "Шинэ туршилт", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт",
      icon: "check" }],
    chart: { x: "Урсгалын хурд v, см/с", y: "Ачаа, г/с", type: "scatter", series: [{ n: "Ёроолын ачаа", c: "#a16207" }, { n: "Жинлэгдэх ачаа", c: "#0891b2" }] },
    cols: ["d, мм", "Чадал, %", "N, эрг/с", "v, см/с", "Бүс", "Роуз P", "Барьц, г (30 с)", "Дээж, мг/л", "Тэжээгч"],
    view: K.view({ w: 10.5, h: 8.2, target: [-0.4, K.small ? 2.6 : 1.7, -0.1], dir: [0.1, 0.62, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.nm = 0; st.feed = false; st.last = null; meas = null; trapM = 0; tfill.scale.y = 0.001; spawn = 0; X.clearRows(); X.result(null); chart();
      X.act("feed", { n: "Хурдас тэжээгч асаах" }); grains(); board(); },
    onParam(k) { if (k === "d") { grains(); X.step(3); } else X.step(2); board(); },
    onAction(k) {
      if (k === "meas") { if (meas) return; meas = { t: 0, s: S() }; trapM = 0; X.note("Барьцыг хоосолж, 30 с хэмжилт эхэллээ (×10 хурдасгасан)"); }
      else if (k === "feed") { st.feed = !st.feed; X.act("feed", { n: st.feed ? "Тэжээгч унтраах" : "Хурдас тэжээгч асаах" }); X.step(4); board(); }
      else if (k === "new") { st.seed = seed0(); grains(); board(); X.note("Шинэ туршилт — насосны тохируулга өөрчлөгдлөө; хурдыг хэмжүүрээр шалга"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); const s = S(), vv = clamp(0.25 + 0.9 * Math.log10(1 + s.v / 5), 0.25, 2.6); ph += dt;
      prop.rotation.x -= Math.min(s.N, 4) * Math.PI * 2 * dt; screenUpd(s);
      // ёроолын ширхэг: элэгдлийн бүсэд хөдөлнө
      const fm = s.z === 2 ? clamp((s.v / s.ve - 1) * 1.5, 0.08, 1) : 0, bedY = FY + 0.06 + rad * 0.7;
      for (let q = 0; q < NG; q++) {
        if (gm[q] === 0 && fm > 0 && (q / NG) < fm) gm[q] = s.fs > 0.5 ? 3 : 1;
        if (gm[q] && !fm) gm[q] = 0;
        if (gm[q] === 1) { gx[q] += vv * (0.25 + 0.2 * Math.sin(gph[q])) * dt; gph[q] += dt * 6; gy[q] = bedY + Math.abs(Math.sin(gph[q])) * Math.min(0.06, rad * 2) * (1 - s.fs);
          if (gx[q] > TX - 0.2 && gx[q] < TX + 0.2) { gy[q] -= 0.3; } if (gx[q] > TX + 0.25) { gx[q] = BX0 + 0.05; gy[q] = bedY; } }
        else if (gm[q] === 3) { gx[q] += vv * 0.9 * dt; gph[q] += dt; gy[q] = FY + 0.1 + (DH - 0.14) * (0.5 + 0.45 * Math.sin(gph[q] * 1.7 + q)); if (gx[q] > X1 - 0.1) gx[q] = X0 + 0.1; }
        GI.set(q, gx[q], gy[q], gz[q], rad * (0.85 + 0.3 * ((q * 7) % 5) / 5));
      }
      // тэжээгчийн ширхэг: тунах зай L = U·h/w (дэлгэцийн масштабаар)
      if (st.feed) { spawn += dt * (LOW ? 6 : 10); while (spawn >= 1) { spawn--; const q = NG + (st.nm * 7 + Math.floor(ph * 10)) % NI; if (gm[q] === 0 || gm[q] === 4) { gm[q] = 2;
        gx[q] = -3.6 + 0.08 * Math.sin(q * 3.1);
        gy[q] = FY + DH - 0.02; gz[q] = FZ + 0.12 * Math.cos(q * 2.3); gph[q] = 0; } } }
      const wv = Math.max(0.004, vv * s.w / Math.max(0.01, s.v));
      for (let q = NG; q < NG + NI; q++) { if (gm[q] === 0) continue;
        if (gm[q] === 2) { gx[q] += vv * dt; gy[q] -= wv * dt; if (gy[q] <= bedY) { gy[q] = bedY; gm[q] = s.z >= 1 && s.Pr > 1.2 ? 5 : s.z >= 1 ? 6 : 4; } }
        else if (gm[q] === 5) { gx[q] += vv * 0.3 * dt; gph[q] += dt * 6; gy[q] = bedY + Math.abs(Math.sin(gph[q])) * 0.03; }
        else if (gm[q] === 6) { gy[q] = FY + 0.1 + (DH - 0.14) * (0.5 + 0.45 * Math.sin(ph * 1.3 + q)); gx[q] += vv * 0.9 * dt; }
        if (gm[q] === 4 && s.z >= 1) gm[q] = s.Pr > 1.2 ? 5 : 6;
        if (gx[q] > X1 - 0.05 || (gm[q] === 5 && gx[q] > TX - 0.2 && gx[q] < TX + 0.2)) { gm[q] = 0; GI.hide(q); continue; }
        GI.set(q, gx[q], gy[q], gz[q], Math.max(0.012, rad)); }
      // жинлэгдэх ачааны бөөмс (концентрацид пропорциональ)
      const na = Math.round(clamp(s.qs / 40, 0, 1) * NP);
      for (let q = 0; q < NP; q++) { if (q >= na) { parts.set(q, 0, -50, 0); continue; } px[q] += vv * dt * (0.9 + 0.2 * Math.sin(q)); if (px[q] > X1 - 0.05) px[q] = X0 + 0.05;
        parts.set(q, px[q], py[q] + 0.02 * Math.sin(ph * 2 + q), pz[q]); }
      parts.flush();
      const tb = clamp(s.qs / 60, 0, 1); wbox.material.color.copy(WC0).lerp(WC1, tb); wbox.material.opacity = 0.26 + 0.3 * tb;
      // хэмжилт: 30 с (×10)
      if (meas) { meas.t += dt * 10; const s0 = meas.s; trapM = s0.qb * Math.min(meas.t, TS); tfill.scale.y = Math.max(0.001, clamp(trapM / 600, 0, 1));
        bot.setLevel?.(clamp(meas.t / TS, 0.05, 0.9)); bot.setColor?.(s0.qs > 1 ? "#b08a5a" : "#bfdbfe", 0.7);
        if (meas.t >= TS) { const R = rx(hash(st.seed, 97, st.nm)), n1 = 1 + 0.04 * (R() - 0.5), n2 = 1 + 0.08 * (R() - 0.5), n3 = 1 + 0.01 * (R() - 0.5);
          const vm = (A0 + B0 * s0.N) * n3, Mb = s0.qb * TS * n1, C = s0.qs * 1000 / s0.Q * n2, row = [s0.d, +P.pump, +nf(s0.N, 3), +vm.toFixed(2), s0.z, +s0.Pr.toFixed(3), +Mb.toFixed(1), +C.toFixed(1),
            st.feed ? 1 : 0];
          st.nm++; st.log.push([row[0], row[1], row[3], row[4], row[5], row[6], row[7], row[8]]); if (st.log.length > 40) st.log.shift(); st.last = row; meas = null;
          X.row([row[0], row[1], nf(row[2], 2), nf(row[3], 1), ZN[row[4]], nf(row[5], row[5] < 1 ? 3 : 1), nf(row[6], 1), nf(row[7], 1), row[8] ? "асаалттай" : "—"]);
          chart(); board(); X.note(`Хэмжилт: v = ${nf(vm, 1)} см/с — ${ZN[s0.z].toLowerCase()} бүс`); X.step(s0.z === 2 ? 3 : 2); } }
    },
    read: () => { const s = S(), l = st.last; return [["Эргэлт N (хэмжүүр)", nf(s.N, 2), "эрг/с"], ["Урсгалын хурд v = a + b·N", nf(A0 + B0 * s.N, 1), "см/с"], ["Ус зарцуулалт Q", nf(s.Q, 1), "л/с"],
      ["Ширхэг d", nf(s.d, s.d < 0.1 ? 3 : 1), "мм"], ["Тунах хурд w", nf(s.w, s.w < 0.1 ? 4 : 2), "см/с"], ["Роузын тоо P", nf(s.Pr, s.Pr < 1 ? 3 : 1)], ["Ачааны төрөл", mode(s.Pr)],
      ["Ажиглалт", s.z === 2 ? "ёроолын ширхэг хөдөлж байна" : st.feed ? (s.z === 1 ? "тэжээгчийн хурдас зөөгдөж байна" : "тэжээгчийн хурдас тунаж байна") : "ёроол хөдлөхгүй"],
      ["Тунах зай (h = 20 см) L = v·h/w", Number.isFinite(s.L) && s.L < 1e5 ? nf(s.L / 100, 2) : "> 1000", "м"],
      ["Сүүлийн хэмжилт", meas ? `явж байна ${nf(meas.t, 0)} / ${TS} с` : l ? `барьц ${nf(l[6], 1)} г · дээж ${nf(l[7], 1)} мг/л` : "—"]]; },
    busy: () => !!meas,
    snap: () => pack({ seed: st.seed, log: st.log, nm: st.nm, feed: st.feed, last: st.last }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.nm = Math.round(num(s.nm, 0, 1e6, 0)); st.feed = s.feed === true; meas = null;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [oneOf(r[0], DS, 0.5), num(r[1], 1, 100, 50), num(r[2], 0, 2000, 0), Math.round(num(r[3], 0, 2, 0)),
        num(r[4], 0, 1e9, 1), num(r[5], 0, 1e6, 0), num(r[6], 0, 1e9, 0), r[7] ? 1 : 0]);
      st.last = Array.isArray(s.last) && s.last.length === 9 ? s.last.map((v) => num(v, 0, 1e9, 0)) : null;
      X.act("feed", { n: st.feed ? "Тэжээгч унтраах" : "Хурдас тэжээгч асаах" }); grains(); chart(); board();
    },
    dispose() {},
  };
};

/* ======================= delta — голын цутгал, дельтийн ургалт ======================= */
M.delta = (X, K, B, G) => {
  const LOW = G.low, W = LOW ? 81 : 97, H = LOW ? 55 : 65, CELL = LOW ? 60 : 50, DT = 25, NS = 300, SH = Math.round(H * 0.154), IC = W >> 1, FC = 5, NPT = LOW ? 120 : 240;
  const CL = { bird: "Сэрвээ / шувууны хөл (голын)", arc: "Нуман (холимог)", cusp: "Хошуу (давалгааны)", tide: "Түрлэгийн (урт тууз, хоолой)" }, CLO = Object.keys(CL);
  const CLS = { bird: "сэрвээ", arc: "нуман", cusp: "хошуу", tide: "түрлэгийн" };
  const P = X.p, st = { seed: seed0(), log: [] }, flux = new Float32Array(W * H), FP = new Float32Array(W * H), SB = new Float32Array(W * H);
  let FX = null, mt = { t: 0, A: 0, pr: 0, wd: 0, sh: 0, ro: 1, mo: 0 }, ck = "";
  const dom = () => { const q = +P.qs, w = +P.wave, t = +P.tide, s = q + w + t || 1; return { r: q / s, w: w / s, t: t / s }; };
  const trueCl = () => { const d = dom(); return d.r >= 0.5 ? "bird" : d.w >= 0.5 ? "cusp" : d.t >= 0.5 ? "tide" : "arc"; };
  const cI = (i, j) => Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i));
  function init() {
    const N = noise(hash(st.seed, 21)), g = grid(W, H, 0, CELL); flux.fill(0); FP.fill(0);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let z = j < SH ? 1.7 + 0.25 * (SH - j) : -1.5 - 0.22 * (j - SH) * 65 / H;
      z += 0.25 * N.fbm(i * 0.15, j * 0.15, { oct: 3 }); if (j < SH + 1 && Math.abs(i - IC) <= 1) z = -1.6; g.a[j * W + i] = z; }
    return g;
  }
  // нэг алхам (25 жил): хурдастай урсгалын «багц» (parcel) — инерц, далан (levee), ёроол угаах, давалгааны тэгшлэл, түрлэгийн сунгалт — сургалтын загвар
  function step(g, s) {
    const R = rx(hash(st.seed, s, 77)), a = g.a, qs = +P.qs, wv = +P.wave, td = +P.tide, tot = qs + wv + td || 1, rr = qs / tot, tt = td / tot, np = LOW ? 40 : 60;
    const Hs = 0.2 + 1.2 * tt, inert = 1 + 2 * rr + 3 * tt, lev = 0.1 * rr, L0 = 0.25 * qs / 6 * (60 / np); flux.fill(0);
    for (let p = 0; p < np; p++) {
      let i = IC + R.int(-1, 1), j = 0, d = 2, load = L0, sea = 0;
      for (let l = 0; l < 300 && load > 1e-4; l++) {
        let ws = 0; const wq = [0, 0, 0, 0, 0, 0, 0, 0];
        for (let q = 0; q < 8; q++) { const dd = (q - d + 8) % 8, f = dd === 0 ? inert : dd === 1 || dd === 7 ? 1 : dd === 2 || dd === 6 ? 0.12 : 0; if (!f) continue;
          const ii = i + D8[q][0], jj = j + D8[q][1]; if (ii < 0 || ii >= W || jj < 0) continue; if (jj >= H) { wq[q] = f; ws += f; continue; }
          const n = jj * W + ii, dep = Hs - a[n]; if (dep <= 0.03) continue; const w = f * dep * Math.sqrt(dep) * (1 + Math.min(FP[n], 30) / 15); wq[q] = w; ws += w; }
        if (!ws) break; let r = R() * ws, q = 0; for (; q < 7; q++) { r -= wq[q]; if (r <= 0) break; } while (!wq[q]) q = (q + 1) % 8;
        i += D8[q][0]; j += D8[q][1]; d = q; if (j >= H) break;
        const n = j * W + i, z = a[n]; flux[n]++; if (j < SH) continue;
        const la = (d + 2) % 8, lb = (d + 6) % 8, za = a[cI(i + D8[la][0], j + D8[la][1])], zb = a[cI(i + D8[lb][0], j + D8[lb][1])];
        if (za > Hs - 0.05 && zb > Hs - 0.05) { sea = 0; continue; }
        sea++;
        if (FP[n] > FC && sea <= 3 && lev > 0) for (const qq of [la, lb]) { const ii = i + D8[qq][0], jj = j + D8[qq][1]; if (ii < 0 || ii >= W || jj >= H) continue; const m = jj * W + ii;
          if (FP[m] <= FC && a[m] > -1 && a[m] < Hs + 0.3) { const dz = Math.min(load * lev, Hs + 0.3 - a[m]); a[m] += dz; load -= dz; } }
        const dep = Math.max(0, -z), pd = Math.min(0.5, 0.05 + 0.06 * sea) / (1 + dep / 3), dz = Math.min(load * pd, Hs + 0.25 - z); if (dz > 0) { a[n] += dz; load -= dz; }
      }
    }
    for (let k = W * SH; k < W * H; k++) if (flux[k] > FC) { const e = 0.01 * Math.min(flux[k] - FC, 20) * (1 + 2 * tt); a[k] = Math.max(-2.2, a[k] - e); }
    FP.set(flux);
    if (td > 0) { SB.set(a); const c = 0.45 * tt; for (let j = SH; j < H - 1; j++) for (let i = 0; i < W; i++) { const k = j * W + i, z = SB[k];
      if (z > -2.5 && z < Hs + 0.3 && FP[k] <= FC) a[k] = z + c * (SB[k - W] + SB[k + W] - 2 * z); } }
    if (wv > 0) { SB.set(a); const c = 0.0051 * wv * 2500 / (CELL * CELL); for (let j = SH - 1; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i, z = SB[k]; if (z <= -4 || z >= 1.2) continue;
      a[k] = z + c * (SB[j * W + Math.max(0, i - 1)] + SB[j * W + Math.min(W - 1, i + 1)] + SB[Math.max(0, j - 1) * W + i] + SB[Math.min(H - 1, j + 1) * W + i] - 4 * z); } }
  }
  // алхам бүрийн хэмжилт: шинэ хуурай газар, түрэлт, өргөн, эргийн шугам, салааны ам
  function extra(g) {
    const a = g.a, c = CELL / 1000; let n = 0, jm = SH - 1, i0 = W, i1 = -1, sh = 0; const mo = new Uint8Array(W * H);
    for (let j = SH; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (a[k] > 0) { n++; if (j > jm) jm = j; if (i < i0) i0 = i; if (i > i1) i1 = i;
      if ((i > 0 && a[k - 1] <= 0) || (i < W - 1 && a[k + 1] <= 0) || (j < H - 1 && a[k + W] <= 0)) sh++; }
      else if (FP[k] > FC && ((i > 0 && a[k - 1] > 0) || (i < W - 1 && a[k + 1] > 0) || a[k - W] > 0)) mo[k] = 1; }
    let m = 0; const stk = []; for (let k = 0; k < W * H; k++) if (mo[k] === 1) { m++; mo[k] = 2; stk.push(k); while (stk.length) { const q = stk.pop(), qi = q % W, qj = (q / W) | 0;
      for (const [dx, dy] of D8) { const ii = qi + dx, jj = qj + dy; if (ii < 0 || ii >= W || jj < 0 || jj >= H) continue; const r = jj * W + ii; if (mo[r] === 1) { mo[r] = 2; stk.push(r); } } } }
    const f = new Uint8Array(W * H); for (let k = 0; k < W * H; k++) f[k] = Math.min(255, FP[k]);
    return { A: n * c * c, pr: Math.max(0, jm - SH + 1) * c, wd: i1 >= i0 ? (i1 - i0 + 1) * c : 0, sh: sh * c, mo: Math.min(m, 12), f };
  }
  const color = (z, i, j) => { const k = j * W + i, f = FX ? FX[k] : 0;
    if (z > 0) { if (f > FC) return mixc([96, 165, 250], [37, 99, 235], clamp((f - FC) / 25, 0, 1)); if (j < SH) return mixc([122, 154, 78], [98, 128, 62], clamp(z / 4, 0, 1));
      return z < 0.5 ? mixc([222, 204, 150], [186, 196, 120], z / 0.5) : mixc([150, 180, 96], [92, 140, 70], clamp((z - 0.5) / 1.2, 0, 1)); }
    return mixc([214, 196, 150], [52, 78, 110], clamp(-z / 10, 0, 1)); };
  const bd = G.board(1024, 440, { w: 9.6, at: [0, 0.75, -4.6], tilt: -0.12, title: "Дельтийн ангилал (Галловей)" });
  for (const sx of [-4.3, 4.3]) { const lg = X.box(0.1, 0.82, 0.1, "#57534e"); lg.position.set(sx, 0, -4.65); X.g.add(lg); }
  const lbA = K.label("Голын салаа", [0, -9, 0], { wide: true }), lbS = K.label("Далай", [0, -9, 0]);
  const parts = G.parts(NPT, { size: 0.07, color: "#a16207" }), pk = new Int32Array(NPT), pn = new Int32Array(NPT), pf = new Float32Array(NPT), pl = new Float32Array(NPT);
  let Tm = null, ph = 0;
  const E = evo(X, G, { w: W, h: H, cell: CELL, dt: DT, n: NS, tk: "t", tu: 1, init, step, extra, color, sea: () => 0, size: 10, at: [0, 0, 0.4], secs: 16,
    tag: "Дельтийн загвар — гол хойноос далайд цутгана",
    built(T) { Tm = T; const p = T.c2w(IC + 4, SH + 3, 0.3); lbA.at([p.x, p.y, p.z]); const q = T.c2w(W - 6, H - 4, 0.3); lbS.at([q.x, q.y, q.z]); for (let n = 0; n < NPT; n++) spawn(n, n * 0.37); },
    pre(g, s) { FX = E.run.ex[s]?.f || null; },
    show: (g, s) => measure(g, s) });
  const key = () => [st.seed, P.qs, P.wave, P.tide, LOW ? 1 : 0].join("|");
  function restart() { E.restart(key()); E.build(); }
  function measure(g, s) { const ex = E.run.ex[s] || { A: 0, pr: 0, wd: 0, sh: 0, mo: 0 }, r = Math.sqrt(2 * ex.A / Math.PI); mt = { t: s * DT, A: ex.A, pr: ex.pr, wd: ex.wd, sh: ex.sh, mo: ex.mo,
    ro: ex.A > 0.01 ? ex.sh / (Math.PI * r) : 1, el: ex.wd > 0 ? ex.pr / ex.wd : 0 }; board(); chart(s); }
  // ---------- урсгалын бөөмс: салаагаар урсаж, амнаас далайд «хурдасны үүл» болно ----------
  function spawn(n, u) { pk[n] = cI(IC + ((n % 3) - 1), 0); pn[n] = pk[n] + W; pf[n] = u % 1; pl[n] = 0; }
  function nextOf(k, n) { const i = k % W, j = (k / W) | 0; if (!FX) return k + W; let best = -1, bk = -1;
    for (const [dx, dy] of [[0, 1], [-1, 1], [1, 1], [-1, 0], [1, 0]]) { const ii = i + dx, jj = j + dy; if (ii < 0 || ii >= W || jj >= H) continue; const q = jj * W + ii,
      v = FX[q] + (dy ? 2 : 0) + ((n * 7 + q) % 5) * 0.4;
      if (v > best) { best = v; bk = q; } } return bk < 0 ? k : bk; }
  function animParts(dt) {
    if (!Tm || !E.dg) return; const a = E.dg.a, sp = 6 + 4 * +P.qs / 10;
    for (let n = 0; n < NPT; n++) { pf[n] += sp * dt; let guard = 0;
      while (pf[n] >= 1 && guard++ < 4) { pf[n] -= 1; pk[n] = pn[n]; const j = (pk[n] / W) | 0; if (j >= H - 1 || (FX && FX[pk[n]] <= FC && j > SH)) pl[n] += 1;
        if (pl[n] > 4 + (n % 5) || j >= H - 1) { spawn(n, n * 0.13 + ph); break; } pn[n] = pl[n] > 0 ? Math.min(W * H - 1, pk[n] + W + ((n % 3) - 1)) : nextOf(pk[n], n); }
      const k0 = pk[n], k1 = pn[n], f = pf[n], i = lerp(k0 % W, k1 % W, f), j = lerp((k0 / W) | 0, (k1 / W) | 0, f), z = Math.max(0, lerp(a[k0], a[k1], f));
      parts.set(n, Tm.g.position.x - Tm.W / 2 + Tm.W * i / (W - 1), Tm.yOf(z) + 0.04 + (pl[n] ? 0.02 : 0), Tm.g.position.z - Tm.D / 2 + Tm.D * j / (H - 1)); }
    parts.flush();
  }
  function board() {
    const c = bgB(bd, `Дельтийн ангилал (Галловей) — t = ${nf(mt.t, 0)} жил`), cw = bd.cw, ch = bd.ch, d = dom(), x0 = 40, y0 = 70, tw = cw * 0.5, th = ch - 120;
    const V = [[x0 + tw / 2, y0], [x0, y0 + th], [x0 + tw, y0 + th]], pt = (r, w, t) => [r * V[0][0] + w * V[1][0] + t * V[2][0], r * V[0][1] + w * V[1][1] + t * V[2][1]];
    const reg = [[[1, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], "#fde68a"], [[0, 1, 0], [0.5, 0.5, 0], [0, 0.5, 0.5], "#bfdbfe"], [[0, 0, 1], [0.5, 0, 0.5], [0, 0.5, 0.5], "#bbf7d0"],
      [[0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5], "#fecaca"]];
    for (const [p1, p2, p3, cc] of reg) { c.fillStyle = cc; c.beginPath(); c.moveTo(...pt(...p1)); c.lineTo(...pt(...p2)); c.lineTo(...pt(...p3)); c.closePath(); c.fill(); }
    c.strokeStyle = "#334155"; c.lineWidth = 3; c.beginPath(); c.moveTo(...V[0]); c.lineTo(...V[1]); c.lineTo(...V[2]); c.closePath(); c.stroke();
    tx(c, "ГОЛ (хурдас)", V[0][0], V[0][1] - 14, { s: 19, w: 800, c: "#92400e", a: "center" }); tx(c, "ДАВАЛГАА", V[1][0], V[1][1] + 22, { s: 19, w: 800, c: "#1d4ed8", a: "left" });
    tx(c, "ТҮРЛЭГ", V[2][0], V[2][1] + 22, { s: 19, w: 800, c: "#15803d", a: "right" });
    const lb = (r, w, t, s) => { const p = pt(r, w, t); tx(c, s, p[0], p[1], { s: 16, w: 700, c: "#1e293b", a: "center" }); };
    lb(0.72, 0.14, 0.14, "сэрвээ"); lb(0.14, 0.72, 0.14, "хошуу"); lb(0.14, 0.14, 0.72, "түрлэгийн"); lb(0.34, 0.33, 0.33, "нуман");
    for (const r of st.log) { const s = r[0] + r[1] + r[2] || 1, p = pt(r[0] / s, r[1] / s, r[2] / s); c.fillStyle = r[10] === r[11] ? "#16a34a" : "#dc2626"; c.beginPath(); c.arc(p[0], p[1], 7, 0, 7); c.fill(); }
    const p = pt(d.r, d.w, d.t); c.fillStyle = "#0f172a"; c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.arc(p[0], p[1], 11, 0, 7); c.fill(); c.stroke();
    info(c, cw * 0.58, 44, cw * 0.41, ch - 52, "Дельтийн хэмжилт", [["Шинэ хуурай газар", nf(mt.A, 2) + " км²"], ["Далай руу түрэлт", nf(mt.pr, 2) + " км"], ["Өргөн", nf(mt.wd, 2) + " км"],
      ["Түрэлт / өргөн", nf(mt.el, 2), "#b45309"], ["Эргийн хотгор-гүдгэр", nf(mt.ro, 2)], ["Салааны ам", String(mt.mo), "#2563eb"]]);
    bd.dirty();
  }
  function chart(s) {
    if (ck !== "d") { ck = "d"; X.chartCfg({ x: "Хугацаа, жил", y: "км², км", type: "line", series: [{ n: "Шинэ хуурай газар, км²", c: "#65a30d" }, { n: "Түрэлт, км", c: "#b45309" }] }); }
    const ex = E.run.ex.slice(0, Math.min(s, E.run.done) + 1), th = thin(ex.map((e, q) => [q * DT, e]), 100); X.plotSet(0, th.map(([t, e]) => [t, +e.A.toFixed(3)])); X.plotSet(1, th.map(([t, e]) => [t,
      +e.pr.toFixed(3)]));
  }
  function score() {
    const Lg = st.log, done = Lg.filter((r) => r[3] >= 5000), c1 = new Set(done.map((r) => r[11])).size >= 3, c2 = Lg.filter((r) => r[10] === r[11]).length >= 3;
    const bE = done.filter((r) => r[11] === "bird").map((r) => r[7]), cE = done.filter((r) => r[11] === "cusp").map((r) => r[7]), c3 = bE.length > 0 && cE.length > 0 && Math.max(...bE) > Math.max(...cE);
    const by = {}; for (const r of Lg) (by[r.slice(0, 3).join("|")] ||= []).push(r);
    const c4 = Object.values(by).some((a) => a.some((p) => a.some((q) => q[3] > p[3] && q[4] > p[4]))), c5 = Lg.some((r) => r[9] >= 2);
    const sc = (c1 ? 30 : 0) + (c2 ? 25 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 3 өөр давамгайллын дельтийг ≥ 5000 жил ургуулж бүртгэсэн (30)<br>${ok(c2)} 3 ба түүнээс олон хэлбэрийг зөв таасан (25) — ` +
      `${Lg.filter((r) => r[10] === r[11]).length}/${Lg.length}<br>${ok(c3)} Голын давамгайлсан дельт давалгааныхаас сунасан (түрэлт/өргөн их) болохыг харуулсан (20)` +
      (bE.length && cE.length ? ` — ${nf(Math.max(...bE), 2)} ба ${nf(Math.max(...cE), 2)}` : "") + `<br>${ok(c4)} Ижил нөхцөлд хугацааны явцад талбай өсөхийг бүртгэсэн (15)<br>` +
      `${ok(c5)} 2 ба түүнээс олон салаа (ам) үүссэнийг бүртгэсэн (10)<br>Лавлах: Миссисипи — шувууны хөл (голын), Нил — нуман, Тибр, Сан-Франциско — хошуу (давалгааны), Ганг-Брахмапутр — түрлэгийн.`);
    X.step(5);
  }
  const lagRow = () => (E.lag() ? [["Тооцоолж байна", nf(E.run.done / NS * 100, 0), "%"]] : []);
  return {
    title: "Голын цутгал: дельтийн ургалт ба хэлбэр",
    goal: "Гол далайд цутгахад <b>хурдас хуримтлагдаж дельт ургах</b>, <b>салаа (distributary)</b> үүсэхийг 7500 жилийн 3D загвараар ажиглах; " +
      "<b>гол, давалгаа, түрлэг</b>-ийн давамгайллаар дельтийн хэлбэр (сэрвээ, нуман, хошуу, түрлэгийн) хэрхэн өөрчлөгдөхийг таамаглаж шалгах.",
    kit: ["Далайн эргийн загвар (DEM, 50 м нүд)", "Голын урсгал ба хурдасны загвар", "Давалгаа, түрлэгийн тохиргоо", "Цаг хугацааны гулсуур (0–7500 жил)", "Галловейн гурвалжин самбар"],
    theory: "Голын урсгал далайд орж хурд нь буурахад хурдас тунаж <b>дельт</b> үүснэ: амсарт хурдас хуримтлагдаж арал (ам дахь далан) үүсч, урсгал хоёр тийш салаалан <b>салаа</b> үүсгэнэ, " +
      "салааны хажуугаар байгалийн далан (levee) өндөрсөнө.<br><b>Галловейн ангилал:</b> голын хурдас давамгайлбал — сунасан <b>сэрвээ, шувууны хөл</b>; давалгаа давамгайлбал хурдсыг эргийн " +
      "дагуу тарааж <b>хошуу</b> (гөлгөр, гурвалжин); түрлэг давамгайлбал урсгалын дагуу урт тууз, өргөн хоолой; холимог үед <b>нуман</b>. Загварын коэффициент — сургалтын утга.",
    safety: "Дельтийн намагт хээрийн ажилд түрлэгийн цагийн хуваарийг шалгаж, суваг гатлахдаа аврах хантааз өмсөнө. Шавар намаг руу ганцаараа бүү ор.",
    steps: ["Гол, давалгаа, түрлэгийн хүчийг тохируулж дельтийн хэлбэрийг «Таамаг»-аас сонгоно.", "«Хугацааг гүйлгэх» — дельт ургаж, салаа үүсэхийг ажиглана.",
      "7500 жилд «Хэмжилт бүртгэх» — таамгаа шалгана.", "Давалгаа эсвэл түрлэгийг давамгайлуулж давтана.", "Хэд хэдэн хугацаанд талбайн өсөлтийг бүртгэнэ.", "«Дүгнэлт» — оноо ба жишиг дельттэй харьцуулалт."],
    params: [
      { k: "qs", n: "Голын хурдасны урсац", u: "", min: 1, max: 10, step: 1, v: 8 },
      { k: "wave", n: "Давалгааны хүч", u: "", min: 0, max: 10, step: 1, v: 1 },
      { k: "tide", n: "Түрлэгийн хүч", u: "", min: 0, max: 10, step: 1, v: 1 },
      { k: "guess", n: "Таамаг: дельтийн хэлбэр", opts: CLO.map((k) => [k, CL[k]]), v: "bird" },
      { k: "t", n: "Хугацаа", u: "жил", min: 0, max: NS * DT, step: 25, v: 0 },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 10, max: 80, step: 5, v: 40 },
    ],
    actions: [{ k: "play", n: "Хугацааг гүйлгэх", icon: "play", pri: true }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ эрэг", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, жил", y: "км², км", type: "line", series: [{ n: "Шинэ хуурай газар, км²", c: "#65a30d" }] },
    cols: ["Гол", "Давалгаа", "Түрлэг", "t, жил", "Талбай, км²", "Түрэлт, км", "Түрэлт/өргөн", "Ам", "Таамаг", "Бодит", "Үнэлгээ"],
    view: camT(K, 12, 10.5, 1.3, -1.2),
    reset() { st.seed = seed0(); st.log = []; ck = ""; X.clearRows(); X.result(null); E.setPlay(false); restart(); E.show(E.idx()); },
    onParam(k) {
      if (k === "qs" || k === "wave" || k === "tide") { restart(); X.step(3); }
      else if (k === "hx") { E.build(); for (let n = 0; n < NPT; n++) spawn(n, n * 0.37); }
      else if (k === "guess") { X.step(0); board(); }
      else E.need = true;
    },
    onAction(k) {
      if (k === "play") { E.setPlay(!E.play); X.step(1); }
      else if (k === "rec") {
        if (E.lag()) { X.note("Энэ хугацааны тооцоо дуусаагүй байна — түр хүлээнэ үү", true); return; }
        const tc = trueCl(), g = P.guess, r = [+P.qs, +P.wave, +P.tide, mt.t, +mt.A.toFixed(3), +mt.pr.toFixed(3), +mt.wd.toFixed(3), +mt.el.toFixed(3), +mt.ro.toFixed(3), mt.mo, g, tc];
        st.log.push(r); if (st.log.length > 30) st.log.shift();
        X.row([r[0], r[1], r[2], nf(r[3], 0), nf(r[4], 2), nf(r[5], 2), nf(r[7], 2), r[9], CLS[g], CLS[tc], g === tc ? "✓ зөв" : "✗"]); board();
        X.note(g === tc ? `Зөв: ${CLS[tc]} дельт` : `Бодит хэлбэр: ${CLS[tc]} — таамаг: ${CLS[g]}`, g !== tc); X.step(2);
      }
      else if (k === "new") { st.seed = seed0(); restart(); X.note("Шинэ эрэг (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); ph += dt; E.tick(dt); animParts(dt); },
    read: () => [["Хугацаа", nf(mt.t, 0), "жил"], ["Шинэ хуурай газар", nf(mt.A, 2), "км²"], ["Далай руу түрэлт", nf(mt.pr, 2), "км"], ["Дельтийн өргөн", nf(mt.wd, 2), "км"],
      ["Түрэлт / өргөн", nf(mt.el, 2)], ["Эргийн шугам / хагас тойрог", nf(mt.ro, 2)], ["Салааны ам", String(mt.mo)],
      ["Давамгайлал (гол : давалгаа : түрлэг)", (() => { const d = dom(); return `${nf(d.r * 100, 0)} : ${nf(d.w * 100, 0)} : ${nf(d.t * 100, 0)} %`; })()]].concat(lagRow()),
    busy: () => E.play,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 30).filter((r) => Array.isArray(r) && r.length >= 12).map((r) => [num(r[0], 1, 10, 5), num(r[1], 0, 10, 0), num(r[2], 0, 10, 0), num(r[3], 0, NS * DT, 0), num(r[4], 0, 1e3, 0),
        num(r[5], 0, 1e3, 0), num(r[6], 0, 1e3, 0), num(r[7], 0, 1e3, 0), num(r[8], 0, 1e3, 1), Math.round(num(r[9], 0, 12, 0)), oneOf(r[10], CLO, "arc"), oneOf(r[11], CLO, "arc")]);
      if (sd !== st.seed) st.seed = sd; if (key() !== E.key) restart(); ck = ""; E.sync();
    },
    dispose() {},
  };
};

/* ======================= depo — Стоксын хууль, тунах хурд, ангилагдал, давхарлал ======================= */
M.depo = (X, K, B, G) => {
  const DS = [0.004, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1], DN = ["шавар", "нарийн лаг", "лаг", "бүдүүн лаг", "маш нарийн элс", "нарийн элс", "дунд элс", "бүдүүн элс"];
  const MN = { qz: ["Кварц", 2650, "#e7d9b8"], fs: ["Хээрийн жонш", 2560, "#e8b4a0"], mg: ["Магнетит", 5180, "#3f3f46"], co: ["Нүүрс", 1350, "#1c1917"] }, MNO = Object.keys(MN);
  const HC = 1.0, LC = ["#a8a29e", "#c8b08a", "#d6b98a", "#b08a5a"], P = X.p, st = { seed: seed0(), log: [], nd: 0, mix: false };
  const mu = (T) => 2.414e-5 * Math.pow(10, 247.8 / (T + 273.15 - 140)); // Па·с (Фогелийн томьёо)
  // w — Стокс (Re < 1) ба бөмбөрцгийн ерөнхий томьёо (Фергюсон–Чёрч, C₂ = 0.4), м/с
  const W = (d, rho, T, fl) => { let D = d / 1000, rs = rho; if (fl && d < 0.02) { D = Math.min(0.06, d * 6) / 1000; rs = 1000 + (rho - 1000) * 0.25; }
    const m = mu(T), nu = m / 1000, Rg = (rs - 1000) / 1000 * 9.81, ws = (rs - 1000) * 9.81 * D * D / (18 * m), w = Rg * D * D / (18 * nu + Math.sqrt(0.3 * Math.abs(Rg) * D * D * D));
    return { ws, w, Re: Math.abs(w) * D / nu, nu, m }; };
  const cur = () => W(+P.d, MN[P.mn][1], +P.T, !!P.fl);
  const fT = (s) => (!Number.isFinite(s) ? "—" : s < 60 ? nf(s,
    1) + " с" : s < 3600 ? `${Math.floor(s / 60)} мин ${Math.round(s % 60)} с` : s < 86400 ? `${Math.floor(s / 3600)} ц ${Math.round(s % 3600 / 60)} мин` : nf(s / 86400, 1) + " хоног");
  const fL = (m) => (m < 1000 ? nf(m, m < 10 ? 2 : 0) + " м" : nf(m / 1000, 1) + " км");
  // ---------- 3D: тунах хоолой (1 м-ийн тэмдэгтэй), секундомер, нуурын сав (хурдасны тархалт) ----------
  const col = X.vessel("cyl", { r: 0.3, h: 2.5, marks: 10, color: "#dbeafe", level: 0.93, op: 0.35 }); col.g.position.set(-3, 0, 0); X.g.add(col.g);
  X.tag(col.glass, "Тунах хоолой — дээд ба доод тэмдгийн хооронд 1 м");
  const yTop = 2.15, yBot = 0.45; for (const y of [yTop, yBot]) { const r = X.cyl(0.315, 0.315, 0.015, "#dc2626"); r.position.set(-3, y, 0); X.g.add(r); }
  K.label("0 м", [-2.55, yTop, 0]); K.label("1 м", [-2.55, yBot, 0]);
  const sw = X.screen(1.1, 0.42, { px: 300 }); sw.mesh.position.set(-3, 0.6, 0.75); sw.mesh.rotation.x = -0.35; X.g.add(sw.mesh); X.tag(sw.mesh, "Секундомер (загварын цаг)");
  const lay = []; for (let q = 0; q < 4; q++) { const c = X.cyl(0.27, 0.27, 0.06, LC[q]); c.position.set(-3, 0.14 + q * 0.06, 0); c.scale.y = 0.001; X.g.add(c); lay.push(c); }
  const BI = K.inst(K.ballGeo(), 12, { r: 0.7 }); let drop = null;
  const tank = X.box(4.4, 0.9, 1.0, X.glass()); tank.position.set(2.0, 0.12, 0); X.g.add(tank); X.tag(tank, "Нуурын сав — гол орж ирэхэд ширхэг тунах зай L = U·h/w");
  const tw = X.box(4.36, 0.78, 0.96, K.own("#60a5fa", { r: 0.1, op: 0.3 })); tw.position.set(2.0, 0.14, 0); X.g.add(tw);
  const inl = X.cyl(0.08, 0.08, 0.6, "#64748b"); inl.rotation.z = Math.PI / 2; inl.position.set(-0.4, 0.8, 0); X.g.add(inl);
  const DI = K.inst(K.boxGeo(), DS.length, { r: 0.9 }), lbL = K.label("", [0, -9, 0]);
  const rul = X.screen(4.4, 0.36, { px: 880, bg: "#f8fafc" }); rul.mesh.position.set(2.0, 0.05, 0.62); rul.mesh.rotation.x = -1.2; X.g.add(rul.mesh);
  const LX = (L) => -0.15 + 4.3 * clamp(Math.log10(Math.max(1, L)) / 5, 0, 1);
  function lake() {
    const U = +P.U, h = +P.h; for (let q = 0; q < DS.length; q++) { const w = W(DS[q], MN[P.mn][1], +P.T, !!P.fl).w, L = U * h / Math.max(1e-9, w), x = LX(L), sel = DS[q] === +P.d;
      DI.set(q, x, 0.14, (q - 3.5) * 0.1, 0.16, 0.03 + 0.02 * (DS.length - q) / DS.length + (sel ? 0.04 : 0), 0.09); DI.color(q, sel ? "#dc2626" : LC[Math.min(3, q >> 1)]);
      if (sel) { lbL.at([x, 0.5, (q - 3.5) * 0.1]); lbL.set(`${DS[q]} мм: L ≈ ${fL(L)}`); } }
    rul.set((c, Wd, Hd) => { c.fillStyle = "#334155"; c.font = "700 22px system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
      for (let e = 0; e <= 5; e++) { const x = (0.15 + 4.3 * e / 5) / 4.4 * Wd; c.fillRect(x - 1, 0, 2, Hd * 0.35); c.fillText(["1 м", "10 м", "100 м", "1 км", "10 км", "100 км"][e], clamp(x, 40, Wd - 50),
        Hd * 0.68); } });
  }
  function chart() {
    const m = MN[P.mn][1], line = []; for (let k = 0; k <= 30; k++) { const lg = -2.5 + k * 2.5 / 30; line.push([+lg.toFixed(3), W(10 ** lg, m, +P.T, false).ws * 1000]); }
    X.plotSet(0, line); X.plotSet(1, st.log.map((r) => [+Math.log10(r[0]).toFixed(3), r[5]]).sort((a, b) => a[0] - b[0]));
  }
  function swSet(t, txt) { sw.set([txt, t]); }
  function score() {
    const Lg = st.log, ds = new Set(Lg.map((r) => r[0])), c1 = ds.size >= 4;
    const fine = Lg.filter((r) => r[0] <= 0.05 && !r[3]), crs = Lg.filter((r) => r[0] >= 0.5 && !r[3]), c2 = fine.some((r) => Math.abs(r[5] / r[6] - 1) < 0.1) && crs.some((r) => r[5] / r[6] < 0.7);
    const pr = (f) => { for (const a of Lg) for (const b of Lg) if (a !== b && f(a, b)) return [a, b]; return null; };
    const pT = pr((a, b) => a[0] === b[0] && a[1] === b[1] && a[3] === b[3] && b[2] > a[2] && b[5] > a[5]), pR = pr((a, b) => a[0] === b[0] && a[2] === b[2] && a[3] === b[3] && b[1] > a[1] && b[5] > a[5]);
    const c3 = !!pT, c4 = !!pR, c5 = st.mix && Lg.some((r) => r[3] && r[0] < 0.02);
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 4 ба түүнээс олон ширхэгийн тунах хурдыг хэмжсэн (25)<br>${ok(c2)} Нарийн ширхэгт Стоксын хууль биелж (±10 %), бүдүүнд хазайхыг (< 70 %) харуулсан (20)` +
      `<br>${ok(c3)} Дулаан усанд зуурамтгай бага тул хурдан тунахыг харьцуулсан (15)${pT ? ` — ${pT[0][2]} °C: ${nf(pT[0][5], 3)}, ${pT[1][2]} °C: ${nf(pT[1][5], 3)} мм/с` : ""}` +
      `<br>${ok(c4)} Нягт их эрдэс хурдан тунахыг харьцуулсан (20)<br>${ok(c5)} Холимог асгаж ангилагдсан давхарга, давстай усанд шаврын бөөгнөрлийг ажигласан (20)<br>` +
      "Лавлах: Стокс w = (ρₛ − ρ)·g·d²/(18μ), Re < 1 үед (кварц d ≲ 0.07 мм); 20 °C-д μ ≈ 1.0 мПа·с, 0 °C-д ≈ 1.8 мПа·с; 0.002 мм шавар 1 м-т ≈ 3 хоног тунана.");
    X.step(5);
  }
  return {
    title: "Хурдасны хуримтлал: Стоксын хууль, ангилагдал, давхарлал",
    goal: "Тунах хоолойд ширхгийн <b>тунах хурд</b>-ыг 1 м-ийн замаар хэмжиж <b>Стоксын хууль</b>-тай харьцуулах; ширхгийн хэмжээ, нягт, усны температур (зуурамтгай) ба давсны нөлөө; " +
      "холимгоос <b>ангилагдсан давхарга</b> үүсэх, нуурын сав дахь <b>хурдасны тархалт</b> (L = U·h/w)-ыг тогтоох.",
    kit: ["Тунах хоолой (1 м-ийн тэмдэгтэй)", "Секундомер", "Ширхэгийн дээж (0.004–1 мм)", "Эрдэс: кварц, хээрийн жонш, магнетит, нүүрс", "Термометр", "Нуурын савны загвар, логарифм шугам"],
    theory: "Шингэнд унах ширхэгт таталцал − Архимедийн хүч = эсэргүүцэл болоход тогтмол <b>тунах хурд</b> тогтоно. Re < 1 (жижиг ширхэг) үед <b>Стоксын хууль</b>: w = (ρₛ − ρ)·g·d²/(18μ) — " +
      "хурд d²-т пропорциональ. Том ширхэгт эргүүлэг үүсч хурд Стоксоос бага (ерөнхий томьёо: w = R·g·d²/(18ν + √(0.75·C₂·R·g·d³))). Усны зуурамтгай μ температур буурахад ихэснэ.<br>" +
      "Давстай усанд шаврын ширхэг <b>бөөгнөрч</b> (флокуляц) хурдан тунана. Холимог тунахад бүдүүн нь эхэлж — <b>ангилагдсан давхарга</b> (graded bedding). " +
      "Урсгал U, гүн h-тэй нууранд ширхэг L = U·h/w зайд тунана. Бөөгнөрлийн коэффициент — сургалтын утга.",
    safety: "Шилэн хоолойг босоо, тогтвортой суурилуулна; хугарвал хэлтэрхийг гараар бүү түү. Магнетитын нунтгийг амьсгалахгүй, нүдэнд хийхгүй байх.",
    steps: ["Ширхэг, эрдэс, температурыг сонгоод «Ширхэг унагах» — 0 ба 1 м-ийн тэмдгийн хоорондох хугацааг уншина.", "w = 1 м / t-г тооцож Стоксын шулуунтай (график) харьцуулна.",
      "4 ба түүнээс олон хэмжээгээр давтана — бүдүүн ширхэгт хазайлтыг олно.", "Температур, эрдсийг сольж харьцуулна.", "«Холимог асгах» — ангилагдсан давхаргыг ажиглана; давстай ус (бөөгнөрөл)-ыг туршина.",
      "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "d", n: "Ширхэгийн хэмжээ", opts: DS.map((d, i) => [d, `${d} мм — ${DN[i]}`]), v: 0.05 },
      { k: "mn", n: "Эрдэс (нягт)", opts: MNO.map((k) => [k, `${MN[k][0]} — ${nf(MN[k][1] / 1000, 2)} г/см³`]), v: "qz" },
      { k: "T", n: "Усны температур", u: "°C", min: 0, max: 30, step: 1, v: 20 },
      { k: "fl", n: "Давстай ус (шаврын бөөгнөрөл)", bool: true, v: false },
      { k: "U", n: "Нуурт орох урсгал U", u: "м/с", min: 0.01, max: 0.5, step: 0.01, v: 0.1 },
      { k: "h", n: "Нуурын гүн h", u: "м", min: 2, max: 50, step: 1, v: 10 },
    ],
    actions: [{ k: "drop", n: "Ширхэг унагах", icon: "play", pri: true }, { k: "mix", n: "Холимог асгах", icon: "flask" }, { k: "clr", n: "Хоолойг цэвэрлэх", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "lg d (d — мм)", y: "Тунах хурд w, мм/с", type: "both", logy: true, series: [{ n: "Стоксын хууль (одоогийн нөхцөл)", c: "#94a3b8" }, { n: "Хэмжсэн", c: "#dc2626" }] },
    cols: ["d, мм", "Нягт, кг/м³", "T, °C", "Давстай", "Хугацаа (1 м)", "w хэмжсэн, мм/с", "w Стокс, мм/с", "Re"],
    view: K.view({ w: 9.2, h: 4.8, target: [-0.3, K.small ? 1.6 : 1.1, 0], dir: [0, 0.45, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.nd = 0; st.mix = false; drop = null; for (const c of lay) c.scale.y = 0.001; BI.clear(); X.clearRows(); X.result(null); swSet("", "Секундомер"); lake(); chart(); },
    onParam(k) { if (k === "T") X.step(3); else if (k === "mn") X.step(3); else if (k === "fl") X.step(4); lake(); chart(); },
    onAction(k) {
      if (k === "drop") { if (drop) return; const s = cur(), t = HC / Math.max(1e-12, s.w); drop = { t: 0, D: clamp(1.2 + Math.log10(1 + t) * 0.8, 1.2, 5), tf: t, s, mix: false };
        const r = clamp(0.012 + 0.012 * (Math.log10(+P.d) + 2.5), 0.01, 0.045); BI.set(0, -3, yTop + 0.1, 0, r); BI.color(0, MN[P.mn][2]); X.step(0); }
      else if (k === "mix") { if (drop) return; st.mix = true; drop = { t: 0, D: 4, mix: true }; X.note("Холимог асгав — бүдүүн нь түрүүлж тунана"); X.step(4); }
      else if (k === "clr") { if (drop) return; st.mix = false; for (const c of lay) c.scale.y = 0.001; BI.clear(); X.note("Хоолойг цэвэрлэв"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!drop) return; drop.t += dt; const f = clamp(drop.t / drop.D, 0, 1);
      if (drop.mix) { for (let q = 0; q < 8; q++) { const sp = [1, 0.8, 0.6, 0.45, 0.32, 0.22, 0.15, 0.1][q], y = Math.max(yBot - 0.25, yTop - (yTop - yBot + 0.3) * clamp(drop.t / drop.D / sp * 0.12, 0, 1));
          BI.set(q, -3 + 0.12 * Math.sin(q * 2.1), y, 0.12 * Math.cos(q * 1.7), 0.04 - q * 0.0035); BI.color(q, LC[Math.min(3, q >> 1)]); }
        for (let q = 0; q < 4; q++) lay[3 - q].scale.y = Math.max(0.001, clamp((f - q * 0.2) / 0.2, 0, 1)); swSet(fT(drop.t * 3600), "Холимог тунаж байна");
        if (f >= 1) { drop = null; BI.clear(); X.note("Ангилагдсан давхарга: доор бүдүүн элс, дээр шавар"); } return; }
      BI.set(0, -3, lerp(yTop + 0.1, yBot - 0.1, Math.min(1, f * 1.04)), 0, clamp(0.012 + 0.012 * (Math.log10(drop.s ? +P.d : 0.1) + 2.5), 0.01, 0.045));
      swSet(fT(drop.tf * clamp((f * 1.04 * (yTop - yBot + 0.2) - 0.1) / (yTop - yBot), 0, 1)), "t (0 → 1 м)");
      if (f >= 1) { const R = rx(hash(st.seed, st.nd, 5)), s = drop.s, tm = drop.tf * (1 + 0.03 * (R() - 0.5)), wm = HC / tm * 1000; st.nd++;
        const row = [+P.d, MN[P.mn][1], +P.T, P.fl ? 1 : 0, +tm.toPrecision(4), +wm.toPrecision(4), +(s.ws * 1000).toPrecision(4), +s.Re.toPrecision(3)];
        st.log.push(row); if (st.log.length > 40) st.log.shift(); X.row([row[0], row[1], row[2], row[3] ? "тийм" : "үгүй", fT(row[4]), nf(row[5], row[5] < 0.1 ? 4 : 2), nf(row[6], row[6] < 0.1 ? 4 : 2), nf(row[7], 3)]);
        chart(); swSet(fT(tm), "1 м — дууслаа"); X.note(`w = 1 м / ${fT(tm)} = ${nf(wm, wm < 0.1 ? 4 : 2)} мм/с`); drop = null; X.step(1); }
    },
    read: () => { const s = cur(), L = +P.U * +P.h / Math.max(1e-12, s.w), l = st.log[st.log.length - 1]; return [["Усны зуурамтгай μ", nf(s.m * 1000, 3), "мПа·с"],
      ["Тунах хурд (Стокс)", nf(s.ws * 1000, s.ws < 1e-4 ? 4 : 2), "мм/с"], ["Тунах хурд (бодит)", nf(s.w * 1000, s.w < 1e-4 ? 4 : 2), "мм/с"], ["Бодит / Стокс", nf(s.w / s.ws, 2)],
      ["Рейнольдсын тоо Re", nf(s.Re, 3)], ["1 м тунах хугацаа", fT(HC / Math.max(1e-12, s.w))], ["Нуурт тунах зай L = U·h/w", fL(L)],
      ["Сүүлийн хэмжилт", drop ? "явж байна" : l ? `${l[0]} мм: ${nf(l[5], l[5] < 0.1 ? 4 : 2)} мм/с` : "—"]]; },
    busy: () => !!drop,
    snap: () => pack({ seed: st.seed, log: st.log, nd: st.nd, mix: st.mix }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.nd = Math.round(num(s.nd, 0, 1e6, 0)); st.mix = s.mix === true; drop = null; BI.clear();
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [oneOf(r[0], DS, 0.05), num(r[1], 1000, 6000, 2650), num(r[2], 0, 30, 20), r[3] ? 1 : 0,
        num(r[4], 0, 1e9, 1), num(r[5], 0, 1e6, 0), num(r[6], 0, 1e6, 0), num(r[7], 0, 1e6, 0)]);
      for (const c of lay) c.scale.y = st.mix ? 1 : 0.001; lake(); chart();
    },
    dispose() {},
  };
};

/* ======================= terrace — голын дэнж: суурь түвшин, өргөгдөл, уур амьсгалын мөчлөг ======================= */
M.terrace = (X, K, B, G) => {
  const LOW = G.low, N = LOW ? 65 : 97, J = LOW ? 33 : 49, DX = 1200 / (N - 1), DT = 1000, NS = 300, XC = 600, TAU = 4000, BW = 70, DROP = 10;
  const P = X.p, st = { seed: seed0(), log: [], ev: [] }, z1 = new Float32Array(N), tA = new Float32Array(N);
  let zr = 0, xcur = XC, ph = [0, 17000, 0], CUR = null, TR = [], ck = ""; const HB = 6, LE = 1;
  const xr = (t) => XC + 300 * Math.sin(2 * Math.PI * t / ph[1] + ph[0]) * (0.35 + 0.65 * Math.abs(Math.sin(2 * Math.PI * t / 61000 + ph[2]))) + 40 * Math.sin(2 * Math.PI * t / 7300 + ph[2]);
  const off = (j) => Math.round(4 * Math.sin(j / J * 5 + ph[2]));
  function extrude(g) { for (let j = 0; j < J; j++) { const o = off(j), sl = (J - 1 - j) * DX * 0.004; for (let i = 0; i < N; i++) g.a[j * N + i] = z1[clamp(i - o, 0, N - 1)] + sl; } }
  function init() {
    const R = rx(hash(st.seed, 31)), Nz = noise(hash(st.seed, 32)); ph = [R() * 6.28, 14000 + 8000 * R(), R() * 6.28]; zr = 0; xcur = XC;
    for (let i = 0; i < N; i++) { const d = Math.abs(i * DX - XC); z1[i] = Math.min(95, Math.max(2, 0.3 * (d - 420))) + 2.5 * Nz.fbm(i * 0.08, 0.5, { oct: 3 }) * clamp((d - 420) / 200, 0, 1); tA[i] = d < 420 ? 0 : -1; }
    const g = grid(N, J, 0, DX); extrude(g); return g;
  }
  // нэг алхам (1000 жил): голын ёроол тэнцвэрт түвшин рүү (τ = 4 мян. жил), гол хажуу тийш нүүж хөндийн ёроолыг тэгшилнэ, хажуу нурна — сургалтын загвар
  function step(g, s) {
    const t = (s + 1) * DT, U = +P.U, A = +P.A, w = A / 8, c = t % 1e5, sm = clamp((c - 8e4) / 2e4, 0, 1), stair = 1e5 * Math.floor(t / 1e5) + 1e5 * sm * sm * (3 - 2 * sm);
    let zq = -U * ((1 - w) * t + w * stair) / 1000 + A * 0.25 * (1 - Math.cos(2 * Math.PI * Math.min(c, 8e4) / 8e4)); // хүйтэнд хуримтлал, дулааны 20 мян. жилд зүсэлт
    for (const e of st.ev) if (t >= e * 1000 + 5000) zq -= DROP;
    zr += (zq - zr) * (1 - Math.exp(-DT / TAU)); const zf = zr + 2, tg = xr(t);
    for (let mv = Math.min(60, Math.abs(tg - xcur)), dr = Math.sign(tg - xcur); mv > 0; mv -= DX) { const ni = Math.round((xcur + dr * DX) / DX); if (ni < 0 || ni >= N) break;
      if (z1[ni] - zf > HB) { z1[ni] -= LE; break; } xcur += dr * Math.min(DX, mv); } // өндөр эрэг рүү гол нүүхгүй, аажим идэнэ
    const xc = xcur;
    for (let i = 0; i < N; i++) { const x = i * DX; if (Math.abs(x - xc) < 25 || (Math.abs(x - xc) < BW && z1[i] - zf < HB)) { z1[i] = zf; tA[i] = t; } else if (z1[i] < zf && tA[i] >= 0) { z1[i] = zf; tA[i] = t; } }
    for (let i = 0; i < N - 1; i++) { const d = z1[i + 1] - z1[i], m = 0.7 * DX; if (Math.abs(d) > m) { const e = (Math.abs(d) - m) * 0.15 * Math.sign(d); z1[i + 1] -= e; z1[i] += e; } }
    extrude(g);
  }
  const extra = (g, s) => ({ z: Float32Array.from(z1), a: Float32Array.from(tA), zr, xr: xcur, t: s * DT });
  // дэнж: тэгш (налуу < 0.06) ≥ 3 нүд, голын хөндийн ёроолоос ≥ 1.5 м дээш, голын гаралтай (нас ≥ 0)
  function terr(ex) {
    const out = [], fp = ex.zr + 2; let i = 0;
    while (i < N - 1) { let k = i; while (k < N - 1 && Math.abs(ex.z[k + 1] - ex.z[k]) / DX < 0.06 && ex.a[k] >= 0 && ex.a[k + 1] >= 0) k++;
      if (k - i + 1 >= 3) { let zs = 0, as = 0; for (let q = i; q <= k; q++) { zs += ex.z[q]; as += ex.a[q]; } const zm = zs / (k - i + 1), h = zm - fp;
        if (h > 1.5) out.push({ i0: i, i1: k, h, age: ex.t - as / (k - i + 1), side: (i + k) / 2 * DX < XC ? "З" : "Б" }); }
      i = k + 1; }
    for (let q = out.length - 1; q > 0; q--) { const a = out[q - 1], b = out[q]; if (b.i0 - a.i1 <= 2 && Math.abs(a.h - b.h) < 2) { const na = a.i1 - a.i0 + 1, nb = b.i1 - b.i0 + 1;
      a.h = (a.h * na + b.h * nb) / (na + nb); a.age = (a.age * na + b.age * nb) / (na + nb); a.i1 = b.i1; out.splice(q, 1); } }
    out.sort((a, b) => a.h - b.h); out.forEach((o, q) => (o.n = q + 1));
    for (const o of out) o.pair = out.some((p) => p !== o && p.side !== o.side && Math.abs(p.h - o.h) < 1.5);
    return out;
  }
  const ageC = (a, t) => (a < 0 ? null : t - a < 2500 ? [110, 170, 80] : KIT.ramp ? mixc([250, 204, 21], [146, 64, 14], clamp((t - a) / 2.5e5, 0, 1)) : [200, 140, 60]);
  const color = (z, i, j) => { if (!CUR) return [150, 140, 120]; const o = off(j), q = clamp(i - o, 0, N - 1), x = q * DX;
    if (Math.abs(x - CUR.xr) < 22) return WATER; const c = ageC(CUR.a[q], CUR.t); return c || mixc([150, 128, 100], [112, 140, 84], clamp((z - CUR.zr) / 120, 0, 1)); };
  const bd = G.board(1024, 420, { w: 9.6, at: [0, 0.7, -4.3], tilt: -0.12, title: "Дэнжийн хөндлөн огтлол" });
  for (const sx of [-4.3, 4.3]) { const lg = X.box(0.1, 0.78, 0.1, "#57534e"); lg.position.set(sx, 0, -4.35); X.g.add(lg); }
  const lbs = [0, 1, 2, 3].map(() => K.label("", [0, -9, 0], { wide: true }));
  const E = evo(X, G, { w: N, h: J, cell: DX, dt: DT, n: NS, tk: "t", tu: 1000, init, step, extra, color, size: 10, at: [0, 0, 0.2], secs: 15,
    tag: "Голын хөндий ба дэнжийн загвар (өнгө — гадаргын нас)", zref: () => -(+P.U * 300 + DROP * st.ev.length + 8), pre(g, s) { CUR = E.run.ex[s]; }, show: (g, s) => measure(s) });
  const key = () => [st.seed, P.U, P.A, st.ev.join(","), LOW ? 1 : 0].join("|");
  function restart() { E.restart(key()); E.hx = -1; E.build(); }
  function measure(s) {
    TR = terr(CUR); const T = E.T, jm = J >> 1;
    lbs.forEach((l, q) => { const o = TR[TR.length - 1 - q]; if (!o) { l.show(false); return; } const p = T.c2w(clamp(Math.round((o.i0 + o.i1) / 2) + off(jm), 0, N - 1), jm, 0.3);
      l.at([p.x, p.y, p.z]); l.set(`T${o.n}: ${nf(o.h, 0)} м`); l.show(true); });
    board(); chart();
  }
  function board() {
    const c = bgB(bd, `Хөндлөн огтлол — t = ${ka(CUR.t)} мян. жил (өнгө — гадаргын нас)`), cw = bd.cw, ch = bd.ch, pts = Array.from(CUR.z, (z, i) => [i * DX, z]);
    KIT.plot(c, 10, 44, cw * 0.66, ch - 50, [{ pts, c: "#44403c", w: 3 }], { s: 16, xl: "Зай, м", yl: "Өндөр, м", legend: false, over: (sx, sy) => {
      const y0 = sy(Math.min(...CUR.z) - 5); for (let i = 0; i < N; i++) { const cc = ageC(CUR.a[i], CUR.t) || [168, 150, 120]; c.fillStyle = `rgb(${cc.map(Math.round).join(",")})`;
        c.fillRect(sx(i * DX - DX / 2), sy(CUR.z[i]), sx(DX) - sx(0) + 1, y0 - sy(CUR.z[i])); }
      c.fillStyle = "#2563eb"; c.fillRect(sx(CUR.xr - 22), sy(CUR.zr + 2) - 3, sx(44) - sx(0), 6);
      for (const o of TR) tx(c, `T${o.n}`, sx((o.i0 + o.i1) / 2 * DX), sy(o.h + CUR.zr + 2) - 14, { s: 16, w: 800, c: "#7c2d12", a: "center" }); } });
    const top = TR[TR.length - 1]; info(c, cw * 0.685, 44, cw * 0.305, ch - 52, "Хэмжилт", [["Голын ёроол", nf(CUR.zr, 1) + " м", "#2563eb"], ["Дэнжийн тоо", String(TR.length)],
      ["Дээд дэнж", top ? nf(top.h, 1) + " м" : "—", "#b45309"], ["Дээд дэнжийн нас", top ? ka(top.age) + " мян. жил" : "—"], ["Хос дэнж", TR.some((o) => o.pair) ? "бий" : "үгүй"],
      ["Суурь түвшин буурсан", st.ev.length ? st.ev.map((e) => e + " мян.").join(", ") : "—"]]);
    bd.dirty();
  }
  function chart() {
    if (ck !== "t") { ck = "t"; X.chartCfg({ x: "Нас (OSL), мян. жил", y: "Голоос дээш өндөр, м", type: "scatter", series: [{ n: "Хэмжсэн дэнж", c: "#b45309" }, { n: "U·t шугам", c: "#94a3b8" }] }); }
    X.plotSet(0, st.log.flatMap((r) => r[9].map((p) => [p[1], p[0]]))); X.plotSet(1, Array.from({ length: 13 }, (_, q) => [q * 25, +(+P.U * q * 25).toFixed(2)]));
  }
  function score() {
    const Lg = st.log, c1 = Lg.some((r) => r[4] >= 2), c2 = Lg.some((r) => r[4] >= 2 && r[8]);
    const late = Lg.filter((r) => r[3] >= 150), us = [...new Set(late.map((r) => r[0]))].sort((a, b) => a - b), hi = (u) => Math.max(...late.filter((r) => r[0] === u).map((r) => r[5]));
    const c3 = us.length >= 2 && hi(us[us.length - 1]) > hi(us[0]), c4 = Lg.some((r) => r[7]), c5 = Lg.some((r) => r[2] > 0 && r[4] >= 1);
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг огтлолд 2 ба түүнээс олон дэнж хэмжсэн (25)<br>${ok(c2)} Өндөр дэнж нь хуучин (нас нь их) болохыг OSL-ээр баталсан (20)<br>` +
      `${ok(c3)} Өргөгдлийн хурд их бол дэнж өндөр болохыг ≥ 150 мян. жилд харьцуулсан (25)${us.length >= 2 ? ` — U ${us[0]}: ${nf(hi(us[0]), 0)} м, U ${us[us.length - 1]}: ${nf(hi(us[us.length - 1]), 0)} м` : ""}<br>` +
      `${ok(c4)} Хос (хоёр эрэгт ижил өндөр) дэнж олсон (15)<br>${ok(c5)} Суурь түвшин буурсны дараа шинэ дэнж үүсэхийг бүртгэсэн (15)<br>` +
      "Лавлах: зүсэлтийн хурд ≈ дэнжийн өндөр / нас; мөстлөг-мөстлөг хоорондын мөчлөг ≈ 100 мян. жил — хүйтэнд хуримтлал, дулаанд зүсэлт; хос бус дэнж — гол хажуу тийш нүүхэд.");
    X.step(5);
  }
  const lagRow = () => (E.lag() ? [["Тооцоолж байна", nf(E.run.done / NS * 100, 0), "%"]] : []);
  return {
    title: "Голын дэнж: суурь түвшин, өргөгдөл, уур амьсгалын мөчлөг",
    goal: "<b>Суурь түвшин буурах</b>, <b>өргөгдөл</b>, <b>уур амьсгалын мөчлөг</b>-өөр голын хөндийд <b>дэнж</b> үүсэхийг 300 мян. жилийн загвараар ажиглах; дэнжийн өндөр, насыг " +
      "(OSL) хөндлөн зүсэлт дээр хэмжиж харьцуулах.",
    kit: ["Голын хөндийн загвар (1.2 км өргөн)", "Хөндлөн огтлолын самбар (өнгө — гадаргын нас)", "OSL насжилт (±6 %)", "Нивелир (дэнжийн өндөр)", "Цаг хугацааны гулсуур (0–300 мян. жил)"],
    theory: "Гол хажуу тийш нүүж хөндийн ёроолыг тэгшилж (<b>урсгалын тэгш газар</b>), суурь түвшин буурах эсвэл газар өргөгдөхөд доош зүснэ. Хуучин тэгш газар голоос дээш үлдэж <b>дэнж</b> болно — " +
      "өндөр дэнж нь хуучин. Хүйтэн үед хурдас ихсэж хөндий дүүрнэ (хуримтлалын дэнж), дулаанд гол зүснэ. Хоёр эрэгт ижил өндөртэй бол <b>хос дэнж</b> (хурдан зүсэлт), " +
      "эс бөгөөс <b>хос бус</b> (гол нүүх зуур аажим зүсэлт). Зүсэлтийн хурд ≈ өндөр / нас. τ, урсгалын өргөн — сургалтын утга.",
    safety: "Дэнжийн эгц хажуу (хурдасны хана) нурж болзошгүй — ирмэг дээр бүү зогс, дээжийг доороос нь бүү ух. OSL дээжийг гэрэлгүй хоолойд авна.",
    steps: ["Хугацааг 300 мян. жил хүртэл гүйлгэж хөндий зүсэгдэхийг ажиглана.", "«Дэнж хэмжих (OSL)» — дэнж бүрийн өндөр, насыг бүртгэнэ.", "Өндөр ба насыг графикаар харьцуулна.",
      "Өргөгдлийн хурдыг сольж (жишээ нь 0.3 → 1.2 мм/жил) давтана.", "«Суурь түвшин буулгах» — шинэ дэнж үүсэхийг ажиглана.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "U", n: "Өргөгдлийн хурд U", u: "мм/жил", min: 0, max: 1.2, step: 0.1, v: 0.3 },
      { k: "A", n: "Уур амьсгалын мөчлөг (100 мян. жил): хуримтлал", u: "м", min: 0, max: 8, step: 1, v: 6 },
      { k: "t", n: "Хугацаа", u: "мян. жил", min: 0, max: 300, step: 1, v: 300 },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 0.5, max: 3, step: 0.5, v: 1 },
    ],
    actions: [{ k: "play", n: "Хугацааг гүйлгэх", icon: "play" }, { k: "rec", n: "Дэнж хэмжих (OSL)", icon: "rec", pri: true }, { k: "drop", n: "Суурь түвшин 10 м буулгах", icon: "minus" },
      { k: "new", n: "Шинэ хөндий", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Нас (OSL), мян. жил", y: "Голоос дээш өндөр, м", type: "scatter", series: [{ n: "Хэмжсэн дэнж", c: "#b45309" }] },
    cols: ["U, мм/жил", "Мөчлөг, м", "t, мян. жил", "Дэнж", "Өндөр / нас (мян. жил)", "Хос"],
    view: camT(K, 12, 10.5, 1.2, -0.9),
    reset() { st.seed = seed0(); st.log = []; st.ev = []; ck = ""; X.clearRows(); X.result(null); E.setPlay(false); restart(); E.show(E.idx()); },
    onParam(k) { if (k === "U" || k === "A") { restart(); X.step(3); } else if (k === "hx") E.build(); else E.need = true; },
    onAction(k) {
      if (k === "play") { E.setPlay(!E.play); X.step(0); }
      else if (k === "rec") {
        if (E.lag()) { X.note("Энэ хугацааны тооцоо дуусаагүй байна — түр хүлээнэ үү", true); return; }
        if (!TR.length) { X.note("Энэ үед дэнж алга — хугацааг урагшлуул эсвэл суурь түвшинг буулга", true); return; }
        const R = rx(hash(st.seed, st.log.length, 13)), ms = TR.map((o) => [+o.h.toFixed(1), +(o.age / 1000 * (1 + 0.12 * (R() - 0.5))).toFixed(1)]);
        const mono = ms.every((p, q) => !q || p[1] >= ms[q - 1][1] * 0.94), pr = TR.some((o) => o.pair), top = ms[ms.length - 1];
        st.log.push([+P.U, +P.A, st.ev.length, Math.round(CUR.t / 1000), ms.length, top[0], top[1], pr ? 1 : 0, mono ? 1 : 0, ms.slice(-6)]); if (st.log.length > 30) st.log.shift();
        X.row([nf(+P.U, 1), nf(+P.A, 0), ka(CUR.t), ms.length, ms.map((p, q) => `T${q + 1} ${nf(p[0], 0)} м / ${nf(p[1], 0)}`).join("; "), pr ? "бий" : "үгүй"]);
        chart(); X.note(`Бүртгэв: ${ms.length} дэнж, дээд нь ${nf(top[0], 0)} м, ${nf(top[1], 0)} мян. жил`); X.step(1);
      }
      else if (k === "drop") { const t = Math.round(clamp(+P.t, 0, 295)); if (st.ev.length >= 5 || st.ev.includes(t)) { X.note("Буулгалтын тоо дүүрсэн (≤ 5)", true); return; }
        st.ev.push(t); st.ev.sort((a, b) => a - b); restart(); X.note(`${t} мян. жилд суурь түвшин 10 м буурлаа (5 мян. жилийн дараа гол зүснэ)`); X.step(4); }
      else if (k === "new") { st.seed = seed0(); restart(); X.note("Шинэ хөндий (seed)"); }
      else if (k === "chk") score();
    },
    tick: (dt) => E.tick(dt),
    read: () => { const top = TR[TR.length - 1]; return [["Хугацаа", CUR ? ka(CUR.t) : "—", "мян. жил"], ["Голын ёроолын түвшин", CUR ? nf(CUR.zr, 1) : "—", "м"], ["Дэнжийн тоо", String(TR.length)],
      ["Дээд дэнжийн өндөр", top ? nf(top.h, 1) : "—", "м"], ["Дээд дэнжийн нас", top ? ka(top.age) : "—", "мян. жил"], ["Дундаж зүсэлтийн хурд", top && top.age > 0 ? nf(top.h / top.age * 1000, 2) : "—", "мм/жил"],
      ["Хос дэнж", TR.some((o) => o.pair) ? "бий" : "үгүй"]].concat(lagRow()); },
    busy: () => E.play,
    snap: () => pack({ seed: st.seed, log: st.log, ev: st.ev }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 30).filter((r) => Array.isArray(r) && r.length >= 10).map((r) => [num(r[0], 0, 2, 0), num(r[1], 0, 8, 0), Math.round(num(r[2], 0, 5, 0)), num(r[3], 0, 300, 0),
        Math.round(num(r[4], 0, 50, 0)), num(r[5], 0, 1e3, 0), num(r[6], 0, 1e4, 0), r[7] ? 1 : 0, r[8] ? 1 : 0, arr(r[9], 6).filter(Array.isArray).map((p) => [num(p[0], 0, 1e3, 0), num(p[1], 0, 1e4, 0)])]);
      st.ev = arr(s.ev, 5).map((v) => Math.round(num(v, 0, 295, 0))).filter((v, q, a) => a.indexOf(v) === q).sort((a, b) => a - b); if (sd !== st.seed) st.seed = sd;
      if (key() !== E.key) restart(); ck = ""; E.sync();
    },
    dispose() {},
  };
};

GK.engine("gmrf", M);
})();
