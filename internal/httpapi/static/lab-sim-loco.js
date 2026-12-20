/* surgalt.mn — лабораторийн хөдөлгүүр «loco»: зүтгүүр, зүтгүүрийн аж ахуй (их сургуулийн «Зүтгүүр», «Зүтгүүрийн цахилгаан тоноглол»,
   «Галт тэрэгний тоормос» хөтөлбөр, депогийн дадлагын түвшин). Тоон өгөгдөл бүр — СУРГАЛТЫН УТГА (2ТЭ116, ТЭМ2, 25 кВ-ын зүтгүүрийн жишээгээр).
   diesel   — дизель-генераторын позицийн шинж: хянагчийн позиц бүрийн n ба P-ийн тохируулга, бүх горимын PI регулятор (изодром), ачааллын
              (чадлын) регулятор → өдөөлт, цэнэглэлтээр түлш хязгаарлагч (λ), зүтгэх генераторын сонгомол гадаад шинж (U-хязгаар · U·I = const ·
              I-хязгаар), ТЭД-ийн ачааллын шулуун ба талбар сулруулах ОП1/ОП2, Виллансын шугамаар g_e, туслах хэрэгцээ, огцом ачааллын сорил
   electric — 25 кВ 50 Гц цахилгаан зүтгүүр: пантограф, гол таслуур (VCB), DC холбоосыг урьдчилан цэнэглэх, 4QS (cos φ ≈ 1, 100 Гц пульсац,
              L₂C₂ шүүлтүүр), асинхрон моторын VVVF (тогтмол момент → тогтмол чадал → эргэлтийн моментын хязгаар), ШИМ-ийн горим (асинхрон,
              синхрон 9/5/3, блок), сэргээх тоормос ба тоормосны чоппер, EN 50163 / EN 50388 хүчдэлийн муж, нейтраль завсрыг туулах дүрэм
   trans    — дамжуулгын η-гинж (генератор · шулуутгагч · [инвертер] · мотор · араа), арааны дамжуулах тоо i → F = 2M·i·η/D ба v_max = π·D·n_max/i,
              6 тэнхлэгийн хий эргэлтийн динамик (creep-ийн муруй, тэнхлэгийн ачаалал буулт), Δv ба dω/dt-ээр хий эргэлт илрүүлэх хамгаалалт,
              дугуйн диаметрийн зөрүүгээс худал ажиллах, DC (бүлгийн) ба AC (тэнхлэг тус бүрийн) удирдлагын ялгаа
   airbrake — автомат агаарын тоормос: зүтгүүр + 10 вагоны тоормосны шугамын 1D хийн динамик (изотерм урсгал), машинистын кран (I–VI, тэнцүүлэх
              резервуар, реле хавхлага), ачааны агаар хуваарилагч (ажлын камер, нэмэлт хоослолт, ачааллын горим, яаралтай хурдасгуур), нөөц
              резервуар → тоормосны цилиндр, колодкийн шахалт ба тоормосны коэффициент ϑ, нягтын сорил, тоормосны долгион, нуугдмал гэмтэл
   circuit  — тогтмол гүйдлийн зүтгүүрийн хүчний ба 110 В-ын удирдлагын хэлхээ: 4 бүлэг ТЭД-ийн цуваа (С) → цуваа-зэрэгцээ (СП) → зэрэгцээ (П)
              бүлэглэл, пуск резисторын шат, талбар сулруулах ОП1–ОП3, реверсор, контакторын хүснэгт (развертка), хэт гүйдлийн ба газардлагын реле,
              аккумуляторын хүчдэл ба татах хүчдэл, seeded гэмтэл (ороомог тасарсан, блок-контакт, хянагчийн контакт, газардлага), вольтметр, мегаомметр
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (том тоног төхөөрөмжийг масштабтай загвараар). Загвар бүр тогтмол дэд алхамтай
   (dt ≤ 0.05), санамсаргүй тоо зөвхөн seed-тэй mulberry32. Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед, ≤ 10 Гц-ээр шинэчилнэ. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, GW = 9.81, PA = 1.013;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
function kill(o) { if (!o) return; o.parent?.remove(o); o.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) if (!mm.userData?.shared) { mm.map?.dispose?.(); mm.dispose?.(); } }); }
const at = (m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), m);
// x тэнхлэгийн дагуух цилиндр: байрлал дээрээс −x тийш len урттай
const cylX = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.rotation.z = Math.PI / 2; return m; };
function inst(X, geo, m, list, cols, parent) {
  const im = new T.InstancedMesh(geo, m, list.length), o = new T.Object3D();
  list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(q[6] || 0, q[7] || 0, q[8] || 0); o.scale.set(q[3] ?? 1, q[4] ?? 1, q[5] ?? 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (cols) im.setColorAt(i, X.col(cols[i % cols.length])); });
  im.instanceMatrix.needsUpdate = true; (parent || X.g).add(im); return im;
}
/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function box2(c, x, y, w, h, fill, stroke, lw = 2) { if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.strokeRect(x, y, w, h); } }
function line2(c, pts, col, lw = 2, dash) { c.strokeStyle = col; c.lineWidth = lw; if (dash) c.setLineDash(dash); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); if (dash) c.setLineDash([]); }
// манометр (1 эсвэл 2 зүүтэй): {g, set(v, v2)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, lo = o.min ?? 0, hi = o.max ?? 10, st = o.step || (hi - lo) / 5, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const ang = (v) => (-135 + 270 * (v - lo) / (hi - lo)) * D2R;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, ang(o.red) - Math.PI / 2, ang(hi) - Math.PI / 2); c.stroke(); }
  for (let v = lo; v <= hi + 1e-9; v += st / 5) { const a = ang(v), maj = Math.abs((v - lo) / st - Math.round((v - lo) / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = lo; v <= hi + 1e-9; v += st) { const a = ang(v); c.fillText(String(+v.toFixed(2)), Math.sin(a) * 80, -Math.cos(a) * 80); }
  c.font = F(19, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "бар", 0, 46); if (o.title) { c.font = F(17, 700); c.fillText(o.title, 0, 72); }
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.063; g.add(face);
  const mk = (cc, z) => { const ng = new T.BoxGeometry(0.02, r * 0.8, 0.006); ng.translate(0, r * 0.8 / 2 - r * 0.1, 0); const n = new T.Mesh(ng, X.mat(cc, { r: 0.4 })); n.position.z = z; g.add(n); return n; };
  const n1 = mk(o.c1 || "#dc2626", 0.072), n2 = o.two ? mk(o.c2 || "#111827", 0.078) : null;
  const cl = (v) => clamp(fin(v, lo), lo - 0.02 * (hi - lo), hi * 1.04);
  return { g, set(v, v2) { n1.rotation.z = -ang(cl(v)); if (n2 && v2 != null) n2.rotation.z = -ang(cl(v2)); } };
}
// бөөмсийн систем (ShaderMaterial, GLSL ES 1.0): нэг draw call, бөөм бүр өөрийн өнгө, тунгалаг, хэмжээтэй
function ptsys(X, n, o = {}) {
  const geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), pc = new Float32Array(n * 3), al = new Float32Array(n), sz = new Float32Array(n);
  geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("pcol", new T.BufferAttribute(pc, 3)); geo.setAttribute("alpha", new T.BufferAttribute(al, 1)); geo.setAttribute("psize", new T.BufferAttribute(sz, 1));
  const m = new T.ShaderMaterial({ uniforms: { uS: { value: o.scale || 700 } }, transparent: true, depthWrite: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: "attribute vec3 pcol; attribute float alpha; attribute float psize; uniform float uS; varying vec3 vC; varying float vA; void main(){ vC = pcol; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(psize * uS / max(0.2, -mv.z), 1.0, 96.0); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; gl_FragColor = vec4(vC, vA * (1.0 - r)); }" });
  const p = new T.Points(geo, m); p.frustumCulled = false; p.renderOrder = 6; (o.parent || X.g).add(p);
  return { p, pos, pc, al, sz, n, upd() { for (const k of ["position", "pcol", "alpha", "psize"]) geo.attributes[k].needsUpdate = true; } };
}
const hex3 = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
// энгийн текст хавтан (canvas) — бүтээхэд нэг удаа
function plate(X, lines, o = {}) { const t = X.text(lines, { w: o.w || 1.4, size: o.size || 44, color: o.color || "#0f172a", bg: o.bg || "#f8fafc" }); return t; }

const M = {};

/* ======================= diesel — дизель-генераторын позицийн шинж ======================= */
// z — цилиндрийн тоо, vee — V өнцөг (0 — мөрийн), D×S — цилиндрийн диаметр × явалт (м), Pn @ nn — нэрлэсэн чадал (кВт @ эрг/мин), n0 — сул явалт,
// np — позицийн тоо, J — дизель + генераторын инерц (кг·м²), Ug / Il — генераторын хүчдэл ба гүйдлийн хязгаар, vc / Ic — урт хугацааны горим (км/ц, А),
// Rm — нэг ТЭД-ийн эсэргүүцэл (Ом), pk — бүрэн чадлын цэнэглэлтийн илүүдэл даралт (бар), ttc — турбоны хоцрогдол (с), gi — индикаторын хувийн
// зарцуулалт (г/кВт·ц), Pm — механик алдагдал n_n-д (кВт), dev — гиперболоос хазайх (хуучин удирдлага), rr — хурдны даалгаврын налуу (эрг/мин/с)
const DG = {
  te116: { n: "2ТЭ116 төрлийн секц — 1А-5Д49 (16ЧН26/26, V16 45°), ГС-501А + шулуутгагч, 6 ТЭД", sh: "2ТЭ116 (1А-5Д49)", z: 16, vee: 45, D: 0.26, S: 0.26, Pn: 2250, nn: 1000, n0: 350, np: 15, J: 900, Ug: 700, Il: 6600, vc: 24, Ic: 4800, Rm: 0.025, pk: 1.65, ttc: 2.6, gi: 186, Pm: 205, aux: { base: 22, fan: 150, comp: 48 }, eta: 0.952, vmax: 100, dev: 0.02, rr: 60 },
  tem2: { n: "ТЭМ2 төрлийн маневрын — ПД1М (6ЧН31.8/33, мөрийн 6 цилиндр), МПТ-84/39, 6 ТЭД", sh: "ТЭМ2 (ПД1М)", z: 6, vee: 0, D: 0.318, S: 0.33, Pn: 883, nn: 740, n0: 300, np: 8, J: 420, Ug: 750, Il: 2800, vc: 11, Ic: 2300, Rm: 0.04, pk: 0.62, ttc: 1.8, gi: 196, Pm: 95, aux: { base: 12, fan: 55, comp: 30 }, eta: 0.93, vmax: 100, dev: 0.16, rr: 50 },
};
const DG_TOL = { n: 10, p: 3 }; // позицийн хүлцэл: ±10 эрг/мин, ±3 % (сургалтын утга)
const dgN = (D, k) => k <= 0 ? D.n0 : D.n0 + (D.nn - D.n0) * k / D.np;
const dgPset = (D, k) => k <= 0 ? 0 : D.Pn * Math.pow(dgN(D, k) / D.nn, 2.3);
const dgPm = (D, n) => D.Pm * Math.pow(Math.max(n, 1) / D.nn, 1.7);
const dgPhi = (x) => 1.4 * x / (0.4 + x); // ТЭД-ийн соронзлолтын муруй (Φ/Φ_н, x = I_f/I_н)
function dgPrep(D) { if (D.cE) return; const Pg = D.eta * D.Pn * 0.93, Uc = Pg * 1000 / D.Ic; D.cE = (Uc - D.Ic / 6 * D.Rm) / D.vc; D.Vh = D.z * Math.PI / 4 * D.D * D.D * D.S; D.Pin = (D.Pn + D.Pm) * 1.08; }
function dgUnit(seed, np = 15) {
  const r = rng(seed), u = { dn: [0], dp: [0], gi: 1 + 0.012 * r.g() }; np = clamp(Math.round(np) || 15, 3, 15);
  for (let k = 1; k <= 15; k++) { u.dn.push(Math.round(clamp(4 * r.g(), -8, 8))); u.dp.push(clamp(0.01 * r.g(), -0.022, 0.022)); }
  const bad = new Set(); while (bad.size < 3) bad.add(1 + Math.floor(r() * np)); // хүлцлээс гарах 3 позиц нь тухайн хянагчийн 1..np дотор (ТЭМ2: 8)
  let j = 0; for (const k of bad) { if (j++ % 2) u.dn[k] = (r() < 0.5 ? -1 : 1) * (13 + Math.floor(r() * 7)); else u.dp[k] = (r() < 0.5 ? -1 : 1) * (0.042 + 0.025 * r()); }
  return u;
}
function dgCtx(D, P) {
  const H = fin(+P.alt, 0), p0 = PA * Math.pow(1 - 2.2558e-5 * H, 5.2559), T0 = fin(+P.T0, 20);
  return { v: clamp(fin(+P.v, 0), 0, D.vmax), fan: P.fan || "auto", comp: !!P.comp, p0, T0, Kp: fin(+P.kp, 12), Ti: Math.max(0.1, fin(+P.ti, 1.2)), fw: !!P.fw };
}
const dgUl = (D, n) => D.Ug * Math.min(1, 0.45 + 0.7 * n / D.nn);
// сонгомол гадаад шинж: U-хязгаар · гипербол U·I = P_h · I-хязгаар (налуу хэсэг)
function dgUgen(D, I, Ph, Ul) {
  if (Ph <= 0) return 0;
  const Isc = D.Il * 1.1; let U = Ul;
  if (I > 1) { let Uh = Ph * 1000 / I; if (D.dev) { const Im = Math.sqrt(Ph * 1000 / Ul * D.Il), q = Math.log(I / Im); Uh *= 1 - D.dev * q * q; } U = Math.min(U, Uh); }
  if (I > D.Il) U = Math.min(U, Ph * 1000 / D.Il * (Isc - I) / (Isc - D.Il));
  return Math.max(0, U);
}
// 6 ТЭД зэрэгцээ: U = c_E·v·Φ(β·I_м) + I_м·R_м
function dgUload(D, v, I, beta) { const Im = I / 6, x = beta * Im / (D.Ic / 6); return D.cE * v * dgPhi(x) + Im * D.Rm; }
function dgOp(D, v, Ph, Ul, beta) { if (Ph <= 0) return 0; let a = 0, b = D.Il * 1.1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (dgUgen(D, m, Ph, Ul) > dgUload(D, v, m, beta)) a = m; else b = m; } return (a + b) / 2; }
const DG_BETA = [1, 0.6, 0.36];
function dgState(D, k = 0) { const n = dgN(D, 0); return { k, n, nref: n, h: 0.05, ig: 0.05, x: 0, pk: 0, I: 0, U: 0, b: 0, Pe: 0, Pi: 0, Pg: 0, Paux: 0, B: 0, lam: 9, ge: NaN, load: false, fanOn: false, t: 0, hlim: 1, smoke: false, fwT: 0, dn: 0, adj: {} }; }
// нэг дэд алхам: хурдны даалгавар → регулятор → рейк (λ-хязгаар) → дизель → өдөөлтийн регулятор → генератор/ТЭД → гол → турбо
function dgStep(D, UD, C, S, h) {
  const k = S.k, nT = dgN(D, k) + (k > 0 && !S.adj[k] ? UD.dn[k] : 0);
  S.nref += clamp(nT - S.nref, -D.rr * h, D.rr * h);
  const n = Math.max(S.n, 60), w = n * Math.PI / 30, e = (S.nref - S.n) / D.nn;
  S.ig = clamp(S.ig + C.Kp / C.Ti * e * h, 0, 1.08);
  const hc = clamp(C.Kp * e + S.ig, 0, 1.08), Pimax = D.Pin * n / D.nn;
  const Tk = C.T0 + 273.15 + 18 + 22 * S.pk / D.pk, mair = 0.92 * (C.p0 + S.pk) * 1e5 / (287 * Tk) * D.Vh * n / 120;
  const gi = D.gi * UD.gi * (1 + 0.3 * Math.max(0, 1.9 - S.lam) ** 2);
  const hl = clamp(mair * 3600 / (14.45 * 1.55) / gi * 1000 / Pimax, 0.04, 1.08); S.hlim = hl;
  S.h += (Math.min(hc, hl) - S.h) * Math.min(1, h / 0.12);
  const Pi = S.h * Pimax, Pe = Pi - dgPm(D, n);
  const Pset = dgPset(D, k) * (1 + (k > 0 && !S.adj[k] ? UD.dp[k] : 0)), nk = dgN(D, k);
  const hset = k > 0 ? (Pset + dgPm(D, nk)) / (D.Pin * nk / D.nn) : 0;
  S.smoke = S.h >= hl - 0.01 && S.n < S.nref - 8;
  if (k === 0 || !S.load) S.x += (0 - S.x) * Math.min(1, h / 0.5);
  else S.x = clamp(S.x + (S.smoke ? -0.3 : clamp(0.35 * (hset - S.h) / Math.max(hset, 0.1), -0.4, 0.15)) * h, 0, 1.25);
  const Ph = S.x * D.eta * Pset * 0.93, Ul = dgUl(D, n);
  const Iss = S.load ? dgOp(D, C.v, Ph, Ul, DG_BETA[S.b]) : 0;
  S.I += (Iss - S.I) * Math.min(1, h / 0.45);
  S.U = S.load ? dgUload(D, C.v, S.I, DG_BETA[S.b]) : 0; S.Pg = S.U * S.I / 1000;
  S.fwT += h;
  if (S.load && C.fw && S.fwT > 1.5) { if (S.U > 0.95 * Ul && S.b < 2 && C.v > 5) { S.b++; S.fwT = 0; } else if (S.U < 0.6 * Ul && S.b > 0) { S.b--; S.fwT = 0; } }
  if (!C.fw || !S.load) S.b = 0;
  S.fanOn = C.fan === "on" ? true : C.fan === "off" ? false : S.fanOn ? Pe > 0.35 * D.Pn : Pe > 0.5 * D.Pn;
  const r = n / D.nn; S.Paux = D.aux.base + (S.fanOn ? D.aux.fan * r * r * r : 0) + (C.comp ? D.aux.comp * r : 0) + 0.012 * S.Pg;
  const dn = ((Pe - S.Pg / D.eta - S.Paux) * 1000 / w) / D.J * h * 30 / Math.PI;
  S.dn = dn / h; S.n = clamp(S.n + dn, 0, D.nn * 1.2);
  const pkss = D.pk * Math.pow(Math.max(0, Pi / (D.Pn + D.Pm)), 1.15) * Math.pow(r, 0.4); S.pk += (pkss - S.pk) * Math.min(1, h / D.ttc);
  S.B = gi * Math.max(Pi, 0) / 1000; S.lam = S.B > 0.1 ? mair * 3600 / (14.45 * S.B) : 9;
  S.Pe = Pe; S.Pi = Pi; S.ge = Pe > 5 ? S.B * 1000 / Pe : NaN; S.t += h;
}

M.diesel = (X) => {
  const P = X.p;
  let seed = newSeed(), UD = dgUnit(seed), D = DG.te116, C = null, S = null, recs = [], recK = "", sweep = [], tr = null, trRes = null, theta = 0, stTime = 0, sim = 0, ss = { n: [], i: [] };
  const g10 = gate(10), gs = gate(5), low = isLow();
  /* ---- 3D: рама, генератор, турбо, регулятор, хянагч, самбар ---- */
  X.add(X.box(14.4, 0.3, 3.4, "#3f4650", { m: 0.4, r: 0.6 }), -0.4, 0, 0);
  X.tag(X.add(X.box(14.4, 0.06, 0.12, "#facc15", { r: 0.5 }), -0.4, 0.3, 1.66), "Дизель-генераторын рама (сургалтын масштаб ≈ 1:10)");
  const CY = 1.45;
  const genB = cylX(X, 1.0, 2.7, "#1e3a5f", { m: 0.45, r: 0.45, seg: 40 }); X.add(genB, 3.0, CY, 0);
  X.tag(genB, "Зүтгэх генератор (синхрон + шулуутгагч) — өдөөлтийг ачааллын регулятор удирдана");
  inst(X, new T.BoxGeometry(2.5, 0.08, 0.14), X.mat("#16324f", { m: 0.4 }), Array.from({ length: 14 }, (_, i) => { const a = i * TAU / 14; return [1.65, CY + Math.cos(a) * 1.02, Math.sin(a) * 1.02, 1, 1, 1, a, 0, 0]; }));
  X.add(X.box(2.6, CY - 0.35, 1.5, "#2b323c", { m: 0.4 }), 1.65, 0.3, 0);
  const fan = new T.Group(); X.add(fan, 3.08, CY, 0);
  fan.add(cylX(X, 0.25, 0.12, "#94a3b8", { m: 0.7 }));
  inst(X, new T.BoxGeometry(0.06, 0.8, 0.22), X.mat("#cbd5e1", { m: 0.6, r: 0.35 }), Array.from({ length: 8 }, (_, i) => [0, Math.cos(i * TAU / 8) * 0.45, Math.sin(i * TAU / 8) * 0.45, 1, 1, 1, i * TAU / 8, 0, 0.35]), null, fan);
  X.add(cylX(X, 0.16, 0.9, "#9ca3af", { m: 0.85, r: 0.25 }), 0.45, CY, 0);
  const turbo = new T.Group(); X.add(turbo, -5.9, 2.75, 0);
  { const sn = new T.Mesh(new T.TorusGeometry(0.34, 0.16, 14, 30), X.mat("#8b8f96", { m: 0.75, r: 0.35 })); sn.rotation.y = Math.PI / 2; turbo.add(sn);
    const sn2 = sn.clone(); sn2.position.x = 0.5; sn2.material = X.mat("#a4532a", { m: 0.5, r: 0.5 }); turbo.add(sn2); turbo.add(at(cylX(X, 0.2, 0.6, "#6b7280", { m: 0.7 }), 0.55, 0, 0)); }
  const tWheel = inst(X, new T.BoxGeometry(0.03, 0.3, 0.06), X.mat("#e5e7eb", { m: 0.8 }), Array.from({ length: 9 }, (_, i) => [-0.2, Math.cos(i * TAU / 9) * 0.12, Math.sin(i * TAU / 9) * 0.12, 1, 1, 1, i * TAU / 9, 0, 0]), null, turbo);
  X.tag(turbo, "Турбо цэнэглэгч + завсрын хөргөгч: p_k нь чадлыг хоцорч дагана (τ_тк) — цэнэглэлтээр түлш хязгаарлагч λ ≥ 1.55");
  const stack = X.cyl(0.17, 0.2, 1.0, "#4b5563", { m: 0.5, r: 0.5 }); X.add(stack, -5.65, 2.95, 0); X.tag(stack, "Яндан — утааны өнгө агаарын илүүдлийн коэффициент λ-аас хамаарна");
  const gov = new T.Group(); X.add(gov, -6.4, 0.3, 0.75);
  gov.add(X.box(0.62, 1.15, 0.62, "#1f4e3d", { m: 0.35, r: 0.5 }));
  const fly = new T.Group(); fly.position.y = 1.45; gov.add(fly);
  fly.add(X.cyl(0.03, 0.03, 0.4, "#d1d5db", { m: 0.8 })).position.y = -0.3;
  const flyArm = [-1, 1].map((s) => { const a = new T.Group(); a.position.y = 0.08; a.scale.x = s; fly.add(a); const rod = X.box(0.025, 0.3, 0.025, "#9ca3af", { m: 0.8 }); rod.position.y = -0.3; a.add(rod); const b = X.sphere(0.07, "#f59e0b", { m: 0.6, r: 0.3 }); b.position.y = -0.3; a.add(b); return a; });
  X.tag(gov, "Бүх горимын регулятор (центрифугийн мэдрэгч + серво, изодром): n_даалгавар позицоос; ачааллын (чадлын) регулятор өдөөлтийг тохируулна");
  // хянагч
  const ctl = new T.Group(); X.add(ctl, 6.3, 0.3, 1.0);
  ctl.add(X.rbox(1.1, 1.0, 0.9, 0.06, "#334155", { r: 0.5 }));
  const [dcv, dc] = canvas(512, 512), dtex = ctex(dcv);
  const dial = new T.Mesh(new T.CircleGeometry(0.42, 48), new T.MeshBasicMaterial({ map: dtex, toneMapped: false })); dial.rotation.x = -Math.PI / 2; dial.position.y = 1.012; ctl.add(dial);
  const hdl = new T.Group(); hdl.position.y = 1.03; ctl.add(hdl);
  hdl.add(at(X.box(0.07, 0.07, 0.42, "#111827", { m: 0.5 }), 0, 0, 0.21)); hdl.add(at(X.sphere(0.09, "#dc2626", { r: 0.3 }), 0, 0.05, 0.43));
  X.tag(hdl, "Машинистын хянагчийн гол бариул — дарж позицийг нэмнэ (дээд позицоос дараа нь 0)", () => setPos(S.k >= D.np ? 0 : S.k + 1));
  // самбар
  const pnl = new T.Group(); X.add(pnl, 4.3, 0.3, -1.25);
  pnl.add(X.box(4.0, 2.9, 0.12, "#1f2937", { r: 0.5 }));
  const scr = X.screen(2.6, 2.2, { px: 640, bg: "#06140d" }); scr.mesh.position.set(0.55, 1.6, 0.07); pnl.add(scr.mesh);
  const tach = gauge(X, { r: 0.42, min: 0, max: 1200, step: 200, unit: "эрг/мин", title: "n", red: 1100 }); tach.g.position.set(-1.45, 2.2, 0.1); pnl.add(tach.g);
  const pkG = gauge(X, { r: 0.42, min: 0, max: 2.5, step: 0.5, unit: "бар", title: "p_k" }); pkG.g.position.set(-1.45, 1.0, 0.1); pnl.add(pkG.g);
  X.tag(pnl, "Хэмжих самбар: эргэлт, цэнэглэлтийн даралт, U_г, I_г, түлшний зарцуулалт (тоолуур)");
  // ТЭД ачаалал
  const tedM = own(X, "#374151", { e: "#f97316", ei: 0, m: 0.5, r: 0.45 }), ted = X.box(1.8, 0.9, 1.1, tedM); X.add(ted, 4.1, 0.3, 1.05);
  inst(X, new T.CylinderGeometry(0.13, 0.13, 0.22, 18), X.mat("#4b5563", { m: 0.6 }), Array.from({ length: 6 }, (_, i) => [3.45 + (i % 3) * 0.65, 1.31, 0.8 + Math.floor(i / 3) * 0.5]));
  X.tag(ted, "Ачаалал: 6 зүтгэх мотор (ТЭД) зэрэгцээ — галт тэрэгний хурд v-ээр эсрэг ЦХХ тодорхойлогдоно (ОП1/ОП2 — талбар сулруулах)");
  X.wire([3.0, 1.0, 0.75], [3.6, 1.2, 1.0], "#111827", { sag: 0.4, r: 0.05 });
  const smoke = ptsys(X, low ? 360 : 900, { scale: 650 }), sAge = new Float32Array(smoke.n).fill(99), sLife = new Float32Array(smoke.n), sV = new Float32Array(smoke.n * 3), sr = rng(7);
  let sAcc = 0, sNext = 0;
  /* ---- хөдөлгүүрийн кинематик (V эсвэл мөрийн) ---- */
  let E3 = null; const dum = new T.Object3D(), vA = new T.Vector3(), vB = new T.Vector3(), vC = new T.Vector3(), Y1 = new T.Vector3(0, 1, 0);
  function buildEngine() {
    if (E3) kill(E3.g);
    const g = new T.Group(); X.g.add(g);
    const V = D.vee > 0, nb = V ? 2 : 1, per = D.z / nb, sp = V ? 0.62 : 0.8, x0 = -5.35, Ln = sp * per, ba = V ? D.vee / 2 * D2R : 0, r = 0.17, l = 0.56;
    g.add(at(X.box(Ln + 0.5, 1.0, V ? 1.7 : 1.15, "#4b5563", { m: 0.5, r: 0.45 }), x0 + Ln / 2, 0.3, 0));
    g.add(at(X.box(Ln + 0.4, 0.25, V ? 1.5 : 1.0, "#374151", { m: 0.5 }), x0 + Ln / 2, 0.05, 0));
    const blkM = own(X, "#94a3b8", { op: 0.18, r: 0.3 }), banks = [];
    for (let b = 0; b < nb; b++) {
      const ph = nb === 2 ? (b ? -ba : ba) : 0, dir = new T.Vector3(0, Math.cos(ph), Math.sin(ph)), bk = X.box(Ln + 0.3, 1.25, 0.66, blkM);
      bk.position.set(x0 + Ln / 2, CY + dir.y * 0.35, dir.z * 0.35); bk.rotation.x = ph; g.add(bk); banks.push({ ph, dir });
      const hd = X.box(Ln + 0.2, 0.3, 0.7, "#6b7280", { m: 0.5, r: 0.4 }); hd.position.set(x0 + Ln / 2, CY + dir.y * 1.05, dir.z * 1.05); hd.rotation.x = ph; g.add(hd);
      const rk = X.box(Ln, 0.06, 0.06, "#facc15", { m: 0.5 }); rk.position.set(x0 + Ln / 2, CY + dir.y * 1.28, dir.z * 1.28 + (b ? -0.2 : 0.2) * (nb === 2 ? 1 : 0)); g.add(rk); banks[b].rack = rk;
    }
    const nC = D.z, pis = new T.InstancedMesh(new T.CylinderGeometry(0.2, 0.2, 0.24, 18), X.mat("#cbd5e1", { m: 0.8, r: 0.3 }), nC);
    const rods = new T.InstancedMesh(new T.BoxGeometry(0.07, 1, 0.07), X.mat("#64748b", { m: 0.75, r: 0.35 }), nC);
    const pins = new T.InstancedMesh(new T.CylinderGeometry(0.075, 0.075, sp * 0.8, 12), X.mat("#b45309", { m: 0.6, r: 0.4 }), per);
    g.add(pis, rods, pins);
    g.add(at(cylX(X, 0.1, Ln + 0.4, "#9ca3af", { m: 0.85, r: 0.25 }), x0 + Ln + 0.2, CY, 0));
    // фаз: 4 тактын асаах дараалал (сургалтын): тохой бүр 720°/z-ээр шилжинэ
    const phase = Array.from({ length: per }, (_, i) => ((i * 3) % per) * TAU / per);
    E3 = { g, banks, nb, per, sp, x0, Ln, r, l, pis, rods, pins, phase };
    X.tag(g, `${D.sh}: ${D.z} цилиндр ${V ? `V ${D.vee}°` : "мөрийн"}, D×S = ${D.D * 1000}×${D.S * 1000} мм, V_h = ${nf(D.Vh * 1000, 0)} л — тунгалаг их биеэр поршень, шатун, тохой (кинематик 1/25 удаашруулсан)`);
    drawDial(); posEngine();
  }
  function posEngine() {
    const E = E3; if (!E) return; let ci = 0;
    for (let i = 0; i < E.per; i++) {
      const x = E.x0 + E.sp * (i + 0.5), th = theta + E.phase[i], cp = vA.set(x, CY + E.r * Math.cos(th), E.r * Math.sin(th));
      dum.position.copy(cp); dum.rotation.set(0, 0, Math.PI / 2); dum.scale.set(1, 1, 1); dum.updateMatrix(); E.pins.setMatrixAt(i, dum.matrix);
      for (let b = 0; b < E.nb; b++) {
        const bk = E.banks[b], a = th - bk.ph, d = E.r * Math.cos(a) + Math.sqrt(E.l * E.l - (E.r * Math.sin(a)) ** 2);
        const pp = vB.set(x, CY + bk.dir.y * d, bk.dir.z * d);
        dum.position.copy(pp); dum.rotation.set(bk.ph, 0, 0); dum.position.addScaledVector(bk.dir, 0.12); dum.updateMatrix(); E.pis.setMatrixAt(ci, dum.matrix);
        dum.position.copy(cp).add(pp).multiplyScalar(0.5); dum.rotation.set(0, 0, 0); dum.quaternion.setFromUnitVectors(Y1, vC.subVectors(pp, cp).normalize()); dum.scale.set(1, E.l, 1); dum.updateMatrix(); E.rods.setMatrixAt(ci, dum.matrix); dum.scale.set(1, 1, 1);
        ci++;
      }
      if (E.nb === 1) { /* мөрийн */ }
    }
    E.pis.instanceMatrix.needsUpdate = E.rods.instanceMatrix.needsUpdate = E.pins.instanceMatrix.needsUpdate = true;
    for (let b = 0; b < E.nb; b++) E.banks[b].rack.position.x = E.x0 + E.Ln / 2 + (S ? S.h : 0) * 0.3;
  }
  function drawDial() {
    const c = dc; c.clearRect(0, 0, 512, 512); c.fillStyle = "#e2e8f0"; c.beginPath(); c.arc(256, 256, 250, 0, TAU); c.fill();
    c.strokeStyle = "#334155"; c.lineWidth = 6; c.stroke();
    for (let k = 0; k <= D.np; k++) { const a = (-135 + 270 * k / D.np) * D2R - Math.PI / 2, x = 256 + Math.cos(a) * 200, y = 256 + Math.sin(a) * 200;
      txt(c, String(k), x, y, { f: F(D.np > 10 ? 30 : 38, 800), a: "center", c: k === 0 ? "#b91c1c" : "#0f172a" }); }
    txt(c, "ПОЗИЦ", 256, 330, { f: F(30, 800), a: "center", c: "#475569" }); dtex.needsUpdate = true;
  }
  /* ---- загвар, удирдлага ---- */
  function setPos(k) {
    if (!S) return; k = clamp(Math.round(k), 0, D.np); if (k === S.k) return;
    S.k = k; hdl.rotation.y = -(-135 + 270 * k / D.np) * D2R; stTime = 0; ss = { n: [], i: [] }; X.sync();
  }
  function settled() { return stTime > 2.5; }
  function chartFor(t) {
    if (t === "pos") return { x: "Позиц", y: "Чадал, кВт", type: "both", series: [{ n: "P_д хэмжсэн", c: "#dc2626" }, { n: "P_д паспорт", c: "#94a3b8" }, { n: "P_г = U·I", c: "#2563eb" }, { n: "P_тус", c: "#16a34a" }] };
    if (t === "ge") return { x: "P_д, кВт", y: "g_e, г/(кВт·ц)", type: "both", series: [{ n: "g_e (позицийн шинж)", c: "#7c3aed" }] };
    if (t === "tr") return { x: "t, с", y: "n, эрг/мин · P_г, кВт · λ×100", type: "line", series: [{ n: "n", c: "#dc2626" }, { n: "n_даалгавар", c: "#94a3b8" }, { n: "P_г", c: "#2563eb" }, { n: "λ×100", c: "#0f766e" }] };
    return { x: "I_г, А", y: "U_г, В", type: "both", series: [{ n: "Гадаад шинж (v шүүрдэлт)", c: "#2563eb" }, { n: "Гипербол U·I = P_h", c: "#94a3b8" }, { n: "Ажлын цэг", c: "#dc2626" }] };
  }
  function replot() {
    const t = P.chart || "ui"; X.chartCfg(chartFor(t)); X.plotClear();
    if (t === "ui" && sweep.length) { X.plotSet(0, sweep.map((q) => [q[0], q[1]])); X.plotSet(1, sweepHyp); }
    if (t === "pos") { const mine = recs.filter((r) => r.ty === P.ty && r.k > 0).sort((a, b) => a.k - b.k); X.plotSet(0, mine.map((r) => [r.k, r.Pe])); X.plotSet(1, Array.from({ length: D.np }, (_, i) => [i + 1, +dgPset(D, i + 1).toFixed(0)])); X.plotSet(2, mine.map((r) => [r.k, r.Pg])); X.plotSet(3, mine.map((r) => [r.k, r.Paux])); }
    if (t === "ge") { const mine = recs.filter((r) => r.ty === P.ty && r.Pe > 20).sort((a, b) => a.Pe - b.Pe); X.plotSet(0, mine.map((r) => [r.Pe, r.ge])); }
    if (t === "tr" && tr) { for (let s = 0; s < 4; s++) X.plotSet(s, tr.pts.map((q) => [q[0], q[s + 1]])); }
  }
  let sweepHyp = [];
  function doSweep() {
    if (S.k === 0) { X.note("0 позицод генератор өдөөгдөхгүй — позицийг нэмээд гадаад шинж авна", true); return; }
    const k = S.k, nk = dgN(D, k), Pset = dgPset(D, k), Ph = D.eta * Pset * 0.93, Ul = dgUl(D, nk);
    sweep = []; let vH0 = null, vH1 = null;
    for (let v = 0; v <= D.vmax + 1e-9; v += 2) {
      let b = 0, I = dgOp(D, v, Ph, Ul, DG_BETA[0]);
      if (P.fw) while (b < 2 && dgUload(D, v, I, DG_BETA[b]) > 0.95 * Ul) { b++; I = dgOp(D, v, Ph, Ul, DG_BETA[b]); }
      const U = dgUload(D, v, I, DG_BETA[b]), Pw = U * I / 1000; sweep.push([+I.toFixed(0), +U.toFixed(1), v, Pw, b]);
      if (Pw >= 0.95 * Ph) { if (vH0 == null) vH0 = v; vH1 = v; }
    }
    sweepHyp = []; const I0 = Ph * 1000 / Ul; for (let i = 0; i <= 24; i++) { const I = I0 + (D.Il - I0) * i / 24; sweepHyp.push([+I.toFixed(0), +(Ph * 1000 / I).toFixed(1)]); }
    X.setParam("chart", "ui"); replot();
    const Kr = vH0 != null && vH0 > 0 ? vH1 / vH0 : vH0 === 0 ? Infinity : NaN;
    X.row([`${k} (шинж)`, nf(nk, 0), nf(Pset, 0), nf(Ph, 0), "—", `${nf(Ul, 0)} max`, `${nf(I0, 0)}…${nf(D.Il, 0)}`, "—", "—", "—", `гипербол v = ${vH0 ?? "—"}…${vH1 ?? "—"} км/ц`]);
    X.step(3);
    X.result(`<b>Гадаад шинж, позиц ${k}</b>: U-хязгаар ${nf(Ul, 0)} В, гипербол P_h = ${nf(Ph, 0)} кВт (I = ${nf(I0, 0)}…${nf(D.Il, 0)} А), I-хязгаар ${nf(D.Il, 0)} А. ` +
      `Ачааллын (ТЭД) шулуун гиперболыг <b>v = ${vH0 ?? "—"}…${vH1 ?? "—"} км/ц</b> мужид огтолно — энэ мужид дизелийн чадал бүрэн ашиглагдана; ` +
      (Number.isFinite(Kr) ? `хурдны мужийн коэффициент K_v = v_max/v_min ≈ <b>${nf(Kr, 1)}</b>. ` : "") + (P.fw ? "ОП1/ОП2 (β = 0.6, 0.36) гиперболын мужийг өндөр хурд руу сунгана." : "<b>Талбар сулруулахгүй</b> бол өндөр хурдад U-хязгаарт хүрч чадал буурна — «ОП автомат»-ыг асааж харьцуул.") +
      (D.dev > 0.05 ? ` ${esc(D.sh)}-ийн хуучин (эсрэг компаундтай) удирдлагад шинж гиперболоос ${nf(D.dev * 100, 0)} % хүртэл хазайна.` : ""));
  }
  function record(auto) {
    if (!S) return null;
    if (!auto && !settled()) { X.note("Горим тогтворжоогүй байна (n, I тогтмол болтол 3–5 с хүлээ)", true); return null; }
    if (!auto && S.k > 0 && !S.load) { X.note("Позицийн шинжийг ачаалалтай (ТЭД залгасан) үед бүртгэнэ", true); return null; }
    const nz = rng(seed ^ (recs.length * 7919 + 13)), k = S.k, nk = dgN(D, k), pas = dgPset(D, k);
    const n = S.n + 1.5 * nz.g(), U = S.U * (1 + 0.003 * nz.g()), I = S.I * (1 + 0.003 * nz.g()), Pg = U * I / 1000, Pe = Pg / D.eta + S.Paux, B = S.B * (1 + 0.005 * nz.g());
    const dn = n - nk, dp = pas > 0 ? (Pe / pas - 1) * 100 : 0, okN = Math.abs(dn) <= DG_TOL.n, okP = k === 0 || Math.abs(dp) <= DG_TOL.p;
    const r = { ty: P.ty, k, n: +n.toFixed(0), Pe: +Pe.toFixed(0), Pg: +Pg.toFixed(0), Paux: +S.Paux.toFixed(0), U: +U.toFixed(0), I: +I.toFixed(0), pk: +S.pk.toFixed(2), B: +B.toFixed(1), ge: Pe > 5 ? +(B * 1000 / Pe).toFixed(0) : null, lam: +S.lam.toFixed(2), dn: +dn.toFixed(0), dp: +dp.toFixed(1), ok: okN && okP, adj: !!S.adj[k], fan: S.fanOn, comp: !!P.comp, alt: +P.alt || 0 };
    recs = recs.filter((q) => !(q.ty === r.ty && q.k === r.k && q.fan === r.fan && q.comp === r.comp && q.alt === r.alt)); recs.push(r); if (recs.length > 80) recs.shift();
    X.row([k, r.n, r.Pe, r.Pg, r.Paux, r.U, r.I, r.pk, r.B, r.ge ?? "—", k === 0 ? "сул явалт" : (r.ok ? "хүлцэлд" : `ГАРСАН: ${okN ? "" : `Δn ${dn > 0 ? "+" : ""}${r.dn} эрг/мин `}${okP ? "" : `ΔP ${dp > 0 ? "+" : ""}${r.dp} %`}`) + (r.adj ? " (тохируулсан)" : "")]);
    if (k === 0) X.step(0);
    if (!auto) { if ((P.chart || "ui") === "pos" || (P.chart || "ui") === "ge") replot(); evaluate(); }
    return r;
  }
  function evaluate() {
    const mine = recs.filter((r) => r.ty === P.ty && r.k > 0), ks = new Set(mine.map((r) => r.k));
    if (ks.size >= Math.ceil(D.np / 2)) X.step(1);
    const out = mine.filter((r) => !r.ok), allK = ks.size === D.np;
    if (allK && !out.length && mine.some((r) => r.adj)) X.step(2);
    const byK = (k) => mine.filter((r) => r.k === k).pop();
    const grp = (f) => { const a = new Map(); recs.filter((r) => r.ty === P.ty).forEach((r) => { const key = r.k; if (!a.has(key)) a.set(key, new Set()); a.get(key).add(f(r)); }); return [...a.values()].some((s) => s.size > 1); };
    if (grp((r) => `${r.fan}|${r.comp}|${r.alt}`)) X.step(5);
    const ge = mine.filter((r) => r.ge).sort((a, b) => a.ge - b.ge)[0];
    X.result(`<b>Позицийн шинж — ${esc(D.sh)}</b>: ${ks.size}/${D.np} позиц хэмжсэн. ` + (out.length ? `Хүлцлээс (n ±${DG_TOL.n} эрг/мин, P ±${DG_TOL.p} %) гарсан: <b style="color:#b91c1c">${out.map((r) => r.k).join(", ")}</b> — «Тохируулах»-аар регуляторын хурдны даалгавар/индуктив мэдрэгчийн тохиргоог засаад дахин хэмж.` : `<b style="color:#15803d">хэмжсэн бүх позиц хүлцэлд</b>.`) +
      (ge ? ` Хамгийн бага хувийн зарцуулалт <b>g_e = ${ge.ge} г/(кВт·ц)</b> (позиц ${ge.k}, P_д = ${ge.Pe} кВт); бага позицод механик алдагдлын хувь өсч g_e нэмэгдэнэ (Виллансын шугам).` : "") +
      (byK(D.np) ? ` Бүрэн позицод туслах хэрэгцээ ${byK(D.np).Paux} кВт = ${nf(byK(D.np).Paux / byK(D.np).Pe * 100, 1)} % P_д.` : ""));
  }
  function autoAll() {
    const Q = dgState(D), C2 = dgCtx(D, P); Q.adj = S.adj; Q.load = true; Q.n = S.n; let made = 0;
    for (let k = 0; k <= D.np; k++) {
      Q.k = k; for (let i = 0; i < 3200; i++) dgStep(D, UD, C2, Q, 0.01);
      const save = S; S = Q; stTime = 9; if (record(true)) made++; S = save;
    }
    stTime = 0; X.setParam("chart", "pos"); replot(); evaluate(); X.note(`${made} позиц v = ${nf(C2.v, 0)} км/ц-д автоматаар хэмжигдлээ (загварын 32 с / позиц)`);
  }
  function calibrate() {
    const bad = recs.filter((r) => r.ty === P.ty && r.k > 0 && !r.ok && !S.adj[r.k]);
    if (!bad.length) { X.note("Хүлцлээс гарсан хэмжигдсэн позиц алга — эхлээд позиц бүрийг бүртгэ", true); return; }
    bad.forEach((r) => { S.adj[r.k] = true; }); stTime = 0;
    X.note(`Позиц ${bad.map((r) => r.k).join(", ")}: хурдны даалгавар ба чадлын тохиргоог паспортод тааруулав — дахин хэмжиж баталгаажуул`);
  }
  function startTr() {
    if (!S.load) { S.load = true; X.act("load", { on: true }); }
    setPos(0); for (let i = 0; i < 600; i++) dgStep(D, UD, C, S, 0.01);
    setPos(D.np); tr = { t: 0, acc: 0, pts: [], k: D.np }; trRes = null; X.setParam("chart", "tr"); replot();
    X.note("Огцом ачааллын сорил: 0 → дээд позиц, 25 с бичлэг");
  }
  function finishTr() {
    const pts = tr.pts, last = pts[pts.length - 1], nF = last[2], PF = Math.max(1, last[3]);
    let dip = 0, lamMin = 9, ov = 0, tF = null, tS = 0, tP = null;
    for (const q of pts) { dip = Math.max(dip, q[2] - q[1]); lamMin = Math.min(lamMin, q[4] / 100); if (tF == null && q[2] >= nF - 0.5) tF = q[0]; if (tF != null) { ov = Math.max(ov, q[1] - nF); if (Math.abs(q[1] - nF) > 0.01 * nF) tS = q[0] - tF; } if (tP == null && q[3] >= 0.95 * PF) tP = q[0]; }
    const dpc = dip / nF * 100, ok = dpc <= 5 && tS <= 3;
    trRes = { dpc, tS, lamMin, ov, tP, ok }; X.step(4);
    X.row([`0→${tr.k} (сорил)`, nf(nF, 0), "—", nf(PF, 0), "—", "—", "—", "—", "—", "—", `Δn ${nf(dpc, 1)} %, t_s ${nf(tS, 1)} с, t₉₅ ${tP != null ? nf(tP, 1) : "—"} с, λ_min ${nf(lamMin, 2)}`]);
    X.result(`<b>Регуляторын динамик</b> (K_p = ${nf(C.Kp, 1)}, T_и = ${nf(C.Ti, 2)} с, даалгаврын налуу ${D.rr} эрг/мин/с): даалгавраас хамгийн их хоцрогдол <b>Δn = ${nf(dpc, 1)} %</b>, даалгавар тогтсоноос хойш ±1 % мужид орох хугацаа <b>t_s = ${nf(tS, 1)} с</b>, хэтрэлт ${nf(Math.max(0, ov), 0)} эрг/мин; P_г 95 %-д хүрэх хугацаа t₉₅ = ${tP != null ? nf(tP, 1) : "&gt; 25"} с; λ_min = ${nf(lamMin, 2)} ${lamMin < 1.65 ? "(цэнэглэлтийн корректор ажиллав — ачааллыг удаашруулж хар утааг хязгаарлав)" : ""}. ` +
      `Сургалтын шалгуур (ISO 8528-5-ын зарчмаар): Δn ≤ 5 %, t_s ≤ 3 с → ${ok ? '<b style="color:#15803d">тэнцсэн</b>' : '<b style="color:#b91c1c">тэнцээгүй</b>'}. ` +
      `K_p ихсэхэд хоцрогдол багасах боловч хэлбэлзэл өснө, T_и багасахад хэтрэлт өснө; t₉₅-ыг өдөөлтийн налуу ба турбоны хоцрогдол тодорхойлно.`);
  }
  /* ---- дүрслэл ---- */
  function draw(dt) {
    const n = S.n, wv = n / 60 * TAU / 25; theta = (theta + wv * dt) % (TAU * 1000);
    posEngine(); fan.rotation.x = theta * 0.8; tWheel.rotation.x += (S.pk / D.pk) * 25 * dt;
    fly.rotation.y += wv * 2 * dt; const sp = (12 + 48 * Math.min(1.2, n / D.nn) ** 2) * D2R; flyArm.forEach((a) => { a.rotation.z = sp; });
    tedM.emissiveIntensity = clamp(S.I / D.Il, 0, 1) * 0.9;
    tach.set(n); pkG.set(S.pk);
    // утаа: урсгал ∝ агаарын зарцуулалт, өнгө λ-аар
    const flow = 0.15 + 1.2 * n / D.nn * (1 + S.pk), dark = clamp((2.3 - S.lam) / 0.8, 0, 1), cA = [0.78, 0.8, 0.82], cB = [0.08, 0.08, 0.09];
    sAcc += dt * flow * (low ? 60 : 150);
    for (let i = 0; i < smoke.n; i++) {
      if (sAge[i] >= sLife[i] && sAcc >= 1) { sAcc -= 1; sAge[i] = 0; sLife[i] = 1.6 + sr() * 1.4; const j = i * 3; smoke.pos[j] = -5.65 + (sr() - 0.5) * 0.15; smoke.pos[j + 1] = 3.97; smoke.pos[j + 2] = (sr() - 0.5) * 0.15;
        sV[j] = 0.25 + sr() * 0.2; sV[j + 1] = 0.9 + flow * 0.8 + sr() * 0.3; sV[j + 2] = (sr() - 0.5) * 0.3; const c = [lerp(cA[0], cB[0], dark), lerp(cA[1], cB[1], dark), lerp(cA[2], cB[2], dark)]; smoke.pc[j] = c[0]; smoke.pc[j + 1] = c[1]; smoke.pc[j + 2] = c[2]; }
      const j = i * 3;
      if (sAge[i] < sLife[i]) { sAge[i] += dt; const f = sAge[i] / sLife[i]; smoke.pos[j] += sV[j] * dt; smoke.pos[j + 1] += sV[j + 1] * dt * (1 - 0.5 * f); smoke.pos[j + 2] += sV[j + 2] * dt; smoke.al[i] = (0.22 + 0.45 * dark) * (1 - f); smoke.sz[i] = 0.25 + f * 0.9; }
      else smoke.al[i] = 0;
    }
    if (sAcc > 3) sAcc = 3;
    smoke.upd();
  }
  function screen() {
    const s = [`ПОЗИЦ ${S.k}/${D.np}${S.load ? "" : "  (ачаалалгүй)"}${S.b ? `  ОП${S.b}` : ""}`, `n ${nf(S.n, 0)} / ${nf(S.nref, 0)} эрг/мин`, `P_д ${nf(S.Pe, 0)} кВт  h ${nf(S.h * 100, 0)} %`,
      `U_г ${nf(S.U, 0)} В  I_г ${nf(S.I, 0)} А`, `P_г ${nf(S.Pg, 0)}  P_тус ${nf(S.Paux, 0)} кВт`, `p_k ${nf(S.pk, 2)} бар  λ ${nf(Math.min(S.lam, 9), 2)}`, `B ${nf(S.B, 1)} кг/ц  g_e ${nf(S.ge, 0)}`];
    const key = s.join("|"); if (key === scr._k) return; scr._k = key;
    scr.set((c, W, H) => { s.forEach((l, i) => txt(c, l, 20, H * (i + 0.5) / s.length, { f: FM(i === 0 ? 30 : 32), c: i === 0 ? "#fde68a" : (i === 5 && S.lam < 1.7) ? "#fca5a5" : "#86efac" })); });
  }
  function apply(full) {
    const ty = DG[P.ty] ? P.ty : "te116", nd = DG[ty]; dgPrep(nd);
    if (full || nd !== D || !S) { D = nd; UD = dgUnit(seed, D.np); const adj = S && S._ty === ty ? S.adj : {}; S = dgState(D); S._ty = ty; S.adj = adj; S.load = false; X.act("load", { on: false }); hdl.rotation.y = 135 * D2R; buildEngine(); stTime = 0; tr = null; replot(); }
    C = dgCtx(D, P);
  }
  const I = {
    title: "Зүтгүүрийн дизель-генератор: позицийн шинж, регулятор, зүтгэх генераторын гадаад шинж",
    goal: "Дизель зүтгүүрийн секцийн дизель-генераторын <b>позиц бүрийн эргэлт n ба чадал P</b>-ийг хэмжиж паспортын хүснэгттэй тулгах, хүлцлээс гарсан позицийг тохируулах; бүх горимын <b>регулятор</b> ба ачааллын (чадлын) регуляторын ажиллагааг огцом ачааллаар шалгах; зүтгэх генераторын <b>гадаад шинж U(I)</b>-ийг (U-хязгаар · гипербол <b>U·I = const</b> · I-хязгаар) ТЭД-ийн ачааллын шулуунтай авах; <b>түлшний хувийн зарцуулалт g_e</b>, <b>цэнэглэлтийн даралт</b>, <b>туслах хэрэгцээний чадал</b>-ыг бүртгэж дүгнэх.",
    kit: ["Дизель-генератор: 2ТЭ116 төрлийн 1А-5Д49 (V16, 2250 кВт, 1000 эрг/мин) эсвэл ТЭМ2 төрлийн ПД1М (6 цилиндр, 883 кВт, 740 эрг/мин) — сургалтын утга", "Машинистын хянагч (15 / 8 позиц), бүх горимын регулятор + ачааллын регулятор (индуктив мэдрэгч)", "Зүтгэх генератор + шулуутгагч, 6 ТЭД (ачаалал), ОП1/ОП2 контактор", "Тахометр, цэнэглэлтийн манометр, U_г/I_г-ийн шунт ба вольтметр, түлшний тоолуур (жинлүүр)", "Хөргөлтийн сэнс, компрессор (туслах хэрэгцээ)"],
    theory: "<p><b>Позицийн шинж.</b> Хянагчийн позиц k бүрт регулятор хурдны даалгавар <b>n_k</b>-г (шугаман шатлал) ба чадлын даалгавар <b>P_k</b>-г тогтооно; дизелийн ашигтай ажиллах шугамын дагуу P_k ≈ P_н·(n_k/n_н)^2.3 (сургалтын). Регулятор нь <b>изодромтой PI</b>: h = K_p·Δn/n_н + (K_p/T_и)·∫Δn/n_н·dt, рейкийн серво τ ≈ 0.12 с. <b>Ачааллын регулятор</b> рейкийн байрлалыг h_k-тэй харьцуулж генераторын өдөөлтийг (x) өөрчилнө: h &lt; h_k — өдөөлт нэмнэ, h &gt; h_k — бууруулна ⇒ позиц бүрт P_д = P_k тогтмол.</p>" +
      "<p><b>Гол:</b> J·dω/dt = (P_д − P_г/η_г − P_тус)/ω; P_д = P_i − P_м(n), P_м ∝ n^1.7. <b>Цэнэглэлт:</b> p_k нь P_i-г τ_тк хоцрогдлоор дагана; агаар m_a = η_v·ρ_k·V_h·n/120 (4 тактын), <b>λ = m_a/(14.45·B)</b>. Цэнэглэлтийн корректор λ ≥ 1.55 байхаар рейкийг хязгаарлаж, өдөөлтийг бууруулна (хар утаа, хэт ачааллаас хамгаална).</p>" +
      "<p><b>Зүтгэх генераторын сонгомол шинж:</b> U = min(U_max, P_h/I) ба I &gt; I_max үед огцом унана. ТЭД (зэрэгцээ 6) нь U = c_E·v·Φ(β·I_м) + I_м·R_м ачааллын шулуун — v өсөхөд ажлын цэг гипербол дагуу I буурч U өснө; U_max-д хүрэхэд <b>талбар сулруулах</b> ОП1/ОП2 (β = 0.6, 0.36) хэрэгтэй. K_v = v_max/v_min — гиперболын ашиглалтын муж.</p>" +
      "<p><b>Түлш:</b> Виллансын шугам B = g_i·(P_д + P_м(n)), g_i ≈ 186 г/(кВт·ц) (5Д49, сургалтын) ⇒ <b>g_e = B/P_д</b> бага ачаалалд өснө. <b>Туслах хэрэгцээ</b>: хөргөлтийн сэнс ∝ n³, компрессор ∝ n, өдөөлт ≈ 1.2 % P_г — позицын чадал тогтмол тул туслах хэрэгцээ өсөхөд зүтгэх чадал (P_г) буурна. Өндөрт (Улаанбаатар ≈ 1350 м) агаарын нягт буурч λ багасна (ISO 3046-1-ийн зарчмаар чадлыг бууруулдаг). Хүлцэл: n ±10 эрг/мин, P ±3 % (сургалтын утга).</p>",
    safety: "Дизель асаахын өмнө тосны даралт, хөргөх шингэний түвшин, ачааллын (ТЭД) хэлхээний салгагч, газардуулгыг шалгаж, хүмүүсийг дизелийн өрөөнөөс гаргана. Ажиллаж буй дизелийн эргэх хэсэг, турбо, яндангийн (500 °C+) гадаргууд хүрэхгүй; чихэвч зүүнэ (&gt; 100 дБ(A)). Хэт эргэлтийн хамгаалалт (n_н·1.15), тосны даралтын реле, усны температурын релег хэзээ ч хаахгүй. Өндөр хүчдэлийн камерт (U_г 700 В хүртэл) зөвхөн дизелийг зогсоож, генераторыг өдөөлтгүй болгож, газардуулсны дараа орно. Яндангийн хийг битүү байранд гаргахгүй (CO, NO_x).",
    steps: ["Дизелийг 0 позицод ажиллуулж сул явалтын эргэлт, туслах хэрэгцээг бүртгэнэ", "Ачааллыг (ТЭД) залгаж позицийг нэг нэгээр нэмж, тогтворжсон үед n, U_г, I_г, p_k, B-г бүртгэнэ", "Паспорттой тулгаж хүлцлээс гарсан позицийг тохируулаад дахин хэмжиж баталгаажуулна", "Нэг позицод гадаад шинж U(I)-г авч гипербол ба ОП-ийн нөлөөг үнэлнэ", "Огцом ачааллын сорилоор регуляторын динамикийг (Δn, t, λ_min) үнэлнэ", "Туслах хэрэгцээ (сэнс, компрессор) ба өндрийн нөлөөг ижил позицод харьцуулна"],
    params: [
      { k: "ty", n: "Зүтгүүр / дизель-генератор", opts: Object.entries(DG).map(([k, d]) => [k, d.n]), v: "te116" },
      { k: "v", n: "Ачаалал: галт тэрэгний хурд v (ТЭД-ийн эсрэг ЦХХ)", u: "км/ц", min: 0, max: 100, step: 1, v: 24 },
      { k: "fw", n: "Талбар сулруулах ОП1/ОП2 автомат", bool: true, v: true },
      { k: "fan", n: "Хөргөлтийн сэнс", opts: [["auto", "Автомат (термостат)"], ["on", "Байнга асаалттай"], ["off", "Унтраалттай"]], v: "auto" },
      { k: "comp", n: "Компрессор ажиллаж байна", bool: true, v: false },
      { k: "alt", n: "Далайн түвшнээс дээш өндөр", u: "м", min: 0, max: 2000, step: 50, v: 1350 },
      { k: "T0", n: "Орчны агаарын температур", u: "°C", min: -40, max: 40, step: 1, v: 10 },
      { k: "kp", n: "Регуляторын өсгөлт K_p", min: 2, max: 40, step: 0.5, v: 12 },
      { k: "ti", n: "Изодромын хугацаа T_и", u: "с", min: 0.2, max: 5, step: 0.1, v: 1.2 },
      { k: "chart", n: "График", opts: [["ui", "Генераторын гадаад шинж U(I)"], ["pos", "Позицийн шинж P(k)"], ["ge", "Хувийн зарцуулалт g_e(P)"], ["tr", "Шилжилтийн процесс n(t)"]], v: "ui" },
    ],
    actions: [{ k: "up", n: "Позиц ▲", icon: "plus", pri: true }, { k: "dn", n: "Позиц ▼", icon: "minus" }, { k: "zero", n: "0 позиц", icon: "reset" }, { k: "load", n: "Ачаалал (ТЭД) залгах / салгах", icon: "zap" },
      { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "sweep", n: "Гадаад шинж авах", icon: "eye" }, { k: "auto", n: "Бүх позиц (автомат)", icon: "timer" }, { k: "cal", n: "Тохируулах", icon: "check" },
      { k: "step", n: "Огцом ачааллын сорил", icon: "play" }, { k: "new", n: "Өөр дизель-генератор (seed)", icon: "shuffle" }],
    chart: chartFor("ui"),
    cols: ["Позиц", "n, эрг/мин", "P_д, кВт", "P_г, кВт", "P_тус, кВт", "U_г, В", "I_г, А", "p_k, бар", "B, кг/ц", "g_e, г/кВт·ц", "Дүгнэлт"],
    view: { pos: [-0.4, 7.6, 16.4], target: [-0.4, 1.6, 0] },
    reset() { recs = []; sweep = []; sweepHyp = []; tr = null; trRes = null; S = null; apply(true); X.result(null); screen(); },
    onParam(k) {
      if (k === "ty") { apply(true); X.note(`${D.sh}: ${D.np} позиц, ${D.Pn} кВт @ ${D.nn} эрг/мин`); return; }
      if (k === "chart") { replot(); return; }
      apply(false); stTime = 0;
      if (k === "v" && +P.v > D.vmax) X.note(`${D.sh}-ийн дээд хурд ${D.vmax} км/ц`);
    },
    onAction(k) {
      if (!S) apply(true);
      if (k === "up") setPos(S.k + 1); else if (k === "dn") setPos(S.k - 1); else if (k === "zero") setPos(0);
      else if (k === "load") { if (S.k > 0 && !S.load) { X.note("Ачааллыг 0 позицод залгана (поездын контакторыг ачаалалтай залгахгүй)", true); return; } S.load = !S.load; X.act("load", { on: S.load }); stTime = 0; }
      else if (k === "rec") record(false);
      else if (k === "sweep") doSweep();
      else if (k === "auto") autoAll();
      else if (k === "cal") calibrate();
      else if (k === "step") startTr();
      else if (k === "new") { seed = newSeed(); UD = dgUnit(seed, D.np); recs = []; S.adj = {}; X.clearRows(); replot(); X.result(null); X.note(`Шинэ дизель-генератор (seed ${seed}) — позицийн тохиргооны хазайлт өөр`); }
    },
    tick(dt) {
      if (!S || !C) return; dt = Math.min(0.05, dt);
      const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
      for (let i = 0; i < n; i++) dgStep(D, UD, C, S, h);
      stTime = Math.abs(S.dn) < 3 && Math.abs(S.nref - dgN(D, S.k) - (S.k > 0 && !S.adj[S.k] ? UD.dn[S.k] : 0)) < 0.5 ? stTime + dt : 0;
      if (tr && !tr.done) { tr.t += dt; tr.acc += dt; if (tr.acc >= 0.1) { tr.acc = 0; const q = [+tr.t.toFixed(2), +S.n.toFixed(1), +S.nref.toFixed(1), +S.Pg.toFixed(0), +(Math.min(S.lam, 6) * 100).toFixed(0)]; tr.pts.push(q); if ((P.chart || "ui") === "tr") for (let s = 0; s < 4; s++) X.plot(s, q[0], q[s + 1]); }
        if (tr.t >= 25) { finishTr(); tr.done = true; } }
      if (gs(dt) && (P.chart || "ui") === "ui" && S.load) X.plotSet(2, [[+S.I.toFixed(0), +S.U.toFixed(1)]]);
      draw(dt); if (g10(dt)) screen();
    },
    read() {
      if (!S) return [];
      return [["Позиц", `${S.k} / ${D.np}`], ["Эргэлт n (даалгавар)", `${nf(S.n, 0)} (${nf(S.nref, 0)})`, "эрг/мин"], ["Дизелийн чадал P_д", nf(S.Pe, 0), "кВт"], ["Генератор U_г × I_г", `${nf(S.U, 0)} В × ${nf(S.I, 0)} А`],
        ["P_г / туслах P_тус", `${nf(S.Pg, 0)} / ${nf(S.Paux, 0)}`, "кВт"], ["Рейк h (λ-хязгаар)", `${nf(S.h * 100, 0)} % (${nf(S.hlim * 100, 0)} %)`], ["Өдөөлт x", nf(S.x, 2)], ["p_k · λ", `${nf(S.pk, 2)} бар · ${nf(Math.min(S.lam, 9), 2)}`],
        ["B · g_e", `${nf(S.B, 1)} кг/ц · ${nf(S.ge, 0)} г/(кВт·ц)`], ["Талбар", S.b ? `ОП${S.b} (β = ${DG_BETA[S.b]})` : "бүтэн"], ["Төлөв", settled() ? "тогтворжсон" : "шилжилтийн"]];
    },
    busy: () => !!S && (!settled() || !!(tr && !tr.done)),
    snap: () => ({ seed, k: S ? S.k : 0, load: S ? S.load : false, adj: S ? S.adj : {}, recs: recs.slice(-40) }),
    load(s) {
      if (!s || !Number.isFinite(+s.seed)) return; const sd = +s.seed >>> 0, ty = DG[P.ty] ? P.ty : "te116";
      // seed ба төрөл өөрчлөгдөөгүй бол дизелийг дахин угсрахгүй (1.2 с тутмын load бүр төлөв, 3D-г шинэчилж байсан) — adj, load, recs, позицийг л тааруулна
      if (sd !== seed || !S || S._ty !== ty) { seed = sd; apply(true); recK = ""; } else apply(false);
      S.adj = {}; if (s.adj && typeof s.adj === "object") for (let k = 1; k <= D.np; k++) if (s.adj[k] === true) S.adj[k] = true;
      if (S.load !== !!s.load) { S.load = !!s.load; stTime = 0; } X.act("load", { on: S.load });
      const NUM = ["n", "Pe", "Pg", "Paux", "U", "I", "pk", "B", "lam", "dn", "dp", "alt"];
      recs = Array.isArray(s.recs) ? s.recs.slice(-40).filter((r) => r && typeof r === "object" && DG[r.ty]).map((r) => { const q = { ty: r.ty, k: clamp(Math.round(fin(+r.k, 0)), 0, DG[r.ty].np), ok: !!r.ok, adj: !!r.adj, fan: !!r.fan, comp: !!r.comp };
        for (const f of NUM) q[f] = clamp(fin(+r[f], 0), -1e6, 1e6); q.ge = r.ge == null ? null : clamp(fin(+r.ge, 0), 0, 5000); return q; }) : [];
      setPos(clamp(Math.round(fin(+s.k, 0)), 0, D.np));
      const rk = JSON.stringify(recs); if (rk !== recK) { recK = rk; replot(); } // бүртгэл өөрчлөгдөөгүй бол графикийг (шилжилтийн бичлэгийг) цэвэрлэхгүй
    },
    dispose() { if (E3) kill(E3.g); E3 = null; },
  };
  return I;
};

/* ======================= electric — 25 кВ 50 Гц цахилгаан зүтгүүр: 4QS + VVVF ======================= */
// 4 тэнхлэгтэй (Bo-Bo) асинхрон хөтлөгчтэй зүтгүүр — сургалтын утга: зүтгэх хүч F_ст 300 кН, дугуйн чадал 4800 кВт, сэргээх тоормос 240 кН / 4800 кВт,
// U_d 2800 В, C_d 12 мФ, трансформатор 25 кВ / 1.5 кВ (4 зүтгэх ороомог), мотор p = 3, редуктор i = 4.2, дугуй D = 1.25 м, туслах хэрэгцээ 160 кВт
const EL = { Fst: 300, Pw: 4800, Fbr: 240, Pbr: 4800, v2: 100, vmax: 120, Ud: 2800, Cd: 0.012, k2: 16.67, D: 1.25, i: 4.2, p: 3, mL: 92, Paux: 160, Qm: 90, Pch: 3000, f2n: 1.1, In: 380,
  eta: { tr: 0.965, qs: 0.985, inv: 0.985, g: 0.975 }, LN: 150, sOT: 60, sVT: 60, sWarn: 400 };
EL.vb = 3.6 * EL.Pw / EL.Fst; EL.vbr = 3.6 * EL.Pbr / EL.Fbr;
const elFenv = (v) => v <= EL.vb ? EL.Fst : v <= EL.v2 ? 3.6 * EL.Pw / v : 3.6 * EL.Pw / v * (EL.v2 / v);
const elBenv = (v) => (v < 3 ? 0 : v < 8 ? EL.Fbr * (v - 3) / 5 : v <= EL.vbr ? EL.Fbr : 3.6 * EL.Pbr / v);
const thr = (P, e) => P >= 0 ? P / e : P * e; // чадлыг алдагдалтай блокоор дамжуулах (зүтгэлт: оролт = гаралт/η; тоормос: гаралт = оролт·η)
const elEtaM = (P) => { const x = Math.max(Math.abs(P) / EL.Pw, 0.02); return 1 / (1 + 0.012 / x + 0.015 + 0.025 * x); };
// нэг моторын VVVF төлөв: v (км/ц), F (кН, нийт), Ud (В) → {fr, fs, f2, U, phi, I, mode, N, m}
function elMotor(v, F, Ud) {
  const nm = v / 3.6 / (Math.PI * EL.D) * EL.i * 60, fr = EL.p * nm / 60, Umax = 0.78 * Math.max(Ud, 1), fb = EL.p * (EL.vb / 3.6 / (Math.PI * EL.D) * EL.i);
  const Tn = EL.Fst * EL.D / 2 / (EL.i * EL.eta.g) / 4, T = F * EL.D / 2 / (EL.i * (F >= 0 ? EL.eta.g : 1 / EL.eta.g)) / 4, tn = T / Tn;
  let phi = 1, fs = fr + EL.f2n * tn;
  for (let it = 0; it < 3; it++) { phi = fs <= fb ? 1 : fb / Math.max(fs, 1e-3); fs = fr + EL.f2n * tn / (phi * phi); }
  const U = Math.min(Umax, Umax * (Math.abs(fs) / fb) * 0.98 + Umax * 0.02 * Math.min(1, Math.abs(tn))), Id = 0.3 * EL.In * phi, Iq = 0.954 * EL.In * tn / phi;
  const af = Math.abs(fs), mode = af < 0.3 ? "—" : af < 25 ? "асинхрон ШИМ 450 Гц" : af < 38 ? "синхрон 9" : af < 47 ? "синхрон 5" : U < Umax * 0.985 ? "синхрон 3" : "блок (1 импульс)";
  const N = af < 25 ? Math.max(3, Math.round(450 / Math.max(af, 1))) : af < 38 ? 9 : af < 47 ? 5 : U < Umax * 0.985 ? 3 : 1;
  return { nm, fr, fs, f2: fs - fr, U, phi, I: Math.hypot(Id, Iq), Id, Iq, T, mode, N, m: U / Umax, Umax, fb };
}

M.electric = (X) => {
  const P = X.p;
  let E = null, rec = [], trail = [], nb = [], seed = newSeed();
  const g10 = gate(10), g2 = gate(2), g5 = gate(5), low = isLow(), XP = 2.5, KS = 15; // 1 дм = 1.5 м; пантографын толгой x = XP
  const st0 = () => ({ s: 0, v: 0, pan: 0, panCmd: false, vcb: false, Ud: 0, pc: 0, nv: 0, F: 0, P1: 0, Q: 0, cos: 1, I1: 0, P4: 0, Pinv: 0, Pch: 0, Paux: 0, Ein: 0, Eret: 0, Ech: 0, Eaux: 0, arcT: 0, arc: 0, sN: 2500, ev: [], inN: false, scen: null, trip: "", c: 0 });
  /* ---- 3D: зам, контактын сүлжээ ---- */
  X.add(X.box(16.4, 0.12, 3.0, "#8a8173", { r: 0.95 }), 0, 0, 0);
  X.add(X.box(16.4, 0.12, 1.9, "#6f6a62", { r: 0.95 }), 0, 0.1, 0);
  const slp = new T.InstancedMesh(new T.BoxGeometry(0.14, 0.06, 1.7), X.mat("#57534e", { r: 0.9 }), 42); X.g.add(slp);
  [-0.5, 0.5].forEach((z) => X.add(X.box(16.4, 0.06, 0.06, "#9ca3af", { m: 0.85, r: 0.3 }), 0, 0.22, z));
  const YW = 4.45, YM = 5.6, MS = 60;
  const mast = new T.InstancedMesh(new T.BoxGeometry(0.16, 6.1, 0.16), X.mat("#78716c", { m: 0.4, r: 0.6 }), 6), arm = new T.InstancedMesh(new T.BoxGeometry(0.06, 0.06, 2.1), X.mat("#a8a29e", { m: 0.6 }), 6);
  const cw = new T.InstancedMesh(new T.BoxGeometry(1, 0.035, 0.035), X.mat("#b45309", { m: 0.8, r: 0.3 }), 6), drp = new T.InstancedMesh(new T.BoxGeometry(0.015, 1, 0.015), X.mat("#a8a29e", { m: 0.6 }), 30);
  X.g.add(mast, arm, cw, drp); X.add(X.box(16.4, 0.03, 0.03, "#92400e", { m: 0.8 }), 0, YM, 0);
  X.tag(mast, "Контактын сүлжээний тулгуур (алхам ≈ 60 м), контактын утас (зигзаг ±300 мм) ба зөөгч трос, дэгээ (25 кВ 50 Гц)");
  const neut = new T.Group(); X.g.add(neut);
  const nW = X.box(EL.LN / KS, 0.045, 0.05, "#64748b", { m: 0.5 }); nW.position.set(EL.LN / KS / 2, YW - 0.03, 0); neut.add(nW);
  const insM = X.mat("#7c2d12", { r: 0.5 }); [0, EL.LN / KS].forEach((x) => { const s = X.box(0.5, 0.12, 0.12, insM); s.position.set(x, YW - 0.06, 0); neut.add(s); });
  X.tag(nW, "Нейтраль (фаз тусгаарлах) завсар ≈ 150 м: хоёр фазын хооронд хүчдэлгүй хэсэг, хоёр үзүүрт секцийн тусгаарлагч");
  const mkSign = (t, bg, fg) => { const g = new T.Group(); g.add(at(X.box(0.08, 3.0, 0.08, "#374151"), 0, 0, 0)); const pl = X.text(t, { w: 1.3, size: 44, color: fg, bg }); pl.position.set(0, 3.25, 0.05); g.add(pl); X.g.add(g); return g; };
  const sgW = mkSign("АНХААР\nНЕЙТРАЛЬ", "#fde047", "#111827"), sgOT = mkSign("ГҮЙДЭЛ\nТАСЛА", "#ffffff", "#111827"), sgVT = mkSign("ГҮЙДЭЛ\nЗАЛГА", "#111827", "#ffffff");
  X.tag(sgOT, "«Гүйдэл тасла» тэмдэг: энд хүрэхээс өмнө зүтгэлтийг 0 болгож гол таслуурыг таслана"); X.tag(sgVT, "«Гүйдэл залга» тэмдэг: пантограф нейтраль завсрыг бүрэн өнгөрсний дараа гол таслуурыг залгана");
  /* ---- зүтгүүр ---- */
  const LX0 = -7.5, LX1 = 4.5, FL = 1.35;
  X.add(X.box(LX1 - LX0, 0.35, 2.0, "#1f2937", { m: 0.4 }), (LX0 + LX1) / 2, FL - 0.35, 0);
  const body = X.rbox(LX1 - LX0, 1.85, 2.0, 0.18, own(X, "#dc2626", { op: 0.16, r: 0.4 })); X.add(body, (LX0 + LX1) / 2, FL, 0); body.renderOrder = 5;
  X.add(X.box(LX1 - LX0 - 0.2, 0.05, 2.02, "#f8fafc", { r: 0.5 }), (LX0 + LX1) / 2, FL + 0.55, 0);
  const BG = [-5.4, 2.4], AX = [];
  BG.forEach((x) => { X.tag(X.add(X.box(2.7, 0.35, 1.5, "#374151", { m: 0.5 }), x, 0.55, 0), "Тэрэг (2 тэнхлэг): тэнхлэг бүрт тусдаа асинхрон зүтгэх мотор ба инвертер"); AX.push(x - 0.85, x + 0.85); });
  const wheel = new T.InstancedMesh(new T.CylinderGeometry(0.42, 0.42, 0.1, 24), X.mat("#4b5563", { m: 0.8, r: 0.35 }), 8); X.g.add(wheel);
  const spoke = new T.InstancedMesh(new T.BoxGeometry(0.7, 0.04, 0.11), X.mat("#e5e7eb", { m: 0.6 }), 8); X.g.add(spoke);
  inst(X, new T.CylinderGeometry(0.3, 0.3, 0.75, 18), X.mat("#1e40af", { m: 0.5, r: 0.4 }), AX.map((x, i) => [x + (i % 2 ? -0.42 : 0.42), 0.68, 0.15, 1, 1, 1, Math.PI / 2, 0, 0]));
  const trf = X.box(2.4, 0.75, 1.6, "#0f766e", { m: 0.4, r: 0.5 }); X.add(trf, -1.5, 0.55, 0); X.tag(trf, "Зүтгэх трансформатор 25 кВ / 4 × 1.5 кВ (+ туслах ороомог), тосон хөргөлттэй");
  const qs = X.box(1.4, 1.5, 0.55, "#334155", { r: 0.5 }); X.add(qs, -2.6, FL, 0.62); X.tag(qs, "4QS — дөрвөн квадрантын импульсийн шулуутгагч (IGBT): сүлжээний гүйдлийг хүчдэлтэй фазад байлгаж U_d-г тогтоно, сэргээх үед урвуу ажиллана");
  const caps = inst(X, new T.CylinderGeometry(0.13, 0.13, 0.9, 16), X.mat("#475569", { m: 0.5 }), Array.from({ length: 6 }, (_, i) => [-4.0 + (i % 3) * 0.32, FL, -0.1 + Math.floor(i / 3) * 0.32]));
  X.tag(caps, "DC холбоос: C_d = 12 мФ, U_d = 2800 В; 100 Гц-ийн L₂C₂ цуваа резонансын шүүлтүүр");
  const inv = X.box(1.3, 1.5, 0.55, "#3730a3", { r: 0.5 }); X.add(inv, -4.9, FL, -0.62); X.tag(inv, "Зүтгэх инвертер (VVVF): ШИМ-ээр U/f-г удирдана — асинхрон → синхрон → блок горим");
  const inv2 = inv.clone(); X.add(inv2, 0.6, FL, -0.62);
  const resM = own(X, "#57534e", { e: "#ef4444", ei: 0, m: 0.5 }), res = X.box(2.0, 0.3, 1.3, resM); X.add(res, -5.2, FL + 1.85, 0); X.tag(res, "Тоормосны резистор (чоппероор): сүлжээ энерги хүлээн авахгүй үед сэргээх тоормосны энергийг дулаан болгоно");
  const vcbM = own(X, "#7f1d1d", { e: "#ef4444", ei: 0.8, r: 0.4 }), vcbG = new T.Group(); X.add(vcbG, 0.8, FL + 1.85, 0);
  vcbG.add(X.cyl(0.09, 0.12, 0.4, "#e7e5e4", { r: 0.3 })); vcbG.add(at(X.box(0.55, 0.28, 0.35, vcbM), 0, 0.4, 0));
  X.tag(vcbG, "Гол таслуур (вакуум, VCB) — дарж залгах / таслах", () => I.onAction("vcb", true));
  // пантограф (хагас): доод ба дээд гар, толгой
  const PV = [XP + 0.75, FL + 2.0, 0], pan = new T.Group(); X.add(pan, PV[0], PV[1], PV[2]);
  [-0.5, 0.5].forEach((z) => pan.add(at(X.cyl(0.07, 0.09, 0.15, "#e7e5e4"), 0, -0.15, z)));
  const la = new T.Group(); pan.add(la); const lam = X.box(1, 0.05, 0.05, "#9ca3af", { m: 0.8 }); lam.geometry.translate(0.5, 0, 0); la.add(lam); lam.scale.set(1, 1, 1);
  const ua = new T.Group(); pan.add(ua); const uam = X.box(1, 0.04, 0.04, "#cbd5e1", { m: 0.8 }); uam.geometry.translate(0.5, 0, 0); ua.add(uam);
  const head = new T.Group(); pan.add(head); head.add(X.box(0.12, 0.06, 1.25, "#1f2937", { m: 0.4 }));
  const L1 = 1.25, L2 = 1.25;
  X.tag(pan, "Пантограф (хагас): шахсан агаараар өргөнө (≈ 6 с), толгойн шахах хүч ≈ 70 Н — дарж өргөх / буулгах", () => I.onAction("pan", true));
  const arcM = new T.MeshBasicMaterial({ color: X.col("#c4b5fd"), transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const arc = new T.Mesh(new T.SphereGeometry(0.22, 14, 10), arcM); arc.visible = false; X.g.add(arc);
  // энергийн урсгал: замууд
  const PATHS = [[[XP, YW, 0], [XP + 0.1, FL + 2.0, 0], [0.8, FL + 2.2, 0], [0.3, FL + 1.85, 0.5], [-1.5, 1.0, 0.3], [-2.6, FL + 0.7, 0.62], [-3.7, FL + 0.5, 0.05], [-4.9, FL + 0.7, -0.62], [-5.4, 0.68, 0.15]],
    [[XP, YW, 0], [XP + 0.1, FL + 2.0, 0], [0.8, FL + 2.2, 0], [0.3, FL + 1.85, 0.5], [-1.5, 1.0, 0.3], [-2.6, FL + 0.7, 0.62], [-3.7, FL + 0.5, 0.05], [0.6, FL + 0.7, -0.62], [2.4, 0.68, 0.15]],
    [[-3.7, FL + 0.5, 0.05], [-4.4, FL + 1.4, 0], [-5.2, FL + 2.0, 0]]].map((pts) => { const v = pts.map((p) => new T.Vector3(...p)), c = [0]; for (let i = 1; i < v.length; i++) c.push(c[i - 1] + v[i].distanceTo(v[i - 1])); return { v, c, L: c[c.length - 1] }; });
  const NP = low ? 120 : 260, fl = ptsys(X, NP, { add: true, scale: 600 }), fU = new Float32Array(NP), fP = new Uint8Array(NP), fr = rng(11);
  for (let i = 0; i < NP; i++) { fU[i] = fr(); fP[i] = i % 2; }
  const _pv = new T.Vector3();
  function pathAt(pa, u, out) { const d = clamp(u, 0, 1) * pa.L; let i = 1; while (i < pa.c.length - 1 && pa.c[i] < d) i++; const t = (d - pa.c[i - 1]) / Math.max(1e-6, pa.c[i] - pa.c[i - 1]); return out.copy(pa.v[i - 1]).lerp(pa.v[i], t); }
  /* ---- самбарууд ---- */
  const scopeD = X.device({ w: 3.6, h: 2.5, d: 0.4, color: "#cbd5e1", screen: { w: 3.3, h: 2.05, px: 720, bg: "#04140c", y: 1.32 }, label: "" }); X.add(scopeD.g, -4.4, 3.2, -3.3); X.tag(scopeD.g, "Осциллограф: моторын шугамын хүчдэл (ШИМ) ба гүйдэл / сүлжээний U₁, I₁ / DC холбоосын хүчдэл");
  const stD = X.device({ w: 3.9, h: 2.5, d: 0.4, color: "#cbd5e1", screen: { w: 3.6, h: 2.05, px: 720, bg: "#06140d", y: 1.32 }, label: "" }); X.add(stD.g, 0.0, 3.2, -3.3); X.tag(stD.g, "Машинистын дэлгэц: хүчдэл, гүйдэл, cos φ, U_d, хурд, нейтраль хүртэлх зай");
  /* ---- загвар ---- */
  const inN = (s) => s >= E.sN && s <= E.sN + EL.LN;
  function ev(code, txt0, bad) { E.ev.push({ code, t: txt0, bad: bad || 0, s: Math.round(E.s - E.sN) }); X.note(txt0, bad > 0); }
  function step(h) {
    const Pc = P, Uc0 = fin(+Pc.Uc, 25), nIn = inN(E.s), Uc = nIn ? 0 : Uc0;
    if (nIn !== E.inN) {
      if (nIn) { const load = Math.abs(E.P4) > 60; if (E.scen) E.scen.vin = E.v * 3.6;
        if (E.vcb && load) { E.arcT = 1.3; ev("arcL", `НУМ! Ачаалалтай (P = ${nf(E.P4, 0)} кВт) нейтраль завсарт орлоо — секцийн тусгаарлагч түлэгдэж, хоёр фазыг нумаар холбох аюултай`, 2); }
        else if (E.vcb) { E.arcT = 0.5; ev("arc0", "Гол таслуур залгаатай нейтральд орлоо — трансформаторын сул явалтын гүйдэл тусгаарлагч дээр нумтай тасарлаа", 1); }
        else ev("okIn", "Нейтраль завсарт гол таслуур тасархай орлоо — зөв", 0); }
      else if (E.scen) E.scen.vout = E.v * 3.6;
      E.inN = nIn;
    }
    if (E.scen && !E.scen.otW && E.s >= E.sN - EL.sOT) { E.scen.otW = 1; if (E.vcb) X.note("«ГҮЙДЭЛ ТАСЛА» тэмдэг: гол таслуурыг таслах ёстой байсан!", true); }
    E.pan = clamp(E.pan + (E.panCmd ? h / 6 : -h / 4), 0, 1); const panUp = E.pan > 0.985;
    if (E.vcb && !panUp) { E.vcb = false; E.trip = "пантограф буув"; if (Math.abs(E.P4) > 60) { E.arcT = 1; ev("panL", "Пантографыг ачаалалтай буулгав — контактын утас, толгойн нүүрс нумаар гэмтэнэ", 2); } X.act("vcb", { on: false }); }
    if (E.vcb && Uc0 > 29) { E.vcb = false; E.trip = "хэт хүчдэл (> 29 кВ, EN 50163 U_max2)"; X.act("vcb", { on: false }); X.note("Хэт хүчдэлийн хамгаалалт: гол таслуур тасарлаа", true); }
    if (E.vcb && Uc < 17.5) { E.nv += h; if (E.nv > 0.4) { E.vcb = false; E.trip = nIn ? "хүчдэлгүй (нейтраль)" : "дутуу хүчдэл (< 17.5 кВ)"; X.act("vcb", { on: false }); } } else E.nv = 0;
    // DC холбоос: урьдчилсан цэнэглэлт → 4QS
    const live = E.vcb && Uc > 0, U2pk = Uc * 1000 / EL.k2 * Math.SQRT2;
    if (live) E.pc += h; else E.pc = 0;
    const ready = live && E.pc > 1.5 && E.Ud > 2600, vk = E.v * 3.6;
    const aU = clamp((Uc0 - 17.5) / 5, 0, 1), aR = (Pc.rec ? clamp((29 - Uc0) / 1.5, 0, 1) : 1) * clamp((3450 - E.Ud) / 150, 0, 1);
    const c = clamp(fin(+Pc.ctl, 0), -100, 100) / 100; E.c = c;
    const Fcmd = ready && E.Ud < 3500 ? (c > 0 ? c * elFenv(Math.max(vk, 0.1)) * aU : c * elBenv(vk) * aR) : 0;
    E.F += clamp(Fcmd - E.F, -80 * h, 80 * h); if (!ready && Math.abs(E.F) > 0) E.F *= Math.exp(-h / 0.05);
    const Pw = E.F * E.v, Psh = thr(Pw, EL.eta.g), Pm = thr(Psh, elEtaM(Psh)); E.Pinv = thr(Pm, EL.eta.inv);
    E.Paux = live ? EL.Paux : 0;
    if (live && E.pc < 1.2) { E.P4 = 0; E.Ud += (U2pk - E.Ud) * Math.min(1, h / 0.35); }
    else if (ready || (live && E.pc >= 1.2)) {
      let p4 = E.Pinv + 0.6 * (EL.Ud - E.Ud); const pmax = 6000 * aU + 400; p4 = clamp(p4, Pc.rec ? -6000 : 0, pmax); E.P4 = p4;
    } else E.P4 = 0;
    E.Pch = E.Ud > 3150 ? EL.Pch * clamp((E.Ud - 3150) / 150, 0, 1) : 0;
    const dE = (E.P4 - E.Pinv - E.Pch) * 1000 * h - (E.vcb ? 0 : E.Ud * E.Ud / 2.5e4 * h); // салгасан үед цэнэг алдагдал (сургалтын)
    E.Ud = Math.max(0, Math.sqrt(Math.max(0, E.Ud * E.Ud + 2 * dE / EL.Cd)));
    const Pac = thr(E.P4, EL.eta.qs); E.P1 = live ? thr(Pac, EL.eta.tr) + E.Paux : 0;
    E.Q = live ? EL.Qm * (Uc / 25) ** 2 : 0; const S1 = Math.hypot(E.P1, E.Q); E.cos = S1 > 1 ? E.P1 / S1 : 1; E.I1 = live ? S1 / Uc : 0;
    if (E.P1 > 0) E.Ein += E.P1 * h / 3600; else E.Eret -= E.P1 * h / 3600; E.Ech += E.Pch * h / 3600; E.Eaux += E.Paux * h / 3600;
    const m = EL.mL + fin(+Pc.mt, 2000), w0 = 1.0 + 0.012 * vk + 0.0002 * vk * vk, W = (E.v > 0.01 ? m * GW * w0 / 1000 : 0);
    E.v = Math.max(0, E.v + (E.F - W) / (m * 1.06) * h); if (E.v <= 0 && E.F < 0) E.F = 0; E.s += E.v * h;
    if (E.arcT > 0) E.arcT -= h;
  }
  /* ---- дүрслэл ---- */
  const dum = new T.Object3D();
  // кадр бүрт шинэ массив/өнгө үүсгэхгүйн тулд урьдчилан бэлдсэн тогтмолууд
  const SGN = [[sgW, -EL.sWarn], [sgOT, -EL.sOT], [sgVT, EL.LN + EL.sVT]], WZ = [-0.72, 0.72], C_ON = X.col("#22c55e"), C_OFF = X.col("#ef4444"), H_TR = hex3("#fbbf24"), H_RG = hex3("#22c55e"), H_CH = hex3("#ef4444");
  function draw(dt) {
    const s = E.s, wx = (sg) => XP + (sg - s) / KS;
    const sp = 0.4, off = ((s / KS) % sp + sp) % sp;
    for (let i = 0; i < 42; i++) { dum.position.set(-8.2 + i * sp - off + sp, 0.18, 0); dum.rotation.set(0, 0, 0); dum.scale.set(1, 1, 1); dum.updateMatrix(); slp.setMatrixAt(i, dum.matrix); } slp.instanceMatrix.needsUpdate = true;
    const k0 = Math.floor((s - 165) / MS);
    for (let j = 0; j < 6; j++) {
      const k = k0 + j, x = wx(k * MS), z = k % 2 ? 0.2 : -0.2, x2 = wx((k + 1) * MS), z2 = (k + 1) % 2 ? 0.2 : -0.2;
      dum.rotation.set(0, 0, 0); dum.scale.set(1, 1, 1); dum.position.set(x, 3.05, -1.75); dum.updateMatrix(); mast.setMatrixAt(j, dum.matrix);
      dum.position.set(x, YM + 0.12, -0.75); dum.updateMatrix(); arm.setMatrixAt(j, dum.matrix);
      const len = Math.hypot(x2 - x, z2 - z); dum.position.set((x + x2) / 2, YW, (z + z2) / 2); dum.rotation.set(0, -Math.atan2(z2 - z, x2 - x), 0); dum.scale.set(len, 1, 1); dum.updateMatrix(); cw.setMatrixAt(j, dum.matrix);
      for (let q = 0; q < 5; q++) { const t = (q + 0.5) / 5, hh = YM - YW - 0.35 * 4 * t * (1 - t) * 0.6; dum.position.set(lerp(x, x2, t), YW + hh / 2, lerp(z, z2, t) * 0.5); dum.rotation.set(0, 0, 0); dum.scale.set(1, hh, 1); dum.updateMatrix(); drp.setMatrixAt(j * 5 + q, dum.matrix); }
    }
    mast.instanceMatrix.needsUpdate = arm.instanceMatrix.needsUpdate = cw.instanceMatrix.needsUpdate = drp.instanceMatrix.needsUpdate = true;
    const nx = wx(E.sN); neut.position.x = nx; neut.visible = nx < 9 && nx + EL.LN / KS > -9;
    for (const q of SGN) { const x = wx(E.sN + q[1]); q[0].position.set(x, 0.1, -2.15); q[0].visible = Math.abs(x) < 8.6; }
    const ang = s / (EL.D / 2);
    AX.forEach((x, i) => { WZ.forEach((z, q) => { dum.position.set(x, 0.67, z); dum.rotation.set(Math.PI / 2, 0, 0); dum.scale.set(1, 1, 1); dum.updateMatrix(); wheel.setMatrixAt(i * 2 + q, dum.matrix);
      dum.position.set(x, 0.67, z * 1.08); dum.rotation.set(0, 0, -ang); dum.updateMatrix(); spoke.setMatrixAt(i * 2 + q, dum.matrix); }); });
    wheel.instanceMatrix.needsUpdate = spoke.instanceMatrix.needsUpdate = true;
    // пантографын кинематик (2 гарын урвуу кинематик)
    const yH = lerp(0.22, YW - PV[1] - 0.06, E.pan), xH = -0.75, d = Math.hypot(xH, yH), a = Math.atan2(yH, xH), cb = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), a1 = a - Math.acos(cb);
    la.rotation.z = a1; const ex = L1 * Math.cos(a1), ey = L1 * Math.sin(a1); ua.position.set(ex, ey, 0); ua.rotation.z = Math.atan2(yH - ey, xH - ex); head.position.set(xH, yH, 0);
    vcbM.emissive.copy(E.vcb ? C_ON : C_OFF); vcbM.emissiveIntensity = 0.9;
    resM.emissiveIntensity = clamp(E.Pch / EL.Pch, 0, 1) * 2.2;
    arc.visible = E.arcT > 0; if (arc.visible) { arc.position.set(XP, YW - 0.05, 0); arc.scale.setScalar(0.6 + 0.6 * Math.abs(Math.sin(E.s * 3 + E.arcT * 40))); }
    // энергийн урсгал
    const Pm = Math.abs(E.Pinv) + E.Pch, sp2 = clamp(Math.abs(E.P1) / 3000, 0, 1.6), dir = E.Pinv >= 0 ? 1 : -1, fc = E.Pinv >= 0 ? H_TR : H_RG, rc = H_CH, fch = Pm > 1 ? E.Pch / Pm : 0;
    for (let i = 0; i < NP; i++) {
      const isCh = (i % 10) < Math.round(fch * 10), pa = PATHS[isCh ? 2 : fP[i]];
      fU[i] += dt * (isCh ? 0.5 : 0.18 * sp2 * dir); if (fU[i] > 1) fU[i] -= 1; if (fU[i] < 0) fU[i] += 1;
      pathAt(pa, fU[i], _pv); const j = i * 3; fl.pos[j] = _pv.x; fl.pos[j + 1] = _pv.y; fl.pos[j + 2] = _pv.z;
      const cc = isCh ? rc : fc; fl.pc[j] = cc[0]; fl.pc[j + 1] = cc[1]; fl.pc[j + 2] = cc[2];
      fl.al[i] = (isCh ? (E.Pch > 20 ? 0.9 : 0) : Math.abs(E.Pinv) > 20 && E.vcb ? 0.85 : 0); fl.sz[i] = 0.16;
    }
    fl.upd();
  }
  function scopes() {
    const mo = elMotor(E.v * 3.6, E.F, E.Ud), sc = P.scope || "mot";
    scopeD.scr.set((c, W, H) => {
      const x0 = 16, y0 = 40, w = W - 32, h = H - 80; c.strokeStyle = "rgba(74,222,128,0.18)"; c.lineWidth = 1;
      for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(x0 + w * i / 10, y0); c.lineTo(x0 + w * i / 10, y0 + h); c.stroke(); }
      for (let j = 0; j <= 8; j++) { c.beginPath(); c.moveTo(x0, y0 + h * j / 8); c.lineTo(x0 + w, y0 + h * j / 8); c.stroke(); }
      const ym = y0 + h / 2;
      if (sc === "mot") {
        txt(c, `Мотор: u_AB (ШИМ) · i_A · f_s ${nf(mo.fs, 1)} Гц · ${mo.mode}`, 14, 20, { f: F(18, 800), c: "#bbf7d0" });
        if (Math.abs(mo.fs) < 0.3 || !E.vcb) { txt(c, "Инвертер зогссон", W / 2, ym, { f: F(26, 800), c: "#fca5a5", a: "center" }); return; }
        const N = mo.N, mI = Math.min(1.15, mo.m * 1.08), A = h * 0.42, n = 720, cr = (th) => { const q = (th * N / TAU) % 1; return q < 0.5 ? -1 + 4 * q : 3 - 4 * q; };
        c.strokeStyle = "#facc15"; c.lineWidth = 2; c.beginPath();
        for (let i = 0; i <= n; i++) { const th = TAU * 2 * i / n, sa = N === 1 ? Math.sign(Math.sin(th)) : (mI * Math.sin(th) > cr(th) ? 1 : -1), sb = N === 1 ? Math.sign(Math.sin(th - TAU / 3)) : (mI * Math.sin(th - TAU / 3) > cr(th) ? 1 : -1), u = (sa - sb) / 2, X0 = x0 + w * i / n, Y = ym - u * A; if (i) c.lineTo(X0, Y); else c.moveTo(X0, Y); }
        c.stroke();
        const Ia = clamp(mo.I / (EL.In * 1.6), 0, 1) * A, phi = Math.atan2(mo.Id, mo.Iq);
        c.strokeStyle = "#38bdf8"; c.lineWidth = 3; c.beginPath();
        for (let i = 0; i <= n; i++) { const th = TAU * 2 * i / n, rip = N > 1 ? 0.06 / Math.sqrt(N) * Math.sin(th * N * 2) : 0.08 * Math.sin(th * 6), Y = ym - Ia * (Math.sin(th - phi) + rip); if (i) c.lineTo(x0 + w * i / n, Y); else c.moveTo(x0 + w * i / n, Y); }
        c.stroke(); txt(c, `U₁ = ${nf(mo.U, 0)} В (m = ${nf(mo.m, 2)}) · I = ${nf(mo.I, 0)} А · Φ/Φ_н = ${nf(mo.phi, 2)}`, 14, H - 18, { f: F(18, 700), c: "#d1fae5" });
      } else if (sc === "line") {
        const Uc = inN(E.s) ? 0 : fin(+P.Uc, 25); txt(c, `Сүлжээ: u₁ (шар) · i₁ (цэнхэр) · cos φ = ${nf(E.cos, 3)}`, 14, 20, { f: F(18, 800), c: "#bbf7d0" });
        const A = h * 0.42, n = 400, phi = Math.acos(clamp(Math.abs(E.cos), 0, 1)) * (E.P1 >= 0 ? 1 : -1), Ia = clamp(E.I1 / 320, 0, 1) * A, sg = E.P1 >= 0 ? 1 : -1;
        line2(c, Array.from({ length: n + 1 }, (_, i) => [x0 + w * i / n, ym - A * (Uc / 29) * Math.sin(TAU * 2 * i / n)]), "#facc15", 2.5);
        line2(c, Array.from({ length: n + 1 }, (_, i) => { const th = TAU * 2 * i / n; return [x0 + w * i / n, ym - Ia * sg * (Math.sin(th - Math.abs(phi)) + 0.03 * Math.sin(th * 37))]; }), "#38bdf8", 3);
        txt(c, `U_c ${nf(Uc, 1)} кВ · I₁ ${nf(E.I1, 0)} А · P ${nf(E.P1, 0)} кВт · Q ${nf(E.Q, 0)} квар${E.P1 < 0 ? " · СЭРГЭЭЛТ (эсрэг фаз)" : ""}`, 14, H - 18, { f: F(18, 700), c: "#d1fae5" });
      } else {
        const rip = Math.abs(E.P4) * 1000 / (TAU * 50 * EL.Cd * Math.max(E.Ud, 100)) * (P.l2c2 ? 0.06 : 1);
        txt(c, `DC холбоос U_d = ${nf(E.Ud, 0)} В · 100 Гц пульсац ${nf(rip, 0)} В (оргилоос оргил)`, 14, 20, { f: F(18, 800), c: "#bbf7d0" });
        const lo = 2000, hi = 3600, fy = (u) => y0 + h - (u - lo) / (hi - lo) * h;
        line2(c, [[x0, fy(EL.Ud)], [x0 + w, fy(EL.Ud)]], "rgba(148,163,184,0.7)", 1.5, [6, 6]); line2(c, [[x0, fy(3150)], [x0 + w, fy(3150)]], "rgba(239,68,68,0.6)", 1.5, [6, 6]);
        txt(c, "2800", x0 + 4, fy(EL.Ud) - 12, { f: F(16, 700), c: "#94a3b8" }); txt(c, "3150 чоппер", x0 + 4, fy(3150) - 12, { f: F(16, 700), c: "#fca5a5" });
        line2(c, Array.from({ length: 401 }, (_, i) => [x0 + w * i / 400, fy(clamp(E.Ud + rip / 2 * Math.sin(TAU * 4 * i / 400), lo, hi))]), "#facc15", 3);
        const mo2 = elMotor(E.v * 3.6, E.F, E.Ud); if (!P.l2c2 && Math.abs(Math.abs(mo2.fs) - 100) < 6 && Math.abs(E.F) > 20) txt(c, "ЦОХИЛТ: f_s ≈ 100 Гц — моторын гүйдэл, моментод цохилт!", 14, H - 18, { f: F(18, 800), c: "#fca5a5" });
      }
    });
  }
  function status() {
    const mo = elMotor(E.v * 3.6, E.F, E.Ud), Uc = inN(E.s) ? 0 : fin(+P.Uc, 25), dn = E.sN - E.s;
    const L0 = [`Пантограф ${E.pan > 0.985 ? "ӨРГӨСӨН" : E.panCmd ? "өргөж байна" : E.pan > 0 ? "буулгаж байна" : "буусан"} · VCB ${E.vcb ? "ЗАЛГАТАЙ" : "ТАСАРХАЙ"}`,
      `U_c ${nf(Uc, 1)} кВ · I₁ ${nf(E.I1, 0)} А · cos φ ${nf(E.cos, 3)}`, `P₁ ${nf(E.P1, 0)} кВт · U_d ${nf(E.Ud, 0)} В`, `v ${nf(E.v * 3.6, 1)} км/ц · F ${nf(E.F, 0)} кН`,
      `f_s ${nf(mo.fs, 1)} Гц · ${mo.mode}`, dn > -EL.LN - 300 ? (dn > 0 ? `Нейтраль хүртэл ${nf(dn, 0)} м` : dn > -EL.LN ? "НЕЙТРАЛЬ ЗАВСАРТ" : `Нейтраль өнгөрсөн ${nf(-dn - EL.LN, 0)} м`) : "Нейтраль — алс"];
    const key = L0.join("|"); if (key === stD._k) return; stD._k = key;
    stD.scr.set((c, W, H) => L0.forEach((l, i) => txt(c, l, 16, H * (i + 0.5) / L0.length, { f: FM(i === 0 ? 24 : 27), c: i === 5 && dn < 80 && dn > -EL.LN ? "#fca5a5" : i === 0 ? "#fde68a" : "#86efac" })));
  }
  function envelope() {
    const aU = clamp((fin(+P.Uc, 25) - 17.5) / 5, 0, 1), t = [], b = [];
    for (let v = 0; v <= EL.vmax; v += 2) { t.push([v, +(elFenv(Math.max(v, 0.1)) * aU).toFixed(1)]); b.push([v, -+elBenv(v).toFixed(1)]); }
    X.plotSet(0, t); X.plotSet(1, b);
  }
  function chartFor(t) {
    if (t === "nb") return { x: "Нейтраль эхлэлээс зай, м", y: "v, км/ц · P₁/100, кВт", type: "line", series: [{ n: "v", c: "#dc2626" }, { n: "P₁/100", c: "#2563eb" }], lines: [{ x: 0, n: "нейтраль", c: "#64748b" }, { x: EL.LN, n: "", c: "#64748b" }, { x: -EL.sOT, n: "ОТ", c: "#e11d48" }] };
    if (t === "en") return { x: "", y: "Энерги, кВт·ц", type: "line", series: [{ n: "" }] };
    return { x: "v, км/ц", y: "F, кН (тоормос —)", type: "both", series: [{ n: "Зүтгэх хязгаар", c: "#dc2626" }, { n: "Сэргээх тоормосны хязгаар", c: "#16a34a" }, { n: "Ажлын цэгүүд", c: "#2563eb" }], lines: [{ x: EL.vb, n: "v_б", c: "#94a3b8" }, { x: EL.v2, n: "v₂", c: "#94a3b8" }] };
  }
  function replot() {
    const t = P.chart || "fv"; X.chartCfg(chartFor(t)); X.plotClear();
    if (t === "fv") { envelope(); X.plotSet(2, trail); }
    else if (t === "nb") { X.plotSet(0, nb.map((q) => [q[0], q[1]])); X.plotSet(1, nb.map((q) => [q[0], q[2]])); }
    else X.bars([["Сүлжээнээс", +E.Ein.toFixed(1), "#dc2626"], ["Буцаасан", +E.Eret.toFixed(1), "#16a34a"], ["Резисторт", +E.Ech.toFixed(1), "#f97316"], ["Туслах", +E.Eaux.toFixed(1), "#64748b"]]);
  }
  function record() {
    if (!E.vcb) { X.note("Гол таслуур тасархай — ажлын цэг алга", true); return; }
    const vk = E.v * 3.6, mo = elMotor(vk, E.F, E.Ud), zone = E.F < -1 ? "сэргээх тоормос" : mo.fs <= mo.fb ? "тогтмол момент" : vk <= EL.v2 ? "тогтмол чадал" : "эргэлтийн моментын хязгаар";
    const Uc = fin(+P.Uc, 25), cth = 0.84 * (0.35 + 0.65 * clamp(vk / EL.vb, 0.1, 1)), Ith = Math.abs(E.P1) / (Uc * cth);
    rec.push({ v: vk, F: E.F, zone, fs: mo.fs, cos: E.cos }); trail.push([+vk.toFixed(1), +E.F.toFixed(1)]);
    X.row([+vk.toFixed(1), +E.F.toFixed(0), +E.P1.toFixed(0), +E.cos.toFixed(3), +E.I1.toFixed(0), +E.Ud.toFixed(0), +mo.fs.toFixed(1), +mo.U.toFixed(0), mo.mode, zone]);
    if ((P.chart || "fv") === "fv") X.plotSet(2, trail);
    const zs = new Set(rec.map((r) => r.zone)); if (zs.has("тогтмол момент") && (zs.has("тогтмол чадал") || zs.has("эргэлтийн моментын хязгаар"))) X.step(1);
    if ((P.scope || "mot") === "line" && Math.abs(E.P1) > 300) X.step(2);
    X.result(`<b>Ажлын цэг</b> v = ${nf(vk, 1)} км/ц, F = ${nf(E.F, 0)} кН — <b>${zone}</b>: f_r = ${nf(mo.fr, 1)} Гц, гулсалтын давтамж f₂ = ${nf(mo.f2, 2)} Гц, U = ${nf(mo.U, 0)} В (U_max = 0.78·U_d = ${nf(mo.Umax, 0)} В), Φ/Φ_н = ${nf(mo.phi, 2)}, ${esc(mo.mode)}. ` +
      `Сүлжээ: P₁ = ${nf(E.P1, 0)} кВт, cos φ = <b>${nf(E.cos, 3)}</b>, I₁ = ${nf(E.I1, 0)} А. Ижил чадалд тиристорт фаз удирдлагатай шулуутгагч (ВЛ80Р төрөл) cos φ ≈ ${nf(cth, 2)}, I₁ ≈ <b>${nf(Ith, 0)} А</b> (+${nf((Ith / Math.max(E.I1, 1) - 1) * 100, 0)} %) — 4QS сүлжээний гүйдэл ба алдагдлыг багасгана.`);
  }
  function scenario() {
    E.sN = E.s + 700; nb = []; E.ev = []; if (E.v < 15) E.v = 80 / 3.6; E.scen = { t0: E.s, vin: null, vout: null, otW: 0, done: false };
    X.setParam("chart", "nb"); replot(); X.note("Нейтраль завсар 700 м-т: зүтгэлт 0 → «ГҮЙДЭЛ ТАСЛА» тэмдгээс өмнө VCB тасал → гүйлтээр туул → «ГҮЙДЭЛ ЗАЛГА»-ын дараа VCB залга");
  }
  function scenEnd() {
    const sc = E.scen; sc.done = true; const bad = E.ev.filter((e) => e.bad > 0), sev = bad.some((e) => e.bad > 1);
    if (!bad.length && sc.vin != null) X.step(4);
    X.row(["нейтраль", "—", "—", "—", "—", "—", "—", "—", `v ${nf(sc.vin, 0)} → ${nf(sc.vout, 0)} км/ц`, bad.length ? `${bad.length} алдаа` : "зөв"]);
    X.result(`<b>Нейтраль завсрыг туулсан дүн</b>: ${bad.length ? `<b style="color:#b91c1c">${bad.length} зөрчил</b>${sev ? " (ноцтой — нум)" : ""}: ${bad.map((e) => esc(e.t)).join("; ")}` : '<b style="color:#15803d">журмын дагуу</b> — зүтгэлт 0, VCB тасархай орж, завсрыг өнгөрсний дараа залгасан'}. ` +
      `Гүйлтээр хурд ${nf(sc.vin, 1)} → ${nf(sc.vout, 1)} км/ц болж буурав (галт тэрэг ${nf(fin(+P.mt, 2000), 0)} т). Автомат чадлын удирдлагатай (APC, замын соронзон) зүтгүүрт VCB-г автоматаар таслана; гараар удирдахад «ГҮЙДЭЛ ТАСЛА» тэмдгийн өмнө таслах ёстой.`);
  }
  function vcbToggle() {
    if (E.vcb) { if (Math.abs(E.F) > 20) ev("vcbL", `Гол таслуурыг ачаалалтай (F = ${nf(E.F, 0)} кН) таслав — эхлээд хянагчийг 0 болго`, 1); E.vcb = false; E.trip = "гараар"; X.act("vcb", { on: false }); return; }
    if (E.pan < 0.985) { X.note("Пантограф өргөгдөөгүй — эхлээд пантографыг өргө", true); return; }
    if (inN(E.s)) { X.note("Нейтраль завсарт хүчдэлгүй — хүчдэлгүйн реле залгахыг хориглоно", true); return; }
    if (Math.abs(fin(+P.ctl, 0)) > 0.5) { X.note("Хянагч 0 биш байхад гол таслуур залгахгүй (түгжээ)", true); return; }
    if (fin(+P.Uc, 25) < 17.5 || fin(+P.Uc, 25) > 29) { X.note("Сүлжээний хүчдэл EN 50163-ын мужаас гадуур — залгахгүй", true); return; }
    E.vcb = true; E.trip = ""; X.act("vcb", { on: true }); X.note("VCB залгав: трансформатор → урьдчилсан цэнэглэлт (≈ 1.2 с) → 4QS U_d = 2800 В");
    if (E.scen && E.s > E.sN + EL.LN && E.s < E.sN + EL.LN + EL.sVT) ev("vtE", "«ГҮЙДЭЛ ЗАЛГА» тэмдгээс өмнө залгав", 1);
  }
  const I = {
    title: "25 кВ 50 Гц цахилгаан зүтгүүр: 4QS, VVVF асинхрон хөтлөгч, сэргээх тоормос, нейтраль завсар",
    goal: "Хувьсах гүйдлийн цахилгаан зүтгүүрийн чадлын гинжийг <b>контактын сүлжээ → пантограф → гол таслуур → трансформатор → 4QS → DC холбоос → инвертер → асинхрон мотор</b> дагуу судална: пантографыг өргөж VCB залгах, DC холбоосын <b>урьдчилсан цэнэглэлт</b>; зүтгэх шинжийн <b>тогтмол момент → тогтмол чадал → эргэлтийн моментын хязгаар</b> бүсүүд ба ШИМ-ийн горимыг ажиглах; 4QS-ийн <b>cos φ ≈ 1</b>-ийг тиристорт шулуутгагчтай харьцуулах; <b>сэргээх тоормос</b>-оор буцаасан энергийг тоолох; <b>нейтраль завсар</b>-ыг журмын дагуу туулах.",
    kit: ["4 тэнхлэгтэй асинхрон хөтлөгчтэй 25 кВ 50 Гц зүтгүүр (сургалтын загвар): F_ст 300 кН, 4800 кВт, 120 км/ц", "Хагас пантограф, вакуум гол таслуур (VCB), зүтгэх трансформатор 25/1.5 кВ", "4QS шулуутгагч ×4, DC холбоос 2800 В (C_d 12 мФ, L₂C₂ 100 Гц шүүлтүүр), тоормосны чоппер ба резистор", "Зүтгэх инвертер (IGBT), асинхрон мотор p = 3, редуктор i = 4.2, дугуй 1250 мм", "Осциллограф, машинистын дэлгэц, энергийн тоолуур"],
    theory: "<p><b>VVVF зүтгэх шинж.</b> 0 … v_б: тогтмол урсгал Φ = Φ_н, U/f = const, <b>тогтмол момент</b> (F = F_ст, гулсалтын давтамж f₂ ∝ T); v_б-ийн дараа инвертер блок (6 шат) горимд U = U_max = (√6/π)·U_d ≈ 0.78·U_d тогтмол, <b>сулруулсан талбар</b> Φ ∝ 1/f_s ⇒ <b>тогтмол чадал</b> F = 3.6·P/v; v₂-оос дээш эргэлтийн (критик) момент T_k ∝ (U/f)² хязгаарлана ⇒ F ∝ 1/v². f_s = p·n/60 + f₂, v_б = 3.6·P/F_ст = 57.6 км/ц (сургалтын).</p>" +
      "<p><b>ШИМ-ийн горим:</b> бага давтамжид асинхрон ШИМ (тээгч 450 Гц), дараа нь синхрон 9 → 5 → 3 импульс, эцэст нь блок (нэг импульс) — IGBT-ийн сэлгэлтийн алдагдлыг хязгаарлах арга. <b>4QS</b> нь нэг фазын boost хувиргагч: U_d &gt; √2·U₂ (урьдчилан цэнэглэсний дараа), сүлжээний гүйдлийг хүчдэлтэй фазад (зүтгэлт) эсвэл эсрэг фазад (сэргээлт) байлгана ⇒ cos φ ≈ 1; Q нь зөвхөн трансформаторын соронзлолт. Нэг фазын чадал 2f = 100 Гц-ээр пульсацлах тул ΔU_d ≈ P/(ω·C_d·U_d) — L₂C₂ цуваа резонансын шүүлтүүр шингээнэ; f_s ≈ 100 Гц үед шүүлтүүргүй бол цохилт үүснэ.</p>" +
      "<p><b>Сүлжээ:</b> EN 50163 — 25 кВ (U_min1 19 кВ, U_min2 17.5 кВ, U_max1 27.5 кВ, U_max2 29 кВ); EN 50388-ын зарчмаар дутуу хүчдэлд гүйдэл хязгаарлагдана, хэт хүчдэлд сэргээлт буурна. Сэргээх энергийг тухайн хэсэгт өөр галт тэрэг хэрэглэхгүй бол чоппер U_d &gt; 3150 В-оос резистор руу шилжүүлнэ.</p>" +
      "<p><b>Нейтраль завсар:</b> дэд станцын хоёр фазыг тусгаарласан ≈ 150 м хүчдэлгүй хэсэг. Журам: зүтгэлт (тоормос) → 0, туслах машинууд унтарна, «Гүйдэл тасла» тэмдгээс өмнө VCB тасална, гүйлтээр (инерцээр) туулна, «Гүйдэл залга» тэмдгийн дараа VCB залгаж зүтгэлт сэргээнэ. Ачаалалтай орвол секцийн тусгаарлагч дээр нум үүсч, фаз хоорондын богино холболт болох аюултай.</p>",
    safety: "Контактын сүлжээ 25 кВ — хүчдэлтэй утас ба пантографаас 2 м-ээс ойр очихгүй, дээвэрт зөвхөн пантографыг буулгаж, сүлжээг тасалж, газардуулга (штанга) тавьсны дараа гарна. DC холбоосын конденсатор (2800 В) VCB тасарсны дараа ч цэнэгтэй — цэнэггүйжүүлэх хугацааг хүлээж, хэмжиж баталгаажуулна. Тоормосны резистор 300 °C хүртэл халдаг. Нейтраль завсарт хэзээ ч зогсохгүй (хүчдэлгүй хэсэгт гацвал туслах зүтгүүр шаардлагатай).",
    steps: ["Пантографыг өргөж, гол таслуурыг залгаад DC холбоосын урьдчилсан цэнэглэлт → 4QS-ийн тохируулгыг ажиглана", "Зүтгэлт өгч тогтмол момент ба тогтмол чадлын бүсэд ажлын цэгүүдийг (f_s, U, ШИМ) бүртгэнэ", "Сүлжээний U₁, I₁-ийг осциллографаар үзэж 4QS-ийн cos φ-г тиристорт шулуутгагчтай харьцуулна", "Сэргээх тоормос хэрэглэж буцаасан энергийг тоолно; сүлжээ хүлээн авахгүй үед резисторыг ажиглана", "Нейтраль завсрыг журмын дагуу туулна: зүтгэлт 0 → VCB тасла → гүйлт → VCB залга"],
    params: [
      { k: "ctl", n: "Хянагч: зүтгэлт (+) / сэргээх тоормос (−)", u: "%", min: -100, max: 100, step: 5, v: 0 },
      { k: "Uc", n: "Контактын сүлжээний хүчдэл U_c", u: "кВ", min: 15, max: 30, step: 0.5, v: 25 },
      { k: "mt", n: "Галт тэрэгний масс (зүтгүүргүй)", u: "т", min: 0, max: 5000, step: 100, v: 2000 },
      { k: "rec", n: "Сүлжээ сэргээх энергийг хүлээн авна (хөрш галт тэрэг зүтгэж байна)", bool: true, v: true },
      { k: "l2c2", n: "100 Гц-ийн L₂C₂ шүүлтүүр", bool: true, v: true },
      { k: "scope", n: "Осциллограф", opts: [["mot", "Моторын хүчдэл (ШИМ) ба гүйдэл"], ["line", "Сүлжээний U₁, I₁ (4QS)"], ["dc", "DC холбоосын хүчдэл"]], v: "mot" },
      { k: "chart", n: "График", opts: [["fv", "Зүтгэх / тоормосны шинж F(v)"], ["nb", "Нейтраль завсрыг туулах v, P₁"], ["en", "Энергийн баланс"]], v: "fv" },
    ],
    actions: [{ k: "pan", n: "Пантограф өргөх / буулгах", icon: "plus", pri: true }, { k: "vcb", n: "Гол таслуур (VCB) залгах / таслах", icon: "zap" }, { k: "zero", n: "Хянагч 0", icon: "stop" },
      { k: "rec", n: "Ажлын цэг бүртгэх", icon: "rec" }, { k: "neut", n: "Нейтраль завсрын сценари", icon: "play" }, { k: "en", n: "Энергийн баланс", icon: "bolt" }],
    chart: chartFor("fv"),
    cols: ["v, км/ц", "F, кН", "P₁, кВт", "cos φ", "I₁, А", "U_d, В", "f_s, Гц", "U_мот, В", "ШИМ", "Бүс"],
    view: { pos: [-1.6, 7.2, 16.8], target: [-1.6, 3.0, -0.8] },
    reset() { E = st0(); rec = []; trail = []; nb = []; X.act("vcb", { on: false }); X.act("pan", { on: false }); replot(); X.result(null); draw(0); status(); scopes(); },
    onParam(k) { if (k === "chart") replot(); else if (k === "Uc" && (P.chart || "fv") === "fv") envelope(); if (k === "scope") scopes(); },
    onAction(k, down) {
      if (down === false || !E) return;
      if (k === "pan") { if (E.panCmd && E.vcb && Math.abs(E.F) > 20) X.note("Ачаалалтай үед пантографыг буулгахгүй — эхлээд хянагч 0, VCB тасла", true); E.panCmd = !E.panCmd; X.act("pan", { on: E.panCmd }); }
      else if (k === "vcb") vcbToggle();
      else if (k === "zero") X.setParam("ctl", 0);
      else if (k === "rec") record();
      else if (k === "neut") scenario();
      else if (k === "en") { X.setParam("chart", "en"); replot(); const tot = E.Ein + 1e-9; X.result(`<b>Энергийн баланс</b>: сүлжээнээс ${nf(E.Ein, 1)} кВт·ц, сүлжээ рүү буцаасан <b>${nf(E.Eret, 1)} кВт·ц</b> (${nf(E.Eret / tot * 100, 1)} %), резисторт ${nf(E.Ech, 1)} кВт·ц, туслах хэрэгцээ ${nf(E.Eaux, 1)} кВт·ц. Сэргээлтийн гинжийн ашигт үйл η_г·η_м·η_инв·η_4QS·η_тр ≈ ${nf(EL.eta.g * 0.94 * EL.eta.inv * EL.eta.qs * EL.eta.tr, 3)}.`); if (E.Eret > 0.2 || E.Ech > 0.2) X.step(3); }
    },
    tick(dt) {
      if (!E) return; dt = Math.min(0.05, dt);
      const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n; for (let i = 0; i < n; i++) step(h);
      if (!E.st0 && E.vcb && E.Ud > 2600 && E.pc > 1.5) { E.st0 = 1; X.step(0); }
      if (E.scen && !E.scen.done) { if (g5(dt)) { const q = [+(E.s - E.sN).toFixed(0), +(E.v * 3.6).toFixed(1), +(E.P1 / 100).toFixed(1)]; nb.push(q); if (nb.length > 600) nb.shift(); if ((P.chart || "fv") === "nb") { X.plot(0, q[0], q[1]); X.plot(1, q[0], q[2]); } }
        if (E.s > E.sN + EL.LN + 250 || (E.v < 0.05 && E.s > E.scen.t0 + 50)) scenEnd(); }
      if (g2(dt) && Math.abs(E.F) > 1 && E.v > 0.3 && (P.chart || "fv") === "fv") { trail.push([+(E.v * 3.6).toFixed(1), +E.F.toFixed(1)]); if (trail.length > 400) trail.shift(); X.plotSet(2, trail); }
      draw(dt); if (g10(dt)) { status(); scopes(); }
    },
    read() {
      if (!E) return [];
      const mo = elMotor(E.v * 3.6, E.F, E.Ud);
      return [["Пантограф / VCB", `${E.pan > 0.985 ? "өргөсөн" : nf(E.pan * 100, 0) + " %"} / ${E.vcb ? "залгатай" : "тасархай" + (E.trip ? ` (${E.trip})` : "")}`], ["U_c · I₁", `${nf(inN(E.s) ? 0 : +P.Uc, 1)} кВ · ${nf(E.I1, 0)} А`], ["P₁ · Q₁ · cos φ", `${nf(E.P1, 0)} кВт · ${nf(E.Q, 0)} квар · ${nf(E.cos, 3)}`],
        ["U_d", nf(E.Ud, 0), "В"], ["Хурд v · F", `${nf(E.v * 3.6, 1)} км/ц · ${nf(E.F, 0)} кН`], ["f_r · f₂ · f_s", `${nf(mo.fr, 1)} · ${nf(mo.f2, 2)} · ${nf(mo.fs, 1)} Гц`], ["U_мот · Φ/Φ_н", `${nf(mo.U, 0)} В · ${nf(mo.phi, 2)}`], ["ШИМ", mo.mode],
        ["Чоппер / резистор", nf(E.Pch, 0), "кВт"], ["E сүлжээ / буцаалт / резистор", `${nf(E.Ein, 1)} / ${nf(E.Eret, 1)} / ${nf(E.Ech, 1)} кВт·ц`], ["Нейтраль хүртэл", nf(E.sN - E.s, 0), "м"]];
    },
    busy: () => !!E && (E.v > 0.05 || (E.panCmd ? E.pan < 1 : E.pan > 0)),
    snap: () => E && { seed, s: E.s, v: E.v, pan: E.pan, panCmd: E.panCmd, vcb: E.vcb, Ud: E.Ud, sN: E.sN, Ein: E.Ein, Eret: E.Eret, Ech: E.Ech, Eaux: E.Eaux, trail: trail.slice(-100) },
    load(s) {
      // бүтэц (seed) өөрчлөгдөхгүй тул E-г st0()-оор бүрэн шинэчлэхгүй: F, нейтралийн сценари, үйл явдал, нум, хүчдэлгүйн хугацаа хадгалагдана
      if (!s || typeof s !== "object") return; const fresh = !E; if (fresh) E = st0();
      const LIM = { s: [-1e7, 1e7], v: [0, 45], pan: [0, 1], Ud: [0, 4000], sN: [-1e7, 1e7], Ein: [-1e6, 1e6], Eret: [-1e6, 1e6], Ech: [-1e6, 1e6], Eaux: [-1e6, 1e6] };
      for (const k of Object.keys(LIM)) E[k] = clamp(fin(+s[k], E[k]), LIM[k][0], LIM[k][1]);
      E.panCmd = !!s.panCmd; const vcb = !!s.vcb && E.pan > 0.98; if (fresh || vcb !== E.vcb) E.pc = vcb ? 2 : 0; E.vcb = vcb; if (!vcb) E.F = 0; trail = Array.isArray(s.trail) ? s.trail.slice(-100).filter(Array.isArray).map((q) => [clamp(fin(+q[0]), -1e6, 1e6), clamp(fin(+q[1]), -1e6, 1e6)]) : [];
      X.act("vcb", { on: E.vcb }); X.act("pan", { on: E.panCmd }); replot();
    },
    dispose() {},
  };
  return I;
};

/* ======================= trans — дамжуулгын η-гинж, арааны харьцаа, хий эргэлтийн хамгаалалт ======================= */
// M / Mc — нэг ТЭД-ийн эхлэх ба урт хугацааны момент (кН·м), nmax — моторын дээд эргэлт, D — шинэ дугуйн диаметр (м), Pmn — моторын нэрлэсэн чадал (кВт),
// mL — зүтгүүрийн секцийн масс (т), ind — тэнхлэг тус бүрийн (AC) эсвэл бүлгийн (DC) удирдлага. Бүгд сургалтын утга.
const TRS = {
  dc: { n: "AC–DC: 2ТЭ116 төрөл — синхрон генератор + шулуутгагч + 6 цуваа өдөөлттэй ТЭД (бүлгийн удирдлага)", sh: "AC–DC (2ТЭ116)", Pe: 2250, aux: 0.075, chain: [["Генератор", 0.955], ["Шулуутгагч", 0.99], ["ТЭД", 0], ["Араа", 0.975]], M: 8.4, Mc: 5.7, nmax: 2290, D: 1.05, Pmn: 330, mL: 138, ind: false, i0: "4.41", em: [0.015, 0.02, 0.03] },
  ac: { n: "AC–DC–AC: ТЭ33A төрөл — генератор + шулуутгагч + инвертер + 6 асинхрон мотор (тэнхлэг тус бүрийн удирдлага)", sh: "AC–DC–AC (ТЭ33A)", Pe: 3300, aux: 0.06, chain: [["Генератор", 0.965], ["Шулуутгагч", 0.99], ["Инвертер", 0.985], ["Асинхрон мотор", 0], ["Араа", 0.975]], M: 9.6, Mc: 7.0, nmax: 3200, D: 1.067, Pmn: 500, mL: 138, ind: true, i0: "5.31", em: [0.012, 0.015, 0.025] },
};
const TR_I = { "3.17": [23, 73], "3.71": [21, 78], "4.41": [17, 75], "5.06": [16, 81], "5.31": [16, 85] };
const TR_AX = [0, 1.85, 3.7, 10.0, 11.85, 13.7]; // тэнхлэгийн байрлал урдаас (м)
const TR_KN = [-0.09, -0.01, 0.05, -0.05, 0.01, 0.09]; // зүтгэх үеийн тэнхлэгийн ачааллын шилжилт (F/F_ref-ийн коэффициент)
const trEtaM = (Q, P) => { const x = Math.max(Math.abs(P) / Q.Pmn, 0.03), e = Q.em; return 1 / (1 + e[0] / x + e[1] + e[2] * x); };
// дугуйн чадал ба гинжийн блок бүрийн чадал (кВт): дизелийн P_e-ээс эхлэн
function trChain(Q, frac = 1) {
  const Pin = Q.Pe * frac * (1 - Q.aux); let Pw = Pin * 0.85, st = [];
  for (let it = 0; it < 4; it++) {
    let p = Pin; st = [["Дизель (туслахын дараа)", Pin, 1]];
    for (const [n, e] of Q.chain) { const ee = e || trEtaM(Q, p / 6); p *= ee; st.push([n, p, ee]); }
    Pw = p;
  }
  return { Pw, st, eta: Pw / Pin };
}
function trCurve(Q, i, frac = 1) {
  const ch = trChain(Q, frac), eg = Q.chain[Q.chain.length - 1][1], FM = 6 * 2 * Q.M * i * eg / Q.D, Fc = 6 * 2 * Q.Mc * i * eg / Q.D, vmax = Math.PI * Q.D * Q.nmax * 60 / 1000 / i;
  return { FM, Fc, vmax, vc: 3.6 * ch.Pw / Fc, Pw: ch.Pw, F: (v) => v > vmax ? 0 : Math.min(FM, 3.6 * ch.Pw / Math.max(v, 0.3)) };
}
// дугуй–зам төмрийн creep-ийн муруй: μ(Δ) = μ_max·tanh(Δ/Δ0)·(1 − ρ·(1 − e^(−(Δ−Δ0)/Δs)))
function trMu(d, mu, rho) { const a = Math.abs(d), base = Math.tanh(a / 0.08), dec = a > 0.08 ? 1 - rho * (1 - Math.exp(-(a - 0.08) / 1.5)) : 1; return Math.sign(d) * mu * base * dec; }

M.trans = (X) => {
  const P = X.p;
  let seed = newSeed(), Q = TRS.dc, i = 4.41, W = null, curves = {}, curK = "", rows = 0, cal = false, falseSeen = false;
  const g10 = gate(10), gp = gate(8), low = isLow(), KS = 5, YR = 0.25; // 1 дм = 0.5 м
  function wheelsFor(sd) { const r = rng(sd), base = Q.D * 1000; return TR_AX.map((_, k) => base - (k === 2 ? 2 : 4 + r() * 12)); } // мм; 3-р тэнхлэг саяхан зорсон
  const st0 = () => { const Dm = wheelsFor(seed); return { v: 0, s: 0, t: 0, w: Dm.map(() => 0), Dm, k: Dm.map(() => 1), trig: Dm.map(() => 0), cr: Dm.map(() => 0), af: Dm.map(() => 0), ve: Dm.map(() => 0), slip: Dm.map(() => 0), t0: Dm.map(() => -1), Fa: Dm.map(() => 0), N: Dm.map(() => 0), T: Dm.map(() => 0), spot: -1e9, spotL: 30,
    m: { slips: 0, det: 0, fal: 0, maxC: 0, tMac: 0, Fi: 0, Fp: 0, dl: [] }, F: 0, tr3: 0 }; };
  /* ---- 3D: зам, тэрэг (3 тэнхлэг, масштаб 1:5) ---- */
  X.add(X.box(16.4, 0.12, 5.2, "#8a8173", { r: 0.95 }), 0, 0, 0);
  const slp = new T.InstancedMesh(new T.BoxGeometry(0.5, 0.1, 5.0), X.mat("#57534e", { r: 0.9 }), 16); X.g.add(slp);
  const ZR = 1.52; [-ZR, ZR].forEach((z) => X.add(X.box(16.4, 0.14, 0.16, "#9ca3af", { m: 0.85, r: 0.3 }), 0, 0.12, z));
  const AXX = [-3.7, 0, 3.7], RW = 1.05, YA = YR + 0.02 + RW;
  const wheelI = new T.InstancedMesh(new T.CylinderGeometry(RW, RW, 0.28, 40), X.mat("#52525b", { m: 0.8, r: 0.35 }), 3); X.g.add(wheelI);
  const wheelN = new T.InstancedMesh(new T.CylinderGeometry(RW, RW, 0.28, 40), own(X, "#71717a", { m: 0.6, r: 0.35, op: 0.3 }), 3); wheelN.renderOrder = 6; X.g.add(wheelN);
  const flangeI = new T.InstancedMesh(new T.CylinderGeometry(RW + 0.07, RW + 0.07, 0.06, 40), X.mat("#3f3f46", { m: 0.8 }), 6); X.g.add(flangeI);
  const markI = new T.InstancedMesh(new T.BoxGeometry(0.1, RW * 1.7, 0.02), X.mat("#facc15", { r: 0.5 }), 6); X.g.add(markI);
  const axleI = new T.InstancedMesh(new T.CylinderGeometry(0.11, 0.11, 3.5, 16), X.mat("#9ca3af", { m: 0.85, r: 0.25 }), 3); X.g.add(axleI);
  X.tag(wheelN, "Дугуй (ойрын талынх тунгалаг — ард нь араа харагдана)"); X.tag(wheelI, "Дугуйн хос: D = 1050 мм (шинэ), элэгдэл → диаметрийн зөрүү; 1-р тэнхлэг зүтгэх үед ачаалал буурдаг тул түрүүлж хий эргэнэ");
  [-1, 1].forEach((s) => X.add(X.box(9.6, 0.55, 0.3, "#334155", { m: 0.5, r: 0.45 }), 0, YA + 0.25, s * 1.95));
  [-1.85, 1.85].forEach((x) => X.add(X.box(0.4, 0.4, 3.6, "#334155", { m: 0.5 }), x, YA + 0.3, 0));
  const motorI = inst(X, new T.CylinderGeometry(0.78, 0.78, 2.0, 28), X.mat("#1e3a5f", { m: 0.45, r: 0.45 }), AXX.map((x) => [x + 0.92, YA + 0.05, -0.15, 1, 1, 1, Math.PI / 2, 0, 0]));
  X.tag(motorI, "Тэнхлэгт өлгөсөн зүтгэх мотор: нэг тал нь тэнхлэгт (моторын тэнхлэгийн холхивч), нөгөө тал нь тэрэгний рамд «хамар» дүүжлүүрээр тулна");
  inst(X, new T.BoxGeometry(0.3, 0.6, 0.3), X.mat("#475569", { m: 0.5 }), AXX.map((x) => [x + 1.75, YA + 0.4, -0.15]));
  const caseM = own(X, "#64748b", { op: 0.2, r: 0.4 }), cases = AXX.map((x) => { const b = X.box(2.6, 2.0, 0.42, caseM); b.position.set(x + 0.45, YA - 0.95, 1.12); b.renderOrder = 5; X.g.add(b); return b; });
  X.tag(cases[0], "Арааны хайрцаг (тунгалаг): моторын голын шестерня z₁ ба тэнхлэгийн том араа z₂, i = z₂/z₁");
  let gears = [];
  function gearGeo(z, m, w) {
    const R = z * m / 2, ra = R + m, rf = R - 1.25 * m, sh = new T.Shape();
    for (let k = 0; k < z; k++) { const a0 = k * TAU / z, d = TAU / z; const pts = [[rf, a0], [rf, a0 + d * 0.12], [ra, a0 + d * 0.3], [ra, a0 + d * 0.48], [rf, a0 + d * 0.66]];
      pts.forEach(([r, a], q) => (k === 0 && q === 0 ? sh.moveTo(r * Math.cos(a), r * Math.sin(a)) : sh.lineTo(r * Math.cos(a), r * Math.sin(a)))); }
    sh.closePath(); const hole = new T.Path(); hole.absarc(0, 0, Math.min(0.12, rf * 0.5), 0, TAU, true); sh.holes.push(hole);
    const g = new T.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -w / 2); return g;
  }
  function buildGears() {
    gears.forEach((g) => kill(g.g)); gears = [];
    const [z1, z2] = TR_I[String(i)] || TR_I["4.41"], mv = 0.02 * (Q.D / 1.05), a = (z1 + z2) * mv / 2, gG = gearGeo(z2, mv, 0.22), pG = gearGeo(z1, mv, 0.24);
    AXX.forEach((x, k) => {
      const g = new T.Group(); X.g.add(g);
      const big = new T.Mesh(k ? gG.clone() : gG, X.mat("#a16207", { m: 0.7, r: 0.35 })); big.position.set(x, YA, 1.12); g.add(big);
      const pin = new T.Mesh(k ? pG.clone() : pG, X.mat("#d4d4d8", { m: 0.8, r: 0.3 })); pin.position.set(x + a, YA, 1.12); g.add(pin);
      g.add(at(X.cyl(0.08, 0.08, 1.4, "#9ca3af", { m: 0.85 }), x + a, YA, 0.45)).rotation.x = Math.PI / 2;
      gears.push({ g, big, pin, a });
    });
    gears[0].g.userData.tag = `Араа: z₁ = ${z1}, z₂ = ${z2}, i = ${nf(z2 / z1, 3)}, модуль ≈ ${nf(mv * 50 * 10, 0)} мм (сургалтын), тэнхлэг хоорондын зай a = ${nf(a * 500, 0)} мм`;
  }
  const NSP = low ? 200 : 480, spk = ptsys(X, NSP, { add: true, scale: 500 }), spA = new Float32Array(NSP).fill(9), spV = new Float32Array(NSP * 3), sr = rng(31); let spI = 0;
  const spotM = X.box(30 / KS, 0.02, 0.3, own(X, "#111827", { op: 0.7 })); X.g.add(spotM); spotM.visible = false; const spot2 = spotM.clone(); X.g.add(spot2);
  X.tag(spotM, "Тосон (навчны) толбо ≈ 30 м: μ ≈ 0.08 — тэнхлэг бүр дараалан өнгөрнө");
  const chS = X.device({ w: 7.2, h: 2.3, d: 0.3, color: "#cbd5e1", screen: { w: 7.0, h: 2.0, px: 1024, bg: "#f8fafc", y: 1.17 }, label: "" }); X.add(chS.g, -3.9, 2.2, -3.6); X.tag(chS.g, "Чадлын гинжин схем: блок бүрийн чадал ба ашигт үйлийн коэффициент (ажлын цэгт)");
  const axS = X.device({ w: 4.6, h: 2.3, d: 0.3, color: "#cbd5e1", screen: { w: 4.4, h: 2.0, px: 720, bg: "#06140d", y: 1.17 }, label: "" }); X.add(axS.g, 2.4, 2.2, -3.6); X.tag(axS.g, "Хий эргэлтийн хамгаалалтын дэлгэц: 6 тэнхлэгийн хурдны зөрүү, босго, моментын коэффициент k");
  /* ---- загвар ---- */
  const PR = {}, pr = () => { PR.mode = P.prot || "dva"; PR.dv = fin(+P.dv, 1.5) / 3.6; PR.a = fin(+P.ath, 2.0); PR.up = fin(+P.up, 30) / 100; PR.mu = fin(+P.mu, 0.3); return PR; };
  function step(h, C) {
    const n = 6, m = Q.mL + fin(+P.mt, 3000), vk = W.v * 3.6, cv = curves.live || (curves.live = trCurve(Q, i)), c = clamp(fin(+P.ctl, 0), 0, 100) / 100;
    const Fcmd = c * cv.F(vk), Fref = Q.mL * GW * 0.33, rn = Q.D / 2;
    let wbar = 0; for (let k = 0; k < n; k++) wbar += W.w[k] / n;
    let kg = 1; if (!Q.ind) for (let k = 0; k < n; k++) kg = Math.min(kg, W.k[k]);
    let Fsum = 0, Fpot = 0;
    for (let k = 0; k < n; k++) {
      const r = W.Dm[k] / 2000, N = Q.mL * GW / n * (1 + TR_KN[k] * W.F / Fref), xa = W.s - TR_AX[k], onSpot = xa >= W.spot && xa <= W.spot + W.spotL, mu = onSpot ? 0.08 : C.mu, rho = onSpot ? 0.45 : 0.3;
      let Tk = Fcmd / n * rn * (Q.ind ? W.k[k] : kg);
      if (!Q.ind && W.w[k] > 0.5 && wbar > 0.5) Tk *= clamp((wbar / W.w[k]) ** 1.5, 0.2, 3);
      if (W.w[k] * r * 3.6 > cv.vmax * 1.08) Tk = 0; // хэт эргэлтийн хамгаалалт
      // нэгж: N, Fa — кН; Tk, Fa·r — кН·м; J — т·м² (дугуйн хос ≈ 450 кг·м² + ротор 15 кг·м²·i²) ⇒ (кН·м)/(т·м²) = рад/с²
      const d = W.w[k] * r - W.v, Fa = trMu(d, mu, rho) * N, kk = (trMu(d + 1e-3, mu, rho) - trMu(d - 1e-3, mu, rho)) / 2e-3 * N, J = (450 + 15 * i * i) / 1000;
      W.w[k] = Math.max(0, W.w[k] + h * (Tk - Fa * r) / J / (1 + h * r * r * Math.max(kk, 0) / J));
      W.Fa[k] = Fa; W.N[k] = N; W.T[k] = Tk; Fsum += Fa; Fpot += mu * N;
      // хамгаалалт: тэнхлэгийн хурдны үнэлгээ (тохируулаагүй бол нэрлэсэн r)
      const vest = W.w[k] * (cal ? r * (1 + 0.0004) : rn), ar = (vest - W.ve[k]) / h; W.ve[k] = vest; W.af[k] += (ar - W.af[k]) * Math.min(1, h / 0.04);
    }
    let vref = W.ve[0], vtop = 0; const creep = W.cr; for (let k = 0; k < n; k++) { vref = Math.min(vref, W.ve[k]); vtop = Math.max(vtop, W.ve[k]); creep[k] = W.w[k] * W.Dm[k] / 2000 - W.v; }
    // идэвхжих нөхцөл нь контроллерт мэдэгдэх тэнхлэгийн хурдаар (галт тэрэг зогсож байхад бүх тэнхлэг хий эргэх тохиолдлыг алдахгүй)
    const act = C.mode !== "off" && vtop * 3.6 > 0.5;
    for (let k = 0; k < n; k++) {
      const dvk = W.ve[k] - vref, on = act && (dvk > C.dv || (C.mode === "dva" && W.af[k] > C.a)), was = W.trig[k];
      if (creep[k] > 0.3 && W.t0[k] < 0) { W.t0[k] = W.t; W.m.slips++; } else if (creep[k] < 0.1 && W.t0[k] >= 0 && !W.trig[k]) W.t0[k] = -1;
      if (on && !was) { if (creep[k] < 0.12) { W.m.fal++; falseSeen = true; } else { W.m.det++; if (W.t0[k] >= 0) W.m.dl.push((W.t - W.t0[k]) * 1000); } }
      W.trig[k] = on ? 1 : (was && (dvk > C.dv * 0.5 || (C.mode === "dva" && W.af[k] > C.a * 0.5)) ? 1 : 0);
      W.k[k] = clamp(W.k[k] + (W.trig[k] ? -4 : C.up) * h, 0.05, 1);
      W.slip[k] = creep[k]; W.m.maxC = Math.max(W.m.maxC, creep[k] * 3.6); if (creep[k] > 1) W.m.tMac += h;
    }
    // эсэргүүцэл (кН): m [т]·g·w₀ [Н/кН]/1000; зогсож байхад F ≤ W₀ бол хөдлөхгүй (хөдлөх эсэргүүцэл)
    const Wres = m * GW * (1.0 + 0.012 * vk + 0.00025 * vk * vk) / 1000;
    W.F = Fsum; W.Wr = Wres; W.v = W.v <= 0 && W.F <= Wres ? 0 : Math.max(0, W.v + (W.F - Wres) / m * h); W.s += W.v * h; W.t += h;
    if (c > 0.05) { W.m.Fi += Fsum * h; W.m.Fp += Math.min(Fpot, Fcmd) * h; }
  }
  /* ---- дүрслэл ---- */
  const dum = new T.Object3D();
  function draw(dt) {
    const off = ((W.s / KS) % 1.1 + 1.1) % 1.1;
    for (let q = 0; q < 16; q++) { dum.position.set(-8.25 + q * 1.1 - off + 1.1, 0.06, 0); dum.rotation.set(0, 0, 0); dum.scale.set(1, 1, 1); dum.updateMatrix(); slp.setMatrixAt(q, dum.matrix); } slp.instanceMatrix.needsUpdate = true;
    for (let k = 0; k < 3; k++) {
      W.ph = W.ph || [0, 0, 0]; W.ph[k] = (W.ph[k] + W.w[k] * dt) % (TAU * 1e3); const ph = W.ph[k], x = AXX[k];
      [-ZR + 0.05, ZR - 0.05].forEach((z, q) => { dum.scale.set(1, 1, 1); dum.position.set(x, YA, z); dum.rotation.set(Math.PI / 2, 0, 0); dum.updateMatrix(); (q ? wheelN : wheelI).setMatrixAt(k, dum.matrix);
        dum.position.set(x, YA, z + (z > 0 ? -0.16 : 0.16)); dum.updateMatrix(); flangeI.setMatrixAt(k * 2 + q, dum.matrix);
        dum.position.set(x, YA, z + (z > 0 ? 0.15 : -0.15)); dum.rotation.set(0, 0, -ph); dum.updateMatrix(); markI.setMatrixAt(k * 2 + q, dum.matrix); });
      dum.position.set(x, YA, 0); dum.rotation.set(Math.PI / 2, 0, 0); dum.updateMatrix(); axleI.setMatrixAt(k, dum.matrix);
      if (gears[k]) { gears[k].big.rotation.z = -ph; gears[k].pin.rotation.z = ph * i; }
    }
    wheelI.instanceMatrix.needsUpdate = wheelN.instanceMatrix.needsUpdate = flangeI.instanceMatrix.needsUpdate = markI.instanceMatrix.needsUpdate = axleI.instanceMatrix.needsUpdate = true;
    // толбо: 1-р тэнхлэгийн доорх байрлалаар
    const sx = AXX[0] + (W.spot - W.s) / KS; spotM.visible = sx < 8.5 && sx + 6 > -8.5; spotM.position.set(sx + 3, 0.2, ZR); spot2.visible = spotM.visible; spot2.position.set(sx + 3, 0.2, -ZR);
    // оч: creep > 0.4 м/с үед дугуй–зам төмрийн шүргэлтээс
    for (let k = 0; k < 3; k++) { const cr = W.slip[k]; if (cr > 0.4) { const nn = Math.min(8, Math.ceil(cr * 2 * dt * 60)); for (let q = 0; q < nn; q++) { const j = spI * 3, zz = (q % 2 ? 1 : -1) * (ZR - 0.05); spk.pos[j] = AXX[k] + 0.3 + sr() * 0.2; spk.pos[j + 1] = YR + 0.08; spk.pos[j + 2] = zz; spV[j] = 1.5 + sr() * 3; spV[j + 1] = 0.5 + sr() * 2; spV[j + 2] = (sr() - 0.5) * 1.5; spA[spI] = 0; spI = (spI + 1) % NSP; } } }
    for (let q = 0; q < NSP; q++) { const j = q * 3; if (spA[q] < 0.6) { spA[q] += dt; spV[j + 1] -= 9 * dt; spk.pos[j] += spV[j] * dt; spk.pos[j + 1] = Math.max(YR, spk.pos[j + 1] + spV[j + 1] * dt); spk.pos[j + 2] += spV[j + 2] * dt; spk.pc[j] = 1; spk.pc[j + 1] = 0.75 - spA[q]; spk.pc[j + 2] = 0.3; spk.al[q] = 1 - spA[q] / 0.6; spk.sz[q] = 0.07; } else spk.al[q] = 0; }
    spk.upd();
  }
  function panels() {
    const vk = W.v * 3.6, cv = curves.live || trCurve(Q, i), Fw = W.F, Pwh = Math.max(0, Fw * W.v), c = clamp(fin(+P.ctl, 0), 0, 100) / 100;
    // ажлын цэгийн дизелийн ачааллын хувь: гинжийн гаралт P_дугуй-тай тэнцэх хүртэл (η_м ачааллаас хамаарна) 3 давталт
    let frac = cv.Pw > 1 ? clamp(Pwh / cv.Pw, 0.05, 1) : 0.05, ch = trChain(Q, frac);
    for (let it = 0; it < 3 && Pwh > 1 && ch.Pw > 1; it++) { frac = clamp(frac * Pwh / ch.Pw, 0.05, 1); ch = trChain(Q, frac); }
    chS.scr.set((g, Wd, H) => {
      txt(g, `${Q.sh} · i = ${nf(i, 2)} · ажлын цэг P_дугуй = ${nf(Pwh, 0)} кВт · η_гинж = ${nf(ch.eta * 100, 1)} %`, 20, 28, { f: F(24, 800), c: "#0f172a" });
      const nb = ch.st.length, bw = (Wd - 40) / nb;
      // дэлгэц 1024 × ≈293 px: блокууд 58…180, томьёоны 2 мөр 214 ба 252 (ch.st-ийн чадал аль хэдийн frac-аар тооцогдсон, кВт)
      ch.st.forEach(([n, p, e], k) => { const x = 20 + k * bw, y = 58; box2(g, x + 6, y, bw - 22, 122, k ? "#e0f2fe" : "#fef3c7", "#334155", 2);
        txt(g, k ? n : "Дизель", x + bw / 2 - 8, y + 22, { f: F(19, 800), a: "center" }); txt(g, `${nf(p, 0)} кВт`, x + bw / 2 - 8, y + 60, { f: FM(22), a: "center", c: "#1d4ed8" });
        txt(g, k ? `η = ${nf(e, 3)}` : `−${nf(Q.aux * 100, 1)} % туслах`, x + bw / 2 - 8, y + 96, { f: F(18, 700), a: "center", c: "#475569" });
        if (k < nb - 1) { g.fillStyle = "#334155"; g.beginPath(); g.moveTo(x + bw - 16, y + 52); g.lineTo(x + bw - 2, y + 60); g.lineTo(x + bw - 16, y + 68); g.fill(); } });
      const eg = Q.chain[Q.chain.length - 1][1], Mm = W.T.reduce((a, b) => a + b, 0) / 6 / (i * eg); // кН·м (тэнхлэгийн момент → моторын)
      txt(g, `F = 2·M·i·η/D × 6 = 2·${nf(Mm, 2)}·${nf(i, 2)}·${nf(eg, 3)}/${nf(Q.D, 3)} × 6 = ${nf(12 * Mm * i * eg / Q.D, 0)} кН (тушаал)`, 20, 214, { f: F(21, 700), c: "#0f172a" });
      txt(g, `F_ст = ${nf(cv.FM, 0)} кН · F_ур = ${nf(cv.Fc, 0)} кН · v_ур = ${nf(cv.vc, 1)} км/ц · v_max = π·D·n_max/i = ${nf(cv.vmax, 0)} км/ц`, 20, 252, { f: F(21, 700), c: "#334155" });
    });
    const C = pr();
    axS.scr.set((g, Wd, H) => {
      txt(g, `v ${nf(vk, 1)} км/ц · F ${nf(Fw, 0)} кН · хянагч ${nf(c * 100, 0)} %`, 16, 22, { f: F(20, 800), c: "#bbf7d0" });
      // доор: тэнхлэгийн № (H−56), k (H−34), тайлбар (H−10) — давхцахгүй
      const x0 = 70, y0 = 56, h = H - 130, w = Wd - 90, lo = -1, hi = 6, fy = (v) => y0 + h - (v - lo) / (hi - lo) * h, bw = w / 6;
      line2(g, [[x0, fy(0)], [x0 + w, fy(0)]], "#64748b", 1.5); line2(g, [[x0, fy(C.dv * 3.6)], [x0 + w, fy(C.dv * 3.6)]], "#f87171", 2, [8, 6]);
      txt(g, "Δv, км/ц", 8, y0 + 4, { f: F(16, 700), c: "#94a3b8" }); [0, 2, 4, 6].forEach((v) => txt(g, String(v), x0 - 8, fy(v), { f: F(16, 600), c: "#94a3b8", a: "right" }));
      const vref = Math.min(...W.ve);
      for (let k = 0; k < 6; k++) { const est = (W.ve[k] - vref) * 3.6, tru = W.slip[k] * 3.6, x = x0 + k * bw + bw * 0.15;
        g.fillStyle = W.trig[k] ? "#f87171" : "#4ade80"; const ya = fy(clamp(est, lo, hi)), yb = fy(0); g.fillRect(x, Math.min(ya, yb), bw * 0.3, Math.abs(yb - ya));
        g.fillStyle = "#38bdf8"; const yc = fy(clamp(tru, lo, hi)); g.fillRect(x + bw * 0.34, Math.min(yc, yb), bw * 0.3, Math.abs(yb - yc));
        txt(g, `${k + 1}`, x + bw * 0.32, y0 + h + 18, { f: F(18, 800), c: "#e2e8f0", a: "center" }); txt(g, `k ${nf(W.k[k], 2)}`, x + bw * 0.32, y0 + h + 42, { f: F(16, 700), c: W.k[k] < 0.95 ? "#fca5a5" : "#94a3b8", a: "center" }); }
      txt(g, "ногоон/улаан — хамгаалалтын тооцсон Δv · цэнхэр — бодит creep", 16, H - 10, { f: F(16, 600), c: "#94a3b8" });
    });
  }
  function chartFor(t) {
    if (t === "slip") return { x: "t, с", y: "Тэнхлэгийн creep, км/ц", type: "line", series: [1, 2, 3, 4, 5, 6].map((k, q) => ({ n: `${k}-р тэнхлэг`, c: ["#dc2626", "#f97316", "#eab308", "#16a34a", "#2563eb", "#7c3aed"][q] })), lines: [{ y: fin(+P.dv, 1.5), n: "Δv босго", c: "#e11d48" }] };
    return { x: "v, км/ц", y: "F, кН", type: "line", series: Object.keys(TR_I).map((k, q) => ({ n: `i = ${k}`, c: ["#0891b2", "#7c3aed", "#dc2626", "#16a34a", "#f59e0b"][q] })).concat([{ n: "Ажлын цэг", c: "#111827" }]) };
  }
  function replot() {
    const t = P.chart || "fv"; X.chartCfg(chartFor(t)); X.plotClear();
    if (t === "fv") Object.keys(TR_I).forEach((k, q) => { if (curves[Q.sh + k]) X.plotSet(q, curves[Q.sh + k]); });
  }
  function drawCurve() {
    const cv = trCurve(Q, i), pts = []; for (let v = 0; v <= 140; v += 2) pts.push([v, +cv.F(v).toFixed(1)]);
    curves[Q.sh + String(i)] = pts; X.setParam("chart", "fv"); replot();
    X.row(["F(v) шинж", nf(i, 2), +cv.FM.toFixed(0), +cv.vmax.toFixed(0), +cv.vc.toFixed(1), "—", "—", "—", "—", "—"]);
    const n = Object.keys(curves).filter((k) => k.startsWith(Q.sh) && k !== "live").length; if (n >= 2) X.step(1);
    X.result(`<b>${esc(Q.sh)}, i = ${nf(i, 2)}</b>: эхлэх зүтгэх хүч F_ст = 6·2·M_max·i·η_а/D = 6·2·${Q.M}·${nf(i, 2)}·${Q.chain[Q.chain.length - 1][1]}/${Q.D} = <b>${nf(cv.FM, 0)} кН</b>; урт хугацааны F_ур = ${nf(cv.Fc, 0)} кН, v_ур = 3.6·P_д/F_ур = <b>${nf(cv.vc, 1)} км/ц</b>; ` +
      `дээд хурд v_max = π·D·n_max·60/(1000·i) = π·${Q.D}·${Q.nmax}·0.06/${nf(i, 2)} = <b>${nf(cv.vmax, 0)} км/ц</b>; дугуйн чадал ${nf(cv.Pw, 0)} кВт (η_гинж ${nf(cv.Pw / (Q.Pe * (1 - Q.aux)) * 100, 1)} %). ` +
      `i-г ихэсгэхэд F_ст ∝ i өсч (их жинтэй галт тэрэг, өгсүүрт), v_max ∝ 1/i буурна; гиперболын хэсэг (P = const) i-ээс үл хамаарна.`);
  }
  function record() {
    const C = pr(), m = W.m, dl = m.dl.length ? m.dl.reduce((a, b) => a + b, 0) / m.dl.length : NaN, ua = m.Fp > 0 ? m.Fi / m.Fp * 100 : NaN;
    X.row(["Хий эргэлт", nf(i, 2), "—", "—", "—", C.mode === "off" ? "унтраасан" : `${C.mode === "dva" ? "Δv + dω/dt" : "Δv"}: ${nf(C.dv * 3.6, 1)} км/ц${C.mode === "dva" ? `, ${nf(C.a, 1)} м/с²` : ""}${cal ? ", D тохируулсан" : ""}`, `${m.slips} / ${m.det} / ${m.fal}`, Number.isFinite(dl) ? +dl.toFixed(0) : "—", +m.maxC.toFixed(1), Number.isFinite(ua) ? +ua.toFixed(1) : "—"]);
    if (C.mode === "off" && m.slips) X.step(2);
    if (C.mode !== "off" && m.det) X.step(3);
    X.result(`<b>Хий эргэлтийн хамгаалалт</b> (${esc(Q.ind ? "тэнхлэг тус бүрийн момент" : "бүлгийн — генераторын өдөөлт бүгдэд")}): хий эргэлт ${m.slips}, илрүүлсэн ${m.det}, худал ажилласан <b>${m.fal}</b>, дундаж хоцрогдол ${Number.isFinite(dl) ? nf(dl, 0) + " мс" : "—"}, хамгийн их creep ${nf(m.maxC, 1)} км/ц, макро-гулсалт ${nf(m.tMac, 1)} с, барьцалдалтын ашиглалт ≈ <b>${Number.isFinite(ua) ? nf(ua, 1) : "—"} %</b>. ` +
      (m.fal ? `Худал ажиллагаа: дугуйн диаметр ${nf(Math.min(...W.Dm), 1)}…${nf(Math.max(...W.Dm), 1)} мм (зөрүү ${nf((Math.max(...W.Dm) / Math.min(...W.Dm) - 1) * 100, 2)} %) — v = ${nf(W.v * 3.6, 0)} км/ц-д ${nf((Math.max(...W.Dm) / Math.min(...W.Dm) - 1) * W.v * 3.6, 2)} км/ц зөрүү үүсгэнэ; босгыг өсгөх биш, <b>диаметрийн тохируулга</b> хий. ` : "") +
      `Δv шалгуур нь бүх тэнхлэг зэрэг гулсахад (лавлах хурд ч гулсана) илрүүлэхгүй — dω/dt шалгуур (бодит галт тэрэг &lt; 0.5 м/с²-аар хурдасна) үүнийг нөхнө.`);
    W.m = { slips: 0, det: 0, fal: 0, maxC: 0, tMac: 0, Fi: 0, Fp: 0, dl: [] };
  }
  function apply(full) {
    const nq = TRS[P.ty] || TRS.dc; if (nq !== Q) { Q = nq; if (P.gear !== Q.i0) X.setParam("gear", Q.i0); full = true; }
    i = +P.gear || 4.41; curves.live = trCurve(Q, i);
    if (full || !W) { const prev = W; W = st0(); if (prev) { W.v = prev.v; W.s = prev.s; for (let k = 0; k < 6; k++) W.w[k] = prev.v / (W.Dm[k] / 2000); } }
    buildGears();
  }
  const I = {
    title: "Зүтгүүрийн дамжуулга: η-гинж, арааны дамжуулах тоо, хий эргэлтийн хамгаалалт",
    goal: "Дизель-цахилгаан дамжуулгын <b>ашигт үйлийн гинж</b>-ийг (генератор · шулуутгагч · [инвертер] · мотор · араа) ажлын цэгт блок бүрээр уншиж, тэнхлэгт өлгөсөн моторын <b>арааны дамжуулах тоо i</b>-г сонгоход зүтгэх хүч <b>F = 2M·i·η/D</b>, урт хугацааны хурд, дээд хурд <b>v_max = π·D·n_max/i</b> хэрхэн өөрчлөгдөхийг F(v) муруйгаар харьцуулах; зүтгэлтийг нэмж эсвэл тосон толбо дээр <b>дугуйн хий эргэлт</b> үүсгэж, <b>тэнхлэг хоорондын хурдны зөрүү (Δv) ба хурдатгал (dω/dt)</b>-аар илрүүлэх хамгаалалтын логикийг тохируулах, дугуйн диаметрийн зөрүүгээс худал ажиллахыг засах.",
    kit: ["Зүтгүүрийн секц: 2ТЭ116 төрлийн AC–DC (6 ТЭД, бүлгийн удирдлага) эсвэл ТЭ33A төрлийн AC–DC–AC (6 асинхрон мотор, тэнхлэг тус бүрийн инвертер) — сургалтын утга", "Co-Co тэрэг: тэнхлэгт өлгөсөн мотор, нэг шатлалт шүдлэг дамжуулга (z₁/z₂), D = 1050 / 1067 мм дугуй", "Тэнхлэг бүрийн хурдны мэдрэгч (импульсийн), хамгаалалтын контроллер", "Чадлын анализатор (блок бүрийн U, I, P), динамометр вагон"],
    theory: "<p><b>Чадлын гинж:</b> P_дугуй = P_д·(1 − k_тус)·η_г·η_ш·[η_инв]·η_м·η_а; η_м ачааллаас хамаарна (тогтмол алдагдал / зэсийн алдагдал), η_а ≈ 0.975 (нэг шатлалт шүдлэг араа + холхивч). Дугуй дээрх зүтгэх хүч <b>F = 2·M·i·η_а/D</b> (тэнхлэг бүрт), зүтгүүрийн нийт — 6 тэнхлэгийн нийлбэр. Моторын эргэлт n = v·i/(π·D) ⇒ <b>v_max = π·D·n_max·60/(1000·i)</b> км/ц. Гиперболын (P = const) хэсэг F = 3.6·P_дугуй/v нь i-ээс үл хамаарна; i нь зөвхөн эхлэх/урт хугацааны хүч ба дээд хурдыг солино. Урт хугацааны хурд v_ур = 3.6·P/F_ур (моторын халалтаар).</p>" +
      "<p><b>Хий эргэлт (боксование).</b> Дугуй–зам төмрийн хүч creep (гулсалтын хурд Δ = ω·r − v)-ийн функц: бага Δ-д шугаман өсөөд μ_max-д хүрч, цааш буурна (энд μ(Δ) = μ_max·tanh(Δ/Δ₀)·(1 − ρ(1 − e^{−(Δ−Δ₀)/Δ_s})), Δ₀ = 0.08 м/с). Тэнхлэгийн момент μ_max·N·r-ээс давбал тэнхлэг хурдасч хий эргэнэ. Зүтгэх үед урд тэнхлэгийн ачаалал буурдаг (ачааллын шилжилт ≈ 9 %) тул 1-р тэнхлэг түрүүлж гулсдаг.</p>" +
      "<p><b>Илрүүлэх логик:</b> (1) <b>Δv</b> — тэнхлэг бүрийн хурдыг хамгийн удаан тэнхлэгтэй (лавлах) харьцуулна; дугуйн диаметр 1 % зөрөхөд 60 км/ц-д 0.6 км/ц «худал» зөрүү үүснэ ⇒ диаметрийг гүйлтээр тохируулна. Бүх тэнхлэг зэрэг гулсвал Δv харагдахгүй. (2) <b>dω/dt</b> — тэнхлэгийн хурдатгал галт тэрэгний боломжит хурдатгалаас (&lt; 0.5 м/с²) хол давбал. Хариу: AC — тухайн тэнхлэгийн моментыг бууруулна; DC — генераторын өдөөлтийг (бүх тэнхлэг) бууруулна. Цуваа өдөөлттэй ТЭД-ийн «зөөлөн» шинж гулсалтыг хэсэгчлэн өөрөө хязгаарлах боловч асинхрон моторын «хатуу» шинж тэнхлэг бүрийн удирдлагатай хослон илүү өндөр барьцалдалт ашиглана.</p>",
    safety: "Тэрэг, арааны хайрцагны үзлэгийг зүтгүүрийг тоормослож, гараар тоормосыг татаж, дугуйн доор дэр (башмак) тавьж, удирдлагыг блоклосны дараа хийнэ. Ажиллаж буй араа, гол руу гар оруулахгүй. Хий эргэлтийн үед дугуй-зам төмөр халж (зам төмрийн «түлэгдэлт»), хэт эргэлтээр ТЭД-ийн коллектор, ороомог гэмтдэг (разнос) — хамгаалалтыг унтраасан туршилтыг зөвхөн стенд/симуляцид хийнэ. Тосон толбыг цэвэрлэхэд галт тэрэгний хөдөлгөөнийг хаана.",
    steps: ["Дамжуулгын төрлийг сонгож зүтгэлт өгөөд η-гинжийг блок бүрээр ажлын цэгт уншина", "Арааны дамжуулах тоог сольж F(v) шинжийг зурж F_ст, v_ур, v_max-ыг харьцуулна", "Хамгаалалтыг унтрааж зүтгэлтийг нэмэх / тосон толбо оруулж хий эргэлтийг ажиглана", "Δv ба dω/dt хамгаалалтыг тохируулж илрүүлэх хоцрогдол, барьцалдалтын ашиглалтыг үнэлнэ", "Дугуйн диаметрийн зөрүүгээс худал ажиллахыг илрүүлж, гүйлтээр диаметрийн тохируулга хийнэ"],
    params: [
      { k: "ty", n: "Дамжуулгын төрөл", opts: Object.entries(TRS).map(([k, q]) => [k, q.n]), v: "dc" },
      { k: "gear", n: "Арааны дамжуулах тоо i = z₂/z₁", opts: Object.entries(TR_I).map(([k, z]) => [k, `${z[1]}:${z[0]} = ${k}`]), v: "4.41" },
      { k: "ctl", n: "Хянагч (зүтгэлт)", u: "%", min: 0, max: 100, step: 5, v: 0 },
      { k: "mt", n: "Галт тэрэгний масс", u: "т", min: 0, max: 6000, step: 100, v: 3000 },
      { k: "mu", n: "Барьцалдалтын дээд коэффициент μ_max (хуурай ≈ 0.30)", min: 0.15, max: 0.4, step: 0.01, v: 0.3 },
      { k: "prot", n: "Хий эргэлтийн хамгаалалт", opts: [["dva", "Δv + dω/dt"], ["dv", "Зөвхөн Δv"], ["off", "Унтраасан"]], v: "dva" },
      { k: "dv", n: "Δv босго", u: "км/ц", min: 0.3, max: 5, step: 0.1, v: 1.5 },
      { k: "ath", n: "dω/dt босго (шугаман хурдатгал)", u: "м/с²", min: 0.5, max: 5, step: 0.1, v: 2 },
      { k: "up", n: "Моментыг сэргээх хурд", u: "%/с", min: 5, max: 100, step: 5, v: 30 },
      { k: "chart", n: "График", opts: [["fv", "Зүтгэх хүч F(v), арааны харьцаагаар"], ["slip", "Тэнхлэгийн creep(t)"]], v: "fv" },
    ],
    actions: [{ k: "curve", n: "F(v) шинж зурах", icon: "eye", pri: true }, { k: "spot", n: "Тосон толбо (урд 40 м)", icon: "drop" }, { k: "full", n: "Зүтгэлт 100 %", icon: "zap" }, { k: "zero", n: "Зүтгэлт 0", icon: "stop" },
      { k: "cal", n: "Диаметр тохируулах (гүйлтээр)", icon: "check" }, { k: "rec", n: "Хамгаалалтын дүн бүртгэх", icon: "rec" }, { k: "new", n: "Өөр дугуйн хос (seed)", icon: "shuffle" }],
    chart: chartFor("fv"),
    cols: ["Туршилт", "i", "F_ст, кН", "v_max, км/ц", "v_ур, км/ц", "Хамгаалалт", "Хий эргэлт / илрүүлсэн / худал", "Хоцрогдол, мс", "max creep, км/ц", "η_барьц, %"],
    view: { pos: [2.6, 8.6, 12.6], target: [-0.4, 1.9, -0.6] },
    reset() { curves = {}; cal = false; falseSeen = false; W = null; apply(true); replot(); X.result(null); panels(); },
    onParam(k) {
      if (k === "chart" || k === "dv") { replot(); return; }
      if (k === "ty" || k === "gear") { const sv = W ? { v: W.v, s: W.s } : null; apply(k === "ty"); if (sv) { W.v = sv.v; W.s = sv.s; } replot(); return; }
      if (k === "prot") W.m = { slips: 0, det: 0, fal: 0, maxC: 0, tMac: 0, Fi: 0, Fp: 0, dl: [] };
    },
    onAction(k) {
      if (!W) apply(true);
      if (k === "curve") drawCurve();
      else if (k === "spot") { W.spot = W.s + 40; X.note("Тосон толбо урд 40 м-т (30 м урт, μ ≈ 0.08) — тэнхлэгүүд дараалан өнгөрнө"); if ((P.chart || "fv") !== "slip") { X.setParam("chart", "slip"); replot(); } }
      else if (k === "full") X.setParam("ctl", 100);
      else if (k === "zero") X.setParam("ctl", 0);
      else if (k === "cal") {
        if (fin(+P.ctl, 0) > 0 || W.v * 3.6 < 10) { X.note("Тохируулгыг гүйлтээр (зүтгэлт 0, v ≥ 10 км/ц) хийнэ — тэнхлэг бүрийн импульсийг лавлах тэнхлэгтэй харьцуулж D_i-г тооцно", true); return; }
        cal = true; X.note(`Дугуйн диаметр тохируулав: ${W.Dm.map((d) => nf(d, 1)).join(" / ")} мм`); if (falseSeen) X.step(4);
      }
      else if (k === "rec") record();
      else if (k === "new") { seed = newSeed(); cal = false; falseSeen = false; const sv = { v: W.v, s: W.s }; W = st0(); W.v = sv.v; W.s = sv.s; for (let q = 0; q < 6; q++) W.w[q] = sv.v / (W.Dm[q] / 2000); X.note(`Шинэ дугуйн хосууд (seed ${seed}): D = ${W.Dm.map((d) => nf(d, 1)).join(", ")} мм`); }
    },
    tick(dt) {
      if (!W) return; dt = Math.min(0.05, dt); const C = pr(), n = Math.max(1, Math.ceil(dt / 0.0005)), h = dt / n;
      for (let q = 0; q < n; q++) step(h, C);
      if (fin(+P.ctl, 0) > 0 && W.v > 0.3) { W.tr3 += dt; if (W.tr3 > 3) X.step(0); }
      if (gp(dt) && (P.chart || "fv") === "slip" && (W.v > 0.2 || fin(+P.ctl, 0) > 0)) for (let k = 0; k < 6; k++) X.plot(k, +W.t.toFixed(2), +(W.slip[k] * 3.6).toFixed(2));
      if ((P.chart || "fv") === "fv" && gp(dt * 0.25)) X.plotSet(5, [[+(W.v * 3.6).toFixed(1), +W.F.toFixed(0)]]);
      draw(dt); if (g10(dt)) panels();
    },
    read() {
      if (!W) return [];
      const cv = curves.live || trCurve(Q, i), Fp = W.N.reduce((a, b) => a + b, 0) * fin(+P.mu, 0.3);
      return [["Хурд v", nf(W.v * 3.6, 1), "км/ц"], ["Зүтгэх хүч F (барьцалдалтын хязгаар)", `${nf(W.F, 0)} (${nf(Fp, 0)})`, "кН"], ["i · F_ст · v_max", `${nf(i, 2)} · ${nf(cv.FM, 0)} кН · ${nf(cv.vmax, 0)} км/ц`],
        ["Тэнхлэгийн creep 1…6", W.slip.map((c) => nf(c * 3.6, 1)).join(" / "), "км/ц"], ["Моментын коэффициент k", W.k.map((c) => nf(c, 2)).join(" / ")], ["Тэнхлэгийн ачаалал N₁ / N₆", `${nf(W.N[0], 0)} / ${nf(W.N[5], 0)}`, "кН"],
        ["Хий эргэлт / илрүүлсэн / худал", `${W.m.slips} / ${W.m.det} / ${W.m.fal}`], ["Диаметр тохируулга", cal ? "хийсэн" : "хийгээгүй (нэрлэсэн D)"]];
    },
    // зогсож буй үед: зүтгэлт өгсөн ба F нь хөдлөх эсэргүүцлийг давж (эсвэл тэнхлэг хий эргэж) байвал л идэвхтэй — эс бөгөөс гацсан төлөв
    busy: () => !!W && (W.v > 0.05 || (fin(+P.ctl, 0) > 0 && (W.F > (W.Wr || 0) || Math.max(...W.slip) > 0.1))),
    snap: () => W && { seed, v: W.v, s: W.s, spot: W.spot, cal, curves: Object.fromEntries(Object.entries(curves).filter(([k]) => k !== "live")) },
    load(s) {
      if (!s || !Number.isFinite(+s.seed)) return; const sd = +s.seed >>> 0, v = clamp(fin(+s.v, 0), 0, 60); // м/с; AC, i = 3.17-д v_max ≈ 203 км/ц
      if (sd !== seed || !W) { // шинэ дугуйн хос — төлөв ба арааг дахин үүсгэнэ
        seed = sd; W = null; apply(true); W.v = v; for (let q = 0; q < 6; q++) W.w[q] = v / (W.Dm[q] / 2000);
      } else { const dv = v - W.v; W.v = v; for (let q = 0; q < 6; q++) W.w[q] = Math.max(0, W.w[q] + dv / (W.Dm[q] / 2000)); } // бүтэц хэвээр: араа, гулсалтын төлөв, хамгаалалтын тоолуурыг хадгалж хурдыг л тааруулна
      W.s = clamp(fin(+s.s, 0), -1e7, 1e7); W.spot = clamp(fin(+s.spot, -1e9), -1e9, 1e7); cal = !!s.cal;
      if (s.curves && typeof s.curves === "object") for (const [k, v] of Object.entries(s.curves).slice(0, 12)) if (Array.isArray(v) && Object.values(TRS).some((q) => Object.keys(TR_I).some((i) => k === q.sh + i))) curves[k] = v.slice(0, 80).filter(Array.isArray).map((p) => [clamp(fin(+p[0]), -1e4, 1e4), clamp(fin(+p[1]), -1e4, 1e4)]);
      const ck = JSON.stringify(curves); if (ck !== curK) { curK = ck; replot(); } // «slip» графикийн шууд бичлэгийг 1.2 с тутам цэвэрлэхгүй
    },
    dispose() { gears.forEach((g) => kill(g.g)); gears = []; },
  };
  return I;
};

/* ======================= airbrake — автомат агаарын тоормос (зүтгүүр + 10 вагон) ======================= */
// Сургалтын утга: вагоны шугам 32 мм × 14 м (+ резин хоолой) V ≈ 12.5 л, нөөц резервуар 78 л, тоормосны цилиндр 356 мм (14″, A = 0.0995 м²) V ≈ 12 л,
// гол резервуар 1000 л (7.5…9.0 бар), компрессор 5.7 м³/мин, тэнцүүлэх резервуар 20 л, шугамын хэвийн даралт 5.0 бар (машинистын кран №395-ын зарчим),
// ачааны агаар хуваарилагч (№483-ын зарчим): мэдрэмж 0.15 бар, нэмэлт хоослолт 0.35 бар, тэгш (равнинный) горимд 0.25 бар өсөхөд бүрэн суллана.
const AB = { Vc: 0.0125, Vl: 0.03, Kp: 0.05, eps: 0.25, Vmr: 1.0, Ver: 0.02, mc: 0.114, mrOn: 7.5, mrOff: 9.0, pSet: 5.0, Var: 0.078, Vbc: 0.012, Kar: 0.0011, Kl: 2.5e-5, Kloco: 4e-5, tn: 12000,
  KI: 0.015, Krs: 0.05, Kre: 0.03, KVI: 0.25, Kem: 0.02, Ktail: 0.0013, sens: 0.15, qs: 0.35, rel: 0.25, tauWC: 15, tauRel: 9, Lc: 14, Ll: 18, A: 0.0995, nLev: 4.5, etaL: 0.95, Fsp: 1.5,
  tEv: 12, pEv: 0.3 }; // яаралтай хурдасгуурын гаргах хавхлага: ТМ < 0.3 бар болоход эсвэл 12 с-ийн дараа хаагдана (хурдасгуурын камер дросселоор хоосорно — сургалтын утга)
const AB_MODE = { em: { n: "Хоосон (порожний)", bc: 1.6, q: 24 }, md: { n: "Дунд (средний)", bc: 3.1, q: 60 }, ld: { n: "Ачаатай (гружёный)", bc: 4.1, q: 94 } };
const AB_POS = [[1, "I — суллах ба цэнэглэх"], [2, "II — галт тэрэгний (ажлын)"], [3, "III — тэжээлгүй хаалт"], [4, "IV — тэжээлтэй хаалт"], [5, "V — үйлчилгээний тоормос"], [6, "VI — яаралтай тоормос"]];
const RTa = 287 * 293, abC = (V) => 1e5 * V / RTa; // кг/бар
function abQ(p1, p2, K) { const a = (p1 + PA) ** 2 - (p2 + PA) ** 2; return K * a / Math.sqrt(Math.abs(a) + AB.eps); } // кг/с, 1 → 2
function abInit(G, fault) {
  const n = 11, S = { n, G, t: 0, pos: 2, mr: 8.5, er: AB.pSet, comp: true, compOn: false, tail: 0, feed: 0, settle: false, ck: fault && fault.ty === "cock" ? fault.k : -1, tCmd: null, tw: new Array(n).fill(null), out: new Float64Array(n), fl: new Float64Array(n) };
  for (const k of ["bp", "wc", "ar", "bc", "pmin", "qs", "dpf", "prev", "ev"]) S[k] = new Float64Array(n); // ev — яаралтай гаргах хавхлагын үлдсэн хугацаа, с
  S.st = new Uint8Array(n); S.dead = new Uint8Array(n); S.leak = new Float64Array(n).fill(1); S.stroke = new Float64Array(n);
  for (let j = 0; j < n; j++) { S.bp[j] = S.wc[j] = S.ar[j] = S.prev[j] = AB.pSet; }
  if (fault && fault.ty === "dead") S.dead[fault.k] = 1;
  if (fault && fault.ty === "leak") S.leak[fault.k] = 14;
  S.settle = true; for (let i = 0; i < 40000; i++) abStep(S, { mode: "ld", comp: true }, 0.002); S.settle = false; S.t = 0; // тогтворжсон цэнэглэгдсэн төлөв
  return S;
}
// нэг дэд алхам (h ≈ 1 мс): C = {mode, comp(bool)}
function abStep(S, C, h) {
  const n = S.n, G = S.G, md = AB_MODE[C.mode] || AB_MODE.ld, kc = md.bc / 1.45, cn0 = abC(AB.Vl), cnc = abC(AB.Vc * G), Cmr = abC(AB.Vmr), Car = abC(AB.Var), Cer = abC(AB.Ver);
  const out = S.out; out.fill(0);
  // шугамын хэсгүүдийн урсгал (хаалттай кран — урсгалгүй)
  for (let j = 0; j < n - 1; j++) {
    if (j === S.ck) { S.fl[j] = 0; continue; }
    let q = abQ(S.bp[j], S.bp[j + 1], j ? AB.Kp / Math.sqrt(G) : AB.Kp * 1.6); const lim = 0.45 * Math.abs(S.bp[j] - S.bp[j + 1]) * (j ? cnc : Math.min(cn0, cnc)) / h; q = clamp(q, -lim, lim);
    S.fl[j] = q; out[j] += q; out[j + 1] -= q;
  }
  // алдагдал, хвостын кран
  for (let j = 0; j < n; j++) out[j] += (j ? AB.Kl * G : AB.Kloco) * S.leak[j] * Math.max(0, S.bp[j]);
  if (S.tail > 0) { out[n - 1] += Math.max(0, abQ(S.bp[n - 1], 0, AB.Ktail)); S.tail -= h; }
  // машинистын кран (зангилаа 0) ба гол резервуар
  if (C.comp) { if (S.mr < AB.mrOn) S.compOn = true; if (S.mr >= AB.mrOff) S.compOn = false; } else S.compOn = false;
  let mrOut = 0; if (S.compOn) S.mr += AB.mc * h / Cmr;
  mrOut += AB.Kloco * 0.5 * S.mr;
  const p = S.pos, b0 = S.bp[0]; let feed = 0;
  if (p === 1) { S.er += Math.max(0, Math.min(S.mr, b0, AB.pSet + 1.2) - S.er) * Math.min(1, h / 0.3); const q = Math.max(0, abQ(S.mr, b0, AB.KI)); out[0] -= q; mrOut += q; feed += q; }
  else if (p === 2) { if (S.er < AB.pSet) S.er = Math.min(AB.pSet, S.er + 0.6 * h); else if (S.er > AB.pSet + 0.003) S.er -= 0.004 * h; }
  else if (p === 5) S.er = Math.max(0, S.er - 0.25 * (S.er + PA) / (AB.pSet + PA) * h);
  else if (p === 6) { S.er = Math.max(0, S.er - 1.5 * h); out[0] += Math.max(0, abQ(b0, 0, AB.KVI)); }
  if (p === 2 || p === 4 || p === 5) { const o = clamp((S.er - b0) / 0.08, -1, 1);
    if (o > 0) { const q = AB.Krs * o * Math.max(0, abQ(S.mr, b0, 1)); out[0] -= q; mrOut += q; feed += q; } else if (o < 0) out[0] += AB.Kre * -o * Math.max(0, abQ(b0, 0, 1)); }
  S.mr = Math.max(0, S.mr - mrOut * h / Cmr); S.feed += (feed - S.feed) * Math.min(1, h / 0.5);
  // агаар хуваарилагчид
  for (let j = 0; j < n; j++) {
    const bp = S.bp[j], Cj = j ? cnc : cn0, ca = Car * (j ? G : 1), dp = (bp - S.prev[j]) / h; S.prev[j] = bp; S.dpf[j] += (dp - S.dpf[j]) * Math.min(1, h / 0.15);
    let st = S.st[j];
    if (!S.dead[j]) {
      if (st === 0) { S.wc[j] += (bp - S.wc[j]) * h / AB.tauWC; if (S.settle) S.wc[j] = bp; if (S.wc[j] - bp > AB.sens) { st = 1; S.pmin[j] = bp; S.qs[j] = AB.qs * Cj; } }
      if (st < 2 && !S.settle && S.dpf[j] < -1.5 / Math.sqrt(j ? G : 1) && bp < 4.6) { st = 2; S.pmin[j] = bp; S.ev[j] = AB.tEv; }
      if (st === 1) { S.pmin[j] = Math.min(S.pmin[j], bp); if (bp > S.pmin[j] + AB.rel) { st = 0; S.wc[j] = Math.min(S.wc[j], bp + 0.08); } }
      if (st === 2 && bp > 3.5 && bp > S.pmin[j] + 0.3) { st = 0; S.wc[j] = Math.min(S.wc[j], bp + 0.08); }
      if (st === 2) S.pmin[j] = Math.min(S.pmin[j], bp);
    }
    S.st[j] = st;
    // нэмэлт хоослолт ба яаралтай хурдасгуур — шугамын агаарыг орон нутагт гаргана
    if (st === 1 && S.qs[j] > 0) { const q = Math.min(S.qs[j], AB.qs * Cj / (0.5 * Math.sqrt(j ? G : 1)) * h); S.qs[j] -= q; out[j] += q / h; }
    // яаралтай гаргалт: шугам хоосортол (ТМ < pEv) эсвэл tEv хугацаанд л нээлттэй — дараа нь шугамыг I/II байрлалаар цэнэглэж болно (цилиндр st = 2 хэвээр)
    if (st === 2 && S.ev[j] > 0) { if (bp > AB.pEv) { out[j] += Math.max(0, abQ(bp, 0, AB.Kem * (j ? G : 1))); S.ev[j] = Math.max(0, S.ev[j] - h); } else S.ev[j] = 0; }
    else if (st !== 2) S.ev[j] = 0;
    // нөөц резервуарыг шугамаас цэнэглэх (буцах хавхлагаар)
    if (st === 0 && bp > S.ar[j]) { const q = Math.min(abQ(bp, S.ar[j], AB.Kar * (j ? G : 1)), 0.45 * (bp - S.ar[j]) * Math.min(Cj, ca) / h); S.ar[j] += q * h / ca; out[j] += q; }
    // тоормосны цилиндр
    const rb = AB.Vbc / AB.Var;
    if (st === 0) S.bc[j] = Math.max(0, S.bc[j] - S.bc[j] * h / AB.tauRel);
    else { const tgt = st === 2 ? md.bc : clamp(kc * (S.wc[j] - bp - 0.08), 0, md.bc), lim = (S.ar[j] + rb * S.bc[j]) / (1 + rb), tg = Math.min(tgt, lim);
      if (S.bc[j] < tg) { const d = Math.min(tg - S.bc[j], (st === 2 ? 0.7 : 0.2) * h); S.bc[j] += d; S.ar[j] -= rb * d; } }
    S.stroke[j] = S.bc[j] < 0.35 ? 0 : clamp((S.bc[j] - 0.35) / 0.3, 0, 1);
  }
  for (let j = 0; j < n; j++) S.bp[j] = Math.max(0, S.bp[j] - out[j] * h / (j ? cnc : cn0));
  if (S.tCmd != null) for (let j = 0; j < n; j++) if (S.tw[j] == null && S.bc[j] > 0.1) S.tw[j] = S.t - S.tCmd;
  S.t += h;
}
// шугамын эхнээс зангилааны дунд хүртэлх зай (м)
const abX = (j, G) => j ? AB.Ll + (j - 0.5) * AB.Lc * G : AB.Ll / 2;
// нэг вагоны колодкийн шахалт (кН, нэг колодкод) ба нийт: K = (p·A − F_пүрш)·n·η / 8
const abK = (bc) => Math.max(0, bc * 100 * AB.A - AB.Fsp) * AB.nLev * AB.etaL / 8;

M.airbrake = (X) => {
  const P = X.p;
  let seed = newSeed(), fault = null, S = null, G = 1, wave = null, lastW = null, dens = null, tailT = null, relT = -1, svcT = null, p1T = 0, p1Warn = false, charged = false, released = false;
  let dRes = { II: null, IV: null }, tailRes = null, decided = null, tPlot = -1e9, hA = 0, ovr = false;
  const g10 = gate(10), gx = gate(2), low = isLow(), NV = 11, LV = 1.72, SP = 1.86, X0 = -(NV - 1) * SP / 2, ZT = -1.0, HH = 0.001;
  const C = { mode: "ld", comp: true }, vx = (j) => X0 + j * SP, carN = () => 10 * G, axles = () => 40 * G, norm = () => AB.tn / axles();
  const grp = (j) => !j ? "Зүтгүүр" : G === 1 ? `№${j}` : `№${(j - 1) * G + 1}–${j * G}`;
  function faultFor(sd) { const r = rng((sd ^ 0x5bd1e995) >>> 0), u = r();
    if (u < 0.18) return null;
    if (u < 0.5) return { ty: "cock", k: 2 + Math.floor(r() * 7) };
    if (u < 0.76) return { ty: "dead", k: 1 + Math.floor(r() * 10) };
    return { ty: "leak", k: 1 + Math.floor(r() * 10) }; }
  /* ---- 3D: газар, зам ---- */
  X.add(X.box(23.5, 0.1, 9.6, "#d6d3cd", { r: 0.95 }), 0, -0.1, 0.4);
  inst(X, new T.BoxGeometry(0.22, 0.06, 1.1), X.mat("#78716c", { r: 0.9 }), Array.from({ length: 42 }, (_, i) => [-10.6 + i * 0.517, 0.0, ZT, 1, 1, 1]));
  [-0.36, 0.36].forEach((dz) => X.add(X.box(22.0, 0.05, 0.05, "#9ca3af", { m: 0.85, r: 0.3 }), 0, 0.03, ZT + dz));
  /* ---- вагонууд (тунгалаг их бие — дарж сонгоно) ---- */
  const shM = own(X, "#c2410c", { op: 0.13, r: 0.5 }), lcM = own(X, "#2563eb", { op: 0.16, r: 0.5 });
  const shells = [];
  for (let j = 0; j < NV; j++) {
    const b = X.box(LV, j ? 0.78 : 0.86, 0.96, j ? shM : lcM); b.position.set(vx(j), 0.46, ZT); b.renderOrder = 5; X.g.add(b); shells.push(b);
    if (j) X.tag(b, `Вагон ${grp(j)} (тунгалаг схем: нөөц резервуар, агаар хуваарилагч, тоормосны цилиндр) — дарж сонгоно`, () => { X.setParam("car", j); selCar(); });
    else X.tag(b, "Зүтгүүр: компрессор, гол резервуар (ГР), машинистын кран №395, зүтгүүрийн агаар хуваарилагч ба цилиндр");
  }
  inst(X, new T.BoxGeometry(LV - 0.04, 0.06, 0.9), X.mat("#3f3f46", { m: 0.5, r: 0.5 }), Array.from({ length: NV }, (_, j) => [vx(j), 0.42, ZT]));
  const wl = []; for (let j = 0; j < NV; j++) for (const dx of [-0.62, -0.4, 0.4, 0.62]) for (const dz of [-0.36, 0.36]) wl.push([vx(j) + dx, 0.15, ZT + dz, 1, 1, 1, Math.PI / 2, 0, 0]);
  inst(X, new T.CylinderGeometry(0.15, 0.15, 0.05, 20), X.mat("#27272a", { m: 0.7, r: 0.4 }), wl);
  // тоормосны шугам (зангилаа бүр — өнгө даралтаар), өнцгийн кранууд
  const bpI = inst(X, new T.CylinderGeometry(0.04, 0.04, 1, 10), X.mat("#ffffff", { r: 0.5 }), Array.from({ length: NV }, (_, j) => [vx(j), 0.5, ZT + 0.5, 1, SP - 0.02, 1, 0, 0, Math.PI / 2]), ["#16a34a"]);
  const ckList = []; for (let j = 0; j < NV; j++) { if (j) ckList.push([vx(j) - LV / 2 + 0.04, 0.56, ZT + 0.5]); ckList.push([vx(j) + LV / 2 - 0.04, 0.56, ZT + 0.5]); }
  const ckI = inst(X, new T.BoxGeometry(0.2, 0.04, 0.04), X.mat("#ffffff", { r: 0.5 }), ckList, ["#eab308"]);
  const dum = new T.Object3D(), tc = new T.Color();
  function setCock(i, open, red) { const q = ckList[i]; dum.position.set(q[0], q[1], q[2]); dum.rotation.set(0, open ? 0 : Math.PI / 2, 0); dum.scale.set(1, 1, 1); dum.updateMatrix(); ckI.setMatrixAt(i, dum.matrix); ckI.setColorAt(i, tc.set(red ? "#dc2626" : "#eab308")); ckI.instanceMatrix.needsUpdate = true; ckI.instanceColor.needsUpdate = true; }
  const TAIL = ckList.length - 1; setCock(TAIL, false);
  // вагон бүрийн доторх тоног: нөөц резервуар, хуваарилагч, цилиндр ба штог
  const arI = inst(X, new T.CylinderGeometry(0.12, 0.12, 0.55, 18), X.mat("#94a3b8", { m: 0.5, r: 0.4 }), Array.from({ length: NV }, (_, j) => [vx(j) - 0.42, 0.66, ZT + 0.05, 1, 1, 1, 0, 0, Math.PI / 2]));
  const dsI = inst(X, new T.BoxGeometry(0.22, 0.24, 0.18), X.mat("#ffffff", { r: 0.5 }), Array.from({ length: NV }, (_, j) => [vx(j) + 0.02, 0.62, ZT + 0.28]), ["#64748b"]);
  const bcI = inst(X, new T.CylinderGeometry(0.11, 0.11, 0.26, 18), X.mat("#ffffff", { m: 0.4, r: 0.4 }), Array.from({ length: NV }, (_, j) => [vx(j) + 0.36, 0.64, ZT + 0.05, 1, 1, 1, 0, 0, Math.PI / 2]), ["#a1a1aa"]);
  const rodI = inst(X, new T.CylinderGeometry(0.025, 0.025, 0.3, 8), X.mat("#e5e7eb", { m: 0.85, r: 0.25 }), Array.from({ length: NV }, (_, j) => [vx(j) + 0.55, 0.64, ZT + 0.05, 1, 1, 1, 0, 0, Math.PI / 2]));
  // зүтгүүр: гол резервуар, компрессор
  X.add(cylX(X, 0.17, 0.95, "#475569", { m: 0.5, r: 0.4 }), vx(0) - 0.05, 0.86, ZT - 0.22);
  X.add(X.box(0.36, 0.3, 0.3, "#0f766e", { r: 0.5 }), vx(0) + 0.5, 0.48, ZT - 0.2);
  const fly = X.cyl(0.13, 0.13, 0.05, "#1f2937", { m: 0.6 }); fly.rotation.x = Math.PI / 2; fly.position.set(vx(0) + 0.5, 0.63, ZT - 0.03); X.g.add(fly);
  const flySp = X.box(0.24, 0.03, 0.06, "#f59e0b"); flySp.position.set(0, 0.07, 0); fly.add(flySp);
  const sel = X.box(LV + 0.1, 0.02, 1.25, own(X, "#facc15", { op: 0.55, e: "#facc15", ei: 0.4 })); X.g.add(sel);
  // вагоны дугаарын тууз (газар дээр)
  const [stCv, stC] = canvas(2048, 64), stTex = ctex(stCv), strip = new T.Mesh(new T.PlaneGeometry(NV * SP, NV * SP * 64 / 2048), new T.MeshBasicMaterial({ map: stTex, transparent: true, toneMapped: false }));
  strip.rotation.x = -Math.PI / 2; strip.position.set(0, 0.0, ZT + 0.95); X.g.add(strip);
  function drawStrip() { stC.clearRect(0, 0, 2048, 64); const w = 2048 / NV; for (let j = 0; j < NV; j++) txt(stC, grp(j), w * (j + 0.5), 32, { f: F(30, 800), c: "#1f2937", a: "center" }); stTex.needsUpdate = true; }
  /* ---- машинистын кран №395 ---- */
  const VXc = -6.9, VZc = 3.1, PANG = [-72, -42, -14, 14, 42, 76].map((a) => a * D2R);
  X.add(X.cyl(0.2, 0.26, 1.05, "#334155", { m: 0.4 }), VXc, 0, VZc);
  X.add(X.cyl(0.46, 0.46, 0.34, "#52525b", { m: 0.6, r: 0.35 }), VXc, 1.05, VZc);
  const [dCv, dC] = canvas(512, 512); dC.fillStyle = "#e5e7eb"; dC.beginPath(); dC.arc(256, 256, 250, 0, TAU); dC.fill();
  PANG.forEach((a, i) => { const x = 256 + Math.sin(a) * 196, y = 256 + Math.cos(a) * 196; txt(dC, ["I", "II", "III", "IV", "V", "VI"][i], x, y, { f: F(46, 800), c: i === 5 ? "#dc2626" : "#111827", a: "center" }); });
  const disc = new T.Mesh(new T.CircleGeometry(0.46, 40), new T.MeshBasicMaterial({ map: ctex(dCv), toneMapped: false })); disc.rotation.x = -Math.PI / 2; disc.position.set(VXc, 1.395, VZc); X.g.add(disc);
  const hdl = new T.Group(); hdl.position.set(VXc, 1.42, VZc); X.g.add(hdl);
  const arm = X.box(0.08, 0.06, 0.72, "#111827", { m: 0.5 }); arm.position.z = 0.36; hdl.add(arm); const knob = X.sphere(0.09, "#dc2626", { seg: 16 }); knob.position.set(0, 0.04, 0.74); hdl.add(knob);
  X.tag(hdl, "Машинистын кран №395 (зарчим): I суллах-цэнэглэх · II галт тэрэгний · III тэжээлгүй хаалт · IV тэжээлтэй хаалт · V үйлчилгээний · VI яаралтай — дарж дараагийн байрлал", () => { const p = (S.pos % 6) + 1; X.setParam("pos", p); setPos(p); });
  X.label("Машинистын кран №395", [VXc, 2.0, VZc]);
  // манометрүүд: зүтгүүр (ТМ/УР, ГР/ТЦ), сонгосон вагон (ТМ/ЗР, ТЦ)
  X.add(X.box(2.3, 1.55, 0.16, "#cbd5e1", { r: 0.6 }), -4.1, 0, 2.95); X.add(X.box(2.3, 1.55, 0.16, "#cbd5e1", { r: 0.6 }), 4.6, 0, 2.95);
  const mkG = (x, o) => { const q = gauge(X, Object.assign({ r: 0.46, min: 0, max: 10, step: 2, two: true }, o)); q.g.position.set(x, 1.05, 3.06); q.g.rotation.x = -0.32; X.g.add(q.g); return q; };
  const gL1 = mkG(-4.65, { title: "ТМ · УР", c1: "#dc2626", c2: "#111827" }), gL2 = mkG(-3.55, { title: "ГР · ТЦ", red: 9, c1: "#dc2626", c2: "#111827" });
  const gC1 = mkG(4.05, { title: "ТМ · ЗР", c1: "#dc2626", c2: "#111827" }), gC2 = mkG(5.15, { title: "ТЦ", max: 6, step: 1, two: false });
  const cS = X.screen(2.2, 0.4, { px: 512, bg: "#0b1220" }); cS.mesh.position.set(4.6, 0.32, 3.05); cS.mesh.rotation.x = -0.32; X.g.add(cS.mesh);
  X.label("Зүтгүүрийн манометр", [-4.1, 1.85, 2.95]); const selL = X.label("Сонгосон вагон", [4.6, 1.85, 2.95]);
  /* ---- машинистын самбар (дэлгэц) ---- */
  const pD = X.device({ w: 10.6, h: 3.6, d: 0.3, color: "#cbd5e1", screen: { w: 10.3, h: 3.3, px: 1024, bg: "#06111c", y: 1.78 }, label: "" }); X.add(pD.g, 0, 1.75, -3.4);
  X.tag(pD.g, "Самбар: зангилаа бүрийн тоормосны шугам (ТМ) ба цилиндрийн (ТЦ) даралт, тэжээлийн урсгал, сорилын таймер");
  /* ---- агаар гарах бөөмс (кран, хвостын кран, яаралтай хавхлага) ---- */
  const NP = low ? 150 : 420, pt = ptsys(X, NP, { scale: 420 }), pV = new Float32Array(NP * 3), pL = new Float32Array(NP), pr = rng(77); let pI = 0;
  for (let i = 0; i < NP; i++) { pt.pc[i * 3] = pt.pc[i * 3 + 1] = pt.pc[i * 3 + 2] = 0.92; pt.al[i] = 0; pt.sz[i] = 0.1; }
  function emit(x, y, z, vx0, vy0, vz0, k) { for (let q = 0; q < k; q++) { const i = pI; pI = (pI + 1) % NP; pt.pos[i * 3] = x; pt.pos[i * 3 + 1] = y; pt.pos[i * 3 + 2] = z; pV[i * 3] = vx0 + (pr() - 0.5) * 0.6; pV[i * 3 + 1] = vy0 + (pr() - 0.5) * 0.4; pV[i * 3 + 2] = vz0 + (pr() - 0.5) * 0.6; pL[i] = 1; } }
  /* ---- логик ---- */
  function rebuild() {
    G = P.cs === "60" ? 6 : 1; fault = faultFor(seed); S = abInit(G, fault); S.pos = +P.pos || 2;
    wave = lastW = dens = tailT = svcT = decided = null; relT = -1; p1T = 0; p1Warn = false; charged = released = ovr = false; dRes = { II: null, IV: null }; tailRes = null; tPlot = -1e9;
    for (let i = 0; i < ckList.length; i++) setCock(i, i !== TAIL, false);
    drawStrip(); selCar(); replot(); hA = PANG[S.pos - 1];
  }
  function selCar() { const k = clamp(Math.round(fin(+P.car, 1)), 1, 10); sel.position.set(vx(k), 0.0, ZT); selL.set(`Сонгосон: вагон ${grp(k)}`); }
  const anyBC = (th) => { for (let j = 0; j < NV; j++) if (S.bc[j] > th) return true; return false; };
  function setPos(p) {
    p = clamp(Math.round(fin(+p, 2)), 1, 6); const prev = S.pos; if (p === prev) return; S.pos = p;
    if (p !== 4 && p !== 5) svcT = null; if (p !== 1) relT = -1;
    if ((p === 5 || p === 6) && prev < 5 && !anyBC(0.1) && !(wave && !wave.done)) { S.tCmd = S.t; S.tw.fill(null); wave = { ty: p === 6 ? "emg" : "svc", t0: S.t, er0: S.er, b0: S.bp[0], done: false, G }; }
    if (p === 1) { p1T = 0; released = true; }
    if (dens && dens.ph === "run" && p !== dens.pos) { dens = null; X.note("Кранны байрлал өөрчлөгдсөн тул нягтын сорил цуцлагдав", true); }
  }
  function service() {
    if (S.pos === 6 || S.st.some((s) => s === 2)) { X.note("Яаралтай тоормослолтын дараа эхлээд I байрлалаар суллаж цэнэглэнэ", true); return; }
    const d = anyBC(0.1) ? 0.4 : 0.6, tg = S.er - d;
    if (tg < AB.pSet - 1.6) { X.note("Бүрэн үйлчилгээний тоормос (≈ 1.5 бар бууралт) — цааш бууруулахад цилиндрийн даралт өсөхгүй (тэнцвэржсэн)", true); return; }
    svcT = { tg }; X.setParam("pos", 5); setPos(5); X.note(`V байрлал: УР-ыг ${nf(d, 1)} бар бууруулаад IV (тэжээлтэй хаалт) руу шилжинэ`);
  }
  function release() { X.setParam("pos", 1); setPos(1); relT = 10; X.note("I байрлал: шугамыг ГР-аас хурдан цэнэглэнэ — УР 5.2 бар хүрмэгц II байрлал (хэт цэнэглэлт аажим арилна)"); }
  function densStart() {
    if (dens) { dens = null; X.note("Нягтын сорилыг цуцлав"); return; }
    if (tailT) { X.note("Сүүлийн краны сорил дуусахыг хүлээ", true); return; }
    if (S.pos !== 2 && S.pos !== 4) { X.note("Нягтын сорилыг II (галт тэрэгний) байрлалд, эсвэл 0.5–0.6 бар-ын шатны дараа IV байрлалд хийнэ", true); return; }
    if (S.pos === 4 && !anyBC(0.4)) { X.note("IV байрлалын сорилын өмнө үйлчилгээний шат (−0.6 бар) хий", true); return; }
    if (S.pos === 2 && anyBC(0.3)) { X.note("Тоормос бүрэн суллагдаагүй байна — шугамыг цэнэглээд хүлээ", true); return; }
    dens = { ph: "chg", pos: S.pos, mr0: 0, t0: 0 }; X.note("ГР-ыг 8.8 бар хүртэл цэнэглээд компрессорыг зогсоож, ГР-ын даралт 0.5 бар буурах хугацааг хэмжинэ");
  }
  function densEnd(t) {
    const nm = norm(), pos = dens.pos; dens = null;
    let ok, why;
    if (pos === 2) { dRes.II = t; ok = t >= nm; why = ok ? `≥ норм ${nf(nm, 0)} с` : `&lt; норм ${nf(nm, 0)} с — шугамын нягт хангалтгүй`; }
    else { dRes.IV = t; const ref = dRes.II; ok = ref == null ? t >= nm : t >= 0.9 * ref; why = ref == null ? "II-ийн сорил хийгээгүй (нормтой харьцуулав)" : ok ? `II-ээс ${t >= ref ? "+" : ""}${nf((t / ref - 1) * 100, 0)} % — зөвшөөрөгдөх (≥ −10 %)` : `II-ээс ${nf((t / ref - 1) * 100, 0)} % — 10 %-иас их буурсан: цилиндр/хуваарилагчийн алдагдал`; }
    X.row([`Нягтын сорил (${pos === 2 ? "II" : "IV"})`, `${carN()} вагон`, AB_MODE[C.mode].n, "—", pos === 4 ? `${nf(S.bc[1], 2)} / ${nf(S.bc[NV - 1], 2)}` : "—", "—", "—", `${nf(t, 0)} (${nf(nm, 0)})`, nf(S.feed * 50000, 0), ok ? "хэвийн" : "ГЭМТЭЛТЭЙ"]);
    X.result(`<b>Нягтын сорил (${pos === 2 ? "II" : "IV"} байрлал)</b>: компрессор зогссоноос ГР-ын даралт 0.5 бар буурах хугацаа <b>${nf(t, 0)} с</b> — ${why}. Норм (сургалтын утга) t ≥ ${AB.tn}/n_тэнхлэг = ${AB.tn}/${axles()} = ${nf(nm, 0)} с (ГР 1000 л). ` +
      `Агаарын алдагдал ≈ V_ГР·Δp/t = 1000·0.5/${nf(t, 0)} ≈ <b>${nf(500 / t * 60, 0)} л/мин</b> (атм.). IV байрлалын хугацаа II-ийнхээс 10 %-иас их богино байвал цилиндр, хуваарилагч, нөөц резервуарын нягт муу.`);
    if (dRes.II != null && dRes.IV != null) X.step(1);
  }
  function tailStart() {
    if (S.pos !== 2 || anyBC(0.3)) { X.note("Сүүлийн краныг II байрлалд, тоормос суллагдсан, шугам цэнэглэгдсэн үед нээнэ", true); return; }
    if (tailT) return; if (dens) { X.note("Нягтын сорил явагдаж байна — дуусгах эсвэл цуцлах", true); return; } S.tail = 6; tailT = { t: 0, f0: S.feed, mx: S.feed, b0: S.bp[0], bmin: S.bp[0], bt0: S.bp[NV - 1], btmin: S.bp[NV - 1] }; setCock(TAIL, true, false);
    X.note("Сүүлийн вагоны өнцгийн краныг 6 с нээв — зүтгүүрт тэжээлийн урсгал (ТМ-ийн уналт) өсөх ёстой");
  }
  function tailEnd() {
    const r = tailT, rise = (r.mx - r.f0) * 50000, ok = rise >= 30; tailT = null; setCock(TAIL, false, false); tailRes = { rise, ok };
    X.row(["Сүүлийн кран (нэвтрэлт)", `${carN()} вагон`, "II", nf(r.b0 - r.bmin, 2), "—", "—", "—", "—", `${nf(r.f0 * 50000, 0)} → ${nf(r.mx * 50000, 0)}`, ok ? "шугам нэвтэрнэ" : "ШУГАМ ХААЛТТАЙ"]);
    X.result(`<b>Шугамын нэвтрэлт</b>: сүүлийн краныг нээхэд зүтгүүрийн тэжээлийн урсгал ${nf(r.f0 * 50000, 0)} → <b>${nf(r.mx * 50000, 0)} л/мин</b> (+${nf(rise, 0)}), сүүлийн зангилааны ТМ ${nf(r.bt0, 2)} → ${nf(r.btmin, 2)} бар, зүтгүүрийн ТМ −${nf(r.b0 - r.bmin, 2)} бар. ` +
      (ok ? "Урсгал өссөн — агаар бүх шугамаар сүүл хүртэл гүйж байна." : "Урсгал өсөөгүй — сүүлийн кран зүтгүүртэй холбоогүй: шугамын дунд <b>өнцгийн кран хаалттай</b> байх магадлалтай (хаалттай хэсгийн вагонууд тоормослохгүй)."));
    X.step(3);
  }
  function waveEnd() {
    const w = wave; w.done = true; const pts = [];
    for (let j = 1; j < NV; j++) if (S.tw[j] != null) pts.push([abX(j, G), S.tw[j]]);
    const f = pts.length >= 3 ? X.linfit(pts) : null; w.v = f && f.a > 1e-6 ? 1 / f.a : NaN; w.pts = pts; w.tt = S.tw[NV - 1];
    const miss = [], missJ = []; for (let j = 1; j < NV; j++) if (S.bc[j] < 0.2) { miss.push(grp(j)); missJ.push(j); } w.miss = miss; w.missJ = missJ;
    const Kc = abK(S.bc[1]), q = AB_MODE[C.mode].q; let sK = 0; for (let j = 1; j < NV; j++) sK += 8 * abK(S.bc[j]) * G; const th = sK / (carN() * q * GW);
    w.th = th; lastW = w;
    X.row([w.ty === "emg" ? "Яаралтай тоормос" : "Үйлчилгээний тоормос", `${carN()} вагон`, AB_MODE[C.mode].n, nf(w.b0 - S.bp[0], 2), `${nf(S.bc[1], 2)} / ${nf(S.bc[NV - 1], 2)}`, Number.isFinite(w.v) ? +w.v.toFixed(0) : "—", w.tt != null ? +w.tt.toFixed(1) : "—", "—", "—", miss.length ? `тоормослоогүй: ${miss.join(", ")}` : `ϑ ${nf(th, 2)}`]);
    X.result(`<b>${w.ty === "emg" ? "Яаралтай" : "Үйлчилгээний"} тоормос</b>: тоормосны долгион (зангилаа бүрийн цилиндр 0.1 бар-д хүрэх хугацаа t(x)-ийн шугаман тохируулга) <b>v = ${Number.isFinite(w.v) ? nf(w.v, 0) : "—"} м/с</b>${f ? ` (R² ${nf(f.r2, 3)})` : ""}, сүүлийн вагон ${w.tt != null ? nf(w.tt, 1) + " с" : "тоормослоогүй"}. ` +
      `Шугамын бууралт Δp = ${nf(w.b0 - S.bp[0], 2)} бар → 1-р вагоны ТЦ ${nf(S.bc[1], 2)} бар (${esc(AB_MODE[C.mode].n)} горим, дээд ${AB_MODE[C.mode].bc} бар). Нэг колодкийн шахалт K = (p_ц·A − F_пүрш)·n·η/8 = (${nf(S.bc[1], 2)}·100·${AB.A} − ${AB.Fsp})·${AB.nLev}·${AB.etaL}/8 = <b>${nf(Kc, 1)} кН</b>; ` +
      `галт тэрэгний тоормосны коэффициент ϑ = ΣK/(Q·g) = ${nf(sK, 0)}/(${carN()}·${q}·9.81) = <b>${nf(th, 3)}</b>; нийлмэл колодкийн φ_кр = 0.36·(v+150)/(2v+150) ⇒ 60 км/ц-д тоормослох хүч B = ΣK·φ_кр ≈ ${nf(sK * 0.36 * 210 / 270, 0)} кН.` +
      (miss.length ? ` <b>Тоормослоогүй: ${esc(miss.join(", "))}</b> — шалтгааныг (хаалттай кран эсвэл хуваарилагч) нэвтрэлт ба нягтын сорилоор ялга.` : ""));
    if (Number.isFinite(w.v)) X.step(2);
    if ((P.chart || "pt") === "wave") replot();
  }
  function decide() {
    const dg = P.dg || "none", dk = clamp(Math.round(fin(+P.dk, 1)), 1, 10), ty = fault ? fault.ty : "none";
    const tOk = dg === ty, kOk = !fault || (ty === "leak" ? Math.abs(dk - fault.k) <= 1 : dk === fault.k), sc = tOk ? (kOk ? 100 : 70) : 0;
    const NAMES = { none: "гэмтэлгүй", cock: "хаалттай өнцгийн кран", dead: "ажиллахгүй агаар хуваарилагч", leak: "шугамын их алдагдал" };
    const where = !fault ? "" : fault.ty === "cock" ? ` (${grp(fault.k)} ба ${grp(fault.k + 1)}-ийн хооронд)` : ` (${grp(fault.k)})`;
    decided = { sc }; if (fault && fault.ty === "cock") setCock(2 * fault.k, false, true);
    const tests = [dRes.II != null ? "нягт II" : null, dRes.IV != null ? "нягт IV" : null, tailRes ? "нэвтрэлт" : null, lastW ? "тоормосны шалгалт" : null].filter(Boolean);
    X.row(["Шийдвэр", `${carN()} вагон`, "—", "—", "—", "—", "—", "—", "—", `${esc(NAMES[dg])}${dg !== "none" ? " №" + dk : ""} → ${sc} %`]);
    X.result(`<b>Шийдвэр: ${sc} %.</b> Бодит: <b>${NAMES[ty]}${where}</b>; таны дүгнэлт: ${NAMES[dg]}${dg !== "none" ? ` (№${dk})` : ""}. Хийсэн сорил: ${tests.length ? tests.join(", ") : "байхгүй"}. ` +
      "Ялгах шинж: хаалттай кран — түүнээс хойших бүх вагон тоормослохгүй, сүүлийн кранаар урсгал өсөхгүй, нягтын хугацаа хэт урт (жижиг эзлэхүүн); хуваарилагч ажиллахгүй — зөвхөн нэг вагон тоормослохгүй, шугам хэвийн; их алдагдал — нягтын хугацаа нормоос богино, тэжээлийн урсгал их, тоормос бүгд ажиллана.");
    X.step(4);
  }
  /* ---- дүрслэл ---- */
  const cDist = [X.col("#64748b"), X.col("#f59e0b"), X.col("#dc2626")], cG = X.col("#a1a1aa"), cR = X.col("#dc2626");
  function bpCol(p, out) { // 0 → улаан, 3.5 → улбар шар, 4.6 → шар, 5.0 → ногоон, 5.5+ → цэнхэр (хэт цэнэглэлт)
    if (p < 3.5) return out.setRGB(0.86, 0.15 + 0.3 * p / 3.5, 0.15);
    if (p < 4.6) return out.setRGB(0.92, 0.45 + 0.4 * (p - 3.5) / 1.1, 0.1);
    if (p < 5.05) { const u = (p - 4.6) / 0.45; return out.setRGB(0.92 - 0.83 * u, 0.85 - 0.2 * u, 0.1 + 0.15 * u); }
    const u = clamp((p - 5.05) / 0.5, 0, 1); return out.setRGB(0.09 + 0.06 * u, 0.65 - 0.2 * u, 0.25 + 0.7 * u);
  }
  function draw(dt) {
    for (let j = 0; j < NV; j++) {
      bpI.setColorAt(j, bpCol(S.bp[j], tc)); dsI.setColorAt(j, cDist[S.st[j]]); bcI.setColorAt(j, tc.copy(cG).lerp(cR, clamp(S.bc[j] / 4, 0, 1)));
      dum.position.set(vx(j) + 0.55 + S.stroke[j] * 0.16, 0.64, ZT + 0.05); dum.rotation.set(0, 0, Math.PI / 2); dum.scale.set(1, 1, 1); dum.updateMatrix(); rodI.setMatrixAt(j, dum.matrix);
    }
    bpI.instanceColor.needsUpdate = dsI.instanceColor.needsUpdate = bcI.instanceColor.needsUpdate = true; rodI.instanceMatrix.needsUpdate = true;
    hA += (PANG[S.pos - 1] - hA) * Math.min(1, dt * 10); hdl.rotation.y = hA;
    if (S.compOn) fly.rotation.y += dt * 25;
    gL1.set(S.bp[0], S.er); gL2.set(S.mr, S.bc[0]); const k = clamp(Math.round(fin(+P.car, 1)), 1, 10); gC1.set(S.bp[k], S.ar[k]); gC2.set(S.bc[k]);
    // бөөмс
    const tw = +P.tw || 5;
    if (S.dpf[0] < -0.08 || S.pos === 6) emit(VXc - 0.1, 0.85, VZc + 0.3, -0.2, -0.6, 0.6, S.pos === 6 ? 4 : 1 + (S.dpf[0] < -0.3 ? 1 : 0));
    if (S.tail > 0 && pr() < 0.9) emit(vx(NV - 1) + LV / 2 + 0.05, 0.5, ZT + 0.5, 1.4, 0.1, 0.3, 3);
    for (let j = 1; j < NV; j++) if (S.st[j] === 2 && S.bp[j] > 0.25 && pr() < 0.5) emit(vx(j) + 0.02, 0.45, ZT + 0.4, 0, -0.5, 0.8, 1);
    for (let i = 0; i < NP; i++) { if (pL[i] <= 0) { pt.al[i] = 0; continue; } pL[i] -= dt * (0.9 + 0.1 * tw / 5); const i3 = i * 3;
      pt.pos[i3] += pV[i3] * dt; pt.pos[i3 + 1] += pV[i3 + 1] * dt; pt.pos[i3 + 2] += pV[i3 + 2] * dt; pV[i3 + 1] += 0.4 * dt; pt.al[i] = Math.max(0, pL[i]) * 0.55; pt.sz[i] = 0.08 + (1 - pL[i]) * 0.3; }
    pt.upd();
  }
  function panels() {
    const pz = AB_POS[S.pos - 1][1], tw = +P.tw || 5;
    pD.scr.set((g, W, H) => {
      txt(g, `Кран №395: ${pz}`, 18, 24, { f: F(24, 800), c: S.pos >= 5 ? "#fca5a5" : "#e2e8f0" });
      txt(g, `ГР ${nf(S.mr, 2)} · УР ${nf(S.er, 2)} · ТМ ${nf(S.bp[0], 2)} бар`, W - 18, 24, { f: FM(22), c: "#7dffb2", a: "right" });
      txt(g, `Тэжээлийн урсгал ${nf(S.feed * 50000, 0)} л/мин · компрессор ${S.compOn ? "АЖИЛЛАЖ БАЙНА" : "зогссон"}${dens && dens.ph === "run" ? " (сорилд зогсоосон)" : ""} · t = ${nf(S.t, 1)} с · хурдасгал ×${tw}`, 18, 56, { f: F(18, 700), c: "#94a3b8" });
      const x0 = 64, y0 = 82, h = H - 160, w = W - 84, bw = w / NV, fy = (p) => y0 + h - clamp(p, 0, 6) / 6 * h;
      for (const p of [0, 2, 4, 6]) { line2(g, [[x0, fy(p)], [x0 + w, fy(p)]], "#1e293b", 1); txt(g, String(p), x0 - 10, fy(p), { f: F(16, 700), c: "#64748b", a: "right" }); }
      line2(g, [[x0, fy(5)], [x0 + w, fy(5)]], "#16a34a", 1.5, [6, 6]);
      const ks = clamp(Math.round(fin(+P.car, 1)), 1, 10);
      for (let j = 0; j < NV; j++) { const x = x0 + j * bw;
        if (j === ks) box2(g, x + 2, y0 - 4, bw - 4, h + 32, null, "#facc15", 2);
        bpCol(S.bp[j], tc); g.fillStyle = `rgb(${tc.r * 255 | 0},${tc.g * 255 | 0},${tc.b * 255 | 0})`; g.fillRect(x + bw * 0.14, fy(S.bp[j]), bw * 0.32, y0 + h - fy(S.bp[j]));
        g.fillStyle = S.st[j] === 2 ? "#ef4444" : "#f87171"; g.fillRect(x + bw * 0.52, fy(S.bc[j]), bw * 0.32, y0 + h - fy(S.bc[j]));
        txt(g, j ? (G === 1 ? String(j) : `${(j - 1) * G + 1}–${j * G}`) : "Зүт.", x + bw / 2, y0 + h + 16, { f: F(G === 1 ? 18 : 16, 800), c: "#e2e8f0", a: "center" }); }
      txt(g, "бар", 8, y0 - 8, { f: F(16, 700), c: "#64748b" });
      let s1 = "ТМ — шугам (өнгө: даралт) · ТЦ — цилиндр (улаан)";
      if (dens) s1 = dens.ph === "chg" ? `Нягтын сорил: ГР-ыг цэнэглэж байна (${nf(S.mr, 2)} / 8.8 бар)` : `Нягтын сорил (${dens.pos === 2 ? "II" : "IV"}): ${nf(S.t - dens.t0, 0)} с · ГР ${nf(S.mr, 2)} → ${nf(dens.mr0 - 0.5, 2)} бар · норм ≥ ${nf(norm(), 0)} с`;
      else if (tailT) s1 = `Сүүлийн кран нээлттэй: урсгал ${nf(S.feed * 50000, 0)} л/мин (эхэнд ${nf(tailT.f0 * 50000, 0)})`;
      else if (wave && !wave.done) { let c = 0; for (let j = 0; j < NV; j++) if (S.tw[j] != null) c++; s1 = `Тоормосны долгион: ${c}/${NV} зангилаа · ${nf(S.t - wave.t0, 1)} с`; }
      else if (lastW) s1 = `Сүүлийн долгион: ${Number.isFinite(lastW.v) ? nf(lastW.v, 0) + " м/с" : "—"} · ϑ = ${nf(lastW.th, 2)}${lastW.miss.length ? " · тоормослоогүй: " + lastW.miss.join(", ") : ""}`;
      txt(g, s1, 18, H - 22, { f: F(19, 700), c: dens || tailT ? "#fde68a" : "#cbd5e1" });
    });
    const k = clamp(Math.round(fin(+P.car, 1)), 1, 10);
    cS.set((g, W, H) => { txt(g, `${grp(k)}: ${["суллагдсан", "ҮЙЛЧИЛГЭЭНИЙ ТООРМОС", "ЯАРАЛТАЙ ТООРМОС"][S.st[k]]}`, 12, H * 0.32, { f: F(22, 800), c: S.st[k] ? "#fca5a5" : "#86efac" });
      txt(g, `АК ${nf(S.wc[k], 2)} · ЗР ${nf(S.ar[k], 2)} · ТЦ ${nf(S.bc[k], 2)} бар · K ${nf(abK(S.bc[k]), 1)} кН`, 12, H * 0.74, { f: F(18, 700), c: "#cbd5e1" }); });
  }
  function chartFor(t) {
    if (t === "wave") return { x: "x, м (шугамын эхнээс)", y: "t, с (ТЦ ≥ 0.1 бар)", type: "both", series: [{ n: "Хэмжсэн", c: "#dc2626" }, { n: "Шугаман тохируулга", c: "#2563eb" }] };
    if (t === "px") return { x: "x, м", y: "p, бар", type: "both", series: [{ n: "ТМ (шугам)", c: "#2563eb" }, { n: "ТЦ (цилиндр)", c: "#dc2626" }, { n: "ЗР (нөөц)", c: "#64748b" }], yr: [0, 6] };
    return { x: "t, с", y: "p, бар", type: "line", series: [{ n: "ТМ зүтгүүр", c: "#2563eb" }, { n: "ТМ сүүл", c: "#0891b2" }, { n: "УР", c: "#111827" }, { n: "ТЦ 1-р", c: "#dc2626" }, { n: "ТЦ сүүл", c: "#f97316" }], yr: [0, 6] };
  }
  function replot() {
    const t = P.chart || "pt"; X.chartCfg(chartFor(t)); X.plotClear();
    if (t === "wave" && lastW && lastW.pts.length) { X.plotSet(0, lastW.pts.map(([x, y]) => [+x.toFixed(0), +y.toFixed(2)]));
      if (Number.isFinite(lastW.v)) { const f = X.linfit(lastW.pts), xa = lastW.pts[0][0], xb = lastW.pts[lastW.pts.length - 1][0]; X.plotSet(1, [[+xa.toFixed(0), +(f.a * xa + f.b).toFixed(2)], [+xb.toFixed(0), +(f.a * xb + f.b).toFixed(2)]]); } }
    if (t === "px") profile();
  }
  function profile() { const a = [], b = [], c = []; for (let j = 0; j < NV; j++) { const x = +abX(j, G).toFixed(0); a.push([x, +S.bp[j].toFixed(3)]); b.push([x, +S.bc[j].toFixed(3)]); c.push([x, +S.ar[j].toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); }
  function record() {
    const k = clamp(Math.round(fin(+P.car, 1)), 1, 10);
    X.row(["Төлөв", `${carN()} вагон`, `${AB_POS[S.pos - 1][1].split(" — ")[0]} · ${AB_MODE[C.mode].n}`, nf(AB.pSet - S.bp[0], 2), `${nf(S.bc[1], 2)} / ${nf(S.bc[NV - 1], 2)}`, "—", "—", "—", nf(S.feed * 50000, 0), `${grp(k)}: ТМ ${nf(S.bp[k], 2)}, ТЦ ${nf(S.bc[k], 2)}`]);
  }
  /* ---- хамтын горим: шугамын (зангилаа бүрийн) ба процессын төлөв — 11 урттай тоон массивууд (≈ 1 КБ) ---- */
  const r6 = (v) => +(+v).toPrecision(6), AB_ARR = [["bp", 0, 10], ["wc", 0, 10], ["ar", 0, 10], ["bc", 0, 6], ["pmin", 0, 10], ["qs", 0, 1], ["dpf", -1000, 1000], ["ev", 0, 60]];
  function abSnap() {
    const o = { seed, cs: G, II: dRes.II, IV: dRes.IV, tail: tailRes, dec: decided,
      t: r6(S.t), pos: S.pos, mr: r6(S.mr), er: r6(S.er), co: S.compOn ? 1 : 0, tl: r6(S.tail), fd: r6(S.feed), tc: S.tCmd == null ? null : r6(S.tCmd),
      st: Array.from(S.st), tw: S.tw.map((v) => (v == null ? null : r6(v))), fl: (charged ? 1 : 0) | (released ? 2 : 0) | (ovr ? 4 : 0) | (p1Warn ? 8 : 0), p1: r6(p1T), rel: r6(relT),
      svc: svcT ? r6(svcT.tg) : null, dens: dens ? { run: dens.ph === "run" ? 1 : 0, pos: dens.pos, mr0: r6(dens.mr0), t0: r6(dens.t0) } : null,
      tt: tailT ? [tailT.t, tailT.f0, tailT.mx, tailT.b0, tailT.bmin, tailT.bt0, tailT.btmin].map(r6) : null,
      wv: wave && !wave.done ? { e: wave.ty === "emg" ? 1 : 0, t0: r6(wave.t0), er0: r6(wave.er0), b0: r6(wave.b0) } : null,
      lw: lastW ? { e: lastW.ty === "emg" ? 1 : 0, v: Number.isFinite(lastW.v) ? r6(lastW.v) : null, tt: lastW.tt == null ? null : r6(lastW.tt), th: r6(lastW.th), pts: lastW.pts.map(([x, y]) => [r6(x), r6(y)]), mj: lastW.missJ || [] } : null };
    for (const [k] of AB_ARR) o[k] = Array.from(S[k], r6);
    return o;
  }
  function abLoad(s) {
    if (Object.hasOwn(s, "cs") && +s.cs !== G) return; // өөр бүрэлдэхүүний төлөв — параметр хараахан ирээгүй
    const has = (k) => Object.hasOwn(s, k), num = (v, lo, hi, d) => { if (v == null || v === "") return d; v = +v; return Number.isFinite(v) ? clamp(v, lo, hi) : d; };
    for (const [k, lo, hi] of AB_ARR) { const a = s[k]; if (!has(k) || !Array.isArray(a) || a.length !== NV) continue; const d = S[k]; for (let j = 0; j < NV; j++) d[j] = num(a[j], lo, hi, d[j]); }
    S.prev.set(S.bp); // dp/dt-г хиймлээр бүү өсгө (dpf нь шүүсэн утгаараа ирнэ)
    for (let j = 0; j < NV; j++) S.stroke[j] = S.bc[j] < 0.35 ? 0 : clamp((S.bc[j] - 0.35) / 0.3, 0, 1);
    if (has("st") && Array.isArray(s.st) && s.st.length === NV) for (let j = 0; j < NV; j++) S.st[j] = clamp(Math.round(num(s.st[j], 0, 2, S.st[j])), 0, 2);
    if (has("tw") && Array.isArray(s.tw) && s.tw.length === NV) for (let j = 0; j < NV; j++) S.tw[j] = s.tw[j] == null ? null : num(s.tw[j], 0, 1e5, null);
    S.t = num(s.t, 0, 1e7, S.t); S.mr = num(s.mr, 0, 10, S.mr); S.er = num(s.er, 0, 7, S.er);
    S.tail = num(s.tl, 0, 10, S.tail); S.feed = num(s.fd, 0, 1, S.feed); if (has("co")) S.compOn = !!s.co; if (has("tc")) S.tCmd = s.tc == null ? null : num(s.tc, 0, 1e7, null);
    if (has("pos")) S.pos = clamp(Math.round(num(s.pos, 1, 6, S.pos)), 1, 6);
    if (has("fl")) { const f = num(s.fl, 0, 15, 0) | 0; charged = !!(f & 1); released = !!(f & 2); ovr = !!(f & 4); p1Warn = !!(f & 8); }
    p1T = num(s.p1, 0, 1e5, p1T); relT = num(s.rel, -1, 60, relT);
    if (has("svc")) svcT = s.svc == null ? null : { tg: num(s.svc, 0, 7, S.er) };
    if (has("dens")) { const d = s.dens; dens = d && typeof d === "object" ? { ph: d.run ? "run" : "chg", pos: +d.pos === 4 ? 4 : 2, mr0: num(d.mr0, 0, 10, S.mr), t0: num(d.t0, 0, 1e7, S.t) } : null; }
    if (has("tt")) { const a = s.tt, open = Array.isArray(a) && a.length === 7;
      if (open !== !!tailT) setCock(TAIL, open, false);
      tailT = open ? { t: num(a[0], 0, 60, 0), f0: num(a[1], 0, 1, 0), mx: num(a[2], 0, 1, 0), b0: num(a[3], 0, 10, 0), bmin: num(a[4], 0, 10, 0), bt0: num(a[5], 0, 10, 0), btmin: num(a[6], 0, 10, 0) } : null; }
    if (has("wv")) { const w = s.wv; wave = w && typeof w === "object" ? { ty: w.e ? "emg" : "svc", t0: num(w.t0, 0, 1e7, S.t), er0: num(w.er0, 0, 7, S.er), b0: num(w.b0, 0, 10, S.bp[0]), done: false, G } : (wave && !wave.done ? null : wave); }
    if (has("lw")) { const w = s.lw;
      if (w && typeof w === "object") { const pts = (Array.isArray(w.pts) ? w.pts.slice(0, NV) : []).filter((q) => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1])).map((q) => [clamp(+q[0], 0, 1e4), clamp(+q[1], 0, 1e4)]);
        const mj = [...new Set((Array.isArray(w.mj) ? w.mj.slice(0, NV) : []).map((j) => Math.round(+j)).filter((j) => Number.isInteger(j) && j >= 1 && j < NV))];
        lastW = { ty: w.e ? "emg" : "svc", done: true, G, v: num(w.v, 0, 1e4, NaN), tt: w.tt == null ? null : num(w.tt, 0, 1e5, null), th: num(w.th, 0, 10, 0), pts, missJ: mj, miss: mj.map(grp) };
      } else lastW = null; }
    if (has("dec")) { const d = s.dec, was = !!decided; decided = d && typeof d === "object" ? { sc: num(d.sc, 0, 100, 0) } : null; if (decided && !was && fault && fault.ty === "cock") setCock(2 * fault.k, false, true); }
  }
  const I = {
    title: "Автомат агаарын тоормос: шугамын даралтын тархалт, агаар хуваарилагч, нягтын сорил",
    goal: "Зүтгүүр ба 10 (эсвэл 60) вагоны <b>тоормосны шугамыг</b> вагон бүрийг зангилаа болгосон 1D хийн динамикаар загварчилж, машинистын кран №395-ын байрлалаар (I–VI) шугамын даралтыг өөрчлөхөд <b>агаар хуваарилагч</b> бүр ажлын камер ба шугамын даралтын зөрүүгээр нөөц резервуараас <b>тоормосны цилиндрийг</b> дүүргэх, <b>тоормосны долгион</b> галт тэрэгний дагуу тархах хурдыг хэмжиж, <b>нягтын сорил</b> (II ба IV байрлал), сүүлийн краны нэвтрэлтийн сорилоор нуугдмал гэмтлийг (хаалттай өнцгийн кран, ажиллахгүй хуваарилагч, их алдагдал) олох.",
    kit: ["Зүтгүүр: компрессор (5.7 м³/мин, ГР 7.5–9.0 бар), гол резервуар 1000 л, машинистын кран №395 (зарчим) — тэнцүүлэх резервуар 20 л ба реле хавхлага", "Ачааны вагон ×10 (эсвэл ×60): тоормосны шугам 32 мм, өнцгийн кранууд, агаар хуваарилагч №483 (зарчим, ачааллын горим), нөөц резервуар 78 л, цилиндр 356 мм", "Колодкийн хөшүүргийн дамжуулга (нийт харьцаа 4.5, η = 0.95), нийлмэл колодк ×8", "Манометр: ТМ/УР, ГР/ТЦ (зүтгүүр), ТМ/ЗР, ТЦ (вагон), урсгал хэмжигч (тэжээлийн урсгал), секундомер"],
    theory: "<p><b>Шугамын хийн динамик.</b> Зангилаа бүр (вагоны шугам + хоолой) — эзлэхүүн V_i; хөрш зангилаа хоорондын изотерм урсгал ṁ = K·(p₁² − p₂²)/√(|p₁² − p₂²| + ε) (абсолют даралт), даралтын өөрчлөлт dp_i/dt = R·T·Σṁ/V_i. Иймээс шугамын эхэнд үүссэн даралтын бууралт вагоноос вагонд хоцрогдолтой тархаж, урт галт тэрэгт эхний ба сүүлийн вагоны хооронд даралтын градиент үүснэ. Шугамын алдагдал ба сүүлийн кран — гадагш урсгал.</p>" +
      "<p><b>Машинистын кран.</b> I — ГР-аас шугамыг шууд (хурдан) цэнэглэнэ (удаан байлгавал хэт цэнэглэлт); II — реле хавхлага ТМ-ийг тэнцүүлэх резервуарын (УР) 5.0 бар-д барьж алдагдлыг нөхнө; III — тэжээлгүй хаалт; IV — УР-ыг тогтоож ТМ-ийг тэжээлтэй барина; V — УР-ыг ≈ 0.25 бар/с-ээр бууруулж реле хавхлагаар ТМ-ийг дагуулна (үйлчилгээний шат 0.5–0.6 бар, бүрэн ≈ 1.5 бар); VI — шугамыг шууд агаарт гаргана.</p>" +
      "<p><b>Агаар хуваарилагч (№483-ын зарчим).</b> Ажлын камерын (АК) даралт цэнэглэгдсэн төлөвийг «санаж», ТМ ≥ 0.15 бар (мэдрэмж) буурахад гол поршень тоормослох байрлалд шилжиж, <b>нэмэлт хоослолт</b>оор шугамаас ≈ 0.35 бар-ын агаарыг орон нутагт гаргаж долгионыг хурдасгана. Цилиндрийн даралт p_ц ≈ k·(АК − ТМ − 0.08), k = p_ц,max/1.45 (горим: хоосон 1.6, дунд 3.1, ачаатай 4.1 бар), нөөц резервуартай тэнцвэржихээр хязгаарлагдана: (V_ЗР·p_ЗР + V_ц·p_ц) = const. Тэгш горимд ТМ 0.25 бар өсөхөд бүрэн суллана. ТМ хурдан унахад (dp/dt &lt; −1.5 бар/с) <b>яаралтай хурдасгуур</b> шугамыг вагон бүр дээр нээж долгионыг ≈ 300 м/с хүргэнэ.</p>" +
      "<p><b>Тоормосны долгион ба хүч.</b> v_д = Δx/Δt — зангилаа бүрийн цилиндр 0.1 бар-д хүрэх хугацааны шугаман тохируулгаар (ачааны галт тэрэгт үйлчилгээнд ≈ 250–300 м/с). Нэг колодкийн шахалт K = (p_ц·A − F_пүрш)·n·η/8, галт тэрэгний тоормосны коэффициент ϑ = ΣK/(Q·g), тоормослох хүч B = ΣK·φ_кр, нийлмэл колодкт φ_кр = 0.36·(v + 150)/(2v + 150). <b>Нягтын сорил:</b> компрессор зогссоны дараа ГР-ын даралт 0.5 бар буурах хугацаа норм-оос (тэнхлэгийн тоо ба ГР-ын эзлэхүүнээр — энд сургалтын утга 12000/n_тэнхлэг с) багагүй, IV байрлалын хугацаа II-ийнхээс 10 %-иас ихгүй богино байна (ЦТ-ЦВ-ЦЛ-ВНИИЖТ/277 журмын зарчим).</p>",
    safety: "Тоормосны хоолойг салгах, холбохын өмнө хоёр талын өнцгийн краныг заавал хаана — даралттай хоолой ташуурдаж гэмтээнэ. Сүүлийн краныг нээхдээ хоолойг гараараа барьж, нүүрээ зайлуулна. Вагоны доор, хооронд орохын өмнө галт тэрэгний бүрэлдэхүүнийг хамгаалж (тоормосыг татсан, машинистад мэдэгдсэн, хамгаалалтын дохио), зүтгүүрийн кранд «Хүн ажиллаж байна» тэмдэг өлгөнө. Яаралтай тоормослолтыг зөвхөн аюулын үед; суллахын өмнө шугамыг бүрэн цэнэглэнэ. Компрессор, ГР — даралтат сав: хамгаалах хавхлагыг тогтмол шалгана.",
    steps: ["Шугамыг цэнэглэх: I байрлалаар суллаж II руу шилжээд ТМ 4.8–5.2, ГР 7.5–9.0 бар болохыг шалгах", "Нягтын сорил: II байрлалд ба үйлчилгээний шатны дараа IV байрлалд ГР 0.5 бар буурах хугацааг нормтой харьцуулах", "Үйлчилгээний (эсвэл яаралтай) тоормос: долгионы хурд, цилиндрийн даралт, колодкийн шахалт, ϑ-г тооцох", "Сүүлийн краныг нээж шугамын нэвтрэлтийг (тэжээлийн урсгалын өсөлт) шалгах", "Нуугдмал гэмтлийн төрөл ба байршлын шийдвэр гаргах"],
    params: [
      { k: "pos", n: "Машинистын кран №395", opts: AB_POS, v: 2 },
      { k: "mode", n: "Агаар хуваарилагчийн ачааллын горим", opts: Object.entries(AB_MODE).map(([k, m]) => [k, `${m.n} — ТЦ ≤ ${m.bc} бар`]), v: "ld" },
      { k: "cs", n: "Бүрэлдэхүүн", opts: [["10", "Зүтгүүр + 10 вагон (вагон бүр — зангилаа)"], ["60", "Зүтгүүр + 60 вагон (6 вагон — нэг зангилаа)"]], v: "10" },
      { k: "comp", n: "Компрессорын автомат (ГР 7.5–9.0 бар)", bool: true, v: true },
      { k: "tw", n: "Хугацааны хурдасгал", opts: [["1", "×1 (бодит)"], ["5", "×5"], ["10", "×10"], ["30", "×30 (нягтын сорилд)"]], v: "5" },
      { k: "car", n: "Сонгосон вагон (манометр)", min: 1, max: 10, step: 1, v: 1 },
      { k: "dg", n: "Шийдвэр: гэмтлийн төрөл", opts: [["none", "Гэмтэлгүй"], ["cock", "Хаалттай өнцгийн кран (№k ба k+1-ийн хооронд)"], ["dead", "Агаар хуваарилагч ажиллахгүй (№k)"], ["leak", "Шугамын их алдагдал (№k орчим)"]], v: "none" },
      { k: "dk", n: "Шийдвэр: вагон (зангилаа) №k", min: 1, max: 10, step: 1, v: 1 },
      { k: "chart", n: "График", opts: [["pt", "Даралт p(t)"], ["wave", "Тоормосны долгион t(x)"], ["px", "Галт тэрэгний дагуух даралт p(x)"]], v: "pt" },
    ],
    actions: [{ k: "svc", n: "Үйлчилгээний шат (−0.6 бар)", icon: "minus", pri: true }, { k: "rel", n: "Суллах (I → II)", icon: "plus" }, { k: "emg", n: "Яаралтай (VI)", icon: "stop" },
      { k: "dens", n: "Нягтын сорил", icon: "timer" }, { k: "tail", n: "Сүүлийн краныг нээх (6 с)", icon: "drop" }, { k: "rec", n: "Төлөв бүртгэх", icon: "rec" },
      { k: "decide", n: "Шийдвэр шалгах", icon: "check" }, { k: "new", n: "Шинэ бүрэлдэхүүн (seed)", icon: "shuffle" }],
    chart: chartFor("pt"),
    cols: ["Туршилт", "Бүрэлдэхүүн", "Байрлал / горим", "Δp_ТМ, бар", "ТЦ 1-р / сүүл, бар", "Долгион, м/с", "t сүүл, с", "Нягт t, с (норм)", "Урсгал, л/мин", "Дүгнэлт"],
    view: { pos: [0, 11.2, 20.6], target: [0, 1.0, 0] },
    reset() { rebuild(); X.result(null); panels(); },
    onParam(k) {
      if (!S) rebuild();
      if (k === "pos") setPos(P.pos);
      else if (k === "cs") { rebuild(); X.note(G === 1 ? "Зүтгүүр + 10 вагон" : "Зүтгүүр + 60 вагон: зангилаа бүр 6 вагоны шугам, резервуар, цилиндрийг нэгтгэнэ"); }
      else if (k === "car") selCar();
      else if (k === "chart") replot();
    },
    onAction(k) {
      if (!S) rebuild();
      if (k === "svc") service();
      else if (k === "rel") release();
      else if (k === "emg") { X.setParam("pos", 6); setPos(6); }
      else if (k === "dens") densStart();
      else if (k === "tail") tailStart();
      else if (k === "rec") record();
      else if (k === "decide") decide();
      else if (k === "new") { seed = newSeed(); X.setParam("pos", 2); rebuild(); X.note(`Шинэ бүрэлдэхүүн (seed ${seed}) — нуугдмал гэмтэл байж болно`); }
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt); const tw = clamp(fin(+P.tw, 5), 1, 30), n = Math.max(1, Math.round(dt * tw / HH)); let pc = false;
      C.mode = AB_MODE[P.mode] ? P.mode : "ld"; C.comp = dens ? dens.ph === "chg" : P.comp !== false;
      for (let q = 0; q < n; q++) {
        if (dens && dens.ph === "chg") { if (S.mr < 8.8) S.compOn = true; else { dens.ph = "run"; dens.mr0 = S.mr; dens.t0 = S.t; C.comp = false; S.compOn = false; } }
        abStep(S, C, HH);
        if (svcT && S.er <= svcT.tg) { svcT = null; setPos(4); pc = true; }
        if (relT > 0 && ((relT -= HH) <= 0 || S.er >= AB.pSet + 0.2)) { relT = -1; setPos(2); pc = true; }
        if (dens && dens.ph === "run" && (S.mr <= dens.mr0 - 0.5 || S.t - dens.t0 > 1200)) { densEnd(S.t - dens.t0); C.comp = P.comp !== false; }
        if (tailT) { tailT.mx = Math.max(tailT.mx, S.feed); tailT.bmin = Math.min(tailT.bmin, S.bp[0]); tailT.btmin = Math.min(tailT.btmin, S.bp[NV - 1]); }
      }
      if (pc) X.setParam("pos", S.pos);
      if (tailT && (tailT.t += dt * tw) >= 9) tailEnd();
      if (wave && !wave.done && S.t - wave.t0 >= (G === 1 ? 15 : 30)) waveEnd();
      if (S.pos === 1) { p1T += dt * tw; if (p1T > 12 && !p1Warn) { p1Warn = true; X.note("I байрлалд удаан байлгаж байна — шугам хэт цэнэглэгдэнэ (ТМ > 5.2 бар); II байрлалд шилжүүл", true); } } else p1T = 0;
      if (!ovr && S.bp[NV - 1] > 5.35) { ovr = true; X.note("Хэт цэнэглэлт: шугамын даралт нэрлэсэнээс их — II байрлалд аажмаар буурахад хуваарилагч өөрөө тоормослож болно", true); }
      if (!charged && released && S.pos === 2 && S.bp[0] > 4.8 && S.mr > 7.4 && !anyBC(0.2)) { charged = true; X.step(0); }
      const ct = P.chart || "pt";
      if (ct === "pt" && S.t - tPlot >= Math.max(0.1, 0.05 * tw)) { tPlot = S.t; const t = +S.t.toFixed(2); X.plot(0, t, +S.bp[0].toFixed(3)); X.plot(1, t, +S.bp[NV - 1].toFixed(3)); X.plot(2, t, +S.er.toFixed(3)); X.plot(3, t, +S.bc[1].toFixed(3)); X.plot(4, t, +S.bc[NV - 1].toFixed(3)); }
      if (ct === "px" && gx(dt)) profile();
      draw(dt); if (g10(dt)) panels();
    },
    read() {
      if (!S) return [];
      const k = clamp(Math.round(fin(+P.car, 1)), 1, 10); let sK = 0; for (let j = 1; j < NV; j++) sK += 8 * abK(S.bc[j]) * G;
      return [["Кран №395", AB_POS[S.pos - 1][1]], ["ГР · УР · ТМ (зүтгүүр)", `${nf(S.mr, 2)} · ${nf(S.er, 2)} · ${nf(S.bp[0], 2)}`, "бар"], ["ТМ сүүлийн зангилаа", nf(S.bp[NV - 1], 2), "бар"],
        ["Тэжээлийн урсгал", nf(S.feed * 50000, 0), "л/мин"], [`Вагон ${grp(k)}: АК · ЗР · ТЦ`, `${nf(S.wc[k], 2)} · ${nf(S.ar[k], 2)} · ${nf(S.bc[k], 2)}`, "бар"],
        ["Колодкийн шахалт (сонгосон)", nf(abK(S.bc[k]), 1), "кН"], ["Тоормосны коэффициент ϑ", nf(sK / (carN() * AB_MODE[C.mode].q * GW), 3)],
        ["Сүүлийн долгион", lastW && Number.isFinite(lastW.v) ? `${nf(lastW.v, 0)} м/с` : "—"], ["Нягт II / IV", `${dRes.II != null ? nf(dRes.II, 0) : "—"} / ${dRes.IV != null ? nf(dRes.IV, 0) : "—"} с (норм ≥ ${nf(norm(), 0)})`]];
    },
    busy: () => !!S && (!!dens || !!tailT || (!!wave && !wave.done) || relT > 0 || !!svcT),
    snap: () => S && abSnap(),
    load(s) {
      if (!s || typeof s !== "object" || !Number.isFinite(+s.seed)) return; const sd = +s.seed >>> 0;
      if (sd !== seed || !S || (P.cs === "60" ? 6 : 1) !== G) { seed = sd; rebuild(); } // abInit (≈ 40000 алхам) ба шугамын төлөвийг зөвхөн seed / бүрэлдэхүүн солигдоход л шинэчилнэ
      const tv =(v) => (v != null && Number.isFinite(+v) && +v > 0) ? clamp(+v, 0, 5000) : null; dRes.II = tv(s.II); dRes.IV = tv(s.IV);
      if (s.tail && typeof s.tail === "object") tailRes = { rise: clamp(fin(+s.tail.rise), -1e4, 1e4), ok: !!s.tail.ok };
      abLoad(s); // шугамын ба процессын төлөв: бүтэц хэвээр бол дахин угсрахгүйгээр одоогийн төлвийг шууд хэрэглэнэ
    },
    dispose() {},
  };
  return I;
};

/* ======================= circuit — тогтмол гүйдлийн (3 кВ) зүтгүүрийн хүчний ба 110 В-ын удирдлагын хэлхээ ======================= */
// Сургалтын утга (ВЛ10 төрлийн зарчим): 8 ТЭД (хос бүр байнга цуваа — 4 хос), нэг ТЭД: c_v = 31.1 В/(км/ц) Φ = 1 үед, R_м = 0.1 Ом (зангуу + өдөөлт),
// цагийн гүйдэл I_ц = 480 А, индуктив L_м = 8 мГн; Φ(x) = 1.4x/(0.4 + x), x = β·I/I_ц; хэт ачааллын реле (РП) 750 А, газардлагын реле (РЗ).
// Позиц: 1–5 цуваа (С: 8 ТЭД цуваа), 6–10 цуваа-зэрэгцээ (СП: 2 × 4), 11–15 зэрэгцээ (П: 4 × 2); бүлэг бүрийн 5-р позиц — ажлын (резисторгүй).
const CC = { cv: 31.1, Rm: 0.1, Ih: 480, Lm: 0.008, Iset: 750, eta: 0.975, kF: 3.6 * 31.1 / 1000, Ub: 110, pick: 0.7, tOn: 0.05, tOff: 0.03, mL: 184 };
const CK = ["ЛК", "С1", "С2", "С3", "П1", "П2", "П3", "П4", "П5", "П6", "Ш1", "Ш2", "Ш3", "Ш4", "ОП1", "ОП2", "ОП3"], CKi = Object.fromEntries(CK.map((k, i) => [k, i]));
// контактор бүрийг тэжээх хянагчийн утас ба цуваа блокировк (өмнөх контакторын блок-контакт эсвэл реверсор / БВ)
const CW = { "ЛК": ["1"], "С1": ["С", "СП"], "С2": ["С"], "С3": ["С", "СП"], "П1": ["СП", "П"], "П2": ["СП", "П"], "П3": ["П"], "П4": ["П"], "П5": ["П"], "П6": ["П"], "Ш1": ["Ш1"], "Ш2": ["Ш2"], "Ш3": ["Ш3"], "Ш4": ["Ш4"], "ОП1": ["ОП1"], "ОП2": ["ОП2"], "ОП3": ["ОП3"] };
const CIL = { "ЛК": ["Реверсор", "БВ"], "С1": ["ЛК"], "С2": ["ЛК"], "С3": ["ЛК"], "П1": ["ЛК"], "П2": ["ЛК"], "П3": ["ЛК"], "П4": ["ЛК"], "П5": ["ЛК"], "П6": ["ЛК"], "Ш1": ["ЛК"], "Ш2": ["Ш1"], "Ш3": ["Ш2"], "Ш4": ["Ш3"], "ОП1": ["Ш4"], "ОП2": ["ОП1"], "ОП3": ["ОП2"] };
const WIRES = ["1", "С", "СП", "П", "Ш1", "Ш2", "Ш3", "Ш4", "ОП1", "ОП2", "ОП3"];
const PAIRS = ["ТЭД 1–2", "ТЭД 3–4", "ТЭД 5–6", "ТЭД 7–8"];
const CGR = [
  { n: "С", ns: 8, sec: [1.8, 1.4, 1.2, 1.2], br: [{ p: [0, 1, 2, 3], need: ["ЛК", "С1", "С2", "С3"] }] },
  { n: "СП", ns: 4, sec: [0.9, 0.9, 0.6, 0.4], br: [{ p: [0, 1], need: ["ЛК", "С1", "П1"] }, { p: [2, 3], need: ["ЛК", "С3", "П2"] }] },
  { n: "П", ns: 2, sec: [1.0, 0.9, 0.6, 0.4], br: [{ p: [0], need: ["ЛК", "П1", "П3"] }, { p: [1], need: ["ЛК", "П1", "П4"] }, { p: [2], need: ["ЛК", "П2", "П5"] }, { p: [3], need: ["ЛК", "П2", "П6"] }] },
];
CGR.forEach((g) => g.br.forEach((b) => { b.ni = b.need.map((k) => CKi[k]); }));
const CBETA = [1, 0.75, 0.55, 0.43];
const cGrp = (p) => p <= 0 ? -1 : p <= 5 ? 0 : p <= 10 ? 1 : 2, cStep = (p) => p <= 0 ? 0 : ((p - 1) % 5) + 1;
const cPosN = (p) => p <= 0 ? "0" : `${p} — ${CGR[cGrp(p)].n}${cStep(p) === 5 ? ", ажлын" : `, R${cStep(p)}`}`;
function cWire(w, p, fw) { const g = cGrp(p), k = cStep(p);
  switch (w) { case "1": return p >= 1; case "С": return g === 0; case "СП": return g === 1; case "П": return g === 2;
    case "Ш1": return k >= 2; case "Ш2": return k >= 3; case "Ш3": return k >= 4; case "Ш4": return k === 5;
    case "ОП1": return k === 5 && fw >= 1; case "ОП2": return k === 5 && fw >= 2; case "ОП3": return k === 5 && fw >= 3; } return false; }
// тогтвортой гүйдэл (салаа): U = n_s·(c_v·Φ(βI/I_ц)·v + I·R_м) + I·R
function cSteady(U, ns, R, beta, v) { let a = 0, b = 4000; for (let i = 0; i < 44; i++) { const m = (a + b) / 2, f = U - ns * (CC.cv * dgPhi(beta * m / CC.Ih) * v + m * CC.Rm) - m * R; if (f > 0) a = m; else b = m; } return (a + b) / 2; }

M.circuit = (X) => {
  const P = X.p;
  let seed = newSeed(), fault = null, Z = null, meg = null, curves = null, decided = null, warned = 0, tPl = -1e9;
  const g10 = gate(10), gp = gate(5), low = isLow(), NK = CK.length, HH = 0.001;
  function faultFor(sd) { const r = rng((sd ^ 0x2c1b3c6d) >>> 0), u = r(), pk = (a) => a[Math.floor(r() * a.length) % a.length];
    if (u < 0.14) return null;
    if (u < 0.38) return { ty: "coil", k: pk(CK) };
    if (u < 0.58) return { ty: "aux", k: pk(["ЛК", "Ш1", "Ш2", "Ш3", "Ш4", "ОП1", "ОП2"]) };
    if (u < 0.8) return { ty: "ctrl", k: pk(WIRES) };
    return { ty: "ground", k: Math.floor(r() * 4) % 4 }; }
  function megFor(sd) { const r = rng((sd ^ 0x1234567) >>> 0), o = {}; for (const k of ["0", "1", "2", "3", "R", "U"]) o[k] = 40 + r() * 360; if (fault && fault.ty === "ground") o[String(fault.k)] = 0.05 + r() * 0.35; return o; }
  const st0 = () => ({ t: 0, v: 0, s: 0, ca: new Float32Array(NK), cl: new Uint8Array(NK), en: new Uint8Array(NK), I: new Float64Array(4), con: new Uint8Array(4), bv: true, trip: null, brk: false,
    F: 0, Il: 0, Ut: 0, beta: 1, R: 0, g: -1, n: 0, Pr: new Float64Array(4), up: 0 });
  /* ---- 3D: өндөр хүчдэлийн камер ---- */
  X.add(X.box(18, 0.1, 9, "#d4d4d8", { r: 0.95 }), 0, -0.1, 0.8);
  X.add(X.box(10.6, 3.7, 0.2, "#e7e5e4", { r: 0.8 }), -0.45, 0.25, -0.62);
  const KX = (i) => i < 10 ? -4.95 + i * 1.0 : -4.95 + (i - 10) * 1.0, KY = (i) => i < 10 ? 2.45 : 0.95;
  const [bCv, bC] = canvas(2048, 720), bTex = ctex(bCv), bW = 10.6, bH = 3.7;
  const brd = new T.Mesh(new T.PlaneGeometry(bW, bH), new T.MeshBasicMaterial({ map: bTex, transparent: true, toneMapped: false })); brd.position.set(-0.45, 0.25 + bH / 2, -0.515); X.g.add(brd);
  const bx = (x) => (x + 0.45 + bW / 2) / bW * 2048, by = (y) => (0.25 + bH - y) / bH * 720;
  for (let i = 0; i < NK; i++) txt(bC, CK[i], bx(KX(i)), by(KY(i) - 0.72), { f: F(36, 800), c: "#1e293b", a: "center" });
  txt(bC, "РП", bx(2.35), by(0.23), { f: F(32, 800), c: "#1e293b", a: "center" }); txt(bC, "РЗ", bx(3.35), by(0.23), { f: F(32, 800), c: "#1e293b", a: "center" });
  txt(bC, "ӨНДӨР ХҮЧДЭЛИЙН КАМЕР · 3 кВ", bx(-0.45), by(3.8), { f: F(30, 800), c: "#475569", a: "center" }); bTex.needsUpdate = true;
  const kl = (dx, dy, dz, sx, sy, sz) => Array.from({ length: NK }, (_, i) => [KX(i) + dx, KY(i) + dy, dz, sx || 1, sy || 1, sz || 1]);
  inst(X, new T.BoxGeometry(0.8, 1.22, 0.12), X.mat("#57534e", { r: 0.7 }), kl(0, 0, -0.45));
  inst(X, new T.CylinderGeometry(0.17, 0.17, 0.3, 18), X.mat("#b45309", { m: 0.3, r: 0.5 }), kl(0, -0.25, -0.24).map((q) => (q[6] = Math.PI / 2, q)));
  inst(X, new T.BoxGeometry(0.42, 0.42, 0.36), X.mat("#7c2d12", { r: 0.8 }), kl(0, 0.36, -0.22));
  const armI = inst(X, new T.BoxGeometry(0.5, 0.09, 0.07), X.mat("#9ca3af", { m: 0.8, r: 0.3 }), kl(0, 0.0, -0.02));
  const tipI = inst(X, new T.BoxGeometry(0.13, 0.13, 0.05), new T.MeshBasicMaterial({ color: 0xffffff }), kl(0.3, 0.36, 0.0), ["#4b5563"]);
  const pickM = new T.MeshBasicMaterial({ visible: false });
  for (let i = 0; i < NK; i++) { const b = new T.Mesh(new T.BoxGeometry(0.86, 1.3, 0.7), pickM); b.position.set(KX(i), KY(i), -0.2); X.g.add(b);
    X.tag(b, `Контактор ${CK[i]} — дарж вольтметрийн хэмжилтийн цэг болгоно`, () => { X.setParam("tp", CK[i]); X.note(`Хэмжих цэг: ${CK[i]} (утас ${CW[CK[i]].join("/")} → блокировк ${CIL[CK[i]].join(", ")} → катушка)`); }); }
  // реле РП, РЗ
  const rlB = [2.35, 3.35].map((x) => X.add(X.box(0.6, 0.7, 0.3, "#334155", { r: 0.6 }), x, 0.6, -0.42));
  const flM = [own(X, "#22c55e", { e: "#22c55e", ei: 0.5 }), own(X, "#22c55e", { e: "#22c55e", ei: 0.5 })], flg = [2.35, 3.35].map((x, q) => X.add(X.box(0.3, 0.16, 0.06, flM[q]), x, 1.05, -0.26));
  X.tag(rlB[0], "Хэт ачааллын реле (РП) — салааны гүйдэл I > 750 А үед БВ-г таслана"); X.tag(rlB[1], "Газардлагын реле (РЗ) — хүчний хэлхээ газардахад БВ-г таслана");
  // реверсор, БВ
  const rev = X.cyl(0.32, 0.32, 1.1, "#475569", { m: 0.5, r: 0.4 }); X.add(rev, -6.8, 1.9, -0.3);
  const revH = X.box(0.5, 0.08, 0.08, "#facc15"); revH.position.set(0.3, 1.15, 0); rev.add(revH);
  X.tag(rev, "Реверсор (чиглэл солигч) — зөвхөн хянагч 0 позицод сэлгэнэ: дарж 0 → Урагш → Хойш", () => { const o = ["0", "f", "b"], n = o[(o.indexOf(P.rev || "f") + 1) % 3]; if (Z.n > 0) { X.note("Хянагч 0-д биш үед реверсорыг сэлгэхгүй (механик блокировк)", true); return; } X.setParam("rev", n); });
  const bvB = X.add(X.box(0.9, 1.05, 0.7, "#1f2937", { r: 0.5 }), -6.8, 0.0, -0.2);
  const bvM = own(X, "#22c55e", { e: "#22c55e", ei: 0.6 }), bvL = X.add(X.box(0.5, 0.14, 0.05, bvM), -6.8, 0.62, 0.18);
  X.tag(bvB, "Хурдан ажилладаг таслуур (БВ) — хамгаалалт ажилласны дараа хянагч 0 үед дарж залгана", () => I.onAction("bv"));
  X.label("Реверсор", [-6.8, 3.25, -0.3]); X.label("БВ", [-6.8, 1.3, -0.2]);
  // пуск резистор (4 хэсэг) — халалтаар гэрэлтэнэ
  const rsM = [0, 1, 2, 3].map(() => own(X, "#57534e", { e: "#ff5a1f", ei: 0, m: 0.4, r: 0.6 }));
  const rsB = rsM.map((m, q) => X.add(X.box(0.42, 2.6, 0.7, m), 5.6 + q * 0.55, 0.3, -0.3));
  rsB.forEach((b, q) => X.tag(b, `Пуск резисторын хэсэг R${q + 1} — Ш${q + 1} контактор шунтлана (С: ${CGR[0].sec[q]} Ом, СП: ${CGR[1].sec[q]}, П: ${CGR[2].sec[q]} Ом салаа бүрт)`));
  X.label("Пуск резистор", [6.4, 3.2, -0.3]);
  // ТЭД (4 хос × 2), эргэлтийн тэмдэг
  const MX = (m) => -5.2 + Math.floor(m / 2) * 2.65 + (m % 2) * 1.0;
  inst(X, new T.CylinderGeometry(0.4, 0.4, 0.85, 24), X.mat("#1e3a5f", { m: 0.45, r: 0.45 }), Array.from({ length: 8 }, (_, m) => [MX(m), 0.42, 3.6, 1, 1, 1, 0, 0, Math.PI / 2]));
  const mkI = inst(X, new T.BoxGeometry(0.08, 0.84, 0.1), X.mat("#facc15", { r: 0.5 }), Array.from({ length: 8 }, (_, m) => [MX(m) + 0.44, 0.42, 3.6]));
  const prL = PAIRS.map((n, p) => X.label(n, [MX(2 * p) + 0.5, -0.05, 4.2]));
  const gI = gauge(X, { r: 0.55, min: 0, max: 1000, step: 200, unit: "А", title: "I_ТЭД", red: 750 }); gI.g.position.set(4.85, 1.0, 3.7); gI.g.rotation.x = -0.2; X.g.add(gI.g);
  const gU = gauge(X, { r: 0.55, min: 0, max: 2000, step: 400, unit: "В", title: "U_ТЭД" }); gU.g.position.set(6.05, 1.0, 3.7); gU.g.rotation.x = -0.2; X.g.add(gU.g);
  X.add(X.box(2.6, 0.55, 0.3, "#cbd5e1", { r: 0.6 }), 5.45, 0, 3.6);
  // схем ба контакторын хүснэгтийн дэлгэц
  const sD = X.device({ w: 7.7, h: 3.5, d: 0.25, color: "#cbd5e1", screen: { w: 7.5, h: 3.3, px: 1024, bg: "#f8fafc", y: 1.75 }, label: "" }); X.add(sD.g, -3.95, 4.15, -0.9);
  const tD = X.device({ w: 7.7, h: 3.5, d: 0.25, color: "#cbd5e1", screen: { w: 7.5, h: 3.3, px: 1024, bg: "#0b1220", y: 1.75 }, label: "" }); X.add(tD.g, 3.95, 4.15, -0.9);
  X.tag(sD.g, "Хүчний хэлхээний схем: бүлэглэл, гүйдэлтэй салаа (улбар шар), резистор, ТЭД-ийн хос"); X.tag(tD.g, "Контакторын залгалтын хүснэгт (развертка): позиц бүрт залгагдах ёстой (саарал) ба бодит төлөв (одоогийн багана)");
  const dum = new T.Object3D(), tc = new T.Color(), cOff = X.col("#4b5563"), cOn = X.col("#22c55e"), cCur = X.col("#fb923c"), cTrip = X.col("#dc2626");
  const flOK = () => { for (const m of flM) { m.color.copy(cOn); m.emissive.copy(cOn); } }; // хамгаалалтын релений туг ногоон (өнгийг мөрөөс дахин задлахгүй)
  /* ---- логик ---- */
  function rebuild() { fault = faultFor(seed); Z = st0(); meg = megFor(seed); decided = null; warned = 0; tPl = -1e9; curves = null; flOK(); replot(); }
  const ctl = { p: 0, fw: 0, rev: "f", ub: 110, uc: 3000, pan: true, mt: 1500 };
  function rdCtl() { ctl.p = clamp(Math.round(fin(+P.pos, 0)), 0, 15); ctl.fw = clamp(Math.round(fin(+P.fw, 0)), 0, 3); ctl.rev = ["0", "f", "b"].includes(P.rev) ? P.rev : "f"; ctl.ub = clamp(fin(+P.ub, 110), 0, 150); ctl.uc = clamp(fin(+P.uc, 3000), 0, 4200); ctl.pan = P.pan !== false; ctl.mt = clamp(fin(+P.mt, 1500), 100, 6000); }
  const wireOK = (w) => cWire(w, ctl.p, ctl.fw) && !(fault && fault.ty === "ctrl" && fault.k === w);
  const blockOK = (k) => k === "Реверсор" ? ctl.rev !== "0" : k === "БВ" ? Z.bv : Z.cl[CKi[k]] === 1 && !(fault && fault.ty === "aux" && fault.k === k);
  function coilU(i) { const k = CK[i], ws = CW[k]; let w = false; for (let q = 0; q < ws.length; q++) if (wireOK(ws[q])) w = true; if (!w) return 0;
    const il = CIL[k]; for (let q = 0; q < il.length; q++) if (!blockOK(il[q])) return 0; return ctl.ub; }
  function control(dt) {
    for (let i = 0; i < NK; i++) { const u = coilU(i), dead = fault && fault.ty === "coil" && fault.k === CK[i], on = !dead && (u >= CC.pick * CC.Ub || (Z.en[i] === 1 && u >= 0.35 * CC.Ub));
      Z.en[i] = on ? 1 : 0; Z.ca[i] = clamp(Z.ca[i] + (on ? dt / CC.tOn : -dt / CC.tOff), 0, 1); Z.cl[i] = Z.ca[i] >= 1 ? 1 : Z.ca[i] <= 0 ? 0 : Z.cl[i]; }
    Z.g = cGrp(ctl.p);
    const c = Z.cl; Z.beta = c[CKi["ОП3"]] ? CBETA[3] : c[CKi["ОП2"]] ? CBETA[2] : c[CKi["ОП1"]] ? CBETA[1] : 1;
  }
  function trip(why) { if (!Z.bv) return; Z.bv = false; Z.trip = why; const q = why === "РЗ" ? 1 : 0; flM[q].color.copy(cTrip); flM[q].emissive.copy(cTrip);
    X.note(why === "РЗ" ? "Газардлагын реле (РЗ) ажиллаж БВ тасарлаа — хүчний хэлхээ газардсан" : `Хэт ачааллын реле (РП) ажиллаж БВ тасарлаа — салааны гүйдэл ${CC.Iset} А-аас их (позицийг хэт хурдан нэмсэн?)`, true); }
  function power(h) {
    const g = Z.g >= 0 ? CGR[Z.g] : null, U = ctl.pan && Z.bv ? ctl.uc : 0, v = Z.v; let Fs = 0, Il = 0, Ut = 0, Rb = 0;
    for (let b = 0; b < 4; b++) {
      const B = g && b < g.br.length ? g.br[b] : null; let con = !!B && U > 0;
      if (con) for (let q = 0; q < B.ni.length; q++) if (!Z.cl[B.ni[q]]) { con = false; break; }
      Z.con[b] = con ? 1 : 0;
      if (!B) { Z.I[b] = 0; Z.Pr[b] = 0; continue; }
      let R = 0; for (let q = 0; q < 4; q++) if (!Z.cl[CKi["Ш1"] + q]) R += g.sec[q];
      const ns = g.ns, I0 = Z.I[b], E = ns * CC.cv * dgPhi(Z.beta * I0 / CC.Ih) * v;
      if (con) Z.I[b] = Math.max(0, I0 + (U - E - I0 * (R + ns * CC.Rm)) / (ns * CC.Lm) * h); else Z.I[b] = I0 * Math.max(0, 1 - h / 0.004);
      const I1 = Z.I[b]; Fs += ns * CC.kF * dgPhi(Z.beta * I1 / CC.Ih) * I1 * CC.eta; Il += I1; Z.Pr[b] = I1 * I1 * R; if (b === 0 || I1 > 0) { Ut = Math.max(Ut, CC.cv * dgPhi(Z.beta * I1 / CC.Ih) * v + I1 * CC.Rm); Rb = R; }
      if (con && I1 > CC.Iset) trip("РП");
      if (con && I1 > 15 && fault && fault.ty === "ground" && B.p.indexOf(fault.k) >= 0) trip("РЗ");
    }
    Z.F = Fs; Z.Il = Il; Z.Ut = Ut; Z.R = Rb;
    // галт тэрэг (сургалтын энгийн хөдөлгөөн: үндсэн эсэргүүцэл w₀ = 1.0 + 0.012v + 0.00025v² Н/кН, хэвтээ зам)
    const m = ctl.mt + CC.mL, W = m * GW * (1.0 + 0.012 * v + 0.00025 * v * v) / 1000, Bk = Z.brk ? 0.09 * m * GW : 0;
    let a = (Fs - (v > 0.01 ? W + Bk : Math.min(Fs, W))) / (m * 1.06); Z.v = Math.max(0, v + a * 3.6 * h); Z.s += Z.v / 3.6 * h; if (Z.v <= 0 && Z.brk) Z.brk = false;
  }
  /* ---- дүрслэл ---- */
  function draw(dt) {
    for (let i = 0; i < NK; i++) {
      dum.position.set(KX(i), KY(i), -0.02 + (1 - Z.ca[i]) * 0.1); dum.rotation.set(-(1 - Z.ca[i]) * 0.45, 0, 0); dum.scale.set(1, 1, 1); dum.updateMatrix(); armI.setMatrixAt(i, dum.matrix);
      const cur = Z.cl[i] && Z.Il > 5;
      tipI.setColorAt(i, Z.cl[i] ? (cur ? cCur : cOn) : cOff);
    }
    armI.instanceMatrix.needsUpdate = true; tipI.instanceColor.needsUpdate = true;
    const g = Z.g >= 0 ? CGR[Z.g] : null;
    for (let q = 0; q < 4; q++) { let p = 0; if (g && !Z.cl[CKi["Ш1"] + q]) for (let b = 0; b < g.br.length; b++) p += Z.I[b] * Z.I[b] * g.sec[q]; rsM[q].emissiveIntensity += (clamp(p / 4e5, 0, 1.6) - rsM[q].emissiveIntensity) * Math.min(1, dt * 1.5); }
    Z.up += Z.v * dt * 0.35;
    for (let m = 0; m < 8; m++) { let run = false; if (g) for (let b = 0; b < g.br.length; b++) if (g.br[b].p.indexOf(m >> 1) >= 0 && Z.I[b] > 1) run = true;
      dum.position.set(MX(m) + 0.44 * Math.cos(Z.up), 0.42 + 0.44 * Math.sin(Z.up), 3.6); dum.rotation.set(0, 0, 0); dum.scale.set(1, run ? 1 : 0.6, 1); dum.updateMatrix(); mkI.setMatrixAt(m, dum.matrix); }
    mkI.instanceMatrix.needsUpdate = true;
    rev.rotation.y += ((ctl.rev === "f" ? -0.7 : ctl.rev === "b" ? 0.7 : 0) - rev.rotation.y) * Math.min(1, dt * 8);
    bvM.color.set(Z.bv ? "#22c55e" : "#dc2626"); bvM.emissive.set(Z.bv ? "#22c55e" : "#dc2626");
    let im = 0; for (let b = 0; b < 4; b++) im = Math.max(im, Z.I[b]); gI.set(im); gU.set(Z.Ut);
  }
  function schematic() {
    const g = Z.g >= 0 ? CGR[Z.g] : null;
    sD.scr.set((c, W, H) => {
      txt(c, `Хүчний хэлхээ · позиц ${cPosN(ctl.p)} · β = ${nf(Z.beta, 2)} · U_с = ${ctl.pan ? nf(ctl.uc, 0) : 0} В`, 16, 22, { f: F(22, 800), c: "#0f172a" });
      txt(c, `БВ ${Z.bv ? "залгаатай" : "ТАСАРСАН (" + Z.trip + ")"} · I_шугам ${nf(Z.Il, 0)} А · F ${nf(Z.F, 0)} кН · v ${nf(Z.v, 1)} км/ц`, 16, 52, { f: F(19, 700), c: Z.bv ? "#334155" : "#dc2626" });
      const xL = 70, xR = W - 40, yT = 90, yB = H - 30; line2(c, [[xL, yT], [xL, yB]], "#64748b", 3); line2(c, [[xR, yT], [xR, yB]], "#64748b", 3);
      txt(c, "+3 кВ", xL - 8, yT - 6, { f: F(16, 800), c: "#dc2626", a: "right" }); txt(c, "⏚", xR + 6, yB, { f: F(22, 800), c: "#334155" });
      if (!g) { txt(c, "Хянагч 0 — хүчний хэлхээ задгай", W / 2, (yT + yB) / 2, { f: F(26, 800), c: "#94a3b8", a: "center" }); return; }
      const nb = g.br.length, rh = (yB - yT) / nb;
      for (let b = 0; b < nb; b++) { const B = g.br[b], y = yT + rh * (b + 0.5), on = Z.con[b] && Z.I[b] > 1, col = on ? "#f97316" : Z.con[b] ? "#16a34a" : "#94a3b8";
        line2(c, [[xL, y], [xR, y]], col, on ? 5 : 2.5);
        let R = 0; for (let q = 0; q < 4; q++) if (!Z.cl[CKi["Ш1"] + q]) R += g.sec[q];
        box2(c, xL + 30, y - 14, 110, 28, "#fff", col, 3); txt(c, `R ${nf(R, 1)} Ом`, xL + 85, y, { f: F(16, 800), c: "#0f172a", a: "center" });
        const x0 = xL + 170, w = (xR - x0 - 120) / B.p.length;
        B.p.forEach((p, q) => { const cx = x0 + w * (q + 0.5); c.fillStyle = fault && fault.ty === "ground" && decided && fault.k === p ? "#fecaca" : "#fff"; c.beginPath(); c.arc(cx, y, Math.min(24, rh * 0.32), 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = 3; c.stroke();
          txt(c, `${2 * p + 1}–${2 * p + 2}`, cx, y, { f: F(16, 800), c: "#0f172a", a: "center" }); });
        txt(c, `${B.need.slice(1).join("·")}`, xR - 112, y - (rh > 60 ? 18 : 0) - 2, { f: F(16, 700), c: "#475569" });
        if (rh > 60 || nb === 1) txt(c, `${nf(Z.I[b], 0)} А`, xR - 112, y + 18, { f: F(18, 800), c: on ? "#ea580c" : "#64748b" }); else txt(c, `${nf(Z.I[b], 0)} А`, xR - 50, y - 14, { f: F(16, 800), c: on ? "#ea580c" : "#64748b" });
      }
    });
  }
  function table() {
    tD.scr.set((c, W, H) => {
      const x0 = 92, y0 = 56, cw = (W - x0 - 10) / 16, rh = (H - y0 - 34) / NK;
      txt(c, "Контакторын хүснэгт (развертка): ■ залгагдах ёстой · ● бодит залгаатай", 12, 20, { f: F(19, 800), c: "#e2e8f0" });
      for (let p = 0; p <= 15; p++) { const x = x0 + p * cw; if (p === ctl.p) box2(c, x, y0 - 22, cw, NK * rh + 24, "#1e3a8a"); txt(c, String(p), x + cw / 2, y0 - 10, { f: F(16, 800), c: p === ctl.p ? "#fde68a" : "#94a3b8", a: "center" }); }
      for (let i = 0; i < NK; i++) { const y = y0 + i * rh, k = CK[i];
        txt(c, k, 10, y + rh / 2, { f: F(16, 800), c: Z.cl[i] ? "#86efac" : "#cbd5e1" });
        for (let p = 1; p <= 15; p++) { const fwN = i >= 14 ? i - 13 : 0; let e = false; for (const w of CW[k]) if (cWire(w, p, fwN ? fwN : 0)) e = true;
          if (e) { c.fillStyle = i >= 14 ? "#475569" : "#64748b"; c.fillRect(x0 + p * cw + 3, y + 3, cw - 6, rh - 5); } }
        const x = x0 + ctl.p * cw + cw / 2; if (Z.cl[i]) { c.fillStyle = "#22c55e"; c.beginPath(); c.arc(x, y + rh / 2, Math.min(8, rh * 0.32), 0, TAU); c.fill(); }
        else if (Z.en[i] === 0 && coilExp(i)) { c.strokeStyle = "#ef4444"; c.lineWidth = 3; c.beginPath(); c.arc(x, y + rh / 2, Math.min(8, rh * 0.32), 0, TAU); c.stroke(); }
      }
      txt(c, "ОП мөр — ажлын позицод (5, 10, 15) талбар сулруулах сонголтоор · улаан цагираг — залгагдах ёстой боловч залгаагүй", 12, H - 14, { f: F(16, 600), c: "#94a3b8" });
    });
  }
  function coilExp(i) { const k = CK[i]; if (!Z.bv || ctl.rev === "0") return false; for (const w of CW[k]) if (cWire(w, ctl.p, ctl.fw)) return true; return false; }
  /* ---- хэмжилт, шийдвэр ---- */
  function measure() {
    const k = CK.includes(P.tp) ? P.tp : "ЛК", i = CKi[k], ws = CW[k]; let wv = 0, wn = ws[0];
    for (const w of ws) if (cWire(w, ctl.p, ctl.fw)) { wn = w; wv = wireOK(w) ? ctl.ub : 0; }
    if (!cWire(wn, ctl.p, ctl.fw)) { X.note(`Энэ позицод хянагч ${k}-г тэжээхгүй (утас ${ws.join("/")}) — хүснэгтээс ${k} залгагдах позицийг сонго`, true); return; }
    const parts = [`утас ${wn}: ${nf(wv, 0)} В`]; let u = wv, openAt = null;
    for (const b of CIL[k]) { const ok = blockOK(b), nu = ok ? u : 0; if (u > 0 && !ok) openAt = b; u = nu; parts.push(`${b === "Реверсор" || b === "БВ" ? b + "-ын б/к" : "б/к " + b}: ${nf(u, 0)} В`); }
    const picked = Z.cl[i] === 1; parts.push(`катушка ${k}: ${nf(u, 0)} В, якорь ${picked ? "татсан" : "ТАТААГҮЙ"}`);
    let concl = picked ? "хэвийн" : u >= CC.pick * CC.Ub ? "катушка тасарсан (хүчдэлтэй боловч татахгүй)" : wv === 0 ? (ctl.ub < CC.pick * CC.Ub ? "аккумуляторын хүчдэл бага" : `хянагчийн утас ${wn}-д хүчдэл алга (хянагчийн контакт)`) : openAt ? (openAt === "Реверсор" ? "реверсор 0 байрлалд" : openAt === "БВ" ? "БВ тасарсан" : Z.cl[CKi[openAt]] ? `${openAt} татсан боловч блок-контакт нь нээлттэй (б/к-ын хоёр үзүүрт ${nf(ctl.ub, 0)} В)` : `${openAt} контактор өөрөө залгаагүй — эхлээд ${openAt}-г хэмж`) : "—";
    if (u > 0 && u < CC.pick * CC.Ub && !picked) concl = `хүчдэл ${nf(u, 0)} В < татах ${nf(CC.pick * CC.Ub, 0)} В`;
    X.row(["Вольтметр", cPosN(ctl.p), k, "—", "—", "—", "—", "—", "—", `${parts.join(" → ")} ⇒ ${concl}`]);
    X.result(`<b>Хэмжилт (${esc(k)})</b>: ${esc(parts.join(" → "))}. Дүгнэлт: <b>${esc(concl)}</b>. Утсыг хянагчаас катушка хүртэл дараалан хэмжинэ: хүчдэл алга болсон цэгийн өмнөх элемент (контакт, блокировк) нээлттэй; катушка дээр хүчдэл байгаад якорь татахгүй бол катушка тасарсан.`);
    X.step(3);
  }
  function megger() {
    if (ctl.pan || Z.bv) { X.note("Мегаомметрээр хэмжихийн өмнө пантографыг буулгаж, БВ-г тасалж, хүчний хэлхээг газардуулж цэнэгийг гаргана (2500 В-ын мегаомметр)", true); return; }
    const s = ["0", "1", "2", "3", "R", "U"].includes(P.ms) ? P.ms : "0", v = meg[s], nm = s === "U" ? 0.5 : 1.5, nmn = s === "R" ? "Пуск резистор" : s === "U" ? "110 В-ын удирдлага" : PAIRS[+s];
    X.row(["Мегаомметр", "—", nmn, "—", "—", "—", "—", "—", "—", `R_тусг = ${nf(v, v < 1 ? 2 : 0)} МОм (норм ≥ ${nm}) ⇒ ${v >= nm ? "хэвийн" : "ТУСГААРЛАЛТ МУУДСАН"}`]);
    X.result(`<b>Тусгаарлалтын эсэргүүцэл</b> (${esc(nmn)} — их бие): <b>${nf(v, v < 1 ? 2 : 0)} МОм</b>, норм ≥ ${nm} МОм (сургалтын утга; ${s === "U" ? "500 В-ын" : "2500 В-ын"} мегаомметр). ${v >= nm ? "Хэвийн." : "Тусгаарлалт эвдэрсэн — газардлагын реле ажилласан шалтгаан энэ хэсэг."}`); X.step(3);
  }
  function decide() {
    const dg = P.dg || "none", dk = String(P.dk || "ЛК"), ty = fault ? fault.ty : "none";
    const item = !fault ? "" : fault.ty === "ground" ? "p" + fault.k : fault.ty === "ctrl" ? "w:" + fault.k : fault.k;
    const kOk = !fault || dk === item || (fault.ty === "ctrl" && CW[dk] && CW[dk].includes(fault.k) && CW[dk].length === 1), sc = dg === ty ? (kOk ? 100 : 60) : 0;
    const NM = { none: "гэмтэлгүй", coil: "контакторын катушка тасарсан", aux: "блок-контакт (блокировк) залгахгүй", ctrl: "хянагчийн контакт (утсанд хүчдэл гарахгүй)", ground: "хүчний хэлхээний газардлага" };
    const iN = !fault ? "" : fault.ty === "ground" ? PAIRS[fault.k] : fault.ty === "ctrl" ? `утас ${fault.k}` : fault.k;
    decided = { sc };
    X.row(["Шийдвэр", "—", "—", "—", "—", "—", "—", "—", "—", `${NM[dg] || dg} ${dg !== "none" ? esc(dk) : ""} → ${sc} %`]);
    X.result(`<b>Шийдвэр: ${sc} %.</b> Бодит гэмтэл: <b>${NM[ty]}${iN ? " — " + esc(iN) : ""}</b>. Шинж: катушка — хүснэгтэд залгагдах ёстой контактор залгахгүй, катушка дээр 110 В байна; блок-контакт — контактор залгасан боловч түүнээс хамаарах дараагийн контакторуудад хүчдэл ирэхгүй; хянагчийн контакт — тухайн утсаар тэжээгддэг бүх контактор зэрэг залгахгүй, утсанд 0 В; газардлага — гүйдэл өгөхөд РЗ ажиллана, мегаомметрээр тусгаарлалт &lt; 1.5 МОм.`);
    X.step(4);
  }
  function record() {
    const g = Z.g >= 0 ? CGR[Z.g] : null; let im = 0; for (let b = 0; b < 4; b++) im = Math.max(im, Z.I[b]);
    const nC = []; for (let i = 0; i < NK; i++) if (Z.cl[i]) nC.push(CK[i]);
    X.row([cPosN(ctl.p), g ? `${g.n} (${g.br.length}×${g.ns})` : "—", nf(Z.R, 1), nf(Z.beta, 2), +im.toFixed(0), +Z.Ut.toFixed(0), +Z.Il.toFixed(0), +Z.v.toFixed(1), +Z.F.toFixed(0), nC.join(" ") || "—"]);
    if (ctl.p >= 11 && im > 50) X.step(1);
  }
  function chartFor(t) {
    if (t === "iv") return { x: "v, км/ц", y: "I_ТЭД, А", type: "line", series: [{ n: "С (5)", c: "#2563eb" }, { n: "СП (10)", c: "#16a34a" }, { n: "П (15)", c: "#dc2626" }, { n: "П ОП1", c: "#f97316" }, { n: "П ОП2", c: "#eab308" }, { n: "П ОП3", c: "#a855f7" }, { n: "Ажлын цэг", c: "#111827" }], lines: [{ y: CC.Ih, n: "I_ц", c: "#64748b" }, { y: CC.Iset, n: "РП", c: "#e11d48" }], yr: [0, 1000] };
    return { x: "t, с", y: "I, А", type: "line", series: [{ n: "I_ТЭД (салаа 1)", c: "#dc2626" }, { n: "I_шугам", c: "#2563eb" }, { n: "U_ТЭД / 2, В", c: "#16a34a" }] };
  }
  function replot() {
    const t = P.chart || "t"; X.chartCfg(chartFor(t)); X.plotClear();
    if (t === "iv") { const U = fin(+P.uc, 3000); curves = [[0, 1], [1, 1], [2, 1], [2, 0.75], [2, 0.55], [2, 0.43]].map(([gi, be]) => { const g = CGR[gi], pts = []; for (let v = 2; v <= 120; v += 2) { const I = cSteady(U, g.ns, 0, be, v); if (I <= 1000) pts.push([v, +I.toFixed(0)]); } return pts; });
      curves.forEach((c, q) => X.plotSet(q, c)); }
  }
  const POS = Array.from({ length: 16 }, (_, p) => [p, cPosN(p)]);
  const DK = CK.map((k) => [k, `Контактор ${k}`]).concat(PAIRS.map((n, p) => ["p" + p, `Хос ${n}`]), WIRES.map((w) => ["w:" + w, `Хянагчийн утас ${w}`]));
  const I = {
    title: "Тогтмол гүйдлийн зүтгүүрийн хүчний ба удирдлагын хэлхээ: бүлэглэл, контакторын дараалал, гэмтэл хайх",
    goal: "3 кВ-ын тогтмол гүйдлийн зүтгүүрийн 8 цуваа өдөөлттэй ТЭД-ийг хянагчийн позицоор <b>цуваа (С) → цуваа-зэрэгцээ (СП) → зэрэгцээ (П)</b> бүлэглэж, пуск резисторын шатыг гаргах, ажлын позицод <b>талбар сулруулах ОП1–ОП3</b>-ыг ашиглахад ТЭД-ийн гүйдэл, хүчдэл, зүтгэх хүч хэрхэн өөрчлөгдөхийг хэмжих; <b>контакторын хүснэгт (развертка)</b>-ийг бодит залгалттай харьцуулж, 110 В-ын удирдлагын хэлхээнд <b>вольтметр</b>, хүчний хэлхээнд <b>мегаомметр</b>-ээр хэмжиж нуугдмал гэмтлийг (катушка, блок-контакт, хянагчийн контакт, газардлага) олох.",
    kit: ["Өндөр хүчдэлийн камер: шугамын (ЛК), бүлэглэлийн (С1–С3, П1–П6), резисторын (Ш1–Ш4), талбар сулруулах (ОП1–ОП3) цахилгаан-соронзон контакторууд", "Реверсор, хурдан ажилладаг таслуур (БВ), хэт ачааллын (РП) ба газардлагын (РЗ) реле, пуск резистор (4 хэсэг)", "8 ТЭД (цуваа өдөөлттэй, хос бүр байнга цуваа), амперметр, вольтметр", "Аккумулятор 110 В, хянагч (позиц 0–15, ОП 0–3), вольтметр (удирдлагын хэлхээ), мегаомметр 2500 / 500 В"],
    theory: "<p><b>Цуваа өдөөлттэй ТЭД.</b> Эсрэг ЦХХ E = c_v·Φ·v, Φ = Φ(β·I) — соронзлолтын муруй, β — талбар сулруулах коэффициент (өдөөлтийн ороомгийг резистороор шунтлана: ОП1 0.75, ОП2 0.55, ОП3 0.43). Салааны тэгшитгэл U_с = n_ц·(E + I·R_м) + I·R_пуск, зүтгэх хүч F = 3.6·c_v·Φ·I·η/1000 кН (нэг ТЭД), шугамын гүйдэл I_ш = n_салаа·I.</p>" +
      "<p><b>Бүлэглэл.</b> С — 8 ТЭД цуваа (ТЭД бүрт U_с/8 ≈ 375 В), СП — 2 салаа × 4 (≈ 750 В), П — 4 салаа × 2 (≈ 1500 В). Тиймээс ижил гүйдэлд ажлын позицийн хурд ≈ 1 : 2 : 4 харьцаатай өсдөг (резистор дахь алдагдалгүй тогтвортой 3 шат). Позиц бүрт резисторын хэсгийг шунтлахад гүйдэл огцом өснө — шатыг гүйдэл I_ц орчим буурсны дараа л нэмнэ. Бүлэглэл солиход резисторыг дахин оруулна (бодит зүтгүүрт гүүрэн шилжилтээр зүтгэлт тасрахгүй).</p>" +
      "<p><b>110 В-ын удирдлага.</b> Хянагчийн барабан позиц бүрт утсуудыг (1, С, СП, П, Ш1–Ш4, ОП1–ОП3) тэжээнэ; контактор бүрийн катушка утас → цуваа блокировк (өмнөх контакторын туслах блок-контакт, реверсор, БВ) → катушка гэсэн хэлхээгээр тэжээгдэнэ (жишээ нь Ш2 зөвхөн Ш1 залгасны дараа). Контактор катушкийн хүчдэл ≥ 0.7·U_н үед татна. Гэмтлийг утсаар дараалан хэмжиж хүчдэл алга болсон цэгээр олно.</p>",
    safety: "Өндөр хүчдэлийн камерт зөвхөн пантографыг буулгаж, БВ-г тасалж, хүчний хэлхээг газардуулах саваагаар газардуулсны дараа, блокировкийн түлхүүрээр орно (камерын хаалганы блокировк пантографыг өргөхийг хориглоно). Удирдлагын хэлхээг хүчдэлтэй хэмжихэд тусгаарлагдсан багаж, нэг гараар ажиллана. Мегаомметрийн хэмжилтийн дараа хэлхээний цэнэгийг газардуулж гаргана. Ажиллаж буй контакторын якорь, нуман унтраагчид гар хүргэхгүй.",
    steps: ["Пантограф, реверсор, БВ-г бэлтгэж хянагчийг 1-р позицод — ЛК, С1–С3 залгах дараалал ба гүйдлийг ажиглах", "Позицийг гүйдэл буурахыг хүлээн С → СП → П хүртэл нэмж, позиц бүрийн R, I, U_ТЭД, F-ийг бүртгэх", "Ажлын позицод ОП1–ОП3-ыг залгаж гүйдэл, хурд, F-ийн өөрчлөлт (Φ буурахад E буурна) -ийг харах", "Хүснэгтээс зөрөх контакторыг олж вольтметрээр утас → блокировк → катушкийг, хүчний хэлхээг мегаомметрээр хэмжих", "Гэмтлийн төрөл ба байршлыг шийдэх"],
    params: [
      { k: "pos", n: "Хянагчийн позиц", opts: POS, v: 0 },
      { k: "fw", n: "Талбар сулруулах (ажлын позицод)", opts: [[0, "Бүрэн талбар (β = 1)"], [1, "ОП1 (β = 0.75)"], [2, "ОП2 (β = 0.55)"], [3, "ОП3 (β = 0.43)"]], v: 0 },
      { k: "rev", n: "Реверсор", opts: [["f", "Урагш"], ["0", "0 (саармаг)"], ["b", "Хойш"]], v: "f" },
      { k: "pan", n: "Пантограф өргөсөн (сүлжээний хүчдэл)", bool: true, v: true },
      { k: "uc", n: "Контактын сүлжээний хүчдэл", u: "В", min: 2200, max: 3900, step: 100, v: 3000 },
      { k: "ub", n: "Аккумуляторын хүчдэл (удирдлага)", u: "В", min: 60, max: 130, step: 2, v: 110 },
      { k: "mt", n: "Галт тэрэгний масс (зүтгүүргүй)", u: "т", min: 200, max: 4000, step: 100, v: 1500 },
      { k: "tp", n: "Вольтметрийн цэг (контактор)", opts: CK.map((k) => [k, k]), v: "ЛК" },
      { k: "ms", n: "Мегаомметрийн хэсэг", opts: PAIRS.map((n, p) => [String(p), n]).concat([["R", "Пуск резистор"], ["U", "110 В-ын удирдлага"]]), v: "0" },
      { k: "dg", n: "Шийдвэр: гэмтлийн төрөл", opts: [["none", "Гэмтэлгүй"], ["coil", "Контакторын катушка тасарсан"], ["aux", "Блок-контакт залгахгүй"], ["ctrl", "Хянагчийн контакт (утас)"], ["ground", "Хүчний хэлхээний газардлага"]], v: "none" },
      { k: "dk", n: "Шийдвэр: элемент", opts: DK, v: "ЛК" },
      { k: "chart", n: "График", opts: [["t", "Гүйдэл I(t)"], ["iv", "Электромеханик шинж I(v) бүлэглэлээр"]], v: "t" },
    ],
    actions: [{ k: "up", n: "Позиц +1", icon: "plus", pri: true }, { k: "dn", n: "Позиц −1", icon: "minus" }, { k: "zero", n: "Хянагч 0", icon: "stop" }, { k: "brk", n: "Тоормослож зогсоох", icon: "pause" },
      { k: "bv", n: "БВ залгах / таслах", icon: "zap" }, { k: "meas", n: "Вольтметрээр хэмжих", icon: "search" }, { k: "meg", n: "Мегаомметр", icon: "info" },
      { k: "rec", n: "Позицийн өгөгдөл бүртгэх", icon: "rec" }, { k: "decide", n: "Шийдвэр шалгах", icon: "check" }, { k: "new", n: "Шинэ зүтгүүр (seed)", icon: "shuffle" }],
    chart: chartFor("t"),
    cols: ["Позиц", "Бүлэглэл", "R_пуск, Ом", "β", "I_ТЭД, А", "U_ТЭД, В", "I_шугам, А", "v, км/ц", "F, кН", "Залгаатай контактор / тэмдэглэл"],
    view: { pos: [0, 4.8, 16.6], target: [0, 3.2, 0] },
    reset() { rebuild(); rdCtl(); X.result(null); schematic(); table(); },
    onParam(k) {
      if (!Z) rebuild();
      if (k === "rev" && Z.n > 0) { X.note("Хянагч 0-д биш үед реверсорыг сэлгэхгүй (механик блокировк)", true); X.setParam("rev", ctl.rev); return; }
      if (k === "pos") { const p = clamp(Math.round(fin(+P.pos, 0)), 0, 15); if (cStep(p) !== 5 && fin(+P.fw, 0) > 0) X.setParam("fw", 0); if (p > 0) Z.brk = false; }
      if (k === "chart" || k === "uc") replot();
      rdCtl();
    },
    onAction(k) {
      if (!Z) rebuild(); rdCtl();
      if (k === "up" || k === "dn") { const p = clamp(ctl.p + (k === "up" ? 1 : -1), 0, 15); if (cStep(p) !== 5 && ctl.fw) X.setParam("fw", 0); X.setParam("pos", p); if (p > 0) Z.brk = false; }
      else if (k === "zero") { X.setParam("pos", 0); X.setParam("fw", 0); }
      else if (k === "brk") { X.setParam("pos", 0); X.setParam("fw", 0); Z.brk = Z.v > 0; }
      else if (k === "bv") { if (Z.bv) { Z.bv = false; Z.trip = "гараар"; X.note("БВ-г гараар таслав (хүчний хэлхээ тасарсан)"); return; } if (ctl.p > 0) { X.note("БВ-г зөвхөн хянагч 0 позицод залгана", true); return; } Z.bv = true; Z.trip = null; flOK(); X.note("БВ залгагдлаа, хамгаалалтын реле сэргэв"); }
      else if (k === "meas") measure();
      else if (k === "meg") megger();
      else if (k === "rec") record();
      else if (k === "decide") decide();
      else if (k === "new") { seed = newSeed(); X.setParam("pos", 0); X.setParam("fw", 0); rebuild(); X.note(`Шинэ зүтгүүр (seed ${seed}) — нуугдмал гэмтэл байж болно`); }
      rdCtl();
    },
    tick(dt) {
      if (!Z) return; dt = Math.min(0.05, dt); rdCtl(); Z.n = ctl.p;
      control(dt);
      const n = Math.max(1, Math.round(dt / HH)), h = dt / n; for (let q = 0; q < n; q++) power(h);
      Z.t += dt;
      if (ctl.p > 0 && ctl.ub < CC.pick * CC.Ub && !(warned & 1)) { warned |= 1; X.note(`Аккумуляторын хүчдэл ${nf(ctl.ub, 0)} В < катушкийн татах хүчдэл ${nf(CC.pick * CC.Ub, 0)} В — контакторууд татахгүй`, true); }
      if (ctl.p > 0 && ctl.rev === "0" && !(warned & 2)) { warned |= 2; X.note("Реверсор 0 — ЛК-ын хэлхээ реверсорын блок-контактаар тасарсан", true); }
      if (Z.Il > 50) { X.step(0); if (ctl.p >= 11) X.step(1); if (Z.beta < 1) X.step(2); }
      const ct = P.chart || "t";
      if (ct === "t" && Z.t - tPl >= 0.2) { tPl = Z.t; const t = +Z.t.toFixed(1); X.plot(0, t, +Z.I[0].toFixed(0)); X.plot(1, t, +Z.Il.toFixed(0)); X.plot(2, t, +(Z.Ut / 2).toFixed(0)); }
      if (ct === "iv" && gp(dt)) { let im = 0; for (let b = 0; b < 4; b++) im = Math.max(im, Z.I[b]); X.plotSet(6, [[+Z.v.toFixed(1), +im.toFixed(0)]]); }
      draw(dt); if (g10(dt)) { schematic(); table(); }
    },
    read() {
      if (!Z) return [];
      let im = 0; for (let b = 0; b < 4; b++) im = Math.max(im, Z.I[b]); const g = Z.g >= 0 ? CGR[Z.g] : null;
      return [["Позиц · бүлэглэл", `${cPosN(ctl.p)}${g ? ` (${g.br.length} салаа × ${g.ns} ТЭД)` : ""}`], ["Пуск резистор (салаа) · β", `${nf(Z.R, 1)} Ом · ${nf(Z.beta, 2)}`],
        ["I_ТЭД · I_шугам", `${nf(im, 0)} · ${nf(Z.Il, 0)}`, "А"], ["U_ТЭД (нэг мотор)", nf(Z.Ut, 0), "В"], ["Зүтгэх хүч F", nf(Z.F, 0), "кН"], ["Хурд v", nf(Z.v, 1), "км/ц"],
        ["БВ · реле", Z.bv ? "залгаатай" : `тасарсан (${Z.trip})`], ["Удирдлагын хүчдэл", nf(ctl.ub, 0), "В"]];
    },
    busy: () => !!Z && (Z.v > 0.1 || Z.Il > 1),
    snap: () => Z && { seed, v: +Z.v.toFixed(2), rev: ctl.rev, bv: Z.bv, trip: Z.trip },
    load(s) {
      if (!s || !Number.isFinite(+s.seed)) return; const sd = +s.seed >>> 0;
      if (sd !== seed || !Z) { seed = sd; rebuild(); } // гэмтэл, мегаомметр, контакторын төлөвийг зөвхөн шинэ seed-д л дахин үүсгэнэ
      Z.v = clamp(fin(+s.v, 0), 0, 160);
      // applySnap параметрийг (pos → rev) дарааллаар өгдөг тул хуучин Z.n > 0 үед rev-ийн блокировк татгалзаж болно — удирдагчийн реверсорыг энд шууд тогтооно
      if (["0", "f", "b"].includes(s.rev) && P.rev !== s.rev) X.setParam("rev", s.rev);
      if (typeof s.bv === "boolean" && s.bv !== Z.bv) {
        if (s.bv) { Z.bv = true; Z.trip = null; flOK(); }
        else { const why = ["РП", "РЗ", "гараар"].includes(s.trip) ? s.trip : "гараар"; if (why === "гараар") { Z.bv = false; Z.trip = why; } else trip(why); }
      }
      rdCtl();
    },
    dispose() {},
  };
  return I;
};

L.sim("loco", (X, mode, sub) => (M[mode] || M.diesel)(X, sub));
})();
