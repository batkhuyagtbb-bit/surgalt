/* surgalt.mn — сансар судлалын хөдөлгүүр «ssz»: «Нарны аймгийн судалгаа» салбарын сүүлийн 10 лаборатори (solarsys-11 … solarsys-20).
   Сансрын kit (lab-sim-spk.js → window.SGSpace) дээр. Эхний 10 лаб — lab-sim-ssy.js.
     m01 — агаар мандал (зонд буулгаж p(h), T(h) хэмжих, масштабын өндөр)   m06 — Койперийн бүс (Далайн вантай резонанс, эргэх тооллын систем)
     m02 — температур (тэнцвэрийн температур, альбедо, хүлэмжийн нөлөө, ИК зураг) m07 — Оортын үүл (сүүлт одны тойрог замын хазайлтаар үүлний хэлбэрийг олох)
     m03 — дагуулууд (хажуугаас харсан хазайлтын график, резонанс)            m08 — сүүлт одны бүтэц (цөм, кома, ионы ба тоосны сүүл r-ээс хамаарах нь)
     m04 — одой гаригууд (ОУАХ-ны 3 шалгуур, Марготын Π ялгаварлагч)          m09 — солирын хөдөлгөөн (хурдны гурвалжин, оролтын хурд, радиант)
     m05 — астероидын бүс (Кирквудын завсар, Бархасбадьтай зэрэгцэх цэгүүд)   m10 — нарны салхи (гелиосфер: «Вояжер»-ын замаар P ∝ 1/r², цохилтын долгион, гелиопауз)
   Гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-spk.js. Тоон өгөгдөл — SGSpace.B ба NASA-гийн Planetary Fact Sheet (хүснэгт бүрийн дээр эх сурвалжтай). */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const AUkm = C.AU / 1e3, AUg = C.AU / 1e9, AUm = C.AU / 1e6, YEAR = 365.25; // AUg: 1 нэгж = 1 сая км үед 1 а.н.; AUm: 1 нэгж = 1000 км үед
const SPEED = (list) => list.map((v) => [v, v < 1 / 24 ? Math.round(v * 1440) + " мин/с" : v < 1 ? Math.round(v * 24) + " цаг/с" : v < 365 ? +v.toFixed(1) + " хоног/с" : fmt.num(v / YEAR, 3) + " жил/с"]);
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const sci = (v, n = 3) => (v === 0 ? "0" : Math.abs(v) >= 0.01 && Math.abs(v) < 1e5 ? fmt.num(v, n) : fmt.sci(v, n));
const kill = (o) => { if (!o) return; o.parent?.remove(o); o.traverse?.((c) => { c.geometry?.dispose?.(); const m = c.material; if (Array.isArray(m)) m.forEach((q) => q.dispose?.()); else m?.dispose?.(); }); };
// Кеплерийн тэгшитгэл M = E − e·sin E (e < 1): Ньютон + хоёр хуваах хамгаалалттай (e → 1 үед ч нийлнэ)
function solveE(M, e) {
  M = wrapPi(M); let lo = -Math.PI, hi = Math.PI, E = e < 0.8 ? M : M > 0 ? Math.min(Math.PI, Math.cbrt(6 * M)) : Math.max(-Math.PI, Math.cbrt(6 * M));
  for (let i = 0; i < 60; i++) { const f = E - e * Math.sin(E) - M; if (Math.abs(f) < 1e-13) break; if (f > 0) hi = E; else lo = E; let En = E - f / (1 - e * Math.cos(E)); if (!(En > lo && En < hi)) En = 0.5 * (lo + hi); E = En; }
  return E;
}
const MODES = {};

/* ======================= m01 — Гаригуудын агаар мандал ======================= */
// NASA Planetary Fact Sheets (nssdc.gsfc.nasa.gov/planetary/factsheet): p0 — гадаргын даралт (бар; Бархасбадьд 1 бар түвшин), T0 — K, Hf — масштабын өндөр (км), mu — моль масс (г/моль).
// lapse (K/км), Tmin (K) — тропосферийн дундаж градиент ба дээд давхаргын ойролцоо температур (хялбарчилсан загвар). Титан: Huygens/HASI (Fulchignoni нар, 2005) — ойролцоо.
const ACOL = { earth: "#5b9bff", venus: "#f1d9a6", mars: "#d9a882", titan: "#e9a23c", jupiter: "#d9c7a4" };
const ATM = {
  earth: { p0: 1.014, T0: 288, Hf: 8.5, mu: 28.97, lapse: 6.5, Tmin: 217, top: 120, gas: "N₂ 78%, O₂ 21%, Ar 0.9%", marks: [[12, "Тропопауз ≈ 12 км"], [100, "Карманы шугам 100 км"]] },
  venus: { p0: 92, T0: 737, Hf: 15.9, mu: 43.45, lapse: 7.8, Tmin: 230, top: 120, gas: "CO₂ 96.5%, N₂ 3.5%", marks: [[48, "Хүхрийн хүчлийн үүлний суурь ≈ 48 км"], [70, "Үүлний орой ≈ 70 км"]] },
  mars: { p0: 0.00636, T0: 210, Hf: 11.1, mu: 43.34, lapse: 1.8, Tmin: 140, top: 120, gas: "CO₂ 95%, N₂ 2.8%, Ar 2%", marks: [[40, "Тоосны манан ≤ 40 км"], [80, "CO₂ мөсөн үүл ≈ 80 км"]] },
  titan: { p0: 1.467, T0: 94, Hf: 20, mu: 27.8, lapse: 0.58, Tmin: 71, top: 200, gas: "N₂ ≈ 95%, CH₄ ≈ 5%", marks: [[40, "Тропопауз ≈ 40 км (71 K)"], [150, "Улбар шар манан"]] },
  jupiter: { p0: 1.0, T0: 165, Hf: 27, mu: 2.22, lapse: 2.0, Tmin: 110, top: 200, gas: "H₂ ≈ 90%, He ≈ 10%", marks: [[0, "1 бар түвшин (аммиакийн үүл)"], [28, "Тропопауз ≈ 110 K"]] },
};
MODES.m01 = { title: "Гаригуудын агаар мандал", scene: { unit: 1e6, sun: { pos: [-82000, 112000, 52000], r: 695.7 }, sky: { mw: 0.5 }, ambient: 0.02 }, make(S, X) {
  const T = S.T, Rg = 8.314; let b = null, key = "", A = ATM.earth, aux = [], marks = [], probe = null, chute = null, live = null, h = 100, desc = null, tFall = 0, pts = [], lastTxt = "";
  const pPos = new T.Vector3();
  const Tat = (hk) => Math.max(A.Tmin, A.T0 - A.lapse * hk);
  const pat = (hk) => { const g = B[key].g, ht = (A.T0 - A.Tmin) / A.lapse, ex = (g * A.mu) / (Rg * A.lapse); return hk <= ht ? A.p0 * Math.pow(Tat(hk) / A.T0, ex) : A.p0 * Math.pow(A.Tmin / A.T0, ex) * Math.exp((-(hk - ht) * g * A.mu) / (Rg * A.Tmin)); };
  const rho = (hk) => (pat(hk) * 1e5 * A.mu) / 1000 / (Rg * Tat(hk)); // кг/м³
  const vterm = (hk) => Math.min(3000, Math.sqrt((2 * 320 * B[key].g) / (40 * Math.max(rho(hk), 1e-12)))); // 320 кг зонд, Cd·A = 40 м² шүхэр
  function mkProbe(s) {
    const g = new T.Group(), M = (c, r = 0.75) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.05 });
    const sh = new T.Mesh(new T.ConeGeometry(1, 0.55, 28), M("#b98952")); sh.rotation.x = Math.PI; sh.position.y = 0.275;
    const bk = new T.Mesh(new T.CylinderGeometry(0.42, 1, 0.5, 28), M("#e8e6df", 0.6)); bk.position.y = 0.8;
    const cap = new T.Mesh(new T.CylinderGeometry(0.22, 0.42, 0.16, 20), M("#c9ccd2", 0.5)); cap.position.y = 1.13;
    const ant = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.5, 8), M("#d9dde3", 0.4)); ant.position.set(0.25, 1.4, 0);
    const band = new T.Mesh(new T.TorusGeometry(0.98, 0.05, 8, 28), M("#3a3f47", 0.6)); band.rotation.x = Math.PI / 2; band.position.y = 0.56;
    chute = new T.Group();
    const can = new T.Mesh(new T.SphereGeometry(2.1, 28, 10, 0, TAU, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: "#f97316", roughness: 0.9, metalness: 0, side: T.DoubleSide })); can.position.y = 4.6; can.scale.y = 0.7;
    const st = new T.Mesh(new T.SphereGeometry(2.12, 28, 4, 0, TAU, Math.PI * 0.2, Math.PI * 0.1), new T.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.9, side: T.DoubleSide })); st.position.y = 4.6; st.scale.y = 0.7;
    const lp = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; lp.push([0, 1.2, 0], [2.1 * Math.cos(a), 4.6, 2.1 * Math.sin(a)]); }
    S.line(lp, { color: "#e2e8f0", opacity: 0.8, segments: true, parent: chute }); chute.add(can, st);
    g.add(sh, bk, cap, ant, band, chute); g.scale.setScalar(s); S.root.add(g); return g;
  }
  function build() {
    if (b) b.remove(); for (const o of aux) kill(o); aux = []; for (const m of marks) m.remove(); marks = []; chute = null;
    key = X.p.planet; A = ATM[key] || ATM.earth; const R = B[key].r / 1000, top = A.top, k = 1 / 1000;
    b = S.planet(key, { r: R, pole: [0.2, 0.15, 1], atm: [ACOL[key], 1.15, Math.max((A.Hf * 2.2) / B[key].r, 0.0016)] }); // гэрэлтэх бүрхүүлийн өндрийг бодит масштабын өндөрт ойртуулна (kit-ийн анхдагч нь ойрын зайд хэт зузаан)
    const seg = [[0, R, 0], [0, R + top * k, 0]]; for (let i = 0; i <= 20; i++) { const y = R + (top * i * k) / 20, w = top * k * (i % 5 === 0 ? 0.045 : 0.022); seg.push([-w, y, 0], [w, y, 0]); }
    aux.push(S.line(seg, { color: "#fde68a", opacity: 0.85, segments: true }));
    for (const q of [0, 0.5, 1]) marks.push(S.mark(new T.Vector3(-top * k * 0.07, R + top * k * q, 0), Math.round(top * q) + " км", { color: "#fde68a" }));
    for (const [hh, tx] of A.marks) marks.push(S.mark(new T.Vector3(top * k * 0.3, R + hh * k, 0), tx, { color: "#93c5fd" }));
    probe = mkProbe(top * k * 0.055); aux.push(probe);
    live = S.mark(() => pPos, "Зонд", { color: "#ffffff" }); marks.push(live); lastTxt = "";
    h = Math.min(+X.p.h || top, top); desc = null; tFall = 0; pts = []; X.plotClear(); place();
    const D = top * k * 3.4; S.view({ focus: b.k, pos: [D * 0.3, R + top * k * 0.62, D], target: [0, R + top * k * 0.42, 0] }, 0);
    S.card(`<h5>${esc(B[key].n)}: агаар мандал</h5><table><tr><td>Найрлага</td><td>${A.gas}</td></tr><tr><td>Гадаргын даралт</td><td>${sci(A.p0)} бар</td></tr><tr><td>Гадаргын T</td><td>${A.T0} K</td></tr><tr><td>g</td><td>${B[key].g} м/с²</td></tr></table><small>Зондыг 2000 орчим дахин томруулж дүрсэлсэн.</small>`);
  }
  function place() { const R = B[key].r / 1000; probe.position.set(0, R + h / 1000, 0); pPos.set(-A.top * 0.00034, R + h / 1000 + A.top * 0.00012, 0); if (chute) chute.visible = h > 0.5 && rho(h) > 1e-6; }
  function record() {
    const p = pat(h), hk = +h.toFixed(1); if (pts.some((q) => Math.abs(q[0] - hk) < 0.5)) { X.note("Энэ өндөрт аль хэдийн хэмжсэн — өндрөө өөрчил."); return false; }
    pts.push([hk, Math.log(p)]); X.row([B[key].n, hk, sci(p), Math.round(Tat(h)), sci(rho(h))]); X.plot(0, hk, +Math.log10(p).toFixed(4)); X.step(1);
    if (pts.length >= 4) { let sx = 0, sy = 0, sxx = 0, sxy = 0; const n = pts.length; for (const q of pts) { sx += q[0]; sy += q[1]; sxx += q[0] * q[0]; sxy += q[0] * q[1]; } const den = n * sxx - sx * sx;
      if (den > 1) { const sl = (n * sxy - sx * sy) / den, H = -1 / sl; X.step(3); X.result(`<b>${esc(B[key].n)}:</b> lg p(h) графикийн налалтаас масштабын өндөр <b>H ≈ ${H.toFixed(1)} км</b> (лавлах утга ${A.Hf} км; гадаргын томьёогоор H = RT/(μg) = ${((Rg * A.T0) / (A.mu * B[key].g)).toFixed(1)} км). Өндөр H-ээр нэмэгдэх бүрд даралт e ≈ 2.72 дахин буурна. Дээшлэх тусам T буурдаг тул хэмжсэн H гадаргын утгаас арай бага гарна. Сугарт гадаргын даралт Дэлхийнхээс 92 дахин их, Ангарагт 160 дахин бага.`); } }
    return true;
  }
  return {
    goal: "Гаригийн агаар мандалд <b>шүхэртэй зонд буулгаж</b> өндөр бүрд даралт, температур, нягтыг хэмжинэ. Хэмжилтээсээ даралт өндрөөс экспоненциалаар хамаардгийг харж, <b>масштабын өндөр H</b>-ийг олж 5 өөр ертөнцийг харьцуулна.",
    kit: ["Бодит зурагтай гариг (1 нэгж = 1000 км), агаар мандлын гэрэлтэлт", "Өндрийн шугам (шар; хуваарь бүр оройн өндрийн 1/20)", "Буух зонд: дулааны бамбай, шүхэр, даралт–температур хэмжигч", "lg p – h график"],
    theory: "<b>Гидростатик тэнцвэр:</b> dp/dh = −ρ·g, идеал хий ρ = p·μ/(R·T). Температур тогтмол бол <b>p(h) = p₀·e<sup>−h/H</sup></b>, масштабын өндөр <b>H = R·T/(μ·g)</b> (R = 8.314 Ж/(моль·K)).<br>Тропосферт температур өндрөөр шугаман буурна: T = T₀ − Γ·h; тэр үед p = p₀·(T/T₀)<sup>μg/(RΓ)</sup>.<br>Хөнгөн хий (H₂, μ ≈ 2) ба сул таталцал H-ийг ихэсгэнэ: Титаны агаар мандал Дэлхийнхээс 10 дахин өндөрт сунадаг.<br>Шүхэртэй уналтын тогтсон хурд: v = √(2mg/(C<sub>d</sub>·A·ρ)) — нягт орчинд удаан.",
    safety: "Загвар: тропосферт тогтмол градиент Γ, дээр нь тогтмол температур (стратосферийн халалт, g-ийн өөрчлөлтийг тооцоогүй). Бархасбадьд «0 км» нь 1 бар даралтын түвшин — хатуу гадарга байхгүй. Зонд ба шүхрийг харагдахуйц томруулсан; гэрэлтсэн бүрхүүлийн зузаан чимэглэлийн шинжтэй.",
    steps: ["Гаригаа сонгож, шар шугамын хуваариар агаар мандлын өндрийг ажигла.", "«Зонд буулгах» товчийг дар — зонд оройгоос гадарга хүртэл бууж 9 өндөрт автоматаар хэмжинэ.", "Эсвэл «Өндөр» гулсуураар зондыг байрлуулж «Хэмжилтийг бүртгэх» товчоор өөрөө хэмж.", "lg p – h графикийн шулууны налалтаас H-ийг ол (үр дүнд гарна).", "Сугар, Ангараг, Титан, Бархасбадьд давтаж гадаргын даралт ба H-ийг харьцуул."],
    params: [
      { k: "planet", n: "Гариг", opts: ["earth", "venus", "mars", "titan", "jupiter"].map((k) => [k, B[k].n]), v: "earth" },
      { k: "h", n: "Зондын өндөр h", u: "км", min: 0, max: 200, step: 1, v: 100 },
    ],
    actions: [{ k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "drop", n: "Зонд буулгах", icon: "drop" }],
    chart: { x: "Өндөр h, км", y: "lg p (бар)", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#2563eb" }] },
    cols: ["Гариг", "h, км", "p, бар", "T, K", "ρ, кг/м³"],
    reset() { build(); },
    onParam(k, v) { if (k === "planet") { build(); X.step(0); } else if (k === "h") { if (desc) return; h = Math.min(+v, A.top); place(); } },
    onAction(k) {
      if (k === "rec") { if (!desc) record(); return; }
      if (desc) return; desc = { t: 0, n: 0, h0: A.top }; h = A.top; tFall = 0; pts = []; X.plotClear(); place(); X.note("Зонд агаар мандалд орлоо…");
    },
    tick(dt) {
      if (b) b.spin(S.t * 0.004);
      if (desc) { const hp = h; desc.t += dt; const u = Math.min(1, desc.t / 8); h = desc.h0 * (1 - u); tFall += ((hp - h) * 1000) / vterm((hp + h) / 2);
        while (desc && u >= desc.n / 8) { const hs = h; h = desc.h0 * (1 - desc.n / 8); record(); h = hs; desc.n++; if (desc.n > 8) { desc = null; h = 0; X.step(1); X.note("Зонд газардлаа. Буултын хугацаа ≈ " + fmt.time(tFall)); } }
        place(); const hv = Math.round(h); if (hv !== +X.p.h) X.setParam("h", hv); }
      const tx = `Зонд · ${h.toFixed(0)} км · ${sci(pat(h), 2)} бар`; if (tx !== lastTxt && live) { lastTxt = tx; live.set(tx); }
    },
    read() { const Tk = Tat(h); return [["Өндөр h", h.toFixed(1), "км"], ["Даралт p", sci(pat(h)), "бар"], ["Температур T", Math.round(Tk) + " K (" + Math.round(Tk - 273.15) + " °C)"], ["Нягт ρ", sci(rho(h)), "кг/м³"], ["Шүхэртэй уналтын хурд", sci(vterm(h)), "м/с"], ["Буултын хугацаа", tFall ? fmt.time(tFall) : "—"]]; },
    busy: () => !!desc,
    snap: () => ({ h }), load(s) { if (Number.isFinite(s.h) && !desc) { h = clamp(s.h, 0, A.top); place(); } },
  };
} };

/* ======================= m02 — Гаригуудын температур ======================= */
// NASA Planetary Fact Sheets: [Бондын альбедо A, дундаж температур K (аварга гаригт 1 бар түвшин), дулаан тархалтын коэффициент f (0 — өдөр/шөнийн ялгаа их, 1 — жигд; загварын параметр), ялгааны шалтгаан]
const TEMP = {
  mercury: [0.068, 440, 0, "агаар мандалгүй: ≈ тэнцүү"], venus: [0.77, 737, 1, "хүлэмжийн нөлөө (CO₂, 92 бар)"], earth: [0.306, 288, 0.8, "хүлэмжийн нөлөө (H₂O, CO₂)"],
  moon: [0.11, 250, 0, "агаар мандалгүй: өдөр/шөнийн ялгаа их"], mars: [0.25, 210, 0.45, "нимгэн CO₂: бараг тэнцүү"], jupiter: [0.343, 165, 1, "дотоод дулаан + гүний давхарга"],
  saturn: [0.342, 134, 1, "дотоод дулаан + гүний давхарга"], uranus: [0.3, 76, 1, "гүний давхарга (дотоод дулаан бага)"], neptune: [0.29, 72, 1, "дотоод дулаан их"], pluto: [0.72, 44, 0.6, "ойролцоо (40–50 K)"],
};
const T_KEYS = ["earth", "mercury", "venus", "moon", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];
MODES.m02 = { title: "Гаригуудын температур", scene: { unit: 1e6, sky: { mw: 0.5 }, ambient: 0.02 }, make(S, X) {
  const T = S.T, sun = S.star({ k: "sun", n: "Нар", r: 695.7, temp: 5772, spots: 0.4 }); let b = null, key = "", ir = null, tH = 0, done = new Set(), nReal = 0;
  const iu = { uSun: { value: new T.Vector3() }, uTss: { value: 394 }, uTeq: { value: 255 }, uTn: { value: 90 }, uF: { value: 0.8 } };
  const irMat = new T.ShaderMaterial({ uniforms: iu, toneMapped: false, vertexShader: "varying vec3 vN; varying vec3 vP; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }",
    fragmentShader: `uniform vec3 uSun; uniform float uTss; uniform float uTeq; uniform float uTn; uniform float uF; varying vec3 vN; varying vec3 vP;
vec3 pal(float x){ vec3 c = mix(vec3(0.015, 0.0, 0.06), vec3(0.32, 0.02, 0.55), smoothstep(0.0, 0.28, x)); c = mix(c, vec3(0.88, 0.12, 0.16), smoothstep(0.28, 0.52, x)); c = mix(c, vec3(1.0, 0.6, 0.06), smoothstep(0.52, 0.76, x)); return mix(c, vec3(1.0, 1.0, 0.86), smoothstep(0.76, 1.0, x)); }
void main(){ float mu = dot(normalize(vN), normalize(uSun - vP)); float Td = max(uTss * pow(max(mu, 0.0), 0.25), uTn); float Tk = mix(Td, uTeq, uF); float x = clamp(log(Tk / 30.0) / log(800.0 / 30.0), 0.0, 1.0); gl_FragColor = vec4(pal(x), 1.0);${SP.GLSL.END}}` });
  const d0 = () => (key === "moon" ? 1 : B[key].a), Aof = () => +X.p.alb, dof = () => +X.p.d;
  const flux = () => 1361 / (dof() * dof()), Teq = () => Math.pow((flux() * (1 - Aof())) / (4 * C.sigma), 0.25), Tss = () => Teq() * Math.SQRT2;
  const isReal = () => Math.abs(dof() - d0()) < 0.006 * d0() + 0.006 && Math.abs(Aof() - TEMP[key][0]) < 0.006;
  function upd() { if (!b) return; b.pos.set(dof() * AUm, 0, 0); iu.uTss.value = Tss(); iu.uTeq.value = Teq(); iu.uTn.value = Math.max(35, Tss() * 0.22); iu.uF.value = TEMP[key][2]; if (ir) ir.visible = !!X.p.ir; }
  function build() {
    if (b) b.remove(); if (ir) ir.parent?.remove(ir); key = X.p.planet; const R = B[key].r / 1000;
    X.setParam("d", +clamp(d0(), 0.3, 40).toFixed(2)); X.setParam("alb", TEMP[key][0]);
    b = S.planet(key, { r: R, pos: [dof() * AUm, 0, 0] });
    if (!ir) { ir = new T.Mesh(new T.SphereGeometry(1, 64, 40), irMat); S.lit(ir); }
    ir.scale.set(R * 1.004, R * 1.004 * (1 - (B[key].fl || 0)), R * 1.004); b.g.add(ir); upd(); tH = 0;
    S.view({ focus: b.k, pos: [-R * 1.7, R * 0.9, R * 3.3], target: [0, 0, 0] }, 0); card();
  }
  function card() { const t = TEMP[key]; S.card(`<h5>${esc(B[key].n)}</h5><table><tr><td>Бодит зай</td><td>${fmt.num(d0(), 4)} а.н.</td></tr><tr><td>Бондын альбедо</td><td>${t[0]}</td></tr><tr><td>Бодит дундаж T</td><td>${t[1]} K (${Math.round(t[1] - 273.15)} °C)</td></tr></table><small>ИК зураг: хар ягаан — хүйтэн (30 K), улаан — улбар шар — цагаан шар — халуун (800 K).</small>`); }
  S.onRender(() => { if (ir && b && b.mesh) ir.renderOrder = b.mesh.renderOrder + 1; });
  return {
    goal: "Гаригийн температур <b>Нарнаас алслах зай</b> ба <b>альбедо</b> (ойлгох чадвар)-оос хэрхэн хамаардгийг туршина. Гаригийг дурын зайд шилжүүлж тэнцвэрийн температурыг хэмжээд бодит температуртай тулгаж, <b>хүлэмжийн нөлөө</b> ба дотоод дулааныг илрүүлнэ.",
    kit: ["Нар (5772 K) ба бодит зурагтай гариг (1 нэгж = 1000 км, зай бодит)", "Нарны урсгал хэмжигч (Вт/м²)", "Хэт улаан туяаны (ИК) камер — гадаргын температурын зураг", "lg T – lg d график"],
    theory: "Гариг дээр тусах нарны урсгал: <b>S = 1361 / d² Вт/м²</b> (d — а.н.).<br>Шингээсэн ба цацруулсан чадлын тэнцвэр: S·(1 − A)·πR² = 4πR²·σ·T⁴ → <b>T<sub>тэнцвэр</sub> = [S·(1 − A) / (4σ)]<sup>1/4</sup> = 278.6·(1 − A)<sup>1/4</sup> / √d K</b>.<br>Нарны яг доорх цэгт (удаан эргэдэг, агаар мандалгүй биет): T = √2·T<sub>тэнцвэр</sub>.<br>Бодит температур өндөр байвал <b>хүлэмжийн нөлөө</b> (Сугар +510 K, Дэлхий +34 K) эсвэл <b>дотоод дулаан</b> (аварга гаригууд) нөлөөлж байна.",
    safety: "Тэнцвэрийн температур нь гаригийг бүхэлд нь нэг температуртай хар биет гэж үзсэн дундаж. ИК зурагт өдөр/шөнийн ялгааг нэг коэффициентоор хялбарчилсан; хүлэмжийн нөлөөг зурагт оруулаагүй. Гаригийг өөр зайд шилжүүлэхэд агаар мандал нь өөрчлөгдөхгүй гэж үзнэ.",
    steps: ["Биетээ сонго — зай ба альбедо бодит утгаараа тавигдана. «Бүртгэх» дар.", "ИК камерыг асааж өдөр, шөнийн талын температурын ялгааг ажигла (Буд, Сарыг Дэлхий, Сугартай харьцуул).", "Дор хаяж 6 биетийг бодит байрлалд нь бүртгэж lg T – lg d графикийн налалтыг (≈ −0.5) ол.", "ΔT баганаас хүлэмжийн нөлөө хамгийн их гаригийг ол.", "Дэлхийг Сугарын зайд (0.72 а.н.) эсвэл Ангарагийн зайд (1.52 а.н.) шилжүүлж, альбедог өөрчилж туршаад бүртгэ."],
    params: [
      { k: "planet", n: "Биет", opts: T_KEYS.map((k) => [k, B[k].n]), v: "earth" },
      { k: "d", n: "Нарнаас зай d", u: "а.н.", min: 0.3, max: 40, step: 0.01, v: 1 },
      { k: "alb", n: "Альбедо A", min: 0, max: 0.9, step: 0.002, v: 0.306 },
      { k: "ir", n: "ИК камер (температурын зураг)", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "real", n: "Бодит байрлалд буцаах", icon: "reset" }],
    chart: { x: "lg d (а.н.)", y: "lg T (K)", type: "scatter", fit: true, series: [{ n: "T тэнцвэр", c: "#2563eb" }, { n: "T бодит", c: "#e11d48" }] },
    cols: ["Биет", "d, а.н.", "A", "S, Вт/м²", "T тэнцвэр, K", "T бодит, K", "ΔT, K", "Тайлбар"],
    reset() { done = new Set(); nReal = 0; build(); },
    onParam(k) { if (k === "planet") { build(); X.step(0); } else upd(); if (k === "ir") X.step(1); },
    onAction(k) {
      if (k === "real") { X.setParam("d", +clamp(d0(), 0.3, 40).toFixed(2)); X.setParam("alb", TEMP[key][0]); upd(); return; }
      const real = isReal(), id = key + "|" + dof().toFixed(2) + "|" + Aof().toFixed(2); if (done.has(id)) { X.note("Энэ тохиргоог аль хэдийн бүртгэсэн."); return; } done.add(id);
      const te = Teq(), tr = TEMP[key][1];
      X.row([B[key].n + (real ? "" : " (шилжүүлсэн)"), +dof().toFixed(2), +Aof().toFixed(3), sci(flux(), 4), +te.toFixed(1), real ? tr : "—", real ? Math.round(tr - te) : "—", real ? TEMP[key][3] : "таамаг туршилт"]);
      X.plot(0, +Math.log10(dof()).toFixed(4), +Math.log10(te).toFixed(4)); if (real) { X.plot(1, +Math.log10(dof()).toFixed(4), +Math.log10(tr).toFixed(4)); nReal++; } else X.step(4);
      if (nReal >= 6) { X.step(2); X.step(3); X.result("lg T – lg d графикийн налалт <b>≈ −0.5</b>: T ∝ 1/√d (альбедогийн ялгаанаас цэгүүд бага зэрэг тарна). <b>Сугар</b> хамгийн их альбедотой (0.77) тул тэнцвэрийн температур нь ердөө 227 K — Дэлхийнхээс ч бага, гэвч бодит гадарга 737 K: CO₂-ын хүлэмжийн нөлөө <b>+510 K</b>. Дэлхийд +34 K (үүнгүйгээр далай хөлдөнө). Аварга гаригуудын илүү дулаан нь агшилт ба гелийн тунадасжилтаас гарах дотоод дулаан."); }
    },
    tick(dt) { tH += dt * 1.5; if (b) b.spin((TAU * tH) / (B[key].rot || (B[key].per || 1) * 24)); },
    read() { const te = Teq(); return [["Нарны урсгал S", sci(flux(), 4), "Вт/м²"], ["T тэнцвэр", te.toFixed(1) + " K (" + Math.round(te - 273.15) + " °C)"], ["Нарны доорх цэг", Math.round(Tss()), "K"], ["Нарны харагдах диаметр", (2 * Math.atan(B.sun.r / (dof() * AUkm)) * R2D).toFixed(3), "°"], ["Гэрэл хүрэх хугацаа", fmt.time((dof() * C.AU) / C.c)]]; },
  };
} };

/* ======================= m03 — Гаригуудын дагуулууд ======================= */
const MSYS = { jupiter: ["io", "europa", "ganymede", "callisto"], saturn: ["mimas", "enceladus", "tethys", "dione", "rhea", "titan", "iapetus"], uranus: ["miranda", "ariel", "umbriel", "titania", "oberon"], neptune: ["triton"], earth: ["moon"], mars: ["phobos", "deimos"], pluto: ["charon"] };
const MREF = { jupiter: 2, saturn: 4, uranus: 3, neptune: 0, earth: 0, mars: 1, pluto: 0 }; // эхний харагдацын өргөнийг тодорхойлох дагуулын дугаар
const MCOL = ["#2563eb", "#e11d48", "#16a34a", "#d97706", "#7c3aed", "#0891b2", "#64748b"];
const M_RATES = [0.25, 1 / 48, 1 / 12, 1, 4];
MODES.m03 = { title: "Гаригуудын дагуулууд", scene: { unit: 1e9, clock: { jd: SP.jdOf(2026, 3, 1), rate: 0.25, show: true }, sky: { mw: 0.55 }, ambient: 0.02 }, make(S, X) {
  const T = S.T, sys = S.system({ scale: "true", bodies: Object.keys(MSYS), moons: MSYS, spots: 0.3 });
  const toSun = new T.Vector3(), pole = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), rel = new T.Vector3();
  let sel = 0, meas = null, tD = 0, lastJd = S.clock.jd, lastIdx = -1, done = new Set();
  const rad = S.line([[0, 0, 0], [1, 0, 0]], { color: "#ffd166", opacity: 0.9 }); rad.frustumCulled = false;
  const P = () => sys.b[X.p.sys] || sys.b.jupiter, moons = () => sys.moonsOf[P().k], per = (m) => Math.abs(B[m.k].per);
  function basis() { const p = P(); toSun.copy(p.pos).negate().normalize(); pole.set(0, 1, 0).applyQuaternion(p.tiltG.quaternion); e1.crossVectors(pole, toSun); if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0); e1.normalize(); e2.crossVectors(pole, e1).normalize(); }
  function view(sec) {
    const p = P(), ms = moons(), a = B[ms[Math.min(MREF[p.k], ms.length - 1)].k].a / 1e6, D = S.fit(2.5 * a, 1.1 * a); basis();
    const v = X.p.view === "top" ? pole.clone().multiplyScalar(D).addScaledVector(toSun, D * 0.04) : toSun.clone().multiplyScalar(D).addScaledVector(pole, D * 0.1);
    S.view({ focus: p.k, pos: [v.x, v.y, v.z], target: [0, 0, 0] }, sec);
  }
  function autoRate() { const want = per(moons()[0]) / 5, rt = M_RATES.reduce((a, c) => (Math.abs(Math.log(c / want)) < Math.abs(Math.log(a / want)) ? c : a)); X.setParam("rate", rt); S.clock.rate = rt; }
  function card() { const m = moons()[sel], d = B[m.k], p = P(); S.card(`<h5>Хэмжих дагуул: ${esc(d.n)}</h5><table><tr><td>Эх гариг</td><td>${esc(p.n)} (${moons().length} том дагуул)</td></tr><tr><td>Радиус</td><td>${fmt.num(d.r, 4)} км</td></tr><tr><td>Гаригтай харьцуулсан хэмжээ</td><td>${((d.r / B[p.k].r) * 100).toFixed(2)} %</td></tr></table><small>Шар шугам — гаригаас сонгосон дагуул хүртэлх радиус-вектор. Дагуул дээр дарж очиж болно.</small>`); }
  function setSys() { sel = 0; meas = null; tD = 0; lastIdx = -1; X.plotClear(); try { X.chartCfg({ series: moons().map((m, i) => ({ n: m.n, c: MCOL[i] })) }); } catch {} autoRate(); view(0); card(); }
  S.nav.onSelect = (b) => { const i = b ? moons().indexOf(b) : -1; if (i >= 0 && !meas) { sel = i; card(); } };
  return {
    goal: "Гаригийн дагуулуудыг <b>Галилей шиг хажуугаас нь</b> ажиглаж, дагуул бүр гаригаасаа хэрхэн холдож ойртохыг графикт буулгана. Тойрох үеүдийг хэмжиж, дагуулуудын хооронд <b>резонанс</b> (үеийн бүхэл тоон харьцаа) байгаа эсэхийг шалгана.",
    kit: ["Бодит масштабын 7 гаригийн систем (JPL-ийн элемент, 27 биет)", "Хажуугийн харагдац — Нарны зүгээс (дурангаар харахтай адил)", "Радиус-вектор (шар шугам), өнцөг тоологч", "Хазайлт – хугацааны график (синусоид)"],
    theory: "Дугуй тойрог замыг хажуугаас харахад дагуулын гаригаас хазайх зай <b>x(t) = a·sin(2π·t/T)</b> — далайц нь тойрог замын радиус a, үе нь тойрох үе T.<br><b>Резонанс:</b> хоёр дагуулын үеийн харьцаа бүхэл тоонуудын харьцаатай тэнцэх. Ио : Европа : Ганимед = 1 : 2 : 4 (Лапласын резонанс) — Ио 4 тойроход Европа 2, Ганимед 1 тойрно. Давтагдах таталцлын түлхэлт Иогийн тойрог замыг зууван байлгаж, түрлэгийн халалтаар галт уулсыг нь тэжээдэг.<br>Ихэнх том дагуул <b>түрлэгээр түгжигдсэн</b>: эргэх үе = тойрох үе, гариг руугаа үргэлж нэг талаараа харна.",
    safety: "Зай ба хэмжээ бодит харьцаатай тул дагуулууд гэрэлтсэн цэг мэт харагдана — дээр нь дарж ойртоно. Дагуулын тойрог замыг гаригийн экваторын хавтгайд дугуй гэж авсан (Сар — хялбар онолоор). Цагийг хурдасгасан.",
    steps: ["Системээ сонгож, дагуулууд гаригийн хоёр талд нааш цааш «савлахыг» ажигла.", "Графикт дагуул бүрийн синусоид зурагдана: далайц ба үеийг харьцуул.", "«Тойрох үеийг хэмжих» товчоор сонгосон дагуулын бүтэн тойролтыг хэмж (дараагийн дагуул автоматаар сонгогдоно).", "Системийн бүх дагуулыг хэмжиж T / T₁ баганаас бүхэл тоон харьцааг хай.", "Харагдацыг «Туйл дээрээс» болгож тойрог замуудыг дээрээс нь хар; өөр гаригийн системд давт."],
    params: [
      { k: "sys", n: "Гаригийн систем", opts: Object.keys(MSYS).map((k) => [k, B[k].n + " (" + MSYS[k].length + ")"]), v: "jupiter" },
      { k: "view", n: "Харагдац", opts: [["edge", "Хажуугаас (Нарны зүгээс)"], ["top", "Туйл дээрээс"]], v: "edge" },
      { k: "rate", n: "Цагийн хурд", opts: SPEED(M_RATES), v: 0.25 },
    ],
    actions: [{ k: "meas", n: "Тойрох үеийг хэмжих", pri: true, icon: "timer" }, { k: "next", n: "Дараагийн дагуул", icon: "arrow" }, { k: "home", n: "Системийг бүхэлд нь харах", icon: "eye" }],
    chart: { x: "Хугацаа, хоног", y: "Гаригаас хазайлт, гаригийн радиусаар", type: "line", series: MCOL.map((c, i) => ({ n: i + 1 + "-р дагуул", c })) },
    cols: ["Дагуул", "Гариг", "a, гаригийн R", "a, мян. км", "T, хоног", "T / T₁", "v, км/с", "Хэмжээ, гаригийн %"],
    reset() { done = new Set(); lastJd = S.clock.jd; setSys(); },
    onParam(k, v) { if (k === "sys") { setSys(); X.step(0); } else if (k === "view") { view(1.2); if (v === "top") X.step(4); } else if (k === "rate") { if (!meas) S.clock.rate = +v; } },
    onAction(k) {
      if (k === "home") { view(0.8); return; }
      if (k === "next") { if (meas) { X.note("Хэмжилт дуустал хүлээнэ үү."); return; } sel = (sel + 1) % moons().length; card(); return; }
      if (meas) return; const m = moons()[sel]; basis(); rel.copy(m.pos).sub(P().pos);
      meas = { m, a1: e1.clone(), a2: e2.clone(), last: 0, sw: 0, jd0: S.clock.jd, pj: S.clock.jd, as: 0, an: 0 }; meas.last = Math.atan2(rel.dot(meas.a2), rel.dot(meas.a1));
      S.clock.rate = per(m) / 5; X.note(B[m.k].n + ": нэг бүтэн тойролтыг хэмжиж байна…");
    },
    tick() {
      const jd = S.clock.jd, p = P(), ms = moons(); tD += jd - lastJd; lastJd = jd; basis();
      const m0 = ms[sel], ps = rad.geometry.attributes.position; ps.setXYZ(0, p.pos.x, p.pos.y, p.pos.z); ps.setXYZ(1, m0.pos.x, m0.pos.y, m0.pos.z); ps.needsUpdate = true;
      const idx = Math.floor(tD / (per(ms[0]) / 36)); if (idx !== lastIdx) { lastIdx = idx; for (let i = 0; i < ms.length && i < 7; i++) { rel.copy(ms[i].pos).sub(p.pos); X.plot(i, +tD.toFixed(4), +(rel.dot(e1) / p.r).toFixed(3)); } }
      if (meas) { rel.copy(meas.m.pos).sub(p.pos); const a = Math.atan2(rel.dot(meas.a2), rel.dot(meas.a1)), d = wrapPi(a - meas.last), pj = meas.pj; meas.last = a; meas.sw += Math.abs(d); meas.pj = jd; meas.as += rel.length(); meas.an++;
        if (meas.sw >= TAU) { const over = Math.abs(d) > 0 ? (meas.sw - TAU) / Math.abs(d) : 0, Tm = jd - meas.jd0 - over * (jd - pj), m = meas.m, dd = B[m.k], aU = meas.as / meas.an, akm = aU * 1e6; meas = null; S.clock.rate = +X.p.rate;
          if (!done.has(m.k)) { done.add(m.k); X.row([dd.n, p.n, +(aU / p.r).toFixed(2), +(akm / 1000).toFixed(1), +Tm.toFixed(Tm < 10 ? 4 : 3), +(Tm / per(ms[0])).toFixed(3), +((TAU * akm) / (Tm * 86400)).toFixed(2), +((dd.r / B[p.k].r) * 100).toFixed(2)]); }
          X.step(2); X.note(dd.n + ": T = " + fmt.time(Tm * 86400)); sel = (sel + 1) % ms.length; card();
          const n = ms.filter((q) => done.has(q.k)).length; if (n >= Math.min(3, ms.length)) { X.step(3);
            X.result(p.k === "jupiter" ? "<b>Бархасбадийн систем:</b> Ио : Европа : Ганимед-ийн үе ≈ <b>1 : 2 : 4</b> (1.769 : 3.551 : 7.155 хоног) — Лапласын резонанс. Каллисто (16.69 хоног) резонанст ороогүй. Графикт Иогийн 4 долгионд Европагийн 2, Ганимедийн 1 долгион яг таарна."
              : p.k === "saturn" ? "<b>Санчирын систем:</b> Мимас : Тефия ≈ 1 : 2 ба Энцелад : Диона ≈ 1 : 2 резонанстай (T / T₁ = 1, 1.45, 2.00, 2.90). Энцеладын мөсөн гейзерийг Дионатай резонансаас үүсэх түрлэгийн халалт тэжээдэг. Титан Буд гаригаас том."
              : "<b>" + esc(p.n) + ":</b> дагуул гаригаасаа хол байх тусам удаан тойрно (T² ∝ a³). T / T₁ харьцаа бүхэл тоонд ойр бол резонанс бий. Сар Дэлхийн радиусын 27 %, Харон Плутоны 51 % — эдгээр нь «давхар гариг»-т ойр системүүд."); } } }
    },
    read() { const p = P(), m = moons()[sel], d = B[m.k]; rel.copy(m.pos).sub(p.pos); return [["Сонгосон дагуул", d.n], ["Гаригаас зай", fmt.num(rel.length() * 1e3, 4), "мян. км"], ["Хажуугийн хазайлт x", (rel.dot(e1) / p.r).toFixed(2), "R"], ["Тойрсон өнцөг", meas ? Math.round(meas.sw * R2D) : "—", "°"], ["Өнгөрсөн", fmt.time(tD * 86400)]]; },
    busy: () => !!meas, snap: () => ({ sel, tD }), load(s) { if (Number.isInteger(s.sel) && s.sel >= 0 && s.sel < moons().length && !meas) sel = s.sel; if (Number.isFinite(s.tD)) tD = s.tD; },
  };
} };

/* ======================= m04 — Одой гаригууд ======================= */
// ax — гурван тэнхлэгийн урт (км), eq — гидростатик тэнцвэрт хэлбэртэй эсэх, moons — [түлхүүр, нэр, r км, a км, үе хоног].
// Эх сурвалж: NASA/JPL SSD; Плутон — Stern нар (2015, Science 350); Хаумеа ба цагираг — Ortiz нар (2017, Nature 550); Эрис/Дисномиа — Brown & Butler (2018);
// Макемаке/MK2 — Parker нар (2016; тойрог зам ойролцоо); Церера, Веста — Dawn (Russell нар 2012, 2016). Π — Margot (2015), AJ 150:185: Π = 807·m / (M★^2.5 · a^1.125).
const DW = {
  pluto: { ax: [2376.6, 2376.6, 2376.6], eq: true, moons: [["charon"], ["nix", "Никс", 20, 48694, 24.855], ["hydra", "Гидра", 19, 64738, 38.202]] },
  ceres: { ax: [964.4, 964.2, 891.8], eq: true, moons: [] },
  eris: { ax: [2326, 2326, 2326], eq: true, moons: [["dysnomia", "Дисномиа", 350, 37273, 15.786]] },
  haumea: { ax: [2322, 1704, 1138], eq: true, moons: [["namaka", "Намака", 85, 25657, 18.28], ["hiiaka", "Хииака", 160, 49880, 49.12]] },
  makemake: { ax: [1434, 1434, 1420], eq: true, moons: [["mk2", "MK2", 87, 21000, 12.4]] },
  vesta: { ax: [572.6, 557.2, 446.4], eq: false, moons: [] },
  mercury: { ax: [4879.4, 4879.4, 4879.4], eq: true, moons: [] },
  mars: { ax: [6792.4, 6792.4, 6752.4], eq: true, moons: [] },
};
const DW_RATES = [0.25, 1 / 24, 1, 4];
MODES.m04 = { title: "Одой гаригууд", scene: { unit: 1e6, sun: { pos: [-5.9e6, 0, 1.8e6], r: 695.7 }, sky: { mw: 0.55 }, ambient: 0.035 }, make(S, X) {
  const T = S.T, holder = new T.Group(), v1 = new T.Vector3(); S.root.add(holder);
  let main = null, key = "", R0 = 1, moons = [], aux = [], marks = [], tD = 0, done = new Set(), nReal = 0, kinds = new Set();
  const kM = () => Math.pow(10, +X.p.lgk || 0), mE = () => (B[key].m * kM()) / C.Mearth, aNow = () => +X.p.a, PI = () => (807 * mE()) / Math.pow(aNow(), 1.125);
  const rNow = () => R0 * Math.cbrt(kM()), isHyp = () => kM() > 1.001 || Math.abs(aNow() - B[key].a) > 0.06;
  const round = () => DW[key].eq || rNow() * 1000 >= 400;
  const cls = () => (!round() ? "жижиг биет (тэнцвэрт хэлбэргүй)" : PI() > 1 ? "гариг" : "одой гариг");
  function shape() { const ax = DW[key].ax, mean = B[key].r * 2, r = main.r; main.mesh.scale.set((r * ax[0]) / mean, (r * ax[2]) / mean, (r * ax[1]) / mean); }
  function frame(sec) { const r = main.r, a0 = moons.length ? moons[0].a : 0, w = clamp(2.7 * a0, 7 * r, 45 * r); S.frame({ center: [0, 0, 0], w, h: w * 0.5, dir: [-0.55, 0.3, 0.78] }, sec); }
  function sunAt() { const a = aNow() * AUm; S.setSun({ pos: [-a * 0.955, 0, a * 0.29], r: 695.7, on: true }); }
  function card() { const d = B[key], dw = DW[key]; S.card(`<h5>${esc(d.n)}</h5><table><tr><td>Хэмжээс</td><td>${dw.ax.map((q) => fmt.num(q, 4)).join(" × ")} км</td></tr><tr><td>Масс</td><td>${fmt.sci(d.m, 3)} кг</td></tr><tr><td>Тойрог зам</td><td>a = ${fmt.num(d.a, 4)} а.н., e = ${d.e}</td></tr><tr><td>Эргэх үе</td><td>${fmt.time(Math.abs(d.rot) * 3600)}</td></tr><tr><td>Дагуул</td><td>${dw.moons.length ? dw.moons.map((m) => esc(m[1] || B[m[0]].n)).join(", ") : "байхгүй"}</td></tr></table>`); }
  function build() {
    if (main) main.remove(); for (const m of moons) m.b.remove(); moons = []; for (const o of aux) kill(o); aux = []; for (const m of marks) m.remove(); marks = [];
    key = X.p.body; const d = B[key], dw = DW[key]; R0 = d.r / 1000; X.setParam("lgk", 0); X.setParam("a", +d.a.toFixed(1)); tD = 0;
    const o = { r: R0 }; if (key === "haumea") o.rings = { inner: 2.88, outer: 2.99, color: "#c9c9c9", opacity: 0.6, seed: 5 };
    main = S.planet(key, o); shape(); holder.quaternion.copy(main.tiltG.quaternion);
    const f = key === "pluto" ? B.charon.m / (B.pluto.m + B.charon.m) : 0;
    dw.moons.forEach((q, i) => {
      const mb = q.length === 1 ? S.planet(q[0], { r: B[q[0]].r / 1000, parent: main }) : S.body({ k: q[0], n: q[1], r: q[2] / 1000, proc: "ice", color: "#a8a49d", parent: main, seed: 11 + i * 7 });
      const a = (q.length === 1 ? B[q[0]].a : q[3]) / 1000, P = q.length === 1 ? Math.abs(B[q[0]].per) : q[4], ao = i === 0 && f ? a * (1 - f) : a;
      const c = S.circle(1, { parent: holder, color: "#8fa3c4", opacity: 0.4, n: 160 }); c.scale.setScalar(ao); aux.push(c); moons.push({ b: mb, a, ao, P, ph: i * 2.1, lock: q.length === 1 });
    });
    if (f) { const a = moons[0].a, c = S.circle(1, { parent: holder, color: "#fbbf24", opacity: 0.7, n: 96 }); c.scale.setScalar(a * f); aux.push(c);
      aux.push(S.line([[-0.5, 0, 0], [0.5, 0, 0], [0, -0.5, 0], [0, 0.5, 0], [0, 0, -0.5], [0, 0, 0.5]], { color: "#fbbf24", opacity: 0.95, segments: true }));
      marks.push(S.mark(new T.Vector3(0, -2.2, 0), "Массын төв (Плутоны гадна!)", { color: "#fbbf24" })); }
    sunAt(); move(); frame(0); card();
  }
  function move() {
    const d = B[key], sp = (TAU * tD * 24) / (d.rot || 24); main.spin(sp); const q = main.tiltG.quaternion, f = key === "pluto" ? B.charon.m / (B.pluto.m + B.charon.m) : 0;
    for (let i = 0; i < moons.length; i++) { const m = moons[i], an = m.lock ? sp : m.ph + (TAU * tD) / m.P; v1.set(Math.cos(an), 0, -Math.sin(an)).applyQuaternion(q); m.b.pos.copy(v1).multiplyScalar(m.ao); if (m.lock) m.b.spin(an + Math.PI);
      if (i === 0 && f) main.pos.copy(v1).multiplyScalar(-m.a * f); }
    if (!f) main.pos.set(0, 0, 0);
  }
  return {
    goal: "Плутон яагаад гариг биш вэ? Одой гаригууд дээр «очиж» хэлбэр, дагуул, эргэлтийг нь ажиглан, ОУАХ-ны <b>гурван шалгуур</b>-аар шалгана: Нарыг тойрдог уу, бөөрөнхий юу, <b>тойрог замаа цэвэрлэсэн үү</b> (Марготын Π ялгаварлагч).",
    kit: ["5 одой гариг, Веста, Буд, Ангараг — бодит хэмжээ, хэлбэр, дагуулууд (1 нэгж = 1000 км)", "Хэлбэр хэмжигч (гурван тэнхлэг)", "Π ялгаварлагчийн тооцоолуур: Π = 807·m / a<sup>9/8</sup>", "Масс ба тойрог замыг өөрчлөх «таамаг туршилт»"],
    theory: "<b>ОУАХ (2006)-ны тодорхойлолт:</b> гариг нь (1) Нарыг тойрдог, (2) өөрийн таталцлаар бөөрөнхий (гидростатик тэнцвэрт) болсон, (3) тойрог замынхаа орчмыг жижиг биетээс <b>цэвэрлэсэн</b> биет. Зөвхөн (1), (2)-ыг хангавал <b>одой гариг</b>.<br><b>Марготын шалгуур (2015):</b> Π = 807·m / a<sup>9/8</sup> (m — Дэлхийн массаар, a — а.н.). Π > 1 бол биет Нарны насны хугацаанд тойрог замаа цэвэрлэж чадна. Дэлхий: Π ≈ 810, Ангараг: 54, Плутон: 0.03.<br>Мөсөн биет ≈ 400 км, чулуун биет ≈ 600 км-ээс том диаметртэй бол таталцал нь материалын бат бөхийг давж бөөрөнхий болно. Хаумеа 3.9 цагт нэг эргэдэг тул зуйван — гэхдээ энэ нь тэнцвэрт хэлбэр.<br>Плутон–Харон: массын төв нь Плутоны гадна (төвөөс 2 130 км) — жинхэнэ «давхар одой гариг».",
    safety: "Дагуулын тойрог замыг дугуй, эх биетийн экваторын хавтгайд гэж авсан; жижиг дагуулын хэмжээ ойролцоо. Масс үржүүлэхэд нягт тогтмол гэж үзэн радиусыг ∛k дахин өсгөнө. Эрис, Хаумеа, Макемакегийн гадаргын зураг байхгүй тул процедур загвар.",
    steps: ["Плутоныг ажигла: Плутон ба Харон хоёулаа шар загалмай (массын төв)-г тойрно.", "«Шалгуураар шалгаж бүртгэх» товчоор Плутоныг бүртгэ: Π < 1 → одой гариг.", "Церера, Эрис, Хаумеа, Макемаке, Веста, Буд, Ангарагийг бүртгэж графикт Π = 1 шугамын хоёр талд хэрхэн хуваагдахыг хар.", "«Массыг үржүүлэх» гулсуураар Плутон гариг болоход хэд дахин хүнд байх ёстойг ол, бүртгэ.", "Ангарагийг 40 а.н.-д аваачвал гариг хэвээр үлдэх үү? Турш."],
    params: [
      { k: "body", n: "Биет", opts: ["pluto", "ceres", "eris", "haumea", "makemake", "vesta", "mercury", "mars"].map((k) => [k, B[k].n]), v: "pluto" },
      { k: "lgk", n: "Массыг үржүүлэх: lg k", min: 0, max: 3, step: 0.05, v: 0 },
      { k: "a", n: "Нарнаас зай a", u: "а.н.", min: 0.3, max: 70, step: 0.1, v: 39.5 },
      { k: "rate", n: "Цагийн хурд", opts: SPEED(DW_RATES), v: 0.25 },
    ],
    actions: [{ k: "rec", n: "Шалгуураар шалгаж бүртгэх", pri: true, icon: "plus" }, { k: "real", n: "Бодит утгад буцаах", icon: "reset" }, { k: "home", n: "Системийг бүхэлд нь харах", icon: "eye" }],
    chart: { x: "lg a (а.н.)", y: "lg Π", type: "scatter", series: [{ n: "Бодит биет", c: "#2563eb" }, { n: "Таамаг биет", c: "#d97706" }], lines: [{ y: 0, n: "Π = 1 — гаригийн босго", c: "#e11d48" }] },
    cols: ["Биет", "D, км", "M, M⊕", "a, а.н.", "Π", "Бөөрөнхий", "Ангилал"],
    reset() { done = new Set(); nReal = 0; kinds = new Set(); build(); },
    onParam(k) { if (k === "body") { build(); X.step(0); } else if (k === "lgk") { main.setR(rNow()); shape(); frame(0); } else if (k === "a") sunAt(); },
    onAction(k) {
      if (k === "home") { frame(0.8); return; }
      if (k === "real") { X.setParam("lgk", 0); X.setParam("a", +B[key].a.toFixed(1)); main.setR(R0); shape(); sunAt(); frame(0); return; }
      const hyp = isHyp(), id = key + "|" + (+X.p.lgk).toFixed(2) + "|" + aNow().toFixed(1); if (done.has(id)) { X.note("Энэ тохиргоог аль хэдийн бүртгэсэн."); return; } done.add(id);
      const a = hyp ? aNow() : B[key].a, pi = (807 * mE()) / Math.pow(a, 1.125), c = !round() ? cls() : pi > 1 ? "гариг" : "одой гариг";
      X.row([B[key].n + (hyp ? " (×" + fmt.num(kM(), 3) + ", " + a.toFixed(1) + " а.н.)" : ""), Math.round(rNow() * 2000), fmt.sci(mE(), 3), +a.toFixed(2), sci(pi, 2), round() ? "тийм" : "үгүй", c]);
      X.plot(hyp ? 1 : 0, +Math.log10(a).toFixed(3), +Math.log10(pi).toFixed(3)); X.step(1);
      if (hyp) X.step(pi > 1 && B[key].kind === "dwarf" ? 3 : 4); else { nReal++; kinds.add(c); }
      if (nReal >= 5 && kinds.size >= 2) { X.step(2); X.result("Гаригууд ба одой гаригуудын Π <b>1000 – 100 000 дахин</b> ялгаатай: Буд ≈ 130, Ангараг ≈ 54, харин Церера ≈ 0.04, Плутон ≈ 0.03, Эрис ≈ 0.02. Завсрын биет байхгүй тул ангилал хоёрдмол утгагүй. Плутон бөөрөнхий, Нарыг тойрдог ч Койперийн бүсийн олон мянган биетийн дунд оршдог — тойрог замаа цэвэрлээгүй. Гариг болохын тулд ≈ 36 дахин хүнд байх ёстой. Веста бөөрөнхий биш тул одой гариг ч биш."); }
    },
    tick(dt) { tD += dt * (+X.p.rate || 0.25); if (main) move(); },
    read() { const dw = DW[key], pi = PI(); return [["Диаметр", fmt.num(rNow() * 2000, 4), "км"], ["Масс", fmt.sci(mE(), 3), "M⊕"], ["Π (Маргот)", sci(pi, 2)], ["Гариг болоход", pi < 1 ? "масс × " + fmt.num(1 / pi, 2) : "хангалттай"], ["Тэнхлэгийн харьцаа c/a", (dw.ax[2] / dw.ax[0]).toFixed(2)], ["Ангилал", cls()]]; },
    snap: () => ({ tD }), load(s) { if (Number.isFinite(s.tD)) tD = s.tD; },
  };
} };

/* ======================= m05 — Астероидын бүс (Кирквудын завсар) ======================= */
const KIRK = [[2.0647, "4:1"], [2.5013, "3:1"], [2.8246, "5:2"], [2.9575, "7:3"], [3.2776, "2:1"]]; // a = a♃·(q/p)^(2/3), a♃ = 5.2029 а.н. (Бархасбадьтай дундаж хөдөлгөөний резонанс)
const TJUP = B.jupiter.per / YEAR;
MODES.m05 = { title: "Астероидын бүс", scene: { unit: 1e9, clock: { jd: SP.jdOf(2026, 1, 1), rate: 182.625, show: true }, sky: { mw: 0.5 } }, make(S, X) {
  const T = S.T, sys = S.system({ scale: "true", bodies: ["mars", "jupiter", "ceres"], spots: 0.3 });
  const vesta = S.planet("vesta", { r: B.vesta.r / 1e6 }), test = S.body({ k: "test", n: "Туршилтын астероид", r: 0.00006, proc: "rocky", color: "#c9b48f", prio: 6 });
  const N = S.lo ? 4500 : 14000, Z = [[2.0647, 2.5013, 0.3], [2.5013, 2.8246, 0.33], [2.8246, 2.9575, 0.12], [2.9575, 3.2776, 0.25]];
  const belts = Z.map((z, i) => S.belt({ n: Math.round(N * z[2]), rIn: (z[0] + 0.022) * AUg, rOut: (z[1] - 0.022) * AUg, thick: 0.05, color: "#cdbb9d", v: 11497, size: 0.5, seed: 53 + i * 9, gain: 1.5, floor: 1 }));
  const troG = new T.Group(); S.root.add(troG);
  { const n = S.lo ? 500 : 1400, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), rnd = SP.rng(909);
    for (let i = 0; i < n; i++) { const an = (i % 2 ? 1 : -1) * (60 + SP.gauss(rnd) * 9) * D2R, r = 5.2029 * AUg * (1 + SP.gauss(rnd) * 0.03), k = 0.4 + rnd() * 0.5; pos[i * 3] = r * Math.cos(an); pos[i * 3 + 1] = SP.gauss(rnd) * 0.1 * r; pos[i * 3 + 2] = -r * Math.sin(an); col[i * 3] = 0.62 * k; col[i * 3 + 1] = 0.7 * k; col[i * 3 + 2] = 0.6 * k; }
    S.points(pos, col, 0.5, { parent: troG, gain: 1.4, clamp: [1.3, 5], floor: 1 }); }
  const ring = S.circle(1, { color: "#fbbf24", opacity: 0.85, n: 256 }), jl = S.line([[0, 0, 0], [1, 0, 0]], { color: "#f59e0b", opacity: 0.4 }); jl.frustumCulled = false; ring.frustumCulled = false;
  const NC = 9, cg = new T.BufferGeometry(); cg.setAttribute("position", new T.BufferAttribute(new Float32Array(NC * 3), 3)); cg.setDrawRange(0, 0);
  const cpts = new T.Points(cg, new T.PointsMaterial({ color: 0xffe066, size: 9, sizeAttenuation: false, depthTest: false, transparent: true })); cpts.frustumCulled = false; cpts.renderOrder = 9; S.root.add(cpts);
  const gmarks = KIRK.map(([a, n], i) => { const az = (i % 2 ? 22 : 8) * D2R; return S.mark(new T.Vector3(a * AUg * Math.cos(az), 0, a * AUg * Math.sin(az)), n, { color: "#fca5a5" }); });
  const tro = [S.mark(() => tp[0], "Трояны бүлэг L4", { color: "#a7c4a0" }), S.mark(() => tp[1], "Трояны бүлэг L5", { color: "#a7c4a0" })], tp = [new T.Vector3(), new T.Vector3()];
  let a = 2.7, th0 = 0.6, jdRef = S.clock.jd, meas = null, lons = [], nrow = 0, sawRes = false, sawFree = false;
  const Ty = () => Math.pow(a, 1.5), syn = () => 1 / (1 / Ty() - 1 / TJUP), thA = (jd) => th0 + (TAU * (jd - jdRef)) / (Ty() * YEAR), lonJ = () => Math.atan2(-sys.b.jupiter.pos.z, sys.b.jupiter.pos.x);
  const nearRes = () => KIRK.find((k) => Math.abs(k[0] - a) < 0.012);
  function distinct() { const cl = []; for (const l of lons) if (!cl.some((c) => Math.abs(wrapPi(l - c)) < 14 * D2R)) cl.push(l); return cl.length; }
  function applyA() { const th = thA(S.clock.jd); a = clamp(+X.p.a, 2, 3.5); th0 = th; jdRef = S.clock.jd; ring.scale.setScalar(a * AUg); meas = null; lons = []; cg.setDrawRange(0, 0); S.clock.rate = +X.p.rate; }
  function addConj(l) { const i = lons.length; if (i >= NC) return; lons.push(l); cg.attributes.position.setXYZ(i, a * AUg * Math.cos(l), 0, -a * AUg * Math.sin(l)); cg.attributes.position.needsUpdate = true; cg.setDrawRange(0, i + 1); }
  function finish() {
    const n = distinct(), r = nearRes(); meas = null; S.clock.rate = +X.p.rate; nrow++; if (r) sawRes = true; else sawFree = true;
    X.row([a.toFixed(3), +Ty().toFixed(3), +(TJUP / Ty()).toFixed(3), +syn().toFixed(2), n, r ? r[1] + " резонанс" : "—"]); X.plot(0, +a.toFixed(3), n); X.step(1);
    X.note(r ? "Зэрэгцээ ердөө " + n + " цэгт давтагдлаа — резонанс " + r[1] : "Зэрэгцээний цэгүүд тойрог замаар тархлаа (" + n + " өөр цэг)");
    if (r) X.step(2); if (nrow >= 4 && sawRes && sawFree) { X.step(3); X.result("Резонансын бус тойрог замд Бархасбадьтай зэрэгцэх цэгүүд тойрог замын турш <b>жигд тарж</b>, түлхэлтүүд бие биеэ хааж арилна. Харин T♃/T = 3, 5/2, 7/3, 2 үед зэрэгцээ <b>яг ижил 1–4 цэгт</b> давтагдана: түлхэлт нэг чиглэлд хуримтлагдаж, сая сая жилийн дотор тойрог замыг сунгаж (хазгай төв өсөж) астероидыг бүсээс зайлуулна. Ингэж <b>Кирквудын завсар</b> (2.50, 2.82, 2.96, 3.28 а.н.) үүссэн — бүсийн зураг дээрх харанхуй цагиргууд."); }
  }
  return {
    goal: "Астероидын бүсэд яагаад хоосон цагиргууд — <b>Кирквудын завсар</b> байдгийг туршилтаар тайлбарлана. Туршилтын астероидыг янз бүрийн зайд тавьж, Бархасбадьтай <b>зэрэгцэх (ойртох) цэгүүд</b> тойрог замын хаана давтагдахыг бүртгэнэ.",
    kit: ["Бодит масштабын загвар: Нар, Ангараг, Бархасбадь, Церера, Веста (1 нэгж = 1 сая км)", "Кеплерийн хөдөлгөөнтэй бүсийн " + fmt.num(N, 3) + " бөөм, Трояны бүлгүүд", "Туршилтын астероид (шар тойрог зам), зэрэгцээний тэмдэглэгч (шар цэг)", "Резонансын тооцоолуур"],
    theory: "Кеплерийн 3-р хууль: T = a<sup>1.5</sup> жил. Бархасбадь T♃ = 11.86 жил.<br><b>Резонанс p:q</b> — астероид p тойроход Бархасбадь q тойрно: a = a♃·(q/p)<sup>2/3</sup>. 3:1 → 2.50 а.н., 5:2 → 2.82, 7:3 → 2.96, 2:1 → 3.28 а.н.<br><b>Зэрэгцээний (синод) үе:</b> 1/S = 1/T − 1/T♃. Дараалсан зэрэгцээ хоорондын уртрагийн шилжилт 360°·S/T♃. Резонанст энэ шилжилт 360°-ын бүхэл хуваагч тул зэрэгцээ p − q цэгт л давтагдана.<br>Бүсийн нийт масс Сарны массын ≈ 3 % (ойролцоо), үүний гуравны нэг нь Церера. Астероидууд хоорондоо дунджаар сая км-ээр алслагдсан — хөлгүүд саадгүй нэвтэрдэг.",
    safety: "Астероидын тойрог замыг дугуй гэж авсан; зөвхөн зэрэгцээний геометрийг харуулна — тойрог зам бодитоор сунах үйл явц сая сая жил үргэлжилдэг. Бүсийн бөөмсийн тоо бодит (сая гаруй) тооноос хамаагүй бага, завсрыг тодруулж дүрсэлсэн. Бодит масштабт Церера, Веста цэг мэт — дээр нь дарж очно.",
    steps: ["Бүсийн зургаас харанхуй цагиргуудыг (3:1, 5:2, 7:3, 2:1 шошготой) ол.", "a = 2.70 а.н.-д «Зэрэгцээг хэмжих» дар: 9 зэрэгцээний шар цэг хаана буухыг ажигла.", "«Резонанс» сонголтоос 3:1-ийг сонгож дахин хэмж — цэгүүд хэдэн газарт давхцах вэ?", "5:2, 7:3, 2:1 ба завсрын 2–3 утгад давтаж графикаа бүрдүүл.", "Церера эсвэл Веста руу нисэж очоод бүсийн дотроос эргэн тойрноо хар."],
    params: [
      { k: "res", n: "Резонанс", opts: [["free", "Гараар (гулсуураар)"]].concat(KIRK.slice(1).map(([v, n]) => [n, n + " (" + v.toFixed(2) + " а.н.)"])), v: "free" },
      { k: "a", n: "Их хагас тэнхлэг a", u: "а.н.", min: 2, max: 3.5, step: 0.001, v: 2.7 },
      { k: "rate", n: "Цагийн хурд", opts: [[182.625, "0.5 жил/с"], [36.525, "0.1 жил/с"], [730.5, "2 жил/с"]], v: 182.625 },
      { k: "belt", n: "Бүсийн бөөмс", bool: true, v: true },
    ],
    actions: [{ k: "meas", n: "Зэрэгцээг хэмжих", pri: true, icon: "timer" }, { k: "home", n: "Бүсийг бүхэлд нь харах", icon: "eye" }],
    chart: { x: "a, а.н.", y: "Ялгаатай зэрэгцээний цэг (9-өөс)", type: "scatter", xr: [2, 3.5], yr: [0, 9], series: [{ n: "Туршилт", c: "#2563eb" }], lines: KIRK.map(([x, n]) => ({ x, n, c: "#e11d48" })) },
    cols: ["a, а.н.", "T, жил", "T♃ / T", "S, жил", "Ялгаатай цэг", "Резонанс"],
    reset() { nrow = 0; sawRes = sawFree = false; th0 = 0.6; jdRef = S.clock.jd; a = +X.p.a; applyA(); for (const b of belts) b.points.visible = !!X.p.belt;
      S.frame({ center: [0, 0, 0], w: 11.8 * AUg, h: 7.2 * AUg, dir: [0, 0.8, 0.6] }, 0);
      S.card("<h5>Астероидын бүс</h5><table><tr><td>Байрлал</td><td>2.1 – 3.3 а.н.</td></tr><tr><td>Хамгийн том биет</td><td>Церера (940 км), Веста (525 км)</td></tr><tr><td>Улаан шошго</td><td>Бархасбадьтай резонанс p:q</td></tr></table><small>Шар шугам: Нар → Бархасбадь. Шар цэг: зэрэгцээ болсон газар.</small>"); },
    onParam(k, v) {
      if (k === "res") { if (v !== "free") { X.setParam("a", KIRK.find((q) => q[1] === v)[0]); applyA(); } }
      else if (k === "a") { X.setParam("res", "free"); applyA(); } else if (k === "rate") { if (!meas) S.clock.rate = +v; }
      else if (k === "belt") { for (const b of belts) b.points.visible = !!v; troG.visible = !!v; }
    },
    onAction(k) {
      if (k === "home") { S.goHome(); return; } if (meas) return;
      lons = []; cg.setDrawRange(0, 0); meas = { prev: null, plj: 0 }; S.clock.rate = (NC * syn() * YEAR) / 6; X.step(1); X.note("Бархасбадьтай 9 удаа зэрэгцэхийг тоолж байна…");
    },
    tick() {
      const jd = S.clock.jd, lj = lonJ(), th = thA(jd), R = a * AUg, yr = (jd - C.J2000) / YEAR; test.pos.set(R * Math.cos(th), 0, -R * Math.sin(th));
      const tv = 2.4 + (TAU * (jd - C.J2000)) / B.vesta.per, rv = B.vesta.a * AUg; vesta.pos.set(rv * Math.cos(tv), 0.12 * rv * Math.sin(tv - 1.8), -rv * Math.sin(tv)); vesta.spin((TAU * (jd - C.J2000) * 24) / B.vesta.rot);
      for (const b of belts) b.setTime?.(yr); troG.rotation.y = lj; const jp = sys.b.jupiter.pos, ps = jl.geometry.attributes.position; ps.setXYZ(1, jp.x, jp.y, jp.z); ps.needsUpdate = true;
      const rj = 5.2029 * AUg; tp[0].set(rj * Math.cos(lj + 1.047), 0, -rj * Math.sin(lj + 1.047)); tp[1].set(rj * Math.cos(lj - 1.047), 0, -rj * Math.sin(lj - 1.047));
      if (meas) { const rl = wrapPi(th - lj); if (meas.prev != null && meas.prev < 0 && rl >= 0 && rl - meas.prev < Math.PI) { const f = -meas.prev / (rl - meas.prev); addConj(meas.plj + f * wrapPi(lj - meas.plj)); if (lons.length >= NC) { finish(); return; } } meas.prev = rl; meas.plj = lj; }
    },
    read() { return [["Их хагас тэнхлэг a", a.toFixed(3), "а.н."], ["Тойрох үе T", Ty().toFixed(3), "жил"], ["T♃ / T", (TJUP / Ty()).toFixed(3)], ["Зэрэгцээний үе S", syn().toFixed(2), "жил"], ["Тоолсон зэрэгцээ", meas ? lons.length + " / " + NC : "—"], ["Ялгаатай цэг", lons.length ? distinct() : "—"]]; },
    busy: () => !!meas,
  };
} };

/* ======================= m06 — Койперийн бүс (Далайн вантай резонанс) ======================= */
// [нэр, a а.н., e, i°, Ω°, ω°, M° (2026 орчим)] — JPL Small-Body Database (ойролцоо). Плутон, Хаумеа, Макемаке, Эрис — kit-ийн элемент (SGSpace.elementsAt).
const KBO = { pluto: null, arrokoth: ["Аррокот", 44.58, 0.042, 2.45, 159.0, 174.4, 320], haumea: null, makemake: null, eris: null, custom: ["Туршилтын биет", 39.4, 0.25, 0, 0, 0, 180] };
const TNEP = B.neptune.per / YEAR, KB_EPOCH = SP.jdOf(2026, 1, 1);
MODES.m06 = { title: "Койперийн бүс", scene: { unit: 1e9, clock: { jd: KB_EPOCH, rate: 3652.5, show: true }, sky: { mw: 0.5 }, ambient: 0.05 }, make(S, X) {
  const T = S.T, sun = S.star({ k: "sun", n: "Нар", r: 0.6957, temp: 5772, corona: false });
  const GI = { jupiter: 140, saturn: 120, uranus: 105, neptune: 115 }, gb = {}; for (const k of Object.keys(GI)) { gb[k] = S.planet(k, { r: GI[k] }); S.circle(B[k].a * AUg, { color: k === "neptune" ? "#5b8cff" : "#51627f", opacity: k === "neptune" ? 0.7 : 0.4, n: 200 }); }
  const nb = S.lo ? 0.35 : 1, belts = [S.belt({ n: Math.round(6000 * nb), rIn: 42 * AUg, rOut: 48 * AUg, thick: 0.045, color: "#9fb3c8", v: 11497, size: 8, gain: 1.5, floor: 1 }), S.belt({ n: Math.round(1500 * nb), rIn: 38.7 * AUg, rOut: 40.1 * AUg, thick: 0.13, color: "#d0a9a0", v: 11497, size: 8, seed: 71, gain: 1.5, floor: 1 }), S.belt({ n: Math.round(1300 * nb), rIn: 50 * AUg, rOut: 96 * AUg, thick: 0.24, color: "#7f8fa8", v: 11497, size: 10, seed: 83, gain: 1.3, floor: 1 })];
  S.mark(new T.Vector3(0, 0, 45 * AUg), "Сонгодог бүс 42–48 а.н.", { color: "#b9cbe0" }); S.mark(new T.Vector3(0, 0, -39.4 * AUg), "Плутиногийн бүлэг 39.4 а.н. (3:2)", { color: "#e3c1b8" }); S.mark(new T.Vector3(0, 0, 72 * AUg), "Тархсан диск", { color: "#9fb0c8" });
  const NT = 1400, trail = S.line(Array.from({ length: NT }, () => [0, 0, 0]), { color: "#fbbf24", opacity: 0.95 }), tpos = trail.geometry.attributes.position, tArr = new Float64Array(NT); trail.frustumCulled = false; trail.geometry.setDrawRange(0, 0);
  const DTS = B.neptune.per / 100, ecl = [0, 0, 0], pv = new T.Vector3();
  let obj = null, key = "", ell = null, nS = 0, nextJd = 0, jd0 = 0, dmin = Infinity, dNow = 0, rNow = 0, meas = null, nrow = 0, dPl = 0;
  const frameOn = () => !!X.p.frame;
  function elOf(jd) { const q = KBO[key]; if (!q) return SP.elementsAt(key, jd); const cu = key === "custom", a = cu ? +X.p.a : q[1], e = cu ? +X.p.e : q[2], M0 = (cu ? +X.p.ph : q[6]) * D2R; return { a, e, i: q[3] * D2R, node: q[4] * D2R, w: q[5] * D2R, M: M0 + (TAU * (jd - KB_EPOCH)) / (Math.pow(a, 1.5) * YEAR) }; }
  const lonN = (jd) => { const p = SP.helio("neptune", jd); return Math.atan2(p[1], p[0]); };
  function put(out, p, ph) { const Xx = p[0] * AUg, Zz = -p[1] * AUg, c = Math.cos(ph), s = Math.sin(ph); out.set(Xx * c - Zz * s, p[2] * AUg, Zz * c + Xx * s); return out; }
  function objEcl(jd) { const el = elOf(jd), p = SP.orbitPoint(el, solveE(el.M, el.e)); ecl[0] = p[0]; ecl[1] = p[1]; ecl[2] = p[2]; return ecl; }
  function sample(jd, quiet) { const pn = SP.helio("neptune", jd), po = objEcl(jd), d = Math.hypot(po[0] - pn[0], po[1] - pn[1], po[2] - pn[2]); if (d < dmin) dmin = d;
    if (nS < NT) { tArr[nS] = jd; put(pv, po, frameOn() ? Math.atan2(pn[1], pn[0]) : 0); tpos.setXYZ(nS, pv.x, pv.y, pv.z); nS++; tpos.needsUpdate = true; trail.geometry.setDrawRange(0, nS); }
    if (!quiet && nS % 2 === 0) X.plot(0, +((jd - jd0) / YEAR).toFixed(1), +d.toFixed(2)); }
  function retrail() { for (let i = 0; i < nS; i++) { const jd = tArr[i]; put(pv, objEcl(jd), frameOn() ? lonN(jd) : 0); tpos.setXYZ(i, pv.x, pv.y, pv.z); } tpos.needsUpdate = true; if (ell) ell.show(!frameOn()); }
  function restart() { if (key === "custom") S.clock.jd = KB_EPOCH; nS = 0; trail.geometry.setDrawRange(0, 0); dmin = Infinity; jd0 = S.clock.jd; nextJd = jd0; X.plotClear(); }
  function mkEll() { if (ell) ell.remove(); const el = elOf(S.clock.jd); ell = S.ellipse(el, { scale: AUg, color: "#fbbf24", opacity: 0.45, n: 256 }); ell.show(!frameOn()); }
  function build() {
    if (obj) obj.remove(); key = X.p.obj; const q = KBO[key]; meas = null; S.clock.rate = +X.p.rate;
    obj = q ? S.body({ k: "kbo", n: q[0], r: 55, proc: key === "custom" ? "ice" : "rocky", color: key === "custom" ? "#e5e7eb" : "#a8684a", prio: 6 }) : S.planet(key, { r: 65, rings: undefined });
    mkEll(); restart(); place(); const el = elOf(S.clock.jd), Q = el.a * (1 + el.e), w = Math.max(135, 2.25 * Q) * AUg; S.frame({ center: [0, 0, 0], w, h: w * 0.62, dir: [0, 0.82, 0.57] }, 0); card();
  }
  function card() { const el = elOf(S.clock.jd), Ty = Math.pow(el.a, 1.5); S.card(`<h5>${esc(obj.n)}</h5><table><tr><td>a, e</td><td>${el.a.toFixed(2)} а.н., ${el.e.toFixed(3)}</td></tr><tr><td>Перигелий / афелий</td><td>${(el.a * (1 - el.e)).toFixed(1)} / ${(el.a * (1 + el.e)).toFixed(1)} а.н.</td></tr><tr><td>Хазайлт i</td><td>${(el.i * R2D).toFixed(1)}°</td></tr><tr><td>Тойрох үе</td><td>${fmt.num(Ty, 4)} жил = ${(Ty / TNEP).toFixed(3)} T♆</td></tr></table><small>Шар мөр — биетийн зам (${frameOn() ? "Далайн вантай хамт эргэх тооллын системд" : "хөдөлгөөнгүй тооллын системд"}). Биетүүдийн хэмжээг томруулсан.</small>`); }
  function place() {
    const jd = S.clock.jd, ph = frameOn() ? lonN(jd) : 0, yr = (jd - C.J2000) / YEAR;
    for (const k of Object.keys(gb)) put(gb[k].pos, SP.helio(k, jd), ph);
    const po = objEcl(jd); put(obj.pos, po, ph); rNow = Math.hypot(po[0], po[1], po[2]); const pn = SP.helio("neptune", jd); dNow = Math.hypot(po[0] - pn[0], po[1] - pn[1], po[2] - pn[2]);
    for (const b of belts) { b.setTime?.(yr); b.points.rotation.y = -ph; }
  }
  return {
    goal: "Плутоны тойрог зам Далайн вангийнхыг огтолдог атлаа яагаад хэзээ ч мөргөлддөггүйг олно. Койперийн бүсийн биетийн замыг <b>Далайн вантай хамт эргэх тооллын системд</b> зурж, хамгийн бага ойртолтыг хэмжин <b>3:2 резонанс</b>-ын хамгаалалтыг нээнэ.",
    kit: ["Гадаад Нарны аймаг: 4 аварга гариг, Койперийн бүсийн " + fmt.num(Math.round(8800 * nb), 3) + " бөөм (1 нэгж = 1 сая км)", "Плутон, Аррокот, Хаумеа, Макемаке, Эрис ба тохируулах туршилтын биет", "Эргэх тооллын систем (Далайн ван хөдөлгөөнгүй харагдана)", "Зай хэмжигч, d(t) график"],
    theory: "<b>Койперийн бүс</b> — Далайн вангийн цаана 30–50 а.н.-д орших мөсөн биетүүдийн бүс: <b>сонгодог</b> (42–48 а.н., дугуйвтар тойрог зам), <b>резонансын</b> (плутино 39.4 а.н.) ба <b>тархсан диск</b> (Эрис).<br><b>3:2 резонанс:</b> Далайн ван 3 тойроход Плутон яг 2 тойрно (T = 248 ≈ 1.5 × 165 жил). Тиймээс Плутон перигелийдээ (29.7 а.н.) ирэх бүрд Далайн ван тойрог замынхаа 90°-аас илүү хол хэсэгт байна.<br>Эргэх тооллын системд резонансын биетийн зам <b>битүү гогцоо</b> үүсгэн давтагдана; резонансын бус биетийн зам эргэлдэн шилжсээр бүх чиглэлийг дүүргэнэ.<br>Тойрог замын хурд: v = 29.78·√(2/r − 1/a) км/с — 40 а.н.-д ≈ 4.7 км/с.",
    safety: "Биетүүд Кеплерийн тойрог замаар (JPL-ийн одоогийн дундаж элемент) хөдөлнө — Далайн вангийн таталцлын түлхэлтийг (резонансыг тогтвортой барьдаг либраци) тооцоогүй тул хэмжсэн хамгийн бага зай (Плутонд ≈ 19.3 а.н.) зөвхөн ойрын хэдэн зуун жилд хүчинтэй; 20 000 жилийн либрацийн туршид бодит доод хязгаар ≈ 17 а.н. Гариг, биетийн хэмжээг мянга дахин томруулсан; бүсийн бөөмсийн тоо бодит (100 000+) тооноос цөөн. Эргэх системд одод, Сүүн зам эргэхгүй.",
    steps: ["Плутоны шар мөрийг ажигла: эргэх системд тэр Далайн ванд ойртдоггүй гогцоо зурна.", "«Мөрийг зурж хэмжих» дар: 2 резонансын мөчлөгт хамгийн бага ойртолтыг хэмжинэ.", "«Эргэх тооллын систем»-ийг унтрааж ердийн тойрог замтай харьцуул.", "Аррокот, Эрисийг хэмжиж T / T♆ ба хамгийн бага зайг харьцуул.", "«Туршилтын биет»-ийг сонгож a = 39.4, e = 0.25-д эхний фазыг 0° ба 180° болгож хэмж: аль нь аюулгүй вэ?"],
    params: [
      { k: "obj", n: "Биет", opts: [["pluto", "Плутон (3:2 резонанс)"], ["arrokoth", "Аррокот (сонгодог бүс)"], ["haumea", "Хаумеа"], ["makemake", "Макемаке"], ["eris", "Эрис (тархсан диск)"], ["custom", "Туршилтын биет (a, e, фаз)"]], v: "pluto" },
      { k: "frame", n: "Далайн вантай хамт эргэх тооллын систем", bool: true, v: true },
      { k: "a", n: "Туршилтын биет: a", u: "а.н.", min: 31, max: 60, step: 0.1, v: 39.4 },
      { k: "e", n: "Туршилтын биет: e", min: 0, max: 0.5, step: 0.01, v: 0.25 },
      { k: "ph", n: "Туршилтын биет: эхний фаз", u: "°", min: 0, max: 360, step: 5, v: 180 },
      { k: "rate", n: "Цагийн хурд", opts: [[3652.5, "10 жил/с"], [730.5, "2 жил/с"], [18262.5, "50 жил/с"]], v: 3652.5 },
    ],
    actions: [{ k: "meas", n: "Мөрийг зурж хэмжих", pri: true, icon: "timer" }, { k: "clr", n: "Мөрийг арилгах", icon: "reset" }, { k: "home", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "Хугацаа, жил", y: "Далайн ван хүртэлх зай, а.н.", type: "line", series: [{ n: "d(t)", c: "#d97706" }], lines: [{ y: 0, n: "мөргөлдөөн", c: "#e11d48" }] },
    cols: ["Биет", "a, а.н.", "e", "q, а.н.", "T, жил", "T / T♆", "Хамгийн бага зай, а.н.", "Тойрог зам огтлолцдог уу"],
    reset() { nrow = 0; dPl = 0; build(); },
    onParam(k, v) {
      if (k === "obj") { build(); X.step(3); } else if (k === "frame") { retrail(); place(); card(); if (!v) X.step(2); }
      else if (k === "rate") { if (!meas) S.clock.rate = +v; } else if (key === "custom") { meas = null; S.clock.rate = +X.p.rate; mkEll(); restart(); place(); card(); }
    },
    onAction(k) {
      if (k === "home") { S.goHome(); return; } if (k === "clr") { if (!meas) restart(); return; } if (meas) return;
      restart(); const el = elOf(S.clock.jd), Ty = Math.pow(el.a, 1.5), span = clamp(3 * Ty, 500, 1350); meas = { span, Ty, el }; S.clock.rate = (span * YEAR) / 6; X.note("Хэмжиж байна: " + Math.round(span) + " жилийн хөдөлгөөн…");
    },
    tick() {
      const jd = S.clock.jd; let n = 0; while (nextJd <= jd && n++ < 400) { sample(nextJd, false); nextJd += DTS; } if (nextJd < jd - DTS) nextJd = jd; place();
      if (meas && (jd - jd0) / YEAR >= meas.span) { const el = meas.el, q = el.a * (1 - el.e); S.clock.rate = +X.p.rate; nrow++;
        X.row([obj.n + (key === "custom" ? " (фаз " + X.p.ph + "°)" : ""), +el.a.toFixed(2), +el.e.toFixed(3), +q.toFixed(2), +meas.Ty.toFixed(1), +(meas.Ty / TNEP).toFixed(3), +dmin.toFixed(2), q < 30.3 ? "тийм" : "үгүй"]); if (key === "pluto") dPl = dmin; meas = null; X.step(1); if (key === "custom") X.step(4);
        X.note(obj.n + ": Далайн ванд хамгийн ихдээ " + dmin.toFixed(1) + " а.н. ойртлоо");
        if (nrow >= 3) X.result("<b>Плутон</b>-ы перигелий (29.7 а.н.) Далайн вангийн тойрог замын дотор ордог ч 3:2 резонансын ачаар хоёр биет одоогийн мөчлөгүүдэд <b>≈ 19 а.н.</b>-ээс дотогш ойртохгүй" + (dPl ? " (таны хэмжилт: " + dPl.toFixed(1) + " а.н.)" : "") + ". Резонансын өнцөг ≈ 20 000 жилийн үетэй савладаг (либраци) тул ойртолт бүрийн зай бага зэрэг өөрчлөгдөх боловч урт хугацаанд ч <b>≈ 17 а.н.</b>-ээс доош буудаггүй — Плутон Тэнгэрийн ванд (≈ 11 а.н.) илүү ойртдог! Сонгодог бүсийн Аррокот (T/T♆ ≈ 1.81) резонансгүй ч тойрог зам нь дугуй, хол тул аюулгүй. Туршилтын биетийг буруу фазаар (0°) тавибал Далайн ванд тулж ирнэ — ийм биетүүд аль эрт шидэгдэж <b>тархсан диск</b> (Эрис) болсон."); }
    },
    read() { const el = elOf(S.clock.jd); return [["Нарнаас r", rNow.toFixed(2), "а.н."], ["Далайн ван хүртэл", dNow.toFixed(2), "а.н."], ["Хурд", (29.7847 * Math.sqrt(Math.max(0, 2 / rNow - 1 / el.a))).toFixed(2), "км/с"], ["T / T♆", (Math.pow(el.a, 1.5) / TNEP).toFixed(3)], ["Хамгийн бага зай", Number.isFinite(dmin) ? dmin.toFixed(2) : "—", "а.н."], ["Мөрийн хугацаа", Math.round((S.clock.jd - jd0) / YEAR), "жил"]]; },
    busy: () => !!meas,
  };
} };

/* ======================= m07 — Оортын үүл ======================= */
const OORT_POP = { long: ["Урт үет (Оортын үүлнээс)", "#7dd3fc", 3], jfc: ["Богино үет (Бархасбадийн бүл)", "#fbbf24", 1], htc: ["Галлейн төрлийн", "#f472b6", 1.7] };
MODES.m07 = { title: "Оортын үүл", scene: { unit: C.AU, clock: { jd: SP.jdOf(2026, 1, 1), rate: 730.5, show: false }, sky: { mw: 0.5 }, extent: 6e5, ambient: 0.04 }, make(S, X) {
  const T = S.T, sun = S.star({ k: "sun", n: "Нар", r: 0.00465, temp: 5772, corona: false });
  const GI = { jupiter: 0.3, saturn: 0.26, uranus: 0.2, neptune: 0.2 }, gb = {}; for (const k of Object.keys(GI)) { gb[k] = S.planet(k, { r: GI[k] }); S.circle(B[k].a, { color: "#5b6f92", opacity: 0.5, n: 160 }); }
  const kb = S.belt({ n: S.lo ? 1200 : 3500, rIn: 30, rOut: 50, thick: 0.08, color: "#9fb3c8", v: 0, size: 0.12, gain: 1.4, floor: 1 });
  const sed = { a: 506, e: 0.8496, i: 11.93 * D2R, node: 144.4 * D2R, w: 311.3 * D2R }; // Седна (90377): JPL SBDB, ойролцоо
  S.ellipse(sed, { scale: 1, color: "#f472b6", opacity: 0.7, n: 256 });
  const sp = SP.orbitPoint(sed, Math.PI), sedA = new T.Vector3(sp[0], sp[2], -sp[1]);
  S.circle(120, { color: "#38bdf8", opacity: 0.55, n: 160 }); S.circle(120, { color: "#38bdf8", opacity: 0.3, n: 160, normal: [1, 0, 0] }); S.circle(120, { color: "#38bdf8", opacity: 0.3, n: 160, normal: [0, 0, 1] });
  const vd = SP.eq2three(257.9 * D2R, 12.4 * D2R), v1p = new T.Vector3(vd[0] * 170, vd[1] * 170, vd[2] * 170); S.line([[0, 0, 0], v1p], { color: "#a7f3d0", opacity: 0.6 });
  const cd = SP.eq2three(219.9 * D2R, -60.83 * D2R), aCen = S.star({ k: "acen", n: "α Центавр", r: 0.0057, pos: [cd[0] * 276000, cd[1] * 276000, cd[2] * 276000], temp: 5790, light: false, corona: false });
  { const n1 = S.lo ? 4000 : 13000, n2 = S.lo ? 3500 : 12000, n = n1 + n2, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n), rnd = SP.rng(4242);
    for (let i = 0; i < n; i++) { const inner = i < n1, r = inner ? 2000 * Math.pow(10, rnd()) : 20000 * Math.pow(5, rnd()), az = rnd() * TAU; let sl = rnd() * 2 - 1;
      if (inner) sl = clamp(Math.sin(SP.gauss(rnd) * (0.18 + 0.55 * Math.log10(r / 2000))), -1, 1); const cl = Math.sqrt(1 - sl * sl), k = (inner ? 0.26 : 0.5) * (0.5 + rnd() * 0.7);
      pos[i * 3] = r * cl * Math.cos(az); pos[i * 3 + 1] = r * sl; pos[i * 3 + 2] = r * cl * Math.sin(az); col[i * 3] = 0.6 * k; col[i * 3 + 1] = 0.76 * k; col[i * 3 + 2] = k; sz[i] = r * 0.006; }
    S.points(pos, col, sz, { gain: 1.5, clamp: [1.4, 4.5], floor: 1 }); }
  const MK = [[S.mark(new T.Vector3(0, 0, 40), "Койперийн бүс 30–50 а.н."), 20, 900], [S.mark(new T.Vector3(0, 120, 0), "Гелиопауз ≈ 120 а.н.", { color: "#7dd3fc" }), 150, 5000], [S.mark(v1p, "«Вояжер-1» ≈ 170 а.н. (2026, ойролцоо)", { color: "#a7f3d0" }), 150, 6000],
    [S.mark(sedA, "Седна: афелий ≈ 936 а.н.", { color: "#f9a8d4" }), 600, 30000], [S.mark(new T.Vector3(0, -26000, 0), "Оортын дотоод үүл 2 000 – 20 000 а.н.", { color: "#bfdbfe" }), 8000, 9e5], [S.mark(new T.Vector3(0, 62000, 0), "Оортын гадаад үүл 20 000 – 100 000 а.н.", { color: "#bfdbfe" }), 60000, 9e6],
    [S.mark(new T.Vector3(cd[0] * 262000, cd[1] * 262000, cd[2] * 262000), "4.37 гэрлийн жил = 276 000 а.н.", { color: "#fde68a" }), 1e5, 9e6]];
  const cv = new T.Vector3(); let nObs = 0, orbs = [], cnt = { long: 0, jfc: 0, htc: 0 }, retro = { long: 0, jfc: 0, htc: 0 }, rnd = SP.rng(77), camD = 1;
  const FR = { oort: 2.7e5, helio: 2600, planets: 115 };
  const frame = (sec) => { const w = FR[X.p.scale] || FR.oort; S.frame({ center: [0, 0, 0], w, h: w * 0.62, dir: [0.2, 0.45, 0.87] }, sec); };
  function observe() {
    if (orbs.length >= 40) { X.note("40 тойрог зам зурагдлаа — «Арилгах» товчоор цэвэрлэ."); return; }
    const pop = X.p.pop, P = OORT_POP[pop]; let q, a, inc;
    if (pop === "long") { q = 0.3 + 4.7 * rnd(); a = Math.pow(10, 4 + 0.7 * rnd()); inc = Math.acos(1 - 2 * rnd()); }
    else if (pop === "jfc") { q = 0.9 + 2 * rnd(); a = (q + 4.7 + 1.4 * rnd()) / 2; inc = Math.min(35, Math.abs(SP.gauss(rnd)) * 10) * D2R; }
    else { q = 0.5 + 1.5 * rnd(); a = 10 + 25 * rnd(); inc = (rnd() < 0.67 ? 70 * rnd() : 90 + 90 * rnd()) * D2R; }
    const el = { a, e: 1 - q / a, i: inc, node: rnd() * TAU, w: rnd() * TAU }, pw = P[2];
    orbs.push(S.orbit({ n: 220, color: P[1], opacity: 0.8, at: (u) => { const uu = u - Math.floor(u), s = 2 * uu - 1, p = SP.orbitPoint(el, Math.PI * Math.sign(s) * Math.pow(Math.abs(s), pw)); return [p[0], p[2], -p[1]]; } }));
    const Q = 2 * a - q, id = inc * R2D; cnt[pop]++; if (id > 90) retro[pop]++;
    X.row([String(++nObs), P[0], +q.toFixed(2), Q < 1000 ? +Q.toFixed(1) : fmt.num(Q, 3), +id.toFixed(1), fmt.num(Math.pow(a, 1.5), 3), id > 90 ? "буцах" : "шууд"]);
    X.plot(pop === "long" ? 0 : pop === "jfc" ? 1 : 2, +Math.log10(Q).toFixed(3), +id.toFixed(1)); X.step(1);
    if (cnt.long >= 6 && cnt.jfc >= 6) { X.step(3); X.result(`<b>Урт үет</b> сүүлт одууд (${cnt.long}-ийн ${retro.long} нь буцах хөдөлгөөнтэй) <b>бүх чиглэлээс</b>, хазайлт 0–180°-т жигд тархан ирнэ, афелий нь 20 000 – 100 000 а.н. Энэ нь Нарыг тойрсон <b>бөмбөрцөг хэлбэрийн</b> асар том нөөц — Оортын үүл байгааг харуулна (Ян Оорт, 1950). <b>Богино үет</b> сүүлт одууд (${cnt.jfc}-ийн ${retro.jfc} нь буцах) гаригуудын хавтгайд, афелий нь Бархасбадийн орчим — тэдний эх үүсвэр нь хавтгай Койперийн бүс, тархсан диск. Оортын үүлийн зах хамгийн ойрын од хүртэлх замын гуравны нэгд хүрнэ.`); }
  }
  return {
    goal: "Хэн ч шууд харж байгаагүй <b>Оортын үүл</b>-ийг сүүлт одны тойрог замаар «илрүүлнэ». Сүүлт одуудыг ажиглан афелий ба тойрог замын хазайлтыг бүртгэж, урт ба богино үет сүүлт одууд хоёр өөр нөөцөөс ирдгийг батална. Нарны аймгийн жинхэнэ хэмжээг нисэж мэдэрнэ.",
    kit: ["Нарны аймгийн бүтэн загвар: 1 нэгж = 1 а.н., төвөөс 276 000 а.н. (α Центавр) хүртэл", "Гелиопауз, «Вояжер-1», Седнагийн тойрог зам, Оортын дотоод ба гадаад үүл (" + fmt.num(S.lo ? 7500 : 25000, 3) + " бөөм)", "Сүүлт одны ажиглалтын бүртгэл (тойрог замын элемент)", "Хазайлт – афелийн график"],
    theory: "<b>Оортын үүл</b> — Нарыг 2 000 – 100 000 а.н.-д бөмбөрцөглөн хүрээлсэн их наяд мөсөн биетийн таамаг үүл. Өнгөрөх од, Галактикийн түрлэг зарим биетийг дотогш түлхэж <b>урт үет сүүлт од</b> болгоно.<br>Кеплерийн 3-р хууль: T = a<sup>1.5</sup> жил. a = 25 000 а.н. → T ≈ 4 сая жил. Афелий Q = 2a − q.<br><b>Нотолгоо (Оорт, 1950):</b> урт үет сүүлт одны хазайлт i бүх утгад жигд (cos i жигд тархсан) — тал нь буцах хөдөлгөөнтэй; 1/a нь 20 000 – 50 000 а.н.-д бөөгнөрнө.<br>Гэрэл Нарнаас гелиопауз хүртэл 17 цаг, Оортын үүлийн зах хүртэл 1.6 жил, α Центавр хүртэл 4.37 жил явна. «Вояжер-1» (17 км/с) үүлийн дотоод захад 300 орчим жилийн дараа хүрч, 30 000 жилд нэвтэрнэ.",
    safety: "Оортын үүлийг шууд ажиглаагүй — хил хязгаар, нягтын тархалт нь онолын үнэлгээ. Сүүлт одны элементүүд нь ажиглагдсан тархалтыг дуурайсан санамсаргүй түүвэр (бодит каталогийн тодорхой биет биш). Гаригуудын хэмжээг томруулсан.",
    steps: ["Оортын үүлийг гаднаас нь хараад «Масштаб»-ыг шат шатаар багасгаж гаригууд хүртэл ойрт.", "«Сүүлт од ажиглах» товчоор 6-аас доошгүй урт үет сүүлт одыг бүртгэ — тойрог замууд ямар чиглэлээс ирж байна вэ?", "Төрлийг «Богино үет» болгож 6-г бүртгээд масштабыг «Гаригууд» болгон харьцуул.", "Графикаас хоёр бүлгийн хазайлт ба афелийн ялгааг тайлбарла.", "Чөлөөт нислэгээр (N) Нарнаас үүлийн зах руу нисэж, гэрлийн хугацааны заалтыг ажигла."],
    params: [
      { k: "scale", n: "Масштаб", opts: [["oort", "Оортын үүл (270 000 а.н.)"], ["helio", "Гелиосфер, Седна (2 600 а.н.)"], ["planets", "Гаригууд (115 а.н.)"]], v: "oort" },
      { k: "pop", n: "Ажиглах сүүлт одны төрөл", opts: Object.keys(OORT_POP).map((k) => [k, OORT_POP[k][0]]), v: "long" },
    ],
    actions: [{ k: "obs", n: "Сүүлт од ажиглах", pri: true, icon: "plus" }, { k: "clr", n: "Арилгах", icon: "reset" }, { k: "obs5", n: "5 сүүлт од ажиглах", icon: "shuffle" }],
    chart: { x: "lg Q (афелий, а.н.)", y: "Хазайлт i, °", type: "scatter", yr: [0, 180], series: [{ n: "Урт үет", c: "#0284c7" }, { n: "Богино үет", c: "#d97706" }, { n: "Галлейн төрөл", c: "#db2777" }], lines: [{ y: 90, n: "90°-аас дээш — буцах хөдөлгөөн", c: "#64748b" }] },
    cols: ["№", "Төрөл", "q, а.н.", "Q, а.н.", "i, °", "T, жил", "Чиглэл"],
    reset() { for (const o of orbs) o.remove(); orbs = []; nObs = 0; cnt = { long: 0, jfc: 0, htc: 0 }; retro = { long: 0, jfc: 0, htc: 0 }; rnd = SP.rng(77); frame(0); S.card(null); },
    onParam(k) { if (k === "scale") { frame(2.2); X.step(0); } else if (k === "pop") X.step(2); },
    onAction(k) { if (k === "clr") { for (const o of orbs) o.remove(); orbs = []; X.note("Тойрог замын шугамуудыг арилгалаа (бүртгэл хэвээр)."); return; } const n = k === "obs5" ? 5 : 1; for (let i = 0; i < n; i++) observe(); },
    tick() {
      const jd = S.clock.jd; for (const k of Object.keys(gb)) { const p = SP.helio(k, jd); gb[k].pos.set(p[0], p[2], -p[1]); }
      cv.copy(S.V.camera.position).sub(S.root.position); camD = cv.length(); for (const m of MK) m[0].show(camD > m[1] && camD < m[2]);
    },
    read() { return [["Камер Нарнаас", camD < 1000 ? fmt.num(camD, 3) : fmt.num(Math.round(camD), 4), "а.н."], ["Гэрэл Нарнаас энд хүрэх", fmt.time((camD * C.AU) / C.c)], ["«Вояжер»-ын хурдаар (17 км/с)", fmt.time((camD * C.AU) / 17000)], ["Урт үет (буцах)", cnt.long + " (" + retro.long + ")"], ["Богино үет (буцах)", cnt.jfc + " (" + retro.jfc + ")"]]; },
  };
} };

/* ======================= m08 — Сүүлт одны бүтэц ======================= */
// [нэр, q а.н., e, цөмийн дундаж радиус км, 1 а.н.-д усны уурын алдагдал Q1 кг/с, комын хэмжээ (мян. км), сүүлний дээд урт (мян. км), чиглэл (+1 шууд, −1 буцах)].
// Тойрог зам, цөм — JPL Small-Body Database; Q1, кома, сүүлний хэмжээ — ажиглалтын эрэмбийн үнэлгээ (ойролцоо).
const COMETS = {
  halley: ["1P/Галлей", 0.586, 0.967, 5.5, 1.5e4, 200, 60000, -1],
  cg: ["67P/Чурюмов–Герасименко", 1.243, 0.641, 1.7, 450, 70, 14000, 1],
  encke: ["2P/Энке", 0.336, 0.848, 2.4, 600, 80, 16000, 1],
  hb: ["C/1995 O1 Хейл–Бопп", 0.914, 0.995, 30, 3e5, 1200, 110000, 1],
};
// Усны мөсний ууршилтын хууль g(r) — Marsden, Sekanina & Yeomans (1973), AJ 78:211: g(1 а.н.) = 1, 2.8 а.н.-ээс цааш огцом унана
const gSub = (r) => 0.111262 * Math.pow(r / 2.808, -2.15) * Math.pow(1 + Math.pow(r / 2.808, 5.093), -4.6142);
MODES.m08 = { title: "Сүүлт одны бүтэц", scene: { unit: 1e6, sky: { mw: 0.55 }, ambient: 0.03 }, make(S, X) {
  const T = S.T, sun = S.star({ k: "sun", n: "Нар", r: 695.7, temp: 5772, spots: 0.4 });
  for (const [a, n] of [[1, "Дэлхийн тойрог зам"], [1.524, "Ангарагийн тойрог зам"], [5.203, "Бархасбадийн тойрог зам"]]) { S.circle(a * AUm, { color: "#5b6f92", opacity: 0.45, n: 256 }); S.mark(new T.Vector3(0, 0, a * AUm), n, { color: "#8fa3c4" }); }
  const aSun = S.arrow([0, 0, 0], [1, 0, 0], { color: "#fde047", opacity: 0.8 }), aVel = S.arrow([0, 0, 0], [1, 0, 0], { color: "#4ade80", opacity: 0.8 }), tS = new T.Vector3(), tV = new T.Vector3();
  const mS = S.mark(() => tS, "Нар руу", { color: "#fde047" }), mV = S.mark(() => tV, "Хурд v", { color: "#4ade80" });
  const away = new T.Vector3(), vel = new T.Vector3(), p1 = new T.Vector3(), w1 = new T.Vector3(), XA = new T.Vector3(1, 0, 0), YA = new T.Vector3(0, 1, 0);
  let c = null, key = "", D = COMETS.halley, a = 1, nM = 1, tRel = 0, rAU = 1, act = 0, orb = null, jetG = null, jets = null, offGlow = null, lastIdx = -99, rows = 0, rMin = 9, rMaxRec = 0;
  const rMax = () => Math.min(6.5, a * (1 + D[2]) * 0.98), csV = () => Math.max(D[5] * 3, D[6] / 14); // харагдах гэрэлтэлтийн өргөн (хэмжилтийн комын диаметр D[5] хэвээр)
  function posAt(t, out) { const E = solveE(nM * t, D[2]); out.set(a * (Math.cos(E) - D[2]) * AUm, 0, -D[7] * a * Math.sqrt(1 - D[2] * D[2]) * Math.sin(E) * AUm); return a * (1 - D[2] * Math.cos(E)); }
  const tAt = (r) => { const E = -Math.acos(clamp((1 - r / a) / D[2], -1, 1)); return (E - D[2] * Math.sin(E)) / nM; };
  const actOf = (r) => clamp(Math.sqrt(gSub(r)) / 1.6, 0, 1);
  const speed = () => 29.7847 * Math.sqrt(Math.max(0, 2 / rAU - 1 / a)), comaD = () => D[5] * (0.4 + 0.6 * act), ionL = () => (D[6] * act) / 1000, Qw = () => D[4] * gSub(rAU);
  function view(sec) {
    const v = X.p.view; if (v === "nucleus") { S.goto(c, { dist: 5, sec: sec ? 2 : 0 }); return; }
    if (v === "orbit") { S.frame({ center: [-1.6 * AUm, 0, 0], w: 14.5 * AUm, h: 9 * AUm, dir: [0, 0.85, 0.5] }, sec); return; }
    const Lt = Math.max(3 * csV(), D[6] * act), Dc = S.fit(1.5 * Lt, 0.8 * Lt); w1.crossVectors(YA, away).normalize();
    S.view({ focus: c.k, pos: [w1.x * 0.62 * Dc + away.x * 0.42 * Lt, 0.78 * Dc, w1.z * 0.62 * Dc + away.z * 0.42 * Lt], target: [away.x * 0.42 * Lt, 0, away.z * 0.42 * Lt] }, sec);
  }
  function place() {
    rAU = posAt(tRel, c.pos); posAt(tRel + 0.02, p1); vel.copy(p1).sub(c.pos).normalize(); away.copy(c.pos).normalize(); act = actOf(rAU); c.activity = act; c.vel.copy(vel);
    const La = Math.max(0.8 * csV(), 0.16 * D[6] * act); tS.copy(c.pos).addScaledVector(away, -La); tV.copy(c.pos).addScaledVector(vel, La); aSun.set(c.pos, tS); aVel.set(c.pos, tV);
    if (jetG) { w1.copy(away).negate(); jetG.quaternion.setFromUnitVectors(XA, w1); jets.u.uGain.value = 0.4 * act; }
  }
  function build() {
    if (c) c.remove(); if (orb) orb.remove(); if (offGlow) offGlow(); key = X.p.comet; D = COMETS[key] || COMETS.halley; a = D[1] / (1 - D[2]); nM = TAU / (Math.pow(a, 1.5) * YEAR);
    const R = D[3] / 1000, cs = csV(); c = S.comet({ k: "comet", n: D[0], r: R, coma: cs, tail: D[6], prio: 8 });
    jetG = new T.Group(); c.g.add(jetG); const JD = [[1, 0.25, 0.1], [0.8, -0.5, 0.35], [0.75, 0.3, -0.6]];
    jets = S.puffs({ n: 39, parent: jetG, seed: 5, gain: 1, at: (i, rnd) => { const j = JD[i % 3], s = (Math.floor(i / 3) + 0.5) / 13, l = Math.hypot(j[0], j[1], j[2]), k = R * (1.05 + 7 * s * s + 1.5 * s), w = R * 0.5 * s; return { p: [(j[0] / l) * k + (rnd() - 0.5) * w, (j[1] / l) * k + (rnd() - 0.5) * w, (j[2] / l) * k + (rnd() - 0.5) * w], s: R * (0.35 + 1.8 * s), c: [0.82, 0.93, 1], a: 0.4 * (1 - s) }; } });
    offGlow = S.onRender(() => { if (!c || !c.coma) return; const f = clamp(c.dist / (cs * 0.05), 0.004, 1); c.coma.material.uniforms.uK.value = 0.9 * Math.pow(act, 0.6) * f; c.ion.u.uGain.value = 1.0 * f; c.dust.u.uGain.value = 0.85 * f; });
    const pw = D[2] > 0.9 ? 3 : 1.5; orb = S.orbit({ n: 300, color: "#7dd3fc", opacity: 0.55, at: (u) => { const uu = u - Math.floor(u), s = 2 * uu - 1, E = Math.PI * Math.sign(s) * Math.pow(Math.abs(s), pw); return [a * (Math.cos(E) - D[2]) * AUm, 0, -D[7] * a * Math.sqrt(1 - D[2] * D[2]) * Math.sin(E) * AUm]; } });
    tRel = tAt(Math.min(1.7, rMax() * 0.9)); lastIdx = -99; X.plotClear(); place(); view(0); arrows();
    S.card(`<h5>${esc(D[0])}</h5><table><tr><td>Перигелий q</td><td>${D[1]} а.н.</td></tr><tr><td>Хазгай төв e</td><td>${D[2]}</td></tr><tr><td>Тойрох үе</td><td>${fmt.num(Math.pow(a, 1.5), 3)} жил${D[7] < 0 ? " (буцах хөдөлгөөн)" : ""}</td></tr><tr><td>Цөмийн радиус</td><td>≈ ${D[3]} км</td></tr></table><small>Цэнхэр шулуун сүүл — ионы (плазм), шаргал муруй сүүл — тоосны. Цөм нь комаас 10 000 – 100 000 дахин жижиг: «Цөм» харагдацаар ойртоно.</small>`);
  }
  function arrows() { const v = !!X.p.arrows; aSun.obj.visible = aVel.obj.visible = v; mS.show(v); mV.show(v); }
  return {
    goal: "Сүүлт од Наранд ойртоход <b>цөм, кома, ионы сүүл, тоосны сүүл</b> хэрхэн үүсэж өөрчлөгдөхийг тойрог замын дагуу ажиглана. Нарнаас алслах зай бүрд комын хэмжээ, сүүлний урт, хийн алдагдлыг хэмжиж, сүүл <b>үргэлж Нарны эсрэг зүгт</b> чиглэдгийг батална.",
    kit: ["Нар ба сүүлт одны бодит тойрог зам (1 нэгж = 1000 км; цөм, кома, сүүл бодит харьцаатай)", "4 сүүлт од: Галлей, 67P, Энке, Хейл–Бопп", "Чиглэлийн сумнууд: Нар руу (шар), хурд (ногоон)", "Зай, хурд, идэвхжлийн хэмжигч; L(r) график"],
    theory: "<b>Цөм</b> — хэдхэн км хэмжээтэй, нүүрс шиг хар (альбедо ≈ 0.04) мөс, тоосны бөөм. Наранд ≈ 3 а.н.-ээс дотогш ойртоход усны мөс <b>ууршиж</b> (сублимаци) хий, тоос цацагдан 10⁵ км хэмжээтэй <b>кома</b> үүснэ.<br><b>Ионы сүүл</b>: нарны салхи ионжсон хийг 400 км/с хурдаар туун, Нарны яг эсрэг зүгт шулуун, цэнхэр (CO⁺) сүүл татна. <b>Тоосны сүүл</b>: гэрлийн даралт тоосыг аажим түлхэх тул тойрог замын дагуу хоцорч муруйна.<br>Ууршилтын хурд ойролцоогоор Q ∝ g(r): 1 а.н. орчимд ∝ r⁻², 2.8 а.н.-ээс цааш огцом буурна (Марсдены хууль).<br>Тойрог замын хурд: v = 29.78·√(2/r − 1/a) км/с — перигелийд хамгийн их.",
    safety: "Тойрог замыг эклиптикийн хавтгайд байрлуулсан (бодит хазайлтыг тооцоогүй). Кома, сүүлний хэмжээ ба хийн алдагдал нь ажиглалтын эрэмбийг дуурайсан загварын утга — бодит сүүлт од дэгдэлт, хуваагдлаар эрс өөрчлөгддөг. Кома, сүүлний гэрэлтэлтийн өргөнийг харагдахуйц томруулсан; цөмийн хийн оргилуурыг чимэглэлийн байдлаар үзүүлсэн.",
    steps: ["Сүүлт од Наранд ойртох тусам кома, сүүл хэрхэн өсөхийг ажигла (цагийн хурдыг нэмж болно).", "r = 2, 1.5, 1 а.н. орчимд «Хэмжилтийг бүртгэх» дар; перигелийн дараа холдох үед мөн 3 удаа бүртгэ.", "Шар (Нар руу) ба ногоон (хурд) сумыг харьцуул: сүүл хөдөлгөөний араас «чирэгддэг» үү, Нарнаас эсрэг чиглэдэг үү?", "Харагдацыг «Цөм» болгож хар өнгийн цөм ба нарны талаас гарах хийн оргилуурыг үз.", "Өөр сүүлт од сонгож (Хейл–Бопп, Энке) комын хэмжээ, сүүлний уртыг харьцуул."],
    params: [
      { k: "comet", n: "Сүүлт од", opts: Object.keys(COMETS).map((k) => [k, COMETS[k][0]]), v: "halley" },
      { k: "view", n: "Харагдац", opts: [["tail", "Толгой ба сүүл"], ["nucleus", "Цөм (ойроос)"], ["orbit", "Тойрог зам (Нартай хамт)"]], v: "tail" },
      { k: "rate", n: "Цагийн хурд", opts: [[2, "2 хоног/с"], [0.5, "12 цаг/с"], [10, "10 хоног/с"], [40, "40 хоног/с"]], v: 2 },
      { k: "arrows", n: "Чиглэлийн сумнууд", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "peri", n: "Перигелийн өмнөхөн аваачих", icon: "arrow" }, { k: "fit", n: "Харагдацыг тааруулах", icon: "eye" }],
    chart: { x: "Нарнаас зай r, а.н.", y: "Ионы сүүлний урт, сая км", type: "line", series: [{ n: "Ойртох үед", c: "#2563eb" }, { n: "Холдох үед", c: "#e11d48" }] },
    cols: ["Сүүлт од", "r, а.н.", "Чиглэл", "v, км/с", "Кома, мян. км", "Ионы сүүл, сая км", "Хийн алдагдал, кг/с", "Сүүл ба хурдны өнцөг, °"],
    reset() { rows = 0; rMin = 9; rMaxRec = 0; build(); },
    onParam(k) { if (k === "comet") { build(); X.step(4); } else if (k === "view") { view(1.2); if (X.p.view === "nucleus") X.step(3); } else if (k === "arrows") arrows(); },
    onAction(k) {
      if (k === "fit") { view(0.8); return; }
      if (k === "peri") { tRel = tAt(Math.max(1.2, D[1] * 1.15)); lastIdx = -99; X.plotClear(); place(); if (X.p.view === "tail") view(0); return; }
      const ang = Math.acos(clamp(away.dot(vel), -1, 1)) * R2D; rows++; rMin = Math.min(rMin, rAU); rMaxRec = Math.max(rMaxRec, rAU);
      X.row([D[0], +rAU.toFixed(3), tRel < 0 ? "ойртож буй" : "холдож буй", +speed().toFixed(1), Math.round(comaD()), +ionL().toFixed(2), sci(Qw(), 2), Math.round(ang)]); X.step(1);
      if (rows >= 2) X.step(2);
      if (rows >= 5 && rMaxRec - rMin > 0.6) X.result("Сүүлт одны идэвхжил Нарнаас алслах зайгаар тодорхойлогдоно: 3 а.н.-ээс цааш бараг «унтаа» хар чулуу, 1 а.н.-д хэдэн арван сая км сүүлтэй. Сүүл ба хурдны векторын өнцөг перигелийн өмнө > 90°, дараа нь < 90° — өөрөөр хэлбэл холдохдоо сүүлт од <b>сүүлээрээ урагш</b> нисдэг: сүүлийг хөдөлгөөн биш, <b>нарны салхи ба гэрлийн даралт</b> чиглүүлдэг. Галлейн сүүлт од нэг эргэлтдээ ≈ 10¹¹ кг (цөмийн 1/1000 орчим) бодисоо алддаг тул хэдэн мянган эргэлтийн дараа «шавхагдана».");
    },
    tick(dt) {
      if (!c) return; tRel += dt * (+X.p.rate || 2); const lim = rMax(); place();
      if (rAU > lim && tRel > 0) { tRel = tAt(lim); lastIdx = -99; X.plotClear(); place(); X.note("Сүүлт од холдлоо — дараагийн ойртолтыг эхнээс үзүүлж байна."); }
      const idx = Math.round(rAU * 12) * (tRel < 0 ? -1 : 1); if (idx !== lastIdx) { lastIdx = idx; X.plot(tRel < 0 ? 0 : 1, +rAU.toFixed(3), +ionL().toFixed(3)); }
    },
    read() { return [["Нарнаас r", rAU.toFixed(3), "а.н."], ["Хурд v", speed().toFixed(1), "км/с"], ["Хийн алдагдал", sci(Qw(), 2), "кг/с"], ["Комын диаметр", fmt.num(Math.round(comaD() * 1000), 3), "км"], ["Ионы сүүл", ionL().toFixed(2), "сая км"], ["Нарны доорх цэгийн T", Math.round(390 / Math.sqrt(rAU)), "K"], [tRel < 0 ? "Перигелий хүртэл" : "Перигелийн дараа", fmt.time(Math.abs(tRel) * 86400)]]; },
    snap: () => ({ t: tRel }), load(s) { if (Number.isFinite(s.t)) tRel = s.t; },
  };
} };

/* ======================= m09 — Солирын хөдөлгөөн ======================= */
// [нэр, эх биет, гелиоцентр хурд v_h км/с, Дэлхийн хурдны вектортой үүсгэх өнцөг θ°] — v_h, θ-г IMO-гийн Meteor Shower Calendar дахь v∞-д тааруулсан (ойролцоо):
// Персейд 59, Леонид 71, Геминид 35, Драконид 20–23 км/с.
const STREAMS = { perseid: ["Персейд (8-р сарын 12)", "109P/Свифт–Туттль", 41.4, 112], leonid: ["Леонид (11-р сарын 17)", "55P/Темпель–Туттль", 41.5, 162], geminid: ["Геминид (12-р сарын 14)", "(3200) Фаэтон", 33.6, 64], draconid: ["Драконид (10-р сарын 8)", "21P/Жакобини–Циннер", 38.9, 30], custom: ["Өөрийн тохиргоо", "—", 35, 90] };
const VE = 29.78, VESC = 11.186;
MODES.m09 = { title: "Солирын хөдөлгөөн", scene: { unit: 1e6, sun: { pos: [-149600, 0, 0], r: 695.7 }, sky: { mw: 0.55 }, ambient: 0.03 }, make(S, X) {
  const T = S.T, RE = 6.371, earth = S.planet("earth", { r: RE }), Rt = 30, LEN = 130, NP = S.lo ? 500 : 1700, NF = 48;
  // урсгалын бөөмс: шулуун жигд хөдөлгөөн (шейдерт), Дэлхийд тусвал алга болно
  const off = new Float32Array(NP * 3), rs0 = SP.rng(31); for (let i = 0; i < NP; i++) { const r = Rt * Math.sqrt(rs0()), an = rs0() * TAU; off[i * 3] = r * Math.cos(an); off[i * 3 + 1] = r * Math.sin(an); off[i * 3 + 2] = rs0(); }
  const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(new Float32Array(NP * 3), 3)); sg.setAttribute("aOff", new T.BufferAttribute(off, 3));
  const su = { uD: { value: new T.Vector3(0, 0, 1) }, uE1: { value: new T.Vector3(1, 0, 0) }, uS: { value: 0 }, uL: { value: LEN }, uR: { value: RE + 0.1 }, uCol: { value: new T.Color(1, 0.86, 0.6) } };
  const stream = new T.Points(sg, new T.ShaderMaterial({ uniforms: su, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 aOff; uniform vec3 uD; uniform vec3 uE1; uniform float uS; uniform float uL; uniform float uR; varying float vA;
void main(){ float s = -0.5 * uL + mod(aOff.z * uL + uS, uL); vec3 p = uE1 * aOff.x + vec3(0.0, aOff.y, 0.0) + uD * s; float b2 = aOff.x * aOff.x + aOff.y * aOff.y;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; if (b2 < uR * uR && s > -sqrt(max(uR * uR - b2, 0.0))) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 4.6; vA = 1.0 - smoothstep(0.36 * uL, 0.5 * uL, abs(s)); }`,
    fragmentShader: `uniform vec3 uCol; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = exp(-dot(d, d) * 9.0) * vA * 1.7; gl_FragColor = vec4(uCol * a, 1.0);${SP.GLSL.END}}` }));
  stream.frustumCulled = false; stream.renderOrder = 6; S.root.add(stream);
  // агаар мандалд шатах гялбаа: шугам (мөр) + толгойн цэг
  const fpos = new Float32Array(NF * 6), fcol = new Float32Array(NF * 6), hpos = new Float32Array(NF * 3), hcol = new Float32Array(NF * 3);
  const fg = new T.BufferGeometry(); fg.setAttribute("position", new T.BufferAttribute(fpos, 3)); fg.setAttribute("color", new T.BufferAttribute(fcol, 3));
  const hg = new T.BufferGeometry(); hg.setAttribute("position", new T.BufferAttribute(hpos, 3)); hg.setAttribute("color", new T.BufferAttribute(hcol, 3));
  const fl = new T.LineSegments(fg, new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })), fh = new T.Points(hg, new T.PointsMaterial({ vertexColors: true, size: 4, sizeAttenuation: false, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
  fl.frustumCulled = fh.frustumCulled = false; fl.renderOrder = fh.renderOrder = 7; S.root.add(fl, fh);
  const F = Array.from({ length: NF }, () => ({ on: false, t: 0, x: 0, y: 0, z: 0, l: 0 }));
  const O = new T.Vector3(0, 10.6, 0), KV = 0.115, tE = new T.Vector3(), tM = new T.Vector3(), mid = new T.Vector3();
  const aE = S.arrow(O, [0, 10.6, -1], { color: "#4ade80", width: 0.07 }), aM = S.arrow(O, [1, 10.6, 0], { color: "#fb923c", width: 0.07 }), aR = S.arrow(O, [1, 10.6, 1], { color: "#f8fafc", width: 0.07 });
  const mE = S.mark(() => tE, "Дэлхий 29.8 км/с", { color: "#4ade80" }), mM = S.mark(() => tM, "Солир", { color: "#fb923c" }), mR = S.mark(() => mid, "v∞", { color: "#f8fafc" });
  const d = new T.Vector3(0, 0, 1), e1 = new T.Vector3(1, 0, 0);
  let vh = 41.4, th = 112, vinf = 59, vent = 60, eps = 0, hb = 110, he = 90, acc = 0, nextT = 0.2, count = null, lastN = null, tSim = 0, rows = 0, lo = 99, hi = 0;
  function apply() {
    vh = +X.p.vh; th = +X.p.th; const s = Math.sin(th * D2R), c = Math.cos(th * D2R), vx = -vh * s, vz = VE - vh * c; vinf = Math.hypot(vx, vz); vent = Math.hypot(vinf, VESC);
    if (vinf > 0.3) d.set(vx / vinf, 0, vz / vinf); else d.set(0, 0, 1); e1.crossVectors(new T.Vector3(0, 1, 0), d).normalize(); su.uD.value.copy(d); su.uE1.value.copy(e1);
    eps = Math.acos(clamp(d.z, -1, 1)) * R2D; const q = Math.log10(vent / 11.2) / Math.log10(6.5); hb = Math.round(80 + 38 * q); he = Math.round(60 + 35 * q); su.uR.value = RE + hb / 1000;
    const k = clamp((vent - 11) / 60, 0, 1); su.uCol.value.setRGB(1, 0.8 + 0.15 * k, 0.5 + 0.5 * k);
    tE.set(0, 10.6, -VE * KV); tM.set(-vh * s * KV, 10.6, -vh * c * KV); mid.copy(tE).add(tM).multiplyScalar(0.5); mid.y += 0.5; aE.set(O, tE); aM.set(O, tM); aR.set(tE, tM.distanceTo(tE) > 0.05 ? tM : mid);
    mM.set("Солир " + vh.toFixed(1) + " км/с (Нарны хувьд)"); mR.set("v∞ = " + vinf.toFixed(1) + " км/с"); const v = !!X.p.arrows; for (const q2 of [aE, aM, aR]) q2.obj.visible = v; for (const q2 of [mE, mM, mR]) q2.show(v);
  }
  function spawn() {
    const f = F.find((q) => !q.on); if (!f) return; const Ra = RE + hb / 1000, rr = Ra * Math.sqrt(S.rnd()), an = S.rnd() * TAU, u = rr * Math.cos(an), v = rr * Math.sin(an), dz = Math.sqrt(Math.max(Ra * Ra - rr * rr, 0)), cz = Math.max(dz / Ra, 0.14);
    f.on = true; f.t = 0; f.x = e1.x * u - d.x * dz; f.y = v; f.z = e1.z * u - d.z * dz; f.l = Math.min(0.5, ((hb - he) / 1000 / cz) * 3); if (count) count.n++;
  }
  const home = (sec) => S.view({ focus: earth.k, pos: [3, 11, -27], target: [0, 3.6, 0] }, sec);
  return {
    goal: "Солир (сансрын тоосонцор) Дэлхийн агаар мандалд <b>11 – 73 км/с</b> хурдтай орж ирдгийн учрыг хурдны векторуудын гурвалжнаар тайлбарлана. Солирын урсгалын чиглэл, хурдыг өөрчилж оролтын хурд, <b>радиант</b>, асах өндөр, цохилтын тоог хэмжинэ.",
    kit: ["Дэлхий (1 нэгж = 1000 км), шөнийн гэрэл, агаар мандал", "Сүүлт одны тоосон урсгал (" + fmt.num(NP, 3) + " бөөм), агаар мандалд асах гялбаа", "Хурдны гурвалжин: Дэлхий (ногоон), солир (улбар шар), харьцангуй хурд (цагаан)", "Тоолуур: 5 минутын тооллого"],
    theory: "Дэлхий Нарыг <b>29.8 км/с</b> хурдтай тойрно. 1 а.н. зайд Нарны аймгийн биетийн хурд <b>42.1 км/с</b>-ээс хэтрэхгүй (параболын хурд).<br><b>Харьцангуй хурд:</b> v∞ = v<sub>солир</sub> − v<sub>Дэлхий</sub> (вектор). Өөдөөс мөргөлдвөл v∞ ≈ 72 км/с, араас гүйцвэл хэдхэн км/с.<br><b>Оролтын хурд:</b> Дэлхийн таталцал хурдасгана: v² = v∞² + 11.2² → хамгийн бага 11.2, хамгийн их 72.8 км/с.<br>Кинетик энерги E = mv²/2: 60 км/с хурдтай 1 г тоосонцор 1.8 МЖ — ижил масстай тротилоос 430 дахин их. Тиймээс элсний ширхэг шиг биет 80–120 км өндөрт бүрэн ууршиж гэрэлтэнэ.<br><b>Радиант</b> — зэрэгцээ замаар ирэх солирууд тэнгэрийн нэг цэгээс тарж буй мэт харагдах цэг; урсгалыг тэр одны ордоор нэрлэдэг.",
    safety: "Цаг 60 дахин хурдассан (1 с = 1 мин). Гялбааны мөрийн уртыг 3 дахин томруулсан, урсгалын нягтыг бодитоос олон дахин ихэсгэсэн. Дэлхийн таталцал урсгалын замыг нугалахыг (фокуслалт) зөвхөн хурд ба тоонд тооцсон. Асах/унтрах өндөр нь мм–см хэмжээтэй биетийн ойролцоо утга.",
    steps: ["Персейдийн урсгал Дэлхийн аль талыг «бөмбөгдөж» байгааг ажигла; хурдны гурвалжинг унш.", "«5 минут тоолж бүртгэх» дар.", "Леонид, Геминид, Драконидыг сонгож давтан бүртгэ: аль нь хамгийн хурдан бэ, яагаад?", "Гулсуураар θ-г 0° → 180° өөрчилж графикийг бөглө; хамгийн бага ба их хурдыг ол.", "«Радиантаас харах» товчоор урсгалын дагуу харж, бөөмс нэг цэгээс тарж буй мэт харагдахыг ажигла."],
    params: [
      { k: "stream", n: "Солирын урсгал", opts: Object.keys(STREAMS).map((k) => [k, STREAMS[k][0]]), v: "perseid" },
      { k: "vh", n: "Солирын хурд (Нарны хувьд)", u: "км/с", min: 12, max: 42.1, step: 0.1, v: 41.4 },
      { k: "th", n: "Дэлхийн хурдтай үүсгэх өнцөг θ", u: "°", min: 0, max: 180, step: 1, v: 112 },
      { k: "dens", n: "Урсгалын нягт", min: 0.3, max: 3, step: 0.1, v: 1 },
      { k: "arrows", n: "Хурдны гурвалжин", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "5 минут тоолж бүртгэх", pri: true, icon: "plus" }, { k: "rad", n: "Радиантаас харах", icon: "eye" }, { k: "home", n: "Хажуугаас харах", icon: "reset" }],
    chart: { x: "θ, °", y: "Оролтын хурд, км/с", type: "scatter", xr: [0, 180], yr: [0, 80], series: [{ n: "Хэмжилт", c: "#2563eb" }], lines: [{ y: 11.2, n: "11.2 — хамгийн бага", c: "#16a34a" }, { y: 72.8, n: "72.8 — хамгийн их", c: "#e11d48" }] },
    cols: ["Урсгал", "v солир, км/с", "θ, °", "v∞, км/с", "v оролт, км/с", "Радиант–апекс, °", "Асах өндөр, км", "N (5 мин)"],
    reset() { rows = 0; lo = 99; hi = 0; count = null; lastN = null; for (const f of F) f.on = false; const st = STREAMS[X.p.stream] || STREAMS.perseid; if (X.p.stream !== "custom") { X.setParam("vh", st[2]); X.setParam("th", st[3]); } apply(); home(0);
      S.card("<h5>Хурдны гурвалжин</h5><table><tr><td>Ногоон</td><td>Дэлхийн тойрог замын хурд</td></tr><tr><td>Улбар шар</td><td>солирын хурд (Нарны хувьд)</td></tr><tr><td>Цагаан</td><td>v∞ — Дэлхийгээс харахад</td></tr></table><small>Нар зүүн талд. Шаргал цэгүүд — урсгалын бөөмс; гялбаа — агаар мандалд шатаж буй солир.</small>"); },
    onParam(k, v) {
      if (k === "stream") { if (v !== "custom") { X.setParam("vh", STREAMS[v][2]); X.setParam("th", STREAMS[v][3]); } apply(); X.step(2); }
      else if (k === "vh" || k === "th") { X.setParam("stream", "custom"); apply(); X.step(3); } else if (k === "arrows") apply();
    },
    onAction(k) {
      if (k === "home") { home(1); return; } if (k === "rad") { S.view({ focus: earth.k, pos: [-d.x * 34 + e1.x * 3, 5, -d.z * 34 + e1.z * 3], target: [0, 0, 0] }, 1.4); X.step(4); return; }
      if (count) return; count = { t: 0, n: 0 }; X.note("Тоолж байна: 5 минут (5 секунд)…");
    },
    tick(dt) {
      tSim += dt * 60; earth.spin((TAU * tSim) / 86164); su.uS.value = (su.uS.value + (dt * vinf * 60) / 1000) % LEN;
      const lam = 5.5 * (+X.p.dens || 1) * (vinf / 40) * (1 + (VESC * VESC) / Math.max(vinf * vinf, 4)); acc += dt * Math.min(lam, 60); let g = 0; while (acc >= nextT && g++ < 12) { acc -= nextT; nextT = -Math.log(1 - S.rnd() * 0.999) ; spawn(); }
      const k = clamp((vent - 11) / 60, 0, 1), cr = 1, cgn = 0.72 + 0.28 * k, cb = 0.35 + 0.65 * k;
      for (let i = 0; i < NF; i++) { const f = F[i]; let I = 0, hx = 0, hy = 0, hz = 0; if (f.on) { f.t += dt; const u = f.t / 0.55; if (u >= 1) f.on = false; else { I = Math.sin(Math.PI * Math.min(1, u * 1.15)) * 1.6; hx = f.x + d.x * f.l * u; hy = f.y; hz = f.z + d.z * f.l * u; } }
        const o = i * 6; fpos[o] = f.x; fpos[o + 1] = f.y; fpos[o + 2] = f.z; fpos[o + 3] = f.on ? hx : f.x; fpos[o + 4] = f.on ? hy : f.y; fpos[o + 5] = f.on ? hz : f.z;
        fcol[o] = fcol[o + 1] = fcol[o + 2] = 0; fcol[o + 3] = cr * I; fcol[o + 4] = cgn * I; fcol[o + 5] = cb * I; hpos[i * 3] = hx; hpos[i * 3 + 1] = hy; hpos[i * 3 + 2] = hz; hcol[i * 3] = cr * I; hcol[i * 3 + 1] = cgn * I; hcol[i * 3 + 2] = cb * I; }
      fg.attributes.position.needsUpdate = fg.attributes.color.needsUpdate = hg.attributes.position.needsUpdate = hg.attributes.color.needsUpdate = true;
      if (count) { count.t += dt; if (count.t >= 5) { const st = STREAMS[X.p.stream] || STREAMS.custom; lastN = count.n; count = null; rows++; lo = Math.min(lo, vent); hi = Math.max(hi, vent);
        X.row([st[0], +vh.toFixed(1), th, +vinf.toFixed(1), +vent.toFixed(1), Math.round(eps), hb, lastN]); X.plot(0, th, +vent.toFixed(1)); X.step(1);
        if (rows >= 4 && hi - lo > 15) X.result("Оролтын хурд нь солирын өөрийн хурднаас илүүтэй <b>Дэлхийтэй ямар өнцгөөр уулзаж байгаагаас</b> хамаарна: Леонид бараг өөдөөс ирдэг тул 71 км/с, Драконид араас гүйцдэг тул ≈ 23 км/с. Хурдан солир өндөрт (110–120 км) асаж, тод, богино гэрэлтэнэ. Дэлхийн хөдөлгөөний зүг (апекс) рүү харсан тал нь үүрийн тал тул <b>шөнө дундаас хойш</b> солир илүү олон, хурдан харагддаг. Таталцлын улмаас 11.2 км/с-ээс удаан солир гэж байхгүй."); } }
    },
    read() { const E = vent * vent * 0.5; return [["v∞ (Дэлхийн хувьд)", vinf.toFixed(1), "км/с"], ["Оролтын хурд", vent.toFixed(1), "км/с"], ["Радиант апексээс", Math.round(eps), "°"], ["1 г-ын кинетик энерги", fmt.num(E, 3) + " кЖ (тротилоос ×" + Math.round(E / 4.184) + ")"], ["Асах / унтрах өндөр", hb + " / " + he, "км"], ["Тоолсон солир", count ? count.n : lastN ?? "—"]]; },
    busy: () => !!count,
  };
} };

/* ======================= m10 — Нарны салхи ба гаригуудын харилцан үйлчлэл (гелиосфер: «Вояжер»-ын замаар) ======================= */
// Соронзон мандлын хилийн туршилт — lab-sim-plt.js m08 (Дэлхий), lab-sim-plg.js m06 (Санчир). Энд салхи гаригуудыг дайран өнгөрөөд хаана дуусдгийг хэмжинэ.
// «Вояжер»-ын хөөрсөн ба гариг дайрсан огноо — NASA/JPL Voyager mission timeline. Төгсгөлийн цохилтын долгион (TS) ба гелиопауз (HP) огтолсон [он, зай а.н.]:
//   V1 TS 2004-12-16, 94.0 (Stone нар 2005, Science 309, 2017); V1 HP 2012-08-25, 121.6 (Gurnett нар 2013, Science 341, 1489);
//   V2 TS 2007-08-30, 83.7 (Stone нар 2008, Nature 454, 71);   V2 HP 2018-11-05, 119.0 (Stone нар 2019, Nature Astronomy 3, 1013).
// dir — гарах асимптотын эклиптикийн [уртраг°, өргөрөг°], vInf — одоогийн холдох хурд (а.н./жил): JPL Voyager «Mission Status» — ойролцоо.
// Од хоорондын салхи ирэх чиглэл λ = 255.4°, β = +5.1°, хурд ≈ 26 км/с (Witte 2004, Ulysses/GAS). Од хоорондын плазмын нягт ≈ 0.08 см⁻³, орон ≈ 0.48 нТл (V1: Gurnett нар 2013; Burlaga нар 2013).
const VGR = {
  v1: { n: "Вояжер-1", col: "#a7f3d0", fly: [["earth", 1977, 9, 5], ["jupiter", 1979, 3, 5], ["saturn", 1980, 11, 12]], dir: [260, 35], ts: [2004.96, 94.0], hp: [2012.65, 121.6], vInf: 3.57 },
  v2: { n: "Вояжер-2", col: "#fbcfe8", fly: [["earth", 1977, 8, 20], ["jupiter", 1979, 7, 9], ["saturn", 1981, 8, 26], ["uranus", 1986, 1, 24], ["neptune", 1989, 8, 25]], dir: [293, -48], ts: [2007.66, 83.7], hp: [2018.85, 119.0], vInf: 3.24 } };
const MP = 1.6726e-27, HS_N = 6, HS_V = 440;   // 1 а.н. дэх нарны салхины олон жилийн дундаж: n ≈ 6 см⁻³, v ≈ 440 км/с (OMNI өгөгдлийн дундаж, ойролцоо) — загварын тулгуур төлөв
const HS_PISM = 0.2;                           // од хоорондын орчны нийт даралтын үнэлгээ, пПа (соронзон + дулааны + урсгалын; ойролцоо)
const HS_FAR = [[1.5, ""], [5.2, "Бархасбадийн зайд"], [9.6, "Санчирын зайд"], [19.2, "Тэнгэрийн вангийн зайд"], [30.1, "Далайн вангийн зайд"], [45, "Койперийн бүсэд"], [60, ""], [75, ""], [90, ""], [110, ""], [135, ""], [160, ""]];
const HS_VS = `attribute vec4 aQ; attribute float aT; uniform float uT; uniform float uK; uniform float uVw; uniform float uPx; uniform vec3 uTS; uniform vec3 uHP; uniform vec3 uN; uniform vec3 uE1; uniform vec3 uE2; varying vec3 vC;
float surf(vec3 c, vec3 u){ return c.x * pow(2.0 / (1.0 + max(dot(u, uN), -0.86)), c.y) * (1.0 + c.z * u.y) * uK; }
void main(){ vec3 p; float a = 1.0;
  if (aT < 0.5) { float f = fract(aQ.w + uT * uVw); p = aQ.xyz * (f * surf(uTS, aQ.xyz)); a = smoothstep(0.04, 0.42, f); vC = vec3(1.0, 0.8, 0.42); }
  else if (aT < 1.5) { float f = fract(aQ.y + uT * 0.022 * (0.6 + aQ.w)); float th = 0.06 + f * 2.15; vec3 u = uN * cos(th) + (uE1 * cos(aQ.x) + uE2 * sin(aQ.x)) * sin(th);
    p = u * mix(surf(uTS, u), surf(uHP, u), 0.08 + 0.84 * aQ.z); a = smoothstep(0.0, 0.08, f) * (1.0 - smoothstep(0.8, 1.0, f)); vC = vec3(1.0, 0.42, 0.26); }
  else { float f = fract(aQ.z + uT * 0.02 * (0.7 + 0.6 * aQ.w)); p = uN * mix(560.0, -460.0, f) + uE1 * aQ.x + uE2 * aQ.y; float rr = max(length(p), 1e-3); vec3 u = p / rr; float rh = surf(uHP, u) * 1.05;
    if (rr < rh) p = u * rh; a = smoothstep(0.0, 0.06, f) * (1.0 - smoothstep(0.9, 1.0, f)); vC = vec3(0.45, 0.72, 1.0); }
  vC *= a; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * (aT > 1.5 ? 0.9 : 1.0); }`;
const HS_FS = `uniform float uGain; varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float a = exp(-dot(d, d) * 9.0) * uGain; gl_FragColor = vec4(vC * a, 1.0);${SP.GLSL.END}}`;
const HS_VSN = "varying vec3 vN; varying vec3 vP; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }";
const HS_FSN = `uniform vec3 uCol; uniform float uK; uniform float uPow; varying vec3 vN; varying vec3 vP; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(-vP))); gl_FragColor = vec4(uCol * pow(f, uPow) * uK, 1.0);${SP.GLSL.END}}`;
MODES.m10 = { title: "Нарны салхи ба гаригуудын харилцан үйлчлэл", scene: { unit: C.AU, clock: { jd: SP.jdOf(2002, 1, 1), rate: 730.5, show: true }, sky: { mw: 0.5 }, ambient: 0.05, extent: 1400, nearMax: 0.5 }, make(S, X) {
  const T = S.T, yrOf = (jd) => 2000 + (jd - C.J2000) / YEAR, jdOfY = (y) => C.J2000 + (y - 2000) * YEAR, Y0 = 1977.6, Y1 = 2060;
  const dirOf = (lon, lat) => new T.Vector3(Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.sin(lat * D2R), -Math.cos(lat * D2R) * Math.sin(lon * D2R));   // эклиптик → three (x, z, −y)
  const N = dirOf(255.4, 5.1), E1 = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), N).normalize(), E2 = new T.Vector3().crossVectors(N, E1).normalize();
  const surf = (c, u) => c[0] * Math.pow(2 / (1 + Math.max(u.dot(N), -0.86)), c[1]) * (1 + c[2] * u.y);   // гадаргын зай (а.н.) u чиглэлд, тулгуур төлөвт
  S.star({ k: "sun", n: "Нар", r: 0.00465, temp: 5772, corona: false }); S.glow([0, 0, 0], { size: 9, color: "#ffd9a0", k: 0.5, fall: 2.6 });
  const gb = {}; for (const k of ["jupiter", "saturn", "uranus", "neptune"]) { gb[k] = S.planet(k, { r: 0.35, label: false }); S.circle(B[k].a, { color: "#6b7fa3", opacity: 0.55, n: 160 }); }
  S.belt({ n: S.lo ? 900 : 2600, rIn: 30, rOut: 50, thick: 0.08, color: "#9fb3c8", v: 0, size: 0.14, gain: 1.4, floor: 1 });
  // ---- зондын зам: гариг дайрах цэгүүдийн хооронд нум, сүүлчийн гаригаас цааш асимптотын шулуун; r(t) — бодит огноо/зайн зангилаагаар
  const va = new T.Vector3(), vb = new T.Vector3();
  function mkProbe(key) {
    const d = VGR[key], K = d.fly.map(([pl, y, m, dd]) => { const jd = SP.jdOf(y, m, dd), p = SP.helio(pl, jd), v = new T.Vector3(p[0], p[2], -p[1]); return { t: yrOf(jd), p: v, r: v.length(), u: v.clone().normalize(), pl }; });
    const Lk = K[K.length - 1], dv = dirOf(d.dir[0], d.dir[1]), bq = Lk.p.dot(dv), c0 = Lk.p.lengthSq(), RT = [[Lk.t, Lk.r], d.ts, d.hp];
    const pr = { key, d, K, pos: new T.Vector3(), r: 1, reg: 0, st: null };
    pr.rT = (yr) => { if (yr <= K[0].t) return K[0].r; for (let i = 0; i < K.length - 1; i++) if (yr <= K[i + 1].t) return lerp(K[i].r, K[i + 1].r, (yr - K[i].t) / (K[i + 1].t - K[i].t));
      let a = RT[0]; for (let j = 1; j < RT.length; j++) { if (yr <= RT[j][0]) return lerp(a[1], RT[j][1], (yr - a[0]) / (RT[j][0] - a[0])); a = RT[j]; } return a[1] + d.vInf * (yr - a[0]); };
    pr.tR = (r) => { let a = K[0].t, b = 2600; for (let i = 0; i < 44; i++) { const m = 0.5 * (a + b); if (pr.rT(m) < r) a = m; else b = m; } return 0.5 * (a + b); };
    pr.posR = (r, out) => { if (r <= K[0].r) return out.copy(K[0].p);
      for (let i = 0; i < K.length - 1; i++) if (r <= K[i + 1].r) { const f = (r - K[i].r) / (K[i + 1].r - K[i].r), w = Math.acos(clamp(K[i].u.dot(K[i + 1].u), -1, 1)), sw = Math.sin(w) || 1e-9; return out.copy(K[i].u).multiplyScalar(Math.sin((1 - f) * w) / sw).addScaledVector(K[i + 1].u, Math.sin(f * w) / sw).normalize().multiplyScalar(r); }
      return out.copy(Lk.p).addScaledVector(dv, -bq + Math.sqrt(Math.max(bq * bq - c0 + r * r, 0))); };
    const pts = []; for (let y = K[0].t; y <= Y1 + 30; y += y < 1990 ? 0.1 : 0.5) { pr.posR(pr.rT(y), va); pts.push([va.x, va.y, va.z]); } pr.path = S.line(pts, { color: d.col, opacity: 0.75 }); pr.path.frustumCulled = false;
    // зондын загвар (≈ 3.7 м антенн → 3 а.н. болтол томруулсан): тэвш антенн, их бие, RTG-ийн гар, багажийн гар, соронзон хэмжигчийн урт гар
    const g = new T.Group(), M = (c, r = 0.6, e = 0.4) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.05, emissive: c, emissiveIntensity: e, side: T.DoubleSide });
    const dish = new T.Mesh(new T.SphereGeometry(1.6, 28, 8, 0, TAU, 0, 0.72), M("#f1f5f9", 0.5, 0.55)); dish.rotation.x = Math.PI / 2; dish.position.z = -1.25;   // нээлттэй тал −Z (Нар/Дэлхий рүү)
    const feed = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.9, 6), M("#cbd5e1")); feed.rotation.x = Math.PI / 2; feed.position.z = -0.35; const sub = new T.Mesh(new T.CylinderGeometry(0.16, 0.1, 0.1, 12), M("#e2e8f0")); sub.rotation.x = Math.PI / 2; sub.position.z = -0.8;
    const bus = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 0.34, 10), M("#3f4652", 0.7)); bus.rotation.x = Math.PI / 2; bus.position.z = 0.42; const tank = new T.Mesh(new T.SphereGeometry(0.3, 14, 10), M("#c9a227", 0.45)); tank.position.z = 0.42;
    const rod = (len, r, c) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, len, 6), M(c)); m.geometry.translate(0, len / 2, 0); return m; };
    const rb = rod(1.9, 0.035, "#94a3b8"); rb.rotation.z = -Math.PI / 2 - 0.25; rb.position.z = 0.5; for (let i = 0; i < 3; i++) { const q = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.42, 10), M("#1f2937", 0.8)); q.position.y = 1.15 + i * 0.46; rb.add(q); }
    const sb = rod(1.7, 0.035, "#94a3b8"); sb.rotation.z = Math.PI / 2 - 0.2; sb.position.z = 0.5; const plat = new T.Mesh(new T.BoxGeometry(0.34, 0.3, 0.3), M("#e5e7eb")); plat.position.y = 1.75; sb.add(plat);
    const mb = rod(4.2, 0.02, "#d4d4d8"); mb.rotation.set(0.5, 0, 2.5); mb.position.z = 0.5; const w1 = rod(2.6, 0.012, "#fde68a"); w1.rotation.set(0.9, 0, 0.75); w1.position.z = 0.6; const w2 = rod(2.6, 0.012, "#fde68a"); w2.rotation.set(0.9, 0, -0.75); w2.position.z = 0.6;
    g.add(dish, feed, sub, bus, tank, rb, sb, mb, w1, w2); g.scale.setScalar(0.95); S.root.add(g); pr.g = g; pr.txt = "";
    pr.mk = S.mark(() => pr.pos, d.n, { color: d.col }); pr.tg = S.target({ k: key, n: d.n, pos: pr.pos, r: 3, dist: 4, dir: [0.4, 0.3, 1] }); return pr;
  }
  const PR = { v1: mkProbe("v1"), v2: mkProbe("v2") };
  // ---- гадаргуунуудыг хоёр «Вояжер»-ын бодит огтлолтоор тохируулна: r_s(u) = S0·(2/(1+cos θ))^α·(1 + κ·sin β), α — хэлбэрийн таамаг (TS 0.25, HP 0.6)
  const calib = (al, key) => { const q = ["v1", "v2"].map((k) => { const r = VGR[k][key][1]; PR[k].posR(r, va).normalize(); return [r / Math.pow(2 / (1 + Math.max(va.dot(N), -0.86)), al), va.y]; }); const sk = (q[0][0] - q[1][0]) / (q[0][1] - q[1][1]), s0 = q[0][0] - sk * q[0][1]; return [s0, al, sk / s0]; };
  const TSc = calib(0.25, "ts"), HPc = calib(0.6, "hp"), G = new T.Group(); S.root.add(G);
  function shell(c, thMax, color, kk, pw, mer) {
    const nT = S.lo ? 26 : 44, nP = S.lo ? 36 : 60, pos = new Float32Array((nT + 1) * (nP + 1) * 3), idx = [], at = (th, ps, out) => { out.copy(N).multiplyScalar(Math.cos(th)).addScaledVector(E1, Math.sin(th) * Math.cos(ps)).addScaledVector(E2, Math.sin(th) * Math.sin(ps)); return out.multiplyScalar(surf(c, out)); };
    let q = 0; for (let i = 0; i <= nT; i++) for (let j = 0; j <= nP; j++) { at((i / nT) * thMax, (j / nP) * TAU, va); pos[q++] = va.x; pos[q++] = va.y; pos[q++] = va.z; }
    for (let i = 0; i < nT; i++) for (let j = 0; j < nP; j++) { const a = i * (nP + 1) + j, b = a + nP + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: HS_VSN, fragmentShader: HS_FSN, uniforms: { uCol: { value: S.col(color) }, uK: { value: kk }, uPow: { value: pw } }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 6; G.add(m);
    const ln = []; for (let j = 0; j < mer; j++) { let p0 = null; for (let i = 0; i <= 40; i++) { at((i / 40) * thMax, (j / mer) * TAU, va); const p = [va.x, va.y, va.z]; if (p0) ln.push(p0, p); p0 = p; } }
    for (const th of [0.5, 1.0, 1.5, 2.0, 2.5]) { if (th > thMax) break; let p0 = null; for (let j = 0; j <= 72; j++) { at(th, (j / 72) * TAU, va); const p = [va.x, va.y, va.z]; if (p0) ln.push(p0, p); p0 = p; } }
    const l = S.line(ln, { color, opacity: 0.3, segments: true, parent: G }); l.frustumCulled = false;
  }
  shell(TSc, Math.PI, "#fbbf24", 0.22, 2.4, 8); shell(HPc, 2.25, "#38bdf8", 0.28, 2.6, 12);
  // ---- бөөмс: нарны салхи (шар, радиал), гелиосферийн бүрхүүл (улаан, сүүл рүү эргэнэ), од хоорондын салхи (цэнхэр, гелиопаузыг тойрно)
  const nW = S.lo ? 1700 : 5200, nH = S.lo ? 1000 : 3000, nI = S.lo ? 1700 : 5200, NPt = nW + nH + nI, aQ = new Float32Array(NPt * 4), aT = new Float32Array(NPt), rq = SP.rng(2077);
  for (let i = 0; i < NPt; i++) { const ty = i < nW ? 0 : i < nW + nH ? 1 : 2; aT[i] = ty;
    if (ty === 0) { const c = rq() * 2 - 1, s = Math.sqrt(1 - c * c), a = rq() * TAU; aQ[i * 4] = s * Math.cos(a); aQ[i * 4 + 1] = c * 0.85; aQ[i * 4 + 2] = s * Math.sin(a); const n = Math.hypot(aQ[i * 4], aQ[i * 4 + 1], aQ[i * 4 + 2]); aQ[i * 4] /= n; aQ[i * 4 + 1] /= n; aQ[i * 4 + 2] /= n; aQ[i * 4 + 3] = rq(); }
    else if (ty === 1) { aQ[i * 4] = rq() * TAU; aQ[i * 4 + 1] = rq(); aQ[i * 4 + 2] = rq(); aQ[i * 4 + 3] = rq(); }
    else { const r = 470 * Math.sqrt(rq()), a = rq() * TAU; aQ[i * 4] = r * Math.cos(a); aQ[i * 4 + 1] = r * Math.sin(a); aQ[i * 4 + 2] = rq(); aQ[i * 4 + 3] = rq(); } }
  const pg = new T.BufferGeometry(); pg.setAttribute("position", new T.BufferAttribute(new Float32Array(NPt * 3), 3)); pg.setAttribute("aQ", new T.BufferAttribute(aQ, 4)); pg.setAttribute("aT", new T.BufferAttribute(aT, 1));
  const pu = { uT: { value: 0 }, uK: { value: 1 }, uVw: { value: 0.1 }, uPx: { value: S.q === "hi" ? 3.6 : 4.4 }, uGain: { value: S.q === "hi" ? 1.0 : 1.05 }, uTS: { value: new T.Vector3(TSc[0], TSc[1], TSc[2]) }, uHP: { value: new T.Vector3(HPc[0], HPc[1], HPc[2]) }, uN: { value: N }, uE1: { value: E1 }, uE2: { value: E2 } };
  const pm = new T.Points(pg, new T.ShaderMaterial({ uniforms: pu, vertexShader: HS_VS, fragmentShader: HS_FS, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); pm.frustumCulled = false; pm.renderOrder = 6; S.root.add(pm);
  // ---- шошго, очих газар
  const uTs = N.clone().multiplyScalar(-0.2).addScaledVector(E2, 0.98).normalize(), uHp = N.clone().multiplyScalar(-0.35).addScaledVector(E2, -0.94).normalize(), pTs = new T.Vector3(), pHp = new T.Vector3(), pIs = new T.Vector3(), pTl = new T.Vector3(), pNs = new T.Vector3(), pSh = new T.Vector3();
  const mTs = S.mark(() => pTs, "", { color: "#fcd34d" }), mHp = S.mark(() => pHp, "", { color: "#7dd3fc" }); S.mark(() => pIs, "Од хоорондын салхи 26 км/с", { color: "#93c5fd" }); S.mark(() => pTl, "Гелиосферийн сүүл", { color: "#7dd3fc" });
  S.target({ k: "nose", n: "Гелиопаузын хошуу", pos: pNs, r: 30, dist: 5, dir: [0.9, 0.4, 0.2] }); S.target({ k: "sheath", n: "Гелиосферийн бүрхүүл", pos: pSh, r: 20, dist: 4, dir: [0.9, 0.4, 0.2] });
  let kS = 1, scan = null, pts = [], lastYr = -1, lastTx = "", found = {};
  const P1 = () => (+X.p.n1 || HS_N) * 1e6 * MP * Math.pow((+X.p.v || HS_V) * 1e3, 2);   // 1 а.н. дэх динамик даралт, Па
  const cur = () => PR[X.p.probe] || PR.v1, yrNow = () => yrOf(S.clock.jd);
  // плазмын төлөв зондын замын r зайд: муж 0 — дуунаас хурдан салхи, 1 — гелиосферийн бүрхүүл, 2 — од хоорондын орчин
  function stateAt(pr, r) {
    pr.posR(r, vb); const u = va.copy(vb).normalize(), rts = kS * surf(TSc, u), rhp = kS * surf(HPc, u), n1 = +X.p.n1 || HS_N, vw = +X.p.v || HS_V, cs = 2.5;   // шахалтын харьцаа ≈ 2–2.5 (V2: Richardson нар 2008)
    let reg = 0, n = n1 / (r * r), v = vw, Bf = (5 / Math.SQRT2) * Math.sqrt(1 + r * r) / (r * r);   // Паркерын мушгиа: 1 а.н.-д 5 нТл
    if (r >= rhp) { reg = 2; n = 0.08; v = 26; Bf = 0.48; } else if (r >= rts) { reg = 1; const x = (r - rts) / Math.max(rhp - rts, 1e-6); n = (cs * n1) / (rts * rts); v = (vw / cs) * (1 - 0.8 * x); Bf = cs * (5 / Math.SQRT2) / rts * (1 + 0.6 * x); }
    const ns = n * (1 + 0.04 * nz(r, pr.key === "v1" ? 1 : 2));
    return { r, reg, n: ns, v, B: Bf, P: ns * 1e6 * MP * v * v * 1e6 * 1e12, rts, rhp };   // P — пПа
  }
  const nz = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233 + 0.37) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };   // багажийн тогтсон шуугиан −1…1
  const crossR = (pr, c) => { let a = 1.2, b = 4000; for (let i = 0; i < 46; i++) { const m = 0.5 * (a + b); pr.posR(m, va).normalize(); if (m < kS * surf(c, va)) a = m; else b = m; } return 0.5 * (a + b); };
  const REG = ["нарны салхи (дуунаас хурдан)", "гелиосферийн бүрхүүл", "од хоорондын орчин"];
  function geom() {
    kS = clamp(Math.sqrt(P1() / (HS_N * 1e6 * MP * Math.pow(HS_V * 1e3, 2))), 0.2, 3.2); G.scale.setScalar(kS); pu.uK.value = kS; pu.uVw.value = 0.1 * (+X.p.v || HS_V) / HS_V / Math.sqrt(kS);
    pTs.copy(uTs).multiplyScalar(kS * surf(TSc, uTs)); pHp.copy(uHp).multiplyScalar(kS * surf(HPc, uHp)); pIs.copy(N).multiplyScalar(kS * HPc[0] + 150).addScaledVector(E2, 120); pTl.copy(N).multiplyScalar(-kS * 300);
    pNs.copy(N).multiplyScalar(kS * HPc[0]); pSh.copy(N).multiplyScalar(kS * 0.5 * (HPc[0] + TSc[0]));
    const tx = "Төгсгөлийн цохилтын долгион ≈ " + Math.round(kS * TSc[0]) + " а.н. (хошуу)"; if (tx !== lastTx) { lastTx = tx; mTs.set(tx); mHp.set("Гелиопауз ≈ " + Math.round(kS * HPc[0]) + " а.н. (хошуу)"); } S.V.wake();
  }
  function place() {
    const jd = S.clock.jd, yr = yrOf(jd); for (const k of Object.keys(gb)) { const p = SP.helio(k, jd); gb[k].pos.set(p[0], p[2], -p[1]); }
    for (const pr of [PR.v1, PR.v2]) { pr.r = pr.rT(yr); pr.posR(pr.r, pr.pos); pr.g.position.copy(pr.pos); va.copy(pr.pos).normalize().negate(); pr.g.quaternion.setFromUnitVectors(vb.set(0, 0, -1), va);
      const tx = pr.d.n + " · " + pr.r.toFixed(pr.r < 20 ? 1 : 0) + " а.н."; if (tx !== pr.txt) { pr.txt = tx; pr.mk.set(tx); } }
  }
  function record(pr, r, tag) {
    const s = stateAt(pr, r), yr = pr.tR(r), q = [+Math.log10(r).toFixed(4), +Math.log10(s.P).toFixed(4)];
    X.row([pr.d.n, yr.toFixed(1), +r.toFixed(1), sci(s.n, 3), Math.round(s.v), sci(s.P, 3), sci(s.B, 2), REG[s.reg] + (tag ? " — " + tag : "")]); X.plot(s.reg ? 1 : 0, q[0], q[1]); if (!s.reg) pts.push(q); X.step(1); return s;
  }
  function conclude() {
    const f = pts.length >= 3 ? (() => { let sx = 0, sy = 0, sxx = 0, sxy = 0; const n = pts.length; for (const q of pts) { sx += q[0]; sy += q[1]; sxx += q[0] * q[0]; sxy += q[0] * q[1]; } const d = n * sxx - sx * sx; return d > 1e-9 ? (n * sxy - sx * sy) / d : null; })() : null;
    const ks = Object.keys(found); if (f == null || !ks.length) return; X.step(2); if (ks.length >= 2) X.step(3);
    const ref = Math.abs(kS - 1) < 0.02, ls = ks.map((k) => { const q = found[k], d = VGR[k]; return "<b>«" + d.n + "»</b>: " + q.rts.toFixed(1) + " а.н.-д салхины хурд " + Math.round(q.v0) + " → " + Math.round(q.v1) + " км/с болж огцом унав — <b>төгсгөлийн цохилтын долгион</b>" + (ref ? " (бодит огтлолт: " + d.ts[1] + " а.н., " + Math.floor(d.ts[0]) + " он)" : "") + "; тэнд P ≈ " + sci(q.P, 2) + " пПа. " + q.rhp.toFixed(1) + " а.н.-д нягт " + Math.round(q.jump) + " дахин өсөж, Нарны салхи бүрэн зогсов — <b>гелиопауз</b>" + (ref ? " (бодит: " + d.hp[1] + " а.н., " + Math.floor(d.hp[0]) + " он)" : "") + "."; }).join(" ");
    X.result("lg P – lg r шулууны налуу <b>" + f.toFixed(2) + "</b> ≈ −2: нарны салхи тогтмол хурдаар тэлэх тул нягт, динамик даралт <b>1/r²</b>-аар буурна. Бархасбадийн зайд даралт Дэлхийнхээс 27 дахин, Далайн вангийн зайд 900 дахин бага — иймээс аварга гаригуудын соронзон мандал асар том. " + ls + " Цохилтын долгион дээрх даралт од хоорондын орчны даралттай (≈ " + HS_PISM + " пПа) тэнцэж байна: Нарны салхи тэнд л «хүчээ барна»." + (ks.length >= 2 ? " Өмнө зүг рүү явсан «Вояжер-2» хилд ойрхон тулсан нь гелиосфер тэгш бөмбөрцөг биш — од хоорондын соронзон орон өмнөд талыг нь шахдаг." : "") + (ref ? "" : " (Та салхины даралтыг өөрчилсөн тул гелиосфер тулгуур хэмжээнээсээ " + kS.toFixed(2) + " дахин өөр байна: r ∝ √P.)"));
  }
  function card() { const pr = cur(), d = pr.d, pn = { earth: "хөөрсөн", jupiter: "Бархасбадь", saturn: "Санчир", uranus: "Тэнгэрийн ван", neptune: "Далайн ван" };
    S.card("<h5>«" + d.n + "»</h5><table>" + d.fly.map(([pl, y, m, dd]) => "<tr><td>" + pn[pl] + "</td><td>" + y + "." + String(m).padStart(2, "0") + "." + String(dd).padStart(2, "0") + "</td></tr>").join("") + "<tr><td>Гарах чиглэл</td><td>эклиптикээс " + (d.dir[1] > 0 ? "хойш " : "урагш ") + Math.abs(d.dir[1]) + "°</td></tr><tr><td>Холдох хурд</td><td>" + d.vInf + " а.н./жил (" + (d.vInf * 4.7404).toFixed(1) + " км/с)</td></tr></table><small>Шар бөөмс — нарны салхи, улаан — цохилтын долгионд саарч халсан бүрхүүл, цэнхэр — од хоорондын салхи. Зондыг ≈ 10¹¹ дахин томруулсан.</small>"); }
  function frame(sec) { const c = N.clone().multiplyScalar(-35 * kS); S.frame({ center: [c.x, c.y, c.z], w: 800 * kS, h: 500 * kS, dir: [0.9, 0.42, 0.22] }, sec); }
  S.clock.text = () => yrNow().toFixed(1) + " он";
  return {
    goal: "Нарны салхи гариг бүрийг дайран өнгөрөхдөө сийрэгжсээр эцэст нь од хоорондын орчинд тулж зогсдог — Нарны аймаг бүхэлдээ <b>гелиосфер</b> хэмээх аварга бөмбөлөг дотор оршино. «Вояжер»-ын замаар салхины нягт, хурд, даралтыг гариг бүрийн зайд хэмжиж <b>P ∝ 1/r²</b> хуулийг гаргаад, салхи зогсох хоёр хил — <b>төгсгөлийн цохилтын долгион</b> ба <b>гелиопауз</b>-ыг олж «Вояжер»-ын бодит огтлолттой тулгана.",
    kit: ["Гадаад Нарны аймаг (1 нэгж = 1 а.н.): аварга гаригууд бодит байрлалдаа, Койперийн бүс", "«Вояжер-1, 2»: бодит хөөрсөн ба гариг дайрсан огноо, гарах чиглэл", "Плазмын хэмжигч (нягт, хурд), соронзон хэмжигч", "Төгсгөлийн цохилтын долгион (шар тор) ба гелиопауз (цэнхэр тор) — хоёр «Вояжер»-ын огтлолтоор тохируулсан гадаргуу", "lg P – lg r график"],
    theory: "Нарны салхи бараг тогтмол хурдтай (≈ 440 км/с) бүх зүг рүү тэлнэ. Бөмбөрцгийн гадаргуу r²-аар өсөх тул нягт <b>n = n₁/r²</b>, динамик даралт <b>P = n·m<sub>p</sub>·v² ∝ 1/r²</b> (1 а.н.-д ≈ 2 нПа).<br>Гаригийн соронзон мандлын хэмжээг энэ даралт тогтооно (r ∝ P<sup>−1/6</sup>): Нарнаас хол гаригт салхи сул тул бамбай нь том.<br>Салхины даралт од хоорондын орчны даралт (≈ 0.2 пПа)-тай тэнцэх зайд салхи дуунаас хурдан байдлаа алдаж огцом саарна — <b>төгсгөлийн цохилтын долгион</b>: r<sub>TS</sub> ≈ 1 а.н.·√(P₁/P<sub>ISM</sub>) ≈ 90–100 а.н.<br>Саарч халсан плазм <b>гелиосферийн бүрхүүл</b>-ээр сүүл рүү урсана. Нарны плазм од хоорондын плазмтай тулах хил нь <b>гелиопауз</b>: тэнд нягт ≈ 40–50 дахин өснө (0.002 → 0.08 см⁻³).<br>Нарны идэвхжлийн мөчлөгт салхины даралт өөрчлөгдөхөд гелиосфер «амьсгална»: r ∝ √P₁.",
    safety: "Гелиосферийн хэлбэр тодорхойгүй хэвээр (сүүлт од шиг сунасан уу, бөөрөнхий үү) — энд r(θ) = r₀·(2/(1 + cos θ))<sup>α</sup> хэлбэрийг таамаглаж, хэмжээ ба хойд–өмнөд тэгш бус байдлыг хоёр «Вояжер»-ын дөрвөн огтлолтоор тохируулсан. Иймээс хилийн зай «Вояжер»-ынхтай тулгуур салхины үед (n = 6 см⁻³, v = 440 км/с) яг таарна; бие даан шалгагдах зүйл нь 1/r² хууль ба даралтын тэнцвэр. Гариг дайрах хоорондын зам тойм нум. Бүрхүүл дэх урсгал, шахалтын харьцаа (2.5), багажийн шуугиан (±4 %) хялбарчилсан. Зонд, гаригийн хэмжээг томруулсан.",
    steps: ["«Вояжер»-ын заалтыг ажигла: Нарнаас холдох тусам нягт, даралт хэрхэн буурч байна вэ?", "«Замын дагуу хэмжих» дар — зонд хөөрснөөс эхлэн гариг бүрийн зайд хэмжинэ (эсвэл «Он» гулсуураар байрлуулж «Хэмжилтийг бүртгэх»).", "lg P – lg r графикийн налууг ол. Хүснэгтээс хурд огцом унасан ба нягт огцом өссөн зайг ол.", "Нөгөө «Вояжер»-ыг сонгож давтан хэмжээд хоёр чиглэл дэх хилийн зайг харьцуул.", "Салхины нягт, хурдыг өөрчилж гелиосфер хэрхэн томорч, жижгэрэхийг ажигла (r ∝ √P)."],
    params: [
      { k: "probe", n: "Зонд", opts: [["v1", "Вояжер-1 (хойд зүг)"], ["v2", "Вояжер-2 (өмнөд зүг)"]], v: "v1" },
      { k: "yr", n: "Он", min: 1978, max: Y1, step: 0.5, v: 2002 },
      { k: "n1", n: "Салхины нягт (1 а.н.-д)", u: "см⁻³", min: 2, max: 20, step: 0.5, v: HS_N },
      { k: "v", n: "Салхины хурд", u: "км/с", min: 300, max: 800, step: 10, v: HS_V },
      { k: "rate", n: "Цагийн хурд", opts: [[730.5, "2 жил/с"], [182.625, "0.5 жил/с"], [1826.25, "5 жил/с"], [0, "Зогсоох"]], v: 730.5 },
    ],
    actions: [{ k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "scan", n: "Замын дагуу хэмжих", icon: "play" }, { k: "home", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "lg r (а.н.)", y: "lg P (пПа)", type: "scatter", fit: true, series: [{ n: "Нарны салхи", c: "#d97706" }, { n: "Бүрхүүл ба од хоорондын орчин", c: "#2563eb" }], lines: [{ y: +Math.log10(HS_PISM).toFixed(2), n: "од хоорондын орчны даралт", c: "#64748b" }] },
    cols: ["Зонд", "Он", "r, а.н.", "n, см⁻³", "v, км/с", "P, пПа", "B, нТл", "Муж"],
    reset() { scan = null; pts = []; found = {}; lastYr = -1; S.clock.jd = jdOfY(2002); S.clock.rate = +X.p.rate; geom(); place(); for (const pr of [PR.v1, PR.v2]) pr.reg = stateAt(pr, pr.r).reg; card(); frame(0); },
    onParam(k, v) {
      if (k === "probe") { if (scan) { X.setParam("probe", scan.pr.key); return; } card(); X.step(0); }
      else if (k === "yr") { if (scan) return; S.clock.jd = jdOfY(+v); lastYr = +v; place(); for (const pr of [PR.v1, PR.v2]) pr.reg = stateAt(pr, pr.r).reg; }
      else if (k === "rate") { if (!scan) S.clock.rate = +v; }
      else { geom(); for (const pr of [PR.v1, PR.v2]) pr.reg = stateAt(pr, pr.r).reg; X.step(4); }
    },
    onAction(k) {
      if (k === "home") { frame(0.8); return; } if (scan) return; const pr = cur();
      if (k === "rec") { const r = Math.max(pr.r, 1.02); record(pr, r, ""); return; }
      const rts = crossR(pr, TSc), rhp = crossR(pr, HPc), rEnd = Math.min(rhp + 9, pr.rT(Y1 + 25)), list = HS_FAR.filter((q) => q[0] < rts - 3).map((q) => ({ r: q[0], tag: q[1] }));
      list.push({ r: rts - 0.6, tag: "цохилтын долгионы өмнө", ts: 0 }, { r: rts + 0.6, tag: "цохилтын долгионы ард", ts: 1 }, { r: 0.5 * (rts + rhp), tag: "" }, { r: rhp - 0.6, tag: "гелиопаузын өмнө", hp: 0 }, { r: rhp + 0.6, tag: "гелиопаузын ард", hp: 1 }, { r: rhp + 8, tag: "" });
      scan = { pr, list: list.filter((q) => q.r <= rEnd), i: 0, rts, rhp, q: {} }; const t0 = pr.K[0].t + 0.02, t1 = pr.tR(scan.list[scan.list.length - 1].r) + 0.3;
      S.clock.jd = jdOfY(t0); S.clock.rate = ((t1 - t0) * YEAR) / 6.2; S.clock.paused = false; X.note("«" + pr.d.n + "» хөөрлөө: замын дагуу " + scan.list.length + " цэгт хэмжинэ…");
    },
    tick(dt) {
      pu.uT.value = (pu.uT.value + Math.min(dt, 0.1)) % 3600; if (yrNow() > Y1 + 26) S.clock.jd = jdOfY(Y1 + 26); if (!scan && yrNow() > Y1) { S.clock.jd = jdOfY(Y1); }
      place(); const yr = yrNow();
      if (scan) { const pr = scan.pr, L = scan.list;
        while (scan.i < L.length && pr.r >= L[scan.i].r) { const q = L[scan.i++], s = record(pr, q.r, q.tag); if (q.ts === 0) { scan.q.v0 = s.v; scan.q.P = s.P; } if (q.ts === 1) scan.q.v1 = s.v; if (q.hp === 0) scan.q.n0 = s.n; if (q.hp === 1) scan.q.jump = s.n / Math.max(scan.q.n0 || s.n, 1e-9); }
        if (scan.i >= L.length) { found[pr.key] = { rts: scan.rts, rhp: scan.rhp, ...scan.q }; scan = null; S.clock.rate = +X.p.rate; pr.reg = stateAt(pr, pr.r).reg; conclude(); X.note("«" + pr.d.n + "»: цохилтын долгион " + found[pr.key].rts.toFixed(1) + " а.н., гелиопауз " + found[pr.key].rhp.toFixed(1) + " а.н."); } }
      else { const pr = cur(), s = stateAt(pr, Math.max(pr.r, 1.02)); if (s.reg > pr.reg && S.clock.rate > 0) X.note("«" + pr.d.n + "» " + pr.r.toFixed(1) + " а.н.-д " + (s.reg === 1 ? "төгсгөлийн цохилтын долгионыг" : "гелиопаузыг") + " огтоллоо (" + yr.toFixed(1) + " он)"); pr.reg = s.reg; const o = cur() === PR.v1 ? PR.v2 : PR.v1; o.reg = stateAt(o, Math.max(o.r, 1.02)).reg; }
      const ys = clamp(Math.round(yr * 2) / 2, 1978, Y1); if (ys !== lastYr && !scan) { lastYr = ys; X.setParam("yr", ys); }
    },
    read() { const pr = cur(), r = Math.max(pr.r, 1.02), s = stateAt(pr, r); return [["Зонд", pr.d.n + " · " + yrNow().toFixed(1) + " он"], ["Нарнаас r", r.toFixed(1) + " а.н. (гэрэл " + fmt.time((r * C.AU) / C.c) + ")"], ["Плазмын нягт n", sci(s.n, 3), "см⁻³"], ["Урсгалын хурд v", Math.round(s.v), "км/с"], ["Динамик даралт P", sci(s.P, 3), "пПа"], ["Соронзон орон B", sci(s.B, 2), "нТл"], ["Муж", REG[s.reg]]]; },
    busy: () => !!scan,
  };
} };

/* ======================= бүртгэл ======================= */
L.sim("ssz", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
