/* surgalt.mn — сансар судлалын хөдөлгүүр «asx»: «Астрофизик» салбарын сүүлийн 9 лаборатори (astrophys-10 … astrophys-18). Kit: lab-sim-spk.js (SGSpace).
   Хууль бүрийг сансрын бодит биет дээр ХЭМЖИЖ гаргана. Бусад хөдөлгүүрийн ижил сэдэвтэй лабаас (asp m09, gax m08, sux m05, exo m03, nex m06, neb m05, emn m06,
   sfx m02, gax m09, sph m08, bhn m02/m05, sun m03, sph m06, bhx m04/m05, sux m03, sfx m07) өөр биет, өөр хэмжигдэхүүн сонгосон:
     m01 — улаан шилжилт: галактикийн 12 бодит бөөгнөрлийн Ca II K шугамаар z, Ia суперновагаар зай → Хаббл–Леметрийн хууль, H₀, орчлонгийн нас
     m02 — цэнхэр шилжилт: SS 433-ын 0.26c хурдтай прецесслэгч тийрэлтийн хөдөлгөөнт Hα шугам → харьцангуйн Доплер, хөндлөн шилжилт, β, өнцгүүд
     m03 — спектроскопи: «Муурын нүд» гаригийн мананцар (NGC 6543) — Кирхгофын хууль, Бальмерын цуваагаар Ридбергийн тогтмол, «небулий»-н нууц
     m04 — гэрлийн хурд: Рёмерийн арга — Иогийн хиртэлтийн хоцрогдлыг Дэлхий–Бархасбадийн зайгаас хамааруулж c-г гаргана
     m05 — гэрлийн гравитацийн хазайлт: 1919 оны 5-р сарын 29-ний нар хиртэлт — Гиадын бодит оддын шилжилт δ ∝ 1/r, 1.75″ (Эйнштейн) ба 0.87″ (Ньютон)
     m06 — харьцангуйн ерөнхий онол: Дэлхийн таталцлын орон дахь атомын цагийн явц — тойрог замын өндрөөр (GPS +38.6 мкс/хоног), ХТО ба ЕХТО-ны хувь
     m07 — цөмийн астрофизик: SN 1987A-ийн нейтриногийн тэсрэлт (Камиоканде-II, IMB, Баксан) → урсгал, нейтрон одны холбоосын энерги, N ∝ M/D²
     m08 — сансрын соронзон орон: пульсарын туйлшралын Фарадейн эргэлт (RM) ба дисперс (DM) → Сүүн замын соронзон орон ⟨B∥⟩ = 1.232·RM/DM
     m09 — сансрын плазм: Хавчны мананцрын соронзон орон дахь релятив электроны эргэлт — Ларморын радиус, синхротрон цацрал ν_c ∝ γ²B, хөрөх хугацаа
   Гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-spk.js. Тоон өгөгдлийн эх сурвалж — горим бүрийн дээр. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const MODES = {};
const lg = Math.log10, CKM = 299792.458;
const gz = (seed) => { const r = SP.rng(seed); return () => SP.gauss(r); };   // суурьтай (seed) хэвийн тархалттай «багажийн шуугиан»
const gd = (x, l, w) => Math.exp(-((x - l) / w) * ((x - l) / w));
const sgn = (v, d) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(d);
const sMat = (S, c, rough = 0.6, metal = 0.15, em = 0.08, side) => new S.T.MeshStandardMaterial({ color: S.col(c), roughness: rough, metalness: metal, emissive: S.col(c).multiplyScalar(em), side: side ?? S.T.FrontSide });
function rod(S, a, b, r, mat) { const T = S.T, va = new T.Vector3(...a), vb = new T.Vector3(...b), d = vb.clone().sub(va), len = d.length() || 1e-6, m = new T.Mesh(new T.CylinderGeometry(r, r, len, 6), mat); m.position.copy(va).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.divideScalar(len)); return m; }
function cardCv(S, html, w, h) { const el = S.card(html), cv = document.createElement("canvas"); cv.width = w * 2; cv.height = h * 2; cv.style.cssText = "width:100%;max-width:" + w + "px;display:block;margin-top:6px;border-radius:6px"; el.append(cv); const c = cv.getContext("2d"); c.scale(2, 2); return { c, el, w, h, head: el.querySelector("h5"), sub: el.querySelector("small") }; }
/* Өөрийн цэгэн спрайт (байрлал, өнгө, хэмжээг кадр бүр шинэчилж болно; kit-ийн S.points-д энэ боломж байхгүй). aS — орчлонгийн нэгжээрх диаметр. */
function sprites(S, n, o = {}) {
  const T = S.T, g = new T.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n), v2 = new T.Vector2();
  g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(col, 3)); g.setAttribute("aS", new T.BufferAttribute(sz, 1));
  const u = { uPx: { value: 900 }, uGain: { value: o.gain ?? 1.8 }, uMin: { value: o.min ?? 4 }, uMax: { value: o.max ?? 48 } };
  const m = new T.Points(g, new T.ShaderMaterial({ uniforms: u, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: o.depthTest !== false,
    vertexShader: "attribute float aS; uniform float uPx; uniform float uMin; uniform float uMax; varying vec3 vC; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(aS * uPx / max(-mv.z, 1e-9), uMin, uMax); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform float uGain; varying vec3 vC; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard; float a = exp(-r2 * 3.2) - 0.04; gl_FragColor = vec4(vC * uGain * a, 1.0);" + SP.GLSL.END + "}" }));
  m.frustumCulled = false; m.renderOrder = o.order ?? 6; (o.parent || S.root).add(m);
  m.onBeforeRender = (r, sc, c) => { const dpr = r.getPixelRatio(); u.uPx.value = r.getDrawingBufferSize(v2).y / (2 * Math.tan((c.fov * D2R) / 2)); u.uMin.value = (o.min ?? 4) * dpr; u.uMax.value = (o.max ?? 48) * dpr; };
  const set = (i, x, y, z, r, gg, b, s) => { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b; sz[i] = s; };
  return { m, pos, col, sz, u, set, up() { g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.aS.needsUpdate = true; S.V.wake(); } };
}
const anchor = (S, k, n, pos, rExt, color = "#e5e7eb", prio = 5, data) => { const b = S.body({ k, n, r: rExt * 0.004, pos, proc: "flat", colors: [color], flat: true, prio, data }); b.rExt = rExt; return b; };
function setLine(line, pts) { const a = line.geometry.attributes.position; for (let i = 0; i < pts.length; i++) a.setXYZ(i, pts[i].x ?? pts[i][0], pts[i].y ?? pts[i][1], pts[i].z ?? pts[i][2]); a.needsUpdate = true; }
function linfit(pts) { const n = pts.length; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; } const d = n * sxx - sx * sx; if (n < 2 || Math.abs(d) < 1e-30) return null; const k = (n * sxy - sx * sy) / d; return { k, b: (sy - k * sx) / n }; }

/* ======================= m01 — Улаан шилжилт: Хаббл–Леметрийн хууль =======================
   Бөөгнөрлийн байрлал ба дундаж улаан шилжилт: NED / Struble & Rood (1999, ApJS 125, 35) — ойролцоо, нар төвт утга.
   Зай: бөөгнөрөл бүрд «дэлбэрсэн» Ia суперновагийн оргил хэмжээг H₀ = 70 км/с/Мпк, q₀ = −0.55 загвараас ±0.12 хэмжээний бодит тархалттайгаар
   үүсгэсэн (ЗАГВАР өгөгдөл — safety-д бичсэн). M(Ia) = −19.3. Ca II K 3933.66 Å, H 3968.47 Å. */
const CLU = [["virgo", "Охины бөөгнөрөл (Virgo)", 12.45, 12.7, 0.0038], ["fornax", "Зуухны бөөгнөрөл (Fornax)", 3.64, -35.5, 0.0046], ["cen", "Кентаврын бөөгнөрөл (A3526)", 12.81, -41.3, 0.0114],
  ["hya", "Усан могойн бөөгнөрөл (A1060)", 10.61, -27.5, 0.0126], ["per", "Персейн бөөгнөрөл (A426)", 3.33, 41.5, 0.0179], ["leo", "Арслангийн бөөгнөрөл (A1367)", 11.74, 19.8, 0.022],
  ["coma", "Вероникийн үсний бөөгнөрөл (Coma)", 12.99, 27.98, 0.0231], ["a2199", "Абелл 2199", 16.48, 39.55, 0.0302], ["her", "Геркулесийн бөөгнөрөл (A2151)", 16.08, 17.7, 0.0366],
  ["a1795", "Абелл 1795", 13.81, 26.6, 0.0625], ["crb", "Умард титмийн бөөгнөрөл (A2065)", 15.375, 27.7, 0.0726], ["a2142", "Абелл 2142", 15.97, 27.23, 0.0909]];
MODES.m01 = { title: "Улаан шилжилт", scene: { unit: 3.0857e22, sky: { stars: false, mw: 0 }, clock: { rate: 0, show: false }, fly: { k: 0.8 }, seed: 11 }, make(S, X) {
  const T = S.T, gs = gz(1101), rnd = SP.rng(1102), g1 = () => SP.gauss(rnd), H0M = 70, DH = CKM / H0M, MSN = -19.3, LK = 3933.66, LH = 3968.47, W0 = 3880, W1 = 4420;
  S.V.scene.background = new T.Color(0x000000);
  const uni = new T.Group(); S.root.add(uni);
  const NG = S.lo ? 46 : 80, NF = S.lo ? 900 : 2600, sp = sprites(S, CLU.length * (NG + 2) + NF, { parent: uni, gain: S.lo ? 1.7 : 2.0, min: 2, max: 64 });
  const mw = S.body({ k: "mw", n: "Сүүн зам (бид)", r: 0.0005, proc: "flat", colors: ["#cfe0ff"], flat: true, prio: 9 }); mw.rExt = 0.02;
  S.galaxy({ type: "spiral", r: 0.016, n: S.lo ? 2500 : 7000, seed: 5, tilt: [60, 20] });
  let pi = 0;
  const cl = CLU.map((q, i) => {
    const d = SP.eq2three(q[2] * 15 * D2R, q[3] * D2R), z = q[4], dc = DH * (z - 0.225 * z * z), dl = dc * (1 + z), dir = new T.Vector3(d[0], d[1], d[2]).normalize(), base = dir.clone().multiplyScalar(dc);
    const b = anchor(S, q[0], q[1], [base.x, base.y, base.z], 2.4, "#ffd9a0", 5);
    sp.set(pi++, base.x, base.y, base.z, 0.34, 0.24, 0.13, 9);
    for (let j = 0; j < NG; j++) { const s = j ? 1.5 : 0, blue = rnd() < 0.22, k = 0.55 + 0.45 * rnd(); sp.set(pi++, base.x + g1() * s, base.y + g1() * s, base.z + g1() * s, (blue ? 0.7 : 1) * k, (blue ? 0.82 : 0.8) * k, (blue ? 1 : 0.56) * k, j ? 0.12 + 0.3 * rnd() * rnd() : 0.6); }
    const sn = base.clone().add(new T.Vector3(1.1, 0.6, 0.5)); sp.set(pi++, sn.x, sn.y, sn.z, 0.75, 0.9, 1.5, 0.22);
    const ar = S.arrow(base, base.clone().addScaledVector(dir, 1), { color: "#f87171", width: 1.5, head: 4 }); ar.obj.visible = false;
    return { q, z, dc, dl, dir, base, b, sn, ar, m: MSN + 5 * lg(dl * 1e5) + 0.12 * g1(), nz: Array.from({ length: 270 }, () => 0.022 * g1()), done: null };
  });
  for (let j = 0; j < NF; j++) { const r = 560 * Math.cbrt(rnd()), ct = 2 * rnd() - 1, st = Math.sqrt(1 - ct * ct), ph = TAU * rnd(), k = 0.06 + 0.16 * rnd(); sp.set(pi++, r * st * Math.cos(ph), r * ct, r * st * Math.sin(ph), k, k * 0.86, k * 0.7, 0.12); }
  sp.up();
  const ln = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7dd3fc", opacity: 0.55 }); ln.frustumCulled = false;
  const cen = new T.Vector3(); for (const q of cl) cen.addScaledVector(q.base, 1 / cl.length); const vdir = new T.Vector3().crossVectors(cen, new T.Vector3(0, 1, 0)).normalize(), rdn = new T.Vector3().crossVectors(vdir, cen).normalize(), rt = new T.Vector3();
  for (const r of [100, 200, 300, 400]) { S.circle(r, { normal: [vdir.x, vdir.y, vdir.z], color: "#475569", opacity: 0.45, n: 180, parent: uni }); const p = rdn.clone().multiplyScalar(-r); S.mark(() => rt.copy(p).multiplyScalar(a), r + " Мпк", { color: "#64748b" }); }
  const cN = cen.clone().normalize().multiplyScalar(170), home = () => S.frame({ center: [cN.x, cN.y, cN.z], w: 900, h: 650, dir: [vdir.x, 0.22, vdir.z] }, 0);
  const snW = new T.Vector3(), tmp = new T.Vector3(), snMark = S.mark(() => snW, "Ia супернова", { color: "#bfdbfe" });
  const cv = cardCv(S, "<h5>Спектр</h5><small>ногоон — лабораторийн K₀, H₀ шугам · цагаан — курсор</small>", 260, 112);
  let cur = cl[0], a = 1, anim = null, lastKey = "";
  const specAt = (lam, z) => { const r = lam / (1 + z); return (0.6 + 0.4 / (1 + Math.exp(-(r - 4000) / 22))) * (1 - 0.58 * gd(r, LK, 6.5)) * (1 - 0.5 * gd(r, LH, 6.5)) * (1 - 0.12 * gd(r, 4101.7, 5)) * (1 - 0.1 * gd(r, 4226.7, 4)) * (1 - 0.2 * gd(r, 4304.4, 9)); };
  function draw() {
    const key = cur.q[0] + "|" + X.p.cur; if (key === lastKey) return; lastKey = key; const c = cv.c, w = cv.w, h = cv.h, xo = (l) => ((l - W0) / (W1 - W0)) * w, yo = (v) => 94 - 58 * clamp(v, 0, 1.15);
    c.fillStyle = "#05070c"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i++) { const v = clamp(specAt(W0 + (i / w) * (W1 - W0), cur.z) + cur.nz[i], 0, 1); c.fillStyle = "rgb(" + Math.round(120 * v) + "," + Math.round(110 * v) + "," + Math.round(255 * v) + ")"; c.fillRect(i, 0, 1.2, 20); }
    c.fillStyle = "#4ade80"; c.font = "9px sans-serif"; c.textAlign = "center"; for (const [l, n] of [[LK, "K₀"], [LH, "H₀"]]) { c.fillRect(xo(l) - 0.75, 20, 1.5, 8); c.fillText(n, xo(l) + (n === "K₀" ? -6 : 7), 36); }
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.1; c.beginPath(); for (let i = 0; i < w; i++) { const y = yo(specAt(W0 + (i / w) * (W1 - W0), cur.z) + cur.nz[i]); if (i) c.lineTo(i, y); else c.moveTo(i, y); } c.stroke();
    const xc = xo(+X.p.cur); c.strokeStyle = "#ffffff"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(xc, 0); c.lineTo(xc, 96); c.stroke();
    c.fillStyle = "#94a3b8"; c.font = "10px sans-serif"; for (let l = 3900; l <= 4400; l += 100) { c.fillRect(xo(l), 96, 1, 4); c.fillText(l + " Å", clamp(xo(l), 16, w - 18), 110); }
    cv.head.textContent = "Спектр: " + cur.q[1];
  }
  function place() {
    uni.scale.setScalar(a); for (const q of cl) { q.b.pos.copy(q.base).multiplyScalar(a); if (q.ar.obj.visible) q.ar.set(q.b.pos, tmp.copy(q.b.pos).addScaledVector(q.dir, (q.done || 0) / 250)); }
    snW.copy(cur.sn).multiplyScalar(a); setLine(ln, [[0, 0, 0], cur.b.pos]); S.V.wake();
  }
  function pickCl(k, go) { cur = cl.find((q) => q.q[0] === k) || cl[0]; place(); lastKey = ""; draw(); if (go) S.goto(cur.b, { sec: 1.3 }); }
  function conclude() {
    const d = cl.filter((q) => q.done != null); if (d.length < 5) return; let sxy = 0, sxx = 0; for (const q of d) { sxy += q.dm * q.done; sxx += q.dm * q.dm; } const H = sxy / sxx; X.step(4);
    X.result("<b>" + d.length + " бөөгнөрлийн хэмжилтээр: H₀ = " + H.toFixed(1) + " км/с/Мпк</b> (графикийн шулууны налуу). Хурд зайтай <b>шууд пропорциональ</b> — v = H₀·d: хоёр дахин хол галактик хоёр дахин хурдан холдоно. Энэ нь галактикууд «биднээс зугтаж» байгаа бус, <b>орон зай өөрөө жигд тэлж</b> байгаагийн шинж («Тэлэлтийг үзүүлэх»-ээр шалга: аль ч галактикаас харсан бусад нь мөн ингэж холдоно).<br>Хабблын хугацаа 1/H₀ = 977.8 / " + H.toFixed(1) + " = <b>" + (977.8 / H).toFixed(1) + " тэрбум жил</b> — орчлонгийн насны барагцаа (орчин үеийн утга 13.8 тэрбум жил). Орчин үеийн хэмжилт: 67.4 (Планк, CMB) ба 73 (цефеид + Ia супернова) — энэ зөрүүг «Хабблын зөрчил» гэдэг.<br>Ойрын Охины бөөгнөрөл шулуунаас харьцангуй их хазайж болно: ойрын галактикийн өөрийн хөдөлгөөн (хэдэн зуун км/с) тэлэлтийн хурдтай нь дүйцдэг.");
  }
  return {
    goal: "Алсын галактикийн спектрийн шугам улаан тал руу шилждэг — <b>улаан шилжилт z</b>. Галактикийн 12 бодит бөөгнөрлийн спектрт кальцийн K шугамын шилжилтийг хэмжиж холдох хурдыг, бөөгнөрөлд дэлбэрсэн Ia суперновагийн тодролоор зайг олно. Хурд–зайн графикаас <b>Хаббл–Леметрийн хууль v = H₀·d</b>-г гаргаж, H₀ ба орчлонгийн насыг тооцно.",
    kit: ["Орон нутгийн орчлонгийн 3D зураглал: галактикийн 12 бөөгнөрөл бодит чиглэл, зайдаа (1 нэгж = 1 Мпк)", "Спектрограф (3 880–4 420 Å), лабораторийн Ca II K, H лавлах шугам", "Долгионы уртын курсор, автомат төвлөрүүлэгч", "Фотометр: Ia суперновагийн оргил тодрол m", "Хурдны сум, тэлэлтийн хөдөлгөөнт үзүүлэн"],
    theory: "<b>Улаан шилжилт:</b> z = (λ<sub>ажиглагдсан</sub> − λ₀) / λ₀. Бага z-д холдох хурд v ≈ c·z (c = 299 792 км/с).<br>Галактикийн спектрт ионжсон кальцийн <b>K (3933.7 Å)</b> ба <b>H (3968.5 Å)</b> шингээлтийн хос шугам хамгийн гүн; хосын зүүн тал нь K.<br><b>Зай:</b> Ia төрлийн супернова бүгд бараг ижил оргил гэрэлтэлттэй (M ≈ −19.3) «стандарт лаа». Харагдах хэмжээ m-ээс: m − M = 5·lg(d / 10 пк) → d = 10<sup>(m − M + 5)/5</sup> пк.<br><b>Хаббл–Леметрийн хууль (1927–1929):</b> v = H₀·d. H₀-ийн нэгж км/с/Мпк; 1/H₀ = 977.8 / H₀ тэрбум жил — орчлон тогтмол хурдаар тэлсэн бол бүх галактик нэг цэгт байсан цаг хүртэлх хугацаа.<br>Тэлэлтэд төв байхгүй: зай бүр ижил харьцаагаар өсдөг тул аль ч ажиглагчид v ∝ d харагдана.",
    safety: "Бөөгнөрлийн чиглэл, улаан шилжилт бодит (ойролцоо, каталогийн утга); саарал цагираг — Сүүн замаас 100, 200, 300, 400 Мпк. <b>Ia суперновагийн хэмжээ нь загвар өгөгдөл</b>: H₀ = 70 км/с/Мпк-ээр тооцож, жинхэнэ суперновагийн ±0.12 хэмжээний тархалтыг нэмсэн. Галактик, бөөгнөрлийн хэмжээг ≈ 2–3 дахин томруулж, бөөгнөрөл бүрд 46–80 галактик үзүүлэв; дэвсгэрийн галактикууд санамсаргүй. v = c·z нь z ≲ 0.1-д хүчинтэй ойролцоолол; тэлэлтийн үзүүлэнд таталцлаар холбогдсон бөөгнөрөл дотроо тэлдэггүйг хялбарчилсан.",
    steps: ["Бөөгнөрөл сонго — камер тийш ниснэ. Спектрт хос гүн шугам (K, H) ногоон лавлах шугамаас баруун тийш шилжсэнийг ажигла.", "Курсорыг K шугамын (хосын зүүн тал) ёроолд тавь эсвэл «Автомат төвлөрүүлэх»-ийг дар.", "«Хэмжилтийг бүртгэх» — z, v = c·z, суперновагийн m-ээс зай d хүснэгтэд бичигдэнэ.", "Ойр, дунд, хол 5-аас доошгүй бөөгнөрөлд давт. График шулуун болж байна уу?", "Дүгнэлтээс H₀ ба Хабблын хугацааг унш. «Тэлэлтийг үзүүлэх»-ээр орон зайн жигд тэлэлтийг ажигла."],
    params: [
      { k: "cl", n: "Бөөгнөрөл", opts: CLU.map((q) => [q[0], q[1]]), v: "virgo" },
      { k: "cur", n: "Курсор λ", u: "Å", min: 3900, max: 4400, step: 0.5, v: 3948.5 },
      { k: "arr", n: "Хэмжсэн хурдны сум", bool: true, v: true },
    ],
    actions: [{ k: "find", n: "Автомат төвлөрүүлэх", icon: "eye" }, { k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "exp", n: "Тэлэлтийг үзүүлэх", icon: "play" }, { k: "home", n: "Ерөнхий зураглал", icon: "reset" }],
    chart: { x: "Зай d, Мпк", y: "Холдох хурд v = c·z, км/с", type: "scatter", fit: true, series: [{ n: "Бөөгнөрөл", c: "#dc2626" }] },
    cols: ["Бөөгнөрөл", "λ(K), Å", "z", "v = c·z, км/с", "m (Ia)", "d, Мпк", "v / d"],
    reset() { for (const q of cl) { q.done = null; q.ar.obj.visible = false; } a = 1; anim = null; pickCl(X.p.cl, false); home(); },
    onParam(k, v) { if (k === "cl") { pickCl(v, true); X.step(0); } else if (k === "arr") { for (const q of cl) q.ar.obj.visible = !!v && q.done != null; place(); } else draw(); },
    onAction(k) {
      if (k === "home") { S.goHome(); return; }
      if (k === "exp") { anim = { t: 0 }; S.goHome(); return; }
      const lamK = LK * (1 + cur.z);
      if (k === "find") { X.setParam("cur", Math.round((lamK + 0.3 * gs()) * 2) / 2); draw(); X.step(1); return; }
      const lam = +X.p.cur;
      if (Math.abs(lam - LH * (1 + cur.z)) < 4) { X.note("Курсор H шугам (хосын баруун тал) дээр байна. K шугам нь хосын ЗҮҮН тал."); return; }
      if (Math.abs(lam - lamK) > 5) { X.note("Курсор K шугамын ёроолд биш байна. Хос гүн шугамын зүүн талынх руу зөө эсвэл «Автомат төвлөрүүлэх»-ийг дар."); return; }
      const z = lam / LK - 1, v = CKM * z, d = Math.pow(10, (cur.m - MSN + 5) / 5) / 1e6;
      X.row([cur.q[1], lam.toFixed(1), z.toFixed(4), Math.round(v), cur.m.toFixed(2), +d.toFixed(1), +(v / d).toFixed(1)]); X.plot(0, +d.toFixed(1), Math.round(v));
      cur.done = v; cur.dm = d; cur.ar.obj.visible = !!X.p.arr; place(); X.step(2); if (cl.filter((q) => q.done != null).length >= 3) X.step(3); conclude();
    },
    tick(dt) { draw(); if (anim) { anim.t += dt; const u = clamp(anim.t / 5, 0, 1); a = 0.45 + 0.55 * u * u * (3 - 2 * u); if (u >= 1) { a = 1; anim = null; } place(); } },
    read() { const lam = +X.p.cur, z = lam / LK - 1, d = Math.pow(10, (cur.m - MSN + 5) / 5) / 1e6; return [["Бөөгнөрөл", cur.q[1]], ["Курсор λ", lam.toFixed(1), "Å"], ["z (курсор K дээр бол)", z.toFixed(4)], ["v = c·z", fmt.num(Math.round(CKM * z), 5), "км/с"], ["Ia супернова m", cur.m.toFixed(2)], ["Зай d", d.toFixed(1), "Мпк"], ["Масштабын үржигдэхүүн a", a.toFixed(2)]]; },
    busy: () => !!anim,
    snap: () => ({ k: cur.q[0] }), load() {},
  };
} };

/* ======================= m02 — Цэнхэр шилжилт: SS 433-ын релятив тийрэлтэт урсгал =======================
   Кинематик загвар (Margon 1984, ARA&A 22, 507; Eikenberry et al. 2001, ApJ 561, 1027): β = 0.2647, конусын хагас өнцөг θ = 20.92°, тэнхлэгийн хазайлт i = 78.05°,
   прецессийн үе 162.375 хоног; зай ≈ 5.5 кпк; хосын үе 13.08 хоног. z± = γ(1 ± β·(sin θ sin i cos φ + cos θ cos i)) − 1. Одны радиус, тойрог зам — ойролцоо. */
MODES.m02 = { title: "Цэнхэр шилжилт", scene: { unit: C.AU, sky: { mw: 0.5 }, clock: { rate: 0, show: true }, bloom: 0.7, ambient: 0.03 }, make(S, X) {
  const T = S.T, gs = gz(1201), PP = 162.375, TH = 20.92 * D2R, HA = 6562.8, VC = 173.1446, SPAN = 420, N = S.lo ? 200 : 360;
  const star = S.star({ k: "ss433", n: "SS 433 (хос од)", r: 0.13, temp: 8500, corona: false, gain: 0.9, spots: 0.05 }); star.rExt = 0.4;
  const disk = S.disk({ in: 0.012, out: 0.1, hot: "#ffffff", cool: "#ffb070", gain: 1.6 }), dglow = S.glow([0, 0, 0], { size: 0.16, color: "#bcd4ff", k: 0.8 });
  const sp = sprites(S, 2 * N, { gain: S.lo ? 1.5 : 1.9, min: 3, max: 26 });
  const lA = S.line(Array.from({ length: N }, () => [0, 0, 0]), { color: "#93c5fd", opacity: 0.4 }), lB = S.line(Array.from({ length: N }, () => [0, 0, 0]), { color: "#fca5a5", opacity: 0.4 }); lA.frustumCulled = lB.frustumCulled = false;
  S.line([[-21000, 0, 0], [21000, 0, 0]], { color: "#64748b", opacity: 0.35 });
  for (const s of [-1, 1]) S.circle(16000 * Math.tan(TH), { normal: [1, 0, 0], center: [s * 16000, 0, 0], color: "#64748b", opacity: 0.3 });
  const ob = new T.Vector3(), tip = new T.Vector3(), nv = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
  const earthA = S.arrow([0, 0, 0], [1, 0, 0], { color: "#fbbf24", width: 70 }); S.mark(() => tip, "Дэлхий рүү (5.5 кпк)", { color: "#fde68a" });
  S.mark(() => nv.set(15000, 16000 * Math.tan(TH) + 600, 0), "прецессийн конус (20.9°)", { color: "#94a3b8" });
  const cv = cardCv(S, "<h5>SS 433-ын спектр</h5><small>Hα₀ = 6562.8 Å хөдөлгөөнгүй · Hα− ба Hα+ — хоёр тийрэлтийн шугам</small>", 260, 100);
  let t = 0, rate = 5, auto = null, obs = [], drawT = 1, zA = 0, zB = 0, mu = 0, gam = 1;
  const nAt = (te, out) => { const ph = (TAU * te) / PP; return out.set(Math.cos(TH), Math.sin(TH) * Math.sin(ph), Math.sin(TH) * Math.cos(ph)); };   // тэнхлэг = X; e1 = Z (ажиглагчийн тал)
  function kin() { const b = +X.p.beta, i = +X.p.inc * D2R; ob.set(Math.cos(i), 0, Math.sin(i)); gam = X.p.rel ? 1 / Math.sqrt(1 - b * b) : 1; mu = nAt(t, nv).dot(ob); zA = gam * (1 - b * mu) - 1; zB = gam * (1 + b * mu) - 1; }
  function update() {
    kin(); const b = +X.p.beta, v = b * VC, fr = ((t / (SPAN / N)) % 1 + 1) % 1; tip.copy(ob).multiplyScalar(9000); earthA.set([0, 0, 0], tip);
    for (let j = 0; j < N; j++) {
      const age = ((j + fr) / N) * SPAN, n = nAt(t - age, nv), m = n.dot(ob), d = v * age, za = gam * (1 - b * m) - 1, zb = gam * (1 + b * m) - 1, f = (0.25 + 0.75 * Math.exp(-age / 150)) * (j === 0 ? fr : 1), s = 70 + age * 1.1;
      for (let q = 0; q < 2; q++) { const z = q ? zb : za, k = clamp(Math.abs(z) / 0.1, 0, 1), sg = q ? -1 : 1;
        sp.set(q * N + j, sg * n.x * d, sg * n.y * d, sg * n.z * d, f * (z < 0 ? 1 - 0.6 * k : 1), f * (1 - 0.45 * k), f * (z < 0 ? 1 : 1 - 0.65 * k), s);
        (q ? lB : lA).geometry.attributes.position.setXYZ(j, sg * n.x * d, sg * n.y * d, sg * n.z * d); }
    }
    sp.up(); lA.geometry.attributes.position.needsUpdate = lB.geometry.attributes.position.needsUpdate = true;
    const pb = (TAU * t) / 13.082; star.pos.set(0.11 * Math.cos(pb), 0, 0.11 * Math.sin(pb)); disk.g.position.set(-0.23 * Math.cos(pb), 0, -0.23 * Math.sin(pb)); dglow.position.copy(disk.g.position); disk.g.quaternion.setFromUnitVectors(Y, nAt(t, nv)); star.spin(pb);
  }
  function draw() {
    const c = cv.c, w = cv.w, h = cv.h, A0 = 5700, A1 = 8000, xo = (l) => ((l - A0) / (A1 - A0)) * w, la = HA * (1 + zA), lb = HA * (1 + zB), rn = SP.rng(77 + Math.floor(t * 3));
    c.fillStyle = "#05070c"; c.fillRect(0, 0, w, h); c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.1; c.beginPath();
    for (let i = 0; i < w; i++) { const l = A0 + (i / w) * (A1 - A0), v = 0.1 + 0.9 * gd(l, HA, 14) + 0.1 * gd(l, 5875.6, 12) + 0.08 * gd(l, 6678, 12) + 0.08 * gd(l, 7065, 12) + 0.42 * gd(l, la, 26) + 0.34 * gd(l, lb, 26) + 0.02 * (rn() - 0.5), y = 78 - 62 * clamp(v, 0, 1.05); if (i) c.lineTo(i, y); else c.moveTo(i, y); }
    c.stroke(); c.font = "10px sans-serif"; c.textAlign = "center";
    c.fillStyle = "#4ade80"; c.fillText("Hα₀", xo(HA), 10); c.fillStyle = "#93c5fd"; c.fillText("Hα−", clamp(xo(la), 12, w - 12), 44); c.fillStyle = "#fca5a5"; c.fillText("Hα+", clamp(xo(lb), 12, w - 12), 54);
    c.fillStyle = "#94a3b8"; for (let l = 6000; l <= 8000; l += 500) { c.fillRect(xo(l), 82, 1, 4); c.fillText(l + " Å", clamp(xo(l), 16, w - 18), 96); }
  }
  function take() {
    kin(); const la = HA * (1 + zA) + 2 * gs(), lb = HA * (1 + zB) + 2 * gs(), za = la / HA - 1, zb = lb / HA - 1;
    X.row([t.toFixed(1), la.toFixed(0), lb.toFixed(0), sgn(za, 4), sgn(zb, 4), sgn((za + zb) / 2, 4)]); X.plot(0, +t.toFixed(1), +za.toFixed(4)); X.plot(1, +t.toFixed(1), +zb.toFixed(4)); obs.push([t, za, zb]); X.step(1);
    if (obs.length >= 4) X.step(2); if (obs.length < 8 || obs[obs.length - 1][0] - obs[0][0] < 100) return;
    let z0 = 0, dmx = -9, dmn = 9; for (const o of obs) { z0 += (o[1] + o[2]) / 2 / obs.length; const d = (o[2] - o[1]) / 2; dmx = Math.max(dmx, d); dmn = Math.min(dmn, d); } X.step(3); X.step(4);
    if (z0 < 0.004) { X.result("<b>Хоёр шугамын дундаж шилжилт z₀ = " + sgn(z0, 4) + " ≈ 0.</b> Сонгодог (харьцангуйн бус) Доплерийн томьёонд хоёр эсрэг тийрэлтийн шилжилт яг тэгш хэмтэй тул дундаж нь тэг. Бодит SS 433-д дундаж нь +0.037 — «Харьцангуйн онол»-ыг асааж дахин хэмжээд ялгааг хар."); return; }
    const g = 1 + z0, be = Math.sqrt(1 - 1 / (g * g)), A = (dmx + dmn) / 2 / (g * be), Bq = (dmx - dmn) / 2 / (g * be), a1 = Math.acos(clamp(A - Bq, -1, 1)), a2 = Math.acos(clamp(A + Bq, -1, 1));
    X.result("<b>" + obs.length + " спектрээс:</b> хоёр шугамын дундаж шилжилт z₀ = " + sgn(z0, 4) + " — тийрэлт харааны шугамд перпендикуляр болох агшинд ч (хоёр муруй огтлолцох цэг) шугам <b>улаан</b> тал руу шилжсэн хэвээр. Энэ бол <b>хөндлөн Доплерийн шилжилт</b> — хөдөлж буй эх үүсвэрийн цаг γ дахин удаан явдгийн шууд баталгаа.<br>γ = 1 + z₀ = " + g.toFixed(4) + " → <b>β = v/c = " + be.toFixed(3) + "</b> (" + fmt.num(Math.round(be * CKM / 100) * 100, 4) + " км/с; SS 433-ын бодит утга 0.26). Хэлбэлзлийн далайцаас: конусын хагас өнцөг θ ≈ " + (((a1 - a2) / 2) * R2D).toFixed(1) + "°, тэнхлэгийн хазайлт i ≈ " + (((a1 + a2) / 2) * R2D).toFixed(1) + "°.<br>Ойртож буй тийрэлтийн <b>цэнхэр шилжилт</b> хамгийн ихдээ z = " + sgn(Math.min(...obs.map((o) => Math.min(o[1], o[2]))), 3) + " — сонгодог томьёогоор хүлээгдэх утгаас бага, учир нь цагийн удаашрал шугам бүрийг улаан тал руу түлхдэг.");
  }
  S.clock.text = () => "t = " + t.toFixed(1) + " хоног · прецессийн фаз " + ((((t / PP) % 1) + 1) % 1).toFixed(2);
  return {
    goal: "Бүргэд ордын <b>SS 433</b> хос одны хар нүх (эсвэл нейтрон од) хоёр эсрэг тийш <b>гэрлийн хурдны 26 %</b>-иар хий цацдаг; тийрэлтийн тэнхлэг 162 хоногийн үетэй прецесслэнэ. Спектрийн хөдөлгөөнт Hα хоёр шугамыг хэмжиж, ойртож буй тийрэлтийн <b>цэнхэр шилжилт</b>, холдож буйн улаан шилжилтийг мөшгинө. Хоёрын дунджаас <b>харьцангуйн цагийн удаашрал</b>-ыг илрүүлж β, γ-г олно.",
    kit: ["SS 433: А ангийн аварга од + аккрецийн диск (бодит масштаб, 1 нэгж = 1 а.н.)", "Прецесслэгч хоёр тийрэлт — 420 хоногт гарсан хийн бөөмс (өнгө = Доплерийн шилжилт)", "Спектрограф 5 700–8 000 Å, Hα лавлах шугам", "Дэлхий рүү чиглэсэн харааны шугам (шар сум)", "Цагийн хурд, тийрэлтийн хурд β, харах өнцөг i"],
    theory: "<b>Харьцангуйн Доплерийн томьёо:</b> 1 + z = γ·(1 − β·cos ψ), энд ψ — хурдны вектор ба ажиглагч руу чиглэл хоёрын өнцөг, γ = 1/√(1 − β²). ψ &lt; 90° (ойртох) үед z &lt; 0 — <b>цэнхэр шилжилт</b>.<br>Хоёр эсрэг тийрэлт: z<sub>∓</sub> = γ(1 ∓ β·cos ψ) − 1. Нийлбэрийн хагас: <b>(z₊ + z₋)/2 = γ − 1</b> — чиглэлээс үл хамаарна. Сонгодог физикт энэ нь тэг байх ёстой; бодит хэмжилтэд +0.037 → γ = 1.037 → β = 0.26.<br>Прецесс: cos ψ = cos θ·cos i + sin θ·sin i·cos φ, φ = 2πt / 162.4 хоног. θ = 20.9° — конусын хагас өнцөг, i = 78° — тэнхлэг ба харааны шугамын өнцөг.<br>Hα₀ = 6562.8 Å: цэнхэр шугам 5 830 Å хүртэл, улаан нь 7 780 Å хүртэл «аялна» — 1978 онд нээгдэхдээ одон орон судлаачдыг гайхшируулсан.",
    safety: "Од, диск, тийрэлтийн урт бодит масштабтай (төв хэсэг рүү нисэж үзнэ үү); одны радиус, тойрог замын хэмжээ ойролцоо. Тийрэлтийн 6.3 хоногийн нутаци, хосын тойрог замын хурд (±100 км/с орчим)-ыг тооцоогүй. Бөөмсийг тод харагдуулахын тулд томруулсан; бодитоор хий хэдхэн хоног л Hα-д гэрэлтдэг. Спектрографийн алдаа ±2 Å.",
    steps: ["Тийрэлтийн мушгиаг ажигла: бөөм бүр шулуун нисдэг, мушгиа нь тэнхлэгийн прецессээс үүснэ. Өнгө — Дэлхийгээс харагдах шилжилт.", "«Спектр бүртгэх»-ээр Hα−, Hα+ шугамын байрлалыг хэмж.", "Цаг урсгаж давт эсвэл «170 хоног ажиглах»-ыг дар — графикт хоёр синусоид гарна.", "Хоёр муруй огтлолцох цэгт z тэг биш, эерэг байгааг анзаар (хөндлөн Доплер).", "Дүгнэлтээс γ, β, өнцгүүдийг унш. «Харьцангуйн онол»-ыг унтрааж, эсвэл β, i-г өөрчилж дахин хэмж."],
    params: [
      { k: "speed", n: "Цагийн хурд", opts: [[5, "5 хоног/с"], [1, "1 хоног/с"], [20, "20 хоног/с"], [0, "Зогсоох"]], v: 5 },
      { k: "beta", n: "Тийрэлтийн хурд β = v/c", min: 0.05, max: 0.6, step: 0.005, v: 0.265 },
      { k: "inc", n: "Тэнхлэг ба харааны шугамын өнцөг i", u: "°", min: 0, max: 90, step: 1, v: 78 },
      { k: "rel", n: "Харьцангуйн онол (цагийн удаашрал)", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Спектр бүртгэх", pri: true, icon: "plus" }, { k: "auto", n: "170 хоног ажиглах", icon: "play" }],
    chart: { x: "Хугацаа t, хоног", y: "Шилжилт z", type: "scatter", lines: [{ y: 0, n: "z = 0", c: "#64748b" }], series: [{ n: "Hα− (нэг дэх тийрэлт)", c: "#2563eb" }, { n: "Hα+ (эсрэг тийрэлт)", c: "#dc2626" }] },
    cols: ["t, хоног", "λ(Hα−), Å", "λ(Hα+), Å", "z₋", "z₊", "(z₋ + z₊)/2"],
    reset() { t = 0; obs = []; auto = null; rate = +X.p.speed; update(); draw(); S.frame({ center: [0, 0, 0], w: 44000, h: 21000, dir: [0.12, 0.28, 1] }, 0); },
    onParam(k, v) { if (k === "speed") { rate = +v; } else { obs = []; X.step(0); } update(); draw(); },
    onAction(k) { if (k === "auto") { auto = { left: 22, next: t }; return; } take(); },
    tick(dt) {
      let rem = dt * (auto ? 26 : rate); while (rem > 1e-9) { const st = auto ? Math.min(rem, Math.max(auto.next - t, 1e-6)) : rem; t += st; rem -= st; if (auto && t >= auto.next - 1e-9) { take(); auto.next += 8.1; if (--auto.left <= 0) { auto = null; break; } } }
      if (rate || auto || dt === 0) update(); drawT += dt; if (drawT > 0.12) { drawT = 0; draw(); }
    },
    read() { kin(); return [["Прецессийн фаз", ((((t / PP) % 1) + 1) % 1).toFixed(3)], ["cos ψ (1-р тийрэлт)", sgn(mu, 3)], ["z₋", sgn(zA, 4)], ["z₊", sgn(zB, 4)], ["λ(Hα−)", (HA * (1 + zA)).toFixed(0), "Å"], ["γ", gam.toFixed(4)]]; },
    busy: () => !!auto,
    snap: () => ({ t }), load(s) { if (Number.isFinite(s.t)) { t = s.t; update(); } },
  };
} };

/* ======================= m03 — Спектроскопи: «Муурын нүд» мананцар NGC 6543 =======================
   Шугамын долгионы урт (агаарт): NIST Atomic Spectra Database. Харьцангуй эрчим (Hβ = 100) — NGC 6543-ын онцлог ойролцоо утга (Hyung et al. 2000, MNRAS 318, 77-тай
   нийцэх түвшин). Зай ≈ 3 300 г.ж. (Reed et al. 1999), дотоод бүрхүүлийн радиус ≈ 0.2 г.ж., төвийн од ≈ 80 000 K. R_H = 1.09678×10⁷ м⁻¹; агаар → вакуум: ×1.000279. */
const PNL = [[3727.4, "[O II]", 18, "хүчилтөрөгч O⁺ (хориотой шугам)"], [3868.8, "[Ne III]", 55, "неон Ne²⁺ (хориотой шугам)"], [3970.07, "Hε", 16, "устөрөгч"], [4101.74, "Hδ", 26, "устөрөгч"], [4340.47, "Hγ", 47, "устөрөгч"],
  [4861.33, "Hβ", 100, "устөрөгч"], [4958.91, "[O III]", 230, "хүчилтөрөгч O²⁺ — «небулий»"], [5006.84, "[O III]", 690, "хүчилтөрөгч O²⁺ — «небулий»"], [5875.6, "He I", 16, "гели"],
  [6548.05, "[N II]", 22, "азот N⁺ (хориотой шугам)"], [6562.8, "Hα", 286, "устөрөгч"], [6583.45, "[N II]", 66, "азот N⁺ (хориотой шугам)"], [6678.2, "He I", 4.5, "гели"]];
function wlRGB(w) {   // долгионы урт (нм) → ойролцоо өнгө (Bruton-ы алгоритм)
  let r = 0, g = 0, b = 0; if (w < 380) return [0.42, 0.28, 0.6]; if (w > 780) return [0.45, 0.08, 0.08];
  if (w < 440) { r = (440 - w) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = (510 - w) / 20; } else if (w < 580) { r = (w - 510) / 70; g = 1; } else if (w < 645) { r = 1; g = (645 - w) / 65; } else r = 1;
  const f = w < 420 ? 0.35 + (0.65 * (w - 380)) / 40 : w > 700 ? 0.35 + (0.65 * (780 - w)) / 80 : 1; return [r * f, g * f, b * f];
}
MODES.m03 = { title: "Спектроскопи", scene: { unit: C.LY, sky: { mw: 0.45 }, clock: { rate: 0, show: false }, bloom: 0.7, nearMax: 0.01 }, make(S, X) {
  const T = S.T, gs = gz(1301), rnd = SP.rng(1302), RY = 1.09678e7, RI = 0.12, RO = 0.2, RHALO = 0.95, HOME = [0.3, 0.26, 1.02];
  const star = S.star({ k: "cs", n: "Төвийн од (≈ 80 000 K)", r: 4.5e-8, temp: 40000, corona: false }); star.rExt = 0.02;
  S.nebula({ type: "planetary", r: RO, seed: 5, n: S.lo ? 240 : 700, gain: S.lo ? 0.3 : 0.1, stars: 0 }); S.target({ k: "neb", n: "«Муурын нүд» мананцар (NGC 6543)", pos: [0, 0, 0], r: RO });
  { const n = S.lo ? 1100 : 2600, hp = sprites(S, n, { gain: S.lo ? 0.8 : 1.1, min: 2, max: 7 }); for (let i = 0; i < n; i++) { const r = 0.32 + 0.075 * Math.floor(rnd() * 8) + 0.012 * SP.gauss(rnd), ct = 2 * rnd() - 1, st = Math.sqrt(1 - ct * ct), ph = TAU * rnd(), k = (0.05 + 0.09 * rnd()) * (0.4 / r); hp.set(i, r * st * Math.cos(ph), r * ct, r * st * Math.sin(ph), k * 0.6, k, k * 0.75, 0.008); } hp.up(); }
  const cp = new T.Vector3(), fw = new T.Vector3(), aim = new T.Vector3(); S.mark(() => aim, "⊕", { color: "#fde68a" });
  const cv = cardCv(S, "<h5>Спектрограф</h5><small>дээр — бүтэн спектр · доор — курсорын орчим ±150 Å</small>", 260, 124);
  let EM = 0, cont = 0, found = {}, hl = [], noiseSeed = 1, lastKey = "", lastSig = -1;
  const chord = (R) => { const tc = -cp.dot(fw), b2 = cp.lengthSq() - tc * tc; if (b2 >= R * R) return 0; const hf = Math.sqrt(R * R - b2); return Math.max(0, tc + hf - Math.max(tc - hf, 0)); };
  function sense() { const cam = S.V.camera; cp.copy(cam.position).sub(S.root.position); cam.getWorldDirection(fw); EM = (chord(RO) - chord(RI)) / 0.16 + (chord(RHALO) * 0.012) / 0.16; const d = cp.length(); cont = d > 1e-6 && -cp.dot(fw) / d > Math.cos(1.4 * D2R) ? 0.22 : 0; aim.copy(cp).addScaledVector(fw, Math.max(0.05, -cp.dot(fw))); }
  const flux = (l) => { let v = cont * Math.pow(5000 / l, 2.5); for (const q of PNL) v += EM * (q[2] / 690) * gd(l, q[0], 3); return v; };   // 1 = [O III] 5007-ийн оргил, төвийг дайрсан шугам
  const yv = (v) => Math.pow(clamp(v / 1.6, 0, 1), 0.45);
  function draw() {
    const key = EM.toFixed(3) + "|" + cont + "|" + X.p.cur; if (key === lastKey) return; lastKey = key; const c = cv.c, w = cv.w, lam = +X.p.cur, rn = SP.rng(noiseSeed);
    c.fillStyle = "#05070c"; c.fillRect(0, 0, w, cv.h);
    for (let i = 0; i < w; i++) { const l = 3650 + (i / w) * 3150; let v = cont * Math.pow(5000 / l, 2.5) * 0.9; for (const q of PNL) v += EM * (q[2] / 690) * gd(l, q[0], 9); const k = yv(v), col = wlRGB(l / 10); c.fillStyle = "rgb(" + Math.round(col[0] * k * 255) + "," + Math.round(col[1] * k * 255) + "," + Math.round(col[2] * k * 255) + ")"; c.fillRect(i, 0, 1.2, 26); }
    const xc = ((lam - 3650) / 3150) * w; c.strokeStyle = "#ffffff"; c.lineWidth = 1; c.strokeRect(xc - 6, 0.5, 12, 25);
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.1; c.beginPath(); for (let i = 0; i < w; i++) { const l = lam - 150 + (i / w) * 300, y = 104 - 68 * yv(Math.max(0, flux(l) + 0.004 * (rn() - 0.5))); if (i) c.lineTo(i, y); else c.moveTo(i, y); } c.stroke();
    c.strokeStyle = "#fde68a"; c.beginPath(); c.moveTo(w / 2, 32); c.lineTo(w / 2, 106); c.stroke();
    c.fillStyle = "#94a3b8"; c.font = "10px sans-serif"; c.textAlign = "center"; for (const d of [-100, 0, 100]) c.fillText(Math.round(lam + d) + " Å", w / 2 + (d / 300) * w, 120);
  }
  const setAim = (v, sec) => { S.view({ pos: HOME, target: { rim: [0.16, 0.02, 0], star: [0, 0, 0], halo: [0.62, 0.3, 0], sky: [4, 2.4, 1.5] }[v] || [0, 0, 0] }, sec); lastKey = ""; };
  const kind = () => (EM < 0.002 && !cont ? "дохиогүй (хоосон тэнгэр)" : cont && EM >= 0.002 ? "тасралтгүй + цацаргалтын шугам" : cont ? "тасралтгүй спектр" : "цацаргалтын шугаман спектр");
  function conclude() {
    const f = linfit(hl); const others = Object.keys(found).filter((k) => !found[k]); if (hl.length < 3 || !f) return; const R = -f.k; X.step(4);
    X.result("<b>Устөрөгчийн " + hl.length + " шугам 1/λ ба 1/n² тэнхлэгт нэг шулуун дээр оршино</b> — Бальмерын томьёо 1/λ = R·(1/2² − 1/n²). Налуугаас <b>R = " + R.toFixed(3) + " мкм⁻¹ = " + (R * 1e6 / 1e7).toFixed(4) + "×10⁷ м⁻¹</b> (Ридбергийн тогтмол 1.0968×10⁷ м⁻¹; зөрүү " + Math.abs((R / 10.9678 - 1) * 100).toFixed(2) + " %), огтлолцол R/4 = " + f.b.toFixed(3) + " мкм⁻¹ — цувааны хязгаар " + (1e4 / f.b).toFixed(0) + " Å.<br>" + (others.length ? "Бальмерын цуваанд <b>таардаггүй</b> шугам: " + others.map(esc).join(", ") + ". Хамгийн тод ногоон хос (4959, 5007 Å)-ыг 1864 онд Хаггинс анх хараад ямар ч лабораторийн элементтэй тааруулж чадаагүй — «небулий» хэмээх шинэ элемент гэж 60 жил үзсэн. 1927 онд Боуэн эдгээр нь хоёр дахин ионжсон <b>хүчилтөрөгчийн хориотой шугам</b> [O III] болохыг тайлсан: Дэлхийн лабораторид хүрч боломгүй сийрэг хийд л үүснэ.<br>" : "Одоо Бальмерын цуваанд таардаггүй тод ногоон шугам (5007 Å)-ыг бүртгээд үз.<br>") + "<b>Кирхгофын хууль:</b> мананцрын сийрэг халуун хий зөвхөн тодорхой долгионы уртад гэрэлтэнэ (шугаман цацаргалтын спектр), харин нягт халуун төвийн од тасралтгүй спектр өгнө — зорилтоо одон дээр тавьж харьцуул.");
  }
  return {
    goal: "Спектр бол сансрын биетийн «хурууны хээ». Луу ордын <b>«Муурын нүд» гаригийн мананцар (NGC 6543)</b>-ын гэрлийг спектрографаар задалж, шугам бүрийн долгионы уртыг хэмжинэ. Устөрөгчийн шугамууд <b>Бальмерын томьёо</b>-нд захирагддагийг шалгаж <b>Ридбергийн тогтмол</b>-ыг гаргана; томьёонд таардаггүй шугамаар бусад элементийг таньж, <b>Кирхгофын хууль</b>-ийг зорилтын чиглэлээр туршина.",
    kit: ["NGC 6543: дотоод бүрхүүл (радиус ≈ 0.2 г.ж.), гадна цагираган хүрээ, халуун төвийн од", "Спектрограф 3 650–6 800 Å — дэлгэцийн төвийн шар зорилтын чиглэлд хэмжинэ", "Курсор, «Дараагийн шугам» хайгч", "Бальмерын томьёоны шалгуур, лабораторийн шугамын хүснэгт", "Чөлөөт нислэг: мананцрыг өөр өөр талаас, дотроос нь зорих"],
    theory: "<b>Кирхгофын хууль (1859):</b> ① нягт халуун биет (од) — <b>тасралтгүй</b> спектр; ② сийрэг халуун хий — <b>цацаргалтын тод шугамууд</b>; ③ халуун эх үүсвэрийн урд орших хүйтэн хий — тасралтгүй дэвсгэр дээр <b>шингээлтийн бараан шугам</b>.<br><b>Бальмерын цуваа</b> — устөрөгчийн электрон n-р түвшнээс 2-р түвшинд буухад: 1/λ = R<sub>H</sub>·(1/2² − 1/n²), n = 3 (Hα, 6563 Å), 4 (Hβ, 4861 Å), 5 (Hγ), 6 (Hδ), 7 (Hε). R<sub>H</sub> = 1.0968×10⁷ м⁻¹ = 10.968 мкм⁻¹.<br>1/λ-г 1/n²-аас хамааруулбал шулуун гарна: налуу −R<sub>H</sub>, огтлолцол R<sub>H</sub>/4 (цувааны хязгаар 3646 Å).<br>Шугамын эрчим нь харааны шугамын дагуух хийн хэмжээ (нягтын квадрат × замын урт)-тэй пропорциональ: бүрхүүлийн <b>зах</b> дээр зам хамгийн урт тул хамгийн тод.",
    safety: "Мананцрын хэлбэр бүдүүвч (бөмбөлөг бүрхүүл + цагирган хүрээ); хэмжээ, зай ойролцоо. Шугамын харьцангуй эрчим NGC 6543-ын онцлог ойролцоо утга; мананцрын өөрийн радиал хурд (−66 км/с, 1.4 Å хүртэл шилжилт)-ыг хассан. Долгионы уртыг агаарт өгсөн — Ридбергийн тогтмол тооцохдоо вакуум руу хөрвүүлнэ (×1.00028). Hε шугам [Ne III] 3967 Å-тэй бараг давхцдагийг тооцоогүй. Од өөрийн шингээлтийн шугамтайг (Кирхгофын 3-р хууль) энд үзүүлээгүй. Багажийн алдаа ±0.25 Å.",
    steps: ["Зорилтыг «Бүрхүүлийн зах» дээр тавь — тод шугаман спектр гарна. Курсор Hα (6563 Å) дээр байна.", "«Шугамыг бүртгэх» — λ, эрчим, Бальмерын n хүснэгтэд бичигдэнэ.", "«Дараагийн шугам»-аар шилжиж шугам бүрийг бүртгэ (10-аас доошгүй).", "График: устөрөгчийн шугамууд шулуун дээр. Таардаггүй шугамыг «Таних» баганаас хар.", "Дүгнэлтээс Ридбергийн тогтмолыг унш. Зорилтыг төвийн од, гадна хүрээ, хоосон тэнгэр рүү шилжүүлж спектрийн төрөл хэрхэн өөрчлөгдөхийг ажигла."],
    params: [
      { k: "aim", n: "Зорилт", opts: [["rim", "Бүрхүүлийн зах (хамгийн тод)"], ["star", "Төвийн од"], ["halo", "Гадна хүрээ"], ["sky", "Хоосон тэнгэр"]], v: "rim" },
      { k: "cur", n: "Курсор λ", u: "Å", min: 3700, max: 6750, step: 0.5, v: 6563 },
    ],
    actions: [{ k: "rec", n: "Шугамыг бүртгэх", pri: true, icon: "plus" }, { k: "next", n: "Дараагийн шугам", icon: "arrow" }],
    chart: { x: "1 / n²", y: "1 / λ, мкм⁻¹", type: "scatter", fit: true, series: [{ n: "Устөрөгч (Бальмер)", c: "#dc2626" }] },
    cols: ["λ, Å", "Эрчим (Hβ = 100)", "n (Бальмер)", "Таних", "1/λ, мкм⁻¹"],
    reset() { found = {}; hl = []; noiseSeed = 1; setAim(X.p.aim, 0); },
    onParam(k, v) { if (k === "aim") { setAim(v, 0.5); X.step(0); } lastKey = ""; },
    onAction(k) {
      const lam = +X.p.cur;
      if (k === "next") { const q = PNL.find((z) => z[0] > lam + 2) || PNL[0]; X.setParam("cur", Math.round(q[0] * 2) / 2); lastKey = ""; return; }
      sense(); let q = null; for (const z of PNL) if (Math.abs(z[0] - lam) < 4 && (!q || Math.abs(z[0] - lam) < Math.abs(q[0] - lam))) q = z;
      if (EM < 0.002) { X.note(cont ? "Энэ чиглэлд зөвхөн одны тасралтгүй спектр байна — шугам алга." : "Дохио алга: зорилт мананцрыг оноогүй байна."); return; }
      if (!q) { X.note("Курсор шугамын оргил дээр биш байна. «Дараагийн шугам»-ыг дар эсвэл курсорыг оргилд аваач."); return; }
      if (EM * (q[2] / 690) < 0.006) { X.note("Энэ шугам энэ чиглэлд шуугианаас сул байна — зорилтыг бүрхүүлийн зах руу тавь."); return; }
      const lm = q[0] + 0.25 * gs(), inv = 1 / (lm * 1.000279e-10), x = 0.25 - inv / RY, ne = x > 0 ? 1 / Math.sqrt(x) : 0, n = Math.round(ne), isH = n >= 3 && n <= 9 && Math.abs(ne - n) < 0.003 * Math.pow(n / 3, 2.5);
      noiseSeed++; X.row([lm.toFixed(2), +(q[2] * (1 + 0.03 * gs())).toPrecision(3), isH ? n : "таарахгүй (" + (ne ? ne.toFixed(2) : "—") + ")", q[1] + " — " + q[3], (inv / 1e6).toFixed(4)]);
      if (!(q[1] + q[0] in found)) { found[q[1] + q[0]] = isH; if (isH) { hl.push([1 / (n * n), inv / 1e6]); X.plot(0, +(1 / (n * n)).toFixed(5), +(inv / 1e6).toFixed(4)); } }
      X.step(1); if (Object.keys(found).length >= 3) X.step(2); if (hl.length >= 3) X.step(3); conclude();
    },
    tick() { sense(); const sig = Math.round(EM * 500) + (cont ? 1e5 : 0); if (sig !== lastSig) { lastSig = sig; lastKey = ""; } draw(); },
    read() { const lam = +X.p.cur; return [["Спектрийн төрөл", kind()], ["Хийн багана (төвийг дайрсан = 1)", EM.toFixed(2)], ["Курсор λ", lam.toFixed(1), "Å"], ["Эрчим курсор дээр", (flux(lam) * 690).toFixed(0), "(Hβ = 100)"], ["Мананцар хүртэл", (cp.length() || 1).toFixed(2), "г.ж."]]; },
    snap: () => ({ n: hl.length }), load() {},
  };
} };

/* ======================= m04 — Гэрлийн хурд: Рёмерийн арга (1676) =======================
   Гаригийн байрлал — kit-ийн JPL ойролцоо элемент. Ио: одны үе 1.769138 хоног, тойрог замын радиус 421 800 км (NASA Jovian Satellite Fact Sheet); Бархасбадийн
   экваторын радиус 71 492 км. 1 а.н. = 149 597 870.7 км, гэрэл 1 а.н.-ийг 499.005 с-д туулна. Бархасбадийн эсрэг тулалт: 2026-01-10. */
MODES.m04 = { title: "Гэрлийн хурд", scene: { unit: 1e9, clock: { jd: SP.jdOf(2026, 1, 12), rate: 2, show: true }, sky: { mw: 0.5 }, ambient: 0.02 }, make(S, X) {
  const T = S.T, gs = gz(1401), AU6 = 149.5978707, PIO = 1.769137786, NIO = TAU / PIO, AIO = 0.4218, RJ = 0.071492, AE = Math.asin(RJ / AIO), LT = 499.004784, JD0 = SP.jdOf(2026, 1, 12), EVR = 0.07;
  S.star({ k: "sun", n: "Нар (×25 томруулсан)", r: 0.6957 * 25, temp: 5772, spots: 0.3, corona: false }); S.setSun({ r: 0.6957 });
  const earth = S.planet("earth", { r: 0.006371 }), jup = S.planet("jupiter", { r: RJ }), io = S.planet("io", { r: 0.0018216 * 3, n: "Ио (×3 томруулсан)" }); io.occ = [jup];
  for (const [k, c] of [["earth", "#60a5fa"], ["jupiter", "#fbbf24"]]) S.ellipse(SP.elementsAt(k, JD0), { scale: AU6, color: c, opacity: 0.4, n: 256 });
  S.circle(AIO, { parent: jup.g, color: "#fde68a", opacity: 0.45, n: 160 });
  const shadow = new T.Mesh(new T.CylinderGeometry(RJ, RJ, 1.3, 40, 1, true), new T.MeshBasicMaterial({ color: S.col("#3b82f6"), transparent: true, opacity: 0.1, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); shadow.renderOrder = 6; S.root.add(shadow);
  const los = S.line([[0, 0, 0], [1, 0, 0]], { color: "#fde68a", opacity: 0.55 }); los.frustumCulled = false;
  const pulse = S.glow([0, 0, 0], { size: 14, color: "#fff7c2", k: 1.3, fall: 2.2 }); pulse.visible = false;
  const pE = new T.Vector3(), pJ = new T.Vector3(), t1 = new T.Vector3(), t2 = new T.Vector3(), sv = new T.Vector3(), mid = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
  const dMark = S.mark(() => mid, "", { color: "#fde68a" });
  let cur = null, auto = null, obsN = 0, lastTe = 0, d0 = 0, data = [], rate0 = 2, dNow = 4.2, lastOC = null, lastTxt = "", inSh = false, warned = false;
  const hel = (key, jd, out) => { const p = SP.helio(key, jd); return out.set(p[0] * AU6, p[2] * AU6, -p[1] * AU6); };
  const th = (jd) => 1.1 + NIO * (jd - JD0), psi = (jd) => { hel("jupiter", jd, t1); return Math.atan2(-t1.z, t1.x); };
  const wrapPi = (a) => (((a + Math.PI) % TAU) + TAU) % TAU - Math.PI;
  const ioAt = (jd, out) => { hel("jupiter", jd, out); const a = th(jd); out.x += AIO * Math.cos(a); out.z -= AIO * Math.sin(a); return out; };
  const refine = (t) => { for (let i = 0; i < 4; i++) t -= wrapPi(th(t) - psi(t) - AE) / NIO; return t; };
  const nextEm = (jd) => refine(jd + ((((AE - th(jd) + psi(jd)) % TAU) + TAU) % TAU) / NIO);     // Ио сүүдрээс гарах дараагийн агшин (Бархасбадийн дэргэдэх бодит хугацаа)
  function geom(te) {
    const pI0 = ioAt(te, new T.Vector3()); let tobs = te, d = 0; for (let i = 0; i < 3; i++) { hel("earth", tobs, t2); d = pI0.distanceTo(t2) / AU6; tobs = te + (d * LT) / 86400; }
    hel("jupiter", tobs, t1).sub(t2); const el = Math.acos(clamp(-t1.dot(t2) / (t1.length() * t2.length()), -1, 1)); return { te, tobs, d, el, pI0 };
  }
  function startObs() {
    let te = obsN === 0 && !cur ? nextEm(S.clock.jd) : refine(lastTe + Math.max(1, +X.p.skip) * PIO * 1.00041), o = geom(te), g = 0, skipped = false;
    while (o.el < 15 * D2R && g++ < 300) { te = refine(te + PIO * 1.00041); o = geom(te); skipped = true; }
    if (skipped && !warned) { warned = true; X.note("Бархасбадь Нарны ард (нийлэлтийн ойролцоо) байх үед ажиглах боломжгүй тул тэр хугацааг алгаслаа."); }
    cur = o; lastTe = te; S.clock.jd = te - 0.012; S.clock.rate = EVR; S.clock.paused = false;
  }
  function record() {
    if (obsN === 0) d0 = cur.d; const dd = cur.d - d0, oc = dd * LT + (+X.p.sig) * gs(); obsN++; lastOC = oc;
    X.row([obsN, fmt.date(cur.tobs), cur.d.toFixed(3), sgn(dd, 3), sgn(oc, 0)]); X.plot(0, +dd.toFixed(3), Math.round(oc)); data.push([dd, oc]); X.step(1); if (obsN >= 3) X.step(2);
    cur = null; pulse.visible = false;
    if (auto && --auto.left > 0) startObs(); else { auto = null; S.clock.rate = rate0; }
    const f = linfit(data), xs = data.map((q) => q[0]); if (data.length < 5 || !f || Math.max(...xs) - Math.min(...xs) < 0.6 || f.k <= 0) return; X.step(3); X.step(4);
    X.result("<b>" + data.length + " хиртэлтийн хоцрогдол зайтай шугаман хамааралтай:</b> налуу = " + f.k.toFixed(0) + " с/а.н. — гэрэл 1 а.н.-ийг туулах хугацаа (бодит 499 с = 8 мин 19 с).<br><b>c = 149 597 870.7 км / " + f.k.toFixed(0) + " с = " + fmt.num(Math.round(149597870.7 / f.k / 100) * 100, 4) + " км/с</b> (бодит 299 792 км/с; зөрүү " + Math.abs((499.005 / f.k - 1) * 100).toFixed(1) + " %).<br>Дэлхийн тойрог замын голчийг (2 а.н.) гэрэл " + (2 * f.k / 60).toFixed(1) + " минутад туулна. Оле Рёмер 1676 онд энэ хоцрогдлыг 22 минут гэж үнэлсэн нь гэрлийн хурд <b>төгсгөлөг</b> гэдгийн анхны хэмжилт байлаа; тухайн үеийн а.н.-ийн утгаар ≈ 220 000 км/с гарсан. Цагийн алдаа их байх тусам олон хиртэлт, зайн өргөн муж хэрэгтэй — «Жилийн турш ажиглах»-ыг ашигла.");
  }
  function update() {
    const jd = S.clock.jd; hel("earth", jd, pE); hel("jupiter", jd, pJ); earth.pos.copy(pE); jup.pos.copy(pJ); ioAt(jd, io.pos); earth.spin(SP.gmst(jd)); jup.spin(((jd * 24) / 9.925 % 1) * TAU);
    sv.copy(pJ).normalize(); shadow.position.copy(pJ).addScaledVector(sv, 0.65); shadow.quaternion.setFromUnitVectors(Y, sv); inSh = Math.abs(wrapPi(th(jd) - psi(jd))) < AE;
    setLine(los, [pE, pJ]); mid.copy(pE).lerp(pJ, 0.5); dNow = pE.distanceTo(io.pos) / AU6; const tx = "Δ = " + dNow.toFixed(2) + " а.н. · гэрэл " + ((dNow * LT) / 60).toFixed(1) + " мин"; if (tx !== lastTxt) { lastTxt = tx; dMark.set(tx); }
    const near = X.p.view === "jup";
    if (near) { t1.set(sv.z, 0, -sv.x); t2.copy(sv).multiplyScalar(-0.77).addScaledVector(t1, 0.6).multiplyScalar(0.97).addScaledVector(Y, 0.24).normalize(); const dist = S.fit(1.5, 0.85), tg = t1.copy(pJ).addScaledVector(sv, 0.16); S.view({ pos: [tg.x + t2.x * dist, tg.y + t2.y * dist, tg.z + t2.z * dist], target: [tg.x, tg.y, tg.z] }, 0, true); }
    if (cur && jd >= cur.te) { const f = clamp((jd - cur.te) / (cur.tobs - cur.te), 0, 1); pulse.position.copy(cur.pI0).lerp(pE, f); pulse.visible = true; pulse.material.uniforms.uSize.value = near ? 0.03 : 16; } else pulse.visible = false;
  }
  S.clock.text = () => fmt.dateTime(S.clock.jd) + (cur ? " · " + (S.clock.jd < cur.te ? "Ио сүүдэрт" : "гэрэл Дэлхий рүү явж байна") : "");
  return {
    goal: "XVII зуунд гэрлийг агшин зуур тархдаг гэж үздэг байв. Бархасбадийн дагуул <b>Ио</b> 1.77 хоног тутам гаригийнхаа сүүдрээс гарч ирдэг «сансрын цаг» юм. Дэлхий Бархасбадиас холдох тусам энэ цаг <b>хоцорч</b>, ойртоход түрүүлдэг. Хоцрогдлыг зайн өөрчлөлттэй харьцуулж, Оле Рёмерийн аргаар <b>гэрлийн хурд c</b>-г хэмжинэ.",
    kit: ["Нар, Дэлхий, Бархасбадь, Ио — бодит тойрог зам; Бархасбадь бодит хэмжээтэй (Иог 3, Нарыг 25 дахин томруулсан)", "Дуран ба цаг: Ио сүүдрээс гарах агшныг тэмдэглэнэ", "Хиртэлтийн урьдчилсан хүснэгт (гэрлийг агшин зуурынх гэж тооцсон)", "Харааны шугам, гэрлийн импульс, Бархасбадийн сүүдрийн цилиндр", "Хоёр харагдац: тойрог замын зураг / Бархасбадийн дэргэд"],
    theory: "Ио сүүдрээс гарах бодит агшин t<sub>e</sub>-д гарсан гэрэл Дэлхийд Δ/c хугацааны дараа ирнэ: <b>t<sub>ажиглагдсан</sub> = t<sub>e</sub> + Δ/c</b>, Δ — тухайн үеийн Дэлхий–Бархасбадийн зай.<br>Урьдчилсан хүснэгтийг эхний ажиглалтын үеийн зай Δ₀-оор тохируулсан гэвэл зөрүү: <b>O − C = (Δ − Δ₀) / c</b> («ажигласан − тооцоолсон»).<br>Эсрэг тулалтын үед Δ ≈ 4.2 а.н., нийлэлтийн үед ≈ 6.2 а.н.: ялгаа 2 а.н. — Дэлхийн тойрог замын голч. Гэрэл үүнийг 2 × 499 с ≈ 16.6 минутад туулна.<br>O − C-г (Δ − Δ₀)-оос хамааруулсан графикийн налуу = 1/c (с/а.н.) → c = 1 а.н. / налуу.<br>Рёмер 1676 оны 11-р сарын 9-ний хиртэлт 10 минут хоцорно гэж урьдчилан зарлаж, таамаг нь биелсэн.",
    safety: "Гариг, Иогийн тойрог зам ба хэмжээ бодит (Иог 3 дахин, Нарны бөмбөлгийг 25 дахин томруулсан — сүүдрийн тооцоонд бодит хэмжээг авсан; тойрог замыг нь Бархасбадийн тойрог замын хавтгайд дугуй гэж авсан). Бодит ажиглалтад эсрэг тулалтын өмнө сүүдэрт орохыг, дараа нь гарахыг л харж болдог — энд үргэлж «гарах» агшныг хэмжинэ. «Бархасбадийн дэргэд» харагдац нь бодит агшныг үзүүлнэ; Дэлхийн ажиглагч үүнийг Δ/c хугацааны дараа харна. Нийлэлтийн орчимд (Нарнаас 15°-аас ойр) ажиглалт хийх боломжгүй.",
    steps: ["«Бархасбадийн дэргэд» харагдацаар Ио сүүдрийн цилиндрт орж, гарахыг ажигла. Дараа нь «Тойрог замын зураг» руу шилж.", "«Хиртэлт ажиглах» — Ио сүүдрээс гарч, гэрлийн импульс Дэлхийд хүрэхэд хоцрогдол O − C бүртгэгдэнэ.", "Хэд хэдэн удаа давт: Дэлхий холдох тусам хоцрогдол өсөж байна уу?", "«Жилийн турш ажиглах»-аар нийлэлтийг дамжин дараагийн эсрэг тулалт хүртэл хэмж.", "Дүгнэлтээс налуу (с/а.н.) ба c-г унш. Цагийн нарийвчлалыг ±40 с болгож Рёмерийн үеийн нөхцөлд давт."],
    params: [
      { k: "view", n: "Харагдац", opts: [["orb", "Тойрог замын зураг"], ["jup", "Бархасбадийн дэргэд"]], v: "orb" },
      { k: "skip", n: "Ажиглах хиртэлт", opts: [[25, "25 дахь бүр (≈ 44 хоног)"], [10, "10 дахь бүр (≈ 18 хоног)"], [1, "Дараалсан бүр (1.77 хоног)"]], v: 25 },
      { k: "sig", n: "Цагийн нарийвчлал", opts: [[10, "±10 с"], [40, "±40 с (XVII зууны дүүжин цаг)"], [1, "±1 с (орчин үеийн)"]], v: 10 },
      { k: "speed", n: "Цагийн хурд", opts: [[2, "2 хоног/с"], [0.2, "0.2 хоног/с"], [10, "10 хоног/с"], [0, "Зогсоох"]], v: 2 },
    ],
    actions: [{ k: "rec", n: "Хиртэлт ажиглах", pri: true, icon: "plus" }, { k: "auto", n: "Жилийн турш ажиглах", icon: "play" }],
    chart: { x: "Зайн өөрчлөлт Δ − Δ₀, а.н.", y: "Хоцрогдол O − C, с", type: "scatter", fit: true, series: [{ n: "Иогийн хиртэлт", c: "#dc2626" }] },
    cols: ["№", "Огноо", "Δ, а.н.", "Δ − Δ₀, а.н.", "O − C, с"],
    reset() { S.clock.jd = JD0; rate0 = +X.p.speed; S.clock.rate = rate0; cur = null; auto = null; obsN = 0; data = []; lastOC = null; warned = false; pulse.visible = false; S.frame({ center: [0, 0, 0], w: 1750, h: 1180, dir: [0, 1, 0.55] }, 0); update(); },
    onParam(k, v) { if (k === "speed") { rate0 = +v; if (!cur) S.clock.rate = rate0; } else if (k === "view") { if (v === "orb") S.frame({ center: [0, 0, 0], w: 1750, h: 1180, dir: [0, 1, 0.55] }, 0); X.step(0); update(); } },
    onAction(k) { if (cur) return; if (k === "auto") auto = { left: 9 }; startObs(); },
    tick() { update(); if (cur && S.clock.jd >= cur.tobs) { record(); update(); } },
    read() { return [["Огноо", fmt.date(S.clock.jd)], ["Дэлхий–Ио зай Δ", dNow.toFixed(3), "а.н."], ["Гэрлийн замын хугацаа", ((dNow * LT) / 60).toFixed(2), "мин"], ["Ио", inSh ? "Бархасбадийн сүүдэрт" : "нарны гэрэлд"], ["Сүүлийн O − C", lastOC == null ? "—" : sgn(lastOC, 0), lastOC == null ? "" : "с"], ["Ажигласан хиртэлт", obsN]]; },
    busy: () => !!cur || !!auto,
    snap: () => ({ n: obsN }), load() {},
  };
} };

/* ======================= m05 — Гэрлийн гравитацийн хазайлт: 1919 оны нар хиртэлт =======================
   δ = 4GM/(c²b) = 1.7512″·(R☉/b) (Эйнштейн, 1915); Ньютоны «бөөмс» — үүний тал 0.875″. Хиртэлт: 1919-05-29, бүтэн үе 13:08 UT орчим (Собрал 12:00, Принсипи 14:15 UT).
   Оддын байрлал — Yale BSC5 (kit-ийн stars.bin, ±20″). Хэмжилтийн алдаа: Собралын 4 инчийн астрограф 1.98 ± 0.12″, Принсипи 1.61 ± 0.30″
   (Dyson, Eddington & Davidson 1920, Phil. Trans. A 220, 291). Сарны зай (төвөөс) ≈ 359 000 км, радиус 1 737.4 км; R☉ = 695 700 км. */
MODES.m05 = { title: "Гэрлийн гравитацийн хазайлт", scene: { unit: 6.957e8, fov: 4.3, sky: { mw: 0.22, limit: 7.2, gain: 1.5 }, clock: { rate: 0, show: true }, bloom: 0.45, ambient: 0.01 }, make(S, X) {
  const T = S.T, gs = gz(1501), RS = 215.032, JD = SP.jdOf(1919, 5, 29, 13.1), D0 = 1.7512, FAR = 3000, MAXN = 12;
  const pe = SP.helio("earth", JD), E = new T.Vector3(pe[0], pe[2], -pe[1]).multiplyScalar(RS), dE = E.length(), s = E.clone().multiplyScalar(-1 / dE), thS = Math.asin(1 / dE);
  const sun = S.star({ k: "sun", n: "Нар", r: 1, temp: 5772, spots: 0.25, corona: { size: 10, k: 0.6, rays: 1 } });
  const mp = E.clone().addScaledVector(s, 0.506), ep = E.clone().addScaledVector(s, -0.02);
  const moon = S.planet("moon", { r: 0.0024973, pos: [mp.x, mp.y, mp.z] }), earth = S.planet("earth", { r: 0.009157, pos: [ep.x, ep.y, ep.z] }); earth.spin(SP.gmst(JD));
  const sp = sprites(S, MAXN * 2, { min: 8, max: 13, gain: 1.7, depthTest: false }), zero = (n) => Array.from({ length: n }, () => [0, 0, 0]);
  const seg = S.line(zero(MAXN * 2), { color: "#fde68a", opacity: 0.85, segments: true }), rayT = S.line(zero(MAXN * 4), { color: "#fbbf24", opacity: 0.5, segments: true }), rayA = S.line(zero(MAXN * 2), { color: "#60a5fa", opacity: 0.35, segments: true });
  seg.frustumCulled = rayT.frustumCulled = rayA.frustumCulled = false;
  const selP = new T.Vector3(), tv = new T.Vector3(), tw = new T.Vector3(), selMark = S.mark(() => selP, "", { color: "#fde68a" });
  const sideP = E.clone().multiplyScalar(0.45).add(new T.Vector3(0, 9, 0)), sideMark = S.mark(() => sideP, "хажуугийн зурагт нугаралтыг ×15 000 томруулсан", { color: "#fde68a" });
  let stars = [], sel = 0, autoQ = null, data = [], lastD = null;
  SP.starData().then((d) => {
    if (S.dead) return; const inv = {}; for (const k in d.names) inv[d.names[k]] = k; const list = [];
    for (let i = 0; i < d.n; i++) { const n = SP.eq2three(d.ra[i], d.dec[i]), cs = n[0] * s.x + n[1] * s.y + n[2] * s.z; if (cs < 0.9988) continue; const b = Math.acos(Math.min(1, cs)) / thS; if (b < 1.3 || b > 10.5) continue; list.push({ n: new T.Vector3(n[0], n[1], n[2]).normalize(), b, mag: d.mag[i], name: inv[i] || "Од " + d.mag[i].toFixed(1) + "ᵐ" }); }
    list.sort((p, q) => p.mag - q.mag); stars = list.slice(0, MAXN).sort((p, q) => p.b - q.b);
    stars.forEach((q, j) => { q.rad = q.n.clone().addScaledVector(s, -q.n.dot(s)).normalize(); q.p0 = E.clone().addScaledVector(q.n, FAR); q.p1 = new T.Vector3(); anchor(S, "st" + j, q.name, [q.p0.x, q.p0.y, q.p0.z], 14, "#bfdbfe", 4, { star: j }); });
    layout();
  }).catch(() => {});
  function layout() {
    const side = X.p.view === "side", K = side ? 15000 : +X.p.exag, pl = !!X.p.plate, rays = !!X.p.rays; sun.show(pl); moon.show(pl); sideMark.show(side);
    for (let j = 0; j < MAXN; j++) {
      const q = stars[j]; if (!q) { sp.set(2 * j, 0, 0, 0, 0, 0, 0, 0); sp.set(2 * j + 1, 0, 0, 0, 0, 0, 0, 0); continue; }
      const dl = pl ? ((D0 / q.b) / 206265) * K : 0, hot = j === sel ? 1 : 0; tv.copy(q.n).addScaledVector(q.rad, dl).normalize(); q.p1.copy(E).addScaledVector(tv, FAR);
      sp.set(2 * j, q.p0.x, q.p0.y, q.p0.z, 0.45, 0.65, 1.2, hot ? 400 : 0.01); sp.set(2 * j + 1, q.p1.x, q.p1.y, q.p1.z, pl ? 1.3 : 0, pl ? 1.0 : 0, pl ? 0.35 : 0, hot ? 400 : 0.01);
      seg.geometry.attributes.position.setXYZ(2 * j, q.p0.x, q.p0.y, q.p0.z); seg.geometry.attributes.position.setXYZ(2 * j + 1, q.p1.x, q.p1.y, q.p1.z);
      tw.copy(E).addScaledVector(tv, dE); const a = rayT.geometry.attributes.position, c = rayA.geometry.attributes.position;                       // tw — Нарны хажуугаар өнгөрөх цэг
      a.setXYZ(4 * j, E.x, E.y, E.z); a.setXYZ(4 * j + 1, tw.x, tw.y, tw.z); a.setXYZ(4 * j + 2, tw.x, tw.y, tw.z); a.setXYZ(4 * j + 3, tw.x + q.n.x * FAR, tw.y + q.n.y * FAR, tw.z + q.n.z * FAR);
      c.setXYZ(2 * j, tw.x, tw.y, tw.z); c.setXYZ(2 * j + 1, q.p1.x, q.p1.y, q.p1.z);
    }
    sp.up(); seg.geometry.attributes.position.needsUpdate = rayT.geometry.attributes.position.needsUpdate = rayA.geometry.attributes.position.needsUpdate = true; rayT.visible = rayA.visible = rays && pl;
    const q = stars[sel]; if (q) { selP.copy(pl ? q.p1 : q.p0); selMark.set(q.name + " · b = " + q.b.toFixed(2) + " R☉"); } S.V.wake();
  }
  function setView(v, sec) { if (v === "side") { const c = E.clone().multiplyScalar(0.3), p = new T.Vector3().crossVectors(s, new T.Vector3(0, 1, 0)).normalize(); S.frame({ center: [c.x, c.y, c.z], w: 400, h: 150, dir: [p.x, 0.35, p.z] }, sec); } else S.view({ pos: [E.x, E.y, E.z], target: [0, 0, 0] }, sec); }
  function measure(j) {
    const q = stars[j]; if (!q) { X.note("Одны каталог ачаалж байна — хэдэн секунд хүлээгээд дахин дар."); return false; }
    const dm = D0 / q.b + (+X.p.tel) * gs(); lastD = dm; X.row([q.name, q.mag.toFixed(1), q.b.toFixed(2), (1 / q.b).toFixed(3), sgn(dm, 3)]); X.plot(0, +(1 / q.b).toFixed(3), +dm.toFixed(3)); data.push([1 / q.b, dm]); X.step(1); if (data.length >= 3) X.step(2);
    if (data.length >= 6) { let sxy = 0, sxx = 0; for (const [x, y] of data) { sxy += x * y; sxx += x * x; } const k = sxy / sxx; let rs = 0; for (const [x, y] of data) rs += (y - k * x) * (y - k * x); const er = Math.sqrt(rs / (data.length - 1) / sxx); X.step(3); X.step(4);
      X.result("<b>" + data.length + " хэмжилт: Нарны ирмэг дээрх (b = R☉) хазайлт δ₀ = " + k.toFixed(2) + " ± " + er.toFixed(2) + "″.</b><br>Эйнштейний харьцангуйн ерөнхий онол: <b>1.75″</b>; Ньютоны механик (гэрлийг бөөмс гэж үзвэл): 0.87″. " + (Math.abs(k - 1.7512) < Math.abs(k - 0.8756) ? "Таны хэмжилт Эйнштейний утгад ойр — орон-цагийн муруйлт гэрлийн замыг Ньютоны таамгаас <b>хоёр дахин их</b> нугалдаг." : "Таны хэмжилтийн алдаа хоёр онолыг ялгахад хүрэлцэхгүй байна — илүү олон од, илүү нарийн багажаар давт.") + "<br>Хазайлт Нарнаас холдох тусам <b>δ ∝ 1/b</b>-ээр буурна (график шулуун). 1919 онд Собралын 4 инчийн дурангаар 1.98 ± 0.12″, Принсипид 1.61 ± 0.30″ гарч, Эйнштейнийг дэлхийд алдаршуулсан. Орчин үеийн радио интерферометр (VLBI) онолыг 0.01 %-ийн нарийвчлалтай баталсан."); }
    return true;
  }
  S.nav.onPick = (b) => { if (b && b.data && Number.isFinite(b.data.star)) { sel = b.data.star; layout(); X.step(0); return false; } };
  S.clock.text = () => (X.p.plate ? "1919-05-29 · бүтэн нар хиртэлт (Үхэр орд, Гиад)" : "Харьцуулах хавтан: мөн оддыг Наргүй шөнө");
  return {
    goal: "Харьцангуйн ерөнхий онолоор <b>масс орон-цагийг муруйлгаж, гэрлийн зам нугарна</b>. 1919 оны 5-р сарын 29-ний бүтэн нар хиртэлтийн үеэр Нарны ард Гиад бөөгнөрлийн тод одод байв. Тэдгээрийн байрлалыг хиртэлтийн ба шөнийн гэрэл зургийн хавтан дээр харьцуулж <b>шилжилт δ</b>-г хэмжинэ. δ-г Нарны төвөөс өнгөрөх зай b-ээс хамааруулж, <b>Эйнштейний 1.75″</b> ба Ньютоны 0.87″-ийн алийг нь байгаль сонгосныг тогтооно.",
    kit: ["Нар, Сар, Дэлхий — 1919-05-29-ний бодит байрлал, бодит хэмжээ (дуран: 4.3°-ын талбай)", "Гиад орчмын бодит одод (Yale BSC каталог)", "Хоёр хавтан: хиртэлтийн (Нартай) ба харьцуулах (Наргүй)", "Микрометр: одны радиаль шилжилт (нуман секунд)", "Шилжилтийг томруулан үзүүлэгч, гэрлийн цацрагийн зам"],
    theory: "Нарны хажуугаар b зайд өнгөрөх гэрлийн цацраг <b>δ = 4GM / (c²·b)</b> өнцгөөр Нар руу нугарна. Нарны ирмэгт (b = R☉) δ = 1.75″; ерөнхийд нь <b>δ = 1.75″·(R☉ / b)</b>.<br>Ньютоны механикаар гэрлийг c хурдтай бөөмс гэж үзвэл 2GM/(c²b) = 0.87″ — яг тал нь. Зөрүү нь орон зайн өөрийнх нь муруйлтаас гарна.<br>Цацраг Нар руу нугарах тул од тэнгэрт Нарнаас <b>холдсон мэт</b> харагдана.<br>1″ = 1/3600°: 1.75″ бол 2.4 км-ийн цаана байгаа зоосны өргөн. Иймээс зөвхөн бүтэн хиртэлтийн үед (Нарны дэргэд од харагдах цорын ганц үе) авсан хавтанг хэдэн сарын дараа мөн оддыг шөнө авсан хавтантай тулгаж хэмждэг.<br>Графикт δ-г R☉/b-ээс хамааруулбал шулуун; налуу нь ирмэг дээрх хазайлт δ₀.",
    safety: "Нар, Сар, Дэлхийн байрлал, хэмжээ бодит; одод каталогийн бодит байрлалдаа (±20″). Шар тэмдэг (хиртэлтийн хавтан дээрх байрлал)-ийг <b>100–1000 дахин</b>, хажуугийн зурагт цацрагийн нугаралтыг 15 000 дахин томруулж үзүүлсэн — бодит шилжилт дэлгэцийн нэг цэгээс бага. Хэмжилтийн алдаа нь 1919 оны багажийн нийтлэгдсэн алдаатай тэнцүү санамсаргүй шуугиан; хавтангийн масштабын алдаа, агаар мандлын хугарлыг тооцоогүй. Титмийн гэрэлд ойрын од (b &lt; 1.3 R☉) харагдахгүй.",
    steps: ["Дуранд Сар Нарыг бүрэн халхалж, титэм ба ойр орчмын одод харагдана. Од дээр дарж эсвэл «Дараагийн од»-оор сонго.", "«Шилжилтийг хэмжих» — цэнхэр (шөнийн хавтан) ба шар (хиртэлтийн хавтан) байрлалын зөрүү бүртгэгдэнэ.", "«Бүх одыг хэмжих»-ээр талбайн бүх одыг хэмж. Нарт ойр од илүү их шилжиж байна уу?", "«Хиртэлтийн хавтан»-г унтрааж харьцуулах хавтанг хар; «Хажуугаас» харагдацаар цацрагийн замыг ажигла.", "Дүгнэлтээс δ₀-г уншиж 1.75″ ба 0.87″-тэй харьцуул. Багажийг сольж (±0.30″, ±0.005″) алдаа хэрхэн нөлөөлөхийг шалга."],
    params: [
      { k: "view", n: "Харагдац", opts: [["tel", "Дуранд (Дэлхийгээс)"], ["side", "Хажуугаас: цацрагийн зам"]], v: "tel" },
      { k: "tel", n: "Багаж", opts: [[0.12, "1919: Собралын 4″ астрограф (±0.12″)"], [0.3, "1919: Принсипийн астрограф, үүлтэй (±0.30″)"], [0.005, "Орчин үеийн астрометр (±0.005″)"]], v: 0.12 },
      { k: "exag", n: "Шилжилтийг томруулах", opts: [[300, "×300"], [100, "×100"], [1000, "×1000"]], v: 300 },
      { k: "plate", n: "Хиртэлтийн хавтан (Нартай)", bool: true, v: true },
      { k: "rays", n: "Гэрлийн цацрагийн зам", bool: true, v: true },
    ],
    actions: [{ k: "next", n: "Дараагийн од", icon: "arrow" }, { k: "rec", n: "Шилжилтийг хэмжих", pri: true, icon: "plus" }, { k: "all", n: "Бүх одыг хэмжих", icon: "play" }],
    chart: { x: "R☉ / b", y: "Шилжилт δ, ″", type: "scatter", fit: true, lines: [{ y: 1.75, n: "Эйнштейн, ирмэгт", c: "#16a34a" }, { y: 0.875, n: "Ньютон, ирмэгт", c: "#94a3b8" }], series: [{ n: "Хэмжсэн од", c: "#dc2626" }] },
    cols: ["Од", "Хэмжээ", "b, R☉", "R☉ / b", "δ, ″"],
    reset() { data = []; sel = 0; autoQ = null; lastD = null; layout(); setView(X.p.view, 0); },
    onParam(k, v) { if (k === "view") setView(v, 0); layout(); if (k === "plate" || k === "view") X.step(3); },
    onAction(k) {
      if (k === "next") { if (stars.length) { sel = (sel + 1) % stars.length; layout(); X.step(0); } return; }
      if (k === "all") { if (stars.length) autoQ = { j: 0, t: 0 }; else measure(0); return; }
      measure(sel);
    },
    tick(dt) { if (autoQ) { autoQ.t += dt; while (autoQ && autoQ.t >= 0.25) { autoQ.t -= 0.25; sel = autoQ.j; layout(); measure(sel); if (++autoQ.j >= stars.length) autoQ = null; } } },
    read() { const q = stars[sel]; return q ? [["Од", q.name], ["Харагдах хэмжээ", q.mag.toFixed(1)], ["Нарны төвөөс", (q.b * thS * R2D).toFixed(2), "°"], ["Өнгөрөх зай b", q.b.toFixed(2), "R☉"], ["Сүүлийн хэмжсэн δ", lastD == null ? "—" : sgn(lastD, 3), lastD == null ? "" : "″"], ["Талбайн од", stars.length]] : [["Одны каталог", "ачаалж байна…"]]; },
    busy: () => !!autoQ,
    snap: () => ({ sel }), load(o) { if (Number.isFinite(o.sel) && stars[o.sel]) { sel = o.sel; layout(); } },
  };
} };

/* ======================= m06 — Харьцангуйн ерөнхий онол: таталцлын орон дахь цагийн явц =======================
   Геоид дээрх цагтай харьцуулсан явцын зөрүү: Δf/f = (W₀ − GM/r − v²/2) / c². GM⊕ = 3.986004418×10¹⁴ м³/с², W₀ = 62 636 856.0 м²/с² (IERS Conventions 2010).
   GPS (a = 26 560 км): +45.7 (ЕХТО) − 7.2 (ХТО) = +38.6 мкс/хоног (Ashby 2003, Living Rev. Relativity 6, 1). Galileo 5, 6 (e = 0.16): Delva et al. 2018, PRL 121, 231101. */
function satModel(S) {
  const T = S.T, g = new T.Group(), gold = sMat(S, "#c9963a", 0.45, 0.3, 0.12, T.DoubleSide), al = sMat(S, "#b6bcc4", 0.4, 0.3, 0.1), bl = sMat(S, "#3350b4", 0.35, 0.3, 0.3, T.DoubleSide), wh = sMat(S, "#ecece6", 0.5, 0.05, 0.12), dk = sMat(S, "#2a2c31", 0.6, 0.2, 0.05);
  const add = (geo, mat, p, rx = 0, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(p[0], p[1], p[2]); m.rotation.set(rx, 0, rz); g.add(m); return m; };
  add(new T.BoxGeometry(1.5, 1.8, 1.5), gold, [0, 0, 0]); add(new T.BoxGeometry(1.6, 0.08, 1.6), al, [0, -0.94, 0]);
  for (const sd of [-1, 1]) { g.add(rod(S, [sd * 0.75, 0, 0], [sd * 1.3, 0, 0], 0.06, al)); for (let i = 0; i < 3; i++) { add(new T.BoxGeometry(1.5, 0.04, 1.7), bl, [sd * (2.1 + i * 1.56), 0, 0]); add(new T.BoxGeometry(0.05, 0.07, 1.7), al, [sd * (1.33 + i * 1.56), 0, 0]); } }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = i < 4 ? 0.22 : 0.55; add(new T.CylinderGeometry(0.05, 0.07, 0.5, 8), wh, [r * Math.cos(a * (i < 4 ? 3 : 1.5)), -1.2, r * Math.sin(a * (i < 4 ? 3 : 1.5))]); }   // L зурвасын мушгиа антеннууд (Дэлхий рүү)
  add(new T.CylinderGeometry(0.12, 0.12, 0.7, 10), dk, [0.5, 1.2, 0.4]); add(new T.SphereGeometry(0.2, 12, 8), al, [-0.4, 1.05, -0.3]); g.add(rod(S, [0, 0.9, 0], [0, 1.9, 0], 0.03, al));
  return g;
}
MODES.m06 = { title: "Харьцангуйн ерөнхий онолын загвар", scene: { unit: 1e6, sun: { pos: [70000, 50000, 120000], r: 696 }, sky: { mw: 0.5 }, ambient: 0.03, clock: { rate: 0, show: true }, nearMax: 0.05 }, make(S, X) {
  const T = S.T, gs = gz(1601), GM = 3.986004418e14, W0 = 62636856.0, C2 = C.c * C.c, RE = 6371, INC = 55 * D2R, EC = 0.16, WE = 7.2921159e-5;
  const KN = { orb: "Дугуй тойрог зам", hov: "Туйлын дээр өлгөөтэй (v = 0)", ecc: "Зууван тойрог зам (e = 0.16)" }, KI = { orb: 0, hov: 1, ecc: 2 };
  const earth = S.planet("earth", { r: 6.371 }), Y = new T.Vector3(0, 1, 0), LAT = 40.0 * D2R, LON = -105.27 * D2R;
  const sat = anchor(S, "sat", "Атомын цагтай дагуул (томруулсан)", [26.6, 0, 0], 1.0, "#f8fafc", 7), model = satModel(S); model.scale.setScalar(0.13); sat.g.add(model);
  const refs = [[6.371 + 0.42, "ОУСС · 420 км", 1], [26.56, "GPS · 20 200 км", 1], [42.164, "Геостационар · 35 786 км", 0]].map(([r, n, inc]) => { S.circle(r, { parent: earth.tiltG, color: "#64748b", opacity: 0.45, n: 160, normal: inc ? [0, Math.cos(INC), Math.sin(INC)] : [0, 1, 0] }); const p = new T.Vector3(); return { r, p, inc, m: S.mark(() => p, n, { color: "#94a3b8" }) }; });
  const orb = new T.LineLoop(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(129 * 3), 3)), new T.LineBasicMaterial({ color: S.col("#fbbf24"), transparent: true, opacity: 0.8, depthWrite: false })); orb.frustumCulled = false; earth.tiltG.add(orb);
  const pin = new T.Mesh(new T.SphereGeometry(0.013, 10, 8), new T.MeshBasicMaterial({ color: S.col("#f87171") })); pin.position.set(Math.cos(LAT) * Math.cos(LON), Math.sin(LAT), -Math.cos(LAT) * Math.sin(LON)).multiplyScalar(1.004); earth.mesh.add(pin);
  const stn = new T.Vector3(), stnN = new T.Vector3(), tv = new T.Vector3(), beam = S.beam([0, 0, 0], [1, 0, 0], { color: "#7dd3fc", opacity: 0.55, r: 0.035 }); S.mark(() => stn, "Газрын цаг (Боулдер)", { color: "#fca5a5" });
  const el = S.card("<h5>Атомын цагийн харьцуулалт</h5><table><tr><td>Газрын цаг (геоид)</td><td><b data-k='g'></b></td></tr><tr><td>Дагуулын цаг</td><td><b data-k='s'></b></td></tr><tr><td>Агшны явцын зөрүү</td><td><b data-k='r'></b></td></tr></table><small data-k='n'></small>"), ce = {}; for (const q of el.querySelectorAll("[data-k]")) ce[q.getAttribute("data-k")] = q;
  let ts = 0, run = null, acc = 0, t0 = 0, rNow = 26.6e6, vNow = 3874, yNow = 0, cardT = 1, rows = [];
  const aM = () => (RE + (+X.p.h)) * 1e3;
  function state(t) {   // → rNow (м), vNow (м/с), sat.pos
    const kd = X.p.kind, a = aM(), n = Math.sqrt(GM / (a * a * a));
    if (kd === "hov") { rNow = a; vNow = 0; tv.set(0, a / 1e6, 0); }
    else { let u = n * t, r = a; if (kd === "ecc") { const M = (n * t) % TAU, Ea = SP.keplerE(M, EC); r = a * (1 - EC * Math.cos(Ea)); u = 2 * Math.atan2(Math.sqrt(1 + EC) * Math.sin(Ea / 2), Math.sqrt(1 - EC) * Math.cos(Ea / 2)); }
      rNow = r; vNow = Math.sqrt(GM * (2 / r - 1 / a)); const R = r / 1e6; tv.set(R * Math.cos(u), R * Math.sin(u) * Math.sin(INC), -R * Math.sin(u) * Math.cos(INC)); }
    sat.pos.copy(tv).applyQuaternion(earth.tiltG.quaternion); yNow = (W0 - GM / rNow - (vNow * vNow) / 2) / C2;
  }
  function shape() {
    const kd = X.p.kind, a = aM() / 1e6, p = orb.geometry.attributes.position; orb.visible = kd !== "hov";
    for (let i = 0; i < 129; i++) { const u = (i / 129) * TAU, r = kd === "ecc" ? (a * (1 - EC * EC)) / (1 + EC * Math.cos(u)) : a; p.setXYZ(i, r * Math.cos(u), r * Math.sin(u) * Math.sin(INC), -r * Math.sin(u) * Math.cos(INC)); } p.needsUpdate = true;
    const rm = a * (kd === "ecc" ? 1 + EC : 1); model.scale.setScalar(clamp(0.02 * rm, 0.14, 0.6)); S.frame({ center: [0, 0, 0], w: Math.max(2.7 * rm, 22), h: Math.max(2.1 * rm, 17), dir: [0.3, 0.42, 1] }, 0.5);
  }
  function scene3() {
    const spin = 1.2 + WE * ts; earth.spin(spin); state(ts);
    stnN.set(Math.cos(LAT) * Math.cos(LON), Math.sin(LAT), -Math.cos(LAT) * Math.sin(LON)).applyAxisAngle(Y, spin).applyQuaternion(earth.tiltG.quaternion); stn.copy(stnN).multiplyScalar(6.371 * 1.004);
    const vis = tv.copy(sat.pos).sub(stn).dot(stnN) > 0; beam.obj.visible = vis; if (vis) beam.set(stn, sat.pos);
    for (const q of refs) (q.inc ? q.p.set(-q.r * 0.7071, q.r * 0.7071 * Math.sin(INC), -q.r * 0.7071 * Math.cos(INC)) : q.p.set(-q.r * 0.7071, 0, q.r * 0.7071)).applyQuaternion(earth.tiltG.quaternion);
  }
  const hms = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), q = Math.floor(s % 60); return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m + ":" + (q < 10 ? "0" : "") + q; };
  function card() { const e = run ? ts - t0 : 0; ce.g.textContent = hms(e); ce.s.textContent = hms(e) + " " + sgn((run ? acc : 0) * 1e6, 3) + " мкс"; ce.r.textContent = sgn(yNow * 86400e6, 2) + " мкс/хоног"; ce.n.textContent = run ? "24 цагийн харьцуулалт явж байна…" : "«24 цаг харьцуулах»-ыг дарж хэмжинэ"; }
  function finish() {
    const kd = X.p.kind, h = +X.p.h, us = acc * 1e6 + 0.02 * gs(), rr = aM() / (RE * 1e3), vv = kd === "hov" ? 0 : Math.sqrt(GM / aM()) / 1e3; run = null;
    X.row([KN[kd], h, rr.toFixed(2), vv.toFixed(2), sgn(us, 2)]); X.plot(KI[kd], +rr.toFixed(3), +us.toFixed(2)); rows.push({ kd, h, rr, us }); X.step(1); if (rows.length >= 3) X.step(2);
    const ob = rows.filter((q) => q.kd === "orb").sort((p, q) => p.rr - q.rr); let zero = null; for (let i = 1; i < ob.length; i++) if (ob[i - 1].us < 0 && ob[i].us >= 0) zero = ob[i - 1].rr + ((ob[i].rr - ob[i - 1].rr) * -ob[i - 1].us) / (ob[i].us - ob[i - 1].us);
    let pair = null; for (const p of rows) if (p.kd === "orb") { const q = rows.find((z) => z.kd === "hov" && z.h === p.h); if (q) pair = [p, q]; } if (pair) X.step(3);
    if (rows.length < 4) return; X.step(4);
    X.result("<b>" + rows.length + " хэмжилт.</b> Нам тойрог замд дагуулын цаг <b>хоцорно</b> (хурд их — харьцангуйн тусгай онолын цагийн удаашрал), өндөрт <b>түрүүлнэ</b> (таталцлын потенциал сул — харьцангуйн ерөнхий онол: таталцлын худгийн гүнд цаг удаан). " + (zero ? "Хоёр нөлөө <b>r ≈ " + zero.toFixed(2) + " R⊕</b> (өндөр ≈ " + fmt.num(Math.round((zero - 1) * RE / 10) * 10, 4) + " км)-д яг тэнцэж байна; онолоор r = 3GM / 2W₀ = 9 545 км = 1.50 R⊕.<br>" : "Тэг огтлолын цэгийг олохын тулд 300 км ба 20 000 км-ийн хооронд (ж: 2 000, 3 000, 4 000 км) дугуй тойрог замд хэмж.<br>") + (pair ? "Ижил өндөрт (" + fmt.num(pair[0].h, 5) + " км): өлгөөтэй цаг " + sgn(pair[1].us, 2) + ", тойрог замын цаг " + sgn(pair[0].us, 2) + " мкс/хоног → зөрүү " + sgn(pair[0].us - pair[1].us, 2) + " мкс/хоног нь цэвэр <b>хурдны нөлөө</b> (−v²/2c²), өлгөөтэй цагийнх нь цэвэр <b>таталцлын нөлөө</b>.<br>" : "Хоёр нөлөөг салгахын тулд нэг өндөрт «Дугуй тойрог зам» ба «Туйлын дээр өлгөөтэй» хоёрыг хэмжиж харьцуул.<br>") + "GPS-ийн өндөрт нийлбэр нь <b>+38.6 мкс/хоног</b>. Залруулахгүй бол байршлын алдаа өдөрт c × 38.6 мкс ≈ <b>11.6 км</b>-ээр хуримтлагдана; иймээс дагуулын цагийн давтамжийг хөөргөхийн өмнө 10.23 МГц-ээс 10.229 999 995 43 МГц болгож зориуд «удаашруулдаг».");
  }
  S.clock.text = () => "Туршилтын хугацаа " + hms(ts) + " · " + KN[X.p.kind];
  return {
    goal: "Эйнштейний онолоор <b>цаг хаа сайгүй ижил явдаггүй</b>: хурдан хөдөлж буй цаг удааширч, таталцлын орны гүнд байгаа цаг мөн удаан явна. Атомын цагтай дагуулыг өөр өөр өндөрт байрлуулж, 24 цагийн дараа газрын цагтай зөрсөн хэмжээг <b>микросекундээр</b> хэмжинэ. Өндрөөс хамаарах муруйгаас хоёр нөлөө тэнцэх цэгийг олж, GPS яагаад харьцангуйн онолгүйгээр ажиллахгүйг тооцно.",
    kit: ["Дэлхий (бодит хэмжээ), Боулдер дахь газрын атомын цаг", "Атомын цагтай дагуул — өндрийг 300–40 000 км-т тохируулна (загварыг томруулсан)", "Гурван горим: дугуй тойрог зам / зууван тойрог зам / туйлын дээр өлгөөтэй", "Цагийн харьцуулагч (нарийвчлал ±0.02 мкс), радио холбоос", "Лавлах тойрог замууд: ОУСС, GPS, геостационар"],
    theory: "Геоид (далайн түвшин) дээрх цагтай харьцуулсан дагуулын цагийн явцын зөрүү:<br><b>Δf/f = (W₀ − GM/r)/c² − v²/(2c²)</b>.<br>Эхний гишүүн — <b>таталцлын (ЕХТО) нөлөө</b>: өндөрт потенциал сул тул цаг хурдан; W₀ = 6.2637×10⁷ м²/с² — геоидын потенциал. Хоёр дахь — <b>хурдны (ХТО) нөлөө</b>: хөдөлж буй цаг удаан.<br>Дугуй тойрог замд v² = GM/r тул Δf/f = (W₀ − 3GM/2r)/c². Тэг болох цэг: r = 3GM/(2W₀) ≈ 9 545 км.<br>GPS (r = 26 560 км, v = 3.87 км/с): +45.7 − 7.2 = <b>+38.6 мкс/хоног</b>. ОУСС (420 км, 7.66 км/с): ≈ −25 мкс/хоног — сансрын нисэгч хагас жилд ≈ 5 мс-ээр «залуу» үлдэнэ.<br>Зууван тойрог замд r, v өөрчлөгдөх тул явцын зөрүү тойрог бүрд хэлбэлзэнэ — Galileo 5, 6 дагуулаар 2018 онд таталцлын улаан шилжилтийг 0.003 %-ийн нарийвчлалтай шалгасан.",
    safety: "Дэлхий бодит хэмжээтэй; дагуулын загварыг олон мянга дахин томруулсан. Дэлхийн таталцлыг цэгэн масс гэж авсан (J₂, Сар, Нарны нөлөөгүй — алдаа &lt; 0.1 %). «Туйлын дээр өлгөөтэй» цаг нь бодлын туршилт (хөдөлгүүрээр барих шаардлагатай); 1976 оны Gravity Probe A пуужин 10 000 км хүртэл босоо нисэж үүнтэй төстэй хэмжилт хийсэн. Зууван замд 24 цаг бүхэл тоон тойрог биш тул үр дүн дугуй замынхаас бага зэрэг зөрнө.",
    steps: ["Өндрийг GPS-ийнх (20 200 км) дээр үлдээгээд «24 цаг харьцуулах»-ыг дар. Дагуулын цаг түрүүлэв үү, хоцров уу?", "Өндрийг 400 км (ОУСС) болгож давт — тэмдэг эсрэгээр болно.", "2 000–5 000 км-ийн хооронд хэд хэмжиж, зөрүү тэг болох өндрийг ол.", "Нэг өндөрт «Туйлын дээр өлгөөтэй» горимоор хэмжиж хурдны ба таталцлын нөлөөг салга.", "Дүгнэлтийг унш. «Зууван тойрог зам»-д агшны явцын зөрүү хэрхэн хэлбэлзэхийг картаас ажигла."],
    params: [
      { k: "h", n: "Өндөр", u: "км", min: 300, max: 40000, step: 100, v: 20200 },
      { k: "kind", n: "Горим", opts: Object.keys(KN).map((k) => [k, KN[k]]), v: "orb" },
      { k: "rate", n: "Цагийн хурд", opts: [[6, "1 с = 6 цаг"], [1, "1 с = 1 цаг"], [0.1, "1 с = 6 мин"]], v: 6 },
    ],
    actions: [{ k: "run", n: "24 цаг харьцуулах", pri: true, icon: "timer" }],
    chart: { x: "Тойрог замын радиус r / R⊕", y: "Цагийн зөрүү, мкс/хоног", type: "scatter", lines: [{ y: 0, n: "зөрүүгүй", c: "#64748b" }], series: [{ n: KN.orb, c: "#2563eb" }, { n: KN.hov, c: "#16a34a" }, { n: KN.ecc, c: "#d97706" }] },
    cols: ["Горим", "Өндөр, км", "r / R⊕", "v, км/с", "Δτ, мкс/хоног"],
    reset() { ts = 0; run = null; acc = 0; rows = []; shape(); scene3(); card(); },
    onParam(k) { if (k !== "rate") { run = null; acc = 0; shape(); X.step(0); } scene3(); card(); },
    onAction() { if (run) return; run = true; acc = 0; t0 = ts; if (+X.p.rate < 6) X.note("24 цаг дуусахыг хүлээнэ үү (цагийн хурдыг «1 с = 6 цаг» болговол 4 секунд)."); },
    tick(dt) {
      let rem = dt * (+X.p.rate) * 3600; while (rem > 1e-9) { let st = Math.min(rem, 120); if (run) st = Math.min(st, t0 + 86400 - ts); state(ts + st / 2); if (run) acc += yNow * st; ts += st; rem -= st; if (run && ts >= t0 + 86400 - 1e-6) { finish(); } }
      scene3(); cardT += dt; if (cardT > 0.1) { cardT = 0; card(); }
    },
    read() { return [["Өндөр", fmt.num(+X.p.h, 5), "км"], ["Одоогийн r", (rNow / 1e3 / RE).toFixed(2), "R⊕"], ["Хурд v", (vNow / 1e3).toFixed(2), "км/с"], ["Таталцлын нөлөө", sgn(((W0 - GM / rNow) / C2) * 86400e6, 2), "мкс/хоног"], ["Хурдны нөлөө", sgn((-(vNow * vNow) / 2 / C2) * 86400e6, 2), "мкс/хоног"], ["Нийлбэр", sgn(yNow * 86400e6, 2), "мкс/хоног"]]; },
    busy: () => !!run,
    snap: () => ({ ts }), load(o) { if (Number.isFinite(o.ts)) ts = o.ts; },
  };
} };

/* ======================= m07 — Цөмийн астрофизик: SN 1987A-ийн нейтрино =======================
   Бодит үзэгдлүүд (эхний үзэгдлээс хойших хугацаа с, позитроны энерги МэВ): Камиоканде-II — Hirata et al. 1987, PRL 58, 1490 (6 дахь нь дэвсгэр шуугиан гэж тооцогддог);
   IMB — Bionta et al. 1987, PRL 58, 1494; Баксан — Alekseev et al. 1988, Phys. Lett. B 205, 209. Тэсрэлт: 1987-02-23 07:35:35 UT; зай 51.4 кпк (Panagia 1999).
   Урвал ν̄ₑ + p → e⁺ + n: σ ≈ 9.52×10⁻⁴⁴·(Eₑ/МэВ)² см². Чөлөөт протоны тоо: ус 6.69×10²⁸ /тонн. Илрүүлэлтийн үр ашиг ε(E) — ойролцоо шугаман загвар.
   Загвар эх үүсвэр: ν̄ₑ-ийн нийт энерги 5×10⁵² эрг, Ферми–Диракийн спектр T = 3.5 МэВ (⟨E⟩ ≈ 11 МэВ). */
const NUD = {
  kam: { n: "Камиоканде-II (Япон, 2.14 кт ус)", s: "Камиоканде-II", lat: 36.42, lon: 137.31, kt: 2.14, np: 1.43e32, eff: (E) => clamp((E - 4.5) / 7.5, 0.05, 0.9), ev: [[0, 20.0], [0.107, 13.5], [0.303, 7.5], [0.324, 9.2], [0.507, 12.8], [0.686, 6.3, 1], [1.541, 35.4], [1.728, 21.0], [1.915, 19.8], [9.219, 8.6], [10.433, 13.0], [12.439, 8.9]] },
  imb: { n: "IMB (АНУ, Охайо, 6.8 кт ус)", s: "IMB", lat: 41.72, lon: -81.27, kt: 6.8, np: 4.55e32, eff: (E) => clamp((E - 14) / 40, 0.05, 0.8), ev: [[0, 38], [0.412, 37], [0.65, 28], [1.141, 39], [1.562, 36], [2.684, 36], [5.01, 19], [5.582, 22]] },
  bak: { n: "Баксан (Кавказ, 0.2 кт сцинтиллятор)", s: "Баксан", lat: 43.28, lon: 42.69, kt: 0.2, np: 1.72e31, eff: (E) => clamp((E - 6) / 8, 0.05, 0.6), ev: [[0, 12.0], [0.435, 17.9], [1.71, 23.5], [7.687, 17.6], [9.099, 20.3]] },
  sk: { n: "Супер-Камиоканде (1996 оноос, 22.5 кт ус) — загвар", s: "Супер-Камиоканде", lat: 36.42, lon: 137.31, kt: 22.5, np: 1.505e33, eff: (E) => clamp((E - 3) / 4, 0.05, 0.95), ev: null } };
const NUS = { sn87: ["SN 1987A — бодит өгөгдөл (51.4 кпк)", "SN 1987A", 51.4], gc: ["Сүүн замын төвийн орчим (8.2 кпк) — загвар", "Галактикийн төв", 8.2], m31: ["Андромедагийн галактик (770 кпк) — загвар", "Андромеда", 770] };
MODES.m07 = { title: "Цөмийн астрофизик", scene: { unit: 1e6, sun: { pos: [100000, 0, 0], r: 696 }, sky: { mw: 0.6 }, ambient: 0.05, clock: { rate: 0, show: true }, far: 3000 }, make(S, X) {
  const T = S.T, JD = SP.jdOf(1987, 2, 23, 7.593), TNU = 3.5, ENB = 5e52, MEV = 1.602e-6, KPC = 3.0857e21, Y = new T.Vector3(0, 1, 0);
  const earth = S.planet("earth", { r: 6.371 }); earth.spin(SP.gmst(JD));
  const sD = (() => { const p = SP.helio("earth", JD); return new T.Vector3(-p[0], -p[2], p[1]).normalize(); })(); S.setSun({ pos: [sD.x * 149600, sD.y * 149600, sD.z * 149600] });
  const q3 = SP.eq2three(83.867 * D2R, -69.27 * D2R), nS = new T.Vector3(q3[0], q3[1], q3[2]).normalize(), uu = new T.Vector3().crossVectors(nS, Y).normalize(), ww = new T.Vector3().crossVectors(nS, uu).normalize();
  const snP = nS.clone().multiplyScalar(600), snGlow = S.glow([snP.x, snP.y, snP.z], { size: 46, color: "#cfe3ff", k: 0.1, fall: 2.4 }); S.mark(() => snP, "SN 1987A (Магелланы Их үүл, 168 000 г.ж.)", { color: "#bfdbfe" }); S.target({ k: "sn", n: "SN 1987A-ийн зүг", pos: [snP.x, snP.y, snP.z], r: 30 });
  for (const sd of [-1, 1]) S.arrow(nS.clone().multiplyScalar(22).addScaledVector(uu, 10 * sd), nS.clone().multiplyScalar(6).addScaledVector(uu, 10 * sd), { color: "#7dd3fc", width: 0.1, opacity: 0.7 });
  const dets = {}, cw = new T.Vector3(), ft = new T.Vector3();
  for (const k of ["kam", "imb", "bak"]) { const d = NUD[k], la = d.lat * D2R, lo = d.lon * D2R, pin = new T.Mesh(new T.SphereGeometry(0.014, 10, 8), new T.MeshBasicMaterial({ color: S.col("#fbbf24") })); pin.position.set(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)).multiplyScalar(1.005); earth.mesh.add(pin);
    const n = new T.Vector3(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)).applyAxisAngle(Y, SP.gmst(JD)).applyQuaternion(earth.tiltG.quaternion), p = n.clone().multiplyScalar(6.371 * 1.01);
    dets[k] = { pin, n, p, chord: Math.max(0, -2 * 6371 * n.dot(nS)), glow: S.glow([p.x, p.y, p.z], { size: 1.3, color: "#7dd3fc", k: 0, fall: 2 }) };
    dets[k].mk = S.mark(() => p, d.s, { color: "#fde68a" }); }
  dets.sk = dets.kam;
  const NSP = S.lo ? 260 : 520, st = sprites(S, NSP, { gain: S.lo ? 2.2 : 2.6, min: 3.4, max: 10 }), rnd = SP.rng(1701), base = []; for (let i = 0; i < NSP; i++) { const r = 13 * Math.sqrt(rnd()), a = TAU * rnd(); base.push([r * Math.cos(a), r * Math.sin(a), 44 * rnd()]); }
  const cv = cardCv(S, "<h5>Детектор</h5><small>сав дотрох Черенковын гэрлийн цагираг — үзэгдэл бүр нэг нейтрино</small>", 260, 96);
  // загвар спектр: илрэх магадлалын нягт ба хүлээгдэх тоо
  function model(dk, D) {
    const d = NUD[dk], flu = ENB / (3.151 * TNU * MEV) / (4 * Math.PI * D * KPC * D * KPC), cdf = [], es = []; let sum = 0;
    for (let E = 1.9; E < 70; E += 0.25) { const ee = E - 1.293, w = (E * E) / (1 + Math.exp(E / TNU)) / (1.803 * TNU * TNU * TNU); sum += w * 9.52e-44 * ee * ee * d.eff(ee) * 0.25; cdf.push(sum); es.push(ee); }
    return { n: d.np * flu * sum, cdf, es, sum };
  }
  let run = null, runs = 0, tv = 0, light = 0, rows = [], lastN = 0, flashes = [];
  function start() {
    const dk = X.p.det, sk = X.p.src, d = NUD[dk], D = NUS[sk][2], real = sk === "sn87" && !!d.ev, rn = SP.rng(1710 + runs * 7 + Object.keys(NUD).indexOf(dk) * 31 + Math.round(D)), g = () => SP.gauss(rn); let ev, n;
    if (real) { ev = d.ev.map((q) => ({ t: q[0], E: q[1], bg: !!q[2] })); n = ev.length; }
    else { const m = model(dk, D); n = m.n < 40 ? (() => { const Lm = Math.exp(-m.n); let k = 0, p = 1; do { k++; p *= rn(); } while (p > Lm); return k - 1; })() : Math.max(0, Math.round(m.n + Math.sqrt(m.n) * g()));
      ev = []; const keep = Math.min(n, 400); for (let i = 0; i < keep; i++) { const u = rn() * m.sum; let lo = 0, hi = m.cdf.length - 1; while (lo < hi) { const md = (lo + hi) >> 1; if (m.cdf[md] < u) lo = md + 1; else hi = md; } ev.push({ t: Math.min(13, -(rn() < 0.7 ? 1.2 : 5.5) * Math.log(1 - rn())), E: Math.max(d === NUD.imb ? 15 : 5, m.es[lo] * (1 + 0.12 * g())), bg: false }); }
      ev.sort((p, q) => p.t - q.t); X.plotSet(3, []); if (sk === "sn87") X.note("1987 онд Супер-Камиоканде байгаагүй — ижил тэсрэлтийг загвараар тооцож үзүүлнэ."); }
    runs++; run = { t: -0.8, ev, i: 0, n, dk, sk, D, real, stepN: Math.max(1, Math.ceil(ev.length / 220)) }; light = 0; lastN = 0; flashes = []; snGlow.material.uniforms.uK.value = 0.1; X.step(1);
  }
  function finish() {
    const d = NUD[run.dk], ev = run.ev.filter((q) => !q.bg), sc = run.n > run.ev.length ? run.n / run.ev.length : 1; let fl = 0, fe = 0, es = 0;
    for (const q of ev) { const w = 1 / (d.np * 9.52e-44 * q.E * q.E * d.eff(q.E)); fl += w; fe += w * (q.E + 1.293); es += q.E; }
    fl *= sc; fe *= sc;
    const A = 4 * Math.PI * run.D * KPC * run.D * KPC, Enb = fe * MEV * A, Et = 6 * Enb;
    X.row([NUS[run.sk][1] + (run.real ? "" : " (загвар)"), d.s, run.D, d.kt, run.n, ev.length ? (es / ev.length).toFixed(1) : "—", ev.length ? (fl / 1e9).toPrecision(3) : "—", ev.length ? (Enb / 1e52).toPrecision(2) : "—", ev.length ? (Et / 1e53).toPrecision(2) : "—"]);
    rows.push({ dk: run.dk, D: run.D, n: run.n, Et, fl, real: run.real }); X.step(2); if (rows.length >= 2) X.step(3); light = 0.001; lastN = run.n; run = null;
    if (rows.length < 2) return; const k = rows.find((q) => q.dk === "kam" && q.real); X.step(4);
    X.result("<b>" + rows.length + " ажиглалт.</b> Үзэгдлийн тоо <b>детекторын масстай шууд, зайн квадраттай урвуу</b> пропорциональ: N ∝ M / D². 51.4 кпк-ийн цаанаас 2 140 тонн усанд ердөө 11–12 нейтрино баригдсан бол 8 кпк-т 40 дахин олон, Андромедаас (770 кпк) бараг нэг ч үгүй.<br>" + (k ? "Камиоканде-II-ийн бодит өгөгдлөөс: ν̄ₑ-ийн урсгал Дэлхий дээр ≈ " + (k.fl / 1e9).toFixed(1) + "×10⁹ см⁻² (таны гарын хумсны талбайгаар хэдэн тэрбум!), бүх 6 төрлийн нейтриногийн нийт энерги <b>≈ " + (k.Et / 1e53).toFixed(1) + "×10⁵³ эрг</b>. " : "«SN 1987A — бодит өгөгдөл» + «Камиоканде-II»-ээр ажиглаж нийт энергийг ол. ") + "Нейтрон одны таталцлын холбоосын энерги 3GM²/5R ≈ 2.6×10⁵³ эрг (1.4 M☉, R = 12 км) — яг ийм хэмжээ. Өөрөөр хэлбэл цөм нурахад ялгарсан энергийн <b>99 %-ийг нейтрино</b> авч оддог; гэрэл ердөө 0.01 %, тэсрэлтийн хөдөлгөөний энерги 1 %.<br>Нейтрино ≈ 10 секундын турш гарсан нь халуун эх нейтрон одноос нейтрино «нэвчин» гарах хугацаа. Гэрэл харин цохилтын долгион одны гадаргад хүрсний дараа — <b>≈ 3 цагийн дараа</b> харагдсан. IMB зөвхөн &gt; 20 МэВ-ийн «сүүл» хэсгийг бүртгэсэн тул түүний энергийн үнэлгээ доогуур гарна; Баксаны 5 үзэгдэл хүлээгдэж байснаас олон (одоо ч маргаантай).");
  }
  function draw(dt) {
    const c = cv.c, w = cv.w, h = cv.h; c.fillStyle = "#04101c"; c.fillRect(0, 0, w, h); c.fillStyle = "#12304a"; for (let i = 0; i < 40; i++) for (let j = 0; j < 11; j++) c.fillRect(5 + i * 6.3, 5 + j * 6.6, 1.6, 1.6);
    for (const f of flashes) { f.a -= dt / 0.9; if (f.a <= 0) continue; c.fillStyle = "rgba(125,211,252," + f.a.toFixed(2) + ")"; for (const p of f.p) c.fillRect(p[0], p[1], 2.2, 2.2); } flashes = flashes.filter((f) => f.a > 0);
    c.fillStyle = "#e2e8f0"; c.font = "11px sans-serif"; c.textAlign = "left"; c.fillText("Үзэгдэл: " + (run ? run.i : lastN) + (run ? " · t = " + Math.max(0, run.t).toFixed(1) + " с" : ""), 6, h - 6);
    cv.head.textContent = NUD[X.p.det].s + " · " + NUS[X.p.src][1];
  }
  function emit(q, idx) {
    const rn = SP.rng(900 + idx * 13), cx = 30 + rn() * 200, cy = 18 + rn() * 44, n = Math.round(clamp(q.E * 1.4, 8, 60)), p = []; for (let i = 0; i < n; i++) { const a = TAU * rn(), r = 15 + 2.5 * SP.gauss(rn); p.push([Math.round((cx + r * Math.cos(a)) / 6.3) * 6.3 + 5, clamp(Math.round((cy + r * 0.8 * Math.sin(a)) / 6.6) * 6.6 + 5, 5, 71)]); }
    flashes.push({ a: 1, p }); if (flashes.length > 14) flashes.shift(); dets[run.dk].glow.material.uniforms.uK.value = 2.2;
    if (idx % run.stepN === 0) X.plot(run.real ? { kam: 0, imb: 1, bak: 2 }[run.dk] : 3, +q.t.toFixed(3), +q.E.toFixed(1));
  }
  let enK = "", enV = 0; const expN = () => { const k = X.p.det + X.p.src; if (k !== enK) { enK = k; enV = model(X.p.det, NUS[X.p.src][2]).n; } return enV; };
  S.clock.text = () => "1987-02-23 07:35:35 UT" + (run ? " + " + Math.max(0, run.t).toFixed(1) + " с" : light > 0 ? " + ≈ 3 цаг: гэрэл хүрч ирэв" : "");
  return {
    goal: "1987 оны 2-р сарын 23-нд Магелланы Их үүлд их масстай одны цөм нурж <b>SN 1987A</b> супернова дэлбэрэв. Гэрлээс 3 цагийн өмнө Дэлхийг <b>нейтриногийн тэсрэлт</b> нэвт гарч, гурван газар доорх детектор нийт 25 нейтрино барьсан нь нейтриногийн одон орны эхлэл болсон. Тэр өдрийн бодит өгөгдлөөр нейтриногийн урсгал, <b>нейтрон од үүсэхэд ялгарсан энерги</b>-ийг тооцож, үзэгдлийн тоо детекторын масс ба зайнаас хэрхэн хамаарахыг судална.",
    kit: ["Дэлхий — 1987-02-23 07:35 UT-ийн бодит байрлал, гэрэлтүүлэг", "Гурван детектор: Камиоканде-II, IMB, Баксан (бодит үзэгдлийн жагсаалт) + Супер-Камиоканде (загвар)", "Нейтриногийн урсгал (Дэлхийг нэвт гарна), SN 1987A-ийн зүг", "Детекторын савны Черенковын гэрлийн зураг, үзэгдлийн тоолуур", "Эх үүсвэрийн зай: 51.4 / 8.2 / 770 кпк"],
    theory: "Төмрийн цөм Чандрасекарын хязгаарыг давахад секундээс бага хугацаанд нурж, протон электронтой нийлэн <b>нейтрон од</b> үүснэ: p + e⁻ → n + νₑ. Халуун эх нейтрон од дулаанаа бүх төрлийн нейтрино–антинейтрино хосоор ≈ 10 секундэд цацруулна.<br>Ялгарах энерги = таталцлын холбоосын энерги: <b>E ≈ 3GM²/5R ≈ 3×10⁵³ эрг</b> — Нар 10 тэрбум жилд гаргах энергиэс 100 дахин их.<br>Усан детекторт: <b>ν̄ₑ + p → e⁺ + n</b>; позитрон усан дахь гэрлийн хурдаас хурдан явж Черенковын гэрлийн конус гаргана. Огтлол σ ≈ 9.5×10⁻⁴⁴·E² см² (E — МэВ) — маш бага тул 10¹⁶ нейтрино тутмын нэг нь л баригдана.<br>Үзэгдэл бүрээс урсгал: Φ = Σ 1 / (N<sub>p</sub>·σ(E<sub>i</sub>)·ε(E<sub>i</sub>)); нийт энерги: E<sub>ν̄</sub> = 4πD²·Σ E<sub>i</sub> / (N<sub>p</sub>σε); зургаан төрөл тэнцүү хуваана гэвэл E<sub>нийт</sub> ≈ 6·E<sub>ν̄</sub>.<br>Гурван детектор бүгд хойд хагас бөмбөрцөгт байсан тул нейтрино <b>Дэлхийг доороос нь нэвтэлж</b> иржээ.",
    safety: "«Бодит өгөгдөл» горимд үзэгдлийн хугацаа, энерги нь нийтлэгдсэн утга. Детекторуудын цаг хоорондоо ±1 с (Баксан −54…+2 с) хүртэл зөрдөг байсан тул гурвын эхлэлийг t = 0-д давхцуулав. Илрүүлэлтийн үр ашиг ε(E) ба огтлолын томьёо ойролцоо — нийт энерги 2 дахин хүртэл алдаатай (бодит дүн шинжилгээнд ч 2–4×10⁵³ эрг). «Загвар» горим: ν̄ₑ-д 5×10⁵² эрг, T = 3.5 МэВ, Пуассоны санамсаргүй тоо; 400-аас олон үзэгдлийг түүвэрлэж зурна. Нейтриногийн хэлбэлзэл, Дэлхийн доторх бодисын нөлөөг тооцоогүй. Урсгалын цэгүүд бүдүүвч.",
    steps: ["Дэлхийн хойд хагаст гурван детекторыг, өмнөд тэнгэрт SN 1987A-ийн зүгийг ол. Нейтрино аль талаас орж ирэх вэ?", "«Тэсрэлтийг ажиглах» — 13 секундын нейтриногийн тэсрэлт (2 дахин хурдасгасан) детекторт бүртгэгдэнэ.", "Детекторыг сольж (IMB, Баксан) давт: график дээр гурван детекторын үзэгдэл хугацаа–энергийн тэнхлэгт бууна.", "Эх үүсвэрийг Галактикийн төв, Андромеда болгож үзэгдлийн тоо зайнаас хэрхэн хамаарахыг хүснэгтээс хар.", "Дүгнэлтээс нийт энергийг уншиж нейтрон одны холбоосын энергитэй харьцуул."],
    params: [
      { k: "det", n: "Детектор", opts: Object.keys(NUD).map((k) => [k, NUD[k].n]), v: "kam" },
      { k: "src", n: "Эх үүсвэр", opts: Object.keys(NUS).map((k) => [k, NUS[k][0]]), v: "sn87" },
    ],
    actions: [{ k: "go", n: "Тэсрэлтийг ажиглах", pri: true, icon: "zap" }],
    chart: { x: "Эхний үзэгдлээс хойших хугацаа, с", y: "Позитроны энерги, МэВ", type: "scatter", series: [{ n: "Камиоканде-II", c: "#2563eb" }, { n: "IMB", c: "#dc2626" }, { n: "Баксан", c: "#16a34a" }, { n: "Загвар", c: "#a855f7" }] },
    cols: ["Эх үүсвэр", "Детектор", "D, кпк", "M, кт", "N үзэгдэл", "⟨E⟩, МэВ", "Φ(ν̄ₑ), 10⁹ см⁻²", "E(ν̄ₑ), 10⁵² эрг", "E нийт, 10⁵³ эрг"],
    reset() { run = null; rows = []; runs = 0; light = 0; lastN = 0; flashes = []; snGlow.material.uniforms.uK.value = 0.1; const p = nS.clone().multiplyScalar(-0.9).addScaledVector(sD, 0.4).normalize().multiplyScalar(36); S.view({ pos: [p.x, p.y, p.z], target: [nS.x * 13, nS.y * 13, nS.z * 13] }, 0); draw(0); },
    onParam() { X.step(0); draw(0); },
    onAction() { if (!run) start(); },
    tick(dt) {
      tv += dt; const fx = run ? (run.t < 0 ? 0 : run.t < 13 ? 0.3 + 0.7 * Math.exp(-run.t / 3.5) : 0.1) : 0.05;
      for (let i = 0; i < NSP; i++) { const b = base[i], s = ((((b[2] - 16 * tv) % 44) + 44) % 44) - 22, x = uu.x * b[0] + ww.x * b[1] + nS.x * s, y = uu.y * b[0] + ww.y * b[1] + nS.y * s, z = uu.z * b[0] + ww.z * b[1] + nS.z * s, k = x * x + y * y + z * z < 41.5 ? 0 : fx; st.set(i, x, y, z, 0.5 * k, 0.9 * k, 1.3 * k, 0.2); } st.up();
      cw.copy(S.V.camera.position).sub(S.root.position); for (const k of ["kam", "imb", "bak"]) { const u = dets[k].glow.material.uniforms.uK; u.value = Math.max(0, u.value - dt * 5); dets[k].mk.show(ft.copy(dets[k].p).dot(cw) > 6.371 * 6.371 * 0.97); }
      if (run) { run.t += dt * 2.2; while (run.i < run.ev.length && run.ev[run.i].t <= run.t) { emit(run.ev[run.i], run.i); run.i++; } if (run.t > 13.4) finish(); }
      if (light > 0 && light < 1) { light = Math.min(1, light + dt / 1.5); snGlow.material.uniforms.uK.value = 0.1 + 1.7 * light; }
      draw(dt);
    },
    read() { const d = NUD[X.p.det], dd = dets[X.p.det]; return [["Детектор", d.s], ["Чөлөөт протон N_p", fmt.sci(d.np, 3)], ["Эх үүсвэрийн зай", NUS[X.p.src][2], "кпк"], ["Хүлээгдэх үзэгдэл (загвар)", expN() < 10 ? expN().toFixed(2) : Math.round(expN())], ["Дэлхийг нэвтэлсэн зам", fmt.num(Math.round(dd.chord / 10) * 10, 4), "км"], ["Бүртгэсэн үзэгдэл", run ? run.i : lastN]]; },
    busy: () => !!run,
    snap: () => ({ n: rows.length }), load() {},
  };
} };

/* ======================= m08 — Сансрын соронзон орон: Фарадейн эргэлт =======================
   Пульсарын өгөгдөл (галактикийн уртраг l, өргөрөг b, зай кпк, DM пк/см³, RM рад/м²) — ATNF Pulsar Catalogue (Manchester et al. 2005, AJ 129, 1993);
   эх сурвалж: psrcat вэб хувилбар (2026-12-д авсан Gl, Gb, Dist, DM, RM; дугуйрсан);
   зай нь параллакс эсвэл DM-ийн загвараар (±20–30 %). χ = χ₀ + RM·λ²; RM = 0.812·∫nₑB∥dl; DM = ∫nₑdl; ⟨B∥⟩ = 1.232·RM/DM мкГс. Δt = 4.149 мс·DM·(ν₁⁻² − ν₂⁻²), ν — ГГц.
   Орон нутгийн орон: ≈ 2 мкГс, l ≈ 82°-ын зүг (цагийн зүүний дагуу), Нумын гарт урвуу (Han et al. 2006, ApJ 642, 868). Нарны галактик төвөөс зай 8.2 кпк. */
const PSR = [["B0329+54", 145.0, -1.2, 1.68, 26.76, -64.3], ["B0809+74", 140.0, 31.6, 0.43, 5.75, -14.0], ["B1919+21", 55.8, 3.5, 0.3, 12.44, -15.4], ["B1929+10", 47.4, -3.9, 0.31, 3.18, -6.95], ["B2016+28", 68.1, -4.0, 0.98, 14.2, -33.7],
  ["B2217+47", 98.4, -7.6, 2.38, 43.5, -36.4], ["B0628-28", 237.0, -16.8, 0.32, 34.6, 44.0], ["B0833-45 (Дарвуул)", 263.6, -2.8, 0.28, 67.8, 31.4], ["B0740-28", 243.8, -2.4, 2.0, 73.8, 150.0]];
const FBAND = { L: ["1.3–1.5 ГГц", 1.3, 1.5, 0.05], P: ["300–400 МГц", 0.3, 0.4, 0.3] };
MODES.m08 = { title: "Сансрын соронзон орон", scene: { unit: 3.0857e19, sky: { stars: false, mw: 0 }, clock: { rate: 0, show: false }, fly: { k: 0.8 }, bloom: 0.8 }, make(S, X) {
  const T = S.T, gs = gz(1801), Y = new T.Vector3(0, 1, 0), SUN = new T.Vector3(-8.2, 0, 0), NSEG = 180, NCH = 8;
  S.V.scene.background = new T.Color(0x000000);
  { const gx = S.galaxy({ type: "barred", r: 15, arms: 4, wind: 4.2, seed: 11, n: S.lo ? 25000 : 90000 }); if (gx.stars && gx.stars.u && gx.stars.u.uClamp) gx.stars.u.uClamp.value.y *= 0.45; } S.target({ k: "gc", n: "Галактикийн төв", pos: [0, 0, 0], r: 2 });
  const sun = anchor(S, "sun", "Нар · радио дуран", [SUN.x, 0, 0], 0.25, "#fde047", 9); S.glow(sun, { size: 0.09, color: "#fde047", k: 1 });
  const dirLB = (l, b) => new T.Vector3(Math.cos(b * D2R) * Math.cos(l * D2R), Math.sin(b * D2R), -Math.cos(b * D2R) * Math.sin(l * D2R));
  const ps = PSR.map((q, i) => { const p = SUN.clone().addScaledVector(dirLB(q[1], q[2]), q[3]), b = anchor(S, "p" + i, "PSR " + q[0], [p.x, p.y, p.z], 0.12, "#a5f3fc", 5, { psr: i }); S.glow(b, { size: 0.07, color: "#a5f3fc", k: 0.9 }); S.line([p, SUN], { color: "#67e8f9", opacity: 0.22 }); return { q, p, b, chi0: (i * 37 % 180) * D2R, done: null }; });
  const fieldG = new T.Group(); S.root.add(fieldG);
  for (const R of [6.4, 7.6, 8.8, 10]) for (let k = -2; k <= 2; k++) { const ph = Math.PI + (k * 0.62) / R * 2.2, sg = R < 7 ? -1 : 1, c = new T.Vector3(R * Math.cos(ph), 0, R * Math.sin(ph)), t = new T.Vector3(-Math.sin(ph), 0, Math.cos(ph)).multiplyScalar(sg).addScaledVector(c, (-0.14 * sg) / R).normalize(); S.arrow(c.clone().addScaledVector(t, -0.3), c.clone().addScaledVector(t, 0.3), { color: sg > 0 ? "#4ade80" : "#fb923c", width: 0.02, parent: fieldG, opacity: 0.7 }); }
  const rg = new T.BufferGeometry(), rp = new Float32Array((NSEG + 1) * 6), rc = new Float32Array((NSEG + 1) * 6), ri = []; for (let i = 0; i < NSEG; i++) ri.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  for (let i = 0; i <= NSEG; i++) { const s = i / NSEG; for (let j = 0; j < 2; j++) { rc[(2 * i + j) * 3] = j ? 0.2 : 1; rc[(2 * i + j) * 3 + 1] = j ? 0.75 : 0.85; rc[(2 * i + j) * 3 + 2] = j ? 1 : 0.3 + 0.2 * s; } }
  rg.setAttribute("position", new T.BufferAttribute(rp, 3)); rg.setAttribute("color", new T.BufferAttribute(rc, 3)); rg.setIndex(ri);
  const ribbon = new T.Mesh(rg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); ribbon.frustumCulled = false; ribbon.renderOrder = 7; S.root.add(ribbon);
  const midP = new T.Vector3(), ax = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), cc = new T.Vector3(), mk = S.mark(() => midP, "", { color: "#fde68a" });
  const cv = cardCv(S, "<h5>Хүлээн авагч</h5><small>суваг бүрд: импульс ирэх хугацаа (дисперс) ба туйлшралын хавтгай</small>", 260, 108);
  let cur = ps[0], scan = null, last = null, rows = 0;
  const lam2 = (f) => Math.pow(0.299792458 / f, 2), chans = () => { const b = FBAND[X.p.band] || FBAND.L; return Array.from({ length: NCH }, (_, i) => b[2] - ((b[2] - b[1]) * i) / (NCH - 1)); };
  function build() {
    const L = cur.p.distanceTo(SUN), tw = cur.q[5] * (+X.p.lam) * (+X.p.lam), w = clamp(0.045 * L, 0.03, 0.09); ax.copy(SUN).sub(cur.p).normalize(); e1.crossVectors(ax, Y).normalize(); e2.crossVectors(ax, e1);
    for (let i = 0; i <= NSEG; i++) { const s = i / NSEG, ch = cur.chi0 + tw * s, cx = Math.cos(ch) * w, sx = Math.sin(ch) * w; cc.copy(cur.p).lerp(SUN, s); for (let j = 0; j < 2; j++) { const sg = j ? -1 : 1, o = (2 * i + j) * 3; rp[o] = cc.x + sg * (e1.x * cx + e2.x * sx); rp[o + 1] = cc.y + sg * (e1.y * cx + e2.y * sx); rp[o + 2] = cc.z + sg * (e1.z * cx + e2.z * sx); } }
    rg.attributes.position.needsUpdate = true; midP.copy(cur.p).lerp(SUN, 0.5).addScaledVector(Y, 0.3); mk.set("туйлшралын хавтгай " + Math.abs(tw / TAU).toFixed(1) + " эргэлт (λ = " + (+X.p.lam).toFixed(2) + " м)"); S.V.wake();
  }
  function draw() {
    const c = cv.c, w = cv.w, h = cv.h, fs = chans(), b = FBAND[X.p.band] || FBAND.L, dmax = 4.149 * cur.q[4] * (1 / (b[1] * b[1]) - 1 / (b[2] * b[2])) || 1; c.fillStyle = "#05070c"; c.fillRect(0, 0, w, h); c.font = "9px sans-serif";
    for (let i = 0; i < NCH; i++) { const y = 6 + i * 11.5, dl = 4.149 * cur.q[4] * (1 / (fs[i] * fs[i]) - 1 / (b[2] * b[2])), x = 44 + (dl / dmax) * 130, on = !scan || i < scan.i; c.fillStyle = "#64748b"; c.textAlign = "left"; c.fillText((fs[i] * 1000).toFixed(0) + " МГц", 2, y + 7); c.fillStyle = "#0f2238"; c.fillRect(44, y, 150, 8);
      if (on) { c.fillStyle = "#7dd3fc"; c.fillRect(x, y, 5, 8); const ch = cur.chi0 + cur.q[5] * lam2(fs[i]); c.strokeStyle = "#fde68a"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(222 - 9 * Math.cos(ch), y + 4 + 4 * Math.sin(ch)); c.lineTo(222 + 9 * Math.cos(ch), y + 4 - 4 * Math.sin(ch)); c.stroke(); } }
    c.fillStyle = "#94a3b8"; c.textAlign = "center"; c.fillText("хоцрогдол 0 … " + dmax.toFixed(dmax < 10 ? 1 : 0) + " мс →", 119, h - 3); c.fillText("χ", 222, h - 3); cv.head.textContent = "PSR " + cur.q[0];
  }
  function finish() {
    const b = FBAND[X.p.band] || FBAND.L, pts = scan.pts, f = linfit(pts.map((q) => [q[0], q[1] * D2R])); let rs = 0; for (const q of pts) rs += Math.pow(q[1] * D2R - (f.k * q[0] + f.b), 2); const rms = Math.sqrt(rs / pts.length) * R2D; scan = null;
    if (rms > 9) { X.note("Туйлшралын өнцөг суваг хооронд 90°-аас их эргэж байна (тааруулалтын үлдэгдэл " + rms.toFixed(0) + "°): хэмжилт олон утгатай. Өндөр давтамжийн зурвас (1.3–1.5 ГГц) сонго."); return; }
    const dt = 4.149 * cur.q[4] * (1 / (b[1] * b[1]) - 1 / (b[2] * b[2])) + b[3] * gs(), DM = dt / (4.149 * (1 / (b[1] * b[1]) - 1 / (b[2] * b[2]))), RM = f.k, Bp = (1.232 * RM) / DM;
    X.row(["PSR " + cur.q[0], cur.q[1].toFixed(0), b[0], dt.toFixed(dt < 20 ? 2 : 1), DM.toFixed(1), sgn(RM, 1), sgn(Bp, 2), Bp > 0 ? "бидэн рүү" : "биднээс цааш"]); cur.done = Bp; cur.rm = RM; last = { RM, DM, Bp }; rows++; X.step(2);
    const d = ps.filter((q) => q.done != null); if (d.length >= 2) X.step(3); if (d.length < 4) return; X.step(4);
    const q12 = d.filter((q) => q.q[1] < 180), q34 = d.filter((q) => q.q[1] >= 180), mean = (a) => a.reduce((s, q) => s + q.done, 0) / (a.length || 1), ma = d.reduce((s, q) => s + Math.abs(q.done), 0) / d.length;
    X.result("<b>" + d.length + " пульсар: |⟨B∥⟩|-ийн дундаж = " + ma.toFixed(1) + " мкГс</b> — Дэлхийн соронзон орноос (≈ 0.5 Гс) 200 000 дахин сул ч хэдэн мянган гэрлийн жилийг хамарсан, эмх цэгцтэй орон.<br>" + (q12.length && q34.length ? "Уртраг l = 0–180°-ын пульсаруудад ⟨B∥⟩ = " + sgn(mean(q12), 1) + " мкГс (орон биднээс цааш), l = 180–360°-д " + sgn(mean(q34), 1) + " мкГс (бидэн рүү). Тэмдэг ингэж солигдох нь"
        : "Уртраг " + (q12.length ? "l = 0–180°-ын пульсаруудад ⟨B∥⟩ = " + sgn(mean(q12), 1) + " мкГс (орон биднээс цааш)" : "l = 180–360°-ын пульсаруудад ⟨B∥⟩ = " + sgn(mean(q34), 1) + " мкГс (бидэн рүү)") + "; нөгөө хагасын (" + (q12.length ? "l = 180–360°" : "l = 0–180°") + ") пульсарыг хараахан хэмжээгүй — тэдгээрийг хэмжвэл ⟨B∥⟩-ийн тэмдэг эсрэг гарна. Ингэж тэмдэг солигдох нь") + " Нарны орчмын орон <b>l ≈ 80–90°-ын зүг — спираль гарын дагуу, галактикийн эргэлтийн чиглэлд</b> чиглэснийг харуулна. «Орны загвар»-ыг асааж сумтай харьцуул (улбар шар — дотоод Нумын гарт чиглэл урвуу).<br>Энергийн нягт B²/8π ≈ " + ((ma * ma * 1e-12) / (8 * Math.PI) * 6.242e11).toFixed(2) + " эВ/см³ нь сансрын цацраг ба оддын гэрлийн энергийн нягттай ойролцоо — соронзон орон од хоорондын хийн хөдөлгөөн, од үүсэхэд жинтэй нөлөөлнө. RM их боловч ⟨B⟩ дундаж гарсан пульсар (ж: B0740−28) нягт ионжсон үүл (Гум мананцар)-ийн цаана байгаа.");
  }
  S.nav.onPick = (b) => { if (b && b.data && Number.isFinite(b.data.psr)) { X.setParam("psr", b.data.psr); cur = ps[b.data.psr]; build(); draw(); return false; } };
  return {
    goal: "Од хоорондын орон зайг нэвт <b>сул соронзон орон</b> оршдог; түүнийг шууд хэмжих боломжгүй. Харин пульсарын туйлширсан радио долгион ионжсон хий, соронзон орныг туулахдаа туйлшралын хавтгай нь эргэдэг (<b>Фарадейн эргэлт</b>), бага давтамжийн импульс хоцордог (<b>дисперс</b>). Бодит 9 пульсарын энэ хоёр хэмжигдэхүүнээс харааны шугамын дагуух <b>дундаж орон ⟨B∥⟩</b>-ийг, тэмдгээс нь Сүүн замын орны чиглэлийг тогтооно.",
    kit: ["Сүүн замын загвар (1 нэгж = 1 кпк), Нар галактик төвөөс 8.2 кпк", "Бодит 9 пульсар (ATNF каталог) — байрлал, зай", "Радио дуран: 8 сувагтай 2 зурвас, туйлшрал хэмжигч", "Туйлшралын хавтгайн эргэлтийг үзүүлэх тууз (λ-г өөрчилнө)", "Орны загварын сум (хариу шалгах)"],
    theory: "<b>Фарадейн эргэлт:</b> χ = χ₀ + RM·λ². Эргэлтийн хэмжүүр RM = 0.812·∫n<sub>e</sub>·B<sub>∥</sub>·dl (рад/м²; n<sub>e</sub> — см⁻³, B — мкГс, l — пк). Орон ажиглагч руу чиглэсэн бол RM &gt; 0.<br><b>Дисперс:</b> импульсийн хоцрогдол Δt = 4.149 мс × DM × (ν₁⁻² − ν₂⁻²) (ν — ГГц), DM = ∫n<sub>e</sub>·dl (пк/см³).<br>Хоёрын харьцаанд электроны нягт хураагдана: <b>⟨B<sub>∥</sub>⟩ = 1.232·RM / DM</b> (мкГс).<br>χ-г λ²-аас хамааруулсан графикийн налуу = RM. Туйлшралын өнцөг 180°-аар давтагддаг тул суваг хооронд 90°-аас их эргэвэл хэмжилт олон утгатай болно — RM их пульсарт богино долгион (өндөр давтамж), бага RM-д урт долгион тохиромжтой.<br>Сүүн замын орон ≈ 2 мкГс; 1 мкГс = 10⁻¹⁰ Тл.",
    safety: "Пульсарын DM, RM нь ATNF каталогийн утга (дугуйрсан); зай ±20–30 % алдаатай. Хэмжилтийн шуугиан: туйлшралын өнцөг ±1.5°, хугацаа ±0.05 мс (L зурвас), ±0.3 мс (P зурвас). ⟨B∥⟩ нь электроны нягтаар жигнэсэн дундаж — орон замын дагуу чиглэлээ сольж байвал бодит хүчнээс бага гарна. Туузан дахь эргэлтийг замын дагуу жигд гэж үзүүлсэн. Галактикийн дүрс ба орны сум бүдүүвч загвар; Дэлхийн ионосферийн эргэлтийг (1–3 рад/м²) хассан.",
    steps: ["Пульсар сонго (жагсаалтаас эсвэл дүрс дээр дарж). Туузаар туйлшралын хавтгай замын турш хэрхэн эргэхийг хар; λ-г өсгөвөл эргэлт λ²-аар өснө.", "«Хэмжих» — 8 сувагт импульсийн хоцрогдол ба туйлшралын өнцөг хэмжигдэж, график дээр χ(λ²) шулуун гарна.", "Хүснэгтээс DM, RM, ⟨B∥⟩ = 1.232·RM/DM-ийг унш. Тэмдэг нь орны чиглэлийг заана.", "Уртраг l өөр 4-өөс доошгүй пульсарт давт (RM бага бол 300–400 МГц зурвас илүү нарийн).", "Дүгнэлтээс орны хүч, чиглэлийг уншиж «Орны загвар»-тай харьцуул."],
    params: [
      { k: "psr", n: "Пульсар", opts: PSR.map((q, i) => [i, "PSR " + q[0] + " · l = " + q[1].toFixed(0) + "°"]), v: 0 },
      { k: "band", n: "Давтамжийн зурвас", opts: Object.keys(FBAND).map((k) => [k, FBAND[k][0]]), v: "L" },
      { k: "lam", n: "Туузын долгионы урт λ", u: "м", min: 0.05, max: 1, step: 0.01, v: 0.21 },
      { k: "field", n: "Орны загвар (сум)", bool: true, v: false },
    ],
    actions: [{ k: "meas", n: "Хэмжих", pri: true, icon: "plus" }],
    chart: { x: "λ², м²", y: "Туйлшралын өнцөг χ, °", type: "scatter", fit: true, series: [{ n: "Суваг", c: "#dc2626" }] },
    cols: ["Пульсар", "l, °", "Зурвас", "Δt, мс", "DM, пк/см³", "RM, рад/м²", "⟨B∥⟩, мкГс", "Орны чиглэл"],
    reset() { for (const q of ps) q.done = q.rm = null; cur = ps[+X.p.psr] || ps[0]; scan = null; last = null; rows = 0; fieldG.visible = !!X.p.field; build(); draw(); S.frame({ center: [SUN.x + 0.2, 0, 0.1], w: 6.4, h: 4.3, dir: [0.05, 1, 0.75] }, 0); },
    onParam(k, v) { if (k === "psr") { cur = ps[+v] || ps[0]; scan = null; X.step(0); } if (k === "field") fieldG.visible = !!v; if (k === "band") scan = null; build(); draw(); },
    onAction() { if (scan) return; X.plotClear(); scan = { i: 0, t: 0, pts: [], prev: null }; X.step(1); },
    tick(dt) {
      if (!scan) return; scan.t += dt; const fs = chans();
      while (scan && scan.t >= 0.22) { scan.t -= 0.22; const l2 = lam2(fs[scan.i]); let ch = (cur.chi0 + cur.q[5] * l2) * R2D + 1.5 * gs(); ch = ((ch % 180) + 180) % 180; if (scan.prev != null) while (ch - scan.prev > 90) ch -= 180; if (scan.prev != null) while (ch - scan.prev < -90) ch += 180; scan.prev = ch; scan.pts.push([l2, ch]); X.plot(0, +l2.toFixed(4), +ch.toFixed(1)); scan.i++; draw(); if (scan.i >= NCH) finish(); }
    },
    read() { const L = cur.p.distanceTo(SUN); return [["Пульсар", "PSR " + cur.q[0]], ["Галактикийн координат", "l = " + cur.q[1].toFixed(1) + "°, b = " + cur.q[2].toFixed(1) + "°"], ["Зай", L.toFixed(2), "кпк"], ["Туузын эргэлт RM·λ²", cur.done != null ? (cur.rm * X.p.lam * X.p.lam).toFixed(1) : "хэмжээгүй", cur.done != null ? "рад" : ""], ["Сүүлийн ⟨B∥⟩", cur.done == null ? "—" : sgn(cur.done, 2), cur.done == null ? "" : "мкГс"], ["Хэмжсэн пульсар", ps.filter((q) => q.done != null).length]]; },
    busy: () => !!scan,
    snap: () => ({ i: ps.indexOf(cur) }), load() {},
  };
} };

/* ======================= m09 — Сансрын плазм: Хавчны мананцар дахь синхротрон электрон =======================
   Хавчны мананцар (M1): SN 1054-ийн үлдэгдэл, зай ≈ 2 кпк, голч ≈ 3.4 пк; дундаж орон ≈ 125 мкГс (Meyer et al. 2010, A&A 523, A2 — ойролцоо); пульсарын эргэлтийн
   алдагдал 4.6×10³⁸ эрг/с. r_L = γmₑc·sin α/(eB); T = 2πγmₑ/(eB); ν_c = (3/2)·γ²·(eB/2πmₑ)·sin α; t хөрөх = 4πmₑc/(σ_T·γ·B²·sin²α) = 5.16×10⁸ с/(γ·B²[Гс]·sin²α).
   mₑ = 9.109×10⁻³¹ кг, e = 1.602×10⁻¹⁹ Кл (CODATA). Дэвсгэр зураг: static/space/img_crab.webp (NASA/ESA Хаббл). */
MODES.m09 = { title: "Сансрын плазм", scene: { unit: C.AU, sky: { mw: 0.3 }, clock: { rate: 0, show: true }, far: 40000, bloom: 0.7 }, make(S, X) {
  const T = S.T, gs = gz(1901), ME = 9.1093837e-31, QE = 1.602176634e-19, NT = 240, OMV = TAU / 3;
  S.picture("img_crab", { size: 11000, pos: [-6200, -2000, -7000], opacity: 0.4 }); anchor(S, "psr", "Хавчны пульсар (эрчим хүчний эх үүсвэр)", [-6000, -1900, -6800], 120, "#bfdbfe", 3);
  const G = new T.Group(); S.root.add(G);
  { const seg = []; for (const y of [-2.6, 0, 2.6]) for (const z of [-2.6, 0, 2.6]) for (let x = -60; x < 60; x += 3) { seg.push([x, y, z], [x + 3, y, z]); if (x % 6 === 0) seg.push([x + 0.5, y, z], [x, y + 0.18, z], [x + 0.5, y, z], [x, y - 0.18, z]); } S.line(seg, { color: "#93c5fd", opacity: 0.85, segments: true, parent: G }); }
  const trail = S.line(Array.from({ length: NT }, () => [0, 0, 0]), { color: "#fde68a", opacity: 0.9, parent: G }); trail.frustumCulled = false;
  const dot = sprites(S, 1, { parent: G, min: 9, max: 13, gain: 2, depthTest: false }); dot.set(0, 0, 1, 0, 1.2, 1.1, 0.7, 1); dot.up();
  const cone = new T.Mesh(new T.ConeGeometry(0.2, 4, 24, 1, true), new T.MeshBasicMaterial({ color: S.col("#c4b5fd"), transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); cone.geometry.translate(0, -2, 0); cone.renderOrder = 7; G.add(cone);
  const ring = S.circle(1, { normal: [1, 0, 0], color: "#4ade80", opacity: 0.6, n: 128 }), ringP = new T.Vector3(0, -1.08, 0); S.mark(() => ringP, "1 а.н. — Дэлхийн тойрог замын радиус", { color: "#86efac" });
  const el = anchor(S, "e", "Электрон", [0, 1, 0], 1, "#fde68a", 8), obs = anchor(S, "obs", "Ажиглагч дуран (томруулсан)", [10, 0, 5], 1, "#f8fafc", 6), om = satModel(S); obs.g.add(om);
  const fP = new T.Vector3(), vv = new T.Vector3(), DWN = new T.Vector3(0, -1, 0); S.mark(() => fP, "B — соронзон орны шугам", { color: "#93c5fd" });
  const cv = cardCv(S, "<h5>Синхротрон цацрал</h5><small>нэг электроны спектр · шар зураас — ν_c · доор — ажиглагчид ирэх импульс</small>", 260, 112);
  let ph = 0, tReal = 0, flash = 0, meas = null, rows = [], P = null, lastKey = "";
  function phys() {
    const g = Math.pow(10, +X.p.lg), Bt = +X.p.B * 1e-10, a = +X.p.al * D2R, sa = Math.sin(a), rL = (g * ME * C.c * sa) / (QE * Bt), Tg = (TAU * g * ME) / (QE * Bt), nug = (QE * Bt) / (TAU * ME), nuc = 1.5 * g * g * nug * sa, BG = +X.p.B * 1e-6;
    return { g, a, sa, cot: Math.cos(a) / Math.max(sa, 1e-6), rL, rAU: rL / C.AU, Tg, nuc, tc: 5.16e8 / (g * BG * BG * sa * sa), XL: Math.max(6, 1.25 * TAU * Math.cos(a) / Math.max(sa, 1e-6)) };
  }
  const band = (nu) => (nu < 3e11 ? "радио" : nu < 4e14 ? "хэт улаан" : nu < 7.5e14 ? "үзэгдэх гэрэл" : nu < 3e16 ? "хэт ягаан" : nu < 3e19 ? "рентген" : "гамма");
  function setup(frame) {
    P = phys(); G.scale.setScalar(P.rAU); el.setR(P.rAU * 0.002); el.rExt = P.rAU; obs.setR(P.rAU * 0.004); obs.rExt = P.rAU * 1.5; om.scale.setScalar(P.rAU * 0.07);
    obs.pos.set(Math.cos(P.a) * 5.5, 0, Math.sin(P.a) * 5.5).multiplyScalar(P.rAU); om.quaternion.setFromUnitVectors(DWN, vv.copy(obs.pos).normalize().negate()); fP.set(-P.XL * 0.5, 0.3, 2.6).multiplyScalar(P.rAU);
    if (frame) { const w = Math.max(13, 2.3 * P.XL) * P.rAU; S.frame({ center: [0, 0, 0], w, h: w * 0.6, dir: [0.62, 0.36, 0.7] }, 0.4); } move(); lastKey = "";
  }
  function move() {
    const xc = P.cot * ph, wrap = (x) => ((((x + P.XL) % (2 * P.XL)) + 2 * P.XL) % (2 * P.XL)) - P.XL, x0 = wrap(xc), p = trail.geometry.attributes.position; let dead = false, lx = x0, ly = Math.cos(ph), lz = Math.sin(ph);
    for (let k = 0; k < NT; k++) { const f = ph - k * 0.055, x = x0 - P.cot * k * 0.055; if (x < -P.XL || f < 0) dead = true; if (!dead) { lx = x; ly = Math.cos(f); lz = Math.sin(f); } p.setXYZ(k, lx, ly, lz); } p.needsUpdate = true;
    const y = Math.cos(ph), z = Math.sin(ph); dot.set(0, x0, y, z, 1.3, 1.15, 0.7, 1); dot.up(); el.pos.set(x0, y, z).multiplyScalar(P.rAU);
    vv.set(P.cot, -Math.sin(ph), Math.cos(ph)).normalize(); cone.position.set(x0, y, z); cone.quaternion.setFromUnitVectors(DWN, vv); cone.material.opacity = 0.16 + 0.5 * flash;
  }
  function draw() {
    const key = P.nuc.toPrecision(4) + "|" + (flash > 0.02 ? Math.round(flash * 10) : 0); if (key === lastKey) return; lastKey = key; const c = cv.c, w = cv.w, h = cv.h, xo = (l) => ((l - 6) / 17) * w, lc = lg(P.nuc);
    c.fillStyle = "#05070c"; c.fillRect(0, 0, w, h); c.font = "9px sans-serif"; c.textAlign = "center";
    for (const [a, b, n, col] of [[6, 11.5, "радио", "#1e3a5f"], [11.5, 14.6, "хэт улаан", "#5b1f1f"], [14.6, 14.9, "", "#3f6212"], [14.9, 16.5, "х.ягаан", "#4c1d95"], [16.5, 19.5, "рентген", "#134e4a"], [19.5, 23, "гамма", "#3f3f46"]]) { c.fillStyle = col; c.fillRect(xo(a), 0, xo(b) - xo(a), 14); c.fillStyle = "#cbd5e1"; if (n) c.fillText(n, (xo(a) + xo(b)) / 2, 10); }
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < w; i++) { const x = Math.pow(10, 6 + (i / w) * 17 - lc), F = 1.8 * Math.pow(x, 1 / 3) * Math.exp(-x), yy = 74 - 54 * clamp(F / 0.92, 0, 1); if (i) c.lineTo(i, yy); else c.moveTo(i, yy); } c.stroke();
    c.strokeStyle = "#fde047"; c.beginPath(); c.moveTo(xo(lc), 16); c.lineTo(xo(lc), 76); c.stroke(); c.fillStyle = "#94a3b8"; for (let l = 8; l <= 22; l += 2) c.fillText("10" + String(l).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]), xo(l), 86);
    c.fillStyle = "#0f2238"; c.fillRect(0, 92, w, 16); c.fillStyle = "#c4b5fd"; for (let k = 0; k < 6; k++) c.fillRect(18 + k * 44, 94, 1.6, 12); c.fillStyle = "rgba(253,230,138," + flash.toFixed(2) + ")"; c.fillRect(0, 92, w, 16);
    c.fillStyle = "#cbd5e1"; c.textAlign = "right"; c.fillText("үе " + fmt.time(P.Tg, 3) + " →", w - 4, 103);
  }
  function record() {
    const r = P.rAU * (1 + 0.01 * gs()), tg = P.Tg * (1 + 0.01 * gs()), nu = P.nuc * (1 + 0.02 * gs()), yr = P.tc / C.YEAR;
    X.row([fmt.sci(P.g, 2), (+X.p.B).toFixed(0), (+X.p.al).toFixed(0), r < 0.01 ? fmt.num(r * C.AU / 1e3, 3) + " км" : fmt.num(r, 3) + " а.н.", fmt.time(tg, 3), fmt.sci(nu, 3), band(nu), yr >= 1 ? fmt.num(yr, 3) + " жил" : fmt.time(P.tc, 2)]);
    X.plot(0, +lg(P.g).toFixed(2), +lg(nu).toFixed(3)); rows.push({ lg: lg(P.g), ln: lg(nu), B: +X.p.B, al: +X.p.al, r, tc: yr, g: P.g }); X.step(1); if (rows.length >= 2) X.step(2);
    const same = rows.filter((q) => q.B === +X.p.B && q.al === +X.p.al), f = same.length >= 3 ? linfit(same.map((q) => [q.lg, q.ln])) : null; if (rows.length >= 3) X.step(3); if (rows.length < 4 || !f) return; X.step(4);
    const xr = rows.filter((q) => q.ln > 16.5 && q.ln < 19.5).sort((p, q) => p.tc - q.tc)[0];
    X.result("<b>B = " + (+X.p.B) + " мкГс, α = " + (+X.p.al) + "°-д хэмжсэн " + same.length + " цэг: lg ν<sub>c</sub> = " + f.k.toFixed(2) + "·lg γ + " + f.b.toFixed(2) + "</b> — налуу ≈ 2, өөрөөр хэлбэл <b>ν<sub>c</sub> ∝ γ²</b>. Ларморын радиус харин γ-тай шууд, B-тэй урвуу пропорциональ (r<sub>L</sub> ∝ γ/B): хүснэгтээс шалга.<br>Хавчны мананцрын <b>үзэгдэх гэрлийг</b> γ ≈ 10⁶ (0.5 ТэВ), <b>рентген туяаг</b> γ ≈ 10⁷–10⁸ электрон гаргадаг; тэдгээрийн тойрог Нарны аймгийн хэмжээтэй. Энэ бол термоядрын бус, <b>соронзон оронд эргэлдэх релятив плазмын</b> гэрэл — тиймээс мананцрын гэрэл хүчтэй туйлширсан байдаг.<br>" + (xr ? "Рентген гаргагч электрон (γ = " + fmt.sci(xr.g, 2) + ") энергийнхээ талыг ≈ " + fmt.num(xr.tc, 2) + " жилд алдана — мананцрын нас (970 жил)-аас хамаагүй богино. " : "γ-г 10⁷·⁵ болгож рентген гаргагч электроны хөрөх хугацааг хэмжээд мананцрын нас (970 жил)-тай харьцуул. ") + "Иймээс электронуудыг хэн нэгэн <b>тасралтгүй хурдасгаж</b> байх ёстой: төвийн пульсар эргэлтээ удаашруулж 4.6×10³⁸ эрг/с чадлаар релятив плазмын салхи үлээж байдаг.");
  }
  S.clock.text = () => "Бодит хугацаа " + fmt.time(tReal, 3) + " · нэг эргэлт = " + fmt.time(P ? P.Tg : 1, 3);
  return {
    goal: "Хавчны мананцар термоядрын урвалгүй мөртлөө радиогоос гамма туяа хүртэл гэрэлтдэг. Шалтгаан нь <b>соронзон оронд эргэлдэх релятив электрон</b> — сансрын плазмын хамгийн түгээмэл цацрал болох <b>синхротрон</b>. Нэг электроныг мананцрын орон руу оруулж, мушгиа замын <b>Ларморын радиус</b>, эргэх үе, цацрагийн <b>онцлог давтамж ν<sub>c</sub></b>-г энерги (γ), орны хүч (B)-ээс хамааруулан хэмжиж, ν<sub>c</sub> ∝ γ²B хуулийг гаргана.",
    kit: ["Хавчны мананцрын доторх жигд соронзон орон (цэнхэр шугам), дэвсгэрт Хабблын зураг", "Туршилтын электрон: Лоренцын үржигдэхүүн γ = 10⁴ … 10⁸·⁵", "Замын мөр, цацрагийн конус (хөдөлгөөний дагуу), ажиглагч дуран", "Масштабын цагираг: 1 а.н.", "Спектрометр ба импульсийн бүртгэгч"],
    theory: "Соронзон оронд цэнэгт бөөм Лоренцын хүчээр орны шугамыг ороон <b>мушгиа</b> замаар явна. <b>Ларморын радиус:</b> r<sub>L</sub> = γ·m<sub>e</sub>·c·sin α / (e·B); <b>эргэх үе:</b> T = 2π·γ·m<sub>e</sub> / (e·B) — релятив электрон γ дахин «хүнд» тул удаан эргэнэ. α — хурд ба орны хоорондох өнцөг.<br>Релятив электрон цацрагаа хөдөлгөөнийхөө дагуу <b>1/γ</b> өнцөгтэй нарийн конуст шахдаг («гэрэлт цамхаг»): ажиглагч эргэлт бүрд маш богино гялбаа харна. Иймээс спектр эргэлтийн давтамжаас γ³ дахин өндөр давтамж хүртэл сунана.<br><b>Онцлог давтамж:</b> ν<sub>c</sub> = (3/2)·γ²·ν<sub>g</sub>·sin α, ν<sub>g</sub> = eB / (2πm<sub>e</sub>) = 2.8 Гц × B[мкГс]. Спектрийн оргил ≈ 0.29·ν<sub>c</sub>.<br><b>Хөрөх хугацаа</b> (энергийнхээ талыг цацруулах): t ≈ 5.2×10⁸ с / (γ·B²[Гс]·sin²α) — энерги их байх тусам хурдан хөрнө.<br>Плазмд орны шугам бөөмстэй «хөлдсөн» мэт хамт хөдөлдөг тул пульсарын салхи оронгоо мананцар даяар тараана.",
    safety: "Электроны тойрог ба 1 а.н.-ийн цагираг бодит харьцаатай; <b>цацрагийн конусыг (бодит өнцөг 1/γ ≈ 10⁻⁶ рад) болон ажиглагч дуранг асар томруулсан</b>. Эргэлтийг удаашруулж үзүүлнэ (цагийн заалтаас бодит хугацааг хар). Орныг жигд гэж авсан — бодит мананцарт орооцолдсон, 100–500 мкГс. Дэвсгэр нь мананцрыг гаднаас авсан Хабблын зураг. Цацрагийн улмаас электрон аажмаар энергиэ алдаж радиус нь багасахыг (хөрөх хугацаа ≫ эргэх үе) зураглаагүй. Багажийн алдаа ±1–2 %.",
    steps: ["Электрон орны шугамыг ороон мушгиагаар явахыг ажигла. Ногоон цагираг — 1 а.н.: тойрог ямар том бэ?", "«Хэмжих» — нэг бүтэн эргэлтийн турш радиус, үе, спектрийн ν_c хэмжигдэнэ.", "γ-г (lg γ) 0.5–1-ээр өөрчилж давт: ν_c аль муж руу шилжиж байна вэ?", "B, α-г өөрчлөлгүй 4-өөс доошгүй γ-д хэмжвэл графикийн налуу гарна.", "Дүгнэлтийг унш. Дараа нь B-г 2 дахин өсгөж r_L ба ν_c хэрхэн өөрчлөгдөхийг шалга."],
    params: [
      { k: "lg", n: "Электроны энерги lg γ", min: 4, max: 8.5, step: 0.25, v: 6 },
      { k: "B", n: "Соронзон орон B", u: "мкГс", min: 50, max: 500, step: 25, v: 125 },
      { k: "al", n: "Хурд ба орны өнцөг α", u: "°", min: 30, max: 90, step: 5, v: 60 },
    ],
    actions: [{ k: "meas", n: "Хэмжих", pri: true, icon: "plus" }],
    chart: { x: "lg γ", y: "lg ν_c (Гц)", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#dc2626" }] },
    cols: ["γ", "B, мкГс", "α, °", "r_L", "Эргэх үе T", "ν_c, Гц", "Муж", "Хөрөх хугацаа"],
    reset() { ph = 0; tReal = 0; flash = 0; meas = null; rows = []; setup(true); draw(); },
    onParam() { meas = null; setup(true); X.step(0); draw(); },
    onAction() { if (!meas) meas = { end: ph + TAU }; },
    tick(dt) {
      const d = OMV * Math.min(dt, 0.5), k0 = Math.floor(ph / TAU); ph += d; tReal += (d / TAU) * P.Tg; if (Math.floor(ph / TAU) !== k0) flash = 1; else flash = Math.max(0, flash - dt * 2.5);
      move(); if (meas && ph >= meas.end) { meas = null; record(); } draw();
    },
    read() { const E = P.g * 0.511e6; return [["γ", fmt.sci(P.g, 2)], ["Энерги γmₑc²", E >= 1e12 ? (E / 1e12).toFixed(2) + " ТэВ" : E >= 1e9 ? (E / 1e9).toFixed(2) + " ГэВ" : (E / 1e6).toFixed(0) + " МэВ"], ["Ларморын радиус", P.rAU < 0.01 ? fmt.num(P.rL / 1e3, 3) : fmt.num(P.rAU, 3), P.rAU < 0.01 ? "км" : "а.н."], ["Эргэх үе", fmt.time(P.Tg, 3)], ["ν_c", fmt.sci(P.nuc, 3) + " Гц · " + band(P.nuc)], ["Хөрөх хугацаа", P.tc / C.YEAR >= 1 ? fmt.num(P.tc / C.YEAR, 3) + " жил" : fmt.time(P.tc, 2)]]; },
    busy: () => !!meas,
    snap: () => ({ ph }), load(o) { if (Number.isFinite(o.ph)) ph = o.ph; },
  };
} };

L.sim("asx", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
