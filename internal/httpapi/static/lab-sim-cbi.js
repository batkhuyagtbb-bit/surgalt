/* surgalt.mn — лабораторийн хөдөлгүүр «cbi»: Биохимийн лаборатори (chbio) — биомолекулын бүтэц, 3D загвар, угсрах/таних дасгал, хэмжилт.
   carb — моносахаридын шугаман ↔ цагираг (α/β, сандал/дугтуй хэлбэр) бүрэн атомын загвар, цагираг хаах анимаци; гликозидын холбоо (сахароз α1→β2,
          лактоз β1→4) конденсацаар угсрах; полисахарид (амилоз мушгиа + I₅⁻, амилопектин/гликоген салаа — давтамжийг загвараас тоолох, целлюлоз β1→4 +
          гинж хоорондын H-холбоо); поляриметрээр мутаротаци хэмжиж α:β тэнцвэрийг тооцоолох; үл мэдэгдэх моносахаридыг бүтцээр нь таних.
   prot — амин хүчлийг конденсацаар нэгтгэж пептид угсрах (NeRF, φ/ψ өнцгөөр бодит гинж), анхдагч → хоёрдогч (α-мушгиа: үлдэгдэл/эргэлт, өгсөлт
          хэмжих; β-давхарга) → гуравдагч (3 мушгиат домэйн: гидрофоб цөм, S–S, давсны гүүр) → дөрөвдөгч (α₂β₂); CD 222 нм-ээр дулаан/мочевин/pH
          денатурацын муруй, Tm тооцоолох.
   lip  — тосны хүчил (ханасан/ханаагүй, цис/транс нугалаа) 3D, триглицерид угсрах (3 эфирийн холбоо, 3 H₂O), фосфолипид, холестерин; хайлах цэгийг
          капиллярын багажаар хэмжих (халаах хурдны нөлөө); фосфолипид/тосны хүчлийн өөрөө зохион байгуулалт (давхар мембран, мицель, P = v/a₀l).
   dna  — B-ДНХ-ийн нөхөх гинжийг нуклеотид сонгож угсрах (A=T 2, G≡C 3 H-холбоо, үл тохирол), 3.4 Å өгсөлт, 10.5 хос/эргэлт, диаметр, том/жижиг
          ховилыг загвараас хэмжих; дээжүүдийн суурийн найрлага (Чаргафф, нэг хэлхээт вирусийг илрүүлэх); A260 хайлалт — гиперхром, Tm ↔ GC%, Na⁺.
   rna  — рибоз ↔ 2′-дезоксирибоз, урацил ↔ тимин 3D; РНХ нугалах (үс хавчаар, тРНХ хошоонгор навч, мРНХ, рРНХ) — хос, иш, ΔG (хөрш суурийн
          хялбаршуулсан параметр); үс хавчаарын хайлалт Tm = ΔH/ΔS; орцинол, дифениламин, шүлтийн гидролизоор үл мэдэгдэх дээжийг ДНХ/РНХ гэж таних.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. 1 = 1 дм; молекулын загвар томруулсан (1 Å ≈ 0.5 дм гэх мэт, горим бүрт заасан). Кадр бүрд геометр,
   материал үүсгэхгүй; давтагдах биет — InstancedMesh; санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д хадгална); канвас ≤ 10 Гц. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, RG = 8.314;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return (v < 0 ? "−" : "") + a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const sg = (v, d) => (Number.isFinite(v) && v > 0 ? "+" : "") + nf(v, d);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const LOW = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
let seedN = 0;
const newSeed = () => (((Date.now() % 1e9) + 7919 * ++seedN) * 2654435761 >>> 0) || 1;
const rk = (seed, k) => rng((seed ^ Math.imul(k + 1, 0x9E3779B1)) >>> 0); // k-р дэд урсгал
const mark = (p) => (p >= 0.999 ? '<span class="ok">✓</span>' : p > 0 ? '<span class="warn">◐</span>' : '<span class="bad">✗</span>');
// score(гарчиг, [[0..1 | bool, жин, текст], …], нэмэлт) → {sc, html} — оноо /100, шалгуур бүр ✓/◐/✗
function score(title, items, extra = "") {
  let s = 0, mx = 0; const li = items.map(([p, w, t]) => { const f = clamp(+p || 0, 0, 1); mx += w; s += f * w; return `${mark(f)} ${t} <small>(${Math.round(f * w)}/${w})</small>`; });
  const sc = Math.round(100 * s / Math.max(1, mx));
  return { sc, html: `<b>${title} — ${sc}/100</b><br>${li.join("<br>")}${extra ? "<br>" + extra : ""}` };
}
/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#e2e8f0"; c.fillText(s, x, y); }
/* ---------- вектор ([x,y,z] массив — зөвхөн барих үед) ---------- */
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vlen = (a) => Math.hypot(a[0], a[1], a[2]), vnorm = (a) => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, vdist = (a, b) => vlen(vsub(a, b));
const vlerp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const perpOf = (d) => vnorm(vcross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
function vrot(v, ax, an) { const k = vnorm(ax), c = Math.cos(an), s = Math.sin(an), d = vdot(k, v), x = vcross(k, v); return [0, 1, 2].map((i) => v[i] * c + x[i] * s + k[i] * d * (1 - c)); }
/* ---------- 3D туслах ---------- */
let _m4, _q, _v, _s, _u, UPV;
function t3() { if (_m4) return; _m4 = new T.Matrix4(); _q = new T.Quaternion(); _v = new T.Vector3(); _s = new T.Vector3(); _u = new T.Vector3(); UPV = new T.Vector3(0, 1, 0); }
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.45, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  return m;
};
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  for (let i = 0; i < m.count; i++) hide(m, i); return m; }
function put(im, i, p, s) { _m4.makeScale(s, s, s); _m4.setPosition(p[0], p[1], p[2]); im.setMatrixAt(i, _m4); }
function putN(im, i, p, n, sx, sy, sz) { _u.set(n[0], n[1], n[2]).normalize(); _q.setFromUnitVectors(UPV, _u); _m4.compose(_v.set(p[0], p[1], p[2]), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function seg(im, i, a, b, r) { _u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = _u.length(); if (l < 1e-6) return hide(im, i); _q.setFromUnitVectors(UPV, _u.multiplyScalar(1 / l));
  _m4.compose(_v.set(a[0], a[1], a[2]), _q, _s.set(r, l, r)); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const unitCyl = (seg = 8) => { const g = new T.CylinderGeometry(1, 1, 1, seg); g.translate(0, 0.5, 0); return g; };
// Бөмбөг-саваа загварын элементүүд (CPK өнгө, радиус Å)
const EL = { C: ["#2b2f36", 0.32], H: ["#f1f5f9", 0.2], O: ["#e5322d", 0.3], N: ["#3056d3", 0.3], P: ["#f59e0b", 0.36], S: ["#facc15", 0.36], R: ["#a855f7", 0.42] };
// molR(X, эцэг, атом, холбоо) → {draw(A, B)} — A: [{e, p, hl, off, big, c}], B: [[i, j, эрэмбэ, hl]]
function molR(X, parent, NA, NB) {
  const lo = LOW(), am = imesh(X, new T.SphereGeometry(1, lo ? 10 : 16, lo ? 8 : 12), own(X, "#ffffff", { r: 0.32 }), NA, parent), bm = imesh(X, unitCyl(lo ? 6 : 8), own(X, "#ffffff", { r: 0.45, m: 0.15 }), NB, parent);
  const AC = {}; for (const k in EL) AC[k] = X.col(EL[k][0]); const BC = X.col("#c3c8d0"), HL = X.col("#fbbf24"), HB = X.col("#38bdf8");
  const M = { am, bm, na: 0, nb: 0, hl: HL, draw(A, B, ball = 1) {
    const n = Math.min(A.length, NA);
    for (let i = 0; i < n; i++) { const a = A[i]; if (a.off) { hide(am, i); continue; } put(am, i, a.p, (EL[a.e] || EL.C)[1] * ball * (a.big || 1)); am.setColorAt(i, a.c || (a.hl ? HL : AC[a.e] || AC.C)); }
    for (let i = n; i < M.na; i++) hide(am, i); M.na = n;
    let k = 0;
    for (const b of B) { const a1 = A[b[0]], a2 = A[b[1]]; if (!a1 || !a2 || a1.off || a2.off) continue; const o = b[2] || 1;
      if (o === 1 || o === 9) { if (k < NB) { seg(bm, k, a1.p, a2.p, o === 9 ? 0.035 : 0.1); bm.setColorAt(k++, o === 9 ? HB : b[3] ? HL : BC); } continue; }
      const d = vnorm(vsub(a2.p, a1.p)), pp = vmul(perpOf(d), 0.12);
      for (const s of [-1, 1]) if (k < NB) { seg(bm, k, vadd(a1.p, vmul(pp, s)), vadd(a2.p, vmul(pp, s)), 0.065); bm.setColorAt(k++, b[3] ? HL : BC); } }
    for (let i = k; i < M.nb; i++) hide(bm, i); M.nb = k; U(am); U(bm);
  } };
  return M;
}
// MB() — молекул барих: a(элемент, байрлал, нэр), b(i, j, эрэмбэ), sub(i, бүлэг, чиглэл, шүргэгч, [нэрс]) — H | OH | O= | C | CH3 | CH2OH
function MB() {
  const A = [], B = [], ix = {};
  const m = { A, B, ix,
    a(e, p, nm) { A.push({ e, p, nm: nm || "" }); if (nm) ix[nm] = A.length - 1; return A.length - 1; },
    b(i, j, o = 1) { B.push([i, j, o]); },
    sub(i, g, d, t, nm = []) {
      const p = A[i].p; d = vnorm(d); let tt = vsub(t, vmul(d, vdot(t, d))); tt = vlen(tt) < 0.1 ? perpOf(d) : vnorm(tt); const n = vcross(d, tt);
      const at = (len, dir) => vadd(p, vmul(vnorm(dir), len));
      if (g === "H") { const h = m.a("H", at(1.09, d), nm[0]); m.b(i, h); return h; }
      if (g === "O=") { const o = m.a("O", at(1.23, d), nm[0]); m.b(i, o, 2); return o; }
      if (g === "OH") { const o = m.a("O", at(1.43, d), nm[0]); m.b(i, o); m.b(o, m.a("H", vadd(A[o].p, vmul(vnorm(vadd(vmul(d, 0.33), vmul(tt, 0.94))), 0.96)), nm[1])); return o; }
      const c = m.a("C", at(1.53, d), nm[0]), pc = A[c].p; m.b(i, c); if (g === "C") return c;
      const dirs = [0, 1, 2].map((k) => vnorm(vadd(vmul(d, 0.33), vmul(vadd(vmul(tt, Math.cos(k * TAU / 3)), vmul(n, Math.sin(k * TAU / 3))), 0.94))));
      if (g === "CH3") dirs.forEach((dd, k) => m.b(c, m.a("H", vadd(pc, vmul(dd, 1.09)), nm[1 + k])));
      else { const o = m.a("O", vadd(pc, vmul(dirs[0], 1.43)), nm[1]); m.b(c, o); m.b(o, m.a("H", vadd(A[o].p, vmul(vnorm(vadd(vmul(dirs[0], 0.33), vmul(d, 0.94))), 0.96)), nm[2]));
        m.b(c, m.a("H", vadd(pc, vmul(dirs[1], 1.09)), nm[3])); m.b(c, m.a("H", vadd(pc, vmul(dirs[2], 1.09)), nm[4])); }
      return c;
    } };
  return m;
}
function center(m) { const c = [0, 0, 0]; m.A.forEach((a) => { c[0] += a.p[0]; c[1] += a.p[1]; c[2] += a.p[2]; }); const k = 1 / Math.max(1, m.A.length); m.A.forEach((a) => { a.p = vsub(a.p, vmul(c, k)); }); return m; }
// Цагираг: 6 — сандал (±puck), 5 — дугтуй (0-р атом хавтгайгаас гадуур). Орлуулагчийг Хоуорсын «u» (дээш) / «d» (доош) / «r» (радиал) чиглэлээр
function ringPts(n, puck, R) { R = R || (n === 6 ? 1.43 : 1.24); return Array.from({ length: n }, (_, k) => { const a = k * TAU / n, rad = [Math.cos(a), 0, Math.sin(a)];
  return { p: [R * rad[0], n === 6 ? (k % 2 ? -puck : puck) : k === 0 ? puck * 2 : 0, R * rad[2]], rad, up: n === 6 ? !(k % 2) : true, tan: [-Math.sin(a), 0, Math.cos(a)] }; }); }
function subDir(rp, hw, six) {
  if (hw === "r") return rp.rad; const s = hw === "u" ? 1 : -1;
  if (six) { if (rp.up === s > 0) return [0, s, 0]; return vnorm(vadd(vmul(rp.rad, 0.94), [0, s * 0.33, 0])); }
  return vnorm(vadd(vmul(rp.rad, 0.55), [0, s * 0.83, 0]));
}
// Шингэн дэх H₂O молекулын «гарах» эффект (конденсацын урвал)
function waterFx(X) {
  const g = new T.Group(); g.add(X.sphere(0.17, "#e5322d", { seg: 14 })); [-1, 1].forEach((s) => { const h = X.sphere(0.11, "#f1f5f9", { seg: 12 }); h.position.set(s * 0.19, 0.12, 0); g.add(h); });
  g.visible = false; X.g.add(g); let t = -1; const from = [0, 0, 0];
  return { g, go(p) { from[0] = p[0]; from[1] = p[1]; from[2] = p[2]; t = 0; g.visible = true; }, tick(dt) { if (t < 0) return; t += dt; g.position.set(from[0] + t * 0.5, from[1] + t * 1.0, from[2] +
    t * 0.4); g.rotation.y = t * 3; if (t > 2.2) { t = -1; g.visible = false; } } };
}
function turntable(X, x, z, r = 1.5) { X.tag(X.add(X.cyl(r, r * 1.08, 0.2, "#1f2937", { r: 0.4, seg: 48 }), x, 0, z), "Молекулын загварын эргэдэг тавцан"); X.add(X.cyl(r * 0.9, r * 0.9, 0.03,
  "#475569", { r: 0.3, m: 0.5, seg: 48 }), x, 0.2, z); }
const M = {};

/* ======================= carb — нүүрс усны 3D бүтэц, гликозидын холбоо, полисахарид, мутаротаци ======================= */
M.carb = (X) => {
  t3(); const P = X.p, lo = LOW(), SC = 0.5, SPD = 3, LT = 2; // 1 Å = 0.5 дм; поляриметрийн цаг: 1 с = 3 мин; хоолой 2 дм
  const SUG = { glc: ["D-глюкоз", "a", "RLRR"], gal: ["D-галактоз", "a", "RLLR"], fru: ["D-фруктоз", "k", "LRR"] };
  const POL = { aglc: ["α-D-глюкоз", 112.2, 52.7, 18.7, 1], bglc: ["β-D-глюкоз", 18.7, 52.7, 112.2, 0], agal: ["α-D-галактоз", 150.7, 80.2, 52.8, 1], alac: ["α-лактоз", 89.4, 52.3, 35.0, 1], suc:
    ["Сахароз", 66.5, 66.5, 66.5, 1] };
  const UNK = [["aglc", "α-D-глюкопираноз", "glc", "a"], ["bglc", "β-D-глюкопираноз", "glc", "b"], ["agal", "α-D-галактопираноз", "gal", "a"], ["bgal", "β-D-галактопираноз", "gal", "b"], ["bfru",
    "β-D-фруктофураноз", "fru", "b"]];
  const POLY = { amy: ["Амилоз", "α(1→4), мушгиа — 6 үлдэгдэл/эргэлт", "#1e1b4b", "хар хөх (λ ≈ 620 нм)"], amp: ["Амилопектин", "α(1→4) гинж + α(1→6) салаа ≈ 24–30 үлдэгдэл тутамд", "#7e22ce", "улаан " +
    "ягаан (λ ≈ 550 нм)"],
    gly: ["Гликоген", "α(1→6) салаа ≈ 8–12 үлдэгдэл тутамд, төвд гликогенин уураг", "#9a3412", "улаан хүрэн (λ ≈ 460 нм)"], cel: ["Целлюлоз", "β(1→4) шулуун гинж, гинж хоорондын H-холбоо", "#c2860a",
      "өнгө өгөхгүй (иодын шар хүрэн хэвээр)"] };
  const DIS = { suc: ["Сахароз", "α-D-Glc-(1→2)-β-D-Fru", "glc", "a", "fru", "C2", "O2", "HOx", "α(1→2)β гликозидын холбоо — хоёр аномер нүүрстөрөгч хоёулаа холбогдсон"],
    lac: ["Лактоз", "β-D-Gal-(1→4)-D-Glc", "gal", "b", "glc", "C4", "O4", "HO4", "β(1→4) гликозидын холбоо — глюкозын C1 чөлөөтэй (ангижруулагч)"] };
  const KIND = (s) => (SUG[s] || s === "unk" ? "mono" : DIS[s] ? "di" : "poly");
  const PBIT = { amy: 1, amp: 2, gly: 4, cel: 8 };

  /* ---- молекул барих ---- */
  function mono(key, form) {
    const [, kd, f] = SUG[key], m = MB(), up = [0, 1, 0];
    if (form === "lin") {
      const R = vnorm([1, 0, 0.5]), Lf = vnorm([-1, 0, 0.5]);
      for (let k = 1; k <= 6; k++) m.a("C", [0, 3.2 - 1.28 * (k - 1), k % 2 ? 0.25 : -0.25], "C" + k);
      for (let k = 1; k < 6; k++) m.b(m.ix["C" + k], m.ix["C" + (k + 1)]);
      const side = (k, s, hn) => { const c = m.ix["C" + k]; m.sub(c, "OH", s === "R" ? R : Lf, up, ["O" + k, hn]); m.sub(c, "H", s === "R" ? Lf : R, up, ["H" + k]); };
      const c1 = m.ix.C1;
      if (kd === "a") { m.sub(c1, "O=", [0.8, 0.5, 0.35], up, ["O1"]); m.sub(c1, "H", [-0.85, 0.45, 0.3], up, ["H1"]); for (let k = 2; k <= 5; k++) side(k, f[k - 2], k === 5 ? "HOx" : "HO" + k); }
      else { m.sub(c1, "OH", [0.75, 0.55, 0.35], [-1, 0, 0], ["O1", "HO1"]); m.sub(c1, "H", [-0.8, 0.5, 0.3], up, ["H1a"]); m.sub(c1, "H", [0, 0.6, -0.8], up, ["H1b"]);
        m.sub(m.ix.C2, "O=", R, up, ["O2"]); for (let k = 3; k <= 5; k++) side(k, f[k - 3], k === 5 ? "HOx" : "HO" + k); }
      const c6 = m.ix.C6; m.sub(c6, "OH", R, [0, -1, 0], ["O6", "HO6"]); m.sub(c6, "H", Lf, up, ["H6a"]); m.sub(c6, "H", [0, -0.8, 0.6], up, ["H6b"]);
      return center(m);
    }
    const six = kd === "a", rp = ringPts(six ? 6 : 5, 0.25), nm = six ? ["O5", "C1", "C2", "C3", "C4", "C5"] : ["O5", "C2", "C3", "C4", "C5"];
    nm.forEach((n, i) => m.a(n[0], rp[i].p, n)); nm.forEach((n, i) => m.b(m.ix[n], m.ix[nm[(i + 1) % nm.length]]));
    const hw = (n, h) => subDir(rp[nm.indexOf(n)], h, six), tg = (n) => rp[nm.indexOf(n)].tan, op = (h) => (h === "u" ? "d" : "u");
    const oh = (c, h, on, hn, hh) => { m.sub(m.ix[c], "OH", hw(c, h), tg(c), [on, hn]); m.sub(m.ix[c], "H", hw(c, op(h)), tg(c), [hh]); };
    const an = form === "a" ? "d" : "u";
    if (six) { oh("C1", an, "O1", "HOx", "H1"); for (let k = 2; k <= 4; k++) oh("C" + k, f[k - 2] === "R" ? "d" : "u", "O" + k, "HO" + k, "H" + k); }
    else { m.sub(m.ix.C2, "OH", hw("C2", an), tg("C2"), ["O2", "HOx"]); m.sub(m.ix.C2, "CH2OH", hw("C2", op(an)), tg("C2"), ["C1", "O1", "HO1", "H1a", "H1b"]);
      for (let k = 3; k <= 4; k++) oh("C" + k, f[k - 3] === "R" ? "d" : "u", "O" + k, "HO" + k, "H" + k); }
    m.sub(m.ix.C5, "CH2OH", hw("C5", "u"), tg("C5"), ["C6", "O6", "HO6", "H6a", "H6b"]); m.sub(m.ix.C5, "H", hw("C5", "d"), tg("C5"), ["H5"]);
    return center(m);
  }
  // Дисахарид: 2-р цагирагийг гликозидын O-д C–O–C ≈ 116° өнцгөөр залгаж, түлхэлтийн энерги хамгийн бага чиглэлийг сонгоно (зөвхөн барих үед)
  function disacc(key) {
    const d = DIS[key], A = mono(d[2], d[3]), Bm = mono(d[4], "b"), cb = Bm.ix[d[5]], ob = Bm.ix[d[6]], hb = Bm.ix[d[7]], o1 = A.ix.O1, ha = A.ix.HOx;
    const Pb = A.A[o1].p, d1 = vnorm(vsub(Pb, A.A[A.ix.C1].p)), e1 = perpOf(d1), e2 = vcross(d1, e1), u0 = new T.Vector3(...vnorm(vsub(Bm.A[ob].p, Bm.A[cb].p)));
    const skA = new Set([o1, ha]), skB = new Set([cb, ob, hb]), v = new T.Vector3(), cB = Bm.A[cb].p; let best = null;
    for (let i = 0; i < 12; i++) {
      const ph = i * TAU / 12, w = vadd(vmul(d1, Math.cos(64 * D2R)), vmul(vadd(vmul(e1, Math.cos(ph)), vmul(e2, Math.sin(ph))), Math.sin(64 * D2R)));
      const tgt = vadd(Pb, vmul(w, 1.43)), wv = new T.Vector3(-w[0], -w[1], -w[2]), q0 = new T.Quaternion().setFromUnitVectors(u0, wv);
      for (let j = 0; j < 12; j++) { const q = new T.Quaternion().setFromAxisAngle(wv, j * TAU / 12).multiply(q0); let E = 0;
        Bm.A.forEach((b, bi) => { if (skB.has(bi)) return; v.set(b.p[0] - cB[0], b.p[1] - cB[1], b.p[2] - cB[2]).applyQuaternion(q); const p = [tgt[0] + v.x, tgt[1] + v.y, tgt[2] + v.z];
          A.A.forEach((a, ai) => { if (!skA.has(ai)) E += 1 / Math.max(0.5, vdist(p, a.p)) ** 6; }); });
        if (!best || E < best.E) best = { E, q, tgt, w }; }
    }
    const out = MB(); A.A.forEach((a) => out.a(a.e, a.p.slice(), "a" + a.nm)); A.B.forEach(([i, j, o]) => out.b(i, j, o));
    const off = A.A.length; Bm.A.forEach((b) => { v.set(b.p[0] - cB[0], b.p[1] - cB[1], b.p[2] - cB[2]).applyQuaternion(best.q); out.a(b.e, [best.tgt[0] + v.x, best.tgt[1] + v.y, best.tgt[2] + v.z], "b" + b.nm); });
    Bm.B.forEach(([i, j, o]) => out.b(i + off, j + off, o)); center(out);
    return { m: out, rem: [ha, off + ob, off + hb], link: [o1, off + cb], app: vmul(best.w, 4.5), off };
  }
  // Полисахарид: үлдэгдлийн түвшний загвар (зургаан өнцөгт = глюкозын үлдэгдэл), салаа — seed-тэй
  function genPoly(kind, seed) {
    const R = rng(seed ^ 0x51ed), res = [], ln = [], hb = [], io = []; let nbr = 0;
    const add = (p, n, ch) => { res.push({ p, n, br: false, ch: ch || 0 }); return res.length - 1; };
    if (kind === "amy") { for (let k = 0; k < 48; k++) { const a = k * TAU / 6; add([-3.1 + k * 0.13, Math.cos(a) * 0.55, Math.sin(a) * 0.55], [0, Math.cos(a), Math.sin(a)]); if (k) ln.push([k - 1, k, 0]); }
      for (let k = 0; k < 26; k++) io.push([-3.0 + k * 0.24, 0, 0]); }
    else if (kind === "cel") { const NC = 24; for (let Ly = 0; Ly < 2; Ly++) for (let c = 0; c < 3; c++) for (let k = 0; k < NC; k++) { const i = add([-3.1 + k * 0.27, Ly * 0.62 - 0.31,
      (c - 1) * 0.56 + Ly * 0.28], [0, 1, 0], k % 2 ? 2 : 1); if (k) ln.push([i - 1, i, 0]); }
      for (let Ly = 0; Ly < 2; Ly++) for (let c = 0; c < 2; c++) for (let k = 0; k < NC; k++) { const a = (Ly * 3 + c) * NC + k; hb.push([a, a + NC]); } }
    else {
      const gly = kind === "gly", cap = gly ? (lo ? 96 : 180) : (lo ? 110 : 175), q = [{ s: gly ? [0.25, 0, 0] : [-3.3, -0.7, 0], d: gly ? vnorm([1, 0.25, 0.1]) : [1, 0.14, 0], len: gly ? 12 : 30, dep: 0, par: -1 }];
      if (gly) q.push({ s: [-0.25, 0, 0], d: vnorm([-1, -0.2, -0.1]), len: 12, dep: 0, par: -1 });
      while (q.length && res.length < cap) { const c = q.shift(); let prev = c.par;
        for (let k = 0; k < c.len && res.length < cap; k++) {
          const a = k * 1.05, p = vadd(vadd(c.s, vmul(c.d, (k + 1) * (gly ? 0.14 : 0.15))), [0, Math.cos(a) * 0.04, Math.sin(a) * 0.04]), i = add(p, perpOf(c.d));
          if (k === 0 && c.par >= 0) { res[c.par].br = true; nbr++; } if (prev >= 0) ln.push([prev, i, k === 0 && c.par >= 0 ? 1 : 0]); prev = i;
          const want = gly ? c.dep < (lo ? 2 : 3) && (k === 3 || k === 8) : c.dep < 3 && k > 2 && R() < 1 / 21;
          if (want) { const sn = R() < 0.5 ? -1 : 1, ang = sn * (gly ? 0.6 + R() * 0.5 : 0.75 + R() * 0.45);
            q.push({ s: p, d: vnorm(vadd(vrot(c.d, gly ? vrot(perpOf(c.d), c.d, R() * TAU) : [0, 0, 1], ang), [0, 0, (R() - 0.5) * (gly ? 0.4 : 0.6)])), len: gly ? 12 : 14 + Math.floor(R() * 10), dep:
              c.dep + 1, par: i }); } } }
    }
    const c0 = [0, 0, 0]; res.forEach((r) => { c0[0] += r.p[0]; c0[1] += r.p[1]; c0[2] += r.p[2]; }); const cc = vmul(c0, 1 / Math.max(1, res.length));
    if (kind !== "gly") res.forEach((r) => { r.p = vsub(r.p, cc); }); let rad = 0.1; res.forEach((r) => { rad = Math.max(rad, vlen(r.p)); });
    return { res, ln, hb, io: kind === "amy" ? io.map((p) => vsub(p, cc)) : io, nbr, sc: Math.min(1, 3.4 / rad) };
  }

  /* ---- 3D тайз ---- */
  const MX = [-1.4, 3.6, -0.8];
  turntable(X, MX[0], MX[2]);
  const piv = new T.Group(); piv.position.set(...MX); X.g.add(piv); const inner = new T.Group(); inner.rotation.x = 0.32; piv.add(inner);
  const molG = new T.Group(); molG.scale.setScalar(SC); inner.add(molG); const mr = molR(X, molG, 56, 72); X.tag(mr.am, "Атом: C — хар, O — улаан, H — цагаан; шар — гликозидын холбоо/аномер нүүрстөрөгч");
  const polyG = new T.Group(); inner.add(polyG); const NR = 200;
  const resIM = imesh(X, new T.CylinderGeometry(0.085, 0.085, 0.045, 6), own(X, "#ffffff", { r: 0.4 }), NR, polyG); X.tag(resIM, "Глюкозын үлдэгдэл (зургаан өнцөгт) — улбар шар: α(1→6) салааны цэг");
  const lnIM = imesh(X, unitCyl(6), own(X, "#ffffff", { r: 0.5 }), NR, polyG), hbIM = imesh(X, unitCyl(4), own(X, "#7dd3fc", { e: "#0ea5e9", ei: 0.5 }), 100, polyG);
  const ioIM = imesh(X, new T.SphereGeometry(0.07, 10, 8), own(X, "#6d28d9", { e: "#4c1d95", ei: 0.4 }), 30, polyG); X.tag(ioIM, "Полииодид I₅⁻ гинж — амилозын мушгианы хөндийд (хар хөх өнгө)");
  const core = X.sphere(0.32, "#a855f7", { op: 0.75 }); polyG.add(core); X.tag(core, "Гликогенин — гликогений төв уураг (праймер)");
  const CR = { g: X.col("#60a5fa"), br: X.col("#f97316"), c1: X.col("#34d399"), c2: X.col("#059669"), ln: X.col("#cbd5e1"), l6: X.col("#fb923c") };
  const wfx = waterFx(X);
  // поляриметр
  const pol = X.device({ w: 3.4, h: 0.95, d: 1.0, color: "#e2e8f0", screen: { w: 1.25, h: 0.56, x: 0.85, y: 0.58, px: 400, bg: "#06130d", fg: "#7dffb2" }, label: "ПОЛЯРИМЕТР", labelY: 0.13 });
  X.add(pol.g, 4.9, 0, 0.9); X.tag(pol.g, "Поляриметр: натрийн D шугам 589 нм, хоолой 2 дм");
  const tubeW = X.add(X.cyl(0.13, 0.13, 2.2, X.glass(), { seg: 16 }), 4.6, 1.12, 0.9); tubeW.rotation.z = Math.PI / 2; tubeW.renderOrder = 2; tubeW.position.x = 4.6 + 1.1;
  const tubeL = X.add(X.cyl(0.1, 0.1, 2.16, "#f8fafc", { op: 0.55, seg: 14 }), 4.6 + 1.08, 1.12, 0.9); tubeL.rotation.z = Math.PI / 2; X.tag(tubeW, "Поляриметрийн хоолой (2 дм) — элсэн чихрийн уусмал");
  const lamp = X.add(X.cyl(0.2, 0.2, 0.36, "#facc15", { e: "#fbbf24", ei: 1.4 }), 6.55, 0.95, 0.9); lamp.rotation.z = Math.PI / 2; lamp.position.x = 6.4 + 0.36; X.tag(lamp, "Натрийн чийдэн (589 нм)");
  const eye = X.add(X.cyl(0.12, 0.15, 0.4, "#111827", { seg: 16 }), 2.82, 1.0, 0.9); eye.rotation.z = -Math.PI / 2; X.tag(eye, "Окуляр (хагас сүүдрийн талбар)");
  const dial = X.add(X.cyl(0.34, 0.34, 0.06, "#0f172a", { seg: 36 }), 3.55, 0.6, 1.42); dial.rotation.x = Math.PI / 2; X.tag(dial, "Анализаторын хуваарь — эргэлтийн өнцөг α");
  const needle = X.box(0.03, 0.3, 0.02, "#f43f5e"); needle.position.set(0, 0, 0.05); const ndG = new T.Group(); ndG.position.set(3.55, 0.6, 1.47); ndG.add(needle); X.g.add(ndG);
  const bk = X.vessel("beaker", { r: 0.42, h: 0.95, color: "#f8fafc", level: 0.55, op: 0.3 }); X.add(bk.g, 2.4, 0, 2.1); X.tag(bk.g, "Элсэн чихрийн уусмал (нэрмэл ус, 25 мл хэмжүүрийн колбоноос)");
  const crIM = imesh(X, new T.BoxGeometry(0.07, 0.05, 0.07), own(X, "#f8fafc", { r: 0.2 }), 18); { const r = rng(11); for (let i = 0; i < 18; i++) put(crIM, i, [1.45 + (r() - 0.5) * 0.34, 0.1 +
    r() * 0.06, 2.3 + (r() - 0.5) * 0.3], 1); U(crIM); }
  X.add(X.cyl(0.32, 0.36, 0.06, X.glass(), { seg: 24 }), 1.45, 0, 2.3).renderOrder = 2; X.tag(crIM, "Талст элсэн чихэр (цэвэр аномер)");
  // иодын сорил
  const rack = X.rack(2, { gap: 0.55 }); X.add(rack.g, -5.6, 0, 1.6);
  const tb = X.vessel("tube", { r: 0.15, h: 1.4, color: "#f1f5f9", level: 0.6, op: 0.6 }); X.add(tb.g, -5.6 + rack.slots[0][0], 0.08, 1.6); X.tag(tb.g, "Иодын сорил: полисахаридын уусмал + I₂/KI");
  X.add(X.bottle({ label: "I₂/KI", color: "#7c2d12", h: 1.0, r: 0.28 }), -6.9, 0, 0.7);
  const lbT = X.label("", [MX[0], 6.3, MX[2]], { cls: "big" }), lbI = X.label("Иодын сорил", [-5.6, 2.2, 1.6]), lbP = X.label("Поляриметр 589 нм", [4.9, 2.1, 0.9]);
  const lbA = Array.from({ length: 6 }, () => { const l = X.label("", [0, 0, 0]); l.show(false); return l; });

  /* ---- төлөв ---- */
  let seed = 1, uq = 0, idN = 0, idOK = 0, run = false, tm = 0, pts = [], fit = null, pk = "aglc", morphed = false, links = 0, seen = 0, lk = { suc: 0, lac: 0 };
  let disp = null, anim = null, poly = null, dirtyS = true, curKey = "";
  const g4 = gate(4);
  const unkIdx = () => Math.floor(rk(seed, 977 + uq)() * UNK.length) % UNK.length;
  const kT = () => 0.015 * Math.exp(-72000 / RG * (1 / (+P.T + 273.15) - 1 / 298.15)); // мин⁻¹ (сургалтын утга)
  const conc = () => +P.c / 100; // г/мл
  const spec = () => { const e = POL[pk]; return e[2] + (e[1] - e[2]) * Math.exp(-kT() * tm); };
  const aobs = () => spec() * LT * conc();

  function setMono(key, form, hideLbl) {
    const m = mono(key, form); disp = { A: m.A.map((a) => ({ e: a.e, p: a.p.slice(), nm: a.nm, hl: a.nm === (SUG[key][1] === "a" ? "C1" : "C2") && form !== "lin" })), B: m.B, key, form, lbl: !hideLbl }; anim = null;
  }
  function startMorph(key, from, to) {
    const ml = mono(key, from === "lin" ? "lin" : from), mt = mono(key, to === "lin" ? "lin" : to), ix = {}; mt.A.forEach((a, i) => (ix[a.nm] = i));
    const map = ml.A.map((a) => ix[a.nm]), A = ml.A.map((a) => ({ e: a.e, p: a.p.slice(), nm: a.nm, hl: false }));
    const B1 = mt.B.map(([i, j, o]) => [ml.A.findIndex((a) => a.nm === mt.A[i].nm), ml.A.findIndex((a) => a.nm === mt.A[j].nm), o]);
    disp = { A, B: ml.B, key, form: to, lbl: true }; anim = { k: "morph", t: 0, P0: ml.A.map((a) => a.p), P1: map.map((j) => mt.A[j].p), B1, an: SUG[key][1] === "a" ? "C1" : "C2" };
  }
  function setDi(key, linked) {
    const D = disacc(key), A = D.m.A.map((a) => ({ e: a.e, p: a.p.slice(), nm: a.nm, hl: false })), P1 = D.m.A.map((a) => a.p);
    disp = { A, B: D.m.B.slice(), key, form: "", lbl: false, D, P1 };
    applyDi(linked ? 1 : 0); anim = null;
  }
  function applyDi(s) { // s: 0 — тусдаа, 1 — холбогдсон
    const D = disp.D, k = smooth(s); disp.A.forEach((a, i) => { const p = disp.P1[i]; a.p = i >= D.off ? vadd(p, vmul(D.app, 1 - k)) : p.slice(); a.off = s >= 0.85 && D.rem.includes(i);
      a.hl = s >= 0.85 && (i === D.link[0] || i === D.link[1]); });
    disp.B = disp.D.m.B.slice(); if (s >= 0.85) disp.B.push([D.link[0], D.link[1], 1, 1]);
  }
  function build() {
    const s = P.sug, kd = KIND(s); curKey = s + "|" + P.form + "|" + uq; poly = null;
    molG.visible = kd !== "poly"; polyG.visible = kd === "poly";
    if (kd === "mono") { if (s === "unk") { const u = UNK[unkIdx()]; setMono(u[2], u[3], true); } else setMono(s, P.form); }
    else if (kd === "di") setDi(s, !!lk[s]);
    else { poly = genPoly(s, seed); seen |= PBIT[s]; drawPoly(); if (seen & 1 && seen & 2 && seen & 4 && seen & 8) X.step(3); }
    if (disp && kd !== "poly") mr.draw(disp.A, disp.B);
    labels(); iodine(); dirtyS = true;
  }
  function drawPoly() {
    const p = poly, n = Math.min(p.res.length, NR); polyG.scale.setScalar(p.sc);
    for (let i = 0; i < NR; i++) { if (i >= n) { hide(resIM, i); hide(lnIM, i); continue; } const r = p.res[i]; putN(resIM, i, r.p, r.n, 1, 1, 1); resIM.setColorAt(i, r.ch === 1 ? CR.c1 : r.ch === 2 ?
      CR.c2 : r.br ? CR.br : CR.g); }
    for (let i = 0; i < NR; i++) { const l = p.ln[i]; if (!l || l[0] >= n || l[1] >= n) { hide(lnIM, i); continue; } seg(lnIM, i, p.res[l[0]].p, p.res[l[1]].p, l[2] ? 0.03 : 0.018); lnIM.setColorAt(i,
      l[2] ? CR.l6 : CR.ln); }
    for (let i = 0; i < 100; i++) { const h = p.hb[i]; if (!h) { hide(hbIM, i); continue; } const a = p.res[h[0]].p, b = p.res[h[1]].p; seg(hbIM, i, vadd(a, [0.05, 0, 0]), vadd(b, [0.05, 0, 0]), 0.009); }
    const io = P.sug === "amy" && P.iod; for (let i = 0; i < 30; i++) { if (io && p.io[i]) put(ioIM, i, p.io[i], 1); else hide(ioIM, i); }
    core.visible = P.sug === "gly"; [resIM, lnIM, hbIM, ioIM].forEach(U);
  }
  function iodine() { const pk2 = POLY[P.sug]; tb.setColor(P.iod ? (pk2 ? pk2[2] : "#c2860a") : "#f1f5f9", P.iod ? 0.85 : 0.5); lbI.set(P.iod ? (pk2 ? `Иод: ${pk2[3]}` : "Иод: полисахарид биш — шар " +
    "хүрэн") : "Иодын сорил (I₂/KI нэмээгүй)"); }
  function labels() {
    const kd = KIND(P.sug), on = kd === "mono" && disp && disp.lbl;
    lbA.forEach((l, i) => l.show(on && i < 6 && X.size().w >= 560));
    const nar = X.size().w < 560; lbI.show(!nar); lbP.show(!nar); // нарийн дэлгэцэд захын шошго тасардаг
    if (P.sug === "unk") lbT.set(`Үл мэдэгдэх №${uq + 1}${nar ? "" : " — C₆H₁₂O₆"}`);
    else if (kd === "mono") lbT.set(`${P.form === "lin" ? "" : P.form === "a" ? "α-" : "β-"}${SUG[P.sug][0]}${nar ? "" : ` — ${P.form === "lin" ? "шугаман (нээлттэй) хэлбэр" : SUG[P.sug][1] === "a" ?
      "пираноз (6 гишүүнт)" : "фураноз (5 гишүүнт)"} · C₆H₁₂O₆`}`);
    else if (kd === "di") lbT.set(nar ? DIS[P.sug][0] : `${DIS[P.sug][0]} ${DIS[P.sug][1]} · C₁₂H₂₂O₁₁${lk[P.sug] ? "" : " — холбоо үүсээгүй"}`);
    else lbT.set(nar ? POLY[P.sug][0] : `${POLY[P.sug][0]}: ${POLY[P.sug][1]}`);
  }
  const _w = T ? new T.Vector3() : null;
  function placeLabels() {
    if (!disp || !disp.lbl || KIND(P.sug) !== "mono") return;
    for (let k = 1; k <= 6; k++) { const i = disp.A.findIndex((a) => a.nm === "C" + k); const l = lbA[k - 1]; if (i < 0) { l.show(false); continue; }
      const p = disp.A[i].p; _w.set(p[0], p[1], p[2]); molG.localToWorld(_w); l.pos[0] = _w.x + 0.42; l.pos[1] = _w.y + 0.12; l.pos[2] = _w.z; l.set("C" + k); }
  }
  function drawScreen() {
    if (!dirtyS) return; dirtyS = false; const a = aobs();
    pol.scr.set((c, W, H) => { txt(c, "Na D 589 нм · l = 2 дм", 14, 26, { f: F(20, 700), c: "#86efac" }); txt(c, run ? `t = ${nf(tm, 1)} мин` : "бэлэн", W - 14, 26, { f: F(20, 700), c: "#fde68a", a: "right" });
      txt(c, `α = ${sg(a, 2)}°`, W / 2, H * 0.52, { f: F(56, 800), c: "#7dffb2", a: "center" });
      txt(c, `[α] = ${sg(spec(), 1)}° · ${POL[pk][0]} · ${+P.c} г/100 мл · ${+P.T} °C`, W / 2, H - 22, { f: F(16, 700), c: "#a7f3d0", a: "center" }); });
    ndG.rotation.z = -a * D2R * 2;
  }
  function record() {
    if (!run) { X.note("Эхлээд «Уусгаж эхлүүлэх»-ийг дарж поляриметрт дээжээ хийнэ үү", true); return; }
    if (pts.length >= 40) { X.note("40 хэмжилтийн хязгаарт хүрлээ — «Тэнцвэр тооцоолох»", true); return; }
    if (pts.length && tm - pts[pts.length - 1][0] < 1) { X.note("Хэмжилтүүдийн хооронд дор хаяж 1 мин хүлээнэ үү", true); return; }
    const a = +(aobs() + rk(seed, 300 + pts.length)() * 0.04 - 0.02).toFixed(2), t = +tm.toFixed(1); pts.push([t, a]);
    X.row([POL[pk][0], t, a, +(a / (LT * conc())).toFixed(1)]); X.plot(0, t, a); X.step(2);
  }
  function doFit() {
    if (pts.length < 5 || pts[pts.length - 1][0] - pts[0][0] < 40) { X.note("Тохируулахад дор хаяж 5 хэмжилт, 40 минутаас урт хугацаа хэрэгтэй", true); return; }
    let best = null;
    for (let i = 0; i <= 90; i++) { const k = 0.002 * Math.pow(150, i / 90); let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
      for (const [t, y] of pts) { const x = Math.exp(-k * t); n++; sx += x; sy += y; sxx += x * x; sxy += x * y; }
      const den = n * sxx - sx * sx; if (Math.abs(den) < 1e-12) continue; const b = (n * sxy - sx * sy) / den, a = (sy - b * sx) / n; let sse = 0;
      for (const [t, y] of pts) sse += (y - a - b * Math.exp(-k * t)) ** 2; if (!best || sse < best.sse) best = { a, b, k, sse }; }
    if (!best) return; const e = POL[pk], aeq = best.a / (LT * conc()), xo = (e[1] - aeq) / (e[1] - e[3]), flat = Math.abs(best.b) < 0.15;
    fit = { aeq, k: flat ? 0 : best.k, beta: pk === "suc" ? NaN : 100 * (e[4] ? xo : 1 - xo), flat, a: best.a, b: best.b };
    const curve = []; const tmax = Math.max(60, pts[pts.length - 1][0]); for (let i = 0; i <= 14; i++) { const t = tmax * i / 14; curve.push([+t.toFixed(1), +(best.a + best.b * Math.exp(-best.k * t)).toFixed(3)]); }
    X.plotSet(1, curve); X.step(2);
    X.note(pk === "suc" ? `Сахароз: α тогтмол (${sg(best.a, 2)}°) — мутаротаци явагдахгүй` : `[α]тэнцвэр = ${sg(aeq, 1)}°, β-аномер ${nf(fit.beta, 1)}%, k = ${nf(fit.k * 1000, 1)}·10⁻³ мин⁻¹`);
  }
  function identify() {
    if (P.sug !== "unk") { X.note("«Бодис» сонголтоос «Үл мэдэгдэх моносахарид»-ыг сонгоно уу", true); return; }
    const u = UNK[unkIdx()], okk = P.guess === u[0]; idN++; if (okk) idOK++; X.step(4);
    X.note(okk ? `Зөв! ${u[1]}` : `Буруу — энэ нь ${u[1]} байлаа. C1/C4-ийн OH-ийн чиглэл, цагирагийн хэмжээг ажиглаарай`, !okk); uq++; build();
  }
  function conclude() {
    const e = POL[pk], refB = pk === "suc" ? NaN : 100 * (e[4] ? (e[1] - e[2]) / (e[1] - e[3]) : 1 - (e[1] - e[2]) / (e[1] - e[3])), span = pts.length ? pts[pts.length - 1][0] - pts[0][0] : 0;
    const accOK = fit ? (pk === "suc" ? (fit.flat ? 1 : 0) : clamp(1 - (Math.abs(fit.beta - refB) - 3) / 6, 0, 1)) : 0, nseen = [1, 2, 4, 8].filter((b) => seen & b).length;
    const R = score("Нүүрс усны бүтэц — дүгнэлт", [
      [morphed, 15, "Моносахаридын шугаман хэлбэрийг цагираг болгон хаасан (хагас ацеталь, аномер C1/C2)"],
      [links ? 1 : 0, 15, "Конденсацаар гликозидын холбоо үүсгэсэн (дисахарид + H₂O)"],
      [nseen / 4, 10, `Полисахаридын бүтэц харьцуулсан: ${nseen}/4`],
      [Math.min(1, pts.length / 6) * (span >= 60 ? 1 : 0.5), 20, `Поляриметрийн хэмжилт: ${pts.length} цэг, ${nf(span, 0)} мин`],
      [accOK, 20, pk === "suc" ? "Сахароз мутаротацигүйг баталсан (аномер нүүрстөрөгч чөлөөгүй)" : `β-аномерын хувь ${fit ? nf(fit.beta, 1) : "—"}% (лавлах ≈ ${nf(refB, 1)}%)`],
      [idN ? Math.min(1, idOK / 2) * (idOK / idN >= 0.6 ? 1 : 0.6) : 0, 20, `Таних дасгал: ${idOK}/${idN} зөв`],
    ], fit ? `Поляриметр: ${esc(e[0])}, [α]тэнцвэр = ${sg(fit.aeq, 1)}° (лавлах ${sg(e[2], 1)}°)${fit.k ? `, k = ${nf(fit.k * 1000, 1)}·10⁻³ мин⁻¹, t½ = ${nf(Math.LN2 / fit.k, 0)} мин (загвар ` +
      `${nf(Math.LN2 / kT(), 0)} мин)` : ""}.` : "Поляриметрийн тохируулга хийгээгүй.");
    X.result(R.html); X.step(5);
  }

  const I = {
    title: "Нүүрс усны 3D бүтэц: цагираг, гликозидын холбоо, полисахарид, мутаротаци",
    goal: "Глюкоз, галактоз, фруктозын <b>шугаман ба цагираг (α, β)</b> хэлбэрийг бүрэн атомын 3D загвараар харьцуулж цагираг хаах урвалыг ажиглах; <b>сахароз, лактозын гликозидын холбоог</b> " +
      "конденсацаар угсрах; амилоз, амилопектин, гликоген, целлюлозын бүтцийг (мушгиа, салаа, H-холбоо) харьцуулах; <b>поляриметрээр мутаротаци</b> хэмжиж α:β тэнцвэрийг тооцоолох; үл мэдэгдэх " +
      "моносахаридыг бүтцээр нь таних.",
    kit: ["Молекулын загварын эргэдэг тавцан (1 Å ≈ 0.5 дм)", "Поляриметр, натрийн чийдэн 589 нм, 2 дм хоолой", "Талст α-D-глюкоз, β-D-глюкоз, α-D-галактоз, α-лактоз, сахароз", "Аналитик жин, 25 мл " +
      "хэмжүүрийн колбо, нэрмэл ус", "I₂/KI уусмал (Люголь), сорьцны хоолой", "Цаг хэмжигч, термометр"],
    theory: "<p><b>Цагираг үүсэх:</b> альдогексозын C5–OH нь C1 карбонилд нэмэгдэж <b>хагас ацеталь</b> (пираноз, 6 гишүүнт), кетогексоз (фруктоз) C5–OH ба C2 — <b>хагас кетал</b> (фураноз, 5 гишүүнт) " +
      "үүсгэнэ. Шинэ хирал төв (аномер нүүрстөрөгч): Хоуорсын томьёонд OH доош — <b>α</b>, дээш (CH₂OH-тай нэг талд) — <b>β</b>. ⁴C₁ сандал хэлбэрт β-D-глюкозын бүх OH экваториал байдаг тул хамгийн " +
      "тогтвортой. Галактоз нь глюкозын C4 эпимер (C4–OH аксиал).</p>" +
      "<p><b>Гликозидын холбоо</b> — аномер OH ба өөр моносахаридын OH-ийн конденсац (− H₂O). Сахароз α(1→2)β: хоёр аномер нүүрстөрөгч хоёулаа холбогдсон → ангижруулдаггүй, мутаротацигүй. Лактоз " +
        "β(1→4): глюкозын C1 чөлөөтэй. Цардуул: <b>амилоз</b> α(1→4) мушгиа (6 үлдэгдэл/эргэлт, хөндийд I₅⁻ орж хар хөх), <b>амилопектин</b> + α(1→6) салаа ≈ 24–30 үлдэгдэл тутамд (~4–5%), " +
        "<b>гликоген</b> 8–12 тутамд (~8–10%), <b>целлюлоз</b> β(1→4) — үлдэгдэл бүр 180° эргэсэн шулуун гинж, гинж хооронд H-холбоо.</p>" +
      "<p><b>Мутаротаци:</b> уусмалд α ⇌ β (нээлттэй хэлбэрээр). Ажиглагдах эргэлт α = [α]·l·c (l — дм, c — г/мл); [α](t) = [α]<sub>тэнц</sub> + ([α]<sub>0</sub> − [α]<sub>тэнц</sub>)·e<sup>−kt</sup>, " +
        "k = k<sub>1</sub> + k<sub>−1</sub>. β хувь x<sub>β</sub> = ([α]<sub>α</sub> − [α]<sub>тэнц</sub>)/([α]<sub>α</sub> − [α]<sub>β</sub>). Лавлах хувийн эргэлт (589 нм, 20–25 °C): α-D-глюкоз " +
        "+112.2°, β +18.7°, тэнцвэр +52.7°; α-D-галактоз +150.7°, β +52.8°, тэнцвэр +80.2°; α-лактоз +89.4°, β +35°, тэнцвэр +52.3°; сахароз +66.5°. Хурдны тогтмол k(25 °C) = 0.015 мин⁻¹, " +
        "E<sub>a</sub> = 72 кДж/моль — <b>сургалтын утга</b>.</p>",
    safety: "Хамгаалах шил, бээлий өмсөнө. Натрийн чийдэн халдаг — хоолойг солихдоо унтрааж хөргөнө. Поляриметрийн хоолойд агаарын бөмбөлөг үлдээхгүй, шилэн цонхыг зурахгүй цэвэрлэнэ. Иод (Люголь) " +
      "арьс, хувцсыг будаж, цочроодог — дуслаар хэрэглэж, асгарсныг натрийн тиосульфатаар арилгана. Элсэн чихрийн уусмалыг лабораторид амсахгүй.",
    steps: ["Моносахаридыг шугаман хэлбэрээс «Цагираг хаах»-аар α/β цагираг болго, C1-ийн OH-ийн чиглэлийг харьцуул", "Сахароз эсвэл лактозыг сонгож «Гликозидын холбоо үүсгэх» — H₂O ялгарахыг ажигла",
      "Талстыг уусгаж поляриметрт хийн 3 мин тутам α-г бүртгэ (≥ 6 цэг, ≥ 60 мин), «Тэнцвэр тооцоолох»", "Амилоз, амилопектин, гликоген, целлюлозыг харьцуулж иодын сорил хий", "Үл мэдэгдэх " +
      "моносахаридыг C1/C4-ийн OH, цагирагийн хэмжээгээр таниж «Таних — шалгах»", "«Дүгнэлт» — оноо, лавлах утгатай харьцуулалт"],
    params: [
      { k: "sug", n: "Бодис / загвар", opts: [["glc", "D-глюкоз"], ["gal", "D-галактоз"], ["fru", "D-фруктоз"], ["suc", "Сахароз (дисахарид)"], ["lac", "Лактоз (дисахарид)"], ["amy", "Амилоз"],
        ["amp", "Амилопектин"], ["gly", "Гликоген"], ["cel", "Целлюлоз"], ["unk", "Үл мэдэгдэх моносахарид (таних)"]], v: "glc" },
      { k: "form", n: "Моносахаридын хэлбэр", opts: [["lin", "Шугаман (нээлттэй гинж)"], ["a", "α-цагираг"], ["b", "β-цагираг"]], v: "lin" },
      { k: "iod", n: "Иод (I₂/KI) нэмэх", bool: true, v: false },
      { k: "pol", n: "Поляриметрийн дээж", opts: [["aglc", "α-D-глюкоз"], ["bglc", "β-D-глюкоз"], ["agal", "α-D-галактоз"], ["alac", "α-лактоз"], ["suc", "Сахароз"]], v: "aglc" },
      { k: "c", n: "Концентраци c", u: "г/100 мл", min: 2, max: 20, step: 1, v: 10 },
      { k: "T", n: "Температур", u: "°C", min: 15, max: 35, step: 1, v: 25 },
      { k: "guess", n: "Таних хариулт", opts: UNK.map((u) => [u[0], u[1]]), v: "aglc" },
    ],
    actions: [{ k: "morph", n: "Цагираг хаах / нээх", icon: "play" }, { k: "link", n: "Гликозидын холбоо үүсгэх", icon: "zap" }, { k: "start", n: "Уусгаж эхлүүлэх (поляриметр)", icon: "drop" },
      { k: "rec", n: "α бүртгэх", icon: "rec" }, { k: "fit", n: "Тэнцвэр тооцоолох", icon: "board" }, { k: "id", n: "Таних — шалгах", icon: "check" }, { k: "chk", n: "Дүгнэлт", icon: "check", pri: true }],
    chart: { x: "t, мин", y: "α, °", type: "both", series: [{ n: "Хэмжсэн α", c: "#2563eb" }, { n: "Экспоненц тохируулга", c: "#e11d48" }] },
    cols: ["Дээж", "t, мин", "α, °", "[α], °"],
    view: { pos: [0.4, 7.6, 17.2], target: [0, 2.4, 0] },
    reset() { seed = newSeed(); uq = 0; idN = 0; idOK = 0; run = false; tm = 0; pts = []; fit = null; pk = P.pol; morphed = false; links = 0; seen = 0; lk = { suc: 0, lac: 0 }; X.clearRows();
      X.plotClear(); X.result(null); build(); },
    onParam(k) {
      if (k === "sug" || k === "form") { if (k === "form" && KIND(P.sug) !== "mono") X.note("Хэлбэр зөвхөн моносахаридад хамаарна"); build(); if (k === "sug" && KIND(P.sug) === "poly") X.step(3); }
      else if (k === "iod") { iodine(); if (poly) drawPoly(); if (P.iod) X.step(3); }
      else if (k === "pol") { if (!run) pk = P.pol; else X.note("Хэмжилт явагдаж байна — шинэ дээжийг «Уусгаж эхлүүлэх»-ээр эхлүүлнэ"); dirtyS = true; }
      else dirtyS = true;
    },
    onAction(k) {
      if (k === "morph") { const s = P.sug; if (!SUG[s]) { X.note("Цагираг хаах — D-глюкоз, D-галактоз, D-фруктозыг сонгоно уу", true); return; }
        const to = P.form === "lin" ? "a" : "lin", from = P.form; X.setParam("form", to); startMorph(s, from, to); curKey = s + "|" + to + "|" + uq; labels(); if (to !== "lin") { morphed = true; X.step(0); } }
      else if (k === "link") { const s = P.sug; if (!DIS[s]) { X.note("Сахароз эсвэл лактозыг сонгоно уу", true); return; } if (lk[s]) { setDi(s, false); lk[s] = 0; labels(); return; }
        if (!disp || !disp.D) setDi(s, false); anim = { k: "link", t: 0, s }; }
      else if (k === "start") { pk = P.pol; run = true; tm = 0; pts = []; fit = null; X.clearRows(); X.plotClear(); bk.setLevel(0.6); dirtyS = true; X.note(`${POL[pk][0]}: ${+P.c} г/100 мл уусмал ` +
        `бэлтгэж хоолойд хийлээ — цаг эхэллээ`); }
      else if (k === "rec") record();
      else if (k === "fit") doFit();
      else if (k === "id") identify();
      else if (k === "chk") conclude();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); piv.rotation.y += dt * 0.25; wfx.tick(dt);
      if (anim && disp) { anim.t += dt / 1.6; const s = Math.min(1, anim.t);
        if (anim.k === "morph") { const e = smooth(s); disp.A.forEach((a, i) => { const p0 = anim.P0[i], p1 = anim.P1[i], m = vlerp(p0, p1, e), bump = Math.sin(Math.PI * e) * 0.6; a.p = [m[0] * (1 +
          bump * 0.15), m[1], m[2] + bump * 0.3]; a.hl = e > 0.75 && a.nm === anim.an && disp.form !== "lin"; });
          if (s > 0.75 && disp.B !== anim.B1) disp.B = anim.B1; }
        else { applyDi(s); if (s >= 0.85 && !anim.w) { anim.w = 1; const D = disp.D; _w.set(...disp.A[D.link[0]].p); molG.localToWorld(_w); wfx.go([_w.x, _w.y, _w.z]); } }
        mr.draw(disp.A, disp.B);
        if (s >= 1) { if (anim.k === "link") { lk[anim.s] = 1; links++; X.step(1); X.note(`${DIS[anim.s][0]}: ${DIS[anim.s][8]}`); labels(); } anim = null; } }
      if (run) { tm = Math.min(240, tm + dt * SPD); if (tm >= 240) run = false; dirtyS = true; }
      placeLabels(); if (g4(dt)) drawScreen();
    },
    read() {
      const kd = KIND(P.sug);
      const model = P.sug === "unk" ? "Үл мэдэгдэх №" + (uq + 1) : kd === "mono" ? `${SUG[P.sug][0]} (${P.form === "lin" ? "шугаман" : P.form === "a" ? "α" : "β"})` : kd === "di" ? DIS[P.sug][0] : POLY[P.sug][0];
      const Mm = kd === "poly" ? (poly ? 162.14 * poly.res.length + 18.02 : NaN) : kd === "di" ? 342.30 : 180.16;
      return [["Загвар", model], ["Молийн масс (загвар)", nf(Mm, Mm > 1000 ? 0 : 2), "г/моль"],
        ["Аномер OH", kd === "mono" ? (P.sug === "unk" ? "? (ажиглаж тодорхойл)" : P.form === "lin" ? "карбонил (цагираггүй)" : P.form === "a" ? "доош — α" : "дээш — β") : kd === "di" ? (lk[P.sug] ?
          "гликозидын холбоонд" : "чөлөөтэй") : "—"],
        ["Салааны цэг", poly ? `${poly.nbr} · ${nf(100 * poly.nbr / Math.max(1, poly.res.length), 1)}%` : "—"],
        ["Поляриметр t", nf(tm, 1), "мин"], ["α ажиглагдсан", sg(aobs(), 2), "°"], ["[α] (загвар)", sg(spec(), 1), "°"],
        ["β-аномер (тооцоолсон)", fit && Number.isFinite(fit.beta) ? nf(fit.beta, 1) : "—", "%"], ["Таних", `${idOK}/${idN}`]];
    },
    busy: () => run || !!anim,
    snap: () => ({ seed, uq, idN, idOK, run, tm: +tm.toFixed(3), pts: pts.slice(-40), fit: fit ? [+fit.aeq.toFixed(3), +fit.k.toFixed(6), Number.isFinite(fit.beta) ? +fit.beta.toFixed(3) : -1,
      fit.flat ? 1 : 0, +fit.a.toFixed(4), +fit.b.toFixed(4)] : null,
      pk, mo: morphed, links, seen, lk: [lk.suc, lk.lac] }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = num(s.seed, 1, 4294967295, 1) >>> 0; uq = num(s.uq, 0, 1e4, 0) | 0; idN = num(s.idN, 0, 1e4, 0) | 0; idOK = Math.min(idN, num(s.idOK, 0, 1e4, 0) | 0); run = s.run === true; tm = num(s.tm, 0, 240, 0);
      pts = Array.isArray(s.pts) ? s.pts.slice(-40).filter((q) => Array.isArray(q) && q.length >= 2).map((q) => [num(q[0], 0, 240, 0), num(q[1], -100, 100, 0)]) : [];
      pk = oneOf(s.pk, Object.keys(POL), "aglc"); morphed = s.mo === true; links = num(s.links, 0, 1e4, 0) | 0; seen = num(s.seen, 0, 15, 0) & 15;
      const l2 = Array.isArray(s.lk) ? s.lk : []; lk = { suc: l2[0] ? 1 : 0, lac: l2[1] ? 1 : 0 };
      const f = Array.isArray(s.fit) ? s.fit : null; fit = f ? { aeq: num(f[0], -500, 500, 0), k: num(f[1], 0, 1, 0), beta: num(f[2], -1, 100, -1) < 0 ? NaN : num(f[2], 0, 100, 0), flat: f[3] === 1,
        a: num(f[4], -100, 100, 0), b: num(f[5], -100, 100, 0) } : null;
      build(); dirtyS = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= prot — пептидийн холбоо, уургийн бүтцийн 4 түвшин, CD-гээр денатураци ======================= */
M.prot = (X) => {
  t3(); const P = X.p, lo = LOW(), MAXR = 16, MX = [-1.8, 3.7, -0.7];
  // [нэр, 3 үсэг, M г/моль, ангилал, R бүлгийн хэмжээ] — h гидрофоб, p туйлт, a хүчиллэг, b суурилаг, c цистеин, g глицин
  const AA = { G: ["Глицин", "Gly", 75.07, "g", 0], A: ["Аланин", "Ala", 89.09, "h", 0], V: ["Валин", "Val", 117.15, "h", 1.0], L: ["Лейцин", "Leu", 131.17, "h", 1.2], F: ["Фенилаланин", "Phe", 165.19, "h", 1.45],
    S: ["Серин", "Ser", 105.09, "p", 0.75], C: ["Цистеин", "Cys", 121.16, "c", 0.85], D: ["Аспарагины хүчил", "Asp", 133.10, "a", 1.0], E: ["Глутамины хүчил", "Glu", 147.13, "a", 1.15], K: ["Лизин",
      "Lys", 146.19, "b", 1.3] };
  const CLS = { h: ["#f59e0b", "гидрофоб"], p: ["#22c55e", "туйлт"], a: ["#ef4444", "хүчиллэг (−)"], b: ["#3b82f6", "суурилаг (+)"], c: ["#facc15", "цистеин (–SH)"], g: ["#e5e7eb", "глицин"] };
  const CC = {}; for (const k in CLS) CC[k] = X.col(CLS[k][0]);
  const SSN = { helix: "α-мушгиа", sheet: "β-давхарга (үс хавчаар)", coil: "санамсаргүй ороомог" }, LVN = { 1: "Анхдагч", 2: "Хоёрдогч", 3: "Гуравдагч", 4: "Дөрөвдөгч" };
  const COIL = [[-65, -40], [-120, 130], [-75, 145], [-90, 0], [-150, 160], [60, 40]];

  /* ---- геометр: NeRF ---- */
  function nerf(a, b, c, l, th, ph) { const bc = vnorm(vsub(c, b)), n = vnorm(vcross(vsub(b, a), bc)), m = vcross(n, bc);
    return vadd(c, vadd(vadd(vmul(bc, -l * Math.cos(th)), vmul(m, l * Math.sin(th) * Math.cos(ph))), vmul(n, l * Math.sin(th) * Math.sin(ph)))); }
  function backbone(phi, psi) {
    const R = []; let N = [0, 0, 0], CA = [1.458, 0, 0], C = vadd(CA, vmul([Math.cos(69 * D2R), Math.sin(69 * D2R), 0], 1.525));
    for (let i = 0; i < phi.length; i++) { if (i) { const p = R[i - 1]; N = nerf(p.N, p.CA, p.C, 1.329, 116.2 * D2R, psi[i - 1] * D2R); CA = nerf(p.CA, p.C, N, 1.458, 121.7 * D2R, Math.PI);
      C = nerf(p.C, N, CA, 1.525, 111.2 * D2R, phi[i] * D2R); }
      R.push({ N, CA, C }); }
    const l = R[R.length - 1]; R.nx = nerf(l.N, l.CA, l.C, 1.329, 116.2 * D2R, psi[psi.length - 1] * D2R); return R;
  }
  function finish(R) { // O, H (амидын хавтгайд), CB (L-хэлбэр)
    R.forEach((r, i) => { const nx = i < R.length - 1 ? R[i + 1].N : R.nx || vadd(r.C, vsub(r.C, r.CA));
      r.O = vadd(r.C, vmul(vnorm(vadd(vnorm(vsub(r.C, r.CA)), vnorm(vsub(r.C, nx)))), 1.231));
      r.H = i ? vadd(r.N, vmul(vnorm(vadd(vnorm(vsub(r.N, R[i - 1].C)), vnorm(vsub(r.N, r.CA)))), 1.01)) : null;
      const b = vsub(r.CA, r.N), c = vsub(r.C, r.CA), a = vcross(b, c); r.CB = vadd(r.CA, vadd(vadd(vmul(a, -0.58273431), vmul(b, 0.56802827)), vmul(c, -0.54067466))); });
    return R;
  }
  const mean = (ps) => vmul(ps.reduce((s, p) => vadd(s, p), [0, 0, 0]), 1 / Math.max(1, ps.length));
  function recenter(R, flat) { // төв — 0, гинжийн ерөнхий чиглэл — x тэнхлэг (flat: β-давхаргын хавтгай камер руу)
    const ca = R.map((r) => r.CA), c = mean(ca), k = Math.min(4, Math.max(1, ca.length >> 1)), d = vsub(mean(ca.slice(-k)), mean(ca.slice(0, k)));
    const q = flat ? new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2) : vlen(d) > 1 ? new T.Quaternion().setFromUnitVectors(new T.Vector3(...vnorm(d)), new T.Vector3(1, 0,
      0)) : new T.Quaternion(), v = new T.Vector3();
    R.forEach((r) => ["N", "CA", "C", "O", "H", "CB"].forEach((k2) => { if (r[k2]) { v.set(...vsub(r[k2], c)).applyQuaternion(q); r[k2] = [v.x, v.y, v.z]; } })); return R; }
  const xf = (r, f) => { const o = {}; ["N", "CA", "C"].forEach((k) => (o[k] = f(r[k]))); return o; };
  // β үс хавчаар: β-гинжийг 180° эргүүлж хуулбарлан, H-холбооны тоо хамгийн их байрлалыг хайна (2 үлдэгдлийн эргэлт)
  function hairpin(n) {
    const m = Math.floor((n - 2) / 2), ms = n - 2 - m, S = finish(backbone(Array(ms).fill(-139), Array(ms).fill(135)));
    const x = vnorm(vsub(S[ms - 1].CA, S[0].CA)); let y = [0, 0, 0]; S.forEach((r, i) => { y = vadd(y, vmul(vsub(r.CB, r.CA), i % 2 ? -1 : 1)); });
    y = vnorm(vsub(y, vmul(x, vdot(y, x)))); const z = vcross(x, y), o = S[0].CA, loc = (p) => { const d = vsub(p, o); return [vdot(d, x), vdot(d, y), vdot(d, z)]; };
    const SL = S.map((r) => ({ N: loc(r.N), CA: loc(r.CA), C: loc(r.C), O: loc(r.O) })), Lx = SL[m - 1].CA[0];
    let best = null;
    for (let dx = Lx - 2; dx <= Lx + 4; dx += 0.2) for (const sgn of [-1, 1]) for (let dz = 4.2; dz <= 5.6; dz += 0.2) {
      const cp = (p) => [-p[0] + dx, p[1], -p[2] + sgn * dz]; let hb = 0;
      for (let i = 0; i < m; i++) for (let j = 0; j < ms; j++) { const d1 = vdist(SL[i].O, cp(SL[j].N)), d2 = vdist(cp(SL[j].O), SL[i].N); if (d1 > 2.6 && d1 < 3.3) hb++; if (d2 > 2.6 && d2 < 3.3) hb++; }
      if (!best || hb > best.hb) best = { hb, dx, dz: sgn * dz }; }
    const cp = (p) => [-p[0] + best.dx, p[1], -p[2] + best.dz], R = SL.slice(0, m).map((r) => ({ N: r.N, CA: r.CA, C: r.C }));
    const A = SL[m - 1].C, Bn = cp(SL[0].N), ctl = vadd(vmul(vadd(A, Bn), 0.5), [4.2, 0, 0]), bz = (t) => vadd(vadd(vmul(A, (1 - t) ** 2), vmul(ctl, 2 * t * (1 - t))), vmul(Bn, t * t));
    for (let k = 0; k < 2; k++) R.push({ N: bz((3 * k + 1) / 7), CA: bz((3 * k + 2) / 7), C: bz((3 * k + 3) / 7) });
    for (let j = 0; j < ms; j++) R.push(xf(SL[j], cp));
    R.nx = vadd(R[n - 1].C, vsub(R[n - 1].C, R[n - 1].CA)); return finish(R);
  }
  function geo(seq, ss, lv, sk) {
    const n = seq.length; if (lv === 2 && ss === "sheet" && n >= 6) return recenter(hairpin(n), true);
    const r = rk(seed, sk), phi = [], psi = [];
    for (let i = 0; i < n; i++) { const a = lv === 1 ? [-180, 180] : lv === 0 ? COIL[Math.floor(r() * 5)] : ss === "helix" ? [-57, -47] : ss === "sheet" ? [-139, 135] :
      COIL[Math.floor(r() * (seq[i] === "G" ? 6 : 5))]; phi.push(a[0]); psi.push(a[1]); }
    return recenter(finish(backbone(phi, psi)));
  }
  function atomsOf(R, seq) {
    const A = [], B = [], ix = []; let nh = 0;
    R.forEach((r, i) => { const t = AA[seq[i]], o = {}, ad = (e, p, ex) => A.push(Object.assign({ e, p }, ex || {})) - 1;
      o.N = ad("N", r.N); o.CA = ad("C", r.CA); o.C = ad("C", r.C); o.O = ad("O", r.O); if (r.H) o.H = ad("H", r.H);
      if (t[3] === "g") o.CB = ad("H", vadd(r.CA, vmul(vnorm(vsub(r.CB, r.CA)), 1.09)));
      else { o.CB = ad("C", r.CB); if (t[4] > 0) o.R = ad("R", vadd(r.CB, vmul(vnorm(vsub(r.CB, r.CA)), 0.9 + t[4] * 0.6)), { c: CC[t[3]], big: 0.9 + t[4] * 0.55 }); }
      B.push([o.N, o.CA], [o.CA, o.C], [o.C, o.O, 2], [o.CA, o.CB]); if (o.H != null) B.push([o.N, o.H]); if (o.R != null) B.push([o.CB, o.R]);
      if (i) B.push([ix[i - 1].C, o.N, 1, 1]); ix.push(o); });
    for (let i = 0; i < R.length; i++) for (let j = 0; j < R.length; j++) { if (Math.abs(i - j) < 3 || ix[j].H == null) continue; const d = vdist(R[i].O, R[j].N); if (d > 2.5 && d < 3.45) {
      B.push([ix[i].O, ix[j].H, 9]); nh++; } }
    return { A, B, ix, nh };
  }
  // 3 мушгиат домэйн (41 үлдэгдэл): цөм рүү харсан үлдэгдэл — гидрофоб, гадаргуу — цэнэгтэй/туйлт; S–S ба давсны гүүр геометрээс
  function domain() {
    const H = finish(backbone(Array(11).fill(-57), Array(11).fill(-47))), ca = H.map((r) => r.CA), cen = mean(ca), ax = vnorm(vsub(mean(ca.slice(7)), mean(ca.slice(0, 4))));
    const xh = perpOf(ax), zh = vcross(xh, ax), loc = (p) => { const d = vsub(p, cen); return [vdot(d, xh), vdot(d, ax), vdot(d, zh)]; }, hl = H.map((r) => ({ CA: loc(r.CA), CB: loc(r.CB) }));
    const res = [], RR = 6.6, r = rk(seed, 41);
    for (let k = 0; k < 3; k++) { const th = k * TAU / 3, up = k % 2 === 0, off = [RR * Math.cos(th), 0, RR * Math.sin(th)];
      const tr = (p) => vadd(vrot(up ? p : [p[0], -p[1], -p[2]], [0, 1, 0], k * 1.3), off);
      if (k) { const a = res[res.length - 1].CA, b = tr(hl[0].CA), sgn = up ? -1 : 1; for (let j = 1; j <= 4; j++) { const t = j / 5, p = vadd(vlerp(a, b, t), [0, sgn * 4 * Math.sin(Math.PI * t), 0]);
        res.push({ CA: p, dir: vnorm([p[0], sgn * 0.5, p[2]]), loop: 1, h: k }); } }
      hl.forEach((q) => { const CA = tr(q.CA), CB = tr(q.CB); res.push({ CA, dir: vnorm(vsub(CB, CA)), loop: 0, h: k }); }); }
    res.forEach((q) => { const hz = vnorm([q.dir[0], 0, q.dir[2]]), inw = vnorm([-q.CA[0], 0, -q.CA[2]]); q.core = !q.loop && vdot(hz, inw) > 0.3;
      q.t = q.loop ? "GSDG"[Math.floor(r() * 4)] : q.core ? "LVFAL"[Math.floor(r() * 5)] : "KESDE"[Math.floor(r() * 5)]; });
    let ss = null; for (let i = 0; i < res.length; i++) for (let j = i + 9; j < res.length; j++) { const a = res[i], b = res[j]; if (!a.core || !b.core || a.h === b.h) continue; const d = vdist(a.CA,
      b.CA); if (!ss || d < ss.d) ss = { i, j, d }; }
    if (ss) { res[ss.i].t = "C"; res[ss.j].t = "C"; }
    const sb = []; for (let pass = 0; pass < 2; pass++) { let b0 = null; for (let i = 0; i < res.length; i++) for (let j = 0; j < res.length; j++) { const a = res[i], b = res[j];
      if (a.core || b.core || a.loop || b.loop || a.h === b.h || sb.some((s) => s.includes(i) || s.includes(j))) continue; const d = vdist(a.CA, b.CA); if (d > 6 && (!b0 || d < b0.d)) b0 = { i, j, d }; }
      if (b0) { res[b0.i].t = "K"; res[b0.j].t = "E"; sb.push([b0.i, b0.j]); } }
    res.forEach((q) => { q.bd = vadd(q.CA, vmul(q.dir, 1.9 + AA[q.t][4] * 0.8)); });
    const r2 = rk(seed, 42), U = []; let p = res[0].CA.slice(), d = [0, 1, 0];
    res.forEach(() => { d = vnorm(vadd(d, [r2.g() * 0.9, r2.g() * 0.9, r2.g() * 0.9])); p = vadd(p, vmul(d, 3.8)); U.push(p); });
    const uc = mean(U); return { res, ss: ss ? [ss.i, ss.j] : null, sb, U: U.map((q, i) => ({ CA: vsub(q, uc), bd: vadd(vsub(q, uc), vmul(vnorm([r2.g(), r2.g(), r2.g()]), 2.2)) })) };
  }

  /* ---- 3D тайз ---- */
  turntable(X, MX[0], MX[2]);
  const piv = new T.Group(); piv.position.set(...MX); X.g.add(piv); const pg = new T.Group(); piv.add(pg);
  const mr = molR(X, pg, MAXR * 7 + 4, MAXR * 9 + 40); X.tag(mr.am, "Атом: N — хөх, O — улаан, C — хар, H — цагаан; том бөмбөг — R бүлэг (өнгө — ангилал); шар — пептидийн холбоо; цэнхэр — H-холбоо");
  const dg = new T.Group(); piv.add(dg); const ND = 4 * 41;
  const trIM = imesh(X, unitCyl(8), own(X, "#ffffff", { r: 0.45 }), ND, dg), bdIM = imesh(X, new T.SphereGeometry(1, lo ? 10 : 14, lo ? 8 : 10), own(X, "#ffffff", { r: 0.35 }), ND, dg);
  const xbIM = imesh(X, unitCyl(6), own(X, "#ffffff", { e: "#ffffff", ei: 0.25 }), 16, dg);
  X.tag(trIM, "Cα нуруу (гинжийн мөр); өнгө — дэд нэгж"); X.tag(bdIM, "R бүлэг: улбар шар — гидрофоб цөм, улаан — хүчиллэг, хөх — суурилаг, ногоон — туйлт, шар — цистеин"); X.tag(xbIM, "Шар — " +
    "дисульфидын гүүр (S–S), ягаан — давсны гүүр (–COO⁻ ⋯ H₃N⁺–)");
  const coreS = X.sphere(1, "#fb923c", { op: 0.16 }); dg.add(coreS); X.tag(coreS, "Гидрофоб цөм");
  const SUBC = [X.col("#f43f5e"), X.col("#38bdf8"), X.col("#fb7185"), X.col("#0ea5e9")], SSC = X.col("#facc15"), SBC = X.col("#d946ef");
  const wfx = waterFx(X);
  // амин хүчлийн тавиур
  X.add(X.rbox(2.6, 0.18, 1.2, 0.05, "#e2e8f0"), -5.7, 0, 1.7); const tray = imesh(X, new T.SphereGeometry(0.16, 14, 10), own(X, "#ffffff", { r: 0.4 }), 10);
  Object.keys(AA).forEach((k, i) => { put(tray, i, [-6.7 + (i % 5) * 0.5, 0.34, 1.45 + Math.floor(i / 5) * 0.5], 1); tray.setColorAt(i, CC[AA[k][3]]); }); U(tray); X.tag(tray, "Амин хүчлүүд: G A V L F " +
    "S C D E K (өнгө — R бүлгийн ангилал)");
  X.add(X.bottle({ label: "Мочевин 8 M", color: "#e5e7eb", amber: false, h: 1.1, r: 0.3 }), 1.6, 0, 2.2); X.add(X.bottle({ label: "Буфер", color: "#0e7490", h: 0.95, r: 0.26 }), 2.4, 0, 2.4);
  // CD спектрополяриметр
  const cd = X.device({ w: 3.0, h: 1.3, d: 1.7, color: "#e5e7eb", screen: { w: 1.6, h: 0.62, x: 0.55, y: 0.78, px: 420, bg: "#05121f", fg: "#93c5fd" }, label: "CD · 222 нм", labelY: 0.2 }); X.add(cd.g, 4.9, 0, 0.5);
  X.tag(cd.g, "Дугуй туйлшралын дихроизм (CD) спектрополяриметр — 222 нм дээр α-мушгианы дохио");
  const pel = X.add(X.box(0.7, 0.35, 0.7, "#334155", { m: 0.4 }), 4.1, 1.3, 0.5); X.tag(pel, "Пельтье халаагуур/хөргүүр — кюветийн температур");
  const cuv = X.vessel("cyl", { r: 0.12, h: 0.7, color: "#bae6fd", level: 0.7, op: 0.5 }); X.add(cuv.g, 4.1, 1.5, 0.5); X.tag(cuv.g, "Кварц кювет (1 мм) — уургийн уусмал");
  const lbT = X.label("", [MX[0], 6.5, MX[2]], { cls: "big" }), lbN = X.label("N-төгсгөл", [0, 0, 0]), lbC = X.label("C-төгсгөл", [0, 0, 0]); X.label("CD спектрополяриметр", [4.9, 2.6, 0.5]);

  /* ---- төлөв ---- */
  let seed = 1, seq = "A", pts = [], fitR = null, meas = [], lv3 = 0, Tc = 25, dom = null, cur = null, anim = null, dirtyS = true, nhb = 0, sq = 0;
  const g4 = gate(4), _w = new T.Vector3();
  const prot = () => { const r = rk(seed, 7); return { Tm: 52 + 18 * r(), dH: 280e3 + 180e3 * r(), dCp: 6e3, m: 9e3 + 5e3 * r(), ph0: 6.5 + r() }; };
  let PR = prot();
  const TmEff = (ph = +P.ph) => PR.Tm - 0.9 * (ph - PR.ph0) ** 2;
  function fu(Tk = Tc, u = +P.urea, ph = +P.ph) { const T0 = TmEff(ph) + 273.15, Tk2 = Tk + 273.15, dG = PR.dH * (1 - Tk2 / T0) + PR.dCp * (Tk2 - T0 - Tk2 * Math.log(Tk2 / T0)) - PR.m * u;
    return 1 / (1 + Math.exp(clamp(dG / (RG * Tk2), -50, 50))); }
  function tmApp(u, ph) { let a = -30, b = 160; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (fu(m, u, ph) < 0.5) a = m; else b = m; } return (a + b) / 2; }
  const theta = (Tk = Tc) => { const f = fu(Tk); return (1 - f) * (-18 - 0.03 * (Tk - 25)) + f * (-3.5 + 0.01 * (Tk - 25)); };
  const mass = () => [...seq].reduce((s, c) => s + AA[c][2], 0) - 18.02 * (seq.length - 1);
  const charge = () => [...seq].reduce((s, c) => s + (AA[c][3] === "a" ? -1 : AA[c][3] === "b" ? 1 : 0), 0);
  const lvl = () => +P.lvl;

  function build(addAnim) {
    const L = lvl(); pg.visible = L <= 2; dg.visible = L >= 3;
    if (L <= 2) { const F = atomsOf(geo(seq, P.ss, L, 100 + seq.length), seq), Uc = atomsOf(geo(seq, "coil", 0, 500 + seq.length), seq); nhb = F.nh;
      cur = { A: F.A.map((a) => Object.assign({}, a, { p: a.p.slice() })), F: F.A.map((a) => a.p), Uc: Uc.A.map((a) => a.p), B: F.B, Bu: Uc.B.filter((b) => b[2] !== 9), ix: F.ix };
      let rad = 1; cur.F.forEach((p) => { rad = Math.max(rad, vlen(p)); }); pg.scale.setScalar(Math.min(0.3, 3.3 / rad));
      if (addAnim && seq.length > 1) { const o = cur.ix[seq.length - 1], dir = vnorm(vsub(cur.F[o.CA], cur.F[cur.ix[seq.length - 2].CA])); anim = { t: 0, from: o.N, off: vmul(dir, 7), pb:
        cur.B.findIndex((b) => b[0] === cur.ix[seq.length - 2].C && b[1] === o.N), w: 0 }; }
    } else { if (!dom) dom = domain(); if (L === 4) lv3 |= 2; else lv3 |= 1; if (lv3 === 3) X.step(2); }
    lbT.set(`${LVN[L]} бүтэц${L === 2 ? " — " + SSN[P.ss] : L === 3 ? " — 3 мушгиат домэйн" : L === 4 ? " — α₂β₂ тетрамер" : ""}${X.size().w < 560 ? "" : L <= 2 ? ` · ${seq.length} үлдэгдэл` : " (жишээ загвар)"}`);
    draw(); dirtyS = true;
  }
  function draw() {
    const f = smooth(fu()), L = lvl();
    if (L <= 2 && cur) {
      const a0 = anim ? smooth(Math.min(1, anim.t)) : 1;
      cur.A.forEach((a, i) => { const p = vlerp(cur.F[i], cur.Uc[i], f); a.p = anim && i >= anim.from ? vadd(p, vmul(anim.off, 1 - a0)) : p; });
      const B = f > 0.5 ? cur.Bu : cur.B; mr.draw(cur.A, anim && a0 < 0.8 ? B.filter((_, k) => k !== anim.pb) : B);
      const n0 = cur.A[cur.ix[0].N].p, c1 = cur.A[cur.ix[seq.length - 1].C].p, nar = X.size().w < 560;
      lbN.show(!nar); lbC.show(!nar && seq.length > 1); setL(lbN, n0, pg); setL(lbC, c1, pg); return;
    }
    lbN.show(false); lbC.show(false); if (!dom) return;
    const nS = L === 4 ? 4 : 1, sc = L === 4 ? 0.085 : 0.15; dg.scale.setScalar(sc); let k = 0, kx = 0;
    for (let s = 0; s < nS; s++) { const ang = s * Math.PI / 2, off = L === 4 ? [Math.cos(ang + 0.785) * 17, (s % 2 ? 1 : -1) * 4, Math.sin(ang + 0.785) * 17] : [0, 0, 0];
      const tf = (p) => vadd(vrot(p, [0, 1, 0], -ang + (s % 2 ? Math.PI : 0)), off), Q = dom.res.map((q, i) => ({ CA: tf(vlerp(q.CA, dom.U[i].CA, f)), bd: tf(vlerp(q.bd, dom.U[i].bd, f)) }));
      Q.forEach((q, i) => { if (i) { seg(trIM, k, Q[i - 1].CA, q.CA, 0.55); trIM.setColorAt(k, SUBC[s]); } else hide(trIM, k);
        const r = dom.res[i]; put(bdIM, k, q.bd, 0.75 + AA[r.t][4] * 0.35); bdIM.setColorAt(k, CC[AA[r.t][3]]); k++; });
      if (dom.ss) { seg(xbIM, kx, Q[dom.ss[0]].bd, Q[dom.ss[1]].bd, f > 0.5 ? 0.001 : 0.35); xbIM.setColorAt(kx++, SSC); }
      dom.sb.forEach(([i, j]) => { seg(xbIM, kx, Q[i].bd, Q[j].bd, f > 0.5 ? 0.001 : 0.18); xbIM.setColorAt(kx++, SBC); }); }
    for (; k < ND; k++) { hide(trIM, k); hide(bdIM, k); } for (; kx < 16; kx++) hide(xbIM, kx); [trIM, bdIM, xbIM].forEach(U);
    coreS.visible = L === 3 && f < 0.5; coreS.scale.setScalar(5.5);
  }
  function setL(l, p, par) { _w.set(p[0], p[1], p[2]); par.localToWorld(_w); l.pos[0] = _w.x; l.pos[1] = _w.y + 0.25; l.pos[2] = _w.z; }
  function addRes() {
    if (lvl() > 2) { X.setParam("lvl", 2); }
    if (seq.length >= MAXR) { X.note(`Гинжийн урт ${MAXR} үлдэгдлээр хязгаарлагдана`, true); return; }
    seq += P.aa; sq++; build(true); X.step(0); X.note(`${AA[P.aa][0]} (${AA[P.aa][1]}) нэмэгдлээ: –COOH + H₂N– → –CO–NH– (пептидийн холбоо) + H₂O`);
  }
  function measure() {
    if (lvl() !== 2 || !cur || seq.length < 5) { X.note("Хэмжихэд «Хоёрдогч» түвшин, ≥ 5 үлдэгдэлтэй гинж хэрэгтэй", true); return; }
    const ca = cur.ix.map((o) => cur.F[o.CA]), n = ca.length; let tw = 0, ri = 0, c = 0;
    for (let i = 1; i < n - 2; i++) { const b1 = vadd(vsub(ca[i - 1], ca[i]), vsub(ca[i + 1], ca[i])), b2 = vadd(vsub(ca[i], ca[i + 1]), vsub(ca[i + 2], ca[i + 1])), ax = vnorm(vcross(b1, b2));
      const ang = Math.acos(clamp(vdot(vnorm(b1), vnorm(b2)), -1, 1)); tw += ang; ri += Math.abs(vdot(vsub(ca[i + 1], ca[i]), ax)); c++; }
    tw /= Math.max(1, c); ri /= Math.max(1, c); const rpt = TAU / Math.max(1e-3, tw), pitch = rpt * ri;
    meas.push([P.ss, +rpt.toFixed(2), +ri.toFixed(2), nhb]); if (meas.length > 20) meas.shift();
    X.row([SSN[P.ss], seq.length, +rpt.toFixed(2), +ri.toFixed(2), +pitch.toFixed(1), nhb, "—", "—"]); X.step(1);
    X.note(`${SSN[P.ss]}: ${nf(rpt, 2)} үлдэгдэл/эргэлт, өгсөлт ${nf(ri, 2)} Å/үлдэгдэл, алхам ${nf(pitch, 1)} Å, H-холбоо ${nhb}`);
  }
  function record() {
    if (pts.length >= 40) { X.note("40 хэмжилтийн хязгаар — «Tm тооцоолох»", true); return; }
    if (Math.abs(Tc - +P.T) > 0.3) X.note("Кювет тэнцвэрийн температурт хүрээгүй байна — хэдэн секунд хүлээ", true);
    const th = +(theta() + rk(seed, 900 + pts.length).g() * 0.15).toFixed(2); pts.push([+Tc.toFixed(1), +P.urea, +P.ph, th]);
    X.row(["CD 222 нм", "—", "—", "—", "—", "—", +Tc.toFixed(1) + " °C / " + nf(+P.urea, 1) + " M / pH " + nf(+P.ph, 1), th]);
    if (+P.urea === 0) X.plot(0, +Tc.toFixed(1), th); else X.plot(1, +Tc.toFixed(1), th); X.step(3);
  }
  function fitTm() {
    const u0 = +P.urea, ph = +P.ph, S = pts.filter((q) => q[1] === u0 && q[2] === ph).sort((a, b) => a[0] - b[0]);
    if (S.length < 6) { X.note(`Одоогийн нөхцөлд (${nf(u0, 1)} M, pH ${nf(ph, 1)}) дор хаяж 6 цэг хэрэгтэй`, true); return; }
    const tF = (S[0][3] + S[1][3]) / 2, tU = (S[S.length - 1][3] + S[S.length - 2][3]) / 2, f = S.map((q) => [q[0], (q[3] - tF) / ((tU - tF) || 1)]);
    let Tm = NaN, sl = NaN; for (let i = 1; i < f.length; i++) if ((f[i - 1][1] - 0.5) * (f[i][1] - 0.5) <= 0 && f[i][0] > f[i - 1][0]) { const t = (0.5 - f[i - 1][1]) / ((f[i][1] - f[i - 1][1]) ||
      1); Tm = lerp(f[i - 1][0], f[i][0], t); sl = (f[i][1] - f[i - 1][1]) / (f[i][0] - f[i - 1][0]); break; }
    const cov = f[0][1] < 0.2 && f[f.length - 1][1] > 0.8;
    if (!Number.isFinite(Tm)) { X.note("fᵤ = 0.5 огтлолцол олдсонгүй — илүү өргөн температурын мужид хэмж", true); return; }
    const dH = 4 * RG * (Tm + 273.15) ** 2 * sl / 1000; fitR = { Tm, dH, u0, ph, cov, n: S.length, ref: tmApp(u0, ph) };
    X.row(["Tm (тохируулга)", "—", "—", "—", "—", "—", `${nf(u0, 1)} M / pH ${nf(ph, 1)}`, +Tm.toFixed(1)]);
    X.chartCfg({ lines: [{ x: +Tm.toFixed(1), n: "Tm", c: "#7c3aed" }] }); X.step(4);
    X.note(`Tm = ${nf(Tm, 1)} °C, вант-Гоффын ΔH ≈ ${nf(dH, 0)} кДж/моль (${S.length} цэг)`);
  }
  function conclude() {
    const mh = meas.filter((m) => m[0] === "helix").pop(), ms = meas.filter((m) => m[0] === "sheet").pop(), classes = new Set([...seq].map((c) => AA[c][3]));
    const hOK = mh ? (Math.abs(mh[1] - 3.6) <= 0.2 ? 0.5 : 0) + (Math.abs(mh[2] - 1.5) <= 0.1 ? 0.5 : 0) : 0, sOK = ms ? (ms[2] >= 3.1 && ms[2] <= 3.6 ? 1 : 0) : 0;
    const tmErr = fitR ? Math.abs(fitR.Tm - fitR.ref) : NaN;
    const R = score("Уургийн бүтэц — дүгнэлт", [
      [Math.min(1, (seq.length - 1) / 5), 15, `Пептид угсарсан: ${seq.length} үлдэгдэл, ${seq.length - 1} пептидийн холбоо, ${seq.length - 1} H₂O ялгарсан`],
      [Math.min(1, classes.size / 3), 10, `R бүлгийн ${classes.size} ангилал ашигласан`],
      [hOK, 20, mh ? `α-мушгиа: ${nf(mh[1], 2)} үлдэгдэл/эргэлт (лавлах 3.6), ${nf(mh[2], 2)} Å/үлдэгдэл (лавлах 1.5)` : "α-мушгианы хэмжилт хийгээгүй"],
      [sOK, 10, ms ? `β-гинж: ${nf(ms[2], 2)} Å/үлдэгдэл (лавлах 3.3–3.5)` : "β-давхаргын хэмжилт хийгээгүй"],
      [(lv3 & 1 ? 0.5 : 0) + (lv3 & 2 ? 0.5 : 0), 10, "Гуравдагч ба дөрөвдөгч бүтцийг (тогтворжуулах холбоо) үзсэн"],
      [fitR ? Math.min(1, fitR.n / 8) * (fitR.cov ? 1 : 0.5) : 0, 15, fitR ? `Хайлалтын муруй: ${fitR.n} цэг${fitR.cov ? "" : " (суурь шугам дутуу)"}` : "Хайлалтын муруй тохируулаагүй"],
      [fitR ? clamp(1 - (tmErr - 2.5) / 5, 0, 1) : 0, 25, fitR ? `Tm = ${nf(fitR.Tm, 1)} °C (дээжийн жинхэнэ ${nf(fitR.ref, 1)} °C, зөрүү ${nf(tmErr, 1)})` : "Tm тодорхойлоогүй"],
    ], `Пептид ${esc(seq)}: M = ${nf(mass(), 2)} г/моль, цэвэр цэнэг (pH 7) ${sg(charge(), 0)}. ${fitR ? `ΔH<sub>вГ</sub> ≈ ${nf(fitR.dH, 0)} кДж/моль. ` : ""}Мочевин ${nf(+P.urea, 1)} M-д fᵤ(${nf(Tc,
      0)} °C) = ${nf(100 * fu(), 0)}%.`);
    X.result(R.html); X.step(5);
  }

  const I = {
    title: "Пептидийн холбоо, уургийн 4 түвшний бүтэц, CD-гээр денатураци",
    goal: "Амин хүчлүүдийг <b>конденсацаар</b> нэгтгэж пептид угсрах (холбоо бүрд H₂O ялгарна); бодит φ/ψ өнцгөөр <b>α-мушгиа, β-давхарга</b> үүсгэж үлдэгдэл/эргэлт, өгсөлт, H-холбоог загвараас " +
      "хэмжих; <b>гуравдагч</b> (гидрофоб цөм, S–S, давсны гүүр) ба <b>дөрөвдөгч</b> (α₂β₂) бүтцийг харах; дугуй туйлшралын дихроизмоор (CD 222 нм) <b>дулааны денатурацын муруй</b> авч Tm тодорхойлох, " +
      "мочевин ба pH-ийн нөлөөг судлах.",
    kit: ["Молекулын загварын эргэдэг тавцан (1 Å ≈ 0.2–0.3 дм)", "Амин хүчлийн загвар: G A V L F S C D E K", "CD спектрополяриметр (222 нм), кварц кювет 1 мм", "Пельтье температурын хянагч 5–95 °C",
      "Мочевин 8 M, фосфатын буфер", "Үл мэдэгдэх Tm-тэй уургийн дээж (≈ 0.2 мг/мл)"],
    theory: "<p><b>Пептидийн холбоо:</b> R–COOH + H₂N–R′ → R–CO–NH–R′ + H₂O. C–N холбоо давхар холбооны шинжтэй (1.33 Å) — амидын бүлэг хавтгай, ω ≈ 180°; гинжийн чөлөөт эргэлт зөвхөн φ (N–Cα), ψ " +
      "(Cα–C). n үлдэгдэлтэй гинжид n − 1 холбоо, M = ΣM<sub>амин хүчил</sub> − 18.02(n − 1).</p>" +
      "<p><b>Хоёрдогч бүтэц:</b> α-мушгиа (φ ≈ −57°, ψ ≈ −47°) — 3.6 үлдэгдэл/эргэлт, 1.5 Å/үлдэгдэл, алхам 5.4 Å, C=O(i)⋯H–N(i+4) холбоо тэнхлэгтэй зэрэгцээ. β-гинж (φ ≈ −139°, ψ ≈ 135°) — ≈ 3.3–3.5 " +
        "Å/үлдэгдэл, H-холбоо зэргэлдээ гинжүүдийн хооронд (эсрэг зэрэгцээ үс хавчаарт 2 үлдэгдлийн эргэлт). <b>Гуравдагч</b> — гидрофоб нөлөө (цөм), H-холбоо, ионы (давсны гүүр), ван дер Ваальс, " +
        "ковалент S–S. <b>Дөрөвдөгч</b> — хэд хэдэн полипептид гинжийн (дэд нэгж) нэгдэл, ж: гемоглобин α₂β₂.</p>" +
      "<p><b>Денатураци</b> (хоёр төлөвт загвар N ⇌ U): ΔG(T) = ΔH<sub>m</sub>(1 − T/T<sub>m</sub>) + ΔC<sub>p</sub>[T − T<sub>m</sub> − T·ln(T/T<sub>m</sub>)] − m·[мочевин]; f<sub>U</sub> = K/(1 + " +
        "K), K = e<sup>−ΔG/RT</sup>. CD дохио θ<sub>222</sub> = (1 − f<sub>U</sub>)θ<sub>N</sub> + f<sub>U</sub>θ<sub>U</sub>; T<sub>m</sub> — f<sub>U</sub> = 0.5; вант-Гоффын ΔH ≈ " +
        "4RT<sub>m</sub>²(df<sub>U</sub>/dT)<sub>T<sub>m</sub></sub>. Дээжийн T<sub>m</sub>, ΔH, m, оновчтой pH болон pH-ийн нөлөө (T<sub>m</sub> − 0.9(pH − pH<sub>0</sub>)²) — <b>сургалтын утга</b> " +
        "(туршилт бүрт санамсаргүй).</p>",
    safety: "Мочевин 8 M — нүд, арьс цочроох; бээлий, хамгаалах шил. CD багажийн ксенон чийдэн UV цацруулж, озон үүсгэдэг — тагийг нээлгүй, азотоор үлээлгэсэн байхад асаана. Кварц кюветийг хумсаар бүү " +
      "барь, халуун (> 80 °C) кюветийг хөргөсний дараа авна. Уургийн дээжийг амсахгүй, хаягдлыг тусгай саванд.",
    steps: ["Амин хүчил сонгож «Амин хүчил нэмэх (конденсац)»-аар ≥ 6 үлдэгдэлтэй пептид угсар (ялгарах H₂O-г ажигла)", "Хоёрдогч түвшинд α-мушгиа ба β-давхаргыг сонгож «Бүтцийн үзүүлэлт хэмжих»",
      "Гуравдагч ба дөрөвдөгч түвшинг харж тогтворжуулах холбоонуудыг тодорхойл", "Кювет: температурыг 20 → 90 °C хүртэл алхамлан өөрчилж θ₂₂₂-г бүртгэ (≥ 8 цэг)", "«Tm тооцоолох»; мочевин эсвэл " +
      "pH-ийг өөрчилж давт", "«Дүгнэлт» — оноо, лавлах утгатай харьцуулалт"],
    params: [
      { k: "aa", n: "Нэмэх амин хүчил", opts: Object.keys(AA).map((k) => [k, `${AA[k][0]} (${AA[k][1]}, ${k}) — ${CLS[AA[k][3]][1]}`]), v: "L" },
      { k: "lvl", n: "Бүтцийн түвшин", opts: [[1, "Анхдагч (сунасан гинж)"], [2, "Хоёрдогч"], [3, "Гуравдагч (домэйн)"], [4, "Дөрөвдөгч (α₂β₂)"]], v: 2 },
      { k: "ss", n: "Хоёрдогч бүтэц", opts: [["helix", "α-мушгиа"], ["sheet", "β-давхарга (үс хавчаар)"], ["coil", "Санамсаргүй ороомог"]], v: "helix" },
      { k: "T", n: "Кюветийн температур", u: "°C", min: 5, max: 95, step: 1, v: 25 },
      { k: "urea", n: "Мочевин", u: "M", min: 0, max: 8, step: 0.5, v: 0 },
      { k: "ph", n: "pH", min: 2, max: 12, step: 0.5, v: 7 },
    ],
    actions: [{ k: "add", n: "Амин хүчил нэмэх (конденсац)", icon: "zap", pri: true }, { k: "hyd", n: "Сүүлийн үлдэгдлийг гидролизлох", icon: "drop" }, { k: "meas", n: "Бүтцийн үзүүлэлт хэмжих", icon: "board" },
      { k: "rec", n: "CD θ₂₂₂ бүртгэх", icon: "rec" }, { k: "fit", n: "Tm тооцоолох", icon: "board" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "T, °C", y: "θ₂₂₂, мград", type: "both", xr: [0, 100], series: [{ n: "0 M мочевин", c: "#2563eb" }, { n: "мочевинтэй", c: "#e11d48" }] },
    cols: ["Хэмжилт", "n", "Үлдэгдэл/эргэлт", "Өгсөлт, Å", "Алхам, Å", "H-холбоо", "Нөхцөл", "θ₂₂₂ / Tm"],
    view: { pos: [0.6, 7.4, 16.6], target: [0, 2.6, 0] },
    reset() { seed = newSeed(); PR = prot(); seq = "A"; sq = 0; pts = []; fitR = null; meas = []; lv3 = 0; Tc = +P.T; dom = null; anim = null; X.clearRows(); X.plotClear(); X.chartCfg({ lines: [] });
      X.result(null); build(); },
    onParam(k) {
      if (k === "lvl" || k === "ss") { anim = null; build(); if (k === "ss" && lvl() === 2) X.step(1); }
      else if (k === "urea" || k === "ph") { draw(); dirtyS = true; X.step(4); }
      else dirtyS = true;
    },
    onAction(k) {
      if (k === "add") addRes();
      else if (k === "hyd") { if (seq.length <= 1) { X.note("Нэг үлдэгдэл үлдлээ — гидролизлох холбоо алга", true); return; } seq = seq.slice(0, -1); anim = null; build(); X.note("Пептидийн холбоо " +
        "гидролизлогдлоо: –CO–NH– + H₂O → –COOH + H₂N–"); }
      else if (k === "meas") measure();
      else if (k === "rec") record();
      else if (k === "fit") fitTm();
      else if (k === "chk") conclude();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); piv.rotation.y += dt * 0.22; wfx.tick(dt);
      const tg = +P.T; if (Math.abs(Tc - tg) > 0.01) { Tc += (tg - Tc) * Math.min(1, dt * 1.6); if (Math.abs(Tc - tg) < 0.02) Tc = tg; draw(); dirtyS = true; }
      if (anim) { anim.t += dt / 1.2; if (anim.t >= 0.8 && !anim.w) { anim.w = 1; const o = cur.ix[seq.length - 1]; _w.set(...cur.A[o.N].p); pg.localToWorld(_w); wfx.go([_w.x, _w.y, _w.z]); }
        if (anim.t >= 1) anim = null; draw(); }
      else if (lvl() <= 2 && cur) { const n0 = cur.A[cur.ix[0].N].p; setL(lbN, n0, pg); setL(lbC, cur.A[cur.ix[seq.length - 1].C].p, pg); }
      if (g4(dt) && dirtyS) { dirtyS = false; const th = theta(), f = fu();
        cd.scr.set((c, W, H) => { txt(c, "CD · 222 нм · 1 мм", 14, 24, { f: F(20, 700), c: "#93c5fd" }); txt(c, `${nf(Tc, 1)} °C`, W - 14, 24, { f: F(22, 800), c: "#fde68a", a: "right" });
          txt(c, `θ = ${nf(th, 2)} мград`, W / 2, H * 0.52, { f: F(44, 800), c: "#bfdbfe", a: "center" }); txt(c, `мочевин ${nf(+P.urea, 1)} M · pH ${nf(+P.ph, 1)} · fᵤ ${nf(100 * f, 0)}%`, W / 2,
            H - 20, { f: F(17, 700), c: "#a5b4fc", a: "center" }); });
        cuv.setColor(f > 0.5 ? "#e0e7ff" : "#bae6fd", 0.5); }
    },
    read() {
      return [["Дараалал (N→C)", seq.length > 8 ? seq : [...seq].map((c) => AA[c][1]).join("–")], ["Пептидийн холбоо / H₂O", `${seq.length - 1} / ${seq.length - 1}`], ["Молийн масс", nf(mass(), 2), "г/моль"],
        ["Цэвэр цэнэг (pH 7)", sg(charge(), 0)], ["Түвшин", LVN[lvl()] + (lvl() === 2 ? " · " + SSN[P.ss] : "")], ["H-холбоо (загвар)", lvl() <= 2 ? String(nhb) : "—"],
        ["Кюветийн T", nf(Tc, 1), "°C"], ["θ₂₂₂", nf(theta(), 2), "мград"], ["Задарсан хэсэг fᵤ", nf(100 * fu(), 1), "%"], ["Tm (тохируулга)", fitR ? nf(fitR.Tm, 1) : "—", "°C"]];
    },
    busy: () => !!anim || Math.abs(Tc - +P.T) > 0.05,
    snap: () => ({ seed, seq, pts: pts.slice(-40), fit: fitR ? [+fitR.Tm.toFixed(2), +fitR.dH.toFixed(1), fitR.u0, fitR.ph, fitR.cov ? 1 : 0, fitR.n, +fitR.ref.toFixed(2)] : null, meas:
      meas.slice(-20), lv3, Tc: +Tc.toFixed(3) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = num(s.seed, 1, 4294967295, 1) >>> 0; PR = prot(); dom = null; anim = null;
      seq = typeof s.seq === "string" ? [...s.seq].filter((c) => AA[c]).slice(0, MAXR).join("") || "A" : "A";
      pts = Array.isArray(s.pts) ? s.pts.slice(-40).filter((q) => Array.isArray(q) && q.length >= 4).map((q) => [num(q[0], 0, 100, 25), num(q[1], 0, 8, 0), num(q[2], 0, 14, 7), num(q[3], -40, 10, 0)]) : [];
      const f = Array.isArray(s.fit) ? s.fit : null; fitR = f ? { Tm: num(f[0], 0, 120, 50), dH: num(f[1], -1e5, 1e5, 0), u0: num(f[2], 0, 8, 0), ph: num(f[3], 0, 14, 7), cov: f[4] === 1, n: num(f[5],
        0, 40, 0) | 0, ref: num(f[6], -50, 150, 50) } : null;
      meas = Array.isArray(s.meas) ? s.meas.slice(-20).filter((m) => Array.isArray(m) && m.length >= 4).map((m) => [oneOf(m[0], ["helix", "sheet", "coil"], "coil"), num(m[1], 0, 100, 0), num(m[2], 0,
        10, 0), num(m[3], 0, 100, 0) | 0]) : [];
      lv3 = num(s.lv3, 0, 3, 0) & 3; Tc = num(s.Tc, 5, 95, +P.T); build();
    },
    dispose() {},
  };
  return I;
};

/* ======================= lip — тосны хүчил, триглицерид, фосфолипид, холестерин; хайлах цэг; мембран, мицель ======================= */
M.lip = (X) => {
  t3(); const P = X.p, lo = LOW(), MX = [-0.7, 3.7, -0.9], TAU2 = 0.4, SPD = 0.5; // хоцрогдол τ = 0.4 мин; 1 с = 0.5 мин
  // [нэр, тэмдэглэгээ, C, давхар холбоо [[байрлал, цис?]], хайлах цэг °C (лавлах), TG хайлах цэг °C (β хэлбэр, ойролцоо), TG нэр]
  const FA = { lau: ["Лаурины хүчил", "C12:0", 12, [], 43.8, 46.5, "Трилаурин"], myr: ["Миристины хүчил", "C14:0", 14, [], 54.4, 57.0, "Тримиристин"],
    pal: ["Пальмитины хүчил", "C16:0", 16, [], 62.9, 66.0, "Трипальмитин"], ste: ["Стеарины хүчил", "C18:0", 18, [], 69.3, 73.0, "Тристеарин"],
    ole: ["Олейны хүчил", "C18:1 цис-9", 18, [[9, 1]], 13.4, 5.0, "Триолеин"], ela: ["Элаидины хүчил", "C18:1 транс-9", 18, [[9, 0]], 44.5, 42.0, "Триэлаидин"],
    lin: ["Линолын хүчил", "C18:2 цис-9,12", 18, [[9, 1], [12, 1]], -5.0, -13.0, "Трилинолеин"], aln: ["α-Линоленийн хүчил", "C18:3 цис-9,12,15", 18, [[9, 1], [12, 1], [15, 1]], -11.0, -24.0, "Трилиноленин"],
    ara: ["Арахидоны хүчил", "C20:4 цис-5,8,11,14", 20, [[5, 1], [8, 1], [11, 1], [14, 1]], -49.5, -40.0, "Триарахидонин"] };
  const SUBS = Object.keys(FA).concat(["chl", "pc"]), SAT = ["lau", "myr", "pal", "ste"], CIS18 = ["ole", "lin", "aln"];
  const ASM = { pl: ["Фосфолипид (ФХ)", "давхар мембран", 2], fa: ["Тосны хүчлийн давс (саван, pH 9)", "мицель", 1], plc: ["ФХ + 30% холестерин", "давхар мембран (нягтарсан)", 2], tg: ["Триглицерид " +
    "(тос)", "тосны дусал (усанд үл холилдоно)", 3] };
  const isFA = (k) => !!FA[k];
  const nH = (k) => 2 * FA[k][2] - 2 * FA[k][3].length;
  const MW = { chl: 386.65, pc: 760.08 }, mFA = (k) => 12.011 * FA[k][2] + 1.008 * nH(k) + 31.998, mTG = (k) => 3 * mFA(k) + 92.094 - 3 * 18.015;

  /* ---- молекул барих ---- */
  const r2 = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
  // chain(m, C1 индекс, C тоо, давхар холбоо, эхлэх чиглэл, z) — C1-ээс эхлэх зиг-заг (цис — нэг тийш хоёр эргэлт → нугалаа)
  function chain(m, c1, n, dbs, dir, zz, sgn = 1) {
    const db = new Map(dbs.map(([p, c]) => [p, c])), C = [c1], dirs = []; let d = dir.slice(), t = sgn;
    for (let k = 1; k < n; k++) { if (k > 1) { const cis = db.get(k - 1) === 1; t = cis ? t : -t; d = r2(d, t * (cis ? 40 : 64) * D2R); } dirs.push(d);
      const prev = m.A[C[k - 1]].p, len = db.has(k) ? 1.34 : 1.53; C.push(m.a("C", vadd(prev, vmul(d, len)))); m.b(C[k - 1], C[k], db.has(k) ? 2 : 1); }
    for (let k = 1; k < n; k++) { const p = m.A[C[k]].p, dIn = dirs[k - 1], dOut = k < n - 1 ? dirs[k] : dIn, out = vmul(vnorm(vadd(vmul(dIn, -1), dOut)), -1), z = [0, 0, 1];
      const sp2 = db.has(k) || db.has(k + 1);
      if (k === n - 1) { const tt = perpOf(dIn), nn = vcross(dIn, tt); for (let j = 0; j < 3; j++) m.b(C[k], m.a("H", vadd(p, vmul(vnorm(vadd(vmul(dIn, 0.33), vmul(vadd(vmul(tt,
        Math.cos(j * TAU / 3)), vmul(nn, Math.sin(j * TAU / 3))), 0.94))), 1.09)))); continue; }
      if (sp2) m.b(C[k], m.a("H", vadd(p, vmul(vlen(out) > 0.1 ? out : z, 1.08))));
      else for (const s of [-1, 1]) m.b(C[k], m.a("H", vadd(p, vmul(vnorm(vadd(vmul(out, 0.55), vmul(z, s * 0.83))), 1.09)))); }
    void zz; return C;
  }
  function fattyAcid(k) {
    const m = MB(), c1 = m.a("C", [0, 0, 0]), d0 = [1, 0, 0]; chain(m, c1, FA[k][2], FA[k][3], d0, 0);
    m.sub(c1, "O=", r2([-1, 0, 0], 60 * D2R), [0, 0, 1], ["O1"]); m.sub(c1, "OH", r2([-1, 0, 0], -60 * D2R), [0, 1, 0], ["O2", "HO"]); return center(m);
  }
  // Триглицерид (эсвэл ФХ): глицерин (босоо) + 3 (2) эфирийн бүлэг; rem — урвалд ялгарах H₂O-ийн атомууд, sh — тосны хүчлийн атомуудын шилжилт
  function triglyc(k, pcMode) {
    const m = MB(), G = [0, 1, 2].map((i) => m.a("C", [0, 2.6 - i * 2.55, i === 1 ? 0.35 : 0])); m.b(G[0], G[1]); m.b(G[1], G[2]);
    const rem = [], fa = [], lnk = [];
    G.forEach((g, i) => { m.sub(g, "H", [-0.6, 0.3, 0.75], [0, 1, 0]); if (i !== 1) m.sub(g, "H", [-0.6, -0.3, -0.75], [0, 1, 0]);
      const O = m.a("O", vadd(m.A[g].p, [1.43, 0, 0])); m.b(g, O);
      if (pcMode && i === 2) { // фосфохолин
        m.A[O].p = vadd(m.A[g].p, [-1.43, 0, 0]); const Pp = m.a("P", vadd(m.A[O].p, [-1.6, 0, 0])); m.b(O, Pp); m.b(Pp, m.a("O", vadd(m.A[Pp].p, [0, 1.48, 0])), 2); m.b(Pp, m.a("O", vadd(m.A[Pp].p, [0, -0.7, 1.3])));
        const O2 = m.a("O", vadd(m.A[Pp].p, [-1.6, 0, 0])); m.b(Pp, O2); const a1 = m.a("C", vadd(m.A[O2].p, [-1.0, 1.0, 0])), a2 = m.a("C", vadd(m.A[a1].p, [-1.1, -1.0, 0])); m.b(O2, a1); m.b(a1, a2);
        const N = m.a("N", vadd(m.A[a2].p, [-1.2, 0.9, 0])); m.b(a2, N); [[-1.1, 0.8, 0.6], [-0.3, 0.9, -1.3], [-0.6, -1.4, 0.2]].forEach((d) => m.b(N, m.a("C", vadd(m.A[N].p, vmul(vnorm(d), 1.5)))));
        return; }
      const hk = m.a("H", vadd(m.A[O].p, [0.96, 0.05, 0])); m.b(O, hk); rem.push(hk);
      const key = pcMode ? (i === 0 ? "pal" : "ole") : k, c1p = vadd(m.A[O].p, vmul(vnorm([1, 0, (i - 1) * 0.8]), 1.36)), i0 = m.A.length, c1 = m.a("C", c1p);
      chain(m, c1, FA[key][2], FA[key][3], [1, 0, 0], 0, i % 2 ? -1 : 1);
      m.sub(c1, "O=", [-0.5, 0, i === 0 ? -1 : 1], [1, 0, 0]); const oh = m.a("O", vadd(c1p, [-1.0, 0.75, 0.3])), hh = m.a("H", vadd(m.A[oh].p, [-0.5, 0.75, 0])); m.b(c1, oh); m.b(oh, hh); rem.push(oh, hh);
      fa.push([i0, m.A.length]); lnk.push([O, c1]); });
    G.forEach((g) => { void g; });
    return { m: center(m), rem, fa, lnk };
  }
  function cholesterol() {
    const m = MB(), b = 1.54, s3 = Math.sqrt(3) * b, hx = (c, k) => [c[0] + b * Math.cos((30 + 60 * k) * D2R), c[1] + b * Math.sin((30 + 60 * k) * D2R), 0];
    const cA = [0, 0], cB = [s3, 0], cC = [s3 * 1.5, 1.5 * b], at = {}, A = (n, p) => (at[n] = m.a("C", p, n));
    A("C10", hx(cA, 0)); A("C1", hx(cA, 1)); A("C2", hx(cA, 2)); A("C3", hx(cA, 3)); A("C4", hx(cA, 4)); A("C5", hx(cA, 5));
    A("C6", hx(cB, 4)); A("C7", hx(cB, 5)); A("C8", hx(cB, 0)); A("C9", hx(cB, 1)); A("C11", hx(cC, 2)); A("C12", hx(cC, 1)); A("C13", hx(cC, 0)); A("C14", hx(cC, 5));
    const p13 = m.A[at.C13].p, p14 = m.A[at.C14].p, mid = vmul(vadd(p13, p14), 0.5), cD = vadd(mid, [0.688 * b, 0, 0]), rD = b / (2 * Math.sin(36 * D2R)), pv = (a) => [cD[0] + rD * Math.cos(a * D2R),
      cD[1] + rD * Math.sin(a * D2R), 0];
    A("C15", pv(288)); A("C16", pv(0)); A("C17", pv(72));
    [["C1", "C2"], ["C2", "C3"], ["C3", "C4"], ["C4", "C5"], ["C5", "C10"], ["C10", "C1"], ["C5", "C6"], ["C6", "C7"], ["C7", "C8"], ["C8", "C9"], ["C9", "C10"], ["C9", "C11"], ["C11", "C12"], ["C12",
      "C13"], ["C13", "C14"], ["C14", "C8"], ["C14", "C15"], ["C15", "C16"], ["C16", "C17"], ["C17", "C13"]]
      .forEach(([a, c]) => m.b(at[a], at[c], a === "C5" && c === "C6" ? 2 : 1));
    m.sub(at.C10, "C", [0, 0, 1], [1, 0, 0], ["C19"]); m.sub(at.C13, "C", [0, 0, 1], [1, 0, 0], ["C18"]);
    m.sub(at.C3, "OH", vsub(m.A[at.C3].p, [cA[0], cA[1], 0]), [0, 0, 1], ["O3", "HO"]);
    let d = vnorm(vsub(m.A[at.C17].p, cD)), prev = at.C17, t = 1; const sc = [];
    for (let k = 0; k < 5; k++) { const c = m.a("C", vadd(m.A[prev].p, vmul(d, 1.54))); m.b(prev, c); sc.push(c); prev = c; d = r2(d, t * 64 * D2R); t = -t; }
    m.sub(sc[0], "C", [0, 0, -1], [1, 0, 0]); m.sub(sc[4], "C", vnorm([d[0], d[1], 0.8]), [0, 0, 1]); m.sub(sc[4], "C", vnorm([d[0], d[1], -0.8]), [0, 0, 1]);
    return center(m);
  }

  /* ---- 3D тайз ---- */
  turntable(X, MX[0], MX[2]);
  const piv = new T.Group(); piv.position.set(...MX); X.g.add(piv); const molG = new T.Group(); molG.rotation.x = 0.25; piv.add(molG);
  const mr = molR(X, molG, 200, 230); X.tag(mr.am, "Атом: C — хар, H — цагаан, O — улаан, P — улбар шар, N — хөх; шар — эфирийн холбоо");
  const wfx = waterFx(X);
  // өөрөө зохион байгуулах сав
  const TK = [-5.1, 0, 1.0], NL = lo ? 40 : 72;
  const tank = X.add(X.box(2.6, 1.9, 1.6, X.glass()), TK[0], 0, TK[2]); tank.renderOrder = 2; X.tag(tank, "Усны сав — амфифил молекулын өөрөө зохион байгуулалт");
  const wat = X.add(X.box(2.5, 1.7, 1.5, "#7dd3fc", { op: 0.18 }), TK[0], 0.02, TK[2]); wat.renderOrder = 1;
  const hdIM = imesh(X, new T.SphereGeometry(0.06, 10, 8), own(X, "#ffffff", { r: 0.4 }), NL), tlIM = imesh(X, unitCyl(5), own(X, "#ffffff", { r: 0.5 }), NL * 3);
  X.tag(hdIM, "Гидрофиль толгой (усанд харсан)"); X.tag(tlIM, "Гидрофоб сүүл (уснаас холдсон)");
  const LC = { hd: X.col("#ef4444"), hfa: X.col("#f97316"), hch: X.col("#94a3b8"), tl: X.col("#fde68a"), tch: X.col("#64748b"), htg: X.col("#a3a3a3") };
  // хайлах цэгийн багаж
  const mp = X.device({ w: 2.6, h: 1.6, d: 1.6, color: "#e5e7eb", screen: { w: 1.4, h: 0.6, x: 0.45, y: 1.05, px: 400, bg: "#140a02", fg: "#fdba74" }, label: "ХАЙЛАХ ЦЭГ", labelY: 0.28 }); X.add(mp.g, 4.9, 0, 0.7);
  X.tag(mp.g, "Хайлах цэгийн багаж (−60…+300 °C, хөргөлттэй блок)");
  const blk = X.add(X.box(0.7, 0.5, 0.7, "#475569", { m: 0.5 }), 4.2, 1.6, 0.7); X.tag(blk, "Халаах блок — капилляр");
  const cap = X.add(X.cyl(0.035, 0.035, 0.8, X.glass(), { seg: 10 }), 4.2, 1.75, 0.95); cap.renderOrder = 2; X.tag(cap, "Капилляр хоолой (сорьц 2–3 мм)");
  const smM = own(X, "#f8fafc", { r: 0.6, op: 1 }), sm = X.add(new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.14, 10), smM), 4.2, 1.83, 0.95);
  const lens = X.add(X.cyl(0.32, 0.32, 0.04, X.glass(), { seg: 28 }), 4.2, 1.95, 1.45); lens.rotation.x = Math.PI / 2; lens.renderOrder = 2; X.tag(lens, "Томруулагч шил — сорьцыг ажиглах");
  const lbT = X.label("", [MX[0], 6.4, MX[2]], { cls: "big" }), lbS = X.label("", [TK[0], 2.3, TK[2]]), lbM = X.label("Хайлах цэгийн багаж", [4.9, 2.8, 0.7]);

  /* ---- төлөв ---- */
  let asmRun = false, seed = 1, heat = false, Tb = 20, Ts = 20, Tst = 20, meas = [], tgOn = false, tgN = 0, asmK = "pl", asmS = 0, asmDone = 0, anim = null, disp = null, dirtyS = true, over = false;
  const g4 = gate(4), _w = new T.Vector3();
  const curKey = () => (tgOn && isFA(P.sub) ? "tg_" + P.sub : P.sub);
  const mpRef = (k = curKey()) => (k.startsWith("tg_") ? FA[k.slice(3)][5] : k === "chl" ? 148.5 : isFA(k) ? FA[k][4] : NaN);
  const nameOf = (k = curKey()) => (k.startsWith("tg_") ? FA[k.slice(3)][6] : k === "chl" ? "Холестерин" : k === "pc" ? "Фосфатидилхолин (POPC)" : FA[k][0]);
  const melt = () => { const r = mpRef(); return Number.isFinite(r) ? smooth((Ts - r + 0.5) / 1.0) : 0; };
  function show() {
    const k = P.sub; let m = null, hl = [];
    if (k === "chl") m = cholesterol();
    else if (tgOn || k === "pc") { const t = triglyc(k, k === "pc"); m = t.m; hl = t.lnk.flat(); disp = { A: m.A.map((a, i) => ({ e: a.e, p: a.p.slice(), hl: hl.includes(i), off: t.rem.includes(i) ||
      (lo && a.e === "H") })), B: m.B.concat(t.lnk.map(([a, b]) => [a, b, 1, 1])), t }; }
    else m = fattyAcid(k);
    if (!(tgOn && isFA(k)) && k !== "pc") disp = { A: m.A.map((a, i) => ({ e: a.e, p: a.p.slice(), hl: hl.includes(i), off: lo && a.e === "H" && m.A.length > 90 })), B: m.B, t: null };
    let rad = 1; disp.A.forEach((a) => { rad = Math.max(rad, vlen(a.p)); }); molG.scale.setScalar(Math.min(0.32, 3.4 / rad));
    mr.draw(disp.A, disp.B); anim = null; labels();
  }
  function labels() {
    const k = P.sub, nar = X.size().w < 560;
    lbT.set(nar ? nameOf() : `${nameOf()}${isFA(k) ? (tgOn ? ` (${FA[k][1]})₃-глицерин` : ` — ${FA[k][1]}`) : k === "chl" ? " — C₂₇H₄₆O" : " — 16:0/18:1"} · M = ${nf(molM(), 2)} г/моль`);
  }
  const molM = () => (isFA(P.sub) ? (tgOn ? mTG(P.sub) : mFA(P.sub)) : MW[P.sub]);
  function startTG() {
    if (!isFA(P.sub)) { X.note("Триглицерид угсрахад тосны хүчил сонгоно уу", true); return; }
    if (tgOn) { tgOn = false; show(); X.note("Тосны хүчил (чөлөөт) рүү буцлаа"); return; }
    const t = triglyc(P.sub, false), m = t.m; tgOn = true; heat = false;
    disp = { A: m.A.map((a) => ({ e: a.e, p: a.p.slice(), hl: false, off: lo && a.e === "H" })), B: m.B.slice(), t, P1: m.A.map((a) => a.p) };
    let rad = 1; disp.A.forEach((a) => { rad = Math.max(rad, vlen(a.p)); }); molG.scale.setScalar(Math.min(0.32, 3.4 / rad)); anim = { t: 0, w: 0 }; labels();
  }
  function stepTG(s) {
    const t = disp.t, e = smooth(s);
    t.fa.forEach(([a, b], j) => { for (let i = a; i < b; i++) disp.A[i].p = vadd(disp.P1[i], [6 * (1 - e), (j - 1) * 2.5 * (1 - e), 0]); });
    t.rem.forEach((i) => { disp.A[i].off = s >= 0.85; });
    disp.B = disp.t.m.B.slice(); if (s >= 0.85) { t.lnk.forEach(([a, b]) => disp.B.push([a, b, 1, 1])); t.lnk.flat().forEach((i) => (disp.A[i].hl = true)); }
    mr.draw(disp.A, disp.B);
  }
  // өөрөө зохион байгуулах: эхлэл (seed) → зорилтот байрлал
  let L0 = [], L1 = [];
  function asmLayout() {
    const r = rk(seed, 61), k = asmK, yc = 0.95, c = [TK[0], yc, TK[2]]; L0 = []; L1 = [];
    for (let i = 0; i < NL; i++) L0.push({ p: [TK[0] + (r() - 0.5) * 2.2, 0.25 + r() * 1.35, TK[2] + (r() - 0.5) * 1.3], d: vnorm([r() - 0.5, r() - 0.5, r() - 0.5]) });
    if (k === "pl" || k === "plc") { const m = NL / 2, cols = Math.ceil(Math.sqrt(m * 1.7)), sp = 0.17;
      for (let i = 0; i < NL; i++) { const lf = i < m ? 1 : -1, j = i % m, x = (j % cols - (cols - 1) / 2) * sp, z = (Math.floor(j / cols) - (Math.ceil(m / cols) - 1) / 2) * sp; L1.push({ p: vadd(c,
        [x, lf * 0.36, z]), d: [0, -lf, 0] }); } }
    else if (k === "fa") { for (let i = 0; i < NL; i++) { const y = 1 - 2 * (i + 0.5) / NL, rr = Math.sqrt(1 - y * y), th = i * 2.39996; const u = [rr * Math.cos(th), y, rr * Math.sin(th)]; L1.push({
      p: vadd(c, vmul(u, 0.42)), d: vmul(u, -1) }); } }
    else { for (let i = 0; i < NL; i++) { let u; do { u = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1]; } while (vlen(u) > 1); L1.push({ p: vadd([TK[0], 1.35, TK[2]], vmul(u, 0.42)), d: vnorm([r() - 0.5,
      r() - 0.5, r() - 0.5]) }); } }
  }
  function drawAsm(t = 0) {
    const e = smooth(asmS), k = asmK, ntl = ASM[k][2]; let kt = 0;
    for (let i = 0; i < NL; i++) { const a = L0[i], b = L1[i]; if (!a || !b) { hide(hdIM, i); continue; } const ch = k === "plc" && i % 10 < 3;
      const jit = (1 - e) * 0.04, p = vadd(vlerp(a.p, b.p, e), [Math.sin(t * 3 + i) * jit, Math.cos(t * 2.3 + i * 1.7) * jit, 0]), d = vnorm(vlerp(a.d, b.d, e)), pp = perpOf(d);
      put(hdIM, i, p, ch ? 0.55 : k === "tg" ? 0.8 : 1); hdIM.setColorAt(i, ch ? LC.hch : k === "fa" ? LC.hfa : k === "tg" ? LC.htg : LC.hd);
      const n = ch ? 1 : ntl, L = ch ? 0.24 : 0.3;
      for (let j = 0; j < n; j++) { const o = n === 1 ? 0 : (j - (n - 1) / 2) * 0.045, s = vadd(vadd(p, vmul(d, 0.05)), vmul(pp, o)); seg(tlIM, kt, s, vadd(s, vmul(d, L)), ch ? 0.03 : 0.017);
        tlIM.setColorAt(kt++, ch ? LC.tch : LC.tl); } }
    for (; kt < NL * 3; kt++) hide(tlIM, kt); U(hdIM); U(tlIM);
    const nar = X.size().w < 560; lbS.show(!nar); lbM.show(!nar); // нарийн дэлгэцэд захын шошго тасардаг
    lbS.set(`${ASM[k][0]} → ${asmS >= 1 ? ASM[k][1] : asmS > 0 ? "өөрөө зохион байгуулж байна…" : "санамсаргүй тархсан"}`);
  }
  const Ppack = () => { const n = 17, v = 27.4 + 26.9 * n, l = 1.54 + 1.265 * n; return asmK === "fa" ? v / (63 * l) : asmK === "pl" ? 2 * v / (68 * l) : asmK === "plc" ? 2 * v / (58 * l) : NaN; };
  function recordMP() {
    const r = mpRef(); if (!Number.isFinite(r)) { X.note("Энэ дээжийн хайлах цэгийг энэ багажаар хэмжихгүй", true); return; }
    const f = melt(); if (f < 0.9) { X.note(f > 0.05 ? "Хайлж байна — бүрэн тунгалаг болохыг хүлээ" : "Сорьц хайлаагүй байна", true); return; }
    const k = curKey(), Tobs = +Tb.toFixed(1); heat = false; meas.push([k, +P.rate, Tobs]); if (meas.length > 30) meas.shift();
    X.row([nameOf(k), k.startsWith("tg_") ? "TG " + FA[k.slice(3)][1] : isFA(k) ? FA[k][1] : "—", +P.rate, Tobs, r, +(Tobs - r).toFixed(1)]); X.step(1); bars();
    X.note(`${nameOf(k)}: хайлах цэг ${nf(Tobs, 1)} °C (лавлах ${nf(r, 1)} °C, зөрүү ${sg(Tobs - r, 1)})`);
  }
  function bars() { const last = {}; meas.forEach((m) => (last[m[0]] = m[2])); X.bars(Object.keys(last).map((k) => [k.startsWith("tg_") ? "TG-" + FA[k.slice(3)][1].split(" ")[0] : isFA(k) ?
    FA[k][1].split(" ")[0] + (FA[k][3].length ? (FA[k][3][0][1] ? "c" : "t") : "") : "Хол", last[k], k.startsWith("tg_") ? "#16a34a" : SAT.includes(k) ? "#2563eb" : k === "ela" ? "#7c3aed" : isFA(k) ?
    "#f59e0b" : "#64748b"])); }
  function conclude() {
    const last = {}; meas.forEach((m) => (last[m[0]] = m)); const keys = Object.keys(last), errs = meas.map((m) => Math.abs(m[2] - mpRef(m[0]))), me = errs.length ? errs.reduce((a, b) => a + b, 0) / errs.length : NaN;
    const sat = SAT.filter((k) => last[k]), trend = sat.length >= 2 && sat.every((k, i) => i === 0 || last[k][2] > last[sat[i - 1]][2]), uns = last.ste && CIS18.some((k) => last[k]);
    const R = score("Өөх тосны бүтэц — дүгнэлт", [
      [Math.min(1, keys.length / 4), 20, `${keys.length} дээжийн хайлах цэг хэмжсэн`],
      [Number.isFinite(me) ? clamp(1 - (me - 1.5) / 3, 0, 1) : 0, 20, `Дундаж алдаа ${nf(me, 1)} °C (≤ 1.5 °C — бүтэн; удаан халаах ≤ 2 °C/мин)`],
      [trend ? 1 : sat.length >= 2 ? 0.3 : 0, 15, `Ханасан цуваа: ${sat.length} дээж${trend ? ", гинж уртсах тусам хайлах цэг өснө ✓" : ""}`],
      [uns ? 1 : 0, 15, "Стеарин ↔ цис-ханаагүй C18: цис нугалаа савлалтыг сулруулж хайлах цэгийг бууруулдгийг харьцуулсан"],
      [tgN ? 1 : 0, 15, `Триглицерид угсарсан (3 эфирийн холбоо, 3 H₂O): ${tgN} удаа`],
      [((asmDone & 1 ? 1 : 0) + (asmDone & 2 ? 1 : 0)) / 2, 15, "Фосфолипид → давхар мембран, тосны хүчлийн давс → мицель"],
    ], keys.length ? "Хэмжилт: " + keys.map((k) => `${esc(nameOf(k))} ${nf(last[k][2], 1)} °C (лавлах ${nf(mpRef(k), 1)})`).join("; ") + "." : "");
    X.result(R.html); X.step(5);
  }

  const I = {
    title: "Тосны хүчил, триглицерид, мембраны 3D бүтэц ба хайлах цэг",
    goal: "Ханасан ба ханаагүй тосны хүчлийн 3D загварыг харьцуулж <b>цис давхар холбооны нугалааг</b> ажиглах; глицеринтэй 3 эфирийн холбоогоор <b>триглицерид угсрах</b>; фосфолипид, холестериныг " +
      "харах; <b>капиллярын багажаар хайлах цэг хэмжиж</b> гинжийн урт, ханаагүй байдал, цис/транс хэлбэрийн нөлөөг тогтоох; амфифил молекулууд усанд <b>давхар мембран, мицель</b> үүсгэхийг савлалтын " +
      "параметрээр тайлбарлах.",
    kit: ["Молекулын загварын эргэдэг тавцан (1 Å ≈ 0.2–0.3 дм)", "Хайлах цэгийн багаж (хөргөлттэй блок, томруулагч), капилляр хоолой", "Тосны хүчлүүд C12:0–C20:4, холестерин, триглицерид",
      "Фосфатидилхолин (POPC), натрийн олеат (pH 9 буфер)", "Усны сав, хутгуур", "Дулаан тусгаарлах бээлий"],
    theory: "<p><b>Тосны хүчил</b> R–COOH: ханасан гинж (бүх C–C дан) — шулуун зиг-заг, нягт савлагдана; <b>цис</b> давхар холбоо гинжийг ≈ 30–60° нугалж савлалтыг сулруулна → хайлах цэг огцом буурна; " +
      "<b>транс</b> гинж бараг шулуун. Лавлах хайлах цэг (°C): лаурин 43.8, миристин 54.4, пальмитин 62.9, стеарин 69.3, олейн (цис-9) 13.4, элаидин (транс-9) 44.5, линол −5, α-линолен −11, арахидон " +
      "−49.5; холестерин 148.5. Триглицеридийн хайлах цэг (β хэлбэр) ойролцоо, арахидоны триглицерид — <b>сургалтын утга</b>.</p>" +
      "<p><b>Триглицерид:</b> глицерин + 3 R–COOH → триацилглицерин + 3 H₂O (эфирийн холбоо –CO–O–). <b>Фосфолипид</b> (ж: POPC, M = 760.08): глицерин + 2 тосны хүчил + фосфат + холин — амфифил. " +
        "<b>Холестерин</b> C₂₇H₄₆O: 4 нийлмэл цагираг, 3β-OH; мембраныг нягтруулж шингэн чанарыг тохируулна.</p>" +
      "<p><b>Хайлах цэгийн хэмжилт:</b> блокийн температур T<sub>б</sub> хурдаар r өснө, сорьц хоцорно: T<sub>с</sub> ≈ T<sub>б</sub> − r·τ (τ ≈ 0.4 мин — сургалтын) → хурдан халаахад хэмжсэн утга " +
        "ихэснэ; бүрэн тунгалаг болох мөчийг бүртгэнэ. <b>Өөрөө зохион байгуулалт:</b> савлалтын параметр P = v/(a₀·l), v = 27.4 + 26.9n Å³, l = 1.54 + 1.265n Å (Тэнфорд); P &lt; 1/3 — бөмбөрцөг " +
        "мицель, 1/2 &lt; P &lt; 1 — давхар мембран; a₀ (63–68 Å²) — сургалтын утга. Мембраны зузаан ≈ 4–5 нм, гидрофоб цөм ≈ 3 нм.</p>",
    safety: "Хамгаалах шил, бээлий. Халаах блок 150 °C хүртэл халдаг — капиллярыг хавчуураар авна. Тосны хүчил арьс, нүд цочроодог; ханаагүй тосны хүчил агаарт исэлдэнэ — хөргөгчид, азотын дор " +
      "хадгална. Капиллярыг хагалбал шилний хэлтэрхийг тусгай саванд хаяна. Хөргөлттэй блокийг (−) температурт хуурай гараар барихгүй.",
    steps: ["Стеарин, олейн, элаидины хүчлийн 3D загварыг харьцуулж цис/транс нугалааг ажигла", "Дээж сонгож «Халаах»; сорьц бүрэн тунгалаг болмогц «Хайлсан!» дарж бүртгэ (≤ 2 °C/мин)", "Ханасан цуваа " +
      "(C12→C18) ба ханаагүй C18-уудыг хэмжиж хайлах цэгийн хамаарлыг тогтоо", "«Триглицерид угсрах» — 3 эфирийн холбоо, 3 H₂O; триглицеридийн хайлах цэгийг хэмж", "Усны саванд фосфолипид ба тосны " +
      "хүчлийн давсыг «Өөрөө зохион байгуулах»", "«Дүгнэлт» — оноо, лавлах утгатай харьцуулалт"],
    params: [
      { k: "sub", n: "Бодис", opts: SUBS.map((k) => [k, k === "chl" ? "Холестерин" : k === "pc" ? "Фосфатидилхолин (POPC, загвар)" : `${FA[k][0]} (${FA[k][1]})`]), v: "ste" },
      { k: "rate", n: "Халаах хурд", u: "°C/мин", min: 0.5, max: 10, step: 0.5, v: 2 },
      { k: "asm", n: "Усанд хийх амфифил", opts: Object.keys(ASM).map((k) => [k, ASM[k][0]]), v: "pl" },
    ],
    actions: [{ k: "heat", n: "Халаах / зогсоох", icon: "play", pri: true }, { k: "melt", n: "Хайлсан! (бүртгэх)", icon: "rec" }, { k: "tg", n: "Триглицерид угсрах (3 эфир)", icon: "zap" },
      { k: "asm", n: "Өөрөө зохион байгуулах", icon: "drop" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Дээж", y: "Хайлах цэг, °C", type: "line", series: [{ n: "°C" }] },
    cols: ["Бодис", "Төрөл", "Хурд, °C/мин", "T хэмжсэн, °C", "T лавлах, °C", "Зөрүү, °C"],
    view: { pos: [0.2, 7.4, 16.8], target: [-0.2, 2.5, 0] },
    reset() { seed = newSeed(); heat = false; Tb = Ts = Tst = 20; meas = []; tgOn = false; tgN = 0; asmK = P.asm; asmS = 0; asmDone = 0; over = false; X.clearRows(); X.bars(null); X.plotClear();
      X.result(null); show(); asmLayout(); drawAsm(); },
    onParam(k) {
      if (k === "sub") { tgOn = false; heat = false; over = false; show(); X.step(0); }
      else if (k === "asm") { asmK = P.asm; asmS = 0; asmLayout(); drawAsm(); }
      dirtyS = true;
    },
    onAction(k) {
      if (k === "heat") { const r = mpRef(); if (!Number.isFinite(r)) { X.note("Фосфатидилхолин нь хатуу хайлах цэггүй (гель ↔ шингэн талст шилжилт, POPC ≈ −2 °C) — өөр дээж сонго", true); return; }
        if (heat) { heat = false; X.note("Халаалт зогслоо"); }
        else { Tst = Math.round(r - 8 - 6 * rk(seed, 70 + meas.length)()); Tb = Ts = Tst; heat = true; over = false; X.step(1); X.note(`${nameOf()}: блок ${Tst} °C-аас ${+P.rate} °C/мин хурдаар халж байна`); } }
      else if (k === "melt") recordMP();
      else if (k === "tg") { startTG(); }
      else if (k === "asm") { if (asmS >= 1) { asmS = 0; asmLayout(); } asmRun = true; X.step(4); }
      else if (k === "chk") conclude();
      dirtyS = true;
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); piv.rotation.y += dt * 0.22; wfx.tick(dt);
      if (anim && disp && disp.t) { anim.t += dt / 1.8; const s = Math.min(1, anim.t); stepTG(s);
        if (s >= 0.85 && !anim.w) { anim.w = 1; const a = disp.t.lnk[1][0]; _w.set(...disp.A[a].p); molG.localToWorld(_w); wfx.go([_w.x, _w.y, _w.z]); }
        if (s >= 1) { anim = null; tgN++; X.step(3); X.note(`${FA[P.sub][6]}: 3 эфирийн холбоо үүсч 3 H₂O ялгарлаа`); } }
      if (heat) { Tb += (+P.rate) * SPD * dt; Ts += (Tb - Ts) * Math.min(1, dt * SPD / TAU2); dirtyS = true; const r = mpRef(); if (Tb > r + 15) { heat = false; over = true; X.note("Хайлах цэгээс хэт " +
        "давлаа — дахин «Халаах»", true); } }
      if (asmRun) { asmS = Math.min(1, asmS + dt / 4); drawAsm(t); if (asmS >= 1) { asmRun = false; asmDone |= { pl: 1, fa: 2, plc: 4, tg: 8 }[asmK]; X.note(`${ASM[asmK][0]} → ` +
        `${ASM[asmK][1]}${Number.isFinite(Ppack()) ? ` (P ≈ ${nf(Ppack(), 2)})` : ""}`); } }
      if (g4(dt) && dirtyS) { dirtyS = false; const f = melt();
        mp.scr.set((c, W, H) => { txt(c, `${+P.rate} °C/мин`, 14, 24, { f: F(20, 700), c: "#fdba74" }); txt(c, heat ? "ХАЛААЖ БАЙНА" : over ? "ХЭТЭРСЭН" : "зогссон", W - 14, 24, { f: F(18, 800), c:
          heat ? "#f87171" : "#94a3b8", a: "right" });
          txt(c, `${nf(Tb, 1)} °C`, W / 2, H * 0.55, { f: F(58, 800), c: "#fed7aa", a: "center" }); txt(c, f >= 0.99 ? "шингэн" : f > 0.01 ? `хайлж байна ${nf(100 * f, 0)}%` : "хатуу", W / 2, H - 20,
            { f: F(18, 700), c: "#fcd34d", a: "center" }); });
        smM.opacity = 1 - 0.65 * f; smM.color.copy(X.col(f > 0.5 ? "#fef9c3" : "#f8fafc")); }
    },
    read() {
      const k = curKey(), f = melt();
      return [["Бодис", nameOf(k)], ["Молийн масс", nf(molM(), 2), "г/моль"], ["Давхар холбоо", isFA(P.sub) ? (FA[P.sub][3].length ? FA[P.sub][3].map((d) => (d[1] ? "цис-" : "транс-") +
        d[0]).join(", ") : "байхгүй (ханасан)") : P.sub === "chl" ? "1 (C5=C6, цагирагт)" : "1 цис (олейл)"],
        ["Блокийн T", nf(Tb, 1), "°C"], ["Сорьцын төлөв", f >= 0.99 ? "шингэн (тунгалаг)" : f > 0.01 ? `хайлж байна ${nf(100 * f, 0)}%` : "хатуу"], ["Сүүлийн хэмжилт", meas.length ?
          nf(meas[meas.length - 1][2], 1) : "—", "°C"],
        ["Амфифил → бүтэц", `${ASM[asmK][0]} → ${asmS >= 1 ? ASM[asmK][1] : "—"}`], ["Савлалтын параметр P", Number.isFinite(Ppack()) ? nf(Ppack(), 2) : "амфифил биш"]];
    },
    busy: () => heat || asmRun || !!anim,
    snap: () => ({ seed, heat, Tb: +Tb.toFixed(3), Ts: +Ts.toFixed(3), Tst, meas: meas.slice(-30), tg: tgOn, tgN, asmS: +asmS.toFixed(3), asmDone, run: asmRun, over }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = num(s.seed, 1, 4294967295, 1) >>> 0; heat = s.heat === true; Tb = num(s.Tb, -80, 320, 20); Ts = num(s.Ts, -80, 320, 20); Tst = num(s.Tst, -80, 320, 20); over = s.over === true;
      const okK = (k) => typeof k === "string" && (SUBS.includes(k) || (k.startsWith("tg_") && isFA(k.slice(3))));
      meas = Array.isArray(s.meas) ? s.meas.slice(-30).filter((m) => Array.isArray(m) && m.length >= 3 && okK(m[0])).map((m) => [m[0], num(m[1], 0.5, 10, 2), num(m[2], -80, 320, 0)]) : [];
      tgOn = s.tg === true && isFA(P.sub); tgN = num(s.tgN, 0, 1e4, 0) | 0; asmK = P.asm; asmS = num(s.asmS, 0, 1, 0); asmDone = num(s.asmDone, 0, 15, 0) & 15; asmRun = s.run === true && asmS < 1;
      show(); asmLayout(); drawAsm(); bars(); dirtyS = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= dna — B-ДНХ угсрах, геометр хэмжих, Чаргафф, A260 хайлалт ======================= */
M.dna = (X) => {
  t3(); const P = X.p, MAXN = 24, S = 0.11, RISE = 3.38, TW = 360 / 10.5, HC = [-0.5, 3.7, -0.9]; // 1 Å = 0.11 дм
  const BC = { A: "#ef4444", T: "#f59e0b", G: "#22c55e", C: "#3b82f6" }, COMP = { A: "T", T: "A", G: "C", C: "G" }, PUR = { A: 1, G: 1 };
  const SEQ = { s1: ["Жишээ ген (16 хос)", "ATGCGTACGTTAGCCA"], s2: ["AT-баялаг (16 хос)", "AATTATAGATTTAAGT"], s3: ["GC-баялаг (16 хос)", "GCGGCCGCAGGCCGCG"], rnd: ["Санамсаргүй (20 хос)", ""] };
  const SMP = ["A", "B", "C", "D", "E"], GCL = [32, 38, 42, 46, 52, 58, 64, 70];
  const NAS = [[0.01, "0.01 M"], [0.05, "0.05 M"], [0.1, "0.1 M"], [0.2, "0.2 M"], [0.5, "0.5 M"], [1, "1.0 M"]];
  const MEAS = { rise: "Хос хоорондын өгсөлт", turn: "Нэг эргэлт дэх хос", diam: "Диаметр", maj: "Том ховил", min: "Жижиг ховил" }, MREF = { rise: 3.4, turn: 10.5, diam: 20, maj: 22, min: 12 }, MU = {
    rise: "Å", turn: "хос", diam: "Å", maj: "Å", min: "Å" };

  /* ---- 3D: мушгиа (Å координат, x — тэнхлэг) ---- */
  const hg = new T.Group(); hg.position.set(...HC); hg.scale.setScalar(S); X.g.add(hg);
  const sugIM = imesh(X, new T.CylinderGeometry(1.0, 1.0, 0.55, 5), own(X, "#f8fafc", { r: 0.4 }), 2 * MAXN, hg), phIM = imesh(X, new T.SphereGeometry(1.05, 12, 9), own(X, "#f59e0b", { r: 0.35, m: 0.2 }), 2 * MAXN, hg);
  const bbIM = imesh(X, unitCyl(6), own(X, "#cbd5e1", { r: 0.5 }), 4 * MAXN, hg), bsIM = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#ffffff", { r: 0.45 }), 2 * MAXN, hg);
  const hbIM = imesh(X, unitCyl(4), own(X, "#e0f2fe", { e: "#7dd3fc", ei: 0.7 }), 3 * MAXN, hg);
  X.tag(sugIM, "Дезоксирибоз (2′-дезокси, C1′ — суурьтай)"); X.tag(phIM, "Фосфатын бүлэг — элсэн чихэр-фосфатын нуруу (сөрөг цэнэгтэй)"); X.tag(bsIM, "Азотын суурь: A — улаан, T — шар, G — ногоон, C — " +
    "хөх; пурин урт, пиримидин богино");
  X.tag(hbIM, "Устөрөгчийн холбоо: A=T — 2, G≡C — 3");
  const cur = new T.Mesh(new T.TorusGeometry(10.5, 0.3, 8, 48), own(X, "#facc15", { e: "#facc15", ei: 0.6 })); cur.rotation.y = Math.PI / 2; hg.add(cur); X.tag(cur, "Дараагийн угсрах байрлал (ДНХ полимераз 5′→3′)");
  const dimM = X.cyl(0.3, 0.3, 1, "#fde047", { e: "#fde047", ei: 0.8 }); hg.add(dimM); dimM.visible = false;
  const mk = () => { const o = new T.Object3D(); hg.add(o); return o; }, dimMk = mk(), endMk = [mk(), mk(), mk(), mk()];
  const BCC = {}; for (const k in BC) BCC[k] = X.col(BC[k]); const BAD = X.col("#f43f5e");
  const tray = X.add(X.rbox(2.4, 0.16, 1.2, 0.05, "#e2e8f0"), -5.6, 0, 1.8); X.tag(tray, "Дезоксинуклеотид трифосфат (dATP, dTTP, dGTP, dCTP)");
  const trIM = imesh(X, new T.BoxGeometry(0.22, 0.07, 0.1), own(X, "#ffffff", { r: 0.5 }), 24); { const r = rng(5); for (let i = 0; i < 24; i++) { const k = "ATGC"[i % 4]; put(trIM, i, [-6.4 +
    (i % 4) * 0.55 + (r() - 0.5) * 0.2, 0.22, 1.5 + Math.floor(i / 4) * 0.12], 1); trIM.setColorAt(i, X.col(BC[k])); } U(trIM); }
  const uv = X.device({ w: 2.8, h: 1.3, d: 1.7, color: "#e5e7eb", screen: { w: 1.5, h: 0.6, x: 0.5, y: 0.8, px: 420, bg: "#04101f", fg: "#7dd3fc" }, label: "UV 260 нм", labelY: 0.2 }); X.add(uv.g, 4.9, 0, 0.6);
  X.tag(uv.g, "UV спектрофотометр, Пельтье кюветийн хянагч (20–98 °C)");
  const cuv = X.vessel("cyl", { r: 0.12, h: 0.6, color: "#e0f2fe", level: 0.7, op: 0.45 }); X.add(cuv.g, 4.2, 1.3, 0.6);
  const rk2 = X.rack(6, { gap: 0.36 }); X.add(rk2.g, 1.7, 0, 2.1); const tubes = rk2.slots.map((s, i) => { const v = X.vessel("tube", { r: 0.11, h: 0.95, color: i ? "#f1f5f9" : "#e0f2fe", level: 0.45,
    op: 0.5 }); X.add(v.g, 1.7 + s[0], 0.08, 2.1); return v; });
  X.tag(tubes[0].g, "Дээж: угсарсан ДНХ, A–E (үл мэдэгдэх организмын ДНХ)");
  const lbT = X.label("", [HC[0], 6.2, HC[2]], { cls: "big" }), lbD = X.label("", dimMk); lbD.show(false); X.label("UV 260 нм", [4.9, 2.5, 0.6]);
  const lbE = endMk.map((o) => X.label("", o));

  /* ---- төлөв ---- */
  let seed = 1, tpl = "", comp = "", mm = 0, autoU = false, meas = {}, compDone = 0, melts = [], curve = [], melting = false, Tm0 = 20, anim = null, smps = null, dirtyS = true, lastTm = null;
  let lenDone = 0;
  const g4 = gate(4), _w = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3(), M4 = new T.Matrix4();
  const N = () => tpl.length, pos = () => N() - 1 - comp.length; // шинэ гинж баруунаас зүүн тийш (5′→3′)
  const ax = (i) => (i - (N() - 1) / 2) * RISE, th = (i) => i * TW * D2R;
  const cyl = (x, r, a) => [x, r * Math.cos(a), r * Math.sin(a)];
  const pairAt = (i) => (i > pos() ? comp[N() - 1 - i] : null); // i-р байрлалын нөхөх суурь
  function samples() { const r = rk(seed, 31), ss = Math.floor(r() * 5), pool = GCL.slice(), out = [];
    for (let i = 0; i < 5; i++) { if (i === ss) { out.push({ ss: true, A: 24 + r() * 3, T: 31 + r() * 3, G: 23 + r() * 2 }); const o = out[i]; o.C = 100 - o.A - o.T - o.G; continue; }
      const gc = pool.splice(Math.floor(r() * pool.length), 1)[0] + (r() - 0.5) * 3; out.push({ ss: false, gc, A: (100 - gc) / 2, T: (100 - gc) / 2, G: gc / 2, C: gc / 2 }); }
    return out; }
  function setTpl() { const k = P.seq; if (k === "rnd") { const r = rk(seed, 21); tpl = Array.from({ length: 20 }, () => "ATGC"[Math.floor(r() * 4)]).join(""); } else tpl = SEQ[k][1]; }
  const gcOf = (s) => (s.length ? 100 * [...s].filter((c) => c === "G" || c === "C").length / s.length : 0);
  function placeMat(im, i, c, u, v, sx, sy, sz) { _a.set(...u).normalize(); _b.set(...v).normalize(); _c.crossVectors(_a, _b).normalize(); _b.crossVectors(_c, _a); M4.makeBasis(_a, _b, _c);
    M4.scale(_s.set(sx, sy, sz)); M4.setPosition(c[0], c[1], c[2]); im.setMatrixAt(i, M4); }
  function draw() {
    const n = N(), e = anim ? smooth(Math.min(1, anim.t)) : 1; let kb = 0, kh = 0;
    for (let i = 0; i < MAXN; i++) { if (i >= n) { [0, 1].forEach((s) => { hide(sugIM, 2 * i + s); hide(phIM, 2 * i + s); hide(bsIM, 2 * i + s); }); continue; }
      const x = ax(i), t0 = th(i), b1 = tpl[i], b2 = pairAt(i), fly = anim && anim.i === i ? (p) => vlerp(anim.from, p, e) : (p) => p;
      const s1 = cyl(x + 0.6, 5.9, t0 + 58 * D2R), s2 = cyl(x - 0.6, 5.9, t0 - 58 * D2R), p1 = cyl(x + 1.69, 8.9, t0 + 80 * D2R), p2 = cyl(x - 1.69, 8.9, t0 - 80 * D2R), mid = cyl(x, 0.5, t0);
      putN(sugIM, 2 * i, s1, [1, 0, 0], 1, 1, 1); if (i < n - 1) put(phIM, 2 * i, p1, 1); else hide(phIM, 2 * i);
      const dv = vsub(s2, s1), D = vlen(dv), u = vnorm(dv), wv = vnorm(vcross(u, [1, 0, 0])), l1 = (PUR[b1] ? 0.56 : 0.44) * D, a1 = vadd(s1, vmul(u, 0.5)), e1 = vadd(s1, vmul(u, l1 - 0.9));
      placeMat(bsIM, 2 * i, vlerp(a1, e1, 0.5), dv, [1, 0, 0], l1 - 1.4, 0.9, 2.4); bsIM.setColorAt(2 * i, BCC[b1]);
      if (b2) { const ok = COMP[b1] === b2, s2f = fly(s2), l2 = (PUR[b2] ? 0.56 : 0.44) * D, a2 = vsub(s2, vmul(u, 0.5)), e2 = vsub(s2, vmul(u, l2 - 0.9)), c2 = fly(vlerp(a2, e2, 0.5));
        putN(sugIM, 2 * i + 1, s2f, [1, 0, 0], 1, 1, 1); if (i > 0) put(phIM, 2 * i + 1, fly(p2), 1); else hide(phIM, 2 * i + 1);
        placeMat(bsIM, 2 * i + 1, ok ? c2 : vadd(c2, vmul(wv, 1.6)), dv, [1, 0, 0], l2 - 1.4, 0.9, 2.4); bsIM.setColorAt(2 * i + 1, ok ? BCC[b2] : BAD);
        if (ok && e >= 1) { const nh = b1 === "G" || b1 === "C" ? 3 : 2; for (let h = 0; h < nh; h++) { const o = vmul(wv, (h - (nh - 1) / 2) * 0.8); seg(hbIM, kh++, vadd(e1, o), vadd(e2, o), 0.14); } }
        if (i > 0 && pairAt(i - 1)) { const sp = cyl(ax(i - 1) - 0.6, 5.9, th(i - 1) - 58 * D2R); seg(bbIM, kb++, fly(p2), sp, 0.35); } seg(bbIM, kb++, s2f, fly(p2), 0.35); }
      else { hide(sugIM, 2 * i + 1); hide(phIM, 2 * i + 1); hide(bsIM, 2 * i + 1); }
      if (i < n - 1) { seg(bbIM, kb++, s1, p1, 0.35); seg(bbIM, kb++, p1, cyl(ax(i + 1) + 0.6, 5.9, th(i + 1) + 58 * D2R), 0.35); } }
    for (; kb < 4 * MAXN; kb++) hide(bbIM, kb); for (; kh < 3 * MAXN; kh++) hide(hbIM, kh); [sugIM, phIM, bbIM, bsIM, hbIM].forEach(U);
    const p = pos(); cur.visible = p >= 0; if (p >= 0) cur.position.set(ax(p), 0, 0);
    const ends = [[ax(0) - 3, cyl(0, 9, th(0) + 60 * D2R), "5′"], [ax(n - 1) + 3, cyl(0, 9, th(n - 1) + 60 * D2R), "3′"], [ax(n - 1) + 3, cyl(0, 9, th(n - 1) - 60 * D2R), "5′"], [ax(0) - 3, cyl(0, 9,
      th(0) - 60 * D2R), "3′"]];
    const nar = X.size().w < 560; ends.forEach(([x, c, t], k) => { const l = lbE[k]; l.set(t); l.show(!nar && (k < 2 || comp.length > 0)); endMk[k].position.set(x, c[1], c[2]); });
  }
  function ui() {
    const p = pos(), done = p < 0, box = X.ui(`<div style="font:600 13px/1.45 Manrope,system-ui,sans-serif;color:#334155"><b>Нөхөх гинж угсрах</b> — ${done ? "дууссан ✓" : `байрлал ${p + 1}/${N()}: ` +
      `загвар <b style="color:${BC[tpl[p]]}">${esc(tpl[p])}</b> → ?`}` +
      `<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">${"ATGC".split("").map((b) => `<button type="button" class="lab-btn" data-nb="${b}" ` +
        `style="min-width:52px;justify-content:center;border-color:${BC[b]}" ${done ? "disabled" : ""} aria-label="Нуклеотид ${b}"><b style="color:${BC[b]}">${b}</b></button>`).join("")}</div>` +
      `<small>5′-${esc(tpl)}-3′ (загвар) · үл тохирол: ${mm}</small></div>`);
    box.querySelectorAll("[data-nb]").forEach((b) => (b.onclick = () => place(b.dataset.nb)));
  }
  function place(b) {
    const p = pos(); if (p < 0 || !COMP[b]) return; const ok = COMP[tpl[p]] === b;
    _w.set(-5.6, 0.4, 1.8); hg.worldToLocal(_w); anim = { i: p, t: 0, from: [_w.x, _w.y, _w.z] };
    comp += b; if (!ok) { mm++; X.note(`Үл тохирол: ${tpl[p]}–${b} (комплементар нь ${tpl[p]}–${COMP[tpl[p]]})`, true); }
    if (pos() < 0) { X.step(0); X.note(`Нөхөх гинж дууслаа: ${N()} хос, үл тохирол ${mm}`); } ui(); draw(); X.sync();
  }
  function measure() {
    const k = P.meas, n = N(); if (n < 12) return; let v = NaN; const ang = (q) => Math.atan2(q[2], q[1]);
    const P1 = Array.from({ length: n - 1 }, (_, i) => cyl(ax(i) + 1.69, 8.9, th(i) + 80 * D2R)), P2 = Array.from({ length: n - 1 }, (_, i) => cyl(ax(i + 1) - 1.69, 8.9, th(i + 1) - 80 * D2R));
    const C1 = Array.from({ length: n }, (_, i) => cyl(ax(i), 5.9, th(i))); let a0 = [], b0 = [];
    if (k === "rise") { v = Math.abs(C1[6][0] - C1[5][0]); a0 = [C1[5][0], 0, 0]; b0 = [C1[6][0], 0, 0]; }
    else if (k === "turn") { let s = 0; for (let i = 1; i < n; i++) { let d = ang(C1[i]) - ang(C1[i - 1]); while (d < 0) d += TAU; s += d; } v = TAU / (s / (n - 1)); a0 = [ax(0), -11, 0];
      b0 = [ax(0) + v * RISE, -11, 0]; }
    else if (k === "diam") { let mx = 0, ia = 0, ib = 0; for (let i = 0; i < P1.length; i++) for (let j = 0; j < P2.length; j++) { const d = Math.hypot(P1[i][1] - P2[j][1], P1[i][2] - P2[j][2]);
      if (d > mx && Math.abs(P1[i][0] - P2[j][0]) < 3) { mx = d; ia = i; ib = j; } }
      v = mx + 2.2; a0 = [P1[ia][0], P1[ia][1], P1[ia][2]]; b0 = [P1[ia][0], P2[ib][1], P2[ib][2]]; }
    else { const pitch = 10.5 * RISE, grp = [], un2 = (Q) => { const un = []; let off = 0; Q.forEach((q, i) => { let a = ang(q) + off; if (i && a < un[i - 1] - Math.PI) { off += TAU; a += TAU;
      } if (i && a > un[i - 1] + Math.PI) { off -= TAU; a -= TAU; } un.push(a); }); return un; }, U1 = un2(P1), U2 = un2(P2);
      for (let az = 0; az < 12; az++) { const f0 = az * TAU / 12, hits = [];
        [[P1, U1], [P2, U2]].forEach(([Q, un], s) => { for (let i = 1; i < Q.length; i++) for (let m = -8; m <= 8; m++) { const tg = f0 + m * TAU; if (tg >= Math.min(un[i - 1], un[i]) &&
          tg < Math.max(un[i - 1], un[i])) hits.push([lerp(Q[i - 1][0], Q[i][0], (tg - un[i - 1]) / (un[i] - un[i - 1])), s]); } });
        hits.sort((p, q) => p[0] - q[0]); for (let i = 1; i < hits.length; i++) { const g = hits[i][0] - hits[i - 1][0]; if (hits[i][1] !== hits[i - 1][1] && g < pitch * 0.8 && (k === "min" ?
          g < pitch / 2 : g >= pitch / 2)) grp.push([g, hits[i - 1][0], hits[i][0], f0]); } }
      if (grp.length) { v = grp.reduce((a, g) => a + g[0], 0) / grp.length; const g = grp[0]; a0 = cyl(g[1], 9.6, g[3]); b0 = cyl(g[2], 9.6, g[3]); } }
    if (!Number.isFinite(v)) { X.note("Хэмжиж чадсангүй — гинжийг уртасгана уу", true); return; }
    v = +(v + rk(seed, 400 + Object.keys(meas).length).g() * 0.05 * (k === "turn" ? 0.1 : 1)).toFixed(2); meas[k] = v; X.step(1);
    const d = vsub(b0, a0), L = vlen(d); dimM.visible = true; dimM.position.set(...a0); dimM.scale.set(1, Math.max(0.01, L), 1); dimM.quaternion.setFromUnitVectors(UPV, _u.set(...d).normalize());
    lbD.show(true); lbD.set(`${MEAS[k]}: ${nf(v, 1)} ${MU[k]}`); dimMk.position.set(...vlerp(a0, b0, 0.5));
    X.row(["Геометр", MEAS[k], v, MREF[k], MU[k]]); X.step(1);
  }
  const smpOf = () => (P.smp === "bld" ? null : smps[SMP.indexOf(P.smp)]);
  function composition() {
    let c; const r = rk(seed, 600 + compDone);
    if (P.smp === "bld") { if (pos() >= 0) { X.note("Нөхөх гинжийг эхлээд дуусга", true); return; } const s = tpl + comp, n = s.length; c = {}; [..."ATGC"].forEach((b) =>
      (c[b] = 100 * [...s].filter((x) => x === b).length / n)); }
    else { const o = smpOf(); c = {}; [..."ATGC"].forEach((b) => (c[b] = Math.max(0, o[b] + r.g() * 0.4))); }
    const tot = c.A + c.T + c.G + c.C; [..."ATGC"].forEach((b) => (c[b] = 100 * c[b] / tot)); compDone |= 1 << (P.smp === "bld" ? 5 : SMP.indexOf(P.smp));
    X.chartCfg({ x: "Суурь", y: "мол %", lines: [{ y: 25, n: "25%", c: "#94a3b8" }] }); X.bars("ATGC".split("").map((b) => [b, +c[b].toFixed(1), BC[b]]));
    X.row([P.smp === "bld" ? "Угсарсан" : "Дээж " + P.smp, `A ${nf(c.A, 1)} · T ${nf(c.T, 1)} · G ${nf(c.G, 1)} · C ${nf(c.C, 1)}`, +(c.A / c.T).toFixed(2), +((c.A + c.G) / (c.T + c.C)).toFixed(2),
      `GC ${nf(c.G + c.C, 1)}%`]); X.step(2);
  }
  // Геномын урт, эргэлт, масс — хэмжсэн өгсөлт ба эргэлтээр; хосын тоо, эс/цөмийн хэмжээ — лавлах утга (ойролцоо)
  const ORG = { lam: ["λ фаг", 48502, 0.055, "капсид", "капсидаас"], eco: ["Гэдэсний савханцар", 4641652, 2, "эс", "эсээс"],
    sce: ["Талхны мөөгөнцөр", 12157105, 2, "цөм", "цөмөөс"], hsa: ["Хүн (гаплоид геном)", 3.1e9, 6, "цөм", "цөмөөс"] }, ORGK = Object.keys(ORG);
  const bits = (m) => [0, 1, 2, 3, 4, 5].filter((i) => m & (1 << i)).length;
  const fmtLen = (m) => (m < 1e-3 ? `${nf(m * 1e6, m < 1e-4 ? 1 : 0)} мкм` : m < 1 ? `${nf(m * 1e3, 2)} мм` : `${nf(m, 2)} м`);
  const fmtBp = (v) => { const e = Math.floor(Math.log10(Math.max(1, v))); return `${nf(v / 10 ** e, 2)}·10${[...String(e)].map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]).join("")}`; };
  function genome() {
    if (meas.rise == null) { X.note("Эхлээд «Хэмжих» → «Хос хоорондын өгсөлт»-ийг загвараас хэмж", true); return; }
    const o = ORG[P.org], Lm = o[1] * meas.rise * 1e-10, turns = o[1] / (meas.turn || 10.5), mw = o[1] * 650, pg = mw / 6.022e23 * 1e12, pack = Lm * 1e6 / o[2];
    lenDone |= 1 << ORGK.indexOf(P.org); dirtyS = true;
    X.row(["Геном: " + o[0], `${fmtBp(o[1])} хос → L = ${fmtLen(Lm)}`, `${fmtBp(turns)} эргэлт`, pg >= 0.01 ? `m ≈ ${nf(pg, 2)} пг` : `M ≈ ${fmtBp(mw)} г/моль`,
      `${o[3]} ≈ ${o[2]} мкм → ${nf(pack, 0)} дахин нягтарсан`]);
    X.note(`L = N·h = ${fmtBp(o[1])} × ${nf(meas.rise, 2)} Å = ${fmtLen(Lm)} — ${o[4]} ≈ ${nf(pack, 0)} дахин урт`);
    X.step(1);
  }
  function tmTrue() { const na = +P.na, o = smpOf(); if (!o) { const gc = gcOf(tpl), n = N(); return 81.5 + 16.6 * Math.log10(na) + 0.41 * gc - 675 / n - 1.2 * 100 * mm / n; } return o.ss ? NaN :
    81.5 + 16.6 * Math.log10(na) + 0.41 * o.gc; }
  const absAt = (T) => { const tm = tmTrue(), o = smpOf(), w = o ? 1.8 : 2.6; return Number.isFinite(tm) ? 0.8 * (1 + 0.37 / (1 + Math.exp(-(T - tm) / w))) : 0.8 * (1 + 0.12 * (T - 20) / 78); };
  function startMelt() { if (P.smp === "bld" && pos() >= 0) { X.note("Нөхөх гинжийг эхлээд дуусга", true); return; } melting = true; Tm0 = 20; curve = []; X.bars(null); X.chartCfg({ x: "T, °C", y:
    "A₂₆₀", lines: [] }); X.plotSet(0, []); X.step(3); }
  function calcTm() {
    if (curve.length < 30) { X.note("Эхлээд бүтэн хайлалтын муруй ав (20 → 98 °C)", true); return; }
    let best = -1, bi = 1; for (let i = 2; i < curve.length - 2; i++) { const d = curve[i + 2][1] + curve[i + 1][1] - curve[i - 1][1] - curve[i - 2][1]; if (d > best) { best = d; bi = i; } }
    const a0 = curve[0][1], a1 = curve[curve.length - 1][1], hyp = 100 * (a1 - a0) / a0, coop = best / Math.max(1e-6, a1 - a0) > 0.12;
    const tm = coop ? curve[bi][0] : NaN, gc = (tm - 81.5 - 16.6 * Math.log10(+P.na)) / 0.41; lastTm = { s: P.smp, tm, gc, hyp };
    melts.push([P.smp === "bld" ? 9 : SMP.indexOf(P.smp), Number.isFinite(tm) ? +tm.toFixed(1) : -1, Number.isFinite(gc) ? +gc.toFixed(1) : -1, +(+P.na).toFixed(2), +hyp.toFixed(1)]);
      if (melts.length > 12) melts.shift();
    if (coop) X.chartCfg({ lines: [{ x: +tm.toFixed(1), n: "Tm", c: "#7c3aed" }] });
    X.row([P.smp === "bld" ? "Угсарсан" : "Дээж " + P.smp, coop ? `Tm = ${nf(tm, 1)} °C` : "хамтын шилжилтгүй", `гиперхром ${nf(hyp, 0)}%`, `Na⁺ ${+P.na} M`, coop ? `GC ≈ ${nf(gc, 1)}%` : "нэг хэлхээт?"]); X.step(3);
    X.note(coop ? `Tm = ${nf(tm, 1)} °C → GC ≈ ${nf(gc, 1)}% (гиперхром эффект ${nf(hyp, 0)}%)` : `Огцом шилжилтгүй, гиперхром ердөө ${nf(hyp, 0)}% — давхар мушгиа биш байж магадгүй`);
  }
  function conclude() {
    const nm = Object.keys(meas).length, ssI = smps.findIndex((o) => o.ss), compN = [0, 1, 2, 3, 4].filter((i) => compDone & (1 << i)).length;
    const ds = melts.filter((m) => m[0] < 5 && m[1] > 0 && !smps[m[0]].ss), gcHit = ds.find((m) => (compDone & (1 << m[0])) && Math.abs(m[2] - smps[m[0]].gc) <= 4) || ds.find((m) => Math.abs(m[2] - smps[m[0]].gc) <= 4);
    const gcBest = ds.length ? Math.min(...ds.map((m) => Math.abs(m[2] - smps[m[0]].gc))) : NaN;
    const R = score("ДНХ-ийн загвар — дүгнэлт", [
      [pos() >= 0 ? 0 : autoU ? 0.4 : clamp(1 - 0.25 * mm, 0, 1), 20, pos() >= 0 ? `Нөхөх гинж дутуу (${comp.length}/${N()})` : `Нөхөх гинж: ${N()} хос, үл тохирол ${mm}${autoU ? " (автомат ашигласан)" : ""}`],
      [nm / 5, 15, `Геометр хэмжилт ${nm}/5: ` + Object.keys(meas).map((k) => `${MEAS[k]} ${nf(meas[k], 1)} ${MU[k]} (лавлах ${MREF[k]})`).join("; ")],
      [Math.min(1, compN / 3) * (compDone & (1 << ssI) ? 1 : 0.5), 10, `Суурийн найрлага ${compN}/5 дээж`],
      [P.ssg === SMP[ssI] ? 1 : 0, 10, `Чаргаффын дүрэм зөрчсөн (нэг хэлхээт) дээж: таны сонголт ${esc(P.ssg)}, зөв нь ${SMP[ssI]}`],
      [Math.min(1, ds.length / 2), 15, `Давхар хэлхээт ${ds.length} дээжийн Tm хэмжсэн`],
      [Math.min(1, bits(lenDone) / 2), 10, `Геномын урт (хэмжсэн өгсөлтөөр) ${bits(lenDone)} организмд тооцсон` +
        (bits(lenDone) ? `; хүний гаплоид геном ≈ ${fmtLen(3.1e9 * (meas.rise || 3.4) * 1e-10)} (лавлах ≈ 1 м)` : "")],
      [gcHit ? 1 : Number.isFinite(gcBest) ? clamp(1 - (gcBest - 4) / 6, 0, 1) : 0, 20, Number.isFinite(gcBest) ? `Tm-ээс тооцсон GC% найрлагатай ${nf(gcBest, 1)}%-ийн зөрүүтэй (≤ 4% — бүтэн)` : "Tm → GC% тооцоо алга"],
    ], `Томьёо: Tm = 81.5 + 16.6·log[Na⁺] + 0.41·GC% (урт ДНХ); олигонуклеотидод − 675/N. Угсарсан ДНХ: GC ${nf(gcOf(tpl), 0)}%, онолын Tm ≈ ${nf(81.5 + 16.6 * Math.log10(+P.na) +
      0.41 * gcOf(tpl) - 675 / N(), 1)} °C (${+P.na} M Na⁺).`);
    X.result(R.html); X.step(4);
  }

  const I = {
    title: "ДНХ-ийн давхар мушгиа: угсрах, геометр, Чаргафф, хайлах температур",
    goal: "Загвар гинжид <b>нөхөх нуклеотидыг сонгож</b> B-ДНХ-ийн давхар мушгиаг угсрах (A=T 2, G≡C 3 устөрөгчийн холбоо, эсрэг зэрэгцээ 5′→3′); загвараас <b>өгсөлт, нэг эргэлт дэх хос, диаметр, том " +
      "ба жижиг ховилыг хэмжих</b>; үл мэдэгдэх дээжүүдийн суурийн найрлагаар <b>Чаргаффын дүрмийг</b> шалгаж нэг хэлхээт дээжийг илрүүлэх; <b>A260 хайлалтын муруйгаас Tm</b> тодорхойлж GC%-ийг " +
      "тооцоолох.",
    kit: ["B-ДНХ-ийн загвар (1 Å ≈ 0.11 дм), dATP, dTTP, dGTP, dCTP", "Хэмжих хэрэгсэл (загвар дээрх штангенциркуль)", "Үл мэдэгдэх ДНХ-ийн дээж A–E (≈ 50 мкг/мл)", "Хүчиллэг гидролиз + ӨҮШХ (суурийн " +
      "найрлага)", "UV спектрофотометр 260 нм, Пельтье кювет 20–98 °C", "NaCl буфер 0.01–1.0 M"],
    theory: "<p><b>B-ДНХ</b> (Уотсон–Крик): баруун гар давхар мушгиа, хос хоорондын өгсөлт ≈ 3.4 Å, нэг эргэлтэд ≈ 10.5 хос (алхам ≈ 35.7 Å), диаметр ≈ 20 Å; хоёр гинж эсрэг зэрэгцээ (5′→3′ ба 3′→5′). " +
      "Гликозидын холбоонууд суурийн хосын нэг талд байдаг тул <b>том (≈ 22 Å)</b> ба <b>жижиг (≈ 12 Å)</b> ховил үүснэ. Пурин (A, G) — пиримидинтэй (T, C) хосолно: A=T 2, G≡C 3 H-холбоо.</p>" +
      "<p><b>Чаргаффын дүрэм</b> (давхар хэлхээт ДНХ): [A] = [T], [G] = [C], (A + G)/(T + C) = 1; GC% зүйл бүрт өөр. Нэг хэлхээт вирусын ДНХ дүрмийг зөрчинө.</p>" +
      "<p><b>Хайлалт:</b> халаахад суурийн H-холбоо, давхарлалт задарч A₂₆₀ ≈ 37% өснө (<b>гиперхром эффект</b>); Tm — хагас нь задрах температур. Урт ДНХ: Tm ≈ 81.5 + 16.6·log[Na⁺] + 0.41·GC% " +
        "(эмпирик); олигонуклеотид: − 675/N, үл тохирол бүр (1%) ≈ −1.2 °C. Дээжийн GC% ба шилжилтийн өргөн — <b>сургалтын утга</b> (туршилт бүрт санамсаргүй).</p>" +
      "<p><b>Геномын урт:</b> L = N·h (h ≈ 3.4 Å) — гэдэсний савханцрын 4.6·10⁶ хос ≈ 1.6 мм (эсийн уртаас ~800 дахин), хүний гаплоид 3.1·10⁹ хос ≈ 1 м. " +
      "Нэг хосын молийн масс ≈ 650 г/моль. Иймээс ДНХ гистон, нуклеосомоор нягт багцлагддаг.</p>",
    safety: "Нитрил бээлий, хамгаалах шил. UV чийдэн нүд, арьсанд хортой — тагийг хаасан байхад асаана. ДНХ-ийн дээжийг нуклеазаас хамгаалж мөсөн дээр хадгална. Хүчиллэг гидролизийн (HClO₄/HCOOH) " +
      "уусмалыг татах шүүгээнд, хүчлийг усанд (эсрэгээр биш) шингэлнэ. Халуун кюветийг хөргөсний дараа авна.",
    steps: ["Доорх A/T/G/C товчоор загвар гинжийн хос бүрт нөхөх нуклеотидыг сонгож давхар мушгиаг угсар", "«Хэмжих»: өгсөлт, нэг эргэлт дэх хос, диаметр, том ба жижиг ховил (5 үзүүлэлт)", "Дээж A–E " +
      "ба угсарсан ДНХ-ийн суурийн найрлагыг хэмжиж Чаргаффын дүрмийг шалга, нэг хэлхээт дээжийг сонго; хэмжсэн өгсөлтөөр " +
      "геномын урт, эргэлтийн тоо, массыг тооцоол (организм сонгоод «Геномын урт»)", "«Хайлалт» 20 → 98 °C, «Tm ба GC% тооцоолох» — найрлагатай харьцуул", "«Дүгнэлт» — оноо, лавлах " +
      "утгатай харьцуулалт"],
    params: [
      { k: "seq", n: "Загвар гинж", opts: Object.keys(SEQ).map((k) => [k, SEQ[k][0]]), v: "s1" },
      { k: "meas", n: "Хэмжих үзүүлэлт", opts: Object.keys(MEAS).map((k) => [k, MEAS[k]]), v: "rise" },
      { k: "smp", n: "Дээж (найрлага, хайлалт)", opts: [["bld", "Угсарсан ДНХ"]].concat(SMP.map((s) => [s, "Үл мэдэгдэх дээж " + s])), v: "bld" },
      { k: "na", n: "Na⁺ концентраци", opts: NAS, v: 0.1 },
      { k: "ssg", n: "Нэг хэлхээт гэж үзэж буй дээж", opts: SMP.map((s) => [s, "Дээж " + s]), v: "A" },
      { k: "org", n: "Геномын урт тооцох организм", opts: ORGK.map((k) => [k, ORG[k][0]]), v: "eco" },
    ],
    actions: [{ k: "auto", n: "Үлдсэнийг автоматаар угсрах", icon: "play" }, { k: "meas", n: "Хэмжих", icon: "board" }, { k: "comp", n: "Суурийн найрлага (гидролиз + ӨҮШХ)", icon: "drop" },
      { k: "len", n: "Геномын урт (L = N·h)", icon: "board" },
      { k: "melt", n: "Хайлалт 20 → 98 °C", icon: "zap" }, { k: "tm", n: "Tm ба GC% тооцоолох", icon: "board" }, { k: "chk", n: "Дүгнэлт", icon: "check", pri: true }],
    chart: { x: "T, °C", y: "A₂₆₀", type: "line", series: [{ n: "A₂₆₀", c: "#2563eb" }] },
    cols: ["Дээж / хэмжилт", "Үр дүн", "A/T эсвэл утга", "(A+G)/(T+C) эсвэл лавлах", "Тайлбар"],
    view: { pos: [0.4, 7.2, 16.4], target: [0, 2.6, 0] },
    reset() { seed = newSeed(); smps = samples(); setTpl(); comp = ""; mm = 0; autoU = false; meas = {}; compDone = 0; melts = []; curve = []; melting = false; anim = null; lastTm = null; lenDone = 0;
      dimM.visible = false; lbD.show(false);
      X.clearRows(); X.plotClear(); X.bars(null); X.chartCfg({ x: "T, °C", y: "A₂₆₀", lines: [] }); X.result(null); labels(); draw(); ui(); },
    onParam(k) {
      if (k === "seq") { setTpl(); comp = ""; mm = 0; autoU = false; anim = null; labels(); draw(); ui(); }
      else if (k === "smp") { tubes.forEach((t, i) => t.setColor(i === (P.smp === "bld" ? 0 : SMP.indexOf(P.smp) + 1) ? "#bae6fd" : "#f1f5f9", 0.5)); melting = false; }
      dirtyS = true;
    },
    onAction(k) {
      if (k === "auto") { if (pos() < 0) { X.note("Нөхөх гинж аль хэдийн дууссан"); return; } while (pos() >= 0) comp += COMP[tpl[pos()]]; autoU = true; anim = null; draw(); ui(); X.step(0); }
      else if (k === "meas") measure();
      else if (k === "comp") composition();
      else if (k === "len") genome();
      else if (k === "melt") startMelt();
      else if (k === "tm") calcTm();
      else if (k === "chk") conclude();
      dirtyS = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); hg.rotation.x += dt * 0.18;
      if (anim) { anim.t += dt / 0.8; if (anim.t >= 1) anim = null; draw(); }
      if (melting) { const T0 = Tm0; Tm0 = Math.min(98, Tm0 + dt * 13); for (let Tq = Math.ceil(T0); Tq <= Tm0 && curve.length < 80; Tq++) { if (curve.length &&
        curve[curve.length - 1][0] >= Tq) continue; const a = +(absAt(Tq) + rk(seed, 2000 + Tq + 97 * melts.length).g() * 0.003).toFixed(4); curve.push([Tq, a]); X.plot(0, Tq, a); }
        if (Tm0 >= 98) { melting = false; X.note("Хайлалт дууслаа — «Tm ба GC% тооцоолох»"); } dirtyS = true; }
      if (g4(dt) && dirtyS) { dirtyS = false; const Tn = melting ? Tm0 : curve.length ? curve[curve.length - 1][0] : 20, a = curve.length ? curve[curve.length - 1][1] : absAt(20);
        uv.scr.set((c, W, H) => { txt(c, `${P.smp === "bld" ? "Угсарсан ДНХ" : "Дээж " + P.smp} · Na⁺ ${+P.na} M`, 14, 24, { f: F(19, 700), c: "#7dd3fc" }); txt(c, `${nf(Tn, 1)} °C`, W - 14, 24, { f:
          F(22, 800), c: "#fde68a", a: "right" });
          txt(c, `A₂₆₀ = ${nf(a, 3)}`, W / 2, H * 0.55, { f: F(46, 800), c: "#bae6fd", a: "center" }); txt(c, melting ? "халааж байна…" : lastTm && Number.isFinite(lastTm.tm) ? `Tm = ${nf(lastTm.tm,
            1)} °C` : "бэлэн", W / 2, H - 20, { f: F(18, 700), c: "#a5b4fc", a: "center" }); });
        cuv.setColor(melting ? "#c7d2fe" : "#e0f2fe", 0.45); }
    },
    read() {
      const s = tpl + comp, c = (b) => [...s].filter((x) => x === b).length, done = pos() < 0;
      return [["Загвар 5′→3′", tpl], ["Нөхөх гинж", `${comp.length}/${N()}${done ? " ✓" : ""}`], ["Үл тохирол", String(mm)], ["GC (загвар)", nf(gcOf(tpl), 1), "%"],
        ["A / T / G / C (угсарсан)", `${c("A")} / ${c("T")} / ${c("G")} / ${c("C")}`], ["(A+G)/(T+C)", done ? nf((c("A") + c("G")) / Math.max(1, c("T") + c("C")), 2) : "—"],
        ["Эргэлт", `${nf(N() / 10.5, 2)} (${N()} хос)`], ["Сүүлийн Tm", lastTm && Number.isFinite(lastTm.tm) ? nf(lastTm.tm, 1) : "—", "°C"], ["Tm-ээс GC", lastTm && Number.isFinite(lastTm.gc) ?
          nf(lastTm.gc, 1) : "—", "%"]];
    },
    busy: () => melting || !!anim,
    snap: () => ({ seed, comp, mm, au: autoU, meas, cd: compDone, ln: lenDone, melts: melts.slice(-12), curve: curve.slice(-80), mt: melting, T0: +Tm0.toFixed(2), lt: lastTm ? [lastTm.s,
      Number.isFinite(lastTm.tm) ? +lastTm.tm.toFixed(2) : -1, Number.isFinite(lastTm.gc) ? +lastTm.gc.toFixed(2) : -1, +lastTm.hyp.toFixed(1)] : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = num(s.seed, 1, 4294967295, 1) >>> 0; smps = samples(); setTpl(); anim = null;
      comp = typeof s.comp === "string" ? [...s.comp].filter((c) => COMP[c]).slice(0, N()).join("") : ""; mm = num(s.mm, 0, MAXN, 0) | 0; autoU = s.au === true;
      meas = {}; if (s.meas && typeof s.meas === "object") for (const k of Object.keys(MEAS)) if (s.meas[k] != null) meas[k] = num(s.meas[k], 0, 100, 0);
      compDone = num(s.cd, 0, 63, 0) & 63; lenDone = num(s.ln, 0, 15, 0) & 15; melts = Array.isArray(s.melts) ? s.melts.slice(-12).filter((m) => Array.isArray(m) && m.length >= 5).map((m) =>
        [num(m[0], 0, 9, 0) | 0, num(m[1], -1, 150,
        -1), num(m[2], -1, 150, -1), num(m[3], 0, 1, 0.1), num(m[4], -100, 200, 0)]).filter((m) => m[0] < 5 || m[0] === 9) : [];
      curve = Array.isArray(s.curve) ? s.curve.slice(-80).filter((q) => Array.isArray(q) && q.length >= 2).map((q) => [num(q[0], 0, 100, 20), num(q[1], 0, 5, 0.8)]) : [];
      melting = s.mt === true; Tm0 = num(s.T0, 20, 98, 20);
      const l = Array.isArray(s.lt) ? s.lt : null; lastTm = l ? { s: oneOf(l[0], ["bld"].concat(SMP), "bld"), tm: num(l[1], -1, 150, -1) < 0 ? NaN : num(l[1], 0, 150, 0), gc: num(l[2], -1, 150,
        -1) < 0 ? NaN : num(l[2], 0, 150, 0), hyp: num(l[3], -100, 200, 0) } : null;
      labels(); draw(); ui(); dirtyS = true;
    },
    dispose() { X.ui(""); },
  };
  function labels() { lbT.set(X.size().w < 560 ? `B-ДНХ · ${N()} хос` : `B-ДНХ: ${SEQ[P.seq][0]} · GC ${nf(gcOf(tpl), 0)}% · ${nf(N() / 10.5, 1)} эргэлт`); }
  return I;
};

/* ======================= rna — РНХ: рибоз/урацил, хоёрдогч бүтэц (нугалалт), үс хавчаарын Tm, ДНХ/РНХ таних сорил ======================= */
M.rna = (X) => {
  t3(); const P = X.p, MAXN = 80, FG = [0.4, 3.75, -1.6], BW = 8.4, BH = 5.0, WP = 1.5, SMPS = ["S1", "S2", "S3", "S4"];
  const BCOL = { A: "#ef4444", U: "#a855f7", G: "#22c55e", C: "#3b82f6" };
  // Хөрш суурийн параметр (Xia ба бусад, 1998; 1 M NaCl): 5′XY3′ → [ΔG°37, ΔH°] ккал/моль. G·U оролцсон stack — [−1.3, −8.0] (хялбаршуулсан, сургалтын утга)
  const NN = { AA: [-0.93, -6.82], UU: [-0.93, -6.82], AU: [-1.10, -9.38], UA: [-1.33, -7.69], CU: [-2.08, -10.48], AG: [-2.08, -10.48], CA: [-2.11, -10.44],
    UG: [-2.11, -10.44], GU: [-2.24, -11.40], AC: [-2.24, -11.40], GA: [-2.35, -12.44], UC: [-2.35, -12.44], CG: [-2.36, -10.64], GG: [-3.26, -13.39], CC: [-3.26, -13.39],
    GC: [-3.42, -14.88] };
  const WC = { AU: 1, UA: 1, GC: 1, CG: 1 }, WB = { GU: 1, UG: 1 }, LOOPG = [9, 9, 9, 5.4, 5.6, 5.7, 5.4, 6.0, 6.1, 6.2];
  const hpLoop = (n) => (n <= 9 ? LOOPG[n] : 6.2 + 1.75 * 0.6163 * Math.log(n / 9));
  // [нэр, дараалал 5′→3′, хоёрдогч бүтэц (цэг-хаалт), богино нэр]
  const MOL = {
    hp_gc: ["Үс хавчаар — GC-баялаг иш (5 хос), GAAA гогцоо", "GCGGCGAAAGCCGC", "(((((....)))))", "GC үс хавчаар"],
    hp_au: ["Үс хавчаар — AU-баялаг иш (7 хос), UUCG гогцоо", "GAUAUACUUCGGUAUAUC", "(((((((....)))))))", "AU үс хавчаар"],
    hp_gu: ["Үс хавчаар — G·U хэлбэлзэх 2 хостой иш (7 хос)", "GCUGGUCGAAAGACUGGC", "(((((((....)))))))", "G·U үс хавчаар"],
    trna: ["тРНХ-Phe (хөрөнгийн мөөгөнцөр, 76 нт, өөрчлөгдсөн суурийг энгийнээр)", "GCGGAUUUAGCUCAGUUGGGAGAGCGCCAGACUGAAGAUCUGGAGGUCCUGUGUUCGAUCCACAGAAUUCGCACCA",
      "(((((((..((((........)))).(((((.......))))).....(((((.......))))))))))))....", "тРНХ-Phe"],
    mrna: ["Бактерийн мРНХ-ийн хэсэг: SD, AUG … UAA, терминатор", "GAAGGAGGUAAAUAAUGGCUAGCAAAUAAGAGCCCGCCUUCGGGCGGGCUUUU",
      ".".repeat(31) + "(((((((....)))))))....", "мРНХ"],
    rrna: ["рРНХ-ийн 3 салаат уулзварын загвар (сургалтын дараалал)", "GCGGAUAAGCCUGAGCGGAAACGCAAGGCACGAGCUUCGGCUCGAACAUCCGC",
      "((((((..((((..(((....))).)))).(((((....)))))...))))))", "рРНХ хэсэг"],
  };
  const MK = Object.keys(MOL), HP = ["hp_gc", "hp_au", "hp_gu"];
  const ANN = { trna: [[0, "5′"], [75, "3′-CCA — амин хүчил"], [34, "Антикодон GAA (кодон UUC)"], [17, "D гогцоо"], [56, "TΨC гогцоо"]],
    mrna: [[4, "SD дараалал AGGAGG"], [15, "AUG — эхлэх кодон"], [27, "UAA — төгсгөх"], [39, "Терминаторын үс хавчаар"], [51, "U-цуваа"]],
    rrna: [[0, "5′"], [18, "GNRA гогцоо"], [36, "UUCG гогцоо"], [45, "3 салаат уулзвар"], [13, "Дотоод гогцоо"]] };
  const SHORT = ["Орцинол", "ДФА", "KOH"], TESTS = [["Орцинол", "A₆₆₅", "#15803d", "#16a34a"], ["Дифениламин", "A₅₉₅", "#1e40af", "#2563eb"], ["0.3 M KOH, 37 °C", "хүчилд уусах %", "#f1f5f9", "#64748b"]];

  function pairsOf(db) { const st = [], pt = new Array(db.length).fill(-1); for (let i = 0; i < db.length; i++) { if (db[i] === "(") st.push(i); else if (db[i] === ")" && st.length) {
    const j = st.pop(); pt[i] = j; pt[j] = i; } } return pt; }
  // Бүтцийн шинжилгээ: хос, иш, гогцоо; ΔG°37 = Σ stack + гогцоо (үс хавчаар — Turner; дотоод 1.0 + 0.6n, олон салаат 3.4 + 0.4·иш — хялбаршуулсан)
  function stats(k) {
    const s = MOL[k][1], pt = pairsOf(MOL[k][2]), n = s.length, o = { n, gc: 0, au: 0, gu: 0, stems: 0, hp: 0, il: 0, ml: 0, dG: 0, dH: 0, comp: { A: 0, U: 0, G: 0, C: 0 } };
    for (let i = 0; i < n; i++) {
      o.comp[s[i]]++; const j = pt[i]; if (j <= i) continue; const pr = s[i] + s[j];
      if (WB[pr]) o.gu++; else if (pr === "GC" || pr === "CG") o.gc++; else o.au++;
      if (!(i > 0 && pt[i - 1] === j + 1)) o.stems++;
      if (pt[i + 1] === j - 1) { const v = WC[pr] && WC[s[i + 1] + s[j - 1]] ? NN[s[i] + s[i + 1]] : [-1.3, -8.0]; o.dG += v[0]; o.dH += v[1]; continue; }
      let inner = 0, un = 0; for (let q = i + 1; q < j; q++) { if (pt[q] > q) { inner++; q = pt[q]; } else un++; }
      if (!inner) { o.hp++; o.dG += hpLoop(un); } else if (inner === 1) { o.il++; o.dG += 1.0 + 0.6 * un; } else { o.ml++; o.dG += 3.4 + 0.4 * (inner + 1); }
    }
    o.dS = (o.dH - o.dG) / 310.15; o.tm = HP.includes(k) && o.dS < 0 ? o.dH / o.dS - 273.15 : NaN; o.pp = 200 * (o.gc + o.au + o.gu) / n; return o;
  }
  // Хоёрдогч бүтцийн байрлал: иш — шат (алхам 1, хосын өргөн WP), гогцоо — тойрог (нуман хөвч), гадна гинж — шулуун; иш A-хэлбэрээр бага зэрэг мушгина
  function layout(k) {
    const pt = pairsOf(MOL[k][2]), n = pt.length, p = Array.from({ length: n }, () => [0, 0]), tf = new Array(n).fill(-1);
    const R0 = (nl, nc) => { let a = WP / 2, b = 300; for (let q = 0; q < 50; q++) { const r = (a + b) / 2; if (nl * 2 * Math.asin(Math.min(1, 0.5 / r)) + nc * 2 * Math.asin(Math.min(1,
      WP / 2 / r)) > TAU) a = r; else b = r; } return (a + b) / 2; };
    function stem(k0, l0, P1, P2, d) { let m = 0; p[k0] = P1; p[l0] = P2;
      while (k0 + m + 1 < l0 - m - 1 && pt[k0 + m + 1] === l0 - m - 1) { m++; p[k0 + m] = [P1[0] + d[0] * m, P1[1] + d[1] * m]; p[l0 - m] = [P2[0] + d[0] * m, P2[1] + d[1] * m]; }
      for (let r = 0; r <= m; r++) tf[k0 + r] = tf[l0 - r] = m ? r / m : 0;
      loop(k0 + m, l0 - m, d); }
    function loop(i, j, d) {
      const el = []; for (let q = i + 1; q < j; q++) { if (pt[q] > q) { el.push([q, pt[q]]); q = pt[q]; } else el.push([q]); }
      const nc = 1 + el.filter((e) => e.length === 2).length, R = R0(el.length + 1, nc), h = Math.sqrt(Math.max(0, R * R - WP * WP / 4));
      const C = [(p[i][0] + p[j][0]) / 2 + d[0] * h, (p[i][1] + p[j][1]) / 2 + d[1] * h], t1 = 2 * Math.asin(Math.min(1, 0.5 / R)), tW = 2 * Math.asin(Math.min(1, WP / 2 / R));
      const sgn = (p[i][0] - C[0]) * (p[j][1] - C[1]) - (p[i][1] - C[1]) * (p[j][0] - C[0]) > 0 ? -1 : 1; let a = Math.atan2(p[i][1] - C[1], p[i][0] - C[0]);
      const at = () => [C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)];
      for (const e of el) { a += sgn * t1; const P1 = at(); if (e.length === 1) { p[e[0]] = P1; continue; } a += sgn * tW; const P2 = at(), mx = (P1[0] + P2[0]) / 2 - C[0],
        my = (P1[1] + P2[1]) / 2 - C[1], L = Math.hypot(mx, my) || 1; stem(e[0], e[1], P1, P2, [mx / L, my / L]); }
    }
    let x = 0; for (let q = 0; q < n; q++) { if (pt[q] > q) { const l = pt[q]; stem(q, l, [x, 0], [x + WP, 0], [0, -1]); x += WP + 1; q = l; } else { p[q] = [x, 0]; x += 1; } }
    const q3 = p.map((v) => [v[0], v[1], 0]);
    for (let i = 0; i < n; i++) { const j = pt[i]; if (j <= i || tf[i] < 0) continue; const ph = 0.9 * Math.sin(Math.PI * tf[i]), c = Math.cos(ph), s = Math.sin(ph);
      const mx = (p[i][0] + p[j][0]) / 2, my = (p[i][1] + p[j][1]) / 2, hx = (p[i][0] - p[j][0]) / 2, hy = (p[i][1] - p[j][1]) / 2, hl = Math.hypot(hx, hy);
      q3[i] = [mx + hx * c, my + hy * c, hl * s]; q3[j] = [mx - hx * c, my - hy * c, -hl * s]; }
    const xs = q3.map((v) => v[0]), ys = q3.map((v) => v[1]), x0 = (Math.min(...xs) + Math.max(...xs)) / 2, y0 = (Math.min(...ys) + Math.max(...ys)) / 2;
    const sc = Math.min(BW / (Math.max(...xs) - Math.min(...xs) + 1.2), BH / (Math.max(...ys) - Math.min(...ys) + 1.2), 0.42), rows = Math.ceil(n / 20);
    const pos = q3.map((v) => [(v[0] - x0) * sc, (v[1] - y0) * sc, v[2] * sc]);
    const lin = Array.from({ length: n }, (_, i) => { const r = Math.floor(i / 20), c = i % 20, m = Math.min(20, n); return [((r % 2 ? m - 1 - c : c) - (m - 1) / 2) * sc * 1.1,
      ((rows - 1) / 2 - r) * sc * 2.2, 0]; });
    return { pt, pos, lin, sc, seq: MOL[k][1], n };
  }

  /* ---- ДНХ ↔ РНХ мономер: рибоз/2′-дезоксирибоз (C3′-endo), урацил/тимин ---- */
  function sugar(deoxy) {
    const m = MB(), rp = ringPts(5, 0.28), nm = ["C3′", "C4′", "O4′", "C1′", "C2′"], id = rp.map((r, k) => m.a(k === 2 ? "O" : "C", r.p, nm[k]));
    for (let k = 0; k < 5; k++) m.b(id[k], id[(k + 1) % 5]);
    const S = (k, hw, g, nms) => m.sub(id[k], g, subDir(rp[k], hw, false), rp[k].tan, nms);
    S(3, "u", "OH", ["O1′"]); S(3, "d", "H"); const h2 = S(4, "d", deoxy ? "H" : "OH", ["X2′"]); S(4, "u", "H");
    S(0, "d", "OH", ["O3′"]); S(0, "u", "H"); S(1, "u", "CH2OH", ["C5′", "O5′"]); S(1, "d", "H");
    m.A[h2].hl = true; if (!deoxy) m.A[h2 + 1].hl = true; m.hi = h2; return center(m);
  }
  function pyr(thy) {
    const m = MB(), rp = ringPts(6, 0, 1.39), nm = ["N1", "C2", "N3", "C4", "C5", "C6"], id = rp.map((r, k) => m.a(nm[k][0], r.p, nm[k]));
    for (let k = 0; k < 6; k++) m.b(id[k], id[(k + 1) % 6], k === 4 ? 2 : 1);
    const S = (k, g) => m.sub(id[k], g, rp[k].rad, rp[k].tan);
    S(0, "H"); S(1, "O="); S(2, "H"); S(3, "O="); const c5 = S(4, thy ? "CH3" : "H"); S(5, "H");
    m.A[c5].hl = true; if (thy) for (let q = c5 + 1; q < c5 + 4; q++) m.A[q].hl = true; m.hi = c5;
    m.A.forEach((a) => { a.p = [a.p[0], -a.p[2], a.p[1]]; }); return center(m);
  }
  const CMP = { sug: [sugar(false), sugar(true), "β-D-рибоз (РНХ)", "2′-дезокси-β-D-рибоз (ДНХ)", "2′-OH", "2′-H"],
    base: [pyr(false), pyr(true), "Урацил (РНХ)", "Тимин = 5-метилурацил (ДНХ)", "C5–H", "C5–CH₃"] };

  /* ---- 3D ---- */
  turntable(X, -4.4, 2.1, 1.5);
  const mg = new T.Group(); mg.position.set(-4.4, 1.85, 2.1); mg.scale.setScalar(0.3); X.g.add(mg); const mol = molR(X, mg, 64, 76);
  const mk = (par) => { const o = new T.Object3D(); par.add(o); return o; }, cMk = [mk(mg), mk(mg)], hMk = [mk(mg), mk(mg)];
  X.tag(X.add(X.rbox(BW + 0.9, BH + 0.9, 0.1, 0.12, "#1e293b"), FG[0], FG[1] - BH / 2 - 0.45, FG[2] - 0.55), "Хоёрдогч бүтцийн самбар");
  [-1, 1].forEach((sx) => X.add(X.cyl(0.05, 0.05, FG[1] - BH / 2 - 0.45, "#94a3b8", { m: 0.6 }), FG[0] + sx * (BW / 2 - 0.3), 0, FG[2] - 0.55));
  const fg = new T.Group(); fg.position.set(...FG); X.g.add(fg);
  const ntIM = imesh(X, new T.SphereGeometry(1, LOW() ? 10 : 14, LOW() ? 8 : 10), own(X, "#ffffff", { r: 0.4 }), MAXN, fg);
  const bbIM = imesh(X, unitCyl(6), own(X, "#cbd5e1", { r: 0.5 }), MAXN, fg), bpIM = imesh(X, unitCyl(6), own(X, "#ffffff", { r: 0.4, e: "#0c4a6e", ei: 0.3 }), MAXN / 2, fg);
  X.tag(ntIM, "Нуклеотид: A — улаан, U — нил ягаан, G — ногоон, C — хөх"); X.tag(bbIM, "Рибоз-фосфатын нуруу (5′→3′)");
  X.tag(bpIM, "Суурийн хос: G≡C — цагаан (зузаан), A=U — цайвар хөх, G·U хэлбэлзэх — ягаан (нимгэн)");
  const NC = {}; for (const b in BCOL) NC[b] = X.col(BCOL[b]); const PC = [X.col("#f8fafc"), X.col("#7dd3fc"), X.col("#f472b6")];
  const aMk = [0, 1, 2, 3, 4].map(() => mk(fg));
  const uv = X.device({ w: 2.8, h: 1.3, d: 1.7, color: "#e5e7eb", screen: { w: 1.5, h: 0.6, x: 0.5, y: 0.8, px: 420, bg: "#04101f", fg: "#c4b5fd" }, label: "UV 260 нм", labelY: 0.2 });
  X.add(uv.g, 5.2, 0, 0.9); X.tag(uv.g, "UV спектрофотометр, Пельтье кювет 15–95 °C — үс хавчаарын хайлалт");
  const cuv = X.vessel("cyl", { r: 0.12, h: 0.6, color: "#ede9fe", level: 0.7, op: 0.45 }); X.add(cuv.g, 4.5, 1.3, 0.9);
  const rack = X.rack(4, { gap: 0.42 }); X.add(rack.g, 1.6, 0, 2.4);
  const tubes = rack.slots.map((s) => { const v = X.vessel("tube", { r: 0.11, h: 0.95, color: "#f1f5f9", level: 0.45, op: 0.5 }); X.add(v.g, 1.6 + s[0], 0.08, 2.4); return v; });
  tubes.forEach((t, i) => X.tag(t.g, `Үл мэдэгдэх нуклейн хүчил ${SMPS[i]} (≈ 1 мг/мл)`));
  const sel = X.add(X.cyl(0.17, 0.17, 0.03, "#facc15", { e: "#facc15", ei: 0.6 }), 0, 0.785, 2.4); X.tag(sel, "Сонгосон дээж");
  X.add(X.bottle({ label: "Орцинол", color: "#a3e635", h: 0.9, r: 0.25 }), 3.3, 0, 2.5); X.add(X.bottle({ label: "Дифениламин", color: "#e2e8f0", amber: true, h: 0.9, r: 0.25 }), 3.95, 0, 2.5);
  X.add(X.bottle({ label: "KOH 0.3 M", color: "#f8fafc", amber: false, h: 0.9, r: 0.25 }), 4.6, 0, 2.5);
  const lbT = X.label("", [FG[0], FG[1] + BH / 2 + 0.3, FG[2]], { cls: "big" }), lbA = aMk.map((o) => X.label("", o)), lbC = cMk.map((o) => X.label("", o)), lbH = hMk.map((o) => X.label("", o));
  const lbS = rack.slots.map((s, i) => X.label(SMPS[i], [1.6 + s[0], 1.35, 2.4]));

  /* ---- төлөв ---- */
  let seed = 1, lay = null, st = null, ft = 1, isR = [1, 1, 0, 0], res = [], lastT = [], ids = [], anaMask = 0, cmpMask = 0, tblDone = false, melts = [], curve = [], cm = -1;
  let melting = false, Tc = 15, testAnim = null, lastTest = null, tdC = null, dirtyS = true, narL = null;
  const g4 = gate(4), cur = Array.from({ length: MAXN }, () => [0, 0, 0]);
  const bits = (m) => [0, 1, 2, 3, 4, 5].filter((i) => m & (1 << i)).length;
  const mix = (a, b, t) => "#" + [1, 3, 5].map((k) => Math.round(lerp(parseInt(a.substr(k, 2), 16), parseInt(b.substr(k, 2), 16), clamp(t, 0, 1))).toString(16).padStart(2, "0")).join("");
  const tubeCol = (s) => { const t = lastT[s], v = t >= 0 ? res[s][t] : -1; return v < 0 ? "#f1f5f9" : t === 0 ? mix("#f8fafc", "#15803d", v / 0.8) : t === 1 ? mix("#f8fafc", "#1e3a8a", v / 0.7) :
    "#f8fafc"; };
  function setupSmp() { const r = rk(seed, 41), t = [1, 1, 0, 0]; for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } isR = t; }
  // Сорилын «жинхэнэ» утга (сургалтын утга, seed): РНХ — орцинол өндөр, KOH-д задарна; ДНХ — дифениламин өндөр, KOH-д тогтвортой
  function trueVal(s, t) { const r = rk(seed, 50 + 3 * s + t), R = isR[s]; return t === 0 ? (R ? 0.55 + 0.3 * r() : 0.09 + 0.08 * r()) : t === 1 ? (R ? 0.02 + 0.04 * r() :
    0.45 + 0.3 * r()) : R ? 85 + 12 * r() : 2 + 4 * r(); }
  const annOf = (k) => { if (ANN[k]) return ANN[k]; const L = st.gc + st.au + st.gu, n = st.n; return [[0, "5′"], [n - 1, "3′"], [Math.floor(L / 2), `Иш: ${L} хос (A-хэлбэр)`],
    [Math.floor(n / 2), `Гогцоо: ${n - 2 * L} нт`]]; };
  function draw() {
    const L = lay, n = L.n, e = smooth(ft), s = L.sc;
    for (let i = 0; i < MAXN; i++) { if (i >= n) { hide(ntIM, i); continue; } const a = L.lin[i], b = L.pos[i], q = cur[i]; for (let c = 0; c < 3; c++) q[c] = lerp(a[c], b[c], e);
      put(ntIM, i, q, 0.36 * s); ntIM.setColorAt(i, NC[L.seq[i]] || NC.A); }
    for (let i = 0; i < MAXN; i++) { if (i < n - 1) seg(bbIM, i, cur[i], cur[i + 1], 0.09 * s); else hide(bbIM, i); }
    let kb = 0; if (e > 0.9) for (let i = 0; i < n; i++) { const j = L.pt[i]; if (j > i && kb < MAXN / 2) { const pr = L.seq[i] + L.seq[j], t = WB[pr] ? 2 : pr === "GC" || pr === "CG" ? 0 : 1;
      seg(bpIM, kb, cur[i], cur[j], [0.15, 0.1, 0.07][t] * s); bpIM.setColorAt(kb++, PC[t]); } }
    for (; kb < MAXN / 2; kb++) hide(bpIM, kb); [ntIM, bbIM, bpIM].forEach(U);
    annOf(P.mol).forEach(([ix], k) => { const q = cur[Math.min(ix, n - 1)], l = Math.hypot(q[0], q[1]) || 1; let ox = q[0] / l * 0.32, oy = q[1] / l * 0.32;
      if (q[1] + oy > BH / 2 - 0.45) { ox = (q[0] >= 0 ? 1 : -1) * 0.9; oy = 0; } aMk[k].position.set(q[0] + ox, q[1] + oy, q[2] + 0.2); }); // дээд захад — хажуу тийш
  }
  function drawCmp() {
    const c = CMP[P.cmp] || CMP.sug, A = [], B = [], OFF = 3.2;
    [c[0], c[1]].forEach((m, s) => { const o = A.length, dx = s ? OFF : -OFF; m.A.forEach((a) => A.push({ e: a.e, p: [a.p[0] + dx, a.p[1], a.p[2]], hl: a.hl }));
      m.B.forEach((b) => B.push([b[0] + o, b[1] + o, b[2], 0])); cMk[s].position.set(dx, -3.4, 0); const h = A[o + m.hi].p; hMk[s].position.set(h[0], h[1] + 0.9, h[2]); });
    mol.draw(A, B);
  }
  function labels() {
    const nar = X.size().w < 560, c = CMP[P.cmp] || CMP.sug, an = annOf(P.mol); narL = nar;
    lbT.show(!nar); lbT.set(`${MOL[P.mol][3]} · ${st.n} нт · ${st.gc + st.au + st.gu} хос · ΔG°37 ≈ ${sg(st.dG, 1)} ккал/моль`);
    lbA.forEach((l, k) => { const a = an[k]; l.show(!!a && !nar); if (a) l.set(a[1]); });
    lbC.forEach((l, k) => { l.set(c[2 + k]); l.show(!nar); }); lbH.forEach((l, k) => { l.set(c[4 + k]); l.show(!nar); }); lbS.forEach((l) => l.show(!nar));
  }
  function setMol(anim) { lay = layout(P.mol); st = stats(P.mol); ft = anim ? 0 : 1; draw(); labels(); }
  function paint() { tubes.forEach((t, i) => t.setColor(tubeCol(i), 0.5)); const s = SMPS.indexOf(P.smp), x = rack.slots[Math.max(0, s)][0]; sel.position.set(1.6 + x, 0.785, 2.4); }

  function analyze() {
    const o = st, k = P.mol; anaMask |= 1 << MK.indexOf(k);
    X.chartCfg({ x: "Суурь", y: "%", lines: [{ y: 25, n: "25%", c: "#94a3b8" }] }); X.bars(["A", "U", "G", "C"].map((b) => [b, +(100 * o.comp[b] / o.n).toFixed(1), BCOL[b]]));
    X.row([MOL[k][3], `${o.n} нт · хос ${o.gc + o.au + o.gu} (GC ${o.gc}, AU ${o.au}, G·U ${o.gu})`, `иш ${o.stems} · гогцоо: үс хавчаар ${o.hp}, дотоод ${o.il}, олон салаат ${o.ml}`,
      `ΔG°37 ≈ ${sg(o.dG, 1)} ккал/моль`, Number.isFinite(o.tm) ? `ΔH ${nf(o.dH, 1)} · Tm (таамаг) ${nf(o.tm, 1)} °C` : `хосолсон ${nf(o.pp, 0)}%`]);
    X.note(`${MOL[k][3]}: ${o.gc + o.au + o.gu} хос, ${o.stems} иш, ΔG°37 ≈ ${sg(o.dG, 1)} ккал/моль` + (Number.isFinite(o.tm) ? ` → Tm = ΔH/ΔS ≈ ${nf(o.tm, 1)} °C` : ""));
    X.step(1); dirtyS = true;
  }
  // «Жинхэнэ» үс хавчаар: хөрш суурийн таамгаас Tm ±2 °C, ΔH ±3% (seed) — хайлалт эхэлсэн молекулаар (cm)
  const getTD = () => { if (tdC && tdC.cm === cm) return tdC; const o = stats(HP[cm]), r = rk(seed, 70 + cm), tm = o.tm + clamp(r.g(), -2, 2), dH = o.dH * (1 + 0.03 * r.g());
    return (tdC = { cm, dH, dS: dH / (tm + 273.15), tm }); };
  const absAt = (T) => { const td = getTD(), TK = T + 273.15, dG = td.dH - TK * td.dS, f = 1 / (1 + Math.exp(clamp(dG / (0.0019872 * TK), -50, 50)));
    return 0.62 * (1 + 0.24 * (1 - f)) + 0.0004 * (T - 15); };
  function startMelt() {
    if (!HP.includes(P.mol)) { X.note("Хайлалтыг үс хавчаарын загвар (GC, AU, G·U) дээр хийнэ — молекулаа сонго", true); return; }
    if (melting) return; melting = true; Tc = 15; curve = []; cm = HP.indexOf(P.mol); X.bars(null); X.chartCfg({ x: "T, °C", y: "A₂₆₀", lines: [] }); X.plotSet(0, []); X.step(2);
  }
  function calcTm() {
    if (curve.length < 40 || cm < 0) { X.note("Эхлээд үс хавчаарын бүтэн хайлалтын муруй ав (15 → 95 °C)", true); return; }
    // dA/dT — 5 цэгийн тэгшитгэсэн ялгавар; оргилыг ±6 цэгийн хамгийн бага квадратын параболоор нарийвчилна
    const A = curve.map((q) => q[1]), n = A.length, d = A.map((_, i) => (i >= 4 && i < n - 4 ? A[i + 4] + A[i + 2] - A[i - 2] - A[i - 4] : -1));
    let bi = 4; for (let i = 5; i < n - 4; i++) if (d[i] > d[bi]) bi = i;
    const S = [0, 0, 0, 0, 0], Y = [0, 0, 0]; for (let i = Math.max(4, bi - 6); i <= Math.min(n - 5, bi + 6); i++) { const x = i - bi, y = d[i]; S[0]++; S[1] += x; S[2] += x * x;
      S[3] += x * x * x; S[4] += x * x * x * x; Y[0] += y; Y[1] += x * y; Y[2] += x * x * y; }
    const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const Mx = [[S[0], S[1], S[2]], [S[1], S[2], S[3]], [S[2], S[3], S[4]]], D = det3(Mx), sol = [1, 2].map((c) => (Math.abs(D) > 1e-12 ? det3(Mx.map((row, r) => row.map((v, q) =>
      (q === c ? Y[r] : v)))) / D : 0)), ref = sol[1] < 0 ? clamp(-sol[0] / (2 * sol[1]), -3, 3) : 0;
    const tm = curve[bi][0] + ref, k = HP[cm], pred = stats(k).tm;
    melts = melts.filter((m) => m[0] !== cm).concat([[cm, +tm.toFixed(1), +pred.toFixed(1)]]);
    X.chartCfg({ lines: [{ x: +tm.toFixed(1), n: "Tm", c: "#7c3aed" }] }); X.step(2); dirtyS = true;
    X.row([MOL[k][3], `Tm (хэмжсэн) = ${nf(tm, 1)} °C`, `таамаг ${nf(pred, 1)} °C`, `зөрүү ${sg(tm - pred, 1)} °C`, "Нэг молекулын шилжилт — Tm концентрациас үл хамаарна"]);
    X.note(`${MOL[k][3]}: Tm = ${nf(tm, 1)} °C (хөрш суурийн таамаг ${nf(pred, 1)} °C)`);
  }
  function startTest(t) {
    if (testAnim) { X.note("Өмнөх сорил дуусаагүй байна", true); return; } const s = SMPS.indexOf(P.smp); if (s < 0) return; testAnim = { s, t, k: 0 };
    X.note(`${P.smp}: ${TESTS[t][0]} — ${t === 2 ? "37 °C-д 1 цаг, дараа нь HClO₄-оор тунадасжуулна" : "буцалж буй усан халаагуурт 10–20 мин"}…`);
  }
  function finishTest() {
    const { s, t } = testAnim, v = +trueVal(s, t).toFixed(t === 2 ? 1 : 3); res[s][t] = v; lastT[s] = t; lastTest = [s, t]; testAnim = null; tubes[s].g.position.y = 0.08; paint();
    X.chartCfg({ x: "Дээж", y: `${TESTS[t][0]}: ${TESTS[t][1]}`, lines: [] }); X.bars(SMPS.map((nm, i) => [nm, res[i][t] >= 0 ? res[i][t] : 0, TESTS[t][3]]));
    const txtV = t === 2 ? `${nf(v, 0)}% задарсан` : `${TESTS[t][1]} = ${nf(v, 3)}`, col = t === 0 ? (v > 0.3 ? "ногоон-хөх" : "цайвар шар") : t === 1 ? (v > 0.25 ? "хөх" : "өнгөгүй") : "тунгалаг";
    X.row([`Дээж ${SMPS[s]}`, `${TESTS[t][0]}: ${col}`, txtV, t === 0 ? "пентоз (рибоз) → фурфураль" : t === 1 ? "2-дезоксирибоз → ω-гидроксилевулин альдегид" : "2′-OH → 2′,3′-цикл фосфат",
      "сургалтын утга"]);
    X.step(3); dirtyS = true;
  }
  function identify() { const s = SMPS.indexOf(P.smp); ids[s] = P.guess === "rna" ? 1 : 2; const r = res[s];
    X.row([`Дээж ${P.smp}`, `Хариу: ${ids[s] === 1 ? "РНХ" : "ДНХ"}`, r.map((v, t) => `${SHORT[t]} ${v < 0 ? "—" : nf(v, t === 2 ? 0 : 2)}`).join(" · "), "", "Үнэлгээ — «Дүгнэлт»"]);
    X.step(4); dirtyS = true; }
  function table() {
    [["рРНХ", "≈ 80% (эсийн нийт РНХ)", "16S 1542 · 23S 2904 · 5S 120 нт", "Рибосомын бүтэц, пептидил трансфераз (рибозим)", "70S = 30S + 50S; эукариот 80S: 18S, 28S, 5.8S, 5S"],
      ["тРНХ", "≈ 15%", "73–93 нт", "Амин хүчлийг зөөж, антикодоноор кодонтой хосолно", "Хошоонгор навч → L хэлбэр; 3′-CCA"],
      ["мРНХ", "≈ 3–5%", "хэдэн зуу — хэдэн мянган нт", "Уураг кодлох мэдээлэл (гурвалсан кодон)", "Бактери: SD + AUG; эукариот: 5′ малгай, поли(A) сүүл"],
      ["ДНХ ↔ РНХ: сахар", "2′-дезоксирибоз ↔ рибоз", "2′-OH", "2′-OH нь шүлтэд фосфодиэфирийг таслана → РНХ тогтворгүй", "Орцинол — рибоз, дифениламин — дезоксирибоз"],
      ["ДНХ ↔ РНХ: суурь, хэлхээ", "T ↔ U (C5-CH₃ үгүй)", "A, G, C — ижил", "ДНХ — давхар мушгиа (B); РНХ — нэг хэлхээт, A-хэлбэрийн иш, G·U хос", "ДНХ — удамшил хадгалах, РНХ — илэрхийлэл, катализ"],
    ].forEach((r) => X.row(r)); tblDone = true; X.step(4); dirtyS = true;
  }
  function conclude() {
    const nA = bits(anaMask), hpA = HP.some((k) => anaMask & (1 << MK.indexOf(k))), trA = !!(anaMask & (1 << MK.indexOf("trna")));
    const ms = melts.filter((m) => m[1] > 0), dev = ms.length ? Math.max(...ms.map((m) => Math.abs(m[1] - m[2]))) : NaN;
    const cov = [0, 1, 2, 3].map((s) => res[s].filter((v) => v >= 0).length), covS = cov.reduce((a, c) => a + Math.min(1, c / 2), 0) / 4;
    const ok = (s) => ids[s] && (ids[s] === 1) === !!isR[s], idS = [0, 1, 2, 3].reduce((a, s) => a + (ok(s) ? (cov[s] >= 2 ? 1 : 0.5) : 0), 0) / 4;
    const R = score("РНХ-ийн бүтэц — дүгнэлт", [
      [bits(cmpMask) / 2, 10, `ДНХ ↔ РНХ мономерын харьцуулалт ${bits(cmpMask)}/2 (2′-OH, C5-CH₃)`],
      [Math.min(1, nA / 3) * (trA && hpA ? 1 : 0.6), 20, `Хоёрдогч бүтцийн шинжилгээ: ${nA} молекул${trA ? "" : ", тРНХ дутуу"}${hpA ? "" : ", үс хавчаар дутуу"}`],
      [Math.min(1, ms.length / 2), 10, `Үс хавчаарын хайлалт ${ms.length}/3` + (ms.length ? ": " + ms.map((m) => `${MOL[HP[m[0]]][3]} ${nf(m[1], 1)} °C`).join(", ") : "")],
      [Number.isFinite(dev) ? clamp(1 - (dev - 3) / 4, 0, 1) : 0, 10, Number.isFinite(dev) ? `Хэмжсэн ба хөрш суурийн таамаг Tm-ийн хамгийн их зөрүү ${nf(dev, 1)} °C (≤ 3 — бүтэн)` :
        "Tm хэмжээгүй"],
      [covS, 15, `Химийн сорил (дээж бүрт ≥ 2): ${cov.map((c, s) => `${SMPS[s]} ${c}/3`).join(", ")}`],
      [idS, 25, "Таних: " + [0, 1, 2, 3].map((s) => `${SMPS[s]} ${ids[s] ? (ids[s] === 1 ? "РНХ" : "ДНХ") + (ok(s) ? " ✓" : " ✗") : "?"}`).join(", ")],
      [tblDone ? 1 : 0, 10, "РНХ-ийн төрөл ба ДНХ-тэй харьцуулах хүснэгт"],
    ], `Зөв хариу: ${[0, 1, 2, 3].map((s) => `${SMPS[s]} — ${isR[s] ? "РНХ" : "ДНХ"}`).join(", ")}. Лавлах Tm (хөрш суурийн загвар): ` +
      HP.map((k) => `${MOL[k][3]} ${nf(stats(k).tm, 1)} °C`).join(", ") + ". Орцинол — рибоз (РНХ) ногоон, дифениламин — 2-дезоксирибоз (ДНХ) хөх, шүлтэд зөвхөн РНХ задарна.");
    X.result(R.html); X.step(5);
  }

  const I = {
    title: "РНХ-ийн бүтэц: рибоз ба урацил, үс хавчаар, тРНХ, мРНХ, рРНХ, ДНХ-тэй харьцуулах",
    goal: "<b>Рибоз ↔ 2′-дезоксирибоз, урацил ↔ тимин</b> 3D загварыг харьцуулах; нэг хэлхээт РНХ-ийг <b>нугалж</b> үс хавчаар, тРНХ-ийн <b>хошоонгор навч</b>, мРНХ (SD, AUG, " +
      "терминатор), рРНХ-ийн хоёрдогч бүтцийг шинжлэх (хос, иш, гогцоо, ΔG); <b>үс хавчаарын хайлалтаар Tm</b> хэмжиж хөрш суурийн таамагтай харьцуулах; <b>орцинол, дифениламин, " +
      "шүлтийн гидролизоор</b> үл мэдэгдэх 4 дээжийг РНХ/ДНХ гэж таних; РНХ-ийн төрлүүдийн үүргийг нэгтгэх.",
    kit: ["ДНХ, РНХ-ийн мономерын бөмбөг-саваа загвар (1 Å ≈ 0.3 дм), эргэдэг тавцан", "РНХ-ийн хоёрдогч бүтцийн самбар (нуклеотид — бөмбөлөг, хос — саваа)",
      "UV спектрофотометр 260 нм, Пельтье кювет 15–95 °C", "Орцинол + FeCl₃ / конц. HCl (Биалын урвалж)", "Дифениламин / мөсөн цууны хүчил + H₂SO₄ (Дишегийн урвалж)",
      "0.3 M KOH, 1 M HClO₄, усан халаагуур 37–100 °C", "Үл мэдэгдэх нуклейн хүчлийн дээж S1–S4"],
    theory: "<p><b>РНХ ба ДНХ:</b> РНХ-ийн сахар — <b>рибоз</b> (2′-OH), ДНХ-д — 2′-дезоксирибоз (2′-H); РНХ-д тиминий оронд <b>урацил</b> (C5-д метилгүй). РНХ ихэвчлэн нэг хэлхээт, " +
      "өөр дээрээ нугалж A-хэлбэрийн (≈ 11 хос/эргэлт) богино иш, гогцоо үүсгэнэ; G·U «хэлбэлзэх» хос түгээмэл. 2′-OH нь шүлтэд фосфодиэфирийг довтолж 2′,3′-цикл фосфат үүсгэдэг тул " +
      "РНХ шүлтэд задарна, ДНХ тогтвортой.</p><p><b>Хөрш суурийн загвар:</b> ΔG°(иш) = Σ зэргэлдээ хоёр хосын давхарлалтын утга + гогцооны эхлэл (+5.4…+6.2 ккал/моль); " +
      "үс хавчаар нэг молекулын шилжилт тул <b>Tm = ΔH/ΔS</b>, концентрациас үл хамаарна. GC/CG давхарлалт (−3.4) AU-аас (−0.9…−1.3) хамаагүй тогтвортой. G·U оролцсон давхарлалт, дотоод ба олон салаат " +
      "гогцооны утга — <b>хялбаршуулсан сургалтын утга</b>; хэмжсэн Tm-ийн шилжилт (±2 °C) — туршилт бүрт санамсаргүй.</p><p><b>Төрөл:</b> рРНХ ≈ 80% (16S 1542, 23S 2904, 5S 120 нт; 70S рибосом), " +
      "тРНХ ≈ 15% (73–93 нт, хошоонгор навч: акцептор иш 3′-CCA, D, антикодон, TΨC гар), мРНХ ≈ 3–5% (бактерид Шайн–Далгарно AGGAGG → 5–9 нт → AUG).</p>" +
      "<p><b>Өнгөт урвал:</b> орцинол (Биал) — пентоз HCl-д фурфураль болж Fe³⁺-тэй ногоон-хөх (665 нм); дифениламин (Дише) — 2-дезоксирибоз хөх (595 нм). Дээжийн шингээлт — " +
      "<b>сургалтын утга</b>.</p>",
    safety: "Нитрил бээлий, хамгаалах шил. Конц. HCl, H₂SO₄, мөсөн цууны хүчил — татах шүүгээнд; хүчлийг усанд хийж шингэлнэ. Орцинол, дифениламин хортой — арьсанд хүргэхгүй. " +
      "KOH идэмхий. Буцалж буй усан халаагуураас хуруу шилийг хавчаараар авна. РНХ-ийг РНаз-гүй сав, бээлийгээр барина.",
    steps: ["Эргэдэг тавцан: рибоз ↔ 2′-дезоксирибоз, урацил ↔ тимин — ялгааг (2′-OH, C5-CH₃) харьцуул", "Молекул сонгож нугал, «Бүтцийн шинжилгээ» — хос, иш, гогцоо, ΔG°37 " +
      "(үс хавчаар, тРНХ, мРНХ, рРНХ)", "Үс хавчааруудыг хайлуулж (A₂₆₀) Tm тооцоол — GC, AU, G·U-г хөрш суурийн таамагтай харьцуул", "Дээж S1–S4: орцинол, дифениламин, шүлтийн гидролиз",
      "Дээж бүрийг РНХ/ДНХ гэж бүртгэ; РНХ-ийн төрөл ↔ ДНХ хүснэгт", "«Дүгнэлт» — оноо, лавлах утгатай харьцуулалт"],
    params: [
      { k: "mol", n: "РНХ молекул", opts: MK.map((k) => [k, MOL[k][0]]), v: "trna" },
      { k: "cmp", n: "ДНХ ↔ РНХ мономер (тавцан)", opts: [["sug", "Рибоз ↔ 2′-дезоксирибоз"], ["base", "Урацил ↔ тимин"]], v: "sug" },
      { k: "smp", n: "Үл мэдэгдэх дээж", opts: SMPS.map((s) => [s, "Дээж " + s]), v: "S1" },
      { k: "guess", n: "Сонгосон дээжийн хариу", opts: [["rna", "РНХ"], ["dna", "ДНХ"]], v: "rna" },
    ],
    actions: [{ k: "fold", n: "Нугалах (анимаци)", icon: "play" }, { k: "ana", n: "Бүтцийн шинжилгээ (хос, ΔG)", icon: "board" }, { k: "melt", n: "Хайлалт 15 → 95 °C", icon: "zap" },
      { k: "tm", n: "Tm тооцоолох", icon: "board" }, { k: "orc", n: "Орцинолын сорил", icon: "drop" }, { k: "dpa", n: "Дифениламины сорил", icon: "drop" },
      { k: "koh", n: "Шүлтийн гидролиз (KOH)", icon: "drop" }, { k: "id", n: "Хариу бүртгэх", icon: "check" }, { k: "tbl", n: "РНХ-ийн төрөл ↔ ДНХ хүснэгт", icon: "board" },
      { k: "chk", n: "Дүгнэлт", icon: "check", pri: true }],
    chart: { x: "T, °C", y: "A₂₆₀", type: "line", series: [{ n: "A₂₆₀", c: "#7c3aed" }] },
    cols: ["Объект / сорил", "Үр дүн", "Утга / хэмжээ", "Тооцоо / үүрэг", "Тайлбар"],
    view: { pos: [0.4, 7.4, 16.8], target: [0, 2.9, 0] },
    reset() {
      seed = newSeed(); setupSmp(); tdC = null; res = [0, 1, 2, 3].map(() => [-1, -1, -1]); lastT = [-1, -1, -1, -1]; ids = [0, 0, 0, 0]; anaMask = 0; cmpMask = P.cmp === "base" ? 2 : 1; tblDone = false;
      melts = []; curve = []; cm = -1; melting = false; Tc = 15; testAnim = null; lastTest = null; tubes.forEach((t) => (t.g.position.y = 0.08));
      X.clearRows(); X.plotClear(); X.bars(null); X.chartCfg({ x: "T, °C", y: "A₂₆₀", lines: [] }); X.result(null); setMol(false); drawCmp(); paint(); dirtyS = true;
    },
    onParam(k) {
      if (k === "mol") { setMol(true); X.note(`${MOL[P.mol][3]}: нугалж байна — «Бүтцийн шинжилгээ»-гээр хос, ΔG-г тооцоол`); }
      else if (k === "cmp") { cmpMask |= P.cmp === "base" ? 2 : 1; drawCmp(); labels(); if (bits(cmpMask) === 2) X.step(0); }
      else if (k === "smp") paint();
      dirtyS = true;
    },
    onAction(k) {
      if (k === "fold") { ft = 0; X.note("Нэг хэлхээт гинж → хоёрдогч бүтэц: нөхөх хэсгүүд хосолж иш, үлдсэн нь гогцоо болно"); }
      else if (k === "ana") analyze();
      else if (k === "melt") startMelt();
      else if (k === "tm") calcTm();
      else if (k === "orc" || k === "dpa" || k === "koh") startTest(["orc", "dpa", "koh"].indexOf(k));
      else if (k === "id") identify();
      else if (k === "tbl") table();
      else if (k === "chk") conclude();
      dirtyS = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); mg.rotation.y += dt * 0.35;
      if (ft < 1) { ft = Math.min(1, ft + dt / 1.6); draw(); }
      if (testAnim) { testAnim.k += dt / 1.4; tubes[testAnim.s].g.position.y = 0.08 + 0.5 * Math.sin(Math.PI * Math.min(1, testAnim.k)); if (testAnim.k >= 1) finishTest(); }
      if (melting) { const T0 = Tc; Tc = Math.min(95, Tc + dt * 12); for (let Tq = Math.ceil(T0); Tq <= Tc && curve.length < 81; Tq++) { if (curve.length && curve[curve.length - 1][0] >= Tq) continue;
        const a = +(absAt(Tq) + rk(seed, 3000 + Tq + 101 * cm).g() * 0.001).toFixed(4); curve.push([Tq, a]); X.plot(0, Tq, a); }
        if (Tc >= 95) { melting = false; X.note("Хайлалт дууслаа — «Tm тооцоолох»"); } dirtyS = true; }
      if (g4(dt)) {
        if ((X.size().w < 560) !== narL) labels();
        if (dirtyS) { dirtyS = false; const lm = melts.find((m) => m[0] === cm), a = curve.length ? curve[curve.length - 1][1] : 0.62;
          uv.scr.set((c, W, H) => {
            if (melting || curve.length) { txt(c, cm >= 0 ? MOL[HP[cm]][3] : "", 14, 24, { f: F(19, 700), c: "#c4b5fd" }); txt(c, `${nf(Tc, 1)} °C`, W - 14, 24, { f: F(22, 800), c: "#fde68a", a: "right" });
              txt(c, `A₂₆₀ = ${nf(a, 3)}`, W / 2, H * 0.55, { f: F(46, 800), c: "#ede9fe", a: "center" });
              txt(c, melting ? "халааж байна…" : lm ? `Tm = ${nf(lm[1], 1)} °C` : "бэлэн", W / 2, H - 20, { f: F(18, 700), c: "#a5b4fc", a: "center" }); }
            else if (lastTest) { const [s, t] = lastTest, v = res[s][t]; txt(c, `${SMPS[s]} · ${TESTS[t][0]}`, 14, 24, { f: F(19, 700), c: "#c4b5fd" });
              txt(c, t === 2 ? `${nf(v, 0)}% задарсан` : `${TESTS[t][1]} = ${nf(v, 3)}`, W / 2, H * 0.58, { f: F(40, 800), c: "#ede9fe", a: "center" }); }
            else txt(c, "Бэлэн — үс хавчаар сонгож хайлуул", W / 2, H / 2, { f: F(24, 700), c: "#c4b5fd", a: "center" });
          });
          cuv.setColor(melting ? "#ddd6fe" : "#ede9fe", 0.45); }
      }
    },
    read() {
      const o = st, s = SMPS.indexOf(P.smp), r = res[Math.max(0, s)], hk = HP.indexOf(P.mol), lm = melts.find((m) => m[0] === hk);
      return [["Молекул", MOL[P.mol][3]], ["Урт", String(o.n), "нт"], ["Хос GC / AU / G·U", `${o.gc} / ${o.au} / ${o.gu}`], ["Хосолсон нуклеотид", nf(o.pp, 0), "%"],
        ["Иш / гогцоо", `${o.stems} / ${o.hp + o.il + o.ml}`], ["ΔG°37 (тооцоо)", sg(o.dG, 1), "ккал/моль"], ["Tm таамаг", Number.isFinite(o.tm) ? nf(o.tm, 1) : "—", "°C"],
        ["Хэмжсэн Tm", lm ? nf(lm[1], 1) : "—", "°C"], ["Кювет T", nf(Tc, 1), "°C"],
        [`${P.smp}: орцинол / ДФА / KOH`, r.map((v, t) => (v < 0 ? "—" : nf(v, t === 2 ? 0 : 2))).join(" / ")], ["Бүртгэсэн хариу", `${ids.filter(Boolean).length}/4`]];
    },
    busy: () => melting || ft < 1 || !!testAnim,
    snap: () => ({ seed, am: anaMask, cs: cmpMask, tb: tblDone ? 1 : 0, res: res.map((r) => r.slice()), lt: lastT.slice(), ids: ids.slice(), melts: melts.slice(-3), curve: curve.slice(-81),
      cm, mt: melting, T0: +Tc.toFixed(2), ls: lastTest }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = num(s.seed, 1, 4294967295, 1) >>> 0; setupSmp(); testAnim = null; tdC = null;
      anaMask = num(s.am, 0, 63, 0) & 63; cmpMask = num(s.cs, 0, 3, 0) & 3; tblDone = s.tb === 1;
      res = [0, 1, 2, 3].map((i) => [0, 1, 2].map((t) => (Array.isArray(s.res) && Array.isArray(s.res[i]) ? num(s.res[i][t], -1, 100, -1) : -1)));
      lastT = [0, 1, 2, 3].map((i) => (Array.isArray(s.lt) ? num(s.lt[i], -1, 2, -1) | 0 : -1)); ids = [0, 1, 2, 3].map((i) => (Array.isArray(s.ids) ? oneOf(s.ids[i], [0, 1, 2], 0) : 0));
      melts = Array.isArray(s.melts) ? s.melts.slice(-3).filter((m) => Array.isArray(m) && m.length >= 3).map((m) => [num(m[0], 0, 2, 0) | 0, num(m[1], -1, 150, -1), num(m[2], -1, 150,
        -1)]) : [];
      curve = Array.isArray(s.curve) ? s.curve.slice(-81).filter((q) => Array.isArray(q) && q.length >= 2).map((q) => [num(q[0], 0, 100, 15), num(q[1], 0, 5, 0.62)]) : [];
      cm = num(s.cm, -1, 2, -1) | 0; melting = s.mt === true && cm >= 0; Tc = num(s.T0, 15, 95, 15);
      lastTest = Array.isArray(s.ls) && s.ls.length === 2 ? [num(s.ls[0], 0, 3, 0) | 0, num(s.ls[1], 0, 2, 0) | 0] : null; if (lastTest && res[lastTest[0]][lastTest[1]] < 0) lastTest = null;
      tubes.forEach((t) => (t.g.position.y = 0.08)); setMol(false); drawCmp(); paint(); dirtyS = true;
    },
  };
  return I;
};

L.sim("cbi", (X, mode, sub) => (M[mode] || M.carb)(X, sub));
})();
