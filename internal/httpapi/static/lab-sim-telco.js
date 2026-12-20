/* surgalt.mn — лабораторийн хөдөлгүүр «telco» (Мэдээлэл холбооны сүлжээний инженерчлэл). Нийтлэг kit: lab-sim-itk.js (SGLabKit); гэрээ — lab.js-ийн эхэнд.
   net    — хандалт/нэгтгэл/цөм сүлжээ, дуудлагын урсгалын дискрет-үйл явдлын симуляц, Erlang B, сувгийн багцын хэмжээ, нөөц чиглэл
   fiber  — ITU-T G.652 шилэн кабель: дотоод бүрэн ойлт, унтралт, дисперс, чадлын төсөв, OTDR рефлектограмм, далд гэмтэл оношлох
   digi   — OOK/FSK/PSK/QAM цэгэн диаграмм, AWGN суваг, Монте-Карло BER, Шенноны хязгаар, хүлээн авагчийн гажуудал оношлох
   dsp    — дискретчлэл, алиасинг, квантчлал (SQNR), цонх, FFT, FIR/IIR шүүлтүүр, далд шуугианы жинхэнэ давтамжийг олох
   modem  — мушгиа хос утас: шугамын код, нүдэн диаграмм, тэгшлэгч, хурд тохиролцоо, Хаммингийн код, завсарлуулалт
   core5  — 5G цөм (3GPP TS 23.501/23.502): бүртгэл, PDU сесс, сүлжээний зүсэлт, саатлын төсөв, дохиоллын алдаа оношлох
   switch — Клосын 3 шатлалт (S-S-S) ба T-S-T холболтын талбай, дотоод блоклолт (Ли, Клос), хэлхээ ба пакет холболтын харьцуулалт
   voip   — SIP (RFC 3261) дуудлага, RTP, хэлбэлзлийн буфер, E-загвар (ITU-T G.107) → R, MOS
   sat    — GEO/MEO/LEO тойрог зам, антен чиглүүлэлт, налуу зай, шугамын төсөв, DVB-S2 горим, бороо
   qos    — DSCP ангилал, токен сав, FIFO/PQ/WFQ/LLQ дараалал, ангилал бүрийн саатал ба алдагдал
   Горим бүр M.<нэр> = (X, K, sub) => инстанс. Горим бүрийн эхэнд гар тооцоотой тулгасан тоон шалгалт бий. */
(() => {
"use strict";
const KIT = window.SGLabKit; if (!KIT) return;
const { TAU, rng, seed0, nf, nfi, si, dur, clamp, lerp, ease, fin, mixc, ramp, tx, rr, panel, pill, meter, arrow, plot, bars, table, code, gate, keep, pack } = KIT;
const M = {};

/* ---------- энэ файлын нийтлэг туслахууд ---------- */
const lg = Math.log10, dB = (x) => 10 * lg(Math.max(x, 1e-30)), un = (d) => 10 ** (d / 10), sup = (n) => `10<sup>${n}</sup>`;
const CV = 299792.458; // гэрлийн хурд, км/с
// erfc (Numerical Recipes, харьцангуй алдаа < 1.2e-7) ба Гауссын сүүл Q(x)
const erfc = (x) => { const z = Math.abs(x), t = 1 / (1 + 0.5 * z), r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? r : 2 - r; };
const Qf = (x) => 0.5 * erfc(x / Math.SQRT2);
// Erlang B: B(0) = 1, B(n) = A·B(n−1) / (n + A·B(n−1))
const erlB = (A, N) => { let b = 1; for (let n = 1; n <= N; n++) b = A * b / (n + A * b); return b; };
// radix-2 FFT (re, im — газар дээр нь); inv — урвуу (масштабтай)
function fft(re, im, inv) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let q = re[i]; re[i] = re[j]; re[j] = q; q = im[i]; im[i] = im[j]; im[j] = q; } }
  for (let l = 2; l <= n; l <<= 1) { const a = (inv ? 1 : -1) * TAU / l, wr = Math.cos(a), wi = Math.sin(a), h = l >> 1; for (let i = 0; i < n; i += l) { let cr = 1, ci = 0; for (let k = 0; k < h; k++) { const p = i + k, q = p + h, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
// самбарын «нэр … утга» мөрүүд: [[нэр, утга, өнгө?], …]
const kv = (c, x, y, w, rh, L, s = 32) => L.forEach(([n, v, hex], i) => { const yy = y + rh * (i + 0.5); if (i) { c.fillStyle = "#e2e8f0"; c.fillRect(x, y + rh * i - 1, w, 2); } tx(c, n, x, yy, { s, w: 600, c: "#475569", max: w * 0.62 }); tx(c, String(v).replace(/-(?=\d)/g, "−"), x + w, yy, { s: s * 1.06, w: 800, a: "right", c: hex || "#0f172a", max: w * 0.5 }); });
// шинжлэх ухааны бичлэг: 2.4·10⁻³ (BER, магадлал)
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", sci = (v, d = 1) => { if (!Number.isFinite(v)) return "—"; if (v === 0) return "0"; let e = Math.floor(lg(Math.abs(v))), m = (v / 10 ** e).toFixed(d); if (Math.abs(+m) >= 10) { e++; m = (v / 10 ** e).toFixed(d); } return e === 0 ? m : `${m}·10${e < 0 ? "⁻" : ""}${String(Math.abs(e)).replace(/\d/g, (c) => SUP[+c])}`; };
const pe = (v) => v < 1e-12 ? "< 10⁻¹²" : sci(v); // битийн алдаа: хэмжигдэхгүй бага утга
const mns = (v) => String(v).replace(/-(?=\d)/g, "−");
const okc = (b) => b ? "#16a34a" : "#dc2626";
const verdict = (ok, h) => `<b style="color:${ok ? "#15803d" : "#b91c1c"}">${ok ? "Тэнцсэн" : "Тэнцээгүй"}.</b> ${mns(h)}`;
const VIEW = (K, o = {}) => K.view(Object.assign({ w: 14.4, h: 7.4, target: [0, 2.35, 0], dir: [0, 0.42, 1] }, o));
const BL = { w: 6.7, h: 3.3, y: 2.8, at: [-3.6, 0, -3.25] }, BR = { w: 6.7, h: 3.3, y: 2.8, at: [3.6, 0, -3.25] }; // канвас 900 × 443 px
// нэртэй тоног төхөөрөмжийн шүүгээ (HTML шошгогүй: нэр нь урд талд нь бичээстэй)
const cab = (K, name, c = "#2563eb", w = 1.15, h = 0.95, d = 0.8) => {
  const t = K.text(name, { h: Math.min(0.34, w * 1.25 / Math.max(3, name.length)), size: 60, color: "#ffffff" }); t.position.set(0, h * 0.62, d / 2 + 0.015);
  const l = [0, 1, 2].map((i) => K.led(-w * 0.3 + i * 0.16, h * 0.2, d / 2 + 0.01, 0.035)), g = K.group(K.sculpt(`cab|${c}|${w}|${h}|${d}`, (s) => { s.rbox(w, h, d, 0.05, 0, 0, 0, c).box(w * 0.86, 0.02, 0.02, 0, h * 0.36, d / 2, "#e2e8f0"); for (let i = 0; i < 4; i++) s.box(0.04, h * 0.14, 0.02, w * 0.12 + i * 0.09, h * 0.13, d / 2, "#0f172a"); }), t, ...l);
  return { g, w, h, led(s, i) { l.forEach((q, k) => { if (i == null || i === k) q.state(s); }); } };
};

/* ======================= net — холбооны сүлжээний бүтэц, Эрлангийн томьёо ======================= */
/* Шалгалт: 400 захиалагч × 50 мЭ = 20 Э, N = 30 → B = 0.846 % (Erlang B хүснэгт: N = 30, 1 % → 20.3 Э). Лаборатори: «Онолын B» 0.85 %.
   Хоёр тусдаа багц 2 × 15 суваг, тус бүр 10 Э → B(10, 15) = 3.65 %; нэг нь тасарвал халилттай үед B(20, 15) = 33.0 %. */
M.net = (X, K) => {
  const st = { cut: false, t: 0, off: 0, lost: 0, busyT: 0, occ: "", hist: [] };
  const MAX = 60, AREA = [["Айл өрх", 0.5, "#38bdf8"], ["Байгууллага", 0.3, "#f59e0b"], ["Гар утас", 0.2, "#a78bfa"]], GOS = [["0.001", "0.1 %"], ["0.01", "1 %"], ["0.02", "2 %"], ["0.05", "5 %"]];
  const occ = new Uint8Array(MAX), hist = new Float64Array(MAX + 1); let N = 30, topo = "tree", A = 20, n = 0, run = false;

  /* ---- тайз: хандалт → нэгтгэл → сувгийн багц → цөм ---- */
  K.put(K.plate(14.4, 6.2, "#cbd5e1", { grid: 12 }));
  const G = K.graph({ v: 6, r: 0.045, c: "#64748b" }), zA = [-2, 0, 2];
  G.node("s0", { at: [-6.3, 0.12, zA[0]], model: K.house(), s: 0.8, ay: 0.3 }); G.node("s1", { at: [-6.3, 0.12, zA[1]], model: K.building({ floors: 4, w: 1.1, d: 0.8 }), s: 0.85, ay: 0.3 }); G.node("s2", { at: [-6.3, 0.12, zA[2]], model: K.tower({ h: 2 }), ay: 0.3 });
  AREA.forEach(([nm, , c], i) => { G.node("a" + i, { at: [-4.1, 0.12, zA[i]], model: K.switch({ ports: 5, w: 1.1, c: ["#0369a1", "#b45309", "#6d28d9"][i] }), tag: "Хандалтын зангилаа — " + nm }); G.link("s" + i, "a" + i, { c, r: 0.035 }); });
  G.node("g0", { at: [-1.7, 0.12, -1.2], model: K.router({ c: "#0f766e" }), s: 0.85, tag: "Нэгтгэлийн зангилаа 1" }); G.node("g1", { at: [-1.7, 0.12, 1.2], model: K.router({ c: "#0f766e" }), s: 0.85, tag: "Нэгтгэлийн зангилаа 2" });
  G.node("c0", { at: [4.75, 0.12, -1.2], model: cab(K, "Цөм 1", "#1d4ed8", 1.2, 1.25) }); G.node("c1", { at: [4.75, 0.12, 1.2], model: cab(K, "Цөм 2", "#1d4ed8", 1.2, 1.25) });
  G.node("ims", { at: [6.4, 0.12, 0], model: K.cloud({ c: "#93c5fd" }), s: 0.62, tag: "IMS / PSTN / Интернэт" }); G.link("c0", "ims"); G.link("c1", "ims"); G.link("c0", "c1");
  for (let i = 0; i < 3; i++) { G.link("a" + i, "g0"); G.link("a" + i, "g1"); }
  const via = [-1.2, 1.2].map((z) => [[-0.75, 1.12, z], [3.75, 1.12, z]]), tr = [0, 1].map((i) => G.link("g" + i, "c" + i, { r: 0.06, c: "#0f766e", via: via[i] }));
  const slots = K.inst(K.boxGeo(), MAX), beds = [0, 1].map(() => K.put(K.plate(4.5, 1.15, "#1e293b", { h: 0.1 }))), capT = [0, 1].map((i) => { const t = K.text("Багц " + (i + 1), { h: 0.26, size: 52, color: "#0f172a" }); t.rotation.x = -Math.PI / 2; K.root.add(t); return t; });
  X.tag(slots.mesh, "Сувгийн багц: өндөр, өнгөтэй = эзлэгдсэн суваг");
  const lb = K.label("", [1.5, 1.75, 0]);
  const slotAt = (i) => { if (topo === "tree") { const r = Math.floor(i / 15); return [-0.35 + (i % 15) * 0.265, 0.22, -0.48 + r * 0.32]; } const g = i < N / 2 ? 0 : 1, k = g ? i - N / 2 : i, r = Math.floor(k / 15); return [-0.35 + (k % 15) * 0.265, 0.22, (g ? 1.2 : -1.2) + (r - 0.5) * 0.36]; };
  const dead = (i) => st.cut && (topo === "tree" || i < N / 2);
  const paint = (i) => { const [x, y, z] = slotAt(i); if (i >= N) return slots.hide(i); const b = occ[i]; slots.set(i, x, y, z, 0.17, b ? 0.62 : 0.12, 0.22); slots.color(i, dead(i) ? "#7f1d1d" : b ? AREA[b - 1][2] : "#64748b"); };
  const layout = () => {
    const tree = topo === "tree"; G.nodes.g1.g.visible = !tree; for (let i = 0; i < 3; i++) G.l("a" + i, "g1").g.visible = !tree; tr[1].g.visible = !tree; via[0].forEach((p) => { p[2] = tree ? 0 : -1.2; }); G.nodes.g0.move([-1.7, 0.12, tree ? 0 : -1.2]); G.nodes.c0.move([4.75, 0.12, tree ? 0 : -1.2]); G.nodes.c1.g.visible = !tree; G.l("c1", "ims").g.visible = G.l("c0", "c1").g.visible = !tree;
    beds[0].position.set(1.5, 0.12, tree ? 0 : -1.2); beds[0].scale.z = tree ? 1.35 : 1; beds[1].visible = capT[1].visible = !tree; beds[1].position.set(1.5, 0.12, 1.2); capT[0].position.set(1.5, tree ? 0.14 : 0.23, tree ? 1.02 : -0.77); capT[1].position.set(1.5, 0.23, 1.63); K.setText(capT[0], tree ? "Сувгийн багц" : "Багц 1", { color: tree ? "#0f172a" : "#f8fafc" }); K.setText(capT[1], "Багц 2", { color: "#f8fafc" });
    tr[0].set({ on: !st.cut }); for (let i = 0; i < MAX; i++) paint(i);
  };

  /* ---- загвар ---- */
  const theory = (a = A, m = N, tp = topo, cut = st.cut) => tp === "tree" ? (cut ? 1 : erlB(a, m)) : tp === "split" ? (cut ? 0.5 + 0.5 * erlB(a / 2, m / 2) : erlB(a / 2, m / 2)) : erlB(a, cut ? m / 2 : m);
  const dist = (a, m) => { const p = [1]; let s = 1; for (let k = 1; k <= m; k++) { p[k] = p[k - 1] * a / k; s += p[k]; } return p.map((v) => v / s); };
  const occDist = () => { if (topo === "tree") return st.cut ? [1] : dist(A, N); if (topo === "over") return dist(A, st.cut ? N / 2 : N); const d = dist(A / 2, N / 2); if (st.cut) return d; const r = new Array(N + 1).fill(0); d.forEach((p, i) => d.forEach((q, j) => { r[i + j] += p * q; })); return r; };
  const freeIn = (g) => { if (topo === "tree") { if (st.cut) return -1; for (let i = 0; i < N; i++) if (!occ[i]) return i; return -1; } if (g === 0 && st.cut) return -1; const a = g ? N / 2 : 0, b = g ? N : N / 2; for (let i = a; i < b; i++) if (!occ[i]) return i; return -1; };
  // dtMin минутыг гүйцэтгэнэ: Пуассоны ирэлт λ = A/h, илтгэгч үргэлжлэл h (экспоненциал хугацаатай Марковын процесс)
  function advance(min, vis) {
    const h = X.p.h / 60, lam = A / h; let left = min, guard = 0;
    while (guard++ < 400000) {
      const rate = lam + n / h, d = -Math.log(1 - Math.random()) / rate; if (d >= left) { st.t += left; st.busyT += n * left; hist[n] += left; break; }
      left -= d; st.t += d; st.busyT += n * d; hist[n] += d;
      if (Math.random() * rate < lam) {
        const u = Math.random(), ar = u < 0.5 ? 0 : u < 0.8 ? 1 : 2; let g = topo === "tree" ? 0 : Math.random() < 0.5 ? 0 : 1, i = freeIn(g); if (i < 0 && topo === "over") { g = 1 - g; i = freeIn(g); }
        st.off++; if (i < 0) st.lost++; else { occ[i] = ar + 1; n++; if (vis) paint(i); }
        if (vis && G.n < 26) G.send(i < 0 ? ["s" + ar, "a" + ar, "g" + g] : ["s" + ar, "a" + ar, "g" + g, "c" + g, "ims"], { c: i < 0 ? "err" : AREA[ar][2], size: 0.26, shape: "ball", lost: i < 0 ? 0.93 : undefined });
      } else { let k = Math.floor(Math.random() * n); for (let i = 0; i < N; i++) if (occ[i] && k-- === 0) { occ[i] = 0; n--; if (vis) paint(i); break; } }
    }
  }
  const B = () => st.off ? st.lost / st.off : 0;
  const zero = () => { st.t = st.off = st.lost = st.busyT = 0; hist.fill(0); };

  /* ---- самбар ---- */
  const bL = K.board({ ...BL, title: "Зэрэг эзлэгдсэн сувгийн тархалт", hz: 3, draw(c, W, H) {
    const y = panel(c, 8, 8, W - 16, H - 16, { t: "Зэрэг эзлэгдсэн суваг", sub: `n = ${n} / ${N}`, s: 34 }), T = st.t || 1, d = occDist(), top = Math.min(N, Math.ceil(A + 5 * Math.sqrt(A) + 2));
    plot(c, 14, y - 6, W - 34, H - y - 12, [{ pts: Array.from({ length: top + 1 }, (_, k) => [k, hist[k] / T]), c: "#0ea5e9", w: 5, fill: true, n: "Хэмжсэн" }, { pts: d.slice(0, top + 1).map((p, k) => [k, p]), c: "#f97316", w: 4, dash: [10, 7], n: "Эрлангийн тархалт" }], { xr: [0, top], s: 26, xl: "Эзлэгдсэн суваг n", yf: (v) => nf(v, 2) }); } });
  const bR = K.board({ ...BR, title: "Сувгийн тоо ба блоклолт", hz: 3, draw(c, W, H) {
    const y = panel(c, 8, 8, W - 16, H - 16, { t: "Блоклолт B(A, N)", sub: `A = ${nf(A, 1)} Э`, s: 34 }), g = +X.p.gos, P = (f) => { const r = []; for (let m = 6; m <= MAX; m += 2) r.push([m, Math.max(1e-5, f(m))]); return r; }, m = B();
    plot(c, 14, y - 6, W - 34, H - y - 12, [{ pts: P((q) => erlB(A, q)), c: "#2563eb" }, { pts: P((q) => erlB(A / 2, q / 2)), c: "#e11d48", dash: [10, 7] }, { pts: [[N, Math.max(1e-5, theory())]], line: false, dots: 11, c: "#16a34a" }], { logy: true, yr: [1e-4, 1], xr: [6, MAX], s: 26, xl: "Суваг N", lines: [{ y: g, n: "GoS " + nf(g * 100, 1) + " %" }], yf: (v) => v >= 0.01 ? v * 100 + "%" : nf(v * 100, 2) + "%", over(sx, sy) { tx(c, "— Нэг багц", sx(60), sy(0.5), { s: 26, w: 700, a: "right", c: "#2563eb", halo: "#fff" }); tx(c, "- - 2 тусдаа багц", sx(60), sy(0.09), { s: 26, w: 700, a: "right", c: "#e11d48", halo: "#fff" }); if (st.off > 30) tx(c, "Хэмжсэн: " + nf(m * 100, 2) + " %", sx(8), sy(2.2e-4), { s: 28, c: "#15803d", halo: "#fff" }); } }); } });

  const curve = () => { const r = []; for (let m = 6; m <= MAX; m += 2) r.push([m, Math.max(1e-5, theory(A, m)) * 100]); X.plotSet(0, r); };
  function setup(keepData) {
    const t0 = topo; topo = X.p.topo; N = clamp(Math.round(X.p.N / 2) * 2, 6, MAX); A = X.p.subs * X.p.a / 1000; if (!keepData) zero(); if (t0 !== topo) G.clear();
    if (topo === "tree" ? st.cut : false) occ.fill(0); for (let i = 0; i < MAX; i++) if (i >= N || dead(i)) occ[i] = 0; n = occ.reduce((s, v) => s + (v ? 1 : 0), 0); layout(); curve(); X.chartCfg({ lines: [{ y: +X.p.gos * 100, n: "GoS", c: "#dc2626" }] }); bL.dirty(); bR.dirty();
  }
  function record() {
    advance(1200, false); for (let i = 0; i < MAX; i++) paint(i); const m = B(), b = theory(), g = +X.p.gos, nm = { tree: "Мод", split: "2 багц", over: "Халилттай" }[topo];
    X.plot(1, N, m * 100); X.row([nm + (st.cut ? " (тасарсан)" : ""), nf(A, 1), N, nf(b * 100, 2), nf(m * 100, 2), nf(A * (1 - b) / N * 100, 0)]); X.step(1); if (topo !== "tree") X.step(3); if (st.cut) X.step(4);
    const need = (() => { for (let q = 2; q <= 400; q += 2) if (theory(A, q) <= g) return q; return 0; })(), ok = b <= g, tight = ok && need && N <= need + 2;
    X.result(verdict(ok, `A = ${nf(A, 1)} Э, N = ${N}: онол B = ${nf(b * 100, 2)} %, ${nfi(st.off)} дуудлагын хэмжилт ${nf(m * 100, 2)} %, шаардлага ${nf(g * 100, 1)} %. ` + (st.cut && topo !== "over" ? "Халилтгүй бүтэцтэй тул тасарсан чиглэлийн дуудлага бүгд алдагдаж байна." : ok ? (tight ? `Сувгийн тоо хэмнэлттэй (хамгийн бага нь ${need}).` : `Илүүдэл сувагтай: ${need} суваг хүрэлцэнэ.`) : need ? `Доод тал нь ${need} суваг хэрэгтэй.` : "Энэ бүтцээр шаардлага хангах боломжгүй.")));
    if (ok) X.step(2); bL.dirty(); bR.dirty();
  }
  const g4 = gate(4);
  return {
    title: "Холбооны сүлжээний бүтэц, сувгийн багц",
    goal: "Гурван бүсийн дуудлагын ачааллыг <b>Эрлангаар</b> тооцож, нэгтгэл–цөмийн хоорондох <b>сувгийн багцын хэмжээг</b> блоклолтын шаардлагад (GoS) тааруулах, чиглэл тасрахад тэсвэртэй бүтцийг сонгох.",
    theory: "<p>Ачаалал: <b>A = λ · h</b> (Э) — нэгж хугацаанд ирэх дуудлага × дундаж үргэлжлэл. Нэг захиалагчийн их ачааллын цагийн ачаалал 20–100 мЭ.</p><p><b>Эрланг B</b> (дараалалгүй, алдагдалтай систем): B(0) = 1, <b>B(n) = A·B(n−1) / (n + A·B(n−1))</b>. Энэ нь дуудлага бүх суваг завгүй үед ирж блоклогдох магадлал.</p><p>Сувгийн ашиглалт: ρ = A(1 − B) / N. Нэг том багц ижил B-д жижиг хоёр багцаас өндөр ашиглалттай (<b>багцын үр ашиг</b>).</p><p><b>2 тусдаа багц</b>: тус бүр A/2, N/2 → B илүү. <b>Халилттай</b> (overflow): эхний багц дүүрэхэд нөгөө рүү шилжинэ → нэг багцтай адил B, дээр нь чиглэл тасрахад тал нь амьд үлдэнэ.</p><p>Нэг E1 (ITU-T G.704) = 30 ярианы суваг.</p>",
    steps: ["«Ажиллуулах» дарж дуудлага суваг эзлэх, блоклогдохыг ажиглана.", "«20 цаг хэмжих»-ээр блоклолтыг хэмжиж Эрланг B-тэй тулгана.", "N-ийг өөрчилж GoS хангах хамгийн цөөн сувгийг олно.", "Бүтцийг «2 тусдаа багц», «Халилттай» болгож ижил N-д B-г харьцуулна.", "«Чиглэл тасрах»-ыг дарж бүтэц бүрийн тэсвэрийг хэмжинэ."],
    kit: ["Хандалтын 3 зангилаа (айл, байгууллага, гар утас)", "Нэгтгэлийн 2 чиглүүлэгч", "Сувгийн багц (6–60 суваг)", "Цөм сүлжээний 2 зангилаа, IMS", "Блоклолтын тоолуур"],
    params: [
      { k: "subs", n: "Захиалагчийн тоо", min: 100, max: 1000, step: 20, v: 400 }, { k: "a", n: "Нэг захиалагчийн ачаалал", u: "мЭ", min: 20, max: 100, step: 5, v: 50 }, { k: "h", n: "Дундаж ярианы үргэлжлэл", u: "с", min: 60, max: 300, step: 10, v: 120 },
      { k: "N", n: "Нийт суваг N", min: 6, max: MAX, step: 2, v: 24 }, { k: "topo", n: "Нэгтгэл–цөмийн бүтэц", opts: [["tree", "Мод — нэг багц"], ["split", "2 тусдаа багц (ачаалал хуваах)"], ["over", "2 багц, халилттай"]], v: "tree" }, { k: "gos", n: "Зөвшөөрөх блоклолт (GoS)", opts: GOS, v: "0.01" }, { k: "sp", n: "Загварын хурд", u: "мин/с", min: 0.5, max: 10, step: 0.5, v: 2 },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", icon: "play", pri: true }, { k: "rec", n: "20 цаг хэмжих", icon: "rec" }, { k: "cut", n: "Чиглэл тасрах", icon: "bolt" }, { k: "zero", n: "Тоолуур тэглэх", icon: "reset" }],
    chart: { x: "Суваг N", y: "Блоклолт B, %", type: "both", logy: true, series: [{ n: "Эрланг B (одоогийн бүтэц)", c: "#2563eb" }, { n: "Хэмжсэн", c: "#f97316" }] },
    cols: ["Бүтэц", "A, Э", "N", "Онол B, %", "Хэмжсэн B, %", "Ашиглалт, %"],
    view: VIEW(K),
    reset() { st.cut = false; run = false; occ.fill(0); zero(); setup(); X.act("cut", { n: "Чиглэл тасрах" }); let k = Math.min(N, Math.round(A * 0.8)); for (let i = 0; i < k; i++) { const j = (i * 7) % N; if (!occ[j]) { occ[j] = 1 + (i % 10 < 5 ? 0 : i % 10 < 8 ? 1 : 2); n++; } } for (let i = 0; i < MAX; i++) paint(i); },
    onParam(k) { if (k !== "sp") setup(); },
    onAction(k) {
      if (k === "run") { run = !run; if (run) X.step(0); X.act("run", { n: run ? "Түр зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play" }); }
      else if (k === "rec") record(); else if (k === "cut") { st.cut = !st.cut; setup(); X.act("cut", { n: st.cut ? "Чиглэл сэргээх" : "Чиглэл тасрах" }); } else { zero(); bL.dirty(); bR.dirty(); X.result(null); }
    },
    tick(dt) { if (run) advance(dt * X.p.sp, true); lb.set(dead(0) && topo === "tree" ? "Чиглэл тасарсан" : `${n} / ${N} суваг завгүй`).hot(n >= (st.cut && topo !== "tree" ? N / 2 : N)); if (run && g4(dt)) { bL.dirty(); bR.dirty(); } },
    busy: () => run,
    read: () => [["Ачаалал A", nf(A, 1), "Э"], ["Онолын B", nf(theory() * 100, 2), "%"], ["Хэмжсэн B", st.off ? nf(B() * 100, 2) : "—", "%"], ["Дуудлага / блоклогдсон", `${nfi(st.off)} / ${nfi(st.lost)}`], ["Сувгийн ашиглалт", nf(A * (1 - theory()) / N * 100, 0), "%"], ["Загварын хугацаа", nf(st.t / 60, 1), "цаг"]],
    snap: () => pack({ ...st, occ: Array.from(occ).join(""), hist: Array.from(hist).map((v) => Math.round(v * 10) / 10), run: run ? 1 : 0 }),
    load(s) { keep(st, s); occ.fill(0); for (let i = 0; i < MAX; i++) occ[i] = clamp(+String(st.occ)[i] || 0, 0, 3); hist.fill(0); st.hist.forEach((v, i) => { if (i <= MAX) hist[i] = fin(+v); }); run = !!s?.run; setup(true); X.act("run", { n: run ? "Түр зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play" }); X.act("cut", { n: st.cut ? "Чиглэл сэргээх" : "Чиглэл тасрах" }); },
  };
};

/* ======================= fiber — шилэн кабель, OTDR ======================= */
/* Шалгалт: λ = 1550 нм, L = 40 км, 0.20 дБ/км → 8.0 дБ; 4 км-ийн бухтаар 9 гагнаас × 0.1 = 0.9 дБ; 2 холбогч × 0.5 = 1.0 дБ → нийт 9.9 дБ, P = 0 − 9.9 = −9.9 дБм.
   D(1550) = (0.092/4)·(1550 − 1317⁴/1550³) = 17.1 пс/(нм·км) (G.652-ийн ердийн утга ≈ 17). OTDR: t = 2nL/c = 2·1.468·40 / 299792 = 392 мкс. NA = √(1.4677² − 1.4624²) = 0.125 → θₐ = 7.2°. */
M.fiber = (X, K) => {
  const n1 = 1.4677, n2 = 1.4624, NG = 1.468, NA = Math.sqrt(n1 * n1 - n2 * n2), THA = Math.asin(NA) * 180 / Math.PI, CON = 0.5;
  const ALF = { 1310: 0.35, 1550: 0.2, 1625: 0.22 }, SENS = { "0.155": -34, "1.25": -24, "2.5": -28, "10": -24 }, SRC = { fp: ["Фабри–Перо лазер", 2], dfb: ["DFB лазер", 0.1], eml: ["DFB + гадаад модулятор", 0.02] };
  const FT = { bend: "Хугаралт (макро нугалаа)", splice: "Муу гагнаас", brk: "Утас тасарсан" }, st = { seed: seed0(), f: null, sweep: 0, shot: 0, found: 0 };
  let ev = [], L = 40, lam = 1550, tr = [], floor = -30;
  const D = (l) => 0.092 / 4 * (l - 1317 ** 4 / l ** 3);
  /* ---- тайз: OTDR/дамжуулагч → могойчилсон трасс → хүлээн авагч; урд талд шилэн судлын томруулсан загвар ---- */
  K.put(K.plate(14.4, 6.2, "#cbd5e1"));
  const dev = K.put(cab(K, "OTDR", "#1d4ed8", 1.5, 1.15), -6.2, 0.12, -1.5), rx = K.put(cab(K, "Rx", "#0f766e", 1.5, 1.0), 6.1, 0.12, 0.05);
  const NP = 150, path = Array.from({ length: NP + 1 }, (_, i) => { const rows = 3, w = 8.2, g = 0.78, arc = Math.PI * g / 2, tot = rows * w + (rows - 1) * arc; let s = i / NP * tot; for (let r = 0; r < rows; r++) { const d = r % 2 ? -1 : 1, z = -1.95 + r * g; if (s <= w || r === rows - 1) return [d * (-w / 2 + Math.min(s, w)), 0.3, z]; s -= w; if (s <= arc) { const a = s / arc * Math.PI; return [d * (w / 2 + Math.sin(a) * g / 2), 0.3, z + g / 2 - Math.cos(a) * g / 2]; } s -= arc; } return [0, 0, 0]; });
  const at = (f) => { const q = clamp(f, 0, 1) * NP, i = Math.min(NP - 1, Math.floor(q)), t = q - i; return path[i].map((v, k) => lerp(v, path[i + 1][k], t)); };
  K.put(K.sculpt("fibtray", (s) => s.box(9.8, 0.05, 2.5, 0, 0.12, -1.17, "#94a3b8"))); K.cable([-5.5, 0.6, -1.2], path[0], { c: "#f59e0b", sag: 0.15, r: 0.04 }); K.cable(path[NP], [5.3, 0.6, 0.2], { c: "#f59e0b", sag: 0.05, r: 0.04 });
  const line = K.trace(NP, "#f59e0b", 0.055), clos = K.inst(K.geo("clos", () => new K.T.CylinderGeometry(0.1, 0.1, 0.36, 14).rotateZ(Math.PI / 2)), 64), pulse = K.mesh(K.ballGeo(), K.lit("#fef08a", 1.4)), back = K.inst(K.ballGeo(), 10, { glow: true }), coneG = K.geo("mark", () => new K.T.ConeGeometry(0.16, 0.36, 14).rotateX(Math.PI).translate(0, 0.18, 0)), flt = K.mesh(coneG, K.lit("#ef4444", 0.8)), cur = K.mesh(coneG, K.lit("#22c55e", 0.8));
  K.root.add(pulse, flt, cur); pulse.scale.setScalar(0.12); X.tag(line.mesh, "Шилэн кабелийн трасс: өнгө = тухайн цэг дэх чадал"); X.tag(clos.mesh, "Гагнаасны муфт"); for (let i = 0; i < 10; i++) back.color(i, "#38bdf8");
  // томруулсан судал: бүрхүүл ба гол
  const FX = 5.75, cy = K.geo("fibc", () => new K.T.CylinderGeometry(1, 1, FX * 2, 40, 1, false).rotateZ(Math.PI / 2)), clad = K.mesh(cy, K.own("#93c5fd", { op: 0.2, r: 0.1 })), core = K.mesh(cy, K.own("#2563eb", { op: 0.42, r: 0.1 })); clad.scale.set(1, 0.6, 0.6); core.scale.set(1, 0.27, 0.27);
  const FY = 0.86, FZ = 2.1; clad.position.set(0.5, FY, FZ); core.position.set(0.5, FY, FZ); clad.renderOrder = 2; K.root.add(core, clad); K.put(K.sculpt("fibst", (s) => [-4.9, 0.5, 5.9].forEach((x) => s.box(0.14, 0.2, 1, x, 0.12, 2.1, "#64748b")))); X.tag(clad, `Бүрхүүл n₂ = ${n2}`); X.tag(core, `Гол n₁ = ${n1}`);
  const ray = K.trace(40, "#fde047", 0.035), phot = K.inst(K.ballGeo(), 12, { glow: true }), lz = K.put(K.sculpt("laser", (s) => s.rbox(0.8, 0.5, 0.6, 0.05, 0, 0.6, 0, "#b91c1c").cyl(0.1, 0.1, 0.2, 0.4, 0.86, 0, "#1e293b", { rz: -Math.PI / 2 }).box(0.16, 0.5, 0.3, 0, 0.12, 0, "#64748b")), -6.2, 0, FZ); for (let i = 0; i < 12; i++) phot.color(i, "#ffffff"); X.tag(lz, "Лазер (оруулах өнцөг θ)");
  let rp = [], rl = []; const lbA = K.label("", [0.5, -0.12, 3.05]), lbC = K.label("", [0, 1, 0]);
  const guided = () => X.p.th <= THA;
  function drawRay() {
    const a = Math.asin(Math.sin(X.p.th * Math.PI / 180) / n1) * 4, x0 = 0.5 - FX, r = 0.27, P = [[x0 - 0.45, FY - Math.tan(Math.min(1.2, X.p.th * 4 * Math.PI / 180)) * 0.45, FZ], [x0, FY, FZ]]; let x = x0, y = 0, d = 1;
    while (x < 0.5 + FX && P.length < 38) { const t = Math.tan(a), dx = t > 1e-3 ? (r - d * y) / t : 99; if (x + dx >= 0.5 + FX) { P.push([0.5 + FX, FY + y + d * t * (0.5 + FX - x), FZ]); break; } x += dx; y = d * r; P.push([x, FY + y, FZ]); if (!guided()) { P.push([x + 0.75, FY + y + d * 0.34, FZ], [x + 1.6, FY + y + d * 0.95, FZ]); break; } d = -d; }
    rp = P; rl = [0]; for (let i = 1; i < P.length; i++) rl[i] = rl[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); ray.set(P, (i) => !guided() && i >= P.length - 3 ? "#ef4444" : "#fde047");
    lbA.set(guided() ? `θ = ${nf(X.p.th, 1)}° < θₐ = ${nf(THA, 1)}° — дотоод бүрэн ойлт` : `θ = ${nf(X.p.th, 1)}° > θₐ = ${nf(THA, 1)}° — гэрэл гадагш гарна`).hot(!guided());
  }
  /* ---- загвар ---- */
  const faultLoss = () => !st.f ? 0 : st.f.t === "bend" ? (lam === 1310 ? 0.4 : lam === 1550 ? 2.2 : 3.4) : st.f.t === "splice" ? 1.5 : 60;
  function build() {
    L = X.p.L; lam = +X.p.lam; const r = rng(st.seed); ev = [{ z: 0, l: CON, refl: 1 }]; for (let z = +X.p.reel, i = 0; z < L - 0.05; z += +X.p.reel, i++) ev.push({ z, l: X.p.sp * (0.7 + 0.6 * r()), sp: 1 });
    if (st.f) ev.push({ z: st.f.q * L, l: faultLoss(), hid: 1, refl: st.f.t === "brk" ? 1 : 0 }); ev.push({ z: L, l: CON, refl: 1, end: 1 }); ev.sort((a, b) => a.z - b.z);
    if (X.p.sp > 0) { const s = ev.filter((e) => e.sp), k = s.reduce((a, e) => a + e.l, 0); s.forEach((e) => { e.l *= X.p.sp * s.length / k; }); } // дундаж нь параметртэй яг тэнцүү
    const tau = +X.p.pw, dz = CV * tau * 1e-9 / (2 * NG); floor = -(30 + 5 * lg(tau / 1000)); const g = rng(st.seed + lam), cut = st.f?.t === "brk" ? st.f.q * L : L;
    tr = Array.from({ length: 600 }, (_, i) => { const z = i / 599 * L * 1.12; let p = -ALF[lam] * Math.min(z, cut), rf = 0; for (const e of ev) { if (z < e.z) break; if (!e.end && e.z <= cut) p -= Math.min(e.l, 60) * clamp((z - e.z) / Math.max(dz, 0.02), 0, 1); if (e.refl && e.z <= cut && z - e.z < Math.max(dz, L * 0.004)) rf = e.end || e.l > 20 ? 9 : 5; } if (z > cut) p = -90; const s = rf ? p <= -80 ? -ALF[lam] * cut - sumTo(cut - 1e-6) + rf : p + rf : p; const lin = un(s) + un(floor) * Math.abs(0.55 * g.g()); return [z, dB(lin)]; });
    const pw = path.map((_, i) => { const z = i / NP * L; return -ALF[lam] * z - sumTo(z); }); line.set(path, (i) => ramp(clamp(1 + pw[i] / 30, 0, 1) * 0.95, "heat")); clos.clear(); ev.filter((e) => e.sp).forEach((e, i) => { const p = at(e.z / L), q = at(e.z / L + 0.004); clos.set(i, p[0], p[1], p[2], 1, 1, 1, Math.atan2(-(q[2] - p[2]), q[0] - p[0])); clos.color(i, "#334155"); });
    cur.position.set(...at(X.p.cur / L)); flt.visible = !!st.f && st.found > 0; if (st.f) flt.position.set(...at(st.f.q)); lbC.at([cur.position.x, 0.82, cur.position.z]).set(`${nf(X.p.cur, 1)} км`).show(X.p.cur <= L);
  }
  const sumTo = (z) => ev.reduce((s, e) => s + (!e.end && e.z <= z ? Math.min(e.l, 60) : 0), 0);
  const res = () => {
    const loss = ALF[lam] * L + sumTo(L) + CON + (guided() ? 0 : 40), p = X.p.tx - loss, sens = SENS[X.p.br], mar = p - sens, sig = SRC[X.p.src][1], d = D(lam), dt = Math.abs(d) * L * sig, lim = 1000 / (4 * +X.p.br), per = ALF[lam] + X.p.sp / +X.p.reel;
    return { loss, p, sens, mar, d, dt, lim, zl: Math.max(0, (X.p.tx - sens - 2 * CON - 3) / per), zd: lim / Math.max(1e-6, Math.abs(d) * sig) };
  };
  const bL = K.board({ ...BL, title: "OTDR рефлектограмм", bg: "#0b1220", draw(c, W, H) {
    const dk = { dark: true }, n = Math.round(st.sweep * 599), y = panel(c, 8, 8, W - 16, H - 16, { ...dk, t: `OTDR · ${lam} нм · ${X.p.pw >= 1000 ? X.p.pw / 1000 + " мкс" : X.p.pw + " нс"}`, sub: st.sweep ? `нарийвчлал ${nf(CV * X.p.pw * 1e-9 / (2 * NG) * 1000, 0)} м` : "хэмжилт хийгээгүй", s: 34 });
    const near = tr[clamp(Math.round(X.p.cur / (L * 1.12) * 599), 0, 599)]; plot(c, 14, y - 6, W - 34, H - y - 12, [{ pts: tr.slice(0, n + 1), c: "#4ade80", w: 3 }], { ...dk, xr: [0, L * 1.12], yr: [Math.min(-20, floor - 4), 10], s: 26, xl: "Зай, км", yl: "дБ", lines: [{ x: Math.min(X.p.cur, L * 1.1), c: "#fbbf24", n: st.sweep >= 1 ? `${nf(X.p.cur, 1)} км: ${nf(Math.max(near[1], floor), 1)} дБ` : `${nf(X.p.cur, 1)} км` }] }); } });
  const bR = K.board({ ...BR, title: "Чадлын төсөв", draw(c, W, H) {
    const r = res(), y = panel(c, 8, 8, W - 16, H - 16, { t: "Чадлын төсөв", sub: `${X.p.br} Гбит/с`, s: 34 });
    kv(c, 30, y - 2, W - 60, (H - y - 18) / 6, [["Дамжуулах чадал", nf(X.p.tx, 1) + " дБм"], [`Судлын унтралт ${nf(ALF[lam], 2)} × ${nf(L, 0)} км`, nf(-ALF[lam] * L, 1) + " дБ"], ["Гагнаас, холбогч, гэмтэл", nf(ALF[lam] * L - r.loss, 1) + " дБ"], ["Хүлээн авсан чадал", nf(r.p, 1) + " дБм", "#1d4ed8"], [`Нөөц (мэдрэх чадвар −${-r.sens} дБм)`, nf(r.mar, 1) + " дБ", okc(r.mar >= 3)], [`Дисперс Δτ ≤ 1/(4B) = ${nf(r.lim, 0)} пс`, nf(r.dt, r.dt < 10 ? 1 : 0) + " пс", okc(r.dt <= r.lim)]], 31); } });
  const draw2 = () => { const P = (l) => Array.from({ length: 25 }, (_, i) => [i * 5, X.p.tx - 2 * CON - (ALF[l] + X.p.sp / +X.p.reel) * i * 5]); X.plotSet(0, P(1310)); X.plotSet(1, P(1550)); X.chartCfg({ lines: [{ y: SENS[X.p.br], n: "Мэдрэх чадвар", c: "#dc2626" }, { x: L, n: "L", c: "#64748b" }] }); };
  const upd = () => { build(); drawRay(); draw2(); bL.dirty(); bR.dirty(); };
  const shoot = () => { X.step(1); st.sweep = 0; st.shot++; K.tween(2.4, (t) => { st.sweep = t; const p = at(t / 0.9 > 1 ? 1 : t / 0.9); pulse.position.set(...p); pulse.visible = t < 0.9 && !(st.f?.t === "brk" && t / 0.9 > st.f.q); for (let i = 0; i < 10; i++) { const b = t / 0.9 * (1 - (i + 1) / 11); if (t < 0.92) { const q = at(b); back.set(i, q[0], q[1] + 0.12, q[2], 0.04); } else back.hide(i); } bL.dirty(); }, () => { pulse.visible = false; back.clear(); bL.dirty(); }, "otdr"); };
  let ph = 0;
  return {
    title: "Шилэн кабель, OTDR рефлектограмм",
    goal: "ITU-T G.652 нэг горимт шугамын <b>чадлын төсөв ба дисперсийн хязгаарыг</b> тооцож, <b>OTDR</b>-аар гагнаас, холбогч, далд гэмтлийн байрлал ба төрлийг тогтоох.",
    theory: `<p><b>Дотоод бүрэн ойлт:</b> NA = √(n₁² − n₂²) = ${nf(NA, 3)}; оруулах өнцөг θ ≤ θₐ = arcsin NA = ${nf(THA, 1)}° үед гэрэл голд үлдэнэ (зураг дээр өнцгийг 4 дахин томруулсан).</p><p><b>Чадлын төсөв:</b> P<sub>R</sub> = P<sub>T</sub> − α·L − N<sub>г</sub>·a<sub>г</sub> − 2·a<sub>х</sub>; нөөц M = P<sub>R</sub> − P<sub>мэдрэх</sub> ≥ 3 дБ.</p><p>Ердийн α: 1310 нм — 0.35, 1550 нм — 0.20, 1625 нм — 0.22 дБ/км.</p><p><b>Хроматик дисперс</b> (G.652): D(λ) = S₀/4·(λ − λ₀⁴/λ³), S₀ = 0.092, λ₀ ≈ 1317 нм → D(1550) ≈ 17 пс/(нм·км). Импульсийн тэлэлт Δτ = |D|·L·σ<sub>λ</sub> ≤ 1/(4B).</p><p><b>OTDR:</b> z = c·t/(2n<sub>g</sub>); ялгах зай Δz = c·τ/(2n<sub>g</sub>). Урт импульс τ — хол харна, гэхдээ нарийвчлал муу.</p><p>Нугалаанаас гарах алдагдал урт долгионд илүү (1550 ≫ 1310), муу гагнаас хоёр долгионд ижил — ингэж ялгана.</p>`,
    safety: "<p>1310–1625 нм-ийн лазерын гэрэл <b>нүдэнд үл харагдана</b>. Холбогчийн үзүүр рүү хэзээ ч бүү хар; хэмжилтийн өмнө шугам гэрэлгүйг чадал хэмжигчээр шалга.</p>",
    steps: ["Оруулах өнцөг θ-г өөрчилж дотоод бүрэн ойлтын хязгаарыг олно.", "«OTDR хэмжих» дарж гагнаас, холбогч, шугамын төгсгөлийг ялгана.", "Урт, хурд, эх үүсвэрийг өөрчилж төсвийн нөөц ≥ 3 дБ ба Δτ-ийн шаардлагыг хангаж бүртгэнэ.", "«Далд гэмтэл» үүсгээд 1310 ба 1550 нм-ээр хэмжиж, курсорыг гэмтэл дээр тавина.", "Гэмтлийн төрлийг сонгож «Оношийг шалгах» дарна."],
    kit: ["OTDR / лазер дамжуулагч", "G.652 шилэн кабель 5–120 км, гагнаасны муфтууд", "Хүлээн авагч, чадал хэмжигч", "Судлын томруулсан загвар (гол, бүрхүүл)"],
    params: [
      { k: "lam", n: "Долгионы урт λ", opts: [["1310", "1310 нм"], ["1550", "1550 нм"], ["1625", "1625 нм"]], v: "1550" }, { k: "L", n: "Шугамын урт L", u: "км", min: 5, max: 120, step: 1, v: 40 }, { k: "reel", n: "Нэг бухтын урт", opts: [["2", "2 км"], ["4", "4 км"], ["6", "6 км"]], v: "4" }, { k: "sp", n: "Гагнаасны дундаж алдагдал", u: "дБ", min: 0.02, max: 0.4, step: 0.02, v: 0.1 },
      { k: "tx", n: "Дамжуулах чадал", u: "дБм", min: -5, max: 5, step: 0.5, v: 0 }, { k: "br", n: "Дамжуулах хурд B", opts: [["0.155", "155 Мбит/с (PIN, −34 дБм)"], ["1.25", "1.25 Гбит/с (PIN, −24 дБм)"], ["2.5", "2.5 Гбит/с (APD, −28 дБм)"], ["10", "10 Гбит/с (APD, −24 дБм)"]], v: "2.5" }, { k: "src", n: "Гэрлийн эх үүсвэр", opts: Object.entries(SRC).map(([k, v]) => [k, `${v[0]}, σλ = ${v[1]} нм`]), v: "dfb" },
      { k: "th", n: "Оруулах өнцөг θ", u: "°", min: 0, max: 14, step: 0.5, v: 5 }, { k: "pw", n: "OTDR импульс τ", opts: [["100", "100 нс"], ["1000", "1 мкс"], ["10000", "10 мкс"]], v: "1000" }, { k: "cur", n: "OTDR курсор", u: "км", min: 0, max: 120, step: 0.1, v: 12 }, { k: "dg", n: "Миний онош", opts: Object.entries(FT), v: "bend" },
    ],
    actions: [{ k: "go", n: "OTDR хэмжих", icon: "play", pri: true }, { k: "rec", n: "Төсөв бүртгэх", icon: "rec" }, { k: "hid", n: "Далд гэмтэл", icon: "bolt" }, { k: "chk", n: "Оношийг шалгах", icon: "check" }, { k: "fix", n: "Гэмтлийг засах", icon: "reset" }],
    chart: { x: "Урт L, км", y: "Хүлээн авсан чадал, дБм", type: "line", series: [{ n: "1310 нм", c: "#f97316" }, { n: "1550 нм", c: "#2563eb" }] },
    cols: ["λ, нм", "L, км", "B, Гбит/с", "Алдагдал, дБ", "Нөөц, дБ", "Δτ, пс"],
    view: VIEW(K),
    reset() { st.f = null; st.sweep = 0; st.found = 0; pulse.visible = false; back.clear(); upd(); },
    onParam(k) { if (k === "th" && X.p.th !== 5) X.step(0); if (k === "lam" || k === "L" || k === "pw" || k === "reel" || k === "sp") st.sweep = st.sweep ? 1 : 0; upd(); },
    onAction(k) {
      if (k === "go") shoot();
      else if (k === "rec") { const r = res(), a = r.mar >= 3, b = r.dt <= r.lim; X.step(2); X.row([lam, L, X.p.br, nf(r.loss, 1), nf(r.mar, 1), nf(r.dt, 1)]);
        X.result(verdict(a && b, `Нийт алдагдал ${nf(r.loss, 1)} дБ, нөөц ${nf(r.mar, 1)} дБ (≥ 3), дисперс ${nf(r.dt, 1)} пс (≤ ${nf(r.lim, 0)}). ` + (!guided() ? "Гэрэл голд ороогүй: оруулах өнцгийг θₐ-аас бага болго." : `Унтралтаар хязгаарлагдах урт ${nf(r.zl, 0)} км, дисперсээр ${r.zd > 2000 ? "бараг хязгааргүй" : nf(r.zd, 0) + " км"} — энэ шугамыг <b>${r.zl < r.zd ? "унтралт" : "дисперс"}</b> хязгаарлаж байна.`))); }
      else if (k === "hid") { const r = rng(seed0()); st.f = { t: r.pick(["bend", "splice", "brk"]), q: +(0.2 + 0.6 * r()).toFixed(3) }; st.f.q = +(Math.max(0.12, Math.round((st.f.q * L) / +X.p.reel) * +X.p.reel / L - 0.45 * +X.p.reel / L)).toFixed(4); st.found = 0; st.sweep = 0; X.step(3); X.result("Шугамд үл мэдэгдэх гэмтэл гарлаа. OTDR-аар <b>1310 ба 1550 нм</b>-д хэмжиж, курсорыг алхам үүссэн цэгт тавь."); upd(); }
      else if (k === "chk") {
        if (!st.f) return X.note("Эхлээд «Далд гэмтэл» үүсгэнэ үү.", true); const z = st.f.q * L, tol = Math.max(0.5, L * 0.015), a = Math.abs(X.p.cur - z) <= tol, b = X.p.dg === st.f.t; st.found = a && b ? 1 : 0; X.step(4);
        X.result(verdict(a && b, a && b ? `${FT[st.f.t]}, ${nf(z, 2)} км-т. ${lam} нм-ийн алдагдал ${st.f.t === "brk" ? "бүрэн (төгсгөлийн ойлт энэ цэгт шилжсэн)" : nf(faultLoss(), 1) + " дБ"}.` : `${a ? "Байрлал зөв" : "Байрлал таарсангүй (зөвшөөрөх зөрүү " + nf(tol, 1) + " км)"}, ${b ? "төрөл зөв" : "төрөл буруу: хоёр долгионы алдагдлыг харьцуул"}.`)); upd(); }
      else { st.f = null; st.found = 0; st.sweep = 0; X.result(null); upd(); }
    },
    tick(dt) { ph = (ph + dt * 0.35) % 1; const tot = rl[rl.length - 1] || 1; for (let i = 0; i < 12; i++) { const s = ((ph + i / 12) % 1) * tot; let k = 0; while (k < rl.length - 2 && rl[k + 1] < s) k++; const t = (s - rl[k]) / ((rl[k + 1] - rl[k]) || 1), a = rp[k], b = rp[k + 1]; phot.set(i, lerp(a[0], b[0], t), lerp(a[1], b[1], t), FZ, 0.055); } },
    read: () => { const r = res(); return [["Нийт алдагдал", nf(r.loss, 1), "дБ"], ["Хүлээн авсан чадал", nf(r.p, 1), "дБм"], ["Чадлын нөөц", nf(r.mar, 1), "дБ"], ["Дисперс D(λ)", nf(r.d, 1), "пс/(нм·км)"], ["Импульсийн тэлэлт", nf(r.dt, 1), "пс"], ["OTDR-ын буцах хугацаа", nf(2 * NG * L / CV * 1e6, 0), "мкс"]]; },
    snap: () => pack({ ...st, sweep: st.sweep > 0 ? 1 : 0 }),
    load(s) { keep(st, s); K.settle(); pulse.visible = false; back.clear(); upd(); },
  };
};

/* ======================= digi — модуляц, битийн алдаа ======================= */
/* Шалгалт: QPSK, Eb/N0 = 6 дБ → BER = Q(√(2·3.981)) = Q(2.822) = 2.39·10⁻³; BPSK-д 10⁻⁵ авахад 9.59 дБ; 16-QAM-д 13.4 дБ.
   Шенноны хязгаар (2^η − 1)/η: η = 4 → 15/4 = 5.74 дБ; η → 0 → ln 2 = −1.59 дБ. Монте-Карло хэмжилт ±3σ дотор таарна. */
M.digi = (X, K) => {
  const ROLL = 0.25, MODS = { ook: ["OOK (2-ASK)", 1], fsk: ["2-FSK", 1], bpsk: ["BPSK", 1], qpsk: ["QPSK", 2], psk8: ["8-PSK", 3], qam16: ["16-QAM", 4], qam64: ["64-QAM", 6], qam256: ["256-QAM", 8] };
  const IMP = { none: "Гажуудалгүй", phase: "Фазын зөрүү (тээгч сэргээлт)", iq: "I/Q тэнцвэргүй", pn: "Фазын шуугиан (осциллятор)", pa: "Өсгөгчийн ханалт" };
  const st = { hid: "", bits: 0, err: 0, ev: 0, ns: 0, logged: 0 }, S = 2.15, gray = (x) => x ^ (x >> 1);
  // цэгэн дүрслэл: Es = 1 болгож хэвийсэн, Грей код
  const mkCon = (m) => {
    const k = MODS[m][1], P = []; if (m === "ook") return { k, P: [{ i: 0, q: 0, b: 0 }, { i: Math.SQRT2, q: 0, b: 1 }] }; if (m === "fsk") return { k, P: [{ i: 1, q: 0, b: 0 }, { i: 0, q: 1, b: 1 }] }; if (m === "bpsk") return { k, P: [{ i: -1, q: 0, b: 0 }, { i: 1, q: 0, b: 1 }] };
    if (m === "psk8") { for (let i = 0; i < 8; i++) P.push({ i: Math.cos(i * TAU / 8 + TAU / 16), q: Math.sin(i * TAU / 8 + TAU / 16), b: gray(i) }); return { k, P }; }
    const n = 1 << (k / 2), a = Math.sqrt(3 / (2 * (n * n - 1))); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) P.push({ i: a * (2 * x - n + 1), q: a * (2 * y - n + 1), b: gray(x) << (k / 2) | gray(y) }); return { k, P, n, a };
  };
  const CON = Object.fromEntries(Object.keys(MODS).map((m) => [m, mkCon(m)])), bc = (v) => { let n = 0; while (v) { n += v & 1; v >>= 1; } return n; };
  const ber = (m, e) => { const g = un(e), k = MODS[m][1]; if (m === "ook" || m === "fsk") return Qf(Math.sqrt(g)); if (k <= 2) return Qf(Math.sqrt(2 * g)); if (m === "psk8") return 2 / k * Qf(Math.sqrt(2 * k * g) * Math.sin(Math.PI / 8)); const N = 1 << k; return Math.min(0.5, 4 / k * (1 - 1 / Math.sqrt(N)) * Qf(Math.sqrt(3 * k / (N - 1) * g))); };
  const need = (m, b) => { let a = -3, z = 40; for (let i = 0; i < 50; i++) { const c = (a + z) / 2; if (ber(m, c) > b) a = c; else z = c; } return z; };
  const eta = (m) => MODS[m][1] / (1 + ROLL) * (m === "fsk" ? 0.5 : 1), shan = (h) => dB((2 ** h - 1) / h);
  let con = CON.qpsk, run = true; const imp = () => X.p.imp === "hid" ? st.hid || "none" : X.p.imp;
  const warp = (i, q, t) => { if (t === "phase") { const c = Math.cos(0.2), s = Math.sin(0.2); return [i * c - q * s, i * s + q * c]; } if (t === "iq") return [i * 1.16, q * 0.84 + i * 0.12]; if (t === "pn") { const a = 0.11 * gs(), c = Math.cos(a), s = Math.sin(a); return [i * c - q * s, i * s + q * c]; } if (t === "pa") { const r = Math.hypot(i, q), g = 1.12 / (1 + (r / 1.12) ** 4) ** 0.25; return [i * g, q * g]; } return [i, q]; };
  let spare = null; const gs = () => { if (spare !== null) { const v = spare; spare = null; return v; } let u, v, s; do { u = Math.random() * 2 - 1; v = Math.random() * 2 - 1; s = u * u + v * v; } while (s >= 1 || s === 0); s = Math.sqrt(-2 * Math.log(s) / s); spare = v * s; return u * s; };
  // нэг тэмдэгт: [хүлээн авсан i, q, алдаатай битийн тоо, шийдвэрийн цэг]
  const R = { i: 0, q: 0, e: 0, s: 0 };
  const sym = (sg, t) => { const P = con.P, s = Math.floor(Math.random() * P.length), p = P[s], w = t === "none" ? [p.i, p.q] : warp(p.i, p.q, t), i = w[0] + sg * gs(), q = w[1] + sg * gs(); let d = 0; if (con.n) { const n = con.n, a = con.a, x = clamp(Math.round((i / a + n - 1) / 2), 0, n - 1), y = clamp(Math.round((q / a + n - 1) / 2), 0, n - 1); d = y * n + x; } else { let m = 1e9; for (let k = 0; k < P.length; k++) { const z = (i - P[k].i) ** 2 + (q - P[k].q) ** 2; if (z < m) { m = z; d = k; } } } R.i = i; R.q = q; R.s = s; R.e = d === s ? 0 : bc(P[d].b ^ p.b); st.bits += con.k; st.err += R.e; st.ns++; st.ev += (i - p.i) ** 2 + (q - p.q) ** 2; };
  const sg = () => Math.sqrt(1 / (2 * con.k * un(X.p.eb)));

  /* ---- тайз: дамжуулагч → шуугиантай суваг → хүлээн авагч, дунд нь 3D цэгэн диаграмм ---- */
  K.put(K.plate(14.4, 6.2, "#cbd5e1")); const NX = 49, HM = new Float32Array(NX * NX), FZ0 = 0.35;
  const padM = K.put(K.sculpt("iqpad", (s) => { s.rbox(5.2, 0.16, 5.2, 0.05, 0, 0.12, FZ0, "#0f172a").box(5, 0.01, 0.03, 0, 0.285, FZ0, "#94a3b8").box(0.03, 0.01, 5, 0, 0.285, FZ0, "#94a3b8"); })); X.tag(padM, "I/Q хавтгай");
  const fld = K.field(NX, NX, 5, 5, { ramp: "heat" }); fld.mesh.position.set(0, 0.3, FZ0); K.root.add(fld.mesh); X.tag(fld.mesh, "Хүлээн авсан цэгийн нягтын гадаргуу");
  const grid = K.inst(K.boxGeo(), 34, { shadow: false }), pins = K.inst(K.boxGeo(), 256, { shadow: false }), NB = 90, balls = K.inst(K.ballGeo(), NB, { glow: true }), bp = Array.from({ length: NB }, () => ({ x: 0, z: 0, t: 1 })); let bi = 0;
  const tI = K.text("I", { h: 0.5, size: 60, color: "#ffffff", bg: "#1e3a8a" }), tQ = K.text("Q", { h: 0.5, size: 60, color: "#ffffff", bg: "#1e3a8a" }); tI.position.set(2.95, 0.42, FZ0); tQ.position.set(0, 0.5, FZ0 - 2.75); K.root.add(tI, tQ);
  const txM = K.put(cab(K, "TX", "#2563eb", 1.5, 1.2), -5.7, 0.12, 0.2), rxM = K.put(cab(K, "RX", "#0f766e", 1.5, 1.2), 5.7, 0.12, 0.2); X.tag(txM.g, "Модулятор"); X.tag(rxM.g, "Демодулятор");
  const wav = K.trace(70, "#38bdf8", 0.035), wav2 = K.trace(70, "#f59e0b", 0.035), pmap = (v) => clamp(v / 1.75, -1.12, 1.12) * S; let t0 = 0, seq = [0, 1, 1, 0];
  const lb = K.label("", [5.6, 1.75, 0.2]);
  const sigAt = (u) => { const i = Math.floor(u), f = u - i, s = con.P[seq[((i % 64) + 64) % 64] % con.P.length]; return X.p.mod === "fsk" ? Math.sin(TAU * f * (s.b ? 3 : 2)) : s.i * Math.cos(TAU * 2 * f) - s.q * Math.sin(TAU * 2 * f); };
  const field = () => { let m = 1e-6; for (const v of HM) if (v > m) m = v; fld.set((i, j) => { const h = HM[j * NX + i] / m; return [h < 0.012 ? -0.02 : h * 1.5, h < 0.012 ? "#0f1a33" : 0.06 + 0.94 * Math.sqrt(h)]; }); };
  const hit = (x, z) => { const a = (x / 2.5 + 1) / 2 * (NX - 1), b = (z / 2.5 + 1) / 2 * (NX - 1), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j; if (i < 0 || j < 0 || i >= NX - 1 || j >= NX - 1) return; HM[j * NX + i] += (1 - u) * (1 - v); HM[j * NX + i + 1] += u * (1 - v); HM[(j + 1) * NX + i] += (1 - u) * v; HM[(j + 1) * NX + i + 1] += u * v; };

  /* ---- самбар ---- */
  const bL = K.board({ ...BL, title: "Дамжуулсан дохио", hz: 4, draw(c, W, H) {
    const y = panel(c, 8, 8, W - 16, H - 16, { t: `${MODS[X.p.mod][0]} дохио, ${con.k} бит/тэмдэгт`, s: 34 }), w = W - 70, h = H - y - 84, n = 6, pts = [], nz = []; for (let i = 0; i <= 360; i++) { const u = i / 60, s = sigAt(u); pts.push([u, s]); nz.push([u, s + sg() * 1.6 * Math.sin(i * 12.9898) * Math.cos(i * 78.233)]); }
    plot(c, 10, y - 4, W - 30, h + 34, [{ pts: nz, c: "#fca5a5", w: 2 }, { pts, c: "#2563eb", w: 4 }], { xr: [0, n], yr: [-2, 2], s: 24, l: 46, nx: 6, legend: false }); for (let i = 0; i < n; i++) tx(c, con.P[seq[i] % con.P.length].b.toString(2).padStart(con.k, "0"), 56 + (W - 100) * (i + 0.5) / n, H - 42, { s: Math.min(34, 190 / con.k), w: 800, m: true, a: "center", c: "#0f172a" }); } });
  const bR = K.board({ ...BR, title: "Хэмжилт ба хязгаар", hz: 4, draw(c, W, H) {
    const m = X.p.mod, y = panel(c, 8, 8, W - 16, H - 16, { t: "Хэмжилт", sub: `${nfi(st.bits)} бит`, s: 34 }), b = st.bits ? st.err / st.bits : 0, ev = Math.sqrt(st.ev / Math.max(1, st.ns)) * 100;
    kv(c, 30, y - 2, W - 60, (H - y - 18) / 6, [["BER хэмжсэн", st.err ? sci(b) : st.bits ? `< ${sci(3 / st.bits)}` : "—", "#1d4ed8"], ["BER онол (зөвхөн AWGN)", sci(ber(m, X.p.eb))], ["EVM (векторын алдаа)", nf(ev, 1) + " %"], ["Спектрийн үр ашиг η", nf(eta(m), 2) + " бит/с/Гц"], ["BER 10⁻⁵-д хэрэгтэй Eb/N0", nf(need(m, 1e-5), 1) + " дБ", okc(X.p.eb >= need(m, 1e-5))], ["Шенноны хязгаар (энэ η-д)", nf(shan(eta(m)), 1) + " дБ"]], 31); } });
  const clear = () => { st.bits = st.err = st.ev = st.ns = 0; st.logged = 0; HM.fill(0); bp.forEach((b, i) => { b.t = 1; balls.hide(i); }); };
  function setup() {
    con = CON[X.p.mod]; clear(); const r = rng(77); seq = Array.from({ length: 64 }, () => r.int(0, con.P.length - 1)); pins.clear(); con.P.forEach((p, i) => { const x = pmap(p.i), z = FZ0 - pmap(p.q), th = con.P.length > 64 ? 0.025 : 0.06; pins.seg(i, [x, 0.28, z], [x, 0.62, z], th); pins.color(i, "#f8fafc"); });
    grid.clear(); if (con.n) for (let i = 1; i < con.n; i++) { const v = pmap(con.a * (2 * i - con.n)); grid.set(i * 2, v, 0.29, FZ0, 0.02, 0.012, 4.9); grid.set(i * 2 + 1, 0, 0.29, FZ0 + v, 4.9, 0.012, 0.02); grid.color(i * 2, "#f59e0b"); grid.color(i * 2 + 1, "#f59e0b"); }
    X.plotSet(0, Array.from({ length: 54 }, (_, i) => [i * 0.5 - 2, ber(X.p.mod, i * 0.5 - 2)]).filter((p) => p[1] > 1e-8)); X.chartCfg({ lines: [{ x: shan(eta(X.p.mod)), n: "Шеннон", c: "#dc2626" }, { y: 1e-5, n: "Зорилт", c: "#16a34a" }] }); field(); bL.dirty(); bR.dirty();
  }
  function burst(n) { const s = sg(), t = imp(); for (let k = 0; k < n; k++) { sym(s, t); if (k < 6000) hit(pmap(R.i), -pmap(R.q)); } field(); bR.dirty(); }
  const gF = gate(5); let acc = 0;
  return {
    title: "Тоон модуляц ба битийн алдаа",
    goal: "Модуляцын <b>цэгэн диаграмм</b> (constellation) дээр AWGN шуугианы нөлөөг ажиглаж, <b>битийн алдааны түвшинг (BER)</b> онол ба Шенноны хязгаартай харьцуулан, сувагт тохирох хамгийн үр ашигтай модуляцыг сонгох.",
    theory: "<p>Нэг тэмдэгт k = log₂M бит зөөнө. Шуугианы дисперс тэнхлэг бүрд σ² = N₀/2, E<sub>s</sub> = k·E<sub>b</sub>.</p><p><b>BER</b> (Грей код, когерент хүлээн авалт):<br>BPSK, QPSK: Q(√(2E<sub>b</sub>/N₀)); OOK, 2-FSK: Q(√(E<sub>b</sub>/N₀));<br>M-PSK ≈ (2/k)·Q(√(2k·E<sub>b</sub>/N₀)·sin(π/M));<br>M-QAM ≈ (4/k)(1 − 1/√M)·Q(√(3k/(M − 1)·E<sub>b</sub>/N₀)).</p><p>Спектрийн үр ашиг η = k/(1 + α), косинус налуутай шүүлтүүрийн α = 0.25 (ортогональ 2-FSK хоёр дахин өргөн зурвас эзэлнэ).</p><p><b>Шенноны хязгаар:</b> E<sub>b</sub>/N₀ ≥ (2<sup>η</sup> − 1)/η; η → 0 үед −1.59 дБ.</p><p><b>EVM</b> — хүлээн авсан цэг ба жишиг (идеал) цэгийн хоорондох зайн дундаж квадрат язгуур, %. Гажуудал бүр өөр хэлбэртэй: фазын зөрүү — бүх диаграмм эргэнэ; фазын шуугиан — гадна цэгүүд нумаар сунана; I/Q тэнцвэргүй — дөрвөлжин ташиж, сунана; ханалт — гадна цэгүүд дотогш шахагдана.</p>",
    steps: ["QPSK дээр Eb/N0-г өөрчилж цэгийн үүл тэлэх, улаан (алдаатай) цэг гарахыг ажиглана.", "«Монте-Карло хэмжилт»-ээр BER-ийг онолтой тулгана.", "16, 64, 256-QAM руу шилжиж ижил Eb/N0-д BER ба үр ашгийг харьцуулна.", "BER ≤ 10⁻⁵ байх хамгийн өндөр эрэмбийн модуляцыг сонгож бүртгэнэ.", "«Нууц гажуудал» үүсгээд диаграммын хэлбэрээр шалтгааныг оношилно."],
    kit: ["Модулятор (OOK, FSK, PSK, QAM)", "AWGN сувгийн загвар", "Демодулятор, шийдвэр гаргагч", "3D цэгэн диаграмм, EVM хэмжигч"],
    params: [
      { k: "mod", n: "Модуляц", opts: Object.entries(MODS).map(([k, v]) => [k, v[0]]), v: "qpsk" }, { k: "eb", n: "Eb/N0", u: "дБ", min: -2, max: 24, step: 0.5, v: 8 }, { k: "rate", n: "Тэмдэгтийн урсгал", u: "/с", min: 10, max: 600, step: 10, v: 120 },
      { k: "imp", n: "Хүлээн авагчийн гажуудал", opts: [...Object.entries(IMP), ["hid", "Нууц (оношлох)"]], v: "none" }, { k: "dg", n: "Миний онош", opts: Object.entries(IMP).slice(1), v: "phase" },
    ],
    actions: [{ k: "mc", n: "Монте-Карло хэмжилт", icon: "play", pri: true }, { k: "run", n: "Урсгалыг зогсоох", icon: "pause" }, { k: "hid", n: "Нууц гажуудал", icon: "bolt" }, { k: "chk", n: "Оношийг шалгах", icon: "check" }, { k: "clr", n: "Цэвэрлэх", icon: "reset" }],
    chart: { x: "Eb/N0, дБ", y: "BER", type: "both", logy: true, xr: [-2, 24], yr: [1e-7, 1], series: [{ n: "Онол", c: "#2563eb" }, { n: "Хэмжсэн", c: "#f97316" }] },
    cols: ["Модуляц", "Eb/N0, дБ", "BER хэмжсэн", "BER онол", "η", "EVM, %"],
    view: VIEW(K, { target: [0, 2.3, 0] }),
    reset() { run = true; st.hid = ""; setup(); X.act("run", { n: "Урсгалыг зогсоох", icon: "pause" }); const sv = { ...st }; burst(1500); Object.assign(st, sv); },
    onParam(k) { if (k !== "rate" && k !== "dg") { setup(); if (k === "eb") X.step(0); if (k === "mod") X.step(2); } },
    onAction(k) {
      if (k === "mc") { const m = X.p.mod; burst(con.n ? 150000 : 100000); const b = st.err / st.bits, t = ber(m, X.p.eb), im = imp(), ok = t <= 1e-5 && b <= 1e-5 + 3 * Math.sqrt(1e-5 / st.bits), best = Object.keys(MODS).filter((q) => ber(q, X.p.eb) <= 1e-5).sort((a, z) => eta(z) - eta(a))[0]; X.step(1); if (st.err) X.plot(1, X.p.eb, b); X.row([MODS[m][0], nf(X.p.eb, 1), st.err ? sci(b) : `< ${sci(3 / st.bits)}`, sci(t), nf(eta(m), 2), nf(Math.sqrt(st.ev / st.ns) * 100, 1)]);
        if (im !== "none") X.result(`Хэмжсэн BER ${st.err ? sci(b) : "< " + sci(3 / st.bits)}, зөвхөн шуугиантай онол ${sci(t)}. ${b > t * 2 ? "Зөрүү нь шуугианаас бус, хүлээн авагчийн гажуудлаас үүдэлтэй." : "Энэ модуляцад гажуудлын нөлөө бага байна — илүү өндөр эрэмбээр шалга."}`);
        else { if (ok && best === m) X.step(3); X.result(verdict(ok, `${MODS[m][0]}, ${nf(X.p.eb, 1)} дБ: BER ${st.err ? sci(b) : "< " + sci(3 / st.bits)} (онол ${sci(t)}), зорилт ≤ ${sup("−5")}${ok && b > 1e-5 ? " (хэмжилт ±3σ санамсаргүй алдааны дотор)" : ""}. Шенноны хязгаараас ${nf(X.p.eb - shan(eta(m)), 1)} дБ зайтай. ` + (best ? best === m ? "Энэ нь уг сувагт <b>хамгийн үр ашигтай</b> сонголт." : `Энэ Eb/N0-д зорилтыг хангах хамгийн үр ашигтай нь <b>${MODS[best][0]}</b>.` : "Энэ Eb/N0-д кодгүй ямар ч модуляц зорилтыг хангахгүй: чадлыг нэмэх эсвэл алдаа засах код хэрэгтэй."))); } }
      else if (k === "run") { run = !run; X.act("run", { n: run ? "Урсгалыг зогсоох" : "Урсгалыг үргэлжлүүлэх", icon: run ? "pause" : "play" }); }
      else if (k === "hid") { st.hid = ["phase", "iq", "pn", "pa"][Math.floor(Math.random() * 4)]; X.setParam("mod", "qam16"); X.setParam("eb", 18); X.setParam("imp", "hid"); setup(); burst(3000); X.result("Хүлээн авагчид үл мэдэгдэх гажуудал орлоо. 16-QAM диаграммын <b>хэлбэрийг</b> ажиглаж шалтгааныг сонго."); }
      else if (k === "chk") { if (X.p.imp !== "hid" || !st.hid) return X.note("Эхлээд «Нууц гажуудал» товчийг дарна уу.", true); const ok = X.p.dg === st.hid; X.step(4); X.result(verdict(ok, ok ? `${IMP[st.hid]}. ${{ phase: "Тээгч сэргээлтийн гогцоог (PLL) тохируулна.", iq: "I ба Q замын өсгөлт, ортогональ байдлыг засна.", pn: "Фазын шуугиан багатай осциллятор эсвэл өргөн зурвастай PLL хэрэгтэй.", pa: "Өсгөгчийн оролтын нөөцийг (back-off) нэмэх эсвэл урьдчилсан гажуудуулалт хийнэ." }[st.hid]}` : "Диаграмм эргэсэн үү, нумаар суниасан уу, ташсан уу, гадна цэг шахагдсан уу гэдгийг дахин хар.")); }
      else { setup(); X.result(null); }
    },
    tick(dt) {
      t0 += dt; const s = sg();
      if (run) { acc += dt * X.p.rate; let n = Math.min(40, Math.floor(acc)); acc -= n; const t = imp(); while (n--) { sym(s, t); const x = pmap(R.i), z = -pmap(R.q); hit(x, z); const b = bp[bi], i = bi; bi = (bi + 1) % NB; b.x = x; b.z = z + FZ0; b.t = 0; balls.color(i, R.e ? "#ef4444" : "#86efac"); } if (gF(dt)) { field(); bR.dirty(); } }
      for (let i = 0; i < NB; i++) { const b = bp[i]; if (b.t >= 1) continue; b.t += dt * 1.6; if (b.t >= 1) balls.hide(i); else balls.set(i, b.x, 0.35 + 2.1 * (1 - b.t * b.t), b.z, 0.055); }
      const A = [], B = []; for (let i = 0; i <= 60; i++) { const u = i / 60; A.push([-4.6 + u * 1.9, 0.95 + sigAt(t0 * 0.8 - u * 2 + 40) * 0.2, 0.2]); B.push([2.75 + u * 1.8, 0.95 + (sigAt(t0 * 0.8 - u * 2 + 36) + s * 1.3 * Math.sin(i * 12.9898 + Math.floor(t0 * 12)) * Math.cos(i * 4.1)) * 0.2, 0.2]); } wav.set(A); wav2.set(B);
      lb.set(`BER ${st.err ? sci(st.err / st.bits) : st.bits > 100 ? "< " + sci(3 / st.bits) : "—"}`);
    },
    busy: () => run,
    read: () => [["Битийн алдаа", `${nfi(st.err)} / ${nfi(st.bits)}`], ["BER хэмжсэн", st.err ? sci(st.err / st.bits) : st.bits > 100 ? "< " + sci(3 / st.bits) : "—"], ["BER онол", sci(ber(X.p.mod, X.p.eb))], ["Спектрийн үр ашиг", nf(eta(X.p.mod), 2), "бит/с/Гц"], ["Шенноны хязгаар", nf(shan(eta(X.p.mod)), 1), "дБ"], ["EVM", nf(Math.sqrt(st.ev / Math.max(1, st.ns)) * 100, 1), "%"]],
    snap: () => pack({ ...st, run: run ? 1 : 0 }),
    load(s) { setup(); const sv = {}; Object.assign(sv, st); keep(sv, s); st.hid = sv.hid = sv.hid in IMP ? sv.hid : ""; burst(1500); Object.assign(st, sv); run = s?.run !== 0; X.act("run", { n: run ? "Урсгалыг зогсоох" : "Урсгалыг үргэлжлүүлэх", icon: run ? "pause" : "play" }); },
  };
};

/* ======================= dsp — дискретчлэл, FFT, шүүлтүүр ======================= */
/* Шалгалт: fs = 16 кГц, f₂ = 11 кГц → нуугдмал давтамж |11 − 16| = 5 кГц; fs = 8, f = 5 → 3 кГц.
   N = 8 бит: SQNR = 6.02·8 + 1.76 = 49.9 дБ (бүтэн далайцын синусаар хэмжсэн нь ±0.5 дБ дотор). FIR M = 32, fs = 16 кГц → бүлгийн саатал M/(2fs) = 1.0 мс. */
M.dsp = (X, K) => {
  const st = { hid: 0, ok: 0 }, T0 = 2, X0 = -5.2, XL = 11.4, NB = 96, WN = { rect: "Тэгш өнцөгт", hann: "Ханн", hamm: "Хэмминг", blk: "Блэкман" }; // T0 — харагдах цонх, мс
  const win = (t, i, n) => { const a = TAU * i / n; return t === "rect" ? 1 : t === "hann" ? 0.5 - 0.5 * Math.cos(a) : t === "hamm" ? 0.54 - 0.46 * Math.cos(a) : 0.42 - 0.5 * Math.cos(a) + 0.08 * Math.cos(2 * a); };
  const alias = (f, fs) => Math.abs(f - fs * Math.round(f / fs)), A1 = 0.55, A2 = 0.3;
  let R = null, dirty = true;
  const f2 = () => st.hid || X.p.f2;
  /* ---- загвар: аналог дохио → (эсрэг-алиас шүүлтүүр) → дискретчлэл → квантчлал → тоон шүүлтүүр → цонх → FFT ---- */
  const aaf = (f, fs) => X.p.aaf ? 1 / Math.sqrt(1 + (f / (0.4 * fs)) ** 12) : 1;
  function coef(fs) {
    const fc = Math.min(X.p.fc, 0.48 * fs), w = TAU * fc / fs;
    if (X.p.flt === "fir") { const m = X.p.M, b = []; let s = 0; for (let i = 0; i <= m; i++) { const q = i - m / 2, h = (q === 0 ? w / Math.PI : Math.sin(w * q) / (Math.PI * q)) * (0.54 - 0.46 * Math.cos(TAU * i / m)); b.push(h); s += h; } return [{ b: b.map((v) => v / s), a: [1] }]; }
    if (X.p.flt === "iir") return [0.5412, 1.3066].map((q) => { const al = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + al; return { b: [(1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0], a: [1, -2 * c / a0, (1 - al) / a0] }; });
    return [];
  }
  // H(e^jω) → [модуль, фаз]
  const Hf = (C, f, fs) => { let g = 1, p = 0; for (const s of C) { const w = TAU * f / fs; let nr = 0, ni = 0, dr = 0, di = 0; s.b.forEach((v, i) => { nr += v * Math.cos(w * i); ni -= v * Math.sin(w * i); }); s.a.forEach((v, i) => { dr += v * Math.cos(w * i); di -= v * Math.sin(w * i); }); g *= Math.hypot(nr, ni) / Math.hypot(dr, di); p += Math.atan2(ni, nr) - Math.atan2(di, dr); } return [g, p]; };
  const groupD = (C, f, fs) => { const d = 0.01, q = Math.min(f, fs * 0.45); let v = Hf(C, q + d, fs)[1] - Hf(C, q, fs)[1]; while (v > Math.PI) v -= TAU; while (v < -Math.PI) v += TAU; return -v / (TAU * d); };
  const run = (C, x) => { let y = x; for (const s of C) { const o = new Float64Array(y.length); for (let n = 0; n < y.length; n++) { let v = 0; for (let i = 0; i < s.b.length && i <= n; i++) v += s.b[i] * y[n - i]; for (let i = 1; i < s.a.length && i <= n; i++) v -= s.a[i] * o[n - i]; o[n] = v; } y = o; } return y; };
  const spec = (x, n, w) => { const re = new Float64Array(n), im = new Float64Array(n); let sw = 0; for (let i = 0; i < n; i++) { const q = win(w, i, n); sw += q; re[i] = x[x.length - n + i] * q; } fft(re, im); const o = []; for (let i = 0; i <= n / 2; i++) o.push(20 * lg(Math.max(1e-6, Math.hypot(re[i], im[i]) * 2 / sw))); return o; };
  const quant = (v, b) => { const q = 2 / 2 ** b; return clamp(Math.round(v / q) * q, -1, 1 - q); };
  function calc() {
    dirty = false; const { fs, bits } = X.p, n = +X.p.nf, f1 = X.p.f1, F = f2(), g1 = A1 * aaf(f1, fs), g2 = A2 * aaf(F, fs), sig = (t) => g1 * Math.sin(TAU * f1 * t) + g2 * Math.sin(TAU * F * t + 0.7), C = coef(fs), len = n + 400, xs = new Float64Array(len);
    for (let i = 0; i < len; i++) xs[i] = quant(sig(i / fs), bits);
    const ys = run(C, xs), I = spec(xs, n, X.p.win), O = spec(ys, n, X.p.win), df = fs / n, pk = (S, f) => { const c = Math.round(alias(f, fs) / df); let m = -120; for (let i = Math.max(0, c - 3); i <= Math.min(n / 2, c + 3); i++) m = Math.max(m, S[i]); return m; };
    let ps = 0, pn = 0; const w = TAU * 0.0517314; for (let i = 0; i < 8192; i++) { const v = (1 - 2 / 2 ** bits) * Math.sin(w * i + 0.3), e = quant(v, bits) - v; ps += v * v; pn += e * e; }
    R = { fs, n, df, C, sig, xs, ys, I, O, a1: alias(f1, fs), a2: alias(F, fs), F, sq: dB(ps / pn), p1i: pk(I, f1), p1o: pk(O, f1), p2i: pk(I, F), p2o: pk(O, F), gd: X.p.flt === "fir" ? X.p.M / 2 / fs : X.p.flt === "iir" ? groupD(C, f1, fs) : 0, resp: Array.from({ length: 121 }, (_, i) => { const f = fs / 2 * i / 120; return [f, Math.max(-100, 20 * lg(Math.max(1e-6, Hf(C, f, fs)[0])))]; }) };
    scene(); bL.dirty(); bR.dirty(); X.plotSet(0, I.map((v, i) => [i * df, Math.max(-100, v)])); X.plotSet(1, X.p.flt === "none" ? [] : O.map((v, i) => [i * df, Math.max(-100, v)])); X.chartCfg({ lines: [{ x: fs / 2, n: "fs/2", c: "#dc2626" }] });
  }

  /* ---- тайз: урд эгнээ — цаг (аналог муруй, түүврүүд), ар эгнээ — спектр ба шүүлтүүрийн муруй ---- */
  K.put(K.plate(14.4, 6.2, "#cbd5e1")); K.put(K.plate(XL + 0.5, 1.3, "#1e293b", { h: 0.06 }), X0 + XL / 2, 0.1, 1.75); K.put(K.plate(XL + 0.5, 1.2, "#1e293b", { h: 0.06 }), X0 + XL / 2, 0.1, -1.35);
  const adc = K.put(K.chip({ w: 1, pins: 6, label: "АЦП" }), -6.35, 0.12, 1.75), dsp = K.put(K.chip({ w: 1, pins: 8, label: "FFT", c: "#1e3a8a" }), -6.35, 0.12, -1.35); K.cable([-6.35, 0.25, 1.1], [-6.35, 0.25, -0.75], { c: "#f59e0b", sag: -0.35, r: 0.05 }); X.tag(adc.g, "Аналог-тоон хувиргуур"); X.tag(dsp.g, "Тоон процессор: шүүлтүүр, FFT");
  const YB = 1.15, ana = K.trace(200, "#38bdf8", 0.03), out = K.trace(80, "#22c55e", 0.035), axis = K.rod(0.012, K.lit("#94a3b8", 0.3)), smp = K.inst(K.ballGeo(), 72), stem = K.inst(K.rodGeo(), 72), bar = K.inst(K.boxGeo(), NB), fr = K.trace(120, "#facc15", 0.03), head = K.mesh(K.boxGeo(), K.own("#f59e0b", { op: 0.35 })); K.root.add(axis, head); K.seg(axis, [X0, YB, 1.75], [X0 + XL, YB, 1.75]); head.scale.set(0.05, 1.9, 1.1);
  X.tag(ana.mesh, "Аналог оролт"); X.tag(smp.mesh, "Түүвэр (квантчилсан утга)"); X.tag(out.mesh, "Шүүлтүүрийн гаралт"); X.tag(bar.mesh, "Гаралтын спектр"); X.tag(fr.mesh, "Шүүлтүүрийн давтамжийн үзүүлэлт");
  const flat = (s, x, z) => { const t = K.text(s, { h: 0.3, size: 56, color: "#0f172a" }); t.rotation.x = -Math.PI / 2; t.position.set(x, 0.14, z); K.root.add(t); return t; }; flat("Урд: цагийн муж, 2 мс", X0 + 1.9, 2.72); const tE = flat("Ард: давтамжийн муж, 0 – 16 кГц", 2.9, 2.72);
  const l1 = K.label("f₁", [0, 0, 0]), l2 = K.label("f₂", [0, 0, 0]), ht = (d) => 0.02 + 1.75 * clamp((d + 90) / 90, 0, 1); let m = 0, hot = -1;
  function scene() {
    const { fs, sig, ys, xs, n } = R, px = (t) => X0 + t / T0 * XL; ana.set(Array.from({ length: 201 }, (_, i) => [px(i * T0 / 200), YB + sig(i * T0 / 200 + 160 / fs) * 0.85, 1.75])); m = Math.min(72, Math.floor(T0 * fs) + 1); smp.clear(); stem.clear();
    for (let i = 0; i < m; i++) { const x = px(i / fs), y = YB + xs[160 + i] * 0.85; smp.set(i, x, y, 1.75, fs > 24 ? 0.055 : 0.075); smp.color(i, "#f59e0b"); stem.seg(i, [x, YB, 1.75], [x, y + 1e-3, 1.75], 0.018); stem.color(i, "#fbbf24"); } hot = -1;
    const on = X.p.flt !== "none", d = R.gd * fs; out.mesh.visible = fr.mesh.visible = on; if (on) { out.set(Array.from({ length: m }, (_, i) => [px(i / fs), YB + ys[Math.min(ys.length - 1, 160 + i + Math.round(d))] * 0.85, 2.15])); fr.set(R.resp.map((p) => [X0 + p[0] / (fs / 2) * XL, 0.16 + ht(p[1]), -0.98])); }
    const bn = n / 2 / NB, b1 = Math.floor(R.a1 / R.df / bn), b2 = Math.floor(R.a2 / R.df / bn); for (let i = 0; i < NB; i++) { let v = -120; for (let k = Math.floor(i * bn); k < Math.max(Math.floor(i * bn) + 1, (i + 1) * bn); k++) v = Math.max(v, R.O[k]); bar.set(i, X0 + (i + 0.5) / NB * XL, 0.16, -1.35, XL / NB * 0.8, ht(v), 0.5); bar.color(i, Math.abs(i - b1) <= 1 ? "#22c55e" : Math.abs(i - b2) <= 1 ? "#ef4444" : "#3b82f6"); }
    const x1 = X0 + R.a1 / (fs / 2) * XL, x2 = X0 + R.a2 / (fs / 2) * XL; l1.at([x1, 0.35 + ht(R.p1o), -1.35]).set(`f₁ ${nf(R.a1, 1)} кГц`); l2.at([x2, (Math.abs(x1 - x2) < 2 ? 0.95 : 0.35) + ht(R.p2o), -1.35]).set(st.hid ? `шуугиан ${nf(R.a2, 2)} кГц` : Math.abs(R.a2 - R.F) > 1e-6 ? `${nf(R.F, 1)} → ${nf(R.a2, 1)} кГц` : `f₂ ${nf(R.a2, 1)} кГц`).hot(Math.abs(R.a2 - R.F) > 1e-6); K.setText(tE, `Ард: давтамжийн муж, 0 – ${nf(fs / 2, 1)} кГц`);
  }
  const bL = K.board({ ...BL, title: "Цагийн муж", draw(c, W, H) {
    if (!R) return; const on = X.p.flt !== "none", d = Math.round(R.gd * R.fs), y = panel(c, 8, 8, W - 16, H - 16, { t: "Оролт ба гаралт", sub: `fs = ${R.fs} кГц · ${X.p.bits} бит`, s: 34 }), hold = []; for (let i = 0; i < T0 * R.fs; i++) hold.push([i / R.fs, R.xs[160 + i]], [(i + 1) / R.fs, R.xs[160 + i]]);
    plot(c, 14, y - 6, W - 34, H - y - 12, [{ pts: Array.from({ length: 241 }, (_, i) => [i * T0 / 240, R.sig(i * T0 / 240 + 160 / R.fs)]), c: "#0ea5e9", w: 3, n: "Аналог" }, { pts: hold, c: "#f59e0b", w: 2.5, n: "Түүвэр, квант" }, ...(on ? [{ pts: Array.from({ length: Math.floor(T0 * R.fs) + 1 }, (_, i) => [i / R.fs, R.ys[Math.min(R.ys.length - 1, 160 + i + d)]]), c: "#16a34a", w: 5, n: "Шүүсэн" }] : [])], { xr: [0, T0], yr: [-1, 2.4], s: 26, xl: "Хугацаа, мс" }); } });
  const bR = K.board({ ...BR, title: "Спектр", draw(c, W, H) {
    if (!R) return; const y = panel(c, 8, 8, W - 16, H - 16, { t: "Спектр (FFT)", sub: `${R.n} цэг · Δf = ${nf(R.df * 1000, 1)} Гц`, s: 34 });
    plot(c, 14, y - 6, W - 34, H - y - 12, [{ pts: R.I.map((v, i) => [i * R.df, v]), c: X.p.flt === "none" ? "#2563eb" : "#94a3b8", w: 3 }, ...(X.p.flt === "none" ? [] : [{ pts: R.O.map((v, i) => [i * R.df, v]), c: "#16a34a", w: 4 }, { pts: R.resp, c: "#f59e0b", w: 3, dash: [10, 7] }])], { xr: [0, R.fs / 2], yr: [-100, 8], s: 26, xl: "Давтамж, кГц", yl: "дБ", lines: X.p.flt === "none" ? [] : [{ x: Math.min(X.p.fc, R.fs * 0.48), c: "#f59e0b" }], over: (sx) => (X.p.flt === "none" ? [["— Оролт", "#2563eb"]] : [["— Оролт", "#64748b"], ["— Гаралт", "#16a34a"], ["- - |H(f)|", "#d97706"]]).forEach(([t, k], i) => tx(c, t, sx(R.fs / 2) - 8, y + 30 + i * 32, { s: 26, w: 700, a: "right", c: k, halo: "#fff" })) }); } });
  let ph = 0;
  return {
    title: "Дискретчлэл, FFT, тоон шүүлтүүр",
    goal: "Хэрэгтэй дохио <b>f₁</b> ба саад <b>f₂</b>-ийг дискретчилж, нуугдмал давтамж (aliasing), квантчлалын шуугиан, цонхны нөлөөг хэмжээд, саадыг <b>−40 дБ</b>-ээс доош дарах тоон шүүлтүүр зохиох.",
    theory: "<p><b>Найквистийн нөхцөл:</b> f<sub>s</sub> &gt; 2f<sub>max</sub>. Үгүй бол нуугдмал давтамж <b>f<sub>a</sub> = |f − f<sub>s</sub>·round(f/f<sub>s</sub>)|</b> гарна; түүнийг дискретчилсний дараа арилгах боломжгүй тул АЦП-ийн өмнө аналог эсрэг-алиас шүүлтүүр тавина.</p><p><b>Квантчлал:</b> SQNR ≈ <b>6.02·N + 1.76 дБ</b> (бүтэн далайцын синус).</p><p><b>FFT:</b> X[k] = Σ x[n]·w[n]·e<sup>−j2πkn/N</sup>, ялгах чадвар Δf = f<sub>s</sub>/N. Цонх w[n] нь спектрийн асгаралтыг багасгана: хажуугийн дэлбэн тэгш өнцөгт −13, Ханн −31, Хэмминг −43, Блэкман −58 дБ.</p><p><b>FIR</b> (цонхолсон sinc): шугаман фаз, саатал M/(2f<sub>s</sub>). <b>IIR</b> (Баттерворт, 4-р эрэмбэ, билинеар хувиргалт): цөөн үйлдэл, −24 дБ/октав, гэхдээ фаз шугаман бус.</p>",
    steps: ["fs-ийг 2f₂-оос бага болгож саадын нуугдмал давтамжийг ажиглана.", "Битийн тоог өөрчилж SQNR-ийг 6.02N + 1.76-тай тулгана.", "Цонхны төрлийг сольж спектрийн асгаралтыг харьцуулна.", "FIR эсвэл IIR шүүлтүүрээр саадыг f₁-ээс 40 дБ доош дарж бүртгэнэ.", "«Нууц шуугиан»-ы жинхэнэ давтамжийг fs-ийг хоёроос олон утгаар сольж олно."],
    kit: ["Хоёр давтамжтай аналог эх үүсвэр", "АЦП (2–16 бит, 4–32 кГц)", "FFT процессор, 4 төрлийн цонх", "FIR ба IIR шүүлтүүр"],
    params: [
      { k: "f1", n: "Хэрэгтэй дохио f₁", u: "кГц", min: 0.2, max: 4, step: 0.1, v: 1 }, { k: "f2", n: "Саад f₂", u: "кГц", min: 1, max: 40, step: 0.5, v: 5 }, { k: "fs", n: "Дискретчлэх давтамж fs", u: "кГц", min: 4, max: 32, step: 1, v: 16 }, { k: "bits", n: "Квантчлалын бит N", min: 2, max: 16, step: 1, v: 8 }, { k: "aaf", n: "Эсрэг-алиас шүүлтүүр (аналог)", bool: true, v: false },
      { k: "win", n: "Цонх", opts: Object.entries(WN), v: "hann" }, { k: "nf", n: "FFT-ийн урт", opts: [["256", "256"], ["1024", "1024"]], v: "1024" }, { k: "flt", n: "Тоон шүүлтүүр", opts: [["none", "Байхгүй"], ["fir", "FIR (цонхолсон sinc)"], ["iir", "IIR (Баттерворт 4)"]], v: "none" }, { k: "fc", n: "Таслах давтамж fc", u: "кГц", min: 0.5, max: 8, step: 0.1, v: 2 }, { k: "M", n: "FIR эрэмбэ M", min: 8, max: 128, step: 8, v: 32 }, { k: "gs", n: "Миний таамаг: жинхэнэ давтамж", u: "кГц", min: 1, max: 40, step: 0.5, v: 10 },
    ],
    actions: [{ k: "rec", n: "Хэмжиж бүртгэх", icon: "rec", pri: true }, { k: "hid", n: "Нууц шуугиан", icon: "bolt" }, { k: "chk", n: "Таамгийг шалгах", icon: "check" }, { k: "clr", n: "Шуугианыг авах", icon: "reset" }],
    chart: { x: "Давтамж, кГц", y: "Түвшин, дБ", type: "line", yr: [-100, 5], series: [{ n: "Оролт", c: "#94a3b8" }, { n: "Гаралт", c: "#16a34a" }] },
    cols: ["fs, кГц", "N, бит", "f₂ → fₐ, кГц", "SQNR онол", "SQNR хэмжсэн", "Саад, дБ (f₁-ээс)"],
    view: VIEW(K),
    reset() { st.hid = 0; calc(); },
    onParam(k) { if (k === "gs") return; dirty = true; if ((k === "fs" || k === "f2") && X.p.fs < 2 * f2()) X.step(0); if (k === "bits") X.step(1); if (k === "win") X.step(2); },
    onAction(k) {
      if (dirty) calc();
      if (k === "rec") {
        const rel = R.p2o - R.p1o, th = 6.02 * X.p.bits + 1.76, drop = R.p1i - R.p1o, al = Math.abs(R.a2 - R.F) > 1e-6, ok = rel <= -40 && drop < 1 && R.a1 === X.p.f1; if (ok) X.step(3);
        X.row([R.fs, X.p.bits, st.hid ? `? → ${nf(R.a2, 2)}` : `${nf(R.F, 1)} → ${nf(R.a2, 1)}`, nf(th, 1), nf(R.sq, 1), nf(rel, 1)]);
        X.result(verdict(ok, `Саад f₁-ээс ${nf(-rel, 1)} дБ доогуур (зорилт ≥ 40 дБ), f₁-ийн сулрал ${nf(Math.max(0, drop), 1)} дБ, саатал ${nf(R.gd, 2)} мс. SQNR ${nf(R.sq, 1)} дБ (онол ${nf(th, 1)}). ` + (al ? (st.hid ? "Харагдаж буй давтамж нь нуугдмал байж болзошгүй — fs-ийг сольж шалга." : `f₂ = ${nf(R.F, 1)} кГц нь fs/2-оос их тул ${nf(R.a2, 1)} кГц дээр <b>хуурамчаар</b> гарч байна${X.p.aaf ? "; эсрэг-алиас шүүлтүүр түүнийг дарж байна." : ": эсрэг-алиас шүүлтүүр хэрэгтэй."}`) : ok ? "Шүүлтүүр шаардлага хангалаа." : "fc, M эсвэл шүүлтүүрийн төрлөө тохируул.")));
      } else if (k === "hid") { const r = rng(seed0()); st.hid = r.int(18, 78) / 2; st.ok = 0; X.setParam("aaf", false); X.setParam("flt", "none"); calc(); X.result("Систем рүү 9–39 кГц-ийн хооронд үл мэдэгдэх шуугиан орлоо. Дор хаяж хоёр өөр <b>fs</b>-д улаан баганын давтамжийг тэмдэглэж, f = k·fs ± fₐ нөхцөлийг зэрэг хангах f-ийг ол."); }
      else if (k === "chk") { if (!st.hid) return X.note("Эхлээд «Нууц шуугиан» товчийг дарна уу.", true); const ok = Math.abs(X.p.gs - st.hid) < 0.3, fit = Math.abs(alias(X.p.gs, R.fs) - R.a2) < 0.3; st.ok = ok ? 1 : 0; X.step(4); X.result(verdict(ok, ok ? `Шуугианы жинхэнэ давтамж ${nf(st.hid, 1)} кГц. fs &gt; ${nf(2 * st.hid, 0)} кГц эсвэл эсрэг-алиас шүүлтүүр хэрэгтэй.` : fit ? `${nf(X.p.gs, 1)} кГц нь fs = ${R.fs} кГц-д таарч байгаа ч өөр fs-д таарахгүй. Өөр fs-ээр дахин хэмж.` : `${nf(X.p.gs, 1)} кГц нь fs = ${R.fs} кГц-д ${nf(alias(X.p.gs, R.fs), 2)} кГц дээр гарах ёстой, харин ${nf(R.a2, 2)} кГц хэмжигдлээ.`)); }
      else { st.hid = 0; calc(); X.result(null); }
    },
    tick(dt) { if (dirty) calc(); ph = (ph + dt * 0.16) % 1; head.position.set(X0 + ph * XL, 0.2, 1.75); const i = Math.floor(ph * T0 * R.fs); if (i !== hot && i < m) { if (hot >= 0) smp.color(hot, "#f59e0b"); smp.color(i, "#ffffff"); hot = i; } },
    read: () => { if (dirty) calc(); return [["Найквистийн давтамж", nf(R.fs / 2, 1), "кГц"], ["Саадын харагдах давтамж", nf(R.a2, 2), "кГц"], ["SQNR онол / хэмжсэн", `${nf(6.02 * X.p.bits + 1.76, 1)} / ${nf(R.sq, 1)}`, "дБ"], ["Саад (f₁-ээс)", nf(R.p2o - R.p1o, 1), "дБ"], ["Шүүлтүүрийн саатал", nf(R.gd, 2), "мс"], ["FFT ялгах чадвар", nf(R.df * 1000, 1), "Гц"]]; },
    snap: () => pack(st),
    load(s) { keep(st, s); calc(); },
  };
};

/* ======================= modem — хос утасны модем: шугамын код, хурд тохиролцоо, алдаа засах код ======================= */
/* Шалгалт: 2.048 Мбит/с HDB3-ийн Найквистийн давтамж 1.024 МГц, 0.4 мм-ийн хос утас α ≈ 25√f → 25.3 дБ/км, 2 км-т 50.6 дБ; 2B1Q-д f = 0.512 МГц → 17.9 дБ/км.
   Хамминг (7,4): p = 10⁻³ → нэг блокт ≥ 2 алдаа 1 − 0.999⁷ − 7·10⁻³·0.999⁶ = 2.1·10⁻⁵; код хурд 4/7 = 0.571. Q(5.2) ≈ 10⁻⁷. */
M.modem = (X, K) => {
  const CODE = { nrz: ["NRZ", 1], man: ["Манчестер", 1], hdb3: ["HDB3 (AMI)", 1], q2b1: ["2B1Q", 2] }, FEC = { none: ["Кодгүй", 8, 8], rep: ["Давталт (3,1)", 3, 1], h74: ["Хамминг (7,4)", 7, 4], h1511: ["Хамминг (15,11)", 15, 11] }, RATES = [0.256, 0.512, 1.024, 2.048, 4.096, 8.192];
  const PTX = 13.5, SPS = 32, NS = 64, NF = SPS * NS, ROWS = 7, st = { seed: 4711, fr: 0, raw: 0, fix: 0, bad: 0, log: [] };
  const att = (f, L) => 25 * Math.sqrt(f) * L; // дБ; f — МГц, L — км (0.4 мм зэс хос, загварын ойролцоо томьёо)
  let W = null, dirty = true, fr = null, run = true;
  const bitsOf = (() => { const r = rng(20); return Array.from({ length: NS * 2 }, (_, i) => i > 20 && i < 30 ? 0 : r() < 0.5 ? 0 : 1); })();
  // шугамын код → тэмдэгтийн түвшин
  function levels(code) {
    const b = bitsOf.slice(0, NS); if (code === "nrz" || code === "man") return b.map((v) => v ? 1 : -1); if (code === "q2b1") return b.map((_, i) => [-3, -1, 3, 1][bitsOf[i * 2] * 2 + bitsOf[i * 2 + 1]]);
    const o = []; let pl = -1, cnt = 0, z = 0; // HDB3: 0000 → 000V (өмнөх V-ээс хойш сондгой импульс) эсвэл B00V (тэгш)
    for (const v of b) { if (v) { pl = -pl; o.push(pl); cnt++; z = 0; continue; } o.push(0); if (++z < 4) continue; if (cnt % 2) o[o.length - 1] = pl; else { pl = -pl; o[o.length - 4] = o[o.length - 1] = pl; } cnt = z = 0; } return o;
  }
  // хос утас (√f унтралт, фаз) → хүлээн авах шүүлтүүр → тэгшлэгч → нүд, σ, BER (хагас аналитик: бодит ISI + Гаусс шуугиан)
  function channel(code, R, L, n0, eq) {
    const a = levels(code), fsym = R / CODE[code][1], df = fsym / NS, re = new Float64Array(NF), im = new Float64Array(NF); let pw = 0;
    for (let i = 0; i < NF; i++) { const s = a[Math.floor(i / SPS)], v = code === "man" && i % SPS >= SPS / 2 ? -s : s; re[i] = v; pw += v * v; }
    const g0 = 1 / Math.sqrt(pw / NF); for (let i = 0; i < NF; i++) re[i] *= g0; const tx0 = re.slice(); fft(re, im);
    const man = code === "man", fN = man ? fsym : fsym / 2, nd = un(n0 - PTX) * 1e6, eps = nd * fsym, fl = man ? 1.15 * fsym : 0.62 * fsym, agc = 10 ** (Math.min(att(fN, L), 160) / 20); let s2 = 0;
    for (let k = 0; k <= NF / 2; k++) {
      const f = k * df, A = Math.min(att(f, L), 400), h = 10 ** (-A / 20), ph = -A / 8.686, lp = 1 / Math.sqrt(1 + (f / fl) ** 8), w = (eq ? h / (h * h + eps) : agc) * lp, wr = eq ? w * Math.cos(ph) : w, wi = eq ? -w * Math.sin(ph) : 0;
      if (k) s2 += w * w * nd * df; const hr = h * Math.cos(ph), hi = h * Math.sin(ph), gr = hr * wr - hi * wi, gi = hr * wi + hi * wr;
      for (let q = 0; q < (k && k < NF / 2 ? 2 : 1); q++) { const j = q ? NF - k : k, s = q ? -gi : gi, x = re[j], y = im[j]; re[j] = x * gr - y * s; im[j] = x * s + y * gr; }
    }
    fft(re, im, true); const sig = Math.sqrt(s2), lv = code === "q2b1" ? 3 : 1, half = code === "hdb3" ? 0.5 : 1; let best = null;
    for (let ph = 0; ph < SPS * (man ? 0.5 : 1); ph++) {
      let sy = 0, sa = 0; for (let i = 0; i < NS; i++) { sy += re[(i * SPS + ph) % NF] * a[i]; sa += a[i] * a[i]; } const g = sy / sa; if (g <= 1e-9) continue; let mn = 1e9, p = 0; const d = half * g;
      for (let i = 0; i < NS; i++) { const e = re[(i * SPS + ph) % NF] - g * a[i]; if (a[i] < lv) { mn = Math.min(mn, d - e); p += Qf((d - e) / sig); } if (a[i] > -lv) { mn = Math.min(mn, d + e); p += Qf((d + e) / sig); } }
      const q = mn / sig; if (!best || q > best.q) best = { q, ph, g, open: mn / d, ber: clamp(p / NS / CODE[code][1], 0, 0.5) };
    }
    if (!best) best = { q: -9, ph: SPS / 2, g: 1, open: -1, ber: 0.5 };
    return { ...best, sig, y: re, tx: tx0, a, fN, A: att(fN, L), mar: best.q > 0 ? Math.max(-40, 20 * lg(best.q / 5.2)) : -40, lv };
  }
  // код зассаны дараах битийн алдаа (санамсаргүй алдаатай суваг)
  const post = (p, f) => { const [, n] = FEC[f]; if (f === "none") return p; if (f === "rep") return 3 * p * p - 2 * p ** 3; let s = 0, c = 1; for (let i = 0; i <= n; i++) { if (i >= 2) s += Math.min(i + 1, n) * c * p ** i * (1 - p) ** (n - i); c = c * (n - i) / (i + 1); } return Math.min(0.5, s / n); };
  const net = () => +X.p.R * FEC[X.p.fec][2] / FEC[X.p.fec][1];

  /* ---- тайз: станц → мушгиа хос → модем; дээр нь шугам дагуух долгион, урд талд хүрээ (7 кодын үг) ---- */
  K.put(K.plate(14.4, 6.2, "#cbd5e1")); const co = K.put(K.rack({ u: 5, h: 2.1, w: 1.5, d: 1, label: "Станц" }), -6.1, 0.12, -0.7), cpe = K.put(cab(K, "Модем", "#0f766e", 1.6, 0.9), 5.9, 0.12, -0.5); X.tag(co.g, "Станцын модем (DSLAM)"); X.tag(cpe.g, "Захиалагчийн модем");
  const LX = 4.9, pair = K.put(K.sculpt("twp", (s) => { for (let k = 0; k < 2; k++) for (let i = 0; i < 90; i++) { const q = (j) => { const u = j / 90, a = u * TAU * 11 + k * Math.PI; return [-5.1 + u * 10.1, 0.42 + Math.cos(a) * 0.1, -0.6 + Math.sin(a) * 0.1]; }; s.rod(q(i), q(i + 1), 0.055, k ? "#f97316" : "#e2e8f0", { seg: 6 }); } })); X.tag(pair, "Мушгиа хос утас, 0.4 мм");
  const wv = K.trace(180, "#2563eb", 0.032), z0 = K.rod(0.01, K.lit("#94a3b8", 0.2)); K.root.add(z0); K.seg(z0, [-LX, 1.35, -0.6], [LX, 1.35, -0.6]); X.tag(wv.mesh, "Шугам дагуух дохио: өнгө = түвшин");
  const cells = K.inst(K.boxGeo(), ROWS * 15), tray = K.put(K.plate(3.9, 2, "#1e293b", { h: 0.06 }), -4, 0.12, 1.75), lbF = K.label("", [0, 1, 2]), bolt = K.beam([0, 1, 0], [0, 2, 0], { c: "#facc15", r: 0.06 }); bolt.show(false);
  const lv = []; // шугамын 9 цэг дэх долгион (сулрал, бүдгэрэлт)
  function lines() {
    const fsym = +X.p.R / CODE[X.p.code][1]; for (let k = 0; k < 9; k++) { const re = W.tx.slice(), im = new Float64Array(NF), A0 = W.A * k / 8; fft(re, im); for (let j = 0; j <= NF / 2; j++) { const A = Math.max(-6, att(j * fsym / NS, X.p.L * k / 8) - A0), h = 10 ** (-Math.min(A, 200) / 20) / Math.sqrt(1 + (j / (NS * 2.4)) ** 6); re[j] *= h; im[j] *= h; if (j && j < NF / 2) { re[NF - j] *= h; im[NF - j] *= h; } } fft(re, im, true); lv[k] = { y: re, g: lerp(0.45, 0.07, clamp(A0 / 70, 0, 1)), c: ramp(1 - clamp(A0 / 70, 0, 1), "sig") }; }
  }
  function calc() { dirty = false; W = channel(X.p.code, +X.p.R, X.p.L, X.p.n0, X.p.eq); lines(); bL.dirty(); bR.dirty(); }

  /* ---- хүрээ: 7 кодын үг; завсарлуулалттай бол багана дарааллаар дамжина ---- */
  const enc = (f, r) => { const [, n] = FEC[f], w = new Uint8Array(n); if (f === "none") return w.map(() => r() < 0.5 ? 1 : 0); if (f === "rep") return w.fill(r() < 0.5 ? 1 : 0); for (let i = 1; i <= n; i++) if (i & (i - 1)) w[i - 1] = r() < 0.5 ? 1 : 0; for (let p = 1; p <= n; p <<= 1) { let x = 0; for (let i = 1; i <= n; i++) if (i & p) x ^= w[i - 1]; w[p - 1] = x; } return w; };
  const dec = (f, w) => { if (f === "none") return -1; if (f === "rep") { const m = w[0] + w[1] + w[2] >= 2 ? 1 : 0; for (let i = 0; i < 3; i++) if (w[i] !== m) return i; return -1; } let s = 0; for (let i = 1; i <= w.length; i++) if (w[i - 1]) s ^= i; return s - 1; };
  function newFrame(burst) {
    const r = rng(st.seed + st.fr * 97 + (burst ? 5 : 0)), f = X.p.fec, n = FEC[f][1], C = Array.from({ length: ROWS }, () => enc(f, r)), Y = C.map((w) => w.slice()), hit = new Uint8Array(ROWS * n), p = W.ber, tot = ROWS * n, ord = (t) => X.p.il ? (t % ROWS) * n + Math.floor(t / ROWS) : t;
    for (let t = 0; t < tot; t++) if (r() < p) hit[ord(t)] = 1; if (burst) { const s0 = r.int(0, tot - 6); for (let t = s0; t < s0 + 5; t++) hit[ord(t)] = 1; }
    let raw = 0, ok = 0, bad = 0; const fixd = new Int8Array(ROWS).fill(-1), fail = new Uint8Array(ROWS);
    C.forEach((w, a) => { let e = 0; for (let b = 0; b < n; b++) if (hit[a * n + b]) { Y[a][b] ^= 1; e++; } raw += e; const q = dec(f, Y[a]); fixd[a] = q; if (q >= 0 && q < n) Y[a][q] ^= 1; if (Y[a].some((v, i) => v !== w[i])) { fail[a] = 1; bad++; } else if (e) ok++; });
    st.fr++; st.raw += raw; st.fix += ok; st.bad += bad; fr = { n, f, C, hit, fixd, fail, raw, ok, bad, burst, t: 0 };
  }
  const isP = (f, b) => f === "rep" ? b > 0 : f === "none" ? false : !((b + 1) & b);
  function drawFrame() {
    if (!fr) return; const u = ease(clamp(fr.t / 1.6, 0, 1)), x = lerp(-4, 4, u), w = fr.n * 0.235, dn = fr.t > 2; tray.position.x = x; tray.scale.x = (w + 0.35) / 3.9;
    for (let a = 0; a < ROWS; a++) for (let b = 0; b < 15; b++) { const i = a * 15 + b; if (b >= fr.n) { cells.hide(i); continue; } const e = fr.hit[a * fr.n + b] && u > 0.5, one = fr.C[a][b] ^ (e ? 1 : 0); cells.set(i, x - w / 2 + (b + 0.5) * 0.235, 0.18, 1.75 + (a - 3) * 0.25, 0.19, e && !dn ? 0.42 : one ? 0.26 : 0.12, 0.2); cells.color(i, dn && fr.fail[a] ? "#ef4444" : dn && fr.fixd[a] === b ? "#22c55e" : e && !dn ? "#ef4444" : isP(fr.f, b) ? "#7c3aed" : "#2563eb"); }
    lbF.at([clamp(x, -3.2, 3.2), -0.55, 3.3]).set(dn ? fr.raw ? `${fr.raw} бит алдаа: ${fr.ok} үг засагдсан, ${fr.bad} эвдэрсэн` : "Алдаагүй хүрээ" : `${FEC[fr.f][0]}, 7 үг`).hot(dn && fr.bad > 0); bolt.show(!!fr.burst && u > 0.35 && u < 0.65 && Math.floor(fr.t * 20) % 2 === 0); if (fr.burst) bolt.set([x + 0.5, 2.1, 0.4], [x, 0.4, 1.5]);
  }

  /* ---- самбар ---- */
  const bL = K.board({ ...BL, title: "Нүдэн диаграмм", hz: 4, bg: "#0b1220", draw(c, WW, H) {
    if (!W) return; const y = panel(c, 8, 8, WW - 16, H - 16, { t: `Нүдэн диаграмм · ${CODE[X.p.code][0]}`, sub: `${X.p.R} Мбит/с`, dark: true, s: 34 }), x0 = 30, w = WW - 60, h = H - y - 60, cy = y + h / 2, sc = h / 2 / (W.lv * 1.5 * W.g), r = rng(3), m = X.p.code === "man" ? 1 : 2, ns = Math.min(W.sig, W.g * 3);
    c.save(); c.beginPath(); c.rect(x0, y - 4, w, h + 8); c.clip(); c.strokeStyle = "rgba(74,222,128,.5)"; c.lineWidth = 2;
    for (let i = 0; i < NS; i++) { c.beginPath(); let n = 0; for (let j = 0; j <= SPS * m; j += 2) { n = n * 0.5 + ns * 0.87 * r.g(); const v = W.y[(i * SPS + j + W.ph - SPS * m / 2 + NF * 2) % NF] + n, px = x0 + j / (SPS * m) * w, py = cy - clamp(v * sc, -h, h); j ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
    c.strokeStyle = "#fbbf24"; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(x0 + w / 2, y); c.lineTo(x0 + w / 2, y + h); c.stroke(); c.restore();
    tx(c, `Нүдний нээлт ${W.open > 0 ? nf(W.open * 100, 0) + " %" : "хаалттай"} · BER ${pe(W.ber)}`, WW / 2, H - 36, { s: 30, c: W.open > 0 && W.ber < 1e-6 ? "#86efac" : "#fca5a5", a: "center", max: WW - 40 }); } });
  const bR = K.board({ ...BR, title: "Хурд тохиролцоо", hz: 4, draw(c, WW, H) {
    if (!W) return; const y = panel(c, 8, 8, WW - 16, H - 16, { t: "Хурд тохиролцоо", sub: `α·L = ${nf(W.A, 0)} дБ`, s: 34 });
    if (st.log.length) table(c, 24, y - 4, WW - 48, (H - y - 14) / 7, ["Мбит/с", "Нөөц", "Төлөв"], st.log.map(([r, m, ok]) => [r, m <= -30 ? "нүд хаалттай" : nf(m, 1) + " дБ", ok ? "Тохиров" : "Татгалзав"]), { s: 29, cw: [1, 1.5, 1.2], hl: (k) => st.log[k][2] ? "#bbf7d0" : null });
    else kv(c, 30, y, WW - 60, (H - y - 18) / 5, [["Найквистийн давтамж", nf(W.fN, 3) + " МГц"], ["Шуугианы нөөц (BER 10⁻⁷)", W.mar <= -30 ? "—" : nf(W.mar, 1) + " дБ", okc(W.mar >= 6)], ["BER код засахын өмнө", pe(W.ber)], ["BER код зассаны дараа", pe(post(W.ber, X.p.fec)), "#1d4ed8"], ["Цэвэр хурд", nf(net(), 2) + " Мбит/с"]], 32); } });
  const curve = () => { const P = []; let i = RATES.length - 1; for (let L = 0.5; L <= 6; L += 0.5) { while (i >= 0 && channel(X.p.code, RATES[i], L, X.p.n0, X.p.eq).mar < 6) i--; P.push([L, i >= 0 ? RATES[i] : 0]); } X.plotSet(0, P); X.chartCfg({ lines: [{ x: X.p.L, n: "L", c: "#64748b" }] }); };
  const T = { on: false, i: 0, a: 0 };
  function trainStep() {
    const R = RATES[T.i]; X.setParam("R", String(R)); calc(); const ok = W.mar >= 6; st.log.push([R, +W.mar.toFixed(1), ok ? 1 : 0]); if (!ok && T.i > 0) { T.i--; return; }
    T.on = false; curve(); X.step(2); X.row([CODE[X.p.code][0], nf(X.p.L, 1), ok ? R : "—", nf(Math.max(-30, W.mar), 1), FEC[X.p.fec][0], nf(ok ? net() : 0, 2)]); const good = ok && net() >= 2; if (good) X.step(4);
    X.result(verdict(good, ok ? `Модемууд ${R} Мбит/с дээр тохиров (нөөц ${nf(W.mar, 1)} дБ ≥ 6). ${FEC[X.p.fec][0]}: цэвэр хурд ${nf(net(), 2)} Мбит/с, засварын дараах BER ${pe(post(W.ber, X.p.fec))}. ${good ? "2 Мбит/с-ийн зорилт биеллээ." : "Зорилт — 2 Мбит/с: шугамын код, тэгшлэгч эсвэл кодын хурдаа өөрчил."}` : "Энэ шугамд хамгийн бага хурд ч 6 дБ нөөцгүй байна: уртыг богиносгох, шуугианыг бууруулах эсвэл тэгшлэгч асаах хэрэгтэй."));
  }
  const actRun = () => X.act("run", { n: run ? "Хүрээг зогсоох" : "Хүрээ илгээх", icon: run ? "pause" : "play" }), zero = () => Object.assign(st, { fr: 0, raw: 0, fix: 0, bad: 0, log: [] }); let t0 = 0;
  return {
    title: "Хос утасны модем, алдаа засах код",
    goal: "Зэс хос утсан дээр <b>шугамын код</b>, тэгшлэгч, <b>алдаа засах код</b>-ыг сонгож, модемуудын хурд тохиролцоог ажиллуулан, өгөгдсөн зайд <b>≥ 2 Мбит/с</b> цэвэр хурдыг 6 дБ нөөцтэй гаргах.",
    theory: "<p>Хос утасны унтралт арьсны эффектээс болж <b>α ∝ √f</b>: 0.4 мм утсанд α ≈ 25·√f(МГц) дБ/км. Тиймээс кодын Найквистийн давтамж чухал: NRZ, HDB3 — R/2; Манчестер — R; <b>2B1Q</b> (4 түвшин, 2 бит/тэмдэгт) — R/4.</p><p><b>HDB3</b>: 4 дараалсан тэгийг зөрчилтэй (V) импульсээр сольж синхрончлолыг хадгална; E1 (2.048 Мбит/с) шугамд хэрэглэнэ.</p><p><b>Нүдэн диаграмм</b>: нээлт нь тэмдэгт хоорондын саад (ISI) ба шуугиан σ-г харуулна. BER ≈ Q(d/2σ); Q(5.2) ≈ 10<sup>−7</sup>; нөөц = 20·lg(q/5.2).</p><p><b>Хаммингийн код</b> (n, k) = (2<sup>m</sup> − 1, 2<sup>m</sup> − 1 − m): үг бүрт 1 алдаа засна. Кодын хурд k/n.</p><p><b>Завсарлуулалт</b> (interleaving): багц алдааг олон үгэнд тарааж засагдах боломжтой болгоно, төлбөр нь саатал.</p>",
    steps: ["Шугамын код, уртыг өөрчилж нүдэн диаграммын нээлтийг харьцуулна.", "Тэгшлэгчийг унтрааж ISI-ийн нөлөөг ажиглана.", "«Хурд тохиролцох» дарж өндрөөс доош тохирох хурдыг олно.", "«Импульсийн шуугиан» өгч Хаммингийн код ба завсарлуулалтын үр дүнг харна.", "2 Мбит/с цэвэр хурдын зорилтыг хангах хослолыг олж бүртгэнэ."],
    kit: ["Станцын ба захиалагчийн модем", "0.4 мм мушгиа хос утас 0.2–6 км", "Нүдэн диаграммын осциллограф", "Алдаа засах кодлогч, завсарлуулагч", "Импульсийн шуугианы үүсгүүр"],
    params: [
      { k: "code", n: "Шугамын код", opts: Object.entries(CODE).map(([k, v]) => [k, v[0]]), v: "hdb3" }, { k: "R", n: "Шугамын хурд R", opts: RATES.map((r) => [String(r), r + " Мбит/с"]), v: "2.048" }, { k: "L", n: "Шугамын урт L", u: "км", min: 0.2, max: 6, step: 0.1, v: 1.5 }, { k: "n0", n: "Шуугиан ба харилцан нөлөө N₀", u: "дБм/Гц", min: -140, max: -100, step: 1, v: -125 },
      { k: "eq", n: "Тэгшлэгч (equalizer)", bool: true, v: true }, { k: "fec", n: "Алдаа засах код", opts: Object.entries(FEC).map(([k, v]) => [k, v[0]]), v: "h74" }, { k: "il", n: "Завсарлуулалт", bool: true, v: false },
    ],
    actions: [{ k: "train", n: "Хурд тохиролцох", icon: "play", pri: true }, { k: "imp", n: "Импульсийн шуугиан", icon: "bolt" }, { k: "run", n: "Хүрээг зогсоох", icon: "pause" }, { k: "clr", n: "Тоолуур тэглэх", icon: "reset" }],
    chart: { x: "Урт L, км", y: "Тохирох хурд, Мбит/с", type: "both", series: [{ n: "Хамгийн их хурд (нөөц ≥ 6 дБ)", c: "#2563eb" }] },
    cols: ["Код", "L, км", "R, Мбит/с", "Нөөц, дБ", "FEC", "Цэвэр, Мбит/с"],
    view: VIEW(K),
    reset() { T.on = false; run = true; zero(); calc(); curve(); newFrame(); drawFrame(); actRun(); },
    onParam(k) { if (k === "fec" || k === "il") { if (dirty) calc(); if (fr && (fr.f !== X.p.fec || k === "il")) newFrame(); bR.dirty(); return; } dirty = true; st.log = []; T.on = false; if (k === "code" || k === "L") X.step(0); if (k === "eq") X.step(1); },
    onAction(k) {
      if (dirty) calc();
      if (k === "train") { st.log = []; T.on = true; T.i = RATES.length - 1; T.a = 0.4; X.result(null); }
      else if (k === "imp") { newFrame(true); X.step(3); const ok = !fr.bad; X.result(verdict(ok, `5 бит үргэлжилсэн импульсийн шуугиан: ${fr.raw} бит алдаатай, ${fr.ok} үг засагдаж, ${fr.bad} үг эвдэрлээ. ` + (ok ? "Завсарлуулалт багц алдааг үг бүрт 1-ээс хэтрэхгүйгээр тарааж чадлаа." : X.p.fec === "none" ? "Алдаа засах код алга." : X.p.il ? "Тарсан ч энэ кодын засах чадвараас давлаа." : "Код үг бүрт ганц алдаа засдаг тул багц алдаанд хүчгүй — завсарлуулалтыг асаа."))); }
      else if (k === "run") { run = !run; actRun(); } else { zero(); newFrame(); bR.dirty(); X.result(null); }
    },
    tick(dt) {
      if (dirty) calc(); t0 += dt; if (T.on && (T.a += dt) > 0.75) { T.a = 0; trainStep(); } if (fr) { fr.t += dt; if (fr.t > 3.6 && run) newFrame(); drawFrame(); }
      const P = []; for (let i = 0; i <= 180; i++) { const u = i / 180, q = u * 8, k = Math.min(7, Math.floor(q)), f = q - k, j = ((Math.floor((t0 * 5 - u * 16) * SPS) % NF) + NF) % NF, A = lv[k], B = lv[k + 1]; P.push([-LX + u * LX * 2, 1.35 + lerp(A.y[j] * A.g, B.y[j] * B.g, f), -0.6]); } wv.set(P, (i) => lv[Math.min(8, Math.round(i / 180 * 8))].c);
    },
    busy: () => T.on,
    read: () => { if (dirty) calc(); return [["Шугамын унтралт", nf(W.A, 1), "дБ"], ["Нүдний нээлт", W.open > 0 ? nf(W.open * 100, 0) : "0", "%"], ["Шуугианы нөөц", W.mar <= -30 ? "—" : nf(W.mar, 1), "дБ"], ["BER засахын өмнө / дараа", `${pe(W.ber)} / ${pe(post(W.ber, X.p.fec))}`], ["Цэвэр хурд", nf(net(), 2), "Мбит/с"], ["Засагдсан / эвдэрсэн үг", `${nfi(st.fix)} / ${nfi(st.bad)}`]]; },
    snap: () => pack({ ...st, run: run ? 1 : 0, tr: T.on ? T.i + 1 : 0 }),
    load(s) { calc(); curve(); keep(st, s); st.log = st.log.slice(0, 6).map((q) => [fin(+q?.[0]), fin(+q?.[1]), q?.[2] ? 1 : 0]); const c = { ...st }; st.fr = Math.max(0, st.fr - 1); newFrame(); Object.assign(st, c); run = s?.run !== 0; T.on = !!s?.tr; T.i = clamp((s?.tr | 0) - 1, 0, RATES.length - 1); T.a = 0; actRun(); bR.dirty(); },
  };
};

/* ======================= core5 — 5G цөм сүлжээ: бүртгэл, PDU сесс, сүлжээний зүсэлт ======================= */
/* Шалгалт: URLLC, µ = 1 (слот 0.5 мс), захын UPF (10 км), зүсэлттэй: агаар 1.25·0.5 = 0.63, дараалал 0.25/0.75·0.5 = 0.17, трасс 10·0.005 + 0.1 = 0.15, боловсруулалт 0.5 → нийт 1.4 мс ≤ 10 мс (5QI 82).
   Зүсэлтгүй, eMBB ачаалал 90 %: ρ = 0.98 → дараалал 24.5 мс → хангахгүй. Гэрэл шилэнд 5 мкс/км: 900 км → 4.5 мс. */
M.core5 = (X, K) => {
  const SL = { embb: ["eMBB", 1, 9, 300, "#3b82f6", 4], urllc: ["URLLC", 2, 82, 10, "#ef4444", 1.25], miot: ["MIoT", 3, 9, 300, "#22c55e", 4] }, SITE = { edge: ["Захын", 10, -1.7], reg: ["Бүсийн", 150, 1.2], cen: ["Төвийн", 900, 4] };
  const FLT = { none: "Гэмтэлгүй", key: "SIM-ийн K түлхүүр таарахгүй", nssai: "Зүсэлт зөвшөөрөгдөөгүй (S-NSSAI)", upf: "UPF ажиллахгүй", dnn: "DNN буруу" }, st = { hid: "", est: false, rej: "", ms: 0 };
  const flt = () => X.p.flt === "hid" ? st.hid || "none" : X.p.flt;

  /* ---- тайз ---- */
  K.put(K.plate(14.4, 6.2, "#cbd5e1")); const G = K.graph({ v: 7, r: 0.035, c: "#64748b" });
  const nf5 = (id, x, z, c, tag, w = 1.15) => G.node(id, { at: [x, 0.12, z], model: cab(K, id.toUpperCase(), c, w, 0.72, 0.62), tag });
  G.node("ue", { at: [-6.35, 0.12, 1.5], model: K.phone({ screen: true, h: 1.3, w: 0.7 }), tag: "UE — хэрэглэгчийн төхөөрөмж" }); G.node("gnb", { at: [-4.3, 0.12, 0.5], model: K.tower({ h: 2.5 }), ay: 1.1, tag: "gNB — 5G суурь станц" });
  nf5("amf", -1.3, -0.1, "#7c3aed", "AMF — хандалт, шилжилт хөдөлгөөний удирдлага"); nf5("smf", 1.6, -0.1, "#0f766e", "SMF — сессийн удирдлага"); nf5("nssf", -3.4, -2.1, "#b45309", "NSSF — зүсэлт сонголт", 1.25); nf5("ausf", -1.3, -2.1, "#be185d", "AUSF — нэвтрэлт баталгаажуулалт", 1.25); nf5("udm", 0.8, -2.1, "#be185d", "UDM — захиалагчийн өгөгдөл"); nf5("pcf", 2.9, -2.1, "#b45309", "PCF — бодлого, QoS");
  G.node("upf", { at: [SITE.edge[2], 0.12, 2], model: cab(K, "UPF", "#1d4ed8", 1.15, 0.72, 0.62), tag: "UPF — хэрэглэгчийн өгөгдлийн урсгал" }); G.node("dn", { at: [6.3, 0.12, 1.6], model: K.cloud(), s: 0.75, ay: 0.5, tag: "DN — өгөгдлийн сүлжээ" });
  Object.values(SITE).forEach(([n, km, x]) => { const t = K.text(`${n} ${km} км`, { h: 0.25, size: 50, color: "#334155" }); t.rotation.x = -Math.PI / 2; t.position.set(x, 0.14, 2.8); K.root.add(t); });
  [["gnb", "amf", "#7c3aed"], ["amf", "smf"], ["amf", "nssf"], ["amf", "ausf"], ["ausf", "udm"], ["amf", "udm"], ["amf", "pcf"], ["smf", "udm"], ["smf", "pcf"], ["smf", "upf", "#0f766e"], ["gnb", "upf", "#1d4ed8"], ["upf", "dn", "#1d4ed8"]].forEach(([a, b, c]) => G.link(a, b, { c: c || "#94a3b8", r: c ? 0.055 : 0.03 }));
  const wv = K.waves({ at: [-4.3, 2.2, 0.5], c: "#38bdf8", max: 1.7, n: 3 }), lb = K.label("", [0, 1.4, 0]), scr = G.nodes.ue.model.scr;
  const qI = K.inst(K.boxGeo(), 48), qT = K.put(K.plate(1.5, 0.95, "#1e293b", { h: 0.06 }), -3.75, 0.12, 2.2); X.tag(qT, "gNB-ийн хуваарилагчийн дараалал (зүсэлт бүр нэг эгнээ)");

  /* ---- дохиоллын дараалал: [хаанаас, хаашаа, зам, мессеж, боловсруулалт мс, шалтгаан] ---- */
  const N1 = ["ue", "gnb", "amf"], R1 = ["amf", "gnb", "ue"];
  function build() {
    const f = flt(), L = [], m = (p, t, ms = 2, o = {}) => L.push({ p, t, ms, ...o }), rej = (p, t, c) => m(p, t, 2, { rej: c });
    m(N1, "Registration Request (SUCI, S-NSSAI)", 4); m(["amf", "ausf"], "Nausf_UEAuthentication"); m(["ausf", "udm"], "Nudm_UEAuthentication_Get"); m(["udm", "ausf", "amf"], "5G HE AV → 5G SE AV (RAND, AUTN)", 5); m(R1, "Authentication Request");
    if (f === "key") { m(N1, "Authentication Failure (#20)", 4, { bad: 1 }); rej(R1, "Authentication Reject", "5GMM #20 MAC failure"); return L; }
    m(N1, "Authentication Response (RES*)", 6); m(R1, "NAS Security Mode Command"); m(N1, "NAS Security Mode Complete"); m(["amf", "nssf"], "Nnssf_NSSelection_Get");
    if (f === "nssai") { m(["nssf", "amf"], "Allowed NSSAI: хоосон", 2, { bad: 1 }); rej(R1, "Registration Reject", "5GMM #62 No network slices available"); return L; }
    m(["nssf", "amf"], `Allowed NSSAI: SST = ${SL[X.p.sl][1]}`); m(["amf", "udm"], "Nudm_UECM_Registration, SDM_Get", 3); m(["amf", "pcf"], "Npcf_AMPolicyControl_Create"); m(R1, "Registration Accept (5G-GUTI)"); m(N1, "Registration Complete", 2, { reg: 1 });
    m(N1, "PDU Session Establishment Request", 3); m(["amf", "smf"], "Nsmf_PDUSession_CreateSMContext"); m(["smf", "udm"], "Nudm_SDM_Get (DNN, S-NSSAI)");
    if (f === "dnn") { m(["udm", "smf"], "DNN бүртгэлгүй", 2, { bad: 1 }); rej(["smf", "amf", "gnb", "ue"], "PDU Session Establishment Reject", "5GSM #27 Missing or unknown DNN"); return L; }
    m(["smf", "pcf"], "Npcf_SMPolicyControl_Create (QoS)", 3);
    if (f === "upf") { m(["smf", "upf"], "N4 Session Establishment Request", 2, { lost: 1, bad: 1 }); m(["smf", "upf"], "N4 дахин илгээлт — хариугүй", 60, { lost: 1, bad: 1 }); rej(["smf", "amf", "gnb", "ue"], "PDU Session Establishment Reject", "5GSM #38 Network failure"); return L; }
    m(["smf", "upf"], "N4 Session Establishment (PFCP)", 3); m(["smf", "amf"], "Namf_N1N2MessageTransfer"); m(["amf", "gnb"], "N2 PDU Session Request (QFI, N3 TEID)"); m(["gnb", "ue"], "RRC Reconfiguration", 4); m(["gnb", "amf", "smf"], "N2 Response (gNB TEID)"); m(["smf", "upf"], "N4 Session Modification", 2, { est: 1 }); return L;
  }
  let seq = [];
  /* ---- саатлын загвар (нэг чиглэл, UE ↔ N6) ---- */
  const lat = (sl = X.p.sl, load = X.p.load, iso = X.p.iso) => { const slot = 1 / 2 ** +X.p.mu, q = iso ? { embb: Math.min(0.99, load / 70), urllc: 0.25, miot: 0.3 }[sl] : Math.min(0.99, (load + 8) / 100), d = SITE[X.p.site][1], o = { slot, rho: q, air: SL[sl][5] * slot, q: q / (1 - q) * slot, tr: d * 0.005 + 0.1, pr: 0.5 }; o.sum = o.air + o.q + o.tr + o.pr; return o; };
  const cpMs = (m) => { const slot = 1 / 2 ** +X.p.mu; let t = m.ms; for (let i = 1; i < m.p.length; i++) t += m.p[i] === "ue" || m.p[i - 1] === "ue" ? 4 * slot : 0.5; return t; };

  /* ---- самбар ---- */
  const bL = K.board({ ...BL, title: "Дохиоллын дараалал", draw(c, W, H) {
    const y = panel(c, 8, 8, W - 16, H - 16, { t: "Дохиоллын дараалал", sub: `${P.i} / ${seq.length} · ${nf(st.ms, 0)} мс`, s: 34 }), v = 7, rh = (H - y - 16) / v, a = clamp(P.i - 5, 0, Math.max(0, seq.length - v));
    for (let k = 0; k < v && a + k < seq.length; k++) { const i = a + k, m = seq[i], yy = y + rh * (k + 0.5), done = i < P.i, cur = i === P.i - 1; if (cur) { rr(c, 18, yy - rh / 2, W - 36, rh, 8); c.fillStyle = m.bad || m.rej ? "#fee2e2" : "#dbeafe"; c.fill(); } const col = !done ? "#94a3b8" : m.bad || m.rej ? "#b91c1c" : "#0f172a"; tx(c, `${m.p[0].toUpperCase()} → ${m.p[m.p.length - 1].toUpperCase()}`, 30, yy, { s: 27, w: 800, c: done ? (m.bad || m.rej ? "#b91c1c" : "#1d4ed8") : "#94a3b8", max: 215 }); tx(c, m.rej && done ? m.rej : m.t, 255, yy, { s: 28, w: 600, c: col, max: W - 285 }); } } });
  const bR = K.board({ ...BR, title: "Саатлын төсөв", draw(c, W, H) {
    const y = panel(c, 8, 8, W - 16, H - 16, { t: `Саатал: ${SL[X.p.sl][0]} · 5QI ${SL[X.p.sl][2]}`, sub: `PDB ${SL[X.p.sl][3]} мс`, s: 34 }), l = lat(), mx = Math.max(l.sum, 1e-6), ok = l.sum <= SL[X.p.sl][3];
    bars(c, 28, y - 2, W - 56, (H - y) * 0.72, [["Агаарын интерфэйс", l.air, "#38bdf8", nf(l.air, 2)], ["gNB дараалал", l.q, "#f59e0b", nf(l.q, 2)], ["Трасс (N3, N6)", l.tr, "#6366f1", nf(l.tr, 2)], ["Боловсруулалт", l.pr, "#94a3b8", nf(l.pr, 2)]], { max: mx, s: 30, lw: 0.38 }); tx(c, `Нэг чиглэлд ${nf(l.sum, 1)} мс`, 30, H - 44, { s: 36, w: 800, c: okc(ok) }); pill(c, ok ? "Хангана" : "Хангахгүй", W - 230, H - 46, okc(ok), "#ffffff", 28); } });

  /* ---- тоглуулагч ---- */
  const halo = () => { for (const k in G.nodes) G.nodes[k].set({ halo: null }); const m = seq[P.i - 1]; if (m) G.nodes[m.p[m.p.length - 1]].set({ halo: m.bad || m.rej ? "err" : "info" }); };
  const screenUE = () => scr.set(st.est ? ["5G", SL[X.p.sl][0], "IP OK"] : st.rej ? ["Алдаа", "#" + (/#(\d+)/.exec(st.rej) || [0, "?"])[1]] : P.i ? ["Бүртгэл", `${P.i}/${seq.length}`] : ["UE", "Унтраалттай"]);
  const P = K.player({ n: () => seq.length, rate: () => X.p.rate,
    step(i) { const m = seq[i]; st.ms += cpMs(m); if (m.reg) X.step(1); if (m.est) st.est = true; if (m.rej) st.rej = m.rej; lb.set(m.t).hot(!!(m.bad || m.rej)); const a = G.nodes[m.p[0]], b = G.nodes[m.p[m.p.length - 1]]; lb.at([clamp((a.p.x + b.p.x) / 2, -4.4, 4.4), 2.05, (a.p.z + b.p.z) / 2]).show(true); G.send(m.p, { c: m.bad || m.rej ? "err" : "#a78bfa", size: 0.3, shape: "mail", dur: Math.max(0.25, 0.8 / X.p.rate), lost: m.lost ? 0.7 : undefined }); halo(); screenUE(); bL.dirty(); },
    seek(i) { st.ms = 0; st.est = false; st.rej = ""; for (let k = 0; k < i; k++) { const m = seq[k]; st.ms += cpMs(m); if (m.est) st.est = true; if (m.rej) st.rej = m.rej; } lb.show(false); halo(); screenUE(); bL.dirty(); },
    end: finish, state(p) { X.act("run", { n: p.on ? "Түр зогсоох" : p.i && !p.done ? "Үргэлжлүүлэх" : "Бүртгүүлэх", icon: p.on ? "pause" : "play" }); X.act("step", { disabled: p.done }); } });
  function finish() {
    if (st.rej) { X.step(4); return X.result(`Дохиолол <b>${st.rej}</b> кодоор зогслоо (${nf(st.ms, 0)} мс). ${X.p.flt === "hid" ? "Аль функцийн хариуны дараа зогссоныг хараад шалтгааныг сонгож «Оношийг шалгах» дар." : `Шалтгаан: ${FLT[flt()]}.`}`); }
    record();
  }
  function record() { const l = lat(), s = SL[X.p.sl], ok = l.sum <= s[3]; X.step(2); if (!X.p.iso) X.step(3); X.row([s[0], SITE[X.p.site][0], X.p.mu, X.p.iso ? "Тийм" : "Үгүй", X.p.load, nf(l.sum, 1), s[3]]); X.result(verdict(ok, `PDU сесс тогтлоо (${nf(st.ms, 0)} мс). ${s[0]}: нэг чиглэлийн саатал ${nf(l.sum, 1)} мс, шаардлага ${s[3]} мс (5QI ${s[2]}). ` + (ok ? X.p.iso ? "Зүсэлт тусдаа нөөцтэй тул бусад урсгалын ачаалал нөлөөлөхгүй." : "Одоогоор багтаж байна, гэхдээ дундын нөөцтэй тул eMBB ачаалал өсөхөд саатал огцом нэмэгдэнэ." : l.q > l.tr ? "Гол саатал нь <b>gNB-ийн дараалал</b>: зүсэлтийн нөөцийг тусгаарла эсвэл ачааллыг бууруул." : "Гол саатал нь <b>трасс</b>: UPF-ийг хэрэглэгчид ойртуул."))); }
  const curve = () => { const A = [], B = []; for (let q = 5; q <= 95; q += 5) { A.push([q, Math.min(60, lat(X.p.sl, q, true).sum)]); B.push([q, Math.min(60, lat(X.p.sl, q, false).sum)]); } X.plotSet(0, A); X.plotSet(1, B); X.chartCfg({ lines: [...(SL[X.p.sl][3] <= 60 ? [{ y: SL[X.p.sl][3], n: "PDB", c: "#dc2626" }] : []), { x: X.p.load, n: "ачаалал", c: "#64748b" }] }); };
  function setup(k) { if (!k || k === "sl" || k === "flt") { seq = build(); P.pause(); P.seek(0); G.clear(); X.result(null); } G.nodes.upf.move([SITE[X.p.site][2], 0.12, 2], k === "site" ? 0.6 : 0); G.nodes.upf.model.led(flt() === "upf" && X.p.flt !== "hid" ? "err" : "ok"); curve(); bL.dirty(); bR.dirty(); }
  const fl = { embb: 0, urllc: 0, miot: 0 }; let tq = 0;
  return {
    title: "5G цөм сүлжээ, сүлжээний зүсэлт",
    goal: "Төхөөрөмжийн <b>бүртгэл</b> ба <b>PDU сесс</b> тогтоох дохиоллын дарааллыг (3GPP TS 23.502) мөрдөж, <b>сүлжээний зүсэлт</b> (S-NSSAI), UPF-ийн байрлал, нумерологиор саатлын шаардлагыг хангах.",
    theory: "<p><b>Удирдлагын хавтгай</b> (TS 23.501): AMF — бүртгэл, нэвтрэлт; SMF — сесс; AUSF/UDM — түлхүүр, захиалга; NSSF — зүсэлт; PCF — бодлого. <b>Хэрэглэгчийн хавтгай:</b> gNB → UPF → DN.</p><p><b>S-NSSAI</b> = SST + SD: SST 1 — eMBB, 2 — URLLC, 3 — MIoT.</p><p><b>Саатал</b> = T<sub>агаар</sub> + T<sub>дараалал</sub> + T<sub>трасс</sub> + T<sub>боловсруулалт</sub>. Слот = 1/2<sup>µ</sup> мс; шилэнд 5 мкс/км; дараалал ≈ ρ/(1 − ρ) · слот.</p><p><b>5QI</b> (TS 23.501): 82 — саатлын төсөв (PDB) 10 мс, 9 — 300 мс.</p><p><b>Татгалзах кодууд:</b> 5GMM #20 — MAC алдаа (түлхүүр), 5GMM #62 — зөвшөөрөгдсөн зүсэлт алга, 5GSM #27 — DNN танигдаагүй, 5GSM #38 — сүлжээний алдаа.</p><p>Энд агаарын саатлыг eMBB-д 4 слот (хуваарилалттай), URLLC-д 1.25 слот (мини-слот, урьдчилсан зөвшөөрөл) гэж загварчилсан.</p>",
    steps: ["«Бүртгүүлэх» дарж мессеж бүрийн илгээгч, хүлээн авагчийг мөрдөнө.", "Бүртгэл (Registration Complete) дууссаныг шалгана.", "URLLC зүсэлтийн саатлыг UPF-ийн гурван байрлалд хэмжинэ.", "Зүсэлтийн тусгаарлалтыг унтрааж eMBB ачааллын нөлөөг харьцуулна.", "«Нууц гэмтэл»-ийг татгалзсан код, зогссон алхмаар нь оношилно."],
    kit: ["UE, gNB", "AMF, SMF, UPF", "AUSF, UDM, NSSF, PCF", "Дохиоллын шинжлүүр", "Саатал хэмжигч"],
    params: [
      { k: "sl", n: "Сүлжээний зүсэлт", opts: [["embb", "eMBB — өргөн зурвас (SST 1)"], ["urllc", "URLLC — бага саатал (SST 2)"], ["miot", "MIoT — олон мэдрэгч (SST 3)"]], v: "urllc" }, { k: "site", n: "UPF-ийн байрлал", opts: Object.entries(SITE).map(([k, v]) => [k, `${v[0]} (${v[1]} км)`]), v: "edge" }, { k: "mu", n: "Нумерологи µ", opts: [["0", "µ = 0 — 15 кГц, 1 мс"], ["1", "µ = 1 — 30 кГц, 0.5 мс"], ["2", "µ = 2 — 60 кГц, 0.25 мс"], ["3", "µ = 3 — 120 кГц, 0.125 мс"]], v: "1" },
      { k: "load", n: "eMBB-ийн ачаалал", u: "%", min: 5, max: 95, step: 1, v: 60 }, { k: "iso", n: "Зүсэлт бүрт тусдаа нөөц", bool: true, v: true }, { k: "flt", n: "Гэмтэл", opts: [...Object.entries(FLT), ["hid", "Нууц гэмтэл"]], v: "none" }, { k: "dg", n: "Миний онош", opts: Object.entries(FLT).slice(1), v: "key" }, { k: "rate", n: "Мессежийн хурд", u: "/с", min: 0.5, max: 6, step: 0.5, v: 2 },
    ],
    actions: [{ k: "run", n: "Бүртгүүлэх", icon: "play", pri: true }, { k: "step", n: "Нэг мессеж", icon: "plus" }, { k: "end", n: "Төгсгөл рүү", icon: "check" }, { k: "hid", n: "Нууц гэмтэл", icon: "bolt" }, { k: "chk", n: "Оношийг шалгах", icon: "search" }],
    chart: { x: "eMBB ачаалал, %", y: "Саатал, мс", type: "line", yr: [0, 30], series: [{ n: "Тусдаа нөөц", c: "#16a34a" }, { n: "Дундын нөөц", c: "#e11d48" }] },
    cols: ["Зүсэлт", "UPF", "µ", "Тусдаа", "Ачаалал, %", "Саатал, мс", "PDB, мс"],
    view: VIEW(K),
    reset() { st.hid = ""; setup(); G.clear(); },
    onParam(k) { if (k !== "rate" && k !== "dg") setup(k); },
    onAction(k) {
      if (k === "run") { X.step(0); P.toggle(); } else if (k === "step") { X.step(0); P.pause(); P.next(); } else if (k === "end") { P.pause(); P.seek(P.n); finish(); }
      else if (k === "hid") { st.hid = ["key", "nssai", "upf", "dnn"][Math.floor(Math.random() * 4)]; X.setParam("flt", "hid"); setup(); X.result("Сүлжээнд үл мэдэгдэх гэмтэл орлоо. Дохиоллыг ажиллуулж, хаана зогсож ямар код ирснийг тэмдэглэ."); }
      else { if (X.p.flt !== "hid" || !st.hid) return X.note("Эхлээд «Нууц гэмтэл» товчийг дарна уу.", true); if (!st.rej) return X.note("Дохиоллыг эхлээд төгсгөл хүртэл ажиллуулна уу.", true); const ok = X.p.dg === st.hid; X.result(verdict(ok, ok ? `${FLT[st.hid]} (${st.rej}). ${{ key: "SIM ба UDM-ийн K/OPc түлхүүрийг тулгана.", nssai: "UDM дэх захиалсан S-NSSAI болон NSSF-ийн тохиргоог засна.", upf: "UPF-ийн N4 (PFCP) холболт, процессыг сэргээнэ.", dnn: "UE-ийн APN/DNN тохиргоог UDM-ийн бүртгэлтэй тааруулна." }[st.hid]}` : `${st.rej} код нь өөр функцийн алдааг заана — онолын хэсгийн кодуудтай тулга.`)); }
    },
    tick(dt) {
      wv.set(P.on || st.est); const l = {}; tq += dt; for (const k in SL) l[k] = lat(k).rho; let n = 0; Object.keys(SL).forEach((k, a) => { const q = Math.min(8, Math.ceil(l[k] / (1 - l[k]) * (0.7 + 0.3 * Math.sin(tq * 3 + a * 2)))); for (let i = 0; i < 8; i++) { const j = a * 16 + i; if (i < q) { qI.set(j, -3.2 - i * 0.155, 0.18, 1.92 + a * 0.28, 0.12, 0.2, 0.2); qI.color(j, X.p.iso ? SL[k][4] : SL[["embb", "embb", "urllc", "embb", "miot"][(i + a) % 5]][4]); n++; } else qI.hide(j); } });
      if (st.est) for (const k in SL) { if (k !== X.p.sl && k !== "embb") continue; fl[k] += dt * (k === "embb" ? X.p.load / 14 : 2); if (fl[k] >= 1) { fl[k] -= 1; G.send(Math.random() < 0.6 ? ["ue", "gnb", "upf", "dn"] : ["dn", "upf", "gnb", "ue"], { c: SL[k][4], size: 0.2, v: 5 }); } }
    },
    busy: () => P.on,
    read: () => { const l = lat(); return [["Алхам", `${P.i} / ${P.n}`], ["Төлөв", st.est ? "PDU сесс идэвхтэй" : st.rej ? "Татгалзсан" : P.i ? "Дохиолол явагдаж байна" : "Салгаатай"], ["Дохиоллын хугацаа", nf(st.ms, 0), "мс"], ["Нэг чиглэлийн саатал", nf(l.sum, 2), "мс"], ["Шаардлага (PDB)", String(SL[X.p.sl][3]), "мс"], ["Нөөцийн ачаалал ρ", nf(l.rho, 2)]]; },
    snap: () => pack({ ...st, pl: P.snap() }),
    load(s) { keep(st, s); const h = st.hid; seq = build(); st.hid = h; G.nodes.upf.move([SITE[X.p.site][2], 0.12, 2]); P.load(s?.pl); curve(); bL.dirty(); bR.dirty(); },
  };
};

/* ======================= switch — холболтын талбай: Клос (S-S-S), T-S-T, хэлхээ ба пакет холболт ======================= */
/* Шалгалт: N = 16, n = r = 4, m = 4: огтлолцлын цэг 2·16·4 + 4·16 = 192 (бүтэн матриц 16² = 256). Оролтын ачаалал p = 0.6, m = 4 → p′ = p·n/m = 0.6, Ли: B = (1 − 0.4²)⁴ = 0.498.
   m ≥ 2n − 1 = 7 үед Клосын нөхцөлөөр блоклолт 0. Пакет: n·p·a/m = 4·0.6·0.4/4 = 0.24, T = 25/4 = 6.25 мс → M/D/1: W = ρT/2(1 − ρ) = 0.99 мс. */
M.switch = (X, K) => {
  const n = 4, r = 4, N = 16, HOLD = 4, st = { dead: -1, att: 0, blk: 0, occT: 0, t: 0, pk: 0, pw: 0, pl: 0, call: "" }, calls = new Array(N).fill(null), outB = new Uint8Array(N), DEF = () => Object.assign(st, { att: 0, blk: 0, occT: 0, t: 0, pk: 0, pw: 0, pl: 0 }); // calls[оролт] = {o: гаралт, k: дунд модуль}
  let run = true, m = 5, flash = [], act = 0, U = [], V = []; // U[i][k] — i оролтын модуль → k дунд; V[k][j] — k → j гаралтын модуль (оролтын дугаар эсвэл −1)
  const clr = () => { U = Array.from({ length: r }, () => new Int8Array(8).fill(-1)); V = Array.from({ length: 8 }, () => new Int8Array(r).fill(-1)); calls.fill(null); outB.fill(0); act = 0; };
  const alive = (k) => k < m && k !== st.dead, meff = () => m - (st.dead >= 0 && st.dead < m ? 1 : 0);
  const put = (x, o, k) => { const i = x >> 2, j = o >> 2; calls[x] = { o, k }; outB[o] = 1; U[i][k] = x; V[k][j] = x; act++; }, drop = (x) => { const c = calls[x]; if (!c) return; U[x >> 2][c.k] = -1; V[c.k][c.o >> 2] = -1; outB[c.o] = 0; calls[x] = null; act--; };
  // дунд модуль сонгох; байхгүй бол дахин зохион байгуулалт (Паулийн гинж)
  function route(x, o) {
    const i = x >> 2, j = o >> 2, F = []; let a = -1, b = -1; for (let k = 0; k < m; k++) { if (!alive(k)) continue; const u = U[i][k] < 0, v = V[k][j] < 0; if (u && v) F.push(k); else if (u && a < 0) a = k; else if (v && b < 0) b = k; }
    if (F.length) return F[X.p.pol === "rnd" ? Math.floor(Math.random() * F.length) : 0]; if (X.p.pol !== "re" || a < 0 || b < 0) return -1;
    let c = V[a][j], to = b, from = a; const ch = []; while (c >= 0 && ch.length < 20) { ch.push([c, to]); const q = calls[c], nx = ch.length % 2 ? U[c >> 2][to] : V[to][q.o >> 2]; c = nx; const t = to; to = from; from = t; }
    const L = ch.map(([y, k]) => [y, calls[y].o, k]); L.forEach(([y]) => drop(y)); L.forEach(([y, w, k]) => put(y, w, k)); return a;
  }
  function arrive(vis) { const idle = []; for (let x = 0; x < N; x++) if (!calls[x]) idle.push(x); const fo = []; for (let o = 0; o < N; o++) if (!outB[o]) fo.push(o); if (!idle.length || !fo.length) return; const x = idle[Math.floor(Math.random() * idle.length)], o = fo[Math.floor(Math.random() * fo.length)], k = route(x, o); st.att++; if (k < 0) { st.blk++; if (vis) flash.push({ x, o, t: 0.7 }); } else put(x, o, k); }
  // оролт бүр: чөлөөт үедээ λ = p/(1−p)/h эрчмээр дуудна, дундаж h секунд ярина
  function advance(T, vis) { const lam = X.p.p / (1 - X.p.p) / HOLD; let g = 0, left = T; while (g++ < 90000) { const ra = (N - act) * lam, rd = act / HOLD, d = -Math.log(1 - Math.random()) / (ra + rd); if (d > left) { st.t += left; st.occT += act * left; break; } left -= d; st.t += d; st.occT += act * d; if (Math.random() * (ra + rd) < ra) arrive(vis); else { let k = Math.floor(Math.random() * act); for (let x = 0; x < N; x++) if (calls[x] && k-- === 0) { drop(x); break; } } } }
  const B = () => st.att ? st.blk / st.att : 0, occ = () => st.t ? st.occT / st.t / N : X.p.p, lee = (q, p) => X.p.pol === "re" && q >= n ? 0 : q >= 2 * n - 1 ? 0 : (() => { const z = clamp(p * n / q, 0, 1); return (1 - (1 - z) ** 2) ** q; })();
  // Жакобеус маягийн комбинаторик тооцоо: оролт, гаралтын модулийн бусад n − 1 шугамаас i, j нь завгүй; тэдгээрийн эзэлсэн холбоосууд бүх q модулийг хаах магадлал
  const cmb = (a, b) => { if (b < 0 || b > a) return 0; let c = 1; for (let i = 1; i <= b; i++) c = c * (a - b + i) / i; return c; };
  const jac = (q, p) => { if (X.p.pol === "re" && q >= n) return 0; let s = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = Math.min(i, q), b = Math.min(j, q); if (a + b >= q) s += cmb(n - 1, i) * p ** i * (1 - p) ** (n - 1 - i) * cmb(n - 1, j) * p ** j * (1 - p) ** (n - 1 - j) * cmb(b, q - a) / cmb(q, q - a); } return s; };
  /* пакет: гаралтын 4 дараалал, M/D/1/K */
  const ACT = 0.4, KQ = 24, Q = Array.from({ length: r }, () => ({ q: 0, w: 0, wt: 0 })), rho = () => n * X.p.p * ACT / Math.max(1, meff()), Ts = () => 25 / Math.max(1, meff());
  const mdw = () => { const q = rho(); return q < 1 ? q * Ts() / (2 * (1 - q)) : NaN; };
  function pkts(count) { const T = Ts(), q = rho(); let w = 0, s = 0; for (let i = 0; i < count; i++) { const a = -Math.log(1 - Math.random()) * T / q; w = Math.max(0, w - a); st.pk++; if (w >= KQ * T) { st.pl++; continue; } st.pw += w; w += T; s++; } return s; }

  /* ---- тайз ---- */
  K.put(K.plate(14.4, 6.2, "#cbd5e1")); const G = K.graph({ v: 5 }), zS = (i) => (i - 1.5) * 1.42, zP = (x) => zS(x >> 2) + ((x & 3) - 1.5) * 0.33, XI = -3.5, XO = 3.5, zM = (k) => m < 2 ? 0 : lerp(-2.55, 2.55, k / (m - 1));
  const box = (c) => K.sculpt("sw3|" + c, (s) => { s.rbox(1, 0.5, 1.25, 0.05, 0, 0, 0, c); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) s.sph(0.035, -0.3 + i * 0.2, 0.51, -0.45 + k * 0.3, "#e2e8f0", { seg: 6 }); });
  for (let i = 0; i < r; i++) { X.tag(K.put(box("#1d4ed8"), XI, 0.12, zS(i)), `Оролтын модуль ${i + 1}`); X.tag(K.put(box("#0f766e"), XO, 0.12, zS(i)), `Гаралтын модуль ${i + 1}`); }
  const mids = Array.from({ length: 8 }, (_, k) => { const g = K.group(K.sculpt("swm", (s) => { s.rbox(0.95, 0.42, 0.52, 0.04, 0, 0, 0, "#7c3aed"); for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) s.sph(0.028, -0.3 + a * 0.15, 0.43, -0.15 + b * 0.15, "#e2e8f0", { seg: 6 }); })), t = K.text("M1", { h: 0.24, size: 56, color: "#ffffff" }), l = K.led(0.38, 0.45, 0.18, 0.045); t.position.set(0, 0.22, 0.275); g.add(t, l); g.t = t; g.l = l; K.root.add(g); X.tag(g, `Дунд шатны ${k + 1}-р модуль`, () => breakMod(k)); return g; });
  const phI = K.inst(K.boxGeo(), N * 2), rods = K.inst(K.boxGeo(), N * 2 + 64, { shadow: false }), hot = K.inst(K.boxGeo(), N * 5, { glow: true }), ring = K.inst(K.ballGeo(), 12, { glow: true }), qb = K.inst(K.boxGeo(), r * 14), lb = K.label("", [0, 1.35, -2.9]);
  X.tag(phI.mesh, "Захиалагчийн шугам (16 оролт, 16 гаралт)"); const gx = (x) => [-5.95, 0.26, zP(x)], go = (o) => [5.95, 0.26, zP(o)], ip = (x) => [XI - 0.5, 0.34, zP(x)], op = (o) => [XO + 0.5, 0.34, zP(o)], a1 = (i, k) => [XI + 0.5, 0.34, zS(i) + (k / 7 - 0.5) * 1], b1 = (k, i) => [-0.47, 0.34, zM(k) + (i - 1.5) * 0.11], b2 = (k, j) => [0.47, 0.34, zM(k) + (j - 1.5) * 0.11], c1 = (j, k) => [XO - 0.5, 0.34, zS(j) + (k / 7 - 0.5) * 1];
  for (let i = 0; i < r; i++) { for (let x = 0; x < 4; x++) { G.node(`i${i * 4 + x}`, { at: gx(i * 4 + x), model: null, ay: 0.08 }); G.node(`o${i * 4 + x}`, { at: go(i * 4 + x), model: null, ay: 0.08 }); } G.node("a" + i, { at: [XI, 0.5, zS(i)], model: null, ay: 0.2 }); G.node("z" + i, { at: [XO, 0.5, zS(i)], model: null, ay: 0.2 }); } for (let k = 0; k < 8; k++) G.node("m" + k, { at: [0, 0.5, 0], model: null, ay: 0.15 });
  function layout() {
    const tst = X.p.kind === "tst"; mids.forEach((g, k) => { g.visible = k < m; g.position.set(0, 0.12, zM(k)); K.setText(g.t, tst ? "TS" + (k + 1) : "M" + (k + 1)); g.l.state(k === st.dead ? "err" : "ok"); G.nodes["m" + k].move([0, 0.5, zM(Math.min(k, m - 1))]); });
    rods.clear(); for (let x = 0; x < N; x++) { rods.seg(x, gx(x), ip(x), 0.032); rods.seg(N + x, op(x), go(x), 0.032); rods.color(x, "#94a3b8"); rods.color(N + x, "#94a3b8"); } for (let i = 0; i < r; i++) for (let k = 0; k < m; k++) { const q = 2 * N + i * 8 + k, c = k === st.dead ? "#fca5a5" : "#b6c2d2"; rods.seg(q, a1(i, k), b1(k, i), 0.022); rods.seg(q + 32, b2(k, i), c1(i, k), 0.022); rods.color(q, c); rods.color(q + 32, c); }
  }
  function paint(dt) {
    const pk = X.p.mode === "pkt"; for (let x = 0; x < N; x++) { const c = !pk && calls[x], h = PALX[x % 8]; phI.set(x, -6.1, 0.12, zP(x), 0.3, c ? 0.34 : 0.2, 0.22); phI.color(x, c ? h : "#64748b"); const y = outB[x] && !pk ? calls.findIndex((q) => q && q.o === x) : -1; phI.set(N + x, 6.1, 0.12, zP(x), 0.3, y >= 0 ? 0.34 : 0.2, 0.22); phI.color(N + x, y >= 0 ? PALX[y % 8] : "#64748b");
      for (let s = 0; s < 5; s++) { const q = x * 5 + s; if (!c) { hot.hide(q); continue; } const i = x >> 2, j = c.o >> 2, k = c.k, P = [[gx(x), ip(x)], [ip(x), a1(i, k)], [a1(i, k), b1(k, i)], [b1(k, i), b2(k, j)], [b2(k, j), c1(j, k)]][s]; hot.seg(q, s === 1 ? [P[0][0], 0.66, P[0][2]] : s === 3 ? [P[0][0], 0.58, P[0][2]] : P[0], s === 1 ? [P[1][0], 0.66, P[1][2]] : s === 3 ? [P[1][0], 0.58, P[1][2]] : P[1], 0.055); hot.color(q, h); } }
    flash = flash.filter((f) => (f.t -= dt) > 0); for (let i = 0; i < 12; i++) { const f = flash[i]; if (f && !pk) { ring.set(i, -6.1, 0.6, zP(f.x), 0.12 + 0.1 * f.t); ring.color(i, "#ef4444"); } else ring.hide(i); }
  }
  const PALX = ["#2563eb", "#f97316", "#16a34a", "#e11d48", "#7c3aed", "#0891b2", "#ca8a04", "#db2777"];

  /* ---- самбар ---- */
  const bL = K.board({ ...BL, title: "Блоклолт B(m)", hz: 3, draw(c, W, H) {
    const pk = X.p.mode === "pkt", y = panel(c, 8, 8, W - 16, H - 16, { t: pk ? "Пакет: дарааллын саатал" : "Дотоод блоклолт", sub: pk ? `ρ = ${nf(rho(), 2)}` : `p = ${nf(occ(), 2)} Э/шугам`, s: 34 }), ms = [1, 2, 3, 4, 5, 6, 7, 8], key = (x, y0, L) => L.forEach(([t, hex], i) => tx(c, t, x, y0 + i * 34, { s: 26, w: 700, a: "right", c: hex, halo: "#fff" }));
    if (pk) { const f = (q) => { const z = n * X.p.p * ACT / q; return z < 0.97 ? z * 25 / q / (2 * (1 - z)) : NaN; }; plot(c, 14, y - 6, W - 34, H - y - 12, [{ pts: ms.map((q) => [q, f(q)]), c: "#0891b2", dots: 8 }, { pts: st.pk > 200 ? [[meff(), st.pw / Math.max(1, st.pk - st.pl)]] : [], line: false, dots: 12, c: "#f97316" }], { xr: [0.6, 8.4], s: 26, xl: "Гаралтын суваг m", nx: 8, over: (sx) => key(sx(8.3), y + 34, [["— M/D/1 онол W, мс", "#0891b2"], ["● Хэмжсэн", "#f97316"]]) }); return; }
    plot(c, 14, y - 6, W - 34, H - y - 12, [{ pts: ms.map((q) => [q, lee(q, occ()) * 100]), c: "#2563eb", dots: 8 }, { pts: ms.map((q) => [q, jac(q, occ()) * 100]), c: "#7c3aed", dash: [10, 7] }, { pts: st.att > 20 ? [[meff(), B() * 100]] : [], line: false, dots: 13, c: "#f97316" }], { xr: [0.6, 8.4], yr: [0, 100], over: (sx, sy) => key(sx(8.3), sy(78), [["— Ли-гийн ойролцоолол", "#2563eb"], ["- - Жакобеус", "#7c3aed"], ["● Хэмжсэн", "#f97316"]]), s: 26, xl: "Дунд шатны модуль m", nx: 8, yf: (v) => v + "%", lines: [{ x: 2 * n - 1, n: "Клос 2n−1", c: "#16a34a" }] }); } });
  const bR = K.board({ ...BR, title: "Холболтын дүн", hz: 3, draw(c, W, H) {
    const pk = X.p.mode === "pkt", y = panel(c, 8, 8, W - 16, H - 16, { t: X.p.kind === "tst" ? "T-S-T талбай" : "S-S-S (Клос) талбай", sub: `N = 16, n = 4, r = 4`, s: 34 }), xp = X.p.kind === "tst" ? r * r : 2 * N * m + m * r * r;
    kv(c, 30, y - 2, W - 60, (H - y - 18) / 6, pk ? [["Илгээсэн пакет", nfi(st.pk)], ["Гаралтын ачаалал ρ", nf(rho() * 100, 0) + " %", okc(rho() < 0.9)], ["Дундаж хүлээлт (хэмжсэн)", st.pk > st.pl ? nf(st.pw / (st.pk - st.pl), 2) + " мс" : "—", "#1d4ed8"], ["M/D/1 онол", rho() < 1 ? nf(mdw(), 2) + " мс" : "тогтворгүй"], ["Буфер халих алдагдал", nf(st.pk ? st.pl / st.pk * 100 : 0, 2) + " %", okc(st.pl <= st.pk * 0.001)], ["Блоклолт", "байхгүй (хүлээнэ)"]] :
      [["Идэвхтэй холболт", `${act} / 16`], ["Оролдлого / блоклогдсон", `${nfi(st.att)} / ${nfi(st.blk)}`], ["Блоклолт хэмжсэн", st.att ? nf(B() * 100, 1) + " %" : "—", okc(B() <= 0.01)], ["Онол: Ли / Жакобеус", `${nf(lee(meff(), occ()) * 100, 1)} / ${nf(jac(meff(), occ()) * 100, 1)} %`], [X.p.kind === "tst" ? "S-шатны огтлолцол" : "Огтлолцлын цэг", `${xp} (матриц 256)`, "#1d4ed8"], ["Сувгийн бодит ашиглалт", nf(occ() * n / m * ACT * 100, 0) + " %"]], 31); } });
  const curve = () => { const p = X.p.mode === "pkt" ? 0 : occ(); X.plotSet(0, p ? [1, 2, 3, 4, 5, 6, 7, 8].map((q) => [q, lee(q, p) * 100]) : []); X.plotSet(3, p ? [1, 2, 3, 4, 5, 6, 7, 8].map((q) => [q, jac(q, p) * 100]) : []); };
  function breakMod(k) { if (k >= m) return; st.dead = st.dead === k ? -1 : k; for (let x = 0; x < N; x++) if (calls[x]?.k === st.dead) drop(x); DEF(); layout(); X.step(3); X.act("brk", { n: st.dead >= 0 ? "Модулийг сэргээх" : "Модуль гэмтээх" }); bL.dirty(); bR.dirty(); }
  function setup() { m = Math.round(X.p.m); if (st.dead >= m) st.dead = -1; clr(); DEF(); flash = []; G.clear(); qb.clear(); layout(); advance(30, false); DEF(); paint(0); curve(); bL.dirty(); bR.dirty(); X.act("brk", { n: st.dead >= 0 ? "Модулийг сэргээх" : "Модуль гэмтээх" }); }
  let tp = 0, ph = 0; const g3 = gate(3), serve = [0, 0, 0, 0];
  return {
    title: "Холболтын талбай: хэлхээ ба пакет",
    goal: "Гурван шатлалт холболтын талбайд дунд шатны модулийн тоо <b>m</b>-ийг сонгож <b>дотоод блоклолтыг ≤ 1 %</b> болгох, огтлолцлын цэгийн зардлыг бүтэн матрицтай, хэлхээ холболтыг <b>пакет холболттой</b> харьцуулах.",
    theory: "<p>N = n·r оролттой <b>гурван шатлалт (Клос)</b> талбай: огтлолцлын цэг <b>C = 2Nm + m·r²</b>, бүтэн матрицад N².</p><p><b>Клосын теорем:</b> m ≥ 2n − 1 бол талбай ямагт блоклолтгүй. m ≥ n бол идэвхтэй холболтуудыг <b>дахин зохион байгуулж</b> (Слепян–Дюгид) блоклолтгүй болгож болно.</p><p><b>Ли-гийн ойролцоолол:</b> p′ = p·n/m, B = [1 − (1 − p′)²]<sup>m</sup>. Холбоосууд хамааралгүй гэж үздэг тул B-г илүү үнэлдэг. <b>Жакобеусын</b> комбинаторик арга тухайн модулийн бусад n − 1 шугамыг л тооцдог тул бодит утгад ойр.</p><p><b>T-S-T:</b> дунд шатны модулийн үүргийг орон зайн коммутаторын <b>дотоод цагийн слот</b> гүйцэтгэнэ — математик нь ижил, харин огтлолцлын цэг r² л хэрэгтэй.</p><p><b>Пакет холболт:</b> суваг нөөцлөхгүй, ярианы идэвх a ≈ 0.4-ийг ашиглана; блоклохгүй, харин хүлээлгэнэ: M/D/1 W = ρT / 2(1 − ρ).</p>",
    steps: ["Дуудлагууд дунд шатны аль модулиар дамжихыг ажиглана.", "m-ийг 3-аас 8 хүртэл өөрчилж «Хэмжих» дарж B(m)-ийг авна.", "Замын сонголтыг «Дахин зохион байгуулах» болгож m = 4-т хэмжинэ.", "Дунд шатны нэг модулийг гэмтээж нөөц хүрэх эсэхийг шалгана.", "«Пакет» горимд ижил ачааллаар саатал, алдагдлыг хэмжиж харьцуулна."],
    kit: ["16 оролт, 16 гаралтын шугам", "Оролт, гаралтын 4 + 4 модуль", "Дунд шатны 1–8 модуль", "Дуудлагын генератор, блоклолтын тоолуур"],
    params: [
      { k: "mode", n: "Холболтын төрөл", opts: [["cir", "Хэлхээ (circuit)"], ["pkt", "Пакет (packet)"]], v: "cir" }, { k: "kind", n: "Талбайн бүтэц", opts: [["sss", "S-S-S — орон зайн Клос"], ["tst", "T-S-T — цаг-орон-цаг"]], v: "sss" }, { k: "m", n: "Дунд шатны модуль m", min: 1, max: 8, step: 1, v: 4 }, { k: "p", n: "Оролтын шугамын ачаалал p", u: "Э", min: 0.1, max: 0.9, step: 0.05, v: 0.7 },
      { k: "pol", n: "Зам сонгох арга", opts: [["rnd", "Санамсаргүй"], ["pack", "Дүүргэж сонгох (packing)"], ["re", "Дахин зохион байгуулах"]], v: "rnd" },
    ],
    actions: [{ k: "rec", n: "Хэмжих", icon: "rec", pri: true }, { k: "run", n: "Урсгалыг зогсоох", icon: "pause" }, { k: "brk", n: "Модуль гэмтээх", icon: "bolt" }, { k: "zero", n: "Тоолуур тэглэх", icon: "reset" }],
    chart: { x: "Дунд шатны модуль m", y: "Блоклолт, % (пакет: W, мс)", type: "both", xr: [0, 9], series: [{ n: "Ли-гийн онол, %", c: "#2563eb" }, { n: "Хэмжсэн блоклолт, %", c: "#f97316" }, { n: "Пакетын хүлээлт, мс", c: "#0891b2" }, { n: "Жакобеус, %", c: "#7c3aed" }] },
    cols: ["Горим", "m", "p", "Онол", "Хэмжсэн", "Огтлолцлын цэг"],
    view: VIEW(K),
    reset() { st.dead = -1; run = true; setup(); X.act("run", { n: "Урсгалыг зогсоох", icon: "pause" }); },
    onParam() { setup(); X.step(0); },
    onAction(k) {
      if (k === "rec") {
        const me = meff(), xp = X.p.kind === "tst" ? r * r : 2 * N * m + m * r * r;
        if (X.p.mode === "pkt") { DEF(); pkts(60000); const w = st.pw / Math.max(1, st.pk - st.pl), l = st.pl / st.pk, ok = w <= 10 && l <= 1e-3; X.plot(2, me, w); X.row(["Пакет", me, nf(X.p.p, 2), rho() < 1 ? nf(mdw(), 2) + " мс" : "—", nf(w, 2) + " мс", "—"]); X.step(4); X.result(verdict(ok, `Гаралтын ачаалал ρ = ${nf(rho(), 2)}, дундаж хүлээлт ${nf(w, 2)} мс${rho() < 1 ? ` (M/D/1 онол ${nf(mdw(), 2)})` : ""}, алдагдал ${nf(l * 100, 2)} %. ` + (ok ? `Ижил ${me} сувагт хэлхээ холболт Ли-гийн үнэлгээгээр ${nf(lee(me, X.p.p) * 100, 1)} % блоклогдох байсан: пакет нь ярианы завсарлагыг ашигладаг.` : "Гаралтын суваг хүрэхгүй байна: m-ийг нэм эсвэл ачааллыг бууруул."))); }
        else { DEF(); advance(6000, false); const b = B(), t = jac(me, occ()), ok = b <= 0.01; X.plot(1, me, b * 100); X.row([{ rnd: "Санамсаргүй", pack: "Дүүргэх", re: "Дахин зохион" }[X.p.pol], me, nf(occ(), 2), nf(t * 100, 1) + " %", nf(b * 100, 2) + " %", xp]); X.step(1); if (X.p.pol === "re") X.step(2); X.result(verdict(ok, `m = ${me}${st.dead >= 0 ? " (1 модуль гэмтэлтэй)" : ""}: ${nfi(st.att)} оролдлогоос ${nf(b * 100, 2)} % нь дотоод блоклолтод орлоо (Ли ${nf(lee(me, occ()) * 100, 1)} %, Жакобеус ${nf(t * 100, 1)} %). ` + (me >= 2 * n - 1 ? "m ≥ 2n − 1 = 7 тул Клосын теоремоор блоклолтгүй." : X.p.pol === "re" && me >= n ? "m ≥ n тул дахин зохион байгуулалтаар блоклолт арилсан." : ok ? "Зорилт хангагдлаа." : "Оролт, гаралт хоёулаа чөлөөтэй байсан ч дундуур нь нийцэх зам олдоогүй дуудлагууд байна.") + ` Огтлолцлын цэг ${xp}, бүтэн матриц 256${xp > 256 ? " — энэ жижиг N-д матриц хямд; Клосын давуу тал N өсөхөд гарна" : ""}.`)); paint(0); }
        curve(); bL.dirty(); bR.dirty();
      } else if (k === "run") { run = !run; X.act("run", { n: run ? "Урсгалыг зогсоох" : "Урсгалыг үргэлжлүүлэх", icon: run ? "pause" : "play" }); }
      else if (k === "brk") breakMod(st.dead >= 0 ? st.dead : m - 1); else { DEF(); bL.dirty(); bR.dirty(); X.result(null); }
    },
    tick(dt) {
      const pk = X.p.mode === "pkt"; ph += dt; if (X.p.kind === "tst") { const a = Math.floor(ph * 4) % m; mids.forEach((g, k) => { g.position.y = k === a ? 0.2 : 0.12; g.l.state(k === st.dead ? "err" : k === a ? "warn" : "ok"); }); }
      if (run && pk) { const la = n * X.p.p * ACT * 0.9; for (let j = 0; j < r; j++) { const q = Q[j]; q.w -= dt; if (q.w <= 0) { q.w = -Math.log(1 - Math.random()) / la; const x = Math.floor(Math.random() * N), o = j * 4 + Math.floor(Math.random() * 4); let k = Math.floor(Math.random() * m); if (!alive(k)) k = (k + 1) % m; if (alive(k)) G.send([`i${x}`, "a" + (x >> 2), "m" + k, "z" + j], { c: PALX[x % 8], size: 0.2, v: 7, done() { if (q.q < 14) q.q++; else flash.push({ x: 0, t: 0.1 }); } }); } if (q.q > 0) { serve[j] += dt * 0.9 * meff(); if (serve[j] >= 1) { serve[j] = 0; q.q--; G.send(["z" + j, `o${j * 4 + Math.floor(Math.random() * 4)}`], { c: "#22c55e", size: 0.2, v: 4 }); } } for (let i = 0; i < 14; i++) { const z = j * 14 + i; if (i < q.q) { qb.set(z, XO - 0.35 + (i % 5) * 0.17, 0.66 + Math.floor(i / 5) * 0.17, zS(j), 0.14, 0.14, 0.3); qb.color(z, "#f59e0b"); } else qb.hide(z); } } tp += dt; if (tp > 0.25) { tp = 0; pkts(60); } }
      else if (run) advance(dt * 1.2, true); paint(dt); lb.set(pk ? `Пакет: хүлээлт ${st.pk > st.pl ? nf(st.pw / (st.pk - st.pl), 1) : "0"} мс` : flash.length ? "Дотоод блоклолт!" : `${act} холболт · блоклолт ${nf(B() * 100, 1)} %`).hot(!pk && flash.length > 0); if (run && g3(dt)) { bL.dirty(); bR.dirty(); }
    },
    busy: () => run,
    read: () => X.p.mode === "pkt" ? [["Гаралтын ачаалал ρ", nf(rho(), 2)], ["Хүлээлт хэмжсэн", st.pk > st.pl ? nf(st.pw / (st.pk - st.pl), 2) : "—", "мс"], ["M/D/1 онол", rho() < 1 ? nf(mdw(), 2) : "—", "мс"], ["Пакетын алдагдал", nf(st.pk ? st.pl / st.pk * 100 : 0, 2), "%"]] : [["Идэвхтэй холболт", `${act} / 16`], ["Блоклолт хэмжсэн", st.att ? nf(B() * 100, 1) : "—", "%"], ["Онол: Ли / Жакобеус", `${nf(lee(meff(), occ()) * 100, 1)} / ${nf(jac(meff(), occ()) * 100, 1)}`, "%"], ["Огтлолцлын цэг", String(X.p.kind === "tst" ? r * r : 2 * N * m + m * r * r)], ["Клосын нөхцөл 2n − 1", meff() >= 7 ? "хангана" : `${meff()} < 7`]],
    snap: () => pack({ ...st, call: calls.map((c, x) => c ? [x, c.o, c.k] : 0).filter(Boolean).flat().join(","), run: run ? 1 : 0 }),
    load(s) { const d = s?.dead; st.dead = Number.isInteger(d) && d < 8 ? d : -1; setup(); clr(); keep(st, s); const a = String(st.call || "").split(",").map(Number); for (let i = 0; i + 2 < a.length; i += 3) { const [x, o, k] = [a[i], a[i + 1], a[i + 2]]; if (x >= 0 && x < N && o >= 0 && o < N && k >= 0 && k < m && !calls[x] && !outB[o] && U[x >> 2][k] < 0 && V[k][o >> 2] < 0) put(x, o, k); } run = s?.run !== 0; X.act("run", { n: run ? "Урсгалыг зогсоох" : "Урсгалыг үргэлжлүүлэх", icon: run ? "pause" : "play" }); paint(0); curve(); bL.dirty(); bR.dirty(); },
  };
};

/* ======================= voip — SIP дуудлага, RTP, хэлбэлзлийн буфер, MOS ======================= */
/* Шалгалт: G.711, 20 мс: (160 + 40 + 18) Б · 8 · 50 = 87.2 кбит/с (Ethernet дээр). G.711, d = 100 мс, алдагдалгүй: R = 93.2 − 0.024·100 = 90.8 → MOS = 1 + 0.035R + R(R − 60)(100 − R)·7·10⁻⁶ = 4.36.
   G.729A, d = 200 мс, 2 % алдагдал: Id = 4.8 + 2.5 = 7.3; Ie,eff = 11 + 84·2/(2 + 19) = 19 → R = 66.9, MOS = 3.45. Хоцролтын магадлал e^(−JB/J): JB = 60, J = 20 → 5.0 %. */
M.voip = (X, K) => {
  // кодек: нэр, кбит/с, хүрээ мс, урьдчилан харах мс, Ie, Bpl (ITU-T G.113)
  const CO = { g711: ["G.711", 64, 10, 0, 0, 4.3], plc: ["G.711 + PLC", 64, 10, 0, 0, 25.1], g729: ["G.729A + VAD", 8, 10, 5, 11, 19], g723: ["G.723.1 + VAD", 6.3, 30, 7.5, 15, 16.1] };
  const FLT = { none: "Гэмтэлгүй", busy: "Хүлээн авагч завгүй", codec: "Кодек таарахгүй", nat: "NAT/галт хана RTP-г хаасан" }, st = { hid: "", up: false, rej: "", n: 0, lost: 0, late: 0, sec: 0 };
  const flt = () => X.p.flt === "hid" ? st.hid || "none" : X.p.flt, cod = () => CO[X.p.cod], pt = () => Math.ceil(+X.p.pt / cod()[2]) * cod()[2], bw = () => (cod()[1] * pt() / 8 + 58) * 8 / pt();
  /* ---- E-загвар ---- */
  const delay = (jb = X.p.jb) => pt() + cod()[3] + X.p.net + jb, late = (jb = X.p.jb) => Math.exp(-jb / Math.max(0.5, X.p.jit)), ploss = (jb = X.p.jb) => 1 - (1 - X.p.loss / 100) * (1 - late(jb));
  const score = (d, p) => { const [, , , , ie, bpl] = cod(), id = 0.024 * d + (d > 177.3 ? 0.11 * (d - 177.3) : 0), ief = ie + (95 - ie) * p * 100 / (p * 100 + bpl), R = clamp(93.2 - id - ief, 0, 100); return { id, ief, R, mos: R <= 0 ? 1 : clamp(1 + 0.035 * R + R * (R - 60) * (100 - R) * 7e-6, 1, 4.5) }; };
  const cls = (R) => R >= 90 ? "маш сайн" : R >= 80 ? "сайн" : R >= 70 ? "дунд: зарим хүн сэтгэл дундуур" : R >= 60 ? "муу: олон хүн сэтгэл дундуур" : "хүлээн зөвшөөрөгдөхгүй";

  /* ---- тайз: ард — SIP прокси, урд — RTP зам, баруун урд — хэлбэлзлийн буфер ---- */
  K.put(K.plate(14.4, 6.2, "#cbd5e1")); const G = K.graph({ v: 6, r: 0.04, c: "#64748b" });
  G.node("a", { at: [-6.1, 0.12, 0.4], model: K.person({ c: "#2563eb" }), s: 1.05, ay: 0.7, label: "А", tag: "Дуудагч (UA А)" }); G.node("b", { at: [6.1, 0.12, 0.4], model: K.person({ c: "#e11d48" }), s: 1.05, ay: 0.7, label: "Б", tag: "Хүлээн авагч (UA Б)" });
  G.node("pa", { at: [-2.5, 0.12, -1.5], model: cab(K, "SIP 1", "#7c3aed", 1.4, 1), tag: "SIP прокси (А талын)" }); G.node("pb", { at: [2.5, 0.12, -1.5], model: cab(K, "SIP 2", "#7c3aed", 1.4, 1), tag: "SIP прокси (Б талын)" });
  G.node("r1", { at: [-3.4, 0.12, 1.3], model: K.router(), s: 0.8, tag: "Чиглүүлэгч 1" }); G.node("r2", { at: [-0.6, 0.12, 1.3], model: K.router(), s: 0.8, tag: "IP сүлжээ (хоцролт, хэлбэлзэл, алдагдал)" }); G.node("jb", { at: [3.1, 0.12, 1.5], model: K.sculpt("jbuf", (s) => s.rbox(3.3, 0.12, 1.1, 0.04, 0, 0, 0, "#1e293b").box(3.2, 0.35, 0.05, 0, 0.1, -0.5, "#475569").box(3.2, 0.12, 0.05, 0, 0.1, 0.5, "#475569")), ay: 0.35, hr: 0.01, tag: "Хэлбэлзлийн буфер (jitter buffer)" });
  [["a", "pa", "#a78bfa"], ["pa", "pb", "#a78bfa"], ["pb", "b", "#a78bfa"], ["a", "r1"], ["r1", "r2"], ["r2", "jb"], ["jb", "b"]].forEach(([a, b, c]) => G.link(a, b, c ? { c } : {}));
  const phone = [-1, 1].map((k) => K.put(K.phone({ sc: "#1d4ed8", h: 0.6, w: 0.34 }), k * 5.55, 0.75, 0.85, -k * 0.4)), wa = K.waves({ at: [-6.1, 1.75, 0.5], c: "#38bdf8", max: 0.8, n: 2, dir: "z", period: 0.9 }), wb = K.waves({ at: [6.1, 1.75, 0.5], c: "#f472b6", max: 0.8, n: 2, dir: "z", period: 0.9 }); X.tag(phone[0].g, "Дуудагчийн утас"); X.tag(phone[1].g, "Хүлээн авагчийн утас");
  const NS = 12, sl = K.inst(K.boxGeo(), NS), fw = K.put(K.firewall({ w: 0.9, h: 0.9 }), 1.0, 0.12, 1.4, Math.PI / 2), lb = K.label("", [0, 1.2, 0]), lj = K.label("", [2.9, -0.2, 2.7]);

  /* ---- SIP дараалал ---- */
  const MT = { i: ["INVITE (SDP)", "#2563eb"], t: ["100 Trying", "#94a3b8"], r: ["180 Ringing", "#f59e0b"], o: ["200 OK (SDP)", "#16a34a"], k: ["ACK", "#2563eb"], bu: ["486 Busy Here", "#ef4444"], na: ["488 Not Acceptable Here", "#ef4444"] };
  function build() { const f = flt(), L = [], m = (a, b, t) => L.push([a, b, t]); m("a", "pa", "i"); m("pa", "a", "t"); m("pa", "pb", "i"); m("pb", "pa", "t"); m("pb", "b", "i"); const e = f === "busy" ? "bu" : f === "codec" ? "na" : ""; if (e) { m("b", "pb", e); m("pb", "pa", e); m("pa", "a", e); m("a", "pa", "k"); return L; } m("b", "pb", "r"); m("pb", "pa", "r"); m("pa", "a", "r"); m("b", "pb", "o"); m("pb", "pa", "o"); m("pa", "a", "o"); m("a", "pa", "k"); m("pa", "pb", "k"); m("pb", "b", "k"); return L; }
  let seq = [], buf = [], tm = 0, play = 0; const NM = { a: "А", b: "Б", pa: "SIP 1", pb: "SIP 2" };
  const P = K.player({ n: () => seq.length, rate: () => 2.2,
    step(i) { const [a, b, t] = seq[i], A = G.nodes[a], Z = G.nodes[b]; lb.set(MT[t][0]).hot(MT[t][1] === "#ef4444").at([clamp((A.p.x + Z.p.x) / 2, -4.4, 4.4), 1.75, (A.p.z + Z.p.z) / 2]).show(true); G.send([a, b], { c: MT[t][1], shape: "mail", size: 0.32, dur: 0.42 }); bL.dirty(); },
    seek(i) { st.up = i >= seq.length && seq.length > 12; st.rej = i >= seq.length && seq.length && seq.length < 12 ? MT[seq[5][2]][0] : ""; lb.show(false); bL.dirty(); },
    end() { if (seq.length < 12) { st.rej = MT[seq[5][2]][0]; X.step(4); X.result(`Дуудлага тогтсонгүй: <b>${st.rej}</b>. ${X.p.flt === "hid" ? "Хариуны кодоор шалтгааныг оношил." : `Шалтгаан: ${FLT[flt()].toLowerCase()}.`}`); } else { st.up = true; X.step(0); lb.show(false); X.result(flt() === "nat" ? "Дуудлага тогтсон боловч <b>Б-ээс ирэх дуу сонсогдохгүй</b> байна. SIP амжилттай, RTP-ийн нэг чиглэл хаалттай." : "Дуудлага тогтлоо (200 OK, ACK). RTP урсгал явж байна — «Чанар хэмжих» дарна уу."); } X.act("call", { n: st.up ? "Таслах (BYE)" : "Залгах", icon: st.up ? "stop" : "play" }); bL.dirty(); bR.dirty(); },
    state() {} });
  /* ---- RTP: хуурай хэмжилт (пакет бүрд экспоненциал хэлбэлзэл) ---- */
  function rtp(n) { const J = X.p.jit; for (let i = 0; i < n; i++) { st.n++; if (Math.random() < X.p.loss / 100) { st.lost++; continue; } if (-Math.log(1 - Math.random()) * J > X.p.jb) st.late++; } st.sec += n * pt() / 1000; }
  const meas = () => st.n ? (st.lost + st.late) / st.n : 0;

  /* ---- самбар ---- */
  const bL = K.board({ ...BL, title: "SIP дараалал", draw(c, W, H) {
    const y = panel(c, 8, 8, W - 16, H - 16, { t: "SIP дараалал (RFC 3261)", sub: st.up ? "Яриа явагдаж байна" : st.rej ? "Татгалзсан" : `${P.i} / ${seq.length}`, s: 34 }), cx = { a: 90, pa: 330, pb: 570, b: 810 }, v = 6, rh = (H - y - 62) / v, a = clamp(P.i - v, 0, Math.max(0, seq.length - v));
    for (const k in cx) { tx(c, NM[k], cx[k], y + 8, { s: 28, w: 800, a: "center", c: "#1e3a8a" }); c.fillStyle = "#cbd5e1"; c.fillRect(cx[k] - 1.5, y + 26, 3, H - y - 48); } for (let k = 0; k < v && a + k < P.i; k++) { const [f, t, m] = seq[a + k], yy = y + 62 + rh * k; arrow(c, cx[f], yy + 8, cx[t], yy + 8, { c: MT[m][1], w: 5 }); tx(c, MT[m][0], (cx[f] + cx[t]) / 2, yy - 10, { s: 25, w: 700, a: "center", max: 226, c: "#0f172a", halo: "#f8fafc" }); } if (!P.i) tx(c, "«Залгах» товчийг дарна уу", W / 2, H / 2 + 20, { s: 34, a: "center", c: "#94a3b8" }); } });
  const bR = K.board({ ...BR, title: "Ярианы чанар (E-загвар)", hz: 4, draw(c, W, H) {
    const d = delay(), p = ploss(), s = score(d, p), y = panel(c, 8, 8, W - 16, H - 16, { t: "E-загвар (ITU-T G.107)", sub: cod()[0], s: 34 }); bars(c, 28, y - 4, W - 56, (H - y) * 0.6, [["R₀", 93.2, "#94a3b8", "93.2"], ["Саатал Id", s.id, "#f59e0b", "−" + nf(s.id, 1)], ["Кодек, алдагдал Ie", s.ief, "#ef4444", "−" + nf(s.ief, 1)], ["R үнэлгээ", s.R, okc(s.R >= 80), nf(s.R, 1)]], { max: 100, s: 30, lw: 0.38 });
    tx(c, `MOS ${nf(s.mos, 2)}`, 30, H - 66, { s: 52, w: 800, c: okc(s.mos >= 4) }); tx(c, cls(s.R), 300, H - 82, { s: 28, c: "#334155", max: W - 330 }); tx(c, `саатал ${nf(d, 0)} мс · алдагдал ${nf(p * 100, 1)} %`, 300, H - 46, { s: 27, c: "#64748b", max: W - 330 }); } });
  const curve = () => { const A = []; for (let j = 0; j <= 200; j += 5) A.push([j, score(delay(j), ploss(j)).mos]); X.plotSet(0, A); X.chartCfg({ lines: [{ y: 4, n: "MOS 4.0", c: "#16a34a" }, { x: X.p.jb, n: "буфер", c: "#64748b" }] }); };
  const best = () => { let b = [0, 0]; for (let j = 0; j <= 200; j += 5) { const v = score(delay(j), ploss(j)).mos; if (v > b[1] + 1e-9) b = [j, v]; } return b; };
  function hang() { st.up = false; st.rej = ""; st.n = st.lost = st.late = st.sec = 0; buf = []; G.clear(); seq = build(); P.pause(); P.seek(0); X.act("call", { n: "Залгах", icon: "play" }); bR.dirty(); }
  const setup = (k) => { if (!k || k === "flt") hang(); else { st.n = st.lost = st.late = st.sec = 0; } fw.g.visible = flt() === "nat" && X.p.flt !== "hid"; curve(); bR.dirty(); };
  return {
    title: "VoIP дуудлага, ярианы чанар",
    goal: "<b>SIP</b> дуудлага тогтоож, кодек, пакетчлалын хугацаа, <b>хэлбэлзлийн буферийг</b> тохируулан ярианы чанарыг <b>MOS ≥ 4.0</b> болгох, дуудлагын алдааг хариуны кодоор оношлох.",
    theory: "<p><b>Дуудлага</b> (RFC 3261): INVITE → 100 → 180 → 200 OK → ACK; дуу нь SDP-ээр тохирсон хаяг руу <b>RTP/UDP</b>-ээр шууд явна.</p><p><b>Зурвас:</b> (ачаа + 40 Б IP/UDP/RTP + 18 Б Ethernet)·8 / T<sub>пакет</sub>. G.711, 20 мс → 87.2 кбит/с.</p><p><b>Нэг чиглэлийн саатал</b> d = T<sub>пакет</sub> + кодекийн урьдчилан харах + сүлжээ + буфер; ITU-T G.114 нь 150 мс-ээс бага байхыг зөвлөдөг.</p><p><b>E-загвар</b> (G.107, хялбаршуулсан): R = 93.2 − I<sub>d</sub> − I<sub>e,eff</sub>;<br>I<sub>d</sub> = 0.024d + 0.11(d − 177.3)·H(d − 177.3);<br>I<sub>e,eff</sub> = I<sub>e</sub> + (95 − I<sub>e</sub>)·P<sub>pl</sub>/(P<sub>pl</sub> + B<sub>pl</sub>).<br>MOS = 1 + 0.035R + R(R − 60)(100 − R)·7·10<sup>−6</sup>.</p><p><b>Буферийн сонголт:</b> том буфер хоцорсон пакетыг багасгана (P = e<sup>−JB/J</sup>), харин саатлыг нэмнэ — дунд нь оновчтой утга бий.</p>",
    steps: ["«Залгах» дарж SIP мессежийн дарааллыг мөрдөн дуудлага тогтооно.", "«Чанар хэмжих»-ээр 60 секундийн RTP-ийн алдагдал, MOS-ийг бүртгэнэ.", "Буферийг өөрчилж саатал ба хоцорсон пакетын тэнцвэрийг олно.", "Кодек, пакетчлалын хугацааг сольж зурвас ба чанарыг харьцуулна.", "«Нууц гэмтэл»-ийг SIP код, RTP-ийн төлөвөөр оношилно."],
    kit: ["2 IP утас (UA)", "SIP прокси 2", "IP сүлжээ: саатал, хэлбэлзэл, алдагдлын загвар", "Хэлбэлзлийн буфер", "E-загварын тооцоолуур"],
    params: [
      { k: "cod", n: "Кодек", opts: Object.entries(CO).map(([k, v]) => [k, `${v[0]} — ${v[1]} кбит/с`]), v: "plc" }, { k: "pt", n: "Пакетчлалын хугацаа", opts: [["10", "10 мс"], ["20", "20 мс"], ["30", "30 мс"], ["40", "40 мс"], ["60", "60 мс"]], v: "20" }, { k: "net", n: "Сүлжээний саатал", u: "мс", min: 5, max: 300, step: 5, v: 60 }, { k: "jit", n: "Хэлбэлзэл (дундаж)", u: "мс", min: 1, max: 60, step: 1, v: 15 }, { k: "loss", n: "Пакетын алдагдал", u: "%", min: 0, max: 15, step: 0.5, v: 0.5 },
      { k: "jb", n: "Хэлбэлзлийн буфер", u: "мс", min: 0, max: 200, step: 5, v: 20 }, { k: "flt", n: "Гэмтэл", opts: [...Object.entries(FLT), ["hid", "Нууц гэмтэл"]], v: "none" }, { k: "dg", n: "Миний онош", opts: Object.entries(FLT).slice(1), v: "busy" },
    ],
    actions: [{ k: "call", n: "Залгах", icon: "play", pri: true }, { k: "rec", n: "Чанар хэмжих", icon: "rec" }, { k: "hid", n: "Нууц гэмтэл", icon: "bolt" }, { k: "chk", n: "Оношийг шалгах", icon: "check" }],
    chart: { x: "Хэлбэлзлийн буфер, мс", y: "MOS", type: "both", yr: [1, 4.6], series: [{ n: "E-загвар", c: "#2563eb" }, { n: "Хэмжсэн", c: "#f97316" }] },
    cols: ["Кодек", "Буфер, мс", "Саатал, мс", "Алдагдал, %", "R", "MOS", "кбит/с"],
    view: VIEW(K),
    reset() { st.hid = ""; setup(); },
    onParam(k) { if (k === "dg") return; setup(k); if (k === "cod" || k === "pt") { X.step(3); if (k === "cod") hang(); } },
    onAction(k) {
      if (k === "call") { if (st.up || st.rej) hang(); else if (P.on) P.pause(); else P.play(); }
      else if (k === "rec") {
        if (!st.up) { P.pause(); P.seek(P.n); if (st.rej) return X.result(`Дуудлага тогтохгүй байна: <b>${st.rej}</b>. Эхлээд гэмтлийг ол.`); X.act("call", { n: "Таслах (BYE)", icon: "stop" }); X.step(0); }
        if (flt() === "nat") return X.result("RTP хэмжилт: А → Б хэвийн, <b>Б → А 0 пакет</b>. Нэг талын дуу: SDP дэх дотоод хаяг эсвэл галт ханын UDP порт саад болж байна.");
        st.n = st.lost = st.late = st.sec = 0; rtp(Math.round(60000 / pt())); const p = meas(), s = score(delay(), p), [bj, bm] = best(); X.step(1); X.plot(1, X.p.jb, s.mos); X.row([cod()[0], X.p.jb, nf(delay(), 0), nf(p * 100, 1), nf(s.R, 1), nf(s.mos, 2), nf(bw(), 1)]); if (Math.abs(X.p.jb - bj) <= 10) X.step(2);
        X.result(verdict(s.mos >= 4, `MOS ${nf(s.mos, 2)} (R = ${nf(s.R, 1)}, ${cls(s.R)}). ${nfi(st.n)} пакетаас сүлжээнд ${st.lost}, буферээс хоцорч ${st.late} алдагдсан. ` + (s.mos >= 4 ? `Зурвас ${nf(bw(), 1)} кбит/с.` : bm >= 4 ? `Буферийг ${bj} мс орчим болговол MOS ${nf(bm, 2)} хүрнэ.` : s.id > s.ief ? "Гол шалтгаан нь саатал: зам, пакетчлалын хугацааг богиносго." : "Гол шалтгаан нь кодек ба алдагдал: PLC-тэй эсвэл өндөр чанарын кодек сонго."))); bR.dirty(); }
      else if (k === "hid") { st.hid = ["busy", "codec", "nat"][Math.floor(Math.random() * 3)]; X.setParam("flt", "hid"); setup("flt"); X.result("Дуудлагын замд үл мэдэгдэх гэмтэл орлоо. Залгаж үзээд хариуны код, RTP-ийн төлөвийг шалга."); }
      else { if (X.p.flt !== "hid" || !st.hid) return X.note("Эхлээд «Нууц гэмтэл» товчийг дарна уу.", true); const ok = X.p.dg === st.hid; X.step(4); X.result(verdict(ok, ok ? { busy: "486 Busy Here — хүлээн авагч завгүй; дуут шуудан эсвэл дахин залгалт тохируулна.", codec: "488 Not Acceptable Here — SDP-ийн санал дахь кодекийг хүлээн авагч дэмжихгүй; нийтлэг кодек нэмнэ.", nat: "SIP амжилттай ч RTP нэг чиглэлд хаагдсан — STUN/TURN эсвэл SBC, галт ханын UDP порт тохируулна." }[st.hid] : "Хариуны код байсан уу, дуудлага тогтсон уу, RTP хоёр чиглэлд явсан уу гэдгийг дахин шалга.")); }
    },
    tick(dt) {
      wa.set(st.up); wb.set(st.up && flt() !== "nat"); fw.g.visible = flt() === "nat" && (X.p.flt !== "hid" || st.up);
      if (st.up) { tm += dt; if (tm > 0.28) { tm = 0; rtp(1); const v = Math.random(), lost = v < X.p.loss / 100, j = -Math.log(1 - Math.random()) * X.p.jit, la = !lost && j > X.p.jb; G.send(["a", "r1", "r2", "jb"], { c: "#38bdf8", size: 0.24, v: 6 / (1 + j / 60), lost: lost ? 0.55 : undefined, done() { if (buf.length < NS) buf.push(la ? 2 : 1); } }); if (Math.random() < 0.6) G.send(["b", "jb", "r2", "r1", "a"], { c: "#f472b6", size: 0.2, v: 6, lost: flt() === "nat" ? 0.36 : undefined }); } play += dt; const need = Math.min(NS - 1, Math.round(X.p.jb / pt())); if (play > 0.28 && buf.length > need) { play = 0; const q = buf.shift(); if (q === 1) G.send(["jb", "b"], { c: "#22c55e", size: 0.24, v: 6 }); } }
      for (let i = 0; i < NS; i++) { const q = buf[i]; if (!q) { sl.hide(i); continue; } sl.set(i, 4.45 - i * 0.26, 0.26, 1.5, 0.2, 0.34, 0.6); sl.color(i, q === 2 ? "#ef4444" : "#38bdf8"); } lj.set(st.up ? `Буфер ${X.p.jb} мс · хоцорсон ${nf(st.n ? st.late / st.n * 100 : 0, 1)} %` : `Буфер ${X.p.jb} мс`);
    },
    busy: () => P.on,
    read: () => { const s = score(delay(), ploss()); return [["MOS (E-загвар)", nf(s.mos, 2)], ["R үнэлгээ", nf(s.R, 1)], ["Нэг чиглэлийн саатал", nf(delay(), 0), "мс"], ["Үр дүнтэй алдагдал", nf(ploss() * 100, 1), "%"], ["Зурвас (нэг чиглэл)", nf(bw(), 1), "кбит/с"], ["Төлөв", st.up ? "Яриа" : st.rej || (P.i ? "Холбогдож байна" : "Хүлээлт")]]; },
    snap: () => pack({ ...st, pl: P.snap() }),
    load(s) { const h = s?.hid; st.hid = typeof h === "string" && h in FLT ? h : ""; setup(); P.load(s?.pl); keep(st, s); st.hid = st.hid in FLT ? st.hid : ""; X.act("call", { n: st.up ? "Таслах (BYE)" : "Залгах", icon: st.up ? "stop" : "play" }); bL.dirty(); bR.dirty(); },
  };
};

/* ======================= sat — хиймэл дагуулын холбоо: антен чиглүүлэлт, шугамын төсөв ======================= */
/* Шалгалт: Улаанбаатар 47.92° х.ө, 106.92° з.у; дагуул 113° з.у → cos γ = cos 47.92°·cos 6.08° = 0.6665, налуу зай d = √(42157² + 6371² − 2·42157·6371·0.6665) = 38 208 км,
   өндрийн өнцөг 34.6°, азимут 180 − atan(tan 6.08°/sin 47.92°) = 171.8°. FSPL(12 ГГц) = 92.45 + 20lg12 + 20lg38208 = 205.7 дБ. D = 1.2 м, η = 0.65 → G = 41.7 дБи, θ₃ = 70λ/D = 1.46°. d/c = 127.5 мс. */
M.sat = (X, K) => {
  const RE = 6371, MU = 398600.4418, LAT = 47.92 * Math.PI / 180, LON = 106.92, D2R = Math.PI / 180, ETA = 0.65, RS = 30e6, NFN = { geo: "GEO — 35 786 км", meo: "MEO — 8 062 км", leo: "LEO — 550 км" };
  const ORB = { geo: [35786, 0, 10], meo: [8062, 0.45, 10], leo: [550, 0.025, 25] }, BAND = { "4": ["C — 4 ГГц", 0.0001071, 1.6009, 80], "12": ["Ku — 12 ГГц", 0.02386, 1.1825, 120], "20": ["Ka — 20 ГГц", 0.09164, 1.0568, 200] }; // өндөр км, өнгөрөлтийн хамгийн бага төв өнцөг рад, ажиллах доод өнцөг | k, α (ITU-R P.838), Tsys К
  // DVB-S2 (EN 302 307-1): Es/N0 босго дБ, бит/тэмдэгт
  const MC = [["QPSK 1/2", 1.0, 0.989], ["QPSK 3/4", 4.03, 1.487], ["8PSK 2/3", 6.62, 1.981], ["8PSK 3/4", 7.91, 2.228], ["16APSK 3/4", 10.21, 2.967], ["32APSK 4/5", 13.64, 3.952], ["32APSK 9/10", 16.05, 4.453]];
  const st = { wa: 0, we: 0, t: -0.35, run: false, log: 0 }, f = () => +X.p.f, h = () => ORB[X.p.orb][0];
  const period = (a) => TAU * Math.sqrt(a ** 3 / MU);
  /* ---- геометр: GEO — уртраг, MEO/LEO — толгой дээгүүр өнгөрөх (t ∈ −1…1) ---- */
  function geom() {
    const r = RE + h(); let cg, az; if (X.p.orb === "geo") { const dl = (X.p.lon - LON) * D2R; cg = Math.cos(LAT) * Math.cos(dl); az = 180 - Math.atan2(Math.tan(dl), Math.sin(LAT)) / D2R; } else { const g0 = ORB[X.p.orb][1], gm = Math.acos(RE / r), a = st.t * gm; cg = Math.cos(g0) * Math.cos(a); az = 180 + Math.atan2(Math.sin(a), Math.max(0.02, Math.tan(g0))) / D2R * -1; }
    const g = Math.acos(cg), d = Math.sqrt(r * r + RE * RE - 2 * r * RE * cg), el = Math.atan2(cg - RE / r, Math.sin(g)) / D2R; return { az: (az + 360) % 360, el, d, g };
  }
  function link() {
    const q = geom(), lam = 0.299792458 / f(), G = dB(ETA * (Math.PI * X.p.D / lam) ** 2), th = 70 * lam / X.p.D, auto = X.p.orb !== "geo", daz = auto ? 0 : ((X.p.az + st.wa - q.az + 540) % 360 - 180) * Math.cos(q.el * D2R), del = auto ? 0 : X.p.el + st.we - q.el, off = Math.hypot(daz, del), pt = Math.min(45, 12 * (off / th) ** 2), [, k, al, Ts] = BAND[X.p.f], el = Math.max(5, q.el), Lr = 3.5 / Math.sin(el * D2R), rain = X.p.rain > 0 ? k * X.p.rain ** al * Lr / (1 + 0.045 * Lr) : 0, atm = 0.25 / Math.sin(el * D2R) * (f() > 15 ? 1.6 : 1), fs = 92.45 + 20 * lg(f()) + 20 * lg(q.d), T = Ts + 275 * (1 - un(-rain)), gt = G - pt - 10 * lg(T), cn0 = X.p.eirp - fs - atm - rain + gt + 228.6, cn = cn0 - dB(RS), vis = q.el >= ORB[X.p.orb][2], mc = vis ? MC.filter((m) => cn >= m[1] + 1).pop() : null;
    return { ...q, lam, G, th, off, pt, rain, atm, fs, T, gt, cn0, cn, vis, mc, rate: mc ? RS * mc[2] : 0, dop: dopp() };
  }
  const slant = (t) => { const s = st.t; st.t = t; const d = geom().d; st.t = s; return d; }, pass = () => Math.acos(RE / (RE + h())) / Math.PI * period(RE + h()), dopp = () => { if (X.p.orb === "geo") return 0; const e = 1e-4, v = (slant(st.t + e) - slant(st.t - e)) / (2 * e) / (pass() / 2); return -v / CV * f() * 1e6; }; // кГц

  /* ---- тайз: зүүн талд газрын станц, баруун талд бөмбөрцөг ба тойрог зам ---- */
  K.put(K.plate(14.4, 6.2, "#cbd5e1")); K.put(K.plate(5, 5.4, "#86a873", { h: 0.05 }), -4.4, 0.1, 0); const DX = -4.6, DZ = 0.5, dish = K.put(K.dish({ r: 1.05, mast: 0.9 }), DX, 0.15, DZ), hy = 0.15 + 0.9 + 1.05 * 0.35; X.tag(dish.g, "Улаанбаатарын газрын станц");
  K.put(cab(K, "Rx", "#0f766e", 1.2, 0.75), -6.1, 0.15, 1.6); K.cable([-5.5, 0.5, 1.6], [DX, 0.3, DZ + 0.2], { c: "#1f2937", sag: 0.1, r: 0.03 }); [["Х", 0, -2.45], ["Ө", 0, 2.45], ["З", 2.2, 0.5]].forEach(([s, x, z]) => { const t = K.text(s, { h: 0.34, size: 60, color: "#14532d" }); t.rotation.x = -Math.PI / 2; t.position.set(DX + 0.2 + x, 0.17, z); K.root.add(t); });
  const sky = K.put(K.satellite(), 0, 0, 0, 0, 0.42), bm = K.beam([0, 0, 0], [0, 1, 0], { c: "#22c55e", r: 0.05, op: 0.5 }), los = K.beam([0, 0, 0], [0, 1, 0], { c: "#94a3b8", r: 0.012, op: 0.6 }), rw = K.waves({ at: [DX, hy, DZ], c: "#38bdf8", max: 0.6, n: 2, dir: "z" }); X.tag(sky.g, "Дагуулын бодит чиглэл тэнгэрт");
  const rainI = K.inst(K.rodGeo(), 60, { glow: true, op: 0.6 }); for (let i = 0; i < 60; i++) rainI.color(i, "#60a5fa"); const cl = K.put(K.cloud({ c: "#94a3b8" }), DX + 0.6, 2.75, DZ - 0.4, 0, 0.8);
  // бөмбөрцөг
  const CX = 3.1, CY = 1.55, CZ = 0.1, R0 = 1.05, gl = new K.T.Group(), sc = X.screen(4, 2, { px: 1024 }); gl.position.set(CX, CY, CZ); gl.rotation.y = (-90 - LON + 18) * D2R; K.root.add(gl);
  sc.set((c, W, H) => { c.fillStyle = "#1d4f8f"; c.fillRect(0, 0, W, H); const P = (a, hex) => { c.fillStyle = hex; c.beginPath(); a.forEach(([lo, la], i) => { const x = (lo + 180) / 360 * W, y = (90 - la) / 180 * H; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill(); }, g = "#5b9a57";
    P([[-10, 36], [-9, 43], [0, 48], [5, 53], [8, 57], [12, 65], [25, 71], [60, 69], [75, 73], [105, 77], [140, 73], [180, 69], [178, 63], [160, 60], [143, 59], [135, 54], [141, 48], [130, 42], [122, 40], [122, 31], [110, 20], [108, 11], [100, 13], [98, 8], [103, 1], [98, 16], [90, 22], [80, 15], [77, 8], [72, 20], [60, 25], [57, 24], [51, 15], [44, 12], [35, 28], [35, 36], [27, 37], [23, 37], [15, 40], [8, 44], [0, 39]], g); P([[-17, 15], [-16, 22], [-6, 35], [10, 37], [32, 31], [43, 12], [51, 12], [40, -3], [40, -16], [33, -27], [20, -35], [14, -22], [12, -5], [8, 4], [-8, 5]], "#a3a35a"); P([[-168, 66], [-125, 70], [-85, 70], [-60, 55], [-66, 45], [-80, 27], [-97, 26], [-105, 20], [-90, 15], [-82, 8], [-110, 23], [-124, 40], [-130, 55], [-155, 58]], g); P([[-80, 8], [-60, 10], [-35, -7], [-48, -26], [-65, -42], [-70, -54], [-75, -45], [-71, -18], [-81, -5]], g); P([[114, -22], [130, -12], [142, -11], [153, -27], [146, -39], [130, -32], [115, -34]], "#b59a5a"); P([[-50, 60], [-20, 70], [-25, 82], [-60, 80], [-55, 68]], "#e2e8f0"); P([[-180, -72], [180, -72], [180, -90], [-180, -90]], "#e2e8f0"); c.strokeStyle = "rgba(255,255,255,.22)"; c.lineWidth = 2; for (let i = 0; i <= 12; i++) { c.beginPath(); c.moveTo(i * W / 12, 0); c.lineTo(i * W / 12, H); c.stroke(); } for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, i * H / 6); c.lineTo(W, i * H / 6); c.stroke(); } });
  const earth = K.mesh(K.geo("globe", () => new K.T.SphereGeometry(R0, 48, 32)), K.own("#ffffff", { map: sc.mesh.material.map, r: 0.8 })); sc.mesh.geometry.dispose(); gl.add(earth); X.tag(earth, "Дэлхий"); K.put(K.sculpt("gst", (s) => s.cyl(0.5, 0.6, 0.12, 0, 0.12, 0, "#475569").cyl(0.06, 0.06, 0.45, 0, 0.2, 0, "#94a3b8", { m: 1 })), CX, 0, CZ);
  const sph = (la, lo, r) => [r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo)], ub = K.mesh(K.ballGeo(), K.lit("#ef4444", 1.2)), pu = sph(LAT, LON * D2R, R0); ub.position.set(...pu); ub.scale.setScalar(0.06); gl.add(ub); const ring = K.mesh(K.geo("orb", () => new K.T.TorusGeometry(1, 0.008, 6, 80).rotateX(Math.PI / 2)), K.lit("#facc15", 0.6)); gl.add(ring);
  const gs = K.satellite(); gs.g.scale.setScalar(0.26); gl.add(gs.g); const gb = K.mesh(K.rodGeo(), K.own("#22c55e", { e: "#22c55e", ei: 0.8, op: 0.75 })), foot = K.mesh(K.geo("foot", () => new K.T.TorusGeometry(1, 0.02, 6, 40)), K.lit("#22c55e", 0.8)); gl.add(gb, foot); const rd = (hh) => R0 * (1 + 0.16 + 0.95 * Math.sqrt(hh / 35786)); let pulse = 0; const pk = K.mesh(K.ballGeo(), K.lit("#fef08a", 1.2)); pk.scale.setScalar(0.05); gl.add(pk);
  const lb = K.label("", [DX + 0.4, -0.5, 3.2]), l2 = K.label("", [CX, -0.5, 3.2]), V = new K.T.Vector3(), V2 = new K.T.Vector3(); let L = null, dirty = true, gp = [0, 0, 0];
  const dirOf = (az, el, r) => { const a = Math.PI - az * D2R, e = el * D2R; return [DX + Math.sin(a) * Math.cos(e) * r, hy + Math.sin(e) * r, DZ + Math.cos(a) * Math.cos(e) * r]; };
  function refresh() {
    dirty = false; L = link(); const auto = X.p.orb !== "geo", az = auto ? L.az : X.p.az + st.wa, el = auto ? Math.max(2, L.el) : clamp(X.p.el + st.we, 0, 90); dish.aim(Math.PI - az * D2R, el * D2R); const s = dirOf(L.az, Math.max(L.el, 0), 2.1), c0 = dirOf(az, el, 0.75); sky.g.position.set(s[0], s[1] - 0.12, s[2]); sky.g.visible = L.el > 0; bm.set(c0, dirOf(az, el, 2.1)); const good = L.vis && L.pt < 1; bm.color(good ? "#22c55e" : L.pt < 10 && L.vis ? "#f59e0b" : "#ef4444"); los.set([DX, hy, DZ], s); los.show(L.el > 0);
    const r = rd(h()); ring.scale.setScalar(r); let p; if (!auto) { p = sph(0, X.p.lon * D2R, r); ring.quaternion.identity(); } else { V.set(...pu).normalize(); V2.set(0, 1, 0).addScaledVector(V, -V.y).normalize(); const e = new K.T.Vector3().crossVectors(V, V2).normalize(), g0 = ORB[X.p.orb][1], gm = Math.acos(RE / (RE + h())), a = st.t * gm, n0 = V.clone().multiplyScalar(Math.cos(g0)).addScaledVector(V2, -Math.sin(g0)), q = n0.clone().multiplyScalar(Math.cos(a)).addScaledVector(e, Math.sin(a)).multiplyScalar(r); p = [q.x, q.y, q.z]; ring.quaternion.setFromUnitVectors(V2.set(0, 1, 0), n0.cross(e).normalize()); }
    gp = p; gs.g.position.set(p[0], p[1] - 0.08, p[2]); gb.visible = L.el > 0; K.seg(gb, pu, p, 0.012); gb.material.opacity = L.vis ? 0.8 : 0.2; V.set(...p).normalize(); foot.position.copy(V).multiplyScalar(R0 * 1.005); foot.quaternion.setFromUnitVectors(V2.set(0, 0, 1), V); foot.scale.setScalar(clamp(R0 * Math.sin(Math.acos(RE / (RE + h())) * 0.8), 0.1, 0.8)); foot.visible = h() < 9000;
    lb.set(auto ? `аз ${nf(L.az, 0)}°, өнд ${nf(L.el, 0)}°${L.vis ? "" : " — хэт нам"}` : L.pt > 30 ? "Дохио алга" : `Зөрүү ${nf(L.off, 2)}° · алдагдал ${nf(L.pt, 1)} дБ`).hot(!good); l2.set(`d = ${nfi(L.d)} км · ${nf(L.d / CV * 1000, 1)} мс`); cl.g.visible = X.p.rain > 0; bL.dirty(); bR.dirty();
  }
  /* ---- самбар ---- */
  const bL = K.board({ ...BL, title: "Хүлээн авсан спектр", hz: 5, bg: "#0b1220", draw(c, W, H) {
    if (!L) return; const y = panel(c, 8, 8, W - 16, H - 16, { dark: true, t: "Спектр анализатор", sub: `C/N = ${L.vis && L.cn > -5 ? nf(L.cn, 1) + " дБ" : "—"}`, s: 34 }), r = rng(Math.floor(nt * 5) + 1), cn = L.vis ? L.cn : -30, P = []; for (let i = 0; i <= 180; i++) { const u = (i / 180 - 0.5) * 72, s = 1 / (1 + (Math.abs(u) / 15.6) ** 24); P.push([u, dB(1 + s * un(cn)) + (r() - 0.5) * 1.1]); }
    plot(c, 14, y - 6, W - 34, H - y - 12, [{ pts: P, c: "#facc15", w: 3, fill: true }], { dark: true, xr: [-36, 36], yr: [-3, 32], s: 26, xl: "Давтамжийн зөрүү, МГц", yl: "дБ", lines: L.mc ? [{ y: L.mc[1], c: "#4ade80", n: L.mc[0] + " босго" }] : [] }); } });
  const bR = K.board({ ...BR, title: "Шугамын төсөв", hz: 5, draw(c, W, H) { if (!L) return; const y = panel(c, 8, 8, W - 16, H - 16, { t: "Шугамын төсөв", sub: BAND[X.p.f][0], s: 34 }); kv(c, 30, y - 2, W - 60, (H - y - 18) / 6, [["EIRP", nf(X.p.eirp, 1) + " дБВт"], ["Чөлөөт орон зайн сулрал", nf(-L.fs, 1) + " дБ"], ["Агаар мандал + бороо", nf(-L.atm - L.rain, 1) + " дБ", L.rain > 3 ? "#dc2626" : undefined], [`G/T (Ø${nf(X.p.D, 1)} м${L.pt >= 0.05 ? `, чиглэл −${nf(L.pt, 1)}` : ""})`, nf(L.gt, 1) + " дБ/К"], ["C/N₀", nf(L.cn0, 1) + " дБГц"], [L.mc ? `DVB-S2 ${L.mc[0]}` : "Холбоо тогтохгүй", L.mc ? nf(L.rate / 1e6, 0) + " Мбит/с" : "—", okc(!!L.mc)]], 31); } });
  const curve = () => { const a = []; for (let r = 0; r <= 60; r += 3) { const v = X.p.rain; X.p.rain = r; a.push([r, Math.max(-10, link().cn)]); X.p.rain = v; } X.plotSet(0, a); X.chartCfg({ lines: [{ y: MC[0][1] + 1, n: "QPSK 1/2", c: "#dc2626" }, { x: X.p.rain, n: "одоо", c: "#64748b" }] }); };
  const aim = () => { const q = geom(); X.setParam("az", clamp(Math.round((q.az - st.wa) * 10) / 10, 90, 270)); X.setParam("el", clamp(Math.round((q.el - st.we) * 10) / 10, 0, 80)); dirty = true; };
  let nt = 0; const g5 = gate(5);
  return {
    title: "Дагуулын холбооны шугам",
    goal: "Улаанбаатар дахь тосгуур антенаа дагуул руу <b>азимут, өндрийн өнцгөөр</b> чиглүүлж, тойрог замын өндөр, давтамж, антенны диаметр, бороонаас хамаарсан <b>шугамын төсөв</b> ба DVB-S2 горимыг тодорхойлох.",
    theory: "<p><b>Чиглэл</b> (GEO): cos γ = cos φ·cos Δλ; tg E = (cos γ − R/r)/sin γ; A = 180° − arctg(tg Δλ/sin φ).</p><p><b>Налуу зай</b> d = √(r² + R² − 2rR cos γ); саатал = d/c.</p><p><b>Сулрал</b> L<sub>FS</sub> = 92.45 + 20lg f<sub>ГГц</sub> + 20lg d<sub>км</sub>.</p><p><b>Антен</b> G = η(πD/λ)²; θ₃дБ ≈ 70λ/D; чиглэлийн алдаа ≈ 12(θ/θ₃)² дБ.</p><p><b>C/N₀</b> = EIRP − L<sub>FS</sub> − L<sub>агаар</sub> − L<sub>бороо</sub> + G/T + 228.6 (дБГц); C/N = C/N₀ − 10lg R<sub>s</sub>, энд R<sub>s</sub> = 30 МБод.</p><p><b>Бороо</b> (ITU-R P.838): γ = k·R<sup>α</sup> дБ/км; мөн системийн шуугианы температурыг өсгөнө.</p><p>LEO, MEO дагуул T = 2π√(a³/µ) үетэй эргэж, харагдах хугацаа богино, Доплерийн шилжилттэй.</p>",
    steps: ["GEO дагуулын азимут, өндрийн өнцгийг томьёогоор тооцож антенаа гараар чиглүүлнэ.", "C/N, DVB-S2 горимыг бүртгэнэ.", "«Салхи» антеныг хазайлгасны дараа спектрийн түвшнээр дахин тохируулна.", "Борооны эрчмийг нэмж Ku ба Ka зурвасын сулралыг харьцуулна.", "MEO, LEO өнгөрөлтийг ажиллуулж саатал, Доплерийг GEO-той харьцуулна."],
    kit: ["Тосгуур антен 0.6–4.5 м, LNB", "Спектр анализатор", "GEO / MEO / LEO дагуул", "Бороо, салхины загвар"],
    params: [
      { k: "orb", n: "Тойрог зам", opts: Object.entries(NFN), v: "geo" }, { k: "lon", n: "GEO дагуулын уртраг", u: "° з.у", min: 60, max: 150, step: 0.5, v: 113 }, { k: "az", n: "Антенны азимут", u: "°", min: 90, max: 270, step: 0.1, v: 180 }, { k: "el", n: "Антенны өндрийн өнцөг", u: "°", min: 0, max: 80, step: 0.1, v: 30 },
      { k: "f", n: "Зурвас", opts: Object.entries(BAND).map(([k, v]) => [k, v[0]]), v: "12" }, { k: "D", n: "Антенны диаметр D", u: "м", min: 0.6, max: 4.5, step: 0.1, v: 1.2 }, { k: "eirp", n: "Дагуулын EIRP", u: "дБВт", min: 30, max: 60, step: 1, v: 50 }, { k: "rain", n: "Борооны эрчим", u: "мм/ц", min: 0, max: 60, step: 1, v: 0 },
    ],
    actions: [{ k: "rec", n: "Хэмжиж бүртгэх", icon: "rec", pri: true }, { k: "aim", n: "Автомат чиглүүлэх", icon: "search" }, { k: "wind", n: "Салхи", icon: "bolt" }, { k: "pass", n: "Өнгөрөлт эхлүүлэх", icon: "play" }],
    chart: { x: "Борооны эрчим, мм/ц", y: "C/N, дБ", type: "line", series: [{ n: "C/N (одоогийн тохиргоо)", c: "#2563eb" }] },
    cols: ["Орбит", "d, км", "Саатал, мс", "Өнд., °", "C/N, дБ", "Горим", "Мбит/с"],
    view: VIEW(K),
    reset() { Object.assign(st, { wa: 0, we: 0, t: -0.35, run: false }); refresh(); curve(); X.act("pass", { disabled: X.p.orb === "geo" }); },
    onParam(k) { dirty = true; if (k === "orb") { st.t = -0.35; st.run = false; X.act("pass", { disabled: X.p.orb === "geo", n: "Өнгөрөлт эхлүүлэх", icon: "play" }); X.setParam("eirp", { geo: 50, meo: 40, leo: 30 }[X.p.orb]); } curve(); if (k === "rain" && X.p.rain > 0) X.step(3); },
    onAction(k) {
      if (k === "aim") { aim(); refresh(); curve(); }
      else if (k === "wind") { if (X.p.orb !== "geo") return X.note("GEO горимд туршина уу: LEO, MEO антен дагуулыг автоматаар дагадаг.", true); const r = rng(seed0()); st.wa = +((r() < 0.5 ? -1 : 1) * (1.2 + 2 * r())).toFixed(1); st.we = +((r() < 0.5 ? -1 : 1) * (0.6 + 1.4 * r())).toFixed(1); dirty = true; X.result("Салхи антенны тулгуурыг хазайлгалаа: хуваарийн заалт бодит чиглэлтэй таарахаа болив. Спектр анализаторын түвшнийг <b>хамгийн их</b> болтол азимут, өндрийн өнцгийг ээлжлэн тохируул."); }
      else if (k === "pass") { st.run = !st.run; if (st.run && st.t >= 0.99) st.t = -0.99; X.act("pass", { n: st.run ? "Зогсоох" : "Үргэлжлүүлэх", icon: st.run ? "pause" : "play" }); X.step(4); }
      else {
        refresh(); const ok = !!L.mc, tight = L.pt <= 0.5; if (ok) X.step(1); if (ok && tight && X.p.orb === "geo") X.step(st.wa ? 2 : 0); X.row([X.p.orb.toUpperCase(), nfi(L.d), nf(L.d / CV * 1000, 1), nf(L.el, 1), L.vis && L.cn > -9 ? nf(L.cn, 1) : "—", L.mc ? L.mc[0] : "—", nf(L.rate / 1e6, 0)]);
        X.result(verdict(ok, !L.vis ? `Өндрийн өнцөг ${nf(L.el, 0)}° нь ажиллах доод хязгаар ${ORB[X.p.orb][2]}°-аас бага.` : `${L.mc ? `${L.mc[0]} горим, ${nf(L.rate / 1e6, 0)} Мбит/с (1 дБ нөөцтэй). ` : ""}C/N ${L.cn > -9 ? "= " + nf(L.cn, 1) : "< −9"} дБ, борооны сулрал ${nf(L.rain, 1)} дБ, чиглэлийн алдагдал ${nf(L.pt, 1)} дБ, нэг чиглэлийн саатал ${nf(L.d / CV * 1000, 1)} мс. ` + (L.pt > 0.5 ? `Чиглэл ${nf(L.off, 2)}° зөрүүтэй (θ₃ = ${nf(L.th, 2)}°): дахин чиглүүлбэл ${nf(L.pt, 1)} дБ нэмэгдэнэ.` : ok ? X.p.orb === "geo" ? "GEO шугам тогтвортой, гэхдээ саатал их." : "Нам орбит саатал багатай ч дагуул солигдох (handover), Доплер засах шаардлагатай." : "Диаметрийг томруулах эсвэл бага давтамжийн зурвас сонгох хэрэгтэй.")));
      }
    },
    tick(dt) {
      nt += dt; if (st.run) { st.t += dt * 0.11; if (st.t >= 1) { st.t = 1; st.run = false; X.act("pass", { n: "Дахин өнгөрөх", icon: "play" }); } dirty = true; } if (dirty) refresh(); if (g5(dt)) bL.dirty(); rw.set(L.vis && L.cn > 0);
      pulse = (pulse + dt / clamp(L.d / 14000, 0.25, 2.8)) % 1; pk.visible = L.vis; pk.position.set(lerp(gp[0], pu[0], pulse), lerp(gp[1], pu[1], pulse), lerp(gp[2], pu[2], pulse)); const n = X.p.rain > 0 ? Math.min(60, 8 + X.p.rain) : 0; for (let i = 0; i < 60; i++) { if (i >= n) { rainI.hide(i); continue; } const y = 2.7 - ((nt * 1.6 + i * 0.37) % 1) * 2.5, x = DX + 0.6 + ((i * 0.618) % 1 - 0.5) * 2.4, z = DZ - 0.4 + ((i * 0.317) % 1 - 0.5) * 1.8; rainI.seg(i, [x, y, z], [x, y + 0.16, z], 0.012); }
    },
    busy: () => st.run,
    read: () => { if (dirty) refresh(); return [["Бодит азимут / өндрийн өнцөг", X.p.orb === "geo" ? "томьёогоор тооц" : `${nf(L.az, 0)}° / ${nf(L.el, 0)}°`], ["Налуу зай", nfi(L.d), "км"], ["Нэг чиглэлийн саатал", nf(L.d / CV * 1000, 1), "мс"], ["Чөлөөт орон зайн сулрал", nf(L.fs, 1), "дБ"], ["C/N", L.vis && L.cn > -9 ? nf(L.cn, 1) : "—", "дБ"], ["Хурд", nf(L.rate / 1e6, 0), "Мбит/с"], ["Доплерийн шилжилт", nf(L.dop, 0), "кГц"]]; },
    snap: () => pack(st),
    load(s) { keep(st, s); refresh(); curve(); X.act("pass", { disabled: X.p.orb === "geo", n: st.run ? "Зогсоох" : "Өнгөрөлт эхлүүлэх", icon: st.run ? "pause" : "play" }); },
  };
};

/* ======================= qos — DSCP ангилал, токен сав, дарааллын алгоритм ======================= */
/* Шалгалт: зөвхөн BE урсгал 3 Мбит/с, 1500 Б пакет, шугам 4 Мбит/с: S = 3 мс, ρ = 0.75 → M/D/1 хүлээлт W = ρS/2(1 − ρ) = 4.5 мс.
   PQ (давуу эрхтэй, тасалдуулахгүй): W_EF = R₀/(1 − ρ_EF), R₀ = Σ λᵢSᵢ²/2 (Кобхам). WFQ-д бүх анги ханасан үед зурвас жингээрээ хуваагдана: 40/30/20/10 → 1.6/1.2/0.8/0.4 Мбит/с. */
M.qos = (X, K) => {
  const CL = [["EF · дуу", 46, 200, "#ef4444", 10, 0.001], ["AF41 · видео", 34, 1200, "#f59e0b", 50, 0.005], ["AF21 · бизнес", 18, 800, "#3b82f6", 150, 0.01], ["BE · бусад", 0, 1500, "#94a3b8", 1e9, 1]]; // нэр, DSCP, байт, өнгө, саатлын зорилт мс, алдагдлын зорилт
  const SCH = { fifo: "FIFO — нэг дараалал", pq: "PQ — хатуу давуу эрх", wfq: "WFQ — жинлэсэн", llq: "LLQ — EF-д хязгаартай PQ + WFQ" }, WT = { a: [40, 30, 20, 10], b: [25, 25, 25, 25], c: [10, 50, 30, 10] }, QMAX = 50, SLOW = 0.03;
  const st = { mis: false, acc: null }, mk = () => ({ n: 0, drop: 0, bits: 0, w: 0, w2: 0, mx: 0, off: 0 });
  let S = null, run = true, vis = true;
  const loads = () => [X.p.ef, X.p.af4, X.p.af2, X.p.be], wts = () => WT[X.p.wt], CAPL = 0.33;
  /* ---- дискрет-үйл явдлын хөдөлгүүр (хугацаа мс): ирэлт → цагдаа/хэлбэржүүлэгч → дараалал → хуваарилагч → шугам ---- */
  const mkS = () => ({ t: 0, nx: [0, 0, 0, 0].map((_, i) => exp(i)), q: [[], [], [], []], fifo: [], busy: 0, cur: null, vt: 0, fin: [0, 0, 0, 0], tok: X.p.bc * 1000, tt: 0, etok: 8000, et: 0, sh: [], st: CL.map(mk), pol: 0 });
  function exp(i) { const l = loads()[i]; return l > 0 ? -Math.log(1 - Math.random()) * CL[i][2] * 8 / (l * 1000) : 1e12; } // Мбит/с → бит/мс
  const refill = () => { S.tok = Math.min(X.p.bc * 1000, S.tok + (S.t - S.tt) * X.p.cir * 125); S.tt = S.t; S.etok = Math.min(8000, S.etok + (S.t - S.et) * X.p.c * CAPL * 125); S.et = S.t; };
  function enq(p) { const c = p.q, s = S.st[p.c]; if (X.p.sch === "fifo" ? S.fifo.length >= QMAX * 2 : S.q[c].length >= QMAX) { s.drop++; if (vis) emit(p, 2); return; } if (X.p.sch === "fifo") S.fifo.push(p); else { p.f = Math.max(S.vt, S.fin[c]) + p.b * 8 / wts()[c]; S.fin[c] = p.f; S.q[c].push(p); } if (vis) emit(p, 0); }
  function arrive(i) {
    const p = { c: i, q: st.mis && i === 3 ? 0 : i, b: CL[i][2], t: S.t }, s = S.st[i]; s.off++; S.nx[i] = S.t + exp(i); refill();
    if (X.p.sch === "llq" && p.q === 0) { if (S.etok < p.b) { s.drop++; S.pol++; if (vis) emit(p, 1); return; } S.etok -= p.b; }
    if (i === 3 && X.p.pol !== "none") { if (X.p.pol === "police") { if (S.tok < p.b) { s.drop++; S.pol++; if (vis) emit(p, 1); return; } S.tok -= p.b; } else { if (S.sh.length >= QMAX) { s.drop++; if (vis) emit(p, 1); return; } S.sh.push(p); return; } } enq(p);
  }
  const pick = () => { if (X.p.sch === "fifo") return S.fifo.shift(); const q = S.q; if (X.p.sch === "pq") { for (let i = 0; i < 4; i++) if (q[i].length) return q[i].shift(); return null; } if (X.p.sch === "llq" && q[0].length) return q[0].shift(); let b = -1; for (let i = 0; i < 4; i++) if (q[i].length && (b < 0 || q[i][0].f < q[b][0].f)) b = i; if (b < 0) return null; const p = q[b].shift(); S.vt = p.f; return p; };
  function advance(T) {
    const end = S.t + T; let g = 0; while (g++ < 400000) {
      let t = end, e = -1; for (let i = 0; i < 4; i++) if (S.nx[i] < t) { t = S.nx[i]; e = i; } if (S.cur && S.busy <= t) { t = S.busy; e = 9; } if (S.sh.length) { refill(); const z = S.t + Math.max(0, (S.sh[0].b - S.tok) / (X.p.cir * 125)); if (z < t) { t = z; e = 8; } }
      S.t = Math.max(S.t, t); if (e < 0) break; if (e === 9) { const p = S.cur, s = S.st[p.c], d = S.t - p.t; s.n++; s.bits += p.b * 8; s.w += d; s.w2 += d * d; s.mx = Math.max(s.mx, d); S.cur = null; if (vis) emit(p, 3); } else if (e === 8) { refill(); S.tok = Math.max(0, S.tok - S.sh[0].b); enq(S.sh.shift()); } else arrive(e);
      if (!S.cur) { const p = pick(); if (p) { S.cur = p; S.busy = S.t + p.b * 8 / (X.p.c * 1000); if (vis) serveFx(p); } }
    }
  }
  const theoEF = () => { const L = loads(), C = X.p.c * 1000; if (!L[0] || X.p.pol !== "none") return NaN; /* хязгаарласан BE урсгал Пуассон биш тул томьёо хүчингүй */ let r0 = 0; CL.forEach((c, i) => { const s = c[2] * 8 / C; r0 += L[i] * 1000 / (c[2] * 8) * s * s / 2; }); const re = (L[0] + (st.mis ? L[3] : 0)) / X.p.c, tot = L.reduce((a, b) => a + b, 0) / X.p.c; if (X.p.sch === "pq" && re < 1) return r0 / (1 - re) + CL[0][2] * 8 / C; if (X.p.sch === "fifo" && tot < 1) return r0 / (1 - tot) + CL[0][2] * 8 / C; return NaN; };

  /* ---- тайз: оролтын урсгал → ангилагч → токен сав → 4 дараалал → хуваарилагч → шугам ---- */
  K.put(K.plate(14.4, 6.2, "#cbd5e1")); const zQ = [-1.95, -0.75, 0.45, 1.65], NP = 60, XT = 2.3;
  K.put(K.conveyor({ l: 1.9, w: 1, y: 0.5 }), -6.05, 0.12, -0.15); const cls = K.put(cab(K, "DSCP", "#7c3aed", 1.15, 1.15, 1.5), -4.4, 0.12, -0.15), sch = K.put(cab(K, "SCH", "#0f766e", 0.9, 1, 1.5), 3.35, 0.12, -0.15); X.tag(cls.g, "Ангилагч: DSCP тэмдэглэгээгээр дараалал сонгоно"); X.tag(sch.g, "Хуваарилагч (scheduler)");
  const lanes = zQ.map((z, i) => { const g = K.put(K.sculpt("lane" + i, (s) => s.rbox(5.1, 0.1, 0.78, 0.03, 0, 0, 0, "#1e293b").box(5.1, 0.16, 0.05, 0, 0.1, -0.38, CL[i][3]).box(5.1, 0.1, 0.05, 0, 0.1, 0.38, CL[i][3])), -0.35, 0.12, z); X.tag(g, "Дараалал: " + CL[i][0]); return g; }), names = CL.map((c, i) => { const t = K.text(c[0], { h: 0.34, size: 50, color: "#f8fafc" }); t.rotation.x = -Math.PI / 2; t.position.set(-1.95, 0.235, zQ[i] + 0.02); K.root.add(t); return t; });
  K.put(K.sculpt("pipe", (s) => s.cyl(0.26, 0.26, 2.9, 3.8, 0.55, -0.15, "#475569", { rz: -Math.PI / 2, open: 1, seg: 24 }).box(0.14, 0.4, 0.4, 6.4, 0.12, -0.15, "#64748b"))); const ptr = K.beam([3, 0.6, 0], [2.4, 0.4, 0], { c: "#22c55e", r: 0.05 });
  // токен сав
  const bk = K.put(K.sculpt("bucket", (s) => s.cyl(0.5, 0.4, 0.06, 0, 0, 0, "#475569").cyl(0.02, 0.02, 0.5, 0, 0.95, -0.46, "#94a3b8", { m: 1 })), -3.9, 0.12, 2.35), gls = K.mesh(K.geo("bkg", () => new K.T.CylinderGeometry(0.52, 0.42, 0.85, 24, 1, true).translate(0, 0.45, 0)), K.own("#93c5fd", { op: 0.35, side: 1 })), lvl = K.mesh(K.geo("bkl", () => new K.T.CylinderGeometry(0.47, 0.41, 1, 24).translate(0, 0.5, 0)), K.own("#facc15", { op: 0.85 })); bk.add(gls, lvl); X.tag(bk, "Токен сав (BE урсгалд): CIR хурдаар дүүрнэ"); const lb = K.label("", [-3.9, -0.1, 3.1], { wide: true });
  const qI = K.inst(K.boxGeo(), 4 * 26), fly = K.inst(K.boxGeo(), NP), fp = Array.from({ length: NP }, () => null); let fi = 0;
  const bw = (b) => 0.09 + b / 1500 * 0.12, zq = (p) => X.p.sch === "fifo" ? -0.15 : zQ[p.q];
  function emit(p, k) { if (fp.filter(Boolean).length > NP - 4) return; const z = zq(p); const P = k === 3 ? [[3.9, 0.67, -0.15], [6.7, 0.67, -0.15]] : k === 0 ? [[-5.2, 0.75, -0.15], [-4.4, 1.5, -0.15], [-2.9, 0.4, z]] : [[-5.2, 0.75, -0.15], [-4.4, 1.5, -0.15], k === 1 ? [-3.4, 0.6, 2.4] : [-2.9, 0.6, z], [-2.8, -0.6, k === 1 ? 3.3 : z + 0.5]]; fp[fi] = { P, t: 0, c: k === 1 || k === 2 ? "#7f1d1d" : CL[p.c][3], w: bw(p.b), d: k === 3 ? 0.9 : 0.75 }; fi = (fi + 1) % NP; }
  function serveFx(p) { ptr.color(CL[p.c][3]); ptr.set([2.95, 0.62, clamp(zq(p) * 0.4, -0.6, 0.6)], [2.28, 0.42, zq(p)]); }
  function draw(dt) {
    const ff = X.p.sch === "fifo"; lanes.forEach((g, i) => { g.visible = !ff || i === 1; g.position.z = ff && i === 1 ? -0.15 : zQ[i]; }); names.forEach((t) => { t.visible = !ff; });
    for (let i = 0; i < 4; i++) { const Q = ff ? (i === 1 ? S.fifo : []) : S.q[i], z = ff ? -0.15 : zQ[i]; let x = XT; for (let k = 0; k < 26; k++) { const p = Q[k], j = i * 26 + k, w = p ? bw(p.b) : 0; if (!p || x - w < -2.9) { qI.hide(j); if (p) x = -9; continue; } x -= w / 2 + 0.015; qI.set(j, x, 0.22, z, w, 0.36, 0.5); qI.color(j, CL[p.c][3]); x -= w / 2 + 0.015; } }
    for (let i = 0; i < NP; i++) { const f = fp[i]; if (!f) { fly.hide(i); continue; } f.t += dt / f.d; if (f.t >= 1) { fp[i] = null; fly.hide(i); continue; } const n = f.P.length - 1, u = f.t * n, k = Math.min(n - 1, Math.floor(u)), t = u - k, a = f.P[k], b = f.P[k + 1]; fly.set(i, lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), f.w, 0.22, 0.3); fly.color(i, f.c); }
    const on = X.p.pol !== "none"; bk.visible = on; if (on) { const u = clamp(S.tok / (X.p.bc * 1000), 0.02, 1); lvl.scale.y = u * 0.8; } lb.show(on); if (on) lb.set(`${nf(S.tok / 1000, 1)} / ${X.p.bc} КБ токен`); ptr.show(!!S.cur);
  }
  /* ---- дүн ---- */
  const R = (i, T = S) => { const s = T.st[i]; return { d: s.n ? s.w / s.n : 0, j: s.n ? Math.sqrt(Math.max(0, s.w2 / s.n - (s.w / s.n) ** 2)) : 0, l: s.off ? s.drop / s.off : 0, r: T.t ? s.bits / T.t / 1000 : 0, n: s.n }; }, pass = (i) => { const r = R(i); return r.n > 0 ? r.d <= CL[i][4] && r.l <= CL[i][5] : S.st[i].off === 0; };
  const bL = K.board({ ...BL, title: "Ангилал бүрийн үзүүлэлт", hz: 3, draw(c, W, H) { const y = panel(c, 8, 8, W - 16, H - 16, { t: "Анги бүрийн үзүүлэлт", sub: `${nf(S.t / 1000, 1)} с`, s: 34 }); table(c, 22, y - 4, W - 44, (H - y - 16) / 5, ["Анги", "Мбит/с", "Саатал", "Алдагдал"], CL.map((q, i) => { const r = R(i); return [q[0], nf(r.r, 2), r.n ? nf(r.d, 1) + " мс" : "—", nf(r.l * 100, 1) + " %"]; }), { s: 31, cw: [1.6, 1, 1.15, 1.15], hl: (k, i) => i > 1 && k < 3 && S.st[k].off > 20 ? (pass(k) ? "#dcfce7" : "#fecaca") : null }); } });
  const bR = K.board({ ...BR, title: "Саатал", hz: 3, draw(c, W, H) { const L = loads(), tot = L.reduce((a, b) => a + b, 0), y = panel(c, 8, 8, W - 16, H - 16, { t: SCH[X.p.sch].split(" — ")[0] + " · зурвасын хуваарилалт", sub: `ρ = ${nf(tot / X.p.c * 100, 0)} %`, s: 34, c: tot > X.p.c ? "#b91c1c" : undefined }); bars(c, 28, y - 2, W - 56, H - y - 58, CL.map((q, i) => [q[0], R(i).r, q[3], nf(R(i).r, 2) + " / " + nf(L[i], 1)]), { max: X.p.c, s: 29, lw: 0.34 }); tx(c, `Дамжсан / санал болгосон, Мбит/с · шугам ${nf(X.p.c, 1)}`, 28, H - 36, { s: 27, c: "#64748b" }); } });
  const clear = () => { const t = S.t; S.st = CL.map(mk); S.t = 0; S.nx = S.nx.map((v) => v - t); S.busy -= t; S.tt -= t; S.et -= t; S.pol = 0; for (const q of [...S.q, S.fifo, S.sh]) q.forEach((p) => { p.t -= t; }); if (S.cur) S.cur.t -= t; };
  function setup() { S = mkS(); fp.fill(null); X.plotClear(); bL.dirty(); bR.dirty(); } const warm = (T) => { vis = false; advance(T); vis = true; };
  function record() {
    warm(3000); clear(); warm(60000); const d = [0, 1, 2, 3].map((i) => R(i)), ms = (r) => r.n ? nf(r.d, 1) + " мс" : "урсгалгүй", ok = [0, 1, 2].every(pass), th = theoEF(), bad = [0, 1, 2].filter((i) => !pass(i)).map((i) => CL[i][0]); X.bars(d.map((r, i) => [CL[i][0], +r.d.toFixed(2), CL[i][3]]));
    X.row([X.p.sch.toUpperCase(), ...d.slice(0, 3).map((r) => r.n ? nf(r.d, 1) : "—"), nf(d[0].l * 100, 1), nf(d[3].r, 2)]); X.step(1); if (X.p.sch !== "fifo") X.step(2); if (X.p.pol !== "none") X.step(3); if (st.mis) X.step(4);
    X.result(verdict(ok, `60 секундийн хэмжилт: EF ${ms(d[0])}${Number.isFinite(th) ? ` (онол ${nf(th, 1)})` : ""}, алдагдал ${nf(d[0].l * 100, 1)} %; AF41 ${ms(d[1])}; AF21 ${ms(d[2])}; BE ${nf(d[3].r, 2)} Мбит/с, ${ms(d[3])}. ` + (ok ? X.p.sch === "pq" ? "Зорилт хангасан, гэхдээ PQ-д EF өсвөл бусад анги «өлсөнө»." : "Бүх ангийн зорилт хангагдлаа." : `Хангаагүй: ${bad.join(", ")}. ` + (st.mis && X.p.sch === "llq" ? "LLQ саатлыг барьсан ч EF-ийн 33 %-ийн цагдаанд дууны пакет ч хаягдаж байна: тэмдэглэгээг сүлжээний хил дээр засах (trust boundary) хэрэгтэй." : st.mis && X.p.sch === "pq" && pass(0) ? "PQ дууг хамгаалж чадсан ч EF дараалалд орсон BE урсгал доод ангиудыг «өлсгөж» байна: тэмдэглэгээг сүлжээний хил дээр засах хэрэгтэй." : st.mis ? "BE урсгал EF (DSCP 46) гэж буруу тэмдэглэгдсэн тул дуутай нэг дараалалд орж байна." : X.p.sch === "fifo" ? "FIFO ангиллыг ялгадаггүй: жижиг дууны пакет том пакетуудын ард хүлээнэ." : "Жин, хязгаарлалт эсвэл шугамын багтаамжаа тохируул.")))); bL.dirty(); bR.dirty();
  }
  const g2 = gate(2); let tc = 0;
  return {
    title: "Үйлчилгээний чанар (QoS)",
    goal: "Дуу, видео, бизнес өгөгдөл, бусад урсгалыг <b>DSCP</b>-ээр ангилж, дарааллын алгоритм, токен савны хязгаарлалтаар ачаалал ихтэй шугам дээр <b>дууны саатлыг ≤ 10 мс</b>, видеог ≤ 50 мс-д барих.",
    theory: "<p><b>Ангилал</b> (DiffServ, RFC 2474): EF — DSCP 46, AF41 — 34, AF21 — 18, BE — 0.</p><p><b>Хуваарилагч.</b> FIFO: нэг дараалал, W = R₀/(1 − ρ), R₀ = Σλ<sub>i</sub>S<sub>i</sub>²/2. <b>PQ:</b> W<sub>EF</sub> = R₀/(1 − ρ<sub>EF</sub>), доод ангиуд өлсөж болно. <b>WFQ:</b> ханасан үед анги бүр C·w<sub>i</sub>/Σw зурвас авна. <b>LLQ:</b> EF давуу эрхтэй, гэхдээ шугамын 33 %-иар цагдана.</p><p><b>Токен сав</b> (CIR, B<sub>c</sub>): токен CIR хурдаар нэмэгдэж, B<sub>c</sub>-ээс хэтрэхгүй; пакет хэмжээтэй тэнцүү токен зарцуулна. <b>Цагдах</b> (policing) — токенгүй пакетыг хаяна; <b>хэлбэржүүлэх</b> (shaping) — хүлээлгэнэ.</p><p>Зорилт (нэг алхамд, энэ лабораторид): EF ≤ 10 мс, 0.1 %; AF41 ≤ 50 мс, 0.5 %; AF21 ≤ 150 мс, 1 %.</p>",
    steps: ["FIFO дээр өнгө өнгийн пакет нэг дараалалд холилдохыг ажиглана.", "«60 секунд хэмжих»-ээр анги бүрийн саатал, алдагдлыг бүртгэнэ.", "PQ, WFQ, LLQ-г ижил ачаалалд хэмжиж харьцуулна.", "BE-д токен сав (цагдах, хэлбэржүүлэх) тавьж нөлөөг нь хэмжинэ.", "«Буруу тэмдэглэгээ» гэмтэлд аль алгоритм дууг хамгаалахыг олно."],
    kit: ["4 ангийн урсгал үүсгэгч", "DSCP ангилагч", "Токен сав (цагдах / хэлбэржүүлэх)", "4 дараалал, хуваарилагч", "Саатал, алдагдлын хэмжигч"],
    params: [
      { k: "sch", n: "Дарааллын алгоритм", opts: Object.entries(SCH), v: "fifo" }, { k: "c", n: "Шугамын багтаамж C", u: "Мбит/с", min: 2, max: 10, step: 0.5, v: 4 }, { k: "ef", n: "EF (дуу)", u: "Мбит/с", min: 0, max: 3, step: 0.1, v: 0.5 }, { k: "af4", n: "AF41 (видео)", u: "Мбит/с", min: 0, max: 4, step: 0.1, v: 1.2 }, { k: "af2", n: "AF21 (бизнес)", u: "Мбит/с", min: 0, max: 4, step: 0.1, v: 0.8 }, { k: "be", n: "BE (бусад)", u: "Мбит/с", min: 0, max: 8, step: 0.1, v: 2 },
      { k: "wt", n: "WFQ жин (EF/AF41/AF21/BE)", opts: Object.entries(WT).map(([k, v]) => [k, v.join(" / ")]), v: "a" }, { k: "pol", n: "BE-ийн хязгаарлалт", opts: [["none", "Байхгүй"], ["police", "Цагдах (policing)"], ["shape", "Хэлбэржүүлэх (shaping)"]], v: "none" }, { k: "cir", n: "CIR", u: "Мбит/с", min: 0.2, max: 4, step: 0.1, v: 1 }, { k: "bc", n: "Савны хэмжээ Bc", u: "КБ", min: 2, max: 64, step: 1, v: 16 },
    ],
    actions: [{ k: "rec", n: "60 секунд хэмжих", icon: "rec", pri: true }, { k: "run", n: "Урсгалыг зогсоох", icon: "pause" }, { k: "mis", n: "Буруу тэмдэглэгээ", icon: "bolt" }, { k: "zero", n: "Тэглэх", icon: "reset" }],
    chart: { x: "Хугацаа, мс", y: "Дундаж саатал, мс", type: "line", series: CL.map((c) => ({ n: c[0], c: c[3] })) },
    cols: ["Алгоритм", "EF, мс", "AF41, мс", "AF21, мс", "EF алдагдал, %", "BE, Мбит/с"],
    view: VIEW(K),
    reset() { run = true; st.mis = false; setup(); warm(150); X.act("run", { n: "Урсгалыг зогсоох", icon: "pause" }); X.act("mis", { n: "Буруу тэмдэглэгээ" }); draw(0); },
    onParam() { setup(); X.step(0); },
    onAction(k) {
      if (k === "rec") record(); else if (k === "run") { run = !run; X.act("run", { n: run ? "Урсгалыг зогсоох" : "Урсгалыг үргэлжлүүлэх", icon: run ? "pause" : "play" }); }
      else if (k === "mis") { st.mis = !st.mis; setup(); X.act("mis", { n: st.mis ? "Тэмдэглэгээг засах" : "Буруу тэмдэглэгээ" }); X.result(st.mis ? "BE урсгал <b>DSCP 46 (EF)</b> гэж буруу тэмдэглэгдлээ. Аль хуваарилагч дууны чанарыг хамгаалж чадахыг хэмжиж ол." : null); }
      else { setup(); X.result(null); }
    },
    tick(dt) { if (run) advance(dt * 1000 * SLOW); draw(run ? dt : 0); if (run && g2(dt)) { bL.dirty(); bR.dirty(); tc = S.t; CL.forEach((_, i) => { const r = R(i); if (r.n > 3) X.plot(i, +tc.toFixed(0), r.d); }); } },
    busy: () => run,
    read: () => { const L = loads(), tot = L.reduce((a, b) => a + b, 0), th = theoEF(); return [["Нийт ачаалал ρ", nf(tot / X.p.c * 100, 0), "%"], ["EF саатал", S.st[0].n ? nf(R(0).d, 1) : "—", "мс"], ["EF онол (PQ, FIFO)", Number.isFinite(th) ? nf(th, 1) : "—", "мс"], ["AF41 саатал", S.st[1].n ? nf(R(1).d, 1) : "—", "мс"], ["BE дамжуулалт", nf(R(3).r, 2), "Мбит/с"], ["Цагдагдсан пакет", nfi(S.pol)]]; },
    snap: () => pack({ mis: st.mis, run: run ? 1 : 0, t: S.t, pol: S.pol, acc: S.st.map((s) => [s.n, s.drop, s.bits, s.w, s.w2, s.mx, s.off]) }),
    load(s) { st.mis = !!s?.mis; setup(); warm(150); S.t = fin(+s?.t); S.nx = S.nx.map((_, i) => S.t + exp(i)); S.q = [[], [], [], []]; S.fifo = []; S.sh = []; S.cur = null; S.vt = 0; S.fin = [0, 0, 0, 0]; S.tt = S.et = S.t; S.pol = fin(+s?.pol); (Array.isArray(s?.acc) ? s.acc : []).slice(0, 4).forEach((a, i) => { const [n, drop, bits, w, w2, mx, off] = (a || []).map((v) => fin(+v)); S.st[i] = { n: n || 0, drop: drop || 0, bits: bits || 0, w: w || 0, w2: w2 || 0, mx: mx || 0, off: off || 0 }; }); run = s?.run !== 0; X.act("run", { n: run ? "Урсгалыг зогсоох" : "Урсгалыг үргэлжлүүлэх", icon: run ? "pause" : "play" }); X.act("mis", { n: st.mis ? "Тэмдэглэгээг засах" : "Буруу тэмдэглэгээ" }); bL.dirty(); bR.dirty(); },
  };
};

KIT.engine("telco", M);
})();
