/* surgalt.mn — лабораторийн хөдөлгүүр «prb»: ачааны вагоны автомат агаарын тоормос (1520 мм зам) — мэргэжлийн 3D (SGPro, three r187).
   brake — вагоны доод хэсэг (рам, 18-100 тэрэг), тоормосны магистраль, төгсгөлийн кран №190, холбох хоолой Р17Б, салгах кран №372,
           агаар хуваарилагч №483 (гол ба магистралийн хэсэг, хоёр камерт сав — зүсэлттэй), нөөцийн сав 78 л, тоормосны цилиндр №188Б
           (Ø356, зүсэлттэй), авторежим №265А-1, хэвтээ хөшүүрэг, татуурга, авторегулятор №574Б, триангель, колодка, гар тоормос;
           зүтгүүрийн тал — жолоочийн кран №395 (I…VI), компрессор, гол сав, тэнцүүлэх сав, манометр; галт тэрэг — тоормосны долгион.
   Пневматик загвар: магистраль = вагон бүрийн сегментийн гинж (урсгалын инерц + үрэлт — даралтын долгион ~280 м/с), агаар хуваарилагч —
   ЗК/РК/ЗР/ТЦ-ийн төлөв, нэмэлт хий гаргалт, хуурай газар/уулын суллах горим, ачааллын горим; тогтмол алхам H (кадрын хурдаас үл хамаарна).
   Гэрээ — lab.js-ийн эхэнд; 3D — SGPro.view (lab-pro.js). Нэгж: 1 = 1 м; x — вагоны дагуу (+x зүтгүүр тийш), y — дээш (рельсийн толгой 0), z — хажуу.
   Санамсаргүй тоо — зөвхөн seed-тэй mulberry32 ба индексийн hash. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;

/* ======================= ерөнхий туслах ======================= */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const D2R = Math.PI / 180, TAU = Math.PI * 2, PA = 1.013, G9 = 9.81;
const fin = (v, d = 0) => { v = +v; return Number.isFinite(v) ? v : d; };
const nf = (v, d = 2) => (v == null || !Number.isFinite(v) ? "—" : v.toFixed(d));
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// индекс ба дугаараас тогтмол [0,1) утга (вагон бүрийн бага зэргийн ялгаа — дахин тоглуулахад ижил)
const hash = (i, k) => { let h = Math.imul((i + 1) * 374761393 + k * 668265263, 1274126177) >>> 0; h = Math.imul(h ^ (h >>> 13), 1103515245) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/* ======================= пневматик загвар ======================= */
// Эзэлхүүн л, даралт — илүүдэл бар, урсгал — бар·л/с (агаарын хэмжээ). Хуурай газар ба уулын горим, ачааллын горим, гэмтэл.
const BR = {
  H: 0.01, NMAX: 60, Lw: 13.92, L0: 17,
  Vm: 13, Vm0: 40, Vur: 20, Vgr: 1000, Vzk: 4.5, Vrk: 6, Vzr: 78, Vd: 1.0,
  alpha: 5900, beta0: 1.0, beta1: 0.007,           // магистралийн гинж: инерц (долгион ≈ 280–300 м/с) ба үрэлт
  cLeak: 0.0043, cLeak0: 0.006, cLeakF: 0.65,       // нэвчилт: эрүүл (≈0.07 бар/мин), гэмтэл (≈0.4 бар/мин — 30 вагонд жишиж, вагоны тоогоор масштаблана)
  A: 0.0995, F0: 1000, ks: 5000, eta: 0.95, nSh: 8, // цилиндр №188Б: S = π·0.356²/4; буцаах пүрш F = F0 + ks·x
  cZkRel: 0.225, cRk: 0.2, cZr: 2.5, cZkBr: 7.5, cZkM: 2.0, cFill: 1.6, cFill0: 3.0, cVent: 0.9, cQs: 2.0, tQs: 0.45,
  thr: 0.2, thrF: 0.75, dRel: 0.15, cBcl: 0.0002, cBclF: 0.025,
  cI: 120, cRel: 160, cVI: 160, stab: 0.003, rV: 0.24, rVa: 0.03, rVI: 2.0,
  comp: 88, gOn: 7.5, gOff: 9.0, tare: 24, cap: 70, Khand: 55,
};
const POS = ["I", "II", "III", "IV", "Va", "V", "VI"];
const POS_N = { I: "I — Суллах ба цэнэглэх", II: "II — Галт тэрэгний (поездное)", III: "III — Тэжээлгүй давхарлах", IV: "IV — Тэжээлтэй давхарлах",
  Va: "Vа — Удаашруулсан үйлчилгээний", V: "V — Үйлчилгээний тоормослолт", VI: "VI — Яаралтай тоормослолт" };
const POS_S = { I: "I", II: "II", III: "III", IV: "IV", Va: "Vа", V: "V", VI: "VI" };
const BRAKING = { Va: 1, V: 1, VI: 1 };
// ачааллын горим: k — p_тц / (РК − ЗК), cap — дээд даралт (сургалтын загвар; ✓ муж: 1.4–1.8 / 3.0–3.4 / 3.9–4.5 бар)
const MODE = { empty: { k: 1.05, cap: 1.6, n: "Хоосон (порожний)", lo: 1.4, hi: 1.8 }, medium: { k: 2.05, cap: 3.15, n: "Дунд (средний)", lo: 3.0, hi: 3.4 },
  loaded: { k: 2.75, cap: 4.3, n: "Ачаатай (груженый)", lo: 3.9, hi: 4.5 }, auto: { k: 2.75, cap: 4.3, n: "Авторежим №265А-1", lo: 1.4, hi: 4.5 } };
// авторежимтэй вагонд АХ-ын ачааллын горимыг колодкоор бэхэлнэ: ширэм — «ачаатай», композит — «дунд» (*сургалтын загвар — мөрдөж буй баримтыг баримтална)
const autoBase = (shoe) => (shoe === "cast" ? MODE.loaded : MODE.medium);
// колодка: i — хөшүүргийн дамжуулах тоо (*сургалтын загвар), ишний гаралтын норм ✓ (мм), уян суналт
const SHOE = { comp: { n: "Композит", i: 5.5, lo: 50, hi: 100, max: 130, xc: 0.068, dx: 0.014, krig: 3.0e6 },
  cast: { n: "Ширэм (чугун)", i: 8.5, lo: 75, hi: 125, max: 175, xc: 0.090, dx: 0.016, krig: 2.4e6 } };
const FAULTS = [
  { k: "tm", n: "Магистралийн нэвчилт", ru: "утечка тормозной магистрали" },
  { k: "sens", n: "Агаар хуваарилагчийн мэдрэмж буурсан", ru: "потеря чувствительности ВР" },
  { k: "bcl", n: "Цилиндрийн манжетын нэвчилт", ru: "пропуск манжеты ТЦ" },
  { k: "auto", n: "Авторежим буруу тохируулсан (завсар их)", ru: "неисправен/не отрегулирован авторежим" },
  { k: "gap", n: "Колодкын завсар их — авторегуляторын «А» хэмжээ дууссан", ru: "большой выход штока, исчерпан размер «А»" },
];
const fl = (c, a, b) => { const d = a - b; return c * d / Math.sqrt(1 + Math.abs(d) / 0.5); }; // боомилуур: бага Δp-д шугаман, ихэд √
// авторежим: ачаалал (0…1) ба завсар (мм) → гаралтын харьцаа (хоосон r0, бүтэн ≥ 80 % → 1); r0 — хоосон вагонд ТЦ ≈ 1.4–1.8 бар байхаар
const autoR0 = (shoe) => (shoe === "cast" ? 0.38 : 0.5);
const kAuto = (ld, gap, r0 = 0.38) => clamp(r0 + (1 - r0) * clamp(ld - Math.max(0, gap - 3) / 12, 0, 1) / 0.8, r0, 1);

function makeModel(n) {
  n = clamp(Math.round(fin(n, 20)), 1, BR.NMAX);
  const F = (v = 0) => new Float64Array(n + 1).fill(v);
  return { n, t: 0, acc: 0, pos: "II", pz: 5.0, mode: "loaded", load: 1, rel: "flat", shoe: "comp", pur: 5, pgr: 8.5, comp: false, t0: -1,
    pm: F(), Q: F(), zk: F(), rk: F(), zr: F(), tc: F(), act: new Uint8Array(n + 1), trip: F(-1), qs: F(), iso: 0,
    // вагон бүрийн тогтмол (hash ба гэмтлээс): мэдрэмжийн босго, колодка шүргэх ишний явалт, нэвчилт, авторежимын завсар, «А»
    thr: F(BR.thr), xc: F(0.075), lk: F(BR.cLeak), bcl: F(BR.cBcl), ag: F(2), aA: F(400),
    fault: null, fw: 0,
    // дүрслэлд: урсгал (алхам бүр шинэчлэгдэнэ, snap-д орохгүй)
    fZr: F(), fFill: F(), fVent: F(), fQs: F(), fAd: F(), qFeed: 0, qExh: 0, qVI: 0, qComp: 0, qI: 0 };
}
// вагон бүрийн тогтмол утгууд + гэмтэл (fault: {k, w} | null)
function applyConsts(M, fault) {
  const S = SHOE[M.shoe] || SHOE.comp;
  for (let i = 1; i <= M.n; i++) {
    M.thr[i] = BR.thr + 0.04 * (hash(i, 1) - 0.5); M.xc[i] = S.xc + S.dx * hash(i, 2); M.lk[i] = BR.cLeak * (0.7 + 0.6 * hash(i, 3));
    M.bcl[i] = BR.cBcl; M.ag[i] = 1 + 1.6 * hash(i, 4); M.aA[i] = 210 + 300 * hash(i, 5);
  }
  M.fault = fault && fault.w >= 1 && fault.w <= M.n ? fault : null; M.fw = M.fault ? M.fault.w : 0;
  if (!M.fault) return;
  const w = M.fw, u = hash(w, 9);
  if (M.fault.k === "tm") M.lk[w] = BR.cLeakF * (BR.Vm0 + M.n * BR.Vm) / (BR.Vm0 + 30 * BR.Vm); // ТМ-ийн нийт эзэлхүүнээр — бууралтын хурд вагоны тооноос үл хамаарна
  else if (M.fault.k === "sens") M.thr[w] = BR.thrF;
  else if (M.fault.k === "bcl") M.bcl[w] = BR.cBclF;
  else if (M.fault.k === "auto") M.ag[w] = 14 + 6 * u;
  else if (M.fault.k === "gap") { M.xc[w] = S.xc + 0.085 + 0.012 * u; M.aA[w] = 40 + 70 * u; }
}
// цэнэглэсэн тэнцвэр (p — цэнэглэх даралт)
function chargeAll(M, p) {
  M.pur = p; M.pgr = 8.6; M.comp = false; M.t0 = -1; M.iso = 0;
  for (let i = 0; i <= M.n; i++) { M.pm[i] = p; M.Q[i] = 0; M.zk[i] = p; M.rk[i] = p; M.zr[i] = p; M.tc[i] = 0; M.act[i] = 0; M.trip[i] = -1; M.qs[i] = 0; }
}
function emptyAll(M) { chargeAll(M, 0); M.pgr = 8.6; }
// ишний гаралт x (м) цилиндрийн даралтаас: пүршийг дийлж колодка шүргэх хүртэл (xc), дараа нь рычагийн уян суналт
function rodX(M, i, p) {
  const F = p * BR.A * 1e5; if (F <= BR.F0) return 0;
  const xc = M.xc[i], xf = (F - BR.F0) / BR.ks; if (xf < xc) return xf;
  return xc + Math.max(0, F * BR.eta - (BR.F0 + BR.ks * xc)) / (SHOE[M.shoe] || SHOE.comp).krig;
}
function capOf(M, i, p) { // dn/dp = V + p_abs·dV/dp (л/бар)
  const h = 0.002, x = rodX(M, i, p), V = BR.Vd + BR.A * 1000 * x, pl = Math.max(0, p - h);
  return V + (p + PA) * BR.A * 1000 * (rodX(M, i, p + h) - rodX(M, i, pl)) / (p + h - pl);
}
// АХ-ын (РК − ЗК)-аас цилиндрийн зорилтот даралт
function tcTarget(M, i, d) {
  const au = M.mode === "auto", md = au ? autoBase(M.shoe) : MODE[M.mode] || MODE.loaded; let t = clamp(md.k * d, 0, md.cap);
  if (au) t *= kAuto(M.load, M.ag[i], autoR0(M.shoe));
  return t;
}
// колодкуудын нийт дарах хүч ΣK (кН): (p·S − F_пүрш)·i·η (колодка шүргэсэн үед)
function shoeForce(M, i, p, hand) {
  const S = SHOE[M.shoe] || SHOE.comp, x = rodX(M, i, p);
  let K = x >= M.xc[i] - 1e-6 ? Math.max(0, (p * BR.A * 100 - (BR.F0 + BR.ks * x) / 1000) * S.i * BR.eta) : 0;
  if (hand) K = Math.max(K, BR.Khand);
  return K;
}
const phiK = (shoe, Ktf, v) => shoe === "cast" ? 0.6 * (16 * Ktf + 100) / (80 * Ktf + 100) * (v + 100) / (5 * v + 100) : 0.44 * (Ktf + 20) / (4 * Ktf + 20) * (v + 150) / (2 * v + 150);
const wagonMass = (M) => BR.tare + BR.cap * clamp(M.load, 0, 1);
// тоормосны зам (м): S = S_бэлт + S_жинх; Kw — вагон бүрийн ΣK (кН), бүх вагон ижил масстай, хэвтээ зам
function brakeDist(M, Kw, v0) {
  const n = Kw.length; if (!n || v0 <= 0) return null;
  const m = wagonMass(M), q0 = m / 4, mt = m * n; let s = 0;
  const tp = 4 * n <= 200 ? 7 : 10;
  for (let v = v0; v > 0; v -= 1) {
    const vm = v - 0.5; let B = 0;
    for (const K of Kw) B += phiK(M.shoe, K / BR.nSh / G9, vm) * K;
    const b = 1000 * B / (mt * G9), w = 0.7 + (3 + 0.1 * vm + 0.0025 * vm * vm) / q0, a = (b + w) * G9 / (1000 * 1.06); // 1 + γ = 1.06 — эргэх массын нөлөө
    if (b < 1) return null;
    s += ((v / 3.6) ** 2 - ((v - 1) / 3.6) ** 2) / (2 * a);
  }
  return v0 * tp / 3.6 + s;
}
// тогтвортой бүрэн үйлчилгээний (РК − ЗК = 1.5 бар) цилиндрийн даралт (эрүүл вагонд)
const fullSvc = (M) => { const au = M.mode === "auto", md = au ? autoBase(M.shoe) : MODE[M.mode] || MODE.loaded; let t = clamp(md.k * 1.5, 0, md.cap); if (au) t *= kAuto(M.load, 2, autoR0(M.shoe)); return t; };
// ачааллын горимын сонголт тэнхлэгт ногдох ачаагаар (тс): ширэм ≤ 3 — хоосон, 3–6 — дунд, > 6 — ачаатай; композит ≤ 6 — хоосон, > 6 — дунд
// (*сургалтын загвар — мөрдөж буй баримтыг баримтална)
const axleLoad = (M) => BR.cap * clamp(M.load, 0, 1) / 4;
const modeRec = (M) => { const q = axleLoad(M); return M.shoe === "cast" ? (q <= 3 ? "empty" : q <= 6 ? "medium" : "loaded") : q <= 6 ? "empty" : "medium"; };
// бүрэн үйлчилгээнд нэг вагоны наалдцын ашиглалт φк·ϑ (бага хурдад, 5 км/ц): ψ ≈ 0.15-аас их бол дугуй түгжигдэх (юз) эрсдэлтэй (*сургалтын загвар)
const PSI = 0.15;
function adhUse(M) {
  const S = SHOE[M.shoe] || SHOE.comp, K = Math.max(0, fullSvc(M) * BR.A * 100 - (BR.F0 + BR.ks * (S.xc + S.dx / 2)) / 1000) * S.i * BR.eta;
  return K / (wagonMass(M) * G9) * phiK(M.shoe, K / BR.nSh / G9, 5);
}

function stepModel(M, h) {
  const n = M.n, pm = M.pm, Q = M.Q, pos = M.pos;
  /* --- жолоочийн кран №395 ба тэнцүүлэх сав (УР) --- */
  let pur = M.pur;
  if (pos === "I") pur += (Math.min(M.pgr, 6.2) - pur) * h / 12;
  else if (pos === "II") { if (pur < M.pz) pur = Math.min(M.pz, pur + (M.pz - pur + 0.05) * h / 3); else if (pur > M.pz + 1e-4) pur = Math.max(M.pz, pur - BR.stab * h); }
  else if (pos === "Va") pur = Math.max(0, pur - BR.rVa * h);
  else if (pos === "V") pur = Math.max(0, pur - BR.rV * h * (pur + PA) / (M.pz + PA));
  else if (pos === "VI") pur = Math.max(0, pur - BR.rVI * h * (pur + PA) / (M.pz + PA));
  M.pur = pur;
  let q0 = 0, qgr = 0; M.qFeed = 0; M.qExh = 0; M.qVI = 0; M.qI = 0;
  if (pos === "I") { const q = Math.max(0, fl(BR.cI, M.pgr, pm[0])); q0 += q; qgr += q; M.qI = q; }
  if (pos === "II" || pos === "IV" || pos === "Va" || pos === "V") { // реле (тэнцүүлэх) поршень: толгойн ТМ-ийг УР-тай тэнцүү барина
    const d = pur - pm[0];
    if (d > 0.005) { const q = Math.min(fl(BR.cRel, d, 0), Math.max(0, fl(BR.cRel, M.pgr, pm[0]))); q0 += q; qgr += q; M.qFeed = q; }
    else if (d < -0.005) { const q = fl(BR.cRel, -d, 0); q0 -= q; M.qExh = q; }
  }
  if (pos === "VI") { const q = fl(BR.cVI, pm[0], 0); q0 -= q; M.qVI = q; }
  if (M.pgr <= BR.gOn) M.comp = true; else if (M.pgr >= BR.gOff) M.comp = false;
  M.qComp = M.comp ? BR.comp * (1 - M.pgr / 11) : 0;
  M.pgr = Math.max(0, M.pgr + (M.qComp - qgr) * h / BR.Vgr);
  pm[0] = Math.max(0, pm[0] + (q0 - BR.cLeak0 * pm[0]) * h / BR.Vm0);
  /* --- магистраль: урсгалын инерц ба үрэлттэй гинж (симплектик) --- */
  for (let j = 0; j < n; j++) { const b = BR.beta0 + BR.beta1 * Math.abs(Q[j]); Q[j] = (Q[j] + h * BR.alpha * (pm[j] - pm[j + 1])) / (1 + h * b); }
  pm[0] -= Q[0] * h / BR.Vm0;
  for (let i = 1; i <= n; i++) pm[i] += (Q[i - 1] - (i < n ? Q[i] : 0)) * h / BR.Vm;
  /* --- вагон бүрийн агаар хуваарилагч №483 --- */
  for (let i = 1; i <= n; i++) {
    let p = Math.max(0, pm[i]), zk = M.zk[i], rk = M.rk[i], zr = M.zr[i], tc = M.tc[i];
    let qm = -M.lk[i] * p, fill = false, vent = false, fAd = 0;
    M.fQs[i] = 0; M.fFill[i] = 0; M.fVent[i] = 0; M.fZr[i] = 0;
    if (p > zr) { const q = fl(BR.cZr, p, zr); qm -= q; zr += q * h / BR.Vzr; M.fZr[i] = q; fAd += q; } // ЗР-ыг буцах хавхлагаар цэнэглэнэ
    if (!M.act[i]) { // суллагдсан: ЗК ↔ ТМ, РК ↔ ЗК (боомилуураар) — удаан бууралтад зөөлөн (мягкость)
      const q1 = fl(BR.cZkRel, p, zk); qm -= q1; zk += q1 * h / BR.Vzk; fAd += q1;
      const q2 = fl(BR.cRk, zk, rk); zk -= q2 * h / BR.Vzk; rk += q2 * h / BR.Vrk;
      if (zk - p > M.thr[i] && rk > 1.0) { M.act[i] = 1; if (M.trip[i] < 0) M.trip[i] = M.t; M.qs[i] = BR.tQs; }
      vent = true;
    }
    if (M.act[i]) {
      if (p < zk || M.rel === "mount") { const q1 = fl(p < zk ? BR.cZkBr : BR.cZkM, zk, p); zk -= q1 * h / BR.Vzk; qm += q1; }
      if (M.rel === "flat" && p > zk + BR.dRel) { // хуурай газрын горим: бүрэн суллах — РК ба ЗК магистраль руу
        M.act[i] = 0; const pe = (zk * BR.Vzk + rk * BR.Vrk + p * BR.Vm) / (BR.Vzk + BR.Vrk + BR.Vm); zk = rk = pe; vent = true;
      } else if (M.rel === "mount" && zk >= rk - 0.15) { M.act[i] = 0; vent = true; }
      else {
        const tgt = tcTarget(M, i, rk - zk);
        if (tc < tgt - 0.01) fill = true; else if (tc > tgt + 0.06 && M.rel === "mount") vent = true; // уулын горим: ялгаатай (ступенчатый) суллах
      }
      if (M.qs[i] > 0) { M.qs[i] -= h; const q = BR.cQs * (p + PA) * 0.2; qm -= q; M.fQs[i] = q; if (tc < 0.4) fill = true; } // нэмэлт хий гаргалт
    }
    if (M.iso === i) { fill = false; vent = false; } // ТЦ-ийн нягтралын сорил: АХ-аас тусгаарласан
    const C = capOf(M, i, tc);
    if (fill && zr > tc) { const q = fl(M.qs[i] > 0 && tc < 0.4 ? BR.cFill0 : BR.cFill, zr, tc); zr -= q * h / BR.Vzr; tc += q * h / C; M.fFill[i] = q; }
    else if (vent && tc > 0) { const q = fl(BR.cVent, tc, 0); tc = Math.max(0, tc - q * h / C); M.fVent[i] = q; }
    if (tc > 0) tc = Math.max(0, tc - M.bcl[i] * tc * h / C);
    pm[i] = Math.max(0, p + qm * h / BR.Vm); M.zk[i] = zk; M.rk[i] = rk; M.zr[i] = zr; M.tc[i] = tc; M.fAd[i] = fAd;
  }
  M.t += h;
}
// АХ-ын төлөв (дүрслэл, заалт): 0 суллагдсан/цэнэглэгдсэн, 1 цэнэглэгдэж байна, 2 тоормослож (дүүргэж) байна, 3 давхарласан, 4 сулларч байна
// (зөвхөн төлөвийн хувьсагчаас — snap/load-ийн дараа ижил)
function adState(M, i) {
  if (M.act[i]) { const tg = tcTarget(M, i, M.rk[i] - M.zk[i]); if (M.iso !== i && M.tc[i] < tg - 0.01 && M.zr[i] > M.tc[i]) return 2; return M.rel === "mount" && M.tc[i] > tg + 0.06 ? 4 : 3; }
  if (M.tc[i] > 0.05 && M.iso !== i) return 4;
  return M.zr[i] < M.pm[i] - 0.08 || M.rk[i] < M.pm[i] - 0.08 ? 1 : 0;
}
const AD_N = ["Цэнэглэгдсэн, суллагдсан", "Цэнэглэгдэж байна", "Тоормослож байна", "Давхарласан (перекрыша)", "Сулларч байна"];
// вагоны төвийн зүтгүүрээс зай (м)
const distOf = (i) => BR.L0 + (i - 0.5) * BR.Lw;
// сүүлийн тоормослох тушаалаас (t0) хойш ажилласан эсэх
const tripped = (M, i) => M.trip[i] >= 0 && M.trip[i] >= M.t0 - 0.02;
// тоормосны долгион: АХ ажилласан хугацаа – зайн шугаман регресс → хурд (м/с). Зөвхөн яаралтай (VI) тоормослолтод утгатай:
// үйлчилгээний ступеньд АХ-ууд ТМ-ийн аажим бууралтаар босго давахад ажилладаг тул регресс агаарын дууны хурдаас (≈ 330 м/с) их «хурд» өгч болно.
// vi — тоормослолт VI-ээр эхэлсэн эсэх; эс бөгөөс, ажилласан вагон < 5 эсвэл c > 330 м/с бол c = null (зөвхөн сүүлийн вагоны хоцрогдол Δt)
function waveOf(M, vi = M.pos === "VI") {
  let sx = 0, sy = 0, sxx = 0, sxy = 0, k = 0, last = -1, first = 1e9;
  for (let i = 1; i <= M.n; i++) if (tripped(M, i)) { const x = distOf(i), y = M.trip[i]; sx += x; sy += y; sxx += x * x; sxy += x * y; k++; last = Math.max(last, y); first = Math.min(first, y); }
  if (k < 5) return { k, c: null, lag: k ? last - first : null };
  const d = k * sxx - sx * sx, b = d > 1e-9 ? (k * sxy - sx * sy) / d : 0, c = b > 1e-5 ? 1 / b : null;
  return { k, c: vi && c != null && c <= 330 ? c : null, lag: last - first };
}
/* ---- snap кодлол: 3 тэмдэгт = 18 бит (64 үсэгт цагаан толгой — cleanData-д өөрчлөгдөхгүй) ---- */
const B64 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_", B64I = Object.fromEntries([...B64].map((c, i) => [c, i]));
const QMAX = 262143;
const qz = (v, s, o) => clamp(Math.round(v * s + o), 0, QMAX);
function enc(arr, n, s, o) { let r = ""; for (let i = 0; i <= n; i++) { const q = qz(arr[i], s, o); arr[i] = (q - o) / s; r += B64[q >> 12] + B64[(q >> 6) & 63] + B64[q & 63]; } return r; }
function dec(str, arr, n, s, o, lo, hi) {
  if (typeof str !== "string" || str.length !== (n + 1) * 3) return false;
  const out = [];
  for (let i = 0; i <= n; i++) { const a = B64I[str[i * 3]], b = B64I[str[i * 3 + 1]], c = B64I[str[i * 3 + 2]]; if (a == null || b == null || c == null) return false; out.push(clamp(((a << 12) | (b << 6) | c) - o, lo * s, hi * s) / s); }
  for (let i = 0; i <= n; i++) arr[i] = out[i];
  return true;
}
function kit(V) {
  const T = V.THREE, M = V.M, G3 = window.SG3D || {}, hi = V.quality !== "lo";
  const q = (n) => Math.max(3, Math.round(n * (hi ? 1 : 0.55)));
  const mat = (p = [0, 0, 0], r = [0, 0, 0], s = 1) => new T.Matrix4().compose(new T.Vector3(p[0], p[1], p[2]), new T.Quaternion().setFromEuler(new T.Euler(r[0], r[1], r[2])), typeof s === "number" ? new T.Vector3(s, s, s) : new T.Vector3(s[0], s[1], s[2]));
  const KEEP = ["position", "normal", "uv"];
  function prep(g) {
    let h = g;
    if (h.index) { h = g.toNonIndexed(); g.dispose(); }
    for (const k of Object.keys(h.attributes)) if (!KEEP.includes(k)) h.deleteAttribute(k);
    if (!h.attributes.normal) h.computeVertexNormals();
    if (!h.attributes.uv) h.setAttribute("uv", new T.BufferAttribute(new Float32Array(h.attributes.position.count * 2), 2));
    h.clearGroups(); h.morphAttributes = {};
    return h;
  }
  const merge = (gs) => (V.merge ? V.merge(gs) : G3.BufferGeometryUtils.mergeGeometries(gs, false));
  // Ижил гадаргуутай (төрөл, металлаг, барзгар байдлын бүлэг) тунгалаг бус материалуудыг оройн өнгөөр нэг материалд нийлүүлнэ —
  // эд анги бүрийн зурах дуудлага ~2 дахин цөөрнө. Зүсэлт, тунгалаг, гэрэлтэх, userData.keep материал хэвээр.
  const VC = new Map(), noHook = T.Material.prototype.onBeforeCompile;
  function vcOf(m) {
    if (!m || !m.isMeshStandardMaterial || m.transparent || m.map || m.userData.keep || m.onBeforeCompile !== noHook || (m.clippingPlanes && m.clippingPlanes.length) || (m.emissive && m.emissive.getHex() !== 0)) return null;
    // гадаргуун бүлэг: хром, металл, цутгамал (барзгар бүтэцтэй), будаг (лак), хуванцар, резин
    const r = m.roughness, mt = m.metalness, cls = m.bumpMap ? "cast" : m.isMeshPhysicalMaterial || (mt > 0.25 && mt <= 0.6) ? "paint" : mt > 0.6 ? (r < 0.12 ? "chrome" : "metal") : r < 0.7 ? "plastic" : "rubber";
    const key = cls + "|" + m.side;
    let c = VC.get(key);
    if (!c) {
      c = m.clone(); c.userData = { own: true, vc: true }; c.color.set(0xffffff); c.vertexColors = true;
      const P = { chrome: [0.06, 1], metal: [0.33, 1], paint: [0.36, 0.3], plastic: [0.48, 0], rubber: [0.86, 0] }[cls]; if (P) { c.roughness = P[0]; c.metalness = P[1]; }
      VC.set(key, c);
    }
    return c;
  }
  // Bag — материал бүрээр геометр цуглуулж нэг mesh болгоно (draw call цөөн)
  class Bag {
    constructor() { this.L = new Map(); }
    add(mt, g, m) {
      if (m) g.applyMatrix4(m); if (m && m.determinant() < 0) flip(g);
      let h = prep(g); const vc = vcOf(mt);
      if (vc) { const n = h.attributes.position.count, a = new Float32Array(n * 3), c = mt.color; for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } h.setAttribute("color", new T.BufferAttribute(a, 3)); mt = vc; }
      let L = this.L.get(mt); if (!L) this.L.set(mt, (L = [])); L.push(h); return this;
    }
    bake(parent, o = {}) {
      const out = [];
      for (const [mt, gs] of this.L) {
        const g = gs.length === 1 ? gs[0] : merge(gs); if (gs.length > 1) gs.forEach((x) => x.dispose());
        g.computeBoundingSphere(); const mesh = new T.Mesh(g, mt);
        if (o.pick) mesh.userData.pick = o.pick; if (o.part) mesh.userData.part = o.part;
        if (o.name) mesh.name = o.name; parent.add(mesh); out.push(mesh);
      }
      this.L.clear(); return out;
    }
  }
  // сөрөг масштабын дараа гурвалжны эргэлтийг засна
  function flip(g) {
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } g.index.needsUpdate = true; return g; }
    for (const k of Object.keys(g.attributes)) { const at = g.attributes[k], n = at.itemSize, a = at.array; for (let i = 0; i < at.count; i += 3) for (let c = 0; c < n; c++) { const t = a[(i + 1) * n + c]; a[(i + 1) * n + c] = a[(i + 2) * n + c]; a[(i + 2) * n + c] = t; } at.needsUpdate = true; }
    return g;
  }
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const rbox = (w, h, d, r = 0.01, s = 2) => (G3.RoundedBoxGeometry ? new G3.RoundedBoxGeometry(w, h, d, hi ? s : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new T.BoxGeometry(w, h, d));
  const cyl = (rt, rb, h, seg = 24, open = false) => new T.CylinderGeometry(rt, rb, h, q(seg), 1, open);
  const cylX = (r, h, seg, x0 = 0) => cyl(r, r, h, seg).rotateZ(-Math.PI / 2).translate(x0, 0, 0);
  const cylZ = (r, h, seg) => cyl(r, r, h, seg).rotateX(Math.PI / 2);
  const lathe = (pts, seg = 32, ps = 0, pl = TAU) => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), q(seg), ps, pl);
  const torus = (R, r, rs = 10, ts = 32, arc = TAU) => new T.TorusGeometry(R, r, q(rs), q(ts), arc);
  const sph = (r, ws = 16, hs = 12) => new T.SphereGeometry(r, q(ws), q(hs));
  const v3 = (a) => new T.Vector3(a[0], a[1], a[2]);
  const tube = (pts, r, seg = 48, rad = 10, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v3), closed, "centripetal"), q(seg), r, q(rad), closed);
  function shape(pts, holes = []) { const s = new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new T.Path(h.map((p) => new T.Vector2(p[0], p[1])))); return s; }
  const circ = (cx, cy, r, n = 32, a0 = 0, a1 = TAU) => { const o = []; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (a1 - a0 >= TAU - 1e-6 ? n : n - 1); o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  const rrect = (w, h, r, n = 5, cx = 0, cy = 0) => { const o = [], hw = w / 2 - r, hh = h / 2 - r; for (const [qx, qy, a] of [[hw, hh, 0], [-hw, hh, 90], [-hw, -hh, 180], [hw, -hh, 270]]) for (let i = 0; i <= n; i++) { const t = (a + 90 * i / n) * D2R; o.push([cx + qx + r * Math.cos(t), cy + qy + r * Math.sin(t)]); } return o; };
  const ext = (sh, depth, bev = 0.003, cs = 12) => new T.ExtrudeGeometry(sh, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: hi ? 2 : 1, curveSegments: q(cs) }).translate(0, 0, -depth / 2);
  // shape-ийн (x, y)-г дэлхийн (y, z) болгож, шахалтыг x тэнхлэгийн дагуу болгоно (тэнхлэгийн хөндлөн огтлол)
  const toYZ = (g) => g.applyMatrix4(new T.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
  class Helix extends T.Curve { constructor(r, h, n, a0 = 0) { super(); this.r = r; this.h = h; this.n = n; this.a0 = a0; } getPoint(t, o = new T.Vector3()) { const a = this.a0 + t * this.n * TAU; return o.set(this.r * Math.cos(a), t * this.h, this.r * Math.sin(a)); } }
  // Пүрш (y тэнхлэгийн дагуу, 0…h): төгсгөлийн ороодос нягт, дунд хэсэг жигд
  function spring(R, wire, h, coils, seg = 160) {
    const c = new (class extends T.Curve { getPoint(t, o = new T.Vector3()) { const a = t * coils * TAU, e = 0.9 / coils; let y = t < e ? t * 0.35 : t > 1 - e ? 1 - (1 - t) * 0.35 : 0.35 * e + (t - e) * (1 - 0.7 * e) / (1 - 2 * e); return o.set(R * Math.cos(a), y * h, R * Math.sin(a)); } })();
    return new T.TubeGeometry(c, q(seg), wire, q(8), false);
  }
  return { T, M, hi, q, mat, Bag, prep, merge, flip, box, rbox, cyl, cylX, cylZ, lathe, torus, sph, tube, shape, circ, rrect, ext, toYZ, Helix, spring, v3 };
}


/* ======================= материал ======================= */
function materials(V) {
  const M = V.M, T = V.THREE;
  const own = (m) => { m.userData.own = true; return m; };
  // зүсэгдэх их бие (агаар хуваарилагч, цилиндр): тусдаа инстанс — clippingPlanes-ийг зөвхөн эдгээрт асаана
  const cutM = (hex, rough, metal) => own(Object.assign(new T.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal }), { userData: { own: true, keep: true } }));
  return {
    frame: M.paint("#5e3427", { rough: 0.62, metal: 0.3, clear: 0.12 }), frameD: M.paint("#432820", { rough: 0.7, metal: 0.25, clear: 0.05 }),
    body: M.ghost("#e0a989", 0.09), wall: M.ghost("#9b5638", 0.4), bodyL: own(new T.LineBasicMaterial({ color: 0xf6dccc, transparent: true, opacity: 0.32, depthWrite: false })),
    coal: M.plastic("#1d1e20", 0.93), cast: M.cast("#41474d"), castD: M.cast("#30353a"),
    wheel: M.metal("#8f969d", 0.4), tread: M.metal("#d3d8dc", 0.18), axle: M.metal("#787f86", 0.36), spring: M.metal("#4d545a", 0.42),
    rail: M.metal("#a2a9b0", 0.28), sleeper: M.plastic("#8d8982", 0.88), ballast: M.cast("#6e6961"),
    pipeG: M.ghost("#b4c6d4", 0.3), fit: M.metal("#3b4046", 0.4), brass: M.metal("#bf9045", 0.3), red: M.paint("#c8261e", { rough: 0.4 }),
    yellow: M.paint("#f0b400", { rough: 0.45 }), rubber: M.rubber(), black: M.plastic("#17191c", 0.5), white: M.plastic("#eef1f4", 0.4),
    lever: M.metal("#5a6067", 0.42), pin: M.metal("#c2c8ce", 0.25), shoe: M.plastic("#26282b", 0.9), shoeB: M.metal("#3f454b", 0.5),
    zr: M.ghost("#7d93a6", 0.26), adOut: M.cast("#384247"),
    adC: cutM("#3c464b", 0.6, 0.7), adC2: cutM("#4a555b", 0.55, 0.7), bcC: cutM("#2c3035", 0.45, 0.5),
    diaph: M.plastic("#1b1d20", 0.7), piston: M.metal("#aab2b9", 0.3), loco: M.paint("#2e6a3f", { rough: 0.45, metal: 0.35 }), locoY: M.paint("#e8b31c", { rough: 0.45 }),
    locoG: M.ghost("#9ed1ad", 0.08), locoL: own(new T.LineBasicMaterial({ color: 0xd8f5e0, transparent: true, opacity: 0.35, depthWrite: false })),
    console: M.paint("#55606a", { rough: 0.55, metal: 0.3, clear: 0.2 }), grR: M.ghost("#8ea4b8", 0.28),
  };
}
// даралтын өнгө: цэнэглэх хэлхээ (ТМ, ЗР, РК, ЗК, УР, ГР) — 5 бар цэнхэр, буурах тусам шар/улаан; ТЦ — саарал → улбар шар → улаан
const PSTOP = [[0, "#d7263d"], [1.5, "#f46036"], [3.0, "#f6c90e"], [4.2, "#2ec4b6"], [5.0, "#2f80ed"], [6.2, "#8b46ff"]];
const TSTOP = [[0, "#6b7682"], [0.35, "#a59a6a"], [1.2, "#f2a541"], [2.6, "#f26b1d"], [4.5, "#e0243a"]];
function palette(T, stops) { const s = stops.map(([v, h]) => [v, new T.Color(h)]); return (p, out) => { const c = out || new T.Color(); if (p <= s[0][0]) return c.copy(s[0][1]); for (let i = 1; i < s.length; i++) if (p <= s[i][0]) return c.copy(s[i - 1][1]).lerp(s[i][1], (p - s[i - 1][0]) / (s[i][0] - s[i - 1][0])); return c.copy(s[s.length - 1][1]); }; }
const cssCol = (stops, p) => { let a = stops[0], b = stops[stops.length - 1]; for (let i = 1; i < stops.length; i++) if (p <= stops[i][0]) { a = stops[i - 1]; b = stops[i]; break; } const t = clamp((p - a[0]) / ((b[0] - a[0]) || 1), 0, 1), h = (x) => [1, 3, 5].map((k) => parseInt(x.slice(k, k + 2), 16)); const ca = h(a[1]), cb = h(b[1]); return "rgb(" + ca.map((v, k) => Math.round(lerp(v, cb[k], t))).join(",") + ")"; };

/* ======================= байрлал (вагоны координат) ======================= */
const W8 = { YP: 1.0, ZP: 0.24, ZC: 0.56, BOG: 4.325, WB: 0.925, WR: 0.4785, GZ: 0.797, JZ: 1.036, LY: 0.98, TEE: 1.45,
  AD: [0.95, 0.98, 0.56], BCx1: -0.5, BCy: 0.98, ZR: [2.1, 1.04, 0.84], AU: [-3.775, 1.04, 1.036], XL: -1.2, XR: -0.42, LX: 34, TZ: -95 };
// хоёр цэгийн хооронд (y тэнхлэгийн) геометр байрлуулах
function along(K, a, b, g) { const T = K.T, A = K.v3(a), B = K.v3(b), d = B.clone().sub(A), L = d.length(); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate(A.x, A.y, A.z); return L; }
const rod = (K, a, b, r, seg = 12) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const g = K.cyl(r, r, L, seg); g.translate(0, L / 2, 0); along(K, a, b, g); return g; };

/* ======================= зам ======================= */
function buildTrack(K, MT, grp, x0, x1, V) {
  const T = K.T, B = new K.Bag(), len = x1 - x0, cx = (x0 + x1) / 2;
  const rail = K.shape([[-0.075, -0.18], [0.075, -0.18], [0.075, -0.168], [0.012, -0.155], [0.008, -0.04], [0.036, -0.032], [0.037, -0.004], [0.03, 0], [-0.03, 0], [-0.037, -0.004], [-0.036, -0.032], [-0.008, -0.04], [-0.012, -0.155], [-0.075, -0.168]]);
  for (const s of [-1, 1]) B.add(MT.rail, new T.ExtrudeGeometry(rail, { depth: len, bevelEnabled: false, curveSegments: 4 }).rotateY(Math.PI / 2).translate(x0, 0, s * W8.GZ));
  B.add(MT.ballast, new T.ExtrudeGeometry(K.shape([[-2.3, -0.62], [2.3, -0.62], [1.7, -0.3], [-1.7, -0.3]]), { depth: len + 1, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x0 - 0.5, 0, 0));
  B.bake(grp, { pick: "track" });
  const ms = []; for (let x = x0 + 0.3; x < x1; x += 0.55) ms.push({ pos: [x, -0.285, 0] });
  const sg = K.rbox(0.24, 0.19, 2.7, 0.02); const im = V.inst(sg, MT.sleeper, ms); im.userData.pick = "track"; im.userData.noShadow = true; grp.add(im);
  void cx;
}

/* ======================= дугуйн хос ба тэрэг 18-100 ======================= */
const WHEEL_P = [[0.095, 0.68], [0.142, 0.68], [0.152, 0.745], [0.375, 0.765], [0.402, 0.722], [0.462, 0.718], [0.505, 0.726], [0.509, 0.736], [0.496, 0.752], [0.481, 0.766], [0.4785, 0.80], [0.4745, 0.852], [0.405, 0.852], [0.39, 0.81], [0.152, 0.825], [0.142, 0.862], [0.095, 0.862], [0.095, 0.68]];
function wheelsetGeo(K, MT, B, x) {
  const y = W8.WR;
  for (const s of [-1, 1]) {
    const m = K.mat([x, y, 0], [0, 0, 0], [1, 1, s]);
    B.add(MT.wheel, K.lathe(WHEEL_P.slice(0, 10), 56).rotateX(Math.PI / 2), m.clone());
    B.add(MT.tread, K.lathe(WHEEL_P.slice(9, 13), 56).rotateX(Math.PI / 2), m.clone());
    B.add(MT.wheel, K.lathe(WHEEL_P.slice(12), 56).rotateX(Math.PI / 2), m.clone());
    // букс: их бие, урд таг, адаптер
    B.add(MT.castD, K.cylZ(0.13, 0.22, 28).translate(0, 0, 1.04), m.clone());
    B.add(MT.cast, K.cylZ(0.142, 0.03, 28).translate(0, 0, 1.165), m.clone());
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; B.add(MT.pin, K.cylZ(0.012, 0.02, 8).translate(0.1 * Math.cos(a), 0.1 * Math.sin(a), 1.185), m.clone()); }
    B.add(MT.castD, K.rbox(0.3, 0.05, 0.22, 0.01).translate(0, 0.145, 1.04), m.clone());
  }
  B.add(MT.axle, K.cylZ(0.0825, 1.44, 24), K.mat([x, y, 0]));
  for (const s of [-1, 1]) B.add(MT.axle, K.cylZ(0.095, 0.2, 24).translate(0, 0, s * 0.86), K.mat([x, y, 0]));
}
// хажуугийн хүрээ (x, y профиль) — дунд цонх (рессорын дээд дам нурууны төгсгөл), хоёр гурвалжин цонх
function sideFrameGeo(K) {
  const out = [[-1.28, 0.62], [-1.28, 0.8], [-1.12, 0.88], [1.12, 0.88], [1.28, 0.8], [1.28, 0.62], [0.78, 0.62], [0.44, 0.3], [0.3, 0.24], [-0.3, 0.24], [-0.44, 0.3], [-0.78, 0.62]];
  const holes = [[[-0.29, 0.34], [0.29, 0.34], [0.29, 0.8], [-0.29, 0.8]], [[0.38, 0.45], [0.38, 0.79], [0.66, 0.79]], [[-0.38, 0.45], [-0.66, 0.79], [-0.38, 0.79]]];
  return K.ext(K.shape(out, holes), 0.16, 0.012, 8);
}
function buildBogie(K, MT, grp) {
  const B0 = new K.Bag(), Bn = new K.Bag();
  for (const s of [-1, 1]) {
    const B = s > 0 ? Bn : B0; // +z (харагдах) талын хажуугийн хүрээ — тусдаа (ойроос харахад тунгалаг болно)
    B.add(MT.cast, sideFrameGeo(K).translate(0, 0, s * W8.JZ));
    for (const x of [-W8.WB, W8.WB]) for (const d of [-0.165, 0.165]) B.add(MT.castD, K.rbox(0.05, 0.16, 0.2, 0.01), K.mat([x + d, 0.56, s * W8.JZ]));
    // пүршний бүрдэл ба үрэлтийн шаантаг
    for (const x of [-0.17, 0, 0.17]) { B.add(MT.spring, K.spring(0.05, 0.013, 0.17, 4.2, 110), K.mat([x, 0.3, s * W8.JZ])); B.add(MT.spring, K.spring(0.03, 0.009, 0.17, 5.5, 110), K.mat([x, 0.3, s * W8.JZ])); }
    for (const x of [-0.24, 0.24]) B.add(MT.castD, K.rbox(0.08, 0.12, 0.14, 0.01), K.mat([x, 0.54, s * W8.JZ], [0, 0, x > 0 ? -0.5 : 0.5]));
    // триангелийн чиглүүлэгч
    for (const x of [-0.37, 0.37]) B.add(MT.castD, K.rbox(0.1, 0.07, 0.07, 0.01), K.mat([x, 0.39, s * 0.97]));
    B.add(MT.cast, K.rbox(0.62, 0.04, 0.2, 0.01), K.mat([0, 0.3, s * W8.JZ]));
  }
  const B = B0;
  // рессорын дээд дам нуруу (надрессорная балка), подпятник, скользун, «үхмэл цэг»
  B.add(MT.cast, K.rbox(0.38, 0.3, 2.24, 0.03), K.mat([0, 0.62, 0]));
  B.add(MT.castD, K.cyl(0.16, 0.17, 0.05, 32), K.mat([0, 0.765, 0]));
  for (const s of [-1, 1]) B.add(MT.castD, K.rbox(0.22, 0.06, 0.14, 0.01), K.mat([0, 0.8, s * 0.762]));
  B.add(MT.castD, K.rbox(0.08, 0.12, 0.1, 0.01), K.mat([-0.27, 0.86, 0]));
  for (const x of [-W8.WB, W8.WB]) wheelsetGeo(K, MT, B, x);
  const near = Bn.bake(grp, { pick: "bogie" }); near.forEach((m) => (m.userData.nearSF = true));
  return B.bake(grp, { pick: "bogie" }).concat(near);
}
// триангель (local: дотор = +x') — колодка дугуйн төв рүү харсан талд
function triangelGeo(K, MT, B, Bs, gapV) {
  const T = K.T, cx = W8.WB, cy = W8.WR, r0 = W8.WR + gapV, r1 = r0 + 0.062, a0 = 166 * D2R, a1 = 214 * D2R;
  const arc = (ra, rb, b0, b1) => { const o = []; for (let k = 0; k <= 12; k++) { const a = b0 + (b1 - b0) * k / 12; o.push([cx + ra * Math.cos(a), cy + ra * Math.sin(a)]); } for (let k = 12; k >= 0; k--) { const a = b0 + (b1 - b0) * k / 12; o.push([cx + rb * Math.cos(a), cy + rb * Math.sin(a)]); } return K.shape(o); };
  for (const s of [-1, 1]) {
    Bs.add(MT.shoe, new T.ExtrudeGeometry(arc(r0, r1, a0, a1), { depth: 0.08, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, s * W8.GZ - 0.04));
    B.add(MT.shoeB, new T.ExtrudeGeometry(arc(r1, r1 + 0.024, 172 * D2R, 208 * D2R), { depth: 0.11, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, s * W8.GZ - 0.055));
  }
  const hx = cx + (r1 + 0.03) * Math.cos(190 * D2R), hy = cy + (r1 + 0.03) * Math.sin(190 * D2R);
  B.add(MT.lever, rod(K, [hx - 0.02, hy, -1.0], [hx - 0.02, hy, 1.0], 0.02, 10));
  for (const s of [-1, 1]) B.add(MT.lever, rod(K, [hx, hy + 0.01, s * 0.78], [0.29, 0.4, 0], 0.024, 10));
  B.add(MT.castD, K.rbox(0.08, 0.06, 0.08, 0.01), K.mat([0.29, 0.4, 0]));
}
// вагоны рам (12-132): хребтовая, шкворневая, поперечная, концевая, хажуугийн дам нуруу, шал; их бие (тунгалаг), ачаа
function buildUnderframe(K, MT, grp) {
  const T = K.T, B = new K.Bag();
  B.add(MT.frame, K.rbox(12.7, 0.38, 0.4, 0.02), K.mat([0, 1.05, 0]));
  for (const s of [-1, 1]) {
    B.add(MT.frame, K.rbox(0.5, 0.36, 3.1, 0.03), K.mat([s * W8.BOG, 1.11, 0]));
    B.add(MT.frameD, K.cyl(0.15, 0.15, 0.06, 28), K.mat([s * W8.BOG, 0.84, 0]));
    for (const z of [-1, 1]) B.add(MT.frameD, K.rbox(0.24, 0.06, 0.16, 0.01), K.mat([s * W8.BOG, 0.9, z * 0.762]));
    B.add(MT.frame, K.rbox(0.14, 0.44, 3.13, 0.02), K.mat([s * 6.35, 1.2, 0]));
    B.add(MT.frame, K.rbox(12.7, 0.18, 0.08, 0.02), K.mat([0, 1.33, s * 1.525]));
    // автомат холбогч СА-3 (толгой, их бие), расцеплой хөшүүрэг
    B.add(MT.castD, K.rbox(0.62, 0.2, 0.2, 0.02), K.mat([s * 6.62, 1.06, 0]));
    B.add(MT.cast, K.rbox(0.26, 0.3, 0.34, 0.04), K.mat([s * 6.92, 1.06, 0.03]));
    B.add(MT.lever, rod(K, [s * 6.44, 1.5, 0.15], [s * 6.44, 1.5, 1.45], 0.016, 8));
    // гишгүүр ба бариул
    for (const z of [-1, 1]) { B.add(MT.lever, rod(K, [s * 6.4, 1.2, z * 1.45], [s * 6.4, 0.72, z * 1.45], 0.014, 8)); B.add(MT.lever, K.rbox(0.18, 0.025, 0.36, 0.005), K.mat([s * 6.4, 0.72, z * 1.36])); }
  }
  for (const x of [-2.15, 2.15, -0.78, 0.95]) B.add(MT.frameD, K.rbox(0.12, 0.16, 3.0, 0.01), K.mat([x, 1.26, 0]));
  B.bake(grp, { pick: "frame" });
  // хагас вагон (полувагон): шал, хажуу ба төгсгөлийн хана (хагас тунгалаг — доод тоноглол харагдана), босоо тулгуур (стойка), дээд обвязка; дээрээс нээлттэй
  const Bd = new K.Bag(); Bd.add(MT.body, K.box(12.7, 0.02, 3.1).translate(0, 1.43, 0));
  for (const s of [-1, 1]) { Bd.add(MT.wall, K.box(12.7, 2.0, 0.02).translate(0, 2.44, s * 1.545)); Bd.add(MT.wall, K.box(0.02, 2.0, 3.07).translate(s * 6.34, 2.44, 0)); }
  const body = Bd.bake(grp, { pick: "body" });
  const Bs = new K.Bag();
  for (const s of [-1, 1]) {
    Bs.add(MT.frame, K.rbox(12.8, 0.12, 0.1, 0.02), K.mat([0, 3.47, s * 1.57]));                 // дээд обвязка (хажуу)
    Bs.add(MT.frame, K.rbox(0.1, 0.12, 3.24, 0.02), K.mat([s * 6.39, 3.47, 0]));                 // дээд обвязка (төгсгөл)
    Bs.add(MT.frameD, K.rbox(12.7, 0.06, 0.05, 0.01), K.mat([0, 2.44, s * 1.574]));              // хажуугийн дунд бүс
    for (let k = 0; k <= 8; k++) Bs.add(MT.frame, K.rbox(0.11, 2.18, 0.07, 0.015), K.mat([-6.3 + 12.6 * k / 8, 2.35, s * 1.59])); // босоо тулгуур
    for (const z of [-0.75, 0.75]) Bs.add(MT.frameD, K.rbox(0.07, 2.0, 0.1, 0.01), K.mat([s * 6.39, 2.44, z])); // төгсгөлийн хананы тулгуур
  }
  Bs.bake(grp, { pick: "body" });
  const eg = []; const ln = (a, b) => eg.push(...a, ...b);
  for (const s of [-1, 1]) { ln([-6.35, 1.42, s * 1.556], [6.35, 1.42, s * 1.556]); ln([s * 6.35, 1.42, -1.556], [s * 6.35, 1.42, 1.556]); }
  for (let k = 1; k < 7; k++) { const x = -6.35 + 12.7 * k / 7; ln([x, 1.44, -1.5], [x, 1.44, 1.5]); }
  ln([-6.35, 1.44, 0], [6.35, 1.44, 0]);
  const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.Float32BufferAttribute(eg, 3));
  const lines = new T.LineSegments(lg, MT.bodyL); lines.userData.noPick = true; grp.add(lines);
  // ачаа (нүүрс): хавтгай дээд талтай; бүтэн ачаалалд хананаас ≈ 0.34 м дээш овоолго (тайрсан пирамид). Шалнаас (y = 1.44) эхэлж, y-масштаб = ачаалал
  const h0 = new T.CylinderGeometry(1.25, 2.05, 0.34, 4, 1), heap = h0.toNonIndexed(); h0.dispose(); heap.deleteAttribute("normal");
  heap.rotateY(Math.PI / 4).scale(4.2, 1, 1).translate(0, 2.17, 0); heap.computeVertexNormals();
  const C = new K.Bag(); C.add(MT.coal, K.rbox(12.56, 2.0, 2.96, 0.04, 2), K.mat([0, 1.0, 0])); C.add(MT.coal, heap);
  const coal = C.bake(grp, { pick: "body" })[0]; coal.position.y = 1.44;
  return { body, lines, coal };
}

/* ======================= тоормосны тоноглол (вагон) ======================= */
// хоолой: тунгалаг гадар (x-ray) + доторх агаар (хийн материал — даралтын өнгө)
function pipe(K, MT, Bs, Bg, pts, r, seg) { Bs.add(MT.pipeG, K.tube(pts, r, seg || 40, 10)); Bg.add(Bg.gm, K.tube(pts, r * 0.62, seg || 40, 8)); }
function gasBag(K, gm) { const b = new K.Bag(); b.gm = gm; return b; }
const P_TM = [[6.22, 0.97, 0.24], [6.0, 1.1, 0.24], [-6.0, 1.1, 0.24], [-6.22, 0.97, 0.24]];
const P_BR = [[W8.TEE, 1.1, 0.24], [W8.TEE, 1.02, 0.27], [W8.TEE, 0.92, 0.32], [W8.TEE, 0.84, 0.38], [W8.TEE - 0.02, 0.8, 0.44]];
const P_BR2 = [[W8.TEE - 0.04, 0.82, 0.47], [1.36, 0.84, 0.53], [1.22, 0.87, 0.56], [1.15, 0.9, 0.56]];
const P_ZR = [[1.55, 0.95, 0.8], [1.42, 0.9, 0.76], [1.2, 0.86, 0.66], [1.02, 0.86, 0.58], [0.98, 0.86, 0.56]];
const P_TCD = [[0.7, 0.88, 0.56], [0.6, 0.82, 0.62], [0.2, 0.82, 0.66], [-0.3, 0.86, 0.66], [-0.4, 1.0, 0.62], [-0.44, 1.07, 0.57]];
const P_TCA1 = [[0.7, 0.88, 0.56], [0.56, 0.82, 0.68], [0.0, 0.81, 0.74], [-3.1, 0.81, 0.76], [-3.4, 0.95, 0.86], [-3.6, 1.1, 0.98], [-3.71, 1.13, 1.0]];
const P_TCA2 = [[-3.84, 1.18, 0.99], [-3.6, 1.24, 0.88], [-0.75, 1.21, 0.8], [-0.5, 1.15, 0.66], [-0.44, 1.07, 0.57]];
function buildBrake(K, MT, G, grp, V) {
  const T = K.T, R = { cut: [], dyn: {}, anchor: {}, paths: {} };
  const anchor = (k, p) => { const o = new T.Object3D(); o.position.set(p[0], p[1], p[2]); grp.add(o); R.anchor[k] = o; return o; };
  /* --- магистраль, салаа, салгах кран, тоос баригч --- */
  const Ps = new K.Bag(), Pg = gasBag(K, G.tm);
  pipe(K, MT, Ps, Pg, P_TM, 0.021, 120); pipe(K, MT, Ps, Pg, P_BR, 0.016); pipe(K, MT, Ps, Pg, P_BR2, 0.016);
  Ps.bake(grp, { pick: "tm" }); Pg.bake(grp, { pick: "tm" }).forEach((m) => (m.userData.noShadow = true));
  const F = new K.Bag();
  for (let x = -5.2; x <= 5.3; x += 1.75) F.add(MT.fit, K.rbox(0.05, 0.07, 0.09, 0.008), K.mat([x, 1.13, 0.22]));
  F.add(MT.fit, K.cyl(0.032, 0.032, 0.1, 16).rotateZ(Math.PI / 2), K.mat([W8.TEE, 1.1, 0.24]));
  F.bake(grp, { pick: "tm" });
  const Ic = new K.Bag(); Ic.add(MT.brass, K.rbox(0.07, 0.07, 0.08, 0.01), K.mat([W8.TEE, 0.86, 0.35])); Ic.add(MT.red, K.rbox(0.13, 0.02, 0.025, 0.006), K.mat([W8.TEE + 0.05, 0.9, 0.35])); Ic.bake(grp, { pick: "iso" });
  const Dc = new K.Bag(); Dc.add(MT.castD, K.lathe([[0.001, 0], [0.05, 0], [0.058, 0.02], [0.058, 0.13], [0.04, 0.15], [0.001, 0.15]], 24), K.mat([W8.TEE - 0.02, 0.64, 0.44])); Dc.bake(grp, { pick: "dust" });
  R.paths.tm = P_TM; R.paths.br = P_BR.concat(P_BR2);
  anchor("tm", [3.2, 1.02, 0.24]); anchor("iso", [W8.TEE + 0.02, 0.9, 0.36]); anchor("dust", [W8.TEE - 0.02, 0.72, 0.47]);
  /* --- төгсгөлийн кран №190 ба холбох хоолой Р17Б (хоёр төгсгөлд) --- */
  R.dyn.cock = {}; R.dyn.hose = {};
  for (const s of [1, -1]) {
    const k = s > 0 ? "f" : "r", C = new K.Bag();
    C.add(MT.brass, K.cyl(0.04, 0.04, 0.11, 16).rotateZ(Math.PI / 2), K.mat([s * 6.24, 0.97, 0.24]));
    C.add(MT.brass, K.cyl(0.03, 0.03, 0.06, 12), K.mat([s * 6.24, 1.0, 0.24]));
    C.bake(grp, { pick: "cock" });
    const hg = new T.Group(); hg.position.set(s * 6.24, 1.04, 0.24); grp.add(hg);
    const Hd = new K.Bag(); Hd.add(MT.red, K.rbox(0.2, 0.025, 0.03, 0.008).translate(0.08, 0, 0)); Hd.add(MT.red, K.sph(0.022), K.mat([0.18, 0, 0])); Hd.bake(hg, { pick: "cock" });
    R.dyn.cock[k] = hg;
    // холбогдсон (хөрш вагон/зүтгүүртэй) ба өлгөсөн хувилбар
    const on = new T.Group(), off = new T.Group(); grp.add(on, off);
    const H1 = new K.Bag(); H1.add(MT.rubber, K.tube([[s * 6.3, 0.95, 0.24], [s * 6.48, 0.8, 0.24], [s * 6.72, 0.68, 0.16], [s * 6.9, 0.69, 0.06]], 0.024, 40, 10));
    H1.add(MT.fit, K.rbox(0.1, 0.07, 0.09, 0.012), K.mat([s * 6.95, 0.69, 0.03]));
    H1.add(MT.rubber, K.tube([[s * 7.62, 0.95, -0.24], [s * 7.44, 0.8, -0.24], [s * 7.2, 0.68, -0.16], [s * 7.02, 0.69, -0.06]], 0.024, 40, 10));
    H1.add(MT.fit, K.rbox(0.1, 0.07, 0.09, 0.012), K.mat([s * 6.97, 0.69, -0.03])); H1.bake(on, { pick: "hose" });
    const H2 = new K.Bag(); H2.add(MT.rubber, K.tube([[s * 6.3, 0.95, 0.24], [s * 6.4, 0.8, 0.3], [s * 6.42, 0.6, 0.36], [s * 6.43, 0.5, 0.4]], 0.024, 40, 10));
    H2.add(MT.fit, K.rbox(0.07, 0.1, 0.09, 0.012), K.mat([s * 6.43, 0.46, 0.41])); H2.add(MT.lever, rod(K, [s * 6.4, 1.05, 0.4], [s * 6.43, 0.5, 0.42], 0.008, 6)); H2.bake(off, { pick: "hose" });
    R.dyn.hose[k] = { on, off };
    anchor("hose" + k, [s * 6.75, 0.7, 0.16]); anchor("cock" + k, [s * 6.24, 1.05, 0.24]);
  }
  // хөрш вагоны төгсгөл (тунгалаг)
  R.dyn.nb = {};
  for (const s of [1, -1]) {
    const g = new T.Group(); grp.add(g); const N = new K.Bag();
    N.add(MT.body, K.box(1.2, 2.1, 3.1).translate(s * 8.2, 2.46, 0)); N.add(MT.cast, K.rbox(0.26, 0.3, 0.34, 0.04), K.mat([s * 7.22, 1.06, -0.03])); N.add(MT.castD, K.rbox(0.62, 0.2, 0.2, 0.02), K.mat([s * 7.55, 1.06, 0]));
    N.add(MT.frame, K.rbox(1.0, 0.38, 0.4, 0.02), K.mat([s * 8.1, 1.05, 0])); N.add(MT.frame, K.rbox(0.14, 0.44, 3.13, 0.02), K.mat([s * 7.64, 1.2, 0]));
    N.bake(g, { pick: "nb" }); R.dyn.nb[s > 0 ? "f" : "r"] = g;
  }
  /* --- агаар хуваарилагч №483: хоёр камерт сав, гол хэсэг (−x), магистралийн хэсэг (+x) --- */
  const [ax, ay, az] = W8.AD;
  const Ad = new K.Bag();
  Ad.add(MT.adC, K.rbox(0.3, 0.28, 0.24, 0.03), K.mat([ax, ay, az]));
  const Am = new K.Bag(), Am2 = new K.Bag();
  Am.add(MT.adC2, K.lathe([[0.001, 0], [0.112, 0], [0.118, 0.014], [0.106, 0.028], [0.106, 0.15], [0.092, 0.168], [0.062, 0.18], [0.001, 0.18]], 40).rotateZ(Math.PI / 2).translate(ax - 0.15, ay, az));
  Am2.add(MT.adC2, K.lathe([[0.001, 0], [0.098, 0], [0.104, 0.012], [0.092, 0.024], [0.092, 0.135], [0.07, 0.155], [0.001, 0.16]], 40).rotateZ(-Math.PI / 2).translate(ax + 0.15, ay, az));
  R.cut.push(...Ad.bake(grp, { pick: "ad" }), ...Am.bake(grp, { pick: "adg" }), ...Am2.bake(grp, { pick: "adm" }));
  const Ab = new K.Bag();
  for (const [x, z] of [[-0.12, -0.1], [0.12, -0.1], [-0.12, 0.1], [0.12, 0.1]]) Ab.add(MT.fit, K.cyl(0.012, 0.012, 0.03, 8).rotateX(Math.PI / 2), K.mat([ax + x, ay + 0.12, az + z]));
  for (let k = 0; k < 8; k++) { const a = k * TAU / 8; Ab.add(MT.pin, K.cyl(0.009, 0.009, 0.02, 8).rotateZ(Math.PI / 2), K.mat([ax - 0.165, ay + 0.1 * Math.cos(a), az + 0.1 * Math.sin(a)])); Ab.add(MT.pin, K.cyl(0.008, 0.008, 0.02, 8).rotateZ(Math.PI / 2), K.mat([ax + 0.165, ay + 0.086 * Math.cos(a), az + 0.086 * Math.sin(a)])); }
  Ab.add(MT.frameD, K.rbox(0.08, 0.2, 0.08, 0.01), K.mat([ax, ay + 0.22, az])); Ab.add(MT.frameD, K.rbox(0.07, 0.06, 0.42, 0.01), K.mat([ax, ay + 0.3, az - 0.2]));
  Ab.add(MT.fit, K.cyl(0.014, 0.01, 0.05, 10), K.mat([ax - 0.25, ay - 0.15, az])); // атмосферын гарц
  Ab.bake(grp, { pick: "ad" });
  // горим солигч: ачааллын (хоёр камерт сав №295 дээр) ба хуурай газар/уулын (магистралийн хэсэг дээр)
  const mg = new T.Group(); mg.position.set(ax - 0.1, ay + 0.155, az - 0.03); grp.add(mg);
  const Mg = new K.Bag(); Mg.add(MT.fit, K.cyl(0.03, 0.03, 0.03, 16)); Mg.add(MT.red, K.rbox(0.03, 0.025, 0.15, 0.008).translate(0, 0.025, 0.07)); Mg.bake(mg, { pick: "modesw" });
  const rg = new T.Group(); rg.position.set(ax + 0.22, ay + 0.09, az); grp.add(rg);
  const Rg = new K.Bag(); Rg.add(MT.fit, K.cyl(0.02, 0.02, 0.025, 12)); Rg.add(MT.yellow, K.rbox(0.02, 0.02, 0.1, 0.006).translate(0, 0.02, 0.045)); Rg.bake(rg, { pick: "relsw" });
  R.dyn.modeSw = mg; R.dyn.relSw = rg;
  // дотоод камерууд (зүсэлтэд харагдана): РК, ЗК, ТЦ, МК; диафрагм, гол поршень
  const gas = (gm, geo, pick) => { const m = new T.Mesh(geo, gm); m.userData.pick = pick; m.userData.noShadow = true; grp.add(m); return m; };
  R.gasIn = [gas(G.rkI, K.rbox(0.25, 0.1, 0.2, 0.02).translate(ax, ay + 0.065, az), "rk"), gas(G.zkI, K.rbox(0.25, 0.1, 0.2, 0.02).translate(ax, ay - 0.065, az), "zk"),
    gas(G.tcI, K.cylX(0.085, 0.07, 28, ax - 0.27).translate(0, ay, az), "tcch"), gas(G.zkI, K.cylX(0.085, 0.04, 28, ax - 0.185).translate(0, ay, az), "zk"), gas(G.zkI, K.cylX(0.075, 0.035, 28, ax + 0.175).translate(0, ay, az), "zk"), gas(G.tmI, K.cylX(0.075, 0.05, 28, ax + 0.255).translate(0, ay, az), "mk")];
  const Pt = new K.Bag(); Pt.add(MT.fit, K.box(0.29, 0.012, 0.22), K.mat([ax, ay, az])); Pt.bake(grp, { pick: "ad" });
  const dg = new T.Group(); dg.position.set(ax + 0.215, ay, az); grp.add(dg);
  const Dg = new K.Bag(); Dg.add(MT.diaph, K.cylX(0.09, 0.008, 36)); Dg.add(MT.pin, K.cylX(0.012, 0.07, 10, -0.035)); Dg.bake(dg, { pick: "diaph" });
  const pg = new T.Group(); pg.position.set(ax - 0.225, ay, az); grp.add(pg);
  const Pg2 = new K.Bag(); Pg2.add(MT.piston, K.cylX(0.1, 0.016, 36)); Pg2.add(MT.diaph, K.torus(0.1, 0.006, 8, 36).rotateY(Math.PI / 2)); Pg2.add(MT.pin, K.cylX(0.012, 0.1, 10, -0.04)); Pg2.add(MT.brass, K.cyl(0.02, 0.008, 0.025, 12).rotateZ(Math.PI / 2).translate(-0.085, 0, 0)); Pg2.bake(pg, { pick: "piston483" });
  R.dyn.diaph = dg; R.dyn.mpist = pg;
  anchor("ad", [ax, ay + 0.16, az]); anchor("adm", [ax + 0.24, ay + 0.05, az + 0.05]); anchor("adg", [ax - 0.24, ay + 0.06, az + 0.05]); anchor("modesw", [ax - 0.1, ay + 0.19, az + 0.08]);
  anchor("rk", [ax, ay + 0.07, az - 0.05]); anchor("zk", [ax, ay - 0.07, az - 0.05]); anchor("diaph", [ax + 0.215, ay + 0.05, az - 0.02]); anchor("piston483", [ax - 0.225, ay + 0.05, az - 0.02]);
  anchor("mk", [ax + 0.26, ay - 0.04, az - 0.03]); anchor("tcch", [ax - 0.28, ay - 0.04, az - 0.03]); anchor("relsw", [ax + 0.22, ay + 0.12, az + 0.06]);
  R.paths.exh = [[ax - 0.25, ay - 0.18, az], [ax - 0.27, ay - 0.42, az + 0.1]];
  /* --- нөөцийн сав 78 л --- */
  const [rx, ry, rz] = W8.ZR;
  const Zs = new K.Bag(); Zs.add(MT.zr, K.lathe([[0.001, -0.07], [0.08, -0.065], [0.13, -0.045], [0.158, -0.015], [0.165, 0.02], [0.165, 1.08], [0.158, 1.115], [0.13, 1.145], [0.08, 1.165], [0.001, 1.17]], 40).rotateZ(-Math.PI / 2).translate(rx - 0.55, ry, rz));
  Zs.bake(grp, { pick: "zr" });
  const Zg = gasBag(K, G.zr); Zg.add(G.zr, K.cylX(0.15, 1.16, 32, rx).translate(0, ry, rz)); Zg.bake(grp, { pick: "zr" }).forEach((m) => (m.userData.noShadow = true));
  const Zb = new K.Bag();
  for (const x of [rx - 0.33, rx + 0.33]) { Zb.add(MT.lever, K.torus(0.168, 0.009, 6, 40).rotateY(Math.PI / 2), K.mat([x, ry, rz])); Zb.add(MT.frameD, K.rbox(0.05, 0.12, 0.05, 0.006), K.mat([x, ry + 0.22, rz])); }
  Zb.add(MT.fit, K.cyl(0.018, 0.018, 0.04, 10), K.mat([rx, ry - 0.19, rz])); Zb.bake(grp, { pick: "zr" });
  const Zp = new K.Bag(), Zpg = gasBag(K, G.zr); pipe(K, MT, Zp, Zpg, P_ZR, 0.013); Zp.bake(grp, { pick: "zr" }); Zpg.bake(grp, { pick: "zr" }).forEach((m) => (m.userData.noShadow = true));
  R.paths.zr = P_ZR.slice().reverse();
  anchor("zr", [rx, ry + 0.17, rz]);
  /* --- ТЦ-ийн хоолой: шууд ба авторежимоор --- */
  R.dyn.tcD = new T.Group(); R.dyn.tcA = new T.Group(); grp.add(R.dyn.tcD, R.dyn.tcA);
  { const S = new K.Bag(), Gg = gasBag(K, G.tc); pipe(K, MT, S, Gg, P_TCD, 0.013); S.bake(R.dyn.tcD, { pick: "tcp" }); Gg.bake(R.dyn.tcD, { pick: "tcp" }); }
  { const S = new K.Bag(), Gg = gasBag(K, G.tc); pipe(K, MT, S, Gg, P_TCA1, 0.013, 90); pipe(K, MT, S, Gg, P_TCA2, 0.013, 90); S.bake(R.dyn.tcA, { pick: "tcp" }); Gg.bake(R.dyn.tcA, { pick: "tcp" }); }
  R.paths.tcD = P_TCD; R.paths.tcA = P_TCA1.concat(P_TCA2);
  /* --- авторежим №265А-1 (рам дээр), контакт хавтан (тэргийн хажуугийн хүрээн дээр) --- */
  const [ux, uy, uz] = W8.AU;
  const Au = new K.Bag();
  Au.add(MT.castD, K.lathe([[0.001, 0], [0.06, 0], [0.075, 0.02], [0.075, 0.15], [0.06, 0.17], [0.04, 0.2], [0.001, 0.2]], 28), K.mat([ux, uy - 0.02, uz]));
  Au.add(MT.frameD, K.rbox(0.12, 0.05, 0.52, 0.01), K.mat([ux, uy + 0.2, uz + 0.22])); Au.add(MT.frameD, K.rbox(0.06, 0.18, 0.05, 0.008), K.mat([ux, uy + 0.12, uz + 0.42]));
  Au.add(MT.yellow, K.rbox(0.2, 0.012, 0.16, 0.003), K.mat([ux, 0.886, uz]));
  const auMesh = Au.bake(R.dyn.tcA, { pick: "auto" });
  const ar = new T.Group(); ar.position.set(ux, uy - 0.02, uz); R.dyn.tcA.add(ar);
  const Ar = new K.Bag(); Ar.add(MT.pin, K.cyl(0.018, 0.018, 0.14, 12).translate(0, -0.07, 0)); Ar.add(MT.fit, K.cyl(0.03, 0.03, 0.012, 14).translate(0, -0.14, 0)); Ar.bake(ar, { pick: "auto" });
  R.dyn.autoRod = ar; void auMesh;
  anchor("auto", [ux, uy + 0.2, uz]); anchor("aplate", [ux + 0.08, 0.89, uz + 0.06]);
  /* --- тоормосны цилиндр №188Б (Ø356): их бие, тагууд, бэхэлгээ — зүсэгдэнэ --- */
  const x1 = W8.BCx1, cy = W8.BCy, cz = W8.ZC, ax2 = (g) => g.rotateZ(Math.PI / 2).translate(x1, cy, cz);
  const Bc = new K.Bag();
  Bc.add(MT.bcC, ax2(K.lathe([[0.178, 0.02], [0.19, 0.02], [0.19, 0.5], [0.178, 0.5], [0.178, 0.02]], 48)));
  Bc.add(MT.bcC, ax2(K.lathe([[0.001, -0.035], [0.15, -0.035], [0.2, -0.02], [0.215, 0.0], [0.215, 0.028], [0.178, 0.028], [0.17, 0.006], [0.001, 0.0]], 48)));
  Bc.add(MT.bcC, ax2(K.lathe([[0.04, 0.6], [0.062, 0.6], [0.066, 0.565], [0.17, 0.54], [0.215, 0.53], [0.215, 0.5], [0.178, 0.5], [0.16, 0.52], [0.05, 0.533], [0.04, 0.533], [0.04, 0.6]], 48)));
  const bcMeshes = Bc.bake(grp, { pick: "bc" }); R.cut.push(...bcMeshes);
  const Bb = new K.Bag();
  for (let k = 0; k < 10; k++) { const a = k * TAU / 10 + 0.3; for (const s of [0.014, 0.514]) Bb.add(MT.pin, K.cylX(0.01, 0.045, 8, x1 - s), K.mat([0, cy + 0.2 * Math.cos(a), cz + 0.2 * Math.sin(a)])); }
  Bb.add(MT.frameD, K.rbox(0.48, 0.05, 0.1, 0.01), K.mat([x1 - 0.27, cy + 0.215, cz])); for (const x of [x1 - 0.1, x1 - 0.44]) Bb.add(MT.frameD, K.rbox(0.06, 0.08, 0.1, 0.01), K.mat([x, cy + 0.27, cz]));
  Bb.add(MT.frameD, K.rbox(0.07, 0.07, 0.42, 0.01), K.mat([x1 - 0.27, cy + 0.3, cz - 0.2]));
  Bb.add(MT.frameD, K.rbox(0.09, 0.3, 0.12, 0.01), K.mat([W8.XR, cy + 0.02, cz])); // хойд хөшүүргийн тулгуур
  Bb.add(MT.fit, K.cyl(0.012, 0.012, 0.12, 8), K.mat([x1 + 0.05, cy + 0.16, cz + 0.05])); // манометрын хоолой
  Bb.bake(grp, { pick: "bc" });
  // доторх хөдөлгөөнт: поршень+манжет+хөндий шток (бүлэг), буцаах пүрш, агаар
  const pi = new T.Group(); grp.add(pi); pi.position.set(x1 - 0.045, cy, cz);
  const Pi = new K.Bag(); Pi.add(MT.piston, K.cylX(0.172, 0.03, 48)); Pi.add(MT.pin, K.cylX(0.04, 0.6, 16, -0.3));
  const Pr = new K.Bag(); Pr.add(MT.rubber, K.torus(0.168, 0.009, 8, 48).rotateY(Math.PI / 2).translate(0.012, 0, 0));
  Pi.bake(pi, { pick: "piston" }); Pr.bake(pi, { pick: "cup" });
  const ir = new T.Group(); grp.add(ir); ir.position.set(x1 - 0.045, cy, cz);
  const Ir = new K.Bag(); Ir.add(MT.lever, K.cylX(0.024, 0.3, 12, -0.5)); Ir.add(MT.lever, K.rbox(0.07, 0.1, 0.08, 0.01), K.mat([-0.655, 0, 0])); Ir.bake(ir, { pick: "rod" });
  const sp = new T.Group(); grp.add(sp); sp.position.set(x1 - 0.5, cy, cz);
  const Sp = new K.Bag(); Sp.add(MT.spring, K.spring(0.115, 0.012, 1, 6.5, 200).rotateZ(-Math.PI / 2)); Sp.bake(sp, { pick: "rspring" });
  const ga = new T.Group(); grp.add(ga); ga.position.set(x1 - 0.005, cy, cz);
  const gasTc = new T.Mesh(K.cylX(0.172, 1, 40, -0.5), G.tcI); gasTc.userData.pick = "bcair"; gasTc.userData.noShadow = true; ga.add(gasTc);
  R.dyn.pist = pi; R.dyn.irod = ir; R.dyn.rspring = sp; R.dyn.tcGas = ga; R.gasIn.push(gasTc);
  anchor("bc", [x1 - 0.27, cy + 0.2, cz]); anchor("rspring", [x1 - 0.36, cy + 0.1, cz - 0.02]); anchor("bcair", [x1 - 0.03, cy - 0.08, cz - 0.03]); R.anchor.piston = pi; R.anchor.rodEnd = anchor("rodEnd", [0, 0, 0]);
  anchor("cup", [x1 - 0.06, cy + 0.17, cz - 0.02]);
  /* --- хөшүүрэг, затяжка, татуурга, авторегулятор №574Б --- */
  const LY = W8.LY;
  const lever = (len, pick) => { const g = new T.Group(); grp.add(g); const B = new K.Bag(); B.add(MT.lever, K.rbox(0.045, 0.1, len + 0.08, 0.012).translate(0, 0, -len / 2)); for (const z of [0, -len * 0.49, -len]) B.add(MT.pin, K.cyl(0.018, 0.018, 0.14, 10), K.mat([0, 0, z])); B.bake(g, { pick }); return g; };
  R.dyn.lev1 = lever(0.32, "hlev"); R.dyn.lev2 = lever(0.32, "hlev2");
  const tie = new T.Group(); grp.add(tie); { const B = new K.Bag(); B.add(MT.lever, rod(K, [W8.XL, LY, 0.4], [W8.XR, LY, 0.4], 0.016, 10)); B.bake(tie, { pick: "tie" }); } R.dyn.tie = tie;
  const t1 = new T.Group(); grp.add(t1); { const B = new K.Bag(); B.add(MT.lever, rod(K, [W8.XL, LY, 0.24], [-W8.BOG + 0.27, 0.88, 0], 0.02, 10)); B.bake(t1, { pick: "rodb" }); } R.dyn.t1 = t1;
  const t2 = new T.Group(); grp.add(t2);
  { const B = new K.Bag(); B.add(MT.lever, rod(K, [W8.XR, LY, 0.24], [W8.BOG - 0.27, 0.88, 0], 0.02, 10)); B.bake(t2, { pick: "rodb" });
    const S = new K.Bag(), dz = (0.24 - 0) / (W8.BOG - 0.27 - W8.XR), dy = (0.88 - LY) / (W8.BOG - 0.27 - W8.XR), at = (x) => [x, LY + dy * (x - W8.XR), 0.24 - dz * (x - W8.XR)];
    S.add(MT.cast, rod(K, at(0.1), at(1.05), 0.05, 20)); S.add(MT.fit, rod(K, at(1.05), at(1.6), 0.03, 14)); S.add(MT.castD, rod(K, at(0.06), at(0.14), 0.062, 20)); S.add(MT.yellow, rod(K, at(1.0), at(1.04), 0.055, 20));
    S.bake(t2, { pick: "sla" }); }
  R.dyn.t2 = t2;
  anchor("hlev", [W8.XL, LY + 0.08, 0.4]); anchor("tie", [-0.8, LY + 0.04, 0.4]); anchor("rodb", [-2.6, 0.95, 0.12]); anchor("sla", [0.6, 1.02, 0.19]); anchor("hlev2", [W8.XR, LY + 0.1, 0.4]);
  /* --- гар тоормос (−x төгсгөл) --- */
  const hw = new T.Group(); hw.position.set(-6.47, 2.05, 0.95); grp.add(hw);
  { const B = new K.Bag(); B.add(MT.black, K.torus(0.24, 0.016, 8, 40).rotateY(Math.PI / 2)); for (let k = 0; k < 3; k++) B.add(MT.black, K.rbox(0.02, 0.46, 0.018, 0.006), K.mat([0, 0, 0], [k * Math.PI / 3, 0, 0])); B.add(MT.fit, K.cylX(0.04, 0.06, 14, 0)); B.bake(hw, { pick: "hand" }); }
  { const B = new K.Bag(); B.add(MT.fit, K.rbox(0.14, 0.18, 0.18, 0.02), K.mat([-6.4, 2.05, 0.95])); B.add(MT.lever, rod(K, [-6.4, 1.98, 0.95], [-6.4, 1.28, 0.95], 0.02, 10)); B.add(MT.fit, K.rbox(0.1, 0.1, 0.1, 0.01), K.mat([-6.4, 1.26, 0.95])); B.bake(grp, { pick: "hand" }); }
  const hr = new T.Group(); grp.add(hr); { const B = new K.Bag(); B.add(MT.lever, rod(K, [-6.35, 1.2, 0.95], [-4.6, 1.18, 0.86], 0.014, 8)); B.add(MT.lever, rod(K, [-4.6, 1.18, 0.86], [W8.XL - 0.06, LY + 0.06, 0.6], 0.014, 8)); B.bake(hr, { pick: "hand" }); }
  R.dyn.hwheel = hw; R.dyn.hrod = hr; anchor("hand", [-6.47, 2.3, 0.95]);
  // тоормосны цилиндрийн сорилын манометр
  R.anchor.bcg = anchor("bcg", [x1 + 0.05, cy + 0.25, cz + 0.05]);
  return R;
}
// тэргийн тоормосны хөшүүргийн бүлэг (local: дотор = +x'); буцаана {tri:[in,out], lev:[in,out], low}
function buildBogieRig(K, MT, grp, shared) {
  const T = K.T, out = { tri: [], lev: [], low: null };
  if (!shared.tri) { const B = new K.Bag(), Bs = new K.Bag(), g = new T.Group(); triangelGeo(K, MT, B, Bs, 0.024); B.bake(g, { pick: "tri" }); Bs.bake(g, { pick: "shoe" }); shared.tri = g; }
  if (!shared.lev) { const B = new K.Bag(), g = new T.Group(); B.add(MT.lever, K.rbox(0.06, 0.78, 0.035, 0.01).translate(0, 0.35, 0)); for (const y of [0, 0.22, 0.7]) B.add(MT.pin, K.cylZ(0.02, 0.09, 10).translate(0, y, 0)); B.bake(g, { pick: "vlev" }); shared.lev = g; }
  if (!shared.low) { const B = new K.Bag(), g = new T.Group(); B.add(MT.lever, K.rbox(1, 0.05, 0.03, 0.008)); B.bake(g, { pick: "vlev" }); shared.low = g; }
  for (const s of [1, -1]) { const w = new T.Group(); w.scale.x = s; const t = shared.tri.clone(); w.add(t); grp.add(w); out.tri.push(t); }
  for (let k = 0; k < 2; k++) { const l = shared.lev.clone(); grp.add(l); out.lev.push(l); }
  out.low = shared.low.clone(); grp.add(out.low);
  return out;
}

/* ======================= манометр, кран №395-ын сектор (canvas текстур) ======================= */
function canvasTex(T, w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
// хоёр зүүтэй манометр 0–10 кгс/см² (≈ бар): нүүр +z рүү харна; set(a, b) — хар ба улаан зүү
function gauge(K, MT, r, title, redMark) {
  const T = K.T, g = new T.Group();
  const tex = canvasTex(T, 256, 256, (c, w) => {
    const R = w / 2; c.fillStyle = "#f4f1e8"; c.beginPath(); c.arc(R, R, R, 0, TAU); c.fill();
    c.strokeStyle = "#1b1d20"; c.fillStyle = "#1b1d20"; c.textAlign = "center"; c.textBaseline = "middle";
    if (redMark) { const a0 = (-225 + 27 * redMark[0]) * D2R, a1 = (-225 + 27 * redMark[1]) * D2R; c.strokeStyle = "#c8261e"; c.lineWidth = 9; c.beginPath(); c.arc(R, R, R * 0.8, a0, a1); c.stroke(); c.strokeStyle = "#1b1d20"; }
    for (let v = 0; v <= 100; v++) { const a = (-225 + 2.7 * v) * D2R, big = v % 10 === 0, mid = v % 5 === 0, r0 = R * (big ? 0.7 : mid ? 0.76 : 0.8); c.lineWidth = big ? 3 : 1.4; c.beginPath(); c.moveTo(R + r0 * Math.cos(a), R + r0 * Math.sin(a)); c.lineTo(R + R * 0.86 * Math.cos(a), R + R * 0.86 * Math.sin(a)); c.stroke(); if (big) { c.font = "bold 22px sans-serif"; c.fillText(String(v / 10), R + R * 0.56 * Math.cos(a), R + R * 0.56 * Math.sin(a)); } }
    c.font = "bold 17px sans-serif"; c.fillText(title, R, R * 1.42); c.font = "14px sans-serif"; c.fillText("кгс/см²", R, R * 0.66);
  });
  const face = new T.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0 }); face.userData.own = true;
  g.add(new T.Mesh(new T.CircleGeometry(r, 48), face));
  const B = new K.Bag(); B.add(MT.pin, K.torus(r * 1.02, r * 0.07, 8, 48)); B.add(MT.black, K.cylZ(r * 1.04, r * 0.3, 40).translate(0, 0, -r * 0.16)); B.add(MT.black, K.cylZ(r * 0.07, r * 0.06, 12).translate(0, 0, r * 0.05)); B.bake(g, { pick: "gauge" });
  const ndl = (mt, len, z) => { const n = new T.Group(), m = new T.Mesh(K.box(r * 0.045, len, r * 0.02).translate(0, len * 0.38, z), mt); m.userData.pick = "gauge"; n.add(m); g.add(n); return n; };
  const na = ndl(MT.black, r * 0.92, r * 0.02), nb = ndl(MT.red, r * 0.84, r * 0.035);
  const ang = (p) => (135 - 27 * clamp(p, 0, 10.4)) * D2R;
  return { g, set(a, b) { na.rotation.z = ang(a); if (b != null) nb.rotation.z = ang(b); } };
}
// кран №395: бариулын өнцөг (дээрээс харахад, рад)
const H395 = { I: 212, II: 188, III: 166, IV: 148, Va: 132, V: 117, VI: 88 };
function sectorTex(T) {
  return canvasTex(T, 256, 256, (c, w) => {
    const R = w / 2; c.fillStyle = "#2a2f35"; c.beginPath(); c.arc(R, R, R, 0, TAU); c.fill(); c.fillStyle = "#dfe6ec"; c.textAlign = "center"; c.textBaseline = "middle";
    for (const k of POS) { const a = H395[k] * D2R, x = R + R * 0.78 * Math.cos(a), y = R - R * 0.78 * Math.sin(a); c.font = "bold 26px sans-serif"; c.fillStyle = k === "VI" ? "#ff6b5e" : k === "II" ? "#7dd3fc" : "#dfe6ec"; c.save(); c.translate(x, y); c.rotate(Math.PI / 2); c.fillText(POS_S[k], 0, 0); c.restore(); // жолоочийн суудлаас (−x) уншигдана
      c.strokeStyle = "#8b95a0"; c.lineWidth = 3; c.beginPath(); c.moveTo(R + R * 0.58 * Math.cos(a), R - R * 0.58 * Math.sin(a)); c.lineTo(R + R * 0.66 * Math.cos(a), R - R * 0.66 * Math.sin(a)); c.stroke(); }
  });
}

/* ======================= зүтгүүрийн тал: кабин, кран №395, компрессор, гол сав ======================= */
const P_LGR = [[-1.88, 2.0, 0.6], [-1.5, 1.78, 0.5], [0.8, 1.68, 0.3], [2.9, 1.68, 0.1], [3.3, 1.78, 0.06], [3.42, 2.0, 0.06], [3.44, 2.2, 0.06]];
const P_LCP = [[-0.95, 2.4, -0.55], [-1.2, 2.5, -0.6], [-1.6, 2.38, -0.6], [-1.88, 2.0, -0.6]];
const P_LGX = [[-4.25, 2.0, -0.6], [-4.38, 2.0, -0.3], [-4.38, 2.0, 0.3], [-4.25, 2.0, 0.6]];
const P_LTM = [[3.5, 2.2, 0.1], [3.52, 1.9, 0.12], [3.4, 1.4, 0.12], [3.1, 1.2, 0.12], [-3.4, 1.2, 0.12], [-4.15, 1.16, 0.12], [-4.3, 1.12, 0.12]];
const P_LUR = [[3.42, 2.22, 0.03], [3.3, 1.98, -0.3], [3.0, 1.84, -0.72], [2.78, 1.82, -0.85]];
function buildLoco(K, MT, G, grp, V) {
  const T = K.T, R = { anchor: {}, paths: {} };
  const anchor = (k, p) => { const o = new T.Object3D(); o.position.set(p[0], p[1], p[2]); grp.add(o); R.anchor[k] = o; return o; };
  buildTrack(K, MT, grp, -6, 6, V);
  const F = new K.Bag();
  F.add(MT.loco, K.rbox(9.6, 0.34, 2.9, 0.03), K.mat([0, 1.45, 0])); F.add(MT.locoY, K.rbox(9.62, 0.08, 2.92, 0.01), K.mat([0, 1.36, 0]));
  F.add(MT.frameD, K.rbox(0.3, 0.5, 2.9, 0.02), K.mat([-4.75, 1.18, 0])); F.add(MT.cast, K.rbox(0.26, 0.3, 0.34, 0.04), K.mat([-5.02, 1.06, 0.03])); F.add(MT.castD, K.rbox(0.5, 0.2, 0.2, 0.02), K.mat([-4.7, 1.06, 0]));
  for (const x of [-2.6, 2.6]) { // гурван тэнхлэгт тэрэг (хялбарчилсан)
    for (const s of [-1, 1]) { F.add(MT.cast, K.rbox(3.4, 0.32, 0.16, 0.03), K.mat([x, 0.78, s * 1.0])); for (const d of [-1.35, 0, 1.35]) F.add(MT.spring, K.spring(0.08, 0.02, 0.22, 4, 80), K.mat([x + d, 0.94, s * 1.0])); }
    for (const d of [-1.35, 0, 1.35]) { for (const s of [-1, 1]) F.add(MT.wheel, K.lathe([[0.09, -0.07], [0.6, -0.07], [0.62, -0.05], [0.625, 0.05], [0.66, 0.07], [0.09, 0.07]], 40).rotateX(Math.PI / 2), K.mat([x + d, 0.625, s * 0.78])); F.add(MT.axle, K.cylZ(0.1, 1.7, 20), K.mat([x + d, 0.625, 0])); F.add(MT.castD, K.rbox(0.5, 0.36, 0.5, 0.04), K.mat([x + d + 0.25, 0.56, 0.1])); }
  }
  F.bake(grp, { pick: "loco" });
  // кабин ба машины тасаг — тунгалаг их бие
  const Bd = new K.Bag(); Bd.add(MT.locoG, K.box(2.4, 2.5, 3.0).translate(3.4, 2.8, 0)); Bd.add(MT.locoG, K.box(5.8, 2.2, 2.2).translate(-1.7, 2.65, 0)); Bd.add(MT.grR, K.box(9.4, 0.03, 2.86).translate(0, 1.635, 0)); Bd.bake(grp, { pick: "cab" });
  const eg = [], ln = (a, b) => eg.push(...a, ...b), boxE = (x0, x1, y0, y1, z) => { for (const s of [-1, 1]) { ln([x0, y0, s * z], [x1, y0, s * z]); ln([x0, y1, s * z], [x1, y1, s * z]); ln([x0, y0, s * z], [x0, y1, s * z]); ln([x1, y0, s * z], [x1, y1, s * z]); } for (const x of [x0, x1]) for (const y of [y0, y1]) ln([x, y, -z], [x, y, z]); };
  boxE(2.2, 4.6, 1.55, 4.05, 1.5); boxE(-4.6, 1.2, 1.55, 3.75, 1.1); ln([4.6, 2.9, -1.4], [4.6, 2.9, 1.4]); ln([4.6, 3.9, -1.4], [4.6, 3.9, 1.4]);
  const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.Float32BufferAttribute(eg, 3)); const lines = new T.LineSegments(lg, MT.locoL); lines.userData.noPick = true; grp.add(lines);
  // жолоочийн ширээ (пульт)
  const C = new K.Bag();
  C.add(MT.console, K.rbox(0.8, 0.85, 1.9, 0.03), K.mat([4.15, 1.98, 0])); C.add(MT.console, K.rbox(0.62, 0.06, 1.9, 0.02), K.mat([3.9, 2.42, 0], [0, 0, 0.18]));
  C.add(MT.console, K.rbox(0.1, 0.5, 1.2, 0.02), K.mat([4.38, 2.74, 0.35], [0, 0, -0.3])); C.add(MT.black, K.rbox(0.5, 0.08, 0.46, 0.02), K.mat([3.0, 2.15, 0.62]));
  C.add(MT.black, K.rbox(0.08, 0.6, 0.46, 0.02), K.mat([2.72, 2.45, 0.62])); C.add(MT.lever, K.cyl(0.03, 0.03, 0.55, 10), K.mat([3.0, 1.85, 0.62]));
  // кран №395: доод (магистралийн) хэсэг, дунд хэсэг, дээд хэсэг (золотник), удирдлагын хэсэг; бариул
  const vx = 3.46, vy = 2.5, vz = 0.08;
  for (const [dx, dz] of [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]]) C.add(MT.lever, K.cyl(0.012, 0.012, 0.68, 8), K.mat([vx + dx, 1.9, vz + dz]));
  C.add(MT.frameD, K.rbox(0.24, 0.03, 0.24, 0.006), K.mat([vx, 2.235, vz]));
  C.bake(grp, { pick: "console" });
  const Vb = new K.Bag();
  Vb.add(MT.castD, K.lathe([[0.001, -0.26], [0.1, -0.26], [0.11, -0.2], [0.1, -0.12], [0.085, -0.1], [0.09, 0.0], [0.075, 0.03], [0.078, 0.08], [0.06, 0.1], [0.001, 0.1]], 32), K.mat([vx, vy, vz]));
  Vb.add(MT.cast, K.rbox(0.12, 0.12, 0.1, 0.02), K.mat([vx - 0.11, vy - 0.06, vz])); Vb.add(MT.pin, K.cyl(0.02, 0.02, 0.06, 10), K.mat([vx, vy + 0.13, vz]));
  for (let k = 0; k < 6; k++) { const a = k * TAU / 6; Vb.add(MT.pin, K.cyl(0.009, 0.009, 0.02, 8), K.mat([vx + 0.085 * Math.cos(a), vy + 0.105, vz + 0.085 * Math.sin(a)])); }
  Vb.bake(grp, { pick: "v395" });
  const sec = new T.Mesh(new T.CircleGeometry(0.15, 48).rotateX(-Math.PI / 2), Object.assign(new T.MeshStandardMaterial({ map: sectorTex(T), roughness: 0.5, metalness: 0.2 }), { userData: { own: true } }));
  sec.position.set(vx, vy + 0.103, vz); sec.userData.pick = "v395"; grp.add(sec);
  const hd = new T.Group(); hd.position.set(vx, vy + 0.14, vz); grp.add(hd);
  { const B = new K.Bag(); B.add(MT.fit, K.cyl(0.035, 0.035, 0.05, 14)); B.add(MT.lever, rod(K, [0, 0.01, 0], [0.24, 0.05, 0], 0.014, 10)); B.add(MT.black, K.sph(0.032), K.mat([0.26, 0.055, 0])); B.add(MT.yellow, K.box(0.02, 0.004, 0.02), K.mat([0.16, 0.04, 0])); B.bake(hd, { pick: "v395" }); }
  R.handle = hd;
  // манометрууд: УР/ТМ ба ГР/ТЦ — жолооч руу (−x) харна
  R.g1 = gauge(K, MT, 0.085, "УР · ТМ", [5.0, 5.2]); R.g1.g.position.set(4.36, 2.88, 0.22); R.g1.g.rotation.set(0, -Math.PI / 2, 0.0); R.g1.g.rotateX(-0.3); grp.add(R.g1.g);
  R.g2 = gauge(K, MT, 0.085, "ГР · ТЦ", [7.5, 9.0]); R.g2.g.position.set(4.36, 2.88, 0.47); R.g2.g.rotation.set(0, -Math.PI / 2, 0.0); R.g2.g.rotateX(-0.3); grp.add(R.g2.g);
  // тэнцүүлэх сав (УР) 20 л
  const Ur = new K.Bag(); Ur.add(MT.grR, K.lathe([[0.001, -0.02], [0.1, -0.015], [0.125, 0.02], [0.125, 0.4], [0.1, 0.435], [0.001, 0.44]], 28).rotateZ(-Math.PI / 2).translate(2.3, 1.82, -0.85)); Ur.bake(grp, { pick: "ur" });
  const Ug = new K.Bag(); Ug.add(G.ur, K.cylX(0.11, 0.42, 24, 2.52).translate(0, 1.82, -0.85)); Ug.bake(grp, { pick: "ur" });
  // гол сав (2 ш) — машины тасагт, компрессор
  for (const z of [-0.6, 0.6]) {
    const S = new K.Bag(); S.add(MT.grR, K.lathe([[0.001, -0.06], [0.12, -0.05], [0.19, -0.01], [0.2, 0.04], [0.2, 2.16], [0.19, 2.21], [0.12, 2.25], [0.001, 2.26]], 32).rotateZ(-Math.PI / 2).translate(-4.2, 2.0, z)); S.bake(grp, { pick: "gr" });
    const Sg = new K.Bag(); Sg.add(G.gr, K.cylX(0.185, 2.2, 28, -3.1).translate(0, 2.0, z)); Sg.bake(grp, { pick: "gr" });
  }
  const Cp = new K.Bag();
  Cp.add(MT.loco, K.rbox(0.9, 0.36, 0.6, 0.04), K.mat([-0.7, 1.78, -0.55]));
  for (const [x, a] of [[-0.95, 0.35], [-0.45, -0.35]]) { Cp.add(MT.cast, K.cyl(0.13, 0.15, 0.42, 24), K.mat([x, 2.15, -0.55], [a, 0, 0])); for (let k = 0; k < 7; k++) Cp.add(MT.castD, K.cyl(0.165, 0.165, 0.018, 24).translate(0, -0.15 + k * 0.05, 0), K.mat([x, 2.15, -0.55], [a, 0, 0])); }
  Cp.add(MT.loco, K.cylX(0.26, 0.7, 28, 0.15), K.mat([0, 1.86, -0.55])); Cp.add(MT.fit, K.cylX(0.17, 0.12, 24, -0.08), K.mat([0, 1.86, -0.55])); Cp.add(MT.black, K.rbox(0.24, 0.1, 0.4, 0.02), K.mat([0.6, 2.12, -0.55]));
  Cp.bake(grp, { pick: "comp" });
  // хоолой: компрессор → ГР → кран; кран → ТМ (арын төгсгөл), кран ↔ УР
  const Pp = new K.Bag(), Pgr = gasBag(K, G.gr), Ptm = gasBag(K, G.tmL), Pur = gasBag(K, G.ur);
  pipe(K, MT, Pp, Pgr, P_LGR, 0.018, 60); pipe(K, MT, Pp, Pgr, P_LCP, 0.016); pipe(K, MT, Pp, Pgr, P_LGX, 0.016); pipe(K, MT, Pp, Ptm, P_LTM, 0.021, 60); pipe(K, MT, Pp, Pur, P_LUR, 0.012);
  Pp.bake(grp, { pick: "lpipe" }); Pgr.bake(grp, { pick: "gr" }); Ptm.bake(grp, { pick: "tm" }); Pur.bake(grp, { pick: "ur" });
  { const Cc = new K.Bag(); Cc.add(MT.brass, K.cyl(0.04, 0.04, 0.11, 16).rotateZ(Math.PI / 2), K.mat([-4.35, 1.1, 0.12])); Cc.add(MT.red, K.rbox(0.025, 0.2, 0.03, 0.008).translate(0, -0.1, 0), K.mat([-4.35, 1.14, 0.2]));
    Cc.add(MT.rubber, K.tube([[-4.42, 1.08, 0.12], [-4.62, 0.92, 0.12], [-4.86, 0.76, 0.08], [-5.0, 0.72, 0.02]], 0.024, 30, 10)); Cc.bake(grp, { pick: "cock" }); }
  R.paths = { gr: P_LGR, cp: P_LCP, gx: P_LGX, tm: P_LTM, ur: P_LUR, exh: [[vx - 0.12, vy - 0.12, vz], [vx - 0.14, vy - 0.62, vz - 0.1]] };
  anchor("v395", [vx, vy + 0.2, vz]); anchor("g1", [4.33, 2.99, 0.22]); anchor("g2", [4.33, 2.99, 0.47]); anchor("ur", [2.52, 1.96, -0.85]); anchor("gr", [-3.1, 2.22, 0.6]);
  anchor("comp", [-0.7, 2.4, -0.55]); anchor("tm", [-2.0, 1.45, 0.12]); anchor("cock", [-4.35, 1.2, 0.2]); anchor("cab", [3.4, 4.1, 0]);
  return R;
}

/* ======================= галт тэрэг: тоормосны долгион (масштабтай схем) ======================= */
function buildTrain(K, MT, grp, V) {
  const T = K.T, R = { anchor: {}, T }, N = BR.NMAX;
  const g = new T.Group(); grp.add(g); R.g = g; // масштаб S (x, y, z) — вагонууд
  const gc = new T.Group(); grp.add(gc); R.gc = gc; // масштаб (S, 1, 1) — даралтын профиль
  // вагоны их бие (instance өнгө — p_тц), тэрэг, зам
  const body = new T.BoxGeometry(12.7, 2.06, 3.1).translate(0, 2.46, 0), bm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.25 }); bm.userData.own = true;
  const list = []; for (let i = 0; i < N; i++) list.push({ pos: [-(i + 0.5) * BR.Lw, 0, 0] });
  R.bodies = V.inst(body, bm, list); R.bodies.userData.pick = "tw"; g.add(R.bodies);
  const col = new T.Color(); for (let i = 0; i < N; i++) R.bodies.setColorAt(i, col.set(0x8899aa)); R.bodies.instanceColor.needsUpdate = true;
  const bl = []; for (let i = 0; i < N; i++) for (const s of [-1, 1]) bl.push({ pos: [-(i + 0.5) * BR.Lw + s * W8.BOG, 0.6, 0] });
  R.bogies = V.inst(new T.BoxGeometry(2.6, 0.9, 2.4), MT.castD, bl); R.bogies.userData.pick = "tw"; g.add(R.bogies);
  const fl2 = []; for (let i = 0; i < N; i++) fl2.push({ pos: [-(i + 0.5) * BR.Lw, 1.2, 0] });
  R.frames = V.inst(new T.BoxGeometry(13.6, 0.4, 2.9), MT.frame, fl2); R.frames.userData.pick = "tw"; g.add(R.frames);
  const L = new K.Bag(); // зүтгүүр (2 секц)
  for (const x0 of [0, 17.4]) { L.add(MT.loco, K.rbox(16.6, 2.6, 3.1, 0.25).translate(x0 + 8.6, 2.9, 0)); L.add(MT.locoY, K.box(16.62, 0.3, 3.12).translate(x0 + 8.6, 2.1, 0)); L.add(MT.castD, K.box(15, 1.0, 2.5).translate(x0 + 8.6, 0.8, 0)); }
  L.bake(g, { pick: "tloco" });
  R.rail = new T.Mesh(new T.BoxGeometry(1, 0.2, 2.2), MT.ballast); R.rail.userData.pick = "tw"; g.add(R.rail);
  // профиль: ТМ-ийн даралт (талбай, оройн өнгө), ТЦ-ийн багана
  const pn = N + 1, pos = new Float32Array(pn * 2 * 3), cl = new Float32Array(pn * 2 * 3), idx = [];
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const rg = new T.BufferGeometry(); rg.setAttribute("position", new T.BufferAttribute(pos, 3)); rg.setAttribute("color", new T.BufferAttribute(cl, 3)); rg.setIndex(idx);
  const rm = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.78, side: T.DoubleSide, depthWrite: false }); rm.userData.own = true;
  R.ribbon = new T.Mesh(rg, rm); R.ribbon.frustumCulled = false; R.ribbon.userData.pick = "prof"; R.ribbon.userData.noShadow = true; gc.add(R.ribbon);
  const lp = new Float32Array(pn * 3), lg = new T.BufferGeometry(); lg.setAttribute("position", new T.BufferAttribute(lp, 3));
  const lm = new T.LineBasicMaterial({ color: 0xffffff }); lm.userData.own = true; R.line = new T.Line(lg, lm); R.line.frustumCulled = false; R.line.userData.noPick = true; gc.add(R.line);
  const bars = []; for (let i = 0; i < N; i++) bars.push({ pos: [-(i + 0.5) * BR.Lw, 0, 0] });
  const bmat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.1, emissive: 0x000000 }); bmat.userData.own = true;
  R.bars = V.inst(new T.BoxGeometry(BR.Lw * 0.62, 1, 0.5).translate(0, 0.5, 0), bmat, bars); R.bars.userData.pick = "tbar"; R.bars.frustumCulled = false; gc.add(R.bars);
  for (let i = 0; i < N; i++) R.bars.setColorAt(i, col.set(0x6b7682)); R.bars.instanceColor.needsUpdate = true;
  const gm = new T.LineBasicMaterial({ color: 0xcfe3f5, transparent: true, opacity: 0.45 }); gm.userData.own = true;
  R.grid = new T.LineSegments(new T.BufferGeometry(), gm); R.grid.userData.noPick = true; R.grid.frustumCulled = false; gc.add(R.grid);
  R.front = new T.Mesh(new T.BoxGeometry(1, 1, 1), Object.assign(new T.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.55, depthWrite: false }), { userData: { own: true } }));
  R.front.userData.noPick = true; R.front.frustumCulled = false; gc.add(R.front);
  R.sel = new T.Mesh(new T.ConeGeometry(0.5, 1, 4).rotateX(Math.PI), Object.assign(new T.MeshBasicMaterial({ color: 0xffd166 }), { userData: { own: true } })); R.sel.userData.noPick = true; grp.add(R.sel);
  R.aFront = new T.Object3D(); R.aLoco = new T.Object3D(); R.aTm = new T.Object3D(); R.aTc = new T.Object3D(); grp.add(R.aFront, R.aLoco, R.aTm, R.aTc);
  R.aNum = []; for (let k = 0; k <= 6; k++) { const o = new T.Object3D(); grp.add(o); R.aNum.push(o); }
  return R;
}
// масштаб ба байрлал: n вагонтой тэрэг ~46 нэгжид багтана; yT — ТЦ-ийн баганын суурь, yM — ТМ-ийн профилийн суурь (1 бар = HS, HC)
const TR = { W: 46, HS: 2.0, HC: 1.4 };
function layoutTrain(R, n) {
  const T = R.T, len = n * BR.Lw + 35, S = Math.min(0.5, TR.W / len), x0 = (35 - n * BR.Lw) / 2, wx = (i) => (-(i - 0.5) * BR.Lw - x0) * S;
  const SY = Math.max(S, Math.min(0.16, S * 2.6)); // схем: өндөр ба өргөнийг томруулна (урт — бодит масштаб)
  R.S = S; R.SY = SY; R.n = n; R.x0 = x0; R.wx = wx; R.yT = 3.8 * SY + 0.3; R.yM = R.yT + 4 * TR.HC + 0.9;
  R.g.scale.set(S, SY, SY); R.g.position.set(-x0 * S, 0, 0); R.gc.scale.set(S, 1, 1); R.gc.position.set(-x0 * S, 0, 0);
  R.bodies.count = n; R.frames.count = n; R.bogies.count = 2 * n; R.bars.count = n;
  R.rail.scale.set(len + 20, 1, 1); R.rail.position.set((35 - n * BR.Lw) / 2, 0.1, 0);
  const gp = [], xa = -n * BR.Lw - 1.2 / S, xb = 36 + 0.6 / S;
  for (const p of [0, 5]) gp.push(xa, R.yM + p * TR.HS, -0.05, xb, R.yM + p * TR.HS, -0.05);
  for (const p of [0, 4]) gp.push(xa, R.yT + p * TR.HC, -0.3, xb, R.yT + p * TR.HC, -0.3);
  R.grid.geometry.dispose(); R.grid.geometry = new T.BufferGeometry(); R.grid.geometry.setAttribute("position", new T.Float32BufferAttribute(gp, 3));
  const xl = (xa - x0) * S + 2.4;
  R.aLoco.position.set((17 - x0) * S, 4.4 * SY, 0); R.aTm.position.set(xl, R.yM + 5 * TR.HS + 0.22, 0); R.aTc.position.set(xl, R.yT + 4 * TR.HC + 0.22, 0);
  const step = n <= 12 ? 1 : n <= 30 ? 5 : 10; let k = 0;
  for (const o of R.aNum) { const i = k === 0 ? 1 : k * step; o.userData.i = i <= n && (k === 0 || i > 1) ? i : 0; o.position.set(wx(Math.max(1, i)), -0.25, 0.6); k++; }
}

/* ======================= камер, шошгоны туслах (lab-sim-pro.js-ийн загвараар) ======================= */
function anchorOn(obj, anchor) {
  const B = anchor.position.clone(), C = anchor.position.clone();
  obj.updateWorldMatrix(true, true);
  let mnY = Infinity, mxY = -Infinity, n = 0; C.set(0, 0, 0);
  obj.traverse((m) => { if (m.isMesh && m.geometry) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const s = m.geometry.boundingSphere; B.copy(s.center).applyMatrix4(m.matrixWorld); const r = s.radius * m.matrixWorld.getMaxScaleOnAxis(); mnY = Math.min(mnY, B.y - r); mxY = Math.max(mxY, B.y + r); C.add(B); n++; } });
  if (!n) obj.getWorldPosition(C); else { C.multiplyScalar(1 / n); C.y = mxY - (mxY - mnY) * 0.15; }
  if (anchor.parent) anchor.parent.worldToLocal(C);
  anchor.position.copy(C);
}

// Камерын байрлал: dir чиглэлээс (зорилтоос камер руу) хайрцгийг (төв c, хагас хэмжээ h) одоогийн дэлгэцэнд (өнцөг, харьцаа) багтаах зай
function fitView(V, dir, c, h, m = 0.9) {
  const T = V.THREE, cam = V.camera, tv = Math.tan(((cam && cam.fov) || 35) * Math.PI / 360), th = tv * ((cam && cam.aspect) || 1.6);
  const d = new T.Vector3(dir[0], dir[1], dir[2]).normalize(), r = new T.Vector3().crossVectors(d.clone().negate(), new T.Vector3(0, 1, 0)).normalize();
  const u = new T.Vector3().crossVectors(r, d.clone().negate()), o = new T.Vector3();
  let need = 0.5;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    o.set(sx * h[0], sy * h[1], sz * h[2]); const z = o.dot(d);
    need = Math.max(need, z + Math.abs(o.dot(r)) / (th * m), z + Math.abs(o.dot(u)) / (tv * m));
  }
  return { pos: [c[0] + d.x * need, c[1] + d.y * need, c[2] + d.z * need], target: [c[0], c[1], c[2]] };
}
// Харагдацын жагсаалтыг SGPro-д (цэс, 1–9 товч) дэлгэцийн харьцаа өөрчлөгдөх бүрд шинэчилнэ
function viewReg(V, list, get) {
  let a0 = 0, f0 = 0;
  const reg = () => { a0 = V.camera.aspect; f0 = V.camera.fov; try { V.views(list.map((v) => ({ k: v.k, n: v.n, ...get(v.k) }))); } catch {} };
  return { reg, tick: () => { if (Math.abs(V.camera.aspect - a0) > 0.01 || V.camera.fov !== f0) reg(); } };
}
const smallStage = (V) => { const c = V.renderer && V.renderer.domElement; return !!c && c.clientWidth > 0 && (c.clientWidth < 560 || c.clientHeight < 420); };

/* ======================= бөөмс: агаарын урсгал (нэг InstancedMesh — 1 зурах дуудлага) ======================= */
function streams(K, grp, cap, r) {
  const T = K.T, mat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false }); mat.userData.own = true;
  const im = new T.InstancedMesh(new T.SphereGeometry(r, 8, 6), mat, cap); im.count = 0; im.frustumCulled = false;
  Object.assign(im.userData, { noPick: true, noBounds: true, noShadow: true }); grp.add(im);
  const S = {}, list = [], m4 = new T.Matrix4(), v = new T.Vector3(), q = new T.Quaternion(), sc = new T.Vector3();
  let used = 0;
  const at = (s, u, out) => { const d = u * s.L; let i = 1; while (i < s.cum.length - 1 && s.cum[i] < d) i++; const a = s.cum[i - 1], b = s.cum[i]; return out.copy(s.P[i - 1]).lerp(s.P[i], b > a ? (d - a) / (b - a) : 0); };
  return {
    im,
    def(k, pts, hex, n) {
      n = Math.min(n, cap - used); if (n <= 0) return;
      const P = pts.map((p) => new T.Vector3(p[0], p[1], p[2])), cum = [0];
      for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1]));
      const s = { P, cum, L: cum[cum.length - 1] || 1, i0: used, n, sp: 0, dir: 1, ph: 0 }, c = new T.Color(hex);
      for (let j = 0; j < n; j++) im.setColorAt(used + j, c);
      used += n; S[k] = s; list.push(s); im.count = used; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    },
    set(k, sp, dir) { const s = S[k]; if (s) { s.sp = sp > 0.02 ? sp : 0; s.dir = dir < 0 ? -1 : 1; } },
    off() { for (const s of list) s.sp = 0; },
    frame(dt) {
      for (const s of list) {
        if (s.sp > 0) s.ph = (s.ph + dt * s.sp / s.L) % 1;
        for (let j = 0; j < s.n; j++) {
          if (s.sp <= 0) m4.makeScale(0, 0, 0);
          else { let u = (s.ph + j / s.n) % 1; if (s.dir < 0) u = 1 - u; at(s, u, v); m4.compose(v, q, sc.setScalar(0.35 + 0.65 * Math.min(1, Math.min(u, 1 - u) * 6))); }
          im.setMatrixAt(s.i0 + j, m4);
        }
      }
      im.instanceMatrix.needsUpdate = true;
    },
  };
}
const flowSp = (q, k = 0.05) => (Math.abs(q) < 0.05 ? 0 : clamp(0.25 + k * Math.abs(q), 0.25, 2.6));

/* ======================= тайлбар, онол ======================= */
const INFO = {
  tm: ["Тоормосны магистраль (ТМ)", "Вагоны дагуух Ø32 мм хоолой. Кран №395 цэнэглэх даралтыг барина; даралт буурахад агаар хуваарилагч тоормослоно."],
  cock: ["Төгсгөлийн кран №190", "Магистралийг холбох хоолойтой холбоно: галт тэрэгний сүүлийн вагонд хаалттай, бусдад нээлттэй. Хоолой салгахын өмнө заавал хаана."],
  hose: ["Холбох хоолой Р17Б", "Вагон хоорондын резинэн хоолой; ашиглахгүй үед дэгээнд өлгөнө."],
  iso: ["Салгах кран №372", "Агаар хуваарилагчийг магистралаас салгана (гэмтэлтэй вагоны тоормосыг унтраах). Хэвийн үед нээлттэй."],
  dust: ["Тоос баригч", "Агаар хуваарилагч руу орох агаарыг тоос, чийгнээс цэвэрлэнэ."],
  ad: ["Агаар хуваарилагч №483", "Хоёр камерт сав №295-ын (ажлын камер РК, золотникийн камер ЗК) хоёр талд гол ба магистралийн хэсэг суурилна; ачааллын горим солигч савны дээр. ТМ буурахад ЗР-аас ТЦ-ийг дүүргэж, өсөхөд суллана."],
  adm: ["Магистралийн хэсэг", "Диафрагм ЗК ба ТМ-ийн зөрөөг мэдэрнэ: зөөлөн (мягкость) — аажим бууралтад ажиллахгүй; мэдрэмж — 0.3–0.5 бар ступеньд ажиллана (*сургалтын загвар). Нэмэлт хий гаргалт, хуурай газар/уулын суллах горим энд."],
  adg: ["Гол хэсэг", "Гол поршень РК ба ЗК-ийн зөрөөгөөр ЗР → ТЦ хавхлагыг нээнэ. Ачааллын горим солигч гол хэсэгт биш — хоёр камерт сав №295 дээр."],
  modesw: ["Ачааллын горим солигч", "Хоёр камерт сав №295 дээр. Хоосон / дунд / ачаатай — ТЦ-ийн дээд даралтыг тэнхлэгт ногдох ачаанд тааруулна. Авторежимтэй вагонд: ширэм колодкатай — «ачаатай», композит — «дунд» байрлалд бэхэлнэ (*сургалтын загвар — мөрдөж буй баримтыг баримтална)."],
  relsw: ["Хуурай газар / уулын горим", "Хуурай газар — ТМ бага зэрэг өсөхөд бүрэн суллана; уулын — ступенчатаар суллана."],
  rk: ["Ажлын камер (РК)", "Цэнэглэгдсэн үед ТМ-тэй тэнцүү; тоормослоход салж «санах ой» болно. РК − ЗК зөрөө ТЦ-ийн даралтыг тодорхойлно."],
  zk: ["Золотникийн камер (ЗК)", "Тоормослох үед ТМ-ийн даралтыг дагаж буурна."],
  diaph: ["Магистралийн диафрагм", "ЗК ба ТМ-ийн зөрөөгөөр хотойж нэмэлт хий гаргалт ба тоормослолтыг эхлүүлнэ."],
  piston483: ["Гол поршень", "РК ба ЗК-ийн зөрөөгөөр хөдөлж ТЦ-ийг ЗР-тай холбох эсвэл агаар мандалд гаргана."],
  mk: ["Магистралийн камер (МК)", "ТМ-тэй холбоотой камер."],
  tcch: ["ТЦ-ийн суваг", "Агаар хуваарилагчаас тоормосны цилиндр рүү."],
  zr: ["Нөөцийн сав 78 л (ЗР)", "Тоормослоход ТЦ-ийг дүүргэх агаарын нөөц; ТМ-ээс буцах хавхлагаар цэнэглэгдэнэ."],
  tcp: ["ТЦ-ийн хоолой", "Агаар хуваарилагчаас (авторежимоор дамжин) тоормосны цилиндр рүү."],
  auto: ["Авторежим №265А-1", "Ачааллыг пүршний суултаар (тулгуур ба контакт хавтангийн завсраар) мэдэрч ТЦ-ийн даралтыг тохируулна. Хоосон вагонд завсар ≤ 3 мм ✓."],
  bc: ["Тоормосны цилиндр №188Б (Ø356)", "Даралтыг штокоор хэвтээ хөшүүрэгт дамжуулна: F = p·S − F_пүрш, S = π·0.356²/4 ≈ 0.0995 м²."],
  piston: ["Поршень ба хөндий шток", "Хөндий штокт түлхэгч чөлөөтэй гулсана — гар тоормос поршенийг хөдөлгөхгүй."],
  cup: ["Резинэн манжет", "Поршенийн нягтруулга; гэмтвэл ТЦ-ийн даралт буурна."],
  rod: ["Түлхэгч (шток)", "Хэвтээ хөшүүрэгт холбогдоно; ишний гаралт — колодка шахагдах хүртэлх явалт."],
  rspring: ["Буцаах пүрш", "ТЦ-ээс агаар гармагц поршенийг буцаана. Хүч F = 1.0 кН + 5 кН/м·x (*сургалтын загвар)."],
  bcair: ["ТЦ-ийн агаар", "Өнгө: саарал (0) → улбар шар → улаан (≈ 4 бар)."],
  hlev: ["Хэвтээ хөшүүрэг (урд)", "Штокийн хүчийг затяжка ба татуургаар хоёр тэрэгт хуваарилна."],
  hlev2: ["Хэвтээ хөшүүрэг (хойд)", "Цилиндрийн бэхэлгээнд тулгуурлана."],
  tie: ["Затяжка", "Хоёр хэвтээ хөшүүргийн дундын нүхийг холбоно."],
  rodb: ["Татуурга (тяга)", "Хэвтээ хөшүүргээс тэрэгний босоо хөшүүрэгт хүч дамжуулна."],
  sla: ["Авторегулятор №574Б", "Колодка элэгдэхэд ишний гаралтыг тогтмол барина. «А» хэмжээ: тохируулгад ≥ 500 мм, ашиглалтад ≥ 150 мм ✓."],
  hand: ["Гар тоормос", "Зогсоолд вагоныг бэхэлнэ; хөшүүргийн системийг цилиндрээс үл хамааран татна."],
  bogie: ["Тэрэг 18-100", "Хажуугийн хүрээ, рессорын дээд дам нуруу, пүршний бүрдэл, дугуйн хос (Ø957 мм)."],
  tri: ["Триангель", "Нэг дугуйн хосны хоёр колодкыг барина; босоо хөшүүргээр хөдөлнө."],
  shoe: ["Тоормосны колодка", "Дугуйн гулсах гадаргууд шахагдаж үрэлтээр тоормослоно (композит эсвэл ширэм)."],
  vlev: ["Босоо хөшүүрэг ба распорка", "Тэрэгний хоёр триангелийг зэрэг хөдөлгөнө; гадна хөшүүргийн дээд үзүүр «үхмэл цэг»-т бэхлэгдэнэ."],
  frame: ["Вагоны рам", "Төв (хребтовая), шкворневая, хөндлөн, төгсгөлийн дам нуруу; тоормосны тоноглол рамд бэхлэгдэнэ."],
  body: ["Хагас вагон (полувагон)", "Хажуу ба төгсгөлийн хана (хагас тунгалаг), босоо тулгуур (стойка), дээд обвязка; дээрээс нээлттэй. Ачааг «Вагоны ачаалал» параметрээр өөрчилнө."],
  track: ["Зам 1520 мм", "Рельс, дэр мод, балласт."],
  nb: ["Хөрш вагон", "Холбох хоолой холбогдсон, төгсгөлийн кран нээлттэй."],
  v395: ["Жолоочийн кран №395", "I — суллах ба цэнэглэх, II — галт тэрэгний, III — тэжээлгүй давхарлах, IV — тэжээлтэй давхарлах, Vа — удаашруулсан, V — үйлчилгээний, VI — яаралтай тоормослолт."],
  gauge: ["Хоёр зүүтэй манометр", "УР · ТМ: хар зүү — тэнцүүлэх сав, улаан — магистраль. ГР · ТЦ: хар — гол сав, улаан — зүтгүүрийн цилиндр."],
  ur: ["Тэнцүүлэх сав (УР) 20 л", "Кран №395-ын реле (тэнцүүлэх) поршень ТМ-ийн даралтыг УР-тай тэнцүү барина."],
  gr: ["Гол сав (ГР)", "Компрессорын шахсан агаарын нөөц (7.5–9.0 бар *сургалтын загвар)."],
  comp: ["Компрессор", "ГР 7.5 бар хүртэл буурахад асаж, 9.0 бар-т унтарна (*сургалтын загвар)."],
  lpipe: ["Зүтгүүрийн хоолой", "Тэжээлийн (ГР) ба тоормосны магистраль."], console: ["Жолоочийн пульт", "Кран №395, манометрууд."],
  cab: ["Кабин", "Тунгалаг."], loco: ["Зүтгүүр", "Хялбарчилсан: рам, тэрэг."], tw: ["Вагон", "Өнгө — тоормосны цилиндрийн даралт."], tloco: ["Зүтгүүр", "Тоормосны магистралийн эхлэл."],
  prof: ["ТМ-ийн даралтын профиль", "Өндөр ба өнгө — вагон бүрийн ТМ-ийн даралт."], tbar: ["ТЦ-ийн даралт", "Багана — вагон бүрийн тоормосны цилиндрийн даралт."],
};
const HELP = "<p><b>Харагдац</b> (1–7 товч): вагоны систем, агаар хуваарилагчийн зүсэлт, цилиндр ба хөшүүрэг, тэрэг, зүтгүүрийн кабин, зүтгүүрийн пневматик, галт тэрэг. Камер ойртоход зүсэлт өөрөө асна.</p><p>Даралтын өнгө: <b>цэнхэр</b> ≈ 5 бар → ногоон → <b>шар</b> → <b>улаан</b> (0). ТЦ: саарал → улбар шар → улаан. Бөөмс — агаарын урсгал. Колодкын завсрыг харагдахуйц болгож 3 дахин томруулсан.</p><p>Эд анги дээр дарахад нэр, үүрэг гарна.</p>";
const THEORY = "<p><b>Ажиллах зарчим.</b> Автомат тоормос ТМ-ийн даралт <b>буурахад</b> ажиллана. Цэнэглэх даралт: 0.50–0.52 МПа (5.0–5.2 бар), уулын/урт ачаатай галт тэрэгт 0.53–0.55 МПа ✓. Агаар хуваарилагч №483 ТМ-ээс ЗР (78 л), РК, ЗК-ийг цэнэглэнэ. ТМ ≥ 0.3–0.5 бар буурахад ЗК − ТМ зөрөөгөөр магистралийн хэсэг ажиллаж нэмэлт хий гаргалт (≈ 0.4 с) хийн долгионыг хурдасгана; гол хэсэг ЗР → ТЦ-ийг нээнэ. ТЦ-ийн даралт ≈ k·(РК − ЗК), дээд хязгаарыг ачааллын горим тогтооно. Ачааллын горим солигч хоёр камерт сав №295 дээр, хуурай газар/уулын горим солигч магистралийн хэсэг дээр.</p>" +
  "<p><b>Ачааллын горим</b> (бүрэн үйлчилгээ, ТМ-ийн бууралт 0.15–0.17 МПа ✓): хоосон 0.14–0.18 МПа, дунд 0.30–0.34 МПа, ачаатай 0.39–0.45 МПа ✓. Авторежим №265А-1 ачааллын дагуу тасралтгүй тохируулна; хоосон вагонд тулгуур ба контакт хавтангийн завсар ≤ 3 мм ✓.</p>" +
  "<p><b>Горимын сонголт</b> тэнхлэгт ногдох ачаагаар: ширэм колодкатай — ≤ 3 тс хоосон, 3–6 тс дунд, > 6 тс ачаатай; композит колодкатай — ≤ 6 тс хоосон, > 6 тс дунд. Авторежимтэй вагонд АХ-ыг ширэм колодкатай бол «ачаатай» (ТЦ ≤ 3.9–4.5 бар), композит бол «дунд» (ТЦ ≤ 3.0–3.4 бар) байрлалд бэхэлнэ (*сургалтын загвар — мөрдөж буй баримтыг баримтална). Ачаалалд тохирохоос өндөр горимд дугуй түгжигдэх (юз) эрсдэлтэй, бага горимд тоормосны хүч дутна.</p>" +
  "<p><b>Суллах:</b> хуурай газрын горимд ТМ ≈ 0.2–0.3 бар өсөхөд бүрэн суллана (*сургалтын загвар); уулын горимд ТМ-ийн өсөлттэй пропорциональ ступенчатаар суллана. I байрлалд богино хугацаанд хэт цэнэглээд (сверхзарядка) шууд II/IV-т шилжүүлбэл ТМ огцом буурч толгойн вагонууд дахин тоормослож болно — хэт цэнэглэлтийг аажим (стабилизатороор) арилгана.</p>" +
  "<p><b>Колодкын хүч:</b> K = (p<sub>тц</sub>·S − F<sub>пүрш</sub>)·i·η / n<sub>к</sub>, S = π·0.356²/4 = 0.0995 м², F<sub>пүрш</sub> = 1.0 кН + 5 кН/м·x (*сургалтын загвар), η = 0.95, i — хөшүүргийн дамжуулах тоо (композит 5.5, ширэм 8.5 *сургалтын загвар). Үрэлтийн коэффициент: композит φ = 0.44·(K + 20)/(4K + 20)·(v + 150)/(2v + 150), ширэм φ = 0.6·(16K + 100)/(80K + 100)·(v + 100)/(5v + 100) (K — тс). Наалдцын хязгаар: φ<sub>к</sub>·ϑ ≤ ψ ≈ 0.15 (бага хурдад, *сургалтын загвар) — хэтэрвэл дугуй түгжигдэж (юз) гулсаж, гулсах гадаргууд хавтгай элэгдэл (ползун) үүснэ.</p>" +
  "<p><b>Тоормосны зам:</b> S = S<sub>б</sub> + S<sub>ж</sub>, S<sub>б</sub> = v<sub>0</sub>·t<sub>б</sub>/3.6 (t<sub>б</sub> = 7 с ≤ 200 тэнхлэг, 10 с — их), S<sub>ж</sub> = Σ 4.17·(v<sub>i</sub>² − v<sub>i+1</sub>²)/(1000·φ·ϑ + w<sub>0</sub>), 4.17 = 1000·(1 + γ)/(2·3.6²·g), γ = 0.06 — эргэх масс; ϑ = ΣK/(m·g) — тоормосны коэффициент.</p>" +
  "<p><b>Тоормосны долгион:</b> магистралийн агаарын урсгалын инерц ба үрэлттэй гинжээр загварчилсан; яаралтай тоормослолтод ≈ 250–300 м/с (*сургалтын загвар). Хурдыг зөвхөн VI-д тодорхойлно: үйлчилгээний ступеньд АХ-ууд ТМ-ийн аажим бууралтаар босго давахад ажилладаг тул сүүлийн вагоны хоцрогдол Δt-г хэмжинэ. Урт галт тэрэгт сүүлийн вагон хоцорч ажилладаг нь уртааш хүчийг үүсгэнэ.</p>" +
  "<p><b>Засвар үйлчилгээний норм:</b> ишний гаралт — ширэм колодкад 75–125 мм (хязгаар 175), композитад 50–100 мм (хязгаар 130) ✓; авторегулятор №574Б-ийн «А» хэмжээ ≥ 150 мм ✓; ТМ-ийн нягтрал (III байрлал) ≤ 0.2 бар/мин, ТЦ-ийн нягтрал ≤ 0.1 бар/мин (*сургалтын загвар). Бодит засварт мөрдөж буй баримт бичгийг баримтална.</p>";
const SAFETY = "Вагоны доор ажиллахын өмнө галт тэрэгийг гар тоормос, башмакаар бэхэлж, зүтгүүрийн бригадад мэдэгдэнэ. Холбох хоолойг салгахын өмнө хоёр талын төгсгөлийн кранг хаана; даралттай хоолойн ойролцоо зогсохгүй. Агаар хуваарилагч, цилиндрийг задлахын өмнө салгах кран №372-ыг хааж, ЗР ба ТЦ-ээс агаарыг гаргана. Хөшүүргийн системд гар, хуруугаа хавчуулахаас сэргийлнэ.";
const TASKS = [["free", "Чөлөөт туршилт"], ["charge", "1. Цэнэглэх"], ["service", "2. Ступень ба давхарлах"], ["release", "3. Суллах"], ["emerg", "4. Яаралтай тоормослолт"], ["mode", "5. Ачааллын горим"], ["fault", "6. Гэмтэл оношлох"]];
const TASK_NOTE = {
  free: "Чөлөөт туршилт: кран №395-ын байрлал, горимуудыг өөрчилж ажигла",
  charge: "Систем хоосон. «Хоосноос цэнэглэх» (I → II) эсвэл кранг I байрлалд тавь",
  service: "«Ступень −0.5 бар» → кран IV (давхарлах): ТЦ-ийн даралт, ишний гаралтыг хэмж",
  release: "Эхлээд тоормосло (ступень эсвэл V), дараа нь «Суллах (I → II)» — хуурай газар/уулын горимыг харьцуул",
  emerg: "«Яаралтай (VI)»: тоормосны долгионы хурд, сүүлийн вагоны хоцрогдол, тоормосны зам",
  mode: "Хоосон, дунд, ачаатай горим бүрт бүрэн үйлчилгээний (ТМ −1.5 бар) ТЦ-ийн даралтыг хэмж",
  fault: "Галт тэрэгт нэг гэмтэл бий: хэмжилт хийж (ТМ-ийн нягтрал, үзлэг, ишний гаралт, ТЦ-ийн нягтрал, чагнах) шалтгааныг сонго",
};

/* ======================= лаборатори ======================= */
const VIEWS = [
  { k: "sys", n: "Вагоны тоормосны систем", dir: [0.62, 0.2, 1], c: [-0.4, 0.95, 0.3], h: [6.7, 0.75, 0.9], m: 0.98 },
  { k: "ad", n: "Агаар хуваарилагч (зүсэлт)", dir: [-0.3, 0.04, 1], c: [1.03, 0.97, 0.56], h: [0.44, 0.24, 0.16], m: 0.9 },
  { k: "bc", n: "Тоормосны цилиндр ба рычаг", dir: [0.15, -0.72, 0.85], c: [-0.82, 0.98, 0.4], h: [0.66, 0.2, 0.25], m: 0.92 },
  { k: "bog", n: "Тэрэг: триангель, колодка", dir: [0.45, 0.16, 1], c: [-4.15, 0.5, 0.5], h: [1.25, 0.45, 0.5], m: 0.95 },
  { k: "loco", n: "Зүтгүүр: кран №395, манометр", dir: [-1, 0.62, -0.5], c: [W8.LX + 3.9, 2.68, 0.25], h: [0.5, 0.3, 0.34], m: 0.92 },
  { k: "lpn", n: "Зүтгүүрийн пневматик", dir: [0.35, 0.6, 1], c: [W8.LX - 0.4, 1.95, 0], h: [4.9, 0.95, 1.15], m: 0.96 },
  { k: "train", n: "Галт тэрэг (тоормосны долгион)", dir: [0, 0.32, 1], c: [0, 4.2, W8.TZ], h: [23.5, 4.3, 1], m: 0.96 },
];
function brakeLab(X) {
  const SG = window.SGPro; if (!SG || !SG.view) throw new Error("SGPro үзүүлэгч ачаалагдсангүй");
  const P = X.p;
  let M = makeModel(fin(P.n, 30)), play = false, auto = null, tk = {}, zone = "", adNear = false, cutOn = null, hudKey = "", selKey = null, nextS = 0, slow = 0, hiss = 0, lbT = 0, trT = 0, wvT = 0, locoTc = 0, hAng = null, uRig = 0;
  const V = SG.view(X, { title: "Ачааны вагоны автомат агаарын тоормос", bg: ["#5b7f96", "#1d3646"], pattern: SG.pattern && SG.pattern.blueprint, onPlay: (b) => setPlay(b == null ? !play : !!b), playing: false, help: HELP });
  const T = V.THREE, K = kit(V), MT = materials(V);
  if (V.renderer) V.renderer.localClippingEnabled = true;
  if (V.cc) { try { V.cc.maxDistance = Math.max(V.cc.maxDistance || 0, 140); } catch {} }
  const gas = (h, o) => V.M.gas(h, o);
  const G = { tm: gas("#2f80ed", 0.6), tmI: gas("#2f80ed", 0.5), zr: gas("#2f80ed", 0.32), rkI: gas("#2f80ed", 0.5), zkI: gas("#2f80ed", 0.5), tc: gas("#6b7682", 0.6), tcI: gas("#6b7682", 0.42), gr: gas("#8b46ff", 0.35), ur: gas("#2f80ed", 0.45), tmL: gas("#2f80ed", 0.6) };
  const pal = palette(T, PSTOP), palT = palette(T, TSTOP), col = new T.Color();
  /* --- ертөнц --- */
  const Wz = new T.Group(), Lz = new T.Group(), Tz = new T.Group(); Lz.position.set(W8.LX, 0, 0); Tz.position.set(0, 0, W8.TZ); V.root.add(Wz, Lz, Tz);
  const sprung = new T.Group(); Wz.add(sprung);
  buildTrack(K, MT, Wz, -9.4, 9.4, V);
  const bg0 = new T.Group(); buildBogie(K, MT, bg0); bg0.position.x = -W8.BOG; Wz.add(bg0);
  const bg1 = bg0.clone(); bg1.position.x = W8.BOG; bg1.scale.x = -1; Wz.add(bg1);
  const shared = {}, rigs = [];
  for (const s of [-1, 1]) { const g = new T.Group(); g.position.x = s * W8.BOG; g.scale.x = -s; Wz.add(g); rigs.push(buildBogieRig(K, MT, g, shared)); }
  const UF = buildUnderframe(K, MT, sprung), BRK = buildBrake(K, MT, G, sprung, V), D = BRK.dyn, A = BRK.anchor;
  const LO = buildLoco(K, MT, G, Lz, V), TRN = buildTrain(K, MT, Tz, V);
  // зүсэлт: тайрах хавтгай z ≤ 0.56 (+z талаас харна), тайрсан нүүр (арын гадаргуу)
  const plane = new T.Plane(new T.Vector3(0, 0, -1), W8.ZC), caps = [];
  for (const m of BRK.cut) {
    const cm = new T.MeshBasicMaterial({ color: m.material === MT.bcC ? "#9a4a32" : "#b5523f", side: T.BackSide, clippingPlanes: [plane] }); cm.userData.own = true;
    const c = new T.Mesh(m.geometry, cm); c.userData.pick = m.userData.pick; c.visible = false; m.parent.add(c); caps.push(c);
  }
  const CUTM = [MT.adC, MT.adC2, MT.bcC, G.rkI, G.zkI, G.tcI, G.tmI];
  function setCut(on) {
    if (cutOn === on) return; cutOn = on;
    for (const mt of CUTM) { mt.clippingPlanes = on ? [plane] : []; mt.needsUpdate = true; }
    for (const c of caps) c.visible = on; for (const g of BRK.gasIn) g.visible = on;
    try { V.labelGroup("cut", on); } catch {}
  }
  // бөөмс
  const PW = streams(K, sprung, V.quality === "lo" ? 90 : 150, 0.011), PL = streams(K, Lz, V.quality === "lo" ? 60 : 100, 0.014);
  const lo = V.quality === "lo" ? 0.6 : 1, nn = (k) => Math.max(3, Math.round(k * lo));
  PW.def("tm", BRK.paths.tm, "#d6f0ff", nn(34)); PW.def("br", BRK.paths.br, "#d6f0ff", nn(10)); PW.def("zr", BRK.paths.zr, "#c9f7d4", nn(8));
  PW.def("tcD", BRK.paths.tcD, "#ffc078", nn(12)); PW.def("tcA", BRK.paths.tcA, "#ffc078", nn(24)); PW.def("exh", BRK.paths.exh, "#ffffff", nn(8));
  PW.def("leak", [[6.93, 0.7, 0.06], [7.0, 0.86, 0.3], [7.02, 1.0, 0.5]], "#ffffff", nn(8)); PW.def("bcl", [[W8.BCx1 - 0.6, W8.BCy + 0.03, W8.ZC + 0.05], [W8.BCx1 - 0.68, W8.BCy + 0.05, W8.ZC + 0.3]], "#ffffff", nn(6));
  PL.def("cp", LO.paths.cp, "#e9d5ff", nn(10)); PL.def("gr", LO.paths.gr, "#e9d5ff", nn(26)); PL.def("tm", LO.paths.tm, "#d6f0ff", nn(30)); PL.def("ur", LO.paths.ur, "#d6f0ff", nn(8)); PL.def("exh", LO.paths.exh, "#ffffff", nn(10));
  try { V.ground({ y: -0.62, opacity: 0.45 }); } catch {}
  V.root.traverse((m) => { if (m.isLine) m.userData.noPick = true; if (m.isMesh && !m.isInstancedMesh && m.geometry) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere.radius < 0.2) m.userData.noShadow = true; } if (m.isInstancedMesh) m.userData.noShadow = true; });
  /* --- шошго --- */
  const LB = [], lab = (t, tg, g, q = {}) => { const l = V.label(t, tg, Object.assign({ group: g, px: 12 }, q)); LB.push(l); return l; };
  const val = { px: 12, prio: 6, bg: "#0f2a3d", bgOpacity: 0.9, line: "#7dd3fc" };
  for (const [k, t, g] of [["cockf", "Төгсгөлийн кран №190", "w"], ["hosef", "Холбох хоолой Р17Б", "w"], ["iso", "Салгах кран №372", "w"], ["dust", "Тоос баригч", "w"], ["hlev", "Хэвтээ хөшүүрэг", "w"], ["tie", "Затяжка", "w"],
    ["rodb", "Татуурга (тяга)", "w"], ["sla", "Авторегулятор №574Б", "w"], ["hand", "Гар тоормос", "w"], ["adm", "Магистралийн хэсэг", "cut"], ["adg", "Гол хэсэг", "cut"], ["rk", "Ажлын камер (РК)", "cut"], ["zk", "Золотникийн камер (ЗК)", "cut"],
    ["diaph", "Магистралийн диафрагм", "cut"], ["piston483", "Гол поршень", "cut"], ["modesw", "Ачааллын горим солигч", "cut"], ["relsw", "Хуурай газар / уулын", "cut"], ["rspring", "Буцаах пүрш", "cut"], ["cup", "Манжет", "cut"]]) lab(t, A[k], g);
  const autoL = lab("Авторежим №265А-1", A.auto, "w");
  const trSub = [["Тэрэг 18-100", [-4.33, 1.0, 1.1]], ["Колодка", [-3.92, 0.39, 0.86]], ["Триангель", [-3.98, 0.37, 0.45]], ["Босоо хөшүүрэг", [-4.03, 0.72, 0.02]]];
  for (const [t, p] of trSub) { const o = new T.Object3D(); o.position.set(p[0], p[1], p[2]); Wz.add(o); lab(t, o, "w"); }
  const vTm = lab("ТМ", A.tm, "w", val), vZr = lab("ЗР", A.zr, "w", val), vAd = lab("АХ №483", A.ad, "w", { ...val, prio: 7 }), vBc = lab("ТЦ №188Б", A.bc, "w", { ...val, prio: 7 }), vAu = lab("", A.aplate, "w", { ...val, prio: 4 });
  for (const [k, t] of [["g1", "УР · ТМ"], ["g2", "ГР · ТЦ"], ["ur", "Тэнцүүлэх сав (УР) 20 л"], ["gr", "Гол сав (ГР)"], ["comp", "Компрессор"], ["tm", "Тоормосны магистраль"], ["cock", "Төгсгөлийн кран"]]) lab(t, LO.anchor[k], "l");
  const vPos = lab("Кран №395", LO.anchor.v395, "l", { ...val, prio: 8 });
  const tLoco = lab("Зүтгүүр", TRN.aLoco, "t"), tTm = lab("ТМ: 0 … 5 бар", TRN.aTm, "t", { bg: false, px: 12, off: [0, 0, 0] }), tTc = lab("ТЦ: 0 … 4 бар", TRN.aTc, "t", { bg: false, px: 12, off: [0, 0, 0] });
  const tFront = lab("", TRN.front, "t", { ...val, prio: 9, line: "#ffd166", off: [0, 0.4, 0] }); void tLoco; void tTm; void tTc;
  const tNum = TRN.aNum.map((o) => lab("", o, "t", { bg: false, px: 11, off: [0, 0, 0] }));
  const infoObj = new T.Object3D(); V.root.add(infoObj);
  const info = lab(" ", infoObj, "info", { px: 13, prio: 9, off: [0, 0.05, 0], bg: "#7a3e06", bgOpacity: 0.92, line: "#ffd166" }); info.show(false);
  /* --- харагдац --- */
  const viewOf = (k) => { const v = VIEWS.find((x) => x.k === k) || VIEWS[0]; let c = v.c, h = v.h; if (k === "train" && TRN.yM) { const top = TRN.yM + 5.4 * TR.HS; c = [0, top / 2, W8.TZ]; h = [24.6, top / 2 + 0.3, 1]; } return fitView(V, v.dir, c, h, smallStage(V) ? v.m * 0.98 : v.m); };
  const VR = viewReg(V, VIEWS, viewOf);
  const fly = (k, sec = 1.3) => { try { const r = V.fly(viewOf(k), sec); if (r && r.catch) r.catch(() => {}); } catch {} };
  let view = "sys";
  const setView = (k, sec) => { view = VIEWS.some((v) => v.k === k) ? k : "sys"; fly(view, sec); };
  // ойроос харахад тэрэгний +z талын хажуугийн хүрээ тунгалаг (x-ray) — колодка, триангель харагдана
  const sfX = V.M.ghost("#9aa6b0", 0.14), nearSF = []; Wz.traverse((m) => { if (m.isMesh && m.userData.nearSF) nearSF.push([m, m.material]); });
  let sfOn = null; const setSF = (on) => { if (sfOn === on) return; sfOn = on; for (const [m, mt] of nearSF) m.material = on ? sfX : mt; };
  const bgW = [new T.Vector3(-W8.BOG, 0.5, 0.4), new T.Vector3(W8.BOG, 0.5, 0.4)];
  const tv = new T.Vector3(), cp = new T.Vector3(), adW = new T.Vector3(...W8.AD), bcW = new T.Vector3(W8.BCx1 - 0.3, W8.BCy, W8.ZC);
  const detectZone = () => { const cc = V.cc; if (cc && cc.getTarget) cc.getTarget(tv); else tv.set(0, 0, 0); return tv.z < W8.TZ / 2 ? "train" : tv.x > W8.LX / 2 ? "loco" : "wagon"; };
  function applyZone(z) {
    zone = z; Wz.visible = z === "wagon"; Lz.visible = z === "loco"; Tz.visible = z === "train";
    for (const g of ["w", "l", "t"]) try { V.labelGroup(g, g === z[0]); } catch {}
    if (z !== "wagon") setCut(false);
    info.show(false); selKey = null; try { V.highlight(null); } catch {} hudKey = ""; lbT = 1;
    if (z === "train") { layoutTrain(TRN, M.n); updTrain(); }
  }
  /* --- туслах --- */
  const selW = () => clamp(Math.round(fin(P.sel, 1)), 1, M.n);
  const spd = () => ({ 1: 1, 2: 2, 5: 5, 10: 10 }[String(P.spd)] || 1);
  const charged = () => { for (let i = 1; i <= M.n; i++) if (M.zr[i] < M.pz - 0.1 || M.rk[i] < M.pz - 0.12 || M.act[i] || M.tc[i] > 0.05) return false; return M.pm[M.n] >= M.pz - 0.15; };
  function genFault() {
    const r = rng(clamp(Math.round(fin(P.seed, 7)), 1, 50) * 7919 + M.n * 31 + (P.mode === "auto" ? 1 : 0));
    const L = FAULTS.filter((f) => f.k !== "auto" || P.mode === "auto"), f = L[Math.floor(r() * L.length) % L.length];
    return { k: f.k, w: 1 + Math.floor(r() * M.n) % M.n };
  }
  function syncModel() { M.mode = MODE[P.mode] ? P.mode : "medium"; M.load = clamp(fin(P.load, 100), 0, 100) / 100; M.rel = P.rel === "mount" ? "mount" : "flat"; M.shoe = SHOE[P.shoe] ? P.shoe : "comp"; M.pz = clamp(fin(P.pz, 5), 4.8, 5.5); M.pos = POS.includes(P.pos) ? P.pos : "II"; }
  function setupTask(say) {
    const tsk = TASKS.some((t) => t[0] === P.task) ? P.task : "free";
    syncModel(); auto = null; tk = { m: {} }; applyConsts(M, tsk === "fault" ? genFault() : null);
    if (tsk === "charge") { emptyAll(M); tk.ch = 0; } else chargeAll(M, M.pz);
    M.t = 0; nextS = 0; locoTc = 0;
    if (say) X.note(TASK_NOTE[tsk]);
  }
  function rebuild() { M = makeModel(fin(P.n, 30)); setupTask(); layoutTrain(TRN, M.n); if (zone === "train") updTrain(); }
  const setPlay = (b) => { play = !!b; X.act("play", { n: play ? "Зогсоох" : "Тоглуулах", icon: play ? "stop" : "play", on: play }); try { V.playing = play; } catch {} };
  function applyPos(k, user) {
    const prev = M.pos; M.pos = POS.includes(k) ? k : "II";
    if (BRAKING[M.pos] && !BRAKING[prev]) { for (let i = 0; i <= M.n; i++) if (!M.act[i]) M.trip[i] = -1; M.t0 = M.t; tk.em = 0; tk.vi = M.pos === "VI" ? 1 : 0; }
    if ((!BRAKING[M.pos] && BRAKING[prev]) || (M.pos === "I" && prev !== "I")) { let mx = 0; for (let i = 1; i <= M.n; i++) mx = Math.max(mx, M.tc[i]); if (mx >= 0.5) tk.rl = M.t; }
    if (user && auto) { if (auto.k === "bct") M.iso = 0; auto = null; X.note("Автомат үйлдэл цуцлагдлаа"); }
  }
  const setPos = (k) => { X.setParam("pos", k); applyPos(k, false); };
  // долгионы хурд — зөвхөн II/III/IV-ээс шууд VI-д орсон тоормослолтод; бусад үед зөвхөн сүүлийн вагоны хоцрогдол Δt
  const wave = () => waveOf(M, !!tk.vi);
  // ачааллын горимын зөвлөмж (тэнхлэгт ногдох ачаа, колодкын төрөл, наалдцын ашиглалт)
  const RANK = { empty: 0, medium: 1, loaded: 2 };
  function modeAdvice() {
    const u = adhUse(M), rec = modeRec(M);
    if (M.mode === "auto") return `авторежим: АХ «${M.shoe === "cast" ? "ачаатай" : "дунд"}» байрлалд бэхлэгдсэн ✓ · φк·ϑ ${nf(u, 2)}`;
    const r = RANK[M.mode], q = RANK[rec], nm = MODE[rec].n.split(" ")[0].toLowerCase();
    if (r > q) return (u > PSI ? `дугуй түгжигдэх (юз) эрсдэл: φк·ϑ ${nf(u, 2)} > ψ ≈ ${PSI}` : `горим ачаалалд хэт өндөр (φк·ϑ ${nf(u, 2)})`) + ` — «${nm}» горим тохирно`;
    if (r < q) return `тоормосны хүч дутна (φк·ϑ ${nf(u, 2)}) — «${nm}» горим тохирно`;
    return `ачаалалд тохирно ✓ · φк·ϑ ${nf(u, 2)}`;
  }
  /* --- график --- */
  function chartCfg() {
    const g = P.graph;
    if (g === "wave") X.chartCfg({ x: "Зүтгүүрээс зай, м", y: "АХ ажилласан хугацаа, с", type: "scatter", fit: true, xr: null, yr: null, series: [{ n: "Вагон бүрийн АХ", c: "#ea580c" }] });
    else if (g === "prof") X.chartCfg({ x: "Вагоны дугаар", y: "p, бар", type: "line", fit: false, xr: [0, Math.max(2, M.n)], yr: [0, 6], series: [{ n: "ТМ", c: "#2563eb" }, { n: "ЗР", c: "#16a34a" }, { n: "ТЦ", c: "#dc2626" }] });
    else X.chartCfg({ x: "t, с", y: "p, бар", type: "line", fit: false, xr: null, yr: [0, 6.5], series: [{ n: "ТМ (сонгосон вагон)", c: "#2563eb" }, { n: "ЗР", c: "#16a34a" }, { n: "ТЦ", c: "#dc2626" }, { n: "УР", c: "#64748b" }] });
    nextS = M.t; chartNow();
  }
  function chartNow() {
    const g = P.graph;
    if (g === "wave") { const pts = []; let t0 = Infinity; for (let i = 1; i <= M.n; i++) if (tripped(M, i)) t0 = Math.min(t0, M.trip[i]); for (let i = 1; i <= M.n; i++) if (tripped(M, i)) pts.push([+distOf(i).toFixed(1), +(M.trip[i] - t0).toFixed(3)]); X.plotSet(0, pts); }
    else if (g === "prof") { const a = [], b = [], c = []; for (let i = 1; i <= M.n; i++) { a.push([i, +M.pm[i].toFixed(3)]); b.push([i, +M.zr[i].toFixed(3)]); c.push([i, +M.tc[i].toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); }
  }
  function sample() { const w = selW(), t = +M.t.toFixed(2); X.plot(0, t, +M.pm[w].toFixed(3)); X.plot(1, t, +M.zr[w].toFixed(3)); X.plot(2, t, +M.tc[w].toFixed(3)); X.plot(3, t, +M.pur.toFixed(3)); }
  /* --- хэмжилт, даалгавар --- */
  const rodMM = (i) => rodX(M, i, M.tc[i]) * 1000;
  const row = (name, w, extra) => X.row([name, w ? "№" + w : "1–" + M.n, nf(w ? M.pm[w] : M.pm[0], 2), nf(w ? M.zr[w] : M.zr[M.n], 2), nf(w ? M.tc[w] : 0, 2), w ? nf(rodMM(w), 0) : "—", extra]);
  const rodVerdict = (mm) => { const S = SHOE[M.shoe]; return mm < S.lo - 0.5 ? `бага (< ${S.lo})` : mm <= S.hi + 0.5 ? `хэвийн ${S.lo}–${S.hi} ✓` : mm <= S.max ? `нормоос их (≤ ${S.max} хязгаар)` : `хязгаараас их (> ${S.max}) — тохируулах`; };
  function finishAuto() {
    const a = auto; if (!a) return;
    if (a.k === "step" && M.pur <= a.p0 - 0.5 + 1e-4) { auto = null; setPos("IV"); tk.sv = M.t; X.note("Ступень 0.5 бар хийгдлээ — кран IV (тэжээлтэй давхарлах)"); }
    else if (a.k === "full" && M.pur <= a.p0 - 1.5 + 1e-4) { auto = null; setPos("IV"); X.note("Бүрэн үйлчилгээ (−1.5 бар) — кран IV"); }
    else if (a.k === "rel" && (M.t - a.t0 >= 4 || M.pur >= M.pz + 0.6)) { auto = null; setPos("II"); }
    else if (a.k === "charge" && M.pur >= M.pz + 0.6) { auto = null; setPos("II"); X.note("УР ≥ " + nf(M.pz + 0.6, 1) + " бар — кран II"); }
    else if (a.k === "leak" && M.t - a.t0 >= 60) {
      auto = null; const d = a.p0 - M.pm[0], ok = d <= 0.2;
      row("ТМ-ийн нягтрал (III, 1 мин)", 0, `${nf(d, 2)} бар/мин — ${ok ? "≤ 0.2 ✓" : "> 0.2 — нэвчилт их"}`); setPos("II");
      X.result(`<b>ТМ-ийн нягтрал:</b> III байрлалд 1 минутад толгойн даралт <b>${nf(d, 2)} бар</b> буурлаа — ${ok ? '<span class="ok">норм (≤ 0.2 бар/мин *сургалтын загвар) хангасан</span>' : '<span class="bad">норм хэтэрсэн — магистралийн нэвчилт</span>'}.`); tk.lk = d;
    } else if (a.k === "bct" && M.t - a.t0 >= 60) {
      auto = null; M.iso = 0; const d = a.p0 - M.tc[a.w], ok = d <= 0.1;
      X.row(["ТЦ-ийн нягтрал (1 мин)", "№" + a.w, nf(M.pm[a.w], 2), nf(M.zr[a.w], 2), nf(M.tc[a.w], 2), nf(rodMM(a.w), 0), `${nf(d, 2)} бар/мин — ${ok ? "≤ 0.1 ✓" : "> 0.1 — манжет нэвчинэ"}`]);
      X.result(`<b>ТЦ-ийн нягтрал (№${a.w}):</b> 1 минутад <b>${nf(d, 2)} бар</b> — ${ok ? '<span class="ok">норм хангасан</span>' : '<span class="bad">нягтрал муу (манжет)</span>'}.`);
    }
  }
  function checkTasks() {
    const w = selW();
    if (tk.ch != null && charged() && M.pos === "II") { X.step(1); row("Цэнэглэлт", 0, `${nf(M.t - tk.ch, 0)} с`); X.result(`<b>Цэнэглэгдлээ:</b> ${M.n} вагон, ${nf(M.t - tk.ch, 0)} с; ТМ (сүүл) ${nf(M.pm[M.n], 2)} бар, ЗР ${nf(M.zr[M.n], 2)} бар.`); tk.ch = null; }
    if (tk.sv != null && M.t - tk.sv >= 10 && (M.pos === "III" || M.pos === "IV")) { tk.sv = null; X.step(2); row("Ступень 0.5 бар", w, `p_тц ${nf(M.tc[w], 2)} бар`); X.result(`<b>Ступень 0.5 бар:</b> №${w} вагоны ТЦ <b>${nf(M.tc[w], 2)} бар</b>, ишний гаралт ${nf(rodMM(w), 0)} мм. Давхарласан байрлалд даралт тогтвортой байна.`); }
    if (tk.rl != null && (M.pos === "II" || M.pos === "I")) { let mx = 0; for (let i = 1; i <= M.n; i++) mx = Math.max(mx, M.tc[i]); if (mx < 0.4) { const d = M.t - tk.rl; tk.rl = null; if (d > 1) { X.step(3); row("Суллалт (" + (M.rel === "mount" ? "уулын" : "хуурай газар") + ")", 0, `${nf(d, 0)} с`); X.result(`<b>Суллалт:</b> бүх вагоны ТЦ &lt; 0.4 бар болох хугацаа <b>${nf(d, 0)} с</b> (${M.rel === "mount" ? "уулын" : "хуурай газрын"} горим).`); } } }
    else if (tk.rl != null && BRAKING[M.pos]) tk.rl = null;
    if (M.pos === "VI" && !tk.em) { let all = true; for (let i = 1; i <= M.n; i++) if (!tripped(M, i)) { all = false; break; } if (all && M.n >= 1) { tk.em = 1; const W = wave(); X.step(4); row("Яаралтай: долгион", 0, `${W.c ? nf(W.c, 0) + " м/с" : "—"}, Δt ${nf(W.lag, 2)} с`); X.result(`<b>Яаралтай тоормослолт:</b> ${W.c ? "долгионы хурд ≈ <b>" + nf(W.c, 0) + " м/с</b>" : "долгионы хурдыг тодорхойлоход ≥ 5 вагон, II-оос шууд VI шаардлагатай"}, эхний ба сүүлийн вагоны хоцрогдол ${nf(W.lag, 2)} с.`); } }
    if (M.pos !== "VI") tk.em = 0;
    if (M.act[w] && M.pur <= M.pz - 1.4 && M.pur >= M.pz - 1.75 && (M.pos === "III" || M.pos === "IV")) { if (tk.fs == null) tk.fs = M.t; else if (tk.fc && M.t - tk.fs >= 8 && adState(M, w) === 3 && M.mode !== "auto" && tk.m[M.mode] == null) { tk.fc = 0; tk.m[M.mode] = +M.tc[w].toFixed(2); const md = MODE[M.mode], ok = M.tc[w] >= md.lo - 0.05 && M.tc[w] <= md.hi + 0.05; row("Бүрэн үйлчилгээ: " + md.n, w, `${nf(M.tc[w], 2)} бар ${ok ? "✓" : "— хүрээнээс гадуур"} (${md.lo}–${md.hi})`); if (["empty", "medium", "loaded"].every((k) => tk.m[k] != null)) { X.step(5); X.result(`<b>Ачааллын горим:</b> хоосон ${nf(tk.m.empty, 2)}, дунд ${nf(tk.m.medium, 2)}, ачаатай ${nf(tk.m.loaded, 2)} бар — бүрэн үйлчилгээний ТЦ-ийн даралт ачааллаар өснө.`); } } }
    else tk.fs = null;
  }
  /* --- 3D шинэчлэл --- */
  const COCK = (s, open) => (open ? (s > 0 ? 0 : Math.PI) : -Math.PI / 2);
  function updWagon(dt) {
    const w = selW(), p = M.pm[w], tc = M.tc[w], S = SHOE[M.shoe], u = rodX(M, w, tc), hand = !!P.hand;
    G.tm.color.copy(pal(p, col)); G.tmI.color.copy(G.tm.color); G.zr.color.copy(pal(M.zr[w], col)); G.rkI.color.copy(pal(M.rk[w], col)); G.zkI.color.copy(pal(M.zk[w], col)); G.tc.color.copy(palT(tc, col)); G.tcI.color.copy(G.tc.color);
    const uH = hand ? M.xc[w] + 0.004 : 0, uT = Math.max(u, uH); uRig += (uT - uRig) * Math.min(1, dt * 12);
    const x1 = W8.BCx1, uu = clamp(uRig, 0, 0.3), up = clamp(u, 0, 0.3);
    D.pist.position.x = x1 - 0.045 - up; D.irod.position.x = x1 - 0.045 - uu; D.rspring.scale.x = Math.max(0.05, 0.455 - up - 0.015); D.tcGas.scale.x = Math.max(0.002, 0.025 + up);
    // хэвтээ хөшүүрэг: A (шток, z 0.56) – B (затяжка, 0.40) – C (татуурга, 0.24); хойд хөшүүргийн A' тулгуурт бэхлэгдсэн
    const Ax = W8.XL - uu, Cx = W8.XL + 0.5 * uu, b = (Cx - Ax) * 0.5 + Ax - W8.XL, Cx2 = W8.XR + 2 * b;
    const lev = (g, x0, z0, x2, z2) => { const dx = x2 - x0, dz = z2 - z0; g.position.set(x0, W8.LY, z0); g.rotation.y = Math.atan2(-dx, -dz); g.scale.z = Math.hypot(dx, dz) / 0.32; };
    lev(D.lev1, Ax, 0.56, Cx, 0.24); lev(D.lev2, W8.XR, 0.56, Cx2, 0.24);
    D.tie.position.x = b; D.t1.position.x = 0.5 * uu; D.t2.position.x = 2 * b;
    const sv = 0.024 * clamp(uu / Math.max(0.01, M.xc[w]), 0, 1);
    for (let k = 0; k < 2; k++) {
      const R = rigs[k], dTop = k === 0 ? 0.5 * uu : -2 * b;
      R.tri[0].position.x = sv; R.tri[1].position.x = sv;
      const vl = (g, tx, ty, mx, my) => { const kx = mx - (tx - mx) * (0.22 / 0.48), ky = my - (ty - my) * (0.22 / 0.48); g.position.set(kx, ky, 0); g.rotation.z = -Math.atan2(tx - kx, ty - ky); g.scale.y = Math.hypot(tx - kx, ty - ky) / 0.7; return [kx, ky]; };
      const a = vl(R.lev[0], 0.27 + dTop, 0.88, 0.29 + sv, 0.4), c = vl(R.lev[1], -0.27, 0.86, -0.29 - sv, 0.4);
      R.low.position.set((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 0); R.low.scale.x = Math.hypot(a[0] - c[0], a[1] - c[1]); R.low.rotation.z = Math.atan2(a[1] - c[1], a[0] - c[0]);
    }
    D.hwheel.rotation.x += ((hand ? 2.6 : 0) - D.hwheel.rotation.x) * Math.min(1, dt * 4); D.hrod.position.x = -uu;
    D.diaph.position.x = W8.AD[0] + 0.215 + clamp((M.zk[w] - p) * 0.02, -0.008, 0.008);
    D.mpist.position.x = W8.AD[0] - 0.225 - clamp((M.rk[w] - M.zk[w]) * 0.006, 0, 0.012);
    D.modeSw.rotation.y = { empty: -0.6, medium: 0, loaded: 0.6, auto: M.shoe === "cast" ? 0.6 : 0 }[M.mode] || 0; D.relSw.rotation.y = M.rel === "mount" ? -0.55 : 0.55;
    const last = w === M.n; D.cock.f.rotation.y = COCK(1, true); D.cock.r.rotation.y = COCK(-1, !last);
    D.hose.f.on.visible = true; D.hose.f.off.visible = false; D.hose.r.on.visible = !last; D.hose.r.off.visible = last; D.nb.r.visible = !last;
    const au = M.mode === "auto"; D.tcA.visible = au; D.tcD.visible = !au; autoL.show(au); vAu.show(au);
    D.autoRod.position.y = 1.038 + M.ag[w] * 0.003; // завсар (харагдахаар ×3)
    UF.coal.visible = M.load > 0.02; UF.coal.scale.y = Math.max(0.01, M.load);
    // урсгал (бөөмс)
    const Qin = w >= 1 ? M.Q[w - 1] : 0;
    PW.set("tm", flowSp(Qin, 0.02), Qin >= 0 ? -1 : 1); PW.set("br", flowSp(M.fAd[w] + M.fQs[w], 0.1), 1); PW.set("zr", flowSp(M.fZr[w] - M.fFill[w], 0.1), M.fZr[w] >= M.fFill[w] ? 1 : -1);
    const ft = M.fFill[w] - M.fVent[w]; PW.set(au ? "tcA" : "tcD", flowSp(ft, 0.25), ft >= 0 ? 1 : -1); PW.set(au ? "tcD" : "tcA", 0, 1);
    PW.set("exh", flowSp(M.fVent[w] + M.fQs[w], 0.4), 1); PW.set("leak", M.fault && M.fault.k === "tm" && M.fw === w && p > 0.3 ? 0.9 : 0, 1); PW.set("bcl", M.fault && M.fault.k === "bcl" && M.fw === w && tc > 0.3 ? 0.5 : 0, 1);
    PW.frame(play ? dt * Math.min(spd(), 3) : 0);
    if (lbT >= 0.25) {
      vTm.set(`ТМ ${nf(p, 2)} бар`); vZr.set(`Нөөцийн сав 78 л · ${nf(M.zr[w], 2)} бар`); vAd.set(`Агаар хуваарилагч №483 · ${AD_N[adState(M, w)]}`);
      vBc.set(`Цилиндр №188Б · ТЦ ${nf(tc, 2)} бар · ишний гаралт ${nf(u * 1000, 0)} мм`); if (au) vAu.set(`Завсар ${nf(M.ag[w], 1)} мм · k = ${nf(kAuto(M.load, M.ag[w], autoR0(M.shoe)), 2)}`);
    }
    void S;
  }
  function updLoco(dt) {
    G.gr.color.copy(pal(M.pgr, col)); G.ur.color.copy(pal(M.pur, col)); G.tmL.color.copy(pal(M.pm[0], col));
    const tg = clamp(2.5 * (M.pz - M.pm[0]), 0, 4); locoTc += (tg - locoTc) * Math.min(1, dt * 0.6 * Math.min(spd(), 5) * (play ? 1 : 0));
    LO.g1.set(M.pur, M.pm[0]); LO.g2.set(M.pgr, locoTc);
    const ta = H395[M.pos] * D2R; if (hAng == null) hAng = ta; hAng += (ta - hAng) * Math.min(1, dt * 8); LO.handle.rotation.y = hAng;
    PL.set("cp", M.comp ? 0.9 : 0, 1); PL.set("gr", flowSp(M.qFeed + M.qI, 0.03), 1); PL.set("tm", flowSp(M.Q[0], 0.02), M.Q[0] >= 0 ? 1 : -1); PL.set("ur", flowSp((M.pos === "I" || M.pos === "II") && M.pur < M.pz - 0.01 ? 2 : M.pos === "V" || M.pos === "VI" || M.pos === "Va" ? 1.5 : 0, 0.3), M.pos === "I" || M.pos === "II" ? 1 : -1);
    PL.set("exh", flowSp(M.qExh + M.qVI, 0.03), 1); PL.frame(play ? dt * Math.min(spd(), 3) : 0);
    if (lbT >= 0.25) vPos.set(`Кран №395 · ${POS_N[M.pos]}`);
  }
  const TM4 = new T.Matrix4(), TQ = new T.Quaternion(), TV1 = new T.Vector3(), TV2 = new T.Vector3();
  function updTrain() {
    const R = TRN, n = M.n; if (R.n !== n) layoutTrain(R, n);
    for (let i = 1; i <= n; i++) R.bodies.setColorAt(i - 1, palT(M.tc[i], col)); R.bodies.instanceColor.needsUpdate = true;
    const m4 = TM4, q = TQ, pv = TV1, sv = TV2;
    for (let i = 1; i <= n; i++) { R.bars.setMatrixAt(i - 1, m4.compose(pv.set(-(i - 0.5) * BR.Lw, R.yT, 0.4), q, sv.set(1, Math.max(0.004, M.tc[i] * TR.HC), 1))); R.bars.setColorAt(i - 1, palT(M.tc[i], col)); }
    R.bars.instanceMatrix.needsUpdate = true; R.bars.instanceColor.needsUpdate = true;
    const pa = R.ribbon.geometry.attributes.position, ca = R.ribbon.geometry.attributes.color, la = R.line.geometry.attributes.position;
    for (let i = 0; i <= n; i++) { const x = -i * BR.Lw, y = R.yM + M.pm[i] * TR.HS; pal(M.pm[i], col); pa.setXYZ(2 * i, x, R.yM, 0); pa.setXYZ(2 * i + 1, x, y, 0); ca.setXYZ(2 * i, col.r * 0.55, col.g * 0.55, col.b * 0.55); ca.setXYZ(2 * i + 1, col.r, col.g, col.b); la.setXYZ(i, x, y, 0.02); }
    pa.needsUpdate = true; ca.needsUpdate = true; la.needsUpdate = true; R.ribbon.geometry.setDrawRange(0, n * 6); R.line.geometry.setDrawRange(0, n + 1);
    let k = 0, last = 0, lt = -1; for (let i = 1; i <= n; i++) if (tripped(M, i)) { k++; last = Math.max(last, i); lt = Math.max(lt, M.trip[i]); }
    const wv = k > 0 && (k < n || M.t - lt < 4);
    R.front.visible = wv; tFront.show(wv);
    if (wv) { const top = R.yM + 5.2 * TR.HS; R.front.position.set(-last * BR.Lw, top / 2, 0); R.front.scale.set(0.12 / R.S, top, 0.6); const W = wave(); tFront.set(W.c ? `Тоормосны долгион ≈ ${nf(W.c, 0)} м/с` : tk.vi ? "Тоормосны долгион" : "АХ-ууд ажиллаж байна"); }
    R.sel.position.set(R.wx(selW()), 3.9 * R.SY + 0.16, 0); R.sel.scale.setScalar(0.26);
    tNum.forEach((l, j) => { const i = TRN.aNum[j].userData.i; l.show(i > 0); if (i > 0) l.set(String(i)); });
  }
  function updHud() {
    const w = selW(), sm = smallStage(V), sq = (c) => `<span style="background:${c};color:${c}">&nbsp;&nbsp;</span>`;
    let html = "";
    if (zone === "wagon") {
      const st = AD_N[adState(M, w)];
      html = sm ? `<div><b>№${w}</b> · ${st}</div><div>ТМ ${nf(M.pm[w], 2)} · ЗР ${nf(M.zr[w], 2)} · ТЦ ${nf(M.tc[w], 2)} бар</div>`
        : `<div style="font-weight:800">Вагон №${w} / ${M.n} · ${MODE[M.mode].n}</div><div style="margin-top:3px">Агаар хуваарилагч: <b>${st}</b></div>` +
          `<div style="margin-top:3px">${sq(cssCol(PSTOP, M.pm[w]))} ТМ ${nf(M.pm[w], 2)} &nbsp;${sq(cssCol(PSTOP, M.zr[w]))} ЗР ${nf(M.zr[w], 2)} &nbsp;${sq(cssCol(PSTOP, M.rk[w]))} РК ${nf(M.rk[w], 2)} &nbsp;${sq(cssCol(PSTOP, M.zk[w]))} ЗК ${nf(M.zk[w], 2)} &nbsp;${sq(cssCol(TSTOP, M.tc[w]))} ТЦ ${nf(M.tc[w], 2)} бар</div>` +
          `<div style="margin-top:3px;opacity:.85">Даралт: ${sq("#2f80ed")} 5 ${sq("#2ec4b6")} 4.2 ${sq("#f6c90e")} 3 ${sq("#f46036")} 1.5 ${sq("#d7263d")} 0 бар</div>`;
    } else if (zone === "loco") {
      html = `<div style="font-weight:800">Кран №395: ${POS_N[M.pos]}</div><div style="margin-top:3px">УР ${nf(M.pur, 2)} · ТМ ${nf(M.pm[0], 2)} · ГР ${nf(M.pgr, 2)} бар · компрессор ${M.comp ? "ажиллаж байна" : "зогссон"}</div>`;
    } else if (zone === "train") {
      const W = wave();
      html = `<div style="font-weight:800">${M.n} вагон · ${nf(M.n * BR.Lw, 0)} м</div><div style="margin-top:3px">${W.c ? "Тоормосны долгион (VI) ≈ " + nf(W.c, 0) + " м/с · сүүлийн" : "Сүүлийн"} вагоны хоцрогдол Δt ${W.lag != null ? nf(W.lag, 2) + " с" : "—"}</div>` + (sm ? "" : `<div style="margin-top:3px;opacity:.85">Дээд профиль — ТМ, багана ба вагоны өнгө — ТЦ</div>`);
    }
    if (selKey && INFO[selKey]) html += sm ? `<div><b>${INFO[selKey][0]}</b></div>` : `<div style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,.25)"><b>${INFO[selKey][0]}</b><br>${INFO[selKey][1]}</div>`;
    // агаар хуваарилагчийн ойрын зүсэлтэд дээд зүүн буланд шошго олон — HUD-ийг доод зүүн буланд
    const hp = zone === "wagon" && adNear ? "bl" : "tl";
    if (html + hp !== hudKey) { hudKey = html + hp; try { V.hud(html || null, hp); } catch {} }
  }
  if (V.pick) V.pick((obj) => {
    if (!obj) { selKey = null; info.show(false); try { V.highlight(null); } catch {} hudKey = ""; return; }
    const k = obj.userData.pick; if (!INFO[k]) return;
    selKey = k; hudKey = ""; try { V.highlight(obj); } catch {}
    anchorOn(obj, infoObj); info.set(INFO[k][0]); info.show(true); if (zone === "wagon") X.step(0);
  });
  /* --- дуу: агаар гарах шуугиан (товшилтын цуваа) --- */
  function audio(dt) {
    if (!play || !V.audio || !V.audio.on) { hiss = 0; return; }
    const w = selW(); let q = 0;
    if (zone === "wagon") q = M.fVent[w] * 3 + M.fQs[w] * 4 + (M.fault && M.fault.k === "tm" && M.fw === w ? 3 : 0);
    else if (zone === "loco") q = (M.qExh + M.qVI) * 0.2;
    else q = M.qVI * 0.05;
    hiss += dt * clamp(q, 0, 24); let c = 0; while (hiss >= 1 && c < 3) { hiss -= 1; c++; try { V.audio.click(); } catch {} } if (hiss > 3) hiss = 0;
  }
  /* --- snap кодлол --- */
  const NS = { pm: [1e4, 1000, -0.1, 12], zk: [1e4, 1000, -0.1, 12], rk: [1e4, 1000, -0.1, 12], zr: [1e4, 1000, -0.1, 12], tc: [1e4, 1000, -0.1, 12], Q: [50, 131072, -2600, 2600], qs: [1e4, 0, 0, 1] };
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const I = {
    title: "Ачааны вагоны автомат агаарын тоормос: агаар хуваарилагч №483, цилиндр, хөшүүрэг, тоормосны долгион",
    goal: "1520 мм-ийн замын ачааны вагоны <b>автомат агаарын тоормосны</b> бүтэц (магистраль, агаар хуваарилагч №483, нөөцийн сав, цилиндр №188Б, авторежим, хөшүүргийн систем, колодка) ба зүтгүүрийн <b>кран №395</b>-ын байрлалуудыг 3D зүсэлтээр судлах; цэнэглэх, ступенчатаар тоормослох, давхарлах, суллах, яаралтай тоормослох үеийн <b>даралтын өөрчлөлт</b>, тоормосны долгион, ачааллын горимын нөлөөг хэмжиж; гэмтлийг хэмжилтээр <b>оношлох</b>.",
    kit: ["Ачааны вагон (рам 12-132, тэрэг 18-100) — тоормосны бүрэн тоноглолтой, зүсэлттэй загвар", "Зүтгүүрийн кабин: кран №395, манометр УР · ТМ, ГР · ТЦ, тэнцүүлэх сав 20 л, гол сав, компрессор", "Галт тэрэгний пневматик загвар (1–60 вагон)", "Хэмжилт: ТМ ба ТЦ-ийн нягтрал (1 мин), ишний гаралт, үзлэг, чагнах"],
    theory: THEORY, safety: SAFETY,
    steps: ["«Вагоны тоормосны систем» харагдацаар тоноглолыг танилцах (эд анги дээр дарж нэр, үүргийг унших)",
      "Цэнэглэх: «Хоосноос цэнэглэх» — ТМ, ЗР бүрэн цэнэглэгдэх хугацааг тэмдэглэх",
      "Ступень 0.5 бар → IV байрлал: ТЦ-ийн даралт ба ишний гаралтыг нормтой харьцуулах",
      "Суллах (I → II): хуурай газар ба уулын горимын суллалтыг харьцуулах",
      "Яаралтай тоормослолт (VI): «Галт тэрэг» харагдацаар долгионы хурд, сүүлийн вагоны хоцрогдол, тоормосны замыг тодорхойлох",
      "Хоосон, дунд, ачаатай горимд бүрэн үйлчилгээний (−1.5 бар) ТЦ-ийн даралтыг хэмжих",
      "Гэмтэл оношлох: хэмжилт хийж шалтгааныг сонгох (авторежимын гэмтэл зөвхөн «Авторежим» горимд)",
      "Протоколд үр дүнг бичиж нормтой харьцуулах"],
    params: [
      { k: "pos", n: "Кран №395-ын байрлал", opts: POS.map((k) => [k, POS_N[k]]), v: "II" },
      { k: "task", n: "Даалгавар", opts: TASKS, v: "free" },
      { k: "n", n: "Вагоны тоо", min: 1, max: 60, step: 1, v: 30 },
      { k: "sel", n: "3D-д харуулах вагон №", min: 1, max: 60, step: 1, v: 1 },
      { k: "mode", n: "Ачааллын горим", opts: Object.keys(MODE).map((k) => [k, MODE[k].n]), v: "medium" },
      { k: "load", n: "Вагоны ачаалал", u: "%", min: 0, max: 100, step: 5, v: 100 },
      { k: "rel", n: "Суллах горим", opts: [["flat", "Хуурай газар (равнинный)"], ["mount", "Уулын (горный)"]], v: "flat" },
      { k: "shoe", n: "Колодка", opts: [["comp", SHOE.comp.n], ["cast", SHOE.cast.n]], v: "comp" },
      { k: "pz", n: "Цэнэглэх даралт", u: "бар", min: 4.8, max: 5.5, step: 0.1, v: 5.0 },
      { k: "v", n: "Тоормослох эхний хурд", u: "км/ц", min: 20, max: 100, step: 5, v: 70 },
      { k: "spd", n: "Загварын хурд", opts: [["1", "×1 (бодит)"], ["2", "×2"], ["5", "×5"], ["10", "×10"]], v: "1" },
      { k: "graph", n: "График", opts: [["pt", "Даралт – хугацаа (сонгосон вагон)"], ["wave", "Тоормосны долгион: хугацаа – зай"], ["prof", "Даралт вагоны дугаараар"]], v: "pt" },
      { k: "hand", n: "Гар тоормос (сонгосон вагон)", bool: true, v: false },
      { k: "cut", n: "Зүсэлт (агаар хуваарилагч, цилиндр)", bool: true, v: true },
      { k: "ans", n: "Гэмтлийн шалтгаан (6-р даалгавар)", opts: [["none", "— сонгоогүй —"]].concat(FAULTS.map((f) => [f.k, f.n])), v: "none" },
      { k: "seed", n: "Гэмтлийн хувилбар", min: 1, max: 50, step: 1, v: 7 },
      { k: "lbl", n: "Шошго", bool: true, v: true },
    ],
    actions: [{ k: "play", n: "Тоглуулах", icon: "play", pri: true }, { k: "step", n: "Ступень −0.5 бар", icon: "drop" }, { k: "full", n: "Бүрэн үйлчилгээ (−1.5 бар)", icon: "drop" }, { k: "rel", n: "Суллах (I → II)", icon: "reset" }, { k: "emerg", n: "Яаралтай (VI)", icon: "stop" },
      { k: "charge", n: "Хоосноос цэнэглэх", icon: "plus" }, { k: "leak", n: "ТМ-ийн нягтрал (1 мин)", icon: "timer" }, { k: "rod", n: "Ишний гаралт хэмжих", icon: "info" }, { k: "bct", n: "ТЦ-ийн нягтрал (1 мин)", icon: "timer" },
      { k: "walk", n: "Үзлэг (бүх вагон)", icon: "eye" }, { k: "listen", n: "Чагнах (сонгосон вагон)", icon: "info" }, { k: "rec", n: "Протоколд бичих", icon: "board" }, { k: "check", n: "Хариу шалгах", icon: "flask" }, { k: "newf", n: "Шинэ гэмтэл", icon: "reset" },
      ...VIEWS.map((v) => ({ k: "v_" + v.k, n: v.n, icon: "eye" }))],
    chart: { x: "t, с", y: "p, бар", type: "line", yr: [0, 6.5], series: [{ n: "ТМ (сонгосон вагон)", c: "#2563eb" }, { n: "ЗР", c: "#16a34a" }, { n: "ТЦ", c: "#dc2626" }, { n: "УР", c: "#64748b" }] },
    cols: ["Хэмжилт", "Вагон", "ТМ, бар", "ЗР, бар", "ТЦ, бар", "Ишний гаралт, мм", "Үр дүн / норм"],
    view: { pos: [3, 2.2, 9], target: [0, 1, 0] },
    reset() {
      setPlay(false); rebuild(); chartCfg(); try { V.labels(P.lbl !== false); } catch {}
      VR.reg(); setView("sys", 0); applyZone(detectZone()); frame(0);
    },
    onParam(k, v) {
      if (k === "pos") applyPos(v, true);
      else if (k === "n") { rebuild(); chartCfg(); VR.reg(); }
      else if (k === "task" || k === "seed") { if (k === "task" || P.task === "fault") { setupTask(true); chartCfg(); } }
      else if (k === "mode") { syncModel(); if (P.task === "fault") { setupTask(true); chartCfg(); } }
      else if (k === "load" || k === "rel" || k === "pz") syncModel();
      else if (k === "shoe") { syncModel(); applyConsts(M, M.fault); }
      else if (k === "graph") chartCfg();
      else if (k === "cut") cutOn = null;
      else if (k === "lbl") { try { V.labels(!!v); } catch {} }
      else if (k === "sel") { hudKey = ""; if (P.graph === "pt") chartCfg(); }
    },
    onAction(k) {
      const w = selW();
      if (k === "play") setPlay(!play);
      else if (k.startsWith("v_")) setView(k.slice(2));
      else if (k === "step") {
        if (!["II", "III", "IV"].includes(M.pos) || M.pur < 1.0) { X.note("Ступень: кран II, III эсвэл IV байрлалд, систем цэнэглэгдсэн байх ёстой"); return; }
        auto = { k: "step", p0: M.pur }; setPos("V"); setPlay(true);
      } else if (k === "full") {
        if (!["II", "III", "IV"].includes(M.pos) || !charged()) { X.note("Бүрэн үйлчилгээ: эхлээд бүрэн цэнэглэ — агаар хуваарилагч «Цэнэглэгдсэн» болтол кран II-д хүлээ"); return; }
        auto = { k: "full", p0: M.pur }; tk.fc = 1; setPos("V"); setPlay(true);
      } else if (k === "rel") { auto = { k: "rel", t0: M.t }; setPos("I"); setPlay(true); }
      else if (k === "emerg") { auto = null; setPos("VI"); setPlay(true); }
      else if (k === "charge") { emptyAll(M); M.trip.fill(-1); tk.ch = M.t; auto = { k: "charge" }; setPos("I"); setPlay(true); X.note("Систем хоосон — кран I (УР ≥ " + nf(M.pz + 0.6, 1) + " бар болоход II)"); }
      else if (k === "leak") {
        if (M.pos !== "II" || !charged()) { X.note("Нягтралын сорил: эхлээд бүрэн цэнэглэ (кран II, ТМ, ЗР, РК ≈ " + nf(M.pz, 1) + " бар)"); return; }
        auto = { k: "leak", t0: M.t, p0: M.pm[0] }; setPos("III"); setPlay(true); X.note("Кран III — 1 минут хэмжинэ (×5, ×10 хурдаар түргэвчилж болно)");
      } else if (k === "bct") {
        if (!M.act[w] || M.tc[w] < 1.0) { X.note(`ТЦ-ийн нягтрал: №${w} вагон тоормослогдсон байх ёстой (ТЦ ≥ 1 бар)`); return; }
        M.iso = w; auto = { k: "bct", t0: M.t, p0: M.tc[w], w }; setPlay(true); X.note(`№${w}: ТЦ-ийг агаар хуваарилагчаас салгалаа — 1 минут хэмжинэ`);
      } else if (k === "rod") {
        if (M.tc[w] < 0.8) { X.note("Ишний гаралт: эхлээд бүрэн үйлчилгээний тоормослолт (ТМ −1.5 бар) хий"); return; }
        const mm = rodMM(w); row("Ишний гаралт", w, `${nf(mm, 0)} мм — ${rodVerdict(mm)}; «А» ${nf(M.aA[w], 0)} мм ${M.aA[w] >= 150 ? "≥ 150 ✓" : "< 150 — дууссан"}`);
        X.result(`<b>№${w} ишний гаралт:</b> ${nf(mm, 0)} мм — ${rodVerdict(mm)} (${SHOE[M.shoe].n}: ${SHOE[M.shoe].lo}–${SHOE[M.shoe].hi}, хязгаар ${SHOE[M.shoe].max} мм ✓). Авторегуляторын «А» хэмжээ ${nf(M.aA[w], 0)} мм.`);
      } else if (k === "walk") {
        let mx = 0; for (let i = 1; i <= M.n; i++) mx = Math.max(mx, M.tc[i]);
        const notB = [], low = [], rodBad = [], hissW = [];
        for (let i = 1; i <= M.n; i++) {
          if (mx > 0.5 && M.tc[i] < 0.15) notB.push(i); else if (mx > 0.5 && M.tc[i] < 0.6 * mx) low.push(i);
          if (M.tc[i] > 0.8 && rodMM(i) > SHOE[M.shoe].hi + 0.5) rodBad.push(i);
          if ((M.lk[i] > 0.1 && M.pm[i] > 0.5) || (M.bcl[i] > 0.01 && M.tc[i] > 0.3)) hissW.push(i);
        }
        const L = (a) => (a.length ? a.slice(0, 8).map((i) => "№" + i).join(", ") + (a.length > 8 ? " …" : "") : "—");
        const hs = hissW.map((i) => `№${i} (${M.lk[i] > 0.1 ? "холбох хоолойн орчим" : "цилиндрийн орчим"})`).join(", ") || "—";
        X.row(["Үзлэг", "1–" + M.n, nf(M.pm[0], 2), nf(M.zr[M.n], 2), nf(mx, 2), rodBad.length ? "№" + rodBad[0] : "—", `тоормослоогүй: ${L(notB)}; ТЦ бага: ${L(low)}; шуугиан: ${hs}`]);
        X.result(`<b>Үзлэг (${M.n} вагон):</b><br>Тоормослоогүй: ${L(notB)}<br>ТЦ-ийн даралт бусдаас бага: ${L(low)}<br>Ишний гаралт нормоос их: ${L(rodBad)}<br>Агаарын шуугиан: ${hs}` + (mx <= 0.5 ? "<br><i>Тоормослоогүй үед үзлэг хийвэл ТЦ, шток харагдахгүй — эхлээд тоормосло.</i>" : ""));
      } else if (k === "listen") {
        const a = M.lk[w] > 0.1 && M.pm[w] > 0.5, b = M.bcl[w] > 0.01 && M.tc[w] > 0.3;
        X.note(a ? `№${w}: холбох хоолойн холболтоос агаар шуугина` : b ? `№${w}: тоормосны цилиндрийн орчимд агаар шуугина` : M.fVent[w] > 0.05 ? `№${w}: агаар хуваарилагчийн гарцаар агаар гарч байна (суллалт)` : `№${w}: шуугиан сонсогдохгүй`);
        if (a || b) for (let i = 0; i < 6; i++) setTimeout(() => { try { V.audio.click(); } catch {} }, i * 70);
      } else if (k === "rec") row("Заалт", w, `${AD_N[adState(M, w)]}; ${POS_S[M.pos]}`);
      else if (k === "check") {
        if (P.task !== "fault" || !M.fault) { X.note("«6. Гэмтэл оношлох» даалгаврыг сонго"); return; }
        if (P.ans === "none") { X.note("Гэмтлийн шалтгааныг сонго"); return; }
        const f = FAULTS.find((x) => x.k === M.fault.k), ok = P.ans === M.fault.k;
        X.row(["Онош", "№" + M.fw, "—", "—", "—", "—", ok ? "зөв ✓" : "буруу"]);
        if (ok) { X.step(6); X.step(7); X.result(`<span class="ok"><b>Зөв!</b></span> №${M.fw} вагон: ${f.n} (${f.ru}).`); try { V.confetti([0, 2, 0]); } catch {} }
        else X.result(`<span class="bad"><b>Буруу.</b></span> Хэмжилтээ давт: ТМ-ийн нягтрал, үзлэг (тоормослосон үед), ишний гаралт, ТЦ-ийн нягтрал.`);
      } else if (k === "newf") { const s = clamp(Math.round(fin(P.seed, 7)), 1, 50) % 50 + 1; X.setParam("seed", s); if (P.task === "fault") { setupTask(true); chartCfg(); } else X.note("Гэмтлийн хувилбар " + s + " — «6. Гэмтэл оношлох» даалгаварт хэрэглэгдэнэ"); }
    },
    tick(dt) {
      dt = Math.min(fin(dt, 0), 0.1); VR.tick();
      const z = detectZone(); if (z !== zone) applyZone(z);
      if (play) {
        slow += dt * spd(); let n = Math.min(Math.floor(slow / BR.H + 1e-9), 1500); slow -= n * BR.H; if (slow > BR.H * 4) slow = 0;
        while (n-- > 0) { stepModel(M, BR.H); if (auto) finishAuto(); if (P.graph === "pt" && M.t >= nextS) { sample(); nextS = M.t + 0.5; } }
      }
      frame(dt);
    },
    read() {
      const w = selW(), W = wave(), md = MODE[M.mode], hand = !!P.hand;
      const Kw = [], Kf = []; let sK = 0;
      for (let i = 1; i <= M.n; i++) { const k = shoeForce(M, i, M.tc[i], hand && i === w); Kw.push(k); sK += k; Kf.push(shoeForce(M, i, tcTarget(M, i, 1.5), false)); }
      const v0 = clamp(fin(P.v, 70), 20, 100), sNow = brakeDist(M, Kw, v0), sFull = brakeDist(M, Kf, v0), mass = wagonMass(M) * M.n;
      return [["Кран №395", POS_N[M.pos]], ["УР / ГР", `${nf(M.pur, 2)} / ${nf(M.pgr, 2)}`, "бар"], ["ТМ: толгой / сүүл", `${nf(M.pm[0], 2)} / ${nf(M.pm[M.n], 2)}`, "бар"],
        [`№${w}: ТМ / ЗР`, `${nf(M.pm[w], 2)} / ${nf(M.zr[w], 2)}`, "бар"], [`№${w}: РК / ЗК`, `${nf(M.rk[w], 2)} / ${nf(M.zk[w], 2)}`, "бар"], [`№${w}: ТЦ`, nf(M.tc[w], 2), "бар"],
        ["Агаар хуваарилагч", AD_N[adState(M, w)]], ["Ишний гаралт", `${nf(rodMM(w), 0)} (норм ${SHOE[M.shoe].lo}–${SHOE[M.shoe].hi})`, "мм"],
        [`Колодкын хүч №${w} (ΣK / нэг колодка)`, `${nf(Kw[w - 1], 1)} / ${nf(Kw[w - 1] / BR.nSh, 1)}`, "кН"], ["Тоормосны коэффициент ϑ", nf(sK / (mass * G9), 3)],
        [`Тоормосны зам (${nf(v0, 0)} км/ц): одоо / бүрэн үйлч.`, `${sNow == null ? "—" : nf(sNow, 0)} / ${sFull == null ? "—" : nf(sFull, 0)}`, "м"],
        ["Долгионы хурд (VI) / хоцрогдол Δt", `${W.c ? nf(W.c, 0) + " м/с" : "—"} / ${W.lag != null ? nf(W.lag, 2) + " с" : "—"}`],
        ["Горим", `${md.n}, ${M.rel === "mount" ? "уулын" : "хуурай газар"}`], [`Горимын сонголт (${nf(axleLoad(M), 1)} тс/тэнхлэг, ${SHOE[M.shoe].n.split(" ")[0].toLowerCase()})`, modeAdvice()], ["Компрессор", M.comp ? "ажиллаж байна" : "зогссон"], ["Загварын хугацаа", nf(M.t, 1), "с"]];
    },
    busy: () => play || !!auto,
    snap() {
      M.t = r3(M.t); const n = M.n, age = new Float64Array(n + 1);
      for (let i = 0; i <= n; i++) age[i] = M.trip[i] < 0 ? -1 : M.t - M.trip[i];
      const o = { v: 1, n, t: M.t, pur: r3(M.pur), pgr: r3(M.pgr), cp: M.comp ? 1 : 0, iso: M.iso, t0: r3(M.t0), pl: play ? 1 : 0, vw: view };
      M.pur = o.pur; M.pgr = o.pgr; M.t0 = o.t0;
      for (const k in NS) o[k] = enc(M[k], n, NS[k][0], NS[k][1]);
      o.tr = enc(age, n, 100, 100); for (let i = 0; i <= n; i++) M.trip[i] = age[i] < 0 ? -1 : M.t - age[i];
      o.act = Array.from(M.act).join("");
      if (auto) o.au = { k: auto.k, t0: r3(fin(auto.t0, 0)), p0: r3(fin(auto.p0, 0)), w: auto.w | 0 };
      if (auto) { auto.t0 = o.au.t0; auto.p0 = o.au.p0; }
      const tq = {}; for (const k of ["ch", "sv", "rl", "fs"]) if (tk[k] != null) tq[k] = tk[k] = r3(tk[k]);
      tq.em = tk.em ? 1 : 0; tq.vi = tk.vi ? 1 : 0; tq.fc = tk.fc ? 1 : 0; tq.m = {}; for (const k of ["empty", "medium", "loaded"]) if (tk.m && tk.m[k] != null) tq.m[k] = +tk.m[k];
      o.tk = tq; return o;
    },
    load(s) {
      if (!s || typeof s !== "object" || s.v !== 1) return;
      const n = M.n; if ((s.n | 0) !== n) return;
      const T0 = clamp(fin(s.t, 0), 0, 1e7), tmp = {};
      for (const k in NS) { tmp[k] = new Float64Array(n + 1); if (!dec(s[k], tmp[k], n, NS[k][0], NS[k][1], NS[k][2], NS[k][3])) return; }
      const age = new Float64Array(n + 1); if (!dec(s.tr, age, n, 100, 100, -1, 2600)) return;
      if (typeof s.act !== "string" || s.act.length !== n + 1 || !/^[01]+$/.test(s.act)) return;
      for (const k in NS) M[k].set(tmp[k]);
      M.t = T0; for (let i = 0; i <= n; i++) { M.act[i] = s.act.charCodeAt(i) === 49 ? 1 : 0; M.trip[i] = age[i] < 0 ? -1 : M.t - age[i]; }
      M.pur = clamp(fin(s.pur, M.pz), 0, 12); M.pgr = clamp(fin(s.pgr, 8.6), 0, 12); M.comp = s.cp === 1; M.iso = clamp(Math.round(fin(s.iso, 0)), 0, n); M.t0 = clamp(fin(s.t0, -1), -1, 1e7);
      const a = s.au; auto = a && typeof a === "object" && ["step", "full", "rel", "charge", "leak", "bct"].includes(a.k) ? { k: a.k, t0: clamp(fin(a.t0, 0), 0, 1e7), p0: clamp(fin(a.p0, 0), 0, 12), w: clamp(Math.round(fin(a.w, 0)), 0, n) } : null;
      if (auto && auto.k === "bct" && !auto.w) auto = null;
      const q = s.tk && typeof s.tk === "object" ? s.tk : {}; tk = { m: {} };
      for (const k of ["ch", "sv", "rl", "fs"]) if (q[k] != null && Number.isFinite(+q[k])) tk[k] = clamp(+q[k], -1, 1e7);
      tk.em = q.em === 1 ? 1 : 0; tk.vi = q.vi === 1 ? 1 : 0; tk.fc = q.fc === 1 ? 1 : 0; if (q.m && typeof q.m === "object") for (const k of ["empty", "medium", "loaded"]) if (Number.isFinite(+q.m[k])) tk.m[k] = clamp(+q.m[k], 0, 12);
      if (typeof s.pl === "number" && (s.pl === 1) !== play) setPlay(s.pl === 1);
      if (typeof s.vw === "string" && s.vw !== view && VIEWS.some((v) => v.k === s.vw)) setView(s.vw);
      nextS = M.t; hudKey = ""; lbT = 1; frame(0);
    },
    dispose() { try { if (V.renderer) V.renderer.localClippingEnabled = false; } catch {} try { V.dispose(); } catch {} },
  };
  function frame(dt) {
    lbT += dt; trT += dt; wvT += dt;
    if (zone === "wagon") {
      cp.copy(V.camera.position); adNear = cp.distanceTo(adW) < 2.4; const near = adNear || cp.distanceTo(bcW) < 2.6; setCut(!!P.cut && near); setSF((Math.abs(tv.x + W8.BOG) < 1.7 || Math.abs(tv.x - W8.BOG) < 1.7) && cp.distanceTo(tv) < 6);
      updWagon(dt);
    } else if (zone === "loco") updLoco(dt);
    else if (zone === "train" && (trT >= 0.066 || dt === 0)) { trT = 0; updTrain(); }
    if (wvT >= 0.25 || dt === 0) { wvT = 0; if (P.graph !== "pt") chartNow(); checkTasks(); }
    if (lbT >= 0.25) { lbT = 0; updHud(); }
    audio(dt);
  }
  return I;
}

L.sim("prb", (X, mode) => { void mode; return brakeLab(X); });
})();
