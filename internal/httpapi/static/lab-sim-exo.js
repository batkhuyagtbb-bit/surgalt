/* surgalt.mn — сансар судлалын хөдөлгүүр «exo»: «Экзопланет ба амьдрал хайх» салбарын эхний 8 лаборатори (exoplanet-1 … exoplanet-8).
   Сансрын kit (lab-sim-spk.js → window.SGSpace) дээр: бодит экзопланетын системүүд, одон орон судлаачдын хэмжих аргууд.
     m01 — бүтэц (масс, радиус → нягт; төмөр/чулуу/ус/хийн давхаргын загварыг хэмжсэн радиуст тааруулах)
     m02 — транзит (гэрлийн муруй → гүн → радиус, үргэлжлэх хугацаа, захын харанхуйлалт, хэрэгслийн шуугиан)
     m03 — радиал хурд (спектрийн шугамын Доплер шилжилт → K → m·sin i)
     m04 — шууд дүрслэл (коронограф, λ/D, контраст, илрүүлэлтийн хязгаар)
     m05 — гравитацийн микролинз (хос линзийн гэрлийн муруйг ажиглалтад тааруулж массын харьцаа q олох)
     m06 — амьдрах боломжтой бүс (одны гэрэлтэлтээс хамаарах дотоод/гадаад зах, a ∝ √L)
     m07 — агаар мандлын шинжилгээ (нэвтрүүлэлтийн спектр: транзитын гүн долгионы уртаас хамаарах нь, молекул таних)
     m08 — усны оршин тогтнол (гадаргын температур, даралт → усны фазын диаграмм; гадарга дээрх дээжийн туршилт)
   Өгөгдлийн эх сурвалж: NASA Exoplanet Archive, Planetary Systems Composite Parameters (pscomppars) хүснэгт, 2026-12-24-нд TAP-аар татсан
   (P хоног, a а.н., R, M — Дэлхийн нэгж, K м/с, транзитын гүн %, үргэлжлэх хугацаа ц, b, одны T K, R☉, M☉, lg L☉, зай пк). Бусад эх сурвалжийг горим бүрд заав. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const RE = 6.371, RSUN = 695.7, RJE = 11.209, AUK = C.AU / 1e6;   // мянган км; R_Бархасбадь / R_Дэлхий; 1 а.н. (мянган км)
const MODES = {};

// NASA Exoplanet Archive (pscomppars, 2026-12-24). n нэр, h эх од, P хоног, a а.н., r R⊕, m M⊕, e, T тэнцвэрийн температур K, K м/с, dep транзитын гүн %, dur ц, b,
// w периастрын аргумент °, Ts одны T K, Rs R☉, Ms M☉, lgL = lg(L/L☉), d пк, yr нээсэн он
const PL = {
  gj367b: { n: "GJ 367 b", P: 0.3219226, a: 0.0071, r: 0.736, m: 0.503, e: 0, T: 1329, K: 0.78, dep: 0.0212, dur: 0.629, b: 0.68, Ts: 3535, Rs: 0.457, Ms: 0.451, lgL: -1.54061, d: 9.4126, yr: 2021 },
  t1b: { n: "TRAPPIST-1 b", P: 1.510826, a: 0.01154, r: 1.116, m: 1.374, e: 0.00622, T: 397.6, dep: 0.7378, dur: 0.601, b: 0.095, Ts: 2566, Rs: 0.1192, Ms: 0.0898, lgL: -3.25727, d: 12.43, yr: 2016 },
  t1e: { n: "TRAPPIST-1 e", P: 6.101013, a: 0.02925, r: 0.92, m: 0.692, e: 0.0051, T: 249.7, dep: 0.5012, dur: 0.9293, b: 0.191, Ts: 2566, Rs: 0.1192, Ms: 0.0898, lgL: -3.25727, d: 12.43, yr: 2017 },
  k10b: { n: "Kepler-10 b", P: 0.8374907, a: 0.01685, r: 1.47, m: 3.24, e: 0, T: 2188, K: 2.32, dep: 0.01919, dur: 1.811, b: 0.339, Ts: 5708, Rs: 1.065, Ms: 0.91, lgL: 0.05467, d: 185.506, yr: 2011 },
  c55e: { n: "55 Cancri e", P: 0.7365474, a: 0.01544, r: 1.875, m: 7.99, e: 0.05, w: 86, T: 1958, K: 6.02, dep: 0.03846733, dur: 1.5439, b: 0.39, Ts: 5172, Rs: 0.943, Ms: 0.905, lgL: -0.19695, d: 12.5855, yr: 2004 },
  lhs1140b: { n: "LHS 1140 b", P: 24.73723, a: 0.0946, r: 1.73, m: 5.6, e: 0.043, T: 226, K: 3.8, dep: 0.538, dur: 2.15, b: 0.23, Ts: 3096, Rs: 0.2159, Ms: 0.1844, lgL: -2.42022, d: 14.9861, yr: 2017 },
  k218b: { n: "K2-18 b", P: 32.939623, a: 0.1429, r: 2.37, m: 8.92, e: 0.2, T: 284, K: 3.55, dep: 0.3098, dur: 2.682, b: 0.601, Ts: 3457, Rs: 0.411, Ms: 0.359, lgL: -1.59688, d: 38.0266, yr: 2015 },
  gj1214b: { n: "GJ 1214 b", P: 1.580404531, a: 0.01505, r: 2.733, m: 8.41, e: 0.0062, T: 567, K: 14.38, dep: 1.343, dur: 0.86966, b: 0.264, Ts: 3101, Rs: 0.2162, Ms: 0.182, lgL: -2.40894, d: 14.6427, yr: 2009 },
  gj436b: { n: "GJ 436 b", P: 2.64388312, a: 0.0291, r: 4.17, m: 22.1, e: 0.13827, w: 351, T: 686, K: 17.09, dep: 0.6819, dur: 1.00536, b: 0.736, Ts: 3586, Rs: 0.455, Ms: 0.47, lgL: -1.585, d: 9.75321, yr: 2004 },
  hd209458b: { n: "HD 209458 b", P: 3.52474859, a: 0.04707, r: 15.58051, m: 232.0159, e: 0, T: 1459, K: 84.7, dep: 1.5, dur: 3.072, b: 0.507, Ts: 6091, Rs: 1.19, Ms: 1.23, lgL: 0.23086, d: 48.3016, yr: 1999 },
  hd189733b: { n: "HD 189733 b", P: 2.21857567, a: 0.03126, r: 12.66617, m: 359.1479, e: 0, T: 1209, K: 205, dep: 2.4, dur: 1.8233621, b: 0.6636, Ts: 5052, Rs: 0.75, Ms: 0.79, lgL: -0.46119, d: 19.7638, yr: 2005 },
  wasp12b: { n: "WASP-12 b", P: 1.091418901, a: 0.0234, r: 22.02564708, m: 467.2101, e: 0.0447, T: 2601, K: 219.9, dep: 1.53777921, dur: 3.001, b: 0.424, Ts: 6265, Rs: 1.69, Ms: 1.325, lgL: 0.59711, d: 427.246, yr: 2008 },
  wasp39b: { n: "WASP-39 b", P: 4.0552941, a: 0.04828, r: 14.336311, m: 89.31023, e: 0, T: 1166, K: 37.9, dep: 2.34348052, dur: 2.8032, b: 0.4498, Ts: 5485, Rs: 0.939, Ms: 0.913, lgL: -0.12792, d: 213.982, yr: 2011 },
  wasp96b: { n: "WASP-96 b", P: 3.4252602, a: 0.0453, r: 13.45, m: 152.55, e: 0, T: 1285, K: 62, dep: 1.38, dur: 2.4264, b: 0.71, Ts: 5540, Rs: 1.05, Ms: 1.06, lgL: 0.00217, d: 352.464, yr: 2014 },
  k22b: { n: "Kepler-22 b", P: 289.863876, a: 0.812, r: 2.1, m: 9.1, e: 0, T: 279, dep: 0.05019, dur: 7.415, b: 0.768, Ts: 5596, Rs: 0.869, Ms: 0.857, lgL: -0.19024, d: 194.642, yr: 2011 },
  peg51b: { n: "51 Pegasi b", P: 4.2307966, a: 0.052, r: 14.1, m: 193.87532827, e: 0.0063, T: 1328.93, K: 55.77, Ts: 5761, Rs: 1.19, Ms: 1.07, lgL: 0.13631, d: 15.4614, yr: 1995 },
  hd80606b: { n: "HD 80606 b", P: 111.436765, a: 0.4603, r: 11.56766808, m: 1323.46926959, e: 0.93183, w: -58.887, T: 405, K: 469.22, Ts: 5565, Rs: 1.05, Ms: 1.05, lgL: -0.00237, d: 66.4711, yr: 2001 },
  proxb: { n: "Проксима b", P: 11.18465, a: 0.04848, r: 1.02, m: 1.055, e: 0, T: 218, K: 1.226, Ts: 2900, Rs: 0.141, Ms: 0.1221, lgL: -2.82102, d: 1.30119, yr: 2016 },
  k186f: { n: "Kepler-186 f", P: 129.9441, a: 0.432, r: 1.17, T: 177, Ts: 3755, Rs: 0.523, Ms: 0.544, lgL: -1.26, d: 177.594, yr: 2014 },
  k442b: { n: "Kepler-442 b", P: 112.3053, a: 0.409, r: 1.34, T: 241, Ts: 4402, Rs: 0.598, Ms: 0.609, lgL: -0.932, d: 365.965, yr: 2015 },
  k452b: { n: "Kepler-452 b", P: 384.843, a: 1.046, r: 1.63, T: 265, Ts: 5757, Rs: 1.11, Ms: 1.037, lgL: 0.08448, d: 551.727, yr: 2015 },
  toi700d: { n: "TOI-700 d", P: 37.423457, a: 0.1642, r: 1.145, T: 268.8, Ts: 3459, Rs: 0.4104, Ms: 0.417, lgL: -1.63264, d: 31.1265, yr: 2020 },
};
const EARTH = { n: "Дэлхий (харьцуулах)", P: 365.256, a: 1, r: 1, m: 1, e: 0.0167, T: 255, K: 0.0895, Ts: 5772, Rs: 1, Ms: 1, lgL: 0, d: 0 };
const flux = (p) => Math.pow(10, p.lgL) / (p.a * p.a);                      // одноос авах урсгал, Дэлхийнхээр (S⊕)
const rho = (m, r) => 5.514 * m / (r * r * r), grav = (m, r) => 9.807 * m / (r * r);   // г/см³, м/с²
const tempHex = (K) => { const c = SP.tempRGB(K), f = (v) => Math.round(255 * Math.pow(clamp(v, 0, 1), 1 / 2.2)).toString(16).padStart(2, "0"); return "#" + f(c[0]) + f(c[1]) + f(c[2]); };
const gz = (rnd) => SP.gauss(rnd);
// гаригийн төрхийг хэмжээ ба температураас нь (kit-ийн процедур гадаргуу): r — R⊕, Tq — K
function look(r, Tq) {
  if (r > 6) {
    if (Tq > 1900) return { proc: "gas", colors: ["#3a1a12", "#7a2c14", "#1c0d0a", "#ff8a3a"], pp: [1, 0.05, 9, 0.3], atm: ["#ff9a5a", 0.8, 0.03] };
    if (Tq > 900) return { proc: "gas", colors: ["#30456e", "#52709c", "#1e2d4e", "#a9bfe0"], pp: [1, 0.06, 11, 0.4], atm: ["#7aa2e8", 0.9, 0.03] };
    return { proc: "gas", colors: ["#dccbae", "#a8794f", "#8a5a3c", "#c0502c"], pp: [1, 0.07, 18, 0.5], atm: ["#e8d2b0", 0.6, 0.02] };
  }
  if (r > 1.9) return Tq > 450 ? { proc: "haze", colors: ["#9a94b8", "#6f688e"], pp: [1.2, 0, 6, 0], atm: ["#b9b2e0", 0.8, 0.03] } : { proc: "haze", colors: ["#86bdd2", "#4f89ac"], pp: [1.2, 0, 7, 0], atm: ["#8fd0f0", 0.9, 0.03] };
  if (Tq > 1300) return { proc: "lava", colors: ["#1c1612", "#4a3a2c", "#ff5a12"], pp: [3, 2.0, 0, 0] };
  if (Tq > 330) return { proc: "rocky", color: "#8a6a4c", pp: [2.6, 0, 3, 0.7] };
  if (Tq > 205) return { proc: "terra", colors: ["#0e2f66", "#3d6a2c", "#8f7b50"], pp: [2.2, 0.52, 0.78, 0.9], atm: ["#5b9bff", 1.0, 0.025] };
  return { proc: "ice", color: "#c9dcec", pp: [2.6, 0.9, 0, 0], atm: ["#9fc8ff", 0.5, 0.02] };
}
const drop = (o) => { if (!o) return; o.parent?.remove(o); o.geometry?.dispose(); if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose()); else o.material?.dispose(); };
// S.card-ын доор өөрийн canvas (kit-ийн картад график байхгүй)
function cardCanvas(S, html, w, h) { const el = S.card(html), cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.style.width = "100%"; cv.style.display = "block"; cv.style.marginTop = "6px"; cv.style.borderRadius = "6px"; el.append(cv); return cv; }

/* ======================= m01 — Экзопланетын бүтэц ======================= */
// Дотоод бүтцийн хялбар загвар (ойролцоо):
//   чулуу + төмөр: R = (1.07 − 0.21·CMF)·M^(1/3.7) — Zeng, Sasselov & Jacobsen 2016, ApJ 819, 127 (CMF — төмөр цөмийн массын хувь; 1–8 M⊕-д тохируулсан)
//   цэвэр ус/мөс: R ≈ 1.41·M^0.27 (Zeng et al. 2019, PNAS 116, 9723-ийн 100% H₂O муруйн ойролцоолол); усны хувиар радиусыг шугаман завсарлана
//   H/He бүрхүүл: R_env = 2.06·M^−0.21·(f/5%)^0.59·F^0.044 R⊕ (5 тэрбум жил) — Lopez & Fortney 2014, ApJ 792, 1
function interior(M, cmf, wf, fe, F) {
  const Mc = M * (1 - fe), Mr = Math.max(Mc * (1 - wf), 1e-4), kr = 1.07 - 0.21 * cmf;
  const rRock = kr * Math.pow(Mr, 1 / 3.7), rSolid = wf > 0 ? Math.max(rRock, lerp(kr * Math.pow(Mc, 1 / 3.7), 1.41 * Math.pow(Mc, 0.27), wf)) : rRock;
  const rEnv = fe > 0 ? 2.06 * Math.pow(M, -0.21) * Math.pow(fe / 0.05, 0.59) * Math.pow(Math.max(F, 0.01), 0.044) : 0;
  return { rFe: rRock * Math.sqrt(cmf), rRock, rWater: rSolid, R: rSolid + rEnv };
}
const STRUCT = ["earth", "gj367b", "t1b", "t1e", "k10b", "c55e", "lhs1140b", "k218b", "gj1214b", "gj436b"];
MODES.m01 = { title: "Экзопланетын бүтэц", scene: { unit: 1e6, sun: { pos: [-70000, 38000, 90000], r: 700 }, sky: { mw: 0.5 }, ambient: 0.04 }, make(S, X) {
  const T = S.T; let pb = null, p = EARTH, key = "earth", measured = false, done = new Set(), spin = 0, mod = null, nPts = 0;
  const mg = new T.Group(), og = new T.Group(); S.root.add(mg, og); mg.rotation.y = Math.PI * 0.75 + 0.14;
  const LAY = [["fe", "Төмөр цөм", "#aeb4bd"], ["rock", "Чулуун манти", "#c2562c"], ["water", "Ус / мөс", "#2f7fd0"], ["env", "H₂/He бүрхүүл", "#d9cfee"]];
  const smat = (c, em) => new T.MeshStandardMaterial({ color: new T.Color(c), emissive: new T.Color(c).multiplyScalar(em), roughness: 0.85, metalness: 0, side: T.DoubleSide });
  const shell = new T.Mesh(new T.SphereGeometry(1, 64, 40, 0, Math.PI * 1.5), smat("#c2562c", 0.1)); mg.add(shell);
  { const ps = shell.geometry.attributes.position, cs = new Float32Array(ps.count * 3), nz = S.noise3(17); for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), y = ps.getY(i), z = ps.getZ(i), v = 0.62 + 0.62 * nz(x * 2.3, y * 2.3, z * 2.3, 4); cs[i * 3] = cs[i * 3 + 1] = cs[i * 3 + 2] = v; } shell.geometry.setAttribute("color", new T.BufferAttribute(cs, 3)); shell.material.vertexColors = true; }
  const half = new T.CircleGeometry(1, 64, -Math.PI / 2, Math.PI);
  const faces = LAY.map(([, , c], i) => { const m = smat(c, 0.34), a = new T.Mesh(half, m), b = new T.Mesh(half, m); a.rotation.y = Math.PI / 2; b.rotation.y = Math.PI; const g = new T.Group(); g.add(a, b); mg.add(g); return { g, a, b, m, i }; });
  S.onDispose(() => { half.dispose(); });
  const ring = S.circle(1, { normal: [0, 0.16, 1], parent: og, color: "#ffd166", opacity: 0.95, n: 160 });
  const tgt = S.target({ k: "model", n: "Дотоод бүтцийн загвар", pos: [0, 0, 0], r: 1 });
  const mp = [0, 1, 2, 3].map(() => new T.Vector3()), marks = LAY.map(([, n], i) => S.mark(() => (marks[i].on ? mp[i] : null), n, { color: i === 0 ? "#e5e7eb" : i === 1 ? "#fdba74" : i === 2 ? "#93c5fd" : "#e9d5ff" }));
  const mTop = S.mark(() => (pb ? mt.set(og.position.x, og.position.y - Math.max(p.r, mod ? mod.R : 0) * RE * 1.12, 0) : null), "", { color: "#fde68a" }), mt = new T.Vector3();
  const fd = new T.Vector3();
  function model() {
    mod = interior(p.m, X.p.cmf / 100, X.p.wf / 100, X.p.env / 100, key === "earth" ? 1 : flux(p));
    const rs = [mod.rFe, mod.rRock, mod.rWater, mod.R], R = mod.R * RE; let prev = 0, outer = 1;
    faces.forEach((f, i) => { const r = rs[i] * RE, on = r > prev * 1.0005 && r > 1e-3; f.g.visible = on; marks[i].on = on; if (on) { outer = i; const eps = (3 - i) * 0.004 * R; f.a.scale.setScalar(r); f.b.scale.setScalar(r); f.a.position.x = -eps; f.b.position.z = -eps;
        const mid = (prev + r) / 2, an = (12 + i * 17) * D2R; fd.set(0, Math.sin(an) * mid, -Math.cos(an) * mid).applyAxisAngle(T.Object3D.DEFAULT_UP, mg.rotation.y); mp[i].copy(mg.position).add(fd); prev = r; } });
    shell.scale.setScalar(R); shell.material.color.set(LAY[outer][2]); shell.material.emissive.set(LAY[outer][2]).multiplyScalar(0.1);
    const dv = (mod.R - p.r) / p.r, ok = Math.abs(dv) < 0.02; ring.material.color.set(ok ? "#4ade80" : "#ffd166");
    mTop.set("Загвар R = " + mod.R.toFixed(2) + " R⊕ · " + (measured ? "хэмжсэнээс " + (dv >= 0 ? "+" : "−") + Math.abs(dv * 100).toFixed(1) + " %" + (ok ? " — таарлаа" : "") : "эхлээд хэмж"));
    tgt.r = Math.max(R, p.r * RE); S.V.wake(); return { dv, ok };
  }
  function card() {
    const q = "<td>?</td>", f = (v, u) => "<td>" + v + " " + u + "</td>";
    S.card("<h5>" + esc(p.n) + "</h5><table><tr><td>Масс M</td>" + (measured ? f(fmt.num(p.m, 3), "M⊕") : q) + "</tr><tr><td>Радиус R</td>" + (measured ? f(fmt.num(p.r, 3), "R⊕") : q) + "</tr><tr><td>Нягт ρ</td>" + (measured ? f(rho(p.m, p.r).toFixed(2), "г/см³") : q) +
      "</tr><tr><td>Тэнцвэрийн T</td><td>" + Math.round(p.T) + " K</td></tr></table><small>" + (key === "earth" ? "Загвараа шалгах жишиг: төмөр цөм 32.5 %" : "Шар цагираг — транзитаар хэмжсэн радиус. Загварын бөмбөрцгийг цагирагт тааруул.") + "</small>");
  }
  function build() {
    key = STRUCT.includes(X.p.planet) ? X.p.planet : "earth"; p = key === "earth" ? EARTH : PL[key]; measured = false; if (pb) { pb.remove(); pb = null; }
    const r = p.r * RE, d = r * 1.55; S.setSun({ color: tempHex(lerp(p.Ts, 6500, 0.35)) });
    pb = key === "earth" ? S.planet("earth", { r, pos: [-d, 0, 0], n: "Дэлхий" }) : S.body({ k: "pl", n: p.n, r, pos: [-d, 0, 0], seed: STRUCT.indexOf(key) * 3 + 2, ...look(p.r, p.T) });
    mg.position.set(d, 0, 0); og.position.set(d, 0, 0); ring.scale.setScalar(r); tgt.pos.set(d, 0, 0); model(); card();
    S.frame({ center: [0, 0, 0], w: r * 6.6, h: r * 3.5, dir: [0, 0.16, 1] }, 0);
  }
  const curve = (fn) => { const pts = []; for (let i = 0; i <= 40; i++) { const lg = -0.4 + i * 0.045; pts.push([+lg.toFixed(3), +fn(Math.pow(10, lg)).toFixed(3)]); } return pts; };
  function curves() { X.plotSet(0, curve((m) => 0.86 * Math.pow(m, 1 / 3.7))); X.plotSet(1, curve((m) => 1.002 * Math.pow(m, 1 / 3.7))); X.plotSet(2, curve((m) => 1.41 * Math.pow(m, 0.27))); }
  const kind = () => (X.p.env > 0.05 ? (X.p.wf > 30 ? "усан цөмтэй хийн одой" : "хийн бүрхүүлтэй дэд-Далайн ван") : X.p.wf >= 10 ? "усан ертөнц" : X.p.cmf >= 60 ? "төмрөөр баян (Буд шиг)" : X.p.cmf <= 12 ? "цөм багатай чулуун" : "Дэлхий шиг чулуун");
  return {
    goal: "Экзопланетын <b>масс</b> (радиал хурдаас) ба <b>радиус</b> (транзитаас)-ыг хэмжиж <b>дундаж нягт</b>-ыг нь олно. Дараа нь төмөр цөм, чулуун манти, ус, устөрөгч-гелийн бүрхүүлийн хувийг өөрчилж загварын радиусыг хэмжсэн радиуст тааруулан гариг юунаас тогтсоныг тодорхойлно.",
    kit: ["Бодит экзопланетууд (NASA Exoplanet Archive-ийн масс, радиус)", "Зүсэлттэй дотоод бүтцийн загвар (1 нэгж = 1000 км, бодит харьцаа)", "Хэмжсэн радиусын шар цагираг", "Масс–радиусын диаграмм: төмөр, Дэлхий шиг, усан найрлагын муруй"],
    theory: "<b>Дундаж нягт</b> ρ = M / (4/3·πR³) = 5.51·(M/M⊕) / (R/R⊕)³ г/см³. Гадаргын таталцал g = 9.81·(M/M⊕) / (R/R⊕)² м/с².<br>Чулуу-төмөр гариг (Zeng нар, 2016): <b>R ≈ (1.07 − 0.21·CMF)·M<sup>1/3.7</sup></b> R⊕, CMF — төмөр цөмийн массын хувь (Дэлхийд 0.325).<br>Цэвэр усан гариг: R ≈ 1.41·M<sup>0.27</sup>. H₂/He бүрхүүл (Lopez & Fortney, 2014): массын ердөө 1 %-ийн хий радиусыг ≈ 0.5 R⊕-ээр нэмнэ.<br><b>Олон шийдтэй:</b> нэг ижил M, R-ийг өөр өөр найрлага өгч чадна (жишээ нь K2-18 b: усан ертөнц үү, хийн бүрхүүлтэй чулуу юу?) — ялгахын тулд агаар мандлын спектр хэрэгтэй.",
    safety: "Загвар ойролцоо: муруйнуудыг 1–8 M⊕-д тохируулсан, температурын тэлэлт, найрлагын холимгийг тооцоогүй. Давхаргын зааг бодит гаригт ийм хурц биш. Гаригийн гадаргын төрх — хэмжээ, температурт тулгуурласан таамаг дүрслэл.",
    steps: ["Гаригаа сонгоод «Масс, радиусыг хэмжих» товчийг дар: нягт ба таталцлыг унш.", "Төмөр цөмийн хувийг өөрчилж загварын бөмбөрцгийг шар цагирагт тааруул (цагираг ногоорно).", "Чулуу хангалтгүй том гаригт ус эсвэл H₂/He бүрхүүл нэм.", "Таарсан загвараа «Загварыг бүртгэх» товчоор хүснэгт, диаграммд оруул.", "Дор хаяж 5 гаригийг ангил; K2-18 b-д хоёр өөр шийд ол."],
    params: [
      { k: "planet", n: "Гариг", opts: STRUCT.map((k) => [k, k === "earth" ? EARTH.n : PL[k].n]), v: "earth" },
      { k: "cmf", n: "Төмөр цөм (чулуун хэсгийн)", u: "%", min: 0, max: 100, step: 1, v: 33 },
      { k: "wf", n: "Ус / мөс", u: "%", min: 0, max: 100, step: 1, v: 0 },
      { k: "env", n: "H₂/He бүрхүүл", u: "%", min: 0, max: 20, step: 0.1, v: 0 },
    ],
    actions: [{ k: "meas", n: "Масс, радиусыг хэмжих", pri: true, icon: "timer" }, { k: "rec", n: "Загварыг бүртгэх", pri: true, icon: "plus" }],
    chart: { x: "lg (M / M⊕)", y: "R, R⊕", type: "line", series: [{ n: "Төмөр", c: "#64748b" }, { n: "Дэлхий шиг", c: "#c2562c" }, { n: "Ус", c: "#2f7fd0" }, ...Array.from({ length: 3 * STRUCT.length }, () => ({ n: "", c: "#16a34a" }))] },   // гариг бүрт ≤ 3 шийд (r/w/g) — цэг бүр нэг элементтэй цуваа (шугам зурахгүй)
    cols: ["Гариг", "M, M⊕", "R, R⊕", "ρ, г/см³", "g, м/с²", "Төмөр %", "Ус %", "H₂/He %", "Дүгнэлт"],
    reset() { done = new Set(); nPts = 0; for (let i = 0; i < STRUCT.length; i++) X.plotSet(3 + i, []); build(); curves(); },
    onParam(k) { if (k === "planet") { build(); X.step(0); } else { const r = model(); if (r.ok && measured) X.step(1); } },
    onAction(k) {
      if (k === "meas") { measured = true; card(); model(); X.step(0); X.note(p.n + ": ρ = " + rho(p.m, p.r).toFixed(2) + " г/см³ (Дэлхий 5.51, ус 1.0)"); return; }
      if (!measured) { X.note("Эхлээд масс, радиусыг хэмжинэ үү."); return; }
      const r = model(); if (!r.ok) { X.note("Загварын радиус хэмжсэнээс " + (r.dv * 100).toFixed(1) + " % зөрж байна — найрлагаа тохируул."); return; }
      const id = key + "/" + (X.p.env > 0.05 ? "g" : X.p.wf >= 10 ? "w" : "r"); if (done.has(id)) { X.note("Энэ шийд бүртгэгдсэн. Өөр найрлага эсвэл өөр гариг туршина уу."); return; } done.add(id);
      X.row([p.n, +p.m.toFixed(3), +p.r.toFixed(3), +rho(p.m, p.r).toFixed(2), +grav(p.m, p.r).toFixed(1), Math.round(X.p.cmf), Math.round(X.p.wf), +(+X.p.env).toFixed(1), kind()]);
      if (nPts < 3 * STRUCT.length) X.plotSet(3 + nPts++, [[+Math.log10(p.m).toFixed(3), +p.r.toFixed(3)]]); X.step(3);
      if (new Set([...done].map((s) => s.split("/")[0])).size >= 5) { X.step(4); X.result("Нягт нь найрлагыг илчилнэ: <b>GJ 367 b</b> (≈ 7 г/см³) — төмөр давамгайлсан «супер-Буд»; TRAPPIST-1 b, e ба Kepler-10 b — Дэлхий шиг чулуу; <b>LHS 1140 b</b>-д чулуунаас гадна ус хэрэгтэй; <b>GJ 1214 b, K2-18 b, GJ 436 b</b>-ийн том радиусыг массын ердөө 1–10 %-ийн H₂/He бүрхүүл тайлбарлана. Масс, радиус хоёр дангаараа найрлагыг нэг утгатай тогтоож чадахгүй."); }
    },
    tick(dt) { spin += dt * 0.05; if (pb) pb.spin(spin); },
    read() { const dv = mod ? (mod.R - p.r) / p.r * 100 : 0; return [["Нягт ρ", measured ? rho(p.m, p.r).toFixed(2) : "—", "г/см³"], ["Таталцал g", measured ? grav(p.m, p.r).toFixed(1) : "—", "м/с²"], ["Загварын радиус", mod ? mod.R.toFixed(3) : "—", "R⊕"], ["Хэмжсэнээс зөрүү", measured ? (dv >= 0 ? "+" : "") + dv.toFixed(1) : "—", "%"], ["Одны урсгал", fmt.num(key === "earth" ? 1 : flux(p), 3), "S⊕"]]; },
    snap: () => ({ m: measured ? 1 : 0 }), load(s) { if (s && (s.m === 0 || s.m === 1)) { measured = !!s.m; card(); model(); } },
  };
} };

/* ======================= m02 — Транзит арга ======================= */
// Захын харанхуйлалт: квадрат хууль I(μ) = 1 − u1(1−μ) − u2(1−μ)², u1 = 0.40, u2 = 0.25 (Нар төст одны харагдах мужийн ойролцоо утга).
const LD = [0.40, 0.25];
function occult(d, k, ld) {   // d — төвүүдийн зай (R★), k = Rp/R★ → бүдгэрэлтийн хувь (тоон интеграл)
  if (d >= 1 + k) return 0; const u1 = ld ? LD[0] : 0, u2 = ld ? LD[1] : 0, NR = 10, NT = 24; let s = 0;
  for (let i = 0; i < NR; i++) { const rr = (i + 0.5) / NR * k, w = 2 * (i + 0.5) / (NR * NR) / NT; for (let j = 0; j < NT; j++) { const th = (j + 0.5) / NT * TAU, x = d + rr * Math.cos(th), y = rr * Math.sin(th), r2 = x * x + y * y; if (r2 >= 1) continue; const mu = Math.sqrt(1 - r2); s += w * (1 - u1 * (1 - mu) - u2 * (1 - mu) * (1 - mu)); } }
  return k * k * s / (1 - u1 / 3 - u2 / 6);
}
const TRS = ["hd209458b", "wasp12b", "hd189733b", "gj1214b", "t1b", "k218b", "c55e", "k22b"];
const INST = { ground: ["Газрын 1 м дуран", 2500], space: ["Сансрын жижиг дуран (Kepler/TESS)", 200], jwst: ["JWST", 40] };   // нэг уншилтын шуугиан, ppm (ойролцоо түвшин)
MODES.m02 = { title: "Экзопланет илрүүлэх транзит арга", scene: { unit: 1e6, fov: 14, clock: { jd: C.J2000, rate: 0.02, show: true }, sky: { mw: 0.5 }, ambient: 0.02 }, make(S, X) {
  let star = null, pb = null, p = PL.hd209458b, key = "", th = 0, Wh = 1, T14 = 1, lastJd = S.clock.jd, rec = null, res = null, nTr = 0, rnd = SP.rng(11), lastS = -1, done = new Set();
  const NS = 220, k = () => p.r * RE / (p.Rs * RSUN), aR = () => p.a * AUK / (p.Rs * RSUN), bb = () => +X.p.b;
  const sep = (t) => { const ph = TAU * t / (p.P * 24); return Math.hypot(aR() * Math.sin(ph), bb() * Math.cos(ph)); };
  const fl = (t) => 1 - occult(sep(t), k(), !!X.p.ld);
  S.clock.text = () => "Транзитын дундаас: " + (th >= 0 ? "+" : "−") + Math.abs(th).toFixed(2) + " ц" + (rec ? " · бичиж байна " + (rec.pass + 1) + "/" + rec.n : "");
  function geom() { const q = (1 + k()) * (1 + k()) - bb() * bb(); T14 = q > 0 ? p.P * 24 / Math.PI * Math.asin(Math.min(1, Math.sqrt(q) / aR())) : 0; Wh = Math.max(T14, p.dur * 0.6) * 1.15; S.clock.rate = (2 * Wh / 24) / (rec && rec.n > 1 ? 1.7 : 5); }
  function place() {
    if (!pb) return; const Rs = p.Rs * RSUN, z = Rs * 1.3 + pb.r0, D = S.fit(Rs * 3.3, Rs * 2.55), f = clamp((D - z) / D, 0.5, 1), ph = TAU * th / (p.P * 24);
    pb.pos.set(p.a * AUK * Math.sin(ph) * f, bb() * Rs * Math.cos(ph) * f, z); if (Math.abs(pb.r - pb.r0 * f) > pb.r0 * 1e-4) pb.setR(pb.r0 * f);
  }
  function build() {
    key = TRS.includes(X.p.sys) ? X.p.sys : TRS[0]; p = PL[key]; for (const o of [star, pb]) o?.remove(); rec = null; res = null; nTr = 0;
    const Rs = p.Rs * RSUN; X.setParam("b", p.b);
    star = S.star({ k: "star", n: p.n.replace(/ [a-z]$/, ""), r: Rs, temp: p.Ts, gain: S.lo ? 1.25 : 1.0, spots: S.lo ? 0.12 : 0.25, limb: X.p.ld ? 0.6 : 0, corona: { size: 1.7, k: 0.12, rays: 0.3 } });
    pb = S.body({ k: "pl", n: p.n, r: p.r * RE, seed: TRS.indexOf(key) + 3, amb: 0.02, ...look(p.r, p.T) }); pb.r0 = p.r * RE;
    geom(); th = -Wh; place(); X.plotClear(); S.frame({ center: [0, 0, 0], w: Rs * 3.3, h: Rs * 2.55, dir: [0, 0, 1] }, 0);
    card();
  }
  function card() {
    const r = res && res.key === key ? res : null;
    S.card("<h5>" + esc(p.n) + "</h5><table><tr><td>Од</td><td>" + fmt.num(p.Ts, 4) + " K · " + p.Rs + " R☉</td></tr><tr><td>Тойрох үе</td><td>" + fmt.num(p.P, 5) + " хоног</td></tr><tr><td>Гүн δ</td><td>" + (r ? (r.det ? (r.dep * 100).toFixed(4) + " %" : "илрээгүй") : "?") +
      "</td></tr><tr><td>R<sub>гариг</sub> = R★·√δ</td><td>" + (r && r.det ? r.rp.toFixed(2) + " R⊕" : "?") + "</td></tr></table><small>Харааны шугамын дагуух зайг шахсан; тэнгэрийн хавтгай дахь байрлал, хэмжээний харьцаа бодит.</small>");
  }
  function start(n) { rec = { n, pass: 0, sum: new Float64Array(NS), cnt: new Uint16Array(NS), inst: X.p.inst, sig: (INST[X.p.inst] || INST.ground)[1] * 1e-6 }; th = -Wh; lastS = -1; X.plotClear(); geom(); X.step(1); }
  function analyse() {
    const n = NS, f = new Float64Array(n), t = new Float64Array(n); for (let i = 0; i < n; i++) { f[i] = rec.sum[i] / Math.max(1, rec.cnt[i]); t[i] = -Wh + (i + 0.5) / n * 2 * Wh; }
    const sm = new Float64Array(n), HW = 7; for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = Math.max(0, i - HW); j <= Math.min(n - 1, i + HW); j++) { s += f[j]; c++; } sm[i] = s / c; }
    let base0 = 0, nb0 = 0; for (let i = 0; i < n; i++) if (i < n * 0.1 || i >= n * 0.9) { base0 += f[i]; nb0++; } base0 /= nb0;
    let im = 0; for (let i = HW; i < n - HW; i++) if (sm[i] < sm[im] || im < HW) im = i; const halfL = base0 - (base0 - sm[im]) / 2;
    let i1 = im, i2 = im; while (i1 > 0 && sm[i1] < halfL) i1--; while (i2 < n - 1 && sm[i2] < halfL) i2++;
    const tc = (t[i1] + t[i2]) / 2, Th = t[i2] - t[i1]; let sc = 0, nc = 0, sb = 0, nb = 0, vb = 0;
    for (let i = 0; i < n; i++) { const dtc = Math.abs(t[i] - tc); if (dtc < 0.3 * Th) { sc += f[i]; nc++; } else if (dtc > 0.78 * Th) { sb += f[i]; nb++; } }
    if (nc < 3 || nb < 6) return { key, det: false, snr: 0, dep: 0, rp: 0, Th: 0 };
    const base = sb / nb, core = sc / nc; for (let i = 0; i < n; i++) if (Math.abs(t[i] - tc) > 0.78 * Th) vb += (f[i] - base) * (f[i] - base);
    const sig = Math.sqrt(vb / Math.max(1, nb - 1)), dep = (base - core) / base, sd = sig * Math.sqrt(1 / nc + 1 / nb), snr = dep / Math.max(sd, 1e-12), det = snr >= 5 && dep > 0;
    return { key, det, snr, dep, rp: det ? p.Rs * 109.2 * Math.sqrt(dep) : 0, Th: det ? Th : 0, n: rec.n, inst: rec.inst, f, t, base };
  }
  function finish() {
    res = analyse(); const nm = (INST[res.inst || rec.inst] || INST.ground)[0], id = key + "/" + rec.inst + "/" + rec.n + "/" + X.p.ld + "/" + bb().toFixed(2); nTr += rec.n;
    if (res.f) { const pts = []; for (let i = 0; i < NS; i += 2) pts.push([+res.t[i].toFixed(3), +(((res.f[i] + res.f[i + 1]) / 2 / res.base) * 100).toFixed(4)]); X.plotSet(0, pts); const bn = []; for (let i = 0; i < NS; i += 11) { let s = 0; for (let j = 0; j < 11; j++) s += res.f[i + j]; bn.push([+res.t[i + 5].toFixed(3), +((s / 11 / res.base) * 100).toFixed(4)]); } X.plotSet(1, bn); }
    if (!done.has(id)) { done.add(id); X.row([p.n, nm + (rec.n > 1 ? " ×" + rec.n : ""), res.det ? +(res.dep * 100).toFixed(4) : "—", res.det ? +res.rp.toFixed(2) : "илрээгүй", +p.r.toFixed(2), res.det ? +res.Th.toFixed(2) : "—", +res.snr.toFixed(1), X.p.ld ? "тийм" : "үгүй"]); }
    X.note(res.det ? p.n + ": δ = " + (res.dep * 100).toFixed(3) + " % → R = " + res.rp.toFixed(2) + " R⊕ (каталог " + p.r.toFixed(2) + (X.p.ld ? "; захын харанхуйлалт гүнийг нэмэгдүүлнэ" : "") + ")" : p.n + ": дохио шуугианд дарагдлаа (S/N = " + res.snr.toFixed(1) + "). Илүү нарийн хэрэгсэл эсвэл олон транзит нугалж үз.");
    X.step(2); rec = null; geom(); card();
    if (new Set([...done].map((s) => s.split("/")[0])).size >= 4) { X.step(4); X.result("Транзитын гүн <b>δ ≈ (R<sub>гариг</sub> / R★)²</b>: халуун Бархасбадь Нар төст одыг ≈ 1.5 %, харин супер-Дэлхий 55 Cancri e ердөө 0.04 %-иар бүдгэрүүлнэ — газрын дурангаар илрэхгүй, сансрын дуран эсвэл олон транзитыг нугалж нийлүүлэх хэрэгтэй. Жижиг улаан одой (TRAPPIST-1, GJ 1214)-ын өмнө жижиг гариг ч гүн транзит өгнө. Захын харанхуйлалт нь муруйн ёроолыг дугуйруулж, төвөөр өнгөрөх транзитыг (R/R★)²-аас гүн болгоно."); }
  }
  return {
    goal: "Гариг одныхоо өмнүүр өнгөрөхөд одны гэрэл багахан бүдгэрнэ. Энэ <b>транзитын гэрлийн муруй</b>-г фотометрээр бичиж, <b>гүн δ</b>-ээс гаригийн радиус, муруйн өргөнөөс транзитын үргэлжлэх хугацааг хэмжинэ. Хэрэгслийн шуугиан жижиг гаригийг хэрхэн нууж, нугалалт хэрхэн тусалдгийг үзнэ.",
    kit: ["Бодит транзитын системүүд (NASA Exoplanet Archive)", "Захын харанхуйлалттай одны диск, гаригийн сүүдэр дүрс", "Фотометр: газрын 1 м дуран (≈ 2500 ppm), сансрын дуран (≈ 200 ppm), JWST (≈ 40 ppm)", "Гэрлийн муруйн график, нугалах (олон транзит дундажлах) горим"],
    theory: "Гүн <b>δ = ΔF / F ≈ (R<sub>г</sub> / R★)²</b> → R<sub>г</sub> = R★·√δ. Бархасбадь–Нар: 1 %, Дэлхий–Нар: 0.0084 % (84 ppm).<br>Үргэлжлэх хугацаа T ≈ (P / π)·arcsin[ √((1 + k)² − b²) / (a / R★) ], k = R<sub>г</sub>/R★, <b>b</b> — мөргөлтийн параметр (гариг одны төвөөс хэр зайтай өнгөрөх).<br><b>Захын харанхуйлалт:</b> одны дискний зах төвөөсөө бүдэг, I(μ) = 1 − u₁(1−μ) − u₂(1−μ)². Тиймээс муруйн ёроол хавтгай биш дугуй; төвөөр өнгөрөхөд δ > k².<br>N транзитыг нугалж дундажлахад шуугиан √N дахин буурна. Илрүүлэх нөхцөл: S/N = δ / σ<sub>δ</sub> ≥ 5.",
    safety: "Харааны шугамын дагуух зайг шахсан (гариг одны яг урд байрлана); тэнгэрийн хавтгай дахь зам, хэмжээний харьцаа, хугацаа бодит. Транзитын хооронд цагийг алгасна. Шуугианы түвшин ойролцоо; одны толбо, агаарын тогтворгүй байдлыг тооцоогүй.",
    steps: ["Системээ сонгож гариг одны дискийг хэрхэн гатлахыг ажигла.", "Хэрэгслээ сонгоод «Транзитыг бичих» товчийг дар: гэрлийн муруй зурагдана.", "Хүснэгтээс хэмжсэн гүн, R = R★·√δ ба каталогийн радиусыг харьцуул.", "55 Cancri e, Kepler-22 b-г газрын дурангаар бичээд, дараа нь «4 транзит нугалах» болон сансрын дурангаар давт.", "b-г өөрчилж, захын харанхуйлалтыг унтрааж муруйн хэлбэр хэрхэн өөрчлөгдөхийг тайлбарла."],
    params: [
      { k: "sys", n: "Систем", opts: TRS.map((q) => [q, PL[q].n]), v: TRS[0] },
      { k: "inst", n: "Хэрэгсэл", opts: Object.keys(INST).map((q) => [q, INST[q][0]]), v: "ground" },
      { k: "b", n: "Мөргөлтийн параметр b", min: 0, max: 0.95, step: 0.01, v: 0.5 },
      { k: "ld", n: "Захын харанхуйлалт", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Транзитыг бичих", pri: true, icon: "rec" }, { k: "stack", n: "4 транзит нугалах", icon: "shuffle" }],
    chart: { x: "Транзитын дундаас, цаг", y: "Харьцангуй гэрэлтэлт, %", type: "line", series: [{ n: "Фотометр", c: "#93c5fd" }, { n: "Дундажласан", c: "#e11d48" }] },
    cols: ["Гариг", "Хэрэгсэл", "Гүн δ, %", "R = R★√δ, R⊕", "Каталог R, R⊕", "Хугацаа, ц", "S/N", "Захын харанх."],
    reset() { done = new Set(); rnd = SP.rng(11); build(); lastJd = S.clock.jd; },
    onParam(kk, v) { if (kk === "sys") { build(); lastJd = S.clock.jd; X.step(0); } else if (kk === "b") { rec = null; geom(); th = -Wh; X.plotClear(); } else if (kk === "ld") { if (star) star.u.uLimb.value = v ? 0.6 : 0; rec = null; X.step(4); } },
    onAction(kk) { if (kk === "stack") { if (rec && rec.n === 1 && rec.pass === 0) { rec.n = 4; geom(); } else start(4); X.step(3); } else start(1); },
    tick() {
      const jd = S.clock.jd; let dh = clamp((jd - lastJd) * 24, 0, 4 * Wh); lastJd = jd; if (!pb) return;
      while (dh > 0) {
        const st = Math.min(dh, 2 * Wh / NS); dh -= st; th += st;
        if (rec) { const i = Math.floor((th + Wh) / (2 * Wh) * NS); if (i !== lastS && i >= 0 && i < NS) { lastS = i; const v = fl(-Wh + (i + 0.5) / NS * 2 * Wh) + gz(rnd) * rec.sig; rec.sum[i] += v; rec.cnt[i]++; if (rec.n === 1 || rec.pass === 0) X.plot(0, +(th).toFixed(3), +(v * 100).toFixed(4)); } }
        if (th >= Wh) { th = -Wh; lastS = -1; if (rec) { rec.pass++; if (rec.pass >= rec.n) finish(); } else nTr++; }
      }
      place();
    },
    read() { const f = fl(th); return [["Гэрэлтэлт (загвар)", (f * 100).toFixed(4), "%"], ["(R/R★)²", (k() * k() * 100).toFixed(4), "%"], ["a / R★", fmt.num(aR(), 3)], ["Транзит T₁₄", T14 ? T14.toFixed(2) : "—", "ц"], ["Хэмжсэн гүн", res && res.key === key && res.det ? (res.dep * 100).toFixed(4) : "—", "%"]]; },
    busy: () => !!rec, snap: () => ({ th }), load(s) { if (s && Number.isFinite(s.th)) th = clamp(s.th, -Wh, Wh); },
  };
} };

/* ======================= m03 — Радиал хурдны арга ======================= */
// K, P, e, ω — NASA Exoplanet Archive (pscomppars). Спектрографын нэг хэмжилтийн нарийвчлал (ойролцоо): ELODIE ≈ 13 м/с (Mayor & Queloz 1995, Nature 378, 355),
// HARPS ≈ 1 м/с, ESPRESSO ≈ 0.3 м/с. Дэлхий–Нар: K = 0.0895 м/с (тооцсон).
const RVS = ["peg51b", "hd209458b", "hd189733b", "hd80606b", "gj436b", "c55e", "proxb", "earth"];
const SPG = { elodie: ["ELODIE (1995), ±13 м/с", 13], harps: ["HARPS, ±1 м/с", 1], espresso: ["ESPRESSO, ±0.3 м/с", 0.3] };
const FRA = [[393.4, 0.9], [396.8, 0.9], [430.8, 0.6], [486.1, 0.8], [517.3, 0.6], [527.0, 0.5], [589.3, 0.85], [656.3, 0.9]];   // Фраунгоферын шугамууд, нм
MODES.m03 = { title: "Радиал хурдны арга", scene: { unit: 1e9, clock: { jd: C.J2000, rate: 0.7, show: true }, sky: { mw: 0.5 }, ambient: 0.03 }, make(S, X) {
  const T = S.T; let star = null, pb = null, orbP = null, orbS = null, p = PL.peg51b, key = "", t = 0, lastJd = S.clock.jd, A = 1, wob = 0.1, run = null, pend = false, fit = null, cv = null, lastPx = 99, done = new Set(), rnd = SP.rng(5);
  let tt = [], vv = [];
  const sp = new T.Vector3(), pp = new T.Vector3(), a1 = new T.Vector3(), a2 = new T.Vector3(), o1 = new T.Vector3(), o2 = new T.Vector3();
  let arrV = null; const arrE = S.arrow([0, 0, 0], [1, 0, 0], { color: "#e2e8f0", head: 3 });
  const mE = S.mark(() => o2, "Дэлхий рүү (ажиглагч)", { color: "#e2e8f0" }), mB = S.mark(() => (star ? o1.set(0, 0, star.r * 2.3) : null), "массын төв", { color: "#fde68a" }), mV = S.mark(() => (star ? o3.copy(a1).setY(a1.y + star.r * 0.5) : null), "", { color: "#fecaca" }), o3 = new T.Vector3(); let lastV = 1e9;
  const w = () => ((p.w || 0) * D2R), ecc = () => p.e || 0;
  S.clock.text = () => "t = " + t.toFixed(2) + " хоног · фаз " + (((t / p.P) % 1 + 1) % 1).toFixed(2);
  // оддын байрлал (томруулсан савлалт), гаригийн байрлал; буцаах нь v_r (м/с): ажиглагч +X талд, холдох чиглэл −X
  function kep(tm) { const M = TAU * tm / p.P, e = ecc(), E = SP.keplerE(((M % TAU) + TAU) % TAU, e), nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)); return { nu, rr: 1 - e * Math.cos(E) }; }
  const vr = (tm) => { const q = kep(tm); return p.K * (Math.cos(q.nu + w()) + ecc() * Math.cos(w())); };
  function place() { const q = kep(t), u = q.nu + w(), a = p.a * AUK / 1e3, cx = -Math.sin(u), cz = Math.cos(u); sp.set(cx, 0, cz).multiplyScalar(wob * q.rr); pp.set(cx, 0, cz).multiplyScalar(-a * q.rr); if (star) { star.pos.copy(sp); pb.pos.copy(pp); } }
  function build() {
    key = RVS.includes(X.p.sys) ? X.p.sys : RVS[0]; p = key === "earth" ? EARTH : PL[key]; for (const o of [star, pb, orbP, orbS]) o?.remove(); tt = []; vv = []; run = null; pend = false; fit = null; X.plotClear();
    const a = p.a * AUK / 1e3, e = ecc(), rs = Math.max(p.Rs * RSUN / 1e3, 0.085 * a), rp = Math.max(p.r * RE / 1e3, 0.032 * a); A = a * (1 + e); wob = rs * 0.75; if (arrV) { arrV.obj.parent?.remove(arrV.obj); arrV.mat.dispose(); } arrV = S.arrow([0, 0, 0], [1, 0, 0], { color: "#ef4444", head: 3, width: A * 0.012 });
    star = S.star({ k: "star", n: key === "earth" ? "Нар" : p.n.replace(/ [a-z]$/, ""), r: rs, temp: p.Ts, gain: S.lo ? 1.6 : 1.05, spots: S.lo ? 0.12 : 0.3, corona: { size: 2.2, k: 0.16, rays: 0.4 } });
    pb = key === "earth" ? S.planet("earth", { r: rp, n: "Дэлхий" }) : S.body({ k: "pl", n: p.n, r: rp, seed: RVS.indexOf(key) + 2, ...look(p.r, p.T) });
    const path = (sc) => (u) => { const E = u * TAU, x = Math.cos(E) - e, y = Math.sqrt(1 - e * e) * Math.sin(E), nu = Math.atan2(y, x), r = Math.hypot(x, y), uu = nu + w(); return [-Math.sin(uu) * r * sc, 0, Math.cos(uu) * r * sc]; };
    orbP = S.orbit({ at: path(-a), color: "#9fb3c8", opacity: 0.6, n: 256 }); orbS = S.orbit({ at: path(wob), color: "#fde68a", opacity: 0.8, n: 128 });
    arrE.set([A * 1.12, 0, 0], [A * 1.5, 0, 0]); o2.set(A * 1.3, A * 0.09, 0);
    t = 0; place(); S.clock.rate = p.P / 7; lastJd = S.clock.jd;
    S.frame({ center: [A * 0.12, 0, 0], w: A * 3.1, h: A * 1.7, dir: [0, 0.74, 0.67] }, 0);
    cv = cardCanvas(S, "<h5>" + esc(star.n) + " — спектр</h5><table><tr><td>Одны масс</td><td>" + p.Ms + " M☉</td></tr><tr><td>Гариг</td><td>" + esc(key === "earth" ? "Дэлхий" : p.n) + "</td></tr></table><small>Шингээлтийн шугамын шилжилтийг " + fmt.sci(shiftK(), 2) + " дахин томруулж үзүүлэв. Одны савлалт, биетүүдийн хэмжээ мөн томруулсан.</small>", 280, 58); lastPx = 99; spectrum();
  }
  const PXK = 9, shiftK = () => PXK / 280 * 300 / 500 * C.c / Math.max(p.K, 1e-3);   // K хурд ≈ 9 пиксел шилжилт болох томруулалт
  function spectrum() {
    if (!cv) return; const v = vr(t), px = v / Math.max(p.K, 1e-6) * PXK; if (Math.abs(px - lastPx) < 0.25) return; lastPx = px;
    const c = cv.getContext("2d"), W = cv.width, H = cv.height, g = c.createLinearGradient(0, 0, W, 0); for (const [s, col] of [[0, "#5b2a9e"], [0.17, "#2b4bd8"], [0.36, "#18b6c9"], [0.5, "#2fbf4a"], [0.66, "#e9d93a"], [0.8, "#f08a24"], [1, "#c8201c"]]) g.addColorStop(s, col);
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.fillStyle = g; c.fillRect(0, 12, W, H - 24);
    for (const [nm, dp] of FRA) { const x0 = (nm - 380) / 300 * W; c.fillStyle = "rgba(255,255,255,.75)"; c.fillRect(x0 - 0.5, 2, 1, 9); c.fillRect(x0 - 0.5, H - 11, 1, 9); c.fillStyle = "rgba(5,8,16," + dp + ")"; c.fillRect(x0 + px - 1.4, 12, 2.8, H - 24); }
  }
  function measure() { if (tt.length >= 90) return; const v = vr(t) + gz(rnd) * (SPG[X.p.spec] || SPG.elodie)[1]; tt.push(t); vv.push(v); X.plot(1, +t.toFixed(3), +v.toFixed(2)); X.step(1); }
  // Кеплерийн муруйн тохируулга: e, ω-г урт хугацааны кампанит ажлаас мэдэгдэж байгаа гэж үзээд P ба фазыг сараалжаар, γ ба K-г хамгийн бага квадратаар олно
  function doFit() {
    const n = tt.length; if (n < 8) { X.note("Тохируулахад дор хаяж 8 хэмжилт хэрэгтэй (одоо " + n + "). «24 шөнийн цуврал» товчийг дар."); return; }
    const e = ecc(), NT = 240, shape = new Float64Array(NT); for (let i = 0; i < NT; i++) { const M = i / NT * TAU, E = SP.keplerE(M, e), nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)); shape[i] = Math.cos(nu + w()) + e * Math.cos(w()); }
    let best = null; const sig = (SPG[X.p.spec] || SPG.elodie)[1];
    for (let ip = 0; ip < 161; ip++) { const P = p.P * (0.8 + ip * 0.0025); for (let it = 0; it < 60; it++) { const t0 = it / 60 * P; let sg = 0, sgg = 0, sv = 0, sgv = 0;
        for (let i = 0; i < n; i++) { const ph = (((tt[i] - t0) / P) % 1 + 1) % 1, g = shape[Math.floor(ph * NT) % NT]; sg += g; sgg += g * g; sv += vv[i]; sgv += g * vv[i]; }
        const den = n * sgg - sg * sg; if (Math.abs(den) < 1e-9) continue; const K = (n * sgv - sg * sv) / den, gam = (sv - K * sg) / n; if (K <= 0) continue; let chi = 0;
        for (let i = 0; i < n; i++) { const ph = (((tt[i] - t0) / P) % 1 + 1) % 1, r = vv[i] - gam - K * shape[Math.floor(ph * NT) % NT]; chi += r * r; }
        if (!best || chi < best.chi) best = { chi, K, gam, P, t0, sK: sig * Math.sqrt(n / den) }; } }
    if (!best) { X.note("Тохируулга нийлсэнгүй."); return; }
    const snr = best.K / best.sK, det = snr >= 5 && best.chi / n < 9 * sig * sig + 1e-9;
    const msini = best.K * Math.sqrt(1 - e * e) * Math.cbrt(best.P * 86400 / (TAU * C.G)) * Math.pow(p.Ms * C.Msun, 2 / 3);   // кг
    fit = { ...best, det, snr, msini }; const pts = [], tA = Math.min(...tt), tB = Math.max(...tt);
    if (det) for (let i = 0; i <= 90; i++) { const tm = tA + (tB - tA) * i / 90, ph = (((tm - best.t0) / best.P) % 1 + 1) % 1; pts.push([+tm.toFixed(3), +(best.gam + best.K * shape[Math.floor(ph * NT) % NT]).toFixed(2)]); }
    X.plotSet(0, pts); const id = key + "/" + X.p.spec;
    if (!done.has(id)) { done.add(id); const mj = msini / C.Mjup, me = msini / C.Mearth; X.row([key === "earth" ? "Дэлхий–Нар" : p.n, (SPG[X.p.spec] || SPG.elodie)[0].split(",")[0], n, det ? +best.P.toPrecision(5) : "—", det ? +best.K.toPrecision(3) + " ± " + +best.sK.toPrecision(2) : "< " + +(5 * best.sK).toPrecision(2), det ? (mj >= 0.1 ? +mj.toPrecision(3) + " M♃" : +me.toPrecision(3) + " M⊕") : "илрээгүй", +snr.toFixed(1)]); }
    X.note(det ? "K = " + best.K.toPrecision(3) + " м/с, P = " + best.P.toPrecision(5) + " хоног → m·sin i = " + (msini / C.Mjup >= 0.1 ? (msini / C.Mjup).toPrecision(3) + " M♃" : (msini / C.Mearth).toPrecision(3) + " M⊕") : "Дохио шуугианаас ялгарсангүй (K/σ = " + snr.toFixed(1) + "). Илүү нарийн спектрограф сонго.");
    X.step(3); if (done.size >= 4) { X.step(4); X.result("Одны спектрийн шугам тогтмол үеээр улаан, хөх рүү ээлжлэн шилжинэ: од ба гариг <b>нийтийн массын төвөө</b> тойрно. Хурдны далайц <b>K</b> нь гаригийн масстай пропорциональ, зайнаас урвуу хамааралтай тул ойр, хүнд «халуун Бархасбадь»-ууд (51 Peg b: 56 м/с) түрүүлж нээгдсэн. Проксима b-д 1 м/с, Дэлхий–Нарт 9 см/с нарийвчлал хэрэгтэй. Арга нь зөвхөн <b>m·sin i</b>-г өгнө — жинхэнэ массыг транзитын хазайлттай хослуулж олно. HD 80606 b-ийн хурц оргилтой муруй — маш сунасан (e = 0.93) тойрог замын шинж."); }
  }
  return {
    goal: "Гариг одоо таталцлаараа «савлуулна». Одны спектрийн шугамын <b>Доплер шилжилт</b>-ээс харааны шугамын дагуух хурд v<sub>r</sub>-ийг шөнө бүр хэмжиж, хурдны муруйн үе <b>P</b>, далайц <b>K</b>-аас гаригийн доод масс <b>m·sin i</b>-г тодорхойлно.",
    kit: ["Од–гаригийн систем: нийтийн массын төвөө тойрох хөдөлгөөн (одны савлалтыг томруулсан)", "Спектрограф: ELODIE (±13 м/с), HARPS (±1 м/с), ESPRESSO (±0.3 м/с)", "Спектрийн шингээлтийн шугам (шилжилтийг томруулж үзүүлнэ)", "Хурдны муруй ба Кеплерийн тохируулга"],
    theory: "Доплер шилжилт: <b>Δλ / λ = v<sub>r</sub> / c</b>. 50 м/с хурдад шугам ердөө 1.7×10⁻⁷ хувиар шилжинэ.<br>Хурдны муруй: v<sub>r</sub>(t) = γ + K·[cos(ν + ω) + e·cos ω], ν — жинхэнэ аномали. Тойрог (e = 0) замд синусоид.<br>Далайцаас: <b>m·sin i = K·√(1 − e²)·(P / 2πG)<sup>1/3</sup>·M★<sup>2/3</sup></b> (m ≪ M★).<br>i — тойрог замын хазайлт; i үл мэдэгдэх тул зөвхөн <b>доод масс</b> гарна. Илрүүлэх нөхцөл: K нь хэмжилтийн алдаанаас хангалттай их (K/σ<sub>K</sub> ≥ 5).",
    safety: "Одны савлалт, од ба гаригийн хэмжээ, спектрийн шилжилтийг томруулсан (картад бичсэн). Тохируулгад e, ω-г мэдэгдэж байгаа гэж авсан. Одны идэвхжил (толбо, лугшилт)-ийн шуугианыг тооцоогүй — бодит байдалд энэ нь 1 м/с-ээс доош хэмжилтийн гол саад.",
    steps: ["Системээ сонгож од массын төвөө тойрон савлахыг, спектрийн шугам шилжихийг ажигла.", "Спектрографаа сонгоод «24 шөнийн цуврал» товчоор хурдыг хэмжүүл (эсвэл «Спектр авах»-аар нэг нэгээр).", "«Муруй тохируулах» товчийг дарж P, K, m·sin i-г ол.", "51 Peg b, Проксима b, Дэлхий–Нарыг ELODIE болон ESPRESSO-гоор харьцуул.", "HD 80606 b-ийн муруйн хэлбэрийг тойрог замтай нь холбож тайлбарла."],
    params: [
      { k: "sys", n: "Систем", opts: RVS.map((q) => [q, q === "earth" ? "Дэлхий–Нар (харьцуулах)" : PL[q].n]), v: RVS[0] },
      { k: "spec", n: "Спектрограф", opts: Object.keys(SPG).map((q) => [q, SPG[q][0]]), v: "elodie" },
    ],
    actions: [{ k: "run", n: "24 шөнийн цуврал", pri: true, icon: "play" }, { k: "obs", n: "Спектр авах", icon: "plus" }, { k: "fit", n: "Муруй тохируулах", pri: true, icon: "check" }],
    chart: { x: "Хугацаа, хоног", y: "Радиал хурд, м/с", type: "scatter", series: [{ n: "Тохируулга", c: "#94a3b8" }, { n: "Хэмжилт", c: "#e11d48" }] },
    cols: ["Систем", "Спектрограф", "Хэмжилт", "P, хоног", "K, м/с", "m·sin i", "K / σ"],
    reset() { done = new Set(); rnd = SP.rng(5); build(); },
    onParam(k) { if (k === "sys") { build(); X.step(0); } else { tt = []; vv = []; run = null; pend = false; fit = null; X.plotClear(); } },
    onAction(k) {
      if (k === "obs") { measure(); return; }
      if (k === "fit") { if (run) { pend = true; X.note("Цуврал дуусмагц тохируулна."); } else doFit(); return; }
      tt = []; vv = []; fit = null; X.plotClear(); const times = []; for (let i = 0; i < 24; i++) times.push(t + (i + 0.15 + 0.7 * rnd()) / 24 * 3.1 * p.P); run = { times, i: 0 }; S.clock.rate = 3.1 * p.P / 6;
    },
    tick() {
      const jd = S.clock.jd; let d = jd - lastJd; lastJd = jd; if (!star) return; d = clamp(d, 0, 4 * p.P);
      if (run) { while (run && d > 0) { const nx = run.times[run.i]; if (t + d >= nx) { d -= nx - t; t = nx; measure(); run.i++; if (run.i >= run.times.length) { run = null; S.clock.rate = p.P / 7; X.step(2); if (pend) { pend = false; doFit(); } } } else { t += d; d = 0; } } }
      t += d; place();
      const v = vr(t), len = (v / Math.max(p.K, 1e-6)) * A * 0.3; a1.copy(sp); a1.y += star.r * 1.7; a2.copy(a1); a2.x -= len || 1e-6; arrV.set(a1, a2); arrV.mat.color.set(v >= 0 ? "#ef4444" : "#3b82f6");
      if (Math.abs(v - lastV) > Math.max(p.K, 0.01) * 0.02) { lastV = v; mV.set("v = " + (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(p.K < 5 ? 2 : 1) + " м/с"); }
      spectrum();
    },
    read() { const v = vr(t); return [["Радиал хурд v", (v >= 0 ? "+" : "") + v.toFixed(Math.abs(p.K) < 5 ? 3 : 1), "м/с"], ["Чиглэл", v >= 0 ? "холдож буй" : "ойртож буй"], ["Δλ (589.3 нм-д)", (589.3e3 * v / C.c).toFixed(Math.abs(p.K) < 5 ? 5 : 3), "пм"], ["Хэмжилтийн тоо", tt.length], ["K (тохируулга)", fit && fit.det ? fit.K.toPrecision(3) : "—", "м/с"]]; },
    busy: () => !!run, snap: () => ({ t }), load(s) { if (s && Number.isFinite(s.t)) t = s.t; },
  };
} };

/* ======================= m04 — Шууд дүрслэлийн арга ======================= */
// Системүүд: NASA Exoplanet Archive (pscomppars): d пк, одны T, R☉, M☉; гариг: [нэр, a а.н., T K (архивын утга, ойролцоо), R (R⊕)].
// Нар–Бархасбадь/Дэлхий (10 пк-ээс): Бархасбадийн T_eff ≈ 125 K, Дэлхий 255 K; ойсон гэрэл: геометрийн альбедо 0.5 / 0.3 (NASA fact sheet-ийн ойролцоо).
const IMG = {
  hr8799: { n: "HR 8799", d: 41.2441, Ts: 7205, Rs: 1.49, Ms: 1.5, disc: [95, 180], pl: [["e", 16.4, 1150, 13.1, 0], ["d", 24, 1300, 13, 0], ["c", 38, 1200, 13, 0], ["b", 68, 1200, 13, 0]] },
  betpic: { n: "β Pictoris", d: 19.7442, Ts: 8039, Rs: 1.544, Ms: 1.789, disc: [45, 110], pl: [["b", 10.07, 1612, 18.5, 0]] },
  aflep: { n: "AF Leporis", d: 26.8564, Ts: 6140, Rs: 1.25, Ms: 1.218, disc: [40, 60], pl: [["b", 8.996, 1400, 13, 0]] },
  pds70: { n: "PDS 70", d: 113.064, Ts: 4109, Rs: 1.26, Ms: 0.982, disc: [54, 110], pl: [["b", 20.8, 1392, 22, 0], ["c", 34.3, 1054, 22.2, 0]] },
  sun: { n: "Нар (10 пк зайнаас)", d: 10, Ts: 5772, Rs: 1, Ms: 1, disc: null, pl: [["Дэлхий", 1, 255, 1, 0.3], ["Бархасбадь", 5.203, 125, 11.21, 0.5]] },
};
const TEL = { vlt: ["VLT 8.2 м + AO (газар)", 8.2, 1], jwst: ["JWST 6.5 м (сансар)", 6.5, 0], hst: ["Хаббл 2.4 м (сансар)", 2.4, 0], elt: ["ELT 39 м + AO (газар)", 39, 1] };
const planckR = (lam, T1, T2) => Math.expm1(C.h * C.c / (lam * 1e-6 * C.k * T2)) / Math.expm1(C.h * C.c / (lam * 1e-6 * C.k * T1));   // B_λ(T1) / B_λ(T2)
MODES.m04 = { title: "Шууд дүрслэлийн арга", scene: { unit: C.AU, clock: { jd: C.J2000, rate: 365.25 * 3, show: true }, sky: { mw: 0.5 }, ambient: 0.05 }, make(S, X) {
  const T = S.T; let sys = IMG.hr8799, key = "", star = null, pls = [], orbs = [], belt = null, bg = new T.Group(), t = 0, lastJd = S.clock.jd, cv = null, shot = null, done = new Set(), nShot = 0;
  S.root.add(bg); belt = S.belt({ n: S.lo ? 2600 : 8000, rIn: 1, rOut: 1.9, thick: 0.03, color: "#d8b48c", size: 0.012, parent: bg, gain: 1.7, floor: 1, v: 0.2, seed: 7 });
  // тоосон бүс: kit-ийн цэгэн бүс дангаараа бараг харагддаггүй тул одны гэрлийг сарниулах тоосны цагираг (процедур шэйдер: 1/r² гэрэлтүүлэг, бөөгнөрөл, нарийн цагирагууд) нэмнэ
  const du = { uCol: { value: S.col("#d8b48c") }, uOut: { value: 1.9 }, uGain: { value: S.q === "hi" ? 0.3 : 0.38 } };
  const dust = new T.Mesh(new T.RingGeometry(0.8, 2.9, 160, 1), new T.ShaderMaterial({ uniforms: du, defines: { OCT: S.lo ? 3 : 4 }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
    vertexShader: "varying vec3 vO; void main(){ vO = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec3 uCol; uniform float uOut; uniform float uGain; varying vec3 vO;\n" + SP.GLSL.NOISE + `
void main(){ float r = length(vO.xy);
  float prof = smoothstep(0.84, 1.12, r) * (1.0 - smoothstep(uOut * 0.78, uOut * 1.14, r));
  float fall = pow(1.0 / max(r, 0.9), 1.6);
  vec3 q = vec3(vO.xy * 2.2, 0.0); float n = fbm(q + 0.8 * vnoise(q * 2.0 + 3.0));
  float rings = 0.93 + 0.07 * sin(r * 38.0 + 4.0 * vnoise(vec3(vO.xy * 1.7, 4.0)));
  float gr = 0.72 + 0.56 * vnoise(vec3(vO.xy * 70.0, 1.0));
  float I = prof * fall * (0.35 + 1.1 * n * n) * rings * gr;
  gl_FragColor = vec4(mix(uCol, vec3(1.0, 0.86, 0.7), 0.35 * n) * I * uGain, 1.0);` + SP.GLSL.END + "}" }));
  dust.rotation.x = -Math.PI / 2; dust.renderOrder = 5; dust.frustumCulled = false; bg.add(dust);
  S.clock.text = () => "Ажиглалтын он: " + (2008 + t).toFixed(1);
  const per = (a) => Math.sqrt(a * a * a / sys.Ms), aout = () => sys.pl[sys.pl.length - 1][1];
  const ang = (i) => 0.9 + i * 2.3 + TAU * t / per(sys.pl[i][1]);
  // гаригийн контраст: дулааны цацраг + ойсон гэрэл (квадратур, Ламбертын фаз ≈ 0.32)
  function contrast(pl, lam) { const k2 = Math.pow(pl[3] * RE / (sys.Rs * RSUN), 2), th = k2 * planckR(lam, pl[2], sys.Ts), rf = pl[4] ? pl[4] * 0.32 * Math.pow(pl[3] * RE / (pl[1] * AUK), 2) : 0; return th + rf; }
  // 5σ илрүүлэлтийн хязгаар (хялбарчилсан загвар): дифракцийн далавч 0.041/n³ (Эйригийн дугтуйвч), газрын дуранд AO-ийн үлдэгдэл цагираг; коронограф дифракцийг 100, ADI боловсруулалт үлдэгдэл толбыг 300 дахин бууруулна
  function raw(n) { const tel = TEL[X.p.tel] || TEL.vlt, dif = Math.min(1, 0.041 / (n * n * n + 0.041)) * (X.p.cor ? 0.01 : 1), halo = tel[2] ? 3e-3 / (1 + (n / 4) * (n / 4)) * (X.p.cor ? 0.3 : 1) : 0; return dif + halo; }
  const lamD = () => 0.2063 * +X.p.lam / (TEL[X.p.tel] || TEL.vlt)[1];   // λ/D, нуман секунд
  const IWA = () => (X.p.cor ? 2.5 : 0.8);
  const lim = (th) => { const n = th / lamD(); return n < IWA() ? 1 : 5 * raw(n) / (X.p.adi ? 300 : 1); };
  function build() {
    key = IMG[X.p.sys] ? X.p.sys : "hr8799"; sys = IMG[key]; for (const o of [star, ...pls, ...orbs]) o?.remove?.(); for (const o of orbs) drop(o); pls = []; orbs = []; shot = null; t = 0;
    const ao = aout(), young = key !== "sun";
    star = S.star({ k: "star", n: sys.n.split(" (")[0], r: ao * 0.05, temp: sys.Ts, gain: S.lo ? 1.6 : 1.15, spots: 0.25, corona: { size: 3.2, k: 0.3, rays: 0.6 } });
    sys.pl.forEach((pl, i) => { const b = young ? S.body({ k: "p" + i, n: sys.n + " " + pl[0], r: ao * 0.034, proc: "gas", colors: ["#8a3418", "#c25a24", "#4a1a0e", "#ffc070"], pp: [1, 0.07, 10, 0.4], atm: ["#ff7a3a", 0.9, 0.04], amb: 0.7, seed: i * 5 + 1 }) : S.planet(i ? "jupiter" : "earth", { r: ao * (i ? 0.03 : 0.016) });
      if (young) S.glow(b, { size: ao * 0.11, color: "#ff5a1e", k: 0.22, fall: 3 }); pls.push(b); orbs.push(S.circle(pl[1], { color: "#8ea3c0", opacity: 0.45, n: 200 })); });
    bg.visible = !!sys.disc; if (sys.disc) { bg.scale.setScalar(sys.disc[0]); du.uOut.value = sys.disc[1] / sys.disc[0]; }
    place(); S.clock.rate = 365.25 * per(sys.pl[0][1]) / 40; lastJd = S.clock.jd;
    const fw = sys.disc ? Math.min(Math.max(ao * 2.9, sys.disc[0] * 3.7), ao * 6) : ao * 2.9; S.frame({ center: [0, 0, 0], w: fw, h: fw * 0.72, dir: [0, 0.82, 0.57] }, 0);
    X.chartCfg({ series: [{ n: "5σ хязгаар", c: "#e11d48" }, ...sys.pl.map((pl, i) => ({ n: pl[0], c: ["#2563eb", "#16a34a", "#d97706", "#7c3aed"][i] }))] });
    cv = cardCanvas(S, "<h5>" + esc(sys.n) + " — детекторын зураг</h5><small id='exoImgCap'>«Зураг авах» товчийг дар.</small>", 200, 200); blank(); curve();
  }
  function place() { sys.pl.forEach((pl, i) => { const a = ang(i); pls[i].pos.set(pl[1] * Math.cos(a), 0, -pl[1] * Math.sin(a)); pls[i].spin(t * 40); }); }
  function blank() { const c = cv.getContext("2d"); c.fillStyle = "#05070c"; c.fillRect(0, 0, 200, 200); c.fillStyle = "#64748b"; c.font = "12px system-ui, sans-serif"; c.textAlign = "center"; c.fillText("зураг аваагүй", 100, 104); }
  function curve() { const pts = [], th1 = aout() / sys.d * 1.6; for (let i = 0; i <= 60; i++) { const th = 0.01 * Math.pow(th1 / 0.01, i / 60), l = lim(th); if (l < 1) pts.push([+th.toPrecision(3), +l.toPrecision(3)]); } X.plotSet(0, pts); sys.pl.forEach((pl, i) => X.plotSet(1 + i, [[+(pl[1] / sys.d).toPrecision(3), +contrast(pl, +X.p.lam).toPrecision(3)]])); }
  function shoot() {
    const lam = +X.p.lam, ld = lamD(), half = aout() / sys.d * 1.4, N = 200, c = cv.getContext("2d"), im = c.createImageData(N, N), px = 2 * half / N, cell = Math.max(1, Math.round(ld / px)), rn = SP.rng(101 + nShot++), adi = !!X.p.adi, iwa = IWA();
    const cs = sys.pl.map((pl, i) => { const a = ang(i), th = pl[1] / sys.d; return { x: th * Math.cos(a), y: th * Math.sin(a), th, c: contrast(pl, lam), n: th / ld }; });
    const sp = new Float32Array(Math.ceil(N / cell + 1) ** 2), nc = Math.ceil(N / cell + 1); for (let i = 0; i < sp.length; i++) sp[i] = adi ? Math.abs(gz(rn)) : 0.35 + 1.3 * rn();
    const hi = Math.log10(Math.max(raw(iwa + 0.5) / (adi ? 300 : 1) * 3, ...cs.map((q) => q.c))), lo = Math.min(hi - 2.2, Math.log10(raw(half / ld) / (adi ? 300 : 1) * 0.25));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5 - N / 2) * px, y = (N / 2 - j - 0.5) * px, r = Math.hypot(x, y), n = r / ld, o = (j * N + i) * 4; let I = 0;
      if (n >= iwa) { I = raw(n) * (0.55 + 0.45 * Math.cos(Math.PI * n) ** 2) / (adi ? 300 : 1) * sp[Math.floor(j / cell) * nc + Math.floor(i / cell)]; for (const q of cs) { const dd = ((x - q.x) ** 2 + (y - q.y) ** 2) / (0.3 * ld * ld + px * px); if (dd < 12) I += q.c * Math.exp(-dd); } }
      else if (!X.p.cor) I = 1;
      const v = I > 0 ? clamp((Math.log10(I) - lo) / (hi - lo), 0, 1) : 0; im.data[o] = 255 * Math.min(1, Math.pow(v, 0.7) * 1.25); im.data[o + 1] = 255 * Math.pow(v, 1.5); im.data[o + 2] = 255 * Math.pow(v, 3.2) + 14 * (1 - v); im.data[o + 3] = 255;
    }
    c.putImageData(im, 0, 0); c.lineWidth = 1; c.font = "11px system-ui, sans-serif"; c.textAlign = "left";
    if (X.p.cor) { c.strokeStyle = "#475569"; c.beginPath(); c.arc(N / 2, N / 2, Math.max(2, iwa * ld / px), 0, 7); c.stroke(); }
    const tn = (TEL[X.p.tel] || TEL.vlt)[0].split(" (")[0], cfg = key + "/" + X.p.tel + "/" + lam + "/" + (X.p.cor ? 1 : 0) + (adi ? 1 : 0); let nd = 0;
    cs.forEach((q, i) => { const l = lim(q.th), snr = l >= 1 ? 0 : 5 * q.c / l, det = snr >= 5; if (det) { nd++; const X0 = N / 2 + q.x / px, Y0 = N / 2 - q.y / px; c.strokeStyle = "#7dd3fc"; c.beginPath(); c.arc(X0, Y0, 7, 0, 7); c.stroke(); c.fillStyle = "#e0f2fe"; c.fillText(sys.pl[i][0], X0 + 9, Y0 - 5); }
      if (!done.has(cfg + i)) { done.add(cfg + i); X.row([sys.n.split(" (")[0] + " " + sys.pl[i][0], tn, lam + " мкм", +q.th.toPrecision(3), det ? +(q.th * sys.d).toPrecision(3) : "—", fmt.sci(q.c, 2), l >= 1 ? "халхлагдсан" : +snr.toPrecision(3), det ? "илэрсэн" : "илрээгүй"]); } });
    c.fillStyle = "#cbd5e1"; c.fillText("±" + half.toPrecision(2) + "″ · λ/D = " + (ld * 1000).toFixed(0) + " мнс", 5, N - 6);
    const cap = cv.parentNode.querySelector("#exoImgCap"); if (cap) cap.textContent = nd + " / " + cs.length + " гариг илэрлээ (S/N ≥ 5). Өнгө — логарифм хуваарь.";
    shot = { nd, n: cs.length }; curve(); X.step(1); if (nd) X.step(2);
    const sysDone = new Set([...done].map((s) => s.split("/")[0])); if (done.size >= 8 && sysDone.size >= 2) { X.step(4); X.result("Гариг одноосоо <b>10⁴–10¹⁰ дахин бүдэг</b> бөгөөд дурангийн дифракцийн хязгаар <b>λ/D</b>-ээс хэдхэн дахин их өнцгөөр л зайтай. Коронограф одны гэрлийг хааж, ADI боловсруулалт үлдэгдэл толбыг арилгаснаар HR 8799-ийн залуу, халуун (≈ 1200 K) дөрвөн аварга хэт улаан туяанд илэрнэ: дулааны цацрагаас болж контраст 3.8 мкм-т харагдах гэрлийнхээс олон эрэмбээр таатай. Харин 10 пк зайн Нар–Бархасбадь (≈ 10⁻⁹), Нар–Дэлхий (≈ 10⁻¹⁰)-г өнөөгийн дурангууд илрүүлж чадахгүй."); }
  }
  return {
    goal: "Экзопланетыг <b>шууд зураг</b>-т буулгахын тулд хажууд нь байгаа сая дахин тод одны гэрлийг дарах ёстой. Дуран, долгионы урт, коронограф, боловсруулалтыг сонгон «зураг авч», гариг бүрийн <b>өнцгийн зай</b>, <b>контраст</b>, S/N-ийг хэмжиж, ямар гаригийг яагаад харж болдгийг тогтооно.",
    kit: ["Шууд зурагт буусан бодит системүүд: HR 8799, β Pictoris, AF Leporis, PDS 70; харьцуулах Нарны аймаг (10 пк-ээс)", "Дуран: VLT 8.2 м, JWST 6.5 м, Хаббл 2.4 м, ELT 39 м", "Коронограф ба ADI (өнцгийн ялгаврын) боловсруулалт", "Детекторын зураг, 5σ контрастын муруй"],
    theory: "Өнцгийн зай <b>θ = a / d</b> (a а.н., d пк → θ нуман секунд). Дурангийн ялгах чадвар <b>λ/D</b> = 0.2063″·λ(мкм) / D(м).<br>Гаригийн контраст (дулааны цацраг): C = (R<sub>г</sub>/R★)²·B<sub>λ</sub>(T<sub>г</sub>) / B<sub>λ</sub>(T★), B<sub>λ</sub> — Планкийн функц. Ойсон гэрэл: C ≈ A<sub>g</sub>·Φ·(R<sub>г</sub>/a)².<br>Одны дифракцийн далавч төвөөс n = θ/(λ/D) зайд ≈ 0.04 / n³. Коронограф дотоод ажлын өнцөг (≈ 2.5 λ/D)-өөс гадна одны гэрлийг ~100 дахин сулруулна.<br>Илрүүлэх нөхцөл: гаригийн контраст 5σ хязгаарын муруйгаас дээш (S/N ≥ 5).",
    safety: "Од, гаригийг 300–3000 дахин томруулж үзүүлсэн; тойрог замын зай бодит (1 нэгж = 1 а.н.). Системийг нүүрээр нь (тойрог замын хавтгайд перпендикуляр) харна гэж хялбарчилсан. Хэрэгслийн загвар төлөөлөх тоон утгатай: бодит контрастын муруй дуран, цаг агаар, өртөлтөөс хамаарна; дулааны дэвсгэр шуугианыг тооцоогүй. Гаригийн температур — архивын ойролцоо утга.",
    steps: ["Системээ сонгож гаригууд руу нисэж үз: залуу аваргууд өөрсдөө улайдан гэрэлтэнэ.", "«Зураг авах» товчийг дарж детекторын зургийг гарга.", "Коронограф, ADI-г унтрааж дахин зураг ав: гаригууд одны гэрэлд хэрхэн живэхийг хар.", "Долгионы уртыг 0.6, 1.65, 3.8 мкм болгож контраст хэрхэн өөрчлөгдөхийг графикаас унш.", "Нар–Дэлхий–Бархасбадийг аль ч дурангаар илрүүлж болох эсэхийг шалга."],
    params: [
      { k: "sys", n: "Систем", opts: Object.keys(IMG).map((q) => [q, IMG[q].n]), v: "hr8799" },
      { k: "tel", n: "Дуран", opts: Object.keys(TEL).map((q) => [q, TEL[q][0]]), v: "vlt" },
      { k: "lam", n: "Долгионы урт", opts: [[1.65, "1.65 мкм (H, ойрын хэт улаан)"], [3.8, "3.8 мкм (L′, дулааны хэт улаан)"], [0.6, "0.6 мкм (харагдах гэрэл)"]], v: 1.65 },
      { k: "cor", n: "Коронограф", bool: true, v: true },
      { k: "adi", n: "ADI боловсруулалт", bool: true, v: true },
    ],
    actions: [{ k: "shoot", n: "Зураг авах", pri: true, icon: "eye" }, { k: "epoch", n: "10 жилийн дараа", icon: "timer" }],
    chart: { x: "Өнцгийн зай θ, ″", y: "Контраст (гариг / од)", type: "line", logy: true, series: [{ n: "5σ хязгаар", c: "#e11d48" }, { n: "1", c: "#2563eb" }, { n: "2", c: "#16a34a" }, { n: "3", c: "#d97706" }, { n: "4", c: "#7c3aed" }] },
    cols: ["Гариг", "Дуран", "λ", "θ, ″", "a = θ·d, а.н.", "Контраст", "S/N", "Дүн"],
    reset() { done = new Set(); nShot = 0; build(); },
    onParam(k) { if (k === "sys") { build(); X.step(0); } else { curve(); if (k === "lam") X.step(3); } },
    onAction(k) { if (k === "epoch") { t += 10; place(); S.V.wake(); X.note("Он: " + (2008 + t).toFixed(0) + " — гаригууд тойрог замаараа шилжлээ. Дахин зураг авч байрлалыг харьцуул."); return; } shoot(); },
    tick() { const jd = S.clock.jd; t += clamp((jd - lastJd) / 365.25, 0, 50); lastJd = jd; if (star) place(); },
    read() { const ld = lamD(), pl = sys.pl[sys.pl.length - 1]; return [["λ/D", (ld * 1000).toFixed(1), "мнс"], ["Дотоод ажлын өнцөг", (IWA() * ld).toFixed(3), "″"], [pl[0] + ": θ", (pl[1] / sys.d).toFixed(3), "″"], [pl[0] + ": контраст", fmt.sci(contrast(pl, +X.p.lam), 2)], ["5σ хязгаар тэнд", lim(pl[1] / sys.d) >= 1 ? "халхлагдсан" : fmt.sci(lim(pl[1] / sys.d), 2)]]; },
    snap: () => ({ t }), load(s) { if (s && Number.isFinite(s.t)) t = clamp(s.t, 0, 1e4); },
  };
} };

/* ======================= m05 — Гравитацийн микролинз ======================= */
// Хос (од + гариг) линзийн тэгшитгэл ζ = z − m₁/(z̄ − z̄₁) − m₂/(z̄ − z̄₂) (Witt & Mao 1995, ApJ 447, L105)-ийг 5 зэргийн олон гишүүнт болгон шийднэ:
// олон гишүүнтийн коэффициентийг тойрог дээрх 8 цэгийн утгаас дискрет Фурье хувиргалтаар сэргээж, язгуурыг Дюран–Кернерийн аргаар олно. Анхдагч линз координатын эхэнд, гариг (s, 0)-д; нэгж — Эйнштейний радиус θE.
const LENS = (() => {
  const P = new Float64Array(16), co = new Float64Array(12), rt = new Float64Array(10), CS = [], R0 = 1.3; for (let k = 0; k < 8; k++) CS.push([Math.cos(k * TAU / 8), Math.sin(k * TAU / 8)]);
  function solve(zx, zy, s, q, out) {   // → нийт өсгөлт; out өгвөл дүрсүүдийн (x, y)-г нэмнэ
    if (q <= 0) { const u2 = zx * zx + zy * zy, u = Math.sqrt(u2) || 1e-9, A = (u2 + 2) / (u * Math.sqrt(u2 + 4)); if (out) for (const sg of [1, -1]) { const th = (u + sg * Math.sqrt(u2 + 4)) / 2; out.push(zx / u * th, zy / u * th); } return A; }
    const m2 = q / (1 + q), m1 = 1 - m2; if (Math.abs(zy) < 1e-9) zy = 1e-9;
    for (let k = 0; k < 8; k++) {
      const zr = R0 * CS[k][0], zi = R0 * CS[k][1], d2r = zr - s, d12r = zr * d2r - zi * zi, d12i = zr * zi + zi * d2r;
      const wr = zx * d12r + zy * d12i + m1 * d2r + m2 * zr, wi = zx * d12i - zy * d12r + m1 * zi + m2 * zi, br = wr - s * d12r, bi = wi - s * d12i;
      const abr = wr * br - wi * bi, abi = wr * bi + wi * br, er = zr - zx, ei = zi - zy, ur = m1 * br + m2 * wr, ui = m1 * bi + m2 * wi;
      P[k * 2] = er * abr - ei * abi - (d12r * ur - d12i * ui); P[k * 2 + 1] = er * abi + ei * abr - (d12r * ui + d12i * ur);
    }
    for (let j = 0; j < 6; j++) { let cr = 0, ci = 0; for (let k = 0; k < 8; k++) { const c = CS[(j * k) % 8]; cr += P[k * 2] * c[0] + P[k * 2 + 1] * c[1]; ci += P[k * 2 + 1] * c[0] - P[k * 2] * c[1]; } const f = 1 / (8 * Math.pow(R0, j)); co[j * 2] = cr * f; co[j * 2 + 1] = ci * f; }
    const lr = co[10], li = co[11], l2 = lr * lr + li * li; if (l2 < 1e-24) return 1;
    for (let j = 0; j < 5; j++) { const a = co[j * 2], b = co[j * 2 + 1]; co[j * 2] = (a * lr + b * li) / l2; co[j * 2 + 1] = (b * lr - a * li) / l2; }
    for (let i = 0; i < 5; i++) { const a = 0.7 + i * 1.2566; rt[i * 2] = 0.9 * Math.cos(a) + 0.31 * i - 0.3; rt[i * 2 + 1] = 0.9 * Math.sin(a) + 0.07; }
    for (let it = 0; it < 90; it++) { let mx = 0;
      for (let i = 0; i < 5; i++) { const x = rt[i * 2], y = rt[i * 2 + 1]; let pr = 1, pi = 0; for (let j = 4; j >= 0; j--) { const tr = pr * x - pi * y + co[j * 2], ti = pr * y + pi * x + co[j * 2 + 1]; pr = tr; pi = ti; }
        let dr = 1, di = 0; for (let j = 0; j < 5; j++) if (j !== i) { const ax = x - rt[j * 2], ay = y - rt[j * 2 + 1], tr = dr * ax - di * ay; di = dr * ay + di * ax; dr = tr; }
        const dd = dr * dr + di * di || 1e-30, sx = (pr * dr + pi * di) / dd, sy = (pi * dr - pr * di) / dd; rt[i * 2] = x - sx; rt[i * 2 + 1] = y - sy; mx = Math.max(mx, Math.abs(sx) + Math.abs(sy)); }
      if (mx < 1e-13) break; }
    let A = 0;
    for (let i = 0; i < 5; i++) { const x = rt[i * 2], y = rt[i * 2 + 1], n1 = x * x + y * y, xs = x - s, n2 = xs * xs + y * y; if (n1 < 1e-18 || n2 < 1e-18) continue;
      // 1/(z̄ − z̄ₖ) = (z − zₖ)/|z − zₖ|²
      const rx = x - m1 * x / n1 - m2 * xs / n2, ry = y - m1 * y / n1 - m2 * y / n2; if (Math.abs(rx - zx) + Math.abs(ry - zy) > 2e-5) continue;
      // ∂ζ/∂z̄ = m₁/(z̄ − z̄₁)² + m₂/(z̄ − z̄₂)²
      const gr = m1 * (x * x - y * y) / (n1 * n1) + m2 * (xs * xs - y * y) / (n2 * n2), gi = m1 * 2 * x * y / (n1 * n1) + m2 * 2 * xs * y / (n2 * n2), det = 1 - (gr * gr + gi * gi);
      A += 1 / Math.max(Math.abs(det), 1e-9); if (out) out.push(x, y); }
    return A || 1;
  }
  function mag(zx, zy, s, q, rho, n) { if (!(rho > 0) || n <= 1) return solve(zx, zy, s, q); let a = 0; for (let i = 0; i < n; i++) { const r = rho * Math.sqrt((i + 0.5) / n), th = i * 2.399963; a += solve(zx + r * Math.cos(th), zy + r * Math.sin(th), s, q); } return a / n; }
  return { solve, mag };
})();
// Үзэгдлүүд. OGLE-2005-BLG-390: q = 7.6×10⁻⁵, s = 1.610, u₀ = 0.359, tE = 11.03 хоног, эх одны ρ = 0.0256 (Beaulieu et al. 2006, Nature 439, 437); линз од 0.22 M☉ (NASA Exoplanet Archive).
// OGLE-2003-BLG-235 / MOA-2003-BLG-53: q = 0.0039, s = 1.120, u₀ = 0.133, tE = 61.5 хоног (Bond et al. 2004, ApJ 606, L155); линз од 0.63 M☉ (Archive). Бодит ρ = 0.00096-г тоон тооцоонд 0.004 болгож томруулсан.
// Траекторийн өнцгийг гаригийн каустикийн (s − 1/s, 0) цэгээр өнгөрөхөөр авсан. «Сургалтын үзэгдэл» — зохиомол.
const MLE = {
  ob390: { n: "OGLE-2005-BLG-390", q: 7.6e-5, s: 1.61, u0: 0.359, tE: 11.03, rho: 0.0256, ML: 0.22, sgn: 1, ref: "q = 7.6×10⁻⁵, s = 1.61 → 5.5 M⊕ (Beaulieu нар, 2006)" },
  ob235: { n: "OGLE-2003-BLG-235 / MOA-2003-BLG-53", q: 0.0039, s: 1.12, u0: 0.133, tE: 61.5, rho: 0.004, ML: 0.63, sgn: -1, ref: "q = 0.0039, s = 1.12 → ≈ 2.6 M♃ (Bond нар, 2004)" },
  train: { n: "Сургалтын үзэгдэл (зохиомол)", q: 3.2e-4, s: 1.35, u0: 0.2, tE: 25, rho: 0.01, ML: 0.5, sgn: 1, ref: "q = 3.2×10⁻⁴, s = 1.35" },
};
MODES.m05 = { title: "Гравитацийн микролинз", scene: { unit: 0, clock: { jd: C.J2000, rate: 1, show: true }, sky: { mw: 0.75 }, ambient: 0.06, nearMax: 0.05, fly: { base: 6 } }, make(S, X) {
  const T = S.T, U = 10, DO = 46, ZS = -60, FS = (DO - ZS) / DO, NT = 360, NSRC = S.lo ? 90 : 150;
  let ev = MLE.ob390, key = "", tau = -1.8, lastJd = S.clock.jd, obs = null, pend = false, shown = 0, done = new Set(), rnd = SP.rng(23), nGood = 0;
  const data = new Float64Array(NT), model = new Float64Array(NT), tr = { cx: 1, cy: 0, nx: 0, ny: 1 }, out = [];
  const lens = S.star({ k: "lens", n: "Линз од (улаан одой)", r: 0.6, temp: 3400, gain: S.lo ? 1.6 : 1.1, spots: S.lo ? 0.12 : 0.3, corona: { size: 2.4, k: 0.16, rays: 0.3 } });
  const planet = S.body({ k: "pl", n: "Гариг", r: 0.2, pos: [U * 1.3, 0, 0], amb: 0.25, ...look(1.5, 60) });
  S.circle(U, { normal: [0, 0, 1], color: "#7dd3fc", opacity: 0.55, n: 200 }); const mp = new T.Vector3(0, U * 1.06, 0); S.mark(mp, "Эйнштейний цагираг θE", { color: "#7dd3fc" });
  const sg = new T.Group(); S.root.add(sg); const srcC = S.circle(1, { normal: [0, 0, 1], parent: sg, color: "#fde68a", opacity: 0.9, n: 64 }), sv = new T.Vector3(); S.mark(() => sv, "Эх одны жинхэнэ байрлал", { color: "#fde68a" });
  const track = S.line([[0, 0, 0], [1, 0, 0]], { color: "#fde68a", opacity: 0.35 });
  const ipos = new Float32Array(NSRC * 5 * 3), ig = new T.BufferGeometry(); ig.setAttribute("position", new T.BufferAttribute(ipos, 3)); ig.setDrawRange(0, 0);
  const imgs = new T.Points(ig, new T.PointsMaterial({ size: S.lo ? 4 : 3.5, sizeAttenuation: false, color: new T.Color(...SP.tempRGB(4300)).multiplyScalar(S.q === "hi" ? 0.6 : 0.85), transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false })); imgs.frustumCulled = false; imgs.renderOrder = 7; S.root.add(imgs);
  const rays = [0, 1].map(() => S.line([[0, 0, ZS], [0, 0, 0], [0, 0, DO]], { color: "#fef3c7", opacity: 0.3 }));
  S.target({ k: "obs", n: "Ажиглагч (Дэлхийн зүг)", pos: [0, 0, DO], r: 1.2 }); S.target({ k: "src", n: "Эх од (Галактикийн төвийн товгор)", pos: [0, 0, ZS], r: 3 });
  S.clock.text = () => "t − t₀ = " + (tau * ev.tE >= 0 ? "+" : "−") + Math.abs(tau * ev.tE).toFixed(2) + " хоног";
  const tauOf = (i) => -1.8 + 3.6 * (i + 0.5) / NT;
  const beta = (ta, o) => { o.x = ev.u0 * tr.nx + ta * tr.cx; o.y = ev.u0 * tr.ny + ta * tr.cy; return o; }, bt = { x: 0, y: 0 };
  const rhoM = () => Math.max(ev.rho, 0.003);
  function curve(arr, s, q) { for (let i = 0; i < NT; i++) { beta(tauOf(i), bt); const a0 = LENS.solve(bt.x, bt.y, s, q), ap = LENS.solve(bt.x, bt.y, 1, 0); arr[i] = q > 0 && Math.abs(a0 - ap) > 0.004 * ap ? LENS.mag(bt.x, bt.y, s, q, rhoM(), 12) : a0; } }   // эх одны хэмжээг зөвхөн гажгийн орчимд дундажлана
  const qM = () => Math.pow(10, +X.p.lgq), sM = () => +X.p.s;
  function chi() { if (!shown) return NaN; let c = 0; for (let i = 0; i < shown; i++) { const r = (data[i] - model[i]) / (0.012 * data0[i]); c += r * r; } return c / shown; }
  const data0 = new Float64Array(NT);
  function plotModel() { const pts = []; for (let i = 0; i < NT; i++) pts.push([+(tauOf(i) * ev.tE).toFixed(3), +model[i].toFixed(4)]); X.plotSet(1, pts); }
  function plotData() { const pts = []; for (let i = 0; i < shown; i++) pts.push([+(tauOf(i) * ev.tE).toFixed(3), +data[i].toFixed(4)]); X.plotSet(0, pts); }
  function remodel() { curve(model, sM(), qM()); plotModel(); planet.pos.set(U * sM(), 0, 0); planet.setR(clamp(0.2 + 0.07 * (+X.p.lgq + 5), 0.18, 0.42)); }
  function build() {
    key = MLE[X.p.ev] ? X.p.ev : "ob390"; ev = MLE[key]; const xc = ev.s - 1 / ev.s, sn = clamp(-ev.u0 / xc, -1, 1), al = ev.sgn > 0 ? Math.asin(sn) : Math.PI - Math.asin(sn);
    tr.cx = Math.cos(al); tr.cy = Math.sin(al); tr.nx = -Math.sin(al); tr.ny = Math.cos(al);
    curve(data0, ev.s, ev.q); const pl = []; for (let i = 0; i < NT; i++) { beta(tauOf(i), bt); pl.push([+(tauOf(i) * ev.tE).toFixed(3), +LENS.solve(bt.x, bt.y, 1, 0).toFixed(4)]); } X.plotSet(2, pl);
    obs = null; pend = false; shown = 0; X.plotSet(0, []); remodel(); tau = -1.8; S.clock.rate = 1; lastJd = S.clock.jd;
    const p = track.geometry.attributes.position, b0 = beta(-1.8, { x: 0, y: 0 }), b1 = beta(1.8, { x: 0, y: 0 }); p.setXYZ(0, b0.x * U * FS, b0.y * U * FS, ZS); p.setXYZ(1, b1.x * U * FS, b1.y * U * FS, ZS); p.needsUpdate = true; track.geometry.computeBoundingSphere();
    srcC.scale.setScalar(Math.max(ev.rho, 0.06) * U * FS); card(); S.view({ pos: [0, 0, DO], target: [0, 0, 0] }, 0);
  }
  function card() { const c = chi(); S.card("<h5>" + esc(ev.n) + "</h5><table><tr><td>t<sub>E</sub></td><td>" + ev.tE + " хоног</td></tr><tr><td>u₀</td><td>" + ev.u0 + "</td></tr><tr><td>Линз одны масс</td><td>" + ev.ML + " M☉</td></tr><tr><td>Таны загвар</td><td>q = " + fmt.sci(qM(), 2) + ", s = " + sM().toFixed(3) + "</td></tr><tr><td>χ² / N</td><td>" + (Number.isFinite(c) ? c.toFixed(2) : "—") + "</td></tr></table><small>Гэрэлтсэн нумууд — эх одны хугарсан дүрсүүд. Линз од, гаригийн хэмжээг томруулсан.</small>"); }
  function record() {
    if (shown < NT) { X.note("Эхлээд үзэгдлийг бүтэн ажиглана уу."); return; } const c = chi(), mp2 = qM() * ev.ML * C.Msun, good = c < 1.6, id = key + "/" + (+X.p.lgq).toFixed(2) + "/" + sM().toFixed(3); if (done.has(id)) { X.note("Энэ загвар бүртгэгдсэн. q эсвэл s-ээ өөрчил."); return; } done.add(id);
    X.row([ev.n.split(" / ")[0], fmt.sci(qM(), 2), +sM().toFixed(3), +c.toFixed(2), mp2 / C.Mjup >= 0.3 ? +(mp2 / C.Mjup).toPrecision(3) + " M♃" : +(mp2 / C.Mearth).toPrecision(3) + " M⊕", good ? "тохирсон" : "тохироогүй"]); X.step(3); card();
    if (good) { nGood++; X.note("Сайн тохирлоо. Нийтлэгдсэн утга: " + ev.ref); X.step(4); X.result("Линз од эх одны гэрлийг Эйнштейний цагирагийн дагуу хоёр нум болгон хугалж, нийт гэрлийг <b>A = (u² + 2) / (u·√(u² + 4))</b> дахин өсгөнө. Гариг нь дүрсний нэгийг дахин хугалж гэрлийн муруйд <b>богино хугацааны гажиг</b> үүсгэнэ: байрлал нь <b>s</b>-ийг, хэмжээ ба үргэлжлэх хугацаа нь массын харьцаа <b>q</b>-г тодорхойлно. " + esc(ev.n) + ": " + esc(ev.ref) + ". Микролинз нь гэрэл цацруулдаггүй, одноосоо хол (1–5 а.н.) хүйтэн, бага масстай гаригийг илрүүлж чаддаг цорын ганц арга бөгөөд үзэгдэл давтагдахгүй."); }
    else X.note("χ²/N = " + c.toFixed(2) + " — гажгийн байрлал (s) ба хэмжээг (q) ажиглалттай давхцуул.");
  }
  return {
    goal: "Алс холын одны урдуур өөр од өнгөрөхөд таталцал нь линз болж гэрлийг өсгөнө. Линз одонд гариг байвал гэрлийн муруйд <b>богино гажиг</b> гарна. Бодит үзэгдлийг «ажиглаж», хос линзийн загварын <b>массын харьцаа q</b>, <b>зай s</b>-ийг ажиглалтад тааруулан гаригийн массыг олно.",
    kit: ["Линз од + гариг, Эйнштейний цагираг (тэнгэрийн хавтгай, нэгж θE)", "Эх одны хугарсан дүрсүүд (хос линзийн тэгшитгэлийн шийд)", "Фотометр (±1.2 %)", "Хос линзийн загвар: q, s гулсуулагч; χ² тохирлын үзүүлэлт", "Бодит үзэгдэл: OGLE-2005-BLG-390, OGLE-2003-BLG-235"],
    theory: "Эйнштейний радиус: θ<sub>E</sub> = √(4GM/c² · (D<sub>S</sub> − D<sub>L</sub>)/(D<sub>L</sub>·D<sub>S</sub>)). Ганц линзийн өсгөлт (Пачинский): <b>A(u) = (u² + 2) / (u·√(u² + 4))</b>, u(t) = √(u₀² + ((t − t₀)/t<sub>E</sub>)²).<br>Хоёр дүрс θ<sub>±</sub> = (u ± √(u² + 4)) / 2 (θ<sub>E</sub> нэгжээр): нэг нь цагирагийн гадна, нөгөө нь дотор.<br>Гариг (массын харьцаа <b>q = m/M</b>, зай <b>s</b>) дүрсний ойролцоо байвал нэмэлт дүрс үүсэж муруй гажна. Гажиг u ≈ s − 1/s үед гарна; хугацаа нь ~ t<sub>E</sub>·√q (эх одны хэмжээнээс бага бол эх одны хөндлөн гарах хугацаа).<br>Гаригийн масс: <b>m = q·M<sub>линз</sub></b>.",
    safety: "Зураглал тэнгэрийн хавтгайд, өнцгийг θE нэгжээр үзүүлсэн; гүний зайг шахсан, линз од, гариг, эх одны дискийг томруулсан. Гэрэлтсэн дүрсүүд зөвхөн «Ажиглагч» цэгээс зөв харагдана. u₀, t<sub>E</sub>, линз одны массыг мэдэгдэж байгаа гэж авсан; OGLE-2003-BLG-235-ийн эх одны хэмжээг тооцооны үүднээс томруулсан.",
    steps: ["Эх од линзийн ард өнгөрөхөд хоёр нум дүрс хэрхэн хөдөлж, тодрохыг ажигла.", "«Үзэгдлийг ажиглах» товчийг дарж гэрлийн муруйг бич; ногоон (гариггүй) муруйгаас хаана зөрж байгааг ол.", "s-ийг өөрчилж улаан загварын гажгийг ажиглалтын гажигтай нэг цагт авчир.", "q-г өөрчилж гажгийн хэмжээг тааруул; χ²/N ≈ 1 болмогц «Загварыг бүртгэх» дар.", "Гаригийн массыг (q × линз одны масс) нийтлэгдсэн утгатай харьцуул."],
    params: [
      { k: "ev", n: "Үзэгдэл", opts: Object.keys(MLE).map((q) => [q, MLE[q].n]), v: "ob390" },
      { k: "lgq", n: "lg q (массын харьцаа)", min: -5, max: -2, step: 0.02, v: -3.5 },
      { k: "s", n: "Зай s", u: "θE", min: 0.9, max: 1.8, step: 0.005, v: 1.3 },
    ],
    actions: [{ k: "obs", n: "Үзэгдлийг ажиглах", pri: true, icon: "play" }, { k: "rec", n: "Загварыг бүртгэх", pri: true, icon: "plus" }],
    chart: { x: "t − t₀, хоног", y: "Өсгөлт A", type: "line", series: [{ n: "Ажиглалт", c: "#94a3b8" }, { n: "Таны загвар", c: "#e11d48" }, { n: "Гариггүй линз", c: "#16a34a" }] },
    cols: ["Үзэгдэл", "q", "s", "χ² / N", "Гаригийн масс", "Тохирол"],
    reset() { done = new Set(); nGood = 0; rnd = SP.rng(23); build(); },
    onParam(k) { if (k === "ev") { build(); X.step(0); } else { remodel(); card(); X.step(2); } },
    onAction(k) { if (k === "rec") { if (obs) { pend = true; X.note("Ажиглалт дуусмагц бүртгэнэ."); } else record(); return; } for (let i = 0; i < NT; i++) data[i] = data0[i] * (1 + 0.012 * gz(rnd)); obs = { on: true }; shown = 0; tau = -1.8; X.plotSet(0, []); X.step(1); },
    tick(dt) {
      const jd = S.clock.jd; lastJd = jd; tau += clamp(dt, 0, 0.2) * 3.6 / 7; if (tau > 1.8) { tau = -1.8; if (obs) { obs = null; shown = NT; plotData(); card(); if (pend) { pend = false; record(); } } }
      if (obs) { const n = clamp(Math.floor((tau + 1.8) / 3.6 * NT), 0, NT); if (n >= shown + 6) { shown = n; plotData(); } }
      beta(tau, bt); const s = sM(), q = qM(), rd = Math.max(ev.rho, 0.06); out.length = 0;
      for (let i = 0; i < NSRC; i++) { const r = rd * Math.sqrt((i + 0.5) / NSRC), th = i * 2.399963; LENS.solve(bt.x + r * Math.cos(th), bt.y + r * Math.sin(th), s, q, out); }
      const n = Math.min(out.length / 2, NSRC * 5); for (let i = 0; i < n; i++) { ipos[i * 3] = out[i * 2] * U; ipos[i * 3 + 1] = out[i * 2 + 1] * U; ipos[i * 3 + 2] = -0.4; } ig.attributes.position.needsUpdate = true; ig.setDrawRange(0, n);
      sg.position.set(bt.x * U * FS, bt.y * U * FS, ZS); sv.set(bt.x * U * FS, bt.y * U * FS + srcC.scale.x * 1.6, ZS);
      const u = Math.hypot(bt.x, bt.y) || 1e-9; rays.forEach((l, i) => { const th = (u + (i ? -1 : 1) * Math.sqrt(u * u + 4)) / 2, p = l.geometry.attributes.position; p.setXYZ(0, sg.position.x, sg.position.y, ZS); p.setXYZ(1, bt.x / u * th * U, bt.y / u * th * U, 0); p.needsUpdate = true; l.geometry.computeBoundingSphere(); });
      lens.spin(S.t * 0.02);
    },
    read() { const u = Math.hypot(bt.x, bt.y), i = clamp(Math.floor((tau + 1.8) / 3.6 * NT), 0, NT - 1), c = chi(); return [["Эх одны зай u", u.toFixed(3), "θE"], ["Өсгөлт (ганц линз)", LENS.solve(bt.x, bt.y, 1, 0).toFixed(3)], ["Өсгөлт (таны загвар)", model[i].toFixed(3)], ["Гариг: m = q·M", fmt.num(qM() * ev.ML * C.Msun / C.Mearth, 3), "M⊕"], ["χ² / N", Number.isFinite(c) ? c.toFixed(2) : "—"]]; },
    busy: () => !!obs, snap: () => ({ tau }), load(s) { if (s && Number.isFinite(s.tau)) tau = clamp(s.tau, -1.8, 1.8); },
  };
} };

/* ======================= m06 — Амьдрах боломжтой бүс ======================= */
// Амьдрах боломжтой бүсийн зах: S_eff = S☉ + a·T + b·T² + c·T³ + d·T⁴, T = T★ − 5780 K (2600–7200 K) — Kopparapu et al. 2014, ApJ 787, L29 (1 M⊕ гариг):
//   дотоод зах (хүлэмжийн хяналтгүй өсөлт, runaway greenhouse) ба гадаад зах (CO₂-ын хамгийн их хүлэмж, maximum greenhouse). Зай: d = √(L / S_eff) а.н.
const KOP = { in: [1.107, 1.332e-4, 1.58e-8, -8.308e-12, -1.931e-15], out: [0.356, 6.171e-5, 1.698e-9, -3.198e-12, -5.575e-16] };
const seff = (c, Ts) => { const t = clamp(Ts, 2600, 7200) - 5780; return c[0] + c[1] * t + c[2] * t * t + c[3] * t * t * t + c[4] * t * t * t * t; };
const HZS = {
  sun: { n: "Нар", Ts: 5772, lgL: 0, pl: [["Сугар", 0.723], ["Дэлхий", 1], ["Ангараг", 1.524]] },
  trappist1: { n: "TRAPPIST-1", Ts: 2566, lgL: -3.25727, pl: SP.EXO.filter((e) => e.host === "trappist1").map((e) => [e.n, e.a]) },
  proxima: { n: "Центаврын Проксима", Ts: 2900, lgL: -2.82102, pl: [["Проксима b", 0.04848]] },
  toi700: { n: "TOI-700", Ts: 3459, lgL: -1.63264, pl: [["TOI-700 d", 0.1642]] },
  k186: { n: "Kepler-186", Ts: 3755, lgL: -1.26, pl: [["Kepler-186 f", 0.432]] },
  k442: { n: "Kepler-442", Ts: 4402, lgL: -0.932, pl: [["Kepler-442 b", 0.409]] },
  k452: { n: "Kepler-452", Ts: 5757, lgL: 0.08448, pl: [["Kepler-452 b", 1.046]] },
  k218: { n: "K2-18", Ts: 3457, lgL: -1.59688, pl: [["K2-18 b", 0.1429]] },
};
const RSTAR = { sun: 1, trappist1: 0.1192, proxima: 0.141, toi700: 0.4104, k186: 0.523, k442: 0.598, k452: 1.11, k218: 0.411 };   // одны радиус, R☉ (Archive)
const teq = (Sx) => 278.5 * Math.pow(Sx * 0.7, 0.25);   // альбедо 0.3
MODES.m06 = { title: "Амьдрах боломжтой бүс", scene: { unit: C.AU, sky: { mw: 0.5 }, ambient: 0.05 }, make(S, X) {
  const T = S.T; let st = HZS.sun, key = "", star = null, probe = null, ptype = "", real = [], lines = [], zones = [], aE = 1, th = 0.6, t = 0, ed = {}, done = new Set();
  const L = () => Math.pow(10, st.lgL), aP = () => aE * Math.pow(10, (+X.p.dist - 50) / 50 * 0.62), Sx = (a) => L() / (a * a), aIn = () => Math.sqrt(L() / seff(KOP.in, st.Ts)), aOut = () => Math.sqrt(L() / seff(KOP.out, st.Ts));
  const state = (a) => (Sx(a) > seff(KOP.in, st.Ts) ? "hot" : Sx(a) < seff(KOP.out, st.Ts) ? "cold" : "hz");
  const SN = { hot: "уур — далай ууршсан", hz: "шингэн ус", cold: "мөс — бүрэн хөлдсөн" };
  const mp = new T.Vector3(), mk = S.mark(() => (probe ? mp.copy(probe.pos).setY(probe.r * 1.9) : null), "", { color: "#fde68a" });
  const mi = new T.Vector3(), mo = new T.Vector3(); S.mark(() => mi, "хэт халуун", { color: "#fca5a5" }); S.mark(() => mo, "хэт хүйтэн", { color: "#93c5fd" }); const mh = new T.Vector3(); S.mark(() => mh, "амьдрах боломжтой бүс", { color: "#86efac" });
  const zone = (r1, r2, c, op) => { const m = new T.Mesh(new T.RingGeometry(r1, r2, 128, 1), new T.MeshBasicMaterial({ color: new T.Color(c), transparent: true, opacity: op, side: T.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 6; S.root.add(m); return m; };
  function mkProbe() {
    const a = aP(), s = state(a), sx = Sx(a), ty = s === "hz" ? "terra" : s === "cold" ? "ice" : sx > 5 * seff(KOP.in, st.Ts) ? "scorch" : "steam", r = aE * 0.11;
    if (ty !== ptype) { if (probe) probe.remove(); ptype = ty;
      const o = ty === "terra" ? { proc: "terra", colors: ["#0e2f66", "#3d6a2c", "#8f7b50"], pp: [2.2, 0.52, 0.8, 0.9], atm: ["#5b9bff", 1.0, 0.03] } : ty === "ice" ? { proc: "ice", color: "#d5e4f2", pp: [2.6, 0.9, 0, 0], atm: ["#a9cdfa", 0.5, 0.02] } : ty === "steam" ? { proc: "haze", colors: ["#efe3c2", "#cdb98a"], pp: [1.2, 0, 7, 0], atm: ["#f3e6c0", 1.0, 0.04] } : { proc: "lava", colors: ["#1c1612", "#4a3a2c", "#ff5a12"], pp: [3, 1.6, 0, 0] };
      probe = S.body({ k: "probe", n: "Туршилтын гариг", r, seed: 4, prio: 8, ...o }); }
    if (ty === "terra") { const f = clamp((Math.log(sx) - Math.log(seff(KOP.out, st.Ts))) / (Math.log(seff(KOP.in, st.Ts)) - Math.log(seff(KOP.out, st.Ts))), 0, 1); probe.u.uPp.value.z = lerp(0.42, 0.95, f); probe.u.uPp.value.y = lerp(0.46, 0.56, f); }
    mk.set("S = " + fmt.num(sx, 3) + " S⊕ · " + SN[s]); place(); S.V.wake();
  }
  function place() { if (!probe) return; const a = aP(); probe.pos.set(a * Math.cos(th), 0, -a * Math.sin(th)); probe.spin(t * 0.4); real.forEach((b, i) => { const ar = st.pl[i][1], an = 2.1 + i * 1.7 + t * 0.25 * Math.pow(ar / aE, -1.5) * 0.3; b.pos.set(ar * Math.cos(an), 0, -ar * Math.sin(an)); }); }
  function card() { const e = ed[key] || {}; S.card("<h5>" + esc(st.n) + "</h5><table><tr><td>Температур</td><td>" + fmt.num(st.Ts, 4) + " K</td></tr><tr><td>Гэрэлтэлт</td><td>" + fmt.num(L(), 3) + " L☉</td></tr><tr><td>Дотоод зах</td><td>" + (e.in ? e.in.toPrecision(3) + " а.н." : "?") + "</td></tr><tr><td>Гадаад зах</td><td>" + (e.out ? e.out.toPrecision(3) + " а.н." : "?") + "</td></tr></table><small>Ногоон цагираг — шингэн ус тогтвортой байх бүс. Од, гаригийн хэмжээг томруулсан; зай бодит.</small>"); }
  function build() {
    key = HZS[X.p.star] ? X.p.star : "sun"; st = HZS[key]; for (const o of [star, probe, ...real]) o?.remove(); for (const o of [...lines, ...zones]) drop(o); real = []; lines = []; zones = []; probe = null; ptype = "";
    aE = Math.sqrt(L()); const ai = aIn(), ao = aOut();
    star = S.star({ k: "star", n: st.n, r: aE * 0.12, temp: st.Ts, gain: S.lo ? 1.6 : 1.15, spots: S.lo ? 0.12 : st.Ts < 4000 ? 0.5 : 0.3, corona: { size: 2.6, k: 0.22, rays: 0.5 } });
    zones = [zone(aE * 0.16, ai, "#ef4444", 0.13), zone(ai, ao, "#22c55e", 0.26), zone(ao, aE * 4.4, "#3b82f6", 0.09)];
    st.pl.forEach(([n, a], i) => { real.push(key === "sun" ? S.planet(["venus", "earth", "mars"][i], { r: aE * 0.055 }) : S.body({ k: "r" + i, n, r: aE * 0.05, seed: i + 9, ...look(1.2, teq(Sx(a))) })); lines.push(S.circle(a, { color: "#9fb3c8", opacity: 0.4, n: 180 })); });
    mi.set(-aE * 0.5, aE * 0.05, aE * 0.25); mo.set(-ao * 1.35, aE * 0.05, ao * 0.7); mh.set(aE * 0.3, aE * 0.05, (ai + ao) / 2);
    mkProbe(); card(); S.frame({ center: [0, 0, aE * 0.2], w: aE * 6.4, h: aE * 4.3, dir: [0, 0.8, 0.6] }, 0);
  }
  function plots() { for (const [si, kk] of [[0, "in"], [1, "out"]]) X.plotSet(si, Object.keys(ed).filter((q) => ed[q][kk]).map((q) => [+HZS[q].lgL.toFixed(3), +Math.log10(ed[q][kk]).toFixed(3)]).sort((a, b) => a[0] - b[0])); }
  function edge(kk) {
    const a = aP(), tr = kk === "in" ? aIn() : aOut(), dv = (a - tr) / tr; if (Math.abs(dv) > 0.045) { X.note(kk === "in" ? "Энэ нь дотоод зах биш. Гаригийг од руу ойртуулж, далай ууршиж эхлэх заагийг ол." : "Энэ нь гадаад зах биш. Гаригийг холдуулж, бүрэн хөлдөж эхлэх заагийг ол."); return; }
    (ed[key] = ed[key] || {})[kk] = a; const id = key + "/" + kk; if (!done.has(id)) { done.add(id); X.row([st.n, kk === "in" ? "дотоод зах" : "гадаад зах", +a.toPrecision(3), +Sx(a).toPrecision(3), Math.round(teq(Sx(a))), "зааг (загвараас " + (dv >= 0 ? "+" : "−") + Math.abs(dv * 100).toFixed(1) + " %)"]); }
    plots(); card(); X.step(kk === "in" ? 1 : 2); const full = Object.keys(ed).filter((q) => ed[q].in && ed[q].out);
    if (full.length >= 3) { X.step(4); X.result("Амьдрах боломжтой бүсийн зай одны гэрэлтэлтийн квадрат язгуураар өснө: <b>a ≈ √(L / S<sub>eff</sub>)</b> — lg–lg графикт налалт ≈ 0.5. Нарны хувьд ≈ 0.95–1.68 а.н.; гэрэлтэлт нь Нарныхаас 1800 дахин бага TRAPPIST-1-ийн бүс ердөө 0.025–0.05 а.н.-д (e, f, g гариг) оршино. Сэрүүн улаан одойн гэрэл хэт улаан туяанд давамгайлж, мөс, усанд сайн шингэдэг тул S<sub>eff</sub>-ийн босго арай бага. Бүсэд байх нь шингэн ус <b>байж болох</b> нөхцөл төдий — агаар мандал, даралт мөн хэрэгтэй."); }
  }
  return {
    goal: "Гаригийн гадаргад <b>шингэн ус</b> тогтвортой байж болох зайн мужийг <b>амьдрах боломжтой бүс</b> гэнэ. Туршилтын гаригийг одноос холдуулж, ойртуулан далай ууршиж, хөлдөх заагийг олж, янз бүрийн одны бүсийн зах гэрэлтэлтээс хэрхэн хамаарахыг тогтооно.",
    kit: ["Бодит одод: Нар, TRAPPIST-1, Проксима, TOI-700, Kepler-186/442/452, K2-18 (NASA Exoplanet Archive)", "Туршилтын гариг (зай өөрчлөгдөхөд гадарга нь хувирна)", "Урсгал хэмжигч: S = L / a² (Дэлхийн авах урсгалаар)", "Одны бодит гаригууд, тойрог замууд"],
    theory: "Гаригт ирэх урсгал: <b>S = L / a²</b> (L — Нарны гэрэлтэлтээр, a — а.н.-ээр, S — Дэлхийнхээр). Тэнцвэрийн температур T = 278.5·[S·(1 − A)]<sup>1/4</sup> K.<br><b>Дотоод зах</b> (хүлэмжийн хяналтгүй өсөлт): S > S<sub>дотоод</sub> ≈ 1.1 үед далай бүрэн ууршина. <b>Гадаад зах</b> (CO₂-ын хамгийн их хүлэмж): S < S<sub>гадаад</sub> ≈ 0.36 үед CO₂ өтгөрч гариг хөлдөнө (Kopparapu нар, 2014).<br>Тиймээс <b>a = √(L / S<sub>eff</sub>)</b>: бүсийн зай √L-тэй пропорциональ. S<sub>eff</sub> нь одны температураас бага зэрэг хамаарна.",
    safety: "Од ба гаригийн хэмжээг томруулсан; зай бодит (1 нэгж = 1 а.н.). Гаригийн өнгө төрх — төлөв байдлын бүдүүвч дүрслэл. Бүсийн зах нь Дэлхийн масстай, N₂–CO₂–H₂O агаар мандалтай гаригийн 1 хэмжээст уур амьсгалын загварын үр дүн; үүл, түрлэгийн түгжээ, одны дэлбэрэлтийг тооцоогүй.",
    steps: ["Одоо сонго. «Зай» гулсуулагчаар туршилтын гаригийг шилжүүлж урсгал S ба усны төлөвийг ажигла.", "Гаригийг од руу ойртуулж далай ууршиж эхлэх заагт «Дотоод захыг бүртгэх» дар.", "Холдуулж бүрэн хөлдөх заагт «Гадаад захыг бүртгэх» дар.", "«Бодит гаригуудыг ангилах» товчоор тухайн одны гаригууд аль бүсэд байгааг шалга.", "Дор хаяж 3 одонд давтаж lg a – lg L графикийн налалтыг тайлбарла."],
    params: [
      { k: "star", n: "Од", opts: Object.keys(HZS).map((q) => [q, HZS[q].n]), v: "sun" },
      { k: "dist", n: "Туршилтын гаригийн зай", min: 0, max: 100, step: 0.5, v: 50 },
    ],
    actions: [{ k: "in", n: "Дотоод захыг бүртгэх", pri: true, icon: "plus" }, { k: "out", n: "Гадаад захыг бүртгэх", pri: true, icon: "plus" }, { k: "chk", n: "Бодит гаригуудыг ангилах", icon: "check" }],
    chart: { x: "lg (L / L☉)", y: "lg (a, а.н.)", type: "both", series: [{ n: "Дотоод зах", c: "#ef4444" }, { n: "Гадаад зах", c: "#2563eb" }] },
    cols: ["Од", "Объект", "a, а.н.", "S, S⊕", "T тэнцв., K", "Бүс"],
    reset() { ed = {}; done = new Set(); build(); },
    onParam(k) { if (k === "star") { build(); X.step(0); } else { mkProbe(); X.step(0); } },
    onAction(k) {
      if (k !== "chk") { edge(k); return; }
      for (const [n, a] of st.pl) { const id = key + "/" + n; if (done.has(id)) continue; done.add(id); const s = state(a); X.row([st.n, n, +a.toPrecision(3), +Sx(a).toPrecision(3), Math.round(teq(Sx(a))), s === "hz" ? "амьдрах боломжтой бүсэд" : s === "hot" ? "хэт халуун" : "хэт хүйтэн"]); } X.step(3);
    },
    tick(dt) { t += dt; th += dt * 0.25 * Math.pow(aP() / aE, -1.5) * 0.3; place(); },
    read() { const a = aP(), sx = Sx(a); return [["Зай a", a.toPrecision(3), "а.н."], ["Урсгал S", fmt.num(sx, 3), "S⊕"], ["Тэнцвэрийн T", Math.round(teq(sx)), "K"], ["Усны төлөв", SN[state(a)]], ["Одны өнцгийн диаметр", (2 * Math.atan(0.00465047 * (RSTAR[key] || 1) / a) * R2D).toFixed(2), "°"]]; },
    snap: () => ({ th }), load(s) { if (s && Number.isFinite(s.th)) th = s.th; },
  };
} };

/* ======================= m07 — Гаригийн агаар мандлын шинжилгээ (нэвтрүүлэлтийн спектр) ======================= */
// Шингээлтийн зурвасын төв (мкм), өргөн, харьцангуй хүч — ойролцоо: H₂O 0.95/1.15/1.4/1.9/2.7, CO₂ 2.0/2.7/4.3, CH₄ 1.66/2.3/3.3, Na 0.589, K 0.768, SO₂ 4.05, CO 4.7.
// Аль гаригт юу илэрсэн (нийлэг спектрийн найрлагыг эндээс авсан):
//   WASP-39 b — H₂O, CO₂, SO₂, Na, K, CO (JWST ERS: JTEC ERS Team 2023, Nature 614, 649; Rustamkulov et al. 2023, Nature 614, 659)
//   WASP-96 b — H₂O, Na (Nikolov et al. 2018, Nature 557, 526; JWST ERO 2022) · HD 209458 b — Na (Charbonneau et al. 2002, ApJ 568, 377), H₂O (Deming et al. 2013)
//   K2-18 b — CH₄, CO₂ (Madhusudhan et al. 2023, ApJL 956, L13) · GJ 1214 b — үүл/манангаас болж хавтгай спектр (Kreidberg et al. 2014, Nature 505, 69)
//   TRAPPIST-1 b — зузаан агаар мандалгүй (Greene et al. 2023, Nature 618, 39). Шуугианы түвшин (ppm) — ойролцоо.
const BAND = { h2o: [[0.95, 0.04, 0.35], [1.15, 0.05, 0.5], [1.4, 0.08, 1], [1.9, 0.1, 1], [2.7, 0.2, 1.3]], co2: [[2.0, 0.04, 0.3], [2.7, 0.06, 0.5], [4.3, 0.14, 1.6]], ch4: [[1.66, 0.06, 0.45], [2.3, 0.1, 0.8], [3.3, 0.15, 1.3]], na: [[0.589, 0.02, 1.3]], k: [[0.768, 0.016, 0.9]], so2: [[4.05, 0.08, 0.6]], co: [[4.7, 0.15, 0.6]] };
const MOLN = { h2o: "H₂O (усны уур)", co2: "CO₂", ch4: "CH₄ (метан)", na: "Na (натри)", k: "K (кали)", so2: "SO₂", co: "CO" }, MOLK = Object.keys(BAND);
const band = (m, lam) => { let s = 0; for (const [c, w, a] of BAND[m]) { const d = (lam - c) / w; s += a * Math.exp(-d * d); } return s; };
const ATM = {
  wasp39b: { sig: 60, cloud: 1, mol: { h2o: 1, co2: 1, so2: 0.8, na: 0.8, k: 0.7, co: 0.5 } },
  wasp96b: { sig: 80, cloud: 1, mol: { h2o: 1, na: 1, k: 0.4 } },
  hd209458b: { sig: 35, cloud: 0.6, mol: { h2o: 0.7, na: 0.8 } },
  k218b: { sig: 22, cloud: 1, mol: { ch4: 1, co2: 0.7 } },
  gj1214b: { sig: 30, cloud: 0.04, mol: { h2o: 0.6 } },
  t1b: { sig: 60, cloud: 0, mol: {} },
};
const lamHex = (l) => (l < 0.45 ? "#6d5bff" : l < 0.5 ? "#3aa0ff" : l < 0.57 ? "#3ddc6a" : l < 0.6 ? "#f4e04a" : l < 0.65 ? "#ff9a3a" : l < 0.78 ? "#ff4a3a" : l < 2 ? "#e0343a" : l < 3.5 ? "#c22a5a" : "#9a2a8a");
// жижиг шугаман системийн шийд (Гауссын арилгалт) — олон молекулын загварын хамгийн бага квадратын тохируулгад
function solveLin(A, b) { const n = b.length; for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; if (Math.abs(A[p][i]) < 1e-14) return null; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } }
  const x = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; } return x; }
MODES.m07 = { title: "Гаригийн агаар мандлын шинжилгээ", scene: { unit: 1e6, sky: { mw: 0.45 }, ambient: 0.015 }, make(S, X) {
  const T = S.T, NR = 96; let p = PL.wasp39b, at = ATM.wasp39b, key = "", star = null, pb = null, H = 100, EX = 1, scan = null, pend = false, lastD = NaN, fitRes = null, done = new Set(), rnd = SP.rng(41), spin = 0;
  let lams = [], deps = [];
  const rpos = new Float32Array((NR + 1) * 2 * 3), rg = new T.BufferGeometry(); rg.setAttribute("position", new T.BufferAttribute(rpos, 3)); { const ix = []; for (let i = 0; i < NR; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } rg.setIndex(ix); }
  const ring = new T.Mesh(rg, new T.MeshBasicMaterial({ color: 0xc23030, transparent: true, opacity: 0.72, depthWrite: false, side: T.DoubleSide })); ring.frustumCulled = false; ring.renderOrder = 7; S.root.add(ring);
  S.onRender((cam) => { ring.quaternion.copy(cam.quaternion); });
  const mr = new T.Vector3(), mk = S.mark(() => (pb ? mr.set(0, pb.r * 1.62, 0) : null), "", { color: "#fecaca" });
  const g = () => grav(p.m, p.r), Hkm = (mu) => C.k * p.T / (mu * 1.6605e-27 * g()) / 1e3;
  // агаар мандлын «өндөр» (масштабын өндөр H-ийн нэгжээр) долгионы уртаас хамаарах нь
  const nH = (lam) => { let s = 0; for (const m of MOLK) if (at.mol[m]) s += at.mol[m] * band(m, lam); return at.cloud * (3.2 * s + (lam < 0.8 ? 2 * Math.log(0.8 / lam) : 0)); };
  const depth = (lam) => { const rp = p.r * RE + nH(lam) * H / 1e3, rs = p.Rs * RSUN; return rp * rp / (rs * rs) * 1e6; };   // ppm
  const lam = () => +X.p.lam;
  function setRing() { const r1 = pb.r * 1.002, r2 = r1 + nH(lam()) * H / 1e3 * EX; for (let i = 0; i <= NR; i++) { const a = i / NR * TAU, c = Math.cos(a), s = Math.sin(a); rpos.set([c * r1, s * r1, 0, c * r2, s * r2, 0], i * 6); } rg.attributes.position.needsUpdate = true; rg.computeBoundingSphere(); ring.material.color.set(lamHex(lam())).multiplyScalar(0.8); ring.visible = r2 > r1 * 1.0005;
    mk.set("λ = " + lam().toFixed(2) + " мкм: агаар мандал " + (nH(lam()) * H).toFixed(0) + " км өндөрт тунгалаг биш"); S.V.wake(); }
  function card() { S.card("<h5>" + esc(p.n) + "</h5><table><tr><td>Тэнцвэрийн T</td><td>" + Math.round(p.T) + " K</td></tr><tr><td>Таталцал g</td><td>" + g().toFixed(1) + " м/с²</td></tr><tr><td>H (H₂ давамгай, μ = 2.3)</td><td>" + fmt.num(Hkm(2.3), 3) + " км</td></tr><tr><td>Нэг H-ийн дохио</td><td>" + (2 * p.r * RE * Hkm(2.3) / 1e3 / Math.pow(p.Rs * RSUN, 2) * 1e6).toFixed(0) + " ppm</td></tr></table><small>Өнгөт цагираг — сонгосон долгионы уртад гэрэл нэвтрүүлэхгүй давхарга (өндрийг " + EX.toFixed(0) + " дахин томруулсан). Одны зайг шахсан.</small>"); }
  function bands() { const m = BAND[X.p.mol] ? X.p.mol : "h2o"; X.chartCfg({ lines: BAND[m].map(([c], i) => ({ x: c, n: i ? "" : MOLN[m].split(" ")[0], c: "#16a34a" })) }); }
  function build() {
    key = ATM[X.p.planet] ? X.p.planet : "wasp39b"; p = PL[key]; at = ATM[key]; for (const o of [star, pb]) o?.remove(); lams = []; deps = []; scan = null; pend = false; fitRes = null; lastD = NaN; X.plotClear();
    H = Hkm(2.3) * 1e0; const rp = p.r * RE, rs = p.Rs * RSUN, Dc = rp * 9, av = rs / 0.298 - Dc; EX = Math.max(1, 0.13 * rp / (4.6 * H / 1e3));
    star = S.star({ k: "star", n: p.n.replace(/ [a-z]$/, ""), r: rs, pos: [-rs * 0.3, -rs * 0.16, -av], temp: p.Ts, gain: S.lo ? 1.25 : 0.95, spots: S.lo ? 0.12 : 0.25, limb: 0.6, corona: { size: 1.5, k: 0.1, rays: 0.2 } });
    pb = S.body({ k: "pl", n: p.n, r: rp, seed: 5, amb: 0.03, ...look(p.r, p.T), ...(at.cloud ? {} : { atm: null }) });
    setRing(); card(); bands(); S.view({ pos: [0, 0, Dc], target: [0, 0, 0], focus: "pl" }, 0);
  }
  function measure(l) { const d = depth(l) + gz(rnd) * at.sig; lams.push(l); deps.push(d); lastD = d; const pts = lams.map((x, i) => [+x.toFixed(3), +deps[i].toFixed(1)]).sort((a, b) => a[0] - b[0]); X.plotSet(0, pts.slice(-600)); X.step(1); }
  // олон молекулын шугаман загвар: D(λ) = c₀ + c₁·ln λ + Σ Aₘ·bandₘ(λ) → сонгосон молекулын далайц Aₘ ± σ
  function match() {
    const n = lams.length, m = BAND[X.p.mol] ? X.p.mol : "h2o"; if (n < 25) { X.note("Тулгахад дор хаяж 25 цэг хэрэгтэй (одоо " + n + "). «Бүтэн спектр авах» товчийг дар."); return; }
    const basis = (l) => [1, Math.log(l), ...MOLK.map((q) => band(q, l))], K = 2 + MOLK.length, A = Array.from({ length: K }, () => new Array(K).fill(0)), b = new Array(K).fill(0);
    for (let i = 0; i < n; i++) { const f = basis(lams[i]); for (let r = 0; r < K; r++) { b[r] += f[r] * deps[i]; for (let c = 0; c < K; c++) A[r][c] += f[r] * f[c]; } }
    for (let r = 0; r < K; r++) A[r][r] += 1e-6;
    const A2 = A.map((r) => r.slice()), x = solveLin(A, b.slice()), j = 2 + MOLK.indexOf(m), e = new Array(K).fill(0); e[j] = 1; const cv = solveLin(A2, e); if (!x || !cv) { X.note("Тохируулга нийлсэнгүй — спектрийн мужийг бүтэн хэмж."); return; }
    const amp = x[j] * BAND[m].reduce((s, q) => Math.max(s, q[2]), 0), sg = at.sig * Math.sqrt(Math.max(cv[j], 0)) * BAND[m].reduce((s, q) => Math.max(s, q[2]), 0), snr = amp / Math.max(sg, 1e-9), det = snr >= 4;
    const dz = amp * 1e-6 * Math.pow(p.Rs * RSUN, 2) / (2 * p.r * RE) * 1e3;   // км
    fitRes = { m, amp, sg, det }; X.plotSet(1, Array.from({ length: 141 }, (_, i) => { const l = 0.5 * Math.pow(5.2 / 0.5, i / 140); return [+l.toFixed(3), +(x[0] + x[1] * Math.log(l) + x[j] * band(m, l)).toFixed(1)]; }));
    const id = key + "/" + m; if (!done.has(id)) { done.add(id); X.row([p.n, MOLN[m], +amp.toFixed(0), +sg.toFixed(0), det ? +dz.toFixed(0) : "—", det ? +(dz / H).toFixed(1) : "—", det ? "илэрсэн (" + snr.toFixed(1) + "σ)" : "илрээгүй"]); }
    X.note(det ? MOLN[m] + ": " + amp.toFixed(0) + " ± " + sg.toFixed(0) + " ppm — илэрлээ (" + snr.toFixed(1) + "σ)" : MOLN[m] + ": дохио " + amp.toFixed(0) + " ± " + sg.toFixed(0) + " ppm — илрээгүй"); X.step(3);
    if (done.size >= 6 && new Set([...done].map((s) => s.split("/")[0])).size >= 2) { X.step(4); X.result("Транзитын үед одны гэрлийн багахан хэсэг гаригийн агаар мандлын захаар нэвтэрнэ. Молекул шингээдэг долгионы уртад агаар мандал тунгалаг бус болж, гариг <b>том</b> харагдана — транзитын гүн нэмэгдэнэ. Дохионы хэмжээ <b>ΔD ≈ 2·R<sub>г</sub>·n·H / R★²</b>: халуун, хөнгөн (H₂ давамгай), таталцал багатай гаригт их. WASP-39 b-д H₂O, CO₂, SO₂; K2-18 b-д CH₄, CO₂ илэрсэн бол GJ 1214 b-ийн спектр үүл манангаас болж хавтгай, TRAPPIST-1 b-д зузаан агаар мандал алга."); }
  }
  return {
    goal: "Гариг одныхоо өмнүүр өнгөрөх үед <b>транзитын гүнийг долгионы урт бүрд</b> хэмжиж <b>нэвтрүүлэлтийн спектр</b> гаргана. Аль долгионы уртад гариг «том» харагдахаар нь агаар мандалд ямар молекул байгааг тогтоож, дохионы хэмжээнээс агаар мандлын зузааныг үнэлнэ.",
    kit: ["Транзит хийж буй бодит гаригууд (JWST, Хабблын ажиглалттай)", "Спектрограф 0.5–5.2 мкм (JWST NIRSpec PRISM-тэй төстэй)", "Молекулын шингээлтийн зурвасын загвар: H₂O, CO₂, CH₄, Na, K, SO₂, CO", "Олон молекулын хамгийн бага квадратын тохируулга"],
    theory: "Масштабын өндөр: <b>H = k·T / (μ·m<sub>u</sub>·g)</b> — даралт e дахин буурах өндөр. μ — дундаж молекул масс (H₂/He: 2.3, усны уур: 18, CO₂: 44).<br>Шингээлттэй долгионы уртад гариг n·H-аар өндөр харагдана (n ≈ 3–5): <b>D(λ) = [(R<sub>г</sub> + n(λ)·H) / R★]²</b>, тиймээс <b>ΔD ≈ 2·R<sub>г</sub>·n·H / R★²</b>.<br>Зурвасууд: H₂O — 1.4, 1.9, 2.7 мкм; CO₂ — 4.3 мкм; CH₄ — 2.3, 3.3 мкм; Na — 0.589 мкм; SO₂ — 4.05 мкм.<br>Үүл, манан өндөрт байвал доод давхаргыг халхалж спектрийг хавтгайруулна. Илрүүлэх нөхцөл: зурвасын далайц ≥ 4σ.",
    safety: "Спектр нь нийтлэгдсэн илрүүлэлтэд тулгуурласан нийлэг загвар (зурвасын хэлбэрийг Гауссын муруйгаар ойролцоолсон) — бодит JWST-ийн өгөгдөл биш. Өнгөт цагирагийн өндрийг томруулсан, одны зайг шахсан. Шуугиан ойролцоо.",
    steps: ["Гаригаа сонго. λ гулсуулагчийг хөдөлгөж гаригийг тойрсон өнгөт цагираг (тунгалаг бус давхарга) хэрхэн зузаарч, нимгэрэхийг ажигла.", "«Гүнийг хэмжих» товчоор нэг долгионы уртад, «Бүтэн спектр авах» товчоор 0.5–5.2 мкм-т хэмж.", "Спектрийн оргилуудыг ногоон шугамтай (сонгосон молекулын зурвас) харьцуул.", "Молекулаа сонгоод «Молекултай тулгах» дар: далайц ± σ ба илэрсэн эсэхийг хүснэгтээс унш.", "Хоёр ба түүнээс олон гаригт H₂O, CO₂, CH₄-ийг шалгаж харьцуул."],
    params: [
      { k: "planet", n: "Гариг", opts: Object.keys(ATM).map((q) => [q, PL[q].n]), v: "wasp39b" },
      { k: "lam", n: "Долгионы урт λ", u: "мкм", min: 0.5, max: 5.2, step: 0.02, v: 1.4 },
      { k: "mol", n: "Молекул", opts: MOLK.map((q) => [q, MOLN[q]]), v: "h2o" },
    ],
    actions: [{ k: "one", n: "Гүнийг хэмжих", icon: "plus" }, { k: "scan", n: "Бүтэн спектр авах", pri: true, icon: "play" }, { k: "match", n: "Молекултай тулгах", pri: true, icon: "check" }],
    chart: { x: "Долгионы урт, мкм", y: "Транзитын гүн, ppm", type: "line", series: [{ n: "Хэмжилт", c: "#2563eb" }, { n: "Загвар", c: "#e11d48" }] },
    cols: ["Гариг", "Молекул", "Далайц, ppm", "σ, ppm", "Давхаргын өндөр, км", "÷ H (μ = 2.3)", "Дүн"],
    reset() { done = new Set(); rnd = SP.rng(41); build(); },
    onParam(k) { if (k === "planet") { build(); X.step(0); } else if (k === "lam") { setRing(); X.step(0); } else { bands(); X.plotSet(1, []); X.step(2); } },
    onAction(k) {
      if (k === "one") { measure(lam()); return; }
      if (k === "match") { if (scan) { pend = true; X.note("Спектр дуусмагц тулгана."); } else match(); return; }
      lams = []; deps = []; X.plotSet(0, []); X.plotSet(1, []); scan = { i: 0, n: 72, acc: 0 };
    },
    tick(dt) {
      spin += dt * 0.03; if (pb) pb.spin(spin); if (star) star.spin(spin * 0.2);
      if (scan) { scan.acc += clamp(dt, 0, 0.2) * scan.n / 5; while (scan && scan.acc >= 1) { scan.acc -= 1; const l = 0.5 * Math.pow(5.2 / 0.5, (scan.i + 0.5) / scan.n); X.setParam("lam", +l.toFixed(2)); measure(l); scan.i++; if (scan.i >= scan.n) { scan = null; setRing(); X.step(2); if (pend) { pend = false; match(); } } } if (scan) setRing(); }
    },
    read() { const l = lam(), n = nH(l); return [["λ", l.toFixed(2), "мкм"], ["Транзитын гүн (загвар)", fmt.num(depth(l), 6), "ppm"], ["Сүүлийн хэмжилт", Number.isFinite(lastD) ? fmt.num(lastD, 6) : "—", "ppm"], ["Тунгалаг бус өндөр", (n * H).toFixed(0), "км"], ["= n·H", n.toFixed(2), "H"]]; },
    busy: () => !!scan,
  };
} };

/* ======================= m08 — Усны боломжит оршин тогтнол ======================= */
// Усны фазын диаграмм: гурвалсан цэг 273.16 K, 611.657 Па; эгзэгтэй цэг 647.096 K, 22.064 МПа.
// Ханасан уурын даралт (шингэн–уур): Wagner & Pruß 2002 (IAPWS-95), J. Phys. Chem. Ref. Data 31, 387, тэгшитгэл (2.5).
// Сублимацийн даралт (мөс–уур): Wagner, Riethmann, Feistel & Harvey 2011 (IAPWS R14-08), J. Phys. Chem. Ref. Data 40, 043103. Хайлах шугам: ойролцоогоор −7.4 K / 100 МПа.
const WTT = 273.16, WPT = 611.657, WTC = 647.096, WPC = 22.064e6;
const psat = (Tk) => { const th = 1 - Tk / WTC; return WPC * Math.exp(WTC / Tk * (-7.85951783 * th + 1.84408259 * Math.pow(th, 1.5) - 11.7866497 * Math.pow(th, 3) + 22.6807411 * Math.pow(th, 3.5) - 15.9618719 * Math.pow(th, 4) + 1.80122502 * Math.pow(th, 7.5))); };
const psub = (Tk) => { const th = Tk / WTT; return WPT * Math.exp((-21.2144006 * Math.pow(th, 0.00333333333) + 27.3203819 * Math.pow(th, 1.20666667) - 6.1059813 * Math.pow(th, 1.70333333)) / th); };
const tmelt = (P) => WTT - 7.4e-8 * Math.max(0, P - WPT);
const inv = (f, P, lo, hi) => { for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (f(m) < P) lo = m; else hi = m; } return (lo + hi) / 2; };
function wstate(Tk, P) { if (Tk >= WTC) return P >= WPC ? "sc" : "vap"; if (Tk < tmelt(P)) return P > psub(Math.min(Tk, WTT)) ? "ice" : "vap"; return P > psat(Math.max(Tk, WTT)) ? "liq" : "vap"; }
const WSN = { ice: "мөс", liq: "шингэн ус", vap: "уур", sc: "хэт эгзэгтэй шингэн" };
// Ертөнцүүд. S — одноос авах урсгал (S⊕): Нарны аймгийнх NASA Planetary Fact Sheet (альбедо, гадаргын даралт, температур мөн тэндээс; Сугар 737 K, 92 бар; Ангараг 636 Па);
// экзопланетынх S = L / a² (Archive). ang — одны өнцгийн диаметр (°) гаригаас. Экзопланетын альбедо, хүлэмж, даралт ҮЛ МЭДЭГДЭНЭ — оюутан өөрөө туршина.
const WAT = {
  earth: { n: "Дэлхий", S: 1, A: 0.3, gh: 33, lgP: 5.0, Ts: 5772, ang: 0.533, sky: ["#b4cdea", "#2c68b8"], gnd: ["#8a7a5c", "#56703c"] },
  mars: { n: "Ангараг", S: 0.431, A: 0.25, gh: 5, lgP: 2.8, Ts: 5772, ang: 0.35, sky: ["#d9b38a", "#9a7450"], gnd: ["#a5532a", "#6e3a22"] },
  venus: { n: "Сугар", S: 1.911, A: 0.76, gh: 508, lgP: 6.95, Ts: 5772, ang: 0.737, sky: ["#e2b86a", "#b98a3a"], gnd: ["#6e5a3a", "#4a3c28"] },
  t1e: { n: "TRAPPIST-1 e", S: 0.646, A: 0.3, gh: 0, lgP: 5.0, Ts: 2566, ang: 2.17, sky: ["#e8a070", "#8a4a3a"], gnd: ["#6a5a52", "#4a3e3a"] },
  proxb: { n: "Проксима b", S: 0.642, A: 0.3, gh: 0, lgP: 5.0, Ts: 2900, ang: 1.55, sky: ["#e8a878", "#84503e"], gnd: ["#70594a", "#4c3d34"] },
  lhs1140b: { n: "LHS 1140 b", S: 0.425, A: 0.3, gh: 0, lgP: 5.0, Ts: 3096, ang: 1.22, sky: ["#e0a67c", "#7c5244"], gnd: ["#5e6a72", "#3e4a52"] },
  k442b: { n: "Kepler-442 b", S: 0.7, A: 0.3, gh: 0, lgP: 5.0, Ts: 4402, ang: 0.78, sky: ["#d8c4a4", "#5a78a8"], gnd: ["#7a6a50", "#506038"] },
  c55e: { n: "55 Cancri e", S: 2665, A: 0.3, gh: 0, lgP: 5.0, Ts: 5172, ang: 31.7, sky: ["#ffb070", "#a04a20"], gnd: ["#3a2018", "#8a3010"] },
};
MODES.m08 = { title: "Усны боломжит оршин тогтнол", scene: { unit: 1, hardware: true, sky: { mw: 0.5 }, far: 9000, fly: { max: 10 }, env: 0.45 }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, GL = SP.GLSL; let w = WAT.earth, key = "", sunB = null, run = null, heat = null, pendHeat = false, res = null, done = new Set(), nPt = 0, tt = 0, dlight = null, dl0 = 3;
  S.V.scene.traverse((o) => { if (o.isDirectionalLight && !dlight) { dlight = o; dl0 = o.intensity; } });
  const flag = (m) => { m.userData.noBounds = m.userData.noPick = m.userData.noShadow = true; return m; }, put = (m, x, y, z) => { m.position.set(x, y, z); R.add(m); return m; };
  // газар, тэнгэр
  const gm = new T.ShaderMaterial({ uniforms: { uC1: { value: new T.Color() }, uC2: { value: new T.Color() }, uFog: { value: new T.Color() }, uL: { value: 1 }, uFogK: { value: 1 } }, defines: { OCT: S.lo ? 3 : 5 },
    vertexShader: "varying vec3 vW; varying vec3 vP; void main(){ vW = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uFog; uniform float uL; uniform float uFogK; varying vec3 vW; varying vec3 vP;\n" + GL.NOISE +
      "void main(){ vec2 p = vW.xy; float d = length(vP); float n = fbm(vec3(p * 0.012, 1.0)); float n2 = fbm(vec3(p * 0.35, 5.0)); float n3 = vnoise(vec3(p * 3.0, 9.0));\n" +
      "  vec3 c = mix(uC1, uC2, smoothstep(0.32, 0.68, n)) * (0.7 + 0.6 * n2) * (0.85 + 0.3 * n3 * smoothstep(60.0, 5.0, d)); c *= uL; float fog = smoothstep(150.0, 3200.0, d) * uFogK; c = mix(c, uFog, fog); gl_FragColor = vec4(c, 1.0);" + GL.END + "}" });
  const gd = flag(new T.Mesh(new T.CircleGeometry(4200, 96), gm)); gd.rotation.x = -Math.PI / 2; gd.position.y = -1.6; R.add(gd);
  const sgeo = new T.SphereGeometry(4100, 32, 20), scol = new Float32Array(sgeo.attributes.position.count * 3); sgeo.setAttribute("color", new T.BufferAttribute(scol, 3));
  const dome = flag(new T.Mesh(sgeo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, transparent: true, depthWrite: false }))); dome.renderOrder = -500; R.add(dome);
  // буулгах төхөөрөмж
  put(h.cyl(2.3, 0.22, h.M.alu, { seg: 8 }), 0, -0.22, 0);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, lg = h.cyl(0.07, 1.75, h.M.steel); lg.position.set(Math.cos(a) * 2.0, -0.25, Math.sin(a) * 2.0); lg.rotation.z = -Math.cos(a) * 0.38; lg.rotation.x = Math.sin(a) * 0.38; lg.geometry.translate(0, -1.75, 0); R.add(lg); put(h.cyl(0.34, 0.07, h.M.dark), Math.cos(a) * 2.68, -1.62, Math.sin(a) * 2.68); }
  put(h.box(1.3, 0.75, 1.0, h.M.foil), -1.15, 0, -0.75); put(h.box(0.7, 0.45, 0.6, h.M.white), 1.25, 0, -0.95); put(h.cyl(0.2, 0.9, h.M.dark), 1.5, 0, 0.9);
  put(h.cyl(0.05, 2.6, h.M.steel), -1.5, 0, 0.9); const cam = put(h.box(0.42, 0.24, 0.3, h.M.white), -1.5, 2.6, 0.9); cam.rotation.y = 0.6; put(h.cyl(0.07, 0.12, h.M.dark), -1.38, 2.67, 1.08).rotation.x = Math.PI / 2;
  for (const sx of [-1, 1]) { const pn = h.panel(2.4, 1.2, { cols: 6, rows: 3 }); pn.position.set(sx * 3.45, 0.55, -0.2); pn.rotation.x = -Math.PI / 2 + 0.35; pn.rotation.z = sx * 0.12; R.add(pn); put(h.box(1.3, 0.06, 0.08, h.M.steel), sx * 2.4, 0.3, -0.2); }
  const dish = put(h.dish(0.6, 0.2, h.M.white), 0.2, 1.15, -1.5); dish.rotation.x = 0.9; put(h.cyl(0.04, 1.1, h.M.steel), 0.2, 0, -1.5);
  put(h.cyl(0.03, 1.5, h.M.steel), 1.9, 0, 0.2); put(h.ball(0.07, h.M.mirror), 1.9, 1.52, 0.2); put(h.box(0.3, 0.03, 0.03, h.M.steel), 1.9, 1.3, 0.2);
  // дээжийн тавцан: шилэн цилиндр, таг, ус, мөс, бөмбөлөг, уур, халаагуур
  const SX = 0.1, SZ = 0.85, RC = 0.42, HC = 1.0, Y0 = 0.5;
  put(h.cyl(0.6, 0.5, h.M.steel), SX, 0, SZ); const heater = put(h.cyl(0.46, 0.05, h.paint("#3a1a10", 0.6)), SX, Y0 - 0.02, SZ);
  const glass = put(h.cyl(RC + 0.03, HC, h.M.glass, { open: true }), SX, Y0, SZ); glass.renderOrder = 3; const lid = put(h.cyl(RC + 0.06, 0.07, h.M.alu), SX, Y0 + HC, SZ);
  const wmat = new T.MeshStandardMaterial({ color: 0x2f8fd8, transparent: true, opacity: 0.72, roughness: 0.15, metalness: 0 }), water = new T.Mesh(new T.CylinderGeometry(RC, RC, 1, 40), wmat); water.geometry.translate(0, 0.5, 0); put(water, SX, Y0 + 0.02, SZ);
  const imat = new T.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.95, roughness: 0.35, flatShading: true }), ice = new T.Mesh(new T.DodecahedronGeometry(0.4, 1), imat); put(ice, SX, Y0 + 0.36, SZ); ice.scale.set(1, 0.85, 1);
  const bub = [], bmat = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, roughness: 0.1 }), brn = SP.rng(3); for (let i = 0; i < 22; i++) { const m = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), bmat); m.userData.o = [brn() * TAU, 0.08 + brn() * 0.28, brn(), 0.6 + brn() * 0.8]; R.add(m); bub.push(m); }
  const stm = [], smat = new T.MeshBasicMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0.2, depthWrite: false }); for (let i = 0; i < 14; i++) { const m = flag(new T.Mesh(new T.SphereGeometry(0.22, 12, 8), smat.clone())); m.userData.o = [brn() * TAU, brn(), 0.6 + brn() * 0.7]; m.renderOrder = 6; R.add(m); stm.push(m); }
  const mv = new T.Vector3(SX, Y0 + HC + 0.75, SZ), mk = S.mark(mv, "", { color: "#fde68a" });
  const Tsurf = () => 278.5 * Math.pow(w.S * (1 - +X.p.alb), 0.25) + +X.p.gh, Pa = () => Math.pow(10, +X.p.lgP);
  const fate = (s, Tk) => (s === "liq" ? "шингэн хэвээр үлдэнэ" : s === "ice" ? "хөлдөнө" : s === "sc" ? "хэт эгзэгтэй төлөвт шилжинэ" : Tk < WTT ? "хөлдөөд сублимацаар ууршина" : "буцалж ууршина");
  // дээжийн дүрслэл: st — төлөв, k — явц 0…1
  function show(st, k, boil) {
    const lvl = 0.6; let wl = lvl, wop = 0.72, ic = 0, bb = 0, sv = 0; wmat.color.set(0x2f8fd8);
    if (st === "liq") { bb = boil ? 1 : 0; sv = boil ? 0.6 : 0; } else if (st === "ice") { ic = clamp(k * 1.4, 0, 1); wl = lvl * (1 - ic); } else if (st === "sc") { wl = lerp(lvl, 0.98, k); wop = lerp(0.72, 0.5, k); wmat.color.set(0x2f8fd8).lerp(new T.Color(0xdfeaf2), k); sv = 0.3 * k; }
    else if (st === "subl") { const f = clamp(k / 0.35, 0, 1); ic = f * (1 - clamp((k - 0.35) / 0.65, 0, 1)); wl = lvl * (1 - f); sv = k > 0.3 && k < 1 ? 0.8 : 0; } else if (st === "vap") { wl = lvl * (1 - k); bb = k < 1 ? 1 : 0; sv = k < 1 ? 1 : 0.15; }
    water.visible = wl > 0.01; water.scale.y = Math.max(0.01, wl * HC); wmat.opacity = wop; ice.visible = ic > 0.02; ice.scale.set(ic, 0.85 * ic, ic);
    bub.forEach((m) => { const o = m.userData.o, ph = (tt * o[3] + o[2]) % 1; m.visible = bb > 0 && wl > 0.05 && ph < 0.98; m.position.set(SX + Math.cos(o[0]) * o[1], Y0 + 0.04 + ph * wl * HC, SZ + Math.sin(o[0]) * o[1]); m.scale.setScalar(0.6 + ph); });
    stm.forEach((m) => { const o = m.userData.o, ph = (tt * 0.35 * o[2] + o[1]) % 1; m.visible = sv > 0; m.position.set(SX + Math.cos(o[0]) * 0.18 * (1 + ph * 2.2), Y0 + HC * 0.9 + ph * 2.6, SZ + Math.sin(o[0]) * 0.18 * (1 + ph * 2.2)); m.scale.setScalar(0.5 + ph * 1.8); m.material.opacity = 0.22 * sv * (1 - ph); });
    S.V.wake();
  }
  function sky() {
    const lp = +X.p.lgP, kk = clamp((lp - 1.5) / 3.2, 0, 1), c1 = new T.Color(w.sky[0]), c2 = new T.Color(w.sky[1]), c = new T.Color(), pos = sgeo.attributes.position, lum = clamp(Math.pow(w.S, 0.25), 0.45, 1.25);
    for (let i = 0; i < pos.count; i++) { const yy = clamp(pos.getY(i) / 4100, -0.15, 1); c.copy(c1).lerp(c2, Math.pow(Math.max(0, yy), 0.55)).multiplyScalar(lum); scol[i * 3] = c.r; scol[i * 3 + 1] = c.g; scol[i * 3 + 2] = c.b; }
    sgeo.attributes.color.needsUpdate = true; dome.material.opacity = kk; dome.visible = kk > 0.01; gm.uniforms.uFog.value.copy(c1).multiplyScalar(lum * kk); gm.uniforms.uFogK.value = kk; gm.uniforms.uL.value = lerp(1.15, 0.9, kk) * clamp(Math.pow(w.S, 0.2), 0.6, 1.3);
  }
  function status() { const Tk = Tsurf(), P = Pa(), s = wstate(Tk, P); mk.set("T = " + Tk.toFixed(0) + " K (" + (Tk - 273.15).toFixed(0) + " °C) · P = " + fmt.sci(P, 2) + " Па → " + WSN[s]); }
  function world() {
    key = WAT[X.p.world] ? X.p.world : "earth"; w = WAT[key]; X.setParam("alb", w.A); X.setParam("gh", w.gh); X.setParam("lgP", w.lgP); run = heat = null; pendHeat = false; res = null;
    if (sunB) sunB.remove(); const D = 3600, dir = S.sun.fixed, rr = Math.max(4, D * Math.tan(w.ang * D2R / 2));
    sunB = S.star({ k: "sun", n: key === "earth" || key === "mars" || key === "venus" ? "Нар" : w.n.replace(/ [a-z]$/, ""), r: rr, pos: [dir.x * D, dir.y * D, dir.z * D], temp: w.Ts, light: false, nav: false, pick: false, gain: 1.8, spots: 0.1, corona: { size: rr > 200 ? 1.6 : 5, k: 0.4, rays: 0.5 } });
    if (dlight) { const c = SP.tempRGB(w.Ts); dlight.color.setRGB(c[0], c[1], c[2]).lerp(new T.Color(1, 1, 1), 0.45); dlight.intensity = dl0 * clamp(Math.pow(w.S, 0.2), 0.55, 1.35); }
    gm.uniforms.uC1.value.set(w.gnd[0]); gm.uniforms.uC2.value.set(w.gnd[1]); sky(); lid.position.y = Y0 + HC; show("liq", 0, false); status(); card();
  }
  function card() { const Tk = Tsurf(), P = Pa(), tb = P > WPT && P < WPC ? inv(psat, P, WTT, WTC) : NaN; S.card("<h5>" + esc(w.n) + "</h5><table><tr><td>Одны урсгал</td><td>" + fmt.num(w.S, 3) + " S⊕</td></tr><tr><td>Тэнцвэрийн T</td><td>" + (Tk - +X.p.gh).toFixed(0) + " K</td></tr><tr><td>Гадаргын T</td><td>" + Tk.toFixed(0) + " K</td></tr><tr><td>Даралт</td><td>" + fmt.sci(P, 2) + " Па</td></tr><tr><td>Буцлах цэг</td><td>" + (Number.isFinite(tb) ? (tb - 273.15).toFixed(1) + " °C" : P <= WPT ? "шингэн үе байхгүй" : "хэт эгзэгтэй") + "</td></tr></table><small>" + (key === "earth" || key === "mars" || key === "venus" ? "Альбедо, хүлэмж, даралт — NASA-гийн фактын хуудасны утга." : "Агаар мандал нь үл мэдэгдэх: альбедо, хүлэмж, даралтыг өөрөө сонгож шингэн ус байх нөхцөлийг ол.") + "</small>"); }
  function curves() {
    const a = [], b = [], c = [[WTT, WPT], [272.4, 1e7], [265.8, 1e8]]; for (let i = 0; i <= 40; i++) { const t1 = 150 + (WTT - 150) * i / 40; a.push([+t1.toFixed(2), +psub(t1).toPrecision(4)]); const t2 = WTT + (WTC - WTT) * i / 40; b.push([+t2.toFixed(2), +psat(Math.min(t2, WTC - 1e-6)).toPrecision(4)]); }
    X.plotSet(0, c); X.plotSet(1, b); X.plotSet(2, a);
  }
  function finishRun() {
    const { Tk, P, s } = run, tb = P > WPT && P < WPC ? inv(psat, P, WTT, WTC) : NaN, id = key + "/" + Tk.toFixed(0) + "/" + (+X.p.lgP).toFixed(2); res = { Tk, P, s }; run = null;
    if (!done.has(id)) { done.add(id); X.row([w.n, +(+X.p.alb).toFixed(2), +X.p.gh, Tk.toFixed(0) + " K (" + (Tk - 273.15).toFixed(0) + " °C)", fmt.sci(P, 2), WSN[s], Number.isFinite(tb) ? +(tb - 273.15).toFixed(1) : "—"]); X.plotSet(3 + (nPt++ % 30), [[+clamp(Tk, 150, 800).toFixed(1), +P.toPrecision(3)]]); }
    X.note(w.n + ": усны дээж " + fate(s, Tk) + "."); X.step(1); if (s === "liq") X.step(3);
    const ws = new Set([...done].map((q) => q.split("/")[0])); if (done.size >= 5 && ws.size >= 3) { X.step(4); X.result("Шингэн ус оршихын тулд <b>температур ба даралт хоёулаа</b> тохирох ёстой: T нь хайлах ба буцлах цэгийн хооронд, P нь гурвалсан цэгийн <b>611.7 Па</b>-аас дээш. Ангараг дээр дундаж даралт ≈ 636 Па тул ус бараг шууд хөлдөж, ууршина; Сугарын 92 бар даралтад ус 300 °C хүртэл шингэн байж чадах ч гадарга нь 464 °C — уур. TRAPPIST-1 e, Проксима b амьдрах боломжтой бүсэд боловч агаар мандалгүй бол хөлдүү: ≈ 40–50 K-ийн хүлэмжийн нөлөө, хангалттай даралт байж л далайтай байна. Амьдрах боломжтой бүс бол зөвхөн эхний нөхцөл."); }
    if (pendHeat) { pendHeat = false; startHeat(); }
  }
  function startHeat() { const P = Pa(), Tk = Tsurf(); if (P >= WPC) { X.note("Даралт эгзэгтэй цэгээс (22.06 МПа) дээш: ус буцлахгүй, шингэн ба уурын ялгаа арилна."); return; }
    const tgt = P > WPT ? inv(psat, P, WTT, WTC) : inv(psub, P, 120, WTT); heat = { t: 0, T0: Math.min(Tk, tgt - 15), tgt, P, liq: P > WPT }; lid.position.y = Y0 + HC + 0.55; }
  return {
    goal: "Гариг амьдрах боломжтой бүсэд байлаа ч гадаргад нь <b>шингэн ус</b> байх эсэх нь <b>температур</b> ба <b>агаар мандлын даралт</b>-аас хамаарна. Буулгах төхөөрөмжөөр усны дээжийг гадаргын нөхцөлд гаргаж хөлдөх, буцлах, ууршихыг ажиглан, ертөнц бүрийг усны фазын диаграмм дээр байрлуулна.",
    kit: ["Буулгах төхөөрөмж: дээжийн шилэн камер (20 °C ус), халаагуур, термометр, барометр", "Ертөнцүүд: Дэлхий, Ангараг, Сугар; TRAPPIST-1 e, Проксима b, LHS 1140 b, Kepler-442 b, 55 Cancri e", "Агаар мандлын тохиргоо: альбедо, хүлэмжийн нөлөө, даралт", "Усны фазын диаграмм (IAPWS-ийн тэгшитгэл)"],
    theory: "Гадаргын температур: <b>T = 278.5·[S·(1 − A)]<sup>1/4</sup> + ΔT<sub>хүлэмж</sub></b> K (S — одны урсгал Дэлхийнхээр, A — альбедо). Дэлхий: 255 + 33 = 288 K.<br><b>Гурвалсан цэг:</b> 273.16 K, 611.7 Па — үүнээс бага даралтад шингэн ус оршихгүй, мөс шууд ууршина (сублимаци).<br><b>Буцлах цэг</b> даралтаас хамаарна: ханасан уурын даралт P<sub>s</sub>(T) орчны даралттай тэнцэхэд ус буцална. 1 атм-д 100 °C, Эверестийн оргилд (0.33 атм) ≈ 71 °C.<br><b>Эгзэгтэй цэг:</b> 647.1 K, 22.06 МПа — түүнээс дээш шингэн, уурын ялгаа алга.",
    safety: "Тэнгэрийн өнгө, газрын төрх — уран сайхны төсөөлөл; экзопланетын гадаргыг хэн ч хараагүй. Температурыг нэг дундаж утгаар авсан (өдөр/шөнө, өргөрөгийн ялгааг тооцоогүй). Цэвэр усны тэнцвэрийн фазыг үзүүлнэ: давс хөлдөх цэгийг бууруулна, хуурай агаарт ус буцлах цэгээс доор ч аажим ууршина. 55 Cancri e-д одны диск тэнгэрийн тал орчмыг эзэлнэ.",
    steps: ["Ертөнцөө сонгож гадаргын T, даралтыг картаас унш; дээш харж одыг ол.", "«Усны дээж гаргах» товчийг дар: камерын таг нээгдэж ус орчны нөхцөлд орно — юу болохыг ажигла.", "«Буцлах цэгийг хэмжих» товчоор дээжийг халааж тухайн даралт дахь буцлах температурыг ол.", "TRAPPIST-1 e, Проксима b-д хүлэмжийн нөлөө, даралтыг өөрчилж шингэн ус тогтвортой байх нөхцөлийг ол.", "Гурав ба түүнээс олон ертөнцийг фазын диаграмм дээр байрлуулж харьцуул."],
    params: [
      { k: "world", n: "Ертөнц", opts: Object.keys(WAT).map((q) => [q, WAT[q].n]), v: "earth" },
      { k: "alb", n: "Альбедо A", min: 0, max: 0.9, step: 0.01, v: 0.3 },
      { k: "gh", n: "Хүлэмжийн нөлөө ΔT", u: "K", min: 0, max: 600, step: 1, v: 33 },
      { k: "lgP", n: "Даралт lg P (Па)", min: 0, max: 7.5, step: 0.05, v: 5 },
    ],
    actions: [{ k: "run", n: "Усны дээж гаргах", pri: true, icon: "drop" }, { k: "heat", n: "Буцлах цэгийг хэмжих", icon: "zap" }],
    chart: { x: "Температур, K", y: "Даралт, Па", type: "line", logy: true, xr: [150, 800], yr: [1, 1e8], series: [{ n: "Хайлах", c: "#0ea5e9" }, { n: "Буцлах", c: "#e11d48" }, { n: "Сублимаци", c: "#64748b" }, ...Array.from({ length: 30 }, () => ({ n: "", c: "#16a34a" }))] },
    cols: ["Ертөнц", "A", "ΔT, K", "Гадаргын T", "P, Па", "Усны төлөв", "Буцлах цэг, °C"],
    reset() { done = new Set(); nPt = 0; for (let i = 0; i < 12; i++) X.plotSet(3 + i, []); world(); curves(); S.frame({ center: [0, 1.2, 0.2], w: 9.5, h: 5.6, dir: [0.42, 0.2, 0.88] }, 0); },
    onParam(k) { if (k === "world") { world(); X.step(0); } else { run = heat = null; res = null; heater.material.color.set("#3a1a10"); if (k === "lgP") sky(); lid.position.y = Y0 + HC; show("liq", 0, false); status(); card(); X.step(3); } },
    onAction(k) {
      if (k === "heat") { if (run) { pendHeat = true; X.note("Дээжийн туршилт дуусмагц халаана."); } else startHeat(); return; }
      heat = null; res = null; heater.material.color.set("#3a1a10"); const Tk = Tsurf(), P = Pa(), s = wstate(Tk, P); run = { t: 0, Tk, P, s, vis: s === "vap" && Tk < WTT ? "subl" : s }; show("liq", 0, false);
    },
    tick(dt) {
      tt += dt;
      if (run) { run.t += dt; const k = clamp(run.t / 4, 0, 1); lid.position.y = Y0 + HC + Math.min(0.55, run.t * 1.2); show(run.vis, clamp((run.t - 0.4) / 3.4, 0, 1), false); if (k >= 1) finishRun(); }
      else if (heat) { heat.t += dt; const k = clamp(heat.t / 3, 0, 1), Tn = lerp(heat.T0, heat.tgt, k); heater.material.color.setRGB(0.25 + 0.75 * k, 0.1 + 0.15 * k, 0.06); mk.set("Халааж байна: T = " + Tn.toFixed(1) + " K");
        show(heat.liq ? "liq" : "subl", heat.liq ? 0 : 0.2 + 0.5 * k, k > 0.85);
        if (k >= 1) { const hh = heat; heat = null; res = { hold: hh.liq ? "liq" : "subl" }; mk.set((hh.liq ? "Буцлах цэг: " : "Сублимацийн цэг: ") + hh.tgt.toFixed(1) + " K (" + (hh.tgt - 273.15).toFixed(1) + " °C) · P = " + fmt.sci(hh.P, 2) + " Па"); const id = "h/" + hh.P.toPrecision(3);
          if (!done.has(id)) { done.add(id); X.row([w.n + " (халаалт)", "—", "—", hh.tgt.toFixed(1) + " K", fmt.sci(hh.P, 2), hh.liq ? "буцлах цэг" : "сублимацийн цэг", hh.liq ? +(hh.tgt - 273.15).toFixed(1) : "—"]); X.plotSet(3 + (nPt++ % 30), [[+hh.tgt.toFixed(1), +hh.P.toPrecision(3)]]); } X.step(2); } }
      else if (res) { if (res.hold) show(res.hold, res.hold === "liq" ? 0 : 0.7, true); else show(res.s === "vap" && res.Tk < WTT ? "subl" : res.s, 1, false); }
      if (sunB) sunB.spin(tt * 0.01);
    },
    read() { const Tk = Tsurf(), P = Pa(), s = wstate(Tk, P); return [["Гадаргын T", Tk.toFixed(0) + " K", "(" + (Tk - 273.15).toFixed(0) + " °C)"], ["Даралт", fmt.sci(P, 3), "Па"], ["Даралт (атм)", fmt.num(P / 101325, 3), "атм"], ["Ханасан уурын P", Tk >= WTT && Tk < WTC ? fmt.sci(psat(Tk), 3) : Tk < WTT ? fmt.sci(psub(Tk), 3) : "—", "Па"], ["Усны тогтвортой төлөв", WSN[s]]]; },
    busy: () => !!run || !!heat,
  };
} };

/* ======================= бүртгэл ======================= */
L.sim("exo", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
