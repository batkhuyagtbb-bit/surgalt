/* surgalt.mn — лабораторийн хөдөлгүүр «csl»: уусмал ба коллоид химийн лаборатори (салбар «chsol»).
   dil  — 10 дахин шаталсан шингэрүүлэлтийн цуваа: хэмжээст пипетк ба колбо сонгох (DF = V_колбо/V_пипетк), тэмдэг хүртэл дүүргэх (мениск),
          битүүлж холих; алхам бүрийн хүлцлийн тодорхойгүй байдлын хуримтлал u_r = √Σ(u_p²+u_f²), лог шкал, фотометрээр (Бэр–Ламберт) шалгах.
   sat  — ханасан уусмал: илүүдэл давс, уусалт ↔ талсжилтын динамик тэнцвэр (бөөмсийн загвар, шошготой талст), уусах чанарыг ууршуулж жинлэх;
          хэт ханасан CH₃COONa (үр талст → талсжих, температурын үсрэлт, энергийн баланс); Ca(OH)₂-ийн K_sp ба NaOH-ийн нэгэн ионы нөлөө (титрлэлт).
   coll — дисперс системийн ангилал (1–1000 нм): шүүлтүүр цаас, диализын мембран, тунах, DLS хэмжээ → жинхэнэ уусмал/коллоид/суспенз,
          золь·гель·эмульс·хөөс·аэрозоль·мицелл; SDS-ийн мицелл (3D) ба цахилгаан дамжуулалтаар ЭКК; Fe(OH)₃ зольны коагуляц, Шульце–Гарди.
   tynd — лазер (405–650 нм, цагаан гэрэл) уусмал, коллоид, суспензээр: 90°-ын сарнилт ба нэвтрэлт (Рэлей ∝ 1/λ⁴ ↔ Ми/геометр), бөөмийн
          хэмжээ, хүхрийн зольны «нар жаргах» туршилт, тэнгэр цэнхэр харагдах шалтгаан (I₄₅₀/I₆₅₀).
   diff — KMnO₄ агар гельд (1D, x ∝ √t → D, Фикийн erfc профиль) ба усанд (конвекц); NH₃ + HCl/HBr, CH₃NH₂ + HCl хоолойд цагираг (Грэм);
          броуны санамсаргүй алхалт, MSD = 4Dτ → D, k_B (Стокс–Эйнштейн, усны зуурамтгай η(T)).
   osm  — осмометрын баганын өндөр h → π = ρgh = icRT (i, полимерын молийн масс); эритроцит (Бойль–Вант-Гоффын хууль, осмосын эмзэг
          чанар/гемолиз) ба сонгины эсийн плазмолиз; урвуу осмос J = A(ΔP − Δπ) → π.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap-д хадгална). Кадр бүрд
   геометр/материал/канвас үүсгэхгүй; давтагдах биет — InstancedMesh; канвас ≤ 10 Гц. Лавлахаас бусад тоо — «сургалтын утга». */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, RG = 8.314, NA = 6.022e23, KB = 1.380649e-23;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v);
  return (v < 0 ? "−" : "") + a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const sgn = (v, d) => (Number.isFinite(v) ? (v > 0 ? "+" : "") + nf(v, d) : "—");
const SUPC = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sup = (n) => String(n).split("").map((c) => SUPC[c] || c).join("");
const sci = (v, d = 2) => {
  if (!Number.isFinite(v)) return v === Infinity ? "∞" : "—"; if (v === 0) return "0";
  const a = Math.abs(v), e = Math.floor(Math.log10(a) + 1e-12), m = a / 10 ** e, s = v < 0 ? "−" : "";
  if (e >= -2 && e <= 3) return s + a.toPrecision(d + 1);
  return s + (+m.toFixed(d) >= 10 ? (1).toFixed(d) + "·10" + sup(e + 1) : m.toFixed(d) + "·10" + sup(e));
};
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb2hex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return rgb2hex(...A.map((v, i) => v + (B[i] - v) * t)); };
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Date.now() * 2654435761 >>> 0) || 1;
// hr(seed, i, k) — seed, индексээр тогтмол [0,1) (дарааллаас үл хамаарна)
const hr = (sd, i, k = 0) => rng((sd ^ Math.imul(i + 1, 0x9E3779B1) ^ Math.imul(k + 7, 0x85EBCA77)) >>> 0)();
const hg = (sd, i, k = 0) => { const r = rng((sd ^ Math.imul(i + 3, 0x27D4EB2F) ^ Math.imul(k + 11, 0x165667B1)) >>> 0); return r.g(); };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const interp = (xs, ys, x) => { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return lerp(ys[i - 1], ys[i],
  (x - xs[i - 1]) / (xs[i] - xs[i - 1])); return ys[ys.length - 1]; };
const erfc = (x) => { const z = Math.abs(x), t = 1 / (1 + 0.5 * z),
  r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 +
  t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? r : 2 - r; };
// усны зуурамтгай чанар η(T), Па·с (Фогелийн тэгшитгэл)
const etaW = (tc) => 2.414e-5 * Math.pow(10, 247.8 / (tc + 273.15 - 140));
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
// дүгнэлт: [[ok, оноо, "текст"], …] → {sc /100, html}
function grade(list) {
  let s = 0, t = 0; const li = list.map(([ok, p, txt]) => { t += p; if (ok) s += p; return `${ok ? "✓" : "✗"} ${txt} <small>(${ok ? p : 0}/${p})</small>`; });
  return { sc: Math.round(100 * s / Math.max(1, t)), html: li.join("<br>") };
}
// хоёр шулуунаар тааруулах (ЭКК г.м.): pts эрэмбэлэгдсэн; эвдрэлийн цэгийг SSE-ийн хамгийн бага утгаар
function lfit(p) { const n = p.length; if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of p) { sx += x; sy += y;
  sxx += x * x; sxy += x * y; }
  const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-18) return null; const a = (n * sxy - sx * sy) / d, b = (sy - a * sx) / n; let e = 0;
    for (const [x, y] of p) e += (y - a * x - b) ** 2; return { a, b, e }; }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle";
  c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function canvasPlane(X, w, h, px = 1024) {
  const cv = document.createElement("canvas"); cv.width = px; cv.height = Math.round(px * h / w); const ctx = cv.getContext("2d");
  const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true }));
  mesh.userData.zoom = cv; return { mesh, cv, ctx, W: cv.width, H: cv.height, up() { tex.needsUpdate = true; } };
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null;
const _e = T ? new T.Euler() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent, col) {
  const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  for (let i = 0; i < Math.max(1, n); i++) hide(m, i);
  if (col) { const c = X.col(col); for (let i = 0; i < Math.max(1, n); i++) m.setColorAt(i, c); }
  return m;
}
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz));
  im.setMatrixAt(i, _m4); }
function put3(im, i, x, y, z, sx, sy, sz, rx, ry, rz) { _e.set(rx, ry, rz, "YXZ"); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz));
  im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const glow = (X, hex, op = 0.8) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, blending: T.AdditiveBlending,
  depthWrite: false, toneMapped: false });
const setCol = (X, m, hex, op) => { m.color.copy(X.col(hex)); if (op != null) m.opacity = op; };
// дараалсан хөдөлгөөн: add(хугацаа, fn(зөөлрүүлсэн k), дуусахад)
function seqr() {
  const q = []; const S = {
    add(d, fn, done) { q.push({ d, fn, done, t: 0 }); return S; },
    run(dt) { let left = dt, n = 0; while (q.length && left > 0 && n++ < 24) { const a = q[0]; if (a.t === 0 && a.fn) a.fn(0, true); a.t += left;
      const k = a.d > 0 ? Math.min(1, a.t / a.d) : 1;
      if (a.fn) a.fn(smooth(k)); if (k >= 1) { left = Math.max(0, a.t - a.d); q.shift(); a.done?.(); } else left = 0; } },
    get busy() { return q.length > 0; }, clear() { q.length = 0; } };
  return S;
}
// tw(obj, [x,y,z], d) — байрлалын шилжилт (seqr-д)
const tw = (S, o, to, d, done) => { let f = null; return S.add(d, (k, first) => { if (first || !f) f = [o.position.x, o.position.y, o.position.z];
  o.position.set(lerp(f[0], to[0], k), lerp(f[1], to[1], k), lerp(f[2], to[2], k)); }, done); };
// термометр (0..tmax °C), {g, set(t)}
function thermo(X, h = 3, tmax = 100) {
  const g = new T.Group(), gl = X.cyl(0.05, 0.05, h, X.glass(), { seg: 12 }); gl.renderOrder = 2; g.add(gl);
  g.add(X.sphere(0.085, "#dc2626", { seg: 12 }));
  const back = X.box(0.2, h * 0.86, 0.012, "#f8fafc", { r: 0.6 }); back.position.set(0.05, h * 0.13, -0.05); g.add(back);
  const c = X.cyl(0.02, 0.02, 1, "#dc2626", { seg: 8, e: "#7f1d1d", ei: 0.4 }); g.add(c);
  const yt = (t) => h * (0.14 + 0.72 * clamp(t, 0, tmax) / tmax), y0 = h * 0.13, y1 = h * 0.99, pw = 0.12, ph = y1 - y0, W = 64, H = Math.round(W * ph / pw);
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const cx = cv.getContext("2d"), py = (t) => (y1 - yt(t)) / ph * H;
  cx.strokeStyle = cx.fillStyle = "#334155"; cx.textBaseline = "middle"; cx.font = "800 20px Manrope, system-ui, sans-serif"; const st = tmax / 50;
  for (let i = 0; i <= 50; i++) { const t = i * st, y = py(t), big = i % 5 === 0; cx.lineWidth = big ? 3 : 1.6; cx.beginPath(); cx.moveTo(0, y);
    cx.lineTo(W * (big ? 0.34 : 0.15), y); cx.stroke(); if (i % 10 === 0) cx.fillText(String(Math.round(t)), W * 0.38, y); }
  const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
  const sc = new T.Mesh(new T.PlaneGeometry(pw, ph), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  sc.position.set(0.03 + pw / 2, (y0 + y1) / 2, -0.043); sc.renderOrder = 3; g.add(sc);
  return { g, set(t) { c.scale.y = yt(fin(t, 20)); } };
}
const pile = (X, hex, r = 0.3, k = 0.5) => { const m = new T.Mesh(new T.SphereGeometry(1, 18, 8, 0, TAU, 0, Math.PI / 2), own(X, hex, { r: 0.95 }));
  m.scale.set(r, r * k, r); return m; };
function jar(X, hex, label, o = {}) {
  const g = new T.Group(), r = o.r || 0.36, h = o.h || 0.85;
  const body = X.cyl(r, r, h, X.glass(), { seg: 28 }); body.renderOrder = 2; g.add(body);
  const fill = X.cyl(r * 0.9, r * 0.9, h * (o.fill ?? 0.6), hex, { r: 0.9 }); fill.position.y = 0.03; g.add(fill);
  if (o.lid !== false) { const lid = X.cyl(r * 1.06, r * 1.06, 0.14, o.lid || "#1f2937", { r: 0.5 }); lid.position.y = h; g.add(lid); }
  if (label) { const t = X.text(label, { w: Math.min(r * 2.4, 0.13 * (label.length + 1.2)), size: 54, bg: "#fffbeb" }); t.position.set(0, h * 0.42, r + 0.02); g.add(t); }
  return g;
}
// томруулсан харагдац (бөөмсийн загвар): бараан дугуй дэвсгэр + хүрээ; {g}
function zoomDisc(X, r, title) {
  const g = new T.Group(), bg = new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ color: X.col("#0b1730"), toneMapped: false }));
  const ring = new T.Mesh(new T.TorusGeometry(r, 0.05, 8, 64), X.mat("#94a3b8", { m: 0.6, r: 0.3 })); g.add(bg, ring);
  if (title) { const t = X.text(title, { w: Math.min(2 * r, 0.11 * title.length + 0.3), size: 46, color: "#e2e8f0", bg: "#1e293b" });
    t.position.set(0, -r - 0.22, 0.02); g.add(t); }
  return g;
}
// хэмжээст колба: лийр хэлбэрийн их бие + урт хүзүү; шингэн — дотоод профилийн lathe-ийг хэвтээ хавтгайгаар таслана
function vflask(X, R, H) {
  const n = 0.2 * R;
  const prof = (Rs, nk, yb) => {
    const yc = 0.8 * R, a0 = Math.asin(clamp((yb - yc) / Rs, -1, 1)), a1 = 1.1, P = [[0, yb], [Rs * Math.cos(a0) * 0.97, yb]];
    for (let i = 1; i <= 12; i++) { const a = lerp(a0, a1, i / 12); P.push([Rs * Math.cos(a), yc + Rs * Math.sin(a)]); }
    const p0 = P[P.length - 1]; P.push([lerp(p0[0], nk, 0.55), p0[1] + 0.18 * R], [lerp(p0[0], nk, 0.9), p0[1] + 0.3 * R], [nk, p0[1] + 0.38 * R], [nk, H]); return P;
  };
  const out = prof(R, n, 0).concat([[n * 1.18, H + 0.03]]), inn = prof(R - 0.025, n - 0.016, 0.03), yS = inn[inn.length - 2][1];
  const g = new T.Group(), gl = X.lathe(out, X.glass(), { seg: 40 }); gl.renderOrder = 2; g.add(gl);
  const plane = new T.Plane(new T.Vector3(0, -1, 0), 0);
  const lm = new T.MeshPhysicalMaterial({ color: X.col("#dbeafe"), roughness: 0.12, transparent: true, opacity: 0.3, clippingPlanes: [plane],
    side: T.DoubleSide, depthWrite: false });
  const liq = X.lathe(inn, lm, { seg: 40 }); liq.renderOrder = 1; g.add(liq);
  const sm = new T.MeshPhysicalMaterial({ color: X.col("#dbeafe"), roughness: 0.05, transparent: true, opacity: 0.4, depthWrite: false, side: T.DoubleSide });
  const surf = new T.Mesh(new T.CircleGeometry(1, 32), sm); surf.rotation.x = -Math.PI / 2; surf.renderOrder = 1; g.add(surf);
  const y0 = 0.035, y1 = H * 0.97, yM = yS + 0.5 * (y1 - yS);
  const mk = new T.Mesh(new T.TorusGeometry(n + 0.004, 0.008, 6, 24), X.mat("#1e293b")); mk.rotation.x = Math.PI / 2; mk.position.y = yM; g.add(mk);
  const rad = (y) => { for (let i = 1; i < inn.length; i++) { const [r0, a] = inn[i - 1], [r1, b] = inn[i];
    if (y <= b) return b === a ? r1 : lerp(r0, r1, clamp((y - a) / (b - a), 0, 1)); } return inn[inn.length - 1][0]; };
  let y = 0;
  return { g, lm, sm, surf, liq, H, yM, yS, y0, y1, n,
    // f — эзлэхүүн/тэмдгийн эзлэхүүн (0..1.03): бөмбөлөгт 0..0.97, хүзүүнд 0.97..1.03
    setV(f) { y = f <= 0.002 ? 0 : f <= 0.97 ? lerp(y0, yS, Math.pow(f / 0.97, 0.72)) : lerp(yS, y1, clamp((f - 0.97) / 0.06, 0, 1)); },
    color(hex, op) { lm.color.copy(X.col(hex)); sm.color.copy(X.col(hex)); lm.opacity = op; sm.opacity = Math.min(1, op + 0.08); },
    upd(flat = true) { const on = y > 0.004; liq.visible = on; surf.visible = on && flat; if (!on) return; g.updateWorldMatrix(true, false);
      plane.constant = _v.set(0, y, 0).applyMatrix4(g.matrixWorld).y; const r = rad(y); surf.position.y = y; surf.scale.set(r, r, 1); } };
}
// хэмжээст пипетк (дунд нь бөмбөлөгтэй); {g, col (шингэний багана), setFill(0..1), color(hex)}
function pipette(X, len = 2.6) {
  const g = new T.Group(), gl = X.lathe([[0.012, 0], [0.028, 0.22], [0.028, len * 0.38], [0.085, len * 0.44], [0.085, len * 0.58], [0.028, len * 0.64], [0.028, len]],
    X.glass(), { seg: 14 });
  gl.renderOrder = 2; g.add(gl);
  const cm = own(X, "#c026d3", { op: 0.85 }), col = X.cyl(0.02, 0.02, 1, cm, { seg: 8 }); col.position.y = 0.04; col.visible = false; g.add(col);
  const bulb = X.sphere(0.07, cm, { seg: 12 }); bulb.scale.y = 1.6; bulb.position.y = len * 0.51; bulb.visible = false; g.add(bulb);
  const mk = new T.Mesh(new T.TorusGeometry(0.03, 0.006, 6, 16), X.mat("#1e293b")); mk.rotation.x = Math.PI / 2; mk.position.y = len * 0.8; g.add(mk);
  const top = X.sphere(0.13, "#dc2626", { r: 0.7, seg: 14 }); top.position.y = len + 0.1; g.add(top);
  return { g, len, setFill(f) { f = clamp(f, 0, 1); col.visible = f > 0.01; col.scale.y = Math.max(0.01, f * len * 0.78); bulb.visible = f > 0.55;
    }, color(hex) { cm.color.copy(X.col(hex)); } };
}

const M = {};

/* ======================= dil — 10 дахин шаталсан шингэрүүлэлтийн цуваа ======================= */
M.dil = (X) => {
  const P = X.p;
  // ε — шингээлтийн молийн коэффициент, л/(моль·см) (сургалтын, лавлахад ойролцоо); k — нүдэнд харагдах өнгөний эрчим
  const ST = {
    kmno4: { n: "KMnO₄ 5.000·10⁻³ М", f: "KMnO₄", c0: 5e-3, eps: 2400, lam: 525, mid: "#c026d3", deep: "#3b0346", k: 2000 },
    cuso4: { n: "CuSO₄ 1.000 М", f: "CuSO₄", c0: 1, eps: 12, lam: 810, mid: "#4f9de8", deep: "#0b3f9e", k: 9 },
    mb: { n: "Метилен хөх 1.00·10⁻⁴ М", f: "МХ", c0: 1e-4, eps: 7.4e4, lam: 664, mid: "#2563eb", deep: "#0c1f6a", k: 6e4 },
  };
  const VP = [1, 2, 5, 10, 25], VF = [10, 25, 50, 100, 250], CLS = ["A", "B", "cyl"], NMAX = 6, WATER = "#dbeafe";
  const TP = { 1: 0.008, 2: 0.01, 5: 0.015, 10: 0.02, 25: 0.03 }, TF = { 10: 0.025, 25: 0.04, 50: 0.06, 100: 0.1, 250: 0.15 }, TC = { 1: 0.1, 2: 0.1,
    5: 0.1, 10: 0.1, 25: 0.25 };
  const tolP = (v, c) => (c === "A" ? TP[v] : c === "B" ? 2 * TP[v] : TC[v]) || 0.1;
  const tolF = (v, c) => (c === "A" ? TF[v] : c === "B" ? 2 * TF[v] : 0.05 * v) || 0.1;
  const film = (v) => 0.02 + 0.003 * v; // зайлаагүй пипетк дэх усны үлдэгдэл, мл (сургалтын)
  const FX = (i) => -4.2 + i * 1.5, FZ = 0.2, SX = -6.4, SZ = -0.7, PR = [-6.6, 0.12, 1.5], WR = [5.0, 0, -1.9];
  const st = () => ST[P.stock] || ST.kmno4;
  const colorOf = (c) => { const s = st(), t = Math.pow(1 - Math.exp(-s.k * Math.max(0, c)), 0.75);
    return [t < 0.5 ? mix(WATER, s.mid, t * 2) : mix(s.mid, s.deep, t * 2 - 1), 0.28 + 0.62 * t]; };
  let seed = 1, S = [], cur = 0, ms = 0, hold = false, pend = null, mixA = 0, measI = -1, measT = 0, dirty = true, over = false, scrD = true;
  const eP = (i) => tolP(S[i].vp, S[i].c) * 0.8 * (2 * hr(seed, i, 1) - 1), eF = (i) => tolF(S[i].vf, S[i].c) * 0.8 * (2 * hr(seed, i, 2) - 1);

  function calc() {
    const s0 = st(), out = []; let cn = s0.c0, ct = s0.c0, u2 = 0;
    for (let i = 0; i < S.length; i++) {
      const s = S[i]; if (!s.al) break;
      const vpa = s.vp + eP(i), vm = s.vf + eF(i), vl = vpa + s.w, src = ct * (s.un ? 0.5 : 1) * (s.r ? 1 : 1 - film(s.vp) / s.vp);
      cn *= s.vp / s.vf; ct = src * vpa / vl;
      const up = tolP(s.vp, s.c) / Math.sqrt(3) / s.vp, uf = tolF(s.vf, s.c) / Math.sqrt(3) / s.vf; u2 += up * up + uf * uf;
      const A = clamp(s0.eps * ct + 0.002 * (2 * hr(seed, i, 3) - 1), 0, 3);
      out.push({ cn, ct, err: (ct / cn - 1) * 100, U: 200 * Math.sqrt(u2), dm: vl - vm, vm, vl, vpa, A, cm: A / s0.eps, lin: A >= 0.05 && A <= 1.5 });
    }
    return out;
  }

  /* ---- 3D ---- */
  X.add(X.box(11.4, 0.04, 2.0, "#e2e8f0", { r: 0.9 }), -1.0, 0, FZ);
  const stock = new T.Group(); stock.add(X.bottle({ amber: false, label: "", h: 1.3, r: 0.42, cap: "#334155" }));
  const sLiq = X.cyl(0.38, 0.38, 0.95, own(X, "#c026d3", { op: 0.85, r: 0.2 }), { seg: 24 }); sLiq.position.y = 0.03; stock.add(sLiq);
  X.add(stock, SX, 0, SZ); X.tag(stock, "Стандарт (эх) уусмал");
  const lbStock = X.label("", [SX, 2.2, SZ]);
  const fl = [], lbF = [];
  for (let i = 0; i < NMAX; i++) {
    const f = vflask(X, 0.46, 2.3); const stp = X.cyl(0.12, 0.1, 0.18, "#e5e7eb", { r: 0.4 }); stp.position.y = 2.32; f.g.add(stp); f.stp = stp;
    const plume = X.sphere(0.3, own(X, "#c026d3", { op: 0.6 }), { seg: 16 }); plume.scale.y = 0.45; plume.position.y = 0.12; plume.visible = false;
      f.g.add(plume); f.plume = plume;
    X.add(f.g, FX(i), 0, FZ); X.tag(f.g, `Хэмжээст колба №${i + 1}`); fl.push(f); lbF.push(X.label("", [FX(i), 2.6, FZ]));
  }
  const pip = pipette(X, 2.4); X.add(pip.g, ...PR); X.tag(pip.g, "Хэмжээст пипетк (резинэн толгойтой)");
  const pst = new T.Group(); pst.add(X.rbox(0.7, 0.1, 0.7, 0.04, "#334155")); const prod = X.cyl(0.03, 0.03, 2.2, "#c7ccd4", { m: 0.85, r: 0.25 });
    prod.position.set(-0.28, 0.1, 0); pst.add(prod);
  X.add(pst, PR[0], 0, PR[2]);
  const wb = new T.Group(); wb.add(X.bottle({ amber: false, label: "H₂O", h: 1.2, r: 0.4, cap: "#2563eb" }));
  wb.add(X.tube([[0, 1.55, 0], [0, 1.9, 0], [-0.3, 1.98, 0], [-0.55, 1.8, 0]], 0.025, "#2563eb", { seg: 14 })); X.add(wb, ...WR); X.tag(wb, "Угаагуур — нэрмэл ус");
  const stream = X.cyl(0.012, 0.012, 1, own(X, "#bfdbfe", { op: 0.7 }), { seg: 6 }); stream.visible = false; X.g.add(stream);
  const ph = X.device({ w: 2.2, h: 1.2, d: 1.5, label: "Фотометр", screen: { w: 1.7, h: 0.55, y: 0.82, px: 360 } }); X.add(ph.g, 5.4, 0, 1.1, -0.35);
    X.tag(ph.g, "Фотометр (1 см кювет)");
  const cuv = X.box(0.14, 0.4, 0.14, own(X, "#c026d3", { op: 0.75 })); X.add(cuv, 5.0, 1.2, 1.0); cuv.visible = false;
  const mark = X.add(new T.Mesh(new T.ConeGeometry(0.13, 0.28, 4), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.6 })), 0, 3.2, FZ); mark.rotation.x = Math.PI;
  const lbM = X.label("", [0, 2.9, FZ + 0.4], { cls: "big" });
  // лог шкал (тавцан дээр хэвтээ): нэрлэсэн ▼, бодит ●, фотометрийн шугаман муж
  const strip = canvasPlane(X, 9.8, 0.99, 1024); strip.mesh.rotation.x = -Math.PI / 2 + 0.45; X.add(strip.mesh, -0.9, 0.12, 2.15);
    X.tag(strip.mesh, "Концентрацийн лог шкал");
  const SQ = seqr(), g10 = gate(10);

  function drawStrip(r) {
    const c = strip.ctx, W = strip.W, H = strip.H, s0 = st(), hi = Math.ceil(Math.log10(s0.c0) + 1e-9) + 0.3, lo = hi - 7.6, X0 = 40, X1 = W - 30;
    const px = (cc) => X0 + (hi - Math.log10(Math.max(cc, 1e-30))) / (hi - lo) * (X1 - X0);
    c.clearRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,0.94)"; c.fillRect(0, 0, W, H);
    const a = px(1.5 / s0.eps), b = px(0.05 / s0.eps); c.fillStyle = "rgba(34,197,94,0.18)"; c.fillRect(a, 8, b - a, H - 16);
    txt(c, "фотометрийн шугаман муж (A 0.05–1.5)", (a + b) / 2, H - 13, { f: F(13, 700), c: "#15803d", a: "center" });
    c.strokeStyle = "#334155"; c.lineWidth = 2; c.beginPath(); c.moveTo(X0, H * 0.52); c.lineTo(X1, H * 0.52); c.stroke();
    for (let e = Math.ceil(lo); e <= Math.floor(hi); e++) { const x = px(10 ** e); c.beginPath(); c.moveTo(x, H * 0.44); c.lineTo(x, H * 0.6); c.stroke();
      txt(c, "10" + sup(e), x, H * 0.7, { f: F(15, 800), c: "#334155", a: "center" }); }
    txt(c, "C, М (лог)", X0, 16, { f: F(14, 800), c: "#475569" });
    const pts = [[s0.c0, s0.c0, "0"]].concat(r.map((q, i) => [q.cn, q.ct, String(i + 1)]));
    pts.forEach(([cn, ct, nm], i) => { const x = px(cn); c.fillStyle = i ? "#64748b" : "#0f172a"; c.beginPath(); c.moveTo(x - 8, H * 0.2); c.lineTo(x + 8, H * 0.2);
      c.lineTo(x, H * 0.36); c.fill();
      txt(c, nm === "0" ? "эх" : "№" + nm, x, H * 0.1, { f: F(13, 800), c: "#334155", a: "center" }); const xt = px(ct); c.fillStyle = "#2563eb"; c.beginPath();
        c.arc(xt, H * 0.52, 6, 0, TAU); c.fill(); });
    strip.up();
  }
  function setChart() {
    const r = calc(), s0 = st();
    if (P.cv === "u") {
      X.chartCfg({ x: "Шат", y: "Харьцангуй, %", type: "both", logy: false, series: [{ n: "U (k=2)", c: "#7c3aed" }, { n: "|Бодит алдаа|", c: "#e11d48" }],
        xr: [0, NMAX], yr: null, lines: [] });
      X.plotSet(0, [[0, 0]].concat(r.map((q, i) => [i + 1, +q.U.toFixed(3)])));
        X.plotSet(1, [[0, 0]].concat(r.map((q, i) => [i + 1, +Math.abs(q.err).toFixed(3)]))); return;
    }
    X.chartCfg({ x: "Шат", y: "C, М (лог шкал)", type: "both", logy: true, series: [{ n: "Нэрлэсэн", c: "#64748b" }, { n: "Бодит", c: "#2563eb" },
      { n: "Фотометр", c: "#e11d48" }],
      xr: [0, NMAX], yr: [s0.c0 * 1e-7, s0.c0 * 2], lines: [] });
    X.plotSet(0, [[0, s0.c0]].concat(r.map((q, i) => [i + 1, q.cn]))); X.plotSet(1, [[0, s0.c0]].concat(r.map((q, i) => [i + 1, q.ct])));
    X.plotSet(2, ms ? r.map((q, i) => [i + 1, Math.max(q.cm, s0.c0 * 1e-7)]) : []);
  }
  function rows() {
    X.clearRows(); const r = calc();
    r.forEach((q, i) => { const s = S[i]; if (!s.mx) return;
      X.row([i + 1, s.vp, s.vf, +(s.vf / s.vp).toFixed(2), sci(q.cn, 3), sci(q.ct, 3), +q.err.toFixed(3), +q.U.toFixed(3), +q.dm.toFixed(3),
        ms ? (q.A >= 3 ? "> 3" : q.A.toFixed(3)) : "—",
        (s.un ? "холиогүй эх " : "") + (s.r ? "" : "зайлаагүй ") + (ms ? (q.lin ? `фотометр ${sgn((q.cm / q.cn - 1) * 100, 1)}%` : "мужаас гадуур") : "")]); });
  }
  function render(dt) {
    const r = calc(), N = +P.n || 4;
    fl.forEach((f, i) => {
      const s = S[i], on = i < N; f.g.visible = on; lbF[i].show(on); if (!on) return;
      const vf = s ? s.vf : P.vf, k = Math.cbrt(vf / 100); f.g.scale.setScalar(k * 0.98);
      const q = r[i]; let fr = 0;
      if (s && q) { const vl = pend && pend.i === i ? q.vpa * pend.k : q.vl; fr = vl / q.vm; const [hx, op] = colorOf(s.mx ? q.ct : q.ct * 0.35); f.color(hx, op);
        f.plume.visible = !s.mx && !(pend && pend.i === i && pend.k < 0.3); if (f.plume.visible) { const [h2, o2] = colorOf(q.ct * q.vl / Math.max(0.01, q.vpa));
          setCol(X, f.plume.material, h2, Math.min(0.9, o2 + 0.1)); } }
      else f.plume.visible = false;
      f.setV(Math.min(1.03, fr)); f.stp.visible = !!(s && s.mx) || (mixA > 0 && i === cur - 1);
      lbF[i].pos[1] = 2.5 * k + 0.3; lbF[i].set(s && s.mx && q ? `№${i + 1}: ${sci(q.cn, 1)} М` : `№${i + 1}`);
    });
    // холих: битүүлж эргүүлэх
    if (mixA > 0) { mixA = Math.max(0, mixA - dt); const f = fl[cur - 1]; if (f) { const a = Math.sin((1.6 - mixA) * 7) * 1.4 * Math.min(1, mixA * 3);
      f.g.rotation.z = a; f.g.position.y = 0.35 * Math.min(1, mixA * 3); } }
    else fl.forEach((f) => { f.g.rotation.z = 0; f.g.position.y = 0; });
    fl.forEach((f, i) => f.upd(!(mixA > 0 && i === cur - 1)));
    const ci = Math.min(cur, N - 1), kf = Math.cbrt((S[ci] ? S[ci].vf : P.vf) / 100), top = 2.35 * kf;
    mark.position.set(FX(measI >= 0 ? measI : ci), top + 0.75 + Math.sin(performance.now() / 300) * 0.05, FZ); mark.visible = cur < N || measI >= 0;
    // угаагуур
    const tgt = hold && cur < N ? [FX(ci) + 0.58, top - 1.15, FZ] : WR; wb.position.x += (tgt[0] - wb.position.x) * Math.min(1, dt * 6);
    wb.position.y += (tgt[1] - wb.position.y) * Math.min(1, dt * 6); wb.position.z += (tgt[2] - wb.position.z) * Math.min(1, dt * 6); wb.rotation.z = hold ? 0.45 : 0;
    stream.visible = hold && cur < N && !!S[ci]; if (stream.visible) { stream.position.set(FX(ci), top, FZ); stream.scale.y = 0.55; }
    const s0 = st(), [sh, so] = colorOf(s0.c0); setCol(X, sLiq.material, sh, Math.min(0.92, so + 0.1)); lbStock.set(s0.n);
    const sc = S[ci], q = r[ci];
    if (sc && q && !sc.mx && cur < N) { lbM.pos[0] = FX(ci) + 0.9; lbM.pos[1] = top * 0.8; lbM.show(true);
      lbM.set(q.dm < -0.03 * q.vm ? `тэмдэг хүртэл ${nf(-q.dm, 2)} мл` : `тэмдгээс ${sgn(q.dm, 3)} мл`); } else lbM.show(false);
    if (dirty && g10(dt)) { dirty = false; drawStrip(r); }
  }
  function startPip() {
    const N = +P.n; if (SQ.busy || measI >= 0) { X.note("Өмнөх үйлдэл дуусаагүй байна", true); return; }
    if (cur >= N) { X.note(`Бүх ${N} шат бэлэн — фотометрээр шалгаж, дүгнэ`); return; }
    if (S[cur] && S[cur].al) { X.note("Энэ колбонд аликвот аль хэдийн байна — ус нэмж, холино уу", true); return; }
    const un = cur > 0 && !S[cur - 1].mx ? 1 : 0;
    S[cur] = { vp: +P.vp, vf: +P.vf, c: P.cls, r: P.rin ? 1 : 0, al: 1, w: 0, mx: 0, un }; over = false;
    if (S[cur].vf / S[cur].vp !== 10) X.note(`Анхаар: DF = ${S[cur].vf}/${S[cur].vp} = ${nf(S[cur].vf / S[cur].vp, 1)} (10 биш)`, true);
    if (!P.rin) X.note("Пипеткийг уусмалаар зайлаагүй — дотор нь үлдсэн ус аликвотыг шингэлнэ", true);
    const i = cur, src = i === 0 ? [SX, 1.75, SZ] : [FX(i - 1), 2.35 * Math.cbrt(S[i - 1].vf / 100), FZ], dst = [FX(i), 2.35 * Math.cbrt(S[i].vf / 100), FZ];
    const q0 = calc()[i], cs = i === 0 ? st().c0 : calc()[i - 1].ct; pip.color(colorOf(cs)[0]); pend = { i, k: 0 };
    tw(SQ, pip.g, [PR[0], 2.4, PR[2]], 0.3); tw(SQ, pip.g, [src[0], src[1] + 0.4, src[2]], 0.5); tw(SQ, pip.g, [src[0], src[1] - 1.05, src[2]], 0.35);
    SQ.add(0.5, (k) => pip.setFill(k)); tw(SQ, pip.g, [src[0], src[1] + 0.4, src[2]], 0.35); tw(SQ, pip.g, [dst[0], dst[1] + 0.4, dst[2]], 0.5);
    tw(SQ, pip.g, [dst[0], dst[1] - 0.6, dst[2]], 0.3); SQ.add(0.6, (k) => { pip.setFill(1 - k); if (pend) pend.k = k; }, () => { pend = null; });
    tw(SQ, pip.g, [dst[0], dst[1] + 0.5, dst[2]], 0.3); tw(SQ, pip.g, [PR[0], 2.4, PR[2]], 0.5); tw(SQ, pip.g, PR, 0.3);
    X.step(1); dirty = true; setChart(); if (q0 && un) X.note("Өмнөх колбыг холиогүй — аликвотын концентраци буруу болно!", true);
  }
  function addW(v) {
    const N = +P.n, s = S[cur]; if (cur >= N || !s || !s.al || s.mx) return false;
    const q = calc()[cur]; let w = s.w + v; const vmax = 1.03 * q.vm - q.vpa; if (w >= vmax) { w = vmax; if (!over) { over = true;
      X.note("Колбо халилаа — «Колбыг хоослох»-оор дахин бэлтгэнэ үү", true); } }
    s.w = Math.max(0, w); if (q.vpa + s.w >= 0.97 * q.vm) X.step(2); dirty = true; return true;
  }
  function doMix() {
    const N = +P.n, s = S[cur]; if (cur >= N || !s || !s.al || s.mx) { X.note("Холих колбо алга — эхлээд аликвот шилжүүлж ус нэмнэ", true); return; }
    if (SQ.busy) { X.note("Пипетк ажиллаж байна", true); return; }
    const q = calc()[cur]; if (q.vl < 0.97 * q.vm) { X.note(`Тэмдэг хүртэл дүүргээгүй (${nf(q.vm - q.vl, 2)} мл дутуу)`, true); return; }
    s.mx = 1; cur++; mixA = 1.6; X.step(3); rows(); setChart(); dirty = true;
    const qq = calc()[cur - 1]; X.note(`№${cur}: C = ${sci(qq.ct, 3)} М (нэрлэсэн ${sci(qq.cn, 3)}, алдаа ${sgn(qq.err, 2)}%)`);
  }
  function redo() {
    if (SQ.busy || measI >= 0) return; if (S[cur] && S[cur].al) { S.length = cur; } else if (cur > 0) { cur--; S.length = cur;
      } else { X.note("Хоослох колбо алга"); return; }
    over = false; ms = 0; scrD = true; rows(); setChart(); dirty = true; X.note(`№${cur + 1} колбыг хоосолж угаалаа`);
  }
  function summary() {
    const r = calc(), N = +P.n, done = S.filter((s) => s.mx).length, last = r[N - 1];
    const allDF = done >= N && S.slice(0, N).every((s) => s.vf / s.vp === 10), men = done > 0 && S.slice(0, done).every((s, i) => Math.abs(r[i].dm) <= tolF(s.vf, s.c));
    const tech = done > 0 && S.slice(0, done).every((s) => s.r && !s.un), lin = r.filter((q, i) => S[i].mx && q.lin),
      linOk = ms && lin.length >= 2 && lin.every((q) => Math.abs(q.cm / q.cn - 1) < 0.05);
    const finOk = !!last && done >= N && (Math.abs(last.err) <= Math.max(1, 2 * last.U));
    const g = grade([[done >= N, 20, `Цуваа бүрэн: ${done}/${N} шат`], [allDF, 20, "Шат бүр DF = 10 (1→10, 5→50, 10→100, 25→250 мл)"],
      [men, 15, "Мениск колбын хүлцэл дотор (|ΔV| ≤ хүлцэл)"], [tech, 10, "Пипеткийг зайлсан, холиогүй уусмалаас аваагүй"],
      [finOk, 15, last ? `Эцсийн алдаа ${sgn(last.err, 2)}% ≤ max(1%, 2U = ${nf(2 * last.U, 2)}%)` : "Эцсийн шат алга"],
      [linOk, 20, ms ? `Фотометр: шугаман мужид ${lin.length} колбо, хазайлт < 5%` : "Фотометрээр шалгаагүй"]]);
    X.step(5);
    X.result(`<b>Шингэрүүлэлтийн цуваа — ${g.sc}/100</b><br>${g.html}<br>` +
      (last ? `Нийт шингэрүүлэлт ${sci(st().c0 / last.cn, 1)}×; эцсийн C<sub>нэрл</sub> = ${sci(last.cn, 3)} М, C<sub>бодит</sub> = ${sci(last.ct, 3)} М; ` +
      `хүлцлээс тооцсон U(k=2) = ${nf(last.U, 2)}% (шат бүрд √Σu² — алдаа хуримтлагдана).` : "") + ` <small>Хүлцэл — олон улсын стандартын А ангийн шил саванд ойролцоо сургалтын утга; ε — сургалтын.</small>`);
  }

  const I = {
    title: "Стандарт уусмалын 10 дахин шаталсан шингэрүүлэлт, алдааны хуримтлал",
    goal: "Стандарт уусмалаас <b>10 дахин шаталсан шингэрүүлэлтийн цуваа</b> бэлтгэх: C₁V₁ = C₂V₂-оор пипетк ба хэмжээст колбыг сонгож (DF = 10), тэмдэг хүртэл " +
      "нарийн дүүргэж холих; алхам бүрийн <b>хүлцлийн алдаа хэрхэн хуримтлагдахыг</b> тооцож, концентрацийг <b>логарифм шкалаар</b> харж, фотометрээр шалгах.",
    kit: ["Хэмжээст пипетк 1, 2, 5, 10, 25 мл (А/В анги), резинэн толгой", "Хэмжээст колбо 10, 25, 50, 100, 250 мл, бөглөөтэй",
      "Хэмжээст цилиндр, хуваарьтай шилэн аяга (харьцуулахад)",
      "Стандарт уусмал: KMnO₄ 5.000·10⁻³ М, CuSO₄ 1.000 М, метилен хөх 1.00·10⁻⁴ М", "Угаагуур (нэрмэл ус)", "Фотометр, 1 см кювет"],
    theory: "<p><b>Шингэрүүлэлт:</b> бодисын хэмжээ хадгалагдана — C₁V₁ = C₂V₂. Шингэрүүлэлтийн коэффициент DF = V<sub>колбо</sub>/V<sub>аликвот</sub>; n шатны дараа C<sub>n</sub> = C₀/∏DF<sub>i</sub> " +
      "(10 дахин цуваанд C<sub>n</sub> = C₀·10<sup>−n</sup>). Цувааны концентрацийг шугаман бус, <b>лог шкалаар</b> харах нь зүйтэй: шат бүр нэг декад.</p>" +
      "<p><b>Алдааны хуримтлал:</b> шил савны хүлцэл ±a-г тэгш өнцөгт тархалтаар u = a/√3; нэг шатны харьцангуй тодорхойгүй байдал u<sub>r</sub>² = (u<sub>p</sub>/V<sub>p</sub>)² + (u<sub>f</sub>/V<sub>f</sub>)², " +
      "n шатны дараа <b>u<sub>r,n</sub> = √Σu<sub>r,i</sub>²</b> — шат бүрд өснө; өргөтгөсөн U = 2u<sub>r</sub>. Том эзлэхүүнтэй пипетк (10 → 100 мл) жижгээс (1 → 10 мл) нарийвчлал өндөр. " +
      "Систем алдаа: пипеткийг уусмалаар зайлаагүй (дотор үлдсэн ус), колбыг холиогүй үед аликвот авах, менискийг тэмдгээс давуулах — эдгээр нь хүлцлээс хамаагүй их.</p>" +
      "<p><b>Шалгалт:</b> Бэр–Ламберт A = ε·l·C; шугаман муж ≈ 0.05–1.5 тул цувааны зөвхөн 2–3 колбыг нэг долгионы уртад хэмжиж болно. Хүлцэл (А анги): пипетк 1 мл ±0.008, 10 мл ±0.02, " +
      "25 мл ±0.03; колбо 10 мл ±0.025, 100 мл ±0.10, 250 мл ±0.15 мл; В анги — 2 дахин; ε — сургалтын утга.</p>",
    safety: "Хамгаалах шил, бээлий өмсөнө. Пипеткийг <b>амаар сорохгүй</b> — резинэн толгой ашиглана. KMnO₄ исэлдүүлэгч, арьс, хувцсыг будна; метилен хөх будна. " +
      "Колбыг бөглөөг нь барьж эргүүлж холино. Асгарсан уусмалыг даруй арчина; хаягдал уусмалыг тусгай саванд цуглуулна.",
    steps: ["Эх уусмал, шатны тоо, пипетк ба колбыг сонго (DF = V<sub>колбо</sub>/V<sub>пипетк</sub> = 10)", "Пипеткийг уусмалаар зайлж, аликвотыг колбонд шилжүүл",
      "Колбыг нэрмэл усаар тэмдэг хүртэл дүүргэ (сүүлд нь дуслаар)", "Битүүлж эргүүлэн холино; дараагийн шатыг энэ колбоос бэлтгэнэ",
      "Колбуудыг фотометрээр хэмжиж концентрацийг шалга", "Лог шкал, алдааны хуримтлалаар дүгнэ"],
    params: [
      { k: "stock", n: "Стандарт уусмал", opts: Object.entries(ST).map(([k, v]) => [k, v.n]), v: "kmno4" },
      { k: "n", n: "Шатны тоо", min: 3, max: 6, step: 1, v: 4 },
      { k: "vp", n: "Пипетк (аликвот)", opts: VP.map((v) => [v, v + " мл"]), v: 10 },
      { k: "vf", n: "Хэмжээст колбо", opts: VF.map((v) => [v, v + " мл"]), v: 100 },
      { k: "cls", n: "Шил савны анги", opts: [["A", "А анги (нарийн)"], ["B", "В анги"], ["cyl", "Хэмжээст цилиндр + хуваарьтай аяга"]], v: "A" },
      { k: "rin", n: "Пипеткийг уусмалаар зайлах", bool: true, v: true },
      { k: "cv", n: "График", opts: [["c", "Концентраци (лог шкал)"], ["u", "Алдааны хуримтлал, %"]], v: "c" },
    ],
    actions: [{ k: "pip", n: "Аликвот шилжүүлэх", icon: "drop", pri: true }, { k: "fill", n: "Ус нэмэх (дарж байх)", hold: true, icon: "drop" }, { k: "drop",
      n: "+1 дусал (0.05 мл)", icon: "plus" },
      { k: "mix", n: "Битүүлж холих", icon: "reset" }, { k: "redo", n: "Колбыг хоослох", icon: "x" }, { k: "meas", n: "Фотометрээр хэмжих", icon: "zap" }, { k: "chk",
        n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Шат", y: "C, М (лог шкал)", type: "both", logy: true, series: [{ n: "Нэрлэсэн" }, { n: "Бодит" }, { n: "Фотометр" }] },
    cols: ["Шат", "V пипетк, мл", "V колбо, мл", "DF", "C нэрл., М", "C бодит, М", "Алдаа, %", "U (k=2), %", "Мениск ΔV, мл", "A", "Тэмдэглэл"],
    view: { pos: [-0.4, 6.6, 13.2], target: [-0.6, 1.1, 0.2] },
    reset() { seed = newSeed(); S = []; cur = 0; ms = 0; hold = false; pend = null; mixA = 0; measI = -1; over = false; SQ.clear();
      pip.g.position.set(...PR); pip.setFill(0);
      X.clearRows(); X.result(null); setChart(); dirty = true; scrD = true; render(0); },
    onParam(k) {
      if (k === "stock") { S = []; cur = 0; ms = 0; pend = null; SQ.clear(); pip.g.position.set(...PR); pip.setFill(0); X.clearRows(); X.result(null); }
      if (k === "n" && S.length > +P.n) { S.length = +P.n; cur = Math.min(cur, +P.n); rows(); }
      if (k === "vp" || k === "vf" || k === "cls" || k === "n") X.step(0);
      setChart(); dirty = true; scrD = true;
    },
    onAction(k, down) {
      if (k === "fill") { hold = !!down; if (down && !(S[cur] && S[cur].al && !S[cur].mx)) { hold = false; X.note("Эхлээд аликвот шилжүүлнэ үү", true);
        } X.act("fill", { on: hold }); return; }
      if (k === "pip") startPip();
      else if (k === "drop") { const i = Math.min(cur, +P.n - 1), top = 2.35 * Math.cbrt((S[i] ? S[i].vf : P.vf) / 100);
        if (addW(0.05)) X.drop([FX(i), top + 0.5, FZ], top - 0.3, WATER); else X.note("Дусаах колбо алга", true); }
      else if (k === "mix") doMix();
      else if (k === "redo") redo();
      else if (k === "meas") { const d = S.filter((s) => s.mx).length; if (!d) { X.note("Холисон колбо алга", true); return; } if (measI < 0) { measI = 0;
        measT = 0; cuv.visible = true; } }
      else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); SQ.run(dt);
      if (hold) { const s = S[cur]; if (!s || s.mx) hold = false; else addW(0.2 * s.vf * dt); }
      if (measI >= 0) { measT += dt; const d = S.filter((s) => s.mx).length, r = calc(), q = r[measI];
        if (q) { const [hx, op] = colorOf(q.ct); setCol(X, cuv.material, hx, Math.min(0.9, op + 0.1));
          ph.scr.set([`№${measI + 1}  λ ${st().lam} нм`, `A = ${q.A >= 3 ? "> 3.000" : q.A.toFixed(3)}`]); }
        if (measT > 0.5) { measT = 0; measI++; if (measI >= d) { measI = -1; ms = 1; scrD = true; cuv.visible = false; rows(); setChart(); X.step(4);
          X.note("Фотометрийн хэмжилт дууслаа — хүснэгт, графикийг харна уу"); } } }
      else if (scrD) { scrD = false; ph.scr.set([`λ ${st().lam} нм`, ms ? "хэмжсэн ✓" : "бэлэн"]); }
      render(dt);
    },
    read() {
      const r = calc(), N = +P.n, i = Math.min(cur, N - 1), q = r[i], last = r[r.length - 1], s = S[i];
      return [["Шат", `${Math.min(cur + 1, N)} / ${N}${cur >= N ? " ✓" : ""}`], ["DF (сонгосон)", nf(P.vf / P.vp, 1), "×"],
        ["Тэмдгээс зөрүү", s && !s.mx && q ? sgn(q.dm, 3) : "—", s && !s.mx && q ? "мл" : ""], ["C нэрл. (сүүлийн)", last ? sci(last.cn, 3) : sci(st().c0, 3), "М"],
        ["U (k=2) хуримтлал", last ? nf(last.U, 2) : "0", "%"], ["Бодит алдаа (сүүлийн)", last ? sgn(last.err, 2) : "—", last ? "%" : ""]];
    },
    busy: () => hold || SQ.busy || measI >= 0 || mixA > 0,
    snap: () => ({ sd: seed, cur, ms, S: S.map((s) => [VP.indexOf(s.vp), VF.indexOf(s.vf), CLS.indexOf(s.c), s.r, s.al, +s.w.toFixed(4), s.mx, s.un]) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = num(s.sd, 1, 4294967295, 1) >>> 0; SQ.clear(); pend = null; hold = false; mixA = 0; measI = -1; cuv.visible = false;
        pip.g.position.set(...PR); pip.setFill(0);
      S = arr(s.S, Math.min(NMAX, +P.n || NMAX)).filter(Array.isArray).map((a) => ({ vp: VP[num(a[0], 0, 4, 3) | 0], vf: VF[num(a[1], 0, 4, 3) | 0],
        c: CLS[num(a[2], 0, 2, 0) | 0],
        r: a[3] ? 1 : 0, al: 1, w: num(a[5], 0, 300, 0), mx: a[6] ? 1 : 0, un: a[7] ? 1 : 0 }));
      let k = 0; while (k < S.length && S[k].mx) k++; S.length = Math.min(S.length, k + 1); cur = k; ms = s.ms ? 1 : 0; setChart(); dirty = true; scrD = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= sat — ханасан уусмал: динамик тэнцвэр, хэт ханалт, K_sp ба нэгэн ион ======================= */
M.sat = (X) => {
  const P = X.p, TS = [0, 20, 40, 60, 80, 100];
  // уусах чанар, г / 100 г ус (лавлах хүснэгтэд ойролцоо)
  const SALT = {
    nacl: { n: "NaCl — натрийн хлорид", f: "NaCl", S: [35.7, 35.9, 36.4, 37.1, 38.0, 39.2], ca: "#a78bfa", an: "#22c55e", ra: 0.07, rb: 0.105 },
    kcl: { n: "KCl — калийн хлорид", f: "KCl", S: [28.0, 34.2, 40.1, 45.8, 51.3, 56.3], ca: "#c084fc", an: "#22c55e", ra: 0.095, rb: 0.105 },
    kno3: { n: "KNO₃ — калийн нитрат", f: "KNO₃", S: [13.3, 31.6, 63.9, 110, 169, 246], ca: "#c084fc", an: "#38bdf8", ra: 0.095, rb: 0.115 },
  };
  const NT = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100], NS = [36.2, 40.8, 46.4, 54.6, 65.6, 83, 139.5, 146, 153, 161, 170]; // CH₃COONa, г/100 г ус
  const fNa = 82.03 / 136.08, fW = 1 - fNa, DH = 264, CP = 3.0, KSP = 5.5e-6, DHK = -17000, CA = 0.1, VAL = 25, CN = [0, 0.005, 0.01, 0.02, 0.05, 0.1];
  const Sat = (t) => interp(TS, (SALT[P.salt] || SALT.nacl).S, t), SNa = (t) => interp(NT, NS, t);
  const TsatNa = (w) => { for (let i = 1; i < NT.length; i++) if (NS[i] >= w) return lerp(NT[i - 1], NT[i], (w - NS[i - 1]) / (NS[i] - NS[i - 1])); return 100; };
  const xeq = (w, t) => { const S = SNa(t); return (w - S) / (fNa - fW * S / 100); }; // тэнцвэрт талст (тригидрат), г
  const kspT = (t) => KSP * Math.exp(-DHK / RG * (1 / (t + 273.15) - 1 / 298.15));
  const gam = (I, z) => Math.pow(10, -0.509 * z * z * (Math.sqrt(I) / (1 + Math.sqrt(I)) - 0.3 * I)); // Дэвис
  function solveS(cN, t) {
    const K = kspT(t); let s = 0.01;
    for (let it = 0; it < 20; it++) { const I = 3 * s + cN, Kc = K / (gam(I, 2) * gam(I, 1) ** 2); let lo = 0, hi = 0.1;
      for (let j = 0; j < 48; j++) { const m = (lo + hi) / 2; if (m * (2 * m + cN) ** 2 > Kc) hi = m; else lo = m; } s = (lo + hi) / 2; }
    return s;
  }
  const kspA = (s, oh, cN) => { const I = 3 * s + cN; return gam(I, 2) * s * (gam(I, 1) * oh) ** 2; };
  const part = () => oneOf(P.part, ["eq", "sup", "ksp"], "eq");

  /* ---- 3D ---- */
  const HX = -2.3, HZ = 0.4, ZX = 1.9, ZY = 2.75, ZZ = -1.3, ZR = 1.5;
  const hp = X.hotplate(); X.add(hp.g, HX, 0, HZ); X.tag(hp.g, "Халаагч (термостаттай), соронзон хутгагч");
  const by = hp.topY, bk = X.vessel("beaker", { r: 0.95, h: 1.95, color: "#dbeafe", op: 0.3, level: 0.5 }); X.add(bk.g, HX, by, HZ); X.tag(bk.g, "Шилэн аяга — 100 г ус");
  const barP = new T.Group(), bar = X.cyl(0.05, 0.05, 0.42, "#ffffff", { r: 0.3 }); bar.rotation.z = Math.PI / 2; barP.add(bar); barP.position.y = 0.1; bk.g.add(barP);
  const pl = pile(X, "#f8fafc", 0.6, 0.45); pl.position.y = 0.05; bk.g.add(pl);
  const NN = 90, ndl = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#f1f5f9", { r: 0.3 }), NN, bk.g), nd = [];
  { const r = rng(4242); for (let i = 0; i < NN; i++) nd.push([(r() - 0.5) * 1.5, 0.08 + r() * 0.85, (r() - 0.5) * 1.5, 0.25 + r() * 0.5, r() * 3, r() * 3, r() * 3]); }
  const stand = X.stand(5.6); X.add(stand.g, HX + 1.05, 0, HZ - 2.4); X.tag(stand.g, "Штатив");
  const cl = stand.clamp(4.0, 3.2, -1.478), th = thermo(X, 3.2, 100); th.g.position.set(0, by + 0.32 - 4.0, 0); cl.add(th.g); X.tag(th.g, "Термометр 0–100 °C");
  const bal = X.device({ w: 1.9, h: 0.6, d: 1.7, color: "#e5e7eb", screen: { w: 1.1, h: 0.32, y: 0.36, px: 256, bg: "#0b1f17" } }); X.add(bal.g, -5.5, 0, 0.6);
    X.tag(bal.g, "Аналитик жин (0.001 г)");
  const pan = X.cyl(0.62, 0.62, 0.04, "#cbd5e1", { m: 0.7, r: 0.3 }); pan.position.y = 0.6; bal.g.add(pan);
  const dish = X.lathe([[0, 0], [0.3, 0.02], [0.5, 0.16], [0.48, 0.18], [0.28, 0.06], [0, 0.04]], "#f8fafc", { r: 0.4 }); dish.position.y = 0.64; bal.g.add(dish);
  const res = pile(X, "#ffffff", 0.22, 0.3); res.position.y = 0.68; res.visible = false; bal.g.add(res);
  [["NaCl", "#f8fafc"], ["KCl", "#f1f5f9"], ["KNO₃", "#f8fafc"], ["CH₃COONa·3H₂O", "#e2e8f0"], ["Ca(OH)₂", "#ffffff"]].forEach(([n, c], i) => X.add(jar(X, c, n,
    { r: 0.3, h: 0.75 }), -6.9 + i * 0.75, 0, -2.4));
  const zd = zoomDisc(X, ZR, "Бөөмсийн загвар (томруулсан)"); X.add(zd, ZX, ZY, ZZ); X.tag(zd, "Уусах ба талсжих үйл явц — ион бүр");
  const NL = 36, NF = isLow() ? 30 : 48, sg = new T.SphereGeometry(1, 12, 8);
  const latIM = imesh(X, sg, own(X, "#ffffff", { r: 0.4 }), NL, zd, "#ffffff"), frIM = imesh(X, sg, own(X, "#ffffff", { r: 0.4 }), NF, zd, "#ffffff");
  const NWm = isLow() ? 24 : 40, wIM = imesh(X, sg, own(X, "#93c5fd", { r: 0.3, op: 0.55 }), NWm, zd), WP = Array.from({ length: NWm },
    (_, i) => [hr(7, i, 1) * 2.4 - 1.2, hr(7, i, 2) * 2.4 - 1.2, hr(7, i, 3) * 6]);
  const occ = new Uint8Array(NL), olab = new Uint8Array(NL), FR = Array.from({ length: NF }, () => ({ on: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0, lb: 0, tg: -1 }));
  const sx = (i) => -1.1 + (i % 12) * 0.2, sy = (i) => -1.22 + Math.floor(i / 12) * 0.2;
  // титрлэлт (K_sp)
  const kg = new T.Group(); X.add(kg, 5.0, 0, 0.6);
  kg.add(X.rbox(1.8, 0.12, 1.9, 0.05, "#2b3340", { r: 0.4 })); const rod = X.cyl(0.05, 0.05, 6.6, "#c7ccd4", { m: 0.85, r: 0.25 });
    rod.position.set(0, 0.12, -0.75); kg.add(rod);
  const arm = X.cyl(0.035, 0.035, 0.75, "#c7ccd4", { m: 0.85 }); arm.rotation.x = Math.PI / 2; arm.position.set(0, 5.3, -0.38); kg.add(arm);
  const bur = X.vessel("burette", { r: 0.09, h: 4.6, color: "#e8f4ff", op: 0.45, level: 1, marks: 50, every: 5, markLabels: (i) => 50 - i });
    bur.g.position.set(0, 2.0, 0); kg.add(bur.g);
  const fk = X.vessel("flask", { r: 0.7, h: 1.6, color: "#f472b6", op: 0.45, level: 0.25 }); fk.g.position.set(0, 0.12, 0); kg.add(fk.g);
  X.tag(bur.g, "Бюретка 50 мл — HCl 0.1000 М"); X.tag(fk.g, "Конус колба — 25.00 мл шүүдэс + фенолфталеин");
  const lbT = X.label("", [HX + 1.6, 3.4, HZ], { cls: "big" }), lbZ = X.label("", [ZX, ZY + ZR + 0.25, ZZ]), lbK = X.label("", [5.0, 2.2, 1.2]);

  /* ---- төлөв ---- */
  let seed = 1, rv = rng(99), acD = 0, acC = 0, evD = [], evC = [], tt = 0, stirA = 0, wA = 0, g5 = gate(5), g2 = gate(2), lastPart = "";
  const E = { T: 20, a: 0, u: 0, c: 0, tg: 0, ls: 0, t: 0, nw: 0, sm: NaN, sx: 0, sT: 20 }; // sx — жинлэхэд илүүдэл байсан, sT — жинлэсэн T
  const Sp = { T: 20, w: 120, x: 0, nu: 0, tm: 0, ts: 0, sg: 0, t: 0, dn: 0, nsh: 0, sup: 0, ts0: 20 };
  const K = { pr: 0, n: 0, tt: 0, V: 0, rows: [] };
  let rd = 0, rc = 0, mv = false, pT = 20;
  const eqC = () => E.c, supC = () => { const sol = Sp.w - fNa * Sp.x, wat = 100 - fW * Sp.x; return 100 * sol / Math.max(1, wat); };
  function newSup() { Sp.w = +P.w; Sp.x = Sp.w / fNa; Sp.T = 20; Sp.nu = 0; Sp.tm = 0; Sp.ts = 0; Sp.sg = 0; Sp.t = 0; Sp.dn = 0; Sp.nsh = 0; Sp.sup = 0; Sp.ts0 = 20; }

  function stepEq(dt) {
    E.T += (+P.T - E.T) * Math.min(1, dt / 5); const S = Sat(E.T), A = E.u > 0 ? Math.pow(E.u, 2 / 3) : 0, k = 0.22 * (P.stir ? 1 : 0.3);
    // талсжих гадаргуу: ханаагүй (c ≤ S) үед зөвхөн бодит талст A; хэт ханасан үед бичил төв (≤ 0.8) c/S-ийн 2 %-д бүрэн нэмэгдэнэ
    const Af = E.c > S ? Math.max(A, 0.8 * Math.min(1, 50 * (E.c / S - 1))) : A;
    rd = A > 0 ? k * A : 0; rc = E.c > 0 && (A > 0 || E.c > S) ? k * Af * E.c / S : 0;
    let dc = (rd - rc) * dt; if (dc > E.u) dc = E.u; if (-dc > E.c) dc = -E.c; const c0 = E.c; E.c += dc; E.u -= dc;
    if (E.tg > 0) { const Ls = E.tg - E.ls, f1 = E.u > 1e-6 ? Ls / Math.max(E.u, 1e-6) : 0, f2 = c0 > 1e-6 ? E.ls / c0 : 0;
      E.ls = clamp(E.ls + (rd * Math.min(1, f1) - rc * Math.min(1, f2)) * dt, 0, E.tg); }
    if (E.u < 1e-6) E.ls = E.tg;
    E.t += dt;
  }
  function stepSup(dts) { // dts — симуляцийн секунд
    const w = Sp.w, S = SNa(Sp.T), c = supC(), sig = c / S, xe = xeq(w, Sp.T), C = (100 + w) * CP + 80; let dx = 0;
    if (sig < 1 && Sp.x > 0) dx = Math.max(-Sp.x, Math.max(Math.min(0, xe) - Sp.x, -0.05 * Math.pow(Sp.x, 2 / 3) * (1 - sig) * dts * (P.stir ? 1 : 0.35)));
    else if (sig > 1 && (Sp.x > 0.01 || Sp.nu)) dx = Math.min(Math.max(0, xe - Sp.x), 0.6 * Math.pow(Sp.x + 0.4, 2 / 3) * (sig - 1) * dts);
    Sp.x = Math.max(0, Sp.x + dx); if (Sp.x < 0.01 && dx < 0) { Sp.x = 0; Sp.nu = 0; }
    const env = +P.T < 20 ? +P.T : 20, h = C / (+P.T < 20 ? 120 : 600), heat = +P.T > Sp.T ? clamp((+P.T - Sp.T) * 25, 0, 140) : 0;
    Sp.T += (heat - h * (Sp.T - env)) * dts / C + DH * dx / C; Sp.t += dts;
    const s2 = supC() / SNa(Sp.T);
    if (Sp.x === 0 && s2 > 1.3 && Sp.T < 35) { if (!Sp.sup) X.step(2); Sp.sup = 1; }
    if (Sp.x === 0 && s2 > 3.0 && !Sp.nu) { const k = Math.floor(Sp.t), k0 = Math.floor(Sp.t - dts); if (k > k0 && hr(seed, k, 9) < 0.01 * (s2 - 3)) { Sp.nu = 1;
      Sp.x = 0.05; X.note("Хэт ханалт хэт өндөр — өөрөө талсжиж эхэллээ!", true); } }
    if (Sp.ts > 0 && !Sp.dn) { Sp.tm = Math.max(Sp.tm, Sp.T); if (Sp.T < Sp.tm - 1.5 && Sp.t > Sp.ts + 20) finishSup(); }
    rd = dx < 0 ? -dx / dts : 0; rc = dx > 0 ? dx / dts : 0;
  }
  function tTheory() { const w = Sp.w, T0 = Sp.sg > 0 ? Sp.ts0 : 20, C = (100 + w) * CP + 80, f = (t) => Math.max(0, xeq(w, t)) - C * (t - T0) / DH;
    let lo = T0, hi = Math.max(T0 + 0.1, TsatNa(w)); if (f(lo) <= 0) return T0; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m;
      else hi = m; } return (lo + hi) / 2; }
  function finishSup() { Sp.dn = 1; const tt0 = tTheory(); X.row(["Хэт ханасан", `CH₃COONa ${Sp.w} г/100 г`, +nf(Sp.ts0, 1), `σ = ${nf(Sp.sg, 2)}`,
    `T max = ${nf(Sp.tm, 1)} °C`, `талст ${nf(Sp.x, 1)} г`, `онол ${nf(tt0, 1)} °C`, `ΔT = ${nf(Sp.tm - Sp.ts0, 1)} °C`]);
    X.step(3); X.note(`Талсжилт: T ${nf(Sp.ts0, 1)} → ${nf(Sp.tm, 1)} °C (энергийн балансаар ${nf(tt0, 1)} °C)`); }

  // бөөмсийн загвар: o = {cr: талст бий эсэх, rd, rc (үйл явдал/с), nT: [төрөл бүрийн зорилтот тоо], col: [3 өнгө], rad: [3 радиус], tp(i) — торын төрөл}
  const cA = [X.col("#a78bfa"), X.col("#22c55e"), X.col("#a78bfa")], cLab = X.col("#f97316"); let MO = null;
  function spawn(t, x, y, lb, up) { const f = FR.find((q) => !q.on); if (!f) return null; Object.assign(f, { on: 1, x, y, vx: (rv() - 0.5) * 0.6,
    vy: up ? 0.5 + rv() * 0.4 : (rv() - 0.5) * 0.6, t, lb, tg: -1 }); return f; }
  const topOcc = () => { const o = []; for (let j = 0; j < 12; j++) { let k = -1; for (let r = 2; r >= 0; r--) if (occ[r * 12 + j]) { k = r * 12 + j; break;
    } if (k >= 0) o.push(k); } return o; };
  const lowEmpty = () => { const o = []; for (let j = 0; j < 12; j++) for (let r = 0; r < 3; r++) { const k = r * 12 + j;
    if (!occ[k]) { if (r === 0 || occ[k - 12]) o.push(k); break; } } return o; };
  function dissolve1() { const o = topOcc(); if (!o.length) return false; const k = o[Math.floor(rv() * o.length)]; occ[k] = 0;
    spawn(MO.tp(k), sx(k), sy(k) + 0.05, olab[k], true); olab[k] = 0; return true; }
  function cryst1(t) { const fs = FR.filter((q) => q.on && q.tg < 0 && (t == null || q.t === t) && q.t < 2); if (!fs.length) return false; const e = lowEmpty();
    if (!e.length) return false;
    const f = fs[Math.floor(rv() * fs.length)], k = e[Math.floor(rv() * e.length)]; f.tg = k; return true; }
  function micro(dt, o) {
    MO = o; if (!o.cr) { occ.fill(0); olab.fill(0); }
    acD += o.rd * dt; acC += o.rc * dt; let n = 0;
    while (acD >= 1 && n++ < 6) { acD -= 1; if (dissolve1()) evD.push(tt); } while (acC >= 1 && n++ < 12) { acC -= 1; if (cryst1()) evC.push(tt); }
    acD = Math.min(acD, 2); acC = Math.min(acC, 2);
    for (let ty = 0; ty < 3; ty++) { const have = FR.filter((q) => q.on && q.t === ty && q.tg < 0).length, want = o.nT[ty] || 0;
      if (have < want - 1) { if (!(o.cr && ty < 2 && dissolve1())) spawn(ty, (rv() - 0.5) * 2.2, (rv() - 0.3) * 1.8, 0, false); }
      else if (have > want + 1) { if (!(o.cr && ty < 2 && cryst1(ty))) { const f = FR.find((q) => q.on && q.t === ty && q.tg < 0); if (f) f.on = 0; } } }
    if (o.cr && occ.every((v) => !v)) for (let k = 0; k < 12; k++) occ[k] = 1;
    while (evD.length && evD[0] < tt - 10) evD.shift(); while (evC.length && evC[0] < tt - 10) evC.shift();
    FR.forEach((f, i) => {
      if (!f.on) { hide(frIM, i); return; }
      if (f.tg >= 0) { const tx = sx(f.tg), ty = sy(f.tg); f.x += (tx - f.x) * Math.min(1, dt * 5); f.y += (ty - f.y) * Math.min(1, dt * 5);
        if (Math.hypot(tx - f.x, ty - f.y) < 0.03) { occ[f.tg] = 1; olab[f.tg] = f.lb; f.on = 0; hide(frIM, i); return; } }
      else { f.vx += (rv() - 0.5) * 3 * dt; f.vy += (rv() - 0.5) * 3 * dt; f.vx *= 0.985; f.vy *= 0.985; f.x += f.vx * dt; f.y += f.vy * dt;
        if (Math.abs(f.x) > 1.25) { f.x = Math.sign(f.x) * 1.25; f.vx *= -1; } if (f.y > 1.15) { f.y = 1.15; f.vy *= -1; } const fl = o.cr ? -0.62 : -1.25;
          if (f.y < fl) { f.y = fl; f.vy = Math.abs(f.vy); }
        if (Math.hypot(f.x, f.y) > 1.38) { const a = Math.atan2(f.y, f.x); f.x = Math.cos(a) * 1.36; f.y = Math.sin(a) * 1.36; f.vx *= -0.5; f.vy *= -0.5; } }
      const r = o.rad[f.t]; put(frIM, i, f.x, f.y, 0.15, r, r, r); frIM.setColorAt(i, f.lb ? cLab : o.col[f.t]);
    });
    WP.forEach((w, i) => { const x = w[0] + 0.05 * Math.sin(tt * 3 + w[2]), y = w[1] + 0.05 * Math.cos(tt * 2.6 + w[2] * 1.3);
      if (Math.hypot(x, y) > 1.4 || (o.cr && y < -0.62)) hide(wIM, i); else put(wIM, i, x, y, 0.08, 0.045, 0.045, 0.045); }); U(wIM);
    for (let k = 0; k < NL; k++) { if (o.cr && occ[k]) { const t = o.tp(k), r = o.rad[t]; put(latIM, k, sx(k), sy(k), 0.15, r, r, r);
      latIM.setColorAt(k, olab[k] ? cLab : o.col[t]); } else hide(latIM, k); }
    U(frIM); U(latIM);
  }

  function setChart() {
    const p = part();
    if (p === "eq") X.chartCfg({ x: "t, с", y: "Хурд, г/(100 г ус·мин)", type: "line", logy: false, series: [{ n: "Уусах", c: "#2563eb" }, { n: "Талсжих",
      c: "#e11d48" }], xr: null, yr: null, lines: [] });
    else if (p === "sup") X.chartCfg({ x: "t, мин (сим.)", y: "T, °C", type: "line", logy: false, series: [{ n: "T", c: "#e11d48" }, { n: "σ = c/S (×10)",
      c: "#7c3aed" }], xr: null, yr: [0, 100],
      lines: [{ y: +nf(TsatNa(Sp.w), 1), n: `T ханалт (${Sp.w} г)`, c: "#16a34a" }] });
    else {
      X.chartCfg({ x: "c(NaOH), М", y: "s(Ca(OH)₂), М (лог)", type: "both", logy: true, series: [{ n: "Хэмжсэн", c: "#e11d48" }, { n: "Онол (Дэвис)", c: "#2563eb" },
        { n: "Нэгэн ионгүй", c: "#94a3b8" }],
        xr: [0, 0.1], yr: [2e-4, 0.05], lines: [] });
      const th = [0, 0.005, 0.01, 0.02, 0.035, 0.05, 0.075, 0.1].map((c) => [c, +solveS(c, +P.T).toPrecision(4)]), s0 = +solveS(0, +P.T).toPrecision(4);
      X.plotSet(0, K.rows.map((r) => [r[0], Math.max(2e-4, r[3])])); X.plotSet(1, th); X.plotSet(2, [[0, s0], [0.1, s0]]);
    }
  }
  const ACT = {
    eq: [["+5 г давс", "plus"], ["+1 г давс", "plus"], ["Шүүж, ууршуулж жинлэх", "rec"], ["Шошготой талст нэмэх", "zap"]],
    sup: [["Үр талст нэмэх", "plus"], ["Сэгсрэх", "reset"], ["Шинэ хольц бэлтгэх", "drop"], ["80 °C хүртэл халаах", "zap"]],
    ksp: [["Ханасан уусмал бэлтгэх", "drop"], ["Шүүж, HCl-ээр титрлэх", "rec"], ["Аягыг угаах", "x"], ["Дараагийн c(NaOH)", "plus"]],
  };
  function partUI() { const p = part(); ACT[p].forEach(([n], i) => X.act("a" + (i + 1), { n })); kg.visible = p === "ksp"; zd.visible = true; setChart(); lastPart = p; }

  function eqAct(i) {
    if (i === 1 || i === 2) { const m = i === 1 ? 5 : 1; E.a += m; E.u += m; X.step(0); X.drop([HX + 0.2, by + 2.6, HZ], by + 0.4, "#ffffff"); return; }
    if (i === 3) {
      if (E.c <= 0) { X.note("Уусмал алга — эхлээд давс уусга", true); return; }
      const mr = clamp(10 * E.c / (100 + E.c) + 0.003 * hg(seed, E.nw, 2), 0, 10), Sm = 100 * mr / (10 - mr), Sr = Sat(E.T); E.nw++; E.sm = Sm; E.sx = E.u > 0.05 ? 1 : 0; E.sT = E.T; wA = 2.2;
      X.row(["Ханасан", (SALT[P.salt] || SALT.nacl).f, +nf(E.T, 1), `t = ${nf(E.t, 0)} с`, `m = ${mr.toFixed(3)} г`, `S = ${nf(Sm, 2)} г/100 г`, `лавлах ${nf(Sr, 1)}`,
        E.u > 0.05 ? "илүүдэл бий" : "илүүдэлгүй!"]);
      X.step(1); X.note(`10.000 г уусмалаас ${mr.toFixed(3)} г хуурай давс → S = ${nf(Sm, 2)} г/100 г ус`); return;
    }
    if (E.u < 0.2 || E.c < 0.98 * Sat(E.T)) { X.note("Эхлээд ханасан уусмал (илүүдэлтэй) бэлтгэ — дараа нь шошготой талст нэм", true); return; }
    E.tg += 3; E.u += 3; for (let k = 0; k < NL; k++) if (occ[k] && hr(seed, k, 4) < 0.5) olab[k] = 1;
      X.note("Шошготой (²²Na/³⁶Cl-ээр тэмдэглэсэн) 3 г талст нэмлээ — уусаагүй масс өөрчлөгдөхгүй ч шошго уусмалд шилжинэ");
  }
  function supAct(i) {
    const s = supC() / SNa(Sp.T);
    if (i === 1) { if (Sp.x > 0.01) { X.note("Аяганд талст аль хэдийн бий — эхлээд бүрэн уусга (халаа)", true); return; }
      if (s <= 1) { X.note("Уусмал хэт ханаагүй (σ ≤ 1) — үр талст уусна", true); return; }
      Sp.nu = 1; Sp.x = 0.3; Sp.ts = Sp.t; Sp.ts0 = Sp.T; Sp.sg = s; Sp.tm = Sp.T; Sp.dn = 0; X.step(3);
        X.note(`Үр талст нэмлээ (σ = ${nf(s, 2)}) — талсжилт эхэллээ`); return; }
    if (i === 2) { Sp.nsh++; stirA = 1.2; if (Sp.x === 0 && s > 1.6 && hr(seed, Sp.nsh, 5) < 0.35) { Sp.nu = 1; Sp.x = 0.05; Sp.ts = Sp.t; Sp.ts0 = Sp.T; Sp.sg = s;
      Sp.tm = Sp.T; X.note("Сэгсрэхэд бичил талст үүсч талсжилт эхэллээ", true); }
      else X.note(Sp.x === 0 && s > 1 ? "Метатогтвортой муж — сэгсрэхэд талст үүссэнгүй" : "Өөрчлөлт алга"); return; }
    if (i === 3) { newSup(); X.note(`Шинэ хольц: ${Sp.w} г CH₃COONa (тригидратаар ${nf(Sp.w / fNa, 1)} г) + ус, нийт 100 г ус`); setChart(); return; }
    X.setParam("T", 80); X.note("Термостатыг 80 °C — талст бүрэн уусахыг хүлээ, дараа нь 20 °C болгож хөдөлгөөнгүй хөргө");
  }
  function kspAct(i) {
    if (i === 1) { K.pr = 1; stirA = 2;
      X.note(`Ca(OH)₂-ийн илүүдлийг ${+P.cna ? "NaOH " + P.cna + " М" : "нэрмэл ус"}-нд хутгаж ханууллаа (${nf(+P.T, 0)} °C)`); return; }
    if (i === 2) {
      if (!K.pr) { X.note("Эхлээд ханасан уусмал бэлтгэ", true); return; }
      const c = +P.cna, s = solveS(c, +P.T), V = clamp((2 * s + c) * VAL / CA + 0.02 * hg(seed, K.n, 6), 0, 50), oh = CA * V / VAL, sm = (oh - c) / 2, ks = sm * oh * oh;
        K.n++; K.V = V; K.tt = 2.5;
      K.rows.push([c, +V.toFixed(2), +oh.toPrecision(4), +sm.toPrecision(4), ks, +P.T]); if (K.rows.length > 20) K.rows.shift();
      X.row(["K_sp", `NaOH ${c} М`, +nf(+P.T, 1), `V = ${V.toFixed(2)} мл`, `[OH⁻] = ${sci(oh, 3)}`, `s = ${sm > 0 ? sci(sm, 3) : "≤ 0"} М`,
        `K′ = ${ks > 0 ? sci(ks, 2) : "—"}`, `K(идэвх) = ${sci(kspA(Math.max(sm, 1e-9), oh, c), 2)}`]);
      X.step(4); setChart(); if (new Set(K.rows.map((r) => r[0])).size >= 3) X.step(5); return;
    }
    if (i === 3) { K.pr = 0; X.note("Аягыг угааж шинэ уусмалд бэлэн боллоо"); return; }
    const k = CN.indexOf(+P.cna), nx = CN[(k + 1) % CN.length]; X.setParam("cna", nx); K.pr = 0; X.note(`c(NaOH) = ${nx} М — шинээр ханасан уусмал бэлтгэ`);
  }
  function summary() {
    const Sr = Sat(Number.isFinite(E.sm) ? E.sT : E.T), okS = Number.isFinite(E.sm) && !!E.sx && Math.abs(E.sm / Sr - 1) <= 0.03, Lq = E.tg > 0 ? E.ls / Math.max(1e-6, E.tg * E.c / (E.c + E.u)) : 0;
    const tt0 = Sp.dn ? tTheory() : NaN, cs = [...new Set(K.rows.map((r) => r[0]))].sort((a, b) => a - b), sAt = (c) => { const r = K.rows.filter((q) => q[0] === c);
      return r.reduce((a, q) => a + q[3], 0) / r.length; };
    const mono = cs.length >= 3 && cs.every((c, i) => !i || sAt(c) < sAt(cs[i - 1])), r0 = K.rows.filter((q) => q[0] === 0), ka = r0.length ? r0.reduce((a,
      q) => a + kspA(Math.max(q[3], 1e-9), q[2], 0), 0) / r0.length : NaN;
    // лавлах K_sp — мөр бүрийг өөрийн хэмжсэн T-ийн утгатай харьцуулна (дараа нь термостатыг өөрчилсөн ч)
    const kRef = r0.length ? r0.reduce((a, q) => a + kspT(q[5]), 0) / r0.length : kspT(+P.T),
      kq = r0.length ? r0.reduce((a, q) => a + kspA(Math.max(q[3], 1e-9), q[2], 0) / kspT(q[5]), 0) / r0.length : NaN,
      kOk = Number.isFinite(kq) && Math.abs(kq - 1) <= 0.25, kT = [...new Set(r0.map((q) => q[5]))];
    const g = grade([[okS, 20,
      Number.isFinite(E.sm) ? `Уусах чанар S = ${nf(E.sm, 2)} г/100 г ${nf(E.sT, 0)} °C-д (лавлах ${nf(Sr, 1)}, ${sgn((E.sm / Sr - 1) * 100, 1)}%)` +
        (E.sx ? "" : " — илүүдэлгүй (ханаагүй) уусмалаас") : "Уусах чанарыг жинлэж тодорхойлоогүй"],
      [Lq >= 0.5, 15, E.tg > 0 ? `Шошго уусмалд шилжсэн: тэнцвэрийн ${nf(Math.min(100, Lq * 100), 0)}% — динамик тэнцвэрийн нотолгоо` : "Шошготой талстаар шалгаагүй"],
      [!!Sp.sup, 10, "Хэт ханасан уусмал (σ > 1.3) гаргасан"], [Sp.dn && Sp.tm - Sp.ts0 >= 10, 10,
        Sp.dn ? `Талсжилтын үсрэлт ΔT = ${nf(Sp.tm - Sp.ts0, 1)} °C` : "Үр талстаар талсжуулаагүй"],
      [Sp.dn && Math.abs(Sp.tm - tt0) <= 3, 10, Sp.dn ? `T<sub>max</sub> ${nf(Sp.tm, 1)} °C ≈ энергийн балансын ${nf(tt0, 1)} °C` : "T<sub>max</sub> алга"],
      [cs.length >= 3 && cs[0] === 0, 15, `c(NaOH)-ийн ${cs.length} утгад титрлэсэн (0 М орсон)`], [mono, 10, "s нь c(NaOH)-ийн өсөлтөөр буурна (нэгэн ионы нөлөө)"],
      [kOk, 10, Number.isFinite(ka) ? `Идэвхээр засварласан K<sub>sp</sub> = ${sci(ka, 2)} (лавлах ${sci(kRef, 2)}, ` +
        `${kT.length === 1 ? nf(kT[0], 0) + " °C" : "хэмжсэн T тус бүрд"})` : "Цэвэр усанд K_sp хэмжээгүй"]]);
    X.step(5);
    X.result(`<b>Ханасан уусмал — ${g.sc}/100</b><br>${g.html}<br><small>Динамик тэнцвэрт уусах ба талсжих хурд тэнцүү; хэт ханасан уусмал метатогтвортой; ` +
      `Ca(OH)₂-ийн концентрациар тооцсон K<sub>sp</sub>′ ионы хүчээс хамааран өснө — идэвхийн коэффициентоор (Дэвис) засварлана. ΔH<sub>талсж</sub> = 264 Ж/г, c<sub>p</sub> = 3.0 Ж/(г·К) — сургалтын утга.</small>`);
  }

  const I = {
    title: "Ханасан уусмал: динамик тэнцвэр, хэт ханалт, K_sp ба нэгэн ионы нөлөө",
    goal: "Давсыг <b>илүүдэл үлдтэл</b> уусгаж ханасан уусмал гарган уусах ба талсжих хурд тэнцэх <b>динамик тэнцвэрийг</b> бөөмсийн загвар, шошготой талстаар батлах, уусах чанарыг жинлэх; " +
      "<b>хэт ханасан</b> натрийн ацетатыг үр талстаар талсжуулж температурын үсрэлтийг хэмжих; Ca(OH)₂-ийн <b>K<sub>sp</sub></b>-ийг титрлэлтээр тодорхойлж <b>нэгэн ионы (OH⁻) нөлөөг</b> харах.",
    kit: ["Халаагч-термостат, соронзон хутгагч, 250 мл шилэн аяга, термометр", "Аналитик жин 0.001 г, ууршуулах аяга", "NaCl, KCl, KNO₃, CH₃COONa·3H₂O, Ca(OH)₂",
      "Шошготой (²²Na/³⁶Cl) талст — загварчилсан", "Бюретка 50 мл, HCl 0.1000 М, пипетк 25 мл, фенолфталеин", "NaOH 0.005–0.1 М уусмалууд, шүүлтүүр"],
    theory: "<p><b>Ханасан уусмал</b> — илүүдэл хатуу бодистой тэнцвэрт: MX(т) ⇌ M⁺ + X⁻. Тэнцвэрт <b>уусах хурд = талсжих хурд</b> (r<sub>у</sub> = kA, r<sub>т</sub> = kA·c/S), " +
      "өөрөөр хэлбэл үйл явц зогсдоггүй — шошготой талст нэмэхэд уусаагүй масс тогтмол ч шошго уусмалд шилждэг. Уусах чанар S = 100·m<sub>давс</sub>/m<sub>ус</sub> (г/100 г ус).</p>" +
      "<p><b>Хэт ханалт</b> σ = c/S &gt; 1 — метатогтвортой: талсжих бичил төвгүй бол удаан хадгалагдана. CH₃COONa·3H₂O-г халааж уусгаад хөдөлгөөнгүй хөргөхөд σ ≈ 2–3; " +
      "үр талст хийхэд хурдан талсжиж ΔH<sub>талсж</sub>-ийн дулаан ялгарна. Үлдэгдэл уусмал ханасан болох хүртэл: Q = ΔH·m<sub>талст</sub> = C·(T<sub>max</sub> − T₀).</p>" +
      "<p><b>Уусалтын үржвэр:</b> Ca(OH)₂ ⇌ Ca²⁺ + 2OH⁻, K<sub>sp</sub> = a(Ca²⁺)·a(OH⁻)² ≈ 5.5·10⁻⁶ (25 °C). Цэвэр усанд K<sub>sp</sub>′ = s(2s)² = 4s³; NaOH-тэй үед K<sub>sp</sub>′ = s(2s + c)² — " +
      "<b>нэгэн ион</b> s-ийг бууруулна (Ле Шательe). Шүүдсийг HCl-ээр титрлэвэл [OH⁻] = C<sub>HCl</sub>V/25, s = ([OH⁻] − c)/2. Идэвхийн коэффициент — Дэвисийн тэгшитгэл " +
      "lg γ = −0.509z²(√I/(1+√I) − 0.3I); Ca(OH)₂-ийн уусалт экзотерм тул халуунд уусах чанар буурна (ΔH ≈ −17 кЖ/моль, сургалтын).</p>",
    safety: "Хамгаалах шил өмсөнө. Ca(OH)₂ ба NaOH — шүлт: нүдэнд хүрвэл 15 минут усаар угаана. Халуун (80 °C) уусмал, халаагчийг хавчуураар барина. " +
      "Цацраг идэвхт шошготой бодисыг зөвхөн зөвшөөрөлтэй лабораторид хэрэглэдэг — энд загварчилсан. Ууршуулахдаа уусмалыг бүү буцалгаж цацруул.",
    steps: ["Ханасан уусмал: давсыг илүүдэл үлдтэл нэмж, уусах ба талсжих хурд тэнцэхийг ажигла",
      "Шүүсэн 10 г уусмалыг ууршуулж жинлээд S-ийг тооцоол; шошготой талстаар динамик тэнцвэрийг батал",
      "Хэт ханасан: CH₃COONa·3H₂O-г 80 °C-д бүрэн уусгаад үр талстгүй 20 °C хүртэл хөргө (σ > 1)", "Үр талст нэмж талсжилт, температурын үсрэлтийг хэмж",
      "K<sub>sp</sub>: Ca(OH)₂-ийг цэвэр ус ба NaOH-ийн уусмалд ханаж, шүүдсийг HCl-ээр титрлэ", "s ↔ c(NaOH) графикаар нэгэн ионы нөлөөг дүгнэ"],
    params: [
      { k: "part", n: "Хэсэг", opts: [["eq", "1. Ханасан уусмал, динамик тэнцвэр"], ["sup", "2. Хэт ханасан CH₃COONa"],
        ["ksp", "3. K_sp ба нэгэн ион — Ca(OH)₂"]], v: "eq" },
      { k: "salt", n: "Давс (1-р хэсэг)", opts: Object.entries(SALT).map(([k, v]) => [k, v.n]), v: "nacl" },
      { k: "T", n: "Термостат", u: "°C", min: 10, max: 80, step: 1, v: 25 },
      { k: "stir", n: "Соронзон хутгагч", bool: true, v: true },
      { k: "w", n: "CH₃COONa (2-р хэсэг)", u: "г/100 г ус", min: 60, max: 150, step: 5, v: 120 },
      { k: "cna", n: "NaOH-ийн концентраци (3-р хэсэг)", opts: CN.map((c) => [c, c ? c + " М" : "0 (нэрмэл ус)"]), v: 0 },
    ],
    actions: [{ k: "a1", n: "+5 г давс", icon: "plus", pri: true }, { k: "a2", n: "+1 г давс", icon: "plus" }, { k: "a3", n: "Шүүж, ууршуулж жинлэх", icon: "rec" },
      { k: "a4", n: "Шошготой талст нэмэх", icon: "zap" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, с", y: "Хурд", type: "line", series: [{ n: "Уусах" }, { n: "Талсжих" }] },
    cols: ["Хэсэг", "Бодис / уусмал", "T, °C", "Хэмжилт 1", "Хэмжилт 2", "Үр дүн", "Харьцуулах", "Тэмдэглэл"],
    view: { pos: [-0.4, 6.2, 14.4], target: [-0.4, 1.9, 0] },
    reset() {
      seed = newSeed(); Object.assign(E, { T: +P.T, a: 0, u: 0, c: 0, tg: 0, ls: 0, t: 0, nw: 0, sm: NaN, sx: 0 }); newSup(); Sp.T = 20;
        Object.assign(K, { pr: 0, n: 0, tt: 0, V: 0, rows: [] });
      FR.forEach((f) => (f.on = 0)); occ.fill(0); olab.fill(0); evD = []; evC = []; tt = 0; X.clearRows(); X.result(null); partUI();
    },
    onParam(k) {
      if (k === "part") partUI();
      if (k === "salt") { Object.assign(E, { a: 0, u: 0, c: 0, tg: 0, ls: 0, t: 0, sm: NaN, sx: 0 }); occ.fill(0); olab.fill(0); FR.forEach((f) => (f.on = 0)); }
      if (k === "w") { newSup(); if (part() === "sup") setChart(); }
      if (k === "cna" || (k === "T" && part() === "ksp")) { K.pr = 0; if (part() === "ksp") setChart(); }
    },
    onAction(k) {
      if (k === "chk") { summary(); return; }
      const i = +k.slice(1), p = part(); if (!(i >= 1 && i <= 4)) return;
      if (p === "eq") eqAct(i); else if (p === "sup") supAct(i); else kspAct(i);
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); tt += dt; const p = part(); if (p !== lastPart) partUI();
      const sl = SALT[P.salt] || SALT.nacl; let o;
      if (p === "eq") { stepEq(dt); const S = Sat(E.T); o = { cr: E.u > 0.02, rd: rd * 1.2, rc: rc * 1.2, nT: [Math.round(12 * Math.min(1.1, E.c / S)),
        Math.round(12 * Math.min(1.1, E.c / S)), 0], col: [X.col(sl.ca), X.col(sl.an), cA[2]], rad: [sl.ra, sl.rb, 0.07], tp: (k) => (k + Math.floor(k / 12)) % 2 };
        if (g2(dt)) { X.plot(0, +E.t.toFixed(1), +(rd * 60).toFixed(3)); X.plot(1, +E.t.toFixed(1), +(rc * 60).toFixed(3)); } }
      else if (p === "sup") { pT = Sp.T; for (let j = 0; j < 4; j++) stepSup(dt * 2.5); const S = SNa(Sp.T), s = supC() / S;
        o = { cr: Sp.x > 0.01, rd: rd * 8, rc: rc * 8, nT: [Math.round(Math.min(20, 9 * s)), Math.round(Math.min(20, 9 * s)), 0], col: [X.col("#a78bfa"),
          X.col("#f59e0b"), cA[2]], rad: [0.07, 0.12, 0.07], tp: (k) => (k + Math.floor(k / 12)) % 2 };
        if (g2(dt)) { X.plot(0, +(Sp.t / 60).toFixed(2), +Sp.T.toFixed(2)); X.plot(1, +(Sp.t / 60).toFixed(2), +(10 * s).toFixed(2)); } }
      else { const c = +P.cna, s = solveS(c, +P.T); o = { cr: K.pr > 0, rd: K.pr ? 2 : 0, rc: K.pr ? 2 : 0, nT: [Math.round(Math.min(16, 300 * s)),
        Math.round(Math.min(26, 300 * (2 * s + c))), Math.round(Math.min(20, 200 * c))],
        col: [X.col("#e2e8f0"), X.col("#ef4444"), X.col("#a78bfa")], rad: [0.1, 0.085, 0.07], tp: (k) => ((k % 12) % 3 === 0 ? 0 : 1) }; }
      micro(dt, o);
      mv = p === "eq" ? Math.abs(rd - rc) * 60 > 0.01 || Math.abs(E.T - P.T) > 0.05 || (E.tg > 0 && E.u > 0.01 && E.ls < 0.98 * E.tg * E.c / (E.c + E.u))
        : p === "sup" ? Math.abs(Sp.T - pT) > 2e-4 || rd + rc > 1e-4 : K.tt > 0 || stirA > 0;
      // 3D: аяга, талст, термометр
      const Tn = p === "eq" ? E.T : p === "sup" ? Sp.T : +P.T; th.set(Tn);
        hp.set(p === "eq" ? clamp((+P.T - 20) / 60, 0, 1) : p === "sup" ? clamp((+P.T - Sp.T) / 20, 0, 1) : 0);
      if (P.stir !== false || stirA > 0) barP.rotation.y += dt * 14; stirA = Math.max(0, stirA - dt);
      if (p === "eq") { bk.setColor("#dbeafe", 0.3); pl.visible = E.u > 0.05; const r = 0.18 + 0.12 * Math.cbrt(E.u); pl.scale.set(r, r * 0.45, r);
        for (let i = 0; i < NN; i++) hide(ndl, i); }
      else if (p === "sup") { bk.setColor("#e0f2fe", 0.32); const x0 = Math.max(1, Sp.w / fNa), f = Sp.x / x0;
        pl.visible = Sp.x > 0.05 && !Sp.nu; const r = 0.2 + 0.5 * Math.cbrt(f); pl.scale.set(r, r * 0.5, r);
        const nn = Sp.nu ? Math.round(NN * clamp(f * 1.2, 0, 1)) : 0; for (let i = 0; i < NN; i++) { if (i < nn) { const q = nd[i];
          put3(ndl, i, q[0], q[1], q[2], 0.03, q[3], 0.03, q[4], q[5], q[6]); } else hide(ndl, i); } }
      else { bk.setColor(K.pr ? "#f1f5f9" : "#dbeafe", K.pr ? 0.75 : 0.3); pl.visible = K.pr > 0; pl.scale.set(0.5, 0.12, 0.5);
        for (let i = 0; i < NN; i++) hide(ndl, i); }
      U(ndl); bk.setLevel(p === "sup" ? 0.42 : 0.52);
      if (K.tt > 0) { K.tt = Math.max(0, K.tt - dt); const k = 1 - K.tt / 2.5; bur.setLevel(1 - K.V / 50 * k); fk.setLevel(0.25 + 0.2 * k * K.V / 50);
        fk.setColor(K.tt > 0.15 ? "#f472b6" : "#f8fafc", K.tt > 0.15 ? 0.45 : 0.3); }
      if (wA > 0) { wA = Math.max(0, wA - dt); res.visible = true; bal.scr.set(wA > 1.2 ? "ууршуулж байна…" : `${(10 * E.c / (100 + E.c)).toFixed(3)} г`); }
      else if (g5(dt)) { res.visible = Number.isFinite(E.sm); bal.scr.set(Number.isFinite(E.sm) ? "хуурай үлдэгдэл ✓" : "0.000 г"); }
      lbT.set(`${nf(Tn, 1)} °C`); lbZ.set(o.cr ? `уусах ${evD.length} · талсжих ${evC.length} (10 с)` : "талст алга — ионууд уусмалд"); lbK.show(p === "ksp");
        if (p === "ksp") lbK.set(`V(HCl) = ${nf(K.V, 2)} мл`);
    },
    read() {
      const p = part();
      if (p === "eq") { const Lq = E.tg > 0 ? 100 * E.ls / Math.max(1e-6, E.tg * E.c / Math.max(1e-6, E.c + E.u)) : NaN;
        return [["T", nf(E.T, 1), "°C"], ["Нэмсэн давс", nf(E.a, 0), "г"], ["Уусаагүй (илүүдэл)", nf(E.u, 2), "г"], ["Уусах / талсжих хурд",
          `${nf(rd * 60, 2)} / ${nf(rc * 60, 2)}`, "г/мин"],
          ["Шошго уусмалд", Number.isFinite(Lq) ? nf(Math.min(100, Lq), 0) : "—", Number.isFinite(Lq) ? "% тэнцвэрийн" : ""], ["S (жинлэсэн)",
            Number.isFinite(E.sm) ? nf(E.sm, 2) : "—", "г/100 г ус"]]; }
      if (p === "sup") { const S = SNa(Sp.T), s = supC() / S;
        return [["T", nf(Sp.T, 1), "°C"], ["Найрлага", nf(Sp.w, 0), "г/100 г ус"], ["Хэт ханалт σ = c/S", nf(s, 2)], ["Талст (тригидрат)", nf(Sp.x, 1), "г"],
          ["T ханалт", nf(TsatNa(Sp.w), 1), "°C"], ["T max", Sp.ts > 0 ? nf(Sp.tm, 1) : "—", Sp.ts > 0 ? "°C" : ""], ["Хугацаа (сим.)", nf(Sp.t / 60, 1), "мин"]]; }
      const r = K.rows[K.rows.length - 1];
      return [["c(NaOH)", String(+P.cna), "М"], ["T", nf(+P.T, 0), "°C"], ["Уусмал", K.pr ? "ханасан ✓" : "бэлтгээгүй"], ["Сүүлийн V(HCl)", r ? nf(r[1],
        2) : "—", r ? "мл" : ""],
        ["[OH⁻]", r ? sci(r[2], 3) : "—", r ? "М" : ""], ["s(Ca(OH)₂)", r ? sci(r[3], 3) : "—", r ? "М" : ""], ["K_sp′ (конц.)", r ? sci(r[4], 2) : "—"]];
    },
    busy: () => mv,
    snap: () => ({ sd: seed, E: [+E.T.toFixed(4), E.a, +E.u.toFixed(5), +E.c.toFixed(5), E.tg, +E.ls.toFixed(5), +E.t.toFixed(2), E.nw,
      Number.isFinite(E.sm) ? +E.sm.toFixed(4) : -1, E.sx, +E.sT.toFixed(2)],
      Sp: [+Sp.T.toFixed(4), Sp.w, +Sp.x.toFixed(4), Sp.nu, +Sp.tm.toFixed(3), +Sp.ts.toFixed(2), +Sp.sg.toFixed(4), +Sp.t.toFixed(2), Sp.dn, Sp.nsh, Sp.sup,
        +fin(Sp.ts0, 20).toFixed(3)],
      K: [K.pr, K.n, +K.V.toFixed(3)], kr: K.rows.map((r) => [r[0], r[1], r[2], r[3], +r[4].toPrecision(5), r[5]]) }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = num(s.sd, 1, 4294967295, 1) >>> 0;
      const e = arr(s.E, 11), q = arr(s.Sp, 12), k = arr(s.K, 3);
      Object.assign(E, { T: num(e[0], 0, 100, 20), a: num(e[1], 0, 1e4, 0), u: num(e[2], 0, 1e4, 0), c: num(e[3], 0, 300, 0), tg: num(e[4], 0, 1e3, 0), ls: num(e[5], 0,
        1e3, 0), t: num(e[6], 0, 1e7, 0),
        nw: num(e[7], 0, 1e4, 0) | 0, sm: num(e[8], -1, 1e3, -1), sx: e[9] == null || e[9] ? 1 : 0, sT: num(e[10], 0, 100, num(e[0], 0, 100, 20)) });
      if (E.sm < 0) E.sm = NaN; E.ls = Math.min(E.ls, E.tg);
      Object.assign(Sp, { T: num(q[0], -10, 110, 20), w: num(q[1], 60, 150, 120), x: num(q[2], 0, 300, 0), nu: q[3] ? 1 : 0, tm: num(q[4], -10, 120, 0), ts: num(q[5], 0,
        1e7, 0), sg: num(q[6], 0, 10, 0),
        t: num(q[7], 0, 1e7, 0), dn: q[8] ? 1 : 0, nsh: num(q[9], 0, 1e4, 0) | 0, sup: q[10] ? 1 : 0, ts0: num(q[11], -10, 110, 20) });
      Object.assign(K, { pr: k[0] ? 1 : 0, n: num(k[1], 0, 1e4, 0) | 0, V: num(k[2], 0, 50, 0), tt: 0 });
      K.rows = arr(s.kr, 20).filter(Array.isArray).map((r) => [oneOf(+r[0], CN, 0), num(r[1], 0, 50, 0), num(r[2], 0, 1, 0), num(r[3], -1, 1, 0), num(r[4], -1, 1, 0),
        num(r[5], 10, 80, 25)]);
      partUI();
    },
    dispose() {},
  };
  return I;
};

/* ======================= coll — дисперс системийн ангилал, мицелл (ЭКК), коагуляц (Шульце–Гарди) ======================= */
M.coll = (X) => {
  const P = X.p;
  const CL = [["sol", "Жинхэнэ уусмал (< 1 нм)"], ["zol", "Золь (хатуу / шингэн)"], ["gel", "Гель (сүлжээ)"], ["emu", "Эмульс (шингэн / шингэн)"],
    ["foam", "Хөөс (хий / шингэн)"],
    ["aer", "Аэрозоль (хатуу, шингэн / хий)"], ["mic", "Мицелл (ассоциат коллоид)"], ["sus", "Суспенз (> 1 мкм)"]];
  const CK = CL.map((c) => c[0]);
  // fp — шүүлтүүр цаас, mb — диализын мембран, st — 10 мин тунах, ty — лазер (Тиндаль), d — DLS (нм) — сургалтын төлөөлөх утга
  const SM = [
    { n: "CuSO₄ 0.1 М", c: "#60a5fa", op: 0.42, k: "sol", d: 0.6, fp: "бүгд нэвтэрнэ", mb: "нэвтэрнэ (гадна ус цэнхэр)", st: "тунадасгүй",
      ty: "гэрлийн зам харагдахгүй", tyn: 0, pass: [1, 1] },
    { n: "Fe(OH)₃ золь", c: "#b45309", op: 0.55, k: "zol", d: 35, fp: "нэвтэрнэ (шүүлтүүрт үлдэгдэлгүй)", mb: "үлдэнэ (гадна ус өнгөгүй)", st: "тунадасгүй",
      ty: "тод конус", tyn: 1, pass: [1, 0] },
    { n: "Сүү (шингэрүүлсэн)", c: "#f8fafc", op: 0.9, k: "emu", d: 450, fp: "нэвтэрнэ", mb: "үлдэнэ", st: "10 минутад салаагүй (удаан өтгөрнө)",
      ty: "тод, цагаан", tyn: 1, pass: [1, 0] },
    { n: "Желатин 2% (хөргөсөн)", c: "#fcd34d", op: 0.5, k: "gel", d: 30, fp: "урсахгүй — хэлбэрээ хадгална", mb: "үлдэнэ", st: "хэлбэр хадгална", ty: "сул конус",
      tyn: 0.45, pass: [0, 0] },
    { n: "SDS 20 мМ (савангийн уусмал)", c: "#e2e8f0", op: 0.32, k: "mic", d: 4.2, fp: "нэвтэрнэ", mb: "мономер нэвтэрнэ, мицелл үлдэнэ", st: "тунадасгүй",
      ty: "маш сул", tyn: 0.15, pass: [1, 0.3] },
    { n: "CaCO₃-ын суспенз (шохой)", c: "#f1f5f9", op: 0.9, k: "sus", d: 5200, fp: "шүүлтүүр дээр цагаан үлдэгдэл, шүүдэс тунгалаг", mb: "үлдэнэ",
      st: "тунаж ёроолд суув", ty: "бүдэг, гэрэл тархана", tyn: 0.8, pass: [0, 0] },
    { n: "Сахлын хөөс", c: "#ffffff", op: 0.96, k: "foam", d: 0, fp: "бөмбөлөг хагарч шингэн нэвтэрнэ", mb: "—", st: "доороос шингэн гоожиж хөөс багасна",
      ty: "тунгалаг биш — гэрэл сарнина", tyn: 0.9, pass: [1, 0] },
    { n: "Утаа (битүү хоолойд)", c: "#cbd5e1", op: 0.35, k: "aer", d: 220, fp: "ихэнх нь нэвтэрнэ", mb: "—", st: "удаан суурьшина",
      ty: "агаарт тод гэрлийн зам", tyn: 1, pass: [1, 0] },
  ];
  const EL = [
    { n: "NaCl (Cl⁻, z = 1)", z: 1, opp: 1, ccc: 9.25 }, { n: "Na₂SO₄ (SO₄²⁻, z = 2)", z: 2, opp: 1, ccc: 0.205 },
    { n: "K₃[Fe(CN)₆] ([Fe(CN)₆]³⁻, z = 3)", z: 3, opp: 1, ccc: 0.096 }, { n: "AlCl₃ (Al³⁺ — зольтой ижил цэнэг)", z: 1, opp: 0, ccc: 3.3 },
  ];
  const C0 = [0.01, 0.03, 0.1, 0.3, 1, 3], CMC = 8.2, NT = 8;
  const part = () => oneOf(P.part, ["cls", "mic", "coag"], "cls"), si = () => clamp(+P.smp | 0, 0, SM.length - 1), ei = () => clamp(+P.el | 0, 0, EL.length - 1);

  /* ---- 3D ---- */
  const RX = (k) => -5.7 + k * 0.66, RZ = -0.9;
  const rack = X.rack(NT, { gap: 0.66 }); X.add(rack.g, RX(0) + 2.31, 0, RZ); X.tag(rack.g, "Сорьцны тавиур");
  const rs = canvasPlane(X, 5.58, 0.34, 1024); X.add(rs.mesh, RX(0) + 2.31, 0.36, RZ + 0.37); let rsKey = "";
  const tb = [], tpl = [], rl = new Array(NT).fill("");
  for (let k = 0; k < NT; k++) { const v = X.vessel("tube", { r: 0.16, h: 1.6, color: "#dbeafe", op: 0.4, level: 0.7 }); X.add(v.g, RX(k), 0.08, RZ); tb.push(v);
    const p = pile(X, "#92400e", 0.13, 0.5); p.position.y = 0.04; p.visible = false; v.g.add(p); tpl.push(p); }
  // ажлын хоолой, лазер, шүүлтүүр, диализ, DLS (1-р хэсэг)
  const gW = new T.Group(); X.g.add(gW);
  const wt = X.vessel("tube", { r: 0.22, h: 1.9, color: "#dbeafe", op: 0.4, level: 0.75 }); wt.g.position.set(-0.1, 0.0, 0.7); gW.add(wt.g);
    X.tag(wt.g, "Ажлын хоолой — сонгосон дээж");
  const wpl = pile(X, "#e2e8f0", 0.18, 0.45); wpl.position.y = 0.05; wpl.visible = false; wt.g.add(wpl);
  // лазер ажлын хоолойн баруун талд (−x чиглэлд гэрэлтүүлнэ) — тавиурын дугаарыг халхлахгүй
  const las = X.rbox(0.6, 0.24, 0.24, 0.05, "#1f2937", { m: 0.4 }); las.position.set(0.75, 0.85, 0.7); gW.add(las); X.tag(las, "Лазер заагч 532 нм");
  const lpost = X.cyl(0.04, 0.04, 0.85, "#9ca3af", { m: 0.8 }); lpost.position.set(0.75, 0, 0.7); gW.add(lpost);
  const beamO = X.cyl(0.018, 0.018, 1, glow(X, "#22c55e", 0.35), { seg: 6 }); beamO.rotation.z = Math.PI / 2; beamO.position.set(0.45, 0.97, 0.7);
    beamO.scale.y = 1.2; gW.add(beamO);
  const beamI = X.cyl(0.05, 0.05, 0.44, glow(X, "#4ade80", 0.0), { seg: 10 }); beamI.rotation.z = -Math.PI / 2; beamI.position.set(-0.32, 0.97, 0.7); gW.add(beamI);
  const fun = X.lathe([[0.03, 0], [0.03, 0.35], [0.5, 0.95], [0.53, 0.98]], X.glass(), { seg: 24 }); fun.renderOrder = 2; fun.position.set(1.5, 1.05, 0.6); gW.add(fun);
    X.tag(fun, "Юүлүүр, шүүлтүүр цаас (2–10 мкм нүх)");
  const paper = X.lathe([[0.03, 0.4], [0.45, 0.93]], own(X, "#f8fafc", { side: 1 }), { seg: 24 }); paper.position.copy(fun.position); gW.add(paper);
  const fbk = X.vessel("beaker", { r: 0.42, h: 0.9, color: "#dbeafe", op: 0.3, level: 0 }); fbk.g.position.set(1.5, 0, 0.6); gW.add(fbk.g); X.tag(fbk.g, "Шүүдэс");
  const dbk = X.vessel("beaker", { r: 0.62, h: 1.2, color: "#dbeafe", op: 0.25, level: 0.7 }); dbk.g.position.set(3.0, 0, 0.6); gW.add(dbk.g);
    X.tag(dbk.g, "Диализ: мембраны уут нэрмэл усанд");
  const bag = X.sphere(0.32, own(X, "#b45309", { op: 0.6 }), { seg: 16 }); bag.scale.y = 1.5; bag.position.set(3.0, 0.55, 0.6); gW.add(bag);
  const dls = X.device({ w: 2.0, h: 1.5, d: 1.4, label: "DLS", screen: { w: 1.6, h: 0.8, y: 1.0, px: 320, bg: "#0b1220" } }); X.add(dls.g, 4.9, 0, 0.3, -0.3);
    gW.add(dls.g); X.tag(dls.g, "Динамик гэрэл сарнилтын анализатор (DLS)");
  const lbW = X.label("", [-0.1, 2.45, 0.7]);
  // мицелл (2-р хэсэг): ЦДХ үүр + κ-метр, бөөмсийн загвар
  const gM = new T.Group(); X.g.add(gM);
  const cbk = X.vessel("beaker", { r: 0.75, h: 1.5, color: "#e0f2fe", op: 0.3, level: 0.6 }); cbk.g.position.set(1.8, 0, 0.6); gM.add(cbk.g);
    X.tag(cbk.g, "Хэмжилтийн үүр — 100 мл нэрмэл ус, 25 °C");
  [-0.12, 0.12].forEach((dx) => { const e = X.box(0.08, 1.9, 0.02, "#94a3b8", { m: 0.8 }); e.position.set(1.8 + dx, 0.25, 0.6); gM.add(e); });
  const km = X.device({ w: 2.1, h: 1.3, d: 1.5, label: "Кондуктометр", screen: { w: 1.6, h: 0.55, y: 0.85, px: 320 } }); X.add(km.g, 4.0, 0, 0.4, -0.3); gM.add(km.g);
    X.tag(km.g, "Кондуктометр (κ, мкСм/см)");
  gM.add(X.tube([[1.8, 2.15, 0.6], [2.3, 2.35, 0.7], [3.1, 1.4, 0.9], [3.4, 0.9, 0.95]], 0.03, "#1f2937"));
  const sb = X.bottle({ amber: false, label: "SDS 0.2 М", h: 1.1, r: 0.34, cap: "#0f766e" }); sb.position.set(0.3, 0, -1.4); gM.add(sb);
  const MZ = [-3.4, 2.6, -1.2], zd = zoomDisc(X, 1.7, "Мицелл: SDS (C₁₂H₂₅OSO₃⁻Na⁺)"); X.add(zd, ...MZ); gM.add(zd);
  const NH = 3 * 26 + 18, hIM = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#ef4444", { r: 0.4 }), NH, zd), tIM = imesh(X, new T.CylinderGeometry(1, 1, 1, 6),
    own(X, "#94a3b8", { r: 0.5 }), NH, zd);
  const naIM = imesh(X, new T.SphereGeometry(1, 8, 6), own(X, "#a78bfa", { r: 0.4 }), 30, zd);
  const fib = Array.from({ length: 26 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 26, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r,
    y, Math.sin(a) * r]; });
  const pv = new T.Vector3(), sv = new T.Vector3(0.022, 0.42, 0.022), MC = [[-0.7, 0.45], [0.75, 0.35], [0.0, -0.6]], mono = Array.from({ length: 18 },
    (_, i) => [hr(3, i, 1) * 2.4 - 1.2, hr(3, i, 2) * 2.4 - 1.2, hr(3, i, 3) * 6]);
  // коагуляц (3-р хэсэг)
  const gC = new T.Group(); X.g.add(gC);
  const eb = X.bottle({ label: "Электролит", h: 1.2, r: 0.4, color: "#0e7490" }); eb.position.set(-0.6, 0, -1.7); gC.add(eb);
  const sbt = X.bottle({ label: "Fe(OH)₃", h: 1.2, r: 0.4, color: "#7c2d12" }); sbt.position.set(-1.6, 0, -1.9); gC.add(sbt);
  const lbC = X.label("", [-3.4, 2.4, RZ], { cls: "big" });

  /* ---- төлөв ---- */
  let seed = 1, tt = 0, g5 = gate(5), lastPart = "", wAnim = 0, dlsShow = -1, mv = false;
  let done = new Array(SM.length).fill(0), ans = new Array(SM.length).fill(-1), fpI = -1, mbI = -1, stI = -1, tyI = -1;
  const Mi = { c: 0, pts: [] }, Cg = { pr: 0, e: 0, c0: 1, t: 0, rec: [] };
  const cccT = (e) => EL[e].ccc * (1 + 0.08 * hg(seed, e, 8));
  const kap = (c) => 1.5 + 72 * Math.min(c, CMC + 0.2 * hg(seed, 1, 9)) + 29 * Math.max(0, c - CMC - 0.2 * hg(seed, 1, 9));
  const cmcT = () => CMC + 0.2 * hg(seed, 1, 9);

  function setChart() {
    const p = part();
    if (p === "cls") { X.chartCfg({ x: "Дээж №", y: "d, нм (лог)", type: "both", logy: true, series: [{ n: "DLS хэмжээ", c: "#7c3aed" }], xr: [0.5, 8.5], yr: [0.1, 2e5],
      lines: [{ y: 1, n: "1 нм", c: "#16a34a" }, { y: 1000, n: "1000 нм", c: "#e11d48" }] });
        X.plotSet(0, SM.map((s, i) => (done[i] & 16 && s.d > 0 ? [i + 1, s.d] : null)).filter(Boolean)); }
    else if (p === "mic") { X.chartCfg({ x: "c(SDS), мМ", y: "κ, мкСм/см", type: "both", logy: false, series: [{ n: "Хэмжсэн", c: "#2563eb" }, { n: "Шулуун 1",
      c: "#94a3b8" }, { n: "Шулуун 2", c: "#f59e0b" }], xr: [0, 20], yr: null, lines: [] });
      X.plotSet(0, Mi.pts.slice()); const f = fitCMC(); if (f) { X.plotSet(1, [[0, f.b1], [f.x, f.a1 * f.x + f.b1]]);
        X.plotSet(2, [[f.x, f.a2 * f.x + f.b2], [20, f.a2 * 20 + f.b2]]); } }
    else { X.chartCfg({ x: "lg z (эсрэг ион)", y: "lg ККК, мМ", type: "both", logy: false, series: [{ n: "Хэмжсэн", c: "#e11d48" }, { n: "z⁻⁶ (идеал)", c: "#64748b" }],
      xr: [-0.05, 0.55], yr: [-2, 2], lines: [] });
      const pts = Cg.rec.filter((r) => EL[r[0]].opp).map((r) => [+Math.log10(EL[r[0]].z).toFixed(3), +Math.log10(r[1]).toFixed(3)]); X.plotSet(0, pts);
      const r1 = Cg.rec.find((r) => r[0] === 0), b = r1 ? Math.log10(r1[1]) : Math.log10(9.25);
        X.plotSet(1, [[0, +b.toFixed(3)], [0.477, +(b - 6 * 0.477).toFixed(3)]]); }
  }
  function fitCMC() {
    const p = Mi.pts.slice().sort((a, b) => a[0] - b[0]); if (p.length < 5) return null; let best = null;
    for (let k = 2; k <= p.length - 2; k++) { const f1 = lfit(p.slice(0, k)), f2 = lfit(p.slice(k));
      if (!f1 || !f2 || Math.abs(f1.a - f2.a) < 1e-6) continue; const e = f1.e + f2.e;
      if (!best || e < best.e) best = { e, a1: f1.a, b1: f1.b, a2: f2.a, b2: f2.b, x: (f2.b - f1.b) / (f1.a - f2.a), n1: k, n2: p.length - k }; }
    return best && Number.isFinite(best.x) ? best : null;
  }
  const ACT = {
    cls: [["Шүүлтүүр цаас", "drop"], ["Диализын мембран", "drop"], ["Тунах (10 мин)", "reset"], ["Лазер + DLS хэмжээ", "zap"], ["Ангилал бүртгэх", "rec"]],
    mic: [["+1 мМ SDS", "plus"], ["+4 мМ SDS", "plus"], ["κ хэмжиж бүртгэх", "rec"], ["Үүрийг шинэчлэх (ус)", "x"], ["ЭКК тооцоолох", "zap"]],
    coag: [["Цуваа бэлтгэх (8 хоолой)", "drop"], ["Босгыг (ККК) бүртгэх", "rec"], ["Хоолойнуудыг угаах", "x"], ["Дараагийн электролит", "plus"],
      ["Шульце–Гарди тооцоо", "zap"]],
  };
  function partUI() { const p = part(); ACT[p].forEach(([n], i) => X.act("a" + (i + 1), { n })); gW.visible = p === "cls"; gM.visible = p === "mic";
    gC.visible = p === "coag"; rack.g.visible = p !== "mic";
    tb.forEach((v) => { v.g.visible = p !== "mic"; }); rs.mesh.visible = p !== "mic"; lbW.show(p === "cls"); lbC.show(p === "coag"); setChart(); lastPart = p; }

  function clsAct(i) {
    const s = SM[si()], k = si();
    if (i === 5) { const a = CK.indexOf(P.ans); ans[k] = a; X.row([`№${k + 1} ${s.n}`, "Ангилал", CL[a] ? CL[a][1] : "—", "", ""]); X.step(2);
      X.note(`№${k + 1}: «${CL[a] ? CL[a][1] : "—"}» гэж бүртгэлээ`); return; }
    const bit = [1, 2, 4, 24][i - 1]; done[k] |= bit; wAnim = 1.5; X.step(1);
    if (i === 1) { fpI = k; X.row([`№${k + 1} ${s.n}`, "Шүүлтүүр цаас", s.fp, "", ""]); }
    else if (i === 2) { mbI = k; X.row([`№${k + 1} ${s.n}`, "Диализ", s.mb, "", ""]); }
    else if (i === 3) { stI = k; X.row([`№${k + 1} ${s.n}`, "Тунах 10 мин", s.st, "", ""]); }
    else { tyI = k; dlsShow = k; const d = s.d > 0 ? s.d * (1 + 0.06 * hg(seed, k, 3)) : 0;
      X.row([`№${k + 1} ${s.n}`, "Лазер / DLS", s.ty, d > 0 ? +d.toPrecision(3) : "бөмбөлөг 10–200 мкм",
        d > 0 ? (d < 1 ? "< 1 нм" : d <= 1000 ? "1–1000 нм" : "> 1000 нм") : "> 1 мкм"]); setChart(); }
  }
  function micAct(i) {
    if (i === 1 || i === 2) { Mi.c = Math.min(30, Mi.c + (i === 1 ? 1 : 4)); X.step(3); X.drop([1.8, 2.4, 0.5], 1.0, "#e2e8f0"); return; }
    if (i === 3) { const k = kap(Mi.c) * (1 + 0.004 * hg(seed, Mi.pts.length + 20, 5));
      Mi.pts = Mi.pts.filter((q) => Math.abs(q[0] - Mi.c) > 1e-6).concat([[+Mi.c.toFixed(2), +k.toFixed(1)]]).slice(-40);
      X.row(["SDS", `c = ${nf(Mi.c, 1)} мМ`, `κ = ${nf(k, 1)} мкСм/см`, "", ""]); setChart(); return; }
    if (i === 4) { Mi.c = 0; X.note("Үүрийг угааж шинэ нэрмэл ус хийлээ (хэмжсэн цэгүүд хадгалагдана)"); return; }
    const f = fitCMC(); if (!f) { X.note("ЭКК-д дор хаяж 5 цэг (ЭКК-ийн хоёр талд) хэрэгтэй", true); return; }
    X.step(3); X.note(`Хоёр шулууны огтлолцол: ЭКК ≈ ${nf(f.x, 2)} мМ (налуу ${nf(f.a1, 0)} → ${nf(f.a2, 0)} мкСм/(см·мМ))`); setChart();
  }
  function coagAct(i) {
    if (i === 1) { Cg.pr = 1; Cg.t = 0; Cg.e = ei(); Cg.c0 = +P.c0; X.step(4);
      X.note(`Fe(OH)₃ золь + ${EL[Cg.e].n}: ${nf(Cg.c0, 2)}…${nf(Cg.c0 * 128, 1)} мМ (×2 алхам)`); return; }
    if (i === 2) {
      if (!Cg.pr) { X.note("Эхлээд цуваа бэлтгэ", true); return; } if (Cg.t < 6) { X.note("10 минут хүлээ (коагуляц бүрэн илрээгүй)", true); return; }
      const T0 = cccT(Cg.e); let j = -1; for (let k = 0; k < NT; k++) if (Cg.c0 * 2 ** k >= T0) { j = k; break; }
      if (j === 0) { X.note("Бүх хоолой коагуляцлагдсан — цувааны эхлэлийг бууруул", true); return;
        } if (j < 0) { X.note("Аль ч хоолой коагуляцлагдаагүй — эхлэлийг нэмэгдүүл", true); return; }
      const est = Math.sqrt(Cg.c0 * 2 ** (j - 1) * Cg.c0 * 2 ** j); Cg.rec = Cg.rec.filter((r) => r[0] !== Cg.e).concat([[Cg.e, +est.toPrecision(3)]]);
      X.row([EL[Cg.e].n, "ККК", `${nf(Cg.c0 * 2 ** (j - 1), 3)} < ККК ≤ ${nf(Cg.c0 * 2 ** j, 3)} мМ`, `≈ ${sci(est, 2)} мМ`, `lg = ${nf(Math.log10(est), 2)}`]);
        X.step(4); setChart(); return;
    }
    if (i === 3) { Cg.pr = 0; Cg.t = 0; return; }
    if (i === 4) { const nx = (ei() + 1) % EL.length; X.setParam("el", nx); Cg.pr = 0; X.note(`Электролит: ${EL[nx].n}`); return; }
    const f = sh(); if (!f) { X.note("Эсрэг цэнэгтэй z = 1, 2, 3 ионы ККК-г хэмжинэ үү", true); return; }
    X.step(5); X.note(`lg ККК = ${nf(f.a, 2)}·lg z + ${nf(f.b, 2)} (идеал налуу −6); харьцаа 1 : ${sci(f.r2, 1)} : ${sci(f.r3, 1)}`);
  }
  function sh() { const p = Cg.rec.filter((r) => EL[r[0]].opp); if (new Set(p.map((r) => EL[r[0]].z)).size < 3) return null;
    const f = lfit(p.map((r) => [Math.log10(EL[r[0]].z), Math.log10(r[1])]));
    const c1 = p.find((r) => EL[r[0]].z === 1)[1]; return f && { a: f.a, b: f.b, r2: p.find((r) => EL[r[0]].z === 2)[1] / c1,
      r3: p.find((r) => EL[r[0]].z === 3)[1] / c1 }; }
  function summary() {
    const right = ans.filter((a, i) => a >= 0 && CK[a] === SM[i].k).length, tested = done.filter((d) => [1, 2, 4, 8].filter((b) => d & b).length >= 3).length;
    const f = fitCMC(), cOk = f && Math.abs(f.x / cmcT() - 1) <= 0.1 && f.n1 >= 3 && f.n2 >= 3, s = sh(), al = Cg.rec.find((r) => r[0] === 3),
      na = Cg.rec.find((r) => r[0] === 0);
    const g = grade([[right >= 7, 30, `Ангилал: ${right}/8 зөв`], [tested >= 4, 10, `${tested} дээжид ≥ 3 сорил`],
      [!!cOk, 20, f ? `ЭКК(SDS) = ${nf(f.x, 2)} мМ (лавлах 8.2 мМ, 25 °C)` : "ЭКК тодорхойлоогүй"], [Mi.pts.length >= 8, 10, `κ-ийн ${Mi.pts.length} цэг`],
      [!!s, 15, s ? "z = 1, 2, 3 эсрэг ионы ККК хэмжсэн" : "Шульце–Гардид 3 электролит дутуу"], [!!s && s.a < -3.5 && s.a > -7.5, 10,
        s ? `lg ККК–lg z налуу ${nf(s.a, 1)} (идеал −6)` : "Налуу алга"],
      [!!al && !!na && al[1] / na[1] > 0.15, 5, al ? "AlCl₃ (ижил цэнэгтэй Al³⁺) — эсрэг ион Cl⁻ тул z = 1 шиг" : "Ижил цэнэгтэй ионы нөлөөг шалгаагүй"]]);
    X.step(5);
    X.result(`<b>Коллоид систем — ${g.sc}/100</b><br>${g.html}<br>` + SM.map((q,
      i) => `${ans[i] >= 0 && CK[ans[i]] === q.k ? "✓" : "✗"} №${i + 1} ${esc(q.n)} → ${esc(CL[CK.indexOf(q.k)][1])}`).join("; ") +
      `<br><small>ККК-ийн лавлах утга (Fe₂O₃ золь, мМ): NaCl 9.25, K₂SO₄ 0.205, K₃[Fe(CN)₆] 0.096; κ-ийн налуу — сургалтын.</small>`);
  }

  function drawDls() {
    const k = dlsShow, s = SM[k];
    dls.scr.set((c, W, H) => {
      txt(c, "DLS · хэмжээний тархалт", 12, 18, { f: F(16, 800), c: "#93c5fd" }); if (k < 0 || !s) { txt(c, "дээж алга", W / 2, H / 2, { f: F(18), c: "#64748b",
        a: "center" }); return; }
      const x = (d) => 20 + (Math.log10(Math.max(d, 0.1)) + 1) / 6 * (W - 40), yb = H - 30; c.strokeStyle = "#475569"; c.lineWidth = 1.5; c.beginPath();
        c.moveTo(20, yb); c.lineTo(W - 20, yb); c.stroke();
      [0.1, 1, 10, 100, 1e3, 1e4, 1e5].forEach((d) => txt(c, d >= 1e3 ? d / 1e3 + " мкм" : d + "", x(d), yb + 14, { f: F(11, 700), c: "#94a3b8", a: "center" }));
      c.fillStyle = "rgba(34,197,94,0.15)"; c.fillRect(x(1), 30, x(1000) - x(1), yb - 30);
      if (s.d > 0) { c.strokeStyle = "#f472b6"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 80; i++) { const ld = Math.log10(s.d) - 0.6 + i * 1.2 / 80,
        y = yb - (yb - 40) * Math.exp(-((ld - Math.log10(s.d)) ** 2) / 0.03); i ? c.lineTo(x(10 ** ld), y) : c.moveTo(x(10 ** ld), y); } c.stroke();
        txt(c, `d ≈ ${sci(s.d, 2)} нм`, W - 14, 18, { f: F(16, 800), c: "#fde68a", a: "right" }); }
      else txt(c, "> 1 мкм — DLS-ийн мужаас гадуур", W / 2, H / 2, { f: F(15, 700), c: "#fca5a5", a: "center" });
    });
  }
  function drawMic() {
    const c = Mi.c, cm = cmcT(), nMic = c > cm ? Math.min(3, Math.ceil((c - cm) / 3)) : 0, nMono = Math.round(18 * Math.min(1, c / cm)); let n = 0; const rot = tt * 0.3;
    for (let m = 0; m < 3; m++) for (let j = 0; j < 26; j++, n++) { if (m >= nMic) { hide(hIM, n); hide(tIM, n); continue;
      } const [ux, uy, uz] = fib[j], ca = Math.cos(rot + m), sa = Math.sin(rot + m);
      const vx = ux * ca + uz * sa, vz = -ux * sa + uz * ca, [cx, cy] = MC[m]; put(hIM, n, cx + vx * 0.5, cy + uy * 0.5, 0.6 + vz * 0.5, 0.075, 0.075, 0.075);
      _v.set(vx, uy, vz).normalize(); _q.setFromUnitVectors(UPV, _v); _m4.compose(pv.set(cx + vx * 0.27, cy + uy * 0.27, 0.6 + vz * 0.27), _q, sv);
        tIM.setMatrixAt(n, _m4); }
    for (let j = 0; j < 18; j++, n++) { if (j >= nMono) { hide(hIM, n); hide(tIM, n); continue; } const q = mono[j], x = q[0] + 0.08 * Math.sin(tt * 1.3 + q[2]),
      y = q[1] + 0.08 * Math.cos(tt * 1.1 + q[2]);
      if (Math.hypot(x, y) > 1.45) { hide(hIM, n); hide(tIM, n); continue; } put(hIM, n, x, y, 0.3, 0.07, 0.07, 0.07);
        put3(tIM, n, x + 0.18 * Math.cos(q[2]), y + 0.18 * Math.sin(q[2]), 0.3, 0.02, 0.36, 0.02, 0, 0, q[2] - Math.PI / 2); }
    for (let j = 0; j < 30; j++) { const on = j < Math.round(30 * Math.min(1, c / 20)), q = mono[j % 18]; if (!on) { hide(naIM, j); continue;
      } const a = j * 2.4 + tt * 0.4, r = 0.3 + (j % 7) * 0.17;
      put(naIM, j, Math.cos(a) * r * (q[0] > 0 ? 1 : 0.9), Math.sin(a) * r, 0.4, 0.05, 0.05, 0.05); }
    U(hIM); U(tIM); U(naIM);
  }
  function render(dt) {
    const p = part();
    if (p === "cls") { const k = si(), s = SM[k];
      tb.forEach((v, j) => { const q = SM[j]; v.setColor(q.c, q.op); v.setLevel(q.k === "foam" ? 0.85 : 0.7); tpl[j].visible = false;
        v.g.position.y = j === k ? 0.08 + 0.25 : 0.08; rl[j] = String(j + 1); });
      wt.setColor(s.c, s.op); wt.setLevel(0.75); const settled = stI === k && s.k === "sus"; wpl.visible = settled; if (settled) wt.setColor("#e0f2fe", 0.28);
      const on = tyI === k; beamO.visible = on; beamI.visible = on; beamI.material.opacity = on ? 0.15 + 0.75 * s.tyn : 0; lbW.set(`№${k + 1} ${s.n}`);
      const fs = SM[Math.max(0, fpI)]; fbk.setLevel(fpI >= 0 ? 0.35 : 0); fbk.setColor(fpI >= 0 && fs.pass[0] ? fs.c : "#dbeafe",
        fpI >= 0 && fs.pass[0] ? Math.min(0.85, fs.op) : 0.28);
      setCol(X, paper.material, fpI >= 0 && !fs.pass[0] ? fs.c : "#f8fafc"); const ds = SM[Math.max(0, mbI)]; bag.visible = mbI >= 0;
        if (mbI >= 0) setCol(X, bag.material, ds.c, Math.min(0.85, ds.op + 0.15));
      dbk.setColor(mbI >= 0 && ds.pass[1] ? mix("#dbeafe", ds.c, 0.35 * ds.pass[1] * 2) : "#dbeafe", 0.3); }
    else if (p === "coag") { const e = Cg.e, T0 = cccT(e);
      tb.forEach((v, j) => { const ck = Cg.c0 * 2 ** j, r = ck / T0; v.g.position.y = 0.08; rl[j] = Cg.pr ? (ck < 1 ? ck.toPrecision(2) : nf(ck, ck < 10 ? 1 : 0)) : "—";
        if (!Cg.pr) { v.setColor("#dbeafe", 0.3); v.setLevel(0.6); tpl[j].visible = false; return; }
        const pc = r >= 1 ? smooth((Cg.t - 0.5) * Math.min(3, r ** 1.5) / 3) : r > 0.8 ? 0.15 * smooth(Cg.t / 6) : 0,
          ps = r >= 1 ? smooth((Cg.t - 2.5) * Math.min(2, r) / 4) : 0;
        v.setLevel(0.6); v.setColor(ps > 0 ? mix("#d97706", "#fef3c7", ps) : mix("#b45309", "#d97706", pc), ps > 0 ? lerp(0.82, 0.25, ps) : lerp(0.55, 0.82, pc));
          tpl[j].visible = ps > 0.05; tpl[j].scale.set(0.13, 0.065 * ps, 0.13); });
      lbC.set(Cg.pr ? `${EL[e].n.split(" ")[0]} · ${Cg.t < 6 ? "хүлээ…" : "10 мин"}` : "цуваа бэлтгээгүй"); }
    else drawMic();
    const key = p + rl.join("|") + (p === "cls" ? si() : "");
    if (p !== "mic" && key !== rsKey) { rsKey = key; const c = rs.ctx, W = rs.W, H = rs.H; c.clearRect(0, 0, W, H);
      c.fillStyle = "rgba(248,250,252,0.95)"; c.fillRect(0, 0, W, H);
      rl.forEach((t, j) => { const x = (0.15 + 0.66 * (j + 0.5)) / 5.58 * W; if (p === "cls" && j === si()) { c.fillStyle = "#f59e0b";
        c.fillRect(x - 52, 4, 104, H - 8); }
        txt(c, t, x, H / 2, { f: F(p === "cls" ? 40 : 30, 800), c: "#0f172a", a: "center" }); });
      if (p === "coag") txt(c, "мМ", W - 6, H / 2, { f: F(22, 700), c: "#475569", a: "right" }); rs.up(); }
  }

  const I = {
    title: "Дисперс системийн ангилал, мицелл (ЭКК), электролитаар коагуляцлах",
    goal: "Дээжүүдийг <b>бөөмийн хэмжээгээр</b> (1–1000 нм) шүүлтүүр цаас, диализын мембран, тунах, лазер, DLS-ээр шалгаж <b>жинхэнэ уусмал / коллоид / суспенз</b>, " +
      "золь·гель·эмульс·хөөс·аэрозоль·мицелл гэж ангилах; SDS-ийн <b>мицеллийн бүтцийг</b> харж цахилгаан дамжуулалтаар <b>ЭКК</b> тодорхойлох; Fe(OH)₃ зольны " +
      "<b>коагуляцлах босгыг</b> (ККК) өөр цэнэгтэй ионоор хэмжиж <b>Шульце–Гардийн дүрмийг</b> шалгах.",
    kit: ["Дээж: CuSO₄, Fe(OH)₃ золь, сүү, желатин, SDS, CaCO₃ суспенз, хөөс, утаа", "Шүүлтүүр цаас, юүлүүр; диализын (целлофан) уут",
      "Лазер заагч 532 нм, DLS анализатор",
      "Кондуктометр, SDS 0.2 М стандарт", "Сорьцны тавиур, 8 хоолой; NaCl, Na₂SO₄, K₃[Fe(CN)₆], AlCl₃ уусмал"],
    theory: "<p><b>Дисперс систем</b> = дисперс фаз + дисперс орчин. Бөөмийн хэмжээгээр: <b>жинхэнэ уусмал</b> &lt; 1 нм (ион, молекул — шүүлтүүр, мембранаар нэвтэрнэ, Тиндальгүй); " +
      "<b>коллоид</b> 1–1000 нм (шүүлтүүр цаасаар нэвтэрч мембранд үлдэнэ, Тиндаль илэрнэ, тунадаггүй); <b>суспенз</b> &gt; 1 мкм (шүүлтүүрт үлдэж, тунана). Фазаар: золь (хатуу/шингэн), " +
      "гель (шингэнийг агуулсан сүлжээ), эмульс (шингэн/шингэн), хөөс (хий/шингэн), аэрозоль (шингэн, хатуу/хий).</p>" +
      "<p><b>Мицелл</b> — гадаргуугийн идэвхт бодисын ассоциат: туйлт толгой (−OSO₃⁻) гадагшаа, нүүрсустөрөгчийн сүүл дотогшоо (N<sub>агр</sub> ≈ 60). <b>ЭКК</b>-аас (SDS: 8.2 мМ, 25 °C) " +
      "дээш нэмсэн бодис мицелл болж, эсрэг ионы зарим нь холбогдох тул κ–c-ийн налуу буурна — хоёр шулууны огтлолцол = ЭКК.</p>" +
      "<p><b>Коагуляц:</b> зольны бөөм давхар цахилгаан үетэй; электролит ζ-потенциалыг бууруулж бөөм наалдана. Коагуляцлах босго ККК нь <b>эсрэг цэнэгтэй</b> ионы цэнэгээс " +
      "хүчтэй хамаарна — <b>Шульце–Гардийн дүрэм</b> ККК ∝ z⁻⁶ (1 : 1/64 : 1/729). Fe(OH)₃ (+) зольд анион, As₂S₃ (−) зольд катион (Na⁺ 51, Ba²⁺ 0.69, Al³⁺ 0.093 мМ) нөлөөлнө.</p>",
    safety: "Хамгаалах шил, бээлий. Лазерын цацрагийг нүд рүү чиглүүлэхгүй, тусгал үүсгэх гадаргуугаас зайлсхийнэ. K₃[Fe(CN)₆]-ийг хүчилтэй холихгүй (HCN үүснэ). " +
      "AlCl₃, FeCl₃ — цочроох бодис. Утааг зөвхөн татах шүүгээнд, битүү хоолойд гаргана. Хаягдлыг тусгай саванд цуглуулна.",
    steps: ["Дээж сонгож шүүлтүүр, мембран, тунах, лазер/DLS сорил хий", "Дээж бүрийг сорилын үр дүнгээр ангилж бүртгэ (8 дээж)",
      "SDS-ийн мицеллийн бүтцийг загвараас харж бүтцийг тайлбарла",
      "SDS-ийг алхамаар нэмж κ хэмжин ЭКК-г хоёр шулуунаар ол", "Fe(OH)₃ зольны цуваа бэлтгэж электролит бүрийн ККК-г бүртгэ",
        "lg ККК–lg z-ээр Шульце–Гардийн дүрмийг шалгаж дүгнэ"],
    params: [
      { k: "part", n: "Хэсэг", opts: [["cls", "1. Ангилал (1–1000 нм)"], ["mic", "2. Мицелл ба ЭКК"], ["coag", "3. Коагуляц, Шульце–Гарди"]], v: "cls" },
      { k: "smp", n: "Дээж (1-р хэсэг)", opts: SM.map((s, i) => [i, `№${i + 1} ${s.n}`]), v: 0 },
      { k: "ans", n: "Таны ангилал", opts: CL, v: "sol" },
      { k: "el", n: "Электролит (3-р хэсэг)", opts: EL.map((e, i) => [i, e.n]), v: 0 },
      { k: "c0", n: "Цувааны эхлэл (×2 алхам)", opts: C0.map((c) => [c, c + " мМ"]), v: 1 },
    ],
    actions: [{ k: "a1", n: "Шүүлтүүр цаас", icon: "drop", pri: true }, { k: "a2", n: "Диализын мембран", icon: "drop" }, { k: "a3", n: "Тунах (10 мин)", icon: "reset" },
      { k: "a4", n: "Лазер + DLS хэмжээ", icon: "zap" }, { k: "a5", n: "Ангилал бүртгэх", icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Дээж №", y: "d, нм", type: "both", logy: true, series: [{ n: "DLS" }] },
    cols: ["Дээж / систем", "Сорил", "Үр дүн", "Хэмжээ · утга", "Муж"],
    view: { pos: [-0.2, 5.8, 13.8], target: [-0.2, 1.2, 0] },
    reset() { seed = newSeed(); done = new Array(SM.length).fill(0); ans = new Array(SM.length).fill(-1); fpI = mbI = stI = tyI = dlsShow = -1; Mi.c = 0; Mi.pts = [];
      Object.assign(Cg, { pr: 0, e: 0, c0: 1, t: 0, rec: [] }); X.clearRows(); X.result(null); partUI(); drawDls(); },
    onParam(k) { if (k === "part") partUI(); if (k === "smp" && part() === "cls") { X.step(0); const a = ans[si()]; if (a >= 0) X.setParam("ans", CK[a]);
      } if (k === "el" || k === "c0") { if (Cg.pr) X.note("Шинэ нөхцөлд цувааг дахин бэлтгэнэ үү"); Cg.pr = 0; Cg.t = 0; } },
    onAction(k) { if (k === "chk") { summary(); return; } const i = +k.slice(1), p = part(); if (!(i >= 1 && i <= 5)) return; if (p === "cls") clsAct(i);
      else if (p === "mic") micAct(i); else coagAct(i); if (i === 4 && p === "cls") drawDls(); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); tt += dt; const p = part(); if (p !== lastPart) partUI();
      if (Cg.pr && Cg.t < 10) Cg.t = Math.min(10, Cg.t + dt); wAnim = Math.max(0, wAnim - dt); mv = (Cg.pr && Cg.t < 10) || wAnim > 0;
      render(dt);
      if (g5(dt) && p === "mic") km.scr.set([`κ ${nf(kap(Mi.c), 1)} мкСм/см`, `c ${nf(Mi.c, 1)} мМ · 25.0 °C`]);
    },
    read() {
      const p = part();
      if (p === "cls") { const k = si(), s = SM[k], d = done[k], a = ans[k];
        return [["Дээж", `№${k + 1} ${s.n}`], ["Шүүлтүүр цаас", d & 1 ? s.fp : "—"], ["Мембран", d & 2 ? s.mb : "—"], ["Тунах", d & 4 ? s.st : "—"],
          ["Лазер", d & 8 ? s.ty : "—"],
          ["DLS d", d & 16 ? (s.d > 0 ? sci(s.d * (1 + 0.06 * hg(seed, k, 3)), 2) + " нм" : "> 1 мкм") : "—"], ["Бүртгэсэн ангилал", a >= 0 ? CL[a][1] : "—"],
            ["Ангилсан", `${ans.filter((x) => x >= 0).length} / 8`]]; }
      if (p === "mic") { const f = fitCMC(), nm = Math.max(0, Mi.c - cmcT()) * 1e-3 * NA / 62 * 1e-6;
        return [["c(SDS)", nf(Mi.c, 1), "мМ"], ["κ", nf(kap(Mi.c), 1), "мкСм/см"], ["Цэгийн тоо", String(Mi.pts.length)],
          ["Мицелл", Mi.c > cmcT() ? "үүссэн" : "алга (мономер)"],
          ["Мицеллийн тоо (1 мкл-д)", nm > 0 ? sci(nm, 1) : "0"], ["ЭКК (тааруулсан)", f ? nf(f.x, 2) : "—", f ? "мМ" : ""]]; }
      const s = sh(), r = Cg.rec.find((q) => q[0] === ei());
      return [["Электролит", EL[ei()].n], ["Цуваа", Cg.pr ? `${nf(Cg.c0, 2)}…${nf(Cg.c0 * 128, 1)} мМ` : "—"], ["Хугацаа", Cg.pr ? nf(Cg.t / 6 * 10,
        1) : "—", Cg.pr ? "мин" : ""],
        ["ККК (энэ электролит)", r ? sci(r[1], 2) : "—", r ? "мМ" : ""], ["Бүртгэсэн электролит", `${Cg.rec.length} / 4`], ["lg ККК–lg z налуу", s ? nf(s.a, 2) : "—"]];
    },
    busy: () => mv,
    snap: () => ({ sd: seed, d: done.slice(), a: ans.slice(), w: [fpI, mbI, stI, tyI, dlsShow], mc: +Mi.c.toFixed(3), mp: Mi.pts.map((q) => [q[0], q[1]]),
      cg: [Cg.pr, Cg.e, Cg.c0, +Cg.t.toFixed(3)], cr: Cg.rec.map((r) => [r[0], r[1]]) }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = num(s.sd, 1, 4294967295, 1) >>> 0;
      done = SM.map((_, i) => num(arr(s.d, 8)[i], 0, 31, 0) | 0); ans = SM.map((_, i) => num(arr(s.a, 8)[i], -1, CL.length - 1, -1) | 0);
      const w = arr(s.w, 5); [fpI, mbI, stI, tyI, dlsShow] = [0, 1, 2, 3, 4].map((i) => num(w[i], -1, 7, -1) | 0);
      Mi.c = num(s.mc, 0, 30, 0); Mi.pts = arr(s.mp, 40).filter(Array.isArray).map((q) => [num(q[0], 0, 30, 0), num(q[1], 0, 5000, 0)]);
      const c = arr(s.cg, 4); Object.assign(Cg, { pr: c[0] ? 1 : 0, e: num(c[1], 0, 3, 0) | 0, c0: oneOf(+c[2], C0, 1), t: num(c[3], 0, 10, 0) });
      Cg.rec = arr(s.cr, 4).filter(Array.isArray).map((r) => [num(r[0], 0, 3, 0) | 0, num(r[1], 1e-4, 1e4, 1)]); partUI(); drawDls();
    },
    dispose() {},
  };
  return I;
};

/* ======================= tynd — Тиндалийн эффект: Рэлей ∝ 1/λ⁴ ↔ Ми, бөөмийн хэмжээ, «нар жаргах», тэнгэрийн өнгө ======================= */
M.tynd = (X) => {
  const P = X.p, NM = 1.333, LAMS = [405, 450, 532, 650];
  // d — нм, m — харьцангуй хугарлын илтгэгч, phi — эзлэхүүний хувь (сургалтын), mol — молекулын (жинхэнэ уусмал) сарнилт
  const SM = {
    nacl: { n: "NaCl 0.1 М (жинхэнэ уусмал)", d: 0.6, m: 1, phi: 0, mol: 2e-5, c: "#e0f2fe", op: 0.2 },
    sug: { n: "Сахароз 10% (жинхэнэ уусмал)", d: 1, m: 1, phi: 0, mol: 5e-5, c: "#f8fafc", op: 0.22 },
    starch: { n: "Крахмалын золь 1%", d: 50, m: 1.15, phi: 2e-4, c: "#f1f5f9", op: 0.3 },
    lat: { n: "Полистирол латекс (d тохируулна)", d: 0, m: 1.195, phi: 6e-6, c: "#f8fafc", op: 0.3, dp: true },
    milk: { n: "Сүү — дусал 100 мл усанд", d: 400, m: 1.1, phi: 2e-5, c: "#f8fafc", op: 0.35, dp: true },
    sulf: { n: "Хүхрийн золь: Na₂S₂O₃ + HCl (томорно)", d: 0, m: 1.47, phi: 5e-5, c: "#fefce8", op: 0.25 },
    chalk: { n: "CaCO₃ суспенз (5 мкм)", d: 5000, m: 1.2, phi: 4e-4, c: "#f8fafc", op: 0.5 },
  };
  const keys = Object.keys(SM), smp = () => SM[P.smp] || SM.starch;
  const h2 = (v) => Math.round(255 * clamp(v, 0, 1)).toString(16).padStart(2, "0");
  const wl2rgb = (w) => { let r = 0, g = 0, b = 0;
    if (w < 440) { r = (440 - w) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = (510 - w) / 20;
      } else if (w < 580) { r = (w - 510) / 70; g = 1; } else if (w < 645) { r = 1; g = (645 - w) / 65; } else r = 1;
    const f = w < 420 ? 0.35 + 0.65 * (w - 380) / 40 : w > 700 ? 0.35 + 0.65 * (780 - w) / 80 : 1; return [r * f, g * f, b * f]; };
  const wlHex = (w) => { const [r, g, b] = wl2rgb(w); return "#" + h2(r ** 0.8) + h2(g ** 0.8) + h2(b ** 0.8); };
  const SPEC = []; for (let w = 400; w <= 700; w += 15) SPEC.push(w);
  const gp = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2), CMF = SPEC.map((w) => [gp(w, 600, 40) + 0.25 * gp(w, 445, 20), gp(w, 545, 40), gp(w, 450, 26)]);
  const dNow = () => { const s = smp(); if (P.smp === "lat") return +P.d; if (P.smp === "sulf") return st.on ? sulfD(st.t) : 0; return s.d; };
  const sulfD = (t) => 15 + 6.5 * t; // нм, t — с (хурдасгасан, сургалтын)
  // τ — турбидит, см⁻¹; i90 — 90°-ын сарнилт (харьцангуй)
  function opt(lam, d, s) {
    if (s.mol) { const tau = s.mol * (532 / lam) ** 4; return { tau, i90: tau, x: Math.PI * d * NM / lam, Q: 0 }; }
    if (!(d > 0)) return { tau: 0, i90: 0, x: 0, Q: 0 };
    const x = Math.PI * d * NM / lam, K = (s.m * s.m - 1) / (s.m * s.m + 2), QR = (8 / 3) * x ** 4 * K * K, rho = 2 * x * (s.m - 1);
    const QA = rho < 1e-3 ? rho * rho / 2 : 2 - (4 / rho) * Math.sin(rho) + (4 / (rho * rho)) * (1 - Math.cos(rho)), Q = QR * QA / (QR + QA + 1e-30);
    // 90°-ын хувь: Рэлейд ≈ 1, x өсөхөд урагш сарнилт давамгайлж буурна, d ≫ λ-д (тусгал, хугарал) тогтмол 0.1-д ханана — сургалтын загвар
    const amt = s.dp ? +P.drops : 1, tau = 1.5 * s.phi * amt * Q / (d * 1e-7); return { tau, i90: tau * (0.1 + 0.9 / (1 + 0.6 * x * x)), x, Q };
  }
  const meas = (lam, s = smp(), d = dNow()) => { const o = opt(lam, d, s); return { ...o, I: 1e4 * o.i90 * Math.exp(-o.tau / 2) + 0.01, T: 100 * Math.exp(-o.tau) }; };
  function colors() {
    const s = smp(), d = dNow(); let R = 0, G = 0, B = 0, r2 = 0, g2 = 0, b2 = 0, r0 = 0, g0 = 0, b0 = 0;
    SPEC.forEach((w, i) => { const o = meas(w, s, d), [cr, cg, cb] = CMF[i]; R += cr * o.T / 100; G += cg * o.T / 100; B += cb * o.T / 100; r2 += cr * o.I;
      g2 += cg * o.I; b2 += cb * o.I; r0 += cr; g0 += cg; b0 += cb; });
    const tr = [R / r0, G / g0, B / b0], sm = Math.max(r2 / r0, g2 / g0, b2 / b0, 1e-9), sc = [r2 / r0 / sm, g2 / g0 / sm, b2 / b0 / sm];
    return { tr: "#" + tr.map((v) => h2(v ** 0.8)).join(""), sc: "#" + sc.map((v) => h2(v ** 0.8)).join(""), trv: tr, scv: sc, Iw: (r2 / r0 + g2 / g0 + b2 / b0) / 3 };
  }
  const cname = (v) => { const [r, g, b] = v, mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx < 0.08) return "бараг харанхуй";
    if (mx - mn < 0.08) return "цагаан"; if (b >= mx - 1e-6) return g > 0.75 * b ? "цайвар цэнхэр" : "цэнхэр";
    if (r >= mx - 1e-6) return g > 0.8 * r ? "шаргал" : g > 0.45 * r ? "улбар шар" : "улаан"; return "ногоовтор"; };
  // агаар мандал: Рэлейн оптик зузаан τ_R(λ) (далайн түвшин, λ — мкм), агаарын масс (Кастен–Янг), нэг удаагийн сарнилт
  const tauR = (w) => { const l = w / 1000; return 0.008569 * l ** -4 * (1 + 0.0113 * l ** -2 + 0.00013 * l ** -4); };
  const tauA = (w) => 0.05 * (w / 550) ** -1.3; // цэлмэг агаарын аэрозоль — сургалтын утга
  const airM = (h) => 1 / (Math.sin(clamp(h, 0, 90) * Math.PI / 180) + 0.50572 * (clamp(h, 0, 90) + 6.07995) ** -1.6364);
  // нар → агаарын давхарга (ms) → ажиглагч (mv) замаар сарнисан гэрэл: (τ_R/τ)·mv·e^(−τ·mv)·(1 − e^(−τ(ms − mv)))/(ms − mv)
  function skyI(w, ms, mv) {
    const t = tauR(w) + tauA(w), d = ms - mv, f = tauR(w) / t * mv * Math.exp(-t * mv);
    return Math.abs(d) < 1e-6 ? f * t : f * (1 - Math.exp(-t * d)) / d;
  }
  function skyCol(h) {
    const ms = airM(h), sun = [0, 0, 0], zen = [0, 0, 0], hor = [0, 0, 0], n0 = [0, 0, 0];
    SPEC.forEach((w, i) => {
      const c = CMF[i], T = Math.exp(-(tauR(w) + tauA(w)) * ms), Iz = skyI(w, ms, 1), Ih = skyI(w, ms, 12);
      for (let j = 0; j < 3; j++) { sun[j] += c[j] * T; zen[j] += c[j] * Iz; hor[j] += c[j] * Ih; n0[j] += c[j]; }
    });
    const nrm = (v) => { const a = v.map((x, j) => x / n0[j]), m = Math.max(...a, 1e-12); return a.map((x) => x / m); };
    const T4 = Math.exp(-(tauR(450) + tauA(450)) * ms), T6 = Math.exp(-(tauR(650) + tauA(650)) * ms);
    return { ms, sunN: nrm(sun), sunL: sun[1] / n0[1], zen: nrm(zen), hor: nrm(hor), zb: zen[1] / n0[1], T4, T6, r: skyI(450, ms, 1) / skyI(650, ms, 1) };
  }

  /* ---- 3D: оптик вандан ---- */
  const BY = 1.0, CX = -0.5;
  X.add(X.box(13, 3.2, 0.1, "#0f172a", { r: 0.9 }), 0, 0, -1.6); X.add(X.box(11.6, 0.12, 0.55, "#334155", { m: 0.4, r: 0.4 }), 0, 0, 0);
  const las = new T.Group(); las.add(X.rbox(1.1, 0.32, 0.32, 0.06, "#1f2937", { m: 0.4 })); const lp = X.cyl(0.07, 0.07, 0.1, "#94a3b8", { m: 0.8 });
    lp.rotation.z = -Math.PI / 2; lp.position.set(0.6, 0.16, 0); las.add(lp);
  const post = X.cyl(0.06, 0.06, BY - 0.28, "#9ca3af", { m: 0.8 }); post.position.y = -BY + 0.28; las.add(post); X.add(las, -5.3, BY - 0.16, 0);
    X.tag(las, "Гэрлийн эх үүсвэр: лазер / цагаан LED");
  const lamp = X.cyl(0.26, 0.3, 0.55, "#475569", { m: 0.5 }); lamp.rotation.z = -Math.PI / 2; lamp.position.set(-5.1, BY, 0); X.g.add(lamp);
  const bm1 = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }),
    bm2 = bm1.clone(), bm3 = bm1.clone();
  const beam = (x0, x1, r, m) => { const b = X.cyl(r, r, x1 - x0, m, { seg: 10 }); b.rotation.z = -Math.PI / 2; b.position.set(x0, BY, 0); X.g.add(b); return b; };
  const bIn = beam(-4.7, CX - 0.32, 0.03, bm1), bCu = beam(CX - 0.3, CX + 0.3, 0.06, bm2), bOut = beam(CX + 0.32, 5.05, 0.03, bm3);
  const cuv = X.box(0.66, 1.0, 0.66, X.glass()); cuv.renderOrder = 2; X.add(cuv, CX, BY - 0.55, 0); X.tag(cuv, "Кювет 1 см — дээж");
  const lm = new T.MeshStandardMaterial({ color: X.col("#f1f5f9"), transparent: true, opacity: 0.3, roughness: 0.2, emissive: X.col("#000000"), depthWrite: false });
  const liq = X.box(0.6, 0.82, 0.6, lm); liq.renderOrder = 1; X.add(liq, CX, BY - 0.52, 0);
  X.add(X.cyl(0.08, 0.08, BY - 0.55, "#9ca3af", { m: 0.8 }), CX, 0, 0);
  const det = X.cyl(0.12, 0.12, 0.2, "#111827", { m: 0.5 }); det.rotation.x = Math.PI / 2; X.add(det, CX, BY, 1.0); X.tag(det, "Фотодиод — 90°-ын сарнилт");
  X.add(X.cyl(0.05, 0.05, BY, "#9ca3af", { m: 0.8 }), CX, 0, 1.0);
  const mtr = X.device({ w: 2.0, h: 1.1, d: 1.3, label: "Фотометр", screen: { w: 1.6, h: 0.5, y: 0.74, px: 360 } }); X.add(mtr.g, 2.4, 0, 1.75, -0.25);
    X.tag(mtr.g, "Гэрлийн хэмжигч (I₉₀, T%)");
  X.wire([CX, BY, 1.12], [1.5, 0.6, 1.8], "#111827", { sag: 0.7 });
  const scr = X.box(0.08, 1.8, 1.8, "#f8fafc", { r: 0.9 }); X.add(scr, 5.25, BY - 0.9, 0); X.tag(scr, "Дэлгэц — нэвтэрсэн гэрэл");
  const spotM = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, toneMapped: false }), spot = new T.Mesh(new T.CircleGeometry(0.22, 32), spotM);
  spot.rotation.y = -Math.PI / 2; spot.position.set(5.2, BY, 0); X.g.add(spot);
  const halo = X.sphere(0.42, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false,
    toneMapped: false }), { seg: 16 }); X.add(halo, CX, BY, 0);
  [["NaCl", "#0e7490"], ["Крахмал", "#7c5a2b"], ["Латекс", "#475569"], ["Na₂S₂O₃", "#0f766e"], ["HCl", "#b91c1c"]].forEach(([n, c], i) => X.add(X.bottle({ label: n,
    color: c, h: 0.95, r: 0.3 }), -5.0 + i * 0.72, 0, 1.55));
  const lbS = X.label("", [CX, 2.25, 0], { cls: "big" }), lbL = X.label("", [-5.3, 1.7, 0]);
  const skyP = canvasPlane(X, 3.4, 1.9, 512); X.add(skyP.mesh, 3.3, 2.45, -1.5); X.tag(skyP.mesh, "Тэнгэрийн загвар — нарны өндрөөс хамаарах өнгө");
  function drawSky() {
    const c = skyP.ctx, W = skyP.W, H = skyP.H, h = +P.sun, k = skyCol(h), GY = H * 0.8, b = clamp(k.zb / 0.09, 0.1, 1);
    const rgb = (v, f) => `rgb(${v.map((x) => Math.round(255 * clamp(x * f, 0, 1) ** 0.8)).join(",")})`;
    const gr = c.createLinearGradient(0, 0, 0, GY); gr.addColorStop(0, rgb(k.zen, b)); gr.addColorStop(1, rgb(k.hor, Math.min(1, b * 1.2)));
    c.fillStyle = gr; c.fillRect(0, 0, W, GY);
    const sx = W * 0.64, sy = GY - (GY - 34) * h / 90, sf = clamp(0.35 + 4 * k.sunL, 0.35, 1), sg = c.createRadialGradient(sx, sy, 4, sx, sy, 60);
    sg.addColorStop(0, rgb(k.sunN, sf)); sg.addColorStop(0.3, rgb(k.sunN, sf * 0.6)); sg.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = sg; c.beginPath(); c.arc(sx, sy, 60, 0, TAU); c.fill(); c.fillStyle = rgb(k.sunN, sf); c.beginPath(); c.arc(sx, sy, 15, 0, TAU); c.fill();
    c.fillStyle = "#1f2937"; c.fillRect(0, GY, W, H - GY);
    txt(c, `Нар h = ${h}° · агаарын масс m = ${nf(k.ms, 1)}`, 14, GY + 18, { f: F(17, 700), c: "#f8fafc" });
    txt(c, `нар: ${cname(k.sunN)} · тэнгэр: ${cname(k.zen)} · I₄₅₀/I₆₅₀ = ${nf(k.r, 2)}`, 14, GY + 41, { f: F(16, 600), c: "#cbd5e1" });
    txt(c, "Тэнгэрийн загвар (Рэлей)", 14, 20, { f: F(18, 800), c: b > 0.5 ? "#0f172a" : "#e2e8f0" }); skyP.up();
  }

  /* ---- төлөв ---- */
  let seed = 1, nm = 0, st = { on: 0, t: 0 }, sulDone = 0, scans = [], dirty = true, g8 = gate(8), cc = null, mv = false, sAnim = 0, sLam = 532, tScan = null;
  const recs = []; // [smp, src, d, I, T]
  const skyR = []; // [h, m, T450, T650, I450/I650]
  let skyD = true;
  function skyRec() {
    const h = +P.sun, k = skyCol(h); skyR.push([h, +k.ms.toFixed(2), +(100 * k.T4).toFixed(2), +(100 * k.T6).toFixed(2), +k.r.toFixed(3)]);
      if (skyR.length > 20) skyR.shift();
    X.row(["Агаар мандал (Рэлей)", "450 / 650", `h = ${h}°, m = ${nf(k.ms, 1)}`, `T₄₅₀ = ${nf(100 * k.T4, 1)}% · T₆₅₀ = ${nf(100 * k.T6, 1)}%`,
      `нар: ${cname(k.sunN)} · тэнгэр: ${cname(k.zen)} (I₄₅₀/I₆₅₀ = ${nf(k.r, 2)})`]); X.step(5);
  }
  const srcLam = () => (P.src === "white" ? 550 : +P.src);
  function setChart() {
    if (P.smp === "sulf" && st.on) { X.chartCfg({ x: "t, с (хурдасгасан)", y: "T, %", type: "line", logy: false, fit: false, series: [{ n: "T(450 нм)", c: "#2563eb" },
      { n: "T(650 нм)", c: "#dc2626" }], xr: [0, 140], yr: [0, 100], lines: [] }); return; }
    X.chartCfg({ x: "ln λ (нм)", y: "ln I₉₀", type: "both", logy: false, fit: true, series: [{ n: "λ-скан", c: "#7c3aed" }, { n: "λ⁻⁴ (Рэлей)", c: "#94a3b8" }],
      xr: [5.95, 6.53], yr: null, lines: [] });
    const sc = scans[scans.length - 1]; if (sc) { X.plotSet(0, sc.pts); const p0 = sc.pts[0];
      X.plotSet(1, [[p0[0], p0[1]], [6.5, +(p0[1] - 4 * (6.5 - p0[0])).toFixed(3)]]); }
  }
  function record(lam) {
    const s = smp(), d = dNow(), o = meas(lam, s, d), I = o.I * (1 + 0.01 * hg(seed, nm, 1)), Tq = clamp(o.T + 0.2 * hg(seed, nm, 2), 0, 100); nm++;
    recs.push([P.smp, lam, +d.toFixed(1), +I.toPrecision(4), +Tq.toFixed(2)]); if (recs.length > 60) recs.shift(); return { I, T: Tq, d, x: o.x };
  }
  function scan() {
    if (sAnim > 0) return; const pts = [], key = P.smp, d = dNow();
    LAMS.forEach((l) => { const r = record(l); pts.push([+Math.log(l).toFixed(4), +Math.log(r.I).toFixed(4)]); });
    const f = lfit(pts), I4 = Math.exp(pts[1][1]), I6 = Math.exp(pts[3][1]); scans.push({ k: key, d: +d.toFixed(1), a: f ? +f.a.toFixed(3) : 0, r: +(I4 / I6).toFixed(3),
      pts }); if (scans.length > 12) scans.shift();
    X.row([smp().n, "405/450/532/650", +d.toFixed(0), `n = ${f ? nf(f.a, 2) : "—"}`, `I₄₅₀/I₆₅₀ = ${nf(I4 / I6, 2)}`]); sAnim = 2; X.step(2); setChart();
    X.note(`λ-скан: I₉₀ ∝ λ^${f ? nf(f.a, 2) : "—"} (Рэлей: −4)`);
  }
  const regime = (x) => (x < 0.3 ? "Рэлей (d ≪ λ)" : x < 3 ? "шилжилтийн (Ми)" : "Ми / геометр (d ≫ λ)");
  function summary() {
    // аль нэг тохирох скан шалгуурыг хангавал хүрэлцэнэ (эхний таарсныг биш); үгүй бол сүүлийн оролдлогыг харуулна
    const isS = (q) => (q.k === "lat" && q.d <= 40) || q.k === "starch" || q.k === "nacl" || q.k === "sug",
      isB = (q) => q.k === "chalk" || q.k === "milk" || (q.k === "lat" && q.d >= 500), okS = (q) => Math.abs(q.a + 4) <= 0.5, okB = (q) => Math.abs(q.a) <= 1.5;
    const small = scans.find((q) => isS(q) && okS(q)) || scans.filter(isS).pop(), big = scans.find((q) => isB(q) && okB(q)) || scans.filter(isB).pop();
    const sOk = small && okS(small), bOk = big && okB(big), sky = scans.find((q) => Math.abs(q.r / (650 / 450) ** 4 - 1) <= 0.12);
    const tr = recs.filter((r) => r[0] === "nacl" || r[0] === "sug"), co = recs.filter((r) => !["nacl", "sug", "chalk"].includes(r[0])),
      sol = tr.length && co.length && Math.max(...co.map((r) => r[3])) / Math.max(...tr.map((r) => r[3])) > 50;
    const ds = new Set(recs.filter((r) => r[0] === "lat").map((r) => r[2])).size, sul = sulDone || (st.on && sulfD(st.t) >= 300);
    const lowS = skyR.filter((r) => r[0] <= 5 && ["улбар шар", "улаан"].includes(cname(skyCol(r[0]).sunN))),
      atm = skyR.length >= 3 && skyR.some((r) => r[0] >= 40) && lowS.length > 0;
    const g = grade([[!!sOk, 20, small ? `Жижиг бөөм (${esc(SM[small.k].n)}): I ∝ λ^${nf(small.a, 2)} ≈ λ⁻⁴` : "Жижиг бөөмийн (латекс ≤ 40 нм, крахмал, жинхэнэ уусмал) λ-скан алга"],
      [!!bOk, 10, big ? `Том бөөм: n = ${nf(big.a, 2)} (|n| ≤ 1.5) — долгионы уртаас бараг хамаарахгүй (цагаан)` : "Том бөөмийн λ-скан алга"],
      [!!sol, 15, "Жинхэнэ уусмал ба коллоидын I₉₀-ийг харьцуулсан (> 50 дахин)"], [ds >= 3, 10, `Латексын ${ds} хэмжээгээр хэмжсэн (I ∝ d⁶ жижиг d-д)`],
      [!!sul, 15, sul ? "Хүхрийн золь томорч нэвтэрсэн гэрэл улбар шар → улаан болсон" : "«Нар жаргах» туршилтыг гүйцэтгээгүй"],
      [!!sky, 15, sky ? `I₄₅₀/I₆₅₀ = ${nf(sky.r, 2)} ≈ (650/450)⁴ = 4.35 — тэнгэр цэнхэр` : "Тэнгэрийн харьцааг шалгаагүй"],
      [atm, 15, atm ? `Агаар мандал: ${skyR.length} өндөрт — нар ${lowS[0][0]}°-д ${cname(skyCol(lowS[0][0]).sunN)}, m = ${nf(lowS[0][1], 1)}`
        : "Нарны өндрийн цуваа (3+, h ≥ 40° ба h ≤ 5°) дутуу"]]);
    X.step(5);
    X.result(`<b>Тиндалийн эффект — ${g.sc}/100</b><br>${g.html}<br><small>Сарнилт: Рэлей ↔ хэт ойролцоолсон Ми (аномал дифракц), φ — сургалтын утга. ` +
      "Агаар: τ_R(λ) — Хансен–Травис, агаарын масс — Кастен–Янг, аэрозоль τ = 0.05 (сургалтын).</small>");
  }

  const I = {
    title: "Тиндалийн эффект: гэрлийн зам, Рэлейн 1/λ⁴, бөөмийн хэмжээ",
    goal: "Лазер ба цагаан гэрлийг <b>жинхэнэ уусмал, коллоид, суспензээр</b> нэвтрүүлж гэрлийн замыг (Тиндаль) ажиглах; 90°-ын сарнилтыг 4 долгионы уртад хэмжиж " +
      "<b>I ∝ λ⁻ⁿ</b>-ийн илтгэгчийг жижиг (Рэлей, n ≈ 4) ба том (n → 0) бөөмд харьцуулах; хүхрийн золь томрох «нар жаргах» туршилтаар <b>тэнгэр цэнхэр, нар жаргах улаан</b> болдгийг тайлбарлах.",
    kit: ["Лазер 405, 450, 532, 650 нм; цагаан LED гэрэл", "1 см кювет, оптик вандан, дэлгэц", "Фотодиод (90°) ба нэвтрэлтийн хэмжигч",
      "NaCl, сахароз, крахмал, полистирол латекс (20–1000 нм), сүү, CaCO₃",
      "Na₂S₂O₃ 0.05 М, HCl 1 М (хүхрийн золь)"],
    theory: "<p><b>Тиндалийн эффект:</b> коллоидын бөөм (1–1000 нм) гэрлийг сарниулж хажуугаас гэрлийн зам (конус) харагдана; жинхэнэ уусмалд молекулын сарнилт маш сул.</p>" +
      "<p><b>Рэлей</b> (d ≪ λ, x = πdn/λ &lt; 0.3): I ∝ N·d⁶/λ⁴ — хөх гэрэл улаанаас (650/450)⁴ ≈ 4.4 дахин их сарнина. Тиймээс өдөр <b>тэнгэр цэнхэр</b> (сарнисан гэрэл), " +
      "нар жаргахад урт замаар ирэх гэрлийн хөх хэсэг сарнижаад <b>улаан</b> үлдэнэ. <b>Ми</b> (d ≈ λ) ба геометр (d ≫ λ) мужид сарнилтын үр ашиг Q → 2, λ-ээс бараг хамаарахгүй — " +
      "үүл, сүү, суспенз <b>цагаан</b>. Нэвтрэлт T = e<sup>−τl</sup>, турбидит τ = 1.5φQ/d.</p>" +
      "<p>lg I–lg λ-ийн налуу n (Ангстрёмын илтгэгч) нь бөөмийн хэмжээг үнэлэх арга. Хүхрийн золь: S₂O₃²⁻ + 2H⁺ → S↓ + SO₂ + H₂O — бөөм томрох тусам нэвтэрсэн гэрэл шар → улбар шар → улаан. " +
      "Энд Q-г Рэлей ба аномал дифракцын ойролцоолоор нийлүүлсэн «сургалтын загвар».</p>" +
      "<p><b>Агаар мандал:</b> далайн түвшинд Рэлейн оптик зузаан τ<sub>R</sub>(450 нм) ≈ 0.22, τ<sub>R</sub>(650 нм) ≈ 0.05. Нар тэнгэрийн хаяанд ойртоход " +
      "агаарын масс m ≈ 1/sin h (хаяанд ≈ 38) өсөж, шууд гэрэл T = e<sup>−τm</sup> — хөх хэсэг нь бараг бүрэн сарниж нар улбар шар, улаан харагдана.</p>",
    safety: "<b>Лазерын туяаг нүд рүү хэзээ ч чиглүүлэхгүй</b>, тусгалаас болгоомжил; 2-р ангиас дээш лазерт хамгаалах шил. HCl ба Na₂S₂O₃-ын урвалд SO₂ ялгарна — " +
      "татах шүүгээнд хийнэ. Кюветийг ирмэгээр нь барьж, гадаргууг арчина.",
    steps: ["Жинхэнэ уусмал ба коллоидоор лазер нэвтрүүлж гэрлийн замыг харьцуул", "I₉₀ ба T%-ийг бүртгэ (латексыг 3+ хэмжээгээр)",
      "λ-скан: 4 долгионы уртад I₉₀ → lg I–lg λ-ийн налуу",
      "Том бөөм (сүү, шохой) ба жижиг бөөмийн налууг харьцуул", "Хүхрийн золь + цагаан гэрэл: нэвтэрсэн ба сарнисан гэрлийн өнгө",
      "Нарны өндрийг (90° → 0°) өөрчилж нар ба тэнгэрийн өнгийг бүртгээд дүгнэ"],
    params: [
      { k: "smp", n: "Дээж", opts: keys.map((k) => [k, SM[k].n]), v: "starch" },
      { k: "src", n: "Гэрэл", opts: [["405", "Лазер 405 нм (ягаан)"], ["450", "Лазер 450 нм (хөх)"], ["532", "Лазер 532 нм (ногоон)"], ["650", "Лазер 650 нм (улаан)"],
        ["white", "Цагаан LED"]], v: "532" },
      { k: "d", n: "Латексын бөөмийн диаметр", u: "нм", min: 20, max: 1000, step: 10, v: 60 },
      { k: "drops", n: "Дусал (сүү, латекс)", min: 1, max: 10, step: 1, v: 3 },
      { k: "air", n: "Агаарт утаа (замыг харах)", bool: true, v: false },
      { k: "sun", n: "Нарны өндөр (тэнгэрийн загвар)", u: "°", min: 0, max: 90, step: 1, v: 45 },
    ],
    actions: [{ k: "rec", n: "I₉₀, T%-ийг бүртгэх", icon: "rec", pri: true }, { k: "scan", n: "λ-скан (4 лазер)", icon: "zap" }, { k: "mix",
      n: "Na₂S₂O₃ + HCl холих", icon: "drop" },
      { k: "sky", n: "Нар ба тэнгэрийн өнгө бүртгэх", icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "ln λ", y: "ln I₉₀", type: "both", fit: true, series: [{ n: "λ-скан" }, { n: "λ⁻⁴" }] },
    cols: ["Дээж", "λ, нм", "d, нм", "I₉₀ / n", "T, % / харьцаа"],
    view: { pos: [0, 5.6, 12.8], target: [0, 1.0, 0] },
    reset() { seed = newSeed(); nm = 0; st = { on: 0, t: 0 }; sulDone = 0; scans = []; recs.length = 0; skyR.length = 0; sAnim = 0; X.clearRows(); X.result(null);
      setChart(); dirty = skyD = true; },
    onParam(k) { if (k === "sun") skyD = true; if (k === "smp") { if (P.smp !== "sulf") st = { on: 0, t: 0 }; setChart(); X.step(0);
      } if (k === "d" && P.smp === "lat") X.step(1); dirty = true; },
    onAction(k) {
      if (k === "rec") { const l = P.src === "white" ? 532 : srcLam(), r = record(l); X.row([smp().n, P.src === "white" ? "цагаан (532 шүүлтүүр)" : l, +r.d.toFixed(0),
        +r.I.toPrecision(4), +r.T.toFixed(2)]); X.step(1); }
      else if (k === "scan") scan();
      else if (k === "mix") { if (P.smp !== "sulf") X.setParam("smp", "sulf"); st = { on: 1, t: 0 }; X.plotClear(); setChart(); X.step(4);
        X.note("Урвал эхэллээ — хүхрийн бөөм томорно; цагаан гэрлээр дэлгэцийн өнгийг ажигла"); }
      else if (k === "sky") skyRec();
      else if (k === "chk") summary();
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); mv = false;
      if (st.on && st.t < 140) { st.t = Math.min(140, st.t + dt); dirty = true; mv = true; if (sulfD(st.t) >= 300) sulDone = 1; // дээж солиход ч алдагдахгүй
        if (P.smp === "sulf" && Math.floor(st.t * 2) !== Math.floor((st.t - dt) * 2)) { X.plot(0, +st.t.toFixed(1), +meas(450).T.toFixed(2));
        X.plot(1, +st.t.toFixed(1), +meas(650).T.toFixed(2)); } }
      if (sAnim > 0) { sAnim = Math.max(0, sAnim - dt); sLam = LAMS[Math.min(3, Math.floor((2 - sAnim) / 0.5))]; dirty = true; mv = true; }
      if (dirty && g8(dt)) {
        if (skyD) { skyD = false; drawSky(); }
        dirty = false; const s = smp(), white = P.src === "white" && sAnim <= 0, lam = sAnim > 0 ? sLam : srcLam(), o = meas(lam); cc = colors();
        const bc = white ? "#ffffff" : wlHex(lam), sc = white ? cc.sc : bc, ii = white ? cc.Iw : o.I, a = clamp(Math.log10(Math.max(ii, 0.01)) / 3 + 0.05, 0, 1);
        bm1.color.copy(X.col(bc)); bm1.opacity = P.air ? 0.55 : 0.07; bm2.color.copy(X.col(sc)); bm2.opacity = clamp(a * 1.1, 0.02, 0.95);
        const tt = white ? (cc.trv[0] + cc.trv[1] + cc.trv[2]) / 3 : o.T / 100; bm3.color.copy(X.col(white ? cc.tr : bc));
          bm3.opacity = (P.air ? 0.55 : 0.07) * clamp(tt, 0, 1);
        spotM.color.copy(X.col(white ? cc.tr : bc)); spotM.opacity = clamp(0.1 + tt, 0, 1); spot.scale.setScalar(0.6 + 0.6 * clamp(tt, 0, 1));
        halo.material.color.copy(X.col(sc)); halo.material.opacity = clamp((a - 0.45) * 0.5, 0, 0.35);
        const base = s.mol ? s.c : mix(s.c, "#ffffff", clamp(o.tau, 0, 1));
          lm.color.copy(X.col(P.smp === "sulf" && st.on ? mix("#fefce8", "#fef3c7", clamp(o.tau / 3, 0, 1)) : base));
        lm.opacity = clamp(s.op + 0.25 * clamp(o.tau, 0, 2), 0.15, 0.85); lm.emissive.copy(X.col(sc)); lm.emissiveIntensity = clamp(a * 0.35, 0, 0.5);
        lamp.visible = white; las.visible = !white;
          lbS.set(white ? `сарнисан: ${cname(cc.scv)} · нэвтэрсэн: ${cname(cc.trv)}` : `I₉₀ = ${sci(o.I, 2)} · T = ${nf(o.T, 1)}%`);
        lbL.set(white ? "цагаан LED" : `${lam} нм`); mtr.scr.set([`I90 ${sci(white ? cc.Iw : o.I, 2)}`, `T ${nf(white ? 100 * tt : o.T, 1)} %`]);
      }
    },
    read() {
      const s = smp(), lam = srcLam(), d = dNow(), o = meas(lam === 550 ? 532 : lam), c = cc || colors(), r46 = meas(450).I / meas(650).I;
      return [["Дээж", s.n], ["d", d > 0 ? nf(d, d < 10 ? 1 : 0) : "—", d > 0 ? "нм" : ""], ["x = πdn/λ", nf(o.x, 3)],
        ["Муж", s.mol ? "молекулын сарнилт" : d > 0 ? regime(o.x) : "—"],
        ["I₉₀ (харьц.)", sci(o.I, 3)], ["T", nf(o.T, 1), "%"], ["I₄₅₀ / I₆₅₀", nf(r46, 2)], ["Цагаан гэрэл: сарнисан / нэвтэрсэн", `${cname(c.scv)} / ${cname(c.trv)}`],
        ["Хүхрийн урвал", st.on ? `${nf(st.t, 0)} с` : "—"], ["Нар h = " + P.sun + "°: нар / тэнгэр", `${cname(skyCol(+P.sun).sunN)} / ${cname(skyCol(+P.sun).zen)}`]];
    },
    busy: () => mv,
    snap: () => ({ sd: seed, nm, st: [st.on, +st.t.toFixed(3)], sul: sulDone, sc: scans.map((q) => [q.k, q.d, q.a, q.r, q.pts]), rc: recs.slice(-60), sk: skyR.slice() }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = num(s.sd, 1, 4294967295, 1) >>> 0; nm = num(s.nm, 0, 1e6, 0) | 0;
      const q = arr(s.st, 2); st = { on: q[0] ? 1 : 0, t: num(q[1], 0, 140, 0) }; sulDone = s.sul || (st.on && sulfD(st.t) >= 300) ? 1 : 0;
      scans = arr(s.sc, 12).filter(Array.isArray).map((r) => ({ k: oneOf(r[0], keys, "starch"), d: num(r[1], 0, 1e4, 0), a: num(r[2], -10, 10, 0),
        r: num(r[3], 0, 1e3, 0),
        pts: arr(r[4], 4).filter(Array.isArray).map((p) => [num(p[0], 0, 10, 6), num(p[1], -50, 50, 0)]) })).filter((q) => q.pts.length === 4);
      recs.length = 0; arr(s.rc, 60).filter(Array.isArray).forEach((r) => recs.push([oneOf(r[0], keys, "starch"), num(r[1], 300, 800, 532), num(r[2], 0, 1e4, 0),
        num(r[3], 0, 1e9, 0), num(r[4], 0, 100, 0)]));
      skyR.length = 0; arr(s.sk, 20).filter(Array.isArray).forEach((r) => skyR.push([num(r[0], 0, 90, 45), num(r[1], 1, 40, 1), num(r[2], 0, 100, 0), num(r[3], 0, 100,
        0), num(r[4], 0, 100, 1)]));
      sAnim = 0; setChart(); dirty = skyD = true;
    },
    dispose() { bm1.dispose(); bm2.dispose(); bm3.dispose(); },
  };
  return I;
};

/* ======================= diff — диффуз: KMnO₄ гельд ба усанд (Фик), NH₃ + HCl хоолойд (Грэм), броуны хөдөлгөөн (MSD) ======================= */
M.diff = (X) => {
  const P = X.p, D25 = 1.63e-9, GELF = 0.92, EC = 1.3859; // MnO₄⁻ D (λ° = 61.3 См·см²/моль-оос), агар 1.5%-ийн хүчин зүйл (сургалтын), erfc⁻¹(0.05)
  const PAIR = { hcl: { a: "NH₃", ma: 17.03, b: "HCl", mb: 36.46, p: "NH₄Cl" }, hbr: { a: "NH₃", ma: 17.03, b: "HBr", mb: 80.91, p: "NH₄Br" },
    mea: { a: "CH₃NH₂", ma: 31.06, b: "HCl", mb: 36.46, p: "CH₃NH₃Cl" } };
  const part = () => oneOf(P.part, ["gel", "gas", "brown"], "gel"), pr = () => PAIR[P.pair] || PAIR.hcl;
  const Dw = (tc) => D25 * ((tc + 273.15) / 298.15) * (etaW(25) / etaW(tc)); // Стокс–Эйнштейн
  const mmh = (D) => D * 1e6 * 3600; // м²/с → мм²/ц
  const Dsph = (tc, dum) => KB * (tc + 273.15) / (3 * Math.PI * etaW(tc) * dum * 1e-6) * 1e12; // мкм²/с

  /* ---- 3D: гель (1-р) ---- */
  const gG = new T.Group(); X.g.add(gG);
  const GX = -4.6, GH = 2.0, GR = 0.2; // 2:1 масштаб — 100 мм гель = 2 дм
  const tube = X.lathe([[0, 0], [GR + 0.03, 0.03], [GR + 0.03, GH + 0.9], [GR + 0.06, GH + 0.93]], X.glass(), { seg: 28 }); tube.renderOrder = 2;
    tube.position.set(GX, 0.3, 0.3); gG.add(tube);
  const gc = document.createElement("canvas"); gc.width = 8; gc.height = 256; const gx = gc.getContext("2d"), gtex = new T.CanvasTexture(gc);
    gtex.encoding = T.sRGBEncoding;
  const gel = new T.Mesh(new T.CylinderGeometry(GR, GR, GH, 24, 1, false), new T.MeshStandardMaterial({ map: gtex, transparent: true, opacity: 0.92, roughness: 0.3 }));
  gel.position.set(GX, 0.33 + GH / 2, 0.3); gG.add(gel); X.tag(gel, "Агар гель 1.5% (масштаб 2:1)");
  const topL = X.cyl(GR, GR, 0.5, own(X, "#86198f", { op: 0.88 }), { seg: 24 }); topL.position.set(GX, 0.33 + GH, 0.3); gG.add(topL); X.tag(topL, "KMnO₄ 0.01 М уусмал");
  const tst = new T.Group(); tst.add(X.rbox(0.8, 0.1, 0.8, 0.04, "#334155")); X.add(tst, GX, 0, 0.3); gG.add(tst);
  const rul = canvasPlane(X, 0.55, GH + 0.2, 128); rul.mesh.position.set(GX + 0.52, 0.33 + GH / 2, 0.32); gG.add(rul.mesh);
    X.tag(rul.mesh, "Шугам, мм (гелийн гадаргаас доош)");
  const prof = canvasPlane(X, 2.6, 1.7, 512); prof.mesh.position.set(-1.9, 1.75, -0.6); gG.add(prof.mesh); X.tag(prof.mesh, "Фикийн профиль c/c₀ — x");
  const bw = X.vessel("beaker", { r: 0.95, h: 1.6, color: "#dbeafe", op: 0.28, level: 0.8 }); bw.g.position.set(1.9, 0, 0.5); gG.add(bw.g);
    X.tag(bw.g, "Ус + KMnO₄ талст (конвекцтой)");
  const xtal = X.box(0.1, 0.07, 0.08, "#3b0764", { r: 0.3, m: 0.3 }); xtal.position.set(1.9, 0.05, 0.5); gG.add(xtal);
  const plume = X.sphere(1, own(X, "#a21caf", { op: 0.5 }), { seg: 20 }); plume.position.set(1.9, 0.05, 0.5); gG.add(plume);
  const NFg = 7, fing = imesh(X, new T.ConeGeometry(1, 1, 8), own(X, "#c026d3", { op: 0.35 }), NFg, gG);
  // хий (2-р)
  const gA = new T.Group(); X.g.add(gA);
  const LX = -5, LL = 10, TY = 1.35, TZ = 0.4; // 100 см хоолой = 10 дм
  const gt = X.cyl(0.16, 0.16, LL, X.glass(), { seg: 20, open: true }); gt.rotation.z = -Math.PI / 2; gt.position.set(LX, TY, TZ); gt.renderOrder = 2; gA.add(gt);
    X.tag(gt, "Шилэн хоолой 100 см");
  const plugA = X.cyl(0.14, 0.14, 0.3, "#f8fafc", { r: 0.95 }), plugB = plugA.clone(); plugA.rotation.z = plugB.rotation.z = -Math.PI / 2;
    plugA.position.set(LX - 0.05, TY, TZ); plugB.position.set(LX + LL - 0.25, TY, TZ); gA.add(plugA, plugB);
  [LX + 0.8, LX + LL - 0.8].forEach((x) => { const s = X.cyl(0.05, 0.05, TY, "#9ca3af", { m: 0.8 }); s.position.set(x, 0, TZ); gA.add(s); const b = X.rbox(0.6, 0.08,
    0.6, 0.03, "#334155"); b.position.set(x, 0, TZ); gA.add(b); });
  const gr = canvasPlane(X, LL, 0.42, 1024); gr.mesh.rotation.x = -0.5; gr.mesh.position.set(0, TY - 0.42, TZ + 0.3); gA.add(gr.mesh); X.tag(gr.mesh, "Шугам, см");
  const NGP = isLow() ? 30 : 50, gpA = imesh(X, new T.SphereGeometry(1, 8, 6), own(X, "#60a5fa", { op: 0.75 }), NGP, gA), gpB = imesh(X, new T.SphereGeometry(1, 8, 6),
    own(X, "#facc15", { op: 0.75 }), NGP, gA);
  const ring = X.cyl(0.15, 0.15, 1, own(X, "#ffffff", { op: 0.9, r: 0.9 }), { seg: 20 }); ring.rotation.z = -Math.PI / 2; ring.visible = false; gA.add(ring);
    X.tag(ring, "Цагаан цагираг — давс (NH₄Cl г.м.)");
  const bA = X.bottle({ label: "", h: 1.0, r: 0.32, color: "#1d4ed8" }), bB = X.bottle({ label: "", h: 1.0, r: 0.32, color: "#b91c1c" });
    bA.position.set(LX + 0.2, 0, -1.4); bB.position.set(LX + LL - 0.2, 0, -1.4); gA.add(bA, bB);
  const lbA = X.label("", [LX + 0.2, 1.6, -1.4]), lbB = X.label("", [LX + LL - 0.2, 1.6, -1.4]), lbG = X.label("", [0, 2.4, TZ], { cls: "big" });
  // броун (3-р)
  const gB = new T.Group(); X.g.add(gB);
  const SW = 6.4, SD = 3.4, SY = 0.6, UM = 5; // 1 дм = 5 мкм
  const slide = X.box(SW + 0.4, 0.06, SD + 0.4, X.glass()); slide.position.y = SY - 0.06; slide.renderOrder = 2; gB.add(slide);
    X.tag(slide, "Шилэн хавтан — усан дахь 1 мкм бөмбөлөг (×20 000)");
  gB.add(X.box(SW + 0.6, SY - 0.06, SD + 0.6, "#1e293b", { r: 0.6 }));
  const NBp = isLow() ? 60 : 110, bp = imesh(X, new T.SphereGeometry(1, 12, 8), own(X, "#e2e8f0", { r: 0.35 }), NBp, gB), BPs = Array.from({ length: NBp },
    (_, i) => [hr(5, i, 1) * SW - SW / 2, hr(5, i, 2) * SD - SD / 2]);
  const trk = X.sphere(1, "#f97316", { seg: 14 }); gB.add(trk);
  const NTR = 400, trPos = new Float32Array(NTR * 3), trGeo = new T.BufferGeometry(); trGeo.setAttribute("position", new T.BufferAttribute(trPos, 3));
    trGeo.setDrawRange(0, 0);
  const trail = new T.Line(trGeo, new T.LineBasicMaterial({ color: X.col("#f97316") })); gB.add(trail);
  const sbar = X.box(1.0, 0.02, 0.06, "#f8fafc"); sbar.position.set(SW / 2 - 0.7, SY + 0.02, SD / 2 + 0.05); gB.add(sbar);
    const lbSb = X.label("5 мкм", [SW / 2 - 0.7, SY + 0.25, SD / 2 + 0.05]);
  const lbBr = X.label("", [0, 2.4, 0], { cls: "big" });
  X.tag(trk, "Мөрдөж буй бөөм");

  /* ---- төлөв ---- */
  let seed = 1, vr = rng(31), g8 = gate(8), g2 = gate(2), lastPart = "", mv = false, trN = 0, tx = 0, tz = 0, tt3 = 0;
  const G = { t: 0, T: 25, m: [], runs: [], jump: 0 }, A = { on: 0, t: 0, done: 0, tr: -1, rec: [] }, B = { m: [] };
  const Dgel = () => Dw(G.T) * GELF, xf = (t, D = Dgel()) => (t > 0 ? 2 * Math.sqrt(mmh(D) * t) * EC : 0);
  const vk = () => 3.2 * Math.pow((+P.T + 273.15) / 293.15, 0.875); // см/√с (хурдасгасан, сургалтын)
  const front = (M, t) => vk() * Math.sqrt(29 / M) * Math.sqrt(t);
  const meet = () => { const q = pr(), a = vk() * Math.sqrt(29 / q.ma), b = vk() * Math.sqrt(29 / q.mb), tm = (100 / (a + b)) ** 2;
    return { tm, xa: a * Math.sqrt(tm), xb: b * Math.sqrt(tm) }; };
  function setChart() {
    const p = part();
    if (p === "gel") { X.chartCfg({ x: "√t, √ц", y: "Фронт x, мм", type: "scatter", logy: false, fit: true, series: [{ n: "Гель (хэмжсэн)", c: "#a21caf" }],
      xr: [0, 8.6], yr: [0, 70], lines: [] }); X.plotSet(0, G.m.map((q) => [q[1], q[2]])); }
    else if (p === "gas") { X.chartCfg({ x: "√(M_хүчил / M_суурь)", y: "d_суурь / d_хүчил", type: "both", logy: false, fit: false, series: [{ n: "Хэмжсэн",
      c: "#e11d48" }, { n: "Грэм (y = x)", c: "#94a3b8" }],
      xr: [1, 2.4], yr: [0.8, 2.6], lines: [] }); X.plotSet(0, A.rec.map((r) => [r[4], r[3]])); X.plotSet(1, [[1, 1], [2.4, 2.4]]); }
    else { X.chartCfg({ x: "τ, с", y: "MSD, мкм²", type: "both", logy: false, fit: false, series: [{ n: "Хэмжсэн (хамгийн сүүлийн)", c: "#f97316" }, { n: "4Dτ (онол)",
      c: "#64748b" }], xr: [0, 10], yr: null, lines: [] });
      const m = B.m[B.m.length - 1]; if (m) { X.plotSet(0, m.pts); X.plotSet(1, [[0, 0], [10, +(40 * m.Dt).toFixed(3)]]); } }
  }
  const ACT = { gel: [["Фронтыг хэмжих", "rec"], ["+2 цаг алгасах", "plus"], ["Шинээр эхлүүлэх", "reset"]], gas: [["Хөвөнг норгож бөглөх", "drop"], ["Цагирагийг хэмжих",
    "rec"], ["Хоолойг цэвэрлэх", "x"]],
    brown: [["MSD хэмжих (30 с бичлэг)", "rec"], ["Мөрийг арилгах", "x"], ["Шинэ дээж", "reset"]] };
  function partUI() { const p = part(); ACT[p].forEach(([n], i) => X.act("a" + (i + 1), { n })); gG.visible = p === "gel"; gA.visible = p === "gas";
    gB.visible = p === "brown";
    lbA.show(p === "gas"); lbB.show(p === "gas"); lbG.show(p === "gas"); lbBr.show(p === "brown"); lbSb.show(p === "brown"); setChart(); lastPart = p; }

  function gelAct(i) {
    if (i === 1) { if (G.t < 0.25) { X.note("Хэтэрхий эрт — хэдэн цаг хүлээ", true); return; }
      const x = Math.max(0, xf(G.t) + 0.4 * hg(seed, G.m.length + 100 * G.runs.length, 1)); G.m.push([+G.t.toFixed(3), +Math.sqrt(G.t).toFixed(4), +x.toFixed(2)]);
        if (G.m.length > 30) G.m.shift();
      X.row(["Гель", `${nf(G.T, 0)} °C`, `t = ${nf(G.t, 2)} ц`, `√t = ${nf(Math.sqrt(G.t), 3)}`, `x = ${nf(x, 1)} мм`, ""]); X.step(0); setChart(); return; }
    if (i === 2) { G.jump += 2; X.note("2 цаг алгаслаа (гель хөдөлгөөнгүй байрласан)"); return; }
    const f = fitD(); if (f) G.runs.push([+G.T.toFixed(1), f.D]); if (G.runs.length > 8) G.runs.shift();
    G.t = 0; G.m = []; G.T = +P.T; G.jump = 0; setChart();
      X.note(f ? `Өмнөх туршилт хадгалагдлаа: D = ${sci(f.D, 2)} м²/с (${nf(G.runs[G.runs.length - 1][0], 0)} °C)` : "Шинэ гель, шинэ температур");
  }
  function fitD() { if (G.m.length < 3) return null; let sxy = 0, sxx = 0; for (const q of G.m) { sxy += q[1] * q[2]; sxx += q[1] * q[1];
    } const k = sxy / Math.max(1e-9, sxx); // x = k√t (тэгийг дайрсан)
    return { k, D: (k / (2 * EC)) ** 2 / (1e6 * 3600) }; }
  function gasAct(i) {
    if (i === 1) { A.on = 1; A.t = 0; A.done = 0; A.tr = -1; X.step(2); X.note(`Хоёр үзүүрт ${pr().a} ба ${pr().b}-ийн хөвөн — хоолойг битүүллээ`); return; }
    if (i === 2) { if (A.tr < 0) { X.note("Цагираг хараахан үүсээгүй", true); return; } const q = pr(), m = meet(), e = 0.4 * hg(seed, A.rec.length,
      2) + 0.3 * hg(seed, A.rec.length, 3); // цагирагийн өргөн ба уншилт: σ ≈ 0.5 см
      const da = clamp(m.xa + e, 0, 100), db = 100 - da, r = da / db, g = Math.sqrt(q.mb / q.ma); A.rec.push([P.pair, +da.toFixed(1), +db.toFixed(1), +r.toFixed(3),
        +g.toFixed(3), +A.tr.toFixed(1)]); if (A.rec.length > 12) A.rec.shift();
      X.row([`${q.a} + ${q.b}`, `${nf(+P.T, 0)} °C`, `d(${q.a}) = ${nf(da, 1)} см`, `d(${q.b}) = ${nf(db, 1)} см`, `харьцаа ${nf(r, 3)}`, `√(M) харьцаа ${nf(g, 3)}`]);
        X.step(3); setChart(); return; }
    A.on = 0; A.t = 0; A.tr = -1; A.done = 0;
  }
  function brAct(i) {
    if (i === 1) { const d = +P.d, Tc = +P.T, D = Dsph(Tc, d), r = rng((seed ^ Math.imul(B.m.length + 1, 0x2545F491)) >>> 0), Np = 40, Ns = 60, dt = 0.5,
      s = Math.sqrt(2 * D * dt);
      const tr = Array.from({ length: Np }, () => { const a = [[0, 0]]; for (let k = 1; k <= Ns; k++) a.push([a[k - 1][0] + s * r.g(),
        a[k - 1][1] + s * r.g()]); return a; }), pts = [];
      for (let lag = 1; lag <= 20; lag++) { let sm = 0, n = 0;
        for (const a of tr) for (let k = 0; k + lag <= Ns; k++) { sm += (a[k + lag][0] - a[k][0]) ** 2 + (a[k + lag][1] - a[k][1]) ** 2; n++;
        } pts.push([+(lag * dt).toFixed(2), +(sm / n).toFixed(4)]); }
      let sxy = 0, sxx = 0; pts.slice(0, 10).forEach(([x, y]) => { sxy += x * y; sxx += x * x; });
        const Dm = sxy / sxx / 4, kb = 3 * Math.PI * etaW(Tc) * d * 1e-6 * Dm * 1e-12 / (Tc + 273.15);
      B.m.push({ T: Tc, d, Dm: +Dm.toPrecision(4), Dt: +D.toPrecision(4), kb, pts }); if (B.m.length > 8) B.m.shift();
      X.row(["Броун", `${nf(Tc, 0)} °C, d = ${nf(d, 1)} мкм`, `η = ${nf(etaW(Tc) * 1e3, 3)} мПа·с`, `D = ${nf(Dm, 3)} мкм²/с`, `онол ${nf(D, 3)}`,
        `k_B ≈ ${sci(kb, 2)} Ж/К`]); X.step(4); setChart(); return; }
    if (i === 2) { trN = 0; trGeo.setDrawRange(0, 0); return; }
    trN = 0; trGeo.setDrawRange(0, 0); tx = 0; tz = 0;
  }
  function summary() {
    const f = fitD(), Dt = Dgel(), span = G.m.length ? G.m[G.m.length - 1][0] - G.m[0][0] : 0, runs = G.runs.concat(f ? [[G.T, f.D]] : []);
    const tl = runs.slice().sort((a, b) => a[0] - b[0]), tOk = tl.length >= 2 && tl[tl.length - 1][0] - tl[0][0] >= 15 && tl[tl.length - 1][1] > tl[0][1];
    // хос бүрийн дундаж (давтсан хэмжилт нэг алдаатай уншилтыг сулруулна); √(M) харьцааг snap-аас биш PAIR-аас
    const pairs = new Set(A.rec.map((r) => r[0])), avg = (a, i) => a.reduce((t, r) => t + r[i], 0) / a.length, byP = [...pairs].map((k) => {
      const a = A.rec.filter((r) => r[0] === k); return { da: avg(a, 1), db: avg(a, 2), r: avg(a, 3), g: Math.sqrt(PAIR[k].mb / PAIR[k].ma) }; });
    const gOk = byP.length > 0 && byP.every((b) => Math.abs(b.r / b.g - 1) <= 0.08), lOk = byP.length > 0 && byP.every((b) => b.da > b.db);
    const bl = B.m[B.m.length - 1], bOk = !!bl && Math.abs(bl.Dm / bl.Dt - 1) <= 0.15, kOk = !!bl && Math.abs(bl.kb / KB - 1) <= 0.2,
      bt = B.m.slice().sort((a, b) => a.T - b.T);
    const btOk = bt.length >= 2 && bt[bt.length - 1].T > bt[0].T + 10 && bt[bt.length - 1].Dm / bt[bt.length - 1].d > bt[0].Dm / bt[0].d;
    const g = grade([[G.m.length >= 4 && span >= 6, 10, `Гелийн фронт: ${G.m.length} хэмжилт, ${nf(span, 1)} ц хугацаанд`],
      [!!f && Math.abs(f.D / Dt - 1) <= 0.15, 15, f ? `D(MnO₄⁻, гель) = ${sci(f.D, 2)} м²/с (онол ${sci(Dt, 2)} м²/с)` : "x–√t тааруулга алга"],
      [tOk, 10, tOk ? "Өндөр температурт D их (Стокс–Эйнштейн)" : "2 өөр температурт (≥ 15 °C зөрүү) гель туршаагүй"],
      [pairs.size >= 2, 10, `Хийн ${pairs.size} хос туршсан`], [gOk, 15, A.rec.length ? "Цагирагийн харьцаа (хос бүрийн дундаж) Грэмийн √(M₂/M₁)-тэй ±8% дотор" : "Цагираг хэмжээгүй"],
      [lOk, 5, "Хөнгөн хий (суурь) илүү хол явсан — цагираг хүчлийн үзүүрт ойр"],
      [B.m.length >= 2, 10, `Броуны MSD ${B.m.length} нөхцөлд`], [bOk, 10, bl ? `D = ${nf(bl.Dm, 3)} мкм²/с (онол ${nf(bl.Dt, 3)})` : "MSD хэмжээгүй"],
      [kOk, 10, bl ? `k_B ≈ ${sci(bl.kb, 2)} Ж/К → N_A ≈ ${sci(RG / bl.kb, 2)} (лавлах 1.381·10⁻²³)` : "k_B үнэлээгүй"], [btOk, 5, "Температур өсөхөд броуны D өснө"]]);
    X.step(5);
    X.result(`<b>Диффузийн үзэгдэл — ${g.sc}/100</b><br>${g.html}<br><small>MnO₄⁻-ийн D₂₅ = 1.63·10⁻⁹ м²/с (хязгаарын ион дамжуулалтаас); ` +
      "гелийн хүчин зүйл 0.92 ба хийн хурдасгасан хугацаа — сургалтын.</small>");
  }

  function drawGel() {
    const D = Dgel(), L = 100; gx.clearRect(0, 0, 8, 256);
    // канвасын дээд мөр (v = 1) = гелийн гадаргуу (x = 0)
    for (let r = 0; r < 256; r++) { const x = r / 255 * L, c = G.t > 0 ? erfc(x / (2 * Math.sqrt(mmh(D) * G.t))) : 0;
      gx.fillStyle = mix("#fef9c3", "#86198f", Math.pow(clamp(c, 0, 1), 0.45)); gx.fillRect(0, r, 8, 1); }
    gtex.needsUpdate = true;
    const c = rul.ctx, W = rul.W, H = rul.H; c.clearRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,0.92)"; c.fillRect(0, 0, W, H);
    const yy = (mm) => (0.1 / (GH + 0.2) + mm / 100 * GH / (GH + 0.2)) * H;
    for (let mm = 0; mm <= 100; mm += 2) { const y = yy(mm), big = mm % 10 === 0; c.strokeStyle = "#334155"; c.lineWidth = big ? 3 : 1.4; c.beginPath(); c.moveTo(0, y);
      c.lineTo(big ? 50 : 26, y); c.stroke(); if (big) txt(c, String(mm), 56, y, { f: F(26, 800), c: "#0f172a" }); }
    const xfm = xf(G.t); if (xfm > 0) { c.fillStyle = "#e11d48"; c.beginPath(); c.moveTo(0, yy(xfm) - 9); c.lineTo(16, yy(xfm)); c.lineTo(0, yy(xfm) + 9); c.fill(); }
    rul.up();
    const p = prof.ctx, PW = prof.W, PH = prof.H; p.fillStyle = "#ffffff"; p.fillRect(0, 0, PW, PH);
      txt(p, "c/c₀ — x (Фикийн 2-р хууль, erfc)", 16, 24, { f: F(22, 800) });
    const X0 = 60, Y0 = PH - 50, XW = PW - 90, YH = PH - 100; p.strokeStyle = "#94a3b8"; p.lineWidth = 2; p.strokeRect(X0, Y0 - YH, XW, YH);
    for (let k = 0; k <= 5; k++) txt(p, String(k * 20), X0 + XW * k / 5, Y0 + 18, { f: F(16, 700), c: "#475569", a: "center" });
      txt(p, "x, мм", X0 + XW, Y0 + 38, { f: F(16, 700), c: "#475569", a: "right" });
    [0, 0.5, 1].forEach((v) => txt(p, String(v), X0 - 8, Y0 - YH * v, { f: F(16, 700), c: "#475569", a: "right" }));
    p.strokeStyle = "#a21caf"; p.lineWidth = 4; p.beginPath(); for (let i = 0; i <= 100; i++) { const x = i, cv = G.t > 0 ? erfc(x / (2 * Math.sqrt(mmh(D) * G.t))) : 0,
      px = X0 + XW * x / 100, py = Y0 - YH * cv; i ? p.lineTo(px, py) : p.moveTo(px, py); } p.stroke();
    p.strokeStyle = "#e11d48"; p.setLineDash([6, 5]); p.lineWidth = 2; p.beginPath(); p.moveTo(X0, Y0 - YH * 0.05); p.lineTo(X0 + XW, Y0 - YH * 0.05);
      p.stroke(); p.setLineDash([]);
    txt(p, `t = ${nf(G.t, 1)} ц · D = ${sci(D, 2)} м²/с · J = −D·dc/dx`, 16, PH - 14, { f: F(17, 700), c: "#334155" }); prof.up();
  }
  function drawRuler() {
    const c = gr.ctx, W = gr.W, H = gr.H, q = pr(); c.clearRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,0.92)"; c.fillRect(0, 0, W, H);
    for (let cm = 0; cm <= 100; cm++) { const x = 8 + cm / 100 * (W - 16), big = cm % 10 === 0; c.strokeStyle = "#334155"; c.lineWidth = big ? 2.5 : 1; c.beginPath();
      c.moveTo(x, 0); c.lineTo(x, big ? 22 : cm % 5 ? 8 : 14); c.stroke(); if (big) txt(c, String(cm), x, 32, { f: F(13, 800), c: "#0f172a", a: "center" }); }
    txt(c, `← ${q.a}`, 10, H - 6, { f: F(13, 800), c: "#1d4ed8", b: "bottom" }); txt(c, `${q.b} →`, W - 10, H - 6, { f: F(13, 800), c: "#b91c1c", a: "right",
      b: "bottom" }); gr.up();
  }

  const I = {
    title: "Диффуз: гель дэх KMnO₄ (Фик), хийн хоолой (Грэм), броуны хөдөлгөөн",
    goal: "KMnO₄-ийн <b>агар гельд</b> тархах фронтыг хугацаагаар хэмжиж x ∝ √t-ээс <b>диффузийн коэффициент D</b>-г олох, усан дахь конвекцтой харьцуулах; " +
      "NH₃ ба HCl (HBr) хий хоолойд уулзаж үүсгэх цагаан цагирагаар <b>Грэмийн хуулийг</b> шалгах; бөөмийн <b>броуны санамсаргүй алхалтын</b> MSD-ээр D, k<sub>B</sub>-г үнэлэх; температурын нөлөөг харах.",
    kit: ["Агар гель 1.5% бүхий хоолой, KMnO₄ 0.01 М, шугам", "Ус бүхий шилэн аяга, KMnO₄ талст", "100 см шилэн хоолой, хөвөн, штатив",
      "Концентрацитай NH₃, HCl, HBr, CH₃NH₂ (40%)",
      "Микроскоп-камер, 0.2–3 мкм полистирол бөмбөлөг, термостат"],
    theory: "<p><b>Фикийн 1-р хууль:</b> J = −D·dc/dx. <b>2-р хууль</b> ∂c/∂t = D·∂²c/∂x²; тогтмол c₀-той гадаргуугаас хагас хязгааргүй гельд c/c₀ = erfc(x/2√(Dt)). " +
      "Нүдэнд харагдах фронт (c/c₀ = 0.05) x = 2·1.386·√(Dt) — <b>x нь √t-тэй шууд пропорциональ</b>; налуу k-аас D = (k/2.772)². Усанд конвекц (температурын/нягтын урсгал) тархалтыг хэдэн арван дахин хурдасгана.</p>" +
      "<p><b>Стокс–Эйнштейн:</b> D = k<sub>B</sub>T/(3πηd); усны η температураар хурдан буурдаг (η = 2.414·10⁻⁵·10<sup>247.8/(T−140)</sup> Па·с) тул D өснө. " +
      "<b>Броуны хөдөлгөөн:</b> 2D проекцод ⟨r²⟩ = 4Dτ (Эйнштейн); үүнээс k<sub>B</sub> ба N<sub>A</sub> = R/k<sub>B</sub>-г олно (Перрин).</p>" +
      "<p><b>Грэмийн хууль:</b> хийн тархах хурд v ∝ 1/√M, тиймээс цагираг хүртэлх зай d₁/d₂ = √(M₂/M₁) (NH₃/HCl: √(36.46/17.03) = 1.46). " +
      "Хууль нь эффузийн хувьд яг; агаарт диффузлэхэд бодит үр дүн бага зэрэг хазайдаг. Хийн хугацааг энд хурдасгасан (сургалтын).</p>",
    safety: "Концентрацитай NH₃, HCl, HBr, метиламин — идэмхий, хурц үнэртэй: <b>татах шүүгээнд</b>, хамгаалах шил, бээлийтэй ажиллана; хөвөнг хавчуураар норгож, хоолойг даруй бөглөнө. " +
      "KMnO₄ — исэлдүүлэгч, арьс будна. Хоолойг туршилтын дараа шүүгээнд салхивчилна.",
    steps: ["Гельд KMnO₄-ийн фронтыг хугацаагаар хэмж (x–√t)", "D-г тооцоолж өөр температурт давт; усан дахь тархалттай харьцуул",
      "Хоолойн хоёр үзүүрт NH₃, HCl-тэй хөвөнг зэрэг бөглө",
      "Цагирагийн байрлалыг хэмжиж d₁/d₂-ийг √(M₂/M₁)-тэй харьцуул (2+ хос)", "Броуны MSD-ээр D, k_B-г олж, температур/хэмжээгээр давт", "Дүгнэлт"],
    params: [
      { k: "part", n: "Хэсэг", opts: [["gel", "1. KMnO₄ гельд ба усанд (Фик)"], ["gas", "2. Хийн хоолой (Грэм)"], ["brown", "3. Броуны хөдөлгөөн"]], v: "gel" },
      { k: "T", n: "Температур", u: "°C", min: 5, max: 60, step: 1, v: 25 },
      { k: "pair", n: "Хийн хос (2-р хэсэг)", opts: Object.entries(PAIR).map(([k, q]) => [k, `${q.a} + ${q.b} → ${q.p}`]), v: "hcl" },
      { k: "d", n: "Бөөмийн диаметр (3-р хэсэг)", u: "мкм", min: 0.2, max: 3, step: 0.1, v: 1 },
    ],
    actions: [{ k: "a1", n: "Фронтыг хэмжих", icon: "rec", pri: true }, { k: "a2", n: "+2 цаг алгасах", icon: "plus" }, { k: "a3", n: "Шинээр эхлүүлэх", icon: "reset" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "√t", y: "x, мм", type: "scatter", fit: true, series: [{ n: "Гель" }] },
    cols: ["Хэсэг", "Нөхцөл", "Хэмжилт 1", "Хэмжилт 2", "Үр дүн", "Харьцуулах"],
    view: { pos: [-0.8, 5.4, 12.6], target: [-0.8, 1.3, 0] },
    reset() { seed = newSeed(); Object.assign(G, { t: 0, T: +P.T, m: [], runs: [], jump: 0 }); Object.assign(A, { on: 0, t: 0, done: 0, tr: -1, rec: [] }); B.m = [];
      trN = 0; trGeo.setDrawRange(0, 0);
      X.clearRows(); X.result(null); partUI(); drawGel(); drawRuler(); },
    onParam(k) { if (k === "part") partUI(); if (k === "T" && part() === "gel" && G.m.length === 0) G.T = +P.T;
      if (k === "T" && part() === "gel" && G.m.length) X.note("Температурыг өөрчлөхөд «Шинээр эхлүүлэх» дарна уу");
      if (k === "pair") { A.on = 0; A.t = 0; A.tr = -1; drawRuler(); } if (k === "pair" || k === "d") setChart(); },
    onAction(k) { if (k === "chk") { summary(); return; } const i = +k.slice(1), p = part(); if (!(i >= 1 && i <= 3)) return; if (p === "gel") gelAct(i);
      else if (p === "gas") gasAct(i); else brAct(i); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const p = part(); if (p !== lastPart) partUI(); mv = false;
      if (p === "gel") {
        if (G.jump > 0) { const j = Math.min(G.jump, dt * 4); G.jump -= j; G.t += j; } if (G.t < 72) { G.t = Math.min(72, G.t + dt / 6); mv = true; }
        const rw = Math.min(0.9, Math.sqrt(60 * mmh(Dw(+P.T)) * (1 + 0.04 * (+P.T - 20)) * G.t) * 2 / 100 * 2);
          plume.scale.set(Math.max(0.05, rw), Math.max(0.04, rw * 0.9), Math.max(0.05, rw));
        plume.material.opacity = clamp(0.55 - rw * 0.35, 0.15, 0.55); for (let i = 0; i < NFg; i++) { const a = i * TAU / NFg + 0.3, h = Math.min(1.1,
          rw * 1.6 * (0.7 + 0.3 * Math.sin(i * 2.1))), r0 = rw * 0.5;
          if (h < 0.05) hide(fing, i); else put(fing, i, 1.9 + Math.cos(a) * r0, 0.05 + h / 2, 0.5 + Math.sin(a) * r0, 0.07, h, 0.07); } U(fing);
        bw.setColor(mix("#dbeafe", "#d946ef", clamp(rw / 1.3, 0, 0.5)), 0.3);
        if (g8(dt)) drawGel();
      } else if (p === "gas") {
        const q = pr(), m = meet(); if (A.on && !A.done) { A.t += dt * 6; mv = true; if (A.t >= m.tm && A.tr < 0) { A.tr = A.t;
          X.note(`Цагаан цагираг үүслээ (${nf(A.t / 60, 1)} мин)`); } if (A.t > m.tm + 60) A.done = 1; }
        const fa = A.on ? Math.min(m.xa, front(q.ma, A.t)) : 0, fb = A.on ? Math.min(m.xb, front(q.mb, A.t)) : 0;
        for (let i = 0; i < NGP; i++) { const ua = hr(9, i, 1), ja = 0.04 * Math.sin(tt3 * 3 + i), jb = 0.04 * Math.cos(tt3 * 2.7 + i);
          if (fa > 0.5) put(gpA, i, LX + 0.2 + (fa / 10) * Math.pow(ua, 0.7), TY + (hr(9, i, 2) - 0.5) * 0.18 + ja, TZ + (hr(9, i, 3) - 0.5) * 0.18, 0.03, 0.03,
            0.03); else hide(gpA, i);
          if (fb > 0.5) put(gpB, i, LX + LL - 0.2 - (fb / 10) * Math.pow(hr(9, i, 4), 0.7), TY + (hr(9, i, 5) - 0.5) * 0.18 + jb, TZ + (hr(9, i, 6) - 0.5) * 0.18, 0.03,
            0.03, 0.03); else hide(gpB, i); }
        U(gpA); U(gpB); ring.visible = A.tr >= 0; if (ring.visible) { const g = clamp((A.t - A.tr) / 40, 0.1, 1); ring.position.set(LX + m.xa / 10 - 0.06 * g, TY, TZ);
          ring.scale.set(1, 0.12 * g + 0.02, 1); }
        lbA.set(`${q.a} (M = ${q.ma})`); lbB.set(`${q.b} (M = ${q.mb})`); lbG.set(A.on ? `t = ${nf(A.t / 60, 1)} мин${A.tr >= 0 ? " · цагираг ✓" : ""}` : "эхлүүлээгүй");
      } else {
        const D = Dsph(+P.T, +P.d), s = Math.sqrt(2 * D * dt) / UM, rr = 0.5 * +P.d / UM * 1.6;
        BPs.forEach((b, i) => { b[0] += s * vr.g(); b[1] += s * vr.g(); if (Math.abs(b[0]) > SW / 2) b[0] = Math.sign(b[0]) * SW - b[0];
          if (Math.abs(b[1]) > SD / 2) b[1] = Math.sign(b[1]) * SD - b[1]; put(bp, i, b[0], SY + rr, b[1], rr, rr, rr); }); U(bp);
        tx += s * vr.g(); tz += s * vr.g(); tx = clamp(tx, -SW / 2, SW / 2); tz = clamp(tz, -SD / 2, SD / 2); trk.position.set(tx, SY + rr, tz);
          trk.scale.setScalar(rr * 1.05);
        if (g2(dt * 4)) { if (trN >= NTR) { trPos.copyWithin(0, 3); trN = NTR - 1; } trPos.set([tx, SY + 0.01, tz], trN * 3); trN++;
          trGeo.attributes.position.needsUpdate = true; trGeo.setDrawRange(0, trN); }
        lbBr.set(`D = ${nf(D, 3)} мкм²/с · η = ${nf(etaW(+P.T) * 1e3, 3)} мПа·с`);
      }
      tt3 += dt;
    },
    read() {
      const p = part();
      if (p === "gel") { const f = fitD();
        return [["Гелийн t", nf(G.t, 2), "ц"], ["Гелийн T", nf(G.T, 0), "°C"], ["Фронт x (одоо)", nf(xf(G.t), 1), "мм"], ["Хэмжилт", String(G.m.length)],
          ["D (x–√t тааруулга)", f ? sci(f.D, 3) : "—", f ? "м²/с" : ""],
          ["η(T) ус", nf(etaW(+P.T) * 1e3, 3), "мПа·с"], ["Өмнөх туршилт", String(G.runs.length)]]; }
      if (p === "gas") { const q = pr(), r = A.rec[A.rec.length - 1];
        return [["Хос", `${q.a} + ${q.b}`], ["√(M_хүчил/M_суурь)", nf(Math.sqrt(q.mb / q.ma), 3)], ["Хугацаа", A.on ? nf(A.t / 60, 1) : "—", A.on ? "мин" : ""],
          ["Цагираг", A.tr >= 0 ? `${nf(A.tr / 60, 1)} мин-д` : "—"],
          ["Сүүлийн харьцаа", r ? nf(r[3], 3) : "—"], ["Хэмжилт", String(A.rec.length)]]; }
      const D = Dsph(+P.T, +P.d), m = B.m[B.m.length - 1];
      return [["T", nf(+P.T, 0), "°C"], ["d", nf(+P.d, 1), "мкм"], ["D (онол)", nf(D, 3), "мкм²/с"], ["√⟨r²⟩ 10 с-д", nf(Math.sqrt(40 * D), 2), "мкм"],
        ["D (MSD)", m ? nf(m.Dm, 3) : "—", m ? "мкм²/с" : ""],
        ["k_B (үнэлгээ)", m ? sci(m.kb, 2) : "—", m ? "Ж/К" : ""]];
    },
    busy: () => mv,
    snap: () => ({ sd: seed, G: [+G.t.toFixed(4), G.T, +G.jump.toFixed(3)], gm: G.m.slice(), gr: G.runs.map((r) => [r[0], r[1]]), A: [A.on, +A.t.toFixed(3), A.done,
      +A.tr.toFixed(3)], ar: A.rec.slice(),
      bm: B.m.map((m) => [m.T, m.d, m.Dm, m.Dt, m.kb, m.pts]) }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = num(s.sd, 1, 4294967295, 1) >>> 0; const g = arr(s.G, 3), a = arr(s.A, 4);
      Object.assign(G, { t: num(g[0], 0, 72, 0), T: num(g[1], 5, 60, 25), jump: num(g[2], 0, 100, 0) });
      G.m = arr(s.gm, 30).filter(Array.isArray).map((q) => [num(q[0], 0, 72, 0), num(q[1], 0, 9, 0), num(q[2], 0, 200, 0)]);
        G.runs = arr(s.gr, 8).filter(Array.isArray).map((r) => [num(r[0], 0, 100, 25), num(r[1], 0, 1e-6, 0)]);
      Object.assign(A, { on: a[0] ? 1 : 0, t: num(a[1], 0, 1e5, 0), done: a[2] ? 1 : 0, tr: num(a[3], -1, 1e5, -1) });
      A.rec = arr(s.ar, 12).filter(Array.isArray).map((r) => [oneOf(r[0], Object.keys(PAIR), "hcl"), num(r[1], 0, 100, 0), num(r[2], 0, 100, 0), num(r[3], 0, 100, 0),
        num(r[4], 0, 10, 0), num(r[5], -1, 1e5, 0)]);
      B.m = arr(s.bm, 8).filter(Array.isArray).map((m) => ({ T: num(m[0], 0, 100, 25), d: num(m[1], 0.1, 5, 1), Dm: num(m[2], 0, 100, 0), Dt: num(m[3], 0, 100, 0),
        kb: num(m[4], 0, 1e-20, 0),
        pts: arr(m[5], 20).filter(Array.isArray).map((q) => [num(q[0], 0, 100, 0), num(q[1], 0, 1e4, 0)]) }));
      partUI(); drawGel(); drawRuler();
    },
    dispose() {},
  };
  return I;
};

/* ======================= osm — осмос: осмометр (π = icRT), эс (гемолиз, плазмолиз), урвуу осмос ======================= */
M.osm = (X) => {
  const P = X.p, RHO = 997, GA = 9.81, PHI = 0.93, V0 = 30, AC = 0.0314, HS = 20; // V0 мл, AC см² (Ø 2 мм капилляр), HS: 1 дм = 20 см багана
  const SOL = { suc: { n: "Сахароз C₁₂H₂₂O₁₁", sh: "Сахароз", i: 1 }, glu: { n: "Глюкоз C₆H₁₂O₆", sh: "Глюкоз", i: 1 }, nacl: { n: "NaCl", sh: "NaCl", i: 1.96 },
    cacl: { n: "CaCl₂", sh: "CaCl₂", i: 2.85 }, pol: { n: "Үл мэдэгдэх полимер", sh: "Полимер", i: 1 } };
  const SK = Object.keys(SOL), part = () => oneOf(P.part, ["meter", "cell", "ro"], "meter");
  const VIEW = { meter: [[0.6, 4.6, 16.2], [0.4, 3.0, 0]], cell: [[0.2, 4.0, 13.4], [0.2, 2.3, 0]], ro: [[0.2, 4.6, 13.8], [0.2, 1.4, 0]] };

  /* ---- 3D: 1. осмометр ---- */
  const gO = new T.Group(); X.g.add(gO);
  const OX = -1.6, OZ = 0.4, ob = X.vessel("beaker", { r: 1.15, h: 1.7, color: "#dbeafe", op: 0.28, level: 0.72 });
  ob.g.position.set(OX, 0, OZ); gO.add(ob.g); X.tag(ob.g, "Нэрмэл устай аяга");
  const WY = ob.y, NY = WY + 0.25, CT = WY + 6.25; // WY — аяганы усны түвшин (h = 0), CT — капиллярын орой
  const fun = X.lathe([[0.64, 0.32], [0.62, 0.5], [0.5, 0.75], [0.07, WY - 0.08], [0.06, NY]], X.glass(), { seg: 32 }); fun.renderOrder = 2;
    fun.position.set(OX, 0, OZ); gO.add(fun);
  const fsolM = own(X, "#60a5fa", { op: 0.5, side: true });
  const fsol = X.lathe([[0.001, 0.33], [0.6, 0.33], [0.59, 0.5], [0.47, 0.75], [0.05, WY - 0.08], [0.04, WY]], fsolM, { seg: 32 });
    fsol.position.set(OX, 0, OZ); gO.add(fsol);
  const mem = X.cyl(0.66, 0.66, 0.02, own(X, "#fef3c7", { op: 0.85 }), { seg: 32 }); mem.position.set(OX, 0.3, OZ); gO.add(mem);
  X.tag(fun, "Осмометр — юүлүүрийн амсарт хагас нэвтрүүлэгч мембран (целлофан)");
  const cap = X.cyl(0.05, 0.05, CT - NY, own(X, "#94a3b8", { op: 0.6, m: 0.1, r: 0.2 }), { seg: 12 }); cap.position.set(OX, NY, OZ); cap.renderOrder = 2; gO.add(cap);
    X.tag(cap, "Капилляр Ø 2 мм");
  const col = X.cyl(0.032, 0.032, 1, own(X, "#2563eb", { op: 0.85 }), { seg: 8 }); col.position.set(OX, WY, OZ); gO.add(col);
  const ost = X.stand(CT + 0.6); ost.g.position.set(OX + 1.05, 0, OZ - 2.0); gO.add(ost.g); ost.clamp(WY + 4.2, 2.55, -Math.PI / 2); X.tag(ost.g, "Штатив");
  const rul = canvasPlane(X, 0.55, 6.3, 128); rul.mesh.position.set(OX + 0.4, WY + 3.05, OZ); gO.add(rul.mesh); X.tag(rul.mesh, "Шугам, см (аяганы усны түвшнээс)");
  const mk = new T.Mesh(new T.ConeGeometry(0.09, 0.2, 4), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.6 })); mk.rotation.z = -Math.PI / 2;
    mk.position.set(OX - 0.22, WY, OZ); gO.add(mk);
  [["Сахароз", "#0e7490"], ["Глюкоз", "#0f766e"], ["NaCl", "#1d4ed8"], ["CaCl₂", "#7c3aed"], ["Полимер", "#b45309"]].forEach(([n, c], i) => {
    const b = X.bottle({ label: n, color: c, h: 0.9, r: 0.3 }); b.position.set(-6.2 + i * 0.75, 0, -0.9); gO.add(b); X.tag(b, n + " — уусмал"); });
  // мембраны бөөмсийн загвар
  const zm = zoomDisc(X, 1.55, "Мембран: ус нэвтэрнэ, уусгагдсан бодис үгүй"); zm.position.set(2.7, 3.5, -0.5); gO.add(zm);
    X.tag(zm, "Хагас нэвтрүүлэгч мембраны загвар");
  const zmem = X.box(0.05, 2.9, 0.02, "#fbbf24"); zmem.position.set(0, -1.45, 0.02); zm.add(zmem);
  [["Ус", -0.75], ["Уусмал", 0.75]].forEach(([s, x]) => { const t = X.text(s, { w: 0.7, size: 46, color: "#e2e8f0", bg: "#1e293b" }); t.position.set(x,
    1.2, 0.04); zm.add(t); });
  const NWo = isLow() ? 40 : 70, NSo = 14, wO = imesh(X, new T.SphereGeometry(0.05, 8, 6), own(X, "#7dd3fc"), NWo, zm), sO = imesh(X, new T.SphereGeometry(0.12, 12, 8),
    own(X, "#f59e0b"), NSo, zm);
  const lbO = X.label("", [OX + 1.4, CT + 0.35, OZ], { cls: "big" });

  /* ---- 3D: 2. эс — микроскопын харагдац ---- */
  const gE = new T.Group(); X.g.add(gE);
  const mic = X.microscope(); mic.g.position.set(-4.0, 0, 0); mic.g.rotation.y = 0.55; gE.add(mic.g); X.tag(mic.g, "Гэрлийн микроскоп ×400");
  const zd = zoomDisc(X, 2.1, "Микроскопын харагдац ×400"); zd.position.set(0.5, 2.7, -0.6); gE.add(zd); const zbg = zd.children[0].material;
    X.tag(zd, "Эсүүд (томруулсан)");
  const rk = X.rack(1, { gap: 0.6 }); rk.g.position.set(3.1, 0, 1.2); gE.add(rk.g);
  const wt = X.vessel("tube", { r: 0.18, h: 1.8, color: "#b91c1c", op: 0.9, level: 0.6 }); wt.g.position.set(3.1, 0.08, 1.2); gE.add(wt.g);
    X.tag(wt.g, "Сорьц — NaCl уусмал + эс");
  [["NaCl", "#1d4ed8"], ["Эс", "#991b1b"]].forEach(([n, c], i) => { const b = X.bottle({ label: n, color: c, h: 0.85, r: 0.28 }); b.position.set(4.3 + i * 0.8,
    0, -0.6); gE.add(b); });
  const NCe = isLow() ? 18 : 26, rbcG = (() => { const z = (r) => 0.5 * Math.sqrt(Math.max(0, 1 - r * r)) * (0.207 + 2.003 * r * r - 1.123 * r ** 4), pts = [];
    for (let k = 0; k <= 10; k++) pts.push([k / 10, -z(k / 10) - 0.004]); for (let k = 10; k >= 0; k--) pts.push([k / 10, z(k / 10) + 0.004]);
    return new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(r, 0.0005), y)), 24); })();
  const rbcM = imesh(X, rbcG, own(X, "#dc2626", { r: 0.45, side: true }), NCe, zd), sphM = imesh(X, new T.SphereGeometry(1, 16, 12),
    own(X, "#ef4444", { r: 0.4 }), NCe, zd);
  const crM = imesh(X, new T.IcosahedronGeometry(1, 1), own(X, "#b91c1c", { r: 0.5 }), NCe, zd), ghM = imesh(X, new T.SphereGeometry(1, 14, 10),
    own(X, "#fecaca", { op: 0.3 }), NCe, zd);
  const CP = Array.from({ length: NCe }, (_, i) => { const a = i * 2.39996, r = 1.72 * Math.sqrt((i + 0.5) / NCe); return [Math.cos(a) * r,
    Math.sin(a) * r, hr(11, i, 1) * 6]; });
  const NPc = 20, wallM = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#a8a29e", { r: 0.7 }), NPc * 4, zd);
  const ppB = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#a21caf", { op: 0.75 }), NPc, zd), ppS = imesh(X, new T.SphereGeometry(1, 14, 10),
    own(X, "#a21caf", { op: 0.8 }), NPc, zd);
  const PC = Array.from({ length: NPc }, (_, i) => [-1.4 + (i % 5) * 0.7, 1.05 - Math.floor(i / 5) * 0.7]);
  const lbE = X.label("", [0.5, 5.15, -0.6], { cls: "big" });

  /* ---- 3D: 3. урвуу осмос ---- */
  const gR = new T.Group(); X.g.add(gR);
  const rc = X.cyl(0.55, 0.55, 3.6, own(X, "#cbd5e1", { op: 0.22, side: true }), { seg: 28 }); rc.rotation.z = -Math.PI / 2; rc.position.set(-1.9, 1.3, 0.4);
    rc.renderOrder = 2; gR.add(rc);
  X.tag(rc, "Урвуу осмосын үүр (мембран 0.01 м²)");
  [-1.96, -0.17, 0.05, 1.64].forEach((x) => { const f = X.cyl(0.64, 0.64, 0.12, "#64748b", { m: 0.6, r: 0.35 }); f.rotation.z = -Math.PI / 2; f.position.set(x,
    1.3, 0.4); gR.add(f); });
  const rmem = X.cyl(0.68, 0.68, 0.08, own(X, "#facc15", { op: 0.95 }), { seg: 28 }); rmem.rotation.z = -Math.PI / 2; rmem.position.set(-0.04, 1.3, 0.4); gR.add(rmem);
    X.tag(rmem, "Нимгэн хальст полиамид мембран");
  const fd = X.vessel("beaker", { r: 0.8, h: 1.3, color: "#93c5fd", op: 0.45, level: 0.7 }); fd.g.position.set(-4.5, 0, 0.6); gR.add(fd.g);
    X.tag(fd.g, "Тэжээлийн уусмал (давстай ус)");
  const pump = X.rbox(1.0, 0.8, 0.8, 0.08, "#334155", { m: 0.3 }); pump.position.set(-3.0, 0, -0.9); gR.add(pump); X.tag(pump, "Өндөр даралтын насос");
  gR.add(X.tube([[-4.5, 1.2, 0.6], [-3.7, 1.5, 0.0], [-3.0, 0.8, -0.9]], 0.05, "#475569"), X.tube([[-3.0, 0.8, -0.6], [-2.6, 1.3, 0.1], [-1.96, 1.3,
    0.4]], 0.05, "#475569"));
  const gst = X.cyl(0.04, 0.04, 0.25, "#64748b", { m: 0.6 }); gst.position.set(-1.6, 1.8, 0.4); gR.add(gst);
  const gauge = canvasPlane(X, 0.9, 0.9, 256); gauge.mesh.position.set(-1.6, 2.5, 0.45); gR.add(gauge.mesh); X.tag(gauge.mesh, "Манометр, бар (ногоон — π)");
  const perm = X.vessel("cyl", { r: 0.28, h: 2.4, color: "#e0f2fe", op: 0.4, level: 0, marks: 50, every: 5, markLabels: (i) => i * 2 });
  perm.g.position.set(2.7, 0, 0.9); gR.add(perm.g); X.tag(perm.g, "Хэмжээст цилиндр 100 мл — шүүдэс");
  gR.add(X.tube([[1.76, 1.3, 0.4], [2.3, 1.7, 0.6], [2.7, 2.75, 0.9]], 0.04, "#94a3b8"));
  const cnd = X.device({ w: 1.6, h: 1.0, d: 1.2, label: "κ", screen: { w: 1.2, h: 0.42, y: 0.68, px: 256 } }); cnd.g.position.set(4.4, 0, 0.2);
    cnd.g.rotation.y = -0.3; gR.add(cnd.g);
  X.tag(cnd.g, "Кондуктометр — шүүдсийн давсжилт");
  const NWm = isLow() ? 24 : 40, NIo = 14, wm = imesh(X, new T.SphereGeometry(0.04, 8, 6), own(X, "#38bdf8"), NWm, gR), io = imesh(X, new T.SphereGeometry(0.06, 8, 6),
    own(X, "#a855f7"), NIo, gR);
  const lbR = X.label("", [-0.1, 3.35, 0.4], { cls: "big" });

  /* ---- төлөв ба загвар ---- */
  let seed = 1, tt = 0, mv = false, lastPart = "", wph = 0, rph = 0, vd = 0; const g5 = gate(5), LY = new Float32Array(100), SP = new Float32Array(50);
  const O = { on: 0, t: 0, h: 0, s: "suc", c: 1, T: 25, rec: [], pts: [] }, R = { V: 0, rec: [] };
  const E = { type: "rbc", c: 0.9, ap: 0, rec: [], v: new Float32Array(NCe).fill(1), pv: new Float32Array(NPc).fill(1) };
  function seedArr() { for (let k = 0; k < 100; k++) LY[k] = clamp(1.65 + 0.13 * hg(seed, k, 31), 1.3, 2.1);
    for (let k = 0; k < 50; k++) SP[k] = 0.6 * (1 + 0.1 * hg(seed, k, 32)); }
  const Mpol = () => Math.round(20000 + 70000 * hr(seed, 1, 21)); // г/моль — seed бүрт өөр
  const cMol = (s, c) => (s === "pol" ? c / Mpol() * 1000 : c); // моль/м³ (= ммоль/л)
  const dil = (h) => V0 / (V0 + AC * h); // ус баганад орсноор шингэрэх
  function hEq(s, c, Tc) { const k = SOL[s].i * cMol(s, c) * RG * (Tc + 273.15) / (RHO * GA) * 100; let h = k; for (let n = 0; n < 40; n++) h = k * dil(h); return h; }
  const piT = (s, c, Tc) => SOL[s].i * cMol(s, c) * RG * (Tc + 273.15) / 1000; // кПа
  const TAUH = 0.9; // ц — тэнцвэрт хүрэх хугацааны тогтмол (сургалтын); 1 с = 0.1 ц
  const osmOut = (pc) => 2 * PHI * pc * 10 / 58.44, ISO = osmOut(0.9); // осмоль/л
  const vRBC = (pc) => (pc <= 0.02 ? 9 : 0.4 + 0.6 * ISO / osmOut(pc)); // Бойль–Вант-Гофф, идэвхгүй хэсэг 0.4
  const vPl = (k, pc) => (pc <= 0.02 ? 1 : Math.min(1, 0.25 + 0.75 * SP[k % 50] / osmOut(pc)));
  const lysPct = (pc) => { let n = 0; for (let k = 0; k < 100; k++) if (vRBC(pc) >= LY[k]) n++; return n; };
  const plPct = (pc) => { let n = 0; for (let k = 0; k < 50; k++) if (vPl(k, pc) < 0.995) n++; return 2 * n; };
  const Aw = (Tc) => 1.2 * etaW(25) / etaW(Tc), BS = 0.05, AM = 0.01; // л/(м²·ц·бар), л/(м²·ц), м²
  const piRO = (g, Tc) => 2 * PHI * g / 58.44 * 0.08314 * (Tc + 273.15); // бар
  const flux = (Pb, g, Tc) => Aw(Tc) * (Pb - piRO(g, Tc)); // л/(м²·ц)
  const cLbl = (s, c) => (s === "pol" ? `${nf(c, 0)} г/л` : `${nf(c, 1)} ммоль/л`);
  const lset = (l, t) => { if (l._t !== t) { l._t = t; l.set(t); } }; // шошгыг өөрчлөгдсөн үед л шинэчилнэ
  let colK = -2;
  const tonic = (pc) => { const o = osmOut(pc); return o < ISO * 0.95 ? "гипотоник" : o > ISO * 1.05 ? "гипертоник" : "изотоник"; };

  function setChart() {
    const p = part();
    if (p === "meter") {
      X.chartCfg({ x: "t, ц", y: "h, см", type: "line", logy: false, fit: false, series: [{ n: "Баганын өндөр", c: "#2563eb" }], xr: null, yr: null,
        lines: [] }); X.plotSet(0, O.pts);
    } else if (p === "cell") {
      const pl = P.cell === "plant";
      X.chartCfg({ x: "NaCl, %", y: pl ? "Плазмолиз, %" : "Гемолиз, %", type: "both", logy: false, fit: false, series: [{ n: pl ? "Сонгины эс" : "Эритроцит",
        c: pl ? "#a21caf" : "#dc2626" }],
        xr: [0, 3], yr: [0, 100], lines: [{ x: 0.9, n: "0.9%", c: "#16a34a" }, { y: 50, c: "#94a3b8" }] });
      X.plotSet(0, E.rec.filter((r) => r[0] === P.cell).map((r) => [r[1], r[2]]).sort((a, b) => a[0] - b[0]));
    } else {
      X.chartCfg({ x: "ΔP, бар", y: "J, л/(м²·ц)", type: "scatter", logy: false, fit: true, series: [{ n: "Хэмжсэн урсгал", c: "#0891b2" }], xr: [0, 70], yr: null,
        lines: [{ y: 0, c: "#94a3b8" }] });
      X.plotSet(0, R.rec.filter((r) => r[0] === +P.salt && r[2] === +P.T).map((r) => [r[1], r[3]]));
    }
  }
  const ACT = { meter: ["Осмометрыг угсарч эхлүүлэх", "Баганын өндрийг бүртгэх", "+1 цаг алгасах"], cell: ["Уусмалд дүрэх (дээж бэлтгэх)", "Микроскопоор 100 эс тоолох",
    "Физиологийн уусмал (0.9%)"],
    ro: ["Шүүдэс цуглуулах (10 мин)", "Цилиндрийг хоослох", "Даралт +10 бар"] };
  function partUI() {
    const p = part(); ACT[p].forEach((n, i) => X.act("a" + (i + 1), { n })); gO.visible = p === "meter"; gE.visible = p === "cell"; gR.visible = p === "ro";
    lbO.show(p === "meter"); lbE.show(p === "cell"); lbR.show(p === "ro"); if (lastPart && lastPart !== p) X.view(...VIEW[p]); lastPart = p; setChart();
  }
  function addPt() { O.pts.push([+O.t.toFixed(2), +O.h.toFixed(2)]); if (O.pts.length > 300) O.pts.shift();
    if (part() === "meter") X.plot(0, +O.t.toFixed(2), +O.h.toFixed(2)); }

  function meterAct(i) {
    if (i === 1) {
      Object.assign(O, { on: 1, t: 0, h: 0, s: oneOf(P.sol, SK, "suc"), c: P.sol === "pol" ? +P.cp : +P.c, T: +P.T, pts: [] }); X.plotClear(); X.step(0);
      X.note(`Юүлүүрт ${SOL[O.s].n} ${cLbl(O.s, O.c)} — мембраныг усанд дүрлээ`); return;
    }
    if (i === 3) {
      if (!O.on) { X.note("Эхлээд осмометрыг эхлүүлнэ үү", true); return; }
      const he = hEq(O.s, O.c, O.T); O.h = he + (O.h - he) * Math.exp(-1 / TAUH); O.t += 1; addPt(); return;
    }
    if (!O.on || O.t < 0.2) { X.note("Эхлээд осмометрыг эхлүүлээд багана өсөхийг хүлээ", true); return; }
    const h = Math.max(0, O.h + 0.15 * hg(seed, O.rec.length + 40 * O.pts.length, 33)), pi = RHO * GA * h / 100 / 1000, Tk = O.T + 273.15, eqd = O.t >= 4 * TAUH;
    const ce = cMol(O.s, O.c) * dil(h), im = pi * 1000 / Math.max(1e-9, ce * RG * Tk), Mm = O.s === "pol" ? O.c * dil(h) * RG * Tk / Math.max(1e-6, pi) : 0;
    O.rec.push([O.s, O.c, O.T, +O.t.toFixed(2), +h.toFixed(2), +pi.toFixed(4), eqd ? 1 : 0, +im.toFixed(3), Math.round(Mm)]); if (O.rec.length > 20) O.rec.shift();
    X.row(["Осмометр", `${SOL[O.s].sh} ${cLbl(O.s, O.c)}, ${O.T} °C`, `t = ${nf(O.t, 1)} ц`, `h = ${nf(h, 1)} см`, `π = ρgh = ${nf(pi, 3)} кПа`,
      O.s === "pol" ? `M = cRT/π ≈ ${sci(Mm, 3)} г/моль` : `icRT = ${nf(piT(O.s, O.c, O.T), 2)} кПа · i ≈ ${nf(im, 2)}`,
        eqd ? "тэнцвэрт (шингэрэлт тооцсон)" : "тэнцвэрт хүрээгүй"]);
    X.step(1);
  }
  function cellAct(i) {
    if (i === 3) { X.setParam("nacl", 0.9); i = 1; }
    if (i === 1) {
      E.type = oneOf(P.cell, ["rbc", "plant"], "rbc"); E.c = clamp(+P.nacl, 0, 3); E.ap = 1; X.step(2);
      X.note(`${E.type === "plant" ? "Сонгины хальс" : "Цусны дусал"} → NaCl ${nf(E.c, 2)}% (${nf(osmOut(E.c) * 1000, 0)} мОсм/л)`); return;
    }
    if (!E.ap) { X.note("Эхлээд дээжийг уусмалд дүрнэ үү", true); return; }
    const pl = E.type === "plant", n = pl ? plPct(E.c) : lysPct(E.c);
    E.rec = E.rec.filter((r) => !(r[0] === E.type && Math.abs(r[1] - E.c) < 1e-6)).concat([[E.type, +E.c.toFixed(3), n]]).slice(-40);
    X.row([pl ? "Сонгины эс" : "Эритроцит", `NaCl ${nf(E.c, 2)}%`, `${nf(osmOut(E.c) * 1000, 0)} мОсм/л`, tonic(E.c), pl ? `плазмолиз ${n}%` : `гемолиз ${n}%`,
      pl ? "" : `V/V₀ = ${E.c <= 0.02 ? "∞" : nf(vRBC(E.c), 2)}`, ""]);
    X.step(3); setChart();
  }
  function roAct(i) {
    if (i === 2) { R.V = 0; vd = 0; return; }
    if (i === 3) { X.setParam("pr", Math.min(70, +P.pr + 10)); drawGauge(); setChart(); return; }
    const J = flux(+P.pr, +P.salt, +P.T), Jm = J * (1 + 0.02 * hg(seed, R.rec.length, 34)), V = Math.max(0, Jm) * AM * (10 / 60) * 1000;
    const cp = J > 0 ? BS * +P.salt / (J + BS) : 0, Rr = J > 0 ? J / (J + BS) : 0; R.V = clamp(R.V + V, 0, 100);
    R.rec.push([+P.salt, +P.pr, +P.T, +Jm.toFixed(3), +(cp * 1000).toFixed(1), +(Rr * 100).toFixed(2)]); if (R.rec.length > 30) R.rec.shift();
    X.row(["Урвуу осмос", `${P.salt} г/л NaCl, ${P.T} °C`, `ΔP = ${P.pr} бар`, `J = ${nf(Jm, 2)} л/(м²·ц)`, `V(10 мин) = ${nf(V, 1)} мл`,
      J > 0 ? `шүүдэс ${nf(cp * 1000, 0)} мг/л` : "ус эсрэгээр урсав (осмос)", J > 0 ? `R = ${nf(Rr * 100, 1)}%` : "—"]);
    if (R.V >= 100) X.note("Цилиндр дүүрлээ — хоосолно уу", true);
    X.step(4); setChart();
  }
  function x50(rows, dec) {
    for (let k = 1; k < rows.length; k++) { const [, x0, y0] = rows[k - 1], [, x1, y1] = rows[k];
      if ((dec ? y0 >= 50 && y1 < 50 : y0 < 50 && y1 >= 50) && y0 !== y1) return x0 + (50 - y0) * (x1 - x0) / (y1 - y0); }
    return NaN;
  }
  function summary() {
    const eqs = O.rec.filter((r) => r[6]), slv = new Set(eqs.map((r) => r[0])), na = eqs.filter((r) => r[0] === "nacl").pop(),
      po = eqs.filter((r) => r[0] === "pol").pop();
    const fr = E.rec.filter((r) => r[0] === "rbc").sort((a, b) => a[1] - b[1]), h50 = x50(fr, true), pl = E.rec.filter((r) => r[0] === "plant").sort((a,
      b) => a[1] - b[1]), p50 = x50(pl, false);
    const sapE = Number.isFinite(p50) ? osmOut(p50) : NaN, rr = R.rec.filter((r) => r[0] === +P.salt && r[2] === +P.T),
      f = rr.length >= 2 ? lfit(rr.map((r) => [r[1], r[3]])) : null;
    const pint = f && Math.abs(f.a) > 1e-9 ? -f.b / f.a : NaN, pth = piRO(+P.salt, +P.T), rmax = rr.filter((r) => r[3] > 0).sort((a, b) => b[1] - a[1])[0];
    const g = grade([
      [slv.size >= 2, 10, `Осмометр: тэнцвэрт хэмжилт ${slv.size} бодисоор (2+)`],
      [!!na && Math.abs(na[7] / 1.96 - 1) <= 0.1, 10,
        na ? `NaCl-ийн Вант-Гоффын коэффициент i ≈ ${nf(na[7], 2)} (шингэрүүлсэн уусмалд ≈ 1.96)` : "NaCl-ийн i тодорхойлоогүй (тэнцвэрт)"],
      [!!po && Math.abs(po[8] / Mpol() - 1) <= 0.15, 15,
        po ? `Полимерийн M ≈ ${sci(po[8], 3)} г/моль (жинхэнэ ${sci(Mpol(), 3)})` : "Полимерийн молийн масс тодорхойлоогүй"],
      [fr.length >= 5, 10, `Эритроцитын осмосын эмзэг чанарын муруй: ${fr.length} цэг (5+)`],
      [Number.isFinite(h50) && h50 >= 0.35 && h50 <= 0.5, 10,
        Number.isFinite(h50) ? `50% гемолиз NaCl ${nf(h50, 2)}%-д (хэвийн ≈ 0.40–0.45%)` : "50% гемолизийн цэгийг дайраагүй"],
      [pl.length >= 4 && Number.isFinite(sapE) && Math.abs(sapE / 0.6 - 1) <= 0.12, 15,
        Number.isFinite(sapE) ? `50% плазмолиз NaCl ${nf(p50, 2)}%-д → эсийн шүүс ≈ ${nf(sapE * 1000, 0)} мОсм/л (загварт 600)` : "Плазмолизийн цуваа 50%-ийг дайраагүй"],
      [rr.length >= 4, 10, `Урвуу осмос: ${rr.length} даралтад урсгал (4+, ижил давс ба T)`],
      [Number.isFinite(pint) && Math.abs(pint / pth - 1) <= 0.1, 15,
        Number.isFinite(pint) ? `J = 0 цэг: π ≈ ${nf(pint, 1)} бар (π = icRT → ${nf(pth, 1)} бар)` : "J–ΔP шулуун алга"],
      [!!rmax && rmax[5] >= 98, 5, rmax ? `Давс саатуулалт R = ${nf(rmax[5], 1)}% (${rmax[1]} бар)` : "Саатуулалт хэмжээгүй (ΔP > π үед)"]]);
    X.step(5);
    X.result(`<b>Осмос — ${g.sc}/100</b><br>${g.html}<br><small>Лавлах: 1 ммоль/л сахароз 25 °C-д π = 2.48 кПа; 0.9% NaCl ≈ 286 мОсм/л; далайн ус 35 г/л π ≈ 27 бар. ` +
      `Сургалтын утга: i(NaCl) 1.96, i(CaCl₂) 2.85, φ = 0.93, тэнцвэрийн хугацаа τ = 0.9 ц, эритроцитын идэвхгүй эзлэхүүн 0.4, задрах эзлэхүүн 1.65·V₀, ` +
      `эсийн шүүс 0.6 Осм/л, A<sub>w</sub> = 1.2 л/(м²·ц·бар), B = 0.05 л/(м²·ц).</small>`);
  }

  function drawRuler() {
    const c = rul.ctx, W = rul.W, H = rul.H; c.clearRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,0.94)"; c.fillRect(0, 0, W, H);
    for (let cm = 0; cm <= 120; cm += 2) { const y = H * (1 - (0.1 + cm / HS) / 6.3), big = cm % 10 === 0; c.strokeStyle = "#334155"; c.lineWidth = big ? 4 : 1.6;
      c.beginPath(); c.moveTo(0, y); c.lineTo(big ? 46 : 22, y); c.stroke(); if (big) txt(c, String(cm), 52, y, { f: F(30, 800) }); }
    rul.up();
  }
  function drawGauge() {
    const c = gauge.ctx, W = gauge.W, C = W / 2, pb = +P.pr, ang = (v) => Math.PI * 0.75 + clamp(v / 80, 0, 1) * Math.PI * 1.5;
    c.clearRect(0, 0, W, W); c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(C, C, C - 4, 0, TAU); c.fill(); c.strokeStyle = "#334155"; c.lineWidth = 6; c.stroke();
    for (let v = 0; v <= 80; v += 10) { const a = ang(v); c.lineWidth = 3; c.beginPath(); c.moveTo(C + Math.cos(a) * 92, C + Math.sin(a) * 92);
      c.lineTo(C + Math.cos(a) * 110, C + Math.sin(a) * 110); c.stroke();
      txt(c, String(v), C + Math.cos(a) * 74, C + Math.sin(a) * 74, { f: F(18, 800), a: "center" }); }
    const ap = ang(piRO(+P.salt, +P.T)); c.strokeStyle = "#16a34a"; c.lineWidth = 10; c.beginPath(); c.arc(C, C, 112, ap - 0.04, ap + 0.04); c.stroke();
    const a = ang(pb); c.strokeStyle = "#dc2626"; c.lineWidth = 6; c.beginPath(); c.moveTo(C, C); c.lineTo(C + Math.cos(a) * 96, C + Math.sin(a) * 96); c.stroke();
    txt(c, "бар", C, C + 50, { f: F(22, 800), c: "#475569", a: "center" }); gauge.up();
  }

  function tickMeter(dt) {
    let drive = 0;
    if (O.on) {
      const he = hEq(O.s, O.c, O.T), t0 = O.t; O.h += (he - O.h) * (1 - Math.exp(-dt / 10 / TAUH)); O.t += dt / 10; drive = clamp(3 * (he - O.h) / Math.max(he, 1), 0, 1);
      if (Math.floor(O.t * 10) > Math.floor(t0 * 10)) addPt();
      mv = O.t < 4 * TAUH + 0.5 || Math.abs(he - O.h) > 0.01;
    }
    const hy = clamp(O.h / HS, 0, CT - WY - 0.05); col.scale.y = Math.max(0.01, hy); col.visible = hy > 0.005; mk.position.y = WY + hy;
      fsolM.opacity = 0.5 - 0.12 * clamp(O.h / 60, 0, 1);
    wph += dt * 0.12 * drive;
    for (let i = 0; i < NWo; i++) {
      const u = (hr(17, i, 1) + wph * (0.6 + 0.8 * hr(17, i, 2))) % 1, x = clamp(-1.4 + 2.8 * u + 0.22 * Math.sin(tt * (1.2 + hr(17, i, 5)) + i), -1.45, 1.45);
      const yl = Math.sqrt(Math.max(0, 1.45 * 1.45 - x * x)) * 0.92; put(wO, i, x, (2 * hr(17, i, 3) - 1) * yl + 0.04 * Math.sin(tt * 2 + i), 0.06);
    }
    for (let i = 0; i < NSo; i++) {
      const x = Math.max(0.2, 0.3 + 1.0 * hr(17, i, 4) + 0.12 * Math.sin(tt * 1.3 + i)), yl = Math.sqrt(Math.max(0, 1.35 * 1.35 - x * x)) * 0.85;
      put(sO, i, x, (2 * hr(17, i, 6) - 1) * yl + 0.06 * Math.cos(tt * 1.1 + i), 0.08);
    }
    U(wO); U(sO); lset(lbO, O.on ? `h = ${nf(O.h, 1)} см · t = ${nf(O.t, 1)} ц` : "Осмометрыг эхлүүлнэ үү");
  }
  function tickCell(dt) {
    const plant = E.type === "plant", c = E.ap ? E.c : 0.9, vt = Math.min(vRBC(c), 2.2), k1 = Math.min(1, dt * 1.5); let lysN = 0, plN = 0;
    for (let k = 0; k < NCe; k++) {
      hide(rbcM, k); hide(sphM, k); hide(crM, k); hide(ghM, k); if (plant) continue;
      const v = (E.v[k] += (vt - E.v[k]) * k1), q = CP[k], R0 = 0.27, wob = 0.15 * Math.sin(tt * 0.7 + q[2]);
      if (vt >= LY[k] && v >= LY[k] * 0.98) { lysN++; put(ghM, k, q[0], q[1], 0.2, R0 * 0.85, R0 * 0.85, R0 * 0.85); }
      else if (v >= 1.25) { const r = R0 * 0.83 * Math.cbrt(v / 1.6); put(sphM, k, q[0], q[1], 0.25, r, r, r); }
      else if (v < 0.85) { const r = R0 * 0.75 * Math.cbrt(v / 0.85); put3(crM, k, q[0], q[1], 0.2, r, r, r * 0.8, tt * 0.1 + q[2], q[2], 0); }
      else put3(rbcM, k, q[0], q[1], 0.2, R0, R0 * Math.min(1, v) * (1 + Math.max(0, v - 1) * 2.5), R0, Math.PI / 2 + wob, 0, q[2]);
    }
    for (let k = 0; k < NPc; k++) {
      const [x, y] = PC[k]; for (let j = 0; j < 4; j++) hide(wallM, 4 * k + j); hide(ppB, k); hide(ppS, k); if (!plant) continue;
      const tg = vPl(k, c), v = (E.pv[k] += (tg - E.pv[k]) * Math.min(1, dt * 1.2));
      put(wallM, 4 * k, x, y + 0.33, 0.15, 0.7, 0.04, 0.1); put(wallM, 4 * k + 1, x, y - 0.33, 0.15, 0.7, 0.04, 0.1);
      put(wallM, 4 * k + 2, x - 0.35, y, 0.15, 0.04, 0.66, 0.1); put(wallM, 4 * k + 3, x + 0.35, y, 0.15, 0.04, 0.66, 0.1);
      if (tg >= 0.995 && v >= 0.98) put(ppB, k, x, y, 0.15, 0.62, 0.58, 0.08);
      else { plN++; const s = Math.sqrt(Math.min(1, v)); put(ppS, k, x, y, 0.15, 0.3 * s, 0.27 * s, 0.07); }
    }
    U(rbcM); U(sphM); U(crM); U(ghM); U(wallM); U(ppB); U(ppS);
    mv = E.v.some((v) => Math.abs(v - vt) > 0.01) || (plant && E.pv.some((v, k) => Math.abs(v - vPl(k, c)) > 0.01));
    const lf = lysN / NCe, ck = plant ? -1 : lysN;
    if (ck !== colK) { colK = ck; zbg.color.copy(X.col(plant ? "#eef6e2" : mix("#fdf2f2", "#fca5a5", lf))); wt.setColor(plant ? "#e0f2fe" : mix("#7f1d1d", "#dc2626", lf), plant ? 0.4 : 0.95 - 0.35 * lf); }
    lset(lbE, plant ? `NaCl ${nf(c, 2)}% · ${tonic(c)} · плазмолиз ${plN}/${NPc}`
      : `NaCl ${nf(c, 2)}% · ${tonic(c)} · V/V₀ = ${c <= 0.02 ? "∞" : nf(vRBC(c), 2)} · задарсан ${lysN}/${NCe}`);
  }
  function tickRO(dt) {
    const J = flux(+P.pr, +P.salt, +P.T); vd += (R.V - vd) * Math.min(1, dt * 2); if (Math.abs(R.V - vd) > 0.05) mv = true; perm.setLevel(clamp(vd / 100, 0, 1));
    rph += dt * 0.3 * clamp(J / 30, -1.5, 1.5);
    for (let i = 0; i < NWm; i++) {
      const u = (((hr(13, i, 1) + rph * (0.7 + 0.6 * hr(13, i, 4))) % 1) + 1) % 1;
      put(wm, i, -1.75 + 3.3 * u, 1.3 + (hr(13, i, 2) - 0.5) * 0.75 + 0.03 * Math.sin(tt * 3 + i), 0.4 + (hr(13, i, 3) - 0.5) * 0.75);
    }
    for (let i = 0; i < NIo; i++) put(io, i, Math.min(-0.12, -1.75 + 1.55 * hr(13, i, 5) + 0.08 * Math.sin(tt * 2 + i)), 1.3 + (hr(13, i, 6) - 0.5) * 0.7,
      0.4 + (hr(13, i, 7) - 0.5) * 0.7);
    U(wm); U(io); lset(lbR, `ΔP = ${P.pr} бар · π = ${nf(piRO(+P.salt, +P.T), 1)} бар · J = ${nf(J, 1)} л/(м²·ц)`);
    if (g5(dt)) cnd.scr.set(J > 0 ? [`${nf(BS * +P.salt / (J + BS) * 1000, 0)} мг/л`, "шүүдэс"] : ["— мг/л", "шүүдэс алга"]);
  }

  const I = {
    title: "Осмос: осмометр (π = icRT), эс дэх осмос, урвуу осмос",
    goal: "Хагас нэвтрүүлэгч мембрантай <b>осмометрын баганын өндрийг</b> хэмжиж π = ρgh-ийг <b>π = i·c·R·T</b>-тэй харьцуулан Вант-Гоффын коэффициент ба полимерийн молийн массыг олох; " +
      "эритроцит, сонгины эсийг <b>гипо-, изо-, гипертоник</b> NaCl-д хийж гемолиз, плазмолизийг тоолох; <b>урвуу осмосын</b> урсгал–даралтын шулуунаас давстай усны π-г тодорхойлох.",
    kit: ["Осмометр (юүлүүр, целлофан мембран, Ø 2 мм капилляр), шугам, штатив", "Сахароз, глюкоз, NaCl, CaCl₂, үл мэдэгдэх полимерийн уусмал",
      "Гэрлийн микроскоп ×400, NaCl 0–3% уусмалын цуваа, цусны дээж (загвар), улаан сонгины хальс",
        "Урвуу осмосын үүр (полиамид мембран 0.01 м²), насос, манометр, 100 мл цилиндр, кондуктометр"],
    theory: "<p><b>Осмос</b> — уусгагч (ус) хагас нэвтрүүлэгч мембранаар уусмал руу шилжих үзэгдэл. Тэнцвэрт байдалд баганын гидростатик даралт осмосын даралттай тэнцэнэ: " +
      "<b>ρgh = π = i·c·R·T</b> (Вант-Гофф). 1 ммоль/л сахароз 25 °C-д π = 2.48 кПа ≈ 25 см усны багана. Электролит ионд задрах тул i &gt; 1 (NaCl ≈ 1.9–2, CaCl₂ ≈ 2.7–3). " +
      "Полимерийн молийн масс M = c<sub>масс</sub>·R·T/π. Ус баганад орох тусам уусмал бага зэрэг шингэрдэг тул c-г засварлана.</p>" +
      "<p><b>Эс:</b> изотоник (0.9% NaCl ≈ 286 мОсм/л) уусмалд эзлэхүүн хэвээр; гипотоникт ус орж эритроцит бөмбөрцөг болон хавдаж (≈ 1.6·V₀) <b>гемолиз</b> болно; гипертоникт ус гарч эс үрчийнэ, " +
      "ургамлын эсийн протопласт хананаасаа салж <b>плазмолиз</b> болно. Бойль–Вант-Гофф: V = V<sub>b</sub> + (V₀ − V<sub>b</sub>)·π<sub>изо</sub>/π<sub>гадна</sub>. " +
      "50% плазмолизийн цэгт гаднах уусмалын осмос ≈ эсийн шүүсний осмос.</p>" +
      "<p><b>Урвуу осмос:</b> уусмалын талд ΔP &gt; π даралт өгвөл ус эсрэг чиглэлд шүүгдэнэ: J = A<sub>w</sub>(ΔP − Δπ). J–ΔP шулуун тэгийг огтлох цэг = π. " +
      "Далайн ус (35 г/л) π ≈ 27 бар тул далайн ус цэвэршүүлэх төхөөрөмж 55–70 бар даралт хэрэглэдэг.</p>",
    safety: "Цустай ажиллахдаа нэг удаагийн бээлий, хамгаалах шил зүүж, хаягдлыг халдваргүйжүүлнэ (энд загвар). Урвуу осмосын үүрийн даралтыг манометрээр хянаж, хамгаалах хаалтыг хаана — " +
      "өндөр даралтын хоолой тасарч шүршиж болзошгүй. Шилэн капиллярыг хавчаарт болгоомжтой бэхэлнэ. Микроскопын гэрлийг нүд рүү шууд бүү чиглүүл.",
    steps: ["Осмометрыг уусмалаар дүүргэж усанд дүрээд багана өсөхийг ажигла", "Тэнцвэрт h-ийг бүртгэж π = ρgh, i ба полимерийн M-ийг тооцоол",
      "Эсийг өөр өөр NaCl-д дүр (гипо, изо, гипер)",
      "Гемолиз, плазмолизийн хувийг тоолж 50%-ийн цэгийг ол", "Урвуу осмос: 4+ даралтад урсгал хэмжиж J–ΔP шулуунаас π ол", "Дүгнэлт"],
    params: [
      { k: "part", n: "Хэсэг", opts: [["meter", "1. Осмометр (π = icRT)"], ["cell", "2. Эс: гемолиз, плазмолиз"], ["ro", "3. Урвуу осмос"]], v: "meter" },
      { k: "sol", n: "Бодис (1-р хэсэг)", opts: SK.map((k) => [k, SOL[k].n]), v: "suc" },
      { k: "c", n: "Концентраци", u: "ммоль/л", min: 0.2, max: 1.5, step: 0.1, v: 1 },
      { k: "cp", n: "Полимер", u: "г/л", min: 2, max: 20, step: 1, v: 10 },
      { k: "T", n: "Температур", u: "°C", min: 5, max: 40, step: 1, v: 25 },
      { k: "cell", n: "Эс (2-р хэсэг)", opts: [["rbc", "Эритроцит (цус)"], ["plant", "Улаан сонгины хальсны эс"]], v: "rbc" },
      { k: "nacl", n: "NaCl уусмал", u: "%", min: 0, max: 3, step: 0.05, v: 0.9 },
      { k: "salt", n: "Тэжээлийн давс (3-р хэсэг)", u: "г/л", min: 5, max: 40, step: 1, v: 35 },
      { k: "pr", n: "Даралт ΔP", u: "бар", min: 0, max: 70, step: 1, v: 40 },
    ],
    actions: [{ k: "a1", n: ACT.meter[0], icon: "drop", pri: true }, { k: "a2", n: ACT.meter[1], icon: "rec" }, { k: "a3", n: ACT.meter[2], icon: "plus" }, { k: "chk",
      n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, ц", y: "h, см", type: "line", series: [{ n: "Баганын өндөр" }] },
    cols: ["Хэсэг", "Нөхцөл", "Хэмжилт 1", "Хэмжилт 2", "Үр дүн", "Харьцуулах", "Тэмдэглэл"],
    view: { pos: VIEW.meter[0], target: VIEW.meter[1] },
    reset() {
      seed = newSeed(); seedArr(); Object.assign(O, { on: 0, t: 0, h: 0, s: "suc", c: 1, T: 25, rec: [], pts: [] });
      Object.assign(E, { type: oneOf(P.cell, ["rbc", "plant"], "rbc"), c: 0.9, ap: 0, rec: [] }); E.v.fill(1); E.pv.fill(1); Object.assign(R, { V: 0, rec: [] });
      vd = 0; wph = rph = 0; X.clearRows(); X.result(null); lastPart = ""; partUI(); drawRuler(); drawGauge();
    },
    onParam(k) {
      if (k === "part") partUI();
      if (k === "cell") { E.type = oneOf(P.cell, ["rbc", "plant"], "rbc"); E.ap = 0; setChart(); }
      if (k === "salt" || k === "T" || k === "pr") { drawGauge(); if (part() === "ro") setChart(); }
    },
    onAction(k) {
      if (k === "chk") { summary(); return; }
      const i = +String(k).slice(1), p = part(); if (!(i >= 1 && i <= 3)) return;
      if (p === "meter") meterAct(i); else if (p === "cell") cellAct(i); else roAct(i);
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); tt += dt; const p = part(); if (p !== lastPart) partUI(); mv = false;
      if (p === "meter") tickMeter(dt); else if (p === "cell") tickCell(dt); else tickRO(dt);
    },
    read() {
      const p = part();
      if (p === "meter") {
        const s = O.on ? O.s : oneOf(P.sol, SK, "suc"), cc = O.on ? O.c : s === "pol" ? +P.cp : +P.c, Tc = O.on ? O.T : +P.T;
        return [["Бодис", SOL[s].n], ["c", s === "pol" ? nf(cc, 0) : nf(cc, 1), s === "pol" ? "г/л" : "ммоль/л"], ["Хугацаа", nf(O.t, 1), "ц"],
          ["Баганын өндөр h", nf(O.h, 1), "см"],
          ["π = ρgh", nf(RHO * GA * O.h / 100 / 1000, 3), "кПа"], ["i·c·R·T", s === "pol" ? "M үл мэдэгдэх" : nf(piT(s, cc, Tc), 2), s === "pol" ? "" : "кПа"]];
      }
      if (p === "cell") {
        const c = E.ap ? E.c : 0.9;
        return [["NaCl", nf(c, 2), "%"], ["Осмос идэвх", nf(osmOut(c) * 1000, 0), "мОсм/л"], ["Тоник", tonic(c)], ["V/V₀ (эритроцит)", c <= 0.02 ? "∞" : nf(vRBC(c), 2)],
          ["Тоолсон цэг", String(E.rec.filter((r) => r[0] === E.type).length)]];
      }
      const J = flux(+P.pr, +P.salt, +P.T);
      return [["Тэжээл", `${P.salt} г/л NaCl`], ["π = icRT", nf(piRO(+P.salt, +P.T), 1), "бар"], ["ΔP", String(P.pr), "бар"], ["J", nf(J, 2), "л/(м²·ц)"],
        ["Шүүдэс (цилиндр)", nf(R.V, 1), "мл"], ["A_w(T)", nf(Aw(+P.T), 2), "л/(м²·ц·бар)"]];
    },
    busy: () => mv,
    snap: () => ({ sd: seed, O: [O.on, +O.t.toFixed(4), +O.h.toFixed(4), O.s, O.c, O.T], op: O.pts.slice(-300), or: O.rec.slice(), E: [E.type, E.c,
      E.ap], er: E.rec.slice(),
      R: [+R.V.toFixed(3)], rr: R.rec.slice() }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = num(s.sd, 1, 4294967295, 1) >>> 0; seedArr(); const o = arr(s.O, 6), e = arr(s.E, 3);
      Object.assign(O, { on: o[0] ? 1 : 0, t: num(o[1], 0, 1e4, 0), h: num(o[2], 0, 130, 0), s: oneOf(o[3], SK, "suc"), c: num(o[4], 0.1, 30, 1),
        T: num(o[5], 0, 50, 25) });
      O.pts = arr(s.op, 300).filter(Array.isArray).map((r) => [num(r[0], 0, 1e4, 0), num(r[1], 0, 130, 0)]);
      O.rec = arr(s.or, 20).filter(Array.isArray).map((r) => [oneOf(r[0], SK, "suc"), num(r[1], 0, 30, 1), num(r[2], 0, 50, 25), num(r[3], 0, 1e4,
        0), num(r[4], 0, 130, 0),
        num(r[5], 0, 100, 0), r[6] ? 1 : 0, num(r[7], 0, 10, 0), num(r[8], 0, 1e7, 0)]);
      Object.assign(E, { type: oneOf(e[0], ["rbc", "plant"], "rbc"), c: num(e[1], 0, 3, 0.9), ap: e[2] ? 1 : 0 });
      E.rec = arr(s.er, 40).filter(Array.isArray).map((r) => [oneOf(r[0], ["rbc", "plant"], "rbc"), num(r[1], 0, 3, 0), num(r[2], 0, 100, 0)]);
      R.V = num(arr(s.R, 1)[0], 0, 100, 0); vd = R.V;
      R.rec = arr(s.rr, 30).filter(Array.isArray).map((r) => [num(r[0], 0, 40, 35), num(r[1], 0, 70, 0), num(r[2], 0, 50, 25), num(r[3], -200, 200, 0), num(r[4], 0, 1e5,
        0), num(r[5], 0, 100, 0)]);
      const c = E.ap ? E.c : 0.9; E.v.fill(Math.min(vRBC(c), 2.2)); for (let k = 0; k < NPc; k++) E.pv[k] = vPl(k, c);
      lastPart = ""; partUI(); drawGauge();
    },
    dispose() {},
  };
  return I;
};

L.sim("csl", (X, mode, sub) => (M[mode] || M.dil)(X, sub));
})();
