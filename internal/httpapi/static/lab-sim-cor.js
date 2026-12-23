/* surgalt.mn — лабораторийн хөдөлгүүр «cor»: органик химийн лаборатори (ангилал «chorg») — нүүрсустөрөгч, холбоо, изомер, спирт, карбон хүчил.
   hc   — алкан, алкен, алкины гомологийн цуваа (CₙH₂ₙ₊₂, CₙH₂ₙ, CₙH₂ₙ₋₂): нэршил, 3D загвар; буцлах цэгийн багажаар T_буц ↔ n муруй,
          бромт ус (Br₂-ийн зарцуулалт моль/моль), шаталтын шинжилгээ (CO₂, H₂O-ийн масс → C : H), ΔH°c; үл мэдэгдэх X дээжийг (seed) таних.
   bond — дан, давхар, гурвалсан C–C холбоо: sp³/sp²/sp, σ ба π орбитал, Ньюманы проекц; эргэлтийн энерги E(φ) (этан, бутан, этен, этин) —
          давхар холбоонд эргэлт хоригдох; Морзын муруй E(r) — холбооны урт ба таслах энерги (C–C, C=C, C≡C, C–H), урт ба өнцгийн хэмжилт.
   iso  — C₄H₁₀–C₆H₁₄-ийн бүтцийн изомерийг үндсэн гинж + орлуулагчаар угсарч, давхардлыг (каноник мод) шалган тоолох, IUPAC нэр,
          T_буц ↔ салаалалт; цис-транс (бут-2-ен: C=C-г эргүүлэх оролдлого), оптик (бутан-2-ол: хиральт C, толин тусгал, поляриметр),
          байрлал ба функциональ бүлгийн изомер (T_буц, химийн сорил).
   alc  — 1°, 2°, 3°, олон атомт спирт: K₂Cr₂O₇-оор исэлдүүлэх, Лукасын сорил (булингартах хугацаа), натритай урвал (H₂-ийн эзлэхүүн →
          OH бүлгийн тоо), уусах чанар, T_буц ↔ M (устөрөгчийн холбоо — алкантай харьцуулах); үл мэдэгдэх X спиртийн ангийг тогтоох.
   acid — карбоксил бүлэг: резонанс (анионы C–O урт тэнцүүрэх), pH метрээр pKa (гомологийн цуваа, хлорцууны, бензойн хүчил), спирт ба
          фенолтой харьцуулах, NaHCO₃-тай урвал (CO₂, шохойн ус), уусах чанар, бензолд криоскопиор димер (M_харагдах ≈ 2M).
   Лавлах утга: молийн масс, T_буц, pKa, холбооны дундаж энтальпи, C–H таслах энерги, ΔH°c (стандарт хүснэгт); хүчний тогтмол, бутаны
   эргэлтийн муруйн хэлбэр, урвалын хугацаа, димержих тогтмол, дуслын/хэмжилтийн алдаа — «сургалтын утга». Гэрээ, X-ийн тайлбар — lab.js-ийн
   эхэнд. Кадр бүрд геометр, материал үүсгэхгүй; атом, холбоо — InstancedMesh; санамсаргүй — зөвхөн seed-тэй mulberry32 (snap-д); канвас ≤ 10 Гц. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, VM = 24.06; // VM — 20 °C, 101.3 кПа дахь хийн молийн эзлэхүүн, л/моль
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const nf = (v, d) => {
  if (v == null || !Number.isFinite(v)) return "—";
  const a = Math.abs(v), s = a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2));
  return (v < 0 && +s !== 0 ? "−" : "") + s;
};
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const isLow = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
let SEQ = 0;
const newSeed = () => (((Date.now() & 0x7fffffff) ^ Math.imul(++SEQ, 0x9E3779B1)) >>> 0) || 1;
const hstr = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// gauss(seed, түлхүүр) — тухайн хэмжилтийн давтагдах (детерминист) хэвийн тархалттай алдаа: snap-аас сэргээхэд ижил
const gauss = (seed, key) => { const r = rng((seed ^ hstr(key)) >>> 0); let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const uni = (seed, key) => rng((seed ^ hstr(key)) >>> 0)();
const ok = (b) => (b ? "✓" : "✗");
const SUBD = "₀₁₂₃₄₅₆₇₈₉", fsub = (s) => String(s).replace(/\d/g, (d) => SUBD[+d]);
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
// итгэлгүй (snap) объектыг ариутгах: зөвшөөрсөн түлхүүр, тоо/утгыг f()-ээр (null бол хаяна)
const objMap = (o, re, f, max = 60) => {
  const r = {}; if (!o || typeof o !== "object" || Array.isArray(o)) return r;
  for (const k of Object.keys(o).slice(0, max)) if (re.test(k)) { const v = f(o[k]); if (v != null) r[k] = v; }
  return r;
};
const numF = (a, b) => (v) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : null; };
const boolF = (v) => (v === true ? true : null);

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, col, w = 2, dash) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); }

/* ---------- 3D туслах ---------- */
const V0 = () => (T ? new T.Vector3() : null);
const _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _s = V0(), _d = V0(), _pp = V0(), _mid = V0(), _w = V0();
const UPV = T ? new T.Vector3(0, 1, 0) : null;
const CC = new Map();
const cc = (X, h) => { let c = CC.get(h); if (!c) { c = X.col(h); CC.set(h, c); } return c; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide;
  return m;
};
const addMat = (X, hex, op = 0) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
function U(im) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
function imesh(X, geo, mt, n, parent) {
  const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false;
  (parent || X.g).add(m); const c = cc(X, "#ffffff"); for (let i = 0; i < m.count; i++) { hide(m, i); m.setColorAt(i, c); } U(m); return m;
}
function geoKit() {
  const lo = isLow(), cylB = new T.CylinderGeometry(1, 1, 1, 12); cylB.translate(0, 0.5, 0);
  return { sph: new T.SphereGeometry(1, lo ? 12 : 20, lo ? 9 : 14), cyl: new T.CylinderGeometry(1, 1, 1, lo ? 7 : 10), cylB,
    am: new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.05 }), bm: new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.35 }) };
}
// тавиур дээрх дэлгэц → {g, scr}
function panel(X, w, h, o = {}) {
  const g = new T.Group(), Y = o.y || 1.6;
  g.add(X.box(0.08, Y - h / 2, 0.08, "#475569", { m: 0.5 })); g.add(X.cyl(0.32, 0.36, 0.06, "#334155", { m: 0.4 }));
  const bz = X.rbox(w + 0.12, h + 0.12, 0.06, 0.03, "#111827"); bz.position.set(0, Y - (h + 0.12) / 2, -0.03); g.add(bz);
  const scr = X.screen(w, h, { px: o.px || 512, bg: o.bg || "#0b1220", fg: o.fg }); scr.mesh.position.set(0, Y, 0.012); g.add(scr.mesh);
  return { g, scr };
}

/* ======================= молекулын загвар ======================= */
// CPK өнгө; r — бөмбөлөг-савхан загварын бөмбөлгийн радиус (дм), m — атомын масс
const EL = {
  C: { c: "#2b2f36", r: 0.27, m: 12.011 }, H: { c: "#eef2f7", r: 0.17, m: 1.008 }, O: { c: "#e11d1d", r: 0.26, m: 15.999 },
  Cl: { c: "#22c55e", r: 0.33, m: 35.45 }, Br: { c: "#9a3412", r: 0.36, m: 79.904 }, Na: { c: "#8b5cf6", r: 0.36, m: 22.99 },
};
const VAL = { C: 4, O: 2, H: 1, Cl: 1, Br: 1, Na: 1 };
// холбооны урт, Å (лавлах дундаж утга); hy — нүүрстөрөгчийн гибридчлэл (1 = sp, 2 = sp², 3 = sp³)
function blen(a, b, o, hy) {
  const k = a < b ? a + b : b + a;
  if (k === "CC") return o === 3 ? 1.20 : o === 2 ? 1.34 : o === 1.5 ? 1.39 : 1.54;
  if (k === "CH") return hy === 1 ? 1.06 : hy === 2 ? 1.08 : 1.09;
  if (k === "CO") return o === 2 ? 1.21 : o === 1.5 ? 1.26 : 1.43;
  if (k === "HO") return 0.96;
  if (k === "CCl") return 1.77;
  if (k === "BrC") return 1.94;
  return 1.4;
}
/* molBuild(spec) — хүнд атомын граф → устөрөгчийг валентаар нэмж 3D байрлал (модоор: эцгийн холбооноос гибридчлэлийн өнцгөөр, гинж зиг-заг/анти)
   spec: {a:["C","O",…], b:[[i,j,эрэмбэ,урт?],…], h:{i:тоо}, q:{i:цэнэг}, cis:{i:1}, phi:{i:[град…]}, ang:{i:град}, fix:{i:[x,y,z]}, root, d0}
   → {at:[{e, p, hy, nb}], bd:[[i,j,o]], M, f (томьёо), cnt, nh (хүнд атомын тоо)} */
function molBuild(spec) {
  const at = spec.a.map((e) => ({ e, nb: [], hy: 3 })), bd = [], LB = new Map();
  const link = (i, j, o, lb) => { bd.push([i, j, o]); at[i].nb.push([j, o]); at[j].nb.push([i, o]); if (lb) { LB.set(i + "-" + j, lb); LB.set(j + "-" + i, lb); } };
  for (const [i, j, o = 1, lb] of spec.b) link(i, j, o, lb);
  const nh = at.length;
  for (let i = 0; i < nh; i++) {
    const a = at[i]; if (a.e === "H") continue;
    const used = a.nb.reduce((s, [, o]) => s + o, 0);
    const hh = spec.h && spec.h[i] != null ? spec.h[i] : Math.max(0, Math.round(VAL[a.e] - Math.abs((spec.q && spec.q[i]) || 0) - used));
    for (let k = 0; k < hh; k++) { at.push({ e: "H", nb: [], hy: 0 }); link(i, at.length - 1, 1); }
  }
  for (const a of at) {
    if (a.e === "H") { a.hy = 0; continue; }
    const os = a.nb.map(([, o]) => o), mo = Math.max(0, ...os);
    a.hy = mo === 3 || os.filter((o) => o === 2).length >= 2 ? 1 : mo >= 1.5 ? 2 : 3;
  }
  const V3 = (x, y, z) => new T.Vector3(x, y, z), P = at.map(() => null), R = at.map(() => null);
  const alpha = (i) => ((spec.ang && spec.ang[i]) || (at[i].hy === 1 ? 180 : at[i].hy === 2 ? 120 : at[i].e === "O" ? 108 : 109.47)) * D2R;
  const bl = (i, j, o) => LB.get(i + "-" + j) || blen(at[i].e, at[j].e, o, at[i].e === "C" ? at[i].hy : at[j].hy);
  const perp = (u, rf) => {
    const r = rf.clone().addScaledVector(u, -rf.dot(u));
    if (r.lengthSq() < 1e-6) { r.set(0, 1, 0).addScaledVector(u, -u.y); if (r.lengthSq() < 1e-6) r.set(0, 0, 1).addScaledVector(u, -u.z); }
    return r.normalize();
  };
  const q = [];
  if (spec.fix) for (const k of Object.keys(spec.fix)) { P[+k] = V3(...spec.fix[k]); R[+k] = V3(0, 1, 0); q.push(+k); } // цагираг xy хавтгайд
  const root = spec.root || 0;
  if (!P[root]) { P[root] = V3(0, 0, 0); R[root] = V3(0, 1, 0); q.unshift(root); }
  for (let qi = 0; qi < q.length && qi < 400; qi++) {
    const i = q[qi], a = at[i];
    const todo = a.nb.filter(([j]) => !P[j]).sort((x, y) => (at[x[0]].e === "H" ? 1 : 0) - (at[y[0]].e === "H" ? 1 : 0));
    if (!todo.length) continue;
    const E = a.nb.filter(([j]) => P[j]).map(([j]) => P[j].clone().sub(P[i]).normalize());
    let rest = false;
    if (!E.length) {
      const d0 = V3(...(spec.d0 || [0.8166, 0.5773, 0])).normalize(), [j, o] = todo.shift();
      P[j] = P[i].clone().addScaledVector(d0, bl(i, j, o)); R[j] = R[i].clone(); q.push(j); E.push(d0); rest = true;
      if (!todo.length) continue;
    }
    const al = alpha(i); let dirs;
    if (E.length === 1) {
      const u = E[0], rp = perp(u, R[i] || V3(0, 1, 0)), w = u.clone().cross(rp);
      const ph = (spec.phi && spec.phi[i]) || (a.hy === 1 ? [0] : a.hy === 2 ? (spec.cis && spec.cis[i] ? [0, 180] : [180, 0]) : a.e === "O" ? [180] : rest ? [0, 120, -120] : [180, 60, -60]);
      dirs = ph.map((f) => u.clone().multiplyScalar(Math.cos(al)).addScaledVector(rp, Math.sin(al) * Math.cos(f * D2R)).addScaledVector(w, Math.sin(al) * Math.sin(f * D2R)));
    } else if (E.length === 2) {
      const m = E[0].clone().add(E[1]).negate(); if (m.lengthSq() < 1e-6) m.copy(perp(E[0], V3(0, 1, 0))); m.normalize();
      if (a.hy === 3 && todo.length > 1) {
        const n = E[0].clone().cross(E[1]).normalize(), b = 54.74 * D2R;
        dirs = [m.clone().multiplyScalar(Math.cos(b)).addScaledVector(n, Math.sin(b)), m.clone().multiplyScalar(Math.cos(b)).addScaledVector(n, -Math.sin(b))];
      } else dirs = [m];
    } else { const s = E.reduce((acc, e) => acc.add(e), V3(0, 0, 0)).negate(); dirs = [s.lengthSq() > 1e-6 ? s.normalize() : V3(0, 0, 1)]; }
    todo.forEach(([j, o], k) => { const d = dirs[Math.min(k, dirs.length - 1)]; P[j] = P[i].clone().addScaledVector(d, bl(i, j, o)); R[j] = E[0].clone(); q.push(j); });
  }
  const c = V3(0, 0, 0); let np = 0; P.forEach((p) => { if (p) { c.add(p); np++; } }); if (np) c.multiplyScalar(1 / np);
  if (!spec.keep) P.forEach((p) => p && p.sub(c));
  const cnt = {}; let M = 0; for (const a of at) { cnt[a.e] = (cnt[a.e] || 0) + 1; M += EL[a.e].m; }
  const ord = ["C", "H"].concat(Object.keys(cnt).filter((e) => e !== "C" && e !== "H").sort());
  const f = ord.filter((e) => cnt[e]).map((e) => e + (cnt[e] > 1 ? cnt[e] : "")).join("");
  return { at: at.map((a, i) => ({ e: a.e, hy: a.hy, nb: a.nb, p: P[i] || V3(0, 0, 0) })), bd, M, f: fsub(f), cnt, nh };
}
const mirrorMol = (m) => ({ ...m, at: m.at.map((a) => ({ ...a, p: a.p.clone().setX(-a.p.x) })) });
const reach = (m, s, block) => { const seen = new Set([s]), st = [s]; while (st.length) { const i = st.pop(); for (const [j] of m.at[i].nb) if (j !== block && !seen.has(j)) { seen.add(j); st.push(j); } } return seen; };
const hOf = (m, i) => { const h = m.at[i].nb.find(([j]) => m.at[j].e === "H"); return h ? h[0] : -1; };
// dih(a,b,c,d) — хоёр талст өнцөг, градус (−180…180]
function dih(a, b, c, d) {
  const b1 = b.clone().sub(a), b2 = c.clone().sub(b), b3 = d.clone().sub(c);
  const n1 = b1.clone().cross(b2), n2 = b2.clone().cross(b3), m1 = n1.clone().cross(b2.clone().normalize());
  return Math.atan2(m1.dot(n2), n1.dot(n2)) / D2R;
}
const molW = (m) => { let a = Infinity, b = -Infinity; for (const t of m.at) { a = Math.min(a, t.p.x); b = Math.max(b, t.p.x); } return Math.max(0.5, b - a); };
const O1 = [0], O2 = [-0.075, 0.075], O3 = [-0.12, 0, 0.12], O15 = [0, 0.12];
/* molView(X, G, атомын тоо, саваа, эцэг) — бөмбөлөг-савхан загварын хоёр InstancedMesh
   set(m, {k: Å→дм, rs: радиусын коэф, col: {i: "#hex"}, only: Set (зөвхөн эдгээр атом)}) · clear() */
function molView(X, G, capA, capB, parent) {
  const g = new T.Group(); (parent || X.g).add(g);
  const aIM = imesh(X, G.sph, G.am, capA, g), bIM = imesh(X, G.cyl, G.bm, capB, g);
  const V = { g, aIM, bIM, m: null, pos: [], k: 0.55,
    set(m, o = {}) {
      V.m = m; const k = (V.k = o.k || V.k), cm = o.col || {}, only = o.only, rs = o.rs || 1; V.pos.length = 0;
      let na = 0, nb = 0;
      m.at.forEach((a, i) => {
        const p = a.p.clone().multiplyScalar(k); V.pos.push(p);
        if ((only && !only.has(i)) || na >= capA) return;
        const r = EL[a.e].r * rs; _m4.makeScale(r, r, r); _m4.setPosition(p.x, p.y, p.z); aIM.setMatrixAt(na, _m4); aIM.setColorAt(na, cc(X, cm[i] || EL[a.e].c)); na++;
      });
      for (const [i, j, ord] of m.bd) {
        if (only && !(only.has(i) && only.has(j))) continue;
        const A = V.pos[i], B = V.pos[j]; _d.copy(B).sub(A); const len = _d.length(); if (len < 1e-6) continue; _d.multiplyScalar(1 / len);
        let nq = m.at[i].nb.find(([x]) => x !== j), base = A;
        if (!nq) { nq = m.at[j].nb.find(([x]) => x !== i); base = B; }
        if (nq) _pp.copy(V.pos[nq[0]]).sub(base); else _pp.set(0, 0, 1);
        _pp.addScaledVector(_d, -_pp.dot(_d)); if (_pp.lengthSq() < 1e-8) _pp.set(-_d.y, _d.x, 0); if (_pp.lengthSq() < 1e-8) _pp.set(0, 0, 1); _pp.normalize();
        _q.setFromUnitVectors(UPV, _d);
        const offs = ord === 1 ? O1 : ord === 2 ? O2 : ord === 3 ? O3 : O15;
        for (let t = 0; t < offs.length && nb < capB; t++) {
          const r = (ord === 1 ? 0.065 : ord === 1.5 && t === 1 ? 0.028 : 0.042) * rs;
          _mid.copy(A).add(B).multiplyScalar(0.5).addScaledVector(_pp, offs[t] * rs); _m4.compose(_mid, _q, _s.set(r, len, r));
          bIM.setMatrixAt(nb, _m4); bIM.setColorAt(nb, cc(X, "#b8bec7")); nb++;
        }
      }
      for (let i = na; i < capA; i++) hide(aIM, i);
      for (let i = nb; i < capB; i++) hide(bIM, i);
      U(aIM); U(bIM);
    },
    clear() { for (let i = 0; i < capA; i++) hide(aIM, i); for (let i = 0; i < capB; i++) hide(bIM, i); U(aIM); U(bIM); V.m = null; },
  };
  return V;
}
/* twoPart — молекулыг i–j холбоогоор хоёр хэсэгт хувааж, j талын хэсгийг тэнхлэгийг тойруулан эргүүлэх (th, рад) ба сунгах (dr, дм)
   set(m, [i,j] | null, {k, rs, dbl}) · pose(th, dr, давхар саваа харуулах) · rearPos(атом, out) */
function twoPart(X, G, capA, capB, parent) {
  const g = new T.Group(); (parent || X.g).add(g);
  const Fm = molView(X, G, capA, capB, g), piv = new T.Group(); g.add(piv);
  const Rm = molView(X, G, capA, capB, piv);
  const sm = own(X, "#b8bec7", { r: 0.4, m: 0.35 }), st1 = new T.Mesh(G.cyl, sm), st2 = new T.Mesh(G.cyl, sm); g.add(st1, st2); st1.visible = st2.visible = false;
  const S = { g, F: Fm, R: Rm, piv, st1, st2, cut: null, A: new T.Vector3(), B: new T.Vector3(), ax: new T.Vector3(1, 0, 0), pp: new T.Vector3(0, 0, 1), th: 0, dr: 0, dbl: false, rs: 1,
    set(m, cut, o = {}) {
      S.rs = o.rs || 1; S.dbl = !!o.dbl; S.m = m;
      if (!cut) { Fm.set(m, o); Rm.clear(); S.cut = null; st1.visible = st2.visible = false; piv.quaternion.identity(); piv.position.set(0, 0, 0); Rm.g.position.set(0, 0, 0); return; }
      const [i, j] = cut, side = reach(m, j, i), front = new Set(); m.at.forEach((_, x) => { if (!side.has(x)) front.add(x); });
      if (o.skip) for (const x of o.skip) { front.delete(x); side.delete(x); }
      Fm.set(m, Object.assign({}, o, { only: front })); Rm.set(m, Object.assign({}, o, { only: side }));
      const k = Fm.k; S.A.copy(m.at[i].p).multiplyScalar(k); S.B.copy(m.at[j].p).multiplyScalar(k); S.ax.copy(S.B).sub(S.A).normalize();
      const nq = m.at[i].nb.find(([x]) => x !== j); if (nq) S.pp.copy(m.at[nq[0]].p).multiplyScalar(k).sub(S.A); else S.pp.set(0, 0, 1);
      S.pp.addScaledVector(S.ax, -S.pp.dot(S.ax)); if (S.pp.lengthSq() < 1e-8) S.pp.set(0, 0, 1); S.pp.normalize();
      Rm.g.position.copy(S.B).negate(); S.cut = cut; S.pose(S.th, S.dr);
    },
    pose(th, dr = 0, show2 = true) {
      S.th = th; S.dr = dr; if (!S.cut) return;
      piv.quaternion.setFromAxisAngle(S.ax, th); piv.position.copy(S.B).addScaledVector(S.ax, dr);
      const len = S.A.distanceTo(S.B) + dr, r = (S.dbl ? 0.042 : 0.065) * S.rs; _q.setFromUnitVectors(UPV, S.ax);
      st1.visible = len > 0.01; st1.position.copy(S.A).addScaledVector(S.ax, len / 2).addScaledVector(S.pp, S.dbl ? -0.075 * S.rs : 0); st1.quaternion.copy(_q); st1.scale.set(r, Math.max(0.01, len), r);
      st2.visible = S.dbl && show2;
      if (st2.visible) { st2.position.copy(S.A).addScaledVector(S.ax, len / 2).addScaledVector(S.pp, 0.075 * S.rs); st2.quaternion.copy(_q); st2.scale.set(r, Math.max(0.01, len), r); }
    },
    rearPos(x, out) { return out.copy(Rm.pos[x]).sub(S.B).applyQuaternion(piv.quaternion).add(piv.position); },
  };
  return S;
}
/* bpDev — буцлах цэгийн багаж (дэлгэц, халаагч блок, сорьц, термометр, шингэн азотын хөргөлт): start(T, хүйтэн, өнгө) · tick(dt, зурах) */
function bpDev(X, G, x, z) {
  const d = X.device({ w: 2.3, h: 1.15, d: 1.5, color: "#e2e8f0", screen: { w: 1.7, h: 0.56, y: 0.76, px: 360 }, label: "Буцлах цэгийн багаж", labelY: 0.22 });
  X.add(d.g, x, 0, z); X.tag(d.g, "Буцлах цэгийн багаж (−196…+300 °C, шингэн азотын хөргөлттэй) — сорьцыг аажим халааж буцлах үеийн T-г уншина");
  const bx = x - 0.55, bz = z - 0.2;
  X.add(X.cyl(0.32, 0.34, 0.45, "#94a3b8", { m: 0.6, r: 0.35 }), bx, 1.15, bz);
  const tb = X.vessel("tube", { r: 0.11, h: 1.15, color: "#e0f2fe", op: 0.5, level: 0.24 }); X.add(tb.g, bx, 1.3, bz);
  const fr = own(X, "#e0f2fe", { op: 0 }), frm = new T.Mesh(G.cylB, fr); frm.scale.set(0.37, 0.5, 0.37); X.add(frm, bx, 1.13, bz);
  const thx = x + 0.2, gl = X.add(X.cyl(0.045, 0.045, 1.7, X.glass(), { seg: 10 }), thx, 1.15, bz); gl.renderOrder = 2;
  X.add(X.sphere(0.06, "#dc2626"), thx, 1.2, bz);
  const thc = new T.Mesh(G.cylB, own(X, "#dc2626", { r: 0.4 })); X.add(thc, thx, 1.2, bz);
  const bub = X.bubbles({ parent: tb.g, r: 0.06, y0: 0.06, y1: () => tb.y, size: 0.02, n: isLow() ? 8 : 16, speed: 0.5 });
  const thS = (t) => thc.scale.set(0.02, 0.04 + 1.5 * clamp((t + 200) / 520, 0, 1), 0.02);
  let a = null, shown = "", idle = ["--.- °C", "Бэлэн"]; thS(20);
  return {
    g: d.g,
    start(T1, cold, col) { a = { t: 0, T1, T0: cold ? T1 - 30 : Math.min(T1 - 25, 20), cold }; if (col) tb.setColor(col, 0.55); },
    idle(l1, l2) { idle = [l1, l2]; },
    busy: () => !!a,
    tick(dt, draw) {
      let l1 = idle[0], l2 = idle[1];
      if (a) {
        a.t += dt; const f = clamp(a.t / 2.2, 0, 1), Tc = a.T0 + (a.T1 - a.T0) * smooth(f);
        l1 = `${nf(Tc, 1)} °C`; l2 = f < 1 ? (a.cold ? "N₂ хөргөлт → халаалт" : "Халааж байна…") : "БУЦЛАЛТ ✓";
        bub.set(f > 0.8 ? 0.9 : 0); fr.opacity = a.cold ? 0.55 * (1 - f * 0.5) : 0; thS(Tc);
        if (a.t > 3.4) { a = null; bub.set(0); fr.opacity = 0; thS(20); }
      }
      if (draw) { const s = l1 + "|" + l2; if (s !== shown) { shown = s; d.scr.set([l1, l2]); } }
    },
  };
}

const M = {};

/* ======================= hc — нүүрсустөрөгчийн гомологийн цуваа ======================= */
const HC_PRE = ["мет", "эт", "проп", "бут", "пент", "гекс", "гепт", "окт", "нон", "дек"];
// T_буц, °C (1 атм; алкен, алкин — 1-р байрлалд): стандарт лавлах утга. Этин −84 °C-д сублимацлана.
const HC_BP = {
  an: [-161.5, -88.6, -42.1, -0.5, 36.1, 68.7, 98.4, 125.7, 150.8, 174.1],
  en: [null, -103.7, -47.6, -6.3, 30.0, 63.4, 93.6, 121.3, 146.9, 170.5],
  yn: [null, -84.0, -23.2, 8.1, 40.2, 71.3, 99.7, 126.3, 150.8, 174.0],
};
// −ΔH°c, кЖ/моль (25 °C; C₁–C₄ хий, C₅₊ шингэн) — алкан стандарт утга; алкен, алкин n ≥ 4: CH₂ тутам ≈ 654 кЖ/моль нэмэгдлээр
const HC_DH = { an: [890, 1560, 2219, 2878, 3509, 4163, 4817, 5470, 6125, 6778], en: [null, 1411, 2058], yn: [null, 1300, 1938] };
const HC_SER = {
  an: { n: "алкан", gf: "CₙH₂ₙ₊₂", c: "#2563eb", o: 1, b: "C–C (дан)" },
  en: { n: "алкен", gf: "CₙH₂ₙ", c: "#16a34a", o: 2, b: "C=C (давхар)" },
  yn: { n: "алкин", gf: "CₙH₂ₙ₋₂", c: "#dc2626", o: 3, b: "C≡C (гурвалсан)" },
};
const hcH = (s, n) => (s === "an" ? 2 * n + 2 : s === "en" ? 2 * n : 2 * n - 2);
const hcF = (s, n) => fsub("C" + (n > 1 ? n : "") + "H" + hcH(s, n));
const hcM = (s, n) => n * 12.011 + hcH(s, n) * 1.008;
const hcName = (s, n) => (s === "an" ? HC_PRE[n - 1] + "ан" : HC_PRE[n - 1] + (s === "en" ? "ен" : "ин") + (n >= 4 ? "-1" : "") + (n === 2 ? (s === "en" ? " (этилен)" : " (ацетилен)") : ""));
const hcDH = (s, n) => { const t = HC_DH[s]; return t[n - 1] != null ? { v: t[n - 1], ap: false } : { v: t[2] + 654 * (n - 3), ap: true }; };
const co = (c) => (c === 1 ? "" : String(c));
const hcEq = (s, n) => {
  const h = hcH(s, n);
  for (const k of [1, 2, 4]) { const o2 = k * (n + h / 4), w = (k * h) / 2; if (Number.isInteger(o2) && Number.isInteger(w)) return `${co(k)}${hcF(s, n)} + ${co(o2)}O₂ → ${co(k * n)}CO₂ + ${co(w)}H₂O`; }
  return "";
};

M.hc = (X) => {
  const P = X.p, G = geoKit(), KRE = /^(?:an|en|yn)(?:10|[1-9])$|^X$/, BRC = "#c2410c", BRD = "#fdf6e3";
  let seed = newSeed(), xs = { s: "an", n: 3 }, meas = {}, cnt = {}, brR = {}, brT = [], burnR = {}, lw = 0, idOk = null, idN = 0;
  const an = { br: null, bu: null };
  const isX = () => P.smp === "x", effN = () => (P.ser === "an" ? int(P.n, 1, 10, 3) : int(P.n, 2, 10, 3));
  const kOf = () => (isX() ? "X" : P.ser + effN());
  const tru = (k) => (k === "X" ? xs : { s: k.slice(0, 2), n: +k.slice(2) });
  const lblOf = (k) => (k === "X" ? "X (үл мэдэгдэх)" : hcName(tru(k).s, tru(k).n));
  const fOf = (k) => (k === "X" ? "?" : hcF(tru(k).s, tru(k).n));
  const pickX = () => { const r = rng((seed ^ 0x5bd1e995) >>> 0), s = ["an", "en", "yn"][Math.floor(r() * 3)]; return { s, n: 2 + Math.floor(r() * 7) }; };
  const mols = {};
  const molOf = (s, n) => mols[s + n] || (mols[s + n] = molBuild({ a: Array(n).fill("C"), b: Array.from({ length: n - 1 }, (_, i) => [i, i + 1, i === 0 ? HC_SER[s].o : 1]) }));
  const bump = (k) => (cnt[k] = (cnt[k] || 0) + 1);

  /* ---- 3D ---- */
  const MX = -0.8, MY = 4.1, MZ = -2.2;
  X.tag(X.add(X.cyl(0.85, 0.95, 0.16, "#1f2937", { r: 0.4, seg: 40 }), MX, 0, MZ), "Загварын эргэдэг тавцан");
  const rod = X.add(X.cyl(0.035, 0.035, MY - 0.3, X.glass(), { seg: 8 }), MX, 0.16, MZ); rod.renderOrder = 2;
  const molG = new T.Group(); molG.position.set(MX, MY, MZ); X.g.add(molG);
  const mv = molView(X, G, 34, 44, molG); X.tag(mv.aIM, "Бөмбөлөг-савхан загвар: C — хар, H — цагаан; саваа — холбоо (давхар, гурвалсан)");
  const qX = X.text("X ?", { w: 1.4, size: 96, color: "#6d28d9", bg: "#f5f3ff" }); qX.position.set(MX, MY, MZ + 0.3); X.g.add(qX);
  const lbM = X.label("", [MX, MY + 1.35, MZ]);
  const bp = bpDev(X, G, -4.9, 0.9);
  const dw = X.add(X.cyl(0.36, 0.36, 0.95, "#cbd5e1", { m: 0.7, r: 0.25 }), -3.2, 0, -0.4); X.tag(dw, "Дьюарын сав — шингэн азот (−196 °C): хийн дээжийг конденсацлах");
  // бромт ус
  const RX = -1.25, RZ = 1.35;
  const rk = X.rack(3, { gap: 0.62 }); X.add(rk.g, RX, 0, RZ); X.tag(rk.g, "Сорьцны тавиур — бромт ус (Br₂-ийн 0.020 М уусмал, 2.0 мл)");
  const brt = rk.slots.map(([sx, sy, sz]) => { const v = X.vessel("tube", { r: 0.13, h: 1.35, color: BRC, op: 0.78, level: 0.42 }); X.add(v.g, RX + sx, sy, RZ + sz); return v; });
  const brB = X.bottle({ label: "Br₂ (aq)", color: "#7c2d12", h: 1.0, r: 0.28 }); X.add(brB, RX + 1.55, 0, RZ - 0.55); X.tag(brB, "Бромт ус Br₂(aq) — шар хүрэн");
  // шаталтын шинжилгээ: шатаагч → юүлүүр → CaCl₂ (H₂O) → KOH (CO₂) · шохойн ус
  const CX = 1.9, CZ = 0.3;
  const brn = X.burner(); X.add(brn.g, CX, 0, CZ); X.tag(brn.g, "Шатаагч: 1.00 ммоль дээжийг O₂-ийн илүүдэлд шатаана");
  const lum = new T.Mesh(new T.ConeGeometry(0.2, 1.0, 16, 1, true), addMat(X, "#fbbf24", 0)); lum.position.set(CX, 2.3, CZ); X.g.add(lum);
  const fun = X.lathe([[0.46, 0], [0.43, 0.05], [0.07, 0.42], [0.06, 0.75]], X.glass()); fun.renderOrder = 2; X.add(fun, CX, 2.95, CZ);
  X.tag(fun, "Юүлүүр — шаталтын бүтээгдэхүүнийг шингээгч хоолой руу соруулна");
  const pipe = X.tube([[CX, 3.65, CZ], [CX, 4.05, CZ], [CX + 0.6, 4.25, CZ], [CX + 1.3, 4.05, CZ], [CX + 1.5, 3.3, CZ]], 0.04, X.glass()); pipe.renderOrder = 2; X.g.add(pipe);
  const absb = [["CaCl₂", "#f8fafc", "CaCl₂-ийн хоолой — H₂O шингээнэ (жингийн өсөлт)"], ["KOH", "#e7e5e4", "KOH-ийн хоолой — CO₂ шингээнэ (жингийн өсөлт)"]].map(([n, c, t], i) => {
    const x = CX + 1.5 + i * 0.95, gtb = X.add(X.cyl(0.17, 0.17, 1.7, X.glass(), { seg: 16 }), x, 1.55, CZ); gtb.renderOrder = 2;
    X.add(X.cyl(0.14, 0.14, 1.3, c, { r: 0.9 }), x, 1.7, CZ); X.add(X.box(0.1, 1.55, 0.1, "#475569", { m: 0.5 }), x, 0, CZ - 0.25);
    const tl = X.text(n, { w: 0.5, size: 56, color: "#0f172a", bg: "#fef9c3" }); tl.position.set(x, 1.3, CZ + 0.2); X.g.add(tl); X.tag(gtb, t); return gtb;
  });
  X.g.add(X.tube([[CX + 1.5, 3.3, CZ], [CX + 1.5, 3.4, CZ], [CX + 2.45, 3.4, CZ], [CX + 2.45, 3.25, CZ]], 0.035, X.glass()));
  const lwt = X.vessel("tube", { r: 0.15, h: 1.4, color: "#eef6fb", op: 0.3, level: 0.5 }); X.add(lwt.g, CX + 3.2, 0, CZ + 1.0);
  X.tag(lwt.g, "Шохойн ус Ca(OH)₂ — CO₂-ийн чанарын сорил (CaCO₃ — сүүн цагаан булингар)");
  const NS = isLow() ? 12 : 26, soot = imesh(X, G.sph, own(X, "#1f2937", { op: 0.6 }), NS);

  /* ---- харагдац ---- */
  function showMol() {
    if (isX()) { mv.clear(); qX.visible = true; lbM.set("Үл мэдэгдэх дээж X — сорилоор таних"); return; }
    const s = P.ser, n = effN(), m = molOf(s, n); qX.visible = false;
    mv.set(m, { k: Math.min(0.55, 6.2 / (molW(m) + 1)) }); lbM.set(`${hcF(s, n)} — ${hcName(s, n)}`);
  }
  function paint() {
    brt.forEach((v, i) => { const b = brT[i]; v.setColor(b && b.d ? BRD : BRC, b && b.d ? 0.35 : 0.78); });
    lwt.setColor(lw ? "#e7e5e4" : "#eef6fb", lw ? 0.92 : 0.3);
  }
  function setChart() {
    const lines = [{ y: 20, n: "өрөөний T", c: "#94a3b8" }].concat(meas.X != null ? [{ y: meas.X, n: "X", c: "#7c3aed" }] : []);
    const ser = ["an", "en", "yn"].map((s) => ({ n: HC_SER[s].n, c: HC_SER[s].c }));
    if (P.cv === "dh") {
      X.chartCfg({ x: "Нүүрстөрөгчийн тоо n", y: "−ΔH°c, кЖ/моль", type: "both", series: ser, xr: [0, 11], yr: [0, 7200], lines: [] });
      ["an", "en", "yn"].forEach((s, si) => X.plotSet(si, Object.keys(burnR).filter((k) => k.startsWith(s)).map((k) => [+k.slice(2), hcDH(s, +k.slice(2)).v]).sort((a, b) => a[0] - b[0])));
      return;
    }
    X.chartCfg({ x: "Нүүрстөрөгчийн тоо n", y: "T_буц, °C", type: "both", series: ser, xr: [0, 11], yr: [-180, 200], lines });
    ["an", "en", "yn"].forEach((s, si) => X.plotSet(si, Object.keys(meas).filter((k) => k.startsWith(s)).map((k) => [+k.slice(2), meas[k]]).sort((a, b) => a[0] - b[0])));
  }
  function idle() { const k = kOf(); bp.idle(meas[k] != null ? `${nf(meas[k], 1)} °C` : "--.- °C", meas[k] != null ? "T_буц (сүүлийн)" : "Бэлэн"); }

  /* ---- сорилууд ---- */
  function doBp() {
    const k = kOf(), t = tru(k), ref = HC_BP[t.s][t.n - 1], v = +(ref + 0.35 * gauss(seed, "bp" + k + bump("bp" + k))).toFixed(1);
    meas[k] = v; bp.start(v, ref < 15, "#e0f2fe"); idle();
    X.row([lblOf(k), fOf(k), "T_буц", `${nf(v, 1)} °C`, k === "X" ? "—" : `${nf(ref, 1)} °C`]);
    X.step(1); setChart();
    X.note(k === "X" ? `X-ийн T_буц = ${nf(v, 1)} °C — графикийн гомологийн муруйтай харьцуул` : `${hcName(t.s, t.n)}: T_буц = ${nf(v, 1)} °C${ref < 20 ? " (өрөөний T-д хий)" : ""}`);
  }
  function doBr() {
    const k = kOf(), t = tru(k), mol = t.s === "an" ? 0 : t.s === "en" ? 1 : 2;
    const v = mol ? +(mol + 0.03 * gauss(seed, "br" + k + bump("br" + k))).toFixed(2) : 0;
    brR[k] = v; brT.push({ k, d: mol > 0 }); if (brT.length > 3) brT.shift(); paint(); an.br = { t: 0, i: brT.length - 1, d: mol > 0 };
    if (mol) brt[an.br.i].setColor(BRC, 0.78);
    X.row([lblOf(k), fOf(k), "Бромт ус", mol ? `өнгө арилсан · ${nf(v, 2)} моль Br₂/моль` : "өнгө хэвээр (харанхуйд)",
      k === "X" ? "—" : mol ? `ханаагүй: ${mol === 1 ? "CₙH₂ₙBr₂" : "CₙH₂ₙ₋₂Br₄"} нэгдэх урвал` : "ханасан"]);
    X.step(2);
    X.note(mol ? `Шар хүрэн өнгө арилав — ${nf(v, 2)} моль Br₂ нэгдэв: ${mol === 1 ? "нэг C=C" : "C≡C (эсвэл хоёр C=C)"}` : "Бромт усны өнгө хэвээр — ханасан нүүрсустөрөгч (гэрэлд л удаан орлох урвал, HBr ялгарна)");
  }
  function doBurn() {
    const k = kOf(), t = tru(k), h = hcH(t.s, t.n), b = bump("bu" + k);
    const mc = +(t.n * 44.01 + 0.25 * gauss(seed, "mc" + k + b)).toFixed(1), mh = +((h / 2) * 18.015 + 0.25 * gauss(seed, "mh" + k + b)).toFixed(1);
    burnR[k] = { c: mc, h: mh }; lw = 1; an.bu = { t: 0, soot: clamp((t.n / h - 0.25) / 0.75, 0, 1) };
    const dh = hcDH(t.s, t.n);
    X.row([lblOf(k), fOf(k), "Шаталт, 1.00 ммоль", `CO₂ ${nf(mc, 1)} мг · H₂O ${nf(mh, 1)} мг → C : H = ${nf(mc / 44.01, 2)} : ${nf((2 * mh) / 18.015, 2)}`,
      k === "X" ? "—" : `${hcEq(t.s, t.n)}; −ΔH°c ${dh.ap ? "≈ " : ""}${dh.v} кЖ/моль`]);
    X.step(3); if (P.cv === "dh") setChart();
    X.note(`Шатлаа: KOH-ийн хоолой +${nf(mc, 1)} мг (CO₂), CaCl₂ +${nf(mh, 1)} мг (H₂O); шохойн ус булингартав${an.bu.soot > 0.5 ? "; дөл шар, хөө ихтэй" : ""}`);
  }
  function doId() {
    if (!isX()) return X.note("«Дээж»-ийг «Үл мэдэгдэх дээж X» болгоод таамгаа (цуваа, n) тохируулна уу", true);
    if (meas.X == null && brR.X == null && !burnR.X) return X.note("Эхлээд X дээр дор хаяж нэг сорил хий", true);
    idN++; const good = P.ser === xs.s && effN() === xs.n;
    if (good) idOk = true; else if (idOk !== true) idOk = false;
    X.row(["X", "?", `Таамаг №${idN}`, `${hcName(P.ser, effN())} (${hcF(P.ser, effN())})`, good ? "✓ зөв" : "✗ буруу"]);
    X.step(4); X.note(good ? `✓ Зөв! X = ${hcName(xs.s, xs.n)} (${hcF(xs.s, xs.n)})` : "✗ Буруу — T_буц, Br₂-ийн зарцуулалт, C : H харьцааг дахин нягтал", !good);
  }
  function summary() {
    const ks = Object.keys(meas).filter((k) => k !== "X"), al = ks.filter((k) => k.startsWith("an")), un = ks.filter((k) => !k.startsWith("an"));
    const brA = Object.keys(brR).some((k) => k.startsWith("an")), brU = Object.keys(brR).some((k) => k !== "X" && !k.startsWith("an"));
    const fit = al.length >= 3 ? X.linfit(al.map((k) => [+k.slice(2), meas[k]])) : null;
    const c1 = al.length >= 4, c2 = un.length >= 2, c3 = brA && brU, c4 = Object.keys(burnR).length >= 1, c5 = idOk === true;
    const sc = (c1 ? 20 : al.length >= 2 ? 10 : 0) + (c2 ? 10 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? (idN <= 2 ? 35 : 25) : 0);
    const bu = Object.keys(burnR)[0], bb = bu && burnR[bu];
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Алкануудын T_буц: ${al.length} цэг${fit ? ` — дундаж налуу ${nf(fit.a, 1)} °C/CH₂ (лавлах: C₁→C₁₀ дунджаар 37 °C/CH₂, урт гинжинд буурна)` : ""}; ` +
      `гинж уртсах тусам ван дер Ваальсын (дисперсийн) хүч өсөж T_буц нэмэгдэнэ; C₁–C₄ өрөөний T-д хий.<br>${ok(c2)} Алкен/алкин: ${un.length} цэг (ижил n-д алкен &lt; алкан &lt; алкин орчим).<br>` +
      `${ok(c3)} Бромт ус: алкан — өнгө хэвээр, алкен — 1 моль, алкин — 2 моль Br₂ нэгдэнэ.<br>` +
      `${ok(c4)} Шаталтын шинжилгээ${bb ? `: ${esc(lblOf(bu))} — n(C) : n(H) = ${nf(bb.c / 44.01, 2)} : ${nf((2 * bb.h) / 18.015, 2)}` : " хийгдээгүй"}; ` +
      `C/H ихсэх тусам дөл шар, хөө ихтэй.<br>` +
      `${ok(c5)} Үл мэдэгдэх X: ${idOk === true ? `зөв таньсан — ${esc(hcName(xs.s, xs.n))} (${hcF(xs.s, xs.n)}), ${idN} оролдлого` : idN ? `${idN} оролдлого, тодорхойлогдоогүй` : "таагаагүй"}.`);
    X.step(5);
  }

  const g10 = gate(10);
  return {
    title: "Нүүрсустөрөгч: гомологийн цуваа, буцлах температур, ханаагүй холбоо, шаталт",
    goal: "Алкан (C<sub>n</sub>H<sub>2n+2</sub>), алкен (C<sub>n</sub>H<sub>2n</sub>), алкины (C<sub>n</sub>H<sub>2n−2</sub>) гомологийн цувааг 3D загвар, томьёо, нэршлээр харьцуулж; " +
      "<b>буцлах температурыг гинжний уртаас</b> хамааруулан хэмжиж муруй байгуулах; <b>бромт усаар</b> ханаагүй холбоог илрүүлж Br₂-ийн зарцуулалтаар C=C ба C≡C-г ялгах; " +
      "<b>шаталтын шинжилгээгээр</b> (CO₂, H₂O-ийн масс) C : H харьцааг тогтоох; эдгээрээр үл мэдэгдэх X нүүрсустөрөгчийг таних.",
    kit: ["Молекулын бөмбөлөг-савхан загвар, эргэдэг тавцан", "Буцлах цэгийн багаж (−196…+300 °C), Дьюарын сав — шингэн азот", "Бромт ус Br₂(aq) 0.020 М, сорьцны тавиур, 3 сорьц",
      "Шатаагч, юүлүүр, CaCl₂ ба KOH-ийн шингээгч хоолой, аналитик жин (0.1 мг)", "Шохойн ус Ca(OH)₂", "Нүүрсустөрөгчийн дээж C₁–C₁₀ (хий — хийн шприцээр 24.1 мл = 1.00 ммоль)"],
    theory: "<p><b>Гомологийн цуваа</b> — CH₂ бүлгээр ялгаатай, ижил ерөнхий томьёо, төстэй химийн шинжтэй нэгдлүүд. Нэр: мет-, эт-, проп-, бут-, пент-, гекс-, гепт-, окт-, нон-, дек- + " +
      "-ан (дан холбоо), -ен (C=C), -ин (C≡C); давхар/гурвалсан холбооны байрлалыг дугаараар (бутен-1). Алкан: sp³, 109.5°, зиг-заг гинж; алкен: sp², 120°, хавтгай C=C; алкин: sp, 180°.</p>" +
      "<p><b>Буцлах температур</b>: туйлгүй молекулуудын хооронд зөвхөн дисперсийн (Лондоны) хүч — электроны тоо, гадаргуу өсөхөд ихэснэ. Лавлах: CH₄ −161.5, C₂H₆ −88.6, C₃H₈ −42.1, C₄H₁₀ −0.5, " +
      "C₅H₁₂ 36.1, C₆H₁₄ 68.7, C₈H₁₈ 125.7, C₁₀H₂₂ 174.1 °C; этен −103.7, этин −84 (сублимацлана) °C.</p>" +
      "<p><b>Бромт ус</b>: C=C + Br₂ → CBr–CBr (нэгдэх урвал, шар хүрэн өнгө арилна): алкен 1 моль, алкин 2 моль Br₂/моль. Алкан харанхуйд урвалд орохгүй (гэрэлд удаан орлох урвал).</p>" +
      "<p><b>Шаталт</b>: C<sub>n</sub>H<sub>m</sub> + (n + m/4) O₂ → n CO₂ + m/2 H₂O. 1.00 ммоль дээжээс m(CO₂) = 44.01·n мг, m(H₂O) = 9.008·m мг → n(C) : n(H). " +
      "−ΔH°c (кЖ/моль): CH₄ 890, C₂H₆ 1560, C₃H₈ 2219, C₄H₁₀ 2878, C₈H₁₈ 5470; этен 1411, этин 1300. C/H их (алкин) — дөл шар, хөө ихтэй.</p>" +
      "<p>Хэмжилтийн алдаа (T ±0.35 °C, жин ±0.25 мг, Br₂ ±0.03 моль) — сургалтын утга.</p>",
    safety: "Нүүрсустөрөгч шатамхай — дээжийн лонхыг галаас хол, татах шүүгээнд ажиллана. <b>Бром</b> маш хортой, түлэгдэл үүсгэнэ: зөвхөн шингэрүүлсэн бромт ус, нитрил бээлий, " +
      "хамгаалах шил; асгарвал натрийн тиосульфатаар саармагжуулна. Шингэн азоттой криоген бээлий, нүүрний хамгаалалттай ажиллана. Шатаах үед хий-агаарын холимог тэсрэх аюултай — " +
      "дээжийг бага хэмжээгээр, O₂-ийн урсгалтайгаар л шатаана.",
    steps: ["Цуваа ба n-ийг сонгож 3D загвар, томьёо, нэрийг ажигла (CₙH₂ₙ₊₂, CₙH₂ₙ, CₙH₂ₙ₋₂)", "Алкануудын (n = 1…10) буцлах температурыг хэмжиж графикт n-ээс хамаарлыг байгуул",
      "Алкан ба алкен/алкиныг бромт усаар сорьж ханаагүй холбоог илрүүл", "Шаталтын шинжилгээгээр CO₂, H₂O-ийн массаас C : H харьцааг тогтоо",
      "«Үл мэдэгдэх дээж X»-ийг сорилуудаар таньж, цуваа ба n-ийг тохируулаад «X-ийг таних»", "«Дүгнэлт»-ээр үр дүнгээ лавлах утгатай харьцуул"],
    params: [
      { k: "ser", n: "Цуваа", opts: [["an", "Алкан CₙH₂ₙ₊₂"], ["en", "Алкен CₙH₂ₙ"], ["yn", "Алкин CₙH₂ₙ₋₂"]], v: "an" },
      { k: "n", n: "Нүүрстөрөгчийн тоо n", min: 1, max: 10, step: 1, v: 3 },
      { k: "smp", n: "Дээж", opts: [["known", "Сонгосон нүүрсустөрөгч"], ["x", "Үл мэдэгдэх дээж X (цуваа, n — таамаг)"]], v: "known" },
      { k: "cv", n: "График", opts: [["bp", "T_буц ↔ n"], ["dh", "−ΔH°c ↔ n (шатаасан)"]], v: "bp" },
    ],
    actions: [{ k: "bp", n: "Буцлах температур хэмжих", icon: "play", pri: true }, { k: "br", n: "Бромт усаар сорих", icon: "drop" }, { k: "burn", n: "Шатаах (CO₂, H₂O жинлэх)", icon: "zap" },
      { k: "id", n: "X-ийг таних", icon: "check" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Нүүрстөрөгчийн тоо n", y: "T_буц, °C", type: "both", series: [{ n: "алкан", c: "#2563eb" }, { n: "алкен", c: "#16a34a" }, { n: "алкин", c: "#dc2626" }], xr: [0, 11], yr: [-180, 200] },
    cols: ["Дээж", "Томьёо", "Сорил", "Хэмжилт / ажиглалт", "Лавлах / дүгнэлт"],
    view: { pos: [-0.2, 7.0, 14.2], target: [-0.2, 2.2, -0.2] },
    reset() {
      seed = newSeed(); xs = pickX(); meas = {}; cnt = {}; brR = {}; brT = []; burnR = {}; lw = 0; idOk = null; idN = 0; an.br = an.bu = null;
      X.clearRows(); X.result(null); showMol(); paint(); setChart(); idle();
    },
    onParam(k, v) {
      if ((k === "ser" || k === "n") && P.ser !== "an" && +P.n < 2) X.setParam("n", 2);
      if (k === "ser" || k === "n" || k === "smp") { showMol(); idle(); X.step(0); }
      if (k === "cv") setChart();
      if (k === "smp" && v === "x") X.note("X дээж: T_буц, бромт ус, шаталтаар шинжлээд цуваа ба n-ийг таамаглана");
    },
    onAction(k) {
      if (k === "bp") doBp(); else if (k === "br") doBr(); else if (k === "burn") doBurn(); else if (k === "id") doId(); else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); molG.rotation.y += dt * 0.35; bp.tick(dt, g10(dt));
      if (an.br) { an.br.t += dt; const f = smooth(an.br.t / 1.4), v = brt[an.br.i]; if (v && an.br.d) v.setColor(mix(BRC, BRD, f), lerp(0.78, 0.35, f)); if (an.br.t > 1.4) an.br = null; }
      const b = an.bu;
      if (b) {
        b.t += dt; const on = b.t < 3.2 ? 1 : 0; brn.set(on); lum.material.opacity = on * (0.15 + 0.6 * b.soot) * (0.85 + 0.15 * Math.sin(b.t * 31));
        lwt.setColor(mix("#eef6fb", "#e7e5e4", smooth(b.t / 2.5)), lerp(0.3, 0.92, smooth(b.t / 2.5)));
        for (let i = 0; i < NS; i++) {
          const ph = (i * 0.618 + b.t * 0.55) % 1, sh = on * b.soot * (1 - ph);
          if (sh < 0.03) { hide(soot, i); continue; }
          const s = 0.03 + 0.05 * ph; _m4.makeScale(s, s, s); _m4.setPosition(CX + 0.18 * Math.sin(i * 2.4 + b.t * 2), 2.75 + ph * 0.9, CZ + 0.18 * Math.cos(i * 1.7)); soot.setMatrixAt(i, _m4);
        }
        U(soot); if (b.t > 3.6) { an.bu = null; brn.set(0); lum.material.opacity = 0; for (let i = 0; i < NS; i++) hide(soot, i); U(soot); }
      }
    },
    read() {
      const k = kOf(), t = isX() ? null : tru(k), b = burnR[k];
      const r = [["Дээж", isX() ? "X (үл мэдэгдэх)" : hcName(t.s, t.n)], ["Томьёо", isX() ? "?" : `${hcF(t.s, t.n)} · ${HC_SER[t.s].gf}`],
        ["M", isX() ? "—" : nf(hcM(t.s, t.n), 2), "г/моль"], ["T_буц (хэмжсэн)", meas[k] != null ? nf(meas[k], 1) : "—", "°C"],
        ["Бромт ус", brR[k] == null ? "—" : brR[k] > 0.1 ? `арилсан · ${nf(brR[k], 2)} моль Br₂` : "өнгө хэвээр"],
        ["Шаталт n(C) : n(H)", b ? `${nf(b.c / 44.01, 2)} : ${nf((2 * b.h) / 18.015, 2)}` : "—", b ? "ммоль" : ""]];
      if (isX()) r.push(["Таамаг", `${hcName(P.ser, effN())} — ${idOk === true ? "✓ зөв" : idOk === false ? `✗ (${idN} оролдлого)` : "шалгаагүй"}`]);
      return r;
    },
    busy: () => bp.busy() || !!an.br || !!an.bu,
    snap: () => ({ sd: seed, m: meas, c: cnt, br: brR, bt: brT, bu: burnR, lw, id: idOk, idn: idN }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, seed); xs = pickX();
      meas = objMap(s.m, KRE, numF(-200, 300)); cnt = objMap(s.c, /^(?:bp|br|bu)(?:an|en|yn|X)\d{0,2}$/, numF(0, 999));
      brR = objMap(s.br, KRE, numF(0, 3)); burnR = objMap(s.bu, KRE, (v) => (v && typeof v === "object" ? { c: num(v.c, 0, 999, 0), h: num(v.h, 0, 999, 0) } : null));
      brT = arr(s.bt, 3).filter((b) => b && typeof b === "object" && KRE.test(String(b.k))).map((b) => ({ k: String(b.k), d: b.d === true }));
      lw = s.lw ? 1 : 0; idOk = s.id === true ? true : s.id === false ? false : null; idN = int(s.idn, 0, 99, 0); an.br = an.bu = null;
      showMol(); paint(); setChart(); idle();
    },
    dispose() {},
  };
};

/* ======================= bond — C–C холбоо: гибридчлэл, σ ба π, эргэлтийн саад, Морзын муруй ======================= */
// φ — лавлах хоёр талст өнцөг (этан, этен: H–C–C–H; бутан: C1–C2–C3–C4). Этан: V₃ = 12.0 кЖ/моль (лавлах ≈ 12); бутан: анти 0, гош 3.8,
// бүрхэгдсэн 15, син 19 кЖ/моль (сургалтын Фурье загвар); этен: π-г таслах саад ≈ 272 кЖ/моль·sin²φ; этин: цилиндр тэгш хэмтэй π — саадгүй.
const BD_MOL = {
  eth: { n: "Этан", f: "C₂H₆", b: "C–C", o: 1, hy: "sp³", s: 25, spec: { a: ["C", "C"], b: [[0, 1, 1]], d0: [1, 0, 0] }, cut: [0, 1], ref: "H–C–C–H",
    V: (f) => 6.0 * (1 + Math.cos(3 * f)), bar: 12.0, ang: "H–C–C", av: 111.2, cc: 153.5, ch: 109.4 },
  but: { n: "Бутан (C2–C3)", f: "C₄H₁₀", b: "C–C", o: 1, hy: "sp³", s: 25, spec: { a: ["C", "C", "C", "C"], b: [[0, 1], [1, 2], [2, 3]] }, cut: [1, 2], ref: "C1–C2–C3–C4",
    V: (f) => 9.433 + 2.6 * Math.cos(f) + 0.0667 * Math.cos(2 * f) + 6.9 * Math.cos(3 * f), bar: 19.0, ang: "C–C–C", av: 112.0, cc: 153.1, ch: 109.4 },
  ene: { n: "Этен", f: "C₂H₄", b: "C=C", o: 2, hy: "sp²", s: 33, spec: { a: ["C", "C"], b: [[0, 1, 2]], d0: [1, 0, 0] }, cut: [0, 1], ref: "H–C=C–H",
    V: (f) => 272 * Math.sin(f) ** 2, bar: 272, ang: "H–C=C", av: 121.3, cc: 133.9, ch: 108.7 },
  yne: { n: "Этин", f: "C₂H₂", b: "C≡C", o: 3, hy: "sp", s: 50, spec: { a: ["C", "C"], b: [[0, 1, 3]], d0: [1, 0, 0] }, cut: [0, 1], ref: "H–C≡C–H",
    V: () => 0, bar: 0, ang: "H–C≡C", av: 180, cc: 120.3, ch: 106.1 },
};
// Морз: D — C–C-д дундаж холбооны энтальпи, C–H-д этан/этен/этины C–H таслах энерги (лавлах); k — хүчний тогтмол, Н/м (сургалтын)
const BD_B = {
  cc1: { n: "C–C", re: 154, D: 348, k: 450, c: "#2563eb" }, cc2: { n: "C=C", re: 134, D: 614, k: 960, c: "#16a34a" }, cc3: { n: "C≡C", re: 120, D: 839, k: 1560, c: "#dc2626" },
  ch3: { n: "C–H sp³", re: 109, D: 423, k: 480, c: "#7c3aed" }, ch2: { n: "C–H sp²", re: 108, D: 464, k: 510, c: "#0891b2" }, ch1: { n: "C–H sp", re: 106, D: 558, k: 590, c: "#f59e0b" },
};
const BKEYS = Object.keys(BD_B);
const morseA = (b) => Math.sqrt(b.k / ((2 * b.D * 1000) / 6.02214e23)) * 1e-12; // пм⁻¹
const morseE = (b, r) => b.D * ((1 - Math.exp(-morseA(b) * (r - b.re))) ** 2 - 1);

M.bond = (X) => {
  const P = X.p, G = geoKit(), MK = Object.keys(BD_MOL), HY = { "sp³": 3, "sp²": 2, sp: 1 };
  let seed = newSeed(), scans = {}, lens = {}, morse = {}, s90 = false, spin = false, spAcc = 0, phiS = 60, anS = null, anR = null;
  const mol = () => BD_MOL[P.mol] || BD_MOL.eth;
  const bKey = (bt = P.bt) => (bt === "ch" ? "ch" + HY[mol().hy] : "cc" + mol().o);
  const Eof = (key, phi) => BD_MOL[key].V(phi * D2R);
  const wrap = (a) => ((a % 360) + 360) % 360;

  /* ---- 3D ---- */
  const molG = new T.Group(); molG.position.set(-2.4, 3.2, 0.2); X.g.add(molG);
  const tp = twoPart(X, G, 10, 12, molG); X.tag(tp.F.aIM, "Урд нүүрстөрөгч (C–C тэнхлэгийн өмнөх тал)"); X.tag(tp.R.aIM, "Арын нүүрстөрөгч — эргүүлж болох хэсэг");
  const K = 1.05, hMat = own(X, EL.H.c, { r: 0.3 }), prH = new T.Mesh(G.sph, hMat), prS = new T.Mesh(G.cyl, own(X, "#b8bec7", { r: 0.4, m: 0.35 }));
  tp.g.add(prH, prS); X.tag(prH, "Сунгах C–H холбооны устөрөгч");
  const sigM = own(X, "#60a5fa", { op: 0.2 }), piM = own(X, "#a855f7", { op: 0.3 }), lpM = own(X, "#f97316", { op: 0.42 }), lnM = own(X, "#3b82f6", { op: 0.42 });
  const sig = new T.Mesh(G.sph, sigM); tp.g.add(sig); X.tag(sig, "σ холбоо — цөмүүдийг холбосон тэнхлэгийн дагуух электрон нягт");
  const lobesF = [lpM, lnM].map((m) => { const o = new T.Mesh(G.sph, m); tp.g.add(o); return o; });
  const lobesR = [lpM, lnM].map((m) => { const o = new T.Mesh(G.sph, m); tp.piv.add(o); return o; });
  const piC = [0, 1, 2, 3].map(() => { const o = new T.Mesh(G.sph, piM); tp.g.add(o); return o; });
  X.tag(lobesF[0], "p орбитал (sp² C) — π холбоог үүсгэнэ"); X.tag(piC[0], "π холбоо — p орбиталуудын хажуугийн давхцал (тэнхлэгийн дээр, доор)");
  const ring = new T.Mesh(new T.TorusGeometry(0.62, 0.035, 8, 40), own(X, "#f59e0b", { r: 0.4, m: 0.3 })); tp.piv.add(ring);
  X.tag(ring, "Эргүүлэх бариул — дарж арын хэсгийг 30° эргүүлнэ", () => { X.setParam("phi", wrap(+P.phi + 30)); applyPose(); X.sync(); });
  // энергийн багана
  const EX = 0.75, EZ = 0.9, eH = (e) => 3 * Math.sqrt(clamp(e, 0, 300) / 300); // √-шкал: бага саад ч харагдана
  X.add(X.rbox(0.7, 0.12, 0.7, 0.04, "#334155"), EX, 0, EZ); const eGl = X.add(X.cyl(0.2, 0.2, 3.0, X.glass(), { seg: 16 }), EX, 0.12, EZ); eGl.renderOrder = 2;
  const eM = own(X, "#22c55e", { r: 0.4, e: "#22c55e", ei: 0.25 }), eBar = new T.Mesh(G.cylB, eM); X.add(eBar, EX, 0.12, EZ); X.tag(eBar, "Эргэлт/сунгалтын потенциал энерги (0…300 кЖ/моль, квадрат язгуурын шкал)");
  [0, 10, 50, 150, 300].forEach((v) => { const t = X.text(String(v), { w: 0.34, size: 44, color: "#334155", bg: "#f8fafc" }); t.position.set(EX - 0.42, 0.12 + eH(v), EZ); X.g.add(t); });
  const lbE = X.label("", [EX, 3.45, EZ]), lbL = X.label("", [0, 0, 0]), lbM = X.label("", [-2.4, 4.85, 0.2]);
  const nw = panel(X, 2.6, 2.6, { y: 2.05, px: 440, bg: "#0b1220" }); X.add(nw.g, 3.5, 0, -0.6, -0.22); X.tag(nw.scr.mesh, "Ньюманы проекц — C–C тэнхлэгийн дагуу харсан байдал");

  /* ---- молекулууд ---- */
  const MD = {};
  function prep(key) {
    if (MD[key]) return MD[key];
    const d = BD_MOL[key], m = molBuild(d.spec), [i, j] = d.cut;
    const ra = key === "but" ? [0, 1, 2, 3] : [hOf(m, i), i, j, hOf(m, j)], hs = hOf(m, i);
    return (MD[key] = { m, ra, hs, rear: reach(m, j, i), phi0: 0, sg: 1 });
  }
  let md = null;
  const wpos = (x, out) => (md.rear.has(x) ? tp.rearPos(x, out) : out.copy(tp.F.pos[x]));
  function curDih() { const [a, b, c, d] = md.ra; return dih(wpos(a, V0()), wpos(b, V0()), wpos(c, V0()), wpos(d, V0())); }
  function build() {
    const key = P.mol, d = mol(); md = prep(key);
    tp.th = 0; tp.dr = 0; tp.set(md.m, d.cut, { k: K, skip: new Set([md.hs]) });
    // молекулын хүрээ: C–C тэнхлэг → x, sp²-ийн хавтгайн нормаль → y
    _w.copy(tp.ax).cross(tp.pp).normalize(); const zb = tp.ax.clone().cross(_w).normalize();
    _m4.makeBasis(tp.ax, _w, zb); molG.quaternion.setFromRotationMatrix(_m4).invert();
    if (md.sg0 == null) { md.phi0 = d.o === 3 ? 0 : curDih(); tp.pose(10 * D2R, 0); const d1 = curDih(); md.sg = wrap(d1 - md.phi0) < 180 ? 1 : -1; md.sg0 = 1; tp.pose(0, 0); }
    // орбиталууд
    const L2 = tp.A.distanceTo(tp.B), mid = tp.A.clone().add(tp.B).multiplyScalar(0.5); _q.setFromUnitVectors(UPV, tp.ax);
    sig.position.copy(mid); sig.quaternion.copy(_q); sig.scale.set(0.2, L2 / 2 + 0.12, 0.2);
    const n = _w.clone(), qn = new T.Quaternion().setFromUnitVectors(UPV, n);
    lobesF.forEach((o, s) => { o.position.copy(tp.A).addScaledVector(n, s ? -0.42 : 0.42); o.quaternion.copy(qn); o.scale.set(0.15, 0.36, 0.15); });
    lobesR.forEach((o, s) => { o.position.set(0, 0, 0).addScaledVector(n, s ? -0.42 : 0.42); o.quaternion.copy(qn); o.scale.set(0.15, 0.36, 0.15); });
    _q.setFromUnitVectors(new T.Vector3(0, 0, 1), tp.ax); ring.quaternion.copy(_q); ring.position.copy(tp.ax).multiplyScalar(0.45);
    lbM.set(`${d.f} — ${d.n} · ${d.b}, ${d.hy}`); applyPose();
  }
  function applyPose(phiOverride, drOverride) {
    const d = mol(), phi = phiOverride ?? +P.phi, dr = drOverride ?? +P.dr, drp = P.bt === "cc" ? dr : 0, drh = P.bt === "ch" ? dr : 0;
    const th = md.sg * (phi - md.phi0) * D2R, drd = (drp / 100) * K, broken = P.bt === "cc" && drp > 160;
    tp.pose(th, drd); tp.st1.visible = !broken;
    // C–H сунгалт (урд C-ийн эхний H)
    const hp = md.m.at[md.hs].p, cp = md.m.at[tp.cut[0]].p; _d.copy(hp).sub(cp).normalize(); const rh = ((BD_B["ch" + HY[d.hy]].re + drh) / 100) * K;
    prH.position.copy(cp).multiplyScalar(K).addScaledVector(_d, rh); prH.scale.setScalar(EL.H.r);
    _q.setFromUnitVectors(UPV, _d); prS.quaternion.copy(_q); prS.position.copy(cp).multiplyScalar(K).addScaledVector(_d, rh / 2); prS.scale.set(0.065, rh, 0.065); prS.visible = drh < 160;
    // орбитал
    const on = !!P.orb, L2 = tp.A.distanceTo(tp.B) + drd, twist = (phi - md.phi0) * D2R, ov = Math.cos(twist) ** 2;
    sig.visible = on && !broken; sig.scale.y = L2 / 2 + 0.12; sig.position.copy(tp.A).addScaledVector(tp.ax, L2 / 2);
    sigM.opacity = 0.2 * clamp(1 - drp / 160, 0.15, 1);
    lobesF.forEach((o) => (o.visible = on && d.o === 2)); lobesR.forEach((o) => (o.visible = on && d.o === 2));
    piC.forEach((o, i) => {
      o.visible = on && (d.o === 3 || (d.o === 2 && i < 2)) && !broken; if (!o.visible) return;
      const a = d.o === 3 ? (i * Math.PI) / 2 : (i ? Math.PI : 0) + twist / 2;
      _d.copy(_w).applyAxisAngle(tp.ax, a); o.position.copy(tp.A).addScaledVector(tp.ax, L2 / 2).addScaledVector(_d, d.o === 3 ? 0.34 : 0.4);
      _q.setFromUnitVectors(UPV, tp.ax); o.quaternion.copy(_q); o.scale.set(0.17, L2 / 2 + 0.22, 0.17);
    });
    piM.opacity = d.o === 2 ? 0.32 * ov * clamp(1 - drp / 120, 0, 1) : 0.24;
    ring.visible = !broken;
    if (d.o === 2 && on && Math.abs(Math.sin(twist)) > 0.98 && !s90) { s90 = true; X.step(2); X.note("φ ≈ 90°: p орбиталууд перпендикуляр — π давхцал 0, π холбоо тасарсан (≈ 272 кЖ/моль шаардлагатай)"); }
    newmanDirty = true;
  }
  const lbPos = () => { molG.updateMatrixWorld(true); const mid = tp.A.clone().add(tp.B).multiplyScalar(0.5).add(new T.Vector3(0, 0.55, 0).applyQuaternion(molG.quaternion.clone().invert()));
    return molG.localToWorld(mid); };
  function lenLabel() { const l = lens[P.mol]; const p = lbPos(); lbL.pos = [p.x, p.y, p.z]; lbL.set(l ? `${mol().b} ${nf(l.cc, 1)} пм` : ""); lbL.show(!!l); }

  /* ---- Ньюманы проекц ---- */
  let newmanDirty = true;
  let phiNow = 60;
  function drawNewman(c, W, H) {
    const d = mol(), cx = W / 2, cy = H / 2 + 12, R = W * 0.13, phi = phiNow;
    txt(c, `${d.f} · Ньюман: урд C → арын C`, 16, 22, { f: F(19, 800), c: "#e2e8f0" });
    const ax = tp.ax, F0 = tp.F.pos[tp.cut[0]], e1 = V0(), e2 = V0(), v = V0(), tmp = V0();
    const fr = md.m.at[tp.cut[0]].nb.map(([x]) => x).filter((x) => x !== tp.cut[1]), rr = md.m.at[tp.cut[1]].nb.map(([x]) => x).filter((x) => x !== tp.cut[0]);
    const vec = (x, rear) => { if (x === md.hs) tmp.copy(md.m.at[x].p).multiplyScalar(K); else if (rear) tp.rearPos(x, tmp); else tmp.copy(tp.F.pos[x]); return v.copy(tmp).sub(rear ? tp.B : F0); };
    vec(fr[0], false); e1.copy(v).addScaledVector(ax, -v.dot(ax)); if (e1.lengthSq() < 1e-6) e1.set(0, 1, 0).addScaledVector(ax, -ax.y); e1.normalize(); e2.copy(ax).cross(e1);
    const ang = (x, rear) => { vec(x, rear); return Math.atan2(v.dot(e2), v.dot(e1)); };
    const nm = (x) => (md.m.at[x].e === "C" ? "CH₃" : "H");
    c.strokeStyle = "#94a3b8"; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
    if (d.o === 2) { // p орбитал: H-ийн хавтгайд перпендикуляр (урд — улбар шар, арын — хөх)
      [[ang(fr[0], false) + Math.PI / 2, "rgba(249,115,22,.55)"], [ang(rr[0], true) + Math.PI / 2, "rgba(59,130,246,.45)"]].forEach(([a, col]) => {
        c.save(); c.translate(cx, cy); c.rotate(a); c.fillStyle = col; c.beginPath(); c.ellipse(0, -R * 1.25, R * 0.32, R * 0.8, 0, 0, TAU); c.ellipse(0, R * 1.25, R * 0.32, R * 0.8, 0, 0, TAU); c.fill(); c.restore();
          });
    }
    if (d.o !== 3) for (const x of rr) { const a = ang(x, true), sx = Math.sin(a), sy = -Math.cos(a); line(c, cx + sx * R, cy + sy * R, cx + sx * R * 2.3, cy + sy * R * 2.3, "#60a5fa", 6);
      txt(c, nm(x), cx + sx * R * 2.75, cy + sy * R * 2.75, { f: F(20, 800), c: "#93c5fd", a: "center" }); }
    if (d.o !== 3) for (const x of fr) { const a = ang(x, false), sx = Math.sin(a), sy = -Math.cos(a); line(c, cx, cy, cx + sx * R * 2.0, cy + sy * R * 2.0, "#f8fafc", 6);
      txt(c, nm(x), cx + sx * R * 2.45, cy + sy * R * 2.45, { f: F(20, 800), c: "#f8fafc", a: "center" }); }
    if (d.o === 3) txt(c, "H–C≡C–H шугаман: тэнхлэгийн дагуу H-ууд давхацна", cx, cy, { f: F(17, 700), c: "#f8fafc", a: "center" });
    c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(cx, cy, 6, 0, TAU); c.fill();
    const e = Eof(P.mol, phi), w = wrap(phi), nmC = confName(P.mol, w);
    txt(c, `φ(${d.ref}) = ${Math.round(w)}°`, 16, H - 58, { f: F(19, 800), c: "#fde68a" });
    txt(c, `E = ${nf(e, 1)} кЖ/моль · ${nmC}`, 16, H - 26, { f: F(18, 700), c: e > 100 ? "#f87171" : e > 5 ? "#fbbf24" : "#4ade80" });
  }
  function confName(key, w) {
    const near = (a, b, t = 12) => Math.abs(((w - a + 540) % 360) - 180) <= t;
    if (key === "eth") return [0, 120, 240].some((a) => near(a, 0, 15)) ? "бүрхэгдсэн" : [60, 180, 300].some((a) => near(a, 0, 15)) ? "сөөлжилсөн" : "завсрын";
    if (key === "but") return near(180) ? "анти" : near(60) || near(300) ? "гош" : near(120) || near(240) ? "бүрхэгдсэн CH₃/H" : near(0) ? "син (CH₃/CH₃)" : "завсрын";
    if (key === "ene") return near(0) || near(180) ? "хавтгай — π бүрэн" : near(90) || near(270) ? "мушгирсан — π тасарсан" : "π хэсэгчлэн";
    return "эргэлт ялгаагүй";
  }

  /* ---- хэмжилт ---- */
  function setChart() {
    if (P.cv === "morse") {
      X.chartCfg({ x: "Цөм хоорондын зай r, пм", y: "E, кЖ/моль", type: "line", series: BKEYS.map((k) => ({ n: BD_B[k].n, c: BD_B[k].c })).concat([{ n: "одоо", c: "#0f172a", type: "scatter" }]), xr: [70, 450],
        yr: [-900, 100], lines: [{ y: 0, n: "таслагдсан", c: "#94a3b8" }] });
      BKEYS.forEach((k, i) => { const b = BD_B[k], mm = morse[k]; X.plotSet(i, mm ? Array.from({ length: 70 }, (_, j) => { const r = b.re - 35 + j * 5; return [r, +((morseE(b, r) * mm.D) / b.D).toFixed(1)]; }) : []); });
    } else {
      X.chartCfg({ x: "Хоёр талст өнцөг φ, °", y: "E, кЖ/моль", type: "line", series: MK.map((k, i) => ({ n: BD_MOL[k].n, c: ["#2563eb", "#7c3aed", "#16a34a", "#dc2626"][i] })).concat([{ n: "одоо", c: "#0f172a",
        type: "scatter" }]), xr: [0, 360], yr: null, lines: [] });
      MK.forEach((k, i) => X.plotSet(i, scans[k] != null ? Array.from({ length: 37 }, (_, j) => [j * 10, +(Eof(k, j * 10) + (k === "ene" ? 2 : 0.15) * gauss(seed, k + j)).toFixed(2)]) : []));
    }
    curPt();
  }
  function curPt() {
    if (P.cv === "morse") { const b = BD_B[bKey()], r = b.re + (+P.dr); X.plotSet(BKEYS.length, [[r, +morseE(b, r).toFixed(1)]]); }
    else X.plotSet(MK.length, [[wrap(+P.phi), +Eof(P.mol, +P.phi).toFixed(2)]]);
  }
  function doScan() {
    const key = P.mol, d = mol(); let mn = Infinity, mx = -Infinity;
    for (let j = 0; j <= 36; j++) { const e = Eof(key, j * 10) + (key === "ene" ? 2 : 0.15) * gauss(seed, key + j); mn = Math.min(mn, e); mx = Math.max(mx, e); }
    const bar = +(mx - mn).toFixed(1); scans[key] = bar; anS = { t: 0, phi: 0 };
    if (P.cv !== "rot") X.setParam("cv", "rot"); setChart(); X.step(1);
    const ref = key === "yne" ? "0 (цилиндр π)" : key === "ene" ? "≈ 272 (π таслах)" : key === "but" ? "син 19, бүрхэгдсэн 15, гош 3.8 (сургалтын)" : "≈ 12 (3 × H/H бүрхэгдэл)";
    X.row([`${d.f} ${d.n}`, "Эргэлтийн саад E_max − E_min", `${nf(key === "yne" ? 0 : bar, 1)} кЖ/моль`, ref]);
    X.note(key === "ene" ? `Этен: саад ≈ ${nf(bar, 0)} кЖ/моль — өрөөний T-д (RT ≈ 2.5 кЖ/моль) эргэлт ХОРИГДСОН` : key === "yne" ? "Этин: тэнхлэгийн дагуу шугаман — эргэлтээр бүтэц өөрчлөгдөхгүй"
      : `${d.n}: саад ${nf(bar, 1)} кЖ/моль — өрөөний T-д секундэд тэрбум гаруй удаа чөлөөтэй эргэнэ`);
  }
  function doLen() {
    const key = P.mol, d = mol(), cnt = (lens[key]?.n || 0) + 1;
    const l = { cc: +(d.cc + 0.3 * gauss(seed, "cc" + key + cnt)).toFixed(1), ch: +(d.ch + 0.3 * gauss(seed, "ch" + key + cnt)).toFixed(1), an: +(d.av + (d.o === 3 ? 0 : 0.3 * gauss(seed,
      "an" + key + cnt))).toFixed(1), n: cnt };
    lens[key] = l; lenLabel(); X.step(3);
    X.row([`${d.f} ${d.n}`, `Урт, өнцөг (${d.hy}, s ${d.s}%)`, `${d.b} ${nf(l.cc, 1)} пм · C–H ${nf(l.ch, 1)} пм · ${d.ang} ${nf(l.an, 1)}°`, `${d.cc} / ${d.ch} пм, ${d.av}°`]);
  }
  function doStr() {
    const k = bKey(), b = BD_B[k], d = mol(), c = (morse[k]?.n || 0) + 1;
    morse[k] = { re: +(b.re + 0.5 * gauss(seed, "re" + k + c)).toFixed(1), D: +(b.D * (1 + 0.01 * gauss(seed, "D" + k + c))).toFixed(0), n: c };
    anR = { t: 0 }; if (P.cv !== "morse") X.setParam("cv", "morse"); setChart(); X.step(4);
    X.row([`${d.f} ${d.n}`, `Морз: ${b.n} сунгаж таслах`, `r_e = ${nf(morse[k].re, 1)} пм · D = ${morse[k].D} кЖ/моль`, `${b.re} пм, ${b.D} кЖ/моль`]);
    X.note(`${b.n}: цөм хоорондын зай r_e = ${nf(morse[k].re, 1)} пм-д энерги хамгийн бага; таслахад ${morse[k].D} кЖ/моль шаардлагатай`);
  }
  function summary() {
    const c1 = scans.eth != null, c2 = scans.ene != null, c3 = scans.but != null, c4 = ["eth", "ene", "yne"].every((k) => lens[k]);
    const cc = ["cc1", "cc2", "cc3"].filter((k) => morse[k]), ch = ["ch3", "ch2", "ch1"].filter((k) => morse[k]);
    const c5 = cc.length >= 2, c6 = ch.length >= 2, c7 = s90;
    const sc = (c1 ? 15 : 0) + (c2 ? 20 : 0) + (c3 ? 10 : 0) + (c4 ? 20 : ["eth", "ene", "yne"].filter((k) => lens[k]).length * 6) + (c5 ? 15 : 0) + (c6 ? 10 : 0) + (c7 ? 10 : 0);
    const L3 = ["eth", "ene", "yne"].map((k) => (lens[k] ? `${BD_MOL[k].b} ${nf(lens[k].cc, 1)}` : `${BD_MOL[k].b} —`)).join(" &gt; ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Этаны эргэлтийн саад ${c1 ? nf(scans.eth, 1) : "—"} кЖ/моль (лавлах ≈ 12) — дан σ холбоо тэнхлэгийн дагуу тэгш хэмтэй, чөлөөтэй эргэнэ.<br>` +
      `${ok(c2)} Этен: ${c2 ? nf(scans.ene, 0) : "—"} кЖ/моль (≈ 272) — эргэхэд p орбиталын хажуугийн давхцал (π) тасарна → эргэлт хоригдож, цис-транс изомер оршино.<br>` +
      `${ok(c3)} Бутан: анти (180°) хамгийн тогтвортой, гош (±60°) +3.8, син (0°) ≈ +19 кЖ/моль.<br>${ok(c4)} Урт: ${L3} пм — эрэмбэ өсөхөд богиносно; C–H урт sp³ 109 → sp² 108 → sp 106 пм (s хувь 25 → 33 → 50%).<br>` +
      `${ok(c5)} Морз (C–C): ${cc.map((k) => `${BD_B[k].n} ${morse[k].D}`).join(", ") || "—"} кЖ/моль (лавлах 348 / 614 / 839) — давхар холбоо дан холбооны 2 дахин биш: π &lt; σ.<br>` +
      `${ok(c6)} C–H таслах энерги: ${ch.map((k) => `${BD_B[k].n} ${morse[k].D}`).join(", ") || "—"} кЖ/моль — s хувь ихсэхэд холбоо богино, бат бөх.<br>` +
      `${ok(c7)} Этеныг φ ≈ 90° хүртэл мушгиж π давхцал 0 болохыг ажигласан.`);
    X.step(5);
  }

  const g10 = gate(10);
  return {
    title: "Нүүрстөрөгчийн холбоо: sp³, sp², sp, σ ба π, эргэлт ба холбооны энерги",
    goal: "Этан, бутан, этен, этины C–C холбоог 3D загвар, σ/π орбитал, Ньюманы проекцоор судалж: <b>дан холбоогоор эргэх</b> (эргэлтийн энергийн муруй E(φ), конформаци) ба " +
      "<b>давхар холбоонд эргэлт хоригдох</b> шалтгааныг (π давхцал) туршиж харах; холбооны <b>урт, өнцгийг</b> хэмжих; холбоог сунгаж Морзын муруйгаар <b>холбооны энергийг</b> тодорхойлж " +
      "эрэмбэ ба гибридчлэлтэй (s хувь) холбох.",
    kit: ["Молекулын загвар: этан, бутан, этен, этин (бөмбөлөг-савхан, эргэдэг C–C тэнхлэгтэй)", "σ ба π орбиталын тунгалаг загвар", "Ньюманы проекцын дэлгэц",
      "Потенциал энергийн хэмжүүр (0…300 кЖ/моль)", "Холбооны урт, өнцгийн хэмжилт (электрон дифракцын өгөгдлөөр, ±0.3 пм)"],
    theory: "<p><b>Гибридчлэл</b>: sp³ — 4 σ, тетраэдр 109.5° (s 25%); sp² — 3 σ + 1 p, хавтгай 120° (s 33%); sp — 2 σ + 2 p, шугаман 180° (s 50%). " +
      "<b>σ холбоо</b> — тэнхлэгийн дагуу давхцал (эргэлтэд тэгш хэмтэй); <b>π холбоо</b> — зэрэгцээ p орбиталын хажуугийн давхцал (тэнхлэгийн дээр, доор). " +
      "Давхар холбоо = σ + π, гурвалсан = σ + 2π (цилиндр хэлбэрийн электрон үүл).</p>" +
      "<p><b>Эргэлт</b>: этаны бүрхэгдсэн ба сөөлжилсөн байрлалын ялгаа ≈ 12 кЖ/моль (E = ½V₃(1 + cos 3φ)); бутанд анти &lt; гош (+3.8) &lt; бүрхэгдсэн (+15) &lt; син (+19) — " +
      "бүх саад RT ≈ 2.5 кЖ/моль-оос хэдхэн дахин их тул өрөөний T-д чөлөөтэй эргэнэ. Этенийг эргүүлэхэд π давхцал ∝ cos²φ буурч 90°-д тасарна: саад ≈ 272 кЖ/моль — " +
      "иймд <b>давхар холбоонд эргэлт хоригдоно</b> (цис-транс изомер).</p>" +
      "<p><b>Урт ба энерги</b> (лавлах): C–C 154 пм, 348 кЖ/моль; C=C 134 пм, 614; C≡C 120 пм, 839 (дундаж холбооны энтальпи). C–H: этан 109.4 пм, 423; этен 108.7, 464; этин 106.1 пм, 558 кЖ/моль. " +
      "<b>Морзын потенциал</b> E(r) = D[(1 − e<sup>−a(r−r<sub>e</sub>)</sup>)² − 1], a = √(k/2D); хүчний тогтмол k (C–C 450, C=C 960, C≡C 1560, C–H 480–590 Н/м) — сургалтын утга.</p>",
    safety: "Этан, бутан, этен, этин нь шатамхай хий; этин (ацетилен) даралтад задарч тэсэрч болзошгүй — баллоныг босоо, хавчаартай, галаас хол хадгална. " +
      "Энэ туршилт загвар ба тооцоон дээр хийгддэг; жинхэнэ хийтэй ажиллахдаа татах шүүгээ, хамгаалах шил хэрэглэнэ.",
    steps: ["Молекулаа сонгож σ, π орбитал ба Ньюманы проекцыг ажигла", "«E(φ) бүтэн эргэлт»-ээр этан, бутан, этений эргэлтийн энергийг бүртгэ",
      "Этенийг φ ≈ 90° хүртэл мушгиж π давхцал алга болохыг хар", "C–C холбооны урт, өнцгийг 3 төрөл (дан, давхар, гурвалсан) дээр хэмж",
      "Холбоог сунгаж Морзын муруйгаар таслах энергийг тодорхойл (C–C ба C–H)", "«Дүгнэлт»"],
    params: [
      { k: "mol", n: "Молекул", opts: [["eth", "Этан C₂H₆ — C–C"], ["but", "Бутан C₄H₁₀ — C2–C3"], ["ene", "Этен C₂H₄ — C=C"], ["yne", "Этин C₂H₂ — C≡C"]], v: "eth" },
      { k: "phi", n: "Хоёр талст өнцөг φ", u: "°", min: 0, max: 360, step: 5, v: 60 },
      { k: "bt", n: "Сунгах холбоо", opts: [["cc", "C–C төвийн холбоо"], ["ch", "C–H холбоо"]], v: "cc" },
      { k: "dr", n: "Сунгалт Δr", u: "пм", min: -40, max: 300, step: 5, v: 0 },
      { k: "orb", n: "σ ба π орбитал харуулах", bool: true, v: true },
      { k: "cv", n: "График", opts: [["rot", "Эргэлтийн энерги E(φ)"], ["morse", "Морзын муруй E(r)"]], v: "rot" },
    ],
    actions: [{ k: "spin", n: "Эргүүлэх (дарж байх)", icon: "reset", hold: true }, { k: "scan", n: "E(φ) бүтэн эргэлт бүртгэх", icon: "play", pri: true },
      { k: "len", n: "Урт, өнцөг хэмжих", icon: "rec" }, { k: "str", n: "Сунгаж таслах — E(r)", icon: "zap" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хоёр талст өнцөг φ, °", y: "E, кЖ/моль", type: "line", series: MK.map((k) => ({ n: BD_MOL[k].n })).concat([{ n: "одоо", type: "scatter" }]), xr: [0, 360] },
    cols: ["Молекул", "Хэмжилт", "Үр дүн", "Лавлах"],
    view: { pos: [0.4, 5.7, 12.2], target: [0.4, 2.6, 0] },
    reset() { seed = newSeed(); scans = {}; lens = {}; morse = {}; s90 = false; spin = false; anS = anR = null; X.clearRows(); X.result(null); build(); lenLabel(); setChart(); },
    onParam(k) {
      if (k === "mol") { build(); lenLabel(); X.step(0); }
      if (k === "phi" || k === "dr" || k === "orb" || k === "bt") applyPose();
      if (k === "cv") setChart(); else curPt();
    },
    onAction(k, down) {
      if (k === "spin") { spin = down !== false; phiS = +P.phi; if (!spin) { X.setParam("phi", Math.round(wrap(phiS) / 5) * 5 % 360); applyPose(); curPt(); } return; }
      if (k === "scan") doScan(); else if (k === "len") doLen(); else if (k === "str") doStr(); else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const draw = g10(dt);
      if (spin) { phiS = wrap(phiS + 90 * dt); spAcc += dt; applyPose(phiS); if (spAcc > 0.12) { spAcc = 0; X.setParam("phi", Math.round(phiS / 5) * 5 % 360); curPt(); } }
      if (anS) { anS.t += dt; anS.phi = Math.min(360, anS.t * 120); applyPose(anS.phi); if (anS.t >= 3) { anS = null; applyPose(); } }
      if (anR) { anR.t += dt; const f = Math.min(1, anR.t / 2.4); applyPose(undefined, -30 + 330 * smooth(f)); if (anR.t >= 2.6) { anR = null; applyPose(); } }
      const phi = (phiNow = anS ? anS.phi : spin ? phiS : +P.phi), drp = anR ? -30 + 330 * smooth(Math.min(1, anR.t / 2.4)) : +P.dr, bb = BD_B[bKey()];
      const e = Eof(P.mol, phi) + (drp !== 0 ? morseE(bb, bb.re + drp) + bb.D : 0);
      eBar.scale.set(0.16, Math.max(0.01, eH(e)), 0.16);
      if (draw) {
        eM.color.copy(cc(X, e > 100 ? "#ef4444" : e > 5 ? "#f59e0b" : "#22c55e")); eM.emissive.copy(eM.color); lbE.set(`E = ${nf(e, e < 20 ? 1 : 0)} кЖ/моль`);
        if (newmanDirty || anS || spin) { newmanDirty = false; nw.scr.set(drawNewman); }
      }
    },
    read() {
      const d = mol(), b = BD_B[bKey()], drp = +P.dr, l = lens[P.mol], mo = morse[bKey()];
      return [["Холбоо", `${d.b} · ${d.hy} (s ${d.s}%)`], ["φ " + d.ref, `${Math.round(wrap(+P.phi))}° — ${confName(P.mol, wrap(+P.phi))}`], ["E(φ)", nf(Eof(P.mol, +P.phi), 1), "кЖ/моль"],
        [`${b.n}: r = r_e + Δr`, `${b.re + drp} пм · E = ${nf(morseE(b, b.re + drp) + b.D, 0)}`, "кЖ/моль"], ["Хэмжсэн урт", l ? `${nf(l.cc, 1)} / C–H ${nf(l.ch, 1)}` : "—", l ? "пм" : ""],
        ["Эргэлтийн саад", scans[P.mol] != null ? nf(P.mol === "yne" ? 0 : scans[P.mol], 1) : "—", "кЖ/моль"], ["Таслах энерги D", mo ? String(mo.D) : "—", "кЖ/моль"]];
    },
    busy: () => !!(anS || anR || spin),
    snap: () => ({ sd: seed, sc: scans, ln: lens, mo: morse, s9: s90 }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, seed); scans = objMap(s.sc, /^(eth|but|ene|yne)$/, numF(0, 400));
      lens = objMap(s.ln, /^(eth|but|ene|yne)$/, (v) => (v && typeof v === "object" ? { cc: num(v.cc, 50, 200, 150), ch: num(v.ch, 50, 200, 109), an: num(v.an, 90, 180, 109.5), n: int(v.n, 1, 999, 1) } : null));
      morse = objMap(s.mo, /^(cc[123]|ch[123])$/, (v) => (v && typeof v === "object" ? { re: num(v.re, 50, 200, 150), D: num(v.D, 100, 1000, 400), n: int(v.n, 1, 999, 1) } : null));
      s90 = s.s9 === true; spin = false; anS = anR = null; build(); lenLabel(); setChart();
    },
    dispose() {},
  };
};

/* ======================= iso — изомерийн үзэгдэл ======================= */
// C₄–C₆ алканы бүтцийн изомер: [IUPAC нэр, үндсэн гинж, орлуулагч [[байрлал, C тоо]], T_буц °C (лавлах), богино нэр]
const ISO = {
  4: [["бутан", 4, [], -0.5, "бутан"], ["2-метилпропан (изобутан)", 3, [[2, 1]], -11.7, "изобутан"]],
  5: [["пентан", 5, [], 36.1, "пентан"], ["2-метилбутан (изопентан)", 4, [[2, 1]], 27.8, "изопентан"], ["2,2-диметилпропан (неопентан)", 3, [[2, 1], [2, 1]], 9.5, "неопентан"]],
  6: [["гексан", 6, [], 68.7, "гексан"], ["2-метилпентан", 5, [[2, 1]], 60.3, "2-МП"], ["3-метилпентан", 5, [[3, 1]], 63.3, "3-МП"], ["2,2-диметилбутан", 4, [[2, 1], [2, 1]], 49.7, "2,2-ДМБ"],
    ["2,3-диметилбутан", 4, [[2, 1], [3, 1]], 58.0, "2,3-ДМБ"]],
};
const PAR = ["", "метан", "этан", "пропан", "бутан", "пентан", "гексан"];
function isoTree(Lc, subs) {
  const adj = [], add = () => (adj.push([]), adj.length - 1);
  for (let i = 0; i < Lc; i++) { add(); if (i) { adj[i].push(i - 1); adj[i - 1].push(i); } }
  for (const [p, c] of subs) { let prev = p - 1; for (let k = 0; k < c; k++) { const j = add(); adj[j].push(prev); adj[prev].push(j); prev = j; } }
  return adj;
}
// каноник мод (AHU): бүх оройг үндэс болгож хамгийн бага мөр — ижил молекул ⇔ ижил түлхүүр
function canon(adj) {
  const f = (v, p) => "(" + adj[v].filter((u) => u !== p).map((u) => f(u, v)).sort().join("") + ")";
  let best = null; for (let r = 0; r < adj.length; r++) { const s = f(r, -1); if (best == null || s < best) best = s; } return best;
}
function longest(adj) {
  const bfs = (s) => { const d = adj.map(() => -1), pr = adj.map(() => -1); d[s] = 0; const q = [s]; for (let i = 0; i < q.length; i++) for (const u of adj[q[i]]) if (d[u] < 0) { d[u] = d[q[i]] + 1; pr[u] = q[i];
    q.push(u); }
    let far = s; d.forEach((x, i) => { if (x > d[far]) far = i; }); return { far, pr }; };
  const r = bfs(bfs(0).far), path = []; for (let v = r.far; v >= 0; v = r.pr[v]) path.push(v); return path;
}
const ISOK = Object.fromEntries(Object.entries(ISO).map(([f, l]) => [f, l.map((r) => canon(isoTree(r[1], r[2])))]));
const isoF = (n) => fsub(`C${n}H${2 * n + 2}`);
const ISO_P = {
  ct: { n: "Цис-транс (геометр) изомер", m: [{ n: "цис-бут-2-ен", sp: { a: ["C", "C", "C", "C"], b: [[0, 1], [1, 2, 2], [2, 3]], cis: { 2: 1 } }, bp: 3.7, x: "μ = 0.33 D · T_хайл −138.9 °C" },
    { n: "транс-бут-2-ен", sp: { a: ["C", "C", "C", "C"], b: [[0, 1], [1, 2, 2], [2, 3]] }, bp: 0.9, x: "μ = 0 D · T_хайл −105.5 °C" }] },
  op: { n: "Оптик изомер (энантиомер)", m: [{ n: "(R)-бутан-2-ол", bp: 99.5, x: "[α]D = −13.5°" }, { n: "(S)-бутан-2-ол", bp: 99.5, x: "[α]D = +13.5°" }] },
  eto: { n: "Функциональ бүлгийн изомер C₂H₆O", m: [{ n: "этанол", sp: { a: ["C", "C", "O"], b: [[0, 1], [1, 2]] }, bp: 78.4, x: "спирт (–OH)" },
    { n: "диметил эфир", sp: { a: ["C", "O", "C"], b: [[0, 1], [1, 2]], ang: { 1: 111.7 } }, bp: -24.0, x: "энгийн эфир (C–O–C)" }] },
  pro: { n: "Байрлалын изомер C₃H₈O", m: [{ n: "пропан-1-ол", sp: { a: ["C", "C", "C", "O"], b: [[0, 1], [1, 2], [2, 3]] }, bp: 97.2, x: "анхдагч спирт" },
    { n: "пропан-2-ол", sp: { a: ["C", "C", "C", "O"], b: [[0, 1], [1, 2], [1, 3]] }, bp: 82.3, x: "хоёрдогч спирт" }] },
  bue: { n: "Байрлалын изомер C₄H₈ (C=C)", m: [{ n: "бут-1-ен", sp: { a: ["C", "C", "C", "C"], b: [[0, 1, 2], [1, 2], [2, 3]] }, bp: -6.3, x: "төгсгөлийн C=C" },
    { n: "бут-2-ен (транс)", sp: { a: ["C", "C", "C", "C"], b: [[0, 1], [1, 2, 2], [2, 3]] }, bp: 0.9, x: "дотоод C=C" }] },
};
// хиральт төвийн тохиргоо: a,b,d — 1,2,3-р эрэмбийн орлуулагч руу вектор; (a×b)·d < 0 ⇔ R
const cipRS = (m, c, p1, p2, p3) => { const pc = m.at[c].p, a = m.at[p1].p.clone().sub(pc), b = m.at[p2].p.clone().sub(pc), d = m.at[p3].p.clone().sub(pc); return a.cross(b).dot(d) < 0 ? "R" : "S"; };

M.iso = (X) => {
  const P = X.p, G = geoKit(), BKRE = /^(s[456]-[0-4]|ct-[01]|op-[01]|(eto|pro|bue)-[01])$/;
  let seed = newSeed(), found = { 4: [], 5: [], 6: [] }, dup = 0, bpm = {}, cn = {}, tried = {}, pol = {}, tests = {}, hl = false, anC = null, anO = null, anT = null;
  const pk = () => (P.part === "fg" ? P.pr : P.part);
  const cache = {};
  const molT = (Lc, subs) => {
    const key = Lc + "|" + subs.map((s) => s.join(":")).join(","); if (cache[key]) return cache[key];
    const adj = isoTree(Lc, subs), b = []; adj.forEach((ns, i) => ns.forEach((j) => { if (j > i) b.push([i, j, 1]); }));
    return (cache[key] = { m: molBuild({ a: adj.map(() => "C"), b }), adj });
  };
  const uName = (Lc, subs) => {
    const gr = { 2: [], 1: [] }; subs.forEach(([p, t]) => gr[t].push(p));
    return [2, 1].filter((t) => gr[t].length).map((t) => gr[t].sort((a, b) => a - b).join(",") + "-" + ["", "", "ди", "три"][gr[t].length] + (t === 2 ? "этил" : "метил")).join("-") + PAR[Lc];
  };
  function stBuild() {
    const f = +P.f, Lc = +P.Lc, subs = [];
    if (+P.p1) subs.push([+P.p1, +P.t1]); if (+P.p2) subs.push([+P.p2, +P.t2]);
    const nC = Lc + subs.reduce((s, x) => s + x[1], 0), un = uName(Lc, subs.filter(([p]) => p <= Lc));
    for (const [p] of subs) if (p > Lc) return { err: `C${p} байхгүй — үндсэн гинж ${Lc} атомтай`, uname: un, Lc, subs: subs.filter(([q]) => q <= Lc) };
    const adj = isoTree(Lc, subs);
    if (adj.some((a) => a.length > 4)) return { err: "Нэг C атомд 4-өөс олон холбоо — валент IV", uname: un, Lc, subs: [] };
    const key = canon(adj), nf2 = nC >= 4 && nC <= 6 ? ISOK[nC].indexOf(key) : -1;
    return { Lc, subs, nC, adj, key, uname: un, ref: nf2 >= 0 ? { f: nC, i: nf2 } : null, err: nC !== f ? `C атомын тоо ${nC} ≠ ${f} (${isoF(f)} биш)` : null };
  }
  const opM = (() => { const m = molBuild({ a: ["C", "C", "C", "C", "O"], b: [[0, 1], [1, 2], [2, 3], [1, 4]] }), mm = mirrorMol(m); return cipRS(m, 1, 4, 2, 0) === "R" ? [m, mm] : [mm, m]; })();
  const pm = {};
  const pairMols = (k) => pm[k] || (pm[k] = k === "op" ? opM : ISO_P[k].m.map((x) => molBuild(x.sp)));

  /* ---- 3D ---- */
  const gA = new T.Group(), gB = new T.Group(); X.g.add(gA, gB);
  const A = twoPart(X, G, 22, 26, gA), B = twoPart(X, G, 22, 26, gB);
  X.tag(A.F.aIM, "Изомерийн 3D загвар (C — хар, H — цагаан, O — улаан)"); X.tag(B.F.aIM, "Изомерийн 3D загвар");
  const mir = new T.Group(); mir.position.set(-0.25, 0, 0); X.g.add(mir);
  const mgl = X.box(0.04, 2.8, 2.4, own(X, "#93c5fd", { op: 0.38, side: true, r: 0.05, m: 0.4 })); mgl.position.y = 2.0; mir.add(mgl); X.tag(mgl, "Толь — энантиомерүүд бие биеийнхээ толин тусгал");
  [-1.22, 1.22].forEach((z) => { const f = X.box(0.08, 4.85, 0.08, "#475569", { m: 0.5 }); f.position.z = z; mir.add(f); });
  const mtop = X.box(0.08, 0.08, 2.52, "#475569", { m: 0.5 }); mtop.position.y = 4.8; mir.add(mtop); mir.add(X.box(0.5, 0.06, 2.6, "#334155"));
  const ringG = new T.TorusGeometry(0.42, 0.03, 8, 32), ringM = own(X, "#a855f7", { e: "#a855f7", ei: 0.7 });
  const rA = new T.Mesh(ringG, ringM), rB = new T.Mesh(ringG, ringM); gA.add(rA); gB.add(rB); X.tag(rA, "Хиральт (асимметр) нүүрстөрөгч — 4 өөр орлуулагчтай");
  const lbA = X.label("", [0, 0, 0]), lbB = X.label("", [0, 0, 0]);
  // тавиур: олдсон изомерүүд
  const SX = [-4.6, -2.3, 0, 2.3, 4.6], SZ = -2.7, shelf = new T.Group(); X.g.add(shelf);
  shelf.add(X.box(11.4, 0.1, 0.9, "#cbd5e1", { r: 0.5 })); shelf.position.set(0, 0.9, SZ);
  SX.forEach((x) => { const p = X.cyl(0.05, 0.05, 0.9, "#94a3b8", { m: 0.6 }); p.position.set(x, -0.9, 0); shelf.add(p); });
  const smv = SX.map((x) => { const g = new T.Group(); g.position.set(x, 0.75, 0); shelf.add(g); return molView(X, G, 20, 22, g); });
  const sQ = SX.map((x) => { const t = X.text("?", { w: 0.45, size: 90, color: "#64748b", bg: "#f1f5f9" }); t.position.set(x, 0.7, 0.1); shelf.add(t); return t; });
  const sN = {}; for (const f of [4, 5, 6]) sN[f] = ISO[f].map((r, i) => { const t = X.text(r[4], { w: 1.3, size: 48, color: "#0f172a", bg: "#fef9c3" }); t.position.set(SX[i], 0.12, 0.47); shelf.add(t);
    t.visible = false; return t; });
  X.tag(shelf.children[0], "Олдсон изомерийн тавиур — «?» нь олоогүй изомер");
  const bp = bpDev(X, G, 4.25, 1.6);
  const pd = X.device({ w: 2.4, h: 0.9, d: 1.3, color: "#e2e8f0", screen: { w: 1.6, h: 0.42, y: 0.6, px: 360, bg: "#1e1b4b", fg: "#c4b5fd" }, label: "Поляриметр", labelY: 0.16 });
  X.add(pd.g, -4.55, 0, 1.6); const ptb = X.cyl(0.13, 0.13, 2.0, X.glass(), { seg: 16 }); ptb.rotation.z = Math.PI / 2; ptb.position.set(1.0, 1.1, 0); ptb.renderOrder = 2; pd.g.add(ptb);
  X.tag(pd.g, "Поляриметр (Na D 589 нм, хоолой l = 1 дм) — оптик идэвхийн эргүүлэлт α");
  const rk = X.rack(2, { gap: 0.7 }); X.add(rk.g, 0.3, 0, 1.75); X.tag(rk.g, "Химийн сорилын сорьцууд (зүүн — 1-р, баруун — 2-р бодис)");
  const tt = rk.slots.map(([sx, sy, sz]) => { const v = X.vessel("tube", { r: 0.14, h: 1.35, color: "#f8fafc", op: 0.3, level: 0.42 }); X.add(v.g, 0.3 + sx, sy, 1.75 + sz); return v; });
  const tbub = tt.map((v) => X.bubbles({ parent: v.g, r: 0.08, y0: 0.06, y1: () => v.y, size: 0.022, n: isLow() ? 8 : 14, speed: 0.6 }));

  const polScr = (a, b) => pd.scr.set([a, b]);
  /* ---- харагдац ---- */
  const place = (g, x, y, z) => g.position.set(x, y, z);
  const lbAt = (lb, g, m, k, dy) => { let mn = Infinity; for (const a of m.at) mn = Math.min(mn, a.p.y * k); lb.pos = [g.position.x, g.position.y + mn - dy, g.position.z]; };
  function show() {
    const part = P.part, st = part === "st"; shelf.visible = st; mir.visible = part === "op"; rk.g.visible = part === "fg"; tt.forEach((v) => (v.g.visible = part === "fg"));
    rA.visible = rB.visible = part === "op"; A.th = B.th = 0; gB.rotation.set(0, 0, 0);
    if (st) {
      const b = stBuild(), mt = molT(b.Lc, b.subs), k = Math.min(0.62, 5.4 / (molW(mt.m) + 1));
      let col = {}; if (hl) longest(mt.adj).forEach((i) => (col[i] = "#1d4ed8"));
      place(gA, -0.4, 3.7, -0.2); A.set(mt.m, null, { k, col }); gB.visible = false; lbAt(lbA, gA, mt.m, k, 0.85);
      const iu = b.ref ? ISO[b.ref.f][b.ref.i][0].replace(/ \(.*\)$/, "") : "";
      lbA.set(`${isoF(b.nC || b.Lc)} · ${b.uname}${b.err ? " — ⚠ " + b.err : iu && iu !== b.uname ? " → IUPAC: " + iu : ""}`); lbB.show(false); lbA.show(true);
      shelfUpd(); return;
    }
    const [m0, m1] = pairMols(pk()), info = part === "op" ? ISO_P.op : ISO_P[pk()], k = 0.6;
    place(gA, -2.6, 3.4, 0); place(gB, 2.1, 3.4, 0); gB.visible = true;
    A.set(m0, part === "ct" ? [1, 2] : null, { k, dbl: part === "ct" }); B.set(m1, null, { k });
    if (part === "op") { rA.position.copy(m0.at[1].p).multiplyScalar(k); rB.position.copy(m1.at[1].p).multiplyScalar(k); }
    lbAt(lbA, gA, m0, k, 0.5); lbAt(lbB, gB, m1, k, 0.5); lbA.set(`${info.m[0].n} · ${m0.f}`); lbB.set(`${info.m[1].n} · ${m1.f}`); lbA.show(true); lbB.show(true);
    paintTubes();
  }
  function shelfUpd() {
    const f = +P.f;
    SX.forEach((x, i) => {
      const r = ISO[f][i], have = !!r && found[f].includes(i);
      if (have) smv[i].set(molT(r[1], r[2]).m, { k: 0.26, rs: 0.5 }); else smv[i].clear();
      sQ[i].visible = !!r && !have;
    });
    for (const g of [4, 5, 6]) sN[g].forEach((t, i) => (t.visible = g === f && found[g].includes(i)));
  }
  function paintTubes() {
    const k = P.pr, on = !!tests[k];
    const C = { eto: [["#f8fafc", 0.3], ["#f8fafc", 0.3]], pro: [["#f8fafc", 0.3], on ? ["#e5e7eb", 0.92] : ["#f8fafc", 0.3]], bue: on ? [["#fdf2f8", 0.35], ["#fdf2f8", 0.35]] : [["#7e22ce", 0.85], ["#7e22ce",
      0.85]] }[k];
    tt.forEach((v, i) => v.setColor(C[i][0], C[i][1]));
  }
  function setChart() {
    const part = P.part; let list = [];
    if (part === "st") { const f = +P.f; list = ISO[f].map((r, i) => [r[4], bpm[`s${f}-${i}`], ["#2563eb", "#7c3aed", "#db2777", "#f59e0b", "#16a34a"][i]]).filter((x) => x[1] != null); }
    else { const info = part === "op" ? ISO_P.op : ISO_P[pk()]; list = info.m.map((x, i) => [x.n.replace(/-бут-2-ен|-бутан-2-ол/, ""), bpm[`${pk()}-${i}`], i ? "#db2777" : "#2563eb"]).filter((x) => x[1] != null); }
    X.chartCfg({ x: "Изомер", y: "T_буц, °C", type: "line", series: [{ n: "" }], lines: [] }); X.bars(list.length ? list : null);
  }
  const bump = (k) => (cn[k] = (cn[k] || 0) + 1);
  const meas = (key, ref) => +(ref + 0.3 * gauss(seed, key + bump(key))).toFixed(1);

  /* ---- үйлдэл ---- */
  function doReg() {
    if (P.part !== "st") return X.note("«Изомер бүртгэх» — «Бүтцийн изомер: угсрах» хэсэгт ажиллана", true);
    const b = stBuild(), f = +P.f;
    if (b.err) { X.row(["Бүтцийн", b.uname, "Бүртгэх", "✗ " + b.err, "—"]); return X.note(b.err, true); }
    const r = ISO[f][b.ref.i], base = r[0].replace(/ \(.*\)$/, "");
    if (found[f].includes(b.ref.i)) { dup++; X.row([isoF(f), b.uname, "Бүртгэх", `давхардал ✗ — энэ бол «${base}»`, `${found[f].length}/${ISO[f].length}`]);
      return X.note(`«${b.uname}» = аль хэдийн олсон «${base}» — молекулыг эргүүлж, гинжийг өөр төгсгөлөөс дугаарлахад ижил`, true); }
    found[f].push(b.ref.i); shelfUpd(); X.step(1);
    X.row([isoF(f), b.uname, "Бүртгэх", b.uname === base ? "шинэ изомер ✓" : `шинэ ✓ — IUPAC нэр: ${base}`, `${found[f].length}/${ISO[f].length}`]);
    X.note(found[f].length === ISO[f].length ? `${isoF(f)}-ийн бүх ${ISO[f].length} изомерийг оллоо!`
      : `${isoF(f)}: ${found[f].length}/${ISO[f].length} изомер олдлоо${b.uname !== base ? ` (IUPAC: ${base} — хамгийн урт гинж, бага дугаар)` : ""}`);
  }
  function doBp() {
    const part = P.part;
    if (part === "st") {
      const b = stBuild(); if (!b.ref) return X.note(b.err || "Энэ бүтцийн лавлах утга алга", true);
      const r = ISO[b.ref.f][b.ref.i], key = `s${b.ref.f}-${b.ref.i}`, v = meas(key, r[3]); bpm[key] = v; bp.start(v, r[3] < 15);
      X.row([isoF(b.ref.f), r[0], "T_буц", `${nf(v, 1)} °C`, `${nf(r[3], 1)} °C`]); X.step(2);
      if (+P.f !== b.ref.f) { X.setParam("f", String(b.ref.f)); show(); }
    } else {
      const k = pk(), info = part === "op" ? ISO_P.op : ISO_P[k];
      info.m.forEach((x, i) => { const key = `${k}-${i}`, v = meas(key, x.bp); bpm[key] = v; X.row([info.n, x.n, "T_буц", `${nf(v, 1)} °C`, `${nf(x.bp, 1)} °C · ${x.x}`]); if (i) bp.start(v, x.bp < 15); });
      X.step(part === "fg" ? 4 : 3);
      if (part === "op") X.note("Энантиомерүүдийн T_буц ижил — физик шинж (хайлах/буцлах T, нягт) ялгаагүй, зөвхөн туйлширсан гэрлийг эсрэг тийш эргүүлнэ");
    }
    setChart();
  }
  function doPol() {
    const part = P.part;
    if (part === "op") { pol.op = true; const a = +(-13.5 + 0.1 * gauss(seed, "pa" + bump("pa"))).toFixed(1), b = +(13.5 + 0.1 * gauss(seed, "pb" + cn.pa)).toFixed(1);
      X.row([ISO_P.op.n, "(R) / (S) / рацемат", "Поляриметр α (l = 1 дм)", `${nf(a, 1)}° / +${nf(b, 1)}° / 0.0°`, "−13.5° / +13.5° / 0°"]); X.step(3);
      X.note("(R) — зүүн тийш (−), (S) — баруун тийш (+) ижил хэмжээгээр; 50:50 холимог (рацемат) идэвхгүй"); polScr(`(R) ${nf(a, 1)}°`, `(S) +${nf(b, 1)}°`); }
    else { pol[pk()] = true; X.row([part === "st" ? "Бүтцийн" : part === "ct" ? ISO_P.ct.n : ISO_P[pk()].n, "Поляриметр", "α", "0.0°", "хиральт C алга — оптик идэвхгүй"]);
      X.note("α = 0: эдгээр молекулд 4 өөр орлуулагчтай C алга (эсвэл тэгш хэмийн хавтгайтай)"); polScr("α = 0.0°", "идэвхгүй"); }
  }
  function doRot() {
    const part = P.part;
    if (part === "st") { hl = !hl; show(); const b = stBuild(), mt = molT(b.Lc, b.subs), Lg = longest(mt.adj).length;
      if (hl) X.note(`Хамгийн урт гинж (хөх): ${Lg} C → эх нэр «${PAR[Lg] || "—"}»${Lg > b.Lc ? ` — таны үндсэн гинж (${b.Lc}) хамгийн урт биш!` : ""}`); return; }
    if (part === "ct") { tried.ct = true; anC = { t: 0 }; X.step(3); X.note("C=C-г эргүүлэхэд p орбиталын давхцал тасарна: ≈ 272 кЖ/моль — өрөөний T-д цис ↔ транс шилжихгүй"); return; }
    if (part === "op") { tried.op = true; anO = { t: 0 }; X.step(3); X.note("Толин тусгалыг ямар ч тэнхлэгээр эргүүлсэн ч давхцахгүй — хиральт молекул (гарын зүүн ба баруун шиг)"); return; }
    const k = P.pr; tests[k] = true; anT = { t: 0, k }; paintTubes(); X.step(4);
    const T3 = { eto: ["Na-тай урвал", "этанол: H₂ ялгарна ↑", "диметил эфир: урвалгүй", "–OH бүлэг (идэвхтэй H) зөвхөн спиртэд"],
      pro: ["Лукасын сорил (ZnCl₂/HCl)", "пропан-1-ол: булингаргүй", "пропан-2-ол: ~5 мин-д булингар", "2° спирт 1°-аас хурдан SN1"],
      bue: ["Халуун KMnO₄/H⁺", "бут-1-ен: өнгө арилж CO₂ ↑", "бут-2-ен: өнгө арилна, хийгүй (2 CH₃COOH)", "C=C-ийн байрлалаар задралын бүтээгдэхүүн өөр"] }[k];
    X.row([ISO_P[k].n, T3[0], "ажиглалт", `${T3[1]}; ${T3[2]}`, T3[3]]); X.note(`${T3[0]}: ${T3[1]}; ${T3[2]}`);
  }
  function summary() {
    const fa = (f) => found[f].length === ISO[f].length, sb = [4, 5, 6].map((f) => ISO[f].filter((_, i) => bpm[`s${f}-${i}`] != null).length);
    const c1 = fa(4), c2 = fa(5), c3 = fa(6), c4 = sb.some((n) => n >= 3), c5 = bpm["ct-0"] != null && !!tried.ct, c6 = !!tried.op && !!pol.op;
    const nfg = ["eto", "pro", "bue"].filter((k) => bpm[k + "-0"] != null).length, c7 = nfg >= 2;
    const sc = (c1 ? 10 : 0) + (c2 ? 15 : found[5].length * 4) + (c3 ? 20 : found[6].length * 3) + (c4 ? 10 : 0) + (c5 ? 15 : (bpm["ct-0"] != null ? 7 : 0) + (tried.ct ? 8 : 0)) +
      (c6 ? 15 : (tried.op ? 7 : 0) + (pol.op ? 8 : 0)) + (c7 ? 15 : nfg * 7);
    const f6 = ISO[6].map((r, i) => (bpm[`s6-${i}`] != null ? `${r[4]} ${nf(bpm[`s6-${i}`], 1)}` : null)).filter(Boolean).join(", ");
    X.result(`<b>Дүгнэлт — ${Math.min(100, sc)}/100</b><br>${ok(c1)} C₄H₁₀: ${found[4].length}/2 · ${ok(c2)} C₅H₁₂: ${found[5].length}/3 · ${ok(c3)} C₆H₁₄: ${found[6].length}/5 изомер (давхардал ${dup}) — ` +
      `изомерийн тоо C-ийн тоогоор хурдан өснө (C₇ — 9, C₁₀ — 75).<br>` +
      `${ok(c4)} Салаалалт ихсэх тусам молекул бөөрөнхий, гадаргуу багасч T_буц буурна${f6 ? ` (C₆: ${f6} °C; лавлах: гексан 68.7 → 2,2-ДМБ 49.7)` : ""}.<br>` +
      `${ok(c5)} Цис-транс: C=C эргэхгүй тул хоёр тусдаа бодис; цис туйлтай (0.33 D) T_буц ${bpm["ct-0"] != null ? nf(bpm["ct-0"], 1) : "—"}, транс ${bpm["ct-1"] != null ? nf(bpm["ct-1"], 1) : "—"} °C.<br>` +
      `${ok(c6)} Оптик: бутан-2-олын C2 хиральт; (R) ба (S) толин тусгал, давхцахгүй, T_буц ижил, [α]D ∓13.5°.<br>` +
      `${ok(c7)} Байрлал/функциональ бүлгийн изомер: ${nfg} хос — ижил томьёо, өөр шинж (этанол 78.4 ↔ диметил эфир −24 °C).`);
    X.step(5);
  }

  const g10 = gate(10);
  const ROTN = { st: "Хамгийн урт гинжийг тодруулах", ct: "C=C-г эргүүлэх оролдлого", op: "Толин тусгалыг давхцуулах", fg: "Химийн сорил" };
  return {
    title: "Изомерийн үзэгдэл: бүтцийн, цис-транс ба оптик изомер",
    goal: "C₄H₁₀, C₅H₁₂, C₆H₁₄-ийн <b>бүтцийн изомерийг</b> үндсэн гинж ба орлуулагчаар 3D-ээр угсарч, давхардлыг шалган <b>бүгдийг олж тоолох</b>, IUPAC нэр өгөх; " +
      "изомеруудын <b>буцлах температурыг</b> салаалалттай холбох; <b>цис-транс</b> (бут-2-ен) ба <b>оптик</b> (бутан-2-ол: хиральт C, толин тусгал, поляриметр) изомер, " +
      "<b>байрлалын</b> ба <b>функциональ бүлгийн</b> изомерийг физик шинж, химийн сорилоор ялгах.",
    kit: ["Молекулын загварын иж бүрдэл (C, H, O, саваа)", "Изомерийн тавиур", "Буцлах цэгийн багаж", "Поляриметр (589 нм, хоолой 1 дм)", "Толь (энантиомерийн загвар)",
      "Na, Лукасын урвалж (ZnCl₂/HCl), KMnO₄/H₂SO₄, сорьц"],
    theory: "<p><b>Изомер</b> — ижил молекулын томьёо, өөр бүтэц/орон зайн байрлалтай бодисууд. <b>Бүтцийн</b>: гинжний (пентан ↔ 2-метилбутан), байрлалын (пропан-1-ол ↔ пропан-2-ол), " +
      "функциональ бүлгийн (этанол ↔ диметил эфир). <b>Орон зайн</b>: цис-транс (C=C эргэхгүй — орлуулагч нэг талд/эсрэг талд) ба оптик (хиральт C — 4 өөр орлуулагч).</p>" +
      "<p><b>IUPAC нэр</b>: хамгийн урт гинж → эх нэр; орлуулагчид хамгийн бага дугаар; ижил орлуулагч ди-, три-. Нэг молекулыг өөр төгсгөлөөс дугаарласан эсвэл эргүүлсэн нь ШИНЭ изомер биш. " +
      "Алканы изомерийн тоо: C₄ 2, C₅ 3, C₆ 5, C₇ 9.</p>" +
      "<p><b>T_буц</b> (лавлах, °C): бутан −0.5, изобутан −11.7; пентан 36.1, изопентан 27.8, неопентан 9.5; гексан 68.7, 2-метилпентан 60.3, 3-метилпентан 63.3, 2,2-диметилбутан 49.7, " +
      "2,3-диметилбутан 58.0; цис-бут-2-ен 3.7, транс 0.9; бут-1-ен −6.3; этанол 78.4, диметил эфир −24.0; пропан-1-ол 97.2, пропан-2-ол 82.3; бутан-2-ол 99.5. " +
      "Энантиомерийн хувийн эргүүлэлт [α]D = ∓13.5° (R — зүүн, S — баруун).</p><p>Хэмжилтийн алдаа (±0.3 °C, ±0.1°) — сургалтын утга.</p>",
    safety: "Бутан, бутен, диметил эфир — шатамхай хий: татах шүүгээнд, галаас хол. Натри устай хүчтэй урвалд орж H₂ ялгаруулна — хутгаар жижиг хэсэг, хуурай савд. " +
      "Лукасын урвалж (концентрацитай HCl + ZnCl₂) идэмхий; KMnO₄ хүчтэй исэлдүүлэгч — хамгаалах шил, бээлий хэрэглэнэ.",
    steps: ["Бүтцийн: томьёо, үндсэн гинж, орлуулагчийг тохируулж угсар, «Изомер бүртгэх»", "C₄H₁₀, C₅H₁₂, C₆H₁₄-ийн бүх изомерийг давхардалгүй ол",
      "Изомеруудын T_буц-ийг хэмжиж салаалалттай холбо", "Цис-транс ба оптик хэсэгт C=C-г эргүүлэх, толин тусгалыг давхцуулах оролдлого хийж, поляриметрээр хэмж",
      "Байрлал/функциональ бүлгийн изомерийг T_буц ба химийн сорилоор ялга", "«Дүгнэлт»"],
    params: [
      { k: "part", n: "Хэсэг", opts: [["st", "Бүтцийн изомер: угсрах (C₄–C₆)"], ["ct", "Цис-транс: бут-2-ен"], ["op", "Оптик: бутан-2-ол"], ["fg", "Байрлал ба функциональ бүлэг"]], v: "st" },
      { k: "f", n: "Угсрах: томьёо", opts: [["4", "C₄H₁₀"], ["5", "C₅H₁₂"], ["6", "C₆H₁₄"]], v: "5" },
      { k: "Lc", n: "Угсрах: үндсэн гинж", u: "C", min: 2, max: 6, step: 1, v: 5 },
      { k: "p1", n: "Угсрах: 1-р орлуулагчийн байрлал", min: 0, max: 6, step: 1, v: 0, fmt: (v) => (v ? "C" + v : "—") },
      { k: "t1", n: "Угсрах: 1-р орлуулагч", opts: [["1", "–CH₃ метил"], ["2", "–C₂H₅ этил"]], v: "1" },
      { k: "p2", n: "Угсрах: 2-р орлуулагчийн байрлал", min: 0, max: 6, step: 1, v: 0, fmt: (v) => (v ? "C" + v : "—") },
      { k: "t2", n: "Угсрах: 2-р орлуулагч", opts: [["1", "–CH₃ метил"], ["2", "–C₂H₅ этил"]], v: "1" },
      { k: "pr", n: "Байрлал/функциональ: хос", opts: [["eto", "C₂H₆O: этанол ↔ диметил эфир"], ["pro", "C₃H₈O: пропан-1-ол ↔ пропан-2-ол"], ["bue", "C₄H₈: бут-1-ен ↔ бут-2-ен"]], v: "eto" },
    ],
    actions: [{ k: "reg", n: "Изомер бүртгэх", icon: "rec", pri: true }, { k: "bp", n: "Буцлах температур хэмжих", icon: "play" }, { k: "rot", n: ROTN.st, icon: "reset" },
      { k: "pol", n: "Поляриметрээр хэмжих", icon: "zap" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Изомер", y: "T_буц, °C", type: "line", series: [{ n: "" }] },
    cols: ["Хэсэг / томьёо", "Бодис / угсралт", "Үйлдэл", "Үр дүн", "Лавлах"],
    view: { pos: [-0.2, 6.9, 14.4], target: [-0.2, 2.3, -0.3] },
    reset() {
      seed = newSeed(); found = { 4: [], 5: [], 6: [] }; dup = 0; bpm = {}; cn = {}; tried = {}; pol = {}; tests = {}; hl = false; anC = anO = anT = null;
      X.clearRows(); X.result(null); show(); setChart(); X.act("rot", { n: ROTN[P.part] || ROTN.st }); polScr("α = --.-°", "Бэлэн");
    },
    onParam(k) {
      if (k === "part") { hl = false; X.act("rot", { n: ROTN[P.part] || ROTN.st }); X.step(0); }
      show(); if (k === "part" || k === "f" || k === "pr") setChart();
    },
    onAction(k) { if (k === "reg") doReg(); else if (k === "bp") doBp(); else if (k === "rot") doRot(); else if (k === "pol") doPol(); else if (k === "chk") summary(); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); bp.tick(dt, g10(dt));
      if (P.part === "st") gA.rotation.y += dt * 0.3; else gA.rotation.y = 0;
      if (anC) { anC.t += dt; const f = clamp(anC.t / 2.6, 0, 1); A.pose(Math.sin(Math.PI * f) * Math.PI / 2, 0, f >= 1); if (f >= 1) anC = null; }
      if (anO) { anO.t += dt; const f = clamp(anO.t / 3.2, 0, 1); gB.rotation.set(f > 0.6 ? Math.PI * smooth((f - 0.6) / 0.4) : 0, TAU * smooth(Math.min(1, f / 0.6)), 0); if (f >= 1) { anO = null;
        gB.rotation.set(0, 0, 0); } }
      if (anT) { anT.t += dt; const on = anT.t < 3; tbub[0].set(on && (anT.k === "eto" || anT.k === "bue") ? 0.8 : 0); tbub[1].set(0); if (!on) anT = null; }
    },
    read() {
      const part = P.part;
      if (part === "st") {
        const b = stBuild(), f = +P.f, r = b.ref ? ISO[b.ref.f][b.ref.i] : null, v = b.ref ? bpm[`s${b.ref.f}-${b.ref.i}`] : null;
        return [["Угсралт", b.uname], ["Томьёо", isoF(b.nC || b.Lc)], ["IUPAC нэр", b.err ? "⚠ " + b.err : r ? r[0] : "—"], [`Олдсон (${isoF(f)})`, `${found[f].length} / ${ISO[f].length}`],
          ["Давхардал", String(dup)], ["T_буц", v != null ? nf(v, 1) : "—", "°C"]];
      }
      const k = pk(), info = part === "op" ? ISO_P.op : ISO_P[k], b0 = bpm[k + "-0"], b1 = bpm[k + "-1"];
      const r = [["Хос", `${info.m[0].n} ↔ ${info.m[1].n}`], ["T_буц", `${b0 != null ? nf(b0, 1) : "—"} / ${b1 != null ? nf(b1, 1) : "—"}`, "°C"]];
      if (part === "ct") r.push(["Диполь момент", "0.33 / 0", "D"], ["C=C эргүүлэлт", tried.ct ? "хоригдсон (π тасрах ≈ 272 кЖ/моль)" : "—"]);
      if (part === "op") r.push(["Хиральт C", "C2: H, OH, CH₃, C₂H₅"], ["[α]D", pol.op ? "−13.5° / +13.5°" : "—"], ["Давхцуулах", tried.op ? "давхцахгүй — хиральт" : "—"]);
      if (part === "fg") r.push(["Ангилал", `${info.m[0].x} ↔ ${info.m[1].x}`], ["Химийн сорил", tests[k] ? "хийсэн ✓" : "—"]);
      return r;
    },
    busy: () => bp.busy() || !!(anC || anO || anT),
    snap: () => ({ sd: seed, fd: found, dp: dup, bm: bpm, cn, tr: tried, pl: pol, ts: tests, hl }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, seed); dup = int(s.dp, 0, 999, 0); hl = s.hl === true;
      const fd = s.fd && typeof s.fd === "object" ? s.fd : {};
      found = { 4: [], 5: [], 6: [] }; for (const f of [4, 5, 6]) found[f] = [...new Set(arr(fd[f], 5).map((v) => int(v, 0, ISO[f].length - 1, 0)))];
      bpm = objMap(s.bm, BKRE, numF(-50, 150)); cn = objMap(s.cn, /^(s[456]-[0-4]|ct-[01]|op-[01]|(eto|pro|bue)-[01]|pa)$/, numF(0, 999));
      tried = objMap(s.tr, /^(ct|op)$/, boolF); pol = objMap(s.pl, /^(st|ct|op|eto|pro|bue)$/, boolF); tests = objMap(s.ts, /^(eto|pro|bue)$/, boolF);
      anC = anO = anT = null; show(); setChart(); X.act("rot", { n: ROTN[P.part] || ROTN.st }); polScr(pol.op ? "(R) −13.5°" : "α = --.-°", pol.op ? "(S) +13.5°" : "Бэлэн");
    },
    dispose() {},
  };
};

/* ======================= alc — спиртийн функциональ бүлэг ======================= */
// T_буц °C (лавлах); sol — уусах чанар, г/100 г ус ≈ 20 °C (∞ — бүрэн холилдоно; лавлах хүснэгт); na — Na-тай урвалын харьцангуй хурд (сургалтын)
// бутан-2-ол: харилцан уусах чанарын хэмжилтээр усан фазад ≈ 19–20 масс.% (20 °C) ≈ 24 г/100 г ус; хуучин 12.5 гэсэн хүснэгтийн утга хэт бага
const ALC = {
  meoh: { n: "метанол", f: "CH₃OH", cl: "p", oh: 1, bp: 64.7, sol: Infinity, na: 1.0, sp: { a: ["C", "O"], b: [[0, 1]] } },
  etoh: { n: "этанол", f: "CH₃CH₂OH", cl: "p", oh: 1, bp: 78.4, sol: Infinity, na: 0.8, sp: { a: ["C", "C", "O"], b: [[0, 1], [1, 2]] } },
  pr1: { n: "пропан-1-ол", f: "CH₃CH₂CH₂OH", cl: "p", oh: 1, bp: 97.2, sol: Infinity, na: 0.65, sp: { a: ["C", "C", "C", "O"], b: [[0, 1], [1, 2], [2, 3]] } },
  pr2: { n: "пропан-2-ол", f: "(CH₃)₂CHOH", cl: "s", oh: 1, bp: 82.3, sol: Infinity, na: 0.45, sp: { a: ["C", "C", "C", "O"], b: [[0, 1], [1, 2], [1, 3]] } },
  bu1: { n: "бутан-1-ол", f: "CH₃(CH₂)₃OH", cl: "p", oh: 1, bp: 117.7, sol: 7.9, na: 0.55, sp: { a: ["C", "C", "C", "C", "O"], b: [[0, 1], [1, 2], [2, 3], [3, 4]] } },
  bu2: { n: "бутан-2-ол", f: "CH₃CH(OH)CH₂CH₃", cl: "s", oh: 1, bp: 99.5, sol: 24, na: 0.38, sp: { a: ["C", "C", "C", "C", "O"], b: [[0, 1], [1, 2], [2, 3], [1, 4]] } },
  tbu: { n: "2-метилпропан-2-ол", f: "(CH₃)₃COH", cl: "t", oh: 1, bp: 82.4, sol: Infinity, na: 0.18, sp: { a: ["C", "C", "C", "C", "O"], b: [[0, 1], [1, 2], [1, 3], [1, 4]] } },
  pen: { n: "пентан-1-ол", f: "CH₃(CH₂)₄OH", cl: "p", oh: 1, bp: 138.0, sol: 2.3, na: 0.5, sp: { a: ["C", "C", "C", "C", "C", "O"], b: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] } },
  hex: { n: "гексан-1-ол", f: "CH₃(CH₂)₅OH", cl: "p", oh: 1, bp: 157.0, sol: 0.6, na: 0.45, sp: { a: ["C", "C", "C", "C", "C", "C", "O"], b: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] } },
  gly: { n: "этан-1,2-диол (этиленгликоль)", f: "HOCH₂CH₂OH", cl: "poly", oh: 2, bp: 197.3, sol: Infinity, na: 0.5, sp: { a: ["C", "C", "O", "O"], b: [[0, 1], [0, 2], [1, 3]] } },
  glr: { n: "пропан-1,2,3-триол (глицерин)", f: "HOCH₂CH(OH)CH₂OH", cl: "poly", oh: 3, bp: 290, sol: Infinity, na: 0.3, sp: { a: ["C", "C", "C", "O", "O", "O"], b: [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5]] } },
};
const ALK = Object.keys(ALC), ALX = ["etoh", "pr1", "pr2", "bu1", "bu2", "tbu", "gly", "glr"];
const ACL = { p: "анхдагч (1°)", s: "хоёрдогч (2°)", t: "гуравдагч (3°)", poly: "олон атомт" };
const ALKREF = [[16.04, -161.5], [30.07, -88.6], [44.1, -42.1], [58.12, -0.5], [72.15, 36.1], [86.18, 68.7], [100.2, 98.4], [114.2, 125.7]];

M.alc = (X) => {
  const P = X.p, G = geoKit(), SK = /^(meoh|etoh|pr1|pr2|bu1|bu2|tbu|pen|hex|gly|glr|X)$/, OXO = "#ea580c", OXG = "#15803d";
  let seed = newSeed(), xs = "etoh", res = {}, last = {}, idOk = null, idN = 0, an = {};
  const isX = () => P.smp === "X", kOf = () => (isX() ? "X" : P.smp), tru = (k) => ALC[k === "X" ? xs : k] || ALC.etoh;
  const pickX = () => ALX[Math.floor(uni(seed, "alcX") * ALX.length)];
  const lbl = (k) => (k === "X" ? "X (үл мэдэгдэх)" : ALC[k].n);
  const mols = {}; const molOf = (k) => mols[k] || (mols[k] = molBuild(ALC[k].sp));
  const R = (k) => res[k] || (res[k] = {});

  /* ---- 3D ---- */
  const MX = -4.4, MY = 3.7, MZ = -2.0;
  X.tag(X.add(X.cyl(0.8, 0.9, 0.16, "#1f2937", { r: 0.4, seg: 40 }), MX, 0, MZ), "Загварын эргэдэг тавцан");
  const rod = X.add(X.cyl(0.035, 0.035, MY - 0.3, X.glass(), { seg: 8 }), MX, 0.16, MZ); rod.renderOrder = 2;
  const molG = new T.Group(); molG.position.set(MX, MY, MZ); X.g.add(molG);
  const mv = molView(X, G, 16, 18, molG); X.tag(mv.aIM, "Спиртийн загвар: –OH бүлгийн O — улаан");
  const qX = X.text("X ?", { w: 1.3, size: 96, color: "#6d28d9", bg: "#f5f3ff" }); qX.position.set(MX, MY, MZ + 0.3); X.g.add(qX);
  const lbM = X.label("", [MX, MY + 1.25, MZ]);
  [["K₂Cr₂O₇ + H₂SO₄", "#c2410c", "Калийн дихромат (хүчиллэг) — исэлдүүлэгч, улбар шар"], ["ZnCl₂ + HCl", "#94a3b8", "Лукасын урвалж — ZnCl₂-ийн концентрацитай HCl дахь уусмал"],
    ["Na (керосинд)", "#64748b", "Металл натри керосин дотор"], ["H₂O", "#38bdf8", "Нэрмэл ус"]].forEach(([n, c, t], i) => {
    const b = X.bottle({ label: n, color: c, h: 1.0, r: 0.3 }); X.add(b, -1.9 + i * 1.0, 0, -2.3); X.tag(b, t); });
  const RX = -0.6, RZ = 1.35, rk = X.rack(3, { gap: 0.66 }); X.add(rk.g, RX, 0, RZ); X.tag(rk.g, "Сорьцууд: 1 — дихромат, 2 — Лукас, 3 — уусах чанар (1 мл спирт + 3 мл ус)");
  const tb = rk.slots.map(([sx, sy, sz], i) => { const v = X.vessel("tube", { r: 0.14, h: 1.4, color: ["#ea580c", "#f1f5f9", "#e0f2fe"][i], op: [0.8, 0.3, 0.35][i], level: 0.42 }); X.add(v.g, RX + sx, sy, RZ + sz);
    return v; });
  const layM = own(X, "#fde68a", { op: 0.75 }), lay = new T.Mesh(G.cylB, layM); X.g.add(lay); lay.visible = false; X.tag(lay, "Уусаагүй спиртийн давхарга (нягт ≈ 0.81 г/мл — усны дээр)");
  const hp = X.hotplate(); hp.g.scale.setScalar(0.55); X.add(hp.g, 1.55, 0, 1.3); X.tag(hp.g, "Усан халаагуур 60 °C — дихроматын сорилд");
  const bath = X.vessel("beaker", { r: 0.45, h: 0.8, color: "#bae6fd", op: 0.35, level: 0.6 }); X.add(bath.g, 1.55, 0.38, 1.3);
  const sw = panel(X, 1.3, 0.55, { y: 1.1, px: 300, bg: "#111827", fg: "#fde68a" }); X.add(sw.g, -2.75, 0, 1.0, 0.15); X.tag(sw.scr.mesh, "Секундомер — Лукасын сорилын булингартах хугацаа");
  // натри + хийн шприц
  const FX = 2.9, SX0 = 3.65, SY = 1.75, SZ = -0.2;
  const fl = X.vessel("flask", { r: 0.5, h: 1.15, color: "#f8fafc", op: 0.3, level: 0.28 }); X.add(fl.g, FX, 0, SZ); X.tag(fl.g, "Конус колба: 1.00 ммоль спирт + илүүдэл Na");
  const naP = X.box(0.14, 0.08, 0.14, "#9ca3af", { m: 0.6 }); naP.position.set(0.05, 0.06, 0.05); fl.g.add(naP); naP.visible = false;
  const fbub = X.bubbles({ parent: fl.g, r: 0.25, y0: 0.08, y1: () => fl.y, size: 0.025, n: isLow() ? 10 : 22, speed: 0.7 });
  X.g.add(X.tube([[FX, 1.2, SZ], [FX, SY, SZ], [SX0, SY, SZ]], 0.03, X.glass()));
  const brl = X.cyl(0.17, 0.17, 2.3, X.glass(), { seg: 20 }); brl.rotation.z = -Math.PI / 2; brl.renderOrder = 2; X.add(brl, SX0, SY, SZ); X.tag(brl, "Хийн шприц 0…50 мл — ялгарсан H₂-ийн эзлэхүүн");
  [SX0 + 0.3, SX0 + 2.0].forEach((x) => X.add(X.box(0.08, SY - 0.17, 0.08, "#475569", { m: 0.5 }), x, 0, SZ));
  const plg = new T.Group(); X.g.add(plg); const pd = X.cyl(0.155, 0.155, 0.08, "#1f2937"); pd.rotation.z = Math.PI / 2; plg.add(pd);
  const prd = X.box(2.3, 0.05, 0.05, "#e5e7eb"); prd.position.set(1.15, -0.025, 0); plg.add(prd);
  ["0", "25", "50 мл"].forEach((s, i) => { const t = X.text(s, { w: s.length > 3 ? 0.5 : 0.28, size: 44, color: "#0f172a", bg: "#f8fafc" }); t.position.set(SX0 + 0.05 + i * 1.1, SY + 0.32, SZ + 0.05); X.g.add(t); });
  const plX = (v) => SX0 + 0.06 + (clamp(v, 0, 50) / 50) * 2.2;
  const bp = bpDev(X, G, -5.2, 1.5);

  /* ---- харагдац ---- */
  function showMol() {
    if (isX()) { mv.clear(); qX.visible = true; lbM.set("Үл мэдэгдэх спирт X"); return; }
    const k = P.smp, m = molOf(k), col = {}; m.at.forEach((a, i) => { if (a.e === "O") col[i] = "#f43f5e"; });
    qX.visible = false; mv.set(m, { k: Math.min(0.55, 3.6 / (molW(m) + 1)), col }); lbM.set(`${ALC[k].f} — ${ALC[k].n} · ${ACL[ALC[k].cl]}`);
  }
  function paint() {
    const o = last.ox && res[last.ox] && res[last.ox].ox; tb[0].setColor(o == null ? OXO : o ? OXG : OXO, 0.8);
    const l = last.luc && res[last.luc] && res[last.luc].luc; tb[1].setColor(l != null && l >= 0 ? "#e7e5e4" : "#f1f5f9", l != null && l >= 0 ? 0.92 : 0.3);
    const s = last.sol && res[last.sol] && res[last.sol].sol; layer(s != null ? s : null, 1);
    const v = last.na && res[last.na] ? res[last.na].na : 0; plg.position.set(plX(v), SY, SZ);
  }
  function layer(s, f) {
    if (s == null) { tb[2].setLevel(0.42); lay.visible = false; return; }
    tb[2].setLevel(s > 0 ? 0.42 : 0.56); lay.visible = s > 0;
    if (s > 0) { const gp = tb[2].g.position; lay.position.set(gp.x, gp.y + tb[2].y, gp.z); lay.scale.set(0.12, Math.max(0.01, (s / 1.0) * 0.32 * f), 0.12); layM.opacity = 0.75 * f; }
  }
  function setChart() {
    X.chartCfg({ x: "M, г/моль", y: "T_буц, °C", type: "both", series: [{ n: "спирт", c: "#e11d48" }, { n: "олон атомт", c: "#7c3aed" }, { n: "алкан (лавлах)", c: "#94a3b8" }, { n: "X", c: "#0f172a" }],
      xr: [10, 120], yr: [-180, 300], lines: [] });
    const al = [], po = [];
    for (const k of ALK) { const r = res[k]; if (r && r.bp != null) (ALC[k].cl === "poly" ? po : al).push([+molOf(k).M.toFixed(2), r.bp]); }
    X.plotSet(0, al.sort((a, b) => a[0] - b[0])); X.plotSet(1, po.sort((a, b) => a[0] - b[0])); X.plotSet(2, ALKREF);
    X.plotSet(3, res.X && res.X.bp != null ? [[15, res.X.bp], [118, res.X.bp]] : []);
  }
  function idle() { const r = res[kOf()]; bp.idle(r && r.bp != null ? `${nf(r.bp, 1)} °C` : "--.- °C", r && r.bp != null ? "T_буц (сүүлийн)" : "Бэлэн"); }
  let swS = ""; const swSet = (a, b) => { const s = a + "|" + b; if (s !== swS) { swS = s; sw.scr.set([a, b]); } };
  const row = (k, test, obs, concl) => X.row([lbl(k), k === "X" ? "?" : ALC[k].f, test, obs, k === "X" ? "—" : concl]);

  /* ---- сорилууд ---- */
  function doOx() {
    const k = kOf(), a = tru(k), g = a.cl !== "t"; R(k).ox = g; last.ox = k; an.ox = { t: 0, g }; paint(); tb[0].setColor(OXO, 0.8);
    row(k, "K₂Cr₂O₇/H⁺, 60 °C", g ? "улбар шар → ногоон (Cr³⁺)" : "улбар шар хэвээр",
      a.cl === "p" ? "1°: альдегид → карбон хүчил" : a.cl === "s" ? "2°: кетон" : a.cl === "poly" ? "исэлдэнэ (олон бүтээгдэхүүн)" : "3°: исэлдэхгүй");
    X.step(1); X.note(g ? "Дихромат ногоорлоо: Cr₂O₇²⁻ → Cr³⁺ — спирт исэлдэв (C-OH дээр H бий)" : "Өнгө хэвээр — C-OH дээр H алга (гуравдагч спирт) исэлдэхгүй");
  }
  function doLuc() {
    const k = kOf(), a = tru(k), kk = k === "X" ? xs : k, u = uni(seed, "luc" + k);
    const t = kk === "hex" ? -2 : a.cl === "t" ? +(0.4 + 0.5 * u).toFixed(1) : a.cl === "s" ? +(3 + 3 * u).toFixed(1) : -1;
    R(k).luc = t; last.luc = k; an.luc = { t: 0, end: t }; paint(); tb[1].setColor("#f1f5f9", 0.3);
    row(k, "Лукас ZnCl₂/HCl, 20 °C", t === -2 ? "2 давхарга — урвалжид уусахгүй" : t < 0 ? "10 мин-д булингаргүй" : `${nf(t, 1)} мин-д булингартав (R–Cl)`,
      t === -2 ? "сорил найдваргүй (C₆)" : a.cl === "t" ? "3°: шууд" : a.cl === "s" ? "2°: 3–5 мин" : "1°: өрөөний T-д урвалгүй");
    X.step(1);
  }
  function doNa() {
    const k = kOf(), a = tru(k), c = (R(k).nac || 0) + 1, v = +((a.oh * VM) / 2 + 0.15 * gauss(seed, "na" + k + c)).toFixed(1);
    R(k).na = v; R(k).nac = c; last.na = k; an.na = { t: 0, v, rate: a.na, dur: 1.2 + 1.6 / a.na };
    row(k, "Na, 1.00 ммоль, 20 °C", `H₂ ${nf(v, 1)} мл → n(H₂) = ${nf(v / VM, 3)} ммоль → OH = ${nf((2 * v) / VM, 2)}`, `${a.oh} OH: 2R(OH)ₙ + 2n Na → 2R(ONa)ₙ + n H₂`);
    X.step(2); X.note(`H₂ ${nf(v, 1)} мл ялгарлаа (20 °C, Vm = 24.06 л/моль): 1 молекулд ${nf((2 * v) / VM, 1)} OH бүлэг`);
  }
  function doSol() {
    const k = kOf(), a = tru(k), und = Math.max(0, 0.81 - (a.sol * 3) / 100), s = +(und / 0.81).toFixed(2);
    R(k).sol = s; last.sol = k; an.sol = { t: 0 }; paint();
    row(k, "1 мл спирт + 3 мл ус", s > 0 ? `2 давхарга: ${s < 0.2 ? "нимгэн " : ""}дээд ≈ ${nf(s, 2)} мл${s < 0.2 ? " (ханалтад ойр)" : ""}` : "бүрэн холилдоно (1 давхарга)",
      a.sol === Infinity ? "∞ — H-холбоо, гидрофоб хэсэг бага" : a.sol >= 15 ? `${a.sol} г/100 г ус — салаалсан авсаархан гинж, бутан-1-олоос их уусна` : `${a.sol} г/100 г ус — гидрофоб гинж урт`);
    X.step(3);
  }
  function doBp() {
    const k = kOf(), a = tru(k), c = (R(k).bpc || 0) + 1, v = +(a.bp + 0.35 * gauss(seed, "bp" + k + c)).toFixed(1);
    R(k).bp = v; R(k).bpc = c; bp.start(v, false, "#fef9c3"); idle();
    const kk = k === "X" ? xs : k, M2 = molOf(kk).M, alk = ALKREF.reduce((b, p) => (Math.abs(p[0] - M2) < Math.abs(b[0] - M2) ? p : b));
    row(k, "T_буц", `${nf(v, 1)} °C${kk === "glr" ? " (задарч эхэлнэ)" : ""}`, `${nf(a.bp, 1)} °C; ойролцоо M-тэй алкан ${nf(alk[1], 1)} °C → ΔT ≈ ${nf(a.bp - alk[1], 0)} °C (H-холбоо)`);
    X.step(3); setChart();
  }
  function doId() {
    if (!isX()) return X.note("«Дээж»-ийг «Үл мэдэгдэх спирт X» болгоод таамгаа сонгоно уу", true);
    const n = ["ox", "luc", "na", "sol", "bp"].filter((t) => res.X && res.X[t] != null).length;
    if (!n) return X.note("Эхлээд X дээр сорил хий", true);
    idN++; const good = P.ans === ALC[xs].cl; if (good) idOk = true; else if (idOk !== true) idOk = false;
    X.row(["X", "?", `Таамаг №${idN}`, ACL[P.ans], good ? `✓ зөв — ${ALC[xs].n}` : "✗ буруу"]); X.step(4);
    X.note(good ? `✓ Зөв! X = ${ALC[xs].n} (${ACL[ALC[xs].cl]})` : "✗ Буруу — дихромат, Лукас, Na-ийн H₂ эзлэхүүнийг дахин харьцуул", !good);
  }
  function summary() {
    const kn = ALK.filter((k) => res[k]), has = (t, f) => kn.some((k) => res[k][t] != null && f(ALC[k]));
    const c1 = has("ox", (a) => a.cl === "p" || a.cl === "s") && has("ox", (a) => a.cl === "t");
    const lc = ["p", "s", "t"].filter((c) => has("luc", (a) => a.cl === c)).length, c2 = lc === 3;
    const c3 = has("na", (a) => a.oh === 1) && has("na", (a) => a.oh > 1);
    const sn = kn.filter((k) => res[k].sol != null), c4 = sn.length >= 3 && sn.some((k) => res[k].sol > 0);
    const bn = kn.filter((k) => res[k].bp != null).length, c5 = bn >= 4;
    const nx = ["ox", "luc", "na", "sol", "bp"].filter((t) => res.X && res.X[t] != null).length, c6 = idOk === true;
    const sc = (c1 ? 15 : 0) + lc * 7 - (c2 ? 1 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 15 : bn * 3) + (c6 ? (nx >= 2 ? 25 : 15) : 0);
    const pol = kn.filter((k) => ALC[k].oh > 1 && res[k].na != null).map((k) => `${ALC[k].n.split(" ")[0]} ${nf((2 * res[k].na) / VM, 1)} OH`).join(", ");
    X.result(`<b>Дүгнэлт — ${clamp(sc, 0, 100)}/100</b><br>${ok(c1)} Дихромат: 1°, 2° (C–OH дээр H бий) исэлдэж ногоорно; 3° — өнгө хэвээр.<br>` +
      `${ok(c2)} Лукас (${lc}/3 анги): 3° — шууд, 2° — 3–5 мин, 1° — урвалгүй (карбокатионы тогтвортой байдал 3° &gt; 2° &gt; 1°).<br>` +
      `${ok(c3)} Na: 1.00 ммоль спиртээс H₂ = n(OH)/2 · 24.06 мл${pol ? ` — ${pol}` : ""}; урвалын хурд 1° &gt; 2° &gt; 3°.<br>` +
      `${ok(c4)} Уусах чанар: C₁–C₃ ба олон атомт спирт холилдоно; гинж уртсахад (бутанол 7.9, гексанол 0.6 г/100 г) гидрофоб хэсэг давамгайлна.<br>` +
      `${ok(c5)} T_буц: ${bn} спирт — ижил M-тэй алканаас 100–150 °C өндөр (–OH⋯O устөрөгчийн холбоо); олон OH → бүр өндөр (гликоль 197, глицерин 290).<br>` +
      `${ok(c6)} X: ${idOk === true ? `зөв — ${esc(ALC[xs].n)}, ${ACL[ALC[xs].cl]} (${nx} сорил)` : idN ? `${idN} оролдлого, тодорхойлогдоогүй` : "таагаагүй"}.`);
    X.step(5);
  }

  const g10 = gate(10);
  return {
    title: "Спиртийн функциональ бүлэг: 1°, 2°, 3°, олон атомт спирт",
    goal: "Гидроксил бүлгийн байрлалаар <b>анхдагч, хоёрдогч, гуравдагч</b> ба <b>олон атомт</b> спиртийг ялгах: <b>дихроматаар исэлдүүлэх</b>, <b>Лукасын сорил</b> (булингартах хугацаа), " +
      "<b>натритай урвалаар</b> H₂-ийн эзлэхүүнээс OH бүлгийн тоог тогтоох; <b>уусах чанар</b> ба <b>буцлах температурыг</b> ижил M-тэй алкантай харьцуулж устөрөгчийн холбооны нөлөөг хэмжих; " +
      "үл мэдэгдэх X спиртийн ангийг тогтоох.",
    kit: ["Спиртийн дээж: метанол, этанол, пропан-1-ол, пропан-2-ол, бутан-1-ол, бутан-2-ол, 2-метилпропан-2-ол, пентан-1-ол, гексан-1-ол, этиленгликоль, глицерин",
      "K₂Cr₂O₇ (0.1 М) + H₂SO₄, усан халаагуур 60 °C", "Лукасын урвалж (ZnCl₂ + конц. HCl), секундомер", "Металл Na (керосинд), конус колба, хийн шприц 50 мл",
      "Сорьц, тавиур, нэрмэл ус", "Буцлах цэгийн багаж", "Молекулын загвар"],
    theory: "<p><b>Ангилал</b>: OH-тэй C нь 1 (анхдагч, 1°), 2 (хоёрдогч, 2°), 3 (гуравдагч, 3°) C-тэй холбогдсон; олон атомт — 2+ OH (этиленгликоль, глицерин).</p>" +
      "<p><b>Исэлдэлт</b> (K₂Cr₂O₇/H⁺, улбар шар → ногоон Cr³⁺): 1° → альдегид → карбон хүчил; 2° → кетон; 3° — C-OH дээр H алга тул исэлдэхгүй. " +
      "<b>Лукас</b> (ZnCl₂/HCl): R–OH + HCl → R–Cl (усанд уусдаггүй — булингар); карбокатион 3° &gt; 2° &gt; 1° тогтвортой тул 3° шууд, 2° 3–5 мин, 1° өрөөний T-д урвалгүй (≤ C₆ спиртэд).</p>" +
      "<p><b>Натри</b>: 2R–OH + 2Na → 2R–ONa + H₂↑. 1.00 ммоль спиртээс V(H₂) = n(OH)/2 · 24.06 мл (20 °C) → OH бүлгийн тоо.</p>" +
      "<p><b>Устөрөгчийн холбоо</b> O–H⋯O (≈ 20 кЖ/моль) молекулуудыг холбодог тул спиртийн T_буц ижил M-тэй алканаас хамаагүй өндөр: метанол 64.7 ↔ этан −88.6, этанол 78.4 ↔ пропан −42.1 °C. " +
      "Салаалалт T_буц-ийг бууруулна (бутан-1-ол 117.7, бутан-2-ол 99.5, 2-метилпропан-2-ол 82.4). " +
      "Уусах чанар: C₁–C₃ ∞; бутан-1-ол 7.9, пентан-1-ол 2.3, гексан-1-ол 0.6 г/100 г ус; салаалалт нэмэгдүүлнэ — бутан-2-ол ≈ 24, 2-метилпропан-2-ол ∞.</p>" +
      "<p>Лукасын хугацаа, Na-ийн урвалын хурд, хэмжилтийн алдаа — сургалтын утга.</p>",
    safety: "Метанол хортой (харалган болгоно) — амьсгалах, хүрэхээс сэргийл. Спирт шатамхай — задгай галгүй халаагуур. <b>Натри</b> устай тэсрэлттэй урвалд орно: керосинээс хямсаагаар, " +
      "жижиг хэсэг, усгүй сав; үлдэгдлийг спиртээр аажим устгана. K₂Cr₂O₇ (Cr(VI)) — хорт, хорт хавдар үүсгэгч: бээлий, хог хаягдлыг тусгай саванд. " +
      "Лукасын урвалж — конц. HCl: татах шүүгээ, хамгаалах шил.",
    steps: ["Спиртээ сонгож 3D загвараас OH-тэй C-ийн ангийг тодорхойл", "Дихромат ба Лукасын сорилыг 1°, 2°, 3° спирт дээр хий", "Натритай урвалаар нэг ба олон атомт спиртийн H₂-ийн эзлэхүүнийг хэмж",
      "Уусах чанар ба T_буц-ийг хэмжиж ижил M-тэй алкантай харьцуул", "Үл мэдэгдэх X-ийг сорьж ангийг нь сонгоод «X-ийн ангийг шалгах»", "«Дүгнэлт»"],
    params: [
      { k: "smp", n: "Дээж", opts: ALK.map((k) => [k, `${ALC[k].n} — ${ALC[k].f}`]).concat([["X", "Үл мэдэгдэх спирт X"]]), v: "etoh" },
      { k: "ans", n: "X-ийн анги (таамаг)", opts: Object.entries(ACL), v: "p" },
    ],
    actions: [{ k: "ox", n: "Дихроматаар исэлдүүлэх", icon: "drop" }, { k: "luc", n: "Лукасын сорил", icon: "drop" }, { k: "na", n: "Натритай урвал (H₂)", icon: "zap" },
      { k: "sol", n: "Усанд уусгах", icon: "drop" }, { k: "bp", n: "Буцлах температур", icon: "play", pri: true }, { k: "id", n: "X-ийн ангийг шалгах", icon: "check" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "M, г/моль", y: "T_буц, °C", type: "both", series: [{ n: "спирт" }, { n: "олон атомт" }, { n: "алкан (лавлах)" }, { n: "X" }], xr: [10, 120] },
    cols: ["Дээж", "Томьёо", "Сорил", "Ажиглалт / хэмжилт", "Дүгнэлт"],
    view: { pos: [-0.3, 7.0, 14.4], target: [-0.3, 2.2, -0.2] },
    reset() { seed = newSeed(); xs = pickX(); res = {}; last = {}; idOk = null; idN = 0; an = {}; X.clearRows(); X.result(null); showMol(); paint(); setChart(); idle(); swSet("00:00", "Лукас"); },
    onParam(k) { if (k === "smp") { showMol(); idle(); X.step(0); } },
    onAction(k) {
      if (k === "ox") doOx(); else if (k === "luc") doLuc(); else if (k === "na") doNa(); else if (k === "sol") doSol(); else if (k === "bp") doBp(); else if (k === "id") doId(); else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const draw = g10(dt); molG.rotation.y += dt * 0.35; bp.tick(dt, draw);
      if (an.ox) { const a = an.ox; a.t += dt; const f = smooth(a.t / 2); hp.set(a.t < 2.2 ? 0.7 : 0); if (a.g) tb[0].setColor(mix(OXO, OXG, f), 0.8); if (a.t > 2.3) { an.ox = null; hp.set(0); } }
      if (an.luc) {
        const a = an.luc; a.t += dt; const m = Math.min(10, a.t * 4), hit = a.end >= 0 && m >= a.end;
        if (hit) tb[1].setColor("#e7e5e4", 0.92);
        if (draw) swSet(`${String(Math.floor(m)).padStart(2, "0")}:${String(Math.floor((m % 1) * 60)).padStart(2, "0")}`, hit ? "БУЛИНГАР ✓" : a.end === -2 ? "2 давхарга" : "ажиглаж байна");
        if (hit || m >= 10) an.luc = null;
      }
      if (an.na) {
        const a = an.na; a.t += dt; const f = clamp(a.t / a.dur, 0, 1); naP.visible = f < 1; fbub.set(f < 1 ? 0.3 + 0.7 * a.rate : 0); plg.position.set(plX(a.v * smooth(f)), SY, SZ);
        if (a.t > a.dur + 0.2) { an.na = null; fbub.set(0); naP.visible = false; }
      }
      if (an.sol) { an.sol.t += dt; const s = res[last.sol] && res[last.sol].sol; layer(s, smooth(an.sol.t / 1.5)); if (an.sol.t > 1.6) an.sol = null; }
    },
    read() {
      const k = kOf(), a = isX() ? null : ALC[k], r = res[k] || {};
      return [["Дээж", isX() ? "X (үл мэдэгдэх)" : `${a.n} — ${ACL[a.cl]}`], ["M", isX() ? "—" : nf(molOf(k).M, 2), "г/моль"],
        ["Дихромат", r.ox == null ? "—" : r.ox ? "ногоон ✓ исэлдэв" : "улбар шар — исэлдээгүй"], ["Лукас", r.luc == null ? "—" : r.luc === -2 ? "2 давхарга" : r.luc < 0 ? "булингаргүй" : `${nf(r.luc, 1)} мин`],
        ["H₂ (1.00 ммоль)", r.na == null ? "—" : nf(r.na, 1), r.na == null ? "" : "мл"], ["Ус + спирт", r.sol == null ? "—" : r.sol > 0 ? `2 давхарга (${nf(r.sol, 2)} мл)` : "холилдоно"],
        ["T_буц", r.bp == null ? "—" : nf(r.bp, 1), "°C"]].concat(isX() ? [["Таамаг", `${ACL[P.ans]} — ${idOk === true ? "✓ зөв" : idOk === false ? `✗ (${idN})` : "шалгаагүй"}`]] : []);
    },
    busy: () => bp.busy() || !!(an.ox || an.luc || an.na || an.sol),
    snap: () => ({ sd: seed, r: res, l: last, id: idOk, idn: idN }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, seed); xs = pickX();
      res = objMap(s.r, SK, (v) => {
        if (!v || typeof v !== "object") return null; const o = {};
        if (typeof v.ox === "boolean") o.ox = v.ox;
        for (const [k, a, b] of [["luc", -2, 60], ["na", 0, 99], ["nac", 0, 999], ["sol", 0, 1], ["bp", -50, 400], ["bpc", 0, 999]]) if (v[k] != null && Number.isFinite(+v[k])) o[k] = clamp(+v[k], a, b);
        return o;
      });
      last = objMap(s.l, /^(ox|luc|na|sol)$/, (v) => (SK.test(String(v)) ? String(v) : null));
      idOk = s.id === true ? true : s.id === false ? false : null; idN = int(s.idn, 0, 99, 0); an = {};
      showMol(); paint(); setChart(); idle();
    },
    dispose() {},
  };
};

/* ======================= acid — карбон хүчлийн бүтэц ======================= */
const ringFix = (cx, i0) => { const o = {}; for (let k = 0; k < 6; k++) o[i0 + k] = [cx + 1.39 * Math.cos((k * Math.PI) / 3), 1.39 * Math.sin((k * Math.PI) / 3), 0]; return o; };
const ringB = (i0) => Array.from({ length: 6 }, (_, k) => [i0 + k, i0 + ((k + 1) % 6), 1.5]);
// R–COOH: 0 — карбоксил C, 1 — O (=O), 2 — O (–OH); анион: хоёр C–O ижил (эрэмбэ 1.5, 126 пм)
function acidSpec(nC, ion) {
  const a = ["C", "O", "O"], b = ion ? [[0, 1, 1.5, 1.26], [0, 2, 1.5, 1.26]] : [[0, 1, 2, 1.21], [0, 2, 1, 1.34]];
  for (let i = 1; i < nC; i++) { a.push("C"); b.push([i === 1 ? 0 : a.length - 2, a.length - 1, 1]); }
  return { a, b, h: ion ? { 1: 0, 2: 0 } : {}, phi: ion ? {} : { 2: [0] } };
}
// pKa (25 °C, усанд), sol — г/100 г ус (∞ — холилдоно; пентаны, гексаны хүчлийнх ойролцоо), Kd — бензол дахь димержих тогтмол, кг/моль (сургалтын)
const ACD = {
  form: { sh: "C₁", n: "метаны (шоргоолжны) хүчил", f: "HCOOH", nC: 1, pKa: 3.75, sol: Infinity, kind: "ac", Kd: 400, sp: (i) => acidSpec(1, i), lm: [120, 134] },
  acet: { sh: "C₂", n: "этаны (цууны) хүчил", f: "CH₃COOH", nC: 2, pKa: 4.76, sol: Infinity, kind: "ac", Kd: 900, sp: (i) => acidSpec(2, i), lm: [121, 134] },
  prop: { sh: "C₃", n: "пропаны хүчил", f: "CH₃CH₂COOH", nC: 3, pKa: 4.87, sol: Infinity, kind: "ac", Kd: 900, sp: (i) => acidSpec(3, i), lm: [121, 134] },
  buta: { sh: "C₄", n: "бутаны хүчил", f: "CH₃(CH₂)₂COOH", nC: 4, pKa: 4.82, sol: Infinity, kind: "ac", Kd: 900, sp: (i) => acidSpec(4, i), lm: [121, 134] },
  pent: { sh: "C₅", n: "пентаны хүчил", f: "CH₃(CH₂)₃COOH", nC: 5, pKa: 4.84, sol: 4.97, kind: "ac", Kd: 900, sp: (i) => acidSpec(5, i), lm: [121, 134] },
  hexa: { sh: "C₆", n: "гексаны хүчил", f: "CH₃(CH₂)₄COOH", nC: 6, pKa: 4.88, sol: 1.08, kind: "ac", Kd: 900, sp: (i) => acidSpec(6, i), lm: [121, 134] },
  clac: { sh: "ClC₂", n: "хлорэтаны (хлорцууны) хүчил", f: "ClCH₂COOH", nC: 2, pKa: 2.87, sol: Infinity, kind: "ac", Kd: 700, lm: [121, 133],
    sp: (i) => { const s = acidSpec(2, i); s.a.push("Cl"); s.b.push([3, 4, 1]); return s; } },
  benz: { sh: "Бенз", n: "бензойн хүчил", f: "C₆H₅COOH", nC: 7, pKa: 4.2, sol: 0.34, kind: "ac", Kd: 1000, lm: [121, 134],
    sp: (i) => ({ a: ["C", "O", "O", "C", "C", "C", "C", "C", "C"], b: (i ? [[0, 1, 1.5, 1.26], [0, 2, 1.5, 1.26]] : [[0, 1, 2, 1.21], [0, 2, 1, 1.34]]).concat([[0, 3, 1, 1.49]], ringB(3)),
      fix: Object.assign({ 0: [0, 0, 0] }, ringFix(-2.88, 3)), h: i ? { 1: 0, 2: 0 } : {}, phi: i ? {} : { 2: [180] } }) },
  phen: { sh: "Фенол", n: "фенол", f: "C₆H₅OH", nC: 6, pKa: 9.95, sol: 8.3, kind: "ph", Kd: 6, lm: [136, 130],
    sp: (i) => ({ a: ["O", "C", "C", "C", "C", "C", "C"], b: [[0, 1, 1, i ? 1.3 : 1.36]].concat(ringB(1)), fix: Object.assign({ 0: [1.39 + (i ? 1.3 : 1.36), 0, 0] }, ringFix(0, 1)), h: i ? { 0: 0 } : {} }) },
  etoh: { sh: "Этанол", n: "этанол", f: "CH₃CH₂OH", nC: 2, pKa: 15.9, sol: Infinity, kind: "al", Kd: 3, lm: [143, 143], sp: (i) => ({ a: ["C", "C", "O"], b: [[0, 1], [1, 2]], h: i ? { 2: 0 } : {} }) },
};
const ACK = Object.keys(ACD), HOMO = ["form", "acet", "prop", "buta", "pent", "hexa"];
const pHof = (pKa, C) => { const Ka = 10 ** -pKa, Kw = 1e-14; let h = Math.sqrt(Ka * C + Kw); for (let i = 0; i < 60; i++) h = Math.sqrt((C * Ka * h) / (Ka + h) + Kw); return -Math.log10(h); };
const UIC = [[1, "#dc2626"], [3, "#f97316"], [4.5, "#facc15"], [6, "#a3e635"], [7, "#22c55e"], [8.5, "#14b8a6"], [10, "#2563eb"], [12, "#7c3aed"]];
const uiCol = (ph) => { if (ph <= UIC[0][0]) return UIC[0][1]; for (let i = 1; i < UIC.length; i++) if (ph <= UIC[i][0]) return mix(UIC[i - 1][1], UIC[i][1], (ph - UIC[i - 1][0]) / (UIC[i][0] - UIC[i - 1][0]));
  return UIC[UIC.length - 1][1]; };

M.acid = (X) => {
  const P = X.p, G = geoKit(), SK = /^(form|acet|prop|buta|pent|hexa|clac|benz|phen|etoh)$/;
  let seed = newSeed(), res = {}, last = {}, an = {};
  const ac = () => ACD[P.smp] || ACD.acet, R = (k) => res[k] || (res[k] = {});
  const mols = {}; const molOf = (k, ion) => mols[k + (ion ? "i" : "")] || (mols[k + (ion ? "i" : "")] = molBuild(ACD[k].sp(!!ion)));

  /* ---- 3D ---- */
  const molG = new T.Group(); molG.position.set(-1.0, 4.15, -2.3); X.g.add(molG);
  const mvA = molView(X, G, 22, 34, molG), mvB = molView(X, G, 22, 34, molG); X.tag(mvA.aIM, "Молекулын загвар (C — хар, O — улаан, H — цагаан, Cl — ногоон)");
  const dots = imesh(X, G.sph, own(X, "#60a5fa", { e: "#60a5fa", ei: 0.5 }), 10, molG); X.tag(dots, "Устөрөгчийн холбоо O–H⋯O=C (цикл димер)");
  const lbM = X.label("", [-1.0, 5.75, -2.3]), qA = [0, 1].map(() => { const o = new T.Object3D(); molG.add(o); return o; });
  const lbQ = qA.map((o) => X.label("−½", o, { cls: "hot" })), _v3 = V0();
  // pH метр
  const pm = X.device({ w: 1.9, h: 1.0, d: 1.3, color: "#e2e8f0", screen: { w: 1.4, h: 0.5, y: 0.66, px: 320, bg: "#062a1f" }, label: "pH метр", labelY: 0.18 }); X.add(pm.g, -4.55, 0, 1.5);
  X.tag(pm.g, "pH метр (шилэн электрод, ±0.01) — 3 цэгийн буфероор тохируулсан");
  const bk = X.vessel("beaker", { r: 0.5, h: 1.05, color: "#22c55e", op: 0.55, level: 0.55 }); X.add(bk.g, -2.75, 0, 1.5); X.tag(bk.g, "Хүчлийн уусмал + универсал индикатор");
  const el = X.add(X.cyl(0.05, 0.05, 1.5, "#e5e7eb", { r: 0.3 }), -2.6, 0.25, 1.45); X.tag(el, "pH-ийн шилэн электрод");
  X.add(X.cyl(0.075, 0.075, 0.35, "#111827"), -2.6, 1.75, 1.45); X.wire([-2.6, 2.1, 1.45], [-4.25, 0.8, 1.9], "#111827", { sag: 0.35 });
  // NaHCO₃ + шохойн ус
  const fl = X.vessel("flask", { r: 0.5, h: 1.15, color: "#f8fafc", op: 0.3, level: 0.3 }); X.add(fl.g, -0.95, 0, 1.0); X.tag(fl.g, "NaHCO₃-ийн 1 М уусмал + хүчил");
  const fbub = X.bubbles({ parent: fl.g, r: 0.28, y0: 0.08, y1: () => fl.y, size: 0.025, n: isLow() ? 10 : 22, speed: 0.8 });
  X.g.add(X.tube([[-0.95, 1.2, 1.0], [-0.95, 1.85, 1.0], [0.2, 1.85, 1.45], [0.2, 0.5, 1.45]], 0.03, X.glass()));
  const lw = X.vessel("tube", { r: 0.15, h: 1.4, color: "#eef6fb", op: 0.3, level: 0.5 }); X.add(lw.g, 0.2, 0, 1.45); X.tag(lw.g, "Шохойн ус Ca(OH)₂ — CO₂ илрүүлэх");
  const lbub = X.bubbles({ parent: lw.g, r: 0.06, y0: 0.15, y1: () => lw.y, size: 0.018, n: isLow() ? 6 : 12, speed: 0.6 });
  // уусах чанар
  const st = X.vessel("tube", { r: 0.15, h: 1.4, color: "#e0f2fe", op: 0.35, level: 0.5 }); X.add(st.g, 1.45, 0.12, 1.6); X.add(X.cyl(0.3, 0.32, 0.12, "#334155"), 1.45, 0, 1.6);
  X.tag(st.g, "Уусах чанар: 0.50 г хүчил + 5.0 мл ус");
  const oilM = own(X, "#fde68a", { op: 0.75 }), oil = new T.Mesh(G.cylB, oilM); X.g.add(oil); oil.visible = false;
  const sed = new T.Mesh(G.cylB, own(X, "#f8fafc", { r: 0.9 })); X.g.add(sed); sed.visible = false; X.tag(sed, "Уусаагүй талст (бензойн хүчил)");
  // криоскопи
  const CX = 2.9, CZ = 0.7;
  const ib = X.vessel("beaker", { r: 0.72, h: 1.3, color: "#e0f2fe", op: 0.3, level: 0.72 }); X.add(ib.g, CX, 0, CZ); X.tag(ib.g, "Мөс + давс — хөргөх банн");
  const ice = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#f0f9ff", { op: 0.8, r: 0.1 }), 10);
  for (let i = 0; i < 10; i++) { const a = i * 2.4, r = 0.42 + 0.12 * (i % 2); _m4.makeRotationY(a); _m4.scale(_s.set(0.2, 0.2, 0.2));
    _m4.setPosition(CX + Math.cos(a) * r, 0.25 + 0.18 * (i % 4), CZ + Math.sin(a) * r); ice.setMatrixAt(i, _m4); }
  U(ice);
  const ct = X.vessel("tube", { r: 0.17, h: 2.2, color: "#fef9c3", op: 0.4, level: 0.4 }); X.add(ct.g, CX - 0.05, 0.08, CZ); X.tag(ct.g, "Криоскопийн хоолой: 20.0 г уусгагч + дээж");
  const bt = X.add(X.cyl(0.035, 0.035, 2.6, X.glass(), { seg: 8 }), CX + 0.05, 0.3, CZ); bt.renderOrder = 2; X.add(X.cyl(0.09, 0.07, 0.35, X.glass()), CX + 0.05, 2.9, CZ).renderOrder = 2;
  X.tag(bt, "Бекманы термометр (0.01 K) — хөлдөх температурын бууралт ΔT");
  const cp = panel(X, 1.8, 0.9, { y: 1.35, px: 480, bg: "#0b1220" }); X.add(cp.g, 4.75, 0, 0.3, -0.3); X.tag(cp.scr.mesh, "Криоскопийн үр дүн");

  /* ---- харагдац ---- */
  function showMol() {
    const k = P.smp, a = ac(), v = P.view, carb = a.kind === "ac";
    const m = molOf(k, v === "ion"); let A = m, B = null, hb = [];
    lbQ.forEach((l) => l.show(false)); mvB.clear(); for (let i = 0; i < 10; i++) hide(dots, i); U(dots);
    if (v === "dim" && carb) {
      const O1 = m.at[1].p, O2 = m.at[2].p, hi = hOf(m, 2), H = m.at[hi].p, u = H.clone().sub(O2).normalize(), c = O1.clone().add(H.clone().addScaledVector(u, 1.67)).multiplyScalar(0.5);
      A = { ...m, at: m.at.map((t) => ({ ...t, p: t.p.clone().sub(c) })) };
      B = { ...m, at: m.at.map((t) => ({ ...t, p: c.clone().sub(t.p) })) }; // инверсийн төв (C2h)
      hb = [[A.at[hi].p, B.at[1].p], [B.at[hi].p, A.at[1].p]];
    }
    const w = molW(A) + (B ? molW(B) * 0.6 : 0), k2 = Math.min(0.7, 6.4 / (w + 1)), col = {};
    if (v === "ion") A.at.forEach((t, i) => { if (t.e === "O" && !t.nb.some(([j]) => A.at[j].e === "H")) col[i] = "#fb7185"; });
    mvA.set(A, { k: k2, col }); if (B) mvB.set(B, { k: k2 });
    let n = 0; for (const [p, q] of hb) for (let s = 1; s <= 4; s++) { _v3.copy(p).lerp(q, s / 5).multiplyScalar(k2); _m4.makeScale(0.045, 0.045, 0.045); _m4.setPosition(_v3.x, _v3.y, _v3.z);
      dots.setMatrixAt(n++, _m4); }
    U(dots);
    const qAt = (j, oi, s) => { // шошгыг C→O чиглэлд гадагш
      const o = A.at[oi].p, nb = A.at[A.at[oi].nb[0][0]].p; qA[j].position.copy(o).sub(nb).normalize().multiplyScalar(0.42).addScaledVector(o, k2);
      lbQ[j].set(s); lbQ[j].show(true); };
    if (v === "ion" && carb) { qAt(0, 1, "−½"); qAt(1, 2, "−½"); }
    if (v === "ion" && !carb) qAt(0, A.at.findIndex((t) => t.e === "O"), a.kind === "ph" ? "−  (цагирагт хэсэгчлэн тархана)" : "−  (зөвхөн O дээр)");
    lbM.set(`${v === "ion" ? a.f.replace(/COOH$/, "COO⁻").replace(/OH$/, "O⁻") : a.f} — ${a.n}${v === "ion" ? " · анион" : v === "dim" ? (carb ? " · цикл димер" : " · димер үүсгэхгүй (гинжин H-холбоо)") : ""}`);
  }
  function paint() {
    const r = res[last.ph], ph = r && r.ph ? r.ph[1] : 7; bk.setColor(uiCol(ph), 0.6); pm.scr.set(r && r.ph ? [`pH ${nf(r.ph[1], 2)}`, `${nf(r.ph[0], 3)} М`] : ["pH --.--", "Бэлэн"]);
    const c = last.co3 && res[last.co3] && res[last.co3].co3; lw.setColor(c ? "#e7e5e4" : "#eef6fb", c ? 0.92 : 0.3);
    solVis(last.sol && res[last.sol] ? res[last.sol].sol : null, last.sol, 1); cryScr();
  }
  function solVis(u, k, f) {
    oil.visible = sed.visible = false; if (u == null || u <= 0) return;
    const gp = st.g.position;
    if (k === "phen") { oil.visible = true; oil.position.set(gp.x, gp.y + 0.06, gp.z); oil.scale.set(0.13, Math.max(0.01, 0.3 * u * f), 0.13); oilM.opacity = 0.75 * f; }
    else if (k === "benz") { sed.visible = true; sed.position.set(gp.x, gp.y + 0.05, gp.z); sed.scale.set(0.12, Math.max(0.01, 0.18 * u * f), 0.12); }
    else { oil.visible = true; oil.position.set(gp.x, gp.y + st.y, gp.z); oil.scale.set(0.13, Math.max(0.01, 0.25 * u * f), 0.13); oilM.opacity = 0.75 * f; }
  }
  function cryScr() {
    const k = last.cry, r = k && res[k], s = P.solv, c = r && (s === "bz" ? r.cb : r.cw);
    ct.setColor(s === "bz" ? "#fef9c3" : "#e0f2fe", 0.4);
    cp.scr.set((g, W, H) => {
      txt(g, `Криоскопи · ${s === "bz" ? "бензол (K_f 5.12)" : "ус (K_f 1.86)"}`, 16, H * 0.14, { f: F(25, 800), c: "#93c5fd" });
      if (!c) { txt(g, "«Димер: криоскопи» товч", 16, H * 0.58, { f: F(26, 700), c: "#cbd5e1" }); return; }
      const q = c[1] / molOf(k).M;
      txt(g, `${ACD[k].f}: ΔT = ${nf(c[0], 3)} K`, 16, H * 0.4, { f: F(30, 800), c: "#fde68a" });
      txt(g, `M_харагдах = ${nf(c[1], 1)} г/моль`, 16, H * 0.62, { f: F(28, 800), c: "#f8fafc" });
      txt(g, `÷ M = ${nf(q, 2)} → ${q > 1.5 ? "димер" : "мономер"}`, 16, H * 0.84, { f: F(28, 800), c: q > 1.5 ? "#4ade80" : "#fbbf24" });
    });
  }
  function setChart() {
    if (P.cv === "mapp") {
      X.chartCfg({ x: "Дээж (бз — бензол, ус)", y: "M_харагдах / M", type: "line", series: [{ n: "" }], xr: null, yr: [0, 2.4], lines: [{ y: 2, n: "димер", c: "#16a34a" }, { y: 1, n: "мономер", c: "#64748b" }] });
      const b = []; for (const k of ACK) { const r = res[k]; if (!r) continue; const nm = ACD[k].sh; if (r.cb) b.push([nm + " бз", +(r.cb[1] / molOf(k).M).toFixed(2), "#7c3aed"]);
        if (r.cw) b.push([nm + " ус", +(r.cw[1] / molOf(k).M).toFixed(2), "#0891b2"]); }
      X.bars(b.length ? b.slice(0, 12) : null); return;
    }
    X.bars(null);
    const ln = []; if (res.phen && res.phen.pk != null) ln.push({ y: res.phen.pk, n: "фенол", c: "#db2777" }); if (res.etoh && res.etoh.ph) ln.push({ y: 15.9, n: "этанол (лавлах)", c: "#64748b" });
    X.chartCfg({ x: "C атомын тоо", y: "pKa", type: "both", series: [{ n: "R–COOH (гомолог)", c: "#2563eb" }, { n: "ClCH₂COOH, C₆H₅COOH", c: "#e11d48", type: "scatter" }], xr: [0, 8], yr: [0, 17], lines: ln });
    X.plotSet(0, HOMO.filter((k) => res[k] && res[k].pk != null).map((k) => [ACD[k].nC, res[k].pk]));
    X.plotSet(1, ["clac", "benz"].filter((k) => res[k] && res[k].pk != null).map((k) => [ACD[k].nC, res[k].pk]));
  }
  const row = (test, obs, ref) => X.row([`${ac().n}`, test, obs, ref]);

  /* ---- хэмжилт ---- */
  function doPh() {
    const k = P.smp, a = ac(), C0 = +P.c, cs = a.sol === Infinity ? Infinity : (a.sol * 10) / molOf(k).M, C = Math.min(C0, cs), sat = C < C0;
    const ph = +(pHof(a.pKa, C) + 0.01 * gauss(seed, "ph" + k + C0 + ((R(k).phc || 0) + 1))).toFixed(2); R(k).phc = (R(k).phc || 0) + 1;
    const h = 10 ** -ph, Ka = h * h / Math.max(1e-12, C - h), pk = a.kind === "al" ? null : +(-Math.log10(Ka)).toFixed(2);
    R(k).ph = [C, ph]; R(k).pk = pk; last.ph = k; paint(); setChart(); X.step(1);
    const ka = pk != null ? `Ka = ${Ka.toExponential(2)}, pKa = ${nf(pk, 2)}` : "уснаас сул — pKa тодорхойлогдохгүй";
    row(`pH, C = ${nf(C0, 3)} М${sat ? ` (ханасан ${nf(C, 3)} М)` : ""}`, `pH ${nf(ph, 2)} → [H⁺] = ${h.toExponential(2)} → ${ka}`,
      `pKa ${nf(a.pKa, 2)}`);
    X.note(a.kind === "al" ? "Этанолын уусмал pH ≈ 7: уснаас ч сул хүчил (pKa ≈ 15.9) — RO⁻ анион тогтворжихгүй" : `pKa ≈ ${nf(pk, 2)}${sat ? " (ханасан уусмал)" : ""}`);
  }
  function doCo3() {
    const k = P.smp, a = ac(), yes = a.pKa < 6.35; R(k).co3 = yes; last.co3 = k; an.co3 = { t: 0, r: yes ? clamp((6.35 - a.pKa) / 3.5, 0.25, 1) : 0 }; paint(); lw.setColor("#eef6fb", 0.3);
    row("NaHCO₃ (1 М)", yes ? "CO₂ ↑ хөөсөрнө, шохойн ус булингартав" : "хий ялгарахгүй", yes ? "pKa < 6.35 (H₂CO₃): RCOOH + HCO₃⁻ → RCOO⁻ + H₂O + CO₂↑" : "pKa > 6.35 — HCO₃⁻-аас H⁺ авч чадахгүй");
    X.step(2); X.note(yes ? "CO₂ ялгарлаа — карбон хүчил нүүрсний хүчлээс (pKa 6.35) хүчтэй" : `${a.n}: NaHCO₃-тай урвалд орохгүй`);
  }
  function doSol() {
    const k = P.smp, a = ac(), u = +Math.max(0, (0.5 - (a.sol * 5) / 100) / 0.5).toFixed(2); R(k).sol = u; last.sol = k; an.sol = { t: 0 };
    row("0.50 г + 5.0 мл ус, 20 °C", u > 0 ? `${nf(u * 100, 0)}% уусаагүй (${k === "benz" ? "талст ёроолд" : k === "phen" ? "доод давхарга — фенолд баян" : "дээд тосон давхарга"})` : "бүрэн уусна",
      a.sol === Infinity ? "∞ — COOH/OH ус руу H-холбоо" : `${a.sol} г/100 г ус`);
    X.step(3); paint();
  }
  function doCry() {
    const k = P.smp, a = ac(), s = P.solv, Kf = s === "bz" ? 5.12 : 1.86, Mm = molOf(k).M;
    const m0 = s === "w" && a.sol !== Infinity ? Math.min(0.1, (0.9 * a.sol * 10) / Mm) : 0.1;
    let i;
    if (s === "bz") { const K = a.Kd, x = (-1 + Math.sqrt(1 + 8 * K * m0)) / (4 * K); i = (x + (m0 - x) / 2) / m0; }
    else { const h = 10 ** -pHof(a.pKa, m0); i = 1 + Math.min(1, h / m0) * (a.kind === "al" ? 0 : 1); }
    const c = (R(k).cc || 0) + 1, dT = +(Kf * i * m0 + 0.002 * gauss(seed, "cr" + k + s + c)).toFixed(3), Ma = +((Kf * m0 * Mm) / Math.max(1e-4, dT)).toFixed(1);
    R(k)[s === "bz" ? "cb" : "cw"] = [dT, Ma]; R(k).cc = c; last.cry = k; paint(); setChart(); X.step(4);
    row(`Криоскопи (${s === "bz" ? "бензол" : "ус"}), ${nf(m0 * Mm * 0.02, 3)} г / 20.0 г`, `ΔT = ${nf(dT, 3)} K → M_харагдах = ${nf(Ma, 1)} г/моль (${nf(Ma / Mm, 2)}·M)`,
      s === "bz" ? (a.kind === "ac" ? "≈ 2M — цикл димер (2 H-холбоо)" : "≈ M (сул ассоциаци)") : "≈ M (усанд H-холбоо усны молекултай; бага зэрэг иончлол)");
  }
  function doLen() {
    const k = P.smp, a = ac(), v = P.view === "ion" ? "ion" : "mol", ref = v === "ion" ? (a.kind === "ac" ? [126, 126] : [a.lm[1], a.lm[1]]) : a.kind === "ac" ? a.lm : [a.lm[0], a.lm[0]];
    const c = (R(k).lc || 0) + 1, L2 = ref.map((x, j) => +(x + 0.4 * gauss(seed, "len" + k + v + j + c)).toFixed(1)); R(k).lc = c; R(k)[v === "ion" ? "li" : "lm"] = L2; X.step(4);
    row(`C–O урт (${v === "ion" ? "анион" : "молекул"})`, a.kind === "ac" ? `C=O ${nf(L2[0], 1)} пм · C–O ${nf(L2[1], 1)} пм` : `C–O ${nf(L2[0], 1)} пм`,
      v === "ion" && a.kind === "ac" ? "126 / 126 — резонанс: 2 ижил C⋯O (эрэмбэ 1.5)"
        : a.kind === "ac" ? "121 / 134" : a.kind === "ph" ? (v === "ion" ? "≈ 130 (сургалтын) — цагирагтай резонанс" : "136") : "143 — резонансгүй");
    X.note(v === "ion" && a.kind === "ac" ? "Анионд хоёр C–O холбоо ижил урттай — сөрөг цэнэг хоёр O-д жигд тархсан (резонанс) тул RCOO⁻ тогтвортой" : "Анион харагдацаар (резонанс) дахин хэмжиж харьцуул");
  }
  function summary() {
    const hp = HOMO.filter((k) => res[k] && res[k].pk != null), c1 = hp.length >= 3;
    const anyA = ACK.some((k) => ACD[k].kind === "ac" && res[k] && res[k].ph), c2 = anyA && res.phen && res.phen.ph && res.etoh && res.etoh.ph;
    const c3 = ACK.some((k) => ACD[k].kind === "ac" && res[k] && res[k].co3 === true) && res.phen && res.phen.co3 === false;
    const sl = ACK.filter((k) => res[k] && res[k].sol != null), c4 = sl.length >= 3 && sl.some((k) => res[k].sol > 0);
    const c5 = ACK.some((k) => ACD[k].kind === "ac" && res[k] && res[k].cb) && ACK.some((k) => res[k] && res[k].cw);
    const c6 = ACK.some((k) => ACD[k].kind === "ac" && res[k] && res[k].lm && res[k].li);
    const sc = (c1 ? 20 : hp.length * 6) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 20 : 0) + (c6 ? 15 : 0);
    const pk = hp.map((k) => `${ACD[k].sh} ${nf(res[k].pk, 2)}`).join(", ");
    const cb = ACK.find((k) => ACD[k].kind === "ac" && res[k] && res[k].cb);
    X.result(`<b>Дүгнэлт — ${Math.min(100, sc)}/100</b><br>${ok(c1)} Гомологийн цувааны pKa: ${pk || "—"} (лавлах: HCOOH 3.75, CH₃COOH 4.76, цаашид ≈ 4.8–4.9) — ` +
      `алкил бүлэг электрон түлхэж анионыг бага зэрэг тогтворгүй болгоно; Cl (–I нөлөө) хүчиллэгийг өсгөнө (2.87).<br>` +
      `${ok(c2)} Хүчиллэг: карбон хүчил (pKa ≈ 4–5) ≫ фенол (≈ 10) ≫ этанол (≈ 16): анионы резонанс — RCOO⁻ хоёр ижил O, фенокси цагирагт хэсэгчлэн, этокси резонансгүй.<br>` +
      `${ok(c3)} NaHCO₃: карбон хүчил CO₂ ялгаруулна, фенол — үгүй (pKa 9.95 > 6.35) — ялгах сорил.<br>${ok(c4)} Уусах чанар: C₁–C₄ холилдоно, C₅–C₆ ба бензойн хүчил бага (гидрофоб хэсэг).<br>` +
      `${ok(c5)} Криоскопи: ${cb ? `${ACD[cb].f} бензолд M_харагдах = ${nf(res[cb].cb[1], 1)} (${nf(res[cb].cb[1] / molOf(cb).M, 2)}·M)` : "—"} — туйлгүй уусгагчид цикл димер (2 O–H⋯O=C); усанд мономер.<br>` +
      `${ok(c6)} Резонанс: хүчилд C=O 121 ба C–OH 134 пм, анионд хоёулаа ≈ 126 пм.`);
    X.step(5);
  }

  return {
    title: "Карбон хүчил: карбоксил бүлэг, резонанс, хүчиллэг чанар, димер",
    goal: "<b>Карбоксил бүлгийн</b> бүтцийг (C=O ба C–OH, анионы <b>резонанс</b>) 3D загвар ба холбооны уртаар судлах; pH метрээр <b>pKa</b>-г тодорхойлж гомологийн цуваа, " +
      "хлорцууны, бензойн хүчлийг <b>фенол ба спирттэй</b> харьцуулах; <b>NaHCO₃-тай урвал</b>, <b>уусах чанар</b>; туйлгүй уусгагчид <b>димер үүсэхийг</b> криоскопиор (M_харагдах) батлах.",
    kit: ["Хүчлийн дээж: метаны, этаны, пропаны, бутаны, пентаны, гексаны, хлорэтаны, бензойн хүчил; фенол, этанол", "pH метр (шилэн электрод), универсал индикатор, аяга",
      "NaHCO₃ 1 М, конус колба, шохойн ус", "Сорьц, нэрмэл ус, жин (0.01 г)", "Криоскоп: Бекманы термометр (0.01 K), мөстэй банн, бензол ба ус (20.0 г)", "Молекулын загвар"],
    theory: "<p><b>Карбоксил бүлэг</b> –COOH = карбонил (C=O, 121 пм) + гидроксил (C–OH, 134 пм), sp² C, хавтгай. Иончлол RCOOH ⇌ RCOO⁻ + H⁺: анионд сөрөг цэнэг хоёр O-д " +
      "<b>резонансаар</b> тархаж хоёр C–O ижил (≈ 126 пм) болно — тогтвортой анион → хүчиллэг. Фенокси анионд цэнэг цагирагт хэсэгчлэн тархана, этокси (RO⁻) резонансгүй.</p>" +
      "<p><b>pKa</b> (25 °C): HCOOH 3.75, CH₃COOH 4.76, C₂H₅COOH 4.87, C₃H₇COOH 4.82, C₄H₉COOH 4.84, C₅H₁₁COOH 4.88, ClCH₂COOH 2.87, C₆H₅COOH 4.20, фенол 9.95, этанол ≈ 15.9; H₂CO₃ pKa₁ 6.35. " +
      "Сул хүчлийн уусмалд [H⁺] = √(Ka·C) орчим; хэмжсэн pH-аас Ka = [H⁺]²/(C − [H⁺]).</p>" +
      "<p><b>NaHCO₃</b>: pKa &lt; 6.35 хүчил CO₂ ялгаруулна → карбон хүчлийг фенолоос ялгана. <b>Уусах чанар</b>: C₁–C₄ ∞, пентаны ≈ 5, гексаны ≈ 1.1, бензойн 0.34 г/100 г ус; фенол 8.3.</p>" +
      "<p><b>Димер</b>: туйлгүй уусгагч ба хийд RCOOH хоёр O–H⋯O=C холбоогоор 8 гишүүнт цикл үүсгэнэ. Криоскопи: ΔT = K<sub>f</sub>·i·m, M_харагдах = K<sub>f</sub>·w·1000/(ΔT·m<sub>уусгагч</sub>); " +
      "бензол (K<sub>f</sub> 5.12) — M_харагдах ≈ 2M, ус (K<sub>f</sub> 1.86) — ≈ M. Димержих тогтмол, алдаа — сургалтын утга.</p>",
    safety: "Метаны, хлорцууны хүчил идэмхий — бээлий, хамгаалах шил. <b>Фенол</b> арьсаар шингэж хордуулна, түлэгдэл үүсгэнэ — бээлийтэй, асгарвал их хэмжээний усаар угаана. " +
      "<b>Бензол</b> хорт хавдар үүсгэгч, шатамхай — зөвхөн татах шүүгээнд, бага хэмжээгээр. Хүчлийг шингэлэхдээ хүчлийг усанд аажим нэмнэ (эсрэгээр биш). Бутаны, гексаны хүчил эвгүй үнэртэй.",
    steps: ["Хүчлээ сонгож карбоксил бүлэг, анионы резонансыг (харагдац) ажигла", "Гомологийн цувааны ≥ 3 хүчлийн pH-ыг хэмжиж pKa тооцоол", "Карбон хүчил, фенол, этанолын pH ба NaHCO₃-тай урвалыг харьцуул",
      "Уусах чанарыг C-ийн тоогоор харьцуул", "Бензол ба усанд криоскопиор M_харагдах-ыг хэмжиж, анион/молекулын C–O уртыг харьцуул", "«Дүгнэлт»"],
    params: [
      { k: "smp", n: "Дээж", opts: ACK.map((k) => [k, `${ACD[k].n} — ${ACD[k].f}`]), v: "acet" },
      { k: "c", n: "Концентраци C", opts: [["0.1", "0.100 М"], ["0.01", "0.0100 М"], ["0.001", "0.00100 М"]], v: "0.1" },
      { k: "view", n: "Харагдац", opts: [["mol", "Молекул"], ["ion", "Анион — резонанс"], ["dim", "Димер — H-холбоо"]], v: "mol" },
      { k: "solv", n: "Криоскопийн уусгагч", opts: [["bz", "Бензол (туйлгүй), K_f = 5.12"], ["w", "Ус, K_f = 1.86"]], v: "bz" },
      { k: "cv", n: "График", opts: [["pka", "pKa ↔ C-ийн тоо"], ["mapp", "M_харагдах / M"]], v: "pka" },
    ],
    actions: [{ k: "ph", n: "pH хэмжих → pKa", icon: "play", pri: true }, { k: "co3", n: "NaHCO₃-тай урвал", icon: "drop" }, { k: "sol", n: "Усанд уусгах", icon: "drop" },
      { k: "cry", n: "Димер: криоскопи", icon: "zap" }, { k: "len", n: "C–O урт хэмжих", icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "C атомын тоо", y: "pKa", type: "both", series: [{ n: "R–COOH (гомолог)" }, { n: "ClCH₂COOH, C₆H₅COOH", type: "scatter" }], xr: [0, 8], yr: [0, 17] },
    cols: ["Дээж", "Хэмжилт", "Үр дүн", "Лавлах / тайлбар"],
    view: { pos: [-0.1, 7.0, 14.6], target: [-0.1, 2.3, -0.2] },
    reset() { seed = newSeed(); res = {}; last = {}; an = {}; X.clearRows(); X.result(null); showMol(); paint(); setChart(); },
    onParam(k) {
      if (k === "smp" || k === "view") { showMol(); if (k === "smp") X.step(0); }
      if (k === "solv") cryScr(); if (k === "cv") setChart();
    },
    onAction(k) { if (k === "ph") doPh(); else if (k === "co3") doCo3(); else if (k === "sol") doSol(); else if (k === "cry") doCry(); else if (k === "len") doLen(); else if (k === "chk") summary(); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); molG.rotation.y = P.view === "mol" ? molG.rotation.y + dt * 0.3 : molG.rotation.y * Math.max(0, 1 - dt * 3);
      if (an.co3) { const a = an.co3; a.t += dt; const on = a.t < 3; fbub.set(on ? a.r : 0); lbub.set(on && a.r > 0 ? 0.6 : 0);
        if (a.r > 0) lw.setColor(mix("#eef6fb", "#e7e5e4", smooth(a.t / 2.5)), lerp(0.3, 0.92, smooth(a.t / 2.5))); if (!on) an.co3 = null; }
      if (an.sol) { an.sol.t += dt; solVis(res[last.sol] ? res[last.sol].sol : null, last.sol, smooth(an.sol.t / 1.5)); if (an.sol.t > 1.6) an.sol = null; }
    },
    read() {
      const k = P.smp, a = ac(), r = res[k] || {};
      return [["Дээж", `${a.f} — ${a.kind === "ac" ? "карбон хүчил" : a.kind === "ph" ? "фенол" : "спирт"}`], ["pH (C)", r.ph ? `${nf(r.ph[1], 2)} (${nf(r.ph[0], 3)} М)` : "—"],
        ["pKa (хэмжсэн)", r.pk != null ? nf(r.pk, 2) : r.ph ? "тодорхойлогдохгүй" : "—"], ["NaHCO₃", r.co3 == null ? "—" : r.co3 ? "CO₂ ↑" : "урвалгүй"],
        ["Уусах чанар", r.sol == null ? "—" : r.sol > 0 ? `${nf(r.sol * 100, 0)}% уусаагүй` : "бүрэн уусна"],
        ["M_харагдах (бз / ус)", r.cb || r.cw ? `${r.cb ? nf(r.cb[1], 1) : "—"} / ${r.cw ? nf(r.cw[1], 1) : "—"}` : "—", r.cb || r.cw ? "г/моль" : ""],
        ["C–O урт (мол / анион)", r.lm || r.li ? `${r.lm ? r.lm.map((x) => nf(x, 0)).join("·") : "—"} / ${r.li ? r.li.map((x) => nf(x, 0)).join("·") : "—"}` : "—", r.lm || r.li ? "пм" : ""]];
    },
    busy: () => !!(an.co3 || an.sol),
    snap: () => ({ sd: seed, r: res, l: last }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, seed);
      const pair = (v, a, b) => (Array.isArray(v) && v.length === 2 && v.every((x) => Number.isFinite(+x)) ? [clamp(+v[0], a, b), clamp(+v[1], a, b)] : null);
      res = objMap(s.r, SK, (v) => {
        if (!v || typeof v !== "object") return null; const o = {};
        if (v.ph) { const p = pair(v.ph, 0, 14); if (p) o.ph = p; }
        for (const [k, a, b] of [["pk", -2, 20], ["phc", 0, 999], ["sol", 0, 1], ["cc", 0, 999], ["lc", 0, 999]]) if (v[k] != null && Number.isFinite(+v[k])) o[k] = clamp(+v[k], a, b);
        if (typeof v.co3 === "boolean") o.co3 = v.co3;
        for (const k of ["cb", "cw"]) { const p = pair(v[k], 0, 2000); if (p) o[k] = p; }
        for (const k of ["lm", "li"]) { const p = pair(v[k], 50, 200); if (p) o[k] = p; }
        return o;
      });
      last = objMap(s.l, /^(ph|co3|sol|cry)$/, (v) => (SK.test(String(v)) ? String(v) : null)); an = {};
      showMol(); paint(); setChart();
    },
    dispose() {},
  };
};

L.sim("cor", (X, mode, sub) => (M[mode] || M.hc)(X, sub));
})();
