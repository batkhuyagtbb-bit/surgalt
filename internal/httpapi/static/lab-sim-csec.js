/* surgalt.mn — лабораторийн хөдөлгүүр «csec» (Кибер аюулгүй байдал). Нийтлэг kit: lab-sim-itk.js (SGLabKit); гэрээ — lab.js-ийн эхэнд.
   БҮХ горим нь тусгаарлагдсан, зөвшөөрөгдсөн сургалтын симуляц: зохиомол систем, RFC 5737 / RFC 1918 хаяг; бодит халдлагын код, команд, хортой програм АГУУЛАХГҮЙ.
   net    — бүсчлэл (хавтгай … микросегмент), IDS/IPS-ийн босго: TPR, FPR, суурь давтамжийн төөрөгдөл, тархах хүрээ (BFS)
   forens — дискний дүрс авах, жинхэнэ SHA-256-аар тулгах, устгасан файл сэргээх, цагийн зөрүү засаж үйл явдлыг дараалуулах, хадгалалтын гинжин хэлхээ
   soc    — SIEM уялдуулах дүрэм (N удаа / W минут), дохиоллын дараалал (M/M/c, Erlang C), MTTD / MTTR
   hack   — зөвшөөрөгдсөн нэвтрэлтийн сорилын үе шат, CVSS v3.1 суурь оноо, халдлагын граф, засварлалтын төсөв
   fw     — дүрмийн эхний таарал, CIDR, төлөвт шүүлт, далдлагдсан дүрэм, анхдагч хориг
   malw   — зохиомол дээжийн энтропи, зан төлөв, «n-ээс k» илрүүлэх дүрэм, тархалтын логистик загвар
   iam    — нууц үгийн энтропи, олон хүчин зүйл, RBAC ба хамгийн бага эрх, үүргийн зөрчил (SoD)
   cloud  — хуваалцсан хариуцлага (IaaS/PaaS/SaaS), тохиргооны аудит, халдлагын гадаргуу, түлхүүрийн эргэлт
   ir     — NIST SP 800-61 үе шатаар зөрчилд цагтай уралдан хариу өгөх: тархалт, тусгаарлалт, нөөцлөлт, RTO/RPO
   Горим бүр M.<нэр> = (X, K, sub) => инстанс; файлын төгсгөлд KIT.engine("csec", M). */
(() => {
"use strict";
const KIT = window.SGLabKit; if (!KIT) return;
const { rng, seed0, nf, nfi, clamp, lerp, mixc, ramp, tx, wrap, panel, pill, meter, arrow, plot, bars, table, code, rr, keep, pack, esc, gate, dur, C } = KIT;
const M = {};
const LAW = "<p><b>Энэ бол тусгаарлагдсан, зөвшөөрөгдсөн сургалтын орчин.</b> Бүх систем, хаяг, өгөгдөл зохиомол. Бодит системийг эзнийх нь <b>бичгийн зөвшөөрөлгүйгээр</b> сканнердах, шалгах, нэвтрэх нь хууль бус бөгөөд эрүүгийн хариуцлага хүлээлгэнэ.</p>";
const DK = { bg: "#0b1220", frame: "#475569" }, INK = "#e2e8f0", SUB = "#94a3b8";

/* ---------- нийтлэг туслах ---------- */
// duo — хоёр самбар: өргөн дэлгэцэд зэрэгцээ, утсанд нэг том самбар + «Нөгөө самбар» үйлдэл (act)
function duo(X, K, a, b, o = {}) {
  const sm = K.small, sz = sm ? { w: 11.2, h: 5.15, y: o.ym ?? 3.1 } : { w: 6.3, h: 2.9, y: o.y ?? 3.05 }, at = (s) => sm ? [0, 0, -3.3] : [s * 3.35, 0, -3.25];
  const A = K.board({ ...DK, ...sz, at: at(-1), ...a }), B = K.board({ ...DK, ...sz, at: at(1), ...b }); let s = 0; if (sm) B.show(false);
  return { A, B, dirty() { A.dirty(); B.dirty(); }, swap() { if (!sm) return; s ^= 1; A.show(!s); B.show(!!s); A.dirty(); B.dirty(); }, act: sm ? [{ k: "brd", n: "Нөгөө самбар", icon: "board" }] : [] };
}
const eye = (K, o = {}) => K.view(K.small ? { w: o.wm || 14.2, h: 10.4, target: [0, 4, 0], dir: [0, 0.36, 1] } : { w: o.w || 14.4, h: 7.5, target: [0, 2.3, 0], dir: [0, 0.42, 1] });
// erf (Abramowitz–Stegun 7.1.26, алдаа < 1.5e-7) → стандарт хэвийн тархалтын Φ
const erf = (x) => { const s = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
const phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2)), pdf = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
const pct = (v, d = 1) => nf(v * 100, d);
// Хавтан дээрх бүсийн нэр (тавцанд хэвтээ)
const floorText = (K, s, x, z, h = 0.34, color = "#e2e8f0", y = 0.135) => { const t = K.text(s, { h, size: 56, color }); t.rotation.x = -Math.PI / 2; t.position.set(x, y, z); K.root.add(t); return t; };

/* ======================= net — сүлжээний бүсчлэл, IDS/IPS ======================= */
// Тоон шалгалт: μ₀ = 30, σ = 10, d′ = 3 → μ₁ = 60. Босго T = 50 → TPR = Φ((60 − 50)/10) = Φ(1) = 84.1 %, FPR = 1 − Φ(2) = 2.28 %.
// p = 1 % → PPV = 0.00841 / (0.00841 + 0.02252) = 27.2 %; F = 100 000 урсгал/хоног → худал дохио = 99 000 · 0.02275 ≈ 2 252 (erf-ийн алдаатай).
const ARCH = {
  flat: { n: "Хавтгай сүлжээ (бүсгүй)", z: { web: 0, mail: 0, pc1: 0, pc2: 0, db: 0, file: 0 }, ok: [] },
  dmz: { n: "DMZ + дотоод нэг бүс", z: { web: 1, mail: 1, pc1: 2, pc2: 2, db: 2, file: 2 }, ok: [["web", "db"], ["pc1", "web"], ["pc2", "web"], ["pc1", "mail"], ["pc2", "mail"]] },
  zones: { n: "DMZ + LAN + серверийн бүс", z: { web: 1, mail: 1, pc1: 2, pc2: 2, db: 3, file: 3 }, ok: [["web", "db"], ["pc1", "file"], ["pc2", "file"], ["pc1", "web"], ["pc2", "web"], ["pc1", "mail"], ["pc2", "mail"]] },
  micro: { n: "Микросегментчилэл (хост бүр тусдаа)", z: { web: 1, mail: 2, pc1: 3, pc2: 4, db: 5, file: 6 }, ok: [["web", "db"], ["pc1", "file"], ["pc2", "file"], ["pc1", "web"], ["pc2", "web"], ["pc1", "mail"], ["pc2", "mail"]] },
};
const NH = ["web", "mail", "pc1", "pc2", "db", "file"], NHN = { web: "Вэб", mail: "Шуудан", pc1: "PC-1", pc2: "PC-2", db: "Өгөгдлийн сан", file: "Файл" };
// Зөвшөөрсөн урсгалаар src-ээс хүрч чадах хостууд: {хост: алхмын тоо}
function blast(arch, src) {
  const A = ARCH[arch], d = { [src]: 0 }, q = [src];
  while (q.length) { const u = q.shift(); for (const v of NH) if (!(v in d) && (A.z[u] === A.z[v] || A.ok.some((e) => e[0] === u && e[1] === v))) { d[v] = d[u] + 1; q.push(v); } }
  return d;
}
M.net = (X, K) => {
  const MU0 = 30, SG = 10, FLOW = 100000, st = { seed: seed0(), k: 0, c: [0, 0, 0, 0], on: false, drill: false, meas: [], ths: [], last: null };
  K.put(K.plate(14.4, 6.6, "#334155"));
  // бүсийн хавтангууд: архитектур бүрт тохирох нь л харагдана
  const Z = { wan: K.put(K.plate(2.5, 2.9, "#7f1d1d"), -5.6, 0.06, 0.9), one: K.put(K.plate(7.6, 5.7, "#475569"), 3.1, 0.06, 0.25), dmz: K.put(K.plate(2.7, 5.7, "#b45309"), 0.75, 0.06, 0.25), inn: K.put(K.plate(4.5, 5.7, "#1d4ed8"), 4.75, 0.06, 0.25), lan: K.put(K.plate(4.5, 2.7, "#1d4ed8"), 4.75, 0.06, 1.75), srv: K.put(K.plate(4.5, 2.7, "#15803d"), 4.75, 0.06, -1.25) };
  const micro = NH.map((h) => ({ h, p: K.put(K.plate(2, 2.5, "#0f766e")) }));
  const tw = floorText(K, "ИНТЕРНЕТ", -5.6, 2.05, 0.42, "#fecaca", 0.2), tz = { one: floorText(K, "НЭГ БҮС", 3.1, 2.8, 0.42, INK, 0.2), dmz: floorText(K, "DMZ", 0.75, 2.8, 0.42, "#ffedd5", 0.2), inn: floorText(K, "ДОТООД", 4.75, 2.8, 0.42, "#dbeafe", 0.2), lan: floorText(K, "LAN", 4.75, 2.85, 0.42, "#dbeafe", 0.2), srv: floorText(K, "СЕРВЕР", 4.75, -0.12, 0.42, "#dcfce7", 0.2) };
  const G = K.graph({ v: 5.5, c: "#94a3b8" }), P = { web: [0.75, 0.2, -1.2], mail: [0.75, 0.2, 1.5], pc1: [3.6, 0.2, 1.6], pc2: [5.9, 0.2, 1.6], db: [3.6, 0.2, -1.4], file: [5.9, 0.2, -1.4] };
  G.node("net", { at: [-5.6, 0.6, 0.6], model: K.cloud(), s: 0.85, label: "Интернет", wide: true });
  const fw = G.node("fw", { at: [-3.55, 0.1, 0.6], model: K.firewall(), s: 0.85, label: "Галт хана", wide: true });
  // мэдрэгч: урсгал цагирган дундуур өнгөрнө
  const ring = K.group(K.sculpt("idsb", (s) => s.cyl(0.4, 0.5, 0.12, 0, 0, 0, "#1e293b").cyl(0.07, 0.07, 0.35, 0, 0.1, 0, "#94a3b8", { m: 1 }).tor(0.62, 0.09, 0, 1.05, 0, "#64748b", { ry: Math.PI / 2, m: 1 }).rbox(0.34, 0.26, 0.4, 0.04, 0, 1.65, 0, "#334155"))), glow = K.mesh(K.geo("idsr", () => new K.T.TorusGeometry(0.5, 0.045, 8, 36).rotateY(Math.PI / 2)), K.own(C.ok, { e: C.ok, ei: 1 })), lamp = K.led(0, 1.98, 0, 0.09); glow.position.y = 1.05; ring.add(glow, lamp);
  G.node("ids", { at: [-1.9, 0.1, 0.6], model: { g: ring, w: 1.2, h: 2.1 }, ay: 1.05, label: "IDS", ly: 2.2 });
  G.node("core", { at: [2.2, 0.15, 0.1], model: K.switch({ ports: 6, w: 1.2, c: "#4f46e5" }), tag: "Цөмийн свич" });
  const MD = { web: K.server({ bays: 2, w: 1.3, d: 1, h: 0.5 }), mail: K.server({ bays: 2, w: 1.3, d: 1, h: 0.5 }), pc1: K.pc({ sc: "#38bdf8" }), pc2: K.pc({ sc: "#38bdf8" }), db: K.db({ r: 0.5, h: 1 }), file: K.rack({ u: 4, h: 1.4, w: 1, d: 0.8 }) };
  for (const h of NH) G.node(h, { at: P[h], model: MD[h], s: h.startsWith("pc") ? 0.62 : 1, label: K.small && h === "db" ? "Сан" : NHN[h], wide: h !== "web" && h !== "db", tag: NHN[h] });
  G.link("net", "fw"); G.link("fw", "ids"); G.link("ids", "core"); for (const h of NH) G.link("core", h, { r: 0.03 });

  const calc = () => { const T = X.p.thr, mu = MU0 + X.p.dq * SG, p = X.p.base / 100, tpr = 1 - phi((T - mu) / SG), fpr = 1 - phi((T - MU0) / SG), a = tpr * p, b = fpr * (1 - p); return { T, mu, p, tpr, fpr, ppv: a + b > 0 ? a / (a + b) : 0, fp: FLOW * b, tp: FLOW * a, fn: FLOW * p * (1 - tpr) }; };
  const reach = () => Object.keys(blast(X.p.arch, "web")).length - 1;
  // k-р урсгал: халдлага эсэх, аномалийн оноо, хүлээн авагч — сийдээс тогтмол тодорхойлогдоно
  const flow = (k, q) => { const r = rng(st.seed + k * 7919), bad = r() < q.p, s = clamp((bad ? q.mu : MU0) + r.g() * SG, 0, 100); return { bad, s, hit: s >= q.T, to: r.pick(["web", "web", "mail", "pc1", "pc2"]) }; };
  const count = (f) => { st.c[f.bad ? (f.hit ? 0 : 2) : (f.hit ? 1 : 3)]++; };

  const D = duo(X, K, { title: "Аномалийн онооны тархалт", draw(c, W, H) {
    const q = calc(), xs = Array.from({ length: 61 }, (_, i) => i * 100 / 60), mk = (m) => xs.map((x) => [x, pdf(x, m, SG) * 100]);
    tx(c, "Онооны тархалт ба босго T", 24, 34, { s: 32, w: 800, c: "#93c5fd" }); tx(c, `d′ = ${nf(X.p.dq, 1)}`, W - 24, 34, { s: 30, c: "#fde68a", a: "right" });
    plot(c, 10, 62, W - 20, H - 70, [{ pts: mk(MU0), c: "#38bdf8", fill: true, n: "Хэвийн" }, { pts: mk(q.mu), c: "#f87171", fill: true, n: "Халдлага" }], { dark: true, xr: [0, 100], yr: [0, 4.6], xl: "Аномалийн оноо", s: 26, lines: [{ x: q.T, c: "#fbbf24", n: `T = ${q.T}` }], ny: 3 }); } },
  { title: "Илрүүлэлтийн чанар", draw(c, W, H) {
    const q = calc(), n = st.c.reduce((a, b) => a + b, 0), bx = (x, y, t, v, hex) => { rr(c, x, y, 250, 92, 12); c.fillStyle = hex; c.fill(); tx(c, t, x + 14, y + 26, { s: 24, c: "#ffffff", max: 222 }); tx(c, nfi(v), x + 236, y + 64, { s: 36, w: 800, c: "#ffffff", a: "right" }); };
    tx(c, `Алдааны матриц · ${nfi(n)} урсгал`, 24, 34, { s: 32, w: 800, c: "#93c5fd", max: W - 48 });
    bx(24, 64, "TP · зөв дохио", st.c[0], "#15803d"); bx(288, 64, "FP · худал дохио", st.c[1], "#b45309"); bx(24, 168, "FN · алдсан", st.c[2], "#b91c1c"); bx(288, 168, "TN · зөв нэвтрүүлсэн", st.c[3], "#334155");
    [["TPR", q.tpr, C.ok], ["FPR", q.fpr, C.warn], ["PPV", q.ppv, C.info]].forEach(([t, v, h], i) => { const y = 92 + i * 60; tx(c, t, 570, y, { s: 28, c: INK }); meter(c, 644, y - 10, 130, 20, v, h, "#1e293b"); tx(c, pct(v) + " %", W - 20, y, { s: 28, w: 800, c: "#f8fafc", a: "right" }); });
    const r = reach(); tx(c, `Хоногт худал дохио ≈ ${nfi(q.fp)} (100 000 урсгалаас)`, 24, 300, { s: 28, c: q.fp > 1000 ? "#fca5a5" : "#86efac", max: W - 48 }); tx(c, `Вэб эвдэгдвэл хүрэх хост: ${r} / 5`, 24, 346, { s: 28, c: r > 2 ? "#fca5a5" : "#86efac", max: W - 48 }); } });

  let hold = 0;
  const idsName = () => G.nodes.ids.label.set(X.p.place === "ips" ? (K.small ? "IPS" : "IPS (урсгал дунд)") : K.small ? "IDS" : "IDS (хуулбар сонсоно)").hot(false);
  const signal = (f) => { const c = f.hit ? (f.bad ? C.err : C.warn) : C.ok; glow.material.color.copy(X.col(c)); glow.material.emissive.copy(X.col(c)); lamp.state(f.hit ? (f.bad ? "err" : "warn") : "ok"); if (f.hit) { G.nodes.ids.label.set(`${f.bad ? "Халдлага" : "Худал дохио"} · ${nfi(f.s)}`).hot(true); hold = 1.3; } };
  function launch() {
    const f = flow(st.k++, calc()), c = f.bad ? C.err : "#38bdf8", ips = X.p.place === "ips";
    G.send(["net", "fw", "ids"], { c, size: 0.27, done() { count(f); signal(f); D.B.dirty(); if (f.hit && ips) G.send(["ids", "core"], { c, size: 0.27, lost: 0.12 }); else G.send(["ids", "core", f.to], { c, size: 0.27 }); } });
  }
  function marks() { const d = st.drill ? blast(X.p.arch, "web") : {}; for (const h of NH) G.nodes[h].set({ halo: h in d ? (d[h] ? "err" : "warn") : null }); }
  function zones() {
    const a = X.p.arch, on = { wan: 1, one: a === "flat", dmz: a === "dmz" || a === "zones", inn: a === "dmz", lan: a === "zones", srv: a === "zones" };
    for (const k in Z) Z[k].visible = !!on[k]; for (const k in tz) tz[k].visible = !!on[k]; micro.forEach(({ h, p }) => { p.visible = a === "micro"; p.position.set(P[h][0], 0.06, P[h][2] + (h === "web" || h === "mail" ? 0 : 0.05)); }); tw.visible = true;
    G.nodes.core.model.g.visible = true; idsName(); G.nodes.fw.set({ halo: null }); marks(); D.dirty();
  }
  // ROC муруй: x = FPR %, y = TPR %
  const roc = () => { const mu = MU0 + X.p.dq * SG, q = calc(), p = []; for (let t = 100; t >= 0; t -= 2) p.push([100 * (1 - phi((t - MU0) / SG)), 100 * (1 - phi((t - mu) / SG))]); X.plotSet(0, p); X.plotSet(1, [[q.fpr * 100, q.tpr * 100]]); X.plotSet(2, st.meas.length > 1 ? st.meas : st.meas.concat(st.meas)); };
  function verdict() {
    const q = calc(), r = reach(), t = [[q.tpr >= 0.9, `илрүүлэлт TPR ${pct(q.tpr)} % (шаардлага ≥ 90 %)`], [q.ppv >= 0.5, `дохионы нарийвчлал PPV ${pct(q.ppv)} % (≥ 50 %)`], [r <= 2, `тархах хүрээ ${r} хост (≤ 2)`]], ok = t.every((a) => a[0]);
    X.result(`${ok ? "✔ <b>Шаардлага хангалаа.</b>" : "✘ <b>Шаардлага хангаагүй.</b>"} ${t.map((a) => (a[0] ? "✔ " : "✘ ") + a[1]).join("; ")}.<br>${ok ? "Босго болон бүсчлэл зэрэг тохирсон тул нэг хост эвдэгдсэн ч халдлага цааш тархахгүй." : q.ppv < 0.5 ? `Халдлага ердөө ${nf(X.p.base, 1)} % тул бага FPR ч олон худал дохио үүсгэнэ (суурь давтамжийн төөрөгдөл): босгоо өсгөх эсвэл d′-ыг сайжруулна.` : q.tpr < 0.9 ? "Босго хэт өндөр: худал дохио цөөрсөн ч бодит халдлага алдагдаж байна." : "Илрүүлэлт сайн ч бүсчлэл сул: эвдэгдсэн вэб сервер дотоод хостууд руу чөлөөтэй хүрнэ."}`);
    return ok;
  }
  const set = (on) => { st.on = on; X.act("run", { n: on ? "Урсгалыг зогсоох" : "Урсгал эхлүүлэх", icon: on ? "pause" : "play" }); };
  let acc = 0;
  return {
    title: "Сүлжээний бүсчлэл ба халдлага илрүүлэх систем (IDS/IPS)",
    goal: "Тусгаарлагдсан сургалтын сүлжээг бүсчилж (segmentation), IDS-ийн босго <b>T</b>-г тохируулан <b>илрүүлэлт ≥ 90 %</b>, <b>дохионы нарийвчлал ≥ 50 %</b>, вэб сервер эвдэгдэхэд <b>хүрэх хост ≤ 2</b> болгох.",
    theory: "<p>IDS урсгал бүрд аномалийн оноо s өгч, s ≥ T бол дохио өгнө. Хэвийн урсгал s ~ N(μ₀, σ²), халдлага s ~ N(μ₁, σ²) гэж загварчилбал <b>d′ = (μ₁ − μ₀)/σ</b> нь дүрмийн ялгах чадвар.</p><p>TPR = 1 − Φ((T − μ₁)/σ), FPR = 1 − Φ((T − μ₀)/σ). Энд μ₀ = 30, σ = 10. T-г бүх утгаар гүйлгэхэд <b>ROC муруй</b> гарна.</p><p><b>Суурь давтамжийн төөрөгдөл</b> (base-rate fallacy): PPV = TPR·p / (TPR·p + FPR·(1 − p)). Халдлага ховор (p бага) үед FPR = 2 % ч дийлэнх дохиог худал болгоно.</p><p><b>IDS</b> урсгалын хуулбарыг (SPAN/TAP) сонсож мэдэгдэнэ; <b>IPS</b> урсгал дунд сууж хаана — FP бүр нь хэвийн хэрэглэгчийг таслана.</p><p><b>Бүсчлэл</b>: гадаад үйлчилгээг DMZ-д, өгөгдлийг тусдаа бүсэд байрлуулж бүс хооронд зөвхөн шаардлагатай урсгалыг зөвшөөрнө. Эвдэгдсэн хостоос зөвшөөрсөн замаар хүрч болох хостын тоог (blast radius) өргөнөөр хайх алгоритмаар (BFS) олов.</p>",
    safety: LAW, kit: ["Интернет, периметрийн галт хана", "IDS/IPS мэдрэгч (цагираг)", "Вэб, шуудан, өгөгдлийн сан, файл сервер, 2 ажлын станц", "Бүсийн хавтан: DMZ, LAN, серверийн бүс", "Онооны тархалт ба алдааны матрицын самбар"],
    steps: ["«Урсгал эхлүүлэх» дарж хэвийн (цэнхэр), халдлагын (улаан) урсгалыг мэдрэгчээр өнгөрөхийг ажиглана.", "«1000 урсгал шалгах» дарж TPR, FPR, PPV-г хүснэгтэд бүртгэнэ.", "Босго T-г өөрчилж дор хаяж 3 цэг хэмжээд ROC муруйтай тулгана.", "«Вэб эвдэгдсэн гэж үзэх» дарж тархах хүрээг хараад бүсчлэлээ сонгоно.", "«Дүгнэх» дарж гурван шаардлагыг зэрэг хангасан эсэхээ шалгана."],
    params: [{ k: "arch", n: "Сүлжээний архитектур", opts: Object.entries(ARCH).map(([k, v]) => [k, v.n]), v: "flat" }, { k: "place", n: "Мэдрэгчийн байрлал", opts: [["ids", "IDS — хуулбар сонсоно, зөвхөн мэдэгдэнэ"], ["ips", "IPS — урсгал дунд, хаана"]], v: "ids" },
      { k: "thr", n: "Дохионы босго T", min: 20, max: 90, step: 1, v: 45 }, { k: "dq", n: "Дүрмийн ялгах чадвар d′", min: 1, max: 4.5, step: 0.1, v: 3 }, { k: "base", n: "Халдлагын эзлэх хувь p", u: "%", min: 0.1, max: 20, step: 0.1, v: 1 }],
    actions: [{ k: "run", n: "Урсгал эхлүүлэх", icon: "play", pri: true }, { k: "batch", n: "1000 урсгал шалгах", icon: "rec" }, { k: "drill", n: "Вэб эвдэгдсэн гэж үзэх", icon: "bolt" }, { k: "judge", n: "Дүгнэх", icon: "check" }, { k: "clr", n: "Тоолуур тэглэх", icon: "reset" }, ...D.act],
    chart: { x: "FPR, %", y: "TPR, %", type: "both", series: [{ n: "ROC", c: "#93c5fd" }, { n: "Одоо", c: "#f59e0b" }, { n: "Хэмжсэн", c: "#e11d48" }], xr: [0, 100], yr: [0, 100] }, cols: ["Архитектур", "T", "d′", "TPR, %", "FPR, %", "PPV, %", "Хүрэх хост"],
    view: eye(K), reset() { zones(); roc(); },
    onParam(k) { if (k === "arch") { G.clear(); } if (k !== "arch" && k !== "place") st.c = [0, 0, 0, 0]; zones(); roc(); },
    onAction(k) {
      if (k === "run") { X.step(0); set(!st.on); acc = 1; }
      else if (k === "batch") { X.step(1); const q = calc(); st.c = [0, 0, 0, 0]; for (let i = 0; i < 1000; i++) count(flow(st.k++, q)); const [tp, fp, fn, tn] = st.c, a = tp + fn ? tp / (tp + fn) : 0, b = fp + tn ? fp / (fp + tn) : 0;
        st.meas.push([+(b * 100).toFixed(2), +(a * 100).toFixed(2)]); if (st.meas.length > 40) st.meas.shift(); if (!st.ths.includes(q.T)) st.ths.push(q.T); if (st.ths.length >= 3) X.step(2); X.row([ARCH[X.p.arch].n.split(" (")[0], q.T, X.p.dq, +(a * 100).toFixed(1), +(b * 100).toFixed(2), tp + fp ? +(100 * tp / (tp + fp)).toFixed(1) : "—", reach()]); roc(); D.dirty();
        X.result(`1000 урсгалаас ${tp + fn} нь халдлага байв: <b>${tp}</b> илэрч, <b>${fn}</b> алдагдлаа; <b>${fp}</b> худал дохио. ${tp + fp ? `Дохио бүрийн ${nf(100 * tp / (tp + fp), 0)} % нь л бодит халдлага.` : "Нэг ч дохио өгсөнгүй: босго хэт өндөр."}`); for (let i = 0; i < 6; i++) K.tween(0.15 * i + 0.01, () => {}, launchShow); }
      else if (k === "drill") { X.step(3); st.drill = !st.drill; marks(); X.act("drill", { on: st.drill }); if (st.drill) { const d = blast(X.p.arch, "web"); for (const h of NH) if (h !== "web") G.send(["web", "core", h], h in d ? { c: C.err, shape: "ball", size: 0.34 } : { c: C.err, shape: "ball", size: 0.34, lost: 0.55 }); X.result(`Вэб сервер эвдэгдсэн гэж үзвэл халдагч <b>${reach()}</b> хост руу хүрнэ: ${Object.entries(d).filter((e) => e[1]).map((e) => `${NHN[e[0]]} (${e[1]} алхам)`).join(", ") || "байхгүй"}. ${reach() > 2 ? "Бүсчлэл сул байна." : "Бусад хост руу явсан урсгал бүс хоорондын дүрмээр хаагдлаа."}`); } }
      else if (k === "judge") { X.step(4); verdict(); }
      else if (k === "clr") { st.c = [0, 0, 0, 0]; st.meas = []; st.ths = []; roc(); D.dirty(); }
      else if (k === "brd") D.swap();
    },
    tick(dt) { if (hold > 0 && (hold -= dt) <= 0) idsName(); if (st.on && (acc += dt * 1.6) >= 1) { acc = 0; launch(); } },
    read() { const q = calc(); return [["Илрүүлэлт TPR", pct(q.tpr), "%"], ["Худал дохио FPR", pct(q.fpr, 2), "%"], ["Нарийвчлал PPV", pct(q.ppv), "%"], ["Худал дохио", nfi(q.fp), "/хоног"], ["Алдсан халдлага", nfi(q.fn), "/хоног"], ["Хүрэх хост", `${reach()} / 5`]]; },
    busy: () => false, snap: () => pack(st), load(s) { keep(st, s); set(st.on); X.act("drill", { on: st.drill }); zones(); roc(); },
  };
  function launchShow() { const f = flow(st.k - 1 - (launchShow.i = ((launchShow.i || 0) + 137) % 900), calc()), c = f.bad ? C.err : "#38bdf8"; G.send(["net", "fw", "ids"], { c, size: 0.27, v: 9, done() { signal(f); if (f.hit && X.p.place === "ips") G.send(["ids", "core"], { c, size: 0.27, lost: 0.12 }); else G.send(["ids", "core", f.to], { c, size: 0.27, v: 9 }); } }); }
};

/* ======================= forens — цахим нотлох баримт ======================= */
// SHA-256 (FIPS 180-4): байтын массив → 32 байт. Тоон шалгалт: sha256("abc") = ba7816bf 8f01cfea 414140de 5dae2223 b00361a3 96177a9c b410ff61 f20015ad (стандартын жишээ).
// Дүрс авах хугацаа t = багтаамж / хурд: 500 ГБ / 150 МБ/с = 3 333 с = 55.6 мин (анхны утгуудаар самбарт гарна).
const K256 = (() => { const p = []; for (let n = 2; p.length < 64; n++) if (p.every((q) => n % q)) p.push(n); return p.map((q) => Math.floor((Math.cbrt(q) % 1) * 4294967296) >>> 0); })();
function sha256(b) {
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], n = b.length, L = ((n + 8) >> 6) + 1, m = new Uint8Array(L * 64), w = new Uint32Array(64), R = (x, k) => (x >>> k) | (x << (32 - k));
  m.set(b); m[n] = 0x80; const bits = n * 8; for (let i = 0; i < 4; i++) m[m.length - 1 - i] = (bits >>> (8 * i)) & 255;
  for (let o = 0; o < m.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = (m[o + i * 4] << 24) | (m[o + i * 4 + 1] << 16) | (m[o + i * 4 + 2] << 8) | m[o + i * 4 + 3];
    for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + (R(x, 7) ^ R(x, 18) ^ (x >>> 3)) + w[i - 7] + (R(y, 17) ^ R(y, 19) ^ (y >>> 10))) | 0; }
    let [a, c, d, e, f, g, h, k] = H;
    for (let i = 0; i < 64; i++) { const t1 = (k + (R(f, 6) ^ R(f, 11) ^ R(f, 25)) + ((f & g) ^ (~f & h)) + K256[i] + w[i]) | 0, t2 = ((R(a, 2) ^ R(a, 13) ^ R(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0; k = h; h = g; g = f; f = (e + t1) | 0; e = d; d = c; c = a; a = (t1 + t2) | 0; }
    [a, c, d, e, f, g, h, k].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
  }
  return H.flatMap((v) => [v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]);
}
const hex = (h, n = 32) => h.slice(0, n).map((b) => b.toString(16).padStart(2, "0")).join("");
const bitDiff = (a, b) => a.reduce((s, v, i) => { let x = v ^ b[i]; while (x) { s += x & 1; x >>= 1; } return s; }, 0);
// Загвар диск: 128 кластер × 64 байт. Файл бүр бодит формат-гарын үсэгтэй эхэлнэ; ext — кластерын хэсгүүд [эхлэл, урт] (docx нь хуваагдсан)
const NC = 128, CB = 64, FILES = [
  { n: "тайлан.pdf", sig: [0x25, 0x50, 0x44, 0x46], ext: [[12, 10]], del: false, c: "#3b82f6" }, { n: "зураг-01.jpg", sig: [0xff, 0xd8, 0xff], ext: [[22, 14]], del: true, c: "#22c55e" },
  { n: "гэрээ.docx", sig: [0x50, 0x4b, 3, 4], ext: [[36, 5], [60, 4]], del: true, c: "#a855f7" }, { n: "төлбөр.xlsx", sig: [0x50, 0x4b, 3, 4], ext: [[41, 8]], del: false, c: "#14b8a6" },
  { n: "бичлэг.mp4", sig: [0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70], ext: [[64, 18]], del: true, c: "#f59e0b" }, { n: "зураг-02.jpg", sig: [0xff, 0xd8, 0xff], ext: [[82, 10]], del: true, c: "#ec4899" }, { n: "бүртгэл.log", sig: [0x32, 0x30, 0x32, 0x36], ext: [[92, 5]], del: false, c: "#64748b" }];
FILES.forEach((f) => { f.cl = f.ext.flatMap(([a, l]) => Array.from({ length: l }, (_, i) => a + i)); });
const DEL = FILES.filter((f) => f.del);
// disk(seed, use): эх дискний байт, дарж бичигдсэн кластер, устгасан файлын бүртгэл (каталогийн бичлэг) хэвээр эсэх
function disk(seed, use) {
  const r = rng(seed), b = new Uint8Array(NC * CB), own = new Int8Array(NC).fill(-1); for (let i = 0; i < b.length; i++) b[i] = r() < 0.35 ? 0 : Math.floor(r() * 251) + 1;
  const free = []; for (let i = 12; i < NC; i++) free.push(i); for (let i = 0; i < NC; i++) if (b[i * CB] === 0xff || b[i * CB] === 0x50 || b[i * CB] === 0x25 || b[i * CB] === 0) b[i * CB] = 0x41;
  FILES.forEach((f, k) => { f.cl.forEach((q) => { own[q] = k; if (!f.del) free.splice(free.indexOf(q), 1); }); f.sig.forEach((v, i) => { b[f.cl[0] * CB + i] = v; }); });
  const q = rng(seed ^ 0x5bd1).shuffle(free), over = new Set(q.slice(0, use)); over.forEach((c) => { const z = rng(seed + c * 31); for (let i = 0; i < CB; i++) b[c * CB + i] = z.int(65, 79); });
  const lost = Math.min(DEL.length, Math.floor(use / 14)); // шинэ файл бүр нэг чөлөөт каталогийн бичлэгийг эзэлнэ
  return { b, own, over, entry: DEL.map((_, i) => i >= lost) };
}
// Сэргээлт: meta — каталогийн бичлэгээр (хуваагдсан файлыг ч); sig — гарын үсгээр хайж дараалсан кластеруудыг авна (carving)
function recover(D, img, bad, how) {
  const ok = (c) => !D.over.has(c) && !bad.has(c);
  return DEL.map((f, i) => {
    if (how === "meta") { const g = D.entry[i] ? f.cl.filter(ok).length : 0; return { f, got: g, why: D.entry[i] ? (g < f.cl.length ? "хэсэг нь дарагдсан" : "бүрэн") : "бүртгэл нь дарагдсан" }; }
    const h = f.cl[0], found = f.sig.every((v, j) => img[h * CB + j] === v), run = f.ext[0][1]; let g = 0; if (found) for (let j = 0; j < run; j++) if (ok(h + j)) g++;
    return { f, got: g, why: !found ? "толгой хэсэг дарагдсан" : f.ext.length > 1 ? "хуваагдсан: зөвхөн 1-р хэсэг" : g < f.cl.length ? "хэсэг нь дарагдсан" : "бүрэн" };
  });
}
// Үйл явдал: [бодит минут, эх үүсвэр, нэр]; dsk — шинжилж буй компьютерын цаг (зөрүүтэй), log — NTP-ээр тохирсон төв бүртгэл
const EV = [[842, "log", "Өрөөнд нэвтэрсэн (карт)"], [846, "log", "USB залгалт илэрсэн (төв агент)"], [846, "dsk", "USB төхөөрөмж залгасан"], [849, "dsk", "гэрээ.docx хуулсан"], [852, "log", "Гадагш 48 МБ илгээсэн (прокси)"], [855, "dsk", "4 файл устгасан"], [858, "dsk", "USB салгасан"], [861, "log", "Өрөөнөөс гарсан (карт)"]];
const hm = (m) => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
const SPD = { sata: ["HDD · SATA", 150], ssd: ["SSD · SATA III", 520], usb2: ["USB 2.0 гүүрээр", 35] }, HAND = ["Хураан авсан", "Тээвэрлэсэн", "Лаборатори", "Битүүмжилсэн"];
M.forens = (X, K) => {
  const T = K.T, st = { seed: seed0(), sign: 0, gap: 0, acq: 0, wb: true, bad: 0, flip: 0, tab: "hash", rec: 0, hashed: false, timed: false };
  let D = null, H0 = [], src = null, img = null, HS = [], HI = [], bad = new Set(), skew = 0, run = false;
  K.put(K.plate(14.2, 6.6, "#334155")); K.put(K.plate(6.5, 3.5, "#1e3a5f"), -3.5, 0.05, 1.5); K.put(K.plate(6.5, 3.5, "#14532d"), 3.5, 0.05, 1.5);
  // Тоног төхөөрөмж
  const hdd = K.put(K.group(K.sculpt("hdd", (s) => s.rbox(2, 0.28, 1.4, 0.06, 0, 0, 0, "#94a3b8", { m: 1 }).box(1.8, 0.02, 1.24, 0, 0.28, 0, "#1e293b").cyl(0.1, 0.1, 0.14, -0.25, 0.3, 0, "#e2e8f0", { m: 1 }).rod([0.72, 0.4, 0.42], [0.1, 0.4, 0.1], 0.035, "#f59e0b").cyl(0.14, 0.14, 0.14, 0.72, 0.3, 0.42, "#64748b", { m: 1 }))), -5.2, 0.12, -1.35);
  const plat = K.sculpt("plat", (s) => s.cyl(0.6, 0.6, 0.04, 0, 0, 0, "#cbd5e1", { m: 1, seg: 40 }).box(0.5, 0.006, 0.05, 0.3, 0.042, 0, "#475569")); plat.position.set(-0.25, 0.33, 0); hdd.add(plat);
  const blk = K.put(K.group(K.sculpt("wblk", (s) => s.rbox(1.5, 0.5, 1, 0.06, 0, 0, 0, "#ca8a04").box(1.2, 0.02, 0.5, 0, 0.5, 0.1, "#1e293b").box(0.5, 0.2, 0.03, -0.3, 0.15, 0.5, "#0f172a"))), -2.3, 0.12, -1.35), lk = K.put(K.lock(), -2.3, 0.64, -1.35, 0, 0.62), bl = K.led(0.45, 0.28, 0.51, 0.05); blk.add(bl);
  const pc = K.put(K.pc({ screen: true, w: 1.8, h: 1.1 }), 0.75, 0.12, -1.2, 0, 1), ssd = K.put(K.sculpt("ssd", (s) => s.rbox(1.5, 0.16, 1.1, 0.04, 0, 0, 0, "#1e293b").box(1.1, 0.01, 0.7, 0, 0.16, 0, "#16a34a").box(0.4, 0.04, 0.04, 0, 0.05, 0.56, "#e5c07b", { m: 1 })), 4.4, 0.12, -1.35);
  const c1 = K.cable([-4.2, 0.3, -1.35], [-3.05, 0.35, -1.35], { c: "#ef4444", sag: 0.1 }), c2 = K.cable([-1.55, 0.35, -1.35], [0, 0.2, -1.35], { c: "#38bdf8", sag: 0.1 }), c3 = K.cable([2.3, 0.4, -1.4], [3.65, 0.25, -1.35], { c: "#22c55e", sag: 0.1 }), c0 = K.cable([-4.2, 0.3, -1.1], [0, 0.2, -0.95], { c: "#ef4444", sag: 0.1 });
  X.tag(hdd, "Эх диск (эд мөрийн баримт)"); X.tag(blk, "Бичилтээс хамгаалагч (write blocker)"); X.tag(ssd, "Дүрс хадгалах цэвэр диск"); void c1; void c3;
  const chain = HAND.map((h, i) => { const d = K.put(K.doc(), 5.05 + (i - 1.5) * 0, 0, 0); d.g.position.set(-6.2 + i * 0.95, 0.1, -2.75); d.g.rotation.x = -0.2; const l = K.led(0, 1.05, 0, 0.08, "off"); d.g.add(l); X.tag(d.g, "Хүлээлцэх акт: " + h); return l; });
  // Кластерын зураглал: эх (зүүн), дүрс (баруун), зөөгдөж буй кластер
  const tile = K.boxGeo(), S = K.inst(tile, NC, { shadow: false }), I = K.inst(tile, NC, { shadow: false }), F = K.inst(tile, 10, { glow: true }), P = (side, i) => [side * 3.5 + (i % 16 - 7.5) * 0.38, 0.17, 0.02 + Math.floor(i / 16) * 0.36];
  floorText(K, "ЭХ ДИСК", -3.5, 2.98, 0.38, "#bfdbfe", 0.2); floorText(K, "ДҮРС (IMAGE)", 3.5, 2.98, 0.38, "#bbf7d0", 0.2);
  const lab = { d: K.label("Эх диск", [-5.2, 1.0, -1.35], { wide: true }), b: K.label("", [-2.3, 1.5, -1.35]), i: K.label("Дүрсний диск", [4.4, 0.7, -1.35], { wide: true }) };
  const colOf = (c, b) => { const k = D.own[c]; if (D.over.has(c)) return "#b91c1c"; if (c < 12) return "#94a3b8"; if (k < 0) return "#334155"; return FILES[k].del ? mixc(FILES[k].c, "#0f172a", 0.15) : mixc(FILES[k].c, "#e2e8f0", 0.45); };
  const strip = (c, h, x, y, w, ref) => { const cw = w / 32; for (let i = 0; i < 32; i++) { c.fillStyle = h.length ? ramp(h[i] / 255) : "#1e293b"; c.fillRect(x + i * cw, y, cw - 2, 26); if (ref && h.length && h[i] !== ref[i]) { c.fillStyle = "#ef4444"; c.fillRect(x + i * cw, y + 28, cw - 2, 5); } } };
  const recs = () => recover(D, img || D.b, bad, X.p.how), viol = () => { const o = X.p.fix, t = (e) => e[0] + (e[1] === "dsk" ? skew + o : 0); let v = 0; for (let i = 1; i < EV.length; i++) if (t(EV[i]) < t(EV[i - 1])) v++; return { v, t, res: skew + o }; };
  const B = duo(X, K, { title: "Хэш тулгалт (SHA-256)", draw(c, W, H) {
    tx(c, "SHA-256 хэш тулгалт", 24, 34, { s: 32, w: 800, c: "#93c5fd" }); tx(c, st.hashed ? (hex(HS) === hex(H0) && hex(HI) === hex(H0) ? "ТОХИРЛОО" : "ЗӨРЛӨӨ") : "тулгаагүй", W - 24, 34, { s: 30, w: 800, a: "right", c: !st.hashed ? SUB : hex(HI) === hex(H0) && hex(HS) === hex(H0) ? "#86efac" : "#fca5a5" });
    [["Хураах үеийн акт", H0, null], ["Эх диск одоо", st.hashed ? HS : [], H0], ["Авсан дүрс", st.hashed && img ? HI : [], H0]].forEach(([n, h, ref], i) => { const y = 82 + i * 92; tx(c, n, 24, y, { s: 27, c: INK }); tx(c, h.length ? hex(h, 8) + "…" : "—", W - 24, y, { s: 27, m: true, c: "#fde68a", a: "right" }); strip(c, h, 24, y + 22, W - 48, ref); });
    const sp = X.p.cap * 1000 / SPD[X.p.disk][1]; tx(c, `Дүрс авах: ${X.p.cap} ГБ / ${SPD[X.p.disk][1]} МБ/с = ${dur(sp)}`, 24, H - 34, { s: 28, c: "#bae6fd", max: W - 48 }); } },
  { title: "Сэргээсэн файл ба үйл явдлын дараалал", draw(c, W, H) {
    if (st.tab !== "time") { const R = recs(); tx(c, "Устгасан файл сэргээлт", 24, 34, { s: 32, w: 800, c: "#93c5fd" }); tx(c, X.p.how === "meta" ? "каталогийн бичлэгээр" : "гарын үсгээр", W - 24, 34, { s: 26, a: "right", c: SUB });
      R.forEach((q, i) => { const y = 90 + i * 74; c.fillStyle = q.f.c; c.fillRect(24, y - 14, 26, 26); tx(c, q.f.n, 62, y, { s: 28, c: INK, max: 220 }); const f = st.rec ? q.got / q.f.cl.length : 0; meter(c, 300, y - 12, 300, 24, f, ramp(f, "sig"), "#1e293b"); tx(c, st.rec ? `${nf(f * 100, 0)} %` : "—", 690, y, { s: 28, w: 800, c: "#f8fafc", a: "right" }); tx(c, st.rec ? q.why : "", 24, y + 33, { s: 23, c: SUB, max: W - 48 }); }); }
    else { const q = viol(), E = EV.map((e) => [q.t(e), e]).sort((a, b) => a[0] - b[0]); tx(c, "Үйл явдлын цагийн шугам", 24, 32, { s: 32, w: 800, c: "#93c5fd" }); tx(c, q.v || q.res ? "дараалал зөрчилтэй" : "нийцтэй", W - 24, 32, { s: 28, w: 800, a: "right", c: q.v || q.res ? "#fca5a5" : "#86efac" });
      E.forEach(([t, e], i) => { const y = 78 + i * 42; tx(c, hm(t), 24, y, { s: 28, m: true, c: "#fde68a" }); c.fillStyle = e[1] === "dsk" ? "#38bdf8" : "#94a3b8"; c.beginPath(); c.arc(140, y, 9, 0, 7); c.fill(); if (i) { c.strokeStyle = "#475569"; c.lineWidth = 3; c.beginPath(); c.moveTo(140, y - 33); c.lineTo(140, y - 9); c.stroke(); } tx(c, e[2], 166, y, { s: 27, c: e[1] === "dsk" ? "#bae6fd" : INK, max: W - 190 }); }); } } });

  let last = -1;
  const screen = () => pc.scr.set((c, W, H) => { c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); tx(c, st.acq >= NC ? "Дүрс бэлэн" : run ? "Дүрс авч байна" : "Бэлэн", W / 2, H * 0.28, { s: 52, a: "center", c: st.acq >= NC ? "#86efac" : "#7dd3fc" }); meter(c, W * 0.12, H * 0.5, W * 0.76, 34, st.acq / NC, "#22c55e", "#1e293b"); tx(c, `${Math.floor(st.acq)} / ${NC} кластер`, W / 2, H * 0.78, { s: 40, a: "center", c: "#cbd5e1" }); });
  const paint = () => {
    const n = Math.floor(st.acq); for (let i = 0; i < NC; i++) { const [x, y, z] = P(-1, i), q = P(1, i), bd = bad.has(i), up = D.own[i] >= 0 && !D.over.has(i) ? 0.2 : 0.1; S.set(i, x, y, z, 0.33, up, 0.31); S.color(i, bd ? "#020617" : colOf(i)); if (i < n) { I.set(i, q[0], q[1], q[2], 0.33, bd ? 0.04 : up, 0.31); I.color(i, st.flip && i === 70 ? "#fef08a" : bd ? "#020617" : colOf(i)); } else I.hide(i); }
    lab.b.set(X.p.wb ? "Бичилт хаалттай" : "ХАМГААЛАЛТГҮЙ").hot(!X.p.wb); bl.state(X.p.wb ? "ok" : "err"); lk.open(!X.p.wb); c0.visible = !X.p.wb; c2.visible = X.p.wb; chain.forEach((l, i) => l.state(i < st.sign ? "ok" : "off")); screen(); B.dirty();
  };
  // Төлөвийг (сийд, тоолуурууд) параметртэй хамт байт массив руу буулгана
  function build() {
    D = disk(st.seed, Math.round(X.p.use)); H0 = sha256(D.b); src = D.b.slice(); if (st.acq > 0 && !st.wb) { const z = rng(st.seed + 99); for (let i = 0; i < 24; i++) src[3 * CB + i] = z.int(1, 250); }
    const q = rng(st.seed + 5); bad = new Set(); while (bad.size < st.bad) bad.add(q.int(14, 120)); skew = (() => { const k = rng(st.seed + 17).int(4, 16) * 5; return rng(st.seed + 18)() < 0.5 ? -k : k; })();
    img = null; if (st.acq >= NC) { img = src.slice(); bad.forEach((c) => img.fill(0, c * CB, c * CB + CB)); if (st.flip) img[70 * CB + 9] ^= 1 << (st.flip % 8); }
    HS = sha256(src); HI = img ? sha256(img) : []; paint();
  }
  function judge() {
    const same = img && hex(HI) === hex(H0), q = viol(), R = recs(), got = R.reduce((a, b) => a + b.got, 0) / DEL.reduce((a, f) => a + f.cl.length, 0);
    const t = [[st.sign >= 4 && !st.gap, st.gap ? "хүлээлцэх акт бүртгэхээс өмнө баримттай ажилласан тул гинжин хэлхээ тасарсан" : `хүлээлцэх акт ${st.sign} / 4`], [!!img && st.wb, img ? (st.wb ? "бичилтээс хамгаалагчтай дүрс авсан" : "хамгаалагчгүй залгасан тул эх диск өөрчлөгдсөн") : "дүрс аваагүй"], [st.hashed && same, st.hashed ? (same ? "хэш тохирсон" : `хэш зөрсөн (${st.bad ? "уншигдаагүй кластерыг тэмдэглэж, хэсэгчилсэн хэшээр баталгаажуулна" : "агуулга өөрчлөгдсөн"})`) : "хэш тулгаагүй"], [st.timed && !q.v && !q.res, st.timed ? (q.res ? `цагийн зөрүү ${q.res > 0 ? "+" : ""}${q.res} мин үлдсэн` : "цагийн шугам нийцтэй") : "цагийн шугам байгуулаагүй"]], ok = t.every((a) => a[0]);
    X.row([st.wb ? "тийм" : "үгүй", same ? "тохирсон" : "зөрсөн", X.p.how === "meta" ? "бүртгэл" : "гарын үсэг", +(got * 100).toFixed(1), q.res, ok ? "хүлээн зөвшөөрнө" : "эргэлзээтэй"]);
    X.result(`${ok ? "✔ <b>Нотлох баримт хүлээн зөвшөөрөгдөх шаардлага хангалаа.</b>" : "✘ <b>Нотлох баримтын хүчинтэй байдал эргэлзээтэй.</b>"} ${t.map((a) => (a[0] ? "✔ " : "✘ ") + a[1]).join("; ")}. Устгасан өгөгдлийн ${nf(got * 100, 0)} % сэргэв.`);
  }
  return {
    title: "Цахим нотлох баримт: дүрс, хэш, сэргээлт, цагийн шугам",
    goal: "Хураан авсан дискний <b>бит бүрийг өөрчлөхгүйгээр</b> хуулбарлаж, SHA-256 хэшээр баталгаажуулан, устгасан файлыг сэргээж, системийн цагийн зөрүүг засан үйл явдлын дарааллыг тогтооно. Хадгалалтын гинжин хэлхээ (chain of custody) тасрах ёсгүй.",
    theory: "<p><b>Дарааллын зарчим:</b> эх баримтыг бичилтээс хамгаалагчаар (write blocker) холбож, <b>бит бүрээр дүрс</b> (image) авч, бүх шинжилгээг дүрс дээр хийнэ.</p><p><b>Хэш тулгалт:</b> H = SHA-256(дүрс). Нэг бит өөрчлөгдөхөд 256 битийн дунджаар тал нь (≈ 128) өөрчлөгдөнө — <b>нуранги эффект</b>. H<sub>эх</sub> = H<sub>дүрс</sub> бол агуулга ижил.</p><p><b>Дүрс авах хугацаа</b> t = C / min(v<sub>диск</sub>, v<sub>холбоос</sub>).</p><p><b>Устгасан файл:</b> устгахад зөвхөн каталогийн бичлэг «чөлөөт» болж, кластерууд дарж бичигдэх хүртэл үлдэнэ. Каталогийн бичлэгээр хуваагдсан файлыг ч сэргээнэ; гарын үсгээр хайх (file carving) нь толгойн байтаар (JPEG: FF D8 FF, PDF: 25 50 44 46, ZIP/DOCX: 50 4B 03 04) олдог ч хуваагдсан файлын эхний хэсгийг л авна.</p><p><b>Цагийн засвар:</b> t<sub>бодит</sub> = t<sub>диск</sub> + Δ. Δ-г нэг үйл явдлын хоёр бүртгэлээс (компьютер ба NTP-тэй төв агент) олно.</p>",
    safety: LAW + "<p>Нотлох баримтыг статик цахилгаанаас хамгаалсан уутанд битүүмжилж, хүлээлцсэн хүн бүр огноо, цаг, гарын үсгээ бүртгэнэ.</p>",
    kit: ["Эх диск (128 кластерын загвар)", "Бичилтээс хамгаалагч (write blocker)", "Шинжилгээний компьютер", "Дүрс хадгалах цэвэр диск", "Хүлээлцэх актын 4 маягт", "SHA-256 тооцоолуур"],
    steps: ["«Хүлээлцэх акт бүртгэх» товчоор 4 хүлээлцлийг дараалан бүртгэнэ.", "Бичилтээс хамгаалагч асаалттайг шалгаад «Дүрс авах» дарна.", "«Хэш тулгах» дарж акт, эх диск, дүрсний хэшийг харьцуулна. «1 бит өөрчлөх»-өөр нуранги эффектийг ажиглана.", "Хоёр аргаар файл сэргээж, дарж бичигдсэн кластерын нөлөөг харьцуулна.", "«USB залгасан» хоёр бичлэгээс цагийн зөрүүг олж засвар оруулна.", "«Дүгнэх» дарж нотлох баримтын хүчинтэй байдлыг үнэлнэ."],
    params: [{ k: "wb", n: "Бичилтээс хамгаалагч (write blocker)", bool: true, v: true }, { k: "disk", n: "Холболт", opts: Object.entries(SPD).map(([k, v]) => [k, `${v[0]} — ${v[1]} МБ/с`]), v: "sata" }, { k: "cap", n: "Дискний багтаамж", u: "ГБ", min: 100, max: 2000, step: 50, v: 500 },
      { k: "bad", n: "Уншигдахгүй кластер", min: 0, max: 4, step: 1, v: 0 }, { k: "use", n: "Устгаснаас хойш бичигдсэн кластер", min: 0, max: 60, step: 2, v: 12 }, { k: "how", n: "Сэргээх арга", opts: [["meta", "Каталогийн бичлэгээр"], ["sig", "Гарын үсгээр (carving)"]], v: "meta" }, { k: "fix", n: "Цагийн засвар Δ", u: "мин", min: -90, max: 90, step: 5, v: 0 }],
    actions: [{ k: "acq", n: "Дүрс авах", icon: "rec", pri: true }, { k: "sign", n: "Хүлээлцэх акт бүртгэх", icon: "check" }, { k: "hash", n: "Хэш тулгах", icon: "search" }, { k: "flip", n: "1 бит өөрчлөх", icon: "bolt" }, { k: "rec", n: "Файл сэргээх", icon: "reset" }, { k: "time", n: "Цагийн шугам", icon: "timer" }, { k: "judge", n: "Дүгнэх", icon: "flask" }, ...B.act],
    chart: null, cols: ["Хамгаалагч", "Хэш", "Арга", "Сэргэсэн, %", "Цагийн зөрүү, мин", "Дүгнэлт"], view: eye(K, { w: 14.2 }),
    reset() { build(); },
    onParam(k) { if (k === "use" && st.acq) { st.acq = 0; run = false; st.hashed = false; st.rec = 0; st.flip = 0; } if (k === "how") st.tab = "file"; if (k === "fix") { st.tab = "time"; st.timed = true; } if (k === "cap" || k === "disk") B.dirty(); else build(); if (k === "fix" && !viol().res) X.step(4); },
    onAction(k) {
      if (k === "acq") { if (run) return; if (st.sign < 3) { st.gap++; X.note("Хүлээлцэх акт дутуу байхад баримттай ажиллалаа — гинжин хэлхээ тасарлаа", true); } st.wb = !!X.p.wb; st.bad = Math.round(X.p.bad); st.acq = 0.01; st.flip = 0; st.hashed = false; run = true; build(); X.step(1); }
      else if (k === "sign") { st.sign = Math.min(4, st.sign + 1); if (st.sign === 4) X.step(0); if (st.sign < 3) X.note(`${HAND[st.sign - 1]}: акт бүртгэгдлээ`); paint(); }
      else if (k === "hash") { st.hashed = true; st.tab = st.tab === "time" ? "time" : st.tab; build(); X.step(2); const d1 = bitDiff(HS, H0), d2 = img ? bitDiff(HI, H0) : 0; X.result(img ? (d1 || d2 ? `✘ Хэш зөрлөө: эх дискнийх ${d1} бит, дүрснийх <b>${d2} / 256 бит</b> өөр. ${st.wb ? (st.flip ? "Ердөө 1 бит өөрчлөхөд хэшийн тал орчим бит өөрчлөгдлөө." : st.bad ? `${st.bad} кластер уншигдаагүй (тэгээр дүүргэсэн): үлдсэн ${NC - st.bad} кластерын хэсэгчилсэн хэш тохирно.` : "") : "Хамгаалагчгүй залгахад үйлдлийн систем каталогийн хэсэгт бичилт хийсэн."}` : `✔ Гурван хэш бүрэн тохирлоо: ${hex(H0, 6)}… — дүрс нь эх дисктэй бит бүрээрээ ижил.`) : "Эхлээд «Дүрс авах» дарна уу."); }
      else if (k === "flip") { if (!img) { X.note("Эхлээд дүрс авна уу", true); return; } st.flip = st.flip ? 0 : 1 + rng(st.seed + 3).int(0, 6); st.hashed = true; build(); X.act("flip", { on: !!st.flip }); X.result(st.flip ? `Дүрсний 1 битийг өөрчиллөө → хэшийн <b>${bitDiff(HI, H0)} / 256</b> бит өөрчлөгдсөн (нуранги эффект, онолын дундаж 128).` : "Дүрсийг анхны байдалд нь буцаалаа."); }
      else if (k === "rec") { if (!img) { X.note("Эхлээд дүрс авна уу: шинжилгээг эх диск дээр биш, дүрс дээр хийнэ", true); return; } st.rec = 1; st.tab = "file"; X.step(3); B.dirty(); const R = recs(), g = R.reduce((a, b) => a + b.got, 0), n = DEL.reduce((a, f) => a + f.cl.length, 0); X.result(`${X.p.how === "meta" ? "Каталогийн бичлэгээр" : "Гарын үсгээр"} ${g} / ${n} кластер (<b>${nf(100 * g / n, 0)} %</b>) сэргэв. ${R.map((q) => `${q.f.n}: ${q.why}`).join("; ")}.`); }
      else if (k === "time") { st.tab = "time"; st.timed = true; B.dirty(); const q = viol(); if (!q.res) X.step(4); X.result(q.res ? `Компьютерын цагаар «USB залгасан» ${hm(846 + skew + X.p.fix)}, төв бүртгэлээр ${hm(846)}. Зөрүүг тооцоод засвар Δ-г тохируулна уу.` : `✔ Δ = ${X.p.fix} мин засвараар хоёр бүртгэл давхцаж, бүх үйл явдал учир шалтгааны дараалалд орлоо.`); }
      else if (k === "judge") { X.step(5); judge(); }
      else if (k === "brd") B.swap();
    },
    tick(dt) {
      if (run) { plat.rotation.y += dt * 14; st.acq = Math.min(NC, st.acq + dt * 26); if (st.acq >= NC) { run = false; build(); X.result(`Дүрс бэлэн: 128 кластер${st.bad ? `, үүнээс ${st.bad} нь уншигдаагүй` : ""}. Одоо «Хэш тулгах» дарж баталгаажуулна.`); } else paintFly(); } else F.mesh.visible && F.clear();
      F.mesh.visible = run;
    },
    read: () => { const same = img && st.hashed ? (hex(HI) === hex(H0) ? "тохирсон" : "зөрсөн") : "—", R = recs(); return [["Дүрс", nf(100 * st.acq / NC, 0), "%"], ["Хэш", same], ["Хугацаа", dur(X.p.cap * 1000 / SPD[X.p.disk][1])], ["Сэргэх", st.rec ? nf(100 * R.reduce((a, b) => a + b.got, 0) / DEL.reduce((a, f) => a + f.cl.length, 0), 0) : "—", st.rec ? "%" : ""], ["Акт", `${st.sign} / 4`], ["Дарааллын зөрчил", st.timed ? String(viol().v) : "—"]]; },
    snap: () => pack({ ...st, run: run ? 1 : 0 }), load(s) { keep(st, s); run = !!s?.run; build(); X.act("flip", { on: !!st.flip }); },
  };
  function paintFly() { const n = Math.floor(st.acq); if (n !== last) { last = n; for (let i = Math.max(0, n - 3); i < n; i++) { const q = P(1, i), bd = bad.has(i); I.set(i, q[0], q[1], q[2], 0.33, bd ? 0.04 : 0.2, 0.31); I.color(i, bd ? "#020617" : colOf(i)); } if (n % 8 === 0) screen(); } for (let k = 0; k < 10; k++) { const i = n + k, u = clamp(1 - (i + 1 - st.acq) / 10, 0, 1); if (i >= NC) { F.hide(k); continue; } const a = P(-1, i), b = P(1, i); F.set(k, lerp(a[0], b[0], u), 0.3 + Math.sin(u * Math.PI) * 1.5, lerp(a[2], b[2], u), 0.24); F.color(k, bad.has(i) ? "#475569" : colOf(i)); } }
};

/* ======================= soc — аюулгүй байдлын хяналтын төв ======================= */
// Тоон шалгалт (Erlang C): λ = 12 дохио/цаг, дундаж боловсруулалт 10 мин (μ = 6/цаг), c = 3 → a = λ/μ = 2 эрланг, P(хүлээх) = C(3, 2) = 4/9 = 0.444,
// Wq = C / (cμ − λ) = 0.444 / 6 цаг = 4.44 мин. Дүрэм: Пуассон m = 1.2 (10 минутад), N = 5 → P(X ≥ 5) = 0.77 %, халдлагад m = 8 → P(X ≥ 5) = 90.0 %.
const erlC = (c, a) => { if (a >= c) return 1; let b = 1; for (let k = 1; k <= c; k++) b = a * b / (k + a * b); return b / (1 - (a / c) * (1 - b)); };
const poisGE = (n, m) => { let p = Math.exp(-m), s = 0; for (let k = 0; k < n; k++) { s += p; p *= m / (k + 1); } return Math.max(0, 1 - s); };
const SEV = [["Бага", "#64748b"], ["Дунд", "#0ea5e9"], ["Өндөр", "#f59e0b"], ["Ноцтой", "#ef4444"]], SHIFT = 480, GW = 40, LB = 0.12, LA = 0.8, NATT = 6;
// Нэг ээлжийг (480 мин) бүхэлд нь тооцно: лог → N/W дүрэм → дохио → c шинжээчтэй дараалал. Ижил сийд, параметр → ижил ээлж
function shiftSim(seed, p) {
  const r = rng(seed), exp = (m) => -Math.log(1 - r()) * m, A = [], win = (ts, n, w) => { for (let i = n - 1; i < ts.length; i++) if (ts[i] - ts[i - n + 1] <= w) return ts[i]; return null; }; let logs = 0;
  const att = Array.from({ length: NATT }, (_, i) => { const t0 = 15 + (SHIFT - 110) * (i + r() * 0.7) / NATT, ts = []; let t = t0; while ((t += exp(1 / LA)) < t0 + 90) ts.push(t); logs += ts.length; const d = win(ts, p.N, p.W); return { t0, end: t0 + 90, td: d, sev: r() < 0.6 ? 3 : 2, i }; });
  att.forEach((a) => { if (a.td != null) A.push({ t: a.td, sev: a.sev, kind: "tp", a }); });
  for (let g = 0; g < GW; g++) { let t = 0, ts = [], mute = -1; while ((t += exp(1 / LB)) < SHIFT) { logs++; ts = ts.filter((q) => t - q <= p.W); ts.push(t); if (ts.length >= p.N && t > mute) { A.push({ t, sev: r() < 0.2 ? 2 : r() < 0.6 ? 1 : 0, kind: "fp" }); mute = t + p.W; ts = []; } } }
  for (let t = 0; (t += exp(60 / p.bg)) < SHIFT;) A.push({ t, sev: r() < 0.12 ? 2 : r() < 0.5 ? 1 : 0, kind: "bg" });
  A.sort((a, b) => a.t - b.t); A.forEach((a, i) => { a.id = i; const z = rng(seed ^ (i * 2654435761)); a.sv = p.svc * (p.soar ? 0.6 : 1) * (0.4 - 0.6 * Math.log(1 - z() * 0.98)) + (a.kind === "tp" ? 15 * (p.soar ? 0.5 : 1) : 0); });
  const free = Array(p.c).fill(0), W = [], rest = A.slice(); let guard = 0;
  while ((rest.length || W.length) && guard++ < 5000) { let k = 0; for (let i = 1; i < p.c; i++) if (free[i] < free[k]) k = i; let now = free[k]; while (rest.length && rest[0].t <= now) W.push(rest.shift()); if (!W.length) { now = rest[0].t; W.push(rest.shift()); }
    let b = 0; if (p.disc === "prio") for (let i = 1; i < W.length; i++) if (W[i].sev > W[b].sev) b = i; const a = W.splice(b, 1)[0]; a.ts = Math.max(now, a.t); a.te = a.ts + a.sv; a.k = k; free[k] = a.te; }
  const tp = A.filter((a) => a.kind === "tp"), seen = A.filter((a) => a.ts <= SHIFT), mean = (L, f) => L.length ? L.reduce((s, q) => s + f(q), 0) / L.length : 0, lam = A.length / (SHIFT / 60), msv = mean(A, (a) => a.sv);
  const done = tp.filter((a) => a.te <= SHIFT && a.te <= a.a.end + 120), rho = lam * msv / 60 / p.c;
  return { A, att, logs, lam, msv, rho, fp: A.length - tp.length, det: tp.length, mttd: mean(tp, (a) => a.t - a.a.t0), mtta: mean(tp, (a) => a.ts - a.t), mttr: mean(tp, (a) => a.te - a.t), wait: mean(A, (a) => a.ts - a.t), miss: NATT - done.length, left: A.filter((a) => a.te > SHIFT).length, wq: rho < 1 ? erlC(p.c, lam * msv / 60) / (p.c * 60 / msv - lam) * 60 : Infinity, seen: seen.length };
}
M.soc = (X, K) => {
  const st = { seed: seed0(), t: 0, on: false, n: 0 }, MAXQ = 72, vw = {}; let S = null, hist = [], shown = -1, ended = false;
  K.put(K.plate(14.4, 6.8, "#334155")); K.put(K.plate(3, 1.9, "#7f1d1d"), 0.95, 0.04, 1.6); floorText(K, "ДАРААЛАЛ", 0.95, 2.78, 0.36, "#fecaca", 0.17); K.put(K.plate(4.5, 6, "#1e3a5f"), 4.85, 0.04, 0.2);
  const G = K.graph({ v: 5, c: "#64748b" }), src = [["fw", K.firewall({ w: 1.2, h: 1 }), [-6.1, -2.1], "Галт хана"], ["ad", K.server({ w: 1.5 }), [-4.75, -0.7], "Каталог (AD)"], ["web", K.server({ w: 1.5, bays: 2 }), [-6.2, 0.6], "Вэб сервер"], ["pc", K.laptop({ sc: "#38bdf8" }), [-5, 2.2], "Төхөөрөмж"]];
  src.forEach(([id, m, z, n], i) => G.node(id, { at: [z[0], 0.12, z[1]], model: m, label: n, wide: i > 0, s: 0.9 }));
  const core = K.group(K.sculpt("siem", (s) => { s.cyl(0.95, 1.1, 0.2, 0, 0, 0, "#1e293b").cyl(0.62, 0.62, 1.7, 0, 0.2, 0, "#312e81").cyl(0.75, 0.62, 0.3, 0, 1.9, 0, "#4f46e5").cyl(0.9, 0.75, 0.08, 0, 2.2, 0, "#818cf8"); for (let i = 0; i < 3; i++) s.tor(0.66, 0.05, 0, 0.55 + i * 0.5, 0, "#22d3ee", { rx: Math.PI / 2, e: 1 }); })), halo = K.sculpt("siemr", (s) => { s.tor(0.98, 0.035, 0, 0, 0, "#a5b4fc", { rx: Math.PI / 2, e: 1 }); for (let i = 0; i < 4; i++) s.box(0.14, 0.14, 0.14, Math.cos(i * Math.PI / 2) * 0.98, -0.07, Math.sin(i * Math.PI / 2) * 0.98, "#fbbf24", { e: 1 }); }); halo.position.y = 1.3; core.add(halo);
  G.node("siem", { at: [-2.6, 0.12, 0.2], model: { g: core, w: 2, h: 2.3 }, ay: 1.2, label: "SIEM", tag: "SIEM: логийг цуглуулж, N/W дүрмээр уялдуулна" }); src.forEach(([id]) => G.link(id, "siem", { r: 0.025 }));
  // шинжээчдийн ширээ (6 хүртэл)
  const DP = (k) => [3.7 + (k % 2) * 2.3, 0.16, 2.1 - Math.floor(k / 2) * 1.85], desk = Array.from({ length: 6 }, (_, k) => { const [x, y, z] = DP(k), g = K.group(K.sculpt("desk", (s) => s.box(1.5, 0.08, 0.7, 0, 0.6, 0, "#94a3b8").box(0.08, 0.6, 0.6, -0.68, 0, 0, "#475569").box(0.08, 0.6, 0.6, 0.68, 0, 0, "#475569"))), m = K.monitor({ w: 0.8, h: 0.5 }), h = K.person({ c: PALS[k] }), l = K.led(0.6, 0.74, 0.25, 0.06, "off"); m.g.scale.setScalar(0.8); m.g.position.set(-0.15, 0.68, -0.05); h.g.scale.setScalar(0.82); h.g.position.set(0, 0, -0.75); g.add(m.g, h.g, l); g.position.set(x, y, z); K.root.add(g); X.tag(g, `Шинжээч ${k + 1}`); return { g, l }; });
  const Q = K.inst(K.geo("alrt", () => new K.T.BoxGeometry(1, 1, 1)), MAXQ), px = new Float32Array(MAXQ).fill(-2.6), py = new Float32Array(MAXQ).fill(1.4), pz = new Float32Array(MAXQ).fill(0.2), slot = new Map(); let pool = [];
  const lQ = K.label("", [0.95, 1.9, 1.5]), lC = K.label("", [-2.6, 3.1, 0.2], { cls: "big" }); G.nodes.siem.label.show(false);
  const par = () => ({ N: X.p.N, W: X.p.W, c: X.p.c, svc: X.p.svc, bg: X.p.bg, soar: !!X.p.soar, disc: X.p.disc }), clock = (t) => { const m = 9 * 60 + Math.floor(t); return String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  // t агшны байдал: хүлээж буй, боловсруулж буй дохио (цэвэр функц тул хаанаас ч сэргээнэ)
  const at = (t) => { const w = [], b = []; let dn = 0; for (const a of S.A) { if (a.t > t) break; if (a.te <= t) dn++; else if (a.ts <= t) b.push(a); else w.push(a); } if (X.p.disc === "prio") w.sort((a, c) => c.sev - a.sev || a.t - c.t); return { w, b, dn }; };
  const ok = () => [[S.mttd <= 15 && S.det === NATT, `MTTD ${nf(S.mttd, 1)} мин`, S.mttd, 15], [S.mtta <= 10, `MTTA ${nf(S.mtta, 1)} мин`, S.mtta, 10], [S.mttr <= 45, `MTTR ${nf(S.mttr, 1)} мин`, S.mttr, 45], [S.miss === 0, `алдсан халдлага ${S.miss} / ${NATT}`, S.miss, 1]];
  const D = duo(X, K, { title: "Дохиоллын жагсаалт (alert queue)", draw(c, W, H) {
    const q = at(st.t), L = [...q.b.map((a) => [a, "Шинжээч " + (a.k + 1)]), ...q.w.map((a) => [a, "Хүлээж буй"])].slice(0, 6), NM = { tp: "Нууц үг таах оролдлого", fp: `${X.p.N}+ амжилтгүй нэвтрэлт`, bg: "Бусад дүрмийн дохио" };
    tx(c, `Дохио · ${clock(st.t)}`, 24, 34, { s: 32, w: 800, c: "#93c5fd" }); tx(c, `хүлээж буй ${q.w.length}`, W - 24, 34, { s: 30, w: 800, a: "right", c: q.w.length > 8 ? "#fca5a5" : "#86efac" });
    table(c, 16, 60, W - 32, 47, ["Цаг", "Дохио", "Зэрэг", "Төлөв"], L.map(([a, s]) => [clock(a.t), NM[a.kind === "tp" && a.ts > st.t ? "fp" : a.kind], SEV[a.sev][0], s]), { s: 25, dark: true, cw: [0.7, 2.2, 0.9, 1.3], hl: (r, k) => k === 2 && L[r] ? mixc(SEV[L[r][0].sev][1], "#0b1220", 0.45) : null }); if (!L.length) tx(c, "Дараалал хоосон", W / 2, 190, { s: 30, c: SUB, a: "center" }); } },
  { title: "Ээлжийн үзүүлэлт", draw(c, W, H) {
    const fin2 = st.t >= SHIFT, T = ok(); tx(c, fin2 ? "Ээлжийн дүн" : "Ээлжийн урьдчилсан тооцоо", 24, 34, { s: 32, w: 800, c: "#93c5fd" }); tx(c, `ρ = ${nf(S.rho, 2)}`, W - 24, 34, { s: 30, w: 800, a: "right", c: S.rho > 0.9 ? "#fca5a5" : "#86efac" });
    [["MTTD — илрүүлэх", S.mttd, 15], ["MTTA — хүлээж авах", S.mtta, 10], ["MTTR — хариу өгөх", S.mttr, 45]].forEach(([n, v, m], i) => { const y = 92 + i * 62; tx(c, n, 24, y, { s: 27, c: INK, max: 300 }); meter(c, 330, y - 12, 320, 24, v / (m * 2), v <= m ? C.ok : C.err, "#1e293b"); c.fillStyle = "#fbbf24"; c.fillRect(490, y - 18, 4, 36); tx(c, `${nf(v, 1)} мин`, W - 24, y, { s: 27, w: 800, a: "right", c: "#f8fafc" }); }); void T;
    tx(c, `Дохио ${nfi(S.A.length)}: бодит ${S.det}, худал ${S.fp}  ·  λ = ${nf(S.lam, 1)}/цаг`, 24, 288, { s: 27, c: INK, max: W - 48 }); tx(c, `Дараалал: хэмжсэн ${nf(S.wait, 1)} мин, Erlang C ${S.rho < 1 ? nf(S.wq, 1) + " мин" : "— (ρ ≥ 1, дараалал хязгааргүй өснө)"}`, 24, 334, { s: 27, c: S.rho < 1 ? "#bae6fd" : "#fca5a5", max: W - 48 }); tx(c, `Бүртгэсэн лог: ${nfi(S.logs)}`, 24, 378, { s: 25, c: SUB }); } });

  function rebuild(keepT) {
    S = shiftSim(st.seed, par()); if (!keepT) { st.t = 0; st.on = false; } ended = st.t >= SHIFT; slot.clear(); pool = Array.from({ length: MAXQ }, (_, i) => MAXQ - 1 - i); Q.clear(); shown = -1;
    hist = []; for (let t = 0; t <= SHIFT; t += 4) { const q = at(t); hist.push([t / 60, q.w.length, S.att.filter((a) => a.t0 <= t && t < Math.min(a.end, a.td != null ? S.A.find((b) => b.a === a).te : a.end)).length]); }
    desk.forEach((d, k) => { d.g.visible = k < X.p.c; }); btn(); trace2(); D.dirty();
  }
  const btn = () => X.act("run", { n: st.on ? "Түр зогсоох" : st.t > 0 && st.t < SHIFT ? "Үргэлжлүүлэх" : "Ээлж эхлүүлэх", icon: st.on ? "pause" : "play" });
  const trace2 = () => { const n = Math.floor(st.t / 4) + 1; if (n === shown) return; shown = n; X.plotSet(0, hist.slice(0, n).map((h) => [h[0], h[1]])); X.plotSet(1, hist.slice(0, n).map((h) => [h[0], h[2]])); };
  function finish(log) {
    ended = true; st.on = false; btn(); X.step(1); if (X.p.disc === "prio") X.step(3); if (log) { st.n++; X.row([`${X.p.N}/${X.p.W}`, X.p.c, X.p.disc === "prio" ? "эрэмбэ" : "FIFO", S.A.length, +S.rho.toFixed(2), +S.mttd.toFixed(1), +S.mtta.toFixed(1), +S.mttr.toFixed(1), S.miss]); if (st.n >= 3) X.step(2); }
    const T = ok(), g = T.every((a) => a[0]); if (g) X.step(4);
    X.result(`${g ? "✔ <b>SLA бүрэн хангагдлаа.</b>" : "✘ <b>SLA хангагдсангүй.</b>"} ${T.map((a) => (a[0] ? "✔ " : "✘ ") + a[1]).join("; ")}. ${S.rho >= 1 ? "Шинжээчдийн ачаалал ρ ≥ 1: дохио боловсруулах хурднаасаа хурдан ирж, дараалал тасралтгүй өссөн (alert fatigue)." : S.det < NATT ? `N = ${X.p.N} хэт өндөр эсвэл цонх богино тул ${NATT - S.det} удаан халдлага дүрэмд баригдсангүй.` : S.mtta > 10 ? "Дараалал урт: дүрмээ чангалж худал дохиог бууруулах, эрэмбэлэх, эсвэл SOAR ашиглана уу." : S.mttd > 15 ? "Дүрэм хэт удаан ажиллаж байна: N-ийг бууруулна." : "Дүрэм, хүн хүч, эрэмбэлэлт тэнцвэртэй байна."}`);
  }
  const place3 = (dt) => {
    const q = at(st.t), want = new Map(); q.w.slice(0, 48).forEach((a, i) => want.set(a.id, [-0.2 + (i % 6) * 0.45, 0.34 + Math.floor(i / 24) * 0.42, 0.95 + Math.floor((i % 24) / 6) * 0.45, a])); q.b.forEach((a) => { const p = DP(a.k); want.set(a.id, [p[0] + 0.05, 1.95 + p[1], p[2] - 0.5, a]); });
    for (const [id, i] of slot) if (!want.has(id)) { Q.hide(i); pool.push(i); slot.delete(id); }
    want.forEach(([x, y, z, a], id) => { let i = slot.get(id); if (i == null) { if (!pool.length) return; i = pool.pop(); slot.set(id, i); const fresh = st.t - a.t < X.p.spd * 1.5; px[i] = fresh ? -2.6 : x; py[i] = fresh ? 2.3 : y; pz[i] = fresh ? 0.2 : z; Q.color(i, SEV[a.sev][1]); } const f = Math.min(1, dt * 6); px[i] += (x - px[i]) * f; py[i] += (y - py[i]) * f; pz[i] += (z - pz[i]) * f; Q.set(i, px[i], py[i], pz[i], a.ts <= st.t ? 0.42 : 0.36); });
    desk.forEach((d, k) => d.l.state(k < X.p.c ? (q.b.some((a) => a.k === k) ? "warn" : "ok") : "off")); lQ.set(`Дараалал: ${q.w.length}`).hot(q.w.length > 8); lC.set(clock(st.t)); return q;
  };
  const g4 = gate(4), g2 = gate(2.2); let li = 0; void vw;
  return {
    title: "SIEM: дохиог уялдуулах, эрэмбэлэх, хариу өгөх",
    goal: "8 цагийн ээлжид ирэх логоос <b>«W минутад N удаа амжилтгүй нэвтрэлт»</b> дүрмээр нууц үг таах халдлагыг илрүүлж, шинжээчдийн дарааллыг удирдан <b>MTTD ≤ 15, MTTA ≤ 10, MTTR ≤ 45 минут</b>, алдсан халдлага 0 болгох.",
    theory: "<p><b>Уялдуулах дүрэм</b> (correlation): нэг эх үүсвэрээс W минутад ≥ N амжилтгүй нэвтрэлт. Хэвийн хэрэглэгчийн алдаа Пуассон тархалттай гэвэл худал дохионы магадлал P(X ≥ N) = 1 − Σ<sub>k&lt;N</sub> e<sup>−m</sup>m<sup>k</sup>/k!, m = λ<sub>b</sub>·W.</p><p><b>MTTD</b> — халдлага эхлэхээс дохио гарах хүртэл; <b>MTTA</b> — дохио гарахаас шинжээч авах хүртэл; <b>MTTR</b> — дохио гарахаас хариу арга хэмжээ дуусах хүртэлх дундаж хугацаа.</p><p><b>Дараалал M/M/c:</b> ачаалал ρ = λ/(cμ). Хүлээх магадлал нь Erlang C томьёогоор, дундаж хүлээлт <b>W<sub>q</sub> = C(c, a)/(cμ − λ)</b>, a = λ/μ. ρ → 1 үед хүлээлт огцом өснө. Erlang C нь экспоненциал үйлчилгээний хугацаанд зориулсан; загварын хугацааны хэлбэлзэл түүнээс бага тул хэмжсэн хүлээлт ихэвчлэн богино гарна.</p><p><b>Эрэмбэлэлт</b> (triage): зэрэг = нөлөө × яаралтай байдал; FIFO-д ноцтой дохио бага зэргийн ард хүлээнэ. <b>SOAR</b> автоматжуулалт мэдээлэл цуглуулах хугацааг богиносгоно (загварт −40 %).</p>",
    safety: LAW, kit: ["4 лог эх үүсвэр: галт хана, каталог, вэб, төхөөрөмж", "SIEM цөм (N/W уялдуулах дүрэм)", "Дохиоллын дараалал", "1–6 шинжээчийн ширээ", "MTTD / MTTA / MTTR самбар"],
    steps: ["«Ээлж эхлүүлэх» дарж лог → SIEM → дараалал → шинжээч гэсэн урсгалыг ажиглана.", "Ээлжийг дуусгаж үзүүлэлтийг хүснэгтэд бүртгэнэ.", "N, W-г өөрчилж дор хаяж 3 ээлж ажиллуулан MTTD ба худал дохионы харилцааг харна.", "Дарааллын горимыг «Эрэмбээр» болгож MTTA-г FIFO-той харьцуулна.", "Шинжээчийн тоог аль болох бага байлгаж бүх SLA-г хангана."],
    params: [{ k: "N", n: "Дүрэм: амжилтгүй нэвтрэлт N", u: "удаа", min: 3, max: 14, step: 1, v: 4 }, { k: "W", n: "Дүрэм: цонх W", u: "мин", min: 5, max: 30, step: 5, v: 10 }, { k: "c", n: "Шинжээчийн тоо c", min: 1, max: 6, step: 1, v: 3 }, { k: "svc", n: "Нэг дохиог шалгах дундаж хугацаа", u: "мин", min: 4, max: 20, step: 1, v: 10 }, { k: "bg", n: "Бусад дүрмийн дохио", u: "/цаг", min: 1, max: 20, step: 1, v: 6 },
      { k: "disc", n: "Дарааллын горим", opts: [["fifo", "FIFO — ирсэн дарааллаар"], ["prio", "Эрэмбээр — ноцтойг нь түрүүлж"]], v: "fifo" }, { k: "soar", n: "SOAR автоматжуулалт", bool: true, v: false }, { k: "spd", n: "Тоглуулах хурд", u: "мин/с", min: 2, max: 40, step: 1, v: 10 }],
    actions: [{ k: "run", n: "Ээлж эхлүүлэх", icon: "play", pri: true }, { k: "end", n: "Ээлж дуусгах", icon: "check" }, { k: "new", n: "Шинэ ээлж (өөр өгөгдөл)", icon: "shuffle" }, ...D.act],
    chart: { x: "Ээлжийн цаг", y: "Тоо", series: [{ n: "Хүлээж буй дохио", c: "#2563eb" }, { n: "Идэвхтэй халдлага", c: "#e11d48" }], xr: [0, 8] }, cols: ["N/W", "c", "Горим", "Дохио", "ρ", "MTTD", "MTTA", "MTTR", "Алдсан"],
    view: eye(K), reset() { rebuild(); },
    onParam(k) { if (k !== "spd") { rebuild(); X.result(null); } },
    onAction(k) {
      if (k === "run") { X.step(0); if (st.t >= SHIFT) rebuild(); st.on = !st.on; btn(); }
      else if (k === "end") { const log = !ended; st.t = SHIFT; trace2(); D.dirty(); finish(log); }
      else if (k === "new") { st.seed = seed0(); rebuild(); X.result(null); }
      else if (k === "brd") D.swap();
    },
    tick(dt) {
      if (st.on) { st.t = Math.min(SHIFT, st.t + dt * X.p.spd); halo.rotation.y += dt * 1.5; if (st.t >= SHIFT && !ended) finish(true); if (g2(dt)) { const a = S.att.some((q) => q.t0 <= st.t && st.t < q.end), id = src[li++ % 4][0]; G.send([a && li % 2 ? "ad" : id, "siem"], { c: a && li % 2 ? C.err : "#94a3b8", shape: "mail", size: 0.26 }); } }
      place3(dt); if (g4(dt)) { trace2(); if (st.on) D.dirty(); }
    },
    read: () => { const q = at(st.t); return [["Цаг", clock(st.t)], ["Хүлээж буй", nfi(q.w.length)], ["Боловсруулсан", `${q.dn} / ${S.A.length}`], ["Ачаалал ρ", nf(S.rho, 2)], ["Халдлагад P(X ≥ N)", pct(poisGE(X.p.N, LA * X.p.W)), "%"], ["Хэвийнд P(X ≥ N)", pct(poisGE(X.p.N, LB * X.p.W), 2), "%"]]; },
    snap: () => pack(st), load(s) { keep(st, s); const on = st.on; rebuild(true); st.on = on && st.t < SHIFT; btn(); D.dirty(); },
  };
};
const PALS = ["#2563eb", "#16a34a", "#db2777", "#ca8a04", "#7c3aed", "#0891b2"];

/* ======================= hack — зөвшөөрөгдсөн нэвтрэлтийн сорил (симуляц) ======================= */
// Тоон шалгалт (CVSS v3.1 суурь оноо): AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H → ISS = 0.9148, нөлөө 5.873, ашиглагдах 3.887 → 9.8;
// AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N → 6.1 (FIRST-ийн жишээ утгууд). Энд ямар ч бодит халдлагын код, команд байхгүй: зөвхөн ангилал ба оноо.
const CV = { AV: { N: 0.85, A: 0.62, L: 0.55, P: 0.2 }, AC: { L: 0.77, H: 0.44 }, PR: { U: { N: 0.85, L: 0.62, H: 0.27 }, C: { N: 0.85, L: 0.68, H: 0.5 } }, UI: { N: 0.85, R: 0.62 }, X: { H: 0.56, L: 0.22, N: 0 } }, CK = ["AV", "AC", "PR", "UI", "S", "C", "I", "A"];
const CW = {
  AV: ["Халдлагын вектор AV", { N: "сүлжээгээр, алсаас хүрнэ", A: "зөвхөн ижил дотоод сүлжээнээс", L: "төхөөрөмж дээр эрхтэй байж", P: "биечлэн хүрч" }], AC: ["Нарийн төвөгтэй байдал AC", { L: "нэмэлт нөхцөл шаардахгүй", H: "халдагчаас үл хамаарах нөхцөл шаардана" }],
  PR: ["Шаардлагатай эрх PR", { N: "нэвтрэх эрх шаардахгүй", L: "энгийн хэрэглэгчийн эрх хэрэгтэй", H: "админ эрх хэрэгтэй" }], UI: ["Хэрэглэгчийн оролцоо UI", { N: "хэрэглэгч оролцохгүй", R: "хэрэглэгч үйлдэл хийх ёстой" }], S: ["Хамрах хүрээ S", { U: "зөвхөн тухайн бүрэлдэхүүнд нөлөөлнө", C: "өөр бүрэлдэхүүнд давж нөлөөлнө" }],
  C: ["Нууцлал C", { H: "бүрэн алдагдана", L: "хэсэгчлэн алдагдана", N: "нөлөөгүй" }], I: ["Бүрэн бүтэн байдал I", { H: "бүрэн алдагдана", L: "хэсэгчлэн алдагдана", N: "нөлөөгүй" }], A: ["Хүртээмж A", { H: "бүрэн алдагдана", L: "хэсэгчлэн алдагдана", N: "нөлөөгүй" }] };
function cvss(v) {
  const [av, ac, pr, ui, s, c, i, a] = CK.map((k) => v[k]), iss = 1 - (1 - CV.X[c]) * (1 - CV.X[i]) * (1 - CV.X[a]), imp = s === "U" ? 6.42 * iss : 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15), ex = 8.22 * CV.AV[av] * CV.AC[ac] * CV.PR[s][pr] * CV.UI[ui];
  const up = (x) => { const n = Math.round(x * 100000); return n % 10000 === 0 ? n / 100000 : (Math.floor(n / 10000) + 1) / 10; }; return { score: imp <= 0 ? 0 : up(Math.min((s === "U" ? 1 : 1.08) * (imp + ex), 10)), imp: Math.max(0, imp), ex };
}
const rate = (s) => s >= 9 ? ["Ноцтой", "#b91c1c"] : s >= 7 ? ["Өндөр", "#ea580c"] : s >= 4 ? ["Дунд", "#ca8a04"] : s > 0 ? ["Бага", "#2563eb"] : ["Байхгүй", "#64748b"];
const vec = (s) => Object.fromEntries(CK.map((k, i) => [k, s[i]]));
// Зохиомол сургалтын сүлжээ 10.20.0.0/24; from → to — халдлагын графын ирмэг, h — засварлах цаг
const FD = [["F1", "net", "portal", "Вэб маягтын оролтын шалгалт дутуу", "NLNNUHLN", 5], ["F2", "net", "portal", "Вэб порталын хуучирсан бүрэлдэхүүн", "NLNNUHHH", 4], ["F3", "net", "hr", "Шуудангийн хавсралтын шүүлтгүй (фишинг)", "NLNRUHHH", 6], ["F4", "hr", "file", "Хуваалцсан хавтас бүх ажилтанд нээлттэй", "NLLNUHLN", 2], ["F5", "file", "db", "Сангийн нууц үг файлд ил хадгалагдсан", "NLLNUHHN", 3],
  ["F6", "portal", "db", "Вэб данс өгөгдлийн санд админ эрхтэй", "AHLNCHHL", 5], ["F7", "hr", "cam", "Камерын үйлдвэрийн нууц үг солигдоогүй", "ALNNULLN", 1], ["F8", "cam", "file", "Дотоод сүлжээ бүсчлэлгүй", "AHLNULLN", 8], ["F9", "net", "mail", "Шуудангийн хуучин TLS хувилбар", "NHNNULNN", 1]].map(([id, a, b, n, v, h]) => { const k = vec(v), q = cvss(k); return { id, a, b, n, k, h, ...q, p: Math.min(1, q.ex / 3.887) * 0.9 }; });
const HV = { portal: ["Вэб портал", 60], mail: ["Шуудан", 40], hr: ["Ажлын станц", 30], cam: ["Камер", 10], file: ["Файл сервер", 150], db: ["Үйлчлүүлэгчийн сан", 400] };
// Хост бүрийн эвдэгдэх магадлал: нээлттэй илрүүлэлтүүдийн бүх 2^n хослолыг яг тооцно (чиглэлт графын хүрэх магадлал)
function hostRisk(open) {
  const E = FD.filter((f) => open.includes(f.id)), P = Object.fromEntries(Object.keys(HV).map((h) => [h, 0]));
  for (let m = 0; m < 1 << E.length; m++) { let w = 1; E.forEach((e, i) => { w *= m >> i & 1 ? e.p : 1 - e.p; }); const seen = new Set(["net"]); let ch = true; while (ch) { ch = false; E.forEach((e, i) => { if (m >> i & 1 && seen.has(e.a) && !seen.has(e.b)) { seen.add(e.b); ch = true; } }); } seen.forEach((h) => { if (h !== "net") P[h] += w; }); }
  return { P, loss: Object.entries(P).reduce((s, [h, p]) => s + p * HV[h][1], 0) };
}
// Төсөвт (цаг) багтах хамгийн сайн засварлалт: бүх дэд олонлогийг шалгана
function bestFix(hrs) { let b = { loss: Infinity, set: [] }; for (let m = 0; m < 1 << FD.length; m++) { const s = FD.filter((_, i) => m >> i & 1); if (s.reduce((a, f) => a + f.h, 0) > hrs) continue; const l = hostRisk(FD.filter((f) => !s.includes(f)).map((f) => f.id)).loss; if (l < b.loss - 1e-9) b = { loss: l, set: s.map((f) => f.id) }; } return b; }
// Хамгийн магадлалтай зам net → db (үржвэр хамгийн их)
function worstPath(open) { const d = { net: 1 }, f = {}; for (let i = 0; i < 6; i++) FD.forEach((e) => { if (open.includes(e.id) && (d[e.a] || 0) * e.p > (d[e.b] || 0) + 1e-12) { d[e.b] = d[e.a] * e.p; f[e.b] = e; } }); const p = []; let u = "db"; while (f[u] && p.length < 8) { p.unshift(f[u]); u = f[u].a; } return { p, pr: d.db || 0 }; }
const PHS = [["Зөвшөөрөл ба хүрээ", "Бичгийн зөвшөөрөл, хүрээ (scope), дүрэм (RoE)"], ["Мэдээлэл цуглуулалт", "Хүрээнд байгаа хөрөнгийн жагсаалт"], ["Эмзэг байдлын сканнер", "Үйлчилгээ, хувилбар, тохиргооны дутагдал"], ["Үнэлгээ (CVSS)", "Илрүүлэлт бүрт CVSS v3.1 оноо өгөх"], ["Баталгаажуулалт", "Эвдрэл үүсгэхгүй шалгалтаар замыг нотлох"], ["Засварлалт", "Төсөвт багтаан эрсдэлийг бууруулах"], ["Дахин шалгалт, тайлан", "Үлдэгдэл эрсдэлийг тайлагнах"]];
M.hack = (X, K) => {
  const st = { ph: 0, ok: {}, fix: [], rep: 0 }, T = K.T; let R0 = hostRisk(FD.map((f) => f.id)), R = R0, bestC = null;
  const fl = K.put(K.plate(11.1, 6.5, "#334155"), 1.45, 0); void fl; K.put(K.plate(2.4, 3, "#3f3f46"), -5.75, 0, 0.6); floorText(K, "ЗӨВШӨӨРӨГДСӨН ХҮРЭЭ  10.20.0.0/24", 1.45, 2.95, 0.36, "#bbf7d0");
  const fenceM = K.own("#64748b", { e: "#64748b", ei: 0.4 }), fence = K.group(...[[1.45, -3.2, 11, 0.07], [1.45, 3.25, 11, 0.07], [-4.05, 0, 0.07, 6.4], [6.95, 0, 0.07, 6.4]].map(([x, z, w, d]) => { const m = K.mesh(K.boxGeo(), fenceM); m.scale.set(w, 0.3, d); m.position.set(x, 0.12, z); return m; })); K.root.add(fence);
  const G = K.graph({ v: 5, c: "#64748b" }), AT = { portal: [-2.4, 0.12, -1.5], mail: [-2.4, 0.12, 1.6], hr: [0.3, 0.12, 1.6], cam: [0.5, 0.12, -1.7], file: [3.2, 0.12, 1.5], db: [5.5, 0.12, -0.6] };
  const lap = K.laptop({ screen: true }); G.node("net", { at: [-5.75, 0.12, 0.5], model: lap, s: 1.15, label: "Сорилын баг", wide: true });
  const doc = K.put(K.doc({ bar: "#16a34a" }), -5.75, 0.12, -0.75), seal = K.mesh(K.geo("seal", () => new T.CylinderGeometry(0.14, 0.14, 0.04, 20).rotateX(Math.PI / 2)), K.lit("#16a34a", 0.6)); seal.position.set(0.2, 0.2, 0.03); doc.g.add(seal); X.tag(doc.g, "Зөвшөөрлийн гэрээ, сорилын дүрэм (Rules of Engagement)");
  const md = { portal: K.server({ bays: 2, w: 1.5, h: 0.55 }), mail: K.server({ bays: 3, w: 1.5, h: 0.55 }), hr: K.pc({ sc: "#38bdf8" }), cam: K.camera({ mast: 0.6 }), file: K.rack({ u: 4, h: 1.5, w: 1.1, d: 0.9 }), db: K.db({ r: 0.6, h: 1.15 }) };
  for (const h in AT) G.node(h, { at: AT[h], model: md[h], s: h === "hr" ? 0.65 : 1, label: "?", wide: h !== "portal" && h !== "db", tag: HV[h][0] });
  // Халдлагын графын ирмэгүүд (F бүр нэг нум) ба илрүүлэлтийн тэмдэг
  const arcs = FD.map((f, i) => G.link(f.a, f.b, { bend: 0.7 + (i % 3) * 0.35, r: 0.03, c: rate(f.score)[1] })), mk = FD.map((f, i) => { const same = FD.filter((g) => g.b === f.b), k = same.indexOf(f), p = AT[f.b], g = K.group(K.mesh(K.geo("mk", () => new T.OctahedronGeometry(0.2)), K.lit(rate(f.score)[1], 0.7))), t = K.text(f.id, { h: 0.24, size: 60, color: "#ffffff", bg: rate(f.score)[1] }); t.position.set(0, 0.34, 0); g.add(t); g.position.set(p[0] + (k - (same.length - 1) / 2) * 0.62, { portal: 1.5, mail: 1.5, hr: 1.95, cam: 1.95, file: 2.5, db: 2.15 }[f.b], p[2] + 0.2); K.root.add(g); X.tag(g, `${f.id}: ${f.n}`, () => { X.setParam("f", f.id); pickF(); }); void i; return g; });
  const shield = FD.map((f, i) => { const m = K.mesh(K.geo("shd", () => new T.TorusGeometry(0.28, 0.05, 8, 24)), K.lit(C.ok, 0.7)); m.visible = false; mk[i].add(m); return m; });
  const wv = K.waves({ at: [-5.75, 0.3, 0.5], c: "#38bdf8", max: 12, n: 4, period: 3, on: false }), beam = K.beam([-5.75, 1, 0.5], [0, 1, 0], { c: "#38bdf8", r: 0.04, op: 0.5 }); beam.show(false);
  const cur = () => FD.find((f) => f.id === X.p.f), mine = () => Object.fromEntries(CK.map((k) => [k, X.p[k]])), open = () => FD.filter((f) => !st.fix.includes(f.id)).map((f) => f.id), spent = () => FD.filter((f) => st.fix.includes(f.id)).reduce((s, f) => s + f.h, 0), nOk = () => Object.values(st.ok).filter((v) => v === 1).length;
  const D = duo(X, K, { title: "CVSS v3.1 тооцоолуур", draw(c, W, H) {
    const f = cur(), q = cvss(mine()), r = rate(q.score); tx(c, st.ph >= 2 ? `${f.id}: ${f.n}` : "CVSS v3.1 суурь оноо", 24, 34, { s: 30, w: 800, c: "#93c5fd", max: W - 48 });
    CK.forEach((k, i) => { const x = 24 + (i % 4) * 150, y = 72 + Math.floor(i / 4) * 92; rr(c, x, y, 138, 78, 10); c.fillStyle = "#1e293b"; c.fill(); tx(c, k, x + 14, y + 40, { s: 28, c: SUB }); tx(c, X.p[k], x + 124, y + 40, { s: 42, w: 800, a: "right", c: "#fde68a" }); });
    rr(c, 640, 72, W - 664, 170, 14); c.fillStyle = r[1]; c.fill(); tx(c, nf(q.score, 1), 640 + (W - 664) / 2, 138, { s: 84, w: 800, a: "center", c: "#ffffff" }); tx(c, r[0], 640 + (W - 664) / 2, 212, { s: 32, a: "center", c: "#ffffff" });
    tx(c, `Ашиглагдах байдал ${nf(q.ex, 2)} / 3.89`, 24, 286, { s: 27, c: INK }); meter(c, 470, 275, W - 494, 22, q.ex / 3.887, "#38bdf8", "#1e293b"); tx(c, `Нөлөө ${nf(q.imp, 2)} / 6.05`, 24, 334, { s: 27, c: INK }); meter(c, 470, 323, W - 494, 22, q.imp / 6.05, "#f87171", "#1e293b"); tx(c, `Зөв үнэлсэн: ${nOk()} / ${FD.length}`, 24, 382, { s: 27, c: "#86efac" }); } },
  { title: "Эрсдэл ба засварлалт", draw(c, W, H) {
    tx(c, `${st.ph + 1}. ${PHS[st.ph][0]}`, 24, 34, { s: 32, w: 800, c: "#93c5fd", max: 560 }); tx(c, `${spent()} / ${X.p.bud} цаг`, W - 24, 34, { s: 30, w: 800, a: "right", c: "#fde68a" }); for (let i = 0; i < 7; i++) { c.fillStyle = i <= st.ph ? C.ok : "#1e293b"; c.fillRect(24 + i * ((W - 48) / 7), 62, (W - 48) / 7 - 6, 10); }
    if (st.ph < 2) { wrap(c, PHS[st.ph][1] + ".", 24, 130, W - 48, 42, { s: 30, c: INK }); tx(c, "Зөвшөөрөлгүй сорил — хууль бус", 24, H - 40, { s: 30, w: 800, c: "#fca5a5" }); return; }
    Object.entries(HV).forEach(([h, [n, v]], i) => { const y = 106 + i * 40, p = R.P[h]; tx(c, n, 24, y, { s: 25, c: INK, max: 290 }); meter(c, 320, y - 10, 270, 20, p, ramp(1 - p, "sig"), "#1e293b"); tx(c, `${nf(p * 100, 0)} %`, 690, y, { s: 25, w: 800, a: "right", c: "#f8fafc" }); tx(c, `${nfi(p * v)} сая₮`, W - 24, y, { s: 25, a: "right", c: SUB }); });
    tx(c, `Хүлээгдэж буй хохирол: ${nfi(R.loss)} сая₮ (эхэнд ${nfi(R0.loss)})`, 24, H - 36, { s: 28, w: 800, c: R.loss < R0.loss * 0.35 ? "#86efac" : "#fca5a5", max: W - 48 }); } });

  function ui() {
    const f = cur(); K.ui(st.ph < 2 ? "" : `<b>${f.id}. ${esc(f.n)}</b><br>Байршил: ${f.b === "net" ? "" : HV[f.b][0]} · Засварлах цаг: ${f.h}<br><b>Шинжээчийн тэмдэглэл:</b> ${CK.map((k) => `${CW[k][0].replace(/ [A-Z]+$/, "").toLowerCase()} — ${CW[k][1][f.k[k]]}`).join("; ")}.<br>${f.id in st.ok ? (st.ok[f.id] ? `✔ Зөв үнэлсэн: <b>${nf(f.score, 1)}</b> (${rate(f.score)[0]})` : "✘ Дахин шалгана уу") : "Дээрх тайлбарыг CVSS хэмжүүр рүү хөрвүүлж «Оноо шалгах» дарна."}${st.fix.includes(f.id) ? "<br>🛡 Засварласан" : ""}`);
  }
  function pickF() { mk.forEach((g, i) => g.scale.setScalar(FD[i].id === X.p.f ? 1.35 : 1)); ui(); D.dirty(); }
  function paint() {
    R = hostRisk(open()); const c = st.ph > 0 ? C.ok : "#64748b"; fenceM.color.copy(X.col(c)); fenceM.emissive.copy(X.col(c)); seal.visible = st.ph > 0;
    for (const h in AT) { const n = G.nodes[h]; n.label.set(st.ph >= 1 ? (K.small && h === "db" ? "Сан" : HV[h][0]) : "?"); n.set({ halo: st.ph >= 4 && R.P[h] > 0.45 ? "err" : st.ph >= 4 && R.P[h] > 0.15 ? "warn" : st.ph >= 5 ? "ok" : null }); }
    FD.forEach((f, i) => { const fx = st.fix.includes(f.id); mk[i].visible = st.ph >= 2; arcs[i].g.visible = st.ph >= 3 && !fx; shield[i].visible = fx; }); if (st.ph >= 4 && st.ph < 6) { const w = worstPath(open()); arcs.forEach((l, i) => l.set({ r: w.p.includes(FD[i]) ? 0.075 : 0.03 })); } else arcs.forEach((l) => l.set({ r: 0.03 }));
    X.bars(Object.keys(AT).map((h) => [HV[h][0].split(" ")[0], st.ph >= 2 ? +(R.P[h] * HV[h][1]).toFixed(1) : 0, h === "db" ? "#dc2626" : "#2563eb"])); lap.scr.set([`${st.ph + 1}/7`, PHS[st.ph][0].split(" ")[0]]); X.act("next", { n: st.ph === 0 ? "Зөвшөөрөл баталгаажуулах" : st.ph < 6 ? "Дараах үе шат: " + PHS[st.ph + 1][0] : "Тайлан дахин гаргах", icon: st.ph === 0 ? "check" : "play" }); X.act("fix", { disabled: st.ph < 5, n: st.fix.includes(X.p.f) ? `${X.p.f} засварыг болих` : `${X.p.f}-г засварлах` }); X.act("score", { disabled: st.ph < 2 }); pickF();
  }
  const scan = () => { const hs = Object.keys(AT); let i = 0; const go = () => { if (i >= hs.length) { beam.show(false); return; } const p = AT[hs[i++]]; beam.show(true); beam.set([-5.4, 0.9, 0.5], [p[0], 0.7, p[2]]); K.tween(0.5, () => {}, go, "scan"); }; go(); };
  const walk = () => { const w = worstPath(open()); if (w.p.length) G.send(["net", ...w.p.map((e) => e.b)], { c: C.err, shape: "ball", size: 0.4, v: 3.2 }); return w; };
  function next() {
    if (st.ph === 0) { st.ph = 1; X.step(0); wv.set(true); K.tween(4, () => {}, () => wv.set(false), "wave"); X.result("✔ Зөвшөөрөл, хүрээ (10.20.0.0/24), хугацаа, холбоо барих хүн баталгаажлаа. Хүрээнээс гадуур системд хүрэхийг хориглоно. Хөрөнгийн жагсаалт гарч байна."); }
    else if (st.ph === 1) { st.ph = 2; X.step(1); scan(); X.result(`Сканнер 6 хостоос ${FD.length} илрүүлэлт гаргалаа. Илрүүлэлт бүрийг сонгож, тайлбарыг нь уншаад CVSS хэмжүүрийг тохируулна уу.`); }
    else if (st.ph === 2) { st.ph = 3; X.result("Халдлагын граф байгуулагдлаа: нум бүр нэг илрүүлэлтээр нээгдэх замыг үзүүлнэ. Баталгаажуулалт руу орохын тулд дор хаяж 3 илрүүлэлтийг зөв үнэлнэ."); }
    else if (st.ph === 3) { if (nOk() < 3) { X.note(`Эхлээд дор хаяж 3 илрүүлэлтийн CVSS оноог зөв тогтооно уу (одоо ${nOk()})`, true); return; } st.ph = 4; X.step(2); const w = walk(); X.step(3); X.result(`Баталгаажуулсан хамгийн магадлалтай зам: <b>${w.p.map((e) => e.id).join(" → ")}</b> (магадлал ${nf(w.pr * 100, 0)} %). Шалгалтыг зөвхөн унших эрхээр, өгөгдөл өөрчлөхгүй хийсэн.`); }
    else if (st.ph === 4) { st.ph = 5; X.result(`Засварлалтын төсөв ${X.p.bud} цаг. Ганц оноогоор бус, <b>халдлагын замыг таслах</b> илрүүлэлтийг эхэлж засна. Засварлах илрүүлэлтээ сонгоод «засварлах» дарна.`); }
    else { if (st.ph === 5 && !st.fix.length) { X.note("Дор хаяж нэг илрүүлэлтийг засварлана уу", true); return; } st.ph = 6; report(); }
    paint();
  }
  function report() {
    X.step(5); bestC = bestFix(X.p.bud); R = hostRisk(open()); const over = spent() > X.p.bud, red = 1 - R.loss / R0.loss, gap = R.loss - bestC.loss, ok = !over && gap <= R0.loss * 0.03; walk();
    X.row([st.fix.join(", ") || "—", spent(), Math.round(R0.loss), Math.round(R.loss), +(red * 100).toFixed(0), Math.round(bestC.loss)]);
    X.result(`${ok ? "✔ <b>Оновчтой засварлалт.</b>" : "✘ <b>Засварлалтыг сайжруулах боломжтой.</b>"} Хүлээгдэж буй хохирол ${nfi(R0.loss)} → <b>${nfi(R.loss)} сая₮</b> (−${nf(red * 100, 0)} %), ${spent()} / ${X.p.bud} цаг. ${over ? "Төсвөөс хэтэрсэн! " : ""}${X.p.bud} цагт боломжит хамгийн бага нь ${nfi(bestC.loss)} сая₮ (${bestC.set.join(", ")}). ${ok ? "Халдлагын гол замуудыг тасалсан." : "Хамгийн өндөр CVSS оноо үргэлж хамгийн их эрсдэл биш: үнэт хөрөнгө рүү хүргэх замын хүзүүг таслах нь үр дүнтэй."}`);
  }
  const sel = (k) => ({ k, n: CW[k][0], opts: Object.entries(CW[k][1]).map(([v, t]) => [v, `${v} — ${t}`]), v: { AV: "L", AC: "H", PR: "L", UI: "R", S: "U", C: "L", I: "N", A: "N" }[k] });
  return {
    title: "Ёс зүйт нэвтрэлтийн сорил: арга зүй, CVSS, засварлалт",
    goal: "Бичгийн зөвшөөрөлтэй, тусгаарлагдсан зохиомол сүлжээнд сорилын 7 үе шатыг дарааллаар нь дамжиж, илрүүлэлтийг <b>CVSS v3.1</b>-ээр үнэлж, хязгаарлагдмал цагт <b>үлдэгдэл эрсдэлийг хамгийн бага</b> болгох засварлалтыг сонгоно.",
    theory: "<p><b>CVSS v3.1 суурь оноо.</b> ISS = 1 − (1 − C)(1 − I)(1 − A). Хамрах хүрээ өөрчлөгдөөгүй үед Нөлөө = 6.42·ISS, өөрчлөгдсөн үед 7.52(ISS − 0.029) − 3.25(ISS − 0.02)<sup>15</sup>.</p><p>Ашиглагдах байдал = 8.22·AV·AC·PR·UI. Суурь оноо = ⌈min(Нөлөө + Ашиглагдах, 10)⌉ (аравтын нэг орон хүртэл дээш; S:C үед 1.08-аар үржүүлнэ).</p><p>Зэрэг: 0.1–3.9 бага, 4.0–6.9 дунд, 7.0–8.9 өндөр, 9.0–10 ноцтой.</p><p><b>Халдлагын граф.</b> Илрүүлэлт бүр a → b замыг p магадлалтай нээнэ (загварт p = 0.9·Ашиглагдах/3.887). Хостын эвдэгдэх магадлал P(h) нь бүх хослолыг нэгтгэсэн хүрэх магадлал. <b>Эрсдэл = Σ P(h)·V(h)</b>.</p><p>Дан оноогоор эрэмбэлэхээс илүү замын «хүзүүг» таслах нь ижил цагт эрсдэлийг илүү бууруулдаг.</p>",
    safety: LAW + "<p>Жинхэнэ сорилын өмнө: бичгийн зөвшөөрөл, хамрах хүрээ, хугацаа, яаралтай холбоо барих хүн, өгөгдөл хамгаалах нөхцөлийг гэрээнд тусгана. Энэ лабораторид халдлагын хэрэгсэл, команд ашиглахгүй.</p>",
    kit: ["Сорилын багийн зөөврийн компьютер", "Зөвшөөрлийн гэрээ (Rules of Engagement)", "6 зохиомол хост: портал, шуудан, станц, камер, файл, өгөгдлийн сан", "9 илрүүлэлт (F1–F9)", "CVSS v3.1 тооцоолуур"],
    steps: ["«Зөвшөөрөл баталгаажуулах» дарж хүрээг тогтооно.", "Мэдээлэл цуглуулалт, сканнерын үе шатыг гүйцэтгэнэ.", "Дор хаяж 3 илрүүлэлтийн CVSS хэмжүүрийг тайлбараас тодорхойлж «Оноо шалгах» дарна.", "Баталгаажуулалтаар өгөгдлийн сан руу хүрэх хамгийн магадлалтай замыг харна.", "Төсөвт багтах илрүүлэлтүүдийг сонгож засварлана.", "Дахин шалгаж, үлдэгдэл эрсдэлийг оновчтой шийдэлтэй харьцуулан тайлагнана."],
    params: [{ k: "f", n: "Илрүүлэлт", opts: FD.map((f) => [f.id, `${f.id} — ${f.n}`]), v: "F1" }, ...CK.map(sel), { k: "bud", n: "Засварлалтын төсөв", u: "цаг", min: 4, max: 24, step: 1, v: 10 }],
    actions: [{ k: "next", n: "Зөвшөөрөл баталгаажуулах", icon: "check", pri: true }, { k: "score", n: "Оноо шалгах", icon: "flask" }, { k: "fix", n: "F1-г засварлах", icon: "plus" }, { k: "again", n: "Сорилыг эхнээс", icon: "back" }, ...D.act],
    chart: { x: "Хост", y: "Эрсдэл P·V, сая₮", series: [] }, cols: ["Засварласан", "Цаг", "Эхний эрсдэл", "Үлдсэн", "Бууралт, %", "Оновчтой"], view: eye(K), reset() { paint(); },
    onParam(k) { if (k === "f" || k === "bud") paint(); else D.dirty(); },
    onAction(k) {
      if (k === "next") next();
      else if (k === "score") { const f = cur(), m = mine(), bad = CK.filter((q) => m[q] !== f.k[q]), s = cvss(m).score; st.ok[f.id] = bad.length ? 0 : 1; X.row([`${f.id}: миний оноо ${nf(s, 1)}`, "—", "—", "—", "—", `лавлах ${bad.length ? "?" : nf(f.score, 1)}`]); if (nOk() >= 3) X.step(2);
        X.result(bad.length ? `✘ ${f.id}: ${bad.length} хэмжүүр тайлбартай зөрж байна (${bad.map((q) => CW[q][0]).join(", ")}). Таны оноо ${nf(s, 1)}.` : `✔ ${f.id}: <b>${nf(f.score, 1)} (${rate(f.score)[0]})</b>. Вектор CVSS:3.1/${CK.map((q) => q + ":" + f.k[q]).join("/")}`); paint(); }
      else if (k === "fix") { const f = X.p.f; if (st.ph < 5) return; if (st.fix.includes(f)) st.fix = st.fix.filter((q) => q !== f); else if (spent() + cur().h > X.p.bud) { X.note(`Төсөв хүрэлцэхгүй: ${cur().h} цаг хэрэгтэй, ${X.p.bud - spent()} цаг үлдсэн`, true); return; } else st.fix.push(f); if (st.ph === 6) st.ph = 5; X.step(4); paint(); }
      else if (k === "again") { st.ph = 0; st.ok = {}; st.fix = []; G.clear(); X.result(null); paint(); }
      else if (k === "brd") D.swap();
    },
    tick(dt) { mk.forEach((g, i) => { if (g.visible) g.children[0].rotation.y += dt * (FD[i].id === X.p.f ? 2.5 : 0.8); }); },
    read: () => { const q = cvss(mine()); return [["Үе шат", `${st.ph + 1} / 7`], ["CVSS оноо", nf(q.score, 1)], ["Зэрэг", rate(q.score)[0]], ["Зөв үнэлсэн", `${nOk()} / ${FD.length}`], ["Санд хүрэх магадлал", nf(R.P.db * 100, 0), "%"], ["Хүлээгдэх хохирол", nfi(R.loss), "сая₮"]]; },
    snap: () => pack(st), load(s) { keep(st, s); paint(); },
  };
};

/* ======================= fw — галт ханын дүрэм ======================= */
// Тоон шалгалт: 10.0.10.0/24 маск = 255.255.255.0 → 10.0.10.21 багтана, 10.0.20.15 багтахгүй; /24 = 256 хаяг, /0 = 4 294 967 296.
// Зөв дараалал R2, R4, R7, R5, R1, R3, R6 (R8 унтраалттай), төлөвт шүүлт, анхдагч хориг → 12 / 12 тест, далдлагдсан дүрэм 0.
const ipn = (s) => s.split(".").reduce((a, b) => a * 256 + +b, 0), cidr = (s) => { const [a, m = "32"] = s === "any" ? ["0.0.0.0", "0"] : s.split("/"), n = 2 ** (32 - +m); return { lo: Math.floor(ipn(a) / n) * n, n }; };
const inNet = (ip, net) => { const c = cidr(net), v = ipn(ip); return v >= c.lo && v < c.lo + c.n; }, covers = (a, b) => { const p = cidr(a), q = cidr(b); return q.lo >= p.lo && q.lo + q.n <= p.lo + p.n; };
const RL = [["R1", "any", "10.0.30.10/32", 443, 1, "Нийтийн вэб (HTTPS)"], ["R2", "198.51.100.0/24", "any", "any", 0, "Хар жагсаалтын хаяг"], ["R3", "10.0.10.0/24", "any", "any", 1, "Ажилтнууд → бүгд"], ["R4", "10.0.10.5/32", "10.0.30.10/32", 22, 1, "Админ → вэб SSH"], ["R5", "10.0.10.0/24", "10.0.20.0/24", "any", 0, "Ажилтан → сервер хориг"], ["R6", "10.0.30.10/32", "10.0.20.15/32", 5432, 1, "Вэб → өгөгдлийн сан"], ["R7", "10.0.10.0/24", "10.0.30.10/32", 22, 0, "Ажилтан → SSH хориг"], ["R8", "any", "any", 22, 1, "«Түр» нээсэн SSH"]].map(([id, s, d, p, a, n]) => ({ id, s, d, p, a, n }));
// Хяналтын 12 урсгал: [эх, хүлээн авагч, порт, төлөв, хүлээгдэх, утга]; est — бид эхлүүлсэн холболтын хариу
const TP = [["203.0.113.25", "10.0.30.10", 443, "new", 1, "Үйлчлүүлэгч → вэб"], ["198.51.100.7", "10.0.30.10", 443, "new", 0, "Хар жагсаалт → вэб"], ["203.0.113.80", "10.0.30.10", 22, "new", 0, "Интернет → SSH"], ["10.0.10.5", "10.0.30.10", 22, "new", 1, "Админ → SSH"], ["10.0.10.21", "10.0.30.10", 22, "new", 0, "Ажилтан → SSH"], ["10.0.30.10", "10.0.20.15", 5432, "new", 1, "Вэб → сан"], ["203.0.113.25", "10.0.20.15", 5432, "new", 0, "Интернет → сан"], ["10.0.10.21", "203.0.113.53", 443, "new", 1, "Ажилтан → интернет"], ["203.0.113.53", "10.0.10.21", 51515, "est", 1, "Интернетийн хариу"], ["203.0.113.99", "10.0.10.21", 51600, "bad", 0, "Хуурамч «хариу»"], ["10.0.30.10", "10.0.10.21", 445, "new", 0, "Вэб → ажилтны PC"], ["10.0.10.21", "10.0.20.15", 5432, "new", 0, "Ажилтан → сан"]];
// Пакетыг дүрмээр шалгана: {a: 1|0, by: дүрэм | "state" | "def", n: шалгасан дүрмийн тоо}
function judgePkt(t, rules, o) { if (o.st && t[3] === "est") return { a: 1, by: "state", n: 0 }; let n = 0; for (const r of rules) { n++; if (inNet(t[0], r.s) && inNet(t[1], r.d) && (r.p === "any" || r.p === t[2])) return { a: r.a, by: r.id, n }; } return { a: o.def ? 1 : 0, by: "def", n }; }
// Далдлагдсан (өмнөх дүрэм бүрэн хамарсан) дүрмүүд: {id: {by, same}}
function shadows(rules) { const out = {}; rules.forEach((r, j) => { const c = rules.slice(0, j).find((q) => covers(q.s, r.s) && covers(q.d, r.d) && (q.p === "any" || q.p === r.p)); if (c) out[r.id] = { by: c.id, same: c.a === r.a }; }); return out; }
M.fw = (X, K) => {
  const T = K.T, st = { ord: RL.map((r) => r.id), off: [], tries: 0 }, NG = 9, GX = (i) => -4.1 + i * 0.98, gz = 0.75; let res = [], sh = {}, hits = {};
  K.put(K.plate(14.4, 6.6, "#334155")); K.put(K.plate(10.2, 2, "#1e293b"), -0.1, 0.05, gz); floorText(K, "ДҮРМИЙН ХЭЛХЭЭ: ЭХНИЙ ТААРАЛ ШИЙДНЭ", -0.1, 2.3, 0.36, "#cbd5e1", 0.16);
  const rail = K.rod(0.04, "#94a3b8", { m: 0.6 }); K.root.add(rail); K.seg(rail, [-6.4, 0.78, gz], [5.2, 0.78, gz]);
  // Дүрэм бүр нэг хаалга: ногоон — зөвшөөрөх, улаан — хориглох; сүүлийнх нь анхдагч бодлого
  const gate3 = (txt, c) => { const g = K.group(K.sculpt("gate|" + c, (s) => s.box(0.12, 1.5, 0.3, 0, 0, -0.62, c).box(0.12, 1.5, 0.3, 0, 0, 0.62, c).box(0.16, 0.26, 1.54, 0, 1.45, 0, c))), t = K.text(txt, { h: 0.34, size: 64, color: "#ffffff", bg: c }), w = K.mesh(K.geo("warn", () => new T.ConeGeometry(0.2, 0.36, 3)), K.lit("#f59e0b", 0.8)); t.position.set(0.02, 2.0, 0.1); w.position.set(0, 2.45, 0.1); w.visible = false; g.add(t, w); K.root.add(g); return { g, w, t }; };
  const gates = Object.fromEntries(RL.map((r) => { const q = gate3(r.id, r.a ? "#15803d" : "#b91c1c"); X.tag(q.g, `${r.id}: ${r.n} — ${r.a ? "зөвшөөрөх" : "хориглох"}`, () => { X.setParam("sel", r.id); paint(); }); return [r.id, q]; })), defG = [gate3("*", "#b91c1c"), gate3("*", "#15803d")]; defG.forEach((q) => { q.g.position.set(GX(8), 0.16, gz); X.tag(q.g, "Анхдагч бодлого (default policy)"); });
  const G = K.graph({ v: 6 }); G.node("net", { at: [-5.9, 0.12, -1.9], model: K.cloud(), s: 0.8, label: "Интернет", wide: true }); G.node("lan", { at: [-5.9, 0.12, 2.1], model: K.pc({ sc: "#38bdf8" }), s: 0.6, label: "LAN 10.0.10.0/24", wide: true });
  G.node("web", { at: [6, 0.12, -1.9], model: K.server({ bays: 2, w: 1.4 }), label: "Вэб (DMZ)", wide: true }); G.node("db", { at: [6.1, 0.12, 0.2], model: K.db({ r: 0.5, h: 0.95 }), label: "Сан", wide: true }); G.node("out", { at: [6.1, 0.12, 2.3], model: K.router({ c: "#2563eb" }), s: 0.75, label: "Бусад", wide: true });
  const fwm = K.put(K.firewall({ w: 2.2, h: 1.2 }), 0, 0.12, -2.1), stT = K.put(K.sculpt("stt", (s) => s.rbox(1.7, 0.7, 0.6, 0.05, 0, 0, 0, "#4338ca").box(1.5, 0.1, 0.62, 0, 0.16, 0, "#a5b4fc").box(1.5, 0.1, 0.62, 0, 0.42, 0, "#a5b4fc")), -2.8, 0.12, -2.1); X.tag(stT, "Төлөвийн хүснэгт (connection table)"); X.tag(fwm.g, "Галт хана"); const stL = K.label("Төлөвийн хүснэгт", [-2.8, 1.05, -2.1], { wide: true });
  const bin = K.put(K.sculpt("bin", (s) => s.box(1.9, 0.1, 0.9, 0, 0, 0, "#450a0a").box(1.9, 0.5, 0.07, 0, 0, 0.42, "#991b1b").box(1.9, 0.5, 0.07, 0, 0, -0.42, "#991b1b").box(0.07, 0.5, 0.9, -0.92, 0, 0, "#991b1b").box(0.07, 0.5, 0.9, 0.92, 0, 0, "#991b1b")), 3, 0.12, -2.1); X.tag(bin, "Хаясан пакет (drop)"); const bL = K.label("Хаясан: 0", [3, 0.95, -2.1]), binI = K.inst(K.boxGeo(), 12);
  const pk = K.group(K.mesh(K.geo("pk", () => new T.BoxGeometry(0.42, 0.34, 0.34)), K.own("#38bdf8", { e: "#38bdf8", ei: 0.35 }))), pl = K.label("", pk, { show: false }); pk.visible = false; K.root.add(pk);
  const act3 = () => st.ord.filter((id) => !st.off.includes(id)).map((id) => RL.find((r) => r.id === id)), opt = () => ({ st: !!X.p.state, def: X.p.def === "allow" });
  const srcP = (t) => t[0].startsWith("10.0.10") ? [-5.5, 0.8, 2] : t[0].startsWith("10.0.30") ? [-5.2, 0.8, gz] : [-5.5, 0.9, -1.6], dstP = (t) => t[1] === "10.0.30.10" ? [6, 0.7, -1.9] : t[1].startsWith("10.0.20") ? [6.1, 0.8, 0.2] : [6.1, 0.6, 2.3];
  const pass = () => TP.reduce((s, t, i) => s + (res[i] && i < P.i && res[i].a === t[4] ? 1 : 0), 0), avg = () => res.reduce((s, r) => s + r.n, 0) / TP.length;
  const D = duo(X, K, { title: "Дүрмийн хүснэгт (дээрээс доош)", draw(c, W) {
    const L = st.ord.map((id) => RL.find((r) => r.id === id)), sp = (s) => s.replace("10.0.", "…").replace("/32", ""); tx(c, "Дүрмийн хүснэгт", 24, 28, { s: 30, w: 800, c: "#93c5fd" }); tx(c, `таарсан тоо`, W - 24, 28, { s: 24, c: SUB, a: "right" });
    table(c, 14, 50, W - 28, 35, ["№", "Эх", "Хүлээн авагч", "Порт", "Үйлдэл", "Таарал"], [...L.map((r) => { const o = st.off.includes(r.id); return [r.id, sp(r.s), sp(r.d), r.p, o ? "унтраалттай" : r.a ? "зөвшөөрөх" : "хориглох", o ? "—" : sh[r.id] ? "далдлагдсан" : String(hits[r.id] || 0)]; }), ["*", "any", "any", "any", X.p.def === "allow" ? "зөвшөөрөх" : "хориглох", String(hits.def || 0)]], { s: 23, dark: true, cw: [0.5, 1.5, 1.35, 0.7, 1.2, 1.2], hl: (r, k) => { const q = L[r]; if (q && q.id === X.p.sel && k === 0) return "#1d4ed8"; if (q && st.off.includes(q.id)) return "#1e293b"; if (k === 5 && q && sh[q.id]) return "#b45309"; if (k === 4) return (q ? q.a : X.p.def === "allow") ? "#14532d" : "#7f1d1d"; return null; } }); } },
  { title: "Хяналтын 12 урсгал", draw(c, W, H) {
    tx(c, "Хяналтын урсгал", 24, 30, { s: 30, w: 800, c: "#93c5fd" }); tx(c, `${pass()} / ${P.i || TP.length}`, W - 24, 30, { s: 34, w: 800, a: "right", c: pass() === TP.length ? "#86efac" : "#fde68a" });
    TP.forEach((t, i) => { const x = 16 + Math.floor(i / 6) * (W / 2 - 6), y = 76 + (i % 6) * 55, r = res[i], on = i < P.i; rr(c, x, y - 22, W / 2 - 26, 46, 8); c.fillStyle = !on ? "#172033" : r.a === t[4] ? "#14532d" : "#7f1d1d"; c.fill(); if (i === P.i) { c.strokeStyle = "#fbbf24"; c.lineWidth = 3; c.stroke(); } tx(c, t[5], x + 12, y, { s: 25, c: INK, max: 228 }); tx(c, on ? `${r.a ? "нэвт." : "хаасан"} ${r.by === "state" ? "төлөв" : r.by === "def" ? "*" : r.by}` : t[4] ? "→ зөвшөөрөх" : "→ хориглох", x + W / 2 - 38, y, { s: 23, a: "right", c: on ? "#ffffff" : SUB, max: 148 }); }); tx(c, `Дундаж шалгалт: ${nf(avg(), 1)} дүрэм/пакет`, 24, H - 18, { s: 24, c: SUB }); } });
  let fly = null;
  const P = K.player({ n: () => TP.length, rate: () => 1 / Math.max(0.5, 2.6 / X.p.spd), step(i) { anim(i); D.dirty(); tally(); }, seek() { pk.visible = false; pl.show(false); K.stop(fly); D.dirty(); tally(); }, end() { finish(); }, state(p) { X.act("run", { n: p.on ? "Түр зогсоох" : "12 урсгалаар шалгах", icon: p.on ? "pause" : "play" }); } });
  function tally() { hits = {}; let d = 0; for (let i = 0; i < P.i; i++) { const r = res[i]; hits[r.by] = (hits[r.by] || 0) + 1; if (!r.a) { binI.set(d, 2.3 + (d % 6) * 0.28, 0.24 + Math.floor(d / 6) * 0.24, -2.1, 0.22); binI.color(d, TP[i][4] ? "#f59e0b" : "#ef4444"); d++; } } for (let i = d; i < 12; i++) binI.hide(i); bL.set(`Хаясан: ${d}`); X.bars([...RL.map((r) => [r.id, hits[r.id] || 0, r.a ? "#16a34a" : "#dc2626"]), ["*", hits.def || 0, "#64748b"], ["төлөв", hits.state || 0, "#4f46e5"]]); }
  // Пакетын зам: эх → хаалгууд → таарсан хаалга дээр салаална
  function anim(i) {
    const t = TP[i], r = res[i], s = srcP(t), R = act3(), idx = r.by === "state" ? -1 : r.by === "def" ? 8 : st.ord.indexOf(r.by), pts = [s]; void R;
    if (idx === -1) pts.push([-2.8, 0.75, -1.5], [-2.8, 1.5, -1.5], [0, 1.9, -1.2], dstP(t)); else { pts.push([-4.75, 0.8, gz], [GX(idx), 0.8, gz]); if (r.a) pts.push([GX(idx) + 0.1, 2.9, gz], [5, 2.6, gz], dstP(t)); else pts.push([GX(idx), 1.9, gz - 0.7], [2.9, 1.5, -1.9], [2.9, 0.4, -2.1]); }
    const V = pts.map((p) => new T.Vector3(...p)), L = [0]; for (let k = 1; k < V.length; k++) L.push(L[k - 1] + V[k].distanceTo(V[k - 1])); const tot = L[L.length - 1], mat = pk.children[0].material, hexS = r.a === t[4] ? (r.a ? "#22c55e" : "#ef4444") : "#f59e0b";
    mat.color.copy(X.col("#38bdf8")); mat.emissive.copy(X.col("#38bdf8")); pk.visible = true; pl.show(true).hot(false).set(K.small ? `порт ${t[2]}` : `${t[0]} → :${t[2]}`); let hit = false;
    fly = K.tween(Math.max(0.45, 2.4 / X.p.spd), (u) => { const d = u * tot; let k = 1; while (k < L.length - 1 && L[k] < d) k++; pk.position.lerpVectors(V[k - 1], V[k], clamp((d - L[k - 1]) / ((L[k] - L[k - 1]) || 1), 0, 1)); if (!hit && k >= (idx === -1 ? 2 : 3)) { hit = true; mat.color.copy(X.col(hexS)); mat.emissive.copy(X.col(hexS)); pl.set(`${r.by === "state" ? "Төлөвийн хүснэгт" : r.by === "def" ? "Анхдагч" : r.by}: ${r.a ? "зөвшөөрөв" : "хаяв"}${r.a === t[4] ? "" : " — БУРУУ"}`).hot(r.a !== t[4]); } }, () => { pk.visible = P.on; if (!P.on) pl.show(false); }, "pk");
  }
  function finish() {
    const n = pass(), bad = TP.map((t, i) => [t, res[i], i]).filter(([t, r]) => r.a !== t[4]), s = Object.entries(sh), ok = n === TP.length && !s.length && X.p.def === "deny"; st.tries++; X.step(0); if (X.p.state) X.step(3); if (ok) X.step(4);
    X.row([act3().map((r) => r.id.slice(1)).join(">"), X.p.state ? "тийм" : "үгүй", X.p.def === "allow" ? "зөвшөөрөх" : "хориг", `${n}/12`, s.length, +avg().toFixed(1)]);
    X.result(`${ok ? "✔ <b>Бодлого бүрэн биеллээ.</b>" : `✘ <b>${n} / 12 урсгал зөв.</b>`} ${bad.slice(0, 4).map(([t, r]) => `${t[5]}: ${r.by === "def" ? "анхдагч бодлогоор" : r.by === "state" ? "төлөвөөр" : r.by + "-аар"} ${r.a ? "нэвтэрчихлээ" : "хаагдчихлаа"}`).join("; ")}${bad.length ? ". " : ""}${s.length ? `Далдлагдсан: ${s.map(([a, b]) => `${a} (${b.by} бүрэн хамарсан${b.same ? ", илүүдэл" : ""})`).join(", ")}. ` : ""}${ok ? `Пакет дунджаар ${nf(avg(), 1)} дүрмээр шалгагдана: олон таардаг дүрмийг дээр байрлуулбал хурд нэмэгдэнэ.` : bad.some(([t]) => t[3] === "est") ? "Хариу пакетыг таних төлөвт шүүлт асаалттай эсэхийг шалга." : "Тусгай (нарийн) дүрмийг ерөнхий дүрмээс дээр байрлуулна."}`);
  }
  function paint(move) {
    const R = act3(); sh = shadows(R); res = TP.map((t) => judgePkt(t, R, opt())); st.ord.forEach((id, i) => { const q = gates[id], to = [GX(i), 0.16, gz], on = !st.off.includes(id); if (move) K.move(q.g, to, 0.45, { arc: 0.5 }); else q.g.position.set(...to); q.g.scale.set(1, on ? 1 : 0.45, on ? 1 : 0.7); q.w.visible = !!sh[id]; q.t.scale.setScalar(id === X.p.sel ? 1.35 : 1); });
    defG[0].g.visible = X.p.def !== "allow"; defG[1].g.visible = X.p.def === "allow"; stT.visible = !!X.p.state; stL.show(!!X.p.state); X.act("tog", { n: st.off.includes(X.p.sel) ? `${X.p.sel}-г асаах` : `${X.p.sel}-г унтраах` }); const i = st.ord.indexOf(X.p.sel); X.act("up", { disabled: i <= 0 }); X.act("dn", { disabled: i >= 7 }); D.dirty();
  }
  const edit = () => { P.pause(); paint(true); P.seek(0); X.result(null); };
  return {
    title: "Галт ханын дүрэм: дараалал, төлөв, анхдагч хориг",
    goal: "Алдаатай бичигдсэн 8 дүрмийг <b>дахин эрэмбэлж, илүүдлийг унтрааж</b>, 12 хяналтын урсгал бүгд бодлогын дагуу шийдэгдэж, <b>далдлагдсан дүрэмгүй</b>, анхдагч нь хориг (default deny) байх тохиргоог олох.",
    theory: "<p><b>Эхний таарал</b> (first match): пакетыг дүрмүүдтэй дээрээс доош тулгаж, эхэнд таарсан дүрмийн үйлдлийг гүйцэтгэнэ. Аль нь ч таарахгүй бол <b>анхдагч бодлого</b>.</p><p><b>CIDR:</b> a.b.c.d/m-д багтах нөхцөл ⌊IP / 2<sup>32−m</sup>⌋ = ⌊сүлжээ / 2<sup>32−m</sup>⌋; хаягийн тоо 2<sup>32−m</sup>. /24 → 256, /32 → 1.</p><p><b>Далдлалт</b> (shadowing): Rᵢ ⊇ Rⱼ, i &lt; j бол Rⱼ хэзээ ч ажиллахгүй. Үйлдэл нь өөр бол алдаа, ижил бол илүүдэл. Иймээс нарийн дүрмийг ерөнхийгөөс дээр тавина.</p><p><b>Төлөвт шүүлт</b> (stateful): дотроос эхэлсэн холболтыг хүснэгтэд бүртгэж, зөвхөн түүний хариуг нэвтрүүлнэ. Төлөвгүй шүүлтэд хариунд зориулж өргөн дүрэм нээх шаардлагатай болж, хуурамч хариу ч нэвтэрнэ.</p><p>Дундаж шалгалтын тоо E = Σ nᵢ / N бага байх тусам галт хана хурдан.</p>",
    safety: LAW, kit: ["8 дүрмийн хаалга + анхдагч бодлого", "Төлөвийн хүснэгт", "Интернет, LAN, DMZ вэб, өгөгдлийн сан", "12 хяналтын урсгал (RFC 5737, RFC 1918 хаяг)", "Хаясан пакетын сав"],
    steps: ["«12 урсгалаар шалгах» дарж анхны тохиргооны алдааг олно.", "Шар гурвалжинтай (далдлагдсан) дүрмийг сонгож «Дээш» зөөнө.", "«Түр» нээсэн, хэрэггүй дүрмийг унтраана.", "Төлөвт шүүлтийг асааж, хариу ба хуурамч хариуны ялгааг шалгана.", "12 / 12, далдлалт 0, анхдагч хориг болтол давтана."],
    params: [{ k: "sel", n: "Засах дүрэм", opts: RL.map((r) => [r.id, `${r.id} — ${r.n}`]), v: "R2" }, { k: "state", n: "Төлөвт шүүлт (stateful)", bool: true, v: false }, { k: "def", n: "Анхдагч бодлого", opts: [["allow", "Зөвшөөрөх (default allow)"], ["deny", "Хориглох (default deny)"]], v: "allow" }, { k: "spd", n: "Хурд", u: "×", min: 1, max: 6, step: 1, v: 2 }],
    actions: [{ k: "run", n: "12 урсгалаар шалгах", icon: "play", pri: true }, { k: "up", n: "Дээш", icon: "plus" }, { k: "dn", n: "Доош", icon: "minus" }, { k: "tog", n: "Унтраах", icon: "x" }, { k: "step", n: "Нэг пакет", icon: "search" }, { k: "orig", n: "Анхны дүрэм", icon: "reset" }, ...D.act],
    chart: { x: "Дүрэм", y: "Таарсан пакет", series: [] }, cols: ["Дараалал", "Төлөвт", "Анхдагч", "Зөв", "Далдлалт", "Дунд. шалгалт"], view: eye(K), reset() { paint(); tally(); },
    onParam(k) { if (k === "sel") paint(); else if (k !== "spd") { paint(); P.pause(); P.seek(0); } },
    onAction(k) {
      const i = st.ord.indexOf(X.p.sel), sw = (j) => { const a = st.ord[i]; st.ord[i] = st.ord[j]; st.ord[j] = a; X.step(1); edit(); };
      if (k === "run") P.toggle(); else if (k === "step") { P.pause(); if (P.done) P.seek(0); P.next(); } else if (k === "up" && i > 0) sw(i - 1); else if (k === "dn" && i < 7) sw(i + 1);
      else if (k === "tog") { st.off = st.off.includes(X.p.sel) ? st.off.filter((q) => q !== X.p.sel) : [...st.off, X.p.sel]; if (st.off.includes("R8")) X.step(2); edit(); } else if (k === "orig") { st.ord = RL.map((r) => r.id); st.off = []; edit(); } else if (k === "brd") D.swap();
    },
    tick() {}, read: () => [["Шалгасан", `${P.i} / 12`], ["Бодлогод нийцсэн", `${pass()} / ${P.i}`], ["Далдлагдсан дүрэм", String(Object.keys(sh).length)], ["Идэвхтэй дүрэм", `${8 - st.off.length} / 8`], ["Дундаж шалгалт", nf(avg(), 1), "дүрэм"]],
    snap: () => pack({ ...st, run: P.snap() }), load(s) { keep(st, s); st.ord = RL.map((r) => r.id).sort((a, b) => st.ord.indexOf(a) - st.ord.indexOf(b)); K.settle(); paint(); P.load(s?.run); tally(); },
  };
};

/* ======================= malw — хортой програмын шинжилгээ (симуляц) ======================= */
// Тоон шалгалт: Шенноны энтропи H = −Σ p·log₂p: 256 утга жигд → 8.00 бит/байт, 2 утга тэнцүү → 1.00. Тархалт (логистик) N = 100, I₀ = 1, β = 0.6 /цаг, t = 6 цаг →
// I = 100 / (1 + 99·e^(−3.6)) = 27.0 хост. Дээж, зан төлөв бүгд зохиомол статистик шинж: ажиллах код, бодит хортой програм байхгүй.
const entropy = (b) => { const n = new Array(256).fill(0); for (const v of b) n[v]++; return n.reduce((s, k) => k ? s - k / b.length * Math.log2(k / b.length) : s, 0); };
const SECT = [["толгой", (r) => r() < 0.72 ? 0 : r.int(1, 90)], ["код", (r) => r() < 0.12 ? 0 : Math.floor(256 * r() ** 1.7)], ["өгөгдөл", (r) => r() < 0.55 ? 0 : r.int(0, 255)], ["текст", (r) => r() < 0.17 ? 32 : 97 + Math.floor(26 * r() ** 1.4)], ["савласан", (r) => r.int(0, 255)]];
// Шинж: [түлхүүр, нэр, хортойд илрэх магадлал, хэвийнд илрэх магадлал, загвар дээжид илрэх минут (null — статик)]
const FT = [["pack", "Савласан хэсэг (H > 7.2)", 0.75, 0.12, null], ["sign", "Гарын үсэггүй файл", 0.85, 0.35, null], ["auto", "Автомат ачаалалд бүртгэгдэх", 0.7, 0.1, 1.5], ["inj", "Өөр процесст нөлөөлөх", 0.5, 0.04, 2.5], ["beac", "Тогтмол үетэй холболт (beacon)", 0.65, 0.04, 6], ["avof", "Хамгаалалтыг унтраах оролдлого", 0.35, 0.01, 9], ["mass", "Олон файлыг хурдан өөрчлөх", 0.55, 0.02, 11], ["bkup", "Нөөц хувилбар устгах оролдлого", 0.45, 0.005, 12]].map(([k, n, m, b, t]) => ({ k, n, m, b, t }));
const logis = (t, N, b) => N / (1 + (N - 1) * Math.exp(-b * t));
// n шинжээс ≥ k илрэх магадлал (Пуассон–бином тархалт)
const atLeast = (ps, k) => { let d = [1]; for (const p of ps) { const q = Array(d.length + 1).fill(0); d.forEach((v, i) => { q[i] += v * (1 - p); q[i + 1] += v * p; }); d = q; } return d.slice(k).reduce((a, b) => a + b, 0); };
// Цуглуулга: n хортой + n хэвийн файл; хортойн 6 % нь «нууц» хувилбар (шинж бүрийн магадлал талаар бага)
function corpus(seed, n) { const r = rng(seed); return Array.from({ length: 2 * n }, (_, i) => { const bad = i < n, q = bad && r() < 0.06 ? 0.5 : 1; return { bad, f: FT.map((f) => r() < (bad ? f.m * q : f.b)) }; }); }
const score2 = (C2, use, k) => { const c = [0, 0, 0, 0]; C2.forEach((s) => { const h = use.reduce((a, i) => a + (s.f[i] ? 1 : 0), 0) >= k && use.length > 0; c[s.bad ? (h ? 0 : 2) : h ? 1 : 3]++; }); return c; };
M.malw = (X, K) => {
  const T = K.T, st = { seed: seed0(), stage: 0, t: 0, run: 0, obs: 0, spread: 0, ts: 0, seen: [], n: 0 }, N = 100;
  let ent = [], beats = [], lib = [], val = [], show = null, res = null;
  K.put(K.plate(14.4, 6.6, "#334155"));
  // зүүн: статик сканнер ба хэсгийн энтропийн баганууд
  K.put(K.plate(4.1, 2.9, "#1e3a5f"), -4.9, 0.05, 1.55); const smp = K.put(K.group(K.sculpt("smp", (s) => { s.rbox(0.8, 0.8, 0.8, 0.06, 0, 0, 0, "#7c2d12").box(0.82, 0.14, 0.82, 0, 0.33, 0, "#fbbf24"); for (let i = 0; i < 3; i++) s.box(0.16, 0.16, 0.02, -0.24 + i * 0.24, 0.55, 0.4, "#fde68a"); })), -6.1, 0.12, -1.3); X.tag(smp, "Дээж-07 (зохиомол, ажиллах боломжгүй)");
  const sc = K.put(K.sculpt("scan", (s) => s.box(0.12, 1.7, 0.2, -0.75, 0, 0, "#64748b").box(0.12, 1.7, 0.2, 0.75, 0, 0, "#64748b").box(1.62, 0.16, 0.26, 0, 1.62, 0, "#0ea5e9")), -6.1, 0.12, -1.3), ray = K.mesh(K.boxGeo(), K.own("#38bdf8", { op: 0.35, e: "#38bdf8", ei: 1 })); ray.scale.set(1.4, 0.03, 1); ray.position.set(-6.1, 0.4, -1.3); K.root.add(ray); X.tag(sc, "Статик шинжилгээний сканнер");
  const eb = SECT.map((s, i) => { const m = K.mesh(K.boxGeo(), K.own("#38bdf8")); m.position.set(-6.5 + i * 0.8, 0.18, 1.9); m.scale.set(0.5, 0.05, 0.5); K.root.add(m); X.tag(m, `«${s[0]}» хэсгийн энтропи`); return m; }), lim = K.mesh(K.boxGeo(), K.own("#f59e0b", { op: 0.4 })); lim.scale.set(4, 0.02, 0.7); lim.position.set(-4.9, 0.18 + 7.2 * 0.2, 1.9); K.root.add(lim); floorText(K, "ХЭСГИЙН ЭНТРОПИ", -4.9, 2.78, 0.3, "#bfdbfe", 0.2); const le = K.label("", [-3.3, 2.1, 1.9]);
  // төв: тусгаарлагдсан хайрцаг (sandbox) — виртуал машин, процессын мод, хуурамч сүлжээ
  const box3 = K.put(K.group(K.sculpt("sbxb", (s) => s.box(4.4, 0.1, 4.4, 0, 0, 0, "#0f172a").box(0.08, 2.5, 0.08, -2.16, 0, -2.16, "#22d3ee").box(0.08, 2.5, 0.08, 2.16, 0, -2.16, "#22d3ee").box(0.08, 2.5, 0.08, -2.16, 0, 2.16, "#22d3ee").box(0.08, 2.5, 0.08, 2.16, 0, 2.16, "#22d3ee").box(4.4, 0.06, 0.06, 0, 2.5, -2.16, "#22d3ee").box(4.4, 0.06, 0.06, 0, 2.5, 2.16, "#22d3ee").box(0.06, 0.06, 4.4, -2.16, 2.5, 0, "#22d3ee").box(0.06, 0.06, 4.4, 2.16, 2.5, 0, "#22d3ee"))), -0.35, 0.1, 0.3), gl = K.mesh(K.boxGeo(), K.own("#67e8f9", { op: 0.1 })); gl.scale.set(4.3, 2.5, 4.3); box3.add(gl); X.tag(box3, "Тусгаарлагдсан орчин (sandbox): гадаад сүлжээгүй"); K.label("Sandbox", [-0.35, 2.95, 0.3]);
  const G = K.graph({ v: 3, c: "#64748b" }), vm = K.monitor({ screen: true, w: 1.3, h: 0.8 }); G.node("vm", { at: [-1.5, 0.2, -0.9], model: vm, tag: "Виртуал машин (VM)" }); const NP = { auto: [0.1, 0.2, -1.1], inj: [1.1, 0.2, -0.6], beac: [1.2, 0.2, 0.7], avof: [0.3, 0.2, 0.5], mass: [-0.9, 0.2, 1.5], bkup: [0.35, 0.2, 1.6] };
  FT.forEach((f) => { if (f.t != null) { G.node(f.k, { at: NP[f.k], r: 0.2, c: "#f97316", tag: f.n }); G.link("vm", f.k, { r: 0.025 }); } }); G.node("sink", { at: [1.25, 1.75, -1.5], r: 0.16, c: "#22d3ee", tag: "Хуурамч интернет (sinkhole)" }); G.link("beac", "sink", { r: 0.02, c: "#22d3ee" });
  // баруун: 100 файлын цуглуулга / 100 хостын сүлжээ
  K.put(K.plate(4.5, 4.5, "#1f2937"), 4.75, 0.05, 0.4); const cell = K.inst(K.boxGeo(), N), CP = (i) => [4.75 + (i % 10 - 4.5) * 0.42, 0.18, 0.4 + (Math.floor(i / 10) - 4.5) * 0.42], gridT = floorText(K, "ШАЛГАХ ЦУГЛУУЛГА", 4.75, 2.9, 0.36, "#e2e8f0", 0.14), lg = K.label("", [4.75, 1.5, -1.9]);
  const use = () => FT.map((f, i) => [f, i]).filter(([f]) => X.p[f.k] && (f.t == null ? st.stage >= 1 : st.seen.includes(f.k))).map((q) => q[1]), kk = () => Math.min(Math.round(X.p.k), Math.max(1, use().length));
  const rates = (c) => ({ tpr: c[0] / (c[0] + c[2] || 1), fpr: c[1] / (c[1] + c[3] || 1) });
  // Beacon: нууц үетэй холболтын завсрууд → вариацын коэффициент CV = σ/μ
  const cv = () => { const d = beats.slice(1).map((t, i) => t - beats[i]).filter((_, i) => beats[i + 1] <= st.t * 60); if (d.length < 3) return null; const m = d.reduce((a, b) => a + b, 0) / d.length; return { m, cv: Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / d.length) / m, n: d.length }; };
  const B = duo(X, K, { title: "Шинжилгээний тэмдэглэл", draw(c, W, H) {
    if (st.stage < 1) { tx(c, "Дээж-07 · шинжилгээ эхлээгүй", 24, 34, { s: 32, w: 800, c: "#93c5fd" }); wrap(c, "Эхлээд статик (ажиллуулахгүй), дараа нь тусгаарлагдсан орчинд динамик шинжилгээ хийнэ.", 24, 110, W - 48, 44, { s: 30, c: INK }); return; }
    tx(c, "Илэрсэн шинж (IoC / TTP)", 24, 32, { s: 32, w: 800, c: "#93c5fd" }); tx(c, `${nf(st.t, 1)} мин`, W - 24, 32, { s: 30, m: true, a: "right", c: "#fde68a" });
    FT.forEach((f, i) => { const y = 78 + i * 38, on = f.t == null || st.seen.includes(f.k); c.fillStyle = on ? C.err : "#334155"; c.beginPath(); c.arc(36, y, 10, 0, 7); c.fill(); tx(c, f.n, 60, y, { s: 26, c: on ? INK : "#64748b", max: 560 }); tx(c, f.t == null ? "статик" : on ? `${nf(f.t, 1)} мин` : "ажиглагдаагүй", W - 24, y, { s: 24, a: "right", c: on ? "#fca5a5" : "#64748b" }); });
    const q = cv(); tx(c, q ? `Холболтын завсар ${nf(q.m, 1)} с, CV = ${nf(q.cv, 3)} → ${q.cv < 0.1 ? "машины тогтмол үе" : "жигд бус"}` : "Холболтын завсар: өгөгдөл хүрэлцэхгүй", 24, H - 20, { s: 25, c: "#bae6fd", max: W - 48 }); } },
  { title: "Илрүүлэх дүрэм ба тархалт", draw(c, W, H) {
    if (st.spread) { const q = spreadAt(st.ts), ts = Array.from({ length: 49 }, (_, i) => i * 24 / 48); tx(c, "Дэлгэрэлт ба тусгаарлалт", 24, 32, { s: 32, w: 800, c: "#93c5fd" }); tx(c, `${nfi(q.i)} хост`, W - 24, 32, { s: 30, w: 800, a: "right", c: "#fca5a5" }); plot(c, 8, 56, W - 16, H - 62, [{ pts: ts.filter((t) => t <= st.ts).map((t) => [t, spreadAt(t).i]), c: "#f87171", fill: true, n: "Халдвар" }, { pts: ts.map((t) => [t, logis(t, N, X.p.beta)]), c: "#64748b", dash: [8, 8], n: "Тусгаарлалтгүй" }], { dark: true, legend: false, xr: [0, 24], yr: [0, 100], xl: "Цаг", s: 25, lines: [{ x: Math.min(24, q.td), c: "#fbbf24" }, { x: Math.min(24, q.te), c: "#22c55e", n: "салгав" }] }); tx(c, `илрэв ${nf(q.td, 1)} ц, салгав ${nf(q.te, 1)} ц`, W - 30, H - 92, { s: 25, a: "right", c: "#fde68a" }); tx(c, "- - тусгаарлалтгүй", W - 30, 130, { s: 25, a: "right", c: SUB }); return; }
    const u = use(), k = kk(), a = atLeast(u.map((i) => FT[i].m), k), b = atLeast(u.map((i) => FT[i].b), k); tx(c, `Дүрэм: ${u.length} шинжээс ≥ ${u.length ? k : "—"}`, 24, 32, { s: 32, w: 800, c: "#93c5fd" });
    table(c, 16, 62, W - 32, 50, ["", "TP", "FP", "FN", "TN"], [["Сургах 2×500", ...(res ? res.a : ["—", "—", "—", "—"])], ["Шалгах 2×500", ...(res ? res.b : ["—", "—", "—", "—"])]], { s: 27, dark: true, cw: [1.8, 1, 1, 1, 1] });
    [["Илрүүлэлт TPR", res ? rates(res.b).tpr : 0, 0.95, C.ok], ["Худал FPR", res ? rates(res.b).fpr : 0, 0.02, C.err]].forEach(([n, v, , h], i) => { const y = 252 + i * 50; tx(c, n, 24, y, { s: 27, c: INK }); meter(c, 300, y - 11, 330, 22, v, h, "#1e293b"); tx(c, res ? `${nf(v * 100, 1)} %` : "—", W - 24, y, { s: 28, w: 800, a: "right", c: "#f8fafc" }); });
    tx(c, u.length ? `Онол (бие даасан шинж): TPR ${nf(a * 100, 1)} %, FPR ${nf(b * 100, 2)} %` : "Дүрэмд оруулах шинжээ сонгоно уу", 24, H - 36, { s: 26, c: SUB, max: W - 48 }); } });
  // Тархалт: логистик өсөлт; EDR дүрэм ≥ 1 хостыг илрүүлэх үед (I·TPR ≥ 1) дохио гарч, хариуны саатлын дараа сегментийг салгана
  function spreadAt(t) { const b = X.p.beta, tpr = res ? Math.max(0.01, rates(res.b).tpr) : 0.01, need = Math.min(95, 1 / tpr), td = Math.log((N - 1) / (N / Math.max(1.0001, need) - 1)) / b, te = td + X.p.dly; return { td, te, i: logis(Math.min(t, te), N, b) }; }
  function corp() { const r = rng(st.seed); ent = SECT.map((s) => { const b = new Uint8Array(4096); for (let i = 0; i < b.length; i++) b[i] = s[1](r); return entropy(b); }); beats = [360]; for (let i = 0; i < 40; i++) beats.push(beats[i] + 30 + r.g() * 0.9); lib = corpus(st.seed + 11, 500); val = corpus(st.seed + 29, 500); const z = rng(st.seed + 7); show = corpus(st.seed + 29, 500).map((s, i) => [s, i]); show = [...show.slice(0, 50), ...show.slice(500, 550)]; z.shuffle(show); }
  function cells() {
    const u = use(), k = kk(), q = st.spread ? spreadAt(st.ts) : null, ord = rng(st.seed + 3).shuffle(Array.from({ length: N }, (_, i) => i)), rank = []; ord.forEach((c, i) => { rank[c] = i; });
    for (let i = 0; i < N; i++) { const [x, y, z] = CP(i); let h = "#475569", s = 0.16; if (q) { const inf = rank[i] < Math.floor(q.i), cut = st.ts >= q.te; h = inf ? "#ef4444" : cut ? "#22c55e" : "#64748b"; s = inf ? 0.42 : 0.2; } else if (res) { const S = show[i][0], hit = u.length > 0 && u.reduce((a, j) => a + (S.f[j] ? 1 : 0), 0) >= k; h = S.bad ? (hit ? "#22c55e" : "#ef4444") : hit ? "#f59e0b" : "#64748b"; s = S.bad ? 0.38 : 0.18; } cell.set(i, x, y, z, 0.34, s, 0.34); cell.color(i, h); }
    K.setText(gridT, q ? "100 ХОСТЫН СҮЛЖЭЭ" : "ШАЛГАХ ЦУГЛУУЛГА"); lg.set(q ? `Халдвар: ${Math.floor(q.i)} / 100` : res ? `Илрүүлсэн ${nf(rates(res.b).tpr * 100, 0)} %` : "100 файл").hot(!!q && q.i > 20);
  }
  function paint() {
    const on = st.stage >= 1; eb.forEach((m, i) => { const h = on ? ent[i] : 0.2; m.scale.y = h * 0.2; m.material.color.copy(X.col(ramp(h / 8))); }); le.set(on ? `${K.small ? "" : "Савласан: "}H = ${nf(ent[4], 2)}` : "Энтропи: —").hot(on); smp.visible = st.stage < 2 || !st.run;
    FT.forEach((f) => { if (f.t == null) return; const v = st.seen.includes(f.k); G.nodes[f.k].g.visible = v; G.l("vm", f.k).g.visible = v; }); const bv = st.seen.includes("beac"); G.l("beac", "sink").g.visible = bv; G.nodes.sink.g.visible = bv; lim.visible = on;
    vm.scr.set([st.run ? "АЖИГЛАЖ БАЙНА" : st.stage >= 2 ? "ЗОГССОН" : "VM бэлэн", `${nf(st.t, 1)} / ${X.p.obs} мин`]); cells(); B.dirty();
  }
  function evalRule(log) {
    const u = use(), k = kk(); res = st.n ? { a: score2(lib, u, k), b: score2(val, u, k) } : null; if (!log || !res) return; const q = rates(res.b), p = rates(res.a), ok = q.tpr >= 0.9 && q.fpr <= 0.02; X.row([u.map((i) => i + 1).join("+") || "—", `≥ ${k}`, +(q.tpr * 100).toFixed(1), +(q.fpr * 100).toFixed(2), "—"]); if (ok) X.step(3);
    X.result(`${ok ? "✔ <b>Дүрэм шаардлага хангалаа.</b>" : "✘ <b>Дүрмийг сайжруулна.</b>"} Шалгах цуглуулга: TPR ${nf(q.tpr * 100, 1)} % (≥ 90), FPR ${nf(q.fpr * 100, 2)} % (≤ 2); сургах цуглуулгад ${nf(p.tpr * 100, 1)} / ${nf(p.fpr * 100, 2)} %. ${!u.length ? "Нэг ч шинж сонгоогүй." : q.fpr > 0.02 ? "k-г өсгөх эсвэл хэвийн програмд элбэг шинжийг (гарын үсэггүй, савласан) хасна." : q.tpr < 0.9 ? "Илүү олон шинж нэмэх, k-г бууруулах. Динамик шинж ажиглагдаагүй бол ажиглах хугацааг уртасгана." : "Хэд хэдэн бие даасан шинжийг нэгтгэснээр ганц шинжээс хамаагүй найдвартай боллоо."}`);
  }
  return {
    title: "Дээжийн шинжилгээ: энтропи, зан төлөв, илрүүлэх дүрэм",
    goal: "Зохиомол дээжийг ажиллуулахгүйгээр (статик) ба тусгаарлагдсан орчинд (динамик) шинжилж, <b>«n шинжээс ≥ k»</b> илрүүлэх дүрэм гаргаж <b>TPR ≥ 90 %, FPR ≤ 2 %</b> болгоод, дэлгэрэлтийг <b>≤ 20 хост</b> дээр зогсооно.",
    theory: "<p><b>Энтропи</b> H = −Σ pᵢ·log₂pᵢ (бит/байт). Энгийн код ≈ 6–7, текст ≈ 4–5, савласан эсвэл шифрлэсэн өгөгдөл 7.9-өөс дээш, дээд хязгаар 8.</p><p><b>Динамик шинжилгээ:</b> дээж саатаж эхлэх тул богино ажиглалт зарим зан төлөвийг алдана. Холболтын завсрын вариацын коэффициент <b>CV = σ/μ</b> &lt; 0.1 бол хүн бус, машины тогтмол дуудлага (beacon).</p><p><b>n-ээс k дүрэм:</b> бие даасан шинжүүдэд P(X ≥ k) нь Пуассон–бином тархалт. k өсөхөд FPR, TPR хоёулаа буурна. Дүрмийг тусдаа <b>шалгах цуглуулга</b> дээр үнэлж хэт тааруулалтаас (overfitting) сэргийлнэ.</p><p><b>Тархалт:</b> I(t) = N / (1 + (N/I₀ − 1)·e<sup>−βt</sup>). Илрүүлэх мөч I·TPR ≥ 1, дараа нь хариуны саатал d өнгөрч сегментийг салгана.</p>",
    safety: LAW + "<p>Бодит дээжтэй зөвхөн тусгай зөвшөөрөл бүхий, сүлжээнээс бүрэн салгасан орчинд мэргэжлийн баг ажиллана. Энэ лабораторид бодит хортой програм, код байхгүй: зөвхөн статистик загвар.</p>",
    kit: ["Дээж-07 (зохиомол)", "Статик сканнер, хэсгийн энтропийн багана", "Sandbox: виртуал машин, процессын мод, sinkhole", "2 × 500 файлын сургах, шалгах цуглуулга", "100 хостын сүлжээний загвар"],
    steps: ["«Статик шинжилгээ» хийж аль хэсэг савлагдсаныг энтропиор тогтооно.", "Ажиглах хугацаагаа сонгоод «Динамик шинжилгээ» эхлүүлж, зан төлөвийг бүртгэнэ.", "Дүрэмд оруулах шинж ба k-г сонгож «Дүрмийг шалгах» дарна.", "TPR ≥ 90 %, FPR ≤ 2 % болтол дүрмээ тохируулна.", "«Дэлгэрэлтийн туршилт» ажиллуулж хариуны саатлын нөлөөг хэмжинэ."],
    params: [{ k: "obs", n: "Sandbox-д ажиглах хугацаа", u: "мин", min: 1, max: 15, step: 1, v: 5 }, ...FT.map((f, i) => ({ k: f.k, n: `Шинж ${i + 1}: ${f.n}`, bool: true, v: i < 2 })), { k: "k", n: "Дор хаяж илрэх шинж k", min: 1, max: 6, step: 1, v: 1 }, { k: "beta", n: "Дэлгэрэлтийн хурд β", u: "/цаг", min: 0.2, max: 1.2, step: 0.05, v: 0.6 }, { k: "dly", n: "Хариуны саатал d", u: "цаг", min: 0, max: 8, step: 0.5, v: 4 }],
    actions: [{ k: "go", n: "Статик шинжилгээ", icon: "search", pri: true }, { k: "dyn", n: "Динамик шинжилгээ", icon: "play" }, { k: "rule", n: "Дүрмийг шалгах", icon: "check" }, { k: "spr", n: "Дэлгэрэлтийн туршилт", icon: "bolt" }, { k: "new", n: "Шинэ дээж", icon: "shuffle" }, ...B.act],
    chart: { x: "Цаг", y: "Халдвар авсан хост", series: [{ n: "Туршилт", c: "#e11d48" }, { n: "Тусгаарлалтгүй", c: "#94a3b8" }], xr: [0, 24], yr: [0, 100] }, cols: ["Шинж", "k", "TPR, %", "FPR, %", "Халдвар"], view: eye(K), reset() { corp(); evalRule(); paint(); },
    onParam(k) { if (k === "beta" || k === "dly") { if (st.spread) { st.ts = 0; X.plotSet(0, []); } } else if (k !== "obs") evalRule(); paint(); },
    onAction(k) {
      if (k === "go") { st.stage = Math.max(1, st.stage); st.spread = 0; X.step(0); K.tween(1.6, (t) => { ray.position.y = 0.15 + 0.9 * Math.abs(Math.sin(t * Math.PI * 2)); }, null, "ray"); evalRule(); paint(); X.result(`Статик шинжилгээ: «${SECT[4][0]}» хэсгийн энтропи <b>${nf(ent[4], 2)} бит/байт</b> (> 7.2) тул агуулга нь савласан эсвэл шифрлэсэн; текст ${nf(ent[3], 2)}, код ${nf(ent[1], 2)}. Зан төлөвийг мэдэхийн тулд динамик шинжилгээ хэрэгтэй.`); }
      else if (k === "dyn") { if (st.stage < 1) { X.note("Эхлээд статик шинжилгээ хийнэ үү", true); return; } st.stage = 2; st.spread = 0; st.t = 0; st.seen = []; st.run = 1; st.obs = X.p.obs; evalRule(); paint(); }
      else if (k === "rule") { st.n++; st.spread = 0; X.step(2); evalRule(true); paint(); }
      else if (k === "spr") { if (!res) { X.note("Эхлээд илрүүлэх дүрмээ шалгана уу", true); return; } st.spread = 1; st.ts = 0; X.plotSet(0, []); X.plotSet(1, Array.from({ length: 49 }, (_, i) => [i / 2, logis(i / 2, N, X.p.beta)])); paint(); }
      else if (k === "new") { Object.assign(st, { seed: seed0(), stage: 0, t: 0, run: 0, spread: 0, ts: 0, seen: [], n: 0 }); G.clear(); corp(); evalRule(); X.result(null); paint(); }
      else if (k === "brd") B.swap();
    },
    tick(dt) {
      if (st.run) { const p = st.t; st.t = Math.min(st.obs, st.t + dt * 1.2); for (const f of FT) if (f.t != null && f.t > p && f.t <= st.t && !st.seen.includes(f.k)) { st.seen.push(f.k); G.send(["vm", f.k], { c: "#f97316", shape: "ball", size: 0.3 }); paint(); } if (beats.some((b) => b / 60 > p && b / 60 <= st.t)) G.send(["beac", "sink"], { c: "#22d3ee", size: 0.2 });
        if (g3(dt)) { vm.scr.set(["АЖИГЛАЖ БАЙНА", `${nf(st.t, 1)} / ${st.obs} мин`]); B.dirty(); }
        if (st.t >= st.obs) { st.run = 0; X.step(1); evalRule(); paint(); const m = FT.filter((f) => f.t != null && !st.seen.includes(f.k)).length, q = cv(); X.result(`Динамик шинжилгээ (${st.obs} мин): ${st.seen.length} зан төлөв ажиглагдлаа. ${q ? `Холболт ${nf(q.m, 1)} секунд тутам, CV = ${nf(q.cv, 3)} — beacon. ` : ""}${m ? `<b>Анхаар:</b> дээж саатаж ажилладаг тул цаана нь зан төлөв үлдсэн байж болзошгүй; хугацааг уртасгаад давтана уу.` : "Бүх зан төлөв илэрлээ."}`); } }
      if (st.spread && st.ts < 24) { st.ts = Math.min(24, st.ts + dt * 2.4); if (g4(dt) || st.ts >= 24) { X.plot(0, +st.ts.toFixed(2), +spreadAt(st.ts).i.toFixed(1)); cells(); B.dirty(); } if (st.ts >= 24) { const q = spreadAt(24), fp = rates(res.b).fpr, ok = q.i <= 20 && fp <= 0.02; X.step(4); X.row(["дэлгэрэлт", "—", +(rates(res.b).tpr * 100).toFixed(1), "—", `${Math.floor(q.i)} / 100`]);
        X.result(`${ok ? "✔ <b>Дэлгэрэлтийг барьж чадлаа.</b>" : q.i <= 20 ? `✘ <b>Халдвар зогссон ч дүрэм хэвийн програмын ${nf(fp * 100, 1)} %-ийг хаана.</b>` : "✘ <b>Тусгаарлалт оройтлоо.</b>"} ${nf(q.td, 1)} цагт илэрч, ${nf(q.te, 1)} цагт сегментийг салгахад <b>${Math.floor(q.i)} хост</b> халдварласан байв (зорилт ≤ 20). ${q.i <= 20 ? "" : `Экспоненциал үед хоёр дахин өсөх хугацаа ln2/β = ${nf(Math.LN2 / X.p.beta, 1)} цаг: саатлыг нэг ийм хугацаагаар богиносгоход халдвар ойролцоогоор хоёр дахин буурна.`}`); } }
    },
    read: () => { const q = res ? rates(res.b) : null, d = cv(); return [["Савласан хэсгийн H", st.stage ? nf(ent[4], 2) : "—", st.stage ? "бит/байт" : ""], ["Зан төлөв", `${st.seen.length} / 6`], ["Холболтын CV", d ? nf(d.cv, 3) : "—"], ["TPR", q ? nf(q.tpr * 100, 1) : "—", q ? "%" : ""], ["FPR", q ? nf(q.fpr * 100, 2) : "—", q ? "%" : ""], ["Халдвар", st.spread ? `${Math.floor(spreadAt(st.ts).i)} / 100` : "—"]]; },
    snap: () => pack(st), load(s) { keep(st, s); corp(); evalRule(); if (st.spread && !res) st.spread = 0; paint(); },
  };
};
const g3 = gate(3), g4 = gate(5);

/* ======================= iam — хандалтын удирдлага ======================= */
// Тоон шалгалт: 12 тэмдэгт, 62 үсэг → H = 12·log₂62 = 71.5 бит; 8 тэмдэгт, 36 үсэг → 41.4 бит, MD5 (1.6·10¹¹/с) дээр дунджаар 2^40.4 / 1.6·10¹¹ ≈ 8.8 с.
// TOTP (RFC 6238, хавсралт B): түлхүүр "1234…9012" (32 байт), t = 59 с, SHA-256, 8 орон → 46119246 (totp(…, 59, 8) яг ижил).
const hmac = (key, msg) => { const k = new Uint8Array(64); k.set(key.length > 64 ? sha256(key) : key); const i = new Uint8Array(64 + msg.length), o = new Uint8Array(96); for (let q = 0; q < 64; q++) { i[q] = k[q] ^ 0x36; o[q] = k[q] ^ 0x5c; } i.set(msg, 64); o.set(sha256(i), 64); return sha256(o); };
const totp = (key, t, d = 6) => { let c = Math.floor(t / 30); const m = new Uint8Array(8); for (let i = 7; i >= 0; i--) { m[i] = c % 256; c = Math.floor(c / 256); } const h = hmac(key, m), o = h[31] & 15, v = ((h[o] & 127) << 24 | h[o + 1] << 16 | h[o + 2] << 8 | h[o + 3]) >>> 0; return String(v % 10 ** d).padStart(d, "0"); };
const CSET = { num: ["Зөвхөн тоо", 10], low: ["Жижиг үсэг + тоо", 36], mix: ["Том, жижиг үсэг + тоо", 62], all: ["Дээрх + тусгай тэмдэгт", 94] }, HSH = { md5: ["MD5 (давсгүй, хуучирсан)", 1.6e11], sha: ["SHA-256 (хурдан хэш)", 2.2e10], bcr: ["bcrypt, өртөг 12", 1.4e3], arg: ["Argon2id", 5e2] };
const MFA = { none: "Байхгүй (зөвхөн нууц үг)", sms: "SMS код", totp: "Код үүсгэгч апп (TOTP)", fido: "Аюулгүйн түлхүүр (FIDO2)" };
// Халдлагын төрөл: нэр, хоёр дахь хүчин зүйлийг давах загвар магадлал (сургалтын таамаг утга)
const ATK = { stuff: ["Алдагдсан нууц үг турших", { none: 1, sms: 0.03, totp: 0.001, fido: 0 }], phish: ["Фишинг хуудас", { none: 1, sms: 0.6, totp: 0.6, fido: 0 }], guess: ["Онлайн таах (өдөрт 1000 удаа)", { none: 1, sms: 0.01, totp: 0.001, fido: 0 }], crack: ["Хэш алдагдсан, офлайн эвдэх (30 хоног)", { none: 1, sms: 0.03, totp: 0.001, fido: 0 }] };
const bitsOf = (l, n) => l * Math.log2(n), crackS = (H, rate) => 2 ** (H - 1) / rate;
const pwP = (a, H, rate) => a === "stuff" ? 0.25 : a === "phish" ? 0.3 : a === "guess" ? Math.min(1, 1000 / 2 ** H) : Math.min(1, 30 * 86400 * rate / 2 ** H);
const span = (s) => s < 172800 ? dur(s) : s < 86400 * 730 ? `${nfi(s / 86400)} хоног` : s < 86400 * 365.25 * 1e6 ? `${nfi(s / 86400 / 365.25)} жил` : `10^${Math.floor(Math.log10(s / 86400 / 365.25))} жил`;
const PM = ["Захиалга харах", "Захиалга засах", "Санхүү харах", "Төлбөр үүсгэх", "Төлбөр батлах", "Хүний нөөц", "Систем удирдах", "Лог унших"], RO = { R1: ["Захиалга", [0, 1]], R2: ["Нягтлан", [2, 3]], R3: ["Батлагч", [2, 4]], R4: ["Админ", [6]], R5: ["Аудитор", [2, 7]], R6: ["Хүний нөөц", [5]], R0: ["Супер эрх", [0, 1, 2, 3, 4, 5, 6, 7]] }, RK = Object.keys(RO);
const US = [["bold", "Болд", "захиалгын ажилтан", [0, 1], ["R1", "R2"]], ["saraa", "Сараа", "нягтлан", [2, 3], ["R2", "R3"]], ["tuya", "Туяа", "санхүүгийн захирал", [2, 4], ["R0"]], ["ganaa", "Ганаа", "системийн админ", [6], ["R4", "R5"]], ["naraa", "Нараа", "аудитор", [2, 7], ["R5"]], ["oyun", "Оюун", "хүний нөөц", [5], ["R1"]], ["bat", "Бат", "ажлаас гарсан", [], ["R1"]]].map(([k, n, j, need, r]) => ({ k, n, j, need, r }));
const SOD = [[3, 4, "төлбөр үүсгэх + батлах"], [6, 7, "систем удирдах + лог унших"]];
function auditAll(asg) { const g = US.map((u, i) => new Set(asg[i].flatMap((r) => RO[r][1]))); let ex = 0, ms = 0, tot = 0, sod = []; US.forEach((u, i) => { g[i].forEach((p) => { tot++; if (!u.need.includes(p)) ex++; }); u.need.forEach((p) => { if (!g[i].has(p)) ms++; }); SOD.forEach(([a, b, n]) => { if (g[i].has(a) && g[i].has(b)) sod.push(`${u.n}: ${n}`); }); }); return { g, ex, ms, tot, sod, orphan: US.filter((u, i) => !u.need.length && g[i].size).map((u) => u.n), lp: tot ? (tot - ex) / tot : 1 }; }
M.iam = (X, K) => {
  const T = K.T, st = { seed: seed0(), asg: US.map((u) => u.r.slice()), t: 59, tr: {}, n: 0, lg: "" }, KEY = Array.from("12345678901234567890123456789012", (c) => c.charCodeAt(0));
  K.put(K.plate(14.4, 6.8, "#334155")); K.put(K.plate(4.9, 6.2, "#1e3a5f"), -4.6, 0.04, 0.1); floorText(K, "БАТАЛГААЖУУЛАЛТ", -4.6, 2.85, 0.36, "#bfdbfe", 0.17); floorText(K, "ЭРХ ОЛГОЛТ (RBAC)", 2.3, 3.12, 0.34, "#cbd5e1", 0.14);
  // Хаалга ба гурван хүчин зүйлийн тулгуур
  const G = K.graph({ v: 5, c: "#64748b" }), pil = (c) => K.group(K.sculpt("pil|" + c, (s) => s.cyl(0.42, 0.5, 0.16, 0, 0, 0, "#1e293b").cyl(0.3, 0.3, 0.7, 0, 0.16, 0, c).cyl(0.38, 0.3, 0.1, 0, 0.86, 0, "#cbd5e1")));
  const p1 = pil("#2563eb"), p2 = pil("#7c3aed"), key = K.sculpt("keyp", (s) => s.box(0.6, 0.06, 0.24, 0, 0, 0, "#1e293b").cyl(0.07, 0.07, 0.02, 0.12, 0.06, 0, "#facc15").box(0.16, 0.04, 0.16, -0.36, 0.01, 0, "#cbd5e1", { m: 1 })), kb = K.sculpt("kbd", (s) => { s.rbox(0.8, 0.08, 0.5, 0.03, 0, 0, 0, "#0f172a"); for (let i = 0; i < 15; i++) s.box(0.1, 0.03, 0.1, -0.28 + (i % 5) * 0.14, 0.08, -0.14 + Math.floor(i / 5) * 0.14, "#94a3b8"); }), ph = K.phone({ screen: true, w: 0.56, h: 1 });
  kb.position.y = 0.96; p1.add(kb); key.position.set(0, 1.0, 0); ph.g.position.y = 0.96; p2.add(key, ph.g); const l1 = K.led(0, 0.56, 0.31, 0.09, "off"), l2 = K.led(0, 0.56, 0.31, 0.09, "off"); p1.add(l1); p2.add(l2);
  G.node("u", { at: [-6.5, 0.16, 1.5], model: K.person({ c: "#0ea5e9" }), s: 0.8, tag: "Хэрэглэгч" }); G.node("x", { at: [-6.4, 0.16, -1.7], model: K.laptop({ sc: "#7f1d1d" }), s: 0.9, label: "Халдагч (симуляц)", wide: true }); G.node("f1", { at: [-5, 0.16, 0], model: { g: p1, w: 1, h: 1.1 }, tag: "Нэгдүгээр хүчин зүйл: нууц үг" }); G.node("f2", { at: [-3.6, 0.16, 0], model: { g: p2, w: 1, h: 1.6 }, tag: "Хоёр дахь хүчин зүйл" });
  const door = K.group(K.sculpt("door", (s) => s.box(0.18, 2.1, 0.22, 0, 0, -0.62, "#94a3b8").box(0.18, 2.1, 0.22, 0, 0, 0.62, "#94a3b8").box(0.18, 0.2, 1.46, 0, 2.1, 0, "#94a3b8"))), leaf = K.mesh(K.boxGeo(), K.own("#b91c1c")), lk = K.lock({}); leaf.scale.set(0.1, 2.05, 1.02); door.add(leaf); lk.g.scale.setScalar(0.7); lk.g.position.set(0, 2.35, 0); lk.g.rotation.y = Math.PI / 4; door.add(lk.g); G.node("d", { at: [-2.45, 0.16, 0], model: { g: door, w: 1, h: 2.3 }, ay: 0.9, tag: "Хамгаалагдсан систем" }); ["u", "x"].forEach((k) => G.link(k, "f1", { r: 0.025 })); G.link("f1", "f2", { r: 0.04 }); G.link("f2", "d", { r: 0.04 }); const lF = K.label("", [-3.6, 2.45, 0.16]);
  // RBAC: хэрэглэгч → үүрэг → эрх (гурван багана, шатлан өндөрссөн)
  const row = (i, n) => { const f = n < 2 ? 0 : i / (n - 1); return [0.14 + (1 - f) * 1.7, -2.5 + f * 4.9]; }, plq = (s, x, y, z, bg, w) => { const t = K.text(s, { h: 0.27, size: 60, color: "#ffffff", bg }); t.position.set(x + (w || 0) * t.geometry.parameters.width / 2, y, z); K.root.add(t); return t; };
  US.forEach((u, i) => { const [y, z] = row(i, US.length); const st0 = K.mesh(K.boxGeo(), "#475569"); st0.scale.set(0.5, Math.max(0.02, y - 0.12), 0.4); st0.position.set(-0.35, 0.1, z); K.root.add(st0); G.node("U" + i, { at: [-0.35, y, z], model: K.person({ c: u.need.length ? "#0ea5e9" : "#64748b" }), s: 0.42, hr: 0.3, tag: `${u.n} — ${u.j}`, pick() { X.setParam("u", u.k); paint(); } }); plq(u.n, -0.68, y + 0.3, z + 0.1, u.need.length ? "#0369a1" : "#475569", -1); });
  RK.forEach((r, i) => { const [y, z] = row(i, RK.length); G.node(r, { at: [2.35, y + 0.1, z], r: 0.19, c: r === "R0" ? "#dc2626" : "#f59e0b", hr: 0.32, tag: `Үүрэг: ${RO[r][0]}`, pick() { X.setParam("r", r); paint(); } }); plq(RO[r][0], 2.35, y + 0.66, z, r === "R0" ? "#991b1b" : "#92400e"); });
  PM.forEach((p, i) => { const [y, z] = row(i, PM.length); G.node("P" + i, { at: [4.85, y + 0.08, z], model: K.mesh(K.geo("prm", () => new T.BoxGeometry(0.3, 0.3, 0.3).translate(0, 0.15, 0)), K.own("#475569")), hr: 0.3, tag: "Эрх: " + p }); plq(p, 5.12, y + 0.24, z + 0.05, "#334155", 1); });
  const UL = US.map((_, i) => RK.map((r) => G.link("U" + i, r, { r: 0.022, c: "#64748b" }))), RL2 = RK.map((r) => RO[r][1].map((p) => G.link(r, "P" + p, { r: 0.018, c: "#475569" })));
  const ui = () => US.findIndex((u) => u.k === X.p.u), H = () => bitsOf(X.p.len, CSET[X.p.cs][1]), rateH = () => HSH[X.p.hash][1], succ = (a) => pwP(a, H(), rateH()) * ATK[a][1][X.p.mfa];
  const D = duo(X, K, { title: "Хандалтын матриц", draw(c, W, HH) {
    const A = auditAll(st.asg), x0 = 138, cw = (W - x0 - 16) / 8, ry = 46, S = ["Зах.хар", "Зах.зас", "Сан.хар", "Төл.үүс", "Төл.бат", "ХН", "Систем", "Лог"]; S.forEach((s, j) => tx(c, s, x0 + (j + 0.5) * cw, 24, { s: 23, a: "center", c: "#93c5fd", max: cw - 4 }));
    US.forEach((u, i) => { const y = 44 + i * ry; if (u.k === X.p.u) { c.fillStyle = "#1d4ed8"; c.fillRect(8, y, x0 - 14, ry - 4); } tx(c, u.n, 18, y + ry / 2 - 2, { s: 27, c: INK }); for (let j = 0; j < 8; j++) { const g = A.g[i].has(j), n = u.need.includes(j); c.fillStyle = g ? (n ? "#15803d" : "#b91c1c") : n ? "#b45309" : "#172033"; c.fillRect(x0 + j * cw, y, cw - 4, ry - 4); if (g || n) tx(c, g ? (n ? "✓" : "илүү") : "дутуу", x0 + (j + 0.5) * cw - 2, y + ry / 2 - 2, { s: 22, a: "center", c: "#ffffff", max: cw - 8 }); } });
    tx(c, `Илүү ${A.ex} · Дутуу ${A.ms} · SoD ${A.sod.length} · Эзэнгүй ${A.orphan.length}`, 18, HH - 22, { s: 27, w: 800, c: A.ex + A.ms + A.sod.length + A.orphan.length ? "#fca5a5" : "#86efac", max: W - 36 }); } },
  { title: "Баталгаажуулалтын бат бөх байдал", draw(c, W, HH) {
    const h = H(), t = crackS(h, rateH()); tx(c, "Нууц үг ба хоёр дахь хүчин зүйл", 24, 32, { s: 32, w: 800, c: "#93c5fd", max: W - 48 }); tx(c, `H = ${X.p.len} · log₂${CSET[X.p.cs][1]} = ${nf(h, 1)} бит`, 24, 84, { s: 28, c: INK }); meter(c, 560, 73, W - 584, 22, h / 100, h >= 70 ? C.ok : h >= 45 ? C.warn : C.err, "#1e293b"); tx(c, `Офлайн эвдэх дундаж: ${span(t)}`, 24, 128, { s: 28, c: t > 3e8 ? "#86efac" : "#fca5a5", max: W - 48 });
    Object.keys(ATK).forEach((a, i) => { const y = 182 + i * 46, p = succ(a); tx(c, ATK[a][0].split(" (")[0].split(",")[0], 24, y, { s: 25, c: INK, max: 360 }); meter(c, 400, y - 10, 280, 20, p > 0 ? clamp(1 + Math.log10(p) / 5, 0.04, 1) : 0, p > 0.001 ? C.err : C.ok, "#1e293b"); tx(c, p === 0 ? "0" : p < 1e-6 ? "< 10⁻⁶" : `${nf(p * 100, p < 0.01 ? 2 : 1)} %`, W - 24, y, { s: 26, w: 800, a: "right", c: "#f8fafc" }); }); tx(c, "Халдлага амжилттай болох магадлал (логарифм хуваарь)", 24, HH - 20, { s: 22, c: SUB, max: W - 48 }); } });
  const otp = () => X.p.mfa === "sms" || X.p.mfa === "totp" ? totp(KEY, st.t) : null; let shown = "";
  const phone = () => { const o = otp(), s = `${o}|${X.p.mfa}|${Math.ceil((30 - st.t % 30) / 3)}`; if (s === shown) return; shown = s; ph.g.visible = !!o; key.visible = X.p.mfa === "fido"; if (o) ph.scr.set((c, W, HH) => { c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, HH); tx(c, X.p.mfa === "sms" ? "SMS" : "TOTP", W / 2, HH * 0.22, { s: 54, a: "center", c: "#93c5fd" }); tx(c, o.slice(0, 3), W / 2, HH * 0.44, { s: 84, a: "center", w: 800, c: "#7dffb2", m: true }); tx(c, o.slice(3), W / 2, HH * 0.64, { s: 84, a: "center", w: 800, c: "#7dffb2", m: true }); meter(c, W * 0.12, HH * 0.82, W * 0.76, 22, 1 - (st.t % 30) / 30, "#38bdf8", "#1e293b"); }); lF.set(X.p.mfa === "none" ? "2-р хүчин зүйл алга" : X.p.mfa === "fido" ? "FIDO2 түлхүүр" : `Код: ${o}`).hot(X.p.mfa === "none"); };
  function paint() {
    const A = auditAll(st.asg), k = ui(); UL.forEach((L, i) => L.forEach((l, j) => { const on = st.asg[i].includes(RK[j]); l.g.visible = on; if (on) l.set({ c: i === k ? "#f59e0b" : "#64748b", r: i === k ? 0.05 : 0.02 }); })); RL2.forEach((L, j) => L.forEach((l, q) => { const on = st.asg[k].includes(RK[j]), need = US[k].need.includes(RO[RK[j]][1][q]); l.set({ c: on ? (need ? "#22c55e" : "#ef4444") : "#475569", r: on ? 0.045 : 0.014 }); }));
    US.forEach((u, i) => { const ex = [...A.g[i]].some((p) => !u.need.includes(p)), ms = u.need.some((p) => !A.g[i].has(p)); G.nodes["U" + i].set({ halo: ex ? "err" : ms ? "warn" : i === k ? "info" : null }); }); RK.forEach((r) => G.nodes[r].set({ halo: r === X.p.r ? "info" : null })); PM.forEach((p, i) => { const g = A.g[k].has(i), n = US[k].need.includes(i), m = G.nodes["P" + i].model.material; m.color.copy(X.col(g ? (n ? "#22c55e" : "#ef4444") : n ? "#f59e0b" : "#475569")); });
    X.act("tog", { n: `${US[k].n}: «${RO[X.p.r][0]}» ${st.asg[k].includes(X.p.r) ? "хасах" : "олгох"}`, icon: st.asg[k].includes(X.p.r) ? "minus" : "plus" }); shown = ""; phone(); D.dirty();
  }
  function trial(a, log) { const p1v = pwP(a, H(), rateH()), q = ATK[a][1][X.p.mfa], r = rng(st.seed + st.n++ * 131); let w = 0, m = 0; for (let i = 0; i < 1000; i++) if (r() < p1v) { m++; if (r() < q) w++; } st.tr[a + X.p.mfa] = w; const show = 14; for (let i = 0; i < show; i++) K.tween(0.12 * i + 0.01, () => {}, () => { const f = i / show; if (f >= Math.max(p1v, m ? 1 / show : 0)) G.send(["x", "f1"], { c: C.err, shape: "ball", size: 0.3, lost: 0.85 }); else G.send(["x", "f1", "f2"], { c: C.err, shape: "ball", size: 0.3, lost: f >= p1v * q ? 0.92 : undefined, done() { G.send(["f2", "d"], { c: C.err, shape: "ball", size: 0.3, done() { l2.state("err"); } }); } }); }); l1.state(p1v > 0.01 ? "err" : "ok"); l2.state(w ? "err" : "ok"); if (log) X.row([ATK[a][0].split(" (")[0], `${X.p.len} × ${CSET[X.p.cs][1]}`, MFA[X.p.mfa].split(" (")[0], m, w]); return [m, w]; }
  let walk = 0;
  return {
    title: "Баталгаажуулалт ба эрхийн удирдлага (MFA, RBAC)",
    goal: "Зохиомол байгууллагын 7 хэрэглэгчийн эрхийг <b>хамгийн бага эрхийн зарчмаар</b> цэгцэлж (илүү, дутуу, үүргийн зөрчил, эзэнгүй данс = 0), нууц үг ба хоёр дахь хүчин зүйлийг дөрвөн төрлийн халдлагад <b>≤ 0.1 %</b> эрсдэлтэй болгон сонгоно.",
    theory: "<p><b>Нууц үгийн энтропи</b> H = L·log₂N (санамсаргүй сонгосон үед). Офлайн эвдэх дундаж хугацаа t = 2<sup>H−1</sup>/R, R — хэшийн алгоритмын шалгах хурд. Удаан хэш (bcrypt, Argon2id) R-г хурдан хэштэй харьцуулахад арван сая дахин ба түүнээс олноор бууруулна.</p><p><b>Олон хүчин зүйл</b> (MFA): мэддэг зүйл × эзэмшдэг зүйл × биеийн онцлог. Бие даасан бол P = P₁·P₂. <b>TOTP</b> (RFC 6238): код = Truncate(HMAC(K, ⌊t/30⌋)) mod 10⁶. SMS, TOTP кодыг фишинг хуудсаар дамжуулан авч болдог; <b>FIDO2</b> түлхүүр домэйнтэй холбогддог тул фишингэд тэсвэртэй.</p><p><b>RBAC:</b> эрх(u) = ⋃ эрх(үүрэг). Хамгийн бага эрхийн индекс = |шаардлагатай ∩ олгосон| / |олгосон|.</p><p><b>Үүргийн хуваарилалт</b> (SoD): нэг хүн төлбөр үүсгээд өөрөө батлах ёсгүй. Ажлаас гарсан хүний дансыг тэр даруй хаана. Хэшийн хурд, халдлагын магадлал нь сургалтын ойролцоо утга.</p>",
    safety: LAW, kit: ["Нууц үгийн тулгуур, хоёр дахь хүчин зүйлийн тулгуур", "TOTP кодтой утас / FIDO2 түлхүүр", "7 хэрэглэгч, 7 үүрэг, 8 эрх", "Хандалтын матрицын самбар", "Халдлагын симулятор"],
    steps: ["«Аудит хийх» дарж матрицын улаан (илүү), шар (дутуу) нүднүүдийг тогтооно.", "Хэрэглэгч, үүргээ сонгож олгох/хасах замаар бүх зөрчлийг арилгана.", "Нууц үгийн урт, тэмдэгтийн багц, хэшийг өөрчилж энтропи ба эвдэх хугацааг харьцуулна.", "Дөрвөн халдлагыг 1000 оролдлогоор туршина.", "Аль MFA фишингэд тэсвэртэйг тогтоож аудитаа давтана."],
    params: [{ k: "u", n: "Хэрэглэгч", opts: US.map((u) => [u.k, `${u.n} — ${u.j}`]), v: "bold" }, { k: "r", n: "Үүрэг", opts: RK.map((r) => [r, RO[r][0]]), v: "R2" }, { k: "len", n: "Нууц үгийн урт L", u: "тэмдэгт", min: 4, max: 20, step: 1, v: 8 }, { k: "cs", n: "Тэмдэгтийн багц N", opts: Object.entries(CSET).map(([k, v]) => [k, `${v[0]} (${v[1]})`]), v: "low" }, { k: "hash", n: "Нууц үг хадгалах хэш", opts: Object.entries(HSH).map(([k, v]) => [k, v[0]]), v: "md5" }, { k: "mfa", n: "Хоёр дахь хүчин зүйл", opts: Object.entries(MFA), v: "none" }, { k: "atk", n: "Турших халдлага", opts: Object.entries(ATK).map(([k, v]) => [k, v[0]]), v: "phish" }],
    actions: [{ k: "aud", n: "Аудит хийх", icon: "check", pri: true }, { k: "tog", n: "Үүрэг олгох / хасах", icon: "plus" }, { k: "atk", n: "1000 оролдлого турших", icon: "bolt" }, { k: "login", n: "Хэрэглэгчээр нэвтрэх", icon: "users" }, { k: "orig", n: "Анхны эрхүүд", icon: "reset" }, ...D.act],
    chart: null, cols: ["Халдлага", "Нууц үг", "2-р хүчин зүйл", "Нууц үг давсан", "Нэвтэрсэн"], view: eye(K), reset() { paint(); },
    onParam(k) { if (k === "len" || k === "cs" || k === "hash") { X.step(2); D.dirty(); } else paint(); },
    onAction(k) {
      if (k === "tog") { const a = st.asg[ui()], i = a.indexOf(X.p.r); if (i >= 0) a.splice(i, 1); else a.push(X.p.r); paint(); const A = auditAll(st.asg); if (!(A.ex + A.ms + A.sod.length + A.orphan.length)) { X.step(1); X.result("✔ Эрхийн матриц цэвэр боллоо: хүн бүр зөвхөн ажилдаа хэрэгтэй эрхтэй. Одоо баталгаажуулалтаа шалгана уу."); } }
      else if (k === "aud") { X.step(0); const A = auditAll(st.asg), w = Object.keys(ATK).map((a) => [a, succ(a)]).filter((q) => q[1] > 0.001), z = A.ex + A.ms + A.sod.length + A.orphan.length, ok = !z && !w.length; if (!z) X.step(1); if (ok) X.step(4);
        X.result(`${ok ? "✔ <b>Аудит тэнцлээ.</b>" : "✘ <b>Аудит тэнцсэнгүй.</b>"} Илүү эрх ${A.ex}, дутуу ${A.ms}, хамгийн бага эрхийн индекс ${nf(A.lp * 100, 0)} %. ${A.sod.length ? `Үүргийн зөрчил — ${A.sod.join("; ")}. ` : ""}${A.orphan.length ? `Эзэнгүй данс: ${A.orphan.join(", ")}. ` : ""}${w.length ? `Баталгаажуулалт сул: ${w.map(([a, p]) => `${ATK[a][0].split(" (")[0].split(",")[0].toLowerCase()} ${nf(p * 100, 1)} %`).join(", ")}.` : "Дөрвөн халдлагын эрсдэл бүгд ≤ 0.1 %."}`); }
      else if (k === "atk") { X.step(3); const a = X.p.atk, [m, w] = trial(a, true); paint(); X.result(`«${ATK[a][0]}»: 1000 оролдлогын ${m} нь нууц үгийг давж, <b>${w}</b> нь системд нэвтэрлээ. ${w ? (a === "phish" && X.p.mfa !== "none" ? "Нэг удаагийн кодыг хуурамч хуудсаар дамжуулан авчээ — домэйнтэй холбогдсон FIDO2 хэрэгтэй." : X.p.mfa === "none" ? "Ганц хүчин зүйл хангалтгүй: MFA нэмнэ." : "Үлдэгдэл эрсдэл бага ч тэг биш.") : m ? "Нууц үг алдагдсан ч хоёр дахь хүчин зүйл зогсоолоо." : "Нууц үгийг л давж чадсангүй."}`); }
      else if (k === "login") { if (walk) return; walk = 1; l1.state("off"); l2.state("off"); leaf.material.color.copy(X.col("#b91c1c")); lk.open(false); G.send(["u", "f1"], { c: "#38bdf8", size: 0.3, done() { l1.state("ok"); G.send(["f1", "f2"], { c: "#38bdf8", size: 0.3, done() { l2.state(X.p.mfa === "none" ? "warn" : "ok"); G.send(["f2", "d"], { c: C.ok, size: 0.3, done() { lk.open(true); leaf.material.color.copy(X.col("#16a34a")); K.tween(0.8, (t) => { leaf.position.z = -0.9 * t; }, () => K.tween(1.5, () => {}, () => { leaf.position.z = 0; lk.open(false); leaf.material.color.copy(X.col("#b91c1c")); walk = 0; }, "lf2"), "lf"); X.result(X.p.mfa === "none" ? "Нэвтэрлээ, гэхдээ зөвхөн нууц үгээр — нэг хүчин зүйл." : `Нэвтэрлээ: ${MFA[X.p.mfa]}${otp() ? `, код ${otp()} (30 секунд хүчинтэй, RFC 6238)` : ", гарын үсгийг домэйнд холбож баталгаажуулсан"}.`); } }); } }); } }); }
      else if (k === "orig") { st.asg = US.map((u) => u.r.slice()); paint(); X.result(null); } else if (k === "brd") D.swap();
    },
    tick(dt) { st.t = (st.t + dt) % 86400; phone(); },
    read: () => { const A = auditAll(st.asg); return [["Илүү эрх", String(A.ex)], ["Дутуу эрх", String(A.ms)], ["Үүргийн зөрчил", String(A.sod.length)], ["Бага эрхийн индекс", nf(A.lp * 100, 0), "%"], ["Энтропи H", nf(H(), 1), "бит"], ["Эвдэх хугацаа", span(crackS(H(), rateH()))]]; },
    snap: () => pack(st), load(s) { keep(st, s); st.asg = US.map((_, i) => (Array.isArray(st.asg[i]) ? st.asg[i] : []).filter((r) => r in RO)); paint(); },
  };
};

/* ======================= cloud — үүлэн аюулгүй байдал ======================= */
// Тоон шалгалт: CIDR /0 → 2³² = 4 294 967 296 эх хаяг, /24 → 256, /32 → 1. Түлхүүр алдагдах λ = 0.5 /жил, эргэлт T = 90 хоног →
// алдагдсан түлхүүр дунджаар T/2 = 45 хоног хүчинтэй, жилд λ·T/2 = 22.5 эрсдэлтэй хоног (T = 365 бол 91.3).
const SVC = { iaas: "IaaS — виртуал машин түрээслэх", paas: "PaaS — платформ, удирдлагатай сан", saas: "SaaS — бэлэн аппликейшн" };
// Давхарга: [нэр, IaaS, PaaS, SaaS-д үйлчлүүлэгчийн үүрэг эсэх]
const LAY = [["Өгөгдөл, ангилал", 1, 1, 1], ["Хэрэглэгч, хандалт", 1, 1, 1], ["Аппликейшн", 1, 1, 0], ["Ажиллах орчин (runtime)", 1, 0, 0], ["Үйлдлийн систем", 1, 0, 0], ["Виртуалжуулалт", 0, 0, 0], ["Физик дата төв", 0, 0, 0]], MI = { iaas: 1, paas: 2, saas: 3 };
// Хяналт: нөөц, нэр, жин (1–10), давхарга, хамаарах загварууд, засвар
const CK2 = [["C1", "bkt", "Хадгалах сан (bucket) нийтэд нээлттэй", 9, 0, "ips", "нийтийн хандалтыг хаах"], ["C2", "vm", "SSH (22) 0.0.0.0/0-д нээлттэй", 9, 4, "i", "зөвхөн VPN-ээс зөвшөөрөх"], ["C3", "db", "Өгөгдлийн сан нийтийн хаягтай", 8, 2, "ip", "хувийн дэд сүлжээнд оруулах"], ["C4", "db", "Хадгалалтын шифрлэлтгүй (at rest)", 6, 0, "ip", "KMS түлхүүрээр шифрлэх"], ["C5", "lb", "TLS албадаагүй (in transit)", 6, 2, "ip", "зөвхөн HTTPS, TLS 1.2+"], ["C6", "iam", "Үндсэн данс MFA-гүй", 9, 1, "ips", "MFA идэвхжүүлэх"], ["C7", "kms", "Түлхүүр эргүүлээгүй", 5, 1, "ip", "эргэлтийн хугацаа ≤ 90 хоног"], ["C8", "log", "Аудит лог унтраалттай", 5, 1, "ips", "бүх бүсэд лог асаах"], ["C9", "vm", "Үйлдлийн системийн засвар хоцорсон", 7, 4, "i", "автомат шинэчлэлт"], ["C10", "iam", "Үйлчилгээний үүрэг «*:*» эрхтэй", 8, 1, "ip", "хамгийн бага эрх олгох"], ["C11", "bkt", "Хувилбар, нөөцлөлтгүй", 4, 0, "ips", "хувилбар хадгалалт асаах"]].map(([id, res, n, w, lay, m, fix]) => ({ id, res, n, w, lay, m, fix }));
const RS = { lb: "Ачаалал тэнцвэржүүлэгч", vm: "Виртуал машин", db: "Өгөгдлийн сан", bkt: "Хадгалах сан (bucket)", kms: "Түлхүүрийн сан (KMS)", iam: "Хандалтын удирдлага", log: "Аудит лог" };
const keyRisk = (T, lam = 0.5) => lam * T / 2;
M.cloud = (X, K) => {
  const st = { seed: seed0(), fix: [], found: [], ans: LAY.map(() => -1), q: 0, n: 0, drift: 0, sv: "iaas" }, T = K.T; let busy = false;
  K.put(K.plate(14.4, 6.8, "#334155"));
  // зүүн: хуваалцсан хариуцлагын давхаргууд
  K.put(K.plate(3.1, 3.4, "#1e293b"), -5.3, 0.04, 0.5); const slab = LAY.map((l, i) => { const m = K.mesh(K.geo("slab", () => new T.BoxGeometry(2.7, 0.3, 1.7).translate(0, 0.15, 0)), K.own("#64748b")); m.position.set(-5.3, 0.16 + (LAY.length - 1 - i) * 0.37, 0.4); K.root.add(m); const t = K.text(l[0], { h: 0.25, size: 60, color: "#0b1220", bold: true }); t.position.set(-5.3, 0.16 + (LAY.length - 1 - i) * 0.37 + 0.15, 1.265); K.root.add(t); X.tag(m, l[0], () => { st.q = i; paint(); }); return m; }), cur = K.mesh(K.geo("curs", () => new T.ConeGeometry(0.16, 0.34, 14).rotateZ(Math.PI / 2)), K.lit("#fbbf24", 0.9)); K.root.add(cur); const lm = K.label("", [-5.3, 3.0, 0.4]);
  // баруун: VPC дэх нөөцүүд
  K.put(K.plate(9.6, 6, "#1e3a5f"), 2.1, 0.04, 0.15); K.put(K.plate(4.9, 2.6, "#0e7490"), -0.05, 0.08, 1.55); K.put(K.plate(4.3, 2.6, "#3730a3"), 4.6, 0.08, 1.55); floorText(K, "НИЙТИЙН ДЭД СҮЛЖЭЭ", -0.05, 2.68, 0.28, "#cffafe", 0.215); floorText(K, "ХУВИЙН ДЭД СҮЛЖЭЭ", 4.6, 2.68, 0.28, "#e0e7ff", 0.215);
  const G = K.graph({ v: 5.5, c: "#64748b" }), AT = { lb: [-1.5, 0.2, 1.4], vm: [1.2, 0.2, 1.4], db: [4.3, 0.2, 1.4], bkt: [-1.5, 0.16, -1.5], kms: [0.9, 0.16, -1.6], iam: [3.2, 0.16, -1.6], log: [5.5, 0.16, -1.6] };
  const bucket = K.sculpt("bkt", (s) => s.cyl(0.62, 0.46, 0.85, 0, 0, 0, "#0891b2", { seg: 28, open: true }).cyl(0.47, 0.47, 0.04, 0, 0, 0, "#0e7490").tor(0.62, 0.05, 0, 0.85, 0, "#e2e8f0", { rx: Math.PI / 2 }).box(0.4, 0.3, 0.3, -0.12, 0.5, 0, "#fde68a").box(0.3, 0.26, 0.34, 0.2, 0.52, 0.1, "#bfdbfe")), idm = K.group(K.person({ c: "#7c3aed" }).g), kms = K.lock({ c: "#ca8a04" }), log = K.doc({ bar: "#0ea5e9" });
  const MD = { lb: K.router({ c: "#0f766e" }), vm: K.rack({ u: 4, h: 1.3, w: 1.1, d: 0.9 }), db: K.db({ r: 0.55, h: 1.05 }), bkt: { g: bucket, w: 1.3, h: 0.95 }, kms, iam: { g: idm, w: 1, h: 1.62 }, log }; idm.scale.setScalar(1);
  for (const r in AT) G.node(r, { at: AT[r], model: MD[r], s: r === "iam" ? 0.75 : 1, label: { lb: "Тэнцвэржүүлэгч", vm: "VM", db: "Өгөгдлийн сан", bkt: "Bucket", kms: "KMS", iam: "IAM", log: "Лог" }[r], wide: r !== "bkt" && r !== "vm" && r !== "db", tag: RS[r], hr: 0.85 });
  G.node("net", { at: [-3.1, 0.12, 2.9], model: K.cloud(), s: 0.6, tag: "Интернет (симуляц)" }); G.link("net", "lb"); G.link("lb", "vm"); G.link("vm", "db"); G.link("vm", "kms", { r: 0.02 }); G.link("kms", "db", { r: 0.02 });
  // аюулгүй байдлын бүлэг (security group) — хагас тунгалаг бөмбөлөг; нээлттэй бол улаан
  const sg = {}; for (const r of ["vm", "db", "bkt"]) { const m = new T.Mesh(K.geo("sgb", () => new T.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2)), K.own("#22c55e", { op: 0.2 })); m.scale.set(1.08, 1.75, 1.08); m.position.set(AT[r][0], 0.2, AT[r][2]); K.root.add(m); sg[r] = m; }
  const dr = K.drone(), dg = K.put(dr, 5.6, 3.2, 1, 0, 0.8), beam = K.beam([0, 3, 0], [0, 1, 0], { c: "#38bdf8", r: 0.07, op: 0.35 }); beam.show(false); X.tag(dg.g, "Тохиргооны аудит хийгч (CSPM)");
  const mk = Object.fromEntries(CK2.map((c) => { const same = CK2.filter((d) => d.res === c.res), i = same.indexOf(c), t = K.text(c.id, { h: 0.3, size: 60, color: "#ffffff", bg: c.w >= 8 ? "#b91c1c" : c.w >= 6 ? "#c2410c" : "#a16207" }), a = AT[c.res]; const fr = c.res === "lb" || c.res === "vm" || c.res === "db"; t.position.set(a[0] + (i - (same.length - 1) / 2) * 0.68, fr ? 0.42 : { bkt: K.small ? 2.85 : 2.05, kms: 2.0, iam: 2.35, log: 2.0 }[c.res], a[2] + (fr ? 0.98 : 0.1)); /* урд эгнээнийх нь нөөцийн өмнө: шошгон дор нуугдахгүй */ K.root.add(t); X.tag(t, `${c.id}: ${c.n}`, () => { X.setParam("c", c.id); paint(); }); return [c.id, t]; }));
  const inM = (c) => c.m.includes({ iaas: "i", paas: "p", saas: "s" }[X.p.svc]), mine = () => CK2.filter(inM), good = (c) => c.id === "C7" ? X.p.rot <= 90 : c.id === "C2" ? X.p.sg >= 24 : c.id === "C4" ? X.p.enc !== "none" : c.id === "C5" ? X.p.enc === "both" : st.fix.includes(c.id), fails = () => mine().filter((c) => !good(c)), comp = () => { const m = mine(), w = m.reduce((a, c) => a + c.w, 0); return w ? m.filter(good).reduce((a, c) => a + c.w, 0) / w : 1; }, resp = (i) => LAY[i][MI[X.p.svc]], score = () => st.ans.filter((a, i) => a === resp(i)).length;
  const D = duo(X, K, { title: "Тохиргооны аудит (CSPM)", draw(c, W, H) {
    const m = mine(); tx(c, "Тохиргооны аудит", 24, 30, { s: 32, w: 800, c: "#93c5fd" }); tx(c, `${nf(comp() * 100, 0)} %`, W - 24, 30, { s: 34, w: 800, a: "right", c: comp() >= 0.9 ? "#86efac" : "#fca5a5" });
    CK2.forEach((k, i) => { const y = 68 + i * 30, on = m.includes(k), f = st.found.includes(k.id), g = good(k); if (k.id === X.p.c) { c.fillStyle = "#1d4ed8"; c.fillRect(14, y - 14, W - 28, 28); } tx(c, k.id, 24, y, { s: 23, w: 800, c: on ? "#fde68a" : "#475569" }); tx(c, k.n, 88, y, { s: 23, c: on ? INK : "#475569", max: 560 }); tx(c, !on ? "үүл хариуцна" : !f ? "шалгаагүй" : g ? "✓ зөв" : `✘ жин ${k.w}`, W - 24, y, { s: 23, w: 800, a: "right", c: !on ? "#475569" : !f ? SUB : g ? "#86efac" : "#fca5a5" }); }); } },
  { title: "Гадаргуу ба түлхүүрийн эрсдэл", draw(c, W, H) {
    const n = 2 ** (32 - X.p.sg), k = keyRisk(X.p.rot); tx(c, "Халдлагын гадаргуу", 24, 32, { s: 32, w: 800, c: "#93c5fd" }); tx(c, `SSH-д хүрэх эх хаяг: 2^(32 − ${X.p.sg}) = ${nfi(n)}`, 24, 82, { s: 27, c: INK, max: W - 48 }); meter(c, 24, 104, W - 48, 22, (32 - X.p.sg) / 32, X.p.sg >= 24 ? C.ok : C.err, "#1e293b");
    tx(c, `Түлхүүрийн эргэлт T = ${X.p.rot} хоног → жилд ${nf(k, 1)} эрсдэлтэй хоног`, 24, 168, { s: 27, c: INK, max: W - 48 }); plot(c, 8, 186, W - 16, H - 192, [{ pts: [0, 730].map((t) => [t, keyRisk(t)]), c: "#f59e0b", w: 5 }, { pts: [[X.p.rot, k]], c: "#f87171", dots: 12, line: false }], { dark: true, xr: [0, 730], yr: [0, 200], xl: "Эргэлтийн хугацаа T, хоног", s: 24, ny: 3, lines: [{ x: 90, c: "#22c55e", n: "90 хоног" }] }); } });
  function paint() {
    const bad = fails(); slab.forEach((m, i) => { const a = st.ans[i]; m.material.color.copy(X.col(a < 0 ? "#64748b" : a !== resp(i) ? "#b91c1c" : a ? "#ea580c" : "#2563eb")); }); cur.position.set(-3.72, 0.31 + (LAY.length - 1 - st.q) * 0.37, 0.9);
    lm.set(K.small ? `${score()} / 7` : `${X.p.svc === "iaas" ? "IaaS" : X.p.svc === "paas" ? "PaaS" : "SaaS"}: ${score()} / 7 зөв`); CK2.forEach((c) => { mk[c.id].visible = st.found.includes(c.id) && bad.includes(c); mk[c.id].scale.setScalar(c.id === X.p.c ? 1.3 : 1); });
    const open = { vm: bad.some((c) => c.id === "C2"), db: bad.some((c) => c.id === "C3"), bkt: bad.some((c) => c.id === "C1") }; for (const r in sg) sg[r].material.color.copy(X.col(open[r] ? "#ef4444" : "#22c55e")); kms.open(X.p.rot > 90); for (const r in RS) { const f = bad.filter((c) => c.res === r && st.found.includes(c.id)); G.nodes[r].set({ halo: f.length ? (f.some((c) => c.w >= 8) ? "err" : "warn") : st.found.length ? "ok" : null }); G.nodes[r].g.visible = !(X.p.svc === "saas" && (r === "vm" || r === "db" || r === "lb" || r === "kms")); }
    sg.vm.visible = X.p.svc === "iaas"; sg.db.visible = X.p.svc !== "saas"; G.links.forEach((l) => { l.g.visible = G.nodes[l.a].g.visible && G.nodes[l.b].g.visible; l.set({ c: X.p.enc === "both" ? "#22c55e" : "#64748b" }); });
    const c = CK2.find((q) => q.id === X.p.c); X.act("fix", { disabled: !st.found.includes(c.id) || good(c) || !inM(c), n: `${c.id}-г засах` }); K.ui(`<b>${c.id}. ${esc(c.n)}</b><br>Нөөц: ${RS[c.res]} · жин ${c.w} · давхарга: ${LAY[c.lay][0]}<br>${!inM(c) ? "Энэ загварт үүлэн үйлчилгээ үзүүлэгч хариуцна." : `Засвар: ${esc(c.fix)}.${c.id === "C2" ? " «SSH эх хаяг» гулсуураар /24 ба түүнээс нарийн болгоно." : c.id === "C7" ? " Эргэлтийн хугацааг тохируулна." : c.id === "C4" || c.id === "C5" ? " Шифрлэлтийн тохиргоогоор." : ""}`}`); D.dirty();
  }
  function audit() {
    if (busy) return; busy = true; X.step(1); const rs = Object.keys(AT).filter((r) => mine().some((c) => c.res === r)); let i = 0; st.found = [];
    const go = () => { if (i >= rs.length) { beam.show(false); K.move(dg, [5.6, 3.2, 1], 0.8); busy = false; finish(); return; } const r = rs[i++], a = AT[r]; K.move(dg, [a[0], 3.0, a[2]], 0.45, { done() { beam.show(true); beam.set([a[0], 3.0, a[2]], [a[0], 0.3, a[2]]); K.tween(0.35, () => {}, () => { beam.show(false); mine().filter((c) => c.res === r).forEach((c) => st.found.push(c.id)); paint(); go(); }, "aud"); } }); }; go();
  }
  function finish() {
    st.n++; const b = fails(), c = comp(), crit = b.filter((q) => q.w >= 8), ok = c >= 0.9 && !crit.length; if (ok) X.step(3); X.row([X.p.svc.replace("aas", "aaS").replace(/^./, (q) => q.toUpperCase()), mine().length, b.length, +(c * 100).toFixed(0), `/${X.p.sg}`, +keyRisk(X.p.rot).toFixed(1)]); X.plot(0, st.n, +(c * 100).toFixed(1));
    X.result(`${ok ? "✔ <b>Аудит тэнцлээ</b>" : "✘ <b>Аудит тэнцсэнгүй</b>"}: нийцэл ${nf(c * 100, 0)} % (≥ 90), ноцтой ${crit.length}. ${b.length ? `Эхэлж засах: ${b.slice().sort((p, q) => q.w - p.w).slice(0, 3).map((q) => `${q.id} (${q.n.toLowerCase()})`).join("; ")}.` : "Бүх хяналт зөв."} ${CK2.length - mine().length ? `${CK2.length - mine().length} хяналтыг энэ загварт үйлчилгээ үзүүлэгч хариуцна.` : "IaaS-д бүх 11 хяналт үйлчлүүлэгчийн үүрэг."}`);
  }
  const answer = (v) => { X.step(0); st.ans[st.q] = v; const ok = v === resp(st.q); if (!ok) X.note(`${LAY[st.q][0]}: дахин бодоорой`, true); else { const i = st.ans.findIndex((a, j) => a !== resp(j)); if (i >= 0) st.q = i; else X.result(`✔ Хуваалцсан хариуцлагын загвар зөв: ${SVC[X.p.svc].split(" — ")[0]}-д ${LAY.filter((_, j) => resp(j)).map((l) => l[0].toLowerCase()).join(", ")} нь үйлчлүүлэгчийн үүрэг. Өгөгдөл ба хандалт аль ч загварт үйлчлүүлэгчид үлдэнэ.`); } paint(); };
  const flow = gate(1.1); let fi = 0;
  return {
    title: "Үүлэн орчны хариуцлага, тохиргооны аудит",
    goal: "Үйлчилгээний загвар бүрт <b>хэн юуг хариуцахыг</b> тогтоож, зохиомол үүлэн орчныг аудитлан буруу тохиргоог засаж, <b>нийцэл ≥ 90 %</b>, ноцтой зөрчил 0 болгох.",
    theory: "<p><b>Хуваалцсан хариуцлага</b> (shared responsibility): үйлчилгээ үзүүлэгч «үүлний» аюулгүй байдлыг, үйлчлүүлэгч «үүлэн доторх» тохиргоог хариуцна. IaaS → PaaS → SaaS болоход үйлчлүүлэгчийн давхарга цөөрөх ч <b>өгөгдөл ба хандалт</b> үргэлж үлдэнэ.</p><p><b>Халдлагын гадаргуу:</b> дүрмийн CIDR /m бол хандаж чадах эх хаяг n = 2<sup>32−m</sup>. 0.0.0.0/0 → 4.29·10⁹, /24 → 256.</p><p><b>Нийцлийн оноо</b> = Σ w(зөв) / Σ w(хамаарах), w — эрсдэлийн жин.</p><p><b>Түлхүүрийн эргэлт:</b> эргэлтийн үеийн санамсаргүй мөчид алдагдсан түлхүүр дунджаар T/2 хоног хүчинтэй үлдэнэ: эрсдэлтэй хоног ≈ λ·T/2 (загварт λ = 0.5 /жил).</p><p><b>Дугтуйлсан шифрлэлт</b> (envelope): өгөгдлийг DEK түлхүүрээр, DEK-ийг KMS доторх KEK-ээр шифрлэнэ; KEK хэзээ ч KMS-ээс гарахгүй.</p><p><b>Тохиргооны гажилт</b> (drift) гардаг тул аудит тасралтгүй байх ёстой.</p>",
    safety: LAW, kit: ["7 давхаргын хариуцлагын загвар", "VPC: нийтийн ба хувийн дэд сүлжээ", "Ачаалал тэнцвэржүүлэгч, VM, сан, bucket, KMS, IAM, лог", "Аудитын дрон (CSPM)", "11 хяналтын жагсаалт (C1–C11)"],
    steps: ["Давхарга бүрийг «Миний үүрэг» эсвэл «Үүлний үүрэг» гэж ангилна.", "«Аудит хийх» дарж буруу тохиргоог илрүүлнэ.", "Жин ихтэйгээс нь эхлэн засаж, SSH эх хаяг, шифрлэлт, түлхүүрийн эргэлтийг тохируулна.", "Дахин аудитлаж нийцэл ≥ 90 % болгоно.", "«Гажилт үүсгэх» дарж яагаад тасралтгүй аудит хэрэгтэйг шалгана."],
    params: [{ k: "svc", n: "Үйлчилгээний загвар", opts: Object.entries(SVC), v: "iaas" }, { k: "c", n: "Засах хяналт", opts: CK2.map((c) => [c.id, `${c.id} — ${c.n}`]), v: "C1" }, { k: "sg", n: "SSH эх хаягийн маск /m (0 = бүх интернет)", min: 0, max: 32, step: 4, v: 0 }, { k: "enc", n: "Шифрлэлт", opts: [["none", "Байхгүй"], ["rest", "Хадгалалтад (at rest, KMS)"], ["both", "Хадгалалт + дамжуулалт (TLS)"]], v: "none" }, { k: "rot", n: "Түлхүүрийн эргэлт T", u: "хоног", min: 30, max: 720, step: 30, v: 360 }],
    actions: [{ k: "aud", n: "Аудит хийх", icon: "search", pri: true }, { k: "fix", n: "C1-г засах", icon: "check" }, { k: "me", n: "Миний үүрэг", icon: "users" }, { k: "pro", n: "Үүлний үүрэг", icon: "board" }, { k: "drift", n: "Гажилт үүсгэх (drift)", icon: "shuffle" }, { k: "orig", n: "Эхний төлөв", icon: "reset" }, ...D.act],
    chart: { x: "Аудитын дугаар", y: "Нийцэл, %", type: "both", series: [{ n: "Нийцэл", c: "#16a34a" }], yr: [0, 100], lines: [{ y: 90, n: "зорилт 90 %", c: "#e11d48" }] }, cols: ["Загвар", "Хяналт", "Зөрчил", "Нийцэл, %", "SSH", "Эрсдэлт хоног"], view: eye(K), reset() { paint(); },
    onParam(k) { if (k === "svc" && st.sv !== X.p.svc) { st.sv = X.p.svc; st.ans = LAY.map(() => -1); st.q = 0; } if ((k === "sg" || k === "enc" || k === "rot") && st.found.length) X.step(2); paint(); },
    onAction(k) {
      if (k === "aud") audit(); else if (k === "me") answer(1); else if (k === "pro") answer(0);
      else if (k === "fix") { const c = CK2.find((q) => q.id === X.p.c); if (!st.found.includes(c.id) || !inM(c)) return; X.step(2); if (c.id === "C2") X.setParam("sg", 32); else if (c.id === "C7") X.setParam("rot", 90); else if (c.id === "C4") X.setParam("enc", "rest"); else if (c.id === "C5") X.setParam("enc", "both"); else if (!st.fix.includes(c.id)) st.fix.push(c.id); const nx = fails().filter((q) => st.found.includes(q.id)).sort((a, b) => b.w - a.w)[0]; if (nx) X.setParam("c", nx.id); paint(); }
      else if (k === "drift") { const r = rng(st.seed + ++st.drift * 17), a = r.shuffle(st.fix.slice()).slice(0, 2); if (!a.length) { X.note("Эхлээд зарим зөрчлийг засна уу", true); return; } st.fix = st.fix.filter((f) => !a.includes(f)); st.found = []; X.step(4); paint(); X.result("Инженерүүдийн гар өөрчлөлтөөс тохиргоо гажлаа. Дахин аудитлахгүй бол хэн ч мэдэхгүй — «Аудит хийх» дарж олно уу."); }
      else if (k === "orig") { Object.assign(st, { fix: [], found: [], ans: LAY.map(() => -1), q: 0, n: 0 }); X.setParam("sg", 0); X.setParam("enc", "none"); X.setParam("rot", 360); X.plotSet(0, []); X.result(null); paint(); } else if (k === "brd") D.swap();
    },
    tick(dt) { dr.spin(dt * 22); if (flow(dt)) { const b = fails(), o = (id) => b.some((c) => c.id === id), k = fi++ % 4; if (X.p.svc === "saas") { G.send(["net", "bkt"], { c: k === 1 ? C.err : "#38bdf8", size: 0.24, lost: k === 1 && !o("C1") ? 0.82 : undefined }); return; } if (k === 1) G.send(["net", "bkt"], { c: C.err, shape: "ball", size: 0.3, lost: o("C1") ? undefined : 0.8 }); else if (k === 3 && X.p.svc === "iaas") G.send(["net", "vm"], { c: C.err, shape: "ball", size: 0.3, lost: o("C2") ? undefined : 0.76 }); else G.send(["net", "lb", "vm", "db"], { c: X.p.enc === "both" ? C.ok : "#38bdf8", size: 0.24 }); } },
    read: () => [["Нийцэл", st.found.length ? nf(comp() * 100, 0) : "—", st.found.length ? "%" : ""], ["Нээлттэй зөрчил", st.found.length ? String(fails().length) : "—"], ["Хариуцлагын тест", `${score()} / 7`], ["SSH эх хаяг", nfi(2 ** (32 - X.p.sg))], ["Эрсдэлт хоног", nf(keyRisk(X.p.rot), 1), "/жил"]],
    snap: () => pack(st), load(s) { keep(st, s); if (!Array.isArray(st.ans) || st.ans.length !== 7) st.ans = LAY.map(() => -1); st.q = clamp(st.q | 0, 0, 6); st.sv = X.p.svc; busy = false; paint(); },
  };
};

/* ======================= ir — зөрчлийн хариу арга хэмжээ (NIST SP 800-61) ======================= */
// Тоон шалгалт: алдагдсан өгөгдөл ≤ нөөцлөлтийн завсар (RPO): 24 цагийн завсарт хамгийн ихдээ 24 цаг, дунджаар 12 цаг.
// Зогсолтын зардал = Σ хост·цаг·үнэ: 3 серверийг 2 цаг зогсооход 3·2·2.0 = 12 сая₮ (kost() ижил). Багийн нөөц: 4 хүн, 1 хостыг салгах 6 хүн·мин → 40 хост/цаг.
const SG3 = [["Оффис", 0.3, "#0ea5e9"], ["Сервер", 2, "#8b5cf6"], ["Үйлдвэрлэл", 4, "#f59e0b"]], segOf = (i) => Math.floor(i / 8), NH2 = 24, TASK = { tri: 60, iso: 6, pat: 80, era: 25, res: 30 };
const PH4 = ["Бэлтгэл", "Илрүүлэлт, шинжилгээ", "Хязгаарлах, устгах, сэргээх", "Дүгнэлт, сургамж"];
const ir0 = (seed) => ({ seed, t: 0, s: Array(NH2).fill(0), seg: [0, 0, 0], det: -1, con: -1, end: -1, tri: 0, pat: 0, w: [0, 0, 0], ord: { tri: 0, iso: 0, era: 0, res: 0 }, cost: 0, bad: 0, peak: 0, re: 0, log: [], done: 0 });
const kost = (st) => { let r = 0; for (let i = 0; i < NH2; i++) if (st.s[i] === 1 || st.s[i] === 2 || st.s[i] === 3 || st.seg[segOf(i)]) r += SG3[segOf(i)][1]; return r; };
// Нэг минутын алхам: тархалт → илрүүлэлт → багийн ажил (триаж → салгах → нөхөөс → цэвэрлэх → сэргээх) → зардал. ev(төрөл, хост, эх) — дүрслэлд
function irStep(st, p, ev = () => {}) {
  const r = rng(st.seed + st.t * 7919 + 13), s = st.s, act = [0, 0, 0]; if (st.t === 0) { s[2] = 1; act[0]++; } else s.forEach((v, i) => { if (v === 1 && !st.seg[segOf(i)]) act[segOf(i)]++; }); const tot = act[0] + act[1] + act[2], b = p.beta / 60, log = (m) => { st.log.push([st.t, m]); if (st.log.length > 14) st.log.shift(); };
  if (tot) for (let j = 0; j < NH2; j++) { const g = segOf(j); if (st.seg[g] || !(s[j] === 0 || (s[j] === 4 && st.pat < TASK.pat))) continue; const h = b * (act[g] / 8 + 0.35 * (tot - act[g]) / 16) * 4; if (r() < h) { if (s[j] === 4) st.re++; s[j] = 1; const src = s.map((v, i) => [v, i]).filter(([v, i]) => v === 1 && i !== j && !st.seg[segOf(i)]); ev("inf", j, src.length ? r.pick(src)[1] : j); } }
  const I = s.filter((v) => v === 1).length; st.peak = Math.max(st.peak, s.filter((v) => v >= 1 && v <= 3).length);
  if (st.det < 0 && (r() < 1 - (1 - 0.012 * p.edr / 100) ** I || I >= 9)) { st.det = st.t; log(I >= 9 ? "Хэрэглэгчид гомдол гаргав: файл нээгдэхгүй" : "EDR сэжигтэй зан төлөв илрүүлэв"); ev("det"); }
  if (st.det >= 0) {
    const k = p.play ? 1 : 2.2; let cap = p.team;
    if (st.ord.tri && st.tri < TASK.tri && cap > 0) { const u = Math.min(cap, 2); cap -= u; st.tri += u / k; if (st.tri >= TASK.tri) { st.tri = TASK.tri; log(`Хамрах хүрээ тогтоогдов: ${s.filter((v) => v === 1).length} идэвхтэй халдвар`); ev("tri"); } }
    if (st.ord.iso && cap > 0) { const L = s.map((v, i) => [v, i]).filter(([v]) => v === 1), vis = st.tri >= TASK.tri ? L : L.slice(0, 1); if (vis.length) { st.w[0] += cap / (TASK.iso * k); cap = 0; while (st.w[0] >= 1 && vis.length) { st.w[0] -= 1; const [, i] = vis.shift(); s[i] = 2; ev("iso", i); } } }
    if (st.ord.era && cap > 0 && st.pat < TASK.pat) { const u = cap / 2; cap -= u; st.pat += u / (p.play ? 1 : 1.5); if (st.pat >= TASK.pat) { st.pat = TASK.pat; log("Эх эмзэг байдал нөхөгдөв, нууц үгүүд солигдов"); } }
    if (st.ord.era && cap > 0) { const L = s.map((v, i) => [v, i]).filter(([v]) => v === 2); if (L.length) { st.w[1] += cap / TASK.era; cap = 0; while (st.w[1] >= 1 && L.length) { st.w[1] -= 1; const [, i] = L.shift(); s[i] = 3; ev("era", i); } } }
    if (st.ord.res && cap > 0) { const L = s.map((v, i) => [v, i]).filter(([v]) => v === 3).reverse(); if (L.length) { st.w[2] += cap / (TASK.res * (st.bkp ? 3 : 1)); while (st.w[2] >= 1 && L.length) { st.w[2] -= 1; const [, i] = L.shift(); s[i] = 4; ev("res", i); } } }
    if (!p.off && !st.bkp && s[15] === 1) { st.bkp = 1; log("Нөөц хуулбар сүлжээнд байсан тул эвдэгдэв!"); }
    const live = s.some((v, i) => v === 1 && !st.seg[segOf(i)]); if (!live && st.con < 0) { st.con = st.t; log("Тархалт зогсов (хязгаарлагдсан)"); } if (live && st.con >= 0 && st.end < 0) { st.con = -1; log("Халдвар дахин тархаж эхлэв"); }
    if (st.end < 0 && s.every((v) => v === 0 || v === 4) && !st.seg.some(Boolean) && st.pat >= TASK.pat) { st.end = st.t; log("Бүх үйлчилгээ сэргэв"); ev("end"); }
  }
  if (st.end < 0) st.cost += kost(st) / 60; st.t++;
}
const irLoss = (st, p) => { const srv = st.s.reduce((a, v, i) => a + (segOf(i) === 1 && v >= 1 ? 1 : 0), 0); return srv * (st.bkp ? 72 : p.bk / 2) * 0.15; };
M.ir = (X, K) => {
  let st = ir0(seed0()), hist = []; const run = { on: false, a: 0 }, HP = (i) => [-2.9 + segOf(i) * 3.55 + (i % 2) * 1.35, 0.2, -1.35 + Math.floor((i % 8) / 2) * 1.2];
  K.put(K.plate(14.4, 6.8, "#334155"));
  const pl = SG3.map((g, i) => { const x = -2.22 + i * 3.55; K.put(K.plate(3.3, 5.3, "#1e293b"), x, 0.05, 0.4); floorText(K, g[0].toUpperCase(), x, 2.82, 0.32, "#e2e8f0", 0.18); const w = K.sculpt("iwall", (s) => s.box(3.3, 0.55, 0.07, 0, 0, -2.6, "#22d3ee").box(3.3, 0.55, 0.07, 0, 0, 2.6, "#22d3ee").box(0.07, 0.55, 5.2, -1.62, 0, 0, "#22d3ee").box(0.07, 0.55, 5.2, 1.62, 0, 0, "#22d3ee")); w.position.set(x, 0.16, 0.4); w.visible = false; K.root.add(w); return w; });
  const G = K.graph({ v: 6 }); for (let i = 0; i < NH2; i++) { const body = K.sculpt("irh" + (segOf(i)), (s) => segOf(i) === 0 ? s.rbox(0.72, 0.5, 0.1, 0.03, 0, 0.2, 0, "#1e293b").box(0.1, 0.22, 0.06, 0, 0, 0, "#94a3b8").box(0.4, 0.04, 0.3, 0, 0, 0, "#94a3b8") : segOf(i) === 1 ? s.rbox(0.85, 0.34, 0.75, 0.03, 0, 0, 0, "#475569").box(0.8, 0.05, 0.02, 0, 0.08, 0.38, "#94a3b8").box(0.8, 0.05, 0.02, 0, 0.2, 0.38, "#94a3b8") : s.cyl(0.36, 0.42, 0.36, 0, 0, 0, "#57534e").cyl(0.1, 0.1, 0.3, 0.16, 0.36, 0, "#a8a29e").box(0.3, 0.22, 0.4, -0.1, 0.3, 0, "#78716c")); G.node("h" + i, { at: HP(i), model: { g: body, w: 0.9, h: 0.6 }, hr: 0.55, ay: 0.35, tag: `${SG3[segOf(i)][0]} ${i % 8 + 1}${i === 15 ? " (нөөцийн сервер)" : ""}` }); }
  const cap = K.inst(K.geo("icap", () => new K.T.SphereGeometry(0.17, 14, 10)), NH2, { glow: true });
  // зүүн: NIST-ийн 4 үе шат, баг, нөөцийн сан
  const ph = PH4.map((n, i) => { const g = K.group(K.sculpt("phs" + i, (s) => s.cyl(0.42, 0.46, 0.14, 0, 0, 0, "#1e293b").cyl(0.34, 0.34, 0.08, 0, 0.14, 0, "#475569"))), l = K.led(0, 0.32, 0, 0.16, "off"), t = K.text(String(i + 1), { h: 0.3, size: 64, color: "#ffffff", bg: "#0f172a" }); t.position.set(0, 0.17, 0.5); g.add(l, t); g.position.set(-6.25 + (i % 2) * 1.15, 0.12, -2.2 + Math.floor(i / 2) * 1.1); K.root.add(g); X.tag(g, `NIST SP 800-61: ${i + 1}. ${n}`); return l; });
  const vault = K.put(K.db({ c: "#0f766e", r: 0.45, h: 0.8 }), -6.2, 0.12, 0.75), vl = K.put(K.lock(), -5.3, 0.12, 0.8, 0, 0.7); X.tag(vault.g, "Нөөц хуулбар (backup)"); const men = Array.from({ length: 8 }, (_, i) => { const m = K.put(K.person({ c: i % 2 ? "#0ea5e9" : "#16a34a" }), -6.6 + (i % 4) * 0.62, 0.12, 2 + Math.floor(i / 4) * 0.75, 0, 0.5); X.tag(m.g, "Хариу арга хэмжээний баг (CSIRT)"); return m.g; });
  const lT = K.label("", K.small ? [-5.3, 0, 4.3] : [-5.65, 0, 3.15], { cls: "big" }), lS = K.label("", [1.4, 2.0, -1.6]);
  const P = () => ({ beta: X.p.beta, edr: X.p.edr, team: Math.round(X.p.team), play: !!X.p.play, off: !!X.p.off, bk: X.p.bk }), clk = (t) => `${String(8 + Math.floor(t / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`, vis = (i) => st.s[i] !== 1 || st.tri >= TASK.tri || (st.det >= 0 && i === st.s.indexOf(1)), phase = () => st.done ? 3 : st.end >= 0 ? 3 : st.det < 0 ? 0 : st.tri >= TASK.tri || st.ord.iso || st.seg.some(Boolean) ? 2 : 1;
  const HX = ["#64748b", "#ef4444", "#f59e0b", "#38bdf8", "#22c55e"], cnt = (v) => st.s.filter((q) => q === v).length;
  const D = duo(X, K, { title: "Үйл явдлын тэмдэглэл", draw(c, W, H) {
    const p = phase(); tx(c, `${clk(st.t)} · ${p + 1}. ${PH4[p]}`, 24, 32, { s: 31, w: 800, c: "#93c5fd", max: W - 48 }); for (let i = 0; i < 4; i++) { c.fillStyle = i < p ? C.ok : i === p ? C.warn : "#1e293b"; c.fillRect(24 + i * (W - 48) / 4, 58, (W - 48) / 4 - 8, 10); }
    const L = st.log.slice(-5); L.forEach(([t, m], i) => { const y = 102 + i * 41; tx(c, clk(t), 24, y, { s: 27, m: true, c: "#fde68a" }); tx(c, m, 132, y, { s: 26, c: i === L.length - 1 ? "#ffffff" : SUB, max: W - 156 }); }); if (!L.length) tx(c, st.t ? "Илрээгүй байна…" : "Зөрчил эхлээгүй", 24, 110, { s: 28, c: SUB });
    [["Триаж", st.tri / TASK.tri, "#38bdf8", st.ord.tri], ["Нөхөөс", st.pat / TASK.pat, "#a78bfa", st.ord.era]].forEach(([n, f, h, o], i) => { const x = 24 + i * (W / 2 - 12); tx(c, n, x, H - 60, { s: 25, c: o ? INK : "#64748b" }); meter(c, x + 110, H - 70, W / 2 - 170, 20, f, h, "#1e293b"); }); tx(c, `Баг ${X.p.team} хүн · ажилд: ${[st.ord.tri && st.tri < TASK.tri ? "триаж" : "", st.ord.iso ? "салгах" : "", st.ord.era ? "цэвэрлэх" : "", st.ord.res ? "сэргээх" : ""].filter(Boolean).join(", ") || "тушаал хүлээж байна"}`, 24, H - 22, { s: 25, c: "#86efac", max: W - 48 }); } },
  { title: "Хохирол, хэмжүүр", draw(c, W, H) {
    const ls = irLoss(st, P()); tx(c, "Хохирлын хяналт", 24, 32, { s: 32, w: 800, c: "#93c5fd" }); tx(c, `${nf(st.cost + ls, 1)} сая₮`, W - 24, 32, { s: 34, w: 800, a: "right", c: "#fca5a5" }); plot(c, 8, 56, W * 0.6, H - 64, [{ pts: hist.map((h) => [h[0] / 60, h[1]]), c: "#f87171", fill: true, n: "Халдвартай" }, { pts: hist.map((h) => [h[0] / 60, h[2]]), c: "#fbbf24", n: "Зогссон" }], { dark: true, yr: [0, 30], xr: [0, Math.max(4, st.t / 60)], xl: "Цаг", s: 24, ny: 4 });
    [["MTTD", st.det >= 0 ? st.det : null], ["MTTC", st.con >= 0 ? st.con - st.det : null], ["MTTR", st.end >= 0 ? st.end - st.det : null]].forEach(([n, v], i) => { const y = 92 + i * 60; tx(c, n, W * 0.64, y, { s: 28, c: INK }); tx(c, v == null ? "—" : `${nfi(v)} мин`, W - 24, y, { s: 28, w: 800, a: "right", c: "#f8fafc" }); }); tx(c, `Зогсолт ${nf(st.cost, 1)}`, W * 0.64, 278, { s: 26, c: SUB, max: W * 0.34 }); tx(c, `Өгөгдөл ${nf(ls, 1)}`, W * 0.64, 320, { s: 26, c: SUB, max: W * 0.34 }); tx(c, `RPO ≤ ${st.bkp ? 72 : X.p.bk} цаг`, W * 0.64, 362, { s: 26, c: st.bkp ? "#fca5a5" : SUB, max: W * 0.34 }); } });
  function paint() {
    for (let i = 0; i < NH2; i++) { const [x, y, z] = HP(i), v = vis(i) ? st.s[i] : 0; cap.set(i, x, y + (segOf(i) === 0 ? 0.95 : 0.85), z, v === 1 ? 1.35 : 1); cap.color(i, HX[v]); G.nodes["h" + i].set({ halo: v === 1 ? "err" : v === 2 ? "warn" : null }); } pl.forEach((w, i) => { w.visible = !!st.seg[i]; }); const p = phase(); ph.forEach((l, i) => l.state(i < p ? "ok" : i === p ? "warn" : "off")); men.forEach((m, i) => { m.visible = i < X.p.team; });
    vl.open(!X.p.off); lT.set(clk(st.t)); lS.set(st.det < 0 ? (st.t ? "Хэвийн мэт харагдана…" : "Системүүд хэвийн") : `Халдвар ${st.tri >= TASK.tri ? cnt(1) : "?"} · салгасан ${cnt(2)} · сэргэсэн ${cnt(4)}`).hot(st.det >= 0 && cnt(1) > 0);
    const g = +X.p.sg; X.act("seg", { n: `${SG3[g][0]}: ${st.seg[g] ? "холбох" : "салгах"}`, on: !!st.seg[g], disabled: st.det < 0 }); for (const k of ["tri", "iso", "era", "res"]) X.act(k, { on: !!st.ord[k], disabled: st.det < 0 || st.done }); X.act("close", { disabled: st.end < 0 }); X.act("run", { n: run.on ? "Түр зогсоох" : st.t ? "Үргэлжлүүлэх" : "Зөрчил эхлүүлэх", icon: run.on ? "pause" : "play" }); D.dirty();
  }
  const walk = (i) => { const m = men[i % Math.max(1, Math.round(X.p.team))], a = [-6.6 + (men.indexOf(m) % 4) * 0.62, 0.12, 2 + Math.floor(men.indexOf(m) / 4) * 0.75], q = HP(i); K.move(m, [q[0] + 0.5, 0.2, q[2] + 0.35], 0.5, { done() { K.tween(0.5, () => {}, () => K.move(m, a, 0.5), "w" + i); } }); };
  const ev = (k, i, j) => { if (k === "inf") { if (st.det >= 0 && i !== j) G.send(["h" + j, "h" + i], { c: C.err, shape: "ball", size: 0.3 }); } else if (k === "iso" || k === "era" || k === "res") walk(i); else if (k === "det") { run.on = X.p.auto ? true : false; X.note("Зөрчил илэрлээ! Хариу арга хэмжээгээ эхлүүлнэ үү", true); X.step(0); X.result(`Зөрчил <b>${st.det} минутын дараа</b> илэрлээ (MTTD). Одоо триажаар хүрээг тогтоож, тархалтыг эрт хязгаарлана: минут тутам хохирол өсөж байна.`); } };
  function verdict() {
    const p = P(), ls = irLoss(st, p), tot = st.cost + ls, c = st.con - st.det, t = [[c <= 30, `MTTC ${c} мин (≤ 30)`], [st.end - st.det <= 240, `MTTR ${st.end - st.det} мин (≤ 240)`], [tot <= 100, `нийт хохирол ${nf(tot, 1)} сая₮ (≤ 100)`], [st.re === 0, st.re ? `${st.re} хост дахин халдварласан` : "дахин халдвар гараагүй"]], ok = t.every((q) => q[0]); st.done = 1; X.step(5);
    X.row([`${p.team} хүн${p.play ? ", төлөвлөгөөтэй" : ""}`, st.det, c, st.end - st.det, st.peak, +st.cost.toFixed(1), +ls.toFixed(1)]);
    X.result(`${ok ? "✔ <b>Хариу арга хэмжээ амжилттай.</b>" : "✘ <b>Сайжруулах шаардлагатай.</b>"} ${t.map((q) => (q[0] ? "✔ " : "✘ ") + q[1]).join("; ")}. <b>Сургамж:</b> ${st.det > 90 ? "илрүүлэлт удаан — EDR хамралтыг нэмэх; " : ""}${c > 30 ? "хязгаарлалт удаан — сегментийг эрт салгах, төлөвлөгөөгөө дадлагажуулах; " : ""}${st.bkp ? "нөөц хуулбар сүлжээнд байсан тул эвдэгдсэн — салангид хуулбар (3-2-1) хадгалах; " : ls > 10 ? "нөөцлөлтийн завсрыг богиносгох; " : ""}${st.re ? "эмзэг байдлыг нөхөхөөс өмнө сэргээсэн тул дахин халдварласан; " : ""}${ok ? "бэлтгэл ба зөв дараалал хохирлыг бууруулсан." : "бэлтгэлээ сайжруулаад дахин ажиллуулна уу."}`);
  }
  const reset2 = (sd) => { st = ir0(sd); hist = [[0, 0, 0]]; run.on = false; run.a = 0; G.clear(); X.plotSet(0, []); X.plotSet(1, []); };
  const order = (k) => { st.ord[k] = st.ord[k] ? 0 : 1; if (k === "tri") X.step(1); if (k === "iso") X.step(2); if (k === "era") X.step(3); if (k === "res") { X.step(4); if (st.pat < TASK.pat) X.note("Анхаар: эмзэг байдал нөхөгдөөгүй бол сэргээсэн хост дахин халдварлана", true); } if (k === "iso" && st.tri < TASK.tri) X.note("Триаж дуусаагүй тул зөвхөн илэрсэн ганц хост харагдаж байна"); st.log.push([st.t, `Тушаал: ${{ tri: "триаж, шинжилгээ", iso: "халдвартай хостыг салгах", era: "цэвэрлэх, эмзэг байдлыг нөхөх", res: "нөөцөөс сэргээх" }[k]}${st.ord[k] ? "" : " — зогсоов"}`]); run.on = true; paint(); };
  const g1 = gate(5);
  return {
    title: "Зөрчлийн хариу арга хэмжээ: NIST SP 800-61",
    goal: "24 хосттой зохиомол байгууллагад тархаж буй зөрчлийг <b>илрүүлэх → хязгаарлах → устгах → сэргээх → сургамж</b> дарааллаар удирдаж, <b>MTTC ≤ 30 мин</b>, <b>MTTR ≤ 4 цаг</b>, нийт хохирлыг <b>≤ 100 сая₮</b>-д барих.",
    theory: "<p><b>NIST SP 800-61 Rev. 2</b>-ын амьдралын мөчлөг: 1) бэлтгэл; 2) илрүүлэлт ба шинжилгээ; 3) хязгаарлах, устгах, сэргээх; 4) зөрчлийн дараах үйл ажиллагаа. (2025 оны Rev. 3 нь зөвлөмжийг NIST CSF 2.0-ийн функцүүдээр зохион байгуулсан.)</p><p><b>Хэмжүүр:</b> MTTD — эхэлснээс илэрсэн хүртэл, MTTC — илэрснээс тархалт зогссон хүртэл, MTTR — илэрснээс бүрэн сэргэсэн хүртэл.</p><p><b>Тархалт:</b> хостын минутад халдварлах магадлал ∝ β·(I<sub>сегмент</sub>/8 + 0.35·I<sub>бусад</sub>/16). Сегментийг салгавал хоёр нэмэгдэхүүн хоёулаа 0 болох ч тухайн сегментийн бүх үйлчилгээ зогсоно.</p><p><b>Хохирол</b> = Σ хост·цаг·үнэ + алдагдсан өгөгдөл. <b>RPO</b> ≤ нөөцлөлтийн завсар Δ (дунджаар Δ/2), <b>RTO</b> — зөвшөөрөгдөх сэргээх хугацаа.</p><p><b>3-2-1 дүрэм:</b> 3 хуулбар, 2 төрлийн хэрэгсэл, 1 нь салангид. Сүлжээнд холбоотой хуулбар халдвартай хамт эвдэгдэнэ.</p><p>Эмзэг байдлыг нөхөхөөс өмнө сэргээвэл хост дахин халдварлана.</p>",
    safety: LAW + "<p>Бодит зөрчилд: нотлох баримтыг (санах ой, лог) устгахаас өмнө хадгалж, удирдлага, хууль зүйн алба, холбогдох төвд мэдэгдэнэ.</p>",
    kit: ["24 хост: оффис, сервер, үйлдвэрлэлийн сегмент", "Хариу арга хэмжээний баг (CSIRT) 1–8 хүн", "EDR мэдрэгч, нөөцийн сан", "NIST-ийн 4 үе шатны заагч", "Хохирол ба хугацааны самбар"],
    steps: ["Бэлтгэлээ (EDR, баг, нөөцлөлт) тохируулаад «Зөрчил эхлүүлэх» дарж илрэхийг хүлээнэ.", "«Триаж» тушаалаар хамрах хүрээг тогтооно.", "Халдвартай сегмент эсвэл хостыг салгаж тархалтыг зогсооно.", "«Устгах»-аар эмзэг байдлыг нөхөж, хостыг цэвэрлэнэ.", "«Сэргээх»-ээр нөөцөөс сэргээж, сегментийг буцаан холбоно.", "«Зөрчлийг хаах» дарж сургамжаа гаргаад бэлтгэлээ сайжруулан давтана."],
    params: [{ k: "sg", n: "Сонгосон сегмент", opts: SG3.map((g, i) => [String(i), `${g[0]} — ${nf(g[1], 1)} сая₮/хост·цаг`]), v: "0" }, { k: "beta", n: "Тархах хурд β", u: "/цаг", min: 0.4, max: 2.4, step: 0.1, v: 1.2 }, { k: "edr", n: "EDR хамралт", u: "%", min: 0, max: 100, step: 10, v: 50 }, { k: "team", n: "Багийн хүн", min: 1, max: 8, step: 1, v: 4 }, { k: "play", n: "Дадлагажуулсан төлөвлөгөө (playbook)", bool: true, v: false }, { k: "bk", n: "Нөөцлөлтийн завсар", u: "цаг", min: 1, max: 48, step: 1, v: 24 }, { k: "off", n: "Салангид нөөц хуулбар (3-2-1)", bool: true, v: false }, { k: "spd", n: "Хурд", u: "мин/с", min: 2, max: 40, step: 2, v: 10 }, { k: "auto", n: "Илрэхэд зогсохгүй үргэлжлүүлэх", bool: true, v: false }],
    actions: [{ k: "run", n: "Зөрчил эхлүүлэх", icon: "play", pri: true }, { k: "tri", n: "Триаж", icon: "search" }, { k: "seg", n: "Сегмент салгах", icon: "bolt" }, { k: "iso", n: "Хост салгах", icon: "minus" }, { k: "era", n: "Устгах, нөхөх", icon: "x" }, { k: "res", n: "Сэргээх", icon: "reset" }, { k: "close", n: "Зөрчлийг хаах", icon: "check" }, { k: "new", n: "Шинэ зөрчил", icon: "shuffle" }, ...D.act],
    chart: { x: "Цаг", y: "Хост", series: [{ n: "Халдвартай", c: "#e11d48" }, { n: "Зогссон", c: "#f59e0b" }], yr: [0, 24] }, cols: ["Бэлтгэл", "MTTD", "MTTC", "MTTR", "Оргил", "Зогсолт, сая₮", "Өгөгдөл, сая₮"], view: eye(K), reset() { reset2(st.seed); paint(); },
    onParam() { paint(); },
    onAction(k) {
      if (k === "run") { if (st.done) { reset2(seed0()); X.result(null); } run.on = !run.on; paint(); } else if (k === "new") { reset2(seed0()); X.result(null); paint(); } else if (k === "brd") D.swap();
      else if (k === "seg") { if (st.det < 0) return; const g = +X.p.sg; st.seg[g] = st.seg[g] ? 0 : 1; X.step(2); st.log.push([st.t, `${SG3[g][0]} сегмент ${st.seg[g] ? "салгагдав" : "холбогдов"}`]); run.on = true; paint(); } else if (k === "close") { if (st.end >= 0 && !st.done) { verdict(); run.on = false; paint(); } } else if (k in st.ord && st.det >= 0 && !st.done) order(k);
    },
    tick(dt) { if (!run.on || st.end >= 0 || st.t > 2880) { if (run.on) { run.on = false; if (st.end < 0) X.result("48 цаг өнгөрөв: зөрчлийг хязгаарлаж чадаагүй. Илрүүлэлт, тушаалын дарааллаа эргэн хараарай."); else X.note("Үйлчилгээ бүрэн сэргэв — «Зөрчлийг хаах» дарж дүгнэнэ"); paint(); } return; } run.a += dt * X.p.spd; let n = 0; const p = P(); while (run.a >= 1 && run.on && n++ < 8) { run.a -= 1; irStep(st, p, ev); if (st.t % 10 === 0) { const I = cnt(1) + cnt(2), dn = st.s.filter((v, i) => (v >= 1 && v <= 3) || st.seg[segOf(i)]).length; hist.push([st.t, I, dn]); if (hist.length > 300) hist.shift(); X.plot(0, st.t / 60, I); X.plot(1, st.t / 60, dn); } } if (n && (g1(dt) || !run.on)) paint(); },
    read: () => [["Цаг", clk(st.t)], ["Үе шат", `${phase() + 1}. ${PH4[phase()].split(",")[0]}`], ["Халдвартай хост", st.det < 0 ? "илрээгүй" : st.tri >= TASK.tri ? String(cnt(1)) : "тодорхойгүй"], ["Зогсолтын үнэ", nf(kost(st), 1), "сая₮/цаг"], ["Нийт хохирол", nf(st.cost + irLoss(st, P()), 1), "сая₮"], ["Нөөц", st.bkp ? "эвдэгдсэн" : "бүрэн"]],
    snap: () => pack({ ...st, run: run.on ? 1 : 0, hist: hist.filter((_, i) => i % Math.ceil(hist.length / 60) === 0).map((h) => h.map(Math.round)) }), load(s) { const z = ir0(s?.seed || 1); st = keep(z, s); st.bkp = s?.bkp ? 1 : 0; if (!Array.isArray(st.s) || st.s.length !== NH2) st = ir0(st.seed); hist = Array.isArray(s?.hist) ? s.hist : [[0, 0, 0]]; run.on = !!s?.run; run.a = 0; paint(); },
  };
};

KIT.engine("csec", M);
})();
