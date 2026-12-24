/* surgalt.mn — сансар судлалын хөдөлгүүр «spy»: «Сансрын үзэгдэл» салбарын сүүлийн 9 лаборатори (spacephen-10 … spacephen-18). Kit: lab-sim-spk.js (SGSpace).
   Бусад хөдөлгүүрт байгаа ижил сэдвээс (sph m06 супернова, exo m02 транзит, emx m02/m03 хиртэлт, neb m02–m06, nex m01–m06, bhn m04, gax m06, bhx m04–m07) өөр өнцгөөр:
     m01 — Оддын дэлбэрэлт: шинэ од (нова) — цагаан одой дээр устөрөгч хуримтлагдаж дулаан цөмийн дэлбэрэлт болох; давтагдах үе t_rec(M, Ṁ), t₂ → оргил гэрэлтэлт
     m02 — Гаригийн дамжин өнгөрөлт: Сугар (2012, 2004), Буд (2019) Нарны дискээр — хоёр станцын зэрэг зургийн параллаксаас одон орны нэгжийг (а.н.) хэмжинэ
     m03 — Оддын халхлалт: астероидын сүүдрийг 9 станцаар цаглаж хөвчүүдээс хэлбэр, хэмжээг сэргээх; Хариклогийн цагираг
     m04 — Сансрын тоосны үүл: зурхайн тоос — гэрлийн даралт (β) ба Пойнтинг–Робертсоны тормозлолт; ширхэг үлээгдэх / Нар руу мушгиран унах хугацаа
     m05 — Мананцар: Hα гэрэлтэлтийг харах шугамаар зүсэж хэмжих (эмиссийн хэмжүүр) → хөндий бөмбөлөг бүтэц, n_e, ионжсон масс
     m06 — Квазар: спектрийн цацаргалтын шугамыг таньж улаан шилжилт z, зай, гэрэлтэлт, хар нүхний доод массыг олно
     m07 — Блазар: тийрэлтийн зангилааны «гэрлээс хурдан» харагдах хөдөлгөөн β_app(θ, Γ), Доплерийн өсгөлт — VLBI зургийн цуваагаар
     m08 — Галактикийн идэвхтэй цөм: цуурайн зураглал (reverberation mapping) — шугамын хоцрогдол τ, өргөн σ → хар нүхний масс, вириалын коэффициент f
     m09 — Сансрын цацраг: агаарын өргөн бороо — гүний муруй (X_max), газрын детекторын сүлжээгээр S(1000) → анхдагч бөөмийн энерги, найрлага
   Эх сурвалж:
     m01: цагаан одойн масс–радиус — Nauenberg (1972); гал авалцах даралт P ≈ 2×10¹⁹ дин/см² — Fujimoto (1982), Truran & Livio (1986); t₃(M) — Livio (1992) (ойролцоо);
          M_V = −11.32 + 2.55 lg t₂ — Downes & Duerbeck (2000); хаягдлын хурд lg v = 3.70 − 0.5 lg t₃ — McLaughlin (1960). T CrB, RS Oph-ийн давтагдах үе — ойролцоо.
     m02: өнгөрөлтийн агшин, хамгийн бага зай, үргэлжлэх хугацаа — NASA Eclipse Web Site (F. Espenak, «Transits of Venus / Mercury» каталог), дугуйрсан; гаригийн зайг kit-ийн
          JPL ойролцоо элементээр тооцно; π☉ = 8.794143″ (IAU). Буд 2019 Нарны төвөөс хойгуур өнгөрсөн — эх сурвалж: JPL Horizons (геоцентр, 2019-11-11 15:20 UT: Δδ = +70″, зай 75.9″).
     m03: Интерамниа 362×348×310 км — Hanuš нар (2020, A&A 633, A65); Эрос 34.4×11.2×11.2 км — NEAR Shoemaker; Харикло ба C1R, C2R цагираг (391 км, 405 км; өргөн ≈ 7, 3 км;
          оптик гүн ≈ 0.4, 0.06; нээлтийн өнцөг 33.8°; сүүдрийн хурд 21.6 км/с) — Braga-Ribas нар (2014, Nature 508, 72); биеийн тэнхлэг — Morgado нар (2021), ойролцоо.
     m04: β = 0.57 Q_pr / (ρ s) — Burns, Lamy & Soter (1979, Icarus 40, 1); a, e-ийн зууны өөрчлөлт — Wyatt & Whipple (1950).
     m05: 1 Рэлей ↔ EM = 2.75 пк·см⁻⁶ (T = 10⁴ K) — Reynolds; M57, Хеликс — O'Dell нар (2007, 2013; 2004), Розетта — Celnik (1985): хэмжээ, n_e ойролцоо, зай — Gaia (ойролцоо).
     m06: шугамын долгионы урт, эквивалент өргөн, f_λ ∝ λ^−1.56 — Vanden Berk нар (2001, AJ 122, 549); z: 3C 273 — Schmidt (1963), ULAS J1342+0928 — Bañados нар (2018); хэмжээ ойролцоо.
     m07: β_app = β sin θ / (1 − β cos θ) — Rees (1966); 3C 279, M87 (HST-1 ≈ 6c — Biretta нар 1999), 3C 273, BL Lac-ийн Γ, θ — ойролцоо баримжаа.
     m08: M = f c τ σ² / G — Peterson нар (2004, ApJ 613, 682): NGC 5548, NGC 4151 (Bentz нар 2006: τ = 6.6 хоног, M = 4.57×10⁷ M☉ — шалгасан), 3C 273 (Kaspi нар 2000) — NGC 5548, 3C 273-ийн τ, M ойролцоо; ICCF арга — Gaskell & Peterson (1987).
     m09: Гайссер–Хилласын муруй; X_max ба сунах хурд ≈ 58 г/см²/декад, N_max ≈ 0.7 E/ГэВ — ойролцоо; хажуугийн тархалт, E = A·S₃₈^B (A = 0.186 ЭэВ, B = 1.03), CIC —
          Pierre Auger Collaboration (2020, PRD 102, 062005), ойролцоолсон. Агаар мандал — изотерм, H = 8 км. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const PI = Math.PI, lg = Math.log10;
const MODES = {};

/* ======================= нийтлэг туслахууд ======================= */
const row2 = (a, b) => "<tr><td>" + a + "</td><td>" + b + "</td></tr>";
const p2 = (v) => String(v).padStart(2, "0");
const hmsUT = (sec) => { const s = ((Math.round(sec) % 86400) + 86400) % 86400; return p2(Math.floor(s / 3600)) + ":" + p2(Math.floor(s / 60) % 60) + ":" + p2(s % 60); };
const setLine = (ln, pts) => { const p = ln.geometry.attributes.position; for (let i = 0; i < pts.length; i++) p.setXYZ(i, pts[i][0], pts[i][1], pts[i][2]); p.needsUpdate = true; ln.geometry.computeBoundingSphere(); };
const onTop = (o, order = 9) => { o.frustumCulled = false; o.renderOrder = order; o.material.depthTest = false; o.material.transparent = true; return o; };
// шугаман тохируулга y = a·x + b
function linfit(pts) { const n = pts.length; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; } const d = n * sxx - sx * sx; if (n < 2 || Math.abs(d) < 1e-12) return { a: 0, b: n ? sy / n : 0 }; const a = (n * sxy - sx * sy) / d; return { a, b: (sy - a * sx) / n }; }
// гэрэлтэлтийн зай (Мпк): хавтгай ΛCDM, H₀ = 67.7, Ω_m = 0.31 → [d_L, гэрэл явсан хугацаа (тэрбум жил)]
function cosmo(z) { const H0 = 67.7, Om = 0.31, N = 400; let s = 0, tl = 0; for (let i = 0; i < N; i++) { const x = ((i + 0.5) / N) * z, E = Math.sqrt(Om * (1 + x) ** 3 + 1 - Om); s += 1 / E; tl += 1 / (E * (1 + x)); } const dc = ((299792.458 / H0) * s * z) / N; return { dL: dc * (1 + z), dA: dc / (1 + z), tl: ((977.8 / H0) * tl * z) / N }; }
/* Өөрийн цэгэн үүл (байрлал, өнгө, хэмжээг кадр бүр шинэчилж болно): pos/col/siz — Float32Array; commit() дуудна. Хэмжээ — орчлонгийн нэгжээр, дэлгэц дээр min…max пикселээр хязгаарлана. */
function dots(S, n, o = {}) {
  const T = S.T, pos = new Float32Array(n * 3), col = new Float32Array(n * 3).fill(1), siz = new Float32Array(n).fill(o.size ?? 1), g = new T.BufferGeometry();
  const aP = new T.BufferAttribute(pos, 3), aC = new T.BufferAttribute(col, 3), aS = new T.BufferAttribute(siz, 1); g.setAttribute("position", aP); g.setAttribute("aC", aC); g.setAttribute("aS", aS);
  const u = { uPx: { value: 900 }, uGain: { value: o.gain ?? (S.lo ? 1.7 : 2.3) }, uMin: { value: o.min ?? 3 }, uMax: { value: o.max ?? 48 } }, bs = new T.Vector2();
  const m = new T.Points(g, new T.ShaderMaterial({ uniforms: u, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: o.depthTest ?? true,
    vertexShader: "attribute vec3 aC; attribute float aS; uniform float uPx; uniform float uMin; uniform float uMax; varying vec3 vC; varying float vK;\nvoid main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float s = aS * uPx / max(-mv.z, 1e-9); vK = clamp(s / uMin, 0.35, 1.0); gl_PointSize = clamp(s, uMin, uMax); vC = aC; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform float uGain; varying vec3 vC; varying float vK;\nvoid main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; float a = exp(-d * 3.2) * (1.0 - d); gl_FragColor = vec4(vC * a * uGain * vK, 1.0);" + SP.GLSL.END + "}" }));
  m.frustumCulled = false; m.renderOrder = o.order ?? 7; (o.parent || S.root).add(m);
  m.onBeforeRender = (r, sc, cam) => { r.getDrawingBufferSize(bs); u.uPx.value = bs.y / (2 * Math.tan(((cam.fov || 45) * D2R) / 2)); };
  return { obj: m, pos, col, siz, u, n, commit() { aP.needsUpdate = aC.needsUpdate = aS.needsUpdate = true; S.V.wake(); } };
}
// картын доор жижиг зураг (canvas) залгана: S.card() innerHTML-ийг сольдог тул карт шинэчлэх бүрд дахин залгана
function cardCanvas(S, html, cv) { const el = S.card(html); if (el && cv) { cv.style.cssText = "display:block;width:100%;margin-top:6px;border-radius:6px;background:#060b14"; el.append(cv); } return el; }

/* ======================= m01 — Оддын дэлбэрэлт: шинэ од (нова) =======================
   Ойр хос од: улаан одой Рошийн хөндийгөө дүүргэж, L₁ цэгээр цагаан одой руу бодис урсгана. Гадаргад хуримтлагдсан устөрөгчийн давхаргын ёроолын даралт
   P = G·M·ΔM / (4π R⁴) нь P_кр ≈ 2×10¹⁹ дин/см² хүрэхэд дулаан цөмийн урвал (CNO) гинжин хэлбэрээр гал авалцана → ΔM_гал = 4π R⁴ P_кр / (G M), t_rec = ΔM_гал / Ṁ.
   Супернова (sph m06)-гаас ялгаатай нь од устахгүй — мөчлөг давтагдана. */
const NV = { G: 6.674e-8, Ms: 1.989e33, Rs: 6.957e10, Pc: 2e19 };
const wdR = (m) => 0.0112 * Math.sqrt(Math.pow(m / 1.44, -2 / 3) - Math.pow(m / 1.44, 2 / 3)); // R☉
const novaMign = (m) => { const R = wdR(m) * NV.Rs; return (4 * PI * R ** 4 * NV.Pc) / (NV.G * m * NV.Ms) / NV.Ms; }; // M☉
const novaT3 = (m) => { const x = m / 1.4; return (51.3 / x) * Math.pow(Math.max(Math.pow(x, -4 / 3) - Math.pow(x, 4 / 3), 1e-4), 1.5); }; // хоног
MODES.m01 = { title: "Оддын дэлбэрэлт", scene: { unit: 6.957e8, clock: { show: true, rate: 0 }, sky: { mw: 0.6 }, ambient: 0.03, bloom: 0.8 }, make(S, X) {
  const T = S.T, A = 1.75, ZOOM = 12, NS = S.lo ? 70 : 140, NPF = S.lo ? 150 : 380, rnd = SP.rng(1901), TA = 2.5;
  const don = S.star({ k: "don", n: "Улаан одой (донор)", r: 0.62, pos: [A, 0, 0], temp: 3500, gain: 0.8, spots: 0.3, corona: false, light: false });
  const wd = S.star({ k: "wd", n: "Цагаан одой (×12 томруулсан)", r: 0.05, temp: 30000, gain: 1.15, spots: 0, corona: false });
  const disk = S.disk({ in: 0.08, out: 0.62, hot: "#f2f6ff", cool: "#ff7a30", gain: S.lo ? 1.0 : 1.3 });
  const layer = S.glow(wd, { size: 0.4, color: "#8fb6ff", k: 0.1, fall: 2.4 }), flash = S.glow(wd, { size: 4, color: "#dfe9ff", k: 0, fall: 2.2 });
  const st = dots(S, NS, { min: 2.5, max: 12, gain: S.lo ? 1.3 : 1.8 }), so = [];
  for (let i = 0; i < NS; i++) { st.col.set([1, 0.58, 0.3], i * 3); st.siz[i] = 0.03 + 0.03 * rnd(); so.push([rnd(), (rnd() - 0.5) * 0.05, (rnd() - 0.5) * 0.05]); }
  const dirs = [], fr = []; for (let i = 0; i < NPF; i++) { const u = rnd() * 2 - 1, a = rnd() * TAU, s = Math.sqrt(1 - u * u); dirs.push([s * Math.cos(a), u, s * Math.sin(a)]); fr.push(0.6 + 0.4 * Math.pow(rnd(), 0.6)); }
  const pf = S.puffs({ n: NPF, seed: 34, gain: S.lo ? 0.4 : 0.2, at: () => ({ p: [0, 0, 0], s: 0.01, c: [1, 0.6, 0.3], a: 0 }) });
  const orb = S.circle(A, { color: "#7f9cc4", opacity: 0.35 }), RG = [[215, "Дэлхийн тойрог замын хэмжээ · 1 а.н."], [1118, "Бархасбадийн тойрог замын хэмжээ · 5.2 а.н."], [6460, "Далайн вангийн тойрог замын хэмжээ · 30 а.н."]].map(([r, n]) => ({ r, c: S.circle(r, { color: "#7f9cc4", opacity: 0.5, n: 160 }), m: S.mark(new T.Vector3(r * 0.72, 0, r * 0.7), n, { color: "#9fb8e0" }) }));
  const l1 = new T.Vector3(), mL1 = S.mark(() => l1, "Устөрөгчийн урсгал (L₁ цэгээр)", { color: "#fdba74" });
  let ph = "idle", phi = 0.6, ta = 0, td = 0, f = 0.3, cur = null, cyc = null, pend = false, t2m = 0, nRec = 0, seen = {}, Mv = 4, Rph = 0.05, Rsh = 0, puffOn = false; const tc = [0, 0, 0];
  const Mw = () => clamp(+X.p.mwd || 1.25, 0.6, 1.35), lgm = () => clamp(Number.isFinite(+X.p.lgm) && X.p.lgm !== "" ? +X.p.lgm : -8, -10, -7);
  const model = () => { const m = Mw(), md = Math.pow(10, lgm()), mign = novaMign(m), t3 = novaT3(m), t2 = 0.561 * t3; return { m, lgm: lgm(), Rk: wdR(m) * 695700, mign, trec: mign / md, t3, t2, Mpk: -11.32 + 2.55 * lg(t2), Mq: 4.0 - 0.8 * (lgm() + 9), v: Math.pow(10, 3.7 - 0.5 * lg(t3)) }; };
  // загварын гэрлийн муруй: огцом өсөлт (0.06 t₃), дараа нь Δm = 7.5 lg(1 + t / 0.66 t₃) (F ∝ t⁻³) — t₃-т яг 3 хэмжээ, t₂ = 0.561 t₃-т 2 хэмжээ буурна
  const magAt = (c, d) => { const tr = 0.06 * c.t3; return d < tr ? c.Mq + (c.Mpk - c.Mq) * Math.pow(d / tr, 0.6) : Math.min(c.Mq, c.Mpk + 7.5 * lg(1 + (d - tr) / (0.6614 * c.t3))); };
  const basePa = (c, frac) => (NV.G * c.m * NV.Ms * c.mign * frac * NV.Ms) / (4 * PI * Math.pow((c.Rk / 695700) * NV.Rs, 4)) / 10; // Па
  function draw() {
    const c = ph === "idle" ? model() : cur, r0 = (c.Rk / 695700) * ZOOM, er = ph === "tnr", lu = layer.material.uniforms, fu = flash.material.uniforms;
    if (!er) { Rph = r0; Rsh = 0; Mv = c.Mq; wd.setR(r0); wd.setTemp(30000); wd.u.uGain.value = 1.15; if (wd.u.uLimb) wd.u.uLimb.value = 0.6; lu.uSize.value = r0 * (3 + 5 * f); lu.uK.value = (S.lo ? 0.5 : 0.8) * (0.15 + 0.85 * f); fu.uK.value = 0;
      if (puffOn) { for (let i = 0; i < NPF; i++) pf.set(i, { a: 0 }); pf.commit(); puffOn = false; } }
    else {
      const tr = 0.06 * c.t3, RM = 200; Mv = magAt(c, td); Rph = td < tr ? lerp(r0, RM, Math.pow(td / tr, 1.4)) : r0 + (RM - r0) * Math.exp(-(td - tr) / (0.3 * c.t3));
      const Lr = Math.pow(10, 0.4 * (4.74 - Mv)), Tk = clamp((5772 * Math.pow(Lr, 0.25)) / Math.sqrt(Math.max(Rph, 0.5)), 6000, 40000), lk = clamp((c.Mq - Mv) / (c.Mq - c.Mpk), 0, 1), rgb = SP.tempRGB(Tk);
      wd.setR(Rph); wd.setTemp(Tk); wd.u.uGain.value = 1.5; if (wd.u.uLimb) wd.u.uLimb.value = 0.9; lu.uK.value = 0; fu.uSize.value = Rph * (2.2 + 1.6 * lk); fu.uK.value = (S.lo ? 0.2 : 0.22) * lk * lk; fu.uCol.value.setRGB(rgb[0], rgb[1], rgb[2]);
      Rsh = (c.v * 86400 * Math.max(td - tr * 0.3, 0)) / 695700; const al = clamp(td / (0.3 * tr + 1e-6), 0, 1) * clamp(1.2 - td / (1.4 * c.t3), 0.3, 1) * 0.45, hot = clamp(1 - td / (0.5 * c.t3), 0, 1);
      for (let i = 0; i < NPF; i++) { const d = dirs[i], rr = Rsh * fr[i]; tc[0] = 1; tc[1] = lerp(0.32, 0.8, hot * (1 - fr[i] * 0.5)); tc[2] = lerp(0.2, 0.75, hot * (1 - fr[i] * 0.5)); pf.set(i, { p: [d[0] * rr, d[1] * rr, d[2] * rr], s: Math.max(Rsh * (0.08 + 0.08 * fr[i]), 0.03), c: tc, a: al * (0.5 + 0.5 * fr[i]) }); }
      pf.commit(); puffOn = true;
    }
    const big = Rph > 0.45; disk.mesh.visible = !big; st.obj.visible = !big; don.show(Rph < A + 0.3 || !er);
  }
  function cam() { const w = ph === "tnr" ? Math.max(5.6, 4.4 * Rph, 2.6 * Math.min(Rsh, 9000)) : 5.6, d = S.fit(w, w * 0.6), k = d / Math.hypot(0.25, 0.42, 1); S.view({ pos: [0.25 * k, 0.42 * k, k], target: [0, 0, 0] }, 0, ph === "tnr");
    for (const g of RG) { const v = g.r > w * 0.09 && g.r < w * 0.62; g.c.visible = v; g.m.show(v); } orb.visible = w < 30 && X.p.guide !== false; mL1.show(w < 30 && X.p.guide !== false && Rph < 0.45); }
  function acts() { X.act("go", { n: ph === "idle" ? "Хуримтлалыг эхлүүлэх" : ph === "acc" ? "Устөрөгч хуримтлагдаж байна…" : "Дэлбэрч байна…", disabled: ph !== "idle" }); }
  function record() {
    pend = false; if (!cyc) { X.note("Эхлээд «Хуримтлалыг эхлүүлэх» дарж нэг бүтэн мөчлөгийг ажигла."); return; } const c = cyc; cyc = null; nRec++; seen[c.m.toFixed(2)] = 1;
    const Mmeas = -11.32 + 2.55 * lg(c.t2m);
    X.row([+c.m.toFixed(2), c.lgm, Math.round(c.Rk / 10) * 10, +(c.mign * 1e6).toPrecision(3), +c.trec.toPrecision(3), +c.t2m.toPrecision(3), +Mmeas.toFixed(1), Math.round(c.v / 10) * 10]); X.plot(0, +c.m.toFixed(2), +lg(c.trec).toFixed(2)); X.step(2);
    if (nRec >= 3 && Object.keys(seen).length >= 2) { X.step(5);
      X.result("<b>Цагаан одой хүнд байх тусам дэлбэрэлт ойр ойрхон давтагдана.</b> Масс ихсэхэд радиус багасаж (R⁴!), гадаргын таталцал огцом өсдөг тул гал авалцахад шаардагдах давхарга нимгэрнэ: сүүлийн хэмжилтэд M = " + c.m.toFixed(2) + " M☉, ΔM = " + fmt.sci(c.mign, 2) + " M☉, t<sub>rec</sub> ≈ " + fmt.num(c.trec, 3) + " жил. Давтагдах шинэ од <b>T CrB (≈ 80 жил)</b>, RS Oph (≈ 15 жил) ийм богино үетэй байгаа нь тэдгээрийн цагаан одой Чандрасекарын хязгаарт (1.4 M☉) тулсныг харуулна — Ia төрлийн суперновагийн нэр дэвшигчид. Хүнд одой дээрх дэлбэрэлт хурдан унтарч (t₂ бага), илүү тод (M<sub>V</sub> = −11.32 + 2.55 lg t₂) байдгаар шинэ одны зайг тогтооно."); }
  }
  S.clock.text = () => (ph === "acc" ? "Хуримтлал: " + fmt.num(cur.trec * f, 3) + " жил өнгөрөв" : ph === "tnr" ? "Дэлбэрэлтээс хойш " + (td < 2 ? (td * 24).toFixed(1) + " цаг" : td.toFixed(1) + " хоног") : "Тайван үе · хос одны тойрох үе ≈ " + (0.1159 * 24 * Math.sqrt(Math.pow(A, 3) / (Mw() + 0.5))).toFixed(1) + " ц");
  return {
    goal: "<b>Шинэ од (нова)</b> гэдэг нь од үхэж буй хэрэг биш — цагаан одойн гадаргад хуримтлагдсан устөрөгчийн <b>дулаан цөмийн дэлбэрэлт</b>. Бодис урсах хурд, цагаан одойн массыг өөрчилж <b>давтагдах үе</b>, гал авалцах масс, унтрах хугацаа t₂-г хэмжинэ. Яагаад T CrB 80 жил тутам, бусад нь зуун мянган жил тутам дэлбэрдгийг тайлбарлана.",
    kit: ["Ойр хос од: цагаан одой + Рошийн хөндийгөө дүүргэсэн улаан одой (a = 1.75 R☉)", "Аккрецийн диск, L₁ цэгээр урсах бодисын урсгал", "Давхаргын ёроолын даралт хэмжигч (загвар), жилийн тоолуур", "Фотометр: үнэмлэхүй хэмжээ M_V, t₂ цаглагч"],
    theory: "Улаан одойгоос урссан устөрөгч диск үүсгэн цагаан одой дээр <b>Ṁ</b> хурдаар бууна. ΔM масстай давхаргын ёроолын даралт <b>P = G·M·ΔM / (4π R⁴)</b>.<br>P нь <b>P<sub>кр</sub> ≈ 2×10¹⁸ Па</b> хүрэхэд доройтсон хийд CNO мөчлөг гинжин урвалаар гал авалцана: <b>ΔM<sub>гал</sub> = 4π R⁴ P<sub>кр</sub> / (G M)</b>, давтагдах үе <b>t<sub>rec</sub> = ΔM<sub>гал</sub> / Ṁ</b>.<br>Цагаан одой хүндрэх тусам жижгэрнэ: R ≈ 0.0112 R☉·[(M/1.44)<sup>−2/3</sup> − (M/1.44)<sup>2/3</sup>]<sup>1/2</sup>.<br>Дэлбэрэлтэд гэрэлтэлт хэдхэн цагт 10⁴–10⁵ дахин өсөж, давхарга 500–3000 км/с хурдаар хаягдана. Оргилоос 2 хэмжээгээр бүдгэрэх хугацаа <b>t₂</b> богино байх тусам оргил тод: <b>M<sub>V</sub> = −11.32 + 2.55 lg t₂</b>.",
    safety: "Цагаан одойг харагдуулахын тулд 12 дахин томруулсан. Хуримтлалын олон мянган жилийг 2.5 секундэд шахсан; дэлбэрэлтийн эхний цагуудыг удаашруулсан. Гэрлийн муруй, t₃(M) нь ойролцоо загвар (бодит шинэ одод ±0.5 хэмжээгээр тарна). Улаан одойн дуслын хэлбэр, дэлбэрэлтийн үеийн дискийн задралыг хялбарчилсан.",
    steps: ["Хос одыг тойруулан нисэж урсгал, диск, цагаан одойг ажигла.", "«Хуримтлалыг эхлүүлэх» дарж давхарга зузаарах, даралт P_кр хүрэхэд дэлбэрэхийг хар.", "Мөчлөг дуусахад «Мөчлөгийг бүртгэх» дар.", "Цагаан одойн массыг 0.7, 1.0, 1.3 M☉ болгож давтан t_rec хэрхэн өөрчлөгдөхийг графикаас хар.", "Бодис урсах хурдыг 10 дахин өсгөж (lg Ṁ +1) үе хэд дахин богиносохыг шалга.", "Аль тохиргоо T CrB-ийн 80 жилийн үеийг өгөх вэ?"],
    params: [
      { k: "mwd", n: "Цагаан одойн масс", u: "M☉", min: 0.6, max: 1.35, step: 0.05, v: 1.25 },
      { k: "lgm", n: "Бодис урсах хурд lg Ṁ", u: "M☉/жил", min: -10, max: -7, step: 0.25, v: -8 },
      { k: "guide", n: "Тойрог зам, тайлбар", bool: true, v: true },
    ],
    actions: [{ k: "go", n: "Хуримтлалыг эхлүүлэх", icon: "play" }, { k: "rec", n: "Мөчлөгийг бүртгэх", pri: true, icon: "plus" }],
    chart: { x: "Цагаан одойн масс, M☉", y: "lg t_rec (жил)", type: "scatter", xr: [0.55, 1.4], series: [{ n: "Хэмжсэн мөчлөг", c: "#f59e0b" }], lines: [{ y: 1.9, n: "T CrB ≈ 80 жил", c: "#60a5fa" }, { y: 1.18, n: "RS Oph ≈ 15 жил", c: "#34d399" }] },
    cols: ["M, M☉", "lg Ṁ", "R, км", "ΔM гал, 10⁻⁶ M☉", "t_rec, жил", "t₂, хоног", "M_V оргил", "v хаягдал, км/с"],
    reset() { ph = "idle"; S.rename(wd, "Цагаан одой (×12 томруулсан)"); ta = td = 0; f = 0.3; cur = cyc = null; pend = false; nRec = 0; seen = {}; draw(); cam(); acts(); },
    onParam(k) { if (k === "guide") { cam(); return; } if (ph === "idle") { draw(); X.step(k === "mwd" ? 3 : 4); } },
    onAction(k) {
      if (k === "go") { if (ph !== "idle") return; cur = model(); ph = "acc"; ta = 0; f = 0; cyc = null; acts(); X.step(0); X.step(1); return; }
      if (ph !== "idle") { pend = true; X.note("Мөчлөг дуусмагц бүртгэнэ."); return; } record();
    },
    tick(dt) {
      phi += dt * 0.45; const cp = Math.cos(phi), sp = Math.sin(phi); don.pos.set(A * cp, 0, A * sp); l1.set(0.95 * cp, 0.12, 0.95 * sp);
      for (let i = 0; i < NS; i++) { const o = so[i], s = (o[0] + S.t * 0.35) % 1, q = 1 - s, xr = q * q * 1.13 + 2 * q * s * 0.72 + s * s * 0.36 + o[1], yr = 2 * q * s * 0.06 + s * s * 0.5 + o[2]; st.pos[i * 3] = xr * cp - yr * sp; st.pos[i * 3 + 1] = o[1] * 0.6; st.pos[i * 3 + 2] = xr * sp + yr * cp; } st.commit();
      if (ph === "acc") { ta += dt; f = clamp(ta / TA, 0, 1); draw(); if (ta >= TA) { ph = "tnr"; td = 0; t2m = 0; S.rename(wd, "Галт бөмбөлөг (тэлж буй фотосфер)"); acts(); } }
      else if (ph === "tnr") { const c = cur, tr = 0.06 * c.t3; let rem = dt; while (rem > 1e-6) { const h = Math.min(rem, 0.02); td += h * 0.3 * c.t3 * clamp(0.04 + td / (0.2 * c.t3), 0.04, 1); rem -= h; if (!t2m && td > tr && magAt(c, td) - c.Mpk >= 2) t2m = (td - tr) * (1 + 0.03 * SP.gauss(rnd)); }
        draw(); cam();
        if (td >= 1.25 * c.t3) { cyc = { ...c, t2m: t2m || c.t2 }; ph = "idle"; f = 0; S.rename(wd, "Цагаан одой (×12 томруулсан)"); draw(); cam(); acts(); if (pend) record(); } }
    },
    read() { const c = ph === "idle" ? model() : cur; return [["Үе шат", ph === "acc" ? "хуримтлал" : ph === "tnr" ? (Mv - c.Mpk < 0.3 ? "оргил" : td < 0.06 * c.t3 ? "гэрэлтэлт өсөж байна" : "унтарч байна") : "тайван"], ["Давхаргын масс ΔM", fmt.sci(c.mign * (ph === "tnr" ? 1 : f), 2), "M☉"], ["Ёроолын даралт P", fmt.sci(basePa(c, ph === "tnr" ? 1 : f), 2), "Па"], ["Гал авалцах масс", fmt.sci(c.mign, 2), "M☉"], ["Үнэмлэхүй хэмжээ M_V", Mv.toFixed(1)], ["Галт бөмбөлгийн радиус", ph === "tnr" ? fmt.num(Rph, 3) : fmt.num(c.Rk, 4) + " км", ph === "tnr" ? "R☉" : ""]]; },
    busy: () => ph !== "idle",
    snap: () => ({ nRec }), load(s) { if (Number.isFinite(s.nRec)) nRec = s.nRec; },
  };
} };

/* ======================= m02 — Гаригийн дамжин өнгөрөлт: параллаксаар а.н.-ийг хэмжих =======================
   Дэлхийн төвөөс харах гаригийн замыг NASA-гийн каталогийн (Espenak) хамгийн бага зай, I–IV контактын хугацаагаар тогтооно: өнцгийн хурд w = 2√((R☉+r)² − γ²) / T₁₄.
   Ажиглагч ρ (Дэлхийн радиусаар) байрлалд гариг Нартай харьцангуй −(π_г − π_☉)·ρ⊥-ээр шилжинэ; π = 8.794143″ / Δ (а.н.). Хоёр станцын зэрэг авсан зургийн зөрүү
   s = (π_г − π_☉)·|Δρ⊥| → π☉ → 1 а.н. = R_E / π☉. (exo m02 — гариг хайх гэрлийн муруй, emx m02/m03 — хиртэлт: тэдгээрээс өөр хэмжигдэхүүн.) */
const TRANSITS = [
  { k: "v12", pl: "venus", n: "Сугар — 2012.06.06", jd: SP.jdOf(2012, 6, 6, 1 + 29 / 60 + 36 / 3600), sep: 554.4, north: 1, Rs: 945.4, rp: 28.9, T14: 23997, kap: 8.5, desc: 1, A: "ub", Bs: "hob" },
  { k: "v04", pl: "venus", n: "Сугар — 2004.06.08", jd: SP.jdOf(2004, 6, 8, 8 + 19 / 60 + 44 / 3600), sep: 626.9, north: -1, Rs: 945.4, rp: 28.9, T14: 22350, kap: 8.5, desc: 1, A: "ub", Bs: "mau" },
  { k: "m19", pl: "mercury", n: "Буд — 2019.11.11", jd: SP.jdOf(2019, 11, 11, 15 + 19 / 60 + 48 / 3600), sep: 75.9, north: 1, Rs: 969.3, rp: 4.98, T14: 19727, kap: 8.4, desc: -1, A: "was", Bs: "san" },
];
const SITES = [["ub", "Улаанбаатар (47.9° х.ө.)", 47.92, 106.92], ["hob", "Хобарт, Тасмани (42.9° ө.ө.)", -42.88, 147.33], ["mau", "Маврикий (20.2° ө.ө.)", -20.2, 57.5], ["tro", "Тромсё, Норвеги (69.7° х.ө.)", 69.65, 18.96], ["hon", "Хонолулу (21.3° х.ө.)", 21.31, -157.86], ["dar", "Дарвин, Австрали (12.5° ө.ө.)", -12.46, 130.84], ["was", "Вашингтон (38.9° х.ө.)", 38.9, -77.04], ["san", "Сантьяго, Чили (33.5° ө.ө.)", -33.45, -70.67]];
MODES.m02 = { title: "Гаригийн дамжин өнгөрөлт", scene: { unit: 1e9, clock: { show: true, rate: 0 }, sky: { mw: 0.35 }, ambient: 0.02, bloom: 0.5 }, make(S, X) {
  const T = S.T, ZF = 0.78, RE = 6378.137, PI0 = 8.794143, rnd = SP.rng(1769), NP = 72;
  const sun = S.star({ k: "sun", n: "Нар", r: 0.6957, temp: 5772, spots: 0.12, gain: 1.4, corona: false });
  /* Нарны гадарга — өөрийн шэйдер (kit-ийн од gain > 1.2 үед lo чанарт хавтгай цайвар диск болдог): ирмэгийн бараанжилт I(μ) = 1 − 0.56(1 − μ) − 0.2(1 − μ)²
     (харагдах гэрэл, ойролцоо), ирмэг рүү улайх өнгө, грануляц/супергрануляцийн шуугиан, сүүдэр–хагас сүүдэртэй хэдэн толбо, ирмэгийн орчмын бамбар (faculae).
     Толбуудыг гаригийн замаас хол (эсрэг хагаст) байрлуулна — гаригийн хар дугуйтай андуурагдахгүй. Толбоны байрлал нөхцөлт (тухайн өдрийн бодит зураг биш). */
  const su = { uCol: sun.u.uCol, uGain: { value: S.q === "hi" ? 0.6 : 0.66 }, uSpot: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 1, 0, 0.001)) } }, oldSun = sun.mesh.material;
  sun.mesh.material = new T.ShaderMaterial({ uniforms: su, defines: { OCT: S.lo ? 3 : 4 },
    vertexShader: "varying vec3 vN; varying vec3 vP; varying vec3 vO; varying vec3 vW; void main(){ vO = position; vW = normalize(mat3(modelMatrix) * position); vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }",
    fragmentShader: `uniform vec3 uCol; uniform float uGain; uniform vec4 uSpot[4]; varying vec3 vN; varying vec3 vP; varying vec3 vO; varying vec3 vW;
    ${SP.GLSL.NOISE}
    void main(){ vec3 o = normalize(vO), w = normalize(vW); float mu = max(dot(normalize(vN), normalize(-vP)), 0.0), q = 1.0 - mu;
      float ld = pow(1.0 - 0.56 * q - 0.2 * q * q, 1.35);
      float g = fbm(o * 85.0), g2 = fbm(o * 20.0 + 3.0), gran = 0.9 + 0.2 * (g - 0.5) + 0.12 * (g2 - 0.5);
      float sb = 1.0, fac = 0.0;
      for (int i = 0; i < 4; i++) { float d = acos(clamp(dot(w, uSpot[i].xyz), -1.0, 1.0)) / uSpot[i].w; if (d < 3.5) { d *= 1.0 + 0.5 * (vnoise(o * 55.0 + float(i) * 7.0) - 0.5);
        float um = 1.0 - smoothstep(0.36, 0.5, d), pen = 1.0 - smoothstep(0.88, 1.05, d); sb *= mix(mix(1.0, 0.62 + 0.1 * g, pen), 0.2, um); fac += smoothstep(3.2, 1.2, d) * (1.0 - pen) * smoothstep(0.5, 0.72, fbm(o * 48.0 + 5.0)); } }
      vec3 c = uCol * vec3(1.0, 0.9, 0.7) * gran * ld; c = mix(c, c * vec3(1.0, 0.6, 0.3), q * 0.8); c *= sb; c += uCol * fac * (0.03 + 0.3 * q);
      gl_FragColor = vec4(c * uGain, 1.0);${SP.GLSL.END}}` });
  S.onDispose(() => { try { oldSun.dispose(); } catch {} });
  const earth = S.planet("earth", { r: 0.006371, pos: [0, 0, 150] }), ven = S.planet("venus", { r: 0.006052, pos: [0, 0, 108] }), mer = S.planet("mercury", { r: 0.00244, pos: [0, 0, 58] });
  const dA = onTop(new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshBasicMaterial({ color: 0x000000 })), 9), dB = onTop(new T.Mesh(new T.RingGeometry(0.86, 1, 40), new T.MeshBasicMaterial({ color: new T.Color("#22d3ee"), side: T.DoubleSide })), 10); S.root.add(dA, dB);
  const blank = () => Array.from({ length: NP }, () => [0, 0, 0]), lA = onTop(S.line(blank(), { color: "#fbbf24", opacity: 0.85 }), 8), lB = onTop(S.line(blank(), { color: "#22d3ee", opacity: 0.85 }), 8);
  const pA = new T.Vector3(), pB = new T.Vector3(), qA = new T.Vector3(), qB = new T.Vector3(), mA = S.mark(() => qA, "A", { color: "#fde68a" }), mB = S.mark(() => qB, "B", { color: "#67e8f9" });
  const sE = new T.Vector3(), ex = new T.Vector3(), ey = new T.Vector3(0, 1, 0), tv = new T.Vector3(), rA = new T.Vector3(), rB = new T.Vector3();
  let ev = TRANSITS[0], sa = SITES[0], sb = SITES[1], tau = 0, Re = 1, Dp = 0.29, w = 0.0668, ux = -1, uy = 0, nx = 0, ny = 1, prel = 21.8, DC = 3, kS = 1, durA = 0, durB = 0, recs = [], oA = [0, 0], oB = [0, 0], cp = [];
  /* Өмнөх өнгөрөлтийн цэгүүд саарал цуваанд үлдэнэ (хүснэгттэй адил); тохируулга зөвхөн сонгосон өнгөрөлтийнх. */
  function park() { for (const p of cp) X.plot(1, p[0], p[1]); cp = []; X.plotSet(0, []); }
  const half = () => ev.T14 / 2 + 1200;
  function rho(site, t, out) { const v = SP.eq2three(SP.gmst(ev.jd + t / 86400) + site[3] * D2R, site[2] * D2R); return out.set(v[0], v[1], v[2]); }
  function topo(site, t, o, r) { rho(site, t, r); o[0] = nx * ev.sep + ux * w * t - prel * r.dot(ex); o[1] = ny * ev.sep + uy * w * t - prel * r.dot(ey); return o; }
  const alt = (site, t) => Math.asin(clamp(-rho(site, t, tv).dot(sE), -1, 1)) * R2D;
  const place = (o, out) => out.copy(ex).multiplyScalar(o[0] * kS).addScaledVector(ey, o[1] * kS).addScaledVector(sE, ZF);
  function dur(site) { const o = [0, 0], R = ev.Rs - ev.rp; let t1 = null, t2 = null, pd = 1e9; for (let t = -half(); t <= half(); t += 4) { topo(site, t, o, tv); const d = Math.hypot(o[0], o[1]); if (pd > R && d <= R) t1 = t - 4 * ((R - d) / Math.max(pd - d, 1e-9)); if (pd <= R && d > R) t2 = t - 4 * ((d - R) / Math.max(d - pd, 1e-9)); pd = d; } return t1 != null && t2 != null ? t2 - t1 : 0; }
  function tracks() { const a = [], b = [], o = [0, 0]; for (let i = 0; i < NP; i++) { const t = -half() + (2 * half() * i) / (NP - 1); place(topo(sa, t, o, tv), pA); a.push([pA.x, pA.y, pA.z]); place(topo(sb, t, o, tv), pB); b.push([pB.x, pB.y, pB.z]); } setLine(lA, a); setLine(lB, b); durA = dur(sa); durB = dur(sb); }
  function card() { const pn = B[ev.pl].n; S.card("<h5>" + esc(ev.n) + "</h5><table>" + row2("Дэлхий–Нар", Re.toFixed(4) + " а.н.") + row2("Дэлхий–" + esc(pn), Dp.toFixed(4) + " а.н.") + row2("Нарны өнцгийн радиус", ev.Rs.toFixed(1) + "″") + row2(esc(pn) + "-ын өнцгийн радиус", ev.rp + "″") + row2("Замын хамгийн бага зай", ev.sep + "″") + row2("Өнцгийн хурд", (w * 3600).toFixed(0) + "″/ц") + "</table><small>Хар дугуй — A станцаас, цэнхэр цагираг — B станцаас яг тэр агшинд харагдах байрлал. Зайн харьцаа (а.н.-ээр) Кеплерийн 3-р хуулиас мэдэгдэнэ; км-ээрх утгыг параллакс л өгнө.</small>"); }
  function setEv(full) {
    ev = TRANSITS.find((q) => q.k === X.p.ev) || TRANSITS[0]; sa = SITES.find((q) => q[0] === X.p.sa) || SITES[0]; sb = SITES.find((q) => q[0] === X.p.sb) || SITES[1];
    const e = SP.helio("earth", ev.jd), p = SP.helio(ev.pl, ev.jd); Re = Math.hypot(e[0], e[1], e[2]); Dp = Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]); if (!(Re > 0.9 && Re < 1.1)) Re = 1.0147; if (!(Dp > 0.2 && Dp < 0.8)) Dp = ev.pl === "venus" ? 0.2887 : 0.6758;
    const e3 = SP.ecl2three(e), p3 = SP.ecl2three(p), ls = Math.atan2(-e[1], -e[0]), x3 = SP.ecl2three([-Math.sin(ls), Math.cos(ls), 0]); sE.set(e3[0], e3[1], e3[2]).normalize(); ex.set(x3[0], x3[1], x3[2]);
    earth.pos.set(e3[0] * 149.6, e3[1] * 149.6, e3[2] * 149.6); const pb = ev.pl === "venus" ? ven : mer; pb.pos.set(p3[0] * 149.6, p3[1] * 149.6, p3[2] * 149.6);
    const kp = ev.kap * D2R; ux = -Math.cos(kp); uy = -ev.desc * Math.sin(kp); nx = -uy; ny = ux; if (ny * ev.north < 0) { nx = -nx; ny = -ny; }
    w = (2 * Math.sqrt((ev.Rs + ev.rp) ** 2 - ev.sep ** 2)) / ev.T14; prel = PI0 * (1 / Dp - 1 / Re);
    DC = S.fit(1.72, 1.72); kS = (0.6957 / ev.Rs) * ((DC - ZF) / DC); const rr = ev.rp * kS; dA.scale.setScalar(rr); dB.scale.setScalar(rr * 1.25);
    tv.copy(sE).multiplyScalar(-1); dA.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), sE); dB.quaternion.copy(dA.quaternion);
    { const sn = Math.hypot(nx, ny) || 1, ax = nx / sn, ay = ny / sn, SPT = [[-0.34, -0.3, 0.05], [-0.24, 0.36, 0.036], [-0.56, -0.5, 0.03], [-0.6, 0.08, 0.022]];   // (замын эсрэг тал руу, замын дагуу, өнцгийн радиус рад) — Нарны дискийн нэгжээр
      SPT.forEach((q, i) => { const X1 = ax * q[0] - ay * q[1], Y1 = ay * q[0] + ax * q[1], Z1 = Math.sqrt(Math.max(0, 1 - X1 * X1 - Y1 * Y1)); tv.copy(ex).multiplyScalar(X1).addScaledVector(ey, Y1).addScaledVector(sE, Z1).normalize(); su.uSpot.value[i].set(tv.x, tv.y, tv.z, q[2]); }); }
    if (full) { tau = -0.22 * ev.T14; recs = []; park(); tv.crossVectors(ey, sE).normalize().multiplyScalar(0.3); S.view({ pos: [sE.x * DC, sE.y * DC, sE.z * DC], target: [tv.x, tv.y, tv.z] }, 0); }
    mA.set("A · " + sa[1].split(" (")[0]); mB.set("B · " + sb[1].split(" (")[0]); tracks(); card(); upd();
  }
  function upd() { place(topo(sa, tau, oA, rA), pA); place(topo(sb, tau, oB, rB), pB); dA.position.copy(pA); dB.position.copy(pB); const off = Math.max(ev.rp * kS * 2.2, 0.02) + 0.045; qA.copy(pA).addScaledVector(ey, off); qB.copy(pB).addScaledVector(ey, -off); S.V.wake(); }
  const utSec = () => ((ev.jd + 0.5) % 1) * 86400 + tau;
  S.clock.text = () => ev.n.split(" — ")[1] + " · UT " + hmsUT(utSec());
  return {
    goal: "Гариг Нарны дискээр өнгөрөх үед Дэлхийн өөр өөр цэгээс харахад гариг <b>арай өөр байрлалд</b> харагдана (параллакс). Хоёр станцын зэрэг авсан зургийн зөрүүг хэмжиж <b>Нар хүртэлх зай — 1 а.н.-ийг километрээр</b> тодорхойлно. 1761, 1769 онд дэлхийн эрдэмтэд яг энэ аргаар Нарны аймгийн хэмжээг анх тогтоосон.",
    kit: ["Нарны дуран (цагаан гэрлийн шүүлтүүртэй), CCD камер — хоёр станцад", "Цаг тулгасан зэрэг зураг авалт (GPS цаг)", "Станцын координат, Дэлхийн эргэлтийн тооцоо", "Бодит 3 үзэгдэл: Сугар 2012, 2004; Буд 2019"],
    theory: "Кеплерийн 3-р хуулиар гаригуудын зайн <b>харьцаа</b> мэдэгдэнэ (Сугар 0.723 а.н.), харин а.н. хэдэн км болохыг нэг шууд хэмжилт өгөх ёстой.<br>Дэлхийн төвөөс ρ зайд (Дэлхийн радиусаар) байгаа ажиглагчид Δ а.н. зайтай биет <b>π = π☉/Δ</b> өнцгөөр шилжиж харагдана. Нар өөрөө мөн шилждэг тул гариг Нартай <b>харьцангуй</b> шилжих нь <b>π<sub>г</sub> − π<sub>☉</sub> = π☉·(1/Δ<sub>г</sub> − 1/R)</b>.<br>Хоёр станцын зургийн зөрүү: <b>s = π☉·(1/Δ<sub>г</sub> − 1/R)·B<sub>⊥</sub>/R<sub>E</sub></b>, B<sub>⊥</sub> — станц хоорондын зайн харах шугамд перпендикуляр хэсэг.<br>Эндээс π☉ (1 а.н. зайнаас Дэлхийн радиус харагдах өнцөг), улмаар <b>1 а.н. = R<sub>E</sub> / π☉ = 6378 км × 206 265″ / π☉</b>.<br>Галлейн арга (1716): хоёр станцад дискийг туулах хугацааны зөрүү ΔT-ээс мөн адил параллаксыг гаргана.",
    safety: "Нарыг шүүлтүүргүй дурангаар ХЭЗЭЭ Ч бүү хар. Энд гаригийн дүрсийг Нарны урд өнцгийн хэмжээ, байрлалыг нь хадгалан байрлуулсан (дурангийн дүрс); жинхэнэ Сугар, Дэлхий камерын ард үнэн зайдаа байгаа. Гаригийн замыг шулуун, жигд хурдтай гэж авсан; агаар мандлын хугарал, «хар дусал»-ын эффектийг тооцоогүй. Зургийн хэмжилтийн алдаа ±0.3″.",
    steps: ["Хар дугуй (A) ба цэнхэр цагираг (B) хоёрын зөрүүг ажигла — энэ бол параллакс.", "«Хоёр станцаас зэрэг зураг авах» дарж зөрүү s-ийг бүртгэ (4-өөс доошгүй удаа, өөр өөр цагт).", "Графикт s нь B⊥-ээс шугаман хамаарахыг хар; үр дүнгийн 1 а.н.-ийг 149.6 сая км-тэй харьцуул.", "Станцуудыг соль: аль хос хамгийн урт суурь өгөх вэ? Нар хаяанаас доош бол зураг авагдахгүй.", "Будын 2019 оны өнгөрөлтийг сонго (станц: Вашингтон, Сантьяго): алдаа яагаад их болов?"],
    params: [
      { k: "ev", n: "Үзэгдэл", opts: TRANSITS.map((q) => [q.k, q.n]), v: "v12" },
      { k: "sa", n: "A станц", opts: SITES.map((q) => [q[0], q[1]]), v: "ub" },
      { k: "sb", n: "B станц", opts: [SITES[1], SITES[2], SITES[0], ...SITES.slice(3)].map((q) => [q[0], q[1]]), v: "hob" },
      { k: "speed", n: "Өнгөрөлтийн хурд", opts: [[40, "Бүтэн өнгөрөлт ≈ 40 с"], [12, "≈ 12 с"], [160, "≈ 2.5 мин"]], v: 40 },
    ],
    actions: [{ k: "shot", n: "Хоёр станцаас зэрэг зураг авах", pri: true, icon: "plus" }, { k: "start", n: "Өнгөрөлтийн эхлэл рүү", icon: "reset" }],
    chart: { x: "Суурийн проекц B⊥, км", y: "Зургийн зөрүү s, ″", type: "scatter", fit: true, series: [{ n: "Зэрэг авсан зураг", c: "#f59e0b" }, { n: "Өмнөх өнгөрөлт", c: "#94a3b8" }] },
    cols: ["UT", "Станцууд", "s, ″", "B⊥, км", "π☉, ″", "1 а.н., сая км"],
    reset() { cp = []; setEv(true); },
    onParam(k) { if (k === "ev") { const e = TRANSITS.find((q) => q.k === X.p.ev) || TRANSITS[0]; X.setParam("sa", e.A); X.setParam("sb", e.Bs); setEv(true); X.step(4); } else if (k === "sa" || k === "sb") { setEv(false); X.step(3); } },
    onAction(k) {
      if (k === "start") { tau = -ev.T14 / 2 - 500; upd(); return; }
      const hA = alt(sa, tau), hB = alt(sb, tau), R = ev.Rs - ev.rp; upd();
      if (sa === sb) { X.note("Хоёр өөр станц сонго — суурь тэг байна."); return; }
      if (hA < 3 || hB < 3) { X.note((hA < 3 ? sa[1].split(" (")[0] : sb[1].split(" (")[0]) + "-д Нар хаяанаас доош (эсвэл хэт нам) байна — зураг авах боломжгүй. Өөр станц эсвэл өөр цаг сонго."); return; }
      if (Math.hypot(oA[0], oA[1]) > R || Math.hypot(oB[0], oB[1]) > R) { X.note("Гариг Нарны дискэн дээр бүрэн ороогүй байна — дискэн дээр байх үед зураг ав."); return; }
      const sx = oA[0] - oB[0] + 0.3 * SP.gauss(rnd), sy = oA[1] - oB[1] + 0.3 * SP.gauss(rnd), s = Math.hypot(sx, sy), bp = RE * Math.hypot(rA.dot(ex) - rB.dot(ex), rA.dot(ey) - rB.dot(ey));
      if (bp < 300) { X.note("Суурийн проекц хэт богино байна."); return; }
      const pi1 = s / (bp / RE) / (1 / Dp - 1 / Re), au = (RE * 206264.8) / pi1 / 1e6; recs.push(au);
      X.row([hmsUT(utSec()), sa[1].split(" (")[0] + " – " + sb[1].split(" (")[0], +s.toFixed(2), Math.round(bp), +pi1.toFixed(3), +au.toFixed(1)]); X.plot(0, Math.round(bp), +s.toFixed(2)); cp.push([Math.round(bp), +s.toFixed(2)]); X.step(1);
      if (recs.length >= 4) { const m = recs.reduce((a, b) => a + b, 0) / recs.length, sd = Math.sqrt(recs.reduce((a, b) => a + (b - m) ** 2, 0) / (recs.length - 1)); X.step(2);
        X.result("<b>" + recs.length + " хэмжилтийн дундаж: 1 а.н. ≈ " + m.toFixed(1) + " ± " + sd.toFixed(1) + " сая км</b> (орчин үеийн утга 149.598 сая км; π☉ = 8.794″). " + (ev.pl === "mercury" ? "Буд Дэлхийгээс хол (" + Dp.toFixed(2) + " а.н.) тул харьцангуй параллакс ердөө " + prel.toFixed(1) + "″ — зургийн ±0.3″ алдаа үр дүнд хүчтэй нөлөөлнө. Тийм учраас түүхэнд Сугарын өнгөрөлтийг сонгосон." : "Сугар Дэлхийд ойр (" + Dp.toFixed(3) + " а.н.) тул харьцангуй параллакс " + prel.toFixed(1) + "″ хүрч, хэдэн мянган км-ийн суурь хангалттай. Энэ станцуудад дискийг туулах хугацаа " + (durA / 60).toFixed(1) + " ба " + (durB / 60).toFixed(1) + " мин — Галлейн аргын ΔT = " + Math.abs(durA - durB).toFixed(0) + " с.") + " Сугарын дараагийн өнгөрөлт 2117 онд болно."); }
    },
    tick(dt) { const sp = +X.p.speed || 40; tau += (dt * 2 * half()) / sp; if (tau > half()) tau = -half(); upd(); },
    read() { const s = Math.hypot(oA[0] - oB[0], oA[1] - oB[1]); return [["Цаг (UT)", hmsUT(utSec())], ["Нарны өндөр · A", alt(sa, tau).toFixed(0), "°"], ["Нарны өндөр · B", alt(sb, tau).toFixed(0), "°"], ["Одоогийн зөрүү s", s.toFixed(1), "″"], ["Харьцангуй параллакс", prel.toFixed(2), "″/R_E"], ["Туулах хугацаа A / B", durA && durB ? (durA / 60).toFixed(1) + " / " + (durB / 60).toFixed(1) : "—", "мин"]]; },
    snap: () => ({ tau }), load(s) { if (Number.isFinite(s.tau)) tau = clamp(s.tau, -half(), half()); upd(); },
  };
} };

/* ======================= m03 — Оддын халхлалт: хөвчүүдээс астероидын хэлбэрийг сэргээх =======================
   Алсын одны гэрэл зэрэгцээ цацраг тул астероидын «сүүдэр» Дэлхий дээр биеийн жинхэнэ хэмжээгээр тусна. Сүүдрийн замд хөндлөн байрласан станц бүр од унтрах (D),
   дахин асах (R) агшныг цаглана: хөвчийн урт = v·(R − D). Гурван тэнхлэгт эллипсоидын z чиглэл дэх дүрс: Q = M_xy − m_z m_zᵀ / M_zz (Шурын нөхвөр), M = R·diag(1/a²)·Rᵀ.
   Цагираг: харах шугам цагиргийн хавтгайг огтлох цэгийн радиус r; нэвтрүүлэлт e^(−τ / sin B). */
const OCC = [
  { k: "int", n: "(704) Интерамниа", ax: [181, 174, 155], v: 12, col: "#8a8076", tilt: 28, spin: 0.7, dist: "≈ 2.6 а.н.", txt: "Гол бүслүүрийн 5-р том биет" },
  { k: "cha", n: "(10199) Харикло — цагирагтай", ax: [144, 135, 99], v: 21.6, col: "#7d6c5e", tilt: 22, spin: 0.3, rings: true, dist: "≈ 15 а.н.", txt: "Кентавр; 2013 онд халхлалтаар цагираг нээгдсэн" },
  { k: "ero", n: "(433) Эрос", ax: [17.2, 5.6, 5.6], v: 15, col: "#9a8a78", tilt: 62, spin: 1.1, dist: "≈ 0.2–1.8 а.н.", txt: "Дэлхийд ойртдог сунасан астероид" },
];
const RINGS = [[391, 7, 0.4], [405, 3, 0.06]];
MODES.m03 = { title: "Оддын халхлалт", scene: { unit: 1000, clock: { show: true, rate: 0 }, sky: { mw: 0.6 }, sun: { pos: [3e7, 2.2e7, 1.4e8], r: 695700 }, ambient: 0.035 }, make(S, X) {
  const T = S.T, NST = 9, rnd = SP.rng(2013), FA = 0.1, q = new T.Quaternion(), m4 = new T.Matrix4(), rn = new T.Vector3(Math.cos(33.77 * D2R) * Math.sin(-61.5 * D2R), Math.cos(33.77 * D2R) * Math.cos(-61.5 * D2R), Math.sin(33.77 * D2R));
  const star = S.star({ k: "st", n: "Халхлагдах од", r: 40, pos: [0, 0, -60000], temp: 6500, light: false, corona: false });
  const ringG = new T.Group(); RINGS.forEach((g, i) => { const m = new T.Mesh(new T.RingGeometry(g[0] - g[1] / 2, g[0] + g[1] / 2, 160), new T.MeshBasicMaterial({ color: new T.Color("#d6cdbf"), transparent: true, opacity: i ? 0.28 : 0.6, side: T.DoubleSide, depthWrite: false })); m.renderOrder = 6; ringG.add(m); }); ringG.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), rn); S.root.add(ringG);
  const lp = new Float32Array(NST * 12), lc = new Float32Array(NST * 12), lgm = new T.BufferGeometry(); lgm.setAttribute("position", new T.BufferAttribute(lp, 3)); lgm.setAttribute("color", new T.BufferAttribute(lc, 3));
  const rays = new T.LineSegments(lgm, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false })); rays.frustumCulled = false; rays.renderOrder = 7; S.root.add(rays);
  const cp = new Float32Array(NST * 6), cg = new T.BufferGeometry(); cg.setAttribute("position", new T.BufferAttribute(cp, 3)); const chords = onTop(new T.LineSegments(cg, new T.LineBasicMaterial({ color: new T.Color("#34d399") })), 9); S.root.add(chords);
  const selP = new T.Vector3(), mSel = S.mark(() => selP, "Станц", { color: "#fde68a" }), mStar = S.mark(new T.Vector3(0, 0, 0), "Одны зэрэгцээ гэрэл →", { color: "#fde68a" });
  const cv = document.createElement("canvas"); cv.width = 452; cv.height = 150; const cx = cv.getContext("2d");
  let ob = OCC[0], ast = null, Q = [1, 0, 1], X0 = 300, ZL = 360, Rm = 170, ys = [], run = false, done = false, ts = 0, Tp = 1, ns = 0, sm = [], ends = [], dips = [], pend = false, nChord = 0, trueAx = [1, 1];
  const dtE = () => +X.p.ex || 0.2, sel = () => clamp(Math.round(+X.p.st || 5), 1, NST) - 1;
  function trans(x, y) { if (Q[0] * x * x + 2 * Q[1] * x * y + Q[2] * y * y < 1) return 0; let t = 1; if (ob.rings) { const z = -(rn.x * x + rn.y * y) / rn.z, r = Math.sqrt(x * x + y * y + z * z); for (const g of RINGS) if (Math.abs(r - g[0]) < g[1] / 2) t *= Math.exp(-g[2] / rn.z); } return t; }
  function silh() { ast.g.updateWorldMatrix(true, true); ast.mesh.getWorldQuaternion(q); const e = m4.makeRotationFromQuaternion(q).elements, sc = ast.mesh.scale, D = [1 / sc.x ** 2, 1 / sc.y ** 2, 1 / sc.z ** 2], M = (i, j) => e[i] * D[0] * e[j] + e[4 + i] * D[1] * e[4 + j] + e[8 + i] * D[2] * e[8 + j];
    Q = [M(0, 0) - (M(0, 2) * M(0, 2)) / M(2, 2), M(0, 1) - (M(0, 2) * M(1, 2)) / M(2, 2), M(1, 1) - (M(1, 2) * M(1, 2)) / M(2, 2)]; const tr = Q[0] + Q[2], dt = Math.sqrt(Math.max((Q[0] - Q[2]) ** 2 + 4 * Q[1] * Q[1], 0)); trueAx = [1 / Math.sqrt((tr - dt) / 2), 1 / Math.sqrt((tr + dt) / 2)]; }
  function layout() { const sp = (+X.p.sp || 0.3) * Rm, off = (Number.isFinite(+X.p.off) ? +X.p.off : 0.2) * Rm; ys = []; for (let i = 0; i < NST; i++) ys.push((i - (NST - 1) / 2) * sp + off); }
  function rayDraw() { const x = run || done ? -X0 + ob.v * ts : -X0, s = sel(); for (let i = 0; i < NST; i++) { const o = i * 12, y = ys[i], t = FA + (1 - FA) * trans(x, y), hi = i === s ? 1 : 0.55;
      lp.set([x, y, -ZL, x, y, 0, x, y, 0, x, y, ZL], o); for (let j = 0; j < 4; j++) { const k = j < 2 ? hi : hi * Math.max(t, 0.12); lc[o + j * 3] = k; lc[o + j * 3 + 1] = k * (j < 2 ? 0.9 : 0.25 + 0.65 * t); lc[o + j * 3 + 2] = k * (j < 2 ? 0.6 : 0.2 + 0.4 * t); } }
    lgm.attributes.position.needsUpdate = lgm.attributes.color.needsUpdate = true; selP.set(x, ys[s], ZL); S.V.wake(); }
  function curve() { const W = cv.width, H = cv.height, a = sm[sel()] || [], N = Math.max(Math.round(Tp / dtE()), 1); cx.clearRect(0, 0, W, H); cx.strokeStyle = "rgba(160,190,230,.25)"; cx.lineWidth = 1; cx.beginPath(); for (const f of [0, 0.5, 1]) { const y = H - 14 - f * (H - 30); cx.moveTo(0, y); cx.lineTo(W, y); } cx.stroke();
    cx.strokeStyle = "#fbbf24"; cx.lineWidth = 2; cx.beginPath(); for (let k = 0; k < a.length; k++) { const x = ((k + 0.5) / N) * W, y = H - 14 - clamp(a[k], -0.05, 1.1) * (H - 30); if (k) cx.lineTo(x, y); else cx.moveTo(x, y); } cx.stroke(); cx.fillStyle = "#9fb8e0"; cx.font = "20px Manrope, sans-serif"; cx.fillText("Станц №" + (sel() + 1) + " · одны гэрэл", 8, 20); }
  function card() { cardCanvas(S, "<h5>" + esc(ob.n) + "</h5><table>" + row2("Хагас тэнхлэгүүд", ob.ax.join(" × ") + " км") + row2("Сүүдрийн хурд", ob.v + " км/с") + row2("Зай", ob.dist) + row2("Станцын алхам", fmt.num((+X.p.sp || 0.3) * Rm, 3) + " км") + "</table><small>" + esc(ob.txt) + ". Шар шугам — станц бүрийн харах шугам; биеийн ард гэрэл тасарна.</small>", cv); curve(); }
  function build() {
    ob = OCC.find((o) => o.k === X.p.obj) || OCC[0]; if (ast) ast.remove(); const a = ob.ax; Rm = a[1];
    ast = S.body({ k: "ast", n: ob.n.split(" — ")[0], r: a[0], proc: "rocky", color: ob.col, pp: [2.4, 0.5, 0.9, 0.55], seed: 11 + OCC.indexOf(ob) * 7, tilt: ob.tilt }); ast.mesh.scale.set(a[0], a[2], a[1]); ast.spin(ob.spin);
    X0 = ob.rings ? 470 : a[0] * 1.7; ZL = X0 * 1.15; Tp = (2 * X0) / ob.v; ringG.visible = !!ob.rings; mStar.pos.set(-X0 * 0.75, a[0] * 0.75, -ZL * 0.95); clear(); S.frame({ center: [0, 0, 0], w: X0 * 2.5, h: X0 * 1.5, dir: [0.42, 0.3, 1] }, 0);
  }
  function clear() { run = done = pend = false; ts = 0; ns = 0; sm = []; ends = []; dips = []; nChord = 0; cp.fill(0); cg.attributes.position.needsUpdate = true; X.plotClear(); layout(); silh(); rayDraw(); card(); X.act("go", { n: "Халхлалтыг эхлүүлэх", disabled: false }); }
  function finish() {
    run = false; done = true; const d = dtE(), thr = 0.35; nChord = 0;
    for (let i = 0; i < NST; i++) { const a = sm[i]; let b0 = -1, b1 = -1, c0 = -1; for (let k = 0; k <= a.length; k++) { const dark = k < a.length && a[k] < thr; if (dark && c0 < 0) c0 = k; if (!dark && c0 >= 0) { if (k - c0 > b1 - b0) { b0 = c0; b1 = k; } c0 = -1; } }
      const dp = []; let r0 = -1, mn = 1; for (let k = 0; k <= a.length; k++) { const low = k < a.length && a[k] < 0.945 && !(b0 >= 0 && k >= b0 - 1 && k <= b1); if (low) { if (r0 < 0) { r0 = k; mn = 1; } mn = Math.min(mn, a[k]); } else if (r0 >= 0) { if (k - r0 >= 2 || mn < 0.82) dp.push(-X0 + ob.v * ((r0 + k) / 2) * d); r0 = -1; } }
      for (const x of dp) { dips.push([x, ys[i]]); X.plot(1, +x.toFixed(1), +ys[i].toFixed(1)); }
      if (b0 >= 0) { const tD = b0 * d, tR = b1 * d, xD = -X0 + ob.v * tD, xR = -X0 + ob.v * tR; ends.push([xD, ys[i]], [xR, ys[i]]); cp.set([xD, ys[i], 0, xR, ys[i], 0], nChord * 6); nChord++; X.plot(0, +xD.toFixed(1), +ys[i].toFixed(1)); X.plot(0, +xR.toFixed(1), +ys[i].toFixed(1));
        X.row([i + 1, +ys[i].toFixed(1), +tD.toFixed(2), +tR.toFixed(2), +(tR - tD).toFixed(2), +(ob.v * (tR - tD)).toFixed(1), dp.length || "—"]); }
      else X.row([i + 1, +ys[i].toFixed(1), "—", "—", 0, "халхлаагүй", dp.length || "—"]); }
    cg.attributes.position.needsUpdate = true; X.act("go", { n: "Дахин өнгөрүүлэх", disabled: false }); X.step(2); if (pend) fit();
  }
  function fit() {
    pend = false; if (!done) { X.note("Эхлээд «Халхлалтыг эхлүүлэх» дарж станцуудын цаглалтыг ав."); return; }
    let txt = ""; const n = ends.length;
    if (n >= 6) { // A x² + B xy + C y² + D x + E y = 1 — хамгийн бага квадратын арга (5 үл мэдэгдэгч)
      const sc = Rm, Mx = Array.from({ length: 5 }, () => new Float64Array(6)); for (const [x0, y0] of ends) { const x = x0 / sc, y = y0 / sc, f = [x * x, x * y, y * y, x, y]; for (let i = 0; i < 5; i++) { for (let j = 0; j < 5; j++) Mx[i][j] += f[i] * f[j]; Mx[i][5] += f[i]; } }
      let ok = true; for (let i = 0; i < 5 && ok; i++) { let p = i; for (let r = i + 1; r < 5; r++) if (Math.abs(Mx[r][i]) > Math.abs(Mx[p][i])) p = r; if (Math.abs(Mx[p][i]) < 1e-10) { ok = false; break; } [Mx[i], Mx[p]] = [Mx[p], Mx[i]]; for (let r = 0; r < 5; r++) if (r !== i) { const k = Mx[r][i] / Mx[i][i]; for (let c = i; c < 6; c++) Mx[r][c] -= k * Mx[i][c]; } }
      if (ok) { const [A, Bc, Cc, D, E] = Mx.map((r, i) => r[5] / r[i]), det = 4 * A * Cc - Bc * Bc, x0 = (Bc * E - 2 * Cc * D) / det, y0 = (Bc * D - 2 * A * E) / det, F = 1 + A * x0 * x0 + Bc * x0 * y0 + Cc * y0 * y0, tr = A + Cc, dd = Math.sqrt((A - Cc) ** 2 + Bc * Bc), l1 = (tr - dd) / 2 / F, l2 = (tr + dd) / 2 / F;
        if (det > 0 && l1 > 0 && l2 > 0) { const a = sc / Math.sqrt(l1), b = sc / Math.sqrt(l2); txt = "<b>" + n / 2 + " хөвчид тохируулсан эллипс: " + fmt.num(2 * a, 3) + " × " + fmt.num(2 * b, 3) + " км</b> (загварын жинхэнэ дүрс " + fmt.num(2 * trueAx[0], 3) + " × " + fmt.num(2 * trueAx[1], 3) + " км; эквивалент диаметр ≈ " + fmt.num(2 * Math.sqrt(a * b), 3) + " км). Нэг цаглалтын алдаа ≈ v·Δt = " + fmt.num(ob.v * dtE(), 2) + " км, замд хөндлөн нарийвчлал нь станцын алхам (" + fmt.num((+X.p.sp || 0.3) * Rm, 3) + " км)-аар хязгаарлагдана. "; } } }
    if (!txt) txt = n >= 2 ? "<b>Ердөө " + n / 2 + " хөвч</b> бүртгэгдлээ — эллипс тохируулахад 3-аас доошгүй хөвч хэрэгтэй. Хамгийн урт хөвч " + fmt.num(Math.max(...ends.filter((_, i) => i % 2).map((e, i) => e[0] - ends[i * 2][0])), 3) + " км нь биеийн хэмжээний <b>доод хязгаар</b>. Станцын алхмыг багасгах эсвэл замын таамгийн алдааг засаж давт. " : "<b>Нэг ч станц халхлалт бүртгэсэнгүй</b> — сүүдрийн зам станцуудын хажуугаар өнгөрлөө. Таамгийн алдааг багасгах эсвэл станцын алхмыг томруулж давт. ";
    if (ob.rings) { const r1 = [], r2 = []; for (const [x, y] of dips) { const z = -(rn.x * x + rn.y * y) / rn.z, r = Math.sqrt(x * x + y * y + z * z); (r < 398 ? r1 : r2).push(r); } const av = (a) => a.reduce((s, v) => s + v, 0) / a.length;
      txt += dips.length >= 4 ? "Үндсэн халхлалтын хоёр талд <b>" + dips.length + " богино уналт</b> тэгш хэмтэй бүртгэгдэв — биеийг тойрсон <b>цагираг</b>! Цагиргийн хавтгайд буулгахад радиус ≈ " + (r1.length ? fmt.num(av(r1), 3) + " км" : "—") + (r2.length ? " ба " + fmt.num(av(r2), 3) + " км" : " (хоёр дахь нарийн, тунгалаг цагиргийг ялгахад 0.04 с-ийн бичлэг хэрэгтэй)") + " (C1R 391 км, C2R 405 км). 2013 онд Харикло ингэж цагирагтай анхны жижиг биет болсон." : "Цагиргийн уналт бараг бүртгэгдсэнгүй: бичлэгийн хугацааг 0.2 с ба түүнээс богино болгож давт (7 км өргөн цагираг " + (7 / ob.v).toFixed(2) + " с-д л өнгөрнө)."; }
    X.result(txt); X.step(3);
  }
  S.clock.text = () => (run ? "Халхлалт явагдаж байна · t = " + ts.toFixed(1) + " с" : done ? "Өнгөрөлт дууслаа · " + nChord + " станц халхлалт бүртгэв" : "Сүүдэр ойртож байна — станцууд бэлэн");
  return {
    goal: "Астероид алсын одны урдуур өнгөрөхөд од хэдхэн секунд <b>унтарна</b>. Сүүдрийн замд хөндлөн байрласан 9 станц унтрах, асах агшныг цаглаж, <b>хөвчүүдээс биеийн хэлбэр, хэмжээг километрийн нарийвчлалтай</b> сэргээнэ — дуранд цэг төдий харагдах биетийг хэмжих хамгийн нарийн арга. Хариклогийн цагиргийг мөн ингэж нээсэн.",
    kit: ["9 зөөврийн дуран + хурдан камер (GPS цаг), сүүдрийн замд хөндлөн шугамаар", "Фотометр: одны гэрлийн урсгал (шуугиан ±2 %)", "Сүүдрийн замын таамаглал (алдаатай байж болно)", "Гурван биет: Интерамниа, Харикло (цагирагтай), Эрос"],
    theory: "Од маш хол тул гэрэл нь <b>зэрэгцээ</b>; астероидын сүүдэр Дэлхий дээр <b>биеийн жинхэнэ хэмжээтэй</b> тусаж, v хурдаар (5–25 км/с) гүйнэ.<br>Станц дээр од D агшинд унтарч R агшинд асвал тэр шугамаар биеийн <b>хөвч = v·(R − D)</b>.<br>Өөр өөр y зайд байрласан станцуудын хөвчийг зэрэгцүүлэн зурахад биеийн <b>дүрс</b> гарна; эллипс тохируулж тэнхлэгүүдийг олно.<br>Цаглалтын алдаа Δt нь хөвчид <b>v·Δt</b> км алдаа өгнө; замд хөндлөн нарийвчлал станцын алхмаар тодорхойлогдоно.<br>Цагираг эсвэл агаар мандал байвал үндсэн халхлалтын өмнө, хойно <b>хэсэгчилсэн богино уналт</b> гарна: нэвтрүүлэлт e<sup>−τ/sin B</sup>.",
    safety: "Астероидыг гурван тэнхлэгт эллипсоид гэж авсан (бодит биет хонхор, уул ихтэй). Френелийн дифракц (≈ 0.3–1 км), одны өнцгийн хэмжээг тооцоогүй. Сүүдрийн хурд, зай нь загварын утга; Хариклогийн цагиргийн туйлын чиглэлийг мэдэгдэж байгаа гэж авсан. Өнгөрөлтийг ≈ 6 секундэд багтаан үзүүлнэ.",
    steps: ["Астероидыг тойрон нисэж хэлбэрийг нь ажигла; шар шугамууд — станцуудын харах шугам.", "«Халхлалтыг эхлүүлэх» дарж шугамууд биеийн ард тасрахыг хар; сонгосон станцын гэрлийн муруйг картаас уншина.", "Хүснэгтэд станц бүрийн D, R агшин, хөвчийн урт бичигдэнэ; графикт биеийн дүрс гарна.", "«Хэлбэрийг тооцоолох» дарж тохируулсан эллипсийг жинхэнэ хэмжээтэй харьцуул.", "Станцын алхам, замын таамгийн алдаа, бичлэгийн хугацааг өөрчилж нарийвчлал хэрхэн өөрчлөгдөхийг шалга.", "Хариклог сонгож 0.04 с-ийн бичлэгээр хоёр цагиргийг ялга."],
    params: [
      { k: "obj", n: "Биет", opts: OCC.map((o) => [o.k, o.n]), v: "int" },
      { k: "sp", n: "Станц хоорондын алхам", opts: [[0.3, "Нягт — 0.3 R"], [0.6, "Сийрэг — 0.6 R"], [0.12, "Маш нягт — 0.12 R"]], v: 0.3 },
      { k: "off", n: "Замын таамгийн алдаа", u: "R", min: -1.5, max: 1.5, step: 0.1, v: 0.2 },
      { k: "ex", n: "Нэг кадрын бичлэгийн хугацаа", opts: [[0.2, "0.2 с"], [1, "1 с"], [0.04, "0.04 с (хурдан камер)"], [4, "4 с (бүдэг од)"]], v: 0.2 },
      { k: "st", n: "Гэрлийн муруйг харуулах станц", u: "№", min: 1, max: 9, step: 1, v: 5 },
    ],
    actions: [{ k: "go", n: "Халхлалтыг эхлүүлэх", icon: "play" }, { k: "fit", n: "Хэлбэрийг тооцоолох", pri: true, icon: "plus" }],
    chart: { x: "Сүүдрийн дагуу x, км", y: "Замд хөндлөн y, км", type: "scatter", series: [{ n: "Хөвчийн төгсгөл (D, R)", c: "#34d399" }, { n: "Цагиргийн уналт", c: "#f472b6" }] },
    cols: ["Станц №", "y, км", "D, с", "R, с", "R − D, с", "Хөвч, км", "Нэмэлт уналт"],
    reset() { build(); },
    onParam(k) { if (k === "obj") { build(); X.step(5); } else if (k === "st") { rayDraw(); curve(); } else { if (!run) { X.clearRows(); clear(); } X.step(4); } },
    onAction(k) {
      if (k === "fit") { if (run) { pend = true; X.note("Өнгөрөлт дуусмагц тооцоолно."); } else fit(); return; }
      if (run) return; X.clearRows(); clear(); sm = Array.from({ length: NST }, () => []); run = true; X.act("go", { n: "Өнгөрч байна…", disabled: true }); X.step(1);
    },
    tick(dt) {
      if (!run) return; ts = Math.min(ts + (dt * Tp) / 6, Tp); const d = dtE(); let guard = 0;
      while ((ns + 1) * d <= ts + 1e-9 && guard++ < 4000) { for (let i = 0; i < NST; i++) { let s = 0; for (let j = 0; j < 6; j++) s += trans(-X0 + ob.v * (ns + (j + 0.5) / 6) * d, ys[i]); sm[i].push(FA + (1 - FA) * (s / 6) + 0.02 * SP.gauss(rnd)); } ns++; }
      rayDraw(); curve(); if (ts >= Tp) finish();
    },
    read() { const s = sel(), a = sm[s] || [], x = -X0 + ob.v * ts; return [["Сүүдрийн байрлал x", fmt.num(run || done ? x : -X0, 3), "км"], ["Станц №" + (s + 1) + " · y", fmt.num(ys[s], 3), "км"], ["Одны гэрэл (станц №" + (s + 1) + ")", a.length ? a[a.length - 1].toFixed(2) : "1.00"], ["Цаглалтын нарийвчлал v·Δt", fmt.num(ob.v * dtE(), 2), "км"], ["Бүртгэсэн хөвч", nChord], ["Жинхэнэ дүрс", fmt.num(2 * trueAx[0], 3) + " × " + fmt.num(2 * trueAx[1], 3), "км"]]; },
    busy: () => run,
    snap: () => ({ done: done ? 1 : 0 }), load() { /* өнгөрөлтийг хамтрагч бүр өөрөө эхлүүлнэ */ },
  };
} };

/* ======================= m04 — Сансрын тоосны үүл: зурхайн тоос, гэрлийн даралт, Пойнтинг–Робертсоны тормозлолт =======================
   β = F_гэрэл / F_таталцал = 0.57 Q_pr / (ρ[г/см³]·s[мкм]) (Burns нар 1979). Дугуй замтай эх биеэс тэг харьцангуй хурдтай суллагдсан ширхэг (1 − β)·GM «суларсан» таталцал мэдэрнэ:
   β ≥ 0.5 → гипербол (үлээгдэнэ), v∞ = v_c √(2β − 1); β < 0.5 → e₀ = β/(1 − β), a₀ = r₀(1 − β)/(1 − 2β). Дараа нь П–Р тормозлолт (Wyatt & Whipple 1950):
   da/dt = −(α/a)(2 + 3e²)/(1 − e²)^1.5, de/dt = −2.5 α e / (a² √(1 − e²)), α = β·GM/c = 6.2425×10⁻⁴ β а.н.²/жил → дугуй замд t = 400 r² / β жил. */
MODES.m04 = { title: "Сансрын тоосны үүл", scene: { unit: 1e9, clock: { show: true, rate: 0 }, sky: { mw: 0.55 }, ambient: 0.03, bloom: 0.8 }, make(S, X) {
  const T = S.T, AU = 149.6, NZ = S.lo ? 2600 : 7000, NT = 1200, NTR = 5, ALPHA = 6.2425e-4, MU = 4 * PI * PI, rnd = SP.rng(404), rm = SP.rng(77);
  const sun = S.star({ k: "sun", n: "Нар", r: 0.6957, temp: 5772, gain: 1.2, corona: false }); S.glow(sun, { size: 16, color: "#fff1cf", k: S.lo ? 0.5 : 0.8, fall: 2.4 });
  const PL = [["mercury", 0.387, 0.4], ["venus", 0.723, 2.2], ["earth", 1, 3.9], ["mars", 1.524, 5.4]]; for (const [k, a, an] of PL) { S.planet(k, { r: B[k].r / 1e6, pos: [a * AU * Math.cos(an), 0, a * AU * Math.sin(an)] }); S.circle(a * AU, { color: "#7f9cc4", opacity: 0.32, n: 160 }); }
  const zc = dots(S, NZ, { min: S.lo ? 2.2 : 1.6, max: 6, gain: S.lo ? 1.0 : 1.3 });
  for (let i = 0; i < NZ; i++) { const r = (0.12 + 3.4 * Math.pow(rnd(), 1.5)) * AU, lo = rnd() * TAU, la = SP.gauss(rnd) * 0.17, k = (0.3 + 0.5 * rnd()) * clamp(1.3 - r / (4 * AU), 0.3, 1); zc.pos.set([r * Math.cos(lo) * Math.cos(la), r * Math.sin(la), r * Math.sin(lo) * Math.cos(la)], i * 3); zc.col.set([k, k * 0.84, k * 0.6], i * 3); zc.siz[i] = 1.4; } zc.commit();
  S.puffs({ n: S.lo ? 90 : 200, seed: 405, gain: S.lo ? 0.32 : 0.19, at: (i, r) => { const d = (0.12 + 2.7 * Math.pow(r(), 1.3)) * AU, a = r() * TAU; return { p: [d * Math.cos(a), SP.gauss(r) * 0.1 * d, d * Math.sin(a)], s: 0.5 * d + 22, c: [1, 0.86, 0.62], a: 0.075 * clamp(1.25 - d / (3 * AU), 0.25, 1) }; } });
  const par = S.body({ k: "par", n: "Эх биет (сүүлт од / астероид)", r: 0.00001, pos: [AU, 0, 0], color: "#b9ab98", flat: true }), parOrb = S.circle(1, { color: "#fbbf24", opacity: 0.55, n: 200 });
  const gl = S.glow([0, 0, 0], { size: 8, color: "#ffffff", k: 0, fall: 2.2 }), trails = [];
  for (let i = 0; i < NTR; i++) { const ln = S.line(Array.from({ length: NT }, () => [0, 0, 0]), { color: "#fbbf24", opacity: 0.9 }); ln.frustumCulled = false; ln.geometry.setDrawRange(0, 0); trails.push(ln); }
  let r0 = 1, php = 0.5, g = null, last = null, pend = false, nTr = 0, recs = [], nBlow = 0, fw = 510;
  const sMic = () => +X.p.s || 1, rho = () => +X.p.rho || 2.5, betaOf = (s, d) => (0.57 * (s >= 0.15 ? 1 : s / 0.15)) / (d * s);
  const p3 = (x, y, out) => out.set(x * AU, 0, y * AU), tv = new T.Vector3();
  function addPt(x, y) { if (!g || g.np >= NT) return; const p = g.ln.geometry.attributes.position; p.setXYZ(g.np, x * AU, 0, y * AU); g.np++; p.needsUpdate = true; g.ln.geometry.setDrawRange(0, g.np); }
  function frame() { fw = 2 * AU * Math.max(1.7, 1.45 * r0); S.frame({ center: [0, 0, 0], w: fw, h: fw * 0.5, dir: [0, 0.85, 1] }, 0); gl.material.uniforms.uSize.value = fw * 0.014; parOrb.scale.setScalar(r0 * AU); }
  function release() {
    const s = sMic(), d = rho(), be = betaOf(s, d), ln = trails[nTr % NTR]; nTr++; const x = r0 * Math.cos(php), y = r0 * Math.sin(php), vc = TAU / Math.sqrt(r0);
    g = { s, d, be, ln, np: 0, t: 0, tr: 0, x, y, vx: -Math.sin(php) * vc, vy: Math.cos(php) * vc, w0: php, ang: php, mode: be >= 0.5 ? "blow" : "spiral", done: false };
    ln.material.color.set(be >= 0.5 ? "#60a5fa" : "#fbbf24"); gl.material.uniforms.uK.value = S.lo ? 1.1 : 1.6; gl.material.uniforms.uCol.value.set(be >= 0.5 ? "#bcd7ff" : "#ffe7b0");
    if (g.mode === "spiral") { let a = (r0 * (1 - be)) / (1 - 2 * be), e = be / (1 - be), t = 0; const al = ALPHA * be; g.a0 = a; g.e0 = e; g.A = [a]; g.E = [e]; g.Tt = [0];
      for (let i = 0; i < 6000 && a * (1 - e) > 0.02; i++) { const om = 1 - e * e, da = (al / a) * (2 + 3 * e * e) / Math.pow(om, 1.5), de = (2.5 * al * e) / (a * a * Math.sqrt(om)), h = Math.min(0.004 * a / da, e > 1e-4 ? 0.01 * e / de : 1e9); a -= da * h; e = Math.max(e - de * h, 0); t += h; g.A.push(a); g.E.push(e); g.Tt.push(t); }
      g.T = t; g.i = 0; g.a = g.a0; g.e = g.e0; } else g.vinf = (29.78 / Math.sqrt(r0)) * Math.sqrt(Math.max(2 * be - 1, 0));
    addPt(x, y); X.act("go", { n: "Ширхэг нисэж байна…", disabled: true }); X.step(1);
  }
  function finish() { g.done = true; last = g; gl.material.uniforms.uK.value = 0; X.act("go", { n: "Ширхэг суллах", disabled: false }); if (pend) record(); }
  function record() {
    pend = false; if (!last) { X.note("Эхлээд «Ширхэг суллах» дарж нислэгийг дуустал ажигла."); return; } const q = last; last = null;
    if (q.mode === "blow") { nBlow++; X.row([q.s, q.d, +q.be.toPrecision(3), q.be >= 1 ? "—" : +(q.be / (1 - q.be)).toFixed(2), q.be >= 1 ? "түлхэгдэн үлээгдэв" : "гиперболоор үлээгдэв", "—", +(q.vinf * (1 + 0.02 * SP.gauss(rm))).toFixed(1)]); }
    else { const Tm = q.T * (1 + 0.02 * SP.gauss(rm)); recs.push([lg(q.s), lg(Tm)]); X.row([q.s, q.d, +q.be.toPrecision(3), +q.e0.toFixed(3), "Нар руу мушгирч уурших", +Tm.toPrecision(3), "—"]); X.plot(0, +lg(q.s).toFixed(2), +lg(Tm).toFixed(2)); }
    X.step(2);
    if (recs.length >= 3 && nBlow >= 1) { const f = linfit(recs); X.step(4);
      X.result("<b>lg T – lg s шулууны налуу ≈ " + f.a.toFixed(2) + "</b>: том ширхэг Нар руу удаан унана (T ∝ s, учир нь β ∝ 1/s). Гэвч " + fmt.num(r0, 2) + " а.н.-ээс 1 мм-ийн ширхэг ч ердөө ≈ " + fmt.sci((400 * r0 * r0) / betaOf(1000, rho()), 2) + " жилд унана — Нарны аймгийн 4.6 тэрбум жилийн настай харьцуулахад агшин. Харин β ≥ 0.5 болсон микроноос жижиг ширхгийг гэрлийн даралт шууд үлээнэ (β-солир). Иймд <b>зурхайн гэрлийг үүсгэдэг тоосны үүл анхдагч үлдэгдэл биш</b>: сүүлт од, астероидын мөргөлдөөнөөс тасралтгүй нөхөгдөж байдаг."); }
  }
  S.clock.text = () => (g && !g.done ? (g.mode === "spiral" ? "Сулласнаас хойш " + fmt.num(g.t, 3) + " жил" : "Сулласнаас хойш " + g.t.toFixed(2) + " жил") : "Ширхэг суллахад бэлэн · эх биет " + fmt.num(r0, 2) + " а.н.");
  return {
    goal: "Нарны аймгийн хавтгайг дүүргэсэн <b>зурхайн тоосны үүл</b> яагаад алга болдоггүй вэ? Өөр өөр хэмжээтэй ширхгийг эх биеэс суллаж, нарны гэрлийн <b>даралт</b> жижгийг нь үлээж, <b>Пойнтинг–Робертсоны тормозлолт</b> томыг нь Нар руу мушгируулан унагахыг ажиглана. Унах хугацаа ширхгийн хэмжээнээс хэрхэн хамаарахыг хэмжинэ.",
    kit: ["Нар, дотоод гаригуудын тойрог зам, зурхайн тоосны үүл (3 а.н. хүртэл)", "Дугуй замтай эх биет (0.4 / 1 / 2.5 а.н.)", "Ширхэг суллагч: радиус 0.1 мкм – 1 мм, гурван төрлийн бодис", "Замын мөр, хугацаа, зугтах хурд хэмжигч"],
    theory: "Ширхэгт таталцал (∝ s³) ба нарны гэрлийн даралт (∝ s²) хоёул 1/r²-аар үйлчилнэ. Харьцаа: <b>β = F<sub>гэрэл</sub>/F<sub>тат</sub> = 0.57·Q<sub>pr</sub> / (ρ·s)</b> (ρ — г/см³, s — мкм).<br>Дугуй замаас суллагдсан ширхэг (1 − β) дахин сул таталцал мэдэрнэ: <b>β ≥ 0.5</b> бол гиперболоор үлээгдэнэ (v<sub>∞</sub> = v<sub>c</sub>√(2β − 1)); <b>β &lt; 0.5</b> бол e₀ = β/(1 − β) хазгай төвтэй эллипст үлдэнэ.<br><b>Пойнтинг–Робертсон:</b> хөдөлж буй ширхэгт нарны гэрэл урдаас нь бага зэрэг ташуу тусдаг (аберраци) тул тойрог замын хурдыг сааруулна. Дугуй замд Нар руу унах хугацаа <b>t = 400·r²/β жил</b> (r — а.н.).<br>Хазгай төвтэй зам илүү хурдан агшина; ≈ 0.02 а.н. (4 R☉)-д ширхэг ууршина.",
    safety: "Тормозлолтын мянга, сая жилийг ≈ 5 секундэд шахсан тул мушгианы ороодос бодит байдлаас үлэмж цөөн (жинхэнэдээ мянга мянган эргэлт). Гаригуудыг хөдөлгөөнгүй үзүүлсэн, тэдний таталцал, резонанс, нарны салхины тормозлолт (≈ +30 %), ширхгийн цэнэгийг тооцоогүй. 0.15 мкм-ээс жижиг ширхэгт Q_pr-ийг шугаман буурна гэж ойролцоолсон.",
    steps: ["Тоосны үүл эклиптикийн хавтгайд бөөгнөрснийг (зурхайн гэрэл) ажигла.", "1 мкм-ийн ширхэг суллаж замыг ажигла: эллипс → мушгиа → Нар.", "«Бүртгэх» дарж β, хугацааг хүснэгтэд нэм.", "3, 10, 30 мкм-ийн ширхгээр давт; дараа нь 0.3 ба 0.1 мкм-ийг сулла — юу өөрчлөгдөв?", "Графикийн налуугаас T ∝ s хамаарлыг шалга.", "Эх биеийг 2.5 а.н.-д (астероидын бүслүүр) шилжүүлж хугацаа r²-аар өсөхийг батал."],
    params: [
      { k: "s", n: "Ширхгийн радиус s", opts: [[1, "1 мкм"], [3, "3 мкм"], [10, "10 мкм"], [30, "30 мкм"], [100, "100 мкм"], [1000, "1 мм"], [0.5, "0.5 мкм"], [0.3, "0.3 мкм"], [0.1, "0.1 мкм"]], v: 1 },
      { k: "rho", n: "Бодис", opts: [[2.5, "Силикат — 2.5 г/см³"], [1.0, "Сийрэг мөс — 1.0 г/см³"], [2.0, "Нүүрстөрөгчлөг — 2.0 г/см³"]], v: 2.5 },
      { k: "r0", n: "Эх биеийн тойрог зам", opts: [[1, "1 а.н."], [2.5, "2.5 а.н. (астероидын бүслүүр)"], [0.4, "0.4 а.н."]], v: 1 },
    ],
    actions: [{ k: "go", n: "Ширхэг суллах", icon: "zap" }, { k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }],
    chart: { x: "lg s (мкм)", y: "lg T (жил)", type: "scatter", fit: true, series: [{ n: "Нар руу унасан ширхэг", c: "#f59e0b" }] },
    cols: ["s, мкм", "ρ, г/см³", "β", "e₀", "Хувь заяа", "T унах, жил", "v∞, км/с"],
    reset() { r0 = +X.p.r0 || 1; g = last = null; pend = false; nTr = 0; recs = []; nBlow = 0; for (const l of trails) l.geometry.setDrawRange(0, 0); gl.material.uniforms.uK.value = 0; frame(); X.act("go", { n: "Ширхэг суллах", disabled: false }); },
    onParam(k) { if (k === "r0") { r0 = +X.p.r0 || 1; if (g && !g.done) { g.done = true; gl.material.uniforms.uK.value = 0; X.act("go", { n: "Ширхэг суллах", disabled: false }); } for (const l of trails) l.geometry.setDrawRange(0, 0); recs = []; nBlow = 0; X.plotClear(); frame(); X.step(5); } else X.step(3); },
    onAction(k) { if (k === "go") { if (!g || g.done) release(); return; } if (g && !g.done) { pend = true; X.note("Нислэг дуусмагц бүртгэнэ."); } else record(); },
    tick(dt) {
      php += dt * 0.12 / Math.pow(r0, 1.5); par.pos.set(r0 * AU * Math.cos(php), 0, r0 * AU * Math.sin(php)); zc.obj.rotation.y -= dt * 0.012;
      if (!g || g.done) return; g.tr += dt;
      if (g.mode === "blow") { const P0 = Math.pow(r0, 1.5), rate = 0.22 * P0, mu = MU * (1 - g.be), rEnd = Math.max(3.4, 2.3 * r0); let rem = dt * rate; const h0 = P0 / 400;
        while (rem > 1e-9 && !g.done) { const h = Math.min(rem, h0); let r3 = Math.pow(g.x * g.x + g.y * g.y, 1.5); g.vx -= (mu * g.x / r3) * h * 0.5; g.vy -= (mu * g.y / r3) * h * 0.5; g.x += g.vx * h; g.y += g.vy * h; r3 = Math.pow(g.x * g.x + g.y * g.y, 1.5); g.vx -= (mu * g.x / r3) * h * 0.5; g.vy -= (mu * g.y / r3) * h * 0.5; g.t += h; rem -= h; if (Math.hypot(g.x, g.y) > rEnd) finish(); }
        addPt(g.x, g.y); }
      else { const hold = 1.2, ap = g.a, ep = g.e; if (g.tr > hold) { g.t = Math.min(g.T, g.T * Math.pow((g.tr - hold) / 5, 1.0)); while (g.i < g.Tt.length - 1 && g.Tt[g.i + 1] <= g.t) g.i++; g.a = g.A[g.i]; g.e = g.E[g.i]; }
        const om = clamp(2.6 * Math.pow(g.a0 / Math.max(g.a, 1e-3), 1.5) / Math.pow(Math.max(r0, 0.4), 0.3), 1.2, 16), n = Math.min(Math.max(1, Math.ceil((om * dt) / 0.12), Math.ceil(Math.abs(ap - g.a) / (0.012 * g.a0))), 240);
        for (let j = 0; j < n; j++) { g.ang += (om * dt) / n; const fj = (j + 1) / n, aj = ap + (g.a - ap) * fj, ej = ep + (g.e - ep) * fj, r = (aj * (1 - ej * ej)) / (1 + ej * Math.cos(g.ang - g.w0)); g.x = r * Math.cos(g.ang); g.y = r * Math.sin(g.ang); addPt(g.x, g.y); }
        if (g.tr > hold && (g.t >= g.T || g.np >= NT)) { g.t = g.T; finish(); } }
      gl.position.copy(p3(g.x, g.y, tv)); S.V.wake();
    },
    read() { const s = sMic(), d = rho(), be = g && !g.done ? g.be : betaOf(s, d), rr = g && !g.done ? Math.hypot(g.x, g.y) : r0; return [["β = F гэрэл / F таталцал", be.toPrecision(3)], ["Хувь заяа", be >= 0.5 ? "үлээгдэнэ" : "Нар руу мушгирна"], ["Нараас авах зай", fmt.num(rr, 3), "а.н."], ["Тойрог замын a, e", g && !g.done && g.mode === "spiral" ? fmt.num(g.a, 3) + " а.н. · " + g.e.toFixed(2) : be < 0.5 ? fmt.num((r0 * (1 - be)) / (1 - 2 * be), 3) + " а.н. · " + (be / (1 - be)).toFixed(2) : "—"], ["t = 400 r²/β (дугуй зам)", fmt.sci((400 * r0 * r0) / be, 2), "жил"], ["Эх биеийн хурд", (29.78 / Math.sqrt(r0)).toFixed(1), "км/с"]]; },
    busy: () => !!g && !g.done,
    snap: () => ({ n: recs.length }), load() { /* нислэгийг хамтрагч бүр өөрөө эхлүүлнэ */ },
  };
} };

/* ======================= m05 — Мананцар: Hα гэрэлтэлтийн зүсэлт → хөндий бөмбөлөг, n_e, ионжсон масс =======================
   Рекомбинацийн шугамын гадаргын гэрэлтэлт нь эмиссийн хэмжүүр EM = ∫ n_e² dl (пк·см⁻⁶)-тэй пропорциональ: I(Hα) [Рэлей] = EM / 2.75 (T = 10⁴ K).
   R_i … R_o зузаантай жигд бөмбөлөгт EM(b) = 2 n² [√(R_o² − b²) − √(R_i² − b²)] — оргил нь b = R_i дээр (захын тодрол), төвд хонхор.
   Загварын нягт: n(r) = n_e × (бүрхүүлийн зөөлөн хил) × (бөөгнөрлийн шуугиан 0.55…1.45); хөндийд 0.03 n_e. Хэмжилт бүр энэ талбайн дагуу тоон интеграл. */
const NEBS = [
  { k: "m57", n: "Цагираг мананцар M57", ty: "гаригийн мананцар", d: 790, Ri: 0.065, Ro: 0.14, ne: 600, pos: [0, 0, 0], cols: ["#7af0de", "#35c9a0", "#ff5646"], st: "цагаан одой, ≈ 120 000 K" },
  { k: "hel", n: "Хеликс NGC 7293", ty: "гаригийн мананцар", d: 200, Ri: 0.22, Ro: 0.4, ne: 50, pos: [40, 0, 0], cols: ["#8adfe8", "#4fb8a8", "#ff6a4a"], st: "цагаан одой, ≈ 104 000 K" },
  { k: "ros", n: "Розетта NGC 2237", ty: "H II муж (од үүсэх бүс)", d: 1600, Ri: 6.2, Ro: 18.6, ne: 15, pos: [-500, 0, 0], cols: ["#ffb09a", "#ff4a5e", "#9a1f3a"], st: "O одод (NGC 2244)" },
];
MODES.m05 = { title: "Мананцар", scene: { unit: C.PC, clock: { show: true, rate: 0 }, sky: { mw: 0.55 }, sun: false, ambient: 0.05, bloom: 0.7 }, make(S, X) {
  const T = S.T, NP = S.lo ? 230 : 560, rnd = SP.rng(57), rm = SP.rng(5757), nz = S.noise3(571), tc = new T.Color(), c2 = new T.Color();
  const dens = (nb, x, y, z) => { const r = Math.hypot(x, y, z), q = r / nb.Ro, qi = nb.Ri / nb.Ro, up = clamp((q - qi * 0.9) / (qi * 0.16), 0, 1), dn = 1 - clamp((q - 0.9) / 0.14, 0, 1), sh = up * up * (3 - 2 * up) * dn * dn * (3 - 2 * dn); return nb.ne * Math.max(sh, q < qi ? 0.03 : 0) * (0.55 + 0.9 * nz((x / nb.Ro) * 2.6 + 7, (y / nb.Ro) * 2.6, (z / nb.Ro) * 2.6 + 3, 3)); };
  const EMof = (nb, b, pa) => { const x = b * Math.cos(pa), y = b * Math.sin(pa), N = 110, L = 1.12 * nb.Ro; let s = 0; for (let i = 0; i < N; i++) { const n = dens(nb, x, y, -L + ((i + 0.5) / N) * 2 * L); s += n * n; } return (s * 2 * L) / N; };
  const pf = S.puffs({ n: NP * NEBS.length, seed: 575, gain: S.lo ? 0.2 : 0.1, at: (i, r) => { const nb = NEBS[Math.floor(i / NP)]; let x = 0, y = 0, z = 0, rr = 1;
    for (let k = 0; k < 30; k++) { const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u); rr = nb.Ri * 0.95 + (nb.Ro * 1.02 - nb.Ri * 0.95) * Math.pow(r(), 0.85); x = s * Math.cos(a) * rr; y = u * rr; z = s * Math.sin(a) * rr; if (dens(nb, x, y, z) > nb.ne * (0.25 + 0.75 * r())) break; }
    const t = clamp((rr - nb.Ri) / (nb.Ro - nb.Ri), 0, 1); if (t < 0.5) tc.set(nb.cols[0]).lerp(c2.set(nb.cols[1]), t * 2); else tc.set(nb.cols[1]).lerp(c2.set(nb.cols[2]), (t - 0.5) * 2);
    return { p: [nb.pos[0] + x, nb.pos[1] + y, nb.pos[2] + z], s: nb.Ro * (0.13 + 0.13 * r()), c: [tc.r, tc.g, tc.b], a: 0.25 + 0.25 * r() }; } });
  NEBS.forEach((nb, i) => { nb.star = S.star({ k: "cs" + i, n: i < 2 ? "Төвийн од" : "NGC 2244", r: nb.Ro * 1e-5, pos: nb.pos, temp: 38000, corona: false, light: false }); S.glow(nb.pos, { size: nb.Ro * 0.16, color: "#cfe0ff", k: S.lo ? 0.5 : 0.8, fall: 2.6 }); nb.tg = S.target({ k: nb.k, n: nb.n, pos: nb.pos, r: nb.Ro }); });
  { const N = 28, cl = dots(S, N, { min: 3, max: 10 }), nb = NEBS[2]; for (let i = 0; i < N; i++) { cl.pos.set([nb.pos[0] + SP.gauss(rnd) * 2.2, SP.gauss(rnd) * 2.2, SP.gauss(rnd) * 2.2], i * 3); const k = 0.5 + 0.5 * rnd(); cl.col.set([0.7 * k, 0.82 * k, k], i * 3); cl.siz[i] = 0.25; } cl.commit(); }
  const beam = onTop(S.line([[0, 0, 0], [0, 0, 1]], { color: "#fde047", opacity: 0.95 }), 9), bp = new T.Vector3(), mB = S.mark(() => bp, "Харах шугам → дуран", { color: "#fde68a" });
  let nb = NEBS[0], scan = -1, recs = [], lastB = -1, emNow = 0;
  const bFrac = () => clamp(Number.isFinite(+X.p.b) ? +X.p.b : 0.5, 0, 1.2), pa = () => (+X.p.pa || 0) * D2R;
  function upd() { const b = bFrac() * nb.Ro, x = nb.pos[0] + b * Math.cos(pa()), y = nb.pos[1] + b * Math.sin(pa()); setLine(beam, [[x, y, nb.pos[2] - 1.5 * nb.Ro], [x, y, nb.pos[2] + 2.6 * nb.Ro]]); bp.set(x, y, nb.pos[2] + 1.35 * nb.Ro); emNow = EMof(nb, b, pa()); S.V.wake(); }
  function card() { S.card("<h5>" + esc(nb.n) + "</h5><table>" + row2("Төрөл", nb.ty) + row2("Зай", fmt.num(nb.d, 3) + " пк") + row2("Гадна радиус", fmt.num((nb.Ro / nb.d) * 206265, 3) + "″") + row2("Ионжуулагч", nb.st) + "</table><small>Hα фотометр харах шугамын дагуух бүх гэрлийг нийлбэрлэнэ: I ∝ ∫ n<sub>e</sub>² dl. Улаан — Hα/[N II], ногоон цэнхэр — [O III].</small>"); }
  function setNb(fr) { nb = NEBS.find((q) => q.k === X.p.obj) || NEBS[0]; scan = -1; recs = []; lastB = -1; X.plotClear(); card(); upd(); if (fr) S.frame({ center: nb.pos, w: nb.Ro * 3.3, h: nb.Ro * 2.5, dir: [0.22, 0.16, 1] }, 0); X.act("scan", { n: "Автомат зүсэлт (0 → 1.2 R)", disabled: false }); }
  function measure() {
    const bf = bFrac(), b = bf * nb.Ro, pk = nb.ne * nb.ne * 2 * Math.sqrt(nb.Ro ** 2 - nb.Ri ** 2), em = Math.max(emNow * (1 + 0.03 * SP.gauss(rm)) + 0.004 * pk * SP.gauss(rm), 0);
    recs = recs.filter((r) => Math.abs(r[0] - bf) > 0.02); recs.push([bf, em]); recs.sort((a, c) => a[0] - c[0]);
    X.row([+((b / nb.d) * 206265).toPrecision(3), +b.toPrecision(3), +(em / 2750).toPrecision(3), +em.toPrecision(3)]); X.plotSet(0, recs.map((r) => [+r[0].toFixed(2), +r[1].toPrecision(3)])); X.step(1);
    if (recs.length >= 7 && recs[recs.length - 1][0] - recs[0][0] >= 0.9) { let im = 0; for (let i = 1; i < recs.length; i++) if (recs[i][1] > recs[im][1]) im = i; const emx = recs[im][1]; let ro = recs[recs.length - 1][0]; for (let i = im + 1; i < recs.length; i++) if (recs[i][1] < 0.08 * emx) { ro = (recs[i][0] + recs[i - 1][0]) / 2; break; }
      const Ri = Math.max(recs[im][0], 0.02) * nb.Ro, Ro = Math.max(ro * nb.Ro, Ri * 1.05), n = Math.sqrt(emx / (2 * Math.sqrt(Ro * Ro - Ri * Ri))), M = ((4 / 3) * PI * (Ro ** 3 - Ri ** 3) * 2.938e55 * n * 1.4 * 1.6726e-24) / 1.989e33, dip = recs[0][1] / emx; X.step(3);
      X.result("<b>Зүсэлтийн оргил b ≈ " + fmt.num(Ri, 2) + " пк дээр, гэрэлтэлт b ≈ " + fmt.num(Ro, 2) + " пк-д тасарна</b> → " + (dip < 0.75 ? "төвдөө хөндий <b>бөмбөлөг</b> (төвийн гэрэлтэлт оргилын " + Math.round(dip * 100) + " %): «цагираг» бол бөмбөлгийн захыг дагуу харж буй урт зам" : "бараг дүүрэн бөмбөрцөг (төвийн хонхор бага)") + ". EM<sub>оргил</sub> = " + fmt.sci(emx, 2) + " пк·см⁻⁶-оос <b>n<sub>e</sub> ≈ " + fmt.num(n, 2) + " см⁻³</b> (загварт " + nb.ne + "), ионжсон масс <b>≈ " + fmt.num(M, 2) + " M☉</b>. " + (nb.k === "ros" ? "Розетта шиг H II муж хэдэн арван мянган Нарны масстай хийг агуулна — шинэ оддын түүхий эд." : "Гаригийн мананцар бол Нар шиг одны хаясан гадна давхарга: хэдэн аравны нэг M☉. Бодит мананцар бөөгнөрсөн (дүүргэлтийн коэффициент ε ≈ 0.3–0.5) тул масс үүнээс бага гарна.")); }
  }
  S.clock.text = () => nb.n + " · b = " + fmt.num(bFrac() * nb.Ro, 2) + " пк (" + fmt.num(((bFrac() * nb.Ro) / nb.d) * 206265, 3) + "″)";
  return {
    goal: "Мананцрын зураг дээрх «цагираг» үнэхээр цагираг уу, эсвэл <b>хөндий бөмбөлөг</b> үү? Hα гэрэлтэлтийг төвөөс зах хүртэл <b>харах шугамаар зүсэж</b> хэмжинэ. Гэрэлтэлтийн муруйн хэлбэрээс дотоод бүтцийг, оргилын утгаас <b>электроны нягт n<sub>e</sub></b>, эцэст нь мананцрын <b>ионжсон массыг</b> тодорхойлно.",
    kit: ["Гурван мананцрын эзэлхүүнт загвар: M57, Хеликс, Розетта (дотуур нь нисэж болно)", "Нарийн зурвасын Hα фотометр (656.3 нм), алдаа ±3 %", "Харах шугамын заагч: төвөөс авах зай b, байрлалын өнцөг", "Зай (Gaia), өнцгийн хэмжээ"],
    theory: "Ионжсон устөрөгчийн электрон протонтой нэгдэхэд (рекомбинаци) Hα фотон гарна. Нэгдлийн тоо n<sub>e</sub>·n<sub>p</sub> ≈ <b>n<sub>e</sub>²</b>-тай пропорциональ тул гадаргын гэрэлтэлт <b>эмиссийн хэмжүүр EM = ∫ n<sub>e</sub>² dl</b>-ийг хэмжинэ: I(Hα) = EM / 2.75 Рэлей (EM — пк·см⁻⁶, T = 10⁴ K).<br>R<sub>i</sub>…R<sub>o</sub> зузаантай бөмбөлөгт төвөөс b зайд харах шугамын зам: <b>EM(b) = 2 n<sub>e</sub>² [√(R<sub>o</sub>² − b²) − √(R<sub>i</sub>² − b²)]</b>. b = R<sub>i</sub> дээр зам хамгийн урт — <b>захын тодрол</b>; төв рүү зам богиносно.<br>Оргилоос: <b>n<sub>e</sub> = √(EM<sub>оргил</sub> / 2√(R<sub>o</sub>² − R<sub>i</sub>²))</b>.<br>Масс: <b>M = (4/3)π(R<sub>o</sub>³ − R<sub>i</sub>³)·n<sub>e</sub>·1.4 m<sub>H</sub></b>.",
    safety: "Мананцрыг бөмбөрцөг тэгш хэмтэй, жигд бөөгнөрөлтэй бүрхүүл гэж загварчилсан (бодит M57, Хеликс бол туйлын дагуу сунасан торх хэлбэртэй). Тоосны шингээлт, температурын өөрчлөлтийг тооцоогүй. n_e, радиусууд ойролцоо утга. Гурван мананцрыг нэг орчинд зэрэгцүүлэн тавьсан — хоорондын зай бодит биш.",
    steps: ["Мананцрыг тойрон, дотуур нь нисэж бүтцийг ажигла.", "b-г 0-оос 1.2 R хүртэл алхам алхмаар өөрчилж «Хэмжих» дар (эсвэл «Автомат зүсэлт»).", "Графикаас оргилын байрлал (R_i) ба гэрэлтэлт тасрах цэг (R_o)-ийг ол.", "Үр дүнгийн n_e, массыг загварын утгатай харьцуул.", "Байрлалын өнцгийг сольж давт: бөөгнөрлөөс болж муруй хэр өөрчлөгдөх вэ?", "Розеттаг сонго: масс хэдэн эрэмбээр их вэ, яагаад?"],
    params: [
      { k: "obj", n: "Мананцар", opts: NEBS.map((q) => [q.k, q.n]), v: "m57" },
      { k: "b", n: "Харах шугамын зай b / R", min: 0, max: 1.2, step: 0.05, v: 0.5 },
      { k: "pa", n: "Байрлалын өнцөг", opts: [[0, "0°"], [60, "60°"], [135, "135°"], [250, "250°"]], v: 0 },
    ],
    actions: [{ k: "rec", n: "Хэмжих", pri: true, icon: "plus" }, { k: "scan", n: "Автомат зүсэлт (0 → 1.2 R)", icon: "play" }],
    chart: { x: "b / R (төвөөс авах зай)", y: "EM, пк·см⁻⁶", type: "both", xr: [0, 1.25], series: [{ n: "Hα зүсэлт", c: "#f43f5e" }] },
    cols: ["b, ″", "b, пк", "I(Hα), кРэлей", "EM, пк·см⁻⁶"],
    reset() { setNb(true); },
    onParam(k) { if (k === "obj") { setNb(true); X.step(5); } else { if (k === "pa") { recs = []; X.plotClear(); X.step(4); } upd(); } },
    onAction(k) { if (k === "rec") { if (scan < 0) { upd(); measure(); } return; } if (scan >= 0) return; scan = 0; lastB = -1; recs = []; X.plotClear(); X.act("scan", { n: "Зүсэж байна…", disabled: true }); },
    tick(dt) { if (scan < 0) return; scan += dt / 6; const bf = Math.min(Math.floor(scan * 12.999) / 10, 1.2); if (bf !== lastB) { lastB = bf; X.setParam("b", bf); upd(); measure(); }
      if (scan >= 1) { scan = -1; X.setParam("b", 1.2); upd(); X.act("scan", { n: "Автомат зүсэлт (0 → 1.2 R)", disabled: false }); X.step(2); } },
    read() { const b = bFrac() * nb.Ro; return [["Төвөөс авах зай b", fmt.num(b, 3), "пк"], ["Өнцгөн зай", fmt.num((b / nb.d) * 206265, 3), "″"], ["I(Hα)", fmt.num(emNow / 2.75, 3), "Рэлей"], ["EM = ∫n²dl", fmt.sci(emNow, 3), "пк·см⁻⁶"], ["Хэмжсэн цэг", recs.length]]; },
    busy: () => scan >= 0,
    snap: () => ({ n: recs.length }), load() { upd(); },
  };
} };

/* ======================= m06 — Квазар: спектрийн шугамаас улаан шилжилт, зай, гэрэлтэлт =======================
   Нийлмэл спектр (Vanden Berk нар 2001): f_λ ∝ λ^−1.56 + өргөн шугамууд (FWHM ≈ 6000 км/с), нарийн [O III]. Шугамын оргил/тасралтгүй спектрийн харьцааг эквивалент өргөнөөс тооцсон (ойролцоо).
   Lyα-аас богино долгионд галактик хоорондын устөрөгчийн шингээлт: τ_eff ≈ 0.0018 (1 + z)^3.92 (Faucher-Giguère нар 2008) — z > 6-д Ганн–Петерсоны хонхор.
   (gax m06 — Лайман-α «ой»-н шингээгч үүлс; bhn m04 — дискийн температур: энд цацаргалтын шугамыг таних ажил.) */
const QSO = [
  { k: "3c273", n: "3C 273", z: 0.1583, m: 12.9, band: "V", jet: 1, glow: 0.8, txt: "Анх танигдсан квазар (М. Шмидт, 1963) — Охины ордонд" },
  { k: "3c48", n: "3C 48", z: 0.367, m: 16.2, band: "V", jet: 0.35, glow: 0.7, txt: "Радио үүсгүүрээр нээгдсэн анхны «од шиг» биет (1960)" },
  { k: "ton", n: "TON 618", z: 2.219, m: 15.9, band: "V", jet: 0, glow: 1.0, txt: "Мэдэгдэж буй хамгийн хүнд хар нүхнүүдийн нэг" },
  { k: "ulas", n: "ULAS J1342+0928", z: 7.54, m: 20.3, band: "J", jet: 0, glow: 0.75, txt: "Их тэсрэлтээс ердөө ≈ 0.7 тэрбум жилийн дараах квазар" },
];
const QL = [["hb", "Hβ — 4861 Å", 4861.33, 0.44, 1], ["ha", "Hα — 6563 Å", 6562.8, 1.4, 1], ["oiii", "[O III] — 5007 Å", 5006.84, 1.2, 0], ["hg", "Hγ — 4340 Å", 4340.47, 0.14, 1], ["mgii", "Mg II — 2798 Å", 2798.75, 0.54, 1], ["ciii", "C III] — 1909 Å", 1908.73, 0.52, 1], ["civ", "C IV — 1549 Å", 1549.06, 0.73, 1], ["lya", "Lyα — 1216 Å", 1215.67, 3.5, 1]];
const QEXTRA = [[4958.91, 0.4, 0], [1240.1, 0.6, 1], [1399.8, 0.2, 1]]; // [O III] 4959, N V, Si IV
const qhash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function qsoFlux(z, lam) { // харьцангуй урсгал (шуугиангүй)
  const lr = lam / (1 + z), cont = Math.pow(lr / 3000, -1.56); let f = cont;
  const add = (l0, pk, broad) => { const sg = (l0 * (broad ? 6000 : 600)) / 2.355 / 299792, d = (lr - l0) / sg; if (Math.abs(d) < 6) f += Math.pow(l0 / 3000, -1.56) * pk * Math.exp(-0.5 * d * d); };
  for (const q of QL) add(q[2], q[3], q[4]); for (const q of QEXTRA) add(q[0], q[1], q[2]);
  if (lr < 1216) { const tau = 0.0018 * Math.pow(1 + z, 3.92) * (lr < 1026 ? 1.4 : 1); f *= Math.exp(-tau * (0.8 + 1.2 * qhash(Math.round(lam / 6)))); }
  if (lr < 912) f *= 0.05;
  return f;
}
MODES.m06 = { title: "Квазар", scene: { unit: C.PC * 1e3, clock: { show: true, rate: 0 }, sky: { mw: 0.25 }, sun: false, ambient: 0.05, bloom: 0.8 }, make(S, X) {
  const T = S.T, rnd = SP.rng(273), rm = SP.rng(1963), WIN = { opt: [3800, 9200, 10], nir: [9000, 25000, 30] }, JD = new T.Vector3(1, 0.22, 0.12).normalize();
  const gal = S.galaxy({ type: "elliptical", r: 22, n: S.lo ? 9000 : 28000, seed: 273, gain: S.lo ? 0.6 : 0.8 });
  const core = S.body({ k: "core", n: "Квазарын цөм", r: 0.02, pos: [0, 0, 0], color: "#dfe8ff", flat: true }), glow = S.glow([0, 0, 0], { size: 11, color: "#dfe8ff", k: 0.5, fall: 2.6 }), spike = S.glow([0, 0, 0], { size: 2.6, color: "#ffffff", k: 1.0, fall: 3.2 });
  const jetG = new T.Group(); S.root.add(jetG); const NJ = S.lo ? 260 : 600, jd = dots(S, NJ, { parent: jetG, min: 2.5, max: 16, gain: S.lo ? 1.3 : 1.8 });
  for (let i = 0; i < NJ; i++) { const u = rnd(), s = 11 + 51 * u, knot = Math.exp(-Math.pow(((s * 0.19) % 1) - 0.5, 2) * 30), wd = 0.25 + 0.022 * s, k = (0.25 + 0.75 * knot) * (0.5 + 0.5 * rnd()); jd.pos.set([JD.x * s + SP.gauss(rnd) * wd, JD.y * s + SP.gauss(rnd) * wd, JD.z * s + SP.gauss(rnd) * wd], i * 3); jd.col.set([0.6 * k, 0.75 * k, k], i * 3); jd.siz[i] = 0.5 + 0.9 * knot; } jd.commit();
  const lobe = S.puffs({ n: S.lo ? 40 : 90, seed: 31, parent: jetG, gain: S.lo ? 0.09 : 0.035, at: (i, r) => { const d = 62 + SP.gauss(r) * 5; return { p: [JD.x * d + SP.gauss(r) * 5, JD.y * d + SP.gauss(r) * 5, JD.z * d + SP.gauss(r) * 5], s: 7 + 6 * r(), c: [0.9, 0.45, 0.6], a: 0.25 }; } });
  S.target({ k: "jet", n: "Тийрэлтийн төгсгөл (радио дэлбэн)", pos: [JD.x * 62, JD.y * 62, JD.z * 62], r: 8 }); const mJ = S.mark(new T.Vector3(JD.x * 40, JD.y * 40 + 4, JD.z * 40), "Релятив тийрэлт ≈ 60 кпк", { color: "#bcd7ff" });
  let q = QSO[0], win = "opt", cur = 5600, ymax = 1, norm = 1, recs = [], zOK = 0, lastQ = "";
  const flux = (lam) => { const tel = win === "nir" && ((lam > 13500 && lam < 14500) || (lam > 18000 && lam < 19500)) ? 0.12 : 1; const f0 = (qsoFlux(q.z, lam) * tel) / norm; return Math.max(f0 + (0.006 + 0.025 * f0) * (qhash(lam * 0.37 + q.z * 91) + qhash(lam * 1.91) - 1) * 1.7, 0); };
  function spec() { const [a, b, st] = WIN[win], pts = []; norm = 1; let mx = 1e-9; for (let l = a; l <= b; l += st) mx = Math.max(mx, qsoFlux(q.z, l)); norm = Math.max(mx, 0.25); ymax = 0; for (let l = a; l <= b; l += st) { const f = flux(l); ymax = Math.max(ymax, f); pts.push([l, +f.toFixed(4)]); } X.chartCfg({ xr: [a, b] }); X.plotSet(0, pts); cursor(); }
  function cursor() { const [a, b] = WIN[win]; cur = clamp(cur, a, b); X.plotSet(1, [[Math.round(cur), 0], [Math.round(cur), +(ymax * 1.05).toFixed(3)]]); }
  function card() { const c = zOK ? cosmo(zOK) : null; S.card("<h5>" + esc(q.n) + "</h5><table>" + row2("Харагдах хэмжээ", q.m.toFixed(1) + " (" + q.band + ")") + row2("Улаан шилжилт z", zOK ? zOK.toFixed(3) : "? — спектрээс ол") + (c ? row2("Гэрэлтэлтийн зай", fmt.num(c.dL, 3) + " Мпк") + row2("Гэрэл явсан хугацаа", c.tl.toFixed(2) + " тэрбум жил") : "") + "</table><small>" + esc(q.txt) + ". Дурангаар од шиг цэг болж харагдах боловч гэрэл нь галактикийнхаа бүх одноос давна.</small>"); }
  function setQ(fr) { q = QSO.find((o) => o.k === X.p.obj) || QSO[0]; win = X.p.win === "nir" ? "nir" : "opt"; recs = []; zOK = 0; jetG.visible = q.jet > 0; jetG.scale.setScalar(q.jet || 1); mJ.show(q.jet >= 1); glow.material.uniforms.uK.value = q.glow * (S.lo ? 0.32 : 0.6); S.rename(core, q.n + " — цөм"); const [a, b] = WIN[win]; cur = clamp(Number.isFinite(+X.p.lam) ? +X.p.lam : 5600, a, b); spec(); card(); if (fr || q.k !== lastQ) { lastQ = q.k; if (q.jet >= 1) S.frame({ center: [30, 3, 0], w: 138, h: 70, dir: [0.1, 0.34, 1] }, 0); else S.frame({ center: [4, 0, 0], w: 96, h: 60, dir: [0.1, 0.34, 1] }, 0); } }
  function snap() { const [a, b, st] = WIN[win], hw = cur * 0.02; let best = cur, bf = -1; for (let l = Math.max(a, cur - hw); l <= Math.min(b, cur + hw); l += st / 2) { const f = flux(Math.round(l / st) * st); if (f > bf) { bf = f; best = Math.round(l / st) * st; } }
    let base = 1e9; for (let l = best - hw * 1.3; l <= best + hw * 1.3; l += st) if (l >= a && l <= b) base = Math.min(base, flux(l)); const half = base + (bf - base) * 0.5; let sw = 0, sl = 0; for (let l = best - hw; l <= best + hw; l += st / 2) { if (l < a || l > b) continue; const f = flux(Math.round(l / st) * st) - half; if (f > 0) { sw += f; sl += f * l; } }
    cur = sw > 0 ? sl / sw + 0.15 * st * SP.gauss(rm) : best; X.setParam("lam", Math.round(cur / 10) * 10); cursor(); X.step(1); }
  function record() {
    const ln = QL.find((o) => o[0] === X.p.id) || QL[0], zi = cur / ln[2] - 1; recs = recs.filter((r) => r.id !== ln[0]); recs.push({ id: ln[0], z: zi }); X.row([ln[1], ln[2].toFixed(1), +cur.toFixed(0), +zi.toFixed(4), zi < -0.01 ? "утгагүй (z < 0)" : fmt.num(299792 * zi, 3)]); X.step(2);
    if (recs.length < 2) { X.note("Дүгнэлт гаргахад өөр нэг шугамыг (шугамын нэрийг сольж) бүртгэ — бүх шугам ижил z өгөх ёстой."); return; } const zs = recs.map((r) => r.z), zm = zs.reduce((a, b) => a + b, 0) / zs.length, sp = Math.max(...zs) - Math.min(...zs);
    if (sp > 0.006 * (1 + zm) || zm < -0.005) { zOK = 0; card(); X.result("<b>Шугамууд өөр өөр z өгч байна</b> (" + zs.map((v) => v.toFixed(3)).join(", ") + ") — таних ажил буруу. Нэг биетийн бүх шугам <b>ижил</b> (1 + z) дахин сунах ёстой: λ<sub>аж</sub>/λ₀ харьцаа бүх шугамд тэнцүү болтол шугамын нэрийг өөрчилж үз. Заавар: оргилуудын долгионы уртын <b>харьцаа</b> улаан шилжилтээс хамаарахгүй (жишээ нь Hα/Hβ = 1.350, C IV/Lyα = 1.274, Mg II/C III] = 1.466)."); return; }
    zOK = zm; card(); const c = cosmo(zm), Mabs = q.m - 5 * lg(c.dL * 1e5) + 1.4 * lg(1 + zm), Lv = Math.pow(10, 0.4 * (4.83 - Mabs)), Lbol = 10 * Lv * 3.828e33, mEdd = Lbol / 1.26e38, mdot = (Lbol / (0.1 * 8.988e20) / 1.989e33) * 3.156e7; X.step(3);
    X.result("<b>" + recs.length + " шугам нэгэн дуугаар z = " + zm.toFixed(3) + "</b> гэж байна: гэрлийн долгион " + (1 + zm).toFixed(2) + " дахин сунасан. Гэрэлтэлтийн зай ≈ " + fmt.num(c.dL, 3) + " Мпк, гэрэл " + c.tl.toFixed(2) + " тэрбум жил аялсан. Харагдах хэмжээ " + q.m + "-аас үнэмлэхүй хэмжээ <b>M ≈ " + Mabs.toFixed(1) + "</b> — ≈ " + fmt.sci(Lv, 2) + " L☉ буюу Сүүн замын бүх одноос ≈ " + fmt.num(Lv / 2.5e10, 2) + " дахин тод (ойролцоо). Ийм гэрэлтэлтийг Эддингтоны хязгаарт барихын тулд төвийн хар нүх <b>≥ " + fmt.sci(mEdd, 2) + " M☉</b> байх ёстой бөгөөд жилд ≈ " + fmt.num(mdot, 2) + " M☉ бодис залгина." + (zm > 6 ? " Lyα-аас богино долгионд гэрэл огт алга (Ганн–Петерсоны хонхор): тэр үед орчлон саармаг устөрөгчөөр дүүрэн байв." : ""));
  }
  S.clock.text = () => q.n + " · " + (win === "opt" ? "үзэгдэх гэрлийн спектрограф 380–920 нм" : "ойрын хэт улаан спектрограф 0.9–2.5 мкм");
  return {
    goal: "Квазар дурангаар од шиг цэг боловч спектр нь огт өөр: <b>өргөн цацаргалтын шугамууд</b> «буруу» газартаа байна. Шугамуудыг таньж <b>улаан шилжилт z</b>-ийг олоход биет тэрбум гэрлийн жилийн цаана, галактикаасаа зуу дахин тод гэрэлтэж байгаа нь илэрнэ. Гэрэлтэлтээс төвийн <b>хар нүхний доод массыг</b> тооцно.",
    kit: ["Квазар ба эх галактикийн загвар (тийрэлт ≈ 60 кпк)", "Спектрограф: үзэгдэх (380–920 нм) ба ойрын хэт улаан (0.9–2.5 мкм)", "Долгионы уртын заагч, оргил тааруулагч", "Лабораторийн шугамын хүснэгт: Lyα, C IV, C III], Mg II, Hγ, Hβ, [O III], Hα"],
    theory: "Орчлон тэлэхэд гэрлийн долгион сунана: <b>1 + z = λ<sub>ажиглагдсан</sub> / λ₀</b>. Нэг биетийн бүх шугам ижил харьцаагаар шилжих тул <b>хоёр шугам ижил z өгвөл</b> таних ажил зөв.<br>z-ээс гэрэлтэлтийн зай d<sub>L</sub> (ΛCDM, H₀ = 67.7 км/с/Мпк), улмаар үнэмлэхүй хэмжээ <b>M = m − 5 lg(d<sub>L</sub>/10 пк)</b> + K-засвар.<br>Шугамууд өргөн (≈ 6000 км/с) — хий хар нүхийг тойрон асар хурдан эргэж байна.<br><b>Эддингтоны хязгаар:</b> гэрлийн даралт таталцлыг давахгүйн тулд L ≤ 1.26×10³⁸ (M/M☉) эрг/с → хар нүхний <b>доод масс</b>.<br>Lyα (1216 Å)-аас богино долгионы гэрлийг замын устөрөгч шингээнэ.",
    safety: "Спектр нь квазаруудын дундаж (нийлмэл) загвар: бодит биет бүрийн шугамын хүч өөр. Гэрэлтэлтийг нэг өнгөний хэмжээнээс L_bol ≈ 10 L_V гэж бүдүүн тооцсон; K-засвар ойролцоо. Зураглалд цөмийн гэрлийг галактик харагдахаар бууруулсан (бодитоор 100 дахин давна). 3C 273-ийн тийрэлтээс бусад биетийн бүтэц загварынх.",
    steps: ["Спектрийн графикаас тод оргилыг сонгож заагчийг ойролцоо аваач, «Оргилд тааруулах» дар.", "Энэ шугам аль нь болохыг таамаглан сонгож «Шугамыг бүртгэх» дар.", "Өөр оргил дээр давт: хоёр шугам ижил z өгч байна уу? Үгүй бол нэрийг сольж үз.", "Үр дүнгээс зай, гэрэлтэлт, хар нүхний массыг унш.", "TON 618-ыг сонго: үзэгдэх мужид одоо ямар шугамууд орж ирэв?", "ULAS J1342-ыг сонго: үзэгдэх мужид юу ч алга — хэт улаан спектрограф руу шилж."],
    params: [
      { k: "obj", n: "Квазар", opts: QSO.map((o) => [o.k, o.n + " (m = " + o.m + ")"]), v: "3c273" },
      { k: "win", n: "Спектрограф", opts: [["opt", "Үзэгдэх гэрэл 3800–9200 Å"], ["nir", "Ойрын хэт улаан 9000–25 000 Å"]], v: "opt" },
      { k: "lam", n: "Долгионы уртын заагч", u: "Å", min: 3800, max: 25000, step: 10, v: 5600 },
      { k: "id", n: "Энэ шугамыг … гэж таних", opts: QL.map((o) => [o[0], o[1]]), v: "hb" },
    ],
    actions: [{ k: "snap", n: "Оргилд тааруулах", icon: "eye" }, { k: "rec", n: "Шугамыг бүртгэх", pri: true, icon: "plus" }],
    chart: { x: "Ажиглагдсан долгионы урт, Å", y: "Урсгал (харьцангуй)", type: "line", series: [{ n: "Спектр", c: "#38bdf8" }, { n: "Заагч", c: "#f59e0b" }] },
    cols: ["Шугам", "λ₀, Å", "λ ажиглагдсан, Å", "z = λ/λ₀ − 1", "c·z, км/с"],
    reset() { setQ(true); },
    onParam(k, v) { if (k === "obj") { setQ(false); X.step(4); } else if (k === "win") { setQ(false); if (v === "nir") X.step(5); } else if (k === "lam") { cur = +v; cursor(); X.step(0); } },
    onAction(k) { if (k === "snap") snap(); else record(); },
    tick(dt) { gal.setTime?.(S.t * 0.02); spike.material.uniforms.uK.value = (S.lo ? 0.6 : 1.0) * (0.92 + 0.08 * Math.sin(S.t * 2.3)); },
    read() { const ln = QL.find((o) => o[0] === X.p.id) || QL[0], zi = cur / ln[2] - 1; return [["Заагч λ", fmt.num(cur, 5), "Å"], ["Урсгал", flux(Math.round(cur / WIN[win][2]) * WIN[win][2]).toFixed(3)], ["Хэрэв " + ln[1].split(" — ")[0] + " бол z", zi.toFixed(4)], ["Бүртгэсэн шугам", recs.length], ["Баталгаажсан z", zOK ? zOK.toFixed(3) : "—"], ["Зай d_L", zOK ? fmt.num(cosmo(zOK).dL, 3) : "—", zOK ? "Мпк" : ""]]; },
    snap: () => ({ z: zOK }), load() { /* спектрийг параметрээс сэргээнэ */ },
  };
} };

/* ======================= m07 — Блазар: «гэрлээс хурдан» харагдах хөдөлгөөн ба Доплерийн өсгөлт =======================
   Тийрэлтийн зангилаа β·c хурдаар харах шугамтай θ өнцгөөр хөдөлнө. Зангилаа өөрийн цацруулсан гэрлийг бараг гүйцэж явдаг тул ажиглагчид хугацаа (1 − β cos θ) дахин шахагдаж
   ирнэ: β_app = β sin θ / (1 − β cos θ) (Rees 1966), хамгийн их нь cos θ = β үед β·Γ. Доплерийн коэффициент δ = 1 / [Γ(1 − β cos θ)], зангилааны урсгал ∝ δ³.
   3D орчинд зангилааны ЖИНХЭНЭ байрлалыг үзүүлнэ; картын VLBI зураг нь ажиглагчид (гэрлийн хоцрогдолтой) харагдах дүр. Ажиглагчийн цаг T = t (1 − β cos θ)(1 + z). */
const BLZ = [
  { k: "3c279", n: "3C 279", z: 0.536, G: 20, th: 2.5, txt: "Анх «гэрлээс хурдан» хөдөлгөөн илэрсэн квазар (1971)" },
  { k: "m87", n: "M87 — HST-1 зангилаа", z: 0.00428, dA: 16.8, G: 10, th: 17, txt: "Хамгийн ойрын тод тийрэлт; блазар биш — хажуугаас хардаг" },
  { k: "3c273", n: "3C 273", z: 0.158, G: 12, th: 7, txt: "Хамгийн тод квазар; тийрэлт бидэн рүү ойролцоо чиглэсэн" },
  { k: "bllac", n: "BL Lacertae", z: 0.069, G: 8, th: 6, txt: "Блазаруудын нэг ангид нэрээ өгсөн биет" },
];
MODES.m07 = { title: "Блазар", scene: { unit: C.LY, clock: { show: true, rate: 0 }, sky: { mw: 0.3 }, sun: false, ambient: 0.05, bloom: 0.8 }, make(S, X) {
  const T = S.T, LJ = 1000, NJ = S.lo ? 700 : 1800, rnd = SP.rng(279), rm = SP.rng(1971);
  const bh = S.blackHole({ k: "bh", n: "Төвийн хар нүх ба диск (томруулсан)", rs: 6, pole: [1, 0, 0], disk: { in: 3, out: 14 }, gain: S.lo ? 0.6 : 0.9, hot: "#ffe2b4", cool: "#ff4a10" });
  const jet = dots(S, NJ, { min: 2.2, max: 14, gain: S.lo ? 1.2 : 1.7, order: 58 });
  for (let i = 0; i < NJ; i++) { const sd = i % 2 ? -1 : 1, s = 22 + (LJ - 22) * Math.pow(rnd(), 1.5), w = 2.5 + 0.055 * s, k = (0.45 + 0.55 * rnd()) * (sd < 0 ? 0.5 : 1) * clamp(1.3 - s / LJ, 0.4, 1); jet.pos.set([sd * s, SP.gauss(rnd) * w, SP.gauss(rnd) * w], i * 3); jet.col.set([0.55 * k, 0.72 * k, k], i * 3); jet.siz[i] = 5 + 6 * rnd(); } jet.commit();
  const kn = S.glow([0, 0, 0], { size: 70, color: "#eaf2ff", k: 0, fall: 2.4, order: 59 }), kc = S.glow([0, 0, 0], { size: 55, color: "#ffb38a", k: 0, fall: 2.4, order: 59 }), phot = S.glow([0, 0, 0], { size: 34, color: "#5eead4", k: 0, fall: 2.6, order: 59 });
  const los = onTop(S.line([[0, 0, 0], [1, 0, 0]], { color: "#5eead4", opacity: 0.7 }), 60), gap = onTop(S.line([[0, 0, 0], [1, 0, 0]], { color: "#fbbf24", opacity: 0.95 }), 61);
  const pE = new T.Vector3(), pG = new T.Vector3(), pK = new T.Vector3(), mE = S.mark(() => pE, "Дэлхий рүү (харах шугам)", { color: "#99f6e4" }), mG = S.mark(() => pG, "хоцрогдол c·Δt", { color: "#fde68a" }), mK = S.mark(() => pK, "Зангилаа", { color: "#eaf2ff" });
  S.target({ k: "jend", n: "Тийрэлтийн үзүүр (1000 г.ж.)", pos: [LJ, 0, 0], r: 60 });
  const cv = document.createElement("canvas"); cv.width = 452; cv.height = 170; const cx = cv.getContext("2d");
  let ob = BLZ[0], t = -1, view = 0, recs = [], auto = [], nMap = 0, lyMas = 21, zz = 0.5, gTxt = "";
  const Gm = () => clamp(+X.p.G || 20, 1.05, 40), th = () => clamp(Number.isFinite(+X.p.th) ? +X.p.th : 2.5, 0.2, 90) * D2R, beta = () => Math.sqrt(1 - 1 / (Gm() * Gm()));
  const bapp = () => (beta() * Math.sin(th())) / (1 - beta() * Math.cos(th())), dop = () => 1 / (Gm() * (1 - beta() * Math.cos(th()))), Tobs = (tt) => tt * (1 - beta() * Math.cos(th())) * (1 + zz), sepOf = (tt) => (beta() * tt * Math.sin(th())) / lyMas;
  function geo() { const c = Math.cos(th()), s = Math.sin(th()); setLine(los, [[0, 0, 0], [c * 1500, 0, s * 1500]]); pE.set(c * 860, -60, s * 860); }
  function cam(sec) { const c = Math.cos(th()), s = Math.sin(th()); if (view) { const o = 0.35 * LJ * s, d = Math.max(S.fit(Math.max(260, 2.6 * LJ * s), 200), 1500); S.view({ pos: [s * o + c * d, 0.03 * d, -c * o + s * d], target: [s * o, 0, -c * o] }, sec); } else S.frame({ center: [470, 0, 40], w: 1280, h: 620, dir: [-0.2, 0.5, 1] }, sec); }
  function vlbi() { const W = cv.width, H = cv.height, sm = Math.max(sepOf(LJ / beta()), 1e-6), x0 = W * 0.2, sc = (W * 0.72) / sm, d = dop(), rr = Math.pow((1 - beta() * Math.cos(th())) / (1 + beta() * Math.cos(th())), 3); cx.fillStyle = "#04070d"; cx.fillRect(0, 0, W, H);
    const blob = (x, r, a, col) => { const g = cx.createRadialGradient(x, H * 0.48, 0, x, H * 0.48, r); g.addColorStop(0, "rgba(" + col + "," + a + ")"); g.addColorStop(1, "rgba(" + col + ",0)"); cx.fillStyle = g; cx.beginPath(); cx.arc(x, H * 0.48, r, 0, TAU); cx.fill(); };
    blob(x0, 30, 1, "255,240,210"); if (t >= 0) { const sp = sepOf(t); blob(x0 + sp * sc, 16 + 10 * clamp(lg(d) / 1.3, 0, 1), clamp(0.35 + 0.5 * lg(Math.max(d, 1)), 0.25, 1), "190,220,255"); const xc = x0 - sp * sc * ((1 - beta() * Math.cos(th())) / (1 + beta() * Math.cos(th()))); if (rr > 0.004) blob(xc, 12, clamp(rr * 3, 0.05, 0.8), "255,170,130"); }
    const bar = Math.pow(10, Math.floor(lg(sm * 0.4))), bw = bar * sc; cx.strokeStyle = "#9fb8e0"; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(W - 14 - bw, H - 16); cx.lineTo(W - 14, H - 16); cx.stroke(); cx.fillStyle = "#9fb8e0"; cx.font = "19px Manrope, sans-serif"; cx.textAlign = "right"; cx.fillText(fmt.num(bar, 2) + " мсек", W - 14, H - 24); cx.textAlign = "left"; cx.fillText("VLBI зураг · T = " + (t >= 0 ? Tobs(t).toFixed(2) : "—") + " жил", 8, 22); }
  function card() { cardCanvas(S, "<h5>" + esc(ob.n) + "</h5><table>" + row2("Улаан шилжилт z", ob.z) + row2("Масштаб", fmt.num(lyMas, 3) + " г.ж./мсек") + row2("β = v/c", beta().toFixed(5)) + row2("Доплерийн δ", fmt.num(dop(), 3)) + "</table><small>" + esc(ob.txt) + ".</small>", cv); vlbi(); }
  function setOb(first) { ob = BLZ.find((o) => o.k === X.p.obj) || BLZ[0]; zz = ob.z; lyMas = (ob.dA || cosmo(ob.z).dA) * 0.015813; if (!first) { X.setParam("G", ob.G); X.setParam("th", ob.th); } geo(); eject(LJ * 0.18); if (view) cam(0); }
  function eject(t0 = 0) { t = t0; recs = []; auto = []; X.plotClear(); card(); }
  function map() {
    if (t < 0 || t >= LJ / beta()) { eject(LJ * 0.06); X.note("Шинэ зангилаа цацагдлаа — зураг авч эхэллээ."); }
    const sm = sepOf(LJ / beta()), Tm = Tobs(t), sp = Math.max(sepOf(t) + 0.012 * sm * SP.gauss(rm), 0); nMap++; recs.push([Tm, sp]);
    X.row([+Tm.toFixed(3), +sp.toPrecision(3), +(th() * R2D).toFixed(1), +Gm().toFixed(1), +dop().toFixed(2), recs.length >= 2 ? +(linfit(recs).a * lyMas * (1 + zz)).toFixed(2) : "—"]); X.plot(0, +Tm.toFixed(3), +sp.toPrecision(3)); X.step(1);
    if (recs.length >= 3) { const f = linfit(recs), ba = f.a * lyMas * (1 + zz), gmin = Math.sqrt(1 + ba * ba), ratio = Math.pow((1 + beta() * Math.cos(th())) / (1 - beta() * Math.cos(th())), 3); X.step(2);
      X.result("<b>" + recs.length + " зургаас хувийн хөдөлгөөн μ = " + fmt.num(f.a, 3) + " мсек/жил → харагдах хурд β<sub>app</sub> = μ·D<sub>A</sub>(1 + z)/c ≈ " + ba.toFixed(1) + " c</b> (томьёогоор " + bapp().toFixed(1) + " c). " + (ba > 1 ? "Гэрлээс хурдан мэт боловч харьцангуйн онол зөрчигдөөгүй: зангилаа v = " + beta().toFixed(4) + " c хурдаар өөрийн гэрлийг бараг гүйцэж ирдэг тул " + fmt.num(t, 3) + " жилийн аяллыг бид ердөө " + Tobs(t).toFixed(2) + " жилд багтаан харна. Зөвхөн энэ хэмжилтээс <b>Γ ≥ √(1 + β<sub>app</sub>²) ≈ " + gmin.toFixed(1) + "</b> ба θ ≤ " + (2 * Math.atan(1 / ba) * R2D).toFixed(1) + "° гэж дүгнэж болно. " : "Энэ өнцөг, хурдад хөдөлгөөн гэрлээс удаан харагдана. ") + "Доплерийн коэффициент δ = " + fmt.num(dop(), 3) + ": ойртож буй тийрэлт δ³ ≈ " + fmt.sci(Math.pow(dop(), 3), 2) + " дахин тодорч, холдож буй нь " + fmt.sci(ratio, 2) + " дахин бүдэг — тиймээс блазар <b>ганц талтай</b> харагдана."); }
  }
  S.clock.text = () => (t < 0 ? "Зангилаа цацахад бэлэн" : "Эх үүсвэрийн цаг t = " + fmt.num(t, 3) + " жил · ажиглагчийн цаг T = " + Tobs(t).toFixed(2) + " жил");
  return {
    goal: "Блазар бол релятив тийрэлт нь <b>шууд бидэн рүү чиглэсэн</b> идэвхтэй галактик. Тийрэлтийн зангилааны байрлалыг VLBI зургийн цуваагаар хэмжихэд <b>гэрлээс хэд дахин хурдан</b> мэт хөдөлж байдаг. Энэ төөрөгдлийн учрыг харах өнцөг θ, Лоренцын коэффициент Γ-г өөрчилж тайлна; Доплерийн өсгөлт яагаад блазарыг ийм тод, ганц талтай болгодгийг тооцно.",
    kit: ["Хар нүх, аккрецийн диск, хос тийрэлт (1000 гэрлийн жил)", "Зангилаа цацагч; харах шугам, «анхны фотон»-ы тэмдэг", "VLBI радио интерферометр (нарийвчлал ≈ 1 %), ажиглагчийн цаг", "Дөрвөн бодит үүсгүүр: 3C 279, M87, 3C 273, BL Lac"],
    theory: "Зангилаа t хугацаанд β·c·t зам туулж, харах шугам руу β·c·t·cos θ-ээр ойртоно. Иймд сүүлд цацарсан гэрэл нь анхныхаас ердөө <b>Δt<sub>аж</sub> = t(1 − β cos θ)</b>-ээр хоцорч ирнэ, харин тэнгэрт хөндлөн шилжилт нь β·c·t·sin θ.<br><b>β<sub>app</sub> = β sin θ / (1 − β cos θ)</b>. Хамгийн их нь cos θ = β үед: β<sub>app,max</sub> = β·Γ, Γ = 1/√(1 − β²).<br>Хэмжилт: хувийн хөдөлгөөн μ (мсек/жил) → β<sub>app</sub> = μ·D<sub>A</sub>·(1 + z)/c.<br><b>Доплерийн коэффициент</b> δ = 1/[Γ(1 − β cos θ)]: зангилааны урсгал δ³ дахин өснө; тийрэлт/эсрэг тийрэлтийн харьцаа [(1 + β cos θ)/(1 − β cos θ)]³.",
    safety: "3D орчинд зангилааны жинхэнэ (агшин зуурын) байрлалыг үзүүлнэ; ажиглагчид харагдах дүр нь картын VLBI зураг. Төвийн хар нүх, дискийг ≈ 10⁴ дахин томруулсан. Тийрэлтийг шулуун, зангилааг тогтмол хурдтай гэж авсан. Үүсгүүрүүдийн Γ, θ нь ойролцоо баримжаа.",
    steps: ["Зангилаа тийрэлтээр хөдлөхийг ажигла; шар хэрчим — зангилааны гэрэл анхны фотоноос хоцорсон зай.", "«VLBI зураг авах» товчийг 3-аас доошгүй удаа дарж (эсвэл «5 зургийн цуваа») зайг бүртгэ.", "Графикийн налуу — хувийн хөдөлгөөн μ; үр дүнгийн β_app-ийг унш.", "θ-г 1°-аас 90° хүртэл өөрчилж β_app хамгийн их байх өнцгийг ол (cos θ = β).", "Γ-г 2 болгож давт: гэрлээс хурдан хөдөлгөөн алга болно.", "«Харах цэг солих» дарж ажиглагчийн шугамаар хар: тийрэлт хэрхэн богиносож харагдана вэ?"],
    params: [
      { k: "obj", n: "Үүсгүүр", opts: BLZ.map((o) => [o.k, o.n]), v: "3c279" },
      { k: "G", n: "Лоренцын коэффициент Γ", min: 1.2, max: 30, step: 0.2, v: 20 },
      { k: "th", n: "Харах өнцөг θ", u: "°", min: 0.5, max: 90, step: 0.5, v: 2.5 },
    ],
    actions: [{ k: "ej", n: "Зангилаа цацах", icon: "zap" }, { k: "map", n: "VLBI зураг авах", pri: true, icon: "plus" }, { k: "ser", n: "5 зургийн цуваа", icon: "timer" }, { k: "view", n: "Харах цэг солих", icon: "eye" }],
    chart: { x: "Ажиглагчийн цаг T, жил", y: "Цөмөөс авах зай, мсек", type: "scatter", fit: true, series: [{ n: "Зангилааны байрлал", c: "#38bdf8" }] },
    cols: ["T, жил", "Зай, мсек", "θ, °", "Γ", "δ", "β_app (налуугаас)"],
    reset() { view = 0; nMap = 0; setOb(true); cam(0); },
    onParam(k) { if (k === "obj") { setOb(false); X.step(0); } else { geo(); eject(LJ * 0.1); if (view) cam(0); X.step(k === "th" ? 3 : 4); } },
    onAction(k) {
      if (k === "ej") { eject(0); X.step(0); } else if (k === "map") map(); else if (k === "view") { view = 1 - view; cam(0.8); X.step(5); }
      else { if (t < 0 || t > 0.3 * (LJ / beta())) eject(LJ * 0.04); const te = LJ / beta(); auto = [0.2, 0.38, 0.56, 0.74, 0.92].map((f) => f * te).filter((v) => v > t); }
    },
    tick(dt) {
      const b = beta(), te = LJ / b, c = Math.cos(th()), s = Math.sin(th());
      if (t >= 0 && t < te) { t = Math.min(t + (dt * te) / 8, te); while (auto.length && t >= auto[0]) { auto.shift(); map(); } }
      const on = t >= 0 && t < te, x = b * Math.max(t, 0), d = dop(), ku = kn.material.uniforms, cu = kc.material.uniforms, pu = phot.material.uniforms;
      ku.uK.value = on ? (S.lo ? 0.7 : 1.1) * clamp(0.5 + 0.35 * lg(Math.max(d, 0.3)), 0.25, 1.2) : 0; cu.uK.value = on ? (S.lo ? 0.35 : 0.5) : 0; pu.uK.value = on && t < 1500 ? (S.lo ? 0.7 : 1.0) : 0;
      kn.position.set(x, 0, 0); kc.position.set(-x, 0, 0); phot.position.set(c * t, 0, s * t); pK.set(x, 40, 0); mK.show(on); gap.visible = on; mG.show(on && t > 60);
      if (on) { const gl = t - x * c; setLine(gap, [[x, 0, 0], [x + c * gl, 0, s * gl]]); pG.set(x + c * gl * 0.5, -46, s * gl * 0.5); const gt = "гэрлээсээ хоцорсон зай c·Δt = " + fmt.num(gl, 2) + " г.ж."; if (gt !== gTxt) { gTxt = gt; mG.set(gt); } } vlbi(); S.V.wake();
    },
    read() { return [["β = v/c", beta().toFixed(5)], ["Харагдах хурд β_app", bapp().toFixed(2), "c"], ["Хамгийн их (cos θ = β) β·Γ", (beta() * Gm()).toFixed(1), "c"], ["Доплерийн δ", fmt.num(dop(), 3)], ["Цөмөөс авах зай", t >= 0 ? fmt.num(sepOf(t), 3) : "—", "мсек"], ["Цагийн шахалт 1 − β cos θ", (1 - beta() * Math.cos(th())).toPrecision(3)]]; },
    snap: () => ({ t, view }), load(s) { if (Number.isFinite(s.t)) t = clamp(s.t, -1, 2000); },
  };
} };

/* ======================= m08 — Галактикийн идэвхтэй цөм: цуурайн зураглал (reverberation mapping) =======================
   Төвийн тасралтгүй цацрал C(t) өөрчлөгдөхөд өргөн шугамын бүс (BLR)-ийн үүл бүр τ_i = (r_i − r⃗_i·n̂)/c хоцрогдолтой хариу өгнө: L(T) = ⟨C(T − τ_i)⟩. Дундаж хоцрогдол ⟨τ⟩ = R/c.
   Үүлс Кеплерийн хурдтай: v = √(GM/r); шугамын өргөн σ = ⟨v_los²⟩^½. Вириал масс M = f·c·τ·σ²/G; санамсаргүй чиглэлтэй тойрог замд f = 3, хавтгай дискэнд f = 2/sin² i.
   Хоцрогдлыг завсарлан интерполяцлах хөндлөн корреляцийн (ICCF) төвөөр олно (Gaskell & Peterson 1987). Нэгж: 1 = R_BLR (гэрлийн хоногоор — биет бүрд өөр). */
const AGNS = [
  { k: "n5548", n: "NGC 5548", M: 6.5e7, R: 18, txt: "Сейфертийн 1-р төрөл; 1988 оноос тасралтгүй хянагдсан" },
  { k: "n4151", n: "NGC 4151", M: 4.6e7, R: 6.6, txt: "Хамгийн ойрын тод Сейферт галактикийн нэг (≈ 16 Мпк)" },
  { k: "3c273", n: "3C 273", M: 8.9e8, R: 300, txt: "Квазар: BLR нь бараг гэрлийн жилийн хэмжээтэй" },
];
MODES.m08 = { title: "Галактикийн идэвхтэй цөм", scene: { unit: 18 * 2.59e13, clock: { show: true, rate: 0 }, sky: { mw: 0.3 }, sun: false, ambient: 0.05, bloom: 0.8 }, make(S, X) {
  const T = S.T, NC = S.lo ? 600 : 1500, rnd = SP.rng(5548), rm = SP.rng(4151), LD = 2.59e13;
  const bh = S.blackHole({ k: "bh", n: "Хэт их масстай хар нүх ба диск (томруулсан)", rs: 0.045, ro: 19, disk: { in: 3, out: 11 }, gain: S.lo ? 0.6 : 0.9, hot: "#ffe2b4", cool: "#ff4a10" });
  const src = S.glow([0, 0, 0], { size: 0.8, color: "#cfe0ff", k: 0.5, fall: 2.8, order: 59 }), cl = dots(S, NC, { min: 2.6, max: 12, gain: S.lo ? 1.3 : 1.8, order: 58 });
  S.puffs({ n: S.lo ? 70 : 150, seed: 88, gain: S.lo ? 0.17 : 0.11, at: (i, r) => { const a = r() * TAU, d = 2.9 + 1.2 * r(); return { p: [Math.cos(a) * d, SP.gauss(r) * 0.28, Math.sin(a) * d], s: 0.5 + 0.35 * r(), c: [0.55, 0.22, 0.08], a: 0.24 }; } });
  S.target({ k: "tor", n: "Тоост торус (≈ 3–4 R)", pos: [3.6, 0, 0], r: 0.8 }); S.circle(1, { color: "#7f9cc4", opacity: 0.3, n: 120 });
  // гэрлийн фронт — тэлж буй зөөлөн тунгалаг бөмбөлөг (ирмэг рүүгээ тодрох Френелийн гэрэлтэлт; өмнө нь торон бөмбөрцөг байсан)
  const fu = { uCol: { value: new T.Color("#9fd0ff") }, uK: { value: 0 } }, front = new T.Mesh(new T.SphereGeometry(1, 64, 32), new T.ShaderMaterial({ uniforms: fu, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
    vertexShader: "varying vec3 vN; varying vec3 vP; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uCol; uniform float uK; varying vec3 vN; varying vec3 vP; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(-vP))); gl_FragColor = vec4(uCol * uK * (0.03 + 0.97 * pow(f, 3.0)), 1.0);" + SP.GLSL.END + "}" })); front.renderOrder = 57; front.visible = false; S.root.add(front);
  const arr = S.arrow([0, 0, 2.3], [0, 0, 3.1], { color: "#5eead4", width: 0.02 }), pE = new T.Vector3(), mE = S.mark(() => pE, "Дэлхий рүү", { color: "#99f6e4" }), mB = S.mark(new T.Vector3(0.75, 0.75, 0), "Өргөн шугамын бүсийн үүлс", { color: "#cbd5e1" });
  const cr = new Float32Array(NC), cps = new Float32Array(NC * 3), cvl = new Float32Array(NC), ctau = new Float32Array(NC), seedA = [], cv = document.createElement("canvas"); cv.width = 452; cv.height = 150; const cx = cv.getContext("2d");
  for (let i = 0; i < NC; i++) seedA.push([clamp(Math.exp(0.3 * SP.gauss(rnd)), 0.45, 2.1), rnd(), rnd(), rnd(), SP.gauss(rnd)]);
  let ob = AGNS[0], ts = 0, pulses = [], nextP = 0.5, camp = null, last = null, pend = false, v0 = 4300, sig = 1, recs = [], nx = 0, ny = 0.5, nzc = 0.87, geoms = {};
  const inc = () => clamp(+X.p.inc || 30, 5, 85) * D2R, isDisk = () => X.p.geom === "disk", cad = () => +X.p.cad || 0.05;
  const Cof = (t) => { let c = 1; for (const p of pulses) { const d = (t - p[0]) / p[2]; if (d > -4 && d < 4) c += p[1] * Math.exp(-0.5 * d * d); } return c; };
  const Lof = (t) => { let s = 0; const st = NC > 700 ? 2 : 1; let n = 0; for (let i = 0; i < NC; i += st) { s += Cof(t - ctau[i]); n++; } return s / n; };
  function geom() { // үүл бүрийн тойрог замын хавтгай: бөмбөрцөг — санамсаргүй; диск — туйлаас ±20° дотор хазайсан нормальтай
    nx = 0; ny = Math.cos(inc()); nzc = Math.sin(inc()); let s2 = 0;
    for (let i = 0; i < NC; i++) { const sd = seedA[i], r = sd[0]; let ax, ay, az; if (isDisk()) { const tl = Math.abs(sd[4]) * 0.2, a = sd[2] * TAU; ax = Math.sin(tl) * Math.cos(a); ay = Math.cos(tl); az = Math.sin(tl) * Math.sin(a); } else { const u = sd[1] * 2 - 1, a = sd[2] * TAU, q = Math.sqrt(1 - u * u); ax = q * Math.cos(a); ay = u; az = q * Math.sin(a); }
      let e1x = ay, e1y = -ax, e1z = 0; const l1 = Math.hypot(e1x, e1y) || 1; if (l1 < 1e-6) { e1x = 1; e1y = 0; } else { e1x /= l1; e1y /= l1; } const e2x = ay * e1z - az * e1y, e2y = az * e1x - ax * e1z, e2z = ax * e1y - ay * e1x, ph = sd[3] * TAU, c = Math.cos(ph), s = Math.sin(ph);
      const px = r * (c * e1x + s * e2x), py = r * (c * e1y + s * e2y), pz = r * (c * e1z + s * e2z), vx = -s * e1x + c * e2x, vy = -s * e1y + c * e2y, vz = -s * e1z + c * e2z, vl = (vx * nx + vy * ny + vz * nzc) / Math.sqrt(r);
      cr[i] = r; cps.set([px, py, pz], i * 3); cl.pos.set([px, py, pz], i * 3); cl.siz[i] = 0.035; cvl[i] = vl; ctau[i] = r - (px * nx + py * ny + pz * nzc); s2 += vl * vl; }
    sig = Math.sqrt(s2 / NC); arr.set([nx * 1.75, ny * 1.75, nzc * 1.75], [nx * 2.35, ny * 2.35, nzc * 2.35]); pE.set(nx * 2.5, ny * 2.5, nzc * 2.5); paint(); prof();
  }
  function paint() { for (let i = 0; i < NC; i++) { const k = 0.22 + 0.9 * (Cof(ts - cr[i]) - 0.75), v = clamp(cvl[i] / 0.8, -1, 1), o = i * 3; cl.col[o] = k * (0.75 - 0.45 * v); cl.col[o + 1] = k * (0.7 - 0.25 * Math.abs(v)); cl.col[o + 2] = k * (0.75 + 0.45 * v); } cl.commit(); }
  function prof() { const W = cv.width, H = cv.height, NB = 41, h = new Float32Array(NB); for (let i = 0; i < NC; i++) { const b = Math.round(((cvl[i] + 1.6) / 3.2) * (NB - 1)); if (b >= 0 && b < NB) h[b]++; } let mx = 1; for (let b = 0; b < NB; b++) { h[b] = (h[b] + (h[b - 1] ?? h[b]) + (h[b + 1] ?? h[b])) / 3; mx = Math.max(mx, h[b]); }
    cx.fillStyle = "#04070d"; cx.fillRect(0, 0, W, H); cx.strokeStyle = "rgba(160,190,230,.3)"; cx.beginPath(); cx.moveTo(W / 2, 30); cx.lineTo(W / 2, H - 8); cx.stroke(); cx.strokeStyle = "#f87171"; cx.lineWidth = 2.5; cx.beginPath(); for (let b = 0; b < NB; b++) { const x = (b / (NB - 1)) * W, y = H - 12 - (h[b] / mx) * (H - 48); if (b) cx.lineTo(x, y); else cx.moveTo(x, y); } cx.stroke();
    cx.fillStyle = "#9fb8e0"; cx.font = "19px Manrope, sans-serif"; cx.textAlign = "left"; cx.fillText("Hβ шугамын хэлбэр · σ = " + fmt.num(sig * v0, 3) + " км/с", 8, 22); cx.textAlign = "right"; cx.fillText("±" + fmt.num(1.6 * v0, 2) + " км/с", W - 8, H - 14); }
  function card() { cardCanvas(S, "<h5>" + esc(ob.n) + "</h5><table>" + row2("BLR-ийн радиус (загвар)", ob.R + " гэрлийн хоног") + row2("Тойрог замын хурд (R дээр)", fmt.num(v0, 3) + " км/с") + row2("Тойрох үе (R дээр)", fmt.num((TAU * ob.R * LD) / (v0 * 1e3) / 3.156e7, 2) + " жил") + "</table><small>" + esc(ob.txt) + ". Цэнхэр үүл — бидэн рүү ойртож, улаан нь холдож буй.</small>", cv); prof(); }
  function setOb() { ob = AGNS.find((o) => o.k === X.p.obj) || AGNS[0]; S.unit = ob.R * LD; v0 = Math.sqrt((6.674e-11 * ob.M * 1.989e30) / (ob.R * LD)) / 1e3; camp = last = null; pend = false; X.plotClear(); geom(); card(); X.act("fl", { n: "Дөл үүсгэж ажиглах", disabled: false }); }
  function iccf(c) { const n = c.C.length, dl = c.dt / 4, out = []; let best = -2; const at = (a, x) => { const i = Math.floor(x), f = x - i; return i < 0 || i >= a.length - 1 ? null : a[i] * (1 - f) + a[i + 1] * f; };
    for (let lag = 0; lag <= 2.4; lag += dl) { let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, m = 0; for (let k = 0; k < n; k++) { const y = at(c.L, k + lag / c.dt); if (y == null) continue; const x = c.C[k]; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; m++; } if (m < 5) break; const r = (m * sxy - sx * sy) / Math.sqrt(Math.max((m * sxx - sx * sx) * (m * syy - sy * sy), 1e-18)); out.push([lag, r]); best = Math.max(best, r); }
    let sw = 0, sl = 0; for (const [lag, r] of out) if (r >= 0.8 * best) { sw += r; sl += r * lag; } return sw > 0 && best > 0.3 ? sl / sw : NaN; }
  function record() {
    pend = false; if (!last) { X.note("Эхлээд «Дөл үүсгэж ажиглах» дарж ажиглалтын цувааг дуусга."); return; } const c = last; last = null; const tau = iccf(c);
    if (!Number.isFinite(tau)) { X.row([ob.n, c.g, c.inc, +(c.dt * ob.R).toPrecision(2), "тодорхойгүй", "—", "—", "—", "—"]); X.result("<b>Хоцрогдлыг тодорхойлж чадсангүй</b>: ажиглалтын завсар (" + fmt.num(c.dt * ob.R, 2) + " хоног) нь хүлээгдэж буй хоцрогдолтой дүйцэхүйц сийрэг байна. Завсрыг нягтруулж давт."); return; }
    const tauD = tau * ob.R, sg = c.sig * v0 * (1 + 0.03 * SP.gauss(rm)), vp = (2.998e8 * tauD * 86400 * (sg * 1e3) ** 2) / 6.674e-11 / 1.989e30, Mv = 3 * vp, ft = ob.M / vp; recs.push({ g: c.g, f: ft, M: Mv }); geoms[c.g + c.inc] = 1;
    X.row([ob.n, c.g, c.g === "диск" ? c.inc : "—", +(c.dt * ob.R).toPrecision(2), +tauD.toPrecision(3), Math.round(sg / 10) * 10, +tauD.toPrecision(3), +(Mv / 1e7).toPrecision(3), +ft.toFixed(2)]); X.step(2);
    X.result("<b>Hβ шугам тасралтгүй спектрээс τ ≈ " + fmt.num(tauD, 3) + " хоногоор хоцорч хариу өгөв</b> → өргөн шугамын бүсийн радиус R = c·τ ≈ " + fmt.num(tauD, 3) + " гэрлийн хоног (" + fmt.num(tauD * 173.1, 3) + " а.н.). Шугамын өргөн σ = " + fmt.num(sg, 3) + " км/с-тэй хамт <b>M = f·c·τ·σ²/G ≈ " + fmt.sci(Mv, 2) + " M☉</b> (f = 3 гэж авбал; каталогийн утга ≈ " + fmt.sci(ob.M, 2) + " M☉). Энэ тохиргоонд жинхэнэ коэффициент f = " + ft.toFixed(2) + (c.g === "диск" ? ": хавтгай дискийг " + c.inc + "°-аар харахад хурдны ихэнх хэсэг харах шугамд перпендикуляр тул σ багасаж масс дутуу гарна (f ≈ 2/sin² i). " : ". ") + "Бодит галактикт геометр үл мэдэгдэх тул дундаж f ≈ 4–5-ыг хэрэглэдэг — массын алдаа ≈ 2–3 дахин." + (Object.keys(geoms).length >= 2 ? " Таны " + recs.length + " хэмжилтэд f " + Math.min(...recs.map((r) => r.f)).toFixed(1) + "–" + Math.max(...recs.map((r) => r.f)).toFixed(1) + " хооронд хэлбэлзэв." : "")); if (Object.keys(geoms).length >= 2) X.step(4);
  }
  S.clock.text = () => ob.n + " · " + (camp ? "ажиглалтын " + fmt.num((ts - camp.t0) * ob.R, 3) + "-р хоног" : "хяналт үргэлжилж байна") + " · 1 с ≈ " + fmt.num(ob.R / 2.5, 2) + " хоног";
  return {
    goal: "Идэвхтэй галактикийн цөм дуранд цэг төдий — хар нүхийг тойрсон хий хэдхэн гэрлийн хоногийн хэмжээтэй. Гэхдээ <b>гэрлийн цуурай</b> түүнийг хэмжинэ: төвийн гэрэл дүрэлзэхэд өргөн шугамын бүсийн үүлс <b>τ хугацаагаар хоцорч</b> гэрэлтэнэ. Хоцрогдол (R = c·τ) ба шугамын өргөн σ-оос <b>хар нүхний массыг</b> жинлэнэ.",
    kit: ["Хар нүх, аккрецийн диск, өргөн шугамын бүсийн (BLR) Кеплерийн үүлс, тоост торус", "Спектрофотометр: тасралтгүй спектр (5100 Å) ба Hβ шугамын урсгал, алдаа ±1.5 %", "Шугамын хэлбэр (хурдны тархалт) хэмжигч", "Хөндлөн корреляцийн (ICCF) тооцоолуур"],
    theory: "Төвийн гэрэл өөрчлөгдөхөд r зайд байгаа үүл гэрэл хүрэхэд r/c, түүний хариу бидэнд хүрэхэд нэмэлт зам туулах тул <b>τ = (r − r·cos φ)/c</b> хоцорно (наад талын үүл шууд, цаад талынх 2r/c). Бүх үүлээр дундажлахад <b>⟨τ⟩ = R/c</b>.<br>Үүлс хар нүхийг Кеплерийн хурдаар тойрно: v² = GM/r. Харах шугамын дагуух хурдны тархалт шугамыг өргөсгөнө (σ).<br><b>M = f · c·τ · σ² / G</b>. f — геометрийн (вириалын) коэффициент: санамсаргүй тойрог замд 3, хавтгай дискэнд 2/sin² i.<br>τ-г хоёр гэрлийн муруйн <b>хөндлөн корреляцийн</b> оргилын төвөөр олно; ажиглалтын завсар τ-оос хамаагүй бага байх ёстой.",
    safety: "Хар нүх, дискийг ≈ 50 дахин томруулсан. Үүлсийг дугуй замтай, ижил хариутай гэж авсан; бодит BLR-д урсгал, салхи, анизотроп цацрал бий. Тасралтгүй спектрийн хэлбэлзлийг санамсаргүй импульсээр загварчилсан. R, M-ийн утга ойролцоо (Peterson нар 2004). 1 секундэд R/2.5c хугацаа өнгөрнө.",
    steps: ["Үүлсийн гэрэл төвөөс гадагш долгиолон тархахыг ажигла — гэрлийн цуурай.", "«Дөл үүсгэж ажиглах» дарж бөмбөрцөг гэрлийн фронт тэлэхийг хар; графикт хоёр муруй зурагдана.", "«Хоцрогдлыг хэмжиж бүртгэх» дарж τ, σ, M-ийг хүснэгтэд нэм.", "Ажиглалтын завсрыг сийрэг болгож давт: τ-ийн алдаа хэрхэн өсөх вэ?", "Геометрийг «зузаан диск» болгож хазайлтыг 15°, 60° болго: f хэрхэн өөрчлөгдөв?", "3C 273-ыг сонго: ажиглалт хэдэн жил үргэлжлэх шаардлагатай вэ?"],
    params: [
      { k: "obj", n: "Галактик", opts: AGNS.map((o) => [o.k, o.n]), v: "n5548" },
      { k: "geom", n: "Үүлсийн геометр", opts: [["sph", "Бөмбөрцөг — санамсаргүй тойрог замууд"], ["disk", "Зузаан диск (±20°)"]], v: "sph" },
      { k: "inc", n: "Дискийн тэнхлэгийн хазайлт i", u: "°", min: 5, max: 85, step: 5, v: 30 },
      { k: "cad", n: "Ажиглалтын завсар", opts: [[0.05, "Нягт — R/20c"], [0.2, "Дунд — R/5c"], [0.6, "Сийрэг — 0.6 R/c"]], v: 0.05 },
    ],
    actions: [{ k: "fl", n: "Дөл үүсгэж ажиглах", icon: "zap" }, { k: "rec", n: "Хоцрогдлыг хэмжиж бүртгэх", pri: true, icon: "plus" }],
    chart: { x: "Ажиглалтын хугацаа, хоног", y: "Харьцангуй урсгал", type: "line", series: [{ n: "Тасралтгүй спектр (5100 Å)", c: "#38bdf8" }, { n: "Hβ шугам", c: "#f87171" }] },
    cols: ["Биет", "Геометр", "i, °", "Завсар, хоног", "τ, хоног", "σ, км/с", "R = cτ, г.хоног", "M (f = 3), 10⁷ M☉", "Жинхэнэ f"],
    reset() { ts = 0; pulses = [[0.2, 0.3, 0.12]]; nextP = 0.9; recs = []; geoms = {}; setOb(); S.frame({ center: [0, 0.15, 0], w: 6.2, h: 4.5, dir: [0.3, 0.5, 1] }, 0); },
    onParam(k) { if (k === "obj") { setOb(); X.step(5); } else if (k === "geom" || k === "inc") { geom(); if (camp) { camp = null; X.plotClear(); X.act("fl", { n: "Дөл үүсгэж ажиглах", disabled: false }); } X.step(4); } else X.step(3); },
    onAction(k) {
      if (k === "rec") { if (camp) { pend = true; X.note("Ажиглалт дуусмагц тооцоолно."); } else record(); return; }
      if (camp) return; X.plotClear(); pulses = pulses.filter((p) => p[0] > ts - 3); pulses.push([ts + 0.45, 1.1, 0.13]); nextP = ts + 3.4; camp = { t0: ts, tf: ts + 0.45, dt: cad(), n: 0, C: [], L: [], sig, g: isDisk() ? "диск" : "бөмбөрцөг", inc: Math.round(inc() * R2D) }; X.act("fl", { n: "Ажиглаж байна…", disabled: true }); X.step(1);
    },
    tick(dt) {
      ts += dt / 2.5; if (ts > nextP) { pulses.push([ts + 0.3, 0.15 + 0.3 * rnd(), 0.08 + 0.08 * rnd()]); nextP = ts + 0.7 + 0.9 * rnd(); if (pulses.length > 10) pulses.shift(); }
      src.material.uniforms.uK.value = (S.lo ? 0.2 : 0.5) * Cof(ts); paint();
      if (camp) { const rf = ts - camp.tf; front.visible = rf > 0 && rf < 3; if (front.visible) { front.scale.setScalar(Math.max(rf, 0.02)); fu.uK.value = (S.q === "hi" ? 0.36 : 0.5) * clamp(1.2 - rf / 3, 0.15, 1); }
        while (camp && camp.t0 + camp.n * camp.dt <= ts) { const tt = camp.t0 + camp.n * camp.dt, c = Cof(tt) * (1 + 0.015 * SP.gauss(rm)), l = Lof(tt) * (1 + 0.015 * SP.gauss(rm)), d = +(camp.n * camp.dt * ob.R).toPrecision(4); camp.C.push(c); camp.L.push(l); X.plot(0, d, +c.toFixed(3)); X.plot(1, d, +l.toFixed(3)); camp.n++;
          if (camp.n * camp.dt > 3.0) { last = camp; camp = null; front.visible = false; X.act("fl", { n: "Дөл үүсгэж ажиглах", disabled: false }); if (pend) record(); } } }
    },
    read() { return [["Тасралтгүй спектр C", Cof(ts).toFixed(2)], ["Hβ шугам L", Lof(ts).toFixed(2)], ["Шугамын өргөн σ", fmt.num(sig * v0, 3), "км/с"], ["Хүлээгдэх ⟨τ⟩ = R/c", fmt.num(ob.R, 3), "хоног"], ["Хар нүхний Шварцшильдийн радиус", fmt.num((2.953 * ob.M) / 1.496e8, 2), "а.н."], ["Ажиглалтын цэг", camp ? camp.n : last ? last.C.length : 0]]; },
    busy: () => !!camp,
    snap: () => ({ n: recs.length }), load() { /* ажиглалтыг хамтрагч бүр өөрөө эхлүүлнэ */ },
  };
} };

/* ======================= m09 — Сансрын цацраг: агаарын өргөн бороо =======================
   Анхдагч бөөм (протон / төмрийн цөм) агаар мандлын дээд давхаргад мөргөж хоёрдогч бөөмсийн нуранги үүсгэнэ. Бөөмсийн тоо гүнээс (X, г/см²) Гайссер–Хилласын муруйгаар хамаарна:
   N(X) = N_max [(X − X₀)/(X_max − X₀)]^((X_max − X₀)/Λ) · e^((X_max − X)/Λ); X_max(p) ≈ 725 + 58 (lg E − 18), цөмд − 58 lg A (суперпозиц); N_max ≈ 0.7 E/ГэВ.
   Газрын усан Черенковын детекторын дохио (VEM): S(r) = S₁₀₀₀ (r/1 км)^−β ((r + 0.7)/1.7)^−β, β ≈ 2.1; E = 0.186 ЭэВ × S₃₈^1.031, S₃₈ = S₁₀₀₀ / f_CIC(θ) (Auger 2020, ойролцоо).
   Агаар мандал: X_босоо(h) = 1030 e^(−h/8 км) г/см²; ажиглалтын талбай 1400 м өндөрт (875 г/см²). */
function nightGround(S, o = {}) {
  const T = S.T, RR = o.R || 1500, u = { uC1: { value: new T.Color(o.c1 || "#10151c") }, uC2: { value: new T.Color(o.c2 || "#1b232d") }, uGlow: { value: new T.Color(0, 0, 0) }, uR: { value: RR } };
  const m = new T.ShaderMaterial({ uniforms: u, defines: { OCT: S.lo ? 3 : 4 },
    vertexShader: "varying vec3 vW; varying vec3 vP; void main(){ vW = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uGlow; uniform float uR; varying vec3 vW; varying vec3 vP;\n" + SP.GLSL.NOISE +
      "void main(){ vec2 p = vW.xy; float d = length(vP); float n = fbm(vec3(p * 0.9, 1.0)); float n2 = fbm(vec3(p * 14.0, 5.0)); float n3 = vnoise(vec3(p * 160.0, 9.0));\n" +
      "  vec3 c = mix(uC1, uC2, smoothstep(0.3, 0.7, n)) * (0.75 + 0.5 * n2) * (0.85 + 0.3 * n3 * (1.0 - smoothstep(0.02, 0.6, d))); c += uGlow * (0.35 + 0.65 * n2);\n" +
      "  float fog = smoothstep(2.0, 220.0, d); gl_FragColor = vec4(mix(c, uGlow * 0.25 + vec3(0.004, 0.006, 0.010), fog), 1.0);" + SP.GLSL.END + "}" });
  const gd = new T.Mesh(new T.CircleGeometry(RR, 72), m); gd.rotation.x = -PI / 2; gd.position.y = o.y ?? 0; gd.renderOrder = -400; S.root.add(gd);
  const N = 180, pos = new Float32Array((N + 1) * 6), idx = [], nz = S.noise3(o.seed || 77), Rh = o.hillR || 60;
  for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, h = (0.6 + 2.6 * nz(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2, 0.3, 4) ** 2 * 2.2) * (o.hill ?? 1), x = Math.cos(a) * Rh, z = Math.sin(a) * Rh; pos.set([x, -0.05, z, x, h, z], i * 6); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const hg = new T.BufferGeometry(); hg.setAttribute("position", new T.BufferAttribute(pos, 3)); hg.setIndex(idx);
  const hills = new T.Mesh(hg, new T.MeshBasicMaterial({ color: new T.Color(o.hillC || "#05070a"), side: T.DoubleSide })); hills.renderOrder = -390; S.root.add(hills);
  return { u, mesh: gd, hills };
}
function skyFrame(S) {
  const T = S.T, m = new T.Matrix4(), q = new T.Quaternion(), a = [[0, 0], [PI / 2, 0], [0, PI / 2]].map(([ra, de]) => new T.Vector3(...SP.eq2three(ra, de))), b = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  let la = 0, st = 0;
  const hor = (ra, dec, out) => { const H = st - ra, cd = Math.cos(dec), sd = Math.sin(dec), cl = Math.cos(la), sl = Math.sin(la); return out.set(-cd * Math.sin(H), sl * sd + cl * cd * Math.cos(H), -(cl * sd - sl * cd * Math.cos(H))); };
  return { dir: hor, set(lat, lst) { la = lat; st = lst; hor(0, 0, b[0]); hor(PI / 2, 0, b[1]); hor(0, PI / 2, b[2]);
    const e = m.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) e[c * 4 + r] = b[0].getComponent(r) * a[0].getComponent(c) + b[1].getComponent(r) * a[1].getComponent(c) + b[2].getComponent(r) * a[2].getComponent(c);
    e[3] = e[7] = e[11] = e[12] = e[13] = e[14] = 0; e[15] = 1; S.sky.group.quaternion.copy(q.setFromRotationMatrix(m)); S.V.wake(); } };
}
const CR = { XG: 875, H: 8, HG: -8 * Math.log(875 / 1030), LAM: 65, X0: -60 };
const crGH = (X, xm) => (X <= CR.X0 ? 0 : Math.pow((X - CR.X0) / (xm - CR.X0), (xm - CR.X0) / CR.LAM) * Math.exp((xm - X) / CR.LAM));
const crLDF = (r) => { const q = Math.max(r, 0.05); return Math.pow(q, -2.1) * Math.pow((q + 0.7) / 1.7, -2.1); };
const crCIC = (th) => { const x = Math.cos(th) ** 2 - 0.621; return 1 + 0.98 * x - 1.68 * x * x - 1.3 * x * x * x; };
MODES.m09 = { title: "Сансрын цацраг", scene: { unit: 1000, clock: { show: true, rate: 0 }, sky: { mw: 0.85, limit: 6.3 }, sun: false, nearMax: 0.002, extent: 1200, fov: 55, fly: { k: 0.6 } }, make(S, X) {
  const T = S.T, NSH = S.lo ? 900 : 2400, NG = S.lo ? 160 : 400, rnd = SP.rng(1912), tanks = [], AZ = 205 * D2R;
  const GL0 = [0.03, 0.036, 0.046], gr = nightGround(S, { c1: "#232b2c", c2: "#3d4640", hillR: 70, hillC: "#0b0f14", seed: 19 }), sf = skyFrame(S); sf.set(47.9 * D2R, 4.4); gr.u.uGlow.value.setRGB(GL0[0], GL0[1], GL0[2]);   // сарны гэрэлтэй тал газар (памп)
  for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) { if (Math.abs(q + r) > 5) continue; tanks.push([1.5 * (q + r / 2), 1.5 * r * 0.866]); }
  /* Детекторын сав: бодит хэмжээ (Ø 3.6 м, өндөр 1.2 м + антенны шон) нь 1.5 км алхамтай сүлжээнд пикселээс жижиг тул шэйдер нь холоос харахад савыг дэлгэц дээр
     тогтмол (~12 px) хэмжээтэй болтол томруулж, ойртоход бодит хэмжээнд нь буулгана. Сарны гэрлийн энгийн гэрэлтүүлэгтэй. */
  const tkG = new T.LatheGeometry([[0, 0], [0.0018, 0], [0.0018, 0.00105], [0.0016, 0.0012], [0.0003, 0.00128], [0.00008, 0.0013], [0.00008, 0.0031], [0, 0.0031]].map((q) => new T.Vector2(q[0], q[1])), 18);
  const NTK = tanks.length, tm = new T.InstancedMesh(tkG, new T.ShaderMaterial({ uniforms: { uK: { value: 0.011 } },
    vertexShader: "uniform float uK; varying vec3 vN; varying float vH; void main(){ mat4 im = mat4(1.0);\n#ifdef USE_INSTANCING\n im = instanceMatrix;\n#endif\n vec4 c = modelViewMatrix * im * vec4(0.0, 0.0, 0.0, 1.0); float k = max(1.0, length(c.xyz) * uK / 0.0018); vH = position.y / 0.0013; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * im * vec4(position * k, 1.0); }",
    fragmentShader: "varying vec3 vN; varying float vH; void main(){ vec3 n = normalize(vN); float l = 0.3 + 0.7 * max(dot(n, normalize(vec3(-0.45, 0.62, 0.64))), 0.0); vec3 c = mix(vec3(0.46, 0.41, 0.30), vec3(0.62, 0.58, 0.47), smoothstep(0.75, 0.95, vH)); if (vH > 1.02) c = vec3(0.5, 0.52, 0.55); gl_FragColor = vec4(c * l * 0.62, 1.0);" + SP.GLSL.END + "}" }), NTK), mx = new T.Matrix4(); tanks.forEach((p, i) => tm.setMatrixAt(i, mx.makeTranslation(p[0], 0, p[1]))); tm.frustumCulled = false; S.root.add(tm);
  S.body({ k: "tank", n: "Усан Черенковын детектор (төвийн)", r: 0.0007, pos: [0, 0.0019, 0], color: "#4b525c", flat: true, label: false });
  const td = dots(S, NTK, { min: 3.2, max: 22, gain: S.lo ? 1.5 : 2.0, depthTest: false }), sh = dots(S, NSH + NG, { min: 2.2, max: 10, gain: S.lo ? 0.62 : 1.0 }), /* борооны цэгүүд цөмдөө давхцаж цайрдаг байсан → gain бууруулсан */ prim = S.glow([0, 60, 0], { size: 0.6, color: "#dfeaff", k: 0, fall: 2.6 });
  tanks.forEach((p, i) => { td.pos.set([p[0], 0.03, p[1]], i * 3); td.siz[i] = 0.05; });
  const axis = S.line([[0, 0, 0], [0, 1, 0]], { color: "#93c5fd", opacity: 0.28 }); axis.frustumCulled = false;
  const pM = new T.Vector3(0, 3, 0), pC = new T.Vector3(), mM = S.mark(() => pM, "X_max", { color: "#bfdbfe" }), mC = S.mark(() => pC, "Борооны цөм", { color: "#fde68a" }), tgt = S.target({ k: "xmax", n: "Борооны оргил (X_max)", pos: pM, r: 1.5 });
  const sRev = new Float32Array(NSH + NG), sCol = new Float32Array((NSH + NG) * 3), sig = new Float32Array(NTK), ax = new T.Vector3(0, 1, 0), core = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), tv = new T.Vector3();
  let ev = null, last = null, run = false, tr = 0, pend = false, nEv = 0, nRow = 0, spec = {}, sTop = 1, vVis = 1;
  const lgE = () => clamp(+X.p.lgE || 19.5, 18, 20.5), zen = () => clamp(Number.isFinite(+X.p.zen) ? +X.p.zen : 30, 0, 60) * D2R, hOf = (Xs, th) => -CR.H * Math.log(Math.max(Xs * Math.cos(th), 1e-3) / 1030) - CR.HG;
  function idle() { for (let i = 0; i < NTK; i++) { td.col.set([0.16, 0.13, 0.07], i * 3); td.siz[i] = 0.06; } td.commit(); }
  function launch() {
    const E = Math.pow(10, lgE()), th = zen(), Fe = X.p.prim === "fe", A = Fe ? 56 : 1, r = SP.rng(4000 + nEv * 37); nEv++;
    const X1 = -(Fe ? 12 : 48) * Math.log(Math.max(r(), 1e-4)) + 4, xm = 725 + 58 * (lgE() - 18) - 58 * lg(A) + (Fe ? 0 : X1 - 48) + SP.gauss(r) * (Fe ? 18 : 22), Nmax = 0.7 * (E / 1e9), Xg = CR.XG / Math.cos(th);
    ax.set(Math.sin(th) * Math.cos(AZ), Math.cos(th), Math.sin(th) * Math.sin(AZ)); core.set((r() - 0.5) * 1.2, 0, (r() - 0.5) * 1.2); e1.set(ax.y, -ax.x, 0).normalize(); e2.crossVectors(ax, e1);
    const hTop = Math.min(hOf(Math.max(X1, 2), th) + 2, 38), top = tv.copy(core).addScaledVector(ax, hTop / Math.cos(th)); sTop = hTop / Math.cos(th); vVis = sTop / 4; setLine(axis, [[top.x + ax.x * 30, top.y + ax.y * 30, top.z + ax.z * 30], [core.x, core.y, core.z]]);
    for (let i = 0; i < NSH; i++) { let Xs = 0; for (let k = 0; k < 40; k++) { Xs = X1 + (Xg - X1) * r(); if (r() < crGH(Xs, xm)) break; } const mu = i % 5 === 0, h = hOf(Xs, th), s = h / Math.cos(th), rhoA = 1.225 * Math.exp(-(h + CR.HG) / CR.H), age = clamp(Xs / xm, 0, 2), rl = (0.09 + 0.035 / rhoA) * (0.3 + Math.min(age, 1.6)) * (mu ? 0.7 : 1.2) * Math.sqrt(-Math.log(Math.max(r(), 1e-4))), a = r() * TAU, o = i * 3, k = 0.55 + 0.45 * r();
      sh.pos[o] = core.x + ax.x * s + (e1.x * Math.cos(a) + e2.x * Math.sin(a)) * rl; sh.pos[o + 1] = Math.max(core.y + ax.y * s + (e1.y * Math.cos(a) + e2.y * Math.sin(a)) * rl, 0.02); sh.pos[o + 2] = core.z + ax.z * s + (e1.z * Math.cos(a) + e2.z * Math.sin(a)) * rl;
      sRev[i] = sTop - s; sCol[o] = k * (mu ? 1 : lerp(0.55, 1, clamp(age - 0.6, 0, 1))); sCol[o + 1] = k * (mu ? 0.5 : lerp(0.75, 0.78, clamp(age - 0.6, 0, 1))); sCol[o + 2] = k * (mu ? 0.3 : lerp(1, 0.6, clamp(age - 0.6, 0, 1))); sh.siz[i] = 0.07 + 0.09 * r(); }
    for (let i = NSH; i < NSH + NG; i++) { const rr = 0.05 + 3.2 * Math.pow(r(), 2.6), a = r() * TAU, o = i * 3, k = clamp(0.9 - rr * 0.22, 0.2, 0.9); const fu = (rr * Math.cos(a)) / Math.cos(th), fv = rr * Math.sin(a); sh.pos[o] = core.x + fu * Math.cos(AZ) - fv * Math.sin(AZ); sh.pos[o + 1] = 0.02; sh.pos[o + 2] = core.z + fu * Math.sin(AZ) + fv * Math.cos(AZ); sRev[i] = sTop + rr * 0.15; sCol[o] = k; sCol[o + 1] = k * 0.85; sCol[o + 2] = k * 0.5; sh.siz[i] = 0.06; }
    sh.col.fill(0); sh.commit();
    const s38 = Math.pow(E / 1.86e17, 1 / 1.031), s1000 = s38 * crCIC(th) * (Fe ? 1.12 : 1); let nT = 0, sa = 0, sb = 0;
    for (let i = 0; i < NTK; i++) { tv.set(tanks[i][0], 0, tanks[i][1]).sub(core); const al = tv.dot(ax), rp = Math.sqrt(Math.max(tv.lengthSq() - al * al, 0)), f = crLDF(rp), st = s1000 * f, sm = Math.min(Math.max(st + Math.sqrt(Math.max(st, 0.5)) * SP.gauss(r), 0), 3000); sig[i] = sm >= 3 ? sm : 0; if (sig[i] > 0) { nT++; if (sm < 2900 && rp > 0.3) { sa += sm * f; sb += f * f; } } }
    const s1e = sb > 0 && nT >= 3 ? sa / sb : NaN, hM = hOf(xm, th), sM = hM / Math.cos(th); pM.copy(core).addScaledVector(ax, Math.max(sM, 0)); pM.x += 1.1; pC.copy(core); pC.y = -0.35;
    ev = { lgE: lgE(), th, Fe, X1, xm, Nmax, Xg, nT, s1e, s1000, Nground: Nmax * crGH(Math.min(Xg, 2000), xm), hM: hM + CR.HG, Erec: Number.isFinite(s1e) ? 1.86e17 * Math.pow(s1e / crCIC(th), 1.031) : NaN, xmM: xm + 20 * SP.gauss(r) };
    idle(); run = true; tr = 0; last = null; mM.show(false); mC.show(false); X.act("go", { n: "Бороо бууж байна…", disabled: true }); X.step(1);
  }
  function record() {
    pend = false; if (!last) { X.note("Эхлээд «Сансрын цацраг оруулах» дарж бороог дуустал ажигла."); return; } const e = last; last = null; nRow++; spec[e.Fe ? "fe" : "p"] = 1;
    X.row([e.lgE.toFixed(2), e.Fe ? "төмөр" : "протон", Math.round(e.th * R2D), Math.round(e.xmM), fmt.sci(e.Nmax, 2), e.nT, Number.isFinite(e.s1e) ? +e.s1e.toPrecision(3) : "—", Number.isFinite(e.Erec) ? +(e.Erec / 1e18).toPrecision(3) : "сэргээгдээгүй"]); X.plot(e.Fe ? 1 : 0, +(Number.isFinite(e.Erec) ? lg(e.Erec) : e.lgE).toFixed(2), Math.round(e.xmM)); X.step(2);
    if (nRow >= 4) { const both = spec.fe && spec.p; X.step(both ? 4 : 3);
      X.result("<b>X<sub>max</sub> энерги 10 дахин өсөх бүрд ≈ 58 г/см²-ээр гүнзгийрнэ</b>" + (both ? ", харин ижил энергитэй <b>төмрийн цөмийн бороо протоныхоос ≈ 100 г/см² өндөрт</b> оргилдоо хүрнэ (56 нуклон энергиэ хуваан авч, тус тусдаа жижиг бороо үүсгэдэг). Ингэж X<sub>max</sub>-аар хэт өндөр энергийн цацрагийн найрлагыг тогтооно." : ". Анхдагч бөөмийг төмрийн цөм болгож давт — X<sub>max</sub> хэрхэн шилжих вэ?") + " Сүүлийн бороонд оргилдоо ≈ " + fmt.sci(e.Nmax, 2) + " бөөм байсан: газрын детекторууд түүний өчүүхэн хэсгийг л «амталж», S(1000)-аас энергийг " + (Number.isFinite(e.Erec) ? "≈ " + fmt.sci(e.Erec, 2) + " эВ" : "сэргээж чадаагүй") + " гэж тогтоов (тохируулсан " + fmt.sci(Math.pow(10, e.lgE), 2) + " эВ). 10¹⁹ эВ-оос дээш бөөм 1 км² талбайд жилд ≈ 1, 10²⁰ эВ-оос дээш нь зуун жилд ≈ 1 удаа л ирдэг тул мянга мянган км² талбай бүхий сүлжээ хэрэгтэй.");
    }
  }
  S.clock.text = () => (run ? "Бороо хөгжиж байна · бодит хугацаа ≈ " + (tr * 25).toFixed(0) + " мкс (≈ 40 000 дахин удаашруулсан)" : ev ? "Бороо газарт хүрэв · " + ev.nT + " детектор өдөөгдөв" : "Детекторын сүлжээ хүлээж байна");
  return {
    goal: "Сансраас ирэх ганц атомын цөм теннисний бөмбөгийн хүчтэй цохилтын энергийг (10²⁰ эВ) авч явж чадна. Агаар мандалд мөргөхдөө тэр <b>тэрбум тэрбум хоёрдогч бөөмийн бороо</b> үүсгэнэ. Борооны гүний муруйгаас <b>X<sub>max</sub></b>, газрын детекторын сүлжээний дохионоос <b>анхдагч бөөмийн энергийг</b> сэргээж, протон ба төмрийн цөмийг ялгана.",
    kit: ["91 усан Черенковын детектор — 1.5 км алхамтай гурвалжин сүлжээ (≈ 180 км²)", "Флуоресценцийн дуран: азотын гэрэлтэлтээр борооны гүний муруй, X_max (±20 г/см²)", "Анхдагч бөөм: протон эсвэл төмрийн цөм, 10¹⁸–10²⁰·⁵ эВ", "Ажиглалтын талбай: далайн түвшнээс 1400 м (875 г/см²)"],
    theory: "Анхдагч бөөм ≈ 20 км өндөрт агаарын цөмтэй мөргөж пионууд төрүүлнэ; π⁰ → 2γ → e⁺e⁻ хосууд … нуранги <b>X<sub>max</sub></b> гүнд дээд хэмжээндээ хүрч (N<sub>max</sub> ≈ 0.7·E/ГэВ бөөм), дараа нь шингэж сулрана.<br>Гүнийг туулсан агаарын зузаанаар хэмжинэ: <b>X = ∫ρ dl</b>, г/см² (босоо чиглэлд далайн түвшинд 1030).<br><b>X<sub>max</sub>(протон) ≈ 725 + 58·(lg E − 18)</b> г/см²; A нуклонтой цөм E/A энергитэй A протон мэт: <b>X<sub>max</sub>(A) = X<sub>max</sub>(p) − 58·lg A</b> (төмөр: −101).<br>Газар дээрх дохио цөмөөс холдох тусам огцом буурна: S(r) ∝ r<sup>−β</sup>. Цөмөөс 1 км дэх дохио <b>S(1000)</b>-аас энергийг тооцно: E ≈ 0.19 ЭэВ × S₃₈<sup>1.03</sup>.<br>Ташуу бороо илүү их агаар туулдаг (X = 875 / cos θ) тул газарт сул хүрнэ.",
    safety: "Борооны бодит үргэлжлэх хугацаа ≈ 100 микросекунд — энд ≈ 4 секунд болгож удаашруулсан; хажуугийн тэлэлтийг 3 дахин өсгөсөн. Цэг бүр олон сая бөөмийг төлөөлнө. Агаар мандлыг изотерм (H = 8 км), Дэлхийг хавтгай гэж авсан; X_max, S(1000)-ийн томьёо ойролцоо. Төмрийн борооны мюоны илүүдлээс энерги ≈ 10 % илүү сэргээгдэнэ.",
    steps: ["Детекторын сүлжээг тойрон нисэж танилц (цэг бүр нэг сав; төвд очиж ойроос хар).", "«Сансрын цацраг оруулах» дарж борооны хөгжлийг ажигла: хаана хамгийн тод вэ?", "«Сэргээж бүртгэх» дарж X_max, өдөөгдсөн детектор, сэргээсэн энергийг хүснэгтэд нэм.", "Энергийг 18.5, 19.5, 20.5 болгож давт: X_max ба өдөөгдсөн детекторын тоо хэрхэн өснө?", "Анхдагчийг төмрийн цөм болгож ижил энергиэр давт.", "Зенитийн өнцгийг 60° болго: дохио яагаад суларна вэ?"],
    params: [
      { k: "lgE", n: "Анхдагч бөөмийн энерги lg E", u: "эВ", min: 18, max: 20.5, step: 0.25, v: 19.5 },
      { k: "zen", n: "Зенитийн өнцөг θ", u: "°", min: 0, max: 60, step: 5, v: 30 },
      { k: "prim", n: "Анхдагч бөөм", opts: [["p", "Протон"], ["fe", "Төмрийн цөм (A = 56)"]], v: "p" },
    ],
    actions: [{ k: "go", n: "Сансрын цацраг оруулах", icon: "zap" }, { k: "rec", n: "Сэргээж бүртгэх", pri: true, icon: "plus" }],
    chart: { x: "lg E сэргээсэн (эВ)", y: "X_max, г/см²", type: "scatter", series: [{ n: "Протон", c: "#38bdf8" }, { n: "Төмрийн цөм", c: "#f97316" }] },
    cols: ["lg E (тохируулсан)", "Анхдагч", "θ, °", "X_max, г/см²", "N_max", "Өдөөгдсөн детектор", "S(1000), VEM", "E сэргээсэн, ЭэВ"],
    reset() { ev = last = null; run = false; pend = false; nRow = 0; spec = {}; sh.col.fill(0); sh.commit(); idle(); prim.material.uniforms.uK.value = 0; mM.show(false); mC.show(false); S.view({ pos: [7.5, 2.6, 12.5], target: [0, 3.9, 0] }, 0); X.act("go", { n: "Сансрын цацраг оруулах", disabled: false }); },
    onParam(k) { X.step(k === "lgE" ? 3 : k === "prim" ? 4 : 5); },
    onAction(k) { if (k === "go") { if (!run) launch(); return; } if (run) { pend = true; X.note("Бороо газарт хүрмэгц бүртгэнэ."); } else record(); },
    tick(dt) {
      if (!run && !ev) return; if (run) tr += dt; const sF = run ? tr * vVis : 1e9, pu = prim.material.uniforms;
      if (run) { const sp = Math.max(sTop - sF, 0); prim.position.copy(core).addScaledVector(ax, sp); pu.uK.value = sF < sTop ? (S.lo ? 0.8 : 0.85) : 0;
        for (let i = 0; i < NSH + NG; i++) { const d = sF - sRev[i], o = i * 3, k = d < 0 ? 0 : 0.45 + 0.9 * Math.exp(-d / (vVis * 0.5)); sh.col[o] = sCol[o] * k; sh.col[o + 1] = sCol[o + 1] * k; sh.col[o + 2] = sCol[o + 2] * k; } sh.commit();
        if (sF >= sTop && !ev.hit) { ev.hit = true; for (let i = 0; i < NTK; i++) if (sig[i] > 0) { const q = clamp(lg(sig[i]) / 3.2, 0.1, 1); td.col.set([0.25 + 0.75 * q, 0.85 - 0.5 * q, 1 - 0.85 * q], i * 3); td.siz[i] = 0.14 + 0.5 * q; } td.commit(); gr.u.uGlow.value.setRGB(GL0[0] * 1.25, GL0[1] * 1.3, GL0[2] * 1.45); mM.show(true); mC.show(true); }
        if (tr > 4.7) { run = false; last = ev; gr.u.uGlow.value.setRGB(GL0[0], GL0[1], GL0[2]); X.act("go", { n: "Сансрын цацраг оруулах", disabled: false }); if (pend) record(); } }
    },
    read() { const th = zen(), E = Math.pow(10, lgE()); return [["Энерги E", fmt.sci(E, 2) + " эВ = " + fmt.num(E * 1.602e-19, 2), "Ж"], ["Ташуу гүн газарт", Math.round(CR.XG / Math.cos(th)), "г/см²"], ["X_max (сүүлийн бороо)", ev ? Math.round(ev.xm) : "—", "г/см²"], ["Оргилын өндөр", ev ? fmt.num(Math.max(ev.hM, 0), 2) : "—", "км"], ["N_max", ev ? fmt.sci(ev.Nmax, 2) : "—"], ["Өдөөгдсөн детектор", ev && !run ? ev.nT : "—"]]; },
    busy: () => run,
    snap: () => ({ n: nRow }), load() { /* бороог хамтрагч бүр өөрөө үүсгэнэ */ },
  };
} };

L.sim("spy", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
