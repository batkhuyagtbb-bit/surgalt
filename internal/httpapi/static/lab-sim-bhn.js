/* surgalt.mn — сансар судлалын хөдөлгүүр «bhn»: «Хар нүх ба нейтрон од» салбар (blackhole-1 … blackhole-8). Kit: lab-sim-spk.js (SGSpace).
   m01 — Хар нүхний бүтэц: туршилтын биетийг тойрог замд тавьж түлхэн тогтвортой/тогтворгүй бүсийн хилийг (3 rₛ, 1.5 rₛ, rₛ) олно
   m02 — Үйл явдлын хаяа: хөлгийг хаяа руу буулгаж дохионы улаан шилжилт, цагийн удаашралыг алсын станцаас хэмжинэ; чөлөөт уналт
   m03 — Таталцлын орон: орон-цагийн хонхор дээр g ба түрлэгийн (сунгах) хурдатгалыг масс, зайгаар хэмжинэ; «спагетти» хязгаар
   m04 — Аккрецийн диск: дискийн температурын тархалт T(r), Вины хууль, Кеплерийн хурд, Эддингтоны гэрэлтэлт
   m05 — Хар нүхний сүүдэр: гэрлийн цацрагийг онилох зайгаар (b) харваж баригдах хилийг олно → сүүдрийн өнцгөн хэмжээ (M87*, Sgr A*)
   m06 — Оддын масстай хар нүх: рентген хос одны дагуул одны радиал хурдны муруйгаас массын функц ба хар нүхний массыг тооцно
   m07 — Хэт их масстай хар нүх: Сүүн замын төвийн S-оддын тойрог замаас (a, T) Sgr A*-ийн массыг Кеплерийн 3-р хуулиар жинлэнэ
   m08 — Хар нүхний эргэлт: Керрийн хар нүхний хаяа, эргосфер, ISCO, ашигт үйлийн коэффициент, орон-цагийн чирэгдлийг эргэлтээр хэмжинэ
   Нэгж: m01–m05, m08 — 1 нэгж = rₛ (Шварцшильдийн радиус), c = 1; m06 — 1 сая км; m07 — 1 а.н. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const CC = C.c || 299792458, RSM = 2 * C.G * C.Msun / (CC * CC);      // Нарны масстай хар нүхний rₛ = 2GM/c² = 2953.25 м
const G0 = 9.80665, YEAR = 365.25, MP = 1.67262e-27, SIGT = 6.6524e-29;   // протоны масс (кг), Томсоны огтлол (м²) — CODATA
const LEDD = 4 * Math.PI * C.G * C.Msun * MP * CC / SIGT;                 // Эддингтоны гэрэлтэлт 1 M☉-д: 1.257×10³¹ Вт
const MODES = {};
const n3 = (v, s = 3) => +(+v).toPrecision(s);
// хугацаа (с) → мкс … жил
const tf = (s, sig = 3) => { const a = Math.abs(s); if (!Number.isFinite(a)) return "∞"; return a < 1e-3 ? fmt.num(s * 1e6, sig) + " мкс" : a < 1 ? fmt.num(s * 1e3, sig) + " мс" : a < 120 ? fmt.num(s, sig) + " с" : a < 7200 ? fmt.num(s / 60, sig) + " мин" : a < 172800 ? fmt.num(s / 3600, sig) + " ц" : a < 2 * YEAR * 86400 ? fmt.num(s / 86400, sig) + " хоног" : fmt.num(s / (YEAR * 86400), sig) + " жил"; };
const MASS3 = [[10, "10 M☉ — оддын масстай"], [4.3e6, "4.3 сая M☉ — Sgr A* (Сүүн замын төв)"], [6.5e9, "6.5 тэрбум M☉ — M87*"]];
const mname = (m) => (m >= 1e9 ? fmt.num(m / 1e9, 3) + " тэрбум" : m >= 1e6 ? fmt.num(m / 1e6, 3) + " сая" : fmt.num(m, 4));
// Kit-ийн линзэн зургийн (hi) дээр өөрийн объектыг гаргах: transparent + renderOrder ≥ 50; dt = false бол үргэлж дээр нь
const over = (o, ord = 60, dt = true) => { o.traverse((m) => { if (!m.material) return; for (const mt of Array.isArray(m.material) ? m.material : [m.material]) { mt.transparent = true; if (!dt) mt.depthTest = false; } m.renderOrder = ord; }); return o; };
const dot = (S, r, color, ord = 62) => { const m = new S.T.Mesh(new S.T.SphereGeometry(1, 20, 14), new S.T.MeshBasicMaterial({ color: S.col(color), transparent: true })); m.scale.setScalar(r); m.renderOrder = ord; S.root.add(m); return m; };
// урьдчилан зай авсан мөр (кадр бүр геометр үүсгэхгүй)
const trail = (S, n, color, op = 0.9, ord = 60) => {
  const T = S.T, g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const l = new T.Line(g, new T.LineBasicMaterial({ color: S.col(color), transparent: true, opacity: op, depthWrite: false })); l.frustumCulled = false; l.renderOrder = ord; S.root.add(l); let c = 0;
  return { l, a, n, count: () => c, push(x, y, z) { if (c >= n) return false; a[c * 3] = x; a[c * 3 + 1] = y; a[c * 3 + 2] = z; c++; g.setDrawRange(0, c); g.attributes.position.needsUpdate = true; return true; },
    clear() { c = 0; g.setDrawRange(0, 0); }, show(k) { g.setDrawRange(0, Math.max(0, Math.min(c, k | 0))); }, remove() { l.parent?.remove(l); g.dispose(); l.material.dispose(); } };
};
// Kit-ийн хар нүх (rₛ = 1 нэгж). hi горимд диск ягаан-цагаан болж цайрдаг тул gain-ийг бууруулж, дулаан өнгө өгөв.
const mkBH = (S, o = {}) => S.blackHole({ k: "bh", n: "Хар нүх", rs: 1, hot: "#ffe2b4", cool: "#ff4a10", gain: S.lo ? 0.6 : 0.85, steps: 200, ...o });
const diskOn = (S, b, on) => { if (b.u) b.u.uDisk.value = on ? 1 : 0; if (b.diskObj) b.diskObj.mesh.visible = !!on; S.V.wake(); };
const diskIn = (S, b, r) => { if (b.u) b.u.uIn.value = r; if (b.diskObj) b.diskObj.u.uIn.value = r; S.V.wake(); };
const diskU = (b) => (b.u ? b.u : b.diskObj ? b.diskObj.u : null);
// долгионы урт (нм) → өнгө (нэл улаан руу бүдгэрнэ)
const wlRGB = (nm) => { let r = 0, g = 0, b = 0; if (nm < 380) { r = 0.5; b = 1; } else if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
  const k = nm > 700 ? Math.max(0.1, Math.exp(-(nm - 700) / 1200)) : 1; return [r * k, g * k, b * k]; };
const band = (nm) => (nm < 0.01 ? "гамма" : nm < 10 ? "рентген" : nm < 380 ? "хэт ягаан" : nm < 750 ? "үзэгдэх гэрэл" : nm < 1e6 ? "нэл улаан" : "радио");
const wlf = (nm) => (nm < 0.1 ? fmt.num(nm * 1e3, 3) + " пм" : nm < 1e3 ? fmt.num(nm, 4) + " нм" : nm < 1e6 ? fmt.num(nm / 1e3, 3) + " мкм" : fmt.num(nm / 1e6, 3) + " мм");
// судалгааны хөлөг (17 эд анги): Y тэнхлэг — антенны чиглэл
function craft(S, s) {
  const h = S.hw, M = h.M, g = new S.T.Group(), add = (m, x, y, z, rx, rz) => { m.position.set(x, y, z); if (rx) m.rotation.x = rx; if (rz) m.rotation.z = rz; g.add(m); return m; };
  add(h.box(1, 1, 1, M.foil), 0, -0.5, 0); add(h.cyl(0.36, 0.5, M.white), 0, 0.5, 0);
  add(h.dish(0.62, 0.2, M.white), 0, 1.0, 0); add(h.cyl(0.02, 0.36, M.alu), 0, 1.02, 0); add(h.ball(0.06, M.dark), 0, 1.4, 0);
  for (const sx of [-1, 1]) { add(h.truss(0.5, 0.1, M.alu, 3), sx * 0.5, 0, 0, 0, -sx * Math.PI / 2); add(h.panel(1.5, 0.6, { cols: 5, rows: 2 }), sx * 1.75, 0, 0, -0.5); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(h.nozzle(0.03, 0.09, 0.14, M.nozzle), sx * 0.4, -0.5, sz * 0.4);
  add(h.cyl(0.11, 0.55, M.dark), 0.25, 0, 0.5, Math.PI / 2); add(h.box(0.3, 0.2, 0.3, h.paint("#c2410c", 0.6)), -0.25, 0.5, 0.3);
  add(h.cyl(0.012, 0.9, M.alu), -0.3, 0.5, -0.3); add(h.ball(0.05, h.paint("#e5e7eb", 0.4)), -0.3, 1.4, -0.3);
  g.scale.setScalar(s); S.root.add(g); return g;
}

/* ======================= m01 — Хар нүхний бүтэц (тойрог замын тогтвортой байдлын туршилт) =======================
   Шварцшильдийн геодези (rₛ = 1, c = 1, GM = ½), өөрийн цагаар: r″ = −1/(2r²) + L²/r³ − 3L²/(2r⁴), φ′ = L/r²
   Тойрог зам: L² = r²/(2r − 3); статик ажиглагчийн хэмжих хурд v = c·√(rₛ/(2(r − rₛ))); алсын ажиглагчийн үе T = 2π√(2r³)·rₛ/c */
MODES.m01 = { title: "Хар нүхний бүтэц", scene: { unit: RSM * 10, clock: { rate: 0, show: true }, sky: { mw: 0.6 } }, make(S, X) {
  const T = S.T, bh = mkBH(S, { disk: { in: 3, out: 12 } });
  const ZON = [[1, "#f87171", "Хаяа · 1 rₛ", Math.PI], [1.5, "#fbbf24", "Фотоны бөмбөрцөг · 1.5 rₛ", 0], [3, "#34d399", "Дотоод тогтвортой зам (ISCO) · 3 rₛ", 0]];
  const rings = ZON.map((z) => over(S.circle(z[0], { color: z[1], opacity: 0.95, n: 160 }), 62, false));
  const marks = ZON.map((z) => S.mark(new T.Vector3(z[0] * Math.sin(z[3]), 0, (z[0] === 3 ? 3.6 : z[0]) * Math.cos(z[3])), z[2], { color: z[1] }));
  const prev = over(S.circle(1, { color: "#7dd3fc", opacity: 0.55, n: 160 }), 61, false);
  const pp = new T.Vector3(6, 0, 0), pr = dot(S, 0.16, "#bae6fd", 64), gl = S.glow([0, 0, 0], { size: 1.3, color: "#7dd3fc", k: 0.9, fall: 3, order: 63 }), tr = trail(S, 3000, "#7dd3fc", 0.9, 62);
  pr.material.depthTest = false; S.target({ k: "probe", n: "Туршилтын биет", pos: pp, r: 0.5 });
  let run = null, rsM = RSM * 10, lastPlot = 0, kinds = {}; S.clock.text = () => (run ? "Биетийн цаг τ = " + tf(run.tau * rsM / CC) : "Биет хөөргөхөд бэлэн");
  const circ = (r) => ({ L: Math.sqrt(r * r / (2 * r - 3)), v: Math.sqrt(0.5 / (r - 1)), Tfar: TAU * Math.sqrt(2 * r * r * r) });
  const zone = (r) => (r < 1 ? "хаяаны дотор" : r < 1.5 ? "фотоны бөмбөрцгийн дотор" : r < 3 ? "тогтворгүй тойрог замын бүс" : "тогтвортой тойрог замын бүс");
  const place = (r, ph) => { pp.set(r * Math.cos(ph), 0, r * Math.sin(ph)); pr.position.copy(pp); gl.position.copy(pp); };
  const acc = (r, L2) => -0.5 / (r * r) + L2 / (r * r * r) - 1.5 * L2 / (r * r * r * r);
  function card() { const k = rsM / 1e3; S.card("<h5>" + mname(+X.p.M) + " M☉ хар нүх</h5><table><tr><td>Үйл явдлын хаяа rₛ</td><td>" + fmt.num(k, 4) + " км</td></tr><tr><td>Фотоны бөмбөрцөг</td><td>" + fmt.num(1.5 * k, 4) + " км</td></tr><tr><td>Сүүдрийн радиус 2.6 rₛ</td><td>" + fmt.num(2.598 * k, 4) + " км</td></tr><tr><td>Дотоод тогтвортой зам</td><td>" + fmt.num(3 * k, 4) + " км</td></tr><tr><td>Цагийн нэгж rₛ/c</td><td>" + tf(rsM / CC) + "</td></tr></table><small>Төвд нь сингуляр цэг (r = 0)</small>"); }
  function idle() { run = null; const r0 = +X.p.r0; prev.scale.setScalar(r0); prev.visible = true; place(r0, 0); tr.clear(); S.V.wake(); }
  function launch() {
    const r0 = +X.p.r0, c = circ(r0), vr = +X.p.kick; tr.clear(); X.plotClear(); lastPlot = -1; prev.visible = true;
    run = { r: r0, ph: 0, vr, L2: c.L * c.L, L: c.L, tau: 0, t: 0, r0, rmin: r0, rmax: r0, E: Math.sqrt((1 - 1 / r0) * (1 + c.L * c.L / (r0 * r0)) + vr * vr), k: (TAU * r0 * r0 / c.L) / 3.2, end: null, rec: false };
    place(r0, 0); X.step(1);
  }
  function finish(kind) {
    const c = circ(run.r0), txt = kind === "plunge" ? "Хаяанд унасан (τ = " + tf(run.tau * rsM / CC) + ")" : kind === "escape" ? "Холдон одсон" : kind === "stable" ? "Тогтвортой (" + n3(run.rmin) + "…" + n3(run.rmax) + " rₛ)" : "Сунасан боловч тогтвортой (" + n3(run.rmin) + "…" + n3(run.rmax) + " rₛ)";
    run.rec = true; if (kind === "plunge" || kind === "escape") run.end = kind; kinds[kind === "ecc" ? "stable" : kind] = 1;
    X.row([n3(run.r0), fmt.num(run.r0 * rsM / 1e3, 4), +c.v.toFixed(3), tf(c.Tfar * rsM / CC), txt]); X.step(2);
    const n = X.rows ? X.rows.length : 0; if (n >= 3) X.step(3);
    if (n >= 4 && kinds.stable && kinds.plunge) { X.step(4); X.result("Хар нүхний эргэн тойрон <b>давхарга бүтэцтэй</b>: r ≥ 3 rₛ-д тойрог зам тогтвортой (аккрецийн диск энд оршино), 1.5 rₛ … 3 rₛ-д өчүүхэн түлхэлтээр биет хаяа руу унана, 1.5 rₛ-д зөвхөн гэрэл тойрч чадна (фотоны бөмбөрцөг), rₛ-ээс дотогш юу ч буцаж гарахгүй. Иймээс дискийн дотоод ирмэг 3 rₛ дээр тасардаг."); }
  }
  return {
    goal: "Хар нүхийг тойрсон орон зай хэдэн <b>бүсэд</b> хуваагддагийг туршилтаар тогтооно: туршилтын биетийг янз бүрийн радиуст тойрог замд тавьж бага зэрэг түлхээд, зам нь тогтвортой үлдэх үү, хаяа руу унах уу гэдгийг ажиглана.",
    kit: ["Эргэдэггүй (Шварцшильдийн) хар нүх, аккрецийн диск", "Туршилтын биет ба тойрог замд оруулагч", "Радиал түлхэгч (±1% c)", "Бүсийн цагираг: хаяа, фотоны бөмбөрцөг, дотоод тогтвортой зам", "Зайн болон цагийн хэмжигч"],
    theory: "<b>Шварцшильдийн радиус:</b> rₛ = 2GM/c² = 2.95 км × (M / M☉). Энэ бөмбөрцөг гадаргуу бол <b>үйл явдлын хаяа</b>.<br><b>Фотоны бөмбөрцөг</b> 1.5 rₛ: гэрэл тойрог замаар эргэж чадах цорын ганц радиус.<br><b>Хамгийн дотоод тогтвортой тойрог зам (ISCO)</b> 3 rₛ: үүнээс дотогш тойрог зам тогтворгүй.<br>Тойрог замын хурд (тухайн цэгт зогсож буй ажиглагчид): v = c·√(rₛ / (2(r − rₛ))) — 3 rₛ-д 0.5c, 1.5 rₛ-д c.<br>Алсын ажиглагчийн хэмжих тойрох үе: T = 2π·√(r³/GM) (Кеплерийн хуультай ижил).",
    safety: "Эргэдэггүй, цэнэггүй хар нүхний яг шийдийг (Шварцшильдийн геодези) тоон аргаар бодсон. Биетийн хэмжээг томруулсан. Бүсийн цагиргуудыг хар нүхний «дотор» харагдуулахаар зурган дээр давхарлав; линзийн нөлөөгөөр хар нүхний сүүдэр 2.6 rₛ мэт том харагдана.",
    steps: ["Массыг сонгож, картаас rₛ болон бүсүүдийн бодит хэмжээг (км) унш.", "Эхлэх радиус r₀-г 6 rₛ-д тавьж «Тойрог замд оруулах»-ыг дар: биет хэдэн тойрог хийхийг ажигла.", "r₀-г 4, 3.2, 2.8, 2, 1.7 rₛ болгон давтаж, үр дүн бүрийг хүснэгтээс хар.", "Тогтвортой ба унасан замуудын хилийг ол (≈ 3 rₛ). Түлхэлтийг «гадагш» болгож 1.7 ба 2.5 rₛ-д юу болохыг харьцуул.", "Графикаас r(τ)-г шинжилж дүгнэлт гарга."],
    params: [{ k: "M", n: "Хар нүхний масс", opts: MASS3, v: 10 }, { k: "r0", n: "Эхлэх радиус r₀", u: "rₛ", min: 1.6, max: 12, step: 0.1, v: 6 },
      { k: "kick", n: "Радиал түлхэлт", opts: [[-0.01, "Дотогш 1% c"], [0, "Түлхэлтгүй"], [0.01, "Гадагш 1% c"]], v: -0.01 },
      { k: "layers", n: "Бүсийн цагираг", bool: true, v: true }, { k: "disk", n: "Аккрецийн диск", bool: true, v: true }],
    actions: [{ k: "go", n: "Тойрог замд оруулах", pri: true, icon: "play" }, { k: "stop", n: "Зогсоох", icon: "stop" }],
    chart: { x: "Өөрийн цаг τ, rₛ/c", y: "r / rₛ", type: "line", series: [{ n: "r(τ)", c: "#2563eb" }], lines: [{ y: 1, n: "хаяа", c: "#ef4444" }, { y: 1.5, n: "фотоны бөмбөрцөг", c: "#f59e0b" }, { y: 3, n: "ISCO", c: "#10b981" }] },
    cols: ["r₀ / rₛ", "r₀, км", "v / c", "T (алсаас)", "Үр дүн"],
    reset() { kinds = {}; rsM = RSM * (+X.p.M || 10); S.unit = rsM; card(); idle(); S.frame({ center: [0, 0, 0], w: 27, h: 13, dir: [0.12, 0.5, 1] }); },
    onParam(k, v) {
      if (k === "M") { rsM = RSM * +v; S.unit = rsM; card(); X.step(0); }
      else if (k === "r0" || k === "kick") idle();
      else if (k === "layers") { rings.forEach((r) => (r.visible = !!v)); marks.forEach((m) => m.show(!!v)); S.V.wake(); }
      else if (k === "disk") diskOn(S, bh, v);
    },
    onAction(k) { if (k === "go") launch(); else idle(); },
    tick(dt) {
      if (!run || run.end) return; let rem = Math.min(dt, 0.1) * run.k;
      while (rem > 1e-9 && !run.end) {
        const h = Math.min(rem, 0.004 * run.r * run.r, 0.2); rem -= h;
        run.vr += acc(run.r, run.L2) * h / 2; run.r += run.vr * h; if (run.r <= 1.004) { run.r = 1.004; finish("plunge"); break; }
        run.vr += acc(run.r, run.L2) * h / 2; run.ph += run.L / (run.r * run.r) * h; run.tau += h; run.t += run.E / (1 - 1 / run.r) * h;
        if (run.r < run.rmin) run.rmin = run.r; if (run.r > run.rmax) run.rmax = run.r;
        if (run.r > 40) { if (!run.rec) finish("escape"); else run.end = "escape"; break; }
        if (!run.rec && run.ph >= 2.5 * TAU && (run.rmax - run.rmin) / run.r0 < 0.6) finish("stable");
        if (!run.rec && run.ph >= 8 * TAU) finish("ecc");
      }
      place(run.r, run.ph);
      if (run.tau - lastPlot > run.k / 14) { lastPlot = run.tau; if (!tr.push(pp.x, pp.y, pp.z)) { tr.clear(); } if (!run.rec || run.end) X.plot(0, n3(run.tau, 4), n3(run.r, 4)); }
      if (run.end === "plunge") { X.plot(0, n3(run.tau, 4), 1); X.note("Биет үйл явдлын хаяаг давлаа — буцах замгүй."); }
    },
    read() { const r = run ? run.r : +X.p.r0, c = r > 1.5 ? circ(Math.max(r, 1.51)) : null;
      return [["Радиус r", fmt.num(r, 3), "rₛ"], ["Төвөөс зай", fmt.num(r * rsM / 1e3, 4), "км"], ["Бүс", zone(r)], ["Тойрог замын хурд", c ? fmt.num(Math.min(c.v, 1), 3) : "—", "c"], ["Биетийн цаг τ", run ? tf(run.tau * rsM / CC) : "—"], ["Алсын цаг t", run ? tf(run.t * rsM / CC) : "—"]]; },
    busy: () => !!run && !run.rec,
    snap: () => ({ k: Object.keys(kinds) }), load(s) { if (Array.isArray(s.k)) for (const q of s.k) if (q === "stable" || q === "plunge" || q === "escape") kinds[q] = 1; },
  };
} };

/* ======================= m02 — Үйл явдлын хаяа (улаан шилжилт ба цагийн удаашрал) =======================
   Зогсож буй хөлөг: 1 + z = Δt/Δτ = 1/√(1 − rₛ/r); чөлөөлөгдөх хурд v₂ = c·√(rₛ/r). Гэрлийн координатын хурд (радиал): dr/dt = c·(1 − rₛ/r).
   r₀-оос тайван байдлаас чөлөөт уналт: dr/dt = −(1 − 1/r)·√(1/r − 1/r₀)/√(1 − 1/r₀), dτ/dt = (1 − 1/r)/√(1 − 1/r₀);
   унаж буй эх үүсвэрийн шилжилт: 1 + z = (√(1 − 1/r₀) + √(1/r − 1/r₀)) / (1 − 1/r). */
MODES.m02 = { title: "Үйл явдлын хаяа", scene: { unit: RSM * 10, clock: { rate: 0, show: true }, sky: { mw: 0.6 }, sun: { pos: [400, 600, 900], r: 5 }, ambient: 0.06, nearMax: 0.05 }, make(S, X) {
  const T = S.T, RO = 30, SPD = 10, LAM = 500, TAU0 = 3, bh = mkBH(S, { disk: false });
  over(S.circle(1, { color: "#f87171", opacity: 0.95, n: 128 }), 62, false); over(S.circle(1, { color: "#f87171", opacity: 0.6, n: 128, normal: [0, 0, 1] }), 62, false);
  S.mark(new T.Vector3(0, -3.4, 0), "Үйл явдлын хаяа · r = rₛ", { color: "#fca5a5" });
  { const tk = [[1, 0, 0], [RO, 0, 0]]; for (const r of [2, 3, 5, 10, 15, 20, 25]) tk.push([r, -0.3, 0], [r, 0.3, 0]); over(S.line(tk, { color: "#64748b", opacity: 0.75, segments: true }), 55); for (const r of [2, 5, 10, 20]) S.mark(new T.Vector3(r, 1.0, 0), r + " rₛ", { color: "#94a3b8" }); }
  const probe = over(craft(S, 0.6), 64, false), station = over(craft(S, 0.9), 64); probe.rotation.z = -Math.PI / 2; station.rotation.z = Math.PI / 2; station.position.set(RO + 1.3, 0, 0);
  const ppos = new T.Vector3(2, 0, 0), pg = S.glow([0, 0, 0], { size: 1.6, color: "#22c55e", k: 0.8, fall: 3, order: 63 });
  S.target({ k: "probe", n: "Судалгааны хөлөг", pos: ppos, r: 0.6 }); S.target({ k: "st", n: "Алсын станц", pos: [RO + 1.3, 0, 0], r: 1.6 });
  const pmark = S.mark(() => mp.set(ppos.x, -1.5, 0), "Хөлөг"), mp = new T.Vector3(); S.mark(new T.Vector3(RO + 1.3, 2.6, 0), "Алсын станц");
  const pool = []; for (let i = 0; i < 22; i++) { const d = dot(S, 0.17, "#22c55e", 63); d.visible = false; pool.push({ d, on: false, r: 0, lam: LAM, z1: 1, tag: "", re: 0 }); }
  let mode = "hover", r = 4, r0 = 4, t = 0, tau = 0, next = 0, tau0 = TAU0, tagLeft = 0, meas = null, lastLam = LAM, lastZ1 = 1, rsM = RSM * 10, fcount = 0, mtxt = "";
  S.clock.text = () => "Алсын цаг t = " + tf(t * rsM / CC);
  const z1now = () => { if (mode === "hover") return 1 / Math.sqrt(1 - 1 / r); const f = Math.sqrt(1 - 1 / r0), u = Math.sqrt(Math.max(1 / r - 1 / r0, 0)); return (f + u) / (1 - 1 / r); };
  function emit() {
    const z1 = z1now(); if (z1 > 250) return; const p = pool.find((q) => !q.on); if (!p) return;
    p.on = true; p.r = Math.max(r, 1.0005) + 0.0005; p.lam = LAM * z1; p.z1 = z1; p.re = r; p.tag = mode === "fall" ? "f" : tagLeft > 0 ? "m" : ""; if (tagLeft > 0 && mode === "hover") tagLeft--;
    const c = wlRGB(p.lam); p.d.material.color.setRGB(c[0], c[1], c[2]); p.d.visible = true;
  }
  function arrive(p, over2) {
    p.on = false; p.d.visible = false; lastLam = p.lam; lastZ1 = p.z1; const ta = t - over2;
    if (p.tag === "m" && meas) { if (meas.n === 0) { meas.n = 1; meas.t1 = ta; } else { const ratio = (ta - meas.t1) / TAU0;
      X.row(["Зогсоо", n3(meas.r, 4), wlf(p.lam), n3(p.z1 - 1, 3), n3(ratio, 4), +Math.sqrt(1 / meas.r).toFixed(3)]); X.plot(0, n3(meas.r, 4), n3(p.z1, 4)); meas = null; X.step(1); done(); } }
    else if (p.tag === "f") { fcount++; X.plot(1, n3(p.re, 4), n3(p.z1, 4)); if (fcount % 3 === 1 || p.z1 > 20) X.row(["Уналт", n3(p.re, 4), wlf(p.lam), n3(p.z1 - 1, 3), n3(p.z1, 4), +Math.sqrt(1 / p.re).toFixed(3)]); X.step(3); done(); }
  }
  function done() { const n = X.rows ? X.rows.length : 0; if (n >= 3) X.step(2); if (n >= 6) { X.step(4); X.result("Хөлөг хаяанд ойртох тусам дохио нь <b>улайж</b>, алсын ажиглагчид цаг нь <b>удааширч</b> харагдана: 1 + z = Δt/Δτ = 1/√(1 − rₛ/r). r → rₛ үед энэ хязгааргүй өснө — алсаас харахад хөлөг хаяан дээр «хөлдөж», бүдгэрч алга болно. Харин хөлөг дээрх цагаар уналт богино, хязгаарлагдмал хугацаанд хаяаг давна. Хаяан дээр чөлөөлөгдөх хурд яг c-тэй тэнцэнэ."); } }
  function hover() { mode = "hover"; r = r0 = +X.p.r; tau = 0; next = 0; tau0 = TAU0; meas = null; tagLeft = 0; }
  function vis() { ppos.set(r, 0, 0); probe.position.copy(ppos); pg.position.copy(ppos); const z1 = Math.min(z1now(), 400), c = wlRGB(LAM * z1), u = pg.material.uniforms; u.uCol.value.setRGB(c[0], c[1], c[2]); u.uK.value = 0.9 / Math.sqrt(z1);
    const s = "Хөлөг · τ = " + tf(tau * rsM / CC, 2); if (s !== mtxt) { mtxt = s; pmark.set(s); } }
  return {
    goal: "<b>Үйл явдлын хаяа</b> гэж юу болохыг хэмжилтээр мэдэрнэ: судалгааны хөлгийг хар нүх рүү ойртуулж, түүний илгээсэн ногоон (500 нм) гэрлийн дохио алсын станцад ямар долгионы урттай, ямар хугацааны зайтай ирэхийг хэмжинэ. Дараа нь хөлгийг чөлөөтэй унагаж, алсаас юу харагдахыг ажиглана.",
    kit: ["Эргэдэггүй хар нүх (масс сонгоно)", "Судалгааны хөлөг: 500 нм лазер, атомын цаг, хөдөлгүүр", "Алсын станц: спектрометр ба цаг", "Радиал зайн шугам (rₛ-ээр)"],
    theory: "<b>rₛ = 2GM/c²</b>. Хаяан дээр чөлөөлөгдөх хурд v₂ = c·√(rₛ/r) нь гэрлийн хурдтай тэнцэнэ.<br><b>Таталцлын улаан шилжилт</b> (r-д зогсож буй эх үүсвэр): λ<sub>хүлээн авсан</sub>/λ<sub>илгээсэн</sub> = 1 + z = 1/√(1 − rₛ/r).<br><b>Цагийн удаашрал:</b> хөлгийн Δτ хугацаа алсын ажиглагчид Δt = Δτ/√(1 − rₛ/r) болж сунана.<br>Гэрэл гадагш «мөлхөнө»: алсын ажиглагчийн координатаар dr/dt = c·(1 − rₛ/r).<br><b>Чөлөөт уналт:</b> хөлгийн цагаар хаяанд хүрэх хугацаа τ ≈ (π/2)·r₀·√(r₀/rₛ)/c — төгсгөлөг; алсын цагаар — хязгааргүй.",
    safety: "Алсын станцыг зургийн тав тухад 30 rₛ-д зурсан боловч тооцоонд «хязгааргүй хол» гэж үзэв. Хөлгийн хэмжээг томруулсан. Бодит байдалд зогсож байхын тулд хөдөлгүүрийн хүч хаяанд ойртох тусам хязгааргүй өсөх ёстой; түрлэгийн хүчийг энд тооцоогүй («Хар нүхний таталцлын орон» лабораторийг үз).",
    steps: ["Хөлгийг 5 rₛ-д байрлуулж «Дохио хэмжих»-ийг дар: хоёр импульсийн ирэх зай ба долгионы уртыг станц хэмжинэ.", "r-ийг 3, 2, 1.5, 1.2, 1.05 rₛ болгон бууруулж хэмжилтээ давт.", "Графикаас 1 + z нь r → rₛ үед хэрхэн өсөхийг хар.", "«Чөлөөтэй унагах»-ыг дарж хөлгийн цаг ба алсын цагийг харьцуул; импульс бүр улам улайж, хожимдож ирнэ.", "Дүгнэлтээ унш: яагаад алсаас хэн ч хаяаг давж буйг харж чадахгүй вэ?"],
    params: [{ k: "M", n: "Хар нүхний масс", opts: MASS3, v: 10 }, { k: "r", n: "Хөлгийн байрлал r", u: "rₛ", min: 1.02, max: 12, step: 0.01, v: 4 }],
    actions: [{ k: "sig", n: "Дохио хэмжих", pri: true, icon: "zap" }, { k: "drop", n: "Чөлөөтэй унагах", icon: "drop" }, { k: "back", n: "Хөлгийг буцаах", icon: "reset" }],
    chart: { x: "Дохио илгээсэн радиус r / rₛ", y: "1 + z = λ хүлээн авсан / λ илгээсэн", type: "scatter", logy: true, series: [{ n: "зогсоо хөлөг", c: "#16a34a" }, { n: "унаж буй хөлөг", c: "#dc2626" }] },
    cols: ["Горим", "r / rₛ", "λ хүлээн авсан", "z", "Δt / Δτ", "v₂ / c"],
    reset() { rsM = RSM * (+X.p.M || 10); S.unit = rsM; t = 0; fcount = 0; lastLam = LAM; lastZ1 = 1; for (const p of pool) { p.on = false; p.d.visible = false; } hover(); vis(); S.frame({ center: [15, 0, 0], w: 40, h: 10, dir: [0.05, 0.3, 1] }); },
    onParam(k, v) { if (k === "M") { rsM = RSM * +v; S.unit = rsM; } else { hover(); vis(); X.step(0); } },
    onAction(k) {
      if (k === "sig") { if (mode !== "hover") hover(); meas = { r, n: 0, t1: 0 }; tagLeft = 2; next = tau; X.note("Хөлөг " + tf(TAU0 * rsM / CC) + " зайтай хоёр импульс илгээлээ — станц хүлээн авахыг хүлээнэ."); }
      else if (k === "drop") { hover(); mode = "fall"; r = r0 * (1 - 2e-3); tau0 = Math.PI / 2 * Math.pow(r0, 1.5) / 14; next = 0; fcount = 0; X.plotSet(1, []); X.note("Хөдөлгүүр унтарлаа: хөлөг чөлөөтэй унаж байна."); }
      else { hover(); vis(); }
    },
    tick(dt) {
      let rem = Math.min(dt, 0.1) * SPD;
      while (rem > 1e-9) {
        const h = Math.min(rem, 0.04); rem -= h; t += h;
        if (mode === "hover") tau += h * Math.sqrt(1 - 1 / r);
        else if (mode === "fall") { const f = Math.sqrt(1 - 1 / r0), u = Math.sqrt(Math.max(1 / r - 1 / r0, 0)), g = 1 - 1 / r; r = Math.max(1.0002, r - g * u / f * h); tau += g / f * h; if (z1now() > 250) { mode = "frozen"; X.note("Алсын станцаас харахад хөлөг хаяан дээр «хөлдөж» харанхуйллаа. Хөлгийн цаг τ = " + tf(tau * rsM / CC) + "-д зогссон мэт."); } }
        if (mode !== "frozen") while (tau >= next) { emit(); next += tau0; }
        for (const p of pool) if (p.on) { p.r += (1 - 1 / p.r) * h; if (p.r >= RO) arrive(p, (p.r - RO) / (1 - 1 / RO)); }
      }
      for (const p of pool) if (p.on) p.d.position.set(p.r, 0, 0);
      vis();
    },
    read() { const z1 = z1now();
      return [["Хөлгийн байрлал", fmt.num(r, 4), "rₛ"], ["Хаяа хүртэл", fmt.dist((r - 1) * rsM)], ["Цагийн явц dτ/dt", mode === "hover" ? fmt.num(Math.sqrt(1 - 1 / r), 3) : fmt.num((1 - 1 / r) / Math.sqrt(1 - 1 / r0), 3)], ["Сүүлд хүлээн авсан λ", wlf(lastLam) + " (" + band(lastLam) + ")"], ["Чөлөөлөгдөх хурд", fmt.num(Math.sqrt(1 / r), 3), "c"], ["Хөлгийн цаг τ", tf(tau * rsM / CC)], ["Одоо илгээж буй 1 + z", z1 > 250 ? "> 250" : fmt.num(z1, 4)]]; },
    busy: () => !!meas || mode === "fall",
    snap: () => ({ mode: mode === "fall" ? "fall" : "hover" }), load() {},
  };
} };

/* ======================= m03 — Хар нүхний таталцлын орон (хонхор, g, түрлэгийн хүч) =======================
   Фламмын параболоид (экваторын хавтгайн муруйлт): w(r) = 2·√(rₛ(r − rₛ)).
   Зогсож буй биеийн хурдатгал: g = GM/(r²·√(1 − rₛ/r)); түрлэгийн (сунгах) хурдатгал L урттай биед: Δa = 2GM·L/r³ = c²·L/(rₛ²·(r/rₛ)³). */
const M5 = [[10, "10 M☉ — оддын масстай", "#ef4444"], [1e3, "1 000 M☉ — завсрын масстай", "#f59e0b"], [1e4, "10 000 M☉ — завсрын масстай", "#10b981"], [4.3e6, "4.3 сая M☉ — Sgr A*", "#3b82f6"], [6.5e9, "6.5 тэрбум M☉ — M87*", "#8b5cf6"]];
MODES.m03 = { title: "Хар нүхний таталцлын орон", scene: { unit: RSM * 10, clock: { rate: 0, show: true }, sky: { mw: 0.55 } }, make(S, X) {
  const T = S.T, RM = 16, NB = 5, GLIM = 10, bh = mkBH(S, { disk: false });
  const wy = (r) => 2 * Math.sqrt(Math.max(r - 1, 0));
  { const seg = [], RR = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 14, 16];
    for (const r of RR) for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU, b = ((i + 1) / 72) * TAU, y = wy(r); seg.push([r * Math.cos(a), y, r * Math.sin(a)], [r * Math.cos(b), y, r * Math.sin(b)]); }
    for (let j = 0; j < 24; j++) { const a = (j / 24) * TAU; for (let i = 0; i < 40; i++) { const r1 = 1 + (RM - 1) * Math.pow(i / 40, 1.8), r2 = 1 + (RM - 1) * Math.pow((i + 1) / 40, 1.8); seg.push([r1 * Math.cos(a), wy(r1), r1 * Math.sin(a)], [r2 * Math.cos(a), wy(r2), r2 * Math.sin(a)]); } }
    over(S.line(seg, { color: "#4f7fc4", opacity: 0.5, segments: true }), 55); }
  over(S.circle(1, { color: "#f87171", opacity: 0.95, n: 128 }), 62, false); S.mark(new T.Vector3(-0.9, 0, 0.9), "Үйл явдлын хаяа", { color: "#fca5a5" });
  for (let j = 0; j < 6; j++) for (const r of [3, 5, 8, 12]) { const a = ((j + 0.5) / 6) * TAU, g = 1 / (r * r * Math.sqrt(1 - 1 / r)), len = Math.min(r - 1.3, 0.45 + 9 * Math.sqrt(g)), r2 = r - len;
    over(S.arrow([r * Math.cos(a), wy(r) + 0.05, r * Math.sin(a)], [r2 * Math.cos(a), wy(r2) + 0.05, r2 * Math.sin(a)], { color: "#fbbf24", width: 0.05, head: 4, opacity: 0.85 }).obj, 56); }
  const balls = []; for (let i = 0; i < NB; i++) balls.push(dot(S, 0.13, "#7dd3fc", 64)); const link = trail(S, NB, "#e2e8f0", 0.9, 63); for (let i = 0; i < NB; i++) link.push(0, 0, 0);
  const cpos = new T.Vector3(), lpos = new T.Vector3(), lab = S.mark(() => lpos, ""), thr = over(S.circle(1, { color: "#ef4444", opacity: 0.9, n: 128 }), 61, false), tpos = new T.Vector3(), tmark = S.mark(() => (thr.visible ? tpos : null), "10 g хязгаар", { color: "#fca5a5" });
  S.target({ k: "body", n: "Туршилтын бие", pos: cpos, r: 0.6 });
  let rsM = RSM * 10, r = 6, fall = null, broke = false, ltxt = "", mi = 0, masses = {}, PM = {};
  const put = (i, x, y) => { const m = PM[i] = PM[i] || new Map(); m.set(x, y); X.plotSet(i, [...m].sort((a, b) => a[0] - b[0])); };   // Δa(r) нь r-ийн функц: масс бүрийн цэгийг r-ээр эрэмбэлнэ (хэмжилт + уналт нэг муруй, зигзаггүй)
  S.clock.text = () => (fall ? "Биеийн цаг τ = " + tf(fall.tau * rsM / CC) : "rₛ = " + fmt.dist(rsM));
  const gAt = (rr) => CC * CC / (2 * rsM) / (rr * rr * Math.sqrt(Math.max(1 - 1 / rr, 1e-9))), tid = (rr) => CC * CC * (+X.p.L || 2) / (rsM * rsM * rr * rr * rr), rbreak = () => Math.cbrt(CC * CC * (+X.p.L || 2) / (rsM * rsM * GLIM * G0));
  function setup() { rsM = RSM * (+X.p.M || 10); S.unit = rsM; mi = Math.max(0, M5.findIndex((m) => m[0] === +X.p.M)); const rb = rbreak(); thr.visible = rb > 1.02 && rb < RM; if (thr.visible) { thr.scale.setScalar(rb); thr.position.y = wy(rb); tpos.set(0, wy(rb), rb); }
    S.card("<h5>" + mname(+X.p.M) + " M☉ хар нүх</h5><table><tr><td>rₛ</td><td>" + fmt.dist(rsM) + "</td></tr><tr><td>Хаяан дээрх Δa (" + (+X.p.L || 2) + " м)</td><td>" + fmt.sci(tid(1) / G0, 3) + " g</td></tr><tr><td>10 g хязгаарын радиус</td><td>" + (rb > 1 ? fmt.num(rb, 3) + " rₛ" : "хаяаны дотор") + "</td></tr></table><small>" + (rb > 1 ? "Бие хаяанд хүрэхээс өмнө сунаж тасарна" : "Хаяаг бүтнээрээ давна") + "</small>"); }
  function vis() {
    const da = tid(r) / G0, st = broke ? 3.2 : 1 + 0.32 * Math.log10(1 + da), y = wy(r) + 0.3, sl = r > 1.001 ? 1 / Math.sqrt(r - 1) : 30, n = Math.hypot(1, sl), dx = 1 / n, dy = sl / n, col = broke ? 0xf87171 : da > GLIM ? 0xfbbf24 : 0x7dd3fc;
    cpos.set(r, y, 0); lpos.set(r, y + 0.9, 0);
    for (let i = 0; i < NB; i++) { const o = (i - (NB - 1) / 2) * 0.24 * st, b = balls[i]; b.position.set(r + dx * o, y + dy * o, 0); b.material.color.setHex(col); b.scale.set(0.13, 0.13, 0.13 / Math.sqrt(st)); link.a[i * 3] = b.position.x; link.a[i * 3 + 1] = b.position.y; link.a[i * 3 + 2] = 0; }
    link.l.geometry.attributes.position.needsUpdate = true; link.l.visible = !broke;
    const s = "Δa = " + (da >= 1e4 || da < 1e-3 ? fmt.sci(da, 2) : fmt.num(da, 3)) + " g"; if (s !== ltxt) { ltxt = s; lab.set(s); }
  }
  const status = (rr) => (tid(rr) / G0 > GLIM ? (broke || fall ? "Задарсан («спагетти»)" : "Тэсвэрлэх хязгаар давсан") : tid(rr) / G0 > 1 ? "Мэдрэгдэхүйц сунгалт" : "Аюулгүй");
  function rec(rr, tag) { const da = tid(rr) / G0; X.row([mname(+X.p.M), tag || n3(rr, 4), fmt.num(rr * rsM / 1e3, 4), fmt.sci(gAt(Math.max(rr, 1.0005)), 3), da >= 1e4 || da < 1e-3 ? fmt.sci(da, 3) : fmt.num(da, 3), status(rr)]); put(mi, n3(rr, 4), +da.toPrecision(4)); masses[mi] = 1;
    const n = X.rows ? X.rows.length : 0; if (n >= 2) X.step(1); if (Object.keys(masses).length >= 2) X.step(3);
    if (n >= 5 && Object.keys(masses).length >= 3) { X.step(4); X.result("Хар нүхний ойролцоо хамгийн аюултай нь таталцал өөрөө биш, түүний <b>зөрүү</b> буюу түрлэгийн хүч: Δa = 2GM·L/r³. Хаяан дээр Δa ∝ 1/M² тул <b>жижиг</b> хар нүх илүү «хэрцгий»: 10 M☉-ийн хаяанд хүрэхээс олон мянган км өмнө бие утас шиг сунаж тасарна («спагеттижилт»), харин M87* шиг аварга хар нүхний хаяаг юу ч мэдрэлгүй давна. Хонхрын хэлбэр w(r) = 2√(rₛ(r − rₛ)) бүх масст ижил — зөвхөн масштаб өөр."); } }
  return {
    goal: "Хар нүхний <b>таталцлын орныг</b> хэмжинэ: орон-цагийн хонхор дээр туршилтын биеийг байрлуулж чөлөөт уналтын хурдатгал g ба биеийг сунгах <b>түрлэгийн хурдатгал</b> Δa-г масс, зайнаас хамааруулан тодорхойлно. Аль хар нүхэнд унах нь «зөөлөн» бэ?",
    kit: ["Хар нүх (5 өөр масс)", "Орон-цагийн муруйлтын тор (Фламмын параболоид)", "Туршилтын бие: 5 ачаа, хооронд нь динамометр", "Таталцлын хурдатгалын сумнууд", "10 g хязгаарын цагираг"],
    theory: "Зогсож буй биед үйлчлэх хурдатгал: <b>g = GM / (r²·√(1 − rₛ/r))</b> — хаяанд хязгааргүй болно.<br><b>Түрлэгийн хурдатгал</b> (L урттай биеийн хоёр үзүүрийн зөрүү): <b>Δa = 2GM·L / r³</b>. Хажуу талаас GM·L/r³-ээр шахна.<br>Хаяан дээр (r = rₛ): Δa = c²·L / rₛ² ∝ 1/M² — масс их байх тусам бага.<br>Хүний бие ойролцоогоор 10 g сунгалтыг тэсвэрлэнэ.<br>Хонхор: экваторын хавтгайн муруйлт w(r) = 2·√(rₛ(r − rₛ)).",
    safety: "Хонхор нь орон зайн муруйлтыг дүрслэх загвар (биет «нүх» биш). Биеийн хэмжээ, сунгалтыг харагдахуйцаар томруулж, сунгалтыг логарифм масштабаар зурсан. Тоон утгууд бодит томьёогоор.",
    steps: ["Массыг 10 M☉ болгож биеийг 16 → 2 rₛ хүртэл ойртуулан Δa хэрхэн өсөхийг ажигла.", "Хэд хэдэн зайд «Хэмжих»-ийг дарж g ба Δa-г бүртгэ.", "«Унагах»-ыг дарж бие хаяа хүртэл унах явцад Δa-ийн муруйг графикт зур.", "Массыг 1 000 M☉, Sgr A*, M87* болгон сольж давт: 10 g хязгаарын улаан цагираг хаашаа шилжих вэ?", "Аль хар нүхний хаяаг амьд давж болохыг дүгнэ."],
    params: [{ k: "M", n: "Хар нүхний масс", opts: M5.map((m) => [m[0], m[1]]), v: 10 }, { k: "r", n: "Биеийн байрлал r", u: "rₛ", min: 1.05, max: 16, step: 0.05, v: 6 }, { k: "L", n: "Биеийн урт", opts: [[2, "Сансрын нисгэгч · 2 м"], [100, "Сансрын хөлөг · 100 м"]], v: 2 }],
    actions: [{ k: "rec", n: "Хэмжих", pri: true, icon: "plus" }, { k: "drop", n: "Унагах", icon: "drop" }],
    chart: { x: "r / rₛ", y: "Түрлэгийн хурдатгал Δa, g", type: "both", logy: true, series: M5.map((m) => ({ n: mname(m[0]) + " M☉", c: m[2] })), lines: [{ y: GLIM, n: "тэсвэрлэх хязгаар ≈ 10 g", c: "#ef4444" }] },
    cols: ["M, M☉", "r / rₛ", "r, км", "g, м/с²", "Δa, g", "Төлөв"],
    reset() { masses = {}; PM = {}; fall = null; broke = false; r = +X.p.r || 6; setup(); vis(); S.frame({ center: [0, 3.2, 0], w: 36, h: 15, dir: [0.2, 0.5, 1] }); },
    onParam(k, v) { fall = null; broke = false; r = +X.p.r; if (k === "M" || k === "L") { setup(); X.step(3); } else X.step(0); vis(); },
    onAction(k) {
      if (k === "rec") { if (fall) return; rec(r); return; }
      const r0 = +X.p.r; fall = { r0, tau: 0, k: Math.PI / 2 * Math.pow(r0, 1.5) / 5, lastR: r0 }; r = r0 * (1 - 1e-3); broke = false; X.step(2);
    },
    tick(dt) {
      if (!fall) return; let rem = Math.min(dt, 0.1) * fall.k;
      while (rem > 1e-9) { const h = Math.min(rem, 0.01 * r * r); rem -= h; r -= Math.sqrt(Math.max(1 / r - 1 / fall.r0, 1e-7)) * h; fall.tau += h; if (r <= 1) { r = 1; break; } }
      if (!broke && tid(r) / G0 > GLIM) broke = true;
      if (fall.lastR - r > 0.06 * r || r <= 1) { fall.lastR = r; put(mi, n3(r, 4), +(tid(r) / G0).toPrecision(4)); }
      if (r <= 1) { const tau = fall.tau; rec(1, "1 (хаяа)"); X.note((broke ? "Бие хаяанд хүрэхээс өмнө задарлаа. " : "Бие хаяаг бүтнээрээ давлаа. ") + "Уналтын хугацаа (биеийн цагаар): " + tf(tau * rsM / CC)); fall = null; broke = false; r = +X.p.r; }
      vis();
    },
    read() { const da = tid(r), u = fall ? Math.sqrt(Math.max(1 / r - 1 / fall.r0, 0) / (1 - 1 / fall.r0)) : 0;
      return [["Төвөөс зай", fmt.dist(r * rsM)], ["g (зогсож буй биед)", r > 1.001 ? fmt.sci(gAt(r) / G0, 3) : "∞", "g₀"], ["Сунгах Δa", da / G0 >= 1e4 || da / G0 < 1e-3 ? fmt.sci(da / G0, 3) : fmt.num(da / G0, 3), "g₀"], ["Хажуугийн шахалт", fmt.sci(da / 2, 3), "м/с²"], ["Уналтын хурд", fall ? fmt.num(Math.min(u, 1), 3) : "0", "c"], ["Төлөв", status(r)]]; },
    busy: () => !!fall, snap: () => ({ r }), load() {},
  };
} };

/* ======================= m04 — Аккрецийн диск (нимгэн дискийн температур, гэрэлтэлт) =======================
   Шакура–Сюняевын нимгэн диск: T⁴(r) = 3GMṀ/(8πσr³)·(1 − √(r_in/r)), r_in = 3 rₛ; η = 1 − √(8/9) = 5.72%; L = ṁ·L_Edd, L_Edd = 1.257×10³¹ Вт·(M/M☉);
   Ṁ = L/(η c²); Вин: λ_max = 2.898×10⁻³ м·К / T; Кеплерийн хурд v = c·√(rₛ/2r). */
const ETA0 = 1 - Math.sqrt(8 / 9);
MODES.m04 = { title: "Аккрецийн диск", scene: { unit: RSM * 10, clock: { rate: 0, show: true }, sky: { mw: 0.5 } }, make(S, X) {
  const T = S.T, RIN = 3, ROUT = 30, bh = mkBH(S, { disk: { in: RIN, out: ROUT }, ro: 44, gain: S.lo ? 2.0 : 1.0 });
  const ring = over(S.circle(1, { color: "#67e8f9", opacity: 0.95, n: 200 }), 62, false), bp = new T.Vector3(), blob = dot(S, 0.22, "#ffffff", 64), bg = S.glow([0, 0, 0], { size: 2.2, color: "#a5f3fc", k: 1, fall: 3, order: 63 }), bm = S.mark(() => bp, "Пирометр");
  blob.material.depthTest = false; S.target({ k: "pyro", n: "Пирометр (хэмжих цэг)", pos: bp, r: 1 }); over(S.circle(RIN, { color: "#34d399", opacity: 0.8, n: 128 }), 61, false); S.mark(new T.Vector3(-5.5, 0, 0), "Дотоод ирмэг · 3 rₛ", { color: "#6ee7b7" });
  let rsM = RSM * 10, ph = 0, tsim = 0, scan = null, r = 6, mtxt = "", seen = {}, prevPts = [];
  const Mk = () => +X.p.M * C.Msun, Lum = () => +X.p.mdot * LEDD * +X.p.M, Mdot = () => Lum() / (ETA0 * CC * CC);
  const Tat = (rr) => Math.pow(Math.max(3 * C.G * Mk() * Mdot() / (8 * Math.PI * C.sigma * Math.pow(rr * rsM, 3)) * (1 - Math.sqrt(RIN / rr)), 0), 0.25);
  const lamOf = (Tk) => (C.wien || 2.897772e-3) / Math.max(Tk, 1e-9) * 1e9;
  function setup() {
    rsM = RSM * +X.p.M; S.unit = rsM; const u = diskU(bh), Tp = Tat(RIN * 49 / 36), To = Tat(ROUT * 0.8), h = SP.tempRGB(Tp), c = SP.tempRGB(Math.max(To, 1500));
    if (u) { u.uHot.value.setRGB(h[0], h[1], h[2]); u.uCool.value.setRGB(c[0], c[1], c[2]); } S.V.wake();
    S.card("<h5>" + mname(+X.p.M) + " M☉ · ṁ = " + X.p.mdot + " L<sub>Эдд</sub></h5><table><tr><td>Гэрэлтэлт L</td><td>" + fmt.sci(Lum() / C.Lsun, 3) + " L☉</td></tr><tr><td>Шингээх хурд Ṁ</td><td>" + fmt.sci(Mdot() * YEAR * 86400 / C.Msun, 3) + " M☉/жил</td></tr><tr><td>Хамгийн халуун T</td><td>" + fmt.sci(Tp, 3) + " K</td></tr><tr><td>Оргил цацраг</td><td>" + band(lamOf(Tp)) + "</td></tr></table><small>Массын 5.7% нь гэрэл болно (цөмийн нийлэгжилт: 0.7%)</small>");
  }
  function vis() { ring.scale.setScalar(r); bp.set(r * Math.cos(ph), 0.05, r * Math.sin(ph)); blob.position.copy(bp); bg.position.copy(bp); const s = "T = " + fmt.sci(Tat(r), 3) + " K"; if (s !== mtxt) { mtxt = s; bm.set(s); } }
  function rec(rr) { const Tk = Tat(rr), lam = lamOf(Tk); X.row([mname(+X.p.M), X.p.mdot, n3(rr, 3), fmt.sci(Tk, 3), wlf(lam), band(lam), +Math.sqrt(0.5 / rr).toFixed(3)]); seen[X.p.M + "/" + X.p.mdot] = 1;
    const n = X.rows ? X.rows.length : 0; if (n >= 3) X.step(1); if (Object.keys(seen).length >= 2) X.step(3);
    if (n >= 5 && Object.keys(seen).length >= 2) { X.step(4); X.result("Аккрецийн диск бол орчлонгийн хамгийн үр ашигтай «зуух»: унаж буй бодисын массын ≈ 5.7% нь цацраг болно. Температур дотоод ирмэгээс бага зэрэг гадна (≈ 4 rₛ) оргилдоо хүрч, гадагшаа <b>T ∝ r<sup>−3/4</sup></b> хуулиар буурна. Ижил ṁ-тэй үед <b>T ∝ M<sup>−1/4</sup></b>: оддын масстай хар нүхний диск сая-сая K (рентген), квазарын диск хэдэн арван мянган K (хэт ягаан, үзэгдэх гэрэл) байдаг."); } }
  const viewTo = (v, sec = 1.2) => { if (v === "edge") S.view({ pos: [0, 2.2, 46], target: [0, 0, 0] }, sec); else if (v === "near") S.view({ pos: [6, 1.6, 9], target: [0, 0, 0] }, sec); else S.frame({ center: [0, 0, 0], w: 66, h: 30, dir: [0.1, 0.62, 1] }, sec); };
  S.clock.text = () => "Өнгөрсөн: " + tf(tsim * rsM / CC);
  return {
    goal: "Хар нүх өөрөө гэрэлтдэггүй — гэрэлтдэг нь түүн рүү унаж буй хийн <b>аккрецийн диск</b>. Дискийн температур радиусаар хэрхэн өөрчлөгдөхийг пирометрээр хэмжиж, масс ба шингээх хурд нь дискийн өнгө, гэрэлтэлтийг хэрхэн тодорхойлохыг судална.",
    kit: ["Хар нүх ба аккрецийн диск (3 … 30 rₛ)", "Пирометр (хэмжих цэг дискийн хийтэй хамт эргэнэ)", "Спектрометр: оргил долгионы урт (Вины хууль)", "Радиусын шүүрдэгч"],
    theory: "Хий тойрог замаар эргэхдээ үрэлтээр халж, аажмаар дотогш шилжинэ.<br><b>Нимгэн дискийн температур:</b> T⁴ = 3GMṀ / (8πσr³) · (1 − √(r<sub>дот</sub>/r)), r<sub>дот</sub> = 3 rₛ.<br><b>Гэрэлтэлт:</b> L = η·Ṁ·c², η = 5.7% (эргэдэггүй хар нүх). <b>Эддингтоны хязгаар:</b> L<sub>Эдд</sub> = 1.26×10³¹ Вт × (M/M☉) — үүнээс дээш цацрагийн даралт хийг түлхэн гаргана.<br><b>Вины хууль:</b> λ<sub>max</sub> = 2.898 мм·K / T.<br><b>Кеплерийн хурд:</b> v = c·√(rₛ / 2r) — 3 rₛ-д 0.41c.",
    safety: "Диск нимгэн, оптик зузаан, тогтвортой гэж үзсэн (Шакура–Сюняевын загвар). Өнгийг хар биеийн цацрагаар үзүүлсэн; 40 000 K-ээс халуун хий хүний нүдэнд ижил цэнхэр-цагаан харагдана. Цагийг хурдасгасан.",
    steps: ["Пирометрийн радиусыг 3.5 → 30 rₛ өөрчилж T(r)-г ажигла; «Хэмжих»-ээр 3-аас доошгүй цэг бүртгэ.", "«Радиусаар шүүрдэх»-ийг дарж T(r)-ийн бүтэн муруйг графикт зур; оргил хаана байна вэ?", "Харагдацыг «Хажуугаас» болгож линзийн нөлөөгөөр дискний ар тал дээш нугарч харагдахыг ажигла.", "Массыг 10 M☉-ээс 10⁸ M☉ болгож дискийн өнгө, оргил цацрагийн муж хэрхэн өөрчлөгдөхийг бүртгэ.", "Шингээх хурд ṁ-г өөрчилж гэрэлтэлт ба температурт үзүүлэх нөлөөг дүгнэ."],
    params: [{ k: "M", n: "Хар нүхний масс", opts: [[10, "10 M☉ — рентген хос од"], [1e3, "1 000 M☉"], [1e6, "1 сая M☉ — идэвхтэй галактик"], [1e8, "100 сая M☉ — квазар"], [6.5e9, "6.5 тэрбум M☉ — M87*"]], v: 10 },
      { k: "mdot", n: "Шингээх хурд ṁ (L / L Эдд)", opts: [[0.01, "0.01"], [0.1, "0.1"], [0.5, "0.5"], [1, "1 (Эддингтоны хязгаар)"]], v: 0.1 },
      { k: "r", n: "Пирометрийн радиус", u: "rₛ", min: 3.1, max: 30, step: 0.1, v: 6 }, { k: "view", n: "Харагдац", opts: [["top", "Дээрээс"], ["edge", "Хажуугаас (линзийн нөлөө)"], ["near", "Дотоод ирмэгт ойроос"]], v: "top" }],
    actions: [{ k: "rec", n: "Хэмжих", pri: true, icon: "plus" }, { k: "scan", n: "Радиусаар шүүрдэх", icon: "play" }],
    chart: { x: "r / rₛ", y: "Температур T, K", type: "line", logy: true, series: [{ n: "T(r) шүүрдэлт", c: "#e11d48" }, { n: "өмнөх шүүрдэлт", c: "#94a3b8" }] },
    cols: ["M, M☉", "ṁ", "r / rₛ", "T, K", "λ max", "Муж", "v / c"],
    reset() { seen = {}; scan = null; ph = 0; tsim = 0; prevPts = []; r = +X.p.r || 6; setup(); vis(); viewTo("top", 0); },
    onParam(k, v) { if (k === "view") { viewTo(v); X.step(2); return; } if (k === "r") { scan = null; r = +v; X.step(0); } else setup(); vis(); },
    onAction(k) { if (k === "rec") { rec(r); return; } X.plotSet(1, prevPts.slice()); X.plotSet(0, []); prevPts = []; scan = { r: 3.05, last: 0 }; },
    tick(dt) {
      const d = Math.min(dt, 0.1), per = TAU * Math.sqrt(2 * r * r * r), k = per / 5; ph += Math.sqrt(0.5 / (r * r * r)) * k * d; tsim += k * d;
      if (scan) { scan.r += d * 4.5 * Math.max(0.35, scan.r / 12); r = Math.min(scan.r, ROUT); if (r - scan.last > 0.25 || r >= ROUT) { scan.last = r; const pt = [n3(r, 4), +Tat(r).toPrecision(4)]; prevPts.push(pt); X.plot(0, pt[0], pt[1]); }
        if (r >= ROUT) { scan = null; r = +X.p.r; X.step(1); X.note("Шүүрдэлт дууслаа: температурын оргил ≈ " + n3(RIN * 49 / 36, 3) + " rₛ-д байна."); } }
      vis();
    },
    read() { const Tk = Tat(r), lam = lamOf(Tk), v = Math.sqrt(0.5 / r);
      return [["Температур T(r)", fmt.sci(Tk, 3), "K"], ["Оргил долгионы урт", wlf(lam) + " (" + band(lam) + ")"], ["Кеплерийн хурд", fmt.num(v, 3) + " c = " + fmt.num(v * CC / 1e3, 4), "км/с"], ["Тойрох үе (алсаас)", tf(TAU * Math.sqrt(2 * r * r * r) * rsM / CC)], ["Дискийн гэрэлтэлт", fmt.sci(Lum(), 3), "Вт"]]; },
    busy: () => !!scan, snap: () => ({ r }), load() {},
  };
} };

/* ======================= m05 — Хар нүхний сүүдэр (гэрлийн цацрагийн мөр, баригдах хил) =======================
   Фотоны геодези (rₛ = 1): p″ = −(3/2)·h²·p/r⁵, h = |p × v| = b (онилох зай). Баригдах хил b_c = (3√3/2)·rₛ = 2.598 rₛ → сүүдрийн диаметр 5.196 rₛ.
   Сул оронд хазайлт α = 2rₛ/b (Эйнштейн). M87*: M = 6.5×10⁹ M☉, D = 16.8 Мпк (EHT 2019: 42 ± 3 мкас); Sgr A*: M = 4.30×10⁶ M☉, D = 8.28 кпк (EHT 2022: 51.8 ± 2.3 мкас). */
const SHOBJ = { m87: ["M87*", 6.5e9, 16.8e6, 42], sgr: ["Sgr A*", 4.297e6, 8277, 51.8] };
MODES.m05 = { title: "Хар нүхний сүүдэр", scene: { unit: RSM * 6.5e9, clock: false, sky: { mw: 0.6 } }, make(S, X) {
  const T = S.T, X0 = -26, bh = mkBH(S, { disk: { in: 3, out: 11 }, tilt: 0 });
  over(S.circle(1, { color: "#f87171", opacity: 0.95, n: 128 }), 62, false); over(S.circle(1.5, { color: "#fbbf24", opacity: 0.8, n: 128 }), 62, false);
  S.mark(new T.Vector3(0, 0, -1), "Хаяа 1 rₛ", { color: "#fca5a5" }); S.mark(new T.Vector3(0, 0, 1.5), "Фотоны бөмбөрцөг 1.5 rₛ", { color: "#fcd34d" });
  over(S.line([[X0, 0, -11], [X0, 0, 11]], { color: "#94a3b8", opacity: 0.8 }), 56); over(S.line([[X0, 0, 0], [28, 0, 0]], { color: "#475569", opacity: 0.5 }), 54); S.mark(new T.Vector3(X0, 0, -12), "Гэрлийн эх үүсвэр", { color: "#cbd5e1" });
  const src = dot(S, 0.3, "#fde68a", 64), sp = new T.Vector3(X0, 0, 4), bmk = S.mark(() => sp, "b"); S.target({ k: "src", n: "Гэрлийн эх үүсвэр", pos: sp, r: 2 });
  let rays = [], anim = [], capMax = 0, escMin = Infinity, rsM = RSM * 6.5e9, btxt = "";
  function trace(b) {
    let px = X0, pz = b, vx = 1, vz = 0, ang = 0, rmin = 1e9, cap = false; const h2 = b * b, pts = [px, pz];
    const ax = (x, z) => { const r2 = x * x + z * z; return -1.5 * h2 / (r2 * r2 * Math.sqrt(r2)); };
    for (let i = 0; i < 9000; i++) {
      const r = Math.hypot(px, pz); if (r < rmin) rmin = r; if (r <= 1.0) { cap = true; break; } if (r > 30 && px * vx + pz * vz > 0) break;
      const h = clamp(0.03 * (r - 0.8), 0.004, 0.5), k1 = ax(px, pz), hx = vx + k1 * px * h / 2, hz = vz + k1 * pz * h / 2; px += hx * h; pz += hz * h;   // velocity-Verlet
      const k2 = ax(px, pz), nx = hx + k2 * px * h / 2, nz = hz + k2 * pz * h / 2; ang += Math.atan2(vx * nz - vz * nx, vx * nx + vz * nz); vx = nx; vz = nz; if ((i & 1) === 0) pts.push(px, pz);
    }
    pts.push(px, pz); return { b, pts, cap, defl: Math.abs(ang) * R2D, rmin };
  }
  function fire(b, silent) {
    const q = trace(b), n = q.pts.length / 2, tr = trail(S, n, q.cap ? "#f87171" : "#fde047", silent ? 0.55 : 0.95, 61); for (let i = 0; i < n; i++) tr.push(q.pts[i * 2], 0, q.pts[i * 2 + 1]); tr.show(0); rays.push(tr); anim.push({ tr, n, k: 0, q, silent });
    if (rays.length > 70) rays.shift().remove();
  }
  function land(a) {
    const q = a.q, ab = Math.abs(q.b); if (q.cap) capMax = Math.max(capMax, ab); else { escMin = Math.min(escMin, ab); X.plot(0, n3(ab, 4), +q.defl.toFixed(1)); }
    if (a.silent) return; X.row([n3(q.b, 4), q.cap ? "Баригдсан" : q.defl > 180 ? "Тойрч гарсан" : "Хазайсан", q.cap ? "—" : +q.defl.toFixed(1), q.cap ? "< 1" : +q.rmin.toFixed(2)]); X.step(1);
    if (capMax > 0 && escMin < Infinity) X.step(2);
  }
  function setup() { const o = SHOBJ[X.p.obj] || SHOBJ.m87; rsM = RSM * o[1]; S.unit = rsM; const th = 2 * 2.598 * rsM / (o[2] * C.PC) * R2D * 3600e6;
    S.card("<h5>" + o[0] + "</h5><table><tr><td>Масс</td><td>" + mname(o[1]) + " M☉</td></tr><tr><td>Зай</td><td>" + fmt.num(o[2] / 1e3, 4) + " кпк</td></tr><tr><td>rₛ</td><td>" + fmt.dist(rsM) + "</td></tr><tr><td>Таамагласан сүүдэр</td><td>" + fmt.num(th, 3) + " мкас</td></tr><tr><td>EHT хэмжсэн</td><td>" + o[3] + " мкас</td></tr></table><small>1 мкас = Саран дээрх жүржийг Дэлхийгээс харах өнцөг</small>"); return th; }
  const viewTo = (v, sec = 1.2) => { src.visible = v !== "scope"; bmk.show(v !== "scope"); if (v === "scope") S.view({ pos: [X0 - 12, 3.2, 0], target: [0, 0, 0] }, sec); else S.frame({ center: [-1, 0, 0], w: 56, h: 23, dir: [0, 1, 0.42] }, sec); };
  const weak = []; for (let b = 2.7; b <= 12.01; b += 0.3) weak.push([n3(b, 3), +(2 / b * R2D).toFixed(2)]);
  return {
    goal: "2019 онд Event Horizon Telescope анх удаа хар нүхний <b>сүүдрийг</b> зурагласан. Сүүдэр яагаад үйл явдлын хаяанаас 2.6 дахин том байдгийг гэрлийн цацрагуудыг өөрөө харваж тогтооно: ямар <b>онилох зай b</b>-тэй гэрэл баригдаж, ямар нь хазайгаад гарах вэ?",
    kit: ["Хар нүх (M87* эсвэл Sgr A*)", "Параллель гэрлийн эх үүсвэр, онилох зайн шугам", "Цацрагийн мөр бүртгэгч", "Хазайлтын өнцөг хэмжигч", "Дуран (ажиглагчийн харагдац)"],
    theory: "Гэрэл таталцлын оронд нугарна. Сул оронд хазайлт <b>α = 2rₛ/b</b> (радиан) — Эйнштейний 1915 оны таамаг.<br>Хар нүхэнд ойртох тусам хазайлт огцом өсөж, <b>b<sub>c</sub> = (3√3/2)·rₛ ≈ 2.60 rₛ</b> үед гэрэл фотоны бөмбөрцөг (1.5 rₛ) дээр хязгааргүй олон тойрно. b &lt; b<sub>c</sub> бол гэрэл хаяанд унана.<br>Иймээс алсын ажиглагч <b>2·b<sub>c</sub> = 5.2 rₛ</b> диаметртэй харанхуй дугуй — <b>сүүдэр</b> харна.<br>Өнцгөн хэмжээ: θ = 2·b<sub>c</sub> / D.",
    safety: "Эргэдэггүй хар нүхний яг геодезийг тоон аргаар бодсон; цацрагууд экваторын хавтгайд явна. Эргэдэг хар нүхний сүүдэр бага зэрэг хазгай, нэг тал нь хавтгайдуу байдаг. Цацрагийн мөрийг линзэн зургийн дээр давхарлан зурсан.",
    steps: ["Онилох зай b = 8 rₛ-ээр «Гэрэл харвах»: цацраг бага зэрэг хазайна. Хазайлтын өнцгийг хүснэгтээс унш.", "b-г 5, 4, 3, 2.8 болгон бууруул: хазайлт хэрхэн өсөж байна вэ? 2rₛ/b муруйтай харьцуул.", "b = 2.5, 2 үед цацраг баригдана. Баригдах ба гарах хоёрын хилийг 0.05 rₛ нарийвчлалтай ол.", "«Сүүдрийг зураглах»-аар олон цацраг зэрэг харваж харанхуй бүсийг хар; «Сүүдрийг тооцох»-оор өнцгөн хэмжээг гарга.", "Харагдацыг «Дурангаар» болгож дисктэй хар нүхний сүүдрийг шууд хар."],
    params: [{ k: "obj", n: "Хар нүх", opts: [["m87", "M87* (Охин ордын галактик)"], ["sgr", "Sgr A* (Сүүн замын төв)"]], v: "m87" }, { k: "b", n: "Онилох зай b", u: "rₛ", min: 0.5, max: 10, step: 0.05, v: 4 },
      { k: "disk", n: "Аккрецийн диск", bool: true, v: false }, { k: "view", n: "Харагдац", opts: [["top", "Дээрээс (цацрагийн мөр)"], ["scope", "Дурангаар (ажиглагч)"]], v: "top" }],
    actions: [{ k: "fire", n: "Гэрэл харвах", pri: true, icon: "zap" }, { k: "fan", n: "Сүүдрийг зураглах", icon: "play" }, { k: "calc", n: "Сүүдрийг тооцох", icon: "check" }, { k: "clear", n: "Мөрийг арилгах", icon: "reset" }],
    chart: { x: "Онилох зай b / rₛ", y: "Хазайлтын өнцөг, °", type: "scatter", yr: [0, 400], series: [{ n: "хэмжилт", c: "#eab308" }, { n: "сул орон: 2rₛ/b", c: "#64748b" }], lines: [{ x: 2.598, n: "b c", c: "#ef4444" }] },
    cols: ["b / rₛ", "Үр дүн", "Хазайлт, °", "Хамгийн ойр r / rₛ"],
    reset() { for (const t of rays) t.remove(); rays = []; anim = []; capMax = 0; escMin = Infinity; setup(); diskOn(S, bh, !!X.p.disk); sp.z = +X.p.b || 4; src.position.copy(sp); X.plotSet(1, weak); viewTo("top", 0); fire(9, true); fire(-9, true); },
    onParam(k, v) { if (k === "obj") setup(); else if (k === "disk") diskOn(S, bh, v); else if (k === "view") { viewTo(v); if (v === "scope") { X.setParam("disk", true); diskOn(S, bh, true); X.step(4); } } else { sp.z = +v; src.position.copy(sp); S.V.wake(); } },
    onAction(k) {
      if (k === "fire") { fire(+X.p.b); X.step(0); }
      else if (k === "fan") { for (let b = -9; b <= 9.01; b += 0.6) fire(+b.toFixed(2) || 0.02, true); X.step(3); }
      else if (k === "clear") { for (const t of rays) t.remove(); rays = []; anim = []; }
      else { if (!(capMax > 0 && escMin < Infinity)) { X.note("Эхлээд баригдсан ба гарсан цацрагийг тус бүр дор хаяж нэгийг бүртгэ."); return; }
        const bc = (capMax + escMin) / 2, er = (escMin - capMax) / 2, o = SHOBJ[X.p.obj] || SHOBJ.m87, th = 2 * bc * rsM / (o[2] * C.PC) * R2D * 3600e6; X.step(3);
        X.result("Таны хэмжилтээр баригдах хил <b>b<sub>c</sub> = " + fmt.num(bc, 3) + " ± " + fmt.num(Math.max(er, 0.01), 2) + " rₛ</b> (онол: 2.598 rₛ). Сүүдрийн диаметр 2·b<sub>c</sub> = " + fmt.num(2 * bc, 3) + " rₛ = " + fmt.dist(2 * bc * rsM) + ". " + o[0] + "-ийн зайнаас энэ нь <b>" + fmt.num(th, 3) + " мкас</b> өнцгөөр харагдана — EHT-ийн хэмжсэн " + o[3] + " мкас-тай тохирч байна. Сүүдэр хаяанаас том байгаа нь хаяаны ойролцоогоор өнгөрсөн гэрэл ч мөн баригддагийнх.");
      }
    },
    tick(dt) { if (!anim.length) return; const d = Math.min(dt, 0.1); for (let i = anim.length - 1; i >= 0; i--) { const a = anim[i]; a.k += d * Math.max(260, a.n / 1.6); a.tr.show(a.k); if (a.k >= a.n) { anim.splice(i, 1); land(a); } } },
    read() { const b = +X.p.b, s = "b = " + b + " rₛ"; if (s !== btxt) { btxt = s; bmk.set(s); }
      return [["Онилох зай b", fmt.num(b, 3), "rₛ"], ["Сул орны таамаг 2rₛ/b", fmt.num(2 / b * R2D, 3), "°"], ["Баригдсан хамгийн их b", capMax > 0 ? fmt.num(capMax, 3) : "—", "rₛ"], ["Гарсан хамгийн бага b", escMin < Infinity ? fmt.num(escMin, 3) : "—", "rₛ"], ["Харвасан цацраг", rays.length]]; },
    busy: () => anim.length > 0, snap: () => ({ c: capMax, e: Number.isFinite(escMin) ? escMin : 0 }), load(s) { if (Number.isFinite(s.c) && s.c > 0) capMax = s.c; if (Number.isFinite(s.e) && s.e > 0) escMin = s.e; },
  };
} };

/* ======================= m06 — Оддын масстай хар нүх (рентген хос од: радиал хурдны муруй → массын функц) =======================
   Өгөгдөл: Cyg X-1 — Miller-Jones et al. 2021 (Science 371); V404 Cyg — Casares & Jonker 2014, Khargharia 2010; A0620-00 — Cantrell et al. 2010, Neilsen 2008;
   GRO J1655-40 — Greene, Bailyn & Orosz 2001.  [нэр, дагуул одны нэр, P хоног, M_хар нүх, M_од (M☉), i °, T_од K, γ км/с, зай кпк]
   K = (2πG/P)^(1/3)·M₁·sin i/(M₁+M₂)^(2/3);  массын функц f = P·K³/(2πG) = (M₁·sin i)³/(M₁+M₂)²;  Рошийн хөндий — Эгглтон 1983. */
const XRB = {
  cyg: ["Cygnus X-1", "HDE 226868 (O9.7 хэт аварга)", 5.599829, 21.2, 40.6, 27.5, 31000, -5.1, 2.22],
  v404: ["V404 Cygni", "K3 дэд аварга од", 6.4714, 9.0, 0.7, 67, 4300, -0.4, 2.39],
  a0620: ["A0620-00", "K5 одой од", 0.323014, 6.6, 0.40, 51, 4400, 8.5, 1.06],
  gro: ["GRO J1655-40", "F6 дэд аварга од", 2.62168, 6.3, 2.4, 70.2, 6300, -141.9, 3.2],
};
const roche = (q) => { const q3 = Math.cbrt(q); return 0.49 * q3 * q3 / (0.6 * q3 * q3 + Math.log(1 + q3)); };
MODES.m06 = { title: "Оддын масстай хар нүх", scene: { unit: 1e9, clock: { rate: 0, show: true }, sky: { mw: 0.55 }, ambient: 0.03 }, make(S, X) {
  const T = S.T, HA = 656.281, NS = S.lo ? 26 : 44;
  const star = S.star({ k: "don", n: "Дагуул од", r: 5, temp: 31000, spots: 0.15 });
  let bh = null, dk = null, d = null, a = 30, a1 = 0, a2 = 0, Ktrue = 0, th = 0, tDay = 0, meas = null, Tm = 0, vels = [], los = null, fitted = false, lastV = null, orbS = null, orbB = null;
  const stream = S.puffs({ n: NS, gain: 0.16, at: () => ({ p: [0, 0, 0], s: 1, c: [1, 0.72, 0.45], a: 0.5 }) }), jit = []; { const rn = SP.rng(77); for (let i = 0; i < NS; i++) jit.push([SP.gauss(rn), SP.gauss(rn), SP.gauss(rn)]); }
  const ev = new T.Vector3(), tmp = new T.Vector3(), lm = S.mark(() => tmp, "Дэлхий рүү (ажиглагч)", { color: "#93c5fd" });
  S.clock.text = () => "Хугацаа: " + fmt.num(tDay, 4) + " хоног · фаз " + (((th / TAU) % 1 + 1) % 1).toFixed(3);
  function build() {
    d = XRB[X.p.sys] || XRB.cyg; const P = d[2] * 86400, M1 = d[3], M2 = d[4], inc = d[5] * D2R;
    a = Math.cbrt(C.G * (M1 + M2) * C.Msun * P * P / (4 * Math.PI * Math.PI)) / 1e9; a1 = a * M1 / (M1 + M2); a2 = a * M2 / (M1 + M2);       // a1 — одны, a2 — хар нүхний тойрог замын радиус
    Ktrue = Math.cbrt(TAU * C.G / P) * M1 * C.Msun * Math.sin(inc) / Math.pow((M1 + M2) * C.Msun, 2 / 3) / 1e3;
    const rl2 = roche(M2 / M1) * a, rl1 = roche(M1 / M2) * a, rsU = RSM * M1 / 1e9;
    star.setR(rl2 * (X.p.sys === "cyg" ? 0.96 : 0.99)); star.setTemp(d[6]); S.rename(star, d[1]);
    if (bh) bh.remove(); bh = S.blackHole({ k: "bh", n: "Хар нүх (" + d[0] + ")", rs: rsU, disk: false }); dk = S.disk({ in: rl1 * 0.035, out: rl1 * 0.5, hot: "#ffdcae", cool: "#ff5212", gain: 0.75, parent: bh }); dk.rout = rl1 * 0.5;
    for (const o of [orbS, orbB]) o?.remove(); orbS = S.orbit({ at: (u) => [-a1 * Math.cos(u * TAU), 0, a1 * Math.sin(u * TAU)], color: "#93c5fd", opacity: 0.5, n: 128 }); orbB = S.orbit({ at: (u) => [a2 * Math.cos(u * TAU), 0, -a2 * Math.sin(u * TAU)], color: "#fca5a5", opacity: 0.5, n: 128 });
    ev.set(0, Math.cos(inc), Math.sin(inc)); if (!los) los = S.arrow([0, 0, 0], [0, 1, 0], { color: "#60a5fa" }); los.set(tmp.copy(ev).multiplyScalar(a * 0.34), ev.clone().multiplyScalar(a * 0.62)); los.mat.opacity = 0.8; tmp.copy(ev).multiplyScalar(a * 0.68);
    th = 4.0; tDay = 0; meas = null; Tm = 0; vels = []; fitted = false; lastV = null; place();
    S.frame({ center: [0, a * 0.08, 0], w: a * 2.9, h: a * 1.6, dir: [0.1, 0.42, 1] }, 0);
    card();
  }
  function card(res) { S.card("<h5>" + esc(d[0]) + "</h5><table><tr><td>Одны масс M₂</td><td>" + d[4] + " M☉</td></tr><tr><td>Хазайлт i</td><td>" + d[5] + "°</td></tr><tr><td>Үе P</td><td>" + (Tm ? fmt.num(Tm, 4) + " хоног" : "?") + "</td></tr><tr><td>Зай</td><td>" + d[8] + " кпк</td></tr><tr><td>Хамтрагчийн масс</td><td>" + (res ? "<b>" + fmt.num(res, 3) + " M☉</b>" : "? M☉") + "</td></tr></table><small>" + (res ? (res > 3 ? "3 M☉-ээс хүнд → нейтрон од байж чадахгүй → хар нүх" : "3 M☉-ээс хөнгөн — нейтрон од байж болно") : "v<sub>r</sub>(фаз) ба T-г хэмжиж массыг ол") + "</small>"); }
  function place() {
    const c = Math.cos(th), s = Math.sin(th); star.pos.set(-a1 * c, 0, a1 * s); bh.pos.set(a2 * c, 0, -a2 * s); star.spin(th);
    // хийн урсгал: L1 цэгээс дискийн ирмэг рүү (эргэдэг тооллын системд тогтмол хэлбэртэй)
    const xl = -a1 + a * (0.5 + 0.227 * Math.log10(d[4] / d[3])) , xe = a2 - dk.rout * 0.75, ze = dk.rout * 0.66;
    for (let i = 0; i < NS; i++) { const u = (i + 0.5) / NS, x = lerp(xl, xe, u), z = ze * u * u + Math.sin(Math.PI * u) * a * 0.03, j = jit[i], w = a * 0.012 * (1.6 - u);
      stream.set(i, { p: [x * c + z * s + j[0] * w, j[1] * w, -x * s + z * c + j[2] * w], s: a * 0.032 * (1.5 - 0.7 * u), a: 0.4 }); }
    stream.commit();
  }
  const vr = () => d[7] - Ktrue * Math.cos(th);      // одны радиал хурд (эерэг — холдож байна): одны хурд = −a₁ω·u′, ажиглагчийн чиглэл (0, cos i, sin i)
  function solve(f, M2, inc) { let lo = 0, hi = 1e4; const si = Math.sin(inc); for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (Math.pow(m * si, 3) / ((m + M2) * (m + M2)) < f) lo = m; else hi = m; } return (lo + hi) / 2; }
  return {
    goal: "Хар нүх харагдахгүй — тэгвэл түүнийг яаж «жинлэх» вэ? Рентген хос одны <b>харагдах дагуул од</b> үл үзэгдэх хамтрагчаа тойрон эргэхэд спектрийн шугам нь Доплерийн шилжилтээр хэлбэлзэнэ. Радиал хурдны муруйг хэмжиж, хамтрагчийн массыг тооцоод нейтрон одны дээд хязгаар (≈ 3 M☉)-аас хүнд эсэхийг шалгана.",
    kit: ["Рентген хос од (4 бодит систем, бодит масштаб)", "Спектрометр: Hα шугам (656.281 нм), ±2% алдаатай", "Секунд хэмжигч (тойрох үе)", "Тооцоолуур: массын функц f(M)", "Лавлах: одны масс M₂ (спектрийн ангиас), хазайлт i (гэрлийн муруйгаас)"],
    theory: "<b>Доплерийн шилжилт:</b> v<sub>r</sub> = c·(λ − λ₀)/λ₀. Тойрог замд v<sub>r</sub> = γ + K·sin(2π·фаз).<br><b>Массын функц:</b> f(M) = P·K³ / (2πG) = (M₁·sin i)³ / (M₁ + M₂)² — зөвхөн хэмжигдэх P, K-аас гарна; хамтрагчийн массын <b>доод хязгаар</b>.<br>M₂ ба i мэдэгдвэл M₁-ийг бодож олно.<br>Нейтрон одны масс ≈ 3 M☉-ээс хэтэрч чадахгүй (Толмен–Оппенгеймер–Волковын хязгаар). Үл үзэгдэх, авсаархан, 3 M☉-ээс хүнд бие → <b>хар нүх</b>.<br>Од Рошийн хөндийгөө дүүргэж, хий L1 цэгээр урсан аккрецийн диск үүсгэнэ — рентген цацрагийн эх үүсвэр.",
    safety: "Тойрог замыг тойрог гэж үзсэн. Дискийг харагдахуйцаар зурсан (дотоод ирмэгийг томруулсан); хар нүх өөрөө энэ масштабт цэг (rₛ ≈ 20–60 км). Одны нулимс хэлбэрийн гажилтыг зураагүй. Cyg X-1-д бодисын ихэнх нь одны салхиар дамждаг.",
    steps: ["Системийг сонгож, од ба хар нүх ерөнхий массын төвөө тойрохыг ажигла. Цэнхэр сум — Дэлхий рүү чиглэл.", "Тойргийн янз бүрийн фазад «Спектр авах»-ыг 8-аас доошгүй удаа дарж v<sub>r</sub>-ийг бүртгэ.", "«Үе T хэмжих»-ээр нэг бүтэн тойролтын хугацааг хэмж.", "«Масс тооцох»-ыг дарж K, f(M), хар нүхний массыг гарга.", "Өөр системд давтаж, бүгд 3 M☉-ээс хүнд эсэхийг шалга."],
    params: [{ k: "sys", n: "Систем", opts: Object.keys(XRB).map((k) => [k, XRB[k][0]]), v: "cyg" }, { k: "speed", n: "Нэг тойролтын хугацаа", opts: [[6, "6 с"], [12, "12 с"], [30, "30 с"], [0, "Зогсоох"]], v: 6 }],
    actions: [{ k: "spec", n: "Спектр авах", pri: true, icon: "plus" }, { k: "t", n: "Үе T хэмжих", icon: "timer" }, { k: "mass", n: "Масс тооцох", icon: "check" }],
    chart: { x: "Тойрог замын фаз", y: "Радиал хурд v r, км/с", type: "scatter", xr: [0, 1], series: [{ n: "хэмжилт", c: "#2563eb" }, { n: "тохируулсан синус", c: "#e11d48" }] },
    cols: ["Фаз", "λ (Hα), нм", "v r, км/с"],
    reset() { build(); },
    onParam(k) { if (k === "sys") { X.clearRows(); X.plotClear(); build(); X.step(0); } },
    onAction(k) {
      if (k === "spec") { const ph = ((th / TAU) % 1 + 1) % 1, v = vr() + SP.gauss(S.rnd) * (0.02 * Ktrue + 1), lam = HA * (1 + v / (CC / 1e3)); lastV = v; vels.push([ph, v]);
        X.row([+ph.toFixed(3), +lam.toFixed(4), +v.toFixed(1)]); X.plot(0, +ph.toFixed(3), +v.toFixed(1)); if (vels.length >= 8) X.step(1); return; }
      if (k === "t") { if (!+X.p.speed) { X.note("Эхлээд цагийг явуул."); return; } meas = { th0: th, t0: tDay }; X.note("Од эхний байрлалдаа эргэж ирэхийг хүлээж байна…"); return; }
      if (vels.length < 6) { X.note("Дор хаяж 6 фазад спектр ав (одоо " + vels.length + ")."); return; } if (!Tm) { X.note("Эхлээд «Үе T хэмжих»-ээр тойрох үеийг хэмж."); return; }
      // хамгийн бага квадратын арга: v = γ + A·cos(2πφ) + B·sin(2πφ)
      let n = vels.length, sc = 0, ss = 0, scc = 0, sss = 0, scs = 0, sv = 0, svc = 0, svs = 0; for (const [p, v] of vels) { const c = Math.cos(TAU * p), s = Math.sin(TAU * p); sc += c; ss += s; scc += c * c; sss += s * s; scs += c * s; sv += v; svc += v * c; svs += v * s; }
      const m = [[n, sc, ss, sv], [sc, scc, scs, svc], [ss, scs, sss, svs]]; for (let i = 0; i < 3; i++) { let p = i; for (let j = i + 1; j < 3; j++) if (Math.abs(m[j][i]) > Math.abs(m[p][i])) p = j; [m[i], m[p]] = [m[p], m[i]]; if (Math.abs(m[i][i]) < 1e-9) { X.note("Фазууд хэт ойрхон байна — тойргийн өөр хэсгүүдэд спектр ав."); return; } for (let j = 0; j < 3; j++) if (j !== i) { const f = m[j][i] / m[i][i]; for (let q = i; q < 4; q++) m[j][q] -= f * m[i][q]; } }
      const g0 = m[0][3] / m[0][0], A = m[1][3] / m[1][1], Bc = m[2][3] / m[2][2], K = Math.hypot(A, Bc), f = Tm * 86400 * Math.pow(K * 1e3, 3) / (TAU * C.G) / C.Msun, M1 = solve(f, d[4], d[5] * D2R);
      const fit = []; for (let i = 0; i <= 50; i++) { const p = i / 50; fit.push([p, +(g0 + A * Math.cos(TAU * p) + Bc * Math.sin(TAU * p)).toFixed(1)]); } X.plotSet(1, fit); fitted = true; card(M1); X.step(3);
      X.result("<b>" + esc(d[0]) + ":</b> K = " + fmt.num(K, 3) + " км/с, T = " + fmt.num(Tm, 4) + " хоног → массын функц f(M) = <b>" + fmt.num(f, 3) + " M☉</b>. M₂ = " + d[4] + " M☉, i = " + d[5] + "° гэвэл үл үзэгдэх хамтрагчийн масс <b>M₁ = " + fmt.num(M1, 3) + " M☉</b> (нийтлэгдсэн утга: " + d[3] + " M☉). " + (M1 > 3 ? "Энэ нь нейтрон одны дээд хязгаар ≈ 3 M☉-ээс хүнд тул <b>хар нүх</b> мөн." : "Энэ нь 3 M☉-ээс бага гарлаа — хэмжилтээ нягтал."));
      if (M1 > 3) X.step(4);
    },
    tick(dt) {
      const sp = +X.p.speed; if (!sp || !d) return; const dth = Math.min(dt, 0.1) / sp * TAU; th += dth; tDay += dth / TAU * d[2]; place();
      if (meas && th - meas.th0 >= TAU) { const ov = (th - meas.th0 - TAU) / TAU * d[2]; Tm = (tDay - meas.t0 - ov) * (1 + SP.gauss(S.rnd) * 0.002); meas = null; X.step(2); X.note("T = " + fmt.num(Tm, 4) + " хоног"); if (!fitted) card(); }
    },
    read() { const v = d ? vr() : 0;
      return [["Фаз", (((th / TAU) % 1 + 1) % 1).toFixed(3)], ["Сүүлийн хэмжилт v r", lastV == null ? "—" : fmt.num(lastV, 4), "км/с"], ["Hα шилжилт Δλ", lastV == null ? "—" : fmt.num(HA * lastV / (CC / 1e3), 3), "нм"], ["T (хэмжсэн)", Tm ? fmt.num(Tm, 4) + " хоног" : meas ? "хэмжиж байна…" : "—"], ["Хоёр биеийн зай a", fmt.num(a, 3), "сая км"], ["Одны байрлал", v > d[7] + 0.3 * Ktrue ? "холдож байна (улаан шилжилт)" : v < d[7] - 0.3 * Ktrue ? "ойртож байна (хөх шилжилт)" : "хөндлөн хөдөлж байна"]]; },
    busy: () => !!meas, snap: () => ({ th }), load(s) { if (Number.isFinite(s.th)) { th = s.th; place(); } },
  };
} };

/* ======================= m07 — Хэт их масстай хар нүх (Sgr A*-ийг S-оддын тойрог замаар жинлэх) =======================
   Тойрог замын элементүүд: Gillessen et al. 2017 (ApJ 837, 30) — [нэр, a ″, e, i °, Ω °, ω °, t_P он]; R₀ = 8.32 кпк, M = 4.28×10⁶ M☉.
   Үеийг Кеплерийн хуулиар M-ээс тооцсон (хоорондоо нийцтэй байлгахын тулд; нийтлэгдсэн үеэс ≤ 2% зөрнө). Тэнгэрийн хавтгай = XZ; ажиглагч +Y талд. */
const R0PC = 8320, MSGR = 4.28e6;
const SST = [["S2", 0.1255, 0.8839, 134.18, 226.94, 65.51, 2002.33], ["S55", 0.1078, 0.7209, 150.1, 325.5, 331.5, 2009.34], ["S38", 0.1416, 0.8201, 171.1, 101.06, 17.99, 2003.19], ["S13", 0.2641, 0.425, 24.7, 74.5, 245.2, 2004.86],
  ["S14", 0.2863, 0.9761, 100.59, 226.38, 334.59, 2000.12], ["S12", 0.2987, 0.8883, 33.56, 230.1, 317.9, 1995.59], ["S4", 0.357, 0.3905, 80.33, 258.84, 290.8, 1957.4], ["S8", 0.4047, 0.8031, 74.37, 315.43, 346.7, 1983.64], ["S1", 0.595, 0.556, 119.14, 342.04, 122.3, 2001.8]];
MODES.m07 = { title: "Хэт их масстай хар нүх", scene: { unit: C.AU, clock: { jd: SP.jdOf(2016, 1, 1), rate: 600, show: true }, sky: { mw: 0.8 }, sun: false, ambient: 0.04 }, make(S, X) {
  const T = S.T, bh = S.blackHole({ k: "sgr", n: "Sgr A*", rs: RSM * MSGR / C.AU, disk: { in: 3, out: 14 }, hot: "#ffe2b4", cool: "#ff4a10", gain: S.lo ? 2 : 0.85 });
  S.glow([0, 0, 0], { size: 60, color: "#ffb070", k: 0.5, fall: 3 });
  const tv = new T.Vector3(), stars = SST.map((d, i) => { const el = { a: d[1] * R0PC, e: d[2], i: d[3] * D2R, node: d[4] * D2R, w: d[5] * D2R }, P = Math.sqrt(Math.pow(el.a, 3) / MSGR);
    const st = { d, el, P, E: 0, M: 0, k: d[0] }; st.pos = (E, out) => { const p = SP.orbitPoint(el, E); return out.set(p[0], p[2], -p[1]); };
    st.b = S.star({ k: d[0], n: d[0], r: 5, temp: 21000 + (i % 4) * 2500, light: false, corona: false, gain: 1.1 });
    st.orb = S.orbit({ at: (u) => st.pos(u * TAU, new T.Vector3()), anchor: () => st.E / TAU, color: "#7f9cc4", opacity: 0.4, trail: 0.5, n: 220 }); return st; });
  let sel = stars[0], aM = 0, TMs = 0, meas = null, ruler = null, results = {}, lastJd = S.clock.jd, rtxt = "";
  const rp = new T.Vector3(), ra = new T.Vector3(), rmid = new T.Vector3(), rmark = S.mark(() => (ruler && ruler.visible ? rmid : null), "", { color: "#fde68a" });
  const yearOf = (jd) => 2000 + (jd - C.J2000) / YEAR;
  function place(jd) { const y = yearOf(jd); for (const st of stars) { st.M = TAU * (y - st.d[6]) / st.P; st.E = SP.keplerE(((st.M % TAU) + TAU) % TAU, st.el.e); st.pos(st.E, st.b.pos); } }
  function pick() {
    sel = stars.find((s) => s.k === X.p.star) || stars[0]; aM = 0; TMs = 0; meas = null; if (ruler) ruler.visible = false;
    for (const st of stars) { st.orb.u.uOp.value = st === sel ? 1 : 0.3; st.orb.u.uCol.value.set(st === sel ? 0xffd166 : 0x7f9cc4); }
    S.clock.rate = sel.P * YEAR / 7; lastJd = S.clock.jd; const R = sel.el.a * (1 + sel.el.e); sel.pos(Math.PI, tv);
    S.frame({ center: [tv.x * 0.45, tv.y * 0.45, tv.z * 0.45], w: R * 2.1, h: R * 1.5, dir: [0.12, 1, 0.5] }, 1.0);
    S.card("<h5>" + sel.k + " од</h5><table><tr><td>Хазгай төв e</td><td>" + sel.el.e + "</td></tr><tr><td>Төвд ойртсон он</td><td>" + sel.d[6] + "</td></tr><tr><td>Хамгийн бага зай</td><td>" + fmt.num(sel.el.a * (1 - sel.el.e), 3) + " а.н.</td></tr><tr><td>Төвийн биеийн масс</td><td>? M☉</td></tr></table><small>1″ = " + fmt.num(R0PC, 4) + " а.н. (зай R₀ = 8.32 кпк)</small>");
  }
  const vAt = (st) => { st.pos(st.E, tv); const r = tv.length(); return [29.7847 * Math.sqrt(MSGR * Math.max(2 / r - 1 / st.el.a, 0)), r]; };
  function tryRow() {
    if (!aM || !TMs || results[sel.k]) return; const M = Math.pow(aM, 3) / (TMs * TMs), vp = TAU * aM * C.AU / (TMs * YEAR * 86400) / 1e3 * Math.sqrt((1 + sel.el.e) / (1 - sel.el.e)); results[sel.k] = M;
    X.row([sel.k, +(aM / R0PC).toFixed(4), Math.round(aM), +TMs.toFixed(2), +(M / 1e6).toFixed(3), Math.round(vp)]); X.plot(0, +(TMs * TMs).toPrecision(4), +(Math.pow(aM, 3) / 1e6).toPrecision(4)); X.step(3);
    const ks = Object.keys(results); if (ks.length >= 3) { const mean = ks.reduce((s, k) => s + results[k], 0) / ks.length; X.step(4);
      X.result("Гурав ба түүнээс олон одны хувьд a³/T² ижил гарч байна (графикийн шулууны налуу): төвд <b>M ≈ " + fmt.num(mean / 1e6, 3) + " сая M☉</b> масстай ганц бие бий. S2 од түүнд ердөө ≈ 120 а.н. хүртэл ойртдог тул энэ бүх масс Нарны аймгаас жижиг эзлэхүүнд багтсан — ийм нягт, харанхуй биет зөвхөн <b>хэт их масстай хар нүх</b> байж чадна (rₛ = " + fmt.num(RSM * mean / C.AU, 2) + " а.н.). Энэ хэмжилтээр Р. Генцель, А. Гез нар 2020 оны Нобелийн шагнал хүртсэн."); }
  }
  return {
    goal: "Сүүн замын төвд (Нумын ордны чигт, 27 000 гэрлийн жилийн зайд) одод үл үзэгдэх ямар нэг зүйлийг асар хурдтай тойрч байна. <b>S-оддын тойрог замын хэмжээ a ба тойрох үе T</b>-г хэмжиж, Кеплерийн 3-р хуулиар төвийн биет Sgr A*-ийн массыг тодорхойлно.",
    kit: ["Галактикийн төв: Sgr A* ба 9 S-од (бодит тойрог замын элементүүд)", "Нэл улаан туяаны дуран, адаптив оптик (өнцгийн хэмжилт ±0.5%)", "Он тооллын цаг (хурдасгасан)", "Тооцоолуур: M = a³ / T²"],
    theory: "Од бүр Sgr A*-ийг нэг фокуст нь байрлуулсан эллипсээр тойрно (Кеплерийн 1-р хууль).<br><b>Кеплерийн 3-р хууль:</b> M = a³ / T² (M — Нарны массаар, a — а.н., T — жил).<br>Тэнгэрт өнцөг θ (″)-г хэмжээд зайгаар үржүүлнэ: a [а.н.] = θ [″] × R₀ [пк], R₀ = 8 320 пк.<br>Төвд ойртох үеийн хурд: v = √(GM(2/r − 1/a)) — S2 од 2018 оны 5-р сард 7 650 км/с (гэрлийн хурдны 2.6%) хүрсэн.<br>Шварцшильдийн радиус: rₛ = 2GM/c² ≈ 0.085 а.н. (Буд гаригийн тойрог замаас 4.5 дахин жижиг).",
    safety: "Тойрог зам, зай, хугацаа бодит; оддын хэмжээг ≈ 100 дахин томруулсан (үгүй бол цэг). Sgr A* өөрөө энэ масштабт цэг — дээр нь дарж очиж харж болно. Харьцангуйн онолын прецесс (S2: тойрог тутам 12′)-ийг тооцоогүй. Тойрог замыг проекцлоогүй жинхэнэ 3D хэлбэрээр хэмжинэ.",
    steps: ["S2 одыг сонгож тойрог замыг нь ажигла: төвд ойртохдоо хэрхэн хурдалж байна вэ?", "«Тойрог замыг хэмжих»-ээр их хагас тэнхлэг a-г (өнцөг ба а.н.) хэмж.", "«Үе T хэмжих»-ээр нэг бүтэн тойролтын хугацааг хэмж.", "Масс автоматаар тооцогдож хүснэгтэд орно. Өөр 2-оос доошгүй одоор давт.", "Графикийн цэгүүд нэг шулуун дээр оршиж буйг (налуу = M) шалгаж дүгнэлт гарга."],
    params: [{ k: "star", n: "Од", opts: SST.map((d) => [d[0], d[0] + " (a = " + d[1] + "″)"]), v: "S2" }, { k: "orbits", n: "Бүх тойрог зам", bool: true, v: true }],
    actions: [{ k: "a", n: "Тойрог замыг хэмжих", pri: true, icon: "arrow" }, { k: "t", n: "Үе T хэмжих", pri: true, icon: "timer" }],
    chart: { x: "T², жил²", y: "a³, сая а.н.³", type: "scatter", fit: true, series: [{ n: "S-одод (налуу = M, сая M☉)", c: "#f59e0b" }] },
    cols: ["Од", "θ, ″", "a, а.н.", "T, жил", "M, сая M☉", "v ойр, км/с"],
    reset() { results = {}; S.clock.jd = SP.jdOf(2016, 1, 1); place(S.clock.jd); pick(); },
    onParam(k, v) { if (k === "star") { pick(); X.step(0); } else { for (const st of stars) st.orb.show(!!v || st === sel); } },
    onAction(k) {
      if (k === "a") { const h = SP.rng(sel.k.charCodeAt(1) * 131 + sel.k.length)(); aM = sel.el.a * (1 + (h - 0.5) * 0.01); sel.pos(0, rp); sel.pos(Math.PI, ra); rmid.copy(rp).add(ra).multiplyScalar(0.5);
        if (!ruler) ruler = S.line([[0, 0, 0], [1, 0, 0]], { color: "#fde68a", opacity: 0.95 }); const p = ruler.geometry.attributes.position; p.setXYZ(0, rp.x, rp.y, rp.z); p.setXYZ(1, ra.x, ra.y, ra.z); p.needsUpdate = true; ruler.geometry.computeBoundingSphere(); ruler.visible = true; ruler.frustumCulled = false;
        rtxt = "2a = " + (2 * aM / R0PC).toFixed(4) + "″ → a = " + fmt.num(aM, 4) + " а.н."; rmark.set(rtxt); X.step(1); tryRow(); return; }
      meas = { M0: sel.M, jd0: S.clock.jd }; X.note(sel.k + " од эхний байрлалдаа эргэж ирэхийг хүлээж байна…");
    },
    tick() {
      const jd = S.clock.jd; place(jd);
      if (meas && sel.M - meas.M0 >= TAU) { const ov = (sel.M - meas.M0 - TAU) / TAU * sel.P; TMs = ((jd - meas.jd0) / YEAR - ov) * (1 + (SP.rng(sel.k.charCodeAt(1) * 17 + 3)() - 0.5) * 0.006); meas = null; X.step(2); X.note("T = " + fmt.num(TMs, 4) + " жил"); tryRow(); }
      lastJd = jd;
    },
    read() { const [v, r] = vAt(sel), M = results[sel.k] || (aM && TMs ? Math.pow(aM, 3) / (TMs * TMs) : 0);
      return [["Он", yearOf(S.clock.jd).toFixed(2)], [sel.k + " · төвөөс зай", fmt.num(r, 4), "а.н."], [sel.k + " · хурд", fmt.num(v, 4) + " км/с (" + (v / (CC / 1e3) * 100).toFixed(2) + "% c)"], ["a (хэмжсэн)", aM ? fmt.num(aM, 4) : "—", "а.н."], ["T (хэмжсэн)", TMs ? fmt.num(TMs, 4) + " жил" : meas ? "хэмжиж байна…" : "—"], ["Масс M", M ? fmt.num(M / 1e6, 3) : "—", "сая M☉"]]; },
    busy: () => !!meas, snap: () => ({ r: results }), load(s) { if (s.r && typeof s.r === "object") for (const k of Object.keys(s.r)) if (stars.some((q) => q.k === k) && Number.isFinite(s.r[k])) results[k] = s.r[k]; },
  };
} };

/* ======================= m08 — Хар нүхний эргэлт (Керрийн хар нүх) =======================
   Нэгж: rₛ = 2GM/c² = 1 → M = ½, a = a*·M.  Хаяа r₊ = M + √(M² − a²); эргосфер (статик хязгаар) r_E(θ) = M + √(M² − a²cos²θ);
   ISCO (Bardeen, Press & Teukolsky 1972): Z₁ = 1 + (1 − a*²)^⅓[(1 + a*)^⅓ + (1 − a*)^⅓], Z₂ = √(3a*² + Z₁²), r = M·(3 + Z₂ ∓ √((3 − Z₁)(3 + Z₁ + 2Z₂)));
   АҮК η = 1 − √(1 − 2M/(3r_ISCO)); хаяаны өнцөг хурд Ω_H = a/(r₊² + a²);
   Тэг өнцгийн моменттой (L = 0, E = 1) экваторын уналт, координатын цагаар: dφ/dt = ω = a/(r·(r² + a² + a²/r)), dr/dt = −√(r(r² + a²))/r² · Δ/(r² + a² + a²/r), Δ = r² − r + a². */
const kerr = (as, retro) => { const z1 = 1 + Math.cbrt(1 - as * as) * (Math.cbrt(1 + as) + Math.cbrt(1 - as)), z2 = Math.sqrt(3 * as * as + z1 * z1), ri = 0.5 * (3 + z2 + (retro ? 1 : -1) * Math.sqrt((3 - z1) * (3 + z1 + 2 * z2))), rp = 0.5 * (1 + Math.sqrt(1 - as * as)), al = as / 2;
  return { rp, al, isco: ri, eta: 1 - Math.sqrt(1 - 1 / (3 * ri)), om: al / (rp * rp + al * al) }; };
MODES.m08 = { title: "Хар нүхний эргэлт", scene: { unit: RSM * 10, clock: { rate: 0, show: true }, sky: { mw: 0.55 } }, make(S, X) {
  const T = S.T, ND = 10, R0 = 5.5, SPD = 5, bh = mkBH(S, { disk: { in: 0.55, out: 12 }, label: false, gain: S.lo ? 2.0 : 0.85 });
  const eg = new T.SphereGeometry(1, 48, 32), ebase = eg.attributes.position.array.slice(), ergo = new T.Mesh(eg, new T.MeshBasicMaterial({ color: S.col("#a78bfa"), transparent: true, opacity: 0.3, depthTest: false, depthWrite: false })); ergo.renderOrder = 57; S.root.add(ergo);
  const hor = new T.Mesh(new T.SphereGeometry(1, 40, 24), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.92, depthTest: false, depthWrite: false })); hor.renderOrder = 58; S.root.add(hor);
  const hw = new T.Group(); S.root.add(hw); { const seg = []; for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI; for (let i = 0; i < 48; i++) { const t1 = (i / 48) * TAU, t2 = ((i + 1) / 48) * TAU; seg.push([Math.sin(t1) * Math.cos(a), Math.cos(t1), Math.sin(t1) * Math.sin(a)], [Math.sin(t2) * Math.cos(a), Math.cos(t2), Math.sin(t2) * Math.sin(a)]); } }
    for (const la of [-0.5, 0, 0.5]) { const y = Math.sin(la), c = Math.cos(la); for (let i = 0; i < 48; i++) { const t1 = (i / 48) * TAU, t2 = ((i + 1) / 48) * TAU; seg.push([c * Math.cos(t1), y, c * Math.sin(t1)], [c * Math.cos(t2), y, c * Math.sin(t2)]); } }
    over(S.line(seg, { color: "#f87171", opacity: 0.8, segments: true, parent: hw }), 59, false); }
  over(S.line([[0, -2.4, 0], [0, 2.4, 0]], { color: "#e2e8f0", opacity: 0.7 }), 59, false); S.mark(new T.Vector3(0, 2.75, 0), "Эргэлтийн тэнхлэг", { color: "#e2e8f0" });
  const iring = over(S.circle(1, { color: "#34d399", opacity: 0.95, n: 160 }), 61, false), ip = new T.Vector3(), im = S.mark(() => ip, "ISCO", { color: "#6ee7b7" }), em = S.mark(new T.Vector3(-1.5, 0.75, 0), "Эргосфер", { color: "#c4b5fd" }), hm = S.mark(() => hp, "Хаяа r₊", { color: "#fca5a5" }), hp = new T.Vector3();
  const dust = []; for (let i = 0; i < ND; i++) dust.push({ d: dot(S, 0.11, "#7dd3fc", 64), tr: trail(S, 700, "#7dd3fc", 0.8, 62), r: R0, ph: 0, ph0: 0, w: null });
  for (const q of dust) { q.d.material.depthTest = false; q.d.visible = false; }
  let K = kerr(0.9, false), rsM = RSM * 10, run = null, spinPh = 0, wind = null, tsim = 0, recd = {}, itxt = "", PE = [new Map(), new Map()];   // η(a*) — a*-аар эрэмбэлсэн, давхардалгүй цуваа
  S.clock.text = () => "Алсын цаг t = " + tf(tsim * rsM / CC);
  function setup() {
    const as = clamp(+X.p.a, 0, 0.998), retro = X.p.dir === "retro"; K = kerr(as, retro); rsM = RSM * +X.p.M; S.unit = rsM; const p = eg.attributes.position, al2 = K.al * K.al;
    for (let i = 0; i < p.count; i++) { const x = ebase[i * 3], y = ebase[i * 3 + 1], z = ebase[i * 3 + 2], rr = 0.5 + Math.sqrt(Math.max(0.25 - al2 * y * y, 0)); p.setXYZ(i, x * rr, y * rr, z * rr); } p.needsUpdate = true; eg.computeBoundingSphere();
    hor.scale.setScalar(K.rp); hw.scale.setScalar(K.rp * 1.003); ergo.visible = !!X.p.ergo; em.show(!!X.p.ergo && as > 0.05); hp.set(1.5, -0.8, 0);
    iring.scale.setScalar(K.isco); ip.set(0, 0, K.isco + 0.9); const s = "ISCO " + n3(K.isco, 3) + " rₛ"; if (s !== itxt) { itxt = s; im.set(s); }
    diskIn(S, bh, S.lo ? K.isco : Math.max(K.isco, 1.03)); const u = diskU(bh); if (u) u.uSpin.value = retro ? -1 : 1; S.V.wake();
    S.card("<h5>Керрийн хар нүх · a* = " + as.toFixed(3) + "</h5><table><tr><td>Хаяа r₊</td><td>" + n3(K.rp, 3) + " rₛ = " + fmt.dist(K.rp * rsM) + "</td></tr><tr><td>Эргосфер (экватор)</td><td>1 rₛ</td></tr><tr><td>ISCO (" + (retro ? "эсрэг" : "дагуу") + ")</td><td>" + n3(K.isco, 3) + " rₛ</td></tr><tr><td>АҮК η</td><td>" + (K.eta * 100).toFixed(1) + " %</td></tr><tr><td>Хаяаны эргэлт</td><td>" + (as > 0 ? fmt.num(K.om * CC / rsM / TAU, 3) + " Гц" : "0") + "</td></tr></table><small>Эргосфер дотор юу ч зогсож чадахгүй — орон-цаг өөрөө эргэнэ</small>");
  }
  function stopDust() { run = null; wind = null; for (const q of dust) { q.d.visible = false; q.tr.clear(); } }
  function release() { stopDust(); run = { t: 0, done: false }; tsim = 0; dust.forEach((q, i) => { q.r = R0; q.ph = q.ph0 = (i / ND) * TAU; q.w = null; q.d.visible = true; q.last = -1; }); X.step(1); }
  function rec() {
    const as = clamp(+X.p.a, 0, 0.998), retro = X.p.dir === "retro"; X.row([as.toFixed(3), retro ? "эсрэг" : "дагуу", n3(K.rp, 3), n3(K.isco, 3), +(K.eta * 100).toFixed(1), wind == null ? "—" : +wind.toFixed(1), as > 0 ? fmt.num(K.om * CC / rsM / TAU, 3) : "0"]);
    { const i = retro ? 1 : 0; PE[i].set(+as.toFixed(3), +(K.eta * 100).toFixed(2)); X.plotSet(i, [...PE[i]].sort((a, b) => a[0] - b[0])); } recd[as.toFixed(2) + (retro ? "r" : "p")] = 1; const n = Object.keys(recd).length; if (n >= 2) X.step(2); if (Object.keys(recd).some((k) => k.endsWith("r"))) X.step(3);
    if (n >= 4) { X.step(4); X.result("Хар нүх эргэх тусам <b>хаяа багасаж</b> (rₛ → ½ rₛ), түүний гадна <b>эргосфер</b> үүснэ: тэнд орон-цаг өөрөө чирэгдэн эргэдэг тул ямар ч бие зогсож чадахгүй. Дагуу эргэх дискийн дотоод ирмэг (ISCO) 3 rₛ-ээс 0.5 rₛ хүртэл ойртож, бодис илүү гүн унахын хэрээр <b>АҮК 5.7%-иас 42% хүртэл</b> өснө — квазарууд ийм учраас тийм хүчтэй гэрэлтдэг. Эсрэг эргэх дискийн ISCO харин 4.5 rₛ хүртэл холдож, АҮК 3.8% болж буурна. Одон орон судлаачид ISCO-г рентген спектрээс хэмжиж хар нүхний эргэлтийг тодорхойлдог."); } }
  return {
    goal: "Бодит хар нүхнүүд <b>эргэдэг</b> (Керрийн хар нүх). Эргэлтийн параметр a*-г 0-ээс 0.998 хүртэл өөрчилж, үйл явдлын хаяа, эргосфер, дискийн дотоод ирмэг (ISCO), энерги ялгаруулах үр ашиг хэрхэн өөрчлөгдөхийг хэмжинэ; тоосны бөөмс унагаж <b>орон-цагийн чирэгдлийг</b> нүдээр харна.",
    kit: ["Керрийн хар нүх: хаяа (улаан тор), эргосфер (нил ягаан)", "Аккрецийн диск — дагуу эсвэл эсрэг эргэлттэй", "Тэг өнцгийн моменттой тоосны 10 бөөм ба мөр бүртгэгч", "ISCO-ийн цагираг (ногоон), өнцөг хэмжигч"],
    theory: "Эргэлтийн параметр a* = cJ/(GM²), 0 ≤ a* &lt; 1.<br><b>Хаяа:</b> r₊ = (rₛ/2)·(1 + √(1 − a*²)). <b>Эргосфер:</b> r<sub>E</sub> = (rₛ/2)·(1 + √(1 − a*²·cos²θ)) — экваторт үргэлж rₛ, туйлд хаяатай нийлнэ.<br><b>Орон-цагийн чирэгдэл</b> (Лензе–Тиррингийн үзэгдэл): эргэлтгүй унагасан бие ч ω = 2GMa·r/(…) өнцөг хурдтай эргүүлэгдэнэ; хаяан дээр ω = Ω<sub>H</sub>.<br><b>АҮК:</b> η = 1 − √(1 − rₛ/(3·r<sub>ISCO</sub>)): a* = 0 → 5.7%, a* = 0.998 → 32%, a* → 1 → 42%.<br>Пенроузын процессоор эргосферээс хар нүхний эргэлтийн энергийн 29% хүртэлхийг авч болно.",
    safety: "Хаяа, эргосфер, ISCO-г «рентген зураг» мэт линзэн зургийн дээр давхарлаж зурсан; арын линзэн зураг (сүүдэр, диск) эргэдэггүй хар нүхнийх тул сүүдрийн хэлбэр өөрчлөгдөхгүй, ISCO 1 rₛ-ээс дотогш орох үед дискийн зураг 1 rₛ дээр тасарна. Тоосны уналт экваторын хавтгайд, Бойер–Линдквистийн координатаар.",
    steps: ["a* = 0 үед «Тоос унагах»: бөөмс шулуун унана. Хаяа ба ISCO-ийн хэмжээг «Бүртгэх».", "a*-г 0.5, 0.9, 0.998 болгож тоосыг дахин унага: мөр хэрхэн мушгирч, хаяан дээр хамт эргэж байна вэ?", "Утга бүрд «Бүртгэх»-ийг дарж r₊, ISCO, АҮК, чирэгдлийн өнцгийг хүснэгтэд ав.", "Дискийн эргэлтийг «Эсрэг» болгож ISCO, АҮК-г харьцуул.", "Графикаас η(a*)-г шинжилж дүгнэлт гарга."],
    params: [{ k: "a", n: "Эргэлтийн параметр a*", min: 0, max: 0.998, step: 0.002, v: 0.9 }, { k: "dir", n: "Дискийн эргэлт", opts: [["pro", "Хар нүхний эргэлтийн дагуу"], ["retro", "Эсрэг чиглэлд"]], v: "pro" },
      { k: "M", n: "Хар нүхний масс", opts: MASS3, v: 10 }, { k: "ergo", n: "Эргосфер", bool: true, v: true }],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "dust", n: "Тоос унагах", icon: "drop" }],
    chart: { x: "Эргэлтийн параметр a*", y: "АҮК η, %", type: "both", xr: [0, 1], series: [{ n: "дагуу эргэх диск", c: "#16a34a" }, { n: "эсрэг эргэх диск", c: "#dc2626" }] },
    cols: ["a*", "Диск", "r₊ / rₛ", "ISCO / rₛ", "η, %", "Чирэгдэл, °", "Хаяаны эргэлт, Гц"],
    reset() { recd = {}; PE = [new Map(), new Map()]; spinPh = 0; tsim = 0; stopDust(); setup(); S.frame({ center: [0, 0, 0], w: 13, h: 7, dir: [0.1, 0.5, 1] }); },
    onParam(k) { if (k === "a") { stopDust(); X.step(0); } setup(); },
    onAction(k) { if (k === "rec") rec(); else release(); },
    tick(dt) {
      const d = Math.min(dt, 0.1); spinPh += K.om * d * SPD; hw.rotation.y = -spinPh; if (!run) return;
      const al = K.al, al2 = al * al; let rem = d * SPD, live = 0; tsim += rem;
      while (rem > 1e-9) { const h = Math.min(rem, 0.02); rem -= h; for (const q of dust) { const r = q.r, A = r * r + al2 + al2 / r, D = r * r - r + al2; q.ph += al / (r * A) * h; q.r = Math.max(K.rp + 1e-4, r - Math.sqrt(r * (r * r + al2)) / (r * r) * D / A * h); if (q.w == null && q.r <= 1) q.w = (q.ph - q.ph0) * R2D; } }
      for (const q of dust) { const x = q.r * Math.cos(q.ph), z = q.r * Math.sin(q.ph); q.d.position.set(x, 0, z); if (q.r - K.rp > 0.02) live++; if (run.t - q.last > 0.12 && q.r - K.rp > 0.004) { q.tr.push(x, 0, z); } }
      if (run.t - dust[0].last > 0.12) for (const q of dust) q.last = run.t; run.t += d * SPD;
      if (wind == null && dust[0].w != null) { wind = dust[0].w; X.note("Статик хязгаар (1 rₛ) хүртэл бөөмс " + wind.toFixed(1) + "° чирэгдэн эргэлээ."); }
      if (!live && !run.done) { run.done = true; X.note("Алсаас харахад бөөмс хаяан дээр «хөлдөж», хаяатай хамт түүний өнцөг хурдаар эргэнэ."); }
    },
    read() { const as = clamp(+X.p.a, 0, 0.998), q = dust[0];
      return [["Хаяа r₊", fmt.num(K.rp, 3) + " rₛ = " + fmt.dist(K.rp * rsM)], ["ISCO", fmt.num(K.isco, 3) + " rₛ = " + fmt.dist(K.isco * rsM)], ["АҮК η", (K.eta * 100).toFixed(1), "%"], ["Хаяаны эргэх үе", as > 0 ? tf(TAU / K.om * rsM / CC) : "∞"], ["Тоосны радиус", run ? fmt.num(q.r, 3) : "—", "rₛ"], ["Тоосны чирэгдсэн өнцөг", run ? fmt.num((q.ph - q.ph0) * R2D, 3) : wind != null ? fmt.num(wind, 3) : "—", "°"]]; },
    busy: () => !!run && !run.done, snap: () => ({ n: Object.keys(recd).length }), load() {},
  };
} };

L.sim("bhn", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
