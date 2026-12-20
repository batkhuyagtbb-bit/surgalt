/* surgalt.mn — лабораторийн хөдөлгүүр «mtctl»: мехатроникийн удирдлага ба электроник (ангилал mechatron, 2-р хөдөлгүүр).
   driver — тогтмол гүйдлийн моторын H-гүүр / нэг түлхүүрт хөтлөгч: MOSFET, буцах диод, хаалганы хөтлөгч (bootstrap, оптрон, MCU-ийн пин),
            үхмэл хугацаа ба shoot-through, R–L–E моторын гүйдлийн долгион Δi, P_дамж = I²·R_DS(on)(T), P_сэлг = ½U·I(t_r + t_f)·f,
            Q_rr, лавин, шунт, T_j = T_a + P·R_θ; эд анги угсрах, осциллограмм, f-ийн шинжилгээ (VFD/AC хөтлөгч биш)
   mcu    — микроконтроллерын захын төхөөрөмж регистрийн түвшинд: TIM2 PWM f = f_clk/((PSC+1)(ARR+1)) ба нягтрал, TIM6 тик тасалдал,
            ADC-ийн дээжлэх хугацаа ↔ эх үүсвэрийн эсэргүүцэл (тогтох алдаа), USART BRR ба baud алдаа, EXTI ба товчны чичиргээ (debounce),
            блок программыг дотоод мини-интерпретатороор (eval-гүй) гүйцэтгэж CPU ачаалал, ISR-ийн хугацаа, хариу саатлыг хэмжих;
            логик анализатороор UART/I²C/SPI фреймийг бит түвшинд тайлах (CAN, энкодерын квадратур тайлалт, алиасинг энд биш)
   motion — хөтлөгч/контурын түвшин: алхамт моторын бүтэн/хагас/бичил алхам, M = M_h·k_I·sin(θ_e − N_r·θ), гүйдлийн хязгаар
            I = (U − k·ω)/√(R² + (ω_e·L)²) → момент–давтамжийн (pull-out) муруй, резонанс, алхам алдалт; серво каскад
            (байрлал P − хурд PI − гүйдэл), J-ийн тохиргоо, урьдчилсан хурд (FF), трапец ба S (хөдөлгөөнт дунджийн шүүлтүүр) профиль,
            дагах алдаа, тогтох хугацаа, давтагдах нарийвчлал (тэнхлэгийн механик зохиомж, LQR биш)
   mps    — модульт үйлдвэрлэлийн 4 станц (тараах, шалгах, боловсруулах, эрэмбэлэх): 4 фазын REQ/ACK handshake, хугацааны диаграмм,
            watchdog, RFID-ийн бичлэгээр чиглүүлэх дүрэм, захиалгын дараалал ↔ шилжүүлэн тохируулах хугацаа, блоклогдолт/өлсгөлөн, гарц
   iot    — ESP32 + LoRa насосны станц: мэдрэх–шийдэх–гүйцэтгэх–мэдээлэх төлөвийн машин, захын ба үүлэн дүрэм, холбоо тасрахад
            аюулгүй горим, watchdog; LoRa time-on-air (Semtech AN1200.13), мэдрэг чанар, FSPL + орчны алдагдал, нөөц, duty cycle,
            батарейн нас = C/I_дундаж ба нарны цэнэглэлт
   twin   — конвейер–шүүрэгч станцын дижитал ихэр: алхамын туршилтаар FOPDT (K, τ, L) параметрийг хамгийн бага квадратаар таних
            (RMSE), энкодер + Люенбергерийн ажиглагч ба мэдрэгчийн үйл явдлаар синхрончлох, PLC алхмын дарааллыг ихэр дээр
            виртуал ашиглалтад оруулж мөргөлдөөн, унагаалт, мөчлөгийн хугацааг урьдчилан шалгах
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Загвар бүр тогтмол дэд алхамтай, санамсаргүй тоо зөвхөн seed-тэй mulberry32.
   Каталогийн тоонууд (MOSFET, мотор, хүчдэл, гүйдэл, хугацаа) нь «сургалтын утга» — бодит төхөөрөмжийн datasheet-ийг орлохгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d = a) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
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
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function poly(c, pts, col, lw = 2.5, dash) { c.strokeStyle = col; c.lineWidth = lw; if (dash) c.setLineDash(dash); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); if (dash) c.setLineDash([]); }
const at = (m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), m);
const cylX = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.rotation.z = Math.PI / 2; return m; };
const cylZ = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.rotation.x = Math.PI / 2; return m; };
// хажуугийн UI-г бүрхүүл нь өөрчлөгдсөн эсвэл шинээр зурагдсан үед л дахин суулгана (дотоод хэсгийг кэштэй set()-ээр шинэчилнэ)
function uiMount(X, html, bind, st) {
  if (st.box && st.html === html && st.box.isConnected && st.box.firstChild) return st.box;
  const box = X.ui(html); st.html = html; if (box) { st.box = box; bind(box); } return box;
}
const okc = (ok) => ok == null ? "◻" : ok ? "✅" : "❌";
// канвас текстуртай хавтгай (дэлгэц, самбар): {mesh, c, W, H, up()}
function panel(X, w, h, px = 1024, bg = "#0b1020") {
  const [cv, c] = canvas(px, Math.round(px * h / w)), tex = ctex(cv); c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height);
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
  return { mesh, c, cv, W: cv.width, H: cv.height, up() { tex.needsUpdate = true; } };
}
// бөөмсийн цэг (Points): {p, a (Float32Array), up()}
function points(X, n, hex, size = 0.09) {
  const geo = new T.BufferGeometry(), a = new Float32Array(n * 3); geo.setAttribute("position", new T.BufferAttribute(a, 3));
  const p = new T.Points(geo, new T.PointsMaterial({ color: X.col(hex), size, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false })); p.frustumCulled = false;
  return { p, a, n, up() { geo.attributes.position.needsUpdate = true; } };
}
// олон шугамын зам ба түүн дээрх цэг
function mkPath(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])); return { pts, cum, L: cum[cum.length - 1] || 1 }; }
function pAt(pa, u, arr, o) {
  const s = (u - Math.floor(u)) * pa.L; let i = 1; while (i < pa.cum.length - 1 && pa.cum[i] < s) i++;
  const a = pa.pts[i - 1], b = pa.pts[i], l = (pa.cum[i] - pa.cum[i - 1]) || 1, t = clamp((s - pa.cum[i - 1]) / l, 0, 1);
  arr[o] = a[0] + (b[0] - a[0]) * t; arr[o + 1] = a[1] + (b[1] - a[1]) * t; arr[o + 2] = a[2] + (b[2] - a[2]) * t;
}
// дижитал долгион зурах: edges = [[t, v], ...] (v 0/1), t0..t1 цонх → x0..x1, y (доод), h
function dig(c, edges, v0, t0, t1, x0, x1, y, h, col, lw = 2.5) {
  const X_ = (t) => x0 + (t - t0) / (t1 - t0) * (x1 - x0); let v = v0; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x0, y - v * h);
  for (const [t, nv] of edges) { if (t < t0) { v = nv; c.moveTo(x0, y - v * h); continue; } if (t > t1) break; const x = X_(t); c.lineTo(x, y - v * h); v = nv; c.lineTo(x, y - v * h); }
  c.lineTo(x1, y - v * h); c.stroke();
}
const PHI = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };

const M = {};

/* ======================= driver — DC моторын H-гүүр: MOSFET, диод, хаалганы хөтлөгч, үхмэл хугацаа ======================= */
// MOSFET (сургалтын утга): V_DS, R_DS(on) 25 °C (V_GS = vgsr үед), Q_g, Q_sw = Q_gs2 + Q_gd, R_g дотоод, V_th, t_d(on/off) (R_g ≈ 10 Ом үед),
// дотоод диодын V_f, Q_rr, давтагдах лавины энерги E_AR
const DR_FET = {
  f60: { n: "N-MOSFET 60 В / 14 мОм (V_GS 10 В)", vds: 60, rds: 0.014, qg: 60e-9, qsw: 30e-9, rgi: 1.5, vth: 3.0, vgsr: 10, tdon: 15e-9, tdoff: 45e-9, vf: 1.2, qrr: 110e-9, ear: 0.012 },
  f40: { n: "N-MOSFET 40 В / 2 мОм (логик түвшин, 4.5 В)", vds: 40, rds: 0.002, qg: 110e-9, qsw: 55e-9, rgi: 2.0, vth: 1.8, vgsr: 4.5, tdon: 30e-9, tdoff: 100e-9, vf: 1.0, qrr: 80e-9, ear: 0.02 },
  f100: { n: "N-MOSFET 100 В / 40 мОм (V_GS 10 В)", vds: 100, rds: 0.040, qg: 70e-9, qsw: 32e-9, rgi: 1.0, vth: 3.5, vgsr: 10, tdon: 12e-9, tdoff: 40e-9, vf: 1.3, qrr: 250e-9, ear: 0.015 },
};
const DR_DRV = {
  boot: { n: "Bootstrap хагас гүүрийн хөтлөгч IC (12 В)", v: 12, ro: 3, mis: 20e-9, hs: 1 },
  opto: { n: "Оптрон + тусгаарлагдсан хөтлөгч (15 В)", v: 15, ro: 8, mis: 250e-9, hs: 1 },
  gpio: { n: "MCU-ийн пин шууд (3.3 В, ≈ 20 мА)", v: 3.3, ro: 150, mis: 10e-9, hs: 0 },
};
const DR_HS = { none: ["Радиатороргүй TO-220 (R_θJA ≈ 62 К/Вт)", 62], small: ["Жижиг радиатор (R_θJA ≈ 18 К/Вт)", 18], big: ["Радиатор + сэнс (R_θJA ≈ 6 К/Вт)", 6] };
const DR_MOT = { R: 1.2, k: 0.05, J: 6e-5, b: 2e-5, Lp: 15e-9, Lc: 250e-9, Ta: 25 };   // R_a Ом, k В·с/рад, J кг·м², L_гогц (C1-тэй/гүй)
const DR_PARTS = [["Q1", "Q1 — дээд зүүн MOSFET"], ["Q2", "Q2 — доод зүүн MOSFET"], ["Q3", "Q3 — дээд баруун MOSFET"], ["Q4", "Q4 — доод баруун MOSFET"],
  ["U1", "U1 — хаалганы хөтлөгч IC"], ["U2", "U2 — оптрон тусгаарлагч"], ["C1", "C1 — тэжээлийн буфер конденсатор 470 мкФ"], ["RS", "R_ш — гүйдлийн шунт"], ["J1", "J1 — моторын клемм ба утас"]];
const DR_KEYS = DR_PARTS.map((p) => p[0]);

M.driver = (X) => {
  const P = X.p, ust = { box: null }, g4 = gate(4), g10 = gate(10), g5 = gate(5);
  let S = null, R = null, uiK = {}, cm = "", sDirty = true, vis = 0, ph = 0;
  const B = new T.Group(); B.position.set(-1.8, 0.45, 0.2); X.g.add(B);
  X.add(X.box(15.4, 0.04, 6.6, "#334155", { r: 0.9 }), 0, 0, 0);
  [[-3.7, -2.0], [3.7, -2.0], [-3.7, 2.0], [3.7, 2.0]].forEach(([x, z]) => B.add(at(X.cyl(0.1, 0.1, 0.41, "#cbd5e1", { m: 0.6, r: 0.3 }), x, -0.41, z)));
  B.add(X.box(8, 0.08, 4.6, "#14532d", { r: 0.55 }));
  const CU = "#b7791f";
  [[6.6, 0.1, 0, -0.62], [6.6, 0.1, 0, 0.95], [0.1, 1.6, -3.4, 0.95], [0.1, 1.6, -3.0, 0.15], [2.6, 0.1, 1.8, 1.75], [0.1, 2.4, 1.8, 0.55]].forEach(([w, d, x, z]) => B.add(at(X.box(w, 0.01, d, CU, { m: 0.7, r: 0.35 }), x, 0.08, z)));
  B.add(at(X.box(6.4, 1.1, 0.3, "#94a3b8", { m: 0.7, r: 0.35 }), 0, 0.08, -2.0));
  for (let i = 0; i < 9; i++) B.add(at(X.box(0.06, 1.1, 0.5, "#a3acb9", { m: 0.7, r: 0.35 }), -3.0 + i * 0.75, 0.08, -2.4));
  const PG = {}, QX = [-2.4, -1.2, 1.2, 2.4], qM = [], c0 = X.col("#1f2937"), c1 = X.col("#dc2626");
  QX.forEach((x, k) => {
    const g = new T.Group(); g.position.set(x, 0.08, -1.62); B.add(g);
    const m = own(X, "#1f2937", { r: 0.45 }); m.emissive = X.col("#ff3b1f"); m.emissiveIntensity = 0; qM.push(m);
    [-0.13, 0, 0.13].forEach((dx) => g.add(at(X.box(0.05, 0.32, 0.03, "#d1d5db", { m: 0.8 }), dx, 0, 0.02)));
    g.add(at(X.box(0.42, 0.6, 0.18, m), 0, 0.3, 0)); g.add(at(X.box(0.42, 0.34, 0.05, "#cbd5e1", { m: 0.85, r: 0.25 }), 0, 0.88, -0.07));
    const t = X.text("Q" + (k + 1), { w: 0.32, size: 64, color: "#f8fafc" }); t.position.set(0, 0.62, 0.095); g.add(t);
    PG["Q" + (k + 1)] = g;
  });
  const dG = QX.map((x) => { const g = new T.Group(); g.position.set(x, 0.08, -0.98); B.add(g); const d = cylX(X, 0.075, 0.42, "#111827", { r: 0.4 }); d.position.set(0.21, 0.08, 0); g.add(d); const b = cylX(X, 0.078, 0.06, "#e5e7eb"); b.position.set(0.17, 0.08, 0); g.add(b); X.tag(g, "Шоттки диод (V_f ≈ 0.45 В, Q_rr ≈ 0) — MOSFET-тэй зэрэгцээ"); return g; });
  const dLS = new T.Group(); dLS.position.set(3.2, 0.08, 1.15); B.add(dLS); { const d = cylX(X, 0.09, 0.5, "#111827"); d.position.set(0.25, 0.1, 0); dLS.add(d); dLS.add(at(cylX(X, 0.092, 0.07, "#e5e7eb"), 0.2, 0.1, 0)); X.tag(dLS, "Буцах (freewheel) Шоттки диод — моторын клеммтэй зэрэгцээ"); }
  const mkG = (x, z) => { const g = new T.Group(); g.position.set(x, 0.08, z); B.add(g); return g; };
  PG.U1 = mkG(-1.8, 0.3); PG.U1.add(X.box(0.9, 0.12, 0.55, "#111827", { r: 0.5 })); for (let i = 0; i < 7; i++) [-1, 1].forEach((s) => PG.U1.add(at(X.box(0.05, 0.04, 0.12, "#d1d5db", { m: 0.8 }), -0.36 + i * 0.12, 0, s * 0.33)));
  { const t = X.text("U1 хөтлөгч", { w: 0.7, size: 48, color: "#e5e7eb" }); t.rotation.x = -Math.PI / 2; t.position.y = 0.125; PG.U1.add(t); }
  PG.U2 = mkG(-3.1, 0.3); PG.U2.add(X.box(0.55, 0.16, 0.4, "#f1f5f9", { r: 0.5 })); { const t = X.text("U2", { w: 0.3, size: 64, color: "#111827" }); t.rotation.x = -Math.PI / 2; t.position.y = 0.165; PG.U2.add(t); }
  PG.C1 = mkG(3.1, 0.55); PG.C1.add(X.cyl(0.32, 0.32, 0.95, "#1e3a8a", { r: 0.4 })); PG.C1.add(at(X.cyl(0.3, 0.3, 0.02, "#cbd5e1", { m: 0.8 }), 0, 0.95, 0)); PG.C1.add(at(X.box(0.1, 0.9, 0.03, "#e5e7eb"), 0.2, 0.02, 0.27));
  PG.RS = mkG(0.3, 1.0); PG.RS.add(X.box(0.95, 0.2, 0.3, "#e7e5e4", { r: 0.5 })); { const t = X.text("R_ш", { w: 0.4, size: 56, color: "#111827" }); t.position.set(0, 0.12, 0.155); PG.RS.add(t); }
  PG.J1 = mkG(3.2, 1.75); PG.J1.add(X.box(0.9, 0.36, 0.45, "#15803d", { r: 0.5 })); [-0.2, 0.2].forEach((x) => PG.J1.add(at(X.cyl(0.08, 0.08, 0.04, "#cbd5e1", { m: 0.8 }), x, 0.36, 0)));
  const pin = mkG(-3.2, 1.75); pin.add(X.box(0.9, 0.36, 0.45, "#15803d", { r: 0.5 })); X.tag(pin, "Тэжээлийн клемм U+ / GND");
  const FP = {}; DR_KEYS.forEach((k) => { const g = PG[k], w = k[0] === "Q" ? 0.55 : k === "C1" ? 0.75 : 1.0, d = k[0] === "Q" ? 0.4 : k === "C1" ? 0.75 : 0.62;
    const f = at(X.box(w, 0.012, d, "#f8fafc", { r: 0.6 }), g.position.x, 0.08, g.position.z + (k[0] === "Q" ? 0.05 : 0)); B.add(f); FP[k] = f;
    const nm = DR_PARTS.find((p) => p[0] === k)[1]; X.tag(f, "Суурилуулах байр: " + nm + " (дарж суулгана)", () => install(k)); X.tag(g, nm, () => install(k)); });
  const sup = X.device({ w: 2.2, h: 1.3, d: 1.4, color: "#e5e7eb", screen: { w: 1.7, h: 0.55, y: 0.92, px: 320, bg: "#03140c", fg: "#4ade80" }, label: "DC тэжээл" });
  X.add(sup.g, -6.6, 0.04, 1.4); X.tag(sup.g, "Лабораторийн тэжээлийн блок (CV/CC)");
  X.wire([-5.9, 0.45, 2.1], [-5.15, 0.9, 1.95], "#dc2626", { sag: 0.3 }); X.wire([-5.7, 0.45, 2.1], [-4.85, 0.9, 1.95], "#111827", { sag: 0.35 });
  const mot = new T.Group(); mot.position.set(6.2, 0.04, 1.7); X.g.add(mot);
  mot.add(at(X.box(1.2, 0.1, 0.9, "#64748b", { m: 0.5 }), -0.6, 0, 0)); mot.add(at(cylX(X, 0.5, 1.5, "#475569", { m: 0.5, r: 0.4 }), 0.6, 0.6, 0));
  const shaft = new T.Group(); shaft.position.set(0.6, 0.6, 0); mot.add(shaft); shaft.add(at(cylX(X, 0.06, 0.5, "#d1d5db", { m: 0.85 }), 0.5, 0, 0)); shaft.add(at(X.box(0.08, 0.45, 0.14, "#f59e0b"), 0.42, 0, 0));
  X.tag(mot, "Тогтмол гүйдлийн мотор: R_a = 1.2 Ом, k = 0.05 В·с/рад (сургалтын), L_a — параметр; ачааг соронзон тоормосоор");
  X.wire([1.5, 0.9, 1.95], [5.3, 1.1, 1.7], "#f97316", { sag: 0.4 }); X.wire([1.75, 0.9, 1.95], [5.3, 0.95, 1.8], "#2563eb", { sag: 0.5 });
  X.add(X.rbox(3.6, 2.5, 1.1, 0.1, "#cbd5e1", { r: 0.5 }), 4.7, 0.04, -2.3);
  const scope = panel(X, 3.0, 1.88, 1024, "#020617"); scope.mesh.position.set(4.45, 1.32, -1.74); X.g.add(scope.mesh);
  [[6.15, 1.9], [6.15, 1.4], [6.15, 0.9]].forEach(([x, y]) => X.add(at(cylZ(X, 0.12, 0.08, "#1f2937"), x, y, -1.75)));
  X.tag(scope.mesh, "4 сувагт осциллограф: CH1 V_GS дээд, CH2 V_GS доод, CH3 гаралтын хүчдэл / V_DS, CH4 гүйдэл");
  X.wire([3.4, 0.7, -1.75], [-4.2, 1.2, -1.3], "#facc15", { sag: 0.6 }); X.wire([3.5, 0.55, -1.75], [-0.6, 0.55, 1.2], "#22d3ee", { sag: 0.3 });
  // гүйдлийн зам (B-ийн координат)
  const NP = { VP: [-3.4, 0.4, 1.75], GN: [-3.0, 0.4, 1.75], A: [-1.8, 0.3, -0.62], Bn: [1.8, 0.3, -0.62], J1a: [3.0, 0.5, 1.75], J1b: [3.4, 0.5, 1.75], M: [8.6, 0.2, 1.5],
    Q1: [-2.4, 0.6, -1.5], Q2: [-1.2, 0.6, -1.5], Q3: [1.2, 0.6, -1.5], Q4: [2.4, 0.6, -1.5], RS: [0.3, 0.35, 1.0], DL: [3.45, 0.3, 1.15] };
  const SW = { Q1: "Q3", Q3: "Q1", Q2: "Q4", Q4: "Q2", A: "Bn", Bn: "A", J1a: "J1b", J1b: "J1a" };
  const PL = { on: ["VP", "Q1", "A", "J1a", "M", "J1b", "Bn", "Q4", "RS", "GN"], fw: ["M", "J1b", "Bn", "Q4", "RS", "Q2", "A", "J1a", "M"], bp: ["M", "J1b", "Bn", "Q3", "VP", "GN", "RS", "Q2", "A", "J1a", "M"],
    lsOn: ["VP", "J1a", "M", "J1b", "Q2", "RS", "GN"], lsFw: ["M", "J1b", "DL", "J1a", "M"], st: ["VP", "Q1", "Q2", "RS", "GN"] };
  const PA = {}; for (const [k, l] of Object.entries(PL)) for (const d of [1, -1]) PA[k + d] = mkPath(l.map((n) => NP[d < 0 && k.slice(0, 2) !== "ls" ? (SW[n] || n) : n]));
  const NPt = isLow() ? 50 : 90, cur = points(X, NPt, "#fde047", 0.11), stp = points(X, 30, "#ef4444", 0.13); B.add(cur.p, stp.p);
  const U = new Float32Array(NPt); for (let i = 0; i < NPt; i++) U[i] = i / NPt;

  const fet = () => DR_FET[P.fet] || DR_FET.f60, drv = () => DR_DRV[P.drv] || DR_DRV.boot, modOf = () => P.topo === "ls" ? "ls" : (["sm", "bp", "async"].includes(P.mod) ? P.mod : "sm");
  function req() { const ls = P.topo === "ls", r = ls ? ["Q2", "RS", "J1"] : ["Q1", "Q2", "Q3", "Q4", "RS", "J1"]; if (P.drv !== "gpio") r.push("U1"); if (P.drv === "opto") r.push("U2"); return r; }
  const missing = () => req().filter((k) => !S.inst.has(k));
  // сэлгэлтийн хугацаа: хаалганы гүйдэл I_g = (V_drv − V_pl)/(R_g + R_gi + R_out), t = Q_sw/I_g
  function devq(fs) {
    const f = fet(), d = drv(), vpl = f.vth + 1.5, Rt = +P.rg + f.rgi + d.ro;
    const rdsV = d.v >= f.vgsr ? f.rds : d.v > f.vth + 0.5 ? f.rds * (f.vgsr - f.vth) / (d.v - f.vth) : 5;
    const tr = d.v > vpl + 0.2 ? f.qsw / ((d.v - vpl) / Rt) : 20e-6, tf = f.qsw / (vpl / Rt), k = Rt / (10 + f.rgi + 3);
    const tdon = f.tdon * k, tdoff = f.tdoff * k, tdmin = Math.max(0, tdoff + tf - tdon) + d.mis;
    return { f, d, vpl, Rt, rdsV, tr: Math.min(tr, 20e-6), tf, tdon, tdoff, tdmin, fs: fs || +P.fsw * 1e3, hsFail: P.topo !== "ls" && !d.hs };
  }
  function calc(fsO, Iov) {
    const q = devq(fsO), Ub = +P.u, D = clamp(+P.duty / 100, 0, 1), fs = q.fs, td = +P.dt * 1e-9, Lm = +P.lm * 1e-3, mod = modOf(), f = q.f;
    const sch = P.dio === "sch", I = Iov ?? Math.abs(S.i), Lloop = S.inst.has("C1") ? DR_MOT.Lp : DR_MOT.Lc, Vf = sch ? 0.45 : f.vf, Qrr = sch ? 3e-9 : f.qrr;
    const Vm = Math.min(Ub, Math.abs(S.vm)), dtf = Math.min(0.2, td * fs), E = DR_MOT.k * Math.abs(S.w);
    let dI = mod === "bp" ? (Ub * Ub - Vm * Vm) / (2 * Ub * Lm * fs) : mod === "ls" ? Math.max(0, Ub - E) * D * (1 - D) / (Lm * fs) : Math.max(0, Ub - Vm) * Vm / (Ub * Lm * fs);
    const lsNo = mod === "ls" && !sch, ipk = lsNo ? Math.max(0, Ub - E) * D / (Lm * fs) : I + dI / 2; if (lsNo) dI = ipk;
    const Irms2 = lsNo ? ipk * ipk * D / 3 : I * I + dI * dI / 12;
    const fr = [0, 0, 0, 0], hard = [0, 0, 0, 0], dio = [0, 0, 0, 0];
    if (mod === "sm") { fr[0] = Math.max(0, D - dtf); fr[1] = Math.max(0, 1 - D - dtf); dio[1] = 2 * dtf; fr[3] = 1; hard[0] = 1; }
    else if (mod === "bp") { fr[0] = fr[3] = Math.max(0, D - dtf); fr[1] = fr[2] = Math.max(0, 1 - D - dtf); dio[1] = dio[2] = 2 * dtf; hard[0] = hard[3] = 1; }
    else if (mod === "async") { fr[0] = D; fr[3] = 1; dio[1] = 1 - D; hard[0] = 1; }
    else { fr[1] = lsNo ? 1 : D; hard[1] = 1; }
    const st = (mod === "sm" || mod === "bp") && td < q.tdmin, tov = st ? q.tdmin - td : 0;
    const Ist = st ? Math.min(Ub * tov / Lloop, Ub / (2 * q.rdsV + 0.02)) : 0, Est = 0.5 * Ub * Ist * tov, Pst1 = Est * 2 * fs / 2;
    const VBR = 1.25 * f.vds, Eav = lsNo ? 0.5 * Lm * ipk * ipk * VBR / Math.max(1, VBR - Ub) : 0;
    let Vpk = lsNo ? VBR : Ub + Lloop * (mod === "ls" ? ipk : I + dI / 2) / q.tf + (mod === "ls" ? Vf : 0); const aval = Vpk > f.vds && !lsNo; if (aval) Vpk = VBR;
    const Rth = (DR_HS[P.hs] || DR_HS.small)[1], Pc = [0, 0, 0, 0], Ps = [0, 0, 0, 0], Pd = [0, 0, 0, 0], Pt = [0, 0, 0, 0], Tss = [25, 25, 25, 25];
    const Isw = mod === "ls" ? ipk : I;
    for (let k = 0; k < 4; k++) {
      Ps[k] = hard[k] * (0.5 * Ub * Isw * (q.tr + q.tf) * fs * (lsNo ? 0.5 : 1) + (mod === "ls" ? (sch ? Qrr : 0) : Qrr) * Ub * fs);
      Pd[k] = dio[k] * (sch ? 0 : Vf * I);
      if (st && ((mod === "sm" && k < 2) || mod === "bp")) Pd[k] += Pst1 * (mod === "bp" ? 1 : 1);
      if (lsNo && k === 1) Pd[k] += Eav * fs;
      let Tj = S.Tj[k];
      for (let it = 0; it < 3; it++) { const r = q.rdsV * (1 + 0.0075 * (Tj - 25)); Pc[k] = fr[k] * Irms2 * r; Pt[k] = Pc[k] + Ps[k] + Pd[k]; Tj = DR_MOT.Ta + Pt[k] * Rth; }
      Tss[k] = Tj;
    }
    const map = S.dir < 0 && mod !== "ls" ? [2, 3, 0, 1] : [0, 1, 2, 3], Tq = [0, 0, 0, 0], Pq = [0, 0, 0, 0];
    for (let k = 0; k < 4; k++) { Tq[map[k]] = Tss[k]; Pq[map[k]] = Pt[k]; }
    const Pdx = (sch ? Vf * I * (mod === "ls" ? 1 - D : dio.reduce((a, b) => a + b, 0)) : 0), Rsh = +P.rsh, Psh = Irms2 * Rsh;
    const nsw = mod === "bp" ? 4 : mod === "sm" ? 2 : 1, Pg = f.qg * q.d.v * fs * nsw;
    const Pfet = Pt.reduce((a, b) => a + b, 0), Ptot = Pfet + Pdx + Psh, Pm = Math.abs(S.vm * S.i), eta = Pm > 0.2 ? Pm / (Pm + Ptot) : NaN;
    const Imeas = 3.3 / (Rsh * 20), Dmax = q.d.v > 0 && P.drv === "boot" && mod !== "ls" ? 1 - 0.5e-6 * fs : 1;
    return { q, fs, D, dI, ipk: I + dI / 2, Irms: Math.sqrt(Irms2), Pc: Pc.reduce((a, b) => a + b, 0), Ps: Ps.reduce((a, b) => a + b, 0), Pd: Pd.reduce((a, b) => a + b, 0), Pdx, Psh, Pg, Ptot, Pq, Tq, Tmax: Math.max(...Tq),
      eta, st, tov, Ist, Vpk, aval, lsNo, Eav, Imeas, Dmax, mod, sch };
  }
  // орон зайн дундаж загвар: L·di/dt = V − R·i − k·ω, J·dω/dt = k·i − M_ач·sgn(ω) − b·ω
  function step(h, mis) {
    const q = R ? R.q : devq(), Ub = +P.u, D = clamp(+P.duty / 100, 0, 1), Lm = +P.lm * 1e-3, fs = q.fs, td = +P.dt * 1e-9, mod = modOf(), Rm = DR_MOT.R, k = DR_MOT.k;
    const E = k * S.w, sch = P.dio === "sch", Vf = sch ? 0.45 : q.f.vf, en = S.on && !S.fault && !mis && !q.hsFail;
    let V;
    if (!en) { if (Math.abs(S.i) > 1e-3) V = mod === "ls" ? (sch ? -0.45 : -Ub * 2) : -Math.sign(S.i) * (Ub + 2 * Vf); else { S.i = 0; V = E; } }
    else if (mod === "ls" && !sch) { const ipk = Math.max(0, Ub - E) * D / (Lm * fs); S.i = Math.min(ipk * D / 2, Math.max(0, (D * Ub - E) / Rm)); V = E + Rm * S.i; }
    else if (mod === "sm") { const s = Math.sign(S.i) || S.dir; V = S.dir * D * Ub - s * Ub * td * fs - S.i * 2 * q.rdsV; }
    else if (mod === "bp") { const s = Math.sign(S.i) || S.dir; V = S.dir * (2 * D - 1) * Ub - s * 2 * Ub * td * fs - S.i * 2 * q.rdsV; }
    else V = S.dir * (D * Ub - (1 - D) * Vf) - S.i * q.rdsV;
    if (!(en && mod === "ls" && !sch)) {
      const iN = S.i + (V - Rm * S.i - E) / Lm * h;
      const one = !en ? Math.sign(S.i) : (mod === "async" || mod === "ls") ? S.dir : 0;   // диод зөвхөн нэг чиглэлд гүйдэл дамжуулна
      S.i = one && iN * one < 0 ? 0 : iN; if (!en && Math.abs(S.i) < 1e-3) S.i = 0;
    }
    S.vm = fin(V); S.i = clamp(fin(S.i), -60, 60);
    const Tm = k * S.i, TL = +P.tl;
    if (Math.abs(S.w) < 0.3 && Math.abs(Tm) <= TL) S.w = 0; else S.w += (Tm - TL * Math.sign(S.w || Tm) - DR_MOT.b * S.w) / DR_MOT.J * h;
    S.w = clamp(fin(S.w), -2000, 2000);
  }
  function install(k) { if (!S || S.inst.has(k)) return; S.inst.add(k); X.note(`${DR_PARTS.find((p) => p[0] === k)[1]} суурилууллаа`); X.step(0); showParts(); recalc(); X.sync(); }
  function showParts() {
    for (const k of DR_KEYS) { PG[k].visible = S.inst.has(k); FP[k].visible = !S.inst.has(k); }
    const ls = P.topo === "ls"; dG.forEach((g) => (g.visible = P.dio === "sch" && !ls)); dLS.visible = ls && P.dio === "sch";
  }
  function recalc() { R = calc(); sDirty = true; liveUI(); }
  /* ---- осциллограмм (2 PWM үе) ---- */
  function drawScope() {
    const c = scope.c, W = scope.W, H = scope.H, x0 = 70, x1 = W - 20, Tp = 1 / R.fs, D = R.D, td = +P.dt * 1e-9, mod = R.mod, Ub = +P.u, q = R.q;
    c.fillStyle = "#020617"; c.fillRect(0, 0, W, H); c.strokeStyle = "#1e293b"; c.lineWidth = 1;
    for (let i = 0; i <= 10; i++) { const x = x0 + (x1 - x0) * i / 10; c.beginPath(); c.moveTo(x, 34); c.lineTo(x, H - 30); c.stroke(); }
    for (let j = 0; j <= 8; j++) { const y = 34 + (H - 64) * j / 8; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }
    const tw = 2 * Tp, X_ = (t) => x0 + t / tw * (x1 - x0), sl = Math.max(tw * 0.004, 0);
    const en = S.on && !S.fault && !missing().length && !q.hsFail;
    txt(c, `${nf(R.fs / 1e3, 1)} кГц · D ${nf(D * 100, 0)} % · ${nf(tw * 1e6 / 10, 1)} мкс/дел` + (en ? "" : " · PWM идэвхгүй"), x0, 18, { f: F(18, 800), c: "#e2e8f0" });
    const sq = (on0, on1, yb, h, col, lab) => { // хоёр үеийн тэгш өнцөгт импульс [on0, on1] (үеийн хувиар, мкс)
      const pts = []; for (let p = 0; p < 2; p++) { const b = p * Tp, a0 = b + on0, a1 = b + on1; if (p === 0) pts.push([x0, yb]);
        if (on1 > on0 && en) { pts.push([X_(a0), yb], [X_(a0 + sl), yb - h], [X_(a1), yb - h], [X_(a1 + sl), yb]); } }
      pts.push([x1, yb]); poly(c, pts, col, 2.5); txt(c, lab, 6, yb - h / 2, { f: F(17, 800), c: col });
    };
    const ls = mod === "ls", y1 = 150, y2 = 270, y3 = 430, y4 = 580, hG = 80;
    if (!ls) { sq(mod === "async" ? 0 : td, D * Tp, y1, hG, "#facc15", "CH1"); if (mod === "async") sq(0, 0, y2, hG, "#22d3ee", "CH2"); else sq(D * Tp + td, Tp, y2, hG, "#22d3ee", "CH2"); }
    else { sq(0, D * Tp, y1, hG, "#facc15", "CH1"); txt(c, "CH2 —", 6, y2 - 40, { f: F(17, 800), c: "#22d3ee" }); }
    if (R.st && en) { for (let p = 0; p < 2; p++) for (const tt of [p * Tp + td, p * Tp + D * Tp + td]) { c.fillStyle = "rgba(239,68,68,0.35)"; c.fillRect(X_(tt - R.tov) - 2, 40, Math.max(4, X_(R.tov) - x0), y2 - 30); } }
    // CH3 — гаралтын хүчдэл (A цэг) эсвэл түлхүүрийн V_DS
    const vs = [5, 10, 20, 50].find((v) => Ub / v <= 2.6) || 50, k3 = 50 / vs, p3 = [];
    for (let p = 0; p < 2 && en; p++) {
      const b = p * Tp;
      if (ls) { const vOff = R.lsNo ? Ub - DR_MOT.k * Math.abs(S.w) : Ub + 0.45, tav = R.lsNo ? Math.min(Tp * 0.2, (+P.lm * 1e-3) * R.ipk / Math.max(1, R.Vpk - Ub)) : 0;
        p3.push([X_(b), y3], [X_(b + D * Tp), y3], [X_(b + D * Tp + sl), y3 - R.Vpk * k3 * (R.lsNo ? 1 : 0) - (R.lsNo ? 0 : vOff * k3)]);
        if (R.lsNo) p3.push([X_(b + D * Tp + tav + sl), y3 - R.Vpk * k3], [X_(b + D * Tp + tav + 2 * sl), y3 - vOff * k3]);
        p3.push([X_(b + Tp), y3 - vOff * k3]); }
      else { const vf = (R.sch ? 0.45 : q.f.vf) * k3, a = mod === "async" ? 0 : td;
        p3.push([X_(b), y3 + vf], [X_(b + a), y3 + vf], [X_(b + a + sl), y3 - Ub * k3 - (R.aval ? 10 : 0)], [X_(b + a + 2 * sl), y3 - Ub * k3], [X_(b + D * Tp), y3 - Ub * k3],
          [X_(b + D * Tp + sl), y3 + vf + (R.Vpk - Ub) * k3 * 0.4], [X_(b + D * Tp + 2 * sl), y3 + vf], [X_(b + D * Tp + (mod === "async" ? Tp : td)), y3 + (mod === "async" ? vf : 0)], [X_(b + Tp), y3]); }
    }
    if (!p3.length) p3.push([x0, y3], [x1, y3]); poly(c, p3, "#f472b6", 2.5); txt(c, "CH3", 6, y3 - 30, { f: F(17, 800), c: "#f472b6" });
    txt(c, ls ? `V_DS ${vs} В/дел` + (R.lsNo ? ` · лавин ${nf(R.Vpk, 0)} В` : "") : `V_A ${vs} В/дел · оргил ${nf(R.Vpk, 0)} В`, x1 - 6, y3 - 92, { a: "right", f: F(17, 700), c: "#f472b6" });
    // CH4 — моторын гүйдэл
    const Ia = Math.abs(S.i), is_ = [0.5, 1, 2, 5, 10, 20].find((v) => (R.ipk + 0.01) / v <= 2.4) || 20, k4 = 50 / is_, p4 = [];
    for (let p = 0; p < 2; p++) { const b = p * Tp; if (R.lsNo && en) p4.push([X_(b), y4], [X_(b + D * Tp), y4 - R.ipk * k4], [X_(b + D * Tp + sl * 2), y4]);
      else { const lo = Math.max(0, Ia - R.dI / 2), hi = Ia + R.dI / 2, on = mod === "bp" ? D : D; p4.push([X_(b), y4 - lo * k4], [X_(b + on * Tp), y4 - hi * k4]); } }
    p4.push([x1, y4 - (R.lsNo ? 0 : Math.max(0, Ia - R.dI / 2)) * k4]); poly(c, p4, "#4ade80", 2.5); txt(c, "CH4", 6, y4 - 30, { f: F(17, 800), c: "#4ade80" });
    txt(c, `i ${is_} А/дел · Δi ${nf(R.dI, 2)} А`, x1 - 6, y4 - 80, { a: "right", f: F(17, 700), c: "#4ade80" });
    if (R.st && en) txt(c, `SHOOT-THROUGH: t_ov ${nf(R.tov * 1e9, 0)} нс, I_оргил ≈ ${nf(R.Ist, 0)} А`, x0 + 6, y2 + 40, { f: F(20, 800), c: "#f87171" });
    if (S.fault) txt(c, "ГЭМТЭЛ: " + S.fault, x0 + 6, H - 14, { f: F(19, 800), c: "#f87171" });
    scope.up();
  }
  function liveUI() {
    if (!R) return;
    uiMount(X, `<div style="display:grid;gap:4px;font-size:12.5px;line-height:1.45"><b>Хөтлөгчийн төлөв</b><div data-m></div><div data-c style="display:grid;gap:2px"></div></div>`, () => (uiK = {}), ust);
    const set = (q, h) => { const el = ust.box && ust.box.querySelector(q); if (el && uiK[q] !== h) { uiK[q] = h; el.innerHTML = h; } };
    const ms = missing(), q = R.q;
    set("[data-m]", (ms.length ? `<b style="color:#b45309">Угсраагүй:</b> ${esc(ms.join(", "))}` : "Угсралт бүрэн ✅") + (q.hsFail ? `<br><b style="color:#b91c1c">MCU-ийн пин дээд N-MOSFET-ийг нээж чадахгүй (V_G > U + V_th хэрэгтэй)</b>` : "") + (S.fault ? `<br><b style="color:#b91c1c">Гэмтэл: ${esc(S.fault)}</b>` : ""));
    set("[data-c]", [`t_r / t_f = ${nf(q.tr * 1e9, 0)} / ${nf(q.tf * 1e9, 0)} нс · R_DS(V_GS) = ${nf(q.rdsV * 1e3, 1)} мОм`, `Шаардлагатай үхмэл хугацаа t_dt,min = ${nf(q.tdmin * 1e9, 0)} нс (тавьсан ${P.dt} нс)`,
      `P_дамж ${nf(R.Pc, 2)} · P_сэлг ${nf(R.Ps, 2)} · P_диод/ST ${nf(R.Pd + R.Pdx, 2)} · P_ш ${nf(R.Psh, 2)} Вт`, `T_j: ${S.Tj.map((t, i) => `Q${i + 1} ${nf(t, 0)}`).join(" · ")} °C`].map((s) => `<div>${esc(s)}</div>`).join(""));
  }
  function screens() { const s = [`${nf(+P.u, 1)} В  ${nf(Math.abs(S.i) * Math.abs(S.vm) / Math.max(1, +P.u), 2)} А`, S.on ? "ГАРАЛТ ON" : "ГАРАЛТ OFF"]; const k = s.join("|"); if (k !== cm) { cm = k; sup.scr.set(s); } }
  function evaluate() {
    const ms = missing(), run = S.on && Math.abs(S.i) > 0.3 && !S.fault, f = R.q.f, rel = R.dI / Math.max(0.5, Math.abs(S.i));
    const chk = [[!ms.length, "Угсралт бүрэн", ms.length ? ms.join(", ") : "бүгд"], [run && +P.tl >= 0.5, "Ачаалалтай ажиллаж байна (M_ач ≥ 0.5 Н·м, I ≈ 10 А)", `${nf(+P.tl, 2)} Н·м, ${nf(Math.abs(S.i), 2)} А`],
      [!R.q.hsFail && R.q.d.v >= f.vgsr, "Хөтлөгч: дээд түлхүүрт тохирох, V_drv ≥ V_GS(ном)", `${R.q.d.v} / ${f.vgsr} В`], [!R.st, "Shoot-through байхгүй (t_dt ≥ t_dt,min)", `${P.dt} / ${nf(R.q.tdmin * 1e9, 0)} нс`],
      [R.mod === "ls" || +P.dt * 1e-9 <= R.q.tdmin + 300e-9, "Үхмэл хугацаа хэт их биш (≤ t_dt,min + 300 нс)", `${P.dt} нс`], [R.Vpk <= 0.8 * f.vds, "V_DS оргил ≤ 0.8·V_DS(max)", `${nf(R.Vpk, 0)} / ${nf(0.8 * f.vds, 0)} В`],
      [Math.max(...S.Tj) <= 110, "T_j(max) ≤ 110 °C", `${nf(Math.max(...S.Tj), 0)} °C`], [rel <= 0.3, "Гүйдлийн долгион Δi/I ≤ 30 %", `${nf(rel * 100, 0)} %`], [R.fs >= 18e3, "f ≥ 18 кГц (сонсогдохгүй)", `${nf(R.fs / 1e3, 0)} кГц`],
      [R.eta >= 0.95, "Хөтлөгчийн η ≥ 95 %", `${nf(R.eta * 100, 1)} %`], [R.Imeas >= 1.5 * R.ipk && R.Psh <= 1.5, "Шунт: муж ≥ 1.5·I_оргил, P_ш ≤ 1.5 Вт (2 Вт-ын 75 %)", `${nf(R.Imeas, 1)} А · ${nf(R.Psh, 2)} Вт`],
      [R.D <= R.Dmax, "Bootstrap: D ≤ D_max (конденсатор цэнэглэгдэнэ)", `${nf(R.D * 100, 0)} / ${nf(R.Dmax * 100, 1)} %`]];
    const sc = chk.filter((c) => c[0]).length; X.step(4); if (sc === chk.length) X.step(5);
    X.result(`<b>${sc === chk.length ? "Хөтлөгч бүх шалгуурыг давлаа" : `Хөтлөгч ${sc}/${chk.length} шалгуур давсан`}.</b> ` + chk.map(([ok, n, v]) => `${okc(ok)} ${esc(n)}: <b>${esc(v)}</b>`).join("; ") + ".");
    return sc;
  }
  function sweep() {
    const I = Math.max(Math.abs(S.i), +P.tl / DR_MOT.k, 0.5), fl = [1, 2, 3, 5, 7, 10, 15, 20, 30, 40, 50, 70, 100], a = [], b = [], c = [], d = [];
    for (const f of fl) { const r = calc(f * 1e3, I); a.push([f, +r.Pc.toFixed(3)]); b.push([f, +(r.Ps + r.Pd + r.Pdx).toFixed(3)]); c.push([f, +r.Ptot.toFixed(3)]); d.push([f, +r.dI.toFixed(3)]); }
    X.chartCfg({ x: "PWM давтамж f, кГц", y: "P, Вт · Δi, А", xr: null, yr: null, lines: [], series: [{ n: "P_дамж (I²R)", c: "#2563eb" }, { n: "P_сэлг + диод + ST", c: "#e11d48" }, { n: "P_нийт", c: "#0f172a" }, { n: "Δi, А", c: "#16a34a" }] });
    X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); X.plotSet(3, d); cm = "f"; X.step(3);
    const best = c.reduce((m, p, i) => (p[1] < m[1] && d[i][1] / I <= 0.3 ? p : m), [0, 1e9]);
    X.note(best[0] ? `Δi/I ≤ 30 % нөхцөлд хамгийн бага алдагдал ≈ ${best[0]} кГц (${nf(best[1], 2)} Вт)` : "Δi/I ≤ 30 % хангах давтамж алга — L_a эсвэл f-ийг өсгө");
  }
  function tChart() { if (cm === "t") return; cm = "t"; X.chartCfg({ x: "t, с", y: "I, А · n, 1000 эрг/мин", xr: null, yr: null, lines: [], series: [{ n: "Моторын гүйдэл I", c: "#16a34a" }, { n: "Хурд n ÷ 1000", c: "#2563eb" }, { n: "T_j max ÷ 10, °C", c: "#dc2626" }] }); }
  const I = {
    title: "Актуаторын хөтлөгч: H-гүүр, MOSFET, буцах диод, хаалганы хөтлөгч, үхмэл хугацаа — PWM, сэлгэлтийн алдагдал, халалт",
    goal: "Тогтмол гүйдлийн моторын <b>H-гүүр</b> (эсвэл нэг түлхүүрт) хөтлөгчийг самбар дээр <b>угсарч</b>, MOSFET, <b>хаалганы хөтлөгч</b>, <b>буцах диод</b>, радиатор, шунтыг сонгоно. PWM-ийн <b>давтамж ба дүүргэлт</b>, <b>үхмэл хугацаа</b>, хаалганы резисторыг тааруулж осциллограф дээр V_GS, гаралтын хүчдэл, гүйдлийн долгион Δi-г харна; <b>shoot-through</b>, <b>диодгүй унтраалтын лавин хүчдэл</b>, MCU-ийн пинээр шууд удирдахын алдааг үзнэ. <b>P_дамж, P_сэлг, T_j</b>, η-г тооцож ≈ 10 А ачаалалд 12 шалгуурыг давуулна.",
    kit: ["Хэлхээний самбар (4 × TO-220 байр, радиатор)", "N-MOSFET 40/60/100 В (сургалтын каталог)", "Bootstrap хагас гүүрийн хөтлөгч IC, оптрон тусгаарлагч", "Шоттки диод, буфер конденсатор 470 мкФ", "Гүйдлийн шунт 5/10/50 мОм + ×20 өсгөгч", "Тогтмол гүйдлийн мотор 24 В, соронзон тоормос", "4 сувагт осциллограф, лабораторийн тэжээл 0–48 В"],
    theory: "<p><b>Моторын загвар</b>: U_a = R_a·i + L_a·di/dt + k·ω, J·dω/dt = k·i − M_ач. <b>Тэмдэг–хэмжээ</b> PWM: Ū = D·U, гүйдлийн долгион Δi = U·D(1 − D)/(L_a·f); <b>хоёр туйлт</b>: Ū = (2D − 1)·U, Δi = 2U·D(1 − D)/(L_a·f) — хоёр дахин их. Асинхрон горимд чөлөөт гүйдэл диодоор урсаж, бага гүйдэлд тасалдсан горим (DCM) үүснэ.</p>" +
      "<p><b>Алдагдал</b>: P_дамж = I_RMS²·R_DS(on)(T_j), R_DS(T) ≈ R₂₅·(1 + 0.0075·(T − 25)); I_RMS² = I² + Δi²/12. P_сэлг = ½·U·I·(t_r + t_f)·f + Q_rr·U·f (хатуу сэлгэлт). t_r ≈ Q_sw·R_G/(V_drv − V_pl), t_f ≈ Q_sw·R_G/V_pl — R_G өсөхөд сэлгэлт удааширна. Хаалганы хөтлөлт P_G = Q_g·V_drv·f. <b>T_j = T_a + P·R_θJA</b> (T_j ≤ 150…175 °C; шалгуур 110 °C — сургалтын нөөц).</p>" +
      "<p><b>Үхмэл хугацаа</b>: нэг хөлийн дээд ба доод түлхүүр зэрэг нээгдвэл тэжээл богино холбогдоно (<b>shoot-through</b>): t_dt,min = t_d(off) + t_f − t_d(on) + Δt_хөтлөгч. Оптрон хөтлөгчийн тархалтын зөрүү (≈ 250 нс) bootstrap IC-ээс (≈ 20 нс) их тул илүү үхмэл хугацаа шаардана. Хэт их үхмэл хугацаа диодын дамжуулалт (V_f·I·2t_dt·f) ба гаралтын хүчдэлийн алдааг (ΔU ≈ U·t_dt·f) өсгөнө.</p>" +
      "<p><b>Индукцийн унтраалт</b>: V_оргил ≈ U + L_гогц·I/t_f; буфер конденсаторгүй бол утасны L ≈ 250 нГн. Нэг түлхүүрт хэлхээнд моторт зэрэгцээ <b>буцах диод</b>гүй бол L_a-ийн энерги ½·L·I² бүхэлдээ MOSFET-ийн лавинд (V_(BR)DSS) шингэнэ — E_AR-аас хэтэрвэл эвдэрнэ. MOSFET-ийн дотоод диод моторт зэрэгцээ биш тул энд тус болохгүй. <b>MCU-ийн 3.3 В пин</b> стандарт MOSFET-ийг бүрэн нээхгүй (R_DS өснө, I_g ≈ 20 мА → удаан сэлгэлт), дээд N-MOSFET-ийг огт нээж чадахгүй (bootstrap эсвэл тусгаарлагдсан тэжээл хэрэгтэй). Bootstrap: D_max ≈ 1 − t_цэнэг·f.</p>",
    safety: "Самбар дээр ажиллахдаа тэжээлийг салгаж, буфер конденсаторын хүчдэлийг (> 60 В-д заавал) цэнэггүйжүүлж шалгана. Shoot-through болон лавинд MOSFET хагарч хэлтэрхий үсэрч болзошгүй — хамгаалалтын шил зүү, лабораторийн тэжээлийн гүйдлийн хязгаарыг (CC) тавь. Радиатор ба TO-220-ийн таб 100 °C хүрдэг — хүрэхгүй. Осциллографын «газар» хавчаарыг зөвхөн хэлхээний GND-д залгана (дээд түлхүүрийн эх рүү залгавал богино холболт); тусгаарлагдаагүй хэмжилтэд дифференциал пробоор хэмжинэ.",
    steps: ["Самбарт эд ангийг байрлуулж холбоно (байр дээр дарах эсвэл «Дараагийн эд анги»)", "Хөтлөгч, MOSFET, диод, радиатор, шунтыг сонгож тэжээл/PWM-ийг асаана", "Осциллограф дээр V_GS, гаралтын хүчдэл, Δi-г харж үхмэл хугацааг тааруулна (shoot-through-ийг илрүүл)", "f-ийн шинжилгээгээр P_дамж ↔ P_сэлг ↔ Δi-ийн оновчлолыг олно", "Ачаалал дор T_j, V_DS оргил, η-г шалгаж «Үнэлэх»", "Бүх шалгуурыг давуулж, нэг түлхүүрт диодгүй хэлхээний лавиныг харьцуулна"],
    params: [
      { k: "topo", n: "Топологи", opts: [["h", "H-гүүр (4 MOSFET), хоёр чиглэл"], ["ls", "Нэг түлхүүр (доод MOSFET), нэг чиглэл"]], v: "h" },
      { k: "mod", n: "PWM схем (H-гүүр)", opts: [["sm", "Тэмдэг–хэмжээ, синхрон (комплемент)"], ["bp", "Хоёр туйлт (bipolar)"], ["async", "Тэмдэг–хэмжээ, асинхрон (диодоор)"]], v: "sm" },
      { k: "fet", n: "MOSFET", opts: Object.entries(DR_FET).map(([k, f]) => [k, f.n]), v: "f60" },
      { k: "drv", n: "Хаалганы хөтлөгч", opts: Object.entries(DR_DRV).map(([k, d]) => [k, d.n]), v: "boot" },
      { k: "dio", n: "Буцах диод", opts: [["body", "Гадна диодгүй (зөвхөн MOSFET-ийн дотоод)"], ["sch", "Гадна Шоттки диод"]], v: "sch" },
      { k: "hs", n: "Хөргөлт", opts: Object.entries(DR_HS).map(([k, h]) => [k, h[0]]), v: "small" },
      { k: "rsh", n: "Шунт R_ш", opts: [[0.005, "5 мОм"], [0.01, "10 мОм"], [0.05, "50 мОм"]], v: 0.01 },
      { k: "u", n: "Тэжээлийн хүчдэл U", u: "В", min: 12, max: 48, step: 1, v: 24 },
      { k: "fsw", n: "PWM давтамж f", u: "кГц", min: 1, max: 100, step: 1, v: 5 },
      { k: "duty", n: "Дүүргэлт D", u: "%", min: 0, max: 100, step: 1, v: 60 },
      { k: "dt", n: "Үхмэл хугацаа t_dt", u: "нс", min: 0, max: 2000, step: 10, v: 50 },
      { k: "rg", n: "Хаалганы резистор R_G", u: "Ом", min: 1, max: 100, step: 1, v: 10 },
      { k: "lm", n: "Моторын индукц L_a", u: "мГн", min: 0.2, max: 5, step: 0.1, v: 1.2 },
      { k: "tl", n: "Тоормосны ачаалал M_ач", u: "Н·м", min: 0, max: 0.8, step: 0.01, v: 0.15 },
    ],
    actions: [{ k: "pwr", n: "Тэжээл / PWM асаах–унтраах", icon: "play", pri: true }, { k: "dir", n: "Чиглэл солих", icon: "reset" }, { k: "part", n: "Дараагийн эд анги суулгах", icon: "plus" }, { k: "all", n: "Бүгдийг угсрах", icon: "check" },
      { k: "meas", n: "Хэмжих → хүснэгт", icon: "rec" }, { k: "sweep", n: "f-ийн шинжилгээ", icon: "chart" }, { k: "eval", n: "Үнэлэх", icon: "check" }, { k: "fix", n: "Гэмтлийг засах (MOSFET солих)", icon: "reset" }],
    chart: { x: "t, с", y: "I, А · n, 1000 эрг/мин", type: "line", series: [{ n: "Моторын гүйдэл I", c: "#16a34a" }, { n: "Хурд n ÷ 1000", c: "#2563eb" }, { n: "T_j max ÷ 10, °C", c: "#dc2626" }] },
    cols: ["Схем", "f, кГц", "D, %", "t_dt, нс", "I, А", "Δi, А", "P_дамж, Вт", "P_сэлг, Вт", "P_диод+ST, Вт", "T_j max, °C", "V_DS оргил, В", "η, %"],
    view: { pos: [0.6, 8.4, 11.6], target: [0.4, 0.5, 0] },
    reset() { S = { on: false, dir: 1, i: 0, w: 0, vm: 0, th: 0, t: 0, inst: new Set(), fault: "", Tj: [25, 25, 25, 25] }; cm = "x"; tChart(); X.plotClear(); X.result(null); uiK = {}; showParts(); recalc(); drawScope(); screens(); X.act("pwr", { on: false }); },
    onParam(k) {
      if (k === "topo" || k === "dio") showParts();
      if (k === "topo" && P.topo === "ls") S.dir = 1;                          // нэг түлхүүрт хэлхээ зөвхөн урагш
      if (k === "drv" && P.drv === "gpio" && P.topo !== "ls") X.note("MCU-ийн 3.3 В пин дээд N-MOSFET-ийг нээж чадахгүй — нэг түлхүүрт топологид л турш", true);
      if (k === "dt") X.step(2); if (k === "fsw") X.step(3);
      recalc();
    },
    onAction(k) {
      if (k === "pwr") { const ms = missing(); if (!S.on && ms.length) { X.note("Угсралт дутуу: " + ms.join(", "), true); return; } S.on = !S.on; X.act("pwr", { on: S.on }); if (S.on) { X.step(1); tChart(); } }
      else if (k === "dir") { if (P.topo === "ls") { X.note("Нэг түлхүүрт хэлхээ зөвхөн нэг чиглэлд эргэнэ", true); return; } S.dir = -S.dir; X.note(S.dir > 0 ? "Чиглэл: урагш (Q1–Q4)" : "Чиглэл: ухрах (Q3–Q2) — эргэлт буурах үед гүйдэл тэжээл рүү буцна (сэргээх тоормос)"); }
      else if (k === "part") { const nx = DR_KEYS.find((q) => !S.inst.has(q)); if (nx) install(nx); else X.note("Бүх эд анги суусан"); }
      else if (k === "all") { DR_KEYS.forEach((q) => S.inst.add(q)); X.step(0); showParts(); recalc(); X.note("Самбар бүрэн угсрагдлаа"); }
      else if (k === "meas") { if (!R) return; X.row([R.mod === "ls" ? "1 түлхүүр" + (R.sch ? "+D" : ", D-гүй") : { sm: "тэмдэг–хэм.", bp: "хоёр туйлт", async: "асинхрон" }[R.mod], +(R.fs / 1e3).toFixed(1), +P.duty, +P.dt, +Math.abs(S.i).toFixed(2), +R.dI.toFixed(3), +R.Pc.toFixed(3), +R.Ps.toFixed(3), +(R.Pd + R.Pdx).toFixed(3), Math.round(Math.max(...S.Tj)), Math.round(R.Vpk), Number.isFinite(R.eta) ? +(R.eta * 100).toFixed(1) : "—"]); X.step(2); }
      else if (k === "sweep") sweep();
      else if (k === "eval") evaluate();
      else if (k === "fix") { S.fault = ""; S.Tj = [25, 25, 25, 25]; S.on = false; X.act("pwr", { on: false }); X.note("Гэмтсэн MOSFET-ийг сольж, хөргөв. Шалтгааныг засаад дахин асаа."); recalc(); }
      sDirty = true; X.sync();
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt); const n = Math.ceil(dt / 1e-4), h = dt / n, mis = missing().length > 0; for (let j = 0; j < n; j++) step(h, mis);
      S.t += dt; vis += dt;
      if (g10(dt)) { R = calc(); const a = 1 - Math.exp(-0.1 / 2.5); for (let k = 0; k < 4; k++) S.Tj[k] = fin(S.Tj[k] + (R.Tq[k] - S.Tj[k]) * a, 25);
        if (!S.fault) { const tm = Math.max(...S.Tj); if (tm > 175) S.fault = `T_j = ${nf(tm, 0)} °C > 175 °C — MOSFET хэт халж эвдэрлээ`;
          else if (S.on && R.lsNo && R.Eav > R.q.f.ear && Math.abs(S.i) > 0.05) S.fault = `Давтагдах лавин E = ${nf(R.Eav * 1e3, 1)} мЖ > E_AR ${nf(R.q.f.ear * 1e3, 0)} мЖ — диодгүй унтраалт`;
          else if (S.on && R.st && R.Ist > 60) S.fault = `Shoot-through I ≈ ${nf(R.Ist, 0)} А — хөл богино холбогдлоо`;
          if (S.fault) { S.on = false; X.act("pwr", { on: false }); X.note(S.fault, true); } }
        for (let k = 0; k < 4; k++) { const z = clamp((S.Tj[k] - 35) / 120, 0, 1); qM[k].color.copy(c0).lerp(c1, z); qM[k].emissiveIntensity = z * z * 0.9; }
        liveUI(); }
      S.th += S.w * dt * 0.05; shaft.rotation.x = S.th % TAU;
      // гүйдлийн бөөмс (удаашруулсан PWM: 0.8 Гц)
      ph = (ph + dt * 0.8) % 1; const mod = modOf(), en = S.on && !S.fault && !missing().length && !(R && R.q.hsFail), Ia = Math.abs(S.i), d = S.dir;
      const onP = ph < (mod === "bp" ? Math.max(+P.duty / 100, 0.5) : +P.duty / 100);
      const pa = mod === "ls" ? (onP ? PA["lsOn1"] : PA["lsFw1"]) : onP ? PA["on" + d] : mod === "bp" ? PA["bp" + d] : PA["fw" + d];
      cur.p.visible = Ia > 0.05; if (cur.p.visible) { const sp = (0.4 + Math.min(Ia, 10) * 0.25) * dt / pa.L; for (let i = 0; i < NPt; i++) { U[i] = (U[i] + sp) % 1; pAt(pa, U[i], cur.a, i * 3); } cur.up(); }
      stp.p.visible = !!(en && R && R.st); if (stp.p.visible) { const pst = PA.st1; for (let i = 0; i < 30; i++) pAt(pst, (i / 30 + vis * 0.9) % 1, stp.a, i * 3); stp.up(); }
      if (g5(dt)) { screens(); if (sDirty || S.on) { sDirty = false; drawScope(); } }
      if (g4(dt) && cm === "t" && (S.on || Math.abs(S.w) > 0.5)) { X.plot(0, +S.t.toFixed(2), +S.i.toFixed(3)); X.plot(1, +S.t.toFixed(2), +(S.w * 60 / TAU / 1000).toFixed(3)); X.plot(2, +S.t.toFixed(2), +(Math.max(...S.Tj) / 10).toFixed(2)); }
    },
    read() {
      if (!S || !R) return [];
      return [["Моторын гүйдэл I", nf(S.i, 2), "А"], ["Хурд n", nf(S.w * 60 / TAU, 0), "эрг/мин"], ["Дундаж хүчдэл Ū", nf(S.vm, 2), "В"], ["Долгион Δi", nf(R.dI, 3), "А"], ["t_r / t_f", `${nf(R.q.tr * 1e9, 0)} / ${nf(R.q.tf * 1e9, 0)}`, "нс"],
        ["t_dt,min", nf(R.q.tdmin * 1e9, 0), "нс"], ["P_дамж / P_сэлг", `${nf(R.Pc, 2)} / ${nf(R.Ps, 2)}`, "Вт"], ["P_нийт хөтлөгч", nf(R.Ptot, 2), "Вт"], ["T_j max", nf(Math.max(...S.Tj), 0), "°C"], ["V_DS оргил", nf(R.Vpk, 0), "В"],
        ["Шунтын гаралт ×20", nf(Math.abs(S.i) * +P.rsh * 20, 3), "В"], ["η хөтлөгч", Number.isFinite(R.eta) ? nf(R.eta * 100, 1) : "—", "%"]];
    },
    busy: () => !!S && (S.on || Math.abs(S.w) > 0.5),
    snap: () => S && ({ on: S.on, dir: S.dir, i: S.i, w: S.w, inst: [...S.inst], fault: S.fault, Tj: S.Tj }),
    load(s) {
      if (!s || !S) return; S.on = !!s.on; S.dir = +s.dir < 0 && P.topo !== "ls" ? -1 : 1; S.i = num(s.i, -60, 60, 0); S.w = num(s.w, -2000, 2000, 0);
      S.inst = new Set(Array.isArray(s.inst) ? s.inst.slice(0, 12).filter((k) => DR_KEYS.includes(k)) : []); S.fault = String(s.fault || "").slice(0, 160);
      if (Array.isArray(s.Tj)) S.Tj = [0, 1, 2, 3].map((k) => num(s.Tj[k], 0, 400, 25)); X.act("pwr", { on: S.on }); showParts(); recalc();
    },
    dispose() {},
  };
  return I;
};

/* ======================= mcu — регистрийн түвшний захын төхөөрөмж, тасалдал, мини-интерпретатор, протокол ======================= */
// блок (заавар): n — нэр, c — CPU мөчлөг (0 — хугацааг тусад нь тооцно)
const MC_OPS = {
  ADC: { n: "ADC хөрвүүлэлт эхлүүлж EOC хүлээх → r", c: 0 }, PWM: { n: "TIM2.CCR1 ← r·(ARR+1)/4096", c: 12 }, BTN: { n: "b ← GPIOA.IDR0 (товч, түүхий)", c: 4 },
  DEB: { n: "b ← debounce (N дараалсан ижил дээж)", c: 18 }, EDGE: { n: "b↑ бол c++ ба LED2 ⇄ (ирмэг илрүүлэх)", c: 10 }, CNT: { n: "c++ (нөхцөлгүй тоолох)", c: 3 },
  LED: { n: "LED1 ⇄ (GPIOB.ODR ^= 1)", c: 6 }, DLY: { n: "Хүлээх d мс (for-давталт, блоклох)", c: 0 }, TX: { n: "USART1: 8 байт, TXE хүлээх (блоклох)", c: 0 },
  TXD: { n: "USART1: 8 байт DMA-гаар (блоклохгүй)", c: 40 }, ENC: { n: "v ← ΔTIM3.CNT / Δt (энкодерын хурд)", c: 30 }, FLAG: { n: "f ← 1 (үндсэн давталтад туг)", c: 3 },
  IFF: { n: "f = 0 бол давталтын эхэнд, эс бөгөөс f ← 0", c: 4 }, WFI: { n: "WFI — тасалдал хүртэл унтах", c: 0 },
};
const MC_SEC = { main: "main() — while(1)", tick: "TIM6_IRQHandler (тик)", exti: "EXTI0_IRQHandler (товч)" }, MC_SK = Object.keys(MC_SEC);
const MC_PRE = {
  block: { n: "1. Блоклох супер-давталт (DLY + USART шууд)", main: ["BTN", "EDGE", "ADC", "PWM", "TX", "DLY", "LED"], tick: [], exti: [] },
  exti: { n: "2. EXTI тасалдал шууд (debounce-гүй)", main: ["ADC", "PWM", "WFI"], tick: [], exti: ["CNT", "LED"] },
  sm: { n: "3. Тик + debounce + туг (блоклохгүй)", main: ["WFI", "IFF", "ADC", "PWM", "TXD", "ENC"], tick: ["DEB", "EDGE", "FLAG"], exti: [] },
  heavy: { n: "4. ISR дотор хүнд ажил (тикт ADC + USART)", main: ["LED", "DLY"], tick: ["DEB", "EDGE", "ADC", "PWM", "TX"], exti: [] },
};
const MC_SMP = [1.5, 7.5, 13.5, 28.5, 41.5, 55.5, 71.5, 239.5], MC_PPR = 500, MC_VCH1 = 0.76, MC_CADC = 8e-12, MC_RADC = 1000;
const hx = (v, n = 2) => "0x" + (v >>> 0).toString(16).toUpperCase().padStart(n, "0");

M.mcu = (X) => {
  const P = X.p, ust = { box: null }, g5 = gate(5), g10 = gate(10), g2 = gate(2);
  let S = null, PRG = { main: [], tick: [], exti: [] }, uiK = {}, regK = "", rnd = rng(1), seed = newSeed(), preN = "";
  X.add(X.box(15.4, 0.04, 6.6, "#334155", { r: 0.9 }), 0, 0, 0);
  const BD = new T.Group(); BD.position.set(-2.6, 0.32, 0.9); X.g.add(BD);
  [[-2.8, -1.6], [2.8, -1.6], [-2.8, 1.6], [2.8, 1.6]].forEach(([x, z]) => BD.add(at(X.cyl(0.09, 0.09, 0.3, "#cbd5e1", { m: 0.6 }), x, -0.3, z)));
  BD.add(X.box(6.2, 0.08, 3.8, "#1e3a8a", { r: 0.55 }));
  BD.add(at(X.box(1.15, 0.03, 1.15, "#9ca3af", { m: 0.8, r: 0.3 }), 0, 0.08, -0.3)); const chip = at(X.box(0.95, 0.1, 0.95, "#111827", { r: 0.45 }), 0, 0.1, -0.3); BD.add(chip);
  { const t = X.text("Cortex-M3 72 МГц", { w: 0.85, size: 40, color: "#cbd5e1" }); t.rotation.x = -Math.PI / 2; t.position.set(0, 0.205, -0.3); BD.add(t); }
  X.tag(chip, "32 бит микроконтроллер: TIM2 (PWM), TIM3 (энкодер), TIM6 (тик), ADC1 12 бит, USART1, I²C1, SPI1, EXTI, NVIC");
  const ledC = ["#22c55e", "#ef4444", "#f59e0b", "#3b82f6"], ledM = ledC.map((c) => own(X, c, { e: c, ei: 0, r: 0.3 }));
  ledM.forEach((m, i) => { const l = X.sphere(0.11, m, { seg: 14 }); l.position.set(-2.4 + i * 0.5, 0.14, 1.35); BD.add(l); X.tag(l, ["LED1 (PB0) — ⇄ заавар", "LED2 (PB1) — ирмэг тоолох", "LED3 (PA6) — TIM2 CH1 PWM", "LED4 — CPU ачаалал"][i]); });
  const btn = new T.Group(); btn.position.set(1.4, 0.08, 1.2); BD.add(btn); btn.add(X.box(0.5, 0.18, 0.5, "#111827")); const cap = at(X.cyl(0.16, 0.16, 0.12, "#dc2626"), 0, 0.18, 0); btn.add(cap);
  X.tag(btn, "Товч S1 → PA0 (дотоод pull-up, дарахад 0) — дарж туршина", () => { if (S) { pressAt(S.t, 90); X.note("S1 дарав (90 мс)"); } });
  const rbt = new T.Group(); rbt.position.set(2.3, 0.08, 1.2); BD.add(rbt); rbt.add(X.box(0.5, 0.18, 0.5, "#111827")); rbt.add(at(X.cyl(0.16, 0.16, 0.12, "#f8fafc"), 0, 0.18, 0));
  X.tag(rbt, "RESET товч — MCU-г дахин эхлүүлнэ", () => { mcuReset(); X.note("MCU reset"); });
  const pot = new T.Group(); pot.position.set(-2.2, 0.08, -1.2); BD.add(pot); pot.add(X.box(0.6, 0.25, 0.6, "#1d4ed8")); const knob = new T.Group(); knob.position.y = 0.25; pot.add(knob);
  knob.add(X.cyl(0.18, 0.2, 0.3, "#e5e7eb")); knob.add(at(X.box(0.04, 0.32, 0.2, "#111827"), 0, 0, 0.08)); X.tag(pot, "Потенциометр 10 кОм → ADC1 CH0 (PA0′); эх үүсвэрийн эсэргүүцэл — параметр");
  const enc = new T.Group(); enc.position.set(4.6, 0.04, 1.5); X.g.add(enc); enc.add(at(cylX(X, 0.45, 1.1, "#475569", { m: 0.5 }), 0, 0.5, 0)); enc.add(at(X.box(1.0, 0.06, 0.8, "#64748b"), -0.55, 0, 0));
  const [ecv, ecx] = canvas(256, 256); ecx.fillStyle = "#f8fafc"; ecx.fillRect(0, 0, 256, 256); ecx.fillStyle = "#111827"; for (let i = 0; i < 24; i++) { ecx.save(); ecx.translate(128, 128); ecx.rotate(i * TAU / 24); ecx.fillRect(-6, -124, 12, 40); ecx.restore(); }
  const edisk = new T.Mesh(new T.CircleGeometry(0.55, 40), new T.MeshBasicMaterial({ map: ctex(ecv), toneMapped: false, side: T.DoubleSide })); edisk.rotation.y = Math.PI / 2; edisk.position.set(0.12, 0.5, 0); enc.add(edisk);
  X.tag(enc, "Энкодертэй мотор: 500 имп/эрг, TIM3 энкодерын горимд ×4 → 2000 тоо/эрг (квадратур тайлалтыг таймер хийнэ)");
  const i2c = new T.Group(); i2c.position.set(1.4, 0.32, -1.0); BD.add(i2c); i2c.add(X.box(1.0, 0.06, 0.7, "#7c3aed")); i2c.add(at(X.box(0.35, 0.08, 0.35, "#111827"), 0, 0.06, 0));
  X.tag(i2c, "I²C температурын мэдрэгч, хаяг 0x48 (SCL PB6, SDA PB7)");
  const la = new T.Group(); la.position.set(0.9, 0.04, 2.6); X.g.add(la); la.add(X.rbox(1.2, 0.35, 0.8, 0.06, "#111827")); X.tag(la, "8 сувагт логик анализатор (24 МС/с)");
  ["#facc15", "#22d3ee", "#f472b6", "#4ade80"].forEach((c, i) => X.wire([0.5 + i * 0.25, 0.3, 2.3], [-1.8 + i * 0.4, 0.42, 1.6], c, { sag: 0.25, r: 0.02 }));
  const mon = X.monitor({ w: 5.4, h: 3.1 }); X.add(mon.g, 3.6, 0.04, -1.8); X.tag(mon.g, "Логик анализаторын дэлгэц");
  const reg = panel(X, 4.2, 2.6, 1024, "#0b1220"); reg.mesh.position.set(-3.3, 2.75, -2.6); X.g.add(reg.mesh);
  X.add(X.box(4.4, 2.8, 0.08, "#1f2937"), -3.3, 1.35, -2.66); X.add(X.box(0.15, 1.4, 0.15, "#475569"), -3.3, 0, -2.7); X.tag(reg.mesh, "Регистрийн самбар (тохиргоо ба тооцоолсон утга)");

  /* ---- тооцоо ---- */
  const fM = () => +P.clk || 72, T2 = () => (+P.psc + 1) * (+P.arr + 1) / fM(), T6 = () => (+P.psc6 + 1) * (+P.arr6 + 1) / fM();
  function adcInfo() {
    const fA = fM() / (+P.adiv || 6), smp = +P.smp || 13.5, ts = smp / fA, tc = (smp + 12.5) / fA, tau = (+P.rsrc * 1e3 + MC_RADC) * MC_CADC * 1e6;
    const v0 = +P.pot / 100 * 3.3, lsb = 3.3 / 4096, eW = Math.abs(MC_VCH1 - 3.3) * Math.exp(-ts / tau) / lsb, e = (MC_VCH1 - v0) * Math.exp(-ts / tau);
    return { fA, ts, tc, tau, v0, e, eW, ok: fA <= 14 && eW <= 0.5, tneed: tau * Math.log(2 ** 13) };
  }
  function uartInfo() { const b = +P.baud || 115200, f = fM() * 1e6, brr = Math.max(16, Math.round(f / b)), act = f / brr, err = (act - b) / b * 100; return { b, brr, act, err, t8: 8 * (P.par === "even" ? 11 : 10) / act * 1e6 }; }
  /* ---- MCU төлөв ---- */
  function mcuReset() {
    const tk = S ? S.t : 0;
    S = { t: tk, stk: [{ sec: "main", pc: 0, rem: -1, t0: tk }], pend: { tick: false, exti: false }, nextTick: tk + T6(), lv: 1, bq: S ? S.bq.filter((e) => e[0] > tk).slice(0, 400) : [],
      r: 0, ccr: 0, b: 0, bp: 0, dbs: 0, dbn: 0, c: 0, f: 0, led1: 0, led2: 0, txEnd: 0, txOn: 0, txDrop: 0, txN: 0, ovr: 0, extiLost: 0, busy: 0, w0: tk, load: 0, sat: false,
      isrMax: { tick: 0, exti: 0 }, loopT0: tk, loopLast: 0, loopMax: 0, presses: S ? S.presses : 0, c0: 0, pq: [], latMax: 0, latLast: 0,
      encK: 0, encT0: tk, encC: 0, encT: tk, vEst: 0, vRes: 0, la: [[], [], [], [], []], fb: S ? S.fb : 0, fm: S ? S.fm : 0, okN: S ? S.okN : 0, tries: S ? S.tries : 0, run: S ? S.run : true };
    S.c0 = S.presses;
  }
  function rec(ch, v, t = S.t) { const a = S.la[ch], l = a.length; if (l && a[l - 1][1] === v) return; a.push([t, v]); if (a.length > 700) a.splice(0, 200); }
  function pressAt(t0, ms) {
    const bn = +P.bnc * 1000, add = (ts, final) => { if (bn > 0) { const k = 2 + Math.floor(rnd() * 5); let t = ts; for (let i = 0; i < k; i++) { t += rnd() * bn / k; S.bq.push([t, 1 - final]); t += rnd() * bn / (2 * k); S.bq.push([t, final]); } } else S.bq.push([ts, final]); };
    S.bq.push([t0, 0]); add(t0 + 1, 0); S.bq.push([t0 + ms * 1000, 1]); add(t0 + ms * 1000 + 1, 1);
    S.bq.sort((a, b) => a[0] - b[0]); if (S.bq.length > 600) S.bq.length = 600;
    S.presses++; S.pq.push(t0); S.pq.sort((a, b) => a - b); if (S.pq.length > 40) S.pq.shift();
  }
  const inSec = (s) => { for (const f of S.stk) if (f.sec === s) return true; return false; };
  function events() {
    let g = 0;
    while (S.nextTick <= S.t) { if (PRG.tick.length) { if (S.pend.tick || inSec("tick")) S.ovr++; S.pend.tick = true; } S.nextTick += T6(); if (++g > 2000) { S.nextTick = S.t + T6(); break; } }
    while (S.bq.length && S.bq[0][0] <= S.t) { const e = S.bq.shift(); if (e[1] === 0 && S.lv === 1 && PRG.exti.length) { if (S.pend.exti) S.extiLost++; S.pend.exti = true; } S.lv = e[1]; rec(0, e[1], e[0]); }
    if (S.txOn && S.txEnd <= S.t) { S.txOn = 0; rec(3, 0, S.txEnd); }
  }
  const nextEv = () => Math.min(S.nextTick, S.bq.length ? S.bq[0][0] : Infinity, S.txOn ? S.txEnd : Infinity);
  const prio = (s) => s === "main" ? 0 : s === (P.prio === "exti" ? "exti" : "tick") ? 2 : 1;
  const adv = (us, busy) => { S.t += us; if (busy) S.busy += us; };
  // хариу саатал: физик даралтын эхлэлээс анхны тоололт хүртэл (дараагийн даралт эхэлсэн бол өмнөхийг алдсан гэж үзнэ)
  function lat() { const q = S.pq; while (q.length > 1 && q[1] <= S.t) q.shift(); if (q.length && q[0] <= S.t) { S.latLast = (S.t - q.shift()) / 1000; S.latMax = Math.max(S.latMax, S.latLast); } }
  function encCnt() { return Math.floor(S.encK + (+P.rpm) / 60 * MC_PPR * 4 * (S.t - S.encT0) * 1e-6); }
  // мини-интерпретатор: бодит хугацааны dtUs мкс-ийг гүйцэтгэнэ, нэг кадрт ≤ 20 000 заавар
  function runMCU(dtUs) {
    const f = fM(), tEnd = S.t + dtUs, ai = adcInfo(), ui = uartInfo(), arr1 = +P.arr + 1; let bud = 20000; S.sat = false;
    while (S.t < tEnd) {
      if (--bud < 0) { S.sat = true; adv(tEnd - S.t, true); events(); break; }
      events();
      const fr = S.stk[S.stk.length - 1]; let want = null;
      for (const s of (P.prio === "exti" ? ["exti", "tick"] : ["tick", "exti"])) if (S.pend[s] && prio(s) > prio(fr.sec)) { want = s; break; }
      if (want) { S.pend[want] = false; S.stk.push({ sec: want, pc: 0, rem: -1, t0: S.t }); rec(1, 1); rec(2, 1); adv(12 / f, true); continue; }
      const prog = PRG[fr.sec];
      if (fr.pc >= prog.length) {
        if (fr.sec === "main") { if (!prog.length) { const nx = Math.min(tEnd, nextEv()); rec(2, 0); S.t = Math.max(S.t + 1e-3, nx); continue; }
          fr.pc = 0; S.loopLast = S.t - S.loopT0; S.loopMax = Math.max(S.loopMax, S.loopLast); S.loopT0 = S.t; adv(3 / f, true); continue; }
        S.isrMax[fr.sec] = Math.max(S.isrMax[fr.sec], S.t - fr.t0 + 22 / f); S.stk.pop(); adv(10 / f, true); if (S.stk.length === 1) rec(1, 0); continue;
      }
      const op = prog[fr.pc], cy = MC_OPS[op] ? MC_OPS[op].c : 1;
      if (op === "WFI") { if (fr.sec !== "main" || S.pend.tick || S.pend.exti) { fr.pc++; adv(2 / f, true); continue; }
        const nx = Math.min(tEnd, nextEv()); rec(2, 0); S.t = Math.max(S.t + 1e-3, nx); events(); if (S.pend.tick || S.pend.exti) { fr.pc++; rec(2, 1); } continue; }
      if (op === "DLY" || op === "TX") {
        if (fr.rem < 0) { fr.rem = op === "DLY" ? +P.dly * 1000 : ui.t8; if (op === "TX") { rec(3, 1); S.txN++; } }
        const nx = Math.min(tEnd, nextEv()), st = Math.max(Math.min(fr.rem, nx - S.t), Math.min(fr.rem, 1e-3)); rec(2, 1); adv(st, true); fr.rem -= st;
        if (fr.rem <= 1e-9) { fr.rem = -1; fr.pc++; if (op === "TX") rec(3, 0); } continue;
      }
      rec(2, 1);
      switch (op) {
        case "ADC": { adv(ai.tc + 1, true); const v = clamp(ai.v0 + ai.e + (rnd() - 0.5) * 3.3 / 4096 * (ai.fA > 14 ? 24 : 1), 0, 3.3); S.r = Math.round(v / 3.3 * 4095); break; }
        case "PWM": S.ccr = Math.round(S.r * arr1 / 4096); break;
        case "BTN": S.b = S.lv === 0 ? 1 : 0; break;
        case "DEB": { const raw = S.lv === 0 ? 1 : 0; if (raw === S.dbs) S.dbn = 0; else if (++S.dbn >= +P.debn) { S.dbs = raw; S.dbn = 0; } S.b = S.dbs; break; }
        case "EDGE": if (S.b && !S.bp) { S.c++; S.led2 ^= 1; lat(); } S.bp = S.b; break;
        case "CNT": S.c++; lat(); break;
        case "LED": S.led1 ^= 1; rec(4, S.led1); break;
        case "TXD": if (S.txOn) S.txDrop++; else { S.txOn = 1; S.txEnd = S.t + ui.t8; S.txN++; rec(3, 1); } break;
        case "ENC": { const c = encCnt(), d = S.t - S.encT; if (d > 0) { S.vEst = (c - S.encC) / (MC_PPR * 4) / (d * 1e-6) * 60; S.vRes = 60 / (MC_PPR * 4 * d * 1e-6); } S.encC = c; S.encT = S.t; break; }
        case "FLAG": S.f = 1; break;
        case "IFF": if (S.f) S.f = 0; else { fr.pc = prog.length; adv(cy / f, true); continue; } break;
      }
      adv(cy / f, true); fr.pc++;
    }
    if (S.t - S.w0 >= 5e5) { S.load = clamp(S.busy / (S.t - S.w0), 0, 1); S.busy = 0; S.w0 = S.t; }
  }
  /* ---- протоколын фрейм (логик анализатор) ---- */
  function newFrame() { const r = rng(seed + (S.tries + 1) * 7919); S.fb = Math.floor(r() * 256); S.fm = Math.floor(r() * 4); S.tries++; }
  function drawProto(c, W, H) {
    const pr = P.proto, b = S.fb, x0 = 120, x1 = W - 20, rowY = (i) => 120 + i * 110, hh = 60;
    const bitsTo = (n, v, msb) => { const o = []; for (let i = 0; i < n; i++) o.push(msb ? (v >> (n - 1 - i)) & 1 : (v >> i) & 1); return o; };
    if (pr === "uart") {
      const u = uartInfo(), par = P.par === "even", bits = [1, 0, ...bitsTo(8, b, false)], pb = bitsTo(8, b, false).reduce((a, q) => a ^ q, 0); if (par) bits.push(pb); bits.push(1, 1);
      const tb = 1e6 / u.act, tn = 1e6 / u.b, t1 = bits.length * tb, X_ = (t) => x0 + t / t1 * (x1 - x0), e = []; bits.forEach((v, i) => e.push([i * tb, v]));
      dig(c, e, 1, 0, t1, x0, x1, rowY(1), hh * 1.4, "#facc15", 3); txt(c, "TX", 14, rowY(1) - 40, { f: F(22, 800), c: "#facc15" });
      let dec = 0, fe = false; for (let i = 0; i < 8; i++) { const ts = tb + (1.5 + i) * tn, k = Math.floor(ts / tb); dec |= (bits[k] ?? 1) << i; c.fillStyle = "#f472b6"; c.beginPath(); c.arc(X_(ts), rowY(1) + 24, 6, 0, TAU); c.fill(); }
      const tsS = tb + (par ? 10.5 : 9.5) * tn, kS = Math.floor(tsS / tb); fe = bits[kS] !== 1;
      for (let i = 0; i < bits.length; i++) { c.strokeStyle = "#1e293b"; c.beginPath(); c.moveTo(X_(i * tb), rowY(1) + 40); c.lineTo(X_(i * tb), rowY(1) - 100); c.stroke(); }
      txt(c, `UART ${u.b} бод ${par ? "8E1" : "8N1"} · TX бодит ${nf(u.act, 0)} бод (алдаа ${nf(u.err, 2)} %) · бит ${nf(tb, 2)} мкс`, x0, 40, { f: F(22, 800), c: "#e2e8f0" });
      txt(c, "● — хүлээн авагчийн дээж (бит бүрийн дунд, нэрлэсэн бодоор). LSB эхэлж дамжина.", x0, rowY(2) + 10, { f: F(20), c: "#f472b6" });
      if (fe || Math.abs(u.err) > 2) txt(c, `Хүлээн авагчийн уншлага ${hx(dec)}${fe ? " · FRAMING ERROR" : ""} — бодын алдаа их`, x0, rowY(2) + 50, { f: F(21, 800), c: "#f87171" });
    } else if (pr === "i2c") {
      const seq = [], add = (v, lab) => seq.push([v, lab]); bitsTo(7, 0x48, true).forEach((v, i) => add(v, "A" + (6 - i))); add(1, "R"); add(0, "ACK"); bitsTo(8, b, true).forEach((v, i) => add(v, "D" + (7 - i))); add(1, "NACK");
      const n = seq.length + 2, X_ = (i) => x0 + i / n * (x1 - x0), scl = [], sda = [];
      sda.push([X_(0.3), 0]); scl.push([X_(0.7), 0]);
      seq.forEach(([v, lab], i) => { const s = i + 1; sda.push([X_(s), v]); scl.push([X_(s + 0.25), 1], [X_(s + 0.75), 0]); txt(c, lab, X_(s + 0.5), rowY(2) + 28, { a: "center", f: F(17, 700), c: lab.includes("ACK") ? "#4ade80" : "#94a3b8" }); });
      sda.push([X_(n - 0.9), 0]); scl.push([X_(n - 0.7), 1]); sda.push([X_(n - 0.4), 1]);
      const dx = (edges, y, col, nm) => { const e = edges.map(([x, v]) => [x, v]); dig(c, e, 1, x0, x1, x0, x1, y, hh, col, 3); txt(c, nm, 14, y - 30, { f: F(22, 800), c: col }); };
      dx(scl, rowY(1), "#22d3ee", "SCL"); dx(sda, rowY(2), "#facc15", "SDA");
      txt(c, "I²C 100 кГц · START → хаяг (7 бит, MSB эхэлж) + R/W → ACK → өгөгдөл → NACK → STOP. SCL өндөр үед SDA-г уншина.", x0, 40, { f: F(20, 800), c: "#e2e8f0" });
      txt(c, `Хаягийн байт: ${hx(0x48 << 1 | 1)} (0x48, унших)`, x0, rowY(3), { f: F(20), c: "#94a3b8" });
    } else {
      const m = S.fm, cpol = m >> 1, cpha = m & 1, dm = +P.spim, mosi = bitsTo(8, 0xA5, true), miso = bitsTo(8, b, true), n = 10, X_ = (i) => x0 + i / n * (x1 - x0);
      const sck = [], mo = [], mi = [], cs = [[X_(0.4), 0], [X_(n - 0.4), 1]];
      for (let i = 0; i < 8; i++) { const s = 1 + i, lead = s + 0.5, trail = s + 1; sck.push([X_(lead), 1 - cpol], [X_(trail), cpol]); const tc = cpha ? lead : s; mo.push([X_(tc), mosi[i]]); mi.push([X_(tc), miso[i]]); }
      dig(c, cs, 1, x0, x1, x0, x1, rowY(0) + 40, 40, "#a78bfa", 3); txt(c, "CS", 14, rowY(0) + 20, { f: F(22, 800), c: "#a78bfa" });
      dig(c, sck, cpol, x0, x1, x0, x1, rowY(1) + 20, hh, "#22d3ee", 3); txt(c, "SCK", 14, rowY(1) - 10, { f: F(22, 800), c: "#22d3ee" });
      dig(c, mo, 0, x0, x1, x0, x1, rowY(2), hh, "#facc15", 3); txt(c, "MOSI", 14, rowY(2) - 30, { f: F(22, 800), c: "#facc15" });
      dig(c, mi, 0, x0, x1, x0, x1, rowY(3) - 20, hh, "#4ade80", 3); txt(c, "MISO", 14, rowY(3) - 50, { f: F(22, 800), c: "#4ade80" });
      let dec = 0; const dcpha = dm & 1; for (let i = 0; i < 8; i++) { const se = 1 + i + (dcpha ? 1 : 0.5); let v = 0; for (const [x, q] of mi) if (x < X_(se) - 0.5) v = q; dec = dec << 1 | v; }
      txt(c, `SPI · MOSI = ${hx(0xA5)} (команд) · MSB эхэлж · декодерын горим ${dm} (CPOL ${dm >> 1}, CPHA ${dm & 1}) → MISO = ${hx(dec)}`, x0, 40, { f: F(20, 800), c: "#e2e8f0" });
      txt(c, "Төхөөрөмжийн горимыг SCK-ийн сул түвшин ба өгөгдөл солигдох ирмэгээс тодорхойл.", x0, H - 30, { f: F(19), c: "#94a3b8" });
    }
    txt(c, `Тайлах байт (MISO / өгөгдөл): ${hx(+P.ans)} · зөв тайлсан ${S.okN}`, W - 20, H - 70, { a: "right", f: F(20, 800), c: "#fde047" });
  }
  function drawLA() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    if (P.proto !== "live") { drawProto(c, W, H); mon.refresh(); return; }
    const win = (+P.win || 20) * 1000, t1 = S.t, t0 = t1 - win, x0 = 150, x1 = W - 16, rows = ["TIM2 CH1", "PA0 товч", "ISR", "CPU идэвх", "USART TX", "LED1"], cols = ["#facc15", "#f472b6", "#f87171", "#60a5fa", "#4ade80", "#22d3ee"], rh = (H - 90) / 6;
    c.strokeStyle = "#1e293b"; c.lineWidth = 1; for (let i = 0; i <= 10; i++) { const x = x0 + (x1 - x0) * i / 10; c.beginPath(); c.moveTo(x, 50); c.lineTo(x, H - 30); c.stroke(); }
    txt(c, `Логик анализатор · ${nf(win / 1000 / 10, 2)} мс/дел · t = ${nf(S.t / 1e6, 3)} с` + (S.sat ? " · CPU 100 % (давталт хэт олон)" : ""), x0, 26, { f: F(21, 800), c: "#e2e8f0" });
    rows.forEach((n, i) => txt(c, n, 10, 50 + rh * (i + 0.6), { f: F(18, 800), c: cols[i] }));
    const yb = (i) => 50 + rh * (i + 0.85), h = rh * 0.6, Tp = T2(), D = Math.min(1, S.ccr / (+P.arr + 1));
    if (win / Tp > 250) { c.fillStyle = "rgba(250,204,21,0.35)"; c.fillRect(x0, yb(0) - h * D, x1 - x0, h * D); txt(c, `${nf(1e3 / Tp, 2)} кГц, D ${nf(D * 100, 1)} % (нягт)`, x0 + 8, yb(0) - h - 4, { f: F(16), c: "#facc15" }); }
    else { c.strokeStyle = "#facc15"; c.lineWidth = 2.5; c.beginPath(); let t = Math.floor(t0 / Tp) * Tp; c.moveTo(x0, yb(0)); const X_ = (q) => x0 + (q - t0) / win * (x1 - x0);
      for (; t < t1; t += Tp) { const a = Math.max(t0, t), b = Math.min(t1, t + D * Tp); if (b > a) { c.lineTo(X_(a), yb(0)); c.lineTo(X_(a), yb(0) - h); c.lineTo(X_(b), yb(0) - h); c.lineTo(X_(b), yb(0)); } } c.lineTo(x1, yb(0)); c.stroke(); }
    const last = (a, d) => { let v = d; for (const e of a) { if (e[0] > t0) break; v = e[1]; } return v; };
    [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]].forEach(([ch, row]) => dig(c, S.la[ch], last(S.la[ch], ch === 0 ? 1 : 0), t0, t1, x0, x1, yb(row), h, cols[row], 2.2));
    mon.refresh();
  }
  function drawReg() {
    const ai = adcInfo(), u = uartInfo(), fp = 1e6 / T2(), bits = Math.log2(+P.arr + 1), ft = 1e6 / T6();
    const L = [["RCC", `SYSCLK = ${fM()} МГц (APB таймер = SYSCLK)`, 1], ["TIM2", `PSC = ${P.psc}  ARR = ${P.arr}  CCR1 = ${S.ccr}`, 1], ["", `f_PWM = ${nf(fp / 1e3, 3)} кГц · ${nf(bits, 1)} бит · D = ${nf(Math.min(1, S.ccr / (+P.arr + 1)) * 100, 1)} %`, Math.abs(fp - 2e4) <= 500 && bits >= 10],
      ["TIM6", `PSC = ${P.psc6}  ARR = ${P.arr6}  → f_тик = ${nf(ft, 1)} Гц`, Math.abs(ft - 1000) <= 10], ["ADC1", `ADCPRE /${P.adiv} → ${nf(ai.fA, 2)} МГц ${ai.fA > 14 ? "(> 14 МГц!)" : ""} · SMP ${P.smp} → t_conv ${nf(ai.tc, 2)} мкс`, ai.fA <= 14],
      ["", `R_src ${nf(+P.rsrc, 1)} кОм: τ = ${nf(ai.tau * 1000, 0)} нс, t_s = ${nf(ai.ts * 1000, 0)} нс → алдаа ≤ ${nf(ai.eW, 2)} LSB (r = ${S.r})`, ai.eW <= 0.5],
      ["USART1", `BRR = ${hx(u.brr, 4)} (${u.brr}) → ${nf(u.act, 0)} бод, алдаа ${nf(u.err, 2)} %`, Math.abs(u.err) <= 2], ["NVIC", `${P.prio === "exti" ? "EXTI0 > TIM6" : "TIM6 > EXTI0"} · OVR ${S.ovr} · DMA алдсан ${S.txDrop} · EXTI алдсан ${S.extiLost}`, !S.ovr && !S.txDrop],
      ["CPU", `ачаалал ${nf(S.load * 100, 0)} % · ISR max: тик ${nf(S.isrMax.tick, 1)} / EXTI ${nf(S.isrMax.exti, 1)} мкс`, S.load <= 0.7], ["main", `давталт ${nf(S.loopLast / 1000, 3)} мс (max ${nf(S.loopMax / 1000, 2)}) · c = ${S.c}, дарсан ${S.presses - S.c0}`, null],
      ["TIM3", `энкодер: v = ${nf(S.vEst, 0)} эрг/мин (бодит ${P.rpm}), нягтрал ${nf(S.vRes, 1)} эрг/мин`, null]];
    const key = L.map((l) => l[1]).join("|"); if (key === regK) return; regK = key;
    const c = reg.c; c.fillStyle = "#0b1220"; c.fillRect(0, 0, reg.W, reg.H); txt(c, "Регистр ба захын төхөөрөмж", 24, 30, { f: F(26, 800), c: "#e2e8f0" });
    L.forEach(([a, b, ok], i) => { const y = 78 + i * 52; txt(c, a, 24, y, { f: FM(24), c: "#93c5fd" }); txt(c, b, 150, y, { f: FM(21), c: ok == null ? "#e2e8f0" : ok ? "#86efac" : "#fca5a5" }); });
    reg.up();
  }
  function liveUI() {
    uiMount(X, `<div style="display:grid;gap:6px;font-size:12.5px;line-height:1.4"><b>Блок программ (${esc(preN)})</b><div data-p style="display:grid;gap:4px"></div><div data-s></div></div>`, () => (uiK = {}), ust);
    const set = (q, h) => { const el = ust.box && ust.box.querySelector(q); if (el && uiK[q] !== h) { uiK[q] = h; el.innerHTML = h; } };
    const top = S.stk[S.stk.length - 1];
    set("[data-p]", MC_SK.map((s) => `<div style="padding:4px 6px;border-radius:8px;background:${P.sec === s ? "#e0f2fe" : "#f1f5f9"}"><b>${esc(MC_SEC[s])}</b>${PRG[s].length ? "<ol style='margin:2px 0 0 18px;padding:0'>" + PRG[s].map((o, i) => `<li style="${top.sec === s && top.pc === i ? "color:#b91c1c;font-weight:700" : ""}">${esc(MC_OPS[o].n)}</li>`).join("") + "</ol>" : " <i>(хоосон)</i>"}</div>`).join(""));
    set("[data-s]", `CPU ${nf(S.load * 100, 0)} % · c = ${S.c} / дарсан ${S.presses - S.c0} · хариу ${nf(S.latLast, 2)} мс (max ${nf(S.latMax, 2)})`);
  }
  function checks() {
    const ai = adcInfo(), u = uartInfo(), fp = 1e6 / T2(), bits = Math.log2(+P.arr + 1), ft = 1e6 / T6(), pr = S.presses - S.c0;
    return [[Math.abs(fp - 2e4) <= 500 && bits >= 10, "TIM2: f_PWM = 20 кГц ± 2.5 %, нягтрал ≥ 10 бит", `${nf(fp / 1e3, 2)} кГц, ${nf(bits, 1)} бит`],
      [Math.abs(ft - 1000) <= 10, "TIM6: тик 1 кГц ± 1 %", `${nf(ft, 1)} Гц`], [ai.ok, "ADC: f_ADC ≤ 14 МГц, тогтох алдаа ≤ 0.5 LSB", `${nf(ai.fA, 1)} МГц, ${nf(ai.eW, 2)} LSB`],
      [Math.abs(u.err) <= 2, "USART: бодын алдаа ≤ 2 %", `${nf(u.err, 2)} %`], [S.load <= 0.7 && !S.ovr && !S.txDrop, "CPU ≤ 70 %, тик алдалтгүй, DMA алдалтгүй", `${nf(S.load * 100, 0)} %, OVR ${S.ovr}, алдсан ${S.txDrop}`],
      [pr >= 5 && S.c === pr && S.latMax <= 10, "Товч: ≥ 5 дарсныг яг тоолсон, хариу ≤ 10 мс", `${S.c}/${pr}, ${nf(S.latMax, 1)} мс`], [S.okN >= 3, "Протокол: ≥ 3 фрейм зөв тайлсан", String(S.okN)]];
  }
  function loadPre(k) { const p = MC_PRE[k] || MC_PRE.block; PRG = { main: p.main.slice(), tick: p.tick.slice(), exti: p.exti.slice() }; preN = p.n; mcuReset(); uiK = {}; }
  const I = {
    title: "Микроконтроллер регистрийн түвшинд: таймер, PWM, тасалдал, ADC, debounce, USART/I²C/SPI — блок программ ба CPU-ийн хугацаа",
    goal: "Хөгжүүлэлтийн хавтангийн захын төхөөрөмжийг <b>регистрээр</b> тохируулна: TIM2-ийн <b>PSC/ARR</b>-аар 20 кГц ≥ 10 бит PWM, TIM6-аар 1 кГц <b>тик тасалдал</b>, ADC-ийн <b>дээжлэх хугацааг</b> эх үүсвэрийн эсэргүүцэлд тааруулах, USART-ийн <b>BRR</b>. Блокуудаас <b>main ба ISR</b> программ зохиож мини-интерпретатороор гүйцэтгэн <b>CPU ачаалал, ISR-ийн хугацаа, товчны хариу саатал</b>-ыг логик анализатороор хэмжинэ; <b>товчны чичиргээ</b>-г debounce-оор дарж, блоклох кодыг төлөвийн машинаар солино. Логик анализатор дээр <b>UART, I²C, SPI</b> фреймийг бит түвшинд тайлна.",
    kit: ["32 бит Cortex-M3 хавтан (72 МГц): TIM2, TIM3 (энкодер), TIM6, ADC1 12 бит, USART1, I²C1, SPI1, EXTI, NVIC", "Товч S1 (pull-up), RESET, 4 LED, потенциометр 10 кОм", "Энкодертэй мотор 500 имп/эрг", "I²C температурын мэдрэгч 0x48, SPI флаш", "8 сувагт логик анализатор", "Блок программын засварлагч (мини-интерпретатор)"],
    theory: "<p><b>Таймер</b>: f_upd = f_clk / ((PSC + 1)(ARR + 1)); PWM-ийн дүүргэлт D = CCR/(ARR + 1), нягтрал log₂(ARR + 1) бит — PSC бага, ARR их байх тусам нарийн. 72 МГц-д 20 кГц: (PSC + 1)(ARR + 1) = 3600 → PSC = 0, ARR = 3599 (≈ 11.8 бит). 1 кГц тик: PSC = 71, ARR = 999.</p>" +
      "<p><b>Тасалдал</b>: NVIC-ийн оролтын саатал ≈ 12 мөчлөг, буцах ≈ 10; ISR-ийг богино байлга. Тик ISR дотор блоклох (USART-ийг TXE хүлээж илгээх, for-давталт) нь дараагийн тикийг алдуулж (OVR), бусад тасалдлыг саатуулна. CPU ачаалал = Σ(t_ISR·f_ISR) + main-ийн идэвх; WFI-ээр унтана. <b>Блоклохгүй</b> загвар: ISR зөвхөн туг тавьж, ажлыг main хийнэ, USART-ийг DMA-гаар.</p>" +
      "<p><b>ADC</b>: t_conv = (t_smp + 12.5)/f_ADC (f_ADC ≤ 14 МГц). Дээжлэх конденсатор C_ADC ≈ 8 пФ-ийг R_src + R_ADC-ээр цэнэглэнэ: алдаа ε = ΔV·e^(−t_s/τ), τ = (R_src + R_ADC)·C_ADC; ½ LSB-д t_s ≥ τ·ln(2^(N+1)). Өндөр эсэргүүцэлтэй эх үүсвэрт SMP-г өсгөх эсвэл буфер өсгөгч хэрэглэнэ. LSB = V_ref/2^N.</p>" +
      "<p><b>Товчны чичиргээ</b> 0.1…5 мс: EXTI нь ирмэг бүрт тасалдал өгч нэг даралтыг олон удаа тоолно. Debounce: тик (1 мс) бүрт дээж авч N дараалсан ижил утгаар төлөв солих — хариу ≈ N·T_тик. <b>Энкодер</b> (TIM3, ×4): M арга v = ΔN/(4·PPR·Δt), нягтрал 60/(4·PPR·Δt) эрг/мин — Δt бага бол бүдүүн. <b>USART</b>: BRR = f_clk/бод (16× дээжлэлт), бодын алдаа ≤ ±2 % (8N1-д 10 бит дээр хуримтлагдана).</p>" +
      "<p><b>Протокол</b>: UART — сул үед 1, START 0, 8 бит LSB эхэлж, (паритет), STOP 1. I²C — SCL өндөр үед SDA унавал START, 7 бит хаяг + R/W, 9 дэх бит ACK (0), өгөгдөл MSB эхэлж, STOP. SPI — CS 0 үед SCK; CPOL — сул түвшин, CPHA = 0 бол эхний ирмэгт дээжилж, 1 бол хоёр дахь ирмэгт; MSB эхэлж.</p>",
    safety: "Хавтанг USB/тэжээлээс салгаж байж утас, мэдрэгч залгана; GPIO-д 3.3 В-оос их хүчдэл өгөхгүй (5 В тэсвэргүй пин гэмтэнэ). Логик анализаторын газрыг хавтангийн GND-д заавал залгана. Мотор ба реле зэрэг индукцийн ачааллыг GPIO-д шууд залгахгүй — хөтлөгч, буцах диод хэрэглэнэ. Программыг хамгаалалтын (watchdog, fault) механизмгүйгээр үйлдвэрийн актуаторт ачаалахгүй.",
    steps: ["TIM2-ийн PSC/ARR-ийг 20 кГц ≥ 10 бит PWM болгож, TIM6-ийг 1 кГц тик болгоно", "ADC-ийн ADCPRE, SMP-г R_src-д тааруулж тогтох алдааг ≤ 0.5 LSB болгоно; USART-ийн бодын алдааг шалгана", "Бэлдэц 1–2-ыг ажиллуулж товчийг 10 удаа дарахад тоолол, хариу, CPU ачааллыг логик анализатороор хэмжинэ", "Блоклохгүй (тик + debounce + туг) программаар засаж, ISR-ийн хугацаа, OVR-ийг шалгана", "Логик анализатор дээр UART, I²C, SPI фрейм тайлж ≥ 3-ыг зөв оруулна", "«Хэмжих»-ээр бүх шалгуурыг бүртгэнэ"],
    params: [
      { k: "pre", n: "Программын бэлдэц", opts: Object.entries(MC_PRE).map(([k, p]) => [k, p.n]), v: "block" },
      { k: "sec", n: "Засварлах хэсэг", opts: MC_SK.map((s) => [s, MC_SEC[s]]), v: "main" },
      { k: "op", n: "Нэмэх блок", opts: Object.entries(MC_OPS).map(([k, o]) => [k, o.n]), v: "LED" },
      { k: "clk", n: "SYSCLK", opts: [[72, "72 МГц (PLL)"], [48, "48 МГц"], [16, "16 МГц"]], v: 72 },
      { k: "psc", n: "TIM2 PSC", min: 0, max: 999, step: 1, v: 71 },
      { k: "arr", n: "TIM2 ARR", min: 9, max: 9999, step: 1, v: 99 },
      { k: "psc6", n: "TIM6 PSC", min: 0, max: 9999, step: 1, v: 71 },
      { k: "arr6", n: "TIM6 ARR", min: 9, max: 9999, step: 1, v: 999 },
      { k: "prio", n: "NVIC эрэмбэ", opts: [["tick", "TIM6 өндөр, EXTI0 бага"], ["exti", "EXTI0 өндөр, TIM6 бага"]], v: "tick" },
      { k: "adiv", n: "ADCPRE (f_ADC = SYSCLK / k)", opts: [[2, "/2"], [4, "/4"], [6, "/6"], [8, "/8"]], v: 4 },
      { k: "smp", n: "ADC SMP (мөчлөг)", opts: MC_SMP.map((s) => [s, s + " мөчлөг"]), v: 1.5 },
      { k: "rsrc", n: "Эх үүсвэрийн эсэргүүцэл R_src", u: "кОм", min: 0.1, max: 100, step: 0.1, v: 10 },
      { k: "baud", n: "USART бод", opts: [[9600, "9600"], [57600, "57 600"], [115200, "115 200"], [921600, "921 600"], [2000000, "2 000 000"]], v: 115200 },
      { k: "par", n: "Паритет", opts: [["none", "Байхгүй (8N1)"], ["even", "Тэгш (8E1)"]], v: "none" },
      { k: "dly", n: "DLY хугацаа d", u: "мс", min: 1, max: 50, step: 1, v: 5 },
      { k: "debn", n: "Debounce N (дээж)", min: 1, max: 10, step: 1, v: 5 },
      { k: "bnc", n: "Товчны чичиргээ (max)", u: "мс", min: 0, max: 8, step: 0.5, v: 3 },
      { k: "pot", n: "Потенциометр", u: "%", min: 0, max: 100, step: 1, v: 60 },
      { k: "rpm", n: "Энкодертэй моторын хурд", u: "эрг/мин", min: 0, max: 3000, step: 10, v: 600 },
      { k: "win", n: "Логик анализаторын цонх", opts: [[1, "1 мс"], [5, "5 мс"], [20, "20 мс"], [100, "100 мс"]], v: 20 },
      { k: "proto", n: "Анализаторын горим", opts: [["live", "Шууд сувгууд (PWM, товч, ISR, CPU…)"], ["uart", "UART фрейм тайлах"], ["i2c", "I²C фрейм тайлах"], ["spi", "SPI фрейм тайлах"]], v: "live" },
      { k: "spim", n: "SPI декодерын горим", opts: [[0, "0 (CPOL 0, CPHA 0)"], [1, "1 (CPOL 0, CPHA 1)"], [2, "2 (CPOL 1, CPHA 0)"], [3, "3 (CPOL 1, CPHA 1)"]], v: 0 },
      { k: "ans", n: "Тайлсан байт", min: 0, max: 255, step: 1, v: 0, fmt: (v) => hx(v) + " (" + v + ")" },
    ],
    actions: [{ k: "run", n: "Ажиллуулах / зогсоох", icon: "play", pri: true }, { k: "press", n: "S1 товч (дарж байх)", hold: true }, { k: "auto", n: "10 удаа дарах (тест)", icon: "timer" },
      { k: "add", n: "Блок нэмэх", icon: "plus" }, { k: "del", n: "Сүүлийн блок устгах", icon: "reset" }, { k: "load", n: "Бэлдэц ачаалах (flash)", icon: "board" },
      { k: "frame", n: "Шинэ фрейм", icon: "eye" }, { k: "chk", n: "Тайлсныг шалгах", icon: "info" }, { k: "meas", n: "Хэмжих → хүснэгт", icon: "flask" }],
    chart: { x: "t, с", y: "CPU ачаалал, % · хариу, мс", type: "line", series: [{ n: "CPU ачаалал, %", c: "#2563eb" }, { n: "Товчны хариу, мс", c: "#e11d48" }, { n: "ADC код ÷ 41", c: "#16a34a" }] },
    cols: ["Программ", "f_PWM, кГц", "Бит", "f_тик, Гц", "t_conv, мкс", "ADC алдаа, LSB", "Бод алдаа, %", "CPU, %", "ISR max, мкс", "Тоолсон/дарсан", "Хариу max, мс", "OVR/DMA", "Шалгуур"],
    view: { pos: [0.2, 6.6, 10.8], target: [0, 1.2, -0.4] },
    reset() { seed = newSeed(); rnd = rng(seed); S = null; loadPre(P.pre); S.presses = 0; S.c0 = 0; S.okN = 0; S.tries = 0; newFrame(); regK = ""; X.result(null); X.plotClear(); liveUI(); drawReg(); drawLA(); X.act("run", { on: true }); },
    onParam(k) {
      if (k === "pre") { X.note("«Бэлдэц ачаалах»-аар программыг flash-д бичнэ"); return; }
      if (k === "rpm") { S.encK = encCnt(); S.encT0 = S.t; }
      if (["psc6", "arr6", "clk"].includes(k)) S.nextTick = S.t + T6();
      if (["psc", "arr", "clk", "psc6", "arr6"].includes(k)) X.step(0); if (["adiv", "smp", "rsrc", "baud"].includes(k)) X.step(1); if (k === "proto" || k === "ans") X.step(4);
      if (k === "pot") knob.rotation.y = (-135 + 270 * +P.pot / 100) * D2R;
      regK = ""; drawReg(); drawLA(); liveUI();
    },
    onAction(k, down) {
      if (k === "press") { if (down) { S.bq.push([S.t + 1, 0]); const bn = +P.bnc * 1000; if (bn > 0) for (let i = 0, t = S.t + 2; i < 4; i++) { t += rnd() * bn / 4; S.bq.push([t, 1]); t += rnd() * bn / 8; S.bq.push([t, 0]); } S.bq.sort((a, b) => a[0] - b[0]); S.presses++; S.pq.push(S.t); if (S.pq.length > 40) S.pq.shift(); cap.position.y = 0.12; X.step(2); }
        else { const bn = +P.bnc * 1000; let t = S.t + 1; if (bn > 0) for (let i = 0; i < 4; i++) { t += rnd() * bn / 4; S.bq.push([t, 1]); t += rnd() * bn / 8; S.bq.push([t, 0]); } S.bq.push([t + 1, 1]); S.bq.sort((a, b) => a[0] - b[0]); if (S.bq.length > 600) S.bq.length = 600; cap.position.y = 0.18; } return; }
      if (k === "run") { S.run = !S.run; X.act("run", { on: S.run }); }
      else if (k === "auto") { for (let i = 0; i < 10; i++) pressAt(S.t + 20000 + i * 150000, 70); X.note("10 даралт 1.5 с-д (70 мс, чичиргээтэй)"); X.step(2); }
      else if (k === "add") { const s = MC_SK.includes(P.sec) ? P.sec : "main"; if (!MC_OPS[P.op]) return; if (PRG[s].length >= 12) { X.note("Хэсэг бүрт ≤ 12 блок", true); return; } PRG[s].push(P.op); preN = "засварласан"; mcuReset(); uiK = {}; X.step(3); }
      else if (k === "del") { const s = MC_SK.includes(P.sec) ? P.sec : "main"; if (!PRG[s].length) { X.note("Хэсэг хоосон", true); return; } PRG[s].pop(); preN = "засварласан"; mcuReset(); uiK = {}; }
      else if (k === "load") { const pr = S.presses, c0 = S.c0; loadPre(P.pre); S.presses = pr; S.c0 = pr; X.note("Flash: " + preN); }
      else if (k === "frame") { newFrame(); if (P.proto === "live") X.setParam("proto", "uart"); }
      else if (k === "chk") { if (P.proto === "live") { X.note("Анализаторыг UART / I²C / SPI горимд шилжүүл", true); return; } const ok = (+P.ans & 255) === S.fb; if (ok) { S.okN++; X.note(`Зөв: ${hx(S.fb)}`); X.step(4); newFrame(); } else X.note(`Буруу (${hx(+P.ans)}). Битүүдийг дахин унш`, true); }
      else if (k === "meas") { const ck = checks(), sc = ck.filter((q) => q[0]).length, ai = adcInfo(), u = uartInfo();
        X.row([preN.slice(0, 22), +(1e3 / T2()).toFixed(3), +Math.log2(+P.arr + 1).toFixed(1), +(1e6 / T6()).toFixed(1), +ai.tc.toFixed(2), +ai.eW.toFixed(2), +u.err.toFixed(2), Math.round(S.load * 100), +Math.max(S.isrMax.tick, S.isrMax.exti).toFixed(1), `${S.c}/${S.presses - S.c0}`, +S.latMax.toFixed(2), `${S.ovr}/${S.txDrop}`, `${sc}/${ck.length}`]);
        X.result(`<b>${sc === ck.length ? "Бүх шалгуур давсан" : `${sc}/${ck.length} шалгуур давсан`}.</b> ` + ck.map(([ok, n, v]) => `${okc(ok)} ${esc(n)}: <b>${esc(v)}</b>`).join("; ") + "."); X.step(5); }
      regK = ""; drawReg(); drawLA(); liveUI(); X.sync();
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt);
      if (S.run) runMCU(dt * 1e6);
      edisk.rotation.x = (edisk.rotation.x + (+P.rpm) / 60 * TAU * dt * 0.1) % TAU;
      if (g10(dt)) { ledM[0].emissiveIntensity = S.led1 ? 2.2 : 0; ledM[1].emissiveIntensity = S.led2 ? 2.2 : 0; ledM[2].emissiveIntensity = 2.4 * Math.min(1, S.ccr / (+P.arr + 1)); ledM[3].emissiveIntensity = 2.2 * S.load; }
      if (g5(dt)) { drawLA(); liveUI(); }
      if (g2(dt)) { drawReg(); if (S.run) { const tt = +(S.t / 1e6).toFixed(2); X.plot(0, tt, Math.round(S.load * 100)); X.plot(1, tt, +S.latLast.toFixed(2)); X.plot(2, tt, +(S.r / 41).toFixed(1)); } }
    },
    read() {
      if (!S) return []; const ai = adcInfo(), u = uartInfo();
      return [["f_PWM (TIM2)", nf(1e3 / T2(), 3), "кГц"], ["PWM нягтрал", nf(Math.log2(+P.arr + 1), 1), "бит"], ["f_тик (TIM6)", nf(1e6 / T6(), 1), "Гц"], ["ADC t_conv · алдаа", `${nf(ai.tc, 2)} мкс · ${nf(ai.eW, 2)} LSB`], ["ADC код r", String(S.r)],
        ["USART бод · алдаа", `${nf(u.act, 0)} · ${nf(u.err, 2)} %`], ["CPU ачаалал", nf(S.load * 100, 0), "%"], ["ISR max (тик / EXTI)", `${nf(S.isrMax.tick, 1)} / ${nf(S.isrMax.exti, 1)}`, "мкс"], ["main давталт", nf(S.loopLast / 1000, 3), "мс"],
        ["Тоолсон / дарсан", `${S.c} / ${S.presses - S.c0}`], ["Хариу (сүүлийн / max)", `${nf(S.latLast, 2)} / ${nf(S.latMax, 2)}`, "мс"], ["Энкодерын хурд", `${nf(S.vEst, 0)} ± ${nf(S.vRes, 0)}`, "эрг/мин"]];
    },
    busy: () => !!S && S.run,
    snap: () => S && ({ prg: PRG, preN, seed, presses: S.presses, c0: S.c0, c: S.c, okN: S.okN, tries: S.tries, run: S.run }),
    load(s) {
      if (!s || !s.prg) return; const p = {}; for (const k of MC_SK) p[k] = Array.isArray(s.prg[k]) ? s.prg[k].slice(0, 12).filter((o) => typeof o === "string" && Object.hasOwn(MC_OPS, o)) : [];
      // дагагч 1.2 с тутам load дууддаг — программ ба seed өөрчлөгдөөгүй бол MCU-г (логик анализатор, ISR статистик) тэглэхгүй, зөвхөн тоолуурыг тааруулна
      const sd = num(s.seed, 0, 2 ** 31, 1) >>> 0, same = !!S && sd === seed && JSON.stringify(p) === JSON.stringify(PRG), tr = num(s.tries, 0, 1e5, 0) | 0;
      preN = String(s.preN || "хамтрагчийн").slice(0, 60);
      if (!same) { PRG = p; seed = sd; rnd = rng(seed); mcuReset(); }
      S.presses = num(s.presses, 0, 1e6, 0) | 0; S.c0 = clamp(num(s.c0, 0, 1e6, 0) | 0, 0, S.presses); S.c = num(s.c, 0, 1e7, 0) | 0; S.okN = num(s.okN, 0, 1e4, 0) | 0; S.run = s.run !== false;
      if (!same || S.tries !== tr) { S.tries = Math.max(0, tr - 1); newFrame(); } X.act("run", { on: S.run }); if (!same) { uiK = {}; regK = ""; } liveUI();
    },
    dispose() {},
  };
  return I;
};

/* ======================= motion — алхамт мотор ба серво хөтлөгч: бичил алхам, pull-out, резонанс, каскад тааруулалт ======================= */
// алхамт мотор (NEMA 23 төст, сургалтын): N_r шүд, M_h (2 фаз, I_r үед), R, L фаз, k_t = M_h/(√2·I_r), J_rotor, детент, наалдамхай үрэлт
const ST = { Nr: 50, Mh: 1.2, Ir: 2.8, R: 0.9, L: 2.5e-3, Jr: 0.3e-4, Md: 0.03, b: 4e-4 }; ST.kt = ST.Mh / (Math.SQRT2 * ST.Ir);
// серво (200 Вт анги, сургалтын): J_m, k_t, M_max, Кулоны үрэлт, b, гүйдлийн контурын зурвас, энкодер 17 бит, T_s
const SV = { Jm: 0.26e-4, kt: 0.36, Tmax: 2.2, Fc: 0.02, b: 2e-5, fc: 1000, C: 131072, Ts: 125e-6, h: 62.5e-6 };
const MO_JL = [[0.05e-4, "Индикатор диск (0.05·10⁻⁴ кг·м²)"], [0.3e-4, "Диск + тоормосны ротор (0.3·10⁻⁴)"], [1e-4, "Хүнд диск (1·10⁻⁴)"], [3e-4, "Маховик (3·10⁻⁴)"]];
M.motion = (X) => {
  const P = X.p, g5 = gate(5), g10 = gate(10);
  let S = null, A = null, Bv = null, cmK = "", scrK = ["", ""], rs = rng(1), seed = newSeed();
  X.add(X.box(13, 0.3, 4.6, "#9ca3af", { m: 0.6, r: 0.35 }), 0, 0, 0);
  // индикатор дискний текстур
  const disk = (lab, n, every) => { const [cv, c] = canvas(512, 512); c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(256, 256, 254, 0, TAU); c.fill(); c.translate(256, 256);
    for (let i = 0; i < n; i++) { const a = i / n * TAU, mj = i % every === 0; c.strokeStyle = "#0f172a"; c.lineWidth = mj ? 3 : 1.2; c.beginPath(); c.moveTo(Math.sin(a) * 250, -Math.cos(a) * 250); c.lineTo(Math.sin(a) * (mj ? 212 : 232), -Math.cos(a) * (mj ? 212 : 232)); c.stroke();
      if (mj) { c.font = F(22, 800); c.fillStyle = "#0f172a"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(i), Math.sin(a) * 188, -Math.cos(a) * 188); } }
    c.font = F(26, 800); c.fillStyle = "#0e7490"; c.textAlign = "center"; c.fillText(lab, 0, 60); c.fillStyle = "#dc2626"; c.fillRect(-4, -250, 8, 60); return ctex(cv); };
  // A — алхамт мотор (тэнхлэг z)
  const stG = new T.Group(); stG.position.set(-3.4, 0.9, 0); X.g.add(stG); X.add(X.box(1.7, 0.6, 3.4, "#475569", { m: 0.4 }), -3.4, 0.3, -0.7);
  stG.add(at(X.box(1.4, 0.2, 2.6, "#64748b", { m: 0.5 }), 0, 0, -0.4)); stG.add(at(X.box(1.14, 1.14, 1.5, "#1f2937", { r: 0.45, m: 0.3 }), 0, 0.25, -0.5));
  for (let i = 0; i < 5; i++) stG.add(at(X.box(1.2, 1.2, 0.05, "#374151", { m: 0.4 }), 0, 0.22, -1.1 + i * 0.3));
  stG.add(at(X.box(1.2, 1.2, 0.12, "#9ca3af", { m: 0.7 }), 0, 0.22, 0.3)); stG.add(at(cylZ(X, 0.05, 0.5, "#d1d5db", { m: 0.85 }), 0, 0.82, 0.36));
  const brk = at(cylZ(X, 0.55, 0.7, "#ea580c", { r: 0.4, m: 0.3 }), 0, 0.82, -2.15); stG.add(brk); stG.add(at(X.box(1.0, 0.6, 0.6, "#64748b"), 0, 0, -1.8));
  X.tag(brk, "Соронзон нунтгийн тоормос — ачааны момент M_ач (Кулоны), ротор нь ачааны инерцид нэмэгдэнэ");
  const stD = new T.Group(); stD.position.set(0, 0.82, 0.86); stG.add(stD); stD.add(new T.Mesh(new T.CircleGeometry(0.98, 64), new T.MeshBasicMaterial({ map: disk("бүтэн алхам (200/эрг)", 200, 10), toneMapped: false })));
  stG.add(at(X.box(0.08, 0.3, 0.06, "#dc2626"), 0, 1.75, 0.9)); X.tag(stG, "Хоёр фазын гибрид алхамт мотор 1.8° (N_r = 50), M_h = 1.2 Н·м @ 2.8 А, R = 0.9 Ом, L = 2.5 мГн (сургалтын; 2× томруулсан)");
  // B — серво мотор
  const svG = new T.Group(); svG.position.set(2.6, 0.9, 0); X.g.add(svG); X.add(X.box(1.8, 0.6, 3.4, "#475569", { m: 0.4 }), 2.6, 0.3, -0.7);
  svG.add(at(X.box(1.5, 0.2, 2.8, "#64748b", { m: 0.5 }), 0, 0, -0.5)); svG.add(at(cylZ(X, 0.6, 1.8, "#334155", { m: 0.5, r: 0.35 }), 0, 0.82, -1.4)); svG.add(at(cylZ(X, 0.5, 0.4, "#0f172a"), 0, 0.82, -1.8));
  svG.add(at(cylZ(X, 0.05, 0.45, "#d1d5db", { m: 0.85 }), 0, 0.82, 0.4)); X.tag(svG, "AC серво мотор 200 Вт: J_m = 0.26·10⁻⁴ кг·м², k_t = 0.36 Н·м/А, M_max = 2.2 Н·м, 17 бит энкодер (131 072 тоо/эрг)");
  const svD = new T.Group(); svD.position.set(0, 0.82, 0.9); svG.add(svD); const svDm = new T.Mesh(new T.CircleGeometry(1, 64), new T.MeshBasicMaterial({ map: disk("градус ×10", 36, 3), toneMapped: false })); svD.add(svDm);
  const svFly = at(cylZ(X, 1, 0.12, "#94a3b8", { m: 0.7 }), 0, 0, -0.13); svD.add(svFly); svG.add(at(X.box(0.08, 0.3, 0.06, "#dc2626"), 0, 1.86, 0.94));
  const drA = X.device({ w: 1.4, h: 2.0, d: 0.9, color: "#e5e7eb", screen: { w: 1.2, h: 0.8, y: 1.5, px: 320, bg: "#06131f", fg: "#7dd3fc" }, label: "Алхамт хөтлөгч" }); X.add(drA.g, -6.4, 0.3, -1.4);
  const drB = X.device({ w: 1.4, h: 2.0, d: 0.9, color: "#1f2937", labelColor: "#e5e7eb", screen: { w: 1.2, h: 0.8, y: 1.5, px: 320, bg: "#06131f", fg: "#86efac" }, label: "Серво өсгөгч" }); X.add(drB.g, 6.2, 0.3, -1.4);
  X.tag(drA.g, "Бичил алхамт хөтлөгч (chopper, гүйдлийн тохиргоо, 1…1/32)"); X.tag(drB.g, "Серво өсгөгч: байрлал P − хурд PI − гүйдэл, J-ийн харьцаа, FF, шүүлтүүр");
  X.wire([-5.7, 0.9, -1.0], [-3.4, 1.0, -1.2], "#111827", { sag: 0.3 }); X.wire([5.5, 0.9, -1.0], [2.6, 1.1, -2.2], "#f97316", { sag: 0.3 });
  const lbA = X.label("A — алхамт", [-3.4, 3.2, 0.6]), lbB = X.label("B — серво", [2.6, 3.2, 0.6]);

  const stPrm = () => ({ ms: [1, 2, 4, 8, 16, 32].includes(+P.ms) ? +P.ms : 16, I: ST.Ir * +P.cur / 100, U: +P.ub, fmax: +P.fmax, acc: +P.acc, TL: +P.tl, J: ST.Jr + (+P.jl) });
  const newA = () => ({ th: Math.PI / 4 / ST.Nr, w: 0, pc: 0, vc: 0, tgt: 0, mov: false, t: 0, t0: 0, tStop: -1, lost: 0, lost0: 0, eMax: 0, done: true, Mav: 0 });
  // нэг дэд алхам: профиль → бичил алхамын фазын гүйдэл → момент → хөдөлгөөн
  function stStep(s, h, q) {
    if (s.mov) { const rem = s.tgt - s.pc, dir = Math.sign(rem) || 1; s.vc = Math.min(s.vc + q.acc * h, q.fmax, Math.sqrt(2 * q.acc * Math.abs(rem))); s.pc += dir * Math.max(s.vc, 1) * h; if ((s.tgt - s.pc) * dir <= 0) { s.pc = s.tgt; s.vc = 0; s.mov = false; s.tStop = s.t; } }
    const qq = Math.floor(s.pc * q.ms + 1e-7) / q.ms, phi = qq * Math.PI / 2 + Math.PI / 4, aw = Math.abs(s.w), we = ST.Nr * aw;
    const Iav = Math.min(q.I, Math.max(0, q.U - ST.kt * aw) / Math.sqrt(ST.R * ST.R + (we * ST.L) ** 2)), c = Math.cos(phi), sn = Math.sin(phi);
    let ia, ib; if (q.ms === 1) { ia = Math.SQRT2 * Iav * c; ib = Math.SQRT2 * Iav * sn; } else if (q.ms === 2) { ia = Iav * (Math.abs(c) > 0.3 ? Math.sign(c) : 0); ib = Iav * (Math.abs(sn) > 0.3 ? Math.sign(sn) : 0); } else { ia = Iav * c; ib = Iav * sn; }
    const ne = ST.Nr * s.th; let Mm = ST.kt * (-ia * Math.sin(ne) + ib * Math.cos(ne)) - ST.Md * Math.sin(4 * ne) - ST.b * s.w;
    if (Math.abs(s.w) < 2e-3 && Math.abs(Mm) <= q.TL) s.w = 0; else { Mm -= q.TL * Math.sign(s.w || Mm); s.w += Mm / q.J * h; }
    s.w = clamp(fin(s.w), -3000, 3000); s.th += s.w * h; s.t += h; s.Iav = Iav;
    const er = (phi - ST.Nr * s.th) / TAU; s.lost = Math.round(er) * 4; s.err = (er - Math.round(er)) * 4;      // бүтэн алхамаар
  }
  const svPrm = () => { const Jl = SV.Jm * (+P.jls), Jset = SV.Jm * (1 + +P.jset / 100), vmax = +P.vmax / 60 * TAU, ta = +P.ta / 1000;
    return { J: SV.Jm + Jl, Jset, Kp: TAU * +P.kvp * Jset, Ti: +P.tvi / 1000, Kpp: +P.kpp, ff: +P.ff / 100, vmax, a: vmax / Math.max(0.005, ta), N: P.prof === "s" ? clamp(Math.round(+P.tf / 1000 / SV.Ts), 1, 1000) : 1, TL: +P.tls, inp: +P.inp, ac: 1 - Math.exp(-SV.h * TAU * SV.fc) }; };
  const newB = () => ({ th: 0, w: 0, T: 0, Tapp: 0, Tn: 0, integ: 0, wf: 0, thmP: 0, pr: 0, prP: 0, pc: 0, vr: 0, vcf: 0, tgt: 0, mov: false, fi: 0, fsum: 0, fN: 1, drain: 0, t: 0, k: 0, t0: 0, tEnd: -1, tSet: -1, tIn: -1, eMax: 0, ovs: 0, Tpk: 0, sat: 0, alm: "", Fc: SV.Fc, done: true, fb: new Float64Array(1024), t0p: 0, evd: false, almN: false });
  function svStep(v, h, q) {
    if (v.mov) { const rem = v.tgt - v.pr, dir = Math.sign(rem) || 1; v.vr = Math.min(v.vr + q.a * h, q.vmax, Math.sqrt(2 * q.a * Math.abs(rem))); v.pr += dir * Math.max(v.vr, 1e-3) * h; if ((v.tgt - v.pr) * dir <= 0) { v.pr = v.tgt; v.vr = 0; v.mov = false; } }
    if (++v.k >= 2) { v.k = 0;                                                     // хянагч T_s = 125 мкс
      if (v.fN !== q.N) { v.fb.fill(0); v.fsum = 0; v.fi = 0; v.fN = q.N; }
      const d = v.pr - v.prP; v.prP = v.pr; v.fsum += d - v.fb[v.fi]; v.fb[v.fi] = d; v.fi = (v.fi + 1) % v.fN; const dc = v.fsum / v.fN; v.pc += dc; v.vcf = dc / SV.Ts;
      // зогссоноос хойш шүүлтүүрийн урт (fN) дээж өнгөрвөл буфер хоосорсон — бутархай үлдэгдлийг (≈1e-12) тэглэж командыг зорилтод тавина
      if (!v.mov && d === 0) { if (++v.drain >= v.fN && (v.fsum !== 0 || v.pc !== v.tgt)) { v.fb.fill(0, 0, v.fN); v.fsum = 0; v.pc = v.tgt; v.vcf = 0; } } else v.drain = 0;
      const thm = Math.floor(v.th * SV.C / TAU) / SV.C * TAU, wr = (thm - v.thmP) / SV.Ts; v.thmP = thm; v.wf += (wr - v.wf) * (SV.Ts / (SV.Ts + 2e-4));
      const e = v.pc - thm, wref = q.Kpp * e + q.ff * v.vcf, ew = wref - v.wf;
      if (q.Ti > 0) v.integ = clamp(v.integ + ew * SV.Ts / q.Ti, -SV.Tmax / q.Kp, SV.Tmax / q.Kp);
      let Tr = q.Kp * (ew + v.integ); v.sat = Math.abs(Tr) > SV.Tmax; Tr = clamp(Tr, -SV.Tmax, SV.Tmax); if (v.alm) Tr = 0;
      v.Tapp = v.Tn; v.Tn = Tr;
    }
    v.T += (v.Tapp - v.T) * q.ac; v.Tpk = Math.max(v.Tpk, Math.abs(v.T));
    const Tf = (Math.abs(v.w) < 1e-3 && Math.abs(v.T - q.TL) <= v.Fc) ? null : v.Fc * Math.sign(v.w || (v.T - q.TL)) + SV.b * v.w;
    if (Tf === null) v.w = 0; else v.w += (v.T - q.TL - Tf) / q.J * h;
    v.w = clamp(fin(v.w), -1200, 1200); v.th += v.w * h; v.t += h;
    if (!v.alm && (Math.abs(v.pc - v.th) > 3 * TAU || Math.abs(v.w) > 1000)) v.alm = Math.abs(v.w) > 1000 ? "AL.хэт хурд" : "AL.байрлалын хазайлт хэтэрсэн";
  }
  // хөдөлгөөний шинжилгээ (бодит хугацаа ба офлайн хоёуланд)
  function svTrack(v, q) {
    const e = v.pc - v.th, cnt = SV.C / TAU, dir = Math.sign(v.tgt - v.t0p) || 1;
    if (!v.done) {
      v.eMax = Math.max(v.eMax, Math.abs(e) * cnt);
      if (!v.mov && v.pc === v.tgt) { if (v.tEnd < 0) v.tEnd = v.t; v.ovs = Math.max(v.ovs, (v.th - v.tgt) * dir * cnt);
        if (Math.abs(v.tgt - v.th) * cnt <= q.inp) { if (v.tIn < 0) v.tIn = v.t; if (v.t - v.tIn >= 0.01) { v.tSet = v.tIn - v.tEnd; v.done = true; } } else v.tIn = -1;
        if (v.t - v.tEnd > 1.5) { v.tSet = Infinity; v.done = true; } }
    }
  }
  function startA() { if (A.mov) return; const d = (A.lastDir = -(A.lastDir || -1)) * +P.dist * 200; A.tgt = Math.round(A.pc + d); A.mov = true; A.t0 = A.t; A.tStop = -1; A.lost0 = A.lost; A.done = false; A.eMax = 0; }
  function startB() { if (Bv.alm) { X.note("Серво ALM: «Тэглэх / ALM арилгах»", true); return; } if (!Bv.done) return; Bv.t0p = Bv.tgt; const d = (Bv.lastDir = -(Bv.lastDir || -1)) * +P.dist * TAU; Bv.tgt = Bv.tgt + d; Bv.mov = true;
    Object.assign(Bv, { t0: Bv.t, tEnd: -1, tSet: -1, tIn: -1, eMax: 0, ovs: 0, Tpk: 0, done: false, evd: false }); }
  function chartRun() { const st = P.ax === "st"; X.chartCfg({ x: "t, с", y: st ? "n, эрг/с · алдаа, бүтэн алхам" : "n, эрг/с · дагах алдаа, °", xr: null, yr: null, lines: [], type: "line",
    series: st ? [{ n: "Командын хурд", c: "#2563eb" }, { n: "Роторын хурд", c: "#e11d48" }, { n: "Ачааллын өнцөг, бүтэн алхам", c: "#16a34a" }] : [{ n: "Командын хурд", c: "#2563eb" }, { n: "Бодит хурд", c: "#e11d48" }, { n: "Дагах алдаа, °", c: "#16a34a" }] }); cmK = "run" + P.ax; }
  function pullout() {
    const q = stPrm(), pts = [], cur = [], fl = []; for (let f = 50; f <= 12000; f *= 1.18) fl.push(Math.round(f));
    for (const f of fl) { const w = f / 200 * TAU, Iav = Math.min(q.I, Math.max(0, q.U - ST.kt * w) / Math.sqrt(ST.R ** 2 + (ST.Nr * w * ST.L) ** 2)); const Mpo = ST.kt * Iav * (q.ms === 1 ? Math.SQRT2 : 1) - ST.b * w; pts.push([f, +Math.max(0, Mpo).toFixed(4)]); cur.push([f, +(Iav / 10).toFixed(4)]); }
    X.chartCfg({ x: "Алхамын давтамж f, бүтэн алхам/с", y: "M, Н·м · I ÷ 10, А", xr: null, yr: null, type: "line", lines: [{ y: q.TL, n: "M_ач", c: "#dc2626" }], series: [{ n: "Pull-out момент M_po(f)", c: "#2563eb" }, { n: "Фазын гүйдэл I(f) ÷ 10", c: "#16a34a" }] });
    X.plotSet(0, pts); X.plotSet(1, cur); cmK = "po"; const lim = pts.filter((p) => p[1] > q.TL * 1.3).pop();
    X.note(lim ? `M_po > 1.3·M_ач нөхцөлтэй хамгийн их давтамж ≈ ${lim[0]} алхам/с (${nf(lim[0] / 200, 1)} эрг/с)` : "Ачаалал pull-out моментоос их — гүйдэл/хүчдэлийг өсгө"); X.step(1);
  }
  function resScan() {
    const q = stPrm(), pts = [], h = 1e-4; let pk = [0, 0];
    for (let f = 40; f <= 640; f += 20) {
      const s = newA(), th0 = s.th; s.mov = false; let lo = 1e9, hi = -1e9; const n = Math.round(0.6 / h);
      for (let k = 0; k < n; k++) { s.pc = s.t < 0.05 ? f * s.t * s.t / 0.1 : f * (s.t - 0.025); stStep(s, h, q); if (s.t > 0.35) { const d = (s.th - th0) * 200 / TAU - s.pc; lo = Math.min(lo, d); hi = Math.max(hi, d); } }
      const lostF = s.lost !== 0, a = +(Math.min((hi - lo) / 2, 2) * 1.8).toFixed(3); pts.push([f, lostF ? 3.6 : a]); if (a > pk[1]) pk = [f, a];
    }
    const fn = Math.sqrt(ST.Nr * ST.kt * q.I * (q.ms === 1 ? Math.SQRT2 : 1) / q.J) / TAU;
    X.chartCfg({ x: "Тогтмол алхамын давтамж f, алхам/с", y: "Ачааллын өнцгийн хэлбэлзэл, ° (3.6 = алхам алдсан)", xr: null, yr: null, type: "both", lines: [{ x: fn, n: "f_n", c: "#7c3aed" }], series: [{ n: `Хэлбэлзэл (${q.ms === 1 ? "бүтэн" : q.ms === 2 ? "хагас" : "1/" + q.ms} алхам)`, c: "#e11d48" }] });
    X.plotSet(0, pts); cmK = "res"; X.note(`Онолын хувийн давтамж f_n = √(N_r·k_t·I/J)/2π ≈ ${nf(fn, 0)} Гц; хамгийн их хэлбэлзэл ${pk[0]} алхам/с-д`); X.step(2);
  }
  function repeat10() {
    const st = P.ax === "st", r = rng(seed + 17), out = [];
    if (st) { const q = stPrm(), s = newA(), h = 5e-5; let lostT = 0;
      // синхрон симуляцын хэмжээг хязгаарла (h = 50 мкс → 120 с ≈ 2.4 сая алхам): f_max бага, урт их үед таб гацахаас сэргийлнэ
      const est = 10 * (+P.dist * 200 / Math.max(1, q.fmax) + q.fmax / Math.max(1, q.acc) + 0.15);
      if (!(est <= 120)) { X.note(`10 удаагийн давталт ≈ ${nf(est, 0)} с симуляц шаардана (≤ 120 с) — f_max-ийг өсгө эсвэл хөдөлгөөний уртыг богиносго`, true); return; }
      for (let m = 0; m < 10; m++) { const qq = Object.assign({}, q, { TL: q.TL * (1 + 0.2 * r.g()) }); s.tgt = Math.round(s.pc + (m % 2 ? -1 : 1) * +P.dist * 200); s.mov = true; const l0 = s.lost; let g = 0;
        while ((s.mov || g < 0.15) && g < 6) { stStep(s, h, qq); if (!s.mov) g += h; }
        lostT += Math.abs(s.lost - l0); out.push(s.err * 1.8); }
      const mu = out.reduce((a, b) => a + b, 0) / 10, sd = Math.sqrt(out.reduce((a, b) => a + (b - mu) ** 2, 0) / 9), la = Math.asin(clamp(q.TL / (ST.kt * q.I * (q.ms === 1 ? Math.SQRT2 : 1)), 0, 1)) / ST.Nr / D2R;
      X.row(["A алхамт ×10", `1/${q.ms}`, +P.fmax, +P.acc, "—", lostT, +(Math.abs(mu)).toFixed(3), +sd.toFixed(3), "—", "—", "—"]);
      X.result(`<b>Алхамт: 10 хөдөлгөөн.</b> Нийт алдсан алхам <b>${lostT}</b>; зогсолтын байрлалын алдаа (ачааллын өнцөг) дундаж ${nf(Math.abs(mu), 3)}°, σ = ${nf(sd, 3)}°. Онолоор статик ачааллын өнцөг Δθ = asin(M_ач/M_амп)/N_r ≈ ${nf(la, 3)}° — бичил алхамын нягтралаас (${nf(1.8 / q.ms, 3)}°) ${la > 1.8 / q.ms ? "их тул нарийвчлалыг ачаалал хязгаарлана" : "бага"}.`);
    } else { const q = svPrm(), v = newB(); v.lastDir = -1; const fin_ = [], tsl = [];
      for (let m = 0; m < 10; m++) { v.Fc = SV.Fc * (1 + 0.3 * r.g()); v.t0p = v.tgt; v.tgt += (m % 2 ? -1 : 1) * +P.dist * TAU; v.mov = true; Object.assign(v, { tEnd: -1, tSet: -1, tIn: -1, eMax: 0, ovs: 0, done: false }); let k = 0;
        while (!v.done && k++ < 4e5) { svStep(v, SV.h, q); svTrack(v, q); } for (let j = 0; j < 1600; j++) svStep(v, SV.h, q);
        fin_.push((v.th - v.tgt) * SV.C / TAU); tsl.push(v.tSet); if (v.alm) break; }
      const mu = fin_.reduce((a, b) => a + b, 0) / fin_.length, sd = Math.sqrt(fin_.reduce((a, b) => a + (b - mu) ** 2, 0) / Math.max(1, fin_.length - 1)), tsm = Math.max(...tsl);
      X.row(["B серво ×10", P.prof === "s" ? `S ${P.tf} мс` : "трапец", +P.vmax, +P.ta, `${P.kpp}/${P.kvp}/${P.tvi}`, "—", +mu.toFixed(1), +sd.toFixed(2), Number.isFinite(tsm) ? +(tsm * 1000).toFixed(1) : "∞", "—", v.alm || "—"]);
      X.result(`<b>Серво: 10 хөдөлгөөн</b> (үрэлт ±30 % санамсаргүй). Эцсийн байрлалын алдаа дундаж ${nf(mu, 1)} тоо, σ = ${nf(sd, 2)} тоо (${nf(sd * 360 / SV.C * 3600, 1)}″); тогтох хугацааны max ${Number.isFinite(tsm) ? nf(tsm * 1000, 1) + " мс" : "∞ (цонхонд орсонгүй)"}.` + (v.alm ? ` <b style="color:#b91c1c">${esc(v.alm)}</b>` : "") + " Давтагдах нарийвчлал = ±3σ ≈ " + nf(3 * sd, 1) + " тоо.");
    }
    X.step(5);
  }
  function evalMove(st) {
    if (st) { const T_ = A.tStop - A.t0, lost = Math.abs(A.lost - A.lost0), ok = !lost && T_ <= 0.6 && +P.tl >= 0.2;
      X.row(["A алхамт", `1/${stPrm().ms}`, +P.fmax, +P.acc, `${P.ub} В, ${P.cur} %`, lost, +(Math.abs(A.err) * 1.8).toFixed(3), "—", "—", +T_.toFixed(3), lost ? "алхам алдсан" : "OK"]);
      X.result(`<b>Алхамт мотор:</b> ${+P.dist} эрг, ${nf(T_, 3)} с; алдсан алхам <b>${lost}</b>${lost ? " (4-ийн үржвэр — ротор нэг шүдээр гулссан)" : ""}; зогсолтын ачааллын өнцөг ${nf(Math.abs(A.err) * 1.8, 3)}°. ` +
        `Даалгавар (M_ач ≥ 0.2 Н·м, 5 эрг ≤ 0.6 с, алдалтгүй): ${okc(ok && +P.dist >= 5)}.`); if (!lost) X.step(3); }
    else { const q = svPrm(), ok = Bv.tSet <= 0.03 && Bv.ovs <= q.inp && !Bv.alm && !Bv.sat;
      X.row(["B серво", P.prof === "s" ? `S ${P.tf} мс` : "трапец", +P.vmax, +P.ta, `${P.kpp}/${P.kvp}/${P.tvi}`, "—", Math.round(Bv.eMax), Math.round(Math.max(0, Bv.ovs)), Number.isFinite(Bv.tSet) ? +(Bv.tSet * 1000).toFixed(1) : "∞", +(Bv.tEnd - Bv.t0).toFixed(3), Bv.alm || (Bv.sat ? "M ханасан" : "OK")]);
      X.result(`<b>Серво:</b> дагах алдааны max <b>${Math.round(Bv.eMax)}</b> тоо (${nf(Bv.eMax * 360 / SV.C, 2)}°), хэт гаралт ${Math.round(Math.max(0, Bv.ovs))} тоо, тогтох хугацаа t_s = <b>${Number.isFinite(Bv.tSet) ? nf(Bv.tSet * 1000, 1) + " мс" : "∞"}</b> (цонх ±${q.inp}), M_оргил ${nf(Bv.Tpk, 2)} Н·м. ` +
        `Тогтмол хурдны онолын дагах алдаа (FF-гүй) e = ω/K_pp ≈ ${Math.round(q.vmax / q.Kpp * SV.C / TAU)} тоо. J_тох/J_бодит = ${nf(q.Jset / q.J, 2)} → хурдны контурын бодит зурвас ≈ ${nf(+P.kvp * q.Jset / q.J, 0)} Гц. Даалгавар (t_s ≤ 30 мс, хэт гаралт ≤ цонх, ханалтгүй): ${okc(ok)}.`); if (ok) X.step(4); }
  }
  function screens() {
    const q = stPrm(), a = [`1/${q.ms} ${nf(q.I, 1)}А ${P.ub}В`, `${nf(A.vc, 0)} алх/с`, `алдсан ${Math.abs(A.lost - A.lost0)}`], b = [Bv.alm ? Bv.alm.slice(0, 14) : `n ${nf(Bv.w * 60 / TAU, 0)}`, `e ${Math.round((Bv.pc - Bv.th) * SV.C / TAU)}`, `M ${nf(Bv.T, 2)}`];
    const ka = a.join("|"), kb = b.join("|"); if (ka !== scrK[0]) { scrK[0] = ka; drA.scr.set(a); } if (kb !== scrK[1]) { scrK[1] = kb; drB.scr.set(b); }
  }
  let tPl = 0;
  const I = {
    title: "Алхамт ба серво хөтлөгч: бичил алхам, момент–давтамж, резонанс, алхам алдалт; байрлал–хурд–гүйдлийн каскад, S профиль, дагах алдаа",
    goal: "<b>A тэнхлэг</b> — гибрид алхамт мотор, хөтлөгч, заагч диск, соронзон тоормос: алхамын горим (бүтэн/хагас/бичил), фазын гүйдэл, тэжээлийн хүчдэл, хурдатгалын налууг сонгож <b>момент–давтамжийн (pull-out) муруй</b>, <b>резонанс</b>, <b>алхам алдалт</b>-ыг олно. <b>B тэнхлэг</b> — AC серво: <b>байрлалын P, хурдны PI</b> контурын өсгөлт, <b>инерцийн харьцааны тохиргоо</b>, урьдчилсан хурд (FF), <b>трапец ба S профиль</b>-ыг тааруулж <b>дагах алдаа, хэт гаралт, тогтох хугацаа, давтагдах нарийвчлал</b>-ыг хэмжинэ.",
    kit: ["Хоёр фазын гибрид алхамт мотор 1.8° (NEMA 23 төст, M_h 1.2 Н·м)", "Бичил алхамт chopper хөтлөгч 24/48/80 В, 1…1/32", "Соронзон нунтгийн тоормос, заагч диск", "AC серво мотор 200 Вт, 17 бит абсолют энкодер, сольж болох маховик", "Серво өсгөгч (каскад P–PI–гүйдэл, FF, хөдөлгөөнт дунджийн шүүлтүүр)", "Хөдөлгөөний удирдлагын программ (профиль үүсгэгч, осциллограф)"],
    theory: "<p><b>Алхамт мотор</b>: нэг бүтэн алхам 360°/(4·N_r) = 1.8°. Фазын гүйдэл i_a = I·cos φ, i_b = I·sin φ (бичил алхам) үед момент M = k_t·I·sin(φ − N_r·θ) − M_детент·sin(4N_r·θ) — ротор φ/N_r-д татагдана; ачаалалд <b>ачааллын өнцөг</b> Δθ = asin(M_ач/M_амп)/N_r. Бүтэн алхам (2 фаз) M_амп = M_h, синус бичил алхамд ≈ 0.71·M_h; хагас алхамд момент 0.71↔1 савална. <b>Хурдад</b> гүйдэл I = (U − k_t·ω)/√(R² + (N_r·ω·L)²)-оор хязгаарлагдаж момент буурна → <b>pull-out</b> муруй; хүчдэл өсгөхөд өндөр хурдны момент нэмэгдэнэ. Ачаалал > M_po эсвэл хэт хурдатгалд ротор 4 бүтэн алхмын үржвэрээр (нэг шүд) <b>алхам алдана</b> — нээлттэй контурт хөтлөгч мэдэхгүй.</p>" +
      "<p><b>Резонанс</b>: f_n = (1/2π)·√(N_r·M_амп/J). Алхамын давтамж f_n-д (ба түүний 1/2, 1/3-д) ойр үед бүтэн алхамын импульс роторыг хүчтэй хэлбэлзүүлж алхам алдуулна; бичил алхам өдөөлтийг багасгана, ачааны инерци f_n-ийг бууруулна, механик чийгшүүлэгч ба хурдатгалаар резонансын бүсийг хурдан давна.</p>" +
      "<p><b>Серво каскад</b>: ω_ref = K_pp·e_θ + K_FF·ω_cmd; M_ref = K_vp·(e_ω + ∫e_ω dt/T_vi), K_vp = 2π·f_v·J_тох; гүйдлийн контур ≈ 1-р эрэмбийн хоцрогдол (1 кГц), T_s = 125 мкс, 17 бит энкодерын квантчлал. J_тох = J_m·(1 + n%/100) бодит J-ээс бага бол зурвас f_v·J_тох/J болж удаашрах, их бол хэлбэлзэл/тогтворгүй. FF-гүй тогтмол хурдны <b>дагах алдаа</b> e = ω/K_pp; FF 100 % үед ≈ 0 (хэт гаралтын эрсдэлтэй). Тааруулах дараалал: эхлээд хурдны контур (f_v-г хэлбэлзэл гартал өсгөж 70 % болгох, T_vi ≈ 4/(2π·f_v)…), дараа нь K_pp ≈ f_v·2π/4…/6.</p>" +
      "<p><b>Профиль</b>: трапец — хурдатгал үсрэлттэй (jerk → ∞) тул механикийг өдөөнө. <b>S профиль</b>: хурдны командыг T_f урттай хөдөлгөөнт дунджаар шүүнэ → хурдатгал шугаман өөрчлөгдөж (jerk = a/T_f), хөдөлгөөний хугацаа T_f-ээр уртсах ч үлдэгдэл хэлбэлзэл ба хэт гаралт буурна. <b>Тогтох хугацаа</b> t_s — командын төгсгөлөөс байрлалын цонхонд (in-position) тогтвортой орох хүртэл.</p>",
    safety: "Хөдөлгөөнт эд анги (диск, маховик, муфт) хашлагатай байх; эргэлтийн үед гар, үс, хувцас ойртуулахгүй. Серво өсгөгчийг тохируулахдаа өсгөлтийг багаас эхэлж аажмаар өсгөнө — тогтворгүй контур маховикийг хүчтэй савлуулна; аваарын зогсолт (STO) ажиллагаатай эсэхийг эхлээд шалга. Алхамт мотор ба хөтлөгч 80 °C хүртэл халдаг. Тоормосны дулааныг хянана.",
    steps: ["A: pull-out муруйг 24 ба 48 В-д байгуулж ачааны момент M_ач-тай харьцуулна", "A: бүтэн ба бичил алхамд резонансын скан хийж f_n-ийг олно", "A: 5 эргэлтийг ачаалалтай (≥ 0.2 Н·м) ≤ 0.6 с-д алхам алдалгүй гүйцэтгэх хурд, хурдатгал, горимыг олно", "B: J-ийн тохиргоо, хурдны ба байрлалын контурыг тааруулж t_s ≤ 30 мс, хэт гаралтгүй болгоно", "B: FF ба S профилийн нөлөөг дагах алдаа, тогтох хугацаагаар харьцуулна", "10 удаагийн давталтаар давтагдах нарийвчлалыг (σ) тодорхойлно"],
    params: [
      { k: "ax", n: "Идэвхтэй тэнхлэг", opts: [["st", "A — алхамт мотор"], ["sv", "B — серво мотор"]], v: "st" },
      { k: "slow", n: "Харах хурд", opts: [[1, "Бодит хугацаа"], [0.2, "×0.2 удаашруулах"], [0.05, "×0.05 удаашруулах"]], v: 1 },
      { k: "dist", n: "Хөдөлгөөний урт", u: "эрг", min: 0.25, max: 20, step: 0.25, v: 5 },
      { k: "ms", n: "A: алхамын горим", opts: [[1, "Бүтэн алхам (2 фаз)"], [2, "Хагас алхам"], [4, "1/4 бичил"], [8, "1/8 бичил"], [16, "1/16 бичил"], [32, "1/32 бичил"]], v: 16 },
      { k: "cur", n: "A: фазын гүйдэл (I_r = 2.8 А)", u: "%", min: 30, max: 120, step: 5, v: 100 },
      { k: "ub", n: "A: хөтлөгчийн тэжээл", opts: [[24, "24 В"], [48, "48 В"], [80, "80 В"]], v: 24 },
      { k: "fmax", n: "A: хамгийн их давтамж", u: "алхам/с", min: 100, max: 8000, step: 50, v: 2000 },
      { k: "acc", n: "A: хурдатгал", u: "алхам/с²", min: 1000, max: 100000, step: 1000, v: 20000 },
      { k: "tl", n: "A: тоормосны момент M_ач", u: "Н·м", min: 0, max: 1, step: 0.02, v: 0.2 },
      { k: "jl", n: "A: ачааны инерци", opts: MO_JL, v: 0.3e-4 },
      { k: "prof", n: "B: профиль", opts: [["trap", "Трапец"], ["s", "S (хөдөлгөөнт дунджийн шүүлтүүр)"]], v: "trap" },
      { k: "vmax", n: "B: хамгийн их хурд", u: "эрг/мин", min: 100, max: 3000, step: 50, v: 2000 },
      { k: "ta", n: "B: хурдатгалын хугацаа t_a", u: "мс", min: 10, max: 500, step: 5, v: 100 },
      { k: "tf", n: "B: S шүүлтүүрийн хугацаа T_f", u: "мс", min: 1, max: 100, step: 1, v: 20 },
      { k: "kpp", n: "B: байрлалын өсгөлт K_pp", u: "1/с", min: 5, max: 300, step: 5, v: 40 },
      { k: "kvp", n: "B: хурдны контурын зурвас f_v", u: "Гц", min: 5, max: 500, step: 5, v: 40 },
      { k: "tvi", n: "B: интеграл хугацаа T_vi", u: "мс", min: 0.5, max: 100, step: 0.5, v: 20 },
      { k: "jset", n: "B: инерцийн харьцааны тохиргоо", u: "%", min: 0, max: 3000, step: 50, v: 0 },
      { k: "jls", n: "B: бодит ачааны инерци J_L/J_m", opts: [[0, "0 (мотор л)"], [2, "2"], [5, "5"], [10, "10"], [30, "30"]], v: 5 },
      { k: "ff", n: "B: урьдчилсан хурд FF", u: "%", min: 0, max: 100, step: 5, v: 0 },
      { k: "tls", n: "B: тогтмол ачааны момент", u: "Н·м", min: 0, max: 1, step: 0.05, v: 0 },
      { k: "inp", n: "B: байрлалын цонх (in-position)", u: "тоо", min: 1, max: 200, step: 1, v: 20 },
    ],
    actions: [{ k: "move", n: "Хөдлөх (± урт)", icon: "play", pri: true }, { k: "po", n: "Pull-out муруй (A)", icon: "eye" }, { k: "res", n: "Резонансын скан (A)", icon: "timer" },
      { k: "rep", n: "10 удаа давтах", icon: "reset" }, { k: "home", n: "Тэглэх / ALM арилгах", icon: "stop" }],
    chart: { x: "t, с", y: "n, эрг/с · алдаа, бүтэн алхам", type: "line", series: [{ n: "Командын хурд", c: "#2563eb" }, { n: "Роторын хурд", c: "#e11d48" }, { n: "Ачааллын өнцөг, бүтэн алхам", c: "#16a34a" }] },
    cols: ["Тэнхлэг", "Горим / профиль", "f_max алх/с · n эрг/мин", "Хурдатгал", "Тохиргоо (U, I | K_pp/f_v/T_vi)", "Алдсан алхам", "Алдаа: ° | тоо", "Хэт гаралт / σ", "t_s, мс", "Хөдөлгөөн, с", "Төлөв"],
    view: { pos: [0, 6.2, 12.8], target: [0, 1.5, 0] },
    reset() { seed = newSeed(); rs = rng(seed); A = newA(); Bv = newB(); S = { t: 0 }; { const r = 0.45 + 0.17 * Math.sqrt(+P.jls); svFly.scale.set(r, 1, r); svFly.visible = +P.jls > 0; } tPl = 0; cmK = ""; chartRun(); X.plotClear(); X.result(null); scrK = ["", ""]; },
    onParam(k) {
      if (k === "ax") { chartRun(); X.plotClear(); lbA.set(P.ax === "st" ? "▶ A — алхамт" : "A — алхамт"); lbB.set(P.ax === "sv" ? "▶ B — серво" : "B — серво"); }
      if (k === "jls") { const r = 0.45 + 0.17 * Math.sqrt(+P.jls); svFly.scale.set(r, 1, r); svFly.visible = +P.jls > 0; }
      if (["kpp", "kvp", "tvi", "jset", "ff"].includes(k)) X.step(4);
    },
    onAction(k) {
      const st = P.ax === "st";
      if (k === "move") { if (!cmK.startsWith("run") || cmK !== "run" + P.ax) chartRun(); X.plotClear(); tPl = 0; st ? startA() : startB(); }
      else if (k === "po") pullout();
      else if (k === "res") resScan();
      else if (k === "rep") repeat10();
      else if (k === "home") { if (st) { A = newA(); } else { Bv = newB(); } X.note(st ? "A тэглэгдэв" : "B тэглэгдэж ALM арилав"); }
      X.sync();
    },
    tick(dt) {
      if (!A) return; dt = Math.min(0.05, dt); const sim = dt * (+P.slow || 1);
      const qa = stPrm(); let n = Math.ceil(sim / 5e-5); const ha = sim / n; for (let j = 0; j < n; j++) stStep(A, ha, qa);
      const qb = svPrm(); n = Math.max(1, Math.round(sim / SV.h)); for (let j = 0; j < n; j++) { svStep(Bv, SV.h, qb); svTrack(Bv, qb); }
      stD.rotation.z = -(A.th - Math.PI / 4 / ST.Nr) % TAU; svD.rotation.z = -Bv.th % TAU;
      if (A.mov === false && !A.done && A.tStop >= 0 && A.t - A.tStop > 0.15) { A.done = true; evalMove(true); }
      if (!Bv.done || Bv.mov) {} else if (Bv.t0 >= 0 && Bv.tEnd >= 0 && !Bv.evd) { Bv.evd = true; evalMove(false); }
      if (Bv.alm && !Bv.almN) { Bv.almN = true; X.note("Серво: " + Bv.alm + " — өсгөлт/инерцийн тохиргоог шалга", true); }
      if (g10(dt) && cmK === "run" + P.ax) { const st = P.ax === "st", busy = st ? (A.mov || !A.done) : !Bv.done;
        if (busy) { tPl += 0.1; const tt = +(st ? A.t - A.t0 : Bv.t - Bv.t0).toFixed(3);
          if (st) { X.plot(0, tt, +(A.vc / 200).toFixed(3)); X.plot(1, tt, +(A.w / TAU).toFixed(3)); X.plot(2, tt, +A.err.toFixed(3)); }
          else { X.plot(0, tt, +(Bv.vcf / TAU).toFixed(3)); X.plot(1, tt, +(Bv.w / TAU).toFixed(3)); X.plot(2, tt, +((Bv.pc - Bv.th) / D2R).toFixed(3)); } } }
      if (g5(dt)) screens();
    },
    read() {
      if (!A) return []; const q = svPrm();
      return [["A: команд / ротор", `${nf(A.pc / 200, 3)} / ${nf((A.th - Math.PI / 4 / ST.Nr) / TAU, 3)}`, "эрг"], ["A: хурд", nf(A.w / TAU * 200, 0), "алхам/с"], ["A: фазын гүйдэл (хүчдэлийн хязгаартай)", nf(A.Iav || 0, 2), "А"],
        ["A: ачааллын өнцөг", nf((A.err || 0) * 1.8, 3), "°"], ["A: алдсан алхам (энэ хөдөлгөөн)", String(Math.abs(A.lost - A.lost0))], ["B: хурд", nf(Bv.w * 60 / TAU, 0), "эрг/мин"],
        ["B: дагах алдаа", String(Math.round((Bv.pc - Bv.th) * SV.C / TAU)), "тоо"], ["B: момент M", nf(Bv.T, 3), "Н·м"], ["B: J_тох / J_бодит", nf(q.Jset / q.J, 2)], ["B: t_s (сүүлийн)", Bv.tSet >= 0 ? (Number.isFinite(Bv.tSet) ? nf(Bv.tSet * 1000, 1) : "∞") : "—", "мс"], ["B: төлөв", Bv.alm || (Bv.mov ? "хөдөлж байна" : "зогссон")]];
    },
    busy: () => !!A && (A.mov || Bv.mov || !Bv.done),
    snap: () => A && ({ a: { pc: A.pc, th: A.th, tgt: A.tgt, lastDir: A.lastDir || 0 }, b: { th: Bv.th, tgt: Bv.tgt, pc: Bv.pc, pr: Bv.pr, alm: Bv.alm, lastDir: Bv.lastDir || 0 }, seed }),
    load(s) {
      if (!s || !s.a || !s.b) return; seed = num(s.seed, 0, 2 ** 31, 1) >>> 0; A = newA(); Bv = newB();
      A.pc = Math.round(num(s.a.pc, -1e6, 1e6, 0)); A.tgt = A.pc; A.th = num(s.a.th, -1e5, 1e5, A.th); A.lastDir = +s.a.lastDir < 0 ? -1 : 1;
      const tg = num(s.b.tgt, -1e5, 1e5, 0); Bv.tgt = Bv.pc = Bv.pr = Bv.prP = tg; Bv.th = num(s.b.th, -1e5, 1e5, tg); Bv.thmP = Bv.th; Bv.alm = ["", "AL.хэт хурд", "AL.байрлалын хазайлт хэтэрсэн"].includes(s.b.alm) ? s.b.alm : ""; Bv.lastDir = +s.b.lastDir < 0 ? -1 : 1;
    },
    dispose() {},
  };
  return I;
};

/* ======================= mps — модульт үйлдвэрлэлийн 4 станц: handshake, хугацааны диаграмм, RFID чиглүүлэлт, захиалга ======================= */
// станцын үндсэн хугацаа, с (сургалтын): тараах, шалгах, боловсруулах (хувилбараар), эрэмбэлэх; дамжуулалт
const MP_ST = [{ n: "Тараах", x: -5.4, t: 4 }, { n: "Шалгах", x: -1.8, t: 5 }, { n: "Боловсруулах", x: 1.8, t: { R: 8, B: 10, S: 6 } }, { n: "Эрэмбэлэх", x: 5.4, t: 3 }];
const MP_TX = 2.5, MP_VAR = { R: ["Улаан", "#dc2626"], B: ["Хар", "#27272a"], S: ["Мөнгөлөг", "#cbd5e1"] }, MP_VK = ["R", "B", "S"];
const MP_ORD = { a: { n: "A: 6 улаан, 4 хар, 4 мөнгөлөг", c: { R: 6, B: 4, S: 4 } }, b: { n: "B: 3 улаан, 3 хар, 3 мөнгөлөг", c: { R: 3, B: 3, S: 3 } }, c: { n: "C: 10 улаан, 2 хар, 2 мөнгөлөг", c: { R: 10, B: 2, S: 2 } } };
const MP_SEQ = [["batch", "Багцаар (R…R B…B S…S)"], ["mix", "Холимог (R B S R B S …)"], ["lvl", "Тэгшитгэсэн (2-оор: RR BB SS RR …)"]];
const MP_HS = [["4ph", "4 фаз REQ/ACK (бүрэн)"], ["req", "Зөвхөн REQ (ACK холбоогүй)"], ["none", "Дохиогүй (хугацаагаар)"]], MP_HK = MP_HS.map((h) => h[0]);
const MP_RULE = [["R", "Улаан, OK"], ["B", "Хар, OK"], ["S", "Мөнгөлөг, OK"], ["NG", "Гологдол (NG)"], ["OK", "Бүх OK"], ["-", "— (дүрэмгүй)"]], MP_RK = MP_RULE.map((r) => r[0]);
const MP_SC = { WI: ["хүлээж (өлсгөлөн)", "#94a3b8"], PR: ["ажиллаж", "#16a34a"], CH: ["тохируулга", "#7c3aed"], WO: ["блоклогдсон", "#f59e0b"], XF: ["дамжуулж", "#2563eb"], WA: ["ACK↓ хүлээж", "#fb923c"], AL: ["аваар", "#dc2626"] };
const MP_NP = 16;
M.mps = (X) => {
  const P = X.p, ust = { box: null }, g5 = gate(5), g10 = gate(10), g2 = gate(2);
  let W = null, uiK = {}, seed = newSeed(), dK = "", quiet = false;
  X.add(X.box(15.6, 0.04, 6.4, "#334155", { r: 0.9 }), 0, 0, 0);
  const lampM = [], mech = {};
  MP_ST.forEach((s, k) => {
    const g = new T.Group(); g.position.set(s.x, 0, 0); X.g.add(g);
    [[-1.3, -0.9], [1.3, -0.9], [-1.3, 0.9], [1.3, 0.9]].forEach(([x, z]) => g.add(at(X.box(0.12, 0.78, 0.12, "#94a3b8", { m: 0.6 }), x, 0.02, z)));
    g.add(at(X.rbox(2.9, 0.1, 2.0, 0.03, "#cbd5e1", { m: 0.5, r: 0.35 }), 0, 0.8, 0));
    const tw = new T.Group(); tw.position.set(1.2, 0.9, -0.8); g.add(tw); tw.add(X.cyl(0.03, 0.03, 0.5, "#475569"));
    lampM[k] = ["#22c55e", "#f59e0b", "#ef4444"].map((c, j) => { const m = own(X, c, { e: c, ei: 0, r: 0.3 }); tw.add(at(X.cyl(0.08, 0.08, 0.16, m), 0, 0.5 + (2 - j) * 0.17, 0)); return m; });
    X.tag(g, `Станц ${k + 1} — ${s.n}: ${["сэтгүүлээс түлхэгч + эргэх гар", "өндрийн мэдрэгч, өргөгч, өнгө/материалын мэдрэгч, RFID бичигч", "4 байрлалт эргэдэг ширээ, өрөм (хувилбараар программ)", "тууз, RFID уншигч, 3 сэлгүүр ба суваг"][k]}`);
    const t = X.text(`${k + 1}. ${s.n}`, { w: 1.3, size: 56, color: "#0f172a", bg: "#f1f5f9" }); t.position.set(0, 0.55, 1.01); g.add(t);
    if (k < 3) X.add(X.box(0.95, 0.05, 0.42, "#18181b", { r: 0.8 }), s.x + 1.8, 0.82, 0.2);
    if (k === 0) { const mg = X.cyl(0.27, 0.27, 1.5, X.glass(), { open: true }); mg.position.set(-0.7, 0.85, -0.35); g.add(mg); mech.arm = new T.Group(); mech.arm.position.set(-0.1, 0.85, -0.2); g.add(mech.arm);
      mech.arm.add(at(X.cyl(0.08, 0.08, 0.5, "#475569"), 0, 0, 0)); mech.arm.add(at(X.box(0.9, 0.08, 0.12, "#64748b", { m: 0.5 }), 0.45, 0.5, 0)); mech.arm.add(at(X.cyl(0.07, 0.09, 0.15, "#111827"), 0.85, 0.35, 0)); }
    if (k === 1) { mech.lift = at(X.box(0.6, 0.08, 0.6, "#0891b2", { m: 0.4 }), 0, 0.85, 0.2); g.add(mech.lift); g.add(at(X.box(0.1, 1.1, 0.1, "#475569"), -0.5, 0.85, 0.2)); g.add(at(X.box(0.3, 0.12, 0.16, "#f59e0b"), -0.35, 1.7, 0.2)); }
    if (k === 2) { mech.tab = new T.Group(); mech.tab.position.set(0, 0.86, 0.2); g.add(mech.tab); mech.tab.add(X.cyl(0.75, 0.75, 0.08, "#64748b", { m: 0.5 })); for (let i = 0; i < 4; i++) mech.tab.add(at(X.cyl(0.14, 0.14, 0.02, "#1f2937"), Math.cos(i * Math.PI / 2) * 0.5, 0.08, Math.sin(i * Math.PI / 2) * 0.5));
      g.add(at(X.box(0.15, 1.6, 0.15, "#475569"), 0.5, 0.85, -0.5)); g.add(at(X.box(0.6, 0.12, 0.15, "#475569"), 0.25, 2.3, -0.5)); mech.drill = at(X.cyl(0.07, 0.07, 0.6, "#d1d5db", { m: 0.8 }), 0, 1.65, -0.5); g.add(mech.drill); }
    if (k === 3) { g.add(at(X.box(2.4, 0.06, 0.42, "#18181b", { r: 0.8 }), 0, 0.86, 0.2)); const rf = at(X.box(0.45, 0.25, 0.3, "#1d4ed8"), -0.85, 0.92, -0.25); g.add(rf); X.tag(rf, "RFID уншигч/бичигч (13.56 МГц): хувилбар ба шалгалтын үр дүнг тавиурын шошгоос уншина");
      mech.flap = [0, 1, 2].map((j) => { const f = new T.Group(); f.position.set(-0.3 + j * 0.6, 0.92, 0.42); g.add(f); f.add(at(X.box(0.04, 0.15, 0.5, "#f59e0b"), 0, 0, -0.25)); const ch = at(X.box(0.42, 0.06, 0.9, "#a1a1aa"), -0.3 + j * 0.6, 0.55, 1.4); ch.rotation.x = 0.35; g.add(ch);
        const tl = X.text(String(j + 1), { w: 0.24, size: 64, color: "#0f172a" }); tl.position.set(-0.3 + j * 0.6, 0.2, 1.88); g.add(tl); return f; });
      g.add(at(X.box(0.55, 0.4, 0.6, "#52525b"), 1.6, 0.4, 0.2)); }
  });
  const pim = new T.InstancedMesh(new T.CylinderGeometry(0.17, 0.17, 0.22, 20), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.3 }), MP_NP); pim.castShadow = true; X.g.add(pim);
  const mon = X.monitor({ w: 6.4, h: 2.6 }); X.add(mon.g, 0, 0.04, -2.5); X.tag(mon.g, "HMI: станц хоорондын handshake ба төлөвийн хугацааны диаграмм");
  const _o = new T.Object3D(), _c = new T.Color(), cv = MP_VK.reduce((o, v) => ((o[v] = X.col(MP_VAR[v][1])), o), {});
  const hs = (i) => MP_HK.includes(P["h" + (i + 1)]) ? P["h" + (i + 1)] : "4ph";
  const rule = (j) => MP_RK.includes(P["r" + (j + 1)]) ? P["r" + (j + 1)] : "-";
  function build() {
    const o = MP_ORD[P.ord] || MP_ORD.a, seq = [], cnt = Object.assign({}, o.c), r = rng(seed);
    if (P.seq === "batch") MP_VK.forEach((v) => { for (let i = 0; i < cnt[v]; i++) seq.push(v); });
    else { const blk = P.seq === "lvl" ? 2 : 1; while (seq.length < o.c.R + o.c.B + o.c.S) for (const v of MP_VK) for (let i = 0; i < blk && cnt[v] > 0; i++) { seq.push(v); cnt[v]--; } }
    const parts = seq.slice(0, MP_NP).map((v, i) => ({ v, ng: r() < 0.12, loc: "mag", k: 0, p: 0, ch: -1, tag: null, x0: 0, f: 1 + 0.08 * r.g(), id: i }));
    W = { t: 0, run: false, done: false, parts, mag: parts.map((p) => p.id), st: MP_ST.map(() => ({ s: "WI", t: 0, part: -1, last: "", w: 0, sum: { WI: 0, PR: 0, CH: 0, WO: 0, XF: 0, WA: 0, AL: 0 }, alm: "", co: 0 })),
      IF: [0, 1, 2].map(() => ({ req: 0, ack: 0, rsv: 0, got: 0 })), inb: [[], [], [], []], chutes: [[], [], [], []], lost: 0, coll: 0, dead: 0, mis: 0, out: 0, fault: -1, tl: [[], [], [], [], [], [], [], [], [], []], cum: [] };
    W.st.forEach((s, k) => rec(6 + k, "WI"));
  }
  function rec(ch, v) { const a = W.tl[ch], l = a.length; if (l && a[l - 1][1] === v) return; a.push([W.t, v]); if (a.length > 500) a.splice(0, 100); }
  const setS = (k, s) => { W.st[k].s = s; W.st[k].w = 0; rec(6 + k, s); };
  const setIF = (i, f, v) => { W.IF[i][f] = v; rec(i * 2 + (f === "ack" ? 1 : 0), v); };
  const cap = (k) => 1 + (+P.buf || 0), occ = (k) => W.inb[k].length + (W.st[k].part >= 0 ? 1 : 0);
  const ptime = (k, p) => (k === 2 ? MP_ST[2].t[p.v] : MP_ST[k].t) * (k === 2 ? p.f : 1);
  const want = (p) => p.ng ? "NG" : p.v;   // RFID-ийн бичлэг
  const expCh = (p) => p.ng ? 2 : p.v === "R" ? 0 : p.v === "B" ? 1 : 3;     // даалгаврын зөв чиглүүлэлт (3 — төгсгөлийн сав)
  function route(p) { const tg = want(p); for (let j = 0; j < 3; j++) { const r = rule(j); if (r === tg || (r === "OK" && !p.ng)) return j; } return 3; }
  function alarm(k, m) { const s = W.st[k]; if (s.s === "AL") return; s.alm = m; setS(k, "AL"); if (!quiet) X.note(`Станц ${k + 1}: ${m}`, true); }
  function step(h) {
    W.t += h; const wd = +P.wd;
    for (let k = 0; k < 4; k++) W.st[k].sum[W.st[k].s] += h;
    for (let i = 0; i < 3; i++) { const f = W.IF[i], dn = i + 1; if (hs(i) !== "4ph") { if (f.ack) setIF(i, "ack", 0); f.rsv = 0; continue; }
      if (!f.ack && f.req && !f.got && occ(dn) + f.rsv < cap(dn) && W.fault !== i && W.st[dn].s !== "AL") { setIF(i, "ack", 1); f.rsv = 1; }
      if (f.ack && !f.req && f.got) { setIF(i, "ack", 0); f.rsv = 0; f.got = 0; } }
    for (let k = 0; k < 4; k++) {
      const s = W.st[k], f = W.IF[k], pr = k < 3 ? hs(k) : "", p = s.part >= 0 ? W.parts[s.part] : null; s.w += h;
      if (s.s === "WI") { let id = -1; if (k === 0) { if (W.run && W.mag.length) id = W.mag.shift(); } else if (W.inb[k].length) id = W.inb[k].shift();
        if (id >= 0) { s.part = id; const q = W.parts[id]; q.loc = "st"; q.k = k; if (k === 2 && s.last && s.last !== q.v && +P.tco > 0) { setS(k, "CH"); s.t = +P.tco; s.co++; } else { setS(k, "PR"); s.t = ptime(k, q); } } }
      else if (s.s === "CH") { s.t -= h; if (s.t <= 0) { s.last = p.v; setS(k, "PR"); s.t = ptime(k, p); } }
      else if (s.s === "PR") { s.t -= h; if (p) p.p = 1 - s.t / ptime(k, p);
        if (s.t <= 0) { if (k === 1) p.tag = want(p); if (k === 2) s.last = p.v;
          if (k === 3) { p.ch = route(p); p.loc = "chute"; W.chutes[p.ch].push(p.id); if (p.ch !== expCh(p)) W.mis++; W.out++; W.cum.push([+W.t.toFixed(1), W.out]); s.part = -1; setS(k, "WI"); } else setS(k, "WO"); } }
      else if (s.s === "WO") {
        if (pr === "4ph") { if (!f.req) setIF(k, "req", 1); if (f.ack) { setS(k, "XF"); s.t = MP_TX; } else if (s.w > wd) { W.dead++; alarm(k, `handshake хугацаа хэтэрсэн (ACK${k + 1} ирсэнгүй ${wd} с)`); } }
        else if (pr === "req") { if (!f.req) setIF(k, "req", 1); if (s.w >= 0.5) { setS(k, "XF"); s.t = MP_TX; } }
        else { setS(k, "XF"); s.t = MP_TX; } }
      else if (s.s === "XF") { s.t -= h; p.loc = "xf"; p.p = 1 - s.t / MP_TX;
        if (s.t <= MP_TX / 2 && f.req) setIF(k, "req", 0);
        if (s.t <= 0) { const dn = k + 1;
          if (pr !== "4ph" && occ(dn) >= cap(dn)) { W.coll++; W.lost++; p.loc = "lost"; p.x0 = MP_ST[dn].x - 1.1; alarm(dn, "мөргөлдөөн — эзэлсэн байр руу эд анги орж ирэв"); alarm(k, "дамжуулалт мөргөлдсөн"); }
          else { W.inb[dn].push(p.id); p.loc = "buf"; p.k = dn; if (pr === "4ph") f.got = 1; }
          if (f.req) setIF(k, "req", 0); s.part = -1; if (s.s !== "AL") setS(k, pr === "4ph" ? "WA" : "WI"); } }
      else if (s.s === "WA") { if (!f.ack) setS(k, "WI"); else if (s.w > wd) { W.dead++; alarm(k, `ACK${k + 1} буцаж унасангүй`); } }
    }
    if (W.run && !W.done && W.out + W.lost >= W.parts.length) { W.done = true; W.run = false; X.act("go", { on: false }); if (!quiet) evaluate(); }
  }
  function lb() { const o = MP_ORD[P.ord] || MP_ORD.a; let s = 0; let n = 0; for (const v of MP_VK) { s += o.c[v] * MP_ST[2].t[v]; n += o.c[v]; } return s + n * MP_TX + 2 * (+P.tco) + MP_ST[0].t + MP_ST[1].t + 2 * MP_TX + MP_ST[3].t; }
  function evaluate() {
    const T_ = W.t, n = W.parts.length, u = W.st.map((s) => (s.sum.PR + s.sum.XF) / Math.max(1e-6, T_)), bn = u.indexOf(Math.max(...u)), co = W.st[2].co, tgt = lb() * 1.1;
    const ck = [[!W.lost && W.out === n, "Захиалга бүрэн, гэмтэлгүй", `${W.out}/${n}, алдсан ${W.lost}`], [!W.coll, "Мөргөлдөөн байхгүй", String(W.coll)], [!W.dead, "Handshake гацаа (timeout) байхгүй", String(W.dead)],
      [!W.mis, "RFID чиглүүлэлт зөв (R→1, B→2, NG→3, мөнгөлөг→төгсгөл)", `буруу ${W.mis}`], [T_ <= tgt, `Нийт хугацаа ≤ 1.1·доод хязгаар (${nf(tgt, 0)} с)`, `${nf(T_, 0)} с`]];
    const sc = ck.filter((c) => c[0]).length;
    X.row([(MP_ORD[P.ord] || MP_ORD.a).n.slice(0, 1), MP_SEQ.find((q) => q[0] === P.seq)?.[1].split(" ")[0] || "", `${hs(0)}/${hs(1)}/${hs(2)}`, +P.buf, +T_.toFixed(1), +(W.out / T_ * 60).toFixed(2), co, +(co * +P.tco).toFixed(0), u.map((q) => Math.round(q * 100)).join("/"), `${W.coll}/${W.dead}`, W.mis, `${sc}/${ck.length}`]);
    X.result(`<b>Захиалга ${W.done ? "дууслаа" : "үргэлжилж байна"}: ${nf(T_, 1)} с, гарц ${nf(W.out / T_ * 60, 2)} ш/мин.</b> Ачаалал (ажиллаж + дамжуулж): ${W.st.map((s, k) => `${k + 1}: ${Math.round(u[k] * 100)} %`).join(", ")} → <b>саад (bottleneck) — станц ${bn + 1}</b>. ` +
      `Өлсгөлөн/блоклогдол: ${W.st.map((s, k) => `${k + 1}: ${Math.round(s.sum.WI / T_ * 100)}/${Math.round((s.sum.WO + s.sum.WA) / T_ * 100)} %`).join(", ")}. Шилжүүлэн тохируулга ${co} удаа (${nf(co * +P.tco, 0)} с). ` + ck.map(([ok, n_, v]) => `${okc(ok)} ${esc(n_)}: <b>${esc(v)}</b>`).join("; ") + ".");
    X.step(5); if (sc === ck.length) X.step(4);
  }
  function draw(dt) {
    const sp = +P.ts || 4;
    W.parts.forEach((p, i) => {
      let x = 0, y = 0.96, z = 0.2, vis = true;
      if (p.loc === "mag") { const j = W.mag.indexOf(p.id); x = MP_ST[0].x - 0.7; y = 0.95 + j * 0.23; z = -0.35; vis = j < 6; }
      else if (p.loc === "st") { const k = p.k, s = W.st[k]; x = MP_ST[k].x; if (k === 0) { const a = s.s === "PR" ? Math.min(1, p.p * 1.3) : 1; x += lerp(-0.7, 0, a); z = lerp(-0.35, 0.2, a); y = 0.95 + Math.sin(a * Math.PI) * 0.3; }
        if (k === 1) y = 0.98 + (s.s === "PR" ? Math.sin(Math.min(1, p.p) * Math.PI) * 0.45 : 0); if (k === 2) { x += 0.5; z = 0.2; } if (k === 3) { x += -1.0 + Math.min(1, p.p) * (0.7 + Math.min(2, route(p)) * 0.6); if (route(p) === 3) x = MP_ST[3].x - 1.0 + Math.min(1, p.p) * 2.4; } }
      else if (p.loc === "xf") { const k = p.k; x = lerp(MP_ST[k].x + 0.7, MP_ST[k + 1].x - 0.9, clamp(p.p, 0, 1)); }
      else if (p.loc === "buf") { const k = p.k, j = W.inb[k].indexOf(p.id); x = MP_ST[k].x - 0.95 - Math.max(0, j) * 0.4; }
      else if (p.loc === "chute") { const j = p.ch, n = W.chutes[j].indexOf(p.id); if (j < 3) { x = MP_ST[3].x - 0.3 + j * 0.6; y = 0.62 - n * 0.02; z = 1.25 + Math.min(n, 4) * 0.08; } else { x = MP_ST[3].x + 1.6; y = 0.62 + n * 0.05; z = 0.2; } }
      else { x = p.x0 + (i % 3) * 0.3; y = 0.12; z = 1.35; }
      _o.position.set(x, y, z); _o.rotation.set(p.loc === "lost" ? 1.3 : 0, 0, 0); _o.scale.setScalar(vis ? 1 : 0.001); _o.updateMatrix(); pim.setMatrixAt(i, _o.matrix);
      _c.copy(cv[p.v]); if (p.tag === "NG") _c.lerp(cv.B, 0.15); pim.setColorAt(i, _c);
    });
    for (let i = W.parts.length; i < MP_NP; i++) { _o.scale.setScalar(0.001); _o.position.set(0, -5, 0); _o.updateMatrix(); pim.setMatrixAt(i, _o.matrix); }
    pim.instanceMatrix.needsUpdate = true; if (pim.instanceColor) pim.instanceColor.needsUpdate = true;
    const s0 = W.st[0], s1 = W.st[1], s2 = W.st[2], s3 = W.st[3];
    mech.arm.rotation.y = s0.s === "PR" ? -Math.sin(Math.min(1, W.parts[s0.part]?.p || 0) * Math.PI) * 1.2 : 0;
    mech.lift.position.y = 0.85 + (s1.s === "PR" ? Math.sin(Math.min(1, W.parts[s1.part]?.p || 0) * Math.PI) * 0.45 : 0);
    if (s2.s === "PR") { mech.tab.rotation.y += dt * sp * 0.6; mech.drill.position.y = 1.65 - Math.sin(Math.min(1, W.parts[s2.part]?.p || 0) * Math.PI) * 0.45; mech.drill.rotation.y += dt * 40; } else mech.drill.position.y = 1.65;
    mech.flap.forEach((f, j) => { const on = s3.s === "PR" && s3.part >= 0 && route(W.parts[s3.part]) === j; f.rotation.y = lerp(f.rotation.y, on ? -0.9 : 0, Math.min(1, dt * 8)); });
    W.st.forEach((s, k) => { const m = lampM[k]; m[0].emissiveIntensity = s.s === "PR" || s.s === "XF" ? 2 : 0; m[1].emissiveIntensity = s.s === "WO" || s.s === "WA" || s.s === "CH" ? 2 : 0; m[2].emissiveIntensity = s.s === "AL" ? 2 + Math.sin(W.t * 8) : 0; });
  }
  function drawTD() {
    const c = mon.ctx, Wd = mon.W, H = mon.H, t1 = W.t, t0 = Math.max(0, t1 - 60), x0 = 210, x1 = Wd - 14, X_ = (t) => x0 + (t - t0) / Math.max(1e-6, t1 - t0 || 60) * (x1 - x0);
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, Wd, H); txt(c, `Хугацааны диаграмм · t = ${nf(W.t, 1)} с · гарсан ${W.out}/${W.parts.length}${W.lost ? ` · алдсан ${W.lost}` : ""}`, 14, 22, { f: F(20, 800), c: "#e2e8f0" });
    const rh = (H - 50) / 10;
    for (let i = 0; i < 6; i++) { const y = 44 + rh * (i + 0.85), nm = `${i % 2 ? "ACK" : "REQ"} ${Math.floor(i / 2) + 1}→${Math.floor(i / 2) + 2}`, col = i % 2 ? "#22d3ee" : "#facc15";
      txt(c, nm + (i % 2 && hs(i >> 1) !== "4ph" ? " (—)" : ""), 10, y - rh * 0.3, { f: F(17, 700), c: col }); const a = W.tl[i]; let v = 0; for (const e of a) { if (e[0] > t0) break; v = e[1]; } dig(c, a, v, t0, t1 + 1e-6, x0, x1, y, rh * 0.55, col, 2); }
    for (let k = 0; k < 4; k++) { const y = 44 + rh * (6 + k), a = W.tl[6 + k]; txt(c, `${k + 1}. ${MP_ST[k].n}`, 10, y + rh * 0.45, { f: F(17, 700), c: "#e2e8f0" });
      let cur = "WI", tp = t0; for (const e of a) { if (e[0] <= t0) { cur = e[1]; continue; } c.fillStyle = MP_SC[cur][1]; c.fillRect(X_(tp), y + 4, Math.max(1, X_(e[0]) - X_(tp)), rh - 8); cur = e[1]; tp = e[0]; }
      c.fillStyle = MP_SC[cur][1]; c.fillRect(X_(tp), y + 4, Math.max(1, x1 - X_(tp)), rh - 8); }
    mon.refresh();
  }
  function liveUI() {
    uiMount(X, `<div style="display:grid;gap:4px;font-size:12.5px;line-height:1.45"><b>Станцын төлөв</b><div data-s style="display:grid;gap:2px"></div><div data-l></div></div>`, () => (uiK = {}), ust);
    const set = (q, h) => { const el = ust.box && ust.box.querySelector(q); if (el && uiK[q] !== h) { uiK[q] = h; el.innerHTML = h; } };
    set("[data-s]", W.st.map((s, k) => `<div><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${MP_SC[s.s][1]}"></span> ${k + 1}. ${esc(MP_ST[k].n)}: <b>${esc(MP_SC[s.s][0])}</b>${s.alm ? " — " + esc(s.alm) : ""}${k > 0 ? ` · буфер ${W.inb[k].length}/${+P.buf}` : ` · сэтгүүл ${W.mag.length}`}</div>`).join(""));
    set("[data-l]", `Суваг 1/2/3/төгсгөл: ${W.chutes.map((c) => c.length).join(" / ")} · мөргөлдөөн ${W.coll} · timeout ${W.dead} · буруу чиглүүлсэн ${W.mis}`);
  }
  const I = {
    title: "Модульт үйлдвэрлэлийн систем: станц хоорондын handshake, хугацааны диаграмм, RFID чиглүүлэлт, захиалга ба шилжүүлэн тохируулга",
    goal: "Тараах → шалгах → боловсруулах → эрэмбэлэх <b>4 станцыг нэгтгэнэ</b>: станц хоорондын <b>REQ/ACK handshake</b>-ийг холбож хугацааны диаграммаар шалгана, ACK-гүй/дохиогүй дамжуулалтын <b>мөргөлдөөн</b>, утас тасарсан үеийн <b>гацаа ба watchdog</b>-ыг ажиглана. Шалгах станц тавиурын <b>RFID</b> шошгонд хувилбар ба шалгалтын үр дүнг бичиж, эрэмбэлэх станц <b>чиглүүлэх дүрмээр</b> сувагт хуваарилна. <b>Захиалгын дараалал</b> (багц ↔ холимог), <b>буфер</b>, <b>шилжүүлэн тохируулах хугацаа</b>-ны нөлөөг гарц, станцын ачаалал, <b>блоклогдолт/өлсгөлөн</b>-гөөр шинжилж саадыг олно.",
    kit: ["Тараах станц: сэтгүүл, түлхэгч цилиндр, вакуум эргэх гар", "Шалгах станц: өндрийн аналог мэдрэгч, өргөгч, өнгө/материалын мэдрэгч, RFID бичигч", "Боловсруулах станц: 4 байрлалт эргэдэг ширээ, өрөм (хувилбар бүрт программ)", "Эрэмбэлэх станц: тууз, RFID уншигч, 3 сэлгүүр ба суваг", "Станц бүрт PLC, I/O холболтын кабель (REQ, ACK), дохионы багана", "HMI: хугацааны диаграмм, захиалгын менежер"],
    theory: "<p><b>4 фазын handshake</b> (REQ/ACK, түвшний дохио): ① дээд станц эд анги бэлэн → REQ↑; ② доод станц сул (буфер + ажлын байр < багтаамж) → ACK↑ ба туузаа асаана; ③ эд анги дээд станцын мэдрэгчээс гармагц REQ↓; ④ доод станцын оролтын мэдрэгч эд ангийг таньсны дараа ACK↓ → дээд станц дараагийн мөчлөгт орно. Дохио бүр эсрэг талын дохиог «хүлээж» өөрчлөгддөг тул хурдны зөрүү, хоцрогдолд тэсвэртэй. ACK холбоогүй (зөвхөн REQ) эсвэл хугацаагаар дамжуулбал доод станц завгүй үед <b>мөргөлдөөн</b> үүснэ.</p>" +
      "<p><b>Watchdog</b>: хүлээлтийн төлөв бүрт таймер — хамгийн урт <i>хэвийн</i> хүлээлтээс (t_co + t_саад + дамжуулалт) их, гэхдээ ойр байх ёстой; дохионы утас тасарвал (ACK байнга 0) систем «чимээгүй» гацахын оронд аваарын мэдээ өгнө. <b>RFID</b>: хувилбар ба шалгалтын үр дүнг тавиурын шошгонд бичиж (бичигдсэн өгөгдөл эд ангитай хамт явна), доод станц бүр уншиж шийднэ — төв PLC-д бүх төлөвийг хадгалахаас найдвартай.</p>" +
      "<p><b>Урсгал</b>: гарц ≤ 1/max(t_станц) — хамгийн удаан (<b>саад</b>) станц тодорхойлно. Саадаас өмнөх станц <b>блоклогдох</b> (WO), дараах станц <b>өлсөх</b> (WI); хувьсамтгай хугацаанд саадын өмнөх буфер саадыг өлсгөхгүй байлгана. <b>Шилжүүлэн тохируулга</b> (хувилбар солигдоход t_co): багцаар дараалуулбал тохируулга цөөн ч тухайн хувилбарын хүргэлт удаашрах ба WIP өснө; холимог (heijunka) — тэгш урсгал ч t_co-г олон төлнө. Доод хязгаар T ≥ Σ(t_саад + t_дамж) + (n_хувилбар − 1)·t_co + дүүргэх/хоослох хугацаа (саад станц эд ангиа гаргах хүртэл дараагийнхыг авч чадахгүй).</p>",
    safety: "Станцуудын хооронд гар хийхээс өмнө аваарын зогсолтыг дарж, пневмат тэжээлийг хааж, үлдэгдэл даралтыг суллана. Хамгаалалтын хаалт ба гэрлийн хөшиг (ISO 13849) ажиллагаатай эсэхийг шалгана; эргэдэг ширээ, өрөм, түлхэгч цилиндрийн хөдөлгөөний мужид гар оруулахгүй. Handshake-гүй дамжуулалт ба гацааг «засах»-даа гараар эд ангийг түлхэхгүй — эхлээд станцыг аюулгүй төлөвт оруулна.",
    steps: ["Захиалга, дарааллыг сонгож handshake-ийн холболтыг шалгана (анхны тохиргоонд алдаа бий)", "Захиалгыг эхлүүлж хугацааны диаграммаар REQ/ACK-ийн 4 фазыг ажиглана; мөргөлдөөнийг илрүүлж холболтыг засна", "ACK утсыг тасалж watchdog-ийн хугацааг шалгана, сэргээнэ", "RFID чиглүүлэх дүрмийг даалгаврын дагуу тохируулж (R→1, B→2, NG→3, мөнгөлөг→төгсгөл) бүх шалгуурыг давуулна", "Багц ↔ холимог дараалал, буфер, t_co-гийн нөлөөг гарц, ачааллаар харьцуулж саадыг олно", "Үр дүнг хүснэгтэд бүртгэж дүгнэнэ"],
    params: [
      { k: "ord", n: "Захиалга", opts: Object.entries(MP_ORD).map(([k, o]) => [k, o.n]), v: "a" },
      { k: "seq", n: "Захиалгын дараалал", opts: MP_SEQ, v: "mix" },
      { k: "h1", n: "Холболт 1→2 (тараах → шалгах)", opts: MP_HS, v: "4ph" },
      { k: "h2", n: "Холболт 2→3 (шалгах → боловсруулах)", opts: MP_HS, v: "none" },
      { k: "h3", n: "Холболт 3→4 (боловсруулах → эрэмбэлэх)", opts: MP_HS, v: "4ph" },
      { k: "r1", n: "RFID дүрэм: суваг 1", opts: MP_RULE, v: "R" },
      { k: "r2", n: "RFID дүрэм: суваг 2", opts: MP_RULE, v: "B" },
      { k: "r3", n: "RFID дүрэм: суваг 3", opts: MP_RULE, v: "-" },
      { k: "buf", n: "Оролтын буфер (тууз дээрх байр)", min: 0, max: 3, step: 1, v: 0 },
      { k: "tco", n: "Шилжүүлэн тохируулах хугацаа t_co", u: "с", min: 0, max: 30, step: 1, v: 12 },
      { k: "wd", n: "Watchdog хугацаа", u: "с", min: 2, max: 60, step: 1, v: 40 },
      { k: "ts", n: "Симуляцийн хурдатгал", opts: [[1, "×1"], [4, "×4"], [10, "×10"], [30, "×30"]], v: 10 },
    ],
    actions: [{ k: "go", n: "Захиалга эхлүүлэх / түр зогсоох", icon: "play", pri: true }, { k: "new", n: "Шинэ захиалга (дахин ачаалах)", icon: "reset" }, { k: "ack", n: "ACK 2→3 утас тасрах / засах", icon: "stop" },
      { k: "clr", n: "Аваар арилгах (квитанц)", icon: "info" }, { k: "eval", n: "Дүгнэх", icon: "flask" }],
    chart: { x: "t, с", y: "Гарсан эд анги, ш", type: "line", series: [{ n: "Гарсан (хуримтлагдсан)", c: "#2563eb" }, { n: "Шугамд байгаа (WIP)", c: "#e11d48" }] },
    cols: ["Захиалга", "Дараалал", "Handshake 1/2/3", "Буфер", "Хугацаа, с", "Гарц, ш/мин", "Тохируулга, удаа", "t_co нийт, с", "Ачаалал 1/2/3/4, %", "Мөргөлдөөн/timeout", "Буруу чиглүүлсэн", "Шалгуур"],
    view: { pos: [0, 7.2, 11.5], target: [0, 1.0, 0] },
    reset() { seed = newSeed(); build(); X.plotClear(); X.result(null); uiK = {}; dK = ""; draw(0); drawTD(); liveUI(); X.act("go", { on: false }); X.act("ack", { on: false }); },
    onParam(k) {
      if (["ord", "seq"].includes(k)) { if (!W.run && W.t === 0) { build(); draw(0); } else X.note("«Шинэ захиалга»-аар шинэ дарааллыг ачаална"); X.step(0); }
      if (k[0] === "h") X.step(1); if (k[0] === "r") X.step(3); if (["buf", "tco"].includes(k)) X.step(4);
      liveUI(); drawTD();
    },
    onAction(k) {
      if (k === "go") { if (W.done) { X.note("Захиалга дууссан — «Шинэ захиалга»", true); return; } W.run = !W.run; X.act("go", { on: W.run }); if (W.run) X.step(1); }
      else if (k === "new") { seed = newSeed(); build(); X.plotClear(); X.act("go", { on: false }); X.result(null); X.act("ack", { on: false }); }
      else if (k === "ack") { W.fault = W.fault === 1 ? -1 : 1; X.act("ack", { on: W.fault === 1 }); X.note(W.fault === 1 ? "ACK 2→3 утас тасарлаа: шалгах станц REQ↑ хүлээсээр…" : "ACK утас сэргээгдэв"); X.step(2); }
      else if (k === "clr") { let n = 0; W.st.forEach((s, j) => { if (s.s === "AL") { s.alm = ""; n++; const p = s.part >= 0 ? W.parts[s.part] : null; if (p && p.loc === "lost") s.part = -1; setS(j, s.part >= 0 ? (W.parts[s.part].loc === "st" ? "PR" : "WO") : "WI"); if (s.s === "PR") s.t = 0.5; } });
        W.IF.forEach((f, i) => { if (f.req) setIF(i, "req", 0); if (f.ack) setIF(i, "ack", 0); f.rsv = 0; f.got = 0; }); X.note(n ? `${n} станцын аваар арилав` : "Аваар алга"); }
      else if (k === "eval") evaluate();
      liveUI(); X.sync();
    },
    tick(dt) {
      if (!W) return; dt = Math.min(0.05, dt); const sim = dt * (+P.ts || 4), n = Math.ceil(sim / 0.05), h = sim / n;
      if (W.run) for (let i = 0; i < n; i++) step(h);
      draw(dt);
      if (g5(dt)) { drawTD(); liveUI(); }
      if (g2(dt) && W.run) { const wip = W.parts.filter((p) => p.loc !== "mag" && p.loc !== "chute" && p.loc !== "lost").length; X.plot(0, +W.t.toFixed(1), W.out); X.plot(1, +W.t.toFixed(1), wip); }
    },
    read() {
      if (!W) return []; const T_ = Math.max(1e-6, W.t);
      return [["Хугацаа t", nf(W.t, 1), "с"], ["Гарсан / нийт", `${W.out} / ${W.parts.length}`], ["Гарц", nf(W.out / T_ * 60, 2), "ш/мин"], ["Сэтгүүлд үлдсэн", String(W.mag.length)], ["Боловсруулах: сүүлийн хувилбар", W.st[2].last ? MP_VAR[W.st[2].last][0] : "—"],
        ["Шилжүүлэн тохируулга", String(W.st[2].co)], ["REQ/ACK 1→2", `${W.IF[0].req}/${W.IF[0].ack}`], ["REQ/ACK 2→3", `${W.IF[1].req}/${W.IF[1].ack}`], ["REQ/ACK 3→4", `${W.IF[2].req}/${W.IF[2].ack}`], ["Мөргөлдөөн · timeout", `${W.coll} · ${W.dead}`], ["Доод хязгаар (онол)", nf(lb(), 0), "с"]];
    },
    busy: () => !!W && W.run,
    snap: () => W && ({ seed, t: W.t, run: W.run, fault: W.fault }),
    load(s) { if (!s) return; seed = num(s.seed, 0, 2 ** 31, 1) >>> 0; build(); W.fault = +s.fault === 1 ? 1 : -1; const tt = num(s.t, 0, 3600, 0), was = !!s.run; W.run = was; const n = Math.min(72000, Math.ceil(tt / 0.05)); quiet = true; W.run = true; for (let i = 0; i < n && !W.done; i++) step(0.05); quiet = false; W.run = was && !W.done; X.act("go", { on: W.run }); draw(0); drawTD(); liveUI(); },
    dispose() {},
  };
  return I;
};

/* ======================= iot — ESP32 + LoRa насосны станц: төлөвийн машин, аюулгүй горим, холбоосын төсөв, батарей ======================= */
const IO_SNR = { 7: -7.5, 8: -10, 9: -12.5, 10: -15, 11: -17.5, 12: -20 }, IO_F = 868, IO_NF = 6;   // SX127x-ийн SNR хязгаар (дБ), давтамж МГц (сургалтын)
const IO_ENV = { open: ["Нээлттэй тал (n = 2.0, σ = 4 дБ)", 2.0, 0, 4], rural: ["Хөдөө, мод, толгод (n = 2.7, σ = 6 дБ)", 2.7, 0, 6], urban: ["Суурин, барилга (n = 3.3, +10 дБ, σ = 8 дБ)", 3.3, 10, 8] };
const IO_ITX = [[2, 24], [5, 28], [8, 33], [11, 38], [14, 44], [17, 90], [20, 120]];     // P_tx дБм → I_tx мА (PA_BOOST, сургалтын)
const IO_I = { sleep: 0.15, act: 80, rx: 12, tAct: 1.5, V: 3.7 }, IO_TANK = { V: 8, Qp: 6 };  // мА, с, В; м³, м³/ц
// LoRa time-on-air (Semtech AN1200.13): T_sym = 2^SF/BW, преамбул (8 + 4.25)·T_sym, payload тэмдэгт
function ioToa(sf, bw, pl, cr) { const ts = 2 ** sf / (bw * 1e3), de = ts > 0.016 ? 1 : 0, n = 8 + Math.max(Math.ceil((8 * pl - 4 * sf + 28 + 16) / (4 * (sf - 2 * de))) * (cr + 4), 0); return { ts, n, T: (12.25 + n) * ts, de }; }
const ioItx = (p) => { for (let i = 1; i < IO_ITX.length; i++) if (p <= IO_ITX[i][0]) { const a = IO_ITX[i - 1], b = IO_ITX[i]; return lerp(a[1], b[1], (p - a[0]) / (b[0] - a[0])); } return 120; };
const IO_STN = ["SLEEP", "WAKE", "MEASURE", "DECIDE", "ACT", "TX", "RX", "SAFE", "WDT"];
M.iot = (X) => {
  const P = X.p, ust = { box: null }, g5 = gate(5), g10 = gate(10), g2 = gate(2);
  let W = null, uiK = {}, seed = newSeed(), r = rng(1), dK = "";
  X.add(X.box(15.6, 0.04, 6.6, "#4d7c0f", { r: 0.95 }), 0, 0, 0);
  const tank = X.cyl(1.1, 1.1, 2.4, X.glass(), { open: true, seg: 36 }); X.add(tank, -4.6, 0.04, -0.8);
  const wM = own(X, "#38bdf8", { op: 0.75, r: 0.1 }), water = X.cyl(1.06, 1.06, 1, wM, { seg: 36 }); X.add(water, -4.6, 0.06, -0.8);
  X.add(X.cyl(1.15, 1.15, 0.06, "#64748b", { m: 0.5 }), -4.6, 0.02, -0.8); X.tag(tank, "Усан сан 8 м³ (түвшин — хэт авианы мэдрэгч); хэрэглээ өдрийн хуваарьтай");
  const ph = new T.Group(); ph.position.set(-1.8, 0.04, -1.8); X.g.add(ph); ph.add(X.box(1.6, 1.2, 1.2, "#e7e5e4", { r: 0.8 })); ph.add(at(X.box(1.8, 0.1, 1.4, "#7f1d1d"), 0, 1.2, 0));
  const pump = at(cylX(X, 0.28, 0.8, "#1d4ed8", { m: 0.4 }), 0.7, 0.4, 0.75); ph.add(pump); X.tag(ph, "Насосны байр: гүний насос 6 м³/ц (реле — түгжигдсэн төлөвтэй), даралтын мэдрэгч");
  X.add(X.tube([[-1.1, 0.4, -1.05], [-2.6, 0.6, -1.0], [-3.6, 2.6, -0.9], [-4.4, 2.5, -0.8]], 0.07, "#64748b"), 0, 0, 0);
  const relM = own(X, "#b91c1c", { e: "#ef4444", ei: 0 }); X.add(X.box(0.4, 0.2, 0.3, "#0f766e"), -1.2, 1.24, -1.2); X.add(X.sphere(0.05, relM), -1.1, 1.46, -1.2);
  const node = new T.Group(); node.position.set(-1.3, 0.04, 1.2); X.g.add(node); node.add(X.cyl(0.06, 0.06, 1.8, "#94a3b8", { m: 0.7 })); node.add(at(X.rbox(0.8, 1.0, 0.4, 0.05, "#f8fafc", { r: 0.5 }), 0, 1.1, 0.2));
  node.add(at(X.cyl(0.025, 0.025, 0.7, "#111827"), 0.3, 2.1, 0.2)); const ledM = ["#22c55e", "#3b82f6", "#ef4444"].map((c, i) => { const m = own(X, c, { e: c, ei: 0 }); node.add(at(X.sphere(0.05, m), -0.2 + i * 0.2, 1.8, 0.41)); return m; });
  X.tag(node, "ESP32 + SX1276 LoRa зангилаа (IP65 хайрцаг): мэдрэгчийн оролт, релений гаралт, deep-sleep, watchdog");
  const sol = new T.Group(); sol.position.set(0.3, 0.04, 1.6); X.g.add(sol); sol.add(X.cyl(0.05, 0.05, 1.4, "#94a3b8")); const pnl = at(X.box(1.3, 0.05, 0.9, "#1e3a8a", { m: 0.4, r: 0.2 }), 0, 1.45, 0); pnl.rotation.x = -0.6; sol.add(pnl);
  X.tag(sol, "Нарны хавтан (чадал — параметр) ба Li-ion 3.7 В батарей + цэнэглэгч"); X.add(X.box(0.5, 0.35, 0.35, "#334155"), -0.6, 0.04, 1.4);
  const gw = new T.Group(); gw.position.set(6.6, 0.04, -1.8); X.g.add(gw); gw.add(X.cyl(0.08, 0.12, 4.2, "#cbd5e1", { m: 0.7 })); gw.add(at(X.box(0.5, 0.6, 0.3, "#f1f5f9"), 0, 3.0, 0.15)); gw.add(at(X.cyl(0.03, 0.03, 1.0, "#e5e7eb"), 0, 4.2, 0));
  X.tag(gw, "LoRaWAN гарц (8 суваг, G_ант = 5 дБи) → сүлжээний ба аппын сервер (үүлэн дүрэм)"); const gwL = X.label("Гарц", [6.6, 5.4, -1.8]);
  const lkM = new T.MeshBasicMaterial({ color: X.col("#22c55e"), transparent: true, opacity: 0.8, toneMapped: false }), link = new T.Mesh(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(-1.0, 2.45, 1.4), new T.Vector3(6.6, 5.2, -1.8)), 8, 0.025, 6, false), lkM); X.g.add(link);
  const rings = [0, 1, 2].map(() => { const m = new T.Mesh(new T.RingGeometry(0.9, 1, 40), new T.MeshBasicMaterial({ color: X.col("#60a5fa"), transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, toneMapped: false })); m.position.set(-1.0, 2.45, 1.4); m.rotation.x = -Math.PI / 2; X.g.add(m); return m; });
  const cW = [X.col("#38bdf8"), X.col("#0ea5e9")], cLk = ["#475569", "#22c55e", "#facc15", "#ef4444"].map((c) => X.col(c));
  const sun = X.sphere(0.35, own(X, "#fde047", { e: "#facc15", ei: 1.5 }), { seg: 16 }); X.g.add(sun);
  const sm = panel(X, 4.6, 2.3, 1024, "#0b1220"); sm.mesh.position.set(2.6, 2.35, -2.75); X.g.add(sm.mesh); X.add(X.box(4.8, 2.5, 0.08, "#1f2937"), 2.6, 1.1, -2.82); X.add(X.box(0.15, 1.1, 0.15, "#475569"), 2.6, 0.04, -2.85);
  X.tag(sm.mesh, "Зангилааны төлөвийн машин ба холбоосын төсөв");

  function link_() {
    const sf = clamp(+P.sf | 0, 7, 12), bw = +P.bw || 125, env = IO_ENV[P.env] || IO_ENV.rural, d = Math.max(0.05, +P.dist), pl = (+P.pl | 0) + 13, cr = clamp(+P.cr | 0, 1, 4);
    const fspl0 = 32.44 + 20 * Math.log10(IO_F) + 20 * Math.log10(0.1), PL = fspl0 + 10 * env[1] * Math.log10(d / 0.1) + env[2], S = -174 + 10 * Math.log10(bw * 1e3) + IO_NF + IO_SNR[sf];
    const Prx = +P.ptx + 2 + 5 - 1 - PL, mg = Prx - S, ta = ioToa(sf, bw, pl, cr), Tint = +P.tint * 60, duty = ta.T / Tint, pOk = PHI(mg / env[3]);
    const Itx = ioItx(+P.ptx), trx = 2 * 8 * ta.ts, Qw = IO_I.act * IO_I.tAct + Itx * ta.T + IO_I.rx * trx, Iavg = IO_I.sleep + Qw / Tint, life = (+P.cap) / Iavg / 24;
    const solar = (+P.sol) * 0.7 / IO_I.V * 1000 * (12 / Math.PI * 2) / 24;   // мА дундаж (синус 06–18 цаг, ×0.7)
    let need = 7; for (let s = 7; s <= 12; s++) { if (Prx - (-174 + 10 * Math.log10(bw * 1e3) + IO_NF + IO_SNR[s]) >= 10) { need = s; break; } need = 12; }
    return { sf, bw, env, d, pl, PL, S, Prx, mg, ta, duty, pOk, Itx, Qw, Iavg, life, solar, need, Tint };
  }
  function build() {
    r = rng(seed); W = { t: 6 * 3600, t0: 6 * 3600, L: 0.5, soc: 1, pump: 0, next: 6 * 3600 + 30, safe: false, miss: 0, maxMiss: 0, sent: 0, ok: 0, dl: 0, dutyV: 0, lastTx: -1e9, over: 0, empty: 0, wdtR: 0, hang: false, stuck: false, stuckT: 0,
      gwDown: false, dead: false, safeN: 0, safeOver: 0, anim: [], animT: 0, st: "SLEEP", ev: [], ringT: 9, run: true, Qc: 0, plt: 0 };
  }
  const lg = (m) => { W.ev.push(`${fmtT(W.t)} ${m}`); if (W.ev.length > 6) W.ev.shift(); };
  const fmtT = (t) => { const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60); return `${Math.floor(h / 24) + 1}-р өдөр ${String(h % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`; };
  const demand = (t) => Math.max(0.3, 2.5 + 2 * Math.sin(TAU * (t / 3600 - 8) / 24) + 0.4 * Math.sin(t / 2300));   // м³/ц
  const hyst = (on) => (W.L * 100 < +P.lon ? 1 : W.L * 100 > +P.loff ? 0 : on);
  // нэг сэрэлт: хэмжих → шийдэх → гүйцэтгэх → мэдээлэх → RX цонх
  function wake(K) {
    const seq = ["WAKE", "MEASURE"]; W.Qc += IO_I.act * IO_I.tAct / 3600;
    if (W.hang) { if (P.wdt) { W.Qc += IO_I.act * +P.wdtT / 3600; W.wdtR++; W.hang = false; lg(`I²C гацав → WDT ${P.wdtT} с-д reset, шинээр эхэлсэн`); seq.push("WDT", "WAKE", "MEASURE"); }
      else { W.stuck = true; W.stuckT = W.t; lg("I²C гацав — watchdog унтраалттай: зангилаа сэрүүн гацлаа!"); W.anim = ["WAKE", "MEASURE"]; W.animT = 0; return; } }
    seq.push("DECIDE"); const loc = P.ctl === "edge" || P.ctl === "hybrid" || (W.safe && P.safe === "local");
    if (loc) { const n = hyst(W.pump); if (n !== W.pump) { W.pump = n; lg(`Зах: насос ${n ? "ON" : "OFF"} (L = ${nf(W.L * 100, 0)} %)`); seq.push("ACT"); } }
    if (W.t - W.lastTx < K.ta.T / 0.01) { W.dutyV++; lg("Duty cycle 1 %: илгээлт хойшлогдов (хууль зөрчихгүй)"); W.anim = seq.concat("SLEEP"); W.animT = 0; return; }
    seq.push("TX"); W.sent++; W.lastTx = W.t; W.Qc += (K.Itx * K.ta.T + IO_I.rx * 16 * K.ta.ts) / 3600; W.ringT = 0;
    const up = !W.gwDown && r() < K.pOk, dn = up && r() < K.pOk; seq.push("RX");
    if (up) W.ok++;
    if (dn) { W.dl++; W.miss = 0; W.Qc += IO_I.rx * K.ta.T / 3600;
      if (W.safe) { W.safe = false; lg("Холбоо сэргэв — хэвийн горим"); }
      if (P.ctl !== "edge") { const n = P.ctl === "cloud" ? hyst(W.pump) : W.pump; if (n !== W.pump) { W.pump = n; lg(`Үүл: насос ${n ? "ON" : "OFF"} (downlink)`); seq.push("ACT"); } } }
    else { W.miss++; W.maxMiss = Math.max(W.maxMiss, W.miss);
      if (!W.safe && W.miss >= +P.nmiss) { W.safe = true; W.safeN++; lg(`${W.miss} удаа дараалан ACK ирсэнгүй → АЮУЛГҮЙ горим (${{ off: "насос OFF", hold: "төлөвөө барих", local: "зах дээр гистерезис" }[P.safe] || ""})`); seq.push("SAFE");
        if (P.safe === "off" && W.pump) { W.pump = 0; lg("Аюулгүй горим: насос OFF"); } } }
    if (W.safe) seq.push("SAFE"); seq.push("SLEEP"); W.anim = seq; W.animT = 0;
  }
  function step(h, K) {
    if (W.dead) { if (W.soc > 0.05) { W.dead = false; lg("Батарей цэнэглэгдэж зангилаа сэргэв"); } }
    const th = (W.t / 3600) % 24, irr = th > 6 && th < 18 ? Math.sin(Math.PI * (th - 6) / 12) : 0, Isol = (+P.sol) * irr * 0.7 / IO_I.V * 1000;
    const Ibase = W.stuck ? IO_I.act : IO_I.sleep; W.Qc += (Ibase - Isol) * h / 3600;
    W.soc = clamp(W.soc - W.Qc / (+P.cap), 0, 1); W.Qc = 0; if (W.soc <= 0 && !W.dead) { W.dead = true; lg("Батарей дууссан — зангилаа унтарлаа (реле түгжигдсэн төлөвөөрөө!)"); }
    let q = (IO_TANK.Qp * W.pump - demand(W.t)) / 3600 / IO_TANK.V; if (P.float && W.L >= 0.95 && W.pump) q = Math.min(q, -demand(W.t) / 3600 / IO_TANK.V);
    W.L += q * h; if (W.L >= 1) { W.L = 1; W.over += h / 60; if (W.safe) W.safeOver += h / 60; } if (W.L <= 0) { W.L = 0; W.empty += h / 60; }
    W.t += h;
    if (!W.dead && !W.stuck && W.t >= W.next) { W.next += K.Tint; if (W.next < W.t) W.next = W.t + K.Tint; wake(K); }
  }
  function drawSM(K) {
    const c = sm.c, Wd = sm.W, H = sm.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, Wd, H);
    txt(c, `${fmtT(W.t)} · ${W.dead ? "БАТАРЕЙ ДУУССАН" : W.stuck ? "ГАЦСАН (WDT байхгүй)" : W.safe ? "АЮУЛГҮЙ ГОРИМ" : "хэвийн"}`, 20, 28, { f: F(24, 800), c: W.dead || W.stuck ? "#f87171" : W.safe ? "#fbbf24" : "#e2e8f0" });
    const pos = { SLEEP: [90, 120], WAKE: [270, 120], MEASURE: [450, 120], DECIDE: [630, 120], ACT: [810, 120], TX: [810, 240], RX: [630, 240], SAFE: [450, 240], WDT: [270, 240] };
    const cur = W.anim.length ? W.anim[Math.min(W.anim.length - 1, Math.floor(W.animT / 0.3))] : (W.stuck ? "MEASURE" : "SLEEP");
    for (const [k, [x, y]] of Object.entries(pos)) { const on = k === cur; c.fillStyle = on ? (k === "SAFE" || k === "WDT" ? "#b45309" : "#0e7490") : "#1e293b"; c.fillRect(x - 80, y - 32, 160, 64); c.strokeStyle = on ? "#f8fafc" : "#334155"; c.lineWidth = 2; c.strokeRect(x - 80, y - 32, 160, 64); txt(c, k, x, y, { a: "center", f: FM(22), c: "#f8fafc" }); }
    const L_ = [`SF${K.sf}/${K.bw} кГц · ${+P.ptx} дБм · ${nf(K.d, 1)} км · PL ${nf(K.PL, 1)} дБ`, `P_rx ${nf(K.Prx, 1)} дБм · S ${nf(K.S, 1)} дБм · нөөц ${nf(K.mg, 1)} дБ (≥ 10 хэрэгтэй SF${K.need})`,
      `ToA ${nf(K.ta.T * 1000, 1)} мс · duty ${nf(K.duty * 100, 3)} % · PDR ${W.sent ? nf(W.ok / W.sent * 100, 0) : "—"} %`, `I_дундаж ${nf(K.Iavg, 3)} мА · нас ${nf(K.life, 0)} хоног · SOC ${nf(W.soc * 100, 1)} %`];
    L_.forEach((s, i) => txt(c, s, 20, 320 + i * 40, { f: FM(21), c: i === 1 ? (K.mg >= 10 ? "#86efac" : K.mg >= 0 ? "#fde047" : "#fca5a5") : "#cbd5e1" }));
    W.ev.forEach((s, i) => txt(c, s, 20, 490 + i * 30, { f: F(19), c: "#94a3b8" })); sm.up();
  }
  function liveUI(K) {
    uiMount(X, `<div style="display:grid;gap:4px;font-size:12.5px;line-height:1.45"><b>Зангилаа ба процесс</b><div data-a></div></div>`, () => (uiK = {}), ust);
    const h = `Түвшин <b>${nf(W.L * 100, 0)} %</b> · насос <b>${W.pump ? "ON" : "OFF"}</b> · халилт ${nf(W.over, 0)} мин · хоосон ${nf(W.empty, 0)} мин<br>Илгээсэн ${W.sent}, хүрсэн ${W.ok}, downlink ${W.dl}, дараалсан алдагдал max ${W.maxMiss} · аюулгүй горим ${W.safeN} · WDT reset ${W.wdtR} · duty хойшлолт ${W.dutyV}`;
    const el = ust.box && ust.box.querySelector("[data-a]"); if (el && uiK.a !== h) { uiK.a = h; el.innerHTML = h; }
  }
  function checks(K) {
    const days = (W.t - W.t0) / 86400, neutral = K.solar >= K.Iavg;
    return [[K.mg >= 10, "Холбоосын нөөц ≥ 10 дБ", `${nf(K.mg, 1)} дБ (SF${K.sf})`], [K.duty <= 0.01, "Duty cycle ≤ 1 %", `${nf(K.duty * 100, 3)} %`],
      [K.life >= 365 || neutral, "Батарейн нас ≥ 1 жил (эсвэл нарнаас эрчим хүчний тэнцвэртэй)", neutral ? `нар ${nf(K.solar, 2)} ≥ ${nf(K.Iavg, 2)} мА` : `${nf(K.life, 0)} хоног`],
      [days >= 2 && W.over < 1 && W.empty < 1, "≥ 2 хоног халилт, хоосролтгүй", `${nf(days, 1)} хоног · ${nf(W.over, 0)}/${nf(W.empty, 0)} мин`], [W.safeN >= 1 && W.safeOver < 1, "Холбоо таслахад аюулгүй горим ажилласан (халилтгүй)", `${W.safeN} удаа, ${nf(W.safeOver, 0)} мин`],
      [W.wdtR >= 1, "Мэдрэгч гацахад watchdog сэргээсэн", `${W.wdtR} удаа`]];
  }
  const I = {
    title: "IoT ухаалаг төхөөрөмж: ESP32 + LoRa насосны станц — төлөвийн машин, аюулгүй горим, watchdog, холбоосын төсөв, батарейн нас",
    goal: "Алслагдсан усан сангийн насосыг удирдах <b>ESP32 + LoRa</b> зангилааг зохионо: <b>мэдрэх–шийдэх–гүйцэтгэх–мэдээлэх</b> төлөвийн машин, <b>захын (edge)</b> ба <b>үүлэн</b> дүрэм, холбоо тасрахад <b>аюулгүй горим</b>, мэдрэгч гацахад <b>watchdog</b>. <b>LoRa холбоосын төсөв</b> (SF, чадал, зай, орчин), <b>time-on-air, duty cycle</b>, <b>унтах мөчлөг</b>-өөр <b>батарейн нас</b>-ыг тооцож, удирдлагын чанар (халилт, хоосролт) ба эрчим хүчний хоорондын тэнцвэрийг олно.",
    kit: ["ESP32 хавтан (deep-sleep), SX1276 LoRa модуль 868 МГц (сургалтын), 2 дБи антен", "Хэт авианы түвшний мэдрэгч, даралтын мэдрэгч, реле модуль (түгжигдсэн)", "Li-ion 3.7 В батарей 1–10 А·ц, нарны хавтан + цэнэглэгч", "Усан сан 8 м³, гүний насос 6 м³/ц, дээд түвшний хөвүүр (заавал биш)", "LoRaWAN гарц (5 дБи), сүлжээний ба аппын сервер"],
    theory: "<p><b>Холбоосын төсөв</b>: P_rx = P_tx + G_tx + G_rx − L_кабель − PL; PL(d) = FSPL(d₀) + 10·n·lg(d/d₀) + X_орчин, FSPL = 32.44 + 20·lg f[МГц] + 20·lg d[км]. Мэдрэг чанар S = −174 + 10·lg BW + NF + SNR_хязгаар(SF) (SF7 −7.5 … SF12 −20 дБ). Нөөц M = P_rx − S; сүүдэрлэлт σ-тай бол хүрэх магадлал Φ(M/σ) — найдвартай холбоонд M ≥ 10 дБ.</p>" +
      "<p><b>Time-on-air</b> (AN1200.13): T_sym = 2^SF/BW; T = (n_преамбул + 4.25)·T_sym + [8 + max(⌈(8PL − 4SF + 28 + 16)/(4(SF − 2DE))⌉·(CR + 4), 0)]·T_sym; SF нэгээр өсөхөд ToA ≈ 2 дахин. <b>Duty cycle</b> (сургалтын 1 %): T_мэдээ ≥ ToA/0.01. Их SF — хол, гэхдээ ToA, эрчим хүч, сувгийн ачаалал өснө.</p>" +
      "<p><b>Батарей</b>: I_дундаж = I_унтах + (I_идэвх·t_идэвх + I_tx·ToA + I_rx·t_rx)/T_мөчлөг; нас = C/I_дундаж. Унтах мөчлөг урт бол нас урт, гэхдээ <b>удирдлага ховор</b> → гистерезисийн босго давж халих/хоосрох эрсдэл. Нар: Q_өдөр ≈ P·η·t_нар/V.</p>" +
      "<p><b>Аюулгүй горим</b>: N удаа дараалан ACK/downlink ирэхгүй бол холбоо тасарсан гэж үзэж урьдчилан тодорхойлсон төлөвт орно — үүлэн удирдлагад «төлөвөө барих» нь насос асаалттай үед халилт үүсгэнэ; <b>зах дээрх гистерезис</b> руу шилжих эсвэл насосыг унтраах. <b>Watchdog</b>: программ гацвал (жишээ нь I²C шин) тогтоосон хугацаанд «тэжээгдээгүй» таймер MCU-г дахин эхлүүлнэ. <b>Тоног төхөөрөмжийн хамгаалалт</b> (дээд түвшний хөвүүр насосыг шууд таслах) программын алдаанаас үл хамаарна — олон давхар хамгаалалт.</p>",
    safety: "Насосны 230 В хэлхээг зөвхөн цахилгаанчин угсарна; зангилааны реле ба насосны контакторыг тусгаарлана, RCD (30 мА) суурилуулна. Худагны насос хуурай явалтаас хамгаалагдсан байх. Li-ion батарейг гэмтэл, хэт цэнэглэлт, 0 °C-аас доош цэнэглэлтээс хамгаалах (BMS). Антенны тулгуурыг газардуулж, аянгын хамгаалалт хийнэ. Радио төхөөрөмж тухайн орны давтамж, чадал, duty cycle-ийн зохицуулалтыг (сургалтын утга биш, бодит дүрэм) мөрдөнө.",
    steps: ["Зай ба орчинд тохирох SF, чадлыг сонгож холбоосын нөөцийг ≥ 10 дБ болгоно", "Мэдээллийн мөчлөг ба SF-ээр ToA, duty cycle, батарейн насыг тооцно", "Захын/үүлэн удирдлага, босгыг тохируулж ≥ 2 хоног халилт, хоосролтгүй ажиллуулна", "Холбоог таслаж аюулгүй горимын бодлогыг шалгана (халилтгүй байх ёстой)", "Мэдрэгчийг гацааж watchdog-гүй ба watchdog-той үеийг харьцуулна", "«Үнэлэх»-ээр бүх шалгуурыг давуулж үр дүнг бүртгэнэ"],
    params: [
      { k: "sf", n: "Тархалтын фактор SF", opts: [7, 8, 9, 10, 11, 12].map((s) => [s, "SF" + s]), v: 7 },
      { k: "bw", n: "Зурвас BW", opts: [[125, "125 кГц"], [250, "250 кГц"]], v: 125 },
      { k: "cr", n: "Кодын хурд CR", opts: [[1, "4/5"], [2, "4/6"], [3, "4/7"], [4, "4/8"]], v: 1 },
      { k: "ptx", n: "Дамжуулах чадал P_tx", u: "дБм", min: 2, max: 20, step: 1, v: 14 },
      { k: "dist", n: "Гарц хүртэлх зай d", u: "км", min: 0.5, max: 20, step: 0.5, v: 8 },
      { k: "env", n: "Орчин", opts: Object.entries(IO_ENV).map(([k, e]) => [k, e[0]]), v: "urban" },
      { k: "pl", n: "Аппын өгөгдөл (+13 байт LoRaWAN)", u: "байт", min: 4, max: 51, step: 1, v: 12 },
      { k: "tint", n: "Сэрэх/мэдээлэх мөчлөг", opts: [[1, "1 мин"], [2, "2 мин"], [5, "5 мин"], [10, "10 мин"], [15, "15 мин"], [30, "30 мин"], [60, "60 мин"]], v: 30 },
      { k: "ctl", n: "Удирдлагын байршил", opts: [["edge", "Зах (ESP32 дээр гистерезис)"], ["cloud", "Үүл (downlink командаар)"], ["hybrid", "Хосолсон (зах + үүлийн хяналт)"]], v: "cloud" },
      { k: "lon", n: "Насос асаах босго L_on", u: "%", min: 5, max: 60, step: 1, v: 30 },
      { k: "loff", n: "Насос унтраах босго L_off", u: "%", min: 40, max: 98, step: 1, v: 85 },
      { k: "safe", n: "Аюулгүй горимын бодлого", opts: [["hold", "Төлөвөө барих"], ["off", "Насос унтраах (fail-safe)"], ["local", "Зах дээрх гистерезис руу шилжих"]], v: "hold" },
      { k: "nmiss", n: "Холбоо тасарсныг тогтоох (дараалсан алдагдал)", min: 1, max: 10, step: 1, v: 3 },
      { k: "wdt", n: "Watchdog (WDT) идэвхтэй", bool: true, v: false },
      { k: "wdtT", n: "WDT хугацаа", u: "с", min: 1, max: 60, step: 1, v: 8 },
      { k: "float", n: "Дээд түвшний хөвүүр (тоног төхөөрөмжийн түгжээ)", bool: true, v: false },
      { k: "cap", n: "Батарейн багтаамж C", u: "мА·ц", min: 1000, max: 10000, step: 500, v: 3000 },
      { k: "sol", n: "Нарны хавтан", opts: [[0, "Байхгүй"], [0.5, "0.5 Вт"], [1, "1 Вт"], [2, "2 Вт"], [5, "5 Вт"]], v: 0 },
      { k: "ts", n: "Хугацааны хурдатгал (1 с =)", opts: [[60, "1 мин"], [600, "10 мин"], [3600, "1 цаг"]], v: 600 },
    ],
    actions: [{ k: "run", n: "Ажиллуулах / түр зогсоох", icon: "play", pri: true }, { k: "link", n: "Холбоо таслах / сэргээх (гарц)", icon: "stop" }, { k: "hang", n: "Мэдрэгч гацаах (I²C)", icon: "info" },
      { k: "meas", n: "Хэмжих → хүснэгт", icon: "flask" }, { k: "eval", n: "Үнэлэх", icon: "eye" }, { k: "new", n: "Шинэ туршилт (сан 50 %, батарей 100 %)", icon: "reset" }],
    chart: { x: "t, цаг", y: "%", type: "line", yr: [0, 105], series: [{ n: "Сангийн түвшин, %", c: "#0284c7" }, { n: "Батарей SOC, %", c: "#16a34a" }, { n: "Насос (0/100)", c: "#f59e0b" }] },
    cols: ["SF/BW", "P_tx, дБм", "d, км", "Нөөц, дБ", "ToA, мс", "Duty, %", "PDR, %", "I_дундаж, мА", "Нас, хоног", "Халилт/хоосон, мин", "Аюулгүй/WDT", "Шалгуур"],
    view: { pos: [0.6, 7.6, 14.4], target: [0.6, 1.8, -0.4] },
    reset() { seed = newSeed(); build(); X.plotClear(); X.result(null); uiK = {}; dK = ""; const K = link_(); drawSM(K); liveUI(K); X.act("run", { on: true }); X.act("link", { on: false }); },
    onParam(k) { const K = link_(); if (["sf", "ptx", "dist", "env", "bw"].includes(k)) X.step(0); if (["tint", "cap", "sol", "pl", "cr"].includes(k)) X.step(1); if (["ctl", "lon", "loff"].includes(k)) X.step(2); if (k === "safe" || k === "nmiss") X.step(3); if (k === "wdt") X.step(4); drawSM(K); liveUI(K); },
    onAction(k) {
      const K = link_();
      if (k === "run") { W.run = !W.run; X.act("run", { on: W.run }); }
      else if (k === "link") { W.gwDown = !W.gwDown; X.act("link", { on: W.gwDown }); lg(W.gwDown ? "Гарц унтарлаа (холбоо тасарсан)" : "Гарц сэргэв"); X.step(3); }
      else if (k === "hang") { if (W.stuck) { W.stuck = false; W.hang = false; lg("Гараар reset хийв"); } else { W.hang = true; lg("Дараагийн сэрэлтэд I²C шин гацна"); } X.step(4); }
      else if (k === "new") { seed = newSeed(); build(); X.plotClear(); X.result(null); X.act("link", { on: false }); X.act("run", { on: true }); }
      else { const ck = checks(K), sc = ck.filter((c) => c[0]).length;
        X.row([`SF${K.sf}/${K.bw}`, +P.ptx, +K.d, +K.mg.toFixed(1), +(K.ta.T * 1000).toFixed(1), +(K.duty * 100).toFixed(3), W.sent ? Math.round(W.ok / W.sent * 100) : "—", +K.Iavg.toFixed(3), Math.round(K.life), `${Math.round(W.over)}/${Math.round(W.empty)}`, `${W.safeN}/${W.wdtR}`, `${sc}/${ck.length}`]);
        if (k === "eval") { X.result(`<b>${sc === ck.length ? "Бүх шалгуур давсан" : `${sc}/${ck.length} шалгуур давсан`}.</b> ` + ck.map(([ok, n, v]) => `${okc(ok)} ${esc(n)}: <b>${esc(v)}</b>`).join("; ") + `. ToA = ${nf(K.ta.T * 1000, 1)} мс (T_sym ${nf(K.ta.ts * 1000, 2)} мс, ${K.ta.n} тэмдэгт${K.ta.de ? ", LDRO" : ""}), I_дундаж = ${nf(K.Iavg, 3)} мА (идэвх ${nf(IO_I.act * IO_I.tAct / K.Tint, 3)}, TX ${nf(K.Itx * K.ta.T / K.Tint, 3)}, унтах ${IO_I.sleep}).`); X.step(5); } }
      drawSM(K); liveUI(K); X.sync();
    },
    tick(dt) {
      if (!W) return; dt = Math.min(0.05, dt); const K = link_();
      if (W.run) { const sim = dt * (+P.ts || 600), n = Math.max(1, Math.ceil(sim / 30)), h = sim / n; for (let i = 0; i < n; i++) step(h, K); }
      W.animT += dt; W.ringT += dt;
      water.scale.y = Math.max(0.01, W.L * 2.3); wM.color.copy(cW[W.L >= 0.99 ? 1 : 0]);
      pump.rotation.x += W.pump && !W.dead ? dt * 12 : 0; relM.emissiveIntensity = W.pump ? 2 : 0;
      const cur = W.anim.length ? W.anim[Math.min(W.anim.length - 1, Math.floor(W.animT / 0.3))] : "SLEEP";
      ledM[0].emissiveIntensity = !W.dead && (cur !== "SLEEP" || W.stuck) ? 2 : 0; ledM[1].emissiveIntensity = cur === "TX" || cur === "RX" ? 2.5 : 0; ledM[2].emissiveIntensity = W.safe || W.stuck || W.dead ? 1.5 + Math.sin(W.animT * 8) : 0;
      rings.forEach((m, i) => { const u = W.ringT * 1.2 - i * 0.25; m.visible = u > 0 && u < 1; if (m.visible) { const s = 0.4 + u * 4; m.scale.set(s, s, s); m.material.opacity = (1 - u) * 0.7; } });
      const th = (W.t / 3600) % 24, a = Math.PI * (th - 6) / 12; sun.visible = th > 6 && th < 18; sun.position.set(-6 + 12 * (th - 6) / 12, 4 + Math.sin(a) * 2, -3);
      if (g10(dt)) { lkM.color.copy(cLk[W.gwDown ? 0 : K.mg >= 10 ? 1 : K.mg >= 0 ? 2 : 3]); lkM.opacity = W.gwDown ? 0.25 : 0.8; gwL.set(W.gwDown ? "Гарц (унтарсан)" : `Гарц · ${nf(K.d, 1)} км`); }
      if (g5(dt)) { drawSM(K); liveUI(K); }
      if (g2(dt) && W.run) { const hh = +((W.t - W.t0) / 3600).toFixed(2); X.plot(0, hh, +(W.L * 100).toFixed(1)); X.plot(1, hh, +(W.soc * 100).toFixed(2)); X.plot(2, hh, W.pump ? 100 : 0); }
    },
    read() {
      if (!W) return []; const K = link_();
      return [["Цаг", fmtT(W.t)], ["Сангийн түвшин", nf(W.L * 100, 1), "%"], ["Насос", W.pump ? "ON" : "OFF"], ["Холбоосын нөөц", nf(K.mg, 1), "дБ"], ["Хүрэх магадлал Φ(M/σ)", nf(K.pOk * 100, 1), "%"], ["Time-on-air", nf(K.ta.T * 1000, 1), "мс"],
        ["Duty cycle", nf(K.duty * 100, 3), "%"], ["I_дундаж", nf(K.Iavg, 3), "мА"], ["Батарейн нас (наргүй)", nf(K.life, 0), "хоног"], ["Нарны дундаж цэнэг", nf(K.solar, 3), "мА"], ["SOC", nf(W.soc * 100, 1), "%"], ["Халилт / хоосон", `${nf(W.over, 0)} / ${nf(W.empty, 0)}`, "мин"]];
    },
    busy: () => !!W && W.run,
    snap: () => W && ({ seed, t: W.t, L: W.L, soc: W.soc, pump: W.pump, safe: W.safe, gw: W.gwDown, run: W.run, next: W.next }),
    load(s) { if (!s) return; const sd = num(s.seed, 0, 2 ** 31, 1) >>> 0; if (!W || sd !== seed) { seed = sd; build(); }   // дагагчийн 1.2 с тутмын load — seed ижил бол тоолуур/үйл явдлын бүртгэлийг тэглэхгүй
      W.t = num(s.t, 0, 3.2e7, W.t); W.L = num(s.L, 0, 1, 0.5); W.soc = num(s.soc, 0, 1, 1); W.pump = s.pump ? 1 : 0; W.safe = !!s.safe; W.gwDown = !!s.gw; W.run = s.run !== false; W.next = num(s.next, W.t, W.t + 4000, W.t + 30);
      X.act("run", { on: W.run }); X.act("link", { on: W.gwDown }); },
    dispose() {},
  };
  return I;
};

/* ======================= twin — конвейер–шүүрэгчийн дижитал ихэр: параметр таних, синхрончлол, виртуал ашиглалтад оруулалт ======================= */
const TW_OPS = { CPOS: "Тууз: авах байрлалд зогсоох", CON: "Тууз асаах (100 %)", COFF: "Тууз зогсоох", WB1: "Хүлээх: B1 гэрлийн хаалт",
  ZD: "Z доош", ZU: "Z дээш", YF: "Y урагш (тавих тал)", YB: "Y буцах (авах тал)", VON: "Вакуум асаах", VOFF: "Вакуум унтраах", WZD: "Хүлээх: Z доод мэдрэгч", WZU: "Хүлээх: Z дээд мэдрэгч",
  WYF: "Хүлээх: Y урд мэдрэгч", WYB: "Хүлээх: Y хойд мэдрэгч", WV: "Хүлээх: вакуумын реле", T05: "Хүлээх 0.5 с" };
const TW_PRE = {
  good: { n: "Зөв дараалал (түгжээтэй)", p: ["CPOS", "ZD", "WZD", "VON", "WV", "ZU", "WZU", "YF", "WYF", "ZD", "WZD", "VOFF", "T05", "ZU", "WZU", "YB", "WYB"] },
  bug1: { n: "Алдаатай 1: мэдрэгч хүлээхгүй", p: ["CPOS", "ZD", "VON", "ZU", "YF", "ZD", "VOFF", "ZU", "YB"] },
  bug2: { n: "Алдаатай 2: B1-гүй, хугацаагаар", p: ["CON", "T05", "COFF", "ZD", "WZD", "VON", "WV", "ZU", "WZU", "YF", "WYF", "ZD", "WZD", "VOFF", "T05", "ZU", "WZU", "YB", "WYB"] },
  bug3: { n: "Алдаатай 3: вакуум өндөрт унтрах", p: ["CPOS", "ZD", "WZD", "VON", "WV", "ZU", "WZU", "YF", "WYF", "VOFF", "ZD", "WZD", "ZU", "WZU", "YB", "WYB"] },
};
const TW = { xp: 0.98, xb: 0.6, x0: 0.05, tol: 0.01, Ts: 0.02, h: 0.005, nom: { K: 0.25, tau: 0.3, L: 0, ty1: 0.7, ty0: 0.7, tz1: 0.4, tz0: 0.4, tvac: 0.1 } };
M.twin = (X) => {
  const P = X.p, g5 = gate(5), ust = { box: null };
  let seed = newSeed(), RP = null, real = null, twn = null, run = null, idd = null, prog = TW_PRE.good.p.slice(), progN = TW_PRE.good.n, tcyl = Object.assign({}, TW.nom), valid = {}, dK = "", uiK = {}, devS = { n: 0, s: 0 }, lastVC = null;
  X.add(X.box(15.6, 0.04, 6.6, "#334155", { r: 0.9 }), 0, 0, 0);
  const tM = own(X, "#22d3ee", { op: 0.32, r: 0.3 }); tM.emissive = X.col("#0891b2"); tM.emissiveIntensity = 0.25;
  const [bcv, bcx] = canvas(64, 16); bcx.fillStyle = "#1f2937"; bcx.fillRect(0, 0, 64, 16); bcx.fillStyle = "#4b5563"; for (let i = 0; i < 4; i++) bcx.fillRect(i * 16, 0, 6, 16);
  const btex = ctex(bcv); btex.wrapS = btex.wrapT = T.RepeatWrapping; btex.repeat.set(24, 1);
  const bx = (x) => -6 + x * 10;
  function station(twin, zc) {
    const g = new T.Group(); g.position.set(0, 0, zc); X.g.add(g); const m = (c, o) => twin ? tM : (o ? own(X, c, o) : c), S = { g };
    g.add(at(X.box(12.4, 0.7, 0.9, m("#94a3b8", { m: 0.6, r: 0.35 })), 0, 0.04, 0));
    const belt = new T.Mesh(new T.BoxGeometry(12, 0.04, 0.7), twin ? tM : own(X, "#ffffff", { r: 0.8, map: btex })); belt.position.set(0, 0.76, 0); g.add(belt);
    g.add(at(X.box(12, 0.18, 0.06, m("#cbd5e1", { m: 0.6, r: 0.3 })), 0, 0.78, 0.5));
    [-0.5, 0.5].forEach((dz) => g.add(at(X.box(0.1, 1.0, 0.1, m("#475569")), bx(TW.xb), 0.78, dz * 1.3)));
    S.beam = new T.Mesh(new T.BoxGeometry(0.03, 0.03, 1.3), new T.MeshBasicMaterial({ color: X.col("#ef4444"), transparent: true, opacity: twin ? 0.3 : 0.8, toneMapped: false })); S.beam.position.set(bx(TW.xb), 1.05, 0); g.add(S.beam);
    const sl = at(X.box(1.2, 0.08, 1.1, m("#a1a1aa", { m: 0.5 })), bx(TW.xp), 0.55, 2.0); sl.rotation.x = 0.25; g.add(sl);
    [[-0.7, -0.4], [0.7, -0.4], [-0.7, 2.6], [0.7, 2.6]].forEach(([dx, z]) => g.add(at(X.box(0.1, 2.9, 0.1, m("#64748b", { m: 0.5 })), bx(TW.xp) + dx, 0.04, z)));
    g.add(at(X.box(0.12, 0.14, 3.2, m("#475569", { m: 0.5 })), bx(TW.xp) - 0.7, 2.9, 1.1)); g.add(at(X.box(0.12, 0.14, 3.2, m("#475569", { m: 0.5 })), bx(TW.xp) + 0.7, 2.9, 1.1));
    S.car = new T.Group(); S.car.position.set(bx(TW.xp), 2.9, 0); g.add(S.car); S.car.add(at(X.box(1.6, 0.2, 0.4, m("#0e7490", { m: 0.4 })), 0, 0, 0)); S.car.add(at(X.box(0.3, 0.7, 0.3, m("#1f2937")), 0, -0.6, 0));
    S.rod = new T.Group(); S.car.add(S.rod); S.rod.add(at(X.cyl(0.05, 0.05, 1.0, m("#d1d5db", { m: 0.85 })), 0, -1.0, 0)); S.rod.add(at(X.cyl(0.16, 0.12, 0.1, m("#111827")), 0, -1.1, 0));
    S.part = X.cyl(0.3, 0.3, 0.35, twin ? (S.pm = own(X, "#22c55e", { op: 0.55 })) : "#f59e0b", { seg: 24 }); g.add(S.part);
    if (!twin) X.tag(g, "Бодит станц: тууз (FOPDT хөтлөгч, энкодер), B1 гэрлийн хаалт, Y/Z пневмат цилиндр (төгсгөлийн мэдрэгчтэй), вакуум шүүрэгч"); else X.tag(g, "Дижитал ихэр: ижил геометр, таних параметр (K, τ, L, цилиндрийн хугацаа), синхрончлолтой");
    return S;
  }
  const SR = station(false, 0.8), ST_ = station(true, -2.9);
  X.label("Бодит станц", [-5.5, 1.6, 0.8]); X.label("Дижитал ихэр", [-5.5, 1.6, -2.9]);
  const dp = panel(X, 4.4, 2.2, 1024, "#0b1220"); dp.mesh.position.set(-2.6, 3.0, -3.42); X.g.add(dp.mesh); X.add(X.box(4.6, 2.4, 0.08, "#1f2937"), -2.6, 1.8, -3.5); X.add(X.box(0.15, 1.8, 0.15, "#475569"), -2.6, 0.04, -3.5);
  X.tag(dp.mesh, "Зөрүүний самбар: бодит ↔ ихэр");

  function hidden() { const r = rng(seed); return { K: 0.25 * (0.85 + 0.3 * r()), tau: 0.25 + 0.35 * r(), L: 0.06 + 0.14 * r(), ty1: 0.7 + 0.4 * r(), ty0: 0.6 + 0.4 * r(), tz1: 0.35 + 0.25 * r(), tz0: 0.3 + 0.25 * r(), tvac: 0.15 + 0.15 * r(), slip: 0.005 + 0.02 * r() }; }
  const twPrm = () => Object.assign({}, tcyl, { K: +P.tK, tau: Math.max(0.02, +P.tTau), L: +P.tL, slip: 0 });
  const mkPl = (prm) => ({ prm, v: 0, p: 0, ub: new Float64Array(256), ui: 0, u: 0, Y: 0, Z: 0, yt: 0, zt: 0, vac: 0, vacT: 0, part: { x: TW.x0, st: "belt" }, b1: 0, coll: "", t: 0 });
  // бодит/ихэр станцын нэг дэд алхам: FOPDT тууз, хоцрогдлын буфер, цилиндр, вакуум, мөргөлдөөний шалгалт
  function plStep(pl, h, noise) {
    const q = pl.prm, nd = clamp(Math.round(q.L / h), 0, 250); pl.ub[pl.ui] = pl.u; const ud = pl.ub[(pl.ui - nd + 256) % 256]; pl.ui = (pl.ui + 1) % 256;
    const dv = (q.K * ud - pl.v) * h / q.tau; pl.v += dv; pl.p += pl.v * h; pl.t += h;
    const pt = pl.part; if (pt.st === "belt") { pt.x += pl.v * h * (1 - q.slip); if (pt.x > 1.18) { pt.st = "lost"; pl.coll ||= "эд анги туузны төгсгөлөөс унав"; } }
    const mv = (c, tg, t1, t0) => c + clamp(tg - c, -h / t0, h / t1);
    pl.Y = mv(pl.Y, pl.yt, q.ty1, q.ty0); pl.Z = mv(pl.Z, pl.zt, q.tz1, q.tz0); pl.vacT = pl.vac ? pl.vacT + h : 0;
    if (pt.st === "belt" && pl.vac && pl.vacT >= q.tvac && pl.Z >= 0.98 && pl.Y <= 0.02 && Math.abs(pt.x - TW.xp) <= TW.tol && Math.abs(pl.v) < 0.005) pt.st = "held";
    if (pt.st === "held" && !pl.vac) { if (pl.Y >= 0.98 && pl.Z >= 0.95) pt.st = "placed"; else { pt.st = "dropped"; pl.coll ||= `эд анги өндрөөс унав (Z = ${nf(pl.Z, 2)}, Y = ${nf(pl.Y, 2)})`; } }
    if (!pl.coll && pl.Z > 0.3 && pl.Y > 0.1 && pl.Y < 0.9) pl.coll = `МӨРГӨЛДӨӨН: шүүрэгч хашлагыг мөргөв (Z = ${nf(pl.Z, 2)} доош байхад Y хөдөлсөн)`;
    if (!pl.coll && pt.st === "belt" && pl.Z > 0.6 && pl.Y < 0.1 && Math.abs(pt.x - TW.xp) < 0.045 && Math.abs(pl.v) > 0.01) pl.coll = "МӨРГӨЛДӨӨН: хөдөлж буй эд анги шүүрэгчийг мөргөв";
    pl.b1 = pt.st === "belt" && Math.abs(pt.x - TW.xb) < 0.015 ? 1 : 0;
    pl.y = Math.round(pl.p / 1e-4) * 1e-4 + (noise ? noise() : 0);
  }
  // PLC алхамын дарааллыг гүйцэтгэгч (нэг алхам/дэд алхам, хүлээлтийн хугацаа 6 с (тууз 12 с), ≤ 30 алхам)
  function seqStep(R, h) {
    if (R.done) return; R.t += h; const pl = R.pl; if (pl.coll) { R.err = pl.coll; R.done = true; return; }
    if (R.pc >= R.prog.length) { R.done = true; R.T = R.t; if (pl.part.st !== "placed") R.err = R.err || `мөчлөг дууссан ч эд анги тавигдаагүй (${{ belt: "туузан дээр", held: "шүүрэгчид", dropped: "унасан", lost: "алдагдсан" }[pl.part.st] || pl.part.st})`; return; }
    const op = R.prog[R.pc]; let nx = false; R.w += h;
    switch (op) {
      case "CON": pl.u = 1; nx = true; break; case "COFF": pl.u = 0; nx = true; break; case "ZD": pl.zt = 1; nx = true; break; case "ZU": pl.zt = 0; nx = true; break;
      case "YF": pl.yt = 1; nx = true; break; case "YB": pl.yt = 0; nx = true; break; case "VON": pl.vac = 1; nx = true; break; case "VOFF": pl.vac = 0; nx = true; break;
      // ихрийн төлөвөөр зогсох замыг таамаглана: тасалсны дараах явалт ≈ v̂·(L̂ + τ̂)
      case "CPOS": if (!R.ph) { pl.u = 1; if (twn.part.x + twn.v * (R.tw.L + R.tw.tau) >= TW.xp) { pl.u = 0; R.ph = 1; } } else if (Math.abs(pl.v) < 0.004 && R.w > 0.05) { R.off = (pl.part.x - TW.xp) * 1000; nx = true; } break;
      case "WB1": nx = !!pl.b1; break; case "WZD": nx = pl.Z >= 0.98; break; case "WZU": nx = pl.Z <= 0.02; break; case "WYF": nx = pl.Y >= 0.98; break;
      case "WYB": nx = pl.Y <= 0.02; break; case "WV": nx = pl.part.st === "held"; break; case "T05": nx = R.w >= 0.5; break;
    }
    if (nx) { R.pc++; R.w = 0; R.ph = 0; }
    if (R.w > (op === "CPOS" ? 12 : 6) && !R.done) { R.err = `алхам ${R.pc + 1} (${TW_OPS[op]}): хүлээлт ${op === "CPOS" ? 12 : 6} с хэтэрсэн`; R.done = true; }
  }
  function startRun(kind) {
    real = mkPl(RP); twn = mkPl(twPrm()); const nz = rng(seed + 99); real.noise = () => nz.g() * 2e-5; devS = { n: 0, s: 0, max: 0 }; dK = "";
    const tw = twPrm(), shadow = kind === "real";
    run = { kind, R: { pl: kind === "vc" ? twn : real, prog: prog.slice(0, 30), pc: 0, t: 0, w: 0, ph: 0, done: false, err: "", T: 0, off: NaN,
      tw }, shadow, b1p: 0, sync: P.sync, wo: +P.wo, ph: 0, pB: 0 };
    X.chartCfg({ x: "t, с", y: "Δx = x_ихэр − x_бодит, мм", type: "line", xr: null, yr: null, lines: [{ y: 10, c: "#dc2626" }, { y: -10, c: "#dc2626" }], series: [{ n: "Эд ангийн байрлалын зөрүү Δx", c: "#7c3aed" }, { n: "Туузны хурд (бодит), мм/с ÷ 10", c: "#94a3b8" }] }); X.plotClear();
  }
  // синхрончлол: Люенбергерийн ажиглагч (энкодер) ба үйл явдлаар (B1) засах
  function shadowStep(h) {
    const tw = twn, rl = real; tw.u = rl.u; tw.yt = rl.yt; tw.zt = rl.zt; tw.vac = rl.vac;
    const p0 = tw.p; plStep(tw, h, null);
    if (run.sync === "obs" || run.sync === "both") { const wo = run.wo, e = rl.y - tw.p; tw.p += 2 * wo * e * h; tw.v += wo * wo * e * h; if (tw.part.st === "belt") tw.part.x += 2 * wo * e * h; }
    if ((run.sync === "event" || run.sync === "both")) { if (rl.b1 && !run.b1p && tw.part.st === "belt") { const xe = TW.xb - 0.015, tr = rl.y; tw.part.x = xe; if (tr > 0.1) { tw.prm.slip = clamp(1 - (xe - TW.x0) / tr, 0, 0.1); run.slip = tw.prm.slip; } } if (rl.Z >= 0.98 || rl.Z <= 0.02) tw.Z = rl.Z; if (rl.Y >= 0.98 || rl.Y <= 0.02) tw.Y = rl.Y; }
    run.b1p = rl.b1;
    if (tw.part.st === "belt" && rl.part.st === "belt") { const d = (tw.part.x - rl.part.x) * 1000; devS.n++; devS.s += d * d; devS.max = Math.max(devS.max, Math.abs(d)); run.dx = d; }
  }
  function finishRun() {
    const R = run.R, kind = run.kind, ok = !R.err && R.pl.part.st === "placed", key = prog.join(",") + "|" + [P.tK, P.tTau, P.tL].join(",");
    if (kind === "vc") { if (ok) valid[key] = R.T; lastVC = { ok, T: R.T, err: R.err }; X.step(3); }
    const pred = valid[key], rm = devS.n ? Math.sqrt(devS.s / devS.n) : NaN;
    X.row([kind === "vc" ? "Ихэр (VC)" : "Бодит", progN.slice(0, 26), `${nf(+P.tK, 3)}/${nf(+P.tTau, 2)}/${nf(+P.tL, 2)}`, kind === "vc" ? "—" : P.sync, ok ? +R.T.toFixed(2) : "—", Number.isFinite(R.off) ? +R.off.toFixed(1) : "—", Number.isFinite(rm) ? +rm.toFixed(1) : "—", ok ? "тавигдсан" : (R.err || "").slice(0, 60)]);
    let h = kind === "vc" ? `<b>Ихэр дээрх виртуал ашиглалтад оруулалт:</b> ${ok ? `алдаагүй, урьдчилсан мөчлөг <b>${nf(R.T, 2)} с</b> — бодит станцад шилжүүлж болно.` : `<b style="color:#b91c1c">${esc(R.err)}</b> — бодит станцад хүрэхээс өмнө илэрлээ (эвдрэл, зардалгүй). Дарааллыг засна уу.`}`
      : `<b>Бодит станц:</b> ${ok ? `амжилттай, мөчлөг <b>${nf(R.T, 2)} с</b>` : `<b style="color:#b91c1c">${esc(R.err)}</b>`}. Авах байрлалын зөрүү ${Number.isFinite(R.off) ? nf(R.off, 1) + " мм (хүлцэл ±10)" : "—"}; ихрийн байрлалын зөрүү RMSE ${nf(rm, 1)} мм, max ${nf(devS.max, 1)} мм (синхрончлол: ${esc(P.sync)})${Number.isFinite(run.slip) ? `; B1-ээр үнэлсэн туузны гулсалт ${nf(run.slip * 100, 2)} % (бодит ${nf(RP.slip * 100, 2)} %)` : ""}.` +
        (pred ? (ok ? ` Урьдчилсан мөчлөг ${nf(pred, 2)} с → алдаа ${nf((pred - R.T) / R.T * 100, 1)} %.` : ` Ихэр дээр давсан дараалал бодит станцад бүтэлгүйтэв — ихрийн загвар/синхрончлолыг сайжруулна уу.`) : ` <b>Энэ дараалал/параметрийг ихэр дээр баталгаажуулаагүй.</b>`);
    if (kind === "real") { X.step(4); if (Number.isFinite(rm) && rm <= 10) X.step(2); if (ok && pred && Math.abs(pred - R.T) / R.T < 0.05) X.step(5); }
    X.result(h); run.fin = true;
  }
  function stepTest() {
    const r = rng(seed + 7), u0 = +P.u0 / 100, pl = mkPl(Object.assign({}, RP)), sd = +P.noise / 1000, data = []; pl.part.st = "none";
    let yp = 0; for (let k = 0; k <= 3.2 / TW.h; k++) { const t = k * TW.h; pl.u = t >= 0.2 ? u0 : 0; plStep(pl, TW.h, null); if (k % 4 === 3) { const y = Math.round(pl.p / 1e-4) * 1e-4, v = (y - yp) / TW.Ts + r.g() * sd; yp = y; data.push([+(t + TW.h).toFixed(3), v]); } }
    idd = { u0, data, t0: 0.2 }; X.chartCfg({ x: "t, с", y: "Туузны хурд v, м/с", type: "line", xr: null, yr: null, lines: [], series: [{ n: "Хэмжсэн (энкодерын ялгавар)", c: "#94a3b8" }, { n: "Ихрийн загвар (K, τ, L)", c: "#2563eb" }] });
    X.plotSet(0, data.map(([t, v]) => [t, +v.toFixed(4)])); modelCurve(); X.step(0); X.note(`Алхамын туршилт: u 0 → ${P.u0} %, ${data.length} дээж (T_s = 20 мс)`);
  }
  // загварын хариу энкодерын ялгавартай ижил хэлбэрээр: v̂(t) = (p(t) − p(t − T_s))/T_s, p(s) = K·u₀·(s − τ(1 − e^(−s/τ)))
  const fpos = (t, K, tau, L, u0, t0) => { const s = t - t0 - L; return s <= 0 ? 0 : K * u0 * (s - tau * (1 - Math.exp(-s / tau))); };
  function fopdt(t, K, tau, L, u0, t0) { return (fpos(t, K, tau, L, u0, t0) - fpos(t - TW.Ts, K, tau, L, u0, t0)) / TW.Ts; }
  function rmse(K, tau, L) { if (!idd) return NaN; let s = 0; for (const [t, v] of idd.data) { const e = v - fopdt(t, K, tau, L, idd.u0, idd.t0); s += e * e; } return Math.sqrt(s / idd.data.length); }
  function modelCurve() { if (!idd) return; X.plotSet(1, idd.data.map(([t]) => [t, +fopdt(t, +P.tK, +P.tTau, +P.tL, idd.u0, idd.t0).toFixed(4)])); }
  // хамгийн бага квадрат: хоцрогдлын d (дээжээр) бүрд y[k+1] = a·y[k] + b·u[k−d] → τ = −T_s/ln a, K = b/(1 − a); RMSE хамгийн бага d
  function lsFit() {
    if (!idd) { X.note("Эхлээд алхамын туршилт хий", true); return; }
    const D = idd.data, n = D.length, uAt = (t) => (t >= idd.t0 ? idd.u0 : 0); let best = null;
    for (let d = 0; d <= 25; d++) { let sxx = 0, sxu = 0, suu = 0, sxy = 0, suy = 0;
      for (let k = 0; k < n - 1; k++) { const x = D[k][1], u = uAt(D[k][0] - d * TW.Ts), y = D[k + 1][1]; sxx += x * x; sxu += x * u; suu += u * u; sxy += x * y; suy += u * y; }
      const det = sxx * suu - sxu * sxu; if (Math.abs(det) < 1e-12) continue; const a = (sxy * suu - suy * sxu) / det, b = (sxx * suy - sxu * sxy) / det; if (!(a > 0 && a < 1)) continue;
      const tau = -TW.Ts / Math.log(a), K = b / (1 - a), L = Math.max(0, d * TW.Ts - TW.Ts / 2), e = rmse(K, tau, L); if (!best || e < best.e) best = { K, tau, L, e, d }; }
    if (!best) { X.note("Таних боломжгүй (өгөгдөл хангалтгүй)", true); return; }
    // 2-р шат: гаралтын алдааны (output-error) нарийвчлал — ARX-ийн LS нь регрессор дахь шуугианаас болж τ-г бага үнэлдэг (bias)
    const arx = best, q = [best.K, best.tau, best.L], dq = [0.01, 0.05, 0.02], lo = [0.05, 0.02, 0], hi = [0.5, 2, 0.5]; let eb = best.e;
    for (let it = 0; it < 60 && Math.max(dq[0] / 0.01, dq[1] / 0.05, dq[2] / 0.02) > 0.01; it++) { let imp = false;
      for (let j = 0; j < 3; j++) for (const sg of [1, -1]) { const v0 = q[j]; q[j] = clamp(v0 + sg * dq[j], lo[j], hi[j]); const e = rmse(q[0], q[1], q[2]); if (e < eb) { eb = e; imp = true; } else q[j] = v0; }
      if (!imp) for (let j = 0; j < 3; j++) dq[j] /= 2; }
    best = { K: q[0], tau: q[1], L: q[2], e: eb, d: arx.d };
    let my = 0; for (const p of D) my += p[1]; my /= n; let st = 0; for (const p of D) st += (p[1] - my) ** 2; const R2 = 1 - best.e * best.e * n / st;
    X.setParam("tK", +clamp(best.K, 0.1, 0.4).toFixed(3)); X.setParam("tTau", +clamp(best.tau, 0.05, 1.5).toFixed(2)); X.setParam("tL", +clamp(best.L, 0, 0.5).toFixed(2)); modelCurve(); X.step(1);
    X.row(["LS таних (ARX)", `d = ${arx.d}`, `${nf(arx.K, 3)}/${nf(arx.tau, 3)}/${nf(arx.L, 2)}`, "—", "—", "—", +(arx.e * 1000).toFixed(2), "тэгшитгэлийн алдаа"]);
    X.row(["OE нарийвчлал", "—", `${nf(best.K, 3)}/${nf(best.tau, 3)}/${nf(best.L, 2)}`, "—", "—", "—", +(best.e * 1000).toFixed(2), `R² = ${nf(R2, 4)}`]);
    X.result(`<b>Хамгийн бага квадратаар таних.</b> ARX (тэгшитгэлийн алдаа): K = ${nf(arx.K, 3)}, τ = ${nf(arx.tau, 3)} с, L = ${nf(arx.L, 2)} с, RMSE ${nf(arx.e * 1000, 2)} мм/с → гаралтын алдааны нарийвчлал: <b>K = ${nf(best.K, 3)} м/с (100 %-д), τ = ${nf(best.tau, 3)} с, L = ${nf(best.L, 3)} с</b>; RMSE = ${nf(best.e * 1000, 2)} мм/с, R² = ${nf(R2, 4)}. ` +
      `Анхны (паспортын) загвар K = ${TW.nom.K}, τ = ${TW.nom.tau}, L = 0 → RMSE ${nf(rmse(TW.nom.K, TW.nom.tau, 0) * 1000, 1)} мм/с. Ихрийн параметр шинэчлэгдлээ.`);
  }
  function drawDP() {
    const c = dp.c, Wd = dp.W, H = dp.H, tw = twPrm(), e = idd ? rmse(tw.K, tw.tau, tw.L) * 1000 : NaN;
    const L_ = [["Туузны загвар", `K ${nf(tw.K, 3)} м/с · τ ${nf(tw.tau, 2)} с · L ${nf(tw.L, 2)} с`, idd ? (e < 6 ? 1 : 0) : null], ["Таних RMSE", idd ? `${nf(e, 2)} мм/с (${idd.data.length} дээж)` : "алхамын туршилт хийгээгүй", idd ? (e < 6 ? 1 : 0) : null],
      ["Цилиндр (ихэр)", `Y ${nf(tcyl.ty1, 2)}/${nf(tcyl.ty0, 2)} · Z ${nf(tcyl.tz1, 2)}/${nf(tcyl.tz0, 2)} с`, tcyl === TW.nom ? 0 : 1], ["Синхрончлол", `${P.sync} · ω_o = ${P.wo} рад/с`, null],
      ["Δx (одоо)", run && run.shadow && Number.isFinite(run.dx) ? `${nf(run.dx, 1)} мм` : "—", run && Number.isFinite(run.dx) ? (Math.abs(run.dx) <= 10 ? 1 : 0) : null], ["Δx RMSE / max", devS.n ? `${nf(Math.sqrt(devS.s / devS.n), 1)} / ${nf(devS.max, 1)} мм` : "—", null],
      ["Сүүлийн VC", lastVC ? (lastVC.ok ? `OK, ${nf(lastVC.T, 2)} с` : lastVC.err.slice(0, 42)) : "—", lastVC ? (lastVC.ok ? 1 : 0) : null], ["Гүйлт", run ? `${run.kind === "vc" ? "ИХЭР" : "БОДИТ"} · алхам ${run.R.pc + 1}/${run.R.prog.length} · ${nf(run.R.t, 2)} с` : "зогссон", null]];
    const k = L_.map((l) => l[1]).join("|"); if (k === dK) return; dK = k;
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, Wd, H); txt(c, "Бодит ↔ дижитал ихэр", 24, 34, { f: F(28, 800), c: "#e2e8f0" });
    L_.forEach(([a, b, ok], i) => { const y = 90 + i * 52; txt(c, a, 24, y, { f: F(22, 800), c: "#93c5fd" }); txt(c, b, 300, y, { f: FM(21), c: ok == null ? "#e2e8f0" : ok ? "#86efac" : "#fca5a5" }); }); dp.up();
  }
  function liveUI() {
    uiMount(X, `<div style="display:grid;gap:4px;font-size:12.5px;line-height:1.4"><b>PLC алхамын дараалал (${esc(progN)})</b><ol data-p style="margin:0 0 0 18px;padding:0"></ol></div>`, () => (uiK = {}), ust);
    const pc = run && !run.fin ? run.R.pc : -1, h = prog.map((o, i) => `<li style="${i === pc ? "color:#b91c1c;font-weight:700" : ""}">${esc(TW_OPS[o])}</li>`).join("");
    const el = ust.box && ust.box.querySelector("[data-p]"); if (el && uiK.p !== h) { uiK.p = h; el.innerHTML = h; }
  }
  const P0 = { x: TW.x0, st: "belt" };
  function show(S, pl, on) { const pt = pl ? pl.part : P0, Y = pl ? pl.Y : 0, Z = pl ? pl.Z : 0;
      S.car.position.z = Y * 2.0; S.rod.position.y = -Z * 0.67;
      const zc = S.g.position.z; if (pt.st === "belt") S.part.position.set(bx(pt.x), 0.78, 0); else if (pt.st === "held") S.part.position.set(bx(TW.xp), 2.9 - 1.1 - Z * 0.67 - 0.35, Y * 2.0);
      else if (pt.st === "placed") S.part.position.set(bx(TW.xp), 0.72, 2.0); else S.part.position.set(bx(Math.min(pt.x, 1.2)), 0.04, pt.st === "lost" ? 0.9 : Y * 2.0 + 0.3);
      S.part.visible = on && pt.st !== "none"; S.beam.material.opacity = pl && pl.b1 ? 1 : 0.35; }
  function draw() {
    show(SR, run && run.kind === "real" ? real : null, true); show(ST_, run ? twn : null, true);
    if (run && run.kind === "real") btex.offset.x = -(real.p * 20) % 1;
    if (ST_.pm) { const d = run && Number.isFinite(run.dx) ? Math.abs(run.dx) : 0; ST_.pm.color.copy(d <= 3 ? cG : d <= 10 ? cY : cR); }
  }
  const cG = X.col("#22c55e"), cY = X.col("#facc15"), cR = X.col("#ef4444");
  const I = {
    title: "Дижитал ихэр: конвейер–шүүрэгч станцын параметр таних (хамгийн бага квадрат), синхрончлол, PLC дарааллын виртуал ашиглалтад оруулалт",
    goal: "Бодит <b>конвейер + шүүрэгч</b> станцын хажууд хагас тунгалаг <b>дижитал ихэр</b> бий. ① Туузны хөтлөгчид <b>алхамын туршилт</b> хийж 1-р эрэмбийн + хоцрогдлын (<b>FOPDT: K, τ, L</b>) загварыг <b>хамгийн бага квадратаар</b> таньж RMSE-ээр үнэлнэ, цилиндрийн хугацааг хэмжинэ. ② Ихрийг бодит станцтай <b>энкодер + ажиглагч</b> ба <b>мэдрэгчийн үйл явдлаар</b> синхрончилж зөрүүг ±10 мм-т барина. ③ PLC-ийн <b>алхамын дарааллыг эхлээд ихэр дээр</b> ажиллуулж мөргөлдөөн, унагаалт, хүлээлтийн гацааг илрүүлж засаад <b>бодит станцад шилжүүлж</b>, мөчлөгийн хугацааны таамгийг шалгана.",
    kit: ["Туузан конвейер (мотор-редуктор, хөтлөгч, 0.1 мм нягтралтай энкодер)", "B1 гэрлийн хаалт, Y/Z пневмат цилиндр (төгсгөлийн соронзон мэдрэгч), вакуум шүүрэгч + даралтын реле", "PLC (алхамын дараалал), OPC UA / сүлжээгээр ихэртэй холбогдох", "Дижитал ихрийн программ (физик загвар, мөргөлдөөн шалгагч)", "Мэдээлэл цуглуулах, таних хэрэгсэл"],
    theory: "<p><b>FOPDT загвар</b>: τ·dv/dt + v = K·u(t − L). Алхамын хариу v(t) = K·u₀·(1 − e^(−(t − t₀ − L)/τ)), t > t₀ + L. Дискрет хэлбэр (T_s): v[k+1] = a·v[k] + b·u[k − d], a = e^(−T_s/τ), b = K(1 − a). Хоцрогдол d бүрд <b>хамгийн бага квадратаар</b> (нормаль тэгшитгэл [Σv² Σvu; Σvu Σu²]·[a b]ᵀ = [Σv·v⁺ Σu·v⁺]ᵀ) a, b-г олж, симуляцийн <b>RMSE = √(Σ(v − v̂)²/N)</b> хамгийн бага d-г сонгоно; R² = 1 − SS_res/SS_tot. Регрессор v[k] өөрөө шуугиантай тул ARX-ийн LS үнэлгээ хазайлттай (τ-г бага гаргадаг) — иймээс 2-р шатанд <b>гаралтын алдааны (output-error)</b> аргаар загварын симуляцийг хэмжилттэй шууд тааруулж (координатын хайлт) нарийвчилна. Загварыг хэмжилттэй ижил хэлбэрээр — энкодерын байрлалын ялгавар (p(t) − p(t − T_s))/T_s — харьцуулна.</p>" +
      "<p><b>Синхрончлол</b>: нээлттэй загвар (зөвхөн командаар) параметрийн алдаа, туузны гулсалтаас болж зөрөх тул хэмжилтээр засна. <b>Люенбергерийн ажиглагч</b>: p̂˙ = v̂ + l₁(y − p̂), v̂˙ = (K̂·u(t − L̂) − v̂)/τ̂ + l₂(y − p̂), l₁ = 2ω_o, l₂ = ω_o² (энкодер y туузны байрлалыг хэмжинэ — гулсалтыг харахгүй). <b>Үйл явдлаар</b>: B1 гэрлийн хаалт эд ангийн жинхэнэ байрлалыг өгөхөд ихрийн байрлалыг тэнцүүлж, энкодерын явалттай харьцуулан туузны <b>гулсалтыг</b> s = 1 − Δx_B1/Δp_энк үнэлнэ (энкодер гулсалтыг харахгүй); цилиндрийн төгсгөлийн мэдрэгчээр ихрийн цилиндрийг засна. ω_o их бол хурдан ч шуугианыг дамжуулна.</p>" +
      "<p><b>Виртуал ашиглалтад оруулалт</b> (VC): бодит PLC программыг ихэртэй холбож (software/hardware-in-the-loop) дарааллын алдаа — түгжээгүй хөдөлгөөн (Z доош байхад Y хөдлөх → мөргөлдөөн), мэдрэгч хүлээхгүй, вакуумыг эрт унтраах, хүлээлтийн гацааг <b>эвдрэлгүйгээр</b> олно. Таних параметр бодит байх тусам мөчлөгийн хугацаа ба зогсох байрлалын таамаг (тасалсны дараах явалт ≈ v·(L + τ)) нарийн болно.</p>",
    safety: "Бодит станцад шинэ программ ачаалахын өмнө хамгаалалтын хаалт хаалттай, аваарын зогсолт ажиллагаатай байх; эхний гүйлтийг бууруулсан хурд/даралтаар, нэг мөчлөгөөр ажиллуулна. Пневмат шүүрэгчийн хөдөлгөөний мужид гар оруулахгүй; засвар үйлчилгээнд даралтыг суллаж LOTO зүүнэ. Ихэр дээр давсан программ ч бодит станцын аюулгүй байдлын хэлхээг (ISO 13849) орлохгүй.",
    steps: ["Бодит туузанд алхамын туршилт хийж хэмжилт цуглуулна", "Хамгийн бага квадратаар K, τ, L-ийг таньж RMSE-г паспортын загвартай харьцуулна; цилиндрийн хугацааг хэмжинэ", "Синхрончлолын аргыг сонгож бодит гүйлтэд ихрийн зөрүүг ±10 мм-т барина", "Алдаатай дарааллыг ихэр дээр ажиллуулж мөргөлдөөн/унагаалтыг олж засна", "Ихэр дээр баталгаажсан дарааллыг бодит станцад шилжүүлнэ", "Урьдчилсан ба бодит мөчлөгийн хугацааны зөрүүг ≤ 5 % болгоно"],
    params: [
      { k: "pre", n: "PLC дарааллын бэлдэц", opts: Object.entries(TW_PRE).map(([k, p]) => [k, p.n]), v: "bug1" },
      { k: "sOp", n: "Оруулах алхам", opts: Object.entries(TW_OPS), v: "WZD" },
      { k: "sPos", n: "Байрлал (дугаар)", min: 1, max: 30, step: 1, v: 3 },
      { k: "u0", n: "Алхамын туршилтын хэмжээ u₀", u: "%", min: 20, max: 100, step: 5, v: 80 },
      { k: "noise", n: "Хурдны хэмжилтийн шуугиан σ", u: "мм/с", min: 0, max: 20, step: 1, v: 5 },
      { k: "tK", n: "Ихэр: K (100 %-д)", u: "м/с", min: 0.1, max: 0.4, step: 0.005, v: 0.25 },
      { k: "tTau", n: "Ихэр: τ", u: "с", min: 0.05, max: 1.5, step: 0.01, v: 0.3 },
      { k: "tL", n: "Ихэр: хоцрогдол L", u: "с", min: 0, max: 0.5, step: 0.01, v: 0 },
      { k: "sync", n: "Синхрончлол", opts: [["none", "Байхгүй (нээлттэй загвар)"], ["event", "Үйл явдал (B1, мэдрэгч)"], ["obs", "Ажиглагч (энкодер)"], ["both", "Ажиглагч + үйл явдал"]], v: "none" },
      { k: "wo", n: "Ажиглагчийн зурвас ω_o", u: "рад/с", min: 1, max: 50, step: 1, v: 10 },
    ],
    actions: [{ k: "step", n: "Алхамын туршилт (бодит тууз)", icon: "timer" }, { k: "ls", n: "Параметр таних (LS)", icon: "eye", pri: true }, { k: "cyl", n: "Цилиндрийн хугацаа хэмжих", icon: "timer" },
      { k: "load", n: "Бэлдэц ачаалах", icon: "board" }, { k: "ins", n: "Алхам оруулах", icon: "plus" }, { k: "del", n: "Алхам устгах (байрлалаас)", icon: "reset" },
      { k: "vc", n: "Ихэр дээр ажиллуулах (VC)", icon: "play" }, { k: "real", n: "Бодит станцад шилжүүлж ажиллуулах", icon: "play" }, { k: "stop", n: "Зогсоох / анхны байрлал", icon: "stop" }],
    chart: { x: "t, с", y: "Туузны хурд v, м/с", type: "line", series: [{ n: "Хэмжсэн (энкодерын ялгавар)", c: "#94a3b8" }, { n: "Ихрийн загвар (K, τ, L)", c: "#2563eb" }] },
    cols: ["Гүйлт", "Дараалал", "K/τ/L ихэр", "Синхрон", "Мөчлөг, с", "Авах байрлалын зөрүү, мм", "Δx RMSE, мм | RMSE мм/с", "Үр дүн"],
    view: { pos: [0.6, 10.2, 12.6], target: [0.3, 0.9, -0.7] },
    reset() { seed = newSeed(); RP = hidden(); real = twn = run = idd = null; prog = (TW_PRE[P.pre] || TW_PRE.bug1).p.slice(); progN = (TW_PRE[P.pre] || TW_PRE.bug1).n; tcyl = TW.nom; valid = {}; lastVC = null; devS = { n: 0, s: 0, max: 0 }; dK = ""; uiK = {}; X.plotClear(); X.result(null); draw(); drawDP(); liveUI(); },
    onParam(k) { if (["tK", "tTau", "tL"].includes(k)) { modelCurve(); X.step(1); } if (k === "sync" || k === "wo") X.step(2); if (k === "pre") X.note("«Бэлдэц ачаалах»-аар дарааллыг солино"); dK = ""; drawDP(); },
    onAction(k) {
      const busy = run && !run.fin;
      if (k === "step") stepTest();
      else if (k === "ls") lsFit();
      else if (k === "cyl") { const r = rng(seed + 31), j = () => 1 + 0.03 * r.g(); tcyl = { ty1: RP.ty1 * j(), ty0: RP.ty0 * j(), tz1: RP.tz1 * j(), tz0: RP.tz0 * j(), tvac: RP.tvac * j() }; X.note(`Цилиндр: Y ${nf(tcyl.ty1, 2)}/${nf(tcyl.ty0, 2)} с, Z ${nf(tcyl.tz1, 2)}/${nf(tcyl.tz0, 2)} с, вакуум ${nf(tcyl.tvac, 2)} с (төгсгөлийн мэдрэгчийн хугацаагаар)`); X.step(1); }
      else if (k === "load") { if (busy) return; const p = TW_PRE[P.pre] || TW_PRE.bug1; prog = p.p.slice(); progN = p.n; uiK = {}; }
      else if (k === "ins") { if (busy) return; if (prog.length >= 30) { X.note("≤ 30 алхам", true); return; } if (!TW_OPS[P.sOp]) return; prog.splice(clamp((+P.sPos | 0) - 1, 0, prog.length), 0, P.sOp); progN = "засварласан"; uiK = {}; }
      else if (k === "del") { if (busy) return; const i = (+P.sPos | 0) - 1; if (i < 0 || i >= prog.length) { X.note("Тийм дугаартай алхам алга", true); return; } prog.splice(i, 1); progN = "засварласан"; uiK = {}; }
      else if (k === "vc") { if (busy) return; startRun("vc"); X.note("Ихэр дээр виртуал ашиглалт эхэллээ"); }
      else if (k === "real") { if (busy) return; const key = prog.join(",") + "|" + [P.tK, P.tTau, P.tL].join(","); if (!valid[key]) X.note("Анхаар: энэ дараалал ихэр дээр баталгаажаагүй!", true); startRun("real"); }
      else if (k === "stop") { run = null; real = twn = null; X.note("Зогсоож анхны байрлалд оруулав"); }
      dK = ""; drawDP(); liveUI(); draw(); X.sync();
    },
    tick(dt) {
      dt = Math.min(0.05, dt);
      if (run && !run.fin) { const n = Math.max(1, Math.round(dt / TW.h));
        for (let i = 0; i < n && !run.R.done; i++) { if (run.kind === "real") { plStep(real, TW.h, real.noise); shadowStep(TW.h); } else plStep(twn, TW.h, null); seqStep(run.R, TW.h);
          if (run.kind === "real" && ++run.ph % 20 === 0 && Number.isFinite(run.dx)) { X.plot(0, +run.R.t.toFixed(2), +run.dx.toFixed(2)); X.plot(1, +run.R.t.toFixed(2), +(real.v * 100).toFixed(2)); } }
        if (run.R.done) finishRun(); }
      draw(); if (g5(dt)) { drawDP(); liveUI(); }
    },
    read() {
      const tw = twPrm(), e = idd ? rmse(tw.K, tw.tau, tw.L) * 1000 : NaN;
      return [["Ихэр: K / τ / L", `${nf(tw.K, 3)} / ${nf(tw.tau, 2)} / ${nf(tw.L, 2)}`], ["Таних RMSE", Number.isFinite(e) ? nf(e, 2) : "—", "мм/с"], ["Дараалал", `${prog.length} алхам (${progN})`], ["Гүйлт", run ? (run.kind === "vc" ? "ихэр" : "бодит") + (run.fin ? " — дууссан" : ` — алхам ${run.R.pc + 1}`) : "—"],
        ["Мөчлөг", run ? nf(run.R.T || run.R.t, 2) : "—", "с"], ["Авах байрлалын зөрүү", run && Number.isFinite(run.R.off) ? nf(run.R.off, 1) : "—", "мм"], ["Δx ихэр − бодит", run && Number.isFinite(run.dx) ? nf(run.dx, 1) : "—", "мм"], ["Сүүлийн VC", lastVC ? (lastVC.ok ? "OK" : "алдаатай") : "—"]];
    },
    busy: () => !!run && !run.fin,
    snap: () => ({ seed, prog, progN, tcyl: tcyl === TW.nom ? null : tcyl }),
    load(s) {
      if (!s) return; seed = num(s.seed, 0, 2 ** 31, 1) >>> 0; RP = hidden(); run = real = twn = null;
      if (Array.isArray(s.prog)) prog = s.prog.slice(0, 30).filter((o) => typeof o === "string" && Object.hasOwn(TW_OPS, o)); progN = String(s.progN || "хамтрагчийн").slice(0, 60);
      if (s.tcyl && typeof s.tcyl === "object") tcyl = { ty1: num(s.tcyl.ty1, 0.1, 3, 0.7), ty0: num(s.tcyl.ty0, 0.1, 3, 0.7), tz1: num(s.tcyl.tz1, 0.1, 3, 0.4), tz0: num(s.tcyl.tz0, 0.1, 3, 0.4), tvac: num(s.tcyl.tvac, 0.02, 2, 0.1) }; else tcyl = TW.nom;
      uiK = {}; dK = ""; liveUI(); drawDP(); draw();
    },
    dispose() {},
  };
  return I;
};

L.sim("mtctl", (X, mode, sub) => (M[mode] || M.driver)(X, sub));
})();
