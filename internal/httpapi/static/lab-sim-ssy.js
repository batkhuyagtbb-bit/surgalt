/* surgalt.mn — сансар судлалын хөдөлгүүр «ssy»: «Нарны аймгийн судалгаа» салбарын эхний 10 лаборатори (solarsys-1 … solarsys-10).
   Сансрын kit (lab-sim-spk.js → window.SGSpace) дээр: бодит зурагтай гаригууд, чөлөөт нислэг, «очих», JPL-ийн тойрог замын элемент.
     m01 — ерөнхий бүтэц (бүсүүд, зайн зүй тогтол)        m06 — Нарыг тойрох хөдөлгөөн (Кеплерийн 3-р хууль)
     m02 — бодит масштабын 3D загвар (зай, гэрлийн хугацаа) m07 — хэмжээний харьцуулалт (диаметр, эзэлхүүн, өнцгийн хэмжээ)
     m03 — гаригуудын харьцуулалт (шинж чанараар эрэмбэлэх) m08 — масс (дагуулын тойрог замаас гаригийг «жинлэх»)
     m04 — тойрог зам (эллипс, Кеплерийн 1, 2-р хууль)      m09 — нягт (аварга усан сан: хөвөх үү, живэх үү)
     m05 — өөрийн тэнхлэгээ эргэх (үе, хазайлт, чиглэл)     m10 — таталцал (гариг бүрийн гадарга дээр унагах, үсрэх, жинлэх)
   Гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-spk.js-ийн хэсэг бүрийн толгойд. Тоон өгөгдөл — SGSpace.B (NASA-гийн фактын хуудас). */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, PLANETS, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const AUkm = C.AU / 1e3, YEAR = 365.25;
const POPT = PLANETS.map((k) => [k, B[k].n]);
const PCOL = { mercury: "#9a9590", venus: "#d9b56c", earth: "#3b82f6", mars: "#d0623a", jupiter: "#c9955c", saturn: "#d8be7a", uranus: "#5fc4cc", neptune: "#4267d8", pluto: "#a89684", moon: "#8d8a86", sun: "#f5b324", ceres: "#8a8782", eris: "#b8b6b2", haumea: "#bdbdbd", makemake: "#c9a58c" };
const SPEED = (list) => list.map((v) => [v, v === 0 ? "Зогсоох" : v < 1 / 24 ? Math.round(v * 1440) + " мин/с" : v < 1 ? Math.round(v * 24) + " цаг/с" : v < 365 ? v + " хоног/с" : fmt.num(v / YEAR, 3) + " жил/с"]);
const yrs = (days) => days / YEAR;
const dev = () => { try { return localStorage.getItem("spkdemo"); } catch { return null; } };

const MODES = {};

/* ======================= m01 — Нарны аймгийн ерөнхий бүтэц ======================= */
MODES.m01 = { title: "Нарны аймгийн ерөнхий бүтэц", scene: { unit: 1e9, clock: { jd: SP.jdOf(2026, 1, 1), rate: 10, show: true }, sky: { mw: 0.55 } }, make(S, X) {
  const sys = S.system({ scale: "schematic", dwarfs: true, moons: { earth: ["moon"], jupiter: ["io", "europa", "ganymede", "callisto"], saturn: ["titan"] } });
  const ORD = ["mercury", "venus", "earth", "mars", "ceres", "jupiter", "saturn", "uranus", "neptune", "pluto", "haumea", "makemake", "eris"];
  const REG = (k) => (B[k].kind === "dwarf" ? (k === "ceres" ? "Одой гариг (астероидын бүс)" : "Одой гариг (Койперийн бүс)") : B[k].cls === "чулуун" ? "Чулуун гариг" : B[k].cls === "хийн аварга" ? "Хийн аварга" : "Мөсөн аварга");
  // бүсүүд: бүдүүвч ба бодит масштабт тус тусдаа (зайн зураглал шугаман биш)
  const mk = (rIn, rOut, n, color, thick, v) => S.belt({ n: S.lo ? Math.round(n / 3) : n, rIn, rOut, thick, color, v, size: (rOut - rIn) * 0.006 });
  const AUu = sys.AU, sc = (au) => 40 * Math.pow(au, 0.45);
  const belts = { s: [mk(sc(2.1), sc(3.3), 7000, "#b0a08a", 0.03, 60), mk(sc(30), sc(50), 9000, "#9fb3c8", 0.06, 300)], t: [mk(2.1 * AUu, 3.3 * AUu, 7000, "#b0a08a", 0.03, 11500), mk(30 * AUu, 50 * AUu, 9000, "#9fb3c8", 0.06, 11500)] };
  const tg = [S.target({ k: "abelt", n: "Астероидын бүс", pos: [0, 0, 0], r: 1, dir: [0.3, 0.5, 0.8] }), S.target({ k: "kbelt", n: "Койперийн бүс", pos: [0, 0, 0], r: 1, dir: [0.3, 0.5, 0.8] })];
  const marks = [S.mark(() => mp[0], "Астероидын бүс", { color: "#cdbb9d" }), S.mark(() => mp[1], "Койперийн бүс", { color: "#a9c2dc" })], mp = [new S.T.Vector3(), new S.T.Vector3()];
  let sel = sys.b.earth, done = new Set();
  const order = (k) => ORD.indexOf(k) + 1;
  function applyScale() {
    const tr = X.p.scale === "true"; sys.setScale({ mode: tr ? "true" : "schematic" });
    for (const b of belts.s) b.points.visible = !tr && !!X.p.belts; for (const b of belts.t) b.points.visible = tr && !!X.p.belts;
    const a1 = tr ? 2.7 * AUu : sc(2.7), a2 = tr ? 40 * AUu : sc(40); mp[0].set(a1 * 0.7, 0, a1 * 0.7); mp[1].set(-a2 * 0.75, 0, a2 * 0.66);
    tg[0].r = a1 * 0.55; tg[1].r = a2 * 0.6; marks.forEach((m) => m.show(!!X.p.belts));
    S.view(tr ? { pos: [0, 4200, 7600], target: [0, 0, 0] } : { pos: [0, 300, 430], target: [0, -20, 0] }, 0);
  }
  S.nav.onSelect = (b) => { if (b && B[b.k]) { sel = b; S.cardFor(b); X.step(1); } };
  S.anim(() => { const t = (S.clock.jd - C.J2000) / YEAR; for (const k of ["s", "t"]) for (const b of belts[k]) b.setTime(t * 0.0005); });
  return {
    goal: "Нарны аймаг ямар хэсгүүдээс тогтдогийг <b>дотуур нь нисэж</b> судална: чулуун гаригууд, астероидын бүс, аварга гаригууд, Койперийн бүс, одой гаригууд. Биет бүрийн Нарнаас алслах зайг бүртгэж, зайн зүй тогтлыг графикаас олно.",
    kit: ["Нарны аймгийн 3D загвар (JPL-ийн тойрог замын элемент)", "NASA-гийн гадаргын зураг", "Зай, үе хэмжигч", "Чөлөөт нислэгийн удирдлага"],
    theory: "Нарны аймаг: төвдөө <b>Нар</b> (нийт массын 99.86%), 4 <b>чулуун гариг</b> (Буд, Сугар, Дэлхий, Ангараг), <b>астероидын бүс</b> (2.1–3.3 а.н.), 2 <b>хийн аварга</b> (Бархасбадь, Санчир), 2 <b>мөсөн аварга</b> (Тэнгэрийн ван, Далайн ван), <b>Койперийн бүс</b> (30–50 а.н.) ба одой гаригууд.<br>1 а.н. (астрономийн нэгж) = 149.6 сая км — Дэлхий–Нарны дундаж зай. Гэрэл 1 а.н.-ийг 499 секундэд туулна: t = d / c.<br>Гаригуудын зай ойролцоогоор геометр прогрессоор өснө (хөрш гаригийн зайн харьцаа ≈ 1.4–2.0) — хагас логарифм графикт шулуун шугам үүснэ.",
    safety: "Бүдүүвч масштабт зай ба хэмжээг шахсан (зай ∝ d<sup>0.45</sup>) — бодит харьцааг «Бодит зай» горимоос харна. Бодит зайд гаригууд цэг мэт жижиг харагдана: энэ бол алдаа биш, бодит байдал.",
    steps: ["«Очих газар» товчоор эсвэл гариг дээр дарж ойртон, гадаргыг нь ажигла.", "Гариг сонгоход баруун дээд буланд мэдээлэл гарна — төрлийг нь тэмдэглэ.", "«Сонгосон биетийг бүртгэх» товчоор 8 гаригийг бүгдийг хүснэгтэд оруул.", "Одой гаригууд (Церера, Плутон, Эрис…)-ыг нэмж бүртгэ.", "Масштабыг «Бодит зай» болгож, W A S D товчоор нисэн гаригуудын хоорондох хоосон зайг мэдэр.", "Графикаас зайн зүй тогтлыг тайлбарла."],
    params: [
      { k: "scale", n: "Масштаб", opts: [["schematic", "Бүдүүвч (шахсан)"], ["true", "Бодит зай ба хэмжээ"]], v: "schematic" },
      { k: "speed", n: "Цагийн хурд", opts: SPEED([0, 1, 10, 50, 365]), v: 10 },
      { k: "belts", n: "Астероид, Койперийн бүс", bool: true, v: true },
      { k: "orbits", n: "Тойрог замын шугам", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Сонгосон биетийг бүртгэх", pri: true, icon: "plus" }, { k: "home", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "Нарнаас гадагших дугаар", y: "Зай, а.н.", type: "scatter", logy: true, series: [{ n: "Гариг", c: "#2563eb" }, { n: "Одой гариг", c: "#e11d48" }] },
    cols: ["Биет", "Төрөл", "Зай a, а.н.", "Тойрох үе, жил", "Гэрэл хүрэх хугацаа"],
    reset() { done = new Set(); sel = sys.b.earth; S.clock.rate = +X.p.speed; applyScale(); for (const k of Object.keys(sys.orbits)) sys.orbits[k].show(!!X.p.orbits); S.card(null); },
    onParam(k, v) { if (k === "scale" || k === "belts") applyScale(); else if (k === "speed") S.clock.rate = +v; else if (k === "orbits") for (const q of Object.keys(sys.orbits)) sys.orbits[q].show(!!v); },
    onAction(k) {
      if (k === "home") { S.goHome(); return; }
      const d = B[sel.k]; if (!d || d.kind === "moon" || d.kind === "star") { X.note("Гариг эсвэл одой гариг сонгоно уу (дээр нь дарж очно)."); return; }
      if (done.has(sel.k)) { X.note(d.n + " аль хэдийн бүртгэгдсэн."); return; }
      done.add(sel.k); X.row([d.n, REG(sel.k), +d.a.toFixed(3), +yrs(d.per).toFixed(d.per < 1000 ? 3 : 1), fmt.time(d.a * C.AU / C.c)]);
      X.plot(d.kind === "dwarf" ? 1 : 0, order(sel.k), d.a); X.step(2);
      if (PLANETS.every((p) => done.has(p))) { X.step(2); X.result("<b>8 гариг бүртгэгдлээ.</b> Дотоод 4 нь чулуун, жижиг, ойрхон (0.39–1.52 а.н.); гадаад 4 нь аварга, хол (5.2–30 а.н.). Хагас логарифм графикт цэгүүд бараг шулуун дээр оршино — хөрш гаригуудын зайн харьцаа ойролцоогоор тогтмол (≈ 1.7). Ангараг ба Бархасбадийн хоорондох «хоосон» байрыг астероидын бүс (Церера) эзэлдэг."); }
      if (DWARF_ALL.every((p) => done.has(p))) X.step(3);
    },
    read() { const d = B[sel.k] || {}, r = sys.el[sel.k] ? sys.real(sel.k) : d.a; return [["Сонгосон", d.n || "—"], ["Нарнаас одоо", r ? fmt.num(r, 4) : "—", "а.н."], ["Гэрлийн хугацаа", r ? fmt.time(r * C.AU / C.c) : "—"], ["Бүртгэсэн", done.size + " / 13"]]; },
    snap: () => ({ sel: sel.k, done: [...done] }),
    load(s) { if (Array.isArray(s.done)) done = new Set(s.done.filter((k) => B[k])); if (sys.b[s.sel]) sel = sys.b[s.sel]; },
  };
} };
const DWARF_ALL = ["ceres", "pluto", "haumea", "makemake", "eris"];

/* ======================= m02 — Нарны аймгийн 3D загвар (бодит масштаб) ======================= */
MODES.m02 = { title: "Нарны аймгийн 3D загвар", scene: { unit: 1e9, clock: { jd: SP.jdNow(), rate: 1, show: true }, sky: { mw: 0.6 } }, make(S, X) {
  const sys = S.system({ scale: "true", moons: true, sizeX: 1 });
  let sel = sys.b.mars, lastJd = 0, t0 = S.clock.jd;
  const E = sys.b.earth, v = new S.T.Vector3();
  const distE = () => (sel === E ? 0 : v.copy(sel.pos).sub(E.pos).length() / sys.AU);
  const startView = () => S.view({ focus: "earth", pos: [E.r * 2.6, E.r * 1.1, E.r * 3.2], target: [0, 0, 0] }, 0);
  S.clock.text = () => fmt.dateTime(S.clock.jd);
  S.nav.onSelect = (b) => { if (b && b.k !== sel.k && sys.b[b.k]) { sel = b; X.plotClear(); t0 = S.clock.jd; lastJd = 0; } S.cardFor(b); X.step(1); };
  return {
    goal: "<b>Бодит зай, бодит хэмжээ, бодит огноо</b>-той Нарны аймгийн загварт нисэж, гаригууд хоорондоо хэр хол, орон зай хэр хоосон болохыг хэмжинэ: Дэлхийгээс сонгосон гариг хүртэлх зай, гэрэл ба сансрын хөлөг хүрэх хугацаа.",
    kit: ["Бодит масштабын 3D загвар (1 нэгж = 1 сая км)", "JPL-ийн элементээр тооцсон байрлал (өнөөдрийн огноо)", "Зай хэмжигч, цаг", "Нислэгийн удирдлага"],
    theory: "Гаригийн байрлалыг Кеплерийн тэгшитгэл M = E − e·sin E-ээр огноо бүрд тооцно.<br>Дэлхий ба гаригийн хоорондох зай тогтмол биш: хоёулаа Нарыг тойрдог тул <b>ойртох (эсрэг зогсолт)</b> ба <b>холдох (нийлэх)</b> үе ээлжилнэ. Ангараг: 0.37–2.68 а.н.<br>Гэрлийн хугацаа t = d / c (c = 299 792 км/с). «Вояжер-1» ≈ 17 км/с хурдтай: t = d / v.<br>Харьцаа: Нарыг 1 м диаметртэй бөмбөг гэвэл Дэлхий 9 мм, 107 м-ийн цаана; Далайн ван 3.2 км-т оршино.",
    safety: "Бодит масштабт гаригууд нүдэнд цэг төдий. Төөрвөл «Очих газар» жагсаалтаас сонгох эсвэл H товчоор эхлэл рүү буцна. Нислэгийн хурд гэрлийн хурдаас олон дахин их байж болно — энэ нь зөвхөн үзүүлэнгийн камер.",
    steps: ["Дэлхийн дэргэдээс эхэлнэ: чирж эргүүлж, шөнийн талын хотын гэрэл, Сарыг ол.", "«Очих газар»-аас Ангарагийг сонгож нис — замдаа зай хэрхэн өсөхийг HUD-аас ажигла.", "«Хэмжиж бүртгэх» товчоор Дэлхийгээс хүртэлх зай, гэрлийн хугацааг бүртгэ.", "Цагийн хурдыг 10 хоног/с болгож графикт зай хэрхэн хэлбэлзэхийг (синод үе) ажигла.", "Бусад гаригт давт; «Биеийн хэмжээ ×1000» болгож тойрог замуудыг харьцуул."],
    params: [
      { k: "speed", n: "Цагийн хурд", opts: SPEED([0, 1 / 1440, 1 / 24, 1, 10, 100]), v: 1 / 1440 },
      { k: "sizeX", n: "Биеийн хэмжээ", opts: [[1, "Бодит (×1)"], [100, "×100"], [1000, "×1000"]], v: 1 },
      { k: "orbits", n: "Тойрог замын шугам", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Хэмжиж бүртгэх", pri: true, icon: "plus" }, { k: "next", n: "Дараагийн гариг руу", icon: "play" }, { k: "now", n: "Өнөөдрийн огноо", icon: "reset" }],
    chart: { x: "Хугацаа, жил", y: "Дэлхийгээс зай, а.н.", type: "line", series: [{ n: "Сонгосон гариг", c: "#2563eb" }] },
    cols: ["Гариг", "Огноо", "Зай, а.н.", "Зай, сая км", "Гэрлийн хугацаа", "17 км/с-ээр"],
    reset() { S.clock.jd = SP.jdNow(); S.clock.rate = +X.p.speed; sel = sys.b.mars; t0 = S.clock.jd; lastJd = 0; sys.setScale({ mode: "true", sizeX: +X.p.sizeX }); sys.update(S.clock.jd); startView(); S.card(null); },
    onParam(k, val) { if (k === "speed") S.clock.rate = +val; else if (k === "sizeX") { sys.setScale({ sizeX: +val }); S.unit = 1e9; } else if (k === "orbits") for (const q of Object.keys(sys.orbits)) sys.orbits[q].show(!!val); },
    onAction(k) {
      if (k === "now") { S.clock.jd = SP.jdNow(); t0 = S.clock.jd; lastJd = 0; X.plotClear(); return; }
      if (k === "next") { const i = PLANETS.indexOf(sel.k); S.goto(sys.b[PLANETS[(i + 1) % 8]]); return; }
      if (sel === E || !PLANETS.includes(sel.k)) { X.note("Дэлхийгээс өөр гариг сонгоно уу."); return; }
      const d = distE(); X.row([sel.n, fmt.date(S.clock.jd), +d.toFixed(3), +(d * AUkm / 1e6).toFixed(1), fmt.time(d * C.AU / C.c), fmt.time(d * C.AU / 17000)]); X.step(2);
      if (X.rows && X.rows.length >= 4) X.result("Зай тогтмол биш: гариг ба Дэлхий хоёулаа хөдөлдөг. Хамгийн ойр гаригийн нэг болох Ангараг хүртэл гэрэл 3–22 минут, «Вояжер» шиг хурдан хөлөг сараар явна. Далайн ван хүртэл гэрэл ~4 цаг, хөлөг ~8 жил явна — Нарны аймаг бол асар их хоосон орон зай.");
    },
    tick() { const jd = S.clock.jd, per = Math.abs(B[sel.k]?.per || 365); if (sel !== E && PLANETS.includes(sel.k) && Math.abs(jd - lastJd) >= Math.min(per, 365) / 120) { lastJd = jd; X.plot(0, yrs(jd - t0), distE()); if (yrs(jd - t0) > 1.5) X.step(3); } },
    read() { const d = sel === E ? 0 : distE(), rs = sys.el[sel.k] ? sys.real(sel.k) : 0; return [["Огноо", fmt.dateTime(S.clock.jd)], ["Сонгосон", sel.n], ["Дэлхийгээс", sel === E || !sys.el[sel.k] ? "—" : fmt.num(d, 4), "а.н."], ["Гэрлийн хугацаа", sel === E || !sys.el[sel.k] ? "—" : fmt.time(d * C.AU / C.c)], ["Нарнаас", rs ? fmt.num(rs, 4) : "—", "а.н."]]; },
    snap: () => ({ sel: sel.k }), load(s) { if (sys.b[s.sel]) sel = sys.b[s.sel]; },
  };
} };

/* ======================= m03 — Гаригуудын харьцуулалт ======================= */
const PROPS = [
  { k: "r", n: "Радиус", u: "км", f: (d) => d.r }, { k: "m", n: "Масс", u: "×10²⁴ кг", f: (d) => d.m / 1e24 }, { k: "rho", n: "Нягт", u: "г/см³", f: (d) => d.rho },
  { k: "g", n: "Гадаргын таталцал", u: "м/с²", f: (d) => d.g }, { k: "rot", n: "Өөрийгөө эргэх үе", u: "цаг", f: (d) => Math.abs(d.rot) }, { k: "per", n: "Нарыг тойрох үе", u: "хоног", f: (d) => d.per },
  { k: "a", n: "Нарнаас зай", u: "а.н.", f: (d) => d.a }, { k: "T", n: "Дундаж температур", u: "°C", f: (d) => d.T }, { k: "tilt", n: "Тэнхлэгийн хазайлт", u: "°", f: (d) => d.tilt }, { k: "moons", n: "Дагуулын тоо", u: "", f: (d) => d.moons },
];
MODES.m03 = { title: "Нарны аймгийн гаригуудын харьцуулалт", scene: { unit: 0, sun: { pos: [-900, 420, 900], r: 30 }, sky: { mw: 0.5 }, ambient: 0.03 }, make(S, X) {
  const bodies = {}, slot = {}; let order = PLANETS.slice(), t = 0;
  const rOf = (k) => (X.p.real ? B[k].r / 6371 * 0.9 : 1.1 * Math.pow(B[k].r / 6371, 0.42));
  for (const k of PLANETS) { bodies[k] = S.planet(k, { r: 1 }); bodies[k].spinA = 0; }
  const prop = () => PROPS.find((p) => p.k === X.p.prop) || PROPS[0];
  function layout(anim) {
    let x = 0; const gap = X.p.real ? 1.2 : 0.9, xs = {};
    for (const k of order) { const r = rOf(k), ext = bodies[k].ringOut ? r * bodies[k].ringOut * 0.92 : r; x += ext + gap / 2; xs[k] = x; x += ext + gap / 2; }
    for (const k of order) { const tx = xs[k] - x / 2, b = bodies[k]; b.setR(rOf(k)); if (anim) S.V.tween(b.pos, { x: tx, y: 0, z: 0 }, 1.1); else b.pos.set(tx, 0, 0); slot[k] = tx; }
    return x;
  }
  function frame(sec) { const w = layout(sec > 0); S.frame({ w: w * 1.04, h: 16 }, sec); }
  function bars() { const p = prop(); X.chartCfg({ y: p.n + (p.u ? ", " + p.u : "") }); X.bars(order.map((k) => [B[k].n.slice(0, 5), +p.f(B[k]).toPrecision(5), PCOL[k]])); }
  function card() {
    const a = B[X.p.a], b = B[X.p.b];
    S.card("<h5>" + esc(a.n) + " ба " + esc(b.n) + "</h5><table>" + PROPS.map((p) => "<tr><td>" + p.n + "</td><td>" + fmt.num(p.f(a), 4) + " : " + fmt.num(p.f(b), 4) + "</td></tr>").join("") + "</table><small>" + esc(a.cls) + " · " + esc(b.cls) + "</small>");
  }
  S.nav.onPick = (b) => { if (b && B[b.k] && PLANETS.includes(b.k)) { if (X.p.a !== b.k) { X.setParam("b", X.p.a); X.setParam("a", b.k); } card(); X.step(0); } };
  S.anim((dt) => { t += dt; for (const k of PLANETS) { const b = bodies[k]; b.spinA += dt * 0.25 * Math.sign(B[k].rot) * (0.5 + 2 / Math.sqrt(Math.abs(B[k].rot))); b.spin(b.spinA); } });
  return {
    goal: "Найман гаригийг зэрэгцүүлэн тавьж, <b>хэмжээ, масс, нягт, таталцал, эргэлт, температур</b> зэрэг шинж чанараар харьцуулна. Аль ч шинжээр нь эрэмбэлж, чулуун ба аварга гаригуудын ялгааг тоогоор гаргана.",
    kit: ["8 гаригийн бодит зурагтай загвар", "NASA-гийн гаригийн фактын хүснэгт", "Харьцуулах карт, баганан график"],
    theory: "<b>Чулуун гаригууд</b> (Буд, Сугар, Дэлхий, Ангараг): жижиг, нягт ихтэй (3.9–5.5 г/см³), хатуу гадаргатай, дагуул цөөн.<br><b>Хийн аварга</b> (Бархасбадь, Санчир) ба <b>мөсөн аварга</b> (Тэнгэрийн ван, Далайн ван): том, нягт багатай (0.7–1.6 г/см³), хурдан эргэдэг, олон дагуул, цагирагтай.<br>Харьцаа = A-ийн утга / B-ийн утга. Жишээ: Бархасбадийн радиус Дэлхийнхээс 10.97 дахин, эзэлхүүн 10.97³ ≈ 1321 дахин, харин масс ердөө 318 дахин — учир нь нягт нь бага.",
    safety: "«Бодит харьцаа» унтраалттай үед жижиг гаригууд харагдахын тулд хэмжээг шахсан (r<sup>0.42</sup>). Гаригуудын хоорондох зай бодит биш — зөвхөн зэрэгцүүлж харьцуулахад зориулав.",
    steps: ["Гариг дээр дарж A гаригаа сонго (өмнөх A нь B болно); эсвэл жагсаалтаас A, B-г сонго.", "«Шинж чанар»-ыг сольж баганан графикийг ажигла.", "«Энэ шинжээр эрэмбэлэх» товчоор гаригуудыг багаас их рүү жагсаа.", "«Харьцааг бүртгэх» товчоор дор хаяж 5 шинжийг хүснэгтэд оруул.", "«Бодит харьцаа»-г асааж, гаригуудын дэргэдүүр нисэн жинхэнэ хэмжээний ялгааг хар."],
    params: [
      { k: "prop", n: "Шинж чанар", opts: PROPS.map((p) => [p.k, p.n]), v: "r" },
      { k: "a", n: "A гариг", opts: POPT, v: "earth" }, { k: "b", n: "B гариг", opts: POPT, v: "jupiter" },
      { k: "real", n: "Бодит харьцаа (хэмжээ)", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Харьцааг бүртгэх", pri: true, icon: "plus" }, { k: "sort", n: "Энэ шинжээр эрэмбэлэх", icon: "play" }, { k: "sun", n: "Нарнаас алслах дарааллаар", icon: "reset" }],
    chart: { x: "Гариг", y: "Радиус, км", type: "line", series: [{ n: "", c: "#2563eb" }] },
    cols: ["Шинж чанар", "A", "B", "A / B"],
    reset() { order = PLANETS.slice(); frame(0); bars(); card(); },
    onParam(k) { if (k === "prop") { bars(); X.step(1); } else if (k === "real") { frame(0.8); } else card(); },
    onAction(k) {
      if (k === "sort") { const p = prop(); order = PLANETS.slice().sort((x, y) => p.f(B[x]) - p.f(B[y])); frame(1.2); bars(); X.step(2); return; }
      if (k === "sun") { order = PLANETS.slice(); frame(1.2); bars(); return; }
      const p = prop(), a = B[X.p.a], b = B[X.p.b], va = p.f(a), vb = p.f(b);
      X.row([p.n + (p.u ? ", " + p.u : ""), a.n + ": " + fmt.num(va, 4), b.n + ": " + fmt.num(vb, 4), vb ? +(va / vb).toPrecision(4) : "—"]);
      if (X.rows && X.rows.length >= 5) { X.step(3); X.result("Чулуун гаригууд жижиг боловч <b>нягт</b> (3.9–5.5 г/см³); аварга гаригууд том боловч сийрэг (0.69–1.64 г/см³). Санчирын нягт уснаас бага. Аварга гаригууд 10–17 цагт нэг эргэдэг бол Сугар 243 хоногт, тэгээд ч буцах чиглэлд эргэнэ."); }
    },
    read() { const p = prop(), a = B[X.p.a], b = B[X.p.b]; return [["A — " + a.n, fmt.num(p.f(a), 4), p.u], ["B — " + b.n, fmt.num(p.f(b), 4), p.u], ["A / B", p.f(b) ? fmt.num(p.f(a) / p.f(b), 4) : "—"]]; },
    snap: () => ({ order }), load(s) { if (Array.isArray(s.order) && s.order.length === 8 && s.order.every((k) => PLANETS.includes(k)) && s.order.join() !== order.join()) { order = s.order.slice(); layout(true); bars(); } },
  };
} };

/* ======================= m04 — Гаригуудын тойрог зам (эллипс, Кеплерийн 1, 2-р хууль) ======================= */
const PRESET = {
  custom: null,
  mercury: [0.3871, 0.2056, 7.0, 48.3, 29.1], venus: [0.7233, 0.0068, 3.39, 76.7, 54.9], earth: [1.0, 0.0167, 0, 0, 102.9], mars: [1.5237, 0.0934, 1.85, 49.6, 286.5],
  jupiter: [5.2029, 0.0484, 1.30, 100.5, 273.9], saturn: [9.5367, 0.0539, 2.49, 113.7, 339.4], pluto: [39.48, 0.2488, 17.14, 110.3, 113.8], halley: [17.83, 0.967, 162.3, 58.4, 111.3], eris: [67.86, 0.4407, 44.04, 35.95, 151.6],
};
MODES.m04 = { title: "Гаригуудын тойрог зам", scene: { unit: 1e9, clock: { jd: C.J2000, rate: 20, show: true }, sky: { mw: 0.5 } }, make(S, X) {
  const T = S.T, AUu = C.AU / 1e9, el = { a: 1.5, e: 0.5, i: 0, node: 0, w: 0 }; let M = 0, Ecur = 0, lastJd = S.clock.jd, sectors = null, refs = [], vis = 1;
  const sun = S.star({ k: "sun", n: "Нар", r: 6, temp: 5772, data: B.sun });
  const pl = S.body({ k: "probe", n: "Гариг", r: 3, proc: "terra", color: "#3f6fb5", atm: ["#5b9bff", 0.8, 0.03], seed: 4 });
  const pos = (E, out) => { const p = SP.orbitPoint(el, E); return out.set(p[0] * AUu, p[2] * AUu, -p[1] * AUu); };
  const orb = S.orbit({ at: (u) => pos(u * TAU, new T.Vector3()), anchor: () => Ecur / TAU, color: "#ffd166", opacity: 0.95, trail: 0.55, n: 400 });
  const axis = S.line([[0, 0, 0], [1, 0, 0]], { color: "#8fa8d0", opacity: 0.5 }), rv = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7dd3fc", opacity: 0.9 }), vv = S.arrow([0, 0, 0], [1, 0, 0], { color: "#f87171" });
  const pq = new T.Vector3(), pQ = new T.Vector3(), f2 = new T.Vector3(), tmp = new T.Vector3(), tmp2 = new T.Vector3();
  const mq = S.mark(() => pq, "Перигелий"), mQ = S.mark(() => pQ, "Афелий"), mf = S.mark(() => f2, "✕ 2-р фокус", { color: "#9fb3c8" });
  const per = () => Math.pow(el.a, 1.5) * YEAR;
  function rebuild() {
    el.a = +X.p.a; el.e = +X.p.e; el.i = +X.p.inc * D2R; vis = Math.max(1, el.a / 6);
    { const rr = 0.028 * el.a * (1 + el.e) * AUu; sun.setR(rr * 1.8); pl.setR(rr); } rv.visible = vv.obj.visible = !!X.p.vec;
    pos(0, pq); pos(Math.PI, pQ); f2.copy(pq).add(pQ); // 2-р фокус = төвөөс Нарны эсрэг талд: (q + Q) цэгүүдийн нийлбэр
    const ap = axis.geometry.attributes.position; ap.setXYZ(0, pq.x, pq.y, pq.z); ap.setXYZ(1, pQ.x, pQ.y, pQ.z); ap.needsUpdate = true; axis.geometry.computeBoundingSphere();
    mq.set("Перигелий " + fmt.num(el.a * (1 - el.e), 3) + " а.н."); mQ.set("Афелий " + fmt.num(el.a * (1 + el.e), 3) + " а.н.");
    // Кеплерийн 2-р хууль: тэнцүү хугацааны 12 сектор (талбай тэнцүү)
    if (sectors) { sectors.parent.remove(sectors); sectors.geometry.dispose(); sectors.material.dispose(); sectors = null; }
    if (X.p.area) {
      const N = 12, sub = 14, vs = [], cs = [], c1 = new T.Color("#38bdf8"), c2 = new T.Color("#f59e0b");
      for (let s = 0; s < N; s++) { const c = s % 2 ? c1 : c2; for (let j = 0; j < sub; j++) { const E0 = SP.keplerE(((s + j / sub) / N) * TAU, el.e), E1 = SP.keplerE(((s + (j + 1) / sub) / N) * TAU - 1e-9, el.e); let Eb = E1; if (Eb < E0) Eb += TAU;
        pos(E0, tmp); pos(Eb, tmp2); vs.push(0, 0, 0, tmp.x, tmp.y, tmp.z, tmp2.x, tmp2.y, tmp2.z); for (let q = 0; q < 3; q++) cs.push(c.r, c.g, c.b); } }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(vs), 3)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(cs), 3));
      sectors = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false })); sectors.renderOrder = 0; S.root.add(sectors);
    }
    orb.update(true);
    const pts = [], Tp = per(); for (let j = 0; j <= 120; j++) { const E = SP.keplerE((j / 120) * TAU - (j === 120 ? 1e-9 : 0), el.e); pts.push([+(j / 120 * yrs(Tp)).toPrecision(5), +(el.a * (1 - el.e * Math.cos(E))).toPrecision(5)]); }
    X.chartCfg({ lines: [{ y: el.a, n: "a", c: "#64748b" }] }); X.plotSet(0, pts);
  }
  function place() {
    Ecur = SP.keplerE(M, el.e); pos(Ecur, pl.pos); const r = el.a * (1 - el.e * Math.cos(Ecur));
    { const rp = rv.geometry.attributes.position; rp.setXYZ(1, pl.pos.x, pl.pos.y, pl.pos.z); rp.needsUpdate = true; rv.geometry.computeBoundingSphere(); } pos(Ecur + 1e-4, tmp).sub(pl.pos).normalize(); const vk = 29.7847 * Math.sqrt(Math.max(0, 2 / r - 1 / el.a)); vv.set(pl.pos, tmp2.copy(pl.pos).addScaledVector(tmp, vk * 0.012 * el.a * AUu / Math.max(0.3, Math.sqrt(el.a))));
    pl.spin(M * 30); return { r, vk };
  }
  function refOrbits() { for (const r of refs) r.remove(); refs = []; if (!X.p.refs) return; for (const k of PLANETS) { const e0 = SP.elementsAt(k, C.J2000); refs.push(S.ellipse(e0, { scale: AUu, color: "#5d7396", opacity: 0.32, n: 200 })); } }
  function home() { const d = el.a * (1 + el.e) * AUu; S.view({ pos: [-el.a * el.e * AUu * 0.5, d * 1.35, d * 1.5], target: [-el.a * el.e * AUu, 0, 0] }, 0.8); }
  return {
    goal: "Гаригийн тойрог замын <b>хэлбэрийг</b> өөрөө тохируулж судална: их хагас тэнхлэг a, хазгай төв e, хазайлт i. Нар эллипсийн нэг фокуст оршихыг, гариг перигелийд хурдан, афелийд удаан явахыг (тэнцүү хугацаанд тэнцүү талбай) хэмжинэ.",
    kit: ["Нар ба туршилтын гариг", "Тохируулах эллипс тойрог зам", "Радиус-вектор (цэнхэр), хурдны вектор (улаан)", "Тэнцүү хугацааны 12 сектор", "Бодит гаригуудын тойрог зам (лавлагаа)"],
    theory: "<b>Кеплерийн 1-р хууль:</b> гариг эллипсээр хөдөлж, Нар нэг фокуст нь оршино. Перигелий q = a(1 − e), афелий Q = a(1 + e).<br><b>2-р хууль:</b> радиус-вектор тэнцүү хугацаанд тэнцүү талбай зурна → ойрхон үедээ хурдан.<br>Хурд (vis-viva): v = 29.78·√(2/r − 1/a) км/с (r, a — а.н.).<br><b>3-р хууль:</b> T² = a³ (T — жил, a — а.н.).<br>e = 0 бол тойрог; e → 1 бол сунасан (сүүлт од). Галлейн сүүлт од: a = 17.8 а.н., e = 0.967.",
    safety: "Нар ба гаригийн хэмжээг харагдахуйц томруулсан; зай, хэлбэр, хурд бодит. Гаригууд хоорондоо таталцахыг тооцоогүй (хоёр биеийн бодлого).",
    steps: ["e-г 0-ээс 0.9 хүртэл өөрчилж тойрог замын хэлбэр, 2-р фокусын байрлалыг ажигла.", "Гариг перигелий ба афелийг дайрах үеийн хурдыг заалтаас уншиж харьцуул.", "«Тэнцүү талбайн сектор»-ыг асааж, нарийн урт ба өргөн богино секторуудын талбай тэнцүүг тайлбарла.", "«Бэлэн тойрог зам»-аас Буд, Дэлхий, Плутон, Галлейг сонгож бүртгэ.", "a-г өөрчилж T² = a³ биелэхийг хүснэгтээс шалга."],
    params: [
      { k: "preset", n: "Бэлэн тойрог зам", opts: [["custom", "Өөрөө тохируулах"], ["mercury", "Буд"], ["venus", "Сугар"], ["earth", "Дэлхий"], ["mars", "Ангараг"], ["jupiter", "Бархасбадь"], ["saturn", "Санчир"], ["pluto", "Плутон"], ["halley", "Галлейн сүүлт од"], ["eris", "Эрис"]], v: "custom" },
      { k: "a", n: "Их хагас тэнхлэг a", u: "а.н.", min: 0.3, max: 70, step: 0.1, v: 1.5 },
      { k: "e", n: "Хазгай төв e", min: 0, max: 0.97, step: 0.01, v: 0.5 },
      { k: "inc", n: "Хазайлт i", u: "°", min: 0, max: 60, step: 1, v: 0 },
      { k: "speed", n: "Цагийн хурд", opts: SPEED([0, 5, 20, 100, 365, 3652.5, 18262.5]), v: 20 },
      { k: "area", n: "Тэнцүү талбайн сектор", bool: true, v: true }, { k: "vec", n: "Радиус ба хурдны вектор", bool: true, v: true }, { k: "refs", n: "Бодит гаригуудын тойрог зам", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Тойрог замыг бүртгэх", pri: true, icon: "plus" }, { k: "peri", n: "Перигелийд тавих", icon: "play" }, { k: "aph", n: "Афелийд тавих", icon: "play" }],
    chart: { x: "Хугацаа, жил", y: "Нарнаас зай r, а.н.", type: "line", series: [{ n: "r(t)", c: "#2563eb" }] },
    cols: ["a, а.н.", "e", "q, а.н.", "Q, а.н.", "T, жил", "v их, км/с", "v бага, км/с"],
    reset() { M = 0; lastJd = S.clock.jd; S.clock.rate = +X.p.speed; rebuild(); refOrbits(); place(); home(); },
    onParam(k, v) {
      if (k === "speed") { S.clock.rate = +v; return; } if (k === "refs") { refOrbits(); return; }
      if (k === "preset") { const p = PRESET[v]; if (p) { X.setParam("a", Math.round(p[0] * 10) / 10 || 0.3); X.setParam("e", Math.min(0.97, Math.round(p[1] * 100) / 100)); X.setParam("inc", Math.min(60, Math.round(p[2] > 90 ? 180 - p[2] : p[2]))); const d = Math.pow(p[0], 1.5) * YEAR / 12; const sp = [5, 20, 100, 365, 3652.5, 18262.5].reduce((a2, b2) => (Math.abs(b2 - d) < Math.abs(a2 - d) ? b2 : a2)); X.setParam("speed", sp); S.clock.rate = sp; rebuild(); el.a = p[0]; el.e = Math.min(0.97, p[1]); rebuild2(); home(); X.step(3); } return; }
      if (k === "a" || k === "e" || k === "inc") { if (X.p.preset !== "custom") X.setParam("preset", "custom"); }
      rebuild(); place(); if (k === "a") home(); if (k === "e") X.step(0); if (k === "area") X.step(2);
    },
    onAction(k) {
      if (k === "peri") { M = 0; place(); X.step(1); return; } if (k === "aph") { M = Math.PI; place(); X.step(1); return; }
      const q = el.a * (1 - el.e), Q = el.a * (1 + el.e); X.row([+el.a.toFixed(3), +el.e.toFixed(3), +q.toFixed(3), +Q.toFixed(3), +yrs(per()).toFixed(3), +(29.7847 * Math.sqrt(2 / q - 1 / el.a)).toFixed(2), +(29.7847 * Math.sqrt(2 / Q - 1 / el.a)).toFixed(2)]);
      if (X.rows && X.rows.length >= 3) { X.step(4); X.result("Бүртгэсэн мөр бүрд T² ≈ a³ биелнэ (Кеплерийн 3-р хууль). e их байх тусам перигелий ба афелийн хурдны зөрүү их: v<sub>их</sub> / v<sub>бага</sub> = (1 + e) / (1 − e) = Q / q."); }
    },
    tick() { const jd = S.clock.jd; M += ((jd - lastJd) / per()) * TAU; lastJd = jd; place(); },
    read() { const r = el.a * (1 - el.e * Math.cos(Ecur)), vk = 29.7847 * Math.sqrt(Math.max(0, 2 / r - 1 / el.a)), nu = 2 * Math.atan2(Math.sqrt(1 + el.e) * Math.sin(Ecur / 2), Math.sqrt(1 - el.e) * Math.cos(Ecur / 2));
      return [["Зай r", fmt.num(r, 4), "а.н."], ["Хурд v", fmt.num(vk, 4), "км/с"], ["Жинхэнэ аномали", (((nu * R2D) % 360) + 360) % 360 | 0, "°"], ["Тойрох үе T", fmt.num(yrs(per()), 4), "жил"], ["q … Q", fmt.num(el.a * (1 - el.e), 3) + " … " + fmt.num(el.a * (1 + el.e), 3), "а.н."]]; },
    snap: () => ({ M }), load(s) { if (Number.isFinite(s.M)) M = s.M; },
  };
  function rebuild2() { // бэлэн тойрог замын яг утгаар (гулсуурын алхмаас нарийн)
    vis = Math.max(1, el.a / 6); pos(0, pq); pos(Math.PI, pQ); f2.copy(pq).add(pQ); const ap = axis.geometry.attributes.position; ap.setXYZ(0, pq.x, pq.y, pq.z); ap.setXYZ(1, pQ.x, pQ.y, pQ.z); ap.needsUpdate = true;
    mq.set("Перигелий " + fmt.num(el.a * (1 - el.e), 3) + " а.н."); mQ.set("Афелий " + fmt.num(el.a * (1 + el.e), 3) + " а.н."); orb.update(true); place();
  }
} };

/* ======================= m05 — Гаригуудын эргэлтийн хөдөлгөөн (өөрийн тэнхлэгээ) ======================= */
const ROT_KEYS = [...PLANETS, "moon", "sun"];
const RATES = [1 / 1440, 1 / 144, 1 / 24, 0.25, 1, 5, 20];
MODES.m05 = { title: "Гаригуудын эргэлтийн хөдөлгөөн", scene: { unit: 1e6, clock: { jd: C.J2000, rate: 1 / 24, show: true }, sky: { mw: 0.55 }, ambient: 0.02 }, make(S, X) {
  const T = S.T; let b = null, key = "", helpers = [], pin = null, tHours = 0, lastJd = S.clock.jd, meas = null, lastPlot = -1, measured = new Set();
  const d = () => B[key];
  S.clock.text = () => "Өнгөрсөн хугацаа: " + fmt.time(tHours * 3600);
  function build() {
    if (b) { b.remove(); b = null; } for (const h of helpers) { h.parent?.remove(h); h.geometry?.dispose(); h.material?.dispose(); } helpers = [];
    key = X.p.planet; const dd = d(), r = dd.r / 1000, dist = (dd.a && dd.kind !== "moon" ? dd.a : 1) * C.AU / 1e6;
    if (key === "sun") { b = S.star({ k: "sun", n: "Нар", r, temp: 5772, spots: 1, gain: 1.0, corona: { size: 4, k: 0.35 }, pole: SP.eq2three(286.13 * D2R, 63.87 * D2R), data: dd }); }
    else { S.setSun({ pos: [-dist, 0, dist * 0.25], r: 695.7, on: true }); b = S.planet(key, { r }); }
    // тэнхлэг, экватор, эклиптикийн перпендикуляр
    const ax = S.line([[0, -1.7 * r, 0], [0, 1.7 * r, 0]], { color: "#ffd166", opacity: 0.9, parent: b.tiltG }), eq = S.circle(r * 1.012, { color: "#7dd3fc", opacity: 0.55, parent: b.tiltG, n: 160 });
    const nrm = S.line([[0, -1.5 * r, 0], [0, 1.5 * r, 0]], { color: "#94a3b8", opacity: 0.45, parent: b.g });
    pin = new T.Mesh(new T.SphereGeometry(0.028, 12, 8), new T.MeshBasicMaterial({ color: 0xff3355 })); pin.position.set(1.0, 0, 0); b.mesh.add(pin);
    const mer = S.line(Array.from({ length: 41 }, (_, i) => { const la = (-0.5 + i / 40) * Math.PI; return [Math.cos(la) * 1.004, Math.sin(la) * 1.004, 0]; }), { color: "#ff3355", opacity: 0.75, parent: b.mesh });
    helpers = [ax, eq, nrm, mer]; for (const h of [ax, eq, nrm]) h.visible = !!X.p.axis;
    tHours = 0; meas = null; lastPlot = -1; X.plotClear(); b.spin(0);
    S.view({ focus: b.k, pos: [-r * 1.5, r * 1.0, r * 3.4], target: [0, 0, 0] }, 0); S.cardFor(b);
  }
  const ang = () => (tHours / d().rot) * TAU; // рад (сөрөг — буцах)
  function autoRate() { const want = Math.abs(d().rot) / 24 / 14, rt = RATES.reduce((a2, c) => (Math.abs(Math.log(c / want)) < Math.abs(Math.log(a2 / want)) ? c : a2)); X.setParam("rate", rt); S.clock.rate = rt; }
  return {
    goal: "Гариг бүр <b>өөрийн тэнхлэгээ тойрон эргэх</b> хөдөлгөөнийг ойроос ажиглаж, эргэх үе (од зүйн хоног), тэнхлэгийн хазайлт, эргэлтийн чиглэл, экваторын шугаман хурдыг хэмжинэ.",
    kit: ["Бодит зурагтай гариг (1 нэгж = 1000 км)", "Эргэлтийн тэнхлэг (шар), экватор (цэнхэр), тойрог замын перпендикуляр (саарал)", "Улаан голдлын тэмдэг", "Секунд хэмжигч"],
    theory: "Эргэх үе T — гариг оддын хувьд нэг бүтэн эргэх хугацаа (од зүйн хоног). Өнцөг хурд ω = 2π / T.<br>Экваторын шугаман хурд v = 2πR / T.<br>Тэнхлэгийн хазайлт — эргэлтийн тэнхлэг ба тойрог замын хавтгайн перпендикулярын хоорондох өнцөг; улирлыг үүсгэнэ.<br>Сугар (177°) ба Тэнгэрийн ван (98°) «буцах» чиглэлд эргэнэ. Бархасбадь 9.9 цагт нэг эргэдэг — экваторын хурд нь 45 000 км/ц.",
    safety: "Цагийг хурдасгасан: баруун доод «Цагийн хурд»-аас 1 секундэд хэдэн цаг өнгөрөхийг сонгоно. Хийн аваргуудын эргэх үе нь соронзон орных (үүлний давхарга өргөрөгөөр өөр хурдтай).",
    steps: ["Гаригаа сонгож, улаан голдлын шугам хэрхэн эргэхийг ажигла.", "«Нэг эргэлтийг хэмжих» товчийг дарж бүтэн эргэлтийн хугацааг хэмжүүл.", "Шар тэнхлэг ба саарал перпендикулярын хоорондох өнцгийг (хазайлт) карт дээрх утгатай тулга.", "Дор хаяж 5 гаригт давтаж хүснэгт бөглө; Сугар, Тэнгэрийн ванг заавал оруул.", "Аль гариг хамгийн хурдан, аль нь хамгийн удаан эргэдгийг дүгнэ."],
    params: [
      { k: "planet", n: "Биет", opts: ROT_KEYS.map((k) => [k, B[k].n]), v: "earth" },
      { k: "rate", n: "Цагийн хурд", opts: SPEED(RATES), v: 1 / 24 },
      { k: "axis", n: "Тэнхлэг ба экватор", bool: true, v: true },
    ],
    actions: [{ k: "meas", n: "Нэг эргэлтийг хэмжих", pri: true, icon: "play" }, { k: "zero", n: "Цагийг тэглэх", icon: "reset" }],
    chart: { x: "Хугацаа, цаг", y: "Эргэлтийн тоо", type: "line", series: [{ n: "Эргэлт", c: "#2563eb" }] },
    cols: ["Биет", "Эргэх үе, цаг", "Чиглэл", "Хазайлт, °", "Экваторын хурд, км/ц"],
    reset() { measured = new Set(); build(); autoRate(); lastJd = S.clock.jd; },
    onParam(k, v) { if (k === "planet") { build(); autoRate(); lastJd = S.clock.jd; X.step(0); } else if (k === "rate") S.clock.rate = +v; else if (k === "axis") for (const h of helpers.slice(0, 3)) h.visible = !!v; },
    onAction(k) { if (k === "zero") { tHours = 0; meas = null; lastPlot = -1; X.plotClear(); return; } meas = { t0: tHours }; X.note("Хэмжиж байна… улаан шугам эхний байрлалдаа эргэж ирэхийг хүлээнэ."); },
    tick() {
      const jd = S.clock.jd; tHours += (jd - lastJd) * 24; lastJd = jd; if (!b) return; b.spin(ang());
      const turns = Math.abs(tHours / d().rot); if (Math.floor(tHours / Math.abs(d().rot) * 40) !== lastPlot) { lastPlot = Math.floor(tHours / Math.abs(d().rot) * 40); X.plot(0, +tHours.toPrecision(5), +turns.toPrecision(5)); }
      if (meas && Math.abs((tHours - meas.t0) / d().rot) >= 1) {
        const Tm = Math.abs(d().rot), dd = d(); meas = null;
        if (!measured.has(key)) { measured.add(key); X.row([dd.n, +Tm.toFixed(Tm < 100 ? 2 : 1), dd.rot < 0 ? "буцах" : "шууд", +dd.tilt.toFixed(2), Math.round(TAU * dd.r / Tm)]); }
        X.step(1); X.note(dd.n + ": нэг эргэлт = " + fmt.time(Tm * 3600));
        if (measured.size >= 5) { X.step(3); X.result("Аварга гаригууд хамгийн хурдан эргэнэ (Бархасбадь 9.9 ц, Санчир 10.7 ц) — тиймээс туйлаараа хавтгайрсан. Сугар 243 хоногт нэг удаа, буцах чиглэлд эргэнэ. Экваторын хурд v = 2πR / T: Бархасбадь ≈ 45 000 км/ц, Дэлхий ≈ 1 670 км/ц."); }
      }
    },
    read() { const dd = d(); return [["Биет", dd.n], ["Эргэсэн өнцөг", Math.round(Math.abs(ang()) * R2D % 360), "°"], ["Эргэлтийн тоо", fmt.num(Math.abs(tHours / dd.rot), 3)], ["Экваторын хурд", fmt.num(TAU * dd.r / Math.abs(dd.rot), 4), "км/ц"], ["Чиглэл", dd.rot < 0 ? "буцах" : "шууд"]]; },
    snap: () => ({ t: tHours }), load(s) { if (Number.isFinite(s.t)) tHours = s.t; },
  };
} };

/* ======================= m06 — Гаригуудын Нарыг тойрох хөдөлгөөн (Кеплерийн 3-р хууль) ======================= */
const REV_RATES = [0, 5, 20, 100, 500, 2000, 10000];
MODES.m06 = { title: "Гаригуудын нарыг тойрох хөдөлгөөн", scene: { unit: 1e9, clock: { jd: SP.jdOf(2026, 1, 1), rate: 20, show: true }, sky: { mw: 0.5 } }, make(S, X) {
  const T = S.T, sys = S.system({ scale: "schematic" }); let meas = null, done = new Set(), nfan = 0;
  const FAN = 400, fpos = new Float32Array((FAN + 2) * 3), fg = new T.BufferGeometry(); fg.setAttribute("position", new T.BufferAttribute(fpos, 3));
  const idx = []; for (let i = 1; i <= FAN; i++) idx.push(0, i, i + 1); fg.setIndex(idx); fg.setDrawRange(0, 0);
  const fan = new T.Mesh(fg, new T.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false })); fan.frustumCulled = false; S.root.add(fan);
  const startL = S.line([[0, 0, 0], [1, 0, 0]], { color: "#ffd166", opacity: 0.9 }); startL.visible = false;
  const lon = (b) => Math.atan2(-b.pos.z, b.pos.x), cur = () => sys.b[X.p.planet];
  const addFan = (p) => { if (nfan > FAN) return; fpos[(nfan + 1) * 3] = p.x; fpos[(nfan + 1) * 3 + 1] = p.y; fpos[(nfan + 1) * 3 + 2] = p.z; nfan++; fg.attributes.position.needsUpdate = true; fg.setDrawRange(0, Math.max(0, nfan - 1) * 3); };
  function autoRate() { const want = B[X.p.planet].per / 14, rt = REV_RATES.slice(1).reduce((a, c) => (Math.abs(Math.log(c / want)) < Math.abs(Math.log(a / want)) ? c : a)); X.setParam("speed", rt); S.clock.rate = rt; }
  function clearMeas() { meas = null; nfan = 0; fg.setDrawRange(0, 0); startL.visible = false; }
  S.nav.onPick = (b) => { if (b && PLANETS.includes(b.k) && !meas) { X.setParam("planet", b.k); autoRate(); S.cardFor(b); } };
  return {
    goal: "Гаригууд Нарыг тойрон эргэх хөдөлгөөнийг хурдасгасан цагаар ажиглаж, гариг бүрийн <b>тойрох үе T</b>-г хэмжинэ. Хэмжилтээсээ T ба зай a-ийн хамаарлыг олж <b>Кеплерийн 3-р хууль</b> T² = a³-ийг баталгаажуулна.",
    kit: ["Нарны аймгийн загвар (JPL-ийн элемент)", "Өнцөг хэмжигч: радиус-векторын зурсан сектор", "Хоног тоологч", "lg–lg график"],
    theory: "<b>Кеплерийн 3-р хууль:</b> T² / a³ = тогтмол. T-г жилээр, a-г а.н.-ээр авбал T² = a³, өөрөөр хэлбэл T = a<sup>1.5</sup>.<br>Логарифмчилбал lg T = 1.5 · lg a — lg–lg графикт налалт 1.5-тай шулуун.<br>Тойрог замын дундаж хурд v = 2πa / T = 29.78 / √a км/с: хол гариг удаан явна.<br>Ньютоны тайлбар: T² = 4π²a³ / (G·M<sub>Нар</sub>) — тогтмол нь Нарны массаар тодорхойлогдоно.",
    safety: "Цагийг асар хурдасгасан (1 секунд = 5 – 10 000 хоног). Бүдүүвч масштабт зай шахагдсан боловч тойрох үе ба өнцөг хурд бодит.",
    steps: ["Гаригаа жагсаалтаас эсвэл дээр нь дарж сонго.", "«Тойролтыг хэмжих» товчийг дар: шар шугам эхлэлийг тэмдэглэж, цэнхэр сектор 360° болтол дүүрнэ.", "Хэмжсэн T хүснэгтэд автоматаар орно. 8 гаригийг бүгдийг хэмж.", "Графикийн шулууны налалтыг (≈ 1.5) тайлбарла.", "T² / a³ баганын утгууд бүгд ≈ 1 болохыг шалга."],
    params: [
      { k: "planet", n: "Хэмжих гариг", opts: POPT, v: "earth" },
      { k: "speed", n: "Цагийн хурд", opts: SPEED(REV_RATES), v: 20 },
      { k: "scale", n: "Масштаб", opts: [["schematic", "Бүдүүвч (шахсан)"], ["true", "Бодит зай"]], v: "schematic" },
    ],
    actions: [{ k: "meas", n: "Тойролтыг хэмжих", pri: true, icon: "timer" }, { k: "stop", n: "Хэмжилтийг болих", icon: "stop" }],
    chart: { x: "lg a (а.н.)", y: "lg T (жил)", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#2563eb" }] },
    cols: ["Гариг", "a, а.н.", "T, хоног", "T, жил", "v дундаж, км/с", "T² / a³"],
    reset() { done = new Set(); clearMeas(); sys.setScale({ mode: X.p.scale === "true" ? "true" : "schematic" }); S.clock.rate = +X.p.speed; S.view(X.p.scale === "true" ? { pos: [0, 4200, 7600], target: [0, 0, 0] } : { pos: [0, 300, 430], target: [0, -20, 0] }, 0); },
    onParam(k, v) { if (k === "speed") S.clock.rate = +v; else if (k === "planet") { clearMeas(); autoRate(); S.cardFor(cur()); } else if (k === "scale") { clearMeas(); sys.setScale({ mode: v === "true" ? "true" : "schematic" }); S.view(v === "true" ? { pos: [0, 4200, 7600], target: [0, 0, 0] } : { pos: [0, 300, 430], target: [0, -20, 0] }, 0.8); } },
    onAction(k) {
      if (k === "stop") { clearMeas(); return; }
      const b = cur(); clearMeas(); if (!S.clock.rate) autoRate();
      meas = { k: b.k, jd0: S.clock.jd, last: lon(b), swept: 0, lastFan: 0 }; nfan = 0; addFan(b.pos);
      const sp = startL.geometry.attributes.position; sp.setXYZ(1, b.pos.x * 1.08, b.pos.y * 1.08, b.pos.z * 1.08); sp.needsUpdate = true; startL.geometry.computeBoundingSphere(); startL.visible = true; X.step(1);
    },
    tick() {
      if (!meas) return; const b = sys.b[meas.k], l = lon(b); let d = l - meas.last; d = Math.atan2(Math.sin(d), Math.cos(d)); const pj = meas.pj ?? S.clock.jd; meas.pj = S.clock.jd; meas.swept += d; meas.last = l;
      if (meas.swept - meas.lastFan > TAU / (FAN - 4)) { meas.lastFan = meas.swept; addFan(b.pos); }
      if (meas.swept >= TAU) {
        const over = d > 0 ? (meas.swept - TAU) / d : 0, Td = S.clock.jd - meas.jd0 - over * (S.clock.jd - pj), dd = B[meas.k], Ty = yrs(Td), a = dd.a; addFan(b.pos);
        if (!done.has(meas.k)) { done.add(meas.k); X.row([dd.n, +a.toFixed(4), +Td.toFixed(Td < 1000 ? 1 : 0), +Ty.toFixed(3), +(TAU * a * AUkm / (Td * 86400)).toFixed(2), +(Ty * Ty / (a * a * a)).toFixed(3)]); X.plot(0, +Math.log10(a).toFixed(4), +Math.log10(Ty).toFixed(4)); }
        X.note(dd.n + ": T = " + fmt.time(Td * 86400)); X.step(2); meas = null;
        if (done.size >= 4) X.step(3);
        if (done.size >= 8) { X.step(4); X.result("8 гаригийн хэмжилт lg–lg графикт <b>налалт ≈ 1.5</b>-тай нэг шулуун дээр оршино: lg T = 1.5·lg a, өөрөөр хэлбэл <b>T² = a³</b>. Буд 88 хоногт, Далайн ван 165 жилд нэг тойрно. Дундаж хурд 47.4 км/с-ээс 5.4 км/с хүртэл буурна."); }
      }
    },
    read() { const b = cur(), dd = B[b.k], r = sys.real(b.k); return [["Гариг", dd.n], ["Нарнаас r", fmt.num(r, 4), "а.н."], ["Хурд одоо", fmt.num(29.7847 * Math.sqrt(Math.max(0, 2 / r - 1 / dd.a)), 4), "км/с"], ["Зурсан өнцөг", meas ? Math.round(meas.swept * R2D) : "—", "°"], ["Өнгөрсөн", meas ? fmt.time((S.clock.jd - meas.jd0) * 86400) : "—"]]; },
    busy: () => !!meas, snap: () => ({ done: [...done] }), load(s) { if (Array.isArray(s.done)) done = new Set(s.done.filter((k) => B[k])); },
  };
} };

/* ======================= m07 — Гаригуудын хэмжээний харьцуулалт ======================= */
const SIZE_KEYS = ["sun", ...PLANETS, "pluto", "moon"];
MODES.m07 = { title: "Гаригуудын хэмжээний харьцуулалт", scene: { unit: 1e6, sun: { pos: [-60000, 45000, 90000], r: 800 }, sky: { mw: 0.5 }, ambient: 0.03 }, make(S, X) {
  const T = S.T, bd = {}; let x = 0, stack = null, cal = [], done = new Set();
  bd.sun = S.star({ k: "sun", n: "Нар", r: B.sun.r / 1000, pos: [-B.sun.r / 1000 - 30, 0, 0], light: false, gain: 1.0, corona: { size: 2.2, k: 0.25 }, data: B.sun });
  for (const k of [...PLANETS, "pluto", "moon"]) { const r = B[k].r / 1000, ext = k === "saturn" ? r * 2.3 : r; x += ext + 6; bd[k] = S.planet(k, { r, pos: [x, 0, 0] }); x += ext + 6; }
  const W = x, mark = S.mark(() => mp, ""), mp = new T.Vector3();
  const tgt = () => bd[X.p.body], ref = () => B[X.p.ref];
  function clearStack() { if (stack) { stack.parent.remove(stack); stack.geometry.dispose(); stack.material.dispose(); stack = null; } for (const c of cal) { c.parent?.remove(c); c.geometry.dispose(); c.material.dispose(); } cal = []; }
  function build() {
    clearStack(); const b = tgt(), d = B[b.k], rr = ref().r / 1000, R = d.r / 1000, n = Math.min(140, Math.max(1, Math.floor(R / rr + 1e-6))), ratio = d.r / ref().r;
    mp.set(b.pos.x, R * 1.12 + rr * 2.2, R + rr); mark.set("D = " + fmt.num(2 * d.r, 5) + " км = " + fmt.num(ratio, 4) + " × " + ref().n);
    if (!X.p.stack) return;
    const y = R * 1.12 + rr;
    stack = new T.InstancedMesh(new T.SphereGeometry(rr, 24, 14), new T.MeshStandardMaterial({ color: new T.Color(PCOL[X.p.ref] || "#888"), roughness: 0.8 }), n); const m = new T.Matrix4();
    for (let i = 0; i < n; i++) { m.makeTranslation(b.pos.x - R + rr + i * 2 * rr, y, 0); stack.setMatrixAt(i, m); } stack.instanceMatrix.needsUpdate = true; stack.frustumCulled = false; S.root.add(stack);
    cal = [S.line([[b.pos.x - R, y + rr * 1.6, 0], [b.pos.x - R, -R * 0.2, 0]], { color: "#ffd166", opacity: 0.9 }), S.line([[b.pos.x + R, y + rr * 1.6, 0], [b.pos.x + R, -R * 0.2, 0]], { color: "#ffd166", opacity: 0.9 }), S.line([[b.pos.x - R, y + rr * 1.5, 0], [b.pos.x + R, y + rr * 1.5, 0]], { color: "#ffd166", opacity: 0.9 })];
  }
  const home = (sec) => S.frame({ center: [W * 0.5 - 20, 0, 0], w: W + 60, h: 200, dir: [0, 0.14, 1] }, sec);
  S.nav.onSelect = (b) => { if (b && bd[b.k] && X.p.body !== b.k) { X.setParam("body", b.k); build(); } if (b) S.cardFor(b); X.step(0); };
  S.anim((dt) => { for (const k of SIZE_KEYS) { bd[k].spinA = (bd[k].spinA || 0) + dt * 0.12 * Math.sign(B[k].rot || 1); bd[k].spin(bd[k].spinA); } });
  return {
    goal: "Нар, 8 гариг, Плутон, Сарыг <b>нэг масштабаар</b> зэрэгцүүлэн тавьж диаметр, эзэлхүүнийг хэмжинэ: сонгосон биетийн диаметрт хэдэн Дэлхий багтах вэ, эзэлхүүнд нь хэд вэ? Ойртож холдоход харагдах (өнцгийн) хэмжээ хэрхэн өөрчлөгдөхийг ажиглана.",
    kit: ["Нэг масштабтай биетүүд (1 нэгж = 1000 км)", "Штангенциркуль (шар шугам)", "Хэмжих нэгж бөмбөлгүүд (Дэлхий / Сар / Бархасбадь)", "Өнцгийн хэмжээ хэмжигч"],
    theory: "Диаметрийн харьцаа k = D / D<sub>нэгж</sub> бол гадаргын талбай k² дахин, <b>эзэлхүүн k³ дахин</b> их: V = 4/3·πR³.<br>Жишээ: Бархасбадь k = 10.97 → эзэлхүүнд нь 10.97³ ≈ 1 321 Дэлхий багтана. Нар k = 109.2 → 1.3 сая Дэлхий.<br><b>Өнцгийн хэмжээ</b> θ = 2·arcsin(R / d): биет холдох тусам жижиг харагдана. Нар Сарнаас 400 дахин том боловч 400 дахин хол тул тэнгэрт ижил (≈ 0.5°) харагддаг.",
    safety: "Биетүүдийн хоорондох зай бодит биш (зэрэгцүүлэхийн тулд ойртуулсан), харин хэмжээ бүгд нэг масштабтай. Нар маш том тул зүүн талд «хана» мэт харагдана.",
    steps: ["Биет дээр дарж очоод ойроос хар; «Эгнээг бүхэлд нь харах» товчоор буц.", "«Хэмжих нэгж»-ийг Дэлхий болгож, «Нэгжээр хэмжих»-ийг асаа: диаметрт хэдэн Дэлхий багтаж байгааг тоол.", "«Хэмжилтийг бүртгэх» товчоор 8 гариг, Нар, Сарыг хүснэгтэд оруул.", "Нэг биетээс холдож ойртон «Харагдах өнцөг»-ийн заалт хэрхэн өөрчлөгдөхийг ажигла.", "Эзэлхүүний харьцаа диаметрийн харьцааны куб болохыг хүснэгтээс шалга."],
    params: [
      { k: "body", n: "Хэмжих биет", opts: SIZE_KEYS.map((k) => [k, B[k].n]), v: "jupiter" },
      { k: "ref", n: "Хэмжих нэгж", opts: [["earth", "Дэлхий"], ["moon", "Сар"], ["jupiter", "Бархасбадь"]], v: "earth" },
      { k: "stack", n: "Нэгжээр хэмжих (эгнүүлэх)", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "go", n: "Биет рүү очих", icon: "play" }, { k: "home", n: "Эгнээг бүхэлд нь харах", icon: "eye" }],
    chart: { x: "Гариг", y: "Диаметр, Дэлхийн диаметрээр", type: "line", series: [{ n: "", c: "#2563eb" }] },
    cols: ["Биет", "Диаметр, км", "D / D нэгж", "V / V нэгж", "Нэгж"],
    reset() { done = new Set(); build(); home(0); X.bars(PLANETS.map((k) => [B[k].n.slice(0, 5), +(B[k].r / B.earth.r).toFixed(3), PCOL[k]])); S.card(null); },
    onParam(k) { build(); if (k === "body") S.cardFor(tgt()); if (k === "stack" || k === "ref") X.step(1); },
    onAction(k) {
      if (k === "home") { home(1); return; } if (k === "go") { S.goto(tgt()); return; }
      const d = B[X.p.body], q = d.r / ref().r, id = X.p.body + "/" + X.p.ref; if (done.has(id)) { X.note("Энэ хэмжилт бүртгэгдсэн."); return; } done.add(id);
      X.row([d.n, Math.round(2 * d.r), +q.toPrecision(4), +(q * q * q).toPrecision(4), ref().n]); X.step(2);
      if (done.size >= 6) { X.step(4); X.result("Эзэлхүүний харьцаа = (диаметрийн харьцаа)³. Бархасбадьд ≈ 1 321 Дэлхий, Нарт ≈ 1.3 сая Дэлхий багтана. Бүх гаригийг нийлүүлсэн ч Нарны эзэлхүүний 0.2%-д хүрэхгүй."); }
    },
    read() { const b = tgt(), d = B[b.k], q = d.r / ref().r, th = 2 * Math.asin(Math.min(1, b.r / Math.max(b.dist, b.r))) * R2D; if (th > 0.01 && th < 179) X.step(3);
      return [["Биет", d.n], ["Диаметр", fmt.num(2 * d.r, 6), "км"], ["D / " + ref().n, fmt.num(q, 4)], ["Эзэлхүүн / " + ref().n, fmt.num(q * q * q, 4)], ["Харагдах өнцөг", fmt.num(th, 3), "°"]]; },
    snap: () => ({ done: [...done] }), load(s) { if (Array.isArray(s.done)) done = new Set(s.done.map(String).slice(0, 60)); },
  };
} };

/* ======================= m08 — Гаригуудын масс (дагуулын тойрог замаас «жинлэх») ======================= */
// [түлхүүр, гариг, дагуул | null, нэр, a км]: хиймэл дагуул — MESSENGER (Буд), Магеллан (Сугар) — дундаж тойрог зам
const MSYS = [
  ["earth-moon", "earth", "moon", "Дэлхий — Сар", 384400], ["mars-phobos", "mars", "phobos", "Ангараг — Фобос", 9376], ["mars-deimos", "mars", "deimos", "Ангараг — Деймос", 23463],
  ["jup-io", "jupiter", "io", "Бархасбадь — Ио", 421700], ["jup-europa", "jupiter", "europa", "Бархасбадь — Европа", 671034], ["jup-callisto", "jupiter", "callisto", "Бархасбадь — Каллисто", 1882709],
  ["sat-titan", "saturn", "titan", "Санчир — Титан", 1221870], ["ura-titania", "uranus", "titania", "Тэнгэрийн ван — Титаниа", 435910], ["nep-triton", "neptune", "triton", "Далайн ван — Тритон", 354759],
  ["plu-charon", "pluto", "charon", "Плутон — Харон", 19591], ["mer-probe", "mercury", null, "Буд — «MESSENGER» хөлөг", 10140], ["ven-probe", "venus", null, "Сугар — «Магеллан» хөлөг", 10470],
];
const M_RATES = [1 / 1440, 1 / 288, 1 / 48, 1 / 8, 0.5, 2];
MODES.m08 = { title: "Гаригуудын массын харьцуулалт", scene: { unit: 1e6, clock: { jd: C.J2000, rate: 1 / 48, show: true }, sky: { mw: 0.55 }, ambient: 0.02 }, make(S, X) {
  const T = S.T; let pb = null, sb = null, orb = null, sysd = null, th = 0, lastJd = S.clock.jd, aM = 0, TM = 0, meas = null, rline = null, results = {}, tSec = 0;
  const rmark = S.mark(() => (sb ? mp.copy(sb.pos).multiplyScalar(0.5) : null), ""), mp = new T.Vector3(); rmark.show(false);
  const Ttrue = () => TAU * Math.sqrt(Math.pow(sysd[4] * 1e3, 3) / (C.G * B[sysd[1]].m)); // с
  S.clock.text = () => "Өнгөрсөн: " + fmt.time(tSec);
  function build() {
    for (const o of [pb, sb, orb]) o?.remove(); if (rline) { rline.parent.remove(rline); rline.geometry.dispose(); rline.material.dispose(); rline = null; }
    sysd = MSYS.find((m) => m[0] === X.p.sys) || MSYS[3]; const pd = B[sysd[1]], a = sysd[4] / 1000, dist = pd.a * C.AU / 1e6;
    S.setSun({ pos: [-dist, 0, dist * 0.3], r: 695.7, on: true });
    pb = S.planet(sysd[1], { r: pd.r / 1000, pole: [0.2, 1, 0.1] });
    sb = sysd[2] ? S.planet(sysd[2], { r: B[sysd[2]].r / 1000, parent: pb }) : S.body({ k: "probe", n: sysd[3].split("— ")[1], r: pd.r / 1000 * 0.012, proc: "flat", colors: ["#f5f5f5"], flat: true, parent: pb, prio: 3 });
    pb.occ = [sb]; sb.occ = [pb];
    orb = S.orbit({ at: (u) => [a * Math.cos(u * TAU), 0, -a * Math.sin(u * TAU)], anchor: () => th / TAU, color: "#9fb3c8", opacity: 0.7, trail: 0.7, n: 256 });
    th = 0.6; aM = TM = 0; meas = null; tSec = 0; rmark.show(false); place();
    S.frame({ focus: pb.k, center: [0, 0, 0], w: a * 2.35, h: a * 1.5, dir: [-0.18, 0.72, 0.67] }, 0);
    S.card("<h5>" + esc(sysd[3]) + "</h5><table><tr><td>Гаригийн радиус</td><td>" + fmt.num(pd.r, 5) + " км</td></tr><tr><td>Тойрог зам</td><td>" + fmt.num(sysd[4] / pd.r, 3) + " радиус</td></tr><tr><td>Гаригийн масс</td><td>? кг</td></tr></table><small>a ба T-г хэмжиж массыг тооцно</small>");
    const want = Ttrue() / 86400 / 14, rt = M_RATES.reduce((p, c) => (Math.abs(Math.log(c / want)) < Math.abs(Math.log(p / want)) ? c : p)); X.setParam("rate", rt); S.clock.rate = rt;
  }
  function place() { const a = sysd[4] / 1000; sb.pos.set(a * Math.cos(th), 0, -a * Math.sin(th)); pb.spin(th * (Ttrue() / 3600) / Math.abs(B[sysd[1]].rot || 24)); if (sb.data) sb.spin(th); }
  const mass = () => (aM && TM ? 4 * Math.PI * Math.PI * Math.pow(aM * 1e3, 3) / (C.G * TM * TM) : 0);
  function tryRow() {
    const M = mass(); if (!M || results[sysd[0]]) return; results[sysd[0]] = M; const tr = B[sysd[1]].m;
    X.row([sysd[3], Math.round(aM), +(TM / 86400).toPrecision(5), fmt.sci(M, 4), +(M / C.Mearth).toPrecision(4), ((M - tr) / tr * 100).toFixed(1) + " %"]);
    const best = {}; for (const k of Object.keys(results)) { const pk = MSYS.find((m) => m[0] === k)[1]; best[pk] = results[k]; }
    X.bars(Object.keys(best).map((pk) => [B[pk].n.slice(0, 5), +(Math.log10(best[pk] / C.Mearth)).toFixed(3), PCOL[pk]])); X.step(3);
    if (Object.keys(best).length >= 4) { X.step(4); X.result("Гаригийг шууд жинлэх боломжгүй ч <b>дагуулынх нь тойрог зам</b> массыг илчилнэ: M = 4π²a³ / (G·T²). Бархасбадь ≈ 318 Дэлхий, Санчир ≈ 95, Далайн ван ≈ 17, Тэнгэрийн ван ≈ 14.5. Найман гаригийн нийт массын 71% нь ганц Бархасбадь; харин Нар бүх гаригаас 745 дахин хүнд."); }
  }
  return {
    goal: "Гаригийг жинлүүр дээр тавих боломжгүй. Одон орон судлаачид гаригийн массыг <b>дагуулынх нь тойрог замын радиус a ба тойрох үе T</b>-ээс тооцдог. Энэ аргаар Дэлхий, Ангараг, аварга гаригууд, Плутоны массыг өөрөө хэмжинэ.",
    kit: ["Гариг ба түүний дагуул (бодит масштаб, 1 нэгж = 1000 км)", "Зай хэмжигч (радарын хэмжилт, ±0.3%)", "Секунд хэмжигч", "Тооцоолуур: M = 4π²a³ / (G·T²)"],
    theory: "Дагуулыг тойрог замд барих хүч нь таталцал: G·M·m / a² = m·(2π/T)²·a. Эндээс<br><b>M = 4π²·a³ / (G·T²)</b>, G = 6.674×10⁻¹¹ Н·м²/кг².<br>Дагуулын масс m хураагдана — зөвхөн a ба T хэрэгтэй.<br>Жишээ (Сар): a = 3.844×10⁸ м, T = 27.32 хоног = 2.36×10⁶ с → M ≈ 6.0×10²⁴ кг.<br>Дагуулгүй Буд, Сугарын массыг сансрын хөлгийн тойрог замаас ижил аргаар тодорхойлсон.",
    safety: "Тойрог замыг тойрог гэж хялбарчилсан (бодит хазгай төв бага). Дагуулын масс гаригийнхаас маш бага гэж үзсэн; Плутон–Хароны хувьд энэ нь ~12% илүү гаргана (нийт массыг хэмждэг).",
    steps: ["Системээ сонго. Дагуул гаригаа хэрхэн тойрохыг дээрээс болон хажуугаас нь нисэж ажигла.", "«Зай a хэмжих» товчоор тойрог замын радиусыг хэмж.", "«Үе T хэмжих» товчийг дарж нэг бүтэн тойролтын хугацааг хэмжүүл.", "Тооцсон масс хүснэгтэд орно — лавлах утгаас хэдэн хувь зөрснийг хар.", "Дор хаяж 4 өөр гаригийг хэмжиж, массыг нь Дэлхийн масстай харьцуул."],
    params: [{ k: "sys", n: "Систем", opts: MSYS.map((m) => [m[0], m[3]]), v: "jup-io" }, { k: "rate", n: "Цагийн хурд", opts: SPEED(M_RATES), v: 1 / 48 }],
    actions: [{ k: "a", n: "Зай a хэмжих", pri: true, icon: "arrow" }, { k: "t", n: "Үе T хэмжих", pri: true, icon: "timer" }],
    chart: { x: "Гариг", y: "lg (M / M Дэлхий)", type: "line", series: [{ n: "", c: "#2563eb" }] },
    cols: ["Систем", "a, км", "T, хоног", "M, кг", "M / M⊕", "Зөрүү"],
    reset() { results = {}; build(); lastJd = S.clock.jd; },
    onParam(k, v) { if (k === "sys") { build(); lastJd = S.clock.jd; X.step(0); } else S.clock.rate = +v; },
    onAction(k) {
      if (k === "a") {
        const h = Math.abs(Math.sin(MSYS.indexOf(sysd) * 12.9898) * 43758.5453) % 1; aM = sysd[4] * (1 + (h - 0.5) * 0.006);
        if (rline) { rline.parent.remove(rline); rline.geometry.dispose(); rline.material.dispose(); } rline = S.line([[0, 0, 0], [1, 0, 0]], { color: "#ffd166", opacity: 0.95 }); rmark.set("a = " + fmt.num(aM, 6) + " км"); rmark.show(true); X.step(1); tryRow(); return;
      }
      meas = { th0: th, t0: tSec }; X.note("Үеийг хэмжиж байна… дагуул эхний байрлалдаа эргэж ирэхийг хүлээнэ.");
    },
    tick() {
      const jd = S.clock.jd, ds = (jd - lastJd) * 86400; lastJd = jd; if (!sb) return; const Tt = Ttrue(), dth = (ds / Tt) * TAU; th += dth; tSec += ds; place();
      if (rline) { const p = rline.geometry.attributes.position; p.setXYZ(1, sb.pos.x, sb.pos.y, sb.pos.z); p.needsUpdate = true; rline.geometry.computeBoundingSphere(); }
      if (meas && th - meas.th0 >= TAU) { const over = dth > 0 ? (th - meas.th0 - TAU) / dth : 0; TM = tSec - meas.t0 - over * ds; meas = null; X.step(2); X.note("T = " + fmt.time(TM, 4)); tryRow(); }
    },
    read() { const M = mass(); return [["a (хэмжсэн)", aM ? fmt.num(aM, 6) : "—", "км"], ["T (хэмжсэн)", TM ? fmt.time(TM, 4) : meas ? "хэмжиж байна…" : "—"], ["Масс M", M ? fmt.sci(M, 4) : "—", "кг"], ["M / M Дэлхий", M ? fmt.num(M / C.Mearth, 4) : "—"], ["Тойрог замын хурд", fmt.num(TAU * sysd[4] / Ttrue(), 4), "км/с"]]; },
    busy: () => !!meas, snap: () => ({ th, r: results }), load(s) { if (Number.isFinite(s.th)) th = s.th; },
  };
} };

/* ======================= m09 — Гаригуудын нягтын судалгаа (аварга усан сан) ======================= */
const LIQ = { water: ["Ус", 1.0, "#2a7fc0"], dead: ["Сөнөсөн тэнгисийн давстай ус", 1.24, "#2f8f9a"], methane: ["Шингэн метан (Титаны нуур)", 0.45, "#7a6a3a"], mercury: ["Мөнгөн ус", 13.53, "#9aa2aa"] };
const DEN_KEYS = [...PLANETS, "moon", "pluto"];
MODES.m09 = { title: "Гаригуудын нягтын судалгаа", scene: { unit: 0, hardware: true, sky: { mw: 0.45 }, fly: { max: 12 } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, TW = 6.4, TD = 4.6, FY = 0.3, WY0 = 4.2, TH = 5.4; let b = null, y = 0, vy = 0, state = "hang", wy = WY0, done = new Set(), frac = 0;
  // сав: шилэн хана, ёроол, ус
  const tank = new T.Group(); R.add(tank);
  const base = h.box(TW + 0.6, FY, TD + 0.6, h.M.dark); tank.add(base);
  const gl = S.V.M.glass({ tint: "#bfe3ff", opacity: 0.16 });
  for (const [w, d, px, pz] of [[TW, 0.08, 0, TD / 2], [TW, 0.08, 0, -TD / 2], [0.08, TD, TW / 2, 0], [0.08, TD, -TW / 2, 0]]) { const m = new T.Mesh(new T.BoxGeometry(w, TH, d), gl); m.position.set(px, FY + TH / 2, pz); m.userData.noShadow = true; tank.add(m); }
  for (const [px, pz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = h.box(0.14, TH + 0.1, 0.14, h.M.alu); p.position.set(px * TW / 2, FY, pz * TD / 2); tank.add(p); }
  const wmat = new T.MeshStandardMaterial({ color: 0x2a7fc0, transparent: true, opacity: 0.5, roughness: 0.08, metalness: 0.1, depthWrite: false });
  const water = new T.Mesh(new T.BoxGeometry(TW - 0.1, 1, TD - 0.1), wmat); water.userData.noShadow = true; water.renderOrder = 30; tank.add(water);
  const surf = new T.Mesh(new T.PlaneGeometry(TW - 0.1, TD - 0.1), new T.MeshStandardMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.4, side: T.DoubleSide, depthWrite: false })); surf.rotation.x = -Math.PI / 2; surf.userData.noShadow = true; surf.renderOrder = 31; tank.add(surf);
  // хэмжээст шугам (метр тутам) ба кран
  for (let i = 1; i <= 5; i++) { const t = h.box(0.3, 0.02, 0.02, h.M.white); t.position.set(-TW / 2 - 0.2, FY + i, TD / 2 + 0.05); tank.add(t); }
  const crane = new T.Group(); const col = h.box(0.3, 9.4, 0.3, h.M.alu); col.position.set(-TW / 2 - 1.2, 0, -TD / 2 - 0.6); const arm = h.box(TW / 2 + 1.6, 0.24, 0.24, h.M.alu); arm.position.set(-TW / 4 - 0.5, 9.2, -TD / 2 - 0.6); const arm2 = h.box(0.2, 0.2, TD / 2 + 0.7, h.M.alu); arm2.position.set(0, 9.2, -TD / 4 - 0.3); crane.add(col, arm, arm2); R.add(crane);
  const rope = S.line([[0, 9.2, 0], [0, 8, 0]], { color: "#d0d6dd", opacity: 0.9, parent: R });
  const floor = new T.Mesh(new T.CircleGeometry(16, 64), S.V.M.paint("#2a3140", { rough: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.01; R.add(floor);
  const mark = S.mark(() => (b ? mp.set(b.pos.x, b.pos.y + b.r + 0.45, b.pos.z) : null), ""), mp = new T.Vector3();
  const liq = () => LIQ[X.p.liq] || LIQ.water, d = () => B[X.p.planet], rM = () => 0.62 * Math.pow(d().r / 6371, 0.26);
  const vol = () => (4 / 3) * Math.PI * Math.pow(d().r, 3), rho = () => d().m / vol() / 1e12; // км³; г/см³
  const capFrac = (r, hs) => { hs = clamp(hs, 0, 2 * r); return (hs * hs * (3 * r - hs)) / (4 * r * r * r); };
  function setWater() { wmat.color.set(liq()[2]); wmat.opacity = X.p.liq === "mercury" ? 0.88 : 0.5; wmat.metalness = X.p.liq === "mercury" ? 0.9 : 0.1; }
  function build() {
    if (b) b.remove(); const r = rM(); b = S.planet(X.p.planet, { r, pos: [0, 7.6, 0], nav: false, amb: 0.06 }); y = 7.6; vy = 0; state = "hang"; frac = 0;
    mark.set(d().n + " — нягтыг хэмжээгүй"); S.cardFor(b);
  }
  function step(dt) {
    const r = b.r, rl = liq()[1], rp = rho(), A = (TW - 0.1) * (TD - 0.1);
    if (state === "fall" || state === "bob") {
      const hs = wy - (y - r); frac = capFrac(r, hs); const drag = frac > 0 ? 2.6 + 3.2 * frac : 0.02;
      const acc = 9.81 * (rl / rp * frac - 1) - drag * vy; vy += acc * dt; y += vy * dt;
      if (y - r < FY) { y = FY + r; if (vy < 0) vy = -vy * 0.15; if (Math.abs(vy) < 0.05) { vy = 0; state = "rest"; } }
      if (state === "fall" && frac > 0) state = "bob";
      if (state === "bob" && Math.abs(vy) < 0.01 && Math.abs(acc) < 0.02) state = "rest";
    } else if (state === "lift") { y = Math.min(7.6, y + dt * 2.4); const hs = wy - (y - r); frac = capFrac(r, hs); if (y >= 7.6) state = "hang"; }
    wy = WY0 + (frac * (4 / 3) * Math.PI * r * r * r) / A; // Архимед: түлхэгдсэн шингэн түвшинг өргөнө
  }
  S.anim((dt) => {
    if (!b) return; let rem = Math.min(dt, 0.1); while (rem > 1e-5) { const s = Math.min(rem, 1 / 240); step(s); rem -= s; }
    b.pos.y = y; b.spinA = (b.spinA || 0) + dt * 0.15; b.spin(b.spinA);
    water.scale.y = wy - FY; water.position.y = FY + (wy - FY) / 2; surf.position.y = wy + 0.002;
    const rp = rope.geometry.attributes.position; rp.setXYZ(1, 0, state === "hang" || state === "lift" ? y + b.r : 9.0, 0); rp.needsUpdate = true;
  });
  S.target({ k: "tank", n: "Усан сан", pos: [0, 3.4, 0], r: 4.4, dir: [0.45, 0.22, 0.87] });
  return {
    goal: "Гаригийн <b>нягт</b> ρ = M / V нь түүний юугаар тогтсоныг илтгэнэ. Аварга «усан сан»-д гаригийн загварыг унагаж <b>хөвөх үү, живэх үү</b>-г туршиж, масс ба эзэлхүүнээс нягтыг тооцно. Санчир үнэхээр усанд хөвөх үү?",
    kit: ["Шилэн сав, шингэн (ус / давстай ус / шингэн метан / мөнгөн ус)", "Гаригийн загвар (нягт нь бодит гаригийнхтай тэнцүү)", "Кран, түвшний хэмжээс", "Жин ба эзэлхүүний өгөгдөл (NASA)"],
    theory: "<b>ρ = M / V</b>, V = 4/3·πR³. Нэгж: 1 г/см³ = 1000 кг/м³.<br><b>Архимедийн хууль:</b> биет ρ &lt; ρ<sub>шингэн</sub> бол хөвнө, шингэнд автах эзэлхүүний хувь = ρ / ρ<sub>шингэн</sub>; ρ &gt; ρ<sub>шингэн</sub> бол живнэ.<br>Чулуу, төмрөөс тогтсон гаригууд 3.9–5.5 г/см³; устөрөгч, гелийгээс тогтсон аваргууд 0.7–1.6 г/см³. Санчир 0.687 г/см³ — уснаас хөнгөн.",
    safety: "Энэ бол сэтгэхүйн туршилт: бодит гаригийг багтаах сав байхгүй, аварга гариг усанд орвол хэлбэрээ хадгалахгүй. Загварын хэмжээг жижигрүүлсэн ч нягт нь бодит гаригийнхтай ижил тул хөвөх/живэх үр дүн үнэн зөв.",
    steps: ["Гаригаа сонго. Масс ба радиусыг карт дээрээс уншаад нягтыг нь таамагла: хөвөх үү, живэх үү?", "«Шингэнд унагах» товчоор туршаад шингэний түвшин хэрхэн өргөгдөхийг ажигла.", "«Хэмжиж бүртгэх» товчоор M, V, ρ-г хүснэгтэд оруул.", "8 гаригийг бүгдийг турш; дараа нь шингэнийг сольж (мөнгөн ус, шингэн метан) давт.", "Графикаас чулуун ба аварга гаригуудын нягтын ялгааг тайлбарла."],
    params: [{ k: "planet", n: "Гариг", opts: DEN_KEYS.map((k) => [k, B[k].n]), v: "saturn" }, { k: "liq", n: "Шингэн", opts: Object.keys(LIQ).map((k) => [k, LIQ[k][0] + " — " + LIQ[k][1] + " г/см³"]), v: "water" }],
    actions: [{ k: "drop", n: "Шингэнд унагах", pri: true, icon: "drop" }, { k: "lift", n: "Өргөх", icon: "arrow" }, { k: "rec", n: "Хэмжиж бүртгэх", icon: "plus" }],
    chart: { x: "Гаригийн дугаар (Нарнаас)", y: "Нягт, г/см³", type: "scatter", series: [{ n: "Гариг", c: "#2563eb" }], lines: [{ y: 1, n: "Ус", c: "#0891b2" }] },
    cols: ["Биет", "Масс M, кг", "Эзэлхүүн V, км³", "ρ = M / V, г/см³", "Шингэн", "Үр дүн", "Автсан хувь"],
    reset() { done = new Set(); wy = WY0; setWater(); build(); S.frame({ center: [0, 4.9, 0], w: 12, h: 11.5, dir: [0.5, 0.25, 0.83] }, 0); X.chartCfg({ lines: [{ y: liq()[1], n: liq()[0].split(" ")[0], c: "#0891b2" }] }); },
    onParam(k) { if (k === "planet") { build(); X.step(0); } else { setWater(); if (state !== "hang") { state = "bob"; } X.chartCfg({ lines: [{ y: liq()[1], n: liq()[0].split(" ")[0], c: "#0891b2" }] }); } },
    onAction(k) {
      if (k === "drop") { if (state === "hang" || state === "lift") { state = "fall"; vy = 0; X.step(1); } return; }
      if (k === "lift") { state = "lift"; vy = 0; return; }
      if (state !== "rest" && state !== "bob") { X.note("Эхлээд гаригийг шингэнд унагаад тогттол хүлээнэ үү."); return; }
      const rp = rho(), rl = liq()[1], fl = rp < rl, id = X.p.planet + "/" + X.p.liq; mark.set(d().n + ": ρ = " + fmt.num(rp, 3) + " г/см³ — " + (fl ? "хөвнө" : "живнэ"));
      if (done.has(id)) { X.note("Энэ хэмжилт бүртгэгдсэн."); return; } done.add(id);
      X.row([d().n, fmt.sci(d().m, 4), fmt.sci(vol(), 4), +rp.toFixed(3), liq()[0].split(" (")[0], fl ? "хөвнө" : "живнэ", fl ? Math.round(rp / rl * 100) + " %" : "100 %"]);
      const i = PLANETS.indexOf(X.p.planet); if (i >= 0 && X.p.liq === "water") X.plot(0, i + 1, +rp.toFixed(3)); X.step(2);
      if ([...done].filter((q) => q.endsWith("/water")).length >= 8) { X.step(3); X.result("Усанд зөвхөн <b>Санчир</b> хөвнө (0.687 г/см³). Дотоод дөрвөн гариг 3.9–5.5 г/см³ — чулуу, төмөр; аварга гаригууд 0.7–1.6 г/см³ — устөрөгч, гели, мөс. Дэлхий бол Нарны аймгийн хамгийн нягт гариг (5.51 г/см³). Мөнгөн усанд (13.5 г/см³) бүх гариг хөвнө."); }
    },
    read() { const rp = rho(), rl = liq()[1]; return [["Масс M", fmt.sci(d().m, 4), "кг"], ["Эзэлхүүн V", fmt.sci(vol(), 4), "км³"], ["Нягт ρ = M/V", state === "hang" ? "?" : fmt.num(rp, 4), "г/см³"], ["Шингэний нягт", fmt.num(rl, 3), "г/см³"], ["Төлөв", state === "hang" ? "өлгөөтэй" : state === "fall" ? "унаж байна" : state === "lift" ? "өргөж байна" : rp < rl ? "хөвж байна" : "живсэн"], ["Автсан хувь", Math.round(frac * 100), "%"]]; },
    busy: () => state === "fall" || state === "bob" || state === "lift", snap: () => ({ y, vy, state }), load(s) { if (Number.isFinite(s.y) && typeof s.state === "string" && /^(hang|fall|bob|rest|lift)$/.test(s.state)) { y = clamp(s.y, 0, 8); vy = +s.vy || 0; state = s.state; } },
  };
} };

/* ======================= m10 — Гаригуудын таталцлын хүч (гадарга дээрх туршилт) ======================= */
const GRAV = {
  mercury: { gnd: ["#6e6a66", "#8f8a84"], sky: null }, venus: { gnd: ["#8a5f2c", "#5e3d1c"], sky: ["#d9a850", "#b8822e"] }, earth: { gnd: ["#4f7a3a", "#8a7a50"], sky: ["#b8d8f8", "#3a78d0"] },
  mars: { gnd: ["#b5623c", "#7d4226"], sky: ["#d8b48c", "#8f6e56"] }, jupiter: { gas: 1, gnd: ["#e2cfae", "#a97850"], sky: ["#d9c6a4", "#5f7aa8"] }, saturn: { gas: 1, gnd: ["#ead9ae", "#c9ad74"], sky: ["#e3d3a8", "#7f8ca8"] },
  uranus: { gas: 1, gnd: ["#c5eef0", "#8fcfd6"], sky: ["#c4ecee", "#5fa8c4"] }, neptune: { gas: 1, gnd: ["#6f93ee", "#3352b8"], sky: ["#86a8ee", "#24449c"] }, moon: { gnd: ["#8a8884", "#5a5856"], sky: null }, pluto: { gnd: ["#d9cab2", "#8f7a66"], sky: null },
};
const G_KEYS = [...PLANETS, "moon", "pluto"];
MODES.m10 = { title: "Гаригуудын таталцлын хүч", scene: { unit: 1, hardware: true, sky: { mw: 0.5 }, far: 9000, fly: { max: 10 }, env: 0.45 }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, GL = SP.GLSL; let env = [], ball, arm, spring, block, astro, t = 0, drop = null, jump = null, tFall = 0, gMeas = 0, jumpH = 0, done = new Set(), sunB = null, tclock = 0;
  const g = () => B[X.p.planet].g, HMAX = 12;
  // тавцан, цамхаг, пүршин жин, сансрын нисэгч
  const deck = h.box(11, 0.3, 6.5, h.M.alu); deck.position.y = -0.3; R.add(deck);
  for (const [px, pz] of [[-5, -2.8], [5, -2.8], [-5, 2.8], [5, 2.8]]) { const l = h.cyl(0.12, 1.6, h.M.steel); l.position.set(px, -1.9, pz); R.add(l); const f = h.cyl(0.45, 0.08, h.M.dark); f.position.set(px, -1.95, pz); R.add(f); }
  const tower = h.truss(HMAX + 1.6, 0.5, h.M.alu, 13); tower.position.set(-3.6, 0, -0.6); R.add(tower);
  for (let i = 1; i <= HMAX; i++) { const tk = h.box(i % 5 ? 0.22 : 0.4, 0.03, 0.03, i % 5 ? h.M.white : h.paint("#ffd166")); tk.position.set(-3.2, i, -0.3); R.add(tk); }
  arm = new T.Group(); const ab = h.box(1.5, 0.1, 0.12, h.paint("#e2542c")); ab.position.x = 0.6; const cl = h.box(0.3, 0.1, 0.3, h.M.dark); cl.position.set(1.25, -0.1, 0); arm.add(ab, cl); arm.position.set(-3.5, 10, -0.6); R.add(arm);
  ball = h.ball(0.16, h.paint("#e11d48", 0.35)); R.add(ball);
  const pad = h.cyl(0.6, 0.05, h.paint("#1f2937")); pad.position.set(-2.25, 0, -0.6); R.add(pad);
  const post = h.box(0.14, 3.6, 0.14, h.M.steel); post.position.set(2.6, 0, -1.2); const beam = h.box(1.3, 0.12, 0.12, h.M.steel); beam.position.set(3.15, 3.5, -1.2); R.add(post, beam);
  spring = h.cyl(0.07, 1, h.M.mirror, { seg: 12 }); spring.geometry.translate(0, -1, 0); spring.position.set(3.7, 3.5, -1.2); R.add(spring);
  const dial = h.cyl(0.26, 0.12, h.M.white); dial.rotation.x = Math.PI / 2; dial.position.set(3.7, 3.25, -1.14); R.add(dial);
  block = h.box(1, 1, 1, h.paint("#2563eb", 0.4)); R.add(block);
  astro = new T.Group(); const suit = h.M.white, vis = h.M.gold;
  const torso = h.tank(0.27, 0.78, suit); torso.position.y = 0.82; const helm = h.ball(0.2, suit); helm.position.y = 1.78; const visor = h.ball(0.15, vis); visor.position.set(0, 1.79, 0.1); visor.scale.set(1, 0.85, 0.8);
  const pack = h.box(0.44, 0.62, 0.2, h.M.silver); pack.position.set(0, 0.95, -0.3);
  const limb = (x, y0, len, rz) => { const m = h.tank(0.095, len, suit); m.position.set(x, y0, 0); m.rotation.z = rz; return m; };
  astro.add(torso, helm, visor, pack, limb(-0.14, 0, 0.9, 0), limb(0.14, 0, 0.9, 0), limb(-0.36, 0.85, 0.72, 0.12), limb(0.36, 0.85, 0.72, -0.12)); astro.position.set(0.4, 0, 1.2); R.add(astro);
  const mW = S.mark(() => mp1.set(3.7, 0.9, -1.2), "", { color: "#93c5fd" }), mT = S.mark(() => mp2.set(-2.25, Math.min(+X.p.h, HMAX) + 1.0, -0.6), "", { color: "#fda4af" }), mJ = S.mark(() => mp3.set(0.4, 2.3 + astro.position.y, 1.2), "", { color: "#fde68a" }), mp1 = new T.Vector3(), mp2 = new T.Vector3(), mp3 = new T.Vector3();
  const gmat = () => new T.ShaderMaterial({ uniforms: { uC1: { value: new T.Color() }, uC2: { value: new T.Color() }, uFog: { value: new T.Color() }, uL: { value: 1 }, uT: { value: 0 }, uGas: { value: 0 }, uFogK: { value: 1 } }, defines: { OCT: S.lo ? 3 : 5 },
    vertexShader: "varying vec3 vW; varying vec3 vP; void main(){ vW = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uFog; uniform float uL; uniform float uT; uniform float uGas; uniform float uFogK; varying vec3 vW; varying vec3 vP;\n" + GL.NOISE +
      "void main(){ vec2 p = vW.xy; float d = length(vP); float n = fbm(vec3(p * mix(0.012, 0.0022, uGas) + vec2(uT * 0.004 * uGas, 0.0), 1.0 + uT * 0.01 * uGas)); float n2 = fbm(vec3(p * mix(0.35, 0.011, uGas), 5.0)); float n3 = vnoise(vec3(p * 3.0, 9.0));\n" +
      "  vec3 c = mix(uC1, uC2, smoothstep(0.32, 0.68, n)) * (0.7 + 0.6 * n2) * mix(0.85 + 0.3 * n3 * smoothstep(60.0, 5.0, d), 1.0, uGas); c *= uL; float fog = smoothstep(150.0, 3200.0, d) * uFogK; c = mix(c, uFog, fog); gl_FragColor = vec4(c, 1.0);" + GL.END + "}" });
  function buildEnv() {
    for (const o of env) { o.parent?.remove(o); o.geometry?.dispose(); o.material?.dispose(); } env = []; if (sunB) { sunB.remove(); sunB = null; }
    const k = X.p.planet, e = GRAV[k], d = B[k];
    const gm = gmat(), gd = new T.Mesh(new T.CircleGeometry(4200, 96), gm); gd.rotation.x = -Math.PI / 2; gd.position.y = e.gas ? -260 : -2.0; gd.userData.noBounds = gd.userData.noPick = gd.userData.noShadow = true;
    gm.uniforms.uC1.value.set(e.gnd[0]); gm.uniforms.uC2.value.set(e.gnd[1]); gm.uniforms.uGas.value = e.gas ? 1 : 0; gm.uniforms.uL.value = e.sky ? 0.95 : 1.25; gm.uniforms.uFog.value.set(e.sky ? e.sky[0] : "#000000"); gm.uniforms.uFogK.value = e.sky ? 1 : 0.0;
    gd.onBeforeRender = () => { gm.uniforms.uT.value = S.t; }; R.add(gd); env.push(gd);
    if (e.sky) { const sg = new T.SphereGeometry(4100, 32, 20), cs = [], c1 = new T.Color(e.sky[0]), c2 = new T.Color(e.sky[1]), c = new T.Color(), p = sg.attributes.position;
      for (let i = 0; i < p.count; i++) { const yy = clamp(p.getY(i) / 4100, -0.15, 1); c.copy(c1).lerp(c2, Math.pow(Math.max(0, yy), 0.55)); cs.push(c.r, c.g, c.b); }
      sg.setAttribute("color", new T.Float32BufferAttribute(cs, 3)); const dome = new T.Mesh(sg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })); dome.renderOrder = -500; dome.userData.noBounds = dome.userData.noPick = dome.userData.noShadow = true; R.add(dome); env.push(dome); }
    const D = 3600, ang = B.sun.r / ((d.kind === "moon" ? 1 : d.a) * AUkm), dir = S.sun.fixed;
    sunB = S.star({ k: "sun", n: "Нар", r: Math.max(2.5, D * ang), pos: [dir.x * D, dir.y * D, dir.z * D], light: false, nav: false, pick: false, gain: 2.0, spots: 0, corona: { size: e.sky ? 5 : 9, k: e.sky ? 0.5 : 0.35, rays: 0.5 } });
  }
  function setRig() {
    const hh = clamp(+X.p.h, 1, HMAX); arm.position.y = hh; if (!drop) ball.position.set(-2.25, hh - 0.31, -0.6);
    const W = +X.p.m * g(), ext = clamp(0.25 + W / 2600, 0.25, 2.6), s = clamp(0.16 * Math.cbrt(+X.p.m), 0.16, 0.8);
    spring.scale.y = ext; block.scale.setScalar(s); block.position.set(3.7, 3.5 - ext - s, -1.2);
    mW.set("m = " + X.p.m + " кг → жин " + fmt.num(W, 4) + " Н"); mT.set(tFall ? "t = " + tFall.toFixed(2) + " с" : "h = " + hh + " м"); mJ.set(jumpH ? "үсрэлт " + fmt.num(jumpH, 3) + " м" : "");
  }
  function refCurve() { const hh = +X.p.h, pts = [], te = Math.sqrt(2 * hh / 9.807); for (let i = 0; i <= 30; i++) { const tt = (te * i) / 30; pts.push([+tt.toFixed(3), +(hh - 0.5 * 9.807 * tt * tt).toFixed(3)]); } X.plotSet(1, pts); X.plotSet(0, []); }
  function newPlanet() { drop = jump = null; tFall = gMeas = jumpH = 0; astro.position.y = 0; buildEnv(); setRig(); refCurve(); S.card("<h5>" + esc(B[X.p.planet].n) + "</h5><table><tr><td>Таталцал g</td><td>? м/с²</td></tr><tr><td>Радиус</td><td>" + fmt.num(B[X.p.planet].r, 5) + " км</td></tr><tr><td>Масс</td><td>" + fmt.sci(B[X.p.planet].m, 4) + " кг</td></tr></table><small>" + (GRAV[X.p.planet].gas ? "Хатуу гадаргагүй: 1 бар даралтын түвшний үүлэн дээрх хөвөгч тавцан" : "Гадарга дээрх туршилтын тавцан") + "</small>"); }
  return {
    goal: "Гариг бүрийн гадарга дээр <b>бөмбөг унагах, үсрэх, жинлэх</b> гурван туршилт хийж чөлөөт уналтын хурдатгал g-г хэмжинэ. Нэг ижил биеийн <b>масс</b> өөрчлөгдөхгүй ч <b>жин</b> нь гариг бүрд өөр болохыг харна.",
    kit: ["Туршилтын тавцан (гариг бүрд зөөгдөнө)", "12 м өндөр унагаах цамхаг, улаан бөмбөг, секунд хэмжигч", "Пүршин жин (динамометр), ачаа", "Сансрын нисэгч (үсрэлтийн анхны хурд 3.13 м/с — Дэлхий дээр 0.5 м)"],
    theory: "Чөлөөт уналт (агаарын эсэргүүцэлгүй): h = g·t² / 2 → <b>g = 2h / t²</b>. Газардах хурд v = √(2gh).<br><b>Жин</b> W = m·g (Ньютон). Масс m (кг) хаана ч ижил.<br>Үсрэлтийн өндөр H = v₀² / (2g): g бага бол өндөр үсэрнэ (Сар дээр 6 дахин).<br>Гадаргын таталцал <b>g = G·M / R²</b> — масс ба радиус хоёулангаас хамаарна: Санчир Дэлхийгээс 95 дахин хүнд боловч R нь 9 дахин их тул g нь бараг ижил (10.4 м/с²).",
    safety: "Агаарын эсэргүүцлийг тооцоогүй. Хийн аваргуудад хатуу гадарга байхгүй — тавцан 1 бар даралтын түвшинд «хөвж» байна гэж үзнэ. Бодит байдалд Сугарын халуун, даралт, аваргуудын салхинд хүн тэсэхгүй.",
    steps: ["Гаригаа сонго. Тэнгэр, газрын өнгө, Нарны хэмжээ өөрчлөгдөхийг ажигла; тавцангийн эргэн тойронд нис.", "«Бөмбөг унагах» товчийг дарж уналтын хугацаа t-г хэмжүүл; g = 2h / t² заалтыг унш.", "«Үсрэх» товчоор сансрын нисэгчийн үсрэлтийн өндрийг хэмж.", "Массыг өөрчилж пүршин жингийн заалт (жин, Н) хэрхэн өөрчлөгдөхийг ажигла.", "«Хэмжилтийг бүртгэх» товчоор гариг бүрийг хүснэгтэд оруулж, Дэлхийтэй харьцуул."],
    params: [
      { k: "planet", n: "Гариг", opts: G_KEYS.map((k) => [k, B[k].n]), v: "moon" },
      { k: "h", n: "Унагах өндөр h", u: "м", min: 2, max: 12, step: 1, v: 10 },
      { k: "m", n: "Ачааны масс m", u: "кг", min: 1, max: 120, step: 1, v: 70 },
      { k: "slow", n: "Удаашруулсан бичлэг (¼×)", bool: true, v: false },
    ],
    actions: [{ k: "drop", n: "Бөмбөг унагах", pri: true, icon: "drop" }, { k: "jump", n: "Үсрэх", icon: "zap" }, { k: "rec", n: "Хэмжилтийг бүртгэх", icon: "plus" }],
    chart: { x: "Хугацаа t, с", y: "Өндөр, м", type: "line", series: [{ n: "Энэ гариг", c: "#e11d48" }, { n: "Дэлхий (лавлах)", c: "#94a3b8" }] },
    cols: ["Гариг", "h, м", "t, с", "g = 2h/t², м/с²", "m, кг", "Жин, Н", "Үсрэлт, м"],
    reset() { done = new Set(); newPlanet(); S.frame({ center: [-0.2, 5.6, -0.5], w: 13, h: 14, dir: [0.45, 0.12, 0.88] }, 0); },
    onParam(k) { if (k === "planet") { newPlanet(); X.step(0); } else if (k === "h") { if (!drop) { tFall = 0; gMeas = 0; setRig(); refCurve(); } } else if (k === "m") { setRig(); X.step(3); } },
    onAction(k) {
      if (k === "drop") { if (drop) return; tFall = 0; gMeas = 0; drop = { t: 0, h: clamp(+X.p.h, 1, HMAX), lastP: -1 }; X.plotSet(0, []); setRig(); return; }
      if (k === "jump") { if (jump) return; jump = { t: 0, v0: Math.sqrt(2 * 9.807 * 0.5) }; jumpH = 0; return; }
      if (!gMeas) { X.note("Эхлээд бөмбөгөө унагаж g-г хэмжинэ үү."); return; }
      const id = X.p.planet + "/" + X.p.h + "/" + X.p.m; if (done.has(id)) { X.note("Энэ хэмжилт бүртгэгдсэн."); return; } done.add(id);
      X.row([B[X.p.planet].n, +X.p.h, +tFall.toFixed(2), +gMeas.toFixed(2), +X.p.m, +(+X.p.m * gMeas).toFixed(1), jumpH ? +jumpH.toFixed(2) : "—"]); X.step(4);
      if (new Set([...done].map((q) => q.split("/")[0])).size >= 5) X.result("Масс хаана ч ижил боловч <b>жин W = m·g</b> гаригаас хамаарна: 70 кг ачаа Сар дээр 113 Н, Дэлхий дээр 686 Н, Бархасбадь дээр 1 735 Н. g = G·M / R² тул асар том Санчир, Тэнгэрийн ван, Далайн вангийн g нь Дэлхийнхтэй ойролцоо, харин жижиг нягт Буд, Ангараг хоёрынх бараг тэнцүү (3.7 м/с²).");
    },
    tick(dt) {
      const k = X.p.slow ? 0.25 : 1, ds = dt * k; t += ds;
      if (drop) { drop.t += ds; const yb = drop.h - 0.5 * g() * drop.t * drop.t, te = Math.sqrt(2 * drop.h / g());
        if (Math.floor(drop.t / te * 30) !== drop.lastP && drop.t < te) { drop.lastP = Math.floor(drop.t / te * 30); X.plot(0, +drop.t.toFixed(3), +Math.max(0, yb).toFixed(3)); }
        if (drop.t >= te) { tFall = Math.round(te * 100) / 100; gMeas = 2 * drop.h / (tFall * tFall); X.plot(0, +te.toFixed(3), 0); ball.position.y = 0.16; drop = null; X.step(1); setRig(); ball.position.y = 0.16;
          S.card("<h5>" + esc(B[X.p.planet].n) + "</h5><table><tr><td>h</td><td>" + X.p.h + " м</td></tr><tr><td>t</td><td>" + tFall.toFixed(2) + " с</td></tr><tr><td>g = 2h / t²</td><td>" + gMeas.toFixed(2) + " м/с²</td></tr><tr><td>Газардах хурд</td><td>" + fmt.num(Math.sqrt(2 * gMeas * +X.p.h), 3) + " м/с</td></tr><tr><td>Дэлхийнхээс</td><td>" + fmt.num(gMeas / 9.807, 3) + " дахин</td></tr></table>"); }
        else { ball.position.y = Math.max(0.16, yb - 0.31 + 0.16); mT.set("t = " + drop.t.toFixed(2) + " с"); } }
      if (jump) { jump.t += ds; const yj = jump.v0 * jump.t - 0.5 * g() * jump.t * jump.t; if (yj <= 0 && jump.t > 0.05) { astro.position.y = 0; jumpH = jump.v0 * jump.v0 / (2 * g()); jump = null; X.step(2); setRig(); } else { astro.position.y = Math.max(0, yj); jumpH = Math.max(jumpH, yj); mJ.set("үсрэлт " + fmt.num(jumpH, 3) + " м"); } }
      tclock += dt;
    },
    read() { const W = +X.p.m * g(); return [["Уналтын хугацаа t", tFall ? tFall.toFixed(2) : drop ? drop.t.toFixed(2) : "—", "с"], ["g = 2h / t²", gMeas ? gMeas.toFixed(2) : "—", "м/с²"], ["Жин W = m·g", fmt.num(W, 4), "Н"], ["Дэлхий дээрх жин", fmt.num(+X.p.m * 9.807, 4), "Н"], ["Үсрэлтийн өндөр", jumpH ? fmt.num(jumpH, 3) : "—", "м"]]; },
    busy: () => !!drop || !!jump,
  };
} };

/* ======================= бүртгэл ======================= */
L.sim("ssy", (X, mode) => {
  const dm = dev(); if (dm && SP.demos[dm]) return SP.demo(X, dm); // хөгжүүлэлт: localStorage.spkdemo = "nebula" г.м. — kit-ийн үзүүлэн
  const M = MODES[mode] || MODES.m01;
  return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X));
});
})();
