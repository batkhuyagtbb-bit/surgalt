/* surgalt.mn — лабораторийн хөдөлгүүрүүд (химийн): титрлэлт (titr), спектрофотометр (spec), дулаан (heat), урвалын хурд (rate).
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. titr — бусад хөдөлгүүрийн жишиг загвар. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * Math.min(1, Math.max(0, t))).toString(16).padStart(2, "0")).join(""); };
const sig = (x) => 1 / (1 + Math.exp(-x));
// Хамтрагчаас ирсэн snapshot-ийг load() дотор шалгах (гүнзгий хамгаалалт): төгсгөлтэй, мужид хавчсан тоо
const sNum = (v, a, b, d = 0) => { v = +v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
const sInt = (v, a, b, d = 0) => Math.round(sNum(v, a, b, d));
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);

/* ======================= titr — титрлэлт ======================= */
L.sim("titr", (X, mode) => {
  const CFG = {
    sa: { title: "Хүчтэй хүчлийг шүлтээр титрлэх (HCl + NaOH)", kind: "ph", an: "HCl", ti: "NaOH", Ka: 0, Va: 25, ind: "php" },
    wa: { title: "Сул хүчлийг шүлтээр титрлэх (CH₃COOH + NaOH)", kind: "ph", an: "CH₃COOH", ti: "NaOH", Ka: 1.8e-5, Va: 25, ind: "php" },
    food: { title: "Сүүний хүчиллэг — Тернерийн градус (°T)", kind: "ph", an: "Сүү", ti: "NaOH 0.1 н", Ka: 1.38e-4, Va: 10, ind: "php", food: true },
    hard: { title: "Усны хатуулаг — комплексонометр (Трилон Б)", kind: "edta", an: "Ус (pH 10 буфер)", ti: "Трилон Б 0.025 М", Va: 100 },
    redox: { title: "Перманганатометр: Fe²⁺-ийг KMnO₄-аар титрлэх", kind: "redox", an: "FeSO₄ (H₂SO₄-тай)", ti: "KMnO₄", Va: 25 },
  };
  const C = CFG[mode] || CFG.sa, kind = C.kind, Kw = 1e-14;
  const IND = { php: ["Фенолфталеин", 8.2, 10.0, "#f8fafc", "#e0218a"], mo: ["Метил улбар шар", 3.1, 4.4, "#e23b3b", "#f4b63c"], bb: ["Бромтимол цэнхэр", 6.0, 7.6, "#e3cf3a", "#2563eb"] };
  const MILK = { fresh: ["Шинэ сүү", 17], sour: ["Исэлсэн сүү", 30], kefir: ["Тараг", 95] };
  const HARD = { soft: ["Булгийн ус", 1.2], mid: ["Цоргоны ус", 3.6], hard: ["Гүний худгийн ус", 7.8] };

  /* ---- 3D ---- */
  const bx = -1.6, bz = 0.4;
  const base = X.add(X.rbox(3.0, 0.18, 3.6, 0.06, "#2b3340", { r: 0.4 }), bx, 0, bz - 0.4);
  X.add(X.cyl(0.07, 0.07, 9.6, "#c7ccd4", { m: 0.85, r: 0.25 }), bx, 0.18, bz - 1.8);
  X.add(X.box(0.26, 0.26, 0.26, "#374151", { m: 0.5 }), bx, 7.5, bz - 1.8);
  const arm = X.add(X.cyl(0.04, 0.04, 1.75, "#c7ccd4", { m: 0.85, r: 0.25 }), bx, 7.63, bz - 1.8); arm.rotation.x = Math.PI / 2; arm.position.z = bz - 0.93;
  X.add(X.box(0.34, 0.3, 0.12, "#475569", { m: 0.4 }), bx, 7.48, bz - 0.06);
  const stir = X.hotplate({ color: "#f8fafc" }); X.add(stir.g, bx, 0.18, bz);
  X.tag(stir.g, "Соронзон хутгагч — дарж асаах/унтраах", () => X.setParam("stir", !X.p.stir));
  const fy = 0.18 + stir.topY;
  const flask = X.vessel("flask", { r: 0.9, h: 2.1, color: "#dbeafe", op: 0.4, level: 0.2 }); X.add(flask.g, bx, fy, bz);
  X.tag(flask.g, `Конус колба — ${C.an}`);
  const bar = X.add(X.cyl(0.05, 0.05, 0.42, "#ffffff", { r: 0.3 }), bx, fy + 0.07, bz); bar.rotation.z = Math.PI / 2;
  const bur = X.vessel("burette", { r: 0.1, h: 6.2, color: kind === "redox" ? "#6b1d7a" : "#e8f4ff", op: kind === "redox" ? 0.92 : 0.45, level: 1, marks: 50, every: 5, markLabels: (i) => 50 - i });
  X.add(bur.g, bx, 3.2, bz); X.tag(bur.g, `Бюретка 50 мл — ${C.ti}`);
  X.tag(bur.stopcock, "Бюреткийн цорго — дарж нээх/хаах", () => { flowOpen = !flowOpen; X.act("drip", { on: flowOpen }); });
  const meter = X.device({ w: 2.5, h: 1.5, d: 1.7, color: "#eef2f7", label: kind === "redox" ? "Потенциометр" : kind === "edta" ? "pM / өнгө" : "pH-метр", screen: { w: 1.8, h: 0.62, y: 1.05 }, knobs: [[-0.75, 0.45], [0.75, 0.45]] });
  X.add(meter.g, 2.0, 0, -0.4, -0.35); X.tag(meter.g, kind === "redox" ? "Потенциометр (Pt электрод)" : "pH-метр");
  const probe = X.add(X.cyl(0.06, 0.06, 2.7, "#e2e8f0", { r: 0.2 }), bx + 0.28, fy + 0.25, bz + 0.15); probe.rotation.z = -0.12;
  X.add(X.cyl(0.09, 0.09, 0.5, "#1f2937"), bx + 0.6, fy + 2.85, bz + 0.15).rotation.z = -0.12;
  X.tag(probe, kind === "redox" ? "Платин электрод" : "Шилэн электрод");
  X.wire([bx + 0.65, fy + 3.3, bz + 0.15], [1.25, 0.9, -0.1], "#1f2937", { sag: 1.6 });
  X.add(X.bottle({ label: C.ti.split(" ")[0], color: kind === "redox" ? "#4c1d95" : "#7c5a2b" }), 0.9, 0, -2.3);
  X.add(X.bottle({ label: kind === "ph" ? (C.food ? "Сүү" : C.an) : kind === "edta" ? "Буфер" : "H₂SO₄", color: "#0e7490", h: 1.1 }), 1.9, 0, -2.5);
  if (kind !== "redox") X.add(X.bottle({ label: "Индик.", color: "#9d174d", h: 0.75, r: 0.25 }), 2.8, 0, -2.2);
  const lblV = X.label("", [bx + 1.3, 3.6, bz + 0.2], { cls: "big" });
  X.label("Бюретка", [bx, 9.6, bz]); X.label(meter.scr ? (kind === "redox" ? "Потенциометр" : "pH-метр") : "", [2.0, 1.9, -0.3]);

  /* ---- химийн тооцоо ---- */
  let V = 0, flowOpen = false, holding = false, ep = null, lastPlot = -1, shown = "#f8fafc", acc = 0;
  const Va = () => C.Va / 1000;
  const Ca = () => C.food ? MILK[X.p.milk][1] / 1000 : kind === "edta" ? HARD[X.p.water][1] / 1000 : X.p.ca;
  const Cb = () => C.food ? 0.1 : kind === "edta" ? 0.025 : kind === "redox" ? X.p.cb : X.p.cb;
  function pH(v) {
    const vt = Va() + v / 1000, na = Ca() * Va(), nb = Cb() * v / 1000;
    if (!C.Ka) { const d = (na - nb) / vt; return -Math.log10(d / 2 + Math.sqrt(d * d / 4 + Kw)); }
    const Ct = na / vt, Na = nb / vt; let lo = 0, hi = 14;
    for (let i = 0; i < 64; i++) { const m = (lo + hi) / 2, H = 10 ** -m; if (H + Na - Ct * C.Ka / (C.Ka + H) - Kw / H > 0) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  function pM(v) { // ЭДТА: K' = K·α(Y⁴⁻) pH 10-д ≈ 10^10.7 · 0.35
    const vt = Va() + v / 1000, Mt = Ca() * Va() / vt, Yt = Cb() * v / 1000 / vt, K = 10 ** 10.7 * 0.35, S = Mt + Yt + 1 / K;
    const x = (2 * Mt * Yt) / (S + Math.sqrt(Math.max(0, S * S - 4 * Mt * Yt))); return -Math.log10(Math.max(1e-14, Mt - x));
  }
  function Ered(v) { // MnO₄⁻ + 5Fe²⁺ → … ; f — нэмсэн электроны эзлэх хувь
    const nFe = Ca() * Va(), nMn = Cb() * v / 1000, f = 5 * nMn / nFe;
    if (f <= 0) return 0.45;
    if (f < 0.9995) return 0.771 + 0.0592 * Math.log10(f / (1 - f));
    if (f <= 1.0005) return 1.387;
    return 1.51 + 0.0592 / 5 * Math.log10((nMn - nFe / 5) / (nFe / 5));
  }
  const val = (v = V) => kind === "edta" ? pM(v) : kind === "redox" ? Ered(v) : pH(v);
  const Veq = () => kind === "redox" ? Ca() * Va() / 5 / Cb() * 1000 : Ca() * Va() / Cb() * 1000;
  // өнгө: [hex, тунгалаг бус байдал, нэр, төгсгөлийн цэгийн t (0..1)]
  function colorOf(v = V) {
    if (kind === "edta") { const t = sig((pM(v) - 5.4) * 2.5); return [mix("#a3204f", "#2f5bd6", t), 0.62, t > 0.5 ? "цэнхэр" : "дарсны улаан", t]; }
    if (kind === "redox") { const nFe = Ca() * Va(), f = 5 * Cb() * v / 1000 / nFe, t = Math.min(1, Math.max(0, (f - 1) * 150)); return [t > 0 ? mix("#f6e9b0", "#c026d3", 0.25 + 0.75 * t) : "#f6e9b0", t > 0 ? 0.4 + 0.45 * t : 0.3, t > 0.05 ? "ягаан" : "цайвар шар", t]; }
    const [nm, a, b, c0, c1] = IND[C.food ? "php" : X.p.ind], p = pH(v), t = sig((p - (a + b) / 2) * 4.2 / (b - a));
    if (nm === "Фенолфталеин") return [mix("#dbeafe", c1, t), 0.38 + 0.4 * t, t > 0.5 ? "ягаан" : "өнгөгүй", t];
    if (nm === "Бромтимол цэнхэр") return [t < 0.5 ? mix(c0, "#3aa655", t * 2) : mix("#3aa655", c1, t * 2 - 1), 0.6, t < 0.3 ? "шар" : t < 0.7 ? "ногоон" : "цэнхэр", t];
    return [mix(c0, c1, t), 0.6, t > 0.5 ? "шар" : "улаан", t];
  }
  const fmtV = (v) => kind === "redox" ? v.toFixed(3) : v.toFixed(2);
  const vname = kind === "edta" ? "pM" : kind === "redox" ? "E" : "pH";

  function add(dv) {
    if (V >= 50) { X.note("Бюретка хоосорлоо — «Эхнээс» дарж дахин дүүргэнэ", true); flowOpen = holding = false; X.act("drip", { on: false }); return; }
    V = Math.min(50, V + dv); X.step(2);
    if (V - lastPlot >= 0.05 || V >= 50) { lastPlot = V; X.plot(0, +V.toFixed(2), +val().toFixed(3)); }
    const [, , nm, t] = colorOf();
    if (!ep && t > 0.5) {
      ep = V; X.step(3); X.step(4);
      const ve = Veq(), err = (ep - ve) / ve * 100;
      let res;
      if (C.food) res = `Индикатор ягаан болсон: V = ${ep.toFixed(2)} мл → хүчиллэг <b>${(ep * 10).toFixed(1)} °T</b> (${ep * 10 > 20 ? "исэлсэн — стандартаас их" : "хэвийн"}).`;
      else if (kind === "edta") res = `Өнгө цэнхэр болсон: V = ${ep.toFixed(2)} мл → хатуулаг <b>${(Cb() * ep / C.Va * 1000).toFixed(2)} ммоль/л</b> = ${(2 * Cb() * ep / C.Va * 1000).toFixed(2)} мг-экв/л.`;
      else if (kind === "redox") res = `Тогтвортой ягаан өнгө: V = ${ep.toFixed(2)} мл → C(Fe²⁺) = 5·C·V/V₀ = <b>${(5 * Cb() * ep / C.Va).toFixed(4)} М</b> (жинхэнэ ${Ca().toFixed(3)} М).`;
      else res = `Индикатор ${nm} болсон: V = ${ep.toFixed(2)} мл → C(${C.an}) = C<sub>b</sub>V<sub>b</sub>/V<sub>a</sub> = <b>${(Cb() * ep / C.Va).toFixed(4)} М</b> (жинхэнэ ${Ca().toFixed(3)} М, алдаа ${err >= 0 ? "+" : ""}${err.toFixed(1)}%)${Math.abs(err) > 3 ? " — индикатор энэ титрлэлтэд тохирохгүй байна" : ""}.`;
      X.result(res); X.note("🎯 Төгсгөлийн цэг!"); X.sync();
    }
  }
  function render(dt) {
    const tot = C.Va + (kind === "edta" ? 5 : 20) + V;
    flask.setLevel(Math.min(0.92, tot / (kind === "edta" ? 220 : 160)));
    bur.setLevel(Math.max(0, (50 - V) / 50));
    const [hex, op] = colorOf(), k = 1 - Math.exp(-dt * (X.p.stir === false ? 0.6 : 3.5));
    shown = mix(shown, hex, k); flask.setColor(shown, op);
    const v = val();
    meter.scr.set(kind === "redox" ? [`E  ${(v * 1000).toFixed(0)} мВ`, "Pt | Ag/AgCl"] : kind === "edta" ? [`pM  ${v.toFixed(2)}`, "pH 10.0 буфер"] : [`pH  ${v.toFixed(2)}`, "25.0 °C  ATC"]);
    lblV.set(`V = ${V.toFixed(2)} мл`);
  }

  /* ---- инстанс ---- */
  const params = [];
  if (kind === "ph" && !C.food) params.push({ k: "ca", n: `${C.an}-ийн концентрац (үл мэдэгдэх)`, u: "М", min: 0.02, max: 0.2, step: 0.01, v: 0.1 }, { k: "cb", n: "NaOH-ийн концентрац", u: "М", min: 0.05, max: 0.2, step: 0.01, v: 0.1 }, { k: "ind", n: "Индикатор", opts: Object.entries(IND).map(([k, v]) => [k, `${v[0]} (pH ${v[1]}–${v[2]})`]), v: C.ind });
  if (C.food) params.push({ k: "milk", n: "Дээж", opts: Object.entries(MILK).map(([k, v]) => [k, v[0]]), v: "fresh" });
  if (kind === "edta") params.push({ k: "water", n: "Усны дээж", opts: Object.entries(HARD).map(([k, v]) => [k, v[0]]), v: "mid" });
  if (kind === "redox") params.push({ k: "ca", n: "Fe²⁺-ийн концентрац (үл мэдэгдэх)", u: "М", min: 0.04, max: 0.16, step: 0.01, v: 0.1 }, { k: "cb", n: "KMnO₄-ийн концентрац", u: "М", min: 0.01, max: 0.04, step: 0.005, v: 0.02 });
  params.push({ k: "rate", n: "Урсгал", opts: [["0.15", "Дуслаар (0.15 мл/с)"], ["0.6", "Дунд (0.6 мл/с)"], ["1.5", "Хурдан (1.5 мл/с)"]], v: "0.6" }, { k: "stir", n: "Соронзон хутгагч", bool: true, v: true });

  const theory = {
    ph: C.food ? "<p><b>Тернерийн градус (°T)</b> — 100 мл сүүг саармагжуулахад зарцуулсан 0.1 н NaOH-ийн миллилитр. 10 мл дээжид: <b>°T = V·10</b>.</p><p>Сүүн хүчил (K<sub>a</sub> = 1.38·10⁻⁴) сул хүчил тул эквивалент цэг шүлтлэг талд (pH ≈ 8.3) — фенолфталеин хэрэглэнэ. Шинэ сүү 16–18 °T; 20 °T-ээс дээш бол исэлж эхэлсэн.</p>"
      : C.Ka ? "<p>CH₃COOH ⇌ H⁺ + CH₃COO⁻, K<sub>a</sub> = 1.8·10⁻⁵ (pK<sub>a</sub> = 4.74).</p><p>Хагас саармагжилтын цэгт <b>pH = pK<sub>a</sub></b> (буфер муж). Эквивалент цэгт ацетат ион гидролизд орж pH ≈ 8.7 болдог тул <b>фенолфталеин</b> тохирно; метил улбар шар хэт эрт өнгөө өөрчилж, их алдаа өгнө.</p>"
      : "<p>HCl + NaOH → NaCl + H₂O. Эквивалент цэгт n(HCl) = n(NaOH): <b>C<sub>a</sub>V<sub>a</sub> = C<sub>b</sub>V<sub>b</sub></b>.</p><p>pH = −lg[H⁺]. Хүчтэй хүчил–хүчтэй суурийн эквивалент цэгт pH = 7, үсрэлт pH 4–10 тул фенолфталеин, метил улбар шар, бромтимол цэнхэр гурвуулаа тохирно.</p>",
    edta: "<p>Ca²⁺, Mg²⁺ + H₂Y²⁻ → CaY²⁻, MgY²⁻ + 2H⁺ (аммиакийн буфер, pH 10). Эриохром хар Т металлтай нэгдэлдээ <b>дарсны улаан</b>, чөлөөт үедээ <b>цэнхэр</b>.</p><p>Нийт хатуулаг: Ж = C(ЭДТА)·V·1000 / V(ус) ммоль/л; <b>мг-экв/л = 2 × ммоль/л</b>. Ангилал (мг-экв/л): маш зөөлөн &lt;1.5, зөөлөн 1.5–3, дунд 3–6, хатуу 6–9, маш хатуу &gt;9.</p>",
    redox: "<p>MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O. KMnO₄ өөрөө индикатор: эквивалент цэгийн дараах эхний илүүдэл дусал уусмалыг <b>ягаан</b> болгоно.</p><p>Нернстийн тэгшитгэл: E = 0.771 + 0.059·lg([Fe³⁺]/[Fe²⁺]); эквивалент цэгт E ≈ (0.771 + 5·1.51)/6 ≈ <b>1.39 В</b>. C(Fe²⁺) = 5·C(KMnO₄)·V / V₀.</p>",
  }[kind];

  return {
    title: C.title,
    goal: C.food ? "Сүүний хүчиллэгийг Тернерийн градусаар тодорхойлж, шинэ эсэхийг үнэлэх." : kind === "edta" ? "Усны нийт хатуулгийг Трилон Б-ээр титрлэж тодорхойлох, ангилах." : kind === "redox" ? "Fe²⁺-ийн концентрацыг перманганатаар титрлэж, потенциалын муруйгаар эквивалент цэгийг олох." : `${C.an}-ийн үл мэдэгдэх концентрацыг NaOH-оор титрлэж тодорхойлох, pH-ийн муруй байгуулж индикаторын сонголтыг үнэлэх.`,
    kit: ["Бюретка 50 мл (0.1 мл хуваарьтай)", "Штатив, хавчаар", "Конус колба 250 мл", "Соронзон хутгагч", kind === "redox" ? "Потенциометр, Pt электрод" : "pH-метр, шилэн электрод", `Пипетка ${C.Va} мл`, `Урвалж: ${C.ti}, ${C.an}`].concat(kind === "ph" ? ["Индикатор"] : kind === "edta" ? ["Аммиакийн буфер, эриохром хар Т"] : ["H₂SO₄ (1:4)"]),
    theory,
    safety: "Хамгаалалтын нүдний шил, бээлий өмсөнө. Хүчил, шүлт арьс, нүд түлэх аюултай — асгарвал их усаар угаана. Бюреткийг нүднээс доош бууруулж дүүргэнэ, пипеткийг амаар сорохгүй.",
    steps: [`Бюреткийг ${C.ti}-оор «0» тэмдэг хүртэл дүүргэнэ (бэлэн)`, `Колбонд ${C.Va} мл ${C.an}${kind === "ph" ? ", 2–3 дусал индикатор" : kind === "edta" ? ", 5 мл буфер, индикатор" : ", 10 мл H₂SO₄"} хийнэ (бэлэн)`, "Хутгагчийг асаагаад «Дусаах» товчийг (эсвэл бюреткийн цоргыг) дарж титрант нэмнэ", "Өнгө өөрчлөгдөж эхлэхэд дуслаар нэмж, тогтвортой өнгө гармагц зогсооно", "Зарцуулсан эзэлхүүнээр концентрацыг тооцоолно", "Муруйгаас эквивалент цэгийг олж, хариугаа шалгана"],
    params,
    actions: [{ k: "drip", n: "Дусаах", hold: true, pri: true, icon: "drop" }, { k: "d1", n: "1 дусал", icon: "drop" }, { k: "ml", n: "+1 мл", icon: "plus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: `V(${C.ti.split(" ")[0]}), мл`, y: kind === "redox" ? "E, В" : vname, yr: kind === "ph" ? [0, 14] : kind === "edta" ? [0, 12] : [0.4, 1.6], type: "line",
      lines: kind === "ph" && !C.food ? [] : [] },
    cols: ["V, мл", kind === "redox" ? "E, В" : vname, "Өнгө"],
    view: { pos: [4.6, 7.6, 16.5], target: [-0.2, 3.6, 0] },
    reset() { V = 0; ep = null; lastPlot = -1; flowOpen = holding = false; shown = colorOf(0)[0]; X.plotClear(); X.plot(0, 0, +val(0).toFixed(3)); X.result(null); X.step(0); X.step(1); render(1); this.onParam("ind", X.p.ind); },
    onParam(k) {
      if (k === "ind" && kind === "ph" && !C.food) { const [nm, a, b] = IND[X.p.ind]; X.chartCfg({ lines: [{ y: a, n: nm, c: "#db2777" }, { y: b, c: "#db2777" }] }); }
      if (k === "ca" || k === "cb" || k === "milk" || k === "water") { const pts = []; for (let v = 0; v <= V + 1e-9; v += 0.05) pts.push([+v.toFixed(2), +val(v).toFixed(3)]); X.plotSet(0, pts); }
      if (ep != null && colorOf()[3] < 0.5) { ep = null; X.result(null); }
    },
    onAction(k, down) {
      if (k === "drip") { holding = !!down; if (down) flowOpen = false; X.act("drip", { on: holding }); }
      else if (k === "d1") { add(0.05); X.drop([bx, 3.15, bz], fy + 0.6, "#dbeafe"); }
      else if (k === "ml") add(1);
      else if (k === "rec") { X.row([+V.toFixed(2), +val().toFixed(3), colorOf()[2]]); X.step(5); }
    },
    tick(dt) {
      if (holding || flowOpen) { const r = +X.p.rate; add(r * dt); acc += dt; if (acc > (r > 1 ? 0.05 : 0.12)) { acc = 0; X.drop([bx, 3.15, bz], fy + flask.y, kind === "redox" ? "#7e22ce" : "#dbeafe"); } }
      if (X.p.stir !== false) bar.rotation.y += dt * 14;
      stir.set(0); render(dt);
    },
    read: () => [[vname === "E" ? "E" : vname, kind === "redox" ? (val() * 1000).toFixed(0) : val().toFixed(2), kind === "redox" ? "мВ" : ""], ["Зарцуулсан", V.toFixed(2), "мл"], ["Өнгө", colorOf()[2]], ["Төгсгөл", ep != null ? ep.toFixed(2) : "—", ep != null ? "мл" : ""]],
    busy: () => holding || flowOpen,
    snap: () => ({ V, ep }),
    // V — бюреткийн мужид (onParam 0..V-ээр 0.05 алхмаар давтана)
    load(s) { if (!s) return; V = sNum(s.V, 0, 50); ep = s.ep == null ? null : sNum(s.ep, 0, 50, null); lastPlot = V; shown = colorOf()[0]; },
  };
});

/* <<< spec/heat/rate (нэгтгэсэн) */
/* ======================= spec — спектрофотометр (UV-Vis), AAS / ICP-MS, хавтан уншигч ======================= */
{
  const gp = (x, m, w) => Math.exp(-0.5 * ((x - m) / w) ** 2);
  const h2 = (v) => Math.round(255 * Math.min(1, Math.max(0, v))).toString(16).padStart(2, "0");
  // Долгионы урт → харагдах өнгө (Брутоны ойролцоолол)
  const wl2hex = (w) => {
    let r = 0, g = 0, b = 0;
    if (w < 380) { r = 0.35; b = 0.6; } else if (w < 440) { r = (440 - w) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = (510 - w) / 20; }
    else if (w < 580) { r = (w - 510) / 70; g = 1; } else if (w < 645) { r = 1; g = (645 - w) / 65; } else r = 1;
    const f = w < 420 ? 0.35 + 0.65 * Math.max(0, w - 380) / 40 : w > 700 ? 0.35 + 0.65 * Math.max(0, 780 - w) / 80 : 1;
    return "#" + h2((r * f) ** 0.8) + h2((g * f) ** 0.8) + h2((b * f) ** 0.8);
  };
  // Шингээлтийн спектрээс нэвтэрсэн гэрлийн (уусмалын) өнгө
  const solColor = (A) => {
    let R = 0, G = 0, B = 0, r0 = 0, g0 = 0, b0 = 0;
    for (let w = 400; w <= 700; w += 10) { const t = 10 ** -Math.max(0, A(w)), r = gp(w, 605, 42) + 0.22 * gp(w, 440, 18), g = gp(w, 545, 40), b = gp(w, 450, 28); R += r * t; G += g * t; B += b * t; r0 += r; g0 += g; b0 += b; }
    return "#" + h2((R / r0) ** 0.8) + h2((G / g0) ** 0.8) + h2((B / b0) ** 0.8);
  };
  const own = (X, hex, o = {}) => new X.T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.25, metalness: o.m ?? 0, transparent: o.op != null, opacity: o.op ?? 1, depthWrite: o.op == null });
  const glow = (X, hex, op = 0.8) => new X.T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, blending: X.T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const rng = (s) => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  const ease = (t) => t * t * (3 - 2 * t);
  // Нелдер–Мидийн симплекс (шугаман бус тааруулалт)
  function nmin(f, x0, it = 350) {
    const n = x0.length; let S = [x0.slice()]; for (let i = 0; i < n; i++) { const p = x0.slice(); p[i] += Math.abs(p[i]) * 0.25 + 0.15; S.push(p); }
    let F = S.map(f);
    for (let k = 0; k < it; k++) {
      const o = F.map((_, i) => i).sort((a, b) => F[a] - F[b]); S = o.map((i) => S[i]); F = o.map((i) => F[i]);
      const c = Array(n).fill(0); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[j] += S[i][j] / n;
      const at = (t) => c.map((v, j) => v + t * (S[n][j] - v)), xr = at(-1), fr = f(xr);
      if (fr < F[0]) { const xe = at(-2), fe = f(xe); if (fe < fr) { S[n] = xe; F[n] = fe; } else { S[n] = xr; F[n] = fr; } }
      else if (fr < F[n - 1]) { S[n] = xr; F[n] = fr; }
      else { const xc = at(fr < F[n] ? -0.5 : 0.5), fc = f(xc); if (fc < Math.min(fr, F[n])) { S[n] = xc; F[n] = fc; } else for (let i = 1; i <= n; i++) { S[i] = S[i].map((v, j) => S[0][j] + 0.5 * (v - S[0][j])); F[i] = f(S[i]); } }
    }
    return S[F.indexOf(Math.min(...F))];
  }
  const r2of = (pts, f) => { const m = pts.reduce((s, p) => s + p[1], 0) / pts.length; let se = 0, st = 0; for (const [x, y] of pts) { se += (y - f(x)) ** 2; st += (y - m) ** 2; } return st > 0 ? 1 - se / st : 1; };
  // Монитор дээрх график: хүрээ, тэнхлэг → draw(c, PX, PY, box)
  function mplot(m, title, o, draw) {
    const c = m.ctx, W = m.W, H = m.H, x0 = 120, y0 = 84, w = W - 170, h = H - 196, F = "Manrope, system-ui, sans-serif";
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.fillStyle = "#e2e8f0"; c.font = "800 34px " + F; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(title, 36, 42);
    const PX = (v) => x0 + (v - o.xr[0]) / (o.xr[1] - o.xr[0]) * w, PY = (v) => y0 + h - (Math.min(o.yr[1], Math.max(o.yr[0], v)) - o.yr[0]) / (o.yr[1] - o.yr[0]) * h;
    c.strokeStyle = "#1e293b"; c.lineWidth = 2; c.fillStyle = "#94a3b8"; c.font = "600 22px " + F;
    c.textAlign = "center"; for (let i = 0; i <= (o.nx ?? 4); i++) { const v = o.xr[0] + (o.xr[1] - o.xr[0]) * i / (o.nx ?? 4); c.beginPath(); c.moveTo(PX(v), y0); c.lineTo(PX(v), y0 + h); c.stroke(); if (!o.noX) c.fillText(+v.toFixed(o.dx ?? 0), PX(v), y0 + h + 24); }
    c.textAlign = "right"; for (let i = 0; i <= 4; i++) { const v = o.yr[0] + (o.yr[1] - o.yr[0]) * i / 4; c.beginPath(); c.moveTo(x0, PY(v)); c.lineTo(x0 + w, PY(v)); c.stroke(); c.fillText(+v.toFixed(o.dy ?? 2), x0 - 10, PY(v)); }
    c.strokeStyle = "#475569"; c.strokeRect(x0, y0, w, h); c.fillStyle = "#cbd5e1"; c.font = "700 24px " + F; c.textAlign = "center"; c.fillText(o.xl || "", x0 + w / 2, H - 34);
    c.save(); c.translate(30, y0 + h / 2); c.rotate(-Math.PI / 2); c.fillText(o.yl || "", 0, 0); c.restore();
    draw(c, PX, PY, { x0, y0, w, h, F }); m.refresh();
  }

  /* ---------------- UV-Vis ---------------- */
  const AU = [[5, 515], [10, 517], [20, 521], [30, 524], [40, 527], [50, 532], [60, 538], [70, 545], [80, 553], [100, 572]];
  const auPk = (d) => { for (let i = 1; i < AU.length; i++) if (d <= AU[i][0]) return AU[i - 1][1] + (AU[i][1] - AU[i - 1][1]) * (d - AU[i - 1][0]) / (AU[i][0] - AU[i - 1][0]); return 572; };
  const auSize = (l) => { for (let i = 1; i < AU.length; i++) if (l <= AU[i][1]) return AU[i - 1][0] + (AU[i][0] - AU[i - 1][0]) * (l - AU[i - 1][1]) / (AU[i][1] - AU[i - 1][1]); return 100; };
  const qdD = (l) => 1.6122e-9 * l ** 4 - 2.6575e-6 * l ** 3 + 1.6242e-3 * l * l - 0.4277 * l + 41.57; // CdSe (Yu ба бусад, 2003)
  const qdPk = (D) => { let a = 440, b = 680; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (qdD(m) < D) a = m; else b = m; } return (a + b) / 2; };
  const PT = { n: ["Хэвийн үзүүлэлттэй хүн", 5.0], pre: ["Өлөн үеийн глюкоз ихэссэн", 6.6], dm: ["Чихрийн шижинтэй өвчтөн", 11.8], hypo: ["Гипогликеми", 3.2] };
  const UVC = {
    "": { title: "UV-Vis спектрофотометр: KMnO₄-ийн калибровк", an: "KMnO₄", u: "ммоль/л", lam0: 480, std: () => [0.05, 0.10, 0.15, 0.20, 0.25, 0.30], unk: (r) => 0.08 + 0.19 * r(), d: 3,
      A: (w, c) => c * (2.3 * gp(w, 526, 21) + 0.75 * gp(w, 546, 7) + 0.5 * gp(w, 508, 8) + 0.25 * gp(w, 350, 30)), eu: "л/(ммоль·см)",
      goal: "KMnO₄-ийн шингээлтийн спектрээс λ<sub>max</sub>-ийг олж, стандарт уусмалуудаар калибровкийн шулуун байгуулан үл мэдэгдэх дээжийн концентрацыг тодорхойлох.",
      th: "<p>MnO₄⁻ ионы нил ягаан өнгө нь цэнэг шилжих зурвасаас (λ<sub>max</sub> ≈ 525 нм, ε ≈ 2.4·10³ л/(моль·см)) үүснэ.</p>", res: () => "" },
    complex: { title: "Координацийн нэгдлийн шингээлтийн спектр", an: "комплекс", u: "ммоль/л", lam0: 520, d: 3,
      std: (p) => p.cx === "fe" ? [0.02, 0.04, 0.06, 0.08, 0.10, 0.12] : [2, 4, 6, 8, 10, 12], unk: (r, p) => (p.cx === "fe" ? 0.01 : 1) * (3 + 8 * r()),
      A: (w, c, p) => p.cx === "fe" ? c * 4.7 * gp(w, 480, 46) : c * (0.052 * gp(w, 605, 72) + 0.004 * gp(w, 800, 90)), eu: "л/(ммоль·см)",
      goal: "[Cu(NH₃)₄]²⁺ ба [Fe(SCN)]²⁺ комплексын спектрийг скан хийж λ<sub>max</sub>, молийн шингээлтийн коэффициент ε-ийг олох; шилжилтийн төрлийг ε-ийн хэмжээгээр ялгах.",
      th: "<p><b>[Cu(NH₃)₄]²⁺</b> (гүн хөх): d⁹ ионы <b>d–d шилжилт</b>, λ<sub>max</sub> ≈ 600 нм. Лапортын дүрмээр хориотой тул сул: ε ≈ 50 л/(моль·см). Лигандын орны хуваагдал Δ = hc/λ ≈ 199 кЖ/моль.</p><p><b>[Fe(SCN)]²⁺</b> (цусан улаан): лигандаас металл руу <b>цэнэг шилжих</b> зурвас, λ<sub>max</sub> ≈ 480 нм, зөвшөөрөгдсөн тул хүчтэй: ε ≈ 4.7·10³ л/(моль·см) — Fe³⁺-ийг бага концентрацад илрүүлдэг.</p>",
      res: (cx, p, e) => ` ε = ${(e * 1000).toFixed(0)} л/(моль·см) → ${e * 1000 < 500 ? "сул зурвас: <b>d–d шилжилт</b>" : "хүчтэй зурвас: <b>цэнэг шилжих (LMCT)</b>"}.` },
    prot: { title: "Уургийн тоон шинжилгээ — Брэдфордын арга", an: "BSA", u: "мкг/мл", lam0: 540, d: 0, std: () => [125, 250, 500, 750, 1000, 1500], unk: (r) => 220 + 900 * r(),
      A: (w, c) => { const f = 0.95 * c / (c + 900); return 0.5 * (1 - f) * gp(w, 470, 45) + 0.09 * (1 - f) * gp(w, 650, 55) + 1.05 * f * gp(w, 595, 52); }, eu: "мл/(мкг·см)",
      goal: "Кумасси G-250 будагч уурагтай холбогдоход шингээлтийн оргил 470 → 595 нм болж шилждэгийг ашиглан BSA стандартаар калибровк хийж, дээжийн уургийн концентрацыг тодорхойлох.",
      th: "<p><b>Брэдфордын арга.</b> Хүчиллэг орчинд Кумасси G-250 улаан-хүрэн (λ<sub>max</sub> ≈ 470 нм); уургийн аргинин, лизин, ароматик үлдэгдэлтэй холбогдоход анион хөх хэлбэр (λ<sub>max</sub> = <b>595 нм</b>) тогтворжино.</p><p>Тэглэлтийг <b>урвалжийн тэг</b> уусмалаар (уураггүй) хийнэ. Хамаарал зөвхөн бага мужид шугаман — будагч дуусах тусам муруй хазайна (R² &lt; 1), иймээс дээжийг шугаман мужид шингэлнэ.</p>",
      res: () => " Брэдфордын муруй өндөр концентрацад хазайдаг тул R² бага зэрэг буурна — дээж шугаман мужид байх ёстой." },
    glu: { title: "Глюкоз тодорхойлох — глюкозоксидаз–пероксидазын арга", an: "глюкоз", u: "ммоль/л", lam0: 440, d: 1, std: () => [2.5, 5, 10, 15, 20, 25], unk: (r, p) => (PT[p.pt] || PT.n)[1] + (r() - 0.5) * 0.5,
      A: (w, c) => 0.02 * gp(w, 420, 40) + c * 0.055 * gp(w, 505, 47), eu: "л/(ммоль·см)",
      goal: "Сийвэнгийн глюкозыг ферментийн (GOD–POD, Триндерийн) аргаар 505 нм-т хэмжиж, стандарт муруйгаар концентрацыг тодорхойлон лавлах хэмжээтэй харьцуулах.",
      th: "<p>Глюкоз + O₂ + H₂O —<i>глюкозоксидаз</i>→ глюконы хүчил + H₂O₂<br>2H₂O₂ + фенол + 4-аминоантипирин —<i>пероксидаз</i>→ <b>хинонимин</b> (ягаан-улаан, λ<sub>max</sub> = 505 нм) + 4H₂O</p><p>Өнгөний эрчим глюкозын концентрацтай шууд пропорциональ (≈25 ммоль/л хүртэл шугаман). Өлөн үеийн лавлах хэмжээ: <b>3.9–6.1 ммоль/л</b>; 6.1–6.9 — өлөн үеийн глюкозын алдагдал; ≥ 7.0 — чихрийн шижингийн шалгуур. 1 ммоль/л = 18 мг/дл.</p>",
      res: (cx) => ` = ${(cx * 18).toFixed(0)} мг/дл → <b>${cx < 3.9 ? "бага (гипогликеми)" : cx <= 6.1 ? "хэвийн (3.9–6.1)" : cx < 7 ? "өлөн үеийн глюкоз ихэссэн (6.1–6.9)" : "өндөр — чихрийн шижингийн шалгуур (≥ 7.0)"}</b>.` },
    nano: { title: "Нано бөөмсийн плазмон ба квант цэгийн шингээлт", an: "Au", u: "нм", lam0: 520, d: 0, std: () => [], unk: (r) => Math.round(18 + 50 * r()),
      goal: "Алтны нано бөөмсийн гадаргуугийн плазмон резонансын оргил бөөмсийн хэмжээнээс хэрхэн хамаарахыг судалж, λ<sub>max</sub>-аар үл мэдэгдэх золийн бөөмсийн хэмжээг үнэлэх; CdSe квант цэгийн хэмжээ–өнгөний хамаарлыг ажиглах.",
      th: "<p><b>Гадаргуугийн плазмон резонанс (SPR).</b> Au нано бөөмсийн чөлөөт электронууд гэрлийн оронтой резонанст орж ≈520 нм-т (ногоон) хүчтэй шингээдэг тул золь <b>час улаан</b> харагдана. Бөөмс томрох тусам оргил урт долгион руу шилжиж (10 нм → 517, 80 нм → 553 нм), өргөсөж, өнгө нил ягаан болно (Мигийн онол).</p><p><b>Квант цэг.</b> CdSe-ийн бөөмс экситоны Борын радиусаас (≈5.6 нм) жижиг бол <b>квант хязгаарлалт</b>-аар хориотой бүс өргөснө: E ≈ E<sub>g</sub> + h²/(8R²)·(1/m<sub>e</sub> + 1/m<sub>h</sub>). Жижиг цэг — хөх тийш, том цэг — улаан тийш шингээж, гэрэлтэнэ.</p>" },
  };

  function uv(X, sub) {
    const C = UVC[sub] || UVC[""], nano = sub === "nano", KS = ["b", "1", "2", "3", "4", "5", "6", "u"], QD = [2.2, 2.9, 3.6, 4.6, 5.6];
    let seed = 1 + (Math.random() * 1e9 | 0), uC = 0, cur = "b", seated = true, ref = null, last = null, recs = [], scanT = -1, scanN = 0, lmax = 0, amax = 0, measT = -1, dirty = true, acc = 0, lidA = -1.25, mv = [];
    const scan = new Float32Array(81);
    const conc = (k) => k === "b" ? 0 : k === "u" ? uC : C.std(X.p)[+k - 1];
    const Aof = (k, w) => {
      if (!nano) return 0.035 + C.A(w, conc(k), X.p) * (+X.p.l || 1);
      if (k === "b") return 0.035;
      if (k === "1" || k === "u") { const d = k === "u" ? uC : (X.p.d || 20); return 0.035 + 0.85 * (1 + d / 200) * gp(w, auPk(d), 24 + 0.3 * d) + 0.5 * Math.exp(-(w - 380) / 110); }
      const l1 = qdPk(QD[+k - 2]); return 0.035 + 0.45 * gp(w, l1, 13) + 0.75 / (1 + Math.exp((w - l1 + 22) / 16));
    };
    const stray = (a) => -Math.log10((10 ** -a + 4e-4) / 1.0004);
    const Ash = (k, w) => stray(Aof(k, w)) - (ref ? stray(Aof(ref, w)) : 0);
    const name = (k) => nano ? (k === "b" ? "Ус (тэг)" : k === "1" ? `Au ${X.p.d} нм` : k === "u" ? "Үл мэдэгдэх Au" : `CdSe ${QD[+k - 2]} нм`) : k === "b" ? "Тэг" : k === "u" ? "Дээж" : `Ст-${k}`;
    const lab = (k) => nano ? (k === "b" ? "Ус (тэг)" : k === "1" ? "Au золь (хэмжээ — гулсуураар)" : k === "u" ? "Үл мэдэгдэх Au золь" : `CdSe квант цэг ${QD[+k - 2]} нм`) : k === "b" ? "Тэг уусмал" : k === "u" ? "Үл мэдэгдэх дээж" : `Стандарт ${k}`;

    /* ---- 3D ---- */
    const ix = -2.7, iz = -0.6, cx0 = ix + 1.2, cz0 = iz + 0.15, top = 1.15;
    const body = X.device({ w: 4.7, h: top, d: 2.9, screen: false, label: "UV-Vis 380–780 нм", labelY: 0.55, color: "#e9edf3" }); X.add(body.g, ix, 0, iz); X.tag(body.g, "UV-Vis спектрофотометр (вольфрам чийдэн, монохроматор, фотодиод)");
    const con = X.device({ w: 2.0, h: 0.8, d: 1.3, color: "#dfe5ee", screen: { w: 1.6, h: 0.5, y: 0.52 }, knobs: [[-0.7, 0.14], [0.7, 0.14]] }); X.add(con.g, ix - 1.25, top, iz + 0.75); X.tag(con.g, "Удирдлагын самбар — λ ба шингээлт A");
    X.add(X.box(1.8, 0.04, 1.8, "#1f2937"), cx0, top, cz0);
    X.add(X.box(1.8, 0.8, 0.08, "#cbd5e1"), cx0, top, cz0 - 0.9); X.add(X.box(0.08, 0.8, 1.8, "#cbd5e1"), cx0 - 0.9, top, cz0); X.add(X.box(0.08, 0.8, 1.8, "#cbd5e1"), cx0 + 0.9, top, cz0); X.add(X.box(1.8, 0.28, 0.08, "#cbd5e1"), cx0, top, cz0 + 0.9);
    const holder = X.add(X.box(0.42, 0.2, 0.42, "#111827", { m: 0.4 }), cx0, top + 0.04, cz0); X.tag(holder, "Кюветийн суурь (гэрлийн зам l)");
    const bmA = glow(X, "#ffffff", 0.9), bmB = glow(X, "#ffffff", 0.5);
    X.add(new X.T.Mesh(new X.T.BoxGeometry(0.72, 0.05, 0.05), bmA), cx0 - 0.5, top + 0.52, cz0); X.add(new X.T.Mesh(new X.T.BoxGeometry(0.72, 0.05, 0.05), bmB), cx0 + 0.5, top + 0.52, cz0);
    X.add(X.cyl(0.09, 0.09, 0.1, "#fde68a", { e: "#fde68a", ei: 1.4 }), cx0 - 0.86, top + 0.47, cz0).rotation.z = Math.PI / 2;
    const lid = new X.T.Group(); X.add(lid, cx0, top + 0.82, cz0 - 0.94); const lidM = X.rbox(1.9, 0.07, 1.9, 0.03, "#334155", { op: 0.45 }); lidM.position.z = 0.95; lid.add(lidM);
    X.tag(lidM, "Дээжийн тасалгааны таг (хэмжих үед хаагдана)");
    const rx = 1.5, rz = 1.7, slotX = (i) => rx + (i - 3.5) * 0.46, HOLD = [cx0, top + 0.24, cz0];
    X.tag(X.add(X.box(3.9, 0.22, 0.6, "#e2e8f0"), rx, 0, rz), "Кюветийн тавиур");
    const cv = {};
    KS.forEach((k, i) => {
      const g = new X.T.Group(), lm = own(X, "#dbeafe", { op: 0.8 });
      const gl = X.box(0.26, 0.66, 0.26, X.glass()); gl.renderOrder = 2; g.add(gl);
      const lq = new X.T.Mesh(new X.T.BoxGeometry(0.19, 0.46, 0.19), lm); lq.position.y = 0.27; lq.renderOrder = 1; g.add(lq);
      X.add(g, slotX(i), 0.22, rz); cv[k] = { g, lm, slot: [slotX(i), 0.22, rz] };
      X.tag(g, `Кювет: ${lab(k)} — дарж хэмжих тасалгаанд хийнэ`, () => { X.setParam("smp", k); pick(k); });
      X.add(X.text(k === "b" ? "0" : k === "u" ? "?" : nano && k !== "1" ? "QD" : nano ? "Au" : k, { w: 0.3, size: 60, color: "#0f172a" }), slotX(i), 0.11, rz + 0.305);
    });
    const mon = X.monitor({ w: 4.2, h: 2.6 }); X.add(mon.g, 3.2, 0, -1.7, -0.32); X.tag(mon.g, "Компьютер — шингээлтийн спектр");
    X.add(X.bottle({ label: nano ? "HAuCl₄" : sub === "prot" ? "Кумасси" : sub === "glu" ? "GOD-POD" : sub === "complex" ? "NH₃" : "KMnO₄", color: nano ? "#b45309" : sub === "prot" ? "#7c2d12" : "#6d28d9" }), -5.9, 0, 0.9);
    X.add(X.bottle({ label: "H₂O", amber: false, h: 1.5 }), -6.6, 0, 0.1);
    X.label("Спектрофотометр", [ix - 1.2, 2.6, iz]); X.label(nano ? "Золиуд" : "Стандарт уусмалууд", [rx, 1.25, rz]);
    const lblA = X.label("", [cx0, 2.9, cz0], { cls: "big" });

    function recolor() { for (const k of KS) { const c = cv[k]; c.lm.color.copy(X.col(solColor((w) => (Aof(k, w) - 0.035) * 3))); c.lm.opacity = k === "b" ? 0.3 : 0.9; } dirty = true; }
    function pick(k) {
      if (k === cur || !cv[k]) return; if (scanT >= 0 || measT >= 0) { X.note("Хэмжилт дуусахыг хүлээнэ үү", true); X.setParam("smp", cur); return; }
      for (const m of mv) m.c.g.position.set(...m.b);
      mv = [{ c: cv[cur], a: HOLD, b: cv[cur].slot, t: 0 }, { c: cv[k], a: cv[k].slot, b: HOLD, t: 0 }];
      cur = k; seated = false; last = null; scanN = 0; dirty = true;
    }
    function place() { for (const k of KS) cv[k].g.position.set(...(k === cur ? HOLD : cv[k].slot)); mv = []; seated = true; }
    function replot() {
      if (nano) { X.plotSet(0, recs.filter((r) => r.t === "au").map((r) => [r.d, r.lam]).sort((a, b) => a[0] - b[0])); X.plotSet(1, recs.filter((r) => r.t === "qd").map((r) => [r.d, r.lam]).sort((a, b) => a[0] - b[0])); return {}; }
      const u = recs.filter((r) => r.k === "u").pop(), lam = u ? u.lam : recs.length ? recs[recs.length - 1].lam : X.p.lam, pts = recs.filter((r) => r.k !== "u" && r.lam === lam).map((r) => [r.C, r.A]);
      X.plotSet(0, pts); const f = pts.length >= 3 ? X.linfit(pts) : null;
      X.plotSet(1, u && f && f.a > 1e-9 ? [[+((u.A - f.b) / f.a).toFixed(4), u.A]] : []);
      return { u, f, pts, lam };
    }
    const lmaxTrue = () => { let b = 400, m = -1; for (let w = 400; w <= 750; w++) { const a = Aof("6", w) - Aof("b", w); if (a > m) { m = a; b = w; } } return b; };
    function result() {
      if (nano) {
        replot(); const au = recs.filter((r) => r.t === "au"), qd = recs.filter((r) => r.t === "qd"), u = recs.filter((r) => r.k === "u").pop(); let h = "";
        if (au.length >= 2) { const s = au.slice().sort((a, b) => a.d - b.d), a = s[0], b = s[s.length - 1]; h += `Au: бөөмс ${a.d} → ${b.d} нм болоход плазмоны оргил ${a.lam} → ${b.lam} нм (улаан тийш ${(b.lam - a.lam).toFixed(0)} нм шилжив). `; if (au.length >= 3) X.step(3); }
        if (u) { const d = auSize(u.lam); h += `Үл мэдэгдэх золь: λ<sub>max</sub> = ${u.lam} нм → бөөмсийн хэмжээ ≈ <b>${d.toFixed(0)} нм</b> (жинхэнэ ${uC} нм, зөрүү ${(d - uC >= 0 ? "+" : "") + (d - uC).toFixed(0)} нм). `; X.step(4); }
        if (qd.length >= 2) { const s = qd.slice().sort((a, b) => a.d - b.d); h += `CdSe квант цэг: ${s[0].d} → ${s[s.length - 1].d} нм болоход экситоны оргил ${s[0].lam} → ${s[s.length - 1].lam} нм — <b>квант хязгаарлалт</b>.`; X.step(5); }
        X.result(h || null); return;
      }
      const { u, f, pts, lam } = replot();
      if (pts.length >= 4) X.step(3);
      if (!f) return X.result(null);
      const l = +X.p.l || 1, e = f.a / l, em = C.A(lam, 1, X.p) / Math.max(1e-9, C.A(lmaxTrue(), 1, X.p));
      let h = `Калибровк (λ = ${lam} нм, n = ${pts.length}): A = ${X.fmt(f.a)}·C ${f.b < 0 ? "−" : "+"} ${Math.abs(f.b).toFixed(3)}, R² = ${f.r2.toFixed(4)}; ε = налалт / l = ${X.fmt(e)} ${C.eu}.`;
      if (sub !== "prot" && em < 0.85) h += ` <i>λ нь оргилоос хол — мэдрэмж λ<sub>max</sub>-ийнхаас ${((1 - em) * 100).toFixed(0)} % бага.</i>`;
      if (u) { const cx = (u.A - f.b) / f.a, err = (cx - uC) / uC * 100; X.step(4); X.step(5);
        h += ` Дээж: A = ${u.A.toFixed(3)} → C = (A − b)/a = <b>${cx.toFixed(C.d)} ${C.u}</b> (жинхэнэ ${uC.toFixed(C.d)}, алдаа ${err >= 0 ? "+" : ""}${err.toFixed(1)} %)${C.res(cx, X.p, e)}`;
        if (u.A > Math.max(...pts.map((p) => p[1])) * 1.08) h += " ⚠️ Дээжийн A калибровкийн мужаас гадуур — шингэлж дахин хэмжинэ."; }
      X.result(h);
    }
    function drawMon() {
      const ym = Math.max(0.4, Math.ceil(Math.max(0.1, ...scan.subarray(0, scanN)) * 5) / 5), lam = nano ? lmax || 520 : X.p.lam;
      mplot(mon, `Шингээлтийн спектр — ${name(cur)}`, { xr: [380, 780], yr: [-0.05 * ym, ym], xl: "λ, нм", yl: "A", nx: 8 }, (c, PX, PY, b) => {
        for (let w = 380; w < 780; w += 5) { c.fillStyle = wl2hex(w + 2); c.fillRect(PX(w), b.y0 + b.h + 40, PX(w + 5) - PX(w) + 1, 12); }
        c.strokeStyle = wl2hex(lam); c.setLineDash([8, 6]); c.lineWidth = 3; c.beginPath(); c.moveTo(PX(lam), b.y0); c.lineTo(PX(lam), b.y0 + b.h); c.stroke(); c.setLineDash([]);
        if (scanN > 1) { c.strokeStyle = "#7dd3fc"; c.lineWidth = 4; c.lineJoin = "round"; c.beginPath(); for (let i = 0; i < scanN; i++) { const x = PX(380 + i * 5), y = PY(scan[i]); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
        else { c.fillStyle = "#64748b"; c.font = "600 26px " + b.F; c.textAlign = "center"; c.fillText("«Спектр скан» дарж спектрийг бичнэ", b.x0 + b.w / 2, b.y0 + b.h / 2); }
        if (lmax && scanT < 0 && scanN > 80) { c.fillStyle = "#fbbf24"; c.font = "800 28px " + b.F; c.textAlign = "left"; c.fillText(`λmax = ${lmax} нм,  A = ${amax.toFixed(3)}`, b.x0 + 16, b.y0 + 24); c.beginPath(); c.arc(PX(lmax), PY(amax), 8, 0, 7); c.fill(); }
      });
    }
    function render() {
      const lam = scanT >= 0 ? Math.round(380 + scanT / 3 * 400) : nano ? lmax || 520 : X.p.lam, hx = wl2hex(lam);
      bmA.color.copy(X.col(hx)); bmB.color.copy(X.col(hx)); bmB.opacity = seated ? 0.06 + 0.5 * 10 ** -Math.max(0, Aof(cur, lam)) : 0.5;
      con.scr.set([`λ ${lam} нм`, scanT >= 0 ? "СКАН…" : `A ${measT >= 0 ? "…" : last ? last.A.toFixed(3) : "-.---"}`]);
      lblA.set(scanT >= 0 ? `Скан: ${lam} нм` : last ? `A = ${last.A.toFixed(3)} (${last.lam} нм)` : !seated ? "" : ref ? "Хэмжихэд бэлэн" : "Эхлээд тэглэнэ");
      if (dirty) { dirty = false; drawMon(); }
    }

    const params = [{ k: "lam", n: "Долгионы урт λ", u: "нм", min: 380, max: 780, step: 1, v: C.lam0 }, { k: "smp", n: "Кювет", opts: KS.map((k) => [k, lab(k)]), v: "b" }];
    if (nano) { params.shift(); params.push({ k: "d", n: "Au бөөмсийн хэмжээ", u: "нм", min: 10, max: 80, step: 5, v: 20 }); }
    if (sub === "complex") params.push({ k: "cx", n: "Комплекс", opts: [["cu", "[Cu(NH₃)₄]²⁺ — гүн хөх"], ["fe", "[Fe(SCN)]²⁺ — цусан улаан"]], v: "cu" });
    if (sub === "glu") params.push({ k: "pt", n: "Сийвэнгийн дээж", opts: Object.entries(PT).map(([k, v]) => [k, v[0]]), v: "n" });
    if (!sub) params.push({ k: "l", n: "Кюветийн зузаан l", opts: [["0.5", "0.5 см"], ["1", "1 см"], ["2", "2 см"]], v: "1" });
    const BL = "<p><b>Бэр–Ламбертийн хууль:</b> A = lg(I₀/I) = <b>ε·l·c</b>; нэвтрүүлэлт T = I/I₀ = 10<sup>−A</sup>. ε(λ) нь долгионы уртаас хамаарах тул хэмжилтийг шингээлтийн оргил <b>λ<sub>max</sub></b> дээр хийвэл мэдрэмж хамгийн их, λ-ийн бага зэргийн алдаа нөлөөлөхгүй. A &gt; 1.5 үед сарнисан гэрлийн улмаас шугаман чанар алдагдана.</p>";

    return {
      title: C.title, goal: C.goal,
      kit: ["UV-Vis спектрофотометр (380–780 нм)", "Шилэн/кварц кювет 1 см", nano ? "Au золь (10–80 нм), CdSe квант цэгийн цуврал" : `${C.an}-ийн стандарт уусмал 6 ш`, "Тэг уусмал (уусгагч/урвалж)", "Автомат пипетк, хэмжээст колбо", nano ? "Цитратын аргаар бэлтгэсэн үл мэдэгдэх золь" : "Үл мэдэгдэх дээж"],
      theory: nano ? C.th + BL : BL + C.th,
      safety: sub === "glu" ? "Сийвэн, цусны дээжтэй бээлийтэй ажиллаж, халдвартай хог хаягдлын саванд хаяна." : nano ? "Нано бөөмсийн золийг арьс, нүдэнд хүргэхгүй; HAuCl₄ идэмхий. Хаягдлыг тусгай саванд цуглуулна." : "Бээлий, нүдний шил зүүнэ. Кюветийн тунгалаг талыг хуруугаар барихгүй — зөвхөн царцсан талаас нь барина.",
      steps: nano ? ["Усаар тэглэнэ («Тэглэх»)", "Au золийн кюветийг сонгож «Спектр скан» хийнэ", "λmax-ийг «Бүртгэх»; бөөмсийн хэмжээг өөрчилж давтана (≥3)", "Хэмжээ ихсэхэд оргил хэрхэн шилжихийг графикаас харна", "Үл мэдэгдэх золийг скан хийж хэмжээг үнэлнэ", "CdSe квант цэгүүдийг скан хийж харьцуулна"]
        : ["Тэг уусмалын кюветийг тавьж «Тэглэх»", "Хамгийн өтгөн стандартын спектрийг «Спектр скан» хийж λmax-ийг олно", "Долгионы уртыг λmax-д тохируулна", "Стандарт бүрийг «Хэмжих» → «Бүртгэх» (≥4)", "Үл мэдэгдэх дээжийг хэмжиж бүртгэнэ", "Калибровкийн шулуунаас концентрацыг тооцно"],
      params,
      actions: [{ k: "zero", n: "Тэглэх", icon: "check" }, { k: "scan", n: "Спектр скан", icon: "eye", pri: nano }].concat(nano ? [] : [{ k: "meas", n: "Хэмжих", icon: "zap", pri: true }], [{ k: "rec", n: "Бүртгэх", icon: "rec" }]),
      chart: nano ? { x: "Бөөмсийн хэмжээ d, нм", y: "λmax, нм", type: "both", series: [{ n: "Au (плазмон)", c: "#dc2626" }, { n: "CdSe (экситон)", c: "#2563eb" }] }
        : { x: `C, ${C.u}`, y: "Шингээлт A", type: "scatter", fit: true, series: [{ n: "Стандарт", c: "#2563eb" }, { n: "Дээж", c: "#e11d48" }] },
      cols: nano ? ["Дээж", "d, нм", "λmax, нм", "A(λmax)", "Өнгө"] : ["Кювет", `C, ${C.u}`, "λ, нм", "A", "T, %"],
      view: { pos: [0.4, 6.4, 12.6], target: [-0.3, 1.3, 0] },
      reset() { uC = C.unk(rng(seed), X.p); cur = "b"; ref = null; last = null; recs = []; scanT = measT = -1; scanN = 0; lmax = 0; place(); recolor(); X.plotClear(); X.result(null); X.setParam("smp", "b"); render(); },
      onParam(k, v) {
        if (k === "smp") return pick(v);
        if (k === "lam") { last = null; dirty = true; if (lmax && Math.abs(v - lmax) <= 3) X.step(2); return; }
        if (k === "d") { recolor(); if (cur === "1") { last = null; scanN = 0; } return; }
        uC = C.unk(rng(seed), X.p); recolor(); last = null; scanN = 0; lmax = 0;
        if (recs.length) { recs = []; X.clearRows(); X.plotClear(); X.result(null); X.note("Нөхцөл өөрчлөгдсөн тул хэмжилтийг шинээр эхлүүлнэ"); }
      },
      onAction(k) {
        if (k !== "rec" && (scanT >= 0 || measT >= 0)) return;
        if (k !== "rec" && !seated) return X.note("Кювет суух хүртэл хүлээнэ үү", true);
        if (k === "zero") { ref = cur; last = null; scanN = 0; dirty = true; X.step(0); X.note(cur === "b" ? "Тэглэлээ: A = 0.000" : "Анхаар: тэг уусмал биш кюветээр тэглэлээ — бүх заалт үүнтэй харьцангуй гарна", cur !== "b"); }
        else if (k === "scan") { scanT = 0; scanN = 0; lmax = 0; last = null; }
        else if (k === "meas") measT = 0;
        else if (k === "rec") {
          if (!last) return X.note(nano ? "Эхлээд «Спектр скан» хийнэ үү" : "Эхлээд «Хэмжих» дарна уу", true);
          if (nano) { const qd = +last.k >= 2, d = last.k === "u" ? null : qd ? QD[+last.k - 2] : X.p.d;
            recs.push({ k: last.k, t: last.k === "u" ? "u" : qd ? "qd" : "au", d, lam: last.lam }); X.row([name(last.k), d ?? "?", last.lam, +last.A.toFixed(3), qd ? (last.lam < 500 ? "шар" : last.lam < 550 ? "улбар шар" : last.lam < 590 ? "улаан" : "хүрэн улаан") : last.lam < 524 ? "час улаан" : last.lam < 540 ? "улаан ягаан" : "нил ягаан"]); X.step(2); }
          else { recs.push({ k: last.k, C: conc(last.k), lam: last.lam, A: last.A }); X.row([name(last.k), last.k === "u" ? "?" : conc(last.k), last.lam, +last.A.toFixed(3), +(100 * 10 ** -last.A).toFixed(1)]); }
          if (recs.length > 40) recs.shift(); result();
        }
      },
      tick(dt) {
        for (const m of mv) { m.t = Math.min(1, m.t + dt / 0.8); const p = ease(m.t); m.c.g.position.set(m.a[0] + (m.b[0] - m.a[0]) * p, m.a[1] + (m.b[1] - m.a[1]) * p + Math.sin(Math.PI * p) * 1.9, m.a[2] + (m.b[2] - m.a[2]) * p); }
        if (mv.length && mv.every((m) => m.t >= 1)) { mv = []; seated = true; }
        if (scanT >= 0) { scanT += dt; const n = Math.min(81, Math.floor(scanT / 3 * 81) + 1); for (; scanN < n; scanN++) scan[scanN] = Ash(cur, 380 + scanN * 5) + X.noise(0.002);
          if (scanT >= 3) { scanT = -1; let bi = 4; for (let i = 4; i <= 74; i++) if (scan[i] > scan[bi]) bi = i;
            if (nano && +cur >= 2) for (let i = 74; i >= 6; i--) if (scan[i] > 0.1 && scan[i] >= scan[i - 1] && scan[i] > scan[i - 2] && scan[i] > scan[i + 2] + 0.01) { bi = i; break; } // квант цэг: хамгийн урт долгионы (экситоны) оргил
            if (scan[bi] > 0.03) { const b = 380 + bi * 5; let m = -1; for (let w = b - 6; w <= b + 6; w++) { const a = Ash(cur, w); if (a > m) { m = a; lmax = w; } } amax = m + X.noise(0.0015); X.step(1); if (nano) last = { k: cur, lam: lmax, A: amax }; else if (Math.abs(X.p.lam - lmax) <= 3) X.step(2); }
            else { lmax = 0; X.note("Оргил илрээгүй — өнгөт дээжийн кюветийг сонгоно уу", true); } dirty = true; } }
        if (measT >= 0) { measT += dt; if (measT > 0.7) { measT = -1; last = { k: cur, lam: X.p.lam, A: Ash(cur, X.p.lam) + X.noise(0.0015) }; if (!ref) X.note("Тэглээгүй байна — заалтад кювет, уусгагчийн шингээлт орсон"); } }
        const tgt = scanT >= 0 || measT >= 0 ? 0 : -1.25; lidA += (tgt - lidA) * Math.min(1, dt * 9); lid.rotation.x = lidA;
        acc += dt; if (acc > 0.1) { acc = 0; if (scanT >= 0) dirty = true; render(); }
      },
      read: () => { const lam = nano ? lmax || "—" : X.p.lam, a = last ? last.A : null; return [["λ", lam, "нм"], ["A", a == null ? "—" : a.toFixed(3)], ["T", a == null ? "—" : (100 * 10 ** -a).toFixed(1), a == null ? "" : "%"], ["λmax", lmax || "—", lmax ? "нм" : ""], ["Кювет", name(cur)]]; },
      busy: () => scanT >= 0 || measT >= 0 || mv.length > 0,
      snap: () => ({ seed, cur, ref, lmax, amax, last, recs: recs.slice(-24) }),
      // кювет — зөвхөн KS-ээс («constructor» г.м. прототипийн түлхүүр биш); last/recs — бүтэц, тоогоор шалгана (result() → X.result)
      load(s) { if (!s) return; const okK = (k) => typeof k === "string" && KS.includes(k);
        seed = sInt(s.seed, 1, 4294967295, 0) || seed; uC = C.unk(rng(seed), X.p); cur = okK(s.cur) ? s.cur : "b"; ref = okK(s.ref) ? s.ref : null; lmax = sInt(s.lmax, 0, 780); amax = sNum(s.amax, -5, 10);
        last = isObj(s.last) && okK(s.last.k) ? { k: s.last.k, lam: sInt(s.last.lam, 380, 780), A: sNum(s.last.A, -5, 10) } : null;
        recs = (Array.isArray(s.recs) ? s.recs.slice(-40) : []).filter((r) => isObj(r) && okK(r.k)).map((r) => nano
          ? { k: r.k, t: r.k === "u" ? "u" : +r.k >= 2 ? "qd" : "au", d: r.k === "u" ? null : sNum(r.d, 0, 1000), lam: sInt(r.lam, 380, 780) }
          : { k: r.k, C: sNum(r.C, 0, 1e6), lam: sInt(r.lam, 380, 780), A: sNum(r.A, -5, 10) });
        scanN = 0; place(); recolor(); result(); },
    };
  }

  /* ---------------- AAS / ICP-MS ---------------- */
  const EL = { Pb: { wl: 283.3, cc: 0.45, std: [1, 2, 5, 10, 15, 20], lim: 100, who: 10, m: "²⁰⁸Pb", s: 5200, fc: "#c4d4ff" }, Cd: { wl: 228.8, cc: 0.028, std: [0.1, 0.25, 0.5, 1, 1.5, 2], lim: 3, who: 3, m: "¹¹¹Cd", s: 1100, fc: "#ffb4a8" },
    Cu: { wl: 324.8, cc: 0.077, std: [0.5, 1, 2, 3, 4, 5], lim: 100, who: 2000, m: "⁶³Cu", s: 3100, fc: "#6ee7a0" }, Zn: { wl: 213.9, cc: 0.018, std: [0.1, 0.2, 0.4, 0.6, 0.8, 1.0], lim: 300, who: 3000, m: "⁶⁶Zn", s: 900, fc: "#a5e8ff" }, As: { who: 10, m: "⁷⁵As", s: 700 } };
  const SITE = { city: ["Хотын төв, авто замын хажуу", { Pb: 182, Cd: 1.3, Cu: 64, Zn: 355 }], mine: ["Уурхайн хаягдлын орчим", { Pb: 428, Cd: 6.4, Cu: 940, Zn: 1210 }], farm: ["Тариалангийн талбай", { Pb: 18, Cd: 0.3, Cu: 22, Zn: 71 }], park: ["Цэцэрлэгт хүрээлэн", { Pb: 46, Cd: 0.5, Cu: 31, Zn: 112 }] };
  const SRC = { well: ["Гүний худгийн ус", { Pb: 3.1, Cd: 0.4, Cu: 18, Zn: 62, As: 14 }], river: ["Голын ус (уурхайн доод урсгал)", { Pb: 22, Cd: 2.8, Cu: 85, Zn: 96, As: 31 }], rock: ["Чулуулгийн задаргаа (1000 дахин шингэлсэн)", { Pb: 64, Cd: 6.1, Cu: 92, Zn: 88, As: 45 }] };
  const ISO = [["⁶³Cu", "Cu", 1], ["⁶⁵Cu", "Cu", 0.446], ["⁶⁴Zn", "Zn", 1.74], ["⁶⁶Zn", "Zn", 1], ["⁶⁸Zn", "Zn", 0.67], ["⁷⁵As", "As", 1], ["¹¹¹Cd", "Cd", 1], ["¹¹⁴Cd", "Cd", 2.24], ["²⁰⁶Pb", "Pb", 0.46], ["²⁰⁷Pb", "Pb", 0.42], ["²⁰⁸Pb", "Pb", 1]];

  function aas(X, sub) {
    const icp = sub === "icp", soil = sub === "soil", KS = ["b", "1", "2", "3", "4", "5", "6", "u"], ELS = icp ? ["Pb", "Cd", "Cu", "Zn", "As"] : ["Pb", "Cd", "Cu", "Zn"], ISTD = [1, 5, 10, 25, 50, 100], U = icp ? "мкг/л" : "мг/л";
    let seed = 1 + (Math.random() * 1e9 | 0), uR = {}, fl = false, cur = "b", off = {}, sg = 0, aspT = -1, zeroing = false, last = null, recs = [], acc = 0, dirty = true, trayX = 0, tw = 0, turA = 0;
    const tr = new Float32Array(140); let trN = 0;
    const el = () => EL[X.p.el] ? X.p.el : "Pb";
    const conc = (k, e = el()) => k === "b" ? 0 : k !== "u" ? (icp ? ISTD : EL[e].std)[+k - 1] : icp ? (SRC[X.p.src] || SRC.well)[1][e] : soil ? (SITE[X.p.site] || SITE.city)[1][e] / 50 / (+X.p.df || 1) : uR[e];
    const raw = (k, e = el()) => { const c = conc(k, e); if (icp) return 45 + EL[e].s * c; const a = 0.0044 * c / EL[e].cc * (soil ? 1 : Math.exp(-((((X.p.h ?? 7) - 7) / 6) ** 2))); return 0.002 + a / (1 + 0.28 * a); };
    const name = (k) => k === "b" ? "Тэг" : k === "u" ? (soil ? "Хөрсний задаргаа" : "Дээж") : `Ст-${k}`;
    const fy = (v) => icp ? Math.round(v) : +v.toFixed(4);
    const mkU = () => { const r = rng(seed); uR = {}; for (const e of ELS) uR[e] = EL[e].std ? +(EL[e].std[5] * (0.25 + 0.5 * r())).toFixed(3) : 0; };

    /* ---- 3D ---- */
    const bx = -2.6, bz = -0.7, by = 0.5;
    const lb = X.device({ w: 1.9, h: 2.0, d: 2.4, screen: false, label: icp ? "RF 27 МГц" : "Чийдэн", labelY: 0.5 }); X.add(lb.g, bx - 1.75, 0, bz); X.tag(lb.g, icp ? "RF генератор, манан үүсгэгч камер" : "Чийдэнгийн тасалгаа");
    const rb = X.device({ w: 2.2, h: 2.0, d: 2.4, screen: { w: 1.7, h: 0.6, y: 1.5 }, label: icp ? "Квадруполь MS" : "Монохроматор", labelY: 0.55, knobs: [[-0.8, 0.95], [0.8, 0.95]] }); X.add(rb.g, bx + 1.9, 0, bz);
    X.tag(rb.g, icp ? "Интерфейс конус, квадруполь масс-шүүлтүүр, детектор" : "Монохроматор ба фотоүржүүлэгч (ФЭУ)");
    X.add(X.box(1.6, by, 2.4, "#cbd5e1"), bx, 0, bz); X.add(X.box(1.6, 2.0, 0.12, "#94a3b8"), bx, 0, bz - 1.14);
    const hood = X.add(X.box(2.0, 0.22, 1.7, "#9ca3af", { m: 0.6, r: 0.35 }), bx, 3.25, bz - 0.3); X.add(X.cyl(0.4, 0.55, 1.6, "#9ca3af", { m: 0.6, r: 0.35 }), bx, 3.47, bz - 0.4); X.tag(hood, "Сорох хошуу (халуун хий зайлуулна)");
    const flM = glow(X, "#5fb3ff", 0.6), flM2 = glow(X, "#ffffff", 0.5); let flame, flame2;
    const tur = new X.T.Group();
    if (icp) {
      const torch = X.add(X.cyl(0.2, 0.2, 1.0, X.glass(), { seg: 20 }), bx - 0.55, by + 0.75, bz - 0.2); torch.rotation.z = -Math.PI / 2; torch.renderOrder = 2; X.tag(torch, "Кварцан бамбар (Ar плазм ≈ 6000–8000 К)");
      [0, 1, 2].forEach((i) => { const t = X.add(new X.T.Mesh(new X.T.TorusGeometry(0.27, 0.04, 8, 28), X.mat("#b45309", { m: 0.9, r: 0.3 })), bx + 0.05 + i * 0.16, by + 0.75, bz - 0.2); t.rotation.y = Math.PI / 2; X.tag(t, "RF индукцийн ороомог"); });
      flame = X.add(new X.T.Mesh(new X.T.SphereGeometry(0.17, 16, 12), flM2), bx + 0.25, by + 0.75, bz - 0.2); flame2 = X.add(new X.T.Mesh(new X.T.SphereGeometry(0.25, 16, 12), flM), bx + 0.35, by + 0.75, bz - 0.2);
      const cone = X.add(X.cyl(0.05, 0.3, 0.3, "#d1d5db", { m: 0.9, r: 0.25 }), bx + 0.8, by + 0.75, bz - 0.2); cone.rotation.z = Math.PI / 2; X.tag(cone, "Дээж авах Ni конус (ионуудыг вакуум руу)");
      const pp = X.add(X.cyl(0.3, 0.3, 0.16, "#1f2937"), bx - 1.75, 2.0, bz + 0.5); X.tag(pp, "Перисталтик шахуурга (дээжийг манан үүсгэгч рүү)"); X.add(tur, bx - 1.75, 2.17, bz + 0.5); tur.add(X.box(0.5, 0.06, 0.08, "#e5e7eb"));
    } else {
      X.add(X.cyl(0.14, 0.2, 0.55, "#6b7280", { m: 0.7, r: 0.3 }), bx, by, bz - 0.2);
      const head = X.add(X.box(1.15, 0.14, 0.2, "#374151", { m: 0.8, r: 0.3 }), bx, by + 0.55, bz - 0.2); X.tag(head, "Завсарт шатаагч 10 см (агаар–ацетилен, ≈2300 °C) — дарж асаана", () => inst.onAction("ign"));
      const fg = new X.T.BoxGeometry(1.0, 1, 0.07); fg.translate(0, 0.5, 0); flame = X.add(new X.T.Mesh(fg, flM), bx, by + 0.7, bz - 0.2);
      const fg2 = new X.T.BoxGeometry(0.95, 1, 0.05); fg2.translate(0, 0.5, 0); flame2 = X.add(new X.T.Mesh(fg2, flM2), bx, by + 0.7, bz - 0.2);
      X.add(new X.T.Mesh(new X.T.BoxGeometry(1.6, 0.03, 0.03), glow(X, "#c4b5fd", 0.55)), bx, by + 0.95, bz - 0.2);
      X.add(tur, bx - 1.75, 2.0, bz + 0.2); tur.add(X.cyl(0.62, 0.62, 0.1, "#475569", { m: 0.6, r: 0.35 }));
      ELS.forEach((e, i) => { const a = i * Math.PI / 2, lg = new X.T.Group(); lg.position.set(Math.cos(a) * 0.4, 0.1, -Math.sin(a) * 0.4); tur.add(lg);
        const gl = X.cyl(0.14, 0.14, 0.75, X.glass(), { seg: 16 }); gl.renderOrder = 2; lg.add(gl); const ca = X.cyl(0.07, 0.07, 0.3, "#f97316", { e: "#ff6b3d", ei: 1.6 }); ca.position.y = 0.12; lg.add(ca); lg.add(X.cyl(0.15, 0.15, 0.1, "#111827"));
        const t = X.text(e, { w: 0.3, size: 60, color: "#ffffff", bg: "#0f172a" }); t.position.set(0, 0.95, 0); lg.add(t);
        X.tag(lg, `Хөндий катодын чийдэн ${e} (${EL[e].wl} нм) — дарж сонгоно`, () => { X.setParam("el", e); inst.onParam("el", e); }); });
    }
    X.add(X.tube([[bx, by + 0.25, bz + 0.55], [bx, 1.15, bz + 1.3], [bx + 0.02, 0.62, 1.98], [bx, 0.14, 2.0]], 0.018, "#f8fafc", { r: 0.3 }));
    const tray = new X.T.Group(); X.add(tray, 0, 0, 2.0); const trayB = X.box(4.3, 0.08, 0.75, "#e2e8f0"); tray.add(trayB); X.tag(trayB, "Дээжийн тавиур (автосэмплер)");
    const bk = {}; KS.forEach((k, i) => { const v = X.vessel("beaker", { r: 0.2, h: 0.5, color: k === "b" ? "#eaf6ff" : k === "u" ? (soil ? "#d9c58a" : "#cfe8d8") : mix("#eaf6ff", "#7cc4f0", i / 7), op: 0.6, level: 0.7 }); v.g.position.set((i - 3.5) * 0.52, 0.08, 0); tray.add(v.g); bk[k] = v;
      const t = X.text(k === "b" ? "0" : k === "u" ? "?" : k, { w: 0.26, size: 60, color: "#0f172a" }); t.position.set((i - 3.5) * 0.52, 0.09, 0.3); t.rotation.x = -Math.PI / 2; tray.add(t);
      X.tag(v.g, `${name(k)} — дарж капиллярын доор тавина`, () => { X.setParam("smp", k); inst.onParam("smp", k); }); });
    const mon = X.monitor({ w: 4.0, h: 2.5 }); X.add(mon.g, 3.6, 0, -1.6, -0.36); X.tag(mon.g, icp ? "Компьютер — массын спектр" : "Компьютер — шингээлтийн дохио");
    (icp ? [["#3f6212", "Ar"]] : [["#7f1d1d", "C₂H₂"], ["#1f2937", "Агаар"]]).forEach(([c, n], i) => { const g = new X.T.Group(); g.add(X.cyl(0.42, 0.42, 4.2, c, { r: 0.4, m: 0.3 })); const s = X.sphere(0.42, c, { r: 0.4, m: 0.3 }); s.position.y = 4.2; g.add(s); const v = X.cyl(0.1, 0.1, 0.35, "#d4a017", { m: 0.9, r: 0.3 }); v.position.y = 4.6; g.add(v);
      const t = X.text(n, { w: 0.6, size: 56, color: "#ffffff" }); t.position.set(0, 2.6, 0.43); g.add(t); X.add(g, 6.6 + i * 0.95, 0, -2.4); X.tag(g, `${n} баллон`); });
    X.label(icp ? "ICP-MS" : "Атом шингээлтийн спектрометр", [bx, 4.5, bz]); const lblS = X.label("", [bx, 2.6, bz + 1.3], { cls: "big" });

    function solve(e) { const pts = recs.filter((r) => r.k !== "u" && r.v[e] != null).map((r) => [conc(r.k, e), r.v[e]]), u = recs.filter((r) => r.k === "u" && r.v[e] != null).pop(), f = pts.length >= 3 ? X.linfit(pts) : null, ok = f && f.a > 0; return { pts, u, f: ok ? f : null, cx: ok && u ? (u.v[e] - f.b) / f.a : null, over: ok && u ? u.v[e] > Math.max(...pts.map((p) => p[1])) * 1.06 : false }; }
    function result() {
      const e = el(), r = solve(e); X.plotSet(0, r.pts); X.plotSet(1, r.cx != null ? [[+r.cx.toFixed(4), r.u.v[e]]] : []); if (!r.f) return X.result(null);
      X.step(3); let h = `${icp ? EL[e].m : e + " " + EL[e].wl + " нм"}: ${icp ? "I" : "A"} = ${+r.f.a.toPrecision(3)}·C ${r.f.b < 0 ? "−" : "+"} ${X.fmt(Math.abs(r.f.b))}, R² = ${r.f.r2.toFixed(4)} (n = ${r.pts.length}).`;
      if (r.u && !icp) { X.step(4); X.step(5); const tc = conc("u", e);
        h += ` Дээж: C = <b>${r.cx.toFixed(3)} мг/л</b> (жинхэнэ ${tc.toFixed(3)})`;
        if (soil) { const df = +X.p.df || 1, w = r.cx * df * 50 / 1.0, lim = EL[e].lim; h += ` → хөрсөнд w = C·DF·V/m = ${r.cx.toFixed(3)}·${df}·50 мл / 1.000 г = <b>${w.toFixed(1)} мг/кг</b>. Зөвшөөрөгдөх дээд хэмжээ (MNS 5850) ${lim} мг/кг → <b>${w > lim ? `${(w / lim).toFixed(1)} дахин ХЭТЭРСЭН ⚠️` : "хэвийн ✓"}</b>.`; }
        else h += `, алдаа ${((r.cx - tc) / tc * 100).toFixed(1)} %.`;
        if (r.over) h += ` ⚠️ Дохио дээд стандартаас их — ${soil ? "шингэрүүлэлтийн коэффициентийг ихэсгэж" : "дээжийг шингэлж"} дахин хэмжинэ (муруй хазайж бага гарна).`; }
      if (icp) { const rows = ELS.map((x) => [x, solve(x)]).filter(([, s]) => s.cx != null); if (rows.length) { X.step(4); X.step(5); h += " Дээжийн найрлага (мкг/л): " + rows.map(([x, s]) => `${x} <b>${s.cx.toFixed(1)}</b>${s.cx > EL[x].who ? " ⚠️" : ""}`).join(", ") + ". ДЭМБ-ын ундны усны удирдамж: Pb 10, Cd 3, As 10 мкг/л — ⚠️ тэмдэгтэй нь хэтэрсэн."; } }
      X.result(h);
    }
    function drawMon() {
      if (icp) { const v = last ? last.v : null;
        mplot(mon, `Массын спектр — ${last ? name(last.k) : "хэмжээгүй"}`, { xr: [0, ISO.length], yr: [1, 6], xl: "m/z (изотоп)", yl: "lg I, тоолол/с", noX: true, nx: ISO.length, dy: 0 }, (c, PX, PY, b) => {
          ISO.forEach(([n, e, f], i) => { const cps = v ? Math.max(12, (v[e] + (off[e] || 0) - 45) * f + 45) : 14, x = PX(i + 0.5); c.fillStyle = e === el() ? "#fbbf24" : "#38bdf8"; c.fillRect(x - 14, PY(Math.log10(cps)), 28, b.y0 + b.h - PY(Math.log10(cps)));
            c.fillStyle = "#cbd5e1"; c.font = "700 21px " + b.F; c.textAlign = "center"; c.fillText(n, x, b.y0 + b.h + 24); }); }); return; }
      let mx = 0.04; for (let i = 0; i < 140; i++) if (tr[i] > mx) mx = tr[i]; const ym = Math.ceil(mx * 12) / 10;
      mplot(mon, `${el()} ${EL[el()].wl} нм — шингээлтийн дохио`, { xr: [-14, 0], yr: [-0.1 * ym, ym], xl: "t, с", yl: "A", nx: 7, dy: 3 }, (c, PX, PY, b) => {
        c.strokeStyle = "#4ade80"; c.lineWidth = 4; c.lineJoin = "round"; c.beginPath(); for (let i = 0; i < 140; i++) { const x = PX(-14 + i * 0.1), y = PY(tr[(trN + i) % 140]); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
        if (!fl) { c.fillStyle = "#f87171"; c.font = "800 30px " + b.F; c.textAlign = "center"; c.fillText("ДӨЛ УНТРААТАЙ", b.x0 + b.w / 2, b.y0 + 40); } });
    }
    function render() {
      const e = el(), v = sg - (off[e] || 0);
      rb.scr.set(icp ? [`${EL[e].m}`, fl ? `${Math.max(0, Math.round(v))} т/с` : "ПЛАЗМ УНТАРСАН"] : [`${e} ${EL[e].wl} нм`, fl ? `A ${v.toFixed(3)}` : "ДӨЛ УНТАРСАН"]);
      lblS.set(aspT >= 0 ? (zeroing ? "Тэглэж байна…" : "Соруулж байна…") : last && last.k === cur && last.v[e] != null ? `${icp ? "I" : "A"} = ${fy(last.v[e])}${icp ? " т/с" : ""}` : "");
      if (dirty) { dirty = false; drawMon(); }
    }
    const ignN = () => fl ? (icp ? "Плазм унтраах" : "Дөл унтраах") : icp ? "Плазм асаах" : "Дөл асаах";
    const params = [{ k: "el", n: icp ? "Калибровкийн изотоп" : "Элемент (чийдэн)", opts: ELS.map((e) => [e, icp ? `${EL[e].m}` : `${e} — ${EL[e].wl} нм`]), v: "Pb" }, { k: "smp", n: "Уусмал", opts: KS.map((k) => [k, k === "b" ? "Тэг уусмал (1 % HNO₃)" : k === "u" ? (soil ? "Хөрсний задаргаа" : icp ? "Дээж" : "Үл мэдэгдэх дээж") : `Стандарт ${k}`]), v: "b" }];
    if (soil) params.push({ k: "site", n: "Хөрсний дээж", opts: Object.entries(SITE).map(([k, v]) => [k, v[0]]), v: "city" }, { k: "df", n: "Шингэрүүлэлт DF", opts: [["1", "1 (шингэлээгүй)"], ["5", "5 дахин"], ["10", "10 дахин"], ["50", "50 дахин"]], v: "1" });
    else if (icp) params.push({ k: "src", n: "Дээж", opts: Object.entries(SRC).map(([k, v]) => [k, v[0]]), v: "well" });
    else params.push({ k: "h", n: "Шатаагчийн өндөр", u: "мм", min: 2, max: 14, step: 1, v: 7 });

    const inst = {
      title: icp ? "ICP-MS: олон элементийн зэрэг шинжилгээ" : soil ? "Хөрсөн дэх хүнд металлыг AAS-ээр тодорхойлох" : "Атом шингээлтийн спектрометр (дөлийн AAS)",
      goal: icp ? "Индукцийн холбоост плазмын масс-спектрометрээр Pb, Cd, Cu, Zn, As-ийг нэгэн зэрэг хэмжиж, изотоп тус бүрийн калибровкоор дээжийн найрлагыг тодорхойлон удирдамжийн хэмжээтэй харьцуулах." : soil ? "Хүчлээр задалсан хөрсний дээжийн Pb, Cd, Cu, Zn-ийг AAS-ээр хэмжиж, шингэрүүлэлтийг тооцон мг/кг-аар илэрхийлж, зөвшөөрөгдөх дээд хэмжээтэй харьцуулах." : "Хөндий катодын чийдэн, агаар–ацетилений дөл ашиглан Pb, Cd, Cu, Zn-ийн калибровкийн шулуун байгуулж, үл мэдэгдэх дээжийн концентрацыг тодорхойлох.",
      kit: icp ? ["ICP-MS (Ar плазм, квадруполь)", "Аргон 99.999 %", "Олон элементийн стандарт 1–100 мкг/л", "Тэг уусмал 1 % HNO₃", "Дотоод стандарт (Rh, In)", "Усны / задаргааны дээж"] : ["Атом шингээлтийн спектрометр", "Хөндий катодын чийдэн: Pb, Cd, Cu, Zn", "Ацетилен, шахсан агаар", "Стандарт уусмал 6 ш, тэг уусмал", soil ? "Хөрсний дээж 1.000 г → HNO₃ + HCl (3:1)-ээр задалж 50 мл болгосон" : "Үл мэдэгдэх дээж", "Сорох хошуу"],
      theory: icp ? "<p><b>ICP-MS.</b> Аргоны плазм (6000–8000 К) дээжийг атомчилж, <b>M⁺ ион</b> болгоно; квадруполь шүүлтүүр ионуудыг m/z-ээр ялгаж, детектор тоолно (тоолол/с). Дохио I = S·a·C — мэдрэмж S, изотопын тархалт a.</p><p>Бүх элементийг <b>нэг удаагийн хэмжилтээр</b>, нг/л түвшинд тодорхойлно. Изотопын харьцаа тогтмол (²⁰⁶Pb : ²⁰⁷Pb : ²⁰⁸Pb ≈ 24 : 22 : 52; ⁶³Cu : ⁶⁵Cu ≈ 69 : 31) тул оргилын харьцаагаар элементийг баталгаажуулна. ⁷⁵As-д ⁴⁰Ar³⁵Cl⁺ давхцал саад болдог.</p>"
        : "<p><b>Атом шингээлт.</b> Дөлд дээж ууршиж чөлөөт атом болно; хөндий катодын чийдэн тухайн элементийн <b>резонансын шугамыг</b> (Pb 283.3, Cd 228.8, Cu 324.8, Zn 213.9 нм) цацруулж, үндсэн төлөвийн атомууд түүнийг шингээнэ: <b>A = lg(I₀/I) = k·l·C</b>.</p><p>Чийдэн бүр зөвхөн өөрийн элементэд тохирно — сонгомол чанарын үндэс. Шинж чанарын концентрац (1 % шингээлт, A = 0.0044): Pb 0.45, Cu 0.077, Cd 0.028, Zn 0.018 мг/л. Өндөр концентрацад муруй хазайдаг тул дээжийг шугаман мужид шингэлнэ." + (soil ? "</p><p><b>Хөрс:</b> w (мг/кг) = C (мг/л) · DF · V (мл) / m (г). MNS 5850 зөвшөөрөгдөх дээд хэмжээ: Pb 100, Cd 3, Cu 100, Zn 300 мг/кг.</p>" : " Шатаагчийн өндөр нь атомын үүлний хамгийн нягт бүсийг гэрлийн замд тааруулна.</p>"),
      safety: icp ? "Плазмыг шууд харж болохгүй (хэт ягаан туяа). Хүчиллэг дээжтэй бээлий, нүдний шилтэй ажиллана. Сорох агааржуулалт ажиллаж байх ёстой." : "Ацетилен тэсрэх аюултай: хоолойн битүүмжлэл, сорох хошууг шалгасны дараа дөл асаана; дөлийг хараа хяналтгүй орхихгүй. Хүнд металлын уусмал хортой — бээлийтэй ажиллаж, хаягдлыг тусгай саванд хийнэ.",
      steps: [icp ? "Плазмыг асааж тогтворжуулна" : "Элементийн чийдэнг сонгож, дөлийг асаана", "Тэг уусмалыг соруулж «Тэглэх»", "Стандартуудыг дараалан «Соруулж хэмжих» → «Бүртгэх»", "Калибровкийн шулуун (≥3 цэг) байгуулна", "Дээжийг хэмжиж бүртгэнэ", soil ? "мг/кг-д шилжүүлж зөвшөөрөгдөх хэмжээтэй харьцуулна" : icp ? "Изотопыг сольж бусад элементийг харна" : "Концентрацыг тооцож алдааг үнэлнэ"],
      params,
      actions: [{ k: "ign", n: icp ? "Плазм асаах" : "Дөл асаах", icon: "fire" }, { k: "zero", n: "Тэглэх", icon: "check" }, { k: "asp", n: "Соруулж хэмжих", icon: "zap", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: `C, ${U}`, y: icp ? "I, тоолол/с" : "Шингээлт A", type: "scatter", fit: true, series: [{ n: "Стандарт", c: "#2563eb" }, { n: "Дээж", c: "#e11d48" }] },
      cols: ["Уусмал", "Элемент", `C, ${U}`, icp ? "I, т/с" : "A"],
      view: { pos: [0.4, 6.6, 14.2], target: [-0.3, 1.7, 0] },
      reset() { mkU(); fl = false; cur = "b"; off = {}; sg = icp ? 45 : 0; aspT = -1; last = null; recs = []; tr.fill(0); X.setParam("smp", "b"); X.plotClear(); X.result(null); X.act("ign", { n: ignN(), on: false }); dirty = true; render(); },
      onParam(k, v) {
        if (k === "smp") { if (aspT >= 0) { X.setParam("smp", cur); return X.note("Хэмжилт дуусахыг хүлээнэ үү", true); } cur = bk[v] ? v : "b"; if (last && last.k !== cur) last = null; return; }
        if (k === "el") { if (!icp) { last = null; tr.fill(0); } dirty = true; return result(); }
        if (k === "h") { last = null; return; }
        last = null; const n = recs.length; recs = recs.filter((r) => r.k !== "u"); if (n !== recs.length) X.note("Дээж өөрчлөгдсөн — дахин хэмжинэ"); result();
      },
      onAction(k) {
        if (k === "ign") { fl = !fl; X.act("ign", { n: ignN(), on: fl }); if (fl) X.step(0); else aspT = -1; dirty = true; }
        else if (k === "zero" || k === "asp") { if (aspT >= 0) return; if (!fl) return X.note(icp ? "Эхлээд плазмыг асаана уу" : "Эхлээд дөлийг асаана уу", true); if (Math.abs(tw - trayX) > 0.05) return X.note("Тавиур байрлалдаа очихыг хүлээнэ үү", true);
          zeroing = k === "zero"; if (zeroing && cur !== "b") X.note("Анхаар: тэг уусмал биш уусмалаар тэглэж байна", true); aspT = 0; last = null; }
        else if (k === "rec") { if (!last) return X.note("Эхлээд «Соруулж хэмжих» дарна уу", true); const e = el();
          recs = recs.filter((r) => !(r.k === last.k && (icp || r.v[e] != null))); recs.push({ k: last.k, v: Object.assign({}, last.v) }); if (recs.length > 60) recs.shift();
          X.row([name(last.k), icp ? EL[e].m : e, last.k === "u" ? "?" : conc(last.k, e), fy(last.v[e] ?? 0)]); if (last.k !== "u") X.step(2); result(); }
      },
      tick(dt, t) {
        tw = -(KS.indexOf(cur) - 3.5) * 0.52 + bx; trayX += (tw - trayX) * Math.min(1, dt * 5); tray.position.x = trayX;
        const e = el(), asp = aspT >= 0, tgt = fl && asp ? raw(cur, e) : icp ? 45 : 0;
        sg += (tgt - sg) * Math.min(1, dt * (asp ? 2.6 : 4));
        if (asp) { aspT += dt; bk[cur].setLevel(Math.max(0.25, bk[cur].level - dt * 0.012));
          if (aspT > 2.8) { aspT = -1; const v = {}; for (const x of icp ? ELS : [e]) { const r = raw(cur, x) * (1 + X.noise(0.008)) + (icp ? X.noise(Math.sqrt(raw(cur, x)) * 0.5) : X.noise(0.0008)); if (zeroing) off[x] = r; v[x] = r - (off[x] || 0); }
            if (zeroing) { X.step(1); X.note("Тэглэлээ"); } else last = { k: cur, v }; dirty = true; } }
        if (icp) { const s = fl ? 1 + 0.06 * Math.sin(t * 31) : 0.001; flame.scale.set(s * 1.6, s, s); flame2.scale.set(s * 1.9, s * 0.9, s * 0.9); flame.visible = flame2.visible = fl; if (fl) tur.rotation.y += dt * 5; }
        else { const f = fl ? 0.85 + 0.1 * Math.sin(t * 27) + 0.06 * Math.sin(t * 41) : 0.001; flame.scale.y = f; flame2.scale.y = f * 0.45; flame.visible = flame2.visible = fl;
          const ta = ELS.indexOf(e) * Math.PI / 2; turA += (ta - turA) * Math.min(1, dt * 5); tur.rotation.y = -turA; }
        acc += dt; if (acc > 0.1) { acc = 0; flM.color.copy(X.col(icp ? (asp ? "#a78bfa" : "#93c5fd") : asp && fl && cur !== "b" ? EL[e].fc : "#5fb3ff"));
          if (!icp) { tr[trN] = Math.max(-0.01, sg - (off[e] || 0) + (fl ? X.noise(0.0012) : 0)); trN = (trN + 1) % 140; dirty = true; } render(); }
      },
      read: () => { const e = el(), v = last && last.v[e] != null ? last.v[e] : null; return [[icp ? "Изотоп" : "Шугам", icp ? EL[e].m : EL[e].wl, icp ? "" : "нм"], [icp ? "Дохио" : "A", v == null ? "—" : fy(v), icp && v != null ? "т/с" : ""], ["Уусмал", name(cur)], [icp ? "Плазм" : "Дөл", fl ? "асаалттай" : "унтарсан"], ["Стандарт", recs.filter((r) => r.k !== "u" && r.v[e] != null).length, "цэг"]]; },
      busy: () => aspT >= 0,
      snap: () => ({ seed, fl, cur, off, last, recs: recs.slice(-30) }),
      // cur — зөвхөн KS-ээс (bk["constructor"] үнэн гарна); off/v — зөвхөн ELS түлхүүр, тоо (result() → X.result)
      load(s) { if (!s) return; const okK = (k) => typeof k === "string" && KS.includes(k), ev = (o) => { const r = {}; if (isObj(o)) for (const e of ELS) if (o[e] != null) r[e] = sNum(o[e], -1e9, 1e9); return r; };
        seed = sInt(s.seed, 1, 4294967295, 0) || seed; mkU(); fl = !!s.fl; cur = okK(s.cur) ? s.cur : "b"; off = ev(s.off);
        last = isObj(s.last) && okK(s.last.k) ? { k: s.last.k, v: ev(s.last.v) } : null;
        recs = (Array.isArray(s.recs) ? s.recs.slice(-60) : []).filter((r) => isObj(r) && okK(r.k)).map((r) => ({ k: r.k, v: ev(r.v) }));
        X.act("ign", { n: ignN(), on: fl }); dirty = true; result(); },
    };
    return inst;
  }

  /* ---------------- 96 нүхт хавтан уншигч ---------------- */
  const AG = { il6: { n: "Интерлейкин-6 (IL-6)", u: "пг/мл", top: 200, cut: 7, cn: "үрэвслийн босго 7 пг/мл" }, brc: { n: "Бруцеллёзын эсрэг IgG (мал)", u: "Е/мл", top: 160, cut: 15, cn: "эерэг ≥ 15 Е/мл" }, tsh: { n: "Бамбайн идэвхжүүлэгч даавар (ТТГ)", u: "мМЕ/л", top: 40, cut: 4, cn: "лавлах дээд хязгаар 4.0 мМЕ/л" } };
  const DR = { dox: { n: "Доксорубицин", ic: 0.4, h: 1.1, top: 10 }, cis: { n: "Цисплатин", ic: 8, h: 1.3, top: 100 }, ptx: { n: "Паклитаксел", ic: 0.012, h: 0.9, top: 1 } };
  const HF = { 24: [2.2, 0.72], 48: [1, 1], 72: [0.55, 1.22] };
  function plate(X, sub0) {
    const sub = sub0 || "elisa", elisa = sub === "elisa", ic = sub === "ic50", WL = elisa ? 450 : 570;
    const ST = elisa ? ["Дээж, стандарт нэмэх", "Инкубац 37 °C, угаах", "HRP коньюгат, угаах", "TMB субстрат (хөх)", "Зогсоох уусмал H₂SO₄"] : ["Эс суулгах (10⁴ эс/нүх)", "Эмийн шингэрүүлэлт нэмэх", "Инкубац 37 °C, 5 % CO₂", "MTT нэмэх, 4 цаг", "DMSO-оор формазан уусгах"];
    let seed = 1 + (Math.random() * 1e9 | 0), st = 0, an = null, odm = null, sc = [], acc = 0, dirty = true, drw = 1, fitR = null;
    const od = new Float32Array(96);
    const ag = () => AG[X.p.ag] || AG.il6, drug = (s) => { const a = DR[X.p.drug] || DR.dox; return s ? (a === DR.dox ? DR.cis : DR.dox) : a; };
    const stdC = (i) => i === 7 ? 0 : ag().top / 2 ** i, dC = (s, i) => drug(s).top / 3 ** (7 - i);
    const f4 = (x, a, d, c, b) => x <= 0 ? a : d + (a - d) / (1 + (x / c) ** b);
    const hf = () => HF[X.p.hr] || HF[48];
    // нүхний үүрэг: [төрөл, индекс, багц]
    const role = (r, c) => elisa ? (c < 2 ? ["std", r] : c < 6 ? ["smp", r + (c >= 4 ? 8 : 0)] : null) : (r === 0 || r === 7 || c === 0 || c === 11) ? ["pbs"] : c === 1 ? ["blk"] : c === 2 ? ["ctl", 0, ic && r >= 4 ? 1 : 0] : ["dose", c - 3, ic && r >= 4 ? 1 : 0];
    function build() {
      const r = rng(seed), g = () => { let u = 0; for (let i = 0; i < 6; i++) u += r(); return (u - 3) / 0.707; }; sc = [];
      if (elisa) for (let i = 0; i < 16; i++) sc.push(Math.min(ag().top * 0.8, ag().cut * Math.exp((r() - 0.47) * 3.4)));
      for (let R = 0; R < 8; R++) for (let c = 0; c < 12; c++) { const ro = role(R, c), n1 = g(), n2 = g(); let v = 0.045;
        if (ro) { if (elisa) v = f4(ro[0] === "std" ? stdC(ro[1]) : sc[ro[1]], 0.06, 3.0, ag().top / 5, 1.2) * (1 + 0.03 * n1) + 0.006 * n2;
          else if (ro[0] === "pbs") v = 0.04; else if (ro[0] === "blk") v = 0.07 + 0.004 * n1;
          else { const d = drug(ro[2]), via = ro[0] === "ctl" ? 1 : 0.04 + 0.96 / (1 + (dC(ro[2], ro[1]) / (d.ic * hf()[0])) ** d.h); v = 0.07 + 1.12 * hf()[1] * via * (1 + 0.045 * n1) + 0.005 * n2; } }
        od[R * 12 + c] = Math.max(0.03, v); }
    }
    const wcol = (R, c, s) => { const ro = role(R, c), v = od[R * 12 + c];
      if (!ro || s <= 0) return "#e8edf3";
      if (elisa) return s < 3 ? "#f3efdc" : s === 3 ? "#efe9f5" : s === 4 ? mix("#eef6ff", "#1d4ed8", Math.min(1, v / 2.6) ** 0.8) : mix("#fdfbe8", "#e3a008", Math.min(1, v / 2.6) ** 0.8);
      if (ro[0] === "pbs") return "#dff1fb"; if (ro[0] === "blk") return s >= 4 ? "#f4dc7a" : "#f6c9d4"; const via = Math.min(1, Math.max(0, (v - 0.07) / (1.12 * hf()[1])));
      return s < 4 ? (s === 3 ? mix("#f0b24a", "#f6c9d4", via) : "#f6c9d4") : s === 4 ? mix("#f4dc7a", "#6d28d9", via * 0.6) : mix("#f4eefc", "#5b21b6", via ** 0.85); };

    /* ---- 3D ---- */
    const rxp = -2.2, rzp = -1.3;
    const rd = X.device({ w: 3.6, h: 1.7, d: 3.0, color: "#eef2f7", screen: { w: 1.9, h: 0.55, y: 1.35, x: -0.5 }, label: "Хавтан уншигч", labelY: 0.85, knobs: [[1.2, 1.3], [1.2, 0.9]] }); X.add(rd.g, rxp, 0, rzp); X.tag(rd.g, `Микрохавтан уншигч (${WL} нм шүүлтүүр)`);
    X.add(X.box(2.5, 0.32, 0.04, "#0f172a"), rxp, 0.2, rzp + 1.5);
    const dr = new X.T.Group(); X.add(dr, rxp, 0.25, rzp); const drB = X.rbox(2.4, 0.08, 1.75, 0.03, "#334155", { m: 0.4 }); dr.add(drB);
    X.tag(drB, "Хавтангийн тэвш — «Унших» үед дотогш орно");
    const pl = new X.T.Group(); pl.position.y = 0.08; dr.add(pl); pl.add(X.rbox(2.1, 0.2, 1.42, 0.05, "#f8fafc", { r: 0.25 }));
    const wm = new X.T.InstancedMesh(new X.T.CylinderGeometry(0.066, 0.066, 0.03, 14), new X.T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.2 }), 96), m4 = new X.T.Matrix4();
    const wx = (c) => (c - 5.5) * 0.162, wz = (r) => (r - 3.5) * 0.162;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 12; c++) { m4.makeTranslation(wx(c), 0.2, wz(r)); wm.setMatrixAt(r * 12 + c, m4); wm.setColorAt(r * 12 + c, X.col("#e8edf3")); }
    pl.add(wm); X.tag(pl, "96 нүхт хавтан (8 × 12; A–H мөр, 1–12 багана)");
    const pip = new X.T.Group(); X.add(pip, 1.2, 1.2, 1.4);
    const ph = X.rbox(0.3, 1.5, 0.34, 0.08, "#1d4ed8", { r: 0.4 }); ph.position.y = 0.75; pip.add(ph); const pb = X.box(0.22, 0.26, 1.3, "#e5e7eb"); pb.position.y = 0.5; pip.add(pb); const pk = X.cyl(0.1, 0.1, 0.2, "#f8fafc"); pk.position.y = 2.25; pip.add(pk);
    for (let r = 0; r < 8; r++) { const t = X.cyl(0.035, 0.012, 0.5, "#fef9c3", { op: 0.85 }); t.position.set(0, 0, wz(r)); pip.add(t); }
    X.tag(pip, "8 сувагт пипетк — дарж дараагийн шатыг гүйцэтгэнэ", () => inst.onAction("next"));
    const tro = X.add(X.rbox(0.9, 0.3, 1.6, 0.05, "#f1f5f9"), 2.4, 0, 1.5), trM = own(X, "#f3efdc", { op: 0.9 }); X.add(new X.T.Mesh(new X.T.BoxGeometry(0.74, 0.06, 1.44), trM), 2.4, 0.28, 1.5); X.tag(tro, "Урвалжийн тэвш");
    X.tag(X.add(X.rbox(1.3, 0.75, 0.9, 0.05, "#fde047", { r: 0.5 }), 4.0, 0, 1.6), "Пипеткийн хошууны хайрцаг");
    const inc = X.device({ w: 2.4, h: 2.6, d: 2.0, color: "#e5e7eb", screen: { w: 1.0, h: 0.34, y: 2.3 }, label: elisa ? "Инкубатор" : "CO₂ инкубатор", labelY: 1.1 }); X.add(inc.g, -6.0, 0, -1.9, 0.3); X.tag(inc.g, "Инкубатор 37 °C"); inc.scr.set("37.0 °C");
    const mon = X.monitor({ w: 4.4, h: 2.8 }); X.add(mon.g, 3.3, 0, -1.7, -0.34); X.tag(mon.g, "Компьютер — хавтангийн зураглал, OD");
    X.add(X.bottle({ label: elisa ? "TMB" : "MTT", color: elisa ? "#7c5a2b" : "#a16207", h: 0.9, r: 0.3 }), 0.4, 0, -2.6); X.add(X.bottle({ label: elisa ? "H₂SO₄" : "DMSO", amber: false, h: 1.0, r: 0.3 }), 1.1, 0, -2.7);
    X.label("Хавтан уншигч", [rxp, 2.5, rzp]); const lblP = X.label("", [rxp + 2.3, 1.2, 1.0], { cls: "big" });

    const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1), sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / Math.max(1, a.length - 1)); };
    const W = (r, c) => odm[r * 12 + c];
    function paint(col = 99) { for (let r = 0; r < 8; r++) for (let c = 0; c < 12; c++) wm.setColorAt(r * 12 + c, X.col(wcol(r, c, c <= col ? st : st - 1))); wm.instanceColor.needsUpdate = true; }
    function drawMon() {
      const c = mon.ctx, Wd = mon.W, H = mon.H, F = "Manrope, system-ui, sans-serif", gx = 70, gy = 110, cw = (Wd - gx - 30) / 12, ch = (H - gy - 30) / 8;
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, Wd, H); c.fillStyle = "#e2e8f0"; c.font = "800 32px " + F; c.textAlign = "left"; c.textBaseline = "middle";
      c.fillText(odm ? `OD ${WL} нм — ${elisa ? ag().n : drug(0).n}` : an && an.k === "read" ? "Уншиж байна…" : `Хавтангийн зураглал — шат ${st}/5`, 30, 40);
      c.font = "700 20px " + F; c.textAlign = "center";
      for (let k = 0; k < 12; k++) { c.fillStyle = "#94a3b8"; c.fillText(k + 1, gx + cw * (k + 0.5), gy - 18); } for (let r = 0; r < 8; r++) { c.fillStyle = "#94a3b8"; c.fillText("ABCDEFGH"[r], gx - 24, gy + ch * (r + 0.5)); }
      for (let r = 0; r < 8; r++) for (let k = 0; k < 12; k++) { const ro = role(r, k), x = gx + cw * (k + 0.5), y = gy + ch * (r + 0.5);
        c.fillStyle = odm ? wcol(r, k, 5) : ro ? wcol(r, k, Math.max(1, st)) : "#1e293b"; c.beginPath(); c.arc(x, y, Math.min(cw, ch) / 2 - 5, 0, 7); c.fill();
        c.fillStyle = "#0f172a"; c.font = "800 17px " + F; c.fillText(odm ? W(r, k).toFixed(2) : !ro ? "" : ro[0] === "std" ? "S" + (ro[1] + 1) : ro[0] === "smp" ? ro[1] + 1 : ro[0] === "pbs" ? "" : ro[0] === "blk" ? "Тэг" : ro[0] === "ctl" ? "Х" : "C" + (ro[1] + 1), x, y); }
      mon.refresh();
    }
    function render() {
      lblP.set(an ? (an.k === "read" ? `Уншиж байна ${Math.round(Math.min(1, Math.max(0, (an.t - 0.8) / 1.6)) * 100)} %` : `${ST[st - 1]}…`) : st < 5 ? `Шат ${st}/5` : odm ? "Уншсан ✓" : "Уншихад бэлэн");
      rd.scr.set(an && an.k === "read" ? [`${WL} нм`, "УНШИЖ БАЙНА"] : [`λ ${WL} нм`, odm ? "ДУУССАН" : "БЭЛЭН"]);
      if (dirty) { dirty = false; drawMon(); }
    }
    const trCol = () => elisa ? ["#f3efdc", "#f3efdc", "#efe9f5", "#cfe3ff", "#f8fafc"][Math.min(4, st)] : ["#f6c9d4", "#f6c9d4", "#f6c9d4", "#f4dc7a", "#f8fafc"][Math.min(4, st)];
    const nextLabel = () => X.act("next", { n: st < 5 ? `${st + 1}. ${ST[st]}` : "Шинэ хавтан" });
    function finish() { if (!an) return; if (an.k === "fill") { paint(); trM.color.copy(X.col(trCol())); inc.scr.set("37.0 °C"); } else { odm = new Float32Array(96); for (let i = 0; i < 96; i++) odm[i] = Math.max(0.03, od[i] + X.noise(0.006)); drw = 1; X.step(4); } an = null; pip.position.set(1.2, 1.2, 1.4); dirty = true; nextLabel(); }
    function analyse() {
      if (elisa) {
        const A = ag(), sp = []; for (let i = 0; i < 8; i++) sp.push([stdC(i), (W(i, 0) + W(i, 1)) / 2]);
        const lo = Math.min(...sp.map((p) => p[1])), hi = Math.max(...sp.map((p) => p[1]));
        const P = nmin((p) => sp.reduce((s, [x, y]) => s + (y - f4(x, p[0], p[1], 10 ** p[2], Math.max(0.2, p[3]))) ** 2, 0), [lo, hi * 1.1, Math.log10(A.top / 6), 1]), a = P[0], d = P[1], c = 10 ** P[2], b = Math.max(0.2, P[3]);
        const inv = (y) => y <= a ? 0 : y >= d ? Infinity : c * ((a - d) / (y - d) - 1) ** (1 / b), r2 = r2of(sp, (x) => f4(x, a, d, c, b));
        X.chartCfg({ series: [{ n: "4PL загвар", c: "#0f172a" }].concat(Array.from({ length: 7 }, (_, i) => ({ n: i ? "" : "Стандарт", c: "#2563eb" })), Array.from({ length: 16 }, (_, i) => ({ n: i ? "" : "Дээж", c: "#e11d48" }))), lines: [{ x: Math.log10(A.cut), n: "босго", c: "#f59e0b" }] });
        const cv = []; for (let l = Math.log10(A.top / 160); l <= Math.log10(A.top * 1.3); l += 0.05) cv.push([+l.toFixed(3), +f4(10 ** l, a, d, c, b).toFixed(4)]); X.plotSet(0, cv);
        X.clearRows(); sp.forEach(([x, y], i) => { if (i < 7) X.plotSet(1 + i, [[+Math.log10(x).toFixed(3), +y.toFixed(3)]]); X.row([`S${i + 1}`, x, +y.toFixed(3), "стандарт"]); });
        let pos = 0; for (let i = 0; i < 16; i++) { const y = (W(i % 8, i < 8 ? 2 : 4) + W(i % 8, i < 8 ? 3 : 5)) / 2, x = inv(y), p = x >= A.cut; if (p) pos++;
          X.plotSet(8 + i, x > 0 && isFinite(x) ? [[+Math.log10(Math.max(x, A.top / 160)).toFixed(3), +y.toFixed(3)]] : []); X.row([`Дээж ${i + 1}`, isFinite(x) ? +x.toFixed(2) : "> муж", +y.toFixed(3), p ? "ЭЕРЭГ" : "сөрөг"]); }
        fitR = `4PL тааруулалт: OD = d + (a − d)/(1 + (C/c)<sup>b</sup>), a = ${a.toFixed(3)}, d = ${d.toFixed(2)}, <b>EC₅₀ = c = ${c.toFixed(1)} ${A.u}</b>, b = ${b.toFixed(2)}, R² = ${r2.toFixed(4)}. Босго (${A.cn}): 16 дээжээс <b>${pos} эерэг</b>, ${16 - pos} сөрөг. Давхар нүхний дундаж OD-оор тооцов.`;
      } else {
        const R6 = [1, 2, 3, 4, 5, 6], blk = mean(R6.map((r) => W(r, 1))), sets = ic ? [[1, 2, 3], [4, 5, 6]] : [R6], out = [];
        sets.forEach((rows, s) => { const ctl = mean(rows.map((r) => W(r, 2))) - blk, pts = []; for (let i = 0; i < 8; i++) { const v = rows.map((r) => (W(r, 3 + i) - blk) / ctl * 100); pts.push([dC(s, i), mean(v), sd(v)]); }
          const P = nmin((p) => pts.reduce((q, [x, y]) => q + (y - (p[1] + (p[0] - p[1]) / (1 + (x / 10 ** p[2]) ** Math.max(0.2, p[3])))) ** 2, 0), [100, 5, Math.log10(drug(s).top / 30), 1]), nH = Math.max(0.2, P[3]);
          const f = (x) => P[1] + (P[0] - P[1]) / (1 + (x / 10 ** P[2]) ** nH); let i50 = null; for (let i = 1; i < 8; i++) if (pts[i - 1][1] >= 50 && pts[i][1] < 50) i50 = 10 ** (Math.log10(pts[i - 1][0]) + (pts[i - 1][1] - 50) / (pts[i - 1][1] - pts[i][1]) * Math.log10(pts[i][0] / pts[i - 1][0]));
          const abs = P[0] > 50 && P[1] < 50 ? 10 ** P[2] * ((P[0] - P[1]) / (50 - P[1]) - 1) ** (1 / nH) : null;
          out.push({ d: drug(s), pts, nH, f, i50, abs, ctl, r2: r2of(pts.map((p) => [p[0], p[1]]), f) }); });
        X.clearRows();
        if (!ic) { const o = out[0]; X.bars([["Хяналт", 100, "#16a34a"]].concat(o.pts.map(([x, y]) => [String(+x.toPrecision(2)), +y.toFixed(1), y >= 50 ? "#7c3aed" : "#e11d48"]))); o.pts.forEach(([x, y, s]) => X.row([+x.toPrecision(3), +(y / 100 * o.ctl + blk).toFixed(3), +y.toFixed(1), +s.toFixed(1)]));
          fitR = `${o.d.n}, ${X.p.hr} ц: амьдрах чадвар % = (OD − OD<sub>тэг</sub>)/(OD<sub>хяналт</sub> − OD<sub>тэг</sub>)·100; OD<sub>тэг</sub> = ${blk.toFixed(3)}, OD<sub>хяналт</sub> = ${(o.ctl + blk).toFixed(3)}. Хамгийн их тунд ${o.pts[7][1].toFixed(0)} % эс амьд. ${o.i50 ? `50 %-ийн шугамыг огтлох цэг: <b>IC₅₀ ≈ ${X.fmt(o.i50)} мкМ</b> (логарифм интерполяц; загварын утга ${X.fmt(o.d.ic * hf()[0])} мкМ).` : "Сонгосон тунгийн мужид амьдрах чадвар 50 %-ийг огтлоогүй."} Үйлчлэх хугацаа уртсах тусам IC₅₀ буурна.`;
        } else {
          X.chartCfg({ series: [{ n: out[0].d.n, c: "#2563eb" }, { n: out[1].d.n, c: "#e11d48" }].concat(Array.from({ length: 8 }, () => ({ n: "", c: "#2563eb" })), Array.from({ length: 8 }, () => ({ n: "", c: "#e11d48" }))), lines: [{ y: 50, n: "50 %", c: "#f59e0b" }] });
          out.forEach((o, s) => { const cv = []; for (let l = Math.log10(o.pts[0][0]) - 0.3; l <= Math.log10(o.pts[7][0]) + 0.3; l += 0.06) cv.push([+l.toFixed(3), +o.f(10 ** l).toFixed(2)]); X.plotSet(s, cv); o.pts.forEach(([x, y], i) => X.plotSet(2 + s * 8 + i, [[+Math.log10(x).toFixed(3), +y.toFixed(1)]])); });
          for (let i = 0; i < 8; i++) X.row([i + 1, +out[0].pts[i][0].toPrecision(3), +out[0].pts[i][1].toFixed(1), +out[1].pts[i][0].toPrecision(3), +out[1].pts[i][1].toFixed(1)]);
          const t = (o) => `${o.d.n}: <b>IC₅₀ = ${o.abs ? X.fmt(o.abs) : "—"} мкМ</b> (pIC₅₀ = ${o.abs ? (6 - Math.log10(o.abs)).toFixed(2) : "—"}), Хиллийн коэф. n<sub>H</sub> = ${o.nH.toFixed(2)}, R² = ${o.r2.toFixed(3)}`;
          fitR = `Хиллийн 4 параметрт загвар (${X.p.hr} ц). ${t(out[0])}; ${t(out[1])}. ${out[0].abs && out[1].abs ? `${out[0].abs < out[1].abs ? out[0].d.n : out[1].d.n} нь ${(Math.max(out[0].abs, out[1].abs) / Math.min(out[0].abs, out[1].abs)).toFixed(0)} дахин идэвхтэй (IC₅₀ бага байх тусам идэвх өндөр).` : ""}`;
        }
      }
      X.result(fitR); X.step(5);
    }
    const FAST = { k: "fast", n: "Шатуудыг хурдан гүйцэтгэх", bool: true, v: false };
    const params = elisa ? [{ k: "ag", n: "Тодорхойлох бодис", opts: Object.entries(AG).map(([k, v]) => [k, `${v.n}, ${v.u}`]), v: "il6" }, FAST]
      : [{ k: "drug", n: "Эмийн бодис", opts: Object.entries(DR).map(([k, v]) => [k, `${v.n} (≤ ${v.top} мкМ)`]), v: "dox" }, { k: "hr", n: "Үйлчлэх хугацаа", opts: [["24", "24 цаг"], ["48", "48 цаг"], ["72", "72 цаг"]], v: "48" }, FAST];
    const inst = {
      title: elisa ? "ELISA — фермент холбоот иммуносорбентын шинжилгээ" : ic ? "Тун–хариу урвалын муруй ба IC₅₀" : "MTT сорил — эсийн амьдрах чадвар",
      goal: elisa ? "Сэндвич ELISA-гийн шатуудыг гүйцэтгэж, 450 нм-т оптик нягтыг уншин 4 параметрт логистик (4PL) стандарт муруй байгуулж, дээжийн концентрацыг тооцон босго утгаар эерэг/сөрөгийг ялгах."
        : ic ? "Хоёр нэгдлийн цуврал шингэрүүлэлтийг эсэд үйлчлүүлж, амьдрах чадварын тун–хариу урвалын муруйд Хиллийн тэгшитгэл тааруулан IC₅₀-ийг харьцуулах." : "Хавдрын эсэд эмийн бодисыг өөр өөр тунгаар үйлчлүүлж, MTT-ийн формазаны шингээлтээр (570 нм) амьдрах чадварын хувийг тодорхойлох.",
      kit: ["96 нүхт хавтан", "Микрохавтан уншигч", "8 сувагт пипетк, хошуу", elisa ? "Барих эсрэгбиеэр бүрсэн хавтан, стандартын цуврал (2 дахин шингэрүүлэлт)" : "Эсийн өсгөвөр (HeLa), тэжээлт орчин DMEM + 10 % FBS", elisa ? "HRP коньюгат, TMB субстрат, 1 М H₂SO₄, угаах буфер PBS-T" : "MTT 5 мг/мл, DMSO, эмийн бодисын цуврал шингэрүүлэлт (3 дахин)", elisa ? "Инкубатор 37 °C" : "CO₂ инкубатор 37 °C, ламинар бокс"],
      theory: elisa ? "<p><b>Сэндвич ELISA.</b> Хавтанд бэхэлсэн эсрэгбие антигенийг барьж, HRP ферменттэй хоёрдогч эсрэгбие «сэндвич» үүсгэнэ. HRP нь TMB-г <b>хөх</b> бүтээгдэхүүн болгож, H₂SO₄ нэмэхэд <b>шар</b> (λ<sub>max</sub> = 450 нм) болно. Шатын хооронд угаах нь холбогдоогүй урвалжийг зайлуулна.</p><p>Стандарт муруй сигмоид тул <b>4PL</b>: OD = d + (a − d)/(1 + (C/c)<sup>b</sup>); a — тэг тунгийн, d — ханасан дохио, c = EC₅₀, b — налуу. Дээж: C = c·((a − d)/(OD − d) − 1)<sup>1/b</sup>. Босгоос (cutoff) дээш бол эерэг.</p>"
        : "<p><b>MTT сорил.</b> Амьд эсийн митохондрийн дегидрогеназ шар MTT-г усанд уусдаггүй <b>нил ягаан формазан</b> болгон ангижруулна; DMSO-д уусгаж 570 нм-т хэмжинэ. OD ∝ амьд эсийн тоо.</p><p>Амьдрах чадвар % = (OD − OD<sub>тэг</sub>)/(OD<sub>хяналт</sub> − OD<sub>тэг</sub>)·100. <b>Хиллийн тэгшитгэл:</b> E = E<sub>min</sub> + (E<sub>max</sub> − E<sub>min</sub>)/(1 + (C/IC₅₀)<sup>n<sub>H</sub></sup>). IC₅₀ — хариу урвалыг 50 % дарангуйлах концентрац; pIC₅₀ = −lg IC₅₀ (М). Захын нүхнүүдийг PBS-ээр дүүргэж ууршилтын нөлөөг (edge effect) багасгана.</p>",
      safety: elisa ? "Сийвэн, биологийн дээжийг халдвартай гэж үзэж бээлий, халаадтай ажиллана. Зогсоох уусмал (H₂SO₄) идэмхий. TMB-г гэрлээс хамгаална." : "Хавдрын эсрэг эмүүд эс хордуулагч, мутаген — зөвхөн ламинар боксод, давхар бээлийтэй ажиллана. MTT хортой, DMSO арьсаар бодис нэвтрүүлдэг.",
      steps: ST.slice(0, 4).map((s, i) => `${s}${i === 0 ? " — «Дараагийн шат» товч" : ""}`).concat([`${ST[4]}, дараа нь «Унших» (${WL} нм)`, "«Бүртгэх» — хүснэгт, муруй, тооцоо"]),
      params,
      actions: [{ k: "next", n: `1. ${ST[0]}`, icon: "drop", pri: true }, { k: "read", n: `Унших (${WL} нм)`, icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: elisa ? { x: `lg C (${AG.il6.u})`, y: "OD₄₅₀", type: "line" } : ic ? { x: "lg C (мкМ)", y: "Амьдрах чадвар, %", type: "line", yr: [0, 120] } : { x: "C, мкМ", y: "Амьдрах чадвар, %", type: "line", yr: [0, 120], lines: [{ y: 50, n: "50 %", c: "#f59e0b" }] },
      cols: elisa ? ["Нүх", "C", "OD₄₅₀", "Дүгнэлт"] : ic ? ["#", "C₁, мкМ", "Амьд₁, %", "C₂, мкМ", "Амьд₂, %"] : ["C, мкМ", "OD₅₇₀", "Амьдрах чадвар, %", "SD, %"],
      view: { pos: [1.2, 5.6, 10.4], target: [0.2, 0.9, 0.2] },
      reset() { st = 0; an = null; odm = null; fitR = null; drw = 1; build(); paint(); trM.color.copy(X.col(trCol())); X.plotClear(); X.result(null); nextLabel(); if (elisa) X.chartCfg({ x: `lg C (${ag().u})` }); dirty = true; render(); },
      onParam(k) { if (k === "fast") return; build(); odm = null; fitR = null; X.result(null); X.plotClear(); X.clearRows(); if (elisa) X.chartCfg({ x: `lg C (${ag().u})`, lines: [] }); if (!an) paint(); dirty = true; if (st > 1) X.note("Нөхцөл өөрчлөгдлөө — хавтанг шинэ нөхцөлөөр тооцов"); },
      onAction(k) {
        if (an) finish();
        if (k === "next") {
          if (st >= 5) { seed = 1 + (Math.random() * 1e9 | 0); X.clearRows(); inst.reset(); return X.note("Шинэ хавтан бэлэн"); }
          st++; odm = null; X.step(Math.min(3, st - 1)); an = { k: "fill", t: 0, c: -1, inc: st === (elisa ? 2 : 3) }; dirty = true; }
        else if (k === "read") { if (st < 5) return X.note(`Эхлээд бүх шатыг гүйцээнэ үү (одоо ${st}/5)`, true); an = { k: "read", t: 0 }; odm = null; dirty = true; }
        else if (k === "rec") { if (!odm) return X.note("Эхлээд хавтанг уншуулна уу", true); analyse(); }
      },
      tick(dt) {
        if (an) { an.t += dt * (X.p.fast ? 3 : 1);
          if (an.k === "fill") { const p = Math.min(1, an.t / (an.inc ? 1.6 : 2.6));
            if (an.inc) inc.scr.set(`${Math.round(p * (elisa ? 60 : (+X.p.hr || 48) * 60))} мин`);
            else { const c = Math.min(11, Math.floor(p * 12)), f = p * 12 - c; pip.position.set(rxp + wx(c), 0.95 + 0.42 * Math.abs(Math.cos(f * Math.PI)), rzp + 1.9); if (c !== an.c) { an.c = c; paint(c); } }
            if (p >= 1) finish(); }
          else { drw = an.t < 0.8 ? 1 - ease(an.t / 0.8) : an.t < 2.4 ? 0 : ease(Math.min(1, (an.t - 2.4) / 0.8)); if (an.t >= 3.2) finish(); } }
        dr.position.z = rzp + 0.15 + drw * 1.75;
        acc += dt; if (acc > 0.1) { acc = 0; render(); }
      },
      read: () => { let mx = 0; if (odm) for (let i = 0; i < 96; i++) if (odm[i] > mx) mx = odm[i]; return [["Шат", `${st}/5`], ["λ", WL, "нм"], ["OD max", odm ? mx.toFixed(3) : "—"], [elisa ? "Тэг OD" : "Хяналт OD", !odm ? "—" : (elisa ? (W(7, 0) + W(7, 1)) / 2 : W(3, 2)).toFixed(3)], ["Төлөв", an ? (an.k === "read" ? "уншиж байна" : ST[st - 1]) : odm ? "уншсан" : st < 5 ? "бэлтгэл" : "бэлэн"]]; },
      busy: () => !!an,
      snap: () => ({ seed, st, rd: odm ? 1 : 0, an: fitR ? 1 : 0 }),
      load(s) { if (!s) return; seed = sInt(s.seed, 1, 4294967295, 0) || seed; st = sInt(s.st, 0, 5); an = null; /* st — ST[]-ийн индекс */ build(); paint(); trM.color.copy(X.col(trCol())); odm = s.rd ? Float32Array.from(od) : null; nextLabel(); dirty = true; if (odm && s.an) analyse(); },
    };
    return inst;
  }

  L.sim("spec", (X, mode, sub) => mode === "aas" ? aas(X, sub) : mode === "plate" ? plate(X, sub) : uv(X, sub));
}

/* ======================= heat — дулаан: фазын шилжилт, калориметр, DSC/TGA, гал авалцах цэг, дулаан дамжуулалт,
   галд тэсвэрлэлт, хөргөлт/байшин, бомбон калориметр, пастержуулалт ======================= */
{
  const IFN = ["#000004", "#1b0c41", "#4a0c6b", "#781c6d", "#a52c60", "#cf4446", "#ed6925", "#fb9b06", "#f7d13d", "#fcffa4"];
  const fcol = (t) => { t = Math.max(0, Math.min(1, t)) * (IFN.length - 1); const i = Math.min(IFN.length - 2, Math.floor(t)); return mix(IFN[i], IFN[i + 1], t - i); }; // дулааны камерын хуурмаг өнгө
  const ease = (p) => p * p * (3 - 2 * p);
  const pct = (a, b) => `${a >= b ? "+" : ""}${((a - b) / b * 100).toFixed(1)}%`;
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const SBC = 5.67e-8;
  const gN = (x, mu, s) => Math.exp(-0.5 * ((x - mu) / s) ** 2) / (s * 2.5066); // нормчилсон Гаусс (∫ = 1)
  const fA = (v) => { const a = Math.abs(v); return a >= 10 || a === 0 ? v.toFixed(0) : a >= 1 ? v.toFixed(1) : v.toFixed(2); };
  // мониторын канвас дээрх жижиг график: o = {x0,y0,w,h, xr,yr, xl,yl, title, ser:[{pts,c,w}], lines:[{x|y,c}], note}
  function mini(c, o) {
    const x0 = o.x0 || 0, y0 = o.y0 || 0, w = o.w, h = o.h, Lx = x0 + 78, Rx = x0 + w - 22, Ty = y0 + (o.title ? 56 : 20), By = y0 + h - 58;
    c.fillStyle = o.bg || "#0b1324"; c.fillRect(x0, y0, w, h);
    c.textBaseline = "middle";
    if (o.title) { c.fillStyle = "#e2e8f0"; c.font = "700 30px Manrope, system-ui, sans-serif"; c.textAlign = "left"; c.fillText(o.title, x0 + 18, y0 + 28); }
    const [xa, xb] = o.xr, [ya, yb] = o.yr, PX = (v) => Lx + (v - xa) / (xb - xa) * (Rx - Lx), PY = (v) => By - (v - ya) / (yb - ya) * (By - Ty);
    c.lineWidth = 1; c.font = "600 21px Manrope, system-ui, sans-serif";
    for (let i = 0; i <= 4; i++) {
      const yv = ya + (yb - ya) * i / 4, xv = xa + (xb - xa) * i / 4;
      c.strokeStyle = "rgba(148,163,184,.22)"; c.beginPath(); c.moveTo(Lx, PY(yv)); c.lineTo(Rx, PY(yv)); c.moveTo(PX(xv), Ty); c.lineTo(PX(xv), By); c.stroke();
      c.fillStyle = "#94a3b8"; c.textAlign = "right"; c.fillText(fA(yv), Lx - 8, PY(yv)); c.textAlign = "center"; c.fillText(fA(xv), PX(xv), By + 20);
    }
    c.fillStyle = "#cbd5e1"; c.textAlign = "center"; c.fillText(o.xl || "", (Lx + Rx) / 2, By + 46);
    c.save(); c.translate(x0 + 18, (Ty + By) / 2); c.rotate(-Math.PI / 2); c.fillText(o.yl || "", 0, 0); c.restore();
    c.save(); c.beginPath(); c.rect(Lx, Ty, Rx - Lx, By - Ty); c.clip();
    for (const l of o.lines || []) { c.strokeStyle = l.c || "#f59e0b"; c.lineWidth = 2; c.setLineDash([10, 8]); c.beginPath(); if (l.y != null) { c.moveTo(Lx, PY(l.y)); c.lineTo(Rx, PY(l.y)); } else { c.moveTo(PX(l.x), Ty); c.lineTo(PX(l.x), By); } c.stroke(); c.setLineDash([]); }
    for (const s of o.ser || []) { if (s.pts.length < 2) continue; c.strokeStyle = s.c || "#38bdf8"; c.lineWidth = s.w || 4; c.lineJoin = "round"; c.beginPath(); s.pts.forEach(([x, y], i) => (i ? c.lineTo(PX(x), PY(y)) : c.moveTo(PX(x), PY(y)))); c.stroke(); }
    c.restore();
    if (o.note) { c.fillStyle = "#fde68a"; c.font = "700 24px Manrope, system-ui, sans-serif"; c.textAlign = "left"; c.fillText(o.note, Lx + 10, Ty + 22); }
  }
  // шилэн термометр: {g, set(0..1)}
  function therm(X, H = 2.2) {
    const g = new X.T.Group();
    const tube = X.cyl(0.04, 0.04, H, X.glass(), { seg: 14 }); tube.renderOrder = 2; g.add(tube);
    const bulb = X.sphere(0.058, "#dc2626", { seg: 12 }); bulb.position.y = 0.05; g.add(bulb);
    const col = X.cyl(0.017, 0.017, 1, "#dc2626", { seg: 8 }); col.position.y = 0.08; g.add(col);
    return { g, set(f) { col.scale.y = Math.max(0.01, Math.min(1, f)) * (H - 0.16); } };
  }
  // тулгуур саваа (x,z) + h өндөрт +z тийш len урт гар
  function post(X, x, z, h, len) {
    X.add(X.rbox(1.3, 0.14, 1.0, 0.05, "#2b3340", { r: 0.4 }), x, 0, z - 0.2);
    X.add(X.cyl(0.055, 0.055, h + 0.25, "#c7ccd4", { m: 0.85, r: 0.25 }), x, 0.1, z);
    X.add(X.box(0.2, 0.2, 0.2, "#374151", { m: 0.5 }), x, h - 0.1, z);
    const a = X.add(X.cyl(0.03, 0.03, len, "#c7ccd4", { m: 0.85, r: 0.25 }), x, h, z); a.rotation.x = Math.PI / 2;
  }
  // объектыг нумаар зөөх
  function mover(X, o) {
    let a = null;
    return { get busy() { return !!a; },
      go(to, dur, arc, cb) { a = { f: o.position.clone(), t: new X.T.Vector3(...to), k: 0, dur: dur || 1, arc: arc ?? 0.8, cb }; },
      set(p) { a = null; o.position.set(...p); },
      tick(dt) { if (!a) return; a.k = Math.min(1, a.k + dt / a.dur); o.position.lerpVectors(a.f, a.t, ease(a.k)); o.position.y += Math.sin(Math.PI * a.k) * a.arc; if (a.k >= 1) { const cb = a.cb; a = null; cb?.(); } } };
  }
  const own = (X, hex, o = {}) => { const m = new X.T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0 }); if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; } if (o.side) m.side = X.T.DoubleSide; return m; };
  const glowMat = (X, hex) => new X.T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: 0.85, blending: X.T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const bb = (T) => T < 450 ? ["#2a0a05", 0] : T < 650 ? [mix("#5a0e04", "#c2200c", (T - 450) / 200), (T - 450) / 200] : T < 900 ? [mix("#c2200c", "#ff7a1a", (T - 650) / 250), 1] : [mix("#ff7a1a", "#ffe6a8", Math.min(1, (T - 900) / 300)), 1]; // хар биеийн туяаралтын өнгө

  /* ---------------- phase — мөс → ус → уур ---------------- */
  function phase(X) {
    const CI = 2100, CW = 4186, LF = 334e3, CB = 200, KL = 0.4, SP = 30, TR = 22;
    const bx = -1.3, bz = 0.5;
    const hp = X.hotplate(); X.add(hp.g, bx, 0, bz); X.tag(hp.g, "Халаагч — дарж асаах/унтраах", () => toggle());
    const by = hp.topY;
    const bk = X.vessel("beaker", { r: 0.52, h: 1.3, color: "#cfe8ff", op: 0.4, level: 0, marks: 12, every: 4 }); X.add(bk.g, bx, by, bz); X.tag(bk.g, "Цэцгийн шил 800 мл");
    const iceM = X.mat("#eaf7ff", { op: 0.8, r: 0.06 });
    const cubes = Array.from({ length: 8 }, (_, i) => { const m = X.rbox(0.21, 0.21, 0.21, 0.05, iceM); m.rotation.y = i * 0.7; bk.g.add(m); return { m, a: i * 1.26, r: i < 5 ? 0.24 : 0.1, k: i < 5 ? 0 : 1 }; });
    X.tag(cubes[0].m, "Мөсөн шоо");
    const boil = X.bubbles({ parent: bk.g, r: 0.34, y0: 0.06, y1: () => bk.y, size: 0.028, n: 44, speed: 1.4 });
    const steam = X.bubbles({ parent: bk.g, r: 0.26, y0: 1.32, y1: 3.0, size: 0.085, n: 22, speed: 0.5, color: "#f8fafc" });
    post(X, bx + 0.24, bz - 1.75, 3.6, 1.75);
    const th = therm(X, 3.6 - by - 0.12); X.add(th.g, bx + 0.24, by + 0.1, bz); X.tag(th.g, "Шилэн термометр (−30…110 °C)");
    const tray = X.add(X.rbox(1.1, 0.22, 0.8, 0.05, "#e2e8f0", { r: 0.5 }), 0.9, 0, 1.9); X.tag(tray, "Мөсний сав (−10 °C хөлдөөгчөөс)");
    for (let i = 0; i < 3; i++) X.add(X.rbox(0.2, 0.2, 0.2, 0.05, iceM), 0.6 + i * 0.3, 0.2, 1.9);
    const wm = X.device({ w: 2.3, h: 1.35, d: 1.5, label: "Ваттметр", screen: { w: 1.8, h: 0.66, y: 0.92 }, knobs: [[-0.75, 0.4], [0.75, 0.4]] });
    X.add(wm.g, 2.5, 0, -0.3, -0.3); X.tag(wm.g, "Ваттметр, цаг хэмжигч");
    X.wire([bx + 1.2, 0.3, bz - 0.4], [1.6, 0.35, -0.1], "#1f2937", { sag: 0.15 });
    const lblT = X.label("", [bx + 0.95, 2.6, bz], { cls: "big" }); X.label("Цэцгийн шил", [bx - 0.4, by + 1.55, bz + 0.5]);

    let mi, mw, mv, T, t, on, st, Ein, mk, last, done, m0, scr = 0;
    const Tb = () => 1730.63 / (8.07131 - Math.log10(+X.p.pres * 7.50062)) - 233.426; // Антуаны тэгшитгэл, P ммМУБ
    const LV = () => (2257 + 2.4 * (100 - Tb())) * 1000;
    function init() { m0 = X.p.m / 1000; mi = m0; mw = 0; mv = 0; T = X.p.T0; t = 0; on = false; st = false; Ein = 0; mk = {}; last = -1e9; done = false; }
    function addE(E, tb, lv) {
      let C;
      if (mi > 1e-6) {
        if (T < 0 || (E < 0 && T <= 0)) { C = mi * CI + mw * CW + CB; const T1 = T + E / C; if (T1 <= 0) { T = T1; return; } E = T1 * C; T = 0; }
        const dm = Math.min(mi, E / LF); mi -= dm; mw += dm; E -= dm * LF; if (E <= 0) return;
      }
      C = mw * CW + CB;
      if (T < tb || E < 0) { const T1 = T + E / C; if (T1 <= tb) { T = T1; return; } E = (T1 - tb) * C; T = tb; }
      const dm = Math.min(mw, E / lv); mw -= dm; mv += dm;
    }
    function step(h) {
      const tb = Tb(), P = on ? X.p.P : 0;
      Ein += P * h; t += h;
      addE((P - KL * (T - TR)) * h, tb, LV());
      if (mk.tm0 == null && mi > 1e-6 && T >= -1e-9) { mk.tm0 = t; mk.E0 = Ein; X.step(2); }
      if (mk.tm0 != null && mk.tm1 == null && mi <= 1e-6) { mk.tm1 = t; mk.E1 = Ein; X.step(3); }
      if (mk.tb0 == null && mi <= 1e-6 && T >= tb - 1e-6 && on) { mk.tb0 = t; mk.Eb0 = Ein; mk.mvb0 = mv; X.step(4); }
      if (!done && mk.tb0 != null && mv - mk.mvb0 >= 0.03) { done = true; finish(); }
      if (on && mi <= 1e-6 && mw < 0.12 * m0) { toggle(); X.note("Ус бараг ууршлаа — халаагчийг автоматаар унтраав", true); }
    }
    function finish() {
      const tb = Tb(), dm = mv - mk.mvb0, Lv = (Ein - mk.Eb0) / dm, lr = LV() / 1000;
      let s = "";
      if (mk.tm1 != null) { const Lf = (mk.E1 - mk.E0) / m0; s += `Хайлах тавцан ${((mk.tm1 - mk.tm0) / 60).toFixed(1)} мин: L<sub>f</sub> = P·Δt/m = <b>${(Lf / 1000).toFixed(0)} кЖ/кг</b> (лавлах 334, зөрүү ${pct(Lf / 1000, 334)}). `; }
      s += `Ус <b>${tb.toFixed(1)} °C</b>-д буцалсан (${X.p.pres} кПа). ${(dm * 1000).toFixed(0)} г ууршихад ${((t - mk.tb0) / 60).toFixed(1)} мин → L<sub>v</sub> = P·Δt/Δm = <b>${(Lv / 1000).toFixed(0)} кЖ/кг</b> (лавлах ≈${lr.toFixed(0)}, зөрүү ${pct(Lv / 1000, lr)}). Зөрүү нь орчинтой солилцсон дулааны нөлөө.`;
      X.result(s); X.step(5); X.sync();
    }
    const state = () => mi > 1e-6 ? (T < -0.01 ? "мөс" : "мөс + ус (хайлж байна)") : T >= Tb() - 0.01 ? "буцалж байна" : "ус";
    function toggle() { on = !on; st = true; X.act("heat", { on, n: on ? "Унтраах" : "Халаах" }); if (on) X.step(1); X.sync(); }
    function vis() {
      const lv = Math.min(0.98, (mw + (mw > 0.015 ? mi : 0)) / 0.85); bk.setLevel(lv);
      const s = Math.cbrt(Math.max(0, mi / m0)) * Math.cbrt(m0 / 0.2), ly = bk.y;
      cubes.forEach((c, i) => { const v = mi > 1e-6 && s > 0.08; c.m.visible = v; if (!v) return; c.m.scale.setScalar(s);
        const yb = 0.05 + c.k * 0.21 * s, y = lv > 0.02 ? Math.max(yb, ly - 0.15 * s + c.k * 0.05) : yb; c.m.position.set(Math.cos(c.a) * c.r, y, Math.sin(c.a) * c.r); });
      const tb = Tb();
      boil.set(on && mi <= 1e-6 ? (T >= tb - 0.05 ? 0.9 : T > 85 ? (T - 85) / (tb - 85) * 0.25 : 0) : 0);
      steam.set(T > 70 ? Math.min(1, (T - 70) / (tb - 70)) * (on ? 1 : 0.35) : 0);
      hp.set(on ? X.p.P / 1000 : 0); th.set((T + 30) / 140); lblT.set(`T = ${T.toFixed(1)} °C`);
    }
    return {
      title: "Мөс → ус → уур: халаалтын муруй ба далд дулаан",
      goal: "Мөсийг тогтмол чадлаар халааж температур–хугацааны муруй байгуулах, хайлах ба буцлах тавцангаас хайлах (L<sub>f</sub>), ууршихын (L<sub>v</sub>) хувийн далд дулааныг тодорхойлох, даралт буцлах цэгт хэрхэн нөлөөлдгийг харах.",
      kit: ["Халаагч (200–1000 Вт, ваттметртэй)", "Цэцгийн шил 800 мл", "Мөс (−10 °C хөлдөөгчөөс)", "Шилэн термометр −30…110 °C, штатив", "Цаг хэмжигч", "Жин (ууршсан масс)"],
      theory: "<p>Фаз өөрчлөгдөхгүй үед: <b>Q = m·c·ΔT</b> (c<sub>мөс</sub> = 2100, c<sub>ус</sub> = 4186 Ж/кг·К). Фазын шилжилтийн үед температур тогтмол байж, дулаан бүхэлдээ бүтэц өөрчлөхөд зарцуулагдана: <b>Q = m·L</b>.</p><p>Тогтмол чадалд Q = P·Δt тул тавцангийн уртаас: <b>L<sub>f</sub> = P·Δt/m</b> (лавлах 334 кЖ/кг), <b>L<sub>v</sub> = P·Δt/Δm</b> (≈2257 кЖ/кг).</p><p>Буцлах цэг нь ханасан уурын даралт агаарын даралттай тэнцэх температур. Антуаны тэгшитгэл: lg P = 8.071 − 1730.6/(233.4 + T) (P ммМУБ) → Улаанбаатарт (≈86 кПа) ус ≈95.5 °C-д буцална.</p>",
      safety: "Халуун халаагч, буцалж буй ус, уураар түлэгдэх аюултай — бээлий өмсөж, цэцгийн шилийг хавчаараар барина. Хуурай шилийг халаахгүй.",
      steps: ["Цэцгийн шилэнд хөлдүү мөс хийж, термометрийг байрлуулна (бэлэн)", "Халаагчийг асааж, цаг хэмжигчийг эхлүүлнэ", "Мөс хайлах үед температур 0 °C-д тогтвортой байгааг ажиглана", "Бүх мөс хайлсны дараа усны температурын өсөлтийг бүртгэнэ", "Буцлах тавцангийн температур, ууршсан массыг тэмдэглэнэ", "Тавцангийн хугацаанаас L<sub>f</sub>, L<sub>v</sub>-г тооцоолж лавлахтай харьцуулна"],
      params: [{ k: "P", n: "Халаагчийн чадал", u: "Вт", min: 200, max: 1000, step: 50, v: 500 }, { k: "m", n: "Мөсний масс", u: "г", min: 100, max: 400, step: 10, v: 200 },
        { k: "T0", n: "Мөсний анхны температур", u: "°C", min: -20, max: -5, step: 1, v: -10 }, { k: "pres", n: "Агаарын даралт", opts: [["101.3", "101.3 кПа — далайн түвшин"], ["86", "86 кПа — Улаанбаатар (1350 м)"], ["70", "70 кПа — 3000 м өндөрлөг"]], v: "86" }],
      actions: [{ k: "heat", n: "Халаах", icon: "fire", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: "t, мин", y: "T, °C", yr: [-25, 110], type: "line" },
      cols: ["t, мин", "T, °C", "Төлөв", "Q, кЖ", "Ууршсан, г"],
      view: { pos: [3.4, 5.6, 11.5], target: [-0.2, 1.6, 0] },
      reset() { init(); X.plotClear(); X.plot(0, 0, T); X.result(null); X.step(0); this.onParam("pres"); vis(); },
      onParam(k) {
        if (k === "pres") { const tb = Tb(); X.chartCfg({ lines: [{ y: 0, n: "0 °C — хайлах", c: "#0ea5e9" }, { y: tb, n: `T_b = ${tb.toFixed(1)} °C`, c: "#ef4444" }] }); if (T > tb) T = tb; }
        if ((k === "m" || k === "T0") && !st) { init(); X.plotClear(); X.plot(0, 0, T); }
      },
      onAction(k) {
        if (k === "heat") toggle();
        else if (k === "rec") { X.row([+(t / 60).toFixed(2), +T.toFixed(2), state(), +(Ein / 1000).toFixed(1), +(mv * 1000).toFixed(1)]); }
      },
      tick(dt) {
        if (st) { const h = dt * SP, n = Math.ceil(h / 0.5); for (let i = 0; i < n; i++) step(h / n); }
        if (t - last >= 5) { last = t; X.plot(0, +(t / 60).toFixed(2), +T.toFixed(2)); }
        vis();
        if ((scr += dt) > 0.12) { scr = 0; wm.scr.set([`${on ? X.p.P : 0} Вт`, `Q ${(Ein / 1000).toFixed(1)} кЖ`, `t ${mmss(t)}`]); }
      },
      read: () => [["Температур", T.toFixed(1), "°C"], ["Төлөв", state()], ["Хугацаа", mmss(t), "мин:с"], ["Мөс / ус / уур", `${(mi * 1000).toFixed(0)} / ${(mw * 1000).toFixed(0)} / ${(mv * 1000).toFixed(0)}`, "г"], ["Q = P·t", (Ein / 1000).toFixed(1), "кЖ"]],
      busy: () => on,
      snap: () => ({ mi, mw, mv, T, t, on, st, Ein, mk, done }),
      // бүгд тоо/логик (tick-д .toFixed, finish() → X.result); mk — зөвхөн мэдэгдэх түлхүүрүүд
      load(s) { if (!s) return; mi = sNum(s.mi, 0, 1, mi); mw = sNum(s.mw, 0, 1, mw); mv = sNum(s.mv, 0, 1, mv); T = sNum(s.T, -50, 150, T); t = sNum(s.t, 0, 1e7, t); on = !!s.on; st = !!s.st; Ein = sNum(s.Ein, -1e10, 1e10, Ein); done = !!s.done;
        mk = {}; if (isObj(s.mk)) for (const k of ["tm0", "E0", "tm1", "E1", "tb0", "Eb0", "mvb0"]) if (s.mk[k] != null) mk[k] = sNum(s.mk[k], -1e10, 1e10);
        last = t; X.act("heat", { on, n: on ? "Унтраах" : "Халаах" }); },
    };
  }

  /* ---------------- cp — холих аргаар хувийн дулаан багтаамж ---------------- */
  function cp(X) {
    const MET = { al: ["Хөнгөн цагаан (Al)", 900, "#c9ced6", 2.70], cu: ["Зэс (Cu)", 385, "#c8743a", 8.96], fe: ["Төмөр (Fe)", 450, "#80868f", 7.87], x: ["Үл мэдэгдэх металл", 129, "#5b616b", 11.34] };
    const REF = [["хөнгөн цагаан", 900], ["төмөр (ган)", 450], ["зэс", 385], ["мөнгө", 235], ["хар тугалга", 129]];
    const CW = 4186, CC = 40, TBATH = 95.5, TR = 22, SP = 8;
    const hx = -3.0, hz = 0.5, cx = 0.3, cz = 0.7, balX = -1.0, balZ = -2.1;
    const hp = X.hotplate(); X.add(hp.g, hx, 0, hz); hp.set(0.7); X.tag(hp.g, "Халаагч (усан банн)");
    const bath = X.vessel("beaker", { r: 0.62, h: 1.45, color: "#dbeafe", op: 0.42, level: 0.64 }); X.add(bath.g, hx, hp.topY, hz); X.tag(bath.g, "Буцалж буй ус (УБ-д ≈95.5 °C)");
    X.bubbles({ parent: bath.g, r: 0.4, y0: 0.06, y1: () => bath.y, size: 0.03, n: 40, speed: 1.5, rate: 0.75 });
    X.bubbles({ parent: bath.g, r: 0.3, y0: 1.5, y1: 2.9, size: 0.08, n: 16, speed: 0.5, color: "#f8fafc", rate: 0.5 });
    const rodY = hp.topY + 1.5;
    const rod = X.add(X.cyl(0.03, 0.03, 1.6, "#e5e7eb", { r: 0.2 }), hx - 0.8, rodY, hz); rod.rotation.z = -Math.PI / 2; X.tag(rod, "Шилэн саваа (утсыг уяна)");
    const bprobe = X.add(X.cyl(0.028, 0.028, 1.7, "#334155"), hx + 0.38, hp.topY + 0.25, hz - 0.25); bprobe.rotation.z = -0.12; X.tag(bprobe, "Термометрийн мэдрэгч T₁ (банн)");
    const bal = X.device({ w: 1.7, h: 0.5, d: 1.7, color: "#f1f5f9", screen: { w: 1.0, h: 0.26, y: 0.28, px: 200 } });
    X.add(bal.g, balX, 0, balZ); X.add(X.cyl(0.55, 0.55, 0.05, "#cbd5e1", { m: 0.7, r: 0.3 }), balX, 0.5, balZ); X.tag(bal.g, "Электрон жин (0.1 г)");
    const mm = new X.T.MeshStandardMaterial({ color: X.col(MET.al[2]), metalness: 0.85, roughness: 0.3 });
    const grp = new X.T.Group(); X.g.add(grp);
    const metal = X.cyl(1, 1, 2, mm, { seg: 24 }); grp.add(metal); X.tag(metal, "Металл дээж — утсаар уясан");
    const thread = X.cyl(0.006, 0.006, 1, "#f5f5f4", { seg: 5 }); grp.add(thread);
    const foam = X.mat("#f8fafc", { r: 0.95, side: 2 });
    const cup = X.add(X.cyl(0.52, 0.45, 1.1, foam, { open: true, seg: 32 }), cx, 0, cz); X.tag(cup, "Калориметр (хөөсөн аяга + хөнгөн цагаан дотор аяга), C = 40 Ж/К");
    X.add(X.cyl(0.45, 0.45, 0.04, "#f1f5f9"), cx, 0, cz);
    X.add(X.cyl(0.39, 0.37, 0.98, X.mat("#cbd5e1", { m: 0.75, r: 0.3, side: 2 }), { open: true, seg: 32 }), cx, 0.06, cz);
    const water = X.add(X.cyl(0.37, 0.36, 1, X.mat("#93c5fd", { op: 0.55, r: 0.1 })), cx, 0.08, cz);
    const lid = new X.T.Group(); lid.position.set(cx, 1.1, cz); X.g.add(lid);
    lid.add(X.cyl(0.56, 0.56, 0.1, "#e2e8f0", { r: 0.8 }));
    const stirG = new X.T.Group(); stirG.position.set(0.22, 0, 0); lid.add(stirG);
    const sr = X.cyl(0.018, 0.018, 1.45, "#94a3b8", { m: 0.8, r: 0.3 }); sr.position.y = -0.95; stirG.add(sr);
    const ring = X.cyl(0.16, 0.16, 0.02, "#94a3b8", { m: 0.8 }); ring.position.y = -0.95; stirG.add(ring);
    const knob = X.sphere(0.06, "#1f2937"); knob.position.y = 0.5; stirG.add(knob);
    const prb = X.cyl(0.028, 0.028, 1.2, "#334155"); prb.position.set(-0.22, -0.85, 0); lid.add(prb);
    X.tag(stirG, "Хутгуур — дарж хутгах", () => { pulse = 3; });
    const dev = X.device({ w: 2.2, h: 1.3, d: 1.5, label: "Термометр", screen: { w: 1.85, h: 0.64, y: 0.9 }, knobs: [[-0.8, 0.38], [0.8, 0.38]] });
    X.add(dev.g, 2.6, 0, 0.1, -0.35); X.tag(dev.g, "Хоёр сувагт дижитал термометр (0.01 °C)");
    X.wire([cx - 0.22, 1.5, cz], [1.9, 0.6, 0.35], "#1f2937", { sag: 0.6 });
    X.wire([hx + 0.55, hp.topY + 1.9, hz - 0.25], [1.85, 0.45, -0.15], "#475569", { sag: 1.4, dz: -0.6 });
    X.label("Банн (T₁)", [hx, 3.1, hz]); X.label("Калориметр (T₂)", [cx, 1.9, cz]);

    let ph, Tm, Tw, t, last, Tm0, Tw0, td, Tmax, tmax, done, scr = 0, an = 0, lidK = 0, lidT = 0, stir = false, pulse = 0, r = 0.2, Lth = 1, res = null;
    const mv = mover(X, grp);
    const Cm = () => X.p.mm / 1000 * MET[X.p.met][1], Cw = () => X.p.mw / 1000 * CW + CC;
    const P = () => ({ bal: [balX, 0.53, balZ], bath: [hx, hp.topY + 0.12, hz], cal: [cx, 0.1, cz] });
    const PHN = { bal: "жин дээр", toBath: "банн руу…", bath: "банн-д халж байна", toCal: "шилжүүлж байна…", mix: "калориметрт" };
    function vis0() {
      const M = MET[X.p.met]; mm.color.copy(X.col(M[2]));
      r = Math.cbrt(X.p.mm / M[3] / (2 * Math.PI)) / 10 * 1.15; metal.scale.setScalar(r);
      Lth = rodY - (P().bath[1] + 2 * r); thread.position.y = 2 * r; thread.scale.y = Lth;
      water.scale.y = X.p.mw / 1000 / (Math.PI * 0.37 * 0.37);
    }
    function finish() {
      const c = Cw() * (Tmax - Tw0) / (X.p.mm / 1000 * (Tm0 - Tmax)), M = MET[X.p.met];
      const near = REF.reduce((a, b) => Math.abs(Math.log(b[1] / c)) < Math.abs(Math.log(a[1] / c)) ? b : a);
      res = c;
      X.result(`T<sub>тэнц</sub> = ${Tmax.toFixed(2)} °C. c = (m<sub>у</sub>c<sub>у</sub> + C)(T − T<sub>у</sub>) / (m<sub>м</sub>(T<sub>м</sub> − T)) = (${(X.p.mw / 1000 * CW).toFixed(0)} + ${CC})·${(Tmax - Tw0).toFixed(2)} / (${(X.p.mm / 1000).toFixed(3)}·${(Tm0 - Tmax).toFixed(1)}) = <b>${c.toFixed(0)} Ж/кг·К</b> → хүснэгтээс хамгийн ойр: <b>${near[0]}</b> (${near[1]})` + (X.p.met !== "x" ? `; лавлах ${M[1]} Ж/кг·К, зөрүү ${pct(c, M[1])} (дулааны алдагдал, шилжүүлэх үеийн хөргөлт).` : "."));
      X.step(4); X.sync();
    }
    return {
      title: "Металлын хувийн дулаан багтаамж (холих арга, калориметр)",
      goal: "Халаасан металлыг калориметрийн усанд хийж тэнцвэрийн температурыг хэмжих, дулааны балансаас хувийн дулаан багтаамжийг тооцож металлыг таних.",
      kit: ["Калориметр (хөөсөн аяга, дотор хөнгөн цагаан аяга, таг, хутгуур), C = 40 Ж/К", "Металл дээж: Al, Cu, Fe, үл мэдэгдэх", "Халаагч, усан банн (буцалж буй ус)", "Хоёр сувагт дижитал термометр (0.01 °C)", "Электрон жин 0.1 г", "Утас, шилэн саваа"],
      theory: "<p>Тусгаарлагдсан системд <b>Q<sub>алдсан</sub> = Q<sub>авсан</sub></b>:</p><p>m<sub>м</sub>c<sub>м</sub>(T<sub>м</sub> − T) = (m<sub>у</sub>c<sub>у</sub> + C<sub>кал</sub>)(T − T<sub>у</sub>)</p><p>→ <b>c<sub>м</sub> = (m<sub>у</sub>c<sub>у</sub> + C)(T − T<sub>у</sub>) / (m<sub>м</sub>(T<sub>м</sub> − T))</b>, c<sub>у</sub> = 4186 Ж/кг·К.</p><p>Лавлах (Ж/кг·К): Al 900, Fe 450, Cu 385, Ag 235, Pb 129. Дюлонг–Пти: атомын молийн дулаан багтаамж ≈3R ≈ 25 Ж/моль·К тул хүнд металлын c бага.</p>",
      safety: "Буцалж буй ус, халуун металлаар түлэгдэх аюултай — хавчаар, бээлий ашигла. Металлыг калориметрт зөөлөн буулгаж ус цацахгүй.",
      steps: ["Металлын массыг жинлэж, калориметрт мэдэгдэх масстай хүйтэн ус хийнэ", "Металлыг буцалж буй усанд хийж, T₁ тогтворжтол халаана", "Металлыг калориметрт хурдан шилжүүлж, тагийг хаана", "Хутгаж, усны хамгийн их температурыг (T<sub>тэнц</sub>) бүртгэнэ", "Дулааны балансаас c-г тооцоолж, хүснэгттэй харьцуулна"],
      params: [{ k: "met", n: "Металл", opts: Object.entries(MET).map(([k, v]) => [k, v[0]]), v: "al" }, { k: "mm", n: "Металлын масс", u: "г", min: 50, max: 200, step: 10, v: 100 }, { k: "mw", n: "Калориметр дэх усны масс", u: "г", min: 100, max: 300, step: 10, v: 200 }],
      actions: [{ k: "heat", n: "Металлыг халаах", icon: "fire", pri: true }, { k: "drop", n: "Калориметрт хийх", icon: "play" }, { k: "stir", n: "Хутгах", hold: true, icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: "t, с", y: "T₂ (калориметр), °C", type: "line" },
      cols: ["t, с", "T₂ (ус), °C", "T₁ (металл), °C", "Төлөв"],
      view: { pos: [0.9, 4.9, 9.6], target: [-0.6, 1.1, 0.1] },
      reset() { ph = "bal"; Tm = TR; Tw = 19.5 + X.noise(0.2); t = 0; last = -1e9; done = false; res = null; lidT = lidK = 0; mv.set(P().bal); vis0(); X.plotClear(); X.result(null); X.step(0); },
      onParam() { if (ph !== "bal") { X.note("Параметр өөрчлөгдсөн тул туршилтыг эхнээс эхлүүллээ"); this.reset(); } else vis0(); },
      onAction(k, down) {
        if (k === "heat") { if (ph !== "bal") return X.note(ph === "bath" ? "Металл аль хэдийн банн-д байна" : "Туршилт явагдаж байна — «Эхнээс» дарна уу", true); ph = "toBath"; mv.go(P().bath, 1.3, 1.1, () => { ph = "bath"; }); X.step(1); }
        else if (k === "drop") {
          if (ph !== "bath") return X.note("Эхлээд металлыг банн-д халаана уу", true);
          if (Tm < TBATH - 3) X.note(`Металл бүрэн халаагүй байна (T₁ = ${Tm.toFixed(1)} °C) — үр дүн алдаатай гарна`, true);
          ph = "toCal"; lidT = 1; mv.go([P().cal[0], P().cal[1] + 1.4, P().cal[2]], 1.2, 1.0, () => mv.go(P().cal, 0.5, 0, () => { ph = "mix"; Tm0 = Tm; Tw0 = Tw; td = t; Tmax = Tw; tmax = t; lidT = 0; X.step(2); }));
        }
        else if (k === "stir") stir = !!down;
        else if (k === "rec") { X.row([+t.toFixed(0), +Tw.toFixed(2), +Tm.toFixed(1), PHN[ph]]); if (ph === "mix") X.step(3); }
      },
      tick(dt) {
        const h = dt * SP, n = Math.ceil(h / 0.1);
        for (let i = 0; i < n; i++) {
          const s = h / n; t += s;
          if (ph === "bath") Tm += (TBATH - Tm) * (1 - Math.exp(-s / 22));
          else if (ph === "toCal") Tm -= (Tm - TR) * s * 0.004;
          else if (ph === "mix") { const G = stir || pulse > 0 ? 6 : 2.2, q = G * (Tm - Tw); Tm -= q * s / Cm(); Tw += (q - 0.12 * (Tw - TR)) * s / Cw(); }
          if (ph !== "mix") Tw += -0.12 * (Tw - TR) * s / Cw();
        }
        if (ph === "mix" && !done) { if (Tw > Tmax) { Tmax = Tw; tmax = t; } else if (t - td > 45 && t - tmax > 15) { done = true; finish(); } }
        if (t - last >= 2) { last = t; X.plot(0, +t.toFixed(0), +Tw.toFixed(3)); }
        mv.tick(dt); pulse = Math.max(0, pulse - dt); an += dt;
        lidK += (lidT - lidK) * Math.min(1, dt * 5); lid.position.y = 1.1 + 1.1 * lidK;
        stirG.position.y = stir || pulse > 0 ? 0.12 * Math.sin(an * 10) : 0;
        thread.visible = ph === "toBath" || ph === "bath" || ph === "toCal";
        if ((scr += dt) > 0.12) { scr = 0; dev.scr.set([`T₁ ${(ph === "bal" ? TBATH : Tm).toFixed(1)} °C`, `T₂ ${Tw.toFixed(2)} °C`]); bal.scr.set(ph === "bal" ? `${X.p.mm.toFixed(1)} г` : "0.0 г"); }
      },
      read: () => [["T₂ (калориметр)", Tw.toFixed(2), "°C"], ["Металлын T", Tm.toFixed(1), "°C"], ["Хугацаа", t.toFixed(0), "с"], ["Төлөв", PHN[ph]], ["c (тооцоо)", res ? res.toFixed(0) : "—", res ? "Ж/кг·К" : ""]],
      busy: () => ph === "mix" && !done || mv.busy,
      snap: () => ({ ph: ph === "toBath" ? "bath" : ph === "toCal" ? "mix" : ph, Tm, Tw, t, Tm0, Tw0, td, Tmax, tmax, done }),
      // ph — зөвхөн bal/bath/mix; температур, хугацаа — тоо (tick/read-д .toFixed, finish() → X.result)
      load(s) { if (!s) return; const n0 = (v, a, b) => v == null ? undefined : sNum(v, a, b);
        ph = ["bal", "bath", "mix"].includes(s.ph) ? s.ph : "bal"; Tm = sNum(s.Tm, -50, 150, Tm); Tw = sNum(s.Tw, -50, 150, Tw); t = sNum(s.t, 0, 1e7, t);
        Tm0 = n0(s.Tm0, -50, 150); Tw0 = n0(s.Tw0, -50, 150); td = n0(s.td, 0, 1e7); Tmax = n0(s.Tmax, -50, 150); tmax = n0(s.tmax, 0, 1e7); done = !!s.done;
        if (ph === "mix") { if (Tm0 == null) { Tm0 = Tm; Tw0 = Tw; td = t; Tmax = Tw; tmax = t; } Tw0 ??= Tw; td ??= t; Tmax ??= Tw; tmax ??= t; }
        mv.set(P()[ph] || P().bal); last = t; },
    };
  }
  /* ---------------- dsc — дифференциал сканнердах калориметр; sub tga — термогравиметр ---------------- */
  function dsc(X, sub) {
    const tga = sub === "tga";
    const POLY = {
      pet: { n: "PET (полиэтилентерефталат)", Tg: 76, dcp: [0.12, 0.34], Tc: 132, Hc: [0, 34], Tm: 254, Hm: [48, 40], cp0: 1.05, H0: 140, sm: 6.5, end: 300 },
      pe: { n: "HDPE (өндөр нягттай полиэтилен)", Tm: 132, Hm: [196, 172], cp0: 1.9, H0: 293, sm: 4, end: 180 },
      pp: { n: "PP (полипропилен)", Tm: 165, Hm: [96, 82], cp0: 1.7, H0: 207, sm: 4.5, end: 210 },
    };
    const TGS = {
      caox: { n: "CaC₂O₄·H₂O (кальцийн оксалат)", end: 900, st: [[12.33, 172, 9, "H₂O", 12.33], [19.17, 478, 10, "CO", 19.17], [30.12, 712, 14, "CO₂", 30.12]], res: "CaO (онол 38.38%)", c0: "#f8fafc", c1: "#e7e5e4" },
      pvc: { n: "PVC (поливинилхлорид)", end: 700, st: [[58.3, 296, 11, "HCl", 58.3], [32.0, 466, 12, "нүүрсустөрөгч", null]], res: "нүүрсжсэн үлдэгдэл", c0: "#f1f5f9", c1: "#1c1917" },
      pe: { n: "PE (полиэтилен)", end: 700, st: [[99.6, 462, 9, "нүүрсустөрөгч (бүрэн задрал)", null]], res: "бараг үлдэгдэлгүй", c0: "#f8fafc", c1: "#a8a29e" },
    };
    const ux = -1.4, uz = 0.3;
    const body = X.device({ w: 3.2, h: tga ? 1.0 : 1.3, d: 2.6, label: tga ? "TGA" : "DSC", labelY: 0.28, screen: { w: 1.3, h: 0.42, x: 0.75, y: tga ? 0.66 : 0.86, px: 260 }, knobs: [[-1.05, 0.32]] });
    X.add(body.g, ux, 0, uz); X.tag(body.g, tga ? "Термогравиметр (TGA), N₂ орчин" : "Дулааны урсгалын DSC (N₂ 50 мл/мин)");
    const smat = own(X, tga ? TGS.caox.c0 : "#e7e5e4", { r: 0.6 });
    let lidG = null, furn = null, glow = null, sDisc, panY = 2.75;
    if (!tga) {
      X.add(X.cyl(0.55, 0.55, 0.12, "#9ca3af", { m: 0.8, r: 0.3 }), ux - 0.6, 1.3, uz);
      X.add(X.cyl(0.42, 0.42, 0.02, "#d4d4d8", { m: 0.9, r: 0.2 }), ux - 0.6, 1.42, uz);
      X.tag(X.add(X.cyl(0.1, 0.1, 0.05, "#e5e7eb", { m: 0.9, r: 0.25 }), ux - 0.78, 1.44, uz), "Дээжийн хөнгөн цагаан тогоо");
      X.tag(X.add(X.cyl(0.1, 0.1, 0.05, "#e5e7eb", { m: 0.9, r: 0.25 }), ux - 0.42, 1.44, uz), "Жишиг (хоосон) тогоо");
      sDisc = X.add(X.cyl(0.07, 0.07, 0.03, smat), ux - 0.78, 1.48, uz);
      lidG = new X.T.Group(); lidG.position.set(ux - 1.15, 1.44, uz); X.g.add(lidG);
      const lm = X.cyl(0.55, 0.55, 0.14, "#c0c4cc", { m: 0.85, r: 0.3 }); lm.position.x = 0.55; lidG.add(lm);
      const lk = X.cyl(0.12, 0.12, 0.12, "#374151"); lk.position.set(0.55, 0.14, 0); lidG.add(lk);
      X.tag(lm, "Зуухны таг — дарж нээх/хаах", () => { if (!run) lidOpen = !lidOpen; });
      const cr = X.add(X.rbox(0.9, 0.2, 0.8, 0.05, "#475569", { r: 0.4 }), 0.9, 0, 1.9); X.tag(cr, "Тогоо битүүмжлэгч пресс");
      X.add(X.cyl(0.05, 0.05, 0.9, "#c7ccd4", { m: 0.85 }), 0.9, 0.2, 1.75);
      const lev = X.add(X.cyl(0.035, 0.035, 0.8, "#1f2937"), 0.9, 1.05, 1.75); lev.rotation.z = 1.1;
    } else {
      X.add(X.box(0.32, 3.6, 0.32, "#cbd5e1", { m: 0.3 }), ux + 1.0, 1.0, uz - 0.85);
      const head = X.add(X.rbox(1.7, 0.8, 1.3, 0.1, "#e2e8f0", { r: 0.45 }), ux + 0.25, 4.0, uz - 0.25); X.tag(head, "Микро жингийн механизм (0.1 мкг)");
      const hw = X.add(X.cyl(0.006, 0.006, 4.0 - panY, "#d4d4d8", { seg: 5 }), ux, panY, uz); X.tag(hw, "Өлгүүр утас");
      const pan = X.add(X.cyl(0.13, 0.11, 0.05, "#e5e7eb", { m: 0.9, r: 0.2 }), ux, panY - 0.04, uz); X.tag(pan, "Платин тогоо");
      sDisc = X.add(X.cyl(0.09, 0.09, 0.05, smat), ux, panY, uz);
      furn = new X.T.Group(); furn.position.set(ux, 1.0, uz); X.g.add(furn);
      const fo = X.cyl(0.52, 0.52, 1.4, X.mat("#d1d5db", { m: 0.4, r: 0.4, side: 2 }), { open: true, seg: 32 }); furn.add(fo);
      glow = new X.T.MeshStandardMaterial({ color: X.col("#3f1d1d"), emissive: X.col("#ff5a1f"), emissiveIntensity: 0, side: X.T.DoubleSide, roughness: 0.8 });
      furn.add(X.cyl(0.4, 0.4, 1.38, glow, { open: true, seg: 28 }));
      const rimT = X.cyl(0.52, 0.52, 0.06, "#9ca3af", { m: 0.6 }); rimT.position.y = 1.38; furn.add(rimT);
      X.tag(fo, "Хоолой зуух (≤1000 °C) — туршилтын үед дээш өргөгдөнө");
    }
    const gx = -4.4, gz = -1.9;
    X.tag(X.add(X.cyl(0.28, 0.28, 3.0, "#1f2937", { r: 0.4, m: 0.3 }), gx, 0, gz), "Азот (N₂) баллон — цэвэршүүлэх хий");
    X.add(X.sphere(0.28, "#1f2937", { seg: 16 }), gx, 3.0, gz); X.add(X.cyl(0.07, 0.07, 0.3, "#9ca3af", { m: 0.8 }), gx, 3.2, gz);
    X.add(X.cyl(0.13, 0.13, 0.06, "#f8fafc"), gx + 0.2, 3.35, gz).rotation.x = Math.PI / 2;
    X.tube([[gx, 3.45, gz], [gx + 0.6, 3.2, gz + 0.5], [ux - 2.0, 1.4, uz - 0.2], [ux - 1.6, 0.5, uz]], 0.03, "#64748b");
    const mbal = X.device({ w: 1.4, h: 0.5, d: 1.5, color: "#f1f5f9", screen: { w: 0.9, h: 0.24, y: 0.28, px: 200 } }); X.add(mbal.g, -4.0, 0, 1.5); X.tag(mbal.g, "Микро жин (0.01 мг)");
    const shield = X.add(X.box(1.1, 0.9, 1.1, X.glass()), -4.0, 0.5, 1.4); shield.renderOrder = 2;
    const mon = X.monitor({ w: 3.7, h: 2.3 }); X.add(mon.g, 2.6, 0, -1.0, -0.35); X.tag(mon.g, "Компьютер — термограмм, шинжилгээ");
    const led = X.add(X.sphere(0.05, "#14532d"), ux + 1.35, tga ? 0.88 : 1.15, uz + 1.31);
    const ledOn = X.mat("#22c55e", { e: "#22c55e", ei: 2 }), ledOff = X.mat("#14532d");
    X.label(tga ? "Термо жин" : "DSC зуух", [ux - (tga ? 0 : 0.6), tga ? 4.9 : 2.0, uz]);
    const lblT = X.label("", [ux + 0.2, tga ? 5.4 : 2.6, uz + 0.6], { cls: "big" });

    let run = false, done = false, T, t, D, nextT, lidOpen = true, lidK = 1, fK = 0, scr = 0, ana = null, yr = [0, 1];
    const B = () => +X.p.beta, bs = () => B() / 60, sh = () => Math.log2(B() / 10);
    const endT = () => tga ? TGS[X.p.smp].end : POLY[X.p.poly].end;
    const SPf = () => (endT() - 25) / bs() / 40; // нэг гүйлт ≈40 с бодит хугацаа
    const gA = (x, mu, s) => { const sl = 1.7 * s, sr = 0.6 * s, z = x < mu ? (x - mu) / sl : (x - mu) / sr; return Math.exp(-0.5 * z * z) / (2.5066 * (sl + sr) / 2); };
    function hf(Tc) { // дулааны урсгал, мВт (экзо ↑, эндо ↓)
      const P = POLY[X.p.poly], q = X.p.q ? 1 : 0, b = bs(), m = X.p.m, s = sh();
      let c = P.cp0 + 0.0025 * (Tc - 25);
      if (P.Tg) c += P.dcp[q] * sig((Tc - (P.Tg + 1.5 * s)) / 1.6);
      let v = -b * m * c;
      if (P.Tc && P.Hc[q]) v += P.Hc[q] * m * b * gN(Tc, P.Tc + 4 * s, 5);
      v -= P.Hm[q] * m * b * gA(Tc, P.Tm - (q ? 3 : 0) + 1.2 * s, P.sm);
      return v;
    }
    function tg(Tc) { // [масс %, DTG %/°C]
      const S = TGS[X.p.smp], s = 6 * sh(); let mpc = 100, d = 0;
      for (const [dl, Tm, w] of S.st) { const a = sig((Tc - Tm - s) / w); mpc -= dl * a; d += dl * a * (1 - a) / w; }
      return [mpc, d];
    }
    function analyze() {
      if (tga) {
        const S = TGS[X.p.smp], s = 6 * sh(), mAt = (Tc) => { let best = D[0]; for (const p of D) if (Math.abs(p[0] - Tc) < Math.abs(best[0] - Tc)) best = p; return best[1]; };
        let prev = 100; const out = S.st.map(([, Tm, w, gas, th], i) => {
          const Tn = i + 1 < S.st.length ? (Tm + S.st[i + 1][1]) / 2 + s : S.end - 5, m = mAt(Tn), loss = prev - m; prev = m;
          let pk = Tm, pv = 0; for (const p of D) if (Math.abs(p[0] - Tm - s) < 3 * w && p[2] > pv) { pv = p[2]; pk = p[0]; }
          return `${i + 1}-р шат (DTG оргил ${pk.toFixed(0)} °C): −<b>${loss.toFixed(1)}%</b> → ${gas}${th ? ` (онол ${th.toFixed(1)}%)` : ""}`;
        });
        X.result(out.join("; ") + `. Үлдэгдэл <b>${prev.toFixed(1)}%</b> — ${S.res}.` + (X.p.smp === "caox" ? " CaC₂O₄·H₂O → CaC₂O₄ → CaCO₃ → CaO." : ""));
        return;
      }
      const P = POLY[X.p.poly], s = sh(), b = bs(), m = X.p.m, a = {};
      const area = (lo, hi) => { const sgm = D.filter(([Tc]) => Tc >= lo && Tc <= hi); if (sgm.length < 3) return [0, null];
        const [Ta, qa] = sgm[0], [Tb, qb] = sgm[sgm.length - 1]; let A = 0, pk = null, pv = 0;
        for (let i = 1; i < sgm.length; i++) { const [Tc, q] = sgm[i], d = q - (qa + (qb - qa) * (Tc - Ta) / (Tb - Ta)); A += d * (Tc - sgm[i - 1][0]); if (Math.abs(d) > Math.abs(pv)) { pv = d; pk = Tc; } }
        return [A / b / m, pk]; }; // мВт·К/(К/с)/мг = Ж/г
      if (P.Tg) { let best = 0; for (let i = 2; i < D.length - 2; i++) { if (Math.abs(D[i][0] - P.Tg) > 20) continue; const d = (D[i + 2][1] - D[i - 2][1]) / (D[i + 2][0] - D[i - 2][0]); if (d < best) { best = d; a.Tg = D[i][0]; } } }
      const tc0 = P.Tc ? P.Tc + 4 * s : null, tm0 = P.Tm - (X.p.q ? 3 : 0) + 1.2 * s;
      const [Hc, Tc] = tc0 && P.Hc[X.p.q ? 1 : 0] ? area(tc0 - 22, tc0 + 22) : [0, null];
      const [Hm, Tm] = area(tm0 - 6.8 * P.sm, tm0 + 2.4 * P.sm), Xc = (-Hm - Hc) / P.H0 * 100;
      ana = { Tg: a.Tg, Tc, Tm, Hc, Hm: -Hm, Xc };
      X.chartCfg({ lines: [a.Tg && { x: a.Tg, n: "T_g", c: "#0891b2" }, Tc && { x: Tc, n: "T_c", c: "#16a34a" }, Tm && { x: Tm, n: "T_m", c: "#e11d48" }].filter(Boolean) });
      X.result(`${a.Tg ? `Шилжилтийн температур <b>T<sub>g</sub> ≈ ${a.Tg.toFixed(0)} °C</b>; ` : ""}${Tc ? `хүйтэн талсжилт (экзо) <b>T<sub>c</sub> = ${Tc.toFixed(0)} °C</b>, ΔH<sub>c</sub> = ${Hc.toFixed(1)} Ж/г; ` : ""}хайлалт (эндо) <b>T<sub>m</sub> = ${Tm.toFixed(0)} °C</b>, ΔH<sub>m</sub> = ${(-Hm).toFixed(1)} Ж/г → талстжилтын зэрэг X<sub>c</sub> = (ΔH<sub>m</sub> − ΔH<sub>c</sub>)/ΔH⁰ = <b>${Xc.toFixed(1)}%</b> (ΔH⁰ = ${P.H0} Ж/г).${X.p.q && X.p.poly === "pet" ? " Хурдан хөргөсөн PET бараг аморф тул халаахад талсжиж (экзо), дараа нь хайлсан." : ""}`);
    }
    function draw() {
      const c = mon.ctx;
      if (tga) mini(c, { w: mon.W, h: mon.H, title: `TGA — ${TGS[X.p.smp].n.split(" (")[0]}, ${B()} К/мин`, xr: [25, endT()], yr: [0, 105], xl: "T, °C", yl: "Масс, %", ser: [{ pts: D.map((p) => [p[0], p[1]]), c: "#38bdf8" }, { pts: D.map((p) => [p[0], p[2] * 30]), c: "#f472b6", w: 3 }], note: run ? `T = ${T.toFixed(0)} °C · ${(X.p.m * (D.at(-1)?.[1] ?? 100) / 100).toFixed(3)} мг` : done ? "Гүйлт дууссан" : "Бэлэн" });
      else mini(c, { w: mon.W, h: mon.H, title: `DSC — ${POLY[X.p.poly].n.split(" (")[0]}, ${B()} К/мин`, xr: [25, endT()], yr, xl: "T, °C", yl: "q, мВт (экзо ↑)", ser: [{ pts: D, c: "#38bdf8" }],
        lines: ana ? [ana.Tg && { x: ana.Tg, c: "#22d3ee" }, ana.Tc && { x: ana.Tc, c: "#4ade80" }, ana.Tm && { x: ana.Tm, c: "#fb7185" }].filter(Boolean) : [],
        note: run ? `T = ${T.toFixed(0)} °C` : ana ? `Tm ${ana.Tm?.toFixed(0)} °C · ΔHm ${ana.Hm.toFixed(1)} Ж/г · Xc ${ana.Xc.toFixed(1)}%` : "Бэлэн" });
      mon.refresh();
    }
    function start() {
      run = true; done = false; ana = null; T = 25; t = 0; D = []; nextT = 25; lidOpen = false; X.plotClear(); X.result(null); X.chartCfg({ lines: [] });
      if (!tga) { let lo = 1e9, hi = -1e9; for (let x = 25; x <= endT(); x += 1) { const v = hf(x); lo = Math.min(lo, v); hi = Math.max(hi, v); } const pd = (hi - lo) * 0.08; yr = [lo - pd, hi + pd]; }
      X.act("run", { on: true, n: "Зогсоох" }); X.step(2); X.step(3); X.sync();
    }
    function stop(fin) { run = false; X.act("run", { on: false, n: "Халаалт эхлүүлэх" }); if (fin && D.length > 10) { done = true; analyze(); X.step(4); X.step(5); } X.sync(); }
    function sample() { if (tga) { const [mp, d] = tg(T); D.push([T, +(mp + X.noise(0.03)).toFixed(3), d]); X.plot(0, +T.toFixed(1), +mp.toFixed(2)); X.plot(1, +T.toFixed(1), +(d * 30).toFixed(2)); }
      else { const q = hf(T) + X.noise(0.004); D.push([T, q]); X.plot(0, +T.toFixed(1), +q.toFixed(4)); } }
    const cur = () => tga ? tg(T)[0] : hf(T);
    return {
      title: tga ? "Термогравиметр (TGA): массын алдагдал ба температур" : "DSC: полимерын шилжилт, хайлалт, талстжилт",
      goal: tga ? "Дээжийг тогтмол хурдаар халааж массын алдагдлын шатуудыг тодорхойлох, онолын массын алдагдалтай харьцуулж ялгарсан бодисыг (H₂O, CO, CO₂, HCl) тогтоох." : "Полимерыг тогтмол хурдаар халааж дулааны урсгалын муруйгаас шилжилтийн (T<sub>g</sub>), талсжих (T<sub>c</sub>), хайлах (T<sub>m</sub>) температур, хайлалтын энтальпи, талстжилтын зэргийг тодорхойлох.",
      kit: tga ? ["Термогравиметр (микро жин 0.1 мкг, хоолой зуух ≤1000 °C)", "Платин тогоо", "Азот (N₂) баллон, 50 мл/мин", "Микро жин 0.01 мг", "Дээж: CaC₂O₄·H₂O, PVC, PE"] : ["Дулааны урсгалын DSC (−90…600 °C)", "Хөнгөн цагаан тогоо + таг, битүүмжлэгч пресс", "Азот (N₂) баллон, 50 мл/мин", "Микро жин 0.01 мг", "Дээж: PET, HDPE, PP"],
      theory: tga ? "<p>TGA нь масс m(T)-г хэмжинэ. Шат бүрт ялгарсан хийн хэмжээ нь стехиометрээр тогтоно: <b>Δm% = M(хий)/M(дээж)·100</b>.</p><p>CaC₂O₄·H₂O (146.1 г/моль): −H₂O (18.0) <b>12.3%</b> ~150–200 °C → CaC₂O₄; −CO (28.0) <b>19.2%</b> ~450–500 °C → CaCO₃; −CO₂ (44.0) <b>30.1%</b> ~650–800 °C → CaO (38.4% үлдэнэ).</p><p>PVC: HCl ялгарах (онол 58.3%) ~300 °C, дараа нь гинж задарна. DTG = −dm/dT оргил нь хамгийн хурдан задралын температур. Халаах хурд өсөхөд шатууд өндөр температур руу шилжинэ.</p>"
        : "<p>DSC нь дээж ба жишгийн хоорондох дулааны урсгалын зөрүүг хэмжинэ: <b>q = β·m·c<sub>p</sub></b> + шилжилтийн дулаан (β — халаах хурд).</p><p><b>T<sub>g</sub></b> — суурь шугамын алхам (Δc<sub>p</sub>); <b>T<sub>c</sub></b> — хүйтэн талсжилт (экзо, дээш); <b>T<sub>m</sub></b> — хайлалт (эндо, доош).</p><p>Оргилын талбай: <b>ΔH = ∫(q − суурь)dt / m</b>. Талстжилтын зэрэг: <b>X<sub>c</sub> = (ΔH<sub>m</sub> − ΔH<sub>c</sub>)/ΔH⁰<sub>m</sub></b>; ΔH⁰: PET 140, PE 293, PP 207 Ж/г.</p>",
      safety: "Зуух 300–1000 °C хүртэл халдаг — хөргөхөөс өмнө таг/зуухыг нээхгүй. PVC халаахад HCl ялгардаг тул хийг гадагш соруулна. Хийн баллоныг бэхэлсэн байна.",
      steps: tga ? ["Хоосон платин тогоог жинлэж тэглэнэ (tare)", "5–20 мг дээжийг тогоонд жигд тавина", "Зуухыг өргөж, N₂ урсгалыг тогтворжуулна", "Сонгосон хурдаар халааж масс, DTG-г бүртгэнэ", "Шат бүрийн массын алдагдлыг тодорхойлно", "Онолын утгатай харьцуулж ялгарсан бодисыг тогтооно"]
        : ["Дээжийг (5–15 мг) жинлэж, хөнгөн цагаан тогоонд битүүмжилнэ", "Дээж ба хоосон жишиг тогоог зууханд байрлуулна", "Тагийг хааж, N₂ урсгалыг асаана", "Сонгосон хурдаар халааж дулааны урсгалыг бүртгэнэ", "T<sub>g</sub>, T<sub>c</sub>, T<sub>m</sub>-ийг муруйгаас тодорхойлно", "Оргилын талбайгаас ΔH, X<sub>c</sub>-г тооцоолно"],
      params: tga ? [{ k: "smp", n: "Дээж", opts: Object.entries(TGS).map(([k, v]) => [k, v.n]), v: "caox" }, { k: "beta", n: "Халаах хурд", opts: [["5", "5 К/мин"], ["10", "10 К/мин"], ["20", "20 К/мин"]], v: "10" }, { k: "m", n: "Дээжийн масс", u: "мг", min: 5, max: 20, step: 0.5, v: 10 }]
        : [{ k: "poly", n: "Полимер", opts: Object.entries(POLY).map(([k, v]) => [k, v.n]), v: "pet" }, { k: "beta", n: "Халаах хурд", opts: [["5", "5 К/мин"], ["10", "10 К/мин"], ["20", "20 К/мин"]], v: "10" }, { k: "m", n: "Дээжийн масс", u: "мг", min: 5, max: 15, step: 0.5, v: 10 }, { k: "q", n: "Хурдан хөргөсөн (аморф) дээж", bool: true, v: true }],
      actions: [{ k: "run", n: "Халаалт эхлүүлэх", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: tga ? { x: "T, °C", y: "Масс, % · DTG", yr: [0, 105], type: "line", series: [{ n: "Масс, %", c: "#2563eb" }, { n: "DTG ×30, %/°C", c: "#e11d48" }] } : { x: "T, °C", y: "Дулааны урсгал, мВт (экзо ↑)", type: "line" },
      cols: tga ? ["T, °C", "Масс, %", "Масс, мг"] : ["T, °C", "q, мВт", "t, мин"],
      view: { pos: [1.2, 6.4, 12.5], target: [-0.6, tga ? 2.0 : 1.3, 0] },
      reset() { run = false; done = false; ana = null; T = 25; t = 0; D = []; lidOpen = true; X.plotClear(); X.result(null); X.step(0); X.step(1); this.onParam("smp"); draw(); },
      onParam(k) {
        if (run) { stop(false); X.note("Параметр өөрчлөгдсөн тул гүйлтийг зогсоолоо", true); }
        if (tga) { const S = TGS[X.p.smp]; smat.color.copy(X.col(S.c0)); }
        if (!run && !D.length) draw();
      },
      onAction(k) {
        if (k === "run") run ? stop(false) : start();
        else if (k === "rec") { const v = cur(); X.row(tga ? [+T.toFixed(1), +v.toFixed(2), +(X.p.m * v / 100).toFixed(3)] : [+T.toFixed(1), +v.toFixed(3), +(t / 60).toFixed(2)]); }
      },
      tick(dt) {
        if (run) {
          const h = dt * SPf(); t += h; T = Math.min(endT(), T + bs() * h);
          while (nextT <= T) { const keep = T; T = nextT; sample(); T = keep; nextT += 1; }
          if (T >= endT()) stop(true);
        }
        lidK += ((lidOpen ? 1 : 0) - lidK) * Math.min(1, dt * 4);
        if (lidG) lidG.rotation.z = 1.85 * lidK;
        if (furn) { fK += ((run || done ? 1 : 0) - fK) * Math.min(1, dt * 3); furn.position.y = 1.0 + 0.95 * fK; const [hx, f] = bb(T + 200); glow.emissive.copy(X.col(hx)); glow.emissiveIntensity = run ? 0.4 + 1.6 * f : 0; }
        if (tga) { const S = TGS[X.p.smp], mp = tg(T)[0] / 100; smat.color.copy(X.col(mix(S.c0, S.c1, 1 - mp))); sDisc.scale.set(Math.max(0.15, Math.sqrt(mp)), Math.max(0.1, mp), Math.max(0.15, Math.sqrt(mp))); }
        led.material = run ? ledOn : ledOff;
        if ((scr += dt) > 0.15) { scr = 0; draw(); body.scr.set([`${T.toFixed(1)} °C`, run ? `${B()} К/мин ▲` : done ? "ДУУССАН" : "БЭЛЭН"]); mbal.scr.set(`${(tga ? X.p.m * tg(T)[0] / 100 : X.p.m).toFixed(3)} мг`); lblT.set(`T = ${T.toFixed(0)} °C`); }
      },
      read: () => tga ? [["Температур", T.toFixed(1), "°C"], ["Масс", tg(T)[0].toFixed(2), "%"], ["Масс", (X.p.m * tg(T)[0] / 100).toFixed(3), "мг"], ["DTG", tg(T)[1].toFixed(3), "%/°C"], ["Төлөв", run ? "халааж байна" : done ? "дууссан" : "бэлэн"]]
        : [["Температур", T.toFixed(1), "°C"], ["Дулааны урсгал", hf(T).toFixed(2), "мВт"], ["Хугацаа", (t / 60).toFixed(1), "мин"], ["T_m", ana?.Tm ? ana.Tm.toFixed(0) : "—", ana ? "°C" : ""], ["X_c", ana ? ana.Xc.toFixed(1) : "—", ana ? "%" : ""]],
      busy: () => run,
      snap: () => ({ run, done, T, t }),
      // sT — зуухны мужид хавчина (асар том T өгвөл while давталт таб гацаана); давталтад мөн дээд тоо
      load(s) { if (!s) return; const sT = sNum(s.T, 25, endT() + 50, T); if (s.run && !run) start(); run = !!s.run; done = !!s.done; t = sNum(s.t, 0, 1e6, t);
        if (Math.abs(sT - T) > 3) { T = 25; nextT = 25; D = []; X.plotClear(); for (let k = 0; T < sT && k < 2000; k++) { sample(); T += 1; nextT = T; } } T = sT; X.act("run", { on: run, n: run ? "Зогсоох" : "Халаалт эхлүүлэх" }); },
    };
  }
  /* ---------------- flash — Пенский–Мартенсийн хаалттай аяга ---------------- */
  function flash(X) {
    const FU = { dsl: ["Дизель түлш", 62, 55, "дизель ≥ 55 °C (EN 590)"], ker: ["Керосин (Jet A-1)", 43, 38, "Jet A-1 ≥ 38 °C"], oil: ["Моторын тос SAE 15W-40", 218, 200, "моторын тос ≥ 200 °C"], mix: ["Дизель (бензин холилдсон байж болзошгүй)", 34, 55, "дизель ≥ 55 °C (EN 590)"] };
    const SP = 40, TR = 20, ux = -1.0, uz = 0.3;
    const base = X.device({ w: 2.8, h: 1.1, d: 2.4, label: "Пенский–Мартенс", labelY: 0.24, screen: { w: 1.5, h: 0.42, x: 0, y: 0.74, px: 300 }, knobs: [[-1.08, 0.3], [1.08, 0.3]] });
    X.add(base.g, ux, 0, uz); X.tag(base.g, "Пенский–Мартенсийн хаалттай аягат багаж (ASTM D93)");
    X.add(X.cyl(0.62, 0.64, 0.75, "#454c58", { m: 0.4, r: 0.4 }), ux, 1.1, uz);
    X.tag(X.add(X.cyl(0.42, 0.4, 0.8, "#c9a227", { m: 0.85, r: 0.28 }), ux, 1.13, uz), "Гуулин туршилтын аяга (75 мл дээж), агаарын банн дотор");
    const lid = new X.T.Group(); lid.position.set(ux, 1.93, uz); X.g.add(lid);
    lid.add(X.cyl(0.5, 0.5, 0.08, "#b08d2e", { m: 0.8, r: 0.3 }));
    const shut = X.box(0.34, 0.03, 0.24, "#8a6d1f", { m: 0.8 }); shut.position.set(0, 0.08, 0.2); lid.add(shut);
    const mot = X.rbox(0.42, 0.36, 0.36, 0.05, "#1f2937", { r: 0.4 }); mot.position.set(0.28, 0.08, -0.2); lid.add(mot); X.tag(mot, "Хутгуурын мотор (90–120 эрг/мин)");
    const knob = X.cyl(0.09, 0.09, 0.08, "#9ca3af", { m: 0.8 }); knob.position.set(0.28, 0.44, -0.2); lid.add(knob);
    const flag = X.box(0.17, 0.04, 0.03, "#ef4444"); flag.position.set(0.07, 0.04, 0); knob.add(flag);
    const th = therm(X, 1.9); th.g.position.set(-0.24, -0.6, -0.05); lid.add(th.g); X.tag(th.g, "Термометр (ASTM 9C, −5…110 / 90…370 °C)");
    const arm = new X.T.Group(); arm.position.set(0, 0.2, 0.44); lid.add(arm);
    arm.add(X.box(0.1, 0.12, 0.1, "#374151", { m: 0.5 }));
    const ar = X.cyl(0.018, 0.018, 0.36, "#9ca3af", { m: 0.8 }); ar.rotation.x = -Math.PI / 2; arm.add(ar);
    const fl = new X.T.Mesh(new X.T.ConeGeometry(0.035, 0.11, 10), glowMat(X, "#ffb347")); fl.position.set(0, 0.06, -0.36); arm.add(fl);
    X.tag(ar, "Туршилтын дөл — дарж аяганд дүрэх", () => test());
    const fball = new X.T.Mesh(new X.T.SphereGeometry(0.35, 18, 12), glowMat(X, "#ff8a2a")); fball.position.set(0, 0.2, 0.1); fball.visible = false; lid.add(fball);
    X.tube([[ux + 1.3, 0.5, uz + 1.0], [ux + 1.0, 1.4, uz + 1.0], [ux + 0.4, 2.3, uz + 0.7], [ux, 2.15, uz + 0.48]], 0.022, "#f59e0b");
    const lamp = X.add(X.sphere(0.06, "#7f1d1d"), ux + 0.8, 0.85, uz + 1.22);
    const lOn = X.mat("#ef4444", { e: "#ef4444", ei: 1.8 }), lOff = X.mat("#7f1d1d");
    const baro = X.device({ w: 1.3, h: 0.9, d: 0.7, label: "Барометр", labelY: 0.17, screen: { w: 1.0, h: 0.34, y: 0.58, px: 220 } }); X.add(baro.g, 2.1, 0, -1.7); X.tag(baro.g, "Барометр (агаарын даралт)");
    X.tag(X.add(X.bottle({ label: "Дээж", color: "#a16207" }), 1.0, 0, -1.6), "Дээжийн лонх");
    const ext = X.add(X.cyl(0.2, 0.2, 1.2, "#dc2626", { m: 0.3, r: 0.35 }), 3.4, 0, -1.4); X.tag(ext, "Гал унтраагч (CO₂)");
    X.add(X.box(0.16, 0.22, 0.16, "#111827"), 3.4, 1.2, -1.4); X.add(X.cyl(0.03, 0.08, 0.5, "#111827"), 3.55, 1.0, -1.25).rotation.z = -0.6;
    X.label("Туршилтын дөл", fl); const lblT = X.label("", [ux + 0.95, 3.4, uz], { cls: "big" });

    let T, t, on, dip, tested, next, flashT, ftime, flashA = 0, fpo, last, scr = 0, an = 0;
    const startT = () => Math.max(TR + 2, 2 * Math.round((FU[X.p.fuel][2] - 25) / 2));
    const corr = (x) => x + 0.25 * (101.3 - +X.p.pres);
    function test() { if (dip != null || flashT != null) return; dip = 0; tested = false; }
    function check() {
      const f = T >= fpo;
      X.row([+(t / 60).toFixed(2), +T.toFixed(1), f ? "ГАЛ АВАЛЦСАН" : "үгүй"]);
      if (!f) { X.step(2); X.step(3); return; }
      flashT = T; ftime = t; flashA = 1; on = false; X.act("heat", { on: false, n: "Халаах" }); X.step(4); X.step(5);
      X.chartCfg({ lines: [{ x: +(t / 60).toFixed(2), n: "Гал авалцсан", c: "#f97316" }] });
      const P = +X.p.pres, Tc = Math.round(corr(flashT) * 2) / 2, F = FU[X.p.fuel], ok = Tc >= F[2];
      X.result(`Туршилтын дөл дүрэхэд <b>${flashT.toFixed(0)} °C</b>-д аяганы уур тод анивчин гал авалцлаа (P = ${P} кПа). Даралтын засвар: T<sub>c</sub> = T + 0.25(101.3 − P) = <b>${Tc.toFixed(1)} °C</b>. Шаардлага: ${F[3]} → ${ok ? "<b>тэнцэнэ</b>" : "<b>тэнцэхгүй</b>" + (X.p.fuel === "mix" ? " — хөнгөн фракц (бензин) холилдсон, хадгалалт, тээвэрлэлтэд аюултай" : "")}.${X.p.rate !== "5.5" ? " ⚠️ Халаах хурд стандартын 5–6 °C/мин биш тул үр дүн хазайна (хурдан халаавал уурын бүс хоцорч, өндөр гарна)." : ""}`);
      X.note("🔥 Гал авалцлаа!"); X.sync();
    }
    function toggle() { if (flashT != null && !on) return X.note("Туршилт дууссан — «Эхнээс» дарж шинэ дээж хийнэ", true); on = !on; X.act("heat", { on, n: on ? "Зогсоох" : "Халаах" }); if (on) X.step(1); }
    return {
      title: "Гал авалцах цэг — Пенский–Мартенсийн хаалттай аяга",
      goal: "Шатах шингэний (түлш, тос) гал авалцах цэгийг хаалттай аягаар тодорхойлж, агаарын даралтын засвар хийн стандартын шаардлагатай харьцуулах, хольцыг илрүүлэх.",
      kit: ["Пенский–Мартенсийн багаж (гуулин аяга, хутгуур, туршилтын дөл)", "Термометр ASTM 9C", "Барометр", "Дээж 75 мл: дизель, керосин, моторын тос", "Гал унтраагч, хамгаалалтын шил"],
      theory: "<p><b>Гал авалцах цэг</b> — шингэний уур агаартай холилдож, гадны дөлөөр түр зуур (анивчин) гал авалцах хамгийн бага температур. Энэ үед уурын концентрац доод тэсрэх хязгаарт (LFL) хүрнэ.</p><p>ASTM D93 (А журам): 5–6 °C/мин халааж, 90–120 эрг/мин хутгана; хүлээгдэж буй цэгээс ~23 °C доороос эхлэн тогтмол алхмаар дөл дүрнэ (дүрэх үед хутгуурыг зогсооно).</p><p>Даралт бага бол уур эрт LFL-д хүрч, цэг бага гарна. Засвар: <b>T<sub>c</sub> = T + 0.25·(101.3 − P)</b>, P — кПа. Улаанбаатарт (≈86 кПа) ≈ +3.8 °C.</p><p>Шаардлага: дизель ≥ 55 °C, Jet A-1 ≥ 38 °C, моторын тос ≥ 200 °C. Хэт бага цэг нь хөнгөн фракц (бензин) холилдсоныг илтгэнэ.</p>",
      safety: "Татах шүүгээнд ажиллана. Гал унтраагч, хамгаалалтын шил бэлэн байна. Гал авалцсаны дараа халаагчийг унтрааж, аягыг хөргөж байж нээнэ. Дээжийг хэт халааж болохгүй.",
      steps: ["Аяганд дээжийг тэмдэг хүртэл (75 мл) хийж, тагийг хаана", "Хутгуурыг асааж, 5–6 °C/мин хурдтай халаана", "Хүлээгдэж буй цэгээс ~25 °C доороос эхлэн 2 °C тутам туршилтын дөлийг дүрнэ", "Дөл дүрэх бүрт хутгуурыг зогсоож, гал авалцах эсэхийг ажиглана", "Аяганы уур анивчин гал авалцсан T-г бүртгэнэ", "Барометрийн даралтаар засвар хийж, стандарттай харьцуулна"],
      params: [{ k: "fuel", n: "Дээж", opts: Object.entries(FU).map(([k, v]) => [k, v[0]]), v: "dsl" }, { k: "pres", n: "Агаарын даралт", opts: [["101.3", "101.3 кПа — далайн түвшин"], ["86", "86 кПа — Улаанбаатар"]], v: "86" },
        { k: "rate", n: "Халаах хурд", opts: [["2", "2 °C/мин (удаан)"], ["5.5", "5.5 °C/мин (стандарт)"], ["12", "12 °C/мин (хэт хурдан)"]], v: "5.5" }, { k: "auto", n: "2 °C тутам автоматаар дөл дүрэх", bool: true, v: true }],
      actions: [{ k: "heat", n: "Халаах", icon: "fire", pri: true }, { k: "test", n: "Туршилтын дөл", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: "t, мин", y: "T, °C", type: "line" },
      cols: ["t, мин", "T, °C", "Туршилтын дөл"],
      view: { pos: [2.6, 5.2, 9.4], target: [-0.2, 1.8, 0] },
      reset() {
        T = TR; t = 0; on = false; dip = null; flashT = null; flashA = 0; last = -1e9; next = startT();
        fpo = FU[X.p.fuel][1] - 0.25 * (101.3 - +X.p.pres) + 0.5 * (+X.p.rate - 5.5) + X.noise(0.4);
        X.plotClear(); X.plot(0, 0, T); X.chartCfg({ lines: [] }); X.result(null); X.step(0); X.act("heat", { on: false, n: "Халаах" });
      },
      onParam(k) { if (k !== "auto") { if (on || t > 0) X.note("Шинэ нөхцөл — туршилтыг эхнээс эхлүүллээ"); this.reset(); } },
      onAction(k) {
        if (k === "heat") toggle();
        else if (k === "test") { if (flashT != null) return X.note("Гал авалцсан — туршилт дууссан", true); test(); }
        else if (k === "rec") X.row([+(t / 60).toFixed(2), +T.toFixed(1), "—"]);
      },
      tick(dt) {
        const h = dt * SP; an += dt;
        if (on) { T += +X.p.rate / 60 * h; t += h; if (T > Math.min(330, fpo + 40)) { on = false; X.act("heat", { on: false, n: "Халаах" }); X.note("Дээж хэт халлаа — туршилтын дөлөөр шалгаагүй байна, зогсоолоо", true); } }
        if (on && X.p.auto && dip == null && flashT == null && T >= next) { next += 2; test(); }
        else if (!X.p.auto) while (next <= T) next += 2;
        if (dip != null) { dip += dt / 1.2; if (!tested && dip >= 0.5) { tested = true; check(); } if (dip >= 1) dip = null; }
        const dk = dip != null ? Math.sin(Math.PI * dip) : 0;
        arm.rotation.x = -0.75 * dk; shut.position.x = 0.17 * dk;
        if (on && dip == null) knob.rotation.y += dt * 12;
        fl.scale.set(1, 0.85 + 0.2 * Math.sin(an * 27) + 0.1 * Math.sin(an * 41), 1);
        if (flashA > 0) { flashA = Math.max(0, flashA - dt / 0.8); fball.scale.setScalar(0.3 + (1 - flashA) * 1.3); fball.material.opacity = flashA * 0.9; }
        fball.visible = flashA > 0;
        lamp.material = on ? lOn : lOff;
        if (on && t - last >= 3) { last = t; X.plot(0, +(t / 60).toFixed(2), +T.toFixed(1)); }
        th.set(T / 300);
        if ((scr += dt) > 0.12) { scr = 0; base.scr.set([`T ${T.toFixed(1)} °C`, `${X.p.rate} °C/мин ${on ? "▲" : "■"}`]); baro.scr.set(`${(+X.p.pres).toFixed(1)} кПа`); lblT.set(`T = ${T.toFixed(1)} °C`); }
      },
      read: () => [["Температур", T.toFixed(1), "°C"], ["Хугацаа", mmss(t), "мин:с"], ["Дараагийн туршилт", flashT != null ? "—" : next.toFixed(0), flashT != null ? "" : "°C"], ["Гал авалцсан", flashT != null ? flashT.toFixed(0) : "—", flashT != null ? "°C" : ""], ["Засвартай T_c", flashT != null ? (Math.round(corr(flashT) * 2) / 2).toFixed(1) : "—", flashT != null ? "°C" : ""]],
      busy: () => on || dip != null,
      snap: () => ({ T, t, on, flashT, next, fpo }),
      // T, next — мужид: tick-ийн «while (next <= T) next += 2» нь −1e20 г.м. утгад (next + 2 === next) төгсгөлгүй болно
      load(s) { if (!s) return; T = sNum(s.T, -50, 400, T); t = sNum(s.t, 0, 1e7, t); on = !!s.on; flashT = s.flashT == null ? null : sNum(s.flashT, -50, 400); next = sNum(s.next, -50, 400, next); fpo = sNum(s.fpo, -50, 400, fpo); last = t; X.act("heat", { on, n: on ? "Зогсоох" : "Халаах" }); },
    };
  }

  /* ---------------- cond — Фурьегийн хууль: шугаман дулаан дамжуулалт (HT11 маягийн) ---------------- */
  function cond(X) {
    const MAT = { cu: ["Зэс", 401, "#c8743a", 40], al: ["Хөнгөн цагаан", 237, "#c9ced6", 50], st: ["Нүүрстөрөгчит ган", 50, "#8a9099", 110], gr: ["Боржин чулуу", 2.8, "#9b8f86", 260] };
    const KB = 121, A = Math.PI * 0.0125 ** 2, PER = Math.PI * 0.025, N = 55, DX = 0.002, TW = 15, TA = 22, RC = 1.5e-5, GW = 15, SP = 20;
    const TC = [5, 20, 35, 45, 55, 65, 75, 90, 105];
    const S = 0.026, x0 = -2.6, ry = 1.5, rz = 0.4, rr = 0.325, WX = (mm) => x0 + mm * S;
    const brass = X.mat("#b8913a", { m: 0.8, r: 0.3 }), specM = own(X, MAT.al[2], { m: 0.8, r: 0.3 });
    const seg = (a, b, m, rad = rr) => { const c = X.cyl(rad, rad, (b - a) * S, m, { seg: 32 }); c.rotation.z = -Math.PI / 2; return X.add(c, WX(a), ry, rz); };
    X.tag(seg(0, 40, brass), "Халаах гуулин хэсэг (T₁–T₃), k = 121 Вт/м·К");
    const specMesh = seg(40, 70, specM); X.tag(specMesh, "Солигддог дээж (30 мм, Ø25 мм)");
    X.tag(seg(70, 110, brass), "Хөргөх гуулин хэсэг (T₇–T₉)");
    const heatM = new X.T.MeshStandardMaterial({ color: X.col("#3f1d1d"), emissive: X.col("#ff3b1f"), emissiveIntensity: 0, roughness: 0.5 });
    X.tag(seg(-20, 3, heatM, rr * 1.32), "Цахилгаан халаагч (0–40 Вт) — дарж асаах/унтраах", () => toggle());
    X.tag(seg(94, 118, X.mat("#475569", { m: 0.6, r: 0.35 }), rr * 1.3), "Усан хөргөлтийн хүрэм (15 °C)");
    const fcv = document.createElement("canvas"); fcv.width = 8; fcv.height = 128; const fctx = fcv.getContext("2d"); const ftex = new X.T.CanvasTexture(fcv); ftex.encoding = X.T.sRGBEncoding;
    const over = seg(0, 110, new X.T.MeshBasicMaterial({ map: ftex, toneMapped: false }), rr * 1.03); over.visible = false;
    const ins = seg(-2, 112, X.mat("#f8fafc", { op: 0.42, r: 0.9, side: 2 }), rr * 1.75); X.tag(ins, "Дулаан тусгаарлагч бүрээс");
    TC.forEach((x) => X.add(X.cyl(0.025, 0.025, 0.47, "#facc15", { m: 0.4 }), WX(x), ry + rr - 0.02, rz));
    X.add(X.rbox(3.9, 0.12, 1.3, 0.05, "#334155", { r: 0.5 }), WX(50), 0, rz);
    X.add(X.box(0.32, ry - rr * 1.32 - 0.12, 0.6, "#475569"), WX(-9), 0.12, rz); X.add(X.box(0.32, ry - rr * 1.3 - 0.12, 0.6, "#475569"), WX(106), 0.12, rz);
    X.tube([[WX(104), ry - 0.1, rz - 0.42], [WX(108), 0.9, rz - 1.1], [WX(110), 0.12, rz - 1.7], [0.9, 0.08, -2.4]], 0.04, "#3b82f6");
    X.tube([[WX(112), ry - 0.1, rz - 0.42], [WX(116), 0.9, rz - 1.0], [WX(120), 0.12, rz - 1.5], [1.4, 0.08, -2.3]], 0.04, "#60a5fa");
    X.tag(X.add(X.rbox(0.9, 0.5, 0.5, 0.06, "#cbd5e1", { m: 0.5 }), 1.2, 0, -2.5), "Хөргөх усны хангамж");
    const dev = X.device({ w: 2.4, h: 1.5, d: 1.7, label: "9 сувагт термометр", labelY: 0.24, screen: { w: 2.04, h: 0.86, y: 0.98, px: 440 }, knobs: [[-0.9, 0.3]] });
    X.add(dev.g, 2.9, 0, -0.5, -0.4); X.tag(dev.g, "Термопарын хэмжүүр (K төрөл, 0.1 °C)");
    TC.forEach((x, j) => X.wire([WX(x), ry + rr + 0.45, rz], [2.05 + j * 0.06, 1.25, -0.1 + j * 0.03], j < 3 ? "#ef4444" : j < 6 ? "#a855f7" : "#3b82f6", { sag: 0.35, r: 0.015 }));
    const bar = X.screen(2.0, 0.3, { px: 400, bg: "#0b1324" }); bar.mesh.position.set(WX(55), 2.55, rz - 0.1); X.g.add(bar.mesh); bar.mesh.visible = false;
    X.label("Дээж", [WX(55), ry + 0.75, rz]); const lblQ = X.label("", [WX(-10), ry + 0.9, rz], { cls: "big" });

    let on = false, Qe = 0, lim = false, steadyF = false, resKey = "", scr = 0, pl = 0, nzT = 0;
    const Tss = new Float64Array(N), cur = new Float64Array(N), nz = new Float64Array(9), v = new Float64Array(9);
    const kOf = (i) => { const x = 1 + 2 * i; return x < 40 || x > 70 ? KB : MAT[X.p.mat][1]; };
    const G = (i) => 1 / (DX / (2 * kOf(i) * A) + DX / (2 * kOf(i + 1) * A) + (i === 19 || i === 34 ? RC / A : 0));
    const a = new Float64Array(N), b = new Float64Array(N), c = new Float64Array(N), d = new Float64Array(N), T0 = new Float64Array(N), T1 = new Float64Array(N);
    function solve(Q, out) {
      const g = (X.p.ins ? 0.5 : 9) * PER * DX;
      for (let i = 0; i < N; i++) { const Gl = i > 0 ? G(i - 1) : 0, Gr = i < N - 1 ? G(i) : 0, ge = i === N - 1 ? GW : 0; a[i] = Gl; c[i] = Gr; b[i] = -(Gl + Gr + g + ge); d[i] = -((i === 0 ? Q : 0) + g * TA + ge * TW); }
      for (let i = 1; i < N; i++) { const m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; d[i] -= m * d[i - 1]; }
      out[N - 1] = d[N - 1] / b[N - 1]; for (let i = N - 2; i >= 0; i--) out[i] = (d[i] - c[i] * out[i + 1]) / b[i];
    }
    function steady() {
      solve(0, T0); solve(1, T1); let qmax = 1e9;
      for (let i = 0; i < N; i++) { const s = T1[i] - T0[i]; if (s > 1e-9) qmax = Math.min(qmax, (150 - T0[i]) / s); }
      Qe = on ? Math.min(X.p.Q, qmax) : 0; const was = lim; lim = on && X.p.Q > qmax + 1e-9;
      if (lim && !was) X.note(`Халаагчийн хамгаалалт: 150 °C хязгаар — чадлыг ${Qe.toFixed(1)} Вт болгож бууруулав`, true);
      for (let i = 0; i < N; i++) Tss[i] = T0[i] + Qe * (T1[i] - T0[i]);
    }
    const at = (x) => { const f = (x - 1) / 2, i = Math.min(N - 2, Math.floor(f)); return cur[i] + (cur[i + 1] - cur[i]) * (f - i); };
    const kMeas = () => { const dT = v[3] - v[5]; return Qe > 0 && dT > 0.05 ? Qe * 0.02 / (A * dT) : null; };
    function toggle() { on = !on; X.act("heat", { on, n: on ? "Халаагч унтраах" : "Халаагч асаах" }); steady(); if (on) X.step(1); X.sync(); }
    function report() {
      const M = MAT[X.p.mat], dT = v[3] - v[5], k = kMeas(), Qh = KB * A * (v[0] - v[2]) / 0.03, Qc = KB * A * (v[6] - v[8]) / 0.03, k2 = (Qh + Qc) / 2 * 0.02 / (A * dT);
      X.result(`Тогтворжсон: ΔT = T₄ − T₆ = <b>${dT.toFixed(2)} К</b> (Δx = 20 мм), Q = ${Qe.toFixed(1)} Вт, A = 4.91·10⁻⁴ м² → k = Q·Δx/(A·ΔT) = <b>${k.toFixed(k < 10 ? 2 : 0)} Вт/м·К</b> (лавлах ${M[1]}, зөрүү ${pct(k, M[1])}). Гуулин хэсгээр урсах дулаан: Q<sub>халуун</sub> = ${Qh.toFixed(1)} Вт, Q<sub>хүйтэн</sub> = ${Qc.toFixed(1)} Вт → k<sub>засвар</sub> = ${k2.toFixed(k2 < 10 ? 2 : 0)} Вт/м·К.${X.p.ins ? "" : " ⚠️ Тусгаарлагчгүй тул хажуугийн гадаргуугаар дулаан алдагдаж, халаагчийн чадлаар тооцсон k хэт их гарсан."}`);
      X.step(4); if (!X.p.ins) X.step(5); X.sync();
    }
    function paint() {
      let hi = 40; for (let i = 0; i < N; i++) hi = Math.max(hi, cur[i]);
      for (let j = 0; j < 128; j++) { const x = 110 * (1 - (j + 0.5) / 128); fctx.fillStyle = fcol((at(Math.max(1, Math.min(109, x))) - 15) / (hi - 15)); fctx.fillRect(0, j, 8, 1); }
      ftex.needsUpdate = true;
      bar.set((g2, W, H) => { const gr = g2.createLinearGradient(W * 0.18, 0, W * 0.82, 0); for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, fcol(i / 8)); g2.fillStyle = gr; g2.fillRect(W * 0.18, H * 0.2, W * 0.64, H * 0.6);
        g2.fillStyle = "#e2e8f0"; g2.font = `700 ${H * 0.42}px Manrope, sans-serif`; g2.textBaseline = "middle"; g2.textAlign = "right"; g2.fillText("15 °C", W * 0.16, H / 2); g2.textAlign = "left"; g2.fillText(`${hi.toFixed(0)} °C`, W * 0.84, H / 2); });
    }
    return {
      title: "Дулаан дамжуулалт — Фурьегийн хууль (шугаман саваа)",
      goal: "Халаагч ба хөргөгчийн хооронд хавчуулсан дээжийн тогтвортой температурын градиентыг 9 термопараар хэмжиж, Фурьегийн хуулиар дулаан дамжуулалтын коэффициент k-г тодорхойлох, тусгаарлалтын нөлөөг үнэлэх.",
      kit: ["Шугаман дулаан дамжуулалтын төхөөрөмж (HT11 маягийн): халаах ба хөргөх гуулин хэсэг", "Солигддог дээж Ø25×30 мм: Cu, Al, ган, боржин", "Цахилгаан халаагч 0–40 Вт, ваттметр", "K төрлийн термопар ×9, 9 сувагт хэмжүүр", "Хөргөх ус (15 °C)", "Дулаан дамжуулах зуурмаг, тусгаарлагч бүрээс"],
      theory: "<p>Фурьегийн хууль: <b>Q = −k·A·dT/dx</b>. Тогтвортой төлөвт тусгаарлагдсан саваагаар урсах дулаан хэсэг бүрт ижил тул градиент нь k-тай урвуу хамааралтай.</p><p>Дээжийн хоёр термопараас: <b>k = Q·Δx / (A·ΔT)</b>, A = πd²/4 = 4.91·10⁻⁴ м² (d = 25 мм).</p><p>Лавлах (Вт/м·К): Cu 401, Al 237, ган 50, боржин 2.8. Металл — чөлөөт электроноор, чулуу — торын хэлбэлзлээр (фонон) дулаан дамжуулна.</p><p>Тусгаарлагчгүй бол хажуугийн гадаргуугаар Q<sub>алд</sub> = h·P·∫(T − T<sub>орч</sub>)dx алдагдана — профиль муруйж, хэмжилт алдаатай болно. Гуулин хэсгүүдийн градиентаар (k<sub>гуулин</sub> = 121) бодит урсгалыг шалгана.</p>",
      safety: "Халаагч 150 °C хүртэл халдаг — тусгаарлагчийг халуун үед бүү хөндөөрэй. Хөргөх усыг асаахаас өмнө халаагчийг бүү асаа.",
      steps: ["Дээжийг халаах ба хөргөх хэсгийн хооронд дулаан дамжуулах зуурмагтай хавчина (бэлэн)", "Хөргөх усыг нээж, халаагчийг асааж чадлыг тохируулна", "Температурууд тогтворжих хүртэл хүлээнэ (dT/dt ≈ 0)", "9 термопарын заалтыг бүртгэж, T(x) профиль байгуулна", "Дээжийн градиентаас k = Q·Δx/(A·ΔT)-г тооцоолно", "Тусгаарлагчгүй үеийн алдааг харьцуулж дүгнэнэ"],
      params: [{ k: "mat", n: "Дээжийн материал", opts: Object.entries(MAT).map(([k, m]) => [k, `${m[0]} (k = ${m[1]})`]), v: "al" }, { k: "Q", n: "Халаагчийн чадал", u: "Вт", min: 1, max: 40, step: 0.5, v: 10 },
        { k: "ins", n: "Дулаан тусгаарлагч бүрээс", bool: true, v: true }, { k: "cam", n: "Дулааны камер (хуурмаг өнгө)", bool: true, v: false }],
      actions: [{ k: "heat", n: "Халаагч асаах", icon: "fire", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: "x, мм", y: "T, °C", type: "both", xr: [0, 110], lines: [{ x: 40, n: "дээж", c: "#7c3aed" }, { x: 70, c: "#7c3aed" }] },
      cols: ["Материал", "Q, Вт", "T₄, °C", "T₆, °C", "ΔT, К", "k, Вт/м·К"],
      view: { pos: [0.4, 4.8, 9.6], target: [-0.4, 1.3, 0] },
      reset() { on = false; lim = false; steadyF = false; resKey = ""; specM.color.copy(X.col(MAT[X.p.mat][2])); specM.metalness = X.p.mat === "gr" ? 0 : 0.8; steady(); cur.set(Tss); X.plotClear(); X.result(null); X.step(0); this.onParam("ins"); },
      onParam(k) {
        if (k === "mat") { const M = MAT[X.p.mat]; specM.color.copy(X.col(M[2])); specM.metalness = X.p.mat === "gr" ? 0 : 0.8; specM.roughness = X.p.mat === "gr" ? 0.85 : 0.3; }
        ins.visible = !!X.p.ins; over.visible = bar.mesh.visible = !!X.p.cam;
        steady(); steadyF = false;
      },
      onAction(k) {
        if (k === "heat") toggle();
        else if (k === "rec") { const km = kMeas(); X.row([MAT[X.p.mat][0], +Qe.toFixed(1), +v[3].toFixed(2), +v[5].toFixed(2), +(v[3] - v[5]).toFixed(2), km ? +km.toFixed(km < 10 ? 2 : 0) : "—"]); X.step(3); }
      },
      tick(dt) {
        const tau = MAT[X.p.mat][3], kk = 1 - Math.exp(-dt * SP / tau); let mx = 0;
        for (let i = 0; i < N; i++) { const dd = Tss[i] - cur[i]; cur[i] += dd * kk; mx = Math.max(mx, Math.abs(dd)); }
        if ((nzT += dt) > 0.5) { nzT = 0; for (let j = 0; j < 9; j++) nz[j] = X.noise(0.04); }
        for (let j = 0; j < 9; j++) v[j] = at(TC[j]) + nz[j];
        const st = on && Qe > 0 && mx < 0.12;
        if (st && !steadyF) X.step(2);
        steadyF = st;
        const key = X.p.mat + "|" + Qe.toFixed(1) + "|" + X.p.ins;
        if (st && key !== resKey) { resKey = key; report(); }
        heatM.emissiveIntensity = on ? 0.3 + 1.8 * Qe / 40 : 0;
        if ((pl += dt) > 0.25) { pl = 0; X.plotSet(0, TC.map((x, j) => [x, +v[j].toFixed(2)])); if (X.p.cam) paint(); }
        if ((scr += dt) > 0.15) { scr = 0; dev.scr.set((g2, W, H) => { g2.fillStyle = "#7dffb2"; g2.font = `700 ${H / 6}px ui-monospace, Consolas, monospace`; g2.textAlign = "left"; g2.textBaseline = "middle";
          for (let j = 0; j < 9; j++) g2.fillText(`T${j + 1} ${v[j].toFixed(1)}`, W * 0.03 + (j % 3) * W * 0.33, H * 0.17 + Math.floor(j / 3) * H * 0.24);
          g2.fillStyle = "#fde68a"; g2.fillText(`Q ${Qe.toFixed(1)} Вт ${on ? (st ? "ТОГТВОРТОЙ" : "…") : "УНТАРСАН"}`, W * 0.03, H * 0.88); }); lblQ.set(on ? `Q = ${Qe.toFixed(1)} Вт` : "Халаагч унтарсан"); }
      },
      read: () => { const km = kMeas(); return [["Q (халаагч)", Qe.toFixed(1), "Вт"], ["T₁ / T₉", `${v[0].toFixed(1)} / ${v[8].toFixed(1)}`, "°C"], ["ΔT₄₋₆ (20 мм)", (v[3] - v[5]).toFixed(2), "К"], ["Төлөв", !on ? "халаагч унтарсан" : steadyF ? "тогтворжсон" : "тогтворжиж байна…"], ["k = QΔx/(AΔT)", km ? km.toFixed(km < 10 ? 2 : 0) : "—", km ? "Вт/м·К" : ""]]; },
      busy: () => on && !steadyF,
      snap: () => ({ on }),
      load(s) { if (!s) return; on = !!s.on; X.act("heat", { on, n: on ? "Халаагч унтраах" : "Халаагч асаах" }); steady(); },
    };
  }
  /* ---------------- furnace — ISO 834 галд тэсвэрлэлтийн зуух ---------------- */
  function furnace(X) {
    const MT = {
      conc: { n: "Бетон хавтан", k: (T) => Math.max(0.55, 1.36 - 0.136 * T / 100 + 0.0057 * (T / 100) ** 2), kmax: 1.36, rho: 2300, cp: 900, wl: 1, Tw: 110, d: 100, col: "#b9b8b0" },
      gyp: { n: "Гипс хавтан (галд тэсвэртэй)", k: (T) => (T < 300 ? 0.25 : 0.25 + 0.0004 * (T - 300)), kmax: 0.6, rho: 750, cp: 950, wl: 1, Lb: 450e3, Tw: 125, d: 25, col: "#efece4" },
      brick: { n: "Шавар тоосгон хана", k: (T) => 0.75 + 0.0003 * T, kmax: 1.1, rho: 1800, cp: 840, wl: 1, Tw: 105, d: 120, col: "#b5523b" },
      steel: { n: "Ган хавтан (тусгаарлалтгүй)", k: () => 45, kmax: 54, rho: 7850, cp: 600, wl: 0, Tw: 100, d: 5, col: "#7d848d" },
      wool: { n: "Эрдэс хөвөн хавтан", k: (T) => 0.037 + 1.6e-4 * T + 1.5e-7 * T * T, kmax: 0.3, rho: 120, cp: 840, wl: 0, Tw: 100, d: 100, col: "#d9c27a" },
    };
    const SP = 3, CLS = [240, 180, 120, 90, 60, 45, 30, 20, 15];
    const iso = (m) => 20 + 345 * Math.log10(8 * m + 1);
    const fx = -0.9, fz = -1.4, F0 = -0.2;
    X.tag(X.add(X.rbox(4.8, 3.4, 2.4, 0.08, X.mat("#9c4f2e", { r: 0.95 })), fx, 0, fz), "Галын зуух (галд тэсвэртэй тоосго, хийн шатаагчтай)");
    const glowM = new X.T.MeshStandardMaterial({ color: X.col("#2a0a05"), emissive: X.col("#ff6a00"), emissiveIntensity: 0, roughness: 0.9 });
    const win = X.add(X.box(0.05, 0.8, 0.7, glowM), fx - 2.43, 1.4, fz); X.tag(win, "Харах цонх (зуухны дотор)");
    [[1.6, 0], [2.4, -0.6]].forEach(([y, dz]) => { const p = X.add(X.cyl(0.12, 0.12, 0.06, glowM), fx + 2.4, y, fz + dz); p.rotation.z = Math.PI / 2; });
    X.add(X.cyl(0.26, 0.32, 1.7, "#57534e", { m: 0.3 }), fx + 1.6, 3.4, fz - 0.6);
    const smoke = X.bubbles({ x: fx + 1.6, z: fz - 0.6, r: 0.12, y0: 5.1, y1: 7.2, size: 0.14, n: 16, speed: 0.45, color: "#9ca3af" });
    X.tube([[fx - 3.6, 0.1, fz + 0.9], [fx - 3.3, 0.9, fz + 0.4], [fx - 2.9, 1.0, fz], [fx - 2.4, 1.0, fz]], 0.06, "#facc15");
    X.tube([[fx - 3.6, 0.1, fz + 0.9], [fx - 3.4, 2.2, fz + 0.2], [fx - 2.9, 2.4, fz - 0.6], [fx - 2.4, 2.4, fz - 0.6]], 0.06, "#facc15");
    X.tag(X.add(X.cyl(0.16, 0.16, 0.1, "#dc2626"), fx - 3.6, 0.6, fz + 0.9), "Хийн хавхлага (пропан)");
    const panelM = new X.T.MeshStandardMaterial({ color: X.col(MT.conc.col), roughness: 0.85, emissive: X.col("#ff2a00"), emissiveIntensity: 0 });
    const panel = X.add(X.box(3.0, 2.4, 1, panelM), fx, 0.5, F0 + 0.5); X.tag(panel, "Туршилтын хавтан — нэг тал нь галд, нөгөө тал нь өрөөнд");
    const fr = X.mat("#334155", { m: 0.6, r: 0.4 }), frames = [X.box(3.4, 0.2, 1, fr), X.box(3.4, 0.2, 1, fr), X.box(0.2, 2.4, 1, fr), X.box(0.2, 2.4, 1, fr)];
    [[fx, 0.3], [fx, 2.9], [fx - 1.6, 0.5], [fx + 1.6, 0.5]].forEach(([x, y], i) => X.add(frames[i], x, y, F0 + 0.5));
    const face = new X.T.Group(); X.g.add(face);
    [[0, 1.7], [-0.75, 1.1], [0.75, 1.1], [-0.75, 2.3], [0.75, 2.3]].forEach(([x, y]) => { const p = X.cyl(0.09, 0.09, 0.02, "#e5e7eb"); p.rotation.x = Math.PI / 2; p.position.set(fx + x, y, 0.01); face.add(p); });
    X.tag(face.children[0], "Ар талын термопар (5 ширхэг, дундаж ба цэгийн)");
    const log = X.device({ w: 2.2, h: 1.4, d: 1.5, label: "Өгөгдөл бүртгэгч", labelY: 0.22, screen: { w: 1.85, h: 0.72, y: 0.92, px: 380 } });
    X.add(log.g, 3.3, 0, 0.9, -0.5); X.tag(log.g, "Термопарын өгөгдөл бүртгэгч");
    X.wire([fx + 1.75, 1.0, F0 + 0.1], [2.6, 0.8, 1.1], "#1f2937", { sag: 0.5 });
    X.label("ISO 834 галын зуух", [fx, 3.9, fz]); const lblT = X.label("", [fx + 2.4, 3.4, 0.3], { cls: "big" });

    let on, tm, Tn, nT, dx, lump, failT, stopT, last, scr = 0, an = 0, fl = 0;
    const M = () => MT[X.p.mat];
    const cpE = (T) => { const m = M(); return m.cp + ((m.wl ? X.p.w / 100 * 2.26e6 : 0) + (m.Lb || 0)) * gN(T, m.Tw, 14); };
    function grid() {
      const m = M(), L = X.p.d / 1000, dxMin = Math.sqrt(0.3 * m.kmax / (0.4 * m.rho * m.cp));
      let n = Math.max(1, Math.min(14, Math.floor(L / dxMin) + 1)); lump = n < 3; if (lump) n = 1;
      dx = lump ? L : L / (n - 1); Tn = new Float64Array(n).fill(20); nT = new Float64Array(n);
      const D = Math.max(0.06, X.p.d / 100);
      panel.scale.z = D; panel.position.z = F0 + D / 2; frames.forEach((f) => { f.scale.z = D + 0.1; f.position.z = F0 + D / 2; }); face.position.z = F0 + D;
      panelM.color.copy(X.col(m.col));
    }
    const qin = (Tf, T) => 25 * (Tf - T) + 0.7 * SBC * ((Tf + 273) ** 4 - (T + 273) ** 4);
    const qout = (T) => 4 * (T - 20) + 0.8 * SBC * ((T + 273) ** 4 - 293 ** 4);
    function step(h) {
      const m = M(), N = Tn.length; let rem = h;
      while (rem > 1e-9) {
        const Tf = iso(tm), hf = 25 + 2.8 * SBC * (Tf + 273) ** 3; let dt;
        if (lump) { const C = m.rho * cpE(Tn[0]) * dx; dt = Math.min(rem, 0.4 * C / (hf + 15)); Tn[0] += (qin(Tf, Tn[0]) - qout(Tn[0])) * dt / C; }
        else {
          let dmin = 1e9;
          for (let i = 0; i < N; i++) { const C = m.rho * cpE(Tn[i]) * dx * (i === 0 || i === N - 1 ? 0.5 : 1), Gs = (i > 0 ? m.k(Tn[i]) / dx : 0) + (i < N - 1 ? m.k(Tn[i]) / dx : 0) + (i === 0 ? hf : 0) + (i === N - 1 ? 15 : 0); dmin = Math.min(dmin, C / Gs); }
          dt = Math.min(rem, 0.45 * dmin);
          for (let i = 0; i < N; i++) {
            const C = m.rho * cpE(Tn[i]) * dx * (i === 0 || i === N - 1 ? 0.5 : 1); let q = 0;
            if (i > 0) q += m.k((Tn[i - 1] + Tn[i]) / 2) / dx * (Tn[i - 1] - Tn[i]);
            if (i < N - 1) q += m.k((Tn[i + 1] + Tn[i]) / 2) / dx * (Tn[i + 1] - Tn[i]);
            if (i === 0) q += qin(Tf, Tn[0]);
            if (i === N - 1) q -= qout(Tn[i]);
            nT[i] = Tn[i] + q * dt / C;
          }
          Tn.set(nT);
        }
        rem -= dt; tm += dt / 60;
      }
    }
    const Tun = () => Tn[Tn.length - 1];
    function finish(ok) {
      const m = M(), c = CLS.find((x) => x <= failT), wet = (m.wl && X.p.w > 0) || m.Lb;
      X.result(ok ? `240 минутын турш ар талын өсөлт +140 К хүрсэнгүй (ΔT = ${(Tun() - 20).toFixed(0)} К) → <b>EI 240</b> ба түүнээс дээш (${m.n}, ${X.p.d} мм).`
        : `Ар талын температурын өсөлт <b>${failT.toFixed(1)} мин</b>-д +140 К-ийн шалгуурыг давлаа → дулаан тусгаарлах чадвар <b>${c ? "EI " + c : "EI 15-аас бага"}</b> (${m.n}, ${X.p.d} мм).${wet ? " Ар талын T ≈100 °C орчим удаан тогтсон нь чийг/талст усны ууршилтад зарцуулсан далд дулааны нөлөө." : ""}${X.p.mat === "steel" ? " Ган дулааныг маш сайн дамжуулдаг тул тусгаарлалтгүй ган хавтан хэдхэн минутад шалгуур давна — бүрээс (будаг, хавтан) заавал хэрэгтэй." : ""} 1D загвар: бүрэн бүтэн байдал (E — цууралт, дөл нэвтрэх)-ыг тооцоогүй.`);
      X.step(4); X.step(5); X.sync();
    }
    function vis(dt) {
      const Tf = tm > 0 ? iso(tm) : 20, [hx, f] = bb(Tf);
      fl = on ? 0.85 + 0.15 * Math.sin(an * 17) * Math.sin(an * 5.3) : 1;
      glowM.emissive.copy(X.col(hx)); glowM.emissiveIntensity = (tm > 0 ? 0.3 + 1.7 * f : 0) * fl;
      const tb = Tun(), [ph, pf] = bb(tb); panelM.emissive.copy(X.col(ph)); panelM.emissiveIntensity = tb > 450 ? 1.4 * pf : 0;
      smoke.set(on ? 0.7 : 0);
    }
    return {
      title: "Галд тэсвэрлэлт — ISO 834 стандарт галын муруй",
      goal: "Барилгын бүтээцийн хавтанг ISO 834 стандарт галын муруйгаар халааж, ар талын температурын өсөлтөөр дулаан тусгаарлах чадвар (I) алдагдах хугацааг тодорхойлж, галд тэсвэрлэх ангилал (EI 30…240) тогтоох.",
      kit: ["Галын туршилтын зуух (хийн шатаагч, 1100 °C хүртэл)", "Туршилтын хавтан (3×2.4 м-ийн загвар)", "Зуухны хавтгай термопарууд", "Ар талын K төрлийн термопар ×5", "Өгөгдөл бүртгэгч"],
      theory: "<p>Стандарт галын муруй (ISO 834 / EN 1363-1): <b>T = 20 + 345·lg(8t + 1)</b>, t — минут. 30 мин-д 842 °C, 60 мин-д 945 °C, 120 мин-д 1049 °C.</p><p>Хавтангаар дамжих дулаан нь тогтворгүй дамжуулалтын тэгшитгэл: <b>ρc·∂T/∂t = ∂/∂x(k·∂T/∂x)</b>; галын тал конвекц (25 Вт/м²К) + цацраг (εσ(T<sub>f</sub>⁴ − T⁴)), ар тал ~4 Вт/м²К + цацраг. Чийг, гипсийн талст ус ~100–130 °C-д ууршихдаа их хэмжээний далд дулаан шингээнэ (c<sub>эфф</sub> огцом өснө).</p><p>Шалгуур: ар талын <b>дундаж өсөлт ΔT > 140 К</b> (эсвэл аль нэг цэг > 180 К) болмогц тусгаарлах чадвар (I) алдагдана. Ангилал: EI 15, 30, 45, 60, 90, 120, 180, 240.</p>",
      safety: "Зуух 1000 °C-аас дээш халдаг — хамгаалалтын хувцас, нүүрний халхавч зүүнэ. Хийн алдагдал мэдрэгч, яндангийн татах систем ажиллаж байх ёстой. Туршилтын үеэр хавтангийн урд талд зогсохгүй.",
      steps: ["Хавтанг зуухны нүүрэнд бэхэлж, ар талд 5 термопар наана", "Зуухны термопарыг шалгаж, бүртгэгчийг асаана", "Шатаагчийг асааж ISO 834 муруйг дагуулна", "Ар талын температурыг тасралтгүй бүртгэнэ", "Ар талын өсөлт 140 К давах хугацааг тэмдэглэнэ", "Галд тэсвэрлэх ангиллыг (EI) тогтооно"],
      params: [{ k: "mat", n: "Бүтээц", opts: Object.entries(MT).map(([k, v]) => [k, v.n]), v: "conc" }, { k: "d", n: "Зузаан", u: "мм", min: 5, max: 250, step: 5, v: 100 }, { k: "w", n: "Чийгийн агууламж", u: "%", min: 0, max: 5, step: 0.5, v: 3 }],
      actions: [{ k: "fire", n: "Гал асаах", icon: "fire", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: "t, мин", y: "T, °C", type: "line", yr: [0, 1150], series: [{ n: "ISO 834 зуух", c: "#ef4444" }, { n: "Галын тал", c: "#f59e0b" }, { n: "Ар тал", c: "#2563eb" }], lines: [{ y: 160, n: "Шалгуур T₀ + 140 К", c: "#0f172a" }] },
      cols: ["t, мин", "T зуух, °C", "Галын тал, °C", "Ар тал, °C", "ΔT ар тал, К"],
      view: { pos: [3.6, 4.4, 11.2], target: [-0.3, 1.7, -0.4] },
      reset() { on = false; tm = 0; failT = null; stopT = null; last = -1e9; grid(); X.plotClear(); X.result(null); X.step(0); X.step(1); X.act("fire", { on: false, n: "Гал асаах" }); vis(0); },
      onParam(k) { if (k === "mat") X.setParam("d", M().d); if (tm > 0) X.note("Шинэ бүтээц — туршилтыг эхнээс эхлүүллээ"); this.reset(); },
      onAction(k) {
        if (k === "fire") { if (stopT != null) return X.note("Туршилт дууссан — «Эхнээс» дарна уу", true); on = !on; X.act("fire", { on, n: on ? "Түр зогсоох" : "Гал асаах" }); if (on) X.step(2); X.sync(); }
        else if (k === "rec") X.row([+tm.toFixed(1), +iso(tm).toFixed(0), +Tn[0].toFixed(0), +Tun().toFixed(1), +(Tun() - 20).toFixed(1)]);
      },
      tick(dt) {
        an += dt;
        if (on) {
          step(dt * SP * 60);
          if (tm - last >= 1) { last = tm; const x = +tm.toFixed(1); X.plot(0, x, +iso(tm).toFixed(0)); X.plot(1, x, +Tn[0].toFixed(0)); X.plot(2, x, +Tun().toFixed(1)); X.step(3); }
          if (failT == null && Tun() - 20 > 140) { failT = tm; finish(false); }
          if ((failT != null && tm > failT + 10) || tm >= 240) { on = false; stopT = tm; X.act("fire", { on: false, n: "Дууссан" }); if (failT == null) { failT = 240; finish(true); } }
        }
        vis(dt);
        if ((scr += dt) > 0.15) { scr = 0; log.scr.set([`t ${tm.toFixed(1)} мин`, `зуух ${iso(tm).toFixed(0)} °C`, `ар ${Tun().toFixed(1)} °C`]); lblT.set(`T зуух = ${(tm > 0 ? iso(tm) : 20).toFixed(0)} °C`); }
      },
      read: () => [["Хугацаа", tm.toFixed(1), "мин"], ["Зуух (ISO 834)", (tm > 0 ? iso(tm) : 20).toFixed(0), "°C"], ["Галын тал", Tn[0].toFixed(0), "°C"], ["Ар тал", Tun().toFixed(1), "°C"], ["ΔT ар тал", (Tun() - 20).toFixed(1), "К (≤140)"]],
      busy: () => on,
      snap: () => ({ on, tm, Tn: Array.from(Tn, (v) => +v.toFixed(2)), failT, stopT }),
      // tm, Tn — тоо, мужид (тэгээс хол Tn-д step()-ийн dt өчүүхэн болж while удаан эргэнэ; мөр tm-д += залгана)
      load(s) { if (!s) return; on = !!s.on; tm = sNum(s.tm, 0, 300, tm); failT = s.failT == null ? null : sNum(s.failT, 0, 300); stopT = s.stopT == null ? null : sNum(s.stopT, 0, 300);
        if (Array.isArray(s.Tn) && s.Tn.length === Tn.length) Tn.set(s.Tn.map((v) => sNum(v, -50, 1500, 20))); last = tm; X.act("fire", { on, n: on ? "Түр зогсоох" : stopT != null ? "Дууссан" : "Гал асаах" }); },
    };
  }

  /* ---------------- cool — Ньютоны хөргөлт, тусгаарлагч ба дулаан хуримтлуур ---------------- */
  function cool(X, sub) {
    if (sub === "house") return house(X);
    const SETS = {
      ins: { n: "Тусгаарлагч материал", cups: [["Бүрхүүлгүй", 0.42, "w", null], ["Тугалган цаас", 0.33, "w", "foil"], ["Хөөсөнцөр (EPS 2 см)", 0.12, "w", "eps"], ["Эсгий (1 см)", 0.17, "w", "felt"]] },
      store: { n: "Дулаан хуримтлуур", cups: [["Ус", 0.6, "w", "jk"], ["Элс", 0.6, "sand", "jk"], ["Парафин (PCM)", 0.6, "par", "jk"], ["Na-ацетат·3H₂O", 0.6, "naac", "jk"]] },
    };
    const SUB = { w: { cs: 4186, cl: 4186, col: "#bfdbfe", op: 0.5 }, sand: { cs: 830, cl: 830, col: "#d6b98c", op: 0.95 }, par: { cs: 2100, cl: 2400, Tm: 58, L: 200e3, col: "#fde68a", sol: "#f8fafc", op: 0.55 }, naac: { cs: 2000, cl: 2600, Tm: 58, L: 264e3, sc: 45, col: "#e0f2fe", sol: "#ffffff", op: 0.3 } };
    const WR = { foil: ["#d1d5db", 0.47, 1, 0.15, 1], eps: ["#f8fafc", 0.62, 0, 0.9, 1], felt: ["#8b7d6b", 0.56, 0, 1, 1], jk: ["#e2e8f0", 0.6, 0, 0.9, 0.3] };
    const SP = 120, CC = 60, xs = [-3.2, -1.5, 0.2, 1.9], cz = 0.5, CLR = ["#2563eb", "#e11d48", "#16a34a", "#f59e0b"];
    const cups = xs.map((x, i) => {
      const v = X.vessel("beaker", { r: 0.42, h: 1.0, color: "#bfdbfe", op: 0.5, level: 0.78 }); X.add(v.g, x, 0, cz);
      const jm = new X.T.MeshStandardMaterial({ color: X.col("#f8fafc"), roughness: 0.9, transparent: true, side: X.T.DoubleSide });
      const jk = X.add(X.cyl(1, 1, 1.04, jm, { open: true, seg: 32 }), x, 0, cz);
      const lid = X.add(X.cyl(0.47, 0.47, 0.06, "#475569", { r: 0.5 }), x, 1.04, cz);
      X.add(X.cyl(0.022, 0.022, 1.3, "#334155"), x + 0.16, 0.3, cz);
      const st = X.bubbles({ parent: v.g, r: 0.25, y0: 1.05, y1: 2.2, size: 0.07, n: 10, speed: 0.45, color: "#f8fafc" });
      const tg = X.screen(1.45, 0.3, { px: 290, bg: "#f8fafc", fg: CLR[i] }); tg.mesh.position.set(x, 0.17, cz + 0.85); X.g.add(tg.mesh);
      X.wire([x + 0.16, 1.6, cz], [3.2 + i * 0.09, 0.95, -0.55], CLR[i], { sag: 0.5, r: 0.018 });
      X.tag(v.g, `Аяга ${i + 1}`); X.tag(jk, "Бүрээс / тусгаарлагч");
      return { v, jm, jk, lid, st, tg };
    });
    const lg = X.device({ w: 2.0, h: 1.3, d: 1.4, label: "Логгер (4 суваг)", labelY: 0.2, screen: { w: 1.7, h: 0.68, y: 0.86, px: 360 } }); X.add(lg.g, 3.75, 0, -0.9, -0.45); X.tag(lg.g, "Температурын логгер (4 суваг)");
    const kt = X.add(X.lathe([[0, 0], [0.5, 0], [0.56, 0.1], [0.56, 0.8], [0.4, 1.05], [0.15, 1.12], [0, 1.12]], "#e2e8f0", { m: 0.7, r: 0.25 }), -3.6, 0, -2.1); X.tag(kt, "Цахилгаан данх (халуун ус)");
    X.add(X.tube([[0.5, 0.25, 0], [0.85, 0.6, 0], [0.5, 0.95, 0]], 0.05, "#111827"), -3.6, 0, -2.1);
    const sp = X.add(X.cyl(0.05, 0.08, 0.5, "#e2e8f0", { m: 0.7 }), -4.1, 0.5, -2.1); sp.rotation.z = 0.9;
    X.label("Хөргөлтийн туршилт", [-0.6, 2.4, cz]);

    let H = [0, 0, 0, 0], sc = [false, false, false, false], T = [0, 0, 0, 0], t, on, last, pts, scr = 0, done, nucl;
    const cp_ = (i) => { const c = SETS[X.p.set].cups[i]; return { m: X.p.set === "ins" ? 0.25 : 0.3, s: SUB[c[2]], ua: c[1] + (X.p.lid ? 0 : 0.15) }; };
    function Tof(i) { const { m, s } = cp_(i), Cs = m * s.cs + CC, Cl = m * s.cl + CC, h = H[i]; if (!s.Tm) return h / Cs; const Hs = Cs * s.Tm, Hl = Hs + m * s.L; if (sc[i]) return s.Tm - (Hl - h) / Cl; return h < Hs ? h / Cs : h < Hl ? s.Tm : s.Tm + (h - Hl) / Cl; }
    function Hof(i, Tc) { const { m, s } = cp_(i), Cs = m * s.cs + CC, Cl = m * s.cl + CC; if (!s.Tm || Tc <= s.Tm) return Cs * Tc; return Cs * s.Tm + m * s.L + Cl * (Tc - s.Tm); }
    const liq = (i) => { const { m, s } = cp_(i); if (!s.Tm) return 1; if (sc[i]) return 1; const Hs = (m * s.cs + CC) * s.Tm; return Math.max(0, Math.min(1, (H[i] - Hs) / (m * s.L))); };
    function init() { t = 0; on = false; last = -1e9; done = false; nucl = false; pts = [[], [], [], []]; for (let i = 0; i < 4; i++) { H[i] = Hof(i, X.p.T0); sc[i] = !!cp_(i).s.sc && X.p.T0 > cp_(i).s.Tm; T[i] = Tof(i); } }
    function applySet() {
      const S = SETS[X.p.set];
      cups.forEach((c, i) => { const cu = S.cups[i], w = WR[cu[3]];
        c.jk.visible = !!w; if (w) { c.jm.color.copy(X.col(w[0])); c.jk.scale.set(w[1], 1, w[1]); c.jm.metalness = w[2]; c.jm.roughness = w[3]; c.jm.opacity = w[4]; c.jm.depthWrite = w[4] >= 1; }
        c.tg.set(`${i + 1}. ${cu[0]}`); c.lid.visible = !!X.p.lid; });
      X.chartCfg({ series: S.cups.map((cu, i) => ({ n: cu[0], c: CLR[i] })) });
    }
    function analyze() {
      const S = SETS[X.p.set], Ta = X.p.Ta;
      if (X.p.set === "ins") {
        const ks = S.cups.map((cu, i) => { const f = X.linfit(pts[i].filter(([, y]) => y - Ta > 1).map(([x, y]) => [x, Math.log(y - Ta)])); return f ? -f.a : null; });
        const bi = ks.reduce((b, k, i) => (k != null && (ks[b] == null || k < ks[b]) ? i : b), 0);
        X.result(`ln(T − T<sub>орч</sub>)–t налалтаас: ${S.cups.map((cu, i) => `${cu[0]}: k = ${ks[i] != null ? ks[i].toFixed(4) : "—"} мин⁻¹ (t½ = ${ks[i] ? (Math.LN2 / ks[i]).toFixed(0) : "—"} мин)`).join("; ")}. Хамгийн сайн тусгаарлагч: <b>${S.cups[bi][0]}</b>. Ньютоны хууль ёсоор k = UA/(mc) — орчны температураас хамаарахгүй, зөвхөн тусгаарлалт ба масс, дулаан багтаамжаас хамаарна.`);
      } else {
        const res = S.cups.map((cu, i) => { const p = pts[i].find(([, y]) => y <= 40); return [cu[0], p ? p[0] : null, (Hof(i, X.p.T0) - Hof(i, 40)) / 1000]; });
        const bi = res.reduce((b, r, i) => ((r[1] ?? 1e9) > (res[b][1] ?? 1e9) ? i : b), 0);
        X.result(`T₀ = ${X.p.T0} °C-аас 40 °C хүртэл хадгалсан дулаан ба хугацаа: ${res.map(([n, tt, q]) => `${n} — ${q.toFixed(0)} кЖ, ${tt != null ? tt.toFixed(0) + " мин" : "> " + (t / 60).toFixed(0) + " мин"}`).join("; ")}. Хамгийн удаан дулаан хадгалсан: <b>${res[bi][0]}</b>. Фазын шилжилттэй материал (PCM) 58 °C-д хатуурахдаа далд дулаан (L) ялгаруулж температурыг тогтмол барина${nucl ? "; Na-ацетат хэт хөрж (≈45 °C) гэнэт талсжин 58 °C руу үсэрсэн" : ""}. Элс c бага тул хурдан хөрнө.`);
      }
      X.step(4); X.sync();
    }
    return {
      title: "Ньютоны хөргөлт: тусгаарлагч ба дулаан хуримтлуур",
      goal: "Ижил халуун устай (эсвэл хуримтлуурын материалтай) 4 савны хөргөлтийг зэрэг бүртгэж, Ньютоны хөргөлтийн коэффициент k, хагас хөрөх хугацааг тодорхойлох, тусгаарлагч ба фазын шилжилттэй (PCM) материалын дулаан хадгалах чадварыг харьцуулах.",
      kit: ["Ижил цэцгийн шил ×4 (250–300 мл)", "Тусгаарлагч: тугалган цаас, хөөсөнцөр (EPS), эсгий", "Хуримтлуур: элс, парафин, натрийн ацетат тригидрат", "Температурын логгер, 4 мэдрэгч", "Цахилгаан данх", "Таг"],
      theory: "<p>Ньютоны хөргөлтийн хууль: <b>dT/dt = −k(T − T<sub>орч</sub>)</b>, k = UA/(mc) → <b>T = T<sub>орч</sub> + (T₀ − T<sub>орч</sub>)e<sup>−kt</sup></b>. ln(T − T<sub>орч</sub>)–t шулуун, налалт нь −k; t½ = ln2/k.</p><p>Тусгаарлагч нь U (дулаан дамжуулалт) -г бууруулна: хөөсөнцөр k ≈ 0.035, эсгий ≈ 0.045 Вт/м·К. Тугалган цаас цацрагийг ойлгоно. Тагийг авбал ууршилтаар нэмэлт алдагдал үүснэ.</p><p>Дулаан хуримтлуур: Q = mcΔT (мэдрэгдэх) + <b>mL</b> (далд). Парафин, натрийн ацетат тригидрат 58 °C-д хатуурахдаа 200–264 кЖ/кг ялгаруулна. Na-ацетат хэт хөрөх (supercooling) шинжтэй — гар дулаацуулагчийн зарчим.</p>",
      safety: "Буцалсан ус түлэх аюултай — данхнаас болгоомжтой хийнэ. Парафиныг ил галаар хайлуулахгүй.",
      steps: ["Аяганд ижил хэмжээний халуун ус/хуримтлуур хийнэ (бэлэн)", "Тусгаарлагч, таг, мэдрэгчийг байрлуулна", "Логгерийг асааж хөргөлтийг эхлүүлнэ", "Температурыг тогтмол хугацаанд бүртгэнэ", "k, t½ эсвэл хадгалсан дулааныг тооцоолж харьцуулна"],
      params: [{ k: "set", n: "Туршилтын багц", opts: [["ins", "Тусгаарлагч материал"], ["store", "Дулаан хуримтлуур (PCM)"]], v: "ins" }, { k: "T0", n: "Анхны температур", u: "°C", min: 50, max: 95, step: 1, v: 80 },
        { k: "Ta", n: "Орчны температур", u: "°C", min: -20, max: 25, step: 1, v: 20 }, { k: "lid", n: "Тагтай", bool: true, v: true }],
      actions: [{ k: "go", n: "Эхлүүлэх", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: "t, мин", y: "T, °C", type: "line", series: SETS.ins.cups.map((cu, i) => ({ n: cu[0], c: CLR[i] })) },
      cols: ["t, мин", "T₁, °C", "T₂, °C", "T₃, °C", "T₄, °C"],
      view: { pos: [0.4, 4.6, 10.2], target: [-0.4, 0.9, 0] },
      reset() { init(); applySet(); X.result(null); X.step(0); X.step(1); X.act("go", { on: false, n: "Эхлүүлэх" }); },
      onParam(k) { if (t > 0) X.note("Нөхцөл өөрчлөгдсөн — туршилтыг эхнээс эхлүүллээ"); this.reset(); },
      onAction(k) {
        if (k === "go") { on = !on; X.act("go", { on, n: on ? "Түр зогсоох" : "Үргэлжлүүлэх" }); if (on) X.step(2); X.sync(); }
        else if (k === "rec") { X.row([+(t / 60).toFixed(1), ...T.map((v) => +v.toFixed(2))]); X.step(3); if (t > 600) analyze(); }
      },
      tick(dt) {
        if (on) {
          const h = dt * SP; t += h;
          for (let i = 0; i < 4; i++) { const { ua, s } = cp_(i); H[i] -= ua * (T[i] - X.p.Ta) * h; T[i] = Tof(i); if (sc[i] && T[i] < s.sc) { sc[i] = false; nucl = true; T[i] = Tof(i); X.note("❄️ Na-ацетат гэнэт талсжиж, температур 58 °C руу үсэрлээ!"); } }
          if (t - last >= 60) { last = t; const x = +(t / 60).toFixed(1); for (let i = 0; i < 4; i++) { pts[i].push([x, T[i]]); X.plot(i, x, +T[i].toFixed(2)); } X.step(3); }
          if (!done && t >= (X.p.set === "ins" ? 45 : 100) * 60) { done = true; analyze(); }
          if (t >= 150 * 60) { on = false; X.act("go", { on: false, n: "Дууссан" }); }
        }
        if ((scr += dt) > 0.15) {
          scr = 0; lg.scr.set([`1: ${T[0].toFixed(1)}  2: ${T[1].toFixed(1)}`, `3: ${T[2].toFixed(1)}  4: ${T[3].toFixed(1)}`, `t ${(t / 60).toFixed(1)} мин`]);
          cups.forEach((c, i) => { const s = cp_(i).s, f = liq(i); c.v.setColor(s.sol ? mix(s.sol, s.col, f) : s.col, s.sol ? 0.95 + (s.op - 0.95) * f : s.op); c.st.set(!X.p.lid && T[i] > 45 ? Math.min(1, (T[i] - 45) / 40) : 0); });
        }
      },
      read: () => [["Хугацаа", (t / 60).toFixed(1), "мин"], ...SETS[X.p.set].cups.map((cu, i) => [`${i + 1}. ${cu[0]}`, T[i].toFixed(1), "°C"])],
      busy: () => on,
      snap: () => ({ H: H.slice(), sc: sc.slice(), t, on, nucl }),
      // H, sc — яг 4 элемент (s.H байхгүй бол .slice() унана), тоо/логик; t — тоо (мөр бол += залгана)
      load(s) { if (!s) return; if (Array.isArray(s.H) && s.H.length === 4) H = s.H.map((v) => sNum(v, -1e7, 1e7)); if (Array.isArray(s.sc) && s.sc.length === 4) sc = s.sc.map((v) => v === true);
        t = sNum(s.t, 0, 1e5, t); on = !!s.on; nucl = !!s.nucl; for (let i = 0; i < 4; i++) T[i] = Tof(i); last = t; X.act("go", { on, n: on ? "Түр зогсоох" : "Үргэлжлүүлэх" }); },
    };
  }

  /* ---------------- cool:house — байшингийн дулаан алдагдал, дулааны камер ---------------- */
  function house(X) {
    const A = { wall: 61.6, win: 12, door: 2, roof: 48, floor: 48 }, VOL = 130, ACH = 0.5, TIN = 20, HDD = 6800;
    const hx = -1.0, hz = 0.2, W = 3.2, D = 2.4, Hh = 1.08, gy = 0.12;
    const wallM = own(X, "#e7dcc6", { r: 0.85 }), winM = own(X, "#6c9fc4", { r: 0.15, m: 0.3 }), roofM = own(X, "#8b2e1f", { r: 0.7 }), doorM = own(X, "#6b4226", { r: 0.7 }), grM = own(X, "#f1f5f9", { r: 0.9 });
    const ALL = [wallM, winM, roofM, doorM];
    X.tag(X.add(X.rbox(5.4, gy, 4.2, 0.05, grM), hx, 0, hz), "Хашаа (цас)");
    X.tag(X.add(X.box(W, Hh, D, wallM), hx, gy, hz), "Хана — 61.6 м², тоосго 380 мм");
    const wins = [[-1.0, 0, 1], [0.6, 0, 1], [-0.7, 0, -1], [0.7, 0, -1]].map(([x, , s]) => X.add(X.box(0.48, 0.5, 0.03, winM), hx + x, gy + 0.36, hz + s * (D / 2 + 0.015)));
    [-1, 1].forEach((s) => { const w = X.add(X.box(0.48, 0.5, 0.03, winM), hx + s * (W / 2 + 0.015), gy + 0.36, hz); w.rotation.y = Math.PI / 2; wins.push(w); });
    X.tag(wins[0], "Цонх — 12 м² (6 ширхэг)");
    X.tag(X.add(X.box(0.36, 0.8, 0.03, doorM), hx - 0.2, gy, hz + D / 2 + 0.015), "Хаалга — 2 м², U = 2.0");
    const rr = (D + 0.36) / 1.732, roof = X.cyl(rr, rr, W + 0.36, roofM, { seg: 3 });
    roof.rotation.set(-Math.PI / 2, 0, Math.PI / 2); roof.scale.z = 0.42; X.add(roof, hx + W / 2 + 0.18, gy + Hh + 0.21 * rr, hz); X.tag(roof, "Дээвэр/тааз — 48 м², U = 0.30");
    const chim = X.add(X.box(0.26, 0.9, 0.26, "#78350f"), hx + 0.8, gy + Hh + 0.2, hz - 0.4); X.tag(chim, "Яндан");
    const smoke = X.bubbles({ x: hx + 0.8, z: hz - 0.4, r: 0.06, y0: gy + Hh + 1.15, y1: gy + Hh + 3.2, size: 0.1, n: 18, speed: 0.4, color: "#94a3b8" });
    const cam = new X.T.Group(); cam.position.set(2.4, 0, 1.9); cam.rotation.y = -2.3; X.g.add(cam);
    [0, 2.09, 4.19].forEach((a) => { const l = X.cyl(0.025, 0.025, 1.75, "#1f2937", { m: 0.5 }); l.position.set(Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35); l.rotation.set(Math.cos(a) * 0.2, 0, -Math.sin(a) * 0.2); cam.add(l); });
    const cb = X.rbox(0.5, 0.42, 0.7, 0.06, "#f59e0b", { r: 0.4 }); cb.position.y = 1.68; cam.add(cb);
    const lens = X.cyl(0.13, 0.15, 0.25, "#111827", { m: 0.3 }); lens.rotation.x = -Math.PI / 2; lens.position.set(0, 1.89, -0.35); cam.add(lens);
    const lcd = X.screen(0.42, 0.32, { px: 160 }); lcd.mesh.position.set(0, 1.9, 0.36); cam.add(lcd.mesh);
    X.tag(cb, "Дулааны (хэт улаан туяаны) камер — дарж зураг авах", () => scan());
    const mon = X.monitor({ w: 3.3, h: 2.1 }); X.add(mon.g, 3.1, 0, -1.4, -0.45); X.tag(mon.g, "Дулааны зургийн дэлгэц");
    X.label("Байшингийн загвар 1:25", [hx, 2.4, hz]); const lblQ = X.label("", [hx, 3.0, hz + 1.2], { cls: "big" });

    let dirty = true, scr = 0, sweep = 0, flashK = 0, recs = [];
    const Uw = () => 1 / (1 / 1.4 + (+X.p.ins / 1000) / 0.038);
    const parts = () => { const dT = TIN - X.p.Tout; return [["Хана", Uw() * A.wall * dT, "#d97706"], ["Цонх", +X.p.win * A.win * dT, "#2563eb"], ["Хаалга", 2.0 * A.door * dT, "#7c3aed"], ["Дээвэр", 0.3 * A.roof * dT, "#b91c1c"], ["Шал", 0.5 * A.floor * dT * 0.5, "#65a30d"], ["Агаар сол.", 0.33 * ACH * VOL * dT, "#0891b2"]]; };
    const Hc = () => Uw() * A.wall + +X.p.win * A.win + 2 * A.door + 0.3 * A.roof + 0.25 * A.floor + 0.33 * ACH * VOL;
    const tot = () => parts().reduce((s, p) => s + p[1], 0), kwh = () => Hc() * HDD * 24 / 1000;
    const Ts = (U) => X.p.Tout + U * (TIN - X.p.Tout) / 25, fc = (U) => fcol((Ts(U) - X.p.Tout) / 12);
    function paint() {
      const on = !!X.p.cam, sets = [[wallM, Uw(), "#e7dcc6"], [winM, +X.p.win, "#6c9fc4"], [roofM, 0.3, "#8b2e1f"], [doorM, 2.0, "#6b4226"]];
      for (const [m, U, c0] of sets) { const c = on ? fc(U) : c0; m.color.copy(X.col(c)); m.emissive.copy(X.col(on ? c : "#000000")); m.emissiveIntensity = on ? 0.85 : 0; }
      grM.color.copy(X.col(X.p.Tout < 2 ? "#f1f5f9" : "#86a86b"));
      X.bars(parts().map(([n, v, c]) => [n, Math.round(v), c]));
      dirty = false;
    }
    function drawMon() {
      const c = mon.ctx, Wc = mon.W, Hc2 = mon.H, on = !!X.p.cam;
      c.fillStyle = on ? fcol(0.02) : "#0b1324"; c.fillRect(0, 0, Wc, Hc2);
      if (!on) { c.fillStyle = "#94a3b8"; c.font = "700 40px Manrope, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("Дулааны камер унтарсан — «Дулааны зураг авах»", Wc / 2, Hc2 / 2); mon.refresh(); return; }
      const x0 = 150, y0 = 230, w = 560, h = 230;
      c.fillStyle = fc(0.3); c.beginPath(); c.moveTo(x0 - 30, y0); c.lineTo(x0 + w / 2, y0 - 150); c.lineTo(x0 + w + 30, y0); c.closePath(); c.fill();
      c.fillStyle = fc(Uw()); c.fillRect(x0, y0, w, h);
      c.fillStyle = fcol((Ts(4) - X.p.Tout) / 12); c.fillRect(x0 + 380, y0 - 190, 46, 90);
      [[x0 + 50, y0 + 60], [x0 + 400, y0 + 60]].forEach(([x, y]) => { c.fillStyle = fc(+X.p.win); c.fillRect(x, y, 110, 115); c.fillStyle = fc(Math.max(Uw() * 1.6, 1.2)); c.fillRect(x - 6, y - 6, 122, 6); });
      c.fillStyle = fc(2.0); c.fillRect(x0 + 230, y0 + 60, 85, h - 60);
      c.fillStyle = "rgba(255,255,255,.75)"; c.fillRect(0, (sweep % 1) * Hc2, Wc, 3);
      const gr = c.createLinearGradient(0, Hc2 - 70, 0, 70); for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, fcol(i / 8)); c.fillStyle = gr; c.fillRect(Wc - 100, 70, 40, Hc2 - 140);
      c.fillStyle = "#f8fafc"; c.font = "700 30px Manrope, sans-serif"; c.textAlign = "right"; c.textBaseline = "middle";
      c.fillText(`${(X.p.Tout + 12).toFixed(0)} °C`, Wc - 110, 80); c.fillText(`${X.p.Tout} °C`, Wc - 110, Hc2 - 80);
      c.textAlign = "left"; c.fillText(`Гадна ${X.p.Tout} °C · Цонх ${Ts(+X.p.win).toFixed(1)} °C · Хана ${Ts(Uw()).toFixed(1)} °C`, 30, 40);
      mon.refresh();
      lcd.set((g2, w2, h2) => { g2.drawImage(mon.cv, 0, 0, w2, h2); });
    }
    function scan() { X.setParam("cam", true); dirty = true; flashK = 1; X.step(2); X.note("📷 Дулааны зураг авлаа — цонх, хаалга хамгийн их дулаан алдаж байна"); }
    function report() {
      const p = parts(), Q = tot(), big = p.reduce((a, b) => (b[1] > a[1] ? b : a)), r0 = recs[0], r1 = recs[recs.length - 1];
      X.result(`Нийт дулаан алдагдал <b>${(Q / 1000).toFixed(2)} кВт</b> (ΔT = ${TIN - X.p.Tout} К). Хамгийн их: <b>${big[0]}</b> — ${(big[1] / Q * 100).toFixed(0)}%. H = ΣU·A + 0.33·n·V = ${Hc().toFixed(0)} Вт/К → жилд ≈ H·HDD·24 = <b>${Math.round(kwh()).toLocaleString("en").replace(/,/g, " ")} кВт·ц</b> (${(kwh() / 48).toFixed(0)} кВт·ц/м², HDD ≈ 6800 К·хоног — Улаанбаатар).` + (recs.length > 1 && r0[4] > r1[4] ? ` Эхний хувилбараас <b>${((1 - r1[4] / r0[4]) * 100).toFixed(0)}%</b> хэмнэлт.` : ""));
      X.sync();
    }
    return {
      title: "Байшингийн дулаан алдагдал ба дулааны камер",
      goal: "Байшингийн хана, цонх, дээвэр, шал, агаар солилцооны дулаан алдагдлыг Q = U·A·ΔT-ээр тооцож, дулааны камераар алдагдлын байршлыг илрүүлэх, тусгаарлалт ба цонх сайжруулахад жилийн эрчим хүч хэр хэмнэгдэхийг үнэлэх.",
      kit: ["Байшингийн загвар (1:25), 8×6 м, 2.7 м өндөр", "Дулааны (хэт улаан туяаны) камер, штатив", "Гадна/дотор термометр", "Материалын U утгын хүснэгт", "Тооцооны програм"],
      theory: "<p>Дамжуулалтын алдагдал: <b>Q = U·A·ΔT</b>, U = 1/ΣR (Вт/м²К). Тусгаарлагч нэмбэл: R = R₀ + d/λ (EPS λ = 0.038 Вт/м·К).</p><p>Агаар солилцоо: <b>Q<sub>v</sub> = 0.33·n·V·ΔT</b> (n — цагт солигдох тоо, V — эзэлхүүн м³).</p><p>Дулааны камер гадаргуугийн температурыг харуулна: T<sub>s</sub> ≈ T<sub>гадна</sub> + U·ΔT/h<sub>гадна</sub> (h ≈ 25 Вт/м²К) — U их хэсэг (цонх, хаалга, гүүр) тод харагдана.</p><p>Жилийн хэрэгцээ: <b>E = H·HDD·24</b>, H = ΣU·A + 0.33nV (Вт/К), HDD — халаалтын градус-хоног (УБ ≈ 6800 К·хоног).</p>",
      steps: ["Байшингийн хана, цонх, хаалга, дээвэр, шалны талбайг тодорхойлно (бэлэн)", "Гадна, дотор температурын зөрүүг тохируулна", "Дулааны камераар их дулаан алддаг хэсгийг илрүүлнэ", "Q = U·A·ΔT-ээр хэсэг тус бүрийн алдагдлыг тооцож бүртгэнэ", "Тусгаарлалт, цонхыг сайжруулж, жилийн хэмнэлтийг харьцуулна"],
      params: [{ k: "Tout", n: "Гадна температур", u: "°C", min: -40, max: 10, step: 1, v: -25 }, { k: "ins", n: "Хананы тусгаарлалт (EPS)", opts: [["0", "Тусгаарлалтгүй (U = 1.40)"], ["50", "50 мм (U ≈ 0.49)"], ["100", "100 мм (U ≈ 0.30)"], ["150", "150 мм (U ≈ 0.21)"]], v: "0" },
        { k: "win", n: "Цонх", opts: [["5.8", "Дан шил (U = 5.8)"], ["2.8", "Давхар шил (U = 2.8)"], ["1.0", "Гурвалсан, low-e (U = 1.0)"]], v: "2.8" }, { k: "cam", n: "Дулааны камерын харагдац", bool: true, v: false }],
      actions: [{ k: "scan", n: "Дулааны зураг авах", icon: "eye", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: "Барилгын хэсэг", y: "Дулаан алдагдал, Вт", type: "line" },
      cols: ["T гадна, °C", "Тусгаарлалт, мм", "U цонх", "Q, Вт", "кВт·ц/жил"],
      view: { pos: [2.8, 5.2, 10.4], target: [-0.2, 1.0, 0] },
      reset() { recs = []; dirty = true; X.result(null); X.step(0); paint(); drawMon(); },
      onParam(k) { dirty = true; if (k === "Tout") X.step(1); if ((k === "ins" || k === "win") && recs.length) X.step(4); },
      onAction(k) {
        if (k === "scan") scan();
        else if (k === "rec") { const r = [X.p.Tout, +X.p.ins, +X.p.win, Math.round(tot()), Math.round(kwh())]; recs.push(r); X.row(r); X.step(3); if (recs.length > 1) X.step(4); report(); }
      },
      tick(dt) {
        if (dirty) paint();
        sweep += dt * 0.4; flashK = Math.max(0, flashK - dt * 2);
        cb.scale.setScalar(1 + 0.08 * flashK);
        smoke.set(Math.min(1, tot() / 9000));
        if ((scr += dt) > 0.15) { scr = 0; drawMon(); lblQ.set(`Q = ${(tot() / 1000).toFixed(2)} кВт`); }
      },
      read: () => [["Нийт алдагдал", Math.round(tot()), "Вт"], ["H = ΣUA + вент.", Hc().toFixed(0), "Вт/К"], ["Хананы U", Uw().toFixed(2), "Вт/м²К"], ["Жилийн хэрэгцээ", Math.round(kwh()), "кВт·ц"], ["Нэгж талбайд", (kwh() / 48).toFixed(0), "кВт·ц/м²"]],
      busy: () => false,
      snap: () => ({ recs }),
      // recs — [T, ins, win, Q, kWh] тоон мөрүүд (report()-д r[4]-ээр тооцно)
      load(s) { if (Array.isArray(s?.recs)) recs = s.recs.slice(-200).filter((r) => Array.isArray(r) && r.length >= 5).map((r) => r.slice(0, 5).map((v) => sNum(v, -1e9, 1e9))); dirty = true; },
    };
  }
  /* ---------------- bomb — бомбон калориметр; sub coal — нүүрсний илчлэг ---------------- */
  function bomb(X, sub) {
    const coal = sub === "coal";
    const SM = coal ? { ba: ["Бензойн хүчил (тохируулга)", 26.454], tt: ["Таван толгой — чулуун нүүрс", 28.5, 4.6, 3], nl: ["Налайх — чулуун нүүрс", 24.0, 4.2, 12], bg: ["Багануур — хүрэн нүүрс", 21.5, 3.9, 28], sh: ["Шивээ-Овоо — хүрэн нүүрс", 20.5, 3.7, 33] }
      : { ba: ["Бензойн хүчил (тохируулга)", 26.454], bd: ["Биодизель (FAME)", 39.5], et: ["Этанол (капсулд)", 29.7], su: ["Элсэн чихэр (сахароз)", 16.5], oil: ["Наранцэцгийн тос", 39.4], ch: ["Бяслаг", 17.0] };
    const CT = 10.12, EW = 0.05, CNOM = 10.0, TJ = 25.0, KJ = 1.2e-4, TAU = 22, SP = 10, TEND = 360, TFIRE = 60;
    const ux = -1.0, uz = 0.2, wx = ux - 0.6;
    const unit = X.device({ w: 3.4, h: 1.5, d: 2.6, label: "Бомбон калориметр", labelY: 0.3, screen: { w: 1.45, h: 0.52, x: 0.8, y: 1.04, px: 300 }, knobs: [[-1.15, 0.32]] });
    X.add(unit.g, ux, 0, uz); X.tag(unit.g, "Изопериболын бомбон калориметр (2000 г устай сав)");
    X.add(X.cyl(0.62, 0.62, 0.03, "#111827"), wx, 1.5, uz);
    X.add(X.cyl(0.55, 0.55, 0.05, "#cbd5e1", { m: 0.8, r: 0.25 }), wx, 1.49, uz);
    const head = X.add(X.cyl(0.34, 0.34, 0.22, "#9ca3af", { m: 0.85, r: 0.25 }), wx, 1.5, uz); X.tag(head, "Бомб (зэвэрдэггүй ган, 3 МПа O₂)");
    X.add(X.cyl(0.06, 0.06, 0.16, "#475569", { m: 0.7 }), wx, 1.72, uz); X.add(X.cyl(0.03, 0.03, 0.12, "#ef4444"), wx + 0.18, 1.72, uz); X.add(X.cyl(0.03, 0.03, 0.12, "#111827"), wx - 0.18, 1.72, uz);
    const lidG = new X.T.Group(); lidG.position.set(wx, 1.52, uz - 0.66); X.g.add(lidG);
    const lm = X.cyl(0.66, 0.66, 0.12, "#e2e8f0", { r: 0.6 }); lm.position.z = 0.66; lidG.add(lm);
    const mot = X.rbox(0.32, 0.28, 0.32, 0.05, "#334155"); mot.position.set(0.25, 0.12, 0.6); lidG.add(mot);
    const pul = X.cyl(0.1, 0.1, 0.06, "#94a3b8", { m: 0.8 }); pul.position.set(0.25, 0.4, 0.6); lidG.add(pul);
    const pk = X.box(0.18, 0.03, 0.04, "#ef4444"); pk.position.y = 0.04; pul.add(pk);
    X.tag(lm, "Таг (хутгуурын мотортой)");
    X.wire([ux + 1.2, 1.2, uz + 1.0], [wx + 0.18, 1.85, uz], "#ef4444", { sag: 0.3 }); X.wire([ux + 1.25, 1.1, uz + 1.0], [wx - 0.18, 1.85, uz], "#111827", { sag: 0.35 });
    const gx = -4.3, gz = -2.0;
    X.tag(X.add(X.cyl(0.3, 0.3, 3.1, "#1d4ed8", { r: 0.35, m: 0.3 }), gx, 0, gz), "Хүчилтөрөгчийн (O₂) баллон");
    X.add(X.sphere(0.3, "#1d4ed8", { seg: 16 }), gx, 3.1, gz); X.add(X.cyl(0.07, 0.07, 0.3, "#9ca3af", { m: 0.8 }), gx, 3.3, gz);
    X.add(X.cyl(0.14, 0.14, 0.05, "#f8fafc"), gx + 0.22, 3.45, gz).rotation.x = Math.PI / 2;
    X.tube([[gx, 3.55, gz], [gx + 0.8, 3.0, gz + 0.4], [-3.0, 1.0, -1.3], [-2.9, 0.62, -1.1]], 0.03, "#0f172a");
    X.tag(X.add(X.rbox(0.9, 0.6, 0.7, 0.06, "#64748b", { m: 0.4 }), -2.9, 0, -1.2), "Бомб дүүргэх станц (3 МПа)");
    X.tag(X.add(X.rbox(0.9, 0.18, 0.8, 0.05, "#475569"), 1.6, 0, -1.9), "Таблетка шахагч пресс");
    [-0.3, 0.3].forEach((dx) => X.add(X.cyl(0.04, 0.04, 1.1, "#c7ccd4", { m: 0.85 }), 1.6 + dx, 0.18, -1.9));
    X.add(X.box(0.8, 0.14, 0.3, "#334155"), 1.6, 1.25, -1.9); const lev = X.add(X.cyl(0.035, 0.035, 0.9, "#111827"), 1.6, 1.4, -1.9); lev.rotation.z = 1.2;
    const bal = X.device({ w: 1.6, h: 0.5, d: 1.6, color: "#f1f5f9", screen: { w: 1.0, h: 0.26, y: 0.28, px: 220 } }); X.add(bal.g, 2.9, 0, 1.2); X.tag(bal.g, "Аналитик жин (0.1 мг)");
    const shield = X.add(X.box(1.2, 1.0, 1.2, X.glass()), 2.9, 0.5, 1.1); shield.renderOrder = 2;
    X.add(X.cyl(0.13, 0.1, 0.12, "#e5e7eb", { m: 0.6 }), 2.9, 0.5, 1.1); X.add(X.cyl(0.09, 0.09, 0.08, coal ? "#1c1917" : "#f5f5f4"), 2.9, 0.56, 1.1);
    X.label("Бомбон калориметр", [wx, 2.5, uz]); const lblT = X.label("", [ux + 1.0, 2.2, uz + 0.4], { cls: "big" });

    let ph, t, T, last, run, cal, out, lidK = 1, scr = 0, rs, lastRes;
    const S = () => SM[X.p.smp];
    const Qg = () => coal && X.p.smp !== "ba" ? S()[1] * (1 - X.p.M / 100) : S()[1]; // кЖ/г (= МЖ/кг)
    const R = (u) => (u <= 0 ? 0 : 1 - (1 + u) * Math.exp(-u));
    function start() {
      if (ph === "run") return X.note("Гүйлт явагдаж байна", true);
      run++; ph = "run"; t = 0; T = 24.2 + X.noise(0.15); last = -1e9; rs = { dT: (X.p.m * Qg() * (1 + X.noise(0.002)) + EW) / CT, pts: [], smp: X.p.smp, m: X.p.m, M: X.p.M };
      X.plotClear(); X.result(null); X.step(0); X.step(1); X.step(2); X.sync();
    }
    function dick() { // Дикинсоны арга: дрифтийн засвартай ΔT
      if (!rs.pts.length) rs.pts.push([t, T]); // хамтрагчаас ирсэн гүйлт TEND-д ойр бол цэг хуримтлагдаагүй байж болно
      const p = rs.pts, at = (tt) => { let b = p[0]; for (const q of p) if (Math.abs(q[0] - tt) < Math.abs(b[0] - tt)) b = q; return b[1]; };
      const Ta = at(TFIRE), r1 = (at(TFIRE) - at(TFIRE - 30)) / 30, Tc = at(TEND), r2 = (at(TEND) - at(TEND - 60)) / 60;
      let t60 = TFIRE; for (const q of p) if (q[0] > TFIRE && q[1] - Ta >= 0.6 * (Tc - Ta)) { t60 = q[0]; break; }
      return Tc - Ta - r1 * (t60 - TFIRE) - r2 * (TEND - t60);
    }
    function finish() {
      ph = "done"; const dT = dick(), nm = SM[rs.smp][0];
      if (rs.smp === "ba") { cal = (rs.m * 26.454 + EW) / dT; out = `C = ${cal.toFixed(3)} кЖ/К`;
        X.result(`Тохируулга: C<sub>кал</sub> = (m·26.454 + e<sub>утас</sub>)/ΔT = (${rs.m.toFixed(3)}·26.454 + ${EW})/${dT.toFixed(4)} = <b>${cal.toFixed(3)} кЖ/К</b>. Одоо судлах дээжээ сонгоод асаана уу.`);
      } else {
        const C = cal || CNOM, Q = (C * dT - EW) / rs.m, ref = coal ? SM[rs.smp][1] * (1 - rs.M / 100) : SM[rs.smp][1];
        out = `${Q.toFixed(2)} МЖ/кг`;
        let s = `${nm}: Q = (C·ΔT − e)/m = (${C.toFixed(3)}·${dT.toFixed(4)} − ${EW})/${rs.m.toFixed(3)} = <b>${Q.toFixed(2)} кЖ/г = ${Q.toFixed(2)} МЖ/кг</b> (лавлах ≈${ref.toFixed(1)}, зөрүү ${pct(Q, ref)}).`;
        if (coal) { const H = SM[rs.smp][2] * (1 - rs.M / 100), Qn = Q - 0.02442 * (9 * H + rs.M); s += ` Ажлын (чийгтэй, W = ${rs.M}%) өндөр илчлэг Q<sub>gr</sub> = ${Q.toFixed(2)} МЖ/кг = <b>${Math.round(Q * 238.85)} ккал/кг</b>; доод илчлэг Q<sub>net</sub> = Q<sub>gr</sub> − 0.02442·(9H + W) = <b>${Qn.toFixed(2)} МЖ/кг</b> (${Math.round(Qn * 238.85)} ккал/кг). Чийг ихсэх тусам илчлэг буурна.`; }
        if (!cal) s += " ⚠️ Бензойн хүчлээр тохируулаагүй тул нэрлэсэн C = 10.000 кЖ/К ашиглав — эхлээд тохируулна уу.";
        X.result(s);
      }
      lastRes = out; X.row([run, nm, +rs.m.toFixed(3), +dT.toFixed(4), out]); X.step(4); X.step(5); X.sync();
    }
    return {
      title: coal ? "Нүүрсний илчлэг — бомбон калориметр" : "Бомбон калориметр: шаталтын дулаан",
      goal: coal ? "Нүүрсний дээжийг хүчилтөрөгчтэй бомбонд шатааж өндөр илчлэгийг тодорхойлох, чийгийн нөлөөг тооцож доод илчлэгийг (МЖ/кг, ккал/кг) олох." : "Бензойн хүчлээр калориметрийн дулаан багтаамжийг тохируулж, био түлш ба хүнсний дээжийн шаталтын дулааныг (илчлэг) тодорхойлох.",
      kit: ["Изопериболын бомбон калориметр, 2000 г устай сав", "Бомб (3 МПа O₂), гал асаах утас (Ni-Cr)", "Хүчилтөрөгчийн баллон, дүүргэх станц", "Таблетка шахагч", "Аналитик жин 0.1 мг", coal ? "Нүүрсний дээж (0.2 мм хүртэл нунтагласан)" : "Бензойн хүчил (стандарт, 26.454 кЖ/г)"],
      theory: "<p>Тогтмол эзэлхүүнд шатах дулаан бүхэлдээ калориметрт шингэнэ: <b>m·Q + e = C·ΔT</b>.</p><p>Тохируулга: <b>C = (m<sub>БХ</sub>·26.454 + e)/ΔT</b> (бензойн хүчил 26.454 кЖ/г). Дараа нь дээж: <b>Q = (C·ΔT − e)/m</b>.</p><p>ΔT-г орчинтой солилцсон дулааны (дрифт) засвартай тооцно — Дикинсоны арга: ΔT = T<sub>c</sub> − T<sub>a</sub> − r₁(t₆₀ − t<sub>a</sub>) − r₂(t<sub>c</sub> − t₆₀).</p>" + (coal ? "<p>Бомбонд үүссэн ус конденсацад орох тул <b>өндөр илчлэг</b> (Q<sub>gr</sub>) гарна. Доод илчлэг: <b>Q<sub>net</sub> = Q<sub>gr</sub> − 0.02442·(9H + W)</b> МЖ/кг (H, W — %). 1 МЖ/кг = 238.85 ккал/кг. Монголын нүүрс: Таван толгой ≈ 6000–6800, Багануур ≈ 3500–3800 ккал/кг.</p>" : "<p>Лавлах (кЖ/г): биодизель ≈39.5, этанол 29.7, сахароз 16.5, ургамлын тос ≈39.4, бяслаг ≈17. Хүнсний «калори» = илчлэгийн тоон утга (1 ккал = 4.184 кЖ).</p>"),
      safety: "Бомбыг зөвшөөрөгдсөн даралтаас (3 МПа) хэтрүүлж дүүргэхгүй. Дээжийн масс 1.5 г-аас ихгүй. Гал өгөх үед калориметрийн дээгүүр тонгойхгүй. Шаталтын дараа даралтыг аажмаар гаргана.",
      steps: ["Дээжийг (≈1 г) жинлэж, таблетка болгон шахаж тигельд хийнэ", "Гал асаах утсыг холбож, бомбыг 3 МПа хүчилтөрөгчөөр дүүргэнэ", "Бомбыг 2000 г устай саванд байрлуулж, тагийг хааж хутгана", "Урьдчилсан үеийн T-г бүртгээд, гал өгнө", "Температурын өсөлт тогтворжтол бүртгэж, ΔT-г дрифтийн засвартай олно", "Бензойн хүчлээр C<sub>кал</sub>-ыг тохируулж, дээжийн илчлэгийг тооцоолно"],
      params: [{ k: "smp", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "ba" }, { k: "m", n: "Дээжийн масс", u: "г", min: 0.5, max: 1.5, step: 0.01, v: 1.0 }].concat(coal ? [{ k: "M", n: "Ажлын чийг (W)", u: "%", min: 0, max: 40, step: 1, v: 10 }] : []),
      actions: [{ k: "fire", n: "Гал өгөх", icon: "bolt", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: "t, с", y: "T, °C", type: "line", lines: [{ x: TFIRE, n: "гал өгсөн", c: "#f97316" }] },
      cols: ["№", "Дээж", "m, г", "ΔT, К", "Үр дүн"],
      view: { pos: [1.6, 5.4, 10.4], target: [-0.6, 1.3, 0] },
      reset() { ph = "idle"; t = 0; T = 24.2; run = 0; cal = null; out = null; rs = null; lastRes = null; last = -1e9; X.plotClear(); X.result(null); X.step(0); },
      onParam(k) { if (k === "smp" && coal && X.p.smp !== "ba") X.setParam("M", S()[3]); if (ph === "run") X.note("Шинэ параметр дараагийн гүйлтэд хэрэглэгдэнэ"); },
      onAction(k) {
        if (k === "fire") start();
        else if (k === "rec") X.row([run, rs ? SM[rs.smp][0] : S()[0], +(rs ? rs.m : X.p.m).toFixed(3), rs ? +(T - (rs.pts.find((p) => p[0] >= TFIRE)?.[1] ?? T)).toFixed(4) : 0, ph === "run" ? `t = ${t.toFixed(0)} с, T = ${T.toFixed(4)} °C` : lastRes || "—"]);
      },
      tick(dt) {
        if (ph === "run") {
          const h = dt * SP, n = Math.ceil(h / 0.5);
          for (let i = 0; i < n; i++) { const s = h / n, u0 = (t - TFIRE) / TAU; t += s; T += KJ * (TJ - T) * s + rs.dT * (R((t - TFIRE) / TAU) - R(u0)); }
          if (t - last >= 2) { last = t; const v = T + X.noise(0.0004); rs.pts.push([t, v]); X.plot(0, +t.toFixed(0), +v.toFixed(4)); if (t >= TFIRE) X.step(3); }
          if (t >= TEND) finish();
        }
        lidK += ((ph === "run" ? 0 : 1) - lidK) * Math.min(1, dt * 3); lidG.rotation.x = -1.75 * lidK;
        if (ph === "run") pul.rotation.y += dt * 15;
        if ((scr += dt) > 0.12) { scr = 0; unit.scr.set([`${T.toFixed(4)} °C`, ph === "run" ? (t < TFIRE ? `урьдчилсан ${t.toFixed(0)} с` : `гал өгсөн ${(t - TFIRE).toFixed(0)} с`) : ph === "done" ? "ДУУССАН" : "БЭЛЭН"]); bal.scr.set(`${X.p.m.toFixed(4)} г`); lblT.set(`T = ${T.toFixed(3)} °C`); }
      },
      read: () => [["Температур", T.toFixed(4), "°C"], ["Хугацаа", t.toFixed(0), "с"], ["Гүйлт", ph === "run" ? (t < TFIRE ? "урьдчилсан үе" : "гал өгсөн") : ph === "done" ? "дууссан" : "бэлэн"], ["C_кал", cal ? cal.toFixed(3) : "тохируулаагүй", cal ? "кЖ/К" : ""], ["Сүүлийн үр дүн", lastRes || "—"]],
      busy: () => ph === "run",
      snap: () => ({ ph, t, T, run, cal, lastRes, rs: rs && { dT: rs.dT, smp: rs.smp, m: rs.m, M: rs.M } }),
      // ph — зөвхөн 3 төлөв; rs.smp — SM-ийн өөрийн түлхүүр (SM[rs.smp][0]); тоонууд — мужид (finish() → X.result)
      load(s) { if (!s) return; ph = ["idle", "run", "done"].includes(s.ph) ? s.ph : "idle"; t = sNum(s.t, 0, 1e5, 0); T = sNum(s.T, -50, 200, 24.2); run = sInt(s.run, 0, 1e6); cal = s.cal == null ? null : sNum(s.cal, 0.01, 1e4, null); lastRes = typeof s.lastRes === "string" ? s.lastRes.slice(0, 80) : null;
        const r = s.rs; rs = isObj(r) && typeof r.smp === "string" && Object.prototype.hasOwnProperty.call(SM, r.smp) ? { pts: [], dT: sNum(r.dT, 0, 1000), smp: r.smp, m: sNum(r.m, 0.01, 100, 1), M: r.M == null ? undefined : sNum(r.M, 0, 100) } : null;
        last = t; if (ph === "run" && !rs) ph = "idle"; },
    };
  }

  /* ---------------- past — пастержуулалт (D ба z утга) ---------------- */
  function past(X) {
    const ORG = { lis: ["Listeria monocytogenes", 60, 2.6 * 60, 6.5], cox: ["Coxiella burnetii (Q-халуурал)", 63, 3.4 * 60, 4.3], eco: ["E. coli O157:H7", 60, 0.75 * 60, 5.5], bce: ["Bacillus cereus спор", 100, 3 * 60, 10] };
    const ALP = [63, 4.5 * 60, 5.1], WP = [75, 1200, 25], N0 = 6, TAU = 4;
    const METH = { htst: ["HTST — 72 °C / 15 с", 72, 15], ltlt: ["LTLT — 63 °C / 30 мин", 63, 1800], uht: ["UHT — 135 °C / 2 с", 135, 2] };
    const D = (o, T) => o[1] * 10 ** ((o[0] - T) / o[2]);
    const bx = -1.6, bz = 0.3;
    X.tag(X.add(X.rbox(3.0, 1.1, 1.9, 0.08, "#cbd5e1", { m: 0.6, r: 0.35 }), bx, 0, bz), "Тохируулгат усан/тосон банн (≤150 °C)");
    const wat = X.add(X.box(2.7, 0.03, 1.6, X.mat("#7dd3fc", { op: 0.6, r: 0.1 })), bx, 0.95, bz);
    const bscr = X.screen(1.0, 0.3, { px: 220 }); bscr.mesh.position.set(bx + 0.7, 0.6, bz + 0.96); X.g.add(bscr.mesh);
    X.add(X.cyl(0.08, 0.08, 0.06, "#111827"), bx - 0.9, 0.6, bz + 0.98).rotation.x = Math.PI / 2;
    const bsteam = X.bubbles({ x: bx, z: bz, r: 0.9, y0: 1.0, y1: 2.4, size: 0.08, n: 18, speed: 0.4, color: "#f8fafc" });
    const rack = X.rack(5, { gap: 0.42 }); X.add(rack.g, bx - 0.2, 0.3, bz);
    [0, 1, 3, 4].forEach((i) => { const tb = X.vessel("tube", { r: 0.12, h: 1.25, color: "#fbfaf5", op: 0.95, level: 0.72 }); X.add(tb.g, bx - 0.2 + rack.slots[i][0], 0.38, bz); });
    const grp = new X.T.Group(); X.g.add(grp);
    const tube = X.vessel("tube", { r: 0.12, h: 1.25, color: "#fbfaf5", op: 0.95, level: 0.72 }); grp.add(tube.g); X.tag(tube.g, "Түүхий сүүтэй сорьц (≈10⁶ КНБ/мл) + мэдрэгч");
    grp.add(X.cyl(0.018, 0.018, 1.5, "#334155"));
    const ice = X.vessel("beaker", { r: 0.55, h: 1.0, color: "#e0f2fe", op: 0.4, level: 0.7 }); X.add(ice.g, 1.3, 0, 1.0); X.tag(ice.g, "Мөстэй усан банн (хөргөх)");
    const iceM = X.mat("#eaf7ff", { op: 0.8, r: 0.06 }); [[0.2, 0.1], [-0.2, 0.15], [0.05, -0.25], [-0.15, -0.1]].forEach(([x, z], i) => { const c = X.rbox(0.18, 0.18, 0.18, 0.04, iceM); c.position.set(x, 0.6 + (i % 2) * 0.06, z); c.rotation.y = i; ice.g.add(c); });
    const dev = X.device({ w: 1.9, h: 1.1, d: 1.2, label: "Термометр · цаг", labelY: 0.18, screen: { w: 1.6, h: 0.56, y: 0.74, px: 320 } }); X.add(dev.g, 2.1, 0, -1.4, -0.3); X.tag(dev.g, "Дижитал термометр, хадгалах хугацааны цаг");
    const rec = X.device({ w: 1.9, h: 2.0, d: 0.5, color: "#334155", screen: false }); X.add(rec.g, 3.6, 0, -0.4, -0.55); X.tag(rec.g, "Дугуй диаграмт температур бичигч");
    const rcv = document.createElement("canvas"); rcv.width = rcv.height = 512; const rctx = rcv.getContext("2d"); const rtex = new X.T.CanvasTexture(rcv); rtex.encoding = X.T.sRGBEncoding;
    const disc = new X.T.Mesh(new X.T.CircleGeometry(0.78, 48), new X.T.MeshBasicMaterial({ map: rtex, toneMapped: false })); disc.position.set(0, 1.05, 0.26); rec.g.add(disc);
    const pen = X.box(0.025, 0.7, 0.02, "#dc2626"); pen.position.set(0, 1.05, 0.28); rec.g.add(pen);
    const pet = X.petri({ r: 0.75 }); X.add(pet.g, 2.6, 0, 1.7); X.tag(pet.g, "Петрийн аяга — амьд үлдсэн нян (1 мл тарилга)");
    X.tag(X.add(X.bottle({ label: "Сүү", color: "#f8fafc", h: 1.2 }), -3.8, 0, -1.6), "Түүхий сүү");
    X.label("Банн", [bx, 2.0, bz]); const lblT = X.label("", [bx + 1.4, 2.6, bz + 0.3], { cls: "big" });

    let ph, Tm, t, Lg, La, Lw, th, last, scr = 0, trace = [], cnt = null;
    const slot = [bx - 0.2 + rack.slots[2][0], 0.38, bz], icep = [1.3, 0.08, 1.0], bench = [0.4, 0, 1.6];
    const mv = mover(X, grp);
    const O = () => ORG[X.p.org], lgN = () => Math.max(-2, N0 - Lg);
    const PHN = { idle: "бэлэн", heat: "халааж байна", hold: "барьж байна", cool: "хөргөж байна", done: "дууссан" };
    function paintRec() {
      const c = rctx; c.fillStyle = "#fffdf5"; c.fillRect(0, 0, 512, 512);
      c.strokeStyle = "rgba(37,99,235,.35)"; c.lineWidth = 1.5;
      for (let r = 40; r <= 240; r += 40) { c.beginPath(); c.arc(256, 256, r, 0, 7); c.stroke(); }
      for (let a = 0; a < 12; a++) { c.beginPath(); c.moveTo(256, 256); c.lineTo(256 + 245 * Math.cos(a * Math.PI / 6), 256 + 245 * Math.sin(a * Math.PI / 6)); c.stroke(); }
      c.fillStyle = "#1e3a8a"; c.font = "700 22px Manrope, sans-serif"; c.textAlign = "center"; c.fillText("°C", 256, 30); [40, 80, 120].forEach((v, i) => c.fillText(String(v), 256, 256 - 80 * (i + 1) + 8));
      if (trace.length > 1) { c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.beginPath(); trace.forEach(([a, T], i) => { const r = Math.min(245, T * 2), x = 256 + r * Math.sin(a), y = 256 - r * Math.cos(a); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); }
      rtex.needsUpdate = true;
    }
    function plate(n) {
      const c = pet.ctx; c.fillStyle = "#f4e3b5"; c.beginPath(); c.arc(256, 256, 256, 0, 7); c.fill();
      for (let i = 0; i < Math.min(n, 400); i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 230; c.fillStyle = i % 3 ? "#f8fafc" : "#fde68a"; c.beginPath(); c.arc(256 + r * Math.cos(a), 256 + r * Math.sin(a), 3 + Math.random() * 4, 0, 7); c.fill(); }
      pet.refresh();
    }
    const speed = () => ph === "hold" ? Math.max(1, X.p.t / 12) : 3;
    function go() {
      if (ph !== "idle" && ph !== "done") return X.note("Процесс явагдаж байна", true);
      ph = "heat"; Tm = 4; t = 0; Lg = La = Lw = 0; th = 0; last = -1e9; trace = []; cnt = null; plate(0); X.plotClear(); X.result(null);
      mv.go(slot, 1.0, 0.8); X.step(1); X.step(2); X.sync();
    }
    function finish() {
      ph = "done"; const o = O(), N = 10 ** (N0 - Lg); cnt = N > 300 ? 400 : (() => { let k = 0, p = Math.exp(-N), s = p, u = Math.random(); while (u > s && k < 400) { k++; p *= N / k; s += p; } return k; })(); plate(cnt);
      const alpOk = La >= 2.6, wp = (1 - 10 ** -Lw) * 100, Dh = D([o[1], o[2], o[3]], X.p.T);
      X.result(`${o[0]}: D<sub>${X.p.T}°C</sub> = ${Dh < 0.01 ? Dh.toExponential(1) : Dh.toFixed(Dh < 10 ? 2 : 0)} с (z = ${o[3]} °C) → нийт <b>lg бууралт ${Lg > 99 ? "> 99" : Lg.toFixed(1)}</b>, амьд үлдсэн ${N < 1e-2 ? "< 0.01" : N.toPrecision(2)} КНБ/мл (тарилгад ${cnt > 300 ? "> 300 — тоолох боломжгүй" : cnt + " колони"}). ${Lg >= 5 ? "✅ 5 lg-ээс их бууралт — аюулгүй." : "⚠️ 5 lg хүрээгүй — пастержуулалт хангалтгүй."}${X.p.org === "bce" ? " Спор маш тэсвэртэй — пастержуулалтаар устахгүй (хөргөлтөөр өсөлтийг хязгаарлана)." : ""} Шүлтлэг фосфатаза: <b>${alpOk ? "сөрөг" : "эерэг"}</b> (lg ${La.toFixed(1)}). Сийвэнгийн уургийн денатурац ≈ ${wp.toFixed(0)}%${wp > 30 ? " — «болсон» амт, шим тэжээлийн өөрчлөлт" : ""}.`);
      X.step(5); X.sync();
    }
    return {
      title: "Сүүний пастержуулалт — D ба z утга, lg бууралт",
      goal: "Пастержуулалтын горимоор (HTST, LTLT, UHT) сүүг халааж, бичил биетний дулааны тэсвэрийн D ба z утгаар амьд үлдэлтийг тооцох, шүлтлэг фосфатазын сорилоор горимын зөвийг шалгах, чанарт үзүүлэх нөлөөг үнэлэх.",
      kit: ["Тохируулгат усан/тосон банн (±0.1 °C)", "Нимгэн хананы сорьц, тавиур", "Дижитал термометр, цаг хэмжигч", "Мөстэй усан банн", "Дугуй диаграмт температур бичигч", "Петрийн аяга, тэжээлт орчин (PCA)", "Шүлтлэг фосфатазын (ALP) сорил"],
      theory: "<p>Тогтмол температурт үхэл 1-р эрэмбийн: <b>lg N = lg N₀ − t/D</b>. D — 90% (1 lg) устгах хугацаа.</p><p>D-ийн температураас хамаарал: <b>D(T) = D<sub>ref</sub>·10<sup>(T<sub>ref</sub> − T)/z</sup></b>; z — D-г 10 дахин өөрчлөх температурын зөрүү.</p><p>Хувьсах температурт: <b>lg бууралт = ∫ dt / D(T(t))</b> (халаах, хөргөх үе ч нөлөөлнө).</p><p>HTST 72 °C/15 с ба LTLT 63 °C/30 мин нь Coxiella burnetii-г ≥5 lg бууруулахаар тогтоогдсон. Шүлтлэг фосфатаза (ALP) нь эмгэг төрөгчөөс арай тэсвэртэй тул ALP сөрөг бол зөв пастержуулсан. UHT спорыг устгах ч уураг илүү денатурацад орно.</p>",
      safety: "Халуун банн (≥90 °C, тосон банн 135 °C) түлэх аюултай — хавчаар, бээлий ашигла. Эмгэг төрөгч нянтай ажиллахад BSL-2 нөхцөл, автоклавдаж устгана.",
      steps: ["Түүхий сүүг (≈10⁶ КНБ/мл) нимгэн хананы сорьцонд хийнэ (бэлэн)", "Банныг горимын температурт тохируулна", "Сорьцыг банн-д хийж, сүүний T горимд хүртэл халаана", "Тогтоосон хугацаанд барина (holding)", "Мөстэй усанд хурдан хөргөнө (<10 °C)", "Амьд үлдсэн нянг тарьж тоолж, ALP сорилоор шалгана"],
      params: [{ k: "meth", n: "Горим", opts: Object.entries(METH).map(([k, v]) => [k, v[0]]), v: "htst" }, { k: "T", n: "Температур", u: "°C", min: 55, max: 140, step: 0.5, v: 72 },
        { k: "t", n: "Барих хугацаа", min: 1, max: 1800, step: 1, v: 15, fmt: (v) => (v < 120 ? `${v} с` : `${(v / 60).toFixed(1)} мин`) }, { k: "org", n: "Бичил биет", opts: Object.entries(ORG).map(([k, v]) => [k, v[0]]), v: "cox" }],
      actions: [{ k: "go", n: "Пастержуулах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: "t, с", y: "lg N, КНБ/мл", yr: [-2, 7], type: "line", lines: [{ y: 0, n: "1 КНБ/мл", c: "#16a34a" }, { y: 1, n: "5 lg бууралт", c: "#e11d48" }] },
      cols: ["t, с", "T, °C", "lg N", "lg бууралт"],
      view: { pos: [1.4, 5.0, 10.4], target: [-0.3, 1.1, 0] },
      reset() { ph = "idle"; Tm = 4; t = 0; Lg = La = Lw = 0; th = 0; trace = []; cnt = null; mv.set(bench); plate(0); paintRec(); X.plotClear(); X.result(null); X.step(0); },
      onParam(k) { if (k === "meth") { const m = METH[X.p.meth]; X.setParam("T", m[1]); X.setParam("t", m[2]); } if (k !== "org" || ph === "idle") X.step(1); },
      onAction(k) {
        if (k === "go") go();
        else if (k === "rec") { X.row([+t.toFixed(1), +Tm.toFixed(1), +lgN().toFixed(2), +Math.min(99, Lg).toFixed(2)]); }
      },
      tick(dt) {
        mv.tick(dt);
        if (ph !== "idle" && ph !== "done" && !mv.busy) {
          const h = dt * speed(), n = Math.max(1, Math.ceil(h / 0.25)), Tb = ph === "cool" ? 2 : X.p.T, o = O(), od = [o[1], o[2], o[3]];
          for (let i = 0; i < n; i++) {
            const s = h / n; t += s; Tm = Tb + (Tm - Tb) * Math.exp(-s / TAU);
            Lg += s / D(od, Tm); La += s / D(ALP, Tm); Lw += s / D(WP, Tm);
            if (ph === "heat" && Tm >= X.p.T - 0.5) { ph = "hold"; th = 0; X.step(3); }
            else if (ph === "hold") { th += s; if (th >= X.p.t) { ph = "cool"; mv.go(icep, 1.0, 0.9); X.step(4); break; } }
            else if (ph === "cool" && Tm < 10) { finish(); break; }
          }
          if (t - last >= Math.max(0.5, (X.p.t + 40) / 200)) { last = t; X.plot(0, +t.toFixed(1), +lgN().toFixed(3)); trace.push([t / (X.p.t + 60) * 5.5, Tm]); }
        }
        bsteam.set(X.p.T > 80 ? Math.min(1, (X.p.T - 80) / 40) : 0);
        pen.position.y = 1.05 + Math.min(0.75, Tm * 0.0047) - 0.0;
        disc.rotation.z = -(trace.length ? trace[trace.length - 1][0] : 0);
        if ((scr += dt) > 0.15) { scr = 0; paintRec(); bscr.set(`${X.p.T > 100 ? "ТОС" : "УС"} ${(+X.p.T).toFixed(1)} °C`);
          dev.scr.set([`${Tm.toFixed(1)} °C`, ph === "hold" ? `барих ${Math.max(0, X.p.t - th).toFixed(0)} с` : PHN[ph]]); lblT.set(`T(сүү) = ${Tm.toFixed(1)} °C`); }
      },
      read: () => [["T (сүү)", Tm.toFixed(1), "°C"], ["Шат", ph === "hold" ? `барьж байна (${Math.max(0, X.p.t - th).toFixed(0)} с)` : PHN[ph]], ["lg N", lgN().toFixed(2), "КНБ/мл"], ["lg бууралт", Lg > 99 ? "> 99" : Lg.toFixed(2)], ["ALP сорил", ph === "done" ? (La >= 2.6 ? "сөрөг" : "эерэг") : "—"]],
      busy: () => ph !== "idle" && ph !== "done",
      snap: () => ({ ph, Tm, t, Lg, La, Lw, th }),
      // ph — PHN-ийн түлхүүр; бусад нь төгсгөлөг тоо (tick-д += ба .toFixed, finish() → X.result)
      load(s) { if (!s) return; ph = typeof s.ph === "string" && Object.prototype.hasOwnProperty.call(PHN, s.ph) ? s.ph : "idle"; Tm = sNum(s.Tm, -50, 200, 4); t = sNum(s.t, 0, 1e6); th = sNum(s.th, 0, 1e6);
        Lg = sNum(s.Lg, 0, 1e300); La = sNum(s.La, 0, 1e300); Lw = sNum(s.Lw, 0, 1e300); mv.set(ph === "idle" ? bench : ph === "cool" || ph === "done" ? icep : slot); last = t; },
    };
  }

  const HM = { phase, cp, dsc, flash, cond, furnace, cool, bomb, past };
  L.sim("heat", (X, mode, sub) => (HM[mode] || phase)(X, sub));
}

/* ======================= rate — урвалын хурд ======================= */
{
  const RG = 8.314, K0 = 273.15;
  const arr = (Ea, T, Tr) => Math.exp(-Ea / RG * (1 / (T + K0) - 1 / (Tr + K0))); // Аррениусын харьцаа k(T)/k(Tr)
  const ctmi = (T, a, o, b) => T <= a || T >= b ? 0 : ((T - b) * (T - a) ** 2) / ((o - a) * ((o - a) * (T - o) - (o - b) * (o + a - 2 * T))); // кардинал температурын загвар (Rosso)
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const RPAL = ["#2563eb", "#e11d48", "#16a34a", "#f59e0b", "#7c3aed", "#0891b2"];
  const fN = (v) => { const a = Math.abs(v); return a >= 100 ? v.toFixed(0) : a >= 10 ? (+v.toFixed(1)).toString() : a >= 1 ? v.toFixed(1) : (+v.toFixed(2)).toString(); };
  // Гүйлт бүрийг нэртэй тусдаа цуваагаар (шинэ гүйлт нэмэгдэхэд нэрсийг шинэчилж бүх цэгийг дахин зурна)
  const runsChart = (X, runs) => { X.chartCfg({ series: runs.map((r, i) => ({ n: r.n, c: RPAL[i % 6] })) }); runs.forEach((r, i) => X.plotSet(i, r.pts)); };
  // Мониторын канвас дээрх жижиг график: o = {x0,x1,y0,y1,xl,yl,ttl,ser:[{pts,c}],hl:[{y,c}]}
  function mgraph(c, x, y, w, h, o) {
    c.save(); c.translate(x, y); c.fillStyle = "#0b1222"; c.fillRect(0, 0, w, h);
    const l0 = 80, r0 = 20, t0 = o.ttl ? 56 : 20, b0 = 60, pw = w - l0 - r0, ph = h - t0 - b0;
    const X0 = o.x0 ?? 0, X1 = o.x1 > X0 ? o.x1 : X0 + 1, Y0 = o.y0 ?? 0, Y1 = o.y1 > Y0 ? o.y1 : Y0 + 1;
    const px = (v) => l0 + (v - X0) / (X1 - X0) * pw, py = (v) => t0 + ph - (v - Y0) / (Y1 - Y0) * ph;
    c.font = "600 22px Manrope, system-ui, sans-serif"; c.lineWidth = 1.5;
    for (let i = 0; i <= 4; i++) {
      const gy = t0 + ph * i / 4, gx = l0 + pw * i / 4;
      c.strokeStyle = "rgba(148,163,184,.22)"; c.beginPath(); c.moveTo(l0, gy); c.lineTo(l0 + pw, gy); c.moveTo(gx, t0); c.lineTo(gx, t0 + ph); c.stroke();
      c.fillStyle = "#94a3b8"; c.textAlign = "right"; c.fillText(fN(Y1 - (Y1 - Y0) * i / 4), l0 - 9, gy + 7);
      c.textAlign = "center"; c.fillText(fN(X0 + (X1 - X0) * i / 4), gx, t0 + ph + 28);
    }
    c.fillStyle = "#cbd5e1"; c.font = "700 22px Manrope, system-ui, sans-serif"; c.fillText(o.xl || "", l0 + pw / 2, h - 6);
    c.save(); c.translate(22, t0 + ph / 2); c.rotate(-Math.PI / 2); c.fillText(o.yl || "", 0, 0); c.restore();
    if (o.ttl) { c.textAlign = "left"; c.fillStyle = "#7dd3fc"; c.font = "800 28px Manrope, system-ui, sans-serif"; c.fillText(o.ttl, 16, 37); }
    c.save(); c.beginPath(); c.rect(l0, t0, pw, ph); c.clip(); c.lineJoin = "round";
    for (const l of o.hl || []) { c.strokeStyle = l.c; c.setLineDash([12, 9]); c.lineWidth = 2.5; c.beginPath(); c.moveTo(l0, py(l.y)); c.lineTo(l0 + pw, py(l.y)); c.stroke(); c.setLineDash([]); }
    c.lineWidth = 4.5;
    for (const s of o.ser || []) { const P = s.pts; if (!P || !P.length) continue; c.strokeStyle = s.c; c.beginPath(); for (let i = 0; i < P.length; i++) { const a = px(P[i][0]), b = py(P[i][1]); i ? c.lineTo(a, b) : c.moveTo(a, b); } c.stroke(); }
    c.restore(); c.restore();
  }
  // Хуваарьтай тунгалаг хавтгай (тариур, хэмжих цилиндр, шугам): n зураас, every тутамд тоо
  function marks(X, len, th, n, every, lab, vert, color = "rgba(15,23,42,.88)") {
    const cv = document.createElement("canvas"); cv.width = vert ? 128 : 1024; cv.height = vert ? 1024 : 128;
    const c = cv.getContext("2d"); c.strokeStyle = c.fillStyle = color; c.lineWidth = 3; c.font = "800 30px Manrope, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    for (let i = 0; i <= n; i++) {
      const f = 24 + 976 * i / n, mj = i % every === 0;
      if (vert) { const yy = 1024 - f; c.beginPath(); c.moveTo(0, yy); c.lineTo(mj ? 50 : 28, yy); c.stroke(); if (mj && lab) c.fillText(lab(i), 90, yy); }
      else { c.beginPath(); c.moveTo(f, 128); c.lineTo(f, mj ? 78 : 100); c.stroke(); if (mj && lab) c.fillText(lab(i), f, 44); }
    }
    const t = new X.T.CanvasTexture(cv); t.encoding = X.T.sRGBEncoding; t.anisotropy = 4;
    const m = new X.T.Mesh(new X.T.PlaneGeometry(vert ? th : len, vert ? len : th), new X.T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, side: X.T.DoubleSide }));
    m.renderOrder = 3; return m;
  }
  const mkFrac = (i, n) => (24 + 976 * i / n) / 1024; // хуваарийн i-р зураасны байрлал (0..1)
  // Усан банн: шилэн сав + ус
  function bath(X, w, h, d, x, z, name = "Усан банн (термостат)") {
    const g = new X.T.Group(); X.add(g, x, 0, z);
    const tank = X.box(w, h, d, X.glass()); tank.renderOrder = 2; g.add(tank); X.tag(tank, name);
    const wh = h * 0.74, water = X.box(w - 0.06, wh, d - 0.06, X.mat("#8fd3f4", { op: 0.26 })); water.position.y = 0.03; g.add(water);
    return { g, wy: wh + 0.03 };
  }
  // Өнгө нь өөрчлөгдөх (хуваалцдаггүй) материал
  const tubeA = (X, ...a) => X.add(X.tube(...a)); // X.tube нь X.g-д нэмдэггүй
  const dynMat = (X, hex, o = {}) => { const m = new X.T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 }); if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; } return m; };
  const M = {};

  /* ---------- gas: Mg + HCl → H₂ (хийн тариур); sub kin — Аррениус ---------- */
  M.gas = (X, sub) => {
    const kin = sub === "kin", T3 = X.T, nMg0 = 0.08 / 24.305, SPD = 3, x0 = -1.7, sy = 2.3, sz = 0.3, bx = -4.0, bz = 0.3;
    const FORM = { rib: ["тууз", 1], turn: ["үртэс", 3], pow: ["нунтаг", 10] };
    /* ---- 3D ---- */
    bath(X, 2.3, 1.25, 1.9, bx, bz);
    const fl = X.vessel("flask", { r: 0.62, h: 1.5, color: "#cfe6ff", op: 0.5, level: 0.3 }); X.add(fl.g, bx, 0.04, bz); X.tag(fl.g, "Конус колба — 50 мл HCl");
    X.tag(X.add(X.cyl(0.21, 0.17, 0.3, "#7f1d1d", { r: 0.7 }), bx, 1.42, bz), "Резин бөглөө");
    const mg = X.add(X.box(0.4, 0.022, 0.07, "#d4d8de", { m: 0.85, r: 0.3 }), bx, 0.1, bz); mg.visible = false; X.tag(mg, "Магни (Mg)");
    const bub = X.bubbles({ parent: fl.g, r: 0.32, y0: 0.07, y1: () => fl.y, size: 0.022, n: 60, speed: 1.3 });
    tubeA(X, [[bx, 1.7, bz], [bx, 2.6, bz], [bx + 0.5, 2.85, bz], [x0 - 0.9, 2.85, sz], [x0 - 0.45, sy, sz]], 0.04, X.mat("#8aa0b8", { op: 0.85 }));
    const brl = X.add(X.cyl(0.26, 0.26, 3.2, X.glass(), { open: true }), x0, sy, sz); brl.rotation.z = -Math.PI / 2; brl.renderOrder = 2; X.tag(brl, "Хийн тариур 100 мл");
    X.add(X.cyl(0.07, 0.07, 0.45, X.glass()), x0 - 0.45, sy, sz).rotation.z = -Math.PI / 2;
    X.add(marks(X, 3.0, 0.32, 50, 5, (i) => i * 2, false), x0 + 1.6, sy + 0.05, sz + 0.27);
    const pl = new T3.Group(); X.add(pl, x0, sy, sz);
    const pd = X.cyl(0.245, 0.245, 0.1, "#334155", { r: 0.6 }); pd.rotation.z = -Math.PI / 2; pl.add(pd);
    const pr = X.cyl(0.05, 0.05, 3.2, "#e2e8f0", { r: 0.4 }); pr.rotation.z = -Math.PI / 2; pr.position.x = 0.1; pl.add(pr);
    const pk = X.cyl(0.22, 0.22, 0.08, "#e2e8f0"); pk.rotation.z = -Math.PI / 2; pk.position.x = 3.3; pl.add(pk);
    X.tag(pl, "Поршень — хий түрэхэд гадагш гарна");
    [x0 + 0.45, x0 + 2.75].forEach((x) => { X.add(X.rbox(0.16, sy - 0.22, 0.16, 0.04, "#475569", { r: 0.5 }), x, 0, sz); X.add(X.rbox(0.6, 0.08, 0.6, 0.03, "#334155"), x, 0, sz); });
    const th = X.device({ w: 1.0, h: 1.5, d: 0.8, color: "#e2e8f0", screen: { w: 0.78, h: 0.38, y: 1.12, px: 256 }, knobs: [[0, 0.5]] }); X.add(th.g, bx + 1.7, 0, bz - 1.5, -0.2); X.tag(th.g, "Термостат — усан банны температур");
    let mon = null, tmr = null;
    if (kin) { mon = X.monitor({ w: 3.6, h: 2.2 }); X.add(mon.g, 4.4, 0, -2.0, -0.45); X.tag(mon.g, "Компьютер — гүйлтүүдийн V–t муруй"); }
    else { tmr = X.device({ w: 1.8, h: 1.0, d: 1.0, label: "Секундомер", screen: { w: 1.4, h: 0.48, y: 0.66 } }); X.add(tmr.g, 3.2, 0, -1.6, -0.3); X.tag(tmr.g, "Секундомер"); }
    X.add(X.bottle({ label: "HCl", color: "#0e7490" }), 0.6, 0, -2.4); X.add(X.bottle({ label: "Mg", color: "#6b7280", h: 0.8, r: 0.3 }), 1.5, 0, -2.5);
    const lbV = X.label("", [x0 + 1.6, sy + 0.75, sz], { cls: "big" }); X.label("Хийн тариур", [x0 + 1.6, sy + 1.35, sz]); X.label("Усан банн", [bx, 1.55, bz + 1.1]);

    /* ---- загвар: dn/dt = −k·S·(n/n₀)^(2/3)·[HCl], k = A·e^(−Eₐ/RT) ---- */
    let run = null, runs = [], kpts = [], acc = 0, rNow = 0;
    const Vof = (r) => (nMg0 - r.nMg) * RG * (r.T + K0) / 101325 * 1e6;
    const kOf = (r) => 8e-5 * arr(32000, r.T, 25) * r.e;
    const r0of = (r) => { const Vm = Vof({ nMg: 0, T: r.T }) * 0.6; let P = r.pts.filter((p) => p[0] <= 10.01 && p[1] <= Vm); if (P.length < 3) P = r.pts.slice(0, 3); const f = X.linfit(P); return f ? Math.max(0, f.a) : 0; };
    function start() {
      if (run && !run.done) { X.note("Урвал явж байна — дуусахыг хүлээнэ үү"); return; }
      const f = FORM[X.p.form] || FORM.rib;
      run = { n: kin ? `${X.p.T} °C, ${(+X.p.c).toFixed(1)} М` : `${(+X.p.c).toFixed(1)} М, ${X.p.T} °C, ${f[0]}`, c: +X.p.c, T: +X.p.T, S: f[1], f: f[0], nMg: nMg0, hcl: X.p.c * 0.05, t: 0, V: 0, lp: 0, pts: [[0, 0]], r0: null, done: false, e: 1 + X.noise(0.03) };
      runs.push(run); if (runs.length > 6) runs.shift();
      if (!kin) runsChart(X, runs);
      mg.visible = true; mg.scale.set(...(X.p.form === "pow" ? [0.8, 0.5, 4] : X.p.form === "turn" ? [0.45, 2.5, 1.6] : [1, 1, 1]));
      X.step(2); X.sync();
    }
    function addKin(r) {
      const k = r.r0 / (r.c * r.S), x = 1000 / (r.T + K0);
      kpts.push([r.T, +x.toFixed(4), +r.r0.toFixed(3), +k.toFixed(4), +Math.log(k).toFixed(3)]);
      X.plotSet(0, kpts.map((p) => [p[1], p[4]])); X.step(3); kinRes();
    }
    function kinRes(pre) {
      const nT = new Set(kpts.map((p) => p[0])).size;
      if (nT < 3) { X.result((pre ? pre + "<br>" : "") + `Аррениусын шулуунд дор хаяж 3 өөр температурт хэмжилт хэрэгтэй (одоо ${nT}).`); return; }
      const f = X.linfit(kpts.map((p) => [p[1], p[4]])), Ea = -f.a * RG;
      X.result(`ln k – 1/T шулууны налалт = ${f.a.toFixed(3)}·10³ К (R² = ${f.r2.toFixed(3)}) → <b>Eₐ = −налалт·R = ${Ea.toFixed(1)} кЖ/моль</b> (загварын утга 32 кЖ/моль, зөрүү ${((Ea - 32) / 32 * 100).toFixed(1)} %). Температур 10 °C өсөхөд хурд ≈ ${Math.exp(Ea * 1000 / RG * (1 / 298.15 - 1 / 308.15)).toFixed(2)} дахин нэмэгдэнэ.`);
      X.step(5);
    }
    function finish() {
      const r = run; r.done = true; if (r.r0 == null) { r.r0 = r0of(r); if (kin) addKin(r); }
      X.step(4); if (runs.length > 1) X.step(5);
      const Vt = Vof(r), n = 101325 * Vt * 1e-6 / (RG * (r.T + K0));
      let h = `Урвал ${r.t.toFixed(0)} с-д дууслаа. V(H₂) = <b>${Vt.toFixed(1)} мл</b> (T = ${(r.T + K0).toFixed(0)} К) → n = pV/RT = ${(n * 1e3).toFixed(2)}·10⁻³ моль; онолоор n(Mg) = 0.080/24.31 = ${(nMg0 * 1e3).toFixed(2)}·10⁻³ моль (${(n / nMg0 * 100).toFixed(1)} %). Эхний хурд r₀ = <b>${r.r0.toFixed(2)} мл/с</b>.`;
      if (!kin && runs.length > 1) h += "<br>Харьцуулалт: " + runs.filter((q) => q.r0 != null).map((q) => `${q.n} — ${q.r0.toFixed(2)} мл/с`).join("; ") + ".";
      if (kin) kinRes(h); else X.result(h);
      X.sync();
    }
    function sim(h) {
      const r = run, n = Math.ceil(h / 0.02), d = h / n;
      for (let i = 0; i < n && !r.done; i++) {
        const rate = kOf(r) * r.S * Math.pow(r.nMg / nMg0, 2 / 3) * Math.max(0, r.hcl / 0.05), dn = Math.min(r.nMg, rate * d);
        r.nMg -= dn; r.hcl -= 2 * dn; r.t += d;
        if (r.nMg < nMg0 * 2e-4 || r.t > 900) { r.V = Vof(r); r.pts.push([+r.t.toFixed(1), +r.V.toFixed(1)]); if (!kin) X.plot(runs.indexOf(r), +r.t.toFixed(1), +r.V.toFixed(1)); finish(); }
      }
      r.V = Vof(r);
      rNow = r.done ? 0 : kOf(r) * r.S * Math.pow(r.nMg / nMg0, 2 / 3) * (r.hcl / 0.05) * RG * (r.T + K0) / 101325 * 1e6;
      if (!r.done && r.t - r.lp >= 0.5) { r.lp = r.t; const p = [+r.t.toFixed(1), +Math.max(0, r.V + X.noise(0.2)).toFixed(1)]; r.pts.push(p); if (r.pts.length > 400) r.pts.splice(1, 1); if (!kin) X.plot(runs.indexOf(r), p[0], p[1]); }
      if (!r.done && r.r0 == null && r.t >= 10) { r.r0 = r0of(r); if (kin) addKin(r); }
    }
    function render() {
      const r = run, V = r ? r.V : 0;
      th.scr.set([`${(+X.p.T).toFixed(1)} °C`, "усан банн"]);
      lbV.set(`V = ${V.toFixed(1)} мл`);
      if (tmr) tmr.scr.set([`${(r ? r.t : 0).toFixed(1)} с`, `V ${V.toFixed(1)} мл`]);
      if (mon) { mgraph(mon.ctx, 0, 0, mon.W, mon.H, { x1: Math.max(60, ...runs.map((q) => q.t)), y1: 100, xl: "t, с", yl: "V(H₂), мл", ttl: `Гүйлтүүд (${runs.length}) — эхний налалт r₀ → k`, ser: runs.map((q, i) => ({ pts: q.pts, c: RPAL[i % 6] })) }); mon.refresh(); }
    }
    return {
      title: kin ? "Кинетик: Аррениусын тэгшитгэл (Mg + HCl, хийн тариур)" : "Урвалын хурд: Mg + 2HCl → MgCl₂ + H₂↑ (хийн тариур)",
      goal: kin ? "Хэд хэдэн температурт урвалын хурдны тогтмол k-г хэмжиж, ln k – 1/T шулуунаас идэвхжлийн энерги Eₐ-г тодорхойлох." : "Ялгарсан устөрөгчийн эзэлхүүнийг хугацаанаас хамааруулан хэмжиж, концентрац, температур, гадаргуугийн талбай урвалын хурдад хэрхэн нөлөөлөхийг судлах.",
      kit: ["Конус колба 100 мл, резин бөглөө", "Хийн тариур 100 мл (1 мл хуваарьтай)", "Хийн дамжуулах хоолой", "Усан банн, термостат", "Секундомер", "Mg тууз/үртэс/нунтаг 0.080 г", "HCl 0.5–2 М, 50 мл", "Хэмжих цилиндр 50 мл"],
      theory: "<p>Mg + 2HCl → MgCl₂ + H₂↑. Хурд: <b>v = dV/dt</b>; хатуу биет оролцох тул v = k·S·[HCl]<sup>n</sup> (S — Mg-ийн гадаргуу, n ≈ 1). Mg жижгэрэхэд S ∝ m<sup>2/3</sup> тул муруй тэгширнэ.</p><p>Аррениусын тэгшитгэл: <b>k = A·e<sup>−Eₐ/RT</sup></b>, ln k = ln A − Eₐ/(R·T). ln k – 1/T график шулуун, налалт = −Eₐ/R (R = 8.314 Ж/(моль·К)).</p><p>Хийн эзэлхүүн: n = pV/RT; 0.080 г Mg (3.29 ммоль) → 25 °C-д ≈ 80 мл H₂. Нунтаг Mg-ийн гадаргуу их тул хурд олон дахин их, харин нийт эзэлхүүн өөрчлөгдөхгүй.</p>",
      safety: "HCl арьс, нүд түлэх аюултай — нүдний шил, бээлий өмсөнө. H₂ шатамхай: ил гал ойртуулахгүй, сайн агааржуулалттай орчинд ажиллана. Тариурын поршень гацахаас сэргийлж хийн эзэлхүүн 100 мл-ээс хэтрэхгүй байхаар Mg-ийн массыг сонгоно.",
      steps: kin ? ["Колбонд 50 мл HCl хийж, усан баннаар температурыг тохируулна (бэлэн)", "Тариурыг 0 дээр тааруулж, битүүмжлэлийг шалгана (бэлэн)", "«Mg хийх» — Mg хийж бөглөөг таглан секундомерыг эхлүүлнэ", "Эхний 10 с-ийн налалтаас r₀, k = r₀/([HCl]·S)-г олно", "Урвал дуусахыг хүлээж, хийн эзэлхүүнийг шалгана", "3–5 өөр температурт давтаж, ln k – 1/T графикаас Eₐ-г тооцоолно"]
        : ["Колбонд 50 мл HCl хийж, усан баннаар температурыг тохируулна (бэлэн)", "Тариурыг 0 дээр тааруулж, битүүмжлэлийг шалгана (бэлэн)", "«Mg хийх» — Mg хийж бөглөөг шууд таглан секундомерыг эхлүүлнэ", "Тогтмол хугацаанд хийн эзэлхүүнийг бүртгэнэ", "Урвал дуусахад нийт эзэлхүүнийг онолын утгатай харьцуулна", "Концентрац, температур, гадаргууг өөрчилж давтан харьцуулна"],
      params: [{ k: "c", n: "HCl-ийн концентрац", u: "М", min: 0.5, max: 2, step: 0.1, v: 1 }, { k: "T", n: "Усан банны температур", u: "°C", min: 10, max: 50, step: 1, v: 25 }, { k: "form", n: "Магнийн хэлбэр (гадаргуу)", opts: [["rib", "Тууз (×1)"], ["turn", "Үртэс (×3)"], ["pow", "Нунтаг (×10)"]], v: "rib" }],
      actions: [{ k: "go", n: "Mg хийх", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: kin ? { x: "1/T, 10⁻³ К⁻¹", y: "ln k", type: "scatter", fit: true } : { x: "t, с", y: "V(H₂), мл", type: "line", yr: [0, 100] },
      cols: kin ? ["T, °C", "1/T, 10⁻³ К⁻¹", "r₀, мл/с", "k", "ln k"] : ["Гүйлт", "t, с", "V(H₂), мл", "[HCl], М", "T, °C", "Mg"],
      view: { pos: [-1.1, 4.6, 10.4], target: [-1.2, 1.5, 0] },
      reset() { run = null; runs = []; kpts = []; rNow = 0; mg.visible = false; bub.set(0); pl.position.x = x0 + 0.17; X.plotClear(); X.result(null); X.step(0); X.step(1); render(); },
      onParam() { if (run && !run.done) X.note("Шинэ утга дараагийн гүйлтэд хэрэглэгдэнэ"); },
      onAction(k) {
        if (k === "go") start();
        else if (k === "rec") {
          if (kin) { const r = [...runs].reverse().find((q) => q.r0 != null); if (!r) { X.note("Эхлээд урвалыг 10 с-ээс дээш явуулна уу", true); return; } X.row([r.T, +(1000 / (r.T + K0)).toFixed(4), +r.r0.toFixed(3), +(r.r0 / (r.c * r.S)).toFixed(4), +Math.log(r.r0 / (r.c * r.S)).toFixed(3)]); }
          else { const r = run; X.row([runs.length ? runs.indexOf(r) + 1 : 0, r ? +r.t.toFixed(1) : 0, r ? +r.V.toFixed(1) : 0, r ? r.c : +X.p.c, r ? r.T : +X.p.T, r ? r.f : FORM[X.p.form][0]]); X.step(3); }
        }
      },
      tick(dt) {
        if (run && !run.done) sim(dt * SPD);
        bub.set(run && !run.done ? Math.min(1, 0.15 + rNow / 4) : 0);
        const V = run ? Math.min(100, run.V) : 0; pl.position.x = x0 + 0.17 + 2.86 * V / 100;
        if (run) { const s = Math.cbrt(run.nMg / nMg0); mg.visible = s > 0.05; mg.scale.x = (X.p.form === "pow" ? 0.8 : X.p.form === "turn" ? 0.45 : 1) * Math.max(0.05, s); }
        acc += dt; if (acc > 0.1) { acc = 0; render(); }
      },
      read: () => { const r = run; return [["t", r ? r.t.toFixed(1) : "0.0", "с"], ["V(H₂)", r ? r.V.toFixed(1) : "0.0", "мл"], ["Хурд", rNow.toFixed(2), "мл/с"], kin ? ["ln k", kpts.length ? kpts[kpts.length - 1][4].toFixed(2) : "—"] : ["[HCl]", r ? (r.hcl / 0.05).toFixed(2) : (+X.p.c).toFixed(2), "М"]]; },
      busy: () => !!run && !run.done,
      snap: () => ({ r: run && { n: run.n, c: run.c, T: run.T, S: run.S, f: run.f, nMg: run.nMg, hcl: run.hcl, t: run.t, done: run.done, r0: run.r0, e: run.e }, k: kpts }),
      // kpts — 5 тоотой мөрүүд; гүйлт — тоонуудыг мужид, хэлбэрийг FORM-оос, нэрийг (n — finish() → X.result) дахин бүтээнэ
      load(s) { if (!s) return; kpts = (Array.isArray(s.k) ? s.k.slice(-200) : []).filter((p) => Array.isArray(p) && p.length >= 5).map((p) => p.slice(0, 5).map((v) => sNum(v, -1e6, 1e6)));
        if (kin) X.plotSet(0, kpts.map((p) => [p[1], p[4]]));
        const q = s.r; if (isObj(q)) { const fm = Object.values(FORM).find((f) => f[0] === q.f) || FORM.rib, c = sNum(q.c, 0.1, 5, 1), T = sNum(q.T, 0, 100, 25), t = sNum(q.t, 0, 1000);
          run = { n: kin ? `${T} °C, ${c.toFixed(1)} М` : `${c.toFixed(1)} М, ${T} °C, ${fm[0]}`, c, T, S: fm[1], f: fm[0], nMg: sNum(q.nMg, 0, nMg0, nMg0), hcl: sNum(q.hcl, -1, 1, c * 0.05), t, V: 0, lp: t, pts: [[0, 0]], r0: q.r0 == null ? null : sNum(q.r0, 0, 1e4), done: !!q.done, e: sNum(q.e, 0.5, 1.5, 1) };
          run.V = Vof(run); runs = [run]; if (!kin) runsChart(X, runs); } },
    };
  };

  /* ---------- reactor: үечилсэн реактор A → B → C ---------- */
  M.reactor = (X) => {
    const T3 = X.T, SPD = 2, A0 = 2, E1 = 60000, E2 = 95000, k1r = 0.05, k2r = 0.02, H1 = 40000, H2 = 30000, RCP = 3800;
    const SC = { lab: ["Лаборатори 1 л", 1], pilot: ["Пилот 100 л", 100], plant: ["Үйлдвэр 10 м³", 10000] };
    /* ---- 3D ---- */
    const rx = -2.0, rz = 0.2;
    X.add(X.cyl(1.08, 1.12, 0.26, "#475569", { m: 0.4, r: 0.4 }), rx, 0, rz);
    const jk = X.add(X.cyl(1.0, 1.0, 2.7, X.glass(), { open: true }), rx, 0.25, rz); jk.renderOrder = 2; X.tag(jk, "Хүрэм — термостатын шингэн эргэлдэнэ");
    const jm = dynMat(X, "#fdba74", { op: 0.16 }); X.add(new T3.Mesh(new T3.CylinderGeometry(0.97, 0.97, 2.5, 32, 1, true).translate(0, 1.25, 0), jm), rx, 0.3, rz);
    const ves = X.vessel("beaker", { r: 0.78, h: 2.55, color: "#fef3c7", op: 0.85, level: 0.12 }); X.add(ves.g, rx, 0.27, rz); X.tag(ves.g, "Реакторын шилэн сав");
    X.add(X.cyl(1.1, 1.1, 0.16, "#334155", { m: 0.5, r: 0.4 }), rx, 2.95, rz);
    X.tag(X.add(X.rbox(0.66, 0.95, 0.66, 0.08, "#1f2937", { r: 0.4 }), rx, 3.11, rz), "Дээрээс хутгагч мотор");
    const imp = new T3.Group(); X.add(imp, rx, 0, rz);
    const sh = X.cyl(0.035, 0.035, 2.6, "#cbd5e1", { m: 0.85, r: 0.25 }); sh.position.y = 0.5; imp.add(sh);
    for (let i = 0; i < 4; i++) { const b = X.box(0.5, 0.14, 0.035, "#94a3b8", { m: 0.8, r: 0.3 }); b.position.set(Math.cos(i * Math.PI / 2) * 0.28, 0.5, Math.sin(i * Math.PI / 2) * 0.28); b.rotation.y = -i * Math.PI / 2; b.rotation.x = 0.5; imp.add(b); }
    X.tag(imp, "Хутгуур (сэнс)");
    const thm = X.device({ w: 1.6, h: 1.8, d: 1.3, label: "Термостат", screen: { w: 1.2, h: 0.5, y: 1.42 }, knobs: [[-0.45, 0.72], [0.45, 0.72]] }); X.add(thm.g, 0.9, 0, -1.7); X.tag(thm.g, "Термостат (циркулятор) — хүрмийн температур");
    tubeA(X, [[0.4, 0.5, -1.05], [-0.2, 0.25, -0.6], [rx + 0.95, 0.45, rz - 0.3]], 0.06, "#1e3a8a"); tubeA(X, [[1.4, 1.0, -1.05], [0.6, 2.8, -0.6], [rx + 0.95, 2.7, rz - 0.3]], 0.06, "#b91c1c");
    const vlv = X.add(X.cyl(0.07, 0.07, 0.55, "#94a3b8", { m: 0.7, r: 0.3 }), rx, 0.42, rz + 0.75); vlv.rotation.x = Math.PI / 2;
    const hnd = X.add(X.box(0.32, 0.06, 0.08, "#dc2626"), rx, 0.52, rz + 1.2);
    X.tag(vlv, "Дээж авах хавхлага — дарж дээж авах", () => sample()); X.tag(hnd, "Дээж авах хавхлага — дарж дээж авах", () => sample());
    const mon = X.monitor({ w: 3.4, h: 2.1 }); X.add(mon.g, 4.1, 0, -1.2, -0.32); X.tag(mon.g, "Удирдлагын дэлгэц (SCADA) — температурын чиг");
    const rk = X.rack(6, { gap: 0.42 }); X.add(rk.g, 1.4, 0, 1.6); X.tag(rk.g, "Дээжийн сорьцууд");
    const vials = rk.slots.map(([x, y, z]) => { const v = X.vessel("tube", { r: 0.12, h: 0.9, color: "#fef3c7", op: 0.8, level: 0 }); X.add(v.g, 1.4 + x, y, 1.6 + z); return v; });
    X.label("Хүрэмтэй реактор", [rx, 4.45, rz]); const lbT = X.label("", [rx + 1.45, 2.3, rz + 0.5], { cls: "big" });

    /* ---- загвар ---- */
    let on = false, fin = false, t = 0, CA = A0, CB = 0, CC = 0, Tr = 80, lastB = 0, peak = null, dTmax = 0, lp = -1, ns = 0, acc = 0, hist = [], warned = false;
    const kk = (T) => [k1r * arr(E1, T, 80), k2r * arr(E2, T, 80)];
    const eta = () => 1 - Math.exp(-X.p.rpm / 120); // хутгалтын (массын шилжилтийн) үр ашиг
    const uav = () => 30 * Math.pow(SC[X.p.sc][1], -1 / 3) * Math.pow(X.p.rpm / 300, 0.4); // UA/V, Вт/(л·К)
    const liq = () => mix(mix("#fef9c3", "#f97316", CB / (A0 * 0.55)), "#7c2d12", CC / A0 * 1.2);
    function result() {
      const [k1, k2] = kk(+X.p.T), tth = Math.log(k2 / k1) / (k2 - k1), Yth = Math.pow(k1 / k2, k2 / (k2 - k1)), p = peak;
      X.result(`B-ийн оргил: t<sub>opt</sub> = <b>${p.t.toFixed(1)} мин</b>, гарц Y<sub>B</sub> = B/A₀ = <b>${(p.CB / A0 * 100).toFixed(1)} %</b>, хувирал X = ${((1 - p.CA / A0) * 100).toFixed(1)} %, сонгомол чанар S = B/(B+C) = <b>${(p.CB / Math.max(1e-9, p.CB + p.CC) * 100).toFixed(1)} %</b>. Тогтмол ${X.p.T} °C-д онолоор t<sub>max</sub> = ln(k₂/k₁)/(k₂−k₁) = ${tth.toFixed(1)} мин, Y<sub>max</sub> = ${(Yth * 100).toFixed(1)} %.`
        + (dTmax > 5 ? ` ⚠️ Экзотерм дулааны улмаас температур <b>${dTmax.toFixed(1)} К</b> хэтэрсэн (${SC[X.p.sc][0]}): масштаб томрох тусам UA/V ∝ V<sup>−1/3</sup> буурч, E₂ > E₁ тул дайвар C олширно.` : " Температурын хяналт сайн (ΔT < 5 К)."));
      X.step(4); X.sync();
    }
    function sim(h) {
      const n = Math.ceil(h / 0.02), d = h / n;
      for (let i = 0; i < n; i++) {
        const [k1, k2] = kk(Tr), e = eta(), r1 = e * k1 * CA, r2 = e * k2 * CB;
        CA = Math.max(0, CA - r1 * d); CB = Math.max(0, CB + (r1 - r2) * d); CC += r2 * d;
        Tr = Math.min(200, Tr + ((H1 * r1 + H2 * r2) - 60 * uav() * (Tr - X.p.T)) / RCP * d); t += d;
      }
      dTmax = Math.max(dTmax, Tr - X.p.T);
      if (!warned && Tr - X.p.T > 25) { warned = true; X.note("⚠️ Дулаан зайлуулалт хүрэлцэхгүй — температур хяналтаас гарч байна!", true); }
      if (!peak && t > 0.5 && CB < lastB - 1e-6) { peak = { t, CA, CB, CC, T: Tr }; result(); }
      lastB = CB;
      if (t - lp >= 1) { lp = t; X.plot(0, +t.toFixed(1), +CA.toFixed(4)); X.plot(1, +t.toFixed(1), +CB.toFixed(4)); X.plot(2, +t.toFixed(1), +CC.toFixed(4)); hist.push([+t.toFixed(1), +Tr.toFixed(2)]); if (hist.length > 300) hist.shift(); }
      if (t >= 240) { on = false; fin = true; X.act("go", { n: "Шинэ гүйлт", on: false }); if (!peak) X.result(`240 мин-д B-ийн оргил хараахан гараагүй: X = ${((1 - CA / A0) * 100).toFixed(1)} %, Y<sub>B</sub> = ${(CB / A0 * 100).toFixed(1)} % — температурыг нэмэгдүүлбэл урвал хурдасна.`); }
    }
    function sample() {
      if (t <= 0) { X.note("Урвалыг эхлүүлсний дараа дээж авна", true); return; }
      const xv = (1 - CA / A0) * 100, Y = CB / A0 * 100, S = CB / Math.max(1e-9, CB + CC) * 100, nz = () => 1 + X.noise(0.01);
      X.row([+t.toFixed(1), +(CA * nz()).toFixed(3), +(CB * nz()).toFixed(3), +(CC * nz()).toFixed(3), +xv.toFixed(1), +Y.toFixed(1), +S.toFixed(1), +Tr.toFixed(1)]);
      const v = vials[ns % vials.length]; v.setLevel(0.75); v.setColor(liq(), 0.85); ns++;
      X.drop([rx, 0.38, rz + 1.05], 0.02, liq()); X.step(3);
    }
    function render() {
      ves.setLevel(t > 0 || on ? 0.8 : 0.12); ves.setColor(liq(), 0.85);
      jm.color.copy(X.col(mix("#93c5fd", "#f97316", (X.p.T - 40) / 80)));
      thm.scr.set([`Тохир. ${(+X.p.T).toFixed(0)} °C`, `Реак. ${Tr.toFixed(1)} °C`]);
      lbT.set(`${Tr.toFixed(1)} °C · ${t.toFixed(0)} мин`);
      const lo = Math.min(...hist.map((p) => p[1]), X.p.T) - 5, hi = Math.max(...hist.map((p) => p[1]), X.p.T) + 8;
      mgraph(mon.ctx, 0, 0, mon.W, mon.H, { x1: Math.max(60, t), y0: lo, y1: hi, xl: "t, мин", yl: "T, °C", ttl: `${SC[X.p.sc][0]} · T = ${Tr.toFixed(1)} °C · UA/V = ${uav().toFixed(1)} Вт/(л·К)`, ser: [{ pts: hist, c: "#fb923c" }], hl: [{ y: +X.p.T, c: "#38bdf8" }] });
      mon.refresh();
    }
    return {
      title: "Үечилсэн реактор: A → B → C (гарц, сонгомол чанар, масштаб)",
      goal: "Дараалсан урвалын зорилтот бүтээгдэхүүн B-ийн гарц хамгийн их байх оновчтой хугацаа, температурыг олж, хувирал, сонгомол чанарыг тооцоолох; масштаб томроход дулаан зайлуулалт хэрхэн нөлөөлөхийг үнэлэх.",
      kit: ["Хүрэмтэй шилэн реактор 1 л", "Дээрээс хутгагч (50–600 эрг/мин)", "Термостат (циркулятор)", "Термопар", "Дээж авах хавхлага, сорьцууд", "HPLC/GC шинжилгээ (концентрац)"],
      theory: "<p>Дараалсан 1-р эрэмбийн урвал: A →<sup>k₁</sup> B →<sup>k₂</sup> C. dA/dt = −k₁A; dB/dt = k₁A − k₂B;<br><b>B(t) = A₀·k₁/(k₂−k₁)·(e<sup>−k₁t</sup> − e<sup>−k₂t</sup>)</b>, оргилын хугацаа <b>t<sub>max</sub> = ln(k₂/k₁)/(k₂−k₁)</b>.</p><p>Хувирал X = 1 − A/A₀, гарц Y = B/A₀, сонгомол чанар S = B/(B+C). k = A·e<sup>−Eₐ/RT</sup>; E₁ = 60, E₂ = 95 кЖ/моль — өндөр T нь хурдыг нэмэх боловч дайвар C-г илүү дэмжинэ.</p><p>Масштаб: дулаан ялгаралт ∝ V, зайлуулалт Q = U·A·(T − T<sub>хүрэм</sub>), A/V ∝ V<sup>−1/3</sup> — том реакторт температур хэтэрч (runaway) сонгомол чанар буурна.</p>",
      safety: "Экзотерм урвалын хяналт алдагдах (runaway) аюултай — хөргөлтийн нөөц чадлыг урьдчилан тооцоолж, даралтын хамгаалалтын хавхлага, яаралтай хөргөлттэй байна. Халуун хүрэм, хоолойд бүү хүр; дээжийг бээлийтэй авна.",
      steps: ["Реакторыг цэвэрлэж, хүрэмд термостатын шингэнийг эргэлдүүлнэ (бэлэн)", "Температур, хутгалтын хурд, масштабыг сонгоно", "A түүхий эдийг цэнэглэж урвалыг эхлүүлнэ", "Тогтмол хугацаанд дээж авч A, B, C-ийн концентрацыг тодорхойлно", "B-ийн гарц хамгийн их болох оновчтой хугацааг олно", "Температур, масштабыг өөрчилж сонгомол чанарыг харьцуулна"],
      params: [{ k: "T", n: "Тохируулах температур", u: "°C", min: 40, max: 120, step: 5, v: 80 }, { k: "rpm", n: "Хутгалтын хурд", u: "эрг/мин", min: 50, max: 600, step: 10, v: 300 }, { k: "sc", n: "Масштаб", opts: Object.entries(SC).map(([k, v]) => [k, v[0]]), v: "lab" }],
      actions: [{ k: "go", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "rec", n: "Дээж авах", icon: "rec" }],
      chart: { x: "t, мин", y: "C, моль/л", type: "line", yr: [0, 2.05], series: [{ n: "A", c: "#2563eb" }, { n: "B (бүтээгдэхүүн)", c: "#f97316" }, { n: "C (дайвар)", c: "#7c2d12" }] },
      cols: ["t, мин", "[A], М", "[B], М", "[C], М", "X, %", "Y(B), %", "S, %", "T, °C"],
      view: { pos: [2.6, 5.8, 12.4], target: [0.6, 1.8, 0] },
      reset() { on = fin = false; t = 0; CA = A0; CB = CC = 0; Tr = +X.p.T; lastB = 0; peak = null; dTmax = 0; lp = -1; ns = 0; hist = []; warned = false; vials.forEach((v) => v.setLevel(0)); X.plotClear(); X.result(null); X.step(0); X.act("go", { n: "Эхлүүлэх", on: false }); render(); },
      onParam(k) { if (k === "T" && !on && t === 0) Tr = +X.p.T; X.step(1); },
      onAction(k) {
        if (k === "go") {
          if (fin) { this.reset(); X.step(5); }
          on = !on; if (on && t === 0) { Tr = +X.p.T; X.step(1); X.step(2); X.plot(0, 0, A0); X.plot(1, 0, 0); X.plot(2, 0, 0); }
          X.act("go", { n: on ? "Зогсоох" : "Үргэлжлүүлэх", on });
        } else if (k === "rec") sample();
      },
      tick(dt) { if (on) sim(dt * SPD); imp.rotation.y += dt * X.p.rpm / 60 * Math.PI * 2 * 0.25; acc += dt; if (acc > 0.1) { acc = 0; render(); } },
      read: () => [["t", t.toFixed(0), "мин"], ["T", Tr.toFixed(1), "°C"], ["X", ((1 - CA / A0) * 100).toFixed(1), "%"], ["Y(B)", (CB / A0 * 100).toFixed(1), "%"], ["S", (CB / Math.max(1e-9, CB + CC) * 100).toFixed(1), "%"]],
      busy: () => on,
      snap: () => ({ on, fin, t, CA, CB, CC, Tr, peak, dTmax }),
      // бүгд тоо/логик, мужид; peak — тоон талбартай объект эсвэл null (result()-д .toFixed)
      load(s) { if (!s) return; on = !!s.on; fin = !!s.fin; t = sNum(s.t, 0, 1000); CA = sNum(s.CA, 0, A0, A0); CB = sNum(s.CB, 0, A0); CC = sNum(s.CC, 0, A0); Tr = sNum(s.Tr, -50, 200, +X.p.T); dTmax = sNum(s.dTmax, -300, 300);
        const p = s.peak; peak = isObj(p) ? { t: sNum(p.t, 0, 1000), CA: sNum(p.CA, 0, A0), CB: sNum(p.CB, 0, A0), CC: sNum(p.CC, 0, A0), T: sNum(p.T, -50, 200) } : null; lastB = CB; lp = t; X.act("go", { n: on ? "Зогсоох" : fin ? "Шинэ гүйлт" : t > 0 ? "Үргэлжлүүлэх" : "Эхлүүлэх", on }); },
    };
  };

  /* ---------- cat: H₂O₂-ийн каталитик задрал ---------- */
  M.cat = (X) => {
    const T3 = X.T, SPD = 2, VCAP = 250;
    const CAT = { mno2: ["MnO₂", 0.04, 58000], liver: ["Каталаза (элэг)", 0.25, 23000], ki: ["KI", 0.025, 56000], none: ["Катализаторгүй", 0, 75000] };
    /* ---- 3D ---- */
    const fx = -3.4, fz = 0.3, cx = 0.9, cz = 0.3, Hc = 3.0;
    const fl = X.vessel("flask", { r: 0.62, h: 1.5, color: "#eef6ff", op: 0.32, level: 0.22 }); X.add(fl.g, fx, 0, fz); X.tag(fl.g, "Конус колба — 10 мл H₂O₂");
    X.tag(X.add(X.cyl(0.21, 0.17, 0.3, "#7f1d1d", { r: 0.7 }), fx, 1.38, fz), "Резин бөглөө");
    const bub = X.bubbles({ parent: fl.g, r: 0.35, y0: 0.06, y1: () => fl.y + 0.02, size: 0.024, n: 60, speed: 1.1 });
    const foam = X.add(X.cyl(1, 1, 0.12, X.mat("#f8fafc", { op: 0.88 }), { seg: 24 }), fx, 0.3, fz); foam.visible = false;
    const tr = X.add(X.box(2.6, 0.9, 1.8, X.glass()), cx, 0, cz); tr.renderOrder = 2; X.tag(tr, "Усан тэвш");
    X.add(X.box(2.54, 0.66, 1.74, X.mat("#8fd3f4", { op: 0.28 })), cx, 0.03, cz);
    const cyl = X.add(X.cyl(0.29, 0.29, Hc, X.glass(), { open: true }), cx, 0.18, cz); cyl.renderOrder = 2; X.tag(cyl, "Хэмжих цилиндр 250 мл (урвуулсан)");
    X.add(X.cyl(0.29, 0.29, 0.04, X.glass()), cx, 0.18 + Hc, cz);
    const wcol = X.add(X.cyl(0.27, 0.27, 1, X.mat("#8fd3f4", { op: 0.38 })), cx, 0.2, cz);
    const my0 = 0.28, mlen = 2.8; X.add(marks(X, mlen, 0.32, 25, 5, (i) => (25 - i) * 10, true), cx, my0 + mlen / 2, cz + 0.3);
    const ySurf = (V) => my0 + mlen * mkFrac(25 - Math.min(VCAP, V) / 10, 25);
    X.add(X.cyl(0.06, 0.06, 3.9, "#c7ccd4", { m: 0.85, r: 0.25 }), cx, 0, cz - 1.25); X.add(X.rbox(1.0, 0.12, 0.7, 0.04, "#2b3340"), cx, 0, cz - 1.45);
    X.add(X.box(0.08, 0.1, 0.95, "#475569", { m: 0.4 }), cx, 2.6, cz - 0.75);
    const gbub = X.bubbles({ x: cx, z: cz, r: 0.12, y0: 0.3, y1: () => ySurf(V), size: 0.04, n: 30, speed: 1.8 });
    tubeA(X, [[fx, 1.6, fz], [fx, 2.25, fz], [fx + 0.6, 2.45, fz], [cx - 1.6, 2.2, cz], [cx - 1.42, 0.95, cz], [cx - 1.1, 0.28, cz], [cx - 0.3, 0.16, cz], [cx, 0.3, cz]], 0.04, X.mat("#8aa0b8", { op: 0.85 }));
    const wg = X.add(X.cyl(0.45, 0.32, 0.06, X.glass()), -1.4, 0, 1.6); X.tag(wg, "Цагны шил — катализатор");
    const cm = { mno2: X.add(X.sphere(0.22, "#1c1917", { seg: 14 }), -1.4, 0.06, 1.6), liver: X.add(X.rbox(0.42, 0.14, 0.3, 0.05, "#7f1d1d", { r: 0.8 }), -1.4, 0.05, 1.6), ki: X.add(X.box(0.3, 0.1, 0.24, "#f8fafc", { r: 0.2 }), -1.4, 0.05, 1.6) };
    cm.mno2.scale.y = 0.35;
    const dev = X.device({ w: 1.9, h: 1.1, d: 1.0, label: "Термометр · цаг", screen: { w: 1.5, h: 0.52, y: 0.72 } }); X.add(dev.g, 3.9, 0, -1.4, -0.3); X.tag(dev.g, "Дижитал термометр, секундомер");
    X.add(X.bottle({ label: "H₂O₂", color: "#7c5a2b" }), -2.2, 0, -2.3); X.add(X.bottle({ label: "KI", color: "#e5e7eb", h: 0.8, r: 0.28, amber: false }), -1.3, 0, -2.4);
    const lbV = X.label("", [cx + 0.9, 2.6, cz], { cls: "big" }); X.label("Хэмжих цилиндр", [cx, 3.7, cz]); X.label("Колбо", [fx, 2.1, fz + 0.6]);

    /* ---- загвар: −d[H₂O₂]/dt = k·[H₂O₂], k = k_кат·m·e^(−Eₐ/RT) ---- */
    let run = null, runs = [], V = 0, acc = 0, rNow = 0;
    const kOf = (c, m, T) => { const C = CAT[c]; let k = C[1] * m * arr(C[2], T, 25); if (c === "liver") k /= 1 + Math.exp((T - 45) / 3); return k + 2e-6 * arr(75000, T, 25); };
    const fit = (r) => { const P = r.pts.filter((p) => p[1] > 0.5 && p[1] < 0.93 * r.Vinf).map((p) => [p[0], Math.log(r.Vinf - p[1])]); return P.length >= 3 ? X.linfit(P) : null; };
    function start() {
      if (run && !run.done) { X.note("Урвал явж байна — дуусахыг хүлээнэ үү"); return; }
      const c = X.p.cat, nO2 = (X.p.w / 100 * 10 / 34.01) / 2, Vinf = nO2 * RG * (X.p.T + K0) / 101325 * 1e6;
      run = { n: `${CAT[c][0]}${c === "none" ? "" : " " + (+X.p.m).toFixed(2) + " г"}, ${X.p.T} °C`, c, m: +X.p.m, T: +X.p.T, w: +X.p.w, k: kOf(c, X.p.m, X.p.T) * (1 + X.noise(0.03)), x: 0, t: 0, lp: 0, Vinf, pts: [[0, 0]], done: false };
      runs.push(run); if (runs.length > 6) runs.shift(); runsChart(X, runs);
      fl.setColor(c === "mno2" ? "#57534e" : c === "liver" ? "#fde2e2" : "#eef6ff", c === "mno2" ? 0.7 : 0.35);
      X.step(2); X.sync();
    }
    function finish() {
      const r = run; r.done = true; X.step(4); if (runs.length > 1) X.step(5);
      const f = fit(r), k = f ? -f.a : r.k, r0 = r.pts.length > 2 ? r.pts[Math.min(5, r.pts.length - 1)][1] / r.pts[Math.min(5, r.pts.length - 1)][0] : 0;
      let h = r.c === "none" ? `Катализаторгүй үед ${r.t.toFixed(0)} с-д ердөө ${V.toFixed(1)} мл O₂ ялгарав — урвал маш удаан (Eₐ ≈ 75 кЖ/моль).`
        : `${CAT[r.c][0]}: V∞ = ${r.Vinf.toFixed(0)} мл; ln(V∞ − V) – t шулуунаас <b>k = ${k.toFixed(4)} с⁻¹</b>${f ? ` (R² = ${f.r2.toFixed(3)})` : ""}, <b>t½ = ln2/k = ${(Math.LN2 / k).toFixed(1)} с</b>, эхний хурд ≈ ${r0.toFixed(2)} мл/с.`;
      const same = runs.filter((q) => q.done && q.c === r.c && q.c !== "none" && Math.abs(q.T - r.T) >= 5);
      if (same.length) { const q = same[same.length - 1], Ea = RG * Math.log(r.k / q.k) / (1 / (q.T + K0) - 1 / (r.T + K0)) / 1000; h += ` ${q.T} ба ${r.T} °C-ийн k-аас <b>Eₐ ≈ ${Ea.toFixed(0)} кЖ/моль</b> (катализаторгүй үед ≈ 75).`; }
      const dn = runs.filter((q) => q.done && q.c !== "none");
      if (dn.length > 1) h += "<br>Харьцуулалт (k, с⁻¹): " + dn.map((q) => `${q.n} — ${q.k.toFixed(4)}`).join("; ") + ".";
      X.result(h); X.sync();
    }
    function sim(h) {
      const r = run; r.x += (1 - r.x) * (1 - Math.exp(-r.k * h)); r.t += h; V = r.x * r.Vinf; rNow = r.k * (1 - r.x) * r.Vinf;
      if (r.t - r.lp >= 1) { r.lp = r.t; const p = [+r.t.toFixed(0), +Math.max(0, V + X.noise(0.3)).toFixed(1)]; r.pts.push(p); if (r.pts.length > 400) r.pts.splice(1, 1); X.plot(runs.indexOf(r), p[0], p[1]); }
      if ((r.x > 0.995 && r.t > 20) || r.t >= 600) finish();
    }
    function render() {
      const sv = ySurf(V); wcol.scale.y = Math.max(0.01, sv - 0.2); lbV.set(`V(O₂) = ${V.toFixed(0)} мл`);
      dev.scr.set([`${(run ? run.T : +X.p.T).toFixed(1)} °C`, `${(run ? run.t : 0).toFixed(0)} с`]);
    }
    return {
      title: "Катализ: устөрөгчийн хэт ислийн задрал (2H₂O₂ → 2H₂O + O₂)",
      goal: "Өөр өөр катализаторын дэргэд ялгарах хүчилтөрөгчийн эзэлхүүнийг хэмжиж, хурдны тогтмол, хагас хувирлын хугацааг харьцуулах; катализатор идэвхжлийн энергийг бууруулдгийг харуулах.",
      kit: ["Конус колба 100 мл, бөглөө, хоолой", "Усан тэвш, урвуулсан хэмжих цилиндр 250 мл", "Штатив, хавчаар", "H₂O₂ 1–6 %, 10 мл", "MnO₂ нунтаг, элэгний хэсэг (каталаза), KI", "Жин, цагны шил", "Секундомер, термометр"],
      theory: "<p>2H₂O₂ → 2H₂O + O₂↑. Задрал 1-р эрэмбийн: <b>−d[H₂O₂]/dt = k·[H₂O₂]</b>, V(t) = V∞·(1 − e<sup>−kt</sup>); ln(V∞ − V) = ln V∞ − k·t, <b>t½ = ln2 / k</b>.</p><p>Катализатор урвалын замыг өөрчилж идэвхжлийн энергийг бууруулна: катализаторгүй ≈ 75, KI ≈ 56, MnO₂ ≈ 58, фермент <b>каталаза ≈ 23 кЖ/моль</b>. k = A·e<sup>−Eₐ/RT</sup>; каталаза уураг тул 45 °C-ээс дээш денатурацид орж идэвхээ алдана.</p><p>10 мл 3 %-ийн H₂O₂ (8.8 ммоль) → 4.4 ммоль O₂ ≈ 108 мл (25 °C).</p>",
      safety: "H₂O₂ (≥3 %) арьс цайруулж, нүдийг гэмтээнэ — нүдний шил, бээлий өмсөнө. Каталазатай урвал хүчтэй хөөсөрдөг — колбыг дүүргэхгүй. Хийн хоолойг битүүмжилсэн эсэхийг шалгана.",
      steps: ["Колбонд 10 мл H₂O₂ хийнэ (бэлэн)", "Хэмжих цилиндрийг усаар дүүргэж, тэвшинд урвуулан бэхэлнэ (бэлэн)", "Катализаторыг хийж бөглөөг шууд таглана", "10 с тутам ялгарсан O₂-ийн эзэлхүүнийг бүртгэнэ", "V–t муруйгаас хурдны тогтмол k, хагас хувирлын хугацааг олно", "Өөр катализатор/температурт давтан харьцуулна"],
      params: [{ k: "cat", n: "Катализатор", opts: Object.entries(CAT).map(([k, v]) => [k, v[0] + (k === "mno2" ? " (манганы давхар исэл)" : k === "ki" ? " (калийн иодид)" : "")]), v: "mno2" }, { k: "w", n: "H₂O₂-ийн концентрац", u: "%", min: 1, max: 6, step: 0.5, v: 3 }, { k: "m", n: "Катализаторын масс", u: "г", min: 0.1, max: 1, step: 0.05, v: 0.5 }, { k: "T", n: "Температур", u: "°C", min: 10, max: 50, step: 1, v: 25 }],
      actions: [{ k: "go", n: "Катализатор нэмэх", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: "t, с", y: "V(O₂), мл", type: "line", yr: [0, 230] },
      cols: ["Гүйлт", "t, с", "V(O₂), мл", "Катализатор", "T, °C"],
      view: { pos: [-0.6, 5.4, 12.0], target: [-0.9, 1.5, 0] },
      reset() { run = null; runs = []; V = 0; rNow = 0; bub.set(0); gbub.set(0); foam.visible = false; this.onParam("cat"); X.plotClear(); X.result(null); X.step(0); X.step(1); render(); },
      onParam(k) { if (k === "cat") for (const [c, o] of Object.entries(cm)) o.visible = c === X.p.cat; if (run && !run.done) X.note("Шинэ утга дараагийн гүйлтэд хэрэглэгдэнэ"); },
      onAction(k) {
        if (k === "go") start();
        else if (k === "rec") { const r = run; X.row([runs.length ? runs.indexOf(r) + 1 : 0, r ? +r.t.toFixed(0) : 0, +V.toFixed(1), r ? CAT[r.c][0] : CAT[X.p.cat][0], r ? r.T : +X.p.T]); X.step(3); }
      },
      tick(dt) {
        if (run && !run.done) sim(dt * SPD);
        const act = run && !run.done ? Math.min(1, rNow / 3) : 0; bub.set(act > 0.003 ? 0.1 + act * 0.9 : 0); gbub.set(act > 0.003 ? 0.15 + act * 0.85 : 0);
        const fo = run && !run.done && run.c === "liver" ? act : 0; foam.visible = fo > 0.05;
        if (foam.visible) { const y = fl.y + 0.02, rr = fl.radiusAt(y) * 0.96; foam.position.y = y; foam.scale.set(rr, 0.5 + fo * 3, rr); }
        if (run && run.c === "ki" && !run.done) fl.setColor(mix("#eef6ff", "#d97706", Math.min(1, act * 1.5)), 0.4);
        acc += dt; if (acc > 0.1) { acc = 0; render(); }
      },
      read: () => [["t", run ? run.t.toFixed(0) : "0", "с"], ["V(O₂)", V.toFixed(1), "мл"], ["Хурд", rNow.toFixed(2), "мл/с"], ["Задарсан H₂O₂", run ? (run.x * 100).toFixed(1) : "0.0", "%"]],
      busy: () => !!run && !run.done,
      snap: () => ({ r: run && { n: run.n, c: run.c, m: run.m, T: run.T, w: run.w, k: run.k, x: run.x, t: run.t, Vinf: run.Vinf, done: run.done } }),
      // c — CAT-ийн өөрийн түлхүүр (CAT[r.c][0]); тоонууд мужид; нэрийг (n — finish() → X.result) дахин бүтээнэ
      load(s) { const q = s?.r; if (!isObj(q) || typeof q.c !== "string" || !Object.prototype.hasOwnProperty.call(CAT, q.c)) return;
        const c = q.c, m = sNum(q.m, 0, 10, 0.5), T = sNum(q.T, 0, 100, 25), t = sNum(q.t, 0, 1000);
        run = { n: `${CAT[c][0]}${c === "none" ? "" : " " + m.toFixed(2) + " г"}, ${T} °C`, c, m, T, w: sNum(q.w, 0, 100, 3), k: sNum(q.k, 0, 100), x: sNum(q.x, 0, 1), t, lp: t, Vinf: sNum(q.Vinf, 0, 1e4), pts: [[0, 0]], done: !!q.done };
        runs = [run]; V = run.x * run.Vinf; runsChart(X, runs); },
    };
  };

  /* ---------- photo: фотосинтезийн хурд (элодея, гэрлийн зай) ---------- */
  M.photo = (X) => {
    const T3 = X.T, tx = 2.6, tz = 0.3;
    const FIL = { w: ["Цагаан", 1, "#fff6dc"], r: ["Улаан", 0.55, "#ef4444"], g: ["Ногоон", 0.12, "#22c55e"], b: ["Цэнхэр", 0.45, "#3b82f6"] };
    /* ---- 3D ---- */
    const st = X.stand(3.4); X.add(st.g, tx + 1.05, 0, tz - 0.35); st.clamp(2.25, 0.9, -Math.PI / 2);
    const bk = X.vessel("beaker", { r: 0.52, h: 1.5, color: "#cdeeff", op: 0.22, level: 0.85 }); X.add(bk.g, tx, 0.22, tz); X.tag(bk.g, "Устай стакан — дулаан шингээж, температурыг тогтвортой барина");
    const tb = X.vessel("tube", { r: 0.2, h: 2.2, color: "#d6f5ff", op: 0.28, level: 0.86 }); X.add(tb.g, tx, 0.28, tz); X.tag(tb.g, "Сорьц — элодея, NaHCO₃-тай ус");
    const pg = new T3.Group(); tb.g.add(pg);
    pg.add(X.tube([[0.02, 0.22, 0], [-0.03, 0.7, 0.02], [0.03, 1.1, -0.01], [0, 1.38, 0]], 0.022, "#3f7d2a"));
    const lm = X.mat("#4d9a2f", { r: 0.7 });
    for (let i = 0; i < 12; i++) { const lf = X.sphere(0.06, lm, { seg: 8 }), a = i * 2.4; lf.scale.set(1.5, 0.35, 0.7); lf.position.set(Math.cos(a) * 0.07, 0.3 + i * 0.085, Math.sin(a) * 0.07); lf.rotation.set(0, -a, 0.5); pg.add(lf); }
    X.tag(pg, "Элодея — зүссэн үзүүрээс O₂ бөмбөлөг гарна");
    const bmat = X.mat("#ffffff", { op: 0.8, r: 0.1 }), pool = Array.from({ length: 12 }, () => { const m = X.sphere(0.03, bmat, { seg: 8 }); m.visible = false; tb.g.add(m); return { m, on: false, y: 0 }; });
    const lamp = new T3.Group(); X.add(lamp, 0, 0, tz);
    lamp.add(X.cyl(0.42, 0.48, 0.12, "#1f2937", { m: 0.3 }));
    const post = X.cyl(0.045, 0.045, 1.55, "#9ca3af", { m: 0.8, r: 0.3 }); post.position.set(-0.25, 0.1, 0); lamp.add(post);
    const shade = X.lathe([[0.1, 0.12], [0.36, -0.3], [0.4, -0.34]], X.mat("#1d4ed8", { side: 2, r: 0.4 })); shade.rotation.z = Math.PI / 2; shade.position.set(0, 1.6, 0); lamp.add(shade);
    const bulb = X.sphere(0.15, X.mat("#fff7d6", { e: "#fff1c1", ei: 2 }), { seg: 16 }); bulb.position.set(0.05, 1.6, 0); lamp.add(bulb);
    const pt = new T3.PointLight(X.col("#fff1d6"), 1.1, 9, 2); pt.position.set(0.35, 1.6, 0); lamp.add(pt);
    const fm = new T3.MeshStandardMaterial({ color: X.col("#ef4444"), transparent: true, opacity: 0.5, roughness: 0.1, depthWrite: false }), filt = new T3.Mesh(new T3.BoxGeometry(0.04, 0.9, 0.9), fm); filt.position.set(0.44, 1.6, 0); lamp.add(filt);
    X.tag(lamp, "Ширээний чийдэн — зайг (d) параметрээр өөрчилнө");
    const bm2 = new T3.MeshBasicMaterial({ color: X.col("#fff6dc"), transparent: true, opacity: 0.12, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide, toneMapped: false });
    const beam = new T3.Mesh(new T3.CylinderGeometry(0.36, 0.6, 1, 24, 1, true), bm2); beam.rotation.z = Math.PI / 2; X.add(beam, 0, 1.88, tz);
    const RL = 0.1 * 50 * 1024 / 976, rc = tx - 5 - RL * 24 / 1024 + RL / 2;
    X.add(X.box(RL, 0.025, 0.42, "#fde68a", { r: 0.6 }), rc, 0, tz + 1.15); const rul = marks(X, RL, 0.38, 50, 10, (i) => 50 - i, false); rul.rotation.x = -Math.PI / 2; X.add(rul, rc, 0.03, tz + 1.15); X.tag(rul, "Шугам, см (чийдэнгээс ургамал хүртэл)");
    const thm = X.add(X.cyl(0.025, 0.025, 1.7, "#e5e7eb"), tx + 0.3, 0.3, tz - 0.12); thm.rotation.z = -0.12; X.add(X.sphere(0.05, "#dc2626"), tx + 0.3, 0.32, tz - 0.12); X.tag(thm, "Термометр");
    const ctr = X.device({ w: 1.9, h: 1.1, d: 1.0, label: "Тоолуур", screen: { w: 1.5, h: 0.52, y: 0.72 } }); X.add(ctr.g, -4.4, 0, -1.4, 0.25); X.tag(ctr.g, "Бөмбөлгийн тоолуур, секундомер");
    X.add(X.bottle({ label: "NaHCO₃", color: "#e5e7eb", h: 1.0 }), -3.0, 0, -2.4);
    X.label("Элодея", [tx, 3.05, tz]); const dpos = [0, 0.45, tz + 1.15], lbD = X.label("", dpos, { cls: "big" });

    /* ---- загвар ---- */
    let counting = null, last = null, recs = [], nextT = 1, acc = 0, rate = 0;
    const fT = (T) => Math.exp(-(((T - 27) / (T < 27 ? 10 : 7)) ** 2));
    const smin = (a, b, th = 0.95) => (a + b - Math.sqrt((a + b) ** 2 - 4 * th * a * b)) / (2 * th); // зөөлөн минимум (Блэкманы хязгаарлагч хүчин зүйл)
    const fI = (d = X.p.d, f = X.p.fl) => { const I = (10 / d) ** 2 * FIL[f][1]; return I / (I + 1.5) * 2.5; };
    const fC = (c = X.p.co2) => (c + 0.02) / (c + 0.17) * 1.4;
    const rateOf = () => Math.max(0, 40 * fT(X.p.T) * smin(fI(), fC()) - 1.5); // бөмбөлөг/мин
    const key = (r) => `${r.co2}|${r.T}|${r.fl}`;
    function spawn() { const b = pool.find((q) => !q.on); if (b) { b.on = true; b.y = 1.4; b.m.visible = true; b.m.position.set(X.noise(0.01), 1.4, X.noise(0.01)); } if (counting) counting.n++; }
    function replot() {
      const ks = [...new Set(recs.map(key))].slice(-6);
      X.chartCfg({ series: ks.map((k, i) => { const [c, T, f] = k.split("|"); return { n: `${c} % NaHCO₃, ${T} °C, ${FIL[f][0].toLowerCase()}`, c: RPAL[i % 6] }; }) });
      ks.forEach((k, i) => X.plotSet(i, recs.filter((r) => key(r) === k).map((r) => [r.inv, r.n]).sort((a, b) => a[0] - b[0])));
    }
    function result() {
      const k = key(recs[recs.length - 1]), P = recs.filter((r) => key(r) === k).sort((a, b) => a.inv - b.inv), nd = new Set(P.map((r) => r.d)).size;
      if (nd < 3) { X.result(`Хязгаарлагч хүчин зүйлийг тогтоохын тулд ижил CO₂, T-д дор хаяж 3 өөр зайд тоолно (одоо ${nd}).`); return; }
      X.step(4);
      const lo = P.filter((r) => r.inv <= 35), f = X.linfit((lo.length >= 2 ? lo : P.slice(0, 2)).map((r) => [r.inv, r.n])), hi = P[P.length - 1], pr = f.a * hi.inv + f.b, rat = hi.n / Math.max(1, pr);
      const a = fI(hi.d, hi.fl), c = fC(hi.co2), t = fT(hi.T);
      const lim = c < a * 0.9 ? `CO₂ (NaHCO₃ ${hi.co2} %) — NaHCO₃ нэмбэл хурд өснө` : t < 0.6 ? `температур (${hi.T} °C — ферментийн урвал удаан эсвэл денатурац)` : "хлоропластын ферментийн (Рубиско) хурд — гэрлийн ханалт";
      X.result(`Гэрэл сул (d ≥ 17 см) үед хурд 1/d²-тай шугаман: v ≈ ${f.a.toFixed(3)}·(1/d²) ${f.b < 0 ? "−" : "+"} ${Math.abs(f.b).toFixed(1)} бөмб./мин — гэрлийн эрч зайн квадратад урвуу хамааралтай. `
        + (rat < 0.75 ? `d = ${hi.d} см-д хурд шугаман таамгийн ${(rat * 100).toFixed(0)} %-д л хүрч ханасан — хязгаарлагч хүчин зүйл: <b>${lim}</b>.` : "Ханалт ажиглагдсангүй — энэ мужид <b>гэрэл</b> хязгаарлагч хүчин зүйл хэвээр.")
        + (hi.fl === "g" ? " Ногоон гэрлийг хлорофилл бараг шингээдэггүй тул хурд маш бага." : ""));
      X.step(5);
    }
    function render() {
      const c = counting; ctr.scr.set([`${c ? c.n : last ? last.n : 0} бөмбөлөг`, c ? `${c.t.toFixed(0)} / 60 с` : last ? "1 мин — дууссан" : "бэлэн"]);
      lbD.set(`d = ${X.p.d} см`); dpos[0] = tx - X.p.d / 20;
    }
    return {
      title: "Фотосинтезийн хурд: гэрлийн эрч, CO₂, температур (элодея)",
      goal: "Усны ургамал элодеагаас ялгарах O₂-ийн бөмбөлгийг тоолж, гэрлийн эрч (1/d²), CO₂, температур, гэрлийн өнгө фотосинтезийн хурдад хэрхэн нөлөөлөхийг судлан хязгаарлагч хүчин зүйлийг тодорхойлох.",
      kit: ["Элодеа (Elodea canadensis) мөчир", "Сорьц, устай стакан (дулааны хамгаалалт)", "Ширээний чийдэн (LED), өнгөт шүүлтүүр", "Шугам 50 см", "NaHCO₃ уусмал 0–2 %", "Термометр, секундомер", "Штатив, хавчаар"],
      theory: "<p>6CO₂ + 6H₂O →<sup>гэрэл, хлорофилл</sup> C₆H₁₂O₆ + 6O₂. Ялгарсан O₂-ийн бөмбөлгийн тоо/мин нь фотосинтезийн цэвэр хурдыг илэрхийлнэ (амьсгалын зардлыг хасаад).</p><p>Цэгэн гэрлийн үүсгүүрийн эрч <b>I ∝ 1/d²</b> (урвуу квадратын хууль). Гэрэл сул үед хурд I-тай шугаман, хүчтэй үед ханана.</p><p><b>Блэкманы хязгаарлагч хүчин зүйлийн хууль</b>: хурдыг хамгийн дутагдалтай хүчин зүйл (гэрэл, CO₂, температур) тодорхойлно. NaHCO₃ нь HCO₃⁻ ⇌ CO₂ + OH⁻-ээр CO₂ өгнө. Хлорофилл улаан (≈680 нм), цэнхэр (≈430 нм) гэрлийг шингээж, ногооныг ойлгоно.</p>",
      safety: "Чийдэн халж түлэх аюултай — LED чийдэн хэрэглэх нь зүйтэй. Ус ба цахилгааныг холихгүй, утсыг устай савнаас хол байлгана. Ургамлыг туршилтын дараа аквариумд буцаана.",
      steps: ["Элодеагийн мөчрийг ташуу зүсэж, NaHCO₃-тай устай сорьцонд хийнэ (бэлэн)", "Чийдэнг тохируулж, ургамлыг 5 мин дасгана (бэлэн)", "«1 мин тоолох» — 1 минутын турш бөмбөлөг тоолно", "Үр дүнг бүртгэнэ", "Зайг өөрчилж (8–50 см) давтана", "Хурд – 1/d² графикаас хязгаарлагч хүчин зүйлийг тодорхойлно"],
      params: [{ k: "d", n: "Чийдэнгийн зай d", u: "см", min: 8, max: 50, step: 1, v: 20 }, { k: "co2", n: "NaHCO₃ (CO₂-ийн эх үүсвэр)", u: "%", min: 0, max: 2, step: 0.1, v: 0.5 }, { k: "T", n: "Усны температур", u: "°C", min: 5, max: 45, step: 1, v: 25 }, { k: "fl", n: "Гэрлийн шүүлтүүр", opts: Object.entries(FIL).map(([k, v]) => [k, v[0]]), v: "w" }],
      actions: [{ k: "count", n: "1 мин тоолох", pri: true, icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: "1/d², м⁻²", y: "Хурд, бөмбөлөг/мин", type: "both", xr: [0, 160] },
      cols: ["d, см", "1/d², м⁻²", "T, °C", "NaHCO₃, %", "Гэрэл", "Бөмбөлөг/мин"],
      view: { pos: [0.6, 4.4, 9.6], target: [0.4, 1.4, 0] },
      reset() { counting = null; last = null; recs = []; nextT = 1; pool.forEach((b) => { b.on = false; b.m.visible = false; }); X.plotClear(); X.result(null); X.step(0); X.step(1); this.onParam("fl"); lamp.position.x = tx - X.p.d / 10 - 0.05; render(); },
      onParam(k) {
        if (k === "fl") { const f = FIL[X.p.fl]; filt.visible = X.p.fl !== "w"; fm.color.copy(X.col(f[2])); bm2.color.copy(X.col(X.p.fl === "w" ? "#fff6dc" : f[2])); pt.color.copy(X.col(X.p.fl === "w" ? "#fff1d6" : f[2])); }
        if (counting) { counting = null; X.note("Нөхцөл өөрчлөгдсөн тул тоолохыг зогсоолоо — дахин эхлүүлнэ үү", true); }
        nextT = Math.min(nextT, 1);
      },
      onAction(k) {
        if (k === "count") { if (counting) { X.note("Тоолж байна…"); return; } counting = { t: 0, n: 0, d: +X.p.d, co2: +X.p.co2, T: +X.p.T, fl: X.p.fl }; X.step(2); }
        else if (k === "rec") {
          if (!last) { X.note(counting ? "Тоолж дуусахыг хүлээнэ үү" : "Эхлээд «1 мин тоолох» товчийг дарна уу", true); return; }
          if (last.done) { X.note("Энэ тооллого бүртгэгдсэн — нөхцөлөө өөрчилж дахин тоолно уу"); return; }
          last.done = true; recs.push(last); X.row([last.d, last.inv, last.T, last.co2, FIL[last.fl][0], last.n]); X.step(3); replot(); result(); X.sync();
        }
      },
      tick(dt) {
        const h = dt * (counting ? 10 : 1);
        rate = rateOf(); nextT -= h;
        if (rate > 0.05) { let g = 0; while (nextT <= 0 && g++ < 20) { spawn(); nextT += -Math.log(1 - Math.random()) * 60 / rate; } } else nextT = Math.max(nextT, 1);
        const top = tb.y; for (const b of pool) if (b.on) { b.y += dt * (counting ? 2.2 : 0.7); b.m.position.y = b.y; if (b.y >= top) { b.on = false; b.m.visible = false; } }
        if (counting) { counting.t += h; if (counting.t >= 60) { const c = counting; counting = null; last = { d: c.d, inv: +(1e4 / (c.d * c.d)).toFixed(1), T: c.T, co2: c.co2, fl: c.fl, n: c.n }; X.note(`1 минутад ${c.n} бөмбөлөг`); X.sync(); } }
        const tgt = tx - X.p.d / 10 - 0.05; lamp.position.x += (tgt - lamp.position.x) * Math.min(1, dt * 6);
        const x0 = lamp.position.x + 0.42, len = Math.max(0.05, tx - 0.15 - x0); beam.position.x = x0 + len / 2; beam.scale.y = len;
        bm2.opacity = 0.05 + 0.1 * Math.min(1, (20 / X.p.d) ** 2); pt.intensity = 0.4 + 1.2 * Math.min(1.5, (15 / X.p.d) ** 2) * FIL[X.p.fl][1];
        acc += dt; if (acc > 0.1) { acc = 0; render(); }
      },
      read: () => [["Зай d", X.p.d, "см"], ["1/d²", (1e4 / X.p.d ** 2).toFixed(1), "м⁻²"], ["Тоолсон", counting ? counting.n : last ? last.n : "—", "бөмб."], ["Цаг", counting ? counting.t.toFixed(0) : last ? "60" : "0", "с"]],
      busy: () => !!counting,
      snap: () => ({ c: counting, l: last }),
      // нөхцөл — тоо, fl — FIL-ийн өөрийн түлхүүр (FIL[fl][0]); last дараа нь recs → result() → X.result руу ордог
      load(s) { if (!s) return; const okF = (f) => typeof f === "string" && Object.prototype.hasOwnProperty.call(FIL, f), num = (v, a, b, d) => sNum(v, a, b, d);
        const c = s.c, l = s.l;
        counting = isObj(c) && okF(c.fl) ? { t: sNum(c.t, 0, 60), n: sInt(c.n, 0, 1e5), d: num(c.d, 8, 50, 20), co2: num(c.co2, 0, 2, 0), T: num(c.T, 5, 45, 25), fl: c.fl } : null;
        if (isObj(l) && okF(l.fl)) { const d = num(l.d, 8, 50, 20); last = { d, inv: +(1e4 / (d * d)).toFixed(1), T: num(l.T, 5, 45, 25), co2: num(l.co2, 0, 2, 0), fl: l.fl, n: sInt(l.n, 0, 1e5) }; if (l.done === true) last.done = true; } else last = null; },
    };
  };

  /* ---------- ferm: мөөгөнцрийн исгэлт ---------- */
  M.ferm = (X) => {
    const T3 = X.T, SPD = 2, TEND = 240, bx = -1.6, bz = 0.3;
    const SUG = { glc: ["Глюкоз", 1], suc: ["Сахароз", 0.92], lac: ["Лактоз", 0], none: ["Сахаргүй (ус)", 0] };
    /* ---- 3D ---- */
    bath(X, 3.0, 1.2, 2.0, bx, bz);
    const fl = X.vessel("flask", { r: 0.62, h: 1.55, color: "#ead7a4", op: 0.86, level: 0.38 }); X.add(fl.g, bx, 0.04, bz); X.tag(fl.g, "Колбо — мөөгөнцөр + сахарын уусмал (100 мл)");
    const neckY = 0.04 + 1.55;
    X.add(X.cyl(0.2, 0.19, 0.2, "#b91c1c", { r: 0.5 }), bx, neckY - 0.08, bz);
    const bm = dynMat(X, "#ef4444", { r: 0.35, op: 0.9 }), bal = new T3.Mesh(new T3.SphereGeometry(1, 28, 20), bm); X.add(bal, bx, neckY + 0.25, bz); X.tag(bal, "Бөмбөлөг — CO₂-оор хийсэнэ");
    const foam = X.add(X.cyl(1, 1, 0.08, X.mat("#fff8e7", { op: 0.92 }), { seg: 24 }), bx, 0.5, bz);
    const bub = X.bubbles({ parent: fl.g, r: 0.35, y0: 0.08, y1: () => fl.y, size: 0.016, n: 50, speed: 0.55, color: "#fffbeb" });
    const ths = X.device({ w: 1.1, h: 1.6, d: 0.9, label: "Термостат", screen: { w: 0.86, h: 0.42, y: 1.2, px: 256 }, knobs: [[0, 0.55]] }); X.add(ths.g, -3.9, 0, 0.1, 0.3); X.tag(ths.g, "Термостат — усан банны температур");
    const co = X.device({ w: 2.0, h: 1.1, d: 1.1, label: "CO₂ тоолуур", screen: { w: 1.6, h: 0.55, y: 0.72 } }); X.add(co.g, 2.3, 0, -1.2, -0.25); X.tag(co.g, "Хийн тоолуур — CO₂-ийн эзэлхүүн, хурд");
    X.wire([bx + 0.15, neckY + 0.05, bz], [1.4, 0.55, -0.9], "#94a3b8", { sag: 0.4, r: 0.03 });
    X.tag(X.add(X.rbox(0.7, 0.07, 1.0, 0.03, "#facc15", { r: 0.6 }), 1.2, 0, 1.5), "Хуурай мөөгөнцөр (Saccharomyces cerevisiae)");
    const yt = X.text("Мөөгөнцөр", { w: 0.6, size: 48 }); yt.rotation.x = -Math.PI / 2; X.add(yt, 1.2, 0.08, 1.5);
    X.add(X.bottle({ label: "Сахар", color: "#a8a29e" }), 2.6, 0, 1.0);
    X.add(X.cyl(0.025, 0.025, 1.5, "#e5e7eb"), bx + 1.1, 0.1, bz - 0.55); X.add(X.sphere(0.05, "#dc2626"), bx + 1.1, 0.12, bz - 0.55);
    X.label("Бөмбөлөг (CO₂)", [bx, neckY + 1.75, bz]); const lbV = X.label("", [bx + 1.2, neckY + 0.8, bz], { cls: "big" });

    /* ---- загвар: C₆H₁₂O₆ → 2C₂H₅OH + 2CO₂ (Монод + этанолын дарангуйлал) ---- */
    let run = null, runs = [], acc = 0, rNow = 0;
    const Vof = (r) => r.co2 * RG * (r.T + K0) / 101325 * 1e6;
    function newRun() {
      const s = SUG[X.p.sug];
      run = { n: `${s[0]}${X.p.sug === "none" ? "" : " " + X.p.conc + " %"}, ${X.p.T} °C`, sug: X.p.sug, f: s[1], T: +X.p.T, S0: X.p.sug === "none" ? 0 : +X.p.conc, S: X.p.sug === "none" ? 0 : +X.p.conc, Y: +X.p.y, viab: 1, E: 0, co2: 0, t: 0, lp: 0, pts: [[0, 0]], on: true, done: false, e: 1 + X.noise(0.04), half: false };
      runs.push(run); if (runs.length > 6) runs.shift(); runsChart(X, runs); X.step(1); X.step(2); if (runs.length > 1) X.step(4);
    }
    const qOf = (r) => { const Sg = r.S * 10, Eg = r.E * 10, lag = (1 - Math.exp(-r.t / 12)) * (r.sug === "suc" ? 1 - Math.exp(-r.t / 25) : 1); return 0.2e-3 * r.e * r.Y * r.viab * ctmi(r.T, 5, 33, 45) * lag * r.f * Sg / (8 + Sg) * Math.max(0, 1 - Eg / 90); };
    function vmaxOf(r) { let b = 0, at = 0; const P = r.pts; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (P[j][0] - P[i][0] >= 19.9) { const s = (P[j][1] - P[i][1]) / (P[j][0] - P[i][0]); if (s > b) { b = s; at = P[i][0]; } break; } return [b, at]; }
    function result() {
      const r = run, [vm, at] = vmaxOf(r), Vth = 2 * r.S0 / 180.16 * RG * (r.T + K0) / 101325 * 1e6;
      let h = r.f === 0 ? `${SUG[r.sug][0]}: CO₂ бараг ялгарсангүй (${Vof(r).toFixed(0)} мл) — ${r.sug === "lac" ? "S. cerevisiae лактозыг задлах лактаза (β-галактозидаз) ферментгүй" : "исгэх сахар байхгүй"}.`
        : r.viab < 0.2 ? `${r.T} °C-д мөөгөнцрийн эсүүд үхсэн (амьдрах чадвар ${(r.viab * 100).toFixed(0)} %) — исгэлт зогссон, V = ${Vof(r).toFixed(0)} мл.`
        : `Хамгийн их хурд <b>${vm.toFixed(1)} мл/мин</b> (${at.toFixed(0)}–${(at + 20).toFixed(0)} мин), ${r.t.toFixed(0)} мин-д нийт <b>${Vof(r).toFixed(0)} мл CO₂</b> (онолын дээд хэмжээ 2·n(сахар)·RT/p = ${Vth.toFixed(0)} мл, ${(Vof(r) / Math.max(1, Vth) * 100).toFixed(0)} %), этанол ≈ ${(r.E * 10).toFixed(1)} г/л.`;
      const ok = runs.filter((q) => q.t >= 60 && q.f > 0), Ts = new Set(ok.map((q) => q.T));
      if (ok.length > 1) h += "<br>Харьцуулалт: " + ok.map((q) => `${q.n} — ${vmaxOf(q)[0].toFixed(1)} мл/мин`).join("; ") + ".";
      if (Ts.size >= 3) { const b = ok.reduce((a, q) => vmaxOf(q)[0] > vmaxOf(a)[0] ? q : a); h += ` Хамгийн хурдан исгэлт <b>${b.T} °C</b>-д (мөөгөнцрийн оновчтой муж 30–35 °C; 45 °C-аас дээш уураг денатурацид орно).`; X.step(5); }
      X.result(h); X.sync();
    }
    function sim(h) {
      const r = run, n = Math.ceil(h / 0.1), d = h / n;
      for (let i = 0; i < n; i++) { const dc = Math.min(qOf(r) * d, r.S / 90.08); r.S -= dc * 90.08; r.E += dc * 46.07; r.co2 += dc; if (r.T > 45) r.viab *= Math.exp(-0.15 * (r.T - 45) * d); r.t += d; }
      rNow = qOf(r) * RG * (r.T + K0) / 101325 * 1e6;
      if (r.t - r.lp >= 2) { r.lp = r.t; const p = [+r.t.toFixed(1), +Math.max(0, Vof(r) + X.noise(1.5)).toFixed(1)]; r.pts.push(p); X.plot(runs.indexOf(r), p[0], p[1]); }
      if (!r.half && r.t >= 60) { r.half = true; result(); }
      if (r.t >= TEND) { r.on = false; r.done = true; X.act("go", { n: "Шинэ гүйлт", on: false }); result(); }
    }
    function render() {
      const r = run, V = r ? Vof(r) : 0, rb = 0.13 + Math.cbrt(V * 3 / (4 * Math.PI)) / 10;
      bal.scale.set(rb, rb * 1.15, rb); bal.position.y = neckY + 0.08 + rb * 1.1;
      ths.scr.set([`${(r ? r.T : +X.p.T).toFixed(1)} °C`, "банн"]); co.scr.set([`CO₂ ${V.toFixed(0)} мл`, `${rNow.toFixed(1)} мл/мин · ${(r ? r.t : 0).toFixed(0)} мин`]);
      lbV.set(`V(CO₂) = ${V.toFixed(0)} мл`);
    }
    return {
      title: "Исгэлт: мөөгөнцрийн спиртийн ферментаци (CO₂-ийн ялгаралт)",
      goal: "Мөөгөнцрийн исгэлтээр ялгарах CO₂-ийн эзэлхүүнийг хэмжиж, сахарын төрөл, концентрац, температур, мөөгөнцрийн хэмжээ исгэлтийн хурдад хэрхэн нөлөөлөхийг судлан оновчтой нөхцөлийг тогтоох.",
      kit: ["Конус колба 250 мл (100 мл уусмал)", "Резин бөмбөлөг", "Усан банн, термостат", "CO₂/хийн тоолуур", "Хуурай мөөгөнцөр 0.5–5 г", "Глюкоз, сахароз, лактоз", "Термометр, жин"],
      theory: "<p>Агааргүй орчинд мөөгөнцөр (Saccharomyces cerevisiae) гликолизоор: <b>C₆H₁₂O₆ → 2C₂H₅OH + 2CO₂</b>. 1 моль глюкозоос 2 моль CO₂ (25 °C-д ≈ 49 л).</p><p>Хурд — Монодын тэгшитгэл: v = v<sub>max</sub>·S/(K<sub>s</sub> + S), спирт хуримтлагдахад дарангуйлагдана. Сахароз эхлээд инвертазаар глюкоз + фруктоз болж задарна; лактозыг задлах фермент мөөгөнцөрт байхгүй.</p><p>Температурын нөлөө: ферментийн урвал T-тэй хамт хурдасч (Q₁₀ ≈ 2), <b>30–35 °C</b>-д хамгийн их, 45 °C-аас дээш уураг денатурацид орж эс үхнэ.</p>",
      safety: "Халуун устай ажиллахдаа болгоомжтой. Битүү саванд исгэлт явуулбал даралт ихэсч хагарах аюултай — бөмбөлөг эсвэл хийн хоолой хэрэглэнэ. Туршилтын уусмалыг амсахгүй.",
      steps: ["100 мл бүлээн усанд сахар уусгана (бэлэн)", "Мөөгөнцөр нэмж сайтар холино («Эхлүүлэх»)", "Колбоны аманд бөмбөлөг углаж, термостатад тавина", "10 мин тутам CO₂-ийн эзэлхүүнийг бүртгэнэ", "Температур, сахарын төрлийг өөрчилж давтана", "Хурдыг харьцуулж оновчтой температурыг тогтооно"],
      params: [{ k: "sug", n: "Сахар", opts: Object.entries(SUG).map(([k, v]) => [k, v[0]]), v: "glc" }, { k: "conc", n: "Сахарын концентрац", u: "%", min: 1, max: 20, step: 1, v: 5 }, { k: "T", n: "Температур", u: "°C", min: 5, max: 60, step: 1, v: 30 }, { k: "y", n: "Мөөгөнцөр", u: "г", min: 0.5, max: 5, step: 0.5, v: 2 }],
      actions: [{ k: "go", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: "t, мин", y: "V(CO₂), мл", type: "line", xr: [0, 240] },
      cols: ["Гүйлт", "t, мин", "V(CO₂), мл", "Хурд, мл/мин", "T, °C", "Сахар"],
      view: { pos: [0.6, 4.6, 10.2], target: [-0.6, 1.6, 0] },
      reset() { run = null; runs = []; rNow = 0; X.plotClear(); X.result(null); X.step(0); X.act("go", { n: "Эхлүүлэх", on: false }); render(); },
      onParam() { if (run && run.on) X.note("Шинэ утга дараагийн гүйлтэд хэрэглэгдэнэ"); },
      onAction(k) {
        if (k === "go") { if (!run || run.done) newRun(); else run.on = !run.on; X.act("go", { n: run.on ? "Зогсоох" : "Үргэлжлүүлэх", on: run.on }); X.sync(); }
        else if (k === "rec") { const r = run; X.row([runs.length ? runs.indexOf(r) + 1 : 0, r ? +r.t.toFixed(0) : 0, r ? +Vof(r).toFixed(0) : 0, +rNow.toFixed(2), r ? r.T : +X.p.T, r ? SUG[r.sug][0] : SUG[X.p.sug][0]]); X.step(3); }
      },
      tick(dt) {
        if (run && run.on) sim(dt * SPD);
        const a = run && run.on ? Math.min(1, rNow / 12) : 0; bub.set(a > 0.01 ? 0.1 + a * 0.9 : 0);
        const y = fl.y + 0.02, rr = fl.radiusAt(y) * 0.97; foam.position.y = 0.04 + y; foam.scale.set(rr, 0.3 + a * 2.5, rr); foam.visible = a > 0.02;
        acc += dt; if (acc > 0.1) { acc = 0; render(); }
      },
      read: () => { const r = run; return [["t", r ? r.t.toFixed(0) : "0", "мин"], ["V(CO₂)", r ? Vof(r).toFixed(0) : "0", "мл"], ["Хурд", rNow.toFixed(1), "мл/мин"], ["Сахар", r ? (r.S * 10).toFixed(1) : (X.p.sug === "none" ? 0 : X.p.conc * 10).toFixed(1), "г/л"], ["Этанол", r ? (r.E * 10).toFixed(1) : "0.0", "г/л"]]; },
      busy: () => !!run && run.on,
      snap: () => ({ r: run && { n: run.n, sug: run.sug, f: run.f, T: run.T, S0: run.S0, S: run.S, Y: run.Y, viab: run.viab, E: run.E, co2: run.co2, t: run.t, on: run.on, done: run.done, e: run.e, half: run.half } }),
      // sug — SUG-ийн өөрийн түлхүүр (f-г түүнээс); тоонууд мужид; нэрийг (n — result() → X.result) дахин бүтээнэ
      load(s) { const q = s?.r; if (!isObj(q) || typeof q.sug !== "string" || !Object.prototype.hasOwnProperty.call(SUG, q.sug)) return;
        const sg = SUG[q.sug], S0 = sNum(q.S0, 0, 20), T = sNum(q.T, 0, 100, 30), t = sNum(q.t, 0, 1e4);
        run = { n: `${sg[0]}${q.sug === "none" ? "" : " " + S0 + " %"}, ${T} °C`, sug: q.sug, f: sg[1], T, S0, S: sNum(q.S, 0, S0), Y: sNum(q.Y, 0, 10, 2), viab: sNum(q.viab, 0, 1, 1), E: sNum(q.E, 0, 100), co2: sNum(q.co2, 0, 10), t, lp: t, pts: [[0, 0]], on: !!q.on, done: !!q.done, e: sNum(q.e, 0.5, 1.5, 1), half: !!q.half };
        runs = [run]; runsChart(X, runs); X.act("go", { n: run.on ? "Зогсоох" : run.done ? "Шинэ гүйлт" : "Үргэлжлүүлэх", on: run.on }); },
    };
  };

  /* ---------- enz: ферментийн идэвх (T, pH, [S] — Михаэлис–Ментен) ---------- */
  M.enz = (X) => {
    const T3 = X.T;
    const EZ = { cat: { n: "Каталаза (элэг)", s: "H₂O₂", Km: 0.25, V: 120, pH: 7.0, u: "мкмоль/мин", amt: 1470, dur: 60, sp: 8 }, amy: { n: "Амилаза (шүлс)", s: "цардуул", Km: 0.2, V: 25, pH: 6.8, u: "мг/мин", amt: 50, dur: 240, sp: 16 } };
    const fT = (T) => arr(45000, T, 37) / (1 + Math.exp((T - 43) / 2.5)) / 0.917;
    const fpH = (pH, o) => (1 + 2 * 10 ** -1.5) / (1 + 10 ** (o - 1.5 - pH) + 10 ** (pH - o - 1.5));
    const Vm = (e, T, pH) => EZ[e].V * fT(T) * fpH(pH, EZ[e].pH);
    /* ---- 3D ---- */
    const bx = -3.3, bz = -0.2;
    bath(X, 2.4, 1.2, 1.6, bx, bz, "Термостат (усан банн)");
    [-0.75, -0.25, 0.25, 0.75].forEach((dx, i) => { const v = X.vessel("tube", { r: 0.14, h: 1.5, color: ["#f1f5f9", "#fef3c7", "#e0f2fe", "#fce7f3"][i], op: 0.5, level: 0.55 }); X.add(v.g, bx + dx, 0.04, bz); });
    X.add(X.cyl(0.025, 0.025, 1.6, "#e5e7eb"), bx + 1.0, 0.1, bz + 0.5); X.add(X.sphere(0.05, "#dc2626"), bx + 1.0, 0.12, bz + 0.5);
    const rk = X.rack(2, { gap: 0.6 }); X.add(rk.g, -0.7, 0, 1.0); X.tag(rk.g, "Сорьцны тавиур");
    const rt = X.vessel("tube", { r: 0.2, h: 1.9, color: "#eef6ff", op: 0.4, level: 0.4 }); X.add(rt.g, -0.7 + rk.slots[0][0], 0.08, 1.0); X.tag(rt.g, "Урвалын сорьц — фермент + субстрат");
    const rb = X.bubbles({ parent: rt.g, r: 0.12, y0: 0.06, y1: () => rt.y, size: 0.02, n: 40, speed: 1.2 });
    const rf = X.cyl(0.17, 0.17, 0.1, X.mat("#f8fafc", { op: 0.9 }), { seg: 16 }); rt.g.add(rf); rf.visible = false;
    X.tag(X.add(X.rbox(2.0, 0.14, 1.5, 0.05, "#f8fafc", { r: 0.3 }), 1.6, 0, 1.0), "Цэгэн хавтан — иодын сорил (цардуул үлдсэн эсэх)");
    const wells = new T3.InstancedMesh(new T3.CylinderGeometry(0.16, 0.16, 0.025, 20).translate(0, 0.0125, 0), new T3.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.3 }), 12), m4 = new T3.Matrix4(), W0 = X.col("#e2e8f0");
    for (let i = 0; i < 12; i++) { m4.makeTranslation(1.6 - 0.66 + (i % 4) * 0.44, 0.14, 1.0 - 0.44 + Math.floor(i / 4) * 0.44); wells.setMatrixAt(i, m4); wells.setColorAt(i, W0); }
    X.g.add(wells); X.tag(wells, "Цэгэн хавтангийн нүхнүүд (20 с тутам дусал)");
    X.add(X.bottle({ label: "I₂/KI", color: "#7c2d12", h: 0.7, r: 0.22 }), 3.0, 0, 1.5);
    [["Фермент", "#0e7490"], ["Субстрат", "#7c5a2b"], ["pH 4", "#dc2626"], ["pH 7", "#16a34a"], ["pH 10", "#2563eb"]].forEach(([n, c], i) => X.add(X.bottle({ label: n, color: c, h: i > 1 ? 0.8 : 1.1, r: i > 1 ? 0.26 : 0.34 }), -0.9 + i * 0.85, 0, -2.4));
    const dev = X.device({ w: 2.0, h: 1.1, d: 1.0, label: "Цаг · идэвх", screen: { w: 1.6, h: 0.55, y: 0.72 } }); X.add(dev.g, 3.8, 0, -1.2, -0.3); X.tag(dev.g, "Секундомер, идэвхийн тооцоолуур");
    X.label("Термостат", [bx, 1.8, bz]); X.label("Иодын цэгэн хавтан", [1.6, 0.9, 1.0]); const lbS = X.label("", [-0.7, 2.6, 1.0], { cls: "big" });

    /* ---- загвар: v = Vmax(T,pH)·[S]/(Km+[S]) ---- */
    let as = null, last = null, recs = [], view = "T", acc = 0;
    const VN = { T: "v–T", pH: "v–pH", S: "v–[S]", LB: "Лайнуивер–Берк" };
    const sel = (k) => recs.filter((r) => r.e === X.p.enz && (k === "T" ? r.pH === X.p.pH && r.S === X.p.S : k === "pH" ? r.T === X.p.T && r.S === X.p.S : r.T === X.p.T && r.pH === X.p.pH));
    const mmFit = (P) => {
      if (P.length < 3) return null;
      const sse = (K) => { let a = 0, b = 0; for (const r of P) { const g = r.S / (K + r.S); a += r.v * g; b += g * g; } const V = a / b; let e = 0; for (const r of P) e += (r.v - V * r.S / (K + r.S)) ** 2; return [e, V]; };
      let lo = Math.log(0.005), hi = Math.log(5);
      for (let i = 0; i < 60; i++) { const m1 = lo + (hi - lo) * 0.382, m2 = lo + (hi - lo) * 0.618; if (sse(Math.exp(m1))[0] < sse(Math.exp(m2))[0]) hi = m2; else lo = m1; }
      const K = Math.exp((lo + hi) / 2); return { Km: K, V: sse(K)[1] };
    };
    function replot() {
      const E = EZ[X.p.enz], uy = `v, ${E.u}`, P = sel(view === "LB" ? "S" : view);
      if (view === "S") {
        X.chartCfg({ x: "[S], %", y: uy, type: "line", fit: false, xr: [0, 3], yr: undefined, lines: [], series: [{ n: "Михаэлис–Ментен", c: "#0f172a" }].concat(Array.from({ length: 12 }, (_, i) => ({ n: i ? "" : "Хэмжилт", c: "#e11d48" }))) });
        const f = mmFit(P); if (f) { const pts = []; for (let s = 0.02; s <= 3.0001; s += 0.06) pts.push([+s.toFixed(2), +(f.V * s / (f.Km + s)).toFixed(3)]); X.plotSet(0, pts); }
        P.slice(-12).forEach((r, i) => X.plotSet(i + 1, [[r.S, r.v]]));
      } else if (view === "LB") {
        X.chartCfg({ x: "1/[S], %⁻¹", y: `1/v, мин/${E.u.split("/")[0]}`, type: "scatter", fit: true, xr: undefined, yr: undefined, lines: [], series: [{ n: "", c: "#7c3aed" }] });
        X.plotSet(0, P.map((r) => [+(1 / r.S).toFixed(3), +(1 / r.v).toFixed(5)]));
      } else {
        X.chartCfg({ x: view === "T" ? "T, °C" : "pH", y: uy, type: "both", fit: false, xr: view === "T" ? [0, 80] : [2, 12], yr: undefined, lines: [], series: [{ n: "", c: view === "T" ? "#dc2626" : "#16a34a" }] });
        X.plotSet(0, P.map((r) => [view === "T" ? r.T : r.pH, r.v]).sort((a, b) => a[0] - b[0]));
      }
      X.act("view", { n: "График: " + VN[view] });
    }
    function result() {
      const E = EZ[X.p.enz], k = view === "LB" ? "S" : view, P = sel(k);
      if (P.length < 4) { X.result(`«${VN[view]}» хамаарлыг тодорхойлоход бусад нөхцөлийг тогтмол барьж дор хаяж 4 хэмжилт бүртгэнэ (одоо ${P.length}).`); return; }
      if (k === "T") {
        const b = P.reduce((a, r) => r.v > a.v ? r : a), hot = P.filter((r) => r.T >= 55);
        X.result(`${E.n}: идэвх хамгийн их <b>T<sub>opt</sub> ≈ ${b.T} °C</b> (v₀ = ${b.v} ${E.u}). ` + (hot.length ? `${Math.min(...hot.map((r) => r.T))} °C ба түүнээс дээш идэвх ${(Math.max(...hot.map((r) => r.v)) / b.v * 100).toFixed(0)} %-иас хэтрэхгүй — уургийн орон зайн бүтэц эвдэрч <b>денатурацид</b> орсон.` : "Дулааны денатурацийг ажиглахын тулд 55–70 °C-д хэмжинэ үү.") + " Бага температурт молекулын хөдөлгөөн удааширч идэвх буурна (Q₁₀ ≈ 2).");
      } else if (k === "pH") {
        const b = P.reduce((a, r) => r.v > a.v ? r : a);
        X.result(`${E.n}: идэвх хамгийн их <b>pH<sub>opt</sub> ≈ ${b.pH}</b> (загварын утга ${E.pH}). Хүчиллэг ба шүлтлэг орчинд идэвхтэй төвийн амин хүчлийн бүлгүүдийн цэнэг өөрчлөгдөж, субстрат холбогдох чадвар буурна.`);
      } else {
        const f = X.linfit(P.map((r) => [1 / r.S, 1 / r.v])), mm = mmFit(P), Vt = Vm(X.p.enz, X.p.T, X.p.pH);
        if (!f || f.b <= 0) { X.result("Лайнуивер–Берк шулууны огтлолцол сөрөг гарлаа — [S]-ийн өргөн мужид (0.05–3 %) хэмжилт нэмнэ үү."); return; }
        X.result(`Лайнуивер–Берк: 1/v = (K<sub>m</sub>/V<sub>max</sub>)·1/[S] + 1/V<sub>max</sub> → <b>V<sub>max</sub> = ${fN(1 / f.b)} ${E.u}, K<sub>m</sub> = ${(f.a / f.b).toFixed(3)} %</b> (R² = ${f.r2.toFixed(3)}). Шугаман бус MM fit: V<sub>max</sub> = ${fN(mm.V)}, K<sub>m</sub> = ${mm.Km.toFixed(3)} %. Загварын утга: K<sub>m</sub> = ${E.Km} %, V<sub>max</sub> = ${fN(Vt)} ${E.u}.`);
      }
      X.step(5);
    }
    function endAssay() {
      const E = EZ[as.e], v = +(as.v0 * (1 + X.noise(0.03))).toFixed(as.e === "cat" ? 1 : 2);
      last = { e: as.e, T: as.T, pH: as.pH, S: as.S0, v, done: false };
      X.note(`v₀ = ${v} ${E.u}` + (as.e === "amy" ? (as.ach ? ` · ахромат цэг ≈ ${as.ach} с` : " · 4 мин-д цардуул бүрэн задраагүй") : ""));
      as = null; X.sync();
    }
    function simAssay(h) {
      const E = EZ[as.e], n = Math.ceil(h / 0.5), d = h / n;
      for (let i = 0; i < n && as; i++) {
        as.S = Math.max(0, as.S - as.vm * as.S / (E.Km + as.S) * d / 60 / E.amt); as.t += d;
        if (as.e === "amy" && as.spot < 12 && as.t >= (as.spot + 1) * 20) { const f = as.S / as.S0; wells.setColorAt(as.spot, X.col(mix("#d9a441", "#1e1b4b", Math.pow(cl((f - 0.06) / 0.6), 0.7)))); wells.instanceColor.needsUpdate = true; as.spot++; if (!as.ach && f < 0.1) as.ach = as.spot * 20; }
        if (as.t >= E.dur) endAssay();
      }
    }
    function render() {
      const E = EZ[X.p.enz];
      dev.scr.set([as ? `t ${as.t.toFixed(0)} / ${E.dur} с` : last ? `v₀ ${last.v}` : "бэлэн", `${X.p.T} °C · pH ${(+X.p.pH).toFixed(1)}`]);
      lbS.set(as ? `${EZ[as.e].s} ${as.S.toFixed(2)} %` : `${E.n}`);
    }
    return {
      title: "Ферментийн идэвх: температур, pH, субстрат (Михаэлис–Ментен)",
      goal: "Каталаза ба амилазын эхний хурдыг (v₀) өөр өөр температур, pH, субстратын концентрацад хэмжиж, оновчтой нөхцөл, Михаэлисийн тогтмол Km ба Vmax-ийг Лайнуивер–Берк аргаар тодорхойлох.",
      kit: ["Термостат (усан банн)", "Сорьцууд, тавиур", "Ферментийн уусмал (элэгний каталаза / шүлсний амилаза)", "Субстрат: H₂O₂ эсвэл 1 % цардуул", "Буфер уусмал pH 2–12", "Иодын уусмал (I₂/KI), цэгэн хавтан", "Пипетка, секундомер"],
      theory: "<p>Фермент (E) субстраттай (S) идэвхтэй төвдөө холбогдож бүтээгдэхүүн болгоно: E + S ⇌ ES → E + P. <b>Михаэлис–Ментен</b>: v = V<sub>max</sub>·[S]/(K<sub>m</sub> + [S]); K<sub>m</sub> — v = V<sub>max</sub>/2 үеийн [S].</p><p><b>Лайнуивер–Берк</b>: 1/v = (K<sub>m</sub>/V<sub>max</sub>)·(1/[S]) + 1/V<sub>max</sub> — шулууны огтлолцлоос V<sub>max</sub>, налалтаас K<sub>m</sub>.</p><p>Температур: хурд өсч (Q₁₀ ≈ 2) ≈37–40 °C-д хамгийн их, 50 °C-аас дээш уураг денатурацид орно. pH: каталаза ≈7.0, шүлсний амилаза ≈6.8. Каталаза: 2H₂O₂ → 2H₂O + O₂↑ (бөмбөлөг). Амилаза цардуулыг мальтоз болгоно — иодтой хөх-хар өнгө алга болох (ахромат цэг) хугацаагаар хянана.</p>",
      safety: "H₂O₂ нүд, арьс цочрооно — нүдний шил, бээлий. Иод хувцас будна. Шүлсний дээжийг зөвхөн өөрийнхөөрөө, ариун саванд авна. Халуун устай болгоомжтой ажиллана.",
      steps: ["Фермент, буфер, субстратыг термостатад тэнцвэржүүлнэ (бэлэн)", "Температур, pH, субстратын концентрацыг сонгоно", "«Хэмжих» — ферментийг субстратад нэмж эхний хурдыг (v₀) хэмжинэ", "Үр дүнг бүртгэнэ", "Нэг хүчин зүйлийг өөрчилж, бусдыг тогтмол барин давтана", "График (v–T, v–pH, Лайнуивер–Берк)-аас T_opt, pH_opt, Km, Vmax-ийг олно"],
      params: [{ k: "enz", n: "Фермент", opts: Object.entries(EZ).map(([k, v]) => [k, v.n]), v: "cat" }, { k: "T", n: "Температур", u: "°C", min: 0, max: 80, step: 1, v: 37 }, { k: "pH", n: "pH (буфер)", min: 2, max: 12, step: 0.5, v: 7 }, { k: "S", n: "Субстратын концентрац [S]", u: "%", min: 0.05, max: 3, step: 0.05, v: 1 }],
      actions: [{ k: "meas", n: "Хэмжих", pri: true, icon: "play" }, { k: "view", n: "График: v–T", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: "T, °C", y: "v, мкмоль/мин", type: "both", xr: [0, 80] },
      cols: ["Фермент", "T, °C", "pH", "[S], %", "v₀"],
      view: { pos: [0.2, 4.6, 10.0], target: [-0.3, 1.0, 0.2] },
      reset() { as = null; last = null; recs = []; view = "T"; for (let i = 0; i < 12; i++) wells.setColorAt(i, W0); wells.instanceColor.needsUpdate = true; rb.set(0); rf.visible = false; X.result(null); X.step(0); replot(); render(); },
      onParam(k) {
        if (k === "T" || k === "pH" || k === "S") view = k === "S" ? (view === "LB" ? "LB" : "S") : k;
        if (k === "enz") { for (let i = 0; i < 12; i++) wells.setColorAt(i, W0); wells.instanceColor.needsUpdate = true; }
        X.step(1); replot(); if (recs.length) result();
      },
      onAction(k) {
        if (k === "meas") {
          if (as) { X.note("Хэмжилт явж байна…"); return; }
          const E = EZ[X.p.enz], vm = Vm(X.p.enz, X.p.T, X.p.pH);
          as = { e: X.p.enz, T: +X.p.T, pH: +X.p.pH, S0: +X.p.S, S: +X.p.S, t: 0, vm, v0: vm * X.p.S / (E.Km + X.p.S), spot: 0, ach: 0 };
          if (as.e === "amy") { for (let i = 0; i < 12; i++) wells.setColorAt(i, W0); wells.instanceColor.needsUpdate = true; }
          X.step(2);
        } else if (k === "view") { view = { T: "pH", pH: "S", S: "LB", LB: "T" }[view]; replot(); if (recs.length) result(); }
        else if (k === "rec") {
          if (!last) { X.note(as ? "Хэмжилт дуусахыг хүлээнэ үү" : "Эхлээд «Хэмжих» товчийг дарна уу", true); return; }
          if (last.done) { X.note("Энэ хэмжилт бүртгэгдсэн — нөхцөлөө өөрчилж дахин хэмжинэ үү"); return; }
          last.done = true; recs.push(last); X.row([EZ[last.e].n.split(" ")[0], last.T, last.pH, last.S, last.v]); X.step(3); if (recs.length >= 3) X.step(4); replot(); result(); X.sync();
        }
      },
      tick(dt) {
        if (as) simAssay(dt * EZ[as.e].sp);
        const a = as && as.e === "cat" ? Math.min(1, as.vm * as.S / (EZ.cat.Km + as.S) / 120) : 0; rb.set(a > 0.01 ? 0.1 + 0.9 * a : 0);
        rf.visible = a > 0.3; if (rf.visible) { rf.position.y = rt.y; rf.scale.y = 1 + a * 3; }
        acc += dt; if (acc > 0.1) { acc = 0; render(); }
      },
      read: () => { const E = EZ[X.p.enz]; return [["T", X.p.T, "°C"], ["pH", (+X.p.pH).toFixed(1)], ["Хэмжилт", as ? as.t.toFixed(0) : "—", as ? "с" : ""], ["v₀", last ? last.v : "—", E.u]]; },
      busy: () => !!as,
      snap: () => ({ a: as, l: last, view }),
      // e — EZ-ийн өөрийн түлхүүр; нөхцөл, хурд — тоо (last → recs → result() → X.result); spot — 0..12 индекс; view — VN-ийн түлхүүр
      load(s) { if (!s) return; const okE = (e) => typeof e === "string" && Object.prototype.hasOwnProperty.call(EZ, e), a = s.a, l = s.l;
        as = isObj(a) && okE(a.e) ? { e: a.e, T: sNum(a.T, 0, 80, 37), pH: sNum(a.pH, 2, 12, 7), S0: sNum(a.S0, 0, 3), S: sNum(a.S, 0, 3), t: sNum(a.t, 0, 1e4), vm: sNum(a.vm, 0, 1e6), v0: sNum(a.v0, 0, 1e6), spot: sInt(a.spot, 0, 12), ach: sNum(a.ach, 0, 1e4) } : null;
        last = isObj(l) && okE(l.e) ? { e: l.e, T: sNum(l.T, 0, 80, 37), pH: sNum(l.pH, 2, 12, 7), S: sNum(l.S, 0.01, 3, 1), v: sNum(l.v, 0, 1e6), done: l.done === true } : null;
        if (typeof s.view === "string" && Object.prototype.hasOwnProperty.call(VN, s.view)) { view = s.view; replot(); } },
    };
  };

  /* ---------- compost: компостжилт (мезофил → термофил → хөргөлт → боловсорлт) ---------- */
  M.compost = (X) => {
    const T3 = X.T, DEND = 60, cx = -1.2, cz = 0.2, W = 3.4, D = 2.4;
    const AER = { none: ["Агааржуулалтгүй", 0, 0.3], week: ["7 хоногт сэрээдэх", 7, 0.3], d3: ["3 хоногт сэрээдэх", 3, 0.3], forced: ["Албадмал агааржуулалт", 0, 5] };
    /* ---- 3D ---- */
    const wd = X.mat("#a16207", { r: 0.85 }), wd2 = X.mat("#854d0e", { r: 0.85 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => X.add(X.box(0.14, 1.5, 0.14, wd2), cx + a * W / 2, 0, cz + b * D / 2));
    for (let i = 0; i < 3; i++) {
      const y = 0.1 + i * 0.45;
      X.add(X.box(W, 0.3, 0.06, wd), cx, y, cz - D / 2); X.add(X.box(0.06, 0.3, D, wd), cx - W / 2, y, cz); X.add(X.box(0.06, 0.3, D, wd), cx + W / 2, y, cz);
      if (i < 2) X.add(X.box(W, 0.3, 0.06, wd), cx, y, cz + D / 2);
    }
    const pm = dynMat(X, "#7a6232", { r: 0.95 }), pile = new T3.Mesh(new T3.SphereGeometry(1, 28, 16), pm); pile.scale.set(1.55, 1.05, 1.1); X.add(pile, cx, 0.15, cz);
    X.tag(pile, "Компостын овоо — ногоон (N) + хүрэн (C) хаягдал");
    const bits = []; for (let i = 0; i < 9; i++) { const a = i * 2.1, r = 0.3 + (i % 3) * 0.35, px = r * Math.cos(a), pz = r * Math.sin(a), yy = 0.15 + 1.05 * Math.sqrt(Math.max(0, 1 - (px / 1.55) ** 2 - (pz / 1.1) ** 2)); const b = X.add(X.box(0.2, 0.04, 0.07, i % 2 ? "#65a30d" : "#d6b46a"), cx + px, yy - 0.01, cz + pz, a); bits.push(b); }
    X.tag(X.add(X.box(W, 0.08, 0.16, wd2), cx, 1.42, cz - D / 2), "Банзан хайрцаг (агаар нэвтэрнэ)");
    const stem = X.add(X.cyl(0.03, 0.03, 2.0, "#cbd5e1", { m: 0.8, r: 0.3 }), cx + 0.3, 0.1, cz + 0.25); stem.rotation.z = -0.35; X.tag(stem, "Компостын термометр (50 см иштэй)");
    const tip = [cx + 0.3 + 2.0 * Math.sin(0.35), 0.1 + 2.0 * Math.cos(0.35)];
    X.add(X.cyl(0.36, 0.36, 0.07, "#334155", { m: 0.5 }), tip[0], tip[1] + 0.05, cz + 0.2).rotation.x = Math.PI / 2;
    const dial = X.screen(0.64, 0.64, { px: 256, bg: "#f8fafc" }); X.add(dial.mesh, tip[0], tip[1] + 0.05, cz + 0.245); X.tag(dial.mesh, "Термометрийн заалт, °C");
    const steam = X.bubbles({ x: cx, z: cz, r: 0.9, y0: 1.05, y1: 3.0, size: 0.1, n: 30, speed: 0.45, color: "#f8fafc" });
    const fk = new T3.Group(); X.add(fk, 2.2, 0, 1.0);
    fk.add(X.cyl(0.035, 0.035, 2.2, "#b45309", { r: 0.8 })); const cb = X.box(0.42, 0.06, 0.05, "#64748b", { m: 0.8 }); cb.position.y = 2.15; fk.add(cb);
    for (let i = 0; i < 4; i++) { const tn = X.cyl(0.018, 0.012, 0.5, "#94a3b8", { m: 0.85, r: 0.3 }); tn.position.set(-0.18 + i * 0.12, 2.15, 0); fk.add(tn); }
    fk.rotation.z = Math.PI + 0.25; fk.position.y = 2.65; X.tag(fk, "Сэрээ — дарж овоог сэрээдэх", () => turn(true));
    const lg = X.device({ w: 2.1, h: 1.2, d: 1.0, label: "Өгөгдөл бүртгэгч", screen: { w: 1.7, h: 0.62, y: 0.78 } }); X.add(lg.g, 3.6, 0, -1.3, -0.35); X.tag(lg.g, "Өгөгдөл бүртгэгч — T, O₂, хоног");
    X.label("Компостын овоо", [cx, 2.0, cz - 0.6]); const lbT = X.label("", [tip[0] + 0.15, tip[1] + 0.55, cz + 0.25], { cls: "big" });

    /* ---- загвар: биохимийн дулаан ялгаралт − дулаан алдагдал, O₂ хэрэглээ ба нийлүүлэлт ---- */
    let on = false, fin = false, d = 0, T = 15, B = 1, O = 1, lt = 0, turns = 0, a55 = 0, pk = { T: 0, d: 0 }, run = null, runs = [], acc = 0, fkT = 0, lp = -1, anaer = false;
    const fM = (m) => Math.exp(-(((m - 55) / 13) ** 2)), fCN = (cn) => Math.exp(-((Math.log(cn / 28) / 0.7) ** 2));
    const phase = () => !run ? "—" : T >= 45 ? "Термофил" : pk.T < 45 || d < pk.d + 0.5 ? "Мезофил" : T < +X.p.ta + 6 && d > pk.d + 5 ? "Боловсорлт" : "Хөргөлт";
    function newRun() {
      d = 0; T = Math.max(+X.p.ta, 8) + 2; B = 1; O = 1; lt = 0; turns = 0; a55 = 0; pk = { T, d: 0 }; anaer = false; lp = -1; fin = false;
      run = { n: `C:N ${X.p.cn}, ${X.p.moist} %, ${AER[X.p.aer][0].toLowerCase()}`, cn: +X.p.cn, pts: [[0, +T.toFixed(1)]] }; runs.push(run); if (runs.length > 4) runs.shift(); runsChart(X, runs);
      bits.forEach((b) => (b.visible = true)); X.result(null); X.step(0); X.step(1); X.step(2); if (runs.length > 1) X.step(5);
    }
    function turn(manual) { if (!run || fin) { if (manual) X.note("Эхлээд ажиглалтыг эхлүүлнэ үү", true); return; } lt = d; O = 1; T -= 0.12 * (T - X.p.ta); turns++; fkT = 1.2; X.step(4); }
    function result() {
      const ml = 0.6 * (1 - B) * 100, cnF = run.cn * (1 - 0.55 * (1 - B)) / (run.cn < 18 ? 0.7 : 0.95), mature = cnF < 20 && T < +X.p.ta + 8 && B < 0.4;
      const ok = a55 >= 15 && turns >= 5 ? "овоолгын арга: ≥15 хоног, ≥5 сэрээдэлт — эмгэг төрүүлэгч, хогийн ургамлын үр устсан ✓" : a55 >= 3 && X.p.aer === "forced" ? "албадмал агааржуулалттай овоо: ≥3 хоног — шаардлага хангасан ✓" : "эмгэг төрүүлэгчийг устгах шаардлага (≥55 °C-д 3–15 хоног) хангагдаагүй ✗";
      X.result(`Оргил температур <b>${pk.T.toFixed(1)} °C</b> (${pk.d.toFixed(1)}-р хоног); ≥55 °C-д <b>${a55.toFixed(1)} хоног</b> (${ok}). Сэрээдэлт ${turns} удаа, хуурай массын алдагдал ≈ <b>${ml.toFixed(0)} %</b>, эцсийн C:N ≈ ${cnF.toFixed(0)} — ${mature ? "компост <b>боловсорсон</b>" : "бүрэн боловсроогүй"}.`
        + (pk.T < 40 ? (X.p.ta < 5 ? " Орчны температур хэт бага — овоо халж чадсангүй (өвөл дулаалгатай саванд компостлоно)." : " Микробын идэвх сул — C:N, чийг, агааржуулалтаа шалгана уу.") : "") + (run.cn < 18 ? " C:N бага тул азот аммиак (NH₃) хэлбэрээр алдагдаж үнэр гарсан." : run.cn > 45 ? " C:N их — азот дутагдаж задрал удааширсан." : ""));
      X.step(5); X.sync();
    }
    function sim(h) {
      const n = Math.ceil(h / 0.01), dd = h / n, A = AER[X.p.aer], m = +X.p.moist, ta = +X.p.ta;
      for (let i = 0; i < n; i++) {
        if (A[1] && d - lt >= A[1]) turn();
        let s = A[2] + 3 * Math.exp(-(d - lt) / 2.5); if (m > 62) s *= Math.max(0.15, 1 - (m - 62) / 22);
        const k = 0.06 * ctmi(T, 5, 58, 76) * Math.sqrt(fM(m) * fCN(run.cn)) * (0.2 + 0.8 * O / (O + 0.08));
        T += (1300 * k * B - (1.0 + (X.p.aer === "forced" ? 0.25 : 0)) * (T - ta)) * dd;
        O = cl(O + (s * (1 - O) - 30 * k * B) * dd); B -= k * B * dd; d += dd;
        if (T >= 55) a55 += dd; if (T > pk.T) pk = { T, d };
      }
      if (O < 0.08 && !anaer) { anaer = true; X.note("O₂ дутагдаж агааргүй задрал эхэллээ — үнэр (H₂S, CH₄) гарна, овоог сэрээдэнэ үү", true); } else if (O > 0.3) anaer = false;
      if (d - lp >= 0.25) { lp = d; const p = [+d.toFixed(2), +(T + X.noise(0.2)).toFixed(1)]; run.pts.push(p); X.plot(runs.indexOf(run), p[0], p[1]); }
      if (d >= DEND) { on = false; fin = true; X.act("go", { n: "Шинэ овоо", on: false }); result(); }
    }
    function drawDial(c, w, h) {
      const x0 = w / 2, y0 = h / 2, R = w * 0.42, ang = (t) => Math.PI * 0.75 + (cl(t, -10, 80) + 10) / 90 * Math.PI * 1.5;
      c.strokeStyle = "#334155"; c.lineWidth = 8; c.beginPath(); c.arc(x0, y0, R + 10, 0, 7); c.stroke();
      c.strokeStyle = "rgba(220,38,38,.45)"; c.lineWidth = 16; c.beginPath(); c.arc(x0, y0, R - 12, ang(55), ang(75)); c.stroke();
      c.fillStyle = "#0f172a"; c.font = "700 20px Manrope, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.strokeStyle = "#0f172a"; c.lineWidth = 3;
      for (let t = -10; t <= 80; t += 10) { const a = ang(t); c.beginPath(); c.moveTo(x0 + Math.cos(a) * (R - 4), y0 + Math.sin(a) * (R - 4)); c.lineTo(x0 + Math.cos(a) * (R - 22), y0 + Math.sin(a) * (R - 22)); c.stroke(); if (t % 20 === 0) c.fillText(String(t), x0 + Math.cos(a) * (R - 42), y0 + Math.sin(a) * (R - 42)); }
      c.fillText("°C", x0, y0 + R * 0.55);
      const a = ang(T); c.strokeStyle = "#dc2626"; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + Math.cos(a) * (R - 18), y0 + Math.sin(a) * (R - 18)); c.stroke();
      c.fillStyle = "#334155"; c.beginPath(); c.arc(x0, y0, 9, 0, 7); c.fill();
    }
    function render() {
      dial.set(drawDial); lbT.set(`${T.toFixed(1)} °C`);
      lg.scr.set([`${d.toFixed(1)} хоног  ${T.toFixed(1)} °C`, `O₂ ${(O * 21).toFixed(1)} % · ${phase()}`]);
      pm.color.copy(X.col(mix("#7a6232", "#2f2216", (1 - B) * 1.3))); bits.forEach((b, i) => (b.visible = B > 0.3 + (i % 3) * 0.12));
    }
    return {
      title: "Компостжилт: овооны температур, C:N, чийг, агааржуулалт",
      goal: "Компостын овооны температурыг хоногоор ажиглаж, мезофил → термофил → хөргөлт → боловсорлтын үе шатыг тодорхойлох; C:N харьцаа, чийг, агааржуулалт хэрхэн нөлөөлөхийг үнэлж эмгэг төрүүлэгч устах нөхцөл (≥55 °C) хангагдсан эсэхийг шалгах.",
      kit: ["Банзан компостын хайрцаг (≈1 м³)", "Ногоон хаягдал (хүнсний үлдэгдэл, өвс) ба хүрэн хаягдал (сүрэл, навч, модны үртэс)", "Компостын термометр (50 см иштэй)", "Чийг хэмжигч, O₂ мэдрэгч", "Сэрээ", "Өгөгдөл бүртгэгч"],
      theory: "<p>Аэроб задрал: органик бодис + O₂ → CO₂ + H₂O + NH₃ + <b>дулаан</b> (глюкоз: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O, ΔH ≈ −2800 кЖ/моль). Ялгарсан дулаан алдагдлаасаа их бол овоо халдаг.</p><p>Үе шат: <b>мезофил</b> (20–45 °C) → <b>термофил</b> (45–70 °C, эмгэг төрүүлэгч, хогийн ургамлын үр устана) → хөргөлт → <b>боловсорлт</b> (ялзмаг). Шаардлага: ≥55 °C-д 3 хоног (саван/албадмал агааржуулалт) эсвэл овоолгод ≥15 хоног + ≥5 сэрээдэлт.</p><p>Оновчтой нөхцөл: <b>C:N = 25–30</b> (бага бол NH₃ алдагдана, их бол азот дутна), чийг <b>50–60 %</b>, O₂ &gt; 5 % (сэрээдэх, агааржуулах). O₂ дутвал агааргүй задрал явагдаж H₂S, CH₄ үнэр гарна.</p>",
      safety: "Сэрээдэхдээ бээлий, тоосны маск зүүнэ — мөөгний спор (Aspergillus) амьсгалын замд нөлөөлнө. Термофил үед овооны гол 70 °C хүрч болно. Мах, сүү, өвчтэй амьтны ялгадас хийхгүй.",
      steps: ["Ногоон (N) ба хүрэн (C) хаягдлыг C:N ≈ 25–30 харьцаагаар холино", "Чийгийг 50–60 % болгоно (атгахад дусал гарахгүй)", "Овоолж, термометрийг голд нь хатгаад ажиглалтыг эхлүүлнэ", "Өдөр бүр температурыг бүртгэнэ", "Овоог тогтмол сэрээдэж агааржуулна", "Термофил үе (≥55 °C) ба боловсорлыг үнэлнэ"],
      params: [{ k: "cn", n: "C:N харьцаа", min: 10, max: 60, step: 1, v: 28 }, { k: "moist", n: "Чийг", u: "%", min: 30, max: 80, step: 1, v: 55 }, { k: "aer", n: "Агааржуулалт", opts: Object.entries(AER).map(([k, v]) => [k, v[0]]), v: "d3" }, { k: "ta", n: "Орчны температур", u: "°C", min: -10, max: 30, step: 1, v: 15 }],
      actions: [{ k: "go", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "turn", n: "Сэрээдэх", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: "t, хоног", y: "T, °C", type: "line", xr: [0, 60], yr: [-10, 75], lines: [{ y: 55, n: "55 °C — эмгэг төрүүлэгч устана", c: "#dc2626" }] },
      cols: ["Хоног", "T, °C", "O₂, %", "Массын алдагдал, %", "Үе шат"],
      view: { pos: [1.4, 5.0, 10.6], target: [0.2, 1.2, 0] },
      reset() { on = fin = false; run = null; runs = []; d = 0; T = Math.max(+X.p.ta, 8) + 2; B = 1; O = 1; turns = 0; a55 = 0; pk = { T, d: 0 }; X.plotClear(); X.result(null); X.step(0); X.step(1); X.act("go", { n: "Эхлүүлэх", on: false }); render(); },
      onParam(k) { if (k === "cn" && run && !fin) X.note("C:N нь түүхий эдийн жор — шинэ овоонд хэрэглэгдэнэ"); },
      onAction(k) {
        if (k === "go") { if (!run || fin) { newRun(); on = true; } else on = !on; X.act("go", { n: on ? "Түр зогсоох" : "Үргэлжлүүлэх", on }); X.sync(); }
        else if (k === "turn") turn(true);
        else if (k === "rec") { X.row([+d.toFixed(1), +T.toFixed(1), +(O * 21).toFixed(1), +(0.6 * (1 - B) * 100).toFixed(1), phase()]); X.step(3); if (!on && run && d >= 20 && !fin) result(); }
      },
      tick(dt) {
        if (on) sim(dt);
        steam.set(T > 42 ? Math.min(1, (T - 42) / 20) * (X.p.ta < 10 ? 1 : 0.7) : 0);
        if (fkT > 0) { fkT = Math.max(0, fkT - dt); const s = Math.sin((1 - fkT / 1.2) * Math.PI); fk.position.set(2.2 + (cx + 1.0 - 2.2) * s, 2.65 - 0.5 * s, 1.0 + (cz + 0.3 - 1.0) * s); fk.rotation.z = Math.PI + 0.25 - 0.5 * s; }
        acc += dt; if (acc > 0.1) { acc = 0; render(); }
      },
      read: () => [["Хоног", d.toFixed(1)], ["T", T.toFixed(1), "°C"], ["O₂", (O * 21).toFixed(1), "%"], ["≥55 °C", a55.toFixed(1), "хоног"], ["Үе шат", phase()]],
      busy: () => on,
      snap: () => ({ on, fin, d, T, B, O, lt, turns, a55, pk, cn: run ? run.cn : +X.p.cn }),
      // бүгд тоо/логик, мужид (sim, result() → X.result-д тооцно); pk — {T, d}
      load(s) { if (!s) return; on = !!s.on; fin = !!s.fin; d = sNum(s.d, 0, 1000); T = sNum(s.T, -50, 120, T); B = sNum(s.B, 0, 1, 1); O = sNum(s.O, 0, 1, 1); lt = sNum(s.lt, 0, 1000); turns = sInt(s.turns, 0, 1e5); a55 = sNum(s.a55, 0, 1000);
        pk = isObj(s.pk) ? { T: sNum(s.pk.T, -50, 120), d: sNum(s.pk.d, 0, 1000) } : { T, d: 0 }; const cn = sNum(s.cn, 10, 60, 28);
        if (!run) { run = { n: "Хамтрагчийн овоо", cn, pts: [] }; runs = [run]; runsChart(X, runs); } run.cn = cn; lp = d; X.act("go", { n: on ? "Түр зогсоох" : fin ? "Шинэ овоо" : "Үргэлжлүүлэх", on }); },
    };
  };

  /* ---------- biod: биодизель (трансэфиржилт) ---------- */
  M.biod = (X) => {
    const T3 = X.T, TEND = 120, hx = -2.6, hz = 0.1, sx = 1.5, sz = 0.2;
    /* ---- 3D ---- */
    const hp = X.hotplate(); X.add(hp.g, hx, 0, hz); X.tag(hp.g, "Халаагч, соронзон хутгагч");
    const fy = hp.topY, rbf = X.vessel("rbf", { r: 0.62, color: "#eab308", op: 0.82, level: 0.42 }); X.add(rbf.g, hx, fy, hz); X.tag(rbf.g, "Дугуй ёроолт колбо — тос + метоксид");
    const bar = X.add(X.cyl(0.04, 0.04, 0.3, "#ffffff"), hx, fy + 0.06, hz); bar.rotation.z = Math.PI / 2;
    const top = fy + rbf.h;
    const cj = X.add(X.cyl(0.17, 0.17, 2.3, X.glass(), { open: true }), hx, top + 0.05, hz); cj.renderOrder = 2; X.tag(cj, "Рефлюкс (буцаан) хөргөгч — метанолын уурыг конденсацлан буцаана");
    X.add(X.cyl(0.155, 0.155, 2.2, X.mat("#93c5fd", { op: 0.22 }), { open: true }), hx, top + 0.1, hz); X.add(X.cyl(0.055, 0.055, 2.5, X.glass()), hx, top - 0.05, hz);
    tubeA(X, [[hx + 0.17, top + 0.3, hz], [hx + 0.6, top + 0.2, hz + 0.1], [hx + 1.0, 0.5, hz + 0.9], [hx + 1.3, 0.05, hz + 1.5]], 0.045, "#2563eb");
    tubeA(X, [[hx + 0.17, top + 2.1, hz], [hx + 0.7, top + 2.2, hz], [hx + 1.4, 1.2, hz - 0.8], [hx + 1.6, 0.05, hz - 1.5]], 0.045, "#1d4ed8");
    X.add(X.cyl(0.06, 0.06, top + 2.6, "#c7ccd4", { m: 0.85, r: 0.25 }), hx, 0, hz - 1.45); X.add(X.rbox(0.9, 0.12, 0.7, 0.04, "#2b3340"), hx, 0, hz - 1.6); X.add(X.box(0.08, 0.1, 1.35, "#475569", { m: 0.4 }), hx, top + 1.2, hz - 0.75);
    const rIn = (y) => { const P = [[0.0, 0], [0.0, 0.35], [0.07, 0.5], [0.49, 1.45], [0.52, 1.75], [0.42, 2.05]]; for (let i = 1; i < P.length; i++) if (y <= P[i][1]) return P[i - 1][0] + (P[i][0] - P[i - 1][0]) * (y - P[i - 1][1]) / (P[i][1] - P[i - 1][1]); return 0.42; };
    const sfg = new T3.Group(); X.add(sfg, sx, 1.15, sz);
    const fgl = X.lathe([[0.03, 0], [0.03, 0.35], [0.1, 0.5], [0.52, 1.45], [0.55, 1.75], [0.45, 2.05], [0.14, 2.3], [0.12, 2.5]], X.glass(), { seg: 32 }); fgl.renderOrder = 2; sfg.add(fgl); X.tag(fgl, "Ялгах юүлүүр — глицерин доод давхаргад тунана");
    const sc = X.cyl(0.035, 0.035, 0.32, "#e5e7eb"); sc.rotation.z = Math.PI / 2; sc.position.set(-0.16, 0.18, 0); sfg.add(sc); const sh = X.box(0.05, 0.22, 0.05, "#1d4ed8"); sh.position.set(0.16, 0.18, 0); sfg.add(sh);
    const gm = dynMat(X, "#d6b45a", { op: 0.88, r: 0.2 }), em = dynMat(X, "#d6b45a", { op: 0.8, r: 0.15 }); let gL = null, eL = null;
    function layers(fg) {
      for (const m of [gL, eL]) if (m) { sfg.remove(m); m.geometry.dispose(); }
      const y0 = 0.38, yt = 1.85, vol = (a, b) => { let v = 0; for (let y = a; y < b; y += 0.01) v += rIn(y) ** 2 * 0.01; return v; }, tot = vol(y0, yt);
      let yg = y0; while (yg < yt && vol(y0, yg) < fg * tot) yg += 0.01;
      const shp = (a, b) => { const p = [[0.001, a]]; for (let i = 0; i <= 12; i++) { const y = a + (b - a) * i / 12; p.push([Math.max(0.001, rIn(y) - 0.005), y]); } p.push([0.001, b]); return p; };
      gL = X.lathe(shp(y0, yg), gm, { seg: 28 }); eL = X.lathe(shp(yg, yt), em, { seg: 28 }); gL.renderOrder = eL.renderOrder = 1; sfg.add(gL, eL);
    }
    const cbk = X.vessel("beaker", { r: 0.4, h: 0.8, color: "#7c2d12", op: 0.85, level: 0 }); X.add(cbk.g, sx, 0, sz); X.tag(cbk.g, "Глицерин цуглуулах стакан");
    X.add(X.cyl(0.06, 0.06, 4.0, "#c7ccd4", { m: 0.85, r: 0.25 }), sx + 0.9, 0, sz - 0.6); X.add(X.rbox(0.8, 0.12, 0.8, 0.04, "#2b3340"), sx + 0.9, 0, sz - 0.6); X.add(X.box(0.9, 0.08, 0.08, "#475569"), sx + 0.45, 2.8, sz - 0.3).rotation.y = -0.6;
    const thd = X.device({ w: 1.5, h: 1.0, d: 0.9, label: "Термометр", screen: { w: 1.15, h: 0.46, y: 0.66 } }); X.add(thd.g, -0.3, 0, -1.7, 0.1); X.tag(thd.g, "Дижитал термометр (колбоны дотор)");
    X.wire([hx + 0.3, fy + 1.2, hz + 0.3], [-0.6, 0.6, -1.25], "#1f2937", { sag: 0.5, r: 0.025 });
    X.add(X.bottle({ label: "CH₃OH", color: "#b91c1c" }), 3.3, 0, -1.8); X.add(X.bottle({ label: "KOH", color: "#e5e7eb", h: 0.8, r: 0.3 }), 4.1, 0, -1.6); X.add(X.bottle({ label: "Тос", color: "#ca8a04", h: 1.5, r: 0.45 }), 3.6, 0, -0.6);
    X.label("Рефлюкс хөргөгч", [hx, top + 2.75, hz]); X.label("Ялгах юүлүүр", [sx, 3.95, sz]); const lbX = X.label("", [hx + 1.1, fy + 1.0, hz + 0.6], { cls: "big" });

    /* ---- загвар: TG + 3MeOH ⇌ 3FAME + глицерин ---- */
    let on = false, sepd = false, t = 0, Xc = 0, Tl = 25, run = null, runs = [], acc = 0, dacc = 0, setl = 0, lp = -1;
    const Xeq = (r) => 0.985 - 0.285 * Math.exp(-(r - 3) / 1.3), soap = (k) => 0.008 + 0.05 * Math.max(0, k - 1.1) ** 1.3;
    const rk = () => { const k = run.koh, kf = k <= 1 ? k : 1 + 0.15 * (k - 1); return 0.35 * arr(50000, Tl, 60) * kf * (1 - Math.exp(-X.p.rpm / 250)); };
    function newRun() {
      run = { n: `${X.p.ratio}:1, KOH ${(+X.p.koh).toFixed(2)} %, ${X.p.T} °C`, ratio: +X.p.ratio, koh: +X.p.koh, pts: [[0, 0]] }; runs.push(run); if (runs.length > 6) runs.shift(); runsChart(X, runs);
      t = 0; Xc = 0; Tl = Math.min(+X.p.T, 64.7) - 5; sepd = false; setl = 0; lp = -1; for (const m of [gL, eL]) if (m) m.visible = false; cbk.setLevel(0); X.result(null); X.step(1); X.step(2);
    }
    function result() {
      const xe = Xc * 100, Y = Xc * (1 - soap(run.koh)) * 100, gly = Xc * 10.4;
      X.result(`${t.toFixed(0)} мин урвалын дараа эфирийн (FAME) агууламж <b>${xe.toFixed(1)} %</b> ${xe >= 96.5 ? "— EN 14214 (≥96.5 %) стандарт хангасан ✓" : "— EN 14214 (≥96.5 %) хангаагүй ✗"}; биодизелийн гарц ≈ <b>${Y.toFixed(1)} %</b> (100 г тосноос ≈ ${(Y * 1.004).toFixed(0)} г), глицерин ≈ <b>${gly.toFixed(1)} г</b> (онолоор 10.4 г).`
        + (run.koh > 1.5 ? " KOH хэт их — саван үүсч эмульс тогтон, ялгаралт ба гарц муудсан." : run.koh < 0.5 ? " KOH бага — урвал удаан явсан." : "")
        + (run.ratio < 5 ? ` Метанол:тос = ${run.ratio}:1 бага тул тэнцвэр бүрэн шилжээгүй (стехиометр 3:1, практикт 6:1).` : run.ratio > 9 ? " Илүүдэл метанол глицерины ялгаралтыг удаашруулж, сэргээх зардал нэмнэ." : "") + (X.p.T >= 64 ? " Метанол буцалж (64.7 °C) рефлюкс явагдсан." : ""));
      X.step(5); X.sync();
    }
    function sim(h) {
      const n = Math.ceil(h / 0.02), d = h / n, xe = Xeq(run.ratio);
      for (let i = 0; i < n; i++) { Tl += (Math.min(+X.p.T, 64.7) - Tl) / 3 * d; Xc += rk() * (Xc + 0.03) * Math.max(0, xe - Xc) * d; t += d; }
      if (t - lp >= 1) { lp = t; const p = [+t.toFixed(1), +Math.max(0, Xc * (1 - soap(run.koh)) * 100 + X.noise(0.4)).toFixed(1)]; run.pts.push(p); X.plot(runs.indexOf(run), p[0], p[1]); }
      if (t >= TEND) { on = false; X.act("go", { n: "Шинэ гүйлт", on: false }); X.note("Урвалын хугацаа дууслаа — «Ялгах» товчоор глицериныг салгана уу"); }
    }
    function sep() {
      if (!run || t < 5) { X.note("Урвалыг дор хаяж 5 мин явуулсны дараа ялгана", true); return; }
      if (sepd) { X.note("Аль хэдийн ялгасан — «Эхлүүлэх» товчоор шинэ гүйлт эхлүүлнэ"); return; }
      on = false; sepd = true; setl = 3; X.act("go", { n: "Шинэ гүйлт", on: false });
      const r = run, mexs = Math.max(0, (r.ratio - 3 * Xc) * 100 / 885 * 32.04 / 0.79), vg = Xc * 10.4 / 1.26 + 0.5 * mexs, ve = 100 * Xc / 0.88 + 100 * (1 - Xc) / 0.92 + 0.5 * mexs;
      layers(vg / (vg + ve)); X.step(4); result();
    }
    function render() {
      const c = mix("#eab308", "#fde68a", Xc); rbf.setColor(on ? mix(c, "#f5f5f4", 0.2) : c, on ? 0.9 : 0.8); rbf.setLevel(run ? 0.52 : 0.42);
      thd.scr.set([`${Tl.toFixed(1)} °C`, `${t.toFixed(0)} мин`]); lbX.set(`FAME ${(Xc * 100).toFixed(1)} % · ${t.toFixed(0)} мин`);
    }
    return {
      title: "Биодизель: тосны трансэфиржилт (метанол, KOH катализатор)",
      goal: "Ургамлын тосыг метанолтой KOH катализатороор трансэфиржүүлж биодизель (FAME) гаргах; молийн харьцаа, катализатор, температур, хутгалт гарцад хэрхэн нөлөөлөхийг судалж EN 14214 стандарттай харьцуулах.",
      kit: ["Дугуй ёроолт колбо 250 мл, рефлюкс хөргөгч", "Халаагч–соронзон хутгагч", "Термометр", "Ялгах юүлүүр 250 мл", "Ургамлын (эсвэл хэрэглэсэн) тос 100 г", "Метанол, KOH (1 %)", "Жин, дээжний сорьц (GC шинжилгээнд)"],
      theory: "<p>Трансэфиржилт: <b>триглицерид + 3CH₃OH ⇌ 3 RCOOCH₃ (FAME, биодизель) + C₃H₅(OH)₃ (глицерин)</b>. Урвал гурван шаттай (ди-, моноглицеридээр), тэнцвэрийн тул метанолыг илүүдлээр (6:1) авна.</p><p>KOH + CH₃OH → CH₃OK (метоксид) — нуклеофиль катализатор. Хэт их KOH эсвэл ус, чөлөөт тосны хүчил байвал <b>саван</b> үүсч (RCOOK) гарц буурна. Эхэндээ тос ба метанол холилддоггүй тул хурдыг хутгалт (массын шилжилт) хязгаарлана. k = A·e<sup>−Eₐ/RT</sup>, Eₐ ≈ 50 кЖ/моль; метанол 64.7 °C-д буцалдаг тул 60–65 °C-д рефлюкстэйгээр явуулна.</p><p>100 г тосноос онолоор ≈ 100 г биодизель, 10.4 г глицерин. EN 14214: эфирийн агууламж ≥ 96.5 %.</p>",
      safety: "Метанол хортой (амьсгалах, арьсаар шингэх — сохрох аюултай), маш шатамхай — татах шүүгээнд, ил галгүй ажиллана. KOH идэмхий — нүдний шил, бээлий. Халуун тос түлэх аюултай; ялгах юүлүүрийн даралтыг үе үе гаргана.",
      steps: ["Тосыг 60 °C хүртэл халааж, чийгийг зайлуулна (бэлэн)", "KOH-ийг метанолд уусгаж метоксид бэлтгэнэ", "Метоксидийг тос руу хийж, рефлюкстэйгээр хутгана («Эхлүүлэх»)", "10 мин тутам дээж авч FAME-ийн агууламжийг бүртгэнэ", "Ялгах юүлүүрт хийж, глицериныг доод давхаргаас салгана", "Гарцыг тооцоолж EN 14214-тэй харьцуулна"],
      params: [{ k: "ratio", n: "Метанол : тос (моль)", min: 3, max: 12, step: 1, v: 6, fmt: (v) => v + ":1" }, { k: "koh", n: "KOH (тосны массаар)", u: "%", min: 0.25, max: 2, step: 0.05, v: 1 }, { k: "T", n: "Температур", u: "°C", min: 30, max: 65, step: 1, v: 60 }, { k: "rpm", n: "Хутгалт", u: "эрг/мин", min: 100, max: 1000, step: 50, v: 600 }],
      actions: [{ k: "go", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "sep", n: "Ялгах", icon: "drop" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
      chart: { x: "t, мин", y: "FAME гарц, %", type: "line", xr: [0, 120], yr: [0, 100], lines: [{ y: 96.5, n: "EN 14214", c: "#16a34a" }] },
      cols: ["t, мин", "T, °C", "FAME, %", "Глицерин, г"],
      view: { pos: [0.2, 5.4, 11.2], target: [-0.4, 2.0, 0] },
      reset() { on = sepd = false; run = null; runs = []; t = 0; Xc = 0; Tl = Math.min(+X.p.T, 64.7) - 5; setl = 0; for (const m of [gL, eL]) if (m) m.visible = false; cbk.setLevel(0); X.plotClear(); X.result(null); X.step(0); X.act("go", { n: "Эхлүүлэх", on: false }); render(); },
      onParam(k) { if ((k === "ratio" || k === "koh") && on) X.note("Харьцаа, KOH нь жор — дараагийн гүйлтэд хэрэглэгдэнэ"); },
      onAction(k) {
        if (k === "go") { if (!run || sepd || t >= TEND) newRun(); on = !on; X.act("go", { n: on ? "Зогсоох" : "Үргэлжлүүлэх", on }); X.sync(); }
        else if (k === "sep") sep();
        else if (k === "rec") { X.row([+t.toFixed(0), +Tl.toFixed(1), +(Xc * 100).toFixed(1), +(Xc * 10.4).toFixed(2)]); X.step(3); }
      },
      tick(dt) {
        if (on) sim(dt); hp.set(run && (on || Tl > 30) ? 0.35 + 0.6 * (X.p.T - 30) / 35 : 0);
        if (on) bar.rotation.y += dt * X.p.rpm / 60 * 1.5;
        if (on && Tl >= 63.5) { dacc += dt; if (dacc > 0.45) { dacc = 0; X.drop([hx, top + 1.5, hz], top + 0.05, "#bfdbfe"); } }
        if (setl > 0 && gL) { setl = Math.max(0, setl - dt); const f = 1 - setl / 3, so = run && run.koh > 1.5 ? 0.55 : 1; gm.color.copy(X.col(mix("#d6b45a", "#7c2d12", f * so))); em.color.copy(X.col(mix("#d6b45a", "#fde68a", f * so))); gL.visible = eL.visible = true; if (setl === 0) cbk.setLevel(0.25); }
        acc += dt; if (acc > 0.1) { acc = 0; render(); }
      },
      read: () => [["t", t.toFixed(0), "мин"], ["T", Tl.toFixed(1), "°C"], ["FAME", (Xc * 100).toFixed(1), "%"], ["Глицерин", (Xc * 10.4).toFixed(1), "г"]],
      busy: () => on,
      snap: () => ({ on, t, Xc, Tl, sepd, r: run && { ratio: run.ratio, koh: run.koh } }),
      // тоонууд мужид (sim, result() → X.result); run.ratio/koh — тоо; гүйлтгүй үед on болохгүй (sim run.ratio-г уншина)
      load(s) { if (!s) return; t = sNum(s.t, 0, 1e4); Xc = sNum(s.Xc, 0, 1); Tl = sNum(s.Tl, -50, 100, Tl);
        if (isObj(s.r)) { const ratio = sNum(s.r.ratio, 3, 12, 6), koh = sNum(s.r.koh, 0, 5, 1); run = { n: `${ratio}:1, KOH ${koh} %`, ratio, koh, pts: [] }; runs = [run]; runsChart(X, runs); }
        on = !!s.on && !!run; lp = t; X.act("go", { n: on ? "Зогсоох" : "Үргэлжлүүлэх", on }); },
    };
  };

  /* ---------- leach: уусгалт, агших цөмийн загвар ---------- */
  M.leach = (X) => {
    const T3 = X.T, tx = -2.2, tz = 0.2;
    const SYS = {
      au: { n: "Алтны цианидын уусгалт (NaCN)", m: "Au", c: 0.5, d: 75, tr: 25, td: 40, Er: 20000, Ed: 12000, end: 72, ceff: (c) => c / (1 + c / 0.6), core: "#57534e", spk: "#facc15", sol: "#fef9c3" },
      cu: { n: "Зэсийн исэлдсэн хүдрийн хүхрийн хүчлийн уусгалт", m: "Cu", c: 20, d: 150, tr: 10, td: 4, Er: 55000, Ed: 15000, end: 24, ceff: (c) => Math.pow(c, 0.8), core: "#166534", spk: "#4ade80", sol: "#38bdf8" },
    };
    /* ---- 3D ---- */
    X.add(X.cyl(1.08, 1.12, 0.12, "#475569", { m: 0.4 }), tx, 0, tz);
    const tank = X.vessel("beaker", { r: 0.95, h: 2.1, color: "#8a6a45", op: 0.9, level: 0.78 }); X.add(tank.g, tx, 0.12, tz); X.tag(tank.g, "Уусгалтын сав — пульп (40 % хатуу)");
    X.add(X.cyl(0.06, 0.06, 4.2, "#c7ccd4", { m: 0.85, r: 0.25 }), tx - 1.35, 0, tz); X.add(X.rbox(0.8, 0.12, 0.8, 0.04, "#2b3340"), tx - 1.35, 0, tz); X.add(X.box(1.4, 0.1, 0.1, "#475569", { m: 0.4 }), tx - 0.68, 3.6, tz);
    X.tag(X.add(X.rbox(0.6, 0.8, 0.6, 0.08, "#1f2937"), tx, 3.25, tz), "Хутгагч мотор");
    const imp = new T3.Group(); X.add(imp, tx, 0, tz);
    const shf = X.cyl(0.03, 0.03, 2.6, "#cbd5e1", { m: 0.85, r: 0.25 }); shf.position.y = 0.7; imp.add(shf);
    for (let i = 0; i < 2; i++) { const b = X.box(0.7, 0.12, 0.04, "#94a3b8", { m: 0.8 }); b.position.y = 0.6; b.rotation.y = i * Math.PI / 2; imp.add(b); }
    const sw = new T3.Mesh(new T3.TorusGeometry(0.45, 0.025, 6, 40), X.mat("#b08a5e", { r: 0.6 })); sw.rotation.x = Math.PI / 2; imp.add(sw);
    const spg = tubeA(X, [[tx + 0.6, 2.6, tz - 0.4], [tx + 0.6, 1.4, tz - 0.4], [tx + 0.5, 0.35, tz - 0.4]], 0.03, "#64748b");
    const bub = X.bubbles({ x: tx + 0.5, z: tz - 0.4, r: 0.15, y0: 0.4, y1: () => 0.12 + tank.y, size: 0.035, n: 30, speed: 1.0 });
    const pm = X.device({ w: 1.6, h: 1.0, d: 1.0, label: "pH / ORP", screen: { w: 1.25, h: 0.46, y: 0.66 } }); X.add(pm.g, -0.2, 0, -1.6, 0.15); X.tag(pm.g, "pH/ORP метр");
    const prb = X.add(X.cyl(0.05, 0.05, 2.4, "#e2e8f0"), tx - 0.55, 0.5, tz - 0.3); prb.rotation.z = 0.15; X.wire([tx - 0.85, 2.85, tz - 0.3], [-0.6, 0.6, -1.1], "#1f2937", { sag: 0.6, r: 0.025 });
    const mon = X.monitor({ w: 3.8, h: 2.2 }); X.add(mon.g, 3.2, 0, -1.3, -0.3); X.tag(mon.g, "Дэлгэц — ширхэгийн огтлол ба ялгаралтын муруй");
    const fb = X.vessel("beaker", { r: 0.38, h: 0.85, color: "#fef9c3", op: 0.6, level: 0 }); X.add(fb.g, 0.6, 0, 1.3); X.tag(fb.g, "Шүүсэн уусмал (баян уусмал) — AAS шинжилгээнд");
    const fn = X.lathe([[0.03, 0], [0.03, 0.25], [0.36, 0.7], [0.38, 0.72]], X.glass(), { seg: 28 }); fn.renderOrder = 2; X.add(fn, 0.6, 0.75, 1.3);
    X.add(X.lathe([[0.02, 0.28], [0.32, 0.68], [0.33, 0.7]], X.mat("#f8fafc", { side: 2, r: 0.9 }), { seg: 20 }), 0.6, 0.76, 1.3);
    X.add(X.bottle({ label: "NaCN", color: "#f5f5f4", cap: "#b91c1c" }), 1.6, 0, -2.3); X.add(X.bottle({ label: "H₂SO₄", color: "#78716c" }), 2.5, 0, -2.4); X.add(X.bottle({ label: "CaO", color: "#e7e5e4", h: 0.9, r: 0.3 }), 0.8, 0, -2.4);
    X.tag(X.add(X.rbox(0.8, 0.5, 0.6, 0.15, "#a8a29e", { r: 0.9 }), -0.6, 0, 1.6), "Нунтагласан хүдэр (d80)");
    X.label("Уусгалтын сав", [tx, 4.0, tz]); X.label("Шүүлтүүр", [0.6, 1.8, 1.3]);
    const dots = Array.from({ length: 70 }, () => [Math.random() * 6.283, Math.sqrt(Math.random())]), spk = Array.from({ length: 22 }, () => [Math.random() * 6.283, Math.sqrt(Math.random()) * 0.95]);

    /* ---- загвар: t = τ_r·g_r(X) + τ_d·g_d(X) ---- */
    let on = false, fin = false, t = 0, Xc = 0, run = null, runs = [], acc = 0, lp = -1;
    const gr = (x) => 1 - Math.cbrt(1 - x), gd = (x) => 1 - 3 * Math.pow(1 - x, 2 / 3) + 2 * (1 - x);
    const taus = (r) => { const s = SYS[r.sys], f = s.ceff(s.c) / s.ceff(Math.max(0.05, r.c)); return [s.tr * (r.d / s.d) * f / arr(s.Er, r.T, 25), s.td * (r.d / s.d) ** 2 * f / arr(s.Ed, r.T, 25)]; };
    const pH = () => (run ? run.sys : X.p.sys) === "au" ? 10.8 : cl(-Math.log10((run ? run.c : X.p.c) * 0.0122), 0.2, 3);
    function newRun() {
      run = { sys: X.p.sys, d: +X.p.d, T: +X.p.T, c: +X.p.c, recs: [], pts: [[0, 0]] }; run.n = `${SYS[run.sys].m}: d80 ${run.d} мкм, ${run.T} °C, ${run.c} г/л`;
      runs.push(run); if (runs.length > 6) runs.shift(); runsChart(X, runs); t = 0; Xc = 0; lp = -1; fin = false; fb.setLevel(0); fb.setColor(SYS[run.sys].sol, 0.6);
      tank.setColor(run.sys === "au" ? "#8a6a45" : "#6b7f4a", 0.9); X.result(null); X.step(1); X.step(2); if (runs.length > 1) X.step(5);
    }
    function result() {
      const r = run, s = SYS[r.sys], P = r.recs.filter((p) => p[1] > 0.02 && p[1] < 0.995), [tr, td] = taus(r);
      if (P.length < 4) { X.result(`Удирдах шатыг тогтооход 2–99 %-ийн хооронд дор хаяж 4 дээж хэрэгтэй (одоо ${P.length}).`); return; }
      const fr = X.linfit(P.map(([a, x]) => [a, gr(x)])), fd = X.linfit(P.map(([a, x]) => [a, gd(x)]));
      const ctl = Math.abs(fr.r2 - fd.r2) < 0.003 ? "холимог (урвал + диффуз)" : fr.r2 > fd.r2 ? "ширхэгийн гадаргуу дээрх химийн урвал" : "бүтээгдэхүүний (сүвэрхэг) давхаргаар диффуз";
      let h = `g<sub>r</sub>(X) = 1−(1−X)<sup>1/3</sup>: R² = ${fr.r2.toFixed(4)}; g<sub>d</sub>(X) = 1−3(1−X)<sup>2/3</sup>+2(1−X): R² = ${fd.r2.toFixed(4)} → удирдах шат: <b>${ctl}</b>. ${t.toFixed(0)} ц-т ${s.m} ялгарал <b>${(Xc * 100).toFixed(1)} %</b> (загвар: τ<sub>r</sub> = ${tr.toFixed(1)} ц, τ<sub>d</sub> = ${td.toFixed(1)} ц).`;
      if (r.d > 200) h += " Ширхэг том тул диффузийн зам урт (τ<sub>d</sub> ∝ r₀²) — нарийн нунтаглавал ялгарал нэмэгдэнэ.";
      if (r.sys === "au" && r.c > 1.5) h += " NaCN-ийн илүүдэл үр ашиггүй — хурдыг уусан O₂ хязгаарлаж байна (агааржуулалт, O₂ үлээлт).";
      if (runs.length > 1) h += "<br>Гүйлтүүд: " + runs.map((q) => `${q.n} — ${(q.pts[q.pts.length - 1][1]).toFixed(0)} %`).join("; ") + ".";
      X.result(h); X.step(4); X.sync();
    }
    function sim(h) {
      const r = run, n = Math.ceil(h / 0.01), d = h / n, [tr, td] = taus(r);
      for (let i = 0; i < n; i++) { const u = 1 - Xc, der = tr / 3 * Math.pow(u, -2 / 3) + td * 2 * (Math.pow(u, -1 / 3) - 1); Xc = Math.min(0.9995, Xc + d / der); t += d; }
      if (t - lp >= 0.5) { lp = t; const p = [+t.toFixed(1), +(Xc * 100).toFixed(2)]; r.pts.push(p); X.plot(runs.indexOf(r), p[0], p[1]); }
      if (t >= SYS[r.sys].end) { on = false; fin = true; X.act("go", { n: "Шинэ гүйлт", on: false }); result(); }
    }
    function draw() {
      const c = mon.ctx, W = mon.W, H = mon.H, s = SYS[run ? run.sys : X.p.sys], x0 = W * 0.22, y0 = H * 0.55, R0 = Math.min(W * 0.17, H * 0.33), rc = R0 * Math.cbrt(1 - Xc);
      c.fillStyle = "#0b1222"; c.fillRect(0, 0, W, H);
      c.fillStyle = "#a8a29e"; c.beginPath(); c.arc(x0, y0, R0, 0, 7); c.fill();
      c.fillStyle = "rgba(41,37,36,.5)"; for (const [a, q] of dots) { const r = q * R0; if (r > rc + 4) { c.beginPath(); c.arc(x0 + Math.cos(a) * r, y0 + Math.sin(a) * r, 4, 0, 7); c.fill(); } }
      c.fillStyle = s.core; c.beginPath(); c.arc(x0, y0, rc, 0, 7); c.fill();
      c.fillStyle = s.spk; for (const [a, q] of spk) { const r = q * R0; if (r < rc - 5) { c.beginPath(); c.arc(x0 + Math.cos(a) * r, y0 + Math.sin(a) * r, 6, 0, 7); c.fill(); } }
      c.strokeStyle = "#e2e8f0"; c.lineWidth = 3; c.beginPath(); c.arc(x0, y0, R0, 0, 7); c.stroke(); c.setLineDash([9, 7]); c.strokeStyle = "#fbbf24"; c.beginPath(); c.arc(x0, y0, Math.max(1, rc), 0, 7); c.stroke(); c.setLineDash([]);
      c.textAlign = "center"; c.fillStyle = "#7dd3fc"; c.font = "800 28px Manrope, system-ui, sans-serif"; c.fillText("Ширхэгийн огтлол", x0, 40);
      c.fillStyle = "#e2e8f0"; c.font = "700 24px Manrope, system-ui, sans-serif"; c.fillText(`r_c / r₀ = ${(rc / R0).toFixed(3)}`, x0, 76);
      c.font = "600 20px Manrope, system-ui, sans-serif"; c.fillStyle = s.core === "#166534" ? "#4ade80" : "#d6d3d1"; c.fillText("■ хариу өгөөгүй цөм", x0, H - 46); c.fillStyle = "#a8a29e"; c.fillText("■ уусгагдсан сүвэрхэг давхарга", x0, H - 18);
      mgraph(c, W * 0.44, 0, W * 0.56, H, { x1: s.end, y1: 100, xl: "t, ц", yl: "X, %", ttl: `${s.m} ялгарал X = ${(Xc * 100).toFixed(1)} %`, ser: runs.map((q, i) => ({ pts: q.pts, c: RPAL[i % 6] })) });
      mon.refresh();
    }
    function render() {
      const s = SYS[run ? run.sys : X.p.sys];
      pm.scr.set([`pH ${pH().toFixed(1)}`, s.m === "Au" ? "ORP +180 мВ" : "ORP +420 мВ"]); spg.visible = s.m === "Au"; draw();
    }
    return {
      title: "Уусгалт (leaching): агших цөмийн загвар",
      goal: "Хүдрийн ширхэгийн хэмжээ, температур, урвалжийн концентрац металл ялгаралтын хурдад хэрхэн нөлөөлөхийг судалж, агших цөмийн загвараар удирдах шатыг (химийн урвал эсвэл диффуз) тодорхойлох.",
      kit: ["Хутгууртай уусгалтын сав 2 л", "Нунтагласан хүдэр (d80 38–500 мкм), шигшүүр", "NaCN эсвэл H₂SO₄, CaO (pH тохируулга)", "pH/ORP метр, агааржуулагч", "Шүүлтүүр, дээжний сорьц", "AAS (металлын тоон шинжилгээ)"],
      theory: "<p>Алт: <b>4Au + 8NaCN + O₂ + 2H₂O → 4Na[Au(CN)₂] + 4NaOH</b> (Элснерийн тэгшитгэл). Зэс: CuO + H₂SO₄ → CuSO₄ + H₂O; малахит Cu₂(OH)₂CO₃ + 2H₂SO₄ → 2CuSO₄ + CO₂ + 3H₂O.</p><p><b>Агших цөмийн загвар</b>: урвал ширхэгийн гаднаас дотогш явагдаж, хариу өгөөгүй цөм r<sub>c</sub> = r₀(1−X)<sup>1/3</sup> жижгэрнэ.<br>Химийн урвалын удирдлага: t/τ<sub>r</sub> = 1 − (1−X)<sup>1/3</sup>, τ<sub>r</sub> ∝ ρr₀/(k·C);<br>Бүтээгдэхүүний давхаргаар диффуз: t/τ<sub>d</sub> = 1 − 3(1−X)<sup>2/3</sup> + 2(1−X), τ<sub>d</sub> ∝ ρr₀²/(D<sub>e</sub>·C).</p><p>Аль функц t-тэй шугаман байна, тэр нь удирдах шат. Химийн урвал температурт мэдрэмтгий (Eₐ &gt; 40 кЖ/моль), диффуз сул (Eₐ &lt; 20 кЖ/моль).</p>",
      safety: "Энэ бол зөвхөн боловсролын симуляци. NaCN маш хортой: хүчилтэй хольвол үхлийн аюултай HCN хий ялгарна — pH-ийг CaO-оор ≥10.5 барьж, татах шүүгээнд, антидот бэлэн, мэргэжлийн хяналттай ажиллана. H₂SO₄ идэмхий — нүдний шил, бээлий; хүчлийг усанд хийнэ (эсрэгээр биш).",
      steps: ["Хүдрийг бутлан нунтаглаж d80-ийг шигшүүрээр тогтооно (бэлэн)", "Пульп бэлтгэж pH-ийг тохируулна (Au: CaO-оор 10.5–11)", "Урвалжийг нэмж хутгалтыг эхлүүлнэ", "Тогтмол хугацаанд дээж авч шүүн, уусмал дахь металлыг тодорхойлно", "g(X) – t шугамчлалаар удирдах шатыг тогтооно", "Ширхэгийн хэмжээ, температурыг өөрчилж давтана"],
      params: [{ k: "sys", n: "Систем", opts: Object.entries(SYS).map(([k, v]) => [k, v.n]), v: "au" }, { k: "d", n: "Ширхэгийн хэмжээ d80", u: "мкм", min: 38, max: 500, step: 1, v: 75 }, { k: "T", n: "Температур", u: "°C", min: 15, max: 80, step: 1, v: 25 }, { k: "c", n: "Урвалжийн концентрац (NaCN / H₂SO₄)", u: "г/л", min: 0.1, max: 50, step: 0.1, v: 0.5 }],
      actions: [{ k: "go", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "rec", n: "Дээж авах", icon: "rec" }],
      chart: { x: "t, ц", y: "Ялгарал X, %", type: "line", yr: [0, 100] },
      cols: ["t, ц", "X, %", "1−(1−X)^⅓", "1−3(1−X)^⅔+2(1−X)"],
      view: { pos: [0.6, 5.0, 11.0], target: [0.0, 1.6, 0] },
      reset() { on = fin = false; run = null; runs = []; t = 0; Xc = 0; fb.setLevel(0); X.plotClear(); X.result(null); X.step(0); X.act("go", { n: "Эхлүүлэх", on: false }); render(); },
      onParam(k) { if (k === "sys") { const s = SYS[X.p.sys]; X.setParam("c", s.c); X.setParam("d", s.d); } if (on) X.note("Шинэ нөхцөл дараагийн гүйлтэд хэрэглэгдэнэ"); },
      onAction(k) {
        if (k === "go") { if (!run || fin) newRun(); on = !on; X.act("go", { n: on ? "Зогсоох" : "Үргэлжлүүлэх", on }); X.sync(); }
        else if (k === "rec") {
          if (!run || t <= 0) { X.note("Эхлээд уусгалтыг эхлүүлнэ үү", true); return; }
          run.recs.push([+t.toFixed(2), Xc]); X.row([+t.toFixed(1), +(Xc * 100).toFixed(2), +gr(Xc).toFixed(4), +gd(Xc).toFixed(4)]);
          fb.setLevel(Math.min(0.8, 0.1 + run.recs.length * 0.08)); fb.setColor(SYS[run.sys].m === "Cu" ? mix("#e0f2fe", "#0284c7", Xc) : mix("#f8fafc", "#fde68a", Xc * 0.6), 0.65);
          X.drop([0.6, 1.4, 1.3], 0.2, SYS[run.sys].sol); X.step(3); result();
        }
      },
      tick(dt) {
        if (on) sim(dt); imp.rotation.y += dt * 6; sw.position.y = 0.12 + tank.y - 0.03;
        bub.set(on && (run ? run.sys : X.p.sys) === "au" ? 0.6 : 0);
        acc += dt; if (acc > 0.1) { acc = 0; render(); }
      },
      read: () => { const s = SYS[run ? run.sys : X.p.sys]; return [["t", t.toFixed(1), "ц"], ["X", (Xc * 100).toFixed(1), "%"], [`${s.m} уусмалд`, s.m === "Au" ? (2 * Xc).toFixed(2) : (10 * Xc).toFixed(2), s.m === "Au" ? "мг/л" : "г/л"], ["r_c/r₀", Math.cbrt(1 - Xc).toFixed(3)], ["pH", pH().toFixed(1)]]; },
      busy: () => on,
      snap: () => ({ on, fin, t, Xc, r: run && { sys: run.sys, d: run.d, T: run.T, c: run.c, recs: run.recs.slice(-12) } }),
      // sys — SYS-ийн өөрийн түлхүүр (буруу бол SYS[run.sys].m унана); тоонууд мужид; recs — [t, X] тоон хос
      load(s) { if (!s) return; fin = !!s.fin; t = sNum(s.t, 0, 1e4); Xc = sNum(s.Xc, 0, 0.9995); const q = s.r;
        if (isObj(q) && typeof q.sys === "string" && Object.prototype.hasOwnProperty.call(SYS, q.sys)) {
          run = { sys: q.sys, d: sNum(q.d, 38, 500, 75), T: sNum(q.T, 15, 80, 25), c: sNum(q.c, 0.05, 50, 0.5), recs: (Array.isArray(q.recs) ? q.recs.slice(-200) : []).filter((p) => Array.isArray(p) && p.length >= 2).map((p) => [sNum(p[0], 0, 1e4), sNum(p[1], 0, 1)]), pts: [[0, 0]] };
          run.n = `${SYS[run.sys].m}: d80 ${run.d} мкм, ${run.T} °C`; runs = [run]; runsChart(X, runs); }
        on = !!s.on && !!run; lp = t; X.act("go", { n: on ? "Зогсоох" : fin ? "Шинэ гүйлт" : "Үргэлжлүүлэх", on }); },
    };
  };

  L.sim("rate", (X, mode, sub) => (M[mode] || M.gas)(X, sub));
}

/* >>> spec/heat/rate */
})();
