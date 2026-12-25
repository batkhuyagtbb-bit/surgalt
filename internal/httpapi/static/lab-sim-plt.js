/* surgalt.mn — сансар судлалын хөдөлгүүр «plt»: «Гариг судлал» салбарын чулуун гаригууд (planets-1 … planets-4). Kit: lab-sim-spk.js (SGSpace).
   Буд:     m01 — тогооны сүүдрээр гүн хэмжих (d–D хууль) · m02 — радиометрээр гадаргын температур · m03 — 3:2 резонанс, нарны хоног
   Сугар:   m04 — буух аппаратаар агаар мандлыг зондлох (VIRA) · m05 — хүлэмжийн нөлөө (саарал агаар мандал) · m06 — гадаргын даралт, их биеийн туршилт
   Дэлхий:  m07 — газар хөдлөлийн долгионоор дотоод бүтэц (сүүдрийн бүс) · m08 — соронзон мандал ба нарны салхи · m09 — Фукогийн савлуур
   Ангараг: m10 — MOLA өндрийн зүсэлт, 3D рельеф · m11 — цаг уурын станц (даралтын улирлын мөчлөг) · m12 — эртний далай (усны түвшин, эзэлхүүн)
   Гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-spk.js. Тоон өгөгдлийн эх сурвалжийг горим бүрийн өмнөх тайлбарт заасан. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const PI = Math.PI, SIG = 5.670374e-8, AUK = 149597.87; // AUK — 1 а.н. мянган км-ээр
const row2 = (a, b) => "<tr><td>" + a + "</td><td>" + b + "</td></tr>";
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const P3 = (out, lat, lon, r = 1) => out.set(Math.cos(lat) * Math.cos(lon) * r, Math.sin(lat) * r, -Math.cos(lat) * Math.sin(lon) * r); // өргөрөг, зүүн уртраг (рад) → биетийн координат
const lonTxt = (d) => Math.abs(d).toFixed(1) + "° " + (d >= 0 ? "з.у." : "б.у."), latTxt = (d) => Math.abs(d).toFixed(1) + "° " + (d >= 0 ? "х.ө." : "ө.ө.");
const MODES = {};

/* ---- нийтлэг хэрэгсэл ---- */
function tools(S) {
  const T = S.T, cw = new T.Vector3(), ft = new T.Vector3();
  const cam = (out) => out.copy(S.V.camera.position).sub(S.root.position);                     // камер орчлонгийн координатаар
  const front = (p, b) => { cam(cw).sub(b.pos); ft.copy(p).sub(b.pos); return ft.dot(cw) > b.r * b.r * 0.97 ? p : null; }; // гадаргын цэг камер талд байвал p
  return { T, cam, front };
}
function grab(tx, W, H) { try { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(tx.image, 0, 0, W, H); return cx.getImageData(0, 0, W, H).data; } catch { return null; } }
// эквирект зургийн (W×H, нэг сувгийн Float32Array) хоёр шугаман түүвэр
function sampler(a, W, H) { return (lat, lon) => { let u = (lon / TAU + 0.5) * W - 0.5, v = clamp((0.5 - lat / PI) * H - 0.5, 0, H - 1.001); u = ((u % W) + W) % W; const x0 = Math.floor(u), y0 = Math.floor(v), x1 = (x0 + 1) % W, fx = u - x0, fy = v - y0;
  return (a[y0 * W + x0] * (1 - fx) + a[y0 * W + x1] * fx) * (1 - fy) + (a[(y0 + 1) * W + x0] * (1 - fx) + a[(y0 + 1) * W + x1] * fx) * fy; }; }
/* Гаригийн бөмбөрцөг дээрх туйлын торон «нөхөөс» (тогоо, уул, хотгорын 3D рельеф). Оройн өнгө aCol = бэлэн гэрэлтэлт (kit-ийн биетийн
   шэйдэртэй ижил томьёогоор CPU дээр тооцсон: alb·(2.2·dif + amb)·gain) + альфа; захдаа уусна. Орой: 0 = төв, 1 + (j−1)·NA + a. */
function polarPatch(S, NR, NA) {
  const T = S.T, NV = 1 + NR * NA, idx = [];
  for (let a = 0; a < NA; a++) idx.push(0, 1 + a, 1 + ((a + 1) % NA));
  for (let j = 1; j < NR; j++) for (let a = 0; a < NA; a++) { const i0 = 1 + (j - 1) * NA + a, i1 = 1 + (j - 1) * NA + ((a + 1) % NA), o0 = i0 + NA, o1 = i1 + NA; idx.push(i0, o0, o1, i0, o1, i1); }
  const geo = new T.BufferGeometry(), pa = new T.BufferAttribute(new Float32Array(NV * 3), 3), ca = new T.BufferAttribute(new Float32Array(NV * 4), 4);
  geo.setAttribute("position", pa); geo.setAttribute("aCol", ca); geo.setIndex(idx);
  const mat = new T.ShaderMaterial({ transparent: true, side: T.DoubleSide,
    vertexShader: "attribute vec4 aCol; varying vec4 vC; void main(){ vC = aCol; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec4 vC; void main(){ gl_FragColor = vC;" + SP.GLSL.END + "}" });
  const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 7; S.root.add(mesh);
  const n = new T.Vector3(1, 0, 0), e = new T.Vector3(0, 0, -1), nr = new T.Vector3(0, 1, 0), Y = new T.Vector3(0, 1, 0);
  const center = (lat, lon) => { P3(n, lat, lon); e.crossVectors(Y, n).normalize(); nr.crossVectors(n, e); };                   // e — зүүн, nr — хойд
  const dir = (out, del, ph) => { const sd = Math.sin(del), cd = Math.cos(del), cx = Math.cos(ph) * sd, sx = Math.sin(ph) * sd; return out.set(n.x * cd + e.x * cx + nr.x * sx, n.y * cd + e.y * cx + nr.y * sx, n.z * cd + e.z * cx + nr.z * sx); };
  return { NR, NA, NV, geo, pa, ca, mesh, n, e, nr, center, dir, commit: () => { pa.needsUpdate = ca.needsUpdate = true; geo.computeBoundingSphere(); S.V.wake(); } };
}

/* ======================= m01 — Буд: гадаргын бүтэц ба тогоо (сүүдрийн аргаар гүн хэмжих) =======================
   Тогооны хэлбэрийн хууль — Pike R.J. (1988) «Geomorphology of impact craters on Mercury» (Mercury, Univ. Arizona Press):
   энгийн тогоо d = 0.199·D^0.995, хүрээний өндөр h = 0.052·D^0.930; нийлмэл d = 0.410·D^0.490 (D < 30 км), 0.353·D^0.496 (том), h = 0.150·D^0.487.
   Нэртэй тогоонуудын байрлал [өргөрөг, уртраг (зүүн тийш эерэг)], диаметр — IAU/USGS Gazetteer of Planetary Nomenclature (0.1° хүртэл; Дебюсси 347.5° б.у. = 12.5° з.у.). Радиус 2439.7 км — NASA Mercury Fact Sheet. */
const RMK = 2439.7, RM = RMK / 1e3;
const CRAT = [["Койпер", -11.3, -31.3, 62], ["Нэргүй жижиг тогоо", 12, 20, 3], ["Нэргүй тогоо", -22, 58, 12], ["Дега", 37.1, -127.3, 54], ["Дебюсси", -33.9, 12.5, 81], ["Хокусай", 57.8, 16.9, 114], ["Моцарт", 7.8, 169.4, 241]];
function mercCrater(D) { const sim = D < 4.7, d = sim ? 0.199 * Math.pow(D, 0.995) : D < 30 ? 0.41 * Math.pow(D, 0.49) : 0.353 * Math.pow(D, 0.496), hr = sim ? 0.052 * Math.pow(D, 0.93) : 0.15 * Math.pow(D, 0.487);
  return { D, R: D / 2, d, hr, cx: !sim, pk: !sim && D >= 15 && D < 140 ? 0.22 * d : 0 }; }
function mercZ(c, s) { // s = r / R → анхны тэгш гадаргаас дээших өндөр, км
  const fl = c.hr - c.d; if (s >= 1) return c.hr / (s * s * s); if (!c.cx) return fl + c.d * s * s;
  let z = s <= 0.55 ? fl : fl + c.d * Math.pow((s - 0.55) / 0.45, 1.6); if (c.pk) z += c.pk * Math.exp(-(s * s) / 0.0144); return z; }
MODES.m01 = { title: "Гадаргын бүтэц ба тогоо", scene: { unit: 1e6, sky: { mw: 0.5 }, ambient: 0.012, nearMax: 0.0005, clock: { show: true, rate: 0 } }, make(S, X) {
  const T = S.T, K = tools(S), SMAX = 6, IW = 720, IH = 360, DSUN = 57910;
  const merc = S.planet("mercury", { r: RM, pole: [0, 1, 0] }), sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: [DSUN, 0, 0], temp: 5772 });
  const PT = polarPatch(S, S.lo ? 56 : 84, S.lo ? 96 : 144), nz = S.noise3(4107), rnd = SP.rng(7301), tv = new T.Vector3(), pc = new T.Vector3(), pm = new T.Vector3(), p1 = new T.Vector3(), p2 = new T.Vector3();
  let cr = mercCrater(62), ci = 0, lum = null, meas = null, done = new Set(), alb0 = 0.2;
  const ruler = S.line([[0, 0, 0], [0, 0, 0]], { color: "#ffd166", opacity: 0.95 }); ruler.frustumCulled = false; ruler.renderOrder = 9; ruler.material.depthTest = false; ruler.visible = false;
  const mName = S.mark(() => K.front(pc, merc), "", { color: "#fde68a" }), mL = S.mark(() => (meas && meas.ok ? K.front(pm, merc) : null), "", { color: "#ffd166" });
  CRAT.forEach((c, i) => S.target({ k: "cr" + i, n: c[0] + " (" + c[3] + " км)", pos: P3(new T.Vector3(), c[1] * D2R, c[2] * D2R, RM), r: (c[3] * 1.6) / 1e3 }));
  S.tex("mercury", { onLoad: (tx) => { const d = grab(tx, IW, IH); if (!d) return; lum = new Float32Array(IW * IH); for (let i = 0; i < lum.length; i++) lum[i] = Math.pow(d[i * 4] / 255, 2.2); build(); } });
  const alt = () => clamp(+X.p.alt || 8, 0.5, 60) * D2R;
  const zt = (x, y) => mercZ(cr, Math.hypot(x, y) / cr.R) - (x * x + y * y) / (2 * RMK);            // төв дэх шүргэгч хавтгайгаас дээших өндөр (муруйлттай), км
  const rad = (s) => RM + ((mercZ(cr, s) - (cr.hr - cr.d)) * (1 - sstep(3.4, SMAX, s))) / 1e3 + 2e-4;   // оройн радиус (нэгж = 1000 км)
  // нарны гэрэл: тэнгэрийн хаяаны налуу (нарны азимутын дагуу) ба Нарны өндрийн зөрүүгээр зөөлөн захтай сүүдэр (Нарны өнцгийн радиус ≈ 0.7°)
  function sunlit(x, y, tanA) { const R = cr.R; if (x > R * 1.3 || Math.abs(y) > R * 1.25 || -x - R > (cr.hr + 0.3) / tanA) return 1; const z0 = zt(x, y), dt = R / 24, lim = R * 1.3; let mx = -1e9;
    for (let t = dt * 0.5; x + t < lim; t += dt) { const sl = (zt(x + t, y) - z0) / t; if (sl > mx) mx = sl; } return sstep(-0.03, 0.03, tanA - mx); }
  function sunPlace() { const a = alt(); sun.pos.copy(PT.n).multiplyScalar(Math.sin(a)).addScaledVector(PT.e, Math.cos(a)).multiplyScalar(DSUN); }
  function build() { // тогооны тор + гэрэлтэлт (сүүдэр нь аналитик профайлаар)
    const c = CRAT[ci]; cr = mercCrater(c[3]); PT.center(c[1] * D2R, c[2] * D2R); sunPlace();
    const R = cr.R, a = alt(), tanA = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a), P = PT.pa.array, Q = PT.ca.array, h = R / 50, hyp = !!X.p.hyps;
    if (lum) { const sm = sampler(lum, IW, IH); let s = 0, n = 0; for (let j = 1; j <= 3; j++) for (let k = 0; k < 12; k++) { PT.dir(tv, (j * R) / RMK, (k / 12) * TAU); s += sm(Math.asin(clamp(tv.y, -1, 1)), Math.atan2(-tv.z, tv.x)); n++; } alb0 = clamp(s / n, 0.05, 0.6); }
    let o = 0, q = 0;
    for (let j = 0; j <= PT.NR; j++) { const s = j === 0 ? 0 : SMAX * Math.pow(j / PT.NR, 1.6), na = j === 0 ? 1 : PT.NA;
      for (let k = 0; k < na; k++) { const ph = (k / PT.NA) * TAU, x = s * R * Math.cos(ph), y = s * R * Math.sin(ph), bu = (x / R) * 2.6 + 11, bv = (y / R) * 2.6 + 5, bk = 0.26 / (1 + 0.5 * s);
        PT.dir(tv, (s * R) / RMK, ph).multiplyScalar(rad(s)); P[o++] = tv.x; P[o++] = tv.y; P[o++] = tv.z;
        // жижиг овон товонгийн (реголит, хуучин тогоо) гэрэл сүүдэр: шуугианы градиентыг налуу дээр нэмнэ (зөвхөн гэрэлтүүлэгт)
        const gx = (zt(x + h, y) - zt(x - h, y)) / (2 * h) + (nz(bu + 0.12, bv, 2.2, 2) - nz(bu - 0.12, bv, 2.2, 2)) * bk, gy = (zt(x, y + h) - zt(x, y - h)) / (2 * h) + (nz(bu, bv + 0.12, 2.2, 2) - nz(bu, bv - 0.12, 2.2, 2)) * bk, dif = Math.max(0, (-gx * ca + sa) / Math.sqrt(gx * gx + gy * gy + 1));
        const sh = dif > 0 ? sunlit(x, y, tanA) : 0, f = nz(x / R * 3 + 7, y / R * 3, 1.5, 4), fine = nz(x / R * 6, y / R * 6 + 3, 4.2, 2);
        let al = alb0 * (0.8 + 0.3 * f + 0.14 * fine) * (s > 1 ? 1 + 0.4 * Math.exp(-(s - 1) / 0.55) : 1.12);
        const lit = (2.2 * (0.6 * dif + 0.4 * Math.sqrt(dif)) * sh + 0.012) * 1.5; let r = al * lit, g = al * lit, b = al * lit * 0.97;
        if (hyp) { const u = clamp((mercZ(cr, s) - (cr.hr - cr.d)) / (cr.d + 1e-9), 0, 1.15), k2 = lit * 0.75; r = (0.12 + 0.75 * u) * k2; g = (0.3 + 0.45 * Math.sin(Math.min(u, 1) * PI)) * k2; b = (0.75 - 0.6 * u) * k2; }
        Q[q++] = r; Q[q++] = g; Q[q++] = b; Q[q++] = 1 - sstep(4.0, SMAX, s); } }
    PT.commit(); P3(pc, c[1] * D2R, c[2] * D2R, RM + 0.0006 + (cr.d * 0.2) / 1e3); mName.set(c[0] + " · D = " + c[3] + " км");
  }
  function measure() { // хүрээний оройгоос унах сүүдрийн үзүүрийг нарны азимутын дагуу хайна
    const R = cr.R, a = alt(), tanA = Math.tan(a), zr = zt(R, 0), dt = R / 600; let L = 0, st = "none";
    if (zr - dt * 2 * tanA > zt(R - dt * 2, 0)) { st = "full"; for (let t = dt * 3; t < 2 * R; t += dt) if (zr - t * tanA <= zt(R - t, 0)) { L = t; st = "ok"; break; } }
    if (st !== "ok") { meas = { ok: false, st }; ruler.visible = false; X.note(st === "none" ? "Сүүдэр алга: Нар хэт өндөр байна — α-г багасга." : "Тогоо бүхэлдээ сүүдэрт байна — Нарыг өндөрлүүл (α-г ихэсгэ)."); card(); return; }
    const Lm = L * (1 + (rnd() * 2 - 1) * 0.012), xt = R - Lm, s = Math.abs(xt) / R, dC = (R * R - xt * xt) / (2 * RMK), d = Lm * tanA + dC;
    const where = !cr.cx ? (s < 0.14 ? "floor" : xt > 0 ? "near" : "far") : s <= 0.55 ? (cr.pk && s < 0.26 ? "peak" : "floor") : xt > 0 ? "near" : "far";
    meas = { ok: true, L: Lm, a: a * R2D, d, dC, where, s, xt };
    PT.dir(p1, R / RMK, 0).multiplyScalar(rad(1) + 1e-4); PT.dir(p2, Math.abs(xt) / RMK, xt >= 0 ? 0 : PI).multiplyScalar(rad(s) + 1e-4); pm.copy(p1).add(p2).multiplyScalar(0.5).addScaledVector(PT.n, cr.d * 0.00035);
    const g = ruler.geometry.attributes.position; g.setXYZ(0, p1.x, p1.y, p1.z); g.setXYZ(1, p2.x, p2.y, p2.z); g.needsUpdate = true; ruler.visible = true; mL.set("L = " + fmt.num(Lm, 3) + " км"); card(); X.step(2);
  }
  const WH = { floor: "ёроол дээр", near: "наад хананд", far: "цаад хананд", peak: "төв оргилд" };
  function card() { const c = CRAT[ci];
    let h = "<h5>" + esc(c[0]) + "</h5><table>" + row2("Байрлал", latTxt(c[1]) + ", " + lonTxt(c[2])) + row2("Диаметр D", c[3] + " км") + row2("Төрөл", cr.cx ? "нийлмэл" : "энгийн (аяга)") + row2("Нарны өндөр α", (alt() * R2D).toFixed(1) + "°");
    if (meas && meas.ok) h += row2("Сүүдрийн урт L", fmt.num(meas.L, 3) + " км") + row2("Үзүүр", WH[meas.where]) + row2("Засвар Δ", fmt.num(meas.dC, 2) + " км") + row2("Гүн d", fmt.num(meas.d, 3) + " км") + row2("d / D", (meas.d / c[3]).toFixed(3));
    h += "</table><small>" + (!meas || !meas.ok ? "«Сүүдрийг хэмжих» товчийг дар." : meas.where === "floor" ? "Үзүүр ёроол дээр унасан — бүрэн гүн хэмжигдлээ. Бүртгэж болно." : meas.where === "near" ? "Сүүдэр богино, хананд дуусаж байна: Нарыг намсга (α-г багасга)." : meas.where === "far" ? "Сүүдэр ёроолыг давсан: Нарыг өндөрлүүл." : "Үзүүр төв оргилд тусжээ: α-г бага зэрэг ихэсгэ.") + "</small>";
    S.card(h); }
  function view(sec) { const d = Math.max(cr.D * 3.0, 10) / 1e3; tv.copy(PT.n).multiplyScalar(RM + d * 0.84).addScaledVector(PT.nr, -d * 0.52).addScaledVector(PT.e, d * 0.06); p1.copy(PT.n).multiplyScalar(RM); S.view({ focus: merc, pos: [tv.x, tv.y, tv.z], target: [p1.x, p1.y, p1.z] }, sec); }
  function refs() { const a = [], b = []; for (let i = 0; i <= 14; i++) { const D = Math.pow(10, 0.3 + (0.37 * i) / 14); a.push([+Math.log10(D).toFixed(3), +Math.log10(0.199 * Math.pow(D, 0.995)).toFixed(3)]); } for (let i = 0; i <= 30; i++) { const D = Math.pow(10, 0.67 + (1.83 * i) / 30); b.push([+Math.log10(D).toFixed(3), +Math.log10(mercCrater(D).d).toFixed(3)]); } X.plotSet(1, a); X.plotSet(2, b); }
  S.clock.text = () => CRAT[ci][0] + " · Нарны өндөр α = " + (alt() * R2D).toFixed(1) + "°";
  S.nav.distFmt = () => fmt.dist(Math.max(0, K.cam(tv).length() - RM) * 1e6, 3) + " өндөрт";
  return {
    goal: "Буд гаригийн цохилтын тогоонуудын <b>гүнийг сүүдрийн уртаар</b> хэмжинэ — сансрын аппаратын зургаас гариг судлаачид яг ингэж хэмждэг. Тогоо том болох тусам харьцангуй гүехэн болдгийг (d/D буурдаг) өөрөө нээнэ.",
    kit: ["Буд гаригийн 3D загвар (MESSENGER-ийн зураг)", "Тогооны 3D рельеф (Пайкийн морфометрийн хуулиар)", "Нарны өндрийг өөрчлөх удирдлага", "Сүүдрийн урт хэмжигч шугам"],
    theory: "Нар намхан үед тогооны хүрээ ёроол руу урт сүүдэр тусгана. Сүүдрийн үзүүр хүрээний оройгоос <b>d = L·tan α</b> хэмжээгээр доор оршино (L — сүүдрийн урт, α — Нарны өндөр).<br>Том тогоонд гаригийн муруйлтыг тооцно: d = L·tan α + Δ, Δ = (R² − x²) / (2R<sub>Буд</sub>), R — тогооны радиус, x — үзүүрийн төвөөс алслах зай.<br><b>Энгийн тогоо</b> (Буд дээр D ≲ 5–10 км) аяга хэлбэртэй, d ≈ 0.2·D. <b>Нийлмэл тогоо</b>-ны хана нурж ёроол нь хавтгай болж, төвдөө оргилтой: d ≈ 0.35·D<sup>0.5</sup> — диаметр 4 дахин өсөхөд гүн ердөө 2 дахин өснө.<br>Буд агаар мандалгүй тул сүүдэр тас хар, элэгдэл бараг үгүй — 4 тэрбум жилийн тогоонууд хэвээр хадгалагдсан.",
    safety: "Тогооны хэлбэрийг Пайкийн (1988) дундаж хуулиар загварчилсан — бодит тогоо бүр үүнээс ±20 % орчим зөрнө. Нэргүй хоёр жижиг тогоо жишээ. Нарны өндрийг чөлөөтэй өөрчилж болно (бодит байдалд Будын нэг өдөр 176 хоног үргэлжилнэ).",
    steps: ["Тогоо сонгож, эргэн тойрон нисэж хэлбэрийг нь ажигла (энгийн үү, нийлмэл үү).", "Нарны өндөр α-г өөрчилж сүүдрийн үзүүрийг тогооны ёроол дээр авчир.", "«Сүүдрийг хэмжих» товчоор L-г хэмжиж, d = L·tan α + Δ-г картаас унш.", "Үзүүр ёроол дээр байвал «Бүртгэх» товчоор хүснэгтэд оруул.", "5-аас дээш тогоог хэмжиж lg d – lg D графикийн налуу хаана өөрчлөгдөхийг ол."],
    params: [
      { k: "crater", n: "Тогоо", opts: CRAT.map((c, i) => [i, c[0] + " — " + c[3] + " км"]), v: 0 },
      { k: "alt", n: "Нарны өндөр α", u: "°", min: 1, max: 45, step: 0.5, v: 8 },
      { k: "hyps", n: "Өндрийг өнгөөр ялгах", bool: true, v: false },
    ],
    actions: [{ k: "meas", n: "Сүүдрийг хэмжих", icon: "timer" }, { k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "view", n: "Тогоо руу очих", icon: "eye" }],
    chart: { x: "lg D (D — диаметр, км)", y: "lg d (d — гүн, км)", type: "scatter", series: [{ n: "Хэмжсэн (ёроол)", c: "#e11d48" }, { n: "Энгийн: d ≈ 0.2·D", c: "#94a3b8" }, { n: "Нийлмэл: d ∝ D^0.5", c: "#38bdf8" }, { n: "Үзүүр хананд (дутуу)", c: "#f59e0b" }] },
    cols: ["Тогоо", "D, км", "α, °", "L, км", "Δ, км", "d, км", "d / D", "Үзүүр"],
    reset() { done = new Set(); meas = null; ruler.visible = false; ci = clamp(+X.p.crater | 0, 0, CRAT.length - 1); build(); card(); view(0); refs(); },
    onParam(k) { if (k === "crater") { ci = clamp(+X.p.crater | 0, 0, CRAT.length - 1); meas = null; ruler.visible = false; build(); card(); view(1.2); X.step(0); } else { if (k === "alt") { meas = null; ruler.visible = false; X.step(1); } build(); card(); } },
    onAction(k) {
      if (k === "view") { view(1.2); return; }
      if (k === "meas") { measure(); return; }
      if (!meas || !meas.ok) { measure(); if (!meas || !meas.ok) return; }
      const c = CRAT[ci], id = ci + "/" + meas.a.toFixed(1); if (done.has(id)) { X.note("Энэ хэмжилт бүртгэгдсэн — Нарны өндөр эсвэл тогоог соль."); return; } done.add(id);
      X.row([c[0], c[3], +meas.a.toFixed(1), +meas.L.toFixed(2), +meas.dC.toFixed(2), +meas.d.toFixed(2), +(meas.d / c[3]).toFixed(3), WH[meas.where]]);
      X.plot(meas.where === "floor" ? 0 : 3, +Math.log10(c[3]).toFixed(3), +Math.log10(Math.max(meas.d, 0.01)).toFixed(3)); X.step(3);
      const ok = new Set([...done].map((q) => q.split("/")[0])); if (ok.size >= 5) { X.step(4); X.result("<b>Гүн ба диаметрийн хууль:</b> жижиг (энгийн) тогоонуудын гүн диаметрээсээ шууд хамаарна (d ≈ 0.2·D, графикт налуу ≈ 1). Харин ≈ 5–10 км-ээс том тогоонд налуу ≈ 0.5 болж огцом хугарна: Койпер (62 км) ердөө ≈ 2.7 км гүн — d/D ≈ 0.04. Шалтгаан нь <b>таталцал</b>: том тогооны эгц хана өөрийн жинг даахгүй нурж, ёроол нь дээш өргөгдөн төв оргил үүсгэдэг. Сар дээр энэ шилжилт ≈ 15–20 км-т, таталцал нь 2.3 дахин их Буд дээр арай жижиг диаметрт болдог."); }
    },
    read() { const c = CRAT[ci]; return [["Тогоо", c[0]], ["Диаметр D", c[3], "км"], ["Нарны өндөр α", (alt() * R2D).toFixed(1), "°"], ["Сүүдрийн урт L", meas && meas.ok ? fmt.num(meas.L, 3) : "—", "км"], ["Гүн d", meas && meas.ok ? fmt.num(meas.d, 3) : "—", "км"], ["d / D", meas && meas.ok ? (meas.d / c[3]).toFixed(3) : "—"]]; },
    snap: () => ({ done: [...done] }), load(s) { if (Array.isArray(s.done)) done = new Set(s.done.filter((q) => typeof q === "string").slice(0, 60)); },
  };
} };

/* ======================= m02 — Буд: гадаргын температур (хэт улаан туяаны радиометр) =======================
   Нарны дорх цэг: T_ss = [S(1 − A) / (ε·σ)]^¼, S = 1361 / r² Вт/м²; Бондын альбедо A = 0.068 (NASA Mercury Fact Sheet), ε = 0.95.
   Шөнийн тал ≈ 95–130 K (Mariner 10-ын радиометр: Chase et al. 1976; Vasavada et al. 1999-ийн дулааны загвар) — энд хялбар муруйгаар ойролцоолсон.
   Туйлын мөнхийн сүүдэртэй тогоо ≈ 50–100 K, усны мөс тогтвортой (< 102 K; Paige et al. 2013, MESSENGER). */
const MERC_A = 0.068, MERC_EPS = 0.95;
const mercTss = (rAU) => Math.pow(((1361 / (rAU * rAU)) * (1 - MERC_A)) / (MERC_EPS * SIG), 0.25);
function mercT(latDeg, tl, Tss) { // tl — нарны орон нутгийн цаг (0…24; 12 = үд)
  const la = latDeg * D2R, lon = ((tl - 12) / 24) * TAU, mu = Math.cos(la) * Math.cos(lon), fl = 0.55 + 0.45 * Math.pow(Math.max(Math.cos(la), 0), 0.25);
  if (mu > 0) { const f0 = (tl > 12 ? 130 : 95) * fl, Td = Tss * Math.pow(mu, 0.25); return Math.pow(Td * Td * Td * Td + f0 * f0 * f0 * f0, 0.25); }
  const h = tl >= 18 ? tl - 18 : tl + 6; return (95 + 35 * Math.exp(-h / 4)) * fl; }
const T_RAMP = [[0, 5, 5, 64], [0.12, 26, 64, 230], [0.3, 140, 26, 191], [0.55, 242, 38, 26], [0.8, 255, 153, 13], [1, 255, 247, 178]];
const M2_D = [[0.3075, "Перигелий — 0.3075 а.н."], [0.3871, "Дундаж зай — 0.3871 а.н."], [0.4667, "Афелий — 0.4667 а.н."]];
MODES.m02 = { title: "Гадаргын температур", scene: { unit: 1e6, sky: { mw: 0.5 }, ambient: 0.012, clock: { show: true, rate: 0 } }, make(S, X) {
  const T = S.T, K = tools(S), rnd = SP.rng(5521), pp = new T.Vector3(), pl = new T.Vector3(), tv = new T.Vector3();
  const merc = S.planet("mercury", { r: RM, pole: [0, 1, 0] }), sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: [AUK * 0.3871, 0, 0], temp: 5772 });
  const u = { uTss: { value: 630 }, uOp: { value: 0.84 } };
  const ov = new T.Mesh(new T.SphereGeometry(RM * 1.003, 96, 64), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: SP.GLSL.VIEW_VS,
    fragmentShader: "uniform float uTss; uniform float uOp; varying vec3 vO;\n" +
      "vec3 ramp(float T){ float x = clamp((T - 50.0) / 700.0, 0.0, 1.0); vec3 c = mix(vec3(0.02, 0.02, 0.25), vec3(0.1, 0.25, 0.9), smoothstep(0.0, 0.12, x)); c = mix(c, vec3(0.55, 0.1, 0.75), smoothstep(0.12, 0.3, x)); c = mix(c, vec3(0.95, 0.15, 0.1), smoothstep(0.3, 0.55, x)); c = mix(c, vec3(1.0, 0.6, 0.05), smoothstep(0.55, 0.8, x)); return mix(c, vec3(1.0, 0.97, 0.7), smoothstep(0.8, 1.0, x)); }\n" +
      "void main(){ vec3 n = normalize(vO); float mu = n.x; float cl = sqrt(max(1.0 - n.y * n.y, 0.0)); float fl = 0.55 + 0.45 * pow(cl, 0.25); float tl = 12.0 + atan(-n.z, n.x) * 3.8197186; float T;\n" +
      "  if (mu > 0.0) { float f0 = (tl > 12.0 ? 130.0 : 95.0) * fl; float Td = uTss * pow(mu, 0.25); T = pow(Td * Td * Td * Td + f0 * f0 * f0 * f0, 0.25); } else { float h = tl >= 18.0 ? tl - 18.0 : tl + 6.0; T = (95.0 + 35.0 * exp(-h / 4.0)) * fl; }\n" +
      "  gl_FragColor = vec4(ramp(T) * 0.9, uOp);" + SP.GLSL.END + "}" }));
  ov.renderOrder = 6; S.root.add(ov);
  const dot = new T.Mesh(new T.SphereGeometry(RM * 0.016, 16, 12), new T.MeshBasicMaterial({ color: 0xffffff })); S.root.add(dot);
  const ring = S.circle(RM * 0.05, { color: "#ffffff", opacity: 0.9, n: 48 });
  const mk = S.mark(() => K.front(pl, merc), "", { color: "#ffffff" });
  S.mark(() => K.front(tv.set(RM * 1.02, 0, 0), merc), "Нар зенитэд (үд)", { color: "#ffe08a" });
  // өнгөний шатлал (температурын масштаб) — баруун доод буланд
  const lg = document.createElement("canvas"); lg.width = 190; lg.height = 40; const ls = lg.style; ls.position = "absolute"; ls.right = "10px"; ls.bottom = "10px"; ls.zIndex = "4"; ls.borderRadius = "8px"; ls.pointerEvents = "none"; S.V.dom.append(lg); S.onDispose(() => lg.remove());
  { const cx = lg.getContext("2d"); cx.fillStyle = "rgba(10,18,32,.78)"; cx.fillRect(0, 0, 190, 40); const g = cx.createLinearGradient(10, 0, 180, 0); for (const s of T_RAMP) g.addColorStop(s[0], "rgb(" + s[1] + "," + s[2] + "," + s[3] + ")"); cx.fillStyle = g; cx.fillRect(10, 6, 170, 12);
    cx.fillStyle = "#e8f0f8"; cx.font = "600 11px system-ui,sans-serif"; cx.textAlign = "left"; cx.fillText("50 K", 10, 33); cx.textAlign = "center"; cx.fillText("400 K", 95, 33); cx.textAlign = "right"; cx.fillText("750 K", 180, 33); }
  let scan = null, night = false, Tm = 0, nRow = 0;
  const rAU = () => (M2_D.some((d) => d[0] === +X.p.dist) ? +X.p.dist : 0.3871), di = () => Math.max(0, M2_D.findIndex((d) => d[0] === rAU()));
  const lat = () => clamp(+X.p.lat || 0, 0, 89), tl = () => clamp(+X.p.time, 0, 24);
  const psr = () => !!X.p.psr && lat() >= 80;
  const Tnow = () => (psr() ? 60 : mercT(lat(), tl(), mercTss(rAU())));
  function place() { const r = rAU(); sun.pos.set(AUK * r, 0, 0); u.uTss.value = mercTss(r); ov.visible = !!X.p.map;
    P3(pp, lat() * D2R, ((tl() - 12) / 24) * TAU, RM * 1.006); dot.position.copy(pp); ring.position.copy(pp); ring.quaternion.setFromUnitVectors(tv.set(0, 1, 0), pl.copy(pp).normalize()); pl.copy(pp).multiplyScalar(1.03);
    Tm = Tnow() * (1 + (rnd() * 2 - 1) * 0.008); mk.set("T = " + fmt.num(Tm, 3) + " K (" + fmt.num(Tm - 273.15, 3) + " °C)" + (psr() ? " · тогооны сүүдэрт" : "")); S.V.wake(); }
  function view(sec) { const s = night ? -1 : 1; S.view({ focus: merc, pos: [RM * 2.3 * s, RM * 1.15, RM * 3.1], target: [0, 0, 0] }, sec); }
  const hm = (h) => { const m = Math.round(h * 60); return String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  const rowNow = () => { const r = rAU(), Sx = 1361 / (r * r); X.row([r, lat(), hm(tl()), +(Sx / 1000).toFixed(2), +Tm.toFixed(0), +(Tm - 273.15).toFixed(0)]); nRow++;
    if (nRow >= 6) { X.step(4); X.result("<b>Нарны аймгийн хамгийн их температурын зөрүү:</b> перигелийд нарны дорх цэг ≈ 700 K (430 °C — хар тугалга хайлна), шөнийн тал ≈ 95–130 K (−180…−145 °C). Агаар мандал, далай байхгүй тул дулааныг зөөж, хадгалах зүйл алга. Өдрийн температур T ∝ (cos z)<sup>¼</sup>·r<sup>−½</sup>: афелийд ≈ 570 K болтлоо буурна. Туйлын тогоонуудын мөнхийн сүүдэрт ≈ 60 K — Наранд хамгийн ойр гариг дээр <b>усны мөс</b> хадгалагдаж байгааг MESSENGER баталсан."); } };
  S.clock.text = () => "Нарны орон нутгийн цаг " + hm(tl()) + " · r = " + rAU().toFixed(4) + " а.н.";
  return {
    goal: "Буд гаригийн гадаргын температурыг <b>хэт улаан туяаны радиометрээр</b> хэмжинэ: өргөрөг, өдрийн цаг, Нарнаас алслах зай температурт хэрхэн нөлөөлөхийг судалж, өдөр шөнийн 600 градусын зөрүүний учрыг тайлбарлана.",
    kit: ["Буд гаригийн 3D загвар (MESSENGER-ийн зураг)", "Хэт улаан туяаны радиометр (хэмжих цэгийг заана)", "Температурын өнгөт зураглал", "Тойрог замын байрлал сонгогч (перигелий … афелий)"],
    theory: "Агааргүй гадарга шингээсэн нарны энергиэ шууд цацруулна: <b>ε·σ·T⁴ = S·(1 − A)·cos z</b>, S = 1361 / r² Вт/м² (r — а.н.), A = 0.068, z — Нарны зенитийн зай.<br>Нарны дорх цэгт T<sub>ss</sub> = [S(1 − A) / (ε·σ)]<sup>¼</sup>: перигелийд ≈ 706 K, афелийд ≈ 573 K.<br>Шөнө гадарга өдрийн хуримтлуулсан багахан дулаанаа алдаж ≈ 130 K-ээс 95 K хүртэл хөрнө (чулуулгийн тоос дулаан муу дамжуулдаг).<br>Будын тэнхлэг бараг хазайлтгүй (0.03°) тул туйлын тогоонуудын ёроолд нарны гэрэл хэзээ ч тусдаггүй — тэнд ≈ 50–100 K.",
    safety: "Шөнийн хөрөлтийг хялбар экспоненциал муруйгаар, өдрийн талыг агшин зуурын тэнцвэрээр загварчилсан (бодит хэмжилтээс ±20 K зөрж болно). Нарны цаг: Будын нэг нарны хоног = Дэлхийн 176 хоног, энд 24 «цаг» болгон хуваав.",
    steps: ["Өнгөт зураглалаас хамгийн халуун ба хүйтэн бүсийг ол; шөнийн тал руу эргэж хар.", "Өргөрөг, нарны цагийг өөрчилж радиометрийн заалтыг унш, «Бүртгэх» дар.", "«Өдрийн турш сканнердах» товчоор 24 цагийн температурын муруйг зур.", "Зайг перигелий ба афелий болгож муруйг давт — үдийн температур хэрхэн өөрчлөгдөв?", "88°-ын өргөрөгт «Тогооны сүүдэрт хэмжих»-ийг асааж мөсний нөхцөлийг шалга."],
    params: [
      { k: "dist", n: "Нарнаас алслах зай", opts: [M2_D[1], M2_D[0], M2_D[2]], v: 0.3871 },
      { k: "lat", n: "Өргөрөг φ", u: "°", min: 0, max: 88, step: 1, v: 20 },
      { k: "time", n: "Нарны орон нутгийн цаг", u: "ц", min: 0, max: 24, step: 0.5, v: 9.5 },
      { k: "map", n: "Температурын өнгөт зураглал", bool: true, v: true },
      { k: "psr", n: "Тогооны сүүдэрт хэмжих (φ ≥ 80°)", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Температурыг бүртгэх", pri: true, icon: "plus" }, { k: "scan", n: "Өдрийн турш сканнердах", icon: "timer" }, { k: "night", n: "Шөнийн / өдрийн тал", icon: "eye" }],
    chart: { x: "Нарны орон нутгийн цаг, ц", y: "Температур, K", type: "line", xr: [0, 24], series: [{ n: "Перигелий", c: "#e11d48" }, { n: "Дундаж зай", c: "#f59e0b" }, { n: "Афелий", c: "#38bdf8" }] },
    cols: ["r, а.н.", "φ, °", "Нарны цаг", "S, кВт/м²", "T, K", "T, °C"],
    reset() { scan = null; night = false; nRow = 0; place(); view(0); },
    onParam(k) { place(); if (k === "lat" || k === "time") X.step(1); if (k === "dist") X.step(3); if (k === "psr" && X.p.psr) { if (lat() < 80) X.note("Мөнхийн сүүдэртэй тогоо зөвхөн туйлын ойролцоо (φ ≥ 80°) байдаг."); else X.step(4); } },
    onAction(k) {
      if (k === "night") { night = !night; view(1.4); X.step(0); return; }
      if (k === "scan") { if (!scan) { scan = { t: 0, pts: [], next: 0, s: di(), Tss: mercTss(rAU()) }; } return; }
      rowNow(); X.step(1);
    },
    tick(dt) {
      if (!scan) return; let rem = Math.min(dt, 0.5) * 4;
      while (rem > 0 && scan) { const st = Math.min(rem, 0.5 - (scan.t % 0.5) + 1e-9); scan.t += st; rem -= st;
        while (scan && scan.next <= scan.t + 1e-6) { const h = scan.next, Tv = psr() ? 60 : mercT(lat(), h, scan.Tss); scan.pts.push([h, +Tv.toFixed(1)]); X.setParam("time", Math.min(h, 24)); place(); X.plotSet(scan.s, scan.pts);
          if (h === 0 || h === 6 || h === 12 || h === 18) rowNow(); scan.next += 0.5; if (h >= 24) { scan = null; X.step(2); } } }
    },
    read() { const r = rAU(), Sx = 1361 / (r * r), la = lat() * D2R, mu = Math.cos(la) * Math.cos(((tl() - 12) / 24) * TAU);
      return [["Нарны эрчим S", fmt.num(Sx / 1000, 3), "кВт/м²"], ["Дэлхийнхээс", fmt.num(Sx / 1361, 3), "дахин"], ["Нарны өндөр", (Math.asin(clamp(mu, -1, 1)) * R2D).toFixed(1), "°"], ["Радиометр T", fmt.num(Tm, 3), "K"], ["", fmt.num(Tm - 273.15, 3), "°C"], ["Нарны дорх T", fmt.num(mercTss(r), 3), "K"]]; },
    busy: () => !!scan,
    snap: () => ({ night }), load(s) { if (typeof s.night === "boolean" && s.night !== night) { night = s.night; } },
  };
} };

/* ======================= m03 — Буд: тойрог зам ба эргэлт (3:2 резонанс, нарны хоног) =======================
   a = 57.909 сая км, e = 0.2056, тойрох үе 87.969 хоног, эргэх үе 58.646 хоног (NASA Mercury Fact Sheet). 3:2 резонанс — Pettengill & Dyce (1965), радарын хэмжилт. */
const M3_A = 57.909, M3_P = 87.969, M3_MAG = 2400, M3_SUNX = 11;
const M3_ROT = [[58.646, "Бодит: 58.646 хоног (3:2)"], [87.969, "Түгжигдсэн: 87.969 хоног (1:1)"], [43.985, "43.985 хоног (2:1)"], [175.94, "175.94 хоног (1:2)"]];
MODES.m03 = { title: "Тойрог зам ба эргэлт", scene: { unit: 1e9, sky: { mw: 0.5 }, ambient: 0.035, clock: { show: true, rate: 0 } }, make(S, X) {
  const T = S.T, tv = new T.Vector3(), pPer = new T.Vector3(), pAph = new T.Vector3(), a1 = [0, 0, 0], a2 = [0, 0, 0];
  const sun = S.star({ k: "sun", n: "Нар", r: 0.6957 * M3_SUNX, temp: 5772 });
  const merc = S.planet("mercury", { r: 2.4397e-3 * M3_MAG, pole: [0, 1, 0], pos: [M3_A * 0.8, 0, 0] });
  const mm = new T.MeshBasicMaterial({ color: 0xff3b5c }), stick = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.7, 10), mm), tip = new T.Mesh(new T.SphereGeometry(0.11, 14, 10), mm);
  stick.rotation.z = -PI / 2; stick.position.x = 1.35; tip.position.x = 1.75; merc.mesh.add(stick, tip);
  const mMark = S.mark(() => tv.set(Math.cos(st.th), 0, -Math.sin(st.th)).multiplyScalar(merc.r * 2.1).add(merc.pos), "Тэмдэгт цэг", { color: "#ff8fa3" });
  S.mark(() => pPer, "Перигелий", { color: "#fde68a" }); S.mark(() => pAph, "Афелий", { color: "#93c5fd" });
  const st = { t: 0, th: PI, M: 0, E: 0, nu: 0, r: M3_A, H: 0, dH: 0, dNu: 0 }; let e = 0.2056, Prot = 58.646, ev = { rot: 0, per: 0, day: 0 }, lastPlot = -1, lastStamp = -1, follow = false, nEv = 0;
  const posE = (E, out) => { out[0] = M3_A * (Math.cos(E) - e); out[1] = 0; out[2] = -M3_A * Math.sqrt(1 - e * e) * Math.sin(E); return out; };
  function stateAt(t, o) { o.t = t; o.M = (TAU * t) / M3_P; o.E = SP.keplerE(((o.M % TAU) + TAU) % TAU, e) + TAU * Math.floor(o.M / TAU); const q = Math.sqrt(1 - e * e);
    const nu0 = Math.atan2(q * Math.sin(o.E), Math.cos(o.E) - e); o.nu = nu0 + TAU * Math.round((o.M - nu0) / TAU); o.r = M3_A * (1 - e * Math.cos(o.E)); o.th = PI + (TAU * t) / Prot; o.H = o.th - PI - o.nu;
    o.dNu = ((TAU / M3_P) * q) / Math.pow(1 - e * Math.cos(o.E), 2); o.dH = TAU / Prot - o.dNu; return o; }
  const ao = [0, 0, 0], orb = S.orbit({ at: (u) => posE(u * TAU, ao), anchor: () => st.E / TAU, color: "#c9b38a", opacity: 0.7 });
  const arrows = Array.from({ length: 16 }, (_, i) => { const a = S.arrow([0, 0, 0], [1, 0, 0], { color: i < 8 ? "#ffd166" : "#5eead4", width: 0.3, head: 4 }); a.obj.visible = false; return a; }), sq = { t: 0 };
  function stamps() { const k = Math.floor(st.M / (PI / 4) + 1e-9); if (k === lastStamp) return; lastStamp = k;
    for (let j = 0; j < 16; j++) { const kk = k - j, a = arrows[((kk % 16) + 16) % 16]; if (kk < 0 || !X.p.trail) { a.obj.visible = false; continue; }
      stateAt((kk * (PI / 4) * M3_P) / TAU, sq); posE(sq.E, a1); const d = merc.r * 1.1, l = 8.5; a2[0] = a1[0] + Math.cos(sq.th) * (d + l); a2[2] = a1[2] - Math.sin(sq.th) * (d + l); a1[0] += Math.cos(sq.th) * d; a1[2] -= Math.sin(sq.th) * d; a.set(a1, a2); a.obj.visible = true; } }
  function apply() { stateAt(st.t, st); posE(st.E, a1); merc.pos.set(a1[0], 0, a1[2]); merc.spin(st.th); stamps(); }
  function geom() { pPer.set(M3_A * (1 - e) + 12, 0, 0); pAph.set(-M3_A * (1 + e) - 12, 0, 0); orb.update(true); }
  const cnt = () => [(st.th - PI) / TAU, st.M / TAU, st.H / TAU];
  function logEv(name) { const c = cnt(); X.row([name, +st.t.toFixed(1), +c[0].toFixed(2), +c[1].toFixed(2), +c[2].toFixed(2)]); nEv++; X.step(2);
    if (Prot === 58.646 && ev.day >= 1 && ev.per >= 2) { X.step(4); X.result("<b>3:2 резонанс:</b> Буд Нарыг <b>2</b> удаа тойрох хугацаанд (175.94 хоног) тэнхлэгээ яг <b>3</b> удаа эргэж, тэмдэгт цэг дээр ердөө <b>1</b> нарны хоног өнгөрнө: 1/T<sub>нар</sub> = 1/58.646 − 1/87.969 → T<sub>нар</sub> = 175.94 хоног. Өөрөөр хэлбэл Будын нэг «өдөр» хоёр «жил» үргэлжилнэ. Перигелийн орчимд тойрог замын өнцгийн хурд (6.35°/хоног) эргэлтийн хурдаас (6.14°/хоног) давж, Нар тэнгэрт түр <b>ухарч</b> хөдөлдөг. Тойрог зам сунасан (e = 0.21) тул Нарны түрлэгийн хүч Будыг 1:1 биш, яг энэ 3:2 харьцаанд түгжжээ."); } }
  function view(sec) { if (follow) { const l = merc.pos.length() || 1; S.goto(merc, { dist: 6, sec: sec || 1.2, dir: [-merc.pos.x / l * 0.75 + merc.pos.z / l * 0.45, 0.45, -merc.pos.z / l * 0.75 - merc.pos.x / l * 0.45] }); } else S.frame({ center: [-M3_A * e, 0, 0], w: M3_A * 2.5, h: M3_A * 2.3, dir: [0, 1, 0.42] }, sec); }
  const f2 = (v) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);
  S.clock.text = () => "t = " + st.t.toFixed(1) + " хоног · эргэлт " + f2(cnt()[0]) + " · тойролт " + f2(cnt()[1]) + " · нарны хоног " + f2(cnt()[2]);
  return {
    goal: "Буд гариг Нарыг <b>2 удаа тойрохдоо тэнхлэгээ 3 удаа эргэдэг</b> (3:2 резонанс) болохыг тэмдэгт цэгийн чиглэлийг дагаж өөрөө тогтооно. Будын нэг нарны хоног яагаад 176 хоног үргэлжилдэг, перигелийд Нар яагаад тэнгэрт ухардгийг хэмжинэ.",
    kit: ["Будын тойрог зам (a = 57.9 сая км, e = 0.2056) — Кеплерийн тэгшитгэлээр", "Гадаргын тэмдэгт цэг (улаан шон)", "Чиглэлийн ул мөр (⅛ тойрог тутам сум)", "Үзэгдэл бүртгэгч: перигелий, эргэлт, үд"],
    theory: "Одтой харьцуулсан эргэх үе P<sub>э</sub> = 58.646 хоног, тойрох үе P<sub>т</sub> = 87.969 хоног: P<sub>э</sub> / P<sub>т</sub> = 2/3.<br><b>Нарны хоног</b> (үдээс үд): 1/T<sub>нар</sub> = 1/P<sub>э</sub> − 1/P<sub>т</sub> → 175.94 хоног.<br>Кеплерийн 2-р хууль: өнцгийн хурд ν̇ = (2π/P<sub>т</sub>)·√(1 − e²) / (1 − e·cos E)². Перигелийд ν̇ = 6.35°/хоног &gt; эргэлтийн 6.14°/хоног → Нар тэнгэрт буцаж хөдөлнө.<br>Түгжигдсэн (1:1) эргэлтэд гариг Нар руу үргэлж нэг талаараа харна — 1965 он хүртэл Будыг тийм гэж боддог байв.",
    safety: "Харагдах байдлын тулд Будыг " + M3_MAG + " дахин, Нарыг " + M3_SUNX + " дахин томруулсан; тойрог замын хэмжээ, хэлбэр бодит. Тойрог замын хазайлт (7°), перигелийн шилжилтийг тооцоогүй.",
    steps: ["Улаан шон (тэмдэгт цэг) перигелийд Нар руу харж эхэлнэ. Нэг тойролтын дараа хаашаа харж байгааг ажигла.", "Сумнуудыг харьцуул: 1-р тойролт (шар), 2-р тойролт (ногоон цэнхэр) — перигелийд эсрэг зүг рүү харна.", "Үзэгдлийн хүснэгтээс 1 эргэлт, 1 тойролт, 1 нарны хоногийн үргэлжлэх хугацааг ол.", "Эргэх үеийг «Түгжигдсэн (1:1)» болгож нарны хоног хэрхэн өөрчлөгдөхийг шалга.", "Бодит утгаар 176 хоног ажиллуулж 3 эргэлт = 2 тойролт = 1 нарны хоног болохыг батал."],
    params: [
      { k: "rot", n: "Тэнхлэгээ эргэх үе", opts: M3_ROT, v: 58.646 },
      { k: "ecc", n: "Хазгай төв e", min: 0, max: 0.4, step: 0.005, v: 0.2056 },
      { k: "speed", n: "Цагийн хурд", opts: [[8, "8 хоног/с"], [2, "2 хоног/с"], [25, "25 хоног/с"], [0.5, "12 цаг/с"], [0, "Зогсоох"]], v: 8 },
      { k: "trail", n: "Чиглэлийн сумнууд", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Одоогийн байдлыг бүртгэх", pri: true, icon: "plus" }, { k: "restart", n: "Перигелиэс дахин эхлэх", icon: "reset" }, { k: "view", n: "Буд руу ойртох / бүтэн зам", icon: "eye" }],
    chart: { x: "Хугацаа, хоног", y: "Тоо", type: "line", series: [{ n: "Тэнхлэгээ эргэсэн", c: "#e11d48" }, { n: "Нарыг тойрсон", c: "#f59e0b" }, { n: "Нарны хоног", c: "#38bdf8" }] },
    cols: ["Үзэгдэл", "t, хоног", "Эргэлт", "Тойролт", "Нарны хоног"],
    reset() { e = clamp(+X.p.ecc || 0, 0, 0.4); Prot = M3_ROT.some((r) => r[0] === +X.p.rot) ? +X.p.rot : 58.646; st.t = 0; ev = { rot: 0, per: 0, day: 0 }; lastPlot = lastStamp = -1; nEv = 0; follow = false; geom(); apply(); view(0); },
    onParam(k) { if (k === "rot" || k === "ecc") { e = clamp(+X.p.ecc || 0, 0, 0.4); Prot = M3_ROT.some((r) => r[0] === +X.p.rot) ? +X.p.rot : 58.646; st.t = 0; ev = { rot: 0, per: 0, day: 0 }; lastPlot = lastStamp = -1; X.plotClear(); geom(); apply(); X.step(3); } else if (k === "trail") { lastStamp = -1; stamps(); } },
    onAction(k) {
      if (k === "view") { follow = !follow; view(1.4); return; }
      if (k === "restart") { st.t = 0; ev = { rot: 0, per: 0, day: 0 }; lastPlot = lastStamp = -1; X.plotClear(); apply(); return; }
      logEv("Гараар бүртгэсэн");
    },
    tick(dt) {
      const rate = +X.p.speed || 0; if (!rate) return; let rem = Math.min(dt, 0.5) * rate;
      while (rem > 0) { const h = Math.min(rem, 0.5); rem -= h; st.t += h; stateAt(st.t, st); const c = cnt();
        if (Math.floor(c[0] + 1e-9) > ev.rot) { ev.rot = Math.floor(c[0] + 1e-9); logEv("Тэнхлэгээ " + ev.rot + " бүтэн эргэв"); X.step(0); }
        if (Math.floor(c[1] + 1e-9) > ev.per) { ev.per = Math.floor(c[1] + 1e-9); logEv("Перигелийг " + ev.per + " дэх удаа дайрав"); X.step(1); }
        if (Math.floor(c[2] + 1e-9) > ev.day) { ev.day = Math.floor(c[2] + 1e-9); logEv("Тэмдэгт цэгт " + ev.day + " дэх үд болов"); }
        const pk = Math.floor(st.t / 2); if (pk !== lastPlot && st.t <= 1100) { lastPlot = pk; X.plot(0, +st.t.toFixed(1), +c[0].toFixed(3)); X.plot(1, +st.t.toFixed(1), +c[1].toFixed(3)); X.plot(2, +st.t.toFixed(1), +c[2].toFixed(3)); } }
      apply();
    },
    read() { const v = Math.sqrt(1.32712e11 * (2 / (st.r * 1e6) - 1 / (M3_A * 1e6))); return [["Нар хүртэл", fmt.num(st.r, 4), "сая км"], ["Тойрог замын хурд", fmt.num(v, 3), "км/с"], ["Эргэлтийн хурд", ((TAU / Prot) * R2D).toFixed(2), "°/хоног"], ["Тойролтын өнцгийн хурд", (st.dNu * R2D).toFixed(2), "°/хоног"], ["Нар тэнгэрт", (st.dH * R2D).toFixed(2) + (st.dH < 0 ? " (ухарч байна)" : ""), "°/хоног"]]; },
    snap: () => ({ t: st.t, ev, follow }), load(s) { if (Number.isFinite(s.t) && s.t >= 0) { st.t = s.t; if (s.ev && Number.isFinite(s.ev.rot) && Number.isFinite(s.ev.per) && Number.isFinite(s.ev.day)) ev = { rot: s.ev.rot, per: s.ev.per, day: s.ev.day }; lastStamp = -1; apply(); } },
  };
} };

/* ---- газрын гадарга, тэнгэрийн бөмбөгөр, техникийн загварын нийтлэг хэрэгсэл ---- */
const flag = (m) => { m.userData.noBounds = m.userData.noPick = m.userData.noShadow = true; return m; };
function hwLight(S) { let dl = null; S.V.scene.traverse((o) => { if (o.isDirectionalLight && !dl) dl = o; }); return dl; }
// техникийн үзэгдлийн сүүдэртэй гэрлийн чиглэлийг өөрчлөгч (kit-д тохиргоо байхгүй — NOTES.md): → {dl, set(x, y, z)}
function hwSunDir(S) { const T = S.T, d = new T.Vector3(0.42, 0.82, 0.38).normalize(), dl = hwLight(S);
  const fix = () => { if (!dl) return; const len = Math.max(10, dl.position.distanceTo(dl.target.position)); dl.position.copy(dl.target.position).addScaledVector(d, len); };
  S.onRender(fix); S.anim(fix); return { dl, set: (x, y, z) => { d.set(x, y, z).normalize(); if (S.sun.fixed) S.sun.fixed.copy(d); fix(); S.V.wake(); } }; }
// шуугиант өнгөтэй газрын диск (манантай): o = {parent, R, c1, c2, fog, fogD, y, k, light}
function hwGround(S, o = {}) {
  const T = S.T, RR = o.R || 4000, u = { uC1: { value: new T.Color(o.c1 || "#6b5a48") }, uC2: { value: new T.Color(o.c2 || "#8a7558") }, uFog: { value: new T.Color(o.fog || "#000000") }, uL: { value: o.light ?? 1 }, uR: { value: RR }, uK: { value: o.k || 1 }, uF: { value: o.fogD ?? RR * 0.8 }, uFrost: { value: 0 } };
  const m = new T.ShaderMaterial({ uniforms: u, defines: { OCT: S.lo ? 3 : 5 },
    vertexShader: "varying vec3 vW; varying vec3 vP; void main(){ vW = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uFog; uniform float uL; uniform float uR; uniform float uK; uniform float uF; uniform float uFrost; varying vec3 vW; varying vec3 vP;\n" + SP.GLSL.NOISE +
      "void main(){ vec2 p = vW.xy * uK; float d = length(vP); float n = fbm(vec3(p * 0.013, 1.0)); float n2 = fbm(vec3(p * 0.21, 5.0)); float n3 = vnoise(vec3(p * 2.3, 9.0));\n" +
      "  vec3 c = mix(uC1, uC2, smoothstep(0.3, 0.7, n)) * (0.7 + 0.6 * n2) * (0.86 + 0.28 * n3 * (1.0 - smoothstep(4.0, 60.0, d))); c = mix(c, vec3(0.82, 0.85, 0.9), uFrost * smoothstep(0.3, 0.62, n2 + 0.25 * n3)); c *= uL;\n" +
      "  float fog = max(smoothstep(uF * 0.03, uF, d), smoothstep(0.5, 0.98, length(vW.xy) / uR)); gl_FragColor = vec4(mix(c, uFog, fog), 1.0);" + SP.GLSL.END + "}" });
  const gd = flag(new T.Mesh(new T.CircleGeometry(RR, 96), m)); gd.rotation.x = -PI / 2; gd.position.y = o.y ?? -0.02; (o.parent || S.V.root).add(gd); return { mesh: gd, u };
}
// тэнгэрийн бөмбөгөр: хаяа → оройн өнгөний шилжилт; material.color-оор гэрэлтэлтийг, opacity-оор тунгалгийг өөрчилнө
function hwDome(S, o = {}) {
  const T = S.T, RR = o.R || 4100, sg = new T.SphereGeometry(RR, 32, 20), p = sg.attributes.position, cs = [], c1 = new T.Color(o.hor || "#b4cdea"), c2 = new T.Color(o.top || "#2c68b8"), c = new T.Color();
  for (let i = 0; i < p.count; i++) { const yy = clamp(p.getY(i) / RR, -0.15, 1); c.copy(c1).lerp(c2, Math.pow(Math.max(0, yy), 0.55)); cs.push(c.r, c.g, c.b); }
  sg.setAttribute("color", new T.Float32BufferAttribute(cs, 3));
  const dome = flag(new T.Mesh(sg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, transparent: true, depthWrite: false, opacity: o.opacity ?? 1 }))); dome.renderOrder = -500; (o.parent || S.V.root).add(dome); return dome;
}
const stdMat = (S) => (hex, rough = 0.6, metal = 0.1) => new S.T.MeshStandardMaterial({ color: new S.T.Color(hex), roughness: rough, metalness: metal });
// «Венера-13» маягийн буух аппарат (метрээр; суурь y = 0): даралтат бөмбөрцөг их бие, буух цагираг, тоормосны диск, мушгиа антенн, камер, өрөм, шүхэр
function buildVenera(S) {
  const T = S.T, mk = stdMat(S), g = new T.Group(), ti = mk("#cfc9bd", 0.55, 0.12), dark = mk("#3a3d44", 0.7, 0.1), wh = mk("#e9e6df", 0.6, 0.05), or = mk("#d9622b", 0.7, 0.05), gold = mk("#c9963a", 0.4, 0.4);
  const add = (m, x, y, z, rx = 0, ry = 0, rz = 0, to = g) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); to.add(m); return m; };
  const cyl = (r, h, m, r2) => new T.Mesh(new T.CylinderGeometry(r2 ?? r, r, h, 28), m), box = (w, h, d, m) => new T.Mesh(new T.BoxGeometry(w, h, d), m);
  add(new T.Mesh(new T.TorusGeometry(0.95, 0.09, 12, 40), ti), 0, 0.1, 0, PI / 2);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; add(cyl(0.035, 0.75, ti), Math.cos(a) * 0.72, 0.45, Math.sin(a) * 0.72, -Math.sin(a) * 0.55, 0, Math.cos(a) * 0.55); }
  add(new T.Mesh(new T.SphereGeometry(0.55, 32, 22), ti), 0, 0.95, 0); add(cyl(0.565, 0.1, dark), 0, 0.95, 0);
  add(cyl(1.05, 0.05, wh), 0, 1.55, 0); add(new T.Mesh(new T.TorusGeometry(1.05, 0.04, 8, 40), ti), 0, 1.55, 0, PI / 2);
  add(cyl(0.3, 0.75, wh), 0, 1.95, 0); for (let i = 0; i < 4; i++) add(new T.Mesh(new T.TorusGeometry(0.31, 0.018, 6, 28), gold), 0, 1.68 + i * 0.18, 0, PI / 2);
  add(cyl(0.12, 0.08, dark), 0, 2.36, 0);
  for (const s of [-1, 1]) { add(cyl(0.09, 0.26, dark), s * 0.5, 1.2, 0.3, 0, 0, PI / 2); add(cyl(0.07, 0.02, mk("#6fa8dc", 0.2, 0.3)), s * 0.64, 1.2, 0.3, 0, 0, PI / 2); }
  add(box(0.34, 0.2, 0.26, or), 0.55, 0.42, -0.55); add(cyl(0.03, 0.5, ti), 0.75, 0.25, -0.7, 0, 0, 0.5);
  add(box(0.05, 0.05, 1.1, ti), -0.6, 0.3, 0.95, 0.25); add(box(0.12, 0.03, 0.12, dark), -0.6, 0.05, 1.45);
  add(box(0.5, 0.02, 0.12, wh), 0, 0.22, 1.0); for (let i = 0; i < 4; i++) add(box(0.1, 0.025, 0.1, mk(["#c0392b", "#2e7d32", "#1e5fa8", "#888888"][i], 0.8, 0)), -0.18 + i * 0.12, 0.235, 1.0);
  const ch = new T.Group(), can = new T.Mesh(new T.SphereGeometry(2.6, 28, 12, 0, TAU, 0, PI / 2), new T.MeshStandardMaterial({ color: new T.Color("#e8742c"), roughness: 0.8, metalness: 0, side: T.DoubleSide })); can.position.y = 6.2; can.scale.y = 0.7; ch.add(can);
  const up = new T.Vector3(0, 1, 0), top = new T.Vector3(), bot = new T.Vector3(), dd = new T.Vector3();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; top.set(Math.cos(a) * 2.6, 6.2, Math.sin(a) * 2.6); bot.set(Math.cos(a) * 0.3, 2.4, Math.sin(a) * 0.3); dd.copy(top).sub(bot); const ln = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, dd.length(), 5), wh); ln.position.copy(top).add(bot).multiplyScalar(0.5); ln.quaternion.setFromUnitVectors(up, dd.normalize()); ch.add(ln); }
  g.add(ch); g.traverse((o) => { if (o.isMesh) o.userData.noPick = true; });
  return { g, chute: ch };
}

/* ======================= m04 — Сугар: агаар мандлын бүтэц (буух аппаратаар зондлох) =======================
   Температур, даралт — Venus International Reference Atmosphere (VIRA; Seiff et al. 1985, Adv. Space Res. 5(11)): 0 км — 462 °C, 92.1 бар; 50 км — 75 °C, 1.07 бар.
   Үүлний давхарга 47.5–70 км (H₂SO₄-ийн дусал) — Pioneer Venus (Knollenberg & Hunten 1980). Салхи — Венера/Pioneer Venus-ийн допплерын хэмжилт (үүлний оройд ≈ 100 м/с, гадаргад ≈ 0.5–1 м/с), ойролцоо муруй.
   Буултын загвар: m = 750 кг, шүхэртэй C_d·A ≈ 28 м², шүхэргүй (тоормосны диск) ≈ 3.8 м² — «Венера-13»-ынхтай ойролцоо (газардах хурд ≈ 7.5 м/с). */
const VIRA = [[0, 462, 92.1], [5, 424, 66.65], [10, 385, 47.39], [15, 348, 33.04], [20, 306, 22.52], [25, 264, 14.93], [30, 222, 9.851], [35, 180, 5.917], [40, 143, 3.501], [45, 110, 1.979], [50, 75, 1.066], [55, 27, 0.5314], [60, -10, 0.2357], [65, -30, 0.09765], [70, -43, 0.0369], [80, -76, 0.00476], [90, -104, 0.0003736], [100, -112, 0.0000266]];
function venusAtm(h, o = {}) { // → T (°C), p (бар), rho (кг/м³), u (бүсийн салхи, м/с)
  let i = 1; while (i < VIRA.length - 1 && h > VIRA[i][0]) i++; const a = VIRA[i - 1], b = VIRA[i], f = (h - a[0]) / (b[0] - a[0]);
  o.T = a[1] + (b[1] - a[1]) * f; o.p = Math.exp(Math.log(a[2]) + (Math.log(b[2]) - Math.log(a[2])) * f); o.rho = (o.p * 1e5 * 0.04345) / (8.314 * (o.T + 273.15));
  o.u = h <= 65 ? 0.5 + 99.5 * Math.pow(Math.max(h, 0) / 65, 1.7) : h <= 70 ? 100 : 100 * Math.exp(-(h - 70) / 14); return o; }
const V_LAYER = (h) => (h > 90 ? ["Термосфер / мезосфер", "Маш сийрэг, хүйтэн (−110 °C орчим) хий."] : h > 70 ? ["Дээд манан (70–90 км)", "Хүхрийн хүчлийн маш жижиг дусал; хүчтэй салхи."] : h > 56.5 ? ["Дээд үүл (57–70 км)", "H₂SO₄-ийн дусал. Даралт, температур Дэлхийн гадаргынхтай ойролцоо бүс (≈ 53–55 км)."] : h > 50.5 ? ["Дунд үүл (50–57 км)", "Өтгөн үүл; салхи ≈ 60–80 м/с."] : h > 47.5 ? ["Доод үүл (47.5–50 км)", "Хамгийн өтгөн давхарга; доор нь дусал ууршина."] : h > 31 ? ["Доод манан (31–47 км)", "Нимгэн манан; хүчил задарч ууршсан бүс."] : ["Доод тропосфер (0–31 км)", "Тунгалаг боловч өтгөн, улбар шар гэгээтэй халуун CO₂."]);
MODES.m04 = { title: "Агаар мандлын бүтэц", scene: { unit: 1e3, sky: { mw: 0.4 }, sun: { pos: [4e7, 9e7, 5e7], r: 7e5 }, ambient: 0.3, nearMax: 0.05, extent: 1600, fly: { base: 30, max: 80 }, clock: { show: true, rate: 0 } }, make(S, X) {
  const T = S.T, K = tools(S), SC = 1.2, RC = 70, tv = new T.Vector3(), cc = new T.Color(), A = {}, rnd = SP.rng(9917);
  const gnd = hwGround(S, { parent: S.root, R: 560, c1: "#3b2414", c2: "#7a4a22", fog: "#8a4a14", fogD: 1100, y: 0 });
  const dome = flag(new T.Mesh(new T.SphereGeometry(780, 32, 20), new T.MeshBasicMaterial({ color: 0x8a4a14, side: T.BackSide, transparent: true, depthWrite: false, opacity: 0 }))); dome.renderOrder = -500; S.root.add(dome);
  const NP = S.lo ? 520 : 1300, LAY = [[57, 70, 0.4, [0.8, 0.74, 0.52], 0.7, 4.6], [50.5, 56.5, 0.22, [0.74, 0.62, 0.36], 0.75, 4.2], [47.5, 50.5, 0.16, [0.62, 0.47, 0.24], 0.8, 3.6], [70, 88, 0.11, [0.75, 0.72, 0.6], 0.13, 11], [31, 47, 0.11, [0.6, 0.4, 0.2], 0.11, 11]];
  S.puffs({ n: NP, dark: true, fade: [0.15, 0.9], seed: 4401, at: (i, r) => { const f = i / NP; let li = 0, acc = 0; for (; li < LAY.length - 1; li++) { acc += LAY[li][2]; if (f < acc) break; } const q = LAY[li], rr = RC * Math.sqrt(r()), a = r() * TAU, k = 0.85 + 0.3 * r();
    return { p: [rr * Math.cos(a), lerp(q[0] + q[5] * 0.3, q[1] - q[5] * 0.3, r()), rr * Math.sin(a)], s: q[5] * (0.8 + 0.6 * r()) * (S.lo ? 1.45 : 1), c: [q[3][0] * k, q[3][1] * k, q[3][2] * k], a: q[4] * (0.6 + 0.4 * r()) }; } });
  // өндрийн шугам, давхаргын нэрс
  { const seg = [[-86, 0, 0], [-86, 100, 0]]; for (let h = 0; h <= 100; h += 5) seg.push([-86, h, 0], [-86 + (h % 10 ? 2 : 4.5), h, 0]); S.line(seg, { color: "#cfe1ff", opacity: 0.8, segments: true }); for (let h = 0; h <= 100; h += 20) S.mark(new T.Vector3(-93, h, 0), h + " км", { color: "#cfe1ff" }); }
  const labs = [[80, "Дээд манан · 70–90 км"], [60, "Үүлэн давхарга · 47.5–70 км (H₂SO₄)"], [39, "Доод манан · 31–47 км"], [14, "Халуун өтгөн CO₂ · 0–31 км"]].map((q) => S.mark(new T.Vector3(84, q[0], 0), q[1], { color: "#ffe0a8" }));
  const ven = buildVenera(S); ven.g.scale.setScalar(SC); S.root.add(ven.g);
  S.target({ k: "probe", n: "Буух аппарат", pos: ven.g.position, r: 4 }); S.target({ k: "cl", n: "Үүлэн давхарга (47.5–70 км)", pos: [0, 58, 0], r: 45 }); S.target({ k: "hz", n: "Дээд манан (80 км)", pos: [0, 80, 0], r: 40 }); S.target({ k: "sf", n: "Гадарга", pos: [0, 0.5, 0], r: 30 });
  const trail = S.line(Array.from({ length: 200 }, () => [0, 0, 0]), { color: "#ffd166", opacity: 0.85 }); trail.frustumCulled = false; let nTr = 0;
  const pm = S.mark(() => tv.copy(ven.g.position).setY(ven.g.position.y + (ven.chute.visible ? 9.5 : 3.6)), "", { color: "#ffffff" });
  let h = 70, x = -57, t = 0, desc = false, landed = false, vd = 0, follow = false, data = new Map(), lastCard = "";
  const hc = () => clamp(+X.p.hc || 47, 30, 65);
  const vterm = (hh) => { venusAtm(hh, A); return Math.min(250, Math.sqrt((2 * 750 * 8.87) / (A.rho * (hh > hc() ? 28 : 3.8)))); };
  function place() { ven.g.position.set(x, h, 0); ven.chute.visible = h > hc() && !landed && (desc || h < 70.5); ven.g.rotation.z = desc ? Math.sin(t * 0.05) * 0.06 : 0; venusAtm(h, A);
    pm.set("h = " + h.toFixed(1) + " км · " + fmt.num(A.T, 3) + " °C · " + (A.p >= 0.1 ? fmt.num(A.p, 3) + " бар" : fmt.num(A.p * 1000, 3) + " мбар"));
    const ly = V_LAYER(h); if (ly[0] !== lastCard) { lastCard = ly[0]; S.card("<h5>" + ly[0] + "</h5><small>" + ly[1] + "</small>"); } S.V.wake(); }
  function replot() { const ks = [...data.keys()].sort((a, b) => a - b); X.plotSet(0, ks.map((k) => [k, data.get(k)[0]])); X.plotSet(1, ks.map((k) => [k, data.get(k)[1]])); X.plotSet(2, ks.map((k) => [k, data.get(k)[2]])); }
  function addRow(hh, auto) { venusAtm(hh, A); const Tm = A.T + (rnd() * 2 - 1) * 1.2, pmv = A.p * (1 + (rnd() * 2 - 1) * 0.01), key = +hh.toFixed(1);
    X.row([key, +Tm.toFixed(0), pmv >= 1 ? +pmv.toFixed(2) : +pmv.toPrecision(3), +A.rho.toPrecision(3), +A.u.toFixed(1), auto ? +vd.toFixed(1) : "—", auto ? +(t / 60).toFixed(1) : "—"]);
    data.set(key, [+Tm.toFixed(0), +pmv.toPrecision(3), +A.u.toFixed(1)]); replot(); X.step(2); if (data.size >= 8) X.step(3); }
  function step(ds) { const h0 = h; vd = vterm(h); venusAtm(h, A); h -= (vd * ds) / 1000; x += (A.u * ds) / 1000; t += ds;
    if (h <= 0) { h = 0; desc = false; landed = true; vd = vterm(0); addRow(0, true); X.step(4);
      X.result("<b>Газардлаа:</b> буулт " + fmt.num(t / 60, 3) + " мин үргэлжилж, аппарат салхинд " + fmt.num(x + 57, 3) + " км зөөгдөн " + fmt.num(vd, 2) + " м/с хурдтай буув. Гадаргад <b>462 °C, 92 бар</b> — хар тугалга хайлах халуун, Дэлхийн далайн 900 м гүний даралт. Температур өндрөөр бараг шулуун буурна (≈ 8 °C/км), даралт экспоненциалаар унана; <b>50–55 км</b>-т Дэлхийн гадаргатай адил 1 бар, 30–70 °C. Агаар нь доороо маш өтгөн (65 кг/м³ — усны 1/15) тул шүхэргүйгээр ч аппарат зөөлөн бууна: «Венера» аппаратууд шүхрээ ≈ 47 км-т зориуд хаядаг байсан нь халуунд өнгөрөөх хугацааг богиносгохын тулд юм."); return; }
    if (Math.floor(h0 / 5 - 1e-9) !== Math.floor(h / 5 - 1e-9)) addRow(Math.floor(h0 / 5 - 1e-9) * 5, true);
    if (nTr < 200 && (nTr === 0 || Math.abs(h + 1.2 - trail.geometry.attributes.position.getY(nTr - 1)) > 0.5)) { const g = trail.geometry.attributes.position; for (let i = nTr; i < 200; i++) g.setXYZ(i, x, h + 1.2, 0); nTr++; g.needsUpdate = true; } }
  function skyUpd() { K.cam(tv); const hcam = tv.y, rh = Math.hypot(tv.x, tv.z), inside = 1 - sstep(RC * 1.0, RC * 1.7, rh), up = 1 - sstep(72, 96, hcam);
    if (hcam < 30) cc.setRGB(0.5, 0.25, 0.07); else if (hcam < 48) cc.setRGB(lerp(0.5, 0.62, (hcam - 30) / 18), lerp(0.25, 0.42, (hcam - 30) / 18), lerp(0.07, 0.16, (hcam - 30) / 18)); else cc.setRGB(0.74, 0.66, 0.44);
    dome.material.color.copy(cc); dome.material.opacity = inside * up * (hcam < 0 ? 0 : 1); dome.visible = dome.material.opacity > 0.01; gnd.u.uFog.value.copy(cc).multiplyScalar(0.25 + 0.75 * inside * up); }
  const view = (sec) => S.frame({ center: [0, 47, 0], w: 215, h: 112, dir: [0.22, 0.05, 1] }, sec);
  S.clock.text = () => (landed ? "Газардсан · " : desc ? "Буулт · " : "Зогсолт · ") + "t = " + Math.floor(t / 60) + " мин " + String(Math.floor(t % 60)).padStart(2, "0") + " с · h = " + h.toFixed(1) + " км";
  S.nav.distFmt = () => "өндөр " + fmt.num(Math.max(0, K.cam(tv).y), 3) + " км";
  return {
    goal: "«Венера» маягийн буух аппаратыг Сугарын агаар мандлаар буулгаж <b>температур, даралт, нягт, салхи</b>-ыг өндөр бүрд хэмжинэ. Үүлэн давхарга хаана оршдог, гадаргад яагаад 460 °C, 92 бар байдгийг өөрийн хэмжилтээр тогтооно.",
    kit: ["Буух аппарат (750 кг): термометр, барометр, допплерын салхи хэмжигч", "Тоормосны шүхэр ба аэродинамик диск", "Агаар мандлын зүсэлт: 0–100 км, үүлний давхаргууд", "Өндрийн шугам, буултын зам"],
    theory: "Сугарын агаар мандал 96.5 % CO₂, 3.5 % N₂; масс нь Дэлхийнхээс ≈ 93 дахин их.<br><b>Барометрийн томьёо:</b> p(h) ≈ p₀·e<sup>−h/H</sup>, H = R·T / (M·g) ≈ 16 км (гадаргын ойролцоо).<br><b>Температурын градиент:</b> тропосферт ≈ −8 °C/км (адиабатад ойр): хий доош шахагдахдаа халдаг.<br><b>Үүл</b> 47.5–70 км-т: хүхрийн хүчлийн (H₂SO₄) дусал; доор нь халуунд ууршдаг тул гадаргад хүчлийн бороо хүрдэггүй.<br><b>Буултын хурд:</b> v = √(2mg / (ρ·C<sub>d</sub>·A)) — агаар өтгөрөх тусам удааширна.<br><b>Суперротаци:</b> үүлний оройн салхи ≈ 100 м/с — гариг өөрөө эргэхээс 60 дахин хурдан.",
    safety: "Аппаратыг ≈ " + Math.round(SC * 1000) + " дахин томруулж үзүүлэв; үүлний давхаргыг 140 км өргөн «дээж багана» хэлбэрээр зурсан (бодитоор гаригийг бүхэлд нь бүрхэнэ). Буултыг тогтворжсон хурдаар тооцсон; салхины муруй ойролцоо.",
    steps: ["Баганын эргэн тойрон, үүлэн дундуур нисэж давхаргуудыг ажигла.", "«Буулт эхлүүлэх» товчийг дар — аппарат 5 км тутамд хэмжилтээ хүснэгтэд бичнэ.", "Графикаас 1 бар даралт, 20–30 °C температуртай өндрийг ол.", "«Өндөр» гулсуураар аппаратыг хүссэн түвшинд аваачиж «Хэмжилтийг бүртгэх» дар (жишээ нь 53, 80, 95 км).", "Шүхэр хаях өндрийг өөрчилж буултыг давтан нийт хугацааг харьцуул."],
    params: [
      { k: "h", n: "Аппаратын өндөр", u: "км", min: 0, max: 100, step: 1, v: 70 },
      { k: "hc", n: "Шүхрээ хаях өндөр", u: "км", min: 35, max: 62, step: 1, v: 47 },
      { k: "speed", n: "Цагийн хурд", opts: [[120, "2 мин/с"], [30, "30 с/с"], [600, "10 мин/с"], [5, "5 с/с"]], v: 120 },
      { k: "labels", n: "Давхаргын нэрс", bool: true, v: true },
    ],
    actions: [{ k: "go", n: "Буулт эхлүүлэх", pri: true, icon: "play" }, { k: "rec", n: "Хэмжилтийг бүртгэх", icon: "plus" }, { k: "view", n: "Аппаратыг дагах / бүтэн багана", icon: "eye" }],
    chart: { x: "Өндөр, км", y: "T (°C) · p (бар) · салхи (м/с)", type: "line", series: [{ n: "Температур, °C", c: "#e11d48" }, { n: "Даралт, бар", c: "#2563eb" }, { n: "Салхи, м/с", c: "#10b981" }] },
    cols: ["h, км", "T, °C", "p, бар", "ρ, кг/м³", "Салхи, м/с", "Буух хурд, м/с", "t, мин"],
    reset() { h = clamp(+X.p.h, 0, 100); x = -57; t = 0; desc = landed = false; vd = 0; follow = false; data = new Map(); nTr = 0; lastCard = ""; trail.visible = false; place(); view(0); skyUpd(); labs.forEach((m) => m.show(!!X.p.labels)); },
    onParam(k) { if (k === "h") { if (desc) return; h = clamp(+X.p.h, 0, 100); landed = false; place(); X.step(3); } else if (k === "labels") labs.forEach((m) => m.show(!!X.p.labels)); else if (k === "hc") place(); },
    onAction(k) {
      if (k === "view") { follow = !follow; if (!follow) view(1.2); return; }
      if (k === "rec") { addRow(h, false); return; }
      if (desc) return; if (landed || h < 8) { h = 70; X.setParam("h", 70); } x = -57; t = 0; landed = false; desc = true; nTr = 0; trail.visible = true; X.step(1); place(); vd = vterm(h); addRow(h, true);
    },
    tick(dt) {
      if (desc) { let rem = Math.min(dt, 0.5) * (+X.p.speed || 120); while (rem > 0 && desc) { const ds = Math.min(rem, 2); rem -= ds; step(ds); } if (Math.abs(+X.p.h - h) >= 1) X.setParam("h", Math.round(h)); place(); }
      if (follow) S.view({ pos: [x + 7, h + 4.5, 21], target: [x, h + 2.2, 0] }, 0, true);
      skyUpd();
    },
    read() { venusAtm(h, A); return [["Өндөр", h.toFixed(1), "км"], ["Температур", fmt.num(A.T, 3), "°C"], ["Даралт", A.p >= 0.1 ? fmt.num(A.p, 3) : fmt.num(A.p * 1000, 3), A.p >= 0.1 ? "бар" : "мбар"], ["Нягт", fmt.num(A.rho, 3), "кг/м³"], ["Салхи", fmt.num(A.u, 3), "м/с"], ["Буух хурд", desc || landed ? fmt.num(vd, 3) : fmt.num(vterm(h), 3), "м/с"]]; },
    busy: () => desc,
    snap: () => ({ h, x, t, desc, landed }), load(s) { if (Number.isFinite(s.h) && Number.isFinite(s.x) && Number.isFinite(s.t)) { h = clamp(s.h, 0, 100); x = clamp(s.x, -200, 400); t = Math.max(0, s.t); desc = !!s.desc; landed = !!s.landed; place(); } },
  };
} };

/* ======================= m05 — Сугар: хүлэмжийн нөлөө (цацрагийн тэнцвэр) =======================
   Нарны эрчим S = 1361 / d² Вт/м²; Бондын альбедо: Сугар 0.77, Дэлхий 0.306, Ангараг 0.25 (NASA Planetary Fact Sheets) → T_e = 226.6 / 254.0 / 209.8 K.
   Саарал агаар мандлын Эддингтоны ойролцоолол: T_s⁴ = T_e⁴·(1 + ¾·τ). τ-г ажиглагдсан гадаргын дундаж температураас (735 / 288 / 215 K) тааруулсан. */
const GH = { venus: ["Сугар", 0.7233, 0.77, 146, "vc"], earth: ["Дэлхий", 1, 0.306, 0.87, "ea"], mars: ["Ангараг", 1.5237, 0.25, 0.137, "ma"], vbare: ["Сугар — агаар мандалгүй", 0.7233, 0.12, 0.03, "vs"], vearth: ["Сугар — Дэлхийн агаартай", 0.7233, 0.306, 0.87, "vc"], evenus: ["Дэлхий — Сугарын агаартай", 1, 0.77, 146, "vc"] };
function rampRGB(Tk, out) { const xx = clamp((Tk - 50) / 700, 0, 1); let i = 1; while (i < T_RAMP.length - 1 && xx > T_RAMP[i][0]) i++; const a = T_RAMP[i - 1], b = T_RAMP[i], f = clamp((xx - a[0]) / (b[0] - a[0]), 0, 1); return out.setRGB((a[1] + (b[1] - a[1]) * f) / 255, (a[2] + (b[2] - a[2]) * f) / 255, (a[3] + (b[3] - a[3]) * f) / 255).convertSRGBToLinear(); }
MODES.m05 = { title: "Хүлэмжийн нөлөө", scene: { unit: 1e6, sky: { mw: 0.5 }, ambient: 0.02, clock: { show: true, rate: 0 } }, make(S, X) {
  const T = S.T, tv = new T.Vector3(), cc = new T.Color();
  const sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: [AUK * 0.7233, 0, 0], temp: 5772 });
  const BD = { vc: S.planet("venus", { r: 6.0518, pole: [0, 1, 0] }), vs: S.planet("venus", { k: "venus_s", n: "Сугарын гадарга (радар)", surface: "radar", r: 6.0518, pole: [0, 1, 0] }), ea: S.planet("earth", { r: 6.371 }), ma: S.planet("mars", { r: 3.3895 }) };
  const ir = new T.Mesh(new T.SphereGeometry(1, 64, 40), new T.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.62, depthWrite: false })); ir.renderOrder = 60; S.root.add(ir);
  const oIn = { color: "#ffe066", width: 0.5, head: 2.6 }, oRef = { color: "#fff7cf", opacity: 0.8, width: 0.4, head: 2.6 }, oOut = { color: "#ff5a4a", width: 0.4, head: 2.6 };
  const aIn = [0.6, 0, -0.6].map(() => S.arrow([0, 0, 0], [1, 0, 0], oIn)), aRef = aIn.map(() => S.arrow([0, 0, 0], [1, 0, 0], oRef)), OD = [[-0.2, 0.98, 0.1], [-0.75, 0.62, 0.25], [-1, 0, 0.1], [-0.7, -0.68, 0.25], [-0.15, -0.98, 0.1], [0.1, 0.25, -0.96]];
  const aOut = OD.map(() => S.arrow([0, 0, 0], [1, 0, 0], oOut)), RD = [[0.62, 0.78, 0.1, 0.55, 0.8, 0.25], [0.8, 0.1, 0.6, 0.6, 0.1, 0.8], [0.62, -0.78, 0.1, 0.55, -0.8, 0.25]];   // ойлтын сум: [эхлэх чиглэл, явах чиглэл]
  const mIn = S.mark(() => tv.set(R * 2.5, R * 0.72, 0), "", { color: "#ffe066" }), mRef = S.mark(() => tv.set(R * 1.75, -R * 2.3, 0.3 * R), "", { color: "#fff7cf" }), mOut = S.mark(() => tv.set(-R * 2.0, R * 1.9, 0), "", { color: "#ff8a7a" });
  let R = 6.0518, key = "venus", name = "Сугар", Ts = 735, lastA = -1, recs = [];
  const P0 = { d: 0.7233, A: 0.77, tau: 146 }, d = () => P0.d, A = () => P0.A, tau = () => P0.tau;   // яг утга (гулсуурын алхмаар бөөрөнхийлөгдөхгүй)
  const Sx = () => 1361 / (d() * d()), Fabs = () => (Sx() * (1 - A())) / 4, Te = () => Math.pow(Fabs() / SIG, 0.25), Teq = () => Te() * Math.pow(1 + 0.75 * tau(), 0.25), olr = () => (SIG * Ts * Ts * Ts * Ts) / (1 + 0.75 * tau());
  function arrows() { const s = Sx(), w = 0.04 * R * clamp(Math.sqrt(s / 1361), 0.45, 2.2), a = A(), o = olr(), wo = 0.032 * R * clamp(Math.sqrt(o / 240), 0.3, 2.4), lo = R * clamp(0.5 + o / 300, 0.6, 2.2); lastA = Ts;
    oIn.width = w; oRef.width = Math.max(w * a, 0.004 * R); oOut.width = wo;
    [0.5, 0, -0.5].forEach((y, i) => { const xe = Math.sqrt(1 - y * y) * R * 1.1, q = RD[i]; aIn[i].set([R * 3.4, y * R, 0], [xe, y * R, 0]); aRef[i].set([q[0] * R * 1.12, q[1] * R * 1.12, q[2] * R * 1.12], [q[0] * R * 1.12 + q[3] * R * 1.7, q[1] * R * 1.12 + q[4] * R * 1.7, q[2] * R * 1.12 + q[5] * R * 1.7]); aRef[i].obj.visible = a > 0.02 && i !== 1; });
    OD.forEach((q, i) => aOut[i].set([q[0] * R * 1.14, q[1] * R * 1.14, q[2] * R * 1.14], [q[0] * (R * 1.14 + lo), q[1] * (R * 1.14 + lo), q[2] * (R * 1.14 + lo)]));
    mIn.set("Нарны гэрэл S = " + fmt.num(s, 4) + " Вт/м²"); mRef.set("Ойсон " + Math.round(a * 100) + " %"); mOut.set("Сансарт цацрах дулаан " + fmt.num(o, 3) + " Вт/м²");
    rampRGB(Ts, cc); ir.material.color.copy(cc); S.V.wake(); }
  function body() { const bk = (GH[key] || GH.venus)[4], show = X.p.ir && bk === "vc" ? "vs" : bk; for (const k of Object.keys(BD)) BD[k].show(k === show); R = BD[show].r; ir.scale.setScalar(R * 1.004); ir.visible = !!X.p.ir; BD.vc.u.uGain.value = 0.45 + 0.75 * A(); sun.pos.set(AUK * d(), 0, 0); arrows(); }
  function theory() { const pts = [], te = Te(); for (let i = 0; i <= 60; i++) { const lt = -1.5 + (4 * i) / 60; pts.push([+lt.toFixed(3), +(te * Math.pow(1 + 0.75 * Math.pow(10, lt), 0.25)).toFixed(1)]); } X.plotSet(1, pts); }
  function preset(k) { const p = GH[k] || GH.venus; key = GH[k] ? k : "venus"; name = p[0]; P0.d = p[1]; P0.A = p[2]; P0.tau = p[3]; X.setParam("dist", +p[1].toFixed(2)); X.setParam("alb", p[2]); X.setParam("ltau", +(Math.round(Math.log10(p[3]) * 20) / 20).toFixed(2)); body(); theory(); }
  S.clock.text = () => name + " · T гадарга = " + fmt.num(Ts, 3) + " K (" + fmt.num(Ts - 273.15, 3) + " °C)" + (Math.abs(Ts - Teq()) > 1.5 ? " → " + fmt.num(Teq(), 3) + " K" : " · тэнцвэрт");
  return {
    goal: "Гаригийн <b>энергийн тэнцвэр</b>-ийг тохируулж гадаргын температурыг тооцно: Нарны гэрлийн дөнгөж 23 %-ийг шингээдэг Сугар яагаад Нарны аймгийн хамгийн халуун гариг болсныг — хүлэмжийн нөлөөг — тоогоор харуулна.",
    kit: ["Сугар, Дэлхий, Ангарагийн загвар (NASA-гийн зураг)", "Нарны гэрэл, ойлт, дулааны цацрагийн урсгалын сумнууд", "Агаар мандлын оптик зузаан τ-г өөрчлөх удирдлага", "Хэт улаан камер (гадаргын температурын өнгө)"],
    theory: "<b>Шингээсэн чадал</b> (гадаргын 1 м² дундажид): F = S·(1 − A) / 4, S = 1361 / d² Вт/м².<br><b>Цацрагийн (үр дүнт) температур:</b> σ·T<sub>e</sub>⁴ = F → Сугар 227 K, Дэлхий 254 K, Ангараг 210 K. Сугар Дэлхийгээс <b>хүйтэн</b> байх ёстой!<br><b>Хүлэмжийн нөлөө:</b> агаар мандал нарны гэрлийг нэвтрүүлэх боловч гадаргын хэт улаан цацрагийг шингээж буцаана. Саарал агаар мандалд T<sub>s</sub>⁴ = T<sub>e</sub>⁴·(1 + ¾·τ), τ — хэт улаан туяаны оптик зузаан.<br>Дэлхий τ ≈ 0.9 (+34 K), Ангараг τ ≈ 0.14 (+5 K), Сугар τ ≈ 146 (<b>+508 K</b>): 92 бар CO₂ ба үүл.<br>Тэнцвэрт гариг шингээснээ яг тэр хэмжээгээр сансарт цацруулна (улаан сум = F).",
    safety: "Нэг давхаргат «саарал» загвар: конвекц, үүлний хэт улаан шингээлт, долгионы уртын хамаарлыг τ нэг тоонд багтаасан. Температур тогтворжих хугацааг секундэд шахсан (бодитоор олон зуун жил).",
    steps: ["Сугарын T<sub>e</sub> (цацрагийн) ба гадаргын температурыг харьцуул — зөрүү нь хүлэмжийн нөлөө.", "«Загвар»-аас Дэлхий, Ангарагийг сонгож тус бүрийг бүртгэ.", "Сугарын τ-г багасгаж (lg τ гулсуур) температур хэрхэн буурахыг ажигла; графикийн муруйг дага.", "«Сугар — Дэлхийн агаартай», «Дэлхий — Сугарын агаартай» загваруудыг туршиж бүртгэ.", "Альбедо, зайг өөрчилж аль нь гадаргын температурт хүчтэй нөлөөлөхийг дүгнэ."],
    params: [
      { k: "pre", n: "Загвар", opts: Object.keys(GH).map((k) => [k, GH[k][0]]), v: "venus" },
      { k: "ltau", n: "Агаар мандлын оптик зузаан, lg τ", min: -1.5, max: 2.5, step: 0.05, v: 2.16 },
      { k: "alb", n: "Альбедо A (ойлгох хувь)", min: 0, max: 0.9, step: 0.01, v: 0.77 },
      { k: "dist", n: "Нарнаас алслах зай d", u: "а.н.", min: 0.4, max: 1.8, step: 0.01, v: 0.72 },
      { k: "ir", n: "Хэт улаан камер (гадаргын T)", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Тэнцвэрийг бүртгэх", pri: true, icon: "plus" }, { k: "home", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "lg τ (оптик зузаан)", y: "Гадаргын температур, K", type: "scatter", series: [{ n: "Бүртгэсэн", c: "#e11d48" }, { n: "Онол: одоогийн S, A", c: "#94a3b8" }] },
    cols: ["Загвар", "d, а.н.", "A", "τ", "S, Вт/м²", "T цацраг, K", "T гадарга, K", "Хүлэмж ΔT, K"],
    reset() { recs = []; preset(GH[X.p.pre] ? X.p.pre : "venus"); Ts = Teq(); arrows(); S.frame({ center: [2.5, 0, 0], w: 50, h: 31, dir: [0.3, 0.2, 1] }, 0); },
    onParam(k) { if (k === "pre") { preset(X.p.pre); X.step(1); return; } if (k === "ltau") { P0.tau = Math.pow(10, clamp(+X.p.ltau, -1.5, 2.5)); X.step(2); } else if (k === "alb") { P0.A = clamp(+X.p.alb, 0, 0.95); X.step(4); } else if (k === "dist") { P0.d = clamp(+X.p.dist || 1, 0.3, 2); X.step(4); }
      if (k !== "ir") { name = "Өөрийн тохиргоо"; theory(); } body(); },
    onAction(k) {
      if (k === "home") { S.goHome(); return; }
      if (Math.abs(Ts - Teq()) > 2) { Ts = Teq(); arrows(); X.note("Температур тогтворжоогүй байсан — тэнцвэрийн утгыг бүртгэлээ."); }
      const te = Te(); X.row([name, +d().toFixed(3), +A().toFixed(2), +tau().toPrecision(3), +Sx().toFixed(0), +te.toFixed(1), +Ts.toFixed(1), +(Ts - te).toFixed(1)]); recs.push([+Math.log10(tau()).toFixed(3), +Ts.toFixed(1), name]); X.plotSet(0, recs.map((r) => [r[0], r[1]])); X.step(0);
      const ns = new Set(recs.map((r) => r[2])); if (ns.size >= 4) { X.step(3); X.result("<b>Хүлэмжийн нөлөөний харьцуулалт:</b> Сугар нарны гэрлийн 77 %-ийг үүлээрээ ойлгодог тул цацрагийн температур нь ердөө 227 K (−46 °C) — Дэлхийнхээс бага. Гэвч CO₂-ын асар зузаан агаар мандал (τ ≈ 146) дулааныг гаргахгүй барьж гадаргыг <b>735 K (462 °C)</b> болгоно: хүлэмжийн нөлөө +508 K. Дэлхийд +34 K (үүнгүйгээр −19 °C, далай хөлдөнө), нимгэн агаартай Ангарагт ердөө +5 K. T<sub>s</sub> ∝ (1 + ¾τ)<sup>¼</sup> тул τ-г 10 дахин өсгөхөд температур ≈ 1.8 дахин өснө — альбедо, зайн нөлөөнөөс хамаагүй хүчтэй."); }
    },
    tick(dt) { let rem = Math.min(dt, 0.5); while (rem > 0) { const h = Math.min(rem, 0.05); rem -= h; const f = Fabs(), o = olr(); Ts = clamp(Ts + ((f - o) / Math.max(f, 1e-6)) * (Ts / 4) * (h / 0.9) * (o > f * 3 ? 0.4 : 1), 20, 2500); } if (Math.abs(Ts - lastA) > 0.4) arrows(); },
    read() { const te = Te(); return [["Нарны эрчим S", fmt.num(Sx(), 4), "Вт/м²"], ["Шингээсэн F", fmt.num(Fabs(), 4), "Вт/м²"], ["Цацрагийн T", fmt.num(te, 4) + " K", "(" + fmt.num(te - 273.15, 3) + " °C)"], ["Гадаргын T", fmt.num(Ts, 4) + " K", "(" + fmt.num(Ts - 273.15, 3) + " °C)"], ["Хүлэмжийн нөлөө", "+" + fmt.num(Math.max(0, Ts - te), 3), "K"], ["Гадаргын цацраг σT⁴", fmt.num(SIG * Math.pow(Ts, 4), 4), "Вт/м²"]]; },
    snap: () => ({ Ts, key, name, P: [P0.d, P0.A, P0.tau] }), load(s) { if (Number.isFinite(s.Ts)) Ts = clamp(s.Ts, 20, 2500); if (GH[s.key]) key = s.key; if (typeof s.name === "string") name = s.name.slice(0, 40); if (Array.isArray(s.P) && s.P.length === 3 && s.P.every(Number.isFinite)) { P0.d = clamp(s.P[0], 0.3, 2); P0.A = clamp(s.P[1], 0, 0.95); P0.tau = clamp(s.P[2], 0.01, 400); } body(); theory(); },
  };
} };

/* ======================= m06 — Сугар: гадаргын даралт (манометр, их биеийн бат бэхийн туршилт) =======================
   p(z), T(z) — VIRA (дээрх хүснэгт); өндөршил — Magellan-ы альтиметр (дундаж радиус 6051.8 км-ээс): Максвеллийн уулс ≈ +10.7 км, Диана хавцал ≈ −2.9 км (Ford & Pettengill 1992).
   «Венера-13» (1982): 89 бар, 457 °C, 127 мин ажилласан. Нимгэн бөмбөрцөг бүрхүүл: гулзайлтын алдагдал p_кр = k·1.21·E·(t/R)², k ≈ 0.25 (туршилтын бууруулах коэфф.);
   урсалт p_у = 2·σ_у·t / R. Материалын шинж — тасалгааны температурын лавлах утга. */
const V_SITES = [["mean", "Дундаж түвшний тал (0 км)", 0], ["maxwell", "Максвеллийн уулсын оргил (+10.7 км)", 10.7], ["lakshmi", "Лакшми тэгш өндөрлөг (+3.5 км)", 3.5], ["plain", "Нам дор тал (−1.5 км)", -1.5], ["diana", "Диана хавцлын ёроол (−2.9 км)", -2.9]];
const V_MAT = { ti: ["Титаны хайлш", 110e9, 880e6], steel: ["Өндөр бат бэхийн ган", 200e9, 700e6], al: ["Хөнгөн цагааны хайлш", 70e9, 300e6] };
MODES.m06 = { title: "Гадаргын даралт", scene: { unit: 1, hardware: true, sky: false, far: 9000, fly: { max: 10 }, env: 0.5 }, make(S, X) {
  const T = S.T, R = S.V.root, mk = stdMat(S), A = {}, tv = new T.Vector3(), nz = S.noise3(881), RH = 0.5;
  S.V.scene.background = new T.Color("#8a5a22");
  const gnd = hwGround(S, { R: 4200, c1: "#2e2118", c2: "#5a3f26", fog: "#b9782c", fogD: 1500, y: -0.02 }); hwDome(S, { hor: "#c98a3a", top: "#d9a24e" });
  const sd = hwSunDir(S); sd.set(0.15, 0.95, 0.25); if (sd.dl) { sd.dl.color.set("#ffb469"); sd.dl.intensity = 1.9; }
  S.rocks({ n: S.lo ? 70 : 150, parent: R, seed: 311, color: "#4a3a2c", at: (i, r) => { const a = r() * TAU, d = 3.5 + Math.pow(r(), 1.6) * 70, w = 0.25 + Math.pow(r(), 2) * 1.6; return { p: [Math.cos(a) * d, w * 0.03, Math.sin(a) * d], s: [w, w * (0.1 + 0.12 * r()), w * (0.6 + 0.6 * r())], rot: [0, r() * TAU, 0] }; } });
  const blob = (x, z, r) => { const m = flag(new T.Mesh(new T.CircleGeometry(r, 32), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }))); m.rotation.x = -PI / 2; m.position.set(x, 0.01, z); R.add(m); };
  const ven = buildVenera(S); ven.chute.visible = false; ven.g.position.set(-3.6, 0, -1.2); ven.g.rotation.y = 0.5; R.add(ven.g); blob(-3.6, -1.2, 1.4); blob(0.5, 0, 0.9);
  // туршилтын тавиур, бөмбөрцөг их бие, манометр
  const steel = mk("#8d939b", 0.4, 0.6), dark = mk("#24272c", 0.7, 0.2), rig = new T.Group(); rig.position.set(0.5, 0, 0); R.add(rig);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5, leg = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 1.05, 12), steel); leg.position.set(Math.cos(a) * 0.52, 0.5, Math.sin(a) * 0.52); leg.rotation.set(-Math.sin(a) * 0.28, 0, Math.cos(a) * 0.28); rig.add(leg); const ft = new T.Mesh(new T.CylinderGeometry(0.12, 0.14, 0.04, 16), dark); ft.position.set(Math.cos(a) * 0.67, 0.02, Math.sin(a) * 0.67); rig.add(ft); }
  const cradle = new T.Mesh(new T.TorusGeometry(0.36, 0.045, 10, 32), steel); cradle.rotation.x = PI / 2; cradle.position.y = 1.0; rig.add(cradle);
  const hullGeo = new T.SphereGeometry(RH, 48, 32), base = hullGeo.attributes.position.array.slice(), hullMat = mk("#b7b0a4", 0.38, 0.45), hull = new T.Mesh(hullGeo, hullMat); hull.position.y = 1.36; rig.add(hull);
  const hatch = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.05, 24), dark); hatch.position.set(0, 1.36, RH - 0.01); hatch.rotation.x = PI / 2; rig.add(hatch);
  const post = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1.5, 12), steel); post.position.set(1.25, 0.75, 0.2); rig.add(post);
  const pipe = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.9, 8), mk("#b87333", 0.4, 0.6)); pipe.rotation.z = PI / 2; pipe.position.set(0.8, 1.36, 0.2); rig.add(pipe);
  const wheel = new T.Mesh(new T.TorusGeometry(0.09, 0.016, 8, 20), mk("#c0392b", 0.5, 0.2)); wheel.position.set(0.75, 1.36, 0.26); rig.add(wheel);
  const cv = document.createElement("canvas"); cv.width = cv.height = 256; { const cx = cv.getContext("2d"); cx.fillStyle = "#f4f1ea"; cx.beginPath(); cx.arc(128, 128, 126, 0, TAU); cx.fill(); cx.strokeStyle = "#111"; cx.fillStyle = "#111"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.font = "700 20px system-ui,sans-serif";
    for (let v = 0; v <= 120; v += 5) { const th = (225 - (270 * v) / 120) * D2R, r1 = v % 30 === 0 ? 92 : v % 10 === 0 ? 100 : 106; cx.lineWidth = v % 30 === 0 ? 4 : 2; cx.beginPath(); cx.moveTo(128 + Math.cos(th) * r1, 128 - Math.sin(th) * r1); cx.lineTo(128 + Math.cos(th) * 114, 128 - Math.sin(th) * 114); cx.stroke(); if (v % 30 === 0) cx.fillText(String(v), 128 + Math.cos(th) * 74, 128 - Math.sin(th) * 74); }
    cx.font = "700 17px system-ui,sans-serif"; cx.fillText("бар", 128, 188); cx.fillStyle = "rgba(220,38,38,.9)"; cx.beginPath(); cx.arc(128, 128, 118, (-225 + 270 * (100 / 120)) * D2R, (-225 + 270) * D2R); cx.lineWidth = 6; cx.strokeStyle = "rgba(220,38,38,.9)"; cx.stroke(); }
  const dtx = new T.CanvasTexture(cv); dtx.colorSpace = T.SRGBColorSpace; S.onDispose(() => dtx.dispose());
  const dial = new T.Group(); dial.position.set(1.25, 1.62, 0.26); rig.add(dial); const rim = new T.Mesh(new T.CylinderGeometry(0.33, 0.33, 0.08, 36), dark); rim.rotation.x = PI / 2; rim.position.z = -0.045; dial.add(rim);
  dial.add(new T.Mesh(new T.CircleGeometry(0.3, 40), new T.MeshBasicMaterial({ map: dtx }))); const needle = new T.Mesh(new T.BoxGeometry(0.25, 0.018, 0.006), new T.MeshBasicMaterial({ color: 0xc81e1e })); needle.geometry.translate(0.1, 0, 0.008); dial.add(needle);
  const hub = new T.Mesh(new T.CircleGeometry(0.03, 16), new T.MeshBasicMaterial({ color: 0x111111 })); hub.position.z = 0.012; dial.add(hub);
  const mH = S.mark(() => tv.set(0.5, 2.02, 0), "", { color: "#ffffff" }), mD = S.mark(() => tv.set(1.75, 1.12, 0.3), "", { color: "#ffe0a8" }); S.mark(() => tv.set(-3.6, 3.0, -1.2), "«Венера» буух аппарат", { color: "#fde68a" });
  S.target({ k: "rig", n: "Туршилтын бөмбөрцөг, манометр", pos: [0.8, 1.3, 0], r: 1.2 }); S.target({ k: "ven", n: "«Венера» буух аппарат", pos: [-3.6, 1.2, -1.2], r: 1.4 });
  let test = null, dp = 0, crushed = false, last = null, sites = new Map(), shown = 0, refPts = [];
  const site = () => V_SITES.find((s) => s[0] === X.p.site) || V_SITES[0], mat = () => V_MAT[X.p.mat] || V_MAT.ti, th = () => clamp(+X.p.th || 8, 1, 60) / 1000;
  const amb = () => { const z = site()[2], f = z / 5; if (z >= 0) { venusAtm(z, A); return A; } A.T = 462 - 38 * f; A.p = 92.1 * Math.exp(-Math.log(66.65 / 92.1) * -f); A.rho = (A.p * 1e5 * 0.04345) / (8.314 * (A.T + 273.15)); return A; };
  const pfail = () => { const m = mat(), q = th() / RH; return [0.25 * 1.21 * m[1] * q * q / 1e5, (2 * m[2] * q) / 1e5]; };   // [гулзайлт, урсалт], бар
  function hullShape(k) { const p = hullGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], f = 1 - k * (0.18 + 0.5 * nz(x * 4 + 3, y * 4, z * 4, 3)); p.setXYZ(i, x * f, y * f * (1 - 0.25 * k), z * f); } p.needsUpdate = true; hullGeo.computeVertexNormals(); hatch.visible = k < 0.5; }
  function show() { const a = amb(), pf = pfail(), m = Math.min(pf[0], pf[1]); needle.rotation.z = (225 - (270 * clamp(shown, 0, 124)) / 120) * D2R;
    mD.set(fmt.num(shown, 3) + " бар · " + fmt.num(a.T, 3) + " °C"); mH.set(crushed ? "Няцарсан! Δp = " + fmt.num(last ? last.at : dp, 3) + " бар-д" : test ? "Δp = " + fmt.num(dp, 3) + " бар (тэсвэр " + fmt.num(m, 3) + ")" : last && last.ok ? "Тэссэн: Δp = " + fmt.num(a.p, 3) + " бар" : "t = " + (th() * 1000).toFixed(1) + " мм · тэсвэр ≈ " + fmt.num(m, 3) + " бар");
    S.card("<h5>" + esc(site()[1]) + "</h5><table>" + row2("Даралт p", fmt.num(a.p, 3) + " бар") + row2("Температур", fmt.num(a.T, 3) + " °C") + row2("Агаарын нягт", fmt.num(a.rho, 3) + " кг/м³") + row2("1 м² таганд үйлчлэх хүч", fmt.num(a.p / 10, 3) + " МН") + row2("≈ ачааны жин (Дэлхийд)", fmt.num((a.p * 1e5) / 9.807 / 1000, 3) + " т") + row2("Дэлхийн далайн гүн", fmt.num(((a.p - 1.013) * 1e5) / (1025 * 9.807), 3) + " м") + "</table><small>Их бие: " + esc(mat()[0]) + ", R = 0.5 м, t = " + (th() * 1000).toFixed(1) + " мм → гулзайлт " + fmt.num(pf[0], 3) + " бар, урсалт " + fmt.num(pf[1], 3) + " бар</small>"); S.V.wake(); }
  function fresh() { test = null; dp = 0; crushed = false; last = null; hullShape(0); hull.scale.setScalar(1); }
  function finish(ok, at) { const s = site(), a = amb(), pf = pfail(); last = { ok, at }; test = null; crushed = !ok; if (!ok) hullShape(1);
    X.row([s[1], s[2], +a.p.toFixed(1), +a.T.toFixed(0), +(a.p / 10).toFixed(2), +(((a.p - 1.013) * 1e5) / (1025 * 9.807)).toFixed(0), mat()[0], +(th() * 1000).toFixed(1), +Math.min(pf[0], pf[1]).toFixed(1), ok ? "тэссэн" : "няцарсан (" + at.toFixed(0) + " бар)"]);
    sites.set(s[0], [s[2], +a.p.toFixed(1)]); X.plotSet(0, [...sites.values()].sort((p, q) => p[0] - q[0])); X.step(2); if (ok) X.step(3);
    if (sites.size >= 3) { X.step(4); X.result("<b>Сугарын гадаргын даралт</b> дундаж түвшинд ≈ 92 бар — 1 м² таг бүрд 920 тонн ачаа дарахтай тэнцэх бөгөөд Дэлхийн далайн ≈ 900 м гүнийхтэй адил. Өндөрт даралт экспоненциалаар буурна (H ≈ 16 км): Максвеллийн уулсын оргилд ≈ 45 бар, 380 °C; Диана хавцалд ≈ 110 бар. Нимгэн бөмбөрцөг их бие урсахаасаа өмнө <b>гулзайж няцардаг</b> (p<sub>кр</sub> ∝ (t/R)²) тул зузааныг 2 дахин өсгөхөд тэсвэр 4 дахин нэмэгдэнэ. «Венера-4, 5, 6» 18–27 бар-т няцарсан; 180 бар-т тооцсон «Венера-7» (1970) анх гадаргад хүрч дохио дамжуулсан."); } show(); }
  { const pts = []; for (let z = -3; z <= 11; z += 0.5) { let p; if (z >= 0) p = venusAtm(z, {}).p; else p = 92.1 * Math.exp(Math.log(92.1 / 66.65) * (-z / 5)); pts.push([z, +p.toFixed(1)]); } refPts = pts; }
  return {
    goal: "Сугарын гадаргын янз бүрийн өндөршилд <b>даралтыг манометрээр</b> хэмжиж, буух аппаратын бөмбөрцөг их бие энэ даралтыг даах эсэхийг туршина. Хананы ямар зузаан хэрэгтэйг өөрөө тогтооно.",
    kit: ["Манометр (0–120 бар), термометр", "Туршилтын даралтат бөмбөрцөг (R = 0.5 м): титан / ган / хөнгөн цагаан, хананы зузаан өөрчлөгдөнө", "«Венера-13» маягийн буух аппарат", "Буух газрын сонголт (Magellan-ы өндөршлийн зураг)"],
    theory: "<b>Даралт</b> — дээрх агаарын баганын жин: p = p₀·e<sup>−z/H</sup>, H = R·T / (M·g) ≈ 16 км; дундаж түвшинд p₀ ≈ 92 бар = 9.2 МПа.<br><b>Хүч:</b> F = p·A — 1 м² талбайд 9.2 МН (≈ 940 тонны жин).<br><b>Усан доорх адил гүн:</b> h = (p − p<sub>атм</sub>) / (ρ<sub>ус</sub>·g) ≈ 900 м.<br><b>Бөмбөрцөг бүрхүүл</b> гаднаас шахагдахад: гулзайлтын критик даралт p<sub>кр</sub> ≈ 0.25·1.21·E·(t/R)²; материал урсах даралт p<sub>у</sub> = 2·σ<sub>у</sub>·t / R. Бага нь эвдрэлийг тодорхойлно.<br>Дотор талын даралт 1 бар гэж үзвэл хананд бараг бүх гадна даралт үйлчилнэ.",
    safety: "Материалын бат бэхийг тасалгааны температурт авсан — 460 °C-т хөнгөн цагаан, ганы бат бэх эрс буурдаг (бодит аппаратыг титанаар хийж, дулаан тусгаарладаг). Гулзайлтын томьёо төгс бөмбөрцөгт; бодит их бие хавирга, тагтай.",
    steps: ["Манометр, картаас дундаж түвшний даралт, 1 м² таганд үйлчлэх хүчийг унш.", "Материал, хананы зузааныг сонгож «Их биеийг турших» товчийг дар.", "Няцарвал зузааныг нэмж, тэсэх хамгийн бага зузааныг ол.", "Буух газрыг Максвеллийн уулс, Диана хавцал болгож туршилтыг давт.", "Даралт–өндөршлийн графикаас даралт 2 дахин буурах өндрийг тодорхойл."],
    params: [
      { k: "site", n: "Буух газар", opts: V_SITES.map((s) => [s[0], s[1]]), v: "mean" },
      { k: "mat", n: "Их биеийн материал", opts: Object.keys(V_MAT).map((k) => [k, V_MAT[k][0]]), v: "ti" },
      { k: "th", n: "Хананы зузаан t", u: "мм", min: 2, max: 30, step: 0.5, v: 8 },
    ],
    actions: [{ k: "test", n: "Их биеийг турших", pri: true, icon: "zap" }, { k: "view", n: "Буух аппаратыг үзэх", icon: "eye" }, { k: "fresh", n: "Шинэ бөмбөрцөг тавих", icon: "reset" }],
    chart: { x: "Өндөршил z, км", y: "Даралт p, бар", type: "scatter", series: [{ n: "Хэмжсэн", c: "#e11d48" }, { n: "Барометрийн томьёо", c: "#94a3b8" }] },
    cols: ["Газар", "z, км", "p, бар", "T, °C", "F (1 м²), МН", "Далайн гүн, м", "Материал", "t, мм", "Тэсвэр, бар", "Үр дүн"],
    reset() { sites = new Map(); fresh(); shown = amb().p; show(); X.plotSet(1, refPts); S.frame({ center: [-0.9, 1.25, 0], w: 7.8, h: 4.2, dir: [0.25, 0.16, 1] }, 0); },
    onParam(k) { fresh(); if (k === "site") { const z = site()[2], b = clamp(1 + z * 0.02, 0.9, 1.25); gnd.u.uL.value = b; X.step(3); } else X.step(1); show(); },
    onAction(k) {
      if (k === "view") { S.goto("ven", { dist: 3.2, sec: 1.4 }); return; }
      if (k === "fresh") { fresh(); show(); return; }
      if (test) return; if (crushed) fresh(); last = null; test = { t: 0 }; dp = 0; X.step(1);
    },
    tick(dt) {
      const a = amb(); if (Math.abs(shown - a.p) > 0.02) { shown += (a.p - shown) * (1 - Math.exp(-Math.min(dt, 0.5) * 4)); if (!test) show(); }
      if (!test) return; test.t += Math.min(dt, 0.5); const pf = pfail(), m = Math.min(pf[0], pf[1]); dp = Math.min(a.p, (a.p * test.t) / 2.4);
      if (dp >= m) { dp = m; finish(false, m); return; } if (test.t >= 2.4) { dp = a.p; finish(true, a.p); return; } show();
    },
    read() { const a = amb(), pf = pfail(); return [["Даралт p", fmt.num(a.p, 3), "бар"], ["Температур", fmt.num(a.T, 3), "°C"], ["Хүч (1 м²)", fmt.num(a.p / 10, 3), "МН"], ["Гулзайлтын тэсвэр", fmt.num(pf[0], 3), "бар"], ["Урсалтын тэсвэр", fmt.num(pf[1], 3), "бар"], ["Төлөв", crushed ? "няцарсан" : test ? "шахаж байна" : last && last.ok ? "тэссэн" : "бэлэн"]]; },
    busy: () => !!test,
  };
} };
// хүний дүрс (масштаб харуулах; 1.8 м)
function human(S, hex) { const T = S.T, mk = stdMat(S), g = new T.Group(), m = mk(hex || "#d9622b", 0.7, 0), dk = mk("#22262c", 0.8, 0), sk = mk("#e8c4a0", 0.8, 0);
  const put = (ms, x, y, z, rz = 0) => { ms.position.set(x, y, z); ms.rotation.z = rz; g.add(ms); };
  for (const s of [-1, 1]) { put(new T.Mesh(new T.CylinderGeometry(0.075, 0.07, 0.86, 12), dk), s * 0.1, 0.43, 0); put(new T.Mesh(new T.CylinderGeometry(0.055, 0.05, 0.62, 10), m), s * 0.27, 1.16, 0, s * 0.12); }
  put(new T.Mesh(new T.CylinderGeometry(0.2, 0.17, 0.66, 16), m), 0, 1.19, 0); put(new T.Mesh(new T.SphereGeometry(0.125, 16, 12), sk), 0, 1.68, 0); g.traverse((o) => { if (o.isMesh) o.userData.noPick = true; }); return g; }

/* ======================= m07 — Дэлхий: дотоод бүтэц (газар хөдлөлийн долгионы зондлолт) =======================
   Хурдны загвар — PREM (Dziewonski & Anderson 1981, Phys. Earth Planet. Inter. 25)-ийг хэсэгчлэн шугаман болгож хялбаршуулсан:
   манти v_P 8.0 → 13.7 км/с, v_S 4.45 → 7.26 км/с; гадаад цөм (r = 1221.5–3480 км) v_P 8.06 → 10.36 км/с, v_S = 0 (шингэн); дотоод цөм v_P ≈ 11.0–11.3 км/с.
   Цацрагийг бөмбөрцөг давхаргуудад Снеллийн хуулиар (p = r·sin i / v = тогтмол) мөрдөнө. Шалгалт: P 60°-д 10.2 мин, 90°-д 13.1 мин; S 90°-д 24.2 мин (ажиглалт: 10.1 / 13.0 / 23.9 мин).
   Энэ загварт шууд P ≈ 96°, S ≈ 100° хүртэл хүрнэ (бодит Дэлхийд ≈ 98–103°). Дотоод цөмийг И. Леманн 1936 онд сүүдрийн бүсэд ирдэг сул P долгионоор нээсэн. */
const RE = 6371, RCORE = 3480, RIC = 1221.5;
const PREM = [[0, 8.0, 4.45], [400, 8.9, 4.77], [400.01, 9.13, 4.93], [670, 10.27, 5.57], [670.01, 10.75, 5.95], [2741, 13.68, 7.27], [2891, 13.72, 7.26], [2891.01, 8.06, 0], [5149.5, 10.36, 0], [5149.51, 11.03, 3.5], [6371, 11.26, 3.67]];
const HOMO = [[0, 8.0, 4.45], [670, 10.27, 5.57], [2891, 13.72, 7.26], [6371, 16.5, 8.9]];   // таамаглал: цөмгүй, төв хүртэл чулуун манти
function seisVel(tab, depth, s) { for (let i = 1; i < tab.length; i++) if (depth <= tab[i][0]) { const a = tab[i - 1], b = tab[i], f = (depth - a[0]) / (b[0] - a[0] || 1); return a[s] + (b[s] - a[s]) * f; } return tab[tab.length - 1][s]; }
function seisModel(tab, NS = 320) {
  const dr = RE / NS, vp = new Float32Array(NS), vs = new Float32Array(NS);
  for (let i = 0; i < NS; i++) { const d = (i + 0.5) * dr; vp[i] = seisVel(tab, d, 1); vs[i] = seisVel(tab, d, 2); }
  // i0 — голомтоос гарах өнцөг (босоогоос), ph: 1 = P, 2 = S; keep — замын цэгүүд [r, θ, t …] (уруудах хагас, эргэх цэг хүртэл)
  function ray(i0, ph, keep) {
    const v = ph === 1 ? vp : vs, p = (RE * Math.sin(i0)) / v[0]; let th = 0, t = 0, br = 0; const pts = keep ? [RE, 0, 0] : null;
    for (let i = 0; i < NS; i++) {
      const r1 = RE - i * dr, r2 = r1 - dr, vv = v[i]; if (vv <= 0) return keep ? { dead: true, D: 0, T: 0, br: 0, pts: (pts.push(r1, th, t), pts) } : null;   // S долгион шингэнд шингэнэ
      const s1 = (p * vv) / r1; if (s1 >= 1) { if (keep) pts.push(r1, th, t); break; }                                                       // зааг дээр бүтэн ойлт
      const i1 = Math.asin(s1), c1 = Math.cos(i1), s2 = r2 > 1e-6 ? (p * vv) / r2 : 2; br = r1 <= RIC + 1 ? 2 : r1 <= RCORE + 1 ? 1 : 0;
      if (s2 >= 1) { th += PI / 2 - i1; t += (r1 * c1) / vv; if (keep) pts.push(p * vv, th, t); break; }
      const i2 = Math.asin(s2); th += i2 - i1; t += (r1 * c1 - r2 * Math.cos(i2)) / vv; if (keep && i % 3 === 2) pts.push(r2, th, t);
    }
    return { D: 2 * th, T: 2 * t, br, pts };
  }
  const NRAY = 900, tabs = { 1: [], 2: [] };
  for (const ph of [1, 2]) for (let k = 0; k < NRAY; k++) { const i0 = (0.02 + (89.88 * k) / (NRAY - 1)) * D2R, r = ray(i0, ph, false); tabs[ph].push(r ? [r.D, r.T, r.br, i0] : null); }
  // өгөгдсөн Δ (рад)-д хамгийн түрүүнд ирэх цацраг → {T (с), br (0 манти, 1 гадаад цөм, 2 дотоод цөм), i0} | null
  function arrive(D, ph) { const a = tabs[ph]; let best = null;
    for (let k = 1; k < a.length; k++) { const A = a[k - 1], Q = a[k]; if (!A || !Q || A[2] !== Q[2]) continue;
      for (const m of [0, 1]) { const dA = m ? TAU - A[0] : A[0], dB = m ? TAU - Q[0] : Q[0]; if ((dA - D) * (dB - D) > 0 || dA === dB || Math.abs(dA - dB) > 0.2) continue;
        const f = (D - dA) / (dB - dA), Tt = A[1] + (Q[1] - A[1]) * f; if (!best || Tt < best.T) best = { T: Tt, br: A[2], i0: A[3] + (Q[3] - A[3]) * f }; } }
    return best; }
  return { ray, arrive };
}
const PH_N = ["P", "PKP", "PKIKP"];
MODES.m07 = { title: "Дэлхийн дотоод бүтэц", scene: { unit: 1e6, sky: { mw: 0.5 }, sun: { pos: [9e4, 5e4, 4e4], r: 700 }, ambient: 0.09, nearMax: 0.05, extent: 80, fly: { base: 6, max: 14 }, clock: { show: true, rate: 0 } }, make(S, X) {
  const T = S.T, RU = RE / 1e3, K = tools(S), tv = new T.Vector3(), rnd = SP.rng(3391), MOD = { real: seisModel(PREM), homo: seisModel(HOMO) };
  S.target({ k: "earth", n: "Дэлхийн зүсэлт", pos: [0, 0, 0], r: RU }); S.target({ k: "core", n: "Цөм", pos: [0, 0, 0.3], r: 3.5 }); S.target({ k: "focus", n: "Голомт (Япон, 38.3° х.ө.)", pos: [0, RU, 0.2], r: 1.2 });
  // бөмбөрцгийн арын хагас (бодит зурагтай) + зүсэлтийн нүүр
  const tex = S.tex("earth_day"); tex.offset.x = 142.4 / 360; const tilt = new T.Group(); tilt.rotation.z = (90 - 38.3) * D2R; S.root.add(tilt);
  tilt.add(new T.Mesh(new T.SphereGeometry(RU, 96, 64, PI, PI), new T.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0 })));
  function faceTex(homo) { const N = 512, cv = document.createElement("canvas"); cv.width = cv.height = N; const cx = cv.getContext("2d"), c = N / 2, px = (km) => (km / RE) * (c - 1), rr = SP.rng(homo ? 77 : 78);
    const fill = (r0, r1, c0, c1) => { const g = cx.createRadialGradient(c, c, px(r0), c, c, px(r1)); g.addColorStop(0, c0); g.addColorStop(1, c1); cx.fillStyle = g; cx.beginPath(); cx.arc(c, c, px(r1), 0, TAU); cx.fill(); };
    cx.fillStyle = "#3d342c"; cx.beginPath(); cx.arc(c, c, c - 1, 0, TAU); cx.fill();
    if (homo) fill(0, 6340, "#e0782c", "#8f2f1d"); else { fill(5701, 6340, "#b8502a", "#9c3a20"); fill(RCORE, 5701, "#d9702a", "#a23a1e"); fill(RIC, RCORE, "#ffcf55", "#f08c1e"); fill(0, RIC, "#fff6cf", "#ffe27a"); }
    for (let i = 0; i < 1400; i++) { const a = rr() * TAU, r = Math.sqrt(rr()) * (c - 3); cx.fillStyle = rr() < 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.07)"; cx.beginPath(); cx.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 1 + rr() * 4, 0, TAU); cx.fill(); }
    if (!homo) { cx.strokeStyle = "rgba(20,10,5,.6)"; cx.lineWidth = 1.5; for (const km of [RIC, RCORE, 5701]) { cx.beginPath(); cx.arc(c, c, px(km), 0, TAU); cx.stroke(); } }
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; S.onDispose(() => tx.dispose()); return tx; }
  const fm = { real: new T.MeshBasicMaterial({ map: faceTex(false) }), homo: new T.MeshBasicMaterial({ map: faceTex(true) }) }, face = new T.Mesh(new T.CircleGeometry(RU, 128), fm.real); face.position.z = 0.002; S.root.add(face);
  const lay = [[0.0, -0.25, "Дотоод цөм · хатуу Fe–Ni"], [1.9, -1.55, "Гадаад цөм · шингэн"], [3.4, -2.9, "Доод манти"], [4.55, -3.95, "Дээд манти, царцдас"]].map((q) => S.mark(new T.Vector3(q[0], q[1], 0.05), q[2], { color: "#fff3d6" })), layH = S.mark(new T.Vector3(1.6, -1.6, 0.05), "Таамаглал: төв хүртэл чулуун манти", { color: "#fff3d6" });
  for (let a = 30; a <= 150; a += 30) { const p = new T.Vector3(-Math.sin(a * D2R) * RU * 1.09, Math.cos(a * D2R) * RU * 1.09, 0); S.mark(p, a + "°", { color: "#9fb6d8" }); S.line([[-Math.sin(a * D2R) * RU, Math.cos(a * D2R) * RU, 0.01], [-Math.sin(a * D2R) * RU * 1.04, Math.cos(a * D2R) * RU * 1.04, 0.01]], { color: "#9fb6d8", opacity: 0.9 }); }
  S.mark(new T.Vector3(0, RU * 1.06, 0), "Голомт", { color: "#ff8fa3" });
  const stn = new T.Mesh(new T.ConeGeometry(0.2, 0.55, 16), new T.MeshBasicMaterial({ color: 0xffffff })); stn.geometry.translate(0, 0.275, 0); S.root.add(stn); const sp = new T.Vector3(), mS = S.mark(() => tv.copy(sp).multiplyScalar(1.13), "", { color: "#ffffff" });
  // цацрагийн зам, долгионы фронтын цэгүүд
  const NF = S.lo ? 30 : 44, rays = []; let lineP = null, lineS = null, dots = null;
  const BRC = [[1, 0.82, 0.4], [1, 0.55, 0.2], [1, 0.36, 0.36]], SC = [0.35, 0.78, 0.98];
  function buildRays() { for (const o of [lineP, lineS, dots]) if (o) { o.parent?.remove(o); o.geometry.dispose(); o.material.dispose(); } rays.length = 0;
    const M = MOD[X.p.model] || MOD.real, sP = [], cP = [], sS = [];
    for (const ph of [1, 2]) for (let k = 0; k < NF; k++) { const i0 = (1.2 + 87.6 * Math.pow(k / (NF - 1), 1.15)) * D2R, r = M.ray(i0, ph, true); if (!r) continue;
      const n = r.pts.length / 3, m = r.dead ? n : 2 * n - 1, rr = new Float32Array(m), th = new Float32Array(m), tt = new Float32Array(m), thT = r.pts[(n - 1) * 3 + 1], tT = r.pts[(n - 1) * 3 + 2];
      for (let i = 0; i < n; i++) { rr[i] = r.pts[i * 3] / 1e3; th[i] = r.pts[i * 3 + 1]; tt[i] = r.pts[i * 3 + 2]; if (!r.dead) { rr[m - 1 - i] = rr[i]; th[m - 1 - i] = 2 * thT - th[i]; tt[m - 1 - i] = 2 * tT - tt[i]; } }
      for (const sg of [1, -1]) { rays.push({ ph, br: r.br, rr, th, tt, sg, m, cur: 0 }); const seg = ph === 1 ? sP : sS, c = BRC[r.br];
        for (let i = 1; i < m; i++) { seg.push(sg * rr[i - 1] * Math.sin(th[i - 1]), rr[i - 1] * Math.cos(th[i - 1]), 0.006, sg * rr[i] * Math.sin(th[i]), rr[i] * Math.cos(th[i]), 0.006); if (ph === 1) cP.push(c[0], c[1], c[2], c[0], c[1], c[2]); } } }
    const mkL = (seg, col, color) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(seg, 3)); if (col) g.setAttribute("color", new T.Float32BufferAttribute(col, 3)); const l = new T.LineSegments(g, new T.LineBasicMaterial({ color: color || 0xffffff, vertexColors: !!col, transparent: true, opacity: 0.42, depthWrite: false })); l.renderOrder = 6; l.frustumCulled = false; S.root.add(l); return l; };
    lineP = mkL(sP, cP); lineS = mkL(sS, null, 0x59c7fa);
    const dg = new T.BufferGeometry(), dp = new Float32Array(rays.length * 3), dc = new Float32Array(rays.length * 3); rays.forEach((r, i) => { const c = r.ph === 1 ? BRC[r.br] : SC; dc[i * 3] = c[0]; dc[i * 3 + 1] = c[1]; dc[i * 3 + 2] = c[2]; dp[i * 3 + 1] = RU; dp[i * 3 + 2] = 0.02; });
    dg.setAttribute("position", new T.BufferAttribute(dp, 3)); dg.setAttribute("color", new T.BufferAttribute(dc, 3)); dots = new T.Points(dg, new T.PointsMaterial({ size: S.lo ? 6 : 7, sizeAttenuation: false, vertexColors: true, depthWrite: false, transparent: true })); dots.renderOrder = 8; dots.frustumCulled = false; dots.visible = false; S.root.add(dots);
    const hm = X.p.model === "homo"; face.material = hm ? fm.homo : fm.real; lay.forEach((m) => m.show(!hm)); layH.show(hm); vis(); }
  const vis = () => { if (lineP) { lineP.visible = !!X.p.rays; lineS.visible = !!X.p.rays; } };
  let t = 0, quake = false, arr = { P: null, S: null }, got = { P: false, S: false, row: false }, nShadow = 0, nRow = 0, trK = -1, seen = new Set();
  function updDots() { if (!dots) return; const p = dots.geometry.attributes.position; for (let i = 0; i < rays.length; i++) { const r = rays[i]; if (r.tt[r.cur] > t) r.cur = 0; while (r.cur < r.m - 2 && r.tt[r.cur + 1] < t) r.cur++;
      const a = r.cur, b = a + 1, f = clamp((t - r.tt[a]) / (r.tt[b] - r.tt[a] || 1), 0, 1), rr = r.rr[a] + (r.rr[b] - r.rr[a]) * f, th = r.th[a] + (r.th[b] - r.th[a]) * f; p.setXYZ(i, r.sg * rr * Math.sin(th), rr * Math.cos(th), 0.02); } p.needsUpdate = true; }
  // сейсмографын бичлэг (картын доор)
  const cvS = document.createElement("canvas"); cvS.width = 226; cvS.height = 62; cvS.style.width = "100%"; cvS.style.marginTop = "6px"; cvS.style.borderRadius = "6px";
  function trace() { const cx = cvS.getContext("2d"), W = 226, H = 62, TM = 1680, tp = arr.P ? arr.P.T : 1e9, ts = arr.S ? arr.S.T : 1e9, wk = arr.P && arr.P.br > 0 ? 0.4 : 1; cx.fillStyle = "#0b1422"; cx.fillRect(0, 0, W, H);
    cx.strokeStyle = "rgba(255,255,255,.14)"; cx.lineWidth = 1; cx.beginPath(); for (let mn = 5; mn < 28; mn += 5) { const xx = (mn * 60 / TM) * W; cx.moveTo(xx, 0); cx.lineTo(xx, H); } cx.stroke(); cx.fillStyle = "rgba(255,255,255,.55)"; cx.font = "9px system-ui,sans-serif"; for (let mn = 5; mn < 28; mn += 5) cx.fillText(mn + " мин", (mn * 60 / TM) * W + 2, H - 3);
    cx.strokeStyle = "#7dfc9a"; cx.lineWidth = 1.1; cx.beginPath(); const te = Math.min(quake || got.row ? t : 0, TM);
    for (let q = 0; q <= te; q += 3) { let y = Math.sin(q * 1.7) * 0.5 + Math.sin(q * 0.53 + 1) * 0.5; if (q > tp) y += wk * 9 * Math.exp(-(q - tp) / 110) * Math.sin((q - tp) * 0.9); if (q > ts) y += 20 * Math.exp(-(q - ts) / 190) * Math.sin((q - ts) * 0.45 + 0.6); const xx = (q / TM) * W, yy = H / 2 - 4 - y; if (q === 0) cx.moveTo(xx, yy); else cx.lineTo(xx, yy); } cx.stroke(); }
  const mmss = (s) => Math.floor(s / 60) + " мин " + String(Math.round(s % 60)).padStart(2, "0") + " с";
  function card() { const dl = +X.p.delta; let h = "<h5>Сейсмограф · Δ = " + dl + "°</h5><table>" + row2("Зай (гадаргаар)", fmt.num(dl * D2R * RE, 4) + " км");
    h += row2("P долгион", got.P ? mmss(arr.P.T) + " (" + PH_N[arr.P.br] + ")" : quake || got.row ? (arr.P ? "хүлээж байна…" : "ирээгүй") : "—") + row2("S долгион", got.S ? mmss(arr.S.T) : quake || got.row ? (arr.S ? "хүлээж байна…" : "ирээгүй") : "—");
    if (got.P && got.S) h += row2("S − P", mmss(arr.S.T - arr.P.T)); h += "</table>"; S.card(h); const el = S.V.dom.querySelector(".sgs-card"); if (el) el.append(cvS); trace(); }
  function station() { const dl = clamp(+X.p.delta, 5, 175) * D2R, M = MOD[X.p.model] || MOD.real; sp.set(-Math.sin(dl) * RU, Math.cos(dl) * RU, 0); stn.position.copy(sp); stn.quaternion.setFromUnitVectors(tv.set(0, 1, 0), sp.clone().normalize()); arr = { P: M.arrive(dl, 1), S: M.arrive(dl, 2) }; got.P = got.S = false; mS.set("Станц · Δ = " + X.p.delta + "°"); stn.material.color.set(0xffffff); card(); }
  function rowNow() { const dl = +X.p.delta, P = arr.P, Sq = arr.S, jit = () => (rnd() * 2 - 1) * 1.5, tp = P ? P.T + jit() : null, ts = Sq ? Sq.T + jit() : null, weak = P && P.br > 0 && dl < 143;
    X.row([dl, tp != null ? +(tp / 60).toFixed(2) : "—", ts != null ? +(ts / 60).toFixed(2) : "—", tp != null && ts != null ? +((ts - tp) / 60).toFixed(2) : "—", (P ? PH_N[P.br] + (weak ? " (сул)" : "") : "P алга") + (Sq ? ", S" : ", S алга")]);
    if (tp != null) X.plot(P.br ? 2 : 0, dl, +(tp / 60).toFixed(2)); if (ts != null) X.plot(1, dl, +(ts / 60).toFixed(2)); nRow++; seen.add(dl); if (!Sq && X.p.model !== "homo") { nShadow++; X.step(3); } X.step(2);
    if (seen.size >= 6 && nShadow >= 1) { X.step(4); X.result("<b>Сүүдрийн бүс цөмийг илчилнэ.</b> ≈ 100°-аас цааш S долгион огт ирэхгүй: хөндлөн (S) долгион шингэнээр тардаггүй тул Дэлхийн <b>гадаад цөм шингэн</b>. Шууд P долгион мөн ≈ 100°-д тасарч, цөмөөр хугарсан PKP ≈ 143°-аас цааш л хүчтэй ирнэ — 104°–143°-ын хооронд «сүүдрийн бүс». Сүүдрийн захын цацраг цөмийг шүргэдэг: шулуун гэж тооцвол r ≈ R·cos(Δ/2) ≈ 3 900 км, цацрагийн муруйлтыг тооцвол <b>3 480 км</b>. Сүүдэрт ирдэг сул PKIKP долгион хатуу <b>дотоод цөм</b> (r = 1 220 км) байгааг харуулдаг (И. Леманн, 1936). Аялах хугацааны муруй гүдгэр — гүнд хурд өсдөг тул цацраг нумарч буцаж гадаргад гардаг."); } }
  S.clock.text = () => (quake ? "Газар хөдлөлтөөс хойш " + mmss(t) : got.row ? "Бичлэг дууссан · " + mmss(t) : "Газар хөдлөлт өдөөхөд бэлэн");
  S.nav.distFmt = () => "төвөөс " + fmt.dist(K.cam(tv).length() * 1e6, 3);
  return {
    goal: "Газар хөдлөлийн <b>P ба S долгионы аялах хугацааг</b> дэлхийн янз бүрийн зайд байрлах станцаар хэмжиж, Дэлхийг «рентгенд харна»: шингэн гадаад цөм, хатуу дотоод цөмийг сүүдрийн бүсээр нь өөрөө нээнэ.",
    kit: ["Дэлхийн зүсэлт (PREM загварын давхаргууд)", "Газар хөдлөлийн голомт (Япон, 38.3° х.ө., 142.4° з.у.)", "Шилждэг сейсмограф станц (Δ = 5°–175°)", "Цацрагийн зам ба долгионы фронтын дүрслэл"],
    theory: "<b>P долгион</b> (тууш, шахалтын) хатуу, шингэн аль алинаар тарна; мантид 8–13.7 км/с. <b>S долгион</b> (хөндлөн, шилжилтийн) зөвхөн хатуу биеэр тарна; 4.5–7.3 км/с.<br>Гүн рүү хурд өсдөг тул цацраг <b>Снеллийн хуулиар</b> нумарна: r·sin i / v = тогтмол.<br>Манти–цөмийн зааг (2 891 км гүн) дээр v<sub>P</sub> 13.7-оос 8.1 км/с болж унана → цацраг огцом доош хугарч <b>сүүдрийн бүс</b> үүснэ; S долгион шингэн цөмд шингэнэ.<br>Голомт хүртэлх зайг S − P хугацааны зөрүүгээр олдог: зөрүү их байх тусам хол.",
    safety: "PREM-ийг хэсэгчлэн шугаман болгосон; голомтыг гадарга дээр авсан; ойсон (PcP, PP), хувирсан (SKS) болон дифракцлагдсан долгионыг оруулаагүй. Иймээс сүүдрийн бүсийн зах бодитоос хэдэн градусаар зөрнө (тайлбарыг онолоос үз).",
    steps: ["Станцыг Δ = 30°-д тавьж «Газар хөдлөлт өдөөх» дар; шар (P), цэнхэр (S) фронтыг дага.", "Сейсмографын бичлэгээс P, S-ийн ирсэн хугацааг уншиж хүснэгтэд автоматаар бүртгүүл.", "Станцыг 15°-аар холдуулан 90° хүртэл давтаж аялах хугацааны муруйг зур.", "Δ = 105°–140°-д юу ирж байна вэ? 150°–175°-д S долгион ирэх үү?", "Загварыг «Цөмгүй Дэлхий» болгож сүүдрийн бүс алга болохыг шалга."],
    params: [
      { k: "delta", n: "Станцын өнцгийн зай Δ", u: "°", min: 5, max: 175, step: 1, v: 60 },
      { k: "model", n: "Дэлхийн загвар", opts: [["real", "Бодит (шингэн гадаад цөмтэй)"], ["homo", "Таамаглал: цөмгүй Дэлхий"]], v: "real" },
      { k: "speed", n: "Цагийн хурд", opts: [[240, "4 мин/с"], [120, "2 мин/с"], [600, "10 мин/с"], [30, "30 с/с"]], v: 240 },
      { k: "rays", n: "Цацрагийн зам", bool: true, v: true },
    ],
    actions: [{ k: "quake", n: "Газар хөдлөлт өдөөх", pri: true, icon: "zap" }, { k: "far", n: "Станцыг 15° холдуулах", icon: "arrow" }, { k: "view", n: "Зүсэлтийг бүтнээр харах", icon: "eye" }],
    chart: { x: "Өнцгийн зай Δ, °", y: "Аялах хугацаа, мин", type: "scatter", xr: [0, 180], series: [{ n: "P (мантиар)", c: "#f59e0b" }, { n: "S", c: "#38bdf8" }, { n: "PKP / PKIKP (цөмөөр)", c: "#e11d48" }] },
    cols: ["Δ, °", "t(P), мин", "t(S), мин", "S − P, мин", "Ирсэн долгион"],
    reset() { t = 0; quake = false; got = { P: false, S: false, row: false }; nShadow = nRow = 0; seen = new Set(); buildRays(); station(); S.frame({ center: [0.6, 0, 0], w: 18.5, h: 15.5, dir: [0.52, 0.24, 1] }, 0); },
    onParam(k) { if (k === "model") { buildRays(); station(); t = 0; quake = false; got.row = false; X.step(4); } else if (k === "delta") { station(); if (!quake) got.row = false; } else if (k === "rays") vis(); },
    onAction(k) {
      if (k === "view") { S.goHome(); return; }
      if (k === "far") { let d = +X.p.delta + 15; if (d > 175) d = 15; X.setParam("delta", d); station(); if (!quake) got.row = false; return; }
      t = 0; quake = true; got = { P: false, S: false, row: false }; for (const r of rays) r.cur = 0; if (dots) dots.visible = true; trK = -1; stn.material.color.set(0xffffff); card(); X.step(0);
    },
    tick(dt) {
      if (!quake) return; t += Math.min(dt, 0.5) * (+X.p.speed || 240); updDots(); const tp = arr.P ? arr.P.T : null, ts = arr.S ? arr.S.T : null;
      if (tp != null && !got.P && t >= tp) { got.P = true; stn.material.color.set(0xffd166); card(); X.step(1); }
      if (ts != null && !got.S && t >= ts) { got.S = true; stn.material.color.set(0x59c7fa); card(); }
      if (!got.row && t >= (tp == null && ts == null ? 1500 : Math.max(tp || 0, ts || 0) + 20)) { got.row = true; rowNow(); card(); }
      if (t >= 1680) { quake = false; if (!got.row) { got.row = true; rowNow(); } card(); }
      const kk = Math.floor(t / 12); if (kk !== trK) { trK = kk; trace(); }
    },
    read() { const dl = +X.p.delta; return [["Станцын зай Δ", dl, "°"], ["Гадаргаар", fmt.num(dl * D2R * RE, 4), "км"], ["Хугацаа", quake || got.row ? mmss(t) : "—"], ["P ирсэн", got.P ? mmss(arr.P.T) : "—"], ["S ирсэн", got.S ? mmss(arr.S.T) : "—"], ["Бүртгэсэн станц", seen.size]]; },
    busy: () => quake,
    snap: () => ({ t, quake }), load(s) { if (Number.isFinite(s.t) && s.t >= 0 && s.t < 2000) { t = s.t; quake = !!s.quake; if (dots) dots.visible = quake || t > 0; updDots(); } },
  };
} };

/* ======================= m08 — Дэлхий: соронзон орон (соронзон мандал ба нарны салхи) =======================
   Экваторын гадаргын диполь орон B₀ ≈ 30 000 нТ (IGRF-13, 2020 он), геосоронзон туйл ≈ 80.7° х.ө., 72.7° б.у.
   Соронзон мандлын хил (магнитопауз): нарны салхины динамик даралт = соронзон даралт → r₀ = R⊕·(2B₀² / (μ₀·ρv²))^(1/6) (Чепмен–Ферраро; тайван үед ≈ 10 R⊕).
   Хүчний шугам: диполь + (2r₀, 0, 0) дэх дүрс диполийн нийлбэр орон (хавтгай хилийн сонгодог загвар). Хэлбэр: параболоид (жигүүрт ≈ 1.45·r₀), цохилтын долгион ≈ 1.3·r₀.
   Нарны салхи: тайван үед n ≈ 5 см⁻³, v ≈ 400 км/с, гаригаар хоорондын орон ≈ 5 нТ (NOAA SWPC-ийн дундаж). Геостационар тойрог зам 6.62 R⊕. */
const B0E = 30000, MU0 = 4e-7 * PI, MP = 1.6726e-27;
const magR0 = (v, n) => Math.pow((2 * B0E * 1e-9 * B0E * 1e-9) / (MU0 * MP * n * 1e6 * v * v * 1e6), 1 / 6);
MODES.m08 = { title: "Дэлхийн соронзон орон", scene: { unit: 6.371e6, sky: { mw: 0.5 }, ambient: 0.02, clock: { show: true, rate: 0 } }, make(S, X) {
  const T = S.T, K = tools(S), tv = new T.Vector3(), t2 = new T.Vector3(), t3 = new T.Vector3(), mAx = new T.Vector3(0, 1, 0), bb = [0, 0, 0], m4 = new T.Matrix4(), Yv = new T.Vector3(0, 1, 0), rnd = SP.rng(6113), mk = stdMat(S);
  const earth = S.planet("earth", { r: 1 }), sun = S.star({ k: "sun", n: "Нар", r: 109.2, pos: [23455, 0, 0], temp: 5772 });
  const FG = new T.Group(), DA = new T.Group(); S.root.add(FG, DA);
  const NLON = S.lo ? 8 : 12, LATS = [56, 62, 66.5, 70, 73.5, 77, 81], MAXS = 380, NLINE = LATS.length * NLON + 3 * NLON, fbuf = new Float32Array(NLINE * MAXS * 6), fgeo = new T.BufferGeometry(); fgeo.setAttribute("position", new T.BufferAttribute(fbuf, 3));
  const fl = new T.LineSegments(fgeo, new T.LineBasicMaterial({ color: 0x6fd0ff, transparent: true, opacity: 0.5, depthWrite: false })); fl.frustumCulled = false; fl.renderOrder = 6; FG.add(fl);
  function Bf(x, y, z, r0) { let r2 = x * x + y * y + z * z, k = 1 / (r2 * r2 * Math.sqrt(r2)); bb[0] = 3 * y * x * k; bb[1] = (3 * y * y - r2) * k; bb[2] = 3 * y * z * k; const xi = x - 2 * r0; r2 = xi * xi + y * y + z * z; k = 1 / (r2 * r2 * Math.sqrt(r2)); bb[0] += 3 * y * xi * k; bb[1] += (3 * y * y - r2) * k; bb[2] += 3 * y * z * k; const l = Math.hypot(bb[0], bb[1], bb[2]) || 1; bb[0] /= l; bb[1] /= l; bb[2] /= l; }
  const stretch = (x) => (x < -2 ? -2 + (x + 2) * (1 + 0.09 * (-x - 2)) : x);   // шөнийн талын «сүүл»-ийг чанарын хувьд сунгана
  function fieldLines() { const r0 = R0(); let o = 0;
    const tr = (la, lo, sg) => { let x = Math.cos(la) * Math.cos(lo) * 1.02, y = sg * Math.sin(la) * 1.02, z = Math.cos(la) * Math.sin(lo) * 1.02;
      for (let i = 0; i < MAXS; i++) { const r = Math.hypot(x, y, z), h = 0.07 * clamp(r, 1, 7) * sg; Bf(x, y, z, r0); const mx = x + bb[0] * h * 0.5, my = y + bb[1] * h * 0.5, mz = z + bb[2] * h * 0.5; Bf(mx, my, mz, r0); const nx = x + bb[0] * h, ny = y + bb[1] * h, nz = z + bb[2] * h;
        const rn = Math.hypot(nx, ny, nz), rho2 = ny * ny + nz * nz; if (rn > 27 || nx > r0 - rho2 / (2.1 * r0) - 0.12) break;
        fbuf[o++] = stretch(x); fbuf[o++] = y; fbuf[o++] = z; fbuf[o++] = stretch(nx); fbuf[o++] = ny; fbuf[o++] = nz; x = nx; y = ny; z = nz; if (rn < 1.0 && i > 3) break; } };
    for (const la of LATS) for (let j = 0; j < NLON; j++) tr(la * D2R, ((j + 0.5) / NLON) * TAU, 1);
    for (const la of [77, 81, 73.5]) for (let j = 0; j < NLON; j++) tr(la * D2R, ((j + 0.5) / NLON) * TAU, -1);
    fgeo.attributes.position.needsUpdate = true; fgeo.setDrawRange(0, o / 3); }
  // магнитопауз (параболоид) ба цохилтын долгион — r₀-оор масштаблагдана
  const MPG = new T.Group(); S.root.add(MPG);
  { const seg = [], bs = [], par = (rho, a, c, x0, out) => out.push(x0 - (rho * rho) / c, rho * Math.cos(a), rho * Math.sin(a));
    for (let j = 0; j < 16; j++) { const a = (j / 16) * TAU; for (let i = 0; i < 30; i++) { const q = []; par((i / 30) * 3.1, a, 2.1, 1, q); par(((i + 1) / 30) * 3.1, a, 2.1, 1, q); seg.push(q.slice(0, 3), q.slice(3)); } }
    for (const rho of [0.7, 1.4, 2.1, 2.8]) for (let j = 0; j < 48; j++) { const q = []; par(rho, (j / 48) * TAU, 2.1, 1, q); par(rho, ((j + 1) / 48) * TAU, 2.1, 1, q); seg.push(q.slice(0, 3), q.slice(3)); }
    for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU; for (let i = 0; i < 30; i++) { const q = []; par((i / 30) * 3.9, a, 2.9, 1.3, q); par(((i + 1) / 30) * 3.9, a, 2.9, 1.3, q); bs.push(q.slice(0, 3), q.slice(3)); } }
    S.line(seg, { color: "#ffb454", opacity: 0.3, segments: true, parent: MPG }); S.line(bs, { color: "#ff7a7a", opacity: 0.22, segments: true, parent: MPG }); }
  // нарны салхины бөөмс (шэйдэрт хилийг тойрч урсана)
  const NW = S.lo ? 1500 : 5200, wseed = new Float32Array(NW * 3); for (let i = 0; i < NW; i++) { const a = rnd() * TAU, r = 26 * Math.sqrt(rnd()); wseed[i * 3] = r * Math.cos(a); wseed[i * 3 + 1] = r * Math.sin(a); wseed[i * 3 + 2] = rnd(); }
  const wg = new T.BufferGeometry(); wg.setAttribute("position", new T.BufferAttribute(new Float32Array(NW * 3), 3)); wg.setAttribute("aSeed", new T.BufferAttribute(wseed, 3));
  const wu = { uT: { value: 0 }, uR0: { value: 10 }, uPx: { value: 2.4 } };
  const wind = new T.Points(wg, new T.ShaderMaterial({ uniforms: wu, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: "attribute vec3 aSeed; uniform float uT; uniform float uR0; uniform float uPx; varying float vA;\nvoid main(){ float x = 34.0 - mod(aSeed.z * 84.0 + uT, 84.0); float rho0 = length(aSeed.xy); float rm = x < uR0 ? sqrt(max(2.1 * uR0 * (uR0 - x), 0.0)) * 1.06 : 0.0; float rho = sqrt(rho0 * rho0 + rm * rm); vec2 d = rho0 > 1e-4 ? aSeed.xy / rho0 : vec2(1.0, 0.0);\n  vec4 mv = modelViewMatrix * vec4(x, d * rho, 1.0); vA = smoothstep(-50.0, -38.0, x) * (1.0 - smoothstep(28.0, 34.0, x)) * (0.55 + 0.45 * (1.0 - smoothstep(uR0 * 0.6, uR0 * 1.6, x)) * step(x, uR0 * 1.3)); gl_PointSize = uPx; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying float vA; void main(){ vec2 q = gl_PointCoord - 0.5; float a = exp(-dot(q, q) * 7.0) * vA; gl_FragColor = vec4(vec3(1.0, 0.62, 0.22) * a * 1.5, 1.0);" + SP.GLSL.END + "}" }));
  wind.frustumCulled = false; wind.renderOrder = 6; wind.onBeforeRender = (r) => { wu.uPx.value = (S.lo ? 2.8 : 3.2) * r.getPixelRatio(); }; S.root.add(wind);
  // туйлын туяаны цагираг (диполийн тэнхлэгийн хүрээнд), геостационар тойрог зам
  const ovN = S.circle(1, { color: "#5dffa0", opacity: 0.95, parent: DA, n: 96 }), ovS = S.circle(1, { color: "#5dffa0", opacity: 0.95, parent: DA, n: 96 });
  S.circle(6.62, { color: "#c4b5fd", opacity: 0.6, parent: earth.tiltG, n: 160 }); const pGeo = new T.Vector3(), pAur = new T.Vector3();
  S.mark(() => (earth.dist < 36 ? pGeo : null), "Геостационар тойрог зам · 6.6 R⊕", { color: "#c4b5fd" }); const mMP = S.mark(() => tv.set(R0() * 0.55, R0() * 1.12, 0), "", { color: "#ffb454" }); S.mark(() => tv.set(R0() * 1.3 + 0.5, -R0() * 0.9, 0), "Цохилтын долгион", { color: "#ff9a9a" }); S.mark(() => tv.set(19, 8.5, 0), "← Нарны салхи", { color: "#ffe0a0" });
  const mAur = S.mark(() => (earth.dist < 9 ? K.front(pAur, earth) : null), "", { color: "#5dffa0" });
  const sat = new T.Group(); { const b = new T.Mesh(new T.BoxGeometry(0.34, 0.34, 0.34), mk("#c9963a", 0.5, 0.3)); sat.add(b); for (const s of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(0.7, 0.02, 0.3), mk("#1d3a8a", 0.4, 0.3)); p.position.z = s * 0.55; sat.add(p); } const bm = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.9, 8), mk("#d0d4da", 0.5, 0.4)); bm.position.y = 0.6; sat.add(bm); const hd = new T.Mesh(new T.SphereGeometry(0.07, 12, 8), mk("#e11d48", 0.5, 0.1)); hd.position.y = 1.05; sat.add(hd); S.root.add(sat); }
  const mSat = S.mark(() => tv.copy(sat.position).setY(-1.9), "", { color: "#ffffff" }); S.target({ k: "sat", n: "Соронзон хэмжигч хиймэл дагуул", pos: sat.position, r: 1 });
  let storm = false, scan = null, rot = 0, lastScan = null, done = [], rmeas = 0;
  const vv = () => clamp(+X.p.v || 400, 200, 1200), nn = () => clamp(+X.p.n || 5, 0.5, 80), R0 = () => magR0(vv(), nn()), pd = () => MP * nn() * 1e6 * vv() * vv() * 1e6 * 1e9;   // нПа
  const hash = (q) => { const s = Math.sin(q * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  function Bat(d) { const r0 = R0(); if (d < r0) return B0E * (1 / (d * d * d) + 1 / Math.pow(2 * r0 - d, 3)) * (1 + (hash(d * 7.3) - 0.5) * 0.03); return (d < 1.3 * r0 ? 21 : 5) * (0.8 + 0.4 * hash(d * 3.1 + vv())); }
  const aurLat = () => Math.acos(Math.sqrt(1 / Math.max(1.05, 0.62 * R0()))) * R2D;
  function apply() { const r0 = R0(), al = aurLat() * D2R; wu.uR0.value = r0; MPG.scale.setScalar(r0); fieldLines(); fl.visible = !!X.p.lines; wind.visible = !!X.p.wind; wind.geometry.setDrawRange(0, Math.round(NW * clamp(0.22 + nn() / 26, 0.22, 1)));
    for (const [o, s] of [[ovN, 1], [ovS, -1]]) { o.scale.set(Math.cos(al) * 1.012, 1, Math.cos(al) * 1.012); o.position.y = s * Math.sin(al) * 1.012; }
    mMP.set("Соронзон мандлын хил (магнитопауз)"); mAur.set("Туйлын туяаны цагираг ≈ " + aurLat().toFixed(0) + "°"); probe(); }
  function probe() { const d = scan ? scan.d : clamp(+X.p.d || 8, 2, 20); sat.position.set(d, 0, 0); mSat.set("B = " + fmt.num(Bat(d), 3) + " нТ · " + d.toFixed(2) + " R⊕"); S.V.wake(); }
  function frameUpd() { // диполийн тэнхлэг (эргэлттэй хамт хэлбэлзэнэ) → GSM маягийн хүрээ: X — Нар руу
    P3(mAx, 80.7 * D2R, -72.7 * D2R).applyAxisAngle(Yv, rot).applyQuaternion(earth.tiltG.quaternion); DA.quaternion.setFromUnitVectors(Yv, mAx);
    t2.set(0, mAx.y, mAx.z).normalize(); t3.set(1, 0, 0).cross(t2); m4.makeBasis(tv.set(1, 0, 0), t2, t3); FG.quaternion.setFromRotationMatrix(m4);
    pGeo.set(-4.7, 0, 4.7).applyQuaternion(earth.tiltG.quaternion).multiplyScalar(1.04); const al = aurLat() * D2R; pAur.set(0, Math.sin(al), Math.cos(al)).multiplyScalar(1.03).applyQuaternion(DA.quaternion); }
  function endScan() { const r0 = R0(), pts = scan.pts; let rm = 0, bin = 0; for (let i = 1; i < pts.length; i++) if (pts[i][0] > 3 && pts[i][1] < 0.5 * pts[i - 1][1]) { rm = (pts[i][0] + pts[i - 1][0]) / 2; bin = pts[i - 1][1]; break; }
    rmeas = rm; lastScan = pts; scan = null; X.setParam("d", 8); probe(); if (!rm) { X.note("Хил 20 R⊕-ээс цааш байна — салхины даралтыг нэмэгдүүл."); return; }
    X.row([Math.round(vv()), +nn().toFixed(1), +pd().toFixed(2), +rm.toFixed(2), +bin.toFixed(0), +aurLat().toFixed(1), rm < 6.62 ? "хилийн гадна (хамгаалалтгүй)" : "хамгаалалт дотор"]); done.push(+pd().toFixed(2)); X.step(2);
    if (new Set(done).size >= 3) { X.step(4); X.result("<b>Соронзон бамбай:</b> диполь орон зайн кубээр суларна (B ∝ 1/r³), харин Нар талдаа нарны салхинд шахагдаж хилийн дотор талд ≈ 2 дахин хүчтэй болоод <b>огцом тасарна</b> — энэ бол магнитопауз. Түүний зай салхины динамик даралтаас сул хамаарна: r₀ ∝ P<sup>−1/6</sup> — даралт 20 дахин өсөхөд хил ердөө 1.65 дахин ойртоно (10 → 6 R⊕). Хүчтэй шуурганы үед хил <b>геостационар тойрог зам (6.6 R⊕)</b>-ын дотор орж холбооны хиймэл дагуулууд нарны салхинд шууд өртөнө, туйлын туяаны цагираг экватор руу (≈ 59° хүртэл) шилжинэ. Соронзон оронгүй Ангараг дээр нарны салхи агаар мандлыг нь тэрбум жилийн турш хуулж сийрэгжүүлсэн."); } }
  S.clock.text = () => (storm ? "Соронзон шуурга" : "Нарны салхи") + " · v = " + Math.round(vv()) + " км/с · n = " + nn().toFixed(0) + " см⁻³ · P = " + pd().toFixed(2) + " нПа";
  S.nav.distFmt = () => "Дэлхийн төвөөс " + fmt.num(K.cam(tv).length(), 3) + " R⊕";
  return {
    goal: "Дэлхийн соронзон орон нарны салхитай хэрхэн тулгардгийг судална: соронзон хэмжигч хиймэл дагуулаар Нар руу чиглэн <b>B(r)-ийг хэмжиж соронзон мандлын хилийг</b> олно. Нарны шуурганы үед хил хаана хүрч, хиймэл дагуул, туйлын туяанд юу тохиолдохыг тогтооно.",
    kit: ["Дэлхий ба диполь соронзон орны хүчний шугам (диполь + дүрс диполь)", "Нарны салхины бөөмсийн урсгал (хурд, нягт өөрчлөгдөнө)", "Соронзон хэмжигчтэй хиймэл дагуул (2–20 R⊕)", "Геостационар тойрог зам, туйлын туяаны цагираг"],
    theory: "<b>Диполь орон:</b> экваторын хавтгайд B(r) = B₀·(R⊕/r)³, B₀ ≈ 30 000 нТ.<br><b>Нарны салхины динамик даралт:</b> P = ρ·v² = n·m<sub>p</sub>·v² (тайван үед ≈ 1.3 нПа).<br><b>Хил (магнитопауз)</b> дээр даралтууд тэнцэнэ: (2B)² / (2μ₀) = P → r₀ = R⊕·(2B₀² / (μ₀·P))<sup>1/6</sup> ≈ 10 R⊕.<br>Хилийн гадна — цохилтын долгионд халсан үймээнт сийвэн (≈ 20 нТ), цаана нь гаригаар хоорондын орон (≈ 5 нТ).<br><b>Туйлын туяа:</b> хамгийн гадна талын битүү хүчний шугамын ул L ≈ 0.6·r₀: cos²Λ = 1/L → Λ ≈ 66°.",
    safety: "Хүчний шугамыг хавтгай хилийн (диполь + дүрс диполь) загвараар тооцож, шөнийн талын «сүүл»-ийг чанарын хувьд сунгаж зурсан. Диполийн тэнхлэгийн Нар руу хазайх нөлөө, гаригаар хоорондын орны чиглэл (B<sub>z</sub>)-ийг тооцоогүй. Дагуул ба бөөмсийг томруулсан.",
    steps: ["Хүчний шугамыг ажигла: Нар талдаа шахагдсан, шөнийн талдаа сунасан. Соронзон мандлын дотуур нис.", "«Хилийг хайх» товчоор дагуулыг 2-оос 20 R⊕ хүртэл явуулж B(r) графикийг зур — B огцом унах цэг нь хил.", "Салхины хурд, нягтыг өөрчилж (эсвэл «Соронзон шуурга») хэмжилтийг давт.", "Хил геостационар тойрог замаас (6.6 R⊕) дотогш орох нөхцөлийг ол.", "3-аас дээш хэмжилтээр r₀ даралтаас хэрхэн хамаарахыг дүгнэ."],
    params: [
      { k: "v", n: "Нарны салхины хурд v", u: "км/с", min: 250, max: 900, step: 10, v: 400 },
      { k: "n", n: "Протоны нягт n", u: "см⁻³", min: 1, max: 40, step: 1, v: 5 },
      { k: "d", n: "Дагуулын зай (Нар руу)", u: "R⊕", min: 2, max: 20, step: 0.25, v: 8 },
      { k: "lines", n: "Хүчний шугам", bool: true, v: true },
      { k: "wind", n: "Нарны салхины бөөмс", bool: true, v: true },
    ],
    actions: [{ k: "scan", n: "Хилийг хайх (B-г сканнердах)", pri: true, icon: "timer" }, { k: "storm", n: "Соронзон шуурга / тайван салхи", icon: "zap" }, { k: "home", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "Дэлхийн төвөөс r, R⊕", y: "B, нТ", type: "line", logy: true, series: [{ n: "Хэмжсэн B(r)", c: "#e11d48" }, { n: "Цэвэр диполь B₀/r³", c: "#94a3b8" }, { n: "Өмнөх хэмжилт", c: "#f59e0b" }] },
    cols: ["v, км/с", "n, см⁻³", "P, нПа", "Хил r₀, R⊕", "Хилийн дотор B, нТ", "Туйлын туяа Λ, °", "Геостационар дагуул"],
    reset() { storm = false; scan = null; rot = 0; lastScan = null; done = []; rmeas = 0; frameUpd(); apply(); const ref = []; for (let d = 2; d <= 20; d += 0.5) ref.push([d, +(B0E / (d * d * d)).toFixed(1)]); X.plotSet(1, ref); S.frame({ center: [-4, 0, 0], w: 50, h: 28, dir: [-0.2, 0.28, 1] }, 0); },
    onParam(k) { if (k === "d") { if (!scan) probe(); X.step(1); return; } apply(); if (k === "v" || k === "n") X.step(2); },
    onAction(k) {
      if (k === "home") { S.goHome(); return; }
      if (k === "storm") { storm = !storm; X.setParam("v", storm ? 800 : 400); X.setParam("n", storm ? 25 : 5); apply(); X.step(3); return; }
      if (scan) return; if (lastScan) X.plotSet(2, lastScan); scan = { d: 2, pts: [], next: 2 }; X.plotSet(0, []); X.step(1);
    },
    tick(dt) {
      const h = Math.min(dt, 0.5); rot += h * (TAU / 90); earth.spin(rot); frameUpd(); wu.uT.value += h * (vv() / 400) * 7;
      if (scan) { scan.d = Math.min(20, scan.d + h * 2.6); while (scan.next <= scan.d + 1e-9) { scan.pts.push([scan.next, +Bat(scan.next).toFixed(1)]); scan.next += 0.25; } X.plotSet(0, scan.pts); probe(); if (scan.d >= 20) endScan(); }
    },
    read() { const d = scan ? scan.d : clamp(+X.p.d || 8, 2, 20); return [["Динамик даралт P", pd().toFixed(2), "нПа"], ["Дагуулын зай", d.toFixed(2), "R⊕"], ["Хэмжсэн B", fmt.num(Bat(d), 3), "нТ"], ["Диполь B₀/r³", fmt.num(B0E / (d * d * d), 3), "нТ"], ["Хил (хэмжсэн)", rmeas ? rmeas.toFixed(2) : "—", "R⊕"], ["Туйлын туяа Λ", aurLat().toFixed(1), "°"]]; },
    busy: () => !!scan,
    snap: () => ({ storm, rot }), load(s) { storm = !!s.storm; if (Number.isFinite(s.rot)) rot = s.rot % TAU; apply(); },
  };
} };

/* ======================= m09 — Дэлхий: эргэлт (Фукогийн савлуур) =======================
   Одны хоног 86 164.1 с → Ω = 7.2921×10⁻⁵ рад/с = 15.041°/цаг. Савлуурын хавтгайн эргэлт: ω = Ω·sin φ (Л. Фуко, Парисын Пантеон, 1851: l = 67 м, 28 кг).
   Энд l = 28 м, T = 2π√(l/g) = 10.6 с. Бага далайцын шийд: хавтгай газартай харьцуулахад −Ω·sin φ хурдаар (хойд хагаст цагийн зүүний дагуу) эргэнэ. */
const OMEGA_E = TAU / 86164.1;
const F_LAT = [[47.92, "Улаанбаатар (47.9° х.ө.)"], [90, "Хойд туйл (90°)"], [48.85, "Парис, Пантеон (48.9° х.ө.)"], [30.04, "Каир (30.0° х.ө.)"], [0, "Экватор — Кито (0°)"], [-33.87, "Сидней (33.9° ө.ө.)"], [-90, "Өмнөд туйл (−90°)"]];
MODES.m09 = { title: "Дэлхийн эргэлт", scene: { unit: 1, hardware: true, sky: { mw: 0.55 }, far: 9000, fly: { max: 14 }, env: 0.4 }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, mk = stdMat(S), LP = 28, HP = 29, AMP = 3.6, NPEG = 72, tv = new T.Vector3(), bob = new T.Vector3(), Yv = new T.Vector3(0, 1, 0), q1 = new T.Quaternion(), q2 = new T.Quaternion(), pole = new T.Vector3(), cel = new T.Vector3(...SP.eq2three(0, PI / 2)), rnd = SP.rng(1851);
  hwGround(S, { R: 3200, c1: "#1a222e", c2: "#2b3644", fog: "#141c2e", fogD: 1400, y: -0.32 }); hwDome(S, { R: 3600, hor: "#31486e", top: "#070b18", opacity: 0.5 });
  const sd = hwSunDir(S); sd.set(-0.35, 0.72, 0.6); if (sd.dl) { sd.dl.color.set("#dfe8ff"); sd.dl.intensity = 2.3; }
  const stone = mk("#d6d0c2", 0.75, 0), brass = mk("#c9a03a", 0.3, 0.75), steel = mk("#8d939b", 0.45, 0.6), red = mk("#c0392b", 0.6, 0.05);
  const plat = new T.Mesh(new T.CylinderGeometry(5.4, 5.6, 0.3, 72), stone); plat.position.y = -0.15; R.add(plat);
  const ringM = new T.Mesh(new T.TorusGeometry(4.45, 0.035, 8, 96), brass); ringM.rotation.x = PI / 2; ringM.position.y = 0.02; R.add(ringM);
  { const tg = new T.BoxGeometry(0.03, 0.012, 0.3), tm = new T.InstancedMesh(tg, mk("#2b2f36", 0.7, 0), 72), m = new T.Matrix4(), e = new T.Euler(), qq = new T.Quaternion(), sc = new T.Vector3(1, 1, 1);
    for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU, rr = i % 6 === 0 ? 4.72 : 4.62; sc.set(i % 6 === 0 ? 1.8 : 1, 1, i % 6 === 0 ? 1.7 : 1); tm.setMatrixAt(i, m.compose(tv.set(Math.sin(a) * rr, 0.008, -Math.cos(a) * rr), qq.setFromEuler(e.set(0, -a, 0)), sc)); } tm.instanceMatrix.needsUpdate = true; R.add(tm); }
  for (const [tx, x, z] of [["Х (хойд)", 0, -6.1], ["З (зүүн)", 6.1, 0], ["Ө (өмнөд)", 0, 6.1], ["Б (баруун)", -6.1, 0]]) S.mark(new T.Vector3(x, 0.5, z), tx, { color: "#cfe1ff" });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + PI / 6, b0 = new T.Vector3(Math.cos(a) * 7.2, -0.3, Math.sin(a) * 7.2), top = new T.Vector3(0, HP + 0.5, 0), d = top.clone().sub(b0), leg = new T.Mesh(new T.CylinderGeometry(0.1, 0.16, d.length(), 12), steel); leg.position.copy(b0).add(top).multiplyScalar(0.5); leg.quaternion.setFromUnitVectors(Yv, d.normalize()); R.add(leg);
    const ft = new T.Mesh(new T.CylinderGeometry(0.45, 0.5, 0.12, 20), mk("#3a3f47", 0.7, 0.2)); ft.position.set(b0.x, -0.24, b0.z); R.add(ft); }
  const cap = new T.Mesh(new T.CylinderGeometry(0.35, 0.45, 0.7, 20), steel); cap.position.y = HP + 0.45; R.add(cap); const piv = new T.Mesh(new T.SphereGeometry(0.09, 16, 12), brass); piv.position.y = HP; R.add(piv);
  const wire = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 1, 6), mk("#dfe3e8", 0.3, 0.8)); R.add(wire);
  const bobG = new T.Group(); { const b = new T.Mesh(new T.SphereGeometry(0.24, 28, 20), brass); bobG.add(b); const sp = new T.Mesh(new T.ConeGeometry(0.05, 0.32, 12), brass); sp.rotation.x = PI; sp.position.y = -0.38; bobG.add(sp); const col = new T.Mesh(new T.CylinderGeometry(0.05, 0.08, 0.16, 12), steel); col.position.y = 0.28; bobG.add(col); R.add(bobG); }
  const line0 = new T.Mesh(new T.BoxGeometry(0.05, 0.012, AMP * 2 + 1.2), mk("#c9a03a", 0.5, 0.3)); line0.position.y = 0.008; R.add(line0);
  const line1 = new T.Mesh(new T.BoxGeometry(0.05, 0.014, AMP * 2 + 1.2), new T.MeshBasicMaterial({ color: 0xe11d48 })); line1.position.y = 0.012; R.add(line1);
  const pegGeo = new T.CylinderGeometry(0.035, 0.045, 0.78, 10); pegGeo.translate(0, 0.39, 0); const pegs = new T.InstancedMesh(pegGeo, mk("#f4f1ea", 0.6, 0), NPEG), pm = new T.Matrix4(), pq = new T.Quaternion(), ps = new T.Vector3(1, 1, 1), down = new Uint8Array(NPEG); pegs.frustumCulled = false; R.add(pegs);
  const hu = human(S, "#2563eb"); hu.position.set(-4.3, 0, 2.6); hu.rotation.y = 1.0; R.add(hu);
  function pegSet(i, fallen) { const a = (i / NPEG) * TAU, x = Math.sin(a) * AMP, z = -Math.cos(a) * AMP; if (fallen) pq.setFromAxisAngle(tv.set(-Math.cos(a), 0, -Math.sin(a)), 1.45); else pq.identity(); pegs.setMatrixAt(i, pm.compose(tv.set(x, 0, z), pq, ps)); }
  const mPole = S.mark(() => tv.copy(pole).multiplyScalar(2600), "", { color: "#fde68a" }), mAng = S.mark(() => tv.set(Math.sin(psi) * (AMP + 1.2), 0.7, -Math.cos(psi) * (AMP + 1.2)), "", { color: "#ff8fa3" }); S.mark(new T.Vector3(0, HP + 1.6, 0), "Бэхэлгээ · l = 28 м", { color: "#cfe1ff" });
  S.target({ k: "bob", n: "Савлуурын ачаа", pos: [0, 1.2, 0], r: 2.5 }); S.target({ k: "top", n: "Бэхэлгээ (29 м)", pos: [0, HP, 0], r: 2 });
  let t = 0, psi = 0, ph = 0, lat = 47.92, top = false, nFall = 0, done = new Map(), lastPeg = -1;
  const latOf = () => (F_LAT.some((q) => q[0] === +X.p.lat) ? +X.p.lat : 47.92), rate = () => OMEGA_E * Math.sin(lat * D2R);
  function sky() { const la = lat * D2R; if (lat >= 0) pole.set(0, Math.sin(la), -Math.cos(la)); else pole.set(0, Math.sin(-la), Math.cos(la)); // харагдах тэнгэрийн туйл: хойд хагаст хойд зүгт, өмнөд хагаст өмнөд зүгт
    q1.setFromUnitVectors(cel, tv.set(0, Math.sin(la), -Math.cos(la))); q2.setFromAxisAngle(tv, -OMEGA_E * t); S.sky.group.quaternion.copy(q2).multiply(q1); mPole.set(lat >= 0 ? "Хойд тэнгэрийн туйл (Алтан гадас)" : "Өмнөд тэнгэрийн туйл"); }
  function pegsUpd(force) { const dg = Math.abs(psi) * R2D, k = Math.floor(dg / 5); if (!force && k === lastPeg) return; lastPeg = k; nFall = 0;
    for (let i = 0; i < NPEG; i++) { const a = i * 5, sw = psi >= 0 ? a % 180 : (360 - a) % 180, f = sw <= dg + 0.01 || dg >= 180 ? 1 : 0; if (f) nFall++; if (force || down[i] !== f) { down[i] = f; pegSet(i, !!f); } } pegs.instanceMatrix.needsUpdate = true; }
  function pose() { const sw = AMP * Math.cos(ph), bx = Math.sin(psi) * sw, bz = -Math.cos(psi) * sw, by = HP - Math.sqrt(LP * LP - sw * sw); bob.set(bx, by, bz); bobG.position.copy(bob); tv.set(bx, by - HP, bz); const len = tv.length(); wire.scale.set(1, len, 1); wire.position.set(bx / 2, (by + HP) / 2, bz / 2); wire.quaternion.setFromUnitVectors(Yv, tv.divideScalar(len)); bobG.quaternion.setFromUnitVectors(Yv, tv.negate());
    line1.rotation.y = -psi; mAng.set("Хавтгай " + (Math.abs(psi) * R2D).toFixed(1) + "° эргэв"); }
  function restart() { t = 0; psi = 0; ph = 0; lat = latOf(); lastPeg = -1; down.fill(0); pegsUpd(true); pose(); sky(); card(); }
  const hms = (s) => Math.floor(s / 3600) + " ц " + String(Math.floor((s % 3600) / 60)).padStart(2, "0") + " мин";
  function card() { const r = rate() * R2D * 3600; S.card("<h5>" + esc((F_LAT.find((q) => q[0] === lat) || F_LAT[0])[1]) + "</h5><table>" + row2("Өргөрөг φ", latTxt(lat)) + row2("sin φ", Math.sin(lat * D2R).toFixed(3)) + row2("Савлах үе", "10.6 с") + row2("Эргэх чиглэл", Math.abs(r) < 1e-6 ? "эргэхгүй" : r > 0 ? "цагийн зүүний дагуу" : "цагийн зүүний эсрэг") + "</table><small>Унасан шон: " + nFall + " / " + NPEG + "</small>"); }
  const view = (sec) => (top ? S.view({ pos: [0, 21, 0.4], target: [0, 0, 0] }, sec) : S.frame({ center: [0, 2.9, 0], w: 15.5, h: 9.5, dir: [0.5, 0.34, 1] }, sec));
  S.clock.text = () => "Өнгөрсөн " + hms(t) + " · хавтгай " + (Math.abs(psi) * R2D).toFixed(1) + "° эргэв";
  return {
    goal: "<b>Фукогийн савлуур</b>-аар Дэлхий эргэдгийг шууд харж, савлуурын хавтгайн эргэх хурдыг өөр өөр өргөрөгт хэмжинэ. Хурд нь sin φ-ээс шугаман хамаарахыг графикаар тогтоож, налуугаас Дэлхийн эргэх үеийг (одны хоног) тооцно.",
    kit: ["28 м урт утастай гуулин савлуур (үе 10.6 с), гурван хөлт цамхаг", "Градусын хуваарьтай тавцан, 5° тутамд босгосон 72 шон", "Секунд хэмжигч, өнцөг хэмжигч", "Одот тэнгэр (тэнгэрийн туйл өргөрөгтэй тэнцүү өндөрт)"],
    theory: "Савлуурын хавтгай инерцийн (одтой холбоотой) орон зайд чиглэлээ хадгална; доор нь <b>Дэлхий эргэнэ</b>.<br>Туйл дээр хавтгай одод шиг 23 ц 56 мин-д бүтэн эргэнэ. φ өргөрөгт босоо тэнхлэгийг тойрсон эргэлт нь Ω-ийн босоо байгуулагч: <b>ω = Ω·sin φ</b>, Ω = 15.04°/цаг.<br>Бүтэн эргэх хугацаа T = 23.93 ц / sin φ: Улаанбаатарт ≈ 32.2 ц, Парист ≈ 31.8 ц, экваторт эргэхгүй. Өмнөд хагаст эсрэг зүгт эргэнэ.<br>Эргэлтийн хурд савлуурын урт, жингээс үл хамаарна (урт нь зөвхөн савлах үеийг тодорхойлно: T = 2π√(l/g)).",
    safety: "Хурдасгасан горимд савлалтыг бодит хэмнэлээр нь үзүүлж, хавтгайн эргэлтийг л хурдасгана. Агаарын эсэргүүцэл, бэхэлгээний гажиг, эллипс хэлбэрийн савлалтыг тооцоогүй (бодит савлуурыг цахилгаан соронзоор тэтгэдэг). Тавцан бүрэнхий үед гэрэлтүүлэгтэй.",
    steps: ["Савлуур хойд–өмнөд чиглэлд (шар шугам) савлаж эхэлнэ. Улаан шугам (одоогийн хавтгай) хэрхэн хазайж, шонгуудыг унагаж байгааг ажигла.", "Хэдэн цаг өнгөрсний дараа «Бүртгэх» дарж эргэсэн өнцөг, хурдыг хүснэгтэд оруул.", "Өргөргийг Хойд туйл, Каир, экватор, Сидней болгож тус бүрд хэмжилтийг давт.", "Дээрээс харж одод ба хавтгайн эргэлтийг туйл дээр харьцуул.", "Графикийн шулууны налуугаас Ω-г олж, 360° / Ω = Дэлхийн эргэх үеийг тооцоол."],
    params: [
      { k: "lat", n: "Газар (өргөрөг φ)", opts: F_LAT, v: 47.92 },
      { k: "speed", n: "Цагийн хурд", opts: [[600, "10 мин/с"], [3600, "1 цаг/с"], [60, "1 мин/с"], [1, "Бодит хугацаа"]], v: 600 },
      { k: "stars", n: "Одод (тэнгэрийн эргэлт)", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "restart", n: "Савлуурыг дахин тавих", icon: "reset" }, { k: "view", n: "Дээрээс / хажуугаас харах", icon: "eye" }],
    chart: { x: "sin φ", y: "Хавтгайн эргэлтийн хурд, °/цаг", type: "scatter", fit: true, xr: [-1, 1], series: [{ n: "Хэмжилт", c: "#e11d48" }] },
    cols: ["Газар", "φ, °", "sin φ", "t, ц", "Эргэсэн өнцөг, °", "Хурд, °/ц", "Бүтэн эргэлт, ц"],
    reset() { done = new Map(); top = false; restart(); view(0); S.sky.group.visible = X.p.stars !== false; },
    onParam(k) { if (k === "lat") { restart(); X.step(2); } else if (k === "stars") { S.sky.group.visible = !!X.p.stars; S.V.wake(); } },
    onAction(k) {
      if (k === "view") { top = !top; view(1.3); X.step(3); return; }
      if (k === "restart") { restart(); return; }
      if (t < 600) { X.note("Эргэлт мэдэгдэхүйц болтол хүлээнэ үү (дор хаяж 10 минут)."); return; }
      const ang = psi * R2D + (rnd() * 2 - 1) * 0.15, hrs = t / 3600, w = ang / hrs, s = Math.sin(lat * D2R);
      X.row([(F_LAT.find((q) => q[0] === lat) || F_LAT[0])[1], lat, +s.toFixed(3), +hrs.toFixed(2), +ang.toFixed(1), +w.toFixed(2), Math.abs(w) > 0.05 ? +Math.abs(360 / w).toFixed(1) : "∞"]); done.set(lat, [+s.toFixed(3), +w.toFixed(2)]); X.plotSet(0, [...done.values()].sort((a, b) => a[0] - b[0])); X.step(1);
      if (done.size >= 4) { X.step(4); const pts = [...done.values()]; let sxy = 0, sxx = 0; for (const p of pts) { sxy += p[0] * p[1]; sxx += p[0] * p[0]; } const om = sxx > 0.05 ? sxy / sxx : 15.04;
        X.result("<b>ω = Ω·sin φ:</b> хэмжилтийн цэгүүд эхийг дайрсан шулуун дээр оршино. Налуу Ω ≈ <b>" + om.toFixed(2) + "°/цаг</b> → Дэлхийн эргэх үе 360° / Ω ≈ " + (360 / om).toFixed(2) + " цаг (одны хоног 23 ц 56 мин 4 с). Туйл дээр савлуурын хавтгай одтой хамт нэг хоногт бүтэн эргэнэ, экватор дээр огт эргэхгүй, өмнөд хагаст эсрэг зүгт эргэнэ. Савлуур «эргэж» байгаа юм биш — хавтгай нь орон зайд чиглэлээ хадгалж, <b>тавцан Дэлхийтэй хамт доор нь эргэж</b> байгаа юм. Энэ бол Дэлхий тэнхлэгээ эргэдгийн одон орны ажиглалтаас үл хамаарах анхны шууд баталгаа (Фуко, 1851)."); }
    },
    tick(dt) { const hh = Math.min(dt, 0.5), sp = +X.p.speed || 600; t += hh * sp; psi = rate() * t; ph += hh * Math.sqrt(9.807 / LP) * (sp < 1.5 ? sp : 1); pose(); pegsUpd(false); if (X.p.stars) sky(); const k = Math.floor(t / 900); if (k !== card.k) { card.k = k; card(); } },
    read() { const r = rate() * R2D * 3600; return [["Өргөрөг φ", latTxt(lat)], ["Өнгөрсөн хугацаа", hms(t)], ["Хавтгай эргэсэн", (psi * R2D).toFixed(1), "°"], ["Онолын хурд Ω·sin φ", r.toFixed(2), "°/ц"], ["Унасан шон", nFall + " / " + NPEG]]; },
    snap: () => ({ t, ph, top }), load(s) { if (Number.isFinite(s.t) && s.t >= 0) { t = s.t; lat = latOf(); psi = rate() * t; if (Number.isFinite(s.ph)) ph = s.ph; pose(); pegsUpd(true); sky(); } },
  };
} };
/* ---- Ангараг: MOLA өндрийн зураг (mars_topo.webp — MGS MOLA-ийн 8 битийн саарал зураг) ----
   Калибровк (энэ хөдөлгүүрт хийсэн): зургийн утга v-г буух аппаратуудын MOLA өндөртэй харьцуулж шугаман хамаарал тогтоов — «Викинг-1» −3.63 км (v = 63),
   «Викинг-2» −4.50 (47), Pathfinder −3.68 (62), InSight −2.66 (80), Opportunity −1.4 (100), Spirit −1.9 (94): h ≈ −7.33 + 0.0587·v км (алдаа ≈ ±0.3 км).
   Зураг v = 255 (≈ +7.6 км)-д таслагдсан тул таван аварга галт уулын оройг MOLA-ийн оргилын өндрөөр (Smith et al. 2001; Plescia 2004) бамбай хэлбэрээр сэргээнэ:
   Олимп 21.23 км, Аскрей 18.22, Арсиа 17.76, Павонис 14.06, Элизий 14.03. Зураг ачаалагдаагүй үед бүдүүвч аналитик рельефээр ажиллана. */
const RMA = 3389.5, RMU = RMA / 1e3, MOLA_A = -7.33, MOLA_B = 0.0587, MOLA_MIN = MOLA_A, MOLA_CLIP = MOLA_A + MOLA_B * 252, MARS_AREA = 4 * PI * RMA * RMA;
const M_VOLC = [[18.65, -133.8, 21.23, 340], [11.92, -104.08, 18.22, 260], [-8.35, -120.09, 17.76, 270], [1.48, -112.96, 14.06, 230], [25.02, 147.21, 14.03, 230]];   // [өргөрөг, уртраг, оргил км, хайх радиусын дээд хязгаар км]
function marsFallback(lat, lon) { const g = (la, lo, w, a) => { const d = Math.acos(clamp(Math.sin(lat) * Math.sin(la * D2R) + Math.cos(lat) * Math.cos(la * D2R) * Math.cos(lon - lo * D2R), -1, 1)); return a * Math.exp(-(d * d) / (w * w)); };
  return 1.8 - 6 * sstep(0.1, 0.9, Math.sin(lat) + 0.25 * Math.cos(lon - 1)) + g(0, -110, 0.5, 6) + g(18.65, -133.8, 0.07, 18) + g(-42.4, 70.5, 0.3, -7.5) + g(-13.9, -59.2, 0.12, -4); }
// → {W, H, h: Float32Array (км), at(lat, lon), ok, tex}; ready(fn) — зураг ачаалагдахад дуудагдана
function marsTopo(S, W, H) {
  const o = { W, H, h: new Float32Array(W * H), ok: false, tex: null }, cbs = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) o.h[y * W + x] = marsFallback((0.5 - (y + 0.5) / H) * PI, ((x + 0.5) / W - 0.5) * TAU);
  o.at = sampler(o.h, W, H); o.ready = (fn) => { cbs.push(fn); if (o.ok) fn(); };
  o.tex = S.tex("mars_topo", { srgb: false, onLoad: (tx) => { tx.generateMipmaps = false; tx.minFilter = S.T.LinearFilter; tx.needsUpdate = true; const d = grab(tx, W, H); if (!d) return; let mn = 255, mx = 0; for (let i = 0; i < W * H; i++) { const v = d[i * 4]; if (v < mn) mn = v; if (v > mx) mx = v; } if (mx - mn < 60) return;
    const raw = new Float32Array(W * H); for (let i = 0; i < W * H; i++) { raw[i] = d[i * 4]; o.h[i] = MOLA_A + MOLA_B * raw[i]; }
    // таслагдсан (v ≥ 252) оргилууд: төвөөс 24 чиглэлд ханасан бүсийн захыг олж, тэр зах хүртэл бамбай хэлбэрээр өргөнө
    const rs = sampler(raw, W, H), c = [0, 0, 0], e = [0, 0, 0], n = [0, 0, 0], ND = 24, Rs = new Float32Array(ND);
    for (const v of M_VOLC) { const la = v[0] * D2R, lo = v[1] * D2R; c[0] = Math.cos(la) * Math.cos(lo); c[1] = Math.sin(la); c[2] = -Math.cos(la) * Math.sin(lo); const el = Math.hypot(c[2], c[0]); e[0] = c[2] / el; e[1] = 0; e[2] = -c[0] / el; n[0] = c[1] * e[2] - c[2] * e[1]; n[1] = c[2] * e[0] - c[0] * e[2]; n[2] = c[0] * e[1] - c[1] * e[0];
      if (rs(la, lo) < 250) continue;
      for (let q = 0; q < ND; q++) { const b = (q / ND) * TAU, tx0 = n[0] * Math.cos(b) + e[0] * Math.sin(b), ty0 = n[1] * Math.cos(b) + e[1] * Math.sin(b), tz0 = n[2] * Math.cos(b) + e[2] * Math.sin(b); let r = 10; for (; r < v[3]; r += 8) { const a = r / RMA, px = c[0] * Math.cos(a) + tx0 * Math.sin(a), py = c[1] * Math.cos(a) + ty0 * Math.sin(a), pz = c[2] * Math.cos(a) + tz0 * Math.sin(a); if (rs(Math.asin(clamp(py, -1, 1)), Math.atan2(-pz, px)) < 250) break; } Rs[q] = r; }
      const dy = Math.ceil(((v[3] / RMA) * R2D / 180) * H) + 2, y0 = Math.floor((0.5 - v[0] / 180) * H), dx = Math.ceil((dy * 2) / Math.max(0.3, Math.cos(la))) + 2, x0 = Math.floor((v[1] / 360 + 0.5) * W);
      for (let yy = Math.max(0, y0 - dy); yy <= Math.min(H - 1, y0 + dy); yy++) for (let xi = x0 - dx; xi <= x0 + dx; xi++) { const xx = ((xi % W) + W) % W, i = yy * W + xx; if (raw[i] < 250) continue;
        const pla = (0.5 - (yy + 0.5) / H) * PI, plo = ((xx + 0.5) / W - 0.5) * TAU, px = Math.cos(pla) * Math.cos(plo), py = Math.sin(pla), pz = -Math.cos(pla) * Math.sin(plo), dd = Math.acos(clamp(px * c[0] + py * c[1] + pz * c[2], -1, 1)) * RMA;
        let b = Math.atan2(px * e[0] + py * e[1] + pz * e[2], px * n[0] + py * n[1] + pz * n[2]); if (b < 0) b += TAU; const s = dd / Rs[Math.round((b / TAU) * ND) % ND]; if (s < 1) o.h[i] = Math.max(o.h[i], MOLA_CLIP + (v[2] - MOLA_CLIP) * (1 - Math.pow(s, 1.25))); } }
    o.ok = true; for (const f of cbs) f(); } });
  return o;
}

/* ======================= m10 — Ангараг: хөрс ба геологи (өндрийн зүсэлт, 3D рельеф) =======================
   Газрын нэрс, байрлал — IAU Gazetteer / USGS: Олимп уул 18.65° х.ө., 226.2° з.у. (суурийн өргөн ≈ 600 км); Маринерын хавцал (урт ≈ 4000 км, гүн 7 км хүртэл);
   Эллада хотгор 42.4° ө.ө., 70.5° з.у. (голч ≈ 2300 км). Харьцуулалт: Эверест 8.85 км, Мауна-Кеа далайн ёроолоос 10.2 км, Их хавцал (АНУ) 1.8 км гүн. */
const M_FEAT = [["Олимп уул", 18.65, -133.8, 720, 90, 450, "Бамбай галт уул. Ангарагт хавтангийн хөдөлгөөн байхгүй тул халуун цэг дээрээ хэдэн зуун сая жил ургасан."],
  ["Маринерын хавцал", -13.9, -59.2, 900, 0, 450, "Тарсисын товгор өргөгдөхөд царцдас хагарч үүссэн рифт; дараа нь хөрсний гулсалт, усаар тэлсэн."],
  ["Эллада хотгор", -42.4, 70.5, 1900, 90, 1500, "≈ 4 тэрбум жилийн өмнөх аварга цохилтын сав — Ангарагийн хамгийн нам цэг."],
  ["Тарсисын галт уулс", 1.5, -113.0, 1500, 38, 1250, "Арсиа, Павонис, Аскрей — нэг шугамд эгнэсэн гурван бамбай галт уул."],
  ["Элизий уул", 25.0, 147.2, 800, 90, 500, "Хоёр дахь том галт уулын муж."],
  ["Хойд–өмнөдийн зааг", 35, 5, 2300, 0, 2100, "Хойд нам дор тал ба тогоо ихтэй өмнөд өндөрлөгийн хоорондох 4–5 км-ийн шат («дихотоми»)."]];
MODES.m10 = { title: "Хөрс ба геологи", scene: { unit: 1e6, sky: { mw: 0.5 }, ambient: 0.02, nearMax: 0.002, clock: { show: true, rate: 0 } }, make(S, X) {
  const T = S.T, K = tools(S), TW = 1024, TH = 512, DSUN = 227940, tv = new T.Vector3(), t2 = new T.Vector3(), sd = new T.Vector3(), pA = new T.Vector3(), pB = new T.Vector3();
  const mars = S.planet("mars", { r: RMU, pole: [0, 1, 0] }), sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: [DSUN, 0, 0], temp: 5772 });
  const PT = polarPatch(S, S.lo ? 40 : 64, S.lo ? 80 : 128), topo = marsTopo(S, TW, TH); PT.geo.setAttribute("normal", new T.BufferAttribute(new Float32Array(PT.NV * 3), 3));
  let colA = null, fi = 0, hmin = 0, prof = null, prev = null, stat = null, done = new Set();
  S.tex("mars", { onLoad: (tx) => { const d = grab(tx, TW, TH); if (!d) return; colA = [0, 1, 2].map((c) => { const a = new Float32Array(TW * TH); for (let i = 0; i < a.length; i++) a[i] = Math.pow(d[i * 4 + c] / 255, 2.2); return sampler(a, TW, TH); }); build(); } });
  topo.ready(() => { build(); cut(); });
  const NPF = 161, pline = S.line(Array.from({ length: NPF }, () => [0, 0, 0]), { color: "#ffe066", opacity: 1 }); pline.frustumCulled = false; pline.renderOrder = 9; pline.material.depthTest = false; pline.visible = false;
  const mA = S.mark(() => (prof ? K.front(pA, mars) : null), "A", { color: "#ffe066" }), mB = S.mark(() => (prof ? K.front(pB, mars) : null), "B", { color: "#ffe066" });
  const fpos = M_FEAT.map((f, i) => { const p = P3(new T.Vector3(), f[1] * D2R, f[2] * D2R, RMU * 1.012); S.target({ k: "f" + i, n: f[0], pos: P3(new T.Vector3(), f[1] * D2R, f[2] * D2R, RMU), r: f[3] / 1e3 }); S.mark(() => (i !== fi ? K.front(p, mars) : null), f[0], { color: "#fde68a" }); return p; });
  const F = () => M_FEAT[fi], ex = () => clamp(+X.p.ex || 10, 1, 30), fade = (s) => 1 - sstep(0.78, 1, s);
  const radAt = (h, s) => RMU + ((h - hmin) * ex() * fade(s)) / 1e3 + 4e-4;
  const ll = (v) => [Math.asin(clamp(v.y, -1, 1)), Math.atan2(-v.z, v.x)];
  function build() { const f = F(), Rp = f[3], P = PT.pa.array, Q = PT.ca.array, hs = new Float32Array(PT.NV); PT.center(f[1] * D2R, f[2] * D2R);
    sd.copy(PT.n).multiplyScalar(Math.sin(34 * D2R)).addScaledVector(PT.e, -0.8 * Math.cos(34 * D2R)).addScaledVector(PT.nr, -0.6 * Math.cos(34 * D2R)).normalize(); sun.pos.copy(sd).multiplyScalar(DSUN);
    let o = 0, i = 0; hmin = 99;
    for (let j = 0; j <= PT.NR; j++) { const s = j / PT.NR, na = j === 0 ? 1 : PT.NA; for (let k = 0; k < na; k++) { PT.dir(tv, (s * Rp) / RMA, (k / PT.NA) * TAU); const q = ll(tv), h = topo.at(q[0], q[1]); hs[i++] = h; if (h < hmin) hmin = h; } }
    i = 0; for (let j = 0; j <= PT.NR; j++) { const s = j / PT.NR, na = j === 0 ? 1 : PT.NA; for (let k = 0; k < na; k++) { PT.dir(tv, (s * Rp) / RMA, (k / PT.NA) * TAU).multiplyScalar(radAt(hs[i++], s)); P[o++] = tv.x; P[o++] = tv.y; P[o++] = tv.z; } }
    PT.pa.needsUpdate = true; PT.geo.computeVertexNormals(); const N = PT.geo.attributes.normal.array; let q4 = 0; i = 0;
    for (let j = 0; j <= PT.NR; j++) { const s = j / PT.NR, na = j === 0 ? 1 : PT.NA; for (let k = 0; k < na; k++, i++) { tv.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).normalize(); let nd = N[i * 3] * sd.x + N[i * 3 + 1] * sd.y + N[i * 3 + 2] * sd.z; if (N[i * 3] * tv.x + N[i * 3 + 1] * tv.y + N[i * 3 + 2] * tv.z < 0) nd = -nd;
        const q = ll(tv), lit = 2.2 * (0.8 * Math.max(0, nd) + 0.1 * (0.5 + 0.5 * nd)) + 0.02; /* нарны гэрэл + тоост агаар мандлын сарнисан гэрэл */ let r = 0.42, g = 0.2, b = 0.11; if (colA) { r = colA[0](q[0], q[1]) * 0.96; g = colA[1](q[0], q[1]) * 0.88; b = colA[2](q[0], q[1]) * 0.8; }
        if (X.p.hyps) { const u = clamp((hs[i] - MOLA_MIN) / 22, 0, 1); r = 0.1 + 0.85 * sstep(0.25, 0.7, u); g = 0.25 + 0.5 * Math.sin(Math.min(1, u * 1.6) * PI) + 0.4 * sstep(0.8, 1, u); b = 0.6 * (1 - sstep(0.1, 0.45, u)) + 0.5 * sstep(0.8, 1, u); r *= 0.45; g *= 0.45; b *= 0.45; }
        Q[q4++] = r * lit; Q[q4++] = g * lit; Q[q4++] = b * lit; Q[q4++] = fade(s) > 0.02 ? Math.min(1, fade(s) * 1.6) : 0; } }
    PT.commit(); if (prof) drawLine(); }
  function drawLine() { const f = F(), g = pline.geometry.attributes.position, az = clamp(+X.p.az || 0, 0, 180) * D2R, ph = PI / 2 - az, Lh = prof.Lh;
    for (let i = 0; i < NPF; i++) { const x = -Lh + (2 * Lh * i) / (NPF - 1), s = Math.abs(x) / f[3]; PT.dir(tv, Math.abs(x) / RMA, x >= 0 ? ph : ph + PI).multiplyScalar(radAt(prof.h[i], Math.min(s, 1)) + 1.2e-3); g.setXYZ(i, tv.x, tv.y, tv.z); if (i === 0) pA.copy(tv); if (i === NPF - 1) pB.copy(tv); } g.needsUpdate = true; pline.visible = true; S.V.wake(); }
  function cut() { // төвийг дайрсан их тойргийн дагуу өндрийн түүвэр
    const az = clamp(+X.p.az || 0, 0, 180) * D2R, ph = PI / 2 - az, Lh = clamp(+X.p.len || 500, 100, 3000), hh = new Float32Array(NPF), pts = []; let imx = 0, imn = 0;
    for (let i = 0; i < NPF; i++) { const x = -Lh + (2 * Lh * i) / (NPF - 1); PT.dir(tv, Math.abs(x) / RMA, x >= 0 ? ph : ph + PI); const q = ll(tv); hh[i] = topo.at(q[0], q[1]); if (hh[i] > hh[imx]) imx = i; if (hh[i] < hh[imn]) imn = i; pts.push([Math.round(x), +hh[i].toFixed(2)]); }
    const base = (hh[0] + hh[1] + hh[2] + hh[NPF - 1] + hh[NPF - 2] + hh[NPF - 3]) / 6, peak = hh[imx] - base >= base - hh[imn], ie = peak ? imx : imn, half = (hh[ie] + base) / 2; let a = ie, b = ie;
    while (a > 0 && (peak ? hh[a] > half : hh[a] < half)) a--; while (b < NPF - 1 && (peak ? hh[b] > half : hh[b] < half)) b++; const w = ((b - a) * 2 * Lh) / (NPF - 1), rel = Math.abs(hh[ie] - base);
    if (prof) prev = prof.pts; prof = { h: hh, pts, Lh }; stat = { az: az * R2D, L: 2 * Lh, hmax: hh[imx], hmin: hh[imn], rel, w, peak, slope: Math.atan(rel / Math.max(w, 1)) * R2D, base };
    X.plotSet(0, pts); if (prev) X.plotSet(1, prev); drawLine(); card(); }
  function card() { const f = F(); let h = "<h5>" + esc(f[0]) + "</h5><table>" + row2("Байрлал", latTxt(f[1]) + ", " + lonTxt(f[2]));
    if (stat) h += row2("Хамгийн өндөр", fmt.num(stat.hmax, 3) + " км") + row2("Хамгийн нам", fmt.num(stat.hmin, 3) + " км") + row2(stat.peak ? "Өндөр (сууриас)" : "Гүн (захаас)", fmt.num(stat.rel, 3) + " км") + row2("Хагас өндрийн өргөн", fmt.num(stat.w, 3) + " км") + row2("Дундаж налуу", stat.slope.toFixed(1) + "°");
    S.card(h + "</table><small>" + f[6] + (topo.ok ? "" : " (Өндрийн зураг ачаалагдаагүй — бүдүүвч рельеф.)") + "</small>"); }
  function view(sec) { const f = F(), d = (f[3] * 2.5) / 1e3; tv.copy(PT.n).multiplyScalar(RMU + d * 0.62).addScaledVector(PT.nr, -d * 0.7).addScaledVector(PT.e, d * 0.25); t2.copy(PT.n).multiplyScalar(RMU); S.view({ focus: mars, pos: [tv.x, tv.y, tv.z], target: [t2.x, t2.y, t2.z] }, sec); }
  S.clock.text = () => F()[0] + " · босоо томруулалт ×" + ex() + " · зүсэлтийн азимут " + (+X.p.az || 0) + "°";
  S.nav.distFmt = () => fmt.dist(Math.max(0, K.cam(tv).length() - RMU) * 1e6, 3) + " өндөрт";
  return {
    goal: "Ангарагийн <b>аварга галт уул, хавцал, цохилтын хотгор</b>-ын дээгүүр MOLA лазер өндөр хэмжигчийн өгөгдлөөр зүсэлт хийж өндөр, өргөн, налууг хэмжинэ. Олимп уул Эверестээс хэд дахин өндөр, яагаад ийм том ургасныг тайлбарлана.",
    kit: ["Ангарагийн 3D загвар (Viking-ийн өнгөт зураг)", "MGS MOLA лазер өндөр хэмжигчийн дэлхийн өндрийн зураг", "3D рельефийн нөхөөс (босоо томруулалттай)", "Зүсэлтийн шугам A–B, профайлын график"],
    theory: "<b>MOLA</b> (Mars Orbiter Laser Altimeter) лазерын импульс гадаргаас ойж ирэх хугацаагаар өндрийг ±1 м нарийвчлалтай хэмжсэн: h = c·t / 2.<br>Өндрийг дундаж бөмбөрцөг гадаргаас (ареоид) тоолно — Ангарагт далай байхгүй.<br><b>Бамбай галт уул</b> шингэн базальт лаавын нимгэн урсгалуудаас тогтох тул налуу нь ердөө 3–6°. Ангарагийн таталцал Дэлхийнхээс 2.6 дахин сул, царцдас нь хөдөлдөггүй тул уул нэг цэг дээрээ асар өндөр ургана.<br><b>Дундаж налуу</b> ≈ arctan(H / W<sub>½</sub>), W<sub>½</sub> — хагас өндрийн түвшин дэх өргөн.<br>Өмнөд өндөрлөг тогоогоор дүүрэн, эртний (≈ 4 тэрбум жил); хойд тал залуу, 4–5 км нам.",
    safety: "3D рельефийг босоо чиглэлд томруулж үзүүлнэ (гулсуураар 1× болгож бодит харьцааг хар). Өндрийн зураг 8 битийн (алхам ≈ 60 м), ≈ 20 км нарийвчлалтай, калибровкийн алдаа ≈ ±0.3 км; зураг +7.6 км-ээс дээш таслагдсан тул таван аварга галт уулын оройг MOLA-ийн оргилын өндрөөр бамбай хэлбэртэй сэргээн загварчилсан (тогоон амсар — кальдер ороогүй).",
    steps: ["Газрын хэлбэр сонгож, 3D рельефийн эргэн тойронд нисэж ажигла.", "«Зүсэлт хийх» товчоор A–B шугамын дагуух өндрийн профайлыг зур.", "Азимут, уртыг өөрчилж хамгийн тод зүсэлтийг ол; өндөр, өргөн, налууг картаас унш.", "«Бүртгэх» товчоор хүснэгтэд оруул; бүх газрын хэлбэрийг хэмж.", "Босоо томруулалтыг 1× болгож бодит налуу ямар намуухан болохыг хар."],
    params: [
      { k: "feat", n: "Газрын хэлбэр", opts: M_FEAT.map((f, i) => [i, f[0]]), v: 0 },
      { k: "az", n: "Зүсэлтийн азимут", u: "°", min: 0, max: 175, step: 5, v: 90 },
      { k: "len", n: "Зүсэлтийн хагас урт", u: "км", min: 200, max: 2500, step: 50, v: 450 },
      { k: "ex", n: "Босоо томруулалт", u: "×", min: 1, max: 20, step: 1, v: 10 },
      { k: "hyps", n: "Өндрийг өнгөөр ялгах", bool: true, v: false },
    ],
    actions: [{ k: "cut", n: "Зүсэлт хийх", icon: "timer" }, { k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "view", n: "Газар руу очих", icon: "eye" }],
    chart: { x: "Зүсэлтийн дагуух зай, км", y: "Өндөр, км", type: "line", series: [{ n: "Зүсэлт A–B", c: "#e11d48" }, { n: "Өмнөх зүсэлт", c: "#94a3b8" }] },
    cols: ["Газар", "Азимут, °", "Урт, км", "h max, км", "h min, км", "Өндөр/гүн, км", "W½, км", "Налуу, °"],
    reset() { done = new Set(); prof = prev = stat = null; pline.visible = false; fi = clamp(+X.p.feat | 0, 0, M_FEAT.length - 1); build(); cut(); view(0); },
    onParam(k) { if (k === "feat") { fi = clamp(+X.p.feat | 0, 0, M_FEAT.length - 1); X.setParam("az", F()[4]); X.setParam("len", F()[5]); prof = prev = null; build(); cut(); view(1.3); X.step(0); } else if (k === "ex" || k === "hyps") { build(); if (k === "ex") X.step(4); } else { cut(); X.step(2); } },
    onAction(k) {
      if (k === "view") { view(1.3); return; }
      if (k === "cut") { cut(); X.step(1); return; }
      if (!stat) cut(); const id = fi + "/" + stat.az.toFixed(0) + "/" + stat.L; if (done.has(id)) { X.note("Энэ зүсэлт бүртгэгдсэн — азимут, урт эсвэл газраа соль."); return; } done.add(id);
      X.row([F()[0], +stat.az.toFixed(0), stat.L, +stat.hmax.toFixed(2), +stat.hmin.toFixed(2), +stat.rel.toFixed(2), +stat.w.toFixed(0), +stat.slope.toFixed(1)]); X.step(3);
      if (new Set([...done].map((q) => q.split("/")[0])).size >= 4) X.result("<b>Аварга хэлбэрүүдийн гариг:</b> Олимп уул орчны талаасаа ≈ 20 км өргөгдсөн — Эверестээс (8.85 км) 2.5 дахин өндөр, суурь нь ≈ 600 км (Монголын баруун хилээс Улаанбаатар хүртэлх зайн тал). Гэхдээ дундаж налуу ердөө ≈ 3–5°: шингэн базальт лаав хол урсдаг. Маринерын хавцал ≈ 7 км гүн (Их хавцлаас 4 дахин), Эллада хотгор ≈ 7–8 км гүн, 2 000 км өргөн. Ийм том хэлбэр хадгалагдах шалтгаан: таталцал сул (3.71 м/с²), хавтангийн тектоник, далай, идэвхтэй элэгдэл байхгүй. Хойд тал өмнөд өндөрлөгөөс 4–5 км нам — Ангарагийн царцдасын «дихотоми»-ийн гарал одоо ч маргаантай.");
    },
    read() { return [["Газар", F()[0]], ["Өндөр / гүн", stat ? fmt.num(stat.rel, 3) : "—", "км"], ["Хагас өндрийн өргөн", stat ? fmt.num(stat.w, 3) : "—", "км"], ["Дундаж налуу", stat ? stat.slope.toFixed(1) : "—", "°"], ["Эверестээс", stat ? fmt.num(stat.rel / 8.85, 3) : "—", "дахин"]]; },
    snap: () => ({ done: [...done] }), load(s) { if (Array.isArray(s.done)) done = new Set(s.done.filter((q) => typeof q === "string").slice(0, 60)); },
  };
} };

/* ======================= m11 — Ангараг: агаар мандал (гадаргын цаг уурын станц) =======================
   Даралтын улирлын мөчлөг — «Викинг-1»-ийн (22.5° х.ө., −3.63 км) хэмжилт: 6.8–9.0 мбар (Hess et al. 1980; Tillman et al. 1993) — энд хоёр гармоникаар ойролцоолсон.
   Өндрийн хамаарал: p ∝ e^(−z/H), H ≈ 11.1 км. Температур: «Викинг-1»-ийн зун −89…−31 °C. CO₂-ын хяруу үүсэх цэг T = 3182.48 / (23.3494 − ln p[мбар]) K (≈ 148 K).
   Усны ханасан уурын даралт — Антуаны тэгшитгэл; гурвалсан цэг 6.117 мбар, 0.01 °C. Тойрог зам: e = 0.0934, перигелий Ls = 251°, тэнхлэгийн хазайлт 25.19° (NASA Mars Fact Sheet). */
const MW_SITES = [["vl1", "«Викинг-1» · Хрис тал", 22.5, -3.63], ["vl2", "«Викинг-2» · Утопи тал", 48.0, -4.5], ["gale", "«Кьюриосити» · Гейл тогоо", -4.6, -4.4], ["oly", "Олимп уулын оргил (таамаглал)", 18.65, 21.2], ["hel", "Эллада хотгорын ёроол (таамаглал)", -42.4, -7.1]];
const marsP1 = (ls) => { const l = ls * D2R; return 7.969 + 0.41 * Math.cos(l) - 0.611 * Math.sin(l) - 0.402 * Math.cos(2 * l) + 0.313 * Math.sin(2 * l); };
function marsWx(site, ls, hour, o = {}) { // → p (мбар), T (K), Tf, el (рад), az вектор, wind, Tb (°C), Y (өдрийн урт, ц), r (а.н.)
  const la = site[2] * D2R, dec = Math.asin(Math.sin(25.19 * D2R) * Math.sin(ls * D2R)), r = (1.5237 * (1 - 0.0934 * 0.0934)) / (1 + 0.0934 * Math.cos((ls - 251) * D2R)), H = ((hour - 12) / 24) * TAU;
  o.p = marsP1(ls) * Math.exp(-(site[3] + 3.63) / 11.1); o.Tf = 3182.48 / (23.3494 - Math.log(o.p)); o.r = r; o.dec = dec;
  const sl = Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H); o.el = Math.asin(clamp(sl, -1, 1)); o.sx = -Math.cos(dec) * Math.sin(H); o.sy = sl; o.sz = -(Math.cos(la) * Math.sin(dec) - Math.sin(la) * Math.cos(dec) * Math.cos(H));
  const c0 = -Math.tan(la) * Math.tan(dec), Y = c0 >= 1 ? 0 : c0 <= -1 ? 24 : (Math.acos(c0) * 24) / PI; o.Y = Y;
  const Tmax = 150 + 98 * Math.pow(Math.max(0, Math.cos(la - dec)), 0.75) * Math.sqrt(1.524 / r), Tmin = Tmax - 58 * Math.sqrt(Math.min(Y, 16) / 12); let Tk;
  if (Y <= 0.01) Tk = o.Tf; else if (Y >= 23.99) Tk = Tmin + (Tmax - Tmin) * (0.75 + 0.25 * Math.cos(H - 0.6)); else { const hr = 12 - Y / 2, hs = 12 + Y / 2;
    if (hour > hr && hour < hs) Tk = Tmin + (Tmax - Tmin) * Math.sin((PI * (hour - hr)) / (Y + 3.6)); else { const n = hour >= hs ? hour - hs : hour + 24 - hs, Tss = Tmin + (Tmax - Tmin) * Math.sin((PI * Y) / (Y + 3.6)); Tk = Tmin + (Tss - Tmin) * Math.exp((-2.2 * n) / (24 - Y)); } }
  o.T = Math.max(Tk, o.Tf); o.frost = Tk <= o.Tf + 3; o.wind = 2 + 5 * Math.max(0, sl) * (0.75 + 0.25 * Math.sin(hour * 1.3 + ls * 0.07)); o.Tb = 1730.63 / (8.07131 - Math.log10(o.p * 0.750062)) - 233.426; return o; }
function buildViking(S) { // «Викинг» маягийн буух аппарат + цаг уурын багана (метрээр)
  const T = S.T, h = S.hw, g = new T.Group(), put = (m, x, y, z, rx = 0, ry = 0, rz = 0, to = g) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); to.add(m); return m; };
  put(h.cyl(1.45, 0.48, h.M.white, { seg: 6 }), 0, 0.85, 0); put(h.cyl(1.5, 0.05, h.M.alu, { seg: 6 }), 0, 1.33, 0);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.3, cx = Math.cos(a), sz = Math.sin(a); put(h.cyl(0.05, 1.25, h.M.alu), cx * 1.95, 0.05, sz * 1.95, -sz * 0.5, 0, cx * 0.5); put(h.cyl(0.03, 1.0, h.M.steel), cx * 1.9, 0.1, sz * 1.9, -sz * 1.0, 0, cx * 1.0); put(h.cyl(0.26, 0.07, h.M.dark), cx * 1.95, 0.0, sz * 1.95); }
  for (const s of [-1, 1]) { put(h.cyl(0.3, 0.6, h.M.silver), s * 0.75, 1.36, -0.75); put(h.ball(0.3, h.M.foil), s * 1.2, 1.05, 0.55); put(h.cyl(0.11, 0.55, h.M.white), s * 0.35, 1.36, 0.95); put(h.box(0.16, 0.1, 0.1, h.M.dark), s * 0.35, 1.78, 1.0); }
  put(h.cyl(0.035, 1.3, h.M.alu), 0.2, 1.36, -0.2); const dish = put(h.dish(0.75, 0.22, h.M.white), 0.2, 2.7, -0.2, 0.7, 0.4, 0); dish.userData.noPick = true; put(h.cyl(0.02, 1.0, h.M.steel), -0.9, 1.36, 0.1);
  put(h.box(0.08, 0.06, 2.1, h.M.alu), 0.9, 1.25, 1.9, -0.12); put(h.box(0.16, 0.1, 0.22, h.M.steel), 0.9, 0.98, 2.95);
  // цаг уурын багана: термометр, барометр, анемометр
  const mast = new T.Group(); mast.position.set(-2.6, 0, 1.4); g.add(mast); put(h.cyl(0.04, 2.3, h.M.alu), 0, 0, 0, 0, 0, 0, mast); put(h.cyl(0.2, 0.05, h.M.dark), 0, 0, 0, 0, 0, 0, mast); put(h.box(0.9, 0.04, 0.04, h.M.alu), 0, 2.0, 0, 0, 0, 0, mast);
  put(h.box(0.12, 0.2, 0.12, h.M.white), 0.45, 1.8, 0, 0, 0, 0, mast); put(h.cyl(0.08, 0.14, h.M.gold), -0.45, 1.86, 0, 0, 0, 0, mast);
  const rot = new T.Group(); rot.position.y = 2.36; mast.add(rot); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; put(h.box(0.3, 0.015, 0.015, h.M.steel), Math.cos(a) * 0.15, -0.007, Math.sin(a) * 0.15, 0, -a, 0, rot); put(h.ball(0.055, h.paint("#e2542c")), Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3, 0, 0, 0, rot); }
  g.traverse((o) => { if (o.isMesh) o.userData.noPick = true; }); return { g, rot, mast };
}
MODES.m11 = { title: "Агаар мандал", scene: { unit: 1, hardware: true, sky: { mw: 0.5 }, far: 9000, fly: { max: 10 }, env: 0.42 }, make(S, X) {
  const T = S.T, R = S.V.root, W = {}, W2 = {}, tv = new T.Vector3(), fog0 = new T.Color("#c9a27a"), DS = 3600;
  const gnd = hwGround(S, { R: 4200, c1: "#6a371c", c2: "#a55f30", fog: "#c9a27a", fogD: 2600 }), dome = hwDome(S, { R: 4100, hor: "#e6c9a4", top: "#a98660" }), sd = hwSunDir(S);
  S.rocks({ n: S.lo ? 90 : 190, parent: R, seed: 177, color: "#7a4a30", at: (i, r) => { const a = r() * TAU, d = 4 + Math.pow(r(), 1.5) * 85, w = 0.12 + Math.pow(r(), 2.2) * 1.1; return { p: [Math.cos(a) * d, w * 0.25, Math.sin(a) * d], s: [w, w * (0.5 + 0.4 * r()), w * (0.7 + 0.5 * r())] }; } });
  const vk = buildViking(S); R.add(vk.g); for (const [x, z, r] of [[0, 0, 2.2], [-2.6, 1.4, 0.5]]) { const m = flag(new T.Mesh(new T.CircleGeometry(r, 32), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }))); m.rotation.x = -PI / 2; m.position.set(x, 0.012, z); R.add(m); }
  const sunB = S.star({ k: "sun", n: "Нар", r: DS * 0.0031, pos: [0, DS, 0], light: false, nav: false, pick: false, gain: 2.0, spots: 0, corona: { size: 6, k: 0.42, rays: 0.4 } });
  const DG = new T.Group(); R.add(DG); const NDV = S.lo ? 40 : 90; S.puffs({ n: NDV, dark: true, parent: DG, seed: 91, spin: 0.9, fade: [0.05, 0.4], at: (i, r) => { const y = (i / NDV) * 60, w = 1.2 + y * 0.09; return { p: [(r() - 0.5) * w + Math.sin(y * 0.2) * 2, y, (r() - 0.5) * w], s: 2.2 + y * 0.12, c: [0.62, 0.42, 0.26], a: 0.34 * (1 - y / 75) }; } });
  const mP = S.mark(() => tv.set(-2.6, 2.9, 1.4), "", { color: "#ffffff" }); S.target({ k: "st", n: "Цаг уурын багана", pos: [-2.6, 1.6, 1.4], r: 1.3 }); S.target({ k: "ld", n: "Буух аппарат", pos: [0, 1.2, 0], r: 2 });
  let sweep = null, swept = new Set(), spin = 0, tAcc = 0, hourF = 14, lastK = "";
  const site = () => MW_SITES.find((s) => s[0] === X.p.site) || MW_SITES[0], si = () => Math.max(0, MW_SITES.findIndex((s) => s[0] === site()[0])), ls = () => (sweep ? sweep.ls : clamp(+X.p.ls || 0, 0, 360)), hour = () => clamp(hourF, 0, 24);
  const seas = (l) => ["хавар", "зун", "намар", "өвөл"][Math.floor((((l % 360) + 360) % 360) / 90)];
  const hm = (h) => { const m = Math.round(h * 60); return String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  function env() { marsWx(site(), ls(), hour(), W); const day = sstep(-0.1, 0.14, W.sy), hi = W.sy > 0.02;
    sd.set(W.sx, Math.max(W.sy, 0.06), W.sz); if (sd.dl) { sd.dl.intensity = 2.5 * day * Math.min(1.2, (1.524 / W.r) * (1.524 / W.r)); sd.dl.color.setRGB(1, lerp(0.62, 0.9, sstep(0, 0.35, W.sy)), lerp(0.4, 0.78, sstep(0, 0.35, W.sy))); }
    sunB.pos.set(W.sx * DS, W.sy * DS, W.sz * DS); const b = 0.07 + 0.93 * day; dome.material.color.setRGB(b, b * lerp(0.86, 1, day), b * lerp(1.15, 1, day)); dome.material.opacity = 0.2 + 0.8 * day; gnd.u.uL.value = 0.16 + 0.9 * day; gnd.u.uFog.value.copy(fog0).multiplyScalar(0.05 + 0.95 * day); gnd.u.uFrost.value = W.frost ? 0.85 : 0;
    const dv = hi && W.sy > 0.45 && W.T > 215; DG.visible = dv; mP.set("p = " + W.p.toFixed(2) + " мбар · T = " + fmt.num(W.T - 273.15, 3) + " °C · салхи " + W.wind.toFixed(1) + " м/с");
    const key = site()[0] + "|" + Math.round(W.p * 20) + "|" + Math.round(W.T) + "|" + (W.frost ? 1 : 0); if (key !== lastK) { lastK = key; const liq = W.p > 6.117 && W.T > 273.16 && W.T < W.Tb + 273.15;
      S.card("<h5>" + esc(site()[1]) + "</h5><table>" + row2("Өргөрөг / өндөршил", latTxt(site()[2]) + " / " + (site()[3] > 0 ? "+" : "") + site()[3] + " км") + row2("Даралт", W.p.toFixed(2) + " мбар") + row2("Температур", fmt.num(W.T - 273.15, 3) + " °C") + row2("CO₂ хяруу үүсэх цэг", fmt.num(W.Tf - 273.15, 3) + " °C") + row2("Ус буцлах цэг", W.p > 6.117 ? "+" + W.Tb.toFixed(1) + " °C" : "шингэн төлөв байхгүй") + row2("Шингэн ус", liq ? "түр оршиж болно" : W.p <= 6.117 ? "боломжгүй (p < 6.1 мбар)" : W.T <= 273.16 ? "хөлдүү" : "буцалж ууршина") + "</table><small>" + (W.frost ? "Газар CO₂-ын хяруугаар хучигджээ." : "Нарнаас " + W.r.toFixed(3) + " а.н. · өдрийн урт " + W.Y.toFixed(1) + " ц") + "</small>"); }
    S.V.wake(); }
  function rowNow(l) { marsWx(site(), l ?? ls(), hour(), W2); X.row([site()[1], Math.round(l ?? ls()), hm(hour()), +W2.p.toFixed(2), +(W2.T - 273.15).toFixed(0), +W2.wind.toFixed(1), W2.p > 6.117 ? +W2.Tb.toFixed(1) : "—"]); }
  S.clock.text = () => "Ls = " + Math.round(ls()) + "° (хойд хагасын " + seas(ls()) + ") · орон нутгийн цаг " + hm(hour());
  return {
    goal: "Ангарагийн гадарга дээрх <b>цаг уурын станц</b>-аар даралт, температур, салхийг хоногийн болон жилийн турш хэмжинэ. Агаар мандлын дөрөвний нэг нь өвөл болгон туйлд хөлдөж «алга болдгийг» даралтын муруйгаас олж, шингэн ус яагаад тогтдоггүйг тайлбарлана.",
    kit: ["«Викинг» маягийн буух аппарат", "Цаг уурын багана: барометр, термометр, аяган анемометр", "Буух газрын сонголт (өндөршил −7…+21 км)", "Улирал (Ls) ба хоногийн цагийн удирдлага"],
    theory: "Ангарагийн агаар мандал: 95 % CO₂, дундаж даралт ≈ 6 мбар (Дэлхийн 0.6 %).<br><b>Өндрийн хамаарал:</b> p = p₀·e<sup>−z/H</sup>, H = R·T / (M·g) ≈ 11 км.<br><b>Улирлын мөчлөг:</b> өвлийн туйлд −125 °C-т CO₂ өөрөө хөлдөж хуурай мөс болон унана → бүх гаригийн даралт 25–30 % хэлбэлзэнэ (хоёр минимум: өмнөд өвөл Ls ≈ 150°, хойд өвөл Ls ≈ 350°).<br><b>Хоногийн хэлбэлзэл:</b> нимгэн, хуурай агаар дулаан барьдаггүй — өдөр шөнийн зөрүү 60 °C.<br><b>Ус:</b> гурвалсан цэгийн даралт 6.1 мбар. p &lt; 6.1 мбар бол мөс шууд уур болно; p арай их газар ус 0 °C…+5 °C орчмын нарийн завсарт л шингэн байж чадна.",
    safety: "Даралтын муруй «Викинг-1»-ийн хэмжилтийн хэлбэрийг хоёр гармоникаар дууриасан ойролцоо загвар; температур, салхи хялбаршуулсан (тоосны шуурга, цаг агаарын фронтыг оруулаагүй). Олимп, Элладын станц таамаглалынх — тэнд аппарат буугаагүй.",
    steps: ["Хоногийн цагийг гүйлгэж Нар, тэнгэрийн өнгө, температур хэрхэн өөрчлөгдөхийг ажигла.", "Үд ба үүрийн температурыг «Бүртгэх» товчоор хүснэгтэд оруул.", "«Жилийн даралтыг хэмжих» товчоор даралтын улирлын муруйг зур — хоёр минимумыг ол.", "Олимп уулын оргил, Эллада хотгорыг сонгож муруйг давт: аль газарт шингэн ус байж болох вэ?", "«Викинг-2»-ыг өвөл (Ls ≈ 280°) шөнө ажиглаж хяруу үүсэхийг хар."],
    params: [
      { k: "site", n: "Буух газар", opts: MW_SITES.map((s) => [s[0], s[1]]), v: "vl1" },
      { k: "ls", n: "Улирал — Нарны уртраг Ls", u: "°", min: 0, max: 360, step: 5, v: 100 },
      { k: "hour", n: "Орон нутгийн цаг", u: "ц", min: 0, max: 24, step: 0.5, v: 14 },
      { k: "flow", n: "Цагийн урсгал", opts: [[1, "1 цаг/с"], [0, "Зогсоох"], [4, "4 цаг/с"]], v: 1 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "year", n: "Жилийн даралтыг хэмжих", icon: "timer" }, { k: "view", n: "Станц руу очих", icon: "eye" }],
    chart: { x: "Нарны уртраг Ls, °", y: "Даралт, мбар", type: "line", xr: [0, 360], series: MW_SITES.map((s, i) => ({ n: s[1].replace(/ \(таамаглал\)/, ""), c: ["#e11d48", "#2563eb", "#10b981", "#f59e0b", "#a855f7"][i] })) },
    cols: ["Газар", "Ls, °", "Цаг", "p, мбар", "T, °C", "Салхи, м/с", "Ус буцлах, °C"],
    reset() { sweep = null; swept = new Set(); hourF = clamp(+X.p.hour, 0, 24); lastK = ""; env(); S.frame({ center: [-0.6, 1.5, 0.4], w: 9.5, h: 5.2, dir: [-0.35, 0.14, 1] }, 0); },
    onParam(k) { if (k === "hour") { hourF = clamp(+X.p.hour, 0, 24); X.step(0); } env(); },
    onAction(k) {
      if (k === "view") { S.goto("st", { dist: 3.4, sec: 1.3 }); return; }
      if (k === "year") { if (!sweep) sweep = { ls: 0, pts: [], next: 0, s: si() }; return; }
      rowNow(); X.step(1);
    },
    tick(dt) {
      const h = Math.min(dt, 0.5), fl = +X.p.flow || 0; spin += h * W.wind * 1.6 || 0; vk.rot.rotation.y = spin; tAcc += h;
      if (DG.visible) DG.position.set(-38 + ((tAcc * 2.2) % 90), 0, -34 + Math.sin(tAcc * 0.13) * 8);
      if (sweep) { sweep.ls = Math.min(360, sweep.ls + h * 60); while (sweep.next <= sweep.ls + 1e-9) { marsWx(site(), sweep.next, hour(), W2); sweep.pts.push([sweep.next, +W2.p.toFixed(3)]); if (sweep.next % 90 === 0 && sweep.next < 360) rowNow(sweep.next); sweep.next += 5; }
        X.plotSet(sweep.s, sweep.pts); if (sweep.ls >= 360) { let mn = sweep.pts[0], mx = sweep.pts[0]; for (const p of sweep.pts) { if (p[1] < mn[1]) mn = p; if (p[1] > mx[1]) mx = p; } swept.add(site()[0]); const amp = ((mx[1] - mn[1]) / ((mx[1] + mn[1]) / 2)) * 100; sweep = null; X.step(2);
          if (swept.size >= 2) { X.step(3); X.result("<b>Амьсгалдаг агаар мандал:</b> даралт жилийн турш ≈ " + amp.toFixed(0) + " %-иар хэлбэлзэнэ (энэ станцад " + mn[1].toFixed(2) + " мбар, Ls ≈ " + mn[0] + "° → " + mx[1].toFixed(2) + " мбар, Ls ≈ " + mx[0] + "°). Шалтгаан нь салхи биш: өвлийн туйлд агаар мандлын үндсэн хий <b>CO₂ өөрөө хөлдөж</b> хуурай мөсөн бүрхүүл болдог. Өмнөд өвөл урт, хүйтэн (Ангараг тэр үед Нарнаас хол) тул гүн минимум Ls ≈ 150°-д тохионо. Өндөршил даралтад түүнээс ч хүчтэй нөлөөлнө: Олимп уулын оргилд ≈ 0.8 мбар, Эллада хотгорт ≈ 11 мбар. Зөвхөн Эллада шиг нам газарт даралт усны гурвалсан цэгээс (6.1 мбар) давж, шингэн ус богино хугацаанд оршиж болно."); } } env(); return; }
      if (fl) { hourF = (hourF + h * fl) % 24; if (Math.abs(+X.p.hour - hourF) >= 0.5) X.setParam("hour", Math.round(hourF * 2) / 2); env(); }
    },
    read() { marsWx(site(), ls(), hour(), W2); return [["Даралт", W2.p.toFixed(2), "мбар"], ["Температур", fmt.num(W2.T - 273.15, 3), "°C"], ["Салхи", W2.wind.toFixed(1), "м/с"], ["Нарны өндөр", (W2.el * R2D).toFixed(0), "°"], ["Ус буцлах цэг", W2.p > 6.117 ? W2.Tb.toFixed(1) : "—", "°C"], ["Дэлхийн даралтын", ((W2.p / 1013.25) * 100).toFixed(2), "%"]]; },
    busy: () => !!sweep,
    snap: () => ({ h: hourF }), load(s) { if (Number.isFinite(s.h)) { hourF = clamp(s.h, 0, 24); env(); } },
  };
} };

/* ======================= m12 — Ангараг: усны ул мөр (эртний далайн түвшин, эзэлхүүн) =======================
   Эртний эргийн шугамын таамаглал: «Дейтеронил» −3.79 км (эзэлхүүн ≈ 2.3×10⁷ км³), «Араб» −2.09 км (Parker et al. 1993; Head et al. 1999; Carr & Head 2003, JGR 108).
   Дэлхийн далайн эзэлхүүн 1.335×10⁹ км³ (NOAA). Өнөөгийн туйлын мөсөн бүрхүүлийн ус ≈ 3×10⁶ км³ ≈ 20 м жигд давхарга (MARSIS/SHARAD, ойролцоо).
   Газрууд: Езеро (18.4° х.ө., 77.7° з.у.; бэлчир), Гейл (5.4° ө.ө., 137.8° з.у.; нуурын хурдас), Арес хөндий (Pathfinder, 19.1° х.ө., 33.2° б.у.), Касей хөндий, Эберсвальд бэлчир — USGS Gazetteer. */
const MO_SITES = [["Езеро тогоо · голын бэлчир", 18.4, 77.7], ["Гейл тогоо · нуурын хурдас", -5.4, 137.8], ["Арес хөндий · үерийн суваг", 19.1, -33.2], ["Касей хөндий · аварга үер", 24.6, -65], ["Эберсвальд · бэлчир", -24, -33.3], ["Эллада хотгор", -42.4, 70.5], ["Хойд их тал", 68, -30]];
const MO_PRE = { deu: ["Дейтеронилийн эрэг (−3.79 км)", -3.79], ara: ["Арабын эрэг (−2.09 км)", -2.09], earth: ["Дэлхийн далайтай тэнцэх эзэлхүүн", null], dry: ["Өнөөгийн хуурай Ангараг", -7.5] };
MODES.m12 = { title: "Усны ул мөр", scene: { unit: 1e6, sky: { mw: 0.5 }, ambient: 0.025, clock: { show: true, rate: 0 } }, make(S, X) {
  const T = S.T, K = tools(S), GW = 720, GH2 = 360, NC = GW * GH2, tv = new T.Vector3(), topo = marsTopo(S, GW, GH2), mask = new Uint8Array(NC), mdat = new Uint8Array(NC), stack = new Int32Array(NC), cw = new Float32Array(GH2), YSEED = Math.round((GH2 * 35) / 180);
  let sw = 0; for (let y = 0; y < GH2; y++) { cw[y] = Math.cos((0.5 - (y + 0.5) / GH2) * PI); sw += cw[y] * GW; }
  const mars = S.planet("mars", { r: RMU, pole: [0, 1, 0] }); S.star({ k: "sun", n: "Нар", r: 695.7, pos: [140000, 70000, 165000], temp: 5772 });
  const mtx = new T.DataTexture(mdat, GW, GH2, T.RedFormat, T.UnsignedByteType); mtx.magFilter = mtx.minFilter = T.LinearFilter; mtx.wrapS = T.RepeatWrapping; mtx.needsUpdate = true; S.onDispose(() => mtx.dispose());
  const u = { uTopo: { value: topo.tex }, uMask: { value: mtx }, uLvl: { value: -3.8 }, uCal: { value: new T.Vector2(MOLA_A, MOLA_B * 255) }, uSun: { value: new T.Vector3() }, uLight: { value: new T.Color(1, 1, 1) } };
  const sea = new T.Mesh(new T.SphereGeometry(RMU * 1.0018, 128, 80), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: "varying vec3 vP; varying vec3 vO; varying vec3 vN; void main(){ vO = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform sampler2D uTopo; uniform sampler2D uMask; uniform float uLvl; uniform vec2 uCal; uniform vec3 uSun; uniform vec3 uLight; varying vec3 vP; varying vec3 vO; varying vec3 vN;\n" +
      "void main(){ vec3 n = normalize(vO); vec2 uv = vec2(atan(-n.z, n.x) / 6.2831853 + 0.5, asin(clamp(n.y, -1.0, 1.0)) / 3.14159265 + 0.5); float tr = (texture2D(uTopo, uv).r * 2.0 + texture2D(uTopo, uv + vec2(0.0022, 0.0)).r + texture2D(uTopo, uv - vec2(0.0022, 0.0)).r + texture2D(uTopo, uv + vec2(0.0, 0.0035)).r + texture2D(uTopo, uv - vec2(0.0, 0.0035)).r) / 6.0; float h = uCal.x + uCal.y * tr; float dep = uLvl - h; float w = smoothstep(0.0, 0.1, dep) * smoothstep(0.3, 0.6, texture2D(uMask, uv).r); if (w < 0.01) discard;\n" +
      "  vec3 N = normalize(vN); vec3 Lv = normalize(uSun - vP); vec3 V = normalize(-vP); float dif = max(dot(N, Lv), 0.0); vec3 c = mix(vec3(0.07, 0.34, 0.46), vec3(0.008, 0.05, 0.2), smoothstep(0.0, 2.5, dep)); c += vec3(0.25, 0.3, 0.3) * (1.0 - smoothstep(0.0, 0.18, dep));\n" +
      "  vec3 col = c * (uLight * dif + 0.03) + uLight * pow(max(dot(N, normalize(Lv + V)), 0.0), 70.0) * 0.5 * step(0.0, dot(N, Lv)); gl_FragColor = vec4(col, w * 0.94);" + SP.GLSL.END + "}" }));
  sea.renderOrder = 60; sea.visible = false; S.root.add(sea); S.lit(sea);
  const sites = MO_SITES.map((s, i) => { const p = P3(new T.Vector3(), s[1] * D2R, s[2] * D2R, RMU * 1.015); S.target({ k: "s" + i, n: s[0], pos: P3(new T.Vector3(), s[1] * D2R, s[2] * D2R, RMU), r: 0.5 }); return { p, m: S.mark(() => K.front(p, mars), s[0], { color: "#fde68a" }), wet: false }; });
  let st = { f: 0, V: 0, gel: 0, dmax: 0 }, recs = [], vi = 0, hyp = null;
  const lvl = () => clamp(+X.p.lvl, -7.5, 6), north = () => X.p.mode !== "all";
  function flood(L, nb, write) { // → [талбайн хувь, эзэлхүүн км³, хамгийн гүн км]; write — маск, бүтцийг шинэчлэх эсэх
    const h = topo.h; let n = 0, a = 0, V = 0, dm = 0;
    if (nb) { mask.fill(0); let sp = 0, j; for (let i = 0; i < YSEED * GW; i++) if (h[i] < L) { mask[i] = 1; stack[sp++] = i; }   // үр: 55° х.ө.-өөс хойших нам дор тал
      while (sp > 0) { const i = stack[--sp], x = i % GW, y = (i - x) / GW; j = y * GW + ((x + 1) % GW); if (!mask[j] && h[j] < L) { mask[j] = 1; stack[sp++] = j; } j = y * GW + ((x + GW - 1) % GW); if (!mask[j] && h[j] < L) { mask[j] = 1; stack[sp++] = j; }
        if (y > 0) { j = i - GW; if (!mask[j] && h[j] < L) { mask[j] = 1; stack[sp++] = j; } } if (y < GH2 - 1) { j = i + GW; if (!mask[j] && h[j] < L) { mask[j] = 1; stack[sp++] = j; } } } }
    for (let y = 0; y < GH2; y++) { const c = cw[y], o = y * GW; for (let x = 0; x < GW; x++) { const i = o + x, wet = nb ? mask[i] : h[i] < L ? 1 : 0; if (write) mdat[(GH2 - 1 - y) * GW + x] = wet ? 255 : 0; if (wet) { a += c; const d = L - h[i]; V += d * c; if (d > dm) dm = d; n++; } } }
    return [a / sw, (V / sw) * MARS_AREA, dm]; }
  function apply() { const L = lvl(), r = flood(L, north(), true); st = { f: r[0], V: r[1], gel: (r[1] / MARS_AREA) * 1000, dmax: r[2] }; mtx.needsUpdate = true; u.uLvl.value = L; sea.visible = topo.ok && L > MOLA_MIN + 0.05;
    let h = "<h5>Усны түвшин " + (L >= 0 ? "+" : "") + L.toFixed(2) + " км</h5><table>"; sites.forEach((q, i) => { const s = MO_SITES[i], hh = topo.at(s[1] * D2R, s[2] * D2R), gx = Math.min(GW - 1, Math.floor((s[2] / 360 + 0.5) * GW)), gy = Math.min(GH2 - 1, Math.floor((0.5 - s[1] / 180) * GH2)), wet = north() ? !!mask[gy * GW + gx] : hh < L; q.wet = wet; h += row2(s[0].split(" · ")[0], wet ? "усан дор " + fmt.num(L - hh, 2) + " км" : hh < L ? "тусгаар хотгор" : "хуурай (+" + fmt.num(hh - L, 2) + " км)"); });
    S.card(h + "</table><small>" + (topo.ok ? "MOLA өндрийн зургаар" : "Өндрийн зураг ачаалагдаагүй — бүдүүвч рельеф") + "</small>"); sites.forEach((q) => q.m.show(!!X.p.marks)); S.V.wake(); }
  function preset(k) { const p = MO_PRE[k] || MO_PRE.deu; let L = p[1]; if (L == null) { let a = -8, b = 6; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (flood(m, false, false)[1] < 1.335e9) a = m; else b = m; } L = +((a + b) / 2).toFixed(2); } X.setParam("lvl", L); apply(); }
  const VW = [[0.4, 0.78, 0.58], [-0.6, 0.25, 0.75], [0.35, -0.45, -0.82], [0.05, 1, 0.12]];
  function view(sec) { const d = VW[vi % VW.length], l = Math.hypot(d[0], d[1], d[2]), k = (RMU * 3.3) / l; S.view({ focus: mars, pos: [d[0] * k, d[1] * k, d[2] * k], target: [0, 0, 0] }, sec); }
  topo.ready(() => { hyp = null; if (X.p.pre) preset(X.p.pre); else apply(); });
  S.clock.text = () => "Усны түвшин " + lvl().toFixed(2) + " км · гадаргын " + (st.f * 100).toFixed(1) + " % усан дор · " + fmt.num(st.V / 1e6, 3) + " сая км³";
  S.nav.distFmt = () => fmt.dist(Math.max(0, K.cam(tv).length() - RMU) * 1e6, 3) + " өндөрт";
  return {
    goal: "Ангарагийн хотгоруудыг усаар «дүүргэж» <b>эртний далай</b> хэр том байж болохыг MOLA өндрийн өгөгдлөөр хэмжинэ: усан дор орох талбай, усны эзэлхүүн, гаригийг жигд бүрхэх давхаргын зузааныг тооцож, голын бэлчир, үерийн сувгууд эргийн шугамтай таарах эсэхийг шалгана.",
    kit: ["Ангарагийн 3D загвар + MOLA өндрийн зураг", "Усны түвшний удирдлага (−7.5 … +4 км)", "Талбай, эзэлхүүн тооцоологч (0.5°-ын тор)", "Усны ул мөртэй газруудын тэмдэглэгээ"],
    theory: "Ус хамгийн нам газарт хуримтлагдана. Түвшин L-ээс доош орших гадаргын хэсэг усан дор орно: <b>V = Σ (L − h)·ΔA</b>.<br><b>GEL</b> (global equivalent layer) = V / A<sub>гариг</sub> — усыг бүх гаригт жигд тараахад үүсэх давхаргын зузаан. Дэлхийн далай: GEL ≈ 2.6 км.<br>Хойд нам дор тал нэг том сав үүсгэдэг; түүний захаар хоёр «эргийн шугам» ажиглагддаг: Дейтеронил (−3.79 км) ба Араб (−2.09 км).<br>Ус байсны баримт: салаалсан хөндийн сүлжээ, үерийн аварга суваг, бэлчир, шаварлаг эрдэс, хайрга (Curiosity, Perseverance).<br>Өнөөдөр даралт 6 мбар тул шингэн ус тогтохгүй — үлдсэн ус туйлын мөс, хөрсний мөс хэлбэрээр байна.",
    safety: "Өнөөгийн рельефийг ашигласан: 3.5 тэрбум жилийн дотор Тарсисын өргөгдөл, тогоо, хурдас гадаргыг өөрчилсөн тул эртний эрэг яг энэ түвшинд байгаагүй байж болно. Өндрийн зураг ≈ 30 км нарийвчлалтай (8 бит, калибровкийн алдаа ≈ ±0.3 км) — жижиг тогоон нуурууд (Езеро, Гейл) нарийн гарахгүй. Далай байсан эсэх нь шинжлэх ухааны таамаглал.",
    steps: ["«Дейтеронилийн эрэг» түвшнийг сонгож хойд далайн хэлбэрийг хойд туйлаас хар.", "«Бүртгэх» товчоор талбай, эзэлхүүн, GEL-ийг хүснэгтэд оруул; ном зохиолын 2.3×10⁷ км³-тэй харьцуул.", "Түвшнийг Арабын эрэг болгож давт. Арес, Касей хөндийн адаг усан дор орсон уу?", "«Бүх хотгор» горимд Эллада, Аргир зэрэг тусгаар хотгорыг дүүргэ.", "«Дэлхийн далайтай тэнцэх эзэлхүүн»-ийг сонгож Ангараг хэр живэхийг хар."],
    params: [
      { k: "pre", n: "Эргийн шугамын таамаглал", opts: Object.keys(MO_PRE).map((k) => [k, MO_PRE[k][0]]), v: "deu" },
      { k: "lvl", n: "Усны түвшин (MOLA)", u: "км", min: -7.5, max: 4, step: 0.05, v: -3.8 },
      { k: "mode", n: "Дүүргэх арга", opts: [["north", "Хойд далай (холбогдсон сав)"], ["all", "Бүх хотгор"]], v: "north" },
      { k: "marks", n: "Усны ул мөртэй газрууд", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "view", n: "Харах өнцгийг солих", icon: "eye" }],
    chart: { x: "Усны түвшин, км (MOLA)", y: "Усан дор орсон талбай, %", type: "line", series: [{ n: "Хэмжилт (хойд далай)", c: "#2563eb" }, { n: "Гипсометрийн муруй (бүх хотгор)", c: "#94a3b8" }, { n: "Хэмжилт (бүх хотгор)", c: "#d97706" }] },
    cols: ["Түвшин, км", "Арга", "Талбай, %", "Талбай, сая км²", "Эзэлхүүн, сая км³", "GEL, м", "Хамгийн гүн, км"],
    reset() { recs = []; vi = 0; hyp = null; preset(MO_PRE[X.p.pre] ? X.p.pre : "deu"); view(0); },
    onParam(k) { if (k === "pre") { preset(X.p.pre); X.step(0); } else { apply(); if (k === "mode") X.step(3); } },
    onAction(k) {
      if (k === "view") { vi++; view(1.4); return; }
      const L = lvl(); X.row([+L.toFixed(2), north() ? "хойд далай" : "бүх хотгор", +(st.f * 100).toFixed(1), +((st.f * MARS_AREA) / 1e6).toFixed(1), +(st.V / 1e6).toFixed(2), +st.gel.toFixed(0), +st.dmax.toFixed(2)]);
      recs.push([+L.toFixed(2), +(st.f * 100).toFixed(1), north() ? 0 : 2]); recs.sort((a, b) => a[0] - b[0]);   // арга бүр тусдаа муруй (0 — хойд далай, 2 — бүх хотгор)
      for (const s of [0, 2]) X.plotSet(s, recs.filter((r) => r[2] === s).map((r) => [r[0], r[1]])); X.step(1);
      if (recs.length >= 4) { if (!hyp) { hyp = []; for (let q = -8; q <= 4.01; q += 0.5) hyp.push([q, +(flood(q, false, false)[0] * 100).toFixed(1)]); flood(lvl(), north(), false); } X.plotSet(1, hyp); X.step(4);
        X.result("<b>Эртний далайн хэмжээ:</b> Дейтеронилийн эрэг (−3.79 км) хүртэл дүүргэхэд хойд тал нэг том далай болж гадаргын ≈ " + (flood(-3.79, true, false)[0] * 100).toFixed(0) + " %-ийг эзэлнэ; эзэлхүүн нь хэдэн арван сая км³ — Дэлхийн далайн (1 335 сая км³) хэдхэн хувь, гаригийг жигд бүрхвэл хэдэн зуун метр зузаан давхарга. Арес, Касей зэрэг үерийн сувгууд яг энэ савны зах руу цутгадаг. Өнөөдөр туйлын мөсөнд ердөө ≈ 20 м давхаргын ус үлдсэн: бусад нь соронзон орноо алдсаны дараа нарны салхинд хийсэж сансарт алдагдсан эсвэл хөрсний гүнд хөлдсөн. Гипсометрийн муруйн хоёр шат — нам хойд тал ба өндөр өмнөд өндөрлөг — «дихотоми»-г харуулна."); flood(lvl(), north(), true); }
    },
    read() { return [["Усны түвшин", lvl().toFixed(2), "км"], ["Усан дор", (st.f * 100).toFixed(1), "%"], ["Эзэлхүүн", fmt.num(st.V / 1e6, 3), "сая км³"], ["Жигд давхарга (GEL)", fmt.num(st.gel, 3), "м"], ["Дэлхийн далайн", ((st.V / 1.335e9) * 100).toFixed(1), "%"], ["Хамгийн гүн", st.dmax.toFixed(2), "км"]]; },
    snap: () => ({ vi }), load(s) { if (Number.isFinite(s.vi)) vi = Math.abs(s.vi | 0) % 4; },
  };
} };

/* ======================= бүртгэл ======================= */
L.sim("plt", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
