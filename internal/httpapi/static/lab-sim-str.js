/* surgalt.mn — сансар судлалын хөдөлгүүр «str»: «Од судлал» салбарын эхний 10 лаборатори (stars-1 … stars-10). Kit: lab-sim-spk.js (SGSpace).
     m01 — оддын үүсэл (эх одны агшилт, Хаяши/Хеньегийн мөр)     m06 — масс (харагдах хос од, Кеплерийн 3-р хууль → масс–гэрэлтэлт)
     m02 — хувьсал (Г–Р диаграмм дээрх мөр, радиусын өөрчлөлт)      m07 — радиус (оддын интерферометр: суурийн урт → өнцгийн диаметр)
     m03 — амьдралын мөчлөг (түлш, наслалт, бодисын эргэлт)         m08 — нягт (M/V ба лугшилтын үе–нягтын хамаарал)
     m04 — өнгө ба температур (B, V шүүлтүүрийн фотометр)           m09 — спектрийн ангилал (шугамын хүчээр стандарттай тулгах)
     m05 — гэрэлтэлт (ойрын оддын 3D зураглал, урвуу квадрат)       m10 — химийн найрлага (чийдэнгийн спектр, Fe шугамын эквивалент өргөн)
   Оддын өгөгдөл — SGSpace.STARS (kit), B−V — Yale BSC5; бусад эх сурвалжийг горим бүрийн дээр тайлбарт заасан. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { C, fmt, TAU, D2R, R2D, clamp, lerp, esc, STARS } = SP;
const MODES = {}, lg = Math.log10;
const ST = (k) => STARS.find((s) => s.k === k);
const RS_AU = C.Rsun / C.AU, LY_PC = C.PC / C.LY, RHO_SUN = C.Msun / (4 / 3 * Math.PI * Math.pow(C.Rsun, 3));   // 0.00465 а.н. · 3.2616 г.ж./пк · 1 410 кг/м³
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };   // тогтсон «багажийн шуугиан» 0…1
const nz = (a, b = 0) => hash(a * 1.37 + b * 7.91 + 0.5) * 2 - 1;                                          // −1…1
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const sgn = (v, d = 0) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(d);
const linfit = (pts) => { const n = pts.length; if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; } const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-12) return null; const a = (n * sxy - sx * sy) / d; return { a, b: (sy - a * sx) / n }; };
const drop = (o) => { if (!o) return; o.parent?.remove(o); o.geometry?.dispose(); o.material?.dispose(); };
const setLine = (ln, pts) => { const p = ln.geometry.attributes.position; for (let i = 0; i < pts.length && i < p.count; i++) p.setXYZ(i, pts[i][0], pts[i][1], pts[i][2]); p.needsUpdate = true; ln.geometry.computeBoundingSphere(); };
const SPEEDS = [[1, "1×"], [2, "2× хурдан"], [4, "4× хурдан"], [0.5, "0.5× удаан"]];
const radSB = (Ls, Tk) => Math.sqrt(Ls) * Math.pow(C.Tsun / Tk, 2);   // R / R☉ = √(L/L☉)·(T☉/T)²
const yrStr = (y) => (y >= 1e12 ? fmt.num(y / 1e12, 3) + " их наяд жил" : y >= 1e9 ? fmt.num(y / 1e9, 4) + " тэрбум жил" : y >= 1e6 ? fmt.num(y / 1e6, 4) + " сая жил" : y >= 1e3 ? fmt.num(y / 1e3, 4) + " мянган жил" : fmt.num(y, 3) + " жил");
const planck = (nm, Tk) => Math.pow(nm, -5) / Math.expm1(1.438777e7 / (nm * Tk));   // Планкийн функц B_λ (харьцангуй нэгж)
const wlRGB = (w) => { let r = 0, g = 0, b = 0; if (w < 440) { r = (440 - w) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = (510 - w) / 20; } else if (w < 580) { r = (w - 510) / 70; g = 1; } else if (w < 645) { r = 1; g = (645 - w) / 65; } else r = 1;
  const f = clamp(w < 420 ? 0.3 + 0.7 * (w - 380) / 40 : w > 700 ? 0.3 + 0.7 * (780 - w) / 80 : 1, 0.14, 1); return [clamp(r, 0, 1) * f, g * f, b * f]; };
const cssRGB = (c, k = 1) => "rgb(" + c.map((v) => Math.round(255 * Math.pow(clamp(v * k, 0, 1), 1 / 2.2))).join(",") + ")";
const cssT = (Tk) => cssRGB(SP.tempRGB(Tk));
const sG = (Tk) => (Tk < 4000 ? 0.62 : Tk < 5200 ? 0.72 : Tk < 7000 ? 0.85 : 0.95);   // одны гадаргын тодрол: хүйтэн одны өнгө тод өнгөн дээр цайрахаас сэргийлнэ
// halo(S, од, {size, color, k, fall}) — S.glow-ийг одны АРД (камераас цааш 1.05 r) байрлуулна: kit-ийн титэм/гэрэлтэлтийн billboard одны төвийн гүнд байдаг тул
// харааны тэнхлэгээс хазгай одонд бөмбөрцгийг огтолж, нэг ирмэгт нь хавирган сар мэт тод зураас үүсгэдэг.
function halo(S, b, o) { const m = S.glow(b, o), v = new S.T.Vector3(); S.onRender((c) => { v.copy(b.pos).add(S.root.position).sub(c.position).normalize().multiplyScalar(b.r * 1.05); m.position.copy(v); }); return m; }
// softGlint(S, бие) → uniforms: kit-ийн гялбааны цэгийн (холын од) дөрвөлжин ирмэг тод/том үед харагддаг → ирмэг рүүгээ тэг болдог фрагмент шэйдерээр солино
const GLINT_FS = "uniform vec3 uCol; uniform float uK; void main(){ vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0; float a = (exp(-r2 * 6.0) + 0.1 * exp(-r2 * 1.5)) * smoothstep(1.0, 0.45, r2); gl_FragColor = vec4(uCol * uK * a, 1.0);" + SP.GLSL.END + "}";
function softGlint(S, b) { const old = b.glint.material; b.glint.material = new S.T.ShaderMaterial({ transparent: true, blending: S.T.AdditiveBlending, depthWrite: false, uniforms: old.uniforms, vertexShader: old.vertexShader, fragmentShader: GLINT_FS }); old.dispose(); return old.uniforms; }
// Мэдээллийн карт + өөрийн зураг (canvas): S.card-ийн доор залгана → 2D context (логик хэмжээ w×h)
function cardCv(S, html, w, h) { const el = S.card(html), cv = document.createElement("canvas"); cv.width = w * 2; cv.height = h * 2; cv.style.width = "100%"; cv.style.display = "block"; cv.style.marginTop = "6px"; cv.style.borderRadius = "6px"; el.append(cv); const c = cv.getContext("2d"); c.scale(2, 2); return c; }
// Гол дарааллын спектрийн дэд анги ба үр дүнтэй температур (Pecaut & Mamajek 2013-ийн хүснэгтээс тоймлосон)
const CLS = [["O5", 41400], ["O9", 33300], ["B0", 31400], ["B2", 20600], ["B5", 15700], ["B8", 12500], ["A0", 9700], ["A2", 8840], ["A5", 8080], ["F0", 7220], ["F2", 6810], ["F5", 6510], ["F8", 6170], ["G0", 5920], ["G2", 5770], ["G5", 5660], ["G8", 5490], ["K0", 5280], ["K2", 5040], ["K5", 4440], ["M0", 3870], ["M2", 3550], ["M4", 3200], ["M6", 2850]];
const clsIdx = (Tk) => { let b = 0, bd = 9; CLS.forEach((c, i) => { const d = Math.abs(lg(c[1] / Tk)); if (d < bd) { bd = d; b = i; } }); return b; };

/* ---- спектрийн зурвасын шэйдер (m09, m10): Планкийн тасралтгүй спектр × шингээлтийн шугам, эсвэл чийдэнгийн цацаргалтын шугам ---- */
const NL = 44;
const VS_UV = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const FS_STRIP = `uniform vec3 uLn[NL]; uniform float uTy[NL]; uniform vec4 uWin; uniform float uT; uniform float uPk; uniform float uEm; uniform float uCur; varying vec2 vUv;
vec3 wl2rgb(float w){ vec3 c; if (w < 440.0) c = vec3((440.0 - w) / 60.0, 0.0, 1.0); else if (w < 490.0) c = vec3(0.0, (w - 440.0) / 50.0, 1.0); else if (w < 510.0) c = vec3(0.0, 1.0, (510.0 - w) / 20.0); else if (w < 580.0) c = vec3((w - 510.0) / 70.0, 1.0, 0.0); else if (w < 645.0) c = vec3(1.0, (645.0 - w) / 65.0, 0.0); else c = vec3(1.0, 0.0, 0.0);
  float f = w < 420.0 ? 0.3 + 0.7 * (w - 380.0) / 40.0 : (w > 700.0 ? 0.3 + 0.7 * (780.0 - w) / 80.0 : 1.0); return c * clamp(f, 0.14, 1.0); }
void main(){ float w = uWin.x + vUv.x * uWin.y; float I = 1.0; float E = 0.0;
  for (int i = 0; i < NL; i++) { vec3 l = uLn[i]; if (l.y <= 0.0) continue; float wd = max(l.z, uWin.w); float dx = (w - l.x) / wd;
    float p = uTy[i] > 0.5 ? (dx < 0.0 ? exp(-dx * dx * 16.0) : exp(-dx * 0.5)) : exp(-dx * dx); I *= 1.0 - l.y * p; E += l.y * p; }
  vec3 col;
  if (uEm > 0.5) col = wl2rgb(w) * min(E, 1.0) * 1.15 + vec3(0.012, 0.012, 0.016);
  else { float pl = pow(550.0 / w, 5.0) * (exp(1.438777e7 / (550.0 * uT)) - 1.0) / (exp(1.438777e7 / (w * uT)) - 1.0); col = wl2rgb(w) * clamp(pl / uPk, 0.0, 1.0) * I; }
  float e = min(vUv.y, 1.0 - vUv.y); if (uCur > 0.0 && abs(w - uCur) < uWin.y * 0.0016 && e < 0.15) col = vec3(0.55, 1.0, 1.0);
  gl_FragColor = vec4(col, 1.0);${SP.GLSL.END}}`;
// strip(S, {w, h, pos, win: [эхлэл нм, өргөн нм, хамгийн бага харагдах өргөн нм], em}) → {u, mesh, lines([[λ, гүн, өргөн, төрөл]…]), temp(K)}
function strip(S, o) {
  const T = S.T, u = { uLn: { value: Array.from({ length: NL }, () => new T.Vector3(0, 0, 1)) }, uTy: { value: new Array(NL).fill(0) }, uWin: { value: new T.Vector4(o.win[0], o.win[1], 0, o.win[2] || 0) }, uT: { value: 5772 }, uPk: { value: 1 }, uEm: { value: o.em ? 1 : 0 }, uCur: { value: 0 } };
  const mesh = new T.Mesh(new T.PlaneGeometry(o.w, o.h), new T.ShaderMaterial({ vertexShader: VS_UV, fragmentShader: FS_STRIP, uniforms: u, defines: { NL }, side: T.DoubleSide })); mesh.position.set(o.pos[0], o.pos[1], o.pos[2]); (o.parent || S.root).add(mesh);
  const x0 = o.pos[0] - o.w / 2, x1 = o.pos[0] + o.w / 2, y0 = o.pos[1] - o.h / 2, y1 = o.pos[1] + o.h / 2, z = o.pos[2];
  S.line([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], { color: "#8fb4e8", opacity: 0.7, closed: true, parent: o.parent });
  const pk = (Tk) => { let m = 0; const a = u.uWin.value.x, b = u.uWin.value.y; for (let i = 0; i <= 40; i++) { const w = a + b * i / 40; m = Math.max(m, planck(w, Tk) / planck(550, Tk)); } return m; };
  return { u, mesh, o,
    lines(list) { for (let i = 0; i < NL; i++) { const l = list[i]; if (l) { u.uLn.value[i].set(l[0], clamp(l[1], 0, 0.97), l[2]); u.uTy.value[i] = l[3] || 0; } else u.uLn.value[i].set(0, 0, 1); } S.V.wake(); },
    temp(Tk) { u.uT.value = Tk; u.uPk.value = pk(Tk); S.V.wake(); },
    win(a, b) { u.uWin.value.x = a; u.uWin.value.y = b; u.uPk.value = pk(u.uT.value); S.V.wake(); },
    x(w) { return o.pos[0] - o.w / 2 + o.w * (w - u.uWin.value.x) / u.uWin.value.y; } };
}

/* ======================= m01 — Оддын үүсэл (эх одны агшилт: Хаяши ба Хеньегийн мөр, устөрөгч асах хязгаар) ======================= */
// (Молекулын үүлний Жинсийн нуралтыг lab-sim-neb.js m01 «Од үүсэх бүс» хэмждэг; энд нуралтын ДАРАА үүссэн эх од гол дараалалд хүртлээ хэрхэн агшихыг хэмжинэ.)
// Загвар (Нарны нэгжээр): вириалын теорем L = −dE/dt, E = −a·G·M²/R (a = 3/7 — бүрэн конвекцтэй n = 1.5 политроп; a = 3/4 — цацрагийн цөмтэй n = 3) → dR/dt = −R²·L·(1 − f) / (a·M²·τ₀),
//   τ₀ = G·M☉²/(R☉·L☉) = 3.1×10⁷ жил (Кельвин–Гельмгольцын хугацаа). Хаяшийн мөр: T_eff ≈ 4200·M^0.15 K (тогтмол), L = R²·(T_eff/T☉)⁴; Хеньегийн мөр: L ≈ L_ГД·(R_ГД/R)^½ (Крамерсын тунгалаг бус чанар).
//   Төвийн температур T_c = K·(M/R)·(1 − R_d/R): K = 7.6×10⁶ K (n = 1.5 политроп, μ = 0.61) → 1.5×10⁷ K (Нар шиг цацрагийн цөмтэй од); R_d ∝ M^(−1/3) — электроны доройтлын радиус.
//   R_d-ийн тогтмолыг устөрөгч асах хязгаар 0.075 M☉ (Burrows нар 2001, Rev. Mod. Phys. 73, 719), T_асах ≈ 3×10⁶ K-д тааруулсан. f = (R_эцсийн/R)⁷ — цөмийн урвалын (ε ∝ ρ·T⁴) эзлэх хувь.
// Гол дараалал: L ∝ M⁴ (0.43–2 M☉), 0.23·M^2.3 (доош), 1.4·M^3.5 (дээш); R ∝ M^0.8 (M < 1), M^0.57 (M ≥ 1) — сурах бичгийн стандарт ойролцоолол.
// Харьцуулах нарийн тооцоо — Iben (1965, ApJ 141, 993): гол дараалалд хүрэх хугацаа [M☉, жил] (ойролцоо).
const PMS_IBEN = [[0.5, 1.5e8], [1, 5.0e7], [1.25, 2.9e7], [1.5, 1.8e7], [2.25, 5.9e6], [3, 2.5e6], [5, 5.8e5], [9, 1.5e5], [15, 6.2e4]];
const PMS_TAU0 = C.G * C.Msun * C.Msun / (C.Rsun * C.Lsun) / C.YEAR, PMS_MIN = 0.075, PMS_TIGN = 3e6;
const msL = (m) => (m < 0.43 ? 0.23 * Math.pow(m, 2.3) : m < 2 ? Math.pow(m, 4) : 1.4 * Math.pow(m, 3.5)), msR = (m) => (m < 1 ? Math.pow(m, 0.8) : Math.pow(m, 0.57));
const pmsTH = (m) => 4200 * Math.pow(m, 0.15), pmsRd = (m) => 0.0475 * Math.pow(m / PMS_MIN, -1 / 3), pmsK = (m) => lerp(7.6e6, 1.5e7, ss(0.35, 1, m));
const pmsTc = (m, R) => pmsK(m) * m / R * Math.max(0, 1 - pmsRd(m) / R);
const pmsStop = (m) => { if (m < PMS_MIN) return 2 * pmsRd(m); const a = pmsK(m) * m / PMS_TIGN, d = a * a - 4 * a * pmsRd(m); return Math.min(msR(m), d > 0 ? 0.5 * (a + Math.sqrt(d)) : 2 * pmsRd(m)); };
// эх одны төлөв R радиуст: {L, Te, Tc, hen (Хеньегийн мөр дээр), f (цөмийн урвал/доройтлын даралтын хувь), tau (орон нутгийн Кельвин–Гельмгольцын хугацаа, жил)}
const pmsAt = (m, R) => { const lh = R * R * Math.pow(pmsTH(m) / C.Tsun, 4), ln = m < PMS_MIN ? 0 : msL(m) * Math.sqrt(msR(m) / R), hen = ln > lh, L = hen ? ln : lh, f = Math.min(1, Math.pow(pmsStop(m) / R, 7));
  return { L, Te: C.Tsun * Math.pow(L / (R * R), 0.25), Tc: pmsTc(m, R), hen, f, tau: (hen ? 0.75 : 3 / 7) * m * m * PMS_TAU0 / (R * L) }; };
const pmsRef = (m) => { if (m < PMS_IBEN[0][0] || m > PMS_IBEN[PMS_IBEN.length - 1][0]) return null; let i = 1; while (PMS_IBEN[i][0] < m) i++; const a = PMS_IBEN[i - 1], b = PMS_IBEN[i]; return Math.pow(10, lerp(lg(a[1]), lg(b[1]), (lg(m) - lg(a[0])) / (lg(b[0]) - lg(a[0])))); };
const msClass = (m) => (m < 0.075 ? "хүрэн одой (од болж чадахгүй)" : m < 0.45 ? "M ангийн улаан одой" : m < 0.8 ? "K ангийн улбар одой" : m < 1.05 ? "G ангийн шар одой (Нар шиг)" : m < 1.4 ? "F ангийн од" : m < 2.1 ? "A ангийн цагаан од" : m < 16 ? "B ангийн хөх-цагаан од" : "O ангийн хөх аварга");
const PMS_M = [1, 0.05, 0.07, 0.08, 0.1, 0.3, 0.5, 2, 3, 5, 9, 15];
MODES.m01 = { title: "Оддын үүсэл", scene: { unit: C.Rsun, sky: { mw: 0.8, gain: 1.0 }, clock: { rate: 0, show: true }, bloom: 0.8, ambient: 0.03 }, make(S, X) {
  const T = S.T, DIR = [0.3, 0.52, 0.8], dn = Math.hypot(...DIR);
  const star = S.star({ k: "proto", n: "Эх од", r: 6, temp: 4200, spots: 0.12, gain: 0.6, corona: { size: 2.4, k: 0.16 } });
  const sysG = new T.Group(); S.root.add(sysG);
  const disk = S.disk({ in: 1.45, out: 7.5, hot: "#ffb070", cool: "#5a2208", gain: S.q === "hi" ? 0.5 : 0.3, parent: sysG });
  const jets = S.puffs({ n: S.lo ? 40 : 70, seed: 5, gain: 0.1, parent: sysG, at: (i, r) => { const y = (1.3 + 9 * Math.pow(r(), 0.8)) * (i % 2 ? 1 : -1), w = 0.12 + Math.abs(y) * 0.05; return { p: [SP.gauss(r) * w, y, SP.gauss(r) * w], s: 0.5 + 0.7 * r(), c: [0.45, 0.75, 1.0], a: 0.5 * (1 - Math.abs(y) / 11) }; } });
  const qn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(DIR[0] / dn, DIR[1] / dn, DIR[2] / dn)), ring = (c, o) => { const l = S.circle(1, { color: c, opacity: o, n: 128 }); l.quaternion.copy(qn); return l; };
  const rMS = ring("#7df9ff", 0.9), r0c = ring("#94a3b8", 0.45), pMS = new T.Vector3(), p0 = new T.Vector3(), up = new T.Vector3(-DIR[0] * DIR[1], dn * dn - DIR[1] * DIR[1], -DIR[2] * DIR[1]).normalize();
  const rgt = new T.Vector3().crossVectors(up, new T.Vector3(DIR[0] / dn, DIR[1] / dn, DIR[2] / dn)).normalize(), mMS = S.mark(() => pMS, "", { color: "#9ff4ff" }), m0 = S.mark(() => p0, "", { color: "#cbd5e1" });
  let M = 1, R0 = 6, R = 6, Rs = 1, t = 0, ph = 0, st = null, tHay = null, trk = [], hc = null, lastTr = 9, pts = [], done = new Set(), lows = [], his = [];
  const HW = 226, HH = 150;
  S.clock.text = () => "t = " + yrStr(t) + (ph === 1 ? (st.hen ? " · Хеньегийн мөр" : " · Хаяшийн мөр") : ph === 2 ? " · гол дараалал" : ph === 3 ? " · хүрэн одой" : "");
  function hr() {   // Герцшпрунг–Расселын диаграмм (lg T зүүн тийш өснө): гол дараалал, эх одны мөр
    if (!hc) return; const c = hc, x0 = 28, y0 = 8, pw = HW - x0 - 8, phh = HH - y0 - 22, tx = (lt) => x0 + (4.55 - lt) / (4.55 - 3.38) * pw, ty = (ll) => y0 + (5.2 - ll) / (5.2 + 4.6) * phh;
    c.fillStyle = "#0a1120"; c.fillRect(0, 0, HW, HH); c.font = "9px Manrope, system-ui, sans-serif"; c.strokeStyle = "rgba(148,163,184,.25)"; c.fillStyle = "#94a3b8"; c.lineWidth = 1;
    for (const ll of [-4, -2, 0, 2, 4]) { c.beginPath(); c.moveTo(x0, ty(ll)); c.lineTo(x0 + pw, ty(ll)); c.stroke(); c.textAlign = "right"; c.fillText(String(ll), x0 - 3, ty(ll) + 3); }
    for (const tk of [30000, 10000, 5000, 3000]) { c.beginPath(); c.moveTo(tx(lg(tk)), y0); c.lineTo(tx(lg(tk)), y0 + phh); c.stroke(); c.textAlign = "center"; c.fillText(String(tk), tx(lg(tk)), HH - 11); }
    c.textAlign = "left"; c.fillText("lg L/L☉", 2, 8); c.textAlign = "right"; c.fillText("T, K", HW - 4, HH - 1);
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i <= 40; i++) { const m = 0.075 * Math.pow(20 / 0.075, i / 40), l = msL(m), r = msR(m), x = tx(lg(C.Tsun * Math.pow(l / (r * r), 0.25))), y = ty(lg(l)); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); c.fillStyle = "#e2e8f0"; c.textAlign = "left"; c.fillText("гол дараалал", tx(4.5), ty(1.6));
    if (trk.length > 1) { for (let i = 1; i < trk.length; i++) { c.strokeStyle = trk[i][2] ? "#fde047" : "#fb923c"; c.lineWidth = 2; c.beginPath(); c.moveTo(tx(trk[i - 1][0]), ty(trk[i - 1][1])); c.lineTo(tx(trk[i][0]), ty(trk[i][1])); c.stroke(); } }
    const s = st || pmsAt(M, R); c.fillStyle = cssT(s.Te); c.strokeStyle = "#ffffff"; c.lineWidth = 1; c.beginPath(); c.arc(tx(lg(s.Te)), ty(lg(s.L)), 4, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = "#fb923c"; c.textAlign = "right"; c.fillText("Хаяшийн мөр ↓", HW - 6, y0 + 9); c.fillStyle = "#fde047"; c.fillText("← Хеньегийн мөр", HW - 6, y0 + 20);
  }
  function card(extra) { const s = pmsAt(M, R); hc = cardCv(S, "<h5>Эх од: " + fmt.num(M, 3) + " M☉</h5><table><tr><td>Эхний радиус R₀</td><td>" + fmt.num(R0, 3) + " R☉</td></tr><tr><td>Зорилтот радиус</td><td>" + fmt.num(Rs, 3) + " R☉</td></tr><tr><td>T<sub>c</sub> асах босго</td><td>≈ 3 сая K</td></tr>" + (extra || "") + "</table><small>Г–Р диаграмм: улбар шар — Хаяшийн мөр (конвекц, T ≈ тогтмол), шар — Хеньегийн мөр (цацрагийн цөм).</small>", HW, HH); hr(); }
  function shape() {
    st = pmsAt(M, R); star.setR(R); star.setTemp(st.Te); // өнгийг kit v2 өөрөө ханасан болгодог (setTemp) — давхар ханалт хийхгүй
    star.u.uGain.value = (st.Te < 5000 ? 0.85 : st.Te < 7000 ? 0.9 : 1.0) * (S.q === "hi" ? 0.9 : 1); const on = !!X.p.disk, k = Math.exp(-t / 3e6) * (ph >= 2 ? 0.6 : 1);
    sysG.visible = on && k > 0.02; disk.u.uOp.value = k; jets.u.uGain.value = (S.q === "hi" ? 0.07 : 0.15) * k * (ph >= 2 ? 0 : 1); S.V.wake();
  }
  function cam(sec) { const w = 6.4 * Math.pow(R, 0.75) * Math.pow(R0, 0.25), d = S.fit(w, 0.62 * w); if (sec == null) { if (S.nav.mode === "fly" || S.nav.go || S.nav.moved) return; S.view({ pos: [DIR[0] / dn * d, DIR[1] / dn * d, DIR[2] / dn * d], target: [0, 0, 0] }, 0, true); } else S.frame({ center: [0, 0, 0], w, h: 0.62 * w, dir: DIR }, sec); }
  function setup() {
    M = +X.p.M || 1; Rs = pmsStop(M); R0 = (+X.p.r0 || 6) * Math.max(msR(M), 2 * pmsRd(M)); R = R0; t = 0; ph = 0; tHay = null; trk = []; lastTr = 9; sysG.scale.setScalar(R0); jets.u.uScale.value = R0;
    rMS.scale.setScalar(Rs); r0c.scale.setScalar(R0); pMS.copy(up).multiplyScalar(-Rs * 1.12); p0.copy(up).multiplyScalar(-0.74).addScaledVector(rgt, -0.74).multiplyScalar(R0 * 1.04); mMS.set((M < PMS_MIN ? "Доройтлын радиус " : "Гол дарааллын радиус ") + fmt.num(Rs, 3) + " R☉"); m0.set("Эхний радиус " + fmt.num(R0, 3) + " R☉");
    shape(); const s = st; trk.push([lg(s.Te), lg(s.L), s.hen ? 1 : 0]); card(); cam(0);
  }
  function finish() {
    const s = st, bd = M < PMS_MIN; ph = bd ? 3 : 2; const ref = pmsRef(M), kh = M * M * PMS_TAU0 / (Rs * s.L);
    card("<tr><td>Агшилтын хугацаа</td><td><b>" + yrStr(t) + "</b></td></tr><tr><td>Төвийн T<sub>c</sub></td><td>" + fmt.num(s.Tc / 1e6, 3) + " сая K</td></tr><tr><td>Үр дүн</td><td>" + (bd ? "хүрэн одой" : msClass(M)) + "</td></tr>"); shape();
    const key = M + "/" + X.p.r0; if (!done.has(key)) { done.add(key);
      X.row([fmt.num(M, 3), fmt.num(R0, 3), bd ? "хүрэн одой: устөрөгч асаагүй" : "од: " + msClass(M), tHay == null ? (bd ? "—" : "бүх зам") : yrStr(tHay), yrStr(t), ref ? yrStr(ref) : "—", fmt.num(R, 3), Math.round(s.Te / 10) * 10, +s.L.toPrecision(3), +(s.Tc / 1e6).toPrecision(3)]);
      X.plot(bd ? 1 : 0, +lg(M).toFixed(3), +lg(t).toFixed(3)); if (bd) lows.push(M); else { his.push(M); if (!pts.some((p) => p[0] === lg(M))) pts.push([lg(M), lg(t)]); } X.step(2); }
    X.note(bd ? "Доройтсон электроны даралт агшилтыг зогсоов: T_c = " + fmt.num(s.Tc / 1e6, 3) + " сая K < 3 сая K — устөрөгч асаагүй, хүрэн одой." : "Устөрөгчийн нэгдэл агшилтыг зогсоов — од гол дараалалд суулаа (t = " + yrStr(t) + ", τ_KH = " + yrStr(kh) + ").");
    const f = linfit(pts), span = pts.length ? Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0])) : 0; if (lows.length && his.length) X.step(3);
    if (f && pts.length >= 3 && span >= 0.6) { X.step(4); const lim = lows.length && his.length ? " Таны хэмжилтээр <b>" + fmt.num(Math.max(...lows), 3) + " M☉</b> масстай бөмбөлөг од болж чадаагүй, <b>" + fmt.num(Math.min(...his), 3) + " M☉</b> нь асжээ — од болох доод хязгаар тэдгээрийн хооронд (нарийн загвараар ≈ 0.075–0.08 M☉ ≈ Бархасбадийн 80 масс). Түүнээс хөнгөн биетийн агшилтыг электроны доройтлын даралт T<sub>c</sub> 3 сая K хүрэхээс өмнө зогсоодог." : " Одоо 0.07 ба 0.08 M☉-ийг туршиж од болох доод хязгаарыг ол.";
      X.result("Эх од таталцлын энергиэ гэрэл болгон цацруулж агшина (Кельвин–Гельмгольцын механизм): эхлээд температур бараг тогтмол, гэрэлтэлт буурсаар <b>Хаяшийн мөрөөр</b> доош, цацрагийн цөм үүсмэгц <b>Хеньегийн мөрөөр</b> зүүн тийш (халсаар) гол дараалалд хүрнэ. Агшихад төв халж (T<sub>c</sub> ∝ M/R), устөрөгчийн нэгдэл асмагц агшилт зогсоно. lg t – lg M графикийн налуу <b>" + f.a.toFixed(2) + "</b>: хүнд од хамаагүй хурдан төрнө (15 M☉ — ≈ 10⁵ жил, Нар — хэдэн арван сая жил, улаан одой — зуу гаруй сая жил). Нарийн тооцоонд (Iben 1965) Нар ≈ 50 сая жил: энэ хялбар загвар зэрэглэлийг зөв өгөх боловч утга нь 2 дахин хүртэл зөрдөг." + lim); }
  }
  return {
    goal: "Молекулын үүл нурж үүссэн <b>эх од</b> шууд од болдоггүй: цөмийн урвал асах хүртлээ хэдэн сая жил агшиж халдаг. Янз бүрийн масстай эх одыг агшааж <b>гол дараалалд хүрэх хугацаа</b>-г хэмжин массаас хэрхэн хамаарахыг тогтоож, Г–Р диаграмм дээрх мөрийг нь ажиглан, <b>од болж чадах хамгийн бага масс</b>-ыг олно.",
    kit: ["Эх од (1 нэгж = 1 R☉): радиус, өнгө нь загвараар өөрчлөгдөнө", "Аккрецийн диск ба хос жет (≈ 3 сая жилд сарнина; хэмжээг шахсан)", "Зорилтот радиус (цэнхэр цагираг) ба эхний радиус (саарал цагираг)", "Төвийн температурын тооцоолуур, цаг хэмжигч", "Г–Р диаграмм (карт), lg t – lg M график"],
    theory: "Цөмийн урвалгүй бөмбөлөг гэрэлтэхийн тулд агших ёстой — <b>вириалын теорем</b>: суллагдсан таталцлын энергийн тал нь цацарч, тал нь хийг халаана. L = −dE/dt, E ≈ −(3/7)·G·M²/R.<br><b>Кельвин–Гельмгольцын хугацаа:</b> τ<sub>KH</sub> ≈ G·M² / (R·L) — Нарны хувьд 3.1×10⁷ жил.<br><b>Хаяшийн мөр:</b> бүрэн конвекцтэй эх одны гадаргын температур бараг тогтмол (≈ 3000–5000 K), L = 4πR²σT⁴ тул агшихад гэрэлтэлт буурна. <b>Хеньегийн мөр:</b> цацрагийн цөм үүссэний дараа L бараг тогтмол, T<sub>eff</sub> өснө.<br>Төвийн температур <b>T<sub>c</sub> ∝ M/R</b>: Нар шиг одод ≈ 10⁷ K хүрч протон–протоны урвал бүрэн хүчээрээ асна (хамгийн хөнгөн одод ≈ 3×10⁶ K-д).<br>M &lt; ≈ 0.075 M☉ бол үүнээс өмнө <b>электроны доройтлын даралт</b> агшилтыг зогсооно: T<sub>c,max</sub> ∝ M<sup>4/3</sup> — <b>хүрэн одой</b>.",
    safety: "Нэг бүсийн хялбар загвар: гэрэлтэлтийг Хаяшийн (T<sub>eff</sub> = 4200·M<sup>0.15</sup> K) ба Хеньегийн (L ∝ R<sup>−½</sup>) мөрийн их утгаар авсан; дейтерийн шаталт, аккрецийг тооцоогүй. Доройтлын радиусын тогтмолыг нарийн загваруудын устөрөгч асах хязгаарт (0.075 M☉) тааруулсан тул хязгаарын утга нь бие даасан хэмжилт биш; бие даан шалгагдах нь хугацааны массаас хамаарах хамаарал. Хугацаа нарийн тооцооноос (Iben 1965) 2 дахин хүртэл зөрнө (Нар: ≈ 27 сая жил, нарийн тооцоогоор ≈ 50 сая жил). Диск, жетийн хэмжээг шахаж зурсан.",
    steps: ["Нарны масстай эх одыг ажигла: радиус нь гол дарааллынхаас 6 дахин том, гадарга нь хүйтэн улбар шар.", "«Агшилтыг эхлүүлэх» дар: од агшиж, Г–Р диаграммд Хаяшийн мөрөөр доош, дараа нь Хеньегийн мөрөөр зүүн тийш шилжихийг, T<sub>c</sub> өсөхийг ажигла.", "Хүснэгтэд бүртгэгдсэн агшилтын хугацааг нарийн загварын утгатай харьцуул.", "0.05, 0.07, 0.08, 0.1 M☉-ийг туршиж од болох доод хязгаарыг ол.", "0.5–15 M☉ хооронд 3-аас доошгүй массыг хэмжиж lg t – lg M графикийн налууг тайлбарла. Эхний радиусыг өөрчлөхөд хугацаа бараг өөрчлөгдөхгүйг шалга (t ∝ R⁻³)."],
    params: [{ k: "M", n: "Эх одны масс", opts: PMS_M.map((m) => [m, m + " M☉" + (m === 1 ? " (Нар)" : m < 0.075 ? " (" + Math.round(m * 1047.6) + " M Бархасбадь)" : "")]), v: 1 }, { k: "r0", n: "Эхний радиус (зорилтот радиусаар)", u: "×", min: 3, max: 10, step: 0.5, v: 6 },
      { k: "disk", n: "Диск ба жет", bool: true, v: true }, { k: "spd", n: "Цагийн хурд", opts: SPEEDS, v: 1 }],
    actions: [{ k: "again", n: "Эх одыг сэргээх", icon: "reset" }, { k: "go", n: "Агшилтыг эхлүүлэх", pri: true, icon: "play" }],
    chart: { x: "lg (M / M☉)", y: "lg t (жил)", type: "scatter", fit: true, series: [{ n: "Од: гол дараалалд хүрэх хугацаа", c: "#e11d48" }, { n: "Хүрэн одой", c: "#92400e" }] },
    cols: ["M, M☉", "R₀, R☉", "Үр дүн", "Хаяшийн мөр дээр", "Агшилтын хугацаа t", "Iben (1965)", "R, R☉", "T_eff, K", "L, L☉", "T_c, сая K"],
    reset() { pts = []; done = new Set(); lows = []; his = []; setup(); },
    onParam(k) { if (k === "spd") return; if (k === "disk") { shape(); return; } setup(); X.step(0); },
    onAction(k) { if (k === "again") { setup(); return; } if (ph === 1) return; setup(); ph = 1; X.step(1); },
    tick(dt) {
      if (ph !== 1) return; let rem = Math.min(dt, 0.25) * (+X.p.spd || 1);
      while (rem > 1e-6 && ph === 1) { const h = Math.min(rem, 1 / 120), s = pmsAt(M, R), dtp = s.tau * Math.min(0.5 / Math.max(1 - s.f, 1e-6), 0.6) * h; rem -= h;
        R = Math.max(Rs, R - R * (1 - s.f) / s.tau * dtp); t += dtp; if (tHay == null && s.hen) tHay = t;
        if (s.f >= 0.985) { st = pmsAt(M, R); trk.push([lg(st.Te), lg(st.L), st.hen ? 1 : 0]); finish(); } }
      if (ph === 1) { shape(); if (Math.abs(Math.log(R / lastTr)) > 0.03) { lastTr = R; trk.push([lg(st.Te), lg(st.L), st.hen ? 1 : 0]); hr(); } cam(); }
    },
    read() { const s = st || pmsAt(M, R); return [["Радиус R", fmt.num(R, 3) + " R☉ (зорилт " + fmt.num(Rs, 3) + ")"], ["Гадаргын T", fmt.num(Math.round(s.Te / 10) * 10, 4), "K"], ["Гэрэлтэлт L", fmt.num(s.L, 3), "L☉"], ["Төвийн T_c", fmt.num(s.Tc / 1e6, 3), "сая K"], [M < PMS_MIN ? "Доройтлын даралтын хувь" : "Цөмийн урвалын хувь", Math.round(s.f * 100), "%"], ["Хугацаа t", yrStr(t)], ["Төлөв", ph === 1 ? (s.hen ? "Хеньегийн мөр" : "Хаяшийн мөр") : ph === 2 ? "гол дарааллын од" : ph === 3 ? "хүрэн одой" : "хүлээж байна"]]; },
    busy: () => ph === 1, snap: () => ({ ph: ph >= 2 ? ph : 0 }), load() {},
  };
} };

/* ======================= m02 — Оддын хувьсал (Герцшпрунг–Расселын диаграмм дээрх мөр) ======================= */
// Хувьслын мөрийн түлхүүр цэгүүд [нас (жил), L / L☉, T (K), үе шат, тэмдэг] — ойролцоо утга:
//   1 M☉ — Sackmann, Boothroyd & Kraemer 1993 (ApJ 418, 457); 5 ба 15 M☉ — Schaller нар 1992 (A&AS 96, 269), Z = 0.02-ийн сүлжээнээс тоймлосон;
//   0.5 M☉ — Laughlin, Bodenheimer & Adams 1997 (ApJ 482, 420). Эцсийн цагаан одойн масс — Kalirai нар 2008: M_f = 0.109·M + 0.394.
const TRK = {
  1: { n: "1 M☉ — Нар шиг од", end: "wd", fin: "0.54 M☉ нүүрстөрөгч-хүчилтөрөгчийн цагаан одой", pts: [[0, 0.70, 5590, "Гол дараалал (тэг нас)"], [4.57e9, 1.0, 5772, "Гол дараалал (Нарны одоогийн нас)"], [1.09e10, 2.2, 5520, "Гол дарааллын төгсгөл: цөмийн устөрөгч дуусав"], [1.16e10, 2.7, 4900, "Дэд аварга: устөрөгч бүрхүүлд шатна"],
    [1.2233e10, 2350, 3110, "Улаан аваргын орой: гелийн дөл"], [1.2234e10, 41, 4720, "Цөмд гели шатна (хэвтээ салаа)"], [1.2344e10, 110, 4380, "Цөмийн гели дуусав"], [1.2365e10, 5200, 3160, "Асимптот салааны (AGB) орой"], [1.23651e10, 3500, 100000, "Гаригийн мананцрын цөм", "pn"], [1.2375e10, 0.1, 30000, "Цагаан одой (залуу)"], [1.34e10, 0.001, 9500, "Цагаан одой (хөрсөн)"]] },
  5: { n: "5 M☉ — B ангийн од", end: "wd", fin: "≈ 0.9 M☉ цагаан одой", pts: [[0, 550, 17200, "Гол дараалал (тэг нас)"], [9.45e7, 1070, 14000, "Гол дарааллын төгсгөл"], [9.5e7, 900, 4700, "Герцшпрунгийн завсрыг гатлав: улаан аварга"], [9.55e7, 1500, 4200, "Цөмд гели асав"],
    [1.02e8, 1800, 6500, "Цэнхэр гогцоо: цефеид болж лугшина"], [1.1e8, 2500, 4400, "Цөмийн гели дуусав"], [1.115e8, 17000, 3300, "Асимптот салааны (AGB) орой"], [1.1151e8, 12000, 100000, "Гаригийн мананцрын цөм", "pn"], [1.12e8, 0.2, 40000, "Цагаан одой (залуу)"], [1.6e9, 0.002, 12000, "Цагаан одой (хөрсөн)"]] },
  15: { n: "15 M☉ — O ангийн хүнд од", end: "sn", fin: "≈ 1.4 M☉ нейтрон од + суперновагийн үлдэгдэл", pts: [[0, 20000, 31000, "Гол дараалал (тэг нас)"], [1.16e7, 47000, 24000, "Гол дарааллын төгсгөл"], [1.17e7, 55000, 8000, "Шар хэт аварга (хурдан тэлж байна)"], [1.18e7, 70000, 3700, "Улаан хэт аварга: цөмд гели шатна"], [1.3e7, 90000, 3550, "Улаан хэт аварга: цөмд төмөр хуримтлагдав"]] },
  0.5: { n: "0.5 M☉ — улаан одой", end: "ms", fin: "гол дараалал дээрээ хэвээр", pts: [[0, 0.036, 3760, "Гол дараалал (тэг нас)"], [1.38e10, 0.040, 3800, "Гол дараалал (орчлонгийн одоогийн нас)"], [5e10, 0.055, 3900, "Гол дараалал (50 тэрбум жил)"], [1.0e11, 0.11, 4100, "Гол дарааллын төгсгөл"]] },
};
const ORB = [["Будын", 57.9, "#b0a79c"], ["Сугарын", 108.2, "#e3c27a"], ["Дэлхийн", 149.6, "#6aa7ff"], ["Ангарагийн", 227.9, "#e07a52"], ["Бархасбадийн", 778.5, "#d9a66f"]];
const lumCls = (Ls, Tk, R) => (R < 0.05 ? "цагаан одой" : Tk > 45000 ? "мананцрын цөм" : CLS[clsIdx(Tk)][0] + (Ls > 30000 && R > 20 ? " I (хэт аварга)" : R > 8 ? " III (аварга)" : R > 2 && Tk < 6000 ? " IV (дэд аварга)" : " V"));
// Г–Р диаграмм (зүүн тийш халуун): дэвсгэрт гол дараалал ба kit-ийн бодит одод
function hrDraw(c, W, H, pts, u) {
  const X0 = 27, Y0 = 5, pw = W - X0 - 5, ph = H - Y0 - 20, px = (lt) => X0 + (5.05 - lt) / (5.05 - 3.38) * pw, py = (ll) => Y0 + (6.3 - ll) / 11 * ph;
  c.clearRect(0, 0, W, H); c.fillStyle = "#0a1120"; c.fillRect(0, 0, W, H); c.font = "9px Manrope, system-ui, sans-serif"; c.lineWidth = 1;
  c.strokeStyle = "rgba(148,163,184,.22)"; c.fillStyle = "#9fb0c8"; c.textAlign = "right";
  for (let l = -4; l <= 6; l += 2) { c.beginPath(); c.moveTo(X0, py(l)); c.lineTo(X0 + pw, py(l)); c.stroke(); c.fillText("10" + (l < 0 ? "⁻" : "") + "⁰¹²³⁴⁵⁶"[Math.abs(l)], X0 - 3, py(l) + 3); }
  c.textAlign = "center"; for (const tk of [40000, 20000, 10000, 5000, 3000]) { const x = px(lg(tk)); c.beginPath(); c.moveTo(x, Y0); c.lineTo(x, Y0 + ph); c.stroke(); c.fillText(tk / 1000 + "", x, Y0 + ph + 9); }
  c.fillText("T, мянган K  →  хүйтэн", X0 + pw / 2, H - 2); c.save(); c.translate(7, Y0 + ph / 2); c.rotate(-Math.PI / 2); c.fillText("L / L☉", 0, 0); c.restore();
  c.strokeStyle = "rgba(125,211,252,.28)"; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); [[41400, 5.5], [20000, 3.5], [9700, 1.55], [6750, 0.55], [5772, 0], [4450, -0.6], [3200, -1.9], [2700, -3.1]].forEach(([t, l], i) => (i ? c.lineTo(px(lg(t)), py(l)) : c.moveTo(px(lg(t)), py(l)))); c.stroke();
  for (const s of STARS) { c.fillStyle = cssT(s.T); c.globalAlpha = 0.75; c.beginPath(); c.arc(px(lg(Math.min(s.T, 100000))), py(lg(s.L)), 1.6, 0, 7); c.fill(); } c.globalAlpha = 1;
  c.fillStyle = "rgba(186,230,253,.75)"; c.textAlign = "left"; c.fillText("гол дараалал", px(4.42), py(2.0)); c.fillText("аварга", px(3.62), py(3.3)); c.fillText("цагаан одой", px(4.6), py(-3.2));
  c.strokeStyle = "#fbbf24"; c.lineWidth = 1.6; c.beginPath(); const n = Math.floor(u);
  for (let i = 0; i <= n && i < pts.length; i++) { const x = px(lg(pts[i][2])), y = py(lg(pts[i][1])); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  const i = Math.min(n, pts.length - 2), f = clamp(u - i, 0, 1), cl = lerp(lg(pts[i][1]), lg(pts[i + 1][1]), f), ct = lerp(lg(pts[i][2]), lg(pts[i + 1][2]), f); c.lineTo(px(ct), py(cl)); c.stroke();
  c.fillStyle = "#fff"; c.strokeStyle = "#f59e0b"; c.lineWidth = 2; c.beginPath(); c.arc(px(ct), py(cl), 4, 0, 7); c.fill(); c.stroke();
}
MODES.m02 = { title: "Оддын хувьсал", scene: { unit: 1e9, sky: { mw: 0.5 }, clock: { rate: 0, show: true }, bloom: 0.8, ambient: 0.02 }, make(S, X) {
  const T = S.T, DIR = [0, 0.42, 0.9], GK = S.q === "hi" ? 0.16 : 1;
  const star = S.star({ k: "star", n: "Од", r: 0.65, temp: 5590, gain: 0.9, spots: 0.35, corona: { size: 3, k: 0.2, rays: 0.5 } });
  const ns = S.star({ k: "ns", n: "Нейтрон од (үлдэгдэл)", r: 2e-5, temp: 30000, corona: false, light: false }); ns.show(false);
  const omk = ORB.map(([n, r, c]) => { S.circle(r, { color: c, opacity: 0.6, n: 160 }); return [r, S.mark(new T.Vector3(r * 0.7071, 0, r * 0.7071), n + " тойрог зам", { color: c })]; });
  const NSH = S.lo ? 70 : 150, shell = S.puffs({ n: NSH, seed: 9, gain: 0, at: (i, r) => { const a = r() * TAU, c = r() * 2 - 1, s = Math.sqrt(1 - c * c), q = 0.8 + 0.32 * r(); return { p: [q * s * Math.cos(a), q * c * 0.85, q * s * Math.sin(a)], s: 0.13 + 0.12 * r(), a: 0.55 }; } });
  const flash = S.glow([0, 0, 0], { size: 1500, color: "#cfe4ff", k: 0, fall: 2.4 });
  let u = 0, play = false, snT = -1, recs = [], seen = new Set(), lastT = 0, uCard = -9, wS = 5, rsh = 0, kind = "", lastProg = -1;
  const trk = () => TRK[X.p.m] || TRK[1], NK = () => trk().pts.length;
  function paint(k) { if (kind === k) return; kind = k; const rn = SP.rng(k === "sn" ? 3 : 4); for (let i = 0; i < NSH; i++) { const q = rn(); shell.set(i, { c: k === "sn" ? (q < 0.55 ? [1.0, 0.55, 0.25] : q < 0.8 ? [0.55, 0.8, 1.0] : [1, 0.9, 0.7]) : (q < 0.6 ? [0.2, 0.85, 0.7] : q < 0.85 ? [1.0, 0.28, 0.22] : [0.5, 0.7, 1.0]) }); } shell.commit(); }
  function st(uu) { const P = trk().pts, i = Math.min(Math.floor(uu), P.length - 2), f = clamp(uu - i, 0, 1), a = P[i], b = P[i + 1], Ls = Math.pow(10, lerp(lg(a[1]), lg(b[1]), f)), Tk = Math.pow(10, lerp(lg(a[2]), lg(b[2]), f)); return { i, f, age: lerp(a[0], b[0], f), L: Ls, T: Tk, R: radSB(Ls, Tk), st: f < 0.5 ? a[3] : b[3] }; }
  S.clock.text = () => (snT >= 0 ? "Суперновa! Цөм нуран унав" : "Нас: " + yrStr(st(u).age));
  function apply(force) {
    const s = st(u), P = trk().pts; if (snT < 0) { star.show(true); ns.show(false); flash.material.uniforms.uK.value = 0; }
    star.setR(s.R * 0.6957); if (force || Math.abs(s.T - lastT) > lastT * 0.004) { lastT = s.T; star.setTemp(s.T); }
    star.u.uGain.value = sG(s.T) * (s.R > 30 ? 0.94 : 1); if (star.cu) star.cu.uK.value = s.R > 30 ? 0.1 : 0.2;
    const ip = P.findIndex((p) => p[4] === "pn"); rsh = 0;
    if (snT < 0) { if (ip > 0 && u > ip - 0.5 && u < ip + 1.7) { paint("pn"); const f = (u - (ip - 0.5)) / 2.2; rsh = lerp(170, 2600, f); shell.mesh.scale.setScalar(rsh); shell.u.uScale.value = rsh; shell.u.uGain.value = GK * 0.9 * ss(0, 0.12, f) * (1 - ss(0.6, 1, f)); } else shell.u.uGain.value = 0; }
    if (force || Math.abs(u - uCard) > 0.05) { uCard = u; const t = trk(); hrDraw(cardCv(S, "<h5>" + esc(t.n) + "</h5><small>" + esc(s.st) + " · анги: " + lumCls(s.L, s.T, s.R) + "</small>", 226, 190), 226, 190, t.pts, u); }
    S.V.wake(); return s;
  }
  function cam(sec) { const s = st(u), w = Math.max(7 * s.R * 0.6957, 5, rsh * 3.1); for (const [r, m] of omk) m.show(w > r * 1.1 && w < r * 14); if (sec != null) { wS = w; S.frame({ center: [0, 0, 0], w, h: w * 0.62, dir: DIR }, sec); return; }
    if (S.nav.mode === "fly" || S.nav.go || S.nav.moved) return; wS = Math.exp(lerp(Math.log(wS), Math.log(w), 0.12)); const d = S.fit(wS, wS * 0.62), dl = Math.hypot(DIR[0], DIR[1], DIR[2]); S.view({ pos: [DIR[0] / dl * d, DIR[1] / dl * d, DIR[2] / dl * d], target: [0, 0, 0] }, 0, true); }
  function record(manual) {
    const s = st(u), key = Math.round(u * 20); if (seen.has(key)) { if (manual) X.note("Энэ үе шатыг бүртгэсэн. Хувьслыг үргэлжлүүл."); return; } seen.add(key);
    X.row([s.st, yrStr(s.age), Math.round(s.T / 10) * 10, +s.L.toPrecision(3), +s.R.toPrecision(3), +(s.R * RS_AU).toPrecision(3), lumCls(s.L, s.T, s.R)]); recs.push([+u.toFixed(2), lg(s.R), lg(s.L)]); recs.sort((a, b) => a[0] - b[0]);
    X.plotSet(0, recs.map((r) => [r[0], +r[1].toFixed(3)])); X.plotSet(1, recs.map((r) => [r[0], +r[2].toFixed(3)])); if (recs.length >= 3) X.step(2); if (s.R > 50 || (trk().end === "ms" && u >= NK() - 1)) X.step(3);
  }
  function finale() {
    const t = trk(); X.step(4); play = false; X.act("play", { n: "Хувьслыг эхлүүлэх", icon: "play" });
    X.result(t.end === "sn" ? "15 M☉ од ердөө <b>13 сая жил</b> амьдарна: гол дарааллын дараа ≈ 700 R☉ хүртэл тэлж (Бархасбадийн тойрог замын хагасыг дүүргэх) улаан хэт аварга болж, цөмд нь төмөр хуримтлагдмагц нурж <b>II төрлийн суперновa</b> болон дэлбэрнэ. Үлдэгдэл — " + t.fin + "."
      : t.end === "wd" ? "Од амьдралынхаа ≈ 90 %-ийг <b>гол дараалал</b> дээр өнгөрөөнө. Цөмийн устөрөгч дуусахад цөм агшиж, бүрхүүл тэлж <b>улаан аварга</b> болно: гэрэлтэлт мянга дахин өсөж, гадарга хөрнө (R = √L·(T☉/T)²). Эцэст нь гадна давхаргаа <b>гаригийн мананцар</b> болгон хаяж, үлдсэн цөм нь " + t.fin + " болж аажим хөрнө. Г–Р диаграмм дээрх мөр: гол дараалал → баруун дээш (аварга) → зүүн тийш огцом → зүүн доош (цагаан одой)."
      : "0.5 M☉ улаан одой түлшээ маш хэмнэлттэй шатаадаг тул гол дараалал дээр <b>≈ 100 тэрбум жил</b> болно — орчлонгийн одоогийн наснаас (13.8 тэрбум жил) 7 дахин урт. Иймээс өнөөг хүртэл нэг ч улаан одой «хөгширч» амжаагүй. Масс бага байх тусам од удаан амьдарна.");
  }
  return {
    goal: "Одны амьдралыг хурдасгаж үзнэ: анхны массыг сонгоод хувьслыг эхлүүлж, <b>температур, гэрэлтэлт, радиус</b> хэрхэн өөрчлөгдөхийг үе шат бүрд бүртгэн <b>Герцшпрунг–Расселын диаграмм</b> дээрх мөрийг өөрөө гаргана. Од гаригуудын тойрог замтай харьцуулахад хэр томрохыг ажиглана.",
    kit: ["Одны 3D загвар (бодит масштаб: 1 нэгж = 1 сая км) ба Буд–Бархасбадийн тойрог замын цагираг", "Г–Р диаграмм (баруун дээд карт): шар мөр — одны туулсан зам", "Хувьслын загварын хүснэгт (1993, 1992 оны тооцоолол)", "Бүртгэгч: нас, T, L, R, спектрийн анги"],
    theory: "Од бол таталцал ба даралтын тэнцвэр. Цөмийн түлш солигдох бүрд тэнцвэр шинээр тогтож T, L, R өөрчлөгдөнө.<br><b>Стефан–Больцманы хууль:</b> L = 4πR²σT⁴ → <b>R / R☉ = √(L / L☉) · (T☉ / T)²</b>, T☉ = 5 772 K.<br><b>Гол дараалал:</b> цөмд H → He; наслалт t ≈ 10¹⁰ жил · (M / M☉)<sup>−2.5</sup>.<br><b>Улаан аварга:</b> цөмийн H дуусахад цөм агшиж халж, эргэн тойрны бүрхүүлд H шатна; гадна давхарга 100–200 дахин тэлнэ.<br><b>Төгсгөл:</b> M < 8 M☉ — гаригийн мананцар + цагаан одой (M<sub>f</sub> ≈ 0.109·M + 0.394 M☉); M > 8 M☉ — төмрийн цөм нурж суперновa → нейтрон од эсвэл хар нүх.",
    safety: "Мөрийг цөөн түлхүүр цэгээр шугаман холбосон тойм загвар (дулааны лугшилт, массын алдагдлын нарийн явцыг орхисон). Цагийг үе шат бүрд тааруулж хурдасгасан: гол дараалал ба хэдхэн мянган жилийн үе шат дэлгэц дээр ижил хугацаа авна. Аварга болоход масс алдсанаас гаригуудын тойрог зам тэлдгийг харуулаагүй. Мананцар, суперновагийн бүрхүүлийн хэмжээг багасгаж үзүүлсэн (бодит ≈ 0.1–1 гэрлийн жил).",
    steps: ["Анхны массаа сонго (эхлээд 1 M☉).", "«Хувьслыг эхлүүлэх» товчоор цагийг гүйлгэ: од, Г–Р диаграмм дээрх цэг хэрхэн хөдлөхийг ажигла.", "Үе шат бүрд автоматаар бүртгэгдэнэ; завсрын цэгийг «Бүртгэх» товчоор нэм (3-аас доошгүй мөр).", "Улаан аварга болох үед од аль гаригийн тойрог замд хүрч байгааг хар — R-ийг а.н.-ээр унш.", "Төгсгөл хүртэл үргэлжлүүлж, өөр массаар давтан төгсгөлийг харьцуул."],
    params: [{ k: "m", n: "Анхны масс", opts: [[1, TRK[1].n], [5, TRK[5].n], [15, TRK[15].n], [0.5, TRK[0.5].n]], v: 1 }, { k: "prog", n: "Хувьслын явц", u: "%", min: 0, max: 100, step: 1, v: 0 }, { k: "spd", n: "Гүйлгэх хурд", opts: SPEEDS, v: 1 }],
    actions: [{ k: "play", n: "Хувьслыг эхлүүлэх", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "plus" }, { k: "home", n: "Одыг бүтнээр харах", icon: "eye" }],
    chart: { x: "Хувьслын алхам (үе шатын дугаар)", y: "lg R/R☉ (улаан), lg L/L☉ (хөх)", type: "both", series: [{ n: "lg (R / R☉)", c: "#e11d48" }, { n: "lg (L / L☉)", c: "#2563eb" }] },
    cols: ["Үе шат", "Нас", "T, K", "L / L☉", "R / R☉", "R, а.н.", "Анги"],
    reset() { u = 0; play = false; snT = -1; recs = []; seen = new Set(); lastProg = 0; kind = ""; shell.u.uGain.value = 0; apply(true); cam(0); X.act("play", { n: "Хувьслыг эхлүүлэх", icon: "play" }); },
    onParam(k, v) {
      if (k === "spd") return; play = false; snT = -1; X.act("play", { n: "Хувьслыг эхлүүлэх", icon: "play" });
      if (k === "m") { u = 0; recs = []; seen = new Set(); X.plotClear(); X.result(""); X.setParam("prog", 0); lastProg = 0; X.step(0); } else { u = clamp(+v / 100, 0, 1) * (NK() - 1); lastProg = Math.round(+v); }
      apply(true); cam(0.6);
    },
    onAction(k) {
      if (k === "home") { cam(0.8); return; } if (k === "rec") { record(true); return; }
      if (snT >= 0) { if (snT < 9) return; snT = -1; u = 0; shell.u.uGain.value = 0; apply(true); cam(0); } if (u >= NK() - 1) { u = 0; apply(true); cam(0); } play = !play; X.act("play", { n: play ? "Түр зогсоох" : "Хувьслыг үргэлжлүүлэх", icon: play ? "stop" : "play" }); if (play) { X.step(1); record(false); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.25);
      if (snT >= 0) { if (snT > 9) return; snT += dt; rsh = 600 + 1500 * snT; shell.mesh.scale.setScalar(rsh); shell.u.uScale.value = rsh; shell.u.uGain.value = GK * 1.3 * Math.exp(-snT / 7); flash.material.uniforms.uK.value = (S.q === "hi" ? 0.55 : 1.6) * Math.exp(-snT / 0.7); cam(); S.V.wake(); return; }
      if (!play) return; const u0 = u, N = NK(); u = Math.min(u + dt * 0.42 * (+X.p.spd || 1), N - 1);
      if (Math.floor(u) > Math.floor(u0) || u >= N - 1) { const keep = u; u = Math.min(Math.floor(u0) + 1, N - 1); record(false); u = keep; }
      apply(false); cam(); const pg = Math.round(u / (N - 1) * 100); if (pg !== lastProg) { lastProg = pg; X.setParam("prog", pg); }
      if (u >= N - 1) { if (trk().end === "sn") { snT = 0; paint("sn"); star.show(false); ns.show(true); } finale(); }
    },
    read() { const s = st(u); return [["Нас", yrStr(s.age)], ["Үе шат", s.st], ["Температур T", fmt.num(Math.round(s.T / 10) * 10, 5), "K"], ["Гэрэлтэлт L", fmt.num(s.L, 3), "L☉"], ["Радиус R", fmt.num(s.R, 3), "R☉"], ["Радиус", fmt.num(s.R * RS_AU, 3), "а.н."]]; },
    busy: () => play || (snT >= 0 && snT < 9), snap: () => ({ u }), load(s) { if (Number.isFinite(s.u)) { u = clamp(s.u, 0, NK() - 1); apply(true); } },
  };
} };

/* ======================= m03 — Оддын амьдралын мөчлөг (түлш, наслалт, бодисын эргэлт) ======================= */
// Гол дарааллын наслалт: t = f·0.007·M·c² / L (0.7 % — H → He-ийн массын гажиг; f = 0.1 — цөмд шатах хэсэг; M < 0.35 M☉ бүрэн конвектив одонд f ≈ 1,
// Laughlin, Bodenheimer & Adams 1997). Цагаан одойн эцсийн масс: Kalirai нар 2008 (ApJ 676, 594) M_f = 0.109·M + 0.394 M☉. Оддын M, L — kit STARS.
const LIFE = ["sun", "proxima", "barnard", "epseri", "tauceti", "acen", "procyon", "altair", "sirius", "vega", "fomalhaut", "regulus", "achernar", "spica"];
const fate = (M) => (M < 0.45 ? { br: 0, k: "he", n: "гелийн цагаан одой", mf: M } : M < 8 ? { br: 0, k: "wd", n: "цагаан одой (C/O)", mf: Math.min(M, 0.109 * M + 0.394) } : M < 20 ? { br: 1, k: "ns", n: "суперновa → нейтрон од", mf: 1.4 } : { br: 1, k: "bh", n: "суперновa → хар нүх", mf: 0.3 * M });
const fuelF = (M) => (M < 0.35 ? 1 : 0.1);
const tMS = (s) => fuelF(s.M) * 0.007 * s.M * C.Msun * C.c * C.c / (s.L * C.Lsun) / C.YEAR;   // жил
MODES.m03 = { title: "Оддын амьдралын мөчлөг", scene: { unit: 0, sky: { mw: 0.45 }, sun: false, clock: { rate: 0, show: true }, bloom: 0.8, fly: { base: 20 } }, make(S, X) {
  const T = S.T, NN = S.lo ? 110 : 260;
  const P = { cloud: [0, -40, 0], proto: [0, -14, 0], ms: [0, 13, 0], rg: [-42, 31, 0], pn: [-76, 3, 0], wd: [-60, -33, 0], rsg: [38, 27, 0], snr: [78, 3, 0], ns: [62, -33, 0] }, RR = { cloud: 13, proto: 6, ms: 5.5, rg: 10.5, pn: 10, wd: 3, rsg: 14.5, snr: 12, ns: 3 };
  const NM = { cloud: "Молекулын үүл", proto: "Эх од", ms: "Гол дарааллын од", rg: "Улаан аварга", pn: "Гаригийн мананцар", wd: "Цагаан одой", rsg: "Улаан хэт аварга", snr: "Суперновагийн үлдэгдэл", ns: "Нейтрон од / хар нүх" };
  S.nebula({ type: "emission", r: 13, pos: P.cloud, n: NN, seed: 21, shape: [1.25, 0.7, 0.9] }); S.nebula({ type: "planetary", r: 8.5, pos: P.pn, n: NN, seed: 33, stars: 0 }); S.nebula({ type: "remnant", r: 11, pos: P.snr, n: S.lo ? 320 : 700, seed: 47, stars: 0, gain: 1.5 });
  for (const k of ["cloud", "pn", "snr"]) { S.target({ k, n: NM[k], pos: P[k], r: RR[k] }); S.mark(new T.Vector3(P[k][0], P[k][1] - RR[k] - 2.5, 0), NM[k], { color: "#cfe3ff" }); }
  const proto = S.star({ k: "proto", n: NM.proto, r: 2.2, pos: P.proto, temp: 3800, light: false, corona: { size: 2.6, k: 0.2 }, gain: 1 }); S.disk({ in: 3, out: 6.5, hot: "#ffd9a0", cool: "#8a3a14", gain: 0.8, tilt: 24, parent: proto });
  const ms = S.star({ k: "ms", n: NM.ms, r: 4, pos: P.ms, temp: 5772, light: false, corona: { size: 2.6, k: 0.22 }, gain: 1 });
  S.star({ k: "rg", n: NM.rg, r: 9, pos: P.rg, temp: 3600, light: false, corona: { size: 2, k: 0.1 }, gain: 0.64, spots: 0.6, gran: 4 });
  S.star({ k: "pnc", n: "", r: 0.35, pos: P.pn, temp: 40000, light: false, corona: false, nav: false, label: false });
  S.star({ k: "wd", n: NM.wd, r: 0.9, pos: P.wd, temp: 22000, light: false, corona: { size: 3, k: 0.25 }, spots: 0, gain: 1.1 });
  S.star({ k: "rsg", n: NM.rsg, r: 13, pos: P.rsg, temp: 3450, light: false, corona: { size: 1.9, k: 0.1 }, gain: 0.62, spots: 0.7, gran: 3 });
  const nsb = S.star({ k: "ns", n: NM.ns, r: 0.55, pos: P.ns, temp: 40000, light: false, corona: { size: 5, k: 0.3 }, spots: 0, gain: 1.2 });
  const ARR = {}, v3 = (a) => new T.Vector3(a[0], a[1], a[2]);
  const link = (a, b, c, ret) => { const A = v3(P[a]), Bv = v3(P[b]), d = Bv.clone().sub(A).normalize(); const ar = S.arrow(A.clone().addScaledVector(d, RR[a] + 1.5), Bv.clone().addScaledVector(d, -RR[b] - 1.5), { color: c, width: ret ? 0.28 : 0.4, head: 5, opacity: 0.8 }); ARR[a + ">" + b] = ar; return ar; };
  link("cloud", "proto", "#e2e8f0"); link("proto", "ms", "#e2e8f0"); link("ms", "rg", "#fca5a5"); link("rg", "pn", "#fca5a5"); link("pn", "wd", "#fca5a5"); link("pn", "cloud", "#5eead4", true);
  link("ms", "rsg", "#93c5fd"); link("rsg", "snr", "#93c5fd"); link("snr", "ns", "#93c5fd"); link("snr", "cloud", "#5eead4", true); link("ms", "wd", "#a3a3a3", true);
  S.mark(new T.Vector3(-41, -22, 0), "хий буцаж шинэ үүл болно", { color: "#5eead4" }); S.mark(new T.Vector3(43, -22, 0), "хүнд элементээр баяжсан хий", { color: "#5eead4" });
  S.mark(new T.Vector3(-62, 46, 0), "M < 8 M☉", { color: "#fca5a5" }); S.mark(new T.Vector3(38, 45.5, 0), "M > 8 M☉", { color: "#93c5fd" });
  const glow = S.glow([0, 0, 0], { size: 20, color: "#7df9ff", k: 0, fall: 2.0 }), mp = new T.Vector3(), mk = S.mark(() => mp, "", { color: "#9ff4ff" }); mk.show(false);
  let run = null, age = 0, fuel = 100, stage = "ms", pts = [], done = new Set(), nrun = 0;
  const cur = () => ST(X.p.star) || ST("sun");
  S.clock.text = () => (run ? "Нас: " + yrStr(age) : "Одоо сонгоод «Түлшийг шатаах» товчийг дар");
  function plan(s) {
    const f = fate(s.M), t = tMS(s), tl = [{ a: "cloud", b: "proto", d: 1.0, y: 3e5, n: "үүл шахагдаж байна" }, { a: "proto", b: "ms", d: 1.0, y: 3e7 * Math.pow(s.M, -2.5), n: "эх од агшиж халж байна" }, { a: "ms", b: "ms", d: 5, y: t, n: "гол дараалал: устөрөгч шатаж байна", burn: true }];
    if (f.k === "he") tl.push({ a: "ms", b: "wd", d: 1.6, y: t * 0.02, n: "гели асахгүй — шууд агшиж цагаан одой болно" });
    else if (f.br === 0) tl.push({ a: "ms", b: "rg", d: 1.2, y: t * 0.1, n: "улаан аварга: бүрхүүл тэлж байна" }, { a: "rg", b: "pn", d: 1.0, y: 2e4, n: "гадна давхаргаа хаяж байна" }, { a: "pn", b: "wd", d: 1.0, y: 1e4, n: "цөм нь цагаан одой боллоо" });
    else tl.push({ a: "ms", b: "rsg", d: 1.2, y: t * 0.1, n: "улаан хэт аварга" }, { a: "rsg", b: "snr", d: 0.9, y: 10, n: "цөм нурав — суперновa!" }, { a: "snr", b: "ns", d: 1.0, y: 1e3, n: f.k === "bh" ? "үлдэгдэл: хар нүх" : "үлдэгдэл: нейтрон од" });
    return { tl, f, t };
  }
  function show() {
    const s = cur(), pl = plan(s), f = pl.f; ms.setTemp(s.T); ms.u.uGain.value = sG(s.T); S.rename(ms, s.n + " (" + s.sp + ")"); nsb.setTemp(f.k === "bh" ? 1500 : 40000); S.rename(nsb, f.k === "bh" ? "Хар нүх" : f.br ? "Нейтрон од" : NM.ns);
    for (const k of Object.keys(ARR)) { const [a, b] = k.split(">"), on = pl.tl.some((q) => q.a === a && q.b === b) || (f.k !== "he" && a === (f.br ? "snr" : "pn") && b === "cloud"); ARR[k].mat.opacity = on ? 0.95 : 0.14; }
    const E = fuelF(s.M) * 0.007 * s.M * C.Msun * C.c * C.c;
    S.card("<h5>" + esc(s.n) + "</h5><table><tr><td>Масс</td><td>" + fmt.num(s.M, 4) + " M☉</td></tr><tr><td>Гэрэлтэлт</td><td>" + fmt.num(s.L, 4) + " L☉</td></tr><tr><td>Шатах түлш</td><td>" + (fuelF(s.M) * 100) + " % · " + fmt.sci(E, 3) + " Ж</td></tr><tr><td>Зарцуулалт</td><td>" + fmt.sci(s.L * C.Lsun, 3) + " Вт</td></tr><tr><td>Цөмийн H үлдэгдэл</td><td><b>" + fuel.toFixed(0) + " %</b></td></tr><tr><td>Төгсгөл</td><td>" + f.n + "</td></tr></table>"); S.V.wake();
  }
  function finish() {
    const s = cur(), pl = plan(s), f = pl.f, tm = pl.t * (1 + 0.012 * nz(LIFE.indexOf(s.k), 3)), back = Math.max(0, (s.M - f.mf) / s.M * 100);
    if (!done.has(s.k)) { done.add(s.k); X.row([s.n, s.sp, s.M, s.L, yrStr(pl.t), yrStr(tm), f.n, f.k === "he" ? "≈ 0" : back.toFixed(0)]); pts.push([lg(s.M), lg(tm)]); X.plot(0, +lg(s.M).toFixed(3), +lg(tm).toFixed(3)); X.step(2); }
    const fl = linfit(pts), sp = pts.length ? Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0])) : 0; if (done.has("spica") || [...done].some((k) => ST(k).M >= 8)) X.step(3);
    if (fl && pts.length >= 4 && sp > 0.6) { X.step(4); X.result("Масс их байх тусам од <b>богино</b> амьдарна: lg t – lg M графикийн налуу ≈ <b>" + fl.a.toFixed(1) + "</b>, өөрөөр хэлбэл t ∝ M<sup>" + fl.a.toFixed(1) + "</sup>. Хүнд од түлш ихтэй ч гэрэлтэлт нь L ∝ M<sup>3.5…4</sup>-ээр өсдөг тул түүнийгээ хэдхэн сая жилд шатаана; улаан одой харин их наяд жил гэрэлтэнэ. Амьдралынхаа төгсгөлд Нар шиг од массынхаа ≈ 40–50 %-ийг гаригийн мананцраар, хүнд од 85–90 %-ийг суперновагаар од хоорондын орчинд буцаана — тэр хийнээс дараагийн үеийн од, гариг (мөн бидний биеийн C, O, Fe) бүрэлддэг. Энэ бол <b>оддын амьдралын мөчлөг</b>."); }
  }
  return {
    goal: "Од яагаад мөнхийн биш вэ? Бодит оддын <b>масс (түлш)</b> ба <b>гэрэлтэлт (зарцуулалт)</b>-аас гол дарааллын наслалтыг хэмжиж, масстай нь холбоно. Од үүлнээс төрж, эцэстээ бодисынхоо ихэнхийг буцаан үүл болгодог <b>мөчлөгийг</b> хоёр салаагаар (бага ба их масс) дагаж ажиглана.",
    kit: ["Амьдралын мөчлөгийн 3D зураглал: үүл → эх од → гол дараалал → аварга → мананцар → үлдэгдэл (дундуур нь нисэж болно)", "Бодит 14 од (масс, гэрэлтэлт нь каталогоос)", "Түлшний хэмжүүр: цөмийн устөрөгчийн үлдэгдэл, %", "Цаг хэмжигч (жилээр)"],
    theory: "Гол дарааллын од устөрөгчийг гели болгож, массын <b>0.7 %</b>-ийг энерги болгоно (E = Δm·c²). Нар шиг одод нийт массын ≈ 10 % (цөм) л шатна:<br><b>t = 0.1 · 0.007 · M·c² / L</b>. Нар: 0.0007 × 1.99×10³⁰ кг × (3×10⁸ м/с)² / 3.83×10²⁶ Вт ≈ 3.3×10¹⁷ с ≈ <b>10 тэрбум жил</b>.<br>Гол дараалалд L ∝ M<sup>3.5</sup> орчим тул <b>t ∝ M / L ∝ M<sup>−2.5</sup></b>.<br>M < 0.35 M☉ улаан одой бүхэлдээ холилддог (конвектив) тул түлшээ бараг 100 % ашиглана.<br><b>Төгсгөл:</b> M < 8 M☉ → улаан аварга → гаригийн мананцар + цагаан одой, M<sub>f</sub> = 0.109·M + 0.394 M☉; M > 8 M☉ → суперновa → нейтрон од (≈ 1.4 M☉) эсвэл хар нүх. Зөрүү масс нь од хоорондын хийд буцна.",
    safety: "Үе шатуудын хэмжээ, хоорондын зай бодит масштаб биш (зураглал). Гэрэлтэлтийг гол дарааллын туршид тогтмол гэж үзсэн (бодитоор ≈ 2 дахин өснө), тиймээс наслалт ойролцоо үнэлгээ. Гол дараалал 5 секунд, бусад үе шат ≈ 1 секундэд гүйнэ — бодит хугацааг цагаас унш. Процион, Регул аль хэдийн гол дарааллаас гарч эхэлсэн од.",
    steps: ["Одоо сонго. Карт дээр түлш (Ж) ба зарцуулалт (Вт)-ыг харж, наслалтыг урьдчилан таамагла.", "«Түлшийг шатаах» товчийг дарж од мөчлөгөөр хэрхэн явахыг ажигла; цөмийн устөрөгч 0 % болох хугацаа хэмжигдэнэ.", "Хүснэгтэд бүртгэгдсэн наслалтыг онолын утгатай харьцуул.", "Спика (11 M☉)-г туршиж их масстай одны салааг (суперновa) хар.", "Өөр өөр масстай 4-өөс доошгүй одыг хэмжиж lg t – lg M графикийн налууг тайлбарла."],
    params: [{ k: "star", n: "Од", opts: LIFE.map((k) => [k, ST(k).n + " — " + ST(k).sp + ", " + ST(k).M + " M☉"]), v: "sun" }, { k: "spd", n: "Гүйлгэх хурд", opts: SPEEDS, v: 1 }],
    actions: [{ k: "go", n: "Түлшийг шатаах", pri: true, icon: "zap" }, { k: "home", n: "Мөчлөгийг бүтнээр харах", icon: "eye" }],
    chart: { x: "lg (M / M☉)", y: "lg t (жил)", type: "scatter", fit: true, series: [{ n: "Гол дарааллын наслалт", c: "#e11d48" }] },
    cols: ["Од", "Анги", "M, M☉", "L, L☉", "t онол", "t хэмжсэн", "Төгсгөл", "Буцах масс, %"],
    reset() { run = null; age = 0; fuel = 100; pts = []; done = new Set(); glow.material.uniforms.uK.value = 0; mk.show(false); show(); S.frame({ center: [6, 7, 0], w: 205, h: 118, dir: [0, 0.06, 1] }, 0); },
    onParam(k) { if (k === "spd") return; run = null; age = 0; fuel = 100; glow.material.uniforms.uK.value = 0; mk.show(false); show(); X.step(0); },
    onAction(k) { if (k === "home") { S.frame({ center: [6, 7, 0], w: 205, h: 118, dir: [0, 0.06, 1] }, 1); return; } if (run) return; const pl = plan(cur()); run = { i: 0, t: 0, pl, lastF: -1 }; age = 0; fuel = 100; nrun++; mk.show(true); X.step(1); },
    tick(dt) {
      if (!run) return; let rem = Math.min(dt, 0.25) * (+X.p.spd || 1); const tl = run.pl.tl;
      while (rem > 0 && run) { const q = tl[run.i], h = Math.min(rem, q.d - run.t); run.t += h; rem -= h; age += q.y * h / q.d; if (q.burn) fuel = Math.max(0, 100 * (1 - run.t / q.d));
        if (run.t >= q.d - 1e-9) { run.i++; run.t = 0; if (run.i >= tl.length) { const last = q; mp.set(P[last.b][0], P[last.b][1] - RR[last.b] - 7, 0); mk.set(cur().n + ": " + last.n + " · " + yrStr(age)); glow.position.set(P[last.b][0], P[last.b][1], 0); run = null; finish(); show(); return; } } }
      const q = tl[run.i], f = q.d ? run.t / q.d : 1, a = P[q.a], b = P[q.b], e = f * f * (3 - 2 * f), x = lerp(a[0], b[0], e), y = lerp(a[1], b[1], e);
      glow.position.set(x, y, 0); glow.material.uniforms.uK.value = S.q === "hi" ? 0.35 : 0.8; glow.material.uniforms.uSize.value = lerp(RR[q.a], RR[q.b], e) * 2.4; mp.set(x, y + lerp(RR[q.a], RR[q.b], e) + 4, 0); stage = q.n;
      const ff = Math.round(fuel); if (ff !== run.lastF || q.n !== run.lastN) { run.lastF = ff; run.lastN = q.n; mk.set(cur().n + ": " + q.n + (q.burn ? " — H " + ff + " %" : "")); if (q.burn) show(); } S.V.wake();
    },
    read() { const s = cur(), f = fate(s.M); return [["Од", s.n], ["Масс", fmt.num(s.M, 4), "M☉"], ["Гэрэлтэлт", fmt.num(s.L, 4), "L☉"], ["Наслалт (онол)", yrStr(tMS(s))], ["Цөмийн устөрөгч", fuel.toFixed(0), "%"], ["Үе шат", run ? stage : f.n]]; },
    busy: () => !!run, snap: () => ({}), load() {},
  };
} };

/* ======================= m04 — Оддын өнгө ба температур (B, V шүүлтүүрийн фотометр) ======================= */
// B−V — Yale Bright Star Catalogue (BSC5, Hoffleit & Warren 1991); V, T — kit STARS.
// T(B−V) — стандарт калибровкийн хүснэгтийн lg T-ийн шугаман интерполяц: B − V ≤ 0.82 — гол дарааллын одод (Pecaut & Mamajek 2013, ApJS 208, 9, 5-р хүснэгт),
// B − V ≥ 1.00 — аварга одод (Flower 1996, ApJ 469, 355; энэ жагсаалтын улаан одод бүгд аварга). Утгуудыг тоймлон авсан — ойролцоо.
// (Өмнө нь хэрэглэсэн Ballesteros 2012-ын хар биеийн томьёо халуун одонд тохирдоггүй: Спика 14 500 K гарч байсан.)
const BVT = [[-0.33, 42000], [-0.32, 33300], [-0.31, 31400], [-0.28, 26000], [-0.22, 20600], [-0.18, 17000], [-0.16, 15700], [-0.11, 12500], [-0.07, 10700], [0.00, 9700], [0.07, 8840], [0.16, 8080], [0.29, 7220], [0.37, 6810], [0.44, 6510],
  [0.53, 6170], [0.59, 5920], [0.65, 5770], [0.68, 5660], [0.74, 5490], [0.82, 5280], [1.00, 4840], [1.16, 4500], [1.23, 4400], [1.50, 3980], [1.54, 3900], [1.60, 3780], [1.70, 3650], [1.85, 3450], [2.00, 3250]];
const bvT = (bv) => { const n = BVT.length; if (bv <= BVT[0][0]) return BVT[0][1]; if (bv >= BVT[n - 1][0]) return BVT[n - 1][1]; let i = 1; while (BVT[i][0] < bv) i++; const a = BVT[i - 1], b = BVT[i], f = (bv - a[0]) / (b[0] - a[0]); return Math.pow(10, lerp(lg(a[1]), lg(b[1]), f)); };
const BVS = [["spica", -0.23], ["achernar", -0.16], ["regulus", -0.11], ["rigel", -0.03], ["vega", 0.00], ["sirius", 0.00], ["altair", 0.22], ["procyon", 0.42], ["acen", 0.71], ["capella", 0.80], ["pollux", 1.00], ["arcturus", 1.23], ["aldebaran", 1.54], ["betelgeuse", 1.85]];
const N0 = 2000, SKY = 40;   // фотометр: m = 0 одноос 2 000 тоолол/с; тэнгэрийн дэвсгэр 40 тоолол/с
MODES.m04 = { title: "Оддын өнгө ба температур", scene: { unit: 0, sky: { mw: 0.5 }, sun: false, bloom: 0.8, fly: { base: 20 } }, make(S, X) {
  const T = S.T, objs = BVS.map(([k, bv], i) => { const s = ST(k), pos = i < 7 ? [(i - 3) * 30, -10, 0] : [(i - 10) * 30, -42, 0]; const b = S.star({ k, n: s.n, r: 9, pos, temp: s.T, light: false, gain: sG(s.T), spots: 0.25, corona: false, seed: i * 3.1 + 1 }); return { k, bv, s, i, pos, b, gl: halo(S, b, { size: 26, color: "#ffffff", k: S.q === "hi" ? 0.22 : 0.4, fall: 2.6 }) }; });
  const ring = S.circle(11.8, { normal: [0, 0, 1], color: "#7df9ff", opacity: 0.95, n: 96 }), mp = new T.Vector3(), mk = S.mark(() => mp, "", { color: "#9ff4ff" });
  let meas = {}, expo = null, nm = 0, done = new Set(), np = 0;
  const cur = () => objs.find((o) => o.k === X.p.star) || objs[0];
  function tint() { const f = X.p.filt; for (const o of objs) { const c = SP.tempRGB(o.s.T); let r = c[0], g = c[1], b = c[2]; if (f === "B") { const k = clamp(Math.pow(10, -0.4 * o.bv), 0.12, 1.3); r = 0.22 * k; g = 0.42 * k; b = 1.0 * k; } else if (f === "V") { r = 0.5; g = 1.0; b = 0.3; }
    o.b.u.uCol.value.setRGB(r, g, b); o.b.glint.material.uniforms.uCol.value.setRGB(r, g, b); o.gl.material.uniforms.uCol.value.setRGB(r, g, b); } S.V.wake(); }
  function card() {
    const o = cur(), s = o.s, m = meas[o.k] || {}, W = 226, H = 120, c = cardCv(S, "<h5>" + esc(s.n) + "</h5><table><tr><td>N<sub>B</sub></td><td>" + (m.B ? fmt.num(m.B, 5) + " ± " + fmt.num(m.sB, 2) : "—") + "</td></tr><tr><td>N<sub>V</sub></td><td>" + (m.V ? fmt.num(m.V, 5) + " ± " + fmt.num(m.sV, 2) : "—") + "</td></tr><tr><td>B − V</td><td><b>" + (m.bv != null ? sgn(m.bv, 2) + " ± " + m.sbv.toFixed(2) : "—") + "</b></td></tr><tr><td>T (B − V)</td><td><b>" + (m.T ? fmt.num(m.T, 3) + " K" : "—") + "</b></td></tr></table><small>Хар биеийн спектр (каталогийн T = " + fmt.num(s.T, 4) + " K), B ба V шүүлтүүрийн зурвас:</small>", W, H);
    const x0 = 6, pw = W - 12, y0 = H - 16, ph = H - 24, wa = 100, wb = 1300, px = (w) => x0 + (w - wa) / (wb - wa) * pw; c.fillStyle = "#0a1120"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < pw; i++) { const w = wa + (wb - wa) * i / pw; if (w > 380 && w < 780) { c.fillStyle = cssRGB(wlRGB(w), 0.55); c.fillRect(x0 + i, y0, 1.2, 4); } }
    c.fillStyle = "rgba(96,165,250,.3)"; c.fillRect(px(390), 4, px(490) - px(390), y0 - 4); c.fillStyle = "rgba(163,230,53,.25)"; c.fillRect(px(500), 4, px(600) - px(500), y0 - 4);
    let mx = 0; for (let w = wa; w <= wb; w += 5) mx = Math.max(mx, planck(w, s.T)); c.strokeStyle = cssT(s.T); c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= pw; i += 2) { const w = wa + (wb - wa) * i / pw, y = y0 - planck(w, s.T) / mx * ph; if (i) c.lineTo(x0 + i, y); else c.moveTo(x0 + i, y); } c.stroke();
    const wp = 2.898e6 / s.T; c.font = "9px Manrope, system-ui, sans-serif"; c.fillStyle = "#e2e8f0"; c.textAlign = "center"; c.fillText("B", px(440), 13); c.fillText("V", px(550), 13); c.textAlign = wp > 900 ? "right" : "left"; c.fillText("λmax = " + Math.round(wp) + " нм", clamp(px(wp), x0, x0 + pw) + (wp > 900 ? -4 : 4), 26);
    c.strokeStyle = "rgba(226,232,240,.6)"; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(clamp(px(wp), x0, x0 + pw), 16); c.lineTo(clamp(px(wp), x0, x0 + pw), y0); c.stroke(); c.setLineDash([]); c.fillStyle = "#94a3b8"; c.textAlign = "left"; c.fillText("100", x0, H - 3); c.textAlign = "right"; c.fillText("1300 нм", x0 + pw, H - 3);
  }
  function sel(fly) { const o = cur(); ring.position.set(o.pos[0], o.pos[1], o.pos[2]); mp.set(o.pos[0], o.pos[1] - 14.5, o.pos[2]); mk.set("Фотометрийн нүх: " + o.s.n); card(); if (fly) S.goto(o.b, { dist: 7, dir: [0.1, 0.12, 1], sec: 1.2 }); S.V.wake(); }
  function take(f) {
    const o = cur(), t = +X.p.exp, mag = o.s.V + (f === "B" ? o.bv : 0), N = N0 * t * Math.pow(10, -0.4 * mag), sg = Math.sqrt(N + SKY * t); nm++;
    const g = (hash(nm * 3.7 + o.i) + hash(nm * 9.1 + o.i * 2.3) + hash(nm * 5.3 + 7) - 1.5) * 2, m = meas[o.k] || (meas[o.k] = {}); m[f] = Math.max(1, Math.round(N + sg * g)); m["s" + f] = sg; m["t" + f] = t;
    if (m.B && m.V) { m.bv = -2.5 * lg((m.B / m.tB) / (m.V / m.tV)); m.sbv = 1.086 * Math.hypot(m.sB / m.B, m.sV / m.V); m.T = bvT(m.bv);
      X.row([o.s.n, m.tB === m.tV ? m.tB : m.tB + " / " + m.tV, m.B, m.V, sgn(m.bv, 2) + " ± " + m.sbv.toFixed(2), Math.round(m.T / 10) * 10, Math.round(2.898e6 / m.T), o.s.T, sgn((m.T - o.s.T) / o.s.T * 100, 1) + " %"]); X.plot(0, +m.bv.toFixed(3), +(m.T / 1000).toFixed(2)); np++; done.add(o.k); X.step(2);
      if (done.size >= 3) X.step(3); if (done.size >= 5) { X.step(4); X.result("Одны өнгө бол <b>термометр</b>: B − V бага (сөрөг) бол од хөх, халуун (Спика ≈ 25 000 K); их бол улаан, хүйтэн (Бетельгейзе ≈ 3 500 K). Хоёр шүүлтүүрийн тооллын харьцаа л хангалттай — зай, одны хэмжээ мэдэх шаардлагагүй. Виний хуулиар λ<sub>max</sub> = 2.898×10⁶ нм·K / T: Нар шиг од ногоон-шарт (≈ 500 нм), улаан аварга нил улаанд (≈ 800 нм), халуун B од хэт ягаанд (≈ 120 нм) хамгийн их цацруулна. Хуримтлуулах хугацааг уртасгахад тооллын шуугиан (√N) багасаж B − V нарийсна. Холын улаан аваргуудын B − V од хоорондын тоосонд бага зэрэг улайсан байдаг. Маш халуун одод (B − V < −0.2) хоёр шүүлтүүр хоёулаа спектрийн оргилоос хол улаан талд ордог тул өнгө температурт мэдрэмж муутай: Спикагийн B − V = −0.23 нь ≈ 21 000–22 000 K-т харгалзана (спектрээр тодорхойлсон гол одных нь T ≈ 25 300 K; хос од) — ийм оддод хэт ягаан U шүүлтүүр эсвэл спектрийн шугам хэрэгтэй."); } }
    card();
  }
  S.nav.onSelect = (b) => { const o = b && objs.find((q) => q.b === b); if (o && X.p.star !== o.k) { X.setParam("star", o.k); sel(false); X.step(0); } };
  return {
    goal: "Оддын өнгө яагаад өөр өөр вэ? Бодит 14 одыг <b>B (хөх)</b> ба <b>V (ногоон-шар)</b> шүүлтүүрээр фотометрээр хэмжиж, <b>өнгөний үзүүлэлт B − V</b>-ээс гадаргын температурыг тодорхойлон Виний хуультай холбоно.",
    kit: ["Температураар эрэмбэлсэн бодит 14 од: дээд эгнээ — халуун, доод эгнээ — хүйтэн (өнгө нь хар биеийн өнгө; хэмжээ, зай нь загвар)", "Фотометр (фотон тоологч) ба B (440 нм), V (550 нм) шүүлтүүр", "Хуримтлуулах хугацааны тохируулга", "Хар биеийн спектрийн муруй (карт)"],
    theory: "Од бараг <b>хар бие</b> шиг цацруулна: халуун байх тусам спектрийн оргил богино долгион руу шилжинэ — <b>Виний хууль λ<sub>max</sub> = 2.898×10⁶ нм·K / T</b>.<br>Одон орон судлаачид хоёр шүүлтүүрээр хэмжсэн хэмжээний зөрүүг <b>өнгөний үзүүлэлт</b> гэнэ: <b>B − V = −2.5·lg(N<sub>B</sub> / N<sub>V</sub>)</b> (тэг цэг: Вега, B − V = 0).<br>Температурыг <b>стандарт оддоор шалгасан B − V → T хүснэгтээс</b> (график дээрх саарал муруй) интерполяцаар олно: B − V = −0.28 → 26 000 K, 0.00 → 9 700 K, 0.65 → 5 770 K (Нар), 1.00 → 4 840 K, 1.54 → 3 900 K.<br>Тооллын санамсаргүй алдаа σ = √N тул харьцангуй алдаа 1/√N: удаан хуримтлуулах тусам нарийн.",
    safety: "Оддыг эгнүүлж, ижил хэмжээтэй харуулсан нь загвар (бодит хэмжээг «Оддын радиус» лабораторид үзнэ). Шүүлтүүрээр харахад одны тод байдлыг B − V-ийн дагуу харьцангуйгаар будсан. Од хоорондын тоосны улайлт, агаар мандлын шингээлтийг засаагүй — Бетельгейзе, Ригель зэрэг холын оддын T бага зэрэг зөрнө. Калибровкийн хүснэгт: халуун тал нь гол дарааллын одод (Pecaut & Mamajek 2013), улаан тал нь аварга одод (Flower 1996) — ойролцоо. 20 000 K-ээс халуун одонд муруй маш эгц: B − V-ийн 0.02 маг алдаа ≈ 2 000 K болно (Спика).",
    steps: ["Одоо сонго (жагсаалтаас эсвэл од дээр дарж). Картын муруйгаас спектрийн оргил B, V зурвасын аль талд байгааг хар.", "«B шүүлтүүрээр хэмжих», дараа нь «V шүүлтүүрээр хэмжих» товчийг дар: тоолол N_B, N_V гарна.", "B − V ба температур хүснэгтэд бүртгэгдэнэ — каталогийн T-тэй харьцуул.", "Хөх, цагаан, шар, улаан өнгийн 5-аас доошгүй одыг хэмжиж T – (B − V) графикийг гарга.", "Хуримтлуулах хугацааг 1 с ба 60 с болгож нэг одыг давтан хэмжээд алдаа хэрхэн өөрчлөгдөхийг харьцуул."],
    params: [{ k: "star", n: "Од", opts: BVS.map(([k]) => [k, ST(k).n]), v: "spica" }, { k: "filt", n: "Шүүлтүүр (харах)", opts: [["none", "Шүүлтүүргүй"], ["B", "B — хөх, 440 нм"], ["V", "V — ногоон-шар, 550 нм"]], v: "none" }, { k: "exp", n: "Хуримтлуулах хугацаа", u: "с", min: 1, max: 60, step: 1, v: 10 }],
    actions: [{ k: "mb", n: "B шүүлтүүрээр хэмжих", pri: true, icon: "plus" }, { k: "mv", n: "V шүүлтүүрээр хэмжих", pri: true, icon: "plus" }, { k: "home", n: "Эгнээг бүтнээр харах", icon: "eye" }],
    chart: { x: "B − V", y: "T, мянган K", type: "scatter", series: [{ n: "Хэмжсэн", c: "#e11d48" }, { n: "Калибровк", c: "#94a3b8", type: "line" }] },
    cols: ["Од", "t, с", "N_B", "N_V", "B − V", "T (B − V), K", "λmax, нм", "T каталог, K", "Зөрүү"],
    reset() { meas = {}; expo = null; nm = 0; np = 0; done = new Set(); tint(); sel(false); const cv = []; for (let b = -0.3; b <= 1.95; b += 0.05) cv.push([+b.toFixed(2), +(bvT(b) / 1000).toFixed(2)]); X.plotSet(1, cv); S.frame({ center: [0, 2, 0], w: 236, h: 120, dir: [0, 0.04, 1] }, 0); },
    onParam(k) { if (k === "star") { sel(true); X.step(0); } else if (k === "filt") tint(); },
    onAction(k) { if (k === "home") { S.frame({ center: [0, 2, 0], w: 236, h: 120, dir: [0, 0.04, 1] }, 1); return; } if (expo) return; const f = k === "mb" ? "B" : "V"; X.setParam("filt", f); tint(); expo = { f, t: 0 }; X.step(1); },
    tick(dt) { if (!expo) return; expo.t += dt; if (expo.t >= 0.7) { const f = expo.f; expo = null; take(f); } },
    read() { const o = cur(), m = meas[o.k] || {}; return [["Од", o.s.n], ["Харагдах хэмжээ V", o.s.V.toFixed(2), "маг"], ["N_B", m.B ? fmt.num(m.B, 6) : expo && expo.f === "B" ? "хуримтлуулж байна…" : "—"], ["N_V", m.V ? fmt.num(m.V, 6) : expo && expo.f === "V" ? "хуримтлуулж байна…" : "—"], ["B − V", m.bv != null ? sgn(m.bv, 2) : "—", "маг"], ["Температур", m.T ? fmt.num(Math.round(m.T / 10) * 10, 5) : "—", "K"]]; },
    busy: () => !!expo, snap: () => ({}), load() {},
  };
} };

/* ======================= m05 — Оддын гэрэлтэлт (ойрын оддын 3D зураглал, урвуу квадратын хууль) ======================= */
// Оддын байрлал: J2000 экваторын координат [α°, δ°] (SIMBAD / Hipparcos) × kit STARS-ийн зай (г.ж.). M_V = V − 5·lg(d / 10 пк); Нарны M_V = 4.83.
const NBR = { sun: [0, 0], sirius: [101.287, -16.716], canopus: [95.988, -52.696], acen: [219.902, -60.834], arcturus: [213.915, 19.182], vega: [279.235, 38.784], capella: [79.172, 45.998], rigel: [78.634, -8.202], procyon: [114.825, 5.225],
  achernar: [24.429, -57.237], betelgeuse: [88.793, 7.407], altair: [297.696, 8.868], aldebaran: [68.980, 16.509], antares: [247.352, -26.432], spica: [201.298, -11.161], pollux: [116.329, 28.026], fomalhaut: [344.413, -29.622], deneb: [310.358, 45.280],
  regulus: [152.093, 11.967], polaris: [37.954, 89.264], tauceti: [26.017, -15.937], epseri: [53.233, -9.458], proxima: [217.429, -62.679], barnard: [269.452, 4.693], siriusb: [101.287, -16.716], trappist1: [346.622, -5.041], vycma: [110.743, -25.767] };
const NBOPT = [ST("sirius"), ...STARS.filter((s) => NBR[s.k] && s.k !== "sirius")].map((s) => [s.k, s.n]);
MODES.m05 = { title: "Оддын гэрэлтэлт", scene: { unit: C.LY, sky: { mw: 0.55, stars: false }, sun: false, bloom: 1.0, fov: 58, fly: { base: 2 } }, make(S, X) {
  const T = S.T, RSL = C.Rsun / C.LY, objs = [], HOME = [-18.5, -4.7, -14.5];
  for (const s of STARS) { const rd = NBR[s.k]; if (!rd) continue; const d = s.k === "sun" ? 0 : s.d, dir = SP.eq2three(rd[0] * D2R, rd[1] * D2R), pos = [dir[0] * d, dir[1] * d, dir[2] * d]; if (s.k === "siriusb") pos[1] += 3.2e-4;
    const b = S.star({ k: s.k, n: s.n, r: s.R * RSL, pos, temp: s.T, light: false, corona: false, spots: 0.25, gain: 1.0, prio: s.k === "siriusb" ? 1 : s.d < 30 ? 9 : 6 }), gu = softGlint(S, b);
    objs.push({ s, b, gu, s0: gu.uS.value, d, dir, MV: s.k === "sun" ? 4.83 : s.V - 5 * lg(s.d / LY_PC / 10) }); }
  const ray = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7df9ff", opacity: 0.45 }), mp = new T.Vector3(), mk = S.mark(() => mp, "", { color: "#9ff4ff" });
  let pts = [], seen = new Set(), nm = 0;
  const cur = () => objs.find((o) => o.s.k === X.p.star) || objs[1];
  const dCam = (o) => Math.max(o.b.dist, o.b.r * 1.0001), magAt = (o, d) => o.MV + 5 * lg(d / LY_PC / 10), fluxAt = (o, d) => o.s.L * C.Lsun / (4 * Math.PI * Math.pow(d * C.LY, 2));
  S.onRender(() => { for (const o of objs) { const m = magAt(o, dCam(o)); o.gu.uS.value = o.s0 * clamp(Math.pow(10, -0.14 * (m - 1)), 0.3, 3); o.gu.uK.value = clamp(1.3 * Math.pow(10, -0.1 * (m - 1)), 0.3, 1.8); } });
  function sel() {
    const o = cur(), s = o.s, p = o.b.pos; setLine(ray, [[0, 0, 0], [p.x, p.y, p.z]]); mp.set(p.x * 0.62, p.y * 0.62, p.z * 0.62); mk.set(s.k === "sun" ? "" : "Нар → " + s.n + ": " + fmt.num(o.d, 4) + " г.ж."); mk.show(s.k !== "sun");
    S.card("<h5>" + esc(s.n) + "</h5><table><tr><td>Спектрийн анги</td><td>" + esc(s.sp) + "</td></tr><tr><td>Температур</td><td>" + fmt.num(s.T, 4) + " K</td></tr>" + (s.k === "sun" ? "" : "<tr><td>Жилийн параллакс</td><td>" + fmt.num(1 / (o.d / LY_PC), 4) + "″</td></tr><tr><td>Зай d = 1/p</td><td>" + fmt.num(o.d / LY_PC, 4) + " пк = " + fmt.num(o.d, 4) + " г.ж.</td></tr><tr><td>Дэлхийгээс харагдах V</td><td>" + s.V.toFixed(2) + "</td></tr>") + "</table><small>Камераа хөдөлгөхөд фотометрийн заалт (m, F) өөрчлөгдөнө. Гэрэлтэлт L = 4πd²·F өөрчлөгдөх үү?</small>"); S.V.wake();
  }
  function measure() {
    const o = cur(), d = dCam(o), key = o.s.k + ":" + Math.round(lg(d) * 40); if (seen.has(key)) { X.note("Энэ зайнаас хэмжсэн. Камераа ойртуулж эсвэл холдуулаад дахин хэмж."); return; } seen.add(key); nm++;
    const F = fluxAt(o, d) * (1 + 0.012 * nz(nm, 5)), m = magAt(o, d) + 0.01 * nz(nm, 9), Lm = 4 * Math.PI * Math.pow(d * C.LY, 2) * F / C.Lsun;
    X.row([o.s.n, +d.toPrecision(4), +(d / LY_PC).toPrecision(4), m.toFixed(2), fmt.sci(F, 3), +Lm.toPrecision(3), (m - 5 * lg(d / LY_PC / 10)).toFixed(2)]); pts.push([lg(d), lg(F)]); X.plot(0, +lg(d).toFixed(3), +lg(F).toFixed(3)); X.step(1);
    const f = linfit(pts), sp = Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0])); if (pts.length >= 2) X.step(2); if (X.rows && new Set(X.rows.map((r) => r[0])).size >= 3) X.step(4);
    if (f && pts.length >= 3 && sp >= 0.4) { X.step(3); X.result("Нэг одыг өөр өөр зайнаас хэмжихэд урсгал <b>F ∝ d<sup>" + f.a.toFixed(2) + "</sup></b> — <b>урвуу квадратын хууль</b> (F = L / 4πd²): 2 дахин холдоход 4 дахин бүдгэрч, харагдах хэмжээ 1.5-аар өснө. Харин 4πd²·F үржвэр — <b>гэрэлтэлт L</b> — хаанаас ч хэмжсэн ижил: энэ бол одны өөрийнх нь шинж. Тиймээс тэнгэрт тод харагдах од (Сириус, m = −1.46) жинхэнэдээ хүчтэй гэсэн үг биш: Ригель 5 000 дахин илүү гэрэлтэлттэй ч 100 дахин хол. Оддыг шударга харьцуулахын тулд бүгдийг 10 пк зайд «тавьж» <b>үнэмлэхүй хэмжээ M</b>-ээр жишдэг: Нар M = +4.83, Сириус +1.4, Ригель ≈ −7."); }
  }
  S.nav.onSelect = (b) => { const o = b && objs.find((q) => q.b === b); if (o && X.p.star !== o.s.k) { X.setParam("star", o.s.k); park(); sel(); } };
  /* Өмнөх одны цэгүүд саарал цуваанд үлдэнэ (хүснэгттэй адил хуримтлагдана); тохируулга (fit) зөвхөн сонгосон одных. */
  function park() { for (const p of pts) X.plot(1, +p[0].toFixed(3), +p[1].toFixed(3)); pts = []; X.plotSet(0, []); }
  const home = (sec) => S.view({ pos: HOME, target: [0, 0, 0] }, sec);
  return {
    goal: "Тэнгэрт тод харагдах од үнэхээр хүчтэй юу, эсвэл зүгээр л ойрхон уу? Нарны орчмын бодит оддын 3D зураглал дундуур нисэж, фотометрээр <b>гэрлийн урсгал F</b> ба <b>харагдах хэмжээ m</b>-ийг өөр өөр зайнаас хэмжин <b>урвуу квадратын хуулийг</b> шалгаж, одны жинхэнэ <b>гэрэлтэлт L</b>, <b>үнэмлэхүй хэмжээ M</b>-ийг тодорхойлно.",
    kit: ["Нарны орчмын 27 одны 3D зураглал (бодит чиглэл, зай; 1 нэгж = 1 гэрлийн жил)", "Фотометр: камерын байрлал дахь урсгал F (Вт/м²) ба харагдах хэмжээ m", "Параллаксын каталог (зай d = 1/p)", "Зай хэмжигч (HUD)"],
    theory: "Од бүх чиглэлд L (Вт) чадал цацруулна. d зайд энэ чадал 4πd² талбайтай бөмбөрцөгт тарна:<br><b>F = L / (4πd²)</b> — урвуу квадратын хууль. Эндээс <b>L = 4πd²·F</b>.<br>Харагдах хэмжээ: m = −2.5·lg F + тогтмол (5 хэмжээний зөрүү = 100 дахин). Үнэмлэхүй хэмжээ — 10 пк зайнаас харагдах хэмжээ:<br><b>M = m − 5·lg(d / 10 пк)</b>.<br>Зайг параллаксаар олно: d (пк) = 1 / p (″). Жишээ: Сириус p = 0.379″ → d = 2.64 пк = 8.6 г.ж.; m = −1.46 → M = +1.43 → L ≈ 25 L☉.<br>1 пк = 3.26 г.ж. = 206 265 а.н.; Нарны гэрэлтэлт L☉ = 3.828×10²⁶ Вт.",
    safety: "Оддын хэмжээ бодит масштабтай тул холоос цэг (гялбаа) болж харагдана; гялбааны тод байдлыг камераас харагдах хэмжээгээр тооцсон. F — бүх долгионы (болометр) урсгал, m — харагдах гэрлийн V хэмжээ тул маш халуун, маш хүйтэн одонд хоёрын тохирол ойролцоо. Арын дэвсгэрт зөвхөн Сүүн замыг үлдээсэн (каталогийн бусад одыг хассан).",
    steps: ["Жагсаалтаас од сонго (эсвэл шошгон дээр нь дар). «Нарнаас харах» товчоор Дэлхийгээс харагдах байдлыг үз.", "«Хэмжих» товчоор тухайн зайн m, F-ийг бүртгэ.", "«10 пк зайнаас харах» руу шилжиж дахин хэмж: m одоо үнэмлэхүй хэмжээ M-тэй тэнцэнэ.", "Чөлөөт нислэгээр (W A S D) ойртож холдон 3-аас доошгүй зайнаас хэмжиж lg F – lg d графикийн налууг ол.", "Өөр 2–3 одыг хэмжиж гэрэлтэлтийг нь харьцуул: хамгийн тод харагдах нь хамгийн хүчтэй юу?"],
    params: [{ k: "star", n: "Хэмжих од", opts: NBOPT, v: "sirius" }],
    actions: [{ k: "rec", n: "Хэмжих", pri: true, icon: "plus" }, { k: "earth", n: "Нарнаас харах", icon: "eye" }, { k: "tenpc", n: "10 пк зайнаас харах", icon: "arrow" }, { k: "home", n: "Ойр орчмыг харах", icon: "reset" }],
    chart: { x: "lg d (г.ж.)", y: "lg F (Вт/м²)", type: "scatter", fit: true, series: [{ n: "Сонгосон од", c: "#e11d48" }, { n: "Өмнөх одод", c: "#94a3b8" }] },
    cols: ["Од", "d, г.ж.", "d, пк", "m", "F, Вт/м²", "L = 4πd²F, L☉", "M"],
    reset() { pts = []; seen = new Set(); nm = 0; sel(); home(0); },
    onParam(k) { if (k === "star") { park(); sel(); X.step(0); } },
    onAction(k) {
      const o = cur(), p = o.b.pos;
      if (k === "rec") measure(); else if (k === "home") home(1.2);
      else if (k === "earth") { if (o.s.k === "sun") S.goto(o.b, { dist: 215 }); else S.view({ focus: "sun", pos: [o.dir[0] * 1.6e-5, o.dir[1] * 1.6e-5, o.dir[2] * 1.6e-5], target: [p.x, p.y, p.z] }, 1.4, true); X.step(0); }
      else { const dv = o.s.k === "sun" ? [0.4, 0.3, 0.87] : [-o.dir[0], -o.dir[1], -o.dir[2]], D = 10 * LY_PC; S.view({ focus: o.s.k, pos: [dv[0] * D, dv[1] * D, dv[2] * D], target: [0, 0, 0] }, 1.4, true); }
    },
    read() { const o = cur(), d = dCam(o), m = magAt(o, d); return [["Од", o.s.n], ["Камераас од хүртэл", d < 0.01 ? fmt.num(d * C.LY / C.AU, 3) + " а.н." : fmt.num(d, 4) + " г.ж."], ["Харагдах хэмжээ m", m.toFixed(2), "маг"], ["Урсгал F", fmt.sci(fluxAt(o, d), 3), "Вт/м²"], ["Үнэмлэхүй хэмжээ M", o.MV.toFixed(2), "маг"], ["Хэмжсэн цэг", String(pts.length)]]; },
    snap: () => ({}), load() {},
  };
} };

/* ======================= m06 — Оддын масс (харагдах хос од, Кеплерийн 3-р хууль) ======================= */
// [нэр, P жил, a ″, параллакс ″, e, M₁, M₂ (лавлах, M☉), [нэр, T K, L L☉, R R☉] × 2]
//   Сириус — Bond нар 2017 (ApJ 840, 70); α Cen — Akeson нар 2021 (AJ 162, 14); Процион — Bond нар 2015 (ApJ 813, 106);
//   70 Oph — Eggenberger нар 2008 (A&A 482, 631), Крюгер 60 — Sixth Catalog of Orbits of Visual Binary Stars (WDS): ойролцоо утга.
const VB = {
  sirius: ["Сириус A–B", 50.13, 7.4957, 0.37921, 0.5914, 2.063, 1.018, ["Сириус A", 9940, 25.4, 1.711], ["Сириус B (цагаан одой)", 25000, 0.056, 0.0084]],
  acen: ["Центаврын Альфа A–B", 79.762, 17.493, 0.75081, 0.5195, 1.0788, 0.9092, ["Центаврын Альфа A", 5790, 1.519, 1.2234], ["Центаврын Альфа B", 5260, 0.5, 0.863]],
  procyon: ["Процион A–B", 40.84, 4.3075, 0.28456, 0.3979, 1.478, 0.592, ["Процион A", 6530, 6.93, 2.048], ["Процион B (цагаан одой)", 7740, 0.00049, 0.0123]],
  oph70: ["Могойчийн 70 A–B", 88.38, 4.554, 0.1952, 0.499, 0.9, 0.7, ["Могойчийн 70 A", 5300, 0.59, 0.86], ["Могойчийн 70 B", 4390, 0.13, 0.67]],
  kruger: ["Крюгер 60 A–B", 44.67, 2.383, 0.2499, 0.41, 0.271, 0.176, ["Крюгер 60 A", 3180, 0.01, 0.35], ["Крюгер 60 B", 2890, 0.0034, 0.24]],
};
MODES.m06 = { title: "Оддын масс", scene: { unit: C.AU, sky: { mw: 0.55 }, clock: { rate: 0, show: true }, bloom: 0.9, ambient: 0.03 }, make(S, X) {
  const T = S.T, vis = (R) => 0.5 * Math.pow(R, 0.3);
  const s1 = S.star({ k: "s1", n: "A", r: 0.6, temp: 9940, gain: 1.0, spots: 0.2, corona: { size: 2.6, k: 0.2 } }), s2 = S.star({ k: "s2", n: "B", r: 0.12, temp: 25000, light: false, gain: 1.0, spots: 0.1, corona: { size: 2.6, k: 0.2 } });
  const cross = S.line([[-0.6, 0, 0], [0.6, 0, 0], [0, 0, -0.6], [0, 0, 0.6], [0, -0.6, 0], [0, 0.6, 0]], { color: "#ffd166", opacity: 0.95, segments: true }), cm = S.mark(new T.Vector3(0, 0.9, 0), "Массын төв", { color: "#ffd166" });
  const ruler = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7df9ff", opacity: 0.8 }), mp = new T.Vector3(), mk = S.mark(() => mp, "", { color: "#9ff4ff" });
  let d = null, aAU = 1, t = 0, o1 = null, o2 = null, obs = null, res = {}, sep = 0, mkT = 0, npl = 0;
  const pos = (E, out, k) => { const e = d[4], r = aAU * (1 - e * Math.cos(E)), nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)); out[0] = k * r * Math.cos(nu); out[1] = 0; out[2] = -k * r * Math.sin(nu); return r; };
  const tmp = [0, 0, 0];
  S.clock.text = () => "t = " + t.toFixed(1) + " жил · фаз " + (((t / d[1]) % 1 + 1) % 1).toFixed(2) + (obs ? " · ажиглаж байна" : "");
  function place() { const Mt = d[5] + d[6], E = SP.keplerE(Math.PI + TAU * t / d[1], d[4]); sep = pos(E, tmp, 1); s1.pos.set(-tmp[0] * d[6] / Mt, 0, -tmp[2] * d[6] / Mt); s2.pos.set(tmp[0] * d[5] / Mt, 0, tmp[2] * d[5] / Mt);
    const p = ruler.geometry.attributes.position; p.setXYZ(0, s1.pos.x, 0, s1.pos.z); p.setXYZ(1, s2.pos.x, 0, s2.pos.z); p.needsUpdate = true; ruler.geometry.computeBoundingSphere(); mp.set((s1.pos.x + s2.pos.x) / 2, 0.8, (s1.pos.z + s2.pos.z) / 2); }
  function build() {
    d = VB[X.p.sys] || VB.sirius; aAU = d[2] / d[3]; const Mt = d[5] + d[6]; t = 0; obs = null;
    s1.setR(vis(d[7][3])); s1.setTemp(d[7][1]); S.rename(s1, d[7][0]); s2.setR(vis(d[8][3])); s2.setTemp(d[8][1]); S.rename(s2, d[8][0]);
    o1?.remove(); o2?.remove(); const q = [0, 0, 0];
    o1 = S.orbit({ at: (u) => { pos(u * TAU - Math.PI, q, -d[6] / Mt); return [q[0], 0, q[2]]; }, color: "#93c5fd", opacity: 0.6, n: 200 }); o2 = S.orbit({ at: (u) => { pos(u * TAU - Math.PI, q, d[5] / Mt); return [q[0], 0, q[2]]; }, color: "#fca5a5", opacity: 0.6, n: 200 });
    o1.show(!!X.p.orb); o2.show(!!X.p.orb); place(); card(); home(0);
  }
  function home(sec, top) { const Mt = d[5] + d[6], x0 = -aAU * (1 + d[4]) * d[5] / Mt, x1 = Math.max(aAU * (1 - d[4]) * d[5] / Mt, aAU * (1 + d[4]) * d[6] / Mt), w = (x1 - x0) * 1.22 + 3; S.frame({ center: [(x0 + x1) / 2, 0, 0], w, h: w * 0.62, dir: top ? [0, 1, 0.02] : [0, 1, 0.62] }, sec); }
  function card() { const r = res[X.p.sys]; S.card("<h5>" + esc(d[0]) + "</h5><table><tr><td>Параллакс p</td><td>" + d[3].toFixed(4) + "″</td></tr><tr><td>Зай d = 1/p</td><td>" + fmt.num(1 / d[3], 4) + " пк</td></tr><tr><td>Үе P</td><td>" + (r ? r.P.toFixed(2) + " жил" : "?") + "</td></tr><tr><td>Их хагас тэнхлэг a</td><td>" + (r ? r.as.toFixed(3) + "″ = " + r.a.toFixed(2) + " а.н." : "?") + "</td></tr><tr><td>M₁ + M₂ = a³/P²</td><td><b>" + (r ? r.Mt.toFixed(3) + " M☉" : "?") + "</b></td></tr><tr><td>M₁ · M₂</td><td><b>" + (r ? r.M1.toFixed(3) + " · " + r.M2.toFixed(3) + " M☉" : "?") + "</b></td></tr></table><small>Оддын хэмжээг ≈ 100 дахин томруулсан; тойрог зам, зай бодит масштабтай.</small>"); }
  function finishObs() {
    const k = X.p.sys, i = Object.keys(VB).indexOf(k), P = d[1] * (1 + 0.002 * nz(i, 1)), rmin = obs.rmin * d[3] * (1 + 0.003 * nz(i, 2)), rmax = obs.rmax * d[3] * (1 + 0.003 * nz(i, 3)), as = (rmin + rmax) / 2, a = as / d[3], Mt = a * a * a / (P * P), q = obs.r1 / obs.r2 * (1 + 0.006 * nz(i, 4)), M1 = Mt / (1 + q), M2 = Mt * q / (1 + q); obs = null;
    const first = !res[k]; res[k] = { P, as, a, Mt, M1, M2 }; card(); if (!first) return;
    X.row([d[0], +P.toFixed(2), +as.toFixed(3), d[3].toFixed(4), +a.toFixed(2), +Mt.toFixed(3), +(1 / q).toFixed(2), +M1.toFixed(3), +M2.toFixed(3), d[5] + " + " + d[6]]);
    for (const [M, st] of [[M1, d[7]], [M2, d[8]]]) { const wd = st[3] < 0.05; X.plot(wd ? 1 : 0, +lg(M).toFixed(3), +lg(st[2]).toFixed(3)); if (!wd) npl++; } X.step(2); X.step(3);
    if (Object.keys(res).length >= 3) { X.step(4); X.result("Одыг жинлэх цорын ганц шууд арга бол <b>хос одны тойрог зам</b>: Кеплерийн 3-р хууль M₁ + M₂ = a³ / P² (а.н., жил, M☉) нийт массыг, массын төв хүртэлх зайн харьцаа a₂ / a₁ = M₁ / M₂ тус бүрийн массыг өгнө. Хэмжсэн массыг гэрэлтэлттэй нь зэрэгцүүлэхэд гол дарааллын одод нэг шулуун дээр оршино: <b>масс–гэрэлтэлтийн хамаарал L ∝ M<sup>3.5…4</sup></b> (график дээрх налуу). Сириус B, Процион B нь Нартай ойролцоо масстай атлаа хэдэн мянга дахин бүдэг — тэд шулуунаас хол доор байгаа <b>цагаан одой</b>."); }
  }
  return {
    goal: "Одыг жинлүүрт тавих боломжгүй ч <b>хос од</b> бие биенээ тойрох хөдөлгөөнөөр массаа илчилдэг. Бодит 5 хос одны тойрох үе P, тойрог замын хэмжээ a-г хэмжиж <b>Кеплерийн 3-р хуулиар</b> нийт массыг, массын төвийн байрлалаас тус бүрийн массыг тодорхойлон <b>масс–гэрэлтэлтийн хамаарлыг</b> гаргана.",
    kit: ["Харагдах хос одны бодит тойрог зам (хавтгайг нь задалж дээрээс харсан; 1 нэгж = 1 а.н.)", "Микрометр: хоёр одны өнцгийн зай ρ (″)", "Цаг хэмжигч (жил)", "Параллаксын каталог (зай)", "Массын төвийн тэмдэг"],
    theory: "Хоёр од ерөнхий <b>массын төвөө</b> эллипсээр тойроно. Харьцангуй тойрог замын их хагас тэнхлэг a, үе P бол Кеплерийн 3-р хууль:<br><b>M₁ + M₂ = a³ / P²</b> (a — а.н., P — жил, M — Нарны масс).<br>Өнцгөөр хэмжсэн a″-г зайгаар үржүүлж шугаман хэмжээ гаргана: <b>a (а.н.) = a″ / p″</b>.<br>Эллипсийн хувьд a = (ρ<sub>min</sub> + ρ<sub>max</sub>) / 2 (хамгийн ойр ба хамгийн хол зайн дундаж).<br>Хүнд од массын төвд ойр: <b>M₁ / M₂ = a₂ / a₁</b>.<br>Жишээ: Сириус a = 7.50″, p = 0.379″ → a = 19.8 а.н.; P = 50.1 жил → M₁ + M₂ = 19.8³ / 50.1² ≈ 3.08 M☉.",
    safety: "Тойрог замын хавтгайг харааны шугамд перпендикуляр болгож «задалсан» (бодит ажиглалтад налууг засдаг). Оддын хэмжээг ≈ 100 дахин томруулсан. Багажийн алдаа: үе ±0.2 %, өнцөг ±0.3 %. 70 Oph, Крюгер 60-ын өгөгдөл ойролцоо.",
    steps: ["Системээ сонго. Хоёр од массын төвөө хэрхэн тойрохыг ажигла: аль нь бага тойрог зурж байна вэ?", "«Нэг тойролтыг ажиглах» товчийг дар: үе P, хамгийн ойр ба хол зай ρ хэмжигдэнэ.", "Картаас a³ / P² тооцоог шалга; хүснэгтийн массыг лавлах утгатай харьцуул.", "a₂ / a₁ харьцаанаас аль од хүнд болохыг тайлбарла.", "3-аас доошгүй системийг хэмжиж lg L – lg M графикийг гарга: цагаан одойнууд хаана байна вэ?"],
    params: [{ k: "sys", n: "Хос од", opts: Object.keys(VB).map((k) => [k, VB[k][0]]), v: "sirius" }, { k: "spd", n: "Цагийн хурд", opts: SPEEDS, v: 1 }, { k: "orb", n: "Тойрог замыг харуулах", bool: true, v: true }],
    actions: [{ k: "obs", n: "Нэг тойролтыг ажиглах", pri: true, icon: "timer" }, { k: "top", n: "Дээрээс харах", icon: "eye" }],
    chart: { x: "lg (M / M☉)", y: "lg (L / L☉)", type: "scatter", fit: true, series: [{ n: "Гол дарааллын од", c: "#e11d48" }, { n: "Цагаан одой", c: "#2563eb" }] },
    cols: ["Систем", "P, жил", "a, ″", "p, ″", "a, а.н.", "M₁+M₂, M☉", "a₂ / a₁", "M₁, M☉", "M₂, M☉", "Лавлах"],
    reset() { res = {}; npl = 0; build(); },
    onParam(k) { if (k === "sys") { build(); X.step(0); } else if (k === "orb") { o1?.show(!!X.p.orb); o2?.show(!!X.p.orb); } },
    onAction(k) { if (k === "top") { home(1, true); return; } if (obs) return; obs = { t0: t, rmin: 1e9, rmax: 0, r1: 0, r2: 0 }; X.step(1); X.note("Ажиглалт эхэллээ: нэг бүтэн тойролтыг хүлээнэ."); },
    tick(dt) {
      const rate = d[1] / 8 * (+X.p.spd || 1); let rem = Math.min(dt, 0.5);
      while (rem > 1e-6) { const h = Math.min(rem, 0.02); rem -= h; t += h * rate; place();
        if (obs) { obs.rmin = Math.min(obs.rmin, sep); obs.rmax = Math.max(obs.rmax, sep); obs.r1 = Math.max(obs.r1, Math.hypot(s1.pos.x, s1.pos.z)); obs.r2 = Math.max(obs.r2, Math.hypot(s2.pos.x, s2.pos.z)); if (t - obs.t0 >= d[1]) finishObs(); } }
      mkT += dt; if (mkT > 0.12) { mkT = 0; mk.set("ρ = " + (sep * d[3]).toFixed(2) + "″"); }
    },
    read() { const r = res[X.p.sys], Mt = d[5] + d[6]; return [["Өнцгийн зай ρ", (sep * d[3]).toFixed(2), "″"], ["Зай", fmt.num(sep, 4), "а.н."], ["A од — массын төв", fmt.num(sep * d[6] / Mt, 3), "а.н."], ["B од — массын төв", fmt.num(sep * d[5] / Mt, 3), "а.н."], ["Үе P (хэмжсэн)", r ? r.P.toFixed(2) : obs ? "хэмжиж байна…" : "—", "жил"], ["M₁ + M₂", r ? r.Mt.toFixed(3) : "—", "M☉"]]; },
    busy: () => !!obs, snap: () => ({ t }), load(s) { if (Number.isFinite(s.t)) t = s.t; },
  };
} };

/* ======================= m07 — Оддын радиус (оддын интерферометр) ======================= */
// Өнцгийн диаметр θ = 2R / d — kit STARS-ийн R, d-ээс тооцсон (хэмжсэн утгуудтай ойролцоо: Бетельгейзе ≈ 42–45, Арктур 21.1, Альдебаран 20.6, Сириус 6.0 мас).
// Нэгэн жигд дискийн харагдац V = |2·J₁(x) / x|, x = π·B·θ / λ; эхний тэг B₀ = 1.22·λ / θ (Michelson & Pease 1921: Бетельгейзе, B₀ ≈ 3 м).
const IFS = ["arcturus", "betelgeuse", "antares", "aldebaran", "pollux", "sirius", "procyon", "vega", "rigel"];
const ROW7 = ["sun", "sirius", "procyon", "vega", "pollux", "arcturus", "aldebaran", "rigel", "antares", "betelgeuse"];
const MAS = D2R / 3.6e6;
function besj1(x) {
  const ax = Math.abs(x); if (ax < 8) { const y = x * x; return x * (72362614232.0 + y * (-7895059235.0 + y * (242396853.1 + y * (-2972611.439 + y * (15704.48260 + y * -30.16036606))))) / (144725228442.0 + y * (2300535178.0 + y * (18583304.74 + y * (99447.43394 + y * (376.9991397 + y))))); }
  const z = 8 / ax, y = z * z, xx = ax - 2.356194491, a1 = 1 + y * (0.183105e-2 + y * (-0.3516396496e-4 + y * (0.2457520174e-5 + y * -0.240337019e-6))), a2 = 0.04687499995 + y * (-0.2002690873e-3 + y * (0.8449199096e-5 + y * (-0.88228987e-6 + y * 0.105787412e-6)));
  const ans = Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * a1 - z * Math.sin(xx) * a2); return x < 0 ? -ans : ans;
}
MODES.m07 = { title: "Оддын радиус", scene: { unit: 1e9, sky: { mw: 0.5 }, sun: false, bloom: 0.8, ambient: 0.03 }, make(S, X) {
  const T = S.T, bd = {}, RU = C.Rsun / 1e9; let x = 0, prev = 0;
  for (const k of ROW7) { const s = ST(k), r = s.R * RU; x += prev ? r + 0.3 * (prev + r) + 1.5 : 0; prev = r; bd[k] = S.star({ k, n: s.n, r, pos: [x, 0, 0], temp: s.T, light: false, gain: sG(s.T), spots: s.R > 20 ? 0.6 : 0.3, gran: s.R > 100 ? 3 : 9, corona: { size: 1.7, k: 0.1, rays: 0.4 }, seed: x }); x += r; }
  const bx = bd.betelgeuse.pos.x; for (const [n, r, c] of ORB.slice(2)) { const ln = S.circle(r, { normal: [0, 0, 1], center: [bx, 0, 0], color: c, opacity: 0.85, n: 160 }); ln.material.depthTest = false; ln.renderOrder = 9; S.mark(new T.Vector3(bx - r * 0.7071, r * 0.7071, 0), n + " тойрог зам", { color: c }); }   // одны дээгүүр зурагдана: Дэлхий, Ангарагийн тойрог зам Бетельгейзегийн «дотор»
  let scan = null, nm = 0, found = {}, lastCard = "";
  const cur = () => ST(X.p.star) || ST("arcturus"), lam = () => +X.p.lam, dpc = (s) => s.d / LY_PC, theta = (s) => 2 * s.R * RS_AU / dpc(s) * 1000;   // мас
  const visOf = (s, Bm) => { const xx = Math.PI * Bm * theta(s) * MAS / (lam() * 1e-9); return xx < 1e-6 ? 1 : Math.abs(2 * besj1(xx) / xx); };
  const B0 = (s) => 1.2197 * lam() * 1e-9 / (theta(s) * MAS);
  function card(force) {
    const s = cur(), Bm = +X.p.B, V = visOf(s, Bm), key = s.k + lam() + Bm.toFixed(1) + (found[s.k + lam()] ? 1 : 0); if (!force && key === lastCard) return; lastCard = key; const f = found[s.k + lam()], W = 226, H = 74;
    const c = cardCv(S, "<h5>" + esc(s.n) + "</h5><table><tr><td>Зай (параллакс)</td><td>" + fmt.num(dpc(s), 4) + " пк</td></tr><tr><td>Суурийн урт B</td><td>" + Bm.toFixed(1) + " м</td></tr><tr><td>Харагдац V</td><td><b>" + V.toFixed(3) + "</b></td></tr><tr><td>Өнцгийн диаметр θ</td><td><b>" + (f ? f.th.toFixed(2) + " мас" : "?") + "</b></td></tr><tr><td>Радиус R = θ·d / 2</td><td><b>" + (f ? fmt.num(f.R, 3) + " R☉" : "?") + "</b></td></tr></table><small>Интерференцийн зураас (хоёр дурангийн гэрлийг нийлүүлсэн):</small>", W, H);
    const col = lam() > 1000 ? [1, 0.35, 0.2] : wlRGB(lam()); c.fillStyle = "#05080f"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < W; i++) { const u = (i - W / 2) / (W / 2), env = Math.exp(-u * u * 2.2), I = env * (1 + V * Math.cos(u * 26)) / 2; c.fillStyle = cssRGB(col, I * 1.15); c.fillRect(i, 4, 1.05, H - 22); }
    c.fillStyle = "#cbd5e1"; c.font = "9px Manrope, system-ui, sans-serif"; c.textAlign = "center"; c.fillText(V < 0.04 ? "зураас алга: од «задарлаа» → B = B₀" : V > 0.9 ? "тод зураас: од цэг шиг харагдана" : "зураасын тодрол V = " + V.toFixed(2), W / 2, H - 5);
  }
  function focus(sec) { const b = bd[cur().k], r = b.r; S.frame({ center: [b.pos.x, 0, 0], w: Math.max(4.8 * r, 9), h: Math.max(3.1 * r, 6), dir: [0, 0.08, 1] }, sec); }
  function row(s, Bm, V, isNull) {
    nm++; const th = 1.2197 * lam() * 1e-9 / Bm / MAS, R = th / 1000 * dpc(s) / 2 / RS_AU, Rsb = radSB(s.L, s.T);
    X.row([s.n, lam(), +Bm.toFixed(1), V.toFixed(3), isNull ? +th.toFixed(2) : "—", isNull ? +R.toPrecision(3) : "—", isNull ? +Rsb.toPrecision(3) : "—"]); X.plot(0, +Bm.toFixed(1), +V.toFixed(3)); X.step(1);
    if (isNull) { found[s.k + lam()] = { th, R }; X.step(2); X.step(3); const n = new Set(Object.keys(found).map((q) => q.replace(/\d+$/, ""))).size;
      if (n >= 3) { X.step(4); X.result("Хоёр дурангийн хоорондох зайг (суурь B) ихэсгэхэд интерференцийн зураас бүдгэрч, <b>B₀ = 1.22·λ / θ</b> үед бүрэн алга болно — энэ мөчид одны <b>өнцгийн диаметр θ</b> шууд олдоно. Зайг (параллакс) мэдвэл <b>R = θ·d / 2</b>. Майкельсон 1920 онд яг ингэж Бетельгейзег хэмжсэн (B₀ ≈ 3 м). Үр дүн нь Стефан–Больцманы хуулиар L, T-ээс тооцсон R = √L·(T☉/T)²-тай таарч байна: улаан хэт аваргууд Нарнаас 700 гаруй дахин том (Ангарагийн тойрог замаас давна), харин Сириус, Вега ердөө 2 орчим дахин том. Жижиг өнцөг хэмжихэд урт суурь хэрэгтэй — орчин үеийн CHARA интерферометр 330 м хүрдэг."); } }
    card(true);
  }
  S.nav.onSelect = (b) => { if (b && IFS.includes(b.k) && X.p.star !== b.k) { X.setParam("star", b.k); pick(false); } };
  function pick(fly) { scan = null; const s = cur(); X.plotClear(); X.setParam("B", Math.max(0.2, +(B0(s) * 0.25).toFixed(1))); card(true); if (fly) focus(1.2); }
  return {
    goal: "Одод маш хол тул дуранд ч цэг шиг харагдана. Тэгвэл радиусыг нь яаж мэдэх вэ? <b>Оддын интерферометрийн</b> хоёр дурангийн хоорондох зайг өөрчилж интерференцийн зураас алга болох суурийн уртаас <b>өнцгийн диаметр</b>, улмаар <b>радиусыг</b> хэмжиж, L ба T-ээс тооцсон радиустай харьцуулна.",
    kit: ["Нэг масштабаар эгнүүлсэн бодит 10 од (1 нэгж = 1 сая км) — дундуур нь нисэж хэмжээг харьцуулна", "Хоёр дурантай интерферометр: суурийн урт B = 0.2…330 м", "Долгионы уртын шүүлтүүр: 550 нм (харагдах), 2 200 нм (нил улаан K зурвас)", "Интерференцийн зураасын дэлгэц (карт) ба харагдац V хэмжигч", "Параллаксын каталог (зай)"],
    theory: "Нэг одны гэрлийг B зайтай хоёр дурангаар авч нийлүүлэхэд интерференцийн зураас үүснэ. Од цэг биш, θ өнцгийн диаметртэй диск бол зураасын тодрол (харагдац) буурна:<br><b>V = |2·J₁(x) / x|, x = π·B·θ / λ</b>.<br>Эхний тэг: <b>B₀ = 1.22·λ / θ</b> → <b>θ = 1.22·λ / B₀</b> (радианаар; 1 мас = 4.848×10⁻⁹ рад).<br>Радиус: <b>R = θ·d / 2</b>. Хялбар томьёо: R / R☉ = 0.1075 · θ(мас) · d(пк).<br>Шалгах арга — Стефан–Больцманы хууль: <b>R / R☉ = √(L / L☉) · (5772 K / T)²</b>.<br>Жишээ: Бетельгейзе θ ≈ 42 мас, λ = 550 нм → B₀ = 1.22 × 5.5×10⁻⁷ / 2.04×10⁻⁷ ≈ 3.3 м.",
    safety: "Одыг жигд гэрэлтэй диск гэж үзсэн (ирмэгийн харанхуйлал θ-г ≈ 5 % өөрчилнө). Өнцгийн диаметрийг каталогийн R, d-ээс тооцсон тул бодит хэмжилтээс бага зэрэг зөрнө; Бетельгейзе, Антарес лугшиж хэмжээ нь өөрчлөгддөг. Харагдацын хэмжилтийн алдаа ±0.01. Эгнээнд оддын хоорондын зай бодит биш.",
    steps: ["Одоо сонго. Эгнээн дундуур нисэж Нартай хэмжээг нь харьцуул.", "Суурийн урт B-г өөрчилж «Харагдац хэмжих» товчоор V-г хэд хэдэн B дээр бүртгэ: V – B муруй хэрхэн унаж байна вэ?", "«Тэг цэгийг хайх» товчоор зураас алга болох B₀-ийг ол — θ ба R тооцогдоно.", "R-ийг L, T-ээс тооцсон утгатай харьцуул.", "3-аас доошгүй одыг (аварга, жирийн) хэмж. Долгионы уртыг 2 200 нм болговол B₀ яагаад 4 дахин уртсах вэ?"],
    params: [{ k: "star", n: "Од", opts: IFS.map((k) => [k, ST(k).n + " (" + ST(k).sp + ")"]), v: "arcturus" }, { k: "B", n: "Суурийн урт B", u: "м", min: 0.2, max: 330, step: 0.1, v: 2 }, { k: "lam", n: "Долгионы урт λ", opts: [[550, "550 нм — харагдах гэрэл"], [2200, "2 200 нм — нил улаан (K)"]], v: 550 }],
    actions: [{ k: "rec", n: "Харагдац хэмжих", pri: true, icon: "plus" }, { k: "scan", n: "Тэг цэгийг хайх", icon: "play" }, { k: "all", n: "Эгнээг бүтнээр харах", icon: "eye" }],
    chart: { x: "Суурийн урт B, м", y: "Харагдац V", type: "scatter", yr: [0, 1], series: [{ n: "Хэмжсэн V", c: "#e11d48" }] },
    cols: ["Од", "λ, нм", "B, м", "V", "θ, мас", "R = θd/2, R☉", "R (L, T), R☉"],
    reset() { scan = null; nm = 0; found = {}; lastCard = ""; pick(false); focus(0); },
    onParam(k) { if (k === "star") { pick(true); X.step(0); } else if (k === "lam") pick(false); else { scan = null; card(false); } },
    onAction(k) {
      const s = cur(); if (k === "all") { const w = bd.betelgeuse.pos.x + bd.betelgeuse.r; S.frame({ center: [w / 2 + 330, 0, 0], w: w * 1.3, h: 1300, dir: [0, 0.1, 1] }, 1.2); return; }
      if (k === "scan") { if (!scan) scan = { B: Math.max(0.2, B0(s) * 0.12), v: 1, acc: 0, last: 0 }; return; }
      const Bm = +X.p.B, V = clamp(visOf(s, Bm) + 0.01 * nz(nm, Bm), 0, 1); row(s, Bm, V, visOf(s, Bm) < 0.035 && Bm < B0(s) * 1.15);
    },
    tick(dt) {
      if (!scan) return; const s = cur(); let n = Math.round(Math.min(dt, 0.2) * 110) + 1;
      while (n-- > 0 && scan) { const Bn = scan.B * 1.004, v = visOf(s, Bn); if (Bn > 330) { scan = null; X.note("330 м хүртэл тэг цэг олдсонгүй — долгионы уртыг богиносго."); break; }
        if (v > scan.v && scan.v < 0.05) { const Bz = Math.round(scan.B * 10) / 10; scan = null; X.setParam("B", Bz); row(s, Bz, clamp(visOf(s, Bz) + 0.004, 0, 1), true); break; }
        scan.B = Bn; scan.v = v; if (Bn > scan.last * 1.12) { scan.last = Bn; nm++; X.plot(0, +Bn.toFixed(2), +clamp(v + 0.01 * nz(nm, 3), 0, 1).toFixed(3)); X.setParam("B", +Bn.toFixed(1)); card(false); } }
    },
    read() { const s = cur(), Bm = +X.p.B, f = found[s.k + lam()]; return [["Од", s.n], ["Суурийн урт B", Bm.toFixed(1), "м"], ["Харагдац V", visOf(s, Bm).toFixed(3)], ["Өнцгийн диаметр θ", f ? f.th.toFixed(2) : "—", "мас"], ["Радиус R", f ? fmt.num(f.R, 3) : "—", "R☉"], ["R (L, T-ээс)", fmt.num(radSB(s.L, s.T), 3), "R☉"]]; },
    busy: () => !!scan, snap: () => ({}), load() {},
  };
} };

/* ======================= m08 — Оддын нягт (M / V ба лугшилтын үе–нягтын хамаарал) ======================= */
// [түлхүүр, нэр, M (M☉), R (R☉), T (K), лугшилтын үе P (хоног; 0 — лугшдаггүй), радиусын далайц ΔR/R]. Ойролцоо утга:
//   δ Cep — Mérand нар 2005 (R ≈ 43–45 R☉), P = 5.3663 хоног; RR Lyr — P = 0.5669 хоног; Полярис — P = 3.97 хоног; Мира — P ≈ 332 хоног, R ≈ 330–400 R☉;
//   Бетельгейзе — үндсэн горим ≈ 416 хоног (Joyce нар 2020, ApJ 902, 63). Бусад — kit STARS. Лугшилтын тогтмол Q = P·√(ρ/ρ☉) ≈ 0.04–0.08 хоног.
const DEN = [["dcep", "Цефейн Дельта (цефеид)", 4.5, 44.5, 5900, 5.3663, 0.06], ["rrlyr", "Лирын RR", 0.65, 5.1, 6600, 0.5669, 0.07], ["polaris", "Алтан гадас (цефеид)", 5.4, 37.5, 6015, 3.972, 0.02], ["mira", "Мира (Китийн Омикрон)", 1.2, 350, 3000, 332, 0.12], ["betelgeuse", "Бетельгейзе", 16.5, 764, 3600, 416, 0.04],
  ["sun", "Нар", 1, 1, 5772, 0, 0], ["siriusb", "Сириус B (цагаан одой)", 1.018, 0.0084, 25000, 0, 0], ["proxima", "Центаврын Проксима", 0.1221, 0.1542, 2992, 0, 0], ["vega", "Вега", 2.135, 2.362, 9602, 0, 0], ["arcturus", "Арктур", 1.08, 25.4, 4286, 0, 0]];
const rhoStar = (M, R) => M * C.Msun / (4 / 3 * Math.PI * Math.pow(R * C.Rsun, 3));   // кг/м³
const massStr = (kg) => (kg >= 1000 ? fmt.num(kg / 1000, 3) + " т" : kg >= 1 ? fmt.num(kg, 3) + " кг" : kg >= 1e-3 ? fmt.num(kg * 1e3, 3) + " г" : kg >= 1e-6 ? fmt.num(kg * 1e6, 3) + " мг" : kg >= 1e-9 ? fmt.num(kg * 1e9, 3) + " мкг" : fmt.num(kg * 1e12, 3) + " нг");
const bigStr = (v) => (v >= 1e9 ? fmt.num(v / 1e9, 3) + " тэрбум" : v >= 1e6 ? fmt.num(v / 1e6, 3) + " сая" : v >= 1e4 ? fmt.num(v / 1e3, 3) + " мянга" : fmt.num(v, 3));
const relStr = (q) => (q >= 0.01 && q < 1e4 ? fmt.num(q, 3) : fmt.sci(q, 3));
MODES.m08 = { title: "Оддын нягт", scene: { unit: 1e9, sky: { mw: 0.5 }, clock: { rate: 0, show: true }, bloom: 0.8, ambient: 0.03 }, make(S, X) {
  const T = S.T, RU = C.Rsun / 1e9;
  const star = S.star({ k: "star", n: "Од", r: 0.7, temp: 5772, gain: 1.0, spots: 0.3, corona: { size: 2.2, k: 0.14, rays: 0.4 } });
  const sref = S.star({ k: "sunref", n: "Нар (харьцуулах)", r: RU, temp: 5772, light: false, gain: 1.0, corona: false }), earth = S.planet("earth", { r: 0.006371, n: "Дэлхий (харьцуулах)" }); softGlint(S, sref).uK.value = 1.4;
  const au = S.circle(149.6, { normal: [0, 0, 1], color: "#6aa7ff", opacity: 0.85, n: 160 }); au.material.depthTest = false; au.renderOrder = 9; const aum = S.mark(new T.Vector3(105.8, 105.8, 0), "Дэлхийн тойрог зам (1 а.н.)", { color: "#6aa7ff" });
  let d = DEN[0], t = 0, tim = null, Pm = {}, done = new Set(), pts = [], lastT = 0;
  const cur = () => DEN.find((q) => q[0] === X.p.star) || DEN[0];
  S.clock.text = () => (d[5] ? "t = " + (d[5] < 2 ? (t * 24).toFixed(1) + " цаг" : t.toFixed(d[5] < 20 ? 2 : 0) + " хоног") + (tim ? " · үеийг хэмжиж байна" : "") : "Лугшдаггүй од");
  function pulse() { const ph = d[5] ? TAU * t / d[5] : 0, R = d[3] * (1 + d[6] * Math.sin(ph)), Tk = d[4] * (1 + 0.9 * d[6] * Math.cos(ph)); star.setR(R * RU); if (Math.abs(Tk - lastT) > 12) { lastT = Tk; star.setTemp(Tk); } return { R, Tk }; }
  function card() {
    const rho = rhoStar(d[2], d[3]), k = rho / 1000;
    S.card("<h5>" + esc(d[1]) + "</h5><table><tr><td>Масс M</td><td>" + fmt.num(d[2], 4) + " M☉</td></tr><tr><td>Радиус R</td><td>" + fmt.num(d[3], 4) + " R☉</td></tr><tr><td>Дундаж нягт ρ</td><td><b>" + (rho >= 0.01 && rho < 1e6 ? fmt.num(rho, 3) : fmt.sci(rho, 3)) + " кг/м³</b></td></tr><tr><td>Устай харьцуулбал</td><td>" + (k >= 1 ? bigStr(k) + " дахин нягт" : bigStr(1 / k) + " дахин сийрэг") + "</td></tr><tr><td>1 см³-ийн масс</td><td>" + massStr(rho * 1e-6) + "</td></tr><tr><td>Лугшилтын үе P</td><td>" + (d[5] ? (Pm[d[0]] ? fmt.num(Pm[d[0]], 4) + " хоног" : "? (хэмж)") : "лугшдаггүй") + "</td></tr></table><small>Агаар 1.2 · ус 1 000 · төмөр 7 870 · алт 19 300 кг/м³</small>");
  }
  function build() {
    d = cur(); t = 0; tim = null; lastT = 0; S.rename(star, d[1]); star.u.uGain.value = sG(d[4]); pulse(); const R = d[3] * RU, small = d[3] < 0.05, isSun = d[0] === "sun";
    earth.show(small || isSun); sref.show(!small && !isSun); if (small || isSun) earth.pos.set(-(R * 1.35 + 0.006371 * 1.6), 0, 0); else sref.pos.set(-(R * 1.3 + RU * 1.8), 0, 0);
    au.visible = d[3] >= 20; aum.show(d[3] >= 20);
    card(); const w = small ? R * 8 : isSun ? R * 5 : Math.max(R * 4.7, R * 3.4 + RU * 8); S.frame({ focus: "star", center: [small || isSun ? -R * 1.0 : -R * 0.55, 0, 0], w, h: w * 0.5, dir: [0, 0.1, 1] }, 0);
  }
  function rec(withP) {
    const P = Pm[d[0]] || 0, key = d[0] + (P ? "p" : ""); if (done.has(key) || (done.has(d[0] + "p"))) { if (!withP) X.note("Энэ одыг бүртгэсэн."); return; } if (withP && !P) return; done.add(key);
    const rho = rhoStar(d[2], d[3]), q = rho / RHO_SUN; X.row([d[1], d[2], d[3], rho >= 0.01 && rho < 1e6 ? +rho.toPrecision(3) : fmt.sci(rho, 3), relStr(q), massStr(rho * 1e-6), P ? +P.toPrecision(4) : "—", P ? (P * Math.sqrt(q)).toFixed(3) : "—"]); X.step(1);
    if (P) { pts.push([lg(q), lg(P)]); X.plot(0, +lg(q).toFixed(3), +lg(P).toFixed(3)); X.step(3); }
    const types = new Set([...done].map((s) => s.replace(/p$/, ""))); if (types.has("siriusb") && (types.has("betelgeuse") || types.has("mira"))) X.step(2);
    const f = linfit(pts); if (f && pts.length >= 3) { X.step(4); X.result("Оддын дундаж нягт гайхалтай өргөн хязгаарт хэлбэлзэнэ: улаан хэт аварга (Бетельгейзе ≈ 5×10⁻⁵ кг/м³) агаараас 20 000 дахин <b>сийрэг</b> — бараг вакуум; Нар уснаас 1.4 дахин нягт; цагаан одой (Сириус B ≈ 2×10⁹ кг/м³) — цайны халбага бодис нь хэдэн тонн. Лугшдаг оддын үе нягтаас хамаарна: lg P – lg ρ графикийн налуу <b>" + f.a.toFixed(2) + "</b> ≈ −½, өөрөөр хэлбэл <b>P·√ρ ≈ тогтмол</b> (Эддингтоны үе–нягтын хамаарал): сийрэг аварга удаан «амьсгална» (Мира ≈ 11 сар), нягт од хурдан (Лирын RR ≈ 13.6 цаг). Иймээс лугшилтын үеийг хэмжихэд л одны дундаж нягт мэдэгдэнэ — астросейсмологийн үндэс."); }
  }
  return {
    goal: "Од гэдэг «хийн бөмбөлөг» хэр нягт вэ? Масс ба радиусаас <b>дундаж нягт ρ = M / V</b>-ийг улаан хэт аваргаас цагаан одой хүртэл тооцож харьцуулна. Лугшдаг оддын <b>лугшилтын үеийг</b> хэмжиж, үе нь нягтаас хэрхэн хамаардгийг (P·√ρ ≈ тогтмол) нээнэ.",
    kit: ["Одны 3D загвар бодит масштабаар (1 нэгж = 1 сая км); харьцуулах Нар эсвэл Дэлхий, 1 а.н.-ийн цагираг", "Лугшилтын цаг хэмжигч (радиусын хоёр дараалсан максимумын хооронд)", "Масс (хос одны тойрог замаас), радиус (интерферометрээс) — каталогийн утга", "Нягтын тооцоолуур"],
    theory: "<b>Дундаж нягт:</b> ρ = M / (4/3·π·R³). Нарны нэгжээр ρ / ρ☉ = (M / M☉) / (R / R☉)³, ρ☉ = 1 410 кг/м³.<br>Жишээ: Бетельгейзе M = 16.5, R = 764 → ρ = 16.5 / 764³ × 1 410 ≈ 5×10⁻⁵ кг/м³.<br><b>Лугшилт:</b> од агшихад дотоод даралт өсөж буцааж тэлүүлнэ — «пүрш» мэт хэлбэлзэнэ. Дууны долгион одыг нэвтлэх хугацаа ~ 1/√(G·ρ) тул<br><b>P·√(ρ / ρ☉) = Q ≈ 0.04–0.08 хоног</b> (үе–дундаж нягтын хамаарал).<br>Нягт их → үе богино. Цефеид, RR Лирын од, Мира төрлийн хувьсах одод бүгд энэ хуульд захирагдана.",
    safety: "Радиусын хэлбэлзлийн далайцыг харагдахуйц болгож бага зэрэг томруулсан (Алтан гадасны бодит далайц < 1 %). Q «тогтмол» нь одны дотоод бүтцээс хамаарч 2 дахин хүртэл хэлбэлздэг тул налуу яг −0.5 биш. Масс, радиус ойролцоо утга; Мира, Бетельгейзегийн радиус ±15 %-ийн тодорхойгүй. Дундаж нягт нь төвийн нягтаас олон дахин бага (Нарны төвд 150 000 кг/м³).",
    steps: ["Одоо сонго: Нар эсвэл Дэлхийтэй харьцуулсан хэмжээг нь хар. Картаас ρ-г унш.", "«Нягтыг бүртгэх» товчоор хүснэгтэд оруул. Цагаан одой ба улаан хэт аваргыг заавал харьцуул.", "Лугшдаг од (эхний 5) сонгож «Лугшилтын үеийг хэмжих» товчийг дар: хоёр максимумын хоорондох хугацаа хэмжигдэнэ.", "P·√(ρ/ρ☉) үржвэр одод хооронд ойролцоо байгааг хүснэгтээс шалга.", "3-аас доошгүй лугшдаг одыг хэмжиж lg P – lg ρ графикийн налууг ол."],
    params: [{ k: "star", n: "Од", opts: DEN.map((q) => [q[0], q[1] + (q[5] ? " — лугшдаг" : "")]), v: "dcep" }, { k: "spd", n: "Цагийн хурд", opts: SPEEDS, v: 1 }],
    actions: [{ k: "per", n: "Лугшилтын үеийг хэмжих", pri: true, icon: "timer" }, { k: "rec", n: "Нягтыг бүртгэх", pri: true, icon: "plus" }],
    chart: { x: "lg (ρ / ρ☉)", y: "lg P (хоног)", type: "scatter", fit: true, series: [{ n: "Лугшдаг одод", c: "#e11d48" }] },
    cols: ["Од", "M, M☉", "R, R☉", "ρ, кг/м³", "ρ / ρ☉", "1 см³-ийн масс", "P, хоног", "P·√(ρ/ρ☉)"],
    reset() { Pm = {}; done = new Set(); pts = []; build(); },
    onParam(k) { if (k === "star") { build(); X.step(0); } },
    onAction(k) { if (k === "rec") { rec(false); return; } if (!d[5]) { X.note("Энэ од мэдэгдэхүйц лугшдаггүй — нягтыг M, R-ээс л тооцно."); return; } if (tim) return; tim = { n0: Math.floor(t / d[5] - 0.25) + 1 }; X.note("Радиус хамгийн их болох мөчөөс дараагийн максимум хүртэл хэмжинэ."); },
    tick(dt) {
      if (!d[5]) return; t += Math.min(dt, 0.25) * d[5] / 3 * (+X.p.spd || 1); pulse();
      if (tim && t / d[5] - 0.25 >= tim.n0 + 1) { tim = null; Pm[d[0]] = d[5] * (1 + 0.003 * nz(DEN.indexOf(d), 2)); card(); X.note("P = " + fmt.num(Pm[d[0]], 4) + " хоног"); rec(true); }
    },
    read() { const ph = d[5] ? TAU * t / d[5] : 0, R = d[3] * (1 + d[6] * Math.sin(ph)), Tk = d[4] * (1 + 0.9 * d[6] * Math.cos(ph)), rho = rhoStar(d[2], d[3]), dm = -2.5 * lg(Math.pow(R / d[3], 2) * Math.pow(Tk / d[4], 4));
      return [["Радиус (одоо)", fmt.num(R, 4), "R☉"], ["Температур (одоо)", fmt.num(Math.round(Tk / 10) * 10, 5), "K"], ["Тод байдлын өөрчлөлт", sgn(dm, 2), "маг"], ["Дундаж нягт ρ", rho >= 0.01 && rho < 1e6 ? fmt.num(rho, 3) : fmt.sci(rho, 3), "кг/м³"], ["ρ / ρ☉", relStr(rho / RHO_SUN)], ["Үе P (хэмжсэн)", Pm[d[0]] ? fmt.num(Pm[d[0]], 4) : tim ? "хэмжиж байна…" : "—", "хоног"]]; },
    busy: () => !!tim, snap: () => ({}), load() {},
  };
} };

/* ======================= m09 — Оддын спектрийн ангилал (шугамын хүчээр стандарттай тулгах) ======================= */
// Шугам [λ нм, бүлэг, суурь гүн, өргөн нм, 1 = молекулын зурвас]; бүлэг: 0 He II · 1 He I · 2 H (Бальмер) · 3 Ca II · 4 металл (Fe I, Ca I, Mg I, CH) · 5 Na I · 6 TiO.
// Бүлгийн хүч температураас хамаарах хэлбэр — Саха–Больцманы тэнцвэрийн чанарын загвар (MK ангиллын шалгуур: Gray & Corbally 2009, «Stellar Spectral Classification»).
const LN9 = [[454.2, 0, 0.5, 0.5], [468.6, 0, 0.62, 0.5], [402.6, 1, 0.5, 0.45], [447.1, 1, 0.62, 0.45], [492.2, 1, 0.4, 0.4], [587.6, 1, 0.55, 0.45], [667.8, 1, 0.4, 0.4],
  [656.3, 2, 0.85, 0.9], [486.1, 2, 0.85, 1.0], [434.0, 2, 0.85, 1.0], [410.2, 2, 0.8, 1.0], [397.0, 2, 0.75, 0.9], [393.4, 3, 0.95, 1.3], [396.8, 3, 0.92, 1.2],
  [422.7, 4, 0.75, 0.5], [430.5, 4, 0.7, 0.9], [438.4, 4, 0.6, 0.4], [404.6, 4, 0.55, 0.4], [495.8, 4, 0.5, 0.4], [517.5, 4, 0.75, 0.8], [527.0, 4, 0.6, 0.4], [532.8, 4, 0.5, 0.35], [561.6, 4, 0.4, 0.35], [630.2, 4, 0.35, 0.3], [646.3, 4, 0.35, 0.3], [589.3, 5, 0.85, 0.7],
  [476.1, 6, 0.55, 6, 1], [495.5, 6, 0.65, 6, 1], [516.7, 6, 0.7, 6, 1], [544.8, 6, 0.6, 6, 1], [559.0, 6, 0.55, 6, 1], [585.0, 6, 0.6, 6, 1], [615.9, 6, 0.75, 7, 1], [665.1, 6, 0.6, 7, 1], [705.4, 6, 0.85, 7, 1]];
const gsT = (Tk, c, s) => Math.exp(-Math.pow(lg(Tk / c) / s, 2));
const gH = (Tk) => Math.max(gsT(Tk, 9300, Tk > 9300 ? 0.32 : 0.2), 0.08);
const grp = (Tk) => [ss(29000, 40000, Tk), gsT(Tk, 21000, 0.16), gH(Tk), Tk > 5200 ? gsT(Tk, 5200, 0.17) : 1, Tk > 4300 ? gsT(Tk, 4300, 0.14) : 1, Tk > 3600 ? gsT(Tk, 3600, 0.14) : 1, 1 - ss(3350, 4050, Tk)];
const lines9 = (Tk) => { const g = grp(Tk); return LN9.map((l) => [l[0], l[2] * g[l[1]], l[3] * (l[1] === 2 ? 1 + 1.6 * g[2] : 1), l[4] || 0]); };
// Үл мэдэгдэх одод: [түлхүүр, нэр, T (K), каталогийн анги]; Наос (ζ Pup) — T ≈ 40 000 K (ойролцоо), бусад нь kit STARS
const UNK = [["vega"], ["sun"], ["spica"], ["betelgeuse"], ["procyon"], ["naos", "Наос (Хөлгийн Зета)", 40000, "O4I"], ["rigel"], ["altair"], ["epseri"], ["aldebaran"], ["barnard"]].map((u) => (u[1] ? u : [u[0], ST(u[0]).n, ST(u[0]).T, ST(u[0]).sp]));
const KEYL = [[434.0, 2, 0.85, "Hγ"], [447.1, 1, 0.62, "He I"], [393.4, 3, 0.95, "Ca II K"], [705.4, 6, 0.85, "TiO"]];
MODES.m09 = { title: "Оддын спектрийн ангилал", scene: { unit: 0, sky: { mw: 0.4 }, sun: false, bloom: 0.7, fly: { base: 12 } }, make(S, X) {
  const T = S.T, W = 72, H = 7, Y1 = -3, Y2 = -15.5, WIN = [380, 340, 0.9];
  const star = S.star({ k: "star", n: "Од", r: 8, pos: [-19, 15, 0], temp: 9600, light: false, gain: 1.0, spots: 0.25, corona: false }), std = S.star({ k: "std", n: "Стандарт од", r: 8, pos: [8, 15, 0], temp: 5770, light: false, gain: 1.0, spots: 0.25, corona: false });
  const gk = S.q === "hi" ? 0.22 : 0.4, g1 = halo(S, star, { size: 23, color: "#ffffff", k: gk, fall: 2.6 }), g2 = halo(S, std, { size: 23, color: "#ffffff", k: gk, fall: 2.6 });   // титмийн billboard-ийн оронд зөөлөн гэрэлтэлт
  const s1 = strip(S, { w: W, h: H, pos: [0, Y1, 0], win: WIN }), s2 = strip(S, { w: W, h: H, pos: [0, Y2, 0], win: WIN });
  S.target({ k: "spec", n: "Спектрограф (хоёр зурвас)", pos: [0, (Y1 + Y2) / 2, 0], r: 26, dist: 2.2, dir: [0, 0, 1] });
  for (const [tx, w] of [["Ca II K·H", 395], ["Hδ", 410.2], ["Hγ", 434], ["He I", 447.1], ["Hβ", 486.1], ["Mg", 517.5], ["Na D", 589.3], ["Hα", 656.3], ["TiO", 708]]) S.mark(new T.Vector3(s1.x(w), Y1 + H / 2 + 1.3, 0), tx, { color: "#cfe3ff" });
  for (const w of [400, 500, 600, 700]) S.mark(new T.Vector3(s1.x(w), Y2 - H / 2 - 1.9, 0), w + " нм", { color: "#94a3b8" });
  const m1 = S.mark(new T.Vector3(-W / 2 + 9, Y1 + H / 2 + 3.9, 0), "", { color: "#ffd166" }), m2 = S.mark(new T.Vector3(-W / 2 + 12, Y2 + H / 2 + 1.6, 0), "", { color: "#9ff4ff" });
  let res = {}, shown = false, nm = 0;
  const cur = () => UNK.find((u) => u[0] === X.p.star) || UNK[0], ci = () => clamp(Math.round(+X.p.cls), 0, CLS.length - 1);
  const depth = (Tk, kl, seed) => clamp(kl[2] * grp(Tk)[kl[1]] + 0.012 * nz(seed, kl[0]), 0, 1);
  const miss = () => { const a = grp(cur()[2]), b = grp(CLS[ci()][1]); let s = 0; for (let i = 0; i < 7; i++) s += Math.abs(a[i] - b[i]); return s / 7 * 100; };
  function card() {
    const u = cur(), c = CLS[ci()], i0 = UNK.indexOf(u); let h = "<h5>" + esc(u[1]) + "</h5><table><tr><td>Шугам</td><td>од</td><td>стандарт " + c[0] + "</td></tr>";
    for (const kl of KEYL) h += "<tr><td>" + kl[3] + " " + kl[0] + " нм</td><td>" + (shown ? depth(u[2], kl, i0 + 1).toFixed(2) : "?") + "</td><td>" + (kl[2] * grp(c[1])[kl[1]]).toFixed(2) + "</td></tr>";
    S.card(h + "</table><small>Шугамын гүн: 0 — шугамгүй, 1 — бүрэн хар. Хоёр зурвасыг (шугам ба өнгөний хуваарилалт) ижил болтол стандартын ангийг соль." + (res[u[0]] ? " Каталогийн анги: <b>" + esc(u[3]) + "</b>." : "") + "</small>");
  }
  function apply() { const u = cur(), c = CLS[ci()]; star.setTemp(u[2]); star.u.uGain.value = sG(u[2]); g1.material.uniforms.uCol.value.setRGB(...SP.tempRGB(u[2])); S.rename(star, u[1]); std.setTemp(c[1]); std.u.uGain.value = sG(c[1]); g2.material.uniforms.uCol.value.setRGB(...SP.tempRGB(c[1])); S.rename(std, "Стандарт " + c[0] + " V"); s1.temp(u[2]); s1.lines(lines9(u[2])); s2.temp(c[1]); s2.lines(lines9(c[1])); m1.set("Од: " + u[1]); m2.set("Стандарт: " + c[0] + " · " + fmt.num(c[1], 4) + " K"); card(); }
  function chart() { const ser = [[], [], [], []]; for (const k of Object.keys(res)) res[k].d.forEach((v, j) => ser[j].push([res[k].i, +v.toFixed(3)])); ser.forEach((s, j) => X.plotSet(j, s.sort((a, b) => a[0] - b[0]))); }
  return {
    goal: "Одны спектр бол түүний «паспорт». Бодит 11 одны спектрийг <b>O B A F G K M</b> ангийн стандарт спектртэй зэрэгцүүлж, устөрөгч, гели, кальци, титаны ислийн шугамын хүчээр <b>спектрийн ангийг</b> тодорхойлно. Шугамын хүч температураас хэрхэн хамаарах диаграммыг өөрөө байгуулна.",
    kit: ["Спектрограф: дээд зурвас — судалж буй одны спектр (380–720 нм), доод зурвас — стандарт одны спектр", "Стандарт оддын сан: O5 … M6 (24 дэд анги)", "Шугамын гүн хэмжигч (Hγ, He I, Ca II K, TiO)", "Зөрүүний заалт: хоёр спектрийн шугамуудын ялгаа, %"],
    theory: "Бүх од бараг ижил найрлагатай (≈ 73 % H, 25 % He) атлаа спектр нь эрс ялгаатай — учир нь <b>температур</b> атомуудын иончлол, өдөөлтийг тодорхойлдог (Саха, Больцманы тэгшитгэл):<br><b>O</b> (> 30 000 K): иончлогдсон гели He II · <b>B</b> (10–30 мянган K): саармаг гели He I · <b>A</b> (7.5–10 мянган K): устөрөгчийн Бальмерийн шугам хамгийн хүчтэй · <b>F, G</b> (5–7.5 мянган K): Ca II H, K ба металлын шугам хүчирхэгжинэ · <b>K</b> (3.9–5.2 мянган K): саармаг металл, Na D · <b>M</b> (< 3 900 K): TiO молекулын өргөн зурвас.<br>Анги бүр 0–9 дэд ангитай (Нар — G2). Ромб тоо нь гэрэлтэлтийн анги: V — гол дарааллын одой, III — аварга, I — хэт аварга.<br>Тасралтгүй спектрийн өнгө мөн тусална: халуун од хөх талдаа, хүйтэн од улаан талдаа тод (Виний хууль).",
    safety: "Шугамын хүчийг температураас хамаарах хялбар муруйгаар загварчилсан; гэрэлтэлтийн анги (шугамын өргөн), химийн онцлогийг тооцоогүй. Аварга одод ижил дэд ангийн одойгоос 300–600 K хүйтэн байдаг тул ±1 алхмын зөрүүг зөв гэж үзнэ. Шугамуудыг харагдахуйц болгож өргөсгөсөн.",
    steps: ["Одоо сонго. Дээд зурваст аль шугам хүчтэй байна вэ: H, He, Ca II эсвэл TiO зурвас уу?", "«Стандарт анги» гулсуурыг хөдөлгөж доод зурвасыг дээдтэй адилхан болго — «Зөрүү» хамгийн бага болно.", "«Шугамын гүнийг хэмжих» товчоор гол 4 шугамын гүнийг стандарттай тоогоор харьцуул.", "«Ангилж бүртгэх» товчийг дар: таны анги каталогийн ангитай таарсан эсэх гарна.", "5-аас доошгүй одыг (халуун, дунд, хүйтэн) ангилж шугамын хүч – ангийн графикийг гарга: аль шугам аль ангид оргилдоо хүрч байна вэ?"],
    params: [{ k: "star", n: "Судлах од", opts: UNK.map((u) => [u[0], u[1]]), v: "vega" }, { k: "cls", n: "Стандарт анги (0 = O5 … 23 = M6)", min: 0, max: CLS.length - 1, step: 1, v: 14 }],
    actions: [{ k: "rec", n: "Ангилж бүртгэх", pri: true, icon: "plus" }, { k: "meas", n: "Шугамын гүнийг хэмжих", icon: "timer" }, { k: "home", n: "Спектрографыг харах", icon: "eye" }],
    chart: { x: "Спектрийн анги (0 = O5, 6 = A0, 14 = G2, 20 = M0)", y: "Шугамын гүн", type: "both", yr: [0, 1], series: [{ n: "Hγ", c: "#2563eb" }, { n: "He I", c: "#7c3aed" }, { n: "Ca II K", c: "#f59e0b" }, { n: "TiO", c: "#dc2626" }] },
    cols: ["Од", "Таны анги", "T стандарт, K", "Hγ", "He I", "Ca II K", "TiO", "Каталог", "Үнэлгээ"],
    reset() { res = {}; shown = false; nm = 0; apply(); S.frame({ center: [0, 2, 0], w: 86, h: 53, dir: [0, 0.02, 1] }, 0); },
    onParam(k) { if (k === "star") { shown = false; X.step(0); } else X.step(1); apply(); },
    onAction(k) {
      if (k === "home") { S.frame({ center: [0, 2, 0], w: 86, h: 53, dir: [0, 0.02, 1] }, 1); return; } if (k === "meas") { shown = true; card(); X.step(2); return; }
      const u = cur(), i = ci(), it = clsIdx(u[2]), di = Math.abs(i - it), i0 = UNK.indexOf(u), dd = KEYL.map((kl) => depth(u[2], kl, i0 + 1)); shown = true; nm++;
      res[u[0]] = { i, d: dd, ok: di <= 1 }; X.row([u[1], CLS[i][0], CLS[i][1], dd[0].toFixed(2), dd[1].toFixed(2), dd[2].toFixed(2), dd[3].toFixed(2), u[3], di === 0 ? "яг таарав" : di === 1 ? "зэргэлдээ анги — зөв" : "зөрсөн (" + di + " алхам): " + (i < it ? "хэт халуун" : "хэт хүйтэн")]); chart(); card(); X.step(3);
      const ks = Object.keys(res), ok = ks.filter((q) => res[q].ok).length; if (ks.length >= 5 && ok >= 4) { X.step(4); X.result("Спектрийн анги бол үндсэндээ <b>температурын дараалал</b>: O → B → A → F → G → K → M (40 000 K-ээс 2 500 K хүртэл). Таны графикаас: <b>He I</b> B ангид, <b>устөрөгчийн Бальмерийн шугам</b> A0 орчимд (≈ 9 500 K) оргилдоо хүрч, хоёр тийш сулрана; <b>Ca II K</b> G–K ангид хамгийн хүчтэй; <b>TiO</b> зөвхөн M ангид гарч ирнэ. Шугамын хүч элементийн хэмжээг биш, тухайн температурт хэдэн атом тэр шугамыг шингээх төлөвт байгааг илэрхийлнэ: 10 000 K-ээс дээш устөрөгч иончлогдож, 6 000 K-ээс доош өдөөгдөж чадахгүй. Нар — G2 V, Вега — A0 V, Бетельгейзе — M1 I."); }
    },
    read() { const u = cur(), c = CLS[ci()], g2 = grp(c[1]); return [["Од", u[1]], ["Стандарт анги", c[0] + " V"], ["Стандартын T", fmt.num(c[1], 4), "K"], ["Зөрүү", miss().toFixed(1), "%"], ["Hγ: стандарт", (0.85 * g2[2]).toFixed(2)], ["Ангилсан од", Object.keys(res).length + " / " + UNK.length]]; },
    snap: () => ({}), load() {},
  };
} };

/* ======================= m10 — Оддын химийн найрлага (чийдэнгийн спектр, Fe шугамын эквивалент өргөн) ======================= */
// Лабораторийн чийдэнгийн гол шугамууд (агаарт, нм) — NIST Atomic Spectra Database. Fe I 525.02 нм: Нарны эквивалент өргөн W☉ ≈ 6.6 пм (ойролцоо).
// [Fe/H]: Нар 0; α Cen A +0.22, 51 Peg +0.20, τ Cet −0.50, μ Cas −0.81, HD 19445 −2.02 (PASTEL каталог, Soubiran нар 2016); HD 140283 −2.4 (Bond нар 2013). Z☉ = 0.0134 (Asplund нар 2009).
const ELM = { H: ["Устөрөгч (H)", [656.28, 486.13, 434.05, 410.17]], He: ["Гели (He)", [587.56, 667.82, 501.57, 471.31, 447.15, 706.52]], Na: ["Натри (Na)", [589.0, 589.59]], Ca: ["Кальци (Ca)", [393.37, 396.85, 422.67, 616.22]], Mg: ["Магни (Mg)", [516.73, 517.27, 518.36, 552.84]], Fe: ["Төмөр (Fe)", [404.58, 438.35, 440.48, 495.76, 526.95, 532.8, 537.15, 561.56]] };
const CHS = [["sun", "Нар", 5772, 0, "G2V"], ["hd140283", "HD 140283 («Метусела» од)", 5780, -2.4, "sdF3"], ["tauceti", "Китийн Тау", 5320, -0.5, "G8V"], ["acen", "Центаврын Альфа A", 5790, 0.22, "G2V"], ["peg51", "Пегасын 51", 5790, 0.2, "G2IV"], ["mucas", "Кассиопейн Мю", 5300, -0.81, "G5V"], ["hd19445", "HD 19445", 5980, -2.02, "sdF"], ["spica", "Спика", 25300, 0, "B1V"]];
const W_SUN = 6.6, FE_L = 525.02;
const elDepth = (el, w, Tk, z) => { if (el === "H") return 0.85 * Math.max(gH(Tk), Tk > 4500 && Tk < 12000 ? 0.32 : 0); if (el === "He") return 0.6 * gsT(Tk, 21000, 0.16); const gm = Tk > 5200 ? gsT(Tk, 5200, 0.2) : 1, ca2 = el === "Ca" && w < 400;
  return (ca2 ? 0.95 : el === "Na" ? 0.85 : el === "Mg" ? 0.75 : 0.6) * gm * (ca2 ? Math.pow(10, 0.25 * z) : Math.min(1.1, (1 - Math.exp(-2.2 * Math.pow(10, z))) / 0.889)); };
const feW = (Tk, z) => W_SUN * Math.pow(10, z) * gsT(Tk, 5500, 0.12);   // пм (сул шугамын шугаман хэсэг)
MODES.m10 = { title: "Оддын химийн найрлага", scene: { unit: 0, sky: { mw: 0.4 }, sun: false, bloom: 0.7, fly: { base: 14 } }, make(S, X) {
  const T = S.T, W = 72, CX = 10, Y1 = 8, Y2 = 0, Y3 = -12, WIN = [380, 340, 0.75], HW = 0.075, PR = [-38, 11, 0];
  const star = S.star({ k: "star", n: "Од", r: 6, pos: [-62, 25, 0], temp: 5772, light: false, gain: 1.0, spots: 0.3, corona: false }), sgl = halo(S, star, { size: 18, color: "#ffffff", k: S.q === "hi" ? 0.22 : 0.4, fall: 2.6 });
  const s1 = strip(S, { w: W, h: 7, pos: [CX, Y1, 0], win: WIN }), s2 = strip(S, { w: W, h: 5, pos: [CX, Y2, 0], win: WIN, em: 1 }), s3 = strip(S, { w: W, h: 6, pos: [CX, Y3, 0], win: [FE_L - HW, 2 * HW, 0] });
  const prism = new T.Mesh(new T.CylinderGeometry(4.2, 4.2, 6, 3), new T.MeshBasicMaterial({ color: S.col("#9fd0ff"), transparent: true, opacity: 0.22, depthWrite: false })); prism.rotation.x = Math.PI / 2; prism.position.set(PR[0], PR[1], PR[2]); prism.renderOrder = 6; S.root.add(prism);
  const edges = new T.LineSegments(new T.EdgesGeometry(prism.geometry), new T.LineBasicMaterial({ color: S.col("#cfe8ff"), transparent: true, opacity: 0.8 })); prism.add(edges);
  const inb = S.beam([-55.6, 21.3, 0], PR, { color: "#fff2b0", r: 0.22, k: 1.2, opacity: 0.6 });
  for (let w = 400; w <= 700; w += 50) S.beam([PR[0] + 2, PR[1] - 0.6, 0], [s1.x(w), Y1 + 3.5, 0], { color: cssRGB(wlRGB(w)), r: 0.12, k: 1.5, opacity: 0.75 });
  S.target({ k: "spec", n: "Спектрограф (призм ба зурвасууд)", pos: [CX, 0, 0], r: 30, dist: 2.2, dir: [0, 0, 1] }); S.target({ k: "prism", n: "Призм", pos: PR, r: 6 });
  for (const w of [400, 450, 500, 550, 600, 650, 700]) S.mark(new T.Vector3(s1.x(w), Y2 - 5.4, 0), w + " нм", { color: "#94a3b8" });
  const m1 = S.mark(new T.Vector3(CX - W / 2 + 12, Y1 + 5.3, 0), "", { color: "#ffd166" }), m2 = S.mark(new T.Vector3(CX - W / 2 - 11, Y2, 0), "", { color: "#9ff4ff" }), m3 = S.mark(new T.Vector3(CX, Y3 - 6.4, 0), "", { color: "#b9fff2" });
  S.mark(new T.Vector3(CX - W / 2, Y3 + 4.1, 0), (FE_L - HW).toFixed(3) + " нм", { color: "#94a3b8" }); S.mark(new T.Vector3(CX + W / 2, Y3 + 4.1, 0), (FE_L + HW).toFixed(3) + " нм", { color: "#94a3b8" });
  const conn = S.line(Array.from({ length: 16 }, () => [0, 0, 0]), { color: "#7df9ff", opacity: 0.95, segments: true });
  let got = {}, fe = {}, nm = 0;
  const cur = () => CHS.find((c) => c[0] === X.p.star) || CHS[0];
  const hits = (c, el) => ELM[el][1].map((w) => elDepth(el, w, c[2], c[3]) >= 0.06);
  function linesOf(c) { const out = []; for (const el of Object.keys(ELM)) for (const w of ELM[el][1]) out.push([w, elDepth(el, w, c[2], c[3]), el === "H" ? 0.9 * (1 + 1.4 * gH(c[2])) : w < 400 ? 1.2 : 0.4, 0]); return out; }
  function profile(c) { const Wp = feW(c[2], c[3]) / 1000, sg = Math.max(0.0075, Wp / (0.85 * 1.7725)); return { Wp, sg, dp: Wp / (sg * 1.7725) }; }
  function card() {
    const c = cur(), f = fe[c[0]], p = profile(c), Wd = 226, Hh = 84, cx = cardCv(S, "<h5>" + esc(c[1]) + "</h5><table><tr><td>Анги · T</td><td>" + esc(c[4]) + " · " + fmt.num(c[2], 4) + " K</td></tr><tr><td>Fe I 525.02: W</td><td><b>" + (f ? f.W.toFixed(2) + " пм" : "?") + "</b></td></tr><tr><td>[Fe/H] = lg(W / W☉)</td><td><b>" + (f ? (f.na ? "хэмжигдэхгүй" : sgn(f.feh, 2)) : "?") + "</b></td></tr><tr><td>Металлын хувь Z</td><td>" + (f && !f.na ? (1.34 * Math.pow(10, f.feh)).toPrecision(2) + " %" : "?") + "</td></tr></table><small>Fe I шугамын хэлбэр (доод зурвас). Будсан талбай = эквивалент өргөн W:</small>", Wd, Hh);
    cx.fillStyle = "#0a1120"; cx.fillRect(0, 0, Wd, Hh); const x0 = 8, pw = Wd - 16, yT = 12, yB = Hh - 14, X1 = (dl) => x0 + (dl + HW) / (2 * HW) * pw, Yf = (I) => yB - I * (yB - yT);
    cx.strokeStyle = "rgba(148,163,184,.4)"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(x0, yT); cx.lineTo(x0 + pw, yT); cx.moveTo(x0, yB); cx.lineTo(x0 + pw, yB); cx.stroke();
    cx.fillStyle = "rgba(125,249,255,.35)"; cx.beginPath(); cx.moveTo(x0, yT); for (let i = 0; i <= pw; i += 2) { const dl = -HW + 2 * HW * i / pw; cx.lineTo(x0 + i, Yf(1 - p.dp * Math.exp(-dl * dl / (p.sg * p.sg)))); } cx.lineTo(x0 + pw, yT); cx.closePath(); cx.fill();
    cx.strokeStyle = "#fbbf24"; cx.lineWidth = 1.8; cx.beginPath(); for (let i = 0; i <= pw; i += 2) { const dl = -HW + 2 * HW * i / pw, y = Yf(1 - p.dp * Math.exp(-dl * dl / (p.sg * p.sg))); if (i) cx.lineTo(x0 + i, y); else cx.moveTo(x0 + i, y); } cx.stroke();
    if (f && !f.na) { cx.strokeStyle = "#7df9ff"; cx.setLineDash([3, 2]); cx.strokeRect(X1(-f.W / 2000), yT, X1(f.W / 2000) - X1(-f.W / 2000), yB - yT); cx.setLineDash([]); }
    cx.fillStyle = "#cbd5e1"; cx.font = "9px Manrope, system-ui, sans-serif"; cx.textAlign = "left"; cx.fillText("1.0", x0 + 2, yT - 3); cx.fillText("0", x0 + 2, yB - 2); cx.textAlign = "center"; cx.fillText("525.02 нм ± 0.075 нм", Wd / 2, Hh - 3);
  }
  function apply() {
    const c = cur(), el = X.p.lamp, p = profile(c); star.setTemp(c[2]); star.u.uGain.value = sG(c[2]); sgl.material.uniforms.uCol.value.setRGB(...SP.tempRGB(c[2])); S.rename(star, c[1]); inb.mat.color.setRGB(...SP.tempRGB(c[2])).multiplyScalar(1.2);
    s1.temp(c[2]); s1.lines(linesOf(c)); s3.temp(c[2]); s3.lines([[FE_L, p.dp, p.sg, 0]]); s2.lines(el !== "none" && ELM[el] ? ELM[el][1].map((w) => [w, 1, 0.3, 0]) : []);
    m1.set("Одны спектр: " + c[1]); m2.set(el !== "none" && ELM[el] ? "Чийдэн: " + ELM[el][0] : "Чийдэн унтраалттай"); m3.set("Fe I 525.02 нм орчмын өндөр нарийвчлалтай спектр");
    const pos = conn.geometry.attributes.position, h = el !== "none" && ELM[el] ? hits(c, el) : []; for (let i = 0; i < 8; i++) { const w = h[i] ? ELM[el][1][i] : 0, x = w ? s1.x(w) : 0; pos.setXYZ(i * 2, x, w ? Y1 - 3.5 : 0, 0.02); pos.setXYZ(i * 2 + 1, x, w ? Y2 + 2.5 : 0, 0.02); } pos.needsUpdate = true; conn.geometry.computeBoundingSphere(); card(); S.V.wake();
  }
  function bars() { const ks = Object.keys(fe).filter((k) => !fe[k].na); if (ks.length) X.bars(ks.map((k) => { const c = CHS.find((q) => q[0] === k); return [c[1].replace(/ \(.*/, "").slice(0, 9), +fe[k].feh.toFixed(2), fe[k].feh < -1 ? "#7c3aed" : fe[k].feh < -0.2 ? "#2563eb" : "#f59e0b"]; })); }
  function check() { const nel = Object.keys(got).length, nfe = Object.keys(fe).filter((k) => !fe[k].na).length; if (nel >= 3) X.step(2); if (nfe >= 1) X.step(3);
    if (nel >= 4 && nfe >= 3) { X.step(4); X.result("Чийдэнгийн тод шугам одны спектрийн бараан шугамтай <b>яг ижил долгионы урт</b> дээр давхцвал тэр элемент одны агаар мандалд байна (Кирхгоф, Бунзен 1859). Нарнаас H, Na, Ca, Mg, Fe илэрсэн. Гелийн шугам Нар шиг одонд харагдахгүй — гели байхгүйдээ биш, 5 800 K-д өдөөгдөхгүйдээ; халуун Спикад (25 000 K) тод гарна. <b>Шугам байхгүй ≠ элемент байхгүй</b>: Сесилия Пэйн 1925 онд одод 73 % устөрөгч, 25 % гели, ердөө 1–2 % хүнд элементээс тогтдогийг ингэж нээсэн. Fe шугамын эквивалент өргөн металлын хэмжээг хэмжинэ: HD 140283 Нарнаас ≈ 250 дахин бага төмөртэй — орчлонгийн эхэн үед, суперновa хүнд элемент үйлдвэрлэж амжаагүй байхад төрсөн хамгийн өвгөн оддын нэг. Залуу одод ([Fe/H] > 0) өмнөх үеийн оддын «үнсээр» баяжсан хийнээс үүссэн."); } }
  return {
    goal: "Хүрч очих боломжгүй одны найрлагыг яаж мэдэх вэ? Одны гэрлийг призмээр задалж, бараан шугамуудыг лабораторийн <b>чийдэнгийн спектртэй</b> тулган ямар элемент байгааг тогтооно. Төмрийн шугамын <b>эквивалент өргөнөөс</b> металлын агуулга <b>[Fe/H]</b>-ийг Нартай харьцуулан хэмжинэ.",
    kit: ["Призмэн спектрограф: одны гэрэл → призм → спектрийн зурвас (380–720 нм)", "Харьцуулах чийдэн: H, He, Na, Ca, Mg, Fe (цацаргалтын шугам — дунд зурвас)", "Өндөр нарийвчлалтай суваг: Fe I 525.02 нм ± 0.075 нм (доод зурвас) ба шугамын хэлбэрийн график", "Бодит 8 од: Нар, металлаар ядуу өвгөн одод, халуун B од"],
    theory: "<b>Кирхгофын хууль:</b> халуун сийрэг хий тодорхой долгионы урттай тод шугам цацруулна; тэр хий тасралтгүй спектрийн өмнө байвал яг тэр долгионыг <b>шингээж</b> бараан шугам үүсгэнэ. Шугамын багц нь элемент бүрийн «хурууны хээ»: H 656.3 / 486.1 / 434.0 нм, Na 589.0 / 589.6 нм, Ca II 393.4 / 396.8 нм, Mg 516.7–518.4 нм.<br><b>Эквивалент өргөн W</b> — шугамын шингээсэн гэрэлтэй тэнцэх бүрэн хар тэгш өнцөгтийн өргөн (пм). Сул шугамд W нь шингээгч атомын тоотой шууд пропорциональ:<br><b>[Fe/H] = lg(W / W☉)</b>; [Fe/H] = −1 нь Нарнаас 10 дахин бага төмөр гэсэн үг.<br>Хүнд элементийн массын хувь: Z ≈ 1.34 % × 10<sup>[Fe/H]</sup> (Нар: X = 73.8 % H, Y = 24.9 % He, Z = 1.34 %).",
    safety: "Шугамын хүчийг хялбар загвараар тооцсон; G ангийн оддыг ижил температуртай гэж үзэж W-г шууд харьцуулсан (бодит шинжилгээнд температур, таталцал, өсөлтийн муруйг тооцно) — [Fe/H]-ийн алдаа ≈ ±0.1. Зурвас дээр шугамуудыг харагдахуйц өргөсгөсөн тул Na-ийн хос шугам нийлж харагдана. Призм, цацрагийн зам — бүдүүвч.",
    steps: ["Одоо сонго (эхлээд Нар). Дээд зурвас дээрх бараан шугамуудыг ажигла.", "Чийдэнгээ сонгоод «Чийдэнтэй тулгах» товчийг дар: давхацсан шугамыг цэнхэр зураас холбоно. Элемент илэрсэн үү?", "Нар дээр 3-аас доошгүй чийдэн (заавал He) туршаад, Спика дээр He-г давт.", "«Fe шугамын өргөнийг хэмжих» товчоор W ба [Fe/H]-ийг ол.", "3-аас доошгүй одны [Fe/H]-ийг хэмжиж харьцуул: аль од хамгийн «цэвэр» (өвгөн) вэ?"],
    params: [{ k: "star", n: "Од", opts: CHS.map((c) => [c[0], c[1] + " — " + c[4]]), v: "sun" }, { k: "lamp", n: "Харьцуулах чийдэн", opts: [...Object.keys(ELM).map((k) => [k, ELM[k][0]]), ["none", "Унтраах"]], v: "H" }],
    actions: [{ k: "match", n: "Чийдэнтэй тулгах", pri: true, icon: "plus" }, { k: "fe", n: "Fe шугамын өргөнийг хэмжих", pri: true, icon: "timer" }, { k: "home", n: "Спектрографыг харах", icon: "eye" }],
    chart: { x: "Од", y: "[Fe/H]", type: "line", series: [{ n: "", c: "#2563eb" }] },
    cols: ["Од", "Хэмжилт", "Үр дүн", "Дүгнэлт"],
    reset() { got = {}; fe = {}; nm = 0; apply(); S.frame({ center: [-6, 5, 0], w: 128, h: 54, dir: [0, 0.02, 1] }, 0); },
    onParam(k) { apply(); X.step(k === "star" ? 0 : 1); },
    onAction(k) {
      const c = cur(); if (k === "home") { S.frame({ center: [-6, 5, 0], w: 128, h: 54, dir: [0, 0.02, 1] }, 1); return; }
      if (k === "match") { const el = X.p.lamp; if (el === "none" || !ELM[el]) { X.note("Эхлээд харьцуулах чийдэнгээ асаа."); return; } const key = c[0] + ":" + el; if (got[key]) { X.note("Энэ од дээр энэ чийдэнг туршсан."); return; }
        const h = hits(c, el), n = h.filter(Boolean).length, N = h.length, yes = n * 2 >= N; got[key] = yes; X.row([c[1], ELM[el][0] + " чийдэн", n + " / " + N + " шугам давхцав", yes ? "илэрсэн" : n ? "сул ул мөр" : "шугам харагдахгүй" + (el === "He" ? " (хэт хүйтэн — өдөөгдөхгүй)" : c[2] > 12000 ? " (хэт халуун — иончлогдсон)" : " (маш бага)")]); X.step(1); check(); return; }
      if (fe[c[0]]) { X.note("Энэ одны Fe шугамыг хэмжсэн."); return; } nm++; const i = CHS.indexOf(c), Wt = feW(c[2], c[3]), Wm = Math.max(0, Wt * (1 + 0.02 * nz(i, 4)) + 0.015 * nz(i, 6)), na = Wt < 0.004;
      fe[c[0]] = { W: Wm, na, feh: na || Wm <= 0 ? 0 : lg(Wm / W_SUN) }; const f = fe[c[0]];
      X.row([c[1], "Fe I 525.02 нм: W", Wm.toFixed(Wm < 1 ? 3 : 2) + " пм", na ? "шугам алга: од хэт халуун, Fe иончлогдсон — [Fe/H] хэмжигдэхгүй" : "[Fe/H] = " + sgn(f.feh, 2) + " → Нарны " + fmt.num(Math.pow(10, f.feh) * 100, 2) + " % · Z ≈ " + (1.34 * Math.pow(10, f.feh)).toPrecision(2) + " %"]); bars(); card(); check();
    },
    read() { const c = cur(), el = X.p.lamp, f = fe[c[0]], h = el !== "none" && ELM[el] ? hits(c, el) : []; return [["Од", c[1]], ["Чийдэн", el !== "none" && ELM[el] ? ELM[el][0] : "унтраалттай"], ["Давхацсан шугам", h.length ? h.filter(Boolean).length + " / " + h.length : "—"], ["Fe I W", f ? f.W.toFixed(2) : "—", "пм"], ["[Fe/H]", f && !f.na ? sgn(f.feh, 2) : "—"], ["Туршсан чийдэн", String(Object.keys(got).length)]]; },
    snap: () => ({}), load() {},
  };
} };

/* ======================= бүртгэл ======================= */
L.sim("str", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
