/* surgalt.mn — лабораторийн хөдөлгүүр «bprod» (барилгын материалын үйлдвэрлэл — их сургуулийн бакалаврын түвшин).
   chem   — клинкерийн XRF шинжилгээ (ED-XRF, шахсан таблет): исэл, LSF/КН, SM, AM, Богийн тооцоо (ASTM C150), хайлмал фаз,
            гидратацийн дулаан; шохойн чулуу–шавар–төмрийн хүдэр–элсний түүхий хольцыг LSF/SM/AM зорилтоор шугаман системээр тооцох.
   brick  — тоосгоны үйлдвэрийн шугам (загвар): шавар бэлтгэх → вакуум шахагч + утсан огтлогч → хатаагч (Биготын муруй) →
            туннель зуух (573 °C кварцын хувирал, 900–1150 °C шатаалт) → хөргөлт; агшилт, 5 цагийн буцалгалтын ус шингээлт, C/B, бат бэх, өнгө.
   lambda — дулааны урсгал хэмжигч (ISO 8301 / ASTM C518): халуун/хүйтэн хавтан, мэдрэгч, хамгаалалтын хүрээ; 1-D шилжилтийн дулаан дамжуулалт
            (далд схем, Томасын алгоритм), тогтворжилтын шалгуур, λ = q·d/ΔT; нягт, чийг, дундаж температурын нөлөө (ISO 10456).
   pore   — бетоны өнгөлсөн зүсэлт стерео микроскопоор: агаарын бөмбөлгийн 2D Булийн загвар, шугаман траверс (ASTM C457) — A, α, L̄ (Powers);
            мөнгөн усны порозиметр (Washburn) — сүвний хэмжээний тархалт; хөлдөлт-гэсэлтийн тэсвэр (L̄ < 0.20 мм).
   plant  — цементийн үйлдвэрийн 3D технологийн схем (макет): карьер/бутлуур → түүхий эдийн тээрэм → циклон халаагч цамхаг → эргэдэг зуух →
            клинкер хөргөгч → цементийн тээрэм → силос; бүтээмж, дулааны хувийн зарцуулалт, цахилгаан, CO₂, чөлөөт шохой, зуухны температурын профиль.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; тавцангийн гадаргуу y = 0. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const nf = (v, d) => { if (v == null || !isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const fin = (v, d = 0) => isFinite(v) ? v : d;
// fx(v, d) — хүснэгтийн нүдэнд тогтмол бутархайтай мөр (core-ийн fmt тоог «850.0», «6.000» гэж харуулдаг)
const fx = (v, d = 0) => v == null || !isFinite(v) ? "—" : (+v).toFixed(d);
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gauss = (r) => { let u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _p = T ? new T.Vector3() : null;
// seg(mesh, a, b) — суурь нь y=0, өндөр нь 1 цилиндрийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.y = len; m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
function ctex(cv) { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
// cplane(w, h, pxW, {alpha}) → {mesh, cv, ctx, W, H, refresh()} — канвас бүхий хавтгай (+z тийш харна)
function cplane(w, h, W, o = {}) {
  const H = Math.round(W * h / w), cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d"), tex = ctex(cv);
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.alpha, depthWrite: !o.alpha, side: o.side2 ? T.DoubleSide : T.FrontSide }));
  if (o.alpha) mesh.renderOrder = 3;
  return { mesh, cv, ctx, W, H, tex, refresh() { tex.needsUpdate = true; } };
}
const FN = "Manrope, system-ui, sans-serif", MONO = "ui-monospace, Menlo, Consolas, monospace";
function tx(c, s, x, y, o = {}) { c.font = `${o.w || 600} ${o.s || 15}px ${o.m ? MONO : FN}`; c.fillStyle = o.c || "#e2e8f0"; c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillText(String(s), x, y); }
function txf(c, s, x, y, mw, o = {}) { let sz = o.s || 15; c.font = `${o.w || 600} ${sz}px ${o.m ? MONO : FN}`; const w = c.measureText(String(s)).width; if (w > mw && w > 0) sz = Math.max(8, Math.floor(sz * mw / w)); tx(c, s, x, y, Object.assign({}, o, { s: sz })); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// own — өөрийн (дундын биш) материал: өнгө, гэрэлтэлтийг кодоор өөрчилж болно; X.g-д холбогдсон бол core өөрөө чөлөөлнө
function own(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0, transparent: o.op != null && o.op < 1, opacity: o.op ?? 1, depthWrite: !(o.op != null && o.op < 1), side: o.side2 ? T.DoubleSide : T.FrontSide, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  return m;
}
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
// setCol(материал, "color"|"emissive", hex) — өнгө өөрчлөгдсөн үед л шинэчилнэ (кадр бүрд Color үүсгэхгүй)
const _cc = T ? new T.Color() : null;
function setCol(m, k, hex) { const u = m.userData; if (u["_" + k] === hex) return; u["_" + k] = hex; m[k].copy(_cc.set(hex).convertSRGBToLinear()); }
const h2r = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mixHex = (a, b, t) => { const A = h2r(a), B = h2r(b), k = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
// rampHex([[x, "#hex"], …], x) — өнгөний шкал
function rampHex(st, x) { if (x <= st[0][0]) return st[0][1]; for (let i = 1; i < st.length; i++) if (x <= st[i][0]) return mixHex(st[i - 1][1], st[i][1], (x - st[i - 1][0]) / (st[i][0] - st[i - 1][0])); return st[st.length - 1][1]; }
// Халуун биеийн гэрэлтэлтийн өнгө (°C) — 550 °C-аас доош гэрэлтэхгүй
const GLOW = [[450, "#000000"], [600, "#4a0500"], [700, "#8a1600"], [800, "#b92c00"], [900, "#dc4b00"], [1000, "#f26b05"], [1100, "#ff8b18"], [1200, "#ffa634"], [1300, "#ffbe56"], [1400, "#ffd47e"], [1500, "#ffe6a8"], [1700, "#fff3d6"]];
const glowHex = (tc) => rampHex(GLOW, tc);
const glowI = (tc) => clamp((tc - 480) / 500, 0, 1.6);
// Гауссын арилгалт (тэргүүлэх элемент сонгож) — A: n×n (эвдэрнэ), b: n → x эсвэл null (сингуляр)
function gsolve(A, b, n) {
  let sc = 0; for (let i = 0; i < n * n; i++) sc = Math.max(sc, Math.abs(A[i])); if (!(sc > 0)) return null;
  for (let k = 0; k < n; k++) {
    let pv = k, mx = Math.abs(A[k * n + k]); for (let i = k + 1; i < n; i++) { const v = Math.abs(A[i * n + k]); if (v > mx) { mx = v; pv = i; } }
    if (!(mx > sc * 1e-12)) return null;
    if (pv !== k) { for (let j = 0; j < n; j++) { const t = A[k * n + j]; A[k * n + j] = A[pv * n + j]; A[pv * n + j] = t; } const t = b[k]; b[k] = b[pv]; b[pv] = t; }
    for (let i = k + 1; i < n; i++) { const f = A[i * n + k] / A[k * n + k]; if (!f) continue; for (let j = k; j < n; j++) A[i * n + j] -= f * A[k * n + j]; b[i] -= f * b[k]; }
  }
  const x = new Float64Array(n); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i * n + j] * x[j]; x[i] = s / A[i * n + i]; }
  for (let i = 0; i < n; i++) if (!isFinite(x[i])) return null;
  return x;
}
// Канвас дээрх жижиг график: тэнхлэг, тор, гарчиг (дэлгэцэнд)
function axes(c, x0, y0, w, h, o) {
  c.fillStyle = o.bg || "#0f172a"; c.fillRect(x0, y0, w, h);
  c.strokeStyle = "rgba(148,163,184,.18)"; c.lineWidth = 1;
  const nx = o.nx || 5, ny = o.ny || 4;
  for (let i = 0; i <= nx; i++) { const x = x0 + w * i / nx; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 + h); c.stroke(); if (o.xl) tx(c, o.xl(i / nx), x, y0 + h + 13, { s: 12, c: "#94a3b8", a: "center" }); }
  for (let i = 0; i <= ny; i++) { const y = y0 + h * i / ny; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + w, y); c.stroke(); if (o.yl) tx(c, o.yl(1 - i / ny), x0 - 6, y, { s: 12, c: "#94a3b8", a: "right" }); }
  c.strokeStyle = "rgba(148,163,184,.55)"; c.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
  if (o.tx) tx(c, o.tx, x0 + w / 2, y0 + h + 30, { s: 13, c: "#cbd5e1", a: "center", w: 700 });
  if (o.ty) { c.save(); c.translate(x0 - 44, y0 + h / 2); c.rotate(-Math.PI / 2); tx(c, o.ty, 0, 0, { s: 13, c: "#cbd5e1", a: "center", w: 700 }); c.restore(); }
}
// InstancedMesh-ийн матрицыг байрлуулах (хуваарилалтгүй)
const EUL = T ? new T.Euler() : null;
function setInstE(im, i, x, y, z, sx, sy, sz, rx, ry, rz) { _p.set(x, y, z); _s.set(sx, sy, sz); EUL.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(EUL); _m4.compose(_p, _q, _s); im.setMatrixAt(i, _m4); }

/* ======================= chem — клинкерийн XRF, Богийн тооцоо, түүхий хольц ======================= */
const OXN = ["CaO", "SiO₂", "Al₂O₃", "Fe₂O₃", "MgO", "SO₃", "K₂O", "Na₂O"];
// Клинкерийн жишиг найрлага (масс %, XRF) ба чөлөөт CaO (этиленгликолийн арга)
const CLK = {
  opc: { n: "Энгийн портландцементийн клинкер (CEM I 42.5N)", sh: "CEM I", ox: [65.8, 21.6, 5.3, 3.3, 1.9, 0.9, 0.7, 0.2], f: 1.0 },
  hs: { n: "Өндөр C₃S — түргэн хатуурах (CEM I 52.5R)", sh: "52.5R", ox: [66.3, 20.7, 5.4, 3.1, 1.5, 1.2, 0.8, 0.2], f: 1.1 },
  sr: { n: "Сульфатад тэсвэртэй (SR, C₃A ≤ 5 %)", sh: "SR", ox: [64.6, 22.0, 3.9, 4.9, 2.1, 0.6, 0.5, 0.2], f: 0.8 },
  lh: { n: "Бага дулаантай, белит ихтэй (LH)", sh: "LH", ox: [62.8, 24.5, 4.0, 4.4, 1.6, 0.5, 0.6, 0.2], f: 0.6 },
  wh: { n: "Цагаан цементийн клинкер (Fe₂O₃ < 0.5 %)", sh: "Цагаан", ox: [68.5, 24.0, 4.6, 0.3, 0.6, 0.4, 0.1, 0.1], f: 1.2 },
};
// Түүхий эд (хуурай масс %, LOI — шаталтын алдагдал)
const RAW = [
  { n: "Шохойн чулуу", sh: "Шохойн ч.", c: "#ece8e1", ox: [52.6, 3.4, 0.9, 0.5, 1.1, 0.1, 0.2, 0.05], loi: 41.1 },
  { n: "Шавар", sh: "Шавар", c: "#a0703f", ox: [2.4, 60.5, 16.8, 7.2, 2.1, 0.3, 3.0, 0.9], loi: 6.6 },
  { n: "Төмрийн хүдэр", sh: "Төм. хүдэр", c: "#6e2a1b", ox: [1.6, 12.5, 3.2, 77.5, 0.6, 0.4, 0.2, 0.1], loi: 3.5 },
  { n: "Кварцын элс", sh: "Элс", c: "#e3cd92", ox: [0.9, 92.0, 3.4, 1.3, 0.3, 0.05, 0.8, 0.3], loi: 0.9 },
];
const lsfOf = (o) => o[0] / (2.8 * o[1] + 1.18 * o[2] + 0.65 * o[3]);
const khOf = (o) => (o[0] - 1.65 * o[2] - 0.35 * o[3] - 0.7 * o[5]) / (2.8 * o[1]);
const smOf = (o) => o[1] / Math.max(1e-6, o[2] + o[3]);
const amOf = (o) => o[2] / Math.max(1e-6, o[3]);
// Богийн тооцоо (ASTM C150, хавсралт A1): fc — чөлөөт CaO-г хасна
function bogue(o, fc) {
  const C = o[0] - fc, S = o[1], A = o[2], F = Math.max(1e-6, o[3]), Sx = o[5];
  let c3s, c2s, c3a, c4af, ss = false;
  if (A / F >= 0.64) { c3s = 4.071 * C - 7.6 * S - 6.718 * A - 1.43 * F - 2.852 * Sx; c3a = 2.65 * A - 1.692 * F; c4af = 3.043 * F; }
  else { ss = true; c3s = 4.071 * C - 7.6 * S - 4.479 * A - 2.859 * F - 2.852 * Sx; c3a = 0; c4af = 2.1 * A + 1.702 * F; }
  c3s = Math.max(0, c3s); c2s = 2.867 * S - 0.7544 * c3s;
  if (c2s < 0) { c3s = 3.8 * S; c2s = 0; } // шохой илүүдэлтэй: бүх цахиур C₃S-д
  c3a = Math.max(0, c3a);
  return { c3s, c2s, c3a, c4af, ss };
}
// Хайлмал фаз 1450 °C-д (Lea): A/F ≥ 1.38 → 3.0A + 2.25F + M + K + N; эс бөгөөс 8.2A − 5.22F + M + K + N
const liqOf = (o) => (o[2] / Math.max(1e-6, o[3]) >= 1.38 ? 3.0 * o[2] + 2.25 * o[3] : 8.2 * o[2] - 5.22 * o[3]) + Math.min(o[4], 2) + o[6] + o[7];
// Гидратацийн дулаан (Verbeck–Foster), Ж/г: 3 хоног, 90 хоног
const q3Of = (b) => 2.43 * b.c3s + 0.50 * b.c2s + 8.87 * b.c3a + 2.89 * b.c4af;
const q90Of = (b) => 4.35 * b.c3s + 1.76 * b.c2s + 13.02 * b.c3a + 4.10 * b.c4af;
function astmType(b, o) {
  const t = [];
  if (o[3] < 0.5) t.push("цагаан");
  if (b.c3s <= 35 && b.c2s >= 40 && b.c3a <= 7) t.push("IV (LH)");
  if (b.c3a <= 5 && b.c4af + 2 * b.c3a <= 25) t.push("V (HS)");
  else if (b.c3a <= 8) t.push("II (MS)");
  if (b.c3s >= 60) t.push("III (эрт)");
  if (!t.length || (b.c3a > 8 && b.c3s < 60)) t.push("I");
  return t.join(", ");
}
// XRF спектрийн шугамууд: [E, кэВ; элемент; оксидын индекс (−1 = хоолойн/тогтмол); мэдрэмж]
const XL = [[1.04, "Na", 7, 0.25], [1.25, "Mg", 4, 0.5], [1.49, "Al", 2, 0.8], [1.74, "Si", 1, 1.1], [2.31, "S", 5, 2.2], [2.70, "Rh Lα", -1, 7], [3.31, "K", 6, 3.4], [3.59, "", 6, 0.45],
  [3.69, "Ca", 0, 3.6], [4.01, "", 0, 0.48], [4.51, "Ti", -1, 2.5], [5.90, "Mn", -1, 1.6], [6.40, "Fe", 3, 6.5], [7.06, "", 3, 0.85]];
const NCH = 300, E0 = 0.6, E1 = 8.4;

const CHEM = (X) => {
  const p = X.p;
  /* ---- 3D: дискэн тээрэм, клинкер, таблет пресс, XRF, дэлгэц, түүхий хольцын аягууд ---- */
  const millG = new T.Group(); X.add(millG, -6.55, 0, -1.0);
  millG.add(X.rbox(1.8, 1.5, 1.7, 0.1, "#e5e7eb", { r: 0.5 }));
  const mlid = X.cyl(0.6, 0.62, 0.22, "#475569", { m: 0.5, r: 0.35 }); mlid.position.y = 1.48; millG.add(mlid);
  const mhd = X.box(0.5, 0.12, 0.14, "#1f2937"); mhd.position.y = 1.7; millG.add(mhd);
  const mkn = X.cyl(0.11, 0.11, 0.1, "#111827"); mkn.rotation.x = Math.PI / 2; mkn.position.set(0.55, 0.42, 0.85); millG.add(mkn);
  const mledM = own(X, "#1f2937", { e: "#22c55e", ei: 0 }); const mled = X.box(0.12, 0.08, 0.03, mledM); mled.position.set(0.25, 0.4, 0.86); millG.add(mled);
  const mtx = X.text("Дискэн тээрэм · WC", { w: 1.35, size: 44, color: "#334155" }); mtx.position.set(0, 0.95, 0.856); millG.add(mtx);
  X.tag(millG, "Дискэн (чичиргээт) тээрэм — вольфрамын карбид аяга, 60 с-д < 63 мкм");
  // клинкерийн аяга — үрлэн хэлбэртэй клинкер (InstancedMesh)
  const dish = X.add(X.cyl(0.78, 0.62, 0.16, "#e2e8f0", { r: 0.4 }), -6.35, 0, 1.55);
  X.tag(dish, "Клинкер (зуухнаас авсан үрэл 5–25 мм)");
  const nod = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), X.mat("#4a4d52", { r: 0.85, flat: true }), 26); X.add(nod, -6.35, 0, 1.55);
  { const r = rng(77); for (let i = 0; i < 26; i++) { const a = r() * TAU, rr2 = Math.sqrt(r()) * 0.55, s = 0.07 + r() * 0.07; setInstE(nod, i, Math.cos(a) * rr2, 0.16 + s * 0.7 + (i > 17 ? 0.1 : 0), Math.sin(a) * rr2, s, s * 0.85, s, r() * 3, r() * 3, 0); } nod.instanceMatrix.needsUpdate = true; }
  // таблет шахах гидравлик пресс (200 кН)
  const prG = new T.Group(); X.add(prG, -4.25, 0, -0.5);
  prG.add(X.rbox(1.7, 0.32, 1.4, 0.06, "#1f2937", { r: 0.5 }));
  [-0.62, 0.62].forEach((x) => { const c = X.cyl(0.07, 0.07, 2.7, "#cbd5e1", { m: 0.85, r: 0.25 }); c.position.set(x, 0.32, 0); prG.add(c); });
  const beam = X.box(1.6, 0.34, 0.55, "#1f2937", { m: 0.3 }); beam.position.y = 2.95; prG.add(beam);
  const cylH = X.cyl(0.26, 0.26, 0.6, "#334155", { m: 0.5 }); cylH.position.y = 2.35; prG.add(cylH);
  const ram = new T.Group(); ram.position.y = 2.35; prG.add(ram);
  const rod = X.cyl(0.13, 0.13, 1.0, "#e2e8f0", { m: 0.9, r: 0.2 }); rod.position.y = -1.0; ram.add(rod);
  const platen = X.cyl(0.3, 0.3, 0.1, "#94a3b8", { m: 0.8 }); platen.position.y = -1.1; ram.add(platen);
  const die = X.cyl(0.34, 0.34, 0.36, "#9ca3af", { m: 0.85, r: 0.3 }); die.position.y = 0.32; prG.add(die);
  const gauge = X.cyl(0.19, 0.19, 0.08, "#f8fafc", { r: 0.3 }); gauge.rotation.x = Math.PI / 2; gauge.position.set(0.55, 2.95 + 0.17, 0.32); prG.add(gauge);
  const gN = X.box(0.02, 0.15, 0.01, "#dc2626"); gN.position.set(0.55, 3.12, 0.37); prG.add(gN);
  const lever = X.cyl(0.035, 0.035, 1.1, "#111827"); lever.rotation.z = -0.9; lever.position.set(0.85, 0.5, 0.35); prG.add(lever);
  X.tag(prG, "Гидравлик пресс 200 кН — Ø40 мм таблет (борын хүчлийн суурьтай)");
  // таблет (дээж) — пресс → XRF карусель
  const pel = new T.Group(); X.add(pel, -4.25, -5, -0.5);
  pel.add(X.cyl(0.2, 0.2, 0.07, "#cbd5e1", { m: 0.7, r: 0.35 }));
  const pelTop = X.cyl(0.17, 0.17, 0.075, "#8b8f94", { r: 0.8 }); pel.add(pelTop);
  // XRF спектрометр (ширээний ED-XRF, Rh хоолой)
  const xg = new T.Group(); X.add(xg, -0.85, 0, -0.7);
  xg.add(X.rbox(3.8, 1.45, 2.8, 0.14, "#eef2f6", { r: 0.45 }));
  const xtop = X.rbox(3.7, 0.08, 2.7, 0.03, "#cbd5e1", { r: 0.4 }); xtop.position.y = 1.44; xg.add(xtop);
  const car = new T.Group(); car.position.set(-0.85, 1.52, 0.25); xg.add(car);
  car.add(X.cyl(0.9, 0.9, 0.08, "#334155", { m: 0.4, r: 0.4 }));
  const CUPS = [];
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8, cp = X.cyl(0.17, 0.17, 0.12, "#cbd5e1", { m: 0.8, r: 0.3 }); cp.position.set(Math.cos(a) * 0.62, 0.08, Math.sin(a) * 0.62); car.add(cp); CUPS.push(cp);
    if (i % 3 === 1) { const t2 = X.cyl(0.13, 0.13, 0.02, "#6b7280", { r: 0.8 }); t2.position.set(Math.cos(a) * 0.62, 0.2, Math.sin(a) * 0.62); car.add(t2); } }
  const hood = new T.Group(); hood.position.set(0.95, 1.48, 0.15); xg.add(hood);
  hood.add(X.cyl(0.62, 0.62, 0.16, "#475569", { m: 0.4, r: 0.4 }));
  const hinge = X.box(0.5, 0.2, 0.16, "#334155", { m: 0.5 }); hinge.position.set(0, 0.1, -0.66); hood.add(hinge);
  const lid = new T.Group(); lid.position.set(0, 0.2, -0.66); hood.add(lid);
  const lidM = X.cyl(0.6, 0.6, 0.22, "#1e3a8a", { m: 0.35, r: 0.35 }); lidM.position.set(0, -0.04, 0.66); lid.add(lidM);
  const lidH = X.box(0.42, 0.14, 0.16, "#1e3a8a", { m: 0.35, r: 0.35 }); lidH.position.set(0, 0.0, 0.08); lid.add(lidH);
  const lidK = X.box(0.3, 0.08, 0.12, "#0f172a"); lidK.position.set(0, 0.0, 1.3); lid.add(lidK);
  const ledM = own(X, "#1f2937", { e: "#22c55e", ei: 0.9 }); const led = X.box(1.5, 0.08, 0.03, ledM); led.position.set(0.75, 1.12, 1.41); xg.add(led);
  const xt = X.text("ED-XRF · Rh 50 кВ", { w: 1.7, size: 46, color: "#1e3a8a" }); xt.position.set(-0.8, 0.95, 1.405); xg.add(xt);
  const warn = X.text("⚠ Рентген", { w: 0.8, size: 40, color: "#b45309" }); warn.position.set(0.75, 0.75, 1.405); xg.add(warn);
  for (let i = 0; i < 7; i++) { const v = X.box(0.04, 0.5, 0.02, "#94a3b8"); v.position.set(-1.6 + i * 0.12, 0.2, 1.405); xg.add(v); }
  X.tag(xg, "ED-XRF спектрометр — Rh хоолой 50 кВ, SDD мэдрэгч, He орчин, 8 байрлалтай карусель", () => onAct("xrf"));
  // дэлгэц
  const mon = X.monitor({ w: 3.7, h: 2.25 }); X.add(mon.g, 3.6, 0, -1.9, -0.3);
  X.tag(mon.g, "Компьютер — спектр, тоон шинжилгээ (FP арга)");
  // түүхий хольцын 4 аяга (нунтаг) + шошго
  const tray = X.add(X.rbox(3.7, 0.08, 1.15, 0.03, "#94a3b8", { r: 0.5 }), 5.3, 0, 1.6);
  X.tag(tray, "Түүхий хольцын бүрдэл — хуурай массын харьцаа");
  const BK = RAW.map((m, i) => {
    const x = 3.98 + i * 0.88, g = new T.Group(); X.add(g, x, 0.08, 1.45);
    const gl = X.cyl(0.37, 0.35, 1.05, X.glass(), { open: true, seg: 26 }); gl.renderOrder = 2; g.add(gl);
    const bt = X.cyl(0.35, 0.35, 0.02, X.glass(), { seg: 26 }); g.add(bt);
    const pw = X.cyl(0.335, 0.32, 1, own(X, m.c, { r: 0.95 }), { seg: 22 }); pw.position.y = 0.02; pw.scale.y = 0.02; g.add(pw);
    const sg = cplane(0.82, 0.42, 220); sg.mesh.position.set(x, 0.32, 2.12); sg.mesh.rotation.x = -0.5; X.g.add(sg.mesh);
    X.tag(g, `${m.n}: CaO ${m.ox[0]} %, SiO₂ ${m.ox[1]} %, Al₂O₃ ${m.ox[2]} %, Fe₂O₃ ${m.ox[3]} %, LOI ${m.loi} %`);
    return { g, pw, sg, lv: 0.02, tg: 0.02 };
  });
  const lbX = X.label("XRF спектрометр", [-0.85, 2.55, -0.7]), lbP = X.label("Таблет пресс", [-4.25, 3.55, -0.5]);
  X.label("Клинкер", [-6.35, 0.75, 1.55]);
  const lbBig = X.label("", [-0.85, 3.2, -0.7], { cls: "big" });

  /* ---- спектр, хэмжилтийн төлөв ---- */
  const mu = new Float32Array(NCH), nz = new Float32Array(NCH);
  let st = "idle", ph = 0, auto = false, meas = null, mixRes = null, prog = 0, lastShow = null, monDirty = true, monT = 0, analysed = new Set(), nMeas = 0;
  const chE = (i) => E0 + (E1 - E0) * (i + 0.5) / NCH;
  function buildSpec(ox) {
    const r = rng(1234 + nMeas * 17);
    for (let i = 0; i < NCH; i++) {
      const E = chE(i); let v = 260 * Math.exp(-0.35 * E) * (1 - Math.exp(-(E - 0.5) * 2)) + 40; // тасралтгүй (тормозлох) цацраг + дэвсгэр
      for (const [El, , k, s] of XL) { const fw = Math.sqrt(0.0036 + 0.0024 * El), sg = fw / 2.355, c = k >= 0 ? ox[k] : (s > 5 ? 1 : 0.25), a = 520 * s * c * Math.exp(-0.5 * ((E - El) / sg) ** 2); v += a; }
      mu[i] = v; nz[i] = gauss(r);
    }
  }
  function sample() { return CLK[p.smp] || CLK.opc; }
  function measure() { // хэмжсэн исэл (FP аргын давтагдах чанар) + чөлөөт CaO
    const s = sample(), rel = [0.003, 0.005, 0.01, 0.012, 0.025, 0.03, 0.035, 0.08];
    const ox = s.ox.map((v, i) => Math.max(0.01, v * (1 + X.noise(rel[i])))), f = Math.max(0.05, s.f + X.noise(0.06));
    return { ox, f, k: p.smp, loi: Math.max(0.05, 0.3 + X.noise(0.05)) };
  }
  function evalOx(ox, f) { const b = bogue(ox, f); return { b, lsf: lsfOf(ox), kh: khOf(ox), sm: smOf(ox), am: amOf(ox), liq: liqOf(ox), q3: q3Of(b), q90: q90Of(b), typ: astmType(b, ox) }; }
  function showBars(ev, tag) {
    lastShow = { ev, tag };
    X.bars([["C₃S", +ev.b.c3s.toFixed(1), "#2563eb"], ["C₂S", +ev.b.c2s.toFixed(1), "#16a34a"], ["C₃A", +ev.b.c3a.toFixed(1), "#e11d48"], [ev.b.ss ? "ss" : "C₄AF", +ev.b.c4af.toFixed(1), "#a16207"], ["Хайлмал", +ev.liq.toFixed(1), "#f59e0b"]]);
    X.chartCfg({ x: `Клинкерийн эрдэс — ${tag}`, y: "Масс, %" });
  }
  /* ---- түүхий хольц: Σx = 1, LSF, SM, AM зорилт — 4×4 шугаман систем ---- */
  function solveMix() {
    const Lt = +p.lsf, St = +p.sm, At = +p.am, A = new Float64Array(16), b = new Float64Array(4);
    RAW.forEach((m, j) => { const o = m.ox; A[j] = o[0] - Lt * (2.8 * o[1] + 1.18 * o[2] + 0.65 * o[3]); A[4 + j] = o[1] - St * (o[2] + o[3]); A[8 + j] = o[2] - At * o[3]; A[12 + j] = 1; });
    b[3] = 1;
    const x = gsolve(A, b, 4);
    if (!x) return { ok: false, why: "систем сингуляр" };
    const neg = []; RAW.forEach((m, j) => { if (x[j] < -1e-4) neg.push(m.n); });
    const raw = new Array(8).fill(0); let loi = 0;
    RAW.forEach((m, j) => { const w = Math.max(0, x[j]); for (let k = 0; k < 8; k++) raw[k] += w * m.ox[k]; loi += w * m.loi; });
    const sw = RAW.reduce((s, m, j) => s + Math.max(0, x[j]), 0) || 1;
    for (let k = 0; k < 8; k++) raw[k] /= sw; loi /= sw;
    const kf = 1 / (1 - loi / 100), cl = raw.map((v) => v * kf);
    const lsf = lsfOf(cl), fc = clamp(0.6 + 28 * (lsf - 0.95) + 0.9 * (smOf(cl) - 2.5), 0.2, 4.5); // хэвийн шаталтад хүлээгдэх чөлөөт CaO
    return { ok: !neg.length, neg, x: Array.from(x), raw, loi, kf, cl, fc, ev: evalOx(cl, fc) };
  }
  function applyMix(rowIt) {
    mixRes = solveMix();
    const m = mixRes;
    BK.forEach((k, j) => { const v = m.x ? m.x[j] : 0; k.tg = clamp(v, 0, 1) * 0.95 + 0.02; drawSign(k, j, v, m.ok); });
    if (!m.ok) {
      X.result(m.x ? `<b>Шийдгүй:</b> зорилт LSF = ${(+p.lsf).toFixed(3)}, SM = ${(+p.sm).toFixed(2)}, AM = ${(+p.am).toFixed(2)}-д ${m.neg.join(", ")}-ийн хувь <b>сөрөг</b> гарлаа — эдгээр түүхий эдээр хүрэх боломжгүй. ${m.neg.includes("Төмрийн хүдэр") ? "AM хэт өндөр: Al₂O₃ нэмэх (боксит, каолин) шаардлагатай." : m.neg.includes("Кварцын элс") ? "SM хэт бага эсвэл AM хэт өндөр — шаварлаг хольц илүүдэж байна." : "Зорилтот модулиудыг хэвийн муж руу (LSF 0.92–0.98, SM 2.2–2.8, AM 1.3–2.0) ойртуул."}` : "Систем сингуляр — модулиудыг өөрчил.");
      X.note("Түүхий хольцын шийд сөрөг — зорилтыг өөрчил", true); return;
    }
    const e = m.ev;
    showBars(e, "түүхий хольцоос тооцсон");
    if (rowIt) { X.row(["Хольц → клинкер", fx(e.lsf, 3), fx(e.sm, 2), fx(e.am, 2), fx(e.b.c3s, 1), fx(e.b.c2s, 1), fx(e.b.c3a, 1), fx(e.b.c4af, 1), e.typ]); X.step(4); }
    X.result(`<b>Түүхий хольц (хуурай):</b> ${RAW.map((r, j) => `${r.n} <b>${(m.x[j] * 100).toFixed(1)} %</b>`).join(", ")}. Түүхий гурилын LOI = ${m.loi.toFixed(1)} % → гурил/клинкерийн коэффициент ${m.kf.toFixed(2)} (1 т клинкерт ${m.kf.toFixed(2)} т гурил). ` +
      `Клинкер: CaO ${m.cl[0].toFixed(1)} %, SiO₂ ${m.cl[1].toFixed(1)} %, Al₂O₃ ${m.cl[2].toFixed(1)} %, Fe₂O₃ ${m.cl[3].toFixed(1)} % → C₃S ${e.b.c3s.toFixed(0)} %, C₂S ${e.b.c2s.toFixed(0)} %, C₃A ${e.b.c3a.toFixed(1)} %, C₄AF ${e.b.c4af.toFixed(1)} %, хайлмал ${e.liq.toFixed(1)} % (ASTM C150: ${e.typ}). ` +
      `${e.liq < 23 ? "Хайлмал бага — шатаахад хэцүү, их түлш." : e.liq > 30 ? "Хайлмал их — бүрхүүл (coating) зузаарч, бөөгнөрөл үүсэх эрсдэлтэй." : "Хайлмал фаз хэвийн (23–30 %)."} Нүүрсний үнсний шингээлтийг тооцоогүй.`);
  }
  function drawSign(k, j, v, ok) {
    const c = k.sg.ctx, W = k.sg.W, H = k.sg.H; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); c.strokeStyle = "#94a3b8"; c.lineWidth = 3; c.strokeRect(1.5, 1.5, W - 3, H - 3);
    txf(c, RAW[j].sh, W / 2, H * 0.3, W - 14, { s: 28, w: 800, c: "#334155", a: "center" });
    txf(c, v == null ? "— %" : `${(v * 100).toFixed(1)} %`, W / 2, H * 0.72, W - 14, { s: 38, w: 800, c: !ok && v < 0 ? "#dc2626" : "#0f766e", a: "center", m: true });
    k.sg.refresh();
  }
  BK.forEach((k, j) => drawSign(k, j, null, true));
  /* ---- дэлгэц ---- */
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#1e293b"; c.fillRect(0, 0, W, 46); tx(c, "XRF — энерги дисперсийн спектр · Rh 50 кВ · He · 100 с", 16, 23, { s: 20, w: 800, c: "#e2e8f0" });
    const stt = st === "meas" ? `Хэмжиж байна ${(prog * 100).toFixed(0)} %` : st === "done" ? "Дууссан" : st === "ready" ? "Дээж бэлэн" : st === "idle" ? "Дээж хүлээж байна" : "Дээж бэлтгэж байна…";
    tx(c, stt, W - 16, 23, { s: 18, w: 700, c: st === "meas" ? "#fbbf24" : "#86efac", a: "right" });
    const x0 = 70, y0 = 66, pw = 560, ph = H - 66 - 70, f = st === "meas" ? prog : (st === "done" || st === "ret") ? 1 : 0;
    let mx = 0; for (let i = 0; i < NCH; i++) mx = Math.max(mx, mu[i]); const top = Math.sqrt(Math.max(1, mx * 1.08));
    axes(c, x0, y0, pw, ph, { nx: 8, ny: 4, xl: (t) => (E0 + (E1 - E0) * t).toFixed(1), yl: (t) => t ? Math.round((t * top) ** 2 * Math.max(f, 1e-3) / 1000) + "k" : "0", tx: "Энерги, кэВ", ty: "√импульс" });
    if (f > 0) {
      c.beginPath(); for (let i = 0; i < NCH; i++) { const m = mu[i] * f, v = Math.max(0, m + Math.sqrt(m) * nz[i] * 0.6), x = x0 + pw * (i + 0.5) / NCH, y = y0 + ph - ph * Math.sqrt(v / Math.max(f, 1e-3)) / top; i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.lineTo(x0 + pw, y0 + ph); c.lineTo(x0, y0 + ph); c.closePath(); c.fillStyle = "rgba(56,189,248,.22)"; c.fill();
      c.beginPath(); for (let i = 0; i < NCH; i++) { const m = mu[i] * f, v = Math.max(0, m + Math.sqrt(m) * nz[i] * 0.6), x = x0 + pw * (i + 0.5) / NCH, y = y0 + ph - ph * Math.sqrt(v / Math.max(f, 1e-3)) / top; i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.strokeStyle = "#38bdf8"; c.lineWidth = 2; c.stroke();
      for (const [El, nm, k] of XL) { if (!nm) continue; const i = Math.round((El - E0) / (E1 - E0) * NCH - 0.5), x = x0 + pw * (i + 0.5) / NCH, y = y0 + ph - ph * Math.sqrt(mu[clamp(i, 0, NCH - 1)]) / top; tx(c, nm, x, Math.max(y0 + 12, y - 12), { s: 15, w: 800, c: k < 0 ? "#94a3b8" : "#fde68a", a: "center" }); }
    } else tx(c, "Дээжийг карусельд ачаалж «XRF шинжилгээ» дарна уу", x0 + pw / 2, y0 + ph / 2, { s: 18, c: "#64748b", a: "center" });
    // баруун: исэл ба модуль
    const rx = 668, cw = W - rx - 16; c.fillStyle = "#111a2e"; rr(c, rx, 62, cw, H - 76, 12); c.fill();
    tx(c, meas && f >= 1 ? `Дээж: ${CLK[meas.k].sh}` : "Исэл, масс %", rx + 14, 84, { s: 17, w: 800, c: "#e2e8f0" });
    const show = meas && f >= 1 ? meas : null;
    OXN.forEach((n, i) => { const y = 114 + i * 30; tx(c, n, rx + 16, y, { s: 17, c: "#94a3b8" }); tx(c, show ? show.ox[i].toFixed(2) : "—", rx + cw - 16, y, { s: 18, w: 700, m: true, c: "#e2e8f0", a: "right" }); });
    if (show) { const e = evalOx(show.ox, show.f), y = 114 + 8 * 30 + 6;
      c.strokeStyle = "rgba(148,163,184,.3)"; c.beginPath(); c.moveTo(rx + 12, y - 16); c.lineTo(rx + cw - 12, y - 16); c.stroke();
      [["LSF", e.lsf.toFixed(3)], ["SM", e.sm.toFixed(2)], ["AM", e.am.toFixed(2)], ["C₃S / C₃A", `${e.b.c3s.toFixed(0)} / ${e.b.c3a.toFixed(1)}`]].forEach(([n, v], i) => { tx(c, n, rx + 16, y + 6 + i * 28, { s: 16, c: "#94a3b8" }); tx(c, v, rx + cw - 16, y + 6 + i * 28, { s: 17, w: 800, m: true, c: "#86efac", a: "right" }); }); }
    mon.refresh();
  }
  /* ---- төлөвийн машин ---- */
  const DUR = { grind: 1.0, press: 1.1, load: 0.9, xfer: 0.8, meas: 4.4, ret: 0.7 };
    function setState(s) { st = s; ph = 0; monDirty = true; }
  function prep() {
    if (st === "meas" || st === "xfer") { X.note("Хэмжилт явагдаж байна"); return; }
    if (st === "grind" || st === "press" || st === "load") return;
    meas = null; prog = 0; setState("grind"); X.step(0);
  }
  function startXRF() {
    if (st === "idle" || st === "done") { auto = true; prep(); return; }
    if (st !== "ready") { auto = true; return; }
    buildSpec(sample().ox); setState("xfer");
  }
  function finishMeas() {
    meas = measure(); nMeas++; analysed.add(meas.k);
    const e = evalOx(meas.ox, meas.f);
    X.row([CLK[meas.k].sh, fx(e.lsf, 3), fx(e.sm, 2), fx(e.am, 2), fx(e.b.c3s, 1), fx(e.b.c2s, 1), fx(e.b.c3a, 1), fx(e.b.c4af, 1), e.typ]);
    showBars(e, `${CLK[meas.k].sh} (XRF)`); X.step(1); X.step(2); X.step(3); if (analysed.size >= 3) X.step(5);
    const b = e.b, mods = `LSF = ${e.lsf.toFixed(3)} (КН = ${e.kh.toFixed(3)}), SM = ${e.sm.toFixed(2)}, AM = ${e.am.toFixed(2)}`;
    const imp = [];
    imp.push(b.c3s >= 60 ? "C₃S өндөр → эрт (2–7 хоногийн) бат бэх их, дулаан ялгаруулалт их" : b.c3s <= 40 ? "C₃S бага, C₂S их → эрт бат бэх бага, урт хугацаанд бат бэх өснө, дулаан бага (их эзэлхүүнтэй бетонд)" : "C₃S дунд → ердийн бат бэхийн өсөлт");
    imp.push(b.c3a <= 5 ? "C₃A ≤ 5 % → сульфатад тэсвэртэй (эттрингитийн тэлэлт бага)" : b.c3a > 8 ? "C₃A > 8 % → сульфатын орчинд (давсархаг хөрс, бохир ус) тохиромжгүй, барьцалдалт түргэн — гипсийн тохируулга чухал" : "C₃A 5–8 % → дунд зэрэг сульфатын тэсвэр");
    X.result(`<b>${CLK[meas.k].n}.</b> ${mods}. Бог: C₃S ${b.c3s.toFixed(1)} %, C₂S ${b.c2s.toFixed(1)} %, C₃A ${b.c3a.toFixed(1)} %, ${b.ss ? "(C₄AF+C₂F)" : "C₄AF"} ${b.c4af.toFixed(1)} % (f-CaO ${meas.f.toFixed(2)} %-ийг хассан). Хайлмал фаз 1450 °C-д ≈ ${e.liq.toFixed(1)} %. Гидратацийн дулаан ≈ ${e.q3.toFixed(0)} Ж/г (3 хоног), ${e.q90.toFixed(0)} Ж/г (90 хоног). ASTM C150: <b>${e.typ}</b>. ${imp.join("; ")}.`);
    X.note("XRF шинжилгээ дууслаа"); X.sync();
  }
  function onAct(k) {
    if (k === "prep") prep();
    else if (k === "xrf") startXRF();
    else if (k === "mix") { applyMix(true); }
    else if (k === "rec") {
      if (lastShow) { const e = lastShow.ev; X.row([lastShow.tag.replace(" (XRF)", ""), fx(e.lsf, 3), fx(e.sm, 2), fx(e.am, 2), fx(e.b.c3s, 1), fx(e.b.c2s, 1), fx(e.b.c3a, 1), fx(e.b.c4af, 1), e.typ]); }
      else X.note("Эхлээд шинжилгээ хийнэ үү");
    }
  }
  function place() { // таблетын байрлал төлөвөөс (пресс → карусель → хэмжих камер)
    const xp = xg.position, t = clamp(ph / (DUR[st] || 1), 0, 1);
    const prP = [prG.position.x, 0.69, prG.position.z], cP = [xp.x + car.position.x + 0.62, 1.64, xp.z + car.position.z], meP = [xp.x + hood.position.x, 1.64, xp.z + hood.position.z];
    let q = null, a = null, b = null, hop = 0;
    if (st === "press") q = t > 0.5 ? prP : null;
    else if (st === "load") { a = prP; b = cP; hop = 1.3; }
    else if (st === "ready" || st === "done") q = cP;
    else if (st === "xfer") { a = cP; b = meP; hop = 0.45; }
    else if (st === "meas") q = meP;
    else if (st === "ret") { a = meP; b = cP; hop = 0.45; }
    if (a) { const k = ease(t); pel.position.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k) + Math.sin(Math.PI * k) * hop, lerp(a[2], b[2], k)); pel.visible = true; }
    else if (q) { pel.position.set(q[0], q[1], q[2]); pel.visible = true; }
    else pel.visible = false;
  }
  const lidRot = { v: 0 };
  const I = {
    title: "Клинкерийн химийн шинжилгээ — XRF, Богийн тооцоо, түүхий хольцын тохируулга",
    goal: "Цементийн клинкерийн оксидын найрлагыг рентген флуоресценцийн (ED-XRF) аргаар тодорхойлж, <b>LSF, SM, AM</b> модулиуд болон Богийн аргаар <b>C₃S, C₂S, C₃A, C₄AF</b>-ийг тооцоолох; эрдсийн бүрэлдэхүүнээс эрт бат бэх, гидратацийн дулаан, сульфатын тэсвэрийг дүгнэх; шохойн чулуу, шавар, төмрийн хүдэр, элсний харьцааг зорилтот модулиар <b>шугаман тэгшитгэлийн системээр</b> тооцох.",
    kit: ["ED-XRF спектрометр (Rh анод 50 кВ, SDD мэдрэгч, He орчин, 8 байрлалтай карусель)", "Дискэн (чичиргээт) тээрэм, вольфрамын карбид аяга", "Гидравлик пресс 200 кН, Ø40 мм хэв, борын хүчил (суурь)", "Стандарт дээж (CRM) — шугам тохируулга", "Этиленгликол, 0.1 н HCl — чөлөөт CaO-г титрлэх", "Клинкер, шохойн чулуу, шавар, төмрийн хүдэр, кварцын элс"],
    theory: "<p><b>Модуль.</b> Шохойн ханалт LSF = CaO / (2.8SiO₂ + 1.18Al₂O₃ + 0.65Fe₂O₃) (0.92–0.98); Киндийн КН = (CaO − 1.65Al₂O₃ − 0.35Fe₂O₃ − 0.7SO₃)/(2.8SiO₂) (0.88–0.94); цахиурын SM = SiO₂/(Al₂O₃ + Fe₂O₃) (2.2–2.8); хөнгөнцагааны AM = Al₂O₃/Fe₂O₃ (1.3–2.0).</p>" +
      "<p><b>Богийн тооцоо</b> (ASTM C150, A/F ≥ 0.64): C₃S = 4.071C − 7.600S − 6.718A − 1.430F − 2.852S̄; C₂S = 2.867S − 0.7544C₃S; C₃A = 2.650A − 1.692F; C₄AF = 3.043F (C = CaO − f-CaO). A/F &lt; 0.64 бол C₃A = 0, (C₄AF + C₂F) = 2.100A + 1.702F.</p>" +
      "<p><b>Хайлмал фаз</b> 1450 °C-д (Lea): L = 3.0A + 2.25F + M + K + N (A/F ≥ 1.38). <b>Гидратацийн дулаан</b> (Verbeck–Foster): Q₃ = 2.43C₃S + 0.50C₂S + 8.87C₃A + 2.89C₄AF, Ж/г.</p>" +
      "<p><b>Түүхий хольц.</b> x<sub>j</sub> — түүхий эдийн хуурай массын хувь: Σx<sub>j</sub> = 1; Σx<sub>j</sub>[C<sub>j</sub> − LSF(2.8S<sub>j</sub> + 1.18A<sub>j</sub> + 0.65F<sub>j</sub>)] = 0; Σx<sub>j</sub>[S<sub>j</sub> − SM(A<sub>j</sub> + F<sub>j</sub>)] = 0; Σx<sub>j</sub>[A<sub>j</sub> − AM·F<sub>j</sub>] = 0 — 4×4 систем (Гауссын арга). Клинкер = гурил/(1 − LOI). Сөрөг x<sub>j</sub> — тухайн зорилтод хүрэх боломжгүй.</p>" +
      "<p><b>XRF.</b> Анодын цацраг атомын K-бүрхүүлийн электроныг сугалж, элемент бүр өөрийн шугамаар (Ca Kα 3.69, Si Kα 1.74, Fe Kα 6.40 кэВ) гэрэлтэнэ; эрчмийг үндсэн параметрийн (FP) аргаар концентрац болгоно (ISO 29581-2, ASTM C114-ийн нарийвчлалын шаардлага).</p>",
    safety: "Рентген спектрометрийн хамгаалалтын тагийг хэмжилтийн үед нээхгүй (блоклогчтой); ионжуулах цацрагийн дозиметр зүүнэ. Клинкерийн тоос нүд, арьсыг шүлтлэгээр түлэнхийлнэ — нүдний шил, бээлий, FFP2 амны хаалт. Пресс ажиллах үед гараа хэвнээс зайлуулна.",
    steps: ["Клинкерийн дээжийг сонгож дискэн тээрэмд нунтаглаж, 200 кН-оор таблет шахна («Дээж бэлтгэх»).", "Таблетыг XRF-ийн карусельд ачаалж исэлүүдийг хэмжинэ («XRF шинжилгээ»).", "LSF (КН), SM, AM модулиудыг тооцож хэвийн мужтай харьцуулна.", "Богийн аргаар C₃S, C₂S, C₃A, C₄AF-ийг тооцож ASTM C150-ийн төрөлтэй тулгана.", "Зорилтот LSF, SM, AM-ийг тохируулж түүхий хольцын харьцааг тооцоолно («Хольц тооцоолох»).", "Дор хаяж 3 төрлийн клинкер шинжилж эрт бат бэх, дулаан, сульфатын тэсвэрийг харьцуулна."],
    params: [
      { k: "smp", n: "Клинкерийн дээж", opts: Object.entries(CLK).map(([k, v]) => [k, v.n]), v: "opc" },
      { k: "lsf", n: "Зорилтот LSF", min: 0.86, max: 1.0, step: 0.005, v: 0.95, fmt: (v) => v.toFixed(3) },
      { k: "sm", n: "Зорилтот SM", min: 1.8, max: 3.2, step: 0.05, v: 2.5, fmt: (v) => v.toFixed(2) },
      { k: "am", n: "Зорилтот AM", min: 0.8, max: 2.6, step: 0.05, v: 1.6, fmt: (v) => v.toFixed(2) },
    ],
    actions: [{ k: "prep", n: "Дээж бэлтгэх", icon: "flask" }, { k: "xrf", n: "XRF шинжилгээ", icon: "zap", pri: true }, { k: "mix", n: "Хольц тооцоолох", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Клинкерийн эрдэс (Богийн тооцоо)", y: "Масс, %", lines: [{ y: 5, n: "C₃A ≤ 5 % (HS)", c: "#e11d48" }] },
    cols: ["Дээж", "LSF", "SM", "AM", "C₃S, %", "C₂S, %", "C₃A, %", "C₄AF, %", "ASTM C150"],
    view: { pos: [0.1, 7.4, 16.3], target: [0.0, 1.3, -0.3] },
    reset() { X.clearRows(); X.result(null); meas = null; mixRes = null; lastShow = null; analysed.clear(); auto = false; prog = 0; setState("idle"); X.bars([]); BK.forEach((k, j) => { k.tg = 0.02; drawSign(k, j, null, true); }); buildSpec(sample().ox); drawMon(); },
    onParam(k) {
      if (k === "smp") { auto = false; meas = null; prog = 0; setState("idle"); X.result(null); return; }
      if (mixRes) applyMix(false);
    },
    onAction(k) { onAct(k); },
    tick(dt, t) {
      ph += dt;
      if (st === "grind") { millG.position.x = -6.55 + Math.sin(t * 90) * 0.012; mledM.emissiveIntensity = 1.2; if (ph >= DUR.grind) { millG.position.x = -6.55; mledM.emissiveIntensity = 0; setState("press"); } }
      else if (st === "press") { const k = ph / DUR.press, d = k < 0.5 ? ease(k * 2) : ease((1 - k) * 2); ram.position.y = 2.35 - d * 0.55; gN.rotation.z = -d * 2.2; if (ph >= DUR.press) { ram.position.y = 2.35; gN.rotation.z = 0; setState("load"); } }
      else if (st === "load") { if (ph >= DUR.load) { setState("ready"); X.note("Таблет бэлэн — карусельд ачааллаа"); if (auto) { auto = false; startXRF(); } } }
      else if (st === "xfer") { if (ph >= DUR.xfer) setState("meas"); }
      else if (st === "meas") { prog = clamp(ph / DUR.meas, 0, 1); if (ph >= DUR.meas) { prog = 1; finishMeas(); setState("ret"); } }
      else if (st === "ret") { if (ph >= DUR.ret) setState("done"); }
      const lidTgt = st === "meas" ? 0 : st === "xfer" || st === "ret" ? -0.9 : -0.9; lidRot.v += (lidTgt - lidRot.v) * Math.min(1, dt * 6); lid.rotation.x = lidRot.v;
      if (st === "meas") ledM.emissive.setRGB(1, 0.55, 0.05); else ledM.emissive.setRGB(0.1, 0.8, 0.3);
      ledM.emissiveIntensity = st === "meas" ? 0.9 + 0.5 * Math.sin(t * 8) : 0.8;
            place();
      BK.forEach((k) => { if (Math.abs(k.lv - k.tg) > 1e-4) { k.lv += (k.tg - k.lv) * Math.min(1, dt * 3); k.pw.scale.y = Math.max(0.01, k.lv); } });
      monT += dt; if ((st === "meas" && monT > 0.18) || monDirty) { monT = 0; monDirty = false; drawMon(); }
      setL(lbBig, meas && (st === "done" || st === "ret") ? (() => { const e = evalOx(meas.ox, meas.f); return `LSF ${e.lsf.toFixed(3)} · SM ${e.sm.toFixed(2)} · AM ${e.am.toFixed(2)}`; })() : st === "meas" ? `Хэмжилт ${(prog * 100).toFixed(0)} %` : st === "idle" ? "Дээж бэлтгэнэ үү" : st === "ready" ? "Таблет бэлэн" : "Бэлтгэж байна…");
      void lbX; void lbP;
    },
    read() {
      const r = [];
      if (meas) { const e = evalOx(meas.ox, meas.f); r.push(["CaO · SiO₂", `${meas.ox[0].toFixed(2)} · ${meas.ox[1].toFixed(2)}`, "%"], ["Al₂O₃ · Fe₂O₃", `${meas.ox[2].toFixed(2)} · ${meas.ox[3].toFixed(2)}`, "%"], ["MgO · SO₃", `${meas.ox[4].toFixed(2)} · ${meas.ox[5].toFixed(2)}`, "%"], ["Чөлөөт CaO", meas.f.toFixed(2), "%"],
        ["LSF / КН", `${e.lsf.toFixed(3)} / ${e.kh.toFixed(3)}`], ["SM · AM", `${e.sm.toFixed(2)} · ${e.am.toFixed(2)}`], ["C₃S · C₂S", `${e.b.c3s.toFixed(1)} · ${e.b.c2s.toFixed(1)}`, "%"], ["C₃A · C₄AF", `${e.b.c3a.toFixed(1)} · ${e.b.c4af.toFixed(1)}`, "%"], ["Хайлмал (1450 °C)", e.liq.toFixed(1), "%"], ["Дулаан Q₃ / Q₉₀", `${e.q3.toFixed(0)} / ${e.q90.toFixed(0)}`, "Ж/г"]); }
      else r.push(["Төлөв", st === "meas" ? `хэмжилт ${(prog * 100).toFixed(0)} %` : st === "idle" ? "дээж бэлтгээгүй" : st === "ready" ? "таблет карусельд" : "бэлтгэж байна"]);
      if (mixRes && mixRes.x) r.push(["Хольц: шохойн ч./шавар/хүдэр/элс", mixRes.x.map((v) => (v * 100).toFixed(1)).join(" / "), "%"]);
      return r;
    },
    busy: () => st !== "idle" && st !== "done" && st !== "ready",
    snap: () => ({ st, ph: +ph.toFixed(2), m: meas ? { ox: meas.ox.map((v) => +v.toFixed(3)), f: +meas.f.toFixed(3), k: meas.k } : null, mix: !!mixRes }),
    load(s) {
      if (!s) return;
      if (s.m && Array.isArray(s.m.ox) && s.m.ox.length === 8 && CLK[s.m.k]) { meas = { ox: s.m.ox.map(Number), f: +s.m.f || 0, k: s.m.k, loi: 0.3 }; analysed.add(s.m.k); showBars(evalOx(meas.ox, meas.f), `${CLK[s.m.k].sh} (XRF)`); }
      if (typeof s.st === "string" && DUR[s.st] != null || ["idle", "ready", "done"].includes(s.st)) { st = s.st; ph = clamp(+s.ph || 0, 0, 10); if (st === "meas" || st === "xfer") buildSpec(sample().ox); monDirty = true; }
      if (s.mix && !mixRes) applyMix(false);
    },
  };
  buildSpec(sample().ox);
  return I;
};

/* ======================= brick — тоосгоны үйлдвэрийн шугам (загвар 1:5) ======================= */
// Шаврын шинж: w0 — хэвлэх чийг (хуурай массын %), wc — критик чийг, ds — хатаалтын агшилт, sens — хатаалтын мэдрэмж, qz — кварцын нөлөө (хөргөлтийн цууралт),
// Tv/wv — шилжилтийн (витрификацийн) төв ба өргөн, WA0/WAmin — 5 цаг буцалгалтын ус шингээлтийн муж, FSmax — шатаалтын агшилт, fc0/fcmax — бат бэх, Tb — хэт шатаалт
const CLAY = {
  red: { n: "Улаан шавар (иллит-каолинит, Fe₂O₃ ≈ 6 %)", sh: "Улаан шавар", raw: "#8b6a4f", w0: 21, wc: 12.5, ds: 6.0, sens: 1.0, qz: 1.0, Tv: 1040, wv: 55, WA0: 17.5, WAmin: 2.5, FSmax: 6.5, fc0: 9, fcmax: 48, Tb: 1110, ca: false,
    col: [[850, "#c98455", "улбар шар"], [950, "#bb5d33", "улаан"], [1050, "#9c3d24", "бараан улаан"], [1120, "#6f2b1d", "хүрэн"], [1180, "#4b211a", "бараан хүрэн"]] },
  loess: { n: "Шавранцар, лёсс (элсэрхэг — Монголын тоосгоны үйлдвэр)", sh: "Шавранцар", raw: "#9a7f5f", w0: 17, wc: 11, ds: 4.0, sens: 0.6, qz: 1.35, Tv: 1060, wv: 50, WA0: 19, WAmin: 6, FSmax: 4.5, fc0: 7, fcmax: 30, Tb: 1100, ca: false,
    col: [[850, "#d39d6c", "шаргал улбар"], [950, "#c98452", "улбар шар"], [1050, "#ae623a", "улаан хүрэн"], [1120, "#8b4b2d", "хүрэн"], [1180, "#6b3a26", "бараан хүрэн"]] },
  calc: { n: "Шохойт шавар (CaCO₃ ≈ 15 %)", sh: "Шохойт шавар", raw: "#a3987f", w0: 22, wc: 13, ds: 5.0, sens: 0.8, qz: 0.8, Tv: 1085, wv: 26, WA0: 21, WAmin: 9, FSmax: 3.2, fc0: 10, fcmax: 32, Tb: 1110, ca: true,
    col: [[850, "#e1c29a", "цайвар шаргал"], [950, "#e8d0a2", "цөцгий шар"], [1050, "#e4c891", "шар"], [1110, "#cfae76", "бараан шар"], [1180, "#8b6a3e", "хүрэн ногоовтор"]] },
  kaol: { n: "Каолинит шавар (галд тэсвэртэй, Fe₂O₃ ≈ 1.5 %)", sh: "Каолинит", raw: "#b9b3a7", w0: 24, wc: 14, ds: 7.0, sens: 1.3, qz: 0.6, Tv: 1170, wv: 70, WA0: 16, WAmin: 4, FSmax: 7.5, fc0: 10, fcmax: 55, Tb: 1320, ca: false,
    col: [[850, "#f0e5d2", "цагаан шаргал"], [950, "#eedcc0", "цөцгий"], [1050, "#e8d2ae", "цайвар шаргал"], [1150, "#dcc39a", "шаргал"], [1250, "#c9ab80", "бараан шаргал"]] },
};
const DRY = { soft: { n: "Зөөлөн — 48 ц, 35→85 °C", k: 0.55, h: 48 }, norm: { n: "Хэвийн — 30 ц, 40→100 °C", k: 0.8, h: 30 }, fast: { n: "Хурдан — 16 ц, 60→120 °C", k: 1.15, h: 16 } };
const sgm = (t) => 1 / (1 + Math.exp(-t));
function brickProps(C, Tp, rc, dr) {
  const v0 = sgm((800 - C.Tv) / C.wv), vn = clamp((sgm((Tp - C.Tv) / C.wv) - v0) / (1 - v0), 0, 1), over = Math.max(0, Tp - C.Tb);
  const dunt = clamp((rc - 45) / 75, 0, 1) * C.qz, dryR = C.sens * (DRY[dr] || DRY.norm).k;
  const WA = Math.max(0.5, C.WA0 - (C.WA0 - C.WAmin) * vn + over * 0.012);
  const FS = 0.25 + C.FSmax * vn - over * 0.055 + (C.ca ? -0.25 * sgm((Tp - 870) / 25) : 0); // шохойт: CaO-ийн хэлбэрээс бага зэрэг тэлэлт
  const CB = clamp(0.9 - 0.2 * vn - (C.ca ? 0.03 : 0), 0.55, 0.95), W24 = WA * CB;
  const fc = Math.max(2, (C.fc0 + (C.fcmax - C.fc0) * Math.pow(vn, 0.85)) * (1 - over * 0.005) * (1 - 0.4 * clamp(dunt, 0, 1)) * (dryR > 1 ? 0.82 : 1));
  const rho = (C.ca ? 2.7 : 2.65) / (1 + (C.ca ? 2.7 : 2.65) * WA / 100);
  let ci = 0; while (ci < C.col.length - 1 && Tp >= C.col[ci + 1][0]) ci++;
  return { vn, WA, FS, CB, W24, fc, rho, over, dunt, dryR, hex: rampHex(C.col.map((q) => [q[0], q[1]]), Tp), cname: C.col[ci][2] };
}
const gostM = (fc) => fc >= 30 ? "М300" : fc >= 25 ? "М250" : fc >= 20 ? "М200" : fc >= 17.5 ? "М175" : fc >= 15 ? "М150" : fc >= 12.5 ? "М125" : fc >= 10 ? "М100" : fc >= 7.5 ? "М75" : "М<75";
const astmG = (WA, CB, W24, fc) => { const cb = (lim) => CB <= lim || W24 <= 8; return WA <= 17 && cb(0.78) && fc >= 20.7 ? "SW" : WA <= 22 && cb(0.88) && fc >= 17.2 ? "MW" : fc >= 10.3 ? "NW" : "—"; };
// Шатаалтын горим: [цаг, °C] — 573 °C орчим удаан, шохойт шаварт 800 °C-д CaCO₃ задрах саатал
function fireSched(Tp, rc, ca) {
  const S = [[0, 20]]; let t = 0, Tc = 20;
  const ramp = (T2, r) => { t += Math.abs(T2 - Tc) / r; Tc = T2; S.push([t, Tc]); }, hold = (h) => { t += h; S.push([t, Tc]); };
  ramp(200, 50); ramp(450, 70); ramp(650, 40); if (ca) { ramp(820, 80); hold(1.5); } ramp(900, 80); ramp(Tp, 50); hold(3); ramp(650, 110); ramp(450, rc); ramp(40, 70);
  return S;
}
const schedT = (S, t) => { if (t <= 0) return S[0][1]; for (let i = 1; i < S.length; i++) if (t <= S[i][0]) return lerp(S[i - 1][1], S[i][1], (t - S[i - 1][0]) / Math.max(1e-9, S[i][0] - S[i - 1][0])); return S[S.length - 1][1]; };

const BRICK = (X) => {
  const p = X.p, ZL = -0.7; // шугамын тэнхлэг z
  const BL = 0.5, BW = 0.24, BH = 0.13; // загварын тоосго 1:5 (250×120×65 мм)
  const steel = X.mat("#64748b", { m: 0.55, r: 0.4 }), dark = X.mat("#334155", { m: 0.4, r: 0.45 }), yel = X.mat("#eab308", { m: 0.3, r: 0.5 });
  const clayM = own(X, "#8b6a4f", { r: 0.95 });
  /* ---- 1. Шавар бэлтгэх: хайрцган тэжээгч, булны бутлуур, туузан дамжуулга ---- */
  const S1 = -7.0;
  const hop = X.cyl(0.95, 0.5, 0.95, X.mat("#d97706", { m: 0.3, r: 0.5 }), { seg: 4 }); hop.rotation.y = Math.PI / 4; X.add(hop, S1, 1.75, ZL);
  X.add(X.box(1.22, 0.1, 1.22, clayM), S1, 2.6, ZL);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => X.add(X.box(0.07, 2.7, 0.07, steel), S1 + sx * 0.66, 0, ZL + sz * 0.66));
  [-1, 1].forEach((s) => { X.add(X.box(1.39, 0.05, 0.05, steel), S1, 2.0, ZL + s * 0.66); X.add(X.box(0.05, 0.05, 1.39, steel), S1 + s * 0.66, 2.0, ZL); });
  X.add(X.box(1.2, 0.5, 0.9, dark), S1, 0.62, ZL); X.add(X.box(1.05, 0.62, 0.76, steel), S1, 0, ZL); // бутлуурын их бие + суурь
  const rollGrp = [-0.17, 0.17].map((dx) => { const g = new T.Group(); X.add(g, S1 + dx, 1.3, ZL);
    const r = X.cyl(0.16, 0.16, 0.8, X.mat("#94a3b8", { m: 0.8, r: 0.3 }), { seg: 18 }); r.rotation.x = Math.PI / 2; r.position.z = -0.4; g.add(r);
    const rib = X.box(0.04, 0.04, 0.8, "#475569"); rib.position.set(0, 0.15, 0); rib.geometry.translate(0, -0.02, 0); g.add(rib); return g; });
  [-1, 1].forEach((s) => X.add(X.box(0.62, 0.22, 0.06, dark), S1, 1.12, ZL + s * 0.43)); // булны щёк
  const belt = X.box(2.0, 0.06, 0.5, X.mat("#1f2937", { r: 0.8 }));
  const bA = [S1 + 0.62, 0.78], bB = [-5.6, 1.66], bAng = Math.atan2(bB[1] - bA[1], bB[0] - bA[0]), bLen = Math.hypot(bB[0] - bA[0], bB[1] - bA[1]);
  belt.scale.x = bLen / 2.0; belt.rotation.z = bAng; X.add(belt, (bA[0] + bB[0]) / 2, (bA[1] + bB[1]) / 2 - 0.03, ZL);
  X.add(X.box(0.07, 0.76, 0.07, steel), bA[0] + 0.12, 0, ZL - 0.2); X.add(X.box(0.07, 1.55, 0.07, steel), bB[0] - 0.12, 0, ZL - 0.2);
  const NP = 9, parts = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), clayM, NP); X.g.add(parts);
  X.tag(hop, "Хайрцган тэжээгч — шаврыг тасралтгүй, тогтмол хэмжээгээр өгнө");
  X.tag(rollGrp[0], "Булны бутлуур — 2 мм хүртэл бутлаж, чулуулаг ялгана (булны завсар 1.5–2 мм)"); X.tag(rollGrp[1], "Булны бутлуур");
  /* ---- 2. Хутгагч + вакуум шахагч (шнек), мундштук, утсан огтлогч ---- */
  const S2 = -4.6;
  X.add(X.box(2.3, 0.6, 1.0, X.mat("#2563eb", { m: 0.3, r: 0.45 })), S2, 0, ZL); // их бие
  const trough = X.add(X.box(1.5, 0.42, 0.8, X.mat("#1e40af", { m: 0.3 })), S2 - 0.3, 1.25, ZL); X.add(X.box(1.36, 0.06, 0.62, clayM), S2 - 0.3, 1.58, ZL);
  X.add(X.box(0.3, 0.65, 0.6, X.mat("#1e40af", { m: 0.3 })), S2 - 0.85, 0.6, ZL);
  const shafts = [-0.14, 0.14].map((dz) => { const g = new T.Group(); g.position.set(S2 - 0.3, 1.47, ZL + dz); X.g.add(g); const sh = X.cyl(0.03, 0.03, 1.4, steel); sh.rotation.z = Math.PI / 2; sh.position.x = 0.7; g.add(sh);
    for (let i = 0; i < 6; i++) { const pd = X.box(0.05, 0.2, 0.06, steel); pd.geometry.translate(0, -0.1, 0); pd.position.set(-0.55 + i * 0.22, 0, 0); pd.rotation.x = i * 1.05; g.add(pd); } return g; });
  X.add(X.cyl(0.3, 0.3, 0.65, X.mat("#1d4ed8", { m: 0.35 })), S2 + 0.3, 0.6, ZL); // вакуум камер
  const vg = X.cyl(0.12, 0.12, 0.05, "#f8fafc"); vg.rotation.x = Math.PI / 2; X.add(vg, S2 + 0.3, 1.0, ZL + 0.3);
  const barrel = X.cyl(0.27, 0.27, 1.2, X.mat("#1e3a8a", { m: 0.4, r: 0.35 })); barrel.rotation.z = -Math.PI / 2; X.add(barrel, S2 + 0.55, 0.92, ZL);
  const dieB = X.cyl(0.27, 0.2, 0.3, X.mat("#94a3b8", { m: 0.85, r: 0.25 })); dieB.rotation.z = -Math.PI / 2; X.add(dieB, S2 + 1.75, 0.92, ZL);
  const motor = X.cyl(0.26, 0.26, 0.6, X.mat("#0f766e", { m: 0.4 })); motor.rotation.z = Math.PI / 2; X.add(motor, S2 - 0.55, 0.9, ZL + 0.25);
  const coup = X.cyl(0.12, 0.12, 0.2, yel); coup.rotation.z = Math.PI / 2; X.add(coup, S2 - 0.55, 0.9, ZL + 0.25);
  X.add(X.box(0.24, 0.36, 0.3, X.mat("#0f172a")), S2 + 0.85, 0.6, ZL - 0.4); // вакуум насос
  X.tag(barrel, "Вакуум шахагч (шнек пресс) — агааргүйжүүлж 1.5–2.5 МПа-д мундштукээр шахна");
  X.tag(trough, "Хоёр голтой хутгагч — ус нэмж хэвлэх чийгт (w₀) хүргэнэ");
  // гарч буй шаврын багана: огтлол 250×120 мм (загварт 0.5 × 0.24), 65 мм-ээр зүснэ
  const X0 = S2 + 2.05, XC = -1.55, CY = 0.8; // мундштукийн ам, огтлогч, баганын доод
  X.add(X.box(XC - X0 + 0.5, 0.05, 0.62, steel), (X0 + XC + 0.5) / 2, 0.7, ZL);
  for (let i = 0; i < 8; i++) { const rl = X.cyl(0.035, 0.035, 0.6, X.mat("#cbd5e1", { m: 0.8 })); rl.rotation.x = Math.PI / 2; X.add(rl, X0 + 0.08 + i * 0.16, 0.765, ZL - 0.3); }
  [X0 + 0.06, XC + 0.44].forEach((x) => { X.add(X.box(0.06, 0.7, 0.06, steel), x, 0, ZL - 0.28); X.add(X.box(0.06, 0.7, 0.06, steel), x, 0, ZL + 0.28); });
  const colM = own(X, "#6f5642", { r: 0.75 });
  const column = X.add(X.box(1, BW, BL, colM), X0, CY, ZL); column.scale.x = 0.001;
  const cutter = new T.Group(); X.add(cutter, XC, 0, ZL);
  [-0.36, 0.36].forEach((dz) => { const c = X.box(0.06, 1.55, 0.06, yel); c.position.z = dz; cutter.add(c); });
  const cb = X.box(0.1, 0.08, 0.8, yel); cb.position.y = 1.55; cutter.add(cb);
  const harp = new T.Group(); harp.position.y = 1.4; cutter.add(harp);
  harp.add(X.box(0.56, 0.06, 0.72, yel));
  for (let i = 0; i < 4; i++) { const w = X.cyl(0.006, 0.006, 0.7, X.mat("#e5e7eb", { m: 0.9 })); w.rotation.x = Math.PI / 2; w.position.set(-0.2 + i * 0.13, -0.32, -0.35); harp.add(w);
    [-0.35, 0.35].forEach((z) => { const h2 = X.box(0.012, 0.32, 0.012, X.mat("#e5e7eb", { m: 0.9 })); h2.position.set(-0.2 + i * 0.13, -0.32, z); harp.add(h2); }); }
  X.tag(cutter, "Олон утастай огтлогч — баганыг 65 мм зузаан тоосго болгон зүснэ");
  /* ---- 3. Камерын хатаагч ---- */
  const S3 = 0.0, DW = 2.0, DH = 1.9, DD = 1.7;
  const dwall = X.mat("#cbd5e1", { r: 0.7 }), dIn = X.mat("#94a3b8", { r: 0.8 });
  X.add(X.box(DW, DH, 0.08, dwall), S3, 0, ZL - DD / 2); [-1, 1].forEach((s) => X.add(X.box(0.08, DH, DD, dwall), S3 + s * DW / 2, 0, ZL));
  X.add(X.box(DW + 0.08, 0.1, DD + 0.08, dwall), S3, DH, ZL); X.add(X.box(DW, 0.05, DD, dIn), S3, 0, ZL);
  const fanH = X.add(X.cyl(0.36, 0.36, 0.3, X.mat("#475569", { m: 0.4 })), S3 - 0.45, DH + 0.1, ZL - 0.2);
  const fan = new T.Group(); X.add(fan, S3 - 0.45, DH + 0.43, ZL - 0.2);
  for (let i = 0; i < 4; i++) { const b = X.box(0.3, 0.02, 0.08, "#e2e8f0"); b.position.x = 0.15; const g2 = new T.Group(); g2.rotation.y = i * Math.PI / 2; g2.add(b); fan.add(g2); }
  const htrM = own(X, "#3f1d1d", { e: "#ff4d1f", ei: 0 }); const htr = X.box(1.6, 0.06, 0.12, htrM); X.add(htr, S3, 0.06, ZL - DD / 2 + 0.12);
  X.add(X.box(0.5, 0.3, 0.3, X.mat("#94a3b8", { m: 0.5 })), S3 + 0.5, DH + 0.1, ZL - 0.2);
  const rack = X.mat("#78716c", { m: 0.5 });
  [0.15, 0.7, 1.25].forEach((y) => X.add(X.box(DW - 0.3, 0.03, DD - 0.4, rack), S3, y, ZL));
  [-1, 1].forEach((s) => [-1, 1].forEach((t2) => X.add(X.box(0.04, 1.4, 0.04, rack), S3 + s * (DW / 2 - 0.2), 0, ZL + t2 * (DD / 2 - 0.25))));
  const ND = 18, dryM = own(X, "#6f5642", { r: 0.85 }), dryB = new T.InstancedMesh(new T.BoxGeometry(BL, BH, BW), dryM, ND); X.g.add(dryB);
  const dryPos = []; for (let s = 0; s < 3; s++) for (let i = 0; i < 6; i++) dryPos.push([S3 - 0.55 + (i % 3) * 0.55, 0.18 + s * 0.55 + BH / 2, ZL - 0.28 + Math.floor(i / 3) * 0.56]);
  X.tag(htr, "Хатаагчийн халаалт — зуухны хөргөлтийн бүсийн халуун агаарыг ашиглана");
  X.tag(fanH, "Сэнс — агаарын эргэлт, чийг зайлуулах");
  /* ---- 4. Туннель зуух (урд талаас зүсэлттэй) ---- */
  const K0 = 1.5, K1 = 6.0, KH = 1.5, KD = 1.4, KX = (K0 + K1) / 2, KL = K1 - K0, KB = 0.12;
  const shellM = X.mat("#6b7280", { m: 0.5, r: 0.45 }), refr = X.mat("#c08457", { r: 0.9 }), refr2 = X.mat("#e8d5b5", { r: 0.95 });
  X.add(X.box(K1 + 1.0 - (K0 - 0.15), KB, KD + 0.2, shellM), (K0 - 0.15 + K1 + 1.0) / 2, 0, ZL); // суурь, замын дэр
  X.add(X.box(KL, KH, 0.14, shellM), KX, KB, ZL - KD / 2 - 0.03); X.add(X.box(KL, KH - 0.06, 0.1, refr), KX, KB, ZL - KD / 2 + 0.09); // арын хана: ган + галд тэсвэртэй тоосго
  X.add(X.box(KL, 0.42, 0.14, shellM), KX, KB, ZL + KD / 2 + 0.03); X.add(X.box(KL, 0.42, 0.06, refr2), KX, KB, ZL + KD / 2 - 0.07); // урд — доод хэсэг (зүсэлт)
  const AY = KB + KH - 0.45, AR = KD / 2 + 0.1, th0 = Math.acos(0.32 / AR), th1 = Math.PI - Math.asin(Math.sqrt(Math.max(0, 1 - ((KD / 2) / AR) ** 2)) ) ;
  const arcO = new T.Mesh(new T.CylinderGeometry(AR, AR, KL, 24, 1, true, th0, th1 - th0 + 0.35), X.mat("#6b7280", { m: 0.5, r: 0.45 })); arcO.rotation.z = Math.PI / 2; arcO.position.set(KX, AY, ZL); X.g.add(arcO);
  const arcI = new T.Mesh(new T.CylinderGeometry(AR - 0.06, AR - 0.06, KL, 24, 1, true, th0, th1 - th0 + 0.35), new T.MeshStandardMaterial({ color: X.col("#d9b98f"), roughness: 0.95, side: T.BackSide })); arcI.rotation.z = Math.PI / 2; arcI.position.set(KX, AY, ZL); X.g.add(arcI);
  [K0, K1].forEach((x) => { const s2 = x === K0 ? -1 : 1; X.add(X.box(0.12, KH + 0.4 - 0.85, KD + 0.24), x + s2 * 0.06, 0.95, ZL); [-1, 1].forEach((sz) => X.add(X.box(0.12, 0.85, 0.14), x + s2 * 0.06, KB, ZL + sz * (KD / 2 + 0.05))); });
  // ар хананы гэрэлтэх хавтангууд (14 бүс) — температурын профиль
  const NZ = 14, zoneM = [], zoneMesh = [];
  for (let i = 0; i < NZ; i++) { const m = own(X, "#5b4636", { r: 0.9, e: "#000000", ei: 1 }); zoneM.push(m); const z = X.box(KL / NZ - 0.02, KH - 0.3, 0.03, m); X.add(z, K0 + (i + 0.5) * KL / NZ, 0.25, ZL - KD / 2 + 0.155); zoneMesh.push(z); }
  // шатаагчид (галын бүс), яндан, сэнс
  const flames = [];
  [6, 7, 8].forEach((i) => { const x = K0 + (i + 0.5) * KL / NZ; const b = X.cyl(0.08, 0.08, 0.35, X.mat("#1f2937", { m: 0.6 })); b.rotation.x = Math.PI / 2; X.add(b, x, 1.2, ZL - KD / 2 - 0.25);
    const fl = new T.Mesh(new T.ConeGeometry(0.09, 0.45, 12, 1, true), new T.MeshBasicMaterial({ color: X.col("#ff8a1f"), transparent: true, opacity: 0.75, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    fl.rotation.x = Math.PI / 2; fl.position.set(x, 1.2, ZL - KD / 2 + 0.38); X.g.add(fl); flames.push(fl); });
  X.add(X.cyl(0.18, 0.22, 2.2, shellM), K0 + 0.45, KB + KH, ZL - 0.4); // утааны яндан
  X.add(X.cyl(0.28, 0.28, 0.3, X.mat("#0f766e", { m: 0.4 })), K1 - 0.5, AY + AR - 0.12, ZL - 0.1);
  [-0.3, 0.3].forEach((dz) => X.add(X.box(K1 + 1.0 - (K0 - 0.15), 0.03, 0.05, X.mat("#9ca3af", { m: 0.8 })), (K0 - 0.15 + K1 + 1.0) / 2, KB, ZL + dz));
  const cart = new T.Group(); X.g.add(cart);
  cart.add(X.box(0.95, 0.12, 0.8, X.mat("#57534e", { m: 0.4 }))); const cartTop = X.box(0.9, 0.1, 0.76, refr2); cartTop.position.y = 0.12; cart.add(cartTop);
  [-0.32, 0.32].forEach((dx) => [-0.3, 0.3].forEach((dz) => { const w = X.cyl(0.06, 0.06, 0.04, "#111827"); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.0, dz - 0.02); cart.add(w); }));
  const NK = 18, kilnM = own(X, "#7d6650", { r: 0.85, e: "#000000", ei: 1 }), kilnB = new T.InstancedMesh(new T.BoxGeometry(BL * 0.95, BH, BW), kilnM, NK); cart.add(kilnB);
  for (let i = 0; i < NK; i++) { const l = Math.floor(i / 6), j = i % 6, cross = l % 2; // эгнээ бүр хөндлөн (хак)
    if (!cross) setInstE(kilnB, i, -0.25 + (j % 2) * 0.5, 0.29 + l * (BH + 0.02), -0.26 + Math.floor(j / 2) * 0.26, 1, 1, 1, 0, 0, 0);
    else setInstE(kilnB, i, -0.26 + Math.floor(j / 2) * 0.26, 0.29 + l * (BH + 0.02), -0.13 + (j % 2) * 0.26, 1, 1, 1, 0, Math.PI / 2, 0); }
  kilnB.instanceMatrix.needsUpdate = true;
  X.tag(zoneMesh[2], "Туннель зуух — халаах бүс (200–900 °C): ус, органик, каолинитын дегидроксилжилт, 573 °C кварцын хувирал");
  X.tag(zoneMesh[7], "Туннель зуух — шатаах бүс: шингэн фаз, синтерлэл, муллит");
  X.tag(zoneMesh[11], "Туннель зуух — хөргөлтийн бүс: 650→450 °C удаан (кварц), агаарыг хатаагч руу");
  X.tag(cart, "Зуухны вагон — тоосгыг хакаар (хөндлөн эгнээ) өрнө");
  /* ---- 5. Бүтээгдэхүүн: тавиур дээрх тоосго, 5 цаг буцалгах сав ---- */
  const S5 = 7.45;
  X.add(X.box(0.95, 0.12, 1.05, X.mat("#a16207", { r: 0.8 })), S5, 0, ZL);
  const tcv = document.createElement("canvas"); tcv.width = 128; tcv.height = 64; const tctx = tcv.getContext("2d"), ttex = ctex(tcv);
  const NPAL = 24, palM = new T.MeshStandardMaterial({ map: ttex, roughness: 0.85 }), palB = new T.InstancedMesh(new T.BoxGeometry(BL * 0.95, BH, BW), palM, NPAL); X.g.add(palB);
  for (let i = 0; i < NPAL; i++) { const l = Math.floor(i / 8), j = i % 8; setInstE(palB, i, S5 - 0.25 + (j % 2) * 0.5, 0.12 + BH / 2 + l * BH, ZL - 0.39 + Math.floor(j / 2) * 0.26, 1, 1, 1, 0, 0, 0); }
  palB.instanceMatrix.needsUpdate = true; palB.count = 0;
  const tank = X.add(X.cyl(0.42, 0.42, 0.55, X.mat("#cbd5e1", { m: 0.85, r: 0.25, side: 2 }), { open: true, seg: 24 }), S5 - 0.25, 0, 1.75);
  X.add(X.cyl(0.42, 0.42, 0.02, X.mat("#94a3b8", { m: 0.8 })), S5 - 0.25, 0, 1.75);
  X.add(X.cyl(0.4, 0.4, 0.4, own(X, "#7dd3fc", { op: 0.55, r: 0.1 })), S5 - 0.25, 0.02, 1.75);
  const tb = X.add(X.box(BL * 0.95, BH, BW, palM), S5 - 0.25, 0.08, 1.75); tb.rotation.y = 0.5;
  const bub = X.bubbles({ x: S5 - 0.25, z: 1.75, r: 0.3, y0: 0.06, y1: 0.42, size: 0.025, n: 30, speed: 0.6 });
  X.tag(tank, "5 цаг буцалгах сав (ASTM C67) — ус шингээлт B, 24 цагийн хүйтэн усны C, C/B коэффициент");
  X.tag(palB, "Шатаасан тоосго — агшилт, өнгө, шахалтын бат бэх (ГОСТ 530 / ASTM C62)");
  /* ---- шошго ---- */
  const lbS = [X.label("1. Шавар бэлтгэх", [S1, 3.05, ZL]), X.label("2. Вакуум шахагч", [S2 - 0.3, 2.15, ZL]), X.label("Огтлогч", [XC, 1.75, ZL]), X.label("3. Хатаагч", [S3, 2.75, ZL]), X.label("4. Туннель зуух", [KX, 2.45, ZL]), X.label("5. Бүтээгдэхүүн", [S5, 1.25, ZL])];
  const lbBig = X.label("", [KX, 3.25, ZL], { cls: "big" }), lbDry = X.label("", [S3, 2.0, ZL + 0.9], { cls: "hot" });
  /* ---- процессын төлөв ---- */
  const DUR = { prep: 1.6, ext: 2.6, dry: 4.2, fire: 7.0, test: 1.4 }, ORDER = ["prep", "ext", "dry", "fire", "test"];
  let st = "idle", ph = 0, sched = fireSched(1000, 40, false), tEnd = 1, res = null, batch = 0, Tnow = 20, Tmax = 20, wNow = 21, lastPlot = -1, nCut = 0, zoneKey = "", cur = null;
  const meas = []; // [{k, T, WA, FS, fc, CB}]
  const clay = () => CLAY[p.clay] || CLAY.red;
  function rebuildSched() { sched = fireSched(+p.tp, +p.rc, clay().ca); tEnd = sched[sched.length - 1][0]; const key = sched.map((q) => q.join(",")).join(";"); if (key !== zoneKey) { zoneKey = key; for (let i = 0; i < NZ; i++) { const Tz = schedT(sched, (i + 0.5) / NZ * tEnd); zoneM[i].emissive.copy(X.col(glowHex(Tz))); zoneM[i].emissiveIntensity = 0.25 + glowI(Tz) * 0.9; zoneM[i].color.copy(X.col(Tz > 700 ? "#7a4a30" : "#6b5a4c")); } } }
  function chartMode() { const c = p.ch; if (c !== "auto") return c; return st === "dry" ? "dry" : st === "fire" || st === "test" ? "fire" : st === "ext" || st === "prep" ? "fire" : meas.length ? "prop" : "fire"; }
  let shownCh = "";
  function chartSetup(force) {
    const m = chartMode(); if (m === shownCh && !force) return; shownCh = m; const C = clay();
    if (m === "fire") { X.chartCfg({ x: "Хугацаа, ц", y: "Температур, °C", type: "line", series: [{ n: "Горим (тохируулга)", c: "#94a3b8" }, { n: "Термопар (вагон)", c: "#e11d48" }], lines: [{ y: 573, n: "573 °C — α⇄β кварц", c: "#7c3aed" }], xr: undefined, yr: [0, 1250] });
      X.plotSet(0, sched.map((q) => [+q[0].toFixed(2), q[1]])); if (cur && cur.fire.length) X.plotSet(1, cur.fire); }
    else if (m === "dry") { X.chartCfg({ x: "Чийг w, % (хуурай массаар)", y: "Шугаман агшилт, %", type: "line", series: [{ n: `Биготын муруй — ${C.sh}`, c: "#0891b2" }], lines: [{ x: C.wc, n: "w_крит", c: "#f59e0b" }], xr: [0, C.w0 + 1], yr: [0, C.ds * 1.25] });
      if (cur && cur.dry.length) X.plotSet(0, cur.dry); }
    else { const pts = meas.filter((q) => q.k === p.clay).sort((a, b) => a.T - b.T);
      X.chartCfg({ x: "Шатаалтын хамгийн их температур, °C", y: "%  ·  МПа", type: "both", series: [{ n: "Ус шингээлт (5 ц), %", c: "#2563eb" }, { n: "Шатаалтын агшилт, %", c: "#16a34a" }, { n: "f_c, МПа", c: "#e11d48" }], lines: [{ y: 17, n: "SW: B ≤ 17 %", c: "#93c5fd" }], xr: [840, 1190], yr: [0, Math.max(40, ...pts.map((q) => q.fc + 4))] });
      X.plotSet(0, pts.map((q) => [q.T, +q.WA.toFixed(2)])); X.plotSet(1, pts.map((q) => [q.T, +q.FS.toFixed(2)])); X.plotSet(2, pts.map((q) => [q.T, +q.fc.toFixed(1)])); }
  }
  function brickTex(hex, cracks, seed) {
    const c = tctx, r = rng(seed); c.fillStyle = hex; c.fillRect(0, 0, 128, 64);
    for (let i = 0; i < 260; i++) { const k = r(); c.fillStyle = k < 0.5 ? "rgba(0,0,0,.10)" : "rgba(255,255,255,.10)"; c.fillRect(r() * 128, r() * 64, 1 + r() * 2.5, 1 + r() * 2); }
    if (cracks) { c.strokeStyle = "rgba(20,10,5,.85)"; c.lineWidth = 1.6; for (let k = 0; k < 2 + cracks * 3; k++) { let x = r() * 128, y = 0; c.beginPath(); c.moveTo(x, y); while (y < 64) { x += (r() - 0.5) * 14; y += 6 + r() * 8; c.lineTo(x, y); } c.stroke(); } }
    ttex.needsUpdate = true;
  }
  brickTex("#9a7a5f", 0, 3);
  function measure(T0, noisy) { // дээжийн хэмжилт (5 ширхэгийн дундаж, хэмжилтийн шуугиантай)
    const C = clay(), q = brickProps(C, T0, +p.rc, p.dry), n = noisy ? 1 : 0;
    return { k: p.clay, T: T0, WA: Math.max(0.3, q.WA + n * X.noise(0.35)), FS: q.FS + n * X.noise(0.12), DS: C.ds + n * X.noise(0.1), CB: clamp(q.CB + n * X.noise(0.015), 0.4, 0.99), fc: Math.max(1, q.fc * (1 + n * X.noise(0.06))), rho: q.rho + n * X.noise(0.01), q };
  }
  function addMeasRow(m) {
    const W24 = m.WA * m.CB, g = astmG(m.WA, m.CB, W24, m.fc);
    X.row([CLAY[m.k].sh, fx(m.T), fx(m.DS, 1), fx(m.FS, 2), fx(m.WA, 1), fx(m.CB, 2), fx(m.fc, 1), m.q.cname, `${gostM(m.fc)} · ${g}`]);
    meas.push(m); if (meas.length > 120) meas.shift();
  }
  function finishBatch() {
    const m = measure(+p.tp, true), C = clay(); res = m; batch++;
    addMeasRow(m); X.step(4); if (new Set(meas.filter((q) => q.k === p.clay).map((q) => q.T)).size >= 3) X.step(5);
    const q = m.q, W24 = m.WA * m.CB, g = astmG(m.WA, m.CB, W24, m.fc), dry = DRY[p.dry] || DRY.norm;
    brickTex(q.hex, q.dunt > 0.35 ? 2 : q.dryR > 1 ? 1 : 0, batch * 13 + 1); palB.count = Math.min(NPAL, 8 + batch * 8);
    const warn = [];
    if (q.dryR > 1) warn.push(`<b>хатаалтын цууралт</b> (${dry.n.split(" — ")[0].toLowerCase()} горим ${C.sh}-д хэт түргэн — гологдол ≈ ${Math.round((q.dryR - 1) * 60 + 6)} %)`);
    if (q.dunt > 0.35) warn.push(`<b>хөргөлтийн цууралт (dunting)</b> — 650→450 °C-д ${p.rc} °C/ц хэт хурдан, кварцын β→α хувиралд хүчдэл үүсэв`);
    if (q.over > 0) warn.push(`<b>хэт шатаалт</b> (T > ${C.Tb} °C) — хөөсрөлт, хэв гажилт, наалдалт`);
    if (m.WA < 6) warn.push("ус шингээлт &lt; 6 % — ГОСТ 530-ийн энгийн тоосгоны доод хязгаараас бага (клинкерийн тоосго)");
    X.result(`<b>${C.sh}, T<sub>max</sub> = ${p.tp} °C.</b> Хатаалтын агшилт ${m.DS.toFixed(1)} %, шатаалтын агшилт ${m.FS.toFixed(2)} %; 5 цаг буцалгасан ус шингээлт B = ${m.WA.toFixed(1)} %, 24 ц хүйтэн усны C = ${W24.toFixed(1)} %, C/B = ${m.CB.toFixed(2)}; нягт ${m.rho.toFixed(2)} г/см³; f<sub>c</sub> = ${m.fc.toFixed(1)} МПа; өнгө — ${q.cname}. ` +
      `Ангилал: ГОСТ 530 <b>${gostM(m.fc)}</b>, ASTM C62 <b>${g}</b>${g === "SW" ? " (хүчтэй хөлдөлт-гэсэлтэд тэсвэртэй — Улаанбаатарын гадна хананд тохиромжтой)" : g === "MW" ? " (дунд зэрэг цаг агаарын нөлөөнд)" : " (зөвхөн дотор, хөлдөлтгүй нөхцөлд)"}.${warn.length ? " ⚠ " + warn.join("; ") + "." : ""}`);
    chartSetup(true); X.sync();
  }
  function series() { // 850…1150 °C цуврал — дээжийн зуухаар
    const C = clay(), Ts = [850, 900, 950, 1000, 1050, 1100, 1150];
    Ts.forEach((t2) => addMeasRow(measure(t2, true)));
    const ok = Ts.map((t2) => brickProps(C, t2, +p.rc, p.dry)).map((q, i) => [Ts[i], q]).filter(([, q]) => astmG(q.WA, q.CB, q.W24, q.fc) === "SW" && q.over === 0 && q.WA >= 6).map(([t2]) => t2);
    X.result(`<b>Шатаалтын цуврал — ${C.sh}.</b> Температур өсөхөд шингэн фаз (витрификаци) ихсэж сүвэрхэг чанар буурна → ус шингээлт ${brickProps(C, 850, 40, "soft").WA.toFixed(0)} % → ${brickProps(C, 1150, 40, "soft").WA.toFixed(0)} %, агшилт ба бат бэх өснө. ` +
      `${ok.length ? `ASTM C62 SW ангид (B ≤ 17 %, C/B ≤ 0.78, f<sub>c</sub> ≥ 20.7 МПа) ба ГОСТ 530 (B ≥ 6 %) зэрэг хангах муж: <b>${ok[0]}–${ok[ok.length - 1]} °C</b>.` : "Энэ шаврыг SW ангид хүргэх температурын муж алга — нэмэлт (шавар/хайлуулагч) эсвэл өөр түүхий эд хэрэгтэй."} ${C.ca ? "Шохойт шавар 1050–1100 °C-ийн нарийн мужид хайлж эхэлдэг тул шатаалтын муж нарийн." : ""} Хэт шатаалтын хил ≈ ${C.Tb} °C.`);
    X.step(5); shownCh = ""; chartSetup(true);
  }
  function start() {
    if (st !== "idle" && st !== "done") { X.note("Мөчлөг явагдаж байна"); return; }
    rebuildSched(); cur = { fire: [], dry: [] }; st = "prep"; ph = 0; Tnow = 20; Tmax = 20; nCut = 0; lastPlot = -1; X.step(0); chartSetup(true);
    X.act("run", { disabled: true });
  }
  function setVisual(dt, t) {
    const C = clay(), k = clamp(ph / (DUR[st] || 1), 0, 1);
    const prepOn = st === "prep" || st === "ext", rs = prepOn ? 9 : 0;
    rollGrp[0].rotation.z += rs * dt; rollGrp[1].rotation.z -= rs * dt; shafts.forEach((s, i) => { s.rotation.x += (i ? -1 : 1) * rs * 0.6 * dt; }); coup.rotation.x += (st === "ext" ? 12 : 0) * dt;
    for (let i = 0; i < NP; i++) { const u = ((t * 0.55 + i / NP) % 1); const x = lerp(bA[0], bB[0], u), y = lerp(bA[1], bB[1], u) + 0.07; setInstE(parts, i, x, prepOn ? y : -9, ZL + ((i * 37) % 7 - 3) * 0.05, 0.05, 0.04, 0.05, i, i * 2, 0); }
    parts.instanceMatrix.needsUpdate = true;
    // багана, огтлогч
    if (st === "ext") { const L2 = (XC - X0 + 0.3) * clamp(k * 3, 0, 1); column.scale.x = Math.max(0.001, L2); column.position.x = X0 + L2 / 2; const cyc = (ph % 0.5) / 0.5; harp.position.y = k > 0.33 ? 1.4 - Math.sin(Math.PI * cyc) * 0.62 : 1.4; nCut = Math.floor(clamp((k - 0.33) / 0.67, 0, 1) * ND); }
    else { column.scale.x = 0.001; harp.position.y = 1.4; }
    column.visible = st === "ext";
    // хатаагч дахь тоосго (нойтон — бараан, хуурай — цайвар; агшилтыг ×2.5 тодруулж харуулна)
    let showD = 0;
    if (st === "ext") showD = nCut; else if (st === "dry") showD = ND; else if (st === "fire" && ph < 0.35) showD = ND;
    if (st === "dry") { const tc = 0.55; wNow = k < tc ? C.w0 - (C.w0 - C.wc) * k / tc : 1.5 + (C.wc - 1.5) * Math.exp(-(k - tc) / 0.14); }
    const ds = C.ds * (C.w0 - Math.max(wNow, C.wc)) / (C.w0 - C.wc), sh = 1 - ds / 100 * 2.5;
    for (let i = 0; i < ND; i++) { const q = dryPos[i]; if (i < showD) setInstE(dryB, i, q[0], q[1], q[2], sh, sh, sh, 0, 0, 0); else setInstE(dryB, i, 0, -9, 0, 0.001, 0.001, 0.001, 0, 0, 0); }
    dryB.instanceMatrix.needsUpdate = true;
    const wetHex = mixHex(C.raw, "#3a2c20", 0.35), dryHex = mixHex(C.raw, "#ffffff", 0.18);
    setCol(dryM, "color", mixHex(wetHex, dryHex, st === "dry" ? clamp((C.w0 - wNow) / (C.w0 - 1.5), 0, 1) : st === "ext" ? 0 : 1));
    htrM.emissiveIntensity = st === "dry" ? 0.6 + 0.4 * k : 0; fan.rotation.y += (st === "dry" ? 14 : 0.5) * dt;
    // зуухны вагон: орох хэсгээс (халаах бүс) гарах хүртэл — байрлал ↔ хугацаа (туннель зуух)
    let cx = K0 + 0.5;
    if (st === "fire") { const tf = k * tEnd; Tnow = schedT(sched, tf); Tmax = Math.max(Tmax, Tnow); cx = lerp(K0 + 0.5, K1 + 0.5, k); }
    else if (st === "test" || st === "done") { cx = K1 + 0.5; Tnow = Math.max(20, Tnow - dt * 200); }
    cart.position.set(cx, KB + 0.04, ZL); kilnB.visible = st === "fire" || st === "test";
    const fired = clamp((Tmax - 600) / Math.max(50, +p.tp - 600), 0, 1);
    setCol(kilnM, "color", mixHex(dryHex, brickProps(C, +p.tp, +p.rc, p.dry).hex, fired)); setCol(kilnM, "emissive", glowHex(Tnow)); kilnM.emissiveIntensity = glowI(Tnow) * 0.8;
    flames.forEach((f, i) => { f.scale.set(1, 0.85 + 0.15 * Math.sin(t * 21 + i * 2), 1); });
    bub.set(st === "test" ? 1 : 0);
  }
  function stageStep() {
    const C = clay();
    if (st === "dry") { if (cur && (lastPlot < 0 || Math.abs(wNow - lastPlot) >= 0.35)) { lastPlot = wNow; const ds = C.ds * (C.w0 - Math.max(wNow, C.wc)) / (C.w0 - C.wc); cur.dry.push([+wNow.toFixed(2), +(ds + X.noise(0.04)).toFixed(3)]); if (chartMode() === "dry") X.plot(0, cur.dry[cur.dry.length - 1][0], cur.dry[cur.dry.length - 1][1]); } }
    if (st === "fire") { const tf = clamp(ph / DUR.fire, 0, 1) * tEnd; if (cur && (cur.fire.length === 0 || tf - cur.fire[cur.fire.length - 1][0] >= tEnd / 90)) { const pt = [+tf.toFixed(2), +(Tnow + X.noise(2.5)).toFixed(1)]; cur.fire.push(pt); if (chartMode() === "fire") X.plot(1, pt[0], pt[1]); } }
  }
  const I = {
    title: "Тоосгоны үйлдвэрлэл — хэвлэх, хатаах, туннель зууханд шатаах (загвар шугам)",
    goal: "Шаврын төрөл ба шатаалтын горимоос тоосгоны <b>агшилт, ус шингээлт (5 цаг буцалгалт), C/B коэффициент, шахалтын бат бэх, өнгө</b> хэрхэн хамаарахыг тогтоож; хатаалтын Биготын муруй, шатаалтын муруйн онцлог цэгүүд (573 °C кварцын хувирал, витрификаци) болон хөргөлтийн горимын ач холбогдлыг ойлгох; ГОСТ 530 / ASTM C62-оор ангилах.",
    kit: ["Хайрцган тэжээгч, булны бутлуур (завсар 1.5–2 мм), хоёр голт хутгагч", "Вакуум шнек пресс (−0.09 МПа), мундштук 250×120 мм, олон утастай огтлогч", "Камерын хатаагч (35–120 °C, чийг хэмжигч), Биготын бареллатограф (агшилт–жингийн муруй бичигч)", "Туннель зуух: вагон, шатаагч, термопар (K төрөл), хөргөлтийн агаарыг хатаагч руу", "Буцалгах сав (ASTM C67), жин 0.1 г, шахалтын пресс 2000 кН, штангенциркуль"],
    theory: "<p><b>Хатаалт.</b> Хэвлэсэн тоосгоны чийг w₀ ≈ 17–24 % (хуурай массаар). Тогтмол хурдны үед гадаргуу нойтон, ширхгийн хоорондох ус гарахад тоосго <b>агшина</b>; критик чийг w<sub>c</sub>-ээс доош ширхэгүүд хоорондоо шүргэлцэж агшилт зогсоно (Биготын муруй). Хэт хурдан хатаахад гадна-дотор чийгийн зөрөө → хүчдэл → <b>цууралт</b>.</p>" +
      "<p><b>Шатаалт.</b> 100–200 °C — үлдэгдэл ус; 450–650 °C — каолинитын дегидроксилжилт (Al₂O₃·2SiO₂·2H₂O → метакаолин + H₂O); <b>573 °C — α⇄β кварцын хувирал</b> (эзэлхүүн огцом өөрчлөгдөнө — халаах, ялангуяа хөргөхдөө удаан); 300–700 °C — органик бодис шатна; 750–900 °C — CaCO₃ → CaO + CO₂ (шохойт шавар); 900 °C-аас дээш шингэн фаз үүсч <b>синтерлэл, витрификаци</b>, ~1000 °C-аас муллит. Сүвэрхэг чанар буурч, агшилт, бат бэх өснө; T<sub>b</sub>-ээс дээш хөөсрөлт, хэв гажилт.</p>" +
      "<p><b>Ус шингээлт</b> (ASTM C67): B = 100(m<sub>5ц</sub> − m<sub>d</sub>)/m<sub>d</sub>, C = 24 ц хүйтэн усанд; <b>C/B</b> — ханалтын коэффициент (хүйтэн усанд сүвний аль хэсэг дүүрдэг вэ; их бол мөс тэлэх зай үлдэхгүй). ASTM C62: SW — B ≤ 17 %, C/B ≤ 0.78, f<sub>c</sub> ≥ 20.7 МПа; MW — 22 %, 0.88, 17.2 МПа; NW — f<sub>c</sub> ≥ 10.3 МПа. ГОСТ 530-2012: марк М100…М300 (f<sub>c</sub> ≥ 10…30 МПа), ус шингээлт ≥ 6 %.</p>" +
      "<p><b>Өнгө</b> Fe₂O₃ ба CaO-оос: Fe₂O₃ 5–8 % — улаан, хүрэн; CaO &gt; 10 % — шаргал (Fe нь кальцийн силикатад холбогдоно); каолин — цагаан шаргал.</p>",
    safety: "Зуухны бүсэд дулаан тусгаарлагч бээлий, нүүрний хамгаалалт; вагоныг зөвхөн түлхэгч механизмаар хөдөлгөнө. Бутлуур, хутгагч, огтлогчийн хамгаалалтын хаалтыг онгойлгож ажиллахгүй (блок). Буцалж буй уснаас дээжийг хавчаараар авна.",
    steps: ["Шаврын төрөл, хатаалт, шатаалтын горимыг сонгоно («Эхлүүлэх» — бэлтгэл, хутгалт).", "Вакуум шахагчаар баганa шахаж, утсан огтлогчоор 65 мм-ээр зүснэ.", "Хатаагчид чийг ба шугаман агшилтыг хэмжиж Биготын муруй байгуулна (w<sub>крит</sub>-ийг тогтооно).", "Туннель зууханд шатаалтын муруйг ажиглана: 573 °C, T<sub>max</sub>, хөргөлт.", "Шатаасан тоосгоны агшилт, ус шингээлт (5 ц), C/B, бат бэхийг хэмжиж ангилна.", "Шатаалтын температурын цувралаар шинж чанарын хамаарлыг байгуулж оновчтой мужийг тогтооно."],
    params: [
      { k: "clay", n: "Шаврын төрөл", opts: Object.entries(CLAY).map(([k, v]) => [k, v.n]), v: "red" },
      { k: "tp", n: "Шатаалтын хамгийн их температур", u: "°C", min: 850, max: 1180, step: 10, v: 1050 },
      { k: "rc", n: "Хөргөлтийн хурд 650→450 °C", u: "°C/ц", min: 20, max: 150, step: 5, v: 40 },
      { k: "dry", n: "Хатаалтын горим", opts: Object.entries(DRY).map(([k, v]) => [k, v.n]), v: "norm" },
      { k: "ch", n: "График", opts: [["auto", "Автомат (шатаар)"], ["dry", "Хатаалт — Биготын муруй"], ["fire", "Шатаалтын муруй T(t)"], ["prop", "Шинж чанар — температур"]], v: "auto" },
    ],
    actions: [{ k: "run", n: "Эхлүүлэх (бүтэн мөчлөг)", icon: "play", pri: true }, { k: "ser", n: "Шатаалтын цуврал 850–1150 °C", icon: "fire" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хугацаа, ц", y: "Температур, °C", series: [{ n: "Горим (тохируулга)", c: "#94a3b8" }, { n: "Термопар (вагон)", c: "#e11d48" }] },
    cols: ["Шавар", "T_max, °C", "Агшилт хат., %", "Агшилт шат., %", "B (5 ц), %", "C/B", "f_c, МПа", "Өнгө", "Ангилал"],
    view: { pos: [0.6, 7.3, 16.2], target: [0.35, 1.45, -0.3] },
    reset() { X.clearRows(); X.result(null); meas.length = 0; res = null; batch = 0; st = "idle"; ph = 0; cur = null; wNow = clay().w0; palB.count = 8; brickTex(brickProps(clay(), +p.tp, +p.rc, p.dry).hex, 0, 3); X.act("run", { disabled: false }); rebuildSched(); shownCh = ""; chartSetup(true); },
    onParam(k) {
      if (k === "ch") { shownCh = ""; chartSetup(true); return; }
      if (k === "clay" && (st === "idle" || st === "done")) wNow = clay().w0;
      if (st === "idle" || st === "done") { rebuildSched(); shownCh = ""; chartSetup(true); }
      if (k === "tp" || k === "rc") X.step(3);
    },
    onAction(k) {
      if (k === "run") start();
      else if (k === "ser") series();
      else if (k === "rec") { if (res) { addMeasRow(measure(res.T, true)); chartSetup(true); } else X.note("Эхлээд мөчлөгийг дуусгана уу (эсвэл цуврал)"); }
    },
    tick(dt, t) {
      if (st !== "idle" && st !== "done") {
        ph += dt; stageStep();
        if (ph >= DUR[st]) { const i = ORDER.indexOf(st);
          if (st === "ext") X.step(1); if (st === "dry") { X.step(2); wNow = 1.5; } if (st === "fire") X.step(3);
          if (i >= ORDER.length - 1) { st = "done"; ph = 0; finishBatch(); X.act("run", { disabled: false }); }
          else { st = ORDER[i + 1]; ph = 0; if (st === "dry") wNow = clay().w0; chartSetup(); } }
      }
      setVisual(dt, t);
      const C = clay();
      setL(lbBig, st === "fire" ? `T = ${Tnow.toFixed(0)} °C · ${(clamp(ph / DUR.fire, 0, 1) * tEnd).toFixed(1)} / ${tEnd.toFixed(0)} ц` : st === "dry" ? "Хатаалт…" : st === "done" && res ? `B ${res.WA.toFixed(1)} % · f_c ${res.fc.toFixed(1)} МПа` : st === "idle" ? `Горим: ${p.tp} °C, ${tEnd.toFixed(0)} ц` : st === "test" ? "Сорил…" : "Хэвлэлт…");
      setL(lbDry, st === "dry" ? `w = ${wNow.toFixed(1)} % · агшилт ${(C.ds * (C.w0 - Math.max(wNow, C.wc)) / (C.w0 - C.wc)).toFixed(1)} %` : "");
      lbDry.show(st === "dry");
      void lbS;
    },
    read() {
      const C = clay(), q = brickProps(C, +p.tp, +p.rc, p.dry), ds = C.ds * (C.w0 - Math.max(wNow, C.wc)) / (C.w0 - C.wc);
      const r = [["Шат", { idle: "бэлэн", prep: "шавар бэлтгэл", ext: "шахалт, огтлолт", dry: "хатаалт", fire: "шатаалт", test: "сорил", done: "дууссан" }[st]], ["Зуухны T", Tnow.toFixed(0), "°C"], ["Чийг w / агшилт", `${wNow.toFixed(1)} / ${ds.toFixed(2)}`, "%"], ["Шатаалтын мөчлөг", tEnd.toFixed(1), "ц"]];
      if (res) r.push(["Ус шингээлт B (5 ц)", res.WA.toFixed(1), "%"], ["C/B", res.CB.toFixed(2)], ["Шатаалтын агшилт", res.FS.toFixed(2), "%"], ["Бат бэх f_c", res.fc.toFixed(1), "МПа"], ["Нягт", res.rho.toFixed(2), "г/см³"], ["Өнгө", res.q.cname]);
      else r.push(["Загварын таамаг B / f_c", `${q.WA.toFixed(1)} % / ${q.fc.toFixed(0)} МПа`]);
      return r;
    },
    busy: () => st !== "idle" && st !== "done",
    snap: () => ({ st, ph: +ph.toFixed(2), b: batch }),
    load(s) { if (!s) return; if (typeof s.st === "string" && (s.st === "idle" || s.st === "done" || DUR[s.st] != null)) { if (s.st !== "idle" && s.st !== "done" && (st === "idle" || st === "done")) { rebuildSched(); cur = { fire: [], dry: [] }; } st = s.st; ph = clamp(+s.ph || 0, 0, 20); X.act("run", { disabled: st !== "idle" && st !== "done" }); } },
  };
  rebuildSched();
  return I;
};

/* ======================= lambda — дулааны урсгал хэмжигч (ISO 8301 / ASTM C518) ======================= */
// λ₁₀,хуурай(ρ) = a + b·ρ + c/ρ (хийн + хатуу биеийн + цацрагийн дамжуулалт); F_T = exp(f_T(T_m − 10)); чийг — ISO 10456: F_m = exp(f_ψ·ψ) эсвэл exp(f_u·u)
const LMAT = {
  eps: { n: "Хөөсөнцөр EPS (ПСБ-С)", sh: "EPS", r: [10, 35], a: 0.0238, b: 8.3e-5, c: 0.23, fT: 0.0055, fp: 4, cp: 1450, rig: 0, col: "#f8fafc", pc: "#2563eb" },
  xps: { n: "Шахмал хөөсөнцөр XPS", sh: "XPS", r: [28, 45], a: 0.0285, b: 1e-4, c: 0.05, fT: 0.0045, fp: 2.5, cp: 1450, rig: 0, col: "#9cc8ee", pc: "#0891b2" },
  mw: { n: "Эрдэс (чулуун) хөвөн", sh: "Эрдэс хөвөн", r: [30, 180], a: 0.02475, b: 5.83e-5, c: 0.405, fT: 0.005, fp: 4, cp: 1030, rig: 0, col: "#d6b25e", pc: "#ca8a04" },
  felt: { n: "Эсгий (хонины ноос)", sh: "Эсгий", r: [120, 300], a: 0.030, b: 6e-5, c: 0.6, fT: 0.004, fp: 3, cp: 1700, rig: 0, col: "#d4cdbf", pc: "#7c3aed" },
  aac: { n: "Хийт бетон (автоклавын, D300–D800)", sh: "Хийт бетон", r: [300, 800], a: 0.0015, b: 2.4e-4, c: 0, fT: 0.0025, fu: 4, cp: 1000, rig: 1, col: "#e4e2de", pc: "#64748b" },
  wood: { n: "Нарс мод (ширхэгт хөндлөн)", sh: "Нарс", r: [400, 600], a: 0.024, b: 2e-4, c: 0, fT: 0.002, fu: 1.25, cp: 1600, rig: 1, col: "#e6c28a", pc: "#b45309" },
};
const LKEYS = Object.keys(LMAT);
function lamOf(M, rho, psi, tm) {
  const l10 = M.a + M.b * rho + M.c / Math.max(1, rho), FT = Math.exp(M.fT * (tm - 10));
  const Fm = M.fu ? Math.exp(M.fu * (psi / 100) * 1000 / Math.max(50, rho)) : Math.exp(M.fp * psi / 100);
  return l10 * FT * Fm;
}
const turbo = (t) => { t = clamp(t, 0, 1); const r = clamp(0.13572138 + t * (4.6153926 + t * (-42.66032258 + t * (132.13108234 + t * (-152.94239396 + t * 59.28637943)))), 0, 1), g = clamp(0.09140261 + t * (2.19418839 + t * (4.84296658 + t * (-14.18503333 + t * (4.27729857 + t * 2.82956604)))), 0, 1), b = clamp(0.1066733 + t * (12.64194608 + t * (-60.58204836 + t * (110.36276771 + t * (-89.90310912 + t * 27.34824973)))), 0, 1); return `rgb(${r * 255 | 0},${g * 255 | 0},${b * 255 | 0})`; };

const LAMBDA = (X) => {
  const p = X.p, AX = -1.7, AZ = -0.6, SP = 3.0, BY = 1.3, Y0 = 1.6; // дээж 300×300 мм; хүйтэн хавтангийн дээд гадаргуу Y0
  /* ---- 3D ---- */
  const app = new T.Group(); X.add(app, AX, 0, AZ);
  app.add(X.rbox(5.2, BY, 4.2, 0.12, "#e5e7eb", { r: 0.5 }));
  const panel = X.device({ w: 2.2, h: 0.9, d: 0.1, color: "#1f2937", screen: { w: 1.7, h: 0.5, y: 0.55, bg: "#06140e" } }); panel.g.position.set(-1.2, 0.18, 2.06); app.add(panel.g);
  const pt = X.text("HFM · ISO 8301 / ASTM C518", { w: 1.9, size: 44, color: "#334155" }); pt.position.set(1.3, 0.8, 2.105); app.add(pt);
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => { const c = X.cyl(0.11, 0.11, 6.1 - BY, X.mat("#cbd5e1", { m: 0.85, r: 0.25 })); c.position.set(sx * 2.3, BY, sz * 1.75); app.add(c); }));
  const xh = X.rbox(5.1, 0.45, 4.0, 0.08, "#e5e7eb", { r: 0.45 }); xh.position.y = 5.75; app.add(xh);
  const mot = X.cyl(0.32, 0.32, 0.55, "#334155", { m: 0.5 }); mot.position.y = 6.2; app.add(mot);
  const plateMat = X.mat("#cbd5e1", { m: 0.75, r: 0.3 });
  const cold = new T.Group(); cold.position.y = BY; app.add(cold);
  cold.add(X.rbox(3.8, 0.27, 3.8, 0.04, plateMat)); const cs = X.box(3.8, 0.03, 3.8, "#111827"); cs.position.y = 0.27; cold.add(cs);
  const cstripe = X.box(3.82, 0.07, 0.02, "#2563eb"); cstripe.position.set(0, 0.1, 1.905); cold.add(cstripe);
  const hot = new T.Group(); app.add(hot);
  const hs = X.box(3.8, 0.03, 3.8, "#111827"); hot.add(hs); const hpl = X.rbox(3.8, 0.27, 3.8, 0.04, plateMat); hpl.position.y = 0.03; hot.add(hpl);
  const hstripe = X.box(3.82, 0.07, 0.02, "#dc2626"); hstripe.position.set(0, 0.17, 1.905); hot.add(hstripe);
  const screw = X.cyl(0.08, 0.08, 1, X.mat("#94a3b8", { m: 0.9, r: 0.2 })); app.add(screw);
  // дээж (материалын канвас бэлтгэл)
  const scv = document.createElement("canvas"); scv.width = scv.height = 256; const sctx = scv.getContext("2d"), stex = ctex(scv);
  const spec = new T.Mesh(new T.BoxGeometry(SP, 1, SP).translate(0, 0.5, 0), new T.MeshStandardMaterial({ map: stex, roughness: 0.85 })); spec.position.y = Y0; app.add(spec);
  const therm = (() => { const cv = document.createElement("canvas"); cv.width = 4; cv.height = 64; const tex = ctex(cv); tex.magFilter = tex.minFilter = T.LinearFilter; tex.generateMipmaps = false;
    const mesh = new T.Mesh(new T.PlaneGeometry(SP, 1).translate(0, 0.5, 0), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); mesh.position.set(0, Y0, SP / 2 + 0.006); app.add(mesh);
    return { mesh, cv, ctx: cv.getContext("2d"), W: 4, H: 64, refresh() { tex.needsUpdate = true; } }; })();
  const guardM = X.mat("#c7d2fe", { r: 0.9 });
  const guards = [[0, -SP / 2 - 0.2, SP + 0.8, 0.4], [-SP / 2 - 0.2, 0, 0.4, SP], [SP / 2 + 0.2, 0, 0.4, SP]].map(([x, z, w, dd]) => { const g = new T.Mesh(new T.BoxGeometry(w, 1, dd).translate(0, 0.5, 0), guardM); g.position.set(x, Y0, z); app.add(g); return g; });
  // термостат ба хоолой, дэлгэц, дээжийн овоолго
  const chil = X.device({ w: 2.0, h: 1.9, d: 2.1, color: "#f1f5f9", screen: { w: 1.4, h: 0.5, y: 1.45, bg: "#0b1b2b", fg: "#7dd3fc" }, label: "Термостат", knobs: [[-0.5, 0.7], [0.5, 0.7]] }); X.add(chil.g, 2.7, 0, -1.3);
  X.wire([2.0, 0.9, -1.4], [AX + 1.9, BY + 0.14, AZ - 1.2], "#2563eb", { sag: 0.5, r: 0.05 });
  X.wire([2.0, 1.2, -1.7], [AX + 2.1, BY + 0.06, AZ - 0.7], "#dc2626", { sag: 0.25, r: 0.05 });
  const riser = X.cyl(0.05, 0.05, 1, X.mat("#dc2626", { r: 0.4 }), { seg: 10 }); riser.position.set(2.1, BY, -0.7); app.add(riser); // халуун хавтанг дагаж сунах хоолой
  const hstub = X.cyl(0.05, 0.05, 0.25, X.mat("#dc2626", { r: 0.4 }), { seg: 10 }); hstub.rotation.z = Math.PI / 2; hstub.position.set(2.15, 0.16, -0.7); hot.add(hstub);
  const mon = X.monitor({ w: 3.1, h: 1.95 }); X.add(mon.g, 5.75, 0, -1.4, -0.42);
  const stack = new T.Group(); X.add(stack, -6.2, 0, -1.6, 0.12);
  ["#d4cdbf", "#e4e2de", "#9cc8ee", "#d6b25e", "#f8fafc", "#e6c28a"].forEach((c, i) => { const th = [0.4, 0.5, 0.3, 0.5, 0.5, 0.3][i], y0 = [0, 0.4, 0.9, 1.2, 1.7, 2.2][i]; const b = X.box(SP - 0.1, th - 0.01, SP - 0.1, X.mat(c, { r: 0.9 })); b.position.set((i % 2) * 0.06, y0, (i % 3) * 0.04); stack.add(b); });
  X.tag(stack, "Дээжүүд 300×300 мм: эсгий, хийт бетон, XPS, эрдэс хөвөн, EPS, нарс");
  X.tag(hot, "Халуун хавтан (дээд) + дулааны урсгалын мэдрэгч — дулаан доош урсаж конвекц үүсэхгүй");
  X.tag(cold, "Хүйтэн хавтан (доод) + дулааны урсгалын мэдрэгч, хөргөх шингэн");
  X.tag(spec, "Дээж 300×300 мм — хэмжилтийн бүс төвийн 100×100 мм");
  X.tag(guards[0], "Хажуугийн дулаалга (edge guard) — хажуугийн дулааны алдагдлыг багасгана");
  X.tag(chil.g, "Термостат (хөргөх/халаах шингэн) — хавтангийн температурыг ±0.01 K-д барина");
  X.tag(mon.g, "Компьютер — температурын профиль, мэдрэгчийн дохио, тогтворжилтын шалгуур");
  const lbH = X.label("Халуун хавтан", [AX + 2.1, 3.2, AZ + 1.9]), lbC = X.label("Хүйтэн хавтан", [AX + 2.1, BY + 0.2, AZ + 1.9]);
  const lbBig = X.label("", [AX, 6.85, AZ], { cls: "big" });
  /* ---- тооцоо: 1-D шилжилтийн дулаан дамжуулалт (далд Эйлер, Томас) ---- */
  const NN = 25, Tn = new Float64Array(NN), A_ = new Float64Array(NN), B_ = new Float64Array(NN), C_ = new Float64Array(NN), D_ = new Float64Array(NN), CP = new Float64Array(NN), DP = new Float64Array(NN);
  const TAMB = 23;
  let dirtyL = true; // дэлгэцийг зөвхөн өөрчлөлт гарсан үед зурна
  let Th = TAMB, Tc = TAMB, tSim = 0, run = false, steady = false, blk = [], blkT = 0, qh = 0, qc = 0, qhm = 0, qcm = 0, lamApp = NaN, lamFin = NaN, plateY = 0.8, plateTgt = 0.8, plotT = -1e9, thermT = 0, monT = 0, nRes = 0;
  const res = []; // {k, rho, d, tm, psi, lam}
  const M = () => LMAT[p.mat] || LMAT.eps;
  const rhoOf = () => { const m = M(); return lerp(m.r[0], m.r[1], clamp(+p.rho, 0, 100) / 100); };
  const dM = () => clamp(+p.d, 10, 120) / 1000;
  const lamT = () => lamOf(M(), rhoOf(), +p.psi, +p.tm);
  const rhoC = () => rhoOf() * M().cp + (+p.psi / 100) * 1000 * 4190;
  const tauOf = () => { const d = dM(), a = lamT() / rhoC(); return d * d / (Math.PI * Math.PI * a); };
  const Rc = () => M().rig ? 0.004 : 0; // хатуу дээжийн шүргэлтийн эсэргүүцэл, м²К/Вт (тал бүр)
  const edgeErr = () => (p.guard ? 0.1 : 1) * 0.03 * Math.pow(dM() / 0.05, 1.5) * (1 + Math.abs(+p.tm - TAMB) / 15);
  const setTh = () => +p.tm + +p.dT / 2, setTc = () => +p.tm - +p.dT / 2;
  function initProfile() { Tn.fill(TAMB); Th = Tc = TAMB; tSim = 0; steady = false; blk = []; blkT = 0; qh = qc = qhm = qcm = 0; lamApp = NaN; plotT = -1e9; }
  function solveStep(dt) {
    const k = 1 - Math.exp(-dt / 90); Th += (setTh() - Th) * k; Tc += (setTc() - Tc) * k;
    const d = dM(), dx = d / (NN - 1), lam = lamT(), r = lam / rhoC() * dt / (dx * dx);
    A_[0] = 0; B_[0] = 1; C_[0] = 0; D_[0] = Th; A_[NN - 1] = 0; B_[NN - 1] = 1; C_[NN - 1] = 0; D_[NN - 1] = Tc;
    for (let i = 1; i < NN - 1; i++) { A_[i] = -r; B_[i] = 1 + 2 * r; C_[i] = -r; D_[i] = Tn[i]; }
    CP[0] = C_[0] / B_[0]; DP[0] = D_[0] / B_[0];
    for (let i = 1; i < NN; i++) { const m = B_[i] - A_[i] * CP[i - 1]; CP[i] = C_[i] / m; DP[i] = (D_[i] - A_[i] * DP[i - 1]) / m; }
    Tn[NN - 1] = DP[NN - 1]; for (let i = NN - 2; i >= 0; i--) Tn[i] = DP[i] - CP[i] * Tn[i + 1];
    const kc = (d / lam) / (d / lam + 2 * Rc());
    qh = lam * (3 * Tn[0] - 4 * Tn[1] + Tn[2]) / (2 * dx) * kc; qc = lam * (-3 * Tn[NN - 1] + 4 * Tn[NN - 2] - Tn[NN - 3]) / (2 * dx) * kc;
    tSim += dt;
  }
  function sense() { // мэдрэгчийн дохио (хажуугийн алдагдлын алдаа + шуугиан)
    const e = 1 + edgeErr(); qhm = qh * e * (1 + X.noise(0.0012)) + X.noise(0.015); qcm = qc * e * (1 + X.noise(0.0012)) + X.noise(0.015);
    const dTm = (Th - Tc) + X.noise(0.006), q = (qhm + qcm) / 2; lamApp = Math.abs(dTm) > 0.5 ? q * dM() / dTm : NaN;
  }
  function blockCheck() { // ASTM C518: 5 дараалсан блок ±1 %, мэдрэгчийн зөрүү < 1 %
    if (!isFinite(lamApp)) return; blk.push(lamApp); if (blk.length > 5) blk.shift();
    if (blk.length < 5 || steady) return;
    const mn = Math.min(...blk), mx = Math.max(...blk), av = blk.reduce((s, v) => s + v, 0) / 5, imb = Math.abs(qhm - qcm) / Math.max(1e-6, Math.abs(qhm + qcm) / 2);
    if ((mx - mn) / av < 0.01 && imb < 0.01 && Math.abs(Th - setTh()) < 0.05 && Math.abs(Tc - setTc()) < 0.05) { steady = true; lamFin = blk.slice(2).reduce((s, v) => s + v, 0) / 3; record(false); }
  }
  function record(manual) {
    const lam = manual ? lamApp : lamFin; if (!isFinite(lam)) { X.note("Хэмжилт эхлээгүй байна"); return; }
    const m = M(), rho = rhoOf(), d = dM(), q = (qhm + qcm) / 2, R = d / lam, lt = lamT();
    X.row([m.sh, fx(rho), fx(d * 1000), fx(+p.tm), fx(+p.psi, 1), fx(q, 2), fx(lam * 1000, 2), fx(R, 3), manual && !steady ? "тогтворжоогүй" : p.guard ? "тогтвортой" : "хамгаалалтгүй"]);
    res.push({ k: p.mat, rho, d: d * 1000, tm: +p.tm, psi: +p.psi, lam }); if (res.length > 150) res.shift(); nRes++;
    X.step(3); if (new Set(res.map((q2) => q2.k)).size >= 3) X.step(5); if (new Set(res.filter((q2) => q2.k === p.mat).map((q2) => q2.tm)).size >= 3 || new Set(res.filter((q2) => q2.k === p.mat).map((q2) => Math.round(q2.rho))).size >= 3 || res.some((q2) => q2.psi > 0)) X.step(4);
    const Rreq = 3.84, dReq = Rreq * lam * 1000;
    X.result(`<b>${m.n}, ρ = ${Math.round(rho)} кг/м³, d = ${Math.round(d * 1000)} мм, T<sub>m</sub> = ${p.tm} °C, ψ = ${p.psi} %.</b> ${steady || !manual ? "Тогтворжсон" : "Шилжилтийн"} үед q = ${q.toFixed(2)} Вт/м², ΔT = ${(Th - Tc).toFixed(2)} K → <b>λ = q·d/ΔT = ${(lam * 1000).toFixed(2)} мВт/(м·К)</b> (лавлах ${(lt * 1000).toFixed(1)}, зөрүү ${((lam / lt - 1) * 100).toFixed(1)} %), R = d/λ = ${R.toFixed(3)} м²·К/Вт. ` +
      `Улаанбаатарын орон сууцны гадна хананд R<sub>req</sub> ≈ 0.00035·D + 1.4 ≈ ${Rreq} м²·К/Вт (D ≈ 6960 °C·хоног) шаардагдахад энэ материалаар дангаараа ≈ <b>${dReq.toFixed(0)} мм</b> зузаан хэрэгтэй.` +
      `${!p.guard ? " ⚠ Хажуугийн дулаалгагүй тул хажуугийн алдагдал λ-г " + (edgeErr() * 100).toFixed(1) + " %-иар өсгөв." : ""}${m.rig ? " Хатуу дээж: шүргэлтийн эсэргүүцэл 2×0.004 м²К/Вт нь λ-г бага зэрэг бууруулна — гадаргууд термопар эсвэл зөөлөн дэвсгэр хэрэглэнэ." : ""}${+p.psi > 0 ? ` Чийг ψ = ${p.psi} % λ-г ×${(lamOf(m, rho, +p.psi, +p.tm) / lamOf(m, rho, 0, +p.tm)).toFixed(2)} өсгөв (ус λ ≈ 0.6 Вт/(м·К) — агаараас 24 дахин их).` : ""}`);
    if (p.ch !== "qt") chartSetup();
    X.sync();
  }
  function series() { // T_m цуврал −10…40 °C (тогтвортой утгууд, ΔT тогтмол)
    const m = M(), rho = rhoOf(), d = dM(), Rr = Rc();
    [-10, 0, 10, 20, 30, 40].forEach((tm) => { const lt = lamOf(m, rho, +p.psi, tm), e = (p.guard ? 0.1 : 1) * 0.03 * Math.pow(d / 0.05, 1.5) * (1 + Math.abs(tm - TAMB) / 15), lam = d / (d / lt + 2 * Rr) * (1 + e) * (1 + X.noise(0.004)), q = lam * +p.dT / d;
      X.row([m.sh, fx(rho), fx(d * 1000), fx(tm), fx(+p.psi, 1), fx(q, 2), fx(lam * 1000, 2), fx(d / lam, 3), "цуврал"]); res.push({ k: p.mat, rho, d: d * 1000, tm, psi: +p.psi, lam }); });
    const l0 = lamOf(m, rho, +p.psi, 0), l40 = lamOf(m, rho, +p.psi, 40);
    X.result(`<b>T<sub>m</sub> цуврал — ${m.n}.</b> λ(0 °C) = ${(l0 * 1000).toFixed(1)}, λ(40 °C) = ${(l40 * 1000).toFixed(1)} мВт/(м·К): дундаж температур 10 K өсөхөд λ ≈ ${((Math.exp(m.fT * 10) - 1) * 100).toFixed(1)} %-иар өснө (хийн дамжуулалт ба цацраг T³-тай өсдөг). Тиймээс λ-г T<sub>m</sub> = 10 °C-д (EN/ISO 10456 — λ<sub>10,dry</sub>) жишиж, Улаанбаатарын −39 °C-ийн нөхцөлд гадна давхаргад λ бага зэрэг буурдгийг анхаарна.`);
    X.step(4); X.setParam("ch", "lt"); chartSetup();
  }
  function chartSetup() {
    const c = p.ch;
    if (c === "qt") { X.chartCfg({ x: "Хугацаа, мин", y: "Дулааны урсгал q, Вт/м²", type: "line", series: [{ n: "q — халуун хавтан", c: "#dc2626" }, { n: "q — хүйтэн хавтан", c: "#2563eb" }], lines: [], xr: undefined, yr: undefined }); qtPts.forEach((q) => { X.plot(0, q[0], q[1]); X.plot(1, q[0], q[2]); }); return; }
    const xk = c === "lt" ? "tm" : "rho", used = LKEYS.filter((k) => res.some((q) => q.k === k));
    X.chartCfg({ x: c === "lt" ? "Дундаж температур T_m, °C" : "Нягт ρ, кг/м³", y: "λ, мВт/(м·К)", type: "both", series: (used.length ? used : [p.mat]).map((k) => ({ n: LMAT[k].sh, c: LMAT[k].pc })), lines: [], xr: undefined, yr: undefined });
    (used.length ? used : []).forEach((k, i) => { const pts = res.filter((q) => q.k === k).map((q) => [+q[xk].toFixed(1), +(q.lam * 1000).toFixed(2)]).sort((a, b) => a[0] - b[0]); X.plotSet(i, pts); });
  }
  const qtPts = [];
  function drawTex() { // материалын бүтэц
    const m = M(), c = sctx, r = rng(LKEYS.indexOf(p.mat) * 97 + 5); c.fillStyle = m.col; c.fillRect(0, 0, 256, 256);
    if (p.mat === "eps") { for (let i = 0; i < 420; i++) { const x = r() * 256, y = r() * 256, rr2 = 4 + r() * 6; c.strokeStyle = `rgba(148,163,184,${0.25 + r() * 0.3})`; c.lineWidth = 1; c.beginPath(); c.arc(x, y, rr2, 0, TAU); c.stroke(); } }
    else if (p.mat === "xps") { for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.15})`; c.fillRect(0, r() * 256, 256, 1); } }
    else if (p.mat === "mw" || p.mat === "felt") { c.lineWidth = 1; for (let i = 0; i < 1300; i++) { const x = r() * 256, y = r() * 256, a = (p.mat === "mw" ? 0 : r() * 3) + (r() - 0.5) * 0.6, L2 = 6 + r() * 18; c.strokeStyle = p.mat === "mw" ? `rgba(${120 + r() * 60 | 0},${80 + r() * 40 | 0},20,${0.35 + r() * 0.3})` : `rgba(${110 + r() * 60 | 0},${100 + r() * 50 | 0},${90 + r() * 40 | 0},${0.3 + r() * 0.3})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L2, y + Math.sin(a) * L2); c.stroke(); } }
    else if (p.mat === "aac") { for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(100,100,100,${0.2 + r() * 0.35})`; c.beginPath(); c.arc(r() * 256, r() * 256, 0.6 + r() * 1.8, 0, TAU); c.fill(); } }
    else { for (let i = 0; i < 26; i++) { const y = i * 10 + r() * 5; c.strokeStyle = `rgba(150,90,30,${0.25 + r() * 0.35})`; c.lineWidth = 1 + r() * 2.5; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= 256; x += 16) c.lineTo(x, y + Math.sin(x / 40 + i) * 3); c.stroke(); } }
    stex.needsUpdate = true;
  }
  function drawTherm() { // урд нүүрний температурын талбар (профиль) — 8×N канвас
    const c = therm.ctx, H = therm.H, lo = Math.min(setTc(), TAMB) - 1, hi = Math.max(setTh(), TAMB) + 1;
    for (let y = 0; y < H; y++) { const f = y / (H - 1) * (NN - 1), i = Math.floor(f), w = f - i, v = i >= NN - 1 ? Tn[NN - 1] : Tn[i] * (1 - w) + Tn[i + 1] * w; c.fillStyle = turbo((v - lo) / (hi - lo)); c.fillRect(0, y, therm.W, 1); }
    therm.refresh();
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#1e293b"; c.fillRect(0, 0, W, 48); tx(c, `HFM — ${M().sh}, d = ${(dM() * 1000).toFixed(0)} мм`, 16, 24, { s: 22, w: 800, c: "#e2e8f0" });
    tx(c, steady ? "ТОГТВОРЖСОН ✓" : run ? "Шилжилтийн үе…" : "Зогссон", W - 16, 24, { s: 20, w: 800, c: steady ? "#86efac" : run ? "#fbbf24" : "#94a3b8", a: "right" });
    // температурын профиль (зузаанаар)
    const x0 = 90, y0 = 76, pw = 470, ph = H - 76 - 74, lo = Math.min(setTc(), TAMB) - 2, hi = Math.max(setTh(), TAMB) + 2;
    axes(c, x0, y0, pw, ph, { nx: 4, ny: 4, xl: (t) => (t * dM() * 1000).toFixed(0), yl: (t) => (lo + (hi - lo) * t).toFixed(0), tx: "x (халуун → хүйтэн), мм", ty: "T, °C" });
    c.strokeStyle = "rgba(148,163,184,.6)"; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(x0, y0 + ph * (1 - (setTh() - lo) / (hi - lo))); c.lineTo(x0 + pw, y0 + ph * (1 - (setTc() - lo) / (hi - lo))); c.stroke(); c.setLineDash([]);
    c.strokeStyle = "#f97316"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < NN; i++) { const x = x0 + pw * i / (NN - 1), y = y0 + ph * (1 - (Tn[i] - lo) / (hi - lo)); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    const rx = 600, cw = W - rx - 16; c.fillStyle = "#111a2e"; rr(c, rx, 66, cw, H - 80, 12); c.fill();
    [["T_h", `${Th.toFixed(2)} °C`], ["T_c", `${Tc.toFixed(2)} °C`], ["q_h", `${qhm.toFixed(2)} Вт/м²`], ["q_c", `${qcm.toFixed(2)} Вт/м²`], ["λ", isFinite(lamApp) ? `${(lamApp * 1000).toFixed(2)} мВт/мК` : "—"], ["t", `${(tSim / 60).toFixed(1)} мин`]].forEach(([n, v], i) => {
      tx(c, n, rx + 16, 96 + i * 40, { s: 20, c: "#94a3b8", m: true }); tx(c, v, rx + cw - 14, 96 + i * 40, { s: 21, w: 800, m: true, c: i === 4 ? (steady ? "#86efac" : "#fde68a") : "#e2e8f0", a: "right" }); });
    mon.refresh();
  }
  function placeGeo() {
    const d = dM() * 10; spec.scale.y = d; therm.mesh.scale.y = d; guards.forEach((g) => { g.scale.y = d; g.visible = !!p.guard; });
    hot.position.y = Y0 + d + plateY; riser.scale.y = Math.max(0.05, Y0 + d + plateY + 0.16 - BY); therm.mesh.visible = !!p.therm && (run || tSim > 0); const top = Y0 + d + plateY + 0.3; screw.position.y = top; screw.scale.y = Math.max(0.05, 5.75 - top);
    lbH.pos[1] = Y0 + d + plateY + 0.55;
  }
  function stopRun() { run = false; X.act("run", { on: false, n: "Хэмжилт эхлүүлэх", icon: "play" }); }
  const I = {
    title: "Дулаан дамжилтын коэффициент λ — дулааны урсгал хэмжигч (ISO 8301, ASTM C518)",
    goal: "Дулаалгын болон барилгын материалын <b>дулаан дамжилтын коэффициент λ</b>-г тогтворжсон дулааны урсгалаар (λ = q·d/ΔT) тодорхойлж; шилжилтийн үеийн температурын профиль, тогтворжилтын шалгуурыг ойлгох; <b>нягт, чийг, дундаж температурын</b> нөлөөг судалж, хөөсөнцөр, эрдэс хөвөн, эсгий, хийт бетон, модыг харьцуулах; R ба шаардагдах зузааныг тооцох.",
    kit: ["Дулааны урсгал хэмжигч (HFM): халуун ба хүйтэн хавтан, хавтан бүрд дулааны урсгалын мэдрэгч (термобатарей, хэмжих бүс 100×100 мм)", "Хавтангийн термопар/Pt100 (±0.01 K), шаталсан хөдөлгүүрт хавчих механизм — зузааныг encoder-оор хэмжинэ", "Термостат (−20…+80 °C), хөргөх шингэн", "Хажуугийн дулаалга (edge guard)", "Тохируулгын стандарт дээж (NIST SRM 1450d, шилэн хөвөн хавтан)", "Дээж 300×300 мм: EPS, XPS, эрдэс хөвөн, эсгий, хийт бетон, нарс", "Жин (0.01 г), хатаах шүүгээ 105 °C (чийг)"],
    theory: "<p><b>Фурьегийн хууль.</b> Тогтворжсон нэг хэмжээст урсгалд q = λ·ΔT/d ⇒ <b>λ = q·d/ΔT</b>, Вт/(м·К); дулааны эсэргүүцэл R = d/λ, м²·К/Вт. Мэдрэгчийн дохио E (мкВ)-ийг q = S·E-ээр хувиргана; тохируулгын коэффициент S = λ<sub>ref</sub>·ΔT/(d·E) — стандарт дээжээр (SRM 1450d).</p>" +
      "<p><b>Шилжилтийн үе.</b> ρc·∂T/∂t = λ·∂²T/∂x²; хугацааны тогтмол τ ≈ d²/(π²a), a = λ/(ρc). Хөнгөн дулаалга (EPS 50 мм) хэдэн минутад, хүнд, чийгтэй материал (хийт бетон, мод) нэг цаг гаруйд тогтворжино. Симуляц: 25 зангилаат далд схем (Томасын алгоритм), хурдасгасан хугацаа. <b>Шалгуур</b> (ASTM C518): 5 дараалсан блокийн λ ±1 %-д, хоёр мэдрэгчийн q зөрүү &lt; 1 %.</p>" +
      "<p><b>Нөлөөлөх хүчин зүйл.</b> λ = λ<sub>хий</sub> + λ<sub>хатуу</sub> + λ<sub>цацраг</sub>: хөөсөнцөр, хөвөнд нягт бага үед цацраг (≈ c/ρ) давамгайлж, нягт ихсэхэд хатуу биеийн дамжуулалт (≈ b·ρ) өснө — оновчтой нягттай. Дундаж температур: λ(T) = λ₁₀·exp[f<sub>T</sub>(T − 10)]. Чийг (ISO 10456): F<sub>m</sub> = exp(f<sub>ψ</sub>·ψ) эсвэл exp(f<sub>u</sub>·u); ус λ ≈ 0.6, агаар 0.025 Вт/(м·К).</p>" +
      "<p><b>Алдааны эх үүсвэр:</b> хажуугийн алдагдал (зузаан дээж, T<sub>m</sub> орчны температураас их ялгаатай), хатуу дээжийн шүргэлтийн эсэргүүцэл, мэдрэгчийн тохируулга, зузааны алдаа. Ердийн тодорхойгүй байдал ±2–3 %.</p>",
    safety: "Хавчих механизм хөдлөхөд гараа хавтангийн хооронд оруулахгүй. Эрдэс хөвөн, эсгийтэй ажиллахдаа бээлий, тоосны маск. Хөргөх шингэн (гликол) асгарвал даруй арчина; цахилгаан холболтыг чийгээс хамгаална.",
    steps: ["Материал, нягт, зузааныг сонгож дээжийг хавтангийн хооронд суулгана.", "Дундаж температур T<sub>m</sub>, ΔT-г тохируулж хэмжилтийг эхлүүлнэ (хавтан хавчина).", "Шилжилтийн үеийн температурын профиль, хоёр мэдрэгчийн q(t)-г ажиглана.", "Тогтворжилтын шалгуур хангагдахад λ = q·d/ΔT, R = d/λ-г бүртгэнэ.", "Нягт, чийг эсвэл T<sub>m</sub>-ийн нөлөөг цуврал хэмжилтээр тогтооно.", "Дор хаяж 3 материалыг харьцуулж, R<sub>req</sub>-д шаардагдах зузааныг тооцно."],
    params: [
      { k: "mat", n: "Материал", opts: LKEYS.map((k) => [k, LMAT[k].n]), v: "eps" },
      { k: "rho", n: "Нягт ρ", min: 0, max: 100, step: 1, v: 35, fmt: (v) => `${Math.round(lerp(M().r[0], M().r[1], v / 100))} кг/м³` },
      { k: "d", n: "Дээжийн зузаан d", u: "мм", min: 20, max: 100, step: 5, v: 50 },
      { k: "tm", n: "Дундаж температур T_m", u: "°C", min: -10, max: 40, step: 5, v: 10 },
      { k: "dT", n: "Температурын зөрүү ΔT", u: "K", min: 10, max: 40, step: 5, v: 20 },
      { k: "psi", n: "Чийг ψ (эзэлхүүний)", u: "%", min: 0, max: 10, step: 0.5, v: 0 },
      { k: "guard", n: "Хажуугийн дулаалга (edge guard)", bool: true, v: true },
      { k: "therm", n: "Температурын талбарыг харуулах", bool: true, v: true },
      { k: "ch", n: "График", opts: [["qt", "q(t) — тогтворжилт"], ["lt", "λ — дундаж температур"], ["lr", "λ — нягт"]], v: "qt" },
    ],
    actions: [{ k: "run", n: "Хэмжилт эхлүүлэх", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "ser", n: "T_m цуврал −10…40 °C", icon: "timer" }],
    chart: { x: "Хугацаа, мин", y: "Дулааны урсгал q, Вт/м²", series: [{ n: "q — халуун хавтан", c: "#dc2626" }, { n: "q — хүйтэн хавтан", c: "#2563eb" }] },
    cols: ["Материал", "ρ, кг/м³", "d, мм", "T_m, °C", "ψ, %", "q, Вт/м²", "λ, мВт/(м·К)", "R, м²К/Вт", "Тайлбар"],
    view: { pos: [-0.2, 7.2, 16.8], target: [-0.3, 2.7, -0.6] },
    reset() { dirtyL = true; X.clearRows(); X.result(null); res.length = 0; qtPts.length = 0; stopRun(); initProfile(); plateY = plateTgt = 0.8; lamFin = NaN; drawTex(); placeGeo(); drawTherm(); drawMon(); chartSetup(); X.setParam("rho", X.p.rho); },
    onParam(k) {
      dirtyL = true;
      if (k === "ch") { chartSetup(); return; }
      if (k === "therm") { placeGeo(); return; }
      if (k === "mat") { drawTex(); X.setParam("rho", X.p.rho); }
      if (k === "mat" || k === "rho" || k === "d" || k === "psi") { if (run) X.note("Дээж өөрчлөгдсөн — хэмжилтийг дахин эхлүүлнэ"); stopRun(); initProfile(); qtPts.length = 0; plateTgt = 0.8; if (p.ch === "qt") chartSetup(); X.step(0); }
      else { steady = false; blk = []; X.step(1); }
      placeGeo(); drawTherm(); drawMon();
    },
    onAction(k) {
      dirtyL = true;
      if (k === "run") { if (run) { stopRun(); return; } run = true; plateTgt = 0; if (steady) { steady = false; blk = []; } X.act("run", { on: true, n: "Зогсоох", icon: "stop" }); placeGeo(); X.step(1); X.step(0); if (p.ch !== "qt") { X.setParam("ch", "qt"); chartSetup(); } }
      else if (k === "rec") record(true);
      else if (k === "ser") series();
    },
    tick(dt) {
      if (Math.abs(plateY - plateTgt) > 1e-3) { plateY += clamp(plateTgt - plateY, -dt * 0.8, dt * 0.8); placeGeo(); }
      if (run && plateY < 0.01) {
        const tau = Math.max(5, tauOf()), rate = clamp(tau * 0.45, 20, 3000), dtS = Math.max(0.5, tau / 40), want = rate * dt, n = Math.min(40, Math.ceil(want / dtS));
        for (let i = 0; i < n; i++) solveStep(want / n);
        sense(); X.step(2);
        blkT += want; const bl = Math.max(30, tau / 12); if (blkT >= bl) { blkT = 0; blockCheck(); }
        if (tSim - plotT >= Math.max(15, tau / 25)) { plotT = tSim; const q = [+(tSim / 60).toFixed(2), +qhm.toFixed(3), +qcm.toFixed(3)]; qtPts.push(q); if (qtPts.length > 290) qtPts.splice(0, qtPts.length - 290); if (p.ch === "qt") { X.plot(0, q[0], q[1]); X.plot(1, q[0], q[2]); } }
        if (steady && tSim > 0 && blk.length >= 5) { /* тогтворжсон: хэмжилт үргэлжилнэ */ }
        thermT += dt; if (thermT > 0.2) { thermT = 0; if (p.therm) drawTherm(); }
      }
      monT += dt; if (monT > 0.25 && (run || dirtyL)) { monT = 0; dirtyL = false; drawMon(); panel.scr.set([`Th ${Th.toFixed(2)}  Tc ${Tc.toFixed(2)} °C`, steady ? "STEADY ✓" : run ? "RUN" : "READY"]); chil.scr.set([`${setTh().toFixed(1)} / ${setTc().toFixed(1)} °C`]); }
      setL(lbBig, isFinite(lamApp) ? `λ = ${(lamApp * 1000).toFixed(2)} мВт/(м·К)${steady ? " ✓" : ""}` : `T_m = ${p.tm} °C · ΔT = ${p.dT} K`);
      void lbC;
    },
    read() {
      const tau = tauOf();
      return [["T_h / T_c", `${Th.toFixed(2)} / ${Tc.toFixed(2)}`, "°C"], ["ΔT · T_m", `${(Th - Tc).toFixed(2)} K · ${((Th + Tc) / 2).toFixed(1)} °C`], ["Зузаан d · нягт ρ", `${(dM() * 1000).toFixed(0)} мм · ${Math.round(rhoOf())} кг/м³`],
        ["q_h / q_c", `${qhm.toFixed(2)} / ${qcm.toFixed(2)}`, "Вт/м²"], ["Мэдрэгчийн зөрүү", isFinite(lamApp) && Math.abs(qhm + qcm) > 1e-6 ? (Math.abs(qhm - qcm) / Math.abs(qhm + qcm) * 200).toFixed(2) : "—", "%"],
        ["λ (одоогийн)", isFinite(lamApp) ? (lamApp * 1000).toFixed(2) : "—", "мВт/(м·К)"], ["R = d/λ", isFinite(lamApp) ? (dM() / lamApp).toFixed(3) : "—", "м²·К/Вт"],
        ["Хугацаа (симуляц)", (tSim / 60).toFixed(1), "мин"], ["τ = d²/(π²a)", (tau / 60).toFixed(1), "мин"], ["Төлөв", steady ? "тогтворжсон ✓" : run ? "шилжилтийн үе" : "зогссон"]];
    },
    busy: () => run,
    snap: () => ({ run, t: +tSim.toFixed(1), st: steady }),
    load(s) { if (!s) return; dirtyL = true; if (!!s.run !== run) { if (s.run) { run = true; plateTgt = 0; X.act("run", { on: true, n: "Зогсоох", icon: "stop" }); } else stopRun(); } },
  };
  return I;
};

/* ======================= pore — агаарын бөмбөлгийн систем (ASTM C457), мөнгөн усны порозиметр ======================= */
// Хольцоос бөмбөлгийн популяц: зуурмаг p (%), баригдсан ба зориуд оруулсан агаар (лог-нормаль диаметр)
function voidModel(aea, wc) {
  const W = 175, paste = (W + W / wc / 3.15) / 10;
  const Ae = 0.4 + Math.max(0, (5.5 + 7 * (wc - 0.45)) * (1 - Math.exp(-aea / 0.025))), At = clamp(1.25 + 2.2 * (0.5 - wc), 0.8, 1.9); // 0.4 % — агаар оруулагчгүй үеийн жижиг байгалийн бөмбөлөг
  const De = 0.075 * (1 + 1.6 * (wc - 0.4)) * (0.72 + 0.55 * Math.exp(-aea / 0.03)), se = 0.6, Dt = 1.0, sgt = 0.45;
  const m = (D50, s, k) => Math.pow(D50, k) * Math.exp(k * k * s * s / 2);
  const NVe = Ae / 100 / (Math.PI / 6 * m(De, se, 3)), NVt = At / 100 / (Math.PI / 6 * m(Dt, sgt, 3));
  const A = Ae + At, SV = Math.PI * (NVe * m(De, se, 2) + NVt * m(Dt, sgt, 2)), alpha = SV / (A / 100), NL = SV / 4;
  return { paste, Ae, At, A, De, se, Dt, sgt, NVe, NVt, NAe: NVe * m(De, se, 1), NAt: NVt * m(Dt, sgt, 1), alpha, NL, Lbar: powersL(paste, A, alpha) };
}
// Powers-ийн зайн коэффициент (ASTM C457): p/A ≤ 4.342 → L̄ = p/(αA); эс бөгөөс L̄ = (3/α)[1.4(1 + p/A)^{1/3} − 1]
function powersL(p, A, alpha) { if (!(A > 0) || !(alpha > 0)) return NaN; const r = p / A; return r <= 4.342 ? p / (alpha * A) : 3 / alpha * (1.4 * Math.cbrt(1 + r) - 1); }
const CHB = [0.03, 0.06, 0.12, 0.25, 0.5, 1.0]; // хөвчийн уртын ангиллын хил, мм
const SW = 100, SH = 150, RS = 0.25, MWc = SW / RS, MHc = SH / RS, NLINE = 23, LDY = SH / (NLINE + 1), STRIP = 2.2; // зүсэлт 100×150 мм, траверс 23 × 100 мм = 2300 мм

const PORE = (X) => {
  const p = X.p;
  /* ---- 3D: стерео микроскоп, моторт ширээ, зүсэлт, тоолуур, дэлгэц, порозиметр ---- */
  const OX = -2.2, OZ = -0.2, STY = 0.55; // объективийн тэнхлэг, ширээний дээд
  const mg = new T.Group(); X.add(mg, OX, 0, OZ);
  const mbase = X.rbox(3.0, 0.3, 3.5, 0.1, "#e2e8f0", { r: 0.45 }); mbase.position.z = -0.15; mg.add(mbase);
  const pil = X.cyl(0.13, 0.13, 4.3, "#cbd5e1", { m: 0.85, r: 0.25 }); pil.position.set(0, 0.3, -1.65); mg.add(pil);
  const fb = X.rbox(0.6, 0.8, 0.5, 0.06, "#1f2937", { r: 0.4 }); fb.position.set(0, 2.6, -1.45); mg.add(fb);
  [-1, 1].forEach((s) => { const k = X.cyl(0.2, 0.2, 0.12, "#111827"); k.rotation.z = Math.PI / 2; k.position.set(s * 0.36, 2.95, -1.45); mg.add(k); });
  const arm = X.box(0.42, 0.3, 1.3, "#f1f5f9", { r: 0.4 }); arm.position.set(0, 3.0, -0.6); mg.add(arm);
  const zoom = X.cyl(0.42, 0.42, 0.75, "#f1f5f9", { r: 0.35 }); zoom.position.set(0, 2.4, 0); mg.add(zoom);
  const zr = X.cyl(0.44, 0.44, 0.14, "#334155", { r: 0.4 }); zr.position.set(0, 2.7, 0); mg.add(zr);
  const obj = X.cyl(0.36, 0.3, 0.35, "#1f2937", { m: 0.4 }); obj.position.set(0, 2.05, 0); mg.add(obj);
  const ringM = own(X, "#e5e7eb", { e: "#fff7d6", ei: 1.2 }); const ring = new T.Mesh(new T.TorusGeometry(0.42, 0.06, 8, 32), ringM); ring.rotation.x = Math.PI / 2; ring.position.set(0, 2.0, 0); mg.add(ring);
  const head = X.rbox(0.9, 0.45, 0.7, 0.1, "#f1f5f9", { r: 0.4 }); head.position.set(0, 3.15, 0); mg.add(head);
  [-0.17, 0.17].forEach((x) => { const e = X.cyl(0.09, 0.1, 0.65, "#1f2937", { r: 0.4 }); e.rotation.x = 0.75; e.position.set(x, 3.4, 0.1); mg.add(e); const cup = X.cyl(0.11, 0.11, 0.08, "#0f172a"); cup.rotation.x = 0.75; cup.position.set(x, 3.4 + 0.65 * Math.cos(0.75), 0.1 + 0.65 * Math.sin(0.75)); mg.add(cup); });
  const camB = X.box(0.3, 0.32, 0.3, "#0f172a"); camB.position.set(0, 3.6, -0.15); mg.add(camB);
  // моторт XY ширээ
  const stB = X.box(2.7, STY - 0.3, 2.4, X.mat("#475569", { m: 0.5, r: 0.4 })); stB.position.set(0, 0.3, 0.1); mg.add(stB);
  [[1.45, 0.4, 0.1], [0, 0.4, 1.4]].forEach(([x, y, z]) => { const mt = X.box(0.32, 0.3, 0.32, "#111827"); mt.position.set(x, y, z); mg.add(mt); });
  const carr = X.box(1.4, 0.06, 1.9, X.mat("#94a3b8", { m: 0.7, r: 0.3 })); mg.add(carr);
  // бетоны өнгөлсөн зүсэлт 100×150×25 мм
  const slabCv = document.createElement("canvas"); slabCv.width = 256; slabCv.height = 384; const slabCtx = slabCv.getContext("2d"), slabTex = ctex(slabCv);
  const side = X.mat("#8f8a82", { r: 0.9 });
  const slab = new T.Mesh(new T.BoxGeometry(SW / 100, 0.25, SH / 100).translate(0, 0.125, 0), [side, side, new T.MeshStandardMaterial({ map: slabTex, roughness: 0.25, metalness: 0.05 }), side, side, side]); mg.add(slab);
  const mark = X.sphere(0.018, own(X, "#ef4444", { e: "#ef4444", ei: 1.5 }), { seg: 10 }); mg.add(mark);
  X.tag(slab, "Бетоны өнгөлсөн зүсэлт 100×150 мм — 23 траверсын шугам (нийт 2300 мм ≥ 2286 мм, 19 мм-ийн дүүргэгч)");
  X.tag(mg, "Стерео микроскоп ×60 — цагираг гэрэлтүүлэг, моторт XY ширээ (траверс)");
  // гар тоолуур (агаар / зуурмаг / дүүргэгч)
  const keyG = new T.Group(); X.add(keyG, 0.45, 0, 1.8, -0.15);
  keyG.add(X.rbox(1.5, 0.22, 0.8, 0.06, "#1f2937", { r: 0.5 }));
  const keyM = [["#f8fafc", "Агаар"], ["#a8a29e", "Зуурмаг"], ["#b45309", "Дүүргэгч"]].map(([c, n], i) => { const m2 = own(X, c, { r: 0.5, e: "#ffffff", ei: 0 }); const k = X.rbox(0.38, 0.12, 0.38, 0.05, m2); k.position.set(-0.45 + i * 0.45, 0.2, 0.05); keyG.add(k); return m2; });
  const keyScr = X.screen(1.2, 0.18, { px: 260, bg: "#06140e" }); keyScr.mesh.rotation.x = -Math.PI / 2; keyScr.mesh.position.set(0, 0.225, -0.26); keyG.add(keyScr.mesh);
  // өнгөлгөөний машин (зүсэлт бэлтгэх)
  const lap = new T.Group(); X.add(lap, -6.1, 0, -0.5);
  lap.add(X.rbox(2.3, 0.85, 2.3, 0.1, "#334155", { r: 0.45 }));
  const lapBowl = X.cyl(1.0, 1.0, 0.18, X.mat("#64748b", { m: 0.5, r: 0.35 }), { open: true, seg: 32 }); lapBowl.position.y = 0.85; lap.add(lapBowl);
  const lapD = X.cyl(0.92, 0.92, 0.06, X.mat("#a8a29e", { m: 0.3, r: 0.6 }), { seg: 32 }); lapD.position.y = 0.88; lap.add(lapD);
  const lapMark = X.box(0.8, 0.005, 0.05, "#57534e"); lapMark.position.set(0.4, 0.945, 0); const lapRot = new T.Group(); lapRot.position.y = 0; lapRot.add(lapMark); lap.add(lapRot);
  const nz2 = X.cyl(0.03, 0.03, 0.7, "#cbd5e1", { m: 0.8 }); nz2.rotation.z = 0.9; nz2.position.set(-0.95, 1.0, -0.7); lap.add(nz2);
  const sl2 = X.box(1.0, 0.25, 1.5, X.mat("#9a958d", { r: 0.8 })); sl2.position.set(0.05, 0.94, 0.15); sl2.rotation.y = 0.4; lap.add(sl2);
  X.tag(lap, "Өнгөлгөөний машин — SiC 120→1000 ширхэглэлээр шат дараатай өнгөлнө (ASTM C457, 6-р бүлэг)");
  X.tag(keyG, "Траверсын тоолуур: агаар (хөвч), зуурмаг, дүүргэгчийн уртыг тусад нь нэмнэ");
  // дэлгэц
  const mon = X.monitor({ w: 3.2, h: 2.0 }); X.add(mon.g, 1.6, 0, -1.6, -0.12);
  X.tag(mon.g, "Компьютер — хөвчийн бүртгэл, A, α, L̄ (Powers)");
  // мөнгөн усны порозиметр
  const pg = new T.Group(); X.add(pg, 5.6, 0, -0.9, -0.25);
  pg.add(X.rbox(2.6, 2.4, 2.3, 0.12, "#e5e7eb", { r: 0.45 }));
  const hpc = X.cyl(0.32, 0.36, 0.9, X.mat("#94a3b8", { m: 0.85, r: 0.25 })); hpc.position.set(0.6, 2.4, -0.2); pg.add(hpc);
  const hcap = X.cyl(0.4, 0.4, 0.16, X.mat("#475569", { m: 0.7 })); hcap.position.set(0.6, 3.3, -0.2); pg.add(hcap);
  const pscr = X.screen(1.5, 0.55, { px: 300, bg: "#0b1b2b", fg: "#7dd3fc" }); pscr.mesh.position.set(-0.3, 1.7, 1.155); pg.add(pscr.mesh);
  const ptx = X.text("Hg порозиметр 0.003–414 МПа", { w: 1.9, size: 42, color: "#334155" }); ptx.position.set(0, 0.55, 1.155); pg.add(ptx);
  // пенетрометр: шилэн колб + капилляр иш (мөнгөн ус)
  const pen = new T.Group(); pen.position.set(-0.65, 2.4, 0.2); pg.add(pen);
  const bulb = X.sphere(0.2, X.glass(), { seg: 18 }); bulb.position.y = 0.2; pen.add(bulb);
  const stem = X.cyl(0.05, 0.05, 1.3, X.glass(), { seg: 14 }); stem.position.y = 0.36; pen.add(stem);
  const hgM = X.mat("#d1d5db", { m: 1, r: 0.12 }); const hg = X.cyl(0.032, 0.032, 1, hgM, { seg: 10 }); hg.position.y = 0.38; pen.add(hg);
  const smp = X.box(0.14, 0.1, 0.14, "#78716c"); smp.position.y = 0.15; pen.add(smp);
  const penBase = X.cyl(0.16, 0.16, 0.1, "#334155"); penBase.position.y = -0.02; pen.add(penBase);
  X.tag(pg, "Мөнгөн усны порозиметр — Washburn: d = −4γ·cosθ/P (γ = 0.485 Н/м, θ = 130°)");
  X.tag(pen, "Пенетрометр (дилатометр): зуурмагийн ширхэг ≈ 1 г, капилляр ишний Hg багасах нь шингэсэн эзэлхүүн");
  X.label("Стерео микроскоп", [OX, 4.25, OZ]); X.label("Порозиметр", [5.6, 3.75, -0.9]);
  const lbBig = X.label("", [1.6, 3.5, -1.6], { cls: "big" });
  const ov = X.overlay({ title: "Окуляр ×60 — траверсын шугам", round: true, w: 220, h: 220 });
  /* ---- зүсэлтийн загвар ---- */
  const agg = new Uint16Array(MWc * MHc), parts = []; // дүүргэгчийн ширхэгийн дугаар (0 — зуурмаг)
  const STONE = [[150, 146, 140], [176, 160, 150], [118, 112, 108], [190, 184, 172], [140, 128, 116], [96, 92, 90], [168, 150, 128]];
  let VM = null, seed = 1, nSpec = 0, ent = [], strips = new Array(NLINE).fill(null), aggFrac = 0.64;
  function rIn(q, a) { return q.r * (1 + q.a1 * Math.sin(3 * a + q.p1) + q.a2 * Math.sin(5 * a + q.p2)); }
  function stamp(q, id, test) {
    const R = q.r * 1.25, i0 = Math.max(0, Math.floor((q.x - R) / RS)), i1 = Math.min(MWc - 1, Math.floor((q.x + R) / RS)), j0 = Math.max(0, Math.floor((q.y - R) / RS)), j1 = Math.min(MHc - 1, Math.floor((q.y + R) / RS));
    let n = 0;
    const rt2 = (q.r * (1 + q.a1 + q.a2)) ** 2;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (i + 0.5) * RS - q.x, dy = (j + 0.5) * RS - q.y, d2 = dx * dx + dy * dy; if (d2 > rt2) continue; const k = j * MWc + i;
      if (test) { if (agg[k]) return -1; continue; } if (!agg[k] && Math.sqrt(d2) < rIn(q, Math.atan2(dy, dx))) { agg[k] = id; n++; } }
    return n;
  }
  const inAgg = (x, y) => { const i = Math.floor(x / RS), j = Math.floor(y / RS); return i >= 0 && j >= 0 && i < MWc && j < MHc ? agg[j * MWc + i] : 0; };
  const lnS = (r, D50, s) => D50 * Math.exp(s * gauss(r)); // лог-нормаль түүвэр
  const pois = (r, mu) => mu > 30 ? Math.max(0, Math.round(mu + Math.sqrt(mu) * gauss(r))) : (() => { let k = 0, L2 = Math.exp(-mu), pp = 1; do { k++; pp *= r(); } while (pp > L2); return k - 1; })();
  function circ(r, D50, s) { const D = lnS(r, D50 * Math.exp(s * s), s), u = r(); return D * Math.sqrt(1 - u * u); } // хавтгайгаар огтлогдох магадлал ∝ D → тойргийн диаметр
  function genSpecimen() {
    VM = voidModel(+p.aea, +p.wc); seed = (Math.round(+p.aea * 1e4) * 7919 + Math.round(+p.wc * 100) * 104729 + nSpec * 15485863) >>> 0; const r = rng(seed);
    agg.fill(0); parts.length = 0; strips = new Array(NLINE).fill(null);
    const target = clamp(100 - VM.paste - VM.A, 40, 80) / 100; aggFrac = target; let area = 0, tries = 0;
    while (area < target * 0.6 * SW * SH && tries < 2500) { tries++; const q = { x: r() * SW, y: r() * SH, r: 1.6 + Math.pow(r(), 0.7) * 6.2, a1: 0.06 + r() * 0.1, a2: 0.03 + r() * 0.07, p1: r() * TAU, p2: r() * TAU, c: STONE[(r() * STONE.length) | 0] };
      if (stamp(q, 0, true) < 0) continue; parts.push(q); area += stamp(q, parts.length, false) * RS * RS; }
    tries = 0; while (area < target * SW * SH && tries < 60000) { tries++; const q = { x: r() * SW, y: r() * SH, r: 0.1 + Math.pow(r(), 1.6) * 1.5, a1: 0.05 + r() * 0.12, a2: 0.03 + r() * 0.08, p1: r() * TAU, p2: r() * TAU, c: STONE[(r() * STONE.length) | 0] };
      if (stamp(q, 0, true) < 0) continue; if (parts.length >= 65000) break; parts.push(q); area += stamp(q, parts.length, false) * RS * RS; }
    let ac = 0; for (let k = 0; k < agg.length; k++) if (agg[k]) ac++; aggFrac = ac / agg.length;
    // баригдсан (том) бөмбөлөг — бүх зүсэлтэд
    ent = []; const nT = pois(r, VM.NAt * SW * SH / Math.max(0.2, 1 - aggFrac));
    for (let i = 0; i < nT; i++) { const x = r() * SW, y = r() * SH, d = circ(r, VM.Dt, VM.sgt); if (!inAgg(x, y) && d > 0.02) ent.push([x, y, d / 2]); }
    drawSlab(r);
  }
  function getStrip(j) { // шугам j-ийн зурвас: зориуд оруулсан бөмбөлөг (x-ээр эрэмбэлсэн) + хөвчүүд + дүүргэгчийн хуримтлал
    if (strips[j]) return strips[j];
    const r = rng(seed * 31 + j * 977 + 11), yL = LDY * (j + 1), mu = VM.NAe * SW * 2 * STRIP / Math.max(0.2, 1 - aggFrac), n = pois(r, mu);
    const xs = new Float32Array(n); for (let i = 0; i < n; i++) xs[i] = r() * SW; xs.sort();
    const C = new Float32Array(n * 3); let m = 0;
    for (let i = 0; i < n; i++) { const x = xs[i], y = yL + (r() * 2 - 1) * STRIP, d = circ(r, VM.De, VM.se); if (inAgg(x, y)) continue; C[m * 3] = x; C[m * 3 + 1] = y; C[m * 3 + 2] = d / 2; m++; }
    const ch = []; const addC = (x, y, rr2) => { const dy = Math.abs(y - yL); if (dy < rr2) { const h = Math.sqrt(rr2 * rr2 - dy * dy); ch.push([Math.max(0, x - h), Math.min(SW, x + h)]); } };
    for (let i = 0; i < m; i++) addC(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]); for (const e of ent) addC(e[0], e[1], e[2]);
    ch.sort((a, b) => a[0] - b[0]); const mg2 = []; for (const c of ch) { const L2 = mg2[mg2.length - 1]; if (L2 && c[0] <= L2[1]) L2[1] = Math.max(L2[1], c[1]); else mg2.push([c[0], c[1]]); }
    const jy = clamp(Math.floor(yL / RS), 0, MHc - 1), cum = new Float32Array(MWc + 1); for (let i = 0; i < MWc; i++) cum[i + 1] = cum[i] + (agg[jy * MWc + i] ? RS : 0);
    const big = ent.filter((e) => Math.abs(e[1] - yL) < STRIP + e[2]);
    return (strips[j] = { C: C.subarray(0, m * 3), n: m, ch: mg2, cum, yL, big });
  }
  /* ---- траверс ---- */
  let dirtyP = true, line = 0, xp = 0, run = false, Nc = 0, Ta = 0, Ts = 0, Tt = 0, ci = 0, done = false, hist = new Float64Array(CHB.length + 1), flash = 0, flashX = -1, conv = [], lastConv = 0, ovDirty = true;
  function resetTrav() { line = 0; xp = 0; run = false; Nc = 0; Ta = 0; Ts = 0; Tt = 0; ci = 0; done = false; hist.fill(0); conv = []; lastConv = 0; ovDirty = true; X.act("trav", { on: false, n: "Траверс эхлүүлэх", icon: "play" }); }
  function advance(dx) { // шугамын дагуу dx мм урагшлах: эхлэл нь давсан хөвч бүрийг тоолно
    let rem = dx;
    while (rem > 0 && !done) {
      const S = getStrip(line), step2 = Math.min(rem, SW - xp), x1 = xp + step2;
      while (ci < S.ch.length && S.ch[ci][0] <= x1) { const c = S.ch[ci], L2 = c[1] - c[0]; Nc++; Ta += L2; let b = 0; while (b < CHB.length && L2 > CHB[b]) b++; hist[b]++; ci++; flash = 0.35; flashX = c[0]; keyM[0].emissiveIntensity = 0.9; }
      Ts += S.cum[Math.min(MWc, Math.round(x1 / RS))] - S.cum[Math.min(MWc, Math.round(xp / RS))]; Tt += step2; xp = x1; rem -= step2;
      if (Tt - lastConv >= 20) { lastConv = Tt; const s2 = stats(); if (isFinite(s2.L)) { conv.push([+Tt.toFixed(0), +s2.L.toFixed(4)]); if (chartM() === "conv") X.plot(0, conv[conv.length - 1][0], conv[conv.length - 1][1]); } }
      if (xp >= SW - 1e-9) { X.step(1); if (line >= NLINE - 1) { done = true; run = false; X.act("trav", { on: false, n: "Траверс эхлүүлэх", icon: "play", disabled: false }); finish(); } else { strips[line] = null; line++; xp = 0; ci = 0; } }
    }
    ovDirty = true; dirtyP = true;
  }
  function stats() { const A = Tt > 0 ? Ta / Tt * 100 : NaN, pz = Tt > 0 ? Math.max(0, Tt - Ta - Ts) / Tt * 100 : NaN, lb = Nc > 0 ? Ta / Nc : NaN, al = lb > 0 ? 4 / lb : NaN, nL = Tt > 0 ? Nc / Tt : NaN; return { A, p: pz, lb, al, nL, L: powersL(pz, A, al) }; }
  function verdict(s) { return s.L <= 0.2 && s.al >= 24 ? "тэсвэртэй" : s.L <= 0.25 ? "хил орчим" : "тэсвэргүй"; }
  function finish() {
    const s = stats(); X.step(2); X.step(3);
    X.row([fx(+p.aea, 3), fx(+p.wc, 2), fx(Tt), fx(Nc), fx(s.A, 2), fx(s.al, 1), fx(s.p, 1), fx(s.L, 3), verdict(s)]);
    const ok = s.L <= 0.2 && s.al >= 24;
    X.result(`<b>Шугаман траверс (ASTM C457, А арга):</b> T<sub>t</sub> = ${Tt.toFixed(0)} мм, хөвч N = ${Nc}, агаарт T<sub>a</sub> = ${Ta.toFixed(1)} мм, дүүргэгчид ${Ts.toFixed(0)} мм. ` +
      `A = T<sub>a</sub>/T<sub>t</sub> = <b>${s.A.toFixed(2)} %</b>; дундаж хөвч l̄ = T<sub>a</sub>/N = ${(s.lb * 1000).toFixed(0)} мкм; α = 4/l̄ = <b>${s.al.toFixed(1)} мм⁻¹</b>; n = ${s.nL.toFixed(3)} хөвч/мм; зуурмаг p = ${s.p.toFixed(1)} % (p/A = ${(s.p / s.A).toFixed(2)}) → <b>L̄ = ${s.L.toFixed(3)} мм</b>. ` +
      `${ok ? "L̄ ≤ 0.20 мм ба α ≥ 24 мм⁻¹ (ACI 201.2R) — <b>хөлдөлт-гэсэлтэд тэсвэртэй</b> (Улаанбаатарын −39 °C, 150 гаруй мөчлөг/жил, давс хэрэглэдэг замд тохирно)." : `L̄ &gt; 0.20 мм эсвэл α &lt; 24 мм⁻¹ — бөмбөлгийн хоорондын зай хэт их, хөлдөх усны гидравлик даралт зуурмагийг <b>цуулна</b>. ${+p.aea < 0.02 ? "Агаар оруулагч нэмэх (≈0.03–0.06 %)." : "w/c-г бууруулах эсвэл агаар оруулагчийн тунг нэмэх."}`} ` +
      `Онолын (загвар): A = ${VM.A.toFixed(2)} %, α = ${VM.alpha.toFixed(1)} мм⁻¹, L̄ = ${VM.Lbar.toFixed(3)} мм.`);
    X.note("Траверс дууслаа"); X.sync();
  }
  /* ---- MIP ---- */
  let mip = { st: 0, t: 0, pts: [], P: 0 };
  const mipModel = () => { const wc = +p.wc, ah = 0.75, phiC = Math.max(0.03, (wc - 0.36 * ah) / (wc + 0.32)), rb = 1.95, dc = 0.03 * Math.exp(5.8 * (wc - 0.4)), Afr = VM.A / (VM.A + VM.paste);
    return { rb, dc, comp: [[phiC / rb, dc, 0.75], [0.03, 0.006, 0.5], [Afr / rb * 0.35, dc * 1.6, 0.35], [Afr / rb * 0.15, VM.De * 1000 * 0.9, 0.7]], phiC }; };
  const erfc = (x) => { const t = 1 / (1 + 0.5 * Math.abs(x)), y = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886187 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? y : 2 - y; };
  const Vcum = (mm, d) => mm.comp.reduce((s, [V, d50, sg]) => s + V * 0.5 * erfc((Math.log(d) - Math.log(d50)) / (sg * Math.SQRT2)), 0); // d-ээс том орох диаметртэй сүвний эзэлхүүн
  function mipStart() { if (!VM) return; mip = { st: 1, t: 0, pts: [], P: 0.0035 }; X.step(4); if (p.ch !== "mip") { X.setParam("ch", "mip"); } chartSetup(); }
  function mipTick(dt) {
    if (mip.st !== 1) return; mip.t += dt; const k = clamp(mip.t / 6, 0, 1), P = 0.0035 * Math.pow(414 / 0.0035, k); mip.P = P;
    const mm = mipModel(), d = 1.247 / P, V = Vcum(mm, d) * (1 + X.noise(0.004));
    if (!mip.pts.length || Math.log10(mip.pts[mip.pts.length - 1][2]) - Math.log10(d) > 0.06 || k >= 1) { const pt = [+Math.log10(d).toFixed(3), +Math.max(0, V).toFixed(4), d]; mip.pts.push(pt); if (chartM() === "mip") X.plot(0, pt[0], pt[1]); }
    if (k >= 1) { mip.st = 2; const Vt = mip.pts[mip.pts.length - 1][1]; let best = 0, dcm = mm.dc; for (let i = 1; i < mip.pts.length; i++) { const dv = (mip.pts[i][1] - mip.pts[i - 1][1]) / Math.max(1e-6, mip.pts[i - 1][0] - mip.pts[i][0]); if (dv > best) { best = dv; dcm = Math.pow(10, (mip.pts[i][0] + mip.pts[i - 1][0]) / 2); } }
      mip.dc = dcm; if (chartM() === "mip") chartSetup();
      X.result(`<b>Мөнгөн усны порозиметр (w/c = ${(+p.wc).toFixed(2)}):</b> нийт шингэлт V = ${Vt.toFixed(3)} мл/г → сүвэрхэг чанар ≈ ${(Vt * mm.rb * 100).toFixed(1)} % (ρ<sub>b</sub> ≈ ${mm.rb} г/см³). Критик (босго) диаметр d<sub>c</sub> ≈ <b>${(dcm * 1000).toFixed(0)} нм</b> — капилляр сүвний тасралтгүй сүлжээгээр Hg нэвтрэх хамгийн их «хоолой»; w/c өсөхөд d<sub>c</sub> ба капилляр сүвэрхэг (Пауэрс: ${(mm.phiC * 100).toFixed(1)} %) өсч, ус нэвтрэлт, хлорын диффуз ихэснэ. ` +
        `Агаарын бөмбөлөг (10–1000 мкм) нарийн хүзүүгээр л дүүрэх тул MIP тэднийг жинхэнэ хэмжээнээс <b>хамаагүй жижиг</b> диаметрт харуулна («бэхний лонх» нөлөө) — бөмбөлгийн системийг ASTM C457-аар, сүвний бүтцийг MIP-ээр үнэлнэ.`);
      X.note("MIP шинжилгээ дууслаа"); X.sync(); }
  }
  /* ---- график ---- */
  const chartM = () => p.ch;
  function chartSetup() {
    const c = chartM();
    if (c === "hist") { const tot = hist.reduce((s, v) => s + v, 0) || 1, nm = ["<30", "30–60", "60–120", "120–250", "250–500", "500–1000", ">1000"];
      X.chartCfg({ x: "Хөвчийн урт, мкм", y: "Хөвчийн тоо, %", lines: [] }); X.bars(nm.map((n, i) => [n, +(hist[i] / tot * 100).toFixed(1), i < 3 ? "#2563eb" : i < 5 ? "#16a34a" : "#b45309"])); return; }
    X.bars([]);
    if (c === "mip") { const mm = VM ? mipModel() : null; X.chartCfg({ x: "lg(d / мкм) — сүвний диаметр (Washburn)", y: "Хуримтлагдсан шингэлт, мл/г", type: "line", series: [{ n: `MIP, w/c ${(+p.wc).toFixed(2)}`, c: "#7c3aed" }], lines: mm ? [{ x: Math.log10(mip.dc || mm.dc), n: mip.dc ? "d_c (хэмжсэн)" : "d_c (Пауэрс-загвар)", c: "#e11d48" }] : [], xr: [-2.6, 2.6], yr: undefined }); X.plotSet(0, mip.pts.map((q) => [q[0], q[1]])); return; }
    X.chartCfg({ x: "Траверсын урт T_t, мм", y: "Зайн коэффициент L̄, мм", type: "line", series: [{ n: "L̄ (Powers) — явцын үнэлгээ", c: "#0891b2" }], lines: [{ y: 0.2, n: "L̄ = 0.20 мм (ACI 201)", c: "#e11d48" }], xr: [0, 2300], yr: undefined }); X.plotSet(0, conv);
  }
  /* ---- зураг: зүсэлт (3D текстур), окуляр, дэлгэц ---- */
  function drawSlab() {
    const c = slabCtx, kx = 256 / SW, ky = 384 / SH; c.fillStyle = "#8f8b84"; c.fillRect(0, 0, 256, 384);
    for (const q of parts) { if (q.r < 0.5) continue; c.fillStyle = `rgb(${q.c[0]},${q.c[1]},${q.c[2]})`; c.beginPath(); for (let a = 0; a <= 16; a++) { const an = a / 16 * TAU, rr2 = rIn(q, an); const x = (q.x + Math.cos(an) * rr2) * kx, y = (q.y + Math.sin(an) * rr2) * ky; a ? c.lineTo(x, y) : c.moveTo(x, y); } c.fill(); }
    c.fillStyle = "#1c1a18"; for (const e of ent) { c.beginPath(); c.arc(e[0] * kx, e[1] * ky, Math.max(0.6, e[2] * kx), 0, TAU); c.fill(); }
    c.strokeStyle = "rgba(30,64,175,.75)"; c.lineWidth = 1; for (let j = 0; j < NLINE; j++) { const y = LDY * (j + 1) * ky; c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); }
    slabTex.needsUpdate = true;
  }
  let img = null;
  const hsh = (a, b) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // растрын нүдний дугаараас ширхгийн яг хүрээг шалгана (окулярт шаталсан ирмэггүй)
  const cellId = (i, j) => i >= 0 && j >= 0 && i < MWc && j < MHc ? agg[j * MWc + i] : 0;
  const inPart = (k, x, y) => { if (!k) return 0; const q = parts[k - 1], dx = x - q.x, dy = y - q.y; return dx * dx + dy * dy < rIn(q, Math.atan2(dy, dx)) ** 2 ? k : 0; };
  function exactId(x, y, i, j) { const c = cellId(i, j); let k = inPart(c, x, y); if (k) return k;
    const n1 = cellId(i + 1, j), n2 = cellId(i - 1, j), n3 = cellId(i, j + 1), n4 = cellId(i, j - 1);
    if (n1 && n1 !== c && (k = inPart(n1, x, y))) return k; if (n2 && n2 !== c && n2 !== n1 && (k = inPart(n2, x, y))) return k;
    if (n3 && n3 !== c && (k = inPart(n3, x, y))) return k; if (n4 && n4 !== c && n4 !== n3 && (k = inPart(n4, x, y))) return k; return 0; }
  function drawEye() {
    const cv = ov.cv, W = cv.width, H = cv.height; if (!img || img.width !== W || img.height !== H) img = ov.ctx.createImageData(W, H);
    const D = img.data, S = getStrip(Math.min(line, NLINE - 1)), yc = S.yL, xc = xp, F = 3.2, s = F / W, ctr = !!p.ctr;
    for (let py = 0; py < H; py++) { const y = yc + (py - H / 2) * s, jy = Math.floor(y / RS);
      for (let px = 0; px < W; px++) { const x = xc + (px - W / 2) * s, ix = Math.floor(x / RS), o = (py * W + px) * 4; let r2, g2, b2;
        const id = exactId(x, y, ix, jy);
        if (x < 0 || x > SW || y < 0 || y > SH) { r2 = g2 = b2 = 12; } else if (ctr) { r2 = g2 = b2 = 18; } else if (id) { const q = parts[id - 1], n = (hsh(Math.floor(x / 0.05), Math.floor(y / 0.05)) - 0.5) * 22; r2 = q.c[0] + n; g2 = q.c[1] + n; b2 = q.c[2] + n; }
        else { const n = (hsh(Math.floor(x / 0.03) + 7, Math.floor(y / 0.03)) - 0.5) * 34; r2 = 140 + n; g2 = 135 + n; b2 = 127 + n; }
        D[o] = r2; D[o + 1] = g2; D[o + 2] = b2; D[o + 3] = 255; } }
    const paint = (cx, cy, rr2, hl) => { const pr = rr2 / s, X0 = (cx - xc) / s + W / 2, Y0 = (cy - yc) / s + H / 2; if (X0 + pr < 0 || X0 - pr > W || Y0 + pr < 0 || Y0 - pr > H) return;
      for (let py = Math.max(0, Math.floor(Y0 - pr)); py <= Math.min(H - 1, Math.ceil(Y0 + pr)); py++) for (let px = Math.max(0, Math.floor(X0 - pr)); px <= Math.min(W - 1, Math.ceil(X0 + pr)); px++) {
        const dx = px - X0, dy = py - Y0, q = Math.hypot(dx, dy) / Math.max(0.5, pr); if (q > 1) continue; const o = (py * W + px) * 4;
        if (ctr) { D[o] = D[o + 1] = D[o + 2] = 246; } else { const rim = q > 0.72 && dx + dy < 0 ? 1 : 0, v = rim ? 205 : 30 + 26 * (1 - q); D[o] = v + (hl ? 90 : 0); D[o + 1] = v; D[o + 2] = v - 4; } } };
    // зориуд оруулсан бөмбөлөг: x-ээр эрэмбэлсэн → хоёртын хайлт
    let lo = 0, hi = S.n; const xa = xc - F / 2 - 0.4; while (lo < hi) { const m = (lo + hi) >> 1; if (S.C[m * 3] < xa) lo = m + 1; else hi = m; }
    for (let i = lo; i < S.n && S.C[i * 3] < xc + F / 2 + 0.4; i++) { const cx = S.C[i * 3], cy = S.C[i * 3 + 1], r2 = S.C[i * 3 + 2]; paint(cx, cy, r2, Math.abs(cx - xc) < r2 && Math.abs(cy - yc) < r2); }
    for (const e of S.big) paint(e[0], e[1], e[2], Math.abs(e[0] - xc) < e[2] && Math.abs(e[1] - yc) < e[2]);
    ov.ctx.putImageData(img, 0, 0);
    const c = ov.ctx, w = ov.W, h = ov.H; c.strokeStyle = ctr ? "rgba(239,68,68,.9)" : "rgba(37,99,235,.85)"; c.lineWidth = 1; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
    c.strokeStyle = "#ef4444"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(w / 2, h / 2 - 14); c.lineTo(w / 2, h / 2 + 14); c.stroke();
    c.fillStyle = "rgba(15,23,42,.7)"; c.fillRect(w / 2 - 64, h - 34, 128, 18); tx(c, `шугам ${Math.min(line + 1, NLINE)}/${NLINE} · x ${xp.toFixed(1)} мм`, w / 2, h - 25, { s: 10.5, w: 700, c: "#e2e8f0", a: "center" });
    const sbl = w / F * 0.5; c.strokeStyle = "#f8fafc"; c.lineWidth = 2; c.beginPath(); c.moveTo(w / 2 - sbl / 2, 34); c.lineTo(w / 2 + sbl / 2, 34); c.stroke(); tx(c, "0.5 мм", w / 2, 24, { s: 10, w: 700, c: "#f8fafc", a: "center" });
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, s = stats(); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#1e293b"; c.fillRect(0, 0, W, 48); tx(c, `ASTM C457 — шугаман траверс · AEA ${(+p.aea).toFixed(3)} %, w/c ${(+p.wc).toFixed(2)}`, 16, 24, { s: 21, w: 800, c: "#e2e8f0" });
    const rows2 = [["T_t", `${Tt.toFixed(1)} мм`], ["N (хөвч)", `${Nc}`], ["T_a / T_p", `${Ta.toFixed(2)} / ${(Tt - Ta - Ts).toFixed(1)} мм`], ["A", isFinite(s.A) ? `${s.A.toFixed(2)} %` : "—"], ["α", isFinite(s.al) ? `${s.al.toFixed(1)} мм⁻¹` : "—"], ["L (Powers)", isFinite(s.L) ? `${s.L.toFixed(3)} мм` : "—"]];
    rows2.forEach(([n, v], i) => { tx(c, n, 24, 88 + i * 50, { s: 24, c: "#94a3b8" }); tx(c, v, 470, 88 + i * 50, { s: 26, w: 800, m: true, c: i === 5 ? (s.L <= 0.2 ? "#86efac" : "#fca5a5") : "#e2e8f0", a: "right" }); });
    // явцын тор: 23 шугам
    const gx = 520, gy = 70, gw = W - gx - 24, gh = H - gy - 24; c.fillStyle = "#111a2e"; rr(c, gx, gy, gw, gh, 10); c.fill();
    tx(c, "Траверсын явц", gx + 14, gy + 20, { s: 18, w: 700, c: "#cbd5e1" });
    for (let j = 0; j < NLINE; j++) { const y = gy + 42 + j * (gh - 56) / NLINE, f = j < line ? 1 : j === line ? xp / SW : 0; c.fillStyle = "#1e293b"; c.fillRect(gx + 14, y, gw - 28, 5); c.fillStyle = done || j < line ? "#22c55e" : "#38bdf8"; c.fillRect(gx + 14, y, (gw - 28) * (done ? 1 : f), 5); }
    mon.refresh();
  }
  const I = {
    title: "Бетоны агаарын бөмбөлгийн систем — шугаман траверс (ASTM C457), мөнгөн усны порозиметр",
    goal: "Өнгөлсөн бетоны зүсэлтийг стерео микроскопоор шугаман траверсын аргаар шинжилж <b>агаарын агуулга A, хувийн гадарга α, Пауэрсийн зайн коэффициент L̄</b>-г тодорхойлох; агаар оруулагчийн тун ба w/c-ийн нөлөөг судлах; мөнгөн усны порозиметрээр зуурмагийн сүвний хэмжээний тархалт, критик диаметрийг тогтоож, <b>хөлдөлт-гэсэлтийн тэсвэр</b>-тэй (L̄ ≤ 0.20 мм) холбох.",
    kit: ["Стерео микроскоп ×50–×125, цагираг LED гэрэлтүүлэг, камер", "Моторт XY ширээ (алхам 1 мкм), траверсын тоолуур (агаар / зуурмаг / дүүргэгч)", "Бетоны өнгөлсөн зүсэлт 100×150×25 мм (SiC 120→1000 ширхэглэл, хөнгөн цагаан исэл)", "Контраст: хар бэх + BaSO₄ нунтаг (ASTM C457 C арга — дүрс боловсруулалт)", "Мөнгөн усны порозиметр 0.0035–414 МПа, пенетрометр, вакуум насос", "Зуурмагийн ширхэг (≈1 г), хатаах — изопропанол солих, вакуум"],
    theory: "<p><b>Шугаман траверс</b> (ASTM C457, А арга): T<sub>t</sub> — нийт траверсын урт, T<sub>a</sub> — агаарын хөвчийн нийлбэр, N — хөвчийн тоо, T<sub>p</sub> — зуурмаг. <b>A = T<sub>a</sub>/T<sub>t</sub></b>; дундаж хөвч l̄ = T<sub>a</sub>/N; хувийн гадарга <b>α = 4/l̄</b> (мм⁻¹); n = N/T<sub>t</sub>; p = T<sub>p</sub>/T<sub>t</sub>.</p>" +
      "<p><b>Пауэрсийн зайн коэффициент</b> — зуурмагийн аль ч цэгээс хамгийн ойрын бөмбөлгийн ирмэг хүртэлх зай: p/A ≤ 4.342 бол L̄ = p/(α·A); эс бөгөөс <b>L̄ = (3/α)[1.4(1 + p/A)<sup>1/3</sup> − 1]</b>. ACI 201.2R: L̄ ≤ 0.20 мм, α ≥ 24 мм⁻¹; 19 мм-ийн дүүргэгчтэй хүчтэй хөлдөлтийн нөхцөлд A ≈ 6 % (ACI 318, F2–F3).</p>" +
      "<p><b>Механизм.</b> Капилляр дахь ус хөлдөхөд эзэлхүүн 9 % тэлж, хөлдөөгүй усыг шахна; гидравлик даралт урсах замын уртын квадраттай өсдөг тул ус ойрын бөмбөлөг (хоосон «нөөц сав») хүртэл богино замтай байх ёстой — үүнийг L̄ тодорхойлно. Агаар оруулагч (давирхай, синтетик ПАБ) 10–100 мкм-ийн жигд жижиг бөмбөлөг үүсгэнэ; баригдсан агаар (1–3 мм) тэсвэрт бараг нөлөөлөхгүй.</p>" +
      "<p><b>MIP.</b> Washburn: d = −4γcosθ/P = 1.247/P (мкм, P — МПа). Капилляр сүвэрхэг (Пауэрс): φ<sub>c</sub> = (w/c − 0.36α<sub>h</sub>)/(w/c + 0.32); w/c өсөхөд критик диаметр d<sub>c</sub> томорч, нэвчилт огцом ихэснэ.</p>" +
      "<p><b>Симуляц.</b> Зүсэлт = дүүргэгчийн ширхэг (санамсаргүй дараалсан байршуулалт) + зуурмаг дахь бөмбөлгийн 2D Булийн загвар (бөмбөрцгийн огтлол: тойргийн диаметр d = D√(1 − u²)); траверс нь шугамын тойрогтой огтлолцлыг яг тоолдог тул A, α, L̄ стереологийн хуулиар бодит үнэлгээ болно.</p>",
    safety: "Мөнгөн ус хортой: порозиметрийг татах шүүгээ/битүү системд ажиллуулж, асгарсан Hg-ийг тусгай иж бүрдлээр цуглуулна; хаягдлыг аюултай хог хаягдлаар тушаана. Зүсэлт өнгөлөхөд нүдний шил, усан хөргөлттэй хөрөө ашиглана.",
    steps: ["Агаар оруулагчийн тун, w/c-ийг сонгож зүсэлт бэлтгэнэ («Шинэ дээж»).", "Микроскопоор траверсын шугамыг дагуулж хөвчүүдийг тоолно («Траверс эхлүүлэх»).", "23 шугамыг (2300 мм) дуусгаж A, α, p-г тооцно («Үлдсэнийг автоматаар»).", "Пауэрсийн L̄-г тооцож 0.20 мм-тэй харьцуулна.", "Мөнгөн усны порозиметрээр сүвний тархалт, критик диаметрийг тодорхойлно.", "Агаар оруулагчгүй ба оруулагчтай хольцыг харьцуулж хөлдөлтийн тэсвэрийг дүгнэнэ."],
    params: [
      { k: "aea", n: "Агаар оруулагч (цементийн массын %)", min: 0, max: 0.1, step: 0.005, v: 0.04, fmt: (v) => v.toFixed(3) + " %" },
      { k: "wc", n: "Ус/цементийн харьцаа w/c", min: 0.35, max: 0.65, step: 0.01, v: 0.45, fmt: (v) => v.toFixed(2) },
      { k: "spd", n: "Траверсын хурд", opts: [["2", "2 мм/с — хөвч бүрийг ажиглах"], ["12", "12 мм/с"], ["80", "80 мм/с — хурдан"]], v: "12" },
      { k: "ctr", n: "Контраст сайжруулалт (бэх + BaSO₄)", bool: true, v: false },
      { k: "ch", n: "График", opts: [["conv", "L̄ — траверсын урт (нийлэлт)"], ["hist", "Хөвчийн уртын тархалт"], ["mip", "MIP — сүвний хэмжээ"]], v: "conv" },
    ],
    actions: [{ k: "new", n: "Шинэ дээж", icon: "shuffle" }, { k: "trav", n: "Траверс эхлүүлэх", icon: "play", pri: true }, { k: "fin", n: "Үлдсэнийг автоматаар", icon: "zap" }, { k: "mip", n: "MIP шинжилгээ", icon: "drop" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Траверсын урт T_t, мм", y: "Зайн коэффициент L̄, мм", series: [{ n: "L̄ (Powers)", c: "#0891b2" }] },
    cols: ["AEA, %", "w/c", "T_t, мм", "N", "A, %", "α, мм⁻¹", "p, %", "L̄, мм", "Дүгнэлт"],
    view: { pos: [0.2, 6.9, 15.4], target: [0.1, 1.7, -0.5] },
    reset() { dirtyP = true; X.clearRows(); X.result(null); nSpec = 0; genSpecimen(); resetTrav(); mip = { st: 0, t: 0, pts: [], P: 0 }; chartSetup(); drawMon(); },
    onParam(k) {
      if (k === "ch") { chartSetup(); return; }
      if (k === "ctr") { ovDirty = true; return; }
      if (k === "spd") return;
      dirtyP = true; genSpecimen(); resetTrav(); mip = { st: 0, t: 0, pts: [], P: 0 }; X.result(null); chartSetup(); X.step(0);
    },
    onAction(k) {
      dirtyP = true;
      if (k === "trav") { if (done) { X.note("Траверс дууссан — «Шинэ дээж» эсвэл параметрийг өөрчил"); return; } run = !run; X.act("trav", { on: run, n: run ? "Зогсоох" : "Траверс эхлүүлэх", icon: run ? "pause" : "play" }); if (run) X.step(1); }
      else if (k === "fin") { if (done) return; advance((NLINE - line) * SW - xp + 1e-6); chartSetup(); }
      else if (k === "mip") mipStart();
      else if (k === "new") { nSpec++; genSpecimen(); resetTrav(); X.result(null); chartSetup(); X.step(0); }
      else if (k === "rec") { const s = stats(); if (!(Tt > 0)) { X.note("Траверс эхлээгүй байна"); return; } X.row([fx(+p.aea, 3), fx(+p.wc, 2), fx(Tt), fx(Nc), fx(s.A, 2), fx(s.al, 1), fx(s.p, 1), fx(s.L, 3), done ? verdict(s) : "явцын"]); }
    },
    tick(dt) {
      if (run && !done) advance(+p.spd * dt);
      lapRot.rotation.y += dt * 2.5;
      if (flash > 0) { flash -= dt; if (flash <= 0) { keyM[0].emissiveIntensity = 0; ovDirty = true; } }
      if (mip.st === 2 && !mip.shown) { mip.shown = true; dirtyP = true; }
      mipTick(dt);
      // ширээний байрлал: одоогийн цэг объективийн доор
      const yL = LDY * (Math.min(line, NLINE - 1) + 1), sx = -(xp - SW / 2) / 100, sz = -(yL - SH / 2) / 100;
      slab.position.set(sx, STY, sz); carr.position.set(sx * 0.5, STY - 0.06, sz); mark.position.set(0, STY + 0.25 + 0.012, 0);
      const hgL = mip.st ? 1.15 * (1 - clamp((mip.pts.length ? mip.pts[mip.pts.length - 1][1] : 0) / 0.3, 0, 0.85)) : 1.15; hg.scale.y = Math.max(0.05, hgL);
      if (ovDirty && !ov.el.hidden) { ovDirty = false; drawEye(); }
      I._mt = (I._mt || 0) + dt; if (I._mt > 0.25 && (run || mip.st === 1 || dirtyP)) { I._mt = 0; dirtyP = false; drawMon(); const s = stats(); keyScr.set([`N ${Nc}  A ${isFinite(s.A) ? s.A.toFixed(2) : "—"} %`]); pscr.set(mip.st ? [`P ${mip.P < 1 ? (mip.P * 1000).toFixed(1) + " кПа" : mip.P.toFixed(1) + " МПа"}`, `d ${(1.247 / Math.max(1e-6, mip.P)).toPrecision(3)} мкм`] : ["P 0.000 МПа", "бэлэн"]); if (chartM() === "hist") chartSetup(); }
      const s = stats(); setL(lbBig, isFinite(s.L) ? `A ${s.A.toFixed(2)} % · α ${s.al.toFixed(1)} мм⁻¹ · L ${s.L.toFixed(3)} мм` : "Траверс хүлээж байна");
    },
    read() {
      const s = stats();
      return [["Шугам · байрлал", `${Math.min(line + 1, NLINE)}/${NLINE} · ${xp.toFixed(1)} мм`], ["T_t (траверс)", Tt.toFixed(1), "мм"], ["Хөвч N · n", `${Nc} · ${isFinite(s.nL) ? s.nL.toFixed(3) : "—"}/мм`], ["Агаар A", isFinite(s.A) ? s.A.toFixed(2) : "—", "%"],
        ["Дундаж хөвч l̄", isFinite(s.lb) ? (s.lb * 1000).toFixed(0) : "—", "мкм"], ["Хувийн гадарга α", isFinite(s.al) ? s.al.toFixed(1) : "—", "мм⁻¹"], ["Зуурмаг p", isFinite(s.p) ? s.p.toFixed(1) : "—", "%"], ["L̄ (Powers)", isFinite(s.L) ? s.L.toFixed(3) : "—", "мм"],
        ["Загвар: A · α · L̄", VM ? `${VM.A.toFixed(1)} % · ${VM.alpha.toFixed(0)} · ${VM.Lbar.toFixed(2)} мм` : "—"], ["MIP", mip.st === 1 ? `P = ${mip.P.toPrecision(3)} МПа` : mip.st === 2 ? `V = ${mip.pts[mip.pts.length - 1][1].toFixed(3)} мл/г` : "—"]];
    },
    busy: () => run || mip.st === 1,
    snap: () => ({ n: nSpec, j: line, x: +xp.toFixed(2), run }),
    load(s) { if (!s) return; dirtyP = true; if (s.n != null && s.n !== nSpec) { nSpec = +s.n || 0; genSpecimen(); resetTrav(); } const tgt = clamp(+s.j || 0, 0, NLINE - 1) * SW + clamp(+s.x || 0, 0, SW), cur2 = line * SW + xp; if (tgt > cur2 + 0.01) advance(tgt - cur2); run = !!s.run && !done; X.act("trav", { on: run, n: run ? "Зогсоох" : "Траверс эхлүүлэх", icon: run ? "pause" : "play" }); },
  };
  return I;
};

/* ======================= plant — цементийн үйлдвэрийн технологийн схем (макет) ======================= */
const COAL = { tt: { n: "Таван толгойн чулуун нүүрс (Q = 25.1 ГЖ/т)", Q: 25.1, ef: 0.0946, dT: 0 }, bg: { n: "Багануурын хүрэн нүүрс (Q = 14.7 ГЖ/т)", Q: 14.7, ef: 0.101, dT: -25 } };
const SCM = { fa: { n: "Нисдэг үнс (ДЦС, F анги)", sh: "V", e: -0.15 }, sl: { n: "Домнын шаар (GGBFS)", sh: "S", e: 0.25 } };
const KL_M = 60, KD_M = 4.2, MEAL_K = 1.55, GRID_EF = 1.15; // зуух Ø4.2×60 м; түүхий гурил/клинкер; цахилгааны сүлжээний CO₂, кг/кВт·ц
function plantModel(F, N, coal, ck, sk, s) {
  const C = COAL[ck] || COAL.tt, S = SCM[sk] || SCM.fa, Pcl = F / MEAL_K;
  const load = Pcl / 165, gasL = 0.70 * (1 + 0.6 * Math.max(0, load - 1.1)), shell = 0.2 / Math.max(0.4, load);
  const qReq = 1.75 + gasL + 0.45 + shell + 0.12, Qreq = Pcl * qReq, Qin = coal * C.Q, ratio = Qin / Math.max(1, Qreq);
  const tau = 1.77 * KL_M * Math.sqrt(35) / (2.0 * (KD_M - 0.4) * N); // Салливан, мин (налуу 2°, нурах өнцөг 35°)
  const fill = (Pcl * 1.25 * tau / 60 / 1.4) / (Math.PI * 1.9 * 1.9 * KL_M) * 100;
  const Tbz = clamp(1450 + 800 * (ratio - 1) - 35 * (N - 3.6) + C.dT, 1100, 1700), tbz = 0.28 * tau;
  const k = 0.36 * Math.exp(-36085 * (1 / (Tbz + 273) - 1 / 1723)), fc = clamp(9 * Math.exp(-k * tbz) + (fill > 15 ? (fill - 15) * 0.15 : 0), 0.05, 9);
  const q = Qin / Math.max(1, Pcl), kf = clamp(0.95 - s / 100, 0.4, 0.95), Pcem = Pcl / kf;
  const eCl = 2.9 + 24.8 + 2 + 22 * (q / 3.22) + 30 * (coal / Math.max(1, Pcl)), eMill = 38 + S.e * s, E = kf * eCl + eMill + 2;
  const co2Cal = 0.525, co2Fuel = q * C.ef, co2El = E * GRID_EF / 1000, co2 = kf * (co2Cal + co2Fuel) + co2El;
  const rel28 = sk === "sl" ? 1 - 0.12 * s / 100 : 1 - 0.65 * s / 100, rel2 = sk === "sl" ? 1 - 1.2 * s / 100 : 1 - 1.1 * s / 100;
  const base28 = 54 - 3 * Math.max(0, fc - 1.5) - 0.02 * Math.max(0, Tbz - 1520), f28 = base28 * rel28, f2 = 26 * Math.max(0.2, rel2) * (1 - 0.05 * Math.max(0, fc - 1.5));
  const cls = f28 >= 52.5 ? (f2 >= 30 ? "52.5R" : f2 >= 20 ? "52.5N" : "42.5N") : f28 >= 42.5 ? (f2 >= 20 ? "42.5R" : f2 >= 10 ? "42.5N" : "32.5R") : f28 >= 32.5 ? (f2 >= 10 ? "32.5R" : "32.5N") : "—";
  const typ = s <= 5 ? "CEM I" : s <= 20 ? `CEM II/A-${S.sh}` : s <= 35 ? `CEM II/B-${S.sh}` : sk === "sl" ? "CEM III/A" : "CEM IV/B (V)";
  const Texh = 320 + 200 * (q / 3.22 - 1), shellMax = 300 + 0.6 * Math.max(0, Tbz - 1450) + (Tbz > 1530 ? (Tbz - 1530) * 2.5 : 0);
  return { Pcl, Pcem, qReq, Qreq, Qin, ratio, tau, fill, Tbz, tbz, fc, q, kf, E, eCl, eMill, co2, co2Cal, co2Fuel, co2El, f28, f2, cls, typ, Texh, shellMax, gasL, shell, coalSp: coal / Math.max(1, Pcl) * 1000 };
}
const fcAt = (T, tbz) => 9 * Math.exp(-0.36 * Math.exp(-36085 * (1 / (T + 273) - 1 / 1723)) * tbz);
const kilnProf = (u, Tbz) => [850 + 230 * u + (Tbz - 850 - 230 * 0.86) * Math.exp(-(((u - 0.86) / 0.3) ** 2)), 1100 + 300 * u + (Tbz + 500 - 1100 - 300 * 0.9) * Math.exp(-(((u - 0.9) / 0.2) ** 2))];

const PLANT = (X) => {
  const p = X.p, ZK = -0.4;
  const steel = X.mat("#94a3b8", { m: 0.6, r: 0.35 }), dark = X.mat("#475569", { m: 0.5, r: 0.4 }), conc = X.mat("#d6d3d1", { r: 0.8 }), blue = X.mat("#1d4ed8", { m: 0.3, r: 0.45 }), belt = X.mat("#1f2937", { r: 0.8 });
  const tubeTo = (a, b, r, m) => { const t = X.cyl(r, r, 1, m, { seg: 10 }); X.g.add(t); return seg(t, a[0], a[1], a[2], b[0], b[1], b[2]); };
  /* 1. карьер, бутлуур */
  [[2.0, 1.7], [1.5, 1.25], [1.0, 0.8]].forEach(([w, d], i) => X.add(X.box(w, 0.36, d, X.mat(i % 2 ? "#e7e5e4" : "#d6d3d1", { r: 0.95, flat: true })), -7.0 + i * 0.12, i * 0.36, -1.6));
  const truck = new T.Group(); X.add(truck, -6.2, 0, -0.55); truck.add(X.box(0.5, 0.2, 0.28, "#eab308")); const tb2 = X.box(0.18, 0.2, 0.26, "#1f2937"); tb2.position.set(0.3, 0, 0); truck.add(tb2);
  [[-0.15, 0.14], [0.15, 0.14], [-0.15, -0.14], [0.15, -0.14]].forEach(([x, z]) => { const w = X.cyl(0.06, 0.06, 0.05, "#111827"); w.rotation.x = Math.PI / 2; w.position.set(x, 0.0, z - 0.025); truck.add(w); });
  X.add(X.box(0.7, 0.55, 0.6, dark), -6.7, 0, 0.8); const ch = X.cyl(0.42, 0.18, 0.4, X.mat("#d97706", { m: 0.3 }), { seg: 4 }); ch.rotation.y = Math.PI / 4; X.add(ch, -6.7, 0.55, 0.8);
  const bl1 = tubeTo([-6.4, 0.45, 0.75], [-5.1, 1.25, 0.6], 0.07, belt);
  X.add(X.box(0.06, 0.45, 0.06, steel), -6.35, 0, 0.75); X.add(X.box(0.06, 1.2, 0.06, steel), -5.2, 0, 0.6);
  X.tag(ch, "Шохойн чулууны бутлуур (алхат/булт) — 0–80 мм"); X.tag(bl1, "Туузан дамжуулга");
  /* 2. түүхий эдийн босоо тээрэм (VRM) ба гомогенжүүлэх силос */
  const vrm = X.add(X.cyl(0.5, 0.55, 1.1, X.mat("#2563eb", { m: 0.35, r: 0.4 })), -4.6, 0, 0.6); X.add(X.cyl(0.3, 0.5, 0.4, X.mat("#2563eb", { m: 0.35, r: 0.4 })), -4.6, 1.1, 0.6);
  X.add(X.cyl(0.28, 0.28, 0.42, X.mat("#1e40af", { m: 0.35 })), -4.6, 1.5, 0.6); X.add(X.box(0.6, 0.35, 0.5, dark), -4.0, 0, 0.6);
  tubeTo([-4.6, 1.92, 0.6], [-4.6, 3.35, 0.6], 0.08, steel); tubeTo([-4.6, 3.35, 0.6], [-4.5, 3.35, -1.7], 0.08, steel);
  const silo = X.add(X.cyl(0.62, 0.62, 3.0, conc), -4.5, 0, -1.7); X.add(X.cyl(0.15, 0.64, 0.3, conc), -4.5, 3.0, -1.7);
  X.tag(vrm, "Босоо булт тээрэм (VRM) — түүхий эдийг 90 мкм-т 12–15 % үлдэгдэлтэй нунтаглаж, халаагчийн хийгээр хатаана"); X.tag(silo, "Түүхий гурилын гомогенжүүлэх силос");
  const elev = X.add(X.box(0.18, 5.0, 0.18, X.mat("#ca8a04", { m: 0.3 })), -3.25, 0, -0.95); tubeTo([-4.0, 0.25, -1.5], [-3.25, 0.25, -0.95], 0.06, steel); tubeTo([-3.25, 4.95, -0.95], [-2.65, 4.95, -0.5], 0.07, steel);
  X.tag(elev, "Ковштой элеватор — гурилыг халаагчийн оройд өргөнө");
  /* 3. циклон халаагч цамхаг (5 шат) + кальцинатор */
  const TX = -2.25, TZ = -0.45;
  [[-0.7, -0.6], [0.7, -0.6], [-0.7, 0.6], [0.7, 0.6]].forEach(([dx, dz]) => X.add(X.box(0.07, 5.2, 0.07, steel), TX + dx, 0, TZ + dz));
  [1.35, 2.35, 3.35, 4.35].forEach((y) => X.add(X.box(1.5, 0.04, 1.3, X.mat("#64748b", { m: 0.4, op: 0.85 })), TX, y, TZ));
  const cyY = [4.6, 3.9, 3.2, 2.5, 1.8], cyc = [];
  cyY.forEach((y, i) => { const x = TX + (i % 2 ? 0.33 : -0.33); const b = X.cyl(0.26, 0.26, 0.3, X.mat("#e2e8f0", { m: 0.3, r: 0.45 }), { seg: 20 }); X.add(b, x, y, TZ); const cn = X.cyl(0.26, 0.06, 0.42, X.mat("#e2e8f0", { m: 0.3, r: 0.45 }), { seg: 20 }); cn.rotation.x = Math.PI; X.add(cn, x, y, TZ); cyc.push(b);
    if (i < 4) tubeTo([x, y + 0.3, TZ], [TX + (i % 2 ? -0.33 : 0.33), cyY[i + 1] + 0.32, TZ], 0.06, X.mat("#cbd5e1", { m: 0.3 })); });
  const calc = X.add(X.cyl(0.17, 0.17, 2.0, X.mat("#f1f5f9", { m: 0.3, r: 0.45 })), TX + 0.62, 1.05, TZ - 0.2); X.tag(calc, "Кальцинатор — түлшний ≈60 %-ийг энд шатааж CaCO₃-ийг 90–95 % задлана (≈880 °C)");
  X.tag(cyc[0], "5 шатлалт циклон халаагч — дээрээс доош: гурил 320→850 °C, хий 1100→330 °C (эсрэг урсгал)");
  X.add(X.box(0.5, 0.4, 0.4, dark), TX, 5.15, TZ); tubeTo([TX + 0.25, 5.35, TZ], [-0.75, 5.35, -2.3], 0.09, steel);
  const stack = X.add(X.cyl(0.15, 0.2, 5.6, X.mat("#a8a29e", { r: 0.7 })), -0.75, 0, -2.3); X.tag(stack, "Яндан — шүүлтүүрийн (уутан) дараах утаа");
  X.add(X.box(0.6, 0.95, 0.9, X.mat("#57534e", { m: 0.3 })), -1.65, 0.0, ZK); // зуухны орох камер
  /* 4. эргэдэг зуух (урд талаас зүсэлттэй) */
  const A = new T.Vector3(-1.45, 1.05, ZK), B = new T.Vector3(4.05, 0.85, ZK), KLn = A.distanceTo(B), KR = 0.3, ang = Math.atan2(B.y - A.y, B.x - A.x);
  const kg = new T.Group(); kg.position.copy(A); kg.rotation.z = ang; X.g.add(kg);
  const NSEG = 10, th0 = 0.35, thL = TAU - 1.75, shellM = [], linM = [];
  for (let i = 0; i < NSEG; i++) {
    const sm = own(X, "#3f3f46", { m: 0.5, r: 0.45, side2: true }), lm = own(X, "#7c4a32", { r: 0.95, e: "#000000", ei: 1 }); lm.side = T.BackSide; shellM.push(sm); linM.push(lm);
    const gS = new T.CylinderGeometry(KR, KR, KLn / NSEG + 0.002, 26, 1, true, th0, thL); gS.rotateZ(-Math.PI / 2); gS.translate((i + 0.5) * KLn / NSEG, 0, 0); kg.add(new T.Mesh(gS, sm));
    const gL = new T.CylinderGeometry(KR - 0.045, KR - 0.045, KLn / NSEG + 0.002, 26, 1, true, th0, thL); gL.rotateZ(-Math.PI / 2); gL.translate((i + 0.5) * KLn / NSEG, 0, 0); kg.add(new T.Mesh(gL, lm));
  }
  const rot = new T.Group(); kg.add(rot); // эргэх хэсэг: дугуй, шүдтэй цагираг, тэмдэг
  [0.85, 2.75, 4.65].forEach((x) => { const tr = new T.Mesh(new T.TorusGeometry(KR + 0.04, 0.045, 8, 36), steel); tr.rotation.y = Math.PI / 2; tr.position.x = x; rot.add(tr);
    for (let k = 0; k < 4; k++) { const m2 = X.box(0.1, 0.03, 0.03, "#f59e0b"); m2.position.set(x, Math.cos(k * TAU / 4) * (KR + 0.09), Math.sin(k * TAU / 4) * (KR + 0.09)); rot.add(m2); } });
  const gear = new T.Mesh(new T.CylinderGeometry(KR + 0.12, KR + 0.12, 0.07, 24).rotateZ(Math.PI / 2), X.mat("#57534e", { m: 0.6, r: 0.4, flat: true })); gear.position.x = 3.6; rot.add(gear);
  const kAxisY = (x) => A.y + (B.y - A.y) * (x - A.x) / (B.x - A.x);
  [0.85, 2.75, 4.65].forEach((xl) => { const xw = A.x + xl * Math.cos(ang), yb = kAxisY(xw) - KR - 0.09; X.add(X.box(0.32, yb, 0.62, conc), xw, 0, ZK); [-0.2, 0.2].forEach((dz) => { const rl = X.cyl(0.06, 0.06, 0.1, steel); rl.rotation.z = Math.PI / 2; X.add(rl, xw - 0.05, yb - 0.02, ZK + dz); }); });
  X.add(X.box(0.4, 0.35, 0.35, X.mat("#0f766e", { m: 0.4 })), A.x + 3.6, 0, ZK + 0.75); // хөтлөгч мотор
  // доторх материалын давхарга (бөөмс) ба дөл
  const flameM = new T.MeshBasicMaterial({ color: X.col("#ffb347"), transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const flame = new T.Mesh(new T.ConeGeometry(0.13, 1, 16, 1, true).rotateZ(Math.PI / 2).translate(-0.5, 0, 0), flameM); flame.position.set(KLn - 0.02, 0.02, 0); kg.add(flame);
  const fcore = new T.Mesh(new T.ConeGeometry(0.06, 1, 12, 1, true).rotateZ(Math.PI / 2).translate(-0.5, 0, 0), new T.MeshBasicMaterial({ color: X.col("#fff3c4"), transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); fcore.position.copy(flame.position); kg.add(fcore);
  X.tag(kg, "Эргэдэг зуух Ø4.2×60 м, налуу 3.5 %, 2–4.5 об/мин — шаталтын бүс 1450 °C (зүсэлтээр дотор талыг харуулав)");
  // зуухны толгой, шатаагч
  const hood = X.add(X.box(0.5, 1.35, 0.95, X.mat("#57534e", { m: 0.35 })), B.x + 0.22, 0.0, ZK);
  const peepM = own(X, "#000000", { e: "#ff9a2e", ei: 1.4 }); X.add(X.box(0.18, 0.18, 0.02, peepM), B.x + 0.22, 0.85, ZK + 0.48);
  tubeTo([B.x + 1.25, B.y + 0.02, ZK], [B.x - 0.05, B.y + 0.02, ZK], 0.045, X.mat("#e5e7eb", { m: 0.8 })); X.add(X.box(0.06, B.y, 0.06, steel), B.x + 1.2, 0, ZK);
  X.tag(hood, "Зуухны толгой ба олон сувагт нүүрсний шатаагч (анхдагч агаар 8–10 %)");
  /* 5. клинкер хөргөгч (сараалжин) */
  const coolG = X.add(X.box(1.5, 0.62, 0.95, X.mat("#64748b", { m: 0.4, r: 0.4 })), B.x + 1.2, 0, ZK);
  const winCv = document.createElement("canvas"); winCv.width = 128; winCv.height = 16; const winCtx = winCv.getContext("2d"), winTex = ctex(winCv);
  const win = new T.Mesh(new T.PlaneGeometry(1.3, 0.2), new T.MeshBasicMaterial({ map: winTex, toneMapped: false })); win.position.set(B.x + 1.2, 0.44, ZK + 0.477); X.g.add(win);
  const fans = [0, 1, 2].map((i) => { const f = new T.Group(); X.add(f, B.x + 0.7 + i * 0.5, 0.18, ZK + 0.55); const hub = X.cyl(0.13, 0.13, 0.06, dark); hub.rotation.x = Math.PI / 2; f.add(hub); const bl = X.box(0.22, 0.035, 0.02, "#e2e8f0"); bl.geometry.translate(0, -0.017, 0); bl.position.z = 0.04; f.add(bl); const bl2 = bl.clone(); bl2.rotation.z = Math.PI / 2; f.add(bl2); return f; });
  X.tag(coolG, "Сараалжин хөргөгч — клинкерийг 1400 → 100 °C; халсан агаар (≈1000 °C) зуух, кальцинаторт буцна");
  /* 6. цементийн тээрэм, нэмэлтийн бункер, силос */
  const mill = new T.Group(); X.add(mill, 6.35, 0.56, 1.35);
  const mBody = X.cyl(0.38, 0.38, 1.5, X.mat("#16a34a", { m: 0.35, r: 0.4 }), { seg: 24 }); mBody.rotation.z = Math.PI / 2; mBody.position.x = 0.75; mill.add(mBody);
  const mStr = X.box(1.5, 0.04, 0.05, "#facc15"); mStr.position.set(0, 0.37, 0); mill.add(mStr);
  [-0.85, 0.85].forEach((x) => X.add(X.box(0.22, 0.4, 0.5, conc), 6.35 + x, 0, 1.35)); X.add(X.box(0.4, 0.4, 0.45, X.mat("#0f766e", { m: 0.4 })), 7.35, 0, 1.35);
  X.add(X.cyl(0.3, 0.1, 0.45, X.mat("#a8a29e"), { seg: 4 }), 5.3, 1.05, 2.2); X.add(X.box(0.05, 1.05, 0.05, steel), 5.3, 0, 2.2);
  X.add(X.cyl(0.3, 0.1, 0.45, X.mat("#57534e"), { seg: 4 }), 5.95, 1.05, 2.45); X.add(X.box(0.05, 1.05, 0.05, steel), 5.95, 0, 2.45);
  tubeTo([B.x + 1.9, 0.5, ZK], [5.55, 1.0, 1.3], 0.06, belt); tubeTo([7.15, 0.56, 1.35], [7.15, 3.2, -1.5], 0.06, steel);
  const csilo = X.add(X.cyl(0.55, 0.55, 3.0, conc), 7.15, 0, -1.5); X.add(X.cyl(0.12, 0.57, 0.3, conc), 7.15, 3.0, -1.5);
  X.tag(mill, "Бөмбөлөгт тээрэм — клинкер + гипс 5 % + нэмэлт (үнс/шаар) → цемент 3500–4500 см²/г"); X.tag(csilo, "Цементийн силос");
  /* шошго */
  X.label("Карьер", [-7.35, 1.3, -1.4]); X.label("Түүхий тээрэм", [-4.6, 2.5, 0.6]); X.label("Циклон халаагч", [TX, 5.75, TZ]);
  X.label("Эргэдэг зуух", [1.3, 1.7, ZK]); X.label("Хөргөгч", [B.x + 1.2, 0.95, ZK + 0.3]); X.label("Цементийн тээрэм", [6.35, 1.25, 1.35]); X.label("Силос", [7.15, 3.6, -1.5]);
  const lbBig = X.label("", [1.3, 2.45, ZK], { cls: "big" }), lbT = X.label("", [TX - 0.9, 3.0, TZ + 0.7], { cls: "hot" });
  /* ---- материалын урсгал: замын цэгүүд [x, y, z, төрөл] (0 шохойн чулуу, 1 гурил, 2 халуун гурил, 3 зуух, 4 клинкер, 5 цемент) ---- */
  kg.updateMatrixWorld(true);
  const kw = (xl, yl) => new T.Vector3(xl, yl, 0.08).applyMatrix4(kg.matrixWorld);
  const k0 = kw(0.15, -KR + 0.1), k1 = kw(KLn - 0.1, -KR + 0.1);
  const PATH = [[-7.05, 1.15, -1.55, 0], [-6.7, 1.0, 0.8, 0], [-6.42, 0.58, 0.75, 0], [-5.1, 1.36, 0.6, 0], [-4.6, 1.98, 0.6, 1], [-4.6, 3.45, 0.6, 1], [-4.5, 3.45, -1.7, 1], [-4.5, 0.32, -1.1, 1], [-3.25, 0.32, -0.95, 1], [-3.25, 5.05, -0.78, 1], [-2.6, 5.05, -0.3, 2],
    [TX - 0.33, 4.45, TZ + 0.3, 2], [TX + 0.33, 3.75, TZ + 0.3, 2], [TX - 0.33, 3.05, TZ + 0.3, 2], [TX + 0.33, 2.35, TZ + 0.3, 2], [TX - 0.33, 1.65, TZ + 0.3, 2], [k0.x, k0.y, k0.z, 3], [k1.x, k1.y, k1.z, 3],
    [B.x + 0.5, 0.56, ZK + 0.3, 4], [B.x + 1.9, 0.56, ZK + 0.3, 4], [5.55, 1.08, 1.3, 4], [7.1, 0.98, 1.35, 5], [7.15, 3.3, -1.5, 5]];
  const SPF = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.9, 0.22, 0.6, 0.7, 1, 1, 1]; // сегментийн хурдны коэффициент (зууханд удаан — хадгалагдах хугацаа)
  const NS = PATH.length - 1, cum = new Float64Array(NS + 1); for (let i = 0; i < NS; i++) cum[i + 1] = cum[i] + Math.hypot(PATH[i + 1][0] - PATH[i][0], PATH[i + 1][1] - PATH[i][1], PATH[i + 1][2] - PATH[i][2]);
  const NPRT = 110, prt = new T.InstancedMesh(new T.BoxGeometry(0.085, 0.085, 0.085), new T.MeshStandardMaterial({ roughness: 0.6, emissive: X.col("#000000") }), NPRT); X.g.add(prt);
  const PCOL = ["#f5f5f4", "#e8d5a8", "#fb923c", "#f97316", "#7c2d12", "#cbd5e1"].map((h) => new T.Color(h).convertSRGBToLinear());
  const ps = new Float64Array(NPRT), pseg = new Int16Array(NPRT).fill(-1); for (let i = 0; i < NPRT; i++) ps[i] = cum[NS] * i / NPRT;
  for (let i = 0; i < NPRT; i++) prt.setColorAt(i, PCOL[0]);
  function placeParts(dt, v) {
    let colDirty = false;
    for (let i = 0; i < NPRT; i++) {
      let s2 = ps[i], k = 0; while (k < NS - 1 && s2 > cum[k + 1]) k++;
      s2 += v * SPF[k] * dt; if (s2 >= cum[NS]) s2 -= cum[NS]; ps[i] = s2; k = 0; while (k < NS - 1 && s2 > cum[k + 1]) k++;
      const f = (s2 - cum[k]) / Math.max(1e-9, cum[k + 1] - cum[k]), a = PATH[k], b = PATH[k + 1];
      setInstE(prt, i, lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f), 1, 1, 1, i * 0.7, i * 1.3, 0);
      if (pseg[i] !== k) { pseg[i] = k; prt.setColorAt(i, PCOL[a[3]]); colDirty = true; }
    }
    prt.instanceMatrix.needsUpdate = true; if (colDirty && prt.instanceColor) prt.instanceColor.needsUpdate = true;
  }
  /* ---- процесс: зорилтот утга руу инерцтэй ойртоно ---- */
  let run = false, M = null, st = null, samples = [], lastKey = "", winKey = "", chT = 0;
  const target = () => plantModel(+p.feed, +p.rpm, +p.coal, p.ct, p.scm, +p.sub);
  function chartSetup() {
    const c = p.ch, m = st || target();
    if (c === "heat") { X.chartCfg({ x: "Дулааны баланс, ГЖ/т клинкер", y: "ГЖ/т", lines: [] }); X.bars([["Онолын (CaCO₃)", 1.75, "#2563eb"], ["Яндангийн хий", +m.gasL.toFixed(2), "#f59e0b"], ["Хөргөгч", 0.45, "#0891b2"], ["Бүрхүүл", +m.shell.toFixed(2), "#e11d48"], ["Бусад", 0.12, "#94a3b8"], ["Илүүдэл", +Math.max(0, m.q - m.qReq).toFixed(2), "#7c2d12"]]); return; }
    if (c === "co2") { X.chartCfg({ x: "CO₂, т / т цемент", y: "т CO₂/т", lines: [{ y: 0.6, n: "0.6 т/т — бага нүүрстөрөгчийн зорилт", c: "#16a34a" }] }); X.bars([["Кальцинаци", +(m.kf * m.co2Cal).toFixed(3), "#78716c"], ["Түлш", +(m.kf * m.co2Fuel).toFixed(3), "#ea580c"], ["Цахилгаан", +m.co2El.toFixed(3), "#2563eb"], ["Нийт", +m.co2.toFixed(3), "#0f172a"]]); return; }
    X.bars([]);
    if (c === "fcao") { X.chartCfg({ x: "Шаталтын бүсийн температур, °C", y: "Чөлөөт CaO, %", type: "both", series: [{ n: `Загвар (τ_шат = ${m.tbz.toFixed(1)} мин)`, c: "#94a3b8" }, { n: "Лабораторийн дээж", c: "#e11d48" }], lines: [{ y: 1.5, n: "f-CaO ≤ 1.5 %", c: "#16a34a" }, { x: m.Tbz, n: "одоо", c: "#0f172a" }], xr: [1300, 1560], yr: [0, 6] });
      const pts = []; for (let T2 = 1300; T2 <= 1560; T2 += 20) pts.push([T2, +Math.min(9, fcAt(T2, m.tbz)).toFixed(3)]); X.plotSet(0, pts); X.plotSet(1, samples.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0])); return; }
    X.chartCfg({ x: "Зуухны урт (оролтоос), м", y: "Температур, °C", type: "line", series: [{ n: "Материал", c: "#ea580c" }, { n: "Хий", c: "#2563eb" }], lines: [{ y: 1450, n: "1450 °C — C₃S", c: "#e11d48" }, { y: 1280, n: "≈1280 °C хайлмал", c: "#a16207" }], xr: [0, 60], yr: [600, 2100] });
    const a = [], b = []; for (let i = 0; i <= 30; i++) { const u = i / 30, [tm, tg] = kilnProf(u, m.Tbz); a.push([+(u * 60).toFixed(1), +tm.toFixed(0)]); b.push([+(u * 60).toFixed(1), +tg.toFixed(0)]); } X.plotSet(0, a); X.plotSet(1, b);
  }
  function visuals(dt, t) {
    const m = st; if (!m) return;
    const key = `${Math.round(m.Tbz / 5)}|${p.scan ? 1 : 0}`;
    if (key !== lastKey) { lastKey = key;
      for (let i = 0; i < NSEG; i++) { const u = (i + 0.5) / NSEG, [tm] = kilnProf(u, m.Tbz); setCol(linM[i], "emissive", glowHex(tm + 60)); linM[i].emissiveIntensity = glowI(tm + 60) * 0.9;
        const ts = 170 + 0.17 * Math.max(0, tm - 850) + (m.Tbz > 1530 && u > 0.7 ? (m.Tbz - 1530) * 2 : 0); setCol(shellM[i], "color", p.scan ? turboHex((ts - 150) / 350) : "#3f3f46"); shellM[i].emissiveIntensity = 0; }
      const c = winCtx, gr = c.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, glowHex(Math.min(1400, m.Tbz - 80))); gr.addColorStop(0.35, glowHex(900)); gr.addColorStop(0.7, "#3a2a24"); gr.addColorStop(1, "#2b2b2b"); c.fillStyle = gr; c.fillRect(0, 0, 128, 16);
      for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(0,0,0,${0.15 + (i % 5) * 0.06})`; c.fillRect((i * 37) % 128, (i * 11) % 16, 3, 2); } winTex.needsUpdate = true; }
    const on = run ? 1 : 0;
    const fl = 0.7 + 0.9 * clamp(+p.coal / 30, 0.3, 1.4); flame.visible = fcore.visible = run; flame.scale.set(fl * (0.95 + 0.05 * Math.sin(t * 17)), 1 + 0.08 * Math.sin(t * 23), 1); fcore.scale.set(fl * 0.55, 1, 1);
    setCol(flameM, "color", m.Tbz > 1500 ? "#fff1c1" : m.Tbz < 1380 ? "#ff7a1a" : "#ffb347");
    peepM.emissiveIntensity = run ? 1.0 + 0.6 * glowI(m.Tbz) : 0.1;
    rot.rotation.x -= on * (+p.rpm) * TAU / 60 * dt * 3; mill.rotation.x += on * 1.6 * dt; fans.forEach((f) => { f.rotation.z += on * 9 * dt; });
    truck.position.x = -6.2 + Math.sin(t * 0.4) * 0.25 * on;
    if (run) placeParts(dt, 0.55 * (+p.feed / 250)); prt.visible = run;
  }
  const turboHex = (t) => { const s2 = turbo(t).match(/\d+/g).map(Number); return "#" + s2.map((v) => v.toString(16).padStart(2, "0")).join(""); };
  function addSample() { const m = st || target(), f = Math.max(0.05, m.fc * (1 + X.noise(0.06)) + X.noise(0.05)); samples.push([+m.Tbz.toFixed(0), +f.toFixed(2)]); if (samples.length > 40) samples.shift(); X.step(3);
    X.note(`Клинкерийн дээж: f-CaO = ${f.toFixed(2)} % (этиленгликолийн арга)`); if (p.ch === "fcao") chartSetup();
    X.result(`<b>Клинкерийн дээж (цаг тутам):</b> T<sub>шат</sub> ≈ ${m.Tbz.toFixed(0)} °C үед f-CaO = ${f.toFixed(2)} %. ${f > 2 ? "Дутуу шатсан — цемент хэвийн бус тэлэлттэй (Ле Шательегийн сорил), C₃S бага → түлш нэмэх эсвэл тэжээлийг бууруул." : f < 0.5 ? "Хэт шатаасан — илүү түлш, NOx, футеровкийн элэгдэл; C₃S-ийн талст томорч идэвх буурна → түлшийг бууруул." : "Хэвийн муж (0.5–1.5 %)."}`); }
  function tuneFuel() { // T_шат = 1450 °C болгох түлш
    const C = COAL[p.ct] || COAL.tt; let lo = 5, hi = 60; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (plantModel(+p.feed, +p.rpm, mid, p.ct, p.scm, +p.sub).Tbz < 1450) lo = mid; else hi = mid; }
    const v = clamp(Math.round((lo + hi) / 2 * 10) / 10, 10, 45); X.setParam("coal", v); M = target(); X.note(`Түлш: ${v.toFixed(1)} т/ц (${C.n.split(" (")[0]})`); X.step(1); chartSetup(); }
  function rec() { const m = st || target(); X.row([fx(+p.feed), fx(+p.rpm, 1), fx(+p.coal, 1), fx(m.Pcl, 1), fx(m.Tbz), fx(m.fc, 2), fx(m.q, 2), fx(m.E), fx(m.co2, 3), `${m.typ} ${m.cls}`]); X.step(4); if (X.rows.length >= 3) X.step(5);
    X.result(`<b>Горим:</b> клинкер ${m.Pcl.toFixed(1)} т/ц (${(m.Pcl * 24).toFixed(0)} т/хоног), цемент ${m.Pcem.toFixed(1)} т/ц (${m.typ} ${m.cls}, клинкерийн хувь ${(m.kf * 100).toFixed(0)} %). Дулааны хувийн зарцуулалт q = ${m.q.toFixed(2)} ГЖ/т клинкер (шаардлагатай ${m.qReq.toFixed(2)}), нүүрс ${m.coalSp.toFixed(0)} кг/т; цахилгаан ${m.E.toFixed(0)} кВт·ц/т цемент. ` +
      `CO₂: кальцинаци 0.525 + түлш ${m.co2Fuel.toFixed(3)} т/т клинкер; цахилгаан ${m.co2El.toFixed(3)} → <b>${m.co2.toFixed(3)} т CO₂/т цемент</b>. Хадгалагдах хугацаа τ = ${m.tau.toFixed(1)} мин (шаталтын бүсэд ${m.tbz.toFixed(1)}), дүүргэлт ${m.fill.toFixed(1)} %. ` +
      `${m.Tbz > 1520 ? "⚠ Шаталтын бүс хэт халуун — бүрхүүлийн температур " + m.shellMax.toFixed(0) + " °C, футеровк гэмтэх эрсдэл." : m.Tbz < 1390 ? "⚠ Шаталтын бүс хүйтэн — f-CaO өндөр, чанаргүй клинкер." : ""} ${m.fill > 15 ? "⚠ Дүүргэлт хэт их (>15 %) — эргэлтийг нэмэх." : m.fill < 6 ? "Дүүргэлт бага — эргэлтийг бууруулж дулаан солилцоог сайжруулах." : ""}`); }
  const I = {
    title: "Цементийн үйлдвэрийн технологи — хуурай аргын шугам (макет): бүтээмж, эрчим хүч, CO₂",
    goal: "Карьераас силос хүртэлх <b>хуурай аргын цементийн үйлдвэрийн технологийн схем</b>-ийг ойлгож; тэжээл, зуухны эргэлт, түлш, клинкерийг орлуулах нэмэлтийг өөрчлөн <b>клинкерийн бүтээмж, шаталтын бүсийн температур, чөлөөт CaO, дулааны хувийн зарцуулалт (3.2–3.6 ГЖ/т), цахилгаан (кВт·ц/т), CO₂</b>-ийн хамаарлыг тогтоох; зуухны температурын профиль, дулааны балансыг шинжлэх.",
    kit: ["Шохойн чулууны карьер, алхат бутлуур, туузан дамжуулга", "Босоо булт тээрэм (VRM), гомогенжүүлэх силос, ковштой элеватор", "5 шатлалт циклон халаагч + кальцинатор, ID сэнс, уутан шүүлтүүр", "Эргэдэг зуух Ø4.2×60 м, олон сувагт шатаагч, бүрхүүлийн сканер", "Сараалжин хөргөгч, бөмбөлөгт цементийн тээрэм, силос", "SCADA — хий шинжлэгч (O₂, CO, NOx), лабораторийн XRF, f-CaO"],
    theory: "<p><b>Масс.</b> 1 т клинкерт ≈ 1.55 т түүхий гурил (LOI ≈ 35 %): CaCO₃ → CaO + CO₂ (кальцинаци). Цемент = клинкер + гипс 5 % + нэмэлт; клинкерийн хувь k = 0.95 − s.</p>" +
      "<p><b>Дулаан.</b> Клинкер үүсэх онолын дулаан ≈ 1.75 ГЖ/т (декарбонизаци ≈ 2.0 ГЖ/т − экзотерм урвал); алдагдал — яндангийн хий, хөргөгч, бүрхүүлийн цацраг. Орчин үеийн 5 шатлалт кальцинатортой шугамд q ≈ 3.0–3.4 ГЖ/т. Q<sub>орох</sub> = B·Q<sub>н</sub>; Q<sub>орох</sub>/Q<sub>шаард</sub> &gt; 1 бол шаталтын бүс хэт халж, &lt; 1 бол хөрнө.</p>" +
      "<p><b>Хадгалагдах хугацаа</b> (Салливан): τ = 1.77·L·√θ/(s·D·n), мин (θ — нурах өнцөг, °; s — налуу, °). <b>Чөлөөт CaO</b>: f = f₀·exp(−k(T)·τ<sub>шат</sub>), k(T) — Аррениусын (E ≈ 300 кЖ/моль): 1450 °C-д 6 мин орчим байхад f ≈ 1 %.</p>" +
      "<p><b>Цахилгаан</b>: бутлах ≈ 1.5, түүхий тээрэм ≈ 16 кВт·ц/т гурил, зуухны шугам (ID сэнс, хөргөгч) ≈ 22, нүүрсний тээрэм ≈ 30 кВт·ц/т нүүрс, цементийн тээрэм 35–45 кВт·ц/т (шаар хатуу, үнс зөөлөн). <b>CO₂</b> = k(0.525 + q·EF) + E·EF<sub>сүлжээ</sub>; EF: чулуун нүүрс 94.6, хүрэн нүүрс 101 кг/ГЖ; Монголын цахилгааны сүлжээ ≈ 1.15 кг/кВт·ц.</p>" +
      "<p><b>EN 197-1</b>: CEM II/A (6–20 %), II/B (21–35 %), III/A (шаар 36–65 %), IV/B (пуццолан 36–55 %); бат бэхийн анги 32.5/42.5/52.5 N/R.</p>",
    safety: "Үйлдвэрийн талбайд дуулга, нүдний шил, чих хамгаалагч, тоосны маск; зуухны толгой, хөргөгчийн орчимд халуунд тэсвэртэй хувцас. Эргэдэг зуух, тээрэм, туузан дамжуулгад ажиллахдаа LOTO (түгжих-тэмдэглэх) журам заавал. Циклоны бөглөрөл цэвэрлэхэд халуун гурил «нурж» түлэх аюултай.",
    steps: ["Шугамыг асааж материалын урсгалыг карьераас силос хүртэл ажиглана.", "Түлшийг шаталтын бүс 1450 °C болохоор тохируулна (эсвэл «Түлш тааруулах»).", "Тэжээл, зуухны эргэлтийг өөрчилж T, хадгалагдах хугацаа, дүүргэлтийн хариуг ажиглана.", "Клинкерийн дээж авч чөлөөт CaO-г шаталтын температуртай харьцуулна.", "Горимыг бүртгэж q, кВт·ц/т, CO₂-ыг тооцно.", "Үнс/шаараар орлуулж (≥ 3 горим) CO₂ ба бат бэхийн ангийн өөрчлөлтийг дүгнэнэ."],
    params: [
      { k: "feed", n: "Түүхий гурилын тэжээл", u: "т/ц", min: 150, max: 330, step: 5, v: 250 },
      { k: "rpm", n: "Зуухны эргэлт", u: "об/мин", min: 2.0, max: 4.6, step: 0.1, v: 3.6 },
      { k: "coal", n: "Нүүрсний зарцуулалт", u: "т/ц", min: 10, max: 45, step: 0.1, v: 20.7 },
      { k: "ct", n: "Түлш", opts: Object.entries(COAL).map(([k, v]) => [k, v.n]), v: "tt" },
      { k: "scm", n: "Клинкер орлуулах нэмэлт", opts: Object.entries(SCM).map(([k, v]) => [k, v.n]), v: "fa" },
      { k: "sub", n: "Орлуулалт (цементийн масс)", u: "%", min: 0, max: 50, step: 1, v: 0 },
      { k: "scan", n: "Бүрхүүлийн сканер (дулааны өнгө)", bool: true, v: false },
      { k: "ch", n: "График", opts: [["prof", "Зуухны температурын профиль"], ["fcao", "Чөлөөт CaO — температур"], ["heat", "Дулааны баланс"], ["co2", "CO₂-ийн бүтэц"]], v: "prof" },
    ],
    actions: [{ k: "run", n: "Шугамыг асаах", icon: "play", pri: true }, { k: "tune", n: "Түлш тааруулах (1450 °C)", icon: "fire" }, { k: "lab", n: "Клинкерийн дээж (f-CaO)", icon: "flask" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Зуухны урт (оролтоос), м", y: "Температур, °C", series: [{ n: "Материал", c: "#ea580c" }, { n: "Хий", c: "#2563eb" }] },
    cols: ["Тэжээл, т/ц", "n, об/мин", "Нүүрс, т/ц", "Клинкер, т/ц", "T_шат, °C", "f-CaO, %", "q, ГЖ/т", "кВт·ц/т", "CO₂, т/т", "Цемент"],
    view: { pos: [0.2, 7.4, 15.6], target: [0.0, 1.9, -0.3] },
    reset() { X.clearRows(); X.result(null); samples = []; run = false; X.act("run", { on: false, n: "Шугамыг асаах", icon: "play" }); M = target(); st = Object.assign({}, M); lastKey = ""; chartSetup(); visuals(0, 0); },
    onParam(k) { M = target(); if (!run) st = Object.assign({}, M); if (k === "scan") lastKey = ""; if (k === "coal" || k === "ct") X.step(1); if (k === "feed" || k === "rpm") X.step(2); if (k === "sub" || k === "scm") X.step(5); chartSetup(); },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { on: run, n: run ? "Зогсоох" : "Шугамыг асаах", icon: run ? "stop" : "play" }); if (run) X.step(0); }
      else if (k === "tune") tuneFuel();
      else if (k === "lab") addSample();
      else if (k === "rec") rec();
    },
    tick(dt, t) {
      if (!M) M = target();
      if (run) { const a = 1 - Math.exp(-dt / 2.5); for (const key of ["Pcl", "Pcem", "Tbz", "fc", "q", "E", "co2", "co2Fuel", "co2El", "Texh", "shellMax", "fill", "tau", "tbz", "f28", "f2"]) st[key] += (M[key] - st[key]) * a; for (const key of ["cls", "typ", "kf", "qReq", "gasL", "shell", "co2Cal", "coalSp", "eCl", "eMill", "ratio"]) st[key] = M[key]; }
      visuals(dt, t);
      chT += dt; if (chT > 0.6 && run) { chT = 0; if (p.ch !== "fcao" || Math.abs((st.Tbz || 0) - (chartSetup.lt || 0)) > 3) { chartSetup.lt = st.Tbz; chartSetup(); } }
      setL(lbBig, `T_шат ${st.Tbz.toFixed(0)} °C · f-CaO ${st.fc.toFixed(2)} % · ${st.Pcl.toFixed(0)} т/ц`);
      setL(lbT, `хий ${st.Texh.toFixed(0)} °C · декарб. 92 %`);
    },
    read() { const m = st || target();
      return [["Клинкер", `${m.Pcl.toFixed(1)} т/ц · ${(m.Pcl * 24).toFixed(0)} т/хоног`], ["Цемент", `${m.Pcem.toFixed(1)} т/ц · ${m.typ} ${m.cls}`], ["Шаталтын бүс T", m.Tbz.toFixed(0), "°C"], ["Чөлөөт CaO", m.fc.toFixed(2), "%"],
        ["Дулаан q", m.q.toFixed(2), "ГЖ/т клинкер"], ["Нүүрс", m.coalSp.toFixed(0), "кг/т клинкер"], ["Цахилгаан", m.E.toFixed(0), "кВт·ц/т цемент"], ["CO₂", `${m.co2.toFixed(3)} т/т цемент · ${(m.co2Cal + m.co2Fuel).toFixed(3)} т/т клинкер`],
        ["τ · дүүргэлт", `${m.tau.toFixed(1)} мин · ${m.fill.toFixed(1)} %`], ["Яндангийн хий · бүрхүүл", `${m.Texh.toFixed(0)} · ${m.shellMax.toFixed(0)} °C`], ["Бат бэх 2 / 28 хоног", `${m.f2.toFixed(0)} / ${m.f28.toFixed(0)} МПа`]]; },
    busy: () => run,
    snap: () => ({ run }),
    load(s) { if (!s) return; if (!!s.run !== run) { run = !!s.run; X.act("run", { on: run, n: run ? "Зогсоох" : "Шугамыг асаах", icon: run ? "stop" : "play" }); } },
  };
  return I;
};

const MODES = { chem: CHEM, brick: BRICK, lambda: LAMBDA, pore: PORE, plant: PLANT };
L.sim("bprod", (X, mode) => (MODES[mode] || CHEM)(X));
})();
