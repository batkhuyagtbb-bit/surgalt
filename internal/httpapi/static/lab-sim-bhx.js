/* surgalt.mn — сансар судлалын хөдөлгүүр «bhx»: «Хар нүх ба нейтрон од» салбарын 2-р хэсэг (blackhole-9 … blackhole-15). Kit: lab-sim-spk.js (SGSpace).
   m01 — Хар нүхний үүсэл: одны анхны массыг сонгон нурааж, үлдэгдэл (цагаан одой / нейтрон од / хар нүх)-ийн масс, радиусыг бүртгэн босгыг олно
   m02 — Хар нүхний мөргөлдөөн: хос хар нүхний ойртон мушгирах хөдөлгөөн (Петерсийн томьёо); нийлэх хугацаа t ∝ a⁴, цацарсан энерги, эцсийн масс
   m03 — Нейтрон одны бүтэц: зүсэлттэй загварт зонд буулгаж ρ(гүн)-ийг хэмжинэ; царцдас, нейтрон дуслах цэг, цөмийн нягт
   m04 — Пульсар: эргэдэг радио цацрагийн импульсийг цаглаж P, 10 жилийн зайтай хэмжилтээс Ṗ → нас, соронзон орон, эргэлтийн алдагдал
   m05 — Магнетар: соронзон орныг зайгаар хэмжиж B ∝ r⁻³ хуулийг гаргана; аюулгүй зай; оддын газар хөдлөлт — аварга дэлбэрэлтийн энерги
   m06 — Гравитацийн долгион: LIGO/Virgo-гийн дохионы давтамжийн өсөлтөөс «чирп» массыг, далайцаас зайг, хоцрогдлоос чиглэлийг тогтооно
   m07 — Хар нүх ба оддын харилцан үйлчлэл: одыг хар нүхний хажуугаар өнгөрүүлж түрлэгийн задралыг (TDE) судална; буцаж унах урсгал Ṁ ∝ t⁻⁵ᐟ³
   Нэгж: m01 — шахсан масштаб; m02 — 1 км; m03–m05 — 1 км; m06 — 1000 км; m07 — 1 R☉. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const CC = C.c || 299792458, GMS = C.G * C.Msun, RSM = 2 * GMS / (CC * CC), TSUN = GMS / (CC * CC * CC);   // rₛ(1 M☉) = 2953 м; GM☉/c³ = 4.925 мкс
const YEAR = 365.25 * 86400, MU0 = 4e-7 * Math.PI, RSUN = 6.957e8, PC = 3.0857e16;
const MODES = {};
const n3 = (v, s = 3) => +(+v).toPrecision(s);
const tf = (s, sig = 3) => { const a = Math.abs(s); if (!Number.isFinite(a)) return "∞"; return a < 1e-3 ? fmt.num(s * 1e6, sig) + " мкс" : a < 1 ? fmt.num(s * 1e3, sig) + " мс" : a < 120 ? fmt.num(s, sig) + " с" : a < 7200 ? fmt.num(s / 60, sig) + " мин" : a < 172800 ? fmt.num(s / 3600, sig) + " ц" : a < 2 * YEAR ? fmt.num(s / 86400, sig) + " хоног" : fmt.num(s / YEAR, sig) + " жил"; };
const big = (v, s = 3) => (Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-3 && v !== 0) ? fmt.sci(v, s) : fmt.num(v, s));
// хамгийн бага квадратын шулуун: y = k·x + b
const lsq = (pts) => { let n = pts.length, sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; } const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-30) return null; const k = (n * sxy - sx * sy) / d; return { k, b: (sy - k * sx) / n }; };
// Kit-ийн линзэн зургийн (hi) дээр өөрийн объектыг гаргах: transparent + renderOrder ≥ 50
const over = (o, ord = 60, dt = true) => { o.traverse((m) => { if (!m.material) return; for (const mt of Array.isArray(m.material) ? m.material : [m.material]) { mt.transparent = true; if (!dt) mt.depthTest = false; } m.renderOrder = ord; }); return o; };
// урьдчилан зай авсан мөр (кадр бүр геометр үүсгэхгүй)
const trail = (S, n, color, op = 0.9, ord = 60) => {
  const T = S.T, g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const l = new T.Line(g, new T.LineBasicMaterial({ color: S.col(color), transparent: true, opacity: op, depthWrite: false })); l.frustumCulled = false; l.renderOrder = ord; S.root.add(l); let c = 0;
  return { l, push(x, y, z) { if (c >= n) return false; a[c * 3] = x; a[c * 3 + 1] = y; a[c * 3 + 2] = z; c++; g.setDrawRange(0, c); g.attributes.position.needsUpdate = true; return true; }, clear() { c = 0; g.setDrawRange(0, 0); } };
};
// хөдөлгөөнт цэгүүд (kit-ийн S.points нь байрлалыг шинэчлэх боломжгүй тул)
const dyn = (S, n, px, ord = 60) => {
  const T = S.T, g = new T.BufferGeometry(), a = new Float32Array(n * 3), c = new Float32Array(n * 3).fill(1); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setAttribute("color", new T.BufferAttribute(c, 3));
  const m = new T.Points(g, new T.PointsMaterial({ size: px, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false })); m.frustumCulled = false; m.renderOrder = ord; S.root.add(m);
  return { m, a, c, n, commit() { g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; S.V.wake(); } };
};
// картын доторх жижиг осциллограф (canvas): draw([{a: Float32Array, c: өнгө}], толгой индекс, доод, дээд)
const scope = (h = 58) => {
  const cv = document.createElement("canvas"), W = 452, H = h * 2; cv.width = W; cv.height = H; cv.style.width = "100%"; cv.style.height = h + "px"; cv.style.marginTop = "6px"; cv.style.borderRadius = "6px"; cv.style.background = "rgba(0,0,0,.5)"; cv.style.display = "block";
  const c = cv.getContext("2d"); let last = 0;
  return { cv, attach(el) { if (el && cv.parentNode !== el) el.append(cv); },
    draw(ser, head, lo, hi, force) { const now = performance.now(); if (!force && now - last < 70) return; last = now; c.clearRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.18)"; c.lineWidth = 1; c.beginPath(); const y0 = H - (0 - lo) / (hi - lo) * H; c.moveTo(0, y0); c.lineTo(W, y0); c.stroke();
      for (const s of ser) { const n = s.a.length; c.strokeStyle = s.c; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < n; i++) { const v = s.a[(head + 1 + i) % n], x = i / (n - 1) * W, y = H - clamp((v - lo) / (hi - lo), 0, 1) * H; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); } } };
};
// ажиглалтын хөлөг (17 эд анги): Y тэнхлэг — антенны чиглэл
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
// нейтрон одны радиус (км) — ердийн төлөвийн тэгшитгэлийн (APR маягийн) ойролцоолол: 1.0–1.8 M☉-д ≈ 12 км, дээд масс ≈ 2.2 M☉
const nsR = (M) => 12.2 - 0.25 * (M - 1.4) - 10 * Math.max(0, M - 1.8) ** 2;

/* ======================= m01 — Хар нүхний үүсэл =======================
   Хялбаршуулсан хувь заяаны загвар (Нарны металлын агууламжид): M < 8 M☉ → цагаан одой, M_wd = 0.109·M + 0.394 (Kalirai et al. 2008);
   8–20 M☉ → II төрлийн хэт шинэ + нейтрон од 1.2–1.75 M☉; 20–40 M☉ → хэт шинэ + буцаж уналт → хар нүх; ≥ 40 M☉ → шууд нуралт (Fryer et al. 2012-ын чанарын зураглал).
   Одны салхины массын алдагдал металлын агууламжаас хамаарна; хос тогтворгүйн улмаас M_bh ≲ 45 M☉. */
function fate(M, lowZ) {
  const life = 1e10 * Math.pow(M, -2.5) + (M > 15 ? 3e6 : 0);
  if (M < 8) { const m = 0.109 * M + 0.394, R = 0.0126 * 695700 * Math.cbrt(1 / m) * Math.sqrt(1 - Math.pow(m / 1.44, 4 / 3)); return { t: "wd", how: "pn", m, R, core: m, life }; }
  if (M < 20) { const m = 1.2 + 0.045 * (M - 8); return { t: "ns", how: "sn", m, R: nsR(m), core: 1.3 + 0.03 * (M - 8), life }; }
  const pre = lowZ ? 0.92 * M : 20 + 0.12 * (M - 20), f = clamp(0.1 + 0.9 * (M - 20) / 20, 0.1, 1), m = Math.min(1.8 + f * (pre - 1.8), 45);
  return { t: "bh", how: M >= 40 ? "direct" : "sn", m, R: RSM / 1e3 * m, core: Math.min(1.7 + 0.02 * (M - 20), 2.5), life, pre };
}
const FN = { wd: "Цагаан одой", ns: "Нейтрон од", bh: "Хар нүх" }, HOW = { pn: "гаригийн мананцар (дэлбэрэлтгүй)", sn: "хэт шинэ одны дэлбэрэлт", direct: "шууд нуралт (дэлбэрэлтгүй)" };
MODES.m01 = { title: "Хар нүхний үүсэл", scene: { unit: 0, clock: { rate: 0, show: true }, sky: { mw: 0.6 }, fly: { base: 30 } }, make(S, X) {
  const prog = S.star({ k: "prog", n: "Од (нуралтын өмнө)", r: 30, temp: 3600, spots: 0.35 });
  const wd = S.star({ k: "wd", n: "Цагаан одой", r: 1.1, temp: 26000, corona: false, light: false, gain: 1.5, spots: 0 });
  const ns = S.star({ k: "ns", n: "Нейтрон од", r: 0.6, temp: 40000, corona: false, light: false, gain: 1.8, spots: 0 });
  const bh = S.blackHole({ k: "bh", n: "Хар нүх", rs: 0.5, disk: { in: 3, out: 9 }, hot: "#ffe2b4", cool: "#ff4a10", gain: S.lo ? 0.6 : 0.9 });
  S.glow(wd, { size: 9, color: "#cfe0ff", k: 0.7, fall: 3 }); S.glow(ns, { size: 7, color: "#9fc4ff", k: 1.1, fall: 3 });
  const pn = S.nebula({ type: "planetary", r: 120, seed: 5, stars: 0 }), snr = S.nebula({ type: "remnant", r: 170, seed: 9, stars: 0, n: S.lo ? 340 : 1000, gain: 1.3 });
  const flash = S.glow([0, 0, 0], { size: 1, color: "#d6e6ff", k: 0, fall: 2.2 }), FU = flash.material.uniforms;
  let st = "pre", ta = 0, fa = null, seen = {}, nrow = 0, M0 = 25;
  const vis = (b, v) => { if (b.visible !== v) b.show(v); };
  const look = (M) => (M < 8 ? [24 + 2 * M, 3700] : (+X.p.z === 1 && M >= 25) ? [30, 21000] : M < 40 ? [44 + 0.9 * (M - 8), 3500] : [24, 30000]);
  const neb = (o, s) => { o.g.visible = s > 0; if (s > 0) { o.g.scale.setScalar(s); o.glow.u.uScale.value = s; } };
  S.clock.text = () => (st === "pre" ? "Нуралтын өмнөх од · нас ≈ " + big(fate(+X.p.m, +X.p.z === 1).life, 2) + " жил" : st === "run" ? "Нуралт: " + HOW[fa.how] : "Үлдэгдэл: " + FN[fa.t]);
  function card() {
    const M = st === "pre" ? +X.p.m : M0, f = st === "pre" ? fate(M, +X.p.z === 1) : fa, d = st === "done", rs = RSM / 1e3 * f.m;
    S.card("<h5>" + fmt.num(M, 3) + " M☉ од</h5><table><tr><td>Амьдрах хугацаа</td><td>" + big(f.life, 2) + " жил</td></tr><tr><td>Нурах цөмийн масс</td><td>" + fmt.num(f.core, 3) + " M☉</td></tr><tr><td>Төгсгөл</td><td>" + (d ? HOW[f.how] : "?") + "</td></tr><tr><td>Үлдэгдэл</td><td>" + (d ? "<b>" + FN[f.t] + "</b>" : "?") + "</td></tr><tr><td>Масс</td><td>" + (d ? fmt.num(f.m, 3) + " M☉" : "?") + "</td></tr><tr><td>Радиус R</td><td>" + (d ? fmt.num(f.R, 3) + " км" : "?") + "</td></tr><tr><td>rₛ = 2GM/c²</td><td>" + (d ? fmt.num(rs, 3) + " км" : "?") + "</td></tr></table><small>" + (d ? (f.t === "bh" ? "R = rₛ — гэрэл ч гарч чадахгүй" : "R/rₛ = " + fmt.num(f.R / rs, 3) + " — хаяанаасаа том тул хар нүх биш") : "«Нураах»-ыг дарж одны төгсгөлийг үз") + "</small>");
  }
  function apply() {
    const [r0, T0] = look(st === "pre" ? +X.p.m : M0);
    if (st === "pre") { vis(prog, true); prog.setR(r0); prog.setTemp(T0); prog.u.uGain.value = 1.2; vis(wd, false); vis(ns, false); vis(bh, false); neb(pn, 0); neb(snr, 0); flash.visible = false; return; }
    const rem = fa.t === "wd" ? wd : fa.t === "ns" ? ns : bh;
    if (fa.how === "pn") { const u = clamp(ta / 4, 0, 1), e = u * u * (3 - 2 * u); neb(pn, 0.05 + 0.95 * e); if (u < 1) { vis(prog, true); prog.setR(lerp(r0, 1.1, e)); prog.setTemp(lerp(T0, 26000, e * e)); } else { vis(prog, false); vis(wd, true); } flash.visible = false; }
    else if (fa.how === "sn") { const tb = ta - 0.8; if (tb < 0) { vis(prog, true); prog.setR(r0 * (1 - 0.25 * (ta / 0.8) ** 2)); } else { vis(prog, false); vis(rem, true); flash.visible = true; FU.uK.value = 30 * Math.exp(-tb / 1.1); FU.uSize.value = 60 + 520 * (1 - Math.exp(-tb / 0.8)); neb(snr, 0.03 + 0.97 * (1 - Math.exp(-tb / 2.6))); } }
    else { const u = clamp(ta / 2.5, 0, 1); if (u < 1) { vis(prog, true); prog.setR(r0 * Math.pow(1 - u, 0.7) + 0.02); prog.u.uGain.value = 1.2 * (1 - 0.8 * u); flash.visible = false; } else { vis(prog, false); vis(bh, true); flash.visible = true; FU.uK.value = 4 * Math.exp(-(ta - 2.5) / 0.5); FU.uSize.value = 50; } }
    S.V.wake();
  }
  function finish() {
    st = "done"; card(); X.step(2); const f = fa, rs = RSM / 1e3 * f.m, v = Math.min(1, Math.sqrt(rs / f.R));
    X.row([M0, +X.p.z === 1 ? "0.1 Z☉" : "Z☉", FN[f.t], n3(f.m), n3(f.R, 3), n3(v, 3)]); X.plot(f.t === "wd" ? 0 : f.t === "ns" ? 1 : 2, M0, n3(f.m)); seen[f.t] = 1; nrow++;
    if (nrow >= 4 && seen.wd && seen.ns && seen.bh) { X.step(4); X.result("Одны төгсгөлийг <b>анхны масс</b> нь шийднэ: ≈ 8 M☉-ээс хөнгөн од гаригийн мананцар хаяж <b>цагаан одой</b> (≤ 1.44 M☉) болно; 8–20 M☉-ийн од хэт шинэ болж дэлбэрээд <b>нейтрон од</b> (R ≈ 12 км, гадаргын зугтах хурд ≈ 0.6c) үлдээнэ; ≈ 20 M☉-ээс хүнд одны цөм нейтрон одны дээд хязгаар (≈ 2.2 M☉)-аас давж, R = rₛ = 2GM/c² болтол нурна — <b>хар нүх</b>, зугтах хурд = c. Металл багатай од салхиар масс бага алддаг тул илүү хүнд хар нүх үлдээнэ."); }
  }
  return {
    goal: "Хар нүх хаанаас гардаг вэ? Янз бүрийн масстай одыг амьдралынх нь төгсгөлд <b>нурааж</b>, юу үлдэхийг ажиглана: цагаан одой, нейтрон од эсвэл хар нүх. Үлдэгдлийн масс, радиус, гадаргын зугтах хурдыг бүртгэж, <b>хар нүх үүсэх массын босгыг</b> туршилтаар олно.",
    kit: ["Одны загвар (1–100 M☉, нуралтын өмнөх шат)", "Металлын агууламжийн сонголт (Z☉ ба 0.1 Z☉)", "Үлдэгдлийн масс, радиус хэмжигч", "Тооцоолуур: rₛ = 2GM/c², v = c·√(rₛ/R)"],
    theory: "Од цөмийнхөө түлшийг дуусгахад даралт таталцлыг тэнцвэржүүлж чадахгүй болж цөм нь <b>нурна</b>.<br><b>Цагаан одой:</b> электроны бөхжсөн даралт тэснэ; дээд хязгаар нь Чандрасекарын масс <b>1.44 M☉</b>.<br><b>Нейтрон од:</b> цөм 1.44 M☉-ээс хүнд бол электрон протонд шахагдан нейтрон үүсч, нейтроны даралт нуралтыг ≈ 12 км радиуст зогсооно; гадна давхарга хэт шинэ болон дэлбэрнэ. Дээд хязгаар (Толмен–Оппенгеймер–Волков) ≈ <b>2.2 M☉</b>.<br><b>Хар нүх:</b> үүнээс хүнд цөмийг юу ч зогсоохгүй. Радиус нь <b>rₛ = 2GM/c² ≈ 2.95 км × (M/M☉)</b>-ээс бага болоход зугтах хурд v = c·√(rₛ/R) гэрлийн хурдад хүрнэ.<br>Одны амьдрах хугацаа ≈ 10¹⁰·(M/M☉)<sup>−2.5</sup> жил — хүнд од хурдан шатна.",
    safety: "Масштаб шахсан: бодит улаан хэт аварга үлдэгдлээсээ хэдэн арван сая дахин том. Үлдэгдлийн массын хамаарал — хялбаршуулсан загвар (дан од, эргэлтгүй); бодит босго 18–25 M☉ орчимд тодорхойгүй, «арал» маягтай. Нуралт бодитоор секундээс бага, мананцрын тэлэлт мянган жил үргэлжилнэ. 0.1 Z☉-д 100 M☉-ээс хүнд одод хос тогтворгүйн дэлбэрэлтээр үлдэгдэлгүй устаж болно — энд тооцоогүй.",
    steps: ["Одны анхны массыг сонго (жишээ нь 25 M☉).", "«Нураах»-ыг дарж цөмийн нуралт, дэлбэрэлтийг ажигла.", "Үлдэгдэл хүснэгтэд бүртгэгдэнэ. «Үлдэгдэл рүү очих»-оор ойртож хар.", "«Шинэ од»-ыг дарж 3, 10, 15, 22, 40, 80 M☉-ийн одоор давт.", "Гурван төрлийн үлдэгдлийг гаргаж, нейтрон од ↔ хар нүхний босго массыг графикаас ол. Металлын агууламжийг өөрчилж харьцуул."],
    params: [{ k: "m", n: "Одны анхны масс", u: "M☉", min: 1, max: 100, step: 1, v: 25 }, { k: "z", n: "Металлын агууламж", opts: [[0, "Нарных шиг (Z☉)"], [1, "Бага (0.1 Z☉)"]], v: 0 }],
    actions: [{ k: "go", n: "Нураах", pri: true, icon: "zap" }, { k: "see", n: "Үлдэгдэл рүү очих", icon: "eye" }, { k: "new", n: "Шинэ од", icon: "reset" }],
    chart: { x: "Анхны масс, M☉", y: "Үлдэгдлийн масс, M☉", type: "scatter", logy: true, series: [{ n: "цагаан одой", c: "#38bdf8" }, { n: "нейтрон од", c: "#a78bfa" }, { n: "хар нүх", c: "#ef4444" }], lines: [{ y: 1.44, n: "Чандрасекар 1.44", c: "#38bdf8" }, { y: 2.2, n: "нейтрон одны дээд масс ≈ 2.2", c: "#a78bfa" }] },
    cols: ["M анхны, M☉", "Z", "Үлдэгдэл", "M, M☉", "R, км", "v зугтах / c"],
    reset() { st = "pre"; ta = 0; fa = null; seen = {}; nrow = 0; apply(); card(); S.frame({ center: [0, 0, 0], w: 380, h: 250, dir: [0.25, 0.3, 1] }, 0); },
    onParam() { if (st === "pre") { apply(); card(); X.step(0); } else X.note("Шинэ утгыг хэрэглэхийн тулд «Шинэ од»-ыг дар."); },
    onAction(k) {
      if (k === "go") { if (st !== "pre") { X.note("Энэ од аль хэдийн нурсан. «Шинэ од»-ыг дар."); return; } M0 = +X.p.m; fa = fate(M0, +X.p.z === 1); st = "run"; ta = 0; X.step(1); card(); return; }
      if (k === "see") { if (st !== "done") { X.note("Эхлээд одыг нураа."); return; } S.goto(fa.t === "wd" ? wd : fa.t === "ns" ? ns : bh, { dist: fa.t === "bh" ? 9 : 7, sec: 2.5 }); X.step(3); return; }
      if (st === "run") return; st = "pre"; ta = 0; apply(); card(); S.goHome();
    },
    tick(dt) { if (st === "pre") return; ta = Math.min(ta + dt, 40); apply(); if (st === "run" && ta > (fa.how === "pn" ? 4.5 : fa.how === "sn" ? 5 : 3.3)) finish(); },
    read() { const f = st === "pre" ? fate(+X.p.m, +X.p.z === 1) : fa, d = st === "done", rs = RSM / 1e3 * f.m;
      return [["Анхны масс", fmt.num(st === "pre" ? +X.p.m : M0, 3), "M☉"], ["Нурах цөм", fmt.num(f.core, 3), "M☉"], ["Үлдэгдэл", d ? FN[f.t] : st === "run" ? "нурж байна…" : "?"], ["Үлдэгдлийн масс", d ? fmt.num(f.m, 3) : "?", "M☉"], ["Радиус R", d ? fmt.num(f.R, 3) : "?", "км"], ["Зугтах хурд", d ? fmt.num(Math.min(1, Math.sqrt(rs / f.R)), 3) : "?", "c"]]; },
    busy: () => st === "run", snap: () => ({ st, ta, M0, z: +X.p.z }),
    load(s) { if (!["pre", "run", "done"].includes(s.st) || !Number.isFinite(s.ta) || !Number.isFinite(s.M0)) return; if (s.st === "pre") { if (st !== "pre") { st = "pre"; apply(); card(); } return; } if (st === "pre") { M0 = clamp(s.M0, 1, 100); fa = fate(M0, s.z === 1); st = "run"; ta = clamp(s.ta, 0, 40); card(); } },
  };
} };

/* ======================= m02 — Хар нүхний мөргөлдөөн =======================
   Геометр нэгж G = c = 1, M = m₁ + m₂ = 1 (урт GM/c² = rₛ(нийт)/2). Петерс (1964): da/dt = −(64/5)·η/a³, η = m₁m₂/M² → нийлэх хүртэл τ = 5a⁴/(256η);
   тойргийн фаз Φ(τ) = Φc − (τ/5)^(5/8)·η^(−3/8). Хаяанууд шүргэлцэх a = 2M-д нийлсэн гэж үзнэ.
   Цацарсан энерги ба эцсийн эргэлт (эргэлтгүй хос, тоон харьцангуйн тохируулга): E/M = (1 − √8/3)·η + 0.5438·η²;  a* = 2√3·η − 3.871·η² + 4.028·η³ (Barausse & Rezzolla 2009). */
const VS_SHEET = `uniform vec4 uA; uniform vec4 uB; uniform float uTau; uniform float uEta; uniform float uAmp; uniform float uSep; uniform float uThc; uniform float uTm; varying vec2 vQ; varying float vH; varying float vR;
float orb(float tau){ return uThc - pow(max(tau, 0.0) / 5.0, 0.625) * pow(uEta, -0.375); }
void main(){ vec3 p = position; vec2 q = p.xz; float y = 0.0;
  y -= uA.z * 9.0 / sqrt(dot(q - uA.xy, q - uA.xy) + uA.w * uA.w);
  y -= uB.z * 9.0 / sqrt(dot(q - uB.xy, q - uB.xy) + uB.w * uB.w);
  float r = length(q), ph = atan(q.y, q.x), tr = uTau + r, A, P;
  if (tr > uTm) { A = pow(256.0 * uEta * tr / 5.0, -0.25); P = orb(tr); } else { float s = uTm - tr; A = 0.5 * exp(-s / 11.0); P = orb(uTm) + 0.27 * s; }
  float w = uAmp * A * cos(2.0 * (ph - P)) * (r * r / (r * r + 4.0 * uSep * uSep + 16.0)) * 40.0 / (r + 40.0);
  vH = w; vQ = q; vR = r; p.y = y + w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
const FS_SHEET = `varying vec2 vQ; varying float vH; varying float vR; uniform float uG; uniform float uHalf;
void main(){ vec2 g = vQ / uG; vec2 fw = fwidth(g); vec2 f = abs(fract(g - 0.5) - 0.5) / max(fw, vec2(1e-5)); float ln = 1.0 - min(min(f.x, f.y), 1.0);
  float fade = smoothstep(uHalf, uHalf * 0.5, vR), dens = clamp(1.25 - max(fw.x, fw.y) * 1.6, 0.0, 1.0);
  vec3 c = mix(vec3(0.14, 0.34, 0.95), vec3(0.5, 0.95, 1.0), clamp(vH * 0.7, 0.0, 1.0)); c = mix(c, vec3(0.75, 0.3, 1.0), clamp(-vH * 0.7, 0.0, 1.0));
  gl_FragColor = vec4(c * ln * fade * dens * 0.85, 1.0);${SP.GLSL.END}}`;
MODES.m02 = { title: "Хар нүхний мөргөлдөөн", scene: { unit: 1000, clock: { rate: 0, show: true }, sky: { mw: 0.55 }, fly: { base: 200 } }, make(S, X) {
  const T = S.T, KM = RSM / 1e3, HALF = 260, SEG = S.lo ? 110 : 230;
  const U = { uA: { value: new T.Vector4(0, 0, 0.5, 1) }, uB: { value: new T.Vector4(0, 0, 0.5, 1) }, uTau: { value: 1e4 }, uEta: { value: 0.25 }, uAmp: { value: 16 }, uSep: { value: 10 }, uThc: { value: 0 }, uTm: { value: 1.25 }, uG: { value: 4 }, uHalf: { value: HALF } };
  const sheet = new T.Mesh(new T.PlaneGeometry(2 * HALF, 2 * HALF, SEG, SEG).rotateX(-Math.PI / 2), new T.ShaderMaterial({ vertexShader: VS_SHEET, fragmentShader: FS_SHEET, uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
  sheet.frustumCulled = false; sheet.renderOrder = 55; S.root.add(sheet);
  const tr1 = trail(S, 2600, "#fdba74", 0.85, 61), tr2 = trail(S, 2600, "#7dd3fc", 0.85, 61);
  let b1 = null, b2 = null, bf = null, m1 = 36, m2 = 29, Mt = 65, eta = 0.25, Lg = 96, tM = 3.2e-4, a0 = 16, tau0 = 1, tauM = 1.25, thc = 0, k = 1, t = 0, st = "ready", a = 16, th = 0, fin = null, dirty = 0, pts = [], lastT = 0, Tm = null, pend = false;
  /* Масс солиход өмнөх хосын цэгүүд саарал цуваанд үлдэнэ (тохируулга зөвхөн одоогийн хосынх); явж буй нийлэлт дуусахад нь хүлээнэ. */
  function park() { for (const p of pts) X.plot(1, n3(p[0], 4), n3(p[1], 4)); pts = []; pend = false; X.plotSet(0, []); }
  const shadow = (b, rs) => { const m = new T.Mesh(new T.SphereGeometry(1, 28, 18), new T.MeshBasicMaterial({ color: 0x000000, transparent: true })); m.scale.setScalar(rs * 2.55); m.renderOrder = 22; b.g.add(m); };
  const mk = (kk, n, rs) => { const b = S.blackHole({ k: kk, n, rs, disk: false, ro: 10, steps: 120 }); if (!S.lo) shadow(b, rs); return b; };
  S.clock.text = () => (st === "merged" ? "Нийлсэн · " : "") + "t = " + tf(Math.min(t, tau0 - tauM) * tM) + " · удаашруулалт ×" + fmt.num(1 / (k * tM), 2);
  const sepAt = (tau) => Math.pow(256 * eta * Math.max(tau, 0) / 5, 0.25), phAt = (tau) => thc - Math.pow(Math.max(tau, 0) / 5, 0.625) * Math.pow(eta, -0.375);
  function uni() { U.uTau.value = tau0 - t; U.uEta.value = eta; U.uThc.value = thc; U.uTm.value = tauM;
    if (st === "merged") { U.uA.value.set(0, 0, fin.Mf / Mt, 2.4 * fin.Mf / Mt); U.uB.value.set(0, 0, 0, 1); U.uSep.value = 0; }
    else { const c = Math.cos(th), s = Math.sin(th), r1 = a * m2 / Mt, r2 = a * m1 / Mt; U.uA.value.set(r1 * c, r1 * s, m1 / Mt, 2.4 * m1 / Mt); U.uB.value.set(-r2 * c, -r2 * s, m2 / Mt, 2.4 * m2 / Mt); U.uSep.value = a; } }
  function place() { const tau = Math.max(tau0 - t, tauM); a = sepAt(tau); th = phAt(tau); const c = Math.cos(th), s = Math.sin(th), r1 = a * m2 / Mt * Lg, r2 = a * m1 / Mt * Lg; if (b1) { b1.pos.set(r1 * c, 0, r1 * s); b2.pos.set(-r2 * c, 0, -r2 * s); } uni(); S.V.wake(); }
  function card() { const f = fin, d = st === "merged";
    S.card("<h5>" + m1 + " + " + m2 + " M☉</h5><table><tr><td>Массын харьцааны η</td><td>" + fmt.num(eta, 3) + "</td></tr><tr><td>rₛ (нийт масс)</td><td>" + fmt.num(KM * Mt, 4) + " км</td></tr><tr><td>Эхний зай a₀</td><td>" + fmt.num(a0 * Lg, 4) + " км</td></tr><tr><td>Эцсийн масс</td><td>" + (d ? "<b>" + fmt.num(f.Mf, 4) + " M☉</b>" : "?") + "</td></tr><tr><td>Цацарсан энерги</td><td>" + (d ? fmt.num(f.E, 3) + " M☉c²" : "?") + "</td></tr><tr><td>Эцсийн эргэлт a*</td><td>" + (d ? fmt.num(f.spin, 3) : "?") + "</td></tr>" + (Tm ? "<tr><td>T (хэмжсэн)</td><td>" + tf(Tm.T) + "</td></tr><tr><td>Кеплерээр жинлэсэн M</td><td>" + fmt.num(Tm.M, 3) + " M☉</td></tr>" : "") + "</table><small>" + (d ? "Оргил чадал ≈ " + fmt.sci(f.Lpk, 2) + " Вт — ажиглагдах орчлонгийн бүх одноос их" : "Тор — орон-цагийн муруйлт ба гравитацийн долгион (дүрслэл)") + "</small>"); }
  function build(keepView) {
    m1 = +X.p.m1; m2 = +X.p.m2; Mt = m1 + m2; eta = m1 * m2 / (Mt * Mt); Lg = KM * Mt / 2; tM = Mt * TSUN; a0 = 2 * +X.p.a0; tau0 = 5 * a0 ** 4 / (256 * eta); tauM = 0.3125 / eta; thc = Math.pow(tau0 / 5, 0.625) * Math.pow(eta, -0.375); k = (tau0 - tauM) / 9; t = 0; st = "ready"; Tm = null; lastT = 0;
    const E = (1 - Math.sqrt(8) / 3) * eta + 0.543763 * eta * eta; fin = { E: E * Mt, Mf: Mt * (1 - E), spin: 2 * Math.sqrt(3) * eta - 3.871 * eta * eta + 4.028 * eta ** 3, Lpk: 1.0e-3 * (4 * eta) ** 2 * 3.628e52 };
    for (const b of [b1, b2, bf]) b?.remove(); b1 = mk("b1", "Хар нүх 1 (" + m1 + " M☉)", KM * m1); b2 = mk("b2", "Хар нүх 2 (" + m2 + " M☉)", KM * m2); bf = mk("bf", "Нийлсэн хар нүх", KM * fin.Mf); bf.show(false);
    sheet.scale.setScalar(Lg); tr1.clear(); tr2.clear(); place(); card(); X.act("pause", { n: "Түр зогсоох" });
    if (!keepView) S.frame({ center: [0, 0, 0], w: a0 * Lg * 5, h: a0 * Lg * 3.1, dir: [0, 0.5, 1] }, 0);
  }
  function merge() {
    st = "merged"; b1.show(false); b2.show(false); bf.show(true); uni(); card(); X.step(2);
    const tms = (tau0 - tauM) * tM * 1e3 * (1 + SP.gauss(S.rnd) * 0.004), akm = a0 * Lg; X.row([m1 + " + " + m2, n3(akm, 4), n3(tms, 4), n3(fin.Mf, 4), n3(fin.E, 3), n3(fin.spin, 3)]);
    pts.push([Math.log10(akm), Math.log10(tms)]); X.plot(0, n3(Math.log10(akm), 4), n3(Math.log10(tms), 4));
    if (pts.length >= 3) { const f = lsq(pts); if (f && Math.abs(pts[pts.length - 1][0] - pts[0][0]) > 0.05) { X.step(4); X.result("lg t – lg a₀ графикийн налуу <b>" + fmt.num(f.k, 3) + "</b> гарлаа — нийлэх хугацаа <b>t ∝ a₀⁴</b> (Петерсийн томьёо t = 5c⁵a⁴ / (256·G³·m₁m₂M)): зайг 2 дахин ихэсгэхэд 16 дахин удаан. " + m1 + " + " + m2 + " M☉ хос нийлэхэд <b>" + fmt.num(fin.E, 3) + " M☉</b> масс (≈ " + fmt.num(fin.E / Mt * 100, 2) + "%) секундийн хэдхэн зууны нэгт гравитацийн долгионы энерги E = Δm·c² = " + fmt.sci(fin.E * C.Msun * CC * CC, 2) + " Ж болж цацарлаа. Эцсийн хар нүх " + fmt.num(fin.Mf, 4) + " M☉, a* ≈ " + fmt.num(fin.spin, 2) + " эргэлттэй."); } }
  }
  return {
    goal: "Хоёр хар нүх бие биеэ тойрохдоо <b>гравитацийн долгион</b> цацруулж энергиэ алдан, мушгиран ойртсоор нэгдэнэ. Эхний зай, массыг өөрчилж <b>нийлэх хугацааг</b> хэмжин t ∝ a⁴ хуулийг шалгаж, нийлэхэд хичнээн масс энерги болж цацрахыг тооцно.",
    kit: ["Хос хар нүх (5–80 M☉ тус бүр), бодит масштаб (1 нэгж = 1 км)", "Орон-цагийн тор: муруйлт ба долгионы дүрслэл", "Секунд хэмжигч (удаашруулсан бичлэг)", "Тойрох үе хэмжигч — Кеплерийн 3-р хуулиар жинлэх", "Тооцоолуур: E = Δm·c²"],
    theory: "Тойрог замын хос масс гравитацийн долгион цацруулж зай нь багасна (Петерс, 1964): <b>da/dt = −(64/5)·G³m₁m₂M / (c⁵a³)</b>, M = m₁ + m₂.<br>Интегралчилбал нийлэх хугацаа <b>t = 5c⁵a⁴ / (256·G³m₁m₂M)</b> — зайн 4 зэрэгт пропорциональ.<br>Тойрох үе Кеплерийн хуулиар T = 2π·√(a³/GM); гравитацийн долгионы давтамж f = 2/T. Ойртох тусам f ба далайц өснө — «чирп».<br>Нийлсний дараа хар нүх «хонх шиг» чичирч тогтворжино. Эцсийн масс нь анхны нийлбэрээс <b>бага</b>: зөрүү Δm·c² нь долгионы энерги (тэнцүү масстай хосод ≈ 4.8%).<br>GW150914 (36 + 29 M☉): 3 M☉ орчим масс 0.2 с-д цацарсан.",
    safety: "Тойрог зам тойрог хэлбэртэй, хар нүхнүүд эргэлтгүй гэж үзсэн; сүүлчийн тойргуудад (a < 6 GM/c²) Петерсийн томьёо ойролцоо, бодит тооцоог тоон харьцангуйн онолоор хийдэг. Торны хонхор ба долгионы өндөр — дүрслэл (бодит хэв гажилт 10⁻²¹ зэрэг). Хар нүхний хэмжээ, зай бодит масштабтай; хугацааг удаашруулсан.",
    steps: ["Хоёр хар нүхний масс, эхний зайг сонго.", "«Эхлүүлэх»-ийг дарж мушгиран ойртохыг ажигла: тойрох үе богиносож, долгион чангарна.", "Нийлэхэд хугацаа, эцсийн масс, цацарсан энерги хүснэгтэд бүртгэгдэнэ.", "Явцын дунд «Тойрох үе хэмжих»-ээр T-г хэмжиж Кеплерийн хуулиар нийт массыг шалга.", "Ижил масстайгаар эхний зайг 3-аас доошгүй өөр утгаар давтаж, графикийн налуугаас t ∝ a⁴-ийг батал."],
    params: [{ k: "m1", n: "Масс m₁", u: "M☉", min: 5, max: 80, step: 1, v: 36 }, { k: "m2", n: "Масс m₂", u: "M☉", min: 5, max: 80, step: 1, v: 29 }, { k: "a0", n: "Эхний зай a₀ (rₛ нийт)", u: "rₛ", min: 4, max: 10, step: 0.5, v: 7 }],
    actions: [{ k: "go", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "pause", n: "Түр зогсоох", icon: "stop" }, { k: "per", n: "Тойрох үе хэмжих", icon: "timer" }],
    chart: { x: "lg a₀ (км)", y: "lg t (мс)", type: "scatter", fit: true, series: [{ n: "нийлэх хугацаа", c: "#f97316" }, { n: "өмнөх масстай хос", c: "#94a3b8" }] },
    cols: ["m₁ + m₂, M☉", "a₀, км", "t нийлэх, мс", "M эцсийн, M☉", "E, M☉c²", "a*"],
    reset() { pts = []; pend = false; dirty = 0; build(); },
    onParam(kk) { if (kk !== "a0" && pts.length) { if (st === "run" || st === "pause") pend = true; else park(); } if (st === "run" || st === "pause") { X.note("Шинэ утга дараагийн «Эхлүүлэх»-ээр хэрэгжинэ."); return; } dirty = 0.35; X.step(0); },
    onAction(kk) {
      if (kk === "go") { if (pend) park(); dirty = 0; build(2 * +X.p.a0 === a0 && +X.p.m1 + +X.p.m2 === Mt); st = "run"; X.step(1); return; }
      if (kk === "pause") { if (st === "run") { st = "pause"; X.act("pause", { n: "Үргэлжлүүлэх" }); } else if (st === "pause") { st = "run"; X.act("pause", { n: "Түр зогсоох" }); } else X.note("Эхлээд «Эхлүүлэх»-ийг дар."); return; }
      if (st === "merged") { X.note("Хар нүхнүүд нийлчихсэн. Дахин эхлүүл."); return; }
      const Ts = TAU * Math.pow(a, 1.5) * tM * (1 + SP.gauss(S.rnd) * 0.01), am = a * Lg * 1e3; Tm = { T: Ts, M: 4 * Math.PI * Math.PI * am ** 3 / (C.G * Ts * Ts) / C.Msun }; card(); X.step(3);
      X.note("a = " + fmt.num(a * Lg, 4) + " км, T = " + tf(Ts) + " → M = 4π²a³/(GT²) = " + fmt.num(Tm.M, 3) + " M☉");
    },
    tick(dt) {
      if (dirty > 0) { dirty -= dt; if (dirty <= 0) build(); }
      if (st === "run") { const t0 = t, t1 = Math.min(t + dt * k, tau0 - tauM), dph = phAt(tau0 - t1) - phAt(tau0 - t0), n = clamp(Math.ceil(dph / 0.09), 1, 500);
        for (let i = 1; i <= n; i++) { t = t0 + (t1 - t0) * i / n; if (n > 1 || t - lastT > 0) { const tau = Math.max(tau0 - t, tauM), aa = sepAt(tau), p = phAt(tau), c = Math.cos(p), s = Math.sin(p), r1 = aa * m2 / Mt * Lg, r2 = aa * m1 / Mt * Lg; tr1.push(r1 * c, 0, r1 * s); tr2.push(-r2 * c, 0, -r2 * s); lastT = t; } }
        place(); if (t >= tau0 - tauM - 1e-9) merge(); }
      else if (st === "merged" && t < tau0 - tauM + 900) { t += dt * Math.max(k, 12); uni(); S.V.wake(); }
    },
    read() {
      if (st === "merged") return [["Эцсийн масс", fmt.num(fin.Mf, 4), "M☉"], ["Цацарсан энерги", fmt.num(fin.E, 3), "M☉c²"], ["…жоулиар", fmt.sci(fin.E * C.Msun * CC * CC, 3), "Ж"], ["Эцсийн эргэлт a*", fmt.num(fin.spin, 3)], ["Хонхны давтамж", fmt.num(0.0843 / (fin.Mf * TSUN), 3), "Гц"], ["Оргил чадал", fmt.sci(fin.Lpk, 2), "Вт"]];
      const tau = tau0 - t; return [["Зай a", fmt.num(a * Lg, 4), "км"], ["a / rₛ(нийт)", fmt.num(a / 2, 3)], ["Тойрох үе T", tf(TAU * Math.pow(a, 1.5) * tM)], ["Долгионы давтамж f = 2/T", fmt.num(1 / (Math.PI * Math.pow(a, 1.5) * tM), 3), "Гц"], ["Харьцангуй хурд", fmt.num(Math.sqrt(1 / a), 3), "c"], ["Нийлэх хүртэл", tf(Math.max(0, tau - tauM) * tM)]]; },
    busy: () => st === "run", snap: () => ({ st, t }),
    load(s) { if (!Number.isFinite(s.t) || !["ready", "run", "pause", "merged"].includes(s.st)) return; if (s.st === "ready") return; if (st === "ready" || st === "pause" || st === "run") { t = clamp(s.t, 0, tau0 - tauM); if (s.st === "merged") { t = tau0 - tauM; place(); if (st !== "merged") merge(); } else { st = s.st; place(); } } },
  };
} };

/* ======================= m03 — Нейтрон одны бүтэц =======================
   Загвар: радиус R(M) = nsR; царцдасын зузаан ΔR ≈ 1.0 км·(R/12)²·(1.4/M); царцдасын нягт — хүснэгтээс (lg ρ-ийн шугаман интерполяци; нейтрон дуслах 4.3×10¹¹ г/см³, царцдас–цөмийн зааг ≈ ρ₀/2 = 1.4×10¹⁴);
   цөм — Толмен VII маягийн ρ(r) = ρcc + Δ·(1 − (r/Rc)²), Δ-г массын нөхцлөөс олно. Цөмийн ханасан нягт ρ₀ = 2.8×10¹⁴ г/см³. Таталцал Ньютоны G·m(r)/r². */
const NSL = [["Гадна царцдас", "#9db4c8", "төмрийн бүлийн цөмүүдийн талст тор, бөхжсөн электрон хий"], ["Дотор царцдас", "#d9a441", "нейтроноор хэт баян цөмүүд + чөлөөт нейтроны хэт урсгал"], ["Гадна цөм", "#e2553a", "нейтроны хэт урсгал шингэн (≈ 5% протон, электрон)"], ["Дотор цөм", "#8b3fb0", "тодорхойгүй: гиперон, мезоны конденсат эсвэл кваркийн бодис"]];
const CRT = [[0, 4], [0.01, 7], [0.08, 9.5], [0.3, 11.633], [0.65, 13.3], [1, 14.146]], RHO0 = 2.8e14, RHOCC = 1.4e14;
function nsModel(M) {
  const R = nsR(M), dR = 1.0 * (R / 12) ** 2 * (1.4 / M), Rc = R - dR, Mc = 0.985 * M, mean = Mc * C.Msun / (4 / 3 * Math.PI * (Rc * 1e3) ** 3) * 1e-3, D = (mean - RHOCC) / 0.4;
  const ric = D > 2 * RHO0 - RHOCC ? Rc * Math.sqrt(1 - (2 * RHO0 - RHOCC) / D) : 0, rs = RSM / 1e3 * M;
  const rho = (r) => { if (r >= Rc) { const x = clamp((R - r) / dR, 0, 1); for (let i = 1; i < CRT.length; i++) if (x <= CRT[i][0]) return Math.pow(10, lerp(CRT[i - 1][1], CRT[i][1], (x - CRT[i - 1][0]) / (CRT[i][0] - CRT[i - 1][0]))); return RHOCC; } return RHOCC + D * (1 - (r / Rc) ** 2); };
  const menc = (r) => { if (r >= Rc) return Mc + (M - Mc) * (r - Rc) / dR; const x = r * 1e3, xc = Rc * 1e3; return 4 * Math.PI * (RHOCC * 1e3 * x ** 3 / 3 + D * 1e3 * (x ** 3 / 3 - x ** 5 / (5 * xc * xc))) / C.Msun; };
  const layer = (r) => (r >= R - 0.3 * dR ? 0 : r >= Rc ? 1 : r >= ric ? 2 : 3);
  return { M, R, dR, Rc, ric, rs, rho, menc, layer, rhoc: RHOCC + D, gs: C.G * M * C.Msun / (R * 1e3) ** 2 / Math.sqrt(1 - rs / R), g: (r) => (r > 1e-6 ? C.G * menc(r) * C.Msun / (r * 1e3) ** 2 : 0) };
}
const VS_NSS = "varying vec3 vN; varying vec3 vO; varying vec3 vP; void main(){ vO = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }";
const FS_NSS = `varying vec3 vN; varying vec3 vO; varying vec3 vP;${SP.GLSL.NOISE}
void main(){ float mu = abs(dot(normalize(vN), normalize(-vP))); float n = fbm(vO * 13.0); vec3 c = vec3(0.6, 0.79, 1.0) * (0.5 + 0.65 * mu) * (0.8 + 0.4 * n) * 1.45; gl_FragColor = vec4(c, 1.0);${SP.GLSL.END}}`;
const FS_NSF = `varying vec3 vO; uniform vec3 uB; uniform float uPr; uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3;${SP.GLSL.NOISE}
float edge(float r, float b){ return smoothstep(0.0, 0.005, abs(r - b)); }
void main(){ float r = length(vO.xy); float n = fbm(vO * 11.0), n2 = fbm(vO * 60.0);
  vec3 c = r > uB.x ? uC0 * (0.75 + 0.5 * n2) : r > uB.y ? uC1 * (0.7 + 0.6 * n2) : r > uB.z ? uC2 * (0.75 + 0.5 * n) : uC3 * (0.8 + 0.5 * n);
  c *= 0.9 + 0.5 * (1.0 - r); c *= 0.35 + 0.65 * edge(r, uB.x) * edge(r, uB.y) * edge(r, uB.z);
  c = mix(c, vec3(0.75, 0.9, 1.0) * 1.5, smoothstep(0.988, 0.998, r)); c += vec3(1.0, 0.95, 0.6) * (1.0 - smoothstep(0.002, 0.007, abs(r - uPr)));
  gl_FragColor = vec4(c, 1.0);${SP.GLSL.END}}`;
MODES.m03 = { title: "Нейтрон одны бүтэц", scene: { unit: 1000, clock: false, sky: { mw: 0.6 }, fly: { base: 10 } }, make(S, X) {
  const T = S.T, A20 = 20 * D2R;
  const nsb = S.star({ k: "ns", n: "Нейтрон од", r: 12, temp: 40000, corona: false, gain: 1.25, spots: 0.12 }); const nsGlow = S.glow(nsb, { size: 60, color: "#9fc4ff", k: 0.35, fall: 3 });
  const cutG = new T.Group(); S.root.add(cutG);
  const FU = { uB: { value: new T.Vector3(0.97, 0.9, 0.6) }, uPr: { value: 0.5 }, uC0: { value: S.col(NSL[0][1]) }, uC1: { value: S.col(NSL[1][1]) }, uC2: { value: S.col(NSL[2][1]) }, uC3: { value: S.col(NSL[3][1]) } };
  const shell = new T.Mesh(new T.SphereGeometry(1, 72, 44, 0, 1.5 * Math.PI), new T.ShaderMaterial({ vertexShader: VS_NSS, fragmentShader: FS_NSS, defines: { OCT: S.lo ? 3 : 4 } }));
  const fmat = new T.ShaderMaterial({ vertexShader: SP.GLSL.VIEW_VS, fragmentShader: FS_NSF, uniforms: FU, defines: { OCT: S.lo ? 3 : 4 }, side: T.DoubleSide }), fgeo = new T.CircleGeometry(1, 72, Math.PI / 2, Math.PI);
  const f1 = new T.Mesh(fgeo, fmat), f2 = new T.Mesh(fgeo, fmat); f2.rotation.y = -Math.PI / 2; cutG.add(shell, f1, f2);
  const pd = new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshBasicMaterial({ color: 0xffffff })); S.root.add(pd);
  const pv = new T.Vector3(), pm = S.mark(pv, "Зонд", { color: "#fde68a" });
  const lv = [0, 1, 2, 3].map(() => new T.Vector3()), lm = NSL.map((l, i) => S.mark(lv[i], l[0], { color: "#ffffff" }));
  S.line([[-10.6, -16.5, 10.6], [10.6, -16.5, -10.6]], { color: "#e2e8f0", opacity: 0.8 }); S.line([[-10.6, -17.2, 10.6], [-10.6, -15.8, 10.6], [10.6, -15.8, -10.6], [10.6, -17.2, -10.6]], { color: "#e2e8f0", opacity: 0.8, segments: true }); S.mark(new T.Vector3(0, -18, 0), "Улаанбаатар хотын өргөн ≈ 30 км", { color: "#e2e8f0" });
  let md = nsModel(1.4), seen = {}, nrow = 0, scan = null, dropR = null, PD = new Map();   // ρ(гүн) — гүнээр эрэмбэлсэн цуваа (гар хэмжилт ба скан зигзаггүй)
  const disp = (r) => { const cF = X.p.ex ? Math.min(0.36, 4 * md.dR / md.R) : md.dR / md.R; return r >= md.Rc ? 1 - cF * (md.R - r) / md.dR : (1 - cF) * r / md.Rc; };
  const depth = () => clamp(md.R * Math.pow(clamp(+X.p.d, 0, 100) / 100, 2.5), 0.001, md.R);
  function card() { S.card("<h5>" + fmt.num(md.M, 3) + " M☉ нейтрон од</h5><table><tr><td>Радиус R</td><td>" + fmt.num(md.R, 4) + " км</td></tr><tr><td>rₛ = 2GM/c²</td><td>" + fmt.num(md.rs, 3) + " км</td></tr><tr><td>Царцдасын зузаан</td><td>" + fmt.num(md.dR, 3) + " км</td></tr><tr><td>Төвийн нягт</td><td>" + fmt.num(md.rhoc / RHO0, 3) + " ρ₀</td></tr><tr><td>Гадаргын g</td><td>" + fmt.sci(md.gs, 3) + " м/с²</td></tr><tr><td>Зугтах хурд</td><td>" + fmt.num(Math.sqrt(md.rs / md.R), 3) + " c</td></tr>" + (dropR ? "<tr><td>1 м-ээс унах хугацаа</td><td>" + tf(dropR.t) + "</td></tr><tr><td>Буух хурд</td><td>" + fmt.num(dropR.v / 1e3, 4) + " км/с</td></tr>" : "") + "</table><small>" + (dropR ? "1 кг биеийн цохилтын энерги ≈ " + fmt.num(dropR.E / 4.184e9, 3) + " т тротил" : "ρ₀ = 2.8×10¹⁴ г/см³ — атомын цөмийн нягт") + "</small>"); }
  function upd() {
    const R = md.R, cut = !!X.p.cut; nsb.setR(R); nsb.mesh.visible = !cut; cutG.visible = cut; nsGlow.visible = !cut; cutG.scale.setScalar(R); pd.visible = cut; pm.show(cut); for (const m of lm) m.show(cut);
    FU.uB.value.set(disp(R - 0.3 * md.dR), disp(md.Rc), md.ric > 0 ? disp(md.ric) : 0);
    const r = R - depth(), f = disp(r); FU.uPr.value = f; pv.set(-Math.cos(A20) * f * R, Math.sin(A20) * f * R, -0.03 * R); pd.position.copy(pv); pd.scale.setScalar(R * 0.018);
    pm.set("Зонд: ρ = " + fmt.sci(md.rho(r), 2) + " г/см³");
    const bs = [1, FU.uB.value.x, FU.uB.value.y, FU.uB.value.z, 0]; for (let i = 0; i < 4; i++) { const fr = (bs[i] + bs[i + 1]) / 2; lv[i].set(-0.03 * R, Math.sin(0.75 - i * 0.1) * fr * R, -Math.cos(0.75 - i * 0.1) * fr * R); if (i === 3 && !(md.ric > 0)) lm[i].show(false); }
    S.V.wake();
  }
  return {
    goal: "Нейтрон од бол Нарнаас хүнд массыг <b>хотын хэмжээтэй</b> бөмбөрцөгт шахсан, хар нүх болохоос өмнөх сүүлчийн тогтвортой төлөв. Зүсэлттэй загварт зондыг гадаргаас төв рүү буулгаж <b>нягтыг гүнээр</b> хэмжин, царцдас ба цөмийн давхаргуудын заагийг олно.",
    kit: ["Нейтрон одны зүсэлттэй загвар (1.0–2.2 M☉, 1 нэгж = 1 км)", "Нягтын зонд (гүнээр шилжинэ)", "Таталцлын хурдатгал хэмжигч, 1 м-ийн уналтын туршилт", "Харьцуулах хэмжүүр: 30 км-ийн шугам"],
    theory: "Нейтрон одыг <b>нейтроны бөхжсөн даралт</b> ба цөмийн хүчний түлхэлт таталцлаас хамгаална. Масс 1.2–2.2 M☉, радиус ≈ 12 км.<br><b>Гадна царцдас</b> (≈ 300 м): төмрийн цөмүүдийн талст тор; гүн рүү электронууд цөмд шахагдаж цөмүүд нейтроноор баяжина.<br><b>Нейтрон дуслах цэг</b> ρ ≈ 4.3×10¹¹ г/см³: нейтрон цөмөөсөө «дусалж» эхэлнэ → <b>дотор царцдас</b>.<br>ρ ≈ ½ρ₀ = 1.4×10¹⁴ г/см³-д цөмүүд уусаж нэгэн төрлийн <b>нейтроны шингэн</b> болно — гадна цөм. ρ₀ = 2.8×10¹⁴ г/см³ бол атомын цөмийн нягт.<br><b>Дотор цөм</b> (ρ > 2ρ₀)-ийн бүтэц одоо ч тодорхойгүй — орчин үеийн физикийн нээлттэй асуулт.<br>Гадаргын таталцал g = GM/R² ≈ 2×10¹² м/с², зугтах хурд v = c·√(rₛ/R) ≈ 0.6c.",
    safety: "Нягтын муруй ба R(M) нь ердийн төлөвийн тэгшитгэлийн ойролцоолол; бодит утга ±1 км, дотор цөмийн нягт 2 дахин хүртэл тодорхойгүй. Царцдасыг анхдагчаар 4× зузаанаар зурдаг (унтрааж бодит харьцааг үз). Гадаргын хэдхэн см зузаан агаар мандал, далайг зураагүй. Таталцлыг Ньютоны томьёогоор бодсон (харьцангуйн засвар ≈ 20–30%).",
    steps: ["Одны массыг сонгож, радиус ба rₛ-ийг картаас харьцуул. Доорх шугам — 30 км.", "«Зондын гүн»-ийг багаас эхлэн нэмж, давхарга бүрт «Бүртгэх»-ийг дар (6-аас доошгүй цэг).", "Графикаас нягт огцом өсөх хэсэг (царцдас) ба бараг тогтмол хэсэг (цөм)-ийг ялга.", "«Унагах»-аар гадаргын таталцлыг 1 м-ийн уналтаар шалга.", "Массыг 2.2 M☉ болгож радиус, төвийн нягт хэрхэн өөрчлөгдөхийг үз."],
    params: [{ k: "M", n: "Масс", u: "M☉", min: 1, max: 2.2, step: 0.1, v: 1.4 }, { k: "d", n: "Зондын гүн (шатлал)", u: "%", min: 0, max: 100, step: 1, v: 14 }, { k: "cut", n: "Зүсэлт", bool: true, v: true }, { k: "ex", n: "Царцдасыг 4× зузаан зурах", bool: true, v: true }],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "scan", n: "Төв рүү буулгах", icon: "play" }, { k: "drop", n: "Унагах (1 м)", icon: "drop" }],
    chart: { x: "lg гүн (м)", y: "ρ, г/см³", type: "both", logy: true, series: [{ n: "хэмжилт", c: "#f59e0b" }], lines: [{ y: RHO0, n: "цөмийн нягт ρ₀", c: "#e11d48" }, { y: 4.3e11, n: "нейтрон дуслах", c: "#0ea5e9" }] },
    cols: ["Гүн, км", "Давхарга", "ρ, г/см³", "g, ×10¹² м/с²", "m(r), M☉"],
    reset() { seen = {}; PD.clear(); nrow = 0; scan = null; dropR = null; md = nsModel(+X.p.M); upd(); card(); S.frame({ center: [0, -2, 0], w: 44, h: 38, dir: [-1, 0.42, -1] }, 0); },
    onParam(k) { if (k === "M") { md = nsModel(+X.p.M); dropR = null; card(); X.clearRows(); X.plotClear(); PD.clear(); seen = {}; nrow = 0; X.step(0); } upd(); },
    onAction(k) {
      if (k === "rec") { const dp = depth(), r = md.R - dp, rho = md.rho(r) * (1 + SP.gauss(S.rnd) * 0.02), ly = md.layer(r);
        X.row([n3(dp, 3), NSL[ly][0], fmt.sci(rho, 3), n3(md.g(r) / 1e12, 3), n3(md.menc(r), 3)]); PD.set(n3(Math.log10(dp * 1e3), 3), n3(rho, 3)); X.plotSet(0, [...PD].sort((a, b) => a[0] - b[0])); seen[ly] = 1; nrow++; if (nrow >= 6) X.step(1);
        if (nrow >= 6 && Object.keys(seen).length >= 3) { X.step(2); X.result("Нягт гадаргаас дотогш эхний ≈ " + fmt.num(md.dR, 2) + " км-т (царцдас) <b>10 зэрэг дарааллаар</b> өсөөд, цөмд бараг тогтмол <b>(1–" + fmt.num(md.rhoc / RHO0, 2) + ")·ρ₀</b> болно. ≈ " + fmt.num(0.3 * md.dR * 1e3, 2) + " м гүнд ρ ≈ 4.3×10¹¹ г/см³ — нейтрон дуслах цэг; царцдасын ёроолд ρ ≈ 1.4×10¹⁴ г/см³-д цөмүүд уусаж нейтроны шингэн үүснэ. " + fmt.num(md.M, 2) + " M☉ одны төвд 1 см³ бодис <b>" + fmt.sci(md.rhoc * 1e-6, 2) + " тонн</b>. Одны радиус " + fmt.num(md.R, 3) + " км нь rₛ = " + fmt.num(md.rs, 3) + " км-ээс ердөө " + fmt.num(md.R / md.rs, 2) + " дахин том — хар нүх болоход тун ойр."); }
        return; }
      if (k === "scan") { if (!X.p.cut) X.setParam("cut", true); scan = { v: Math.min(+X.p.d, 99) }; return; }
      const g = md.gs, t = Math.sqrt(2 / g), v = Math.sqrt(2 * g); dropR = { t, v, E: g }; card(); X.step(3); X.note("1 м өндрөөс: t = " + tf(t) + ", v = " + fmt.num(v / 1e3, 4) + " км/с → g = 2h/t² = " + fmt.sci(g, 3) + " м/с²");
    },
    tick(dt) { if (!scan) return; scan.v = Math.min(100, scan.v + dt * 11); X.setParam("d", Math.round(scan.v)); upd(); if (scan.v >= 100) scan = null; },
    read() { const dp = depth(), r = md.R - dp, rho = md.rho(r);
      return [["Зондын гүн", dp < 1 ? fmt.num(dp * 1e3, 3) + " м" : fmt.num(dp, 3) + " км"], ["Давхарга", NSL[md.layer(r)][0]], ["Нягт ρ", fmt.sci(rho, 3), "г/см³"], ["ρ / ρ₀", big(rho / RHO0, 3)], ["1 см³-ийн масс", rho >= 1e6 ? fmt.sci(rho * 1e-6, 2) + " т" : fmt.num(rho / 1e3, 3) + " кг"], ["Бүтэц", NSL[md.layer(r)][2]]]; },
    busy: () => !!scan, snap: () => ({}), load() {},
  };
} };

/* ======================= m04 — Пульсар =======================
   Эргэдэг налуу соронзон диполь («гэрэлт цамхаг»). Эргэлтийн тэнхлэг Y; соронзон тэнхлэг α-аар хазайсан; ажиглагчийн чиглэл тэнхлэгээс ζ өнцөгт.
   cos θ = cos α·cos ζ − sin α·sin ζ·cos φ; импульс θ < ρ үед харагдана. Өгөгдөл (ATNF каталог): P, Ṗ.
   Соронзон диполийн тоормослолт: τ = P/(2Ṗ), B = 3.2×10¹⁹·√(P·Ṗ) Гс, Ė = 4π²·I·Ṗ/P³ (I = 10³⁸ кг·м²). */
const PSR = { crab: ["Хавчийн пульсар (PSR B0531+21)", 0.0333924, 4.21e-13, 2.0, "МЭ 1054 онд ажиглагдсан хэт шинэ одны үлдэгдэл"], vela: ["Вела (PSR B0833−45)", 0.089328, 1.25e-13, 0.29, "≈ 11 000 жилийн өмнөх хэт шинэ одны үлдэгдэл"],
  b1919: ["PSR B1919+21 — анхны пульсар", 1.337302, 1.348e-15, 0.3, "Ж. Белл 1967 онд нээсэн"], ms: ["PSR B1937+21 — миллисекундын пульсар", 0.0015578065, 1.051e-19, 3.6, "хамтрагчаасаа бодис авч «дахин эргүүлэгдсэн» хөгшин пульсар"] };
MODES.m04 = { title: "Пульсар", scene: { unit: 1000, clock: { rate: 0, show: true }, sky: { mw: 0.6 }, sun: { pos: [-3e5, 2.5e5, 4e5], r: 2000 }, ambient: 0.07, nearMax: 0.05, fly: { base: 60 } }, make(S, X) {
  const T = S.T, RN = 12, DIST = 430, LEN = 600, YA = new T.Vector3(0, 1, 0), NB = 240;
  const star = S.star({ k: "psr", n: "Пульсар", r: RN, temp: 40000, corona: false, light: false, gain: 1.5, spots: 0.2 }); S.glow(star, { size: RN * 8, color: "#9fc4ff", k: 0.55, fall: 3 });
  const spinG = new T.Group(), magG = new T.Group(); spinG.add(magG); S.root.add(spinG);
  S.dipole({ r: RN, L: [2.5, 4.5, 8], lon: 10, color: "#7dd3fc", opacity: 0.42, parent: magG });
  const cgeo = new T.ConeGeometry(1, 1, 40, 1, true); cgeo.translate(0, -0.5, 0); cgeo.rotateX(Math.PI);
  const cm = (op) => new T.MeshBasicMaterial({ color: S.col("#8ab8ff"), transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  const beams = []; for (const sg of [1, -1]) for (const [kk, op] of [[1, 0.13], [0.4, 0.3]]) { const m = new T.Mesh(cgeo, cm(op)); if (sg < 0) m.rotation.x = Math.PI; m.userData.k = kk; m.renderOrder = 7; magG.add(m); beams.push(m); }
  S.line([[0, -70, 0], [0, 70, 0]], { color: "#ffffff", opacity: 0.55 }); S.mark(new T.Vector3(0, 76, 0), "Эргэлтийн тэнхлэг", { color: "#e2e8f0" });
  const mv = new T.Vector3(), nv = new T.Vector3(1, 0, 0), ov = new T.Vector3(DIST, 0, 0); S.mark(mv, "Соронзон тэнхлэг", { color: "#7dd3fc" });
  const obs = craft(S, 9), los = S.line([[0, 0, 0], [DIST, 0, 0]], { color: "#93c5fd", opacity: 0.35 }), fl = S.glow([0, 0, 0], { size: 90, color: "#bfe0ff", k: 0, fall: 2.5 });
  S.target({ k: "obs", n: "Радио дуран (ажиглагч)", pos: ov, r: 16 }); S.mark(ov, "Радио дуран", { color: "#93c5fd" });
  const buf = new Float32Array(NB), sc = scope(56); let head = 0;
  let d = PSR.crab, al = 0.8, ze = 1, rho = 0.3, phi = 0, tsim = 0, epoch = 2025, tim = null, meas = [], lastP = null, I = 0, done = null;
  const Pnow = () => d[1] + d[2] * (epoch - 2025) * YEAR, Tscr = () => +X.p.speed || 1;
  const inten = (p) => { const th = Math.acos(clamp(Math.cos(al) * Math.cos(ze) - Math.sin(al) * Math.sin(ze) * Math.cos(p), -1, 1)), w = rho / 1.7; return Math.exp(-((th / w) ** 2)) + Math.exp(-(((Math.PI - th) / w) ** 2)); };
  const seenOk = () => Math.abs(ze - al) < rho * 1.15 || Math.abs(Math.PI - ze - al) < rho * 1.15;
  S.clock.text = () => epoch + " он · t = " + tf(tsim, 4) + " · " + (Pnow() < Tscr() ? "удаашруулалт ×" + fmt.num(Tscr() / Pnow(), 3) : "хурдасгалт ×" + fmt.num(Pnow() / Tscr(), 3));
  function card() { const el = S.card("<h5>" + esc(d[0]) + "</h5><table><tr><td>Зай</td><td>" + d[3] + " кпк</td></tr><tr><td>Эргэх үе P</td><td>" + (lastP ? fmt.num(lastP * 1e3, 6) + " мс" : "? (хэмж)") + "</td></tr>" + (done ? "<tr><td>Ṗ</td><td>" + fmt.sci(done.pd, 3) + " с/с</td></tr><tr><td>Нас τ = P/2Ṗ</td><td>" + big(done.tau, 3) + " жил</td></tr><tr><td>Соронзон орон</td><td>" + fmt.sci(done.B, 2) + " Гс</td></tr>" : "") + "</table><small>" + esc(d[4]) + " · Радио дурангийн дохио:</small>"); sc.attach(el); sc.draw([{ a: buf, c: "#7dd3fc" }], head, -0.08, 1.15, true); }
  function geo() {
    al = +X.p.al * D2R; ze = +X.p.ze * D2R; rho = clamp(6.5 * Math.pow(d[1], -0.35), 6, 28) * D2R; magG.rotation.z = al; nv.set(Math.sin(ze), Math.cos(ze), 0); ov.copy(nv).multiplyScalar(DIST);
    obs.position.copy(ov); obs.quaternion.setFromUnitVectors(YA, mv.copy(nv).negate()); fl.position.copy(ov); const p = los.geometry.attributes.position; p.setXYZ(1, ov.x, ov.y, ov.z); p.needsUpdate = true;
    const tr = Math.tan(rho) * LEN; for (const b of beams) b.scale.set(tr * b.userData.k, LEN, tr * b.userData.k); S.V.wake();
  }
  function pick() { d = PSR[X.p.psr] || PSR.crab; epoch = 2025; tsim = 0; tim = null; meas = []; lastP = null; done = null; buf.fill(0); geo(); card(); }
  return {
    goal: "Пульсар бол секундэд олон удаа эргэдэг нейтрон од: соронзон туйлаас гарах радио цацраг нь <b>гэрэлт цамхаг</b> шиг Дэлхийг шүргэх бүрт импульс ирнэ. Импульсийг цаглаж <b>эргэх үе P</b>-г, хэдэн арван жилийн зайтай хэмжилтээс <b>удаашрал Ṗ</b>-г олж, пульсарын нас, соронзон орныг тооцно.",
    kit: ["Пульсарын загвар: эргэлтийн ба соронзон тэнхлэг, радио цацрагийн конус", "Радио дуран + дохионы осциллограф", "Атомын цаг: 5 импульсийн хугацааг ±10⁻¹⁰ нарийвчлалтай хэмжинэ", "4 бодит пульсар (ATNF каталог)", "Он солигч (10 жилээр урагшлуулна)"],
    theory: "Соронзон тэнхлэг эргэлтийн тэнхлэгээс <b>α</b> өнцгөөр хазайсан тул цацрагийн конус огторгуйг шүүрдэнэ. Ажиглагч эргэлтийн тэнхлэгээс <b>ζ</b> өнцөгт байвал |ζ − α| < ρ (ρ — конусын хагас өнцөг) үед л импульс харагдана — ихэнх пульсар бидэнд харагдахгүй.<br>Эргэлтийн энерги соронзон диполийн цацрагт зарцуулагдаж пульсар <b>удааширна</b>: Ṗ = dP/dt > 0.<br><b>Шинж нас</b> τ = P / (2Ṗ).<br><b>Гадаргын соронзон орон</b> B ≈ 3.2×10¹⁹·√(P·Ṗ) Гс.<br><b>Эргэлтийн чадлын алдагдал</b> Ė = 4π²·I·Ṗ / P³, I ≈ 10³⁸ кг·м².<br>Гэрлийн цилиндр R = cP/2π — үүнээс цааш соронзон орон одтой хамт эргэж чадахгүй.",
    safety: "Од, цацрагийн конус, ажиглагчийн зайг шахаж зурсан (бодит зай мянган гэрлийн жил). Эргэлтийг удаашруулж (эсвэл хурдасгаж) үзүүлнэ — бодит хурдыг цаг дээр харуулна. Цацрагийн хэлбэрийг Гауссын конусоор загварчилсан. Бодит хэмжилтэд мянга мянган импульсийг дундажилж энэ нарийвчлалд хүрдэг.",
    steps: ["Пульсар сонгож, цацраг радио дуранг шүргэх бүрт осциллограф дээр импульс гарахыг ажигла.", "α ба ζ-г өөрчилж импульс алга болох нөхцлийг ол (|ζ − α| > ρ).", "«P хэмжих»-ийг дарж 5 импульсийн хугацаагаар эргэх үеийг тодорхойл.", "«10 жил хүлээх»-ийг дарж дахин хэмж — 3-аас доошгүй он.", "«Тооцоолох»-оор Ṗ, нас, соронзон орныг гарга. Хавчийн пульсарын насыг 1054 онтой харьцуул."],
    params: [{ k: "psr", n: "Пульсар", opts: Object.keys(PSR).map((k) => [k, PSR[k][0]]), v: "crab" }, { k: "al", n: "Соронзон тэнхлэгийн хазайлт α", u: "°", min: 5, max: 90, step: 1, v: 45 }, { k: "ze", n: "Ажиглагчийн өнцөг ζ", u: "°", min: 5, max: 90, step: 1, v: 50 }, { k: "speed", n: "Дэлгэц дээрх нэг эргэлт", opts: [[1, "1 с"], [2, "2 с"], [4, "4 с"]], v: 1 }],
    actions: [{ k: "t", n: "P хэмжих", pri: true, icon: "timer" }, { k: "wait", n: "10 жил хүлээх", icon: "arrow" }, { k: "calc", n: "Тооцоолох", icon: "check" }],
    chart: { x: "Эхний хэмжилтээс хойш, жил", y: "ΔP, нс", type: "scatter", fit: true, series: [{ n: "ΔP = P − P₀", c: "#2563eb" }] },
    cols: ["Он", "P, с", "ΔP, нс"],
    reset() { phi = 0; pick(); S.frame({ center: [150, 110, 0], w: 760, h: 520, dir: [0.15, 0.25, 1] }, 0); },
    onParam(k) { if (k === "psr") { X.clearRows(); X.plotClear(); pick(); X.step(0); return; } if (k === "al" || k === "ze") { geo(); tim = null; if (!seenOk()) { X.step(1); X.note("Цацраг Дэлхийг онохгүй байна — энэ пульсар бидэнд харагдахгүй."); } } },
    onAction(k) {
      if (k === "t") { if (!seenOk()) { X.note("Импульс ирэхгүй байна: α ба ζ-г ойртуул."); return; } tim = { n: -1 }; X.note("5 импульс тоолж байна…"); return; }
      if (k === "wait") { if (epoch >= 2125) { X.note("Хангалттай: 100 жил ажиглалаа."); return; } epoch += 10; X.note(epoch + " он. Пульсар бага зэрэг удааширсан байх ёстой — дахин хэмж."); return; }
      const ep = new Set(meas.map((m) => m.e)); if (ep.size < 2) { X.note("Дор хаяж 2 өөр онд P-г хэмж (одоо " + ep.size + ")."); return; }
      const f = lsq(meas.map((m) => [m.e - meas[0].e, m.P - meas[0].P])); if (!f || !(f.k > 0)) { X.note("Удаашрал тодорхойлогдсонгүй — дахин хэмж."); return; }
      const pd = f.k / YEAR, P = meas[meas.length - 1].P, tau = P / (2 * pd) / YEAR, B = 3.2e19 * Math.sqrt(P * pd), E = 4 * Math.PI * Math.PI * 1e38 * pd / P ** 3; done = { pd, tau, B }; card(); X.step(4);
      X.result("<b>" + esc(d[0]) + ":</b> P = " + fmt.num(P, 7) + " с, налуугаас <b>Ṗ = " + fmt.sci(pd, 3) + " с/с</b> (каталог: " + fmt.sci(d[2], 3) + "). Шинж нас τ = P/2Ṗ = <b>" + big(tau, 3) + " жил</b>, гадаргын соронзон орон B ≈ <b>" + fmt.sci(B, 2) + " Гс</b> (" + fmt.sci(B / 1e4, 2) + " Тл), эргэлтийн чадлын алдагдал Ė ≈ " + fmt.sci(E, 2) + " Вт (" + big(E / C.Lsun, 2) + " L☉)." + (X.p.psr === "crab" ? " Хавчийн мананцрыг үүсгэсэн хэт шинэ од МЭ 1054 онд ажиглагдсан — бодит нас ≈ 970 жил; τ нь дээд үнэлгээ юм." : X.p.psr === "ms" ? " Миллисекундын пульсар маш сул оронтой боловч хамгийн тогтвортой «цаг»." : ""));
    },
    tick(dt) {
      const Ts = Tscr(), P = Pnow(), n = clamp(Math.ceil(dt / 0.012), 1, 60), dp = TAU * dt / Ts / n, u0 = Math.floor((phi - Math.PI) / TAU);
      for (let i = 0; i < n; i++) { phi += dp; I = inten(phi); head = (head + 1) % NB; buf[head] = I + (S.rnd() - 0.5) * 0.06; }
      tsim += dt * P / Ts; spinG.rotation.y = phi; star.spin(phi); mv.set(-Math.sin(al) * Math.cos(phi), Math.cos(al), Math.sin(al) * Math.sin(phi)).multiplyScalar(48); fl.material.uniforms.uK.value = I * 2.2;
      const cnt = Math.floor((phi - Math.PI) / TAU) - u0;
      if (tim && cnt > 0) { tim.n += cnt; if (tim.n >= 5) { tim = null; const Pm = P * (1 + SP.gauss(S.rnd) * 1.5e-10); lastP = Pm; meas.push({ e: epoch, P: Pm }); const dP = (Pm - meas[0].P) * 1e9;
          X.row([epoch, Pm.toPrecision(11), n3(dP, 4)]); X.plot(0, epoch - meas[0].e, n3(dP, 5)); X.step(2); if (new Set(meas.map((m) => m.e)).size >= 3) X.step(3); card(); X.note("P = " + Pm.toPrecision(11) + " с"); } }
      sc.draw([{ a: buf, c: "#7dd3fc" }], head, -0.08, 1.15);
    },
    read() { const P = Pnow(), ok = seenOk(), hw = ok ? Math.acos(clamp((Math.cos(rho) - Math.cos(al) * Math.cos(ze)) / (Math.sin(al) * Math.sin(ze)), -1, 1)) : 0;
      return [["Сүүлд хэмжсэн P", lastP ? fmt.num(lastP * 1e3, 7) + " мс" : tim ? "хэмжиж байна…" : "—"], ["Дохионы хүч", fmt.num(I, 2)], ["Конусын хагас өнцөг ρ", fmt.num(rho * R2D, 3), "°"], ["Онох зөрүү β = ζ − α", fmt.num((ze - al) * R2D, 3), "°"], ["Импульсийн өргөн", ok ? fmt.num(hw / Math.PI * 100, 3) + " % (үеийн)" : "харагдахгүй"], ["Гэрлийн цилиндр cP/2π", fmt.num(CC * P / TAU / 1e3, 4), "км"]]; },
    busy: () => !!tim, snap: () => ({ phi, epoch }), load(s) { if (Number.isFinite(s.phi)) phi = s.phi; if (Number.isFinite(s.epoch)) epoch = clamp(Math.round(s.epoch), 2025, 2125); },
  };
} };

/* ======================= m05 — Магнетар =======================
   Диполь орон: B(r, θ) = B_p·(R/r)³·√(1 + 3cos²θ)/2 (туйл дээр B_p, экватор дээр B_p/2). R = 12 км. 1 Тл = 10⁴ Гс.
   Гадна орны энерги E = (4π/μ₀)·B_p²·R³/12. Энергийн нягт u = B²/2μ₀. QED-ийн эгзэгтэй орон 4.414×10⁹ Тл.
   SGR 1806−20-ийн 2004.12.27-ны аварга дэлбэрэлт: ≈ 2×10³⁹ Ж, 0.2 с (Hurley et al. 2005; Palmer et al. 2005). Өгөгдөл: McGill магнетарын каталог. */
const MAG = { sgr1806: ["SGR 1806−20 (магнетар)", 2e15, 7.55], sgr1900: ["SGR 1900+14 (магнетар)", 7e14, 5.2], e2259: ["1E 2259+586 (магнетар)", 5.9e13, 6.98], crab: ["Хавчийн пульсар (энгийн нейтрон од)", 3.8e12, 0.0334] };
const magEff = (B) => (B >= 4.414e9 ? "вакуум хос хугарна (QED-ийн хязгаараас дээш)" : B >= 1e5 ? "атом зүү шиг сунаж молекул задарна — үхлийн аюултай" : B >= 16 ? "ус, амьд бие хөөрнө (диамагнетизм)" : B >= 1 ? "эмнэлгийн MRI-аас хүчтэй" : B >= 0.01 ? "банкны карт, хатуу дискийг арчина" : B >= 5e-5 ? "луужин буруу заана" : "Дэлхийн орноос сул — аюулгүй");
MODES.m05 = { title: "Магнетар", scene: { unit: 1000, clock: { rate: 0, show: true }, sky: { mw: 0.6 }, sun: { pos: [2e8, 6e7, 1.2e8], r: 695700 }, ambient: 0.06, nearMax: 0.05, fly: { base: 60 } }, make(S, X) {
  const T = S.T, RN = 12, YA = new T.Vector3(0, 1, 0), NB = 240, NF = S.lo ? 40 : 90;
  const star = S.star({ k: "mag", n: "Магнетар", r: RN, temp: 40000, corona: false, light: false, gain: 1.5, spots: 0.3 }); S.glow(star, { size: RN * 9, color: "#b9a4ff", k: 0.6, fall: 3 });
  const earth = S.planet("earth", { r: 6371, pos: [384400, 0, 0], n: "Дэлхий (Сарны зайд тавьсан харьцуулалт)" });
  const rotG = new T.Group(); S.root.add(rotG); S.dipole({ r: RN, L: [3, 8, 25, 80, 300, 2000, 12000], lon: 8, color: "#c4b5fd", opacity: 0.45, parent: rotG });
  const pc = craft(S, 1), pv = new T.Vector3(1000, 0, 0), dv = new T.Vector3(1, 0, 0), tv = new T.Vector3(); S.target({ k: "probe", n: "Соронзон хэмжигч зонд", pos: pv, r: 30 }); const pm = S.mark(pv, "Зонд", { color: "#fde68a" });
  const fg = S.glow([0, 0, 0], { size: 400, color: "#fff1d0", k: 0, fall: 2.4 }), FU = fg.material.uniforms, fdir = []; { const rn = SP.rng(31); for (let i = 0; i < NF; i++) { const a = rn() * TAU, c = rn() * 2 - 1, s = Math.sqrt(1 - c * c); fdir.push([s * Math.cos(a), c, s * Math.sin(a), 0.7 + 0.6 * rn()]); } }
  const fire = S.puffs({ n: NF, gain: 0.4, at: () => ({ p: [0, 0, 0], s: 1, c: [1, 0.8, 0.5], a: 0 }) });
  const buf = new Float32Array(NB), sc = scope(52); let head = 0, d = MAG.sgr1806, ang = 0, tsec = 0, fl = null, flRes = null, pts = [], lastB = null;
  const BpT = () => d[1] / 1e4, rkm = () => Math.pow(10, +X.p.lgr), Bat = (r) => BpT() * (RN / r) ** 3 * (X.p.dir === "pole" ? 1 : 0.5), Emag = () => 4 * Math.PI / MU0 * BpT() ** 2 * (RN * 1e3) ** 3 / 12;
  S.clock.text = () => "t = " + fmt.num(tsec, 3) + " с" + (d[2] < 1.5 ? " · эргэлтийг удаашруулав" : " · бодит хугацаа, P = " + d[2] + " с");
  function card() { const u = BpT() ** 2 / (2 * MU0);
    const el = S.card("<h5>" + esc(d[0]) + "</h5><table><tr><td>Туйлын орон B<sub>p</sub></td><td>" + fmt.sci(d[1], 2) + " Гс</td></tr><tr><td></td><td>= " + fmt.sci(BpT(), 2) + " Тл</td></tr><tr><td>Эргэх үе</td><td>" + d[2] + " с</td></tr><tr><td>Орны энерги</td><td>" + fmt.sci(Emag(), 2) + " Ж</td></tr><tr><td>Орны «нягт» u/c²</td><td>" + fmt.sci(u / (CC * CC), 2) + " кг/м³</td></tr>" + (flRes ? "<tr><td>Дэлбэрэлтийн энерги</td><td><b>" + fmt.sci(flRes.E, 2) + " Ж</b></td></tr><tr><td>= Нарны цацраг</td><td>" + big(flRes.E / (C.Lsun * YEAR), 3) + " жил</td></tr>" : "") + "</table><small>" + (flRes ? "Гамма цацрагийн гэрлийн муруй (лог масштаб):" : "Дэлхийн соронзон орон ≈ 5×10⁻⁵ Тл; хар тугалга 1.1×10⁴ кг/м³") + "</small>"); if (flRes) { sc.attach(el); sc.draw([{ a: buf, c: "#fbbf24" }], head, -0.05, 1.1, true); } }
  function place(sec) { const r = rkm(); dv.set(X.p.dir === "pole" ? 0 : 1, X.p.dir === "pole" ? 1 : 0, 0); pv.copy(dv).multiplyScalar(r); pc.position.copy(pv); pc.scale.setScalar(Math.max(0.5, r * 0.03)); pc.quaternion.setFromUnitVectors(YA, tv.copy(dv).negate());
    pm.set("Зонд · " + fmt.num(r, 3) + " км"); S.frame({ center: [dv.x * r * 0.5, dv.y * r * 0.5, 0], w: r * 1.9 + 60, h: r * 1.35 + 60, dir: [0.25, 0.3, 1] }, sec); }
  return {
    goal: "Магнетар бол орчлон дахь <b>хамгийн хүчтэй соронзон</b> — 10¹¹ Тл хүртэл оронтой нейтрон од. Зондоор соронзон орныг янз бүрийн зайд хэмжиж <b>B ∝ r⁻³</b> хуулийг гаргаж, хүнд аюулгүй зайг олно. Дараа нь царцдасын «газар хөдлөлт»-өөр аварга дэлбэрэлт үүсгэж энергийг нь үнэлнэ.",
    kit: ["Магнетар / нейтрон одны загвар (R = 12 км, бодит масштаб: 1 нэгж = 1 км)", "Соронзон хэмжигч зонд (30 км – 400 000 км)", "Харьцуулалт: Сарны зайд (384 400 км) байрлуулсан Дэлхий", "Гамма цацрагийн тоолуур (гэрлийн муруй)", "4 бодит объект (McGill каталог)"],
    theory: "Нейтрон одны орон ойролцоогоор <b>диполь</b>: B(r) = B<sub>p</sub>·(R/r)³ туйлын дээр, экваторын хавтгайд түүний тал. Зай 10 дахин ихсэхэд орон <b>1000 дахин</b> сулрана.<br>1 Тл = 10⁴ Гс. Дэлхий: 5×10⁻⁵ Тл; MRI: 1.5–3 Тл; лабораторийн дээд амжилт ≈ 10³ Тл; магнетар: 10¹⁰–10¹¹ Тл.<br>Орны энергийн нягт <b>u = B²/2μ₀</b>; 10¹¹ Тл-д u/c² ≈ 10¹⁰ кг/м³ — хар тугалганаас сая дахин «хүнд».<br>B > 4.4×10⁹ Тл үед вакуум өөрөө хугаралттай болж, фотон хуваагдана (квант электродинамик).<br>Мушгирсан орон царцдасыг хагалахад («оддын газар хөдлөлт») орны энергийн хэдэн хувь нь секундийн аравны нэгт гамма цацраг болон чөлөөлөгдөнө — <b>аварга дэлбэрэлт</b>.",
    safety: "Од, зай, Дэлхий бодит масштабтай; зондыг харагдахуйц томруулсан. Орныг эргэлтийн тэнхлэгтэй давхацсан цэвэр диполь гэж авсан (бодит магнетарын орон мушгирсан, олон туйлт). Дэлбэрэлтийн галт бөмбөлгийн тэлэлтийг удаашруулж зурсан (бодитоор гэрлийн хурдаар). Дэлбэрэлтийн энерги — орны энергийн ≈ 2–5% гэсэн ойролцоо загвар.",
    steps: ["Объектыг сонгож, туйлын орон ба орны энергийг картаас унш.", "Зондын зайг өөрчилж 5-аас доошгүй зайд «B хэмжих»-ийг дар.", "lg B – lg r графикийн налуу −3 болохыг шалга.", "B = 1 Тл ба 0.01 Тл (карт арчигдах) болох зайг ол. Дэлхий рүү нисэж харьцуул.", "«Оддын газар хөдлөлт»-ийг үүсгэж дэлбэрэлтийн энергийг Нарны цацрагтай харьцуул. Энгийн пульсарт яагаад болохгүйг тайлбарла."],
    params: [{ k: "obj", n: "Объект", opts: Object.keys(MAG).map((k) => [k, MAG[k][0]]), v: "sgr1806" }, { k: "lgr", n: "Зондын зай lg r (км)", u: "", min: 1.5, max: 5.6, step: 0.05, v: 3 }, { k: "dir", n: "Зондын байрлал", opts: [["eq", "Соронзон экваторын хавтгайд"], ["pole", "Туйлын дээр"]], v: "eq" }],
    actions: [{ k: "rec", n: "B хэмжих", pri: true, icon: "plus" }, { k: "quake", n: "Оддын газар хөдлөлт", icon: "zap" }, { k: "earth", n: "Дэлхий рүү очих", icon: "eye" }],
    chart: { x: "lg r (км)", y: "lg B (Тл)", type: "scatter", fit: true, series: [{ n: "хэмжилт", c: "#8b5cf6" }], lines: [{ y: 0, n: "1 Тл", c: "#f59e0b" }, { y: -4.3, n: "Дэлхийн орон", c: "#10b981" }] },
    cols: ["r, км", "B, Тл", "B / B(Дэлхий)", "Нөлөө"],
    reset() { d = MAG[X.p.obj] || MAG.sgr1806; pts = []; fl = null; flRes = null; lastB = null; tsec = 0; buf.fill(0); fire.mesh.visible = false; FU.uK.value = 0; card(); place(0); },
    onParam(k) { if (k === "obj") { d = MAG[X.p.obj] || MAG.sgr1806; pts = []; flRes = null; fl = null; lastB = null; fire.mesh.visible = false; FU.uK.value = 0; X.clearRows(); X.plotClear(); card(); X.step(0); return; } place(0.7); },
    onAction(k) {
      if (k === "rec") { const r = rkm(), B = Bat(r) * (1 + SP.gauss(S.rnd) * 0.02); lastB = B; X.row([n3(r, 3), fmt.sci(B, 3), fmt.sci(B / 5e-5, 2), magEff(B)]); pts.push([Math.log10(r), Math.log10(B)]); X.plot(0, n3(Math.log10(r), 4), n3(Math.log10(B), 4)); if (pts.length >= 5) X.step(1);
        if (pts.length >= 5) { const f = lsq(pts), bp = BpT() * (X.p.dir === "pole" ? 1 : 0.5); if (f && Math.abs(f.k) > 0.5) { X.step(2); X.result("lg B – lg r шулууны налуу <b>" + fmt.num(f.k, 3) + "</b> — диполь орон <b>B ∝ r⁻³</b>. " + esc(d[0]) + ": орон 1 Тл хүртэл сулрах зай ≈ <b>" + fmt.num(RN * Math.cbrt(bp), 3) + " км</b>, банкны карт арчигдах (0.01 Тл) зай ≈ <b>" + fmt.num(RN * Math.cbrt(bp / 0.01), 3) + " км</b>" + (RN * Math.cbrt(bp / 0.01) > 1e5 ? " — Сарны зайтай жишихээр" : "") + ". Гадаргын орны энергийн нягт u/c² = " + fmt.sci(BpT() ** 2 / (2 * MU0) / (CC * CC), 2) + " кг/м³."); } }
        return; }
      if (k === "earth") { S.goto(earth, { dist: 4, sec: 2.5 }); X.step(3); return; }
      if (d[1] < 4.4e13) { X.note("Энгийн пульсарын орон царцдасыг хагалах хэмжээнд хүрэхгүй (B < 4.4×10¹³ Гс) — аварга дэлбэрэлт болохгүй."); return; }
      if (fl) return; const E = Emag() * 0.035 * (0.6 + 0.8 * S.rnd()); fl = { t: 0, E }; flRes = { E }; buf.fill(0); fire.mesh.visible = true; card(); X.step(4); S.frame({ center: [0, 0, 0], w: 5200, h: 3600, dir: [0.25, 0.3, 1] }, 0.6);
      X.note("Аварга дэлбэрэлт: E ≈ " + fmt.sci(E, 2) + " Ж — Нар " + big(E / (C.Lsun * YEAR), 2) + " жилд цацруулах энерги 0.2 секундэд.");
    },
    tick(dt) {
      tsec += dt; ang += dt * TAU / Math.max(d[2], 1.5); rotG.rotation.y = ang; star.spin(ang);
      if (!fl) return; fl.t += dt; const t = fl.t, tail = t > 0.12 ? 0.05 * Math.exp(-t / 5) * (1 + 0.7 * Math.sin(ang * 1.0)) : 0, Lm = Math.exp(-t / 0.16) + tail;
      FU.uK.value = 26 * Lm; FU.uSize.value = 300 + 2200 * (1 - Math.exp(-t / 1.2)); const rf = RN * 2 + 2600 * (1 - Math.exp(-t / 2.2)), al = 0.5 * Math.exp(-t / 3);
      for (let i = 0; i < NF; i++) { const q = fdir[i], rr = rf * q[3]; fire.set(i, { p: [q[0] * rr, q[1] * rr, q[2] * rr], s: 40 + rf * 0.22, a: al }); } fire.commit();
      const n = clamp(Math.ceil(dt / 0.05), 1, 40); for (let i = 0; i < n; i++) { head = (head + 1) % NB; buf[head] = Math.log10(1 + 999 * Lm) / 3; } sc.draw([{ a: buf, c: "#fbbf24" }], head, -0.05, 1.1);
      if (t > 12) { fl = null; fire.mesh.visible = false; FU.uK.value = 0; }
    },
    read() { const r = rkm(), B = Bat(r);
      return [["Зондын зай r", fmt.num(r, 3), "км"], ["r / R", fmt.num(r / RN, 3)], ["Сүүлд хэмжсэн B", lastB == null ? "—" : fmt.sci(lastB, 3), "Тл"], ["Энергийн нягт B²/2μ₀", fmt.sci(B * B / (2 * MU0), 2), "Ж/м³"], ["Нөлөө", magEff(B)], ["Дэлбэрэлтийн урсгал зонд дээр", flRes ? fmt.sci(flRes.E / (4 * Math.PI * (r * 1e3) ** 2), 2) + " Ж/м²" : "—"]]; },
    busy: () => !!fl, snap: () => ({ ang }), load(s) { if (Number.isFinite(s.ang)) ang = s.ang; },
  };
} };

/* ======================= m06 — Гравитацийн долгион =======================
   Ньютоны эрэмбийн «чирп» (G·Mc/c³ = t_M): f(τ) = (1/π)·(5/(256τ))^(3/8)·t_M^(−5/8) ⇔ f^(−8/3) = (256/5)·π^(8/3)·t_M^(5/3)·τ;  Φ(τ) = −2·(τ/5t_M)^(5/8);
   h = F·(4/d)·(G·Mc/c²)^(5/3)·(π·f/c)^(2/3). Mc = (m₁m₂)^(3/5)/(m₁+m₂)^(1/5). Үйл явдлын масс, зай: GWTC-1/2 (LIGO–Virgo); улаан шилжилтийг тооцоогүй.
   Детекторын байрлал: H1 46.455° N 119.408° W · L1 30.563° N 90.774° W · V1 43.631° N 10.504° E. Эх үүсвэрийн чиглэлийг GW150914 (H1 нь L1-ээс 6.9 мс хожуу),
   GW170817 (V1 → +22 мс L1 → +3 мс H1)-ийн нийтлэгдсэн хоцрогдолд таарахаар сонгосон; бусад нь нөхцөлт. [нэр, m₁, m₂, d Мпк, F, эх үүсвэрийн доорх цэгийн өргөрөг, уртраг] */
const GWE = { gw150914: ["GW150914 — хоёр хар нүх", 35.6, 30.6, 440, 0.45, -59, 11], gw151226: ["GW151226 — хоёр хар нүх", 13.7, 7.7, 450, 0.5, 40, -92], gw170817: ["GW170817 — хоёр нейтрон од", 1.46, 1.27, 40, 0.6, -23, 43], gw190814: ["GW190814 — хар нүх + 2.6 M☉ биет", 23.2, 2.59, 241, 0.55, -25, -158] };
const DET = [["H1", "LIGO Hanford (АНУ)", 46.455, -119.408, "#60a5fa", 1], ["L1", "LIGO Livingston (АНУ)", 30.563, -90.774, "#fb923c", -0.95], ["V1", "Virgo (Итали)", 43.631, 10.504, "#34d399", 0.5]];
const FS_GWP = `varying vec2 vUv; uniform float uOp; void main(){ float r = length(vUv - 0.5) * 2.0; float e = smoothstep(0.9, 0.98, r) * (1.0 - smoothstep(0.98, 1.0, r)); gl_FragColor = vec4(vec3(0.3, 0.5, 1.0) * uOp * (0.5 + 0.5 * (1.0 - r) + e * 3.0), 1.0);${SP.GLSL.END}}`;
MODES.m06 = { title: "Гравитацийн долгион", scene: { unit: 1e6, clock: { rate: 0, show: true }, sky: { mw: 0.6 }, sun: { pos: [-9e4, 5e4, 1.3e5], r: 696 }, ambient: 0.05, fly: { base: 5 } }, make(S, X) {
  const T = S.T, RE = 6.371, CU = CC / 1e6, NP = 40, NB = 300, RSKY = 22;
  const earth = S.planet("earth", { r: RE }); earth.spin(0);
  const geo = (la, lo, out) => out.set(Math.cos(la * D2R) * Math.cos(lo * D2R), Math.sin(la * D2R), -Math.cos(la * D2R) * Math.sin(lo * D2R)).applyQuaternion(earth.tiltG.quaternion);
  const dpos = DET.map((q) => geo(q[2], q[3], new T.Vector3())), pole = new T.Vector3(0, 1, 0).applyQuaternion(earth.tiltG.quaternion), e1 = new T.Vector3(), e2 = new T.Vector3(), tmp = new T.Vector3();
  DET.forEach((q, i) => { const n = dpos[i], p = n.clone().multiplyScalar(RE * 1.004); e1.crossVectors(pole, n).normalize(); e2.crossVectors(n, e1).normalize(); const a = 0.5;
    S.line([p, p.clone().addScaledVector(e1, a), p, p.clone().addScaledVector(e2, a)], { color: q[4], opacity: 1, segments: true }); S.glow([p.x, p.y, p.z], { size: 0.55, color: q[4], k: 1.6, fall: 3 }); const top = p.clone().multiplyScalar(1.06); S.mark(top, q[0], { color: q[4] }); S.target({ k: q[0], n: q[0] + " — " + q[1], pos: p, r: 0.6 }); });
  const pmat = new T.ShaderMaterial({ vertexShader: SP.GLSL.VIEW_VS, fragmentShader: FS_GWP, uniforms: { uOp: { value: 0.1 } }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), pgeo = new T.CircleGeometry(15, 56), planes = [];
  for (let i = 0; i < NP; i++) { const m = new T.Mesh(pgeo, pmat); m.visible = false; m.renderOrder = 7; S.root.add(m); planes.push(m); }
  const sdir = new T.Vector3(0, 0, 1), kdir = new T.Vector3(0, 0, -1), ZA = new T.Vector3(0, 0, 1), av = new T.Vector3(), arrow = S.arrow([0, 0, 30], [0, 0, 14], { color: "#fde68a", width: 0.18 }), smark = S.mark(av, "Долгион ирэх чиглэл", { color: "#fde68a" });
  const bH = new Float32Array(NB), bL = new Float32Array(NB), sc = scope(60); let head = 0, rings = [];
  let d = GWE.gw150914, Mc = 28, Mt = 66, tMc = 1e-4, tau0 = 0.25, tauE = 0.003, fpk = 170, fr = 240, taud = 0.004, dm = 1e25, tau = 0.25, kk = 0.03, st = "run", sdet = [0, 0, 0], dsamp = 1e-4, tacc = 0, hscale = 1e-21, meas = [], res = null;
  const fOf = (t) => Math.pow(5 / (256 * Math.max(t, 1e-9)), 0.375) * Math.pow(tMc, -0.625) / Math.PI, tOf = (f) => 5 / 256 * Math.pow(tMc, -5 / 3) * Math.pow(Math.PI * f, -8 / 3), phOf = (t) => -2 * Math.pow(Math.max(t, 0) / (5 * tMc), 0.625);
  const h0 = (f) => d[4] * 4 / dm * Math.pow(Mc * RSM / 2, 5 / 3) * Math.pow(Math.PI * f / CC, 2 / 3);
  const sig = (t) => (t > tauE ? h0(fOf(t)) * Math.cos(phOf(t)) : h0(fpk) * Math.exp(-(tauE - t) / taud) * Math.cos(phOf(tauE) + TAU * fr * (tauE - t)));
  S.clock.text = () => (st === "run" ? "Нийлэхээс " + tf(Math.max(tau, 0), 3) + " өмнө" : "Дохио дууссан") + " · " + (kk < 1 ? "удаашруулалт ×" + fmt.num(1 / kk, 3) : "хурдасгалт ×" + fmt.num(kk, 3));
  function card() { const el = S.card("<h5>" + esc(d[0]) + "</h5><table><tr><td>Антенны хүчин зүйл F</td><td>" + d[4] + "</td></tr><tr><td>H1 − L1 хоцрогдол</td><td>" + fmt.num((sdet[0] - sdet[1]) / CU * 1e3, 3) + " мс</td></tr><tr><td>L1 − V1 хоцрогдол</td><td>" + fmt.num((sdet[1] - sdet[2]) / CU * 1e3, 3) + " мс</td></tr><tr><td>Чирп масс</td><td>" + (res ? "<b>" + fmt.num(res.Mc, 3) + " M☉</b>" : "?") + "</td></tr><tr><td>Зай</td><td>" + (res ? "<b>" + fmt.num(res.d, 3) + " Мпк</b>" : "?") + "</td></tr></table><small>Хэв гажилт h(t): <span>H1</span> · <span>L1</span></small>");
    const sp = el.querySelectorAll("small span"); if (sp[0]) { sp[0].style.color = DET[0][4]; sp[1].style.color = DET[1][4]; } sc.attach(el); sc.draw([{ a: bL, c: DET[1][4] }, { a: bH, c: DET[0][4] }], head, -1.15, 1.15, true); }
  function build() {
    d = GWE[X.p.ev] || GWE.gw150914; Mt = d[1] + d[2]; Mc = Math.pow(d[1] * d[2], 0.6) / Math.pow(Mt, 0.2); tMc = Mc * TSUN; dm = d[3] * 1e6 * PC; fpk = Math.min(0.057 / (Mt * TSUN), 1600); tauE = tOf(fpk); tau0 = Math.min(tOf(30), 0.9); fr = fpk * 1.4; taud = 2.5 / fr;
    geo(d[5], d[6], sdir); kdir.copy(sdir).negate(); for (let i = 0; i < 3; i++) sdet[i] = dpos[i].dot(kdir) * RE; for (const p of planes) p.quaternion.setFromUnitVectors(ZA, kdir);
    arrow.set(tmp.copy(sdir).multiplyScalar(30), av.copy(sdir).multiplyScalar(15)); av.copy(sdir).multiplyScalar(31); hscale = h0(fpk) * 1.05; dsamp = Math.min(tau0 / 6, 12 / fpk) / NB;
    for (const r of rings) { r.parent?.remove(r); r.geometry.dispose(); r.material.dispose(); } rings = []; meas = []; res = null; start();
    S.frame({ center: [0, 0, 0], w: 44, h: 30, dir: [sdir.x * 0.25 - 0.35, 0.45, 1] }, 0);
  }
  function start() { tau = tau0; kk = (tau0 + 6 * taud) / (+X.p.len || 9); st = "run"; bH.fill(0); bL.fill(0); tacc = 0; card(); }
  function fronts() {
    let used = 0; const on = !!X.p.fr && st === "run" && tau > tauE;
    if (on) { const lam = CU / fOf(tau), stride = Math.max(1, Math.ceil(0.8 / lam)), nOf = (t) => Math.pow(Math.max(t, 0) / (5 * tMc), 0.625) / Math.PI, n0 = Math.ceil(nOf(Math.max(tau - 22 / CU, tauE)) / stride) * stride, n1 = nOf(tau + 22 / CU);
      for (let n = n0; n <= n1 && used < NP; n += stride) { const tn = 5 * tMc * Math.pow(Math.PI * n, 1.6), s = CU * (tn - tau); if (Math.abs(s) > 22) continue; const m = planes[used++]; m.visible = true; m.position.copy(kdir).multiplyScalar(s); }
      pmat.uniforms.uOp.value = clamp(0.07 + 0.12 * h0(fOf(tau)) / hscale, 0.07, 0.2); }
    for (let i = used; i < NP; i++) planes[i].visible = false;
  }
  return {
    goal: "2015 онд LIGO детектор 1.3 тэрбум гэрлийн жилийн цаана нийлсэн хоёр хар нүхний <b>гравитацийн долгионыг</b> анх бүртгэсэн. Дохионы давтамж хэрхэн өсөхийг («чирп») хэмжиж эх үүсвэрийн <b>чирп массыг</b>, далайцаас нь <b>зайг</b>, детекторуудад ирсэн хугацааны зөрүүгээс <b>чиглэлийг</b> тогтооно.",
    kit: ["Дэлхий ба 3 интерферометр: H1, L1 (LIGO), V1 (Virgo) — гарыг ×100 томруулсан", "Долгионы фронтууд (оргилууд) — бодит масштабтай: λ = c/f", "Осциллограф: H1, L1-ийн хэв гажилт h(t)", "Давтамж хэмжигч (±1%)", "4 бодит үйл явдал (GWTC каталог)"],
    theory: "Гравитацийн долгион өнгөрөхөд зай <b>h = ΔL/L</b> харьцаагаар сунаж агшина. LIGO-гийн 4 км гарт h = 10⁻²¹ бол ΔL = 4×10⁻¹⁸ м — протоноос 200 дахин бага.<br>Хос биет ойртох тусам давтамж өснө: <b>f<sup>−8/3</sup> = (256/5)·π<sup>8/3</sup>·(G·M<sub>c</sub>/c³)<sup>5/3</sup>·τ</b>, τ — нийлэх хүртэлх хугацаа. f<sup>−8/3</sup>-ийг τ-аас хамааруулсан шулууны налуугаас <b>чирп масс</b> M<sub>c</sub> = (m₁m₂)<sup>3/5</sup>/(m₁+m₂)<sup>1/5</sup> гарна.<br>Далайц: <b>h = F·(4/d)·(G·M<sub>c</sub>/c²)<sup>5/3</sup>·(π·f/c)<sup>2/3</sup></b> → зай d («стандарт дуут дохио»).<br>Долгион гэрлийн хурдаар тархах тул детекторуудад өөр өөр агшинд ирнэ: Δt = D·cos θ / c. Нэг хос детектор эх үүсвэрийг тэнгэрт <b>цагираг</b> дээр хязгаарлана; гурав дахь нь огтлолцлыг өгнө.",
    safety: "Дохиог Ньютоны эрэмбийн чирпээр загварчилсан; нийлэлт, «хонхны» хэсэг ойролцоо. Орчлонгийн тэлэлтийн улаан шилжилтийг тооцоогүй (детекторт хэмжигдэх масс бодитоос (1+z) дахин их). Антенны хүчин зүйл F-г өгөгдсөн гэж авсан. Детекторын гарыг 100 дахин томруулсан; шуугианыг үзүүлээгүй — бодит дохио шуугианд дарагдсан байдаг.",
    steps: ["Үйл явдлыг сонго. Долгионы фронтууд Дэлхийг нэвтлэн өнгөрч, ойртох тусам шигүүрэхийг ажигла.", "Дохио явж байх үед «Давтамж хэмжих»-ийг 4-өөс доошгүй удаа (өөр өөр агшинд) дар.", "Шаардлагатай бол «Дохио эхлүүлэх»-ээр дахин тоглуулж цэг нэм.", "«Тооцоолох»-оор налуугаас чирп масс, далайцаас зайг гарга; тэнгэрт чиглэлийн цагиргууд зурагдана.", "Хоёр хар нүх ба хоёр нейтрон одны дохиог харьцуул: аль нь өндөр давтамжтай, урт үргэлжлэх вэ?"],
    params: [{ k: "ev", n: "Үйл явдал", opts: Object.keys(GWE).map((k) => [k, GWE[k][0]]), v: "gw150914" }, { k: "len", n: "Бичлэгийн үргэлжлэх хугацаа", opts: [[9, "9 с"], [18, "18 с"], [36, "36 с"]], v: 9 }, { k: "fr", n: "Долгионы фронт", bool: true, v: true }],
    actions: [{ k: "go", n: "Дохио эхлүүлэх", icon: "play" }, { k: "f", n: "Давтамж хэмжих", pri: true, icon: "plus" }, { k: "calc", n: "Тооцоолох", icon: "check" }],
    chart: { x: "Нийлэх хүртэл τ, мс", y: "f^(−8/3), ×10⁻⁶ с^(8/3)", type: "scatter", fit: true, series: [{ n: "хэмжилт", c: "#2563eb" }] },
    cols: ["τ, мс", "f, Гц", "f^(−8/3), ×10⁻⁶", "h, ×10⁻²¹"],
    reset() { build(); },
    onParam(k) { if (k === "ev") { X.clearRows(); X.plotClear(); build(); X.step(0); } else if (k === "len") start(); else fronts(); },
    onAction(k) {
      if (k === "go") { start(); return; }
      if (k === "f") { if (st !== "run" || tau <= tauE) { X.note("Дохио алга. «Дохио эхлүүлэх»-ийг дарж, нийлэхээс өмнө хэмж."); return; }
        const f = fOf(tau) * (1 + SP.gauss(S.rnd) * 0.008), h = h0(fOf(tau)) * (1 + SP.gauss(S.rnd) * 0.03), y = Math.pow(f, -8 / 3); meas.push({ tau, f, h, y }); X.row([n3(tau * 1e3, 4), n3(f, 4), n3(y * 1e6, 4), n3(h * 1e21, 3)]); X.plot(0, n3(tau * 1e3, 4), n3(y * 1e6, 4)); if (meas.length >= 4) X.step(1); return; }
      if (meas.length < 4) { X.note("Дор хаяж 4 агшинд давтамж хэмж (одоо " + meas.length + ")."); return; }
      const ft = lsq(meas.map((m) => [m.tau, m.y])); if (!ft || !(ft.k > 0)) { X.note("Шулуун тохирсонгүй — өөр агшнуудад дахин хэмж."); return; }
      const tm = Math.pow(5 * ft.k / (256 * Math.pow(Math.PI, 8 / 3)), 0.6), mc = tm / TSUN; let ds = 0; for (const m of meas) ds += d[4] * 4 / m.h * Math.pow(mc * RSM / 2, 5 / 3) * Math.pow(Math.PI * m.f / CC, 2 / 3); const dMpc = ds / meas.length / PC / 1e6; res = { Mc: mc, d: dMpc };
      for (const r of rings) { r.parent?.remove(r); r.geometry.dispose(); r.material.dispose(); } rings = [];
      for (const [i, j, c] of [[0, 1, "#f0abfc"], [1, 2, "#86efac"]]) { const b = tmp.copy(dpos[i]).sub(dpos[j]), D = b.length() * RE; b.normalize(); const ct = clamp(-(sdet[i] - sdet[j]) / D, -1, 1), sn = Math.sqrt(1 - ct * ct); rings.push(S.circle(RSKY * sn, { normal: [b.x, b.y, b.z], center: [b.x * RSKY * ct, b.y * RSKY * ct, b.z * RSKY * ct], color: c, opacity: 0.9, n: 160 })); }
      card(); X.step(3); const each = mc * Math.pow(2, 0.2);
      X.result("<b>" + esc(d[0]) + ":</b> f<sup>−8/3</sup>(τ) шулууны налуугаас чирп масс <b>M<sub>c</sub> = " + fmt.num(mc, 3) + " M☉</b> (нийтлэгдсэн массуудаар " + fmt.num(Mc, 3) + " M☉). Хоёр биет тэнцүү масстай бол тус бүр ≈ " + fmt.num(each, 3) + " M☉ — " + (each > 3 ? "нейтрон одны дээд хязгаараас хүнд, өөрөөр хэлбэл <b>хар нүхнүүд</b>" : "<b>нейтрон одод</b>") + ". Далайцаас зай <b>d ≈ " + fmt.num(dMpc, 3) + " Мпк</b> (" + fmt.num(dMpc * 3.2616, 3) + " сая гэрлийн жил; нийтлэгдсэн " + d[3] + " Мпк). H1–L1-ийн хоцрогдол " + fmt.num((sdet[0] - sdet[1]) / CU * 1e3, 2) + " мс нь эх үүсвэрийг ягаан цагираг дээр, L1–V1-ийнх ногоон цагираг дээр хязгаарлана — огтлолцлын нэг нь шар сумтай давхцана.");
    },
    tick(dt) {
      if (st !== "run") return; const dts = dt * kk; tau -= dts; tacc += dts; let n = Math.floor(tacc / dsamp); tacc -= n * dsamp; if (n > NB) n = NB;
      for (let i = n - 1; i >= 0; i--) { const t = tau + i * dsamp; head = (head + 1) % NB; bH[head] = DET[0][5] * sig(t + sdet[0] / CU) / hscale; bL[head] = DET[1][5] * sig(t + sdet[1] / CU) / hscale; }
      fronts(); const fin = tau < tauE - 6 * taud; if (fin) { st = "end"; fronts(); X.step(2); } sc.draw([{ a: bL, c: DET[1][4] }, { a: bH, c: DET[0][4] }], head, -1.15, 1.15, fin); S.V.wake();
    },
    read() { const on = st === "run" && tau > tauE, f = on ? fOf(tau) : 0, h = on ? h0(f) : 0;
      return [["Нийлэх хүртэл τ", on ? fmt.num(tau * 1e3, 4) : "—", "мс"], ["Давтамж f", on ? fmt.num(f, 4) : "—", "Гц"], ["Хэв гажилт h", on ? fmt.num(h * 1e21, 3) + " ×10⁻²¹" : "—"], ["4 км гарын ΔL = h·L", on ? fmt.sci(h * 4000, 2) + " м" : "—"], ["Долгионы урт λ = c/f", on ? fmt.num(CC / f / 1e3, 4) : "—", "км"], ["Хэмжсэн цэг", meas.length]]; },
    busy: () => false, snap: () => ({ tau, st }), load(s) { if (Number.isFinite(s.tau) && (s.st === "run" || s.st === "end")) { tau = clamp(s.tau, -1, tau0); st = s.st; } },
  };
} };

/* ======================= m07 — Хар нүх ба оддын харилцан үйлчлэл (түрлэгийн задрал, TDE) =======================
   Түрлэгийн радиус r_t = R*·(M/m*)^(1/3). Дотоод нэгж: урт r_t, G·M = 1 → цагийн нэгж √(R*³/(G·m*)) (Нар: 1593 с). Одны хэмжээ ε = (m* : M)^(1/3).
   Парабол тойрог зам (перицентр x·r_t). Од r = r_t-д хүрэхэд бөөмсийг чөлөөлнө («хөлдсөн» ойролцоолол): бөөм бүр массын төвийн хурдтай, цаашид зөвхөн хар нүхний
   Ньютоны таталцалд хөдөлнө → энергийн тархалт ΔE ≈ G·M·R* : r_t², хамгийн бат холбоотой хэсгийн буцах үе T_min = 2π·(r_t²/2R*)^(3/2)/√(GM) ≈ 41 хоног·(M/10⁶)^(1/2) (Нар шиг од).
   Буцаж унах урсгал Ṁ ∝ t^(−5/3) (Rees 1988; Phinney 1989). Перицентр < 2rₛ бол парабол замын бие баригдана (L < 4GM/c). */
const TST = { sun: ["Нар шиг од (1 M☉, 1 R☉)", 1, 1, 5772, "Нар шиг од"], rg: ["Улаан аварга (1 M☉, 20 R☉)", 1, 20, 4000, "улаан аварга"], wd: ["Цагаан одой (0.6 M☉, 0.012 R☉)", 0.6, 0.0122, 22000, "цагаан одой"] };
const TOUT = { surv: "амьд үлдэв", swal: "бүхлээрээ залгигдав", tde: "түрлэгт задрав" };
MODES.m07 = { title: "Хар нүх ба оддын харилцан үйлчлэл", scene: { unit: RSUN, clock: { rate: 0, show: true }, sky: { mw: 0.6 }, fly: { base: 20 } }, make(S, X) {
  const T = S.T, N = S.lo ? 400 : 1200, LB = Math.log(1.3);
  const px = new Float64Array(N + 1), py = new Float64Array(N + 1), pz = new Float64Array(N + 1), vx = new Float64Array(N + 1), vy = new Float64Array(N + 1), vz = new Float64Array(N + 1), tp = new Float64Array(N + 1), en = new Float64Array(N), dr = new Float32Array(N), dph = new Float32Array(N), off = new Float32Array(N * 3), stt = new Uint8Array(N + 1), ret = new Uint8Array(N);
  { const rn = SP.rng(4242); for (let i = 0; i < N; i++) { const a = rn() * TAU, c = rn() * 2 - 1, s = Math.sqrt(1 - c * c), r = Math.cbrt(rn()) * 0.95; off[i * 3] = s * Math.cos(a) * r; off[i * 3 + 1] = c * r; off[i * 3 + 2] = s * Math.sin(a) * r; } }
  const P = dyn(S, N, S.lo ? 2.5 : 3, 60), star = S.star({ k: "star", n: "Од", r: 1, temp: 5772, corona: false, gain: 1.2 }), fg = S.glow([0, 0, 0], { size: 10, color: "#ffe9c4", k: 0, fall: 2.6, order: 59 });
  const mt = new T.Vector3(), mc = new T.Vector3(), mkT = S.mark(mt, "Түрлэгийн радиус r_t", { color: "#fbbf24" }), mkC = S.mark(mc, "Баригдах хил 2rₛ", { color: "#f87171" });
  let bh = null, cT = null, cC = null, path = null, ts = TST.sun, Mb = 1e6, U = 100, eps = 0.01, rsU = 4.24, rsI = 0.04, tunit = 1593, x = 0.8, rcap = 0.06, r0 = 5, t = 0, trel = 0, st = "ready", out = null, nacc = 0, ngone = 0, tfirst = 0, lum = 0, counts = [], jplot = -99, Tmin = 2221, rowed = false, outs = {}, nrow = 0, wcur = 900;
  const rm = (l) => { if (l) { l.parent?.remove(l); l.geometry.dispose(); l.material.dispose(); } };
  const mlab = (m) => "10" + ["⁰", "¹", "²", "³", "⁴", "⁵", "⁶", "⁷", "⁸", "⁹"][Math.round(Math.log10(m))] + " M☉";
  S.clock.text = () => (st === "ready" ? "Од хөөргөхөд бэлэн" : st === "in" ? "Од ойртож байна" : "Задралаас хойш " + tf((t - trel) * tunit, 3));
  function advp(i, tt) {
    let X0 = px[i], Y0 = py[i], Z0 = pz[i], ux = vx[i], uy = vy[i], uz = vz[i], tc = tp[i], n = 0;
    while (tc < tt && n++ < 400) { const r2 = X0 * X0 + Y0 * Y0 + Z0 * Z0, r = Math.sqrt(r2), h = Math.max(Math.min(tt - tc, 0.025 * r * Math.sqrt(r)), 1e-7); let k = -h * 0.5 / (r2 * r); ux += k * X0; uy += k * Y0; uz += k * Z0; X0 += h * ux; Y0 += h * uy; Z0 += h * uz;
      const q2 = X0 * X0 + Y0 * Y0 + Z0 * Z0, q = Math.sqrt(q2); k = -h * 0.5 / (q2 * q); ux += k * X0; uy += k * Y0; uz += k * Z0; tc += h; if (q < rcap) { stt[i] = 3; break; } }
    px[i] = X0; py[i] = Y0; pz[i] = Z0; vx[i] = ux; vy[i] = uy; vz[i] = uz; tp[i] = tc;
  }
  function preview() { rm(path); x = +X.p.x; r0 = Math.max(5, 3.5 * x); const f0 = Math.acos(2 * x / r0 - 1), pts = []; for (let i = 0; i <= 90; i++) { const f = -f0 + 2 * f0 * i / 90, r = 2 * x / (1 + Math.cos(f)) * U; pts.push([r * Math.cos(f), 0, r * Math.sin(f)]); } path = over(S.line(pts, { color: "#93c5fd", opacity: 0.45 }), 57); }
  function idle() { st = "ready"; out = null; t = 0; nacc = 0; ngone = 0; lum = 0; rowed = false; counts = []; jplot = -99; fg.material.uniforms.uK.value = 0; preview(); const f0 = -Math.acos(2 * x / r0 - 1); px[N] = r0 * Math.cos(f0); py[N] = 0; pz[N] = r0 * Math.sin(f0);
    const q = Math.sqrt(1 / (2 * x)), vr = q * Math.sin(f0), vt = q * (1 + Math.cos(f0)); vx[N] = vr * Math.cos(f0) - vt * Math.sin(f0); vy[N] = 0; vz[N] = vr * Math.sin(f0) + vt * Math.cos(f0); tp[N] = 0; stt[N] = 0; stt.fill(0); ret.fill(0); star.show(true); draw(); card(); }
  function build() {
    ts = TST[X.p.star] || TST.sun; Mb = +X.p.M; U = ts[2] * Math.cbrt(Mb / ts[1]); eps = ts[2] / U; rsU = RSM * Mb / RSUN; rsI = rsU / U; tunit = Math.sqrt((ts[2] * RSUN) ** 3 / (GMS * ts[1])); Tmin = TAU * Math.pow(1 / (2 * eps), 1.5);
    if (bh) bh.remove(); bh = S.blackHole({ k: "bh", n: "Хар нүх (" + mlab(Mb) + ")", rs: rsU, disk: false, ro: 8 }); star.setR(ts[2]); star.setTemp(ts[3]);
    rm(cT); rm(cC); cT = over(S.circle(U, { color: "#fbbf24", opacity: 0.8, n: 180 }), 58); cC = over(S.circle(2 * rsU, { color: "#f87171", opacity: 0.85, n: 120 }), 58); mt.set(-U * 0.72, 0, -U * 0.72); mc.set(0, 0, 2 * rsU + U * 0.1);
    idle(); home();
  }
  function home() { mkT.show(true); mkC.show(true); wcur = Math.max(U, 2 * rsU) * 9; fg.material.uniforms.uSize.value = wcur * 0.1; S.frame({ center: [U * 0.6, 0, 0], w: wcur, h: wcur * 0.66, dir: [0, 1, 0.42] }, 0); }
  function card() { S.card("<h5>" + esc(ts[4]) + " ↔ " + mlab(Mb) + " хар нүх</h5><table><tr><td>rₛ</td><td>" + fmt.num(rsU, 3) + " R☉</td></tr><tr><td>Түрлэгийн радиус r_t</td><td>" + fmt.num(U, 3) + " R☉</td></tr><tr><td>r_t / rₛ</td><td>" + fmt.num(U / rsU, 3) + "</td></tr><tr><td>Перицентр</td><td>" + fmt.num(x * U / rsU, 3) + " rₛ</td></tr><tr><td>Үр дүн</td><td>" + (out ? "<b>" + TOUT[out] + "</b>" : "?") + "</td></tr><tr><td>Эхний буцалт</td><td>" + (tfirst && out === "tde" ? tf(tfirst * tunit) : "?") + "</td></tr></table><small>" + (U < 2 * rsU ? "r_t < 2rₛ: од задрахаасаа өмнө хаяанд орно" : "Улбар шар — холбоотой хэсэг, цэнхэр — зугтах хэсэг") + "</small>"); }
  function draw() {
    const a = P.a, c = P.c, rigid = st === "ready" || st === "in", cx = px[N], cz = pz[N];
    if (rigid) { star.pos.set(cx * U, 0, cz * U); for (let i = 0; i < N; i++) { a[i * 3] = (cx + off[i * 3] * eps) * U; a[i * 3 + 1] = off[i * 3 + 1] * eps * U; a[i * 3 + 2] = (cz + off[i * 3 + 2] * eps) * U; c[i * 3] = 1; c[i * 3 + 1] = 0.85; c[i * 3 + 2] = 0.55; } }
    else for (let i = 0; i < N; i++) { const s = stt[i]; if (s === 3) { c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = 0; continue; }
      if (s === 2) { a[i * 3] = dr[i] * Math.cos(dph[i]) * U; a[i * 3 + 1] = 0; a[i * 3 + 2] = dr[i] * Math.sin(dph[i]) * U; c[i * 3] = 1; c[i * 3 + 1] = 0.92; c[i * 3 + 2] = 0.7; continue; }
      a[i * 3] = px[i] * U; a[i * 3 + 1] = py[i] * U; a[i * 3 + 2] = pz[i] * U; if (en[i] < 0) { c[i * 3] = 1; c[i * 3 + 1] = 0.5; c[i * 3 + 2] = 0.16; } else { c[i * 3] = 0.45; c[i * 3 + 1] = 0.72; c[i * 3 + 2] = 1; } }
    P.commit();
  }
  function row() { if (rowed) return; rowed = true; outs[out] = 1; nrow++; card(); X.step(2);
    X.row([mlab(Mb), ts[4], x, n3(x * U / rsU, 3), TOUT[out], out === "tde" && tfirst ? n3(tfirst * tunit / 86400, 3) : "—"]);
    if (nrow >= 3 && Object.keys(outs).length >= 2) { X.step(4); const mh = Math.pow(ts[2] * RSUN / (2 * RSM), 1.5) / Math.sqrt(ts[1]); X.result("Од <b>r_t = R*·(M/m*)<sup>1/3</sup></b>-ээс дотогш орвол хар нүхний түрлэгийн хүч өөрийнх нь таталцлаас давж одыг урт урсгал болгон сунгана. Задарсан бодисын тал нь зугтаж, тал нь буцаж унан аккрецийн диск үүсгэж гэрэлтэнэ; буцах урсгал <b>Ṁ ∝ t<sup>−5/3</sup></b>-аар буурна. Перицентр 2rₛ-ээс бага бол од бүхлээрээ хаяанд орно. " + esc(ts[4]) + "-д r_t = 2rₛ болох хар нүхний масс ≈ <b>" + fmt.sci(mh, 2) + " M☉</b> — үүнээс хүнд хар нүх ийм одыг гэрэл гаргалгүй залгина (Хиллсийн масс)."); } }
  function release() {
    st = "free"; trel = t; star.show(false); tfirst = 0; const forced = x * U < 2 * rsU; if (forced) rcap = Math.max(1.5 * rsI, 1.03 * x);
    { const rc = Math.hypot(px[N], pz[N]); off[0] = -px[N] / rc; off[1] = 0; off[2] = -pz[N] / rc; off[3] = px[N] / rc; off[4] = 0; off[5] = pz[N] / rc; }   // 0, 1-р бөөм: одны гадаргын хар нүхэнд хамгийн ойр ба хол цэг (ΔE = ∓GM·R*/r_t² — онолын T_min-ийн тодорхойлолт)
    for (let i = 0; i < N; i++) { px[i] = px[N] + off[i * 3] * eps; py[i] = off[i * 3 + 1] * eps; pz[i] = pz[N] + off[i * 3 + 2] * eps; vx[i] = vx[N]; vy[i] = vy[N]; vz[i] = vz[N]; tp[i] = t; stt[i] = 1; ret[i] = 0; en[i] = 0.5 * (vx[i] ** 2 + vy[i] ** 2 + vz[i] ** 2) - 1 / Math.hypot(px[i], py[i], pz[i]); }
    if (!forced) { out = "tde"; card(); const th = [], my = ts[1] / (3 * Tmin * tunit / YEAR); for (let i = 0; i <= 24; i++) { const u = Math.pow(14, i / 24); th.push([n3(Math.log10(u * Tmin * tunit / 86400), 4), n3(my * Math.pow(u, -5 / 3), 3)]); } X.plotSet(1, th); }
  }
  return {
    goal: "Галактикийн төвийн хэт их масстай хар нүхэнд хэт ойртсон одыг <b>түрлэгийн хүч</b> урж задалдаг (TDE). Одыг янз бүрийн зайгаар өнгөрүүлж, <b>амьд үлдэх · задрах · бүхлээрээ залгигдах</b> гурван үр дүнгийн хилийг олж, буцаж унах бодисын урсгал хугацаанаас хэрхэн хамаарахыг хэмжинэ.",
    kit: ["Хар нүх (10⁴–10⁸ M☉) ба од (Нар шиг, улаан аварга, цагаан одой) — бодит масштаб: 1 нэгж = 1 R☉", "Одны загвар: " + N + " бөөм (Ньютоны таталцал)", "Түрлэгийн радиус r_t ба баригдах хил 2rₛ-ийн тойрог", "Буцаж унасан бодисын тоолуур → Ṁ(t)", "Хурдасдаг цаг (задралын дараа хугацаа экспоненциал хурдасна)"],
    theory: "Хар нүхний таталцал одны ойрын ба холын талд ялгаатай — <b>түрлэгийн хүч</b>. Энэ нь одны өөрийн таталцлаас давах зай: <b>r_t = R*·(M/m*)<sup>1/3</sup></b>.<br>Перицентр r_p < r_t бол од задарна. Бөөмсийн энергийн тархалт ΔE ≈ G·M·R*/r_t²: тал нь холбоотой (эллипс замаар буцна), тал нь зугтана.<br>Хамгийн бат холбоотой хэсэг <b>T_min ≈ 41 хоног·(M/10⁶ M☉)<sup>1/2</sup></b>-ийн дараа буцаж ирнэ (Нар шиг од). Дараа нь Кеплерийн 3-р хуулиас урсгал <b>Ṁ ∝ t<sup>−5/3</sup></b>.<br>rₛ ∝ M боловч r_t ∝ M<sup>1/3</sup> тул маш хүнд хар нүхэнд r_t нь хаяаны дотор орно — од гэрэл гаргалгүй бүхлээрээ алга болно (Хиллсийн масс ≈ 10⁸ M☉).<br>Парабол замын бие перицентр нь 2rₛ-ээс бага бол баригдана.",
    safety: "Ньютоны таталцал, «хөлдсөн» ойролцоолол: од r_t-д хүрэх хүртэл хатуу, дараа нь бөөмс бие даан хөдөлнө (одны өөрийн таталцал, даралт, хэсэгчилсэн задралыг тооцоогүй). Буцсан бодис перицентртээ шууд диск болно гэж үзсэн (бодитоор урсгалууд мөргөлдөж аажим дугуйрна). Харьцангуйн прецесс байхгүй. Задралын дараа цаг хурдасдаг тул хөдөлгөөн жигд биш харагдана.",
    steps: ["Хар нүхний масс, одны төрлийг сонго. Шар тойрог — r_t, улаан — 2rₛ.", "Перицентрийн зайг r_p/r_t = 0.8 болгож «Хөөргөх»-ийг дар: од урсгал болон сунахыг ажигла.", "Буцаж унах бодис диск үүсгэж, Ṁ(t) график зурагдана. Онолын t⁻⁵ᐟ³ шулуунтай харьцуул.", "r_p/r_t-г 1.5 (амьд үлдэнэ) ба 0.3 болгож давт.", "Массыг 10⁸ M☉ болгож, эсвэл цагаан одой сонгож аль тохиолдолд бүхлээрээ залгигдахыг ол."],
    params: [{ k: "M", n: "Хар нүхний масс", opts: [[1e4, "10⁴ M☉ (завсрын масстай)"], [1e5, "10⁵ M☉"], [1e6, "10⁶ M☉"], [1e7, "10⁷ M☉"], [1e8, "10⁸ M☉"]], v: 1e6 }, { k: "star", n: "Од", opts: Object.keys(TST).map((k) => [k, TST[k][0]]), v: "sun" }, { k: "x", n: "Перицентр r_p / r_t", u: "", min: 0.3, max: 2.5, step: 0.1, v: 0.8 }, { k: "auto", n: "Камер урсгалыг дагаж холдох", bool: true, v: true }],
    actions: [{ k: "go", n: "Хөөргөх", pri: true, icon: "play" }, { k: "new", n: "Шинэ од", icon: "reset" }, { k: "follow", n: "Одыг дагах", icon: "eye" }],
    chart: { x: "lg t (хоног)", y: "Ṁ, M☉/жил", type: "both", logy: true, series: [{ n: "хэмжсэн буцах урсгал", c: "#f97316" }, { n: "онол: t^(−5/3)", c: "#94a3b8" }] },
    cols: ["M хар нүх", "Од", "r_p / r_t", "r_p / rₛ", "Үр дүн", "Эхний буцалт, хоног"],
    reset() { outs = {}; nrow = 0; build(); },
    onParam(k) { if (k === "auto") return; if (k === "x") { if (st === "ready") { idle(); X.step(0); } else X.note("Шинэ зайг хэрэглэхийн тулд «Шинэ од»-ыг дар."); return; } X.plotClear(); build(); X.step(0); },
    onAction(k) {
      if (k === "go") { if (st !== "ready") { X.plotClear(); idle(); home(); } rcap = x * U < 2 * rsU ? Math.max(1.5 * rsI, 1.03 * x) : 1.5 * rsI; st = "in"; X.step(1); return; }
      if (k === "new") { X.plotClear(); idle(); home(); return; }
      if (st === "ready" || st === "in") S.goto(star, { dist: 14, sec: 1.5 }); else X.note("Од задарсан — дагах биет алга. Чөлөөтэй нисэж үз.");
    },
    tick(dt) {
      if (st === "ready" || st === "done") return; const rc = Math.hypot(px[N], pz[N]);
      if (st === "in") { let dts = dt * (0.4 * Math.pow(Math.max(rc, 0.3), 1.5) + 0.12); { const vr0 = (px[N] * vx[N] + pz[N] * vz[N]) / Math.max(rc, 1e-9); if (vr0 < 0 && rc > 1) dts = Math.min(dts, 0.6 * (rc - 1) / -vr0 + 2e-4); }   // чөлөөлөх агшинг r = r_t дээр нарийн барина
        t += dts; advp(N, t); const r = Math.hypot(px[N], pz[N]), vr = (px[N] * vx[N] + pz[N] * vz[N]) / r;
        if (stt[N] === 3) { out = "swal"; st = "done"; star.show(false); for (let i = 0; i < N; i++) stt[i] = 3; stt[N] = 0; st = "free"; draw(); st = "done"; row(); return; }
        if (r <= 1 && vr < 0) release(); else if (vr > 0 && r > r0 * 0.98) { out = "surv"; st = "done"; row(); } draw(); return; }
      t += dt * Math.max(0.4 * Math.pow(Math.max(rc, 0.3), 1.5) + 0.12, 1.0 * (t - trel)); advp(N, t); let nn = 0, alive = 0;
      if (X.p.auto) { const ext = Math.min(1.75 * Math.pow(t - trel + 1, 2 / 3) + 1, 1.3 / eps), w = Math.max(Math.max(U, 2 * rsU) * 9, 2.5 * ext * U); if (Math.abs(w - wcur) > 0.025 * wcur) { wcur = w; const q = 0.42 * ext * U / Math.max(rc, 1e-6); fg.material.uniforms.uSize.value = w * 0.1; mkT.show(false); mkC.show(false); S.frame({ center: [px[N] * q, 0, pz[N] * q], w, h: w * 0.66, dir: [0, 1, 0.42] }, 0); } }
      for (let i = 0; i < N; i++) { const s = stt[i]; if (s === 2) { dph[i] += dt * 1.6 * Math.pow(dr[i] / (2 * x), -1.5); continue; } if (s !== 1) continue; advp(i, t); if (stt[i] === 3) { ngone++; continue; } alive++;
        if (en[i] >= 0) continue; const r = Math.hypot(px[i], py[i], pz[i]), vr = (px[i] * vx[i] + py[i] * vy[i] + pz[i] * vz[i]) / r;
        if (ret[i] === 0) { if (vr > 0 && r > 3 * x) ret[i] = 1; } else if (ret[i] === 1) { if (vr < 0) ret[i] = 2; } else if (r < 3 * x || vr > 0) { stt[i] = 2; dr[i] = 2 * x * (0.7 + 0.8 * S.rnd()); dph[i] = Math.atan2(pz[i], px[i]); nacc++; nn++; const tf0 = TAU * Math.pow(-2 * en[i], -1.5); if (!tfirst || tf0 < tfirst) tfirst = tf0; /* tf0 — бөөмийн тойрог замын үе (энергиэс): кадрын алхмаас үл хамаарах яг буцах хугацаа */ const j = Math.floor(Math.log(tf0 / Tmin) / LB) + 20; if (j >= 0 && j < 80) counts[j] = (counts[j] || 0) + 1; } }
      lum = lum * Math.exp(-dt / 0.7) + nn * 0.6; fg.material.uniforms.uK.value = Math.min(lum, 6) * 0.4; draw();
      if (out === "tde") { const jd = Math.floor(Math.log(Math.max(t - trel, 1e-9) / Tmin) / LB) + 18; if (jplot < 0) jplot = 0; for (; jplot <= jd && jplot < 80; jplot++) { const cn = counts[jplot] || 0; if (cn < 2) continue; const ta = Tmin * Math.pow(1.3, jplot - 20), tb = ta * 1.3; X.plot(0, n3(Math.log10(Math.sqrt(ta * tb) * tunit / 86400), 4), n3(cn / N * ts[1] / ((tb - ta) * tunit / YEAR), 3)); }
        if (nacc >= 5) { row(); X.step(3); } if (t - trel > 14 * Tmin) { st = "done"; } }
      else if (ngone >= N * 0.98 || (alive === 0)) { out = "swal"; st = "done"; row(); }
      else if (t - trel > 60 && ngone < N * 0.5 && !out) { out = "tde"; }
    },
    read() { const r = Math.hypot(px[N], pz[N]), v = Math.hypot(vx[N], vz[N]) * U * RSUN / tunit;
      return [["Түрлэгийн радиус r_t", fmt.num(U, 3), "R☉"], ["r_t / rₛ", fmt.num(U / rsU, 3)], ["Массын төвийн зай", fmt.num(r, 3), "r_t"], ["Массын төвийн хурд", fmt.num(v / 1e3, 3) + " км/с (" + fmt.num(Math.min(v / CC, 1), 2) + " c)"], ["Буцаж унасан", fmt.num(nacc / N * 100, 3), "%"], ["Хаяанд орсон", fmt.num(ngone / N * 100, 3), "%"]]; },
    busy: () => st === "in" || st === "free", snap: () => ({}), load() {},
  };
} };

L.sim("bhx", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
