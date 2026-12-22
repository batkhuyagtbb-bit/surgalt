/* surgalt.mn — лабораторийн хөдөлгүүр «opm» (Үйлдвэрлэл, үйл ажиллагааны менежмент). Нийтлэг kit: lab-sim-bizk.js (SGBizKit) ← lab-sim-itk.js (SGLabKit).
   Туршилтын гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-bizk.js-ийн толгойд; дүрэм — tools/labdev/plan/spec-00-common.txt, spec-W4-hrm-opm.txt.
   layout — [О] 6 хэсэгтэй цехийн байршил: ачаалал–зайн оноо, хос солилтын эвристик (локал минимум), 720 сэлгэмэлийн тооллого
   sched  — [О] 10 захиалга × 5 машины хуваарь: FIFO / SPT / EDD / эгзэгтэй харьцаа / SLACK, саад машины 2-р нэгж, илүү цаг, Гантын самбар
   plan   — [О] 12 сарын нэгдсэн төлөвлөлт: дагах / жигд / холимог / гар; авах, чөлөөлөх, илүү цаг, туслан гүйцэтгэгч, нөөц, хоцрогдол
   decide — [Т] 4 үйлдвэрийн 8 улирлын тоглоом: хүчин чадал (2 улирлын хоцрогдол), автоматжуулалт, чанар, ээлж, суралцах муруй
   net    — [О] сүлжээний загвар: 6 боломжит түгээлтийн төв, багтаамжтай оноолт, хүндийн төв, 64 хувилбарын тооллого
   dock   — [Д] буулгах тавцан: тавцан + ачигч зэрэг эзлэх, түр талбайн блоклолт — BIZ.heap-тэй өөрийн гогцоо (гаралт des-тэй ижил хэлбэр)
   Бүтэц: горим бүр «===== нэр =====» хэсэгт — цэвэр загвар + M.<нэр> = (X, K, B) => инстанс; цэвэр загвар M.<нэр>.model-д (node-оор тест хийхэд).
   Kit-д байхгүй туслах (энэ файлд): isPerm — сэлгэмэл шалгах; dkSim — блоклолттой DES (des нь хоёр нөөцийг зэрэг эзлэх, блоклолтыг дэмжихгүй). */
(() => {
"use strict";
const KIT = window.SGLabKit, BIZ = window.SGBizKit; if (!KIT || !BIZ) return;
const { clamp, lerp, fin, nf, nfi, seed0, esc, keep, tx, mixc } = KIT, { money, pct, sgn, game, mci, rx, heap, thin, TEAM } = BIZ;
const M = {}, TN = ["Та", "Альфа", "Бета", "Гамма"], M6 = (v) => money(v * 1e6), M6s = (v) => money(v * 1e6, "");
const isPerm = (p, n) => Array.isArray(p) && p.length === n && p.every((v) => Number.isInteger(v) && v >= 0 && v < n) && new Set(p).size === n;
const sum = (a) => a.reduce((s, v) => s + v, 0), mean = (a) => (a.length ? sum(a) / a.length : 0);
const tr = (n, v, b) => `<tr${b ? ' style="font-weight:800;border-top:1px solid #cbd5e1"' : ""}><td>${esc(n)}</td><td style="text-align:right;white-space:nowrap">${esc(v)}</td></tr>`;
const tb = (cap, rows) => `<table style="width:100%;border-collapse:collapse;margin:6px 0"><caption style="text-align:left;font-weight:800;padding:2px 0">${esc(cap)}</caption>${rows.join("")}</table>`;
const NOTE = "<p style=\"margin:4px 0 0;color:#64748b;font-size:12px\">сургалтын зохиомол өгөгдөл</p>";
const flat = (m, x, y, z) => { m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); return m; }, Y0 = 0.12; // Y0 — K.plate-ийн дээд гадаргуу

/* ======================= layout — цехийн байршил [О] =======================
   6 хэсэг 2×3 торны 6 байранд; perm[i] = i-р хэсгийн байр (0…5; байр l → багана l%3, мөр ⌊l/3⌋). Нүд 30 м.
   Урсгал F_ij (тэрэг/өдөр, seed): үндсэн дараалал 0→1→…→5 + 7 санамсаргүй хажуугийн урсгал (дахин боловсруулалт, тойрох).
   Оноо Z = Σ_i Σ_j F_ij·d(perm_i, perm_j), d — тэгш өнцөгт зай. Тэрэг = ⌈Σ F_ij·(2·d/40 + 3) / (480·0.85)⌉ (40 м/мин, ачих+буулгах 3 мин, буцах хоосон).
   Эвристик: хамгийн их бууруулах хос солилтыг давтана (локал минимумд зогсоно). Оновчтой — 720 сэлгэмэлийг бүгдийг тоолно (seed бүрд нэг удаа). */
const LY = { NM: ["Хүлээн авах", "Зүсэх", "Гагнах", "Будах", "Угсрах", "Ачих"], C: ["#60a5fa", "#fbbf24", "#f87171", "#a78bfa", "#34d399", "#94a3b8"], CELL: 30, V: 40, LD: 3, DAY: 480 * 0.85 };
const lyD = (a, b) => (Math.abs(a % 3 - b % 3) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3))) * LY.CELL;
const lyS = (F, p) => { let s = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (F[i][j]) s += F[i][j] * lyD(p[i], p[j]); return s; };
function lyFlow(seed) {
  const R = rx(seed).fork("flow"), F = Array.from({ length: 6 }, () => new Array(6).fill(0));
  for (let i = 0; i < 5; i++) F[i][i + 1] = 5 * R.int(4, 12);
  for (let k = 0; k < 7; k++) { const i = R.int(0, 5), j = R.int(0, 5); if (i !== j) F[i][j] += 5 * R.int(1, 6); }
  return F;
}
function lyPerms() {
  const out = [], p = [0, 1, 2, 3, 4, 5], sw = (a, b) => { const t = p[a]; p[a] = p[b]; p[b] = t; };
  const go = (k) => { if (k === 6) { out.push(p.slice()); return; } for (let i = k; i < 6; i++) { sw(k, i); go(k + 1); sw(k, i); } };
  go(0); return out;
}
// хамгийн их бууруулах хос солилт: {d (оноон өөрчлөлт, сөрөг = сайжрал), i, j}; тэнцвэл бага индекс
function lyBest(F, p0) {
  const p = p0.slice(), s0 = lyS(F, p); let bd = Infinity, bi = -1, bj = -1;
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { let t = p[i]; p[i] = p[j]; p[j] = t; const d = lyS(F, p) - s0; if (d < bd - 1e-9) { bd = d; bi = i; bj = j; } t = p[i]; p[i] = p[j]; p[j] = t; }
  return { d: bd, i: bi, j: bj };
}
function lySteep(F, p0) {
  const p = p0.slice(), path = []; for (let it = 0; it < 40; it++) { const b = lyBest(F, p); if (!(b.d < -1e-9)) break; const t = p[b.i]; p[b.i] = p[b.j]; p[b.j] = t; path.push(p.slice()); } return path; }
function lyGen(seed) {
  const F = lyFlow(seed); let opt = null, os = Infinity; for (const p of lyPerms()) { const s = lyS(F, p); if (s < os - 1e-9) { os = s; opt = p; } }
  const R = rx(seed).fork("p0"); let p0 = null, ws = -1, wp = null;
  for (let k = 0; k < 20 && !p0; k++) { const p = R.shuffle([0, 1, 2, 3, 4, 5]), s = lyS(F, p); if (s > ws) { ws = s; wp = p; } if (s >= 1.3 * os) p0 = p; }
  p0 = p0 || wp; const pa = lySteep(F, p0);
  return { F, opt, os, p0, auto: pa.length ? pa[pa.length - 1] : p0.slice() };
}
function lyStat(F, p) {
  let tm = 0, top = [0, 1, -1];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const f = F[i][j]; if (!f) continue; tm += f * (2 * lyD(p[i], p[j]) / LY.V + LY.LD);
    if (j > i) { const v = (F[i][j] + F[j][i]) * lyD(p[i], p[j]); if (v > top[2]) top = [i, j, v]; } }
  for (let i = 0; i < 6; i++) for (let j = 0; j < i; j++) if (F[i][j] && !F[j][i]) { const v = F[i][j] * lyD(p[i], p[j]); if (v > top[2]) top = [j, i, v]; }
  return { s: lyS(F, p), carts: Math.max(1, Math.ceil(tm / LY.DAY)), tm, top };
}

M.layout = (X, K, B) => {
  let seed = 1, G = null, hist = [], shown = 0, tries = 0, cur = null, ph = 0;
  const LX = (l) => -5 + 5 * (l % 3), LZ = (l) => -1.5 + 3.05 * Math.floor(l / 3), PR = [];
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) PR.push([i, j]);
  // 3D: 6 байрны тавцан (дугаартай), өнгөт бүс + машин (хэсэг), дээгүүр урсгалын шугам (зузаан ∝ урсгал), хамгийн ачаалалтай замаар явах ачигч
  K.put(K.plate(16, 7.2, "#d5dce6"));
  for (let l = 0; l < 6; l++) K.put(flat(K.text(`байр ${l + 1}`, { h: 0.26, size: 48, color: "#475569" }), 0, 0, 0), LX(l) - 1.75, Y0 + 0.04, LZ(l) - 1.22);
  const Z = LY.NM.map((nm, i) => { const z = B.zone(4.4, 2.7, LY.C[i], nm), m = B.machine({ c: mixc(LY.C[i], "#334155", 0.45), w: 1.4 }); m.g.position.set(0, 0.02, -0.4); z.g.add(m.g);
    K.put(z, 0, Y0 + 0.01, 0); return { z, m }; });
  const rod = K.inst(K.rodGeo(), PR.length * 2, { r: 0.5 }), cart = B.forklift({ c: "#f59e0b" }); K.put(cart, 0, 0, 0, 0, 0.55);
  const perm = () => hist[hist.length - 1];
  function place(pos) {
    Z.forEach((q, i) => q.z.g.position.set(pos[i][0], Y0 + 0.01, pos[i][1]));
    const fm = Math.max(1, ...PR.map(([i, j]) => G.F[i][j] + G.F[j][i]));
    PR.forEach(([i, j], k) => { const f = G.F[i][j] + G.F[j][i]; if (!f) { rod.hide(2 * k); rod.hide(2 * k + 1); return; }
      const y = Y0 + 1.4 + 0.05 * (k % 4), a = [pos[i][0], y, pos[i][1]], b = [pos[j][0], y, pos[j][1]], c = [b[0], y, a[2]], r = 0.03 + 0.1 * f / fm;
      if (Math.abs(a[0] - b[0]) > 1e-3) rod.seg(2 * k, a, c, r); else rod.hide(2 * k);
      if (Math.abs(a[2] - b[2]) > 1e-3) rod.seg(2 * k + 1, c, b, r); else rod.hide(2 * k + 1);
      const col = mixc("#fca5a5", "#991b1b", f / fm); rod.color(2 * k, col); rod.color(2 * k + 1, col); });
  }
  const posOf = (p) => p.map((l) => [LX(l), LZ(l)]);
  function move(now) {
    const to = posOf(perm()), from = cur || to;
    if (now) { K.tween(0.01, () => {}, null, "ly"); cur = to; place(to); return; }
    K.tween(0.7, (u) => { cur = from.map((a, i) => [lerp(a[0], to[i][0], u), lerp(a[1], to[i][1], u)]); place(cur); }, null, "ly");
  }
  function calc() { const p = perm(), S = lyStat(G.F, p); return { p, S, b: lyBest(G.F, p), gap: G.os > 0 ? S.s / G.os - 1 : 0 }; }
  function ui(E) {
    const th = "padding:1px 4px;text-align:right;border-bottom:1px solid #cbd5e1", td = "padding:1px 4px;text-align:right";
    let h = `<p style="margin:0 0 4px"><b>Урсгалын матриц F</b>, тэрэг/өдөр (мөр — хаанаас, багана — хаашаа)</p><table style="border-collapse:collapse;font-size:12px;width:100%">`
      + `<tr><th style="${th};text-align:left">Хэсэг (байр)</th>${LY.NM.map((_, j) => `<th style="${th}">${j + 1}</th>`).join("")}</tr>`;
    LY.NM.forEach((nm, i) => { h += `<tr><td style="padding:1px 4px">${i + 1}. ${esc(nm)} (${E.p[i] + 1})</td>`
      + G.F[i].map((f) => `<td style="${td}${f >= 40 ? ";font-weight:800;color:#991b1b" : ""}">${f || "·"}</td>`).join("") + "</tr>"; });
    K.ui(h + "</table>" + NOTE);
  }
  function chart() {
    X.chartCfg({ x: "Оролдлого", y: "Оноо, тэрэг·м/өдөр", type: "both", series: [{ n: "Миний байршил", c: "#2563eb" }], xr: [0, Math.max(4, hist.length - 1)],
      lines: shown ? [{ y: G.os, n: "Оновчтой (720 сэлгэмэл)", c: "#16a34a" }] : [] });
    X.plotSet(0, hist.map((p, i) => [i, lyS(G.F, p)]));
  }
  function verdict(E) {
    if (tries < 1) return null;
    const S0 = lyStat(G.F, G.p0), [a, b] = E.S.top, d = lyD(E.p[a], E.p[b]), fa = G.F[a][b] + G.F[b][a], as = lyS(G.F, G.auto);
    let why;
    if (E.b.d < -1e-9) why = `${esc(LY.NM[E.b.i])} ба ${esc(LY.NM[E.b.j])}-ийг солиход оноо ${nfi(-E.b.d)}-аар буурна — одоогийн байршил хос солилтын локал минимум ч биш.`;
    else if (E.gap > 1e-9) why = `хос солилт бүр оноог дор хаяж ${nfi(E.b.d)}-аар өсгөнө — локал минимумд гацсан; оновчтойд хүрэхэд гурав ба түүнээс олон хэсгийг зэрэг сэлгэх хэрэгтэй.`;
    else why = `хамгийн их урсгалтай ${esc(LY.NM[a])} – ${esc(LY.NM[b])} хос (${fa} тэрэг/өдөр) ${d} м зайд, бусад их урсгалтай хосууд зэргэлдээ — жинлэсэн зай хамгийн бага.`;
    return `<b>Байршлын оноо ${nfi(E.S.s)} тэрэг·м/өдөр</b> — эхний байршлаас ${sgn((E.S.s / S0.s - 1) * 100)} %, оновчтойгоос +${nf(E.gap * 100, 1)} %.<br>`
      + `Тэрэг ${E.S.carts} (эхэнд ${S0.carts}); хамгийн ачаалалтай зам ${esc(LY.NM[a])} – ${esc(LY.NM[b])}: ${fa} тэрэг/өдөр × ${d} м.<br>`
      + (shown ? `Оновчтой оноо ${nfi(G.os)}; хос солилтын эвристик эхний байршлаас ${nfi(as)}-д зогсдог `
        + `(${as > G.os + 1e-9 ? `оновчтойгоос +${nf((as / G.os - 1) * 100, 1)} % — локал минимум` : "оновчтойд хүрнэ"}).<br>` : "")
      + `<b>Яагаад:</b> ${why}`;
  }
  function draw(now) { const E = calc(); move(now); chart(); ui(E); X.result(verdict(E)); }
  const rowOf = (lb, p) => { const S = lyStat(G.F, p); return [tries, lb, p.map((v) => v + 1).join(""), Math.round(S.s), +((S.s / G.os - 1) * 100).toFixed(1), S.carts]; };
  function push(p, lb) { hist.push(p.slice()); if (hist.length > 30) hist.splice(1, 1); tries++; X.row(rowOf(lb, p)); }
  function regen(s) { seed = s; G = lyGen(seed); hist = [G.p0.slice()]; shown = 0; tries = 0; X.clearRows(); }
  return {
    title: "Цехийн байршил: ачаалал–зайн оноо",
    goal: "Зургаан хэсгийг 2×3 торны байранд байрлуулж <b>ачаалал–зайн оноог</b> (урсгал × зай) багасгана. Хос солилтын эвристик хаана гацдагийг бүх 720 сэлгэмэлийн оновчтой шийдтэй тулгана.",
    kit: ["6 хэсгийн өнгөт бүс ба машин", "Урсгалын шугам (зузаан ∝ урсгал)", "Хамгийн ачаалалтай замын ачигч", "Урсгалын матриц"],
    theory: "<p><b>Ачаалал–зайн оноо:</b> Z = Σ<sub>i</sub>Σ<sub>j</sub> F<sub>ij</sub>·d(байр<sub>i</sub>, байр<sub>j</sub>); d — тэгш өнцөгт (Манхэттэн) зай, нүдний хэмжээ 30 м.</p>"
      + "<p><b>Тэрэгний тоо:</b> N = ⌈Σ F<sub>ij</sub>·(2d<sub>ij</sub>/v + t<sub>ач</sub>) / (480·0.85)⌉, v = 40 м/мин, t<sub>ач</sub> = 3 мин (хоосон буцна).</p>"
      + "<p><b>Хос солилтын эвристик:</b> бүх 15 хос солилтоос оноог хамгийн их бууруулахыг сонгож давтана; аль ч солилт сайжруулахгүй бол <b>локал минимум</b>. "
      + "6 хэсэгт 6! = 720 сэлгэмэл тул бүгдийг тоолж оновчтойг олж болно; том цехэд (20+ хэсэг) тооллого боломжгүй — эвристик л үлдэнэ.</p>",
    steps: ["Урсгалын матрицаас их урсгалтай хосуудыг олж оноог уншина.", "Хоёр хэсгийг сонгож «Солих» — оноо, тэрэгний тоо хэрхэн өөрчлөгдөхийг ажиглана.",
      "«Эвристик» дарж хос солилтыг локал минимум хүртэл давтана.", "«Оновчтойг харуулах» — 720 сэлгэмэлийн шийдтэй харьцуулж эвристикийн зөрүүг уншина.",
      "«Буцаах»-аар өмнөх байршилд очиж өөр замаар туршина; «Шинэ урсгал»-аар дахин эхэлнэ."],
    params: [{ k: "a", n: "Солих хэсэг А", opts: LY.NM.map((n, i) => [String(i), `${i + 1}. ${n}`]), v: "1" },
      { k: "b", n: "Солих хэсэг Б", opts: LY.NM.map((n, i) => [String(i), `${i + 1}. ${n}`]), v: "2" }],
    actions: [{ k: "swap", n: "Солих", icon: "check", pri: true }, { k: "auto", n: "Эвристик", icon: "zap" }, { k: "best", n: "Оновчтойг харуулах", icon: "eye" },
      { k: "undo", n: "Буцаах", icon: "back" }, { k: "new", n: "Шинэ урсгал", icon: "shuffle" }],
    chart: { x: "Оролдлого", y: "Оноо, тэрэг·м/өдөр", type: "both", series: [{ n: "Миний байршил", c: "#2563eb" }] },
    cols: ["№", "Үйлдэл", "Байр (хэсэг 1–6)", "Оноо", "Оновчтойгоос, %", "Тэрэг"],
    view: B.stage(16, 7, { h: 3.2 }),
    reset() { regen(seed0()); cur = null; draw(true); },
    onParam() { X.step(1); },
    onAction(k) {
      if (k === "swap") { const a = clamp(Math.round(fin(+X.p.a)), 0, 5), b = clamp(Math.round(fin(+X.p.b)), 0, 5);
        if (a === b) { X.note("Өөр хоёр хэсэг сонгоно уу"); return; }
        const p = perm().slice(), t = p[a]; p[a] = p[b]; p[b] = t; push(p, `${a + 1}↔${b + 1}`); X.step(1); draw(false);
        X.note(`${LY.NM[a]} ↔ ${LY.NM[b]}: оноо ${nfi(lyS(G.F, p))}`);
      } else if (k === "auto") { const pa = lySteep(G.F, perm()); if (!pa.length) { X.note("Хос солилтоор сайжрахгүй — локал минимум"); X.step(2); return; }
        pa.forEach((p) => push(p, "эвристик")); X.step(2); draw(false); X.note(`Эвристик: ${pa.length} солилт, оноо ${nfi(lyS(G.F, perm()))}`);
      } else if (k === "best") { if (tries < 1) { X.note("Эхлээд дор хаяж нэг солилт хийнэ үү"); return; }
        shown = 1; if (lyS(G.F, perm()) > G.os + 1e-9) push(G.opt, "оновчтой"); X.step(3); draw(false); X.note(`Оновчтой оноо ${nfi(G.os)} (720 сэлгэмэл)`);
      } else if (k === "undo") { if (hist.length < 2) { X.note("Буцаах оролдлого алга"); return; } hist.pop(); X.step(4); draw(false); }
      else if (k === "new") { regen(seed0()); X.step(4); draw(true); }
    },
    tick(dt) {
      if (!cur) return; ph = (ph + dt * 0.22) % 2; const E = lyStat(G.F, perm()), [a, b] = E.top, A = cur[a], Bq = cur[b], u = ph < 1 ? ph : 2 - ph;
      const L1 = Math.abs(Bq[0] - A[0]), L2 = Math.abs(Bq[1] - A[1]), L = L1 + L2 || 1, s = u * L, oz = 1.0;
      let x, z, dx, dz; if (s <= L1) { x = A[0] + Math.sign(Bq[0] - A[0]) * s; z = A[1] + oz; dx = Bq[0] - A[0]; dz = 0; }
      else { x = Bq[0]; z = A[1] + Math.sign(Bq[1] - A[1]) * (s - L1) + oz; dx = 0; dz = Bq[1] - A[1]; }
      if (ph >= 1) { dx = -dx; dz = -dz; } cart.g.position.set(x, Y0, z); if (dx || dz) cart.g.rotation.y = Math.atan2(-dz, dx);
    },
    read() {
      const E = calc(), [a, b, v] = E.S.top;
      return [["Ачаалал–зайн оноо", nfi(E.S.s), "тэрэг·м/өдөр"], ["Оновчтойгоос", "+" + nf(E.gap * 100, 1), "%"], ["Шаардлагатай тэрэг", nfi(E.S.carts), "ширхэг"],
        ["Хамгийн ачаалалтай зам", `${LY.NM[a]} – ${LY.NM[b]}`], ["Тэр замын ачаалал", nfi(v), "тэрэг·м/өдөр"],
        ["Хос солилтоор", E.b.d < -1e-9 ? `−${nfi(-E.b.d)} (${E.b.i + 1}↔${E.b.j + 1})` : "сайжрахгүй — локал минимум"], ["Оролдлого", nfi(tries)],
        ["Оновчтой оноо", shown ? nfi(G.os) : "«Оновчтойг харуулах»"]];
    },
    busy: () => false,
    snap: () => ({ seed, perm: perm().slice(), hist: hist.map((p) => p.slice()), shown, n: tries }),
    load(s) {
      const q = keep({ seed: 0, perm: [], hist: [], shown: 0, n: 0 }, s), sd = Math.floor(fin(+q.seed));
      if (!(sd >= 1 && sd <= 4294967295)) return;
      if (sd !== seed) { seed = sd; G = lyGen(seed); }
      const h = (Array.isArray(q.hist) ? q.hist : []).filter((p) => isPerm(p, 6)).slice(-30).map((p) => p.slice());
      if (!h.length) h.push(G.p0.slice()); if (isPerm(q.perm, 6) && q.perm.join() !== h[h.length - 1].join()) h.push(q.perm.slice()); if (h.length > 30) h.splice(1, h.length - 30);
      hist = h; shown = q.shown ? 1 : 0; tries = clamp(Math.round(fin(+q.n)), 0, 9999); K.settle(); draw(true);
    },
  };
};
M.layout.model = { LY, dist: lyD, score: lyS, flow: lyFlow, perms: lyPerms, best: lyBest, steep: lySteep, gen: lyGen, stat: lyStat };

/* ======================= sched — захиалгын хуваарь [О] =======================
   10 захиалга × 5 машин (job shop): захиалга бүр 3–5 үйлдэл (машин давтагдахгүй), 2–8 цаг; саад машин (seed) 5–9 цаг, захиалгын ~85 %-д орно.
   Ирэх r_j = 0…10 ц, дуусгах хугацаа d_j = r_j + ажил·tri(1.3, 1.9, 2.8). Илүү цаг — хүчин чадал +25 % (хугацаа /1.25).
   Хуваарь — non-delay диспетчер: хамгийн эрт эхлэх боломжтой үйлдлийн машинд (t*) дараалалд байгаагаас дүрмээр сонгоно; тэнцвэл захиалгын индексээр.
   FIFO — дараалалд орсон цаг; SPT — үйлдлийн хугацаа; EDD — d_j; CR = (d_j − t)/үлдсэн ажил; SLACK = d_j − t − үлдсэн ажил (бага нь түрүүлнэ). */
const SQ = { NJ: 10, RU: [["fifo", "FIFO — ирсэн дарааллаар"], ["spt", "SPT — богино үйлдэл түрүүнд"], ["edd", "EDD — эрт хугацаатай түрүүнд"],
  ["cr", "Эгзэгтэй харьцаа (d − t)/үлдсэн ажил"], ["slack", "SLACK — d − t − үлдсэн ажил"]], SN: ["FIFO", "SPT", "EDD", "CR", "SLACK"],
  JC: ["#2563eb", "#f97316", "#16a34a", "#e11d48", "#7c3aed", "#0891b2", "#ca8a04", "#db2777", "#65a30d", "#475569"], OT: 1.25 };
function sqJobs(seed) {
  const R = rx(seed).fork("jobs"), bn = R.int(0, 4);
  const J = Array.from({ length: SQ.NJ }, () => { const n = R.int(3, 5), route = R.shuffle([0, 1, 2, 3, 4]).slice(0, n);
    if (!route.includes(bn) && R() < 0.85) route[R.int(0, n - 1)] = bn;
    const ops = route.map((m) => [m, m === bn ? R.int(5, 9) : R.int(2, 8)]), w = sum(ops.map((o) => o[1])), r = R.int(0, 10);
    return { r, d: r + Math.round(w * R.tri(1.3, 1.9, 2.8)), ops, w }; });
  return { bn, J };
}
function sqRun(Q, rule, two, ot) {
  const J = Q.J, sp = ot ? 1 / SQ.OT : 1, U = [0, 1, 2, 3, 4].map((m) => (m === two ? [0, 0] : [0])), nx = J.map(() => 0), rd = J.map((j) => j.r), rem = J.map((j) => j.w * sp);
  const C = J.map(() => 0), ops = []; let left = sum(J.map((j) => j.ops.length));
  const pr = (k, t) => { const j = J[k]; if (rule === "spt") return j.ops[nx[k]][1]; if (rule === "edd") return j.d; if (rule === "cr") return (j.d - t) / Math.max(1e-6, rem[k]);
    if (rule === "slack") return j.d - t - rem[k]; return rd[k]; };
  while (left > 0) {
    let ts = Infinity, mm = 0;
    J.forEach((j, k) => { if (nx[k] >= j.ops.length) return; const m = j.ops[nx[k]][0], s = Math.max(rd[k], Math.min(...U[m])); if (s < ts - 1e-9 || (Math.abs(s - ts) <= 1e-9 && m < mm)) { ts = s; mm = m; } });
    let bk = -1, bp = Infinity;
    J.forEach((j, k) => { if (nx[k] >= j.ops.length || j.ops[nx[k]][0] !== mm || rd[k] > ts + 1e-9) return; const v = pr(k, ts); if (v < bp - 1e-9) { bp = v; bk = k; } });
    const u = U[mm].indexOf(Math.min(...U[mm])), p = J[bk].ops[nx[bk]][1] * sp, e = ts + p;
    ops.push({ j: bk, m: mm, u, s: ts, e, q: ts - rd[bk], o: nx[bk] }); U[mm][u] = e; rd[bk] = e; rem[bk] -= p; nx[bk]++; left--; if (nx[bk] === J[bk].ops.length) C[bk] = e;
  }
  const mk = Math.max(...C), F = C.map((c, k) => c - J[k].r), T = C.map((c, k) => Math.max(0, c - J[k].d)), nu = two >= 0 ? 6 : 5, wq = [0, 0, 0, 0, 0], L = [0, 0, 0, 0, 0];
  ops.forEach((o) => { wq[o.m] += o.q; L[o.m] += o.e - o.s; });
  return { ops, C, mk, flow: mean(F), tard: mean(T), tmax: Math.max(...T), late: T.filter((v) => v > 1e-9).length, util: sum(L) / (mk * nu), wip: sum(F) / mk, wq, L, nu, T, two, ot };
}

M.sched = (X, K, B) => {
  let seed = 1, Q = null, ALL = null, S = null, t = 0, run = false, key = "", gt = 0;
  const MX = (m) => -5.6 + 2.8 * m, MZ = 0.1, Z2 = -1.25, RI = (r) => Math.max(0, SQ.RU.findIndex((q) => q[0] === r));
  // 3D: 5 машин (+ саад машины 2-р нэгж ард), ирэх/дууссан бүс, захиалгын өнгөт хайрцаг (дугаартай), ард нь Гантын самбар
  K.put(K.plate(16, 7.2, "#d5dce6"));
  K.put(B.zone(1.4, 4.4, "#bfdbfe", "Ирэх"), -7.2, Y0 + 0.01, 0.9); K.put(B.zone(1.4, 4.4, "#bbf7d0", "Дууссан"), 7.2, Y0 + 0.01, 0.9);
  const mc = [0, 1, 2, 3, 4].map((m) => { const q = B.machine({ c: "#64748b", w: 1.5 }); K.put(q, MX(m), Y0, MZ);
    K.put(K.text(`М${m + 1}`, { h: 0.34, size: 56, color: "#0f172a", bg: "#ffffff" }), MX(m), Y0 + 1.95, MZ); return q; });
  const m2 = B.machine({ c: "#94a3b8", w: 1.5 }); K.put(m2, 0, Y0, Z2); m2.g.visible = false;
  const box = K.inst(K.boxGeo(), SQ.NJ, { r: 0.6 }), lab = SQ.JC.map((c, j) => { box.color(j, c); const m = K.text(String(j + 1), { h: 0.24, size: 48, color: "#ffffff" });
    m.rotation.x = -Math.PI / 2; K.put(m, 0, -5, 0); return m; });
  const cur = SQ.JC.map(() => [0, 0, 0]), tgt = SQ.JC.map(() => [0, 0, 0]);
  const brd = K.board({ w: 11.6, h: 3.1, at: [0, 0, -3.15], y: 1.6, px: 1300, title: "Гантын диаграмм", draw: (c, W, H) => gantt(c, W, H) });
  function calc() {
    const two = Math.round(fin(+X.p.two, -1)), ot = !!X.p.ot, k2 = `${seed}|${two}|${ot}`;
    if (k2 !== key) { key = k2; ALL = SQ.RU.map(([r]) => sqRun(Q, r, two, ot)); }
    S = ALL[RI(X.p.rule)]; t = clamp(t, 0, S.mk);
  }
  const units = () => { const u = []; for (let m = 0; m < 5; m++) { u.push([m, 0]); if (m === S.two) u.push([m, 1]); } return u; };
  function gantt(c, W, H) {
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); if (!S) return;
    const U = units(), x0 = 110, x1 = W - 24, y0 = 62, yb = H - 92, rh = (yb - y0) / U.length, T1 = Math.max(S.mk, ...Q.J.map((j) => j.d)) * 1.02, sx = (v) => x0 + (x1 - x0) * v / T1;
    tx(c, `Гант: ${SQ.SN[RI(X.p.rule)]}${S.ot ? " · илүү цаг" : ""}`, 20, 32, { s: 28, w: 800, c: "#1e3a8a", max: W * 0.55 });
    tx(c, `t = ${nf(t, 1)} ц / ${nf(S.mk, 1)} ц`, W - 20, 32, { s: 24, w: 700, c: "#334155", a: "right" });
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 1;
    for (let v = 0; v <= T1; v += 10) { c.beginPath(); c.moveTo(sx(v), y0); c.lineTo(sx(v), yb + 30); c.stroke(); tx(c, String(v), sx(v), yb + 50, { s: 21, c: "#64748b", a: "center" }); }
    U.forEach(([m, u], r) => tx(c, `М${m + 1}${S.two === m ? (u ? "б" : "а") : ""}`, 20, y0 + rh * (r + 0.5), { s: 27, w: 700, c: m === Q.bn ? "#b91c1c" : "#334155" }));
    for (const o of S.ops) { const r = U.findIndex((q) => q[0] === o.m && q[1] === o.u), a = sx(o.s), b = sx(o.e);
      c.globalAlpha = o.s > t + 1e-9 ? 0.28 : 1; c.fillStyle = SQ.JC[o.j]; c.fillRect(a, y0 + rh * r + 4, Math.max(2, b - a - 1), rh - 8);
      if (b - a > 22) tx(c, String(o.j + 1), (a + b) / 2, y0 + rh * (r + 0.5), { s: Math.min(24, rh * 0.55), w: 800, c: "#ffffff", a: "center" }); }
    c.globalAlpha = 1;
    Q.J.forEach((j, k) => { const x = sx(j.d), late = S.T[k] > 1e-9; c.fillStyle = SQ.JC[k]; c.beginPath(); c.moveTo(x, yb + 6); c.lineTo(x - 7, yb + 20); c.lineTo(x + 7, yb + 20); c.fill();
      if (late) { c.strokeStyle = "#dc2626"; c.lineWidth = 2; c.stroke(); } });
    tx(c, "гурвалжин — хугацаа d", 20, yb + 16, { s: 17, c: "#64748b" });
    c.strokeStyle = "#f97316"; c.lineWidth = 3; c.beginPath(); c.moveTo(sx(t), y0 - 4); c.lineTo(sx(t), yb + 24); c.stroke();
    tx(c, "сургалтын зохиомол өгөгдөл", W - 16, H - 12, { s: 17, w: 600, c: "#94a3b8", a: "right" });
  }
  // t агшин дахь захиалгын байрлал: ирээгүй — зүүн бүс, боловсруулж буй — машин дээр, хүлээж буй — машины өмнө, дууссан — баруун бүс
  function where() {
    const wait = [[], [], [], [], []], pend = [], done = [];
    Q.J.forEach((j, k) => { const on = S.ops.find((o) => o.j === k && o.s <= t + 1e-9 && t < o.e - 1e-9);
      if (on) { tgt[k] = [MX(on.m), Y0 + 1.22, on.u ? Z2 : MZ]; return; }
      if (t < j.r - 1e-9) { pend.push(k); return; } const n = S.ops.filter((o) => o.j === k && o.e <= t + 1e-9).length;
      if (n >= j.ops.length) { done.push([S.C[k], k]); return; } wait[j.ops[n][0]].push(k); });
    pend.forEach((k, i) => { tgt[k] = [-7.2 + (i % 2 ? 0.28 : -0.28), Y0 + 0.02, -0.6 + 0.5 * Math.floor(i / 2)]; });
    done.sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach(([, k], i) => { tgt[k] = [7.2 + (i % 2 ? 0.28 : -0.28), Y0 + 0.02, -0.6 + 0.5 * Math.floor(i / 2)]; });
    wait.forEach((ks, m) => ks.forEach((k, i) => { tgt[k] = [MX(m) + (i % 2 ? 0.3 : -0.3), Y0 + 0.02, MZ + 0.95 + 0.5 * Math.floor(i / 2)]; }));
    for (let m = 0; m < 5; m++) { const b2 = S.ops.some((o) => o.m === m && o.s <= t + 1e-9 && t < o.e - 1e-9); mc[m].led(b2 ? "ok" : wait[m].length ? "warn" : "off"); }
    m2.g.position.x = S.two >= 0 ? MX(S.two) : 0; m2.g.visible = S.two >= 0; m2.led(S.ops.some((o) => o.u && o.s <= t + 1e-9 && t < o.e - 1e-9) ? "ok" : "off");
  }
  function show(f) { for (let k = 0; k < SQ.NJ; k++) { const p = cur[k], q = tgt[k]; for (let i = 0; i < 3; i++) p[i] += (q[i] - p[i]) * f;
    box.set(k, p[0], p[1], p[2], 0.42, 0.36, 0.42); lab[k].position.set(p[0], p[1] + 0.37, p[2]); } }
  function bars() {
    X.chartCfg({ x: "Дүрэм", y: "Дундаж хоцрогдол, ц", type: "line", series: [], xr: null, yr: null, lines: [] });
    const i0 = RI(X.p.rule); X.bars(ALL.map((s, i) => [SQ.SN[i], +s.tard.toFixed(2), i === i0 ? "#2563eb" : "#94a3b8"]));
  }
  function verdict() {
    if (t < S.mk - 1e-9) return null;
    const i0 = RI(X.p.rule), bt = ALL.reduce((b, s, i) => (s.tard < ALL[b].tard - 1e-9 ? i : b), 0), bf = ALL.reduce((b, s, i) => (s.flow < ALL[b].flow - 1e-9 ? i : b), 0);
    const wt = sum(S.wq), mb = S.wq.reduce((b, v, m) => (v > S.wq[b] ? m : b), 0), nm = (m) => `М${m + 1}`;
    const why = wt > 0 ? `захиалгын нийт хүлээлтийн ${pct(S.wq[mb] / wt, 0)} нь ${nm(mb)}-ийн өмнө (ачаалал ${nf(S.L[mb], 1)} ц${S.two === mb ? ", 2 нэгжид" : ""}) — `
      + `хоцрогдлыг тэр дарааллыг ямар дүрмээр эрэмбэлэх нь шийднэ; ${SQ.SN[bt]} энд хамгийн бага дундаж хоцрогдол (${nf(ALL[bt].tard, 1)} ц) өгөв.`
      : "хүлээлт бараг үүсээгүй — машины хүчин чадал захиалгын ачааллаас их тул дүрэм ялгаа гаргахгүй.";
    return `<b>${SQ.SN[i0]}:</b> нийт ${nf(S.mk, 1)} ц, дундаж урсгал ${nf(S.flow, 1)} ц, хоцрогдол дундаж ${nf(S.tard, 1)} ц (хамгийн их ${nf(S.tmax, 1)} ц), ${S.late}/10 хоцорсон.<br>`
      + `Дундаж хоцрогдлоор хамгийн сайн — ${SQ.SN[bt]} (${nf(ALL[bt].tard, 1)} ц), урсгалаар — ${SQ.SN[bf]} (${nf(ALL[bf].flow, 1)} ц); ашиглалт ${pct(S.util)}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw(now) { calc(); where(); show(now ? 1 : 0); bars(); brd.dirty(); X.result(verdict()); }
  function regen(s) { seed = s; Q = sqJobs(seed); key = ""; t = 0; run = false; }
  return {
    title: "Захиалгын хуваарь ба Гантын диаграмм",
    goal: "Таван машинтай цехэд арван захиалгыг <b>эрэмбэлэх дүрмээр</b> хуваарилж, нийт хугацаа, урсгалын хугацаа, хоцрогдлыг харьцуулна. Саад машинд 2-р нэгж нэмэх, илүү цагийн үр дүнг туршина.",
    kit: ["5 машин (+ саад машины 2-р нэгж)", "Захиалгын өнгөт хайрцаг (дугаартай)", "Гантын самбар, дуусгах хугацааны тэмдэг", "Дүрмүүдийн хоцрогдлын багана"],
    theory: "<p><b>Non-delay диспетчер:</b> машин чөлөөлөгдөх бүрд түүний дараалалд байгаа үйлдлүүдээс дүрмээр нэгийг сонгоно (тэнцвэл захиалгын индексээр).</p>"
      + "<p><b>Дүрэм:</b> FIFO — дараалалд эрт орсон; SPT — богино үйлдэл; EDD — эрт дуусгах хугацаа d; CR = (d − t)/үлдсэн ажил; SLACK = d − t − үлдсэн ажил.</p>"
      + "<p><b>Үзүүлэлт:</b> урсгал F<sub>j</sub> = C<sub>j</sub> − r<sub>j</sub>; хоцрогдол T<sub>j</sub> = max(0, C<sub>j</sub> − d<sub>j</sub>); "
      + "дундаж дуусаагүй ажил L = ΣF<sub>j</sub>/C<sub>max</sub> (Литтлийн хууль); ашиглалт = Σ боловсруулалт / (C<sub>max</sub>·нэгжийн тоо).</p>"
      + "<p>SPT дундаж урсгалыг богиносгодог ч урт ажлыг хойш тавьдаг; EDD, SLACK хамгийн их хоцрогдлыг бууруулахад чиглэнэ. Саад машины хүчин чадал бүх дүрмийн хязгаар.</p>",
    steps: ["Дүрэм сонгож Гантын самбарыг уншина.", "«Хуваарийг тоглуулах» — захиалгууд машинуудаар дамжихыг ажиглана.",
      "«Хувилбарыг хүснэгтэд» дарж дүрмүүдийг хүснэгтэд харьцуулна.", "Саад машинд (улаан нэртэй) 2-р нэгж эсвэл илүү цаг нэмж хоцрогдол хэрхэн буурахыг харна.",
      "«Шинэ захиалгууд»-аар өөр өгөгдөл дээр дүгнэлтээ шалгана."],
    params: [{ k: "rule", n: "Эрэмбэлэх дүрэм", opts: SQ.RU, v: "fifo" },
      { k: "two", n: "2-р нэгж нэмэх машин", opts: [["-1", "үгүй"], ...[0, 1, 2, 3, 4].map((m) => [String(m), `М${m + 1}`])], v: "-1" },
      { k: "ot", n: "Илүү цаг (+25 % хүчин чадал)", bool: true, v: false }],
    actions: [{ k: "run", n: "Хуваарийг тоглуулах", icon: "play", pri: true }, { k: "add", n: "Хувилбарыг хүснэгтэд", icon: "plus" }, { k: "new", n: "Шинэ захиалгууд", icon: "shuffle" }],
    chart: { x: "Дүрэм", y: "Дундаж хоцрогдол, ц", type: "line", series: [] },
    cols: ["Дүрэм", "2-р нэгж", "Илүү цаг", "Нийт хугацаа, ц", "Урсгал, ц", "Хоцрогдол дундаж, ц", "Хамгийн их, ц", "Хоцорсон", "Ашиглалт, %"],
    view: B.stage(16, 7.4, { h: 5, target: [0, 1.8, 0] }),
    reset() { regen(seed0()); draw(true); },
    onParam(k) { draw(false); X.step(k === "rule" ? 0 : 3); },
    onAction(k) {
      if (k === "run") { calc(); if (run) { run = false; return; } if (t >= S.mk - 1e-9) t = 0; run = true; X.step(1); }
      else if (k === "add") { calc(); X.row([SQ.SN[RI(X.p.rule)], S.two >= 0 ? `М${S.two + 1}` : "—", S.ot ? "тийм" : "үгүй", +S.mk.toFixed(1), +S.flow.toFixed(1), +S.tard.toFixed(2),
        +S.tmax.toFixed(1), S.late, +(S.util * 100).toFixed(1)]); X.step(2); }
      else if (k === "new") { regen(seed0()); X.clearRows(); draw(true); X.step(4); }
    },
    tick(dt) {
      if (!S) return;
      if (run) { t += dt * S.mk / 16; if (t >= S.mk) { t = S.mk; run = false; X.result(verdict()); X.note(`Хуваарь дууслаа: ${nf(S.mk, 1)} ц, ${S.late} захиалга хоцорсон`); } where(); }
      show(1 - Math.exp(-dt * 8)); if ((gt += dt) > 0.1) { gt = 0; if (run) brd.dirty(); }
    },
    read() {
      calc();
      return [["Дүрэм", SQ.SN[RI(X.p.rule)]], ["Нийт дуусах хугацаа", nf(S.mk, 1), "ц"], ["Дундаж урсгалын хугацаа", nf(S.flow, 1), "ц"],
        ["Хоцрогдол дундаж / их", `${nf(S.tard, 1)} / ${nf(S.tmax, 1)}`, "ц"], ["Хоцорсон захиалга", `${S.late} / ${SQ.NJ}`], ["Машины ашиглалт", pct(S.util)],
        ["Дундаж дуусаагүй ажил", nf(S.wip, 2), "захиалга"], ["Цаг", `${nf(t, 1)} / ${nf(S.mk, 1)}`, "ц"]];
    },
    busy: () => run,
    snap: () => ({ seed, t: +t.toFixed(3), run: run ? 1 : 0 }),
    load(s) {
      const q = keep({ seed: 0, t: 0, run: 0 }, s), sd = Math.floor(fin(+q.seed)); if (!(sd >= 1 && sd <= 4294967295)) return;
      if (sd !== seed) regen(sd); calc(); t = clamp(fin(+q.t), 0, S.mk); run = !!q.run && t < S.mk; K.settle(); draw(true);
    },
  };
};
M.sched.model = { SQ, jobs: sqJobs, run: sqRun };

/* ======================= plan — нэгдсэн төлөвлөлт [О] =======================
   12 сар. Эрэлт D_t (seed): суурь ≈ 6 400 нэгж/сар·(1 + A·sin(2π(t − φ)/12))·(1 + 0.05ε), A = 0.28…0.45. Эхэнд 40 ажилчин, 160 нэгж/хүн/сар, нөөц 500.
   I_t = I_{t−1} + P_t − D_t (сөрөг = хоцрогдол). Уян хүчин чадал (холимог, гар): дутуу = D_t + аюулгүйн нөөц − I_{t−1} − 160·W_t →
   эхлээд илүү цаг (≤ дээд хувь·160·W_t), дараа нь туслан гүйцэтгэгч (≤ дээд хэмжээ). Зардал: цалин 1.6 сая/хүн/сар, авах 0.8, чөлөөлөх 1.2 сая/хүн,
   илүү цаг ×1.5 ба туслан +30 % (нэгжийн хөдөлмөрийн өртөг 10 мянга ₮), хадгалах 2 мянга, хоцрогдол 8 мянга ₮/нэгж/сар.
   Жишиг = min(дагах, жигд (нийт эрэлтийг хангах W), тогтмол бага W + уян, шунахай сайжруулалт (сар ба «сараас хойш бүгд» ±1, 2, 5 хүн)). */
const AP = { N: 12, W0: 40, U: 160, I0: 500, WAGE: 1.6e6, HIRE: 0.8e6, FIRE: 1.2e6, UC: 1e4, OT: 1.5, SUB: 1.3, HOLD: 2000, BACK: 8000,
  MODE: [["chase", "Эрэлтийг дагах"], ["level", "Жигд түвшин"], ["mixed", "Холимог (жигд + уян)"], ["man", "Гар төлөвлөгөө"]],
  CN: [["wage", "Цалин"], ["hf", "Авах, чөлөөлөх"], ["ot", "Илүү цаг"], ["sub", "Туслан гүйцэтгэгч"], ["hold", "Хадгалах"], ["back", "Хоцрогдол"]] };
function apDem(seed) {
  const R = rx(seed).fork("dem"), base = 6400 * (0.95 + 0.15 * R()), A = 0.28 + 0.17 * R(), ph = R.int(0, 11);
  return Array.from({ length: AP.N }, (_, t) => Math.max(1000, Math.round(base * (1 + A * Math.sin(2 * Math.PI * (t - ph) / 12)) * (1 + 0.05 * R.g()) / 10) * 10));
}
const apP = (p) => ({ mode: AP.MODE.some((m) => m[0] === p.mode) ? p.mode : "mixed", W: clamp(Math.round(fin(+p.W, 40)), 20, 70), ot: clamp(fin(+p.ot, 10), 0, 25) / 100,
  sub: clamp(Math.round(fin(+p.sub, 600)), 0, 2000), ss: clamp(Math.round(fin(+p.ss, 300)), 0, 1500) });
function apEval(D, W, P, flex) {
  let I = AP.I0, wp = AP.W0; const o = { W: [], P: [], I: [], ot: [], sub: [], hire: 0, fire: 0, c: { wage: 0, hf: 0, ot: 0, sub: 0, hold: 0, back: 0 } };
  for (let t = 0; t < AP.N; t++) {
    const w = W[t], reg = w * AP.U, need = D[t] + P.ss - I - reg, ot = flex ? clamp(need, 0, Math.floor(P.ot * reg)) : 0, sb = flex ? clamp(need - ot, 0, P.sub) : 0;
    const pr = reg + ot + sb, h = Math.max(0, w - wp), f = Math.max(0, wp - w); I += pr - D[t]; wp = w;
    o.c.wage += w * AP.WAGE; o.c.hf += h * AP.HIRE + f * AP.FIRE; o.c.ot += ot * AP.UC * AP.OT; o.c.sub += sb * AP.UC * AP.SUB;
    o.c.hold += Math.max(0, I) * AP.HOLD; o.c.back += Math.max(0, -I) * AP.BACK; o.hire += h; o.fire += f; o.W.push(w); o.P.push(pr); o.I.push(I); o.ot.push(ot); o.sub.push(sb);
  }
  o.cost = AP.CN.reduce((s, [k]) => s + o.c[k], 0); return o;
}
function apChase(D, P) { const W = []; let I = AP.I0; for (let t = 0; t < AP.N; t++) { const w = clamp(Math.ceil((D[t] + P.ss - I) / AP.U), 0, 120); W.push(w); I += w * AP.U - D[t]; } return W; }
const apLevel = (D, P) => clamp(Math.ceil((sum(D) + P.ss - AP.I0) / (AP.N * AP.U)), 0, 120);
const apPlan = (D, P, w) => (P.mode === "chase" ? { W: apChase(D, P), flex: false } : P.mode === "level" ? { W: new Array(AP.N).fill(P.W), flex: false }
  : P.mode === "mixed" ? { W: new Array(AP.N).fill(P.W), flex: true } : { W: w.slice(), flex: true });
function apGreedy(D, P, W0) {
  let W = W0.slice(), best = apEval(D, W, P, true).cost;
  for (let it = 0; it < 80; it++) {
    let bc = best, bW = null;
    for (let t = 0; t < AP.N; t++) for (const d of [-5, -2, -1, 1, 2, 5]) {
      const a = W.slice(); a[t] = clamp(a[t] + d, 0, 120); const c = apEval(D, a, P, true).cost; if (c < bc - 1) { bc = c; bW = a; }
      const b = W.slice(); for (let k = t; k < AP.N; k++) b[k] = clamp(b[k] + d, 0, 120); const c2 = apEval(D, b, P, true).cost; if (c2 < bc - 1) { bc = c2; bW = b; }
    }
    if (!bW) break; W = bW; best = bc;
  }
  return W;
}
function apBench(D, P) {
  const pure = [["Эрэлтийг дагах", apEval(D, apChase(D, P), P, false)], ["Жигд түвшин", apEval(D, new Array(AP.N).fill(apLevel(D, P)), P, false)],
    ["Тогтмол + уян", apEval(D, new Array(AP.N).fill(Math.floor(Math.min(...D) / AP.U)), P, true)]];
  const st0 = pure.reduce((b, q) => (q[1].cost < b[1].cost ? q : b))[1].W; pure.push(["Шунахай сайжруулалт", apEval(D, apGreedy(D, P, st0), P, true)]);
  return { pure, best: pure.reduce((b, q) => (q[1].cost < b[1].cost - 1e-6 ? q : b)) };
}

M.plan = (X, K, B) => {
  let seed = 1, D = [], w = [], shown = 0, tries = 0, BN = null, bkey = "", E = null, PL = null;
  const XT = (t) => -7.15 + 1.3 * t, HS = 0.034, NP = 24, PZ = (i) => 0.45 + 0.46 * (Math.floor(i / 2) % 3);
  // 3D: 12 сарын тавцан — ажилчдын багана (цэнхэр; дээр нь илүү цаг — улбар шар, туслан — ягаан), эрэлтийн хар зураас, палетын овоо (1 палет = 300 нэгж), хоцрогдол — улаан
  K.put(K.plate(16, 7.2, "#d5dce6"));
  const tile = K.inst(K.boxGeo(), AP.N, { r: 0.8 }), col = K.inst(K.boxGeo(), AP.N * 3, { r: 0.6 }), dm = K.inst(K.boxGeo(), AP.N, { r: 0.4 }), pal = K.inst(K.boxGeo(), AP.N * NP, { r: 0.7 });
  const bk = K.inst(K.boxGeo(), AP.N, { r: 0.6 });
  for (let t = 0; t < AP.N; t++) { tile.set(t, XT(t), Y0, 0.4, 1.22, 0.02, 5.6); tile.color(t, t % 2 ? "#e2e8f0" : "#cbd5e1"); dm.color(t, "#0f172a"); bk.color(t, "#dc2626");
    [0, 1, 2].forEach((k) => col.color(t * 3 + k, ["#2563eb", "#f97316", "#a855f7"][k])); for (let i = 0; i < NP; i++) pal.color(t * NP + i, i % 2 ? "#c58b4b" : "#d6a461");
    K.put(flat(K.text(`${t + 1}`, { h: 0.34, size: 56, color: "#0f172a" }), 0, 0, 0), XT(t), Y0 + 0.04, 2.75); }
  K.put(flat(K.text("цэнхэр — ажилчид · улбар шар — илүү цаг · ягаан — туслан · хар — эрэлт · палет = 300 нэгж · улаан — хоцрогдол · сургалтын зохиомол өгөгдөл",
    { w: 12.5, size: 44, color: "#334155" }), 0, 0, 0), 0, Y0 + 0.04, 3.3);
  function calc() {
    const P = apP(X.p), k2 = JSON.stringify([seed, P.ot, P.sub, P.ss]); if (k2 !== bkey) { bkey = k2; BN = apBench(D, P); }
    PL = apPlan(D, P, w); E = apEval(D, PL.W, P, PL.flex); return P;
  }
  function scene() {
    for (let t = 0; t < AP.N; t++) {
      const reg = E.W[t] * HS, o = E.ot[t] / AP.U * HS, s = E.sub[t] / AP.U * HS, x = XT(t), z = -1.3;
      if (reg > 0) col.set(t * 3, x, Y0 + 0.02, z, 0.62, reg, 0.62); else col.hide(t * 3);
      if (o > 0.002) col.set(t * 3 + 1, x, Y0 + 0.02 + reg, z, 0.62, o, 0.62); else col.hide(t * 3 + 1);
      if (s > 0.002) col.set(t * 3 + 2, x, Y0 + 0.02 + reg + o, z, 0.62, s, 0.62); else col.hide(t * 3 + 2);
      dm.set(t, x, Y0 + 0.02 + D[t] / AP.U * HS, z, 0.8, 0.05, 0.8);
      const n = E.I[t] > 0 ? Math.min(NP, Math.round(E.I[t] / 300)) : 0;
      for (let i = 0; i < NP; i++) { if (i < n) pal.set(t * NP + i, x + (i % 2 ? 0.27 : -0.27), Y0 + 0.02 + 0.24 * Math.floor(i / 6), PZ(i), 0.48, 0.22, 0.4); else pal.hide(t * NP + i); }
      if (E.I[t] < 0) bk.set(t, x, Y0 + 0.02, 0.9, 0.9, Math.min(2.4, -E.I[t] / 300 * 0.22), 0.9); else bk.hide(t);
    }
  }
  const MN = () => AP.MODE.find((m) => m[0] === apP(X.p).mode)[1];
  function chart() {
    const ser = [{ n: "Эрэлт", c: "#0f172a" }, { n: "Үйлдвэрлэл", c: "#2563eb" }, { n: "Нөөц (сөрөг = хоцрогдол)", c: "#16a34a" }];
    if (shown) ser.push({ n: `Жишиг: ${BN.best[0]}`, c: "#94a3b8" });
    X.chartCfg({ x: "Сар", y: "Нэгж", type: "both", series: ser, xr: [1, AP.N], lines: [{ y: apP(X.p).ss, n: "Аюулгүйн нөөц", c: "#f59e0b" }] });
    X.plotSet(0, D.map((v, t) => [t + 1, v])); X.plotSet(1, E.P.map((v, t) => [t + 1, v])); X.plotSet(2, E.I.map((v, t) => [t + 1, v]));
    if (shown) X.plotSet(3, BN.best[1].P.map((v, t) => [t + 1, v]));
  }
  function ui() {
    const th = "padding:1px 4px;text-align:right;border-bottom:1px solid #cbd5e1", td = "padding:1px 4px;text-align:right";
    let h = `<table style="border-collapse:collapse;font-size:12px;width:100%"><caption style="text-align:left;font-weight:800">Сарын төлөвлөгөө (${esc(MN())})</caption>`
      + `<tr>${["Сар", "Эрэлт", "Ажилчин", "Илүү цаг", "Туслан", "Нөөц"].map((s) => `<th style="${th}">${s}</th>`).join("")}</tr>`;
    for (let t = 0; t < AP.N; t++) h += `<tr><td style="${td}">${t + 1}</td><td style="${td}">${nfi(D[t])}</td><td style="${td}">${E.W[t]}</td><td style="${td}">${nfi(E.ot[t])}</td>`
      + `<td style="${td}">${nfi(E.sub[t])}</td><td style="${td}${E.I[t] < 0 ? ";color:#dc2626;font-weight:800" : ""}">${nfi(E.I[t])}</td></tr>`;
    h += "</table>";
    if (shown) h += tb("Жишиг стратегиуд (нийт зардал)", BN.pure.map(([n, q]) => tr(n, money(q.cost), q === BN.best[1])));
    K.ui(h + NOTE);
  }
  function verdict() {
    const bc = BN.best[1], gap = E.cost / bc.cost - 1;
    let wk = "wage", wv = -Infinity; AP.CN.forEach(([k]) => { const v = E.c[k] - bc.c[k]; if (v > wv) { wv = v; wk = k; } });
    const WHY = { wage: "ажилчид шаардлагаас олон — ашиглагдаагүй цагийн цалин төлж байна", hf: `ажиллах хүчийг сар бүр өөрчилсөн (${E.hire} авч, ${E.fire} чөлөөлсөн) — нэг удаагийн зардал хуримтлагдав`,
      ot: "илүү цаг энгийн цагаас 1.5 дахин үнэтэй — тогтмол ажилчдыг нэмэх нь хямд", sub: "туслан гүйцэтгэгч 30 %-иар үнэтэй — оргилд нөөцөөр бэлдэх нь хямд",
      hold: "эрэлт багатай сард хуримтлуулсан нөөц удаан хадгалагдав", back: "оргил сард хүчин чадал хүрээгүй — хоцрогдол нэгж бүрд сард 8 мянга ₮" };
    const why = wv > 1 ? `жишгээс хамгийн их зөрүү — ${AP.CN.find((c) => c[0] === wk)[1].toLowerCase()}: ${esc(money(E.c[wk]))} (жишигт ${esc(money(bc.c[wk]))}); ${WHY[wk]}.`
      : "бүрэлдэхүүн бүр жишгийнхтэй ойролцоо — авах/чөлөөлөх ба нөөцийн зардлын тэнцвэр олдсон.";
    return `<b>${esc(MN())}: нийт ${esc(money(E.cost))}</b> — жишгээс ${sgn(gap * 100)} % (${esc(BN.best[0])}: ${esc(money(bc.cost))}).<br>`
      + `Цалин ${esc(money(E.c.wage))}, авах/чөлөөлөх ${esc(money(E.c.hf))} (${E.hire}/${E.fire} хүн), илүү цаг ${esc(money(E.c.ot))}, туслан ${esc(money(E.c.sub))}, `
      + `хадгалах ${esc(money(E.c.hold))}, хоцрогдол ${esc(money(E.c.back))}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw() { calc(); scene(); chart(); ui(); X.result(verdict()); }
  function regen(s) { seed = s; D = apDem(seed); w = new Array(AP.N).fill(AP.W0); shown = 0; tries = 0; bkey = ""; }
  const setW = (W) => { w = W.map((v) => clamp(Math.round(fin(+v)), 0, 120)); if (apP(X.p).mode !== "man") X.setParam("mode", "man"); tries++; };
  return {
    title: "Нэгдсэн төлөвлөлт: дагах, жигд, холимог",
    goal: "Арван хоёр сарын улирлын эрэлтэд ажиллах хүч, илүү цаг, туслан гүйцэтгэгч, нөөцийг хуваарилж <b>нийт зардлыг</b> хамгийн бага болгоно. Цэвэр стратегиудыг шунахай сайжруулалттай тулгана.",
    kit: ["12 сарын тавцан: ажилчдын багана, эрэлтийн зураас", "Палетын овоо (нөөц), улаан хайрцаг (хоцрогдол)", "Сарын төлөвлөгөөний хүснэгт", "Жишиг стратегиудын зардал"],
    theory: "<p><b>Тэнцвэр:</b> I<sub>t</sub> = I<sub>t−1</sub> + P<sub>t</sub> − D<sub>t</sub>; I &lt; 0 бол хоцрогдол. P<sub>t</sub> = 160·W<sub>t</sub> + илүү цаг + туслан.</p>"
      + "<p><b>Цэвэр стратеги:</b> <i>дагах</i> — W<sub>t</sub> = ⌈(D<sub>t</sub> + аюулгүйн нөөц − I<sub>t−1</sub>)/160⌉ (авах, чөлөөлөх зардал); "
      + "<i>жигд</i> — тогтмол W (нөөц ба хоцрогдол); <i>тогтмол + уян</i> — бага W, оргилыг илүү цаг ба туслан гүйцэтгэгчээр.</p>"
      + "<p><b>Зардал:</b> цалин 1.6 сая/хүн/сар · авах 0.8 · чөлөөлөх 1.2 сая/хүн · илүү цаг ×1.5, туслан +30 % (10 мянга ₮/нэгж хөдөлмөрөөс) · хадгалах 2 мянга · хоцрогдол 8 мянга ₮/нэгж/сар.</p>"
      + "<p><b>Шунахай сайжруулалт:</b> нэг сарын эсвэл «тэр сараас хойших бүх сарын» ажилчдыг ±1, 2, 5-аар өөрчилж зардлыг хамгийн их бууруулахыг давтана.</p>",
    steps: ["Эрэлтийн муруйг харж горимоо сонгоно.", "Дагах, жигд, холимог горимыг сольж зардлын задаргааг харьцуулна.",
      "Гар горимд сар ба ажилчдын тоог сонгож «Тогтоох» дарна.", "«Эвристик» дарж төлөвлөгөөгөө шунахай аргаар сайжруулна.",
      "«Жишгийг харуулах» дарж 3 цэвэр стратеги ба шунахай шийдтэй тулгана.", "«Шинэ эрэлт»-ээр өөр улирлын хэлбэрт дүгнэлтээ шалгана."],
    params: [{ k: "mode", n: "Горим", opts: AP.MODE, v: "mixed" }, { k: "W", n: "Жигд түвшин W", u: "хүн", min: 20, max: 70, step: 1, v: 40 },
      { k: "ot", n: "Илүү цагийн дээд хувь", u: "%", min: 0, max: 25, step: 1, v: 10 }, { k: "sub", n: "Туслан гүйцэтгэгчийн дээд хэмжээ", u: "нэгж/сар", min: 0, max: 2000, step: 100, v: 600 },
      { k: "ss", n: "Аюулгүйн нөөц", u: "нэгж", min: 0, max: 1500, step: 50, v: 300 }, { k: "m", n: "Сар (гар горимд)", min: 1, max: 12, step: 1, v: 1 },
      { k: "w", n: "Тэр сарын ажилчид", u: "хүн", min: 0, max: 90, step: 1, v: 40 }],
    actions: [{ k: "set", n: "Тогтоох", icon: "check", pri: true }, { k: "auto", n: "Эвристик", icon: "zap" }, { k: "best", n: "Жишгийг харуулах", icon: "eye" },
      { k: "new", n: "Шинэ эрэлт", icon: "shuffle" }],
    chart: { x: "Сар", y: "Нэгж", type: "both", series: [{ n: "Эрэлт", c: "#0f172a" }, { n: "Үйлдвэрлэл", c: "#2563eb" }, { n: "Нөөц (сөрөг = хоцрогдол)", c: "#16a34a" }], xr: [1, AP.N] },
    cols: ["№", "Горим", "Ажилчид (12 сар)", "Нийт, сая₮", "Цалин", "Авах/чөлөөлөх", "Илүү цаг + туслан", "Хадгалах + хоцрогдол", "Жишгээс, %"],
    view: B.stage(16, 7.2, { h: 3.4 }),
    reset() { regen(seed0()); draw(); },
    onParam(k) { draw(); X.step(k === "mode" ? 1 : k === "m" || k === "w" ? 2 : 0); },
    onAction(k) {
      if (k === "set") { calc(); const m = clamp(Math.round(fin(+X.p.m, 1)), 1, 12) - 1, W = PL.W.slice(); W[m] = clamp(Math.round(fin(+X.p.w, 40)), 0, 120); setW(W); X.step(2); }
      else if (k === "auto") { const P = calc(); setW(apGreedy(D, P, PL.W)); X.step(3); }
      else if (k === "best") { if (tries < 1) { X.note("Эхлээд дор хаяж нэг удаа «Тогтоох» эсвэл «Эвристик» дарна уу"); return; } shown = 1; X.step(4); }
      else if (k === "new") { regen(seed0()); X.clearRows(); X.step(5); draw(); return; }
      draw();
      if (k === "set" || k === "auto") X.row([tries, k === "auto" ? "эвристик" : "гар", E.W.join(" "), +(E.cost / 1e6).toFixed(1), +(E.c.wage / 1e6).toFixed(1), +(E.c.hf / 1e6).toFixed(1),
        +((E.c.ot + E.c.sub) / 1e6).toFixed(1), +((E.c.hold + E.c.back) / 1e6).toFixed(1), +((E.cost / BN.best[1].cost - 1) * 100).toFixed(1)]);
      if (k === "auto") X.note(`Эвристик: нийт ${money(E.cost)}`); if (k === "best") X.note(`Жишиг: ${BN.best[0]} — ${money(BN.best[1].cost)}`);
    },
    read() {
      calc(); const bmax = Math.max(0, ...E.I.map((v) => -v));
      return [["Нийт зардал", money(E.cost)], ["Цалин", money(E.c.wage)], ["Авах / чөлөөлөх", money(E.c.hf), `${E.hire} / ${E.fire} хүн`],
        ["Илүү цаг + туслан", money(E.c.ot + E.c.sub)], ["Хадгалах + хоцрогдол", money(E.c.hold + E.c.back)], ["Жишгээс", sgn((E.cost / BN.best[1].cost - 1) * 100), "%"],
        ["Хамгийн их хоцрогдол", nfi(bmax), "нэгж"], ["Ажилчид (бага – их)", `${Math.min(...E.W)} – ${Math.max(...E.W)}`, "хүн"]];
    },
    busy: () => false,
    snap: () => ({ seed, w: w.slice(), shown, n: tries }),
    load(s) {
      const q = keep({ seed: 0, w: [], shown: 0, n: 0 }, s), sd = Math.floor(fin(+q.seed)); if (!(sd >= 1 && sd <= 4294967295)) return;
      if (sd !== seed) regen(sd);
      w = Array.from({ length: AP.N }, (_, t) => clamp(Math.round(fin(+(Array.isArray(q.w) ? q.w[t] : AP.W0), AP.W0)), 0, 120));
      shown = q.shown ? 1 : 0; tries = clamp(Math.round(fin(+q.n)), 0, 9999); K.settle(); draw();
    },
  };
};
M.plan.model = { AP, demand: apDem, params: apP, evaluate: apEval, chase: apChase, level: apLevel, plan: apPlan, greedy: apGreedy, bench: apBench };

/* ======================= decide — үйлдвэрлэлийн шийдвэрийн тоглоом [Т] =======================
   4 үйлдвэр, 8 улирал. Тоо хэмжээ — мянган нэгж, мөнгө — сая ₮, үнэ — мянга ₮/нэгж. Хүчин чадал K (1 ээлжид, эхэнд 12) × ээлжийн коэф. [1, 1.9, 2.7].
   Хүчин чадлын захиалга world.pipe-д: энэ улиралд захиалсан нь 2 улирлын дараа ашиглагдана (pipe[1] → pipe[0] → K). Нэмэх: 25 сая/мянган нэгж;
   бууруулах: дансны үнийн 50 % элэгдлийн алдагдал (үлдсэн нь бэлэн мөнгө). Автоматжуулалт a: хөдөлмөрийн цаг ×[1, .87, .74, .61, .48], тогтмол +25·(a − 1)/улирал,
   түвшин өсгөх 120 сая. Суралцах муруй h = 2·(Q_хур/40)^−0.23 цаг/нэгж. Хөдөлмөр 12 мянга ₮/цаг; 2, 3-р ээлжийн нэмэгдэл 20 / 35 %; ээлжийн тогтмол 0/30/60.
   Гологдол = 6 %·e^(−хуримтлагдсан чанарын төсөв/400)·(1 − 0.08(a − 1)). Зах зээл = 44·1.04^t·(дундаж үнэ/85)^−1.3;
   хувь = MCI(үнэ^−3 · чанар^8 · хүргэлтийн найдвартай байдал^1.5) — найдвартай байдал = өмнөх улирлын борлуулалт/эрэлт.
   Мөнгө < 0 → яаралтай зээл (улиралд 5 % хүү); бэлэн мөнгө 300-аас их бол зээлээ автоматаар төлнө. */
const DE = { N: 8, SH: [1, 1.9, 2.7], H0: 2, Q0: 40, B: 0.23, WAGE: 12, MAT: 30, CAPX: 25, DEP: 0.03, WO: 0.5, AM: [1, 0.87, 0.74, 0.61, 0.48], AFIX: 25, ACAP: 120,
  SHF: [0, 30, 60], D0: 0.06, KQ: 1 / 400, M0: 44, GR: 1.04, P0: 85, EL: 1.3, P: { dcap: 0, auto: 1, qual: 20, shift: 1, prod: 11, price: 85 } };
const deFix = (d) => { const f = (k, a, b, s = 1) => clamp(Math.round(fin(+d?.[k], DE.P[k]) / s) * s, a, b);
  return { dcap: f("dcap", -4, 6), auto: f("auto", 1, 5), qual: f("qual", 0, 200, 5), shift: f("shift", 1, 3), prod: f("prod", 0, 60, 0.5), price: f("price", 60, 120) }; };
const deInit = () => ({ tm: TN.map(() => ({ cap: 12, pipe: [0, 0], cumQ: DE.Q0, cumQB: 0, inv: 1, cash: 400, debt: 0, auto: 1, book: 300, cum: 0, rel: 1, dem: 11, util: 0.9, last: { ...DE.P } })) });
const deH = (q, a) => DE.H0 * (Math.max(q.cumQ, DE.Q0) / DE.Q0) ** -DE.B * DE.AM[a - 1];
const deDef = (q, d) => DE.D0 * Math.exp(-DE.KQ * (q.cumQB + d.qual)) * (1 - 0.08 * (d.auto - 1));
// AI өмнөх улирлын world-ийг л харна: Альфа — өртгийн манлай (хямд үнэ, автоматжуулалт), Бета — чанар (өндөр үнэ), Гамма — тэргүүлэгчийг ±3 %-иар дуурайна
function deAI(w, t, i, R) {
  const q = w.tm[i], f = q.dem * 1.06, sh = f > q.cap * 1.02 ? 2 : 1, ca = q.cap * DE.SH[sh - 1];
  if (i === 1) return { dcap: t === 1 || t === 3 ? 2 : 0, auto: Math.min(3, 1 + t), qual: 15, shift: sh, prod: Math.min(ca, f + 0.5), price: 78 };
  if (i === 2) return { dcap: q.util > 0.88 && t < 6 ? 3 : 0, auto: 2, qual: 70, shift: sh, prod: Math.min(ca, f), price: 92 };
  let L = 0; w.tm.forEach((z, j) => { if (z.cum > w.tm[L].cum) L = j; }); const d = w.tm[L].last, nz = () => 1 + 0.03 * (2 * R() - 1);
  return { dcap: t < 6 ? d.dcap : 0, auto: d.auto, qual: d.qual * nz(), shift: sh, prod: Math.min(ca, f), price: d.price * nz() };
}
function deStep(w, D, t, R) {
  const TM = w.tm, out = [], msg = [], Mk = DE.M0 * DE.GR ** t * (mean(D.map((d) => d.price)) / DE.P0) ** -DE.EL * clamp(1 + 0.03 * R.g(), 0.92, 1.08);
  const pre = TM.map((q, i) => {
    const d = D[i], inPipe = q.cap + q.pipe[0] + q.pipe[1], dc = Math.max(d.dcap, 4 - inPipe), bpu = q.book / Math.max(1, inPipe);
    const capex = Math.max(0, dc) * DE.CAPX + Math.max(0, d.auto - q.auto) * DE.ACAP, bOut = Math.max(0, -dc) * bpu, wo = bOut * DE.WO;
    const avail = q.cap * DE.SH[d.shift - 1], prod = Math.min(d.prod, avail), h = deH(q, d.auto), x1 = Math.min(prod, q.cap), x2 = Math.min(prod - x1, 0.9 * q.cap), x3 = prod - x1 - x2;
    const def = deDef(q, d); return { dc, capex, bOut, wo, avail, prod, h, labor: h * DE.WAGE * (x1 + 1.2 * x2 + 1.35 * x3), def, good: prod * (1 - def) };
  });
  const sh = mci(TM.map((q, i) => [D[i].price, 1 - pre[i].def, Math.max(0.3, q.rel)]), [-3, 8, 1.5]);
  TM.forEach((q, i) => {
    const d = D[i], p = pre[i], dem = Mk * sh[i], av = q.inv + p.good, sales = Math.min(dem, av), inv = av - sales, ucv = p.prod > 0.01 ? (p.prod * DE.MAT + p.labor) / p.prod : DE.MAT;
    const rev = sales * d.price, dep = q.book * DE.DEP, hold = inv * 0.03 * ucv, int = q.debt * 0.05, fixed = dep + DE.AFIX * (d.auto - 1) + DE.SHF[d.shift - 1] + d.qual + hold + int;
    const profit = rev - p.prod * DE.MAT - p.labor - fixed - p.wo; let cash = q.cash + profit + dep - p.capex + (p.bOut - p.wo), debt = q.debt;
    if (cash < 0) { debt += -cash; cash = 0; msg.push(`${TN[i]}: мөнгө дутаж яаралтай зээл авав (5 %/улирал)`); } else if (debt > 0 && cash > 300) { const r = Math.min(debt, cash - 300); debt -= r; cash -= r; }
    const book = Math.max(0, q.book - dep + p.capex - p.bOut), assets = book + cash + inv * ucv, util = p.avail > 0 ? p.prod / p.avail : 0;
    Object.assign(q, { cap: q.cap + q.pipe[0], pipe: [q.pipe[1] + p.dc, 0], cumQ: q.cumQ + p.prod, cumQB: q.cumQB + d.qual, inv, cash, debt, auto: d.auto, book, cum: q.cum + profit,
      rel: dem > 0 ? sales / dem : 1, dem, util, last: { ...d, dcap: p.dc } });
    out.push({ ...d, dcap: p.dc, prod: p.prod, avail: p.avail, util, h: p.h, def: p.def, dem, sales, lost: dem - sales, inv, rev, ucv, ucf: fixed / Math.max(0.5, p.prod),
      margin: rev > 0 ? profit / rev : 0, profit, roa: assets > 1 ? profit / assets : 0, cum: q.cum, share: sh[i], cash, debt, wo: p.wo, cap: q.cap, pipe: q.pipe.slice() });
    if (i === 0 && dem - sales > 0.5) msg.push(`Та: ${nf(dem - sales, 1)} мянган нэгж эрэлт хангагдсангүй — хүчин чадал/нөөц хүрэлцээгүй`);
  });
  return { world: w, out, msg };
}

M.decide = (X, K, B) => {
  const G = game({ rounds: DE.N, teams: TN, init: deInit, fix: deFix, ai: deAI, step: deStep });
  const KP = [{ k: "cum", n: "Хуримтлагдсан ашиг", s: "Ашиг", f: M6s, u: "сая ₮" }, { k: "util", n: "Хүчин чадлын ашиглалт", s: "Ашиглалт", f: (v) => pct(v, 0), u: "%", cv: (v) => v * 100 },
    { k: "ucv", n: "Нэгжийн хувьсах өртөг", f: (v) => nf(v, 1) + " мян₮", u: "мянга ₮", up: false }, { k: "ucf", n: "Нэгжийн тогтмол өртөг", f: (v) => nf(v, 1) + " мян₮", u: "мянга ₮", up: false },
    { k: "def", n: "Гологдол", s: "Гологдол", f: (v) => pct(v, 1), u: "%", cv: (v) => v * 100, up: false }, { k: "margin", n: "Ахиу ашиг", s: "Ахиу", f: (v) => pct(v, 0), u: "%", cv: (v) => v * 100 },
    { k: "roa", n: "Хөрөнгийн өгөөж (улирал)", f: (v) => pct(v, 1), u: "%", cv: (v) => v * 100 }, { k: "share", n: "Зах зээлийн хувь", f: (v) => pct(v, 0), u: "%", cv: (v) => v * 100 }];
  const R = B.round(G, { unit: "улирал", kpis: KP, lead: "cum", show: ["util", "def", "margin", "cum"], at: [0, 0, -3.05], w: 9.4, h: 3.7, y: 2.1, title: "Үйлдвэрүүдийн самбар",
    row: (i) => { const o = G.hist[i].out[0]; return [i + 1, o.dcap, o.auto, o.qual, o.shift, o.prod, o.price, Math.round(o.util * 100), +(o.def * 100).toFixed(2), Math.round(o.margin * 100), Math.round(o.cum)]; } });
  // 3D: таны шугам — тууз, автоматжуулалтын түвшин = роботын гарын тоо, ээлжийн 3 гэрэл, гологдлын хайрцаг (улаан дүүргэлт), бэлэн бүтээгдэхүүний палет
  K.put(K.plate(16, 7.2, "#d5dce6"));
  const cv = K.conveyor({ l: 10.4, w: 0.9, y: 0.72 }); K.put(cv, -0.6, Y0, 1.0);
  const arms = [0, 1, 2, 3, 4].map((k) => { const a = K.arm({ L: [0.7, 0.6, 0.28], base: 0.55, c: "#f97316" }); K.put(a, -4.6 + 2.1 * k, Y0, -0.15); a.g.visible = false; return a; });
  const pole = K.sculpt("opmpole", (s) => s.cyl(0.05, 0.05, 1.5, 0, 0, 0, "#64748b").box(0.36, 0.05, 0.36, 0, 0, 0, "#475569")); K.put(pole, -6.9, Y0, 0.0);
  const lights = [0, 1, 2].map((k) => K.led(-6.9, Y0 + 0.75 + 0.3 * k, 0.06, 0.09, "off"));
  K.put(K.text("ээлж", { h: 0.28, size: 48, color: "#0f172a", bg: "#ffffff" }), -6.9, Y0 + 1.85, 0);
  K.put(K.sculpt("opmbin", (s) => s.box(0.9, 0.05, 0.9, 0, 0, 0, "#475569").box(0.05, 0.7, 0.9, -0.43, 0, 0, "#64748b").box(0.05, 0.7, 0.9, 0.43, 0, 0, "#64748b")
    .box(0.9, 0.7, 0.05, 0, 0, -0.43, "#64748b")), 5.4, Y0, 2.3);
  K.put(flat(K.text("гологдол", { h: 0.26, size: 48, color: "#b91c1c" }), 0, 0, 0), 5.4, Y0 + 0.02, 3.0);
  const fill = K.inst(K.boxGeo(), 1, { r: 0.6 }); fill.color(0, "#dc2626");
  const NI = 18, item = K.inst(K.boxGeo(), NI, { r: 0.6 }), pal = K.inst(K.boxGeo(), 12, { r: 0.7 });
  for (let i = 0; i < 12; i++) pal.color(i, i % 2 ? "#c58b4b" : "#d6a461");
  K.put(flat(K.text("бэлэн бүтээгдэхүүн (1 палет = 500 нэгж)", { w: 3.2, size: 44, color: "#334155" }), 0, 0, 0), 6.0, Y0 + 0.02, -0.6);
  let ph = 0, spd = 0.3, dEvery = 16, na = 1;
  function line() {
    const q = G.world.tm[0], o = G.out()?.[0], P = deFix(X.p); na = o ? o.auto : P.auto;
    arms.forEach((a, k) => { a.g.visible = k < na; });
    const shf = o ? o.shift : P.shift; lights.forEach((l, k) => l.state(k < shf ? "ok" : "off"));
    const dv = o ? o.def : deDef(q, P), h = clamp(dv / 0.06, 0, 1) * 0.62; if (h > 0.01) fill.set(0, 5.4, Y0 + 0.05, 2.3, 0.8, h, 0.8); else fill.hide(0);
    dEvery = dv > 0.002 ? Math.max(2, Math.round(1 / dv)) : 9999; spd = 0.25 + 0.9 * clamp(o ? o.util : 0.8, 0, 1.2);
    const np = clamp(Math.round(q.inv * 2), 0, 12);
    for (let i = 0; i < 12; i++) { if (i < np) pal.set(i, 5.6 + (i % 2) * 0.6, Y0 + 0.02 + 0.3 * Math.floor(i / 4), 0.1 + 0.5 * (Math.floor(i / 2) % 2), 0.5, 0.26, 0.42); else pal.hide(i); }
  }
  const kpiOf = () => (KP.find((q) => q.k === X.p.kpi) ? X.p.kpi : "cum"), rankMe = () => G.rank("cum").indexOf(0) + 1;
  function ui() {
    const P = deFix(X.p), q = G.world.tm[0], o = G.out()?.[0], h = deH(q, P.auto), av = q.cap * DE.SH[P.shift - 1];
    let s = `<p style="margin:0 0 4px"><b>Энэ улирлын урьдчилсан тооцоо:</b> хүчин чадал ${nf(q.cap, 1)} × ${DE.SH[P.shift - 1]} = <b>${nf(av, 1)}</b> мянган нэгж`
      + ` (үйлдвэрлэх ${nf(Math.min(P.prod, av), 1)}), ${nf(h, 2)} цаг/нэгж, гологдол ≈ ${pct(deDef(q, P), 2)}. `
      + `Захиалсан хүчин чадал: дараагийн улиралд ${sgn(q.pipe[0], 0)}, 2 улирлын дараа ${sgn(q.pipe[1] + P.dcap, 0)}.</p>`;
    if (o) s += tb(`${G.t}-р улирлын тайлан (Та)`, [tr("Эрэлт / борлуулалт", `${nf(o.dem, 1)} / ${nf(o.sales, 1)} мянга`), tr("Ашиглалт", pct(o.util, 0)), tr("Орлого", M6(o.rev)),
      tr("Нэгжийн хувьсах / тогтмол өртөг", `${nf(o.ucv, 1)} / ${nf(o.ucf, 1)} мян₮`), tr("Гологдол", pct(o.def, 2)), tr("Элэгдлийн алдагдал", M6(-o.wo)),
      tr("Бэлэн мөнгө / зээл", `${M6(o.cash)} / ${M6(o.debt)}`), tr("Цэвэр ашиг", M6(o.profit), 1)]);
    K.ui(s);
  }
  function verdict() {
    const me = G.hist.map((h) => h.out[0]), oth = G.hist.flatMap((h) => h.out.slice(1)), last = me[me.length - 1], av = (a, f) => mean(a.map(f));
    const lost = sum(me.map((o) => o.lost)), dm = sum(me.map((o) => o.dem)), mu = av(me, (o) => o.util), md = av(me, (o) => o.def), od = av(oth, (o) => o.def), wo = sum(me.map((o) => o.wo));
    let why;
    if (lost > 0.08 * dm) why = `нийт эрэлтийн ${pct(lost / dm, 0)} (${nf(lost, 1)} мянган нэгж) хангагдаагүй — хүчин чадлын захиалга 2 улирлын хоцрогдолтой тул эрт өргөтгөх эсвэл ээлж нэмэх байсан.`;
    else if (mu < 0.7) why = `дундаж ашиглалт ${pct(mu, 0)} — сул хүчин чадлын элэгдэл, тогтмол зардал нэгжид ${nf(last.ucf, 1)} мянга ₮ болж ахиу ашгийг идэв.`;
    else if (wo > 20) why = `хүчин чадал бууруулсны элэгдлийн алдагдал ${esc(M6(wo))} — өргөтгөл ба бууруулалтын хэлбэлзэл үнэтэй.`;
    else if (md > od + 0.005) why = `гологдол ${pct(md, 1)} нь өрсөлдөгчдийн ${pct(od, 1)}-оос өндөр — чанар MCI-д 8-р зэрэгтээр орох тул зах зээлийн хувь алдагдав.`;
    else why = `суралцах муруйгаар нэгжийн цаг ${nf(me[0].h, 2)} → ${nf(last.h, 2)} болж, ашиглалт ${pct(mu, 0)}, гологдол ${pct(md, 1)} — өртөг ба чанарын тэнцвэр хадгалагдав.`;
    return `<b>Тоглоом дууслаа: ${rankMe()}-р байр.</b> Хуримтлагдсан ашиг ${esc(M6(last.cum))}, сүүлийн улиралд ахиу ашиг ${pct(last.margin, 0)}, хөрөнгийн өгөөж ${pct(last.roa, 1)}.<br>`
      + `Дундаж ашиглалт ${pct(mu, 0)}, гологдол ${pct(md, 1)}, нэгжийн хувьсах өртөг ${nf(last.ucv, 1)} мянга ₮.<br><b>Яагаад:</b> ${why}`;
  }
  function draw() { line(); R.sync(kpiOf()); ui(); X.result(G.done ? verdict() : null); }
  return {
    title: "Хүчин чадал, автоматжуулалт, чанар",
    goal: "Дөрвөн үйлдвэр нэг зах зээлд найман улирал өрсөлдөнө. Хүчин чадал, автоматжуулалт, чанарын төсөв, ээлж, үйлдвэрлэх хэмжээ, үнээ шийдэж <b>хуримтлагдсан ашгаа</b> хамгийн их болгоно.",
    kit: ["Үйлдвэрийн тууз, роботын гар (= автоматжуулалтын түвшин)", "Ээлжийн 3 гэрэл, гологдлын хайрцаг", "Онооны самбар (4 үйлдвэр)", "Улирлын тайлан, урьдчилсан тооцоо"],
    theory: "<p><b>Суралцах муруй:</b> h = h<sub>0</sub>·(Q<sub>хур</sub>/Q<sub>0</sub>)<sup>−0.23</sup> — хуримтлагдсан хэмжээ 2 дахин өсөхөд нэгжийн цаг ≈ 15 % буурна.</p>"
      + "<p><b>Гологдол</b> = 6 %·e<sup>−k·Σ чанарын төсөв</sup>; <b>эрэлт</b> = зах зээл·MCI(үнэ<sup>−3</sup>·чанар<sup>8</sup>·найдвартай байдал<sup>1.5</sup>).</p>"
      + "<p><b>Хүчин чадал:</b> захиалга 2 улирлын дараа орж ирнэ (world.pipe); бууруулахад дансны үнийн 50 % элэгдлийн алдагдал. Ээлж 2, 3 — нэмэгдэл 20 / 35 %.</p>"
      + "<p><b>KPI:</b> ашиглалт = үйлдвэрлэл / хүчин чадал; нэгжийн өртөг = хувьсах (материал + хөдөлмөр) + тогтмол (элэгдэл, автоматжуулалт, ээлж, чанар); "
      + "ахиу ашиг = ашиг / орлого; хөрөнгийн өгөөж = ашиг / (дансны үнэ + мөнгө + нөөц).</p>",
    steps: ["Хүчин чадал, автоматжуулалт, чанар, ээлж, хэмжээ, үнээ тохируулна.", "«Үеийг явуулах» дарж улирлыг тоглуулаад ашиглалт, гологдол, ашгийг уншина.",
      "Графикийн үзүүлэлтийг сольж өрсөлдөгчидтэй харьцуулна.", "Эрэлт өсөхөөс 2 улирлын өмнө хүчин чадлаа захиална.", "«Буцаах»-аар нэг улирлыг буцааж өөр шийдвэр туршина.",
      "8 улирлыг дуусгаж дүгнэлтийг уншина."],
    params: [{ k: "dcap", n: "Хүчин чадлын өөрчлөлт (2 улирлын дараа)", u: "мянган нэгж", min: -4, max: 6, step: 1, v: 0 },
      { k: "auto", n: "Автоматжуулалтын түвшин", min: 1, max: 5, step: 1, v: 1 }, { k: "qual", n: "Чанарын хөтөлбөрийн төсөв", u: "сая ₮", min: 0, max: 200, step: 5, v: 20 },
      { k: "shift", n: "Ээлж", min: 1, max: 3, step: 1, v: 1 }, { k: "prod", n: "Үйлдвэрлэх хэмжээ", u: "мянган нэгж", min: 0, max: 60, step: 0.5, v: 11 },
      { k: "price", n: "Үнэ", u: "мянга ₮", min: 60, max: 120, step: 1, v: 85 }, { k: "kpi", n: "Графикийн үзүүлэлт", opts: KP.map((q) => [q.k, q.n]), v: "cum" }],
    actions: R.actions,
    chart: { x: "Улирал (1–8)", y: "Хуримтлагдсан ашиг, сая ₮", type: "both", series: TN.map((n, i) => ({ n, c: TEAM[i] })), xr: [1, DE.N] },
    cols: ["Улирал", "Хүчин чадал ±", "Автомат.", "Чанар, сая₮", "Ээлж", "Үйлдвэрлэл, мян", "Үнэ, мян₮", "Ашиглалт, %", "Гологдол, %", "Ахиу, %", "Хур. ашиг, сая₮"],
    view: B.stage(16, 7.2, { h: 6 }),
    reset() { G.reset(seed0()); draw(); },
    onParam(k) { if (k === "kpi") { R.chart(kpiOf()); X.step(2); } else { X.step(0); ui(); line(); } },
    onAction(k) {
      if (k === "go") {
        if (G.done) { X.note("Тоглоом дууссан — «Шинэ тоглоом» дарж дахин эхэлнэ"); return; }
        const P = deFix(X.p), o = G.play(P)[0]; X.step(0); X.step(1); if (P.dcap) X.step(3); if (G.t >= 3) X.step(2); if (G.done) X.step(5);
        draw(); X.note(`${G.t}-р улирал: ашиглалт ${pct(o.util, 0)}, гологдол ${pct(o.def, 1)}, ашиг ${M6(o.profit)}, байр ${rankMe()}/4`);
      } else if (k === "undo") { if (!G.undo()) { X.note("Буцаах улирал алга"); return; } X.step(4); draw(); }
      else if (k === "new") { G.reset(seed0()); draw(); }
    },
    tick(dt) {
      ph += dt; cv.roll(dt * spd);
      for (let i = 0; i < NI; i++) { const u = ((ph * spd / 10.4 + i / NI) % 1), x = -5.6 + 10 * u, bad = (i % dEvery) === dEvery - 1;
        item.set(i, x, Y0 + cv.topY, 1.0, 0.34, 0.26, 0.34); item.color(i, bad ? "#dc2626" : "#60a5fa"); }
      arms.forEach((a, k) => { if (k < na) a.set([-Math.PI / 2 + 0.35 * Math.sin(ph * 1.6 + k), 0.55 + 0.12 * Math.sin(ph * 2.1 + k), -1.25 + 0.2 * Math.sin(ph * 1.7 + k), -0.9]); });
    },
    read() {
      const q = G.world.tm[0], o = G.out()?.[0];
      return [["Улирал", `${G.t} / ${DE.N}`], ["Хүчин чадал (1 ээлж)", nf(q.cap, 1), "мянган нэгж"], ["Ашиглалт", o ? pct(o.util, 0) : "—"],
        ["Нэгжийн өртөг (хувьсах / тогтмол)", o ? `${nf(o.ucv, 1)} / ${nf(o.ucf, 1)}` : "—", "мянга ₮"], ["Гологдол", o ? pct(o.def, 2) : "—"],
        ["Ахиу ашиг", o ? pct(o.margin, 0) : "—"], ["Хуримтлагдсан ашиг", M6(q.cum)], ["Байр", G.t ? `${rankMe()} / 4` : "—"]];
    },
    busy: () => false,
    snap: () => G.snap(),
    load(s) { const v = G.ver; if (!G.load(s)) return; K.settle(); if (G.ver !== v) draw(); else R.chart(kpiOf()); },
  };
};
M.decide.model = { DE, fix: deFix, init: deInit, ai: deAI, step: deStep, hours: deH, defect: deDef, teams: TN };

/* ======================= net — нийлүүлэлтийн сүлжээний загвар [О] =======================
   Газрын зураг x ∈ [−7, 7], z ∈ [−3, 3]; 1 нэгж = 25 км, замын коэф. 1.2. 16 бүс 4×4 торонд (seed: ±0.5 / ±0.25 шилжилт), эрэлт w = 20…120 т/өдөр.
   2 үйлдвэр (тогтмол, зүүн ба баруун захад), 6 боломжит түгээлтийн төв (байршил тогтмол; тогтмол зардал 200…400 сая ₮/сар, багтаамж 480…800 т/өдөр — seed).
   Оноолт: бүсүүдийг эрэлтийн буурах дарааллаар (тэнцвэл индексээр) хамгийн хямд нээлттэй төвд, багтаамж хүрэхгүй бол дараагийн хямдад хуваана.
   Нэгж зардал (1 т/өдөр эрэлтэд сая ₮/сар) = 25 өдөр·(d(төв, бүс)·τ + d(үйлдвэр, төв)·0.3·τ)/10⁶ — их багцаар зөөх нь 70 % хямд. Хангагдаагүй эрэлт: 25·400 км·τ·3 торгууль.
   Хүндийн төв = (Σw·x/Σw, Σw·z/Σw). Оновчтой — 63 хоосон биш хослолыг бүгд тоолно (seed ба тарифаар кэш). */
const NW = { PL: [[-7.1, -0.6], [7.1, 0.6]], DC: [[-3.5, -1.6], [-3.5, 1.6], [0, -1.6], [0, 1.6], [3.5, -1.6], [3.5, 1.6]], KM: 25 * 1.2, DAYS: 25,
  C: ["#2563eb", "#f97316", "#16a34a", "#7c3aed", "#0891b2", "#a16207"], DEF: [1, 0, 0, 1, 0, 1] };
function nwGen(seed) {
  const R = rx(seed).fork("net"), Zs = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) Zs.push({ x: -5.25 + 3.5 * c + R.tri(-0.5, 0, 0.5), z: -2.4 + 1.6 * r + R.tri(-0.25, 0, 0.25), w: 10 * R.int(2, 12) });
  const R2 = rx(seed).fork("dc"); return { Z: Zs, F: NW.DC.map(() => 10 * R2.int(20, 40)), K: NW.DC.map(() => 40 * R2.int(12, 20)) };
}
const nwD = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * NW.KM;
function nwEval(N, open, tau, thr) {
  const ids = open.map((o, i) => (o ? i : -1)).filter((i) => i >= 0); if (!ids.length) return null;
  const pl = NW.DC.map((d) => (nwD(d, NW.PL[0]) <= nwD(d, NW.PL[1]) ? 0 : 1)), left = N.K.slice(), as = N.Z.map(() => []);
  const unit = (d, z) => NW.DAYS * (nwD(NW.DC[d], [z.x, z.z]) * tau + nwD(NW.PL[pl[d]], NW.DC[d]) * 0.3 * tau) / 1e6;
  const ord = N.Z.map((z, i) => i).sort((a, b) => N.Z[b].w - N.Z[a].w || a - b);
  let out = 0, inb = 0, unmet = 0, within = 0, dsum = 0, served = 0;
  for (const i of ord) { const z = N.Z[i]; let r = z.w; const cs = ids.slice().sort((a, b) => unit(a, z) - unit(b, z) || a - b);
    for (const d of cs) { if (r <= 1e-9) break; const q = Math.min(r, left[d]); if (q <= 1e-9) continue; left[d] -= q; r -= q; as[i].push([d, q]);
      const dz = nwD(NW.DC[d], [z.x, z.z]); out += NW.DAYS * q * dz * tau / 1e6; inb += NW.DAYS * q * nwD(NW.PL[pl[d]], NW.DC[d]) * 0.3 * tau / 1e6;
      dsum += q * dz; served += q; if (dz <= thr + 1e-9) within += q; }
    unmet += r; }
  const fixed = sum(ids.map((d) => N.F[d])), pen = NW.DAYS * unmet * 400 * tau * 3 / 1e6, tw = sum(N.Z.map((z) => z.w));
  return { ids, as, pl, fixed, out, inb, unmet, pen, tot: fixed + out + inb + pen, within: within / tw, avgd: served > 0 ? dsum / served : 0, load: N.K.map((k, d) => k - left[d]) };
}
function nwBest(N, tau, thr) {
  let best = null, bm = 0; const byK = [null, null, null, null, null, null, null];
  for (let m = 1; m < 64; m++) { const o = [0, 1, 2, 3, 4, 5].map((i) => (m >> i) & 1), E = nwEval(N, o, tau, thr), k = E.ids.length;
    if (!best || E.tot < best.tot - 1e-9) { best = E; bm = m; } if (!byK[k] || E.tot < byK[k].tot - 1e-9) byK[k] = E; }
  return { best, open: [0, 1, 2, 3, 4, 5].map((i) => (bm >> i) & 1), byK };
}
const nwCog = (N) => { const tw = sum(N.Z.map((z) => z.w)); return [sum(N.Z.map((z) => z.w * z.x)) / tw, sum(N.Z.map((z) => z.w * z.z)) / tw]; };

M.net = (X, K, B) => {
  let seed = 1, N = null, E = null, BS = null, bkey = "", shown = 0, ph = 0;
  const P = () => ({ open: [1, 2, 3, 4, 5, 6].map((k) => (X.p["d" + k] ? 1 : 0)), tau: clamp(fin(+X.p.tau, 400), 200, 800), thr: clamp(fin(+X.p.thr, 120), 50, 250) });
  // 3D: бүсүүд (өндөр ∝ эрэлт, өнгө — оноогдсон төв), 2 үйлдвэр, 6 төв (нээлттэй — өнгөт, үйлчилгээний босгын цагираг), оноолтын шугам, хүндийн төв, ачааны машин
  K.put(K.plate(16, 7.2, "#e7e5d8"));
  K.put(flat(K.text("сургалтын зохиомол өгөгдөл · 1 нүд ≈ 25 км", { w: 3.6, size: 44, color: "#64748b" }), 0, 0, 0), 5.6, Y0 + 0.02, 3.35);
  NW.PL.forEach(([x, z], i) => { K.put(B.factory({ c: "#475569", w: 1.3, d: 1.1 }), x, Y0, z); K.put(K.text(`Үйлдвэр ${i + 1}`, { h: 0.3, size: 48, color: "#0f172a", bg: "#ffffff" }), x, Y0 + 2.2, z); });
  const dcm = K.inst(K.boxGeo(), 6, { r: 0.6 }), T3 = window.THREE, ring = K.inst(K.geo("opmring", () => new T3.RingGeometry(0.97, 1, 64).rotateX(-Math.PI / 2)), 6, { op: 0.35 });
  const dcl = NW.DC.map(([x, z], d) => { const t = K.text(`Т${d + 1}`, { h: 0.3, size: 48, color: "#0f172a", bg: "#ffffff" }); K.put(t, x, Y0 + 1.15, z); return t; });
  const lk = K.inst(K.rodGeo(), 16 * 2 + 6, { r: 0.5 }), cog = K.inst(K.ballGeo(), 1, { r: 0.4 }), cogR = K.inst(K.rodGeo(), 1, { r: 0.4 }); cog.color(0, "#e11d48"); cogR.color(0, "#e11d48");
  const cogT = K.text("хүндийн төв", { h: 0.26, size: 48, color: "#be123c", bg: "#ffffff" }); K.put(cogT, 0, -5, 0);
  const trk = B.truck({ c: "#0f766e" }); K.put(trk, 0, Y0, 0, 0, 0.6);
  // бүсийн нүд: B.map нь нүдийг шинэ seed-д зөөж чадахгүй тул K.inst + шошго (байршил seed бүрд өөр)
  const cell = K.inst(K.boxGeo(), 16, { r: 0.7 }), ZH = (z) => 0.1 + z.w / 120;
  const cl = Array.from({ length: 16 }, () => { const t = K.text("0", { h: 0.3, size: 48, color: "#0f172a" }); t.rotation.x = -Math.PI / 2; K.put(t, 0, -5, 0); return t; });
  function build() { N.Z.forEach((z, i) => { cell.set(i, z.x, Y0, z.z, 0.95, ZH(z), 0.95); K.setText(cl[i], String(z.w)); cl[i].position.set(z.x, Y0 + ZH(z) + 0.01, z.z); }); }
  function calc() {
    const q = P(), k2 = JSON.stringify([seed, q.tau, q.thr]); if (k2 !== bkey) { bkey = k2; BS = nwBest(N, q.tau, q.thr); }
    E = nwEval(N, q.open, q.tau, q.thr); return q;
  }
  function scene(q) {
    NW.DC.forEach(([x, z], d) => { const o = q.open[d]; dcm.set(d, x, Y0, z, 0.9, o ? 0.75 : 0.25, 0.7); dcm.color(d, o ? NW.C[d] : "#94a3b8");
      dcl[d].position.y = Y0 + (o ? 1.15 : 0.6); if (o) { const r = q.thr / NW.KM; ring.set(d, x, Y0 + 0.03, z, r, 1, r); ring.color(d, NW.C[d]); } else ring.hide(d); });
    N.Z.forEach((z, i) => { const a = E ? E.as[i] : [], c = !a.length ? "#ef4444" : a.length > 1 ? "#f472b6" : mixc(NW.C[a[0][0]], "#ffffff", 0.35); cell.color(i, c);
      for (let s = 0; s < 2; s++) { const L = a[s]; if (!L) { lk.hide(i * 2 + s); continue; } const [dx, dz] = NW.DC[L[0]];
        lk.seg(i * 2 + s, [dx, Y0 + 0.55, dz], [z.x, Y0 + ZH(z), z.z], 0.025 + 0.035 * L[1] / 120); lk.color(i * 2 + s, NW.C[L[0]]); } });
    NW.DC.forEach((dc, d) => { const j = 32 + d; if (!E || !q.open[d]) { lk.hide(j); return; } const p = NW.PL[E.pl[d]];
      lk.seg(j, [p[0], Y0 + 0.9, p[1]], [dc[0], Y0 + 0.75, dc[1]], 0.07); lk.color(j, "#334155"); });
    const [cx, cz] = nwCog(N); cog.set(0, cx, Y0 + 1.5, cz, 0.16); cogR.seg(0, [cx, Y0, cz], [cx, Y0 + 1.4, cz], 0.025); cogT.position.set(cx, Y0 + 1.85, cz);
  }
  function chart(q) {
    X.chartCfg({ x: "Нээлттэй төвийн тоо k", y: "Нийт зардал, сая ₮/сар", type: "both", xr: [1, 6], lines: [],
      series: [{ n: "Хамгийн сайн (k төвтэй)", c: "#16a34a" }, { n: "Миний сүлжээ", c: "#2563eb" }] });
    X.plotSet(0, BS.byK.map((e, k) => (e ? [k, +e.tot.toFixed(1)] : null)).filter(Boolean)); X.plotSet(1, E ? [[E.ids.length, +E.tot.toFixed(1)]] : []);
  }
  function ui(q) {
    const td = "padding:1px 4px;text-align:right", th = td + ";border-bottom:1px solid #cbd5e1";
    let h = `<table style="border-collapse:collapse;font-size:12px;width:100%"><caption style="text-align:left;font-weight:800">Түгээлтийн төвүүд</caption><tr>`
      + ["Төв", "Тогтмол, сая₮/сар", "Багтаамж, т/өдөр", "Ачаалал"].map((s) => `<th style="${th}">${s}</th>`).join("") + "</tr>";
    NW.DC.forEach((_, d) => { h += `<tr${q.open[d] ? ' style="font-weight:700"' : ' style="color:#94a3b8"'}><td style="${td}">Т${d + 1} ${q.open[d] ? "нээлттэй" : "хаалттай"}</td>`
      + `<td style="${td}">${N.F[d]}</td><td style="${td}">${N.K[d]}</td><td style="${td}">${E && q.open[d] ? pct(E.load[d] / N.K[d], 0) : "—"}</td></tr>`; });
    K.ui(h + `</table><p style="margin:4px 0 0">Нийт эрэлт ${nfi(sum(N.Z.map((z) => z.w)))} т/өдөр. Бүсийн өнгө — оноогдсон төв; ягаан — хоёр төвд хуваагдсан; улаан — хангагдаагүй.</p>` + NOTE);
  }
  function verdict(q) {
    if (!E) return "<b>Дор хаяж нэг түгээлтийн төв нээнэ үү</b> — төвгүй бол бүсүүдэд хүргэх зам байхгүй.";
    const b = BS.best, gap = E.tot / b.tot - 1, k = E.ids.length, kb = b.ids.length;
    let why;
    if (E.unmet > 0.5) why = `нээлттэй төвүүдийн багтаамж (${nfi(sum(E.ids.map((d) => N.K[d])))} т/өдөр) нийт эрэлтээс бага — ${nfi(E.unmet)} т/өдөр хангагдаагүй, торгууль ${esc(M6(E.pen))}.`;
    else if (k > kb) why = `${k} төвийн тогтмол зардал ${esc(M6(E.fixed))} нь тээврийн хэмнэлтээс их — оновчтойд ${kb} төв (${b.ids.map((d) => "Т" + (d + 1)).join(", ")}) хангалттай.`;
    else if (k < kb) why = `төв цөөн тул бүс хүртэлх дундаж зай ${nf(E.avgd, 0)} км — жижиг ачааны тээвэр ${esc(M6(E.out))}; ${kb} төв нээвэл зай богиносч нийт буурна.`;
    else if (gap > 1e-6) why = `төвийн тоо зөв (${k}) ч байршил нь эрэлтийн төвлөрлөөс хол — оновчтой хослол ${b.ids.map((d) => "Т" + (d + 1)).join(", ")}.`;
    else why = `тогтмол зардал (${esc(M6(E.fixed))}) ба тээвэр (${esc(M6(E.out + E.inb))}) тэнцвэрт — U муруйн ёроол.`;
    return `<b>Нийт ${esc(M6(E.tot))}/сар</b> (${k} төв) — оновчтойгоос +${nf(gap * 100, 1)} %${shown ? ` (оновчтой: ${b.ids.map((d) => "Т" + (d + 1)).join(", ")}, ${esc(M6(b.tot))})` : ""}.<br>`
      + `Тогтмол ${esc(M6(E.fixed))}, үйлдвэр → төв ${esc(M6(E.inb))}, төв → бүс ${esc(M6(E.out))}; босго ${q.thr} км дотор эрэлтийн ${pct(E.within, 0)}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw() { const q = calc(); scene(q); chart(q); ui(q); X.result(verdict(q)); }
  function regen(s) { seed = s; N = nwGen(seed); bkey = ""; shown = 0; build(); }
  return {
    title: "Сүлжээний загвар: төвийн байршил",
    goal: "Үйлдвэр, түгээлтийн төв, хэрэглэгчийн бүсийн сүлжээг зохионо: аль төвүүдийг нээхийг сонгож <b>тогтмол ба тээврийн нийт зардлыг</b> хамгийн бага болгож, оновчтой шийдтэй тулгана.",
    kit: ["16 бүс (өндөр ∝ эрэлт)", "2 үйлдвэр, 6 боломжит төв (үйлчилгээний босгын цагираг)", "Оноолтын шугам, хүндийн төв", "Төвийн тоо–зардлын U муруй"],
    theory: "<p><b>Нийт зардал</b> = Σ тогтмол<sub>төв</sub> + Σ үйлдвэр→төв (их багц, тариф 0.3·τ) + Σ төв→бүс (жижиг ачаа, τ) + хангагдаагүй эрэлтийн торгууль; "
      + "тээвэр = 25 өдөр·эрэлт (т/өдөр)·зай (км)·τ (₮/т·км).</p>"
      + "<p><b>Оноолт:</b> том эрэлттэй бүсээс эхлэн хамгийн хямд нээлттэй төвд; багтаамж дүүрвэл дараагийн хямдад хуваана (шунахай, багтаамжтай).</p>"
      + "<p><b>Хүндийн төв:</b> x* = Σw<sub>i</sub>x<sub>i</sub>/Σw<sub>i</sub>, z* = Σw<sub>i</sub>z<sub>i</sub>/Σw<sub>i</sub> — нэг төвийн анхны байршлын таамаг (зай квадрат биш тул яг оновчтой биш).</p>"
      + "<p><b>Солилцоо:</b> төв нэмэх бүрд тогтмол зардал өсч, бүс хүртэлх зай богиносно — нийт зардал k-аас U хэлбэртэй хамаарна.</p>",
    steps: ["Бүсүүдийн эрэлт, хүндийн төвийг харж аль төвүүдийг нээхээ таамаглана.", "Төвүүдийг нээж хааж нийт зардал, босго доторх эрэлтийг харьцуулна.",
      "Тээврийн тарифыг өөрчилж U муруйн ёроол хэрхэн шилжихийг ажиглана.", "«Хувилбарыг хүснэгтэд» дарж хослолуудаа тэмдэглэнэ.",
      "«Оновчтойг харуулах» — 63 хослолын тооллоготой тулгана.", "«Шинэ сүлжээ»-ээр өөр эрэлтийн тархалтад шалгана."],
    params: [...NW.DC.map((_, d) => ({ k: "d" + (d + 1), n: `Т${d + 1} төв нээх`, bool: true, v: !!NW.DEF[d] })),
      { k: "thr", n: "Үйлчилгээний зайн босго", u: "км", min: 50, max: 250, step: 10, v: 120 }, { k: "tau", n: "Тээврийн тариф (жижиг ачаа)", u: "₮/т·км", min: 200, max: 800, step: 50, v: 400 }],
    actions: [{ k: "best", n: "Оновчтойг харуулах", icon: "eye", pri: true }, { k: "add", n: "Хувилбарыг хүснэгтэд", icon: "plus" }, { k: "new", n: "Шинэ сүлжээ", icon: "shuffle" }],
    chart: { x: "Нээлттэй төвийн тоо k", y: "Нийт зардал, сая ₮/сар", type: "both", series: [{ n: "Хамгийн сайн (k төвтэй)", c: "#16a34a" }, { n: "Миний сүлжээ", c: "#2563eb" }], xr: [1, 6] },
    cols: ["Төвүүд", "Нийт, сая₮/сар", "Тогтмол", "Тээвэр", "Хангагдаагүй, т/өдөр", "Босгод, %", "Оновчтойгоос, %"],
    view: B.stage(16, 7.2, { h: 3.4 }),
    reset() { regen(seed0()); draw(); },
    onParam(k) { draw(); X.step(k === "tau" ? 2 : 1); },
    onAction(k) {
      if (k === "best") { calc(); shown = 1; BS.open.forEach((o, d) => X.setParam("d" + (d + 1), !!o)); draw(); X.step(4);
        X.note(`Оновчтой: ${BS.best.ids.map((d) => "Т" + (d + 1)).join(", ")} — ${M6(BS.best.tot)}/сар`); }
      else if (k === "add") { const q = calc(); if (!E) { X.note("Дор хаяж нэг төв нээнэ үү"); return; }
        X.row([E.ids.map((d) => "Т" + (d + 1)).join(" "), +E.tot.toFixed(1), +E.fixed.toFixed(1), +(E.inb + E.out).toFixed(1), Math.round(E.unmet), Math.round(E.within * 100),
          +((E.tot / BS.best.tot - 1) * 100).toFixed(1)]); X.step(3); void q; }
      else if (k === "new") { regen(seed0()); X.clearRows(); draw(); X.step(5); }
    },
    tick(dt) {
      if (!E) { trk.g.visible = false; return; } trk.g.visible = true; ph = (ph + dt * 0.3) % 2;
      let bi = 0, bv = -1; N.Z.forEach((z, i) => { const a = E.as[i][0]; if (a && a[1] * nwD(NW.DC[a[0]], [z.x, z.z]) > bv) { bv = a[1] * nwD(NW.DC[a[0]], [z.x, z.z]); bi = i; } });
      const a = E.as[bi][0]; if (!a) return; const s = NW.DC[a[0]], e = [N.Z[bi].x, N.Z[bi].z], u = ph < 1 ? ph : 2 - ph, dx = (e[0] - s[0]) * (ph < 1 ? 1 : -1), dz = (e[1] - s[1]) * (ph < 1 ? 1 : -1);
      trk.g.position.set(s[0] + (e[0] - s[0]) * u, Y0, s[1] + (e[1] - s[1]) * u); trk.g.rotation.y = Math.atan2(-dz, dx);
    },
    read() {
      const q = calc(); if (!E) return [["Нийт зардал", "—", "дор хаяж нэг төв нээнэ үү"], ["Нээлттэй төв", "0 / 6"], ["Оновчтой зардал", shown ? M6(BS.best.tot) : "—"], ["Босго", nfi(q.thr), "км"]];
      return [["Нийт зардал", M6(E.tot), "/сар"], ["Тогтмол (төв)", M6(E.fixed)], ["Үйлдвэр → төв", M6(E.inb)], ["Төв → бүс", M6(E.out)],
        ["Хангагдаагүй эрэлт", E.unmet > 0.5 ? `${nfi(E.unmet)} т/өдөр (${M6(E.pen)})` : "0"], ["Босго доторх эрэлт", pct(E.within, 0)], ["Дундаж зай", nf(E.avgd, 0), "км"],
        ["Оновчтойгоос", "+" + nf((E.tot / BS.best.tot - 1) * 100, 1), "%"]];
    },
    busy: () => false,
    snap: () => ({ seed, shown }),
    load(s) {
      const q = keep({ seed: 0, shown: 0 }, s), sd = Math.floor(fin(+q.seed)); if (!(sd >= 1 && sd <= 4294967295)) return;
      if (sd !== seed) regen(sd); shown = q.shown ? 1 : 0; K.settle(); draw();
    },
  };
};
M.net.model = { NW, gen: nwGen, dist: nwD, evaluate: nwEval, best: nwBest, cog: nwCog };

/* ======================= dock — буулгах тавцан [Д] =======================
   8 цаг (480 мин). Машин ≈ Пуассон(30) (seed), 10–26 палет. Товлоогүй машин — өглөөний оргилтой λ(t) ∝ 1 + 2.2·e^(−((t − 90)/55)²) (0…450 мин),
   товлосон (u_i < хувь) — 0…450 мин-д жигд слот. Машин бүрийн u, v, палет нь тусдаа урсгалаас (параметр өөрчлөгдөхөд ижил — CRN).
   Машин чөлөөт тавцанд (FIFO) 4 мин залгана → ачигч бүр хамгийн эрт ирсэн машины дараагийн палетыг 1.5 + 0.2 + 0.1·тавцан мин-д түр талбайд буулгана —
   ТАВЦАН + АЧИГЧ зэрэг эзлэгдэнэ; талбай (буулгаж буй палетыг оруулаад) дүүрвэл буулгалт зогсоно (БЛОКЛОЛТ). Байршуулах хүн палет бүрийг 2 мин-д талбайгаас авна.
   Сүүлийн палет буусны дараа 4 мин салгана. Үйлчилгээний хугацаа детерминист тул талбайг томруулахад эргэлт өсөхгүй (✓ монотон).
   Гаралт BIZ.des-тэй ижил хэлбэр: {cust, stat, sys, tl, at, unstable, T, tEnd, kinds, names}. 2T = 960 мин-д дуусаагүй бол «тогтворгүй». */
const DK = { T: 480, LAST: 450, DOCK: 4, UNL: 1.7, PUT: 2, MAXT: 960, PEN: 60000 };
function dkGen(seed) {
  const R = rx(seed), n = clamp(R.fork("n").pois(30), 18, 44), Ru = R.fork("sch"), Rv = R.fork("arr"), Rp = R.fork("plt");
  return Array.from({ length: n }, () => ({ u: Ru(), v: Rv(), p: Rp.int(10, 26) }));
}
const DKC = (() => { const c = [0]; for (let t = 1; t <= DK.LAST; t++) c.push(c[t - 1] + 1 + 2.2 * Math.exp(-(((t - 0.5 - 90) / 55) ** 2))); return c.map((v) => v / c[DK.LAST]); })();
const dkInv = (v) => { let a = 0, b = DK.LAST; while (b - a > 1) { const m = (a + b) >> 1; if (DKC[m] < v) a = m; else b = m; } return a + (v - DKC[a]) / Math.max(1e-12, DKC[b] - DKC[a]); };
function dkArr(raw, sch) {
  const s = raw.map((q, i) => (q.u < sch ? i : -1)).filter((i) => i >= 0).sort((a, b) => raw[a].v - raw[b].v || a - b), slot = new Array(raw.length).fill(-1);
  s.forEach((i, k) => { slot[i] = DK.LAST * (k + 0.5) / s.length; });
  return raw.map((q, i) => ({ id: i, tArr: slot[i] >= 0 ? slot[i] : dkInv(q.v), p: q.p, sch: slot[i] >= 0 })).sort((a, b) => a.tArr - b.tArr || a.id - b.id).map((q, k) => ({ ...q, id: k }));
}
function dkSim(raw, P) {
  const TR = dkArr(raw, P.sch), H = heap((a, b) => a.t - b.t || a.s - b.s); let seq = 0;
  const ev = (t, k, a, b) => H.push({ t, k, a, b, s: seq++ });
  const dock = Array.from({ length: P.c1 }, () => ({ tr: -1, ready: false, left: 0, inp: 0 })), fk = new Array(P.c2).fill(0), pu = new Array(P.cp).fill(0), dq = [];
  const tasks = [], puts = [], log = []; let stage = 0, res = 0, now = 0, moved = 0, blockT = 0, lastB = 0, blocked = false;
  TR.forEach((q) => { q.d = -1; q.tDock = NaN; q.tOut = NaN; q.tLast = NaN; ev(q.tArr, 0, q.id); });
  const rec = () => { const busyD = dock.filter((d) => d.tr >= 0).length;
    const blk = dock.some((d) => d.ready && d.left > 0) && stage + res >= P.cap && fk.some((f) => !f);
    if (blk !== blocked) { if (blocked) blockT += now - lastB; blocked = blk; lastB = now; }
    log.push([now, dq.length, busyD, stage, fk.filter(Boolean).length, pu.filter(Boolean).length]); };
  function go() {
    for (let d = 0; d < P.c1 && dq.length; d++) if (dock[d].tr < 0) { const id = dq.shift(), q = TR[id]; dock[d] = { tr: id, ready: false, left: q.p, inp: 0 }; q.d = d; q.tDock = now; ev(now + DK.DOCK, 1, d); }
    for (let f = 0; f < P.c2; f++) { if (fk[f]) continue; if (stage + res >= P.cap) break;
      let bd = -1; dock.forEach((x, d) => { if (x.tr >= 0 && x.ready && x.left > 0 && (bd < 0 || TR[x.tr].tArr < TR[dock[bd].tr].tArr)) bd = d; }); if (bd < 0) break;
      const x = dock[bd], dur = DK.UNL + 0.1 * bd; x.left--; x.inp++; res++; fk[f] = 1; tasks.push([f, bd, now, now + dur, x.tr]); ev(now + dur, 2, f, bd); }
    for (let k = 0; k < P.cp; k++) { if (pu[k] || stage <= 0) continue; stage--; pu[k] = 1; puts.push([k, now, now + DK.PUT]); ev(now + DK.PUT, 3, k); }
  }
  while (H.size()) {
    const e = H.pop(); if (e.t > DK.MAXT) break; now = e.t;
    if (e.k === 0) dq.push(e.a);
    else if (e.k === 1) dock[e.a].ready = true;
    else if (e.k === 2) { fk[e.a] = 0; res--; stage++; const x = dock[e.b]; x.inp--; if (x.left === 0 && x.inp === 0) { TR[x.tr].tLast = now; ev(now + DK.DOCK, 4, e.b); } }
    else if (e.k === 3) { pu[e.a] = 0; moved++; }
    else if (e.k === 4) { TR[dock[e.a].tr].tOut = now; dock[e.a] = { tr: -1, ready: false, left: 0, inp: 0 }; }
    go(); rec();
  }
  if (blocked) blockT += now - lastB;
  const tEnd = Math.max(DK.T, now), done = TR.filter((q) => Number.isFinite(q.tOut)), ta = done.map((q) => q.tOut - q.tArr).sort((a, b) => a - b), wq = done.map((q) => q.tDock - q.tArr).sort((a, b) => a - b);
  const q90 = (a) => (a.length ? a[Math.min(a.length - 1, Math.floor(0.9 * a.length))] : 0), at0 = (t) => { let a = 0, b = log.length - 1; if (b < 0 || t < log[0][0]) return [t, 0, 0, 0, 0, 0];
    while (a < b) { const m = (a + b + 1) >> 1; if (log[m][0] <= t + 1e-9) a = m; else b = m - 1; } return log[a]; };
  let area = 0, maxS = 0; for (let i = 0; i < log.length; i++) { const t1 = i + 1 < log.length ? log[i + 1][0] : tEnd; area += log[i][3] * (t1 - log[i][0]); maxS = Math.max(maxS, log[i][3]); }
  const dockBusy = sum(done.map((q) => q.tOut - q.tDock)), fkBusy = sum(tasks.map((x) => x[3] - x[2])), pal = sum(TR.map((q) => q.p)), unstable = done.length < TR.length;
  const st = (n, served, w, w9, util, c, mq) => ({ n, served, wq: w, wq90: w9, lq: 0, util, rho: util, maxQ: mq, c });
  return { cust: TR.map((q) => ({ id: q.id, k: q.sch ? 1 : 0, ci: 0, tArr: q.tArr, size: q.p, pat: 0, path: q.d >= 0 ? [{ s: "dock", srv: q.d, tq: q.tDock - q.tArr, ts: q.tDock, te: q.tOut }] : [],
      out: Number.isFinite(q.tOut) ? "done" : "open", tOut: q.tOut, tDock: q.tDock, tLast: q.tLast, d: q.d })),
    stat: { dock: st(TR.length, done.length, mean(wq), q90(wq), dockBusy / (P.c1 * tEnd), P.c1, Math.max(0, ...log.map((r) => r[1]))),
      fork: st(pal, tasks.length, 0, 0, fkBusy / (P.c2 * tEnd), P.c2, 0), put: st(pal, moved, 0, 0, puts.length * DK.PUT / (P.cp * tEnd), P.cp, 0) },
    sys: { n: TR.length, done: done.length, renege: 0, balk: 0, open: TR.length - done.length, w: mean(ta), w90: q90(ta), thr: moved / (tEnd / 60) },
    tl: (nm, step = 5) => { const o = []; for (let t = 0; t <= tEnd + 1e-9; t += step) { const r = at0(t); o.push(nm === "stage" ? [t, r[3], r[4]] : [t, r[1], r[2]]); } return o; },
    at: (t) => { const r = at0(t), srv = dock.map((_, d) => { const q = TR.find((z) => z.d === d && z.tDock <= t && !(z.tOut <= t)); return q ? q.id : -1; });
      return { q: { dock: TR.filter((q) => q.tArr <= t && !(q.tDock <= t)).map((q) => q.id) }, srv: { dock: srv }, n: r[1] + r[2], stage: r[3] }; },
    tasks, puts, TR, unstable, T: DK.T, tEnd, kinds: ["товлоогүй", "товлосон"], names: ["dock", "fork", "put"], pal, fill: area / tEnd / P.cap, maxS, block: blockT / tEnd,
    pen: sum(ta.map((v) => Math.max(0, v - 120) / 60)) * DK.PEN, ta };
}
const dkP = (p) => ({ c1: clamp(Math.round(fin(+p.c1, 3)), 1, 6), c2: clamp(Math.round(fin(+p.c2, 3)), 1, 5), cap: clamp(Math.round(fin(+p.cap, 40)), 20, 120),
  cp: clamp(Math.round(fin(+p.cp, 2)), 1, 8), sch: clamp(fin(+p.sch, 20), 0, 100) / 100 });

M.dock = (X, K, B) => {
  let seed = 1, raw = [], S = null, key = "", t = 0, run = false, gt = 0;
  const DX = (d) => -5.2 + 2.05 * d, DZ = -0.75, QX = (k) => 6.9 - 1.55 * (k % 5), QZ = (k) => 1.5 + 1.25 * Math.floor(k / 5), SX = (i) => -6.6 + 0.42 * (i % 18), SZ = (i) => -3.1 + 0.42 * (Math.floor(i / 18) % 3);
  const hm = (m) => { const v = 8 * 60 + Math.round(m); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`; };
  // 3D: агуулах (ард) — 6 тавцангийн хаалга, түр талбайн палет (1 хайрцаг = 1 палет, 2 давхар), тавиур; хашаа (урд) — тавцан дээрх ба дараалалд буй машин; ачигч; байршуулагч
  K.put(K.plate(16, 7.2, "#d5dce6"));
  K.put(B.zone(16, 2.85, "#e2e8f0", "Агуулах"), 0, Y0 + 0.01, -2.1); K.put(B.zone(16, 4.1, "#cbd5e1", "Хашаа"), 0, Y0 + 0.01, 1.45);
  K.put(B.zone(7.8, 1.4, "#fde68a", "Түр талбай"), -3.0, Y0 + 0.02, -2.65);
  [4.6, 6.6].forEach((x) => { const s = B.shelf({ w: 1.8, h: 1.6, levels: 3 }); K.put(s, x, Y0, -3.05); });
  const door = K.inst(K.boxGeo(), 6, { r: 0.6 }), dl = [0, 1, 2, 3, 4, 5].map((d) => { const m = K.text(`Т${d + 1}`, { h: 0.3, size: 48, color: "#0f172a", bg: "#ffffff" }); K.put(m, DX(d), Y0 + 0.85, DZ); return m; });
  const trk = Array.from({ length: 16 }, () => { const q = B.truck({ c: "#2563eb" }); K.put(q, 0, Y0, 0, 0, 0.95); q.g.visible = false; return q; });
  const fks = Array.from({ length: 5 }, (_, f) => { const q = B.forklift({ c: "#f59e0b" }); K.put(q, -7.3, Y0, -1.5 + 0.0 * f, 0, 0.6); q.g.visible = false; return q; });
  const pal = K.inst(K.boxGeo(), 120, { r: 0.7 }); for (let i = 0; i < 120; i++) pal.color(i, i % 2 ? "#c58b4b" : "#d6a461");
  const crew = B.crowd(8, { palette: ["#334155", "#16a34a"], v: 5 }); const more = K.text("+0", { h: 0.4, size: 56, color: "#b91c1c", bg: "#ffffff" }); K.put(more, 7.2, Y0 + 1.4, 3.1); more.visible = false;
  K.put(flat(K.text("сургалтын зохиомол өгөгдөл", { w: 2.6, size: 44, color: "#64748b" }), 0, 0, 0), -6.4, Y0 + 0.03, 3.3);
  function calc() { const P = dkP(X.p), k2 = JSON.stringify([seed, P]); if (k2 !== key) { key = k2; S = dkSim(raw, P); } t = clamp(t, 0, S.tEnd); return P; }
  function scene(P) {
    const A = S.at(t);
    for (let d = 0; d < 6; d++) { const on = d < P.c1, tr = on ? A.srv.dock[d] : -1;
      door.set(d, DX(d), Y0, DZ, 1.4, on ? 0.45 : 0.2, 0.3); door.color(d, !on ? "#cbd5e1" : tr >= 0 ? "#22c55e" : "#64748b"); dl[d].visible = on; }
    let k = 0; A.srv.dock.forEach((id, d) => { if (id < 0 || d >= P.c1) return; const q = S.TR[id], m = trk[k++], dn = S.tasks.filter((x) => x[4] === id && x[3] <= t).length;
      m.g.visible = true; m.g.position.set(DX(d), Y0, 0.35); m.g.rotation.y = -Math.PI / 2; m.load(1 - dn / q.p); });
    A.q.dock.forEach((id, j) => { if (j >= 10 || k >= trk.length) return; const m = trk[k++]; m.g.visible = true; m.g.position.set(QX(j), Y0, QZ(j)); m.g.rotation.y = Math.PI; m.load(1); });
    for (; k < trk.length; k++) trk[k].g.visible = false;
    const extra = A.q.dock.length - 10; more.visible = extra > 0; if (extra > 0) K.setText(more, `+${extra}`);
    const ns = Math.min(120, A.stage); for (let i = 0; i < 120; i++) { if (i < ns) pal.set(i, SX(i % 54), Y0 + 0.03 + 0.27 * Math.floor(i / 54), SZ(i % 54), 0.36, 0.25, 0.36); else pal.hide(i); }
    fks.forEach((m, f) => { if (f >= P.c2) { m.g.visible = false; return; } m.g.visible = true; const x = S.tasks.find((z) => z[0] === f && z[2] <= t && t < z[3]);
      if (!x) { m.g.position.set(-7.4, Y0, -1.6 + 0.55 * f); m.g.rotation.y = 0; m.lift(0.1); return; }
      const u = (t - x[2]) / (x[3] - x[2]), a = [DX(x[1]), -1.05], b = [SX((f * 7) % 18), -2.0], w = u < 0.5 ? u * 2 : 2 - u * 2;
      m.g.position.set(a[0] + (b[0] - a[0]) * w, Y0, a[1] + (b[1] - a[1]) * w); m.g.rotation.y = Math.atan2(-(b[1] - a[1]) * (u < 0.5 ? 1 : -1), (b[0] - a[0]) * (u < 0.5 ? 1 : -1)); m.lift(u < 0.5 ? 0.4 : 0.1); });
    for (let p = 0; p < 8; p++) { if (p >= P.cp) { crew.hide(p); continue; } const x = S.puts.find((z) => z[0] === p && z[1] <= t && t < z[2]);
      if (x) { const u = (t - x[1]) / (x[2] - x[1]); crew.set(p, u < 0.5 ? 4.2 + 0.6 * p : -2.5 + 0.5 * p, -2.3, 0, 1); } else crew.set(p, 2.6 + 0.4 * p, -1.7, 0, 0); }
  }
  function chart() {
    const st = Math.max(5, Math.ceil(S.tEnd / 105 / 5) * 5), q = S.tl("dock", st), s2 = S.tl("stage", st);
    X.chartCfg({ x: "Цаг (8:00-аас)", y: "Тоо", type: "line", xr: [0, S.tEnd / 60], lines: [{ y: dkP(X.p).cap, n: "Талбайн багтаамж", c: "#f59e0b" }],
      series: [{ n: "Хүлээж буй машин", c: "#dc2626" }, { n: "Талбайн палет", c: "#2563eb" }] });
    X.plotSet(0, q.map((r) => [+(r[0] / 60).toFixed(3), r[1]])); X.plotSet(1, s2.map((r) => [+(r[0] / 60).toFixed(3), r[1]]));
  }
  function ui(P) {
    K.ui(tb("Нөөцүүд (өдрийн дүн)", [tr("Машин / палет", `${S.sys.n} / ${nfi(S.pal)}`), tr("Товлосон машин", `${S.cust.filter((c) => c.k).length}`),
      tr(`Тавцан (${P.c1})`, pct(S.stat.dock.util, 0)), tr(`Ачигч (${P.c2})`, pct(S.stat.fork.util, 0)), tr(`Байршуулагч (${P.cp})`, pct(S.stat.put.util, 0)),
      tr("Талбай дүүрч буулгалт зогссон", pct(S.block, 0)), tr("Дараалал (хамгийн урт)", `${S.stat.dock.maxQ} машин`)]) + NOTE);
  }
  function verdict(P) {
    if (t < S.tEnd - 1e-9) return null;
    const u = [["тавцан", S.stat.dock.util], ["ачигч", S.stat.fork.util], ["байршуулагч", S.stat.put.util]].sort((a, b) => b[1] - a[1]);
    let why;
    if (S.block > 0.08) why = `өдрийн ${pct(S.block, 0)} хугацаанд түр талбай дүүрч буулгалт зогссон — байршуулагч (ашиглалт ${pct(S.stat.put.util, 0)}) талбайг суллаж амжаагүй; `
      + `ачигч ба тавцан сул зогсож машины эргэлт уртсав (блоклолт).`;
    else if (S.stat.dock.wq > 15) why = `машин тавцангийн өмнө дунджаар ${nf(S.stat.dock.wq, 0)} мин хүлээсэн — хамгийн ачаалалтай нь ${u[0][0]} (${pct(u[0][1], 0)}); `
      + `өглөөний оргилд ирэлт хүчин чадлаас давж дараалал үүссэн (товлолт ${pct(P.sch, 0)}).`;
    else why = `дараалал богино (дундаж ${nf(S.stat.dock.wq, 0)} мин): ${u[0][0]} ${pct(u[0][1], 0)} ашиглалттай ч оргилыг даасан — нөөц илүүдэлтэй байж магадгүй.`;
    return `<b>Өдөр дууслаа${S.unstable ? " — тогтворгүй" : ""}:</b> ${S.sys.done}/${S.sys.n} машин, эргэлт дундаж ${nf(S.sys.w, 0)} мин (p90 ${nf(S.sys.w90, 0)}), торгууль ${esc(money(S.pen))}.<br>`
      + `Палет/цаг ${nf(S.sys.thr, 1)}; тавцан ${pct(S.stat.dock.util, 0)}, ачигч ${pct(S.stat.fork.util, 0)}, талбайн дундаж дүүргэлт ${pct(S.fill, 0)}.<br><b>Яагаад:</b> ${why}`;
  }
  function draw() { const P = calc(); scene(P); chart(); ui(P); X.result(verdict(P)); }
  function regen(s) { seed = s; raw = dkGen(seed); key = ""; t = 0; run = false; }
  return {
    title: "Буулгах тавцан ба ачигчийн урсгал",
    goal: "Агуулахын буулгах хэсэгт ачааны машины ирэлт, <b>тавцан, ачигч, түр талбай, байршуулагчийн</b> тоог тохируулж машины эргэлт, торгууль, палетын урсгалыг тэнцвэржүүлнэ.",
    kit: ["6 тавцангийн хаалга, дараалалд буй машин", "Ачигч (тавцан ↔ түр талбай)", "Түр талбайн палет, тавиур, байршуулагч", "Дараалал ба талбайн графикт"],
    theory: "<p><b>Хоёр нөөцийг зэрэг эзлэх:</b> палет буулгахад тавцан дээрх машин БА чөлөөт ачигч хоёулаа хэрэгтэй — нэг нь хүрэлцэхгүй бол нөгөө нь сул зогсоно.</p>"
      + "<p><b>Блоклолт:</b> түр талбай (буулгаж буй палетыг оруулаад) дүүрвэл ачигч зогсоно; талбайг байршуулагч 2 мин/палет хурдаар суллана. "
      + "Иймээс талбайн багтаамж, байршуулагчийн тоо машины эргэлтэд нөлөөлнө.</p>"
      + "<p><b>Ирэлт:</b> товлоогүй машин өглөөний оргилтой (λ(t) ∝ 1 + 2.2·e<sup>−((t − 90)/55)²</sup>); товлосон хувь өсөх тусам ирэлт жигдэрнэ. "
      + "Ачаалал ρ = λ·E[S]/c ≥ 1 бол дараалал өдрийн турш өснө — 2T-д дуусаагүй бол «тогтворгүй».</p>"
      + "<p><b>Эргэлт</b> = гарах − ирэх; 2 цагаас хэтэрсэн цаг бүрд 60 мянга ₮ торгууль. Хувилбаруудыг ижил seed-ээр (common random numbers) харьцуулна.</p>",
    steps: ["Тавцан, ачигч, талбай, байршуулагчийн тоог тохируулна.", "«Өдрийг тоглуулах» дарж дараалал ба талбайн дүүргэлтийг ажиглана.",
      "«Хувилбарыг хүснэгтэд» дарж үр дүнгээ тэмдэглэнэ.", "Талбайг томруулж эсвэл байршуулагч нэмж блоклолт хэрхэн арилахыг харьцуулна.",
      "Товлолтын хувийг өсгөж өглөөний оргил хэрхэн тэгшрэхийг ажиглана.", "«Шинэ өдөр»-өөр өөр ирэлтэд шалгана."],
    params: [{ k: "c1", n: "Тавцан", min: 1, max: 6, step: 1, v: 3 }, { k: "c2", n: "Ачигч", min: 1, max: 5, step: 1, v: 3 },
      { k: "cap", n: "Түр талбайн багтаамж", u: "палет", min: 20, max: 120, step: 10, v: 40 }, { k: "cp", n: "Байршуулах хүн", min: 1, max: 8, step: 1, v: 2 },
      { k: "sch", n: "Цаг товлосон машин", u: "%", min: 0, max: 100, step: 10, v: 20 }],
    actions: [{ k: "run", n: "Өдрийг тоглуулах", icon: "play", pri: true }, { k: "skip", n: "Төгсгөл рүү", icon: "zap" }, { k: "add", n: "Хувилбарыг хүснэгтэд", icon: "plus" },
      { k: "new", n: "Шинэ өдөр", icon: "shuffle" }],
    chart: { x: "Цаг (8:00-аас)", y: "Тоо", type: "line", series: [{ n: "Хүлээж буй машин", c: "#dc2626" }, { n: "Талбайн палет", c: "#2563eb" }] },
    cols: ["Тавцан", "Ачигч", "Талбай", "Байршуулагч", "Товлосон, %", "Эргэлт, мин", "p90, мин", "Торгууль, мян₮", "Палет/цаг", "Блоклолт, %"],
    view: B.stage(16, 7.4, { h: 3.4 }),
    reset() { regen(seed0()); draw(); },
    onParam(k) { draw(); X.step(k === "cap" || k === "cp" ? 3 : k === "sch" ? 4 : 0); },
    onAction(k) {
      if (k === "run") { calc(); if (run) { run = false; return; } if (t >= S.tEnd - 1e-9) t = 0; run = true; X.step(1); }
      else if (k === "skip") { calc(); t = S.tEnd; run = false; draw(); X.step(1); }
      else if (k === "add") { const P = calc(); X.row([P.c1, P.c2, P.cap, P.cp, Math.round(P.sch * 100), Math.round(S.sys.w), Math.round(S.sys.w90), Math.round(S.pen / 1000),
        +S.sys.thr.toFixed(1), Math.round(S.block * 100)]); X.step(2); }
      else if (k === "new") { regen(seed0()); X.clearRows(); draw(); X.step(5); }
    },
    tick(dt) {
      if (!S || !run) return; t += dt * S.tEnd / 30;
      if (t >= S.tEnd) { t = S.tEnd; run = false; draw(); X.note(`Өдөр дууслаа: эргэлт дундаж ${nf(S.sys.w, 0)} мин`); return; }
      if ((gt += dt) > 0.1) { gt = 0; scene(dkP(X.p)); }
    },
    read() {
      calc(); const A = S.at(t);
      return [["Цаг", `${hm(t)} (${hm(S.tEnd)} хүртэл)`], ["Машины эргэлт дундаж / p90", `${nf(S.sys.w, 0)} / ${nf(S.sys.w90, 0)}`, "мин"], ["2 цагаас хэтэрсэн торгууль", money(S.pen)],
        ["Тавцан / ачигчийн ашиглалт", `${pct(S.stat.dock.util, 0)} / ${pct(S.stat.fork.util, 0)}`], ["Талбайн дүүргэлт дундаж / их", `${pct(S.fill, 0)} / ${pct(S.maxS / dkP(X.p).cap, 0)}`],
        ["Палет/цаг", nf(S.sys.thr, 1)], ["Одоо: дараалал / талбай", `${A.q.dock.length} машин / ${A.stage} палет`],
        ["Төлөв", S.unstable ? `тогтворгүй — ${S.sys.open} машин үлдсэн` : "тогтвортой"]];
    },
    busy: () => run,
    snap: () => ({ seed, t: +t.toFixed(3), run: run ? 1 : 0 }),
    load(s) {
      const q = keep({ seed: 0, t: 0, run: 0 }, s), sd = Math.floor(fin(+q.seed)); if (!(sd >= 1 && sd <= 4294967295)) return;
      if (sd !== seed) regen(sd); calc(); t = clamp(fin(+q.t), 0, S.tEnd); run = !!q.run && t < S.tEnd; K.settle(); draw();
    },
  };
};
M.dock.model = { DK, gen: dkGen, arr: dkArr, sim: dkSim, params: dkP };

BIZ.engine("opm", M);
})();
