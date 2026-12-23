/* surgalt.mn — лабораторийн хөдөлгүүр «cox»: органик химийн лаборатори — эфир, карбонил, полимержилт, туйлшрал, молекул масс (салбар chorg).
   ester — этерификац RCOOH + R′OH ⇌ RCOOR′ + H₂O (H₂SO₄, буцалгах хөргүүр): дээж авч NaOH-аар титрлэн хувирал, тэнцвэрийн K′, спиртийн
           илүүдэл ба ус зайлуулахаар гарц нэмэх; хүчлийн гидролиз (тэнцвэр нөгөө талаас) ба шүлтийн гидролиз — омгижилт (HCl-ээр, 2-р эрэмбийн k);
           Na₂CO₃-ын уусмалд эфирийн давхаргыг ялгаж үнэрлэх; M ≈ 74 г/моль энгийн эфир / нийлмэл эфир / спирт / хүчлийн буцлах цэг, туйлшрал.
   carb  — үл мэдэгдэх 5 дээж × 2,4-ДНФГ, Толленс (60 °C), Фелинг (буцалж буй ус) сорилын тавиур, ДНФ-гидразоны хайлах цэгийн багаж →
           дээж бүрийг таних; таамагласан нэгдлийн 3D бүтэц, ОУ-ын нэр, анги (алдегид / кетон).
   poly  — молекулын түвшний Монте-Карло (seed-тэй): радикал нэгдэх полимержилт (I → 2R•, эхлэл, өсөлт, нэгдэх төгсгөл) ↔ конденсацын
           (нейлон-6,6 — хоёр фазын зааг; ПЭТ — ус ялгаруулдаг, вакуумаар зайлуулна) полимержилт; Xn–p (Карозерс), мономерийн зарцуулалт.
   pol   — Δχ-аар холбооны туйлшрал, холбооны диполь моментын вектор нийлбэр (3D сум) → молекулын μ (CO₂/H₂O, CCl₄/CHCl₃ …); цэнэгтэй
           саваагаар шингэний урсгал хазайлгаж хэмжих, устай холих (+I₂) — «төстэй нь төстэйдээ уусна».
   mm    — изотопын дундаж Ar; шаталтын шинжилгээ (O₂, CuO, H₂O ба CO₂ шингээгчийг шинжилгээний жинд жинлэх) → %C, %H, %O → эмпирик
           томьёо; Дюмагийн аргаар уурын нягт → M → молекул томьёо; томьёоноос M тооцох.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap-д хадгална); кадр бүрд геометр, материал
   үүсгэхгүй; давтагдах биет — InstancedMesh; 3D молекулыг SMILES-ийн жижиг задлагч + VSEPR хязгаарлалтын тайвшруулалтаар нэг удаа барина. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, RGAS = 8.314, TK = 273.15;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const r4 = (v) => +(+v).toFixed(4), r6 = (v) => +(+v).toFixed(6);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return (v < 0 ? "−" : "") + a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SUBD = "₀₁₂₃₄₅₆₇₈₉", sub = (n) => String(n).replace(/\d/g, (c) => SUBD[c]);
const LOW = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b), k = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
const ok = (b) => (b ? "✓" : "✗");
function rng(seed) {
  let s = seed >>> 0 || 1;
  const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  Object.defineProperty(f, "s", { get: () => s, set: (v) => { s = v >>> 0 || 1; } });
  return f;
}
const newSeed = () => (Math.imul((Date.now() % 2147483647) ^ 0x5bd1e995, 2654435761) >>> 0) || 1;
// hv(seed, k) — seed ба k-аас тогтсон [0,1) тоо (хэмжилтийн шуугиан төлөвгүйгээр давтагдана) · hg — стандарт хэвийн тархалт
const hv = (seed, k) => rng((seed ^ Math.imul(k + 7, 0x9e3779b1)) >>> 0)();
const hg = (seed, k) => Math.sqrt(-2 * Math.log(Math.max(1e-9, hv(seed, k * 2 + 1)))) * Math.cos(TAU * hv(seed, k * 2 + 2));
const shuffle = (list, R) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _v2 = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null;
const _s = T ? new T.Vector3() : null, _c = T ? new T.Color() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function own(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
}
const paint = (m, hex) => m.color.set(hex).convertSRGBToLinear();
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
function imesh(X, geo, mt, n, parent, hex = "#ffffff") {
  const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  const c = X.col(hex); for (let i = 0; i < m.count; i++) { hide(m, i); m.setColorAt(i, c); } return m;
}
function put(im, i, x, y, z, sx = 1, sy = sx, sz = sx) { _m4.makeScale(sx, sy, sz); _m4.setPosition(x, y, z); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const tint = (im, i, hex) => im.setColorAt(i, _c.set(hex).convertSRGBToLinear());
const cylU = (seg = 10) => { const g = new T.CylinderGeometry(1, 1, 1, seg); g.translate(0, 0.5, 0); return g; };
const coneU = () => { const g = new T.ConeGeometry(1, 1, 14); g.translate(0, 0.5, 0); return g; };
// seg(im, i, a, b, r) — i-р instance-ийг a→b цилиндр болгоно (a, b — Vector3, _v-ээс өөр)
function seg(im, i, a, b, r) { _v.subVectors(b, a); const l = _v.length(); if (l < 1e-6) return hide(im, i); _v.multiplyScalar(1 / l); _q.setFromUnitVectors(UPV, _v); _m4.compose(a, _q, _s.set(r, l, r));
  im.setMatrixAt(i, _m4); }
// сумын багц (InstancedMesh): set(i, эхлэл, нэгж чиглэл, урт, радиус, өнгө)
function arrows(X, n, parent) {
  const sh = imesh(X, cylU(10), own(X, "#ffffff", { r: 0.35 }), n, parent), hd = imesh(X, coneU(), own(X, "#ffffff", { r: 0.35 }), n, parent);
  return { sh, hd, n,
    set(i, a, dir, len, r, hex) {
      if (!(len > 1e-4)) { hide(sh, i); hide(hd, i); return; }
      const hl = Math.min(len * 0.45, r * 4.2); _q.setFromUnitVectors(UPV, dir);
      _m4.compose(a, _q, _s.set(r, Math.max(1e-4, len - hl), r)); sh.setMatrixAt(i, _m4);
      _v2.copy(a).addScaledVector(dir, len - hl); _m4.compose(_v2, _q, _s.set(r * 2.5, hl, r * 2.5)); hd.setMatrixAt(i, _m4);
      if (hex) { tint(sh, i, hex); tint(hd, i, hex); }
    },
    off(i) { hide(sh, i); hide(hd, i); }, done() { U(sh); U(hd); } };
}
// дараалсан хөдөлгөөн (kchem-ийн жишгээр): seq(хугацаа, fn(зөөлрүүлсэн k, шугаман k), дуусахад), hop — нуман замаар зөөх
function seqr() {
  const q = [];
  const K = {
    seq(d, fn, done) { q.push({ d, fn, done, t: 0 }); return K; },
    wait(d, done) { return K.seq(d, null, done); },
    hop(o, to, top, d, done) { let f = null;
      return K.seq(d, (e, k) => { if (!f) f = [o.position.x, o.position.y, o.position.z]; const up = Math.max(0, top - Math.max(f[1], to[1]));
        o.position.set(f[0] + (to[0] - f[0]) * e, f[1] + (to[1] - f[1]) * e + up * Math.sin(Math.PI * k), f[2] + (to[2] - f[2]) * e); }, done); },
    run(dt) { let left = dt, n = 0; while (q.length && left > 0 && n++ < 24) { const a = q[0]; a.t += left; const k = a.d > 0 ? Math.min(1, a.t / a.d) : 1; if (a.fn) a.fn(ease(k), k);
      if (k >= 1) { left = Math.max(0, a.t - a.d); q.shift(); if (a.done) a.done(); } else left = 0; } },
    busy: () => q.length > 0, clear() { q.length = 0; },
  };
  return K;
}
// шилэн термометр: {g, set(°C)} (0…tmax)
function thermo(X, h = 1.6, tmax = 160) {
  const g = new T.Group(), gl = X.cyl(0.035, 0.035, h, X.glass(), { seg: 10 }); gl.renderOrder = 2; g.add(gl);
  g.add(X.sphere(0.055, "#dc2626", { seg: 10 }));
  const c = X.cyl(0.016, 0.016, 1, "#dc2626", { seg: 8 }); g.add(c);
  return { g, set(t) { c.scale.y = h * (0.06 + 0.9 * clamp(t / tmax, 0, 1)); } };
}
// хавчаартай босоо штатив: {g, arm(y, урт, ry)}
function rodStand(X, h = 5) {
  const g = new T.Group(); g.add(X.rbox(1.1, 0.12, 0.8, 0.04, "#2b3340", { r: 0.4 }));
  const rod = X.cyl(0.045, 0.045, h, "#c7ccd4", { m: 0.85, r: 0.25 }); rod.position.y = 0.1; g.add(rod);
  return { g, arm(y, len, ry = 0) { const a = new T.Group(); a.position.y = y; a.rotation.y = ry; g.add(a);
    a.add(X.box(0.16, 0.16, 0.16, "#374151", { m: 0.5 }));
    const s = X.cyl(0.028, 0.028, len, "#c7ccd4", { m: 0.85, r: 0.25 }); s.rotation.x = Math.PI / 2; s.position.set(0, 0.08, 0); a.add(s);
    const j = X.box(0.08, 0.2, 0.2, "#475569", { m: 0.4 }); j.position.set(0, 0, len); a.add(j); return a; } };
}

/* ---------- молекул: SMILES-ийн жижиг задлагч → VSEPR хязгаарлалтаар 3D байрлал (нэг удаа, кэштэй) ---------- */
const EL = {
  H: { c: "#f1f1f3", r: 0.27, x: 2.2, m: 1.008, cr: 0.31 }, C: { c: "#30343b", r: 0.4, x: 2.55, m: 12.011, cr: 0.76 }, N: { c: "#2f55d8", r: 0.38, x: 3.04, m: 14.007, cr: 0.71 },
  O: { c: "#e11d1d", r: 0.38, x: 3.44, m: 15.999, cr: 0.66 }, F: { c: "#86efac", r: 0.35, x: 3.98, m: 18.998, cr: 0.57 }, Cl: { c: "#22c55e", r: 0.48, x: 3.16, m: 35.45, cr: 1.02 },
  Br: { c: "#a23b14", r: 0.52, x: 2.96, m: 79.904, cr: 1.2 }, B: { c: "#f4a261", r: 0.38, x: 2.04, m: 10.81, cr: 0.84 }, S: { c: "#facc15", r: 0.46, x: 2.58, m: 32.06, cr: 1.05 },
};
const VAL = { C: 4, N: 3, O: 2, F: 1, Cl: 1, Br: 1, B: 3, S: 2, H: 1 };
const blen = (a, b, o) => (EL[a].cr + EL[b].cr) * (o === 2 ? 0.87 : o === 3 ? 0.78 : o === 1.5 ? 0.915 : 1);
function parseSmi(s) {
  const at = [], bd = [], st = [], ring = {}; let prev = -1, ord = 1;
  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (c === "(") { st.push(prev); i++; continue; }
    if (c === ")") { if (st.length) prev = st.pop(); i++; continue; }
    if (c === "=") { ord = 2; i++; continue; }
    if (c === "#") { ord = 3; i++; continue; }
    if (c >= "1" && c <= "9") { if (ring[c] != null) { const j = ring[c]; bd.push([j, prev, at[j].ar && at[prev].ar && ord === 1 ? 1.5 : ord]); delete ring[c]; } else ring[c] = prev; ord = 1; i++; continue; }
    let el = null, ar = false;
    if (s.startsWith("Cl", i)) { el = "Cl"; i += 2; } else if (s.startsWith("Br", i)) { el = "Br"; i += 2; }
    else if ("CNOFBSH".includes(c)) { el = c; i++; } else if (c === "c") { el = "C"; ar = true; i++; } else { i++; continue; }
    at.push({ el, ar }); const k = at.length - 1;
    if (prev >= 0) bd.push([prev, k, ar && at[prev].ar && ord === 1 ? 1.5 : ord]);
    prev = k; ord = 1;
  }
  const n0 = at.length;
  for (let k = 0; k < n0; k++) {
    let u = 0; for (const b of bd) if (b[0] === k || b[1] === k) u += b[2];
    const h = Math.max(0, Math.round((VAL[at[k].el] || 0) - u)); for (let q = 0; q < h; q++) { at.push({ el: "H", ar: false }); bd.push([k, at.length - 1, 1]); }
  }
  return { at, bd };
}
const MOLC = new Map();
function embed(smi) {
  if (MOLC.has(smi)) return MOLC.get(smi);
  const { at, bd } = parseSmi(smi), n = at.length, nb = at.map(() => []), V3 = (x, y, z) => new T.Vector3(x, y, z);
  bd.forEach(([i, j, o]) => { nb[i].push([j, o]); nb[j].push([i, o]); });
  const ang = (k) => { const a = at[k]; let pi = 0; for (const [, o] of nb[k]) if (o >= 2) pi += o - 1;
    if (pi >= 2) return 180; if (pi === 1 || a.ar || a.el === "B") return 120;
    if (a.el === "O") return nb[k].every(([j]) => at[j].el === "H") ? 104.5 : 109; if (a.el === "N") return 107; return 109.47; };
  const bl = (i, j) => { for (const [k, o] of nb[i]) if (k === j) return blen(at[i].el, at[j].el, o); return 1.5; };
  // эхний байрлал: BFS мод, тогтсон «алтан өнцгийн» чиглэл (seed хэрэггүй — молекул бүр үргэлж ижил)
  const P = at.map(() => V3(0, 0, 0)), par = new Int16Array(n).fill(-1), seen = new Uint8Array(n), q = [0]; if (n) seen[0] = 1;
  for (let qi = 0; qi < q.length; qi++) {
    const i = q[qi], d0 = par[i] >= 0 ? P[i].clone().sub(P[par[i]]).normalize() : V3(1, 0, 0);
    for (const [j, o] of nb[i]) if (!seen[j]) { seen[j] = 1; par[j] = i; q.push(j);
      const z = 1 - 2 * ((j * 0.618034) % 1), th = j * 2.39996, s = Math.sqrt(Math.max(0, 1 - z * z));
      P[j].copy(P[i]).addScaledVector(d0.clone().multiplyScalar(1.1).add(V3(s * Math.cos(th), s * Math.sin(th), z)).normalize(), blen(at[i].el, at[j].el, o)); }
  }
  const C = [], near = new Set(), key = (i, j) => (i < j ? i * 256 + j : j * 256 + i);
  bd.forEach(([i, j, o]) => { C.push([i, j, blen(at[i].el, at[j].el, o), 1]); near.add(key(i, j)); });
  for (let k = 0; k < n; k++) { const th = ang(k) * D2R, ls = nb[k];
    for (let a = 0; a < ls.length; a++) for (let b = a + 1; b < ls.length; b++) { const i = ls[a][0], j = ls[b][0], la = bl(k, i), lb = bl(k, j);
      C.push([i, j, Math.sqrt(la * la + lb * lb - 2 * la * lb * Math.cos(th)), 0.6]); near.add(key(i, j)); } }
  const inRing = (i, j) => { const s = new Uint8Array(n), st = [i]; s[i] = 1;
    while (st.length) { const x = st.pop(); for (const [y] of nb[x]) { if ((x === i && y === j) || (x === j && y === i)) continue; if (y === j) return true; if (!s[y]) { s[y] = 1; st.push(y); } } } return false; };
  // гинжний 1–4 (анти, зиг-заг): зөвхөн хүнд атомууд, цагирагийн бус дан холбоо
  bd.forEach(([b, c, o]) => { if (o !== 1 || at[b].el === "H" || at[c].el === "H" || inRing(b, c)) return; const t1 = ang(b) * D2R, t2 = ang(c) * D2R, l2 = bl(b, c);
    for (const [a] of nb[b]) if (a !== c && at[a].el !== "H") for (const [d] of nb[c]) if (d !== b && at[d].el !== "H" && !near.has(key(a, d))) { const l1 = bl(a, b), l3 = bl(c, d);
      C.push([a, d, Math.hypot(l2 - l3 * Math.cos(t2) - l1 * Math.cos(t1), l3 * Math.sin(t2) + l1 * Math.sin(t1)), 0.15]); near.add(key(a, d)); } });
  const RP = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (!near.has(key(i, j))) { const hi = at[i].el === "H", hj = at[j].el === "H"; RP.push([i, j, hi && hj ? 1.9 : hi || hj ? 2.4 : 2.9]); }
  // шугаман (sp) төв ба хавтгай гурвалжин (sp²) төвийн нэмэлт хязгаарлалт — CO₂, BF₃, бензол яг тэгш хэмтэй гарна
  const LIN = [], PLA = [];
  for (let k = 0; k < n; k++) { const a = ang(k); if (a === 180 && nb[k].length === 2) LIN.push([k, nb[k][0][0], nb[k][1][0], bl(k, nb[k][0][0]) / (bl(k, nb[k][0][0]) + bl(k, nb[k][1][0]))]);
    else if (a === 120 && nb[k].length === 3) PLA.push([k, nb[k][0][0], nb[k][1][0], nb[k][2][0]]); }
  const dv = V3(0, 0, 0), e = V3(0, 0, 0), nr = V3(0, 0, 0);
  for (let it = 0; it < 480; it++) {
    for (const [i, j, d, k] of C) { dv.subVectors(P[j], P[i]); const l = dv.length() || 1e-6, f = (k * (l - d)) / l / 2; P[i].addScaledVector(dv, f); P[j].addScaledVector(dv, -f); }
    if (it < 340) for (const [i, j, d] of RP) { dv.subVectors(P[j], P[i]); const l = dv.length() || 1e-6; if (l < d) { const f = (0.25 * (l - d)) / l / 2; P[i].addScaledVector(dv, f); P[j].addScaledVector(dv, -f); } }
    for (const [k, i, j, f] of LIN) { dv.copy(P[i]).lerp(P[j], f).sub(P[k]); P[k].addScaledVector(dv, 2 / 3); P[i].addScaledVector(dv, -1 / 3); P[j].addScaledVector(dv, -1 / 3); }
    for (const [k, a, b, c] of PLA) { e.subVectors(P[b], P[a]); nr.subVectors(P[c], P[a]).cross(e); const l = nr.length(); if (l < 1e-6) continue; nr.multiplyScalar(1 / l);
      const h = dv.subVectors(P[k], P[a]).dot(nr); P[k].addScaledVector(nr, -0.75 * h); P[a].addScaledVector(nr, 0.25 * h); P[b].addScaledVector(nr, 0.25 * h); P[c].addScaledVector(nr, 0.25 * h); }
  }
  // төвд аваачиж гол тэнхлэгүүдээр (PCA) эргүүлнэ: хамгийн урт → x, дараагийнх → y
  const cen = V3(0, 0, 0); P.forEach((p) => cen.add(p)); if (n) cen.multiplyScalar(1 / n); P.forEach((p) => p.sub(cen));
  const cov = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; P.forEach((p) => { const a = [p.x, p.y, p.z]; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cov[r][c] += a[r] * a[c]; });
  const mul = (Mx, v) => V3(Mx[0][0] * v.x + Mx[0][1] * v.y + Mx[0][2] * v.z, Mx[1][0] * v.x + Mx[1][1] * v.y + Mx[1][2] * v.z, Mx[2][0] * v.x + Mx[2][1] * v.y + Mx[2][2] * v.z);
  const pw = (v, Mx, o) => { for (let k = 0; k < 50; k++) { const w = mul(Mx, v); if (o) w.addScaledVector(o, -w.dot(o)); const l = w.length(); if (l < 1e-9) break; v.copy(w).multiplyScalar(1 / l); } return v; };
  const e1 = pw(V3(1, 0.31, 0.17).normalize(), cov), e2 = pw(V3(-0.2, 1, 0.33).addScaledVector(e1, -0.0).normalize(), cov, e1);
  e2.addScaledVector(e1, -e2.dot(e1)); if (e2.lengthSq() < 1e-6) e2.set(-e1.y, e1.x, 0); if (e2.lengthSq() < 1e-6) e2.set(0, 1, 0); e2.normalize();
  const e3 = V3(0, 0, 0).crossVectors(e1, e2).normalize();
  const PP = P.map((p) => [p.dot(e1), p.dot(e2), p.dot(e3)]);
  const cnt = {}; let Mm = 0; at.forEach((a) => { cnt[a.el] = (cnt[a.el] || 0) + 1; Mm += EL[a.el].m; });
  const order = ["C", "H"].filter((e) => cnt[e]).concat(Object.keys(cnt).filter((e) => e !== "C" && e !== "H").sort());
  const form = order.map((e) => e + (cnt[e] > 1 ? sub(cnt[e]) : "")).join("");
  const ext = Math.max(0.6, ...PP.map((p, i) => Math.hypot(p[0], p[1], p[2]) + EL[at[i].el].r));
  const res = { at: at.map((a) => a.el), P: PP, bd, nb, n, M: Mm, form, cnt, ext };
  MOLC.set(smi, res); return res;
}
// 3D бөмбөлөг-савхан загвар (InstancedMesh): set(smiles, хэмжээ) · draw(өнгө(i)?) · world(i, out)
function molView(X, parent, o = {}) {
  const g = new T.Group(); parent.add(g);
  const sp = imesh(X, new T.SphereGeometry(1, LOW() ? 14 : 20, LOW() ? 10 : 14), own(X, "#ffffff", { r: 0.32 }), o.na || 40, g);
  const cy = imesh(X, cylU(10), own(X, "#ffffff", { r: 0.4, m: 0.25 }), o.nb || 96, g, "#b8bec7");
  const A = new T.Vector3(), B = new T.Vector3(), A2 = new T.Vector3(), B2 = new T.Vector3(), pp = new T.Vector3(), Zv = new T.Vector3(0, 0, 1);
  let M = null, S = 0.4, colFn = null;
  const V = { g, get mol() { return M; }, get S() { return S; },
    set(smi, fit = 3.2, sMax = 0.42) { M = smi ? embed(smi) : null; if (M) S = Math.min(sMax, fit / (2 * M.ext)); V.draw(colFn); },
    draw(fn) {
      colFn = fn || null; const n = M ? M.n : 0;
      for (let i = 0; i < sp.count; i++) { if (i >= n) { hide(sp, i); continue; } const p = M.P[i], e = EL[M.at[i]]; put(sp, i, p[0] * S, p[1] * S, p[2] * S, e.r * S); tint(sp, i, (colFn && colFn(i)) || e.c); }
      let k = 0;
      if (M) for (const [i, j, od] of M.bd) {
        A.fromArray(M.P[i]).multiplyScalar(S); B.fromArray(M.P[j]).multiplyScalar(S); _v2.subVectors(B, A).normalize(); pp.crossVectors(_v2, Zv); if (pp.lengthSq() < 0.01) pp.crossVectors(_v2, UPV); pp.normalize();
        const offs = od === 2 ? [-0.12, 0.12] : od === 3 ? [-0.17, 0, 0.17] : [0], rr = (od === 1 || od === 1.5 ? 0.11 : 0.075) * S;
        for (const f of offs) { if (k >= cy.count) break; A2.copy(A).addScaledVector(pp, f * S); B2.copy(B).addScaledVector(pp, f * S); seg(cy, k++, A2, B2, rr); }
      }
      for (; k < cy.count; k++) hide(cy, k); U(sp); U(cy);
    },
    world(i, out) { const p = M.P[i]; out.set(p[0] * S, p[1] * S, p[2] * S); g.updateWorldMatrix(true, false); return g.localToWorld(out); },
  };
  return V;
}
// эргэдэг тавцан + молекул: {g, mv, lab, spin(dt)}
function turntable(X, x, z, y = 3) {
  X.tag(X.add(X.cyl(0.9, 1.0, 0.16, "#1f2937", { r: 0.4, seg: 40 }), x, 0, z), "Молекулын загварын эргэдэг тавцан");
  const rod = X.add(X.cyl(0.035, 0.035, y - 0.45, X.glass(), { seg: 8 }), x, 0.16, z); rod.renderOrder = 2;
  const piv = new T.Group(); piv.position.set(x, y, z); X.g.add(piv);
  const mv = molView(X, piv);
  return { piv, mv, spin(dt, on = true) { if (on) piv.rotation.y += dt * 0.45; } };
}

const M = {};

/* ======================= ester — этерификац, гидролиз, омгижилт, буцлах цэг ======================= */
M.ester = (X) => {
  const P = X.p;
  const ACID = { form: { M: 46.03, rho: 1.22 }, acet: { M: 60.05, rho: 1.049 }, but: { M: 88.11, rho: 0.96 }, sal: { M: 138.12, rho: 1.44 } };
  const ALC = { meoh: { M: 32.04, rho: 0.792, bp: 64.7 }, etoh: { M: 46.07, rho: 0.789, bp: 78.4 }, proh: { M: 60.1, rho: 0.803, bp: 97.2 },
    ipa: { M: 60.1, rho: 0.786, bp: 82.6 }, iam: { M: 88.15, rho: 0.81, bp: 131.1 }, octo: { M: 130.23, rho: 0.824, bp: 195 } };
  // [түлхүүр, хүчил, спирт, нэр, урвалжийн нэр, SMILES, M, ρ, t_буц °C, K (этерификац), омгижилтын k-ийн харьцаа, үнэр]
  const ES = [
    ["eac", "acet", "etoh", "Этил этаноат (этилацетат)", "цууны хүчил + этанол", "CCOC(C)=O", 88.11, 0.902, 77.1, 4.0, 1, "хумсны будаг арилгагч, лийрийн чихэр"],
    ["mac", "acet", "meoh", "Метил этаноат", "цууны хүчил + метанол", "COC(C)=O", 74.08, 0.932, 56.9, 5.2, 1.5, "цавуу, уусгагч"],
    ["pac", "acet", "proh", "Пропил этаноат", "цууны хүчил + пропан-1-ол", "CCCOC(C)=O", 102.13, 0.888, 101.5, 4.1, 0.85, "лийр"],
    ["ipac", "acet", "ipa", "2-пропил этаноат (изопропилацетат)", "цууны хүчил + пропан-2-ол", "CC(C)OC(C)=O", 102.13, 0.872, 88.6, 2.2, 0.3, "жимсний, уусгагч"],
    ["iam", "acet", "iam", "3-метилбутил этаноат (изоамилацетат)", "цууны хүчил + 3-метилбутан-1-ол", "CC(C)CCOC(C)=O", 130.19, 0.876, 142, 4.0, 0.8, "гадил (банана)"],
    ["oac", "acet", "octo", "Октил этаноат", "цууны хүчил + октан-1-ол", "CCCCCCCCOC(C)=O", 172.26, 0.87, 211, 4.0, 0.7, "жүрж (апельсин)"],
    ["ebu", "but", "etoh", "Этил бутаноат", "бутаны хүчил + этанол", "CCCC(=O)OCC", 116.16, 0.879, 121, 4.0, 0.6, "хан боргоцой (ананас)"],
    ["mbu", "but", "meoh", "Метил бутаноат", "бутаны хүчил + метанол", "CCCC(=O)OC", 102.13, 0.898, 102.8, 5.0, 0.9, "алим"],
    ["efo", "form", "etoh", "Этил метаноат (этилформиат)", "метаны хүчил + этанол", "CCOC=O", 74.08, 0.917, 54.3, 3.0, 15, "ром, бөөрөлзгөнө"],
    ["msal", "sal", "meoh", "Метил салицилат", "салицилын хүчил + метанол", "COC(=O)c1ccccc1O", 152.15, 1.174, 222, 3.0, 0.4, "гаултери (булчингийн тосон түрхлэг)"],
  ].map(([k, a, b, n, rg, smi, Mm, rho, bp, K, ks, sm]) => ({ k, a, b, n, rg, smi, M: Mm, rho, bp, K, ks, sm }));
  const EK = Object.fromEntries(ES.map((e) => [e.k, e]));
  // M ≈ 74 г/моль нэгдлүүд: [нэр, томьёо, M, t_буц °C (лавлах), μ, D, SMILES, H-холбоо]
  const BPT = [["Пентан", "C₅H₁₂", 72.15, 36.1, 0, "CCCCC", "туйлгүй, зөвхөн дисперсийн хүч"], ["Диэтилийн эфир", "C₂H₅–O–C₂H₅", 74.12, 34.6, 1.15, "CCOCC", "сул туйлт, молекул хооронд H-холбоогүй"],
    ["Метил этаноат", "CH₃COOCH₃", 74.08, 56.9, 1.72, "COC(C)=O", "туйлт C=O, H-холбоогүй"], ["Бутан-1-ол", "C₄H₉OH", 74.12, 117.7, 1.66, "CCCCO", "O–H — H-холбоо"],
    ["Пропаны хүчил", "C₂H₅COOH", 74.08, 141.2, 1.75, "CCC(=O)O", "–COOH — H-холбоот димер"]];
  const RX = { est: "Этерификац", hyd: "Хүчлийн гидролиз", sap: "Омгижилт (шүлтийн гидролиз)" }, SI = { est: 0, hyd: 1, sap: 2 };
  const E = () => EK[P.est] || ES[0], rq = () => +P.ratio, lim = () => Math.min(1, rq());
  const Tset = () => +P.T;
  const Tcap = () => (P.rx === "sap" ? 60 : P.rx === "hyd" ? Math.min(E().bp, 100) - 1 : Math.min(ALC[E().b].bp, E().bp) - 1);
  // омгижилт 60 °C-д хязгаарлагдсан усан уусмал (буцлахгүй) — буцлах дүрслэл зөвхөн этерификац, гидролизд
  const Tmix = () => Math.min(Tset(), Tcap()), boiling = () => S.run && P.rx !== "sap" && Tset() >= Tcap();
  const kE = () => (0.0003 + 0.0022 * +P.cat) * Math.exp((-50000 / RGAS) * (1 / (Tmix() + TK) - 1 / 351.15));
  const kS = () => 6.6 * E().ks * Math.exp((-47000 / RGAS) * (1 / (Tmix() + TK) - 1 / 298.15));
  const c0 = () => { const e = E(), a = ACID[e.a], b = ALC[e.b]; if (P.rx === "sap") return 0.05; if (P.rx === "hyd") return 1000 / (e.M / e.rho + rq() * 18.02); return 1000 / (a.M / a.rho + (rq() * b.M) / b.rho); };
  const cH = () => (P.rx === "sap" ? 0 : (+P.cat / 100) * 18.4);
  const ext = () => (P.rx === "est" ? 1 - S.a : 1 - S.e);
  function xeq() {
    const K = E().K, r = rq();
    if (P.rx === "sap") return 1;
    if (P.rx === "est") { if (P.dry) return null; if (Math.abs(K - 1) < 1e-9) return r / (1 + r) / lim(); return (K * (1 + r) - Math.sqrt(K * K * (1 + r) ** 2 - 4 * (K - 1) * K * r)) / (2 * (K - 1)) / lim(); }
    return (-(1 + r) + Math.sqrt((1 + r) ** 2 + 4 * (K - 1) * r)) / (2 * (K - 1)) / lim();
  }
  let seed = 1, S = {};
  function fresh() {
    const r = rq(); Object.assign(S, { t: 0, run: false, pts: [], V: null, X: null, K1: null, ks: [] });
    if (P.rx === "est") Object.assign(S, { a: 1, b: r, e: 0, w: 0, oh: 0 }); else if (P.rx === "hyd") Object.assign(S, { a: 0, b: 0, e: 1, w: r, oh: 0 }); else Object.assign(S, { a: 0, b: 0, e: 1, w: 0, oh: r });
    tA = 1;
  }
  function init() { S = { n: { est: 0, hyd: 0, sap: 0 }, Kx: null, KxE: null, hiY: 0, kx: null, kxE: null, sm: null, smX: 0, bpT: 20, bpOn: false, bpSeen: [], cnt: 0 }; fresh(); }
  function integ(dtm) {
    const nS = Math.max(1, Math.ceil(dtm / 0.1)), h = dtm / nS, K = E().K, c = c0();
    for (let i = 0; i < nS; i++) {
      if (P.rx === "sap") { const d = Math.min(kS() * c * S.e * S.oh * h, S.e, S.oh); S.e -= d; S.oh -= d; S.a += d; S.b += d; continue; }
      let d = kE() * c * (S.a * S.b - (S.e * S.w) / K) * h; d = d > 0 ? Math.min(d, S.a, S.b) : Math.max(d, -S.e, -S.w);
      S.a -= d; S.b -= d; S.e += d; S.w += d; if (P.dry && P.rx === "est") S.w = Math.max(0, S.w - 0.25 * S.w * h);
    }
    S.t += dtm;
  }

  /* ---- 3D ---- */
  const HX = -4.3, HZ = 0.2, TX = -1.55, TZ = 0.1, WX = 0.15, WZ = 1.75, BX = 2.0, BZ = 0.1, MX = 4.8, MZ = -0.5;
  const hp = X.hotplate({ color: "#f3f4f6" }); X.add(hp.g, HX, 0, HZ); X.tag(hp.g, "Халаагуур — дарж халаах / зогсоох", () => act("run"));
  const bath = X.vessel("beaker", { r: 0.95, h: 1.2, color: "#cfe8ff", op: 0.25, level: 0.55 }); X.add(bath.g, HX, hp.topY, HZ); X.tag(bath.g, "Усан халаагуур");
  const fl = X.vessel("rbf", { r: 0.5, color: "#f8fafc", op: 0.5, level: 0.42 }); X.add(fl.g, HX, hp.topY + 0.12, HZ); X.tag(fl.g, "Дугуй ёроолт колба — урвалын хольц (буцалгах чулуутай)", () => act("run"));
  const FT = hp.topY + 0.12 + fl.h;
  const cin = X.add(X.cyl(0.06, 0.06, 2.7, X.glass(), { seg: 12 }), HX, FT, HZ); cin.renderOrder = 2;
  const cj = X.add(X.cyl(0.2, 0.2, 1.9, own(X, "#bfe3ff", { op: 0.32, r: 0.1 }), { seg: 20 }), HX, FT + 0.45, HZ); X.tag(cj, "Буцалгах хөргүүр (Либих) — уур конденсацлагдаж колба руу эргэн урсана");
  X.add(X.tube([[HX + 0.2, FT + 0.6, HZ], [HX + 0.7, FT + 0.5, HZ + 0.3], [HX + 1.2, 0.3, HZ + 1.2]], 0.03, "#2563eb"));
  X.add(X.tube([[HX + 0.2, FT + 2.15, HZ], [HX + 0.8, FT + 2.3, HZ - 0.2], [HX + 1.3, 0.3, HZ - 1.1]], 0.03, "#60a5fa"));
  const ringM = own(X, "#ffffff", { e: "#e0f2fe", ei: 0.6, op: 0.0 }), vring = X.add(new T.Mesh(new T.TorusGeometry(0.075, 0.02, 6, 18), ringM), HX, FT + 0.9, HZ); vring.rotation.x = Math.PI / 2;
  const st1 = rodStand(X, 5.6); X.add(st1.g, HX, 0, HZ - 1.75); st1.arm(FT - 0.25, 1.75); st1.arm(FT + 1.3, 1.75);
  const th1 = thermo(X, 1.3, 120); th1.g.rotation.z = 0.18; X.add(th1.g, HX + 0.62, hp.topY + 0.2, HZ + 0.3); X.tag(th1.g, "Усан халаагуурын термометр");
  const fb = X.bubbles({ parent: fl.g, r: 0.25, y0: 0.15, y1: () => fl.y, size: 0.035, n: LOW() ? 14 : 26, speed: 1.2 });
  // титрлэлт
  X.add(X.box(1.3, 0.04, 1.3, "#f8fafc", { r: 0.7 }), TX, 0, TZ);
  const tf = X.vessel("flask", { r: 0.46, h: 1.05, color: "#f8fafc", op: 0.35, level: 0.3 }); X.add(tf.g, TX, 0.04, TZ); X.tag(tf.g, "Конус колба — 1.00 мл дээж + ус + фенолфталейн", () => act("tit"));
  const bur = X.vessel("burette", { r: 0.075, h: 4.2, color: "#eef6ff", op: 0.42, level: 1, marks: 50, every: 10, markLabels: (i) => 50 - i }); X.add(bur.g, TX, 1.5, TZ);
  X.tag(bur.g, "Бюретка 50 мл — NaOH 0.500 М (омгижилтод HCl 0.0500 М)", () => act("tit"));
  const st2 = rodStand(X, 6.2); X.add(st2.g, TX, 0, TZ - 1.05); st2.arm(4.6, 1.05);
  // ялгах: Na₂CO₃-ын уусмал + эфирийн давхарга
  const wb = X.vessel("beaker", { r: 0.5, h: 1.0, color: "#eef6ff", op: 0.3, level: 0.55 }); X.add(wb.g, WX, 0, WZ); X.tag(wb.g, "Na₂CO₃-ын ханасан уусмал — эфирийн давхарга дээрээ тогтоно", () => act("iso"));
  const layM = own(X, "#fde68a", { op: 0.7, r: 0.15 }), lay = X.cyl(0.43, 0.43, 1, layM, { seg: 28 }); lay.position.y = 0.6; lay.visible = false; wb.g.add(lay);
  const wbub = X.bubbles({ parent: wb.g, r: 0.3, y0: 0.08, y1: 0.58, size: 0.03, n: LOW() ? 10 : 20, speed: 0.9 });
  // буцлах цэгийн блок (M ≈ 74)
  const hp2 = X.hotplate({ color: "#e5e7eb" }); X.add(hp2.g, BX, 0, BZ); X.tag(hp2.g, "Буцлах цэгийн сорил — халаагуур", () => act("bp"));
  X.add(X.rbox(2.2, 0.5, 0.8, 0.05, "#b9c0c9", { m: 0.75, r: 0.35 }), BX, hp.topY, BZ);
  const bTubes = BPT.map((b, i) => { const v = X.vessel("tube", { r: 0.12, h: 1.05, color: "#f1f5f9", op: 0.45, level: 0.32 }); X.add(v.g, BX - 0.84 + i * 0.42, hp.topY + 0.12, BZ);
    X.tag(v.g, `${i + 1}. ${b[0]} (${b[1]}, M = ${b[2]} г/моль)`);
    const bb = X.bubbles({ parent: v.g, r: 0.05, y0: 0.06, y1: () => v.y, size: 0.022, n: LOW() ? 6 : 12, speed: 0.8 });
    const tl = X.text(String(i + 1), { w: 0.16, size: 60, color: "#0f172a" }); X.add(tl, BX - 0.84 + i * 0.42, hp.topY + 0.25, BZ + 0.41); return { v, bb }; });
  const th2 = thermo(X, 1.6, 160); X.add(th2.g, BX + 1.0, hp.topY + 0.3, BZ - 0.15); X.tag(th2.g, "Блокийн термометр");
  const leg = X.text(BPT.map((b, i) => `${i + 1}. ${b[0]}`).join("\n"), { w: 1.4, size: 40, color: "#0f172a", bg: "#f8fafc", bold: false }); X.add(leg, BX - 0.2, 2.2, BZ - 1.0);
  // урвалжийн лонх
  [["RCOOH", "#7c5a2b"], ["R′OH", "#0e7490"], ["H₂SO₄", "#7f1d1d"], ["NaOH", "#334155"], ["Na₂CO₃", "#4d7c0f"]].forEach(([l, c], i) => X.add(X.bottle({ label: l, color: c, h: 0.9, r: 0.26 }), -6.4 + i * 0.6, 0, -2.75));
  const tt = turntable(X, MX, MZ, 3.0);
  const lbF = X.label("", [HX, FT + 2.7, HZ], { cls: "big" }), lbB = X.label("", [BX + 1.0, 0.2, BZ + 0.85]), lbM = X.label("", [MX, 4.7, MZ]);

  /* ---- үйл ажиллагаа ---- */
  let tA = 1, isoK = 1, lastBp = -1;
  const K = seqr();
  function molShow() {
    const m = P.mol === "ether" ? ["Диэтилийн эфир C₂H₅–O–C₂H₅", "CCOCC", "μ = 1.15 D · 34.6 °C"] : P.mol === "alc" ? ["Бутан-1-ол (изомер спирт)", "CCCCO", "μ = 1.66 D · 117.7 °C"] : [E().n, E().smi,
      `M = ${nf(E().M, 2)} · ${nf(E().bp, 1)} °C`];
    tt.mv.set(m[1], 3.0); const mm = tt.mv.mol; lbM.set(`${m[0].split(" (")[0]} · ${mm ? mm.form : ""} · ${m[2]}`);
  }
  function chart() {
    if (P.cv === "bp") { X.chartCfg({ x: "Нэгдэл (M ≈ 74 г/моль)", y: "Буцлах цэг, °C", lines: [] });
      X.bars(BPT.map((b, i) => [b[0].split(" ")[0], S.bpSeen.includes(i) ? +(b[3] + 0.3 * hg(seed, 50 + i)).toFixed(1) : 0, ["#94a3b8", "#0ea5e9", "#f59e0b", "#16a34a", "#e11d48"][i]])); return; }
    X.bars(null); const xq = xeq();
    X.chartCfg({ x: "t, мин", y: "Хувирал, %", yr: [0, 100], lines: xq != null ? [{ y: +(100 * Math.min(1, xq)).toFixed(1), n: "Тэнцвэр (онол)", c: "#64748b" }] : [] });
  }
  function titrate() {
    const k = S.cnt++, c = c0(), nz = 0.02 * hg(seed, 100 + k); let V, x;
    if (P.rx === "sap") { V = Math.max(0, (S.oh * c * 10) / 0.05 + nz); x = rq() - (V * 0.05) / 10 / c; }
    else { const bl = (2 * cH()) / 0.5; V = Math.max(0, (S.a * c + 2 * cH()) / 0.5 + nz); const am = Math.max(0, ((V - bl) * 0.5) / c); x = P.rx === "est" ? 1 - am : am; }
    x = clamp(x, 0, lim()); const Xp = (100 * x) / lim(); let Kp = null, note = "";
    if (P.rx === "est" && !P.dry && x > 0.02 && 1 - x > 1e-4 && rq() - x > 1e-4) Kp = (x * x) / ((1 - x) * (rq() - x));
    if (P.rx === "hyd" && x > 0.02) Kp = ((1 - x) * (rq() - x)) / (x * x);
    if (P.rx === "sap" && S.t > 0.05 && x > 0.05 && x < lim() * 0.985) { const cE = (1 - x) * c, cO = (rq() - x) * c;
      const kk = Math.abs(rq() - 1) < 1e-6 ? (1 / cO - 1 / c) / S.t : Math.log(cO / (cE * rq())) / ((rq() - 1) * c * S.t);
        if (Number.isFinite(kk) && kk > 0) { S.ks.push(kk); if (S.ks.length > 20) S.ks.shift(); S.kx = S.ks.reduce((a, b) => a + b, 0) / S.ks.length; S.kxE = E().k; } }
    const pv = S.pts.length ? S.pts[S.pts.length - 1] : null, xq = xeq();
    S.pts.push([r4(S.t), r4(Xp)]); if (S.pts.length > 40) S.pts.shift();
    S.V = V; S.X = Xp; S.K1 = Kp; S.n[P.rx]++;
    // тэнцвэр: ≥ 5 мин зайтай 2 дээжийн зөрүү < 1.5% ба онолын тэнцвэрийн хувирлаас ≤ 3% (удаан урвалын «тогтворжилт»-ыг тэнцвэр гэж үзэхгүй)
    if (P.rx === "est" && !P.dry && pv && S.t - pv[0] >= 5 && Math.abs(Xp - pv[1]) < 1.5 && S.t >= 30 && Kp != null && xq != null &&
      Math.abs(Xp - 100 * Math.min(1, xq)) <= 3) { S.Kx = Kp; S.KxE = E().k; note = "тэнцвэр"; X.step(2); }
    if (P.rx === "est" && (rq() >= 2 || P.dry)) { S.hiY = Math.max(S.hiY, Xp); if (Xp >= 75) X.step(2); }
    if (P.rx !== "est" && S.n[P.rx] >= 3) X.step(3);
    X.plot(SI[P.rx], +S.t.toFixed(1), +Xp.toFixed(1));
    const cond = `${E().n.split(" (")[0]} · ${RX[P.rx]} · ${P.rx === "est" ? "спирт" : P.rx === "hyd" ? "ус" : "NaOH"}:${rq()} · ` +
      `${P.rx === "sap" ? "" : +P.cat + "% H₂SO₄ · "}${nf(Tmix(), 0)} °C${P.dry && P.rx === "est" ? " · ус зайлуулсан" : ""}`;
    X.row(["Титрлэлт", cond, +S.t.toFixed(1), `${nf(V, 2)} мл ${P.rx === "sap" ? "HCl" : "NaOH"}`, +Xp.toFixed(1),
      P.rx === "sap" ? (S.kx != null ? `k ≈ ${nf(S.kx, 2)} л/(моль·мин)` : "k — дараагийн дээжээр")
        : Kp != null ? `K′ = ${nf(Kp, 2)}${note ? " (тэнцвэр)" : ""}` : P.dry && P.rx === "est" ? "ус зайлуулсан — K тооцохгүй" : "—"]);
    X.step(1); tA = 0;
  }
  function isolate() {
    if (P.rx !== "est") return X.note(P.rx === "sap" ? "Омгижилтын дараа эфир задарч карбоксилат + спирт болсон — үнэр бараг алга. Этерификацын колбоос ялгана." : "Гидролизийн колбонд эфир багасаж байна — " +
      "этерификацын бүтээгдэхүүнийг ялгана", true);
    const Xn = (100 * ext()) / lim(); if (Xn < 15) return X.note(`Хувирал ${nf(Xn, 0)}% — эфир хэт бага, халаалтаа үргэлжлүүл`, true);
    S.sm = E().k; S.smX = r4(Xn); isoK = 0; X.step(4);
    X.row(["Ялгах", `${E().n} — Na₂CO₃-д цутгав`, +S.t.toFixed(1), "дээд давхарга (эфир), CO₂↑", +Xn.toFixed(1), `Үнэр: ${E().sm}`]);
    X.note(`Үнэр (гараар сэвж үнэрлэв): ${E().sm}`);
  }
  function bpStart() { S.bpOn = true; S.bpT = 20; S.bpSeen = []; lastBp = -1; X.note("Блокийг 9 °C/с хурдаар халааж байна — буцалж эхлэх температурыг тэмдэглэнэ"); if (P.cv === "bp") chart(); }
  function act(k) {
    if (k === "run") { S.run = !S.run; X.act("run", { n: S.run ? "Халаалтыг зогсоох" : "Халааж эхлүүлэх", on: S.run }); if (S.run) X.step(0); return; }
    if (k === "tit") return titrate();
    if (k === "iso") return isolate();
    if (k === "bp") return bpStart();
    if (k === "new") { fresh(); X.plotSet(SI[P.rx], []); X.act("run", { n: "Халааж эхлүүлэх", on: false }); X.note("Шинэ колба: урвалжуудыг дахин хэмжиж хийв"); return; }
    if (k === "chk") return summary();
  }
  function summary() {
    // K′ ба k-г хэмжсэн үеийн эфиртэй (S.KxE, S.kxE) харьцуулна — дараа нь эфир сольсон ч үнэлгээ өөрчлөгдөхгүй
    const eK = (S.KxE && EK[S.KxE]) || E(), eS = (S.kxE && EK[S.kxE]) || E(), Kr = eK.K, okK = S.Kx != null && S.KxE != null && Math.abs(S.Kx / Kr - 1) <= 0.25;
    const k25 = 6.6 * eS.ks, bpAll = S.bpSeen.length === BPT.length, nm = (e) => esc(e.n.split(" (")[0]);
    const c = [[15, S.n.est >= 4, `Этерификацын ≥ 4 титрлэлт (${S.n.est})`],
      [15, S.Kx != null, "Тэнцвэрт хүрсэн (≥ 5 мин зайтай 2 дээжийн зөрүү < 1.5%, t ≥ 30 мин, онолын тэнцвэрээс ≤ 3%)"],
      [15, okK, `K′ = ${nf(S.Kx, 2)}${S.Kx != null ? ` (${nm(eK)})` : ""} ↔ лавлах K ≈ ${nf(Kr, 1)} (±25%)`],
      [10, S.hiY >= 75, `Спиртийн илүүдэл / ус зайлуулалтаар гарц ≥ 75% (${nf(S.hiY, 0)}%)`],
      [10, S.n.hyd >= 3, `Хүчлийн гидролиз ≥ 3 цэг (${S.n.hyd})`],
      [10, S.n.sap >= 3 && S.kx != null, `Омгижилт ≥ 3 цэг, k = ${nf(S.kx, 2)} л/(моль·мин)${S.kx != null ? ` — ${nm(eS)}` : ""} (25 °C-д ≈ ${nf(k25, 1)})`],
      [10, !!S.sm, `Эфирийг ялгаж үнэрлэсэн${S.sm ? ": " + esc(EK[S.sm].sm) : ""}`], [15, bpAll, "M ≈ 74 нэгдлийн буцлах цэг (5 бодис)"]];
    const sc = c.reduce((a, [w, b]) => a + (b ? w : 0), 0); X.step(5);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${c.map(([w, b, t]) => `${ok(b)} ${t} — ${b ? w : 0}/${w}`).join("<br>")}<br>` +
      `Этерификац тэнцвэрийн урвал: 1:1 үед онолын хувирал ${nf(100 * ((4 * 2 - Math.sqrt(64 - 48)) / 6), 0)}% (K = 4); спиртийн илүүдэл эсвэл ус зайлуулахад Ле Шательегийн зарчмаар баруун тийш шилжинэ. ` +
      `Хүчлийн гидролиз нь мөн тэр тэнцвэр (нөгөө талаас), харин омгижилт RCOOR′ + OH⁻ → RCOO⁻ + R′OH буцахгүй (карбоксилат ион) тул бүрэн явагдана.` +
      (bpAll ? ` Буцлах цэг: ${BPT.map((b) => `${b[0]} ${b[3]} °C`).join(", ")} — энгийн эфирт O–H байхгүй тул молекул хооронд H-холбоо үүсэхгүй, ` +
        "буцлах цэг нь ижил масстай пентантай ойр; спирт ба хүчил H-холбоотой." : ""));
    return sc;
  }

  /* ---- дүрслэл ---- */
  const g10 = gate(10);
  function render(dt) {
    const on = S.run, Tb = Tset();
    hp.set(on ? clamp((Tb - 20) / 80, 0.12, 1) : 0); th1.set(on ? Tmix() : 22);
    const bo = boiling(); fb.set(bo ? 0.7 : 0); ringM.opacity = bo ? 0.85 : 0; vring.position.y = FT + 0.8 + (bo ? 0.12 * Math.sin(performance.now() / 400) : 0);
    fl.setColor(P.rx === "sap" ? "#eef2ff" : mix("#f8fafc", "#fef3c7", ext() * 0.6), 0.5);
    tA = Math.min(1, tA + dt / 1.6); const V = S.V ?? 0;
    bur.setLevel(1 - (clamp(V, 0, 50) / 50) * ease(tA));
    const endC = P.rx === "sap" ? "#f8fafc" : "#f9a8d4", baseC = P.rx === "sap" ? "#f9a8d4" : "#f8fafc";
    tf.setColor(S.V == null ? "#f8fafc" : tA < 0.85 ? baseC : endC, 0.42); tf.setLevel(S.V == null ? 0.25 : 0.25 + 0.2 * ease(tA) * clamp(V / 25, 0, 1));
    isoK = Math.min(1, isoK + dt / 2.2); lay.visible = !!S.sm; if (S.sm) lay.scale.y = 0.02 + 0.16 * (S.smX / 100) * ease(isoK); wbub.set(S.sm && isoK < 1 ? 1 - isoK : 0);
    hp2.set(S.bpOn ? 0.9 : S.bpT > 25 ? 0.25 : 0); th2.set(S.bpT); bTubes.forEach((b, i) => b.bb.set(S.bpT >= BPT[i][3] ? 0.8 : 0));
    tt.spin(dt, true);
    if (g10(dt)) { lbF.set(`${RX[P.rx]} · t = ${nf(S.t, 0)} мин · ${nf(on ? Tmix() : 22, 0)} °C${bo ? " (буцалж байна)" : ""}`); lbB.set(`Блок ${nf(S.bpT, 0)} °C`); }
  }
  function bpTick(dt) {
    if (!S.bpOn) return; S.bpT = Math.min(150, S.bpT + 9 * dt);
    BPT.forEach((b, i) => { if (S.bpT >= b[3] && !S.bpSeen.includes(i)) { S.bpSeen.push(i); const tm = b[3] + 0.3 * hg(seed, 50 + i);
      X.row(["Буцлах цэг", `${b[0]} (${b[1]}, M = ${b[2]})`, "—", `${nf(tm, 1)} °C`, "—", `μ = ${nf(b[4], 2)} D; ${b[6]}`]); if (P.cv === "bp") chart(); } });
    if (S.bpT >= 150 && S.bpSeen.length === BPT.length) { S.bpOn = false; X.step(5); X.note("Бүх 5 бодис буцаллаа — дараалал: эфир ≈ пентан < нийлмэл эфир < спирт < хүчил"); }
  }

  const I = {
    title: "Нийлмэл ба энгийн эфир: этерификацын тэнцвэр, гидролиз, омгижилт, буцлах цэг",
    goal: "Карбоны хүчил ба спиртээс H₂SO₄-ийн катализаар <b>нийлмэл эфир (R–CO–O–R′)</b> нийлэгжүүлж, дээжийг NaOH-аар титрлэн <b>хувирал ба тэнцвэрийн тогтмол K</b>-г тодорхойлох; " +
      "спиртийн илүүдэл ба ус зайлуулалтаар <b>гарцыг</b> нэмэх; <b>хүчлийн гидролиз</b> ба буцахгүй <b>омгижилтыг</b> харьцуулах; эфирийг ялгаж <b>үнэрийг</b> тодорхойлох; " +
      "<b>энгийн эфир (R–O–R′)</b>-ийн туйлшрал ба буцлах цэгийг ижил масстай спирт, хүчил, нийлмэл эфиртэй харьцуулах.",
    kit: ["Дугуй ёроолт колба 100 мл, буцалгах хөргүүр (Либих), буцалгах чулуу", "Усан халаагуур, соронзон халаагуур, термометр", "Карбоны хүчил, спирт, конц. H₂SO₄ (катализатор), молекул шигшүүр 3Å",
      "Бюретка 50 мл, NaOH 0.500 М, HCl 0.0500 М, фенолфталейн, пипетк 1 ба 10 мл, мөстэй ус", "Na₂CO₃-ын ханасан уусмал, химийн аяга", "Буцлах цэгийн хөнгөн цагаан блок, 5 хуруу шил, термометр 0–160 °C",
      "Молекулын загвар (эргэдэг тавцан)"],
    theory: "<p><b>Этерификац:</b> RCOOH + R′OH ⇌ RCOOR′ + H₂O, K = [эфир][H₂O]/([хүчил][спирт]). Анхдагч спирт ба цууны хүчилд K ≈ 4 (Бертло — лавлах), бусад эфирийн K — <i>сургалтын утга</i>. " +
      "1:1 үед тэнцвэрийн хувирал x = 2/3; спиртийн илүүдэл n:1 эсвэл усыг зайлуулахад тэнцвэр баруун тийш шилжинэ. H₂SO₄ хурдыг нэмэгдүүлэх боловч K-г өөрчлөхгүй; температур хурдыг нэмнэ (Eₐ ≈ 50 кДж/моль " +
      "— сургалтын).</p>" +
      "<p><b>Хувирлыг титрлэлтээр:</b> 1.00 мл дээжийг мөстэй усанд хөргөж NaOH 0.500 М-аар титрлэнэ: V = (c<sub>хүчил</sub> + 2c<sub>H₂SO₄</sub>)·1 мл / 0.500 М. Катализаторын хэсгийг (хоосон туршилт " +
      "V<sub>бл</sub>) хасаж " +
      "x = 1 − (V − V<sub>бл</sub>)/(V₀ − V<sub>бл</sub>); K′ = x²/((1 − x)(n − x)).</p>" +
      "<p><b>Гидролиз:</b> RCOOR′ + H₂O ⇌ RCOOH + R′OH (H⁺) — мөн тэр тэнцвэр, 1:1 үед ердөө ⅓ хувирна. <b>Омгижилт</b> RCOOR′ + OH⁻ → RCOO⁻ + R′OH буцахгүй, 2-р эрэмбийн: " +
      "1/[OH⁻] − 1/[OH⁻]₀ = kt (тэнцүү концентрацид); этил этаноатад k(25 °C) ≈ 0.11 л·моль⁻¹·с⁻¹ = 6.6 л·моль⁻¹·мин⁻¹ (лавлах), бусад эфирт — сургалтын.</p>" +
      "<p><b>Энгийн эфир R–O–R′:</b> C–O–C өнцөг ≈ 110°, μ ≈ 1.15 D (диэтилийн эфир) — сул туйлт; O–H байхгүй тул өөр хоорондоо H-холбоо үүсгэхгүй → буцлах цэг (34.6 °C) нь изомер бутан-1-олоос (117.7 °C) " +
      "хамаагүй бага, " +
      "пентантай (36.1 °C) ойролцоо. Нийлмэл эфир мөн H-холбоогүй, харин C=O туйлт. Буцлах цэг, μ — лавлах утга.</p>",
    safety: "Хамгаалах шил, бээлий; конц. H₂SO₄-ийг спиртэд аажмаар, сэгсрэн дусаана (ус руу хүчил — эсрэгээр нь хэзээ ч биш). Спирт, эфир шатамхай — задгай галгүй, зөвхөн усан халаагуур/цахилгаан халаагуураар, " +
      "буцалгах хөргүүрийн усыг доороос нь оруулна, буцалгах чулуу заавал. Диэтилийн эфир маш дэгдэмхий, хэт исэл үүсгэдэг — татах шүүгээнд. Үнэрийг шууд биш, гараар сэвж үнэрлэнэ. NaOH идэмхий.",
    steps: ["Эфир, урвал, харьцаа, H₂SO₄, температурыг сонгоод «Халааж эхлүүлэх»", "5–15 минут тутам «Дээж авч титрлэх» — NaOH-ын эзлэхүүнээс хувирал, K′-г тооцно",
      "Хувирал тогтворжтол (тэнцвэр) хэмжиж K′-г лавлах утгатай харьцуул; спиртийн илүүдэл эсвэл ус зайлуулахаар гарцыг ≥ 75% болго",
      "«Шинэ колба» — хүчлийн гидролиз ба омгижилтыг ажиллуулж хувирлын муруйг харьцуул", "«Ялгах, үнэрлэх» — Na₂CO₃-д эфирийн давхаргыг ялгаж үнэрийг тодорхойл",
      "«Буцлах цэгийн сорил» — M ≈ 74 г/моль 5 бодисыг харьцуулаад «Дүгнэлт»"],
    params: [
      { k: "est", n: "Нийлмэл эфир (хүчил + спирт)", opts: ES.map((e) => [e.k, `${e.n.split(" (")[0]} — ${e.rg}`]), v: "eac" },
      { k: "rx", n: "Урвал", opts: [["est", "Этерификац (хүчил + спирт)"], ["hyd", "Хүчлийн гидролиз (эфир + ус, H₂SO₄)"], ["sap", "Омгижилт (эфир + NaOH, усан уусмал)"]], v: "est" },
      { k: "ratio", n: "Харьцаа: спирт / ус / NaOH : 1", u: "моль", min: 0.5, max: 5, step: 0.5, v: 1 },
      { k: "cat", n: "Конц. H₂SO₄ (катализатор)", u: "% эзлэх.", min: 0, max: 5, step: 0.5, v: 3 },
      { k: "T", n: "Халаагуурын температур", u: "°C", min: 20, max: 100, step: 1, v: 85 },
      { k: "dry", n: "Усыг зайлуулах (молекул шигшүүр)", bool: true, v: false },
      { k: "mol", n: "3D загвар", opts: [["prod", "Бүтээгдэхүүн — нийлмэл эфир R–CO–O–R′"], ["ether", "Диэтилийн эфир R–O–R′"], ["alc", "Бутан-1-ол (эфирийн изомер спирт)"]], v: "prod" },
      { k: "cv", n: "График", opts: [["conv", "Хувирал – хугацаа"], ["bp", "Буцлах цэг (M ≈ 74)"]], v: "conv" },
    ],
    actions: [{ k: "run", n: "Халааж эхлүүлэх", icon: "fire", pri: true }, { k: "tit", n: "Дээж авч титрлэх", icon: "drop" }, { k: "iso", n: "Ялгах, үнэрлэх", icon: "eye" },
      { k: "bp", n: "Буцлах цэгийн сорил", icon: "timer" }, { k: "new", n: "Шинэ колба", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, мин", y: "Хувирал, %", type: "both", yr: [0, 100], series: [{ n: "Этерификац", c: "#2563eb" }, { n: "Хүчлийн гидролиз", c: "#e11d48" }, { n: "Омгижилт", c: "#16a34a" }] },
    cols: ["Ажил", "Бодис / нөхцөл", "t, мин", "Хэмжсэн", "Хувирал, %", "K′ / k / тайлбар"],
    view: { pos: [0.2, 7.0, 15.8], target: [0.2, 1.9, -0.2] },
    reset() { K.clear(); seed = newSeed(); init(); tA = 1; isoK = 1; X.act("run", { n: "Халааж эхлүүлэх", on: false }); X.result(null); molShow(); chart(); render(0); },
    onParam(k) {
      if (k === "est" || k === "rx" || k === "ratio") { if (S.t > 0 || S.pts.length) X.note("Найрлага өөрчлөгдсөн — шинэ колба бэлтгэв"); fresh(); X.plotSet(SI[P.rx], []);
        X.act("run", { n: "Халааж эхлүүлэх", on: false }); }
      if (k === "est" || k === "mol") molShow();
      chart();
    },
    onAction: (k, down) => { if (down !== false) act(k); },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); K.run(dt); if (S.run) integ(dt * (P.rx === "sap" ? 0.6 : 3)); bpTick(dt); render(dt); },
    read() {
      const xq = xeq();
      return [["Урвал", RX[P.rx]], ["Хугацаа", nf(S.t, 1), "мин"], ["Хольцын температур", nf(S.run ? Tmix() : 22, 0), "°C"],
        ["Сүүлийн титрлэлт", S.V == null ? "—" : nf(S.V, 2), P.rx === "sap" ? "мл HCl" : "мл NaOH"], ["Хувирал (хэмжсэн)", nf(S.X, 1), "%"],
        P.rx === "sap" ? ["k (хэмжсэн)", nf(S.kx, 2), "л/(моль·мин)"] : ["K′ (хэмжсэн)", nf(S.K1, 2)],
        ["Тэнцвэрийн хувирал (онол)", xq == null ? "≈100 (ус зайлуулсан)" : nf(100 * Math.min(1, xq), 1), xq == null ? "" : "%"], ["Үнэр", S.sm ? EK[S.sm].sm : "—"], ["Блокийн T", nf(S.bpT, 0), "°C"]];
    },
    busy: () => S.run || S.bpOn || K.busy(),
    snap: () => ({ seed, t: r4(S.t), run: S.run, a: r6(S.a), b: r6(S.b), e: r6(S.e), w: r6(S.w), oh: r6(S.oh), pts: S.pts, n: S.n, V: S.V == null ? null : r4(S.V), X: S.X == null ? null : r4(S.X),
      K1: S.K1 == null ? null : r4(S.K1), Kx: S.Kx == null ? null : r4(S.Kx), KxE: S.KxE, hiY: r4(S.hiY), kx: S.kx == null ? null : r4(S.kx), kxE: S.kxE, ks: S.ks.map(r4), sm: S.sm,
        smX: S.smX, bpT: r4(S.bpT), bpOn: S.bpOn, bpSeen: S.bpSeen, cnt: S.cnt }),
    load(s) {
      if (!s || typeof s !== "object") return; K.clear();
      seed = int(s.seed, 1, 4294967295, seed); const nn = (v) => (v == null ? null : num(v, -1e6, 1e6, 0));
      S.t = num(s.t, 0, 1e5, 0); S.run = !!s.run; S.a = num(s.a, 0, 10, 0); S.b = num(s.b, 0, 10, 0); S.e = num(s.e, 0, 10, 0); S.w = num(s.w, 0, 10, 0); S.oh = num(s.oh, 0, 10, 0);
      S.pts = arr(s.pts, 40).filter(Array.isArray).map((p) => [num(p[0], 0, 1e5, 0), num(p[1], 0, 100, 0)]);
      const n0 = s.n && typeof s.n === "object" ? s.n : {}; S.n = { est: int(n0.est, 0, 1e4, 0), hyd: int(n0.hyd, 0, 1e4, 0), sap: int(n0.sap, 0, 1e4, 0) };
      S.V = nn(s.V); S.X = nn(s.X); S.K1 = nn(s.K1); S.Kx = nn(s.Kx); S.hiY = num(s.hiY, 0, 100, 0); S.kx = nn(s.kx); S.ks = arr(s.ks, 20).map((v) => num(v, 0, 1e4, 0));
      const ek = (v) => (typeof v === "string" && Object.hasOwn(EK, v) ? v : null); S.KxE = ek(s.KxE); S.kxE = ek(s.kxE);
      if (S.KxE == null) S.Kx = null; if (S.kxE == null) S.kx = null;
      S.sm = typeof s.sm === "string" && Object.hasOwn(EK, s.sm) ? s.sm : null; S.smX = num(s.smX, 0, 100, 0); S.bpT = num(s.bpT, 20, 150, 20); S.bpOn = !!s.bpOn;
      S.bpSeen = [...new Set(arr(s.bpSeen, BPT.length).map((v) => int(v, 0, BPT.length - 1, 0)))]; S.cnt = int(s.cnt, 0, 1e5, 0);
      tA = 1; isoK = 1; X.act("run", { n: S.run ? "Халаалтыг зогсоох" : "Халааж эхлүүлэх", on: S.run }); molShow(); chart(); render(0);
    },
    dispose() {},
  };
  return I;
};

/* ======================= carb — алдегид, кетоныг 2,4-ДНФГ, Толленс, Фелингийн сорил ба хайлах цэгээр таних ======================= */
M.carb = (X) => {
  const P = X.p, NS = 5;
  // dn — 2,4-ДНФ-гидразоны тунадасны өнгө, mp — түүний хайлах цэг (лавлах, эх сурвалжаас хамааран ±2 °C)
  const CB = {
    eth: { n: "Этаналь", tr: "ацетальдегид", f: "CH₃CHO", smi: "CC=O", cl: "алдегид", tol: 1, feh: 1, dn: "#f3b425", dc: "шар улбар", mp: 168 },
    prop: { n: "Пропаналь", tr: "пропионы альдегид", f: "C₂H₅CHO", smi: "CCC=O", cl: "алдегид", tol: 1, feh: 1, dn: "#f4bd2a", dc: "шар улбар", mp: 155 },
    buta: { n: "Бутаналь", tr: "тосны альдегид", f: "C₃H₇CHO", smi: "CCCC=O", cl: "алдегид", tol: 1, feh: 1, dn: "#f2c230", dc: "шар", mp: 123 },
    benz: { n: "Бензальдегид", tr: "үнэрт альдегид", f: "C₆H₅CHO", smi: "O=Cc1ccccc1", cl: "үнэрт алдегид", tol: 1, feh: 0, dn: "#e8590c", dc: "улаан улбар", mp: 237 },
    acet: { n: "Пропанон", tr: "ацетон", f: "CH₃COCH₃", smi: "CC(C)=O", cl: "кетон", tol: 0, feh: 0, dn: "#f5b223", dc: "шар улбар", mp: 126 },
    bnon: { n: "Бутанон", tr: "метил этил кетон", f: "CH₃COC₂H₅", smi: "CCC(C)=O", cl: "кетон", tol: 0, feh: 0, dn: "#f2a71b", dc: "шар улбар", mp: 115 },
    pen3: { n: "Пентан-3-он", tr: "диэтил кетон", f: "C₂H₅COC₂H₅", smi: "CCC(=O)CC", cl: "кетон", tol: 0, feh: 0, dn: "#f2a71b", dc: "шар улбар", mp: 156 },
    cyc: { n: "Циклогексанон", tr: "цикл кетон", f: "C₆H₁₀O", smi: "O=C1CCCCC1", cl: "цикл кетон", tol: 0, feh: 0, dn: "#f0b429", dc: "шар", mp: 162 },
    etoh: { n: "Этанол", tr: "этилийн спирт — карбонилгүй", f: "C₂H₅OH", smi: "CCO", cl: "спирт (карбонилгүй)", tol: 0, feh: 0, dn: null, dc: "", mp: null },
  };
  const keys = Object.keys(CB), RG = [["dn", "2,4-ДНФГ (Брэдийн урвалж)", "ДНФГ"], ["tol", "Толленсын урвалж [Ag(NH₃)₂]⁺, 60 °C", "Толленс"], ["feh", "Фелингийн урвалж (A + B), буцалж буй ус", "Фелинг"]];
  // нэршлийн дасгал: [SMILES, ОУ-ын (IUPAC) нэр, уламжлалт нэр]
  const NM = [["C=O", "Метаналь", "формальдегид"], ["CC(C)C=O", "2-Метилпропаналь", "изобутиральдегид"], ["CCCCC=O", "Пентаналь", "валерийн альдегид"],
    ["CCC(C)C=O", "2-Метилбутаналь", ""], ["CC=CC=O", "Бут-2-еналь", "кротоны альдегид"], ["CCCC(C)=O", "Пентан-2-он", "метил пропил кетон"],
    ["CC(C)C(C)=O", "3-Метилбутан-2-он", "метил изопропил кетон"], ["CC(C)CC(C)=O", "4-Метилпентан-2-он", "метил изобутил кетон"],
    ["CCCCC(C)=O", "Гексан-2-он", "метил бутил кетон"], ["O=C1CCCC1", "Циклопентанон", ""], ["CC(=O)c1ccccc1", "1-Фенилэтан-1-он", "ацетофенон"]];
  const NQ = 4, NMO = NM.map((m, i) => [String(i), m[1]]).sort((a, b) => a[1].localeCompare(b[1], "mn"));
  const pos = (k) => (CB[k].dn ? 1 : 0);
  const res = (k, r) => r === 0 ? pos(k) : r === 1 ? CB[k].tol : CB[k].feh;
  function obs(k, r) {
    const c = CB[k], p = res(k, r);
    if (r === 0) return p ? [`${c.dc} талст тунадас`, "C=O бүлэг байна (алдегид эсвэл кетон)"] : ["тунадасгүй, улбар шар уусмал", "карбонил бүлэггүй"];
    if (r === 1) return p ? ["мөнгөн толь (Ag↓) хананд", "–CHO (алдегид) байна"] : ["өөрчлөлтгүй, тунгалаг", "алдегид биш (кетон эсвэл карбонилгүй)"];
    return p ? ["хөх → тоосгон улаан тунадас (Cu₂O↓)", "алифат алдегид"] : ["хөх хэвээр", "кетон, үнэрт алдегид эсвэл карбонилгүй"];
  }
  let seed = 1, ord = keys.slice(0, NS), cell = [], mpv = [], gs = [], mpOn = -1, mpT = 20, chk = null, nmOrd = [0, 1, 2, 3], nmI = 0, nmRes = [];
  const idx = () => clamp((+P.s || 1) - 1, 0, NS - 1), ri = () => Math.max(0, RG.findIndex((r) => r[0] === P.rg));
  const mpObs = (i) => CB[ord[i]].mp + 0.7 * hg(seed, 10 + i);

  /* ---- 3D ---- */
  const GX = -0.7, CX = (i) => GX + (i - 2) * 0.66, RZ = (r) => 0.7 - r * 0.7, TY = 0.12;
  X.tag(X.add(X.rbox(3.7, 0.1, 2.3, 0.04, "#e2e8f0", { r: 0.6 }), GX, 0, 0), "Сорилын тавиур: багана — дээж 1–5, мөр — ДНФГ / Толленс / Фелинг");
  X.add(X.box(3.7, 0.05, 2.3, own(X, "#cbd5e1", { op: 0.2 })), GX, 0.3, 0); [-1, 1].forEach((s) => X.add(X.box(0.08, 0.39, 2.3, "#cbd5e1"), GX + s * 1.81, 0, 0));
  RG.forEach((r, j) => { const t = X.text(r[2], { w: 0.62, size: 44, color: "#0f172a", bg: "#f8fafc" }); X.add(t, GX - 2.25, 0.5, RZ(j)); t.rotation.y = 0.3; });
  for (let i = 0; i < NS; i++) X.add(X.text(String(i + 1), { w: 0.17, size: 60, color: "#0f172a" }), CX(i), 0.22, 1.2);
  const tubes = [];
  for (let i = 0; i < NS; i++) { tubes[i] = []; for (let r = 0; r < 3; r++) {
    const v = X.vessel("tube", { r: 0.15, h: 1.25, color: "#e0f2fe", op: 0.45, level: 0.3 }); X.add(v.g, CX(i), TY, RZ(r));
    X.tag(v.g, `Дээж ${i + 1} — ${RG[r][2]} — дарж сонгох`, () => { X.setParam("s", String(i + 1)); X.setParam("rg", RG[r][0]); onParam("s"); });
    const pm = own(X, "#f5b223", { r: 0.95 }), pp = X.cyl(0.11, 0.08, 1, pm, { seg: 14 }); pp.position.y = 0.04; pp.visible = false; v.g.add(pp);
    const mm = own(X, "#d1d5db", { m: 1, r: 0.12, op: 0, side: true }), mir = X.cyl(0.134, 0.134, 0.6, mm, { open: true, seg: 20 }); mir.position.y = 0.05; mir.visible = false; v.g.add(mir);
    tubes[i][r] = { v, pm, pp, mm, mir };
  } }
  const home = (i, r) => [CX(i), TY, RZ(r)];
  for (let i = 0; i < NS; i++) { const b = X.bottle({ label: String(i + 1), color: "#9ca3af", h: 0.45, r: 0.17, amber: false }); X.add(b, CX(i), 0, -1.75); X.tag(b, `Үл мэдэгдэх дээж ${i + 1}`); }
  const RBX = (j) => 1.55 + j * 0.56;
  [["ДНФГ", "#c2410c"], ["Толленс", "#57534e"], ["Фелинг A", "#1d4ed8"], ["Фелинг B", "#334155"]].forEach(([l, c], j) => { const b = X.bottle({ label: l, color: c, h: 0.85, r: 0.25 }); X.add(b, RBX(j), 0, -2.55);
    X.tag(b, j === 0 ? "2,4-динитрофенилгидразин (H₂SO₄, метанолд)" : j === 1 ? "Толленсын урвалж — AgNO₃ + NH₃ (хэрэглэхийн өмнө бэлтгэнэ)" : "Фелингийн урвалж — CuSO₄ (A) ба Рошелийн давс + NaOH (B)"); });
  const dr = new T.Group(); { const t = X.lathe([[0.012, 0], [0.035, 0.22], [0.035, 0.8], [0.05, 0.82]], X.glass(), { seg: 12 }); t.renderOrder = 2; dr.add(t);
    const b = X.sphere(1, "#7c2d12", { r: 0.7, seg: 12 }); b.scale.set(0.085, 0.14, 0.085); b.position.y = 0.94; dr.add(b); }
  const DREST = [RBX(3) + 0.55, 0.02, -1.9]; X.add(dr, ...DREST); dr.rotation.z = 1.35; X.tag(dr, "Дусаагуур");
  const WBX = 2.6, WBZ = 0.75, hp = X.hotplate({ color: "#f3f4f6" }); X.add(hp.g, WBX, 0, WBZ); X.tag(hp.g, "Усан халаагуур (Толленс 60 °C, Фелинг 100 °C)");
  const bath = X.vessel("beaker", { r: 0.75, h: 1.0, color: "#cfe8ff", op: 0.3, level: 0.62 }); X.add(bath.g, WBX, hp.topY, WBZ);
  const bb = X.bubbles({ parent: bath.g, r: 0.55, y0: 0.08, y1: () => bath.y, size: 0.03, n: LOW() ? 10 : 20, speed: 1 });
  const thB = thermo(X, 1.3, 120); thB.g.rotation.z = -0.2; X.add(thB.g, WBX - 0.5, hp.topY + 0.15, WBZ + 0.3);
  const mpd = X.device({ w: 1.9, h: 1.3, d: 1.3, color: "#e9edf3", label: "Хайлах цэг", screen: { w: 1.5, h: 0.62, y: 0.88, px: 512, bg: "#0b1220" }, knobs: [[-0.6, 0.3], [0.6, 0.3]] });
  X.add(mpd.g, 4.45, 0, -1.4, -0.45); X.tag(mpd.g, "Хайлах цэгийн багаж — хялгасан судсанд ДНФ-гидразон (дахин талстжуулж хатаасан)", () => act("mp"));
  const tt = turntable(X, -3.75, -1.55, 2.6);
  const lbS = X.label("", [GX, 1.95, 0], { cls: "big" }), lbW = X.label("", [WBX, 1.85, WBZ]), lbM = X.label("", [-3.75, 4.0, -1.55]);
  const sel = X.add(new T.Mesh(new T.ConeGeometry(0.11, 0.24, 4), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.5 })), 0, 1.75, 0); sel.rotation.x = Math.PI;
  // таних схем (шийдвэрийн мод): сонгосон дээжийн хийсэн сорил, гарсан салбарыг тодруулна
  const FCX = -0.9, FCZ = -2.95, fc = X.screen(3.0, 1.75, { px: 720, bg: "#0b1220" }); X.add(fc.mesh, FCX, 2.6, FCZ);
  X.tag(fc.mesh, "Таних схем: 2,4-ДНФГ → Толленс → Фелинг → хайлах цэг"); [-1, 1].forEach((s) => X.add(X.box(0.06, 1.75, 0.06, "#475569"), FCX + s * 1.4, 0, FCZ - 0.05));
  let fcKey = "";
  function drawFC() {
    const i = idx(), k = ord[i], st = [0, 1, 2].map((r) => (cell[i][r] === 1 ? res(k, r) : -1)), key = `${i}|${st.join(",")}|${mpv[i] ?? ""}`; if (key === fcKey) return; fcKey = key;
    fc.set((c, W, H) => {
      const box = (x, y, w, t, fill) => { c.fillStyle = fill || "#1e293b"; c.fillRect(x, y, w, 50); c.strokeStyle = fill ? "#f8fafc" : "#475569"; c.lineWidth = 3; c.strokeRect(x, y, w, 50);
        c.fillStyle = fill ? "#0b1220" : "#cbd5e1"; c.font = "700 23px Manrope, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(t, x + w / 2, y + 26); };
      const ln = (x0, y0, x1, y1, t) => { c.strokeStyle = "#64748b"; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        if (t) { c.fillStyle = "#e2e8f0"; c.font = "700 20px Manrope, sans-serif"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(t, (x0 + x1) / 2 + 6, (y0 + y1) / 2 - 12); } };
      c.fillStyle = "#e2e8f0"; c.font = "800 26px Manrope, sans-serif"; c.textAlign = "left"; c.textBaseline = "top"; c.fillText(`Дээж ${i + 1} — таних схем`, 16, 8);
      const Y = [50, 135, 220, 305], LX = 16, LW = 210, RX = 300, RW = 404, dn = (r) => (st[r] < 0 ? null : st[r] ? "#fbbf24" : "#94a3b8");
      ["2,4-ДНФГ", "Толленс", "Фелинг"].forEach((t, r) => { box(LX, Y[r], LW, t, dn(r)); ln(LX + LW, Y[r] + 25, RX, Y[r] + 25, "(−)"); if (r < 2) ln(LX + LW / 2, Y[r] + 50, LX + LW / 2, Y[r + 1], "(+)"); });
      ln(LX + LW / 2, Y[2] + 50, LX + LW / 2, Y[3] + 25); ln(LX + LW / 2, Y[3] + 25, RX, Y[3] + 25, "(+)");
      const out = [["карбонилгүй (спирт г.м.)", st[0] === 0], ["кетон → t_хайлаар ялга", st[0] === 1 && st[1] === 0], ["үнэрт алдегид (бензальдегид)", st[1] === 1 && st[2] === 0],
        ["алифат алдегид → t_хайлаар ялга", st[1] === 1 && st[2] === 1]];
      out.forEach(([t, on], r) => box(RX, Y[r], RW, t, on ? "#4ade80" : null));
      c.fillStyle = "#e2e8f0"; c.font = "700 22px Manrope, sans-serif"; c.textAlign = "left"; c.textBaseline = "bottom";
      c.fillText(mpv[i] != null ? `ДНФ-гидразоны t_хайл = ${mpRange(mpv[i])} °C → лавлахтай тулга` : "Шар — эерэг, саарал — сөрөг, ногоон — дүгнэлт", 16, H - 8);
    });
  }

  /* ---- үйл ажиллагаа ---- */
  const K = seqr(); let wT = 22, wTg = 22, mpScr = "";
  function record(i, r) { const [o, c] = obs(ord[i], r); X.row([`${i + 1}`, RG[r][1], o, c]); X.step(r); }
  function test() {
    const i = idx(), r = ri();
    if (cell[i][r] >= 0) return X.note(`Дээж ${i + 1}-д ${RG[r][2]} сорил хийсэн — тавиурт үр дүн нь харагдана`);
    if (K.busy()) return X.note("Өмнөх сорил дуусахыг хүлээнэ үү", true);
    cell[i][r] = 0; const tb = tubes[i][r], H = home(i, r), top = TY + 1.45;
    K.hop(dr, [RBX(Math.min(r, 2)), 1.1, -2.55], 2.2, 0.45, () => { dr.rotation.z = 0; });
    K.hop(dr, [H[0], top, H[2]], 2.3, 0.55, () => { X.drop([H[0], top - 0.05, H[2]], TY + 0.3, r === 2 ? "#1d4ed8" : r === 0 ? "#f59e0b" : "#e5e7eb"); tb.lv = 1; });
    K.wait(0.25); K.hop(dr, DREST, 2.2, 0.5, () => { dr.rotation.z = 1.35; });
    if (r === 0) K.seq(1.4, (e, k) => { cell[i][0] = Math.max(0, k * 0.999); }, () => { cell[i][0] = 1; record(i, 0); });
    else { const B = [WBX, hp.topY + 0.1, WBZ];
      K.seq(0.01, null, () => { wTg = r === 1 ? 60 : 100; });
      K.hop(tb.v.g, [B[0], 2.2, B[2]], 2.4, 0.5); K.hop(tb.v.g, B, 0, 0.45);
      K.seq(r === 1 ? 2.6 : 2.2, (e, k) => { cell[i][r] = Math.max(0, k * 0.999); }, () => { cell[i][r] = 0.999; });
      K.hop(tb.v.g, [B[0], 2.2, B[2]], 0, 0.45); K.hop(tb.v.g, H, 2.4, 0.55, () => { cell[i][r] = 1; wTg = 22; record(i, r); }); }
  }
  function mp() {
    const i = idx(), k = ord[i];
    if (mpOn >= 0) return X.note("Багаж ажиллаж байна — хүлээнэ үү", true);
    if (cell[i][0] !== 1) return X.note(`Эхлээд дээж ${i + 1}-д 2,4-ДНФГ сорил хийж тунадас (гидразон) гаргана`, true);
    if (!CB[k].dn) return X.note("ДНФГ-тай тунадас үүсээгүй — хайлах цэг хэмжих гидразон байхгүй", true);
    if (mpv[i] != null) return X.note(`Дээж ${i + 1}: ${mpRange(mpv[i])} °C (хэмжсэн)`);
    mpOn = i; mpT = Math.round(CB[k].mp - 28); X.note("Хялгасан судсыг багажид хийж 5 °C/с хурдаар халааж байна (бодит ажилд хайлахын ойролцоо 1–2 °C/мин)");
  }
  const mpRange = (v) => `${nf(v - 0.6, 1)}–${nf(v + 0.7, 1)}`;
  function mpTick(dt) {
    if (mpOn < 0) return; const i = mpOn, o = mpObs(i); mpT = Math.min(o + 3, mpT + 5 * dt);
    if (mpT >= o + 3) { mpv[i] = r4(o); mpOn = -1; const near = keys.filter((k) => CB[k].mp && Math.abs(CB[k].mp - o) <= 4).map((k) => `${CB[k].n} ${CB[k].mp}`);
      X.row([`${i + 1}`, "ДНФ-гидразоны хайлах цэг", `${mpRange(o)} °C`, `лавлах (±4 °C): ${near.length ? near.join(", ") : "тохирох алга"}`]); X.step(3); }
  }
  function check() {
    const n = gs.filter((g) => g && g !== "none").length; if (!n) return X.note("Эхлээд дээж бүрийн таамгаа «Миний таамаг»-аас сонгоно", true);
    let good = 0; const ln = ord.map((k, i) => { const g = gs[i]; if (!g || g === "none") return `${ok(false)} Дээж ${i + 1}: таамаглаагүй`;
      if (g === k) { good++; return `${ok(true)} Дээж ${i + 1}: <b>${esc(CB[k].n)}</b> (${esc(CB[k].f)}, ${esc(CB[k].cl)})`; } return `${ok(false)} Дээж ${i + 1}: ${esc(CB[g].n)} биш`; });
    const allDn = cell.every((c) => c[0] === 1), posAll = ord.every((k, i) => !CB[k].dn || cell[i][1] === 1 || cell[i][2] === 1), nmp = mpv.filter((v) => v != null).length;
    const nmOk = nmRes.filter(Boolean).length, sc = good * 12 + (allDn ? 10 : 0) + (posAll ? 10 : 0) + (nmp >= 2 ? 10 : 0) + (nmOk >= 3 ? 10 : 0);
    chk = sc; X.step(4); if (good === NS) X.step(5);
    X.result(`<b>Таних дүгнэлт — ${sc}/100</b> (${good}/${NS} зөв × 12)<br>${ln.join("<br>")}<br>${ok(allDn)} Бүх дээжинд 2,4-ДНФГ (C=O илрүүлэх) — 10<br>` +
      `${ok(posAll)} Карбонилтай дээж бүрд Толленс эсвэл Фелинг (алдегид ↔ кетон) — 10<br>${ok(nmp >= 2)} ДНФ-гидразоны хайлах цэг ≥ 2 дээжинд (${nmp}) — 10<br>` +
      `${ok(nmOk >= 3)} Нэршлийн дасгал ≥ 3/${NQ} зөв (${nmOk}/${nmI}) — 10<br>` +
      "Схем: ДНФГ (+) → C=O; Толленс (+) → алдегид, (−) → кетон; Фелинг (+) → алифат алдегид, (−) боловч Толленс (+) → үнэрт алдегид (бензальдегид); хайлах цэг нь нэг ангийн доторх нэгдлийг ялгана.");
    X.note(good === NS ? "Бүх дээжийг зөв таньлаа!" : `${good}/${NS} зөв`, good < n);
  }
  function nameCheck() {
    if (nmI >= NQ) return X.note(`Нэршлийн дасгал дууссан: ${nmRes.filter(Boolean).length}/${NQ} зөв`);
    if (P.vw !== "nm") { X.setParam("vw", "nm"); molShow(); return X.note("Эргэдэг тавцан дээр бүтэц гарлаа — «Нэршил: миний хариулт»-аас нэрийг сонгоод дахин «Нэр шалгах»"); }
    const q = NM[nmOrd[nmI]], g = NM[int(P.nm, 0, NM.length - 1, 0)], good = g === q; nmRes.push(good ? 1 : 0); nmI++;
    X.row(["Нэршил", `${nmI}/${NQ}: ${embed(q[0]).form}`, `таны хариулт: ${g[1]}`, `${ok(good)} ${q[1]}${q[2] ? ` (${q[2]})` : ""}`]);
    X.note(good ? `Зөв: ${q[1]}` : `Буруу — ${q[1]}: гол гинж C=O-г агуулна, ${q[1].includes("аль") ? "альдегидын C нь 1-р атом" : "C=O-д хамгийн бага дугаар"}`, !good);
    X.step(4); molShow();
  }
  // карбонил бүлгийг тодруулах: C=O-ийн C (шар) ба O (улбар), альдегидын H (цэнхэр)
  const HLC = new Map();
  function hlFn(smi) {
    if (!P.hl) return null; if (HLC.has(smi)) return HLC.get(smi); const m = embed(smi), mark = new Array(m.n).fill(null);
    for (const [i, j, o] of m.bd) if (o === 2 && m.at[i] !== m.at[j] && [m.at[i], m.at[j]].sort().join("") === "CO") { const c = m.at[i] === "C" ? i : j;
      mark[c] = "#facc15"; mark[c === i ? j : i] = "#f97316"; for (const [h] of m.nb[c]) if (m.at[h] === "H") mark[h] = "#22d3ee"; }
    const f = (i) => mark[i]; HLC.set(smi, f); return f;
  }
  function act(k) { if (k === "test") return test(); if (k === "mp") return mp(); if (k === "chk") return check(); if (k === "nmc") return nameCheck(); }
  function molShow() {
    if (P.vw === "nm") { const q = nmI < NQ ? NM[nmOrd[nmI]] : null;
      if (q) { tt.mv.set(q[0], 3.0); tt.mv.draw(hlFn(q[0])); lbM.set(`Нэршлийн дасгал ${nmI + 1}/${NQ}: ${embed(q[0]).form} — ОУ-ын нэр?`); }
      else { tt.mv.set(null); lbM.set(`Нэршлийн дасгал дууссан: ${nmRes.filter(Boolean).length}/${NQ} зөв`); } return; }
    const g = gs[idx()];
    if (g && CB[g]) { tt.mv.set(CB[g].smi, 3.0); tt.mv.draw(hlFn(CB[g].smi)); lbM.set(`${CB[g].n} (${CB[g].tr}) · ${CB[g].f} · ${CB[g].cl}`); }
    else { tt.mv.set(null); lbM.set("Таамаг сонгоход бүтэц гарна"); }
  }
  function onParam(k) {
    if (k === "s") { X.setParam("g", gs[idx()] || "none"); molShow(); }
    if (k === "g") { gs[idx()] = P.g; if (P.vw !== "guess") X.setParam("vw", "guess"); molShow(); if (P.g !== "none") X.step(4); }
    if (k === "vw" || k === "hl") molShow();
  }

  /* ---- дүрслэл ---- */
  const g10 = gate(10);
  function render(dt) {
    for (let i = 0; i < NS; i++) for (let r = 0; r < 3; r++) {
      const tb = tubes[i][r], c = cell[i][r], k = ord[i], p = c < 0 ? 0 : c, pz = res(k, r) ? p : 0, v = tb.v;
      if (c < 0) { v.setColor("#e0f2fe", 0.45); v.setLevel(0.3); tb.pp.visible = false; tb.mir.visible = false; continue; }
      v.setLevel(tb.lv === 1 || c > 0 ? 0.5 : 0.3);
      if (r === 0) { const pc = CB[k].dn || "#f6a821"; v.setColor(mix("#f6a821", pc, pz), lerp(0.55, 0.9, pz)); tb.pp.visible = pz > 0.05; tb.pp.scale.y = 0.22 * pz; paint(tb.pm, pc); }
      else if (r === 1) { v.setColor(mix("#eef2f7", "#6b7280", pz * (1 - pz) * 2.5), 0.32); tb.mir.visible = pz > 0.02; tb.mm.opacity = 0.95 * ease(pz); tb.pp.visible = false; }
      else { const col = pz < 0.35 ? mix("#1d4ed8", "#65a30d", pz / 0.35) : pz < 0.7 ? mix("#65a30d", "#ea580c", (pz - 0.35) / 0.35) : mix("#ea580c", "#9a3412", (pz - 0.7) / 0.3);
        v.setColor(col, lerp(0.72, 0.9, pz)); tb.pp.visible = pz > 0.5; tb.pp.scale.y = 0.2 * clamp((pz - 0.5) * 2, 0, 1); paint(tb.pm, "#9a3412"); }
    }
    wT += (wTg - wT) * Math.min(1, dt * 1.6); hp.set(wTg > 30 ? (wTg > 80 ? 1 : 0.6) : 0); thB.set(wT); bb.set(wT > 97 ? 0.8 : 0);
    const i = idx(); sel.position.set(CX(i), 1.78 + 0.06 * Math.sin(performance.now() / 300), RZ(ri())); tt.spin(dt, true); drawFC();
    if (g10(dt)) {
      lbS.pos[0] = CX(i); lbS.set(`Дээж ${i + 1} · ${RG[ri()][2]}`); lbW.set(`Усан халаагуур ${nf(wT, 0)} °C`);
      const s = mpOn >= 0 ? `ДЭЭЖ ${mpOn + 1}|${nf(mpT, 1)} °C|${mpT >= mpObs(mpOn) ? "ХАЙЛЖ БАЙНА" : "халааж байна"}`
        : `ДЭЭЖ ${i + 1}|${mpv[i] != null ? mpRange(mpv[i]) + " °C" : "— °C"}|${mpv[i] != null ? "хэмжсэн" : "бэлэн"}`;
      if (s !== mpScr) { mpScr = s; mpd.scr.set(s.split("|")); }
    }
  }

  return {
    title: "Алдегид ба кетоныг 2,4-ДНФГ, Толленс, Фелингийн сорил ба хайлах цэгээр таних",
    goal: "Дугаарласан 5 үл мэдэгдэх дээжинд <b>2,4-ДНФГ</b>-аар карбонил (C=O) бүлгийг, <b>Толленсын</b> (мөнгөн толь) ба <b>Фелингийн</b> (Cu₂O) сорилоор алдегидыг кетоноос ялгаж, " +
      "<b>2,4-ДНФ-гидразоны хайлах цэгийг</b> лавлах утгатай тулган дээж бүрийг таних; таамагласан нэгдлийн <b>3D бүтэц, ОУ-ын нэр</b>, ангийг тогтоох.",
    kit: ["Сорилын тавиур — 5 дээж × 3 сорил (15 хуруу шил)", "2,4-ДНФГ уусмал (Брэдийн урвалж)", "Толленсын урвалж — 5% AgNO₃ + NaOH + NH₃ (хэрэглэх үед бэлтгэнэ)",
      "Фелингийн урвалж A (CuSO₄) ба B (Рошелийн давс + NaOH)",
      "Усан халаагуур (60 °C ба буцалж буй ус), термометр, дусаагуур", "Хайлах цэгийн багаж, хялгасан судас",
      "Үл мэдэгдэх дээж: этаналь, пропаналь, бутаналь, бензальдегид, пропанон, бутанон, пентан-3-он, циклогексанон, этанолоос 5"],
    theory: "<p><b>Карбонил бүлэг C=O</b>: алдегид R–CHO (нэр нь <b>-аль</b>: этаналь, пропаналь), кетон R–CO–R′ (нэр нь <b>-он</b>, байрлалын дугаартай: пентан-3-он). C sp², хавтгай, 120°; C=O туйлт (C δ+, O δ−).</p>" +
      "<ul><li><b>2,4-ДНФГ</b>: R₂C=O + H₂N–NH–C₆H₃(NO₂)₂ → R₂C=N–NH–C₆H₃(NO₂)₂↓ + H₂O — шар, улбар (үнэрт/коньюгацтай бол улаан улбар) тунадас; бүх алдегид, кетонд эерэг, спиртэд сөрөг.</li>" +
      "<li><b>Толленс</b>: RCHO + 2[Ag(NH₃)₂]⁺ + 3OH⁻ → RCOO⁻ + 2Ag↓ + 4NH₃ + 2H₂O — мөнгөн толь; алдегид амархан исэлдэнэ, кетон үгүй.</li>" +
      "<li><b>Фелинг</b>: RCHO + 2Cu²⁺ + 5OH⁻ → RCOO⁻ + Cu₂O↓ + 3H₂O — хөхөөс тоосгон улаан; алифат алдегидэд эерэг, бензальдегид ба кетонд сөрөг.</li></ul>" +
      "<p><b>2,4-ДНФ-гидразоны хайлах цэг</b> (лавлах, °C): этаналь 168, пропаналь 155, бутаналь 123, бензальдегид 237, пропанон 126, бутанон 115, пентан-3-он 156, циклогексанон 162. Хэмжсэн утга лавлахаас " +
      "±2 °C зөрж болно — ойролцоо утгатай нэгдлийг (пропаналь 155 ↔ пентан-3-он 156) Толленсын сорилоор ялгана.</p>" +
      "<p><b>Нэршил (IUPAC):</b> C=O-г агуулсан хамгийн урт гинжийг сонгоно. Алдегид — төгсгөлийн C нь үргэлж 1-р атом, дугаарыг бичихгүй: «-аль» (2-метилпропаналь). " +
      "Кетон — C=O-д хамгийн бага дугаар өгч «-он» (пентан-2-он, 4-метилпентан-2-он); давхар холбоо «-ен-» (бут-2-еналь); цагираг бол «цикло-» (циклопентанон).</p>",
    safety: "Хамгаалах шил, бээлий. 2,4-ДНФГ хуурай үедээ тэсрэмтгий, H₂SO₄-тай — уусмал хэлбэрээр л хэрэглэнэ. Толленсын урвалжийг хэрэглэх үедээ бэлтгэж, дараа нь шууд HNO₃-аар угаана — удаан хадгалахад " +
      "тэсрэмтгий мөнгөний азид/нитрид үүснэ. " +
      "Альдегид, кетоны уур цочроох, шатамхай — задгай галгүй, татах шүүгээнд; хуруу шилийг хүн рүү бүү чиглүүл. Фелингийн урвалж шүлтлэг, идэмхий.",
    steps: ["Дээж бүрд 2,4-ДНФГ сорил хий — тунадас үүсвэл C=O бүлэг байна", "Толленсын сорил (60 °C) — мөнгөн толь үүсвэл алдегид", "Фелингийн сорил (буцалж буй ус) — тоосгон улаан Cu₂O: алифат алдегид",
      "ДНФ-гидразоны хайлах цэгийг хэмжиж лавлах хүснэгттэй (онол) тулга", "Дээж бүрийн таамгаа сонгож 3D бүтэц, нэр, ангийг шалга; нэршлийн дасгал (4 бүтэц)", "«Хариу шалгах» — 5 дээжийг бүгдийг зөв тань"],
    params: [{ k: "s", n: "Дээж", opts: Array.from({ length: NS }, (_, i) => [String(i + 1), `Дээж ${i + 1}`]), v: "1" },
      { k: "rg", n: "Сорил", opts: RG.map((r) => [r[0], r[1]]), v: "dn" },
      { k: "g", n: "Миний таамаг (сонгосон дээж)", opts: [["none", "— сонгоогүй —"]].concat(keys.map((k) => [k, `${CB[k].n} — ${CB[k].f}`])), v: "none" },
      { k: "vw", n: "Эргэдэг тавцан", opts: [["guess", "Миний таамагласан нэгдэл"], ["nm", "Нэршлийн дасгал"]], v: "guess" },
      { k: "nm", n: "Нэршил: миний хариулт", opts: NMO, v: NMO[0][0] }, { k: "hl", n: "Карбонил бүлгийг тодруулах", bool: true, v: true }],
    actions: [{ k: "test", n: "Сорил хийх", icon: "drop", pri: true }, { k: "mp", n: "Хайлах цэг хэмжих", icon: "timer" }, { k: "nmc", n: "Нэр шалгах", icon: "tag" },
      { k: "chk", n: "Хариу шалгах", icon: "check" }],
    chart: null,
    cols: ["Дээж", "Сорил", "Ажиглалт", "Дүгнэлт"],
    view: { pos: [0.2, 6.4, 11.2], target: [0.2, 0.9, -0.4] },
    reset() {
      K.clear(); seed = newSeed(); const R = rng(seed); ord = shuffle(keys, R).slice(0, NS); cell = ord.map(() => [-1, -1, -1]); mpv = ord.map(() => null); gs = ord.map(() => "none");
      nmOrd = shuffle(NM.map((_, i) => i), R).slice(0, NQ); nmI = 0; nmRes = []; fcKey = "";
      mpOn = -1; mpT = 20; chk = null; wT = wTg = 22; mpScr = ""; dr.position.set(...DREST); dr.rotation.z = 1.35;
      tubes.forEach((row, i) => row.forEach((tb, r) => { tb.lv = 0; tb.v.g.position.set(...home(i, r)); })); X.setParam("g", "none"); X.result(null); molShow(); render(0);
    },
    onParam, onAction: (k, down) => { if (down !== false) act(k); },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); K.run(dt); mpTick(dt); render(dt); },
    read() {
      const i = idx(), k = ord[i], sh = (r) => { const c = cell[i][r]; if (c < 0) return "—"; if (c < 1) return "явагдаж байна";
        return res(k, r) ? (r === 0 ? `тунадас (${CB[k].dc})` : r === 1 ? "мөнгөн толь" : "Cu₂O↓ улаан") : "сөрөг"; };
      const g = gs[i] && CB[gs[i]] ? CB[gs[i]] : null;
      return [["Дээж", String(i + 1)], ["2,4-ДНФГ", sh(0)], ["Толленс", sh(1)], ["Фелинг", sh(2)], ["Гидразоны t_хайл", mpv[i] != null ? mpRange(mpv[i]) : mpOn === i ? "хэмжиж байна" : "—", "°C"],
        ["Таамаг", g ? `${g.n} (${g.f})` : "—"], ["Анги", g ? g.cl : "—"], ["Таамагласан", `${gs.filter((x) => x && x !== "none").length} / ${NS}`],
        ["Нэршил", `${nmRes.filter(Boolean).length} зөв / ${nmI} (${NQ}-өөс)`]];
    },
    busy: () => K.busy() || mpOn >= 0,
    snap: () => ({ seed, ord, cell: cell.map((c) => c.map((v) => r4(v))), mpv, gs, mpOn, mpT: r4(mpT), chk, nmOrd, nmI, nmRes }),
    load(s) {
      if (!s || typeof s !== "object") return; K.clear();
      seed = int(s.seed, 1, 4294967295, seed); const o = arr(s.ord, NS).filter((k) => typeof k === "string" && Object.hasOwn(CB, k)); if (o.length === NS && new Set(o).size === NS) ord = o;
      const no = arr(s.nmOrd, NQ).map((v) => int(v, 0, NM.length - 1, 0)); if (no.length === NQ && new Set(no).size === NQ) nmOrd = no;
      nmI = int(s.nmI, 0, NQ, 0); nmRes = arr(s.nmRes, NQ).slice(0, nmI).map((v) => (v ? 1 : 0)); while (nmRes.length < nmI) nmRes.push(0); fcKey = "";
      cell = ord.map((_, i) => { const c = arr(arr(s.cell, NS)[i], 3); return [0, 1, 2].map((r) => { const v = num(c[r], -1, 1, -1); return v >= 1 ? 1 : -1; }); });
      mpv = ord.map((_, i) => { const v = arr(s.mpv, NS)[i]; return v == null ? null : num(v, 0, 400, 0); }); gs = ord.map((_, i) => oneOf(arr(s.gs, NS)[i], ["none", ...keys], "none"));
      mpOn = int(s.mpOn, -1, NS - 1, -1); mpT = num(s.mpT, 0, 400, 20); chk = s.chk == null ? null : int(s.chk, 0, 100, 0);
      wT = wTg = 22; mpScr = ""; dr.position.set(...DREST); dr.rotation.z = 1.35;
      tubes.forEach((row, i) => row.forEach((tb, r) => { tb.lv = cell[i][r] >= 1 ? 1 : 0; tb.v.g.position.set(...home(i, r)); })); X.setParam("g", gs[idx()] || "none"); molShow(); render(0);
    },
    dispose() {},
  };
};

/* ======================= poly — нэгдэх (радикал) ба конденсацын полимержилт: Монте-Карло, Xn–p, Карозерс ======================= */
M.poly = (X) => {
  const P = X.p, N = 240, D0 = 0.19, BR = 0.075, BX = { x0: -2.2, x1: 2.6, y0: 0.55, y1: 3.45, z0: -1.35, z1: 1.35 };
  // kc — 1/мин (загварын цаг), Ea — Ж/моль, K — полиэфиржилтийн тэнцвэр: бүгд сургалтын утга
  const TYP = {
    pe: { n: "Полиэтилен — радикал нэгдэх полимержилт", s: "ПЭ (нэгдэх)", T0: 200, si: 0 },
    ny: { n: "Нейлон-6,6 — хоёр фазын заагт конденсац", s: "Нейлон-6,6", T0: 25, si: 1, kc: 0.4, Ea: 20000, K: Infinity, by: "HCl" },
    pet: { n: "ПЭТ — хайлмал полиэфиржилт (конденсац)", s: "ПЭТ", T0: 270, si: 2, kc: 0.25, Ea: 80000, K: 4, by: "H₂O" },
  };
  const ty = () => TYP[P.ty] || TYP.pe, isPE = () => P.ty !== "ny" && P.ty !== "pet";
  const Tk = () => ty().T0 + +P.dT + TK, ar = (Ea) => Math.exp((-Ea / RGAS) * (1 / Tk() - 1 / (ty().T0 + TK)));
  const NA = () => Math.round((N * +P.r) / (1 + +P.r));
  let seed = 1, runNo = 0, R = rng(1), t = 0, run = false, dirty = true, hAcc = 0;
  let free = [], chains = [], prim = 0, inits = 0, cnt = { d: 0, i: 0, p: 0, x: 0 };
  const bt = new Uint8Array(N); let mols = [], W = 0, Wout = 0, jn = 0, brk = 0;
  let hist = { pe: [], ny: [], pet: [] }, recs = [];
  // дүгнэлтийн тогтвортой тугууд (fresh()-д арилахгүй): pe/con — хүрсэн хамгийн их p; peLo/conLo — бага хувиралд Xn-ийн шалгуур биелсэн
  const fl0 = () => ({ pe: 0, con: 0, peLo: false, conLo: false }); let fl = fl0();
  function mark(k, h) {
    if (k === "pe") { fl.pe = Math.max(fl.pe, h[1]); if (h[1] <= 0.3 && h[2] >= 8) fl.peLo = true; return; }
    fl.con = Math.max(fl.con, h[1]); if (h[1] >= 0.2 && h[1] <= 0.5 && h[2] <= 2.5) fl.conLo = true;
  }
  const VR = rng(90210), pos = new Float32Array(N * 3), vel = new Float32Array(N * 3);
  const hh = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };

  /* ---- кинетик ---- */
  function fresh() {
    runNo++; R = rng((seed ^ Math.imul(runNo, 0x85ebca6b)) >>> 0); t = 0; run = false; hist[P.ty] = []; hAcc = 0;
    free = []; chains = []; mols = []; prim = 0; inits = 0; cnt = { d: 0, i: 0, p: 0, x: 0 }; W = Wout = jn = brk = 0;
    if (isPE()) { free = Array.from({ length: N }, (_, i) => i); inits = int(P.I, 2, 20, 8); }
    else { const na = NA(); for (let i = 0; i < N; i++) bt[i] = i < na ? 0 : 1; mols = Array.from({ length: N }, (_, i) => [i]); }
    layout(); dirty = true;
  }
  function takeFree(near) {
    let best = 0, bd = 1e9; const k = Math.min(8, free.length);
    for (let q = 0; q < k; q++) { const j = Math.floor(R() * free.length), b = free[j]; if (near == null) { best = j; break; }
      const d = (pos[b * 3] - pos[near * 3]) ** 2 + (pos[b * 3 + 1] - pos[near * 3 + 1]) ** 2 + (pos[b * 3 + 2] - pos[near * 3 + 2]) ** 2; if (d < bd) { bd = d; best = j; } }
    const b = free[best]; free[best] = free[free.length - 1]; free.pop(); return b;
  }
  function stepPE(dtm) {
    const kd = 0.04 * ar(125000), kp = 7 * ar(30000), kt = 0.6 * ar(10000), ki = 25;
    const ns = clamp(Math.ceil(dtm / 0.04), 1, 40), h = dtm / ns;
    for (let s = 0; s < ns; s++) {
      let nd = 0; for (let i = 0; i < inits; i++) if (R() < kd * h) nd++;
      inits -= nd; cnt.d += nd; for (let i = 0; i < nd * 2; i++) if (R() < 0.6 && prim < 40) prim++; // f = 0.6 — үлдсэн нь «торонд» нэгдэж алдагдана
      const fm = free.length / N; let ni = 0; for (let i = 0; i < prim; i++) if (R() < ki * fm * h) ni++;
      for (let i = 0; i < ni && free.length; i++) { prim--; chains.push({ b: [takeFree(null)], live: true }); cnt.i++; dirty = true; }
      for (const c of chains) if (c.live && free.length && R() < kp * (free.length / N) * h) { c.b.push(takeFree(c.b[c.b.length - 1])); cnt.p++; dirty = true; }
      for (let q = 0; q < 3; q++) { const lv = []; chains.forEach((c, k) => { if (c.live) lv.push(k); }); const nl = lv.length;
        if (nl < 2 || R() >= 1 - Math.exp((-kt * nl * (nl - 1)) / 2 * h)) break;
        const a = Math.floor(R() * nl); let b = Math.floor(R() * (nl - 1)); if (b >= a) b++;
        const A = chains[lv[a]], B = chains[lv[b]]; A.b = A.b.concat(B.b.slice().reverse()); A.live = false; chains.splice(lv[b], 1); cnt.x++; dirty = true; }
    }
    t += dtm;
    if (!free.length || (!inits && !prim && !chains.some((c) => c.live))) { run = false; X.act("run", { n: "Эхлүүлэх", on: false });
      X.note(free.length ? "Инициатор ба радикал дууссан — полимержилт зогслоо («үхсэн төгсгөл»)" : "Мономер бүгд зарцуулагдлаа"); }
  }
  const ends = (ty0) => { let n = 0; for (const m of mols) n += (bt[m[0]] === ty0) + (bt[m[m.length - 1]] === ty0); return n; };
  function pickEnd(ty0) {
    const tot = ends(ty0); if (!tot) return -1; let r = R() * tot;
    for (let k = 0; k < mols.length; k++) { const m = mols[k]; r -= (bt[m[0]] === ty0) + (bt[m[m.length - 1]] === ty0); if (r < 0) return k; } return mols.length - 1;
  }
  function join() {
    const a = pickEnd(0), b = pickEnd(1); if (a < 0 || b < 0 || a === b) return;
    const ma = mols[a], mb = mols[b]; if (bt[ma[ma.length - 1]] !== 0) ma.reverse(); if (bt[mb[0]] !== 1) mb.reverse();
    spawn(ma[ma.length - 1]); mols[a] = ma.concat(mb); mols.splice(b, 1); jn++; if (P.ty === "pet") W++; dirty = true;
  }
  function split() {
    let r = Math.floor(R() * (N - mols.length));
    for (let k = 0; k < mols.length; k++) { const m = mols[k], Lb = m.length - 1; if (r < Lb) { mols[k] = m.slice(0, r + 1); mols.push(m.slice(r + 1)); brk++; W = Math.max(0, W - 1); dirty = true; return; } r -= Lb; }
  }
  function stepCon(dtm) {
    const T = ty(), kc = T.kc * ar(T.Ea), vac = P.ty === "pet" && P.vac;
    const r0 = (kc * ends(0) * ends(1)) / N + (P.ty === "pet" ? ((kc / T.K) * W * (N - mols.length)) / N : 0) + (vac ? 1.5 * W : 0);
    const ns = clamp(Math.ceil((r0 * dtm) / 0.4), 1, 80), h = dtm / ns;
    for (let s = 0; s < ns; s++) {
      const rf = (kc * ends(0) * ends(1)) / N; if (R() < rf * h) join();
      if (P.ty === "pet") { const nb = N - mols.length, rr = ((kc / T.K) * W * nb) / N; if (nb && W && R() < rr * h) split();
        if (vac && W) { let k = 0; for (let i = 0; i < W; i++) if (R() < 1.5 * h) k++; W -= k; Wout += k; } }
    }
    t += dtm; const st = stats();
    if (st.p >= 0.995 || mols.length <= 1 || t >= 400) { run = false; X.act("run", { n: "Эхлүүлэх", on: false });
      X.note(mols.length <= 1 ? "Бүх мономер нэг макромолекул боллоо" : "Хувирал хязгаартаа хүрлээ — зогсоов"); }
  }
  function stats() {
    if (isPE()) { const m = free.length, np = chains.length, sum = N - m; let s2 = 0; chains.forEach((c) => (s2 += c.b.length ** 2)); const xn = np ? sum / np : null, xw = sum ? s2 / sum : null;
      return { p: 1 - m / N, mon: m / N, xn, pdi: xn && xw ? xw / xn : null, nm: np, live: chains.filter((c) => c.live).length + prim }; }
    const na = NA(), nm = mols.length; let s2 = 0, mono = 0; mols.forEach((m) => { s2 += m.length ** 2; if (m.length === 1) mono++; });
    const xn = N / nm, xw = s2 / N; return { p: na ? 1 - ends(0) / (2 * na) : 0, mon: mono / N, xn, pdi: xw / xn, nm, live: 0 };
  }

  /* ---- 3D ---- */
  const box = X.add(X.box(BX.x1 - BX.x0, BX.y1 - BX.y0 + 0.1, BX.z1 - BX.z0, X.glass()), (BX.x0 + BX.x1) / 2, BX.y0 - 0.05, 0); box.renderOrder = 2;
  X.tag(box, "Молекулын түвшний загвар (томруулсан): бөмбөлөг — мономерийн нэгж, саваа — ковалент холбоо");
  X.add(X.rbox(BX.x1 - BX.x0 + 0.4, 0.5, BX.z1 - BX.z0 + 0.4, 0.06, "#1f2937", { r: 0.5 }), (BX.x0 + BX.x1) / 2, 0, 0);
  const lowSeg = LOW();
  const beads = imesh(X, new T.SphereGeometry(1, lowSeg ? 8 : 12, lowSeg ? 6 : 8), own(X, "#ffffff", { r: 0.35 }), N, null, "#7dd3fc");
  const bonds = imesh(X, cylU(6), own(X, "#ffffff", { r: 0.45 }), N, null, "#94a3b8");
  const inim = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#ffffff", { r: 0.3 }), 40, null, "#a855f7");
  const radm = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#ffffff", { r: 0.3, e: "#ef4444", ei: 0.9 }), 40, null, "#f87171");
  const smm = imesh(X, new T.SphereGeometry(1, 8, 6), own(X, "#ffffff", { r: 0.2, op: 0.85 }), 30, null, "#67e8f9");
  X.tag(beads, "Мономер / полимерийн нэгж (өнгө: цэнхэр — мономер, цагаан — гинж, улаан — радикал төгсгөл, ягаан — инициаторын хэсэг; конденсацад хөх — A, улбар — B)");
  const ip = new Float32Array(40 * 3), rp = new Float32Array(40 * 3), sm = Array.from({ length: 30 }, () => ({ x: 0, y: 0, z: 0, l: 0 })); let smi = 0;
  for (let i = 0; i < 40; i++) for (let k = 0; k < 3; k++) { ip[i * 3 + k] = k === 0 ? lerp(BX.x0, BX.x1, hh(i, 1)) : k === 1 ? lerp(BX.y0, BX.y1, hh(i, 2)) : lerp(BX.z0, BX.z1, hh(i, 3));
    rp[i * 3 + k] = ip[i * 3 + k]; }
  function spawn(b) { const s = sm[smi++ % sm.length]; s.x = pos[b * 3]; s.y = pos[b * 3 + 1]; s.z = pos[b * 3 + 2]; s.l = 1.6; }
  // багаж (төрлөөр)
  const AX = -3.95, gPE = new T.Group(), gNY = new T.Group(), gPET = new T.Group(); [gPE, gNY, gPET].forEach((g) => { g.position.set(AX, 0, 0); X.g.add(g); });
  gPE.add(X.cyl(0.95, 1.0, 0.2, "#374151", { m: 0.6 }));
    { const c = X.cyl(0.72, 0.72, 2.6, "#9ca3af", { m: 0.85, r: 0.3 }); c.position.y = 0.2; gPE.add(c); X.tag(c, "Өндөр даралтын автоклав (ПЭ: ≈1500 атм, 200 °C — сургалтын нөхцөл)"); }
  { const d = X.sphere(0.72, "#9ca3af", { m: 0.85, r: 0.3 }); d.scale.y = 0.4; d.position.y = 2.8; gPE.add(d); const gg = X.cyl(0.3, 0.3, 0.12, "#e5e7eb"); gg.rotation.x = Math.PI / 2;
    gg.position.set(0, 3.25, 0.3); gPE.add(gg);
    const pip = X.cyl(0.06, 0.06, 0.6, "#6b7280", { m: 0.8 }); pip.position.y = 2.95; gPE.add(pip); }
  const peN = new T.Mesh(new T.BoxGeometry(0.03, 0.22, 0.02), X.mat("#dc2626")); peN.position.set(0, 3.25, 0.37); peN.geometry.translate(0, 0.1, 0); gPE.add(peN);
  const nyB = X.vessel("beaker", { r: 0.7, h: 1.4, color: "#dbeafe", op: 0.4, level: 0.42 }); gNY.add(nyB.g);
    X.tag(nyB.g, "Химийн аяга: доод давхарга — гексаметилендиамин + NaOH (ус), дээд — адипоилхлорид (гексан); заагт нейлоны хальс");
  { const up = X.cyl(0.62, 0.62, 0.36, own(X, "#fef9c3", { op: 0.45, r: 0.15 }), { seg: 28 }); up.position.y = 0.64; gNY.add(up); const fl = X.cyl(0.62, 0.62, 0.02, "#f8fafc", { r: 0.8 }); fl.position.y = 0.63;
    gNY.add(fl); }
  const thr = X.cyl(0.012, 0.012, 1, "#f8fafc", { r: 0.6 }); thr.position.y = 0.64; gNY.add(thr);
  const spool = new T.Group(); spool.position.set(0, 2.6, 0); gNY.add(spool); { const s = X.cyl(0.05, 0.05, 1.4, "#64748b", { m: 0.7 }); s.rotation.x = Math.PI / 2; s.position.z = -0.7; spool.add(s); }
  const wind = X.cyl(1, 1, 0.5, "#f1f5f9", { r: 0.7 }); wind.rotation.x = Math.PI / 2; wind.position.z = -0.25; spool.add(wind); X.tag(spool, "Нейлоны утсыг ороох саваа («нейлон олс»)");
  { const st = rodStand(X, 3.2); st.g.position.set(0.95, 0, -0.9); gNY.add(st.g); }
  const mant = X.lathe([[0, 0], [0.8, 0], [0.92, 0.25], [0.95, 0.6], [0.72, 0.62], [0.62, 0.3], [0, 0.22]], "#334155", { r: 0.8 }); gPET.add(mant); X.tag(mant, "Халаах бүрхүүл (≈270 °C)");
  const petF = X.vessel("rbf", { r: 0.62, color: "#fde68a", op: 0.75, level: 0.45 }); petF.g.position.y = 0.2; gPET.add(petF.g); X.tag(petF.g, "Колба — этиленгликоль + терефталын хүчлийн хайлмал");
  gPET.add(X.tube([[0, 2.0, 0], [0.35, 2.4, 0.2], [0.95, 1.9, 0.7], [1.15, 1.25, 0.95]], 0.04, X.glass()));
  const rcv = X.vessel("flask", { r: 0.35, h: 0.8, color: "#cfe8ff", op: 0.6, level: 0 }); rcv.g.position.set(1.15, 0, 0.95); gPET.add(rcv.g); X.tag(rcv.g, "Хүлээн авагч — вакуумаар зайлуулсан ус");
  const pump = X.rbox(0.7, 0.5, 0.5, 0.06, "#1f2937", { r: 0.5 }); pump.position.set(0.9, 0, -1.15); gPET.add(pump); X.tag(pump, "Вакуум насос");
  const scr = X.screen(2.5, 2.1, { px: 720, bg: "#0b1220" }); X.add(scr.mesh, 4.5, 2.35, -0.5, -0.4); X.tag(scr.mesh, "Механизм ба тоолуур");
  const lbB = X.label("", [(BX.x0 + BX.x1) / 2, BX.y1 + 0.4, 0], { cls: "big" }), lbA = X.label("", [AX, 3.75, 0]);

  function layout() {
    const seqs = isPE() ? chains.map((c) => c.b) : mols, used = new Uint8Array(N);
    seqs.forEach((b, s) => { let x = lerp(BX.x0 + 0.4, BX.x1 - 0.4, hh(s, 11)), y = lerp(BX.y0 + 0.4, BX.y1 - 0.4, hh(s, 12)), z = lerp(BX.z0 + 0.4, BX.z1 - 0.4, hh(s, 13));
      b.forEach((i, k) => { if (k) { const th = TAU * hh(i, 14), cz = 2 * hh(i, 15) - 1, sz = Math.sqrt(1 - cz * cz); x = clamp(x + D0 * sz * Math.cos(th), BX.x0 + 0.1, BX.x1 - 0.1);
        y = clamp(y + D0 * sz * Math.sin(th), BX.y0 + 0.1, BX.y1 - 0.1); z = clamp(z + D0 * cz, BX.z0 + 0.1, BX.z1 - 0.1); }
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; used[i] = 1; }); });
    for (let i = 0; i < N; i++) if (!used[i]) { pos[i * 3] = lerp(BX.x0 + 0.1, BX.x1 - 0.1, hh(i, 1)); pos[i * 3 + 1] = lerp(BX.y0 + 0.1, BX.y1 - 0.1, hh(i, 2));
      pos[i * 3 + 2] = lerp(BX.z0 + 0.1, BX.z1 - 0.1, hh(i, 3)); }
    vel.fill(0);
  }
  function walk(a3, n, amp, dt) {
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const o = i * 3 + k, lo = k === 0 ? BX.x0 : k === 1 ? BX.y0 : BX.z0, hi = k === 0 ? BX.x1 : k === 1 ? BX.y1 : BX.z1;
      a3[o] = clamp(a3[o] + (VR() - 0.5) * amp * dt, lo + 0.08, hi - 0.08); }
  }
  function physics(dt) {
    const seqs = isPE() ? chains.map((c) => c.b) : mols, damp = Math.exp(-dt * 3), inCh = new Uint8Array(N);
    for (const b of seqs) if (b.length > 1) for (const i of b) inCh[i] = 1;
    for (let i = 0; i < N; i++) { const a = inCh[i] ? 3 : 6;
      for (let k = 0; k < 3; k++) { const o = i * 3 + k; vel[o] = vel[o] * damp + (VR() - 0.5) * a * dt; pos[o] += vel[o] * dt * 2;
        const lo = k === 0 ? BX.x0 : k === 1 ? BX.y0 : BX.z0, hi = k === 0 ? BX.x1 : k === 1 ? BX.y1 : BX.z1;
        if (pos[o] < lo + BR) { pos[o] = lo + BR; vel[o] = Math.abs(vel[o]); } else if (pos[o] > hi - BR) { pos[o] = hi - BR; vel[o] = -Math.abs(vel[o]); } } }
    const con = (i, j, d, k, push) => { const dx = pos[j * 3] - pos[i * 3], dy = pos[j * 3 + 1] - pos[i * 3 + 1], dz = pos[j * 3 + 2] - pos[i * 3 + 2], l = Math.hypot(dx, dy, dz) || 1e-6;
      if (push && l >= d) return; const f = ((l - d) / l) * k * 0.5; pos[i * 3] += dx * f; pos[i * 3 + 1] += dy * f; pos[i * 3 + 2] += dz * f; pos[j * 3] -= dx * f; pos[j * 3 + 1] -= dy * f; pos[j * 3 + 2] -= dz * f; };
    for (let pass = 0; pass < 2; pass++) for (const b of seqs) { for (let k = 1; k < b.length; k++) con(b[k - 1], b[k], D0, 0.6, false); for (let k = 2; k < b.length; k++) con(b[k - 2], b[k], D0 * 1.6, 0.3, true); }
    walk(ip, inits, 1.2, dt); walk(rp, prim, 1.6, dt);
    sm.forEach((s) => { if (s.l > 0) { s.l -= dt; s.y += dt * (P.ty === "pet" && P.vac ? 1.4 : 0.5); } });
  }
  const C = { mon: "#7dd3fc", ch: "#e5e7eb", live: "#f1f5f9", end: "#ef4444", ini: "#a855f7", A: "#3b82f6", B: "#f59e0b" };
  const _a = new T.Vector3(), _b = new T.Vector3();
  function draw() {
    for (let i = 0; i < N; i++) put(beads, i, pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], BR);
    const seqs = isPE() ? chains.map((c) => c.b) : mols; let k = 0;
    for (const b of seqs) for (let j = 1; j < b.length && k < N; j++) { _a.fromArray(pos, b[j - 1] * 3); _b.fromArray(pos, b[j] * 3); seg(bonds, k++, _a, _b, 0.026); }
    for (; k < N; k++) hide(bonds, k);
    if (dirty) { dirty = false;
      if (isPE()) { for (const i of free) tint(beads, i, C.mon);
        for (const c of chains) c.b.forEach((i, j) => tint(beads, i, j === 0 || (!c.live && j === c.b.length - 1) ? C.ini : c.live && j === c.b.length - 1 ? C.end : c.live ? C.live : C.ch)); }
      else for (let i = 0; i < N; i++) tint(beads, i, bt[i] ? C.B : C.A); }
    for (let i = 0; i < 20; i++) { if (isPE() && i < inits) { put(inim, i * 2, ip[i * 3] - 0.06, ip[i * 3 + 1], ip[i * 3 + 2], 0.06); put(inim, i * 2 + 1, ip[i * 3] + 0.06, ip[i * 3 + 1], ip[i * 3 + 2], 0.06);
      } else { hide(inim, i * 2); hide(inim, i * 2 + 1); } }
    for (let i = 0; i < 40; i++) if (isPE() && i < prim) put(radm, i, rp[i * 3], rp[i * 3 + 1], rp[i * 3 + 2], 0.065); else hide(radm, i);
    sm.forEach((s, i) => (s.l > 0 && !isPE() ? put(smm, i, s.x, s.y, s.z, 0.05 * Math.min(1, s.l)) : hide(smm, i)));
    U(beads); U(bonds); U(inim); U(radm); U(smm);
  }
  const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
  function txt(c, s, x, y, f, col, al = "left") { c.font = f; c.fillStyle = col; c.textAlign = al; c.textBaseline = "middle"; c.fillText(s, x, y); }
  let scrKey = "";
  function drawScr() {
    const st = stats(), T = ty(), key = [P.ty, cnt.d, cnt.i, cnt.p, cnt.x, jn, brk, W, Wout, Math.round(t * 2)].join("|"); if (key === scrKey) return; scrKey = key;
    scr.set((c, Wd) => {
      txt(c, T.n, 22, 36, F(29, 800), "#93c5fd");
      const L = isPE() ? [["Эхлэл: I → 2R•;  R• + CH₂=CH₂ → R–CH₂–CH₂•", `задарсан I ${cnt.d} · эхэлсэн гинж ${cnt.i}`, "#c4b5fd"],
        ["Өсөлт: ~CH₂• + CH₂=CH₂ → ~CH₂–CH₂–CH₂•", `нэмэгдсэн мономер ${cnt.p}`, "#fca5a5"], ["Төгсгөл: ~CH₂• + •CH₂~ → ~CH₂–CH₂~", `төгссөн ${cnt.x} · идэвхтэй радикал ${st.live}`, "#86efac"]]
        : P.ty === "ny" ? [["H₂N(CH₂)₆NH₂ + ClOC(CH₂)₄COCl", "диамин (A) + дихлорангидрид (B)", "#93c5fd"], ["→ ~NH–CO~ (амид) + HCl", `амид холбоо ${jn}`, "#fcd34d"],
          ["Буцахгүй — заагт хальс үүснэ", "HCl нь NaOH-д саармагжина", "#86efac"]]
        : [["HO–CH₂CH₂–OH + HOOC–C₆H₄–COOH", "гликоль (A) + терефталын хүчил (B)", "#93c5fd"], ["⇌ ~O–CO~ (эфир) + H₂O", `эфир холбоо ${jn} · задарсан ${brk}`, "#fcd34d"],
          [`Тэнцвэр K ≈ 4 · ${P.vac ? "вакуумаар зайлуулж байна" : "ус хуримтлагдаж байна"}`, `хольцонд H₂O ${W} · зайлуулсан ${Wout}`, "#86efac"]];
      L.forEach(([a, b, col], i) => { txt(c, a, 22, 100 + i * 112, F(27, 800), col); txt(c, b, 34, 140 + i * 112, F(24, 600), "#cbd5e1"); });
      txt(c, `t = ${nf(t, 1)} мин · T = ${nf(Tk() - TK, 0)} °C · мономер ${nf(st.mon * 100, 0)}%`, 22, 470, F(26, 800), "#fde68a");
      txt(c, `p = ${nf(st.p, 3)}   Xn = ${nf(st.xn, 1)}   Xw/Xn = ${nf(st.pdi, 2)}`, 22, 520, F(30, 800), "#f8fafc");
      txt(c, `${isPE() ? "гинж" : "молекул"}: ${st.nm}`, Wd - 22, 570, F(24, 700), "#94a3b8", "right");
    });
  }
  function appar(dt) {
    const st = stats(); gPE.visible = isPE(); gNY.visible = P.ty === "ny"; gPET.visible = P.ty === "pet";
    peN.rotation.z = -clamp(run ? 1 + 0.3 * st.mon : 0.2, 0, 2.2);
    if (P.ty === "ny") { const L = 2.6 - 0.64; thr.scale.y = st.p > 0.2 ? L : 0.001; if (run) spool.rotation.z -= dt * 2.5 * st.p; const rw = 0.07 + 0.2 * clamp((st.p - 0.2) / 0.8, 0, 1); wind.scale.set(rw, 0.5, rw); }
    if (P.ty === "pet") rcv.setLevel(clamp(Wout / N, 0, 1) * 0.8);
    lbA.set(isPE() ? `Автоклав · ${nf(Tk() - TK, 0)} °C` : P.ty === "ny" ? "Нейлоны «олс» — заагаас татна" : `Колба · ${nf(Tk() - TK, 0)} °C${P.vac ? " · вакуум" : ""}`);
  }

  /* ---- график, бүртгэл ---- */
  const SI = { pe: 0, ny: 1, pet: 2 };
  function chart() {
    if (P.cv === "mt") X.chartCfg({ x: "t, мин (загварын)", y: "Мономер, %", logy: false, xr: null, yr: [0, 100], lines: [] });
    else X.chartCfg({ x: "Хувирал p", y: "Xn (полимержилтийн зэрэг)", logy: true, xr: [0, 1], yr: [1, 300], lines: [] });
    for (const k of Object.keys(SI)) X.plotSet(SI[k], hist[k].filter((h) => P.cv === "mt" || h[2] >= 1).map((h) => (P.cv === "mt" ? [h[0], h[3]] : [h[1], h[2]])));
    const r = +P.r, cp = []; if (P.cv !== "mt") for (let p = 0; p <= 0.996; p += 0.012) cp.push([+p.toFixed(3), +((1 + r) / (1 + r - 2 * r * Math.min(p, 0.999))).toFixed(3)]); X.plotSet(3, cp);
  }
  function sample() {
    const st = stats(), h = [r4(t), r4(st.p), st.xn == null ? 0 : r4(st.xn), r4(st.mon * 100)], H = hist[P.ty] || (hist[P.ty] = []);
    H.push(h); if (H.length > 120) H.shift(); mark(isPE() ? "pe" : "con", h);
    if (P.cv === "mt") X.plot(SI[P.ty], h[0], h[3]); else if (h[2] >= 1) X.plot(SI[P.ty], h[1], h[2]);
  }
  const condTxt = () => isPE() ? `I = ${int(P.I, 2, 20, 8)} молекул · ${nf(Tk() - TK, 0)} °C` : `r = ${nf(+P.r, 2)} · ${nf(Tk() - TK, 0)} °C${P.ty === "pet" ? (P.vac ? " · вакуум" : " · усыг үлдээсэн") : ""}`;
  function rec() {
    const st = stats(); if (t <= 0) return X.note("Эхлээд полимержилтийг эхлүүлнэ", true);
    X.row([ty().s, condTxt(), +t.toFixed(1), +st.p.toFixed(3), +(st.mon * 100).toFixed(1), st.nm, st.xn == null ? "—" : +st.xn.toFixed(1), st.pdi == null ? "—" : +st.pdi.toFixed(2)]);
    recs.push({ ty: P.ty, I: int(P.I, 2, 20, 8), r: +P.r, vac: !!P.vac, p: r4(st.p), xn: st.xn == null ? 0 : r4(st.xn), m: r4(st.mon) }); if (recs.length > 30) recs.shift();
    X.step(isPE() ? 2 : 3); if (recs.length >= 6) X.step(4);
  }
  function summary() {
    const pr = recs.filter((r) => r.ty === "pe" && r.xn > 0);
    let inv = false; for (const a of pr) for (const b of pr) if (b.I - a.I >= 4 && b.xn < a.xn) inv = true;
    const c = [[15, fl.pe >= 0.5, `Нэгдэх полимержилтийг p ≥ 0.5 хүртэл явуулсан (хамгийн их p = ${nf(fl.pe, 2)})`],
      [15, fl.con >= 0.95, `Конденсацыг p ≥ 0.95 хүртэл явуулсан (хамгийн их p = ${nf(fl.con, 3)})`],
      [10, recs.length >= 6, `≥ 6 дээж бүртгэсэн (${recs.length})`],
        [15, fl.peLo && fl.conLo, "Бага хувиралд: нэгдэхэд Xn ≥ 8 (урт гинж шууд), конденсацад Xn ≤ 2.5"],
      [15, inv, "Инициаторыг ≥ 4-өөр нэмэхэд Xn буурсан (ν ∝ [M]/[I]^½)"],
        [15, recs.some((r) => r.ty !== "pe" && (r.r <= 0.95 || (r.ty === "pet" && !r.vac)) && r.xn <= 25), "Стехиометрийн зөрүү эсвэл ус үлдээхэд Xn хязгаарлагдсан"],
      [15, recs.some((r) => r.ty === "pe" && r.m <= 0.5), "Мономерийн зарцуулалт ≥ 50% (нэгдэх)"]];
    const sc = c.reduce((a, [w, b]) => a + (b ? w : 0), 0); X.step(5);
    X.result(`<b>Полимержилтийн дүгнэлт — ${sc}/100</b><br>${c.map(([w, b, s]) => `${ok(b)} ${s} — ${b ? w : 0}/${w}`).join("<br>")}<br>` +
      "<b>Гинжин (нэгдэх)</b>: радикал үүссэн даруйдаа хэдэн арван мономер залгаж урт гинж болно — мономер удаан зарцуулагдах ч Xn эхнээсээ их. <b>Шаталсан (конденсац)</b>: аль ч хоёр молекул урвалд орж, " +
      "бага молекул (H₂O, HCl) ялгарна; Карозерсын Xn = 1/(1 − p) — p = 0.9 үед ердөө 10, p = 0.99 үед 100. Стехиометр r &lt; 1 үед Xn = (1 + r)/(1 + r − 2rp), тэнцвэрт полиэфиржилтэд усыг зайлуулахгүй бол " +
      "p хязгаарлагдана.");
  }
  function act(k) {
    if (k === "run") { if (!run && (stats().p >= 0.995 || (isPE() && !free.length))) { fresh(); chart(); } run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Эхлүүлэх", on: run });
      if (run) X.step(isPE() ? 0 : 3); return; }
    if (k === "rec") return rec();
    if (k === "new") { fresh(); chart(); X.act("run", { n: "Эхлүүлэх", on: false }); return; }
    if (k === "chk") summary();
  }

  const g4 = gate(4), g5 = gate(5);
  const I = {
    title: "Нэгдэх ба конденсацын полимержилт: механизм, Xn ба мономерийн зарцуулалт",
    goal: "Полимержилтийг <b>молекулын түвшинд</b> (Монте-Карло загвар) ажиглаж, <b>радикал нэгдэх</b> полимержилтийн (этилен → полиэтилен) эхлэл, өсөлт, төгсгөлийн үе шат ба " +
      "<b>конденсацын</b> (нейлон-6,6, ПЭТ) шаталсан өсөлтийг харьцуулах; хувирал p, <b>полимержилтийн зэрэг Xn</b>, мономерийн зарцуулалтыг хэмжиж Карозерсын тэгшитгэлтэй тулгах; инициатор, температур, " +
      "стехиометр, ус зайлуулалтын нөлөөг тогтоох.",
    kit: ["Молекулын түвшний загвар — 240 мономерийн нэгж (томруулсан)", "ПЭ: өндөр даралтын автоклав, пероксид инициатор",
      "Нейлон-6,6: гексаметилендиамин + NaOH (ус) / адипоилхлорид (гексан) — хоёр фазын заагт «олс» татах",
      "ПЭТ: этиленгликоль + терефталын хүчил, халаах бүрхүүл, вакуум насос, хүлээн авагч", "Механизм ба тоолуурын дэлгэц"],
    theory: "<p><b>Нэгдэх (гинжин) полимержилт:</b> эхлэл I → 2R• (k<sub>d</sub>, үр ашиг f ≈ 0.6), R• + M → RM•; өсөлт RMₙ• + M → RMₙ₊₁• (k<sub>p</sub>); төгсгөл — хоёр радикал нэгдэх (k<sub>t</sub>). " +
      "Хурд R<sub>p</sub> = k<sub>p</sub>[M](f k<sub>d</sub>[I]/k<sub>t</sub>)<sup>½</sup>, кинетик гинжний урт ν = k<sub>p</sub>[M]/(2(f k<sub>d</sub> k<sub>t</sub>[I])<sup>½</sup>), нэгдэх төгсгөлд Xn ≈ " +
      "2ν: инициатор их бол хурдан, гэхдээ богино гинж.</p>" +
      "<p><b>Конденсацын (шаталсан) полимержилт:</b> аль ч хоёр функциональ бүлэг урвалд орж бага молекул ялгаруулна: нейлон-6,6 — амид холбоо + HCl, ПЭТ — эфир холбоо + H₂O (тэнцвэрт, K ≈ 4 — сургалтын). " +
      "Карозерс: Xn = 1/(1 − p); стехиометр r = N<sub>A</sub>/N<sub>B</sub> &lt; 1 үед Xn = (1 + r)/(1 + r − 2rp); хаалттай системд p<sub>тэнц</sub> = √K/(1 + √K) ≈ 0.67 тул усыг вакуумаар зайлуулна.</p>" +
      "<p>Загварын хурдны тогтмол, Eₐ, цаг (мин) — <i>сургалтын утга</i> (бодит хугацааг богиносгосон); 240 нэгжийн төгсгөлөг загварт Xn ≤ 240. Xw/Xn — тархалтын индекс (шаталсанд p → 1 үед ≈ 2).</p>",
    safety: "Этилен шатамхай, өндөр даралтын автоклавыг зөвхөн сургагдсан ажилтан хамгаалалтын хаалттай өрөөнд ажиллуулна; органик хэт исэл (инициатор) халуунд, үрэлтэд тэсэрч болно — хөргөгчид хадгална. " +
      "Адипоилхлорид, гексаметилендиамин цочроох, идэмхий — бээлий, хамгаалах шил, татах шүүгээ; нейлоны утсыг гараар биш, саваагаар татна (HCl ялгарна). ПЭТ-ийн хайлмал 270 °C — түлэгдэх аюул, вакуум шил " +
      "хагарахаас хамгаална.",
    steps: ["ПЭ (нэгдэх)-г сонгоод «Эхлүүлэх» — эхлэл, өсөлт, төгсгөлийг дэлгэц ба загвараас ажигла", "Инициаторын тоог (жишээ нь 4 ба 16) өөрчилж дахин явуулаад Xn-ийг харьцуул",
      "Хувирал 20%, 50%, 80% орчимд «Дээж бүртгэх»", "Нейлон-6,6 ба ПЭТ-ийг явуулж Xn–p муруйг Карозерсын онолтой харьцуул (r &lt; 1, ус үлдээх)", "≥ 6 дээж бүртгэ", "«Дүгнэлт»"],
    params: [
      { k: "ty", n: "Полимержилт", opts: [["pe", "Нэгдэх: этилен → полиэтилен (радикал)"], ["ny", "Конденсац: нейлон-6,6 (диамин + дихлорангидрид)"], ["pet", "Конденсац: ПЭТ (гликоль + терефталын хүчил)"]], v: "pe" },
      { k: "I", n: "ПЭ: инициаторын (хэт исэл) молекул", min: 2, max: 20, step: 2, v: 8 },
      { k: "r", n: "Конденсац: стехиометр r = N_A/N_B", min: 0.8, max: 1, step: 0.02, v: 1 },
      { k: "dT", n: "Температур (стандарт нөхцөлөөс)", u: "°C", min: -20, max: 20, step: 5, v: 0 },
      { k: "vac", n: "ПЭТ: усыг вакуумаар зайлуулах", bool: true, v: true },
      { k: "sp", n: "Загварын хурд", u: "мин/с", min: 1, max: 5, step: 1, v: 2 },
      { k: "cv", n: "График", opts: [["xp", "Xn – хувирал p (Карозерс)"], ["mt", "Мономер – хугацаа"]], v: "xp" },
    ],
    actions: [{ k: "run", n: "Эхлүүлэх", icon: "play", pri: true }, { k: "rec", n: "Дээж бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ туршилт", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хувирал p", y: "Xn (полимержилтийн зэрэг)", type: "line", logy: true, xr: [0, 1], yr: [1, 300],
      series: [{ n: "ПЭ (нэгдэх)", c: "#e11d48" }, { n: "Нейлон-6,6", c: "#2563eb" }, { n: "ПЭТ", c: "#f59e0b" }, { n: "Карозерс", c: "#64748b" }] },
    cols: ["Төрөл", "Нөхцөл", "t, мин", "p", "Мономер, %", "Гинж / молекул", "Xn", "Xw/Xn"],
    view: { pos: [0.2, 5.8, 14.4], target: [0.2, 2.0, -0.2] },
    reset() { seed = newSeed(); runNo = 0; hist = { pe: [], ny: [], pet: [] }; recs = []; fl = fl0(); fresh(); X.act("run", { n: "Эхлүүлэх", on: false }); X.result(null); scrKey = "";
      chart(); draw(); appar(0); drawScr(); },
    onParam(k) {
      if (k === "ty" || k === "I" || k === "r") { if (t > 0) X.note("Нөхцөл өөрчлөгдсөн — шинэ туршилт эхэллээ"); fresh(); X.act("run", { n: "Эхлүүлэх", on: false }); }
      if (k === "I" && recs.some((r) => r.ty === "pe")) X.step(1);
      if (k !== "sp") chart(); scrKey = "";
    },
    onAction: (k, down) => { if (down !== false) act(k); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run) { const dtm = dt * int(P.sp, 1, 5, 2); if (isPE()) stepPE(dtm); else stepCon(dtm); hAcc += dt; if (hAcc >= 0.25 || !run) { hAcc = 0; sample(); } }
      physics(dt); draw(); if (g4(dt)) { drawScr(); } if (g5(dt)) { const st = stats(); lbB.set(`${ty().s} · p = ${nf(st.p, 2)} · Xn = ${nf(st.xn, 1)}`); appar(0); }
      if (P.ty === "ny") appar(dt);
    },
    read() {
      const st = stats();
      return [["Полимержилт", ty().s], ["Хугацаа", nf(t, 1), "мин (загвар)"], ["Температур", nf(Tk() - TK, 0), "°C"], ["Мономер", nf(st.mon * 100, 1), "%"], ["Хувирал p", nf(st.p, 3)],
        ["Xn", nf(st.xn, 1)], ["Xw/Xn", nf(st.pdi, 2)], [isPE() ? "Гинж" : "Молекул", String(st.nm)], isPE() ? ["Идэвхтэй радикал", String(st.live)] : ["Ялгарсан " + ty().by, String(jn - brk)]];
    },
    busy: () => run,
    snap: () => ({ seed, runNo, rs: R.s, t: r6(t), run, ch: chains.map((c) => [c.b.length, c.live ? 1 : 0]), prim, inits, cnt,
      ms: mols.map((m) => { let a = 0; for (const i of m) if (!bt[i]) a++; return [a, m.length - a]; }), W, Wout, jn, brk, hist, recs,
      fl: { pe: r4(fl.pe), con: r4(fl.con), peLo: fl.peLo ? 1 : 0, conLo: fl.conLo ? 1 : 0 } }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.seed, 1, 4294967295, seed); runNo = int(s.runNo, 0, 1e6, 0); R = rng(int(s.rs, 1, 4294967295, 1)); t = num(s.t, 0, 1e4, 0); run = !!s.run;
      const hs = s.hist && typeof s.hist === "object" ? s.hist : {};
      const hcl = (a) => arr(a, 120).filter(Array.isArray).map((h) => [num(h[0], 0, 1e4, 0), num(h[1], 0, 1, 0), num(h[2], 0, 1000, 0), num(h[3], 0, 100, 0)]);
      hist = { pe: hcl(hs.pe), ny: hcl(hs.ny), pet: hcl(hs.pet) };
      const f0 = s.fl && typeof s.fl === "object" ? s.fl : {};
      fl = { pe: num(f0.pe, 0, 1, 0), con: num(f0.con, 0, 1, 0), peLo: !!f0.peLo, conLo: !!f0.conLo };
      hist.pe.forEach((h) => mark("pe", h)); hist.ny.forEach((h) => mark("con", h)); hist.pet.forEach((h) => mark("con", h));
      recs = arr(s.recs, 30).filter((r) => r && typeof r === "object").map((r) => ({ ty: oneOf(r.ty, ["pe", "ny", "pet"], "pe"), I: int(r.I, 2, 20, 8), r: num(r.r, 0.8, 1, 1), vac: !!r.vac,
        p: num(r.p, 0, 1, 0), xn: num(r.xn, 0, 1000, 0), m: num(r.m, 0, 1, 1) }));
      const c0 = s.cnt && typeof s.cnt === "object" ? s.cnt : {}; cnt = { d: int(c0.d, 0, 1e6, 0), i: int(c0.i, 0, 1e6, 0), p: int(c0.p, 0, 1e6, 0), x: int(c0.x, 0, 1e6, 0) };
      W = int(s.W, 0, N, 0); Wout = int(s.Wout, 0, 1e6, 0); jn = int(s.jn, 0, 1e6, 0); brk = int(s.brk, 0, 1e6, 0);
      free = []; chains = []; mols = []; prim = int(s.prim, 0, 40, 0); inits = int(s.inits, 0, 20, 0);
      if (isPE()) { let k = 0; for (const c of arr(s.ch, N)) { const L0 = int(Array.isArray(c) ? c[0] : 0, 1, N, 1); if (k + L0 > N) break;
        chains.push({ b: Array.from({ length: L0 }, (_, j) => k + j), live: !!(Array.isArray(c) && c[1]) }); k += L0; }
        for (let i = 0; i < N; i++) { let u = false; for (const c of chains) if (c.b.includes(i)) { u = true; break; } if (!u) free.push(i); } }
      else { const na = NA(); for (let i = 0; i < N; i++) bt[i] = i < na ? 0 : 1; const pa = [], pb = []; for (let i = 0; i < N; i++) (bt[i] ? pb : pa).push(i);
        let okk = true; const ms = arr(s.ms, N).filter(Array.isArray);
        for (const m of ms) { const a = int(m[0], 0, N, 0), b = int(m[1], 0, N, 0); if (a + b < 1 || Math.abs(a - b) > 1 || a > pa.length || b > pb.length) { okk = false; break; }
          let ta = a >= b ? 0 : 1; const q = []; for (let j = 0; j < a + b; j++) { q.push(ta ? pb.pop() : pa.pop()); ta ^= 1; } mols.push(q); }
        if (!okk || pa.length || pb.length) { mols = Array.from({ length: N }, (_, i) => [i]); W = jn = brk = 0; } }
      layout(); dirty = true; scrKey = ""; X.act("run", { n: run ? "Түр зогсоох" : "Эхлүүлэх", on: run }); chart(); draw(); appar(0); drawScr();
    },
    dispose() {},
  };
  return I;
};

/* ======================= pol — холбооны ба молекулын туйлшрал, урсгал хазайлгах, холилдох ======================= */
M.pol = (X) => {
  const P = X.p;
  // [түлхүүр, нэр, SMILES, μ туршлагын, D (лавлах)]
  const PM = [["co2", "Нүүрстөрөгчийн давхар исэл", "O=C=O", 0], ["h2o", "Ус", "O", 1.85], ["ccl4", "Тетрахлорметан", "ClC(Cl)(Cl)Cl", 0], ["chcl3", "Трихлорметан (хлороформ)", "ClC(Cl)Cl", 1.04],
    ["ch2cl2", "Дихлорметан", "ClCCl", 1.6], ["ch3cl", "Хлорметан", "CCl", 1.87], ["ch4", "Метан", "C", 0], ["nh3", "Аммиак", "N", 1.47], ["bf3", "Борын трифторид", "FB(F)F", 0],
    ["hcl", "Устөрөгчийн хлорид", "Cl", 1.08], ["meoh", "Метанол", "CO", 1.7], ["acet", "Пропанон (ацетон)", "CC(C)=O", 2.88], ["etoh", "Этанол", "CCO", 1.69], ["hex", "Гексан", "CCCCCC", 0]];
  const PK = Object.fromEntries(PM.map(([k, n, smi, mu]) => [k, { k, n, smi, mu }]));
  // холбооны диполь момент, D (сургалтын хүснэгт): чиглэл δ+ → δ− (химийн тэмдэглэгээ)
  const BM = { "C-H": 0.4, "H-O": 1.51, "H-N": 1.31, "C-Cl": 1.46, "C-O": 0.74, "C=O": 2.33, "C-F": 1.41, "B-F": 1.6, "Cl-H": 1.08, "C-C": 0 };
  const bmu = (a, b, o) => BM[[a, b].sort().join(o === 2 ? "=" : "-")] ?? Math.abs(EL[a].x - EL[b].x);
  // шингэн: [түлхүүр, нэр, томьёо, μ D, ρ г/мл, устай холилдох, өнгө, молекулын түлхүүр]
  const LQ = [["h2o", "Ус", "H₂O", 1.85, 1.0, 1, "#cfe8ff", "h2o"], ["etoh", "Этанол", "C₂H₅OH", 1.69, 0.789, 1, "#e0f2fe", "etoh"], ["acet", "Пропанон", "(CH₃)₂CO", 2.88, 0.784, 1, "#eef2ff", "acet"],
    ["chcl3", "Трихлорметан", "CHCl₃", 1.04, 1.48, 0, "#f1f5f9", "chcl3"], ["ch2cl2", "Дихлорметан", "CH₂Cl₂", 1.6, 1.33, 0, "#f8fafc", "ch2cl2"], ["ccl4", "Тетрахлорметан", "CCl₄", 0, 1.59, 0, "#f5f5f4", "ccl4"],
    ["hex", "Гексан", "C₆H₁₄", 0, 0.655, 0, "#fefce8", "hex"]].map(([k, n, f, mu, rho, mis, c, mol]) => ({ k, n, f, mu, rho, mis, c, mol }));
  const LK = Object.fromEntries(LQ.map((l) => [l.k, l]));
  const DIP = {};
  function dip(k) {
    if (DIP[k]) return DIP[k]; const m = embed(PK[k].smi), v = new T.Vector3(), bl = [], cls = {}, q = new Array(m.n).fill(0);
    for (const [i, j, o] of m.bd) { const a = m.at[i], b = m.at[j], dx = Math.abs(EL[a].x - EL[b].x), nm = (EL[a].x <= EL[b].x ? a + (o === 2 ? "=" : "–") + b : b + (o === 2 ? "=" : "–") + a);
      cls[nm] = dx; q[i] += (EL[b].x - EL[a].x) * 0.25; q[j] += (EL[a].x - EL[b].x) * 0.25;
      const mu = bmu(a, b, o); if (mu < 0.05) continue; const [p, n] = EL[a].x < EL[b].x ? [i, j] : [j, i];
      const d = new T.Vector3().fromArray(m.P[n]).sub(new T.Vector3().fromArray(m.P[p])).normalize(); v.addScaledVector(d, mu); bl.push({ p, n, mu, d }); }
    const mag = v.length(); return (DIP[k] = { m, v, mag: mag < 0.05 ? 0 : mag, bl, cls, q });
  }
  const klass = (dx) => (dx < 0.4 ? "туйлгүй ковалент" : dx <= 1.7 ? "туйлт ковалент" : "ионы шинжтэй");
  let seed = 1, gs = {}, gAt = {}, seen = {}, q = 0, qs = "+", flow = false, vol = 50, nM = 0, mx = {}, used = { "+": 0, "-": 0 }, meas = {};
  const L0 = () => LK[P.lq] || LQ[0], rcm = () => +P.r;
  const gfun = (mu) => 0.02 + (0.98 * mu * mu) / (mu * mu + 0.5);
  const defl = () => (P.rod === "0" ? 0 : Math.min(45, 18 * q * gfun(L0().mu) * (2 / rcm()) ** 1.5)); // мм, шугамын түвшинд (сургалтын загвар)

  /* ---- 3D ---- */
  const MX = -3.1, MZ = -0.6, tt = turntable(X, MX, MZ, 3.0);
  const AR = arrows(X, 17, tt.piv); X.tag(AR.sh, "Холбооны диполь (δ+ → δ−); улбар шар — молекулын диполь момент (вектор нийлбэр)");
  const SX = 0.5, SZ = 0.2, YT = 1.9, YB = 0.5, YR = 0.75;
  const st = rodStand(X, 5.0); X.add(st.g, SX, 0, SZ - 0.9); st.arm(4.3, 0.9);
  const bur = X.vessel("burette", { r: 0.08, h: 3.0, color: "#e0f2fe", op: 0.45, level: 1, marks: 50, every: 10, markLabels: (i) => 50 - i }); X.add(bur.g, SX, YT, SZ);
  X.tag(bur.g, "Бюретка — туршиж буй шингэн (цоргыг нээхэд нарийн урсгал)", () => act("flow"));
  const bk = X.vessel("beaker", { r: 0.5, h: 0.8, color: "#e0f2fe", op: 0.4, level: 0.3 }); X.add(bk.g, SX + 0.15, 0, SZ); X.tag(bk.g, "Хүлээн авах аяга");
  const NSEG = 16, stm = imesh(X, cylU(8), own(X, "#ffffff", { r: 0.1, op: 0.85 }), NSEG, null, "#bae6fd"); X.tag(stm, "Шингэний урсгал");
  const rodM = own(X, "#9ca3af", { r: 0.3, e: "#facc15", ei: 0 }), rod = X.cyl(0.05, 0.05, 1.5, rodM, { seg: 16 }); rod.rotation.x = Math.PI / 2; X.add(rod, SX + 0.3, 1.35, SZ - 0.75);
  X.tag(rod, "Цэнэгтэй саваа: шил (торгоор үрэхэд +), эбонит/хуванцар (ноосоор үрэхэд −)", () => act("rub"));
  const rul = X.screen(0.75, 0.15, { px: 640, bg: "#fef3c7" }); X.add(rul.mesh, SX + 0.25, YR, SZ - 0.16); X.tag(rul.mesh, "Миллиметрийн шугам (0 — цэнэггүй үеийн урсгал)");
  rul.set((c, W, H) => { c.strokeStyle = c.fillStyle = "#1f2937"; c.textAlign = "center"; c.font = "700 26px Manrope, sans-serif";
    for (let mm = -10; mm <= 64; mm++) { const x = W * ((mm / 100 + 0.1) / 0.75); if (x < 2 || x > W - 2) continue; const big = mm % 10 === 0, mid = mm % 5 === 0;
      c.lineWidth = big ? 3 : 1.5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H * (big ? 0.5 : mid ? 0.36 : 0.22)); c.stroke(); if (big) c.fillText(String(mm), x, H * 0.78); } });
  [["#f5f5f4", "Торго"], ["#a16207", "Ноос"]].forEach(([c, n], i) => { const b = X.rbox(0.5, 0.05, 0.4, 0.02, c, { r: 0.95 }); X.add(b, SX + 1.0 + i * 0.6, 0, SZ + 1.2); X.tag(b, n + "ны өөдөс — саваа үрэх"); });
  LQ.forEach((l, i) => { const b = X.bottle({ label: l.f, color: l.k === "h2o" ? "#0ea5e9" : "#8a5a2b", h: 0.7, r: 0.2 }); X.add(b, -4.7 + i * 0.46, 0, -2.6); X.tag(b, `${l.n} ${l.f} (ρ = ${l.rho} г/мл)`); });
  const RKX = (i) => 2.75 + i * 0.44, ML = LQ.filter((l) => l.k !== "h2o");
  X.add(X.rbox(2.9, 0.08, 0.7, 0.03, "#e2e8f0"), 3.85, 0, 0.5); X.add(X.box(2.9, 0.05, 0.7, own(X, "#cbd5e1", { op: 0.3 })), 3.85, 0.35, 0.5);
  const mt = ML.map((l, i) => { const v = X.vessel("tube", { r: 0.16, h: 1.3, color: l.c, op: 0.45, level: 0.25 }); X.add(v.g, RKX(i), 0.08, 0.5);
    X.tag(v.g, `${l.n} + ус (+ I₂ талст) — дарж сонгох`, () => { X.setParam("lq", l.k); onParam("lq"); });
    const tm = own(X, "#fde68a", { op: 0.5, r: 0.15 }), top = X.cyl(0.138, 0.138, 1, tm, { seg: 18 }); top.visible = false; v.g.add(top);
    X.add(X.text(l.f, { w: 0.42, size: 40, color: "#0f172a", bg: "#f8fafc" }), RKX(i), 0.2, 0.9); return { v, tm, top, l, sh: 0 }; });
  const lbM = X.label("", [MX + 0.9, 4.35, MZ]), lbS = X.label("", [SX + 1.05, 2.6, SZ], { cls: "big" });
  // вектор нийлбэрийн диаграм: холбооны диполиудыг толгой-сүүлээр залгаж, үр дүнг (μ) улбар шар сумаар
  const VDX = -1.15, VDZ = -1.9, vd = X.screen(1.9, 1.7, { px: 420, bg: "#0b1220" }); X.add(vd.mesh, VDX, 2.0, VDZ + 0.05, 0.2);
  X.add(X.rbox(0.5, 0.06, 0.4, 0.02, "#334155"), VDX, 0, VDZ); X.add(X.box(0.06, 1.2, 0.06, "#475569"), VDX, 0.05, VDZ);
  X.tag(vd.mesh, "Вектор нийлбэрийн диаграм — холбооны диполиуд толгой-сүүлээр, улбар шар — молекулын μ");
  let vdKey = "";
  function drawVD() {
    const k = mol().k, key = `${k}|${seen[k] ? 1 : 0}`; if (key === vdKey) return; vdKey = key; const d = dip(k);
    // хавтгай: дээш — молекулын μ-ийн чиглэл, хажуу — түүнд перпендикуляр хамгийн том бүрдэл (μ = 0 бол загварын x–y)
    const e1 = new T.Vector3(0, 1, 0), e2 = new T.Vector3(1, 0, 0), t = new T.Vector3();
    if (d.mag > 0) { e1.copy(d.v).normalize(); let best = 0; for (const b of d.bl) { t.copy(b.d).addScaledVector(e1, -b.d.dot(e1)); if (t.lengthSq() > best) { best = t.lengthSq(); e2.copy(t); } }
      if (best < 1e-6) e2.set(1, 0, 0).addScaledVector(e1, -e1.x); e2.normalize(); }
    const v2 = d.bl.map((b) => [b.d.dot(e2) * b.mu, -b.d.dot(e1) * b.mu]);
    vd.set((c, W, H) => {
      c.fillStyle = "#e2e8f0"; c.font = "700 28px Manrope, sans-serif"; c.textAlign = "left"; c.textBaseline = "top"; c.fillText(`Σ μ — ${d.m.form}`, 18, 14);
      if (!seen[k]) { c.font = "600 24px Manrope, sans-serif"; c.fillStyle = "#94a3b8"; c.fillText("Таамаглаад «Вектор нийлбэр»", 18, H / 2 - 24); c.fillText("дарахад диаграм гарна", 18, H / 2 + 10); return; }
      let x = 0, y = 0, x0 = 0, x1 = 0, y0 = 0, y1 = 0; for (const [a, b] of v2) { x += a; y += b; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const sc = Math.min((W - 90) / Math.max(0.6, x1 - x0), (H - 150) / Math.max(0.6, y1 - y0)), ox = 45 + (W - 90 - (x1 - x0) * sc) / 2 - x0 * sc, oy = 75 - y0 * sc;
      const arrow = (ax, ay, bx, by, col, lw) => { const L = Math.hypot(bx - ax, by - ay); if (L < 2) return; const ux = (bx - ax) / L, uy = (by - ay) / L, h = Math.min(16, L * 0.45);
        c.strokeStyle = c.fillStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx - ux * h, by - uy * h); c.stroke();
        c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - ux * h - uy * h * 0.5, by - uy * h + ux * h * 0.5); c.lineTo(bx - ux * h + uy * h * 0.5, by - uy * h - ux * h * 0.5); c.closePath(); c.fill(); };
      x = 0; y = 0; for (const [a, b] of v2) { arrow(ox + x * sc, oy + y * sc, ox + (x + a) * sc, oy + (y + b) * sc, "#60a5fa", 4); x += a; y += b; }
      if (d.mag > 0) arrow(ox, oy, ox + x * sc, oy + y * sc, "#f97316", 7); else { c.fillStyle = "#f97316"; c.beginPath(); c.arc(ox, oy, 9, 0, TAU); c.fill(); }
      c.fillStyle = "#e2e8f0"; c.font = "700 25px Manrope, sans-serif"; c.textBaseline = "bottom";
      c.fillText(d.mag > 0 ? `μ = ${nf(d.mag, 2)} D — туйлт` : "μ = 0: хэлхээ эхэндээ буцна — туйлгүй", 18, H - 14);
    });
  }
  function chartUpd() {
    if (P.cv === "mu") { const ks = PM.map((p) => p[0]).filter((k) => seen[k]).slice(-6);
      X.chartCfg({ x: "Молекул: хар — вектор нийлбэр, саарал — туршлагын", y: "μ, D", yr: [0, 3.2], lines: [] });
      X.bars(ks.length ? ks.flatMap((k) => [[dip(k).m.form, +dip(k).mag.toFixed(2), "#1e293b"], [dip(k).m.form, PK[k].mu, "#94a3b8"]]) : [["—", 0, "#cbd5e1"]]); return; }
    X.bars(null); X.chartCfg({ x: "μ (туршлагын), D", y: "Хазайлт, мм", xr: [0, 3], yr: [0, 45], lines: [] });
  }

  /* ---- үйл ажиллагаа ---- */
  const K = seqr(), _a = new T.Vector3(), _b = new T.Vector3();
  const mol = () => PK[P.mol] || PK.co2;
  function molShow() { const d = dip(mol().k); tt.mv.set(mol().smi, 3.0, 0.62); lbM.set(`${mol().n} · ${d.m.form}`); paintMol(); }
  function paintMol() { const d = dip(mol().k); tt.mv.draw(P.col === "q" ? (i) => { const z = d.q[i]; return mix("#f1f5f9", z < 0 ? "#dc2626" : "#2563eb", Math.min(1, Math.abs(z) / 0.35)); } : null); }
  let grow = 1;
  function drawArrows() {
    const d = dip(mol().k), S = tt.mv.S, k0 = mol().k; let i = 0;
    if (P.arr) for (const b of d.bl) { if (i >= 16) break; const pa = d.m.P[b.p], pn = d.m.P[b.n]; _a.set((pa[0] + pn[0]) / 2, (pa[1] + pn[1]) / 2, (pa[2] + pn[2]) / 2).multiplyScalar(S);
      const len = Math.min(1.25, 0.32 * b.mu) * S * 2.2; _a.addScaledVector(b.d, -len / 2); _b.set(0, 0, 1).cross(b.d); if (_b.lengthSq() < 0.01) _b.set(0, 1, 0).cross(b.d); _b.normalize();
        _a.addScaledVector(_b, 0.22 * S);
      AR.set(i++, _a, b.d, len, 0.018, "#2563eb"); }
    for (; i < 16; i++) AR.off(i);
    if (seen[k0] && d.mag > 0) { _b.copy(d.v).normalize(); const len = 0.42 * d.mag * grow; _a.copy(_b).multiplyScalar(-len / 2); AR.set(16, _a, _b, len, 0.04, "#f97316"); } else AR.off(16);
    AR.done();
  }
  function reveal() {
    const k = mol().k, d = dip(k), g = gs[k] || "none", truth = d.mag > 0 ? "pol" : "non";
    if (seen[k]) { grow = 0; return X.note(`${mol().n}: μ = ${nf(d.mag, 2)} D (вектор нийлбэр), туршлагын ${nf(PK[k].mu, 2)} D`); }
    seen[k] = 1; gAt[k] = g; grow = 0; X.step(1); chartUpd();
    const cl = Object.entries(d.cls).map(([nm, dx]) => `${nm} Δχ = ${nf(dx, 2)} (${klass(dx)})`).join("; ");
    X.row([`${mol().n} ${d.m.form}`, +d.mag.toFixed(2), PK[k].mu, "—", "—", `${g === "none" ? "таамаглаагүй" : `таамаг: ${g === "pol" ? "туйлт" : "туйлгүй"} ${ok(g === truth)}`}; ${cl}`]);
    X.note(d.mag > 0 ? `Холбооны диполиуд бие биеэ саармагжуулдаггүй — туйлт молекул (μ ≈ ${nf(d.mag, 2)} D)` : "Тэгш хэмтэй: холбооны диполиудын вектор нийлбэр 0 — туйлгүй молекул", g !== "none" && g !== truth);
    if (Object.keys(seen).length >= 6) X.step(5);
  }
  function measure() {
    if (!flow) return X.note("Эхлээд бюреткийн цоргыг нээж урсгал гаргана", true);
    const k = nM++, dt0 = defl(), dm = Math.max(0, Math.round((dt0 * (1 + 0.05 * hg(seed, 200 + k)) + 0.3 * hg(seed, 300 + k)) * 2) / 2), L1 = L0();
    if (P.rod !== "0") used[P.rod === "-" ? "-" : "+"] = 1; meas[L1.k] = Math.max(meas[L1.k] || 0, dm + 0.001);
    X.row([`${L1.n} ${L1.f}`, "—", L1.mu, dm, "—", `саваа ${P.rod === "0" ? "цэнэггүй" : P.rod === "+" ? "(+) шил" : "(−) эбонит"}, r = ${rcm()} см, цэнэг ${nf(q * 100, 0)}%`]);
    if (P.rod !== "0") X.plot(P.rod === "-" ? 1 : 0, L1.mu, dm); X.step(2);
    X.note(dm >= 2 ? `${L1.n}: урсгал саваа руу ${nf(dm, 1)} мм хазайлаа — туйлт молекулууд цахилгаан оронд эргэж татагдана`
      : `${L1.n}: хазайлт бараг алга (${nf(dm, 1)} мм)${P.rod === "0" || q < 0.05 ? " — саваа цэнэггүй" : " — туйлгүй шингэн"}`);
  }
  function mixT() {
    const L1 = L0(); if (L1.k === "h2o") return X.note("Ус устайгаа холилдох нь ойлгомжтой — өөр шингэн сонгоно", true);
    const i = ML.findIndex((l) => l.k === L1.k), T1 = mt[i]; if (K.busy()) return X.note("Сэгсэрч байна — хүлээнэ үү", true);
    mx[L1.k] = 1; T1.sh = 0; X.step(3);
    K.seq(1.4, (e, kk) => { T1.v.g.rotation.z = 0.35 * Math.sin(kk * 30) * (1 - kk); T1.sh = kk; }, () => { T1.v.g.rotation.z = 0; T1.sh = 1; });
    const lay = L1.mis ? "нэг фаз — холилдоно" : `2 давхарга: ${L1.rho > 1 ? "доод" : "дээд"} нь ${L1.n}`;
    X.row([`${L1.n} ${L1.f}`, "—", L1.mu, "—", lay, L1.mis ? "I₂ бор өнгөөр бүх уусмалд" : `I₂ ${L1.n}-ы давхаргад ягаан нил — туйлгүй I₂ туйлгүй уусгагчид илүү уусна`]);
  }
  function act(k) {
    if (k === "rev") return reveal();
    if (k === "rub") { if (P.rod === "0") return X.note("Савааны төрлийг (+ шил эсвэл − эбонит) сонгоод үрнэ", true); q = 1; qs = P.rod;
      X.note(P.rod === "+" ? "Шилэн саваа торгоор үрэгдэж (+) цэнэглэгдлээ" : "Эбонит саваа ноосоор үрэгдэж (−) цэнэглэгдлээ"); return; }
    if (k === "flow") { if (!flow && vol <= 0.5) { vol = 50; X.note("Бюреткийг дахин дүүргэв"); } flow = !flow; X.act("flow", { n: flow ? "Цорго хаах" : "Цорго нээх", on: flow }); return; }
    if (k === "meas") return measure();
    if (k === "mix") return mixT();
    if (k === "chk") return summary();
  }
  function summary() {
    const ck = (k) => gAt[k] && gAt[k] === (dip(k).mag > 0 ? "pol" : "non");
    const four = ["co2", "h2o", "ccl4", "chcl3"], other = PM.map((p) => p[0]).filter((k) => !four.includes(k) && ck(k)).length;
    const ml = Object.keys(meas), nonp = ml.some((k) => LK[k].mu === 0), nmx = Object.keys(mx).length;
    const c = four.map((k) => [10, ck(k), `${PK[k].n}: таамаг ${gAt[k] ? (gAt[k] === "pol" ? "туйлт" : gAt[k] === "non" ? "туйлгүй" : "—") : "—"} → μ = ${nf(dip(k).mag, 2)} D`]).concat([
      [10, other >= 2, `Бусад ≥ 2 молекулыг зөв таамагласан (${other})`], [15, ml.length >= 4 && nonp, `Урсгалын хазайлт ≥ 4 шингэнд, туйлгүйг оролцуулан (${ml.length})`],
      [10, used["+"] && used["-"], "Хоёр төрлийн цэнэгтэй саваа (+ ба −) — хоёулаа татна"], [15, nmx >= 3, `Устай холих сорил ≥ 3 шингэн (${nmx})`],
        [10, Object.keys(seen).length >= 6, `≥ 6 молекулын вектор нийлбэрийг шалгасан (${Object.keys(seen).length})`]]);
    const sc = c.reduce((a, [w, b]) => a + (b ? w : 0), 0); X.step(5);
    X.result(`<b>Туйлшралын дүгнэлт — ${sc}/100</b><br>${c.map(([w, b, s]) => `${ok(b)} ${esc(s)} — ${b ? w : 0}/${w}`).join("<br>")}<br>` +
      "CO₂ (шугаман) ба CCl₄ (тетраэдр) туйлт холбоотой ч тэгш хэмийн улмаас диполиуд саармагжиж <b>туйлгүй</b>; H₂O (өнцөгт) ба CHCl₃ (нэг H нь тэгш хэмийг эвддэг) <b>туйлт</b>. " +
      "Туйлт шингэний урсгал (+) ба (−) аль ч саваа руу татагдана (диполь эргэж, жигд бус оронд татагдана); туйлгүй шингэн бараг хазайхгүй. «Төстэй нь төстэйдээ уусна»: туйлт шингэн устай холилдож, туйлгүй " +
      "нь тусдаа давхарга үүсгэнэ, I₂ туйлгүй давхаргад ягаан нил.");
  }

  /* ---- дүрслэл ---- */
  const g10 = gate(10); let dCur = 0;
  function render(dt) {
    tt.spin(dt, !!P.spin); grow = Math.min(1, grow + dt * 1.5); drawArrows();
    dCur += (defl() - dCur) * Math.min(1, dt * 4); const L1 = L0(), dd = (flow ? dCur : 0) / 100 / Math.pow((YT - YR) / (YT - YB), 1.7);
    for (let i = 0; i < NSEG; i++) { if (!flow) { hide(stm, i); continue; } const s0 = i / NSEG, s1 = (i + 1) / NSEG, y0 = lerp(YT, YB, s0), y1 = lerp(YT, YB, s1), sx = P.rod === "-" || P.rod === "+" ? 1 : 0;
      _a.set(SX + sx * dd * s0 ** 1.7, y0, SZ); _b.set(SX + sx * dd * s1 ** 1.7, y1, SZ); seg(stm, i, _a, _b, 0.012); }
    U(stm); paint(stm.material, L1.c === "#f5f5f4" || L1.c === "#f8fafc" ? "#e2e8f0" : L1.c);
    bur.setColor(L1.c, 0.5); bur.setLevel(vol / 50); bk.setColor(L1.c, 0.45);
    paint(rodM, P.rod === "-" ? "#111827" : P.rod === "+" ? "#e5e7eb" : "#9ca3af"); rodM.emissiveIntensity = P.rod === "0" ? 0 : 0.6 * q; rod.position.x = SX + 0.06 + rcm() / 10;
    mt.forEach((T1) => { const l = T1.l, m = mx[l.k], v = T1.v, k = ease(clamp((T1.sh - 0.6) / 0.4, 0, 1));
      if (!m) { v.setColor(l.c, 0.45); v.setLevel(0.25); T1.top.visible = false; return; }
      v.setLevel(0.5); if (l.mis) { v.setColor("#b45309", 0.55); T1.top.visible = false; return; }
      const org = l.k === "hex" || l.k === "ccl4" ? "#7e22ce" : "#a21caf", aq = "#fde68a", bot = l.rho > 1 ? org : aq, topc = l.rho > 1 ? aq : org;
      v.setColor(mix("#c4b5fd", bot, k), lerp(0.5, 0.8, k)); T1.top.visible = k > 0.02; const y0 = lerp(v.prof.y0, v.prof.y1, 0.25), y1 = lerp(v.prof.y0, v.prof.y1, 0.5);
      T1.top.position.y = y0; T1.top.scale.y = Math.max(0.001, (y1 - y0) * k); paint(T1.tm, topc); T1.tm.opacity = 0.75 * k; });
    drawVD(); if (g10(dt)) lbS.set(flow ? `${L1.n} · ${P.rod === "0" ? "саваа цэнэггүй" : `саваа ${P.rod === "+" ? "+" : "−"} ${nf(q * 100, 0)}%`} · хазайлт ≈ ${nf(dCur, 1)} мм` : `${L1.n} · цорго хаалттай`);
  }

  return {
    title: "Холбооны ба молекулын туйлшрал: Δχ, диполь моментын вектор нийлбэр, урсгал хазайлгах, холилдох",
    goal: "Цахилгаан сөрөг чанарын зөрүүгээр (Δχ) <b>холбооны туйлшралыг</b> ангилж, холбооны диполь моментуудыг <b>вектороор нэмж</b> молекулын туйлшралыг тогтоох " +
      "(CO₂ ↔ H₂O, CCl₄ ↔ CHCl₃ г.м.); <b>цэнэгтэй саваагаар шингэний урсгалыг хазайлгаж</b> хэмжих, шингэнийг <b>устай холих</b> сорилоор «төстэй нь төстэйдээ уусна» дүрмийг батлах.",
    kit: ["Молекулын 3D загвар (эргэдэг тавцан), холбооны ба молекулын диполь сум", "Бюретка 50 мл, штатив, хүлээн авах аяга, миллиметрийн шугам", "Шилэн саваа + торго (+), эбонит саваа + ноос (−)",
      "Ус, этанол, пропанон, трихлорметан, дихлорметан, тетрахлорметан, гексан", "Хуруу шил, иодын (I₂) талст"],
    theory: "<p><b>Холбооны туйлшрал:</b> Δχ = |χ<sub>A</sub> − χ<sub>B</sub>| (Полинг): &lt; 0.4 — туйлгүй ковалент (C–H 0.35), 0.4–1.7 — туйлт ковалент (O–H 1.24, C–Cl 0.61, C=O 0.89), &gt; 1.7 — ионы " +
      "шинжтэй (B–F 1.94). " +
      "Илүү сөрөг атом δ−, нөгөө нь δ+. Холбооны диполь момент μ<sub>холб</sub> = q·d (D, сургалтын хүснэгт: C–H 0.4, O–H 1.51, N–H 1.31, C–Cl 1.46, C=O 2.33, C–O 0.74).</p>" +
      "<p><b>Молекулын диполь момент</b> = холбооны диполиудын <b>вектор нийлбэр</b>: CO₂ (шугаман, O=C=O 180°) ба CCl₄, BF₃, CH₄ (тэгш хэмтэй) — 0; H₂O (104.5°): 2·1.51·cos 52.25° ≈ 1.85 D; CHCl₃: тэгш " +
      "хэм эвдэрсэн — туйлт. " +
      "Нэмэлт аргын утга туршлагын утгаас (лавлах: H₂O 1.85, CHCl₃ 1.04, CH₂Cl₂ 1.60, NH₃ 1.47, ацетон 2.88 D) зөрөх нь орлуулагчдын харилцан индукцаас; тэг ба тэг бишийг зөв таамаглана.</p>" +
      "<p><b>Урсгал хазайлгах:</b> цэнэгтэй савааны жигд бус цахилгаан оронд туйлт молекул эргэж, хүчтэй орон руу татагдана — (+) ба (−) саваа аль аль нь татна; хазайлт ∝ q·f(μ)/r<sup>1.5</sup> (сургалтын загвар). " +
      "<b>Холилдох:</b> туйлт ↔ туйлт (H-холбоо) холилдоно; туйлгүй шингэн устай холилдохгүй, нягтаараа давхарлана (CCl₄ 1.59, CHCl₃ 1.48 — доор; гексан 0.66 — дээр); I₂ туйлгүй давхаргад ягаан нил.</p>" +
      "<p><b>Вектор нийлбэрийн диаграм:</b> холбооны диполь бүрийг сум болгон дараагийнхыг өмнөхийн толгойд залгана; хэлхээ эхэндээ буцаж ирвэл μ = 0 (CO₂, CCl₄, BF₃), " +
      "эс бөгөөс эхнээс төгсгөл хүртэлх улбар шар сум нь молекулын диполь момент. Диаграм нь μ-ийн чиглэлийг агуулсан хавтгай дээрх проекц.</p>",
    safety: "Тетрахлорметан, трихлорметан хортой (элэг), дихлорметан, гексан дэгдэмхий — зөвхөн татах шүүгээнд, бага хэмжээгээр; сургуулийн лабораторид CCl₄-ийг циклогексанаар орлуулна. Пропанон, этанол, " +
      "гексан шатамхай — задгай галгүй. " +
      "Иод арьс будна, уур нь цочроох — бээлий, хамгаалах шил. Хаягдлыг галоген/галогенгүй органик хаягдлын саванд тусад нь цуглуулна.",
    steps: ["Молекул сонгож «Миний таамаг»-т туйлт/туйлгүй гэж таамагла", "«Вектор нийлбэр» — холбооны диполиудыг нэмж молекулын μ-г харж таамгаа шалга (CO₂, H₂O, CCl₄, CHCl₃ заавал)",
      "Шингэн сонгож цоргыг нээ, саваа үрж ойртуулаад «Хазайлт хэмжих» (+ ба − саваа, ≥ 4 шингэн)", "«Устай холих (+I₂)» — ≥ 3 шингэнд нэг фаз эсвэл давхаргыг ажигла", "Δχ-аар холбооны төрлийг ангил (заалт)",
        "≥ 6 молекул шалгаад «Дүгнэлт»"],
    params: [
      { k: "mol", n: "Молекул", opts: PM.map(([k, n, smi]) => [k, `${embed(smi).form} — ${n}`]), v: "co2" },
      { k: "g", n: "Миний таамаг (сонгосон молекул)", opts: [["none", "— сонгоогүй —"], ["pol", "Туйлт молекул (μ > 0)"], ["non", "Туйлгүй молекул (μ = 0)"]], v: "none" },
      { k: "col", n: "Атомын өнгө", opts: [["cpk", "CPK өнгө"], ["q", "Хэсгийн цэнэг: улаан δ−, цэнхэр δ+"]], v: "cpk" },
      { k: "arr", n: "Холбооны диполь сум", bool: true, v: true },
      { k: "spin", n: "Загварыг эргүүлэх", bool: true, v: true },
      { k: "lq", n: "Шингэн (урсгал, холих)", opts: LQ.map((l) => [l.k, `${l.n} ${l.f}`]), v: "h2o" },
      { k: "rod", n: "Саваа", opts: [["+", "Шилэн саваа (+, торгоор)"], ["-", "Эбонит саваа (−, ноосоор)"], ["0", "Цэнэггүй саваа"]], v: "+" },
      { k: "r", n: "Савааны зай урсгалаас", u: "см", min: 1, max: 5, step: 0.5, v: 2 },
      { k: "cv", n: "График", opts: [["defl", "Хазайлт ↔ μ (цэг)"], ["mu", "μ: вектор нийлбэр ↔ туршлагын"]], v: "defl" },
    ],
    actions: [{ k: "rev", n: "Вектор нийлбэр", icon: "arrow", pri: true }, { k: "rub", n: "Саваа үрэх", icon: "zap" }, { k: "flow", n: "Цорго нээх", icon: "drop" }, { k: "meas", n: "Хазайлт хэмжих", icon: "rec" },
      { k: "mix", n: "Устай холих (+I₂)", icon: "flask" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "μ (туршлагын), D", y: "Хазайлт, мм", type: "scatter", xr: [0, 3], yr: [0, 45], series: [{ n: "Саваа (+)", c: "#e11d48" }, { n: "Саваа (−)", c: "#2563eb" }] },
    cols: ["Бодис", "μ вектор, D", "μ туршл., D", "Хазайлт, мм", "Устай", "Тайлбар"],
    view: { pos: [0.2, 5.6, 13.2], target: [0.2, 2.0, -0.2] },
    reset() { K.clear(); seed = newSeed(); gs = {}; gAt = {}; seen = {}; q = 0; qs = "+"; flow = false; vol = 50; nM = 0; mx = {}; used = { "+": 0, "-": 0 }; meas = {}; grow = 1; dCur = 0;
      mt.forEach((T1) => { T1.sh = 1; T1.v.g.rotation.z = 0; }); X.act("flow", { n: "Цорго нээх", on: false }); X.setParam("g", "none"); X.result(null); vdKey = ""; molShow(); chartUpd(); render(0); },
    onParam(k) {
      if (k === "cv") chartUpd();
      if (k === "mol") { X.setParam("g", gs[P.mol] || "none"); grow = 1; molShow(); X.step(0); }
      if (k === "g") { if (seen[P.mol]) { X.setParam("g", gAt[P.mol] || "none"); return X.note("Энэ молекулын вектор нийлбэрийг аль хэдийн харсан — таамаг түгжигдсэн", true); } gs[P.mol] = P.g; }
      if (k === "col") paintMol();
      if (k === "lq") { vol = 50; flow = false; X.act("flow", { n: "Цорго нээх", on: false }); if (PK[L0().mol] && P.mol !== L0().mol) { X.setParam("mol", L0().mol); X.setParam("g", gs[P.mol] || "none"); molShow(); } }
      if (k === "rod" && P.rod !== qs) q = 0;
    },
    onAction: (k, down) => { if (down !== false) act(k); },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); K.run(dt);
      if (q > 0) { q *= Math.exp(-dt / 40); if (q < 0.01) q = 0; } if (flow) { vol = Math.max(0, vol - 2 * dt);
      if (vol <= 0) { flow = false; X.act("flow", { n: "Цорго нээх", on: false }); X.note("Бюретка хоосорлоо — цоргыг дахин нээхэд дүүргэнэ"); } } render(dt); },
    read() {
      const k = mol().k, d = dip(k), sn = !!seen[k], cl = Object.entries(d.cls);
      return [["Молекул", `${d.m.form} — ${mol().n}`], ["Холбоо, Δχ", cl.map(([nm, dx]) => `${nm} ${nf(dx, 2)}`).join(" · ")], ["Холбооны төрөл", [...new Set(cl.map(([, dx]) => klass(dx)))].join("; ")],
        ["μ (вектор нийлбэр)", sn ? nf(d.mag, 2) : "?", sn ? "D" : ""], ["μ (туршлагын)", sn ? nf(PK[k].mu, 2) : "?", sn ? "D" : ""], ["Шингэн", `${L0().n} ${L0().f}`],
        ["Савааны цэнэг", P.rod === "0" ? "0" : `${P.rod === "+" ? "+" : "−"}${nf(q * 100, 0)}`, "%"], ["Хазайлт", flow ? nf(defl(), 1) : "—", "мм"],
        ["Зөв таамаг", `${Object.keys(gAt).filter((x) => gAt[x] === (dip(x).mag > 0 ? "pol" : "non")).length} / ${Object.keys(seen).length}`],
        ["Хазайлт хэмжсэн шингэн", String(Object.keys(meas).length)], ["Устай хольсон", `${Object.keys(mx).length} / ${ML.length}`]];
    },
    busy: () => K.busy() || flow || q > 0,
    snap: () => ({ seed, gs, gAt, seen, q: r4(q), qs, flow, vol: r4(vol), nM, mx, used, meas }),
    load(s) {
      if (!s || typeof s !== "object") return; K.clear();
      const keys = PM.map((p) => p[0]), ob = (o, f) => { const r = {};
        if (o && typeof o === "object") for (const k of keys.concat(LQ.map((l) => l.k))) if (Object.hasOwn(o, k)) { const v = f(o[k], k); if (v != null) r[k] = v; } return r; };
      seed = int(s.seed, 1, 4294967295, seed); gs = ob(s.gs, (v) => oneOf(v, ["none", "pol", "non"], null)); gAt = ob(s.gAt, (v) => oneOf(v, ["none", "pol", "non"], null));
        seen = ob(s.seen, (v, k) => (PK[k] && v ? 1 : null));
      q = num(s.q, 0, 1, 0); qs = oneOf(s.qs, ["+", "-", "0"], "+"); flow = !!s.flow; vol = num(s.vol, 0, 50, 50); nM = int(s.nM, 0, 1e5, 0);
      mx = ob(s.mx, (v, k) => (LK[k] && k !== "h2o" && v ? 1 : null)); const u = s.used && typeof s.used === "object" ? s.used : {}; used = { "+": u["+"] ? 1 : 0, "-": u["-"] ? 1 : 0 };
      meas = ob(s.meas, (v, k) => (LK[k] ? num(v, 0, 100, 0) : null)); grow = 1; dCur = defl();
      mt.forEach((T1) => { T1.sh = 1; T1.v.g.rotation.z = 0; }); X.act("flow", { n: flow ? "Цорго хаах" : "Цорго нээх", on: flow }); X.setParam("g", (seen[P.mol] ? gAt[P.mol] : gs[P.mol]) || "none");
        vdKey = ""; molShow(); chartUpd();
        render(0);
    },
    dispose() {},
  };
};

/* ======================= mm — изотопын дундаж, шаталтын шинжилгээ, Дюмагийн арга → эмпирик ба молекул томьёо ======================= */
M.mm = (X) => {
  const P = X.p;
  // үл мэдэгдэх CHO дээж (бүгд 95 °C-ээс доош буцална): [түлхүүр, нэр, C, H, O, t_буц °C (лавлах), SMILES]
  const UNK = [["meoh", "Метанол", 1, 4, 1, 64.7, "CO"], ["etoh", "Этанол", 2, 6, 1, 78.4, "CCO"], ["acet", "Пропанон", 3, 6, 1, 56.1, "CC(C)=O"],
    ["bnon", "Бутанон", 4, 8, 1, 79.6, "CCC(C)=O"], ["dee", "Этоксиэтан (диэтилийн эфир)", 4, 10, 1, 34.6, "CCOCC"], ["mac", "Метил этаноат", 3, 6, 2, 56.9, "COC(C)=O"],
    ["eac", "Этил этаноат", 4, 8, 2, 77.1, "CCOC(C)=O"], ["hex", "Гексан", 6, 14, 0, 68.7, "CCCCCC"], ["chx", "Циклогексан", 6, 12, 0, 80.7, "C1CCCCC1"],
    ["bz", "Бензол", 6, 6, 0, 80.1, "c1ccccc1"]].map(([k, n, c, h, o, bp, smi]) => ({ k, n, c, h, o, bp, smi }));
  const MCO2 = 44.009, MH2O = 18.015, Mof = (c, h, o) => c * 12.011 + h * 1.008 + o * 15.999;
  // изотоп: [массын тоо, масс (Да), элбэгшил %] — IUPAC/NIST
  const ISO = { H: [[1, 1.007825, 99.9885], [2, 2.014102, 0.0115]], C: [[12, 12, 98.93], [13, 13.003355, 1.07]], N: [[14, 14.003074, 99.636], [15, 15.000109, 0.364]],
    O: [[16, 15.994915, 99.757], [17, 16.999132, 0.038], [18, 17.99916, 0.205]], Mg: [[24, 23.985042, 78.99], [25, 24.985837, 10.0], [26, 25.982593, 11.01]],
    Cl: [[35, 34.968853, 75.76], [37, 36.965903, 24.24]], Br: [[79, 78.918338, 50.69], [81, 80.916291, 49.31]], Cu: [[63, 62.929598, 69.15], [65, 64.92779, 30.85]] };
  const ELN = { H: "Устөрөгч", C: "Нүүрстөрөгч", N: "Азот", O: "Хүчилтөрөгч", Mg: "Магни", Cl: "Хлор", Br: "Бром", Cu: "Зэс" }, EK = Object.keys(ISO);
  const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", sup = (n) => String(n).replace(/\d/g, (c) => SUP[c]);
  const Ar = (e) => ISO[e].reduce((a, [, m, p]) => a + (m * p) / 100, 0);
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), red = (c, h, o) => { const g = gcd(gcd(c, h), o) || 1; return [c / g, h / g, o / g]; };
  const fs1 = (e, n) => (n ? e + (n > 1 ? sub(n) : "") : ""), fstr = (c, h, o) => fs1("C", c) + fs1("H", h) + fs1("O", o) || "—";
  const PR = { ub: 86.7, sea: 101.3 }, pNow = () => PR[P.P] || 86.7;
  const bpW = (p) => 1 / (1 / 373.15 - (RGAS * Math.log(p / 101.325)) / 40660) - TK; // усны буцлах цэг, Клаузиус–Клапейрон (ΔH 40.66 кЖ/моль)
  const rhoAir = (p) => (p * 28.96) / (RGAS * (22 + TK)); // г/л, 22 °C
  const r4b = (v) => Math.round(v * 1e4) / 1e4;
  let seed = 1, ms = null, a0 = null, a1 = null, burned = false, cuoU = false, du = null, calcd = { c: false, d: false }, isoD = [], sc = null;
  let fT = 22, fTg = 22, wT = 22, wTg = 22, burnK = 0, flow = 0, dLev = 0, seal = 0, dm = null, sealed = false, balV = 0, TR = null;
  const U0 = () => UNK[Math.floor(rng((seed ^ 0x51ed27) >>> 0)() * UNK.length)];
  const tare = () => ({ boat: 1.6 + 0.08 * hv(seed, 1), uh: 24.1 + 0.6 * hv(seed, 2), uc: 31.2 + 0.8 * hv(seed, 3), bulb: 61.5 + 3 * hv(seed, 4), V: Math.round((248 + 5 * hv(seed, 5)) * 10) / 10 });
  const rd = (v, k) => r4b(v + 0.00012 * hg(seed, k)); // шинжилгээний жин: 0.1 мг, σ ≈ 0.12 мг
  const msT = () => r4b(clamp(+P.m, 0.1, 0.3) + 0.006 * hg(seed, 6));
  function dTrue() { const u = U0(), M0 = Mof(u.c, u.h, u.o), m = ms ?? msT(), rC = cuoU ? 0.998 - 0.003 * hv(seed, 7) : 0.93 - 0.02 * hv(seed, 8), rH = 0.998 - 0.003 * hv(seed, 9);
    return { h: ((m * (u.h / 2) * MH2O) / M0) * rH, c: ((m * u.c * MCO2) / M0) * rC }; }
  const mU = (j) => { if (!burned) return rd(j ? TR.uc : TR.uh, 10 + j); const d = dTrue(); return rd(j ? TR.uc + d.c : TR.uh + d.h, 12 + j); };
  function comb() {
    if (ms == null || !a0 || !a1) return null; const dh = a1[0] - a0[0], dc = a1[1] - a0[1], pc = ((12.011 / MCO2) * dc * 100) / ms, ph = ((2 * 1.008 / MH2O) * dh * 100) / ms;
    const po = Math.max(0, 100 - pc - ph), o0 = po < 1, nC = pc / 12.011, nH = ph / 1.008, nO = o0 ? 0 : po / 15.999, mn = Math.min(nC, nH, nO || Infinity);
    return { dh, dc, pc, ph, po, o0, rat: [nC / mn, nH / mn, nO / mn] };
  }
  function dum() { if (!du) return null; const rho = rhoAir(du.P), mair = (rho * du.V) / 1000, mv = du.m2 - du.m1 + mair; return { rho, mair, mv, Mv: (mv * RGAS * (du.T + TK)) / ((du.P * du.V) / 1000) }; }
  const gP = () => { const c = +P.gC, h = +P.gH, o = +P.gO, M0 = Mof(c, h, o); return { c, h, o, M: M0, pc: (100 * c * 12.011) / M0, ph: (100 * h * 1.008) / M0, po: (100 * o * 15.999) / M0 }; };

  /* ---- 3D ---- */
  const TY = 1.25, TZ = -1.0, FX = -1.75, FW = 2.6, BXp = 3.6, BZp = 0.9, DX = -2.9, DZ = 1.5, UX = [0.95, 1.75], GBX = 2.45, NF = 12;
  const _a = new T.Vector3(), _b = new T.Vector3();
  const oc = X.add(X.cyl(0.3, 0.3, 2.4, "#1d4ed8", { m: 0.4, r: 0.35 }), -4.75, 0, -2.0); X.tag(oc, "O₂ баллон — хуурай, CO₂-гүй хүчилтөрөгч");
  X.add(X.sphere(0.3, "#1d4ed8", { m: 0.4 }), -4.75, 2.4, -2.0); X.add(X.cyl(0.07, 0.07, 0.3, "#9ca3af", { m: 0.8 }), -4.75, 2.62, -2.0);
  X.add(X.text("O₂", { w: 0.36, size: 60, color: "#ffffff", bold: true }), -4.75, 1.5, -1.69);
  X.add(X.tube([[-4.75, 2.9, -2.0], [-4.6, 3.0, -1.6], [-4.4, TY + 0.1, TZ - 0.15], [-4.15, TY, TZ]], 0.035, "#334155"));
  const tub = X.cyl(0.1, 0.1, 4.4, own(X, "#93c5fd", { op: 0.5, r: 0.08, side: true }), { open: true, seg: 18 }); tub.rotation.z = -Math.PI / 2; tub.renderOrder = 2; X.add(tub, -4.15, TY, TZ);
    X.tag(tub, "Кварцан шаталтын хоолой (O₂ зүүнээс баруун тийш)");
  [-4.2, 0.18].forEach((x) => { const st = X.cyl(0.115, 0.115, 0.14, "#334155", { r: 0.7 }); st.rotation.z = -Math.PI / 2; X.add(st, x, TY, TZ); }); // резин бөглөө
  const fur = X.add(X.rbox(FW, 0.7, 0.9, 0.06, "#475569", { r: 0.5 }), FX, 0.48, TZ); X.tag(fur, "Шаталтын зуух (≈ 750 °C) — дарж шатаах", () => act("burn"));
  [-1, 1].forEach((s) => X.add(X.box(0.12, 0.48, 0.7, "#334155"), FX + s * (FW / 2 - 0.15), 0, TZ));
  const glow = own(X, "#3f1d1d", { e: "#ff5a1f", ei: 0 }); X.add(X.box(FW - 0.2, 0.02, 0.7, glow), FX, 1.17, TZ);
  const lid = new T.Group(); lid.position.set(FX, 1.18, TZ - 0.45); lid.rotation.x = -1.95; X.g.add(lid);
  { const l = X.rbox(FW, 0.12, 0.9, 0.05, "#475569", { r: 0.5 }); l.position.z = 0.45; lid.add(l); const li = X.box(FW - 0.2, 0.02, 0.7, glow); li.position.set(0, -0.02, 0.45); lid.add(li); }
  const fsc = X.screen(0.7, 0.26, { px: 256, bg: "#0b1220" }); X.add(fsc.mesh, FX + 0.75, 0.83, TZ + 0.455); X.tag(fsc.mesh, "Зуухны температур");
  const cuoM = own(X, "#1c1917", { r: 0.9, e: "#ff3b1f", ei: 0 }), cuo = X.cyl(0.085, 0.085, 1.3, cuoM, { seg: 12 }); cuo.rotation.z = -Math.PI / 2; X.add(cuo, -1.95, TY, TZ);
  X.tag(cuo, "CuO гранул — дутуу шатсан CO, хөөг CO₂ болтол исэлдүүлнэ");
  const boat = new T.Group(); boat.add(X.rbox(0.36, 0.07, 0.12, 0.02, "#f8fafc", { r: 0.6 }));
  const amp = X.cyl(0.035, 0.035, 0.22, own(X, "#fde68a", { op: 0.8 }), { seg: 10 }); amp.rotation.z = -Math.PI / 2; amp.position.set(-0.11, 0.075, 0); boat.add(amp);
  const BHOME = [2.45, 0.03, 1.45], BIN = [-2.75, TY - 0.09, TZ], BENT = [-4.45, TY - 0.09, TZ], PAN = [BXp, 0.41, BZp], UPAN = [BXp, 0.36, BZp];
  X.add(X.cyl(0.3, 0.26, 0.03, X.glass()), BHOME[0], 0, BHOME[2]); X.add(boat, ...BHOME); X.tag(boat, "Шаазан завь — битүүмжилсэн шилэн ампулд дээж", () => act("ws"));
  // U-хоолой: зүүн гар (оролт) → доод нум → баруун гар
  const UPt = (s, o) => { const d = s * 2.0912; if (d < 0.7) return o.set(-0.22, 1.05 - d, 0); if (d < 1.3912) { const a = Math.PI + (d - 0.7) / 0.22; return o.set(0.22 * Math.cos(a), 0.35 + 0.22 * Math.sin(a), 0); }
    return o.set(0.22, 0.35 + (d - 1.3912), 0); };
  const UPTS = Array.from({ length: 25 }, (_, i) => UPt(i / 24, new T.Vector3()).toArray());
  X.add(X.rbox(1.9, 0.12, 0.55, 0.03, "#a16207", { r: 0.8 }), (UX[0] + UX[1]) / 2, 0, TZ);
  const UT = UX.map((x, j) => { const g = new T.Group(), gl = X.tube(UPTS, 0.075, X.glass(), { seg: 40 }); gl.renderOrder = 2; g.add(gl);
    [-0.22, 0.22].forEach((sx) => { const st = X.cyl(0.08, 0.075, 0.1, "#b45309"); st.position.set(sx, 1.03, 0); g.add(st); });
    const im = imesh(X, cylU(8), own(X, "#ffffff", { r: 0.9 }), NF, g); for (let i = 0; i < NF; i++) { UPt(0.06 + (0.88 * i) / NF, _a); UPt(0.06 + (0.88 * (i + 1)) / NF, _b); seg(im, i, _a, _b, 0.056); } U(im);
    X.add(g, x, 0.12, TZ); X.add(X.text(j ? "CO₂" : "H₂O", { w: 0.32, size: 48, color: "#111827", bg: "#fef3c7" }), x, 0.04, TZ + 0.29);
    X.tag(g, j ? "U-хоолой 2: натрийн шохой (NaOH + CaO) — CO₂ шингээнэ (индикатор нил ягаан болно)" : "U-хоолой 1: Mg(ClO₄)₂ — H₂O шингээнэ (заавал эхэнд)", () => act("wa"));
    return { g, im, home: [x, 0.12, TZ], lf: -1 }; });
  const hose = (pts) => X.add(X.tube(pts, 0.025, "#475569"));
  const HS = [hose([[0.25, TY, TZ], [0.5, TY + 0.15, TZ], [UX[0] - 0.22, 1.32, TZ]]), hose([[UX[0] + 0.22, 1.32, TZ], [(UX[0] + UX[1]) / 2, 1.5, TZ], [UX[1] - 0.22, 1.32, TZ]]),
    hose([[UX[1] + 0.22, 1.32, TZ], [UX[1] + 0.45, 1.5, TZ], [GBX, 1.2, TZ], [GBX, 0.45, TZ]])];
  X.add(X.rbox(0.4, 0.12, 0.4, 0.03, "#a16207"), GBX, 0, TZ);
  const gv = X.vessel("tube", { r: 0.12, h: 0.8, color: "#fef9c3", op: 0.5, level: 0.45 }); X.add(gv.g, GBX, 0.12, TZ); X.tag(gv.g, "Хамгаалах хоолой — агаарын чийг, CO₂ буцаж орохоос сэргийлж, урсгалыг харуулна");
  const bub = X.bubbles({ parent: gv.g, r: 0.06, y0: 0.08, y1: () => gv.y, size: 0.02, n: LOW() ? 5 : 9, speed: 0.9 });
  // шинжилгээний жин (0.1 мг), салхивч
  const balD = X.device({ w: 1.8, h: 0.34, d: 1.7, color: "#e5e7eb", screen: { w: 1.0, h: 0.22, y: 0.2, px: 420, bg: "#0b1220" } }); X.add(balD.g, BXp, 0, BZp);
  X.tag(balD.g, "Шинжилгээний жин — 0.0001 г (салхивчтай)"); X.add(X.cyl(0.45, 0.45, 0.04, "#cbd5e1", { m: 0.85, r: 0.25 }), BXp, 0.36, BZp);
  [[-0.86, 0, 0.04, 1.5], [0.86, 0, 0.04, 1.5], [0, -0.74, 1.76, 0.04]].forEach(([x, z, w, d]) => { const p = X.box(w, 1.35, d, X.glass()); p.renderOrder = 2; X.add(p, BXp + x, 0.34, BZp + z); });
  const baro = X.device({ w: 0.8, h: 1.3, d: 0.4, color: "#f1f5f9", screen: { w: 0.64, h: 0.42, y: 1.0, px: 300, bg: "#0b1220" } }); X.add(baro.g, 2.8, 0, -2.8);
  X.tag(baro.g, "Барометр ба өрөөний термометр");
  // Дюмагийн арга: усан банн, колба
  const hp = X.hotplate({ color: "#f3f4f6" }); hp.g.scale.set(0.75, 1, 0.75); X.add(hp.g, DX, 0, DZ); X.tag(hp.g, "Халаагуур — буцалж буй усан банн", () => act("dumas"));
  const bath = X.vessel("beaker", { r: 0.75, h: 1.25, color: "#cfe8ff", op: 0.3, level: 0.7 }); X.add(bath.g, DX, hp.topY, DZ);
  const bb = X.bubbles({ parent: bath.g, r: 0.55, y0: 0.08, y1: () => bath.y, size: 0.03, n: LOW() ? 10 : 18, speed: 1 });
  const thD = thermo(X, 1.5, 120); thD.g.rotation.z = -0.2; X.add(thD.g, DX + 0.5, hp.topY + 0.12, DZ + 0.3);
  const blb = X.vessel("rbf", { r: 0.36, h: 0.95, color: "#fde68a", op: 0.75, level: 0 }), cap = X.cyl(0.012, 0.03, 0.55, X.glass(), { seg: 8 }); cap.position.y = 0.97; cap.renderOrder = 2; blb.g.add(cap);
  const tipM = own(X, "#e5e7eb", { e: "#ff7a1a", ei: 0 }), tip = X.sphere(0.024, tipM, { seg: 8 }); tip.position.y = 1.52; blb.g.add(tip);
  const DHOME = [DX + 1.6, 0.03, DZ + 0.2], DIN = [DX, hp.topY + 0.08, DZ]; X.add(X.cyl(0.2, 0.22, 0.05, "#a16207"), DHOME[0], 0, DHOME[2]); X.add(blb.g, ...DHOME);
  X.tag(blb.g, "Дюмагийн колба (≈ 250 мл, хялгасан хоолойтой)", () => act("dumas"));
  const tt = turntable(X, 4.25, -1.9, 2.7);
  const lbF = X.label("", [FX + 0.4, 2.5, TZ], { cls: "big" }), lbB = X.label("", [BXp, 1.95, BZp]), lbD = X.label("", [DX + 0.9, 2.45, DZ + 0.2]), lbM = X.label("", [3.3, 3.7, -1.9]);

  /* ---- үйл ажиллагаа ---- */
  const K = seqr(), once = (fn) => K.seq(0.01, null, fn);
  function wSample() {
    if (ms != null) return X.note(`Дээжийг жинлэсэн: ${nf(ms, 4)} г — шинэ дээжинд «Эхнээс»`);
    K.hop(boat, PAN, 1.7, 0.8); K.wait(0.8, () => { ms = msT(); X.row(["Жинлэлт", "Дээж (дээжтэй ампул − хоосон ампул)", ms, "г"]); X.step(0); X.note(`Дээжийн масс ${nf(ms, 4)} г`); });
    K.hop(boat, BENT, 2.9, 1.3); K.seq(0.8, (e) => { boat.position.x = lerp(BENT[0], BIN[0], e); }); once(() => X.note("Завийг шаталтын хоолойд хийв"));
  }
  function wAbs() {
    const after = burned; if (!after && a0) return X.note("Шингээгчийг шаталтын өмнө жинлэсэн (m₁) — одоо шатаана", true);
    if (after && a1) return X.note("Шингээгчийг шаталтын дараа жинлэсэн (m₂) — «Тооцоолох»");
    UT.forEach((u, j) => { K.hop(u.g, UPAN, 2.0, 0.9);
      K.wait(0.8, () => X.row(["Жинлэлт", `${j ? "CO₂" : "H₂O"} шингээгч ${after ? "шаталтын дараа m₂" : "шаталтын өмнө m₁"}`, mU(j), "г"])); K.hop(u.g, u.home, 2.0, 0.9); });
    once(() => { if (after) { a1 = [mU(0), mU(1)]; X.step(2); } else { a0 = [mU(0), mU(1)]; X.step(1); } });
  }
  function burn() {
    if (ms == null) return X.note("Эхлээд дээжийг жинлэж зууханд хийнэ", true); if (!a0) return X.note("Шингээгчийг шаталтын өмнө жинлэх ёстой (m₁)", true);
    if (burned) return X.note("Дээж шатсан — шингээгчийг дахин жинлэнэ", true);
    cuoU = !!P.cuo; X.note(cuoU ? "O₂ урсгал, зуух ≈ 750 °C: дээж ууршин шатаж, CuO дээр бүрэн исэлдэнэ" : "CuO-гүй: уур бүрэн шатаж амжихгүй — CO, хөө үлдэж CO₂ дутна", !cuoU);
    K.seq(1.5, (e) => { flow = e; fTg = 760; }); K.seq(6, (e, k) => { burnK = k; }, () => { burned = true; burnK = 1; X.note("Шаталт дууслаа — O₂-оор үлээж, шингээгчийг дахин жинлэнэ"); });
    K.seq(1.2, null, () => { flow = 0; fTg = 22; });
  }
  function dumas() {
    if (du) return X.note(`Дюмагийн хэмжилт хийсэн: M ≈ ${nf(dum().Mv, 1)} г/моль`);
    const u = U0(), p = pNow(), Tb = bpW(p), V = TR.V, mair = (rhoAir(p) * V) / 1000, n = (p * V) / 1000 / (RGAS * (Tb + TK));
    dm = { m1: rd(TR.bulb + mair, 15), m2: rd(TR.bulb + n * Mof(u.c, u.h, u.o) * (1.012 + 0.008 * hg(seed, 14)), 16) }; sealed = false;
    K.hop(blb.g, PAN, 1.9, 0.9); K.wait(0.8, () => X.row(["Дюма", `Колба + агаар m₁ (V = ${nf(V, 1)} мл)`, dm.m1, "г"])); K.hop(blb.g, DHOME, 1.9, 0.9);
    K.seq(0.8, (e) => { dLev = 0.1 * e; }, () => X.note("Колбод 3–4 мл шингэн дээж хийв")); K.hop(blb.g, DIN, 2.6, 1.0);
    K.seq(3, () => { wTg = Tb; }); K.seq(2.2, (e) => { dLev = 0.1 * (1 - e); }, () => X.note(`Дээж бүрэн ууршиж, илүүдэл уур хялгасаар гарлаа: колбо ${nf(Tb, 1)} °C, ${p} кПа уураар дүүрэв`));
    K.seq(0.7, (e, k) => { seal = Math.sin(Math.PI * k); }, () => { seal = 0; sealed = true; X.note("Хялгасан хоолойн үзүүрийг дөлөөр битүүмжлэв"); });
    K.hop(blb.g, DHOME, 2.6, 1.0, () => { wTg = 22; }); K.seq(1.0, (e) => { dLev = 0.03 * e; });
    K.hop(blb.g, PAN, 1.9, 0.9); K.wait(0.8, () => X.row(["Дюма", "Колба + конденсацлагдсан уур m₂", dm.m2, "г"])); K.hop(blb.g, DHOME, 1.9, 0.9);
    once(() => { du = { m1: dm.m1, m2: dm.m2, T: r4(Tb), P: p, V }; X.row(["Дюма", "Уурын T (банн) ба P (барометр)", `${nf(Tb, 1)} °C · ${p} кПа`, ""]); X.step(3); });
  }
  function calc() {
    const c = comb(), d = dum(); if (!c && !d) return X.note("Тооцох өгөгдөл алга: шаталт (жинлэлтүүд) эсвэл Дюмагийн хэмжилт хий", true);
    if (c && !calcd.c) { calcd.c = true;
      [["m(H₂O) = m₂ − m₁", r4b(c.dh), "г"], ["m(CO₂) = m₂ − m₁", r4b(c.dc), "г"], ["%C = (12.011 / 44.009)·m(CO₂) / m·100", +c.pc.toFixed(2), "%"], ["%H = (2·1.008 / 18.015)·m(H₂O) / m·100", +c.ph.toFixed(2), "%"],
        ["%O = 100 − %C − %H", c.o0 ? `${nf(c.po, 2)} ≈ 0 (O байхгүй)` : +c.po.toFixed(2), "%"], ["n(C) : n(H) : n(O), хамгийн багад хуваасан", c.rat.map((v) => nf(v, 2)).join(" : "), ""]]
        .forEach(([a, b, u]) => X.row(["Тооцоо", a, b, u])); }
    else if (!c) X.note("Шаталтын өгөгдөл бүрэн биш: дээж ба шингээгчийг шаталтын өмнө, дараа жинлэнэ", true);
    if (d && !calcd.d) { calcd.d = true;
      [[`m(агаар) = ρ·V, ρ = ${nf(d.rho, 3)} г/л (22 °C)`, r4b(d.mair), "г"], ["m(уур) = m₂ − m₁ + m(агаар)", r4b(d.mv), "г"], ["M = m·R·T / (P·V)", +d.Mv.toFixed(1), "г/моль"]]
        .forEach(([a, b, u]) => X.row(["Тооцоо", a, b, u])); }
    else if (!d) X.note("Дюмагийн хэмжилт хийгээгүй — M тодорхойгүй", true);
    X.step(4); chartUpd(); if (calcd.c && calcd.d) X.note("Харьцааг бүхэл болгож эмпирик томьёо, M(Дюма) / M(эмпирик)-ээр n-ийг олж «Миний томьёо»-д оруул");
  }
  function iso() {
    const e = oneOf(P.iso, EK, "C"), v = Ar(e);
    X.row(["Изотоп", `Ar(${e}) = ${ISO[e].map(([, m, p]) => `${m}×${+(p / 100).toFixed(6)}`).join(" + ")}`, +v.toFixed(4), ""]);
    if (!isoD.includes(e)) isoD.push(e); X.step(5); X.note(`${ELN[e]}: Ar = ${nf(v, 4)} — изотоп бүрийн массыг элбэгшилээр нь жигнэсэн дундаж`);
  }
  function reveal() { const u = U0(); tt.mv.set(u.smi, 2.4, 0.55); lbM.set(`${u.n} · ${fstr(u.c, u.h, u.o)} · буцлах цэг ${u.bp} °C`); }
  function summary() {
    const u = U0(), c = comb(), d = dum(), [ec, eh, eo] = red(u.c, u.h, u.o), g = gP(), [rc, rh, ro] = red(g.c, g.h, g.o);
    const okE = rc === ec && rh === eh && ro === eo, okM = g.c === u.c && g.h === u.h && g.o === u.o, Mt = Mof(u.c, u.h, u.o), Me = Mof(ec, eh, eo);
    const C = [[10, ms != null && !!a0 && !!a1, "Жинлэлт: дээж ба 2 шингээгчийг шаталтын өмнө, дараа"],
      [10, burned && cuoU, `Бүрэн шаталт CuO-той${burned ? (cuoU ? "" : " — CuO-гүй: CO₂ дутуу") : " — шатаагаагүй"}`],
      [15, !!d, d ? `Дюма: M = ${nf(d.Mv, 1)} г/моль (жинхэнэ ${nf(Mt, 2)}, зөрүү ${nf((100 * (d.Mv - Mt)) / Mt, 1)}%)` : "Дюмагийн хэмжилт хийгээгүй"],
      [10, calcd.c && calcd.d, "Тооцоо: массын хувь, молийн харьцаа, M"], [20, okE, `Эмпирик томьёо: таны ${fstr(rc, rh, ro)} ↔ зөв ${fstr(ec, eh, eo)} (M = ${nf(Me, 2)})`],
      [20, okM, `Молекул томьёо: таны ${fstr(g.c, g.h, g.o)} ↔ зөв ${fstr(u.c, u.h, u.o)} (n = ${Math.round(Mt / Me)})`],
      [15, isoD.length >= 2, `Изотопын дундаж Ar ≥ 2 элементэд (${isoD.join(", ") || "—"})`]];
    sc = C.reduce((a, [w, b]) => a + (b ? w : 0), 0); X.step(5);
    const th = [(100 * u.c * 12.011) / Mt, (100 * u.h * 1.008) / Mt, (100 * u.o * 15.999) / Mt];
    X.result(`<b>Молекул массын дүгнэлт — ${sc}/100</b><br>${C.map(([w, b, s]) => `${ok(b)} ${esc(s)} — ${b ? w : 0}/${w}`).join("<br>")}<br>` +
      `Дээж: <b>${esc(u.n)}</b> ${fstr(u.c, u.h, u.o)}, M = ${nf(Mt, 2)} г/моль, t<sub>буц</sub> = ${u.bp} °C (лавлах). Онолын %C ${nf(th[0], 2)}, %H ${nf(th[1], 2)}, %O ${nf(th[2], 2)}` +
      `${c ? ` ↔ хэмжсэн ${nf(c.pc, 2)}, ${nf(c.ph, 2)}, ${nf(c.po, 2)}` : ""}.<br>Эмпирик томьёо — атомын хамгийн энгийн бүхэл харьцаа; n = M(Дюма) / M(эмпирик) бүхэл тоо болж молекул томьёог өгнө. ` +
      "Уур идеал бус тул Дюмагийн M 1–2% их гардаг; CuO-гүй бол CO₂ дутаж, %O (ялгавраар) хиймлээр өснө.");
    reveal(); X.note(okM ? "Молекул томьёо зөв!" : "Молекул томьёо таарсангүй — тооцоогоо шалга", !okM);
  }
  function act(k) {
    if (k === "calc") return calc(); if (k === "iso") return iso(); if (k === "chk") return summary();
    if (K.busy()) return X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true);
    if (k === "ws") return wSample(); if (k === "wa") return wAbs(); if (k === "burn") return burn(); if (k === "dumas") return dumas();
  }
  function chartUpd() {
    if (P.cv === "iso") { const e = oneOf(P.iso, EK, "C"); X.chartCfg({ x: `Изотоп (${ELN[e]}), Ar = ${nf(Ar(e), 4)}`, y: "Элбэгшил, %", yr: [0, 100], lines: [] });
      X.bars(ISO[e].map(([a, , p], i) => [sup(a) + e, p, ["#0ea5e9", "#f59e0b", "#e11d48"][i]])); return; }
    const c = calcd.c ? comb() : null, g = gP(), v = (x) => +fin(x).toFixed(2);
    X.chartCfg({ x: "Элемент: хэмжсэн (хэм) ↔ миний томьёо (том)", y: "Массын хувь, %", yr: [0, 100], lines: [] });
    X.bars([["C хэм", c ? v(c.pc) : 0, "#334155"], ["C том", v(g.pc), "#94a3b8"], ["H хэм", c ? v(c.ph) : 0, "#0284c7"], ["H том", v(g.ph), "#7dd3fc"],
      ["O хэм", c ? v(c.po) : 0, "#be123c"], ["O том", v(g.po), "#fda4af"]]);
  }

  /* ---- дүрслэл ---- */
  const g10 = gate(10), scr = { f: "", b: "", p: "" };
  const onPan = (o) => Math.abs(o.position.x - BXp) < 0.03 && Math.abs(o.position.z - BZp) < 0.03 && o.position.y < 0.6;
  function render(dt) {
    fT += (fTg - fT) * Math.min(1, dt * (fTg > fT ? 1.4 : 0.45)); wT += (wTg - wT) * Math.min(1, dt * (wTg > wT ? 1.5 : 0.9));
    if (Math.abs(fT - fTg) < 0.05) fT = fTg; if (Math.abs(wT - wTg) < 0.05) wT = wTg; // тогтсон үед яг зорилтот утга (заалт хөдлөхгүй)
    glow.emissiveIntensity = clamp((fT - 300) / 450, 0, 1) * 1.6; cuo.visible = burned || burnK > 0 ? cuoU : !!P.cuo; cuoM.emissiveIntensity = clamp((fT - 400) / 400, 0, 1) * 0.45;
    amp.visible = burnK < 0.98; amp.scale.y = Math.max(0.02, 1 - burnK);
    const d = ms != null && (burnK > 0 || burned) ? dTrue() : null;
    UT.forEach((u, j) => { const fr = d ? (burned ? 1 : burnK) * clamp(j ? d.c / 1.4 : d.h / 0.8, 0, 0.95) : 0; if (Math.abs(fr - u.lf) < 0.004) return; u.lf = fr;
      for (let i = 0; i < NF; i++) tint(u.im, i, mix(j ? "#f5f5f4" : "#f8fafc", j ? "#7c3aed" : "#93c5fd", clamp((fr - (i + 0.5) / NF) * NF + 0.5, 0, 1))); U(u.im); });
    const aw = UT.map((u) => u.g.position.distanceTo(_a.set(...u.home)) > 0.01); HS[0].visible = !aw[0]; HS[1].visible = !aw[0] && !aw[1]; HS[2].visible = !aw[1];
    hp.set(wTg > 30 ? 1 : 0); thD.set(wT); bb.set(wTg > 30 && wT > bpW(pNow()) - 1.5 ? 0.8 : 0); bub.set(flow); blb.setLevel(dLev); tipM.emissiveIntensity = seal * 2.5;
    let tg = 0; if (onPan(boat)) tg += TR.boat + (burnK > 0 ? 0 : ms ?? msT()); UT.forEach((u, j) => { if (onPan(u.g)) tg += mU(j); });
    if (onPan(blb.g)) tg += dm ? (sealed ? dm.m2 : dm.m1) : TR.bulb + (rhoAir(pNow()) * TR.V) / 1000;
    balV += (tg - balV) * Math.min(1, dt * 5); if (Math.abs(tg - balV) < 5e-5) balV = tg;
    tt.spin(dt, sc != null);
    if (g10(dt)) {
      const f = `${nf(fT, 0)} °C`, b = `${fin(balV).toFixed(4)} г`, p = `${pNow()} кПа|22.0 °C`;
      if (f !== scr.f) { scr.f = f; fsc.set([f]); } if (b !== scr.b) { scr.b = b; balD.scr.set([b]); } if (p !== scr.p) { scr.p = p; baro.scr.set(p.split("|")); }
      lbF.set(`Зуух ${f}${flow > 0.1 ? " · O₂ урсгал" : ""}${burnK > 0 && burnK < 1 ? ` · шаталт ${nf(burnK * 100, 0)}%` : burned ? " · шатсан" : ""}`);
      lbB.set(`Жин: ${b}`); lbD.set(`Усан банн ${nf(wT, 1)} °C · P = ${pNow()} кПа`);
    }
  }
  function homes() { K.clear(); boat.position.set(...(ms != null ? BIN : BHOME)); UT.forEach((u) => { u.g.position.set(...u.home); u.lf = -1; }); blb.g.position.set(...DHOME); }
  function molHide() { if (sc != null) return reveal(); tt.mv.set(null); lbM.set("Дээжийн бүтэц — дүгнэлтийн дараа"); }

  return {
    title: "Молекул масс ба томьёо: изотопын дундаж, шаталтын шинжилгээ, Дюмагийн арга",
    goal: "Изотопын масс ба элбэгшилээс <b>харьцангуй атом масс</b> тооцох; үл мэдэгдэх органик шингэнийг <b>O₂ урсгалд CuO-той шатааж</b>, H₂O ба CO₂ шингээгчийн масс өсөлтөөс " +
      "<b>%C, %H, %O</b> ба <b>эмпирик томьёо</b>, <b>Дюмагийн аргаар</b> уурын нягтаас <b>молийн масс</b> олж <b>молекул томьёог</b> тогтоох; томьёоноос M-ийг тооцож шалгах.",
    kit: ["O₂ баллон, кварцан шаталтын хоолой, шаталтын зуух (≈ 750 °C), CuO гранул", "Шаазан завь, битүүмжилсэн шилэн ампул", "U-хоолой: Mg(ClO₄)₂ (H₂O), натрийн шохой (CO₂), хамгаалах хоолой",
      "Шинжилгээний жин 0.0001 г, салхивч", "Дюмагийн колба ≈ 250 мл, усан банн, халаагуур, термометр, барометр", "Үл мэдэгдэх CHO шингэн (буцлах цэг < 95 °C)"],
    theory: "<p><b>Изотопын дундаж:</b> A<sub>r</sub> = Σ m<sub>i</sub>·x<sub>i</sub> (x — элбэгшил): Cl = 34.9689·0.7576 + 36.9659·0.2424 = 35.45. " +
      "Стандарт A<sub>r</sub>: H 1.008, C 12.011, O 15.999. <b>Томьёоноос M</b> = Σ n·A<sub>r</sub> (C₂H₆O: 2·12.011 + 6·1.008 + 15.999 = 46.07 г/моль).</p>" +
      "<p><b>Шаталтын шинжилгээ:</b> C<sub>x</sub>H<sub>y</sub>O<sub>z</sub> + O₂ → x CO₂ + y/2 H₂O; CuO дутуу шатсан CO-г CO₂ болгоно. Эхний U-хоолой (Mg(ClO₄)₂) H₂O-г, дараагийнх (натрийн шохой) CO₂-ийг шингээнэ — " +
      "дарааллыг солих болохгүй (натрийн шохой усыг ч шингээнэ). m(C) = m(CO₂)·12.011/44.009, m(H) = m(H₂O)·2.016/18.015, %O = 100 − %C − %H. " +
      "Молийн харьцааг хамгийн багад хувааж бүхэл болтол (×2, ×3 …) үржүүлбэл <b>эмпирик томьёо</b>.</p>" +
      "<p><b>Дюмагийн арга:</b> колбыг шингэний уураар буцалж буй усан баннд (УБ-т 86.7 кПа-д ≈ 95.6 °C) дүүргэж, хялгасыг битүүмжилнэ. " +
      "m(уур) = m₂ − m₁ + ρ<sub>агаар</sub>·V (колбын агаарыг хасч жинлэсэн тул нэмнэ); <b>M = m·R·T / (P·V)</b>. n = M / M(эмпирик) — бүхэл тоо → <b>молекул томьёо</b>. " +
      "Ханаагүйн зэрэг DBE = C − H/2 + 1 ≥ 0 бүхэл байх ёстой (CHO нэгдэлд H тэгш).</p>",
    safety: "O₂-ын холбох хэрэгсэлд тос, өөх хүргэхгүй (гал авалцана). Зуух ≈ 750 °C — дулаан тусгаарлах бээлий; хоолойг хөргөсний дараа салгана. Mg(ClO₄)₂ хүчтэй исэлдүүлэгч — органик бодистой холихгүй; " +
      "натрийн шохой идэмхий. Үл мэдэгдэх шингэн шатамхай, бензол хорт хавдар үүсгэгч — татах шүүгээнд, задгай галгүй; Дюмагийн колбыг зөвхөн усан баннаар халаана. Хялгасыг дөлөөр битүүмжлэхдээ уураас холдуулна.",
    steps: ["Дээжийг (ампултай) шинжилгээний жинд жинлэж шаталтын хоолойд хий", "H₂O ба CO₂ шингээгчийн U-хоолойг шаталтаас өмнө жинлэ (m₁)", "O₂ урсгалд CuO-той шатааж, шингээгчийг дахин жинлэ (m₂)",
      "Дюмагийн аргаар уурын массыг тодорхойл (барометрийн даралт, баннны T)", "«Тооцоолох»: %C, %H, %O, молийн харьцаа, M → «Миний томьёо»", "Изотопын дундаж Ar-ыг ≥ 2 элементэд тооцоод «Дүгнэлт»"],
    params: [
      { k: "m", n: "Дээжийн ойролцоо масс", u: "г", min: 0.1, max: 0.3, step: 0.01, v: 0.2 },
      { k: "P", n: "Байршил (агаарын даралт)", opts: [["ub", "Улаанбаатар — 86.7 кПа"], ["sea", "Далайн түвшин — 101.3 кПа"]], v: "ub" },
      { k: "cuo", n: "Шаталтын хоолойд CuO", bool: true, v: true },
      { k: "gC", n: "Миний томьёо: C", min: 1, max: 8, step: 1, v: 1 }, { k: "gH", n: "Миний томьёо: H", min: 0, max: 18, step: 1, v: 4 }, { k: "gO", n: "Миний томьёо: O", min: 0, max: 3, step: 1, v: 1 },
      { k: "iso", n: "Изотопын элемент", opts: EK.map((e) => [e, `${ELN[e]} (${e})`]), v: "C" },
      { k: "cv", n: "График", opts: [["pct", "Массын хувь: хэмжсэн ↔ томьёо"], ["iso", "Изотопын элбэгшил"]], v: "pct" },
    ],
    actions: [{ k: "ws", n: "Дээж жинлэх", icon: "rec", pri: true }, { k: "wa", n: "Шингээгч жинлэх", icon: "rec" }, { k: "burn", n: "Шатаах (O₂)", icon: "fire" },
      { k: "dumas", n: "Дюмагийн арга", icon: "drop" }, { k: "calc", n: "Тооцоолох", icon: "zap" }, { k: "iso", n: "Ar тооцох", icon: "plus" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Элемент", y: "Массын хувь, %", yr: [0, 100] },
    cols: ["Үе шат", "Хэмжигдэхүүн", "Утга", "Нэгж"],
    view: { pos: [0.1, 6.2, 12.6], target: [0.1, 1.3, -0.5] },
    reset() {
      seed = newSeed(); TR = tare(); ms = a0 = a1 = du = dm = sc = null; burned = cuoU = sealed = false; calcd = { c: false, d: false }; isoD = [];
      fT = fTg = wT = wTg = 22; burnK = flow = dLev = seal = balV = 0; homes(); X.result(null); molHide(); chartUpd(); render(0);
    },
    onParam(k) {
      if (k === "m" && ms != null) X.note("Дээжийг аль хэдийн жинлэсэн — шинэ дээжинд «Эхнээс»");
      if (k === "P" && du) X.note(`Дюмагийн хэмжилт ${du.P} кПа-д хийгдсэн — тооцоонд тэр даралт орно`);
      if (k === "cuo" && burned) X.note("Шаталт аль хэдийн болсон", true);
      if (k === "gC" || k === "gH" || k === "gO" || k === "iso" || k === "cv") chartUpd();
    },
    onAction: (k, down) => { if (down !== false) act(k); },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); K.run(dt); render(dt); },
    read() {
      const c = calcd.c ? comb() : null, d = calcd.d ? dum() : null, g = gP(), e = oneOf(P.iso, EK, "C"), dbe = g.c - g.h / 2 + 1;
      return [["Дээжийн масс", ms != null ? nf(ms, 4) : "—", "г"], ["Δm H₂O / CO₂", a0 && a1 ? `${nf(a1[0] - a0[0], 4)} / ${nf(a1[1] - a0[1], 4)}` : "—", "г"],
        ["%C · %H · %O", c ? `${nf(c.pc, 2)} · ${nf(c.ph, 2)} · ${nf(c.po, 2)}` : "—", "%"], ["Молийн харьцаа C : H : O", c ? c.rat.map((v) => nf(v, 2)).join(" : ") : "—"],
        ["M (Дюма)", d ? nf(d.Mv, 1) : "—", "г/моль"], ["Миний томьёо", fstr(g.c, g.h, g.o)], ["M (томьёоноос)", nf(g.M, 2), "г/моль"],
        ["Ханаагүйн зэрэг (DBE)", g.h % 2 ? "H сондгой — боломжгүй" : dbe < 0 ? "сөрөг — боломжгүй" : nf(dbe, 0)], [`Ar(${e}) изотопоос`, nf(Ar(e), 4)],
        ["Зуух / усан банн", `${nf(fT, 0)} / ${nf(wT, 1)}`, "°C"]];
    },
    busy: () => K.busy() || fT !== fTg || wT !== wTg,
    snap: () => ({ seed, ms, a0, a1, burned, cuoU, du, cc: calcd.c, cd: calcd.d, iso: isoD, sc, fT: r4(fT), wT: r4(wT) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const two = (v) => (Array.isArray(v) && v.length === 2 ? [num(v[0], 0, 100, 0), num(v[1], 0, 100, 0)] : null), dd = s.du && typeof s.du === "object" ? s.du : null;
      seed = int(s.seed, 1, 4294967295, seed); TR = tare(); ms = s.ms == null ? null : r4b(num(s.ms, 0.05, 0.5, 0.2)); a0 = ms != null ? two(s.a0) : null;
      burned = !!s.burned && !!a0; a1 = burned ? two(s.a1) : null; cuoU = !!s.cuoU;
      du = dd ? { m1: num(dd.m1, 0, 200, 0), m2: num(dd.m2, 0, 200, 0), T: num(dd.T, 50, 110, 95.6), P: oneOf(+dd.P, [86.7, 101.3], 86.7), V: num(dd.V, 100, 400, 250) } : null;
      calcd = { c: !!s.cc && !!a1, d: !!s.cd && !!du }; isoD = arr(s.iso, 8).filter((e, i, a) => typeof e === "string" && Object.hasOwn(ISO, e) && a.indexOf(e) === i);
      sc = s.sc == null ? null : int(s.sc, 0, 100, 0); fT = num(s.fT, 0, 900, 22); wT = num(s.wT, 0, 110, 22); fTg = wTg = 22;
      burnK = burned ? 1 : 0; flow = seal = 0; dm = du ? { m1: du.m1, m2: du.m2 } : null; sealed = !!du; dLev = du ? 0.03 : 0; homes(); balV = 0; molHide(); chartUpd(); render(0);
    },
    dispose() {},
  };
};

L.sim("cox", (X, mode, sub) => (M[mode] || M.ester)(X, sub));
})();
