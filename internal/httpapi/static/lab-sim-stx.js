/* surgalt.mn — сансар судлалын хөдөлгүүр «stx»: «Од судлал» салбарын сүүлийн 10 лаборатори (stars-11 … stars-20). Kit: lab-sim-spk.js (SGSpace).
     m01 — зай хэмжих (спектрийн параллакс: гэрэлтэлтийн анги → M, m − M)     m06 — цагаан одой (таталцлын улаан шилжилт → радиус, масс–радиус)
     m02 — параллаксын арга (Дэлхийн тойрог зам, параллаксын эллипс, хувийн хөдөлгөөн)  m07 — улаан аварга (астеросейсмологи: ν_max, Δν → R, M; зүсэлт)
     m03 — хос од (хиртэлтэт хос одны гэрлийн муруй → радиус, хазайлт)        m08 — хэт аварга (P Cygni шугам → салхины хурд, масс алдалт)
     m04 — олон од (Кастор: спектрийн хос одны радиал хурд → массын функц)    m09 — нейтрон од (хос пульсар B1913+16: периастрын эргэлт, тойрог замын агшилт)
     m05 — хувьсах од (гэрлийн муруйг бичиж төрлөөр ангилах)                  m10 — бөөгнөрөл (Плеяд: хувийн хөдөлгөөнөөр гишүүд ялгах, дундаж параллакс)
   Оддын өгөгдөл — SGSpace.STARS (kit); бусад эх сурвалжийг горим бүрийн дээр тайлбарт заасан. Нийтлэг туслахуудыг lab-sim-str.js-ээс хуулсан. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { C, fmt, TAU, D2R, R2D, clamp, lerp, esc, STARS } = SP;
const MODES = {}, lg = Math.log10;
const ST = (k) => STARS.find((s) => s.k === k);
const PC_LY = C.PC / C.LY, RS_PC = C.Rsun / C.PC, RS_AU = C.Rsun / C.AU, AU_PC = C.AU / C.PC, MAS = D2R / 3.6e6, RSU = C.Rsun / 1e9;   // 3.2616 г.ж./пк · R☉ (пк, а.н.) · 1 мас (рад) · R☉ = 0.6957 сая км
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };   // тогтсон «багажийн шуугиан» 0…1
const nz = (a, b = 0) => hash(a * 1.37 + b * 7.91 + 0.5) * 2 - 1;                                          // −1…1
const gz = (a, b = 0) => (hash(a * 3.7 + b * 1.3) + hash(a * 9.1 + b * 2.3 + 4) + hash(a * 5.3 + b * 7.7 + 7) - 1.5) * 2;   // ≈ хэвийн тархалт, σ = 1
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const sgn = (v, d = 0) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(d);
const linfit = (pts) => { const n = pts.length; if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; } const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-12) return null; const a = (n * sxy - sx * sy) / d; return { a, b: (sy - a * sx) / n }; };
const drop = (o) => { if (!o) return; o.parent?.remove(o); o.geometry?.dispose(); o.material?.dispose(); };
const setLine = (ln, pts) => { const p = ln.geometry.attributes.position; for (let i = 0; i < pts.length && i < p.count; i++) p.setXYZ(i, pts[i][0], pts[i][1], pts[i][2]); p.needsUpdate = true; ln.geometry.computeBoundingSphere(); };
const SPEEDS = [[1, "1×"], [2, "2× хурдан"], [4, "4× хурдан"], [0.5, "0.5× удаан"]];
const cssRGB = (c, k = 1) => "rgb(" + c.map((v) => Math.round(255 * Math.pow(clamp(v * k, 0, 1), 1 / 2.2))).join(",") + ")";
const cssT = (Tk) => cssRGB(SP.tempRGB(Tk));
let QL = true;   // lo чанар (SwiftShader/утас): одны гадарга «цөцгийн өнгөтэй сар» шиг харагддаг тул тодролыг өсгөнө
const sG = (Tk) => (QL ? (Tk < 4000 ? 0.74 : Tk < 5200 ? 0.86 : Tk < 7000 ? 1.05 : 1.25) : Tk < 4000 ? 0.62 : Tk < 5200 ? 0.72 : Tk < 7000 ? 0.85 : 0.95);
const gN = (Tk) => (Tk < 4200 ? 4.5 : Tk < 5200 ? 8 : 15);   // грануляцийн масштаб: хүйтэн аваргад том үүр, халуун одонд нарийн   // одны гадаргын тодрол: хүйтэн одны өнгө цайрахаас сэргийлнэ
// halo(S, од, {size, color, k, fall}) — S.glow-ийг одны АРД байрлуулна (kit-ийн billboard одны төвийн гүнд байдаг тул хазгай одыг огтолдог) — lab-sim-str.js
function halo(S, b, o) { const m = S.glow(b, o), v = new S.T.Vector3(); S.onRender((c) => { v.copy(b.pos).add(S.root.position).sub(c.position).normalize().multiplyScalar(b.r * 1.05); m.position.copy(v); }); return m; }
// softGlint(S, бие) → uniforms: kit-ийн гялбааны цэгийн дөрвөлжин ирмэгийг зөөлрүүлнэ — lab-sim-str.js
const GLINT_FS = "uniform vec3 uCol; uniform float uK; void main(){ vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0; float a = (exp(-r2 * 6.0) + 0.1 * exp(-r2 * 1.5)) * smoothstep(1.0, 0.45, r2); gl_FragColor = vec4(uCol * uK * a, 1.0);" + SP.GLSL.END + "}";
function softGlint(S, b) { const old = b.glint.material; b.glint.material = new S.T.ShaderMaterial({ transparent: true, blending: S.T.AdditiveBlending, depthWrite: false, uniforms: old.uniforms, vertexShader: old.vertexShader, fragmentShader: GLINT_FS }); old.dispose(); return old.uniforms; }
// giantSurf(S, од) — аварга одны гадаргыг өөрийн шэйдерээр солино: ирмэгийн бараанжилт + ирмэг рүү улайх өнгө, том конвекцийн үүр (масштаб — kit-ийн uGran), удаан хөдөлгөөн.
// kit-ийн одны материал lo чанарт ойроос «цөцгийн өнгөтэй сар» шиг хавтгай харагддаг. uCol/uGain/uGran/uTime-ийг kit-ийн uniform-той хуваалцана (setTemp, uGain-ийн анивчилт хэвээр ажиллана).
function giantSurf(S, b) {
  const old = b.mesh.material; b.mesh.material = new S.T.ShaderMaterial({ uniforms: { uCol: b.u.uCol, uGain: b.u.uGain, uGran: b.u.uGran, uTime: b.u.uTime }, defines: { OCT: S.lo ? 3 : 4 },
    vertexShader: "varying vec3 vN; varying vec3 vP; varying vec3 vO; void main(){ vO = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }",
    fragmentShader: `uniform vec3 uCol; uniform float uGain; uniform float uGran; uniform float uTime; varying vec3 vN; varying vec3 vP; varying vec3 vO;
    ${SP.GLSL.NOISE}
    void main(){ vec3 o = normalize(vO); float mu = max(dot(normalize(vN), normalize(-vP)), 0.0), q = 1.0 - mu;
      float ld = pow(1.0 - 0.6 * q - 0.22 * q * q, 1.3);
      float g1 = fbm(o * uGran + vec3(0.0, uTime * 0.015, 0.0)), g2 = fbm(o * uGran * 3.3 + 7.0);
      float cells = 0.9 + 0.52 * (g1 - 0.5) + 0.2 * (g2 - 0.5);
      vec3 c = mix(uCol, uCol * uCol, 0.65) * cells * ld; c = mix(c, c * vec3(1.0, 0.62, 0.38), q * 0.6); c *= mix(vec3(0.95, 0.9, 0.84), vec3(1.05, 1.03, 1.0), smoothstep(0.4, 0.68, g1));
      gl_FragColor = vec4(c * uGain * 1.3, 1.0);${SP.GLSL.END}}` });
  S.onDispose(() => { try { old.dispose(); } catch {} }); return b;
}
// streaks(S, {n, rMin, rMax, len, speed, color, gain}) — одны салхи: гадагш урсах богино радиал зураасууд (толгой нь тод, сүүл нь бүдгэрнэ; хурдсах тусам уртасна).
// kit-ийн S.wind lo чанарт цөөн том цэг («цас») болж харагддаг тул гөлгөр урсгалыг зураасаар үзүүлнэ. → {points (LineSegments), u}
function streaks(S, o) {
  const T = S.T, N = o.n, rnd = SP.rng(o.seed || 12), dir = new Float32Array(N * 6), ph = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) { const a = rnd() * TAU, c = rnd() * 2 - 1, s = Math.sqrt(1 - c * c), p0 = rnd(), sp = (o.speed ?? 0.15) * (0.7 + 0.6 * rnd()), k = 0.45 + 0.55 * rnd();
    for (let e = 0; e < 2; e++) { const j = (i * 2 + e) * 3; dir[j] = s * Math.cos(a); dir[j + 1] = c; dir[j + 2] = s * Math.sin(a); ph[j] = p0; ph[j + 1] = sp; ph[j + 2] = e ? k : -k; } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute("aDir", new T.BufferAttribute(dir, 3)); g.setAttribute("aPh", new T.BufferAttribute(ph, 3));
  const u = { uTime: { value: 0 }, uRange: { value: new T.Vector2(o.rMin, o.rMax) }, uLen: { value: o.len }, uR: { value: o.rStar || 0 }, uCol: { value: S.col(o.color || "#dfe8ff") }, uGain: { value: o.gain ?? 0.6 } };
  const m = new T.LineSegments(g, new T.ShaderMaterial({ uniforms: u, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
    vertexShader: `attribute vec3 aDir; attribute vec3 aPh; uniform float uTime; uniform vec2 uRange; uniform float uLen; uniform float uR; varying float vA;
      void main(){ float f = fract(aPh.x + uTime * aPh.y), head = step(0.0, aPh.z);
        float r = mix(uRange.x, uRange.y, f * (0.35 + 0.65 * f)) + head * uLen * (0.3 + 1.4 * f);
        vA = head * abs(aPh.z) * smoothstep(0.0, 0.05, f) * (1.0 - smoothstep(0.5, 1.0, f)) / (1.0 + 2.2 * f);
        vec4 mv = modelViewMatrix * vec4(aDir * r, 1.0); vec3 cc = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        if (length(mv.xyz) < length(cc) && length(cross(normalize(mv.xyz), cc)) < uR * 1.02) vA *= 0.22;   // одны дискийн урдуур өнгөрөх зураасыг бүдгэрүүлнэ (гадаргыг «зурахгүй»)
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: "uniform vec3 uCol; uniform float uGain; varying float vA; void main(){ gl_FragColor = vec4(uCol * uGain * vA, 1.0);" + SP.GLSL.END + "}" }));
  m.frustumCulled = false; m.renderOrder = 6; (o.parent || S.root).add(m); m.onBeforeRender = () => { u.uTime.value = S.t; };
  // гөлгөр урсгал: камер руу харсан хавтгайд өнцгийн шуугиан (туяа) нь логарифм радиусын дагуу гадагш урсана; тодрол ∝ (R/p)^2.1 (нягт ∝ 1/r² салхины баганын нягт)
  if (o.rStar) { const gm = S.glow([0, 0, 0], { size: o.rMax, color: o.color, k: o.glow ?? 0.5 }), old = gm.material, gu = { uCol: u.uCol, uK: { value: o.glow ?? 0.5 }, uSize: { value: o.rMax }, uR: { value: o.rStar }, uTime: u.uTime, uSpd: { value: (o.speed ?? 0.15) * 2.2 } };
    gm.material = new T.ShaderMaterial({ uniforms: gu, defines: { OCT: S.lo ? 3 : 4 }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, vertexShader: old.vertexShader, fragmentShader: `uniform vec3 uCol; uniform float uK; uniform float uSize; uniform float uR; uniform float uTime; uniform float uSpd; varying vec2 vQ;
      ${SP.GLSL.NOISE}
      void main(){ float l = length(vQ), p = l * uSize / uR; if (p < 0.97) discard; float th = atan(vQ.y, vQ.x);
        vec3 q = vec3(cos(th) * 3.2, sin(th) * 3.2, log(p) * 2.0 - uTime * uSpd); float n = fbm(q), n2 = fbm(q * vec3(2.8, 2.8, 1.6) + 5.0);
        float I = pow(1.0 / p, 1.8) * (0.3 + 1.25 * n * n + 0.45 * n2) * smoothstep(1.0, 0.7, l);
        gl_FragColor = vec4(uCol * uK * I, 1.0);${SP.GLSL.END}}` }); old.dispose(); gm.renderOrder = 5; m.add(gm); m.userData.glow = gm; }
  return { points: m, u };
}
// Мэдээллийн карт + өөрийн зураг (canvas): S.card-ийн доор залгана → 2D context (логик хэмжээ w×h)
function cardCv(S, html, w, h) { const el = S.card(html), cv = document.createElement("canvas"); cv.width = w * 2; cv.height = h * 2; cv.style.width = "100%"; cv.style.display = "block"; cv.style.marginTop = "6px"; cv.style.borderRadius = "6px"; el.append(cv); const c = cv.getContext("2d"); c.scale(2, 2); return c; }
const ticks = (a, b, n = 4) => { const lo = Math.min(a, b), hi = Math.max(a, b), raw = (hi - lo) / n, p = Math.pow(10, Math.floor(lg(raw))), m = raw / p, st = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p, out = []; for (let v = Math.ceil(lo / st - 1e-9) * st; v <= hi + st * 1e-6; v += st) out.push(+v.toPrecision(10)); return out; };
// plot2(c, W, H, {xr, yr (yr[0] — доод ирмэг: [бүдэг, тод] гэж өгвөл хэмжээний тэнхлэг урвуу), xl, yl, xt, yt, series: [{pts, c, pt, w}], vl: [{x, c, n}], hl: [{y, c}]}) — картын жижиг график
function plot2(c, W, H, o) {
  const X0 = 32, Y0 = 6, pw = W - X0 - 6, ph = H - Y0 - 22, xa = o.xr[0], xb = o.xr[1], ya = o.yr[0], yb = o.yr[1], px = (x) => X0 + (x - xa) / (xb - xa) * pw, py = (y) => Y0 + ph - (y - ya) / (yb - ya) * ph;
  c.clearRect(0, 0, W, H); c.fillStyle = "#0a1120"; c.fillRect(0, 0, W, H); c.font = "9px Manrope, system-ui, sans-serif"; c.lineWidth = 1; c.setLineDash([]);
  c.strokeStyle = "rgba(148,163,184,.22)"; c.fillStyle = "#9fb0c8"; c.textAlign = "right";
  for (const v of o.yt || ticks(ya, yb, 3)) { c.beginPath(); c.moveTo(X0, py(v)); c.lineTo(X0 + pw, py(v)); c.stroke(); c.fillText(String(+v.toPrecision(6)), X0 - 3, py(v) + 3); }
  c.textAlign = "center"; for (const v of o.xt || ticks(xa, xb, 4)) { c.beginPath(); c.moveTo(px(v), Y0); c.lineTo(px(v), Y0 + ph); c.stroke(); c.fillText(String(+v.toPrecision(6)), px(v), Y0 + ph + 9); }
  if (o.xl) c.fillText(o.xl, X0 + pw / 2, H - 2); if (o.yl) { c.save(); c.translate(7, Y0 + ph / 2); c.rotate(-Math.PI / 2); c.fillText(o.yl, 0, 0); c.restore(); }
  c.save(); c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const l of o.hl || []) { c.strokeStyle = l.c || "rgba(226,232,240,.5)"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X0, py(l.y)); c.lineTo(X0 + pw, py(l.y)); c.stroke(); c.setLineDash([]); }
  for (const s of o.series || []) { if (!s.pts.length) continue; if (s.pt) { c.fillStyle = s.c; for (const p of s.pts) { c.beginPath(); c.arc(px(p[0]), py(p[1]), s.w || 1.6, 0, 7); c.fill(); } } else { c.strokeStyle = s.c; c.lineWidth = s.w || 1.5; c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(px(p[0]), py(p[1])) : c.moveTo(px(p[0]), py(p[1])))); c.stroke(); c.lineWidth = 1; } }
  for (const l of o.vl || []) { c.strokeStyle = l.c || "rgba(226,232,240,.6)"; c.setLineDash(l.solid ? [] : [3, 3]); c.beginPath(); c.moveTo(px(l.x), Y0); c.lineTo(px(l.x), Y0 + ph); c.stroke(); c.setLineDash([]); if (l.n) { c.fillStyle = l.c || "#e2e8f0"; const r = px(l.x) > X0 + pw * 0.6; c.textAlign = r ? "right" : "left"; c.fillText(l.n, px(l.x) + (r ? -3 : 3), Y0 + (l.dy || 9)); } }
  c.restore(); return { px, py };
}
const yrStr = (y) => (y >= 1e9 ? fmt.num(y / 1e9, 3) + " тэрбум жил" : y >= 1e6 ? fmt.num(y / 1e6, 3) + " сая жил" : y >= 1e3 ? fmt.num(y / 1e3, 3) + " мянган жил" : fmt.num(y, 3) + " жил");
const pcStr = (d) => (d < 1e-3 ? fmt.num(d / AU_PC, 3) + " а.н." : fmt.num(d, 4) + " пк");

/* ======================= m01 — Оддын зай хэмжих (спектрийн параллакс: зайн модуль m − M) ======================= */
// Оддын байрлал: J2000 экваторын координат [α°, δ°] (SIMBAD / Hipparcos); зай, V — kit STARS (Hipparcos-ын параллакс).
// M_V-ийн калибровк [V, III, I анги]: Schmidt-Kaler (1982, Landolt–Börnstein VI/2b)-ийн хүснэгтээс тоймлосон ойролцоо утга (хэт аваргад Ia–Iab).
const RD = { sirius: [101.287, -16.716], vega: [279.235, 38.784], altair: [297.696, 8.868], fomalhaut: [344.413, -29.622], regulus: [152.093, 11.967], spica: [201.298, -11.161], procyon: [114.825, 5.225], tauceti: [26.017, -15.937], epseri: [53.233, -9.458],
  pollux: [116.329, 28.026], arcturus: [213.915, 19.182], aldebaran: [68.980, 16.509], rigel: [78.634, -8.202], deneb: [310.358, 45.280], betelgeuse: [88.793, 7.407] };
const SPX = [["sirius", "A1", "V", [1.0, 0.2, -6.9]], ["vega", "A0", "V", [0.65, 0.0, -7.1]], ["altair", "A7", "V", [2.2, 1.1, -7.0]], ["fomalhaut", "A3", "V", [1.5, 0.5, -7.2]], ["regulus", "B8", "V", [-0.25, -1.2, -7.1]], ["spica", "B1", "V", [-3.2, -4.4, -6.9]],
  ["procyon", "F5", "V", [3.5, 1.6, -6.6]], ["tauceti", "G8", "V", [5.5, 0.8, -6.2]], ["epseri", "K2", "V", [6.4, 0.5, -6.0]], ["pollux", "K0", "III", [5.9, 0.7, -6.1]], ["arcturus", "K2", "III", [6.4, 0.5, -6.0]], ["aldebaran", "K5", "III", [7.35, -0.2, -5.8]],
  ["rigel", "B8", "I", [-0.25, -1.2, -7.1]], ["deneb", "A2", "I", [1.3, 0.3, -7.5]], ["betelgeuse", "M1", "I", [9.0, -0.5, -5.6]]];
const LCS = ["V", "III", "I"], LW = { V: 0.5, III: 0.22, I: 0.085 }, LCC = { V: "#60a5fa", III: "#a3e635", I: "#fb7185" };   // Hγ шугамын хагас өргөн (нм): даралтын өргөсөл
MODES.m01 = { title: "Оддын зай хэмжих", scene: { unit: C.PC, sky: { mw: 0.55 }, sun: false, bloom: 0.9, fov: 50, fly: { base: 2 } }, make(S, X) {
  const T = S.T, sun = S.star({ k: "sun", n: "Нар", r: RS_PC, pos: [0, 0, 0], temp: 5772, light: false, corona: false, gain: 0.85, prio: 9 }); softGlint(S, sun);
  const objs = SPX.map(([k, sp, lc, cal], i) => { const s = ST(k), d = s.d / PC_LY, rd = RD[k], dir = SP.eq2three(rd[0] * D2R, rd[1] * D2R);
    const b = S.star({ k, n: s.n, r: s.R * RS_PC, pos: [dir[0] * d, dir[1] * d, dir[2] * d], temp: s.T, light: false, corona: false, spots: 0.08, gain: sG(s.T), prio: 6 }), gu = softGlint(S, b);
    return { k, s, sp, lc, cal, i, d, dir, b, gu, s0: gu.uS.value, MV: s.V - 5 * lg(d / 10) }; });
  const ring = S.circle(1, { color: "#7df9ff", opacity: 0.9, n: 72 }), ray = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7df9ff", opacity: 0.35 }), vY = new T.Vector3(0, 1, 0), vD = new T.Vector3();
  let done = new Set(), good = new Set(), nm = 0, last = null;
  const cur = () => objs.find((o) => o.k === X.p.star) || objs[0];
  S.nav.distFmt = (d, b) => (b && b.dist ? fmt.dist(Math.max(0, b.dist - b.r) * S.unit, 3) : fmt.dist(d * S.unit, 3));   // HUD: камераас биет хүртэлх жинхэнэ зай (kit нь тойрох төвийн зайг заадаг)
  S.onRender(() => { for (const o of objs) { const m = o.MV + 5 * lg(Math.max(o.b.dist, o.b.r) / 10); o.gu.uS.value = o.s0 * clamp(Math.pow(10, -0.14 * (m - 1)), 0.3, 3); o.gu.uK.value = clamp(1.3 * Math.pow(10, -0.1 * (m - 1)), 0.3, 1.8); } ring.scale.setScalar(Math.max(cur().b.dist * 0.028, cur().b.r * 1.6)); });
  const prof = (x, w) => 1 - 0.72 / (1 + (x / w) * (x / w));
  function card() {
    const o = cur(), W = 226, H = 118, wS = LW[o.lc] * (1 + 0.1 * nz(o.i, 3)), obs = [], tp = { V: [], III: [], I: [] };
    for (let i = 0; i <= 90; i++) { const x = -1.5 + i / 30; obs.push([x, prof(x, wS) + 0.012 * nz(i, o.i + 1)]); for (const q of LCS) tp[q].push([x, prof(x, LW[q])]); }
    const c = cardCv(S, "<h5>" + esc(o.s.n) + "</h5><table><tr><td>Спектрийн анги (температур)</td><td><b>" + o.sp + "</b> · " + fmt.num(o.s.T, 3) + " K</td></tr><tr><td>Харагдах хэмжээ m<sub>V</sub></td><td>" + sgn(o.s.V, 2) + "</td></tr><tr><td>Hγ шугамын өргөн (хагас өндөрт)</td><td><b>" + (2 * wS).toFixed(2) + " нм</b></td></tr><tr><td>M<sub>V</sub> хүснэгт: V · III · I</td><td>" + o.cal.map((v) => sgn(v, 1)).join(" · ") + "</td></tr></table><small>Цагаан цэг — одны Hγ шугам; загвар: <span style=\"color:" + LCC.V + "\">V одой ≈ 1.0 нм</span>, <span style=\"color:" + LCC.III + "\">III аварга ≈ 0.44</span>, <span style=\"color:" + LCC.I + "\">I хэт аварга ≈ 0.17</span>. Нягт агаар мандал шугамыг өргөсгөнө.</small>", W, H);
    plot2(c, W, H, { xr: [-1.5, 1.5], yr: [0.2, 1.06], xl: "Δλ, нм (Hγ 434.0 нм)", yt: [0.4, 0.7, 1], xt: [-1, 0, 1], series: [{ pts: tp.V, c: LCC.V }, { pts: tp.III, c: LCC.III }, { pts: tp.I, c: LCC.I }, { pts: obs, c: "#f8fafc", pt: true, w: 1.3 }] });
  }
  function fromSun(sec, keep) { const o = cur(), p = o.b.pos, k = 2 * AU_PC; S.view({ focus: "sun", pos: [o.dir[0] * k, o.dir[1] * k, o.dir[2] * k], target: [p.x, p.y, p.z] }, sec, keep); }
  function sel(sec) { const o = cur(), p = o.b.pos; ring.position.copy(p); ring.quaternion.setFromUnitVectors(vY, vD.set(o.dir[0], o.dir[1], o.dir[2])); setLine(ray, [[0, 0, 0], [p.x, p.y, p.z]]); last = null; card(); fromSun(sec, sec > 0); S.V.wake(); }
  function rec() {
    const o = cur(), lc = X.p.lc, key = o.k + lc; if (done.has(key)) { X.note("Энэ одыг энэ гэрэлтэлтийн ангиар бүртгэсэн. Өөр од эсвэл өөр анги сонго."); return; } done.add(key); nm++;
    const m = o.s.V + 0.01 * nz(nm, 2), M = o.cal[LCS.indexOf(lc)], mu = m - M, d = Math.pow(10, (mu + 5) / 5), err = (d - o.d) / o.d * 100, ok = lc === o.lc; last = { k: o.k, d, M };
    X.row([o.s.n, o.sp + " " + lc, sgn(m, 2), sgn(M, 2), sgn(mu, 2), +d.toPrecision(3), +(d * PC_LY).toPrecision(3), +o.d.toPrecision(4), sgn(err, 0) + " %"]); X.step(1); X.step(2);
    if (ok) { good.add(o.k); X.plot(0, +lg(o.d).toFixed(3), +lg(d).toFixed(3)); } else X.note("Параллаксын зайтай маш их зөрлөө: шугамын өргөнийг загвартай дахин харьцуулж гэрэлтэлтийн ангиа шалга.");
    if (good.size >= 3) X.step(4);
    if (good.size >= 5) X.result("Параллакс хэмжигдэхгүй холын одны зайг <b>спектрээс</b> олж болно: спектрийн анги температурыг, шугамын өргөн <b>гэрэлтэлтийн ангийг</b> (одой, аварга, хэт аварга) заана — хоёулаа мэдэгдвэл үнэмлэхүй хэмжээ M<sub>V</sub> хүснэгтээс гарна. Тэгээд <b>зайн модуль m − M = 5·lg d − 5</b>-аас d = 10<sup>(m − M + 5)/5</sup> пк. Таны хэмжилт параллаксын зайтай ихэвчлэн 10–30 %-ийн дотор таарсан: нэг ангийн одод яг ижил гэрэлтэлттэй биш (±0.5 хэмжээ → зайд ±25 %). Гэрэлтэлтийн ангийг андуурвал алдаа аймшигтай: Ригелийг одой гэж үзвэл 264 пк-ийн оронд ≈ 12 пк гарна. Энэ арга параллаксын «шат»-наас цааш, хэдэн мянган парсек хүртэл хүрдэг; од хоорондын тоосны шингээлтийг (A<sub>V</sub>) засахгүй бол зай хэтэрч гарна.");
  }
  S.nav.onSelect = (b) => { const o = b && objs.find((q) => q.b === b); if (o && X.p.star !== o.k) { X.setParam("star", o.k); const p = o.b.pos; ring.position.copy(p); ring.quaternion.setFromUnitVectors(vY, vD.set(o.dir[0], o.dir[1], o.dir[2])); setLine(ray, [[0, 0, 0], [p.x, p.y, p.z]]); last = null; card(); } };
  return {
    goal: "Параллакс нь хэмжигдэхээргүй жижиг холын одны зайг яаж мэдэх вэ? Одны <b>спектрийн анги</b> ба шугамын өргөнөөс <b>гэрэлтэлтийн ангийг</b> тогтоож үнэмлэхүй хэмжээ M-ийг хүснэгтээс аваад, хэмжсэн харагдах хэмжээ m-тэй харьцуулан <b>зайн модуль m − M</b>-ээр зайг тооцож, параллаксын зайтай тулгана.",
    kit: ["Нарны орчмын бодит 15 од (бодит чиглэл, зай, хэмжээ; 1 нэгж = 1 парсек) — Нарнаас харсан тэнгэр", "Спектрограф: Hγ шугамын хэлбэр, гэрэлтэлтийн гурван ангийн загвар шугам", "Фотометр: харагдах хэмжээ m_V", "M_V-ийн калибровкийн хүснэгт (Schmidt-Kaler 1982)", "Шалгах хэрэгсэл: од руу нисэхэд Нар хүртэлх бодит зайг заах зай хэмжигч"],
    theory: "Одны урсгал зайн квадратаар сулардаг тул харагдах хэмжээ m ба үнэмлэхүй хэмжээ M (10 пк-ээс харагдах хэмжээ)-ийн зөрүү зөвхөн зайгаар тодорхойлогдоно:<br><b>m − M = 5·lg d − 5</b>, d = 10<sup>(m − M + 5)/5</sup> пк.<br>M-ийг олохын тулд одыг «стандарт лаа» болгоно: ижил спектрийн анги, ижил <b>гэрэлтэлтийн ангийн</b> (Морган–Кинаны I…V) одод ойролцоо ижил гэрэлтэлттэй.<br>Гэрэлтэлтийн ангийг шугамын хэлбэрээс таньдаг: одойн нягт агаар мандалд атомууд ойр ойрхон мөргөлдөж шугам <b>өргөн</b> (даралтын өргөсөл), хэт аваргын сийрэг агаар мандалд <b>нарийн</b>.<br>Жишээ: Вега A0 V → M = +0.65; m = +0.03 → m − M = −0.62 → d = 10<sup>0.876</sup> ≈ 7.5 пк (параллаксаар 7.68 пк).",
    safety: "Бүх ангийн одонд Hγ шугамыг ашигласан нь хялбарчлал: хүйтэн K–M ангийн одонд бодит ангилалд металлын шугамын харьцааг (жишээ нь Sr II / Fe I) хэрэглэдэг. M_V-ийн хүснэгт дундаж утга (тархалт ±0.5 хэмжээ), хэт аваргад Ia–Iab дэд ангийн утгыг авсан. Од хоорондын тоосны шингээлтийг тооцоогүй (эдгээр одонд ≤ 0.1–0.5 хэмжээ). Бетельгейзе хувьсах од тул m нь дундаж утга.",
    steps: ["Одоо сонго. Камер Нарнаас тэр од руу харна (цагираг). Картаас спектрийн анги, m_V-ийг унш.", "Одны Hγ шугамыг (цагаан цэг) гурван загвартай харьцуулж «Гэрэлтэлтийн анги»-ийг сонго.", "«Зайг тооцож бүртгэх»: M_V, m − M, зай хүснэгтэд орно. Параллаксын зайтай харьцуул.", "«Од руу нисэж шалгах» товчоор очиж «Камер — Нар» заалтыг тооцсон зайтайгаа тулга.", "Одой, аварга, хэт аваргыг оролцуулан 5-аас доошгүй одыг хэмжиж график дээр тэнцүү шугамаас хэр хазайхыг ажигла. Нэг одыг буруу ангиар бүртгэж алдааг үз."],
    params: [{ k: "star", n: "Од", opts: objs.map((o) => [o.k, o.s.n]), v: "sirius" }, { k: "lc", n: "Гэрэлтэлтийн анги (таны дүгнэлт)", opts: [["V", "V — гол дарааллын одой (өргөн шугам)"], ["III", "III — аварга"], ["I", "I — хэт аварга (нарийн шугам)"]], v: "V" }],
    actions: [{ k: "rec", n: "Зайг тооцож бүртгэх", pri: true, icon: "plus" }, { k: "fly", n: "Од руу нисэж шалгах", icon: "arrow" }, { k: "home", n: "Нарнаас харах", icon: "eye" }],
    chart: { x: "lg d параллаксаар (пк)", y: "lg d спектрээр (пк)", type: "scatter", series: [{ n: "Хэмжсэн од", c: "#e11d48" }, { n: "Тэнцүү шугам", c: "#94a3b8", type: "line" }] },
    cols: ["Од", "Анги", "m_V", "M_V", "m − M", "d спектрээр, пк", "d, г.ж.", "d параллаксаар, пк", "Зөрүү"],
    reset() { done = new Set(); good = new Set(); nm = 0; X.plotSet(1, [[0.3, 0.3], [1, 1], [2, 2], [3, 3]]); sel(0); },
    onParam(k) { if (k === "star") { sel(1.4); X.step(0); } else last = null; },
    onAction(k) { if (k === "rec") rec(); else if (k === "home") fromSun(1.4, true); else { S.goto(cur().b, { dist: 5, sec: 2.6 }); X.step(3); } },
    tick() {},
    read() { const o = cur(), M = o.cal[LCS.indexOf(X.p.lc)], d = Math.pow(10, (o.s.V - M + 5) / 5); return [["Од", o.s.n], ["Харагдах хэмжээ m_V", sgn(o.s.V, 2), "маг"], ["M_V (сонгосон ангиар)", sgn(M, 2), "маг"], ["Зайн модуль m − M", sgn(o.s.V - M, 2), "маг"], ["Зай (спектрээр)", fmt.num(d, 3), "пк"], ["Камер — Нар", pcStr(Math.max(sun.dist || 0, 0))]]; },
    snap: () => ({}), load() {},
  };
} };

/* ======================= m02 — Параллаксын арга (Дэлхийн тойрог зам → параллаксын эллипс, хувийн хөдөлгөөн) ======================= */
// [түлхүүр, нэр, α°, δ° (J2000), параллакс мас, μα·cosδ, μδ мас/жил, V]. Gaia DR3 (Хунгийн 61 A, Барнард, Проксима); Hipparcos 2007 (van Leeuwen: Сириус, Вега, Алтан гадас, Денеб);
// Центаврын Альфа A — Akeson нар 2021 (AJ 162, 14). Бессель 1838 онд Хунгийн 61-ийн параллаксыг 0.314″ гэж анх хэмжсэн.
const PLX = [["cyg61", "Хунгийн 61 A", 316.725, 38.749, 285.995, 4164.2, 3249.6, 5.21], ["acen", "Центаврын Альфа A", 219.902, -60.834, 750.81, -3679.3, 473.7, -0.01], ["barnard", "Барнардын од", 269.452, 4.693, 546.976, -801.6, 10362.4, 9.51],
  ["sirius", "Сириус", 101.287, -16.716, 379.21, -546.0, -1223.1, -1.46], ["proxima", "Центаврын Проксима", 217.429, -62.679, 768.067, -3781.7, 769.5, 11.13], ["vega", "Вега", 279.235, 38.784, 130.23, 200.9, 286.2, 0.03],
  ["polaris", "Алтан гадас", 37.954, 89.264, 7.54, 44.5, -11.9, 1.98], ["deneb", "Денеб", 310.358, 45.280, 2.31, 2.0, 1.9, 1.25]];
const YEAR_D = 365.25636, NOBS = 36;
MODES.m02 = { title: "Параллаксын арга", scene: { unit: C.AU, sky: { mw: 0.6 }, clock: { jd: SP.jdOf(2026, 1, 1, 0), rate: 20, show: true }, ambient: 0.04, bloom: 0.9 }, make(S, X) {
  const T = S.T, sun = S.star({ k: "sun", n: "Нар", r: 0.1, temp: 5772, gain: 1.0, spots: 0.1, corona: { size: 3, k: 0.25 } }), earth = S.planet("earth", { r: 0.075 });
  const E = new T.Vector3(), E2 = new T.Vector3(), sV = new T.Vector3(1, 0, 0), eL = new T.Vector3(), eB = new T.Vector3(), tmp = new T.Vector3(), pmv = [0, 0], mpos = new T.Vector3(), bpos = new T.Vector3();
  const epos = (jd, out) => { const h = SP.ecl2three(SP.helio("earth", jd)); return out.set(h[0], h[1], h[2]); };
  const op = []; for (let i = 0; i < 120; i++) { epos(C.J2000 + i * YEAR_D / 120, tmp); op.push([tmp.x, tmp.y, tmp.z]); } S.line(op, { color: "#6aa7ff", opacity: 0.55, closed: true });
  const sight = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7df9ff", opacity: 0.95 }), sight2 = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7df9ff", opacity: 0.4 }), base = S.line([[0, 0, 0], [1, 0, 0]], { color: "#ffd166", opacity: 0.7 });
  const mk = S.mark(() => mpos, "", { color: "#9ff4ff" }), mkb = S.mark(() => bpos, "Суурь: 2 а.н. (зургаан сарын зайтай хоёр байрлал)", { color: "#ffd166" });
  let st = PLX[0], beta = 0, obs = null, res = {}, jdRef = 0, tc = null, tcT = 0, cur = [0, 0], top = false, nrun = 0;
  const sig = () => +X.p.inst || 1;
  function off(jd, out) { epos(jd, E2); const t = (jd - jdRef) / YEAR_D, k = X.p.pm ? 1 : 0; out[0] = -st[4] * E2.dot(eL) + k * pmv[0] * t; out[1] = -st[4] * E2.dot(eB) + k * pmv[1] * t; return out; }
  function field() {   // дурангийн талбай (томруулсан): дэвсгэр одод хөдөлгөөнгүй, ойрын од параллакс + хувийн хөдөлгөөнөөр шилжинэ
    if (!tc) return; const c = tc, W = 226, H = 150, k = X.p.pm ? 1 : 0, pmT = Math.hypot(pmv[0], pmv[1]) * k, R = Math.max(1.5 * st[4] + 3 * sig(), 0.62 * pmT), cx = k * pmv[0] * 0.5, cy = k * pmv[1] * 0.5, sc = (H / 2 - 8) / R, px = (x) => W / 2 - (x - cx) * sc, py = (y) => H / 2 - (y - cy) * sc;
    c.fillStyle = "#04070d"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) { const a = hash(i * 3.1 + 2), r = 0.5 + 1.1 * hash(i * 7.7 + 5) * hash(i * 1.9); c.fillStyle = "rgba(226,232,240," + (0.25 + 0.5 * hash(i * 5.3)).toFixed(2) + ")"; c.beginPath(); c.arc(W * hash(i * 9.7 + 1), H * a, r, 0, 7); c.fill(); }
    if (obs || res[st[0]]) { const pts = obs ? obs.pts : res[st[0]].pts; c.fillStyle = "rgba(125,249,255,.85)"; for (const p of pts) { c.beginPath(); c.arc(px(p[1]), py(p[2]), 1.5, 0, 7); c.fill(); } }
    const g = c.createRadialGradient(px(cur[0]), py(cur[1]), 0, px(cur[0]), py(cur[1]), 7); g.addColorStop(0, "#fff"); g.addColorStop(0.35, "rgba(255,236,190,.9)"); g.addColorStop(1, "rgba(255,236,190,0)"); c.fillStyle = g; c.beginPath(); c.arc(px(cur[0]), py(cur[1]), 7, 0, 7); c.fill();
    const bar = ticks(0, R * 0.9, 1).pop() || R / 2; c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(10, H - 10); c.lineTo(10 + bar * sc, H - 10); c.stroke(); c.font = "9px Manrope, system-ui, sans-serif"; c.fillStyle = "#e2e8f0"; c.textAlign = "left"; c.fillText(bar >= 1000 ? bar / 1000 + "″" : bar + " мас", 10, H - 14); c.textAlign = "right"; c.fillStyle = "#9fb0c8"; c.fillText("дурангийн талбай · хойд зүг дээр", W - 6, 11);
  }
  function card() {
    const r = res[st[0]]; tc = cardCv(S, "<h5>" + esc(st[1]) + "</h5><table><tr><td>Харагдах хэмжээ V</td><td>" + sgn(st[7], 2) + "</td></tr><tr><td>Эклиптикийн өргөрөг β</td><td>" + sgn(beta * R2D, 1) + "°</td></tr><tr><td>Параллакс p</td><td><b>" + (r ? (r.det ? fmt.num(r.p, 4) + " ± " + fmt.num(r.pe, 2) + " мас" : "илрээгүй (< 3σ)") : "?") + "</b></td></tr><tr><td>Зай d = 1/p</td><td><b>" + (r && r.det ? fmt.num(1000 / r.p, 4) + " пк = " + fmt.num(1000 / r.p * PC_LY, 4) + " г.ж." : "?") + "</b></td></tr><tr><td>Хувийн хөдөлгөөн μ</td><td>" + (r ? fmt.num(r.mu / 1000, 3) + "″/жил" : "?") + "</td></tr></table>", 226, 150); field();
  }
  function geo() { epos(S.clock.jd, E); earth.pos.copy(E); setLine(sight, [[E.x, E.y, E.z], [E.x + sV.x * 2.6, E.y + sV.y * 2.6, E.z + sV.z * 2.6]]); setLine(sight2, [[-E.x, -E.y, -E.z], [-E.x + sV.x * 2.6, -E.y + sV.y * 2.6, -E.z + sV.z * 2.6]]); setLine(base, [[E.x, E.y, E.z], [-E.x, -E.y, -E.z]]); bpos.set(-E.x * 0.55, -E.y * 0.55 - 0.06, -E.z * 0.55); mpos.set(E.x + sV.x * 1.25, E.y + sV.y * 1.25, E.z + sV.z * 1.25); off(S.clock.jd, cur); }
  function setStar() {
    st = PLX.find((q) => q[0] === X.p.star) || PLX[0]; obs = null; const ra = st[2] * D2R, de = st[3] * D2R, d = SP.eq2three(ra, de), h = 1e-4, a = SP.eq2three(ra + h, de), b = SP.eq2three(ra, de + h); sV.set(d[0], d[1], d[2]).normalize();
    eL.set(0, 1, 0).cross(sV).normalize(); eB.copy(sV).cross(eL).normalize(); beta = Math.asin(clamp(sV.y, -1, 1));
    tmp.set(a[0] - d[0], a[1] - d[1], a[2] - d[2]).normalize(); const ex = tmp.dot(eL), ey = tmp.dot(eB); tmp.set(b[0] - d[0], b[1] - d[1], b[2] - d[2]).normalize(); const nx = tmp.dot(eL), ny = tmp.dot(eB);
    pmv[0] = st[5] * ex + st[6] * nx; pmv[1] = st[5] * ey + st[6] * ny; jdRef = S.clock.jd; mk.set("→ " + st[1] + " (" + fmt.num(1000 / st[4] * PC_LY, 3) + " г.ж. = " + fmt.num(206264.8 * 1000 / st[4], 3) + " а.н.)"); geo(); card(); X.plotClear();
  }
  function finish() {
    const pts = obs.pts, n = NOBS, s = sig(), mux = pts[n][1] - pts[0][1], muy = pts[n][2] - pts[0][2]; let mx = 0, my = 0; const cx = [], cy = [];
    for (let i = 0; i < n; i++) { cx.push(pts[i][1] - mux * i / n); cy.push(pts[i][2] - muy * i / n); mx += cx[i] / n; my += cy[i] / n; }
    let vx = 0, vy = 0; for (let i = 0; i < n; i++) { vx += (cx[i] - mx) ** 2 / n; vy += (cy[i] - my) ** 2 / n; }
    const p = Math.sqrt(Math.max(2 * (vx - s * s), 0)), pe = s * Math.sqrt(2 / n) * 1.5, det = p > 3 * pe, bq = Math.sqrt(Math.max(2 * (vy - s * s), 0)), mu = Math.hypot(mux, muy), first = !res[st[0] + "/" + s + "/" + (X.p.pm ? 1 : 0)];
    res[st[0]] = { p, pe, det, mu, pts: pts.slice() }; res[st[0] + "/" + s + "/" + (X.p.pm ? 1 : 0)] = 1; obs = null; S.clock.rate = 20; X.plotSet(1, []); X.plotSet(0, cx.map((x, i) => [+(x - mx).toPrecision(4), +(cy[i] - my).toPrecision(4)])); card();
    if (first) { X.row([st[1], "±" + s + " мас", det ? fmt.num(p, 4) + " ± " + fmt.num(pe, 2) : "< " + fmt.num(3 * pe, 2), det ? +(1000 / p).toPrecision(4) : "—", det ? +(1000 / p * PC_LY).toPrecision(4) : "—", st[4], det ? sgn((p - st[4]) / st[4] * 100, 1) + " %" : "—", det ? (bq / p).toFixed(2) : "—", X.p.pm ? +(mu / 1000).toPrecision(3) : "—", X.p.pm && det ? +(4.74 * mu / p).toPrecision(3) : "—"]); nrun++; }
    X.step(2); if (det) X.step(3); else X.note("Параллакс багажийн алдаанаас бага — илрээгүй. Илүү нарийн багаж сонго.");
    const ok = PLX.filter((q) => res[q[0]] && res[q[0]].det).length; if (ok >= 3) { X.step(4); X.result("Дэлхий Нарыг тойроход ойрын од алсын оддын дэвсгэр дээр жижиг <b>эллипс</b> зурна. Түүний их хагас тэнхлэг нь <b>параллакс p</b> — одноос харахад 1 а.н. харагдах өнцөг. Тригонометрээр <b>d (пк) = 1 / p (″)</b>: Центаврын Альфа p = 0.75″ → 1.33 пк, Хунгийн 61 p = 0.286″ → 3.5 пк (Бессель 1838 онд анх хэмжсэн). Эллипсийн хэлбэр одны эклиптикийн өргөргөөс хамаарна: b/a = |sin β| — эклиптикийн туйлд тойрог, эклиптик дээр шулуун хэрчим. Од өөрөө огторгуйд шилждэг (<b>хувийн хөдөлгөөн</b>) тул зам нь долгионт шугам болно; жилийн дараа ижил фазад хийсэн хоёр хэмжилтээр μ-г ялгаж, v<sub>t</sub> = 4.74·μ / p км/с хөндлөн хурдыг олно (Барнардын од ≈ 90 км/с). Газрын дурангийн ±60 мас алдаатай зөвхөн хамгийн ойрын одод хэмжигдэнэ; Hipparcos (±1 мас) ≈ 100 пк, Gaia (±0.03 мас) хэдэн мянган парсек хүртэл хүрнэ — үүнээс цааших зайн бүх арга параллакс дээр тулгуурлана."); }
  }
  const home = (sec) => S.frame({ center: [0, 0.35, 0], w: 3.9, h: 3.3, dir: top ? [0, 1, 0.02] : [0.25, 0.55, 1] }, sec);
  return {
    goal: "Оддын зайг шууд хэмжих цорын ганц арга бол <b>тригонометрийн параллакс</b>. Дэлхийн тойрог замын эсрэг хоёр цэгээс (суурь 2 а.н.) ойрын одыг ажиглаж, алсын оддын дэвсгэр дээрх <b>шилжилтийн эллипсийг</b> хэмжин параллакс p, зай d = 1/p, хувийн хөдөлгөөн ба хөндлөн хурдыг тодорхойлно.",
    kit: ["Нар, Дэлхийн бодит тойрог зам (1 нэгж = 1 а.н.; Нарыг ≈ 20, Дэлхийг ≈ 1 800 дахин томруулсан)", "Харааны шугам: Дэлхийгээс од руу (зургаан сарын өмнөх байрлалын шугам бүдэг)", "Астрометрийн дуран: одны байрлалыг дэвсгэр оддод харьцуулан мас-аар хэмжинэ (томруулсан талбай — картад)", "Гурван үеийн багаж: XIX зууны газрын дуран, Hipparcos, Gaia", "Бодит 8 од (Gaia DR3 / Hipparcos-ын параллакс, хувийн хөдөлгөөн)"],
    theory: "Ажиглагч шилжихэд ойрын биет алсын дэвсгэр дээр шилжиж харагдана — <b>параллакс</b>. Суурь нь Дэлхийн тойрог замын радиус (1 а.н.) бол жилийн параллакс p:<br><b>tg p = 1 а.н. / d</b> → <b>d (пк) = 1 / p (″)</b>; 1 пк = 206 265 а.н. = 3.26 г.ж.<br>Жилийн турш од тэнгэрт эллипс зурна: их хагас тэнхлэг p (эклиптиктэй зэрэгцээ), бага хагас тэнхлэг p·|sin β| (β — эклиптикийн өргөрөг).<br>Одны <b>хувийн хөдөлгөөн</b> μ (″/жил) эллипс дээр шулуун шилжилт нэмнэ; хөндлөн хурд <b>v<sub>t</sub> = 4.74·μ / p</b> км/с (μ, p — ″).<br>Хамгийн ойрын од ч p &lt; 1″ (Проксима 0.768″) — 2 км-ийн цаана байгаа 1 см-ийн зоосны харагдах өнцөг. Тиймээс Бессель 1838 он хүртэл хэн ч хэмжиж чадаагүй.",
    safety: "3D зурагт харааны хоёр шугам зэрэгцээ харагдана: бодит масштабаар од 200 000 а.н.-ээс хол тул 2p өнцгийг нүдээр ялгах боломжгүй — хэмжилтийг дурангийн томруулсан талбайд хийнэ. Нар, Дэлхийг томруулсан. Гэрлийн аберраци (±20″), агаар мандлын хугарлыг зассан гэж үзэв. Багажийн алдаа нэг хэмжилтийн σ; 36 хэмжилтээр дундажлахад p-ийн алдаа ≈ σ/3.",
    steps: ["Одоо сонго. Дурангийн талбайд (карт) од дэвсгэр оддын дунд хэрхэн шилжихийг, 3D-д Дэлхий хаана байгааг ажигла.", "«Нэг жил ажиглах» товчийг дар: 10 хоног тутам байрлал хэмжигдэж графикт цэг нэмэгдэнэ.", "Жилийн дараа хувийн хөдөлгөөнийг хасаж эллипс гарна: p, d хүснэгтэд бүртгэгдэнэ. Каталогийн утгатай харьцуул.", "Багажийг солиж Вега, Алтан гадас, Денебийг хэмж: аль багаж хэдэн парсек хүртэл «хүрч» байна вэ?", "3-аас доошгүй одыг хэмжиж эллипсийн b/a харьцааг эклиптикийн өргөрөгтэй, v_t-г одоор харьцуул."],
    params: [{ k: "star", n: "Од", opts: PLX.map((q) => [q[0], q[1] + " · V = " + q[7]]), v: "cyg61" }, { k: "inst", n: "Багаж (нэг хэмжилтийн алдаа)", opts: [["1", "Hipparcos дагуул · ±1 мас"], ["60", "Газрын дуран, XIX зуун · ±60 мас"], ["0.03", "Gaia дагуул · ±0.03 мас"]], v: "1" }, { k: "pm", n: "Одны хувийн хөдөлгөөнийг тооцох", bool: true, v: true }],
    actions: [{ k: "obs", n: "Нэг жил ажиглах", pri: true, icon: "timer" }, { k: "top", n: "Дээрээс / хажуугаас харах", icon: "eye" }],
    chart: { x: "Δλ·cos β, мас", y: "Δβ, мас", type: "scatter", series: [{ n: "Параллаксын эллипс (μ хассан)", c: "#e11d48" }, { n: "Түүхий байрлал", c: "#38bdf8" }] },
    cols: ["Од", "Багаж", "p, мас", "d, пк", "d, г.ж.", "p каталог, мас", "Зөрүү", "Эллипс b/a", "μ, ″/жил", "v_t, км/с"],
    reset() { res = {}; nrun = 0; top = false; S.clock.rate = 20; setStar(); home(0); },
    onParam(k) { if (k === "star") { setStar(); X.step(0); } else { if (obs) { obs = null; S.clock.rate = 20; X.plotClear(); } jdRef = S.clock.jd; geo(); card(); } },
    onAction(k) {
      if (k === "top") { top = !top; home(1); return; } if (obs) return;
      jdRef = S.clock.jd; obs = { jd0: S.clock.jd, n: 0, pts: [] }; S.clock.rate = YEAR_D / 7; X.plotClear(); X.step(1); X.note("Ажиглалт эхэллээ: Дэлхий нэг бүтэн тойрог хийтэл 10 хоног тутам хэмжинэ.");
    },
    tick(dt) {
      geo();
      if (obs) { const s = sig(), o = [0, 0]; let add = false;
        while (obs && S.clock.jd >= obs.jd0 + obs.n * YEAR_D / NOBS) { const i = obs.n, jd = obs.jd0 + i * YEAR_D / NOBS; off(jd, o); const x = o[0] + s * gz(i, nrun * 5 + 1), y = o[1] + s * gz(i, nrun * 5 + 2); obs.pts.push([i / NOBS, x, y]); if (i < NOBS) X.plot(1, +(x - obs.pts[0][1]).toPrecision(4), +(y - obs.pts[0][2]).toPrecision(4)); obs.n++; add = true; if (obs.n > NOBS) finish(); }
        if (add && obs) field();
      } else if (S.clock.jd - jdRef > 1.15 * YEAR_D) jdRef = S.clock.jd;
      tcT += dt; if (tcT > 0.12) { tcT = 0; field(); }
    },
    read() { const r = res[st[0]]; return [["Дэлхий — Нар", fmt.num(E.length(), 4), "а.н."], ["Шилжилт Δλ·cos β", fmt.num(cur[0], 4), "мас"], ["Шилжилт Δβ", fmt.num(cur[1], 4), "мас"], ["Параллакс p", r ? (r.det ? fmt.num(r.p, 4) : "илрээгүй") : obs ? "хэмжиж байна…" : "—", "мас"], ["Зай d", r && r.det ? fmt.num(1000 / r.p, 4) : "—", "пк"], ["Хэмжилт", obs ? Math.min(obs.n, NOBS) + " / " + NOBS : "—"]]; },
    busy: () => !!obs, snap: () => ({}), load() {},
  };
} };

/* ======================= m03 — Хос одны систем (хиртэлтэт хос одны гэрлийн муруй → радиус, хазайлт, температурын харьцаа) ======================= */
// [нэр, P хоног, M₁, M₂ (M☉), R₁, R₂ (R☉), T₁, T₂ (K), i°, K₁ + K₂ км/с-ийг Кеплерийн хуулиас тооцно].
//   Алгол — Kolbas нар 2015 (MNRAS 451, 4150), i — Baron нар 2012 (ApJ 752, 20); Менкалинан — Southworth нар 2007 (A&A 467, 1215); YY Gem — Torres & Ribas 2002 (ApJ 567, 1140).
const EBS = { algol: ["Алгол (Персейн Бета)", 2.867328, 3.39, 0.77, 2.87, 3.43, 12550, 4900, 81.4], betaur: ["Менкалинан (Залуучийн Бета)", 3.960047, 2.376, 2.291, 2.762, 2.568, 9350, 9200, 76.8], yygem: ["YY Gem (Кастор C)", 0.814282, 0.5992, 0.5992, 0.6191, 0.6191, 3820, 3820, 86.29] };
const aRsun = (Pd, M) => Math.cbrt(Math.pow(Pd / 365.25, 2) * M) * C.AU / C.Rsun;   // Кеплерийн 3-р хууль → a (R☉)
const lens = (r1, r2, d) => { if (d >= r1 + r2) return 0; if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2; const a = (d * d + r1 * r1 - r2 * r2) / (2 * d * r1), b = (d * d + r2 * r2 - r1 * r1) / (2 * d * r2); return r1 * r1 * Math.acos(clamp(a, -1, 1)) + r2 * r2 * Math.acos(clamp(b, -1, 1)) - 0.5 * Math.sqrt(Math.max(0, (-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2))); };
MODES.m03 = { title: "Хос одны систем", scene: { unit: 1e9, sky: { mw: 0.5 }, sun: false, clock: { rate: 0, show: true }, bloom: 0.8 }, make(S, X) {
  const T = S.T, NS = 160;
  const s1 = S.star({ k: "s1", n: "A", r: 2, temp: 12550, light: false, corona: false, gain: 0.95, spots: 0.07, seed: 3 }), s2 = S.star({ k: "s2", n: "B", r: 2.4, temp: 4900, light: false, corona: false, gain: 0.72, spots: 0.12, seed: 8 });
  const c1 = S.circle(1, { color: "#93c5fd", opacity: 0.5, n: 160 }), c2 = S.circle(1, { color: "#fca5a5", opacity: 0.5, n: 160 }), los = S.line([[0, 0, 0], [0, 0, 1]], { color: "#7df9ff", opacity: 0.8 }), lp = new T.Vector3(), mk = S.mark(() => lp, "Дэлхий рүү", { color: "#9ff4ff" }), hk = S.q === "hi" ? 0.14 : 0.26, h1 = halo(S, s1, { size: 8, color: "#ffffff", k: hk, fall: 2.8 }), h2 = halo(S, s2, { size: 8, color: "#ffffff", k: hk, fall: 2.8 });
  let d = EBS.algol, a = 1, t = 0, rec = null, done = new Set(), vw = "earth", fl = 1, nrec = 0;
  const inc = () => clamp(+X.p.inc || 90, 0, 90) * D2R, ph = () => ((t / d[1]) % 1 + 1) % 1;
  function flux(phi, i) { const th = TAU * phi + Math.PI / 2, lz = a * Math.sin(th) * Math.sin(i), dl = Math.sqrt(Math.max(a * a - lz * lz, 0)), A = lens(d[4], d[5], dl), S1 = Math.pow(d[6], 4), S2 = Math.pow(d[7], 4); return (S1 * (Math.PI * d[4] * d[4] - (lz > 0 ? A : 0)) + S2 * (Math.PI * d[5] * d[5] - (lz < 0 ? A : 0))) / (S1 * Math.PI * d[4] * d[4] + S2 * Math.PI * d[5] * d[5]); }
  function place() { const th = TAU * ph() + Math.PI / 2, Mt = d[2] + d[3], x = a * RSU * Math.cos(th), z = a * RSU * Math.sin(th); s1.pos.set(-x * d[3] / Mt, 0, -z * d[3] / Mt); s2.pos.set(x * d[2] / Mt, 0, z * d[2] / Mt); fl = flux(ph(), inc()); }
  function cam(sec) { const i = inc(), w = (2 * a + 2 * Math.max(d[4], d[5])) * RSU * 1.25, D = S.fit(w, vw === "top" ? w * 1.05 : w * 0.5); mk.show(vw === "top"); if (vw === "top") S.view({ pos: [0, D, D * 0.03], target: [0, 0, 0] }, sec); else S.view({ pos: [0, Math.cos(i) * D, Math.sin(i) * D], target: [0, 0, 0] }, sec);
    const L = a * RSU * 1.5; setLine(los, [[0, 0, 0], [0, Math.cos(i) * L, Math.sin(i) * L]]); lp.set(0, Math.cos(i) * L, Math.sin(i) * L); }
  function card() { const Mt = d[2] + d[3], Ks = TAU * a * C.Rsun / (d[1] * 86400) / 1000, im = Math.acos(clamp((d[4] + d[5]) / a, 0, 1)) * R2D;
    S.card("<h5>" + esc(d[0]) + "</h5><table><tr><td>Үе P</td><td>" + d[1].toFixed(4) + " хоног</td></tr><tr><td>Спектрээс: (K₁ + K₂)·sin i</td><td>" + fmt.num(Ks * Math.sin(d[8] * D2R), 4) + " км/с</td></tr><tr><td>Оддын зай a</td><td>" + fmt.num(a, 4) + " R☉ = " + fmt.num(a * RS_AU, 3) + " а.н.</td></tr><tr><td>Температур T₁ · T₂</td><td>" + fmt.num(d[6], 4) + " · " + fmt.num(d[7], 4) + " K</td></tr><tr><td>Бодит хазайлт i</td><td>" + d[8] + "°</td></tr><tr><td>Хиртэлт болох нөхцөл</td><td>i > " + im.toFixed(1) + "°</td></tr></table><small>Оддын хэмжээ, зай бодит масштабтай. Хазайлтыг өөрчилж Дэлхийгээс харахад хиртэлт хэрхэн өөрчлөгдөхийг туршина.</small>"); }
  function build() { d = EBS[X.p.sys] || EBS.algol; a = aRsun(d[1], d[2] + d[3]); rec = null; t = 0.75 * d[1];
    s1.setR(d[4] * RSU); s1.setTemp(d[6]); s1.u.uGain.value = sG(d[6]); S.rename(s1, d[0].split(" (")[0] + " A"); s2.setR(d[5] * RSU); s2.setTemp(d[7]); s2.u.uGain.value = sG(d[7]); S.rename(s2, d[0].split(" (")[0] + " B"); s1.u.uGran.value = gN(d[6]); s2.u.uGran.value = gN(d[7]); h1.material.uniforms.uSize.value = d[4] * RSU * 3.6; h1.material.uniforms.uCol.value.setRGB(...SP.tempRGB(d[6])); h2.material.uniforms.uSize.value = d[5] * RSU * 3.6; h2.material.uniforms.uCol.value.setRGB(...SP.tempRGB(d[7]));
    const Mt = d[2] + d[3]; c1.scale.setScalar(a * RSU * d[3] / Mt); c2.scale.setScalar(a * RSU * d[2] / Mt); place(); card(); cam(0); }
  function finish() {
    const i = inc(), sR = (d[4] + d[5]) / a, q = (1 - sR * sR) / Math.pow(Math.sin(i), 2), key = X.p.sys + "/" + (+X.p.inc).toFixed(1); rec = null; nrec++;
    const d1 = 1 - flux(0, i), d2 = 1 - flux(0.5, i), ecl = q < 1 && d1 > 1e-4;
    if (done.has(key)) return; done.add(key);
    if (!ecl) { X.row([d[0], (+X.p.inc).toFixed(1), d[1].toFixed(4), "0", "0", "—", "хиртэлт алга", "—", "—", "—"]); X.note("Энэ хазайлтад одод бие биенээ халхлахгүй — гэрэл тогтмол."); }
    else { const D = 2 * Math.acos(Math.sqrt(Math.max(q, 0))) / TAU * d[1] * (1 + 0.004 * nz(nrec, 1)), m1 = d1 * (1 + 0.01 * nz(nrec, 2)), m2 = d2 * (1 + 0.01 * nz(nrec, 3)), sm = Math.sqrt(Math.max(1 - Math.pow(Math.sin(i) * Math.cos(Math.PI * D / d[1]), 2), 0));
      X.row([d[0], (+X.p.inc).toFixed(1), d[1].toFixed(4), (m1 * 100).toFixed(1), (m2 * 100).toFixed(1), (-2.5 * lg(1 - m1)).toFixed(2), (D * 24).toFixed(2), sm.toFixed(3), (sm * a).toFixed(2), m2 > 1e-3 ? Math.pow(m2 / m1, 0.25).toFixed(2) : "—"]); X.step(2); }
    if (done.size >= 2) X.step(3);
    if (done.size >= 3) { X.step(4); X.result("Тойрог замын хавтгай нь харааны шугамтай бараг давхцсан хос од бие биенээ ээлжлэн халхалж, <b>гэрлийн муруйд хоёр хонхор</b> үүснэ. Хонхрын <b>үргэлжлэх хугацаа</b> оддын хэмжээг өгнө: (R₁ + R₂) / a = √(1 − sin²i·cos²(πD/P)); спектрээс олсон a-гаар үржүүлбэл радиусын нийлбэр километрээр гарна (Алгол: 6.3 R☉). <b>Гүний харьцаа</b> температурыг өгнө: хоёр хиртэлтэд ижил талбай халхлагдах тул гүн₂ / гүн₁ = (T₂ / T₁)⁴ — халуун од халхлагдах үед гүн хонхор. Хазайлтыг багасгахад хиртэлт хэсэгчилсэн болж гүехэрсээр cos i > (R₁ + R₂) / a үед бүрмөсөн алга болно: тэнгэрийн хос оддын ихэнх нь ийм учир хиртдэггүй. Хиртэлтэт хос од бол оддын радиус, массыг 1 %-ийн нарийвчлалтай хэмжих гол «жинлүүр, шугам» юм."); }
  }
  S.clock.text = () => "t = " + t.toFixed(2) + " хоног · фаз " + (((ph() + 0.5) % 1) - 0.5).toFixed(3) + (rec ? " · бичиж байна" : "");
  return {
    goal: "Дурангаар ганц цэг мэт харагдах хос одны хэмжээг яаж мэдэх вэ? <b>Хиртэлтэт хос одны</b> гэрлийн муруйг бичиж, хонхрын гүн ба үргэлжлэх хугацаанаас <b>оддын радиусын нийлбэр, температурын харьцаа</b>-г тодорхойлон, тойрог замын хазайлт хиртэлтэд хэрхэн нөлөөлөхийг туршина.",
    kit: ["Бодит гурван хиртэлтэт хос од (хэмжээ, зай бодит масштабтай; 1 нэгж = 1 сая км)", "Болометрийн фотометр: нийт гэрлийн урсгал (шуугиан ±0.2 %)", "Тойрог замын хазайлтын тохируулга (i = 90° — яг хажуугаас)", "Харааны шугамын заагч, Дэлхийгээс ба дээрээс харах камер", "Спектрийн хэмжилтийн үр дүн: үе P, оддын зай a (карт)"],
    theory: "Хос од ерөнхий массын төвөө тойрно. Тойрог замын хазайлт i ≈ 90° бол од бүр нөгөөгийнхөө урдуур өнгөрч гэрлийг нь халхална.<br>Тэнгэрт тусах төвүүдийн зай: <b>δ = a·√(1 − sin²i·sin²θ)</b>; δ &lt; R₁ + R₂ үед хиртэлт явагдана. Хиртэлт болох нөхцөл: <b>cos i &lt; (R₁ + R₂) / a</b>.<br>Хонхрын үргэлжлэх хугацаа D (эхний шүргэлтээс сүүлийн шүргэлт хүртэл): <b>(R₁ + R₂) / a = √(1 − sin²i·cos²(πD / P))</b>; i = 90° үед sin(πD / P).<br>Халхлагдсан талбай A хоёр хиртэлтэд ижил тул гүний харьцаа гадаргын тодролын харьцаатай тэнцэнэ: <b>гүн₂ / гүн₁ = (T₂ / T₁)⁴</b>.<br>a-г спектрээс олно: a·sin i = P·(K₁ + K₂) / 2π.",
    safety: "Одыг жигд тодролтой дугуй диск гэж тооцсон (захын харанхуйлал, Алголын дагуул одны түрлэгт сунасан хэлбэр, ойлтын нөлөөг тооцоогүй) тул бодит муруйгаас бага зэрэг ялгаатай: Алголын гол хонхор бодитоор V шүүлтүүрт 1.3 хэмжээ. Тойрог зам дугуй. Фотометр бүх долгионы урсгалыг (болометр) хэмжинэ.",
    steps: ["Системээ сонго. Дэлхийгээс харахад одод бие биенээ хэрхэн халхлахыг, уншилтын «Харьцангуй гэрэл»-ийг ажигла.", "«Гэрлийн муруй бичих» товчийг дар: нэг бүтэн үеийн муруй графикт зурагдана.", "Хүснэгтээс гүн, үргэлжлэх хугацаа D, (R₁ + R₂) / a, T₂ / T₁-ийг уншиж картын утгатай тулга.", "Хазайлт i-г 2–3°-аар бууруулж дахин бич: хонхор хэрхэн өөрчлөгдөж байна вэ? Хиртэлт алга болох i-г ол.", "Гурван системийг харьцуул: аль нь бараг ижил хоёр хонхортой вэ, яагаад?"],
    params: [{ k: "sys", n: "Хос од", opts: Object.keys(EBS).map((k) => [k, EBS[k][0]]), v: "algol" }, { k: "inc", n: "Тойрог замын хазайлт i", u: "°", min: 55, max: 90, step: 0.1, v: 81.4 }, { k: "spd", n: "Цагийн хурд", opts: SPEEDS, v: 1 }],
    actions: [{ k: "rec", n: "Гэрлийн муруй бичих (1 үе)", pri: true, icon: "timer" }, { k: "view", n: "Дэлхийгээс / дээрээс харах", icon: "eye" }],
    chart: { x: "Фаз", y: "Харьцангуй гэрэл", type: "line", series: [{ n: "Гэрлийн муруй", c: "#e11d48" }] },
    cols: ["Систем", "i, °", "P, хоног", "Гүн₁, %", "Гүн₂, %", "Δm₁", "D, цаг", "(R₁+R₂)/a", "R₁+R₂, R☉", "T₂/T₁"],
    reset() { done = new Set(); nrec = 0; vw = "earth"; build(); },
    onParam(k) { if (k === "sys") { build(); X.setParam("inc", d[8]); cam(0); place(); X.step(0); } else if (k === "inc") { if (rec) { rec = null; X.plotClear(); } place(); cam(0); } },
    onAction(k) { if (k === "view") { vw = vw === "earth" ? "top" : "earth"; cam(1); return; } if (rec) return; t = 0.75 * d[1]; rec = { t0: t, n: 0 }; X.plotClear(); X.step(1); },
    tick(dt) {
      t += Math.min(dt, 20) * d[1] / 8 * (+X.p.spd || 1); const i = inc();
      while (rec && t >= rec.t0 + rec.n * d[1] / NS) { const x = -0.25 + rec.n / NS; X.plot(0, +x.toFixed(4), +(flux(x, i) + 0.002 * gz(rec.n, nrec + 1)).toFixed(4)); rec.n++; if (rec.n > NS) finish(); }
      place();
    },
    read() { const i = inc(), th = TAU * ph() + Math.PI / 2, lz = Math.sin(th) * Math.sin(i), dl = a * Math.sqrt(Math.max(1 - lz * lz, 0)); return [["Харьцангуй гэрэл", fl.toFixed(4)], ["Бүдгэрэл Δm", (-2.5 * lg(fl)).toFixed(3), "маг"], ["Төвүүдийн харагдах зай δ", fmt.num(dl, 3), "R☉"], ["R₁ + R₂", fmt.num(d[4] + d[5], 3), "R☉"], ["Төлөв", dl < d[4] + d[5] ? (lz > 0 ? "B од A-г халхалж байна" : "A од B-г халхалж байна") : "хиртэлтгүй"], ["Бичлэг", rec ? Math.round(rec.n / NS * 100) + " %" : "—"]]; },
    busy: () => !!rec, snap: () => ({ t }), load(s) { if (Number.isFinite(s.t)) t = s.t; },
  };
} };

/* ======================= m04 — Олон одны систем (Кастор — зургаан од: спектрийн хос одны радиал хурд → массын функц) ======================= */
// Кастор (Ихрийн Альфа) = гурван спектрийн хос од. Үе, e, масс — Torres нар 2022 (ApJ 941, 8); YY Gem — Torres & Ribas 2002 (ApJ 567, 1140).
// Torres 2022, хүснэгт 5–6 (arXiv:2210.16322): A — P = 9.2127496 хоног, e = 0.48769, ω = 264.97°, i = 35.00°, K = 13.09 км/с, M = 2.371 + 0.3859 M☉; B — P = 2.92835083 хоног, e ≈ 0, i = 110.50° (энд 180° − i = 69.5°), K = 32.09 км/с,
//   M = 1.789 + 0.3865 M☉. γ — схемийн утга. A–B: P = 459 жил, a = 6.72″ ≈ 101 а.н. (зай 15.07 пк; загварт ≈ 104 а.н. гэж байрлуулсан); C: 71″ ≈ 1 100 а.н.
const CAS = {
  A: { n: "Кастор A", P: 9.2127496, e: 0.4877, w: 265, M1: 2.371, M2: 0.3859, i: 35.0, g: 6.0, R1: 2.09, R2: 0.38, T1: 10290, T2: 3600, pos: [-45.5, 0, 0], sb: 1, sp: "A1 V" },
  B: { n: "Кастор B", P: 2.92835083, e: 0, w: 0, M1: 1.789, M2: 0.3865, i: 69.5, g: -1.2, R1: 1.65, R2: 0.38, T1: 8840, T2: 3600, pos: [57.5, 0, 0], sb: 1, sp: "A5 Vm" },
  C: { n: "Кастор C (YY Gem)", P: 0.814282, e: 0, w: 0, M1: 0.5992, M2: 0.5992, i: 86.29, g: 2.0, R1: 0.6191, R2: 0.6191, T1: 3820, T2: 3820, pos: [330, -160, -1020], sb: 2, sp: "M1 Ve + M1 Ve" } };
const FM = 1.0361e-7;   // P·K³ / (2πG): K — км/с, P — хоног → M☉
MODES.m04 = { title: "Олон одны систем", scene: { unit: C.AU, sky: { mw: 0.55 }, sun: false, clock: { rate: 0, show: true }, bloom: 0.9, fly: { base: 0.05 } }, make(S, X) {
  const T = S.T, NS = 48, prs = {}, ep = new T.Vector3();
  for (const k of ["A", "B", "C"]) { const q = CAS[k], a = Math.cbrt(Math.pow(q.P / 365.25, 2) * (q.M1 + q.M2)), si = Math.sin(q.i * D2R), ci = Math.cos(q.i * D2R), Mt = q.M1 + q.M2, K1 = TAU * a * C.AU * q.M2 / Mt * si / (q.P * 86400 * Math.sqrt(1 - q.e * q.e)) / 1000;
    const g = new T.Group(); g.position.set(q.pos[0], q.pos[1], q.pos[2]); S.root.add(g);
    const b1 = S.star({ k: k + "a", n: q.n.split(" (")[0] + "a", r: q.R1 * RS_AU, temp: q.T1, light: false, corona: false, gain: sG(q.T1), spots: 0.08, prio: 8 }), b2 = S.star({ k: k + "b", n: q.n.split(" (")[0] + "b", r: q.R2 * RS_AU, temp: q.T2, light: false, corona: false, gain: sG(q.T2), spots: 0.13, prio: 5 });
    softGlint(S, b1); softGlint(S, b2); halo(S, b1, { size: q.R1 * RS_AU * 4, color: cssT(q.T1), k: S.q === "hi" ? 0.14 : 0.26, fall: 2.8 }); halo(S, b2, { size: q.R2 * RS_AU * 4, color: cssT(q.T2), k: S.q === "hi" ? 0.14 : 0.26, fall: 2.8 });
    const p = { k, q, a, si, ci, Mt, K1, K2: K1 * q.M1 / q.M2, b1, b2, g, u: [0, 0, 0], th: 0, v1: 0, v2: 0 }; prs[k] = p;
    for (const [f, c] of [[q.M2 / Mt, "#93c5fd"], [-q.M1 / Mt, "#fca5a5"]]) { const pts = []; for (let j = 0; j < 160; j++) { const E = j / 160 * TAU; rel(p, E, p.u); pts.push([p.u[0] * f, p.u[1] * f, p.u[2] * f]); } S.line(pts, { color: c, opacity: 0.55, closed: true, parent: g }); } }
  function rel(p, E, out) { const q = p.q, r = p.a * (1 - q.e * Math.cos(E)), nu = 2 * Math.atan2(Math.sqrt(1 + q.e) * Math.sin(E / 2), Math.sqrt(1 - q.e) * Math.cos(E / 2)), th = nu + q.w * D2R; p.th = th; out[0] = r * Math.cos(th); out[1] = r * Math.sin(th) * p.ci; out[2] = -r * Math.sin(th) * p.si; return out; }
  S.line([[-45.5, 0, 0], [57.5, 0, 0]], { color: "#ffd166", opacity: 0.45 }); S.line([[0, 0, 0], [330, -160, -1020]], { color: "#ffd166", opacity: 0.3 });
  const mAB = S.mark(new T.Vector3(6, 4, 0), "A–B: ≈ 104 а.н., P ≈ 460 жил", { color: "#ffd166" }), mC = S.mark(new T.Vector3(165, -70, -510), "AB–C: ≈ 1 100 а.н., P > 10 000 жил", { color: "#ffd166" });
  const earthA = S.line([[0, 0, 0], [0, 0, 1]], { color: "#7df9ff", opacity: 0.8 }), mE = S.mark(() => ep, "Дэлхий рүү", { color: "#9ff4ff" });
  let t = 0, rec = null, res = {}, cc = null, ccT = 0, nrec = 0, over = false;
  const cur = () => prs[X.p.comp] || prs.A, sig = () => +X.p.sig || 0.5;
  function place() { for (const k in prs) { const p = prs[k], q = p.q, E = SP.keplerE(TAU * (t / q.P % 1), q.e); rel(p, E, p.u); const f1 = q.M2 / p.Mt, f2 = -q.M1 / p.Mt; p.b1.pos.set(q.pos[0] + p.u[0] * f1, q.pos[1] + p.u[1] * f1, q.pos[2] + p.u[2] * f1); p.b2.pos.set(q.pos[0] + p.u[0] * f2, q.pos[1] + p.u[1] * f2, q.pos[2] + p.u[2] * f2);
      const c = Math.cos(p.th) + q.e * Math.cos(q.w * D2R); p.v1 = q.g + p.K1 * c; p.v2 = q.g - p.K2 * c; } }
  function spec() {   // спектрийн шугам (хурдны тэнхлэгээр): 1-р одны шугам Доплерийн шилжилтээр хөдөлнө; SB2-д хоёр шугам салж нийлнэ
    if (!cc) return; const p = cur(), q = p.q, W = 226, H = 96, vr = q.sb === 2 ? 170 : Math.max(60, 1.5 * p.K1 * (1 + q.e) + 20), wv = q.sb === 2 ? 14 : 9, pts = [];
    for (let j = 0; j <= 150; j++) { const v = -vr + 2 * vr * j / 150; let I = 1 - 0.55 * Math.exp(-Math.pow((v - p.v1) / wv, 2)); if (q.sb === 2) I -= 0.5 * Math.exp(-Math.pow((v - p.v2) / wv, 2)); pts.push([v, I + 0.006 * nz(j, 3)]); }
    plot2(cc, W, H, { xr: [-vr, vr], yr: [0.2, 1.08], yt: [0.5, 1], xl: "Доплерийн хурд, км/с (" + (q.sb === 2 ? "Hα" : "Mg II 448.1 нм") + ")", series: [{ pts, c: "#f8fafc" }], vl: [{ x: 0, n: "лаб." }, { x: p.v1, c: "#93c5fd", n: sgn(p.v1, 1), dy: 20 }] });
  }
  function card() { const p = cur(), q = p.q, r = res[p.k];
    cc = cardCv(S, "<h5>" + esc(q.n) + " — " + (q.sb === 2 ? "хоёр шугамт (SB2)" : "нэг шугамт (SB1)") + " хос</h5><table><tr><td>Тод одны анги</td><td>" + q.sp + (q.sb === 1 ? " → M₁ ≈ " + q.M1 + " M☉" : "") + "</td></tr><tr><td>Хазгай төв e</td><td>" + q.e + "</td></tr><tr><td>Үе P · далайц K₁</td><td><b>" + (r ? r.P.toFixed(4) + " хоног · " + (r.det ? r.K1.toFixed(1) + " км/с" : "илрээгүй") : "?") + "</b></td></tr><tr><td>" + (q.sb === 2 ? "M₁ · M₂ (i = " + q.i + "°)" : "Массын функц f(M)") + "</td><td><b>" + (r && r.det ? (q.sb === 2 ? r.m1.toFixed(3) + " · " + r.m2.toFixed(3) + " M☉" : r.f.toPrecision(3) + " M☉ → M₂ ≥ " + r.m2min.toFixed(2) + " M☉") : "?") + "</b></td></tr></table><small>Зургаан од гурван шатлалтай: ойр хос (хоног) → A–B (зуун жил) → C (түмэн жил). Оддын хэмжээ, зай бодит масштабтай.</small>", 226, 96); spec(); }
  function cam(sec) { const p = cur(), q = p.q, ext = p.a * (1 + q.e) * 1.12, D = S.fit(2.3 * ext, 1.6 * ext), n = Math.hypot(0.35, 0.5, 1); over = false; S.view({ pos: [q.pos[0] + 0.35 / n * D, q.pos[1] + 0.5 / n * D, q.pos[2] + D / n], target: q.pos.slice() }, sec);
    setLine(earthA, [q.pos, [q.pos[0], q.pos[1], q.pos[2] + ext * 0.9]]); ep.set(q.pos[0], q.pos[1], q.pos[2] + ext * 0.9); }
  function finish() {
    const p = cur(), q = p.q, s = sig(), v1 = rec.v1, v2 = rec.v2, K1 = (Math.max(...v1) - Math.min(...v1)) / 2, K2 = q.sb === 2 ? (Math.max(...v2) - Math.min(...v2)) / 2 : 0, P = q.P * (1 + 0.0004 * nz(nrec, 4)), det = K1 > 2.5 * s, ee = Math.pow(1 - q.e * q.e, 1.5), key = p.k + "/" + s; rec = null;
    const f = FM * ee * K1 * K1 * K1 * P; let lo = 0, hi = 20; for (let j = 0; j < 40; j++) { const m = (lo + hi) / 2; if (m * m * m / Math.pow(q.M1 + m, 2) < f) lo = m; else hi = m; }
    const s3 = Math.pow(p.si, 3), m1 = FM * ee * Math.pow(K1 + K2, 2) * K2 * P / s3, m2 = FM * ee * Math.pow(K1 + K2, 2) * K1 * P / s3, first = !res[key]; res[key] = 1; res[p.k] = { P, K1, K2, det, f, m2min: lo, m1, m2 }; card();
    if (first) X.row([q.n, "±" + s, P.toFixed(4), det ? K1.toFixed(1) : "< " + (2.5 * s).toFixed(1), q.sb === 2 ? K2.toFixed(1) : "харагдахгүй", det ? (q.sb === 2 ? (m1 * s3).toFixed(3) + " (M₁·sin³i)" : f.toPrecision(3)) : "—", det ? (q.sb === 2 ? m1.toFixed(3) + " + " + m2.toFixed(3) : "M₂ ≥ " + lo.toFixed(2)) : "—", det ? +(K1 * P * 86400 * Math.sqrt(1 - q.e * q.e) / TAU / 1e6).toPrecision(3) : "—", q.M1 + " + " + q.M2]);
    X.step(2); if (!det) X.note("Хурдны далайц спектрографын алдаанаас бага — дагуул илрээгүй. Нарийвчлалыг сайжруул."); if (q.sb === 2 && det) X.step(3);
    const n = ["A", "B", "C"].filter((k) => res[k] && res[k].det).length; if (n >= 3) { X.step(4); X.result("Кастор нүдэнд ганц од, дуранд гурван од (A, B, C), спектрографт <b>зургаан од</b>: гурвуулаа ойр <b>спектрийн хос од</b>. Шугамын Доплерийн шилжилтийн үе P ба далайц K-аас <b>массын функц f(M) = P·K₁³·(1 − e²)<sup>3/2</sup> / 2πG = (M₂·sin i)³ / (M₁ + M₂)²</b> гарна. Нэг шугамт хост (A, B) дагуулын шугам харагдахгүй, хазайлт мэдэгдэхгүй тул зөвхөн <b>доод хязгаар</b> M₂ ≥ … олдоно — хоёр дагуул хоёулаа ≈ 0.2–0.4 M☉-ийн улаан одой. Хоёр шугамт, хиртэлтэт C хост (YY Gem) i мэдэгдэх тул хоёр масс яг гарна: 0.60 + 0.60 M☉. Олон одны систем үргэлж <b>шаталсан</b> бүтэцтэй: үе нь 0.8–9 хоног → ≈ 460 жил → > 10 000 жил гэж шат бүрд зуу дахинаас илүү ялгаатай — эс бөгөөс таталцлын харилцан үйлчлэлээр нэг од нь шидэгдэж систем задарна."); }
  }
  S.clock.text = () => { const q = cur().q; return "t = " + t.toFixed(2) + " хоног · " + q.n + ": фаз " + (t / q.P % 1).toFixed(2) + (rec ? " · бичиж байна" : ""); };
  return {
    goal: "Ихрийн ордны Кастор бол <b>зургаан одны систем</b>. Гурван бүрэлдэхүүн (A, B, C) тус бүрийн спектрийн шугамын <b>Доплерийн шилжилтийг</b> нэг тойролтын турш хэмжиж, радиал хурдын муруйн үе, далайцаас <b>массын функц</b> ба дагуулын массыг тогтоон, олон одны системийн шаталсан бүтцийг судална.",
    kit: ["Касторын зургаан од бодит масштабаар (1 нэгж = 1 а.н.): гурван ойр хос, A–B ≈ 104 а.н., C ≈ 1 100 а.н.", "Өндөр ялгах чадалтай спектрограф: шугамын Доплерийн хурд (нарийвчлалыг сонгоно)", "Радиал хурдын муруй бичигч (нэг үе, 48 хэмжилт)", "Тойрог замын шугам, харааны шугамын сум"],
    theory: "Хос одны тойрог зам дуранд ялгагдахгүй ойр бол спектр илчилнэ: од бидэн рүү ойртоход шугам хөх тал руу, холдоход улаан тал руу шилжинэ — <b>v = c·Δλ / λ</b>.<br>Радиал хурдын муруй: <b>v(t) = γ + K·[cos(ν + ω) + e·cos ω]</b>; дугуй тойрог замд синусоид, сунасан замд тэгш бус.<br><b>Массын функц</b>: f(M) = P·K₁³·(1 − e²)<sup>3/2</sup> / (2πG) = (M₂·sin i)³ / (M₁ + M₂)² — P хоногоор, K км/с-ээр бол f = 1.036×10⁻⁷·P·K₁³·(1 − e²)<sup>3/2</sup> M☉.<br>Хоёр одны шугам хоёулаа харагдвал (SB2): M₁·sin³i = 1.036×10⁻⁷·P·(K₁ + K₂)²·K₂·(1 − e²)<sup>3/2</sup>, M₁ / M₂ = K₂ / K₁.<br>Хазайлт i-г зөвхөн хиртэлт эсвэл харагдах тойрог замаас мэднэ.",
    safety: "A–B ба C-ийн харилцан байрлалыг хөдөлгөөнгүй (зуун, мянган жилийн үетэй), схемчилж байрлуулсан. A, B хосын үе, e, i, масс — Torres нар (2022)-ын шийдээс (K₁ = 13.1 ба 32.1 км/с), γ нь схемийн утга; бүдэг дагуулуудын радиус, температур үнэлгээ. Хурдны далайцыг (max − min) / 2-оор авдаг тул шуугиан ихтэй үед бага зэрэг хэтэрнэ.",
    steps: ["Бүрэлдэхүүнээ сонго: камер тэр ойр хос руу очно. Хоёр од массын төвөө тойрохыг, картын шугам шилжихийг ажигла.", "«Радиал хурдын муруй бичих» товчийг дар: нэг үеийн турш v(t) графикт зурагдана.", "Хүснэгтээс K₁, массын функц, M₂-ийн доод хязгаарыг унш. Сунасан тойрог замтай A-гийн муруй яагаад тэгш бус вэ?", "C (YY Gem)-г хэмж: хоёр шугам салж нийлнэ — хоёр масс тус тусдаа гарна.", "Гурвууланг хэмжээд «Бүтэн системийг харах» товчоор шаталсан бүтцийг ажигла. Спектрографын алдааг ±10 км/с болговол аль дагуул «алга болох» вэ?"],
    params: [{ k: "comp", n: "Бүрэлдэхүүн", opts: [["A", "Кастор A (P = 9.2 хоног)"], ["B", "Кастор B (P = 2.9 хоног)"], ["C", "Кастор C = YY Gem (P = 0.81 хоног)"]], v: "A" }, { k: "sig", n: "Спектрографын нарийвчлал", opts: [["0.5", "±0.5 км/с"], ["3", "±3 км/с"], ["10", "±10 км/с"]], v: "0.5" }, { k: "spd", n: "Цагийн хурд", opts: SPEEDS, v: 1 }],
    actions: [{ k: "rec", n: "Радиал хурдын муруй бичих", pri: true, icon: "timer" }, { k: "all", n: "Бүтэн системийг харах", icon: "eye" }, { k: "near", n: "Сонгосон хос руу буцах", icon: "arrow" }],
    chart: { x: "Тойргийн фаз", y: "Радиал хурд, км/с", type: "scatter", series: [{ n: "1-р од (тод)", c: "#2563eb" }, { n: "2-р од (дагуул)", c: "#e11d48" }] },
    cols: ["Хос", "σ, км/с", "P, хоног", "K₁, км/с", "K₂, км/с", "f(M), M☉", "Масс, M☉", "a₁·sin i, сая км", "Лавлах M₁ + M₂"],
    reset() { res = {}; rec = null; nrec = 0; t = 0; place(); card(); cam(0); },
    onParam(k) { if (k === "comp") { rec = null; X.plotClear(); place(); card(); cam(1.4); X.step(0); } else if (k === "sig" && rec) { rec = null; X.plotClear(); } },
    onAction(k) {
      if (k === "all") { over = true; S.frame({ center: [225, -70, -607], w: 1750, h: 1100, dir: [0.75, 0.45, 0.5] }, 1.6); X.step(4); return; } if (k === "near") { cam(1.4); return; } if (rec) return;
      rec = { t0: t, n: 0, v1: [], v2: [] }; nrec++; X.plotClear(); X.step(1);
    },
    tick(dt) {
      const p = cur(), q = p.q; t += Math.min(dt, 20) * q.P / 8 * (+X.p.spd || 1);
      while (rec && t >= rec.t0 + rec.n * q.P / NS) { const ts = rec.t0 + rec.n * q.P / NS, E = SP.keplerE(TAU * (ts / q.P % 1), q.e); rel(p, E, p.u); const c = Math.cos(p.th) + q.e * Math.cos(q.w * D2R), s = sig(), v1 = q.g + p.K1 * c + s * gz(rec.n, nrec * 3 + 1), v2 = q.g - p.K2 * c + s * gz(rec.n, nrec * 3 + 2);
        rec.v1.push(v1); X.plot(0, +(rec.n / NS).toFixed(4), +v1.toFixed(2)); if (q.sb === 2) { rec.v2.push(v2); X.plot(1, +(rec.n / NS).toFixed(4), +v2.toFixed(2)); } rec.n++; if (rec.n > NS) finish(); }
      place(); ccT += dt; if (ccT > 0.1) { ccT = 0; spec(); }
    },
    read() { const p = cur(), q = p.q, sep = Math.hypot(p.u[0], p.u[1], p.u[2]); return [["Хос", q.n], ["Оддын хоорондох зай", fmt.num(sep, 3), "а.н."], ["1-р одны радиал хурд", sgn(p.v1, 1), "км/с"], ["Шугамын шилжилт Δλ", sgn(448.1 * p.v1 / 299792.458 * 1000, 1), "пм"], ["2-р одны радиал хурд", q.sb === 2 ? sgn(p.v2, 1) : "шугам харагдахгүй", q.sb === 2 ? "км/с" : ""], ["Бичлэг", rec ? Math.round(rec.n / NS * 100) + " %" : "—"]]; },
    busy: () => !!rec, snap: () => ({ t }), load(s) { if (Number.isFinite(s.t)) t = s.t; },
  };
} };

/* ======================= m05 — Хувьсах од (гэрлийн муруй бичиж төрлөөр ангилах) ======================= */
// Үе, хэмжээний хязгаар — GCVS (General Catalogue of Variable Stars, Samus нар 2017) ба AAVSO VSX. Радиус, температур, лугшилтын далайц — ойролцоо үнэлгээ.
const VARS = [
  { n: "Лирын RR", ty: "rr", P: 0.56687, m1: 7.06, m2: 8.12, rise: 0.17, R: 5.1, T: 6600, dR: 0.07, dT: 600 },
  { n: "Алгол (Персейн Бета)", ty: "ea", P: 2.86733, m1: 2.12, m2: 3.39, sec: 0.06, R: 2.87, T: 12550, R2: 3.43, T2: 4900, a: 13.7 },
  { n: "Мира (Китийн Омикрон)", ty: "m", P: 331.96, m1: 3.4, m2: 9.3, rise: 0.38, R: 370, T: 3050, dR: 0.16, dT: 250 },
  { n: "Цефейн Дельта", ty: "cep", P: 5.36627, m1: 3.48, m2: 4.37, rise: 0.27, R: 44.5, T: 5900, dR: 0.06, dT: 500 },
  { n: "Лирын Бета (Шелиак)", ty: "eb", P: 12.94, m1: 3.25, m2: 4.36, sec: 0.6, R: 15, T: 13300, R2: 9, T2: 9000, a: 58 },
  { n: "Щитийн Дельта", ty: "dsct", P: 0.19377, m1: 4.60, m2: 4.79, rise: 0.4, R: 4.1, T: 7000, dR: 0.012, dT: 120 },
  { n: "Бетельгейзе", ty: "sr", P: 420, m1: 0.2, m2: 1.1, R: 764, T: 3600, dR: 0.05, dT: 100 }];
const VCLS = [["none", "— сонгоогүй —"], ["cep", "Цефеид (δ Cep төрөл)"], ["rr", "RR Лирын төрөл"], ["m", "Мирид (урт үет)"], ["sr", "Хагас зөв (SR)"], ["dsct", "δ Щитийн төрөл"], ["ea", "Алгол төрлийн хиртэлтэт (EA)"], ["eb", "β Лирын төрлийн хиртэлтэт (EB)"]];
function vmag(v, t) {
  const ph = ((t / v.P) % 1 + 1) % 1, A = v.m2 - v.m1;
  if (v.ty === "ea") { const x = Math.min(ph, 1 - ph), y = Math.abs(ph - 0.5), w = 0.07; return v.m1 + (x < w ? A * (0.5 + 0.5 * Math.cos(Math.PI * x / w)) : 0) + (y < w ? v.sec * (0.5 + 0.5 * Math.cos(Math.PI * y / w)) : 0); }
  if (v.ty === "eb") { const c = Math.max(0, Math.cos(TAU * ph)); return v.m1 + v.sec * (0.5 + 0.5 * Math.cos(2 * TAU * ph)) + (A - v.sec) * c * c; }
  if (v.ty === "sr") return 0.62 + 0.3 * Math.sin(TAU * t / 420) + 0.17 * Math.sin(TAU * t / 2100 + 1) + 0.1 * Math.sin(TAU * t / 185 + 2);
  const r = v.rise, u = ph < 1 - r ? ph / (1 - r) : (1 - ph) / r; return v.m1 + A * (0.5 - 0.5 * Math.cos(Math.PI * u));
}
MODES.m05 = { title: "Хувьсах од", scene: { unit: 1e9, sky: { mw: 0.45 }, sun: false, clock: { rate: 0, show: true }, bloom: 0.9 }, make(S, X) {
  const T = S.T, NS = 100, DK = 3000;
  const vs = S.star({ k: "var", n: "Хувьсах од №1", r: 3, temp: 6600, light: false, corona: false, gain: 0.9, spots: 0.08, prio: 9 }), vc = S.star({ k: "comp", n: "Дагуул од", r: 2, temp: 4900, light: false, corona: false, gain: 0.72, spots: 0.12, prio: 3 });
  const k1 = S.star({ k: "k1", n: "Харьцуулах од A", r: 1, temp: 6200, light: false, corona: false, prio: 6 }), k2 = S.star({ k: "k2", n: "Харьцуулах од B", r: 1, temp: 4800, light: false, corona: false, prio: 6 });
  const gv = softGlint(S, vs), g1 = softGlint(S, k1), g2 = softGlint(S, k2), s0 = gv.uS.value, hk = S.q === "hi" ? 0.16 : 0.3, hv = halo(S, vs, { size: 12, color: "#ffffff", k: hk, fall: 2.7 }), hc = halo(S, vc, { size: 8, color: "#ffffff", k: hk, fall: 2.7 });
  let v = VARS[0], idx = 0, t = 0, obs = null, meas = {}, shown = new Set(), okSet = new Set(), cc = null, mnow = 0, near = false, nobs = 0;
  const win = () => +X.p.win || 2, R0 = () => v.R * RSU;
  S.onRender(() => { gv.uS.value = s0 * clamp(2.6 * Math.pow(10, -0.11 * (mnow - v.m1)), 0.75, 2.6); gv.uK.value = clamp(1.7 * Math.pow(10, -0.12 * (mnow - v.m1)), 0.45, 1.7); });
  function curve() { if (!cc) return; const m = meas[idx], pts = obs ? obs.pts : m ? m.pts : [], W = 226, H = 110, w = obs ? obs.W : m ? m.W : win(); plot2(cc, W, H, { xr: [0, w], yr: [v.m2 + 0.25 * (v.m2 - v.m1) + 0.05, v.m1 - 0.25 * (v.m2 - v.m1) - 0.05], xl: "t, хоног", yl: "m", series: [{ pts, c: "#fde68a", pt: true, w: 1.5 }] }); }
  function card() { const m = meas[idx], nm = shown.has(idx) ? v.n : "Хувьсах од №" + (idx + 1);
    cc = cardCv(S, "<h5>" + esc(nm) + "</h5><table><tr><td>Үе P</td><td><b>" + (m ? (m.valid ? fmt.num(m.P, 4) + " хоног" : m.why) : "?") + "</b></td></tr><tr><td>Хэмжээ (тод · бүдэг)</td><td>" + (m ? m.m1.toFixed(2) + " · " + m.m2.toFixed(2) + " (Δm = " + (m.m2 - m.m1).toFixed(2) + ")" : "?") + "</td></tr><tr><td>Муруйн хэлбэр</td><td>" + (m && m.valid ? m.shape : "?") + "</td></tr></table><small>Гэрлийн муруй (хэмжээний тэнхлэг урвуу: дээш — тод). Харьцуулах A, B оддын тогтмол гэрэлтэй жишиж хэмжинэ.</small>", 226, 110); curve(); }
  function setup() {
    idx = clamp(+X.p.star || 0, 0, VARS.length - 1); v = VARS[idx]; obs = null; near = false; t = 0; const r = R0(), D = r * DK;
    vs.setR(r); vs.setTemp(v.T); vs.u.uGain.value = sG(v.T); vs.u.uGran.value = gN(v.T); vs.pos.set(0, 0, 0); S.rename(vs, shown.has(idx) ? v.n : "Хувьсах од №" + (idx + 1)); vc.show(false); hv.material.uniforms.uCol.value.setRGB(...SP.tempRGB(v.T)); if (v.R2) { vc.setR(v.R2 * RSU); vc.setTemp(v.T2); vc.u.uGain.value = sG(v.T2); vc.u.uGran.value = gN(v.T2); hc.material.uniforms.uSize.value = v.R2 * RSU * 3.8; hc.material.uniforms.uCol.value.setRGB(...SP.tempRGB(v.T2)); }
    const ma = Math.round((v.m1 - 0.4) * 10) / 10, mb = Math.round((v.m2 + 0.3) * 10) / 10; k1.setR(r); k1.pos.set(-0.3 * D, 0.11 * D, 0); S.rename(k1, "Харьцуулах од A · m = " + ma.toFixed(1)); k2.setR(r); k2.pos.set(0.26 * D, -0.14 * D, 0); S.rename(k2, "Харьцуулах од B · m = " + mb.toFixed(1));
    g1.uS.value = s0 * 2.4; g1.uK.value = 1.5; g2.uS.value = s0 * clamp(2.6 * Math.pow(10, -0.11 * (mb - v.m1)), 0.75, 2.6); g2.uK.value = clamp(1.7 * Math.pow(10, -0.12 * (mb - v.m1)), 0.45, 1.7);
    phys(); card(); S.view({ pos: [0, 0, D], target: [0, 0, 0] }, 0);
  }
  function phys() {   // физик загвар: лугшдаг од агшиж тэлнэ; хиртэлтэт хост дагуул од тойрно
    mnow = vmag(v, t); const ph = ((t / v.P) % 1 + 1) % 1; hv.material.uniforms.uSize.value = vs.r * 3.8;
    if (v.dR) { const f = clamp((v.m2 - mnow) / (v.m2 - v.m1), 0, 1); vs.setR(R0() * (1 + v.dR * Math.sin(TAU * (ph + 0.1)))); vs.setTemp(v.T + v.dT * (2 * f - 1)); }
    if (v.R2 && near) { const th = TAU * ph + Math.PI / 2, a = v.a * RSU; vc.pos.set(a * Math.cos(th), 0, a * Math.sin(th)); }
  }
  function finish() {
    const pts = obs.pts, W = obs.W, nP = W / v.P, valid = nP >= 1.3 && nP <= 30; let lo = 99, hi = -99; for (const p of pts) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); } obs = null;
    const ecl = v.ty === "ea" || v.ty === "eb", shape = v.ty === "sr" ? "жигд бус, олон үет" : ecl ? (v.ty === "ea" ? "тэгш, огцом хонхор " : "долгион, хонхор ") + (v.m2 - v.m1).toFixed(2) + " / " + v.sec.toFixed(2) : "өсөлт " + Math.round(v.rise * 100) + " % · бууралт " + Math.round(100 - v.rise * 100) + " %";
    const m = meas[idx] = { W, pts, valid, why: nP < 1.3 ? "тодорхойгүй: цонх богино" : "тодорхойгүй: түүвэр хэт сийрэг", P: v.P * (1 + 0.004 * nz(nobs, 2) * Math.min(3 / nP, 2)), m1: lo, m2: hi, shape }; card();
    X.row(["№" + (idx + 1), W, valid ? +m.P.toPrecision(4) : "—", lo.toFixed(2), hi.toFixed(2), (hi - lo).toFixed(2), valid ? shape : "—", "—", valid ? "хэмжсэн" : m.why]);
    if (valid) { X.step(1); X.step(2); } else X.note(nP < 1.3 ? "Цонх нэг үеэс богино байна — үе тодорхойлогдсонгүй. Ажиглалтын цонхыг уртасга." : "Хэмжилт хэт сийрэг: нэг үед 3-аас цөөн цэг ногдож муруй эвдэрлээ. Цонхыг богиносго.");
  }
  function classify() {
    const m = meas[idx], c = X.p.cls; if (!m || !m.valid) { X.note("Эхлээд тохирох цонхоор гэрлийн муруйг бичиж үеийг хэмж."); return; } if (c === "none") { X.note("«Таны ангилал» жагсаалтаас төрлийг сонго."); return; }
    const ok = c === v.ty, cn = VCLS.find((q) => q[0] === c)[1]; X.row(["№" + (idx + 1) + (ok ? " = " + v.n : ""), m.W, +m.P.toPrecision(4), m.m1.toFixed(2), m.m2.toFixed(2), (m.m2 - m.m1).toFixed(2), m.shape, cn, ok ? "зөв" : "буруу"]);
    if (!ok) { X.note("Тохирохгүй байна. Үе, далайц, муруйн хэлбэрийг онолын хэсгийн түлхүүр хүснэгттэй дахин тулга."); return; }
    shown.add(idx); S.rename(vs, v.n); card(); X.step(3); if (!okSet.has(idx)) { okSet.add(idx); X.plot(v.ty === "ea" || v.ty === "eb" ? 1 : 0, +lg(m.P).toFixed(3), +(m.m2 - m.m1).toFixed(2)); }
    if (okSet.size >= 4) { X.step(4); X.result("Хувьсах одыг <b>гэрлийн муруйгаар</b> нь таньдаг. <b>Лугшдаг</b> одод (цефеид, RR Лирын, δ Щитийн, мирид) агшиж тэлэхдээ радиус, температураа өөрчилнө: муруй нь тасралтгүй, ихэвчлэн <b>хурдан тодорч удаан бүдгэрнэ</b>; үе нь одны нягтаас хамаарна (P ∝ 1/√ρ) — жижиг нягт δ Щитийн од хэдэн цагаар, аварга мирид жилээр лугшина. <b>Хиртэлтэт</b> хос од өөрөө өөрчлөгдөхгүй: Алгол төрөлд гэрэл ихэнх хугацаанд тогтмол байж, огцом хонхор гарна; β Лирын төрөлд одод бие биедээ шүргэлцэм ойр, сунасан тул гэрэл тасралтгүй өөрчлөгдөнө. Ажиглалтын цонх чухал: үеэс богино бол мөчлөг харагдахгүй, хэт урт бол сийрэг түүврээс хуурамч муруй гарна. Цефеид, RR Лирын од үе–гэрэлтэлтийн хамаарлаараа сансрын зайн «стандарт лаа» болдог."); }
  }
  S.clock.text = () => "t = " + (t < 10 ? t.toFixed(3) : t.toFixed(1)) + " хоног · m = " + mnow.toFixed(2) + (obs ? " · ажиглаж байна" : "");
  return {
    goal: "Гэрэл нь өөрчлөгддөг долоон «үл мэдэгдэх» одыг фотометрээр ажиглаж <b>гэрлийн муруйг</b> бичин, үе, далайц, муруйн хэлбэрээр нь <b>төрлийг нь тодорхойлно</b>: лугшдаг од уу, хиртэлтэт хос од уу? Дараа нь ойртож жинхэнэ шалтгааныг нүдээр харна.",
    kit: ["Дурангийн талбай: хувьсах од ба тогтмол гэрэлтэй хоёр харьцуулах од (гялбааны хэмжээ — тод байдал)", "Дифференциал фотометр: m-ийг харьцуулах одтой жишиж хэмжинэ (±0.012 хэмжээ)", "Ажиглалтын цонхны сонголт (12 цаг … 1000 хоног; цонх бүрд 100 хэмжилт)", "Ангиллын түлхүүр (онолын хэсэгт)", "Ойртсон үед: лугшилт ба хос одны физик загвар (бодит хэмжээ, 1 нэгж = 1 сая км)"],
    theory: "Ангиллын түлхүүр:<br><b>δ Щитийн</b> — P &lt; 0.3 хоног, Δm &lt; 0.3, бараг синусоид.<br><b>RR Лирын</b> — P = 0.2–1 хоног, Δm ≈ 0.5–1.5, маш огцом өсөлт (үеийн ≈ 15–20 %).<br><b>Цефеид</b> — P = 1–100 хоног, Δm ≈ 0.5–1.5, хурдан өсөж удаан буурна (өсөлт ≈ 25–30 %).<br><b>Мирид</b> — P = 80–1000 хоног, Δm &gt; 2.5 (улаан аварга).<br><b>Хагас зөв (SR)</b> — P = 30–2000 хоног, Δm &lt; 2, мөчлөг бүр өөр.<br><b>Алгол төрөл (EA)</b> — гэрэл тогтмол (тэгш), үе үе огцом хонхор; хоёр дахь хонхор маш гүехэн.<br><b>β Лирын төрөл (EB)</b> — гэрэл тасралтгүй өөрчлөгдөнө, хоёр өөр гүнтэй хонхор.<br>Хэмжээний зөрүү: Δm = 2.5·lg(F₁ / F₂); Δm = 1 бол 2.5 дахин, Δm = 5 бол 100 дахин.",
    safety: "Гэрлийн муруйг каталогийн үе, далайцаар загварчилсан (бодит муруй мөчлөгөөс мөчлөгт бага зэрэг өөрчлөгдөнө; Мирагийн далайц 3–7 хэмжээний хооронд хэлбэлздэг). Ойртсон үеийн лугшилтын далайц, хос одны хэмжээ ойролцоо; β Лирын дагуул зузаан дискэнд нуугдсан байдгийг энгийн одоор орлуулсан. Бодит ажиглалтад өдөр шөнийн завсар, цаг агаар саад болно.",
    steps: ["Одоо сонго. Дурангийн талбайд түүний гялбаа харьцуулах одтой жишихэд өөрчлөгдөж байна уу?", "Ажиглалтын цонхоо сонгоод «Гэрлийн муруй бичих» товчийг дар. Муруй картад зурагдана.", "Үе тодорхойлогдоогүй бол цонхыг уртасгаж/богиносгож давт. Үе, Δm, хэлбэрийг түлхүүртэй тулга.", "«Таны ангилал»-ыг сонгоод «Ангилах» товчийг дар. Зөв бол одны нэр нээгдэнэ.", "«Ойртож харах» товчоор очиж шалтгааныг ажигла. 4-өөс доошгүй одыг ангилж lg P – Δm график дээрх байрлалыг харьцуул."],
    params: [{ k: "star", n: "Ажиглах од", opts: VARS.map((q, i) => [String(i), "Хувьсах од №" + (i + 1)]), v: "0" }, { k: "win", n: "Ажиглалтын цонх", opts: [["2", "2 хоног"], ["0.5", "12 цаг"], ["6", "6 хоног"], ["20", "20 хоног"], ["45", "45 хоног"], ["1000", "1000 хоног"]], v: "2" }, { k: "cls", n: "Таны ангилал", opts: VCLS, v: "none" }],
    actions: [{ k: "obs", n: "Гэрлийн муруй бичих", pri: true, icon: "timer" }, { k: "cls", n: "Ангилах", icon: "check" }, { k: "near", n: "Ойртож харах / дуран руу буцах", icon: "eye" }],
    chart: { x: "lg P (хоног)", y: "Далайц Δm", type: "scatter", series: [{ n: "Лугшдаг од", c: "#e11d48" }, { n: "Хиртэлтэт хос од", c: "#2563eb" }] },
    cols: ["Од", "Цонх, хоног", "P, хоног", "m тод", "m бүдэг", "Δm", "Муруйн хэлбэр", "Ангилал", "Дүн"],
    reset() { meas = {}; shown = new Set(); okSet = new Set(); nobs = 0; setup(); },
    onParam(k) { if (k === "star") { setup(); X.step(0); } else if (k === "win" && obs) { obs = null; curve(); } },
    onAction(k) {
      if (k === "cls") { classify(); return; }
      if (k === "near") { near = !near; if (near) { vc.show(!!v.R2); phys(); S.goto(vs, { dist: v.R2 ? Math.max(2.2 * v.a / v.R, 5) : 5, dir: [0.25, 0.13, 1], sec: 2.4 }); } else { vc.show(false); S.view({ pos: [0, 0, R0() * DK], target: [0, 0, 0] }, 1.6); } return; }
      if (obs) return; nobs++; obs = { t0: t, n: 0, W: win(), pts: [] };
    },
    tick(dt) {
      const W = obs ? obs.W : win(); t += Math.min(dt, 20) * W / 6;
      let add = false; while (obs && t >= obs.t0 + obs.n * obs.W / NS) { const ts = obs.t0 + obs.n * obs.W / NS; obs.pts.push([obs.n * obs.W / NS, vmag(v, ts) + 0.012 * gz(obs.n, nobs)]); obs.n++; add = true; if (obs.n > NS) finish(); }
      if (add && obs && obs.n % 3 === 0) curve(); phys();
    },
    read() { const m = meas[idx]; return [["Харагдах хэмжээ m", mnow.toFixed(2), "маг"], ["Харьцангуй гэрэл (хамгийн тодтой)", fmt.num(Math.pow(10, -0.4 * (mnow - v.m1)), 3)], ["Цонх / хэмжилтийн завсар", fmt.num(win(), 3) + " / " + fmt.num(win() / NS * 24, 3), "хоног / цаг"], ["Үе P", m ? (m.valid ? fmt.num(m.P, 4) : "тодорхойгүй") : obs ? "хэмжиж байна…" : "—", "хоног"], ["Далайц Δm", m ? (m.m2 - m.m1).toFixed(2) : "—", "маг"], ["Ангилсан од", okSet.size + " / " + VARS.length]]; },
    busy: () => !!obs, snap: () => ({}), load() {},
  };
} };

/* ======================= m06 — Цагаан одой (таталцлын улаан шилжилт → радиус; масс–радиусын хамаарал, Чандрасекарын хязгаар) ======================= */
// [нэр, M (M☉), R (R☉), T (K), спектрийн төрөл]. Сириус B — Bond нар 2017 (ApJ 840, 70), таталцлын улаан шилжилт 80.65 ± 0.77 км/с — Joyce нар 2018 (MNRAS 481, 2361);
//   Эриданы 40 B — Mason нар 2017 (AJ 154, 200), Bond нар 2017 (ApJ 848, 16); Процион B — Bond нар 2015 (ApJ 813, 106); Stein 2051 B — Sahu нар 2017 (Science 356, 1046: бичил линзээр жинлэсэн).
// Онол: Nauenberg (1972, ApJ 175, 417) — R = 0.0225/μ_e · [1 − (M/M_Ch)^{4/3}]^{1/2} / (M/M_Ch)^{1/3} R☉, M_Ch = 5.816/μ_e² M☉; C/O найрлагад μ_e = 2.
const WDS = { sirb: ["Сириус B", 1.018, 0.008098, 25369, "DA"], eri: ["Эриданы 40 B", 0.573, 0.01308, 17200, "DA"], prob: ["Процион B", 0.592, 0.01234, 7740, "DQZ"], stein: ["Stein 2051 B", 0.675, 0.0114, 7122, "DC"], model: ["Загвар цагаан одой", 0.6, 0, 12000, "DA"] };
const M_CH = 1.454, wdR = (M) => 0.01125 * Math.sqrt(Math.max(1 - Math.pow(M / M_CH, 4 / 3), 0)) / Math.cbrt(M / M_CH);
const vgr = (M, R) => C.G * M * C.Msun / (R * C.Rsun * C.c) / 1000;   // таталцлын улаан шилжилт, км/с
MODES.m06 = { title: "Цагаан одой", scene: { unit: 1e6, sky: { mw: 0.5 }, ambient: 0.035, bloom: 0.8 }, make(S, X) {
  const T = S.T, HA = 656.28, RE = 6.371;
  const wd = S.star({ k: "wd", n: "Сириус B", r: 5.6, temp: 25000, gain: sG(25000), gran: 26, spots: 0.01, corona: false }), earth = S.planet("earth", { r: RE, pos: [17, 0, 0] }), wh = halo(S, wd, { size: 24, color: "#cfe0ff", k: S.q === "hi" ? 0.16 : 0.3, fall: 2.6 });
  const rl = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7df9ff", opacity: 0.85 }), rp = new T.Vector3(), mk = S.mark(() => rp, "", { color: "#9ff4ff" });
  let d = WDS.sirb, key = "sirb", res = {}, cc = null, nm = 0, mdl = new Set();
  const Mn = () => (key === "model" ? clamp(+X.p.M || 0.6, 0.15, 1.45) : d[1]), Rn = () => (key === "model" ? wdR(Mn()) : d[2]);
  function prof() {
    if (!cc) return; const W = 226, H = 104, r = res[key], da = d[4] === "DA", v = vgr(Mn(), Rn()), lc = HA * (1 + v / 299792.458), pts = [];
    for (let j = 0; j <= 160; j++) { const w = 655.55 + 1.5 * j / 160; let I = 1; if (da) { const x = w - lc; I = 1 - 0.3 / (1 + (x / 0.9) * (x / 0.9)) - 0.34 * Math.exp(-Math.pow(x / 0.07, 2)); } pts.push([w, I + 0.008 * nz(j, nm + 2)]); }
    plot2(cc, W, H, { xr: [655.55, 657.05], yr: [0.25, 1.08], yt: [0.5, 1], xt: [655.8, 656.28, 656.8], xl: "λ, нм (системийн хурдыг хассан)", series: [{ pts, c: "#f8fafc" }], vl: [{ x: HA, n: "Hα лаб. 656.28", c: "#fca5a5" }].concat(da && r ? [{ x: r.lc, n: "Δλ = +" + (r.lc - HA).toFixed(3), c: "#7df9ff", dy: 20 }] : []) });
    if (!da) { cc.fillStyle = "#fde68a"; cc.textAlign = "center"; cc.font = "10px Manrope, system-ui, sans-serif"; cc.fillText(d[4] + " төрөл: устөрөгчийн шугамгүй", W / 2 + 12, 58); }
  }
  function card() { const r = res[key], M = Mn();
    cc = cardCv(S, "<h5>" + esc(d[0]) + (key === "model" ? " · " + M.toFixed(2) + " M☉" : "") + "</h5><table><tr><td>Масс (хос одны тойрог замаас)</td><td>" + M.toFixed(3) + " M☉</td></tr><tr><td>Температур · спектр</td><td>" + fmt.num(d[3], 4) + " K · " + d[4] + "</td></tr><tr><td>Радиус (хэмжсэн)</td><td><b>" + (r ? fmt.num(r.R * C.Rsun / 1000, 4) + " км = " + (r.R * C.Rsun / 1000 / 6371).toFixed(2) + " R<sub>Дэлхий</sub>" : "?") + "</b></td></tr><tr><td>Дундаж нягт</td><td><b>" + (r ? fmt.num(r.rho * 1e-9, 3) + " т/см³" : "?") + "</b></td></tr></table>", 226, 104); prof(); }
  function shape() { const R = Rn() * C.Rsun / 1e6; wd.setR(Math.max(R, 0.2)); wh.material.uniforms.uSize.value = Math.max(R, 0.2) * 4.2; setLine(rl, [[0, -R * 1.25, 0], [R, -R * 1.25, 0]]); rp.set(R / 2, -R * 1.3, 0); mk.set("R = " + fmt.num(R * 1000, 4) + " км"); }
  function build() { key = WDS[X.p.star] ? X.p.star : "sirb"; d = WDS[key]; S.rename(wd, d[0]); wd.setTemp(d[3]); shape(); card(); }
  function meas() {
    const M = Mn(), R0 = Rn(), da = d[4] === "DA", id = key + (key === "model" ? M.toFixed(2) : ""); if (M >= 1.44) { X.note("M ≥ 1.44 M☉: доройтсон электроны даралт таталцлыг тэсэхгүй — тогтвортой цагаан одой байхгүй (Чандрасекарын хязгаар)."); return; }
    if (res[id] && key !== "model") { X.note("Энэ одыг хэмжсэн. Өөр од сонго."); return; } if (key === "model" && mdl.has(id)) { X.note("Энэ массыг бүртгэсэн. Массыг өөрчил."); return; } nm++;
    let R, v, how, raw;
    if (da) { v = vgr(M, R0) * (1 + 0.012 * nz(nm, 1)); const dl = HA * v / 299792.458; R = C.G * M * C.Msun / (v * 1000 * C.c) / C.Rsun; how = "улаан шилжилт"; raw = "Δλ = " + dl.toFixed(3) + " нм"; res[key] = { R, lc: HA + dl }; }
    else { const Lq = R0 * R0 * Math.pow(d[3] / C.Tsun, 4) * (1 + 0.03 * nz(nm, 2)); R = Math.sqrt(Lq) * Math.pow(C.Tsun / d[3], 2); v = vgr(M, R); how = "L = 4πR²σT⁴"; raw = "L = " + fmt.sci(Lq, 3) + " L☉"; res[key] = { R }; }
    const rho = M * C.Msun / (4 / 3 * Math.PI * Math.pow(R * C.Rsun, 3)), km = R * C.Rsun / 1000; res[key].rho = rho; res[id] = res[key]; if (key === "model") mdl.add(id);
    X.row([d[0], d[4], M.toFixed(3), how, raw, v.toFixed(1), R.toFixed(5), Math.round(km / 10) * 10, (km / 6371).toFixed(2), fmt.num(rho * 1e-9, 3), wdR(M).toFixed(5)]); X.plot(key === "model" ? 2 : 0, +M.toFixed(3), +(km / 1000).toFixed(3)); card(); X.step(1); X.step(2);
    const nr = Object.keys(WDS).filter((k) => k !== "model" && res[k]).length; if (nr >= 2) X.step(3);
    if (nr >= 3 && mdl.size >= 2) { X.step(4); X.result("Цагаан одой бол Нарны масстай атлаа <b>Дэлхийн хэмжээтэй</b> од: Сириус B 1.02 M☉ → R ≈ 5 600 км, нягт ≈ 2.7 т/см³ — цайны халбага бодис нь ачааны машин шиг жинтэй. Радиусыг нь Эйнштейний <b>таталцлын улаан шилжилтээр</b> хэмждэг: гүн таталцлын худгаас гарах гэрэл энергиэ алдаж шугам улаан тал руу v = GM / (Rc) хурдтай тэнцэх хэмжээгээр шилжинэ (Сириус B: ≈ 80 км/с, Δλ ≈ 0.18 нм). Хэмжсэн цэгүүд <b>Чандрасекарын муруй</b> дээр бууна: энгийн биеэс ялгаатай нь <b>масс ихсэх тусам радиус багасна</b> (R ∝ M<sup>−1/3</sup>), учир нь таталцлыг дулааны бус, <b>доройтсон электроны даралт</b> тэнцүүлдэг. M → 1.44 M☉ үед электронууд гэрлийн хурданд дөхөж даралт хүрэлцэхээ больж R → 0: үүнээс хүнд цагаан одой байхгүй — нурж нейтрон од болох эсвэл Ia төрлийн хэт шинэ болж дэлбэрнэ."); }
  }
  return {
    goal: "Нарны масстай од Дэлхийн хэмжээнд шахагдвал юу болох вэ? Бодит цагаан одойнуудын Hα шугамын <b>таталцлын улаан шилжилтийг</b> хэмжиж радиус, нягтыг тодорхойлон, <b>масс–радиусын хамаарал</b> ба <b>Чандрасекарын хязгаар</b> (1.44 M☉)-ыг шалгана.",
    kit: ["Цагаан одой ба Дэлхий нэг масштабаар зэрэгцүүлсэн (1 нэгж = 1000 км)", "Өндөр ялгах чадалтай спектрограф: Hα 656.28 нм шугамын төв", "Фотометр + температур: шугамгүй (DQ, DC) цагаан одойд L = 4πR²σT⁴", "Бодит дөрвөн цагаан одой (масс нь хос одны тойрог зам, бичил линзээс мэдэгдсэн)", "Загвар цагаан одой: массыг 0.15–1.45 M☉ хооронд өөрчилнө"],
    theory: "Цөмийн түлшээ дуусгасан одны цөм шахагдаж, электронууд Паулийн зарчмаар «чихэлдэн» <b>доройтсон электроны даралт</b> үүсгэнэ. Энэ даралт температураас хамаарахгүй.<br>Масс–радиус (Чандрасекар; Науэнбергийн томьёо): <b>R = 0.01125 R☉ · [1 − (M / M<sub>Ch</sub>)<sup>4/3</sup>]<sup>1/2</sup> / (M / M<sub>Ch</sub>)<sup>1/3</sup></b>, M<sub>Ch</sub> ≈ 1.44 M☉.<br><b>Таталцлын улаан шилжилт</b>: гадаргаас гарсан фотон Δλ / λ = GM / (Rc²) хэмжээгээр улайна; хурдаар <b>v<sub>gr</sub> = GM / (Rc) = 0.636·(M / M☉) / (R / R☉) км/с</b>. Нарных ердөө 0.64 км/с.<br>Массыг хос одны тойрог замаас мэдвэл <b>R = GM / (c·v<sub>gr</sub>)</b>.<br>Дундаж нягт ρ = M / (4πR³/3) ≈ 10⁹ кг/м³ = 1 т/см³.",
    safety: "Спектрт одны орон зайн хөдөлгөөн, тойрог замын хурдны Доплерийн шилжилтийг аль хэдийн хассан гэж үзсэн (бодитоор энэ нь хамгийн хэцүү хэсэг: хос одны орбит эсвэл хамт хөдлөх хамтрагч хэрэгтэй). Шугамын хэлбэр схемчилсэн. Онолын муруй тэг температур, C/O найрлагад (μ_e = 2); халуун, нимгэн устөрөгчийн давхаргатай бодит одод 1–3 % том. Дэлхийг харьцуулах зорилгоор зэрэгцүүлсэн.",
    steps: ["Цагаан одойг сонгож Дэлхийтэй хэмжээг нь харьцуул. Картын спектрт Hα шугам лабораторийн байрлалаас аль тал руу шилжсэн бэ?", "«Хэмжиж бүртгэх» товчийг дар: Δλ → v_gr → R, нягт хүснэгтэд орно.", "Шугамгүй одонд (Процион B, Stein 2051 B) радиус гэрэлтэлт, температураас гарна. Хоёр аргыг харьцуул.", "Бодит 3-аас доошгүй одыг хэмжиж R–M график дээр онолын муруйтай тулга: хүнд нь том уу, жижиг үү?", "«Загвар цагаан одой»-г сонгож массыг 0.3 → 1.4 M☉ хүртэл нэмж хэд хэдэн цэг бүртгэ. 1.44 M☉-д юу болох вэ?"],
    params: [{ k: "star", n: "Цагаан одой", opts: Object.keys(WDS).map((k) => [k, WDS[k][0]]), v: "sirb" }, { k: "M", n: "Загварын масс M", u: "M☉", min: 0.15, max: 1.45, step: 0.01, v: 0.6 }],
    actions: [{ k: "meas", n: "Хэмжиж бүртгэх", pri: true, icon: "plus" }, { k: "home", n: "Дэлхийтэй зэрэгцүүлж харах", icon: "eye" }, { k: "near", n: "Гадарга руу ойртох", icon: "arrow" }],
    chart: { x: "Масс, M☉", y: "Радиус, мянган км", type: "scatter", lines: [{ y: 6.371, n: "Дэлхийн радиус", c: "#38bdf8" }], series: [{ n: "Бодит од (хэмжсэн)", c: "#e11d48" }, { n: "Чандрасекарын онол", c: "#94a3b8", type: "line" }, { n: "Загвар", c: "#f59e0b" }] },
    cols: ["Од", "Төрөл", "M, M☉", "Арга", "Хэмжсэн", "v_gr, км/с", "R, R☉", "R, км", "R / R_Дэлхий", "ρ, т/см³", "R онол, R☉"],
    reset() { res = {}; mdl = new Set(); nm = 0; build(); const cv = []; for (let m = 0.15; m <= 1.441; m += 0.03) cv.push([+m.toFixed(2), +(wdR(m) * C.Rsun / 1e6).toFixed(3)]); X.plotSet(1, cv); S.frame({ center: [15.5, -1, 0], w: 47, h: 21, dir: [0.1, 0.12, 1] }, 0); },
    onParam(k) { if (k === "star") { build(); X.step(0); } else if (key === "model") { res.model = null; shape(); card(); if (Mn() >= 1.44) X.note("Чандрасекарын хязгаар: радиус тэг рүү тэмүүлнэ — од тогтворгүй."); } else X.note("Массыг өөрчлөхийн тулд «Загвар цагаан одой»-г сонго."); },
    onAction(k) { if (k === "meas") meas(); else if (k === "home") S.frame({ center: [15.5, -1, 0], w: 47, h: 21, dir: [0.1, 0.12, 1] }, 1.2); else S.goto(wd, { dist: 2.6, dir: [0.5, 0.25, 1], sec: 2 }); },
    tick() {},
    read() { const M = Mn(), R = Rn() * C.Rsun, g = C.G * M * C.Msun / (R * R); return [["Масс", M.toFixed(3), "M☉"], ["Радиус", fmt.num(R / 1000, 4), "км"], ["Гадаргын g", fmt.sci(g, 3), "м/с²"], ["Зугтах хурд", fmt.num(Math.sqrt(2 * C.G * M * C.Msun / R) / 1000, 4), "км/с"], ["Таталцлын улаан шилжилт", vgr(M, R / C.Rsun).toFixed(1), "км/с"], ["Дундаж нягт", fmt.sci(M * C.Msun / (4 / 3 * Math.PI * R * R * R), 3), "кг/м³"]]; },
    snap: () => ({}), load() {},
  };
} };

/* ======================= m07 — Улаан аварга (астеросейсмологи: ν_max, Δν → радиус, масс; дотоод бүтцийн зүсэлт) ======================= */
// [нэр, ν_max, Δν (мкГц), T_eff (K), R лавлах (R☉, интерферометр), M лавлах, анги]. Поллукс — Hatzes нар 2012 (A&A 543, A98); Могойчийн ε — Barban нар 2007 (A&A 468, 1033), Kallinger нар 2008;
//   Арктур — ν_max = 3.51 ± 0.03 мкГц: Tarrant нар 2007 (MNRAS 382, L48, SMEI); Δν ≈ 0.8 мкГц: Retter нар 2003 (ApJ 591, L151) — Δν-ийн хэмжилт тодорхой бус; Альдебаран — Farr нар 2018 (ApJ 865, L20). Нар: ν_max = 3090, Δν = 135.1 мкГц, T = 5777 K (Kjeldsen & Bedding 1995-ийн масштабын хууль).
const RGS = { pollux: ["Поллукс", 87, 7.14, 4586, 9.06, 1.91, "K0 III"], epsoph: ["Могойчийн Эпсилон", 53.5, 5.2, 4877, 10.4, 1.85, "G9.5 III"], arcturus: ["Арктур", 3.51, 0.825, 4286, 25.4, 1.08, "K1.5 III"], aldebaran: ["Альдебаран", 2.24, 0.5, 3900, 45.1, 1.16, "K5 III"], sun: ["Нар (жишиг од)", 3090, 135.1, 5772, 1, 1, "G2 V"] };
MODES.m07 = { title: "Улаан аварга", scene: { unit: 1e9, sky: { mw: 0.5 }, sun: false, clock: { rate: 0, show: true }, bloom: 0.8 }, make(S, X) {
  const T = S.T, NP = 300;
  const gs = S.star({ k: "giant", n: "Поллукс", r: 6.3, temp: 4586, light: false, corona: false, gain: 0.72, spots: 0.17, gran: 5, seed: 4 }), gh = halo(S, giantSurf(S, gs), { size: 30, color: "#ffb070", k: S.q === "hi" ? 0.16 : 0.3, fall: 2.6 });
  const sc = S.star({ k: "sunc", n: "Нар (харьцуулах хэмжээ)", r: RSU, temp: 5772, light: false, corona: false, gain: 0.85, prio: 4 }); softGlint(S, sc);
  /* Зүсэлт — гүнтэй: арын хагас бөмбөрцөг (фотосфер) + конвекцийн бүрхүүлийн зүсэгдсэн нүүр (төвийн хавтгай), төв хэсгийг арай гүн зүссэн «хонхор»,
     дунд нь устөрөгч шатах гэрэлтсэн нимгэн давхарга ба бүтэн бөмбөлөг хэлбэрээр цухуйх гелийн цөм. Шэйдер нь төвөөс авах 3 хэмжээст зайгаар өнгө
     (гүн рүү халуун), аварга одны том конвекцийн үүр, шатах давхаргын туяаг тодорхойлно. Цөм, давхаргыг ≈ 50 дахин томруулсан (шошгод бичсэн). */
  const cut = new T.Group(); cut.visible = false; S.root.add(cut);
  const RW = 0.3, ZT = 0.08, OCT = { OCT: S.lo ? 3 : 4 }, cu = { uBase: { value: new T.Color(1, 0.6, 0.3) }, uT: { value: 0 }, uSh: { value: 0 }, uGain: { value: S.q === "hi" ? 0.5 : 0.56 } };
  const VSC = "varying vec3 vN; varying vec3 vV; varying vec3 vO; void main(){ vO = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }";
  const FS_ENV = `uniform vec3 uBase; uniform float uT; uniform float uSh; uniform float uGain; varying vec3 vO; varying vec3 vN; varying vec3 vV;
    ${SP.GLSL.NOISE}
    void main(){ float r = length(vO); vec3 d = vO / max(r, 1e-4); float t = 1.0 - smoothstep(0.08, 1.0, r);
      vec3 c = mix(uBase * uBase * 0.62, vec3(0.95, 0.42, 0.12), smoothstep(0.0, 0.55, t)); c = mix(c, vec3(1.0, 0.74, 0.34), smoothstep(0.55, 1.0, t));
      float n1 = fbm(d * 3.4 + vec3(0.0, uT * 0.04, r * 2.4)), n2 = fbm(vec3(d.xy * 10.0, r * 7.0 - uT * 0.1));
      c *= 1.0 + smoothstep(0.1, 0.2, r) * (0.75 * (n1 - 0.5) + 0.4 * (n2 - 0.5));
      c += vec3(1.0, 0.85, 0.5) * exp(-max(r - 0.085, 0.0) / 0.06) * 0.9;
      c = mix(c, uBase * 0.8, smoothstep(0.965, 0.995, r) * 0.65);
      float mu = abs(dot(normalize(vN), normalize(vV))); c *= mix(1.0, 0.45 + 0.55 * mu, uSh);
      gl_FragColor = vec4(c * uGain, 1.0);${SP.GLSL.END}}`;
  const eMat = new T.ShaderMaterial({ vertexShader: VSC, fragmentShader: FS_ENV, uniforms: cu, defines: OCT, side: T.DoubleSide }), wMat = new T.ShaderMaterial({ vertexShader: VSC, fragmentShader: FS_ENV, uniforms: { ...cu, uSh: { value: 1 } }, defines: OCT, side: T.BackSide });
  const hemi = new T.Mesh(new T.SphereGeometry(1, 48, 24, Math.PI, Math.PI), new T.ShaderMaterial({ vertexShader: VSC, uniforms: cu, defines: OCT, side: T.DoubleSide, fragmentShader: `uniform vec3 uBase; uniform float uGain; varying vec3 vO; varying vec3 vN; varying vec3 vV;
    ${SP.GLSL.NOISE}
    void main(){ float mu = abs(dot(normalize(vN), normalize(vV))); float g = fbm(normalize(vO) * 6.0); gl_FragColor = vec4(uBase * uBase * (0.42 + 0.6 * pow(mu, 0.6)) * (0.8 + 0.4 * g) * uGain, 1.0);${SP.GLSL.END}}` }));
  const ann = new T.Mesh(new T.RingGeometry(RW, 1, 96, 1), eMat), tgo = new T.CircleGeometry(Math.sqrt(RW * RW - ZT * ZT), 64); tgo.translate(0, 0, -ZT); const terr = new T.Mesh(tgo, eMat);
  const wgo = new T.SphereGeometry(RW, 64, 4, 0, TAU, Math.PI / 2, Math.asin(ZT / RW)); wgo.rotateX(Math.PI / 2); const wall = new T.Mesh(wgo, wMat);
  const shM = new T.MeshBasicMaterial({ color: new T.Color("#ffd98a"), side: T.DoubleSide }), shell = new T.Mesh(new T.SphereGeometry(0.085, 32, 12, Math.PI, Math.PI), shM), shF = new T.Mesh(new T.RingGeometry(0.063, 0.085, 48, 1), new T.MeshBasicMaterial({ color: new T.Color("#fff6d0") }));
  const core = new T.Mesh(new T.SphereGeometry(0.065, 32, 20), new T.ShaderMaterial({ vertexShader: VSC, fragmentShader: "varying vec3 vN; varying vec3 vV; void main(){ float mu = max(dot(normalize(vN), normalize(vV)), 0.0); gl_FragColor = vec4(mix(vec3(0.36, 0.55, 0.88), vec3(0.86, 0.94, 1.0), pow(mu, 0.9)) * 0.95, 1.0);" + SP.GLSL.END + "}" }));
  cut.add(hemi, ann, terr, wall, shell, shF, core);
  const gc = S.glow([0, 0, 0], { size: 30, color: "#ffb070", k: S.q === "hi" ? 0.14 : 0.26, fall: 2.6 }), gcv = new T.Vector3(); gc.visible = false; S.onRender((c) => { gcv.copy(S.root.position).sub(c.position).normalize().multiplyScalar(gs.r * 1.06); gc.position.copy(gcv); });   // зүссэн одны ард зөөлөн туяа
  const mp = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()], mks = [S.mark(() => (cut.visible ? mp[0] : null), "Гелийн доройтсон цөм (≈ 50× томруулсан)", { color: "#e0f2fe" }), S.mark(() => (cut.visible ? mp[1] : null), "Устөрөгч шатах нимгэн давхарга", { color: "#fde68a" }), S.mark(() => (cut.visible ? mp[2] : null), "Конвекцийн бүрхүүл (устөрөгч, гели)", { color: "#fdba74" }), S.mark(() => (cut.visible ? mp[3] : null), "Фотосфер", { color: "#fecaca" })];
  let d = RGS.pollux, key = "pollux", obs = null, res = {}, stage = 0, nobs = 0, tm = 0;
  const fwOf = () => 0.66 * Math.pow(d[1], 0.88), resOf = (days) => 11.574 / Math.max(days, 0.05);
  function paint() { const b = SP.tempRGB(d[3]); cu.uBase.value.setRGB(b[0], b[1], b[2]); gc.material.uniforms.uCol.value.setRGB(b[0], b[1], b[2]); gc.material.uniforms.uSize.value = gs.r * 3.4; }
  function spectrum(days) {
    const nm = d[1], dn = d[2], fw = fwOf(), sg = fw / 2.355, rs = resOf(days), w0 = 0.022 * dn, w = Math.hypot(w0, 0.6 * rs), eps = 0.601 + 0.632 * lg(dn), lo = nm - 1.35 * fw, hi = nm + 1.35 * fw, n0 = Math.floor(lo / dn) - 1, n1 = Math.ceil(hi / dn) + 1, pts = [];
    for (let j = 0; j < NP; j++) { const nu = lo + (hi - lo) * j / (NP - 1); let P = 0;
      for (let n = n0; n <= n1; n++) { const f0 = dn * (n + eps), x0 = (nu - f0) / w, x2 = (nu - f0 + 0.125 * dn) / w, w1 = w * 1.8, x1 = (nu - f0 - 0.475 * dn) / w1; P += w0 / w / (1 + x0 * x0) + 0.6 * w0 / w / (1 + x2 * x2) + 0.8 * w0 / w1 / (1 + x1 * x1); }
      const env = Math.exp(-Math.pow(nu - nm, 2) / (2 * sg * sg)), bg = 0.035 * Math.pow(nm / Math.max(nu, nm * 0.05), 1.3); pts.push([+nu.toPrecision(5), +((bg + env * P) * (1 + 0.3 * nz(j, nobs * 7 + Math.round(days * 3)))).toFixed(4)]); }
    return pts;
  }
  function card() { const r = res[key];
    S.card("<h5>" + esc(d[0]) + " · " + d[6] + "</h5><table><tr><td>T<sub>eff</sub> (спектрээс)</td><td>" + fmt.num(d[3], 4) + " K</td></tr><tr><td>ν<sub>max</sub> · Δν</td><td><b>" + (r ? fmt.num(r.nm, 3) + " · " + (r.dn ? fmt.num(r.dn, 3) : "ялгагдсангүй") + " мкГц" : "?") + "</b></td></tr><tr><td>Радиус R</td><td><b>" + (r && r.dn ? fmt.num(r.R, 3) + " R☉" : "?") + "</b> (лавлах " + d[4] + ")</td></tr><tr><td>Масс M</td><td><b>" + (r && r.dn ? fmt.num(r.M, 3) + " M☉" : "?") + "</b> (лавлах " + d[5] + ")</td></tr><tr><td>Дундаж нягт</td><td>" + (r && r.dn ? fmt.sci(1410 * Math.pow(r.dn / 135.1, 2), 2) + " кг/м³" : "?") + "</td></tr></table><small>Одны гадарга дуу авианы долгионоор чичирч гэрэл нь саяны хэдэн хувиар анивчина. Чадлын спектрийн «сам»-ын байрлал ν<sub>max</sub>, шүдний алхам Δν хоёр одны хэмжээ, массыг илчилнэ.</small>"); }
  function build() {
    key = RGS[X.p.star] ? X.p.star : "pollux"; d = RGS[key]; obs = null; stage = 0; const r = d[4] * RSU; gs.setR(r); gs.setTemp(d[3]); gs.u.uGain.value = sG(d[3]); S.rename(gs, d[0]); gh.material.uniforms.uSize.value = r * 4.6; gh.material.uniforms.uCol.value.setRGB(...SP.tempRGB(d[3]));
    sc.pos.set(-(r * 1.35 + 2.2), -r * 0.55, 0); sc.show(key !== "sun"); cut.scale.setScalar(r); paint(); mp[0].set(0, 0.1 * r, 0.02 * r); mp[1].set(0, -0.2 * r, 0.02 * r); mp[2].set(-0.42 * r, 0.36 * r, 0.02 * r); mp[3].set(0.72 * r, 0.72 * r, 0);
    setCut(); card(); X.plotSet(0, []); X.chartCfg({ lines: [] }); S.frame({ center: [r * 0.3, 0, 0], w: r * 4.9, h: r * 2.6, dir: [0.3, 0.16, 1] }, 0);
  }
  function setCut() { const on = !!X.p.cut; cut.visible = on; gc.visible = on; gs.show(!on); gh.visible = !on; S.V.wake(); }
  function finish() {
    const days = obs.days, rs = resOf(days), fw = fwOf(), id = key + "/" + days; obs = null; X.plotSet(0, spectrum(days));
    if (rs > fw / 2) { res[key] = null; card(); X.note("Ажиглалт хэт богино: давтамжийн ялгах чадал " + fmt.num(rs, 3) + " мкГц нь хэлбэлзлийн бүсээс өргөн. Хугацааг уртасга."); return; }
    const nm = d[1] * (1 + 0.015 * nz(nobs, 1)), ok = rs < d[2] / 4, dn = ok ? d[2] * (1 + 0.006 * nz(nobs, 2)) : 0, tq = d[3] / 5777, R = ok ? nm / 3090 * Math.pow(dn / 135.1, -2) * Math.sqrt(tq) : 0, M = ok ? Math.pow(nm / 3090, 3) * Math.pow(dn / 135.1, -4) * Math.pow(tq, 1.5) : 0, lgg = 4.438 + lg(nm / 3090) + 0.5 * lg(tq);
    const first = !res[id]; res[id] = 1; res[key] = { nm, dn, R, M }; card(); X.chartCfg({ lines: [{ x: +nm.toPrecision(4), n: "ν_max", c: "#f59e0b" }] });
    if (first) X.row([d[0], days, +rs.toPrecision(3), +nm.toPrecision(3), ok ? +dn.toPrecision(3) : "ялгагдсангүй", d[3], ok ? +R.toPrecision(3) : "—", ok ? +M.toPrecision(3) : "—", lgg.toFixed(2), d[4] + " · " + d[5]]);
    X.step(1); if (ok) X.step(2); else X.note("ν_max олдлоо, гэвч оргилууд хоорондоо нийлсэн: Δν-г ялгахын тулд ажиглалтыг " + Math.ceil(4 * 11.574 / d[2]) + " хоногоос урт болго.");
    const n = Object.keys(RGS).filter((k) => res[k] && res[k].dn).length; if (n >= 2) X.step(3);
    if (n >= 3) { X.step(4); X.result("Одны дотор талыг «сонсож» болно: конвекцийн үймээн одыг хонх шиг цохиж, дууны долгионууд тогтсон давтамжаар гадаргыг чичрүүлнэ (<b>астеросейсмологи</b>). Чадлын спектрт оргилууд тэнцүү алхамтай «сам» үүсгэнэ. Алхам <b>Δν ∝ √ρ̄</b> — дуу одыг хөндлөн туулах хугацааны урвуу; самын төв <b>ν<sub>max</sub> ∝ g / √T</b>. Хоёулыг Нартай харьцуулбал <b>R / R☉ = (ν<sub>max</sub> / 3090)·(Δν / 135.1)<sup>−2</sup>·(T / 5777)<sup>½</sup></b>, <b>M / M☉ = (ν<sub>max</sub> / 3090)³·(Δν / 135.1)<sup>−4</sup>·(T / 5777)<sup>3/2</sup></b>. Улаан аварга Нартай ойролцоо масстай атлаа 10–45 дахин том, нягт нь Нарныхаас 10³–10⁵ дахин бага тул минутаар биш <b>цаг, хоногоор</b> «дуугарна» (Альдебаран ≈ 5 хоног) — тиймээс олон сар тасралтгүй ажиглах шаардлагатай. Зүсэлтээс харахад массын тал орчим нь Дэлхийгээс хэдхэн дахин том <b>гелийн доройтсон цөмд</b>, энерги нь түүнийг ороосон устөрөгч шатах нимгэн давхаргад үүсэж, асар том сийрэг бүрхүүлийг конвекци хутгана."); }
  }
  S.clock.text = () => (obs ? "Ажиглалт: " + fmt.num(obs.days * Math.min(obs.t / 5, 1), 3) + " / " + obs.days + " хоног" : "Гэрлийн анивчилт: " + sgn(60 * Math.sin(tm * 1.7) + 35 * Math.sin(tm * 2.9 + 1), 0) + " сая-ны хувь");
  return {
    goal: "Улаан аваргын дотор юу байдгийг гаднаас нь яаж мэдэх вэ? Одны гэрлийн бичил анивчилтыг удаан хугацаанд бичиж <b>чадлын спектрээс ν<sub>max</sub>, Δν</b>-г хэмжин (<b>астеросейсмологи</b>) радиус, масс, нягтыг тооцож, зүсэлтээр цөм, шатах давхарга, конвекцийн бүрхүүлийг судална.",
    kit: ["Бодит дөрвөн улаан аварга ба жишиг болгох Нар (бодит хэмжээ; 1 нэгж = 1 сая км)", "Сансрын фотометр: гэрлийн урсгалыг саяны хэдэн хувийн нарийвчлалтай тасралтгүй бичнэ", "Фурье шинжилгээ: чадлын спектр (графикт)", "Ажиглалтын хугацааны тохируулга (1–400 хоног)", "Дотоод бүтцийн зүсэлт (цөмийг томруулсан)"],
    theory: "Нар шиг болон улаан аварга оддын гадаргын конвекци дууны долгион өдөөж, од олон горимоор зэрэг хэлбэлзэнэ. Чадлын спектрт:<br><b>Δν</b> — дараалсан оргилуудын алхам; дуу одыг туулах хугацаагаар тодорхойлогдоно: <b>Δν ∝ √(M / R³)</b> (дундаж нягт).<br><b>ν<sub>max</sub></b> — хамгийн хүчтэй хэлбэлзлийн давтамж: <b>ν<sub>max</sub> ∝ g / √T ∝ M / (R²·√T)</b>.<br>Нартай харьцуулсан масштабын хууль: <b>R = (ν<sub>max</sub> / 3090)·(Δν / 135.1)<sup>−2</sup>·(T / 5777)<sup>½</sup> R☉</b>; <b>M = (ν<sub>max</sub> / 3090)³·(Δν / 135.1)<sup>−4</sup>·(T / 5777)<sup>3/2</sup> M☉</b>.<br>T хоног ажиглахад давтамжийн ялгах чадал <b>δν = 1 / T = 11.57 мкГц / T(хоног)</b>; Δν-г ялгахад δν &lt; Δν / 4 шаардлагатай.<br>Бүтэц: гол дарааллын дараа цөмийн устөрөгч дуусаж гелийн цөм агшин доройтно; түүнийг тойрсон давхаргад устөрөгч шатаж, ялгарсан энерги бүрхүүлийг 10–100 дахин тэлнэ.",
    safety: "Чадлын спектрийг масштабын хуулиар загварчилсан (l = 0, 1, 2 горим; бодит улаан аваргын l = 1 горимууд холимог шинжтэй, илүү нийлмэл). Масштабын хуулийн нарийвчлал радиуст ≈ 5 %, масст ≈ 10–15 %; Арктурын Δν (≈ 0.8 мкГц) найдвар муутай хэмжигдсэн тул масс нь ±25 %-иас дотогш тодорхойлогдохгүй. Зүсэлтэд цөм, шатах давхаргыг ≈ 50 дахин томруулсан (бодит цөм одны радиусын ≈ 1/1000). Гэрлийн анивчилтын заалт чимэглэл.",
    steps: ["Одоо сонго. Хажууд байгаа Нартай хэмжээг нь харьцуул.", "Ажиглалтын хугацааг тавиад «Ажиглалт эхлүүлэх»: хугацаа урсах тусам спектрийн оргилууд хэрхэн нарийсахыг графикаас ажигла.", "Хүснэгтээс ν_max, Δν, R, M-ийг унш; лавлах утгатай (интерферометр) харьцуул.", "Арктур, Альдебараныг 30 хоног ажиглаад Δν ялгагдахгүйг үз; хугацааг уртасгаж давт.", "«Дотоод бүтэц (зүсэлт)»-ийг асааж цөм, шатах давхарга, бүрхүүлийг үз. 3-аас доошгүй одыг хэмжиж Δν нягттай хэрхэн холбогдохыг тайлбарла."],
    params: [{ k: "star", n: "Од", opts: Object.keys(RGS).map((k) => [k, RGS[k][0] + " · " + RGS[k][6]]), v: "pollux" }, { k: "days", n: "Ажиглалтын хугацаа", u: "хоног", min: 1, max: 400, step: 1, v: 30 }, { k: "cut", n: "Дотоод бүтэц (зүсэлт)", bool: true, v: false }],
    actions: [{ k: "obs", n: "Ажиглалт эхлүүлэх", pri: true, icon: "timer" }, { k: "home", n: "Одыг бүтнээр харах", icon: "eye" }],
    chart: { x: "Давтамж ν, мкГц", y: "Чадал (харьцангуй)", type: "line", series: [{ n: "Чадлын спектр", c: "#e11d48" }] },
    cols: ["Од", "Хугацаа, хоног", "δν, мкГц", "ν_max, мкГц", "Δν, мкГц", "T_eff, K", "R, R☉", "M, M☉", "lg g", "Лавлах R · M"],
    reset() { res = {}; nobs = 0; build(); },
    onParam(k) { if (k === "star") { build(); X.step(0); } else if (k === "cut") { setCut(); X.step(4); } else if (obs) { obs = null; } },
    onAction(k) { if (k === "home") { const r = d[4] * RSU; S.frame({ center: [r * 0.3, 0, 0], w: r * 4.9, h: r * 2.6, dir: [0.3, 0.16, 1] }, 1.2); return; } if (obs) return; nobs++; stage = 0; obs = { t: 0, days: clamp(Math.round(+X.p.days || 30), 1, 400) }; },
    tick(dt) {
      tm += Math.min(dt, 0.1); cu.uT.value = tm; if (!cut.visible) gs.u.uGain.value = sG(d[3]) * (1 + 0.02 * Math.sin(tm * 1.7) + 0.012 * Math.sin(tm * 2.9 + 1));
      if (!obs) return; obs.t += Math.min(dt, 20); const st = Math.min(5, Math.floor(obs.t));
      if (st > stage && st < 5) { stage = st; X.plotSet(0, spectrum(obs.days * st / 5)); } if (obs.t >= 5) finish();
    },
    read() { const r = res[key], days = clamp(+X.p.days || 30, 1, 400); return [["Од", d[0]], ["Давтамжийн ялгах чадал δν", fmt.num(resOf(days), 3), "мкГц"], ["Δν ялгахад хэрэгтэй хугацаа", "> " + Math.ceil(4 * 11.574 / d[2]), "хоног"], ["ν_max", r ? fmt.num(r.nm, 3) : obs ? "бичиж байна…" : "—", "мкГц"], ["Δν", r && r.dn ? fmt.num(r.dn, 3) : "—", "мкГц"], ["Хэлбэлзлийн гол үе", fmt.time(1e6 / d[1])]]; },
    busy: () => !!obs, snap: () => ({}), load() {},
  };
} };

/* ======================= m08 — Хэт аварга од (P Cygni шугамын хэлбэр → одны салхины хурд, масс алдалт) ======================= */
// [нэр, анги, T (K), R (R☉), M (M☉), v∞ (км/с), Ṁ (M☉/жил), шугам, λ₀ нм, цонхны масштаб км/с, шингээлтийн гүн, цацаргалтын өндөр].
//   Наос — Puls нар 2006 (A&A 454, 625), Bouret нар 2012 (A&A 544, A67); Хунгийн P — Najarro нар 1997 (A&A 326, 1117); Ригель — Chesneau нар 2010 (A&A 521, A5; ойролцоо);
//   Денеб — Schiller & Przybilla 2008 (A&A 479, 849); Бетельгейзе — Harper нар 2001 (ApJ 551, 1073), Bernat 1977 (ойролцоо; тоосжсон удаан салхи).
const SGW = { zpup: ["Наос (Хөлгийн Зета)", "O4 I", 40000, 18.7, 56, 2250, 2.0e-6, "C IV", 154.9, 3000, 0.95, 0.9], pcyg: ["Хунгийн P", "B1 Ia+", 18700, 76, 37, 185, 3.0e-5, "Hα", 656.28, 300, 0.75, 2.2], rigel: ["Ригель", "B8 Ia", 12100, 78.9, 21, 300, 1.5e-7, "Mg II", 279.55, 500, 0.5, 0.25],
  deneb: ["Денеб", "A2 Ia", 8525, 203, 19, 225, 3.1e-7, "Mg II", 279.55, 400, 0.7, 0.3], betel: ["Бетельгейзе", "M1–2 Ia–ab", 3600, 764, 16.5, 14, 2.0e-6, "K I", 769.9, 25, 0.6, 0.2] };
MODES.m08 = { title: "Хэт аварга од", scene: { unit: 1e9, sky: { mw: 0.5 }, sun: false, bloom: 0.85 }, make(S, X) {
  const T = S.T;
  const sg = S.star({ k: "sg", n: "Наос", r: 13, temp: 40000, light: false, corona: false, gain: 0.9, spots: 0.1, seed: 6 }), gh = halo(S, giantSurf(S, sg), { size: 60, color: "#bcd0ff", k: S.q === "hi" ? 0.18 : 0.32, fall: 2.4 });
  const sc = S.star({ k: "sunc", n: "Нар (харьцуулах хэмжээ)", r: RSU, temp: 5772, light: false, corona: false, gain: 0.85, prio: 4 }); softGlint(S, sc);
  let d = SGW.zpup, key = "zpup", wind = null, cc = null, done = new Set(), ok = new Set(), nm = 0;
  const vcur = () => (+X.p.cur || 0) / 100 * d[9], vesc = () => 617.5 * Math.sqrt(d[4] / d[3]);
  const I = (v) => { const u = v / d[5], ab = u < 0.02 && u > -1.05 ? d[10] * (0.35 + 0.65 * Math.min(-u, 1)) * ss(-1.02, -0.94, u) * ss(0.02, -0.12, u) : 0, em = d[11] * Math.exp(-Math.pow((u - 0.12) / 0.42, 2)) * ss(-0.5, 0.05, u); return Math.max(0.03, 1 - ab) + em; };
  function prof() { if (!cc) return; const W = 226, H = 112, vw = d[9], pts = [], vc = vcur(); for (let j = 0; j <= 170; j++) { const v = -1.25 * vw + 1.9 * vw * j / 170; pts.push([v, I(v) + 0.012 * nz(j, 4)]); }
    plot2(cc, W, H, { xr: [-1.25 * vw, 0.65 * vw], yr: [0, 1.25 + d[11]], xl: "Доплерийн хурд v, км/с (" + d[7] + " " + d[8] + " нм)", series: [{ pts, c: "#f8fafc" }], hl: [{ y: 1 }], vl: [{ x: 0, n: "λ₀" }, { x: vc, n: "курсор " + sgn(vc, 0), c: "#7df9ff", solid: true, dy: 20 }] }); }
  function card() { cc = cardCv(S, "<h5>" + esc(d[0]) + " · " + d[1] + "</h5><table><tr><td>T · R · M</td><td>" + fmt.num(d[2], 3) + " K · " + d[3] + " R☉ · " + d[4] + " M☉</td></tr><tr><td>Зугтах хурд v<sub>esc</sub></td><td>" + fmt.num(vesc(), 3) + " км/с</td></tr><tr><td>Салхины нягт (r = 2R)</td><td>" + fmt.sci(d[6] * C.Msun / C.YEAR / (4 * Math.PI * Math.pow(2 * d[3] * C.Rsun, 2) * d[5] * 1000), 2) + " кг/м³</td></tr></table><small>P Cygni хэлбэр: бидэн рүү үлээх хий шугамын <b>хөх талд шингээлт</b>, одыг тойрсон хий <b>цацаргалт</b> үүсгэнэ. Шингээлт тасрах хөх ирмэг = салхины эцсийн хурд v<sub>∞</sub>.</small>", 226, 112); prof(); }
  function build() {
    key = SGW[X.p.star] ? X.p.star : "zpup"; d = SGW[key]; const r = d[3] * RSU; sg.setR(r); sg.setTemp(d[2]); sg.u.uGain.value = sG(d[2]); S.rename(sg, d[0]); gh.material.uniforms.uSize.value = r * 4.4; gh.material.uniforms.uCol.value.setRGB(...SP.tempRGB(d[2]));
    sc.pos.set(-r * 1.55 - 2, -r * 0.95, 0); if (wind) { wind.points.userData.glow?.material.dispose(); drop(wind.points); } const c = SP.tempRGB(d[2]);
    sg.u.uGran.value = gN(d[2]); wind = streaks(S, { n: S.lo ? 1300 : 3200, rMin: r * 1.02, rMax: r * 6.5, len: r * 0.42, rStar: r, glow: S.q === "hi" ? 0.3 : 0.4, speed: 0.05 + 0.1 * lg(d[5] / 10), color: cssRGB([lerp(c[0], 1, 0.3), lerp(c[1], 1, 0.3), lerp(c[2], 1, 0.3)]), gain: S.q === "hi" ? 0.2 : 0.34, seed: 12 }); wind.points.visible = !!X.p.wind;
    card(); S.frame({ center: [r * 0.9, 0, 0], w: r * 8.2, h: r * 4.6, dir: [0.22, 0.18, 1] }, 0);
  }
  function rec() {
    const vm = -vcur(), id = key + "/" + X.p.cur; if (vm <= 0) { X.note("Курсорыг шингээлтийн хөх ирмэг рүү (зүүн тийш, сөрөг хурд) шилжүүл."); return; } if (done.has(id)) { X.note("Энэ байрлалыг бүртгэсэн. Курсорыг нарийвчил эсвэл өөр од сонго."); return; } done.add(id); nm++;
    const err = (vm - d[5]) / d[5] * 100, md = d[6] * vm / d[5], ve = vesc(), good = Math.abs(err) <= 8;
    X.row([d[0], d[7] + " " + d[8], sgn(-d[8] * vm / 299792.458, 4), +vm.toPrecision(4), sgn(err, 0) + " %", +ve.toPrecision(3), (vm / ve).toFixed(2), fmt.sci(md, 2), yrStr(d[4] / md), fmt.sci(0.5 * md * C.Msun / C.YEAR * vm * vm * 1e6 / C.Lsun, 2)]); X.step(2);
    if (!good) { X.plot(1, +ve.toPrecision(3), +vm.toPrecision(4)); X.note(err > 0 ? "Курсор ирмэгээс цааш (тасралтгүй спектр дээр) байна — шингээлт яг эхлэх цэгт тавь." : "Курсор шингээлтийн дотор байна — хөх тал руу, муруй 1.0-д буцаж хүрэх цэг хүртэл шилжүүл."); return; }
    X.step(3); if (!ok.has(key)) { ok.add(key); X.plot(0, +ve.toPrecision(3), +vm.toPrecision(4)); }
    if (ok.size >= 3) { X.step(4); X.result("Хэт аварга од тасралтгүй «уурших» мэт массаа сансарт үлээнэ. Салхи нь спектрт <b>P Cygni хэлбэрээр</b> гарын үсгээ үлдээнэ: бидний зүг ирж буй хий шугамыг хөх тал руу шилжүүлэн шингээж, шингээлтийн <b>хөх ирмэг</b> нь салхины эцсийн хурд <b>v<sub>∞</sub> = c·Δλ / λ₀</b>-г өгнө. Халуун хэт аваргын салхийг гэрлийн даралт (хэт ягаан шугамаар) түлхдэг тул <b>v<sub>∞</sub> ≈ 1–3·v<sub>esc</sub></b>: Наос ≈ 2 250 км/с. Масс алдалт <b>Ṁ = 4πr²·ρ·v</b> жилд 10⁻⁷…10⁻⁵ M☉ — Нарны салхинаас (2×10⁻¹⁴) тэрбум дахин хүчтэй; Хунгийн P ийм хурдаар сая хүрэхгүй жилд бүх массаа алдана. Улаан хэт аварга Бетельгейзегийн салхи огт өөр: лугшилт ба тоосонд түлхэгдсэн <b>удаан (≈ 14 км/с), өтгөн</b> салхи, хурд нь гадаргын зугтах хурдаас ч бага. Ийм салхи одны хувь заяаг шийднэ: эцэст нь хэт шинэ болж дэлбэрэхэд хэр масс үлдсэнээс нейтрон од уу, хар нүх үү гэдэг хамаарна."); }
  }
  return {
    goal: "Хэт аварга одод массаа <b>одны салхиар</b> алддаг. Бодит таван хэт аваргын спектрийн <b>P Cygni хэлбэрийн шугам</b> дээр курсороор шингээлтийн хөх ирмэгийг хэмжиж салхины эцсийн хурд v<sub>∞</sub>, масс алдалт Ṁ-г тодорхойлон зугтах хурдтай харьцуулна.",
    kit: ["Бодит таван хэт аварга (бодит хэмжээ; 1 нэгж = 1 сая км) ба харьцуулах Нар", "Одны салхины бөөмсийн урсгал (дундуур нь нисэж болно)", "Спектрограф: P Cygni шугамын хэлбэр (хурдны тэнхлэгээр) ба хөдөлгөөнт курсор", "Салхины нягтын хэмжилт (радио / Hα цацаргалтаас) — карт", "Тооцоолуур: Ṁ = 4πr²ρv, зугтах хурд"],
    theory: "Тэлж буй бүрхүүлийн шугам <b>P Cygni хэлбэртэй</b>: одны дискийн урд, бидэн рүү v хурдтай ирж буй хий λ = λ₀·(1 − v/c)-д шингээнэ (хөх шилжилт), харин одны хажуу талын хий бүх чиглэлд цацаргаж λ₀ орчимд цацаргалтын овгор үүсгэнэ.<br>Шингээлтийн хамгийн хөх ирмэг → <b>v<sub>∞</sub> = c·|Δλ| / λ₀</b>.<br>Масс хадгалагдах хууль: <b>Ṁ = 4πr²·ρ(r)·v(r)</b>.<br>Гадаргын зугтах хурд: <b>v<sub>esc</sub> = √(2GM / R) = 617.5·√((M / M☉) / (R / R☉)) км/с</b>.<br>Халуун одны салхийг фотоны импульс хөдөлгөнө (шугамаар түлхэгдсэн салхи): v<sub>∞</sub> / v<sub>esc</sub> ≈ 1–3. Салхины механик чадал: ½·Ṁ·v<sub>∞</sub>².",
    safety: "Шугамын хэлбэр схемчилсэн загвар (бодит хэлбэр шугам бүрд өөр; Ригель, Денебийн салхи хувьсамтгай). Масс алдалтыг r = 2R дээрх салхи эцсийн хурдандаа хүрсэн гэж тооцсон. Ṁ-ийн утгууд 2–3 дахин тодорхойгүй (салхины бөөгнөрөл). Наосын шугам хэт ягаанд (сансрын дуран шаардана). Бөөмсийн хөдөлгөөний хурд бодит масштабтай биш.",
    steps: ["Одоо сонго. Салхин дундуур нисэж, Нартай хэмжээг нь харьцуул.", "Картын спектрийг ажигла: λ₀-ийн зүүн (хөх) талд шингээлтийн хонхор, баруун талд цацаргалтын овгор.", "«Курсор» гулсуулагчаар босоо шугамыг шингээлт яг эхлэх хөх ирмэгт тавиад «v∞-г бүртгэх» товчийг дар.", "Зөрүү 8 %-иас бага болтол нарийвчил. v∞ / v_esc харьцаа, бүх массаа алдах хугацааг унш.", "Халуун 2 од болон Бетельгейзег хэмжиж v∞ – v_esc графикаас салхины хоёр өөр механизмыг ялга."],
    params: [{ k: "star", n: "Хэт аварга од", opts: Object.keys(SGW).map((k) => [k, SGW[k][0] + " · " + SGW[k][1]]), v: "zpup" }, { k: "cur", n: "Курсор (цонхны масштабын %)", u: "%", min: -120, max: 40, step: 0.5, v: -30 }, { k: "wind", n: "Салхийг харуулах", bool: true, v: true }],
    actions: [{ k: "rec", n: "v∞-г бүртгэх", pri: true, icon: "plus" }, { k: "home", n: "Одыг бүтнээр харах", icon: "eye" }],
    chart: { x: "Зугтах хурд v_esc, км/с", y: "Салхины хурд v∞, км/с", type: "scatter", logy: true, series: [{ n: "Хэмжсэн од (зөрүү ≤ 8 %)", c: "#e11d48" }, { n: "Курсор буруу (зөрүү > 8 %)", c: "#94a3b8" }] },
    cols: ["Од", "Шугам, нм", "Δλ, нм", "v∞, км/с", "Зөрүү", "v_esc, км/с", "v∞ / v_esc", "Ṁ, M☉/жил", "M / Ṁ", "½Ṁv², L☉"],
    reset() { done = new Set(); ok = new Set(); nm = 0; build(); },
    onParam(k) { if (k === "star") { build(); X.step(0); } else if (k === "cur") { prof(); X.step(1); } else if (wind) { wind.points.visible = !!X.p.wind; S.V.wake(); } },
    onAction(k) { if (k === "rec") rec(); else { const r = d[3] * RSU; S.frame({ center: [r * 0.9, 0, 0], w: r * 8.2, h: r * 4.6, dir: [0.22, 0.18, 1] }, 1.2); } },
    tick() {},
    read() { const vc = vcur(); return [["Курсорын хурд", sgn(vc, vc > -100 && vc < 100 ? 1 : 0), "км/с"], ["Курсорын долгионы урт", (d[8] * (1 + vc / 299792.458)).toFixed(4), "нм"], ["Шугамын эрчим (курсорт)", I(vc).toFixed(2)], ["Зугтах хурд", fmt.num(vesc(), 3), "км/с"], ["Гэрэлтэлт", fmt.sci(Math.pow(d[3], 2) * Math.pow(d[2] / C.Tsun, 4), 2), "L☉"], ["Хэмжсэн од", ok.size + " / 5"]]; },
    snap: () => ({}), load() {},
  };
} };

/* ======================= m09 — Нейтрон од (хос пульсар PSR B1913+16: импульсийн Доплер → периастрын эргэлт, тойрог замын агшилт, масс) ======================= */
// Халс–Тейлорын хос пульсар. Weisberg & Huang 2016 (ApJ 829, 55), Weisberg, Nice & Taylor 2010 (ApJ 722, 1030): P_b = 0.322997449 хоног, e = 0.6171340,
//   a_p·sin i = 2.341776 гэрлийн секунд, ω̇ = 4.226585 °/жил, ω (2001.69) = 292.545°, Ṗ_b = −2.423×10⁻¹² с/с, m_p = 1.438, m_c = 1.390 M☉, импульсийн үе 59.03 мс, sin i ≈ 0.734.
const HT = { Pb: 0.322997449 * 86400, e: 0.617134, x: 2.341776, wd: 4.226585, w0: 292.545, t0: 2001.69, pbd: -2.423e-12, mp: 1.438, mc: 1.390, P0: 59.02999, si: 0.734 };
const TSUN = 4.925490947e-6;   // G·M☉ / c³, с
MODES.m09 = { title: "Нейтрон од", scene: { unit: 1e6, sky: { mw: 0.55 }, sun: false, clock: { rate: 0, show: true }, bloom: 0.9, fly: { base: 200 } }, make(S, X) {
  const T = S.T, NS = 60, Mt = HT.mp + HT.mc, A = Math.cbrt(C.G * Mt * C.Msun * HT.Pb * HT.Pb / (4 * Math.PI * Math.PI)) / 1e6, RV = 90, e = HT.e;   // A — харьцангуй тойрог замын их хагас тэнхлэг (мянган км)
  const K = TAU * HT.x * 299792.458 / (HT.Pb * Math.sqrt(1 - e * e)), KDT = -HT.pbd / (2 * HT.Pb) * Math.pow(C.YEAR, 2);   // K ≈ 200.9 км/с; Δt = −KDT·T² (с, T — жил)
  const psr = S.star({ k: "psr", n: "Пульсар PSR B1913+16 · 1.44 M☉", r: RV, color: "#cfe4ff", light: false, corona: false, gain: 0.9, spots: 0.02, prio: 9 }), cmp = S.star({ k: "cmp", n: "Дагуул нейтрон од · 1.39 M☉", r: RV, color: "#9db7e8", light: false, corona: false, gain: 0.6, spots: 0.02, prio: 8 });
  halo(S, psr, { size: RV * 5, color: "#9cc8ff", k: S.q === "hi" ? 0.2 : 0.34, fall: 2.6 });
  const og = new T.Group(); S.root.add(og);
  for (const [f, c] of [[HT.mc / Mt, "#93c5fd"], [-HT.mp / Mt, "#fca5a5"]]) { const pts = []; for (let j = 0; j < 220; j++) { const E = j / 220 * TAU, r = A * (1 - e * Math.cos(E)), nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)); pts.push([f * r * Math.cos(nu), 0, -f * r * Math.sin(nu)]); } S.line(pts, { color: c, opacity: 0.6, closed: true, parent: og }); }
  const apse = S.line([[A * (1 - e) * HT.mc / Mt, 0, 0], [-A * (1 + e) * HT.mc / Mt, 0, 0]], { color: "#ffd166", opacity: 0.55, parent: og }), pp = new T.Vector3(), mkP = S.mark(() => pp, "Периастр", { color: "#ffd166" });
  // пульсарын хос цацраг: эргэлтийн тэнхлэгээс хазайсан соронзон тэнхлэгийн дагуух конус
  // зөөлөн конус: ирмэг рүүгээ (|N·V| → 0) ба үзүүр рүүгээ аажим бүдгэрнэ; дотор нь нарийн, тод цөм конус (өмнө нь хатуу ирмэгтэй нимгэн саваа байсан)
  const bg = new T.Group(), bt = new T.Group(); S.root.add(bg); bg.add(bt); bt.rotation.z = 58 * D2R; const BL = 1500, bK = S.q === "hi" ? 0.9 : 0.5;
  const beamMat = (k, pw) => new T.ShaderMaterial({ uniforms: { uCol: { value: new T.Color(0x3f8ff0) }, uK: { value: k } }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
    vertexShader: "varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vY = -position.y / " + BL.toFixed(1) + "; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uCol; uniform float uK; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float mu = abs(dot(normalize(vN), normalize(vV))); float a = pow(mu, " + pw.toFixed(1) + ") * pow(1.0 - clamp(vY, 0.0, 1.0), 0.9) * smoothstep(0.0, 0.04, vY); gl_FragColor = vec4(uCol * uK * a, 1.0);" + SP.GLSL.END + "}" });
  const bms = [beamMat(bK * 0.55, 1.5), beamMat(bK, 2.2)];
  for (const s of [1, -1]) [0.13, 0.05].forEach((w, q) => { const g = new T.ConeGeometry(BL * w, BL, 28, 1, true); g.translate(0, -BL / 2, 0); const m = new T.Mesh(g, bms[q]); m.rotation.z = s > 0 ? 0 : Math.PI; m.renderOrder = 7; bt.add(m); });
  S.onDispose(() => { bms.forEach((m) => m.dispose()); bt.children.forEach((m) => m.geometry.dispose()); });
  const si = HT.si, ci = Math.sqrt(1 - si * si), EL = A * 1.25, ep = new T.Vector3(0, ci * EL, si * EL); S.line([[0, 0, 0], [0, ci * EL, si * EL]], { color: "#7df9ff", opacity: 0.8 }); S.mark(ep, "Дэлхий рүү (i ≈ 47°)", { color: "#9ff4ff" });
  let t = 0, rec = null, rows = [], done = new Set(), cc = null, ccT = 0, vr = 0, sep = A, spin = 0, nrec = 0, top = false;
  const yr = () => clamp(Math.round(+X.p.year || 1975), 1975, 2025), om = (y) => HT.w0 + HT.wd * (y - HT.t0);
  const vOf = (ts, w) => { const E = SP.keplerE(TAU * (ts / HT.Pb % 1), e), nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)); return K * (Math.cos(nu + w) + e * Math.cos(w)); };
  function place() { const w = om(yr()) * D2R, E = SP.keplerE(TAU * (t / HT.Pb % 1), e), r = A * (1 - e * Math.cos(E)), nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)), th = nu + w, x = r * Math.cos(th), z = -r * Math.sin(th);
    psr.pos.set(x * HT.mc / Mt, 0, z * HT.mc / Mt); cmp.pos.set(-x * HT.mp / Mt, 0, -z * HT.mp / Mt); og.rotation.y = w; pp.set(A * (1 - e) * HT.mc / Mt * Math.cos(w), 30, -A * (1 - e) * HT.mc / Mt * Math.sin(w)); bg.position.copy(psr.pos); bg.rotation.y = spin; sep = r; vr = K * (Math.cos(th) + e * Math.cos(w)); }
  function curve() { if (!cc) return; const W = 226, H = 108, w = om(yr()) * D2R, th = [], ob = []; for (let j = 0; j <= 120; j++) th.push([j / 120, vOf(j / 120 * HT.Pb, w)]); if (rec) for (let j = 0; j < rec.v.length; j++) ob.push([j / NS, rec.v[j]]);
    plot2(cc, W, H, { xr: [0, 1], yr: [-350, 350], yt: [-300, 0, 300], xt: [0, 0.5, 1], xl: "Тойргийн фаз (периастраас)", yl: "v, км/с", series: [{ pts: rec ? [] : th, c: "rgba(148,163,184,.7)" }, { pts: ob, c: "#7df9ff", pt: true, w: 1.6 }], hl: [{ y: 0 }], vl: rec ? [] : [{ x: (t / HT.Pb % 1), c: "#fde68a", solid: true }] }); }
  function card() { const y = yr(), r = rows.find((q) => q.y === y);
    cc = cardCv(S, "<h5>PSR B1913+16 · " + y + " он</h5><table><tr><td>Тойрох үе P<sub>b</sub></td><td>7.752 цаг</td></tr><tr><td>Хазгай төв e</td><td>0.617</td></tr><tr><td>Периастрын уртраг ω</td><td><b>" + (r ? r.w.toFixed(2) + "°" : "?") + "</b></td></tr><tr><td>Периастрын цагийн хоцрогдол</td><td><b>" + (r ? sgn(r.dt, 2) + " с" : "?") + "</b></td></tr></table><small>Импульсийн үеийн Доплерийн өөрчлөлтөөс гаргасан радиал хурд. Муруйн хэлбэр ω-оос хамаарна.</small>", 226, 108); curve(); }
  function finish() {
    const y = yr(), Tn = y - 1975, w = om(y) + 0.05 * gz(nrec, 1), dtm = -KDT * Tn * Tn + 0.25 * gz(nrec, 2), vmax = Math.max(...rec.v), vmin = Math.min(...rec.v), Km = (vmax - vmin) / 2; rec = null;
    if (!done.has(y)) { done.add(y); rows.push({ y, w, dt: dtm }); X.row([y, w.toFixed(2), sgn(w - (HT.w0 + HT.wd * (1975 - HT.t0)), 2), Km.toFixed(1), sgn(vmax, 0) + " / " + sgn(vmin, 0), (HT.P0 * (1 + vmax / 299792.458)).toFixed(5) + " / " + (HT.P0 * (1 + vmin / 299792.458)).toFixed(5), sgn(dtm, 2)]); X.plot(0, y, +dtm.toFixed(2)); }
    card(); X.step(1); if (rows.length >= 2) X.step(2);
    const span = rows.length ? Math.max(...rows.map((q) => q.y)) - Math.min(...rows.map((q) => q.y)) : 0, f = linfit(rows.map((q) => [q.y, q.w]));
    if (f && rows.length >= 3 && span >= 10) { X.step(3); const wdot = f.a, M = Math.pow(wdot * D2R / C.YEAR * (1 - e * e) / 3, 1.5) * Math.pow(HT.Pb / TAU, 2.5) / TSUN; let s2 = 0, s4 = 0; for (const q of rows) { const Tq = q.y - 1975; s2 += q.dt * Tq * Tq; s4 += Math.pow(Tq, 4); } const cq = s4 > 0 ? s2 / s4 : 0, pbd = 2 * cq * HT.Pb / Math.pow(C.YEAR, 2);
      if (rows.length >= 4 && span >= 20) { X.step(4); X.result("Пульсар бол сансрын хамгийн нарийн цаг. Түүний импульсийн үе тойрог замын хөдөлгөөнөөр Доплерийн шилжилт авч, 7.75 цаг тутам ±300 км/с-ээр хэлбэлзэнэ. Он дараалан ажиглахад тойрог замын эллипс өөрөө эргэнэ: таны хэмжилтээр <b>ω̇ = " + wdot.toFixed(3) + " °/жил</b> (Буд гарагийнхаас 35 000 дахин хурдан). Харьцангуйн ерөнхий онолоор ω̇ = 3·(2π/P<sub>b</sub>)<sup>5/3</sup>·(GM/c³)<sup>2/3</sup> / (1 − e²) тул хоёр нейтрон одны нийт масс <b>M = " + M.toFixed(3) + " M☉</b> (тус бүр ≈ 1.44 ба 1.39 M☉ — Чандрасекарын хязгаарын орчим). Периастр жил ирэх тусам эрт ирж, хоцрогдол T²-аар өснө: таны цэгүүдээс <b>Ṗ<sub>b</sub> = " + fmt.sci(pbd, 3) + "</b>, онолын утга −2.40×10⁻¹² — систем <b>таталцлын долгион</b> цацруулж энергиэ алдан, тойрог зам жилд 3.5 м агшиж байна. Энэ бол таталцлын долгион оршдогийн анхны баталгаа (Халс, Тейлор — 1993 оны Нобелийн шагнал); ≈ 300 сая жилийн дараа хоёр од нийлж, LIGO-гийн бүртгэдэг шиг дохио өгнө."); } }
  }
  S.clock.text = () => yr() + " он · t = " + (t / 3600).toFixed(2) + " цаг · фаз " + (t / HT.Pb % 1).toFixed(2) + (rec ? " · цаглаж байна" : "");
  const home = (sec) => S.frame({ center: [A * 0.4, 0, 0], w: A * 3.5, h: A * 2.2, dir: top ? [0, 1, 0.02] : [0, 0.8, 0.62] }, sec);
  return {
    goal: "Нейтрон одыг жинлэх хамгийн нарийн арга бол <b>хос пульсар</b>. Халс–Тейлорын PSR B1913+16-гийн радио импульсийг цаглаж тойрог замын хурдыг хэмжин, он дараалсан ажиглалтаас <b>периастрын эргэлт</b> (→ нийт масс) ба <b>тойрог замын агшилт</b> (→ таталцлын долгион)-ыг тодорхойлно.",
    kit: ["Хоёр нейтрон одны бодит тойрог зам (1 нэгж = 1000 км; оддыг ≈ 7 500 дахин томруулсан — бодит радиус ≈ 12 км)", "Пульсарын радио цацраг (эргэлтийг удаашруулж харуулсан; бодитоор секундэд 17 эргэлт)", "Радио дуран + атомын цаг: импульс ирэх хугацааг микросекундын нарийвчлалтай хэмжинэ", "1975–2025 оны ажиглалтын архив (он сонгох гулсуулагч)", "Харьцангуйн ерөнхий онолын таамаглал (график дээрх парабол)"],
    theory: "Пульсар секундэд 17 удаа эргэж, эргэлт бүрд нэг импульс илгээнэ: P₀ = 59.03 мс. Пульсар бидэн рүү ойртоход импульс шахагдаж, холдоход сунана: <b>P = P₀·(1 + v<sub>r</sub> / c)</b>; v<sub>r</sub> = K·[cos(ν + ω) + e·cos ω], K ≈ 201 км/с.<br><b>Периастрын эргэлт</b> (харьцангуйн нөлөө): <b>ω̇ = 3·(2π / P<sub>b</sub>)<sup>5/3</sup>·(G·M / c³)<sup>2/3</sup> / (1 − e²)</b> — зөвхөн нийт масс M-ээс хамаарна; G·M☉ / c³ = 4.925 мкс.<br><b>Таталцлын долгион</b> тойрог замын энергийг зөөж, үе богиносно: Ṗ<sub>b</sub> = −2.40×10⁻¹² с/с (онол). Периастр эртсэх хугацаа: <b>Δt = (Ṗ<sub>b</sub> / 2P<sub>b</sub>)·T²</b> — 30 жилд ≈ −39 с.<br>Нейтрон од: M ≈ 1.4 M☉, R ≈ 12 км, нягт ≈ 5×10¹⁷ кг/м³.",
    safety: "Нейтрон оддыг ≈ 7 500 дахин томруулсан (бодитоор 12 км — тойрог замын 1/100 000). Цацрагийн эргэлтийг ≈ 20 дахин удаашруулсан. Он бүрд нэг тойролтыг цаглаж ω, периастрын цагийг гаргадаг гэж хялбарчилсан (бодитоор олон мянган тойролтын өгөгдлийг загварт тааруулна). Цаглалтын алдаа: ω ±0.05°, Δt ±0.25 с. Тус бүрийн массыг ялгахад Эйнштейний саатал γ хэрэгтэй — энд зөвхөн нийт массыг гаргана.",
    steps: ["Хоёр нейтрон од сунасан тойрог замаар эргэхийг, периастрт (хамгийн ойр цэг) хурдсахыг ажигла.", "«Импульсийг цаглах» товчийг дар: нэг тойролтын радиал хурдын муруй картад бичигдэж ω, Δt бүртгэгдэнэ.", "Оныг 10 жилээр урагшлуулж дахин цагла: тойрог зам эргэсэн үү? Муруйн хэлбэр яаж өөрчлөгдөв?", "3-аас доошгүй оны ω-оос эргэлтийн хурд ω̇-г гарга (үр дүнд нийт масс тооцогдоно).", "4-өөс доошгүй он (20 жилээс урт зайтай) хэмжиж Δt цэгүүд онолын парабол дээр буухыг шалга."],
    params: [{ k: "year", n: "Ажиглалтын он", min: 1975, max: 2025, step: 1, v: 1975 }, { k: "spd", n: "Цагийн хурд", opts: SPEEDS, v: 1 }, { k: "beam", n: "Радио цацрагийг харуулах", bool: true, v: true }],
    actions: [{ k: "rec", n: "Импульсийг цаглах (1 тойролт)", pri: true, icon: "timer" }, { k: "next", n: "10 жил урагшлах", icon: "arrow" }, { k: "top", n: "Дээрээс / хажуугаас харах", icon: "eye" }],
    chart: { x: "Он", y: "Периастрын цагийн хоцрогдол Δt, с", type: "scatter", series: [{ n: "Хэмжсэн", c: "#e11d48" }, { n: "Харьцангуйн ерөнхий онол", c: "#94a3b8", type: "line" }] },
    cols: ["Он", "ω, °", "Δω (1975-аас), °", "K, км/с", "v max / min, км/с", "P max / min, мс", "Δt, с"],
    reset() { rows = []; done = new Set(); rec = null; nrec = 0; t = 0; top = false; const cv = []; for (let y = 1975; y <= 2025; y += 2) cv.push([y, +(-KDT * (y - 1975) * (y - 1975)).toFixed(2)]); X.plotSet(1, cv); place(); card(); home(0); },
    onParam(k) { if (k === "year") { if (rec) rec = null; place(); card(); X.step(2); } else if (k === "beam") { bg.visible = !!X.p.beam; S.V.wake(); } },
    onAction(k) {
      if (k === "top") { top = !top; home(1); return; } if (rec) { if (k === "next") X.note("Цаглалт дуустал хүлээ."); return; }
      if (k === "next") { const y = Math.min(2025, yr() + 10); X.setParam("year", y); place(); card(); X.step(2); return; }
      nrec++; t = 0; rec = { n: 0, v: [] };
    },
    tick(dt) {
      const h = Math.min(dt, 20); t += h * HT.Pb / 8 * (+X.p.spd || 1); spin += Math.min(dt, 0.1) * 5.3;
      let add = false; while (rec && t >= rec.n * HT.Pb / NS) { rec.v.push(vOf(rec.n * HT.Pb / NS, om(yr()) * D2R) + 0.6 * gz(rec.n, nrec)); rec.n++; add = true; if (rec.n > NS) finish(); }
      place(); ccT += dt; if (add && rec) curve(); else if (!rec && ccT > 0.15) { ccT = 0; curve(); }
    },
    read() { return [["Оддын хоорондох зай", fmt.num(sep * 1000, 4), "км"], ["Пульсарын радиал хурд", sgn(vr, 1), "км/с"], ["Импульсийн үе P", (HT.P0 * (1 + vr / 299792.458)).toFixed(5), "мс"], ["Тойрог замын хурд (харьцангуй)", fmt.num(Math.sqrt(C.G * Mt * C.Msun * (2 / (sep * 1e6) - 1 / (A * 1e6))) / 1000, 4), "км/с"], ["Периастрын уртраг ω", (om(yr()) % 360).toFixed(1), "°"], ["Цаглалт", rec ? Math.round(rec.n / NS * 100) + " %" : "—"]]; },
    busy: () => !!rec, snap: () => ({ t }), load(s) { if (Number.isFinite(s.t)) t = s.t; },
  };
} };

/* ======================= m10 — Оддын бөөгнөрөл (Плеяд: хувийн хөдөлгөөнөөр гишүүдийг ялгах, дундаж параллакс → зай) ======================= */
// Плеяд (M45): дундаж хувийн хөдөлгөөн (μα·cosδ, μδ) = (+19.9, −45.5) мас/жил, параллакс 7.36 мас (≈ 136 пк) — Gaia Collaboration 2018 (A&A 616, A10); дотоод хурдны дисперс ≈ 0.6 км/с,
//   цөмийн радиус ≈ 2 пк, түрлэгийн радиус ≈ 13 пк. Тод 9 одны байрлал (Альционоос, нуман минутаар; зүүн тийш эерэг) ба V хэмжээ — SIMBAD / Yale BSC5. Бусад гишүүд, дэвсгэр одод — санамсаргүй (seed-тэй) загвар.
const PLE = [["Альциона", 0, 0, 2.87], ["Атлас", 22.96, -3.1, 3.63], ["Электра", -35.73, 0.5, 3.70], ["Майя", -22.70, 15.77, 3.87], ["Меропа", -15.86, -9.4, 4.18], ["Тайгета", -31.17, 21.73, 4.30], ["Плейона", 23.30, 1.9, 5.09], ["Целено", -36.71, 11.07, 5.46], ["Астеропа", -21.59, 26.97, 5.76]];
const PT_VS = "attribute vec3 aCol; attribute float aSize; uniform float uDpr; varying vec3 vC; void main(){ vC = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uDpr; }";
const PT_FS = "varying vec3 vC; uniform float uK; void main(){ vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0; float a = (exp(-r2 * 5.0) + 0.12 * exp(-r2 * 1.5)) * smoothstep(1.0, 0.5, r2); gl_FragColor = vec4(vC * uK * a, 1.0);" + SP.GLSL.END + "}";
MODES.m10 = { title: "Оддын бөөгнөрөл", scene: { unit: C.PC, sky: { mw: 0.35, gain: 0.8 }, sun: false, clock: { rate: 0, show: true }, bloom: 0.9, fov: 12, fly: { base: 3 } }, make(S, X) {
  const T = S.T, D0 = 136.2, AM = D0 * D2R / 60, PM0 = [19.9, -45.5], rnd = SP.rng(4177), NM = S.lo ? 190 : 210, NF = S.lo ? 330 : 370, st = [];
  // од бүр: p0 (пк; x — баруун = −зүүн, y — хойд, z — Дэлхий рүү), d (Дэлхий хүртэл, пк), μ (мас/жил), V, гишүүн эсэх, алдааны нэгж утгууд
  for (const [n, ea, no, V] of PLE) st.push({ n, x: -ea * AM, y: no * AM, z: SP.gauss(rnd) * 0.7, mem: 1, V, pa: PM0[0] + SP.gauss(rnd) * 0.5, pd: PM0[1] + SP.gauss(rnd) * 0.5 });
  for (let i = 0; i < NM; i++) { let r = 99; while (r > 12) r = 2.1 / Math.sqrt(Math.pow(rnd() * 0.98 + 0.01, -2 / 3) - 1); const a = rnd() * TAU, c = rnd() * 2 - 1, s = Math.sqrt(1 - c * c); st.push({ x: r * s * Math.cos(a), y: r * c, z: r * s * Math.sin(a), mem: 1, V: 6 + 9 * Math.pow(rnd(), 0.7), pa: PM0[0] + SP.gauss(rnd) * 0.9, pd: PM0[1] + SP.gauss(rnd) * 0.9 }); }
  for (let i = 0; i < NF; i++) { const d = Math.max(28, 620 * Math.cbrt(rnd())), hw = 0.058 * d, vx = SP.gauss(rnd) * 28, vy = SP.gauss(rnd) * 24 - 6; st.push({ x: (rnd() * 2 - 1) * hw, y: (rnd() * 2 - 1) * hw, z: D0 - d, mem: 0, V: 7 + 8 * Math.sqrt(rnd()), pa: vx / (4.74 * d) * 1000, pd: vy / (4.74 * d) * 1000 }); }
  const N = st.length, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N);
  st.forEach((s, i) => { s.d = D0 - s.z; s.plx = 1000 / s.d; s.e1 = SP.gauss(rnd); s.e2 = SP.gauss(rnd); s.e3 = SP.gauss(rnd); const k = clamp((s.V - 3) / 12, 0, 1); s.c = s.mem ? [lerp(0.72, 1, k), lerp(0.84, 0.74, k), lerp(1, 0.5, k)] : [lerp(1, 0.95, rnd()), lerp(0.95, 0.7, rnd()), lerp(0.85, 0.5, rnd())]; siz[i] = clamp(9 - 0.42 * (s.V - 3), 4, 9); });
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("aCol", new T.BufferAttribute(col, 3)); geo.setAttribute("aSize", new T.BufferAttribute(siz, 1));
  const pm = new T.ShaderMaterial({ vertexShader: PT_VS, fragmentShader: PT_FS, uniforms: { uDpr: { value: Math.min(window.devicePixelRatio || 1, 2) }, uK: { value: S.q === "hi" ? 1.1 : 1.7 } }, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), cloud = new T.Points(geo, pm); cloud.frustumCulled = false; cloud.renderOrder = 6; S.root.add(cloud);
  S.onDispose(() => { geo.dispose(); pm.dispose(); });
  const bright = PLE.map((q, i) => S.star({ k: "pl" + i, n: q[0], r: 6 * RS_PC, pos: [st[i].x, st[i].y, st[i].z], temp: 12500, light: false, corona: false, gain: 0.95, prio: 9 - i })); bright.forEach((b) => softGlint(S, b));
  const neb = S.nebula({ type: "reflection", r: 1.5, pos: [st[4].x, st[4].y - 0.2, st[4].z], n: S.lo ? 110 : 260, gain: S.q === "hi" ? 0.16 : 0.3, seed: 9 }); S.target({ k: "m45", n: "Мичидийн төв", pos: [0, 0, 0], r: 2.5 });
  let sel = [], tm = 0, run = 0, cc = null, last = null, done = new Set(), nsel = 0;
  const sg = () => (X.p.cat === "hip" ? 1.0 : 0.06), inCat = (s) => X.p.cat !== "hip" || s.V < 9.5;
  const mua = (s) => s.pa + sg() * s.e1, mud = (s) => s.pd + sg() * s.e2, plx = (s) => s.plx + sg() * s.e3;
  function place() { const k = MAS * tm; st.forEach((s, i) => { const x = s.x - s.pa * k * s.d, y = s.y + s.pd * k * s.d; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = s.z; if (i < 9) bright[i].pos.set(x, y, s.z); }); geo.attributes.position.needsUpdate = true; neb.g.position.set(pos[12], pos[13] - 0.2, pos[14]); S.V.wake(); }
  function paint() { const on = sel.length > 0, set = new Set(sel); st.forEach((s, i) => { const vis = inCat(s), hl = set.has(i), k = !vis ? 0.12 : on ? (hl ? 1.5 : 0.4) : 1; col[i * 3] = (hl ? 1 : s.c[0]) * k; col[i * 3 + 1] = (hl ? 0.8 : s.c[1]) * k; col[i * 3 + 2] = (hl ? 0.22 : s.c[2]) * k; }); geo.attributes.aCol.needsUpdate = true; S.V.wake(); }
  const ringPts = () => { const a = +X.p.mua, b = +X.p.mud, r = +X.p.rad, o = []; for (let j = 0; j < 60; j++) { const x = a + r * Math.cos(j / 60 * TAU), y = b + r * Math.sin(j / 60 * TAU); if (Math.abs(x) <= 80 && y >= -90 && y <= 60) o.push([+x.toFixed(2), +y.toFixed(2)]); } return o; };
  const inside = () => { const a = +X.p.mua, b = +X.p.mud, r = +X.p.rad, o = []; st.forEach((s, i) => { if (inCat(s) && Math.hypot(mua(s) - a, mud(s) - b) <= r) o.push(i); }); return o; };
  function vpd() { const all = []; st.forEach((s) => { if (!inCat(s)) return; const x = mua(s), y = mud(s); if (Math.abs(x) <= 80 && y >= -90 && y <= 60) all.push([+x.toFixed(2), +y.toFixed(2)]); }); X.plotSet(0, all.slice(0, 590)); X.plotSet(1, sel.map((i) => [+mua(st[i]).toFixed(2), +mud(st[i]).toFixed(2)]).filter((p) => Math.abs(p[0]) <= 80 && p[1] >= -90 && p[1] <= 60)); X.plotSet(2, ringPts()); }
  function hist() { if (!cc) return; const W = 226, H = 100, bins = new Array(32).fill(0); let mx = 1; for (const i of sel) { const b = Math.floor(plx(st[i]) / 0.5); if (b >= 0 && b < 32) { bins[b]++; mx = Math.max(mx, bins[b]); } }
    const o = plot2(cc, W, H, { xr: [0, 16], yr: [0, mx * 1.15], xt: [0, 4, 8, 12, 16], xl: "Сонгосон оддын параллакс, мас", series: [], vl: last ? [{ x: last.pb, n: "дундаж " + last.pb.toFixed(2), c: "#7df9ff", solid: true }] : [] });
    cc.fillStyle = "#fbbf24"; bins.forEach((n, b) => { if (n) cc.fillRect(o.px(b * 0.5) + 0.5, o.py(n), o.px(0.5) - o.px(0) - 1, o.py(0) - o.py(n)); }); }
  function card() { cc = cardCv(S, "<h5>Мичид (M45) · " + (X.p.cat === "hip" ? "Hipparcos" : "Gaia") + "</h5><table><tr><td>Сонгосон од N</td><td><b>" + (last ? last.n : "—") + "</b></td></tr><tr><td>Дундаж параллакс</td><td><b>" + (last && last.n > 1 ? last.pb.toFixed(3) + " ± " + last.se.toFixed(3) + " мас" : "—") + "</b></td></tr><tr><td>Зай d = 1/ϖ</td><td><b>" + (last && last.n > 1 ? fmt.num(1000 / last.pb, 4) + " ± " + fmt.num(1000 / last.pb * last.se / last.pb, 2) + " пк" : "—") + "</b></td></tr><tr><td>Параллаксын тархалт σ</td><td>" + (last && last.n > 1 ? last.sd.toFixed(2) + " мас" : "—") + "</td></tr></table>", 226, 100); hist(); }
  function select() {
    sel = inside(); nsel++; const n = sel.length, id = X.p.cat + "/" + X.p.mua + "/" + X.p.mud + "/" + X.p.rad; let sm = 0, s2 = 0, nm = 0, r2 = [];
    for (const i of sel) { const p = plx(st[i]); sm += p; nm += st[i].mem; } const pb = n ? sm / n : 0; for (const i of sel) { s2 += Math.pow(plx(st[i]) - pb, 2); r2.push(Math.hypot(st[i].x, st[i].y) * D0 / st[i].d); } const sd = n > 1 ? Math.sqrt(s2 / (n - 1)) : 0, se = n > 1 ? sd / Math.sqrt(n) : 0; r2.sort((a, b) => a - b);
    last = { n, pb, sd, se }; paint(); vpd(); card(); X.step(1); if (!n) { X.note("Тойрогт нэг ч од ороогүй. Төв, радиусаа өөрчил."); return; }
    const pur = nm / n * 100, tot = st.filter((s) => s.mem && inCat(s)).length;
    if (!done.has(id)) { done.add(id); X.row([X.p.cat === "hip" ? "Hipparcos" : "Gaia", sgn(+X.p.mua, 1), sgn(+X.p.mud, 1), (+X.p.rad).toFixed(1), n, n > 1 ? pb.toFixed(3) + " ± " + se.toFixed(3) : pb.toFixed(2), n > 1 ? +(1000 / pb).toPrecision(4) : "—", n > 1 ? sd.toFixed(2) : "—", (r2[Math.floor(n / 2)] || 0).toFixed(2), Math.round(pur) + " %", Math.round(nm / tot * 100) + " %"]); }
    if (pur >= 90 && n >= 20) { X.step(2); X.step(3); }
    if (done.size >= 3 && pur >= 90 && nm / tot >= 0.8) { X.step(4); X.result("Тэнгэрт бөөгнөрөл мэт харагдах оддын аль нь жинхэнэ гишүүн бэ? Бөөгнөрлийн одод нэг үүлнээс хамт төрсөн тул огторгуйд <b>нэг чиглэлд, нэг хурдтай</b> хөдөлнө: хувийн хөдөлгөөний диаграмм дээр Мичидийн гишүүд (μα, μδ) ≈ (+20, −45) мас/жил цэгт <b>нягт бөөм</b> үүсгэж, дэвсгэр одод тэг орчимд сарнина. Энэ бөөмийг тойргоор сонгоход гишүүд ялгарч, <b>параллакс</b> нь бүгд ≈ 7.4 мас дээр давхцана — нэг одны алдаа σ байсан ч N одны дундаж σ/√N болж, зай <b>d ≈ 136 пк (444 г.ж.)</b> маш нарийн гарна. Тойргийг хэт томруулбал дэвсгэр од холилдож параллаксын тархалт огцом өсөж, дундаж хазайна; хэт жижиг бол гишүүд алдагдана. Hipparcos-ын ±1 мас алдаатай цөөн тод одоор зай хэдэн парсекийн тодорхойгүй (түүхэнд 120 ба 135 пк-ийн «Мичидийн маргаан» гарсан), Gaia-гийн ±0.06 мас түүнийг шийдсэн. Хөдөлгөөнийг урагш гүйлгэхэд бөөгнөрөл бүхлээрээ шилжиж, дэвсгэр одод тал тал тийш тарна."); }
  }
  S.clock.text = () => "t = +" + fmt.num(tm / 1000, 3) + " мянган жил" + (run ? " · хувийн хөдөлгөөн гүйж байна" : "");
  return {
    goal: "Мичид (Плеяд) бөөгнөрлийн талбайд гишүүн од ба санамсаргүй давхцсан дэвсгэр одод холилдсон. <b>Хувийн хөдөлгөөний диаграмм</b> дээр хамт хөдлөх оддын бөөмийг тойргоор сонгож гишүүдийг ялган, тэдний <b>дундаж параллаксаас</b> бөөгнөрлийн зайг тодорхойлж, сонголтын цэвэр байдал нарийвчлалд хэрхэн нөлөөлөхийг судална.",
    kit: ["Мичидийн талбайн 3D загвар (1 нэгж = 1 парсек): 9 тод од бодит байрлалаар, ≈ 200 бүдэг гишүүн, ≈ 350 дэвсгэр од харааны шугамын дагуу 30–600 пк-т", "Астрометрийн каталог: од бүрийн хувийн хөдөлгөөн (μα·cosδ, μδ) ба параллакс — Gaia (±0.06 мас) эсвэл Hipparcos (±1 мас, V < 9.5)", "Сонгох тойрог: төв (μα, μδ) ба радиус", "Параллаксын гистограмм (карт), хувийн хөдөлгөөний диаграмм (график)", "Цаг гүйлгэгч: хувийн хөдөлгөөнийг 120 000 жил урагшлуулна"],
    theory: "Од бүр тэнгэрт жилд μ (мас/жил) өнцгөөр шилжинэ — <b>хувийн хөдөлгөөн</b>; хөндлөн хурд v<sub>t</sub> = 4.74·μ(″/жил)·d(пк) км/с.<br>Бөөгнөрлийн гишүүд нийтлэг хурдтай тул (μα, μδ) диаграмм дээр нэг цэгт бөөгнөрнө; тархалт нь дотоод хурдны дисперс (Мичидэд ≈ 0.6 км/с ↔ 0.9 мас/жил) ба хэмжилтийн алдаагаар тодорхойлогдоно.<br>Гишүүн бүрийн параллакс ϖ ≈ 1000 / d (мас). N одны дундаж: <b>ϖ̄ ± σ / √N</b>, зай <b>d = 1000 / ϖ̄ пк</b>.<br>Мичид: ϖ = 7.36 мас → d ≈ 136 пк; хувийн хөдөлгөөн 49.7 мас/жил → v<sub>t</sub> ≈ 32 км/с.<br>Сонголтын чанар: <b>цэвэр байдал</b> (сонгосон оддын хэдэн хувь нь гишүүн) ба <b>бүрэн байдал</b> (гишүүдийн хэдэн хувийг олсон).",
    safety: "Тод 9 одны байрлал бодит; бусад гишүүд (Пламмерын тархалт, цөмийн радиус ≈ 2 пк) ба дэвсгэр одод санамсаргүй загвар. Цэвэр/бүрэн байдлын багана нь загварын «үнэн» хариу — бодит ажиглалтад үүнийг параллаксын тархалт, өнгө–хэмжээний диаграммаар шалгадаг. Меропагийн орчмын цэнхэр ойлтын мананцрыг бэлгэдлээр үзүүлсэн. Камер харааны шугам дээр, бөөгнөрлөөс ≈ 45 пк зайд (Дэлхийгээс 3 дахин ойр) байрлаж, дурангийн нарийн өнцгөөр (12°) харна.",
    steps: ["Талбайг ажигла, чөлөөт нислэгээр хажуу тийш эргэж хар: аль одод бөөгнөрөлд, аль нь урд, хойно нь байна вэ?", "Графикийн (μα, μδ) диаграммаас нягт бөөмийг олж, гулсуулагчаар тойргийн төвийг тэнд аваач. «Сонгох ба бүртгэх»-ийг дар.", "Радиусыг багасгаж цэвэр байдлыг 90 %-иас дээш болго: параллаксын гистограмм нэг нарийн оргил болно.", "Зай d-г унш. Радиусыг 15–20 мас/жил болгож дахин сонго: дундаж параллакс, тархалт яаж өөрчлөгдөв?", "Каталогийг Hipparcos болгож харьцуул. «Хөдөлгөөнийг гүйлгэх» товчоор сонгосон одод хамт шилжихийг ажигла."],
    params: [{ k: "mua", n: "Тойргийн төв: μα·cos δ", u: "мас/жил", min: -60, max: 60, step: 0.5, v: 0 }, { k: "mud", n: "Тойргийн төв: μδ", u: "мас/жил", min: -80, max: 40, step: 0.5, v: 0 }, { k: "rad", n: "Тойргийн радиус", u: "мас/жил", min: 0.5, max: 30, step: 0.5, v: 10 }, { k: "cat", n: "Каталог", opts: [["gaia", "Gaia · ±0.06 мас"], ["hip", "Hipparcos · ±1 мас, V < 9.5"]], v: "gaia" }],
    actions: [{ k: "sel", n: "Сонгох ба бүртгэх", pri: true, icon: "plus" }, { k: "run", n: "Хөдөлгөөнийг гүйлгэх / буцаах", icon: "play" }, { k: "home", n: "Дэлхийн зүгээс харах", icon: "eye" }],
    chart: { x: "μα·cos δ, мас/жил", y: "μδ, мас/жил", type: "scatter", xr: [-80, 80], yr: [-90, 60], series: [{ n: "Каталогийн од", c: "#94a3b8" }, { n: "Сонгосон", c: "#f59e0b" }, { n: "Сонгох тойрог", c: "#22d3ee" }] },
    cols: ["Каталог", "μα төв", "μδ төв", "Радиус", "N", "ϖ̄, мас", "d, пк", "σ(ϖ), мас", "Хагас радиус, пк", "Цэвэр байдал", "Бүрэн байдал"],
    reset() { sel = []; last = null; done = new Set(); tm = 0; run = 0; nsel = 0; place(); paint(); vpd(); card(); S.frame({ center: [0, 0, 0], w: 12, h: 8, dir: [0, 0.02, 1] }, 0); },
    onParam(k) { if (k === "cat") { sel = []; last = null; paint(); vpd(); card(); } else { X.plotSet(2, ringPts()); X.step(0); } },
    onAction(k) { if (k === "sel") select(); else if (k === "home") S.frame({ center: [pos[0], pos[1], 0], w: 12, h: 8, dir: [0, 0.02, 1] }, 1.2); else { if (run || tm > 0) { run = 0; tm = 0; place(); } else run = 1; } },
    tick(dt) { if (!run) return; tm = Math.min(1.2e5, tm + Math.min(dt, 0.2) * 1.2e5 / 7); place(); if (tm >= 1.2e5) run = 0; },
    read() { const a = +X.p.mua, b = +X.p.mud, n = inside().length; return [["Тойрог доторх од", String(n)], ["Тойргийн төвийн |μ|", fmt.num(Math.hypot(a, b), 3), "мас/жил"], ["Хөндлөн хурд (136 пк-т)", fmt.num(4.74 * Math.hypot(a, b) / 1000 * D0, 3), "км/с"], ["Дундаж параллакс", last && last.n > 1 ? last.pb.toFixed(3) : "—", "мас"], ["Зай", last && last.n > 1 ? fmt.num(1000 / last.pb, 4) : "—", "пк"], ["Бөөгнөрлийн шилжилт", fmt.num(MAS * tm * 49.7 * D0, 3), "пк"]]; },
    busy: () => !!run, snap: () => ({}), load() {},
  };
} };

L.sim("stx", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => { QL = S.q !== "hi"; return M.make(S, X); }); });
})();
