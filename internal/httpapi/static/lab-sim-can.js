/* surgalt.mn — лабораторийн хөдөлгүүр «can»: аналитик химийн лаборатори (салбар «chanal»), 4 горим.
   grav  — жингийн шинжилгээ: SO₄²⁻ → BaSO₄ (BaCl₂-ийн илүүдэл, харьцангуй хэт ханалт ба талстын хэмжээ, боловсруулалт), бүрэн тунадасжилтын
           сорил, үнсгүй шүүлтүүрээр шүүж угаах (AgNO₃-аар Cl⁻), тигельд шатааж тогтмол масс (Δm ≤ 0.3 мг) хүртэл жинлэх, хувиргах коэффициент F,
           алдааны эх үүсвэрийн төсөв (окклюз, BaCO₃, нүүрс, BaS ангижрал, уусалт, шүүлтүүрээр алдагдал, тара)
   vol   — эзлэхүүний шил савыг усыг жинлэх аргаар шалгах (ISO 4787-ийн зарчим): V₂₀ = I·Z·[1 − γ(t − 20)], усны нягт (Танака), агаарын нягт
           (CIPM-ийн хялбаршуулсан томьёо, Улаанбаатарын даралт), пипетк/бюретка/хэмжүүрийн колба, A ба B ангийн хүлцэл, мениск ба параллакс, урсгалт
   phm   — шилэн электродтой pH метр: Нернстийн налуу 2.303RT/F, NIST буферийн T-хүснэгт, 1/2/3 цэгийн (хэсэгчилсэн) калибровк, налуу %, тэг цэгийн
           шилжилт, ATC ба гар тохиргоо, электродын төлөв (хуучирсан, хатсан, бөглөрсөн) ба сэргээлт, зайлалт ба зөөгдөл, үл мэдэгдэх дээж
   color — нүдэн колориметр (Хенерийн цилиндр: тэнцүүлэх арга c₁h₁ = c₂h₂, CIE Lab ΔE ба нүдний босго) ба LED колориметр: нэмэлт (гүйцээлт) өнгө,
           аддитив RGB холилт, LED/шүүлтүүр сонголт (мэдрэмж), полихромат гэрлийн Бэр–Ламбертын хазайлт, калибровк, үл мэдэгдэх дээж
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (багаж диорам масштабтай). Санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д),
   канвас ≤ 10 Гц, кадр бүрд геометр/материал үүсгэхгүй. Лавлах бус тоонууд (алдааны коэффициент, τ, дрифт, спектрийн хэлбэр) — «сургалтын утга». */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const arr = (v, n) => (Array.isArray(v) ? v.slice(-n) : []);
const idx = (v, n) => Number.isInteger(v) && v >= 0 && v < n; // snap-аас ирсэн массивын индекс ("length", "constructor" г.м.-ийг хасна)
const nf = (v, d = 2) => (v == null || !Number.isFinite(+v) ? "—" : (+v < 0 ? "−" : "") + Math.abs(+v).toFixed(d));
const sg = (v, d = 2) => (!Number.isFinite(v) ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(v).toFixed(d));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ck = (b) => (b ? "✓" : "✗");
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const LOW = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sci = (v, d = 1) => { if (!Number.isFinite(v)) return "—"; if (v <= 0) return "0"; const e = Math.floor(Math.log10(v) + 1e-12);
  return (v / 10 ** e).toFixed(d) + "·10" + String(e).split("").map((c) => SUP[c] || c).join(""); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgbHex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(clamp(fin(v), 0, 1) * 255).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return rgbHex(...A.map((v, i) => (v + (B[i] - v) * t) / 255)); };
const hsh = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const hs = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * f()); };
  return f;
}
const newSeed = () => (((Date.now() % 2147483647) * 48271) % 2147483647 >>> 0) || 1;
// i-р хэмжилтийн k-р шуугиан (seed-ээс тодорхой — snap → load-д давтагдана)
const nz = (seed, i, k = 0) => rng((seed ^ Math.imul(i + 1, 0x9E3779B1) ^ Math.imul(k + 3, 0x85EBCA6B)) >>> 0).g();
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${Math.round(px)}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ln(c, x1, y1, x2, y2, col, w = 2, dash) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); }
// Долгионы урт → харагдах өнгө (Брутоны ойролцоолол)
function wl2hex(w) {
  let r = 0, g = 0, b = 0;
  if (w < 380) { r = 0.35; b = 0.6; } else if (w < 440) { r = (440 - w) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = (510 - w) / 20; }
  else if (w < 580) { r = (w - 510) / 70; g = 1; } else if (w < 645) { r = 1; g = (645 - w) / 65; } else r = 1;
  const f = w < 420 ? 0.35 + 0.65 * Math.max(0, w - 380) / 40 : w > 700 ? 0.35 + 0.65 * Math.max(0, 780 - w) / 80 : 1;
  return rgbHex((r * f) ** 0.8, (g * f) ** 0.8, (b * f) ** 0.8);
}

/* ---------- 3D туслах ---------- */
const _v = T ? new T.Vector3() : null, _v2 = T ? new T.Vector3() : null, _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null;
const _s = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
// own — өөрчлөгдөх өнгөтэй (хуваалцаагүй) материал; туршилт солигдоход core цэвэрлэнэ
function own(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide;
  return m;
}
const setCol = (X, m, hex, op) => { m.color.copy(X.col(hex)); if (op != null) m.opacity = op; };
function imesh(X, geo, mt, n, parent) {
  const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false;
  (parent || X.g).add(m); for (let i = 0; i < m.count; i++) hide(m, i); return m;
}
function put(im, i, x, y, z, s = 1) { _m4.makeScale(s, s, s); _m4.setPosition(x, y, z); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
// a → b хооронд нэгж өндөртэй (y∈[0,1]) цилиндрийн instance-ийг байрлуулна
function seg(im, i, a, b, r) { _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L0 = _v.length() || 1e-6; _q.setFromUnitVectors(UPV, _v.multiplyScalar(1 / L0));
  _m4.compose(_v2.set(a[0], a[1], a[2]), _q, _s.set(r, L0, r)); im.setMatrixAt(i, _m4); }
// Дараалсан хөдөлгөөн: логик төлөв үйлдлийн мөчид шууд өөрчлөгдөнө, энэ нь зөвхөн дүрслэл (finish — шууд эцэст нь)
function seqr() {
  const q = [];
  const S = {
    add(d, fn, done) { q.push({ d, fn, done, t: 0 }); return S; },
    wait(d, done) { return S.add(d, null, done); },
    call(fn) { return S.add(0, null, fn); },
    hop(o, to, up = 1, d = 0.7, done) { let f = null;
      return S.add(d, (e, k) => { if (!f) f = [o.position.x, o.position.y, o.position.z];
        o.position.set(lerp(f[0], to[0], e), lerp(f[1], to[1], e) + up * Math.sin(Math.PI * k), lerp(f[2], to[2], e)); }, done); },
    busy: () => q.length > 0,
    finish() { let n = 0; while (q.length && n++ < 400) { const a = q.shift(); a.fn?.(1, 1); a.done?.(); } },
    run(dt) { let left = dt, n = 0;
      while (q.length && left > 0 && n++ < 40) { const a = q[0]; a.t += left; const k = a.d > 0 ? Math.min(1, a.t / a.d) : 1; a.fn?.(smooth(k), k);
        if (k >= 1) { left = a.t - a.d; q.shift(); a.done?.(); } else left = 0; } },
  };
  return S;
}
// Лате профилийн шингэн (дэлхийн y-ээр огтлох хавтгай) — пипетк, колбо зэрэг өөрийн хэлбэртэй саванд
function liq(X, pts, hex, op = 0.6) {
  const plane = new T.Plane(new T.Vector3(0, -1, 0), 0);
  const m = new T.MeshPhysicalMaterial({ color: X.col(hex), roughness: 0.1, transparent: true, opacity: op, clippingPlanes: [plane], side: T.DoubleSide, depthWrite: false });
  const mesh = new T.Mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(r, 5e-4), y)), 28), m); mesh.renderOrder = 1;
  const y0 = pts[0][1];
  const Q = { mesh, m, y: y0, set(y) { Q.y = y; },
    upd() { const on = Q.y > y0 + 1e-3; mesh.visible = on; if (!on) return; mesh.updateWorldMatrix(true, false); plane.constant = _v.set(0, Q.y, 0).applyMatrix4(mesh.matrixWorld).y; } };
  return Q;
}
// Аналитик жин (d = 0.1 мг): суурь, таваг, салхины шилэн хамгаалалт, дэлгэц → {g, panY, scr, show(txt)}
function balance(X, o = {}) {
  const g = new T.Group(), w = o.w || 2.4;
  g.add(X.rbox(w, 0.42, 2.6, 0.1, "#eef1f5", { r: 0.45 }));
  const pan = X.cyl(0.55, 0.55, 0.04, "#cbd5e1", { m: 0.8, r: 0.25 }); pan.position.y = 0.42; g.add(pan);
  const sh = X.box(w - 0.12, 1.9, 1.95, X.glass()); sh.position.set(0, 0.42, -0.25); sh.renderOrder = 2; g.add(sh);
  const top = X.box(w - 0.08, 0.06, 2.0, "#94a3b8", { m: 0.5 }); top.position.set(0, 2.32, -0.25); g.add(top);
  const scr = X.screen(1.4, 0.28, { px: 400, bg: "#06140d", fg: "#7dffb2", init: "0.0000 g" }); scr.mesh.position.set(0, 0.22, 1.312); g.add(scr.mesh);
  return { g, pan, panY: 0.46, scr, show(s) { scr.set([s]); } };
}
function washBottle(X) {
  const g = new T.Group();
  g.add(X.cyl(0.26, 0.3, 0.95, own(X, "#f1f5f9", { op: 0.8, r: 0.3 })));
  const cap = X.cyl(0.11, 0.13, 0.14, "#e11d48"); cap.position.y = 0.95; g.add(cap);
  g.add(X.tube([[0, 1.05, 0], [0, 1.35, 0], [0.22, 1.5, 0], [0.48, 1.34, 0]], 0.022, "#e2e8f0"));
  return g;
}
const M = {};

/* ======================= grav — жингийн шинжилгээ: SO₄²⁻ → BaSO₄ ======================= */
M.grav = (X) => {
  const P = X.p, MB = 233.39, CBA = 0.2047; // M(BaSO₄), г/моль; BaCl₂·2H₂O 5 % (50 г/л) → 0.2047 моль/л
  const FRM = { so4: ["SO₄²⁻", 96.06], s: ["S", 32.06], so3: ["SO₃", 80.06], na2: ["Na₂SO₄", 142.04] };
  const SMP = {
    na: { n: "Техникийн Na₂SO₄ (≈0.5 г жигнэмэл)", solid: true, frm: "na2", m: [0.47, 0.53], w: [0.88, 0.995], M: 142.04, co3: 2.8e-5 },
    fert: { n: "Калийн сульфатын бордоо (≈0.6 г)", solid: true, frm: "so3", m: [0.55, 0.65], w: [0.82, 0.97], M: 174.26, co3: 2.0e-5 },
    water: { n: "Гүний усны дээж 200 мл", solid: false, frm: "so4", c: [350, 1200], co3: 1.2e-4 },
  };
  const frm = () => FRM[P.frm] || FRM.so4, Fk = () => frm()[1] / MB;
  let seed = newSeed(), sm = null, cw = [], pw = [], pT = [], pp = null, ppt = null, chk = false, fw = -1, flt = null, ch = "", Tm = 0;
  let pv = 0, pset = 1, milk = 0, milk0 = 0;

  function gen() {
    const S = SMP[P.smp] || SMP.na, R = rng(seed ^ hs(P.smp));
    const ms = S.solid ? Math.round(lerp(S.m[0], S.m[1], R()) * 1e4) / 1e4 : 0, w = S.solid ? lerp(S.w[0], S.w[1], R()) : 0, c = S.solid ? 0 : lerp(S.c[0], S.c[1], R());
    sm = { S, ms, w, c, mcr: 20.6 + 3.8 * rng(seed ^ 0xC0FFEE)(), nS: S.solid ? ms * w / S.M : c * 0.2 / 96.06 / 1000 };
  }
  const trueVal = () => (sm.S.solid ? sm.nS * frm()[1] / sm.ms * 100 : sm.nS * frm()[1] * 1000 / 0.2);
  const unit = () => (sm.S.solid ? "%" : "мг/л");
  // тунадасжилтын загвар (сургалтын коэффициенттэй): q = {vb, add, hcl, dig}
  function chem(q) {
    const nS = sm.nS, nBa = q.vb * CBA / 1000, V = 0.2 + q.vb / 1000, hot = q.add === "slow", r = nBa / nS;
    const Ksp = 1.08e-10 * (hot ? 1.8 : 1) * (q.hcl ? 6 : 1); // халуун ба хүчиллэг орчинд (HSO₄⁻) уусах чанар өснө
    let nP, nSol;
    if (r < 1) { nSol = nS - nBa; nP = nBa; } else { const xs = (nBa - nS) / V, s = (-xs + Math.sqrt(xs * xs + 4 * Ksp)) / 2; nSol = Math.min(nS, s * V); nP = nS - nSol; }
    const d = (hot ? 6 : 1.5) * (q.hcl ? 1.35 : 1) * (1 + q.dig / 40), mP = nP * MB * 1000;
    const occ = mP * (hot ? 0.003 : 0.012) * Math.exp(-q.dig / 45) * (0.6 + 0.4 * clamp(r, 1, 3));
    const pass = mP * 0.08 * Math.exp(-d / 1.5), co3 = q.hcl ? 0 : sm.S.co3 * 197.34 * 1000 * (r >= 1 ? 1 : 0.5);
    return { r, nBa, V, d, mP, occ, pass, co3, sol: nSol * MB * 1000 };
  }
  const wash = (w) => ({ w, ads: ppt.mP * 0.004 * 0.45 ** w, wl: 0.03 * w, cl: (2 * ppt.nBa + (pp.hcl ? 0.005 : 0)) / ppt.V * 0.12 ** w });
  const clPos = () => !!flt && flt.cl > 2e-5;
  function resid() {
    if (!ppt || !pw.length) return { c: 0, bas: 0, dec: 0, ash: 0 };
    const c = 1.2 * Math.exp(-Math.max(0, Tm - 550) / 60), bas = ch === "fast" ? ppt.mP * 0.03 * (Tm >= 700 ? 1 : 0.5) * (1 - 169.39 / MB) : 0;
    return { c, bas, dec: Tm > 1000 ? ppt.mP * 0.0015 * (Tm - 1000) / 50 : 0, ash: 0.07 };
  }
  const r4 = (v) => Math.round(v * 1e4) / 1e4;
  const isC = (a) => a.length >= 2 && Math.abs(a[a.length - 1] - a[a.length - 2]) <= 0.00031;
  const weighCr = () => { const i = cw.length; return r4(sm.mcr + 0.0009 * 0.15 ** i + 0.00005 * nz(seed, 100 + i)); };
  function weighP() {
    const j = pw.length, R = resid(); let vol = 2.0 * (pT[0] >= 700 ? 1 : 1.6);
    for (let i = 1; i <= j; i++) vol *= pT[i] >= 700 ? 0.18 : 0.45;
    const net = ppt.mP - ppt.pass - flt.wl + ppt.occ + flt.ads + ppt.co3 + R.c + R.ash - R.bas - R.dec;
    return r4(sm.mcr + (net + vol) / 1000 + 0.00005 * nz(seed, 200 + j));
  }
  function calc() {
    if (!cw.length || !pw.length) return null;
    const mB = pw[pw.length - 1] - cw[cw.length - 1], ma = mB * Fk(), v = sm.S.solid ? ma / sm.ms * 100 : ma * 1000 / 0.2, tv = trueVal();
    return { mB, ma, v, tv, err: (v - tv) / tv * 100 };
  }
  function errBars() {
    if (!ppt) return null;
    const R = resid(), f = flt || { ads: 0, wl: 0 }, tare = cw.length ? (cw[cw.length - 1] - sm.mcr) * 1000 : 0;
    return [["Окклюз", ppt.occ, "#f97316"], ["Cl⁻", f.ads, "#fb923c"], ["BaCO₃", ppt.co3, "#eab308"], ["Нүүрс", R.c + R.ash, "#57534e"], ["Шүүлт", -ppt.pass, "#2563eb"],
      [ppt.r < 1 ? "Дутуу" : "Уусалт", -(ppt.sol + f.wl), "#0891b2"], ["BaS", -R.bas, "#7c3aed"], ["Задрал", -R.dec, "#db2777"], ["Тара", -tare, "#64748b"]].map(([n, v, c]) => [n, +fin(v).toFixed(2), c]);
  }

  /* ---- 3D ---- */
  const FX = -6.1, FZ = -1.0, DX = -3.4, DZ = -1.7, HX = -1.2, HZ = 0.8, SX = 1.5, SZ = -1.0, BX = 5.2, BZ = -0.4;
  X.tag(X.add(X.rbox(2.6, 2.3, 2.3, 0.08, "#8b95a5", { r: 0.5, m: 0.2 }), FX, 0, FZ), "Муфель зуух (≤ 1100 °C) — тигелийг шатаах");
  X.add(X.rbox(1.45, 1.0, 0.06, 0.03, "#1f2937", { r: 0.6 }), FX - 0.3, 0.45, FZ + 1.15);
  const glowM = own(X, "#3f1d0b", { e: "#ff6a1a", ei: 1.2, r: 0.9 });
  X.add(new T.Mesh(new T.PlaneGeometry(1.2, 0.78), glowM), FX - 0.3, 0.95, FZ + 1.185);
  const fscr = X.screen(0.75, 0.3, { px: 240, bg: "#1a0a05", fg: "#fb923c" }); X.add(fscr.mesh, FX + 0.85, 1.7, FZ + 1.16);
  const dg = new T.Group(); X.add(dg, DX, 0, DZ); X.tag(dg, "Эксикатор (силикагель) — халуун тигелийг чийггүй орчинд хөргөнө");
  const dsk = X.lathe([[0, 0], [0.6, 0], [0.7, 0.1], [0.72, 0.55], [0.84, 0.62]], X.glass(), { seg: 36 }); dsk.renderOrder = 2; dg.add(dsk);
  const gel = X.cyl(0.62, 0.64, 0.14, "#3b82f6", { r: 0.8 }); gel.position.y = 0.04; dg.add(gel);
  const plate = X.cyl(0.68, 0.68, 0.03, "#f5f5f4", { r: 0.6 }); plate.position.y = 0.42; dg.add(plate);
  const lid = new T.Group(); lid.position.y = 0.62; dg.add(lid);
  const lidM = X.lathe([[0.86, 0], [0.72, 0.12], [0.36, 0.34], [0.12, 0.38], [0.001, 0.4]], X.glass(), { seg: 36 }); lidM.renderOrder = 2; lid.add(lidM);
  const knob = X.sphere(0.08, X.glass(), { seg: 12 }); knob.position.y = 0.45; lid.add(knob);
  const hp = X.hotplate(); X.add(hp.g, HX, 0, HZ); X.tag(hp.g, "Цахилгаан халаагуур — дээжийг буцлах дөхтөл халаана");
  const bk = X.vessel("beaker", { r: 0.55, h: 1.3, color: "#e0f2fe", op: 0.35, level: 0.55 }); X.add(bk.g, HX, hp.topY, HZ); X.tag(bk.g, "Химийн аяга 400 мл — дээж + HCl, BaCl₂");
  const rod = X.cyl(0.022, 0.022, 1.7, X.glass()); rod.position.set(0.18, 0.05, 0.05); rod.rotation.z = -0.22; bk.g.add(rod);
  const NP = LOW() ? 70 : 160, pim = imesh(X, new T.SphereGeometry(1, 6, 5), own(X, "#f8fafc", { r: 0.7 }), NP, bk.g);
  const PP = Array.from({ length: NP }, (_, i) => { const a = hsh(i) * 6.283, r = Math.sqrt(hsh(i + 999)) * 0.42; return { x: Math.cos(a) * r, z: Math.sin(a) * r, y0: hsh(i + 77), yb: 0.06 + hsh(i + 33) * 0.07 }; });
  const rk = X.rack(2); X.add(rk.g, 0.9, 0, 2.2);
  const tubes = [0, 1].map((i) => { const t = X.vessel("tube", { r: 0.13, h: 1.1, color: "#e0f2fe", op: 0.3, level: 0.45 }); X.add(t.g, 0.9 + rk.slots[i][0], 0.08, 2.2); return t; });
  X.tag(tubes[0].g, "Бүрэн тунадасжилтын сорил: тунгалаг давхаргад BaCl₂ дусаана"); X.tag(tubes[1].g, "Сүүлийн шүүгдэс + AgNO₃ — Cl⁻-ийн сорил");
  const st = X.stand(3.6); X.add(st.g, SX, 0, SZ + 0.55); st.clamp(2.05, 1.05);
  const fun = new T.Group(); X.add(fun, SX, 1.4, SZ); X.tag(fun, "Юүлүүр + үнсгүй шүүлтүүр цаас (нягт)");
  const funM = X.lathe([[0.025, 0], [0.045, 0], [0.045, 0.5], [0.44, 0.96], [0.47, 0.99]], X.glass(), { seg: 32 }); funM.renderOrder = 2; fun.add(funM);
  fun.add(X.lathe([[0.03, 0.54], [0.39, 0.93], [0.4, 0.95]], "#f8fafc", { side: 2, seg: 24 }));
  const cake = X.lathe([[0.001, 0.6], [0.06, 0.6], [0.2, 0.74], [0.001, 0.72]], "#ffffff", { side: 2, seg: 20 }); fun.add(cake);
  const fbk = X.vessel("beaker", { r: 0.38, h: 0.9, color: "#e0f2fe", op: 0.3, level: 0 }); X.add(fbk.g, SX, 0.22, SZ); X.tag(fbk.g, "Шүүгдэс");
  const bal = balance(X); X.add(bal.g, BX, 0, BZ); X.tag(bal.g, "Аналитик жин, d = 0.1 мг (салхины хамгаалалттай)");
  X.add(X.box(0.9, 0.04, 0.9, "#e7e5e4"), 3.6, 0, 1.6);
  const cr = new T.Group(); X.g.add(cr); X.tag(cr, "Шаазан тигель");
  cr.add(X.lathe([[0.001, 0], [0.17, 0], [0.24, 0.3], [0.26, 0.32]], "#f5f5f4", { side: 2, seg: 28, r: 0.35 }));
  const crIn = X.cyl(0.15, 0.17, 0.05, own(X, "#ffffff", { r: 0.8 })); crIn.position.y = 0.03; cr.add(crIn);
  const wb = washBottle(X); X.add(wb, 2.4, 0, 1.9); X.tag(wb, "Угаагч сав — халуун нэрмэл ус");
  X.add(X.bottle({ label: "BaCl₂ 5%", color: "#0e7490" }), -0.6, 0, -2.4); X.add(X.bottle({ label: "HCl 1:1", color: "#7c5a2b", h: 1.1 }), 0.3, 0, -2.6);
  X.add(X.bottle({ label: "AgNO₃", color: "#3f2a14", h: 0.9, r: 0.3 }), 3.4, 0, -2.6);
  X.label("Муфель зуух", [FX, 2.65, FZ]); X.label("Тунадасжуулалт", [HX, 2.55, HZ]); X.label("Шүүлтүүр", [SX, 3.15, SZ]); X.label("Аналитик жин", [BX, 2.75, BZ]);
  const HOME = [3.6, 0.04, 1.6], PAN = [BX, bal.panY, BZ], FUR = [FX - 0.3, 0.55, FZ + 1.35], DES = [DX, 0.47, DZ], NEAR = [SX + 0.95, 0.22, SZ + 0.3];
  const seq = seqr();

  function furn() { const t = +P.T; glowM.emissiveIntensity = 0.6 + 2.2 * clamp((t - 450) / 650, 0, 1); glowM.emissive.copy(X.col(mix("#ff3b00", "#ffd27a", (t - 500) / 600))); fscr.set([`${t} °C`]); }
  function scene() {
    seq.finish(); pv = ppt && !flt ? 1 : 0; pset = 1; milk = 0; milk0 = 0;
    bk.setLevel(flt ? 0 : 0.55); bk.setColor("#e0f2fe", 0.35); fbk.setLevel(flt ? 0.62 : 0); cake.visible = !!flt && !pw.length;
    crIn.visible = pw.length > 0; setCol(X, crIn.material, resid().c > 0.15 ? "#a8a29e" : "#ffffff");
    tubes[0].setColor(chk && ppt && ppt.r < 1 ? "#f8fafc" : "#e0f2fe", chk && ppt && ppt.r < 1 ? 0.92 : 0.3);
    tubes[1].setColor(clPos() ? "#f1f5f9" : "#e0f2fe", clPos() ? 0.9 : 0.3); tubes[1].setLevel(flt ? 0.45 : 0.2);
    cr.visible = true; cr.position.set(...(cw.length || pw.length ? PAN : HOME)); lid.position.set(0, 0.62, 0);
    const last = pw.length ? pw[pw.length - 1] : cw.length ? cw[cw.length - 1] : null; bal.show(last == null ? "0.0000 g" : last.toFixed(4) + " g"); furn();
  }
  // тигель: зуух → эксикатор → жин (дүрслэл)
  function cycle(m, first) {
    bal.show("—.———— g");
    if (first) seq.hop(cr, NEAR, 1.0, 0.7, () => { cake.visible = false; crIn.visible = true; setCol(X, crIn.material, "#e7e5e4"); });
    seq.hop(cr, FUR, 1.2, 0.8).call(() => { cr.visible = false; glowM.emissiveIntensity += 0.8; })
      .wait(0.7).call(() => { cr.visible = true; furn(); if (first) setCol(X, crIn.material, resid().c > 0.15 ? "#a8a29e" : "#ffffff"); })
      .add(0.3, (e) => { lid.position.x = 0.95 * e; }).hop(cr, DES, 1.0, 0.7).add(0.3, (e) => { lid.position.x = 0.95 * (1 - e); }).wait(0.4)
      .add(0.3, (e) => { lid.position.x = 0.95 * e; }).hop(cr, PAN, 1.4, 0.9, () => { lid.position.x = 0; bal.show(m.toFixed(4) + " g"); });
  }
  function setChart() {
    if (P.cv === "err") { const b = errBars(); X.chartCfg({ x: "Алдааны эх үүсвэр", y: "Δm(BaSO₄), мг", type: "line", series: [{ n: "мг" }], lines: [], xr: null, yr: null, fit: false }); X.bars(b); return; }
    X.bars(null);
    X.chartCfg({ x: "Шатаалт №", y: "m − m(сүүлийн), мг", type: "both", series: [{ n: "Хоосон тигель", c: "#2563eb" }, { n: "Тигель + BaSO₄", c: "#dc2626" }],
      lines: [{ y: 0.3, n: "+0.3 мг", c: "#16a34a" }, { y: -0.3, n: "−0.3", c: "#16a34a" }], xr: [0.5, Math.max(4, cw.length, pw.length) + 0.5], yr: null, fit: false });
    const pts = (a) => a.map((m, i) => [i + 1, +((m - a[a.length - 1]) * 1000).toFixed(2)]);
    X.plotSet(0, pts(cw)); X.plotSet(1, pts(pw));
  }
  function clearPpt() { pp = ppt = flt = null; chk = false; fw = -1; pw = []; pT = []; ch = ""; Tm = 0; }

  function summary() {
    const c = calc(), S = sm.S, er = c ? Math.abs(c.err) : Infinity;
    const crit = [
      ["Хоосон тигель тогтмол масстай (Δm ≤ 0.3 мг)", isC(cw), 15],
      ["Бүрэн тунадасжилтыг шалгасан, BaCl₂ илүүдэлтэй", !!ppt && chk && ppt.r >= 1.05, 15],
      ["Том талст (≥ 5 мкм): халуун, дуслаар, боловсруулсан", !!ppt && ppt.d >= 5, 10],
      ["Угаалга: AgNO₃-ийн сорил сөрөг", !!flt && !clPos(), 15],
      ["Тунадастай тигель тогтмол масстай", isC(pw), 15],
      [`Хэлбэр нь дээжийн заншилтай нийцсэн (${FRM[S.frm][0]})`, P.frm === S.frm, 5],
      [`Нарийвчлал |δ| ≤ 0.5 % (≤ 1 % — 15, ≤ 2 % — 8 оноо)`, er <= 0.5, er <= 0.5 ? 25 : er <= 1 ? 15 : er <= 2 ? 8 : 0],
    ];
    const sc = crit.reduce((s, q, i) => s + (i === 6 ? q[2] : q[1] ? q[2] : 0), 0); X.step(5);
    const eb = errBars() || [], big = eb.filter((b) => Math.abs(b[1]) >= 0.05).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3);
    X.result(`<b>Жингийн шинжилгээний дүгнэлт — ${sc}/100</b> (${esc(S.n)})<br>` + crit.map((q, i) => `${i === 6 ? ck(q[2] > 0) : ck(q[1])} ${q[0]}`).join("<br>") + "<br>" +
      (c ? `m(BaSO₄) = ${nf(c.mB, 4)} г; F(${frm()[0]}/BaSO₄) = ${nf(Fk(), 4)}; m(${frm()[0]}) = ${nf(c.ma * 1000, 2)} мг → <b>${nf(c.v, S.solid ? 2 : 0)} ${unit()}</b>. ` +
        `Лавлах (дээжийн жинхэнэ) утга ${nf(c.tv, S.solid ? 2 : 0)} ${unit()}, харьцангуй алдаа <b>${sg(c.err, 2)} %</b>.` : "Тооцоолох өгөгдөл дутуу: хоосон ба тунадастай тигелийг жинлэнэ үү.") +
      (big.length ? `<br>Гол алдааны эх үүсвэр: ${big.map((b) => `${esc(b[0])} ${sg(b[1], 2)} мг`).join(", ")}.` : "") +
      (ppt && ppt.r < 1 ? " BaCl₂ дутуу — тунадасжилт бүрэн биш (сөрөг алдаа)." : "") + (pp && !pp.hcl ? " HCl-гүй орчинд BaCO₃ хамт тунасан (эерэг алдаа)." : ""));
    return sc;
  }

  const I = {
    title: "Жингийн шинжилгээ: сульфатыг BaSO₄ болгон тунадасжуулж тодорхойлох",
    goal: "Дээж дэх сульфатыг HCl-тэй халуун орчинд <b>BaCl₂-ийн илүүдлээр BaSO₄</b> болгон тунадасжуулж, бүрэн тунадасжсаныг шалгах; үнсгүй шүүлтүүрээр шүүж <b>Cl⁻-гүй болтол угааж</b>, тигельд 800 " +
      "°C-д шатааж <b>тогтмол масс</b> хүртэл жинлэх; <b>жингийн хувиргах коэффициентоор</b> (F) SO₄²⁻, S, SO₃ эсвэл Na₂SO₄-ийн агуулгыг тооцож, тунадасжуулах нөхцөл (хэт ханалт, боловсруулалт, " +
      "угаалга, шатаалт) ба <b>алдааны эх үүсвэрийн</b> нөлөөг үнэлэх.",
    kit: ["Аналитик жин (d = 0.1 мг), салхины хамгаалалттай", "Шаазан тигель, тигелийн хавчаар", "Муфель зуух (≤ 1100 °C)", "Эксикатор (силикагель)", "Химийн аяга 400 мл, шилэн саваа, цахилгаан халаагуур, усан банн",
      "Үнсгүй нягт шүүлтүүр цаас, юүлүүр, штатив", "BaCl₂·2H₂O 5 % уусмал, HCl (1:1), AgNO₃ 1 % (Cl⁻-ийн сорил)", "Угаагч сав — халуун нэрмэл ус"],
    theory: "<p><b>Жингийн шинжилгээ</b> — тодорхойлох бүрэлдэхүүнийг уусдаггүй, тодорхой найрлагатай нэгдэл болгон тунадасжуулж, жинлэх хэлбэрт шилжүүлэн жинлэх арга. Ba²⁺ + SO₄²⁻ → BaSO₄↓, " +
      "K<sub>sp</sub>(BaSO₄) = 1.1·10⁻¹⁰ (25 °C). Тунадасжуулах ба жинлэх хэлбэр хоёулаа BaSO₄ (800 °C-д тогтвортой).</p>" +
      "<p><b>Жингийн хувиргах коэффициент</b> F = a·M(тодорхойлох)/(b·M(жинлэх)): SO₄²⁻ — 96.06/233.39 = <b>0.4116</b>; S — 0.1374; SO₃ — 0.3430; Na₂SO₄ — 0.6086. Агуулга w = " +
      "m(BaSO₄)·F/m<sub>дээж</sub>·100 % (ус — мг/л). Заншил: техникийн давс — Na₂SO₄ %, бордоо — SO₃ %, ус — SO₄²⁻ мг/л.</p>" +
      "<p><b>Талстын хэмжээ</b> харьцангуй хэт ханалтаас хамаарна (фон Веймарн): RSS = (Q − S)/S. Халуун, шингэн, HCl-тэй орчинд (S ихэснэ) урвалжийг дуслаар хутгаж нэмбэл Q бага — цөөн том талст; " +
      "хүйтэн, өтгөн, нэг дор нэмбэл олон жижиг талст (шүүлтүүрээр гарна, окклюз ихэснэ). <b>Боловсруулах</b> (Оствальдын боловсрох) үед жижиг талст уусаж томорч, хольц гадагшилна.</p>" +
      "<p><b>Нэгэн ионы нөлөө:</b> Ba²⁺-ийн илүүдэлд [SO₄²⁻] = K<sub>sp</sub>/[Ba²⁺] — уусалтын алдагдал багасна (10–50 % илүүдэл хангалттай; хэт их илүүдэл BaCl₂-ийн окклюзыг нэмнэ).</p>" +
      "<p><b>Алдааны эх үүсвэр:</b> (+) BaCl₂-ийн окклюз ба гадаргуугийн шингээлт (угааж арилгана — AgNO₃-аар Cl⁻-ийн сорил), HCl-гүй орчинд BaCO₃ хамт тунах, шатаагүй нүүрс; (−) дутуу тунадасжилт, " +
      "уусалт, шүүлтүүрээр гарах нарийн талст, нойтон цаасыг шууд халуунд шатаахад BaSO₄ + 4C → BaS + 4CO ангижрал, 1000 °C-ээс дээш задрал. Тогтмол масс — дараалсан хоёр жинлэлтийн зөрүү ≤ 0.3 мг. " +
      "Алдааны коэффициентууд, талстын хэмжээ — сургалтын утга.</p>",
    safety: "Барийн уусдаг давс (BaCl₂) <b>хортой</b> — залгихгүй, гараа угаана, хаягдлыг тусгай саванд цуглуулна. Хүчил шингэлэхдээ <b>хүчлийг усанд</b> хийнэ. Муфель зуух (800 °C): урт тигелийн " +
      "хавчаар, халуунд тэсвэртэй бээлий; халуун тигелийг эксикаторт хийж тагийг гулсуулж нээнэ. AgNO₃ арьсыг харлуулна. Хамгаалах шил, халаад өмсөнө.",
    steps: ["Хоосон тигелийг 800 °C-д шатааж, эксикаторт хөргөөд тогтмол масс (Δm ≤ 0.3 мг) хүртэл жинлэнэ",
      "Дээжийг HCl-ээр хүчиллэгжүүлж халаагаад халуун BaCl₂-ийг дуслаар хутгаж нэмнэ, боловсруулна",
      "Тунгалаг давхаргад BaCl₂ дусааж бүрэн тунадасжсаныг шалгана", "Үнсгүй шүүлтүүрээр шүүж, халуун усаар угааж, шүүгдсийг AgNO₃-аар Cl⁻-гүй болтол шалгана",
      "Шүүлтүүрийг тигельд нүүрсжүүлж, шатааж, тогтмол масс хүртэл жинлэнэ", "m(BaSO₄)·F-ээр агуулгыг тооцож, алдааны эх үүсвэрийг үнэлнэ"],
    params: [
      { k: "smp", n: "Дээж", opts: [["na", SMP.na.n], ["fert", SMP.fert.n], ["water", SMP.water.n]], v: "na" },
      { k: "frm", n: "Тодорхойлох хэлбэр (F)", opts: [["so4", "SO₄²⁻ (F = 0.4116)"], ["s", "S (F = 0.1374)"], ["so3", "SO₃ (F = 0.3430)"], ["na2", "Na₂SO₄ (F = 0.6086)"]], v: "so4" },
      { k: "vb", n: "BaCl₂ 5 %-ийн эзэлхүүн", u: "мл", min: 5, max: 40, step: 1, v: 15 },
      { k: "add", n: "Тунадасжуулах арга", opts: [["slow", "Халуун, шингэн, дуслаар хутгаж"], ["fast", "Хүйтэн, нэг дор асгаж"]], v: "slow" },
      { k: "hcl", n: "HCl-ээр хүчиллэгжүүлэх", bool: true, v: true },
      { k: "dig", n: "Боловсруулах хугацаа (усан банн)", u: "мин", min: 0, max: 120, step: 5, v: 30 },
      { k: "w", n: "Угаалгын тоо (10 мл халуун ус)", min: 0, max: 10, step: 1, v: 3 },
      { k: "char", n: "Шүүлтүүрийг нүүрсжүүлэх", opts: [["slow", "Аажмаар, агаар чөлөөтэй"], ["fast", "Нойтноор нь шууд халуун зууханд"]], v: "slow" },
      { k: "T", n: "Шатаах температур", u: "°C", min: 500, max: 1100, step: 50, v: 800 },
      { k: "cv", n: "График", opts: [["const", "Тогтмол масс хүртэл жинлэх"], ["err", "Алдааны эх үүсвэр (мг)"]], v: "const" },
    ],
    actions: [{ k: "cru", n: "Хоосон тигель шатааж жинлэх", icon: "fire" }, { k: "ppt", n: "BaCl₂ нэмж тунадасжуулах", icon: "drop", pri: true },
      { k: "chk", n: "Бүрэн тунадасжилтыг шалгах", icon: "eye" }, { k: "flt", n: "Шүүж угаах (AgNO₃ сорил)", icon: "flask" },
      { k: "ign", n: "Тунадастай тигель шатааж жинлэх", icon: "fire" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Шатаалт №", y: "m − m(сүүлийн), мг", type: "both", series: [{ n: "Хоосон тигель", c: "#2563eb" }, { n: "Тигель + BaSO₄", c: "#dc2626" }] },
    cols: ["Үе шат", "№ / тоо", "m, г", "Δm, мг", "Тайлбар"],
    view: { pos: [0.2, 7.0, 13.6], target: [-0.2, 1.1, -0.3] },
    reset() { seed = newSeed(); gen(); cw = []; clearPpt(); X.clearRows(); X.result(null); scene(); setChart(); },
    onParam(k) {
      if (k === "smp") { gen(); if (ppt) X.note("Шинэ дээж — тунадасжуулалтаас эхэлнэ"); clearPpt(); }
      else if (["vb", "add", "hcl", "dig"].includes(k) && ppt) { clearPpt(); X.note("Тунадасжуулалтын нөхцөл өөрчлөгдлөө — шинэ дээжээр давтана"); }
      else if (k === "w" && flt && +P.w > fw && !pw.length) X.note("«Шүүж угаах»-ыг дахин дарж нэмэлт угаалга хийнэ");
      else if (k === "char" && pw.length) X.note("Нүүрсжүүлэлт аль хэдийн хийгдсэн — дараагийн дээжинд нөлөөлнө");
      if (k !== "cv" && k !== "frm" && k !== "T" && k !== "w" && k !== "char") scene(); else furn();
      setChart();
    },
    onAction(k) {
      seq.finish();
      if (k === "cru") {
        if (pw.length) return X.note("Тигельд тунадас байна — хоосон тигелийг дахин жинлэх боломжгүй", true);
        if (cw.length >= 12) return X.note("Жинлэлт хангалттай", true);
        const m = weighCr(); cw.push(m); const d = cw.length > 1 ? (m - cw[cw.length - 2]) * 1000 : NaN, c = isC(cw);
        X.row(["Хоосон тигель", String(cw.length), m.toFixed(4), Number.isFinite(d) ? sg(d, 1) : "—", c ? "тогтмол ✓" : cw.length > 1 ? "дахин шатаана" : "эхний жинлэлт"]);
        cycle(m, false); if (c) { X.step(0); X.note(`Тогтмол масс: ${m.toFixed(4)} г (Δm = ${sg(d, 1)} мг)`); }
      } else if (k === "ppt") {
        if (ppt) return X.note("Тунадасжуулалт хийгдсэн — нөхцөлийг өөрчилбөл шинэ дээжээр давтана", true);
        pp = { vb: +P.vb, add: oneOf(P.add, ["slow", "fast"], "slow"), hcl: !!P.hcl, dig: +P.dig }; ppt = chem(pp); X.step(1);
        X.row(["Тунадасжуулалт", `${pp.vb} мл`, "—", "—", `BaCl₂ ${ppt.r >= 1 ? nf((ppt.r - 1) * 100, 0) + " % илүүдэл" : nf((1 - ppt.r) * 100, 0) + " % дутуу"}, d ≈ ${nf(ppt.d, 1)} мкм`]);
        pv = 0; pset = 0; milk = 0;
        for (let i = 0; i < 5; i++) seq.wait(0.12).call(() => X.drop([HX + 0.05, 2.6, HZ + 0.05], hp.topY + bk.y, "#bae6fd"));
        seq.add(1.0, (e) => { pv = e; milk = e; }).add(1.6, (e) => { pset = e; milk = 1 - e; });
        if (!pp.hcl) X.note("HCl-гүй орчинд BaCO₃ хамт тунадасжиж болно");
        if (pp.add === "fast") X.note("Хүйтэн, өтгөн, нэг дор — хэт ханалт их тул нарийн талст үүснэ");
      } else if (k === "chk") {
        if (!ppt) return X.note("Эхлээд тунадасжуулна уу", true);
        chk = true; const inc = ppt.r < 1;
        X.row(["BaCl₂ сорил", "1 дусал", "—", "—", inc ? "булингартай ✗ — SO₄²⁻ үлдсэн" : "тунгалаг ✓ — бүрэн тунадасжсан"]);
        X.drop([0.9 + rk.slots[0][0], 1.9, 2.2], 0.6, "#bae6fd", () => tubes[0].setColor(inc ? "#f8fafc" : "#e0f2fe", inc ? 0.92 : 0.3));
        X.note(inc ? "Тунгалаг давхаргад цагаан булингар — BaCl₂-ийн эзэлхүүнийг ихэсгээд дахин тунадасжуул" : "Шинэ булингар үүссэнгүй — тунадасжилт бүрэн", inc);
        if (!inc) X.step(2);
      } else if (k === "flt") {
        if (!ppt) return X.note("Эхлээд тунадасжуулна уу", true);
        if (pw.length) return X.note("Тунадас аль хэдийн тигельд шатаагдсан", true);
        if (flt && +P.w <= fw) return X.note(`Угаалга ${fw} удаа хийгдсэн — нэмэх бол угаалгын тоог ихэсгэнэ`, true);
        const first = !flt; fw = Math.max(+P.w, fw); flt = wash(fw); const pos = clPos();
        X.row(["Шүүх, угаах", `${fw} удаа`, "—", "—", pos ? `AgNO₃: булингартай ✗ (Cl⁻ ≈ ${sci(flt.cl)} М)` : "AgNO₃: тунгалаг ✓ (Cl⁻ илрэхгүй)"]);
        if (first) seq.add(1.3, (e) => { bk.setLevel(0.55 * (1 - e)); fbk.setLevel(0.62 * e); pv = 1 - e; }).call(() => { cake.visible = true; });
        seq.call(() => X.drop([2.88, 1.35, 1.9], 0.6, "#e0f2fe")).wait(0.3).call(() => { tubes[1].setLevel(0.45); tubes[1].setColor(pos ? "#f1f5f9" : "#e0f2fe", pos ? 0.9 : 0.3); });
        if (!pos) X.step(3);
        X.note(pos ? "Шүүгдсэнд Cl⁻ илэрлээ — угаалгын тоог нэмж «Шүүж угаах»-ыг дахин дар" : `Угаалга хангалттай (${fw} удаа) — Cl⁻ илрэхгүй`, pos);
      } else if (k === "ign") {
        if (!flt) return X.note("Эхлээд тунадасыг шүүж угаана уу", true);
        if (!cw.length) return X.note("Хоосон тигелийн массыг (тара) эхлээд тодорхойлно уу", true);
        if (pw.length >= 12) return X.note("Жинлэлт хангалттай", true);
        const first = !pw.length;
        if (first) { ch = oneOf(P.char, ["slow", "fast"], "slow"); if (clPos()) X.note("Cl⁻ угаагдаагүй тунадас — эерэг алдаа өгнө", true);
          if (!isC(cw)) X.note("Хоосон тигель тогтмол масстай биш — тара алдаатай", true); }
        pT.push(+P.T); Tm = Math.max(Tm, +P.T);
        const m = weighP(); pw.push(m); const d = pw.length > 1 ? (m - pw[pw.length - 2]) * 1000 : NaN, c = isC(pw);
        X.row(["Тигель + BaSO₄", String(pw.length), m.toFixed(4), Number.isFinite(d) ? sg(d, 1) : "—", c ? "тогтмол ✓" : pw.length > 1 ? "дахин шатаана" : `${+P.T} °C, эхний жинлэлт`]);
        cycle(m, first); if (c) X.step(4);
        if (first && +P.T < 700) X.note("700 °C-аас бага температурт цаасны нүүрс бүрэн шатахгүй", true);
      } else if (k === "res") summary();
      setChart();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); seq.run(dt);
      const lvl = bk.y, s = 0.012 + 0.0035 * Math.min(ppt ? ppt.d : 3, 12), nv = Math.round(NP * clamp(pv, 0, 1));
      for (let i = 0; i < NP; i++) {
        if (i >= nv || !ppt) { hide(pim, i); continue; }
        const p = PP[i], y = lerp(0.08 + p.y0 * Math.max(0.1, lvl - 0.1), p.yb, pset); put(pim, i, p.x * lerp(1, 0.85, pset), y, p.z, s);
      }
      U(pim); if (milk !== milk0 && (Math.abs(milk - milk0) > 0.01 || milk === 0)) { milk0 = milk; bk.setColor(mix("#e0f2fe", "#f8fafc", milk), 0.35 + 0.55 * milk); }
    },
    read() {
      const c = calc(), S = sm.S;
      return [[S.solid ? "Жигнэмэл" : "Дээжийн эзэлхүүн", S.solid ? nf(sm.ms, 4) : "200", S.solid ? "г" : "мл"],
        ["Хоосон тигель", cw.length ? nf(cw[cw.length - 1], 4) : "—", cw.length ? "г" : ""],
        ["Тигель + BaSO₄", pw.length ? nf(pw[pw.length - 1], 4) : "—", pw.length ? "г" : ""],
        ["Тогтмол масс (тигель / тунадас)", `${cw.length < 2 ? "…" : ck(isC(cw))} / ${pw.length < 2 ? "…" : ck(isC(pw))}`],
        ["m(BaSO₄)", c ? nf(c.mB * 1000, 1) : "—", c ? "мг" : ""], [`F (${frm()[0]} / BaSO₄)`, nf(Fk(), 4)],
        ["Агуулга", c ? nf(c.v, S.solid ? 2 : 0) : "—", c ? unit() : ""], ["BaCl₂ илүүдэл", ppt ? sg((ppt.r - 1) * 100, 0) : "—", ppt ? "%" : ""],
        ["Cl⁻ сорил (AgNO₃)", flt ? (clPos() ? "эерэг ✗" : "сөрөг ✓") : "—"]];
    },
    busy: () => seq.busy(),
    snap: () => ({ seed, cw: cw.slice(), pw: pw.slice(), pT: pT.slice(), pp, chk, fw, ch, Tm }),
    load(s) {
      if (!isObj(s)) return;
      seed = num(s.seed, 1, 4294967295, seed) >>> 0 || 1; gen();
      const ms = (a) => arr(a, 12).map((v) => num(v, 0, 1000, 0)).filter((v) => v > 1);
      cw = ms(s.cw); clearPpt();
      if (isObj(s.pp)) { pp = { vb: num(s.pp.vb, 5, 40, 15), add: oneOf(s.pp.add, ["slow", "fast"], "slow"), hcl: !!s.pp.hcl, dig: num(s.pp.dig, 0, 120, 30) }; ppt = chem(pp); chk = !!s.chk;
        fw = Math.round(num(s.fw, -1, 10, -1)); if (fw >= 0) { flt = wash(fw);
          pw = ms(s.pw); pT = arr(s.pT, 12).map((v) => num(v, 500, 1100, 800)).slice(0, pw.length); while (pT.length < pw.length) pT.push(800);
          if (pw.length) { ch = oneOf(s.ch, ["slow", "fast"], "slow"); Tm = num(s.Tm, 500, 1100, Math.max(...pT)); } } }
      scene(); setChart();
    },
    dispose() { seq.finish(); },
  };
  return I;
};

/* ======================= vol — эзлэхүүний шил савыг усыг жинлэх аргаар шалгах ======================= */
M.vol = (X) => {
  const P = X.p, RB = 8.0, GAM = 1.0e-5, D0 = 300; // жингийн чулууны нягт, г/мл; боросиликат 3.3-ын эзлэхүүний тэлэлт, 1/°C; унших зай, мм
  const GW = {
    p10: { n: "Бүрэн пипетк 10 мл", s: "Пипетк 10 мл", k: "pip", V: 10, tol: [0.020, 0.040], r: 1.5, t: 2.6, film: 0.006, blow: 0.022, fill: 0.0025 },
    p25: { n: "Бүрэн пипетк 25 мл", s: "Пипетк 25 мл", k: "pip", V: 25, tol: [0.030, 0.060], r: 1.75, t: 2.9, film: 0.015, blow: 0.03, fill: 0.004 },
    bur: { n: "Бюретка 50 мл (0.1 мл хуваарьтай)", s: "Бюретка 50 мл", k: "bur", V: 50, tol: [0.050, 0.100], r: 5.5, t: 6.7, film: 0.02, blow: 0, fill: 0.007 },
    f100: { n: "Хэмжүүрийн колба 100 мл", s: "Колба 100 мл", k: "fl", V: 100, tol: [0.10, 0.20], r: 6.5, t: 7.7, film: 0, blow: 0, fill: 0.012 },
    f250: { n: "Хэмжүүрийн колба 250 мл", s: "Колба 250 мл", k: "fl", V: 250, tol: [0.15, 0.30], r: 7.5, t: 8.7, film: 0, blow: 0, fill: 0.02 },
  };
  const GK = Object.keys(GW), gwo = () => GW[P.gw] || GW.p25, ci = () => (P.cls === "B" ? 1 : 0);
  const rhoW = (t) => 0.99997495 * (1 - ((t - 3.983035) ** 2 * (t + 301.797)) / (522528.9 * (t + 69.34881))); // Танака (2001), г/мл
  const rhoA = (t, p) => (0.34848 * p - 0.009 * 50 * Math.exp(0.061 * t)) / (273.15 + t) / 1000; // CIPM-ийн хялбаршуулсан, h = 50 %, г/мл
  const Zf = (t, p) => (1 / (rhoW(t) - rhoA(t, p))) * (1 - rhoA(t, p) / RB);
  const v20 = (r) => r.I * Zf(r.t, r.pa) * (1 - GAM * (r.t - 20));
  const parV = (g, e) => ((e * g.t) / D0) * Math.PI * g.r ** 2 / 1000; // параллаксын эзлэхүүн, мл (нүд e мм дээр)
  let seed = newSeed(), recs = [], nrep = 0;

  // шил савны «жинхэнэ» багтаамж (seed-ээс, сургалтын): бюретка — уншилтаас хамаарсан засварын муруй
  function item(gw = P.gw, cls = P.cls) {
    const g = GW[gw] || GW.p25, tol = g.tol[cls === "B" ? 1 : 0], R = rng(seed ^ hs(gw + cls));
    return { g, tol, dev: (2 * R() - 1) * 1.25 * tol, a: (2 * R() - 1) * 0.7 * tol, b: (2 * R() - 1) * 0.5 * tol, ph: R() * 6.283 };
  }
  const cap = (it, v) => (it.g.k === "bur" ? v + it.a * (Math.sin((Math.PI * v / 50) * 1.5 + it.ph) - Math.sin(it.ph)) + (it.b * v) / 50 : it.g.V + it.dev);
  function rep() {
    const it = item(), g = it.g, i = nrep++, t = +P.T, pa = +P.pa, nom = g.k === "bur" ? +P.bv : g.V;
    let V = cap(it, nom); const pv = parV(g, +P.eye);
    V += g.k === "bur" ? pv : -pv;                                            // бюретка: уншилт бага → их гаргана; пипетк/колба: дутуу дүүргэнэ
    if (g.k !== "fl") V -= g.film * (Math.exp(-P.wait / 5) - Math.exp(-3));     // урсгалтын хүлээлт (15 с-д тохируулсан)
    if (g.k === "pip" && P.blow) V += g.blow;                                 // үзүүрийн үлдэгдлийг үлээх (TD Ex-д буруу)
    V += g.fill * nz(seed, i, 1);
    const ra = rhoA(t, pa), VT = V / (1 - GAM * (t - 20));
    const I = Math.round((VT * (rhoW(t) - ra) / (1 - ra / RB) + 0.0001 * nz(seed, i, 2) * (g.k === "fl" ? 1.4 : 1)) * 1e4) / 1e4;
    const r = { gw: P.gw, cls: P.cls, nom, t, pa, eye: +P.eye, wait: +P.wait, blow: !!P.blow, I };
    recs.push(r); if (recs.length > 60) recs.shift();
    return r;
  }
  function stats() {
    const g = gwo(), it = item(), rs = recs.filter((r) => r.gw === P.gw && r.cls === P.cls), n = rs.length;
    if (!n) return { n, g, it, rs };
    if (g.k === "bur") {
      const grp = {}; for (const r of rs) (grp[r.nom] ||= []).push(v20(r) - r.nom);
      const keys = Object.keys(grp).map(Number).sort((a, b) => a - b), mc = keys.map((k) => grp[k].reduce((s, v) => s + v, 0) / grp[k].length);
      let ss = 0, df = 0; keys.forEach((k, j) => { for (const v of grp[k]) ss += (v - mc[j]) ** 2; df += grp[k].length - 1; });
      const ji = mc.reduce((b, v, j) => (Math.abs(v) > Math.abs(mc[b]) ? j : b), 0), last = rs[rs.length - 1].nom, li = keys.indexOf(last);
      return { n, g, it, rs, bur: true, keys, mc, s: df > 0 ? Math.sqrt(ss / df) : NaN, e: mc[ji], eNom: keys[ji], nom: last, mean: last + mc[li],
        acc: Math.max(...keys.map((k, j) => Math.abs(k + mc[j] - cap(it, k)))) };
    }
    const vs = rs.map(v20), mean = vs.reduce((s, v) => s + v, 0) / n, s = n > 1 ? Math.sqrt(vs.reduce((q, v) => q + (v - mean) ** 2, 0) / (n - 1)) : NaN;
    return { n, g, it, rs, mean, s, e: mean - g.V, nom: g.V, acc: Math.abs(mean - cap(it, g.V)), mI: rs.reduce((q, r) => q + r.I, 0) / n };
  }

  /* ---- 3D ---- */
  const PX = 0.6, PZ = -0.3, BX = 4.5, BZ = -0.3, FLX = 2.5, FLZ = 1.2, TIP = 1.3;
  const bal = balance(X, { w: 2.6 }); X.add(bal.g, BX, 0, BZ); X.tag(bal.g, "Аналитик жин 200 г, d = 0.1 мг (салхины хамгаалалттай)");
  const PAN = [BX, bal.panY, BZ], DEL = [PX, 0.22, PZ], FILL = [FLX, 0, FLZ];
  const st = X.stand(7); X.add(st.g, PX, 0, PZ + 0.55); st.clamp(4.3, 1.05); X.tag(st.g, "Штатив, хавчаар");
  const wf = new T.Group(); X.g.add(wf); X.tag(wf, "Таглаатай жинлүүрийн колба");
  const wfv = X.vessel("flask", { r: 0.4, h: 0.95, color: "#bfdbfe", op: 0.5, level: 0 }); wf.add(wfv.g);
  const stop = X.cyl(0.085, 0.07, 0.14, "#e5e7eb", { r: 0.4 }); stop.position.y = 0.99; wf.add(stop);
  function pipette(big) {
    const b = big ? 0.2 : 0.155, Lp = big ? 4.3 : 3.8, y1 = big ? 1.5 : 1.35, y2 = big ? 2.7 : 2.35, mk = y2 + (big ? 0.75 : 0.65);
    const out = [[0.008, 0], [0.02, 0.03], [0.036, 0.3], [0.036, y1], [b, y1 + 0.25], [b, y2 - 0.25], [0.036, y2], [0.036, Lp]];
    const inn = [[0.001, 0.02], [0.011, 0.04], [0.024, 0.3], [0.024, y1], [b - 0.015, y1 + 0.26], [b - 0.015, y2 - 0.26], [0.024, y2], [0.024, Lp]];
    const g = new T.Group(); X.add(g, PX, TIP, PZ); const gl = X.lathe(out, X.glass(), { seg: 24 }); gl.renderOrder = 2; g.add(gl);
    const q = liq(X, inn, "#93c5fd", 0.7); g.add(q.mesh);
    const ring = X.cyl(0.04, 0.04, 0.016, "#0f172a", { open: true, seg: 20 }); ring.position.y = mk; g.add(ring);
    const lb = X.text(big ? "25 мл" : "10 мл", { w: 0.26, size: 44, color: "#0f172a" }); lb.position.set(0, (y1 + y2) / 2, b + 0.012); g.add(lb);
    X.tag(g, `Бүрэн пипетк ${big ? 25 : 10} мл (TD Ex, 20 °C) — цагираг тэмдэгтэй`);
    return { g, q, mk };
  }
  function vflask(big) {
    const R = big ? 0.72 : 0.55, n = big ? 0.095 : 0.075, H = big ? 3.3 : 2.7, yb = R * 1.55, mk = big ? 2.6 : 2.15;
    const out = [[0.001, 0], [R * 0.7, 0], [R * 0.95, 0.12], [R, R * 0.55], [R * 0.85, R * 1.15], [n * 1.6, yb], [n, yb + 0.15], [n, H], [n * 1.2, H + 0.03]];
    const inn = out.slice(0, -1).map(([r, y]) => [Math.max(0.001, r - 0.02), Math.max(0.03, y)]);
    const g = new T.Group(); X.add(g, ...FILL); const gl = X.lathe(out, X.glass(), { seg: 32 }); gl.renderOrder = 2; g.add(gl);
    const q = liq(X, inn, "#93c5fd", 0.6); g.add(q.mesh);
    const ring = X.cyl(n + 0.004, n + 0.004, 0.016, "#0f172a", { open: true, seg: 20 }); ring.position.y = mk; g.add(ring);
    const lb = X.text(big ? "250 мл\n20 °C In" : "100 мл\n20 °C In", { w: R * 0.9, size: 44, color: "#0f172a" }); lb.position.set(0, R * 0.62, R * 0.99); g.add(lb);
    X.tag(g, `Хэмжүүрийн колба ${big ? 250 : 100} мл (TC — «багтаах», In)`);
    return { g, q, mk };
  }
  const pip = { p10: pipette(false), p25: pipette(true) }, fl = { f100: vflask(false), f250: vflask(true) };
  const bur = X.vessel("burette", { r: 0.1, h: 5.2, color: "#93c5fd", op: 0.55, level: 1, marks: 50, every: 5, markLabels: (i) => 50 - i });
  X.add(bur.g, PX, TIP, PZ); X.tag(bur.g, "Бюретка 50 мл (0.1 мл хуваарь)");
  const wbk = X.vessel("beaker", { r: 0.6, h: 1.35, color: "#bfdbfe", op: 0.45, level: 0.7 }); X.add(wbk.g, -2.2, 0, 0.9); X.tag(wbk.g, "Нэрмэл ус — лабораторийн температурт тогтоосон");
  const th = new T.Group(); X.add(th, -2.0, 0.12, 0.85); th.rotation.z = -0.12; X.tag(th, "Термометр (0.1 °C)");
  const thg = X.cyl(0.035, 0.035, 2.0, X.glass(), { seg: 12 }); thg.renderOrder = 2; th.add(thg);
  const thb = X.sphere(0.045, "#dc2626", { seg: 10 }); thb.position.y = 0.04; th.add(thb);
  const thc = X.cyl(0.014, 0.014, 1, "#dc2626", { seg: 8 }); thc.position.y = 0.06; th.add(thc);
  X.add(X.cyl(0.06, 0.06, 1.25, "#475569", { m: 0.5 }), -4.7, 0, -1.0); X.add(X.cyl(0.4, 0.45, 0.06, "#334155"), -4.7, 0, -1.0);
  const mag = X.screen(3.4, 2.4, { px: 720, bg: "#f8fafc" }); X.add(mag.mesh, -4.7, 2.45, -0.98, 0.32); X.tag(mag.mesh, "Мениск ба параллаксын томруулсан зураг");
  const eye = new T.Group(); X.g.add(eye); X.tag(eye, "Нүдний байрлал — менискийн доод ирмэгийг нүдний түвшинд уншина");
  eye.add(X.sphere(0.13, "#f8fafc", { seg: 16 }));
  const iris = X.cyl(0.065, 0.065, 0.02, "#1d4ed8"); iris.rotation.z = -Math.PI / 2; iris.position.x = 0.12; eye.add(iris);
  const pupil = X.cyl(0.03, 0.03, 0.024, "#0f172a"); pupil.rotation.z = -Math.PI / 2; pupil.position.x = 0.124; eye.add(pupil);
  const sight = X.box(0.014, 1, 0.014, own(X, "#ef4444", { op: 0.85 })); X.g.add(sight);
  X.add(X.bottle({ label: "H₂O", amber: false, h: 1.5 }), -2.7, 0, -2.0); X.add(washBottle(X), -0.9, 0, 1.7);
  X.label("Мениск (томруулсан)", [-4.7, 3.95, -1.0]); X.label("Аналитик жин", [BX, 2.75, BZ]); X.label("Шалгах шил сав", [PX + 0.9, 6.3, PZ]);
  const seq = seqr();

  const markY = () => { const g = gwo(); if (g.k === "pip") return TIP + pip[P.gw].mk; if (g.k === "bur") return TIP + lerp(bur.prof.y0, bur.prof.y1, (50 - +P.bv) / 50); return fl[P.gw].mk; };
  function eyeUpd() {
    const g = gwo(), gx = g.k === "fl" ? FILL[0] : PX, gz = g.k === "fl" ? FILL[2] : PZ, my = markY();
    eye.position.set(gx - 1.15, my + +P.eye * 0.012, gz + 0.45);
    _v.set(gx - eye.position.x, my - eye.position.y, gz - eye.position.z); const L0 = _v.length(); _q.setFromUnitVectors(UPV, _v.normalize());
    sight.position.copy(eye.position); sight.quaternion.copy(_q); sight.scale.set(1, L0, 1);
  }
  function drawMag() {
    const g = gwo(), e = +P.eye, pv = parV(g, e), b = g.k === "bur", dv = b ? pv : -pv;
    mag.set((c, W, H) => {
      txt(c, "Мениск ба параллакс", 22, 32, { f: F(30, 800) }); txt(c, g.s, W - 22, 32, { f: F(24, 700), c: "#475569", a: "right" });
      const cx = W * 0.64, tw = b ? 150 : 112, ym = H * 0.55, x0 = cx - tw / 2, x1 = cx + tw / 2, ex = 76, ey = ym - e * 2.6;
      c.fillStyle = "#bfdbfe"; c.beginPath(); c.moveTo(x0, ym - 18); c.quadraticCurveTo(cx, ym + 18, x1, ym - 18); c.lineTo(x1, H - 86); c.lineTo(x0, H - 86); c.closePath(); c.fill();
      ln(c, x0, 66, x0, H - 86, "#64748b", 4); ln(c, x1, 66, x1, H - 86, "#64748b", 4);
      if (b) { for (let i = -7; i <= 7; i++) { const y = ym + i * 18; ln(c, x0, y, x0 + (i % 5 === 0 ? 38 : 22), y, "#0f172a", 2);
      } }
      else { c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.beginPath(); c.ellipse(cx, ym, tw / 2, Math.abs(e) * 0.45 + 1.5, 0, 0, Math.PI * 2); c.stroke();
        txt(c, "цагираг тэмдэг", x1 + 12, ym, { f: F(20, 700), c: "#334155" }); }
      ln(c, ex + 26, ey, cx, ym, "#ef4444", 3, [12, 7]);
      if (b) for (const i of [-5, 0, 5]) { const y = ym + i * 18; c.fillStyle = "rgba(248,250,252,.92)"; c.fillRect(x0 - 56, y - 12, 50, 24); txt(c, nf(+P.bv + i * 0.1, 1), x0 - 8, y, { a: "right", f: F(20, 700) }); }
      const ys = ey + (ym - ey) * (x0 - ex) / (cx - ex); c.fillStyle = "#ef4444"; c.beginPath(); c.arc(x0, ys, 7, 0, 7); c.fill();
      c.fillStyle = "#ffffff"; c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.beginPath(); c.ellipse(ex, ey, 28, 16, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = "#1d4ed8"; c.beginPath(); c.arc(ex + 8, ey, 10, 0, 7); c.fill(); c.fillStyle = "#0f172a"; c.beginPath(); c.arc(ex + 9, ey, 4.5, 0, 7); c.fill();
      txt(c, e === 0 ? "Нүд менискийн түвшинд ✓" : `Нүд ${sg(e, 0)} мм ${e > 0 ? "дээр" : "доор"}`, 22, H - 56, { f: F(24, 800), c: e === 0 ? "#15803d" : "#b45309" });
      txt(c, `ΔV ≈ ${sg(dv, 4)} мл`, 22, H - 22, { f: F(26, 800), c: Math.abs(pv) > g.tol[0] ? "#dc2626" : "#0f172a" });
      txt(c, `хүлцэл A ±${nf(g.tol[0], 3)} мл`, W - 22, H - 22, { a: "right", f: F(22, 700), c: "#475569" });
      if (!b && e !== 0) txt(c, "цагираг зууван харагдана", W - 22, H - 56, { a: "right", f: F(20, 700), c: "#b45309" });
    });
  }
  function scene() {
    seq.finish(); const k = P.gw, g = gwo();
    pip.p10.g.visible = k === "p10"; pip.p25.g.visible = k === "p25"; bur.g.visible = k === "bur"; fl.f100.g.visible = k === "f100"; fl.f250.g.visible = k === "f250";
    wf.visible = g.k !== "fl"; wf.position.set(...PAN); wfv.setLevel(0); bur.setLevel(1);
    for (const p of Object.values(pip)) p.q.set(0.02); for (const f of Object.values(fl)) { f.g.position.set(...FILL); f.q.set(0.03); }
    const ss = stats(); bal.show(ss.n ? ss.rs[ss.n - 1].I.toFixed(4) + " g" : "0.0000 g");
    thc.scale.y = clamp(+P.T / 40, 0.05, 1) * 1.8; eyeUpd(); drawMag();
  }
  function animRep(r) {
    const g = gwo(), vis = clamp(parV(g, r.eye) * (g.k === "pip" ? 60 : 1.2), -0.3, 0.3), show = () => bal.show(r.I.toFixed(4) + " g");
    bal.show("0.0000 g"); wfv.setLevel(0);
    if (g.k === "pip") { const p = pip[P.gw], tipL = r.blow ? 0.02 : 0.1;
      seq.add(0.5, (e) => p.q.set(lerp(0.02, p.mk + 0.16, e))).add(0.3, (e) => p.q.set(lerp(p.mk + 0.16, p.mk - vis, e))).hop(wf, DEL, 0.8, 0.6)
        .add(1.0, (e) => { p.q.set(lerp(p.mk - vis, tipL, e)); wfv.setLevel(0.2 + 0.25 * (g.V / 25) * e); }).wait(0.3).hop(wf, PAN, 0.9, 0.6, show).add(0.2, (e) => p.q.set(lerp(tipL, 0.02, e)));
    } else if (g.k === "bur") { const l0 = bur.level;
      seq.add(0.3, (e) => bur.setLevel(lerp(l0, 1, e))).hop(wf, DEL, 0.8, 0.6).add(1.2, (e) => { bur.setLevel((50 - r.nom * e) / 50); wfv.setLevel((0.15 + 0.6 * r.nom / 50) * e); })
        .wait(0.3).hop(wf, PAN, 0.9, 0.6, show);
    } else { const f = fl[P.gw];
      seq.hop(f.g, FILL, 0.6, 0.5, () => f.q.set(0.03)).add(1.1, (e) => f.q.set(lerp(0.03, f.mk - vis, e))).hop(f.g, PAN, 0.9, 0.7, show);
    }
  }
  function setChart() {
    const s = stats(), g = s.g, tA = g.tol[0], tB = g.tol[1];
    const lines = [{ y: tA, n: "A", c: "#16a34a" }, { y: -tA, c: "#16a34a" }, { y: tB, n: "B", c: "#f59e0b" }, { y: -tB, c: "#f59e0b" }];
    if (g.k === "bur") {
      X.chartCfg({ x: "Бюреткийн уншилт, мл", y: "Засвар V₂₀ − V(уншсан), мл", type: "both", series: [{ n: "Засвар", c: "#2563eb" }], lines, xr: [0, 50], yr: null });
      X.plotSet(0, s.n ? s.keys.map((k, j) => [k, +s.mc[j].toFixed(4)]) : []); return;
    }
    X.chartCfg({ x: "Давталт №", y: "V₂₀ − V(нэрлэсэн), мл", type: "both", series: [{ n: "V₂₀ − V", c: "#2563eb" }], lines, xr: [0.5, Math.max(5, s.n) + 0.5], yr: null });
    X.plotSet(0, s.n ? s.rs.map((r, j) => [j + 1, +(v20(r) - g.V).toFixed(4)]) : []);
  }
  function addRow(r) {
    const g = GW[r.gw], n = recs.filter((q) => q.gw === r.gw && q.cls === r.cls).length, V = v20(r);
    X.row([`${g.s} (${r.cls})`, String(n), g.k === "bur" ? nf(r.nom, 2) : String(r.nom), nf(r.t, 1), r.I.toFixed(4), Zf(r.t, r.pa).toFixed(5), V.toFixed(4), sg(V - r.nom, 4)]);
  }
  function doRep(anim) {
    const r = rep(); addRow(r); if (anim) animRep(r);
    const s = stats(), good = (q) => Math.abs(q.eye) <= 5 && (s.g.k === "fl" || (Math.abs(q.wait - 15) <= 3 && !(s.g.k === "pip" && q.blow)));
    X.step(0); if (good(r)) X.step(2); if (s.n >= 5) X.step(3); if (s.rs.some(good) && s.rs.some((q) => !good(q))) X.step(5);
  }
  function summary() {
    const s = stats(), g = s.g, tol = g.tol[ci()], n = s.n, rs = s.rs;
    const eyeOk = n > 0 && rs.every((r) => Math.abs(r.eye) <= 5), drOk = n > 0 && rs.every((r) => g.k === "fl" || (Math.abs(r.wait - 15) <= 3 && !(g.k === "pip" && r.blow)));
    const tOk = n > 0 && rs.every((r) => Math.abs(r.t - rs[0].t) <= 0.5), repOk = n > 1 && s.s <= tol / 2;
    const cov = g.k === "bur" ? (s.keys || []).length >= 3 : new Set(recs.map((r) => r.gw + r.cls)).size >= 2, accOk = n > 0 && s.acc <= tol / 3;
    const crit = [[`Давталт ≥ 5 (≥ 3 — 10 оноо): n = ${n}`, n >= 5, n >= 5 ? 20 : n >= 3 ? 10 : 0], ["Мениск нүдний түвшинд (|нүд| ≤ 5 мм)", eyeOk, 15],
      [g.k === "fl" ? "Колба (TC) — урсгалтын алдаагүй" : "Урсгалт: 15 с хүлээж, үзүүрийг үлээгээгүй", drOk, 15], ["Усны температур тогтвортой (±0.5 °C)", tOk, 5],
      [`Давтагдал s ≤ хүлцэл/2 (${nf(tol / 2, 3)} мл)`, repOk, 15], [g.k === "bur" ? "Бюреткийн ≥ 3 хэсгийг шалгасан (засварын муруй)" : "≥ 2 шил сав/ангийг харьцуулсан", cov, 10],
      ["Арга зүйн нарийвчлал: |V̄ − V(жинхэнэ)| ≤ хүлцэл/3", accOk, 20]];
    const sc = crit.reduce((q, c, i) => q + (i === 0 ? c[2] : c[1] ? c[2] : 0), 0); X.step(4);
    let body = "Хэмжилт алга — «Нэг давталт» дарна уу.";
    if (n) {
      const ae = Math.abs(s.e), cls = ae <= g.tol[0] ? "A" : ae <= g.tol[1] ? "B" : "", okM = cls === "A" || (cls === "B" && P.cls === "B");
      const vtrue = g.k === "bur" ? cap(s.it, s.eNom) - s.eNom : cap(s.it, g.V) - g.V, t = rs[n - 1].t, pa = rs[n - 1].pa;
      body = `${esc(g.n)}, шошго <b>${esc(P.cls)} анги</b>; n = ${n}. ` + (g.k === "bur" ? `Хамгийн их засвар ${sg(s.e, 4)} мл (${nf(s.eNom, 0)} мл-т)` :
        `V̄₂₀ = <b>${nf(s.mean, 4)} мл</b>, s = ${nf(s.s, 4)} мл (CV ${nf(s.s / s.mean * 100, 3)} %), системийн алдаа e = <b>${sg(s.e, 4)} мл</b>`) +
        `; хүлцэл A ±${nf(g.tol[0], 3)}, B ±${nf(g.tol[1], 3)} мл → ${cls ? `<b>${cls} ангид</b> тэнцэнэ` : "<b>аль ч ангид тэнцэхгүй</b>"} ${ck(okM)}${okM ? "" : " (шошгоны ангид нийцэхгүй)"}.<br>` +
        `Z = ${nf(Zf(t, pa), 5)} мл/г (t = ${nf(t, 1)} °C: ρ<sub>ус</sub> = ${nf(rhoW(t), 6)} г/мл; p = ${pa} гПа: ρ<sub>агаар</sub> = ${nf(rhoA(t, pa) * 1000, 3)} кг/м³).` +
        (g.k !== "bur" ? ` Засваргүй тооцвол (V = I/1 г/мл) V̄ = ${nf(s.mI, 4)} мл — ${nf((s.mI - s.mean) / s.mean * 100, 2)} %: ` +
          `${Math.abs(s.mI - s.mean) > g.tol[0] ? "хүлцлээс их — нягт, агаарын хөвөх хүчний засвар заавал" : "хүлцлийн дотор"}.` : "") +
        ` Сургалтын загварын жинхэнэ ${g.k === "bur" ? "засвар" : "хазайлт"} ${sg(vtrue, 4)} мл.`;
    }
    X.result(`<b>Шил савны шалгалт — ${sc}/100</b><br>` + crit.map((c, i) => `${i === 0 ? ck(c[2] > 0) : ck(c[1])} ${c[0]}`).join("<br>") + "<br>" + body);
    return sc;
  }

  const I = {
    title: "Эзлэхүүний шил савыг жинлэх аргаар шалгах (калибровк)",
    goal: "Пипетк, бюретка, хэмжүүрийн колбын <b>бодит эзлэхүүнийг</b> нэрмэл усны массаар тодорхойлж, усны нягт, агаарын хөвөх хүч, шилний тэлэлтийн засвартай <b>V₂₀</b>-г тооцох; давтан хэмжилтийн " +
      "дундаж ба стандарт хазайлтаар системийн, санамсаргүй алдааг тогтоож <b>A ба B ангийн хүлцэлтэй</b> харьцуулах; мениск уншилтын <b>параллакс</b>, урсгалтын хүлээлт, үзүүрийн үлдэгдэл, " +
      "температурын засварын нөлөөг туршиж үнэлэх.",
    kit: ["Аналитик жин (200 г, d = 0.1 мг), салхины хамгаалалттай", "Таглаатай жинлүүрийн колба", "Бүрэн пипетк 10 ба 25 мл, бюретка 50 мл, хэмжүүрийн колба 100 ба 250 мл (A/B анги)",
      "Нэрмэл ус (лабораторийн T-д 1 цаг тогтоосон), термометр 0.1 °C", "Барометр", "Пипетк дүүргэгч (резин лийр)"],
    theory: "<p><b>Жинлэх арга</b> (ISO 4787-ийн зарчим): шил саваас гаргасан (TD, «Ex» — пипетк, бюретка) эсвэл багтаасан (TC, «In» — хэмжүүрийн колба) нэрмэл усыг жинлэж эзлэхүүнд шилжүүлнэ: <b>V₂₀ = " +
      "I·Z·[1 − γ(t − 20)]</b>, <b>Z = 1/(ρ<sub>W</sub> − ρ<sub>A</sub>)·(1 − ρ<sub>A</sub>/ρ<sub>B</sub>)</b>. I — жингийн заалт, ρ<sub>W</sub>(t) — усны нягт (Танакагийн томьёо; 20 °C-д 0.998207 " +
      "г/мл), ρ<sub>A</sub> — агаарын нягт (CIPM: (0.34848p − 0.009h·e<sup>0.061t</sup>)/(273.15 + t) кг/м³; Улаанбаатарт p ≈ 865 гПа → ≈ 1.02 кг/м³), ρ<sub>B</sub> = 8.0 г/см³ — жингийн чулуу, γ ≈ " +
      "1·10⁻⁵ °C⁻¹ — боросиликат 3.3 шилний эзлэхүүний тэлэлт. Шил сав 20 °C-д тохируулагдсан.</p>" +
      "<p><b>Хүлцэл</b> (хамгийн их зөвшөөрөгдөх алдаа; ISO 648, 385, 1042): пипетк 10 мл A ±0.020, B ±0.040; 25 мл A ±0.030, B ±0.060; бюретка 50 мл A ±0.05, B ±0.10; колба 100 мл A ±0.10, B " +
      "±0.20; 250 мл A ±0.15, B ±0.30 мл. Системийн алдаа e = V̄₂₀ − V<sub>нэр</sub>, санамсаргүй алдаа — стандарт хазайлт s. Бюреткийг хэсэг хэсгээр (0–10, 0–20 … мл) шалгаж засварын муруй " +
      "гаргана.</p>" +
      "<p><b>Мениск ба параллакс:</b> ус шилийг норгодог тул мениск хотгор — <b>доод ирмэгийг</b> нүдний түвшинд уншина. Нүд h мм дээр байвал уншилт δh ≈ h·t/D-ээр (t — хуваарь ба менискийн зай, D " +
      "≈ 300 мм) шилжиж, ΔV = πr²·δh алдаа өгнө: нарийн хүзүүтэй пипеткт өчүүхэн, өргөн бюретка, колбод хүлцлээс давж болно. Цагираг тэмдэг нүд зөв байхад нэг шулуун, буруу үед зууван харагдана. " +
      "Пипетк: чөлөөт урсгалын дараа <b>15 с хүлээж</b>, үзүүрийг савны ханад хүргэнэ, үлдэгдлийг <b>үлээхгүй</b>. Хальсны үлдэгдэл, дүүргэлтийн тархалт — сургалтын утга.</p>",
    safety: "Пипеткийг <b>амаар сорохгүй</b> — дүүргэгч лийр хэрэглэнэ. Пипеткийг дүүргэгчид зөөлөн эргүүлж углана (хагарч гар зүсэхээс сэргийл). Жинг тэгш, чичиргээгүй ширээнд, салхины хамгаалалтын " +
      "хаалгыг хааж жинлэнэ; хүйтэн/халуун савыг шууд жинлэхгүй (конвекц). Асгарсан усыг тэр даруй арчина.",
    steps: ["Нэрмэл усны T ба агаарын даралтыг тэмдэглэнэ", "Шил сав ба шошгон дээрх ангийг сонгоно", "Менискийг нүдний түвшинд тохируулж дүүргээд, 15 с хүлээж шилжүүлнэ, жинлэнэ",
      "5–10 давталт хийж V₂₀-г Z-ээр тооцно", "Дундаж, s, e-г хүлцэлтэй харьцуулж ангид тэнцэх эсэхийг шийднэ", "Параллакс, хүлээлт, үлээлтийн нөлөөг туршиж харьцуулна"],
    params: [
      { k: "gw", n: "Шил сав", opts: GK.map((k) => [k, GW[k].n]), v: "p25" },
      { k: "cls", n: "Шошгон дээрх анги", opts: [["A", "A анги"], ["B", "B анги"]], v: "A" },
      { k: "bv", n: "Бюреткийн шалгах хэсэг", opts: [["10", "0 → 10 мл"], ["20", "0 → 20 мл"], ["30", "0 → 30 мл"], ["40", "0 → 40 мл"], ["50", "0 → 50 мл"]], v: "10" },
      { k: "T", n: "Усны температур", u: "°C", min: 15, max: 30, step: 0.5, v: 22 },
      { k: "pa", n: "Агаарын даралт", u: "гПа", min: 800, max: 1030, step: 5, v: 865 },
      { k: "eye", n: "Нүдний өндөр менискээс (+ дээр)", u: "мм", min: -60, max: 60, step: 5, v: 0 },
      { k: "wait", n: "Урсгасны дараах хүлээлт", u: "с", min: 0, max: 30, step: 1, v: 15 },
      { k: "blow", n: "Пипеткийн үзүүрийн үлдэгдлийг үлээх", bool: true, v: false },
    ],
    actions: [{ k: "rep", n: "Нэг давталт (дүүргэх → шилжүүлэх → жинлэх)", icon: "rec", pri: true }, { k: "rep5", n: "5 давталт", icon: "plus" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Давталт №", y: "V₂₀ − V(нэрлэсэн), мл", type: "both", series: [{ n: "V₂₀ − V", c: "#2563eb" }] },
    cols: ["Шил сав", "№", "V(нэр/уншсан), мл", "t, °C", "I, г", "Z, мл/г", "V₂₀, мл", "V₂₀ − V, мл"],
    view: { pos: [0.0, 6.8, 14.2], target: [-0.4, 2.0, -0.3] },
    reset() { seed = newSeed(); recs = []; nrep = 0; X.clearRows(); X.result(null); scene(); setChart(); },
    onParam(k) {
      if (k === "gw" || k === "cls") { X.step(1); scene(); setChart(); return; }
      if (k === "T" || k === "pa") { X.step(0); thc.scale.y = clamp(+P.T / 40, 0.05, 1) * 1.8; return; }
      if (k === "bv" && gwo().k !== "bur") X.note("Бюреткийн хэсэг — зөвхөн бюреткийг сонгосон үед");
      if (k === "blow" && gwo().k !== "pip") X.note("Үлээлт зөвхөн пипеткт хамаарна");
      eyeUpd(); drawMag();
    },
    onAction(k) {
      seq.finish();
      if (k === "rep") doRep(true);
      else if (k === "rep5") { for (let i = 0; i < 5; i++) doRep(i === 4); X.note("5 давталт бүртгэгдлээ"); }
      else if (k === "res") summary();
      setChart();
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); seq.run(dt); const p = pip[P.gw]; if (p) p.q.upd(); const f = fl[P.gw]; if (f) f.q.upd(); },
    read() {
      const s = stats(), g = s.g, last = s.n ? s.rs[s.n - 1] : null;
      return [["Шил сав", `${g.s}, ${P.cls} анги`], ["Давталт n", String(s.n)], ["Сүүлийн I", last ? last.I.toFixed(4) : "—", last ? "г" : ""],
        ["Z (t, p)", nf(Zf(+P.T, +P.pa), 5), "мл/г"], ["ρ(ус, t)", nf(rhoW(+P.T), 6), "г/мл"],
        [g.k === "bur" ? `Засвар (${s.n ? nf(s.nom, 0) : "—"} мл)` : "V̄₂₀ ± s", s.n ? (g.k === "bur" ? sg(s.mean - s.nom, 4) : `${nf(s.mean, 4)} ± ${s.n > 1 ? nf(s.s, 4) : "—"}`) : "—", s.n ? "мл" : ""],
        ["Системийн алдаа e", s.n ? sg(s.e, 4) : "—", s.n ? "мл" : ""], ["Хүлцэл A / B", `±${nf(g.tol[0], 3)} / ±${nf(g.tol[1], 3)}`, "мл"]];
    },
    busy: () => seq.busy(),
    snap: () => ({ seed, n: nrep, r: recs.map((r) => [GK.indexOf(r.gw), r.cls === "B" ? 1 : 0, r.nom, r.t, r.pa, r.eye, r.wait, r.blow ? 1 : 0, r.I]) }),
    load(s) {
      if (!isObj(s)) return;
      seed = num(s.seed, 1, 4294967295, seed) >>> 0 || 1; nrep = Math.round(num(s.n, 0, 1e6, 0));
      recs = arr(s.r, 60).filter(Array.isArray).map((a) => ({ gw: GK[Math.round(num(a[0], 0, GK.length - 1, 1))], cls: a[1] ? "B" : "A", nom: num(a[2], 1, 250, 10),
        t: num(a[3], 15, 30, 20), pa: num(a[4], 800, 1030, 865), eye: num(a[5], -60, 60, 0), wait: num(a[6], 0, 30, 15), blow: !!a[7], I: num(a[8], 0, 300, 0) }));
      scene(); setChart();
    },
    dispose() { seq.finish(); },
  };
  return I;
};

/* ======================= phm — pH метр: калибровк, налуу, ATC, электродын арчилгаа ======================= */
M.phm = (X) => {
  const P = X.p, kN = (t) => 0.198416 * (t + 273.15), ACC = 5; // 2.303RT/F, мВ/pH; электродын хариуг 5 дахин хурдасгаж харуулна
  const BUF = { // NIST стандарт буферийн pH, 0…40 °C (5 °C алхам)
    b401: { n: "Буфер pH 4.01 (фталат)", s: "4.01", c: "#fca5a5", v: [4.003, 3.999, 3.998, 3.999, 4.002, 4.008, 4.015, 4.024, 4.035] },
    b686: { n: "Буфер pH 6.86 (фосфат)", s: "6.86", c: "#fde68a", v: [6.984, 6.951, 6.923, 6.900, 6.881, 6.865, 6.853, 6.844, 6.838] },
    b918: { n: "Буфер pH 9.18 (борат)", s: "9.18", c: "#93c5fd", v: [9.464, 9.395, 9.332, 9.276, 9.225, 9.180, 9.139, 9.102, 9.068] },
    b1001: { n: "Буфер pH 10.01 (карбонат)", s: "10.01", c: "#60a5fa", v: [10.317, 10.245, 10.179, 10.118, 10.062, 10.012, 9.966, 9.926, 9.889] },
  };
  const BK = Object.keys(BUF);
  const tab = (b, t) => { const v = BUF[b].v, x = clamp(t, 0, 40) / 5, i = Math.min(7, Math.floor(x)); return lerp(v[i], v[i + 1], x - i); };
  const UNK = { uA: { n: "Дээж A — хүчиллэг (шингэрүүлсэн цуу)", s: "A", r: [2.7, 4.3], cap: 0.08, c: "#fef3c7" },
    uB: { n: "Дээж B — ундны ус (буфергүй)", s: "B", r: [6.3, 7.8], cap: 0.3, c: "#e0f2fe" }, uC: { n: "Дээж C — шүлтлэг (содын уусмал)", s: "C", r: [9.7, 11.2], cap: 0.05, c: "#ede9fe" } };
  const UK = Object.keys(UNK);
  const ELS = { // s — налуугийн хувь, off — E₀-ийн хүрээ (мВ), tau — хариуны τ (с), drift (мВ/с), nz (мВ), asym — хүчил/шүлтийн налуугийн зөрүү, K — Na⁺-ийн сонгомол коэф. (сургалтын)
    new: { n: "Шинэ, 3 М KCl-д хадгалсан", s: [0.985, 1.005], off: 8, tau: 3, drift: 0, nz: 0.05, asym: 0.004, K: 3e-13 },
    aged: { n: "Хуучирсан (мембран элэгдсэн)", s: [0.915, 0.945], off: 18, tau: 10, drift: 0.02, nz: 0.15, asym: 0.025, K: 3e-12 },
    dry: { n: "Хатаасан (усгүй хадгалсан)", s: [0.84, 0.89], off: 22, tau: 30, drift: 0.06, nz: 0.3, asym: 0.015, K: 1e-12 },
    clog: { n: "Диафрагм бөглөрсөн (AgCl, уураг)", s: [0.95, 0.98], off: 38, tau: 15, drift: 0.3, nz: 0.8, asym: 0.01, K: 5e-13 },
  };
  const POS = { hcl: -6.6, st: -5.65, b401: -4.7, b686: -3.75, b918: -2.8, b1001: -1.85, uA: -0.9, uB: 0.05, uC: 1.0, wa: 1.95 };
  const SOL = ["st", ...BK, ...UK], Z0 = 0.2, UPY = 1.4, DNY = 0.18;
  const name = (k) => (BUF[k] ? BUF[k].n : UNK[k] ? UNK[k].n : k === "st" ? "Хадгалах уусмал 3 М KCl" : "Сэргээх уусмал 0.1 М HCl");
  const short = (k) => (BUF[k] ? "pH " + BUF[k].s : UNK[k] ? "Дээж " + UNK[k].s : k === "st" ? "3 М KCl" : k === "hcl" ? "0.1 М HCl" : "Хаягдал");
  let seed = newSeed(), unk = {}, care = 0, sel = "st", rinsed = false, carry = null, E = 0, tIn = 30, tt = 0, moving = false, cal = [], meas = {}, nTr = 0, nDirty = 0, el = null;
  let cx = POS.st, ey = DNY, lx = NaN, ly = NaN;

  function mkEl() {
    const b = ELS[P.el] || ELS.new, R = rng(seed ^ hs(P.el));
    let s = lerp(b.s[0], b.s[1], R()), off = (R() * 2 - 1) * b.off, tau = b.tau, drift = b.drift, nzv = b.nz; const asym = b.asym * (0.6 + 0.4 * R()), sgn = R() < 0.5 ? -1 : 1;
    if (care) {
      if (P.el === "dry") { s = Math.max(s, 0.975); tau = 6; drift = 0.008; nzv = 0.08; }
      else if (P.el === "clog") { off *= 0.25; tau = 6; drift = 0.006; nzv = 0.08; }
      else if (P.el === "aged") { s = Math.min(0.952, s + 0.012); tau = 8; }
    }
    el = { s, off, tau, drift: drift * sgn, nz: nzv, sA: s * (1 + asym), sB: s * (1 - asym), K: b.K };
  }
  function genUnk() { const R = rng(seed ^ 0xA5A5A5); unk = {}; for (const k of UK) unk[k] = Math.round(lerp(UNK[k].r[0], UNK[k].r[1], R()) * 1000) / 1000; }
  const solPH = (k) => (BUF[k] ? tab(k, +P.T) : UNK[k] ? unk[k] : k === "hcl" ? 1.1 : 6.0);
  const capOf = (k) => (BUF[k] ? 0.015 : UNK[k] ? UNK[k].cap : 0.3);
  function Eeq() {
    const p0 = solPH(sel), p = carry == null ? p0 : p0 + (carry - p0) * capOf(sel), pa = -Math.log10(10 ** -p + el.K * 0.1), k = kN(+P.T);
    return el.off + el.drift * Math.min(tIn, 120) - (pa < 7 ? el.sA : el.sB) * k * (pa - 7);
  }
  const Eshow = () => E + el.nz * (0.6 * Math.sin(2.3 * tt + 1.1) + 0.4 * Math.sin(5.9 * tt + 0.3));
  const stable = () => !moving && tIn > 2 && Math.abs(Eeq() - E) / el.tau + Math.abs(el.drift) < 0.06 && el.nz < 0.5;
  const tMeter = () => (P.atc ? +P.T : +P.tset);
  // калибровк: цэгүүдийг pH-ээр эрэмбэлж хэсэгчилсэн шулуун (хөрш цэгүүд), нийт налуу — МНК
  function fit() {
    const pts = cal.slice().sort((a, b) => a.pH - b.pH), n = pts.length, one = (p) => ({ n: 1, f: 1, E0: p.E + kN(p.T) * (p.pH - 7), segs: [], pts });
    if (!n) return { n: 0, f: 1, E0: 0, segs: [], pts };
    const segs = [];
    for (let i = 1; i < n; i++) { const a = pts[i - 1], b = pts[i], dp = b.pH - a.pH; if (dp < 0.5) continue; const sl = (b.E - a.E) / dp, f = -sl / kN((a.T + b.T) / 2);
      if (f > 0.3 && f < 1.5) segs.push({ lo: a.pH, hi: b.pH, f, E0: a.E - sl * (a.pH - 7) }); }
    if (!segs.length) return one(pts[0]);
    let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const p of pts) { sx += p.pH; sy += p.E; sxx += p.pH * p.pH; sxy += p.pH * p.E; }
    const d = n * sxx - sx * sx, sl = d ? (n * sxy - sx * sy) / d : -kN(25), b0 = (sy - sl * sx) / n, kk = kN(pts.reduce((q, p) => q + p.T, 0) / n);
    return { n, f: -sl / kk, E0: b0 + sl * 7, segs, pts };
  }
  function meterPH(Ev) {
    const c = fit(), k = kN(tMeter());
    if (!c.segs.length) return clamp(7 - (Ev - c.E0) / (k * c.f), -2, 16);
    const S = c.segs, g0 = S.find((s) => s.lo <= 7 && s.hi >= 7) || S[0], ph = (g) => 7 - (Ev - g.E0) / (k * g.f);
    let p = ph(g0); const g1 = p < S[0].lo ? S[0] : p > S[S.length - 1].hi ? S[S.length - 1] : S.find((s) => p >= s.lo && p <= s.hi) || g0;
    if (g1 !== g0) p = ph(g1);
    return clamp(p, -2, 16);
  }

  /* ---- 3D ---- */
  const MX = 4.35, MZ = -0.55, JACK = [3.05, 0.95, -0.1];
  X.add(X.box(9.9, 0.1, 0.14, "#94a3b8", { m: 0.6, r: 0.3 }), -2.33, 3.75, Z0); X.tag(X.g.children[X.g.children.length - 1], "Электродын зөөгч төмөр зам");
  for (const x of [-7.15, 2.5]) { X.add(X.cyl(0.06, 0.06, 3.8, "#64748b", { m: 0.6 }), x, 0, Z0); X.add(X.cyl(0.3, 0.32, 0.06, "#334155"), x, 0, Z0); }
  const car = X.box(0.42, 0.3, 0.34, "#334155", { m: 0.4 }); X.add(car, cx, 3.5, Z0);
  const rodM = X.cyl(0.03, 0.03, 1, "#cbd5e1", { m: 0.8 }); X.g.add(rodM);
  const eg = new T.Group(); X.g.add(eg); X.tag(eg, "Хосолмол шилэн электрод (Ag/AgCl, 3 М KCl) + ATC мэдрэгч");
  const bulbM = new T.MeshPhysicalMaterial({ color: X.col("#dbeafe"), roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1 });
  const bulb = new T.Mesh(new T.SphereGeometry(0.075, 18, 12), bulbM); bulb.position.y = 0.075; eg.add(bulb);
  const shaft = X.cyl(0.065, 0.065, 0.45, X.glass(), { seg: 18 }); shaft.position.y = 0.1; shaft.renderOrder = 2; eg.add(shaft);
  const inner = X.cyl(0.018, 0.018, 0.4, "#e5e7eb", { m: 0.6 }); inner.position.y = 0.1; eg.add(inner);
  const dia = X.cyl(0.068, 0.068, 0.03, "#f5f5f4"); dia.position.y = 0.42; eg.add(dia);
  const body = X.cyl(0.085, 0.085, 1.35, "#1f2937", { r: 0.4 }); body.position.y = 0.55; eg.add(body);
  const capE = X.cyl(0.07, 0.07, 0.12, "#111827"); capE.position.y = 1.9; eg.add(capE);
  const plug = X.cyl(0.03, 0.03, 0.05, "#f8fafc"); plug.position.set(0.05, 1.38, 0.07); plug.rotation.x = 1.2; eg.add(plug);
  const atc = X.cyl(0.028, 0.028, 1.8, "#cbd5e1", { m: 0.85, r: 0.25 }); atc.position.set(0.2, 0.08, 0); eg.add(atc);
  const NC = 22, cab = imesh(X, (() => { const g = new T.CylinderGeometry(1, 1, 1, 6); g.translate(0, 0.5, 0); return g; })(), own(X, "#111827", { r: 0.6 }), NC);
  const bks = {};
  for (const [k, x] of Object.entries(POS)) {
    const c = BUF[k] ? BUF[k].c : UNK[k] ? UNK[k].c : k === "wa" ? "#e2e8f0" : "#f1f5f9";
    const v = X.vessel("beaker", { r: 0.4, h: 0.95, color: c, op: BUF[k] ? 0.7 : 0.45, level: k === "wa" ? 0.3 : 0.62 }); X.add(v.g, x, 0, Z0); bks[k] = v;
    const t = X.text(short(k), { w: k === "hcl" || k === "wa" || k === "st" ? 0.72 : 0.62, size: 48, color: "#0f172a", bg: "#ffffff" }); X.add(t, x, 0.38, Z0 + 0.42);
    X.tag(v.g, k === "wa" ? "Зайлсан усны хаягдал" : name(k) + (SOL.includes(k) ? " — дарж электродыг дүрнэ" : ""), SOL.includes(k) ? () => { X.setParam("sol", k); I.onParam("sol", k); } : null);
  }
  const meter = X.device({ w: 2.8, h: 1.5, d: 1.9, color: "#e9edf3", screen: { w: 2.2, h: 0.95, y: 0.92, px: 512, bg: "#06140d" }, label: "pH / мВ метр", labelY: 0.22, knobs: [[-0.95, 0.3], [0.95, 0.3]] });
  X.add(meter.g, MX, 0, MZ, -0.35); X.tag(meter.g, "pH/мВ метр (0.01 pH, 0.1 мВ), ATC");
  const wbt = washBottle(X); X.add(wbt, 2.0, 0, -1.5); X.tag(wbt, "Угаагч сав — нэрмэл ус");
  X.add(X.box(0.5, 0.06, 0.5, "#f8fafc"), 2.15, 0, 1.7);
  X.label("Буфер", [-3.28, 1.8, Z0]); X.label("Дээж", [0.05, 1.8, Z0]); X.label("pH метр", [MX, 2.15, MZ]);
  const seq = seqr(), g8 = gate(8);

  function place() {
    if (cx === lx && ey === ly) return; lx = cx; ly = ey;
    car.position.x = cx; eg.position.set(cx, ey, Z0); rodM.position.set(cx, ey + 1.96, Z0); rodM.scale.y = Math.max(0.02, 3.5 - (ey + 1.96));
    const a = [cx, ey + 1.96, Z0], d = Math.hypot(JACK[0] - a[0], JACK[2] - a[2]), sag = 0.5 + 0.09 * d; let pr = a;
    for (let i = 1; i <= NC; i++) {
      const t = i / NC, p = [lerp(a[0], JACK[0], t), lerp(a[1], JACK[1], t) + 0.6 * Math.sin(Math.PI * Math.min(1, t * 3)) * (1 - t) - sag * 4 * t * (1 - t), lerp(a[2], JACK[2], t) + 0.5 * Math.sin(Math.PI * t)];
      seg(cab, i - 1, pr, p, 0.022); pr = p; }
    U(cab);
  }
  function moveTo(x1, down, done) {
    let a = null, b = null;
    seq.add(0.3, (e) => { if (a == null) a = ey; ey = lerp(a, UPY, e); }).add(0.25 + Math.abs(x1 - cx) * 0.06, (e) => { if (b == null) b = cx; cx = lerp(b, x1, e); });
    if (down) seq.add(0.3, (e) => { ey = lerp(UPY, DNY, e); }, done); else seq.call(done);
  }
  function go(k) {
    if (k === sel || !SOL.includes(k)) return;
    seq.finish(); nTr++; if (!rinsed) { nDirty++; carry = solPH(sel); } else carry = null;
    sel = k; rinsed = false; tIn = 0; moving = true; moveTo(POS[k], true, () => { moving = false; });
    if (carry != null) X.note("Зайлалгүй дүрлээ — өмнөх уусмал зөөгдөж заалтыг алдагдуулна", true);
  }
  function drawScr() {
    const c = fit(), pm = meterPH(E), stb = stable();
    meter.scr.set((x, W, H) => {
      txt(x, moving ? "-.--" : nf(pm, 2), W * 0.05, H * 0.36, { f: F(H * 0.42, 800), c: "#7dffb2" }); txt(x, "pH", W * 0.05 + H * 0.95, H * 0.42, { f: F(H * 0.13, 800), c: "#34d399" });
      txt(x, `${nf(Eshow(), 1)} мВ`, W * 0.95, H * 0.17, { a: "right", f: F(H * 0.13, 700), c: "#a7f3d0" });
      txt(x, `${nf(tMeter(), 1)} °C ${P.atc ? "ATC" : "MAN"}`, W * 0.95, H * 0.36, { a: "right", f: F(H * 0.12, 700), c: P.atc ? "#a7f3d0" : "#fbbf24" });
      txt(x, moving ? "· · ·" : stb ? "● ТОГТВОРТОЙ" : "○ хүлээнэ…", W * 0.95, H * 0.55, { a: "right", f: F(H * 0.11, 800), c: stb ? "#4ade80" : "#fbbf24" });
      txt(x, c.n ? `CAL ${c.pts.map((p) => nf(p.pH, 2)).join(" ")}` : "CAL — (үйлдвэрийн)", W * 0.05, H * 0.76, { f: F(H * 0.11, 700), c: "#a7f3d0" });
      txt(x, c.segs.length ? `Налуу ${nf(c.f * 100, 1)} %   E₀ ${sg(c.E0, 1)} мВ` : c.n ? `E₀ ${sg(c.E0, 1)} мВ (налуу 100 %)` : "", W * 0.05, H * 0.91, { f: F(H * 0.11, 700), c: "#86efac" });
    });
  }
  function setChart() {
    const c = fit(), k = kN(+P.T), E0 = c.n ? c.E0 : 0;
    X.plotSet(0, c.pts.map((p) => [+p.pH.toFixed(3), +p.E.toFixed(1)]));
    X.plotSet(1, [[0, +(E0 + 7 * k).toFixed(1)], [14, +(E0 - 7 * k).toFixed(1)]]);
    UK.forEach((u, i) => X.plotSet(2 + i, meas[u] ? [[+meas[u].pH.toFixed(3), +meas[u].E.toFixed(1)]] : []));
  }
  function scene() { seq.finish(); moving = false; cx = POS[sel] ?? POS.st; ey = DNY; lx = NaN; place(); drawScr(); }
  function summary() {
    const c = fit(), S = c.segs, lo = c.n ? c.pts[0].pH : 99, hi = c.n ? c.pts[c.n - 1].pH : -99;
    const sOk = S.length > 0 && S.every((s) => s.f >= 0.95 && s.f <= 1.02), uS = UK.map((u) => (meas[u] ? Math.abs(meas[u].pH - unk[u]) : Infinity));
    const up = uS.reduce((q, d) => q + (d <= 0.05 ? 25 / 3 : d <= 0.1 ? 25 / 6 : 0), 0);
    const crit = [["≥ 2 цэгийн калибровк", S.length >= 1, 15], ["3 цэг: хүчиллэг ба шүлтлэг мужийг хамарсан", S.length >= 2 && lo <= 4.1 && hi >= 9.0, 10],
      [`Налуу 95–102 % (${S.length ? S.map((s) => nf(s.f * 100, 1) + " %").join(", ") : "—"})`, sOk, 15], [`Тэг цэгийн шилжилт |E₀| ≤ 15 мВ (${c.n ? sg(c.E0, 1) + " мВ" : "—"})`, c.n > 0 && Math.abs(c.E0) <= 15, 10],
      ["Калибровкийн цэгүүд тогтворжсон үед бүртгэгдсэн", c.n > 0 && cal.every((p) => p.st), 10], [`Уусмал солих бүрд зайлсан (${nTr - nDirty}/${nTr})`, nTr >= 3 && nDirty === 0, 10],
      ["Температур: ATC эсвэл зөв T оруулсан", !!P.atc || Math.abs(+P.tset - +P.T) <= 1, 5], ["Дээж A, B, C: |ΔpH| ≤ 0.05 (тус бүр 8.3 оноо)", up >= 24.9, Math.round(up)]];
    const sc = Math.round(crit.reduce((q, x, i) => q + (i === 7 ? x[2] : x[1] ? x[2] : 0), 0)); X.step(5);
    const rows = UK.map((u) => meas[u] ? `${UNK[u].s}: ${nf(meas[u].pH, 2)} (лавлах ${nf(unk[u], 2)}, ΔpH ${sg(meas[u].pH - unk[u], 2)})` +
      `${meas[u].st ? "" : " — тогтворжоогүй"}${meas[u].cr ? "" : " — зөөгдөлтэй"}` : `${UNK[u].s}: хэмжээгүй`);
    const adv = el.s < 0.95 ? (P.el === "aged" ? " Налуу < 95 % — мембран элэгдсэн: электродыг солих шаардлагатай." : " Налуу бага — электродыг сэргээ (0.1 М HCl → 3 М KCl).")
      : Math.abs(el.drift) > 0.05 ? " Заалт гулсаж (дрифт) байна — диафрагмыг цэвэрлэ." : "";
    X.result(`<b>pH метрийн калибровк ба хэмжилт — ${sc}/100</b> (${esc(ELS[P.el]?.n || "")}${care ? ", сэргээсэн" : ""})<br>` +
      crit.map((x, i) => `${i === 7 ? ck(x[2] >= 24.9) : ck(x[1])} ${x[0]}`).join("<br>") + "<br>" +
      `Калибровк: ${c.n ? c.pts.map((p) => `${nf(p.pH, 3)} → ${nf(p.E, 1)} мВ`).join("; ") : "хийгээгүй"}; ` +
      `онолын налуу ${nf(kN(+P.T), 2)} мВ/pH (${nf(+P.T, 0)} °C)${c.segs.length ? `; изопотенциал pH ≈ ${nf(7 + c.E0 / (c.f * kN(+P.T)), 2)}` : ""}.<br>` +
      `Дээж: ${rows.join("; ")}.${adv}`);
    return sc;
  }

  const I = {
    title: "pH метрийг калибровк хийж, дээжийн pH хэмжих",
    goal: "Шилэн хосолмол электродтой pH метрийг NIST буферүүдээр <b>2 ба 3 цэгийн калибровк</b> хийж <b>налуу (%)</b> ба <b>тэг цэгийн шилжилтийг (E₀)</b> тодорхойлох; <b>температурын нөхөлтийн " +
      "(ATC)</b> үүргийг туршиж ойлгох; электродын төлөв (хуучирсан, хатсан, диафрагм бөглөрсөн) хариуны хугацаа, налуу, дрифтэд хэрхэн нөлөөлөхийг ажиглаж <b>сэргээх, зайлах</b> арчилгааг хийх; үл " +
      "мэдэгдэх гурван дээжийн pH-ийг ±0.05 нарийвчлалтай хэмжих.",
    kit: ["pH/мВ метр (0.01 pH, 0.1 мВ), ATC мэдрэгч", "Хосолмол шилэн электрод (Ag/AgCl, 3 М KCl)", "NIST буфер: фталат 4.01, фосфат 6.86, борат 9.18, карбонат 10.01 (25 °C)",
      "Нэрмэл ус, угаагч сав, цаасан алчуур", "Сэргээх уусмал 0.1 М HCl, хадгалах уусмал 3 М KCl", "Химийн аяга 50 мл (10 ш)", "Үл мэдэгдэх дээж A, B, C"],
    theory: "<p><b>Нернстийн тэгшитгэл:</b> E = E₀ − s·(2.303RT/F)·(pH − 7); 2.303RT/F = 0.1984·T(K) мВ = <b>59.16 мВ/pH (25 °C)</b>, 54.20 (0 °C), 61.54 (37 °C). s — электродын налуугийн хувь: шинэ " +
      "электрод 98–102 %, 95 %-иас бага бол сэргээх эсвэл солих. E₀ — pH 7 дахь потенциал (тэг цэгийн шилжилт; ±15 мВ хүртэл хэвийн, ±30 мВ-оос их бол электрод/диафрагм гэмтэлтэй).</p>" +
      "<p><b>Калибровк:</b> 1 цэг — зөвхөн E₀ (налууг 100 % гэж үзнэ); 2 цэг — налуу ба E₀ (хэмжих мужийг хамарсан хоёр буфер, эхлээд 6.86); 3 цэг — хүчиллэг ба шүлтлэг мужид тус тусын налуу " +
      "(хэсэгчилсэн шулуун). Буферийн pH температураас хамаарна: борат 9.33 (10 °C) → 9.18 (25 °C) → 9.07 (40 °C) — метр буферийг танихдаа T-ийн хүснэгтийг ашиглана.</p>" +
      "<p><b>ATC</b> нь электродын налууг (2.303RT/F) дээжийн T-д тохируулна; дээжийн өөрийн pH-ийн температурын хамаарлыг засахгүй. ATC унтарсан бол гараар оруулсан T-г ашиглана — буруу T налуу ба " +
      "буферийн утгыг хоёуланг нь алдагдуулна (pH 7-оос хол байх тусам алдаа их).</p>" +
      "<p><b>Электродын арчилгаа:</b> мембраныг 3 М KCl-д нойтон хадгална (нэрмэл усанд биш); хатсан электродыг 0.1 М HCl, дараа нь 3 М KCl-д дэвтээж сэргээнэ; бөглөрсөн диафрагм дрифт, шуугиан, " +
      "удаан хариу өгнө. Уусмал солих бүрд нэрмэл усаар зайлж, цаасаар <b>шингээж</b> (үрж арчихгүй — статик цэнэг) зөөгдлөөс сэргийлнэ; буфергүй дээж (ундны ус) зөөгдөлд хамгийн мэдрэг. pH &gt; " +
      "11-д натрийн (шүлтлэг) алдаа. Электродын τ, дрифт, шуугиан — сургалтын утга; тогтворжилтыг 5 дахин хурдасгаж харуулна.</p>",
    safety: "Хамгаалах шил, бээлий өмсөнө. 0.1 М HCl ба шүлтлэг дээж арьс, нүд цочрооно — асгарвал их усаар угаа. Шилэн мембран нимгэн тул электродыг аяганы ёроолд цохихгүй, хутгагчийн соронзонд " +
      "хүргэхгүй. Хэрэглэсэн буферийг буцааж лонхонд хийхгүй; хаягдал уусмалыг саармагжуулж асгана.",
    steps: ["Электродын төлөвийг шалгаж, шаардлагатай бол сэргээнэ (0.1 М HCl → 3 М KCl)", "Уусмалын T-г тэмдэглэж ATC-ийг асаана (эсвэл T-г гараар оруулна)",
      "Зайлаад pH 6.86 буферт дүрж, тогтворжсоны дараа калибровкийн цэгийг бүртгэнэ", "Зайлаад pH 4.01 ба 9.18 (10.01) буферээр 2–3 цэгийн калибровк хийнэ: налуу 95–102 %, |E₀| ≤ 15 мВ",
      "Дээж бүрийг зайлсны дараа хэмжиж, тогтворжсон утгыг бүртгэнэ", "Калибровкийн чанар, дээжийн pH, алдааны эх үүсвэрийг дүгнэнэ"],
    params: [
      { k: "sol", n: "Электродыг дүрэх уусмал", opts: SOL.map((k) => [k, name(k)]), v: "st" },
      { k: "T", n: "Уусмалын температур", u: "°C", min: 10, max: 40, step: 1, v: 25 },
      { k: "atc", n: "Температурын автомат нөхөлт (ATC)", bool: true, v: true },
      { k: "tset", n: "Гараар оруулах T (ATC унтраалттай үед)", u: "°C", min: 10, max: 40, step: 1, v: 25 },
      { k: "el", n: "Электродын төлөв", opts: Object.entries(ELS).map(([k, v]) => [k, v.n]), v: "new" },
    ],
    actions: [{ k: "rinse", n: "Нэрмэл усаар зайлж, цаасаар шингээх", icon: "drop" }, { k: "cal", n: "Калибровкийн цэг бүртгэх", icon: "check", pri: true },
      { k: "meas", n: "pH бүртгэх", icon: "rec" }, { k: "care", n: "Электродыг сэргээх (0.1 М HCl → 3 М KCl)", icon: "reset" },
      { k: "clr", n: "Калибровкийг арилгах", icon: "x" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "pH", y: "E, мВ", type: "both", xr: [0, 14], yr: [-480, 480],
      series: [{ n: "Калибровк", c: "#2563eb" }, { n: "Нернст", c: "#94a3b8" }, { n: "A", c: "#f59e0b" }, { n: "B", c: "#0891b2" }, { n: "C", c: "#7c3aed" }] },
    cols: ["Төрөл", "Уусмал", "T, °C", "E, мВ", "pH", "Тогтвортой"],
    view: { pos: [-0.8, 7.4, 15.4], target: [-0.8, 1.3, -0.1] },
    reset() {
      seed = newSeed(); care = 0; mkEl(); genUnk(); sel = "st"; rinsed = false; carry = null; tIn = 30; tt = 0; cal = []; meas = {}; nTr = 0; nDirty = 0;
      X.setParam("sol", "st"); E = Eeq(); X.clearRows(); X.result(null); scene(); setChart();
    },
    onParam(k, v) {
      if (k === "sol") { go(v); return; }
      if (k === "el") { care = 0; mkEl(); if (cal.length) { cal = []; X.note("Электрод солигдлоо — калибровкийг дахин хийнэ"); } setChart(); return; }
      if (k === "T" || k === "atc" || k === "tset") { X.step(1); setChart(); if (k === "tset" && P.atc) X.note("ATC асаалттай — гараар оруулсан T ашиглагдахгүй"); }
    },
    onAction(k) {
      seq.finish();
      if (k === "rinse") {
        rinsed = true; moving = true; tIn = 0; moveTo(POS.wa, false, null);
        for (let i = 0; i < 4; i++) seq.wait(0.12).call(() => X.drop([POS.wa + 0.06, UPY + 2.2, Z0], UPY + 0.1, "#e0f2fe"));
        moveTo(POS[sel], true, () => { moving = false; }); X.note("Зайлж, цаасаар шингээлээ — одоо дараагийн уусмалд дүрнэ");
      } else if (k === "cal") {
        if (!BUF[sel]) return X.note("Калибровкийг зөвхөн буфер уусмалд хийнэ — буфер сонгоно уу", true);
        const Tm = tMeter(), pHb = tab(sel, Tm), st = stable(), Ev = +E.toFixed(1);
        cal = cal.filter((c) => c.b !== sel); cal.push({ b: sel, pH: pHb, E: Ev, T: Tm, st }); if (cal.length > 3) cal.shift();
        X.row(["Калибровк", short(sel), nf(+P.T, 1), nf(Ev, 1), nf(pHb, 3), ck(st)]);
        const c = fit(); if (sel === "b686") X.step(2); if (c.segs.length) X.step(3);
        X.note(!st ? "Заалт тогтворжоогүй байхад бүртгэлээ — калибровк алдаатай болно" : c.segs.length ? `Налуу ${nf(c.f * 100, 1)} %, E₀ = ${sg(c.E0, 1)} мВ` : `pH ${nf(pHb, 2)} цэг бүртгэгдлээ`, !st);
        if (c.segs.length && (c.f < 0.95 || c.f > 1.02)) X.note(`Налуу ${nf(c.f * 100, 1)} % — 95–102 %-аас гадуур: электродыг шалга`, true);
      } else if (k === "meas") {
        if (!BUF[sel] && !UNK[sel]) return X.note("Дээж эсвэл буфер уусмал сонгоно уу", true);
        const st = stable(), pm = meterPH(E), rec = { pH: pm, E: +E.toFixed(1), st, T: +P.T, cr: carry == null };
        if (UNK[sel]) meas[sel] = rec;
        X.row([UNK[sel] ? "Хэмжилт" : "Шалгах буфер", short(sel), nf(+P.T, 1), nf(rec.E, 1), nf(pm, 2), ck(st)]);
        if (UK.every((u) => meas[u])) X.step(4); if (!st) X.note("Заалт тогтворжоогүй — хүлээгээд дахин бүртгэ", true);
      } else if (k === "care") {
        care = 1; mkEl(); seq.finish(); moving = true; carry = null; rinsed = false; sel = "st"; tIn = 0; X.setParam("sol", "st");
        moveTo(POS.hcl, true, null); seq.wait(1.0); moveTo(POS.st, true, () => { moving = false; }); X.step(0);
        X.note(P.el === "aged" ? "Хуучирсан мембран бүрэн сэргэхгүй — налуу бага хэвээр бол электродыг солино" :
          P.el === "new" ? "Электрод хэвийн байсан — сэргээлт нөлөөгүй" : "Электрод сэргэлээ — калибровкийг дахин хийнэ");
        if (cal.length) { cal = []; X.note("Сэргээлтийн дараа калибровкийг шинээр хийнэ"); }
      } else if (k === "clr") { cal = []; X.note("Калибровк арилгагдлаа (үйлдвэрийн тохиргоо)"); }
      else if (k === "res") summary();
      setChart(); drawScr();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); seq.run(dt); tt += dt;
      if (!moving) { const ds = dt * ACC; tIn += ds; E += (Eeq() - E) * (1 - Math.exp(-ds / el.tau)); }
      place(); if (g8(dt)) drawScr();
    },
    read() {
      const c = fit();
      return [["pH (метр)", moving ? "—" : nf(meterPH(E), 2)], ["E", nf(Eshow(), 1), "мВ"], ["T (уусмал / метр)", `${nf(+P.T, 1)} / ${nf(tMeter(), 1)}`, "°C"],
        ["Тогтворжилт", moving ? "зөөж байна" : stable() ? "тогтвортой ✓" : "хүлээнэ…"], ["Налуу", c.segs.length ? nf(c.f * 100, 1) : "—", c.segs.length ? "%" : ""],
        ["E₀ (pH 7)", c.n ? sg(c.E0, 1) : "—", c.n ? "мВ" : ""], ["Калибровк", c.n ? c.pts.map((p) => nf(p.pH, 2)).join(" · ") : "хийгээгүй"],
        ["Уусмал", short(sel)], ["2.303RT/F", nf(kN(+P.T), 2), "мВ/pH"]];
    },
    busy: () => seq.busy() || !stable(),
    snap: () => ({ seed, care, sel, rn: rinsed ? 1 : 0, cy: carry, E: +E.toFixed(4), tIn: +tIn.toFixed(3), tt: +tt.toFixed(3), nTr, nDirty,
      cal: cal.map((p) => [BK.indexOf(p.b), +p.pH.toFixed(4), p.E, p.T, p.st ? 1 : 0]), ms: UK.map((u) => (meas[u] ? [+meas[u].pH.toFixed(4), meas[u].E, meas[u].st ? 1 : 0, meas[u].T, meas[u].cr ? 1 : 0] : null)) }),
    load(s) {
      if (!isObj(s)) return;
      seed = num(s.seed, 1, 4294967295, seed) >>> 0 || 1; care = s.care ? 1 : 0; mkEl(); genUnk();
      sel = oneOf(s.sel, SOL, "st"); rinsed = !!s.rn; carry = s.cy == null ? null : num(s.cy, -2, 16, 7); E = num(s.E, -1000, 1000, 0);
      tIn = num(s.tIn, 0, 1e6, 0); tt = num(s.tt, 0, 1e7, 0); nTr = Math.round(num(s.nTr, 0, 1e5, 0)); nDirty = Math.round(num(s.nDirty, 0, nTr, 0));
      cal = arr(s.cal, 3).filter((a) => Array.isArray(a) && idx(a[0], BK.length)).map((a) => ({ b: BK[a[0]], pH: num(a[1], 0, 14, 7), E: num(a[2], -1000, 1000, 0), T: num(a[3], 0, 50, 25), st: !!a[4] }));
      meas = {};
      (Array.isArray(s.ms) ? s.ms.slice(0, 3) : []).forEach((a, i) => { if (Array.isArray(a)) meas[UK[i]] = { pH: num(a[0], -2, 16, 7), E: num(a[1], -1000, 1000, 0), st: !!a[2], T: num(a[3], 0, 50, 25), cr: !!a[4] }; });
      scene(); setChart();
    },
    dispose() { seq.finish(); },
  };
  return I;
};

/* ======================= color — нүдэн колориметр (Хенерийн цилиндр) ба LED колориметр ======================= */
M.color = (X) => {
  const P = X.p, HS = 50; // стандартын баганын өндөр, мм
  const gw = (x, m, s1, s2 = s1) => { const t = (x - m) / (x < m ? s1 : s2); return Math.exp(-0.5 * t * t); };
  // CIE 1931 өнгө тохируулах функцийн олон Гауссын ойролцоолол (Wyman, Sloan, Shirley 2013), 380–780 нм
  const LAM = Array.from({ length: 81 }, (_, i) => 380 + i * 5);
  const CMF = LAM.map((l) => [1.056 * gw(l, 599.8, 37.9, 31.0) + 0.362 * gw(l, 442.0, 16.0, 26.7) - 0.065 * gw(l, 501.1, 20.4, 26.2),
    0.821 * gw(l, 568.8, 46.9, 40.5) + 0.286 * gw(l, 530.9, 16.3, 31.1), 1.217 * gw(l, 437.0, 11.8, 36.0) + 0.681 * gw(l, 459.0, 26.0, 13.8)]);
  const WX = CMF.reduce((s, c) => [s[0] + c[0], s[1] + c[1], s[2] + c[2]], [0, 0, 0]);
  const toLin = ([x, y, z]) => [3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.2040 * y + 1.0570 * z];
  const WRGB = toLin(WX.map((v) => v / WX[1])), gam = (u) => (u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055);
  const fL = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  function look(Af) { // шингээлтийн спектр A(λ) → нэвтэрсэн гэрлийн өнгө (sRGB) ба CIE Lab
    let x = 0, y = 0, z = 0;
    for (let i = 0; i < 81; i++) { const t = 10 ** -Math.max(0, Af(LAM[i])); x += CMF[i][0] * t; y += CMF[i][1] * t; z += CMF[i][2] * t; }
    x /= WX[1]; y /= WX[1]; z /= WX[1];
    const l = toLin([x, y, z]).map((v, i) => clamp(v / WRGB[i], 0, 1)), fx = fL(x / (WX[0] / WX[1])), fy = fL(y), fz = fL(z / (WX[2] / WX[1]));
    return { hex: rgbHex(...l.map(gam)), lab: [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)] };
  }
  const dE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // ε(λ), л/(мг·см): Fe(phen)₃²⁺ 1.11·10⁴ л/(моль·см) @ 510 нм; Cr–ДФК ≈ 4·10⁴ @ 540; молибдений хөх ≈ 2.2·10⁴ @ 880 (хэлбэр — сургалтын)
  const SYS = {
    fe: { n: "Fe²⁺ — 1,10-фенантролин (улбар улаан)", an: "Fe", std: [0, 0.5, 1, 2, 3, 4, 5], unk: [0.8, 4.4], d: 2, best: "c505", lmax: 510, reag: "Фенантролин", obs: "улбар улаан",
      eps: (l) => 0.1988 * (gw(l, 510, 30) + 0.25 * gw(l, 470, 15)) / 1.007, bl: (l) => 0.04 * Math.exp(-(l - 380) / 20) },
    cr: { n: "Cr(VI) — дифенилкарбазид (ягаан нил)", an: "Cr", std: [0, 0.1, 0.2, 0.4, 0.6, 0.8, 1.0], unk: [0.15, 0.9], d: 3, best: "g525", lmax: 540, reag: "ДФК", obs: "ягаан нил",
      eps: (l) => 0.769 * gw(l, 540, 42, 48), bl: (l) => 0.03 * Math.exp(-(l - 380) / 25) },
    po: { n: "PO₄³⁻ (P) — молибдений хөх (цэнхэр)", an: "P", std: [0, 0.1, 0.2, 0.4, 0.6, 0.8, 1.0], unk: [0.15, 0.9], d: 3, best: "r630", lmax: 880, reag: "Молибдат", obs: "цэнхэр",
      eps: (l) => 0.71 * (gw(l, 880, 110) + 0.75 * gw(l, 710, 80)) / 1.08, bl: (l) => 0.06 * Math.exp(-(l - 380) / 30) },
  };
  const LED = { v430: ["Нил ягаан 430 нм", 430, 8.5, "#7c3aed"], b470: ["Цэнхэр 470 нм", 470, 10.6, "#2563eb"], c505: ["Хөх ногоон 505 нм", 505, 12.7, "#06b6d4"],
    g525: ["Ногоон 525 нм", 525, 14.9, "#22c55e"], a590: ["Шар улбар 590 нм", 590, 7.2, "#f59e0b"], r630: ["Улаан 630 нм", 630, 8.5, "#ef4444"], w: ["Цагаан LED (шүүлтүүргүй)", 0, 0, "#f8fafc"] };
  const LK = Object.keys(LED), S = () => SYS[P.sys] || SYS.fe, lk = () => (LED[P.led] ? P.led : "w");
  const ledS = (k, l) => (k === "w" ? gw(l, 450, 10) + 0.55 * gw(l, 565, 55) : gw(l, LED[k][1], LED[k][2]));
  const det = (l) => clamp(0.2 + (0.8 * (l - 380)) / 520, 0, 1); // Si фотодиодын харьцангуй мэдрэмж (сургалтын)
  function Teff(k, c) { const s = S(); let n = 0, d = 0; for (const l of LAM) { const w = ledS(k, l) * det(l); d += w; n += w * 10 ** -(s.eps(l) * c + s.bl(l)); } return (n / d + 0.003) / 1.003; }
  let seed = newSeed(), cx = 1, zero = "", Iz = 4060, cal = [], calLed = "", sa = null, lastI = null, lastA = null, scan = null, vis = [], nM = 0;
  const genU = () => { const s = S(); cx = Math.round(lerp(s.unk[0], s.unk[1], rng(seed ^ hs(P.sys))()) * 1000) / 1000; };
  const cnt = (k, c) => Math.max(1, Math.round(3900 * Teff(k, c) + 1.6 * nz(seed, nM++, 5)));
  const Aof = (I) => Math.log10((zero === lk() ? Iz : 4060) / I);
  const topLook = (c, h) => { const s = S(); return look((l) => ((s.eps(l) * c + s.bl(l)) * h) / 10); };
  function visCmp(hx = +P.hx, k = +P.vstd) { // нүдэн харьцуулалт: багана дээрээс; өндрийн зөрүүгээс хана, ойлтын нөлөө (сургалтын)
    const s = S(), cs = s.std[clamp(Math.round(fin(k, 3)), 1, 6)], he = hx * (1 + (0.04 * (hx - HS)) / HS), a = topLook(cx, he), b = topLook(cs, HS);
    return { a, b, d: dE(a.lab, b.lab), cs, dark: a.lab[0] < b.lab[0] };
  }
  function calFit() { if (cal.length < 2) return null; const f = X.linfit(cal); return f && Math.abs(f.a) > 1e-6 ? f : null; }
  const cOf = (f, A) => (f && A != null ? (A - f.b) / f.a : NaN);

  /* ---- 3D ---- */
  const TX = (i) => -6.25 + i * 0.45, TZ = 0.6, CX = 0.4, CZ = -0.5, RZ = 2.0, HOLD = [CX, 1.06, CZ - 0.3], SLOT = (i) => [CX + (i - 3.5) * 0.37, 0.2, RZ];
  const lbox = X.box(3.95, 0.14, 0.9, own(X, "#ffffff", { e: "#ffffff", ei: 0.85, r: 0.3 })); X.add(lbox, -4.67, 0, TZ); X.tag(lbox, "Гэрэлтүүлэгтэй цагаан суурь — цилиндрийг дээрээс харна");
  const tubeM = [], tubeL = [];
  for (let i = 0; i < 8; i++) {
    const gl = X.cyl(0.17, 0.17, 2.1, X.glass(), { open: true, seg: 20 }); gl.renderOrder = 2; X.add(gl, TX(i), 0.14, TZ);
    const m = own(X, "#fde68a", { op: 0.85, r: 0.2 }); tubeM.push(m); const lq = X.cyl(0.15, 0.15, 1, m, { seg: 20 }); X.add(lq, TX(i), 0.16, TZ); tubeL.push(lq);
    X.tag(gl, i === 7 ? "Хенерийн цилиндр — үл мэдэгдэх дээж (доод цоргоор баганын өндрийг тохируулна)" : i ? `Стандарт ${i}` : "Хоосон (урвалжийн) уусмал");
    const t = X.text(i === 7 ? "?" : String(i), { w: 0.2, size: 56, color: "#0f172a" }); X.add(t, TX(i), 0.02, TZ + 0.455);
  }
  const spout = X.box(0.16, 0.06, 0.06, "#64748b", { m: 0.5 }); X.add(spout, TX(7) + 0.22, 0.3, TZ);
  const marker = X.cyl(0.09, 0.001, 0.2, "#f59e0b", { seg: 12 }); X.g.add(marker);
  X.add(X.cyl(0.06, 0.06, 2.5, "#475569", { m: 0.5 }), -4.65, 0, -1.95); X.add(X.cyl(0.4, 0.45, 0.06, "#334155"), -4.65, 0, -1.95);
  const cmp = X.screen(2.9, 1.55, { px: 580, bg: "#ffffff" }); X.add(cmp.mesh, -4.65, 3.25, -1.88, 0.25); X.tag(cmp.mesh, "Дээрээс харсан өнгө: дээж ↔ стандарт");
  const dev = X.device({ w: 2.4, h: 1.0, d: 1.8, color: "#e2e8f0", screen: { w: 1.7, h: 0.44, y: 0.64, px: 420 } }); X.add(dev.g, CX, 0, CZ);
  X.tag(dev.g, "LED колориметр: LED → кювет (1 см) → фотодиод");
  X.add(X.box(0.38, 0.1, 0.38, "#111827"), HOLD[0], 1.0, HOLD[2]);
  X.add(X.box(0.24, 0.32, 0.24, "#334155", { m: 0.3 }), CX - 0.5, 1.0, HOLD[2]); X.add(X.box(0.24, 0.32, 0.24, "#334155", { m: 0.3 }), CX + 0.5, 1.0, HOLD[2]);
  const ledM = own(X, "#ffffff", { e: "#ffffff", ei: 2.2 }); const ledB = X.sphere(0.07, ledM, { seg: 12 }); X.add(ledB, CX - 0.5, 1.18, HOLD[2]); X.tag(ledB, "LED (сонгосон долгионы урт)");
  const beamM = new T.MeshBasicMaterial({ color: X.col("#ffffff"), transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  X.add(new T.Mesh(new T.BoxGeometry(0.76, 0.035, 0.035), beamM), CX, 1.18, HOLD[2]);
  X.add(X.box(3.1, 0.2, 0.55, "#e2e8f0"), CX, 0, RZ);
  const cuv = [], cuvM = [];
  for (let i = 0; i < 8; i++) {
    const g = new T.Group(), gl = X.box(0.22, 0.56, 0.22, X.glass()); gl.renderOrder = 2; g.add(gl);
    const m = own(X, "#fde68a", { op: 0.85, r: 0.2 }); cuvM.push(m); const lq = X.box(0.17, 0.4, 0.17, m); lq.position.y = 0.04; g.add(lq);
    X.add(g, ...SLOT(i)); cuv.push(g); X.tag(g, i === 7 ? "Кювет — үл мэдэгдэх дээж" : i ? `Кювет — стандарт ${i}` : "Кювет — хоосон уусмал (тэглэх)");
    X.add(X.text(i === 7 ? "?" : String(i), { w: 0.18, size: 56, color: "#0f172a" }), SLOT(i)[0], 0.03, RZ + 0.28);
  }
  const mon = X.monitor({ w: 4.2, h: 2.6 }); X.add(mon.g, 3.9, 0, -1.7, -0.3); X.tag(mon.g, "Нэмэлт өнгө, шингээлтийн ба LED-ийн спектр");
  X.add(X.bottle({ label: "Ст.", color: "#0e7490" }), -2.5, 0, -2.0); const rb = X.bottle({ label: "Урвалж", color: "#7c2d12", h: 1.1 }); X.add(rb, -1.75, 0, -2.3);
  X.add(X.bottle({ label: "Буфер", color: "#475569", h: 0.9, r: 0.3 }), -1.05, 0, -2.6);
  X.label("Хенерийн цилиндр (нүдэн)", [-4.67, 2.6, TZ]); X.label("LED колориметр", [CX, 2.0, CZ]); X.label("Нэмэлт өнгө, спектр", [3.9, 4.15, -1.7]);
  const seq = seqr();

  function recolor() {
    const s = S(), sideC = (c, l) => look((q) => (s.eps(q) * c + s.bl(q)) * l).hex;
    for (let i = 0; i < 8; i++) { const c = i === 7 ? cx : s.std[i]; setCol(X, tubeM[i], sideC(c, 3), i ? 0.88 : 0.5); setCol(X, cuvM[i], sideC(c, 2.2), i ? 0.88 : 0.5); }
  }
  function tubes() {
    for (let i = 0; i < 8; i++) tubeL[i].scale.y = (i === 7 ? +P.hx : HS) * 0.016;
    const j = clamp(Math.round(+P.vstd), 1, 6); marker.position.set(TX(j), 2.5, TZ); marker.rotation.x = Math.PI;
  }
  function ledUpd() { const c = LED[lk()][3]; ledM.color.copy(X.col(c)); ledM.emissive.copy(X.col(c)); beamM.color.copy(X.col(c)); }
  function devScr(I = lastI, A = lastA) { dev.scr.set([LED[lk()][0].replace(" (шүүлтүүргүй)", ""), I == null ? "I = ----" : `I = ${I}`, A == null ? "A = -.---" : `A = ${nf(A, 3)}`]); }
  function drawCmp() {
    const v = visCmp(), s = S();
    cmp.set((c, W, H) => {
      txt(c, "Дээрээс харах — тэнцүүлэх арга", 20, 30, { f: F(26, 800) });
      const r = H * 0.22, y = H * 0.47;
      [[W * 0.24, v.a.hex, `Дээж, h = ${+P.hx} мм`], [W * 0.76, v.b.hex, `Ст-${+P.vstd}: ${nf(v.cs, s.d)} мг/л, ${HS} мм`]].forEach(([x, hx, t]) => {
        c.fillStyle = "#cbd5e1"; c.beginPath(); c.arc(x, y, r + 9, 0, 7); c.fill(); c.fillStyle = hx; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
        txt(c, t, x, y + r + 30, { a: "center", f: F(22, 700), c: "#334155" });
      });
      txt(c, `ΔE = ${nf(v.d, 1)}`, W / 2, y, { a: "center", f: F(22, 800), c: "#64748b" });
      const vd = v.d < 1 ? "Ялгаагүй — өнгө тэнцсэн" : v.d < 2.3 ? "Бараг ижил (нүдний босгод)" : v.dark ? "Дээж бараан → h-ийг багасга" : "Дээж цайвар → h-ийг ихэсгэ";
      txt(c, vd, W / 2, H - 24, { a: "center", f: F(26, 800), c: v.d < 2.3 ? "#15803d" : "#b45309" });
    });
  }
  const CT = [[400, 435, "нил ягаан", "шар ногоон", "#a3e635"], [435, 480, "цэнхэр", "шар", "#facc15"], [480, 490, "хөх ногоон", "улбар шар", "#fb923c"], [490, 500, "ногоон хөх", "улаан", "#ef4444"],
    [500, 560, "ногоон", "ягаан нил", "#c026d3"], [560, 580, "шар ногоон", "нил ягаан", "#7c3aed"], [580, 595, "шар", "цэнхэр", "#2563eb"], [595, 605, "улбар шар", "хөх ногоон", "#0891b2"],
    [605, 780, "улаан (ба ойрын ИУ)", "ногоон хөх", "#14b8a6"]];
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, s = S(), k = lk(), lw = LED[k][1], sl = Math.min(s.lmax, 700);
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "Шингээсэн өнгө → харагдах (нэмэлт) өнгө", 22, 32, { f: F(26, 800), c: "#e2e8f0" });
    CT.forEach(([a, b, n1, n2, oc], i) => {
      const y = 62 + i * 33, hiS = sl >= a && sl < b, hiL = lw && lw >= a && lw < b;
      if (hiS) { c.fillStyle = "rgba(250,204,21,.18)"; c.fillRect(14, y - 2, 480, 31); }
      if (hiL) { c.strokeStyle = LED[k][3]; c.lineWidth = 3; c.strokeRect(14, y - 2, 480, 31); }
      txt(c, `${a}–${b}`, 22, y + 14, { f: F(18, 700), c: "#94a3b8" }); c.fillStyle = wl2hex((a + Math.min(b, 700)) / 2); c.fillRect(112, y + 3, 26, 22);
      txt(c, n1, 146, y + 14, { f: F(18, 700), c: "#e2e8f0" }); txt(c, "→", 318, y + 14, { f: F(18, 800), c: "#64748b" });
      c.fillStyle = oc; c.fillRect(342, y + 3, 26, 22); txt(c, n2, 376, y + 14, { f: F(18, 700), c: "#e2e8f0" });
    });
    const x0 = 540, y0 = 70, w = 450, h = 290, PX = (l) => x0 + ((l - 380) / 400) * w, PY = (v) => y0 + h - v * h * 0.92;
    txt(c, "Шингээлт ба LED-ийн цацраг", x0, 40, { f: F(24, 800), c: "#e2e8f0" });
    c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(x0, y0, w, h);
    for (let l = 380; l < 780; l += 5) { c.fillStyle = wl2hex(l + 2); c.fillRect(PX(l), y0 + h + 6, PX(l + 5) - PX(l) + 1, 12); }
    [400, 500, 600, 700].forEach((l) => txt(c, String(l), PX(l), y0 + h + 32, { a: "center", f: F(16, 700), c: "#94a3b8" }));
    let mx = 0; for (const l of LAM) mx = Math.max(mx, ledS(k, l)); c.fillStyle = k === "w" ? "rgba(248,250,252,.28)" : LED[k][3] + "66"; c.beginPath(); c.moveTo(PX(380), PY(0));
    for (const l of LAM) c.lineTo(PX(l), PY(ledS(k, l) / mx)); c.lineTo(PX(780), PY(0)); c.closePath(); c.fill();
    const cT = s.std[6]; let am = 0; for (const l of LAM) am = Math.max(am, s.eps(l) * cT + s.bl(l));
    c.strokeStyle = "#f8fafc"; c.lineWidth = 3; c.beginPath(); LAM.forEach((l, i) => { const y = PY((s.eps(l) * cT + s.bl(l)) / am); i ? c.lineTo(PX(l), y) : c.moveTo(PX(l), y); }); c.stroke();
    c.setLineDash([8, 6]); c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.beginPath(); LAM.forEach((l, i) => (i ? c.lineTo(PX(l), PY(det(l))) : c.moveTo(PX(l), PY(det(l))))); c.stroke(); c.setLineDash([]);
    txt(c, `— A(λ), Ст-6   ▒ LED   ┄ фотодиод`, x0 + 8, y0 + 18, { f: F(16, 700), c: "#cbd5e1" });
    const ay = 470, cxR = 150; c.fillStyle = "#000"; c.fillRect(20, ay - 105, 300, 215); c.globalCompositeOperation = "lighter";
    [["#ff0000", cxR - 40, ay - 22], ["#00ff00", cxR + 40, ay - 22], ["#0000ff", cxR, ay + 45]].forEach(([cc, x, y]) => { c.fillStyle = cc; c.beginPath(); c.arc(x, y, 62, 0, 7); c.fill(); });
    c.globalCompositeOperation = "source-over"; txt(c, "Аддитив холилт (RGB)", 340, ay - 80, { f: F(20, 800), c: "#e2e8f0" });
    txt(c, "R + G = шар, G + B = хөх ногоон", 340, ay - 48, { f: F(17, 700), c: "#cbd5e1" }); txt(c, "R + B = ягаан, R + G + B = цагаан", 340, ay - 22, { f: F(17, 700), c: "#cbd5e1" });
    txt(c, `Уусмал: ${s.obs}, λmax ≈ ${s.lmax} нм`, 340, ay + 18, { f: F(19, 800), c: "#fde68a" });
    txt(c, `LED: ${LED[k][0]}`, 340, ay + 48, { f: F(19, 800), c: k === "w" ? "#e2e8f0" : LED[k][3] });
    txt(c, "LED нь уусмалын өнгөний нэмэлт өнгөтэй байх ёстой", 340, ay + 80, { f: F(17, 700), c: "#94a3b8" });
    mon.refresh();
  }
  function setChart() {
    if (P.cv === "led") {
      X.chartCfg({ x: "LED", y: `A (Ст-6, ${S().std[6]} мг/л)`, type: "line", series: [{ n: "A" }], lines: [], xr: null, yr: null, fit: false });
      X.bars(scan ? scan.map(([k, A]) => [LED[k][1] ? String(LED[k][1]) : "Цагаан", +A.toFixed(3), k === "w" ? "#94a3b8" : LED[k][3]]) : null); return;
    }
    X.bars(null); X.chartCfg({ x: "C, мг/л", y: "Шингээлт A", type: "scatter", fit: true, series: [{ n: "Стандарт", c: "#2563eb" }, { n: "Дээж", c: "#e11d48" }], lines: [], xr: null, yr: null });
    X.plotSet(0, cal.map(([c, A]) => [c, +A.toFixed(4)])); const f = calFit(), cs = cOf(f, sa);
    X.plotSet(1, Number.isFinite(cs) ? [[+cs.toFixed(4), +sa.toFixed(4)]] : []);
  }
  function scene() { seq.finish(); for (let i = 0; i < 8; i++) cuv[i].position.set(...SLOT(i)); recolor(); tubes(); ledUpd(); devScr(); drawCmp(); drawMon(); }
  const anim = (i, I, A) => seq.hop(cuv[i], HOLD, 0.7, 0.35).wait(0.12).call(() => devScr(I, A)).hop(cuv[i], SLOT(i), 0.7, 0.35);
  function meas(i, c) { // нэг кюветийг хэмжих: логик (заалт) шууд, дүрслэл — кювет үүрэнд суух
    const I = cnt(lk(), c), A = Aof(I); lastI = I; lastA = A; anim(i, I, A); return { I, A };
  }
  function summary() {
    const s = S(), f = calFit(), cs = cOf(f, sa), er = Number.isFinite(cs) ? Math.abs(cs - cx) / cx * 100 : Infinity, lv = vis[vis.length - 1];
    const ve = lv ? Math.abs(lv.c - cx) / cx * 100 : Infinity;
    let best = { d: Infinity, h: 50 }; const j = lv ? lv.k : +P.vstd, cst = s.std[j];
    let lo = NaN, hi = NaN;
    for (let h = 10; h <= 120; h += 0.5) { const d = visCmp(h, j).d; if (d < best.d) best = { d, h }; if (d < 2.3) { if (!Number.isFinite(lo)) lo = h; hi = h; } }
    const crit = [[`Нүдэн тэнцүүлэлт ΔE ≤ 2.3 (${lv ? nf(lv.dE, 1) : "—"})`, !!lv && lv.dE <= 2.3, 15],
      ["Дээжтэй ойр стандарт сонгож тэнцүүлсэн (|h − 50| ≤ 15 мм)", !!lv && lv.dE <= 2.3 && Math.abs(lv.h - HS) <= 15, 10],
      ["Хоосон уусмалаар тэглэсэн (калибровкийн LED-ээр)", !!calLed && zero === calLed, 10], [`Калибровк ≥ 6 цэг, R² ≥ 0.995 (${f ? nf(f.r2, 4) : "—"})`, cal.length >= 6 && !!f && f.r2 >= 0.995, 15],
      ["LED уусмалын нэмэлт өнгөтэй (хамгийн их мэдрэмж)", calLed === s.best, 15], ["LED-үүдийг харьцуулсан", !!scan, 10],
      [`LED-ээр c: |δ| ≤ 3 % (≤ 6 % — 12 оноо)`, er <= 3, er <= 3 ? 25 : er <= 6 ? 12 : 0]];
    const sc = crit.reduce((q, x, i) => q + (i === 6 ? x[2] : x[1] ? x[2] : 0), 0); X.step(5);
    const bs = scan ? scan.slice().sort((a, b) => b[2] - a[2])[0] : null;
    X.result(`<b>Колориметрийн дүгнэлт — ${sc}/100</b> (${esc(s.n)})<br>` + crit.map((x, i) => `${i === 6 ? ck(x[2] > 0) : ck(x[1])} ${x[0]}`).join("<br>") + "<br>" +
      (lv ? `Нүдэн: Ст-${lv.k} (${nf(lv.cs, s.d)} мг/л)·50/${lv.h} мм = <b>${nf(lv.c, s.d)} мг/л</b> (алдаа ${sg((lv.c - cx) / cx * 100, 1)} %); ` +
        `оновчтой h ≈ ${nf(best.h, 1)} мм, ΔE < 2.3 муж ${nf(lo, 1)}–${nf(hi, 1)} мм → ` +
        `${Number.isFinite(lo) ? `${nf(cst * HS / hi, s.d)}–${nf(cst * HS / lo, s.d)} мг/л (нүдний нарийвчлал ±${nf((hi - lo) / (hi + lo) * 100, 0)} %)` : "—"}. ` : "Нүдэн үнэлгээ бүртгээгүй. ") +
      (Number.isFinite(cs) ? `LED (${esc(LED[calLed]?.[0] || "")}): A = ${nf(f.a, 4)}·C ${f.b < 0 ? "−" : "+"} ${nf(Math.abs(f.b), 4)}, ` +
        `дээж A = ${nf(sa, 3)} → <b>${nf(cs, s.d)} мг/л</b> (алдаа ${sg((cs - cx) / cx * 100, 1)} %). ` : "LED-ээр хэмжээгүй. ") +
      `Лавлах (жинхэнэ) ${nf(cx, s.d)} мг/л.` + (bs ? ` Хамгийн мэдрэг LED: ${esc(LED[bs[0]][0])} (налуу ${nf(bs[2], 3)} A·л/мг) — уусмал ${esc(s.obs)} тул нэмэлт өнгөө шингээнэ.` : "") +
      (ve < Infinity && er < Infinity ? ` Нүдэн (${nf(ve, 1)} %) ба багажийн (${nf(er, 1)} %) аргын нарийвчлалыг харьцуул.` : ""));
    return sc;
  }

  const I = {
    title: "Колориметр: нүдэн (Хенерийн цилиндр) ба LED колориметр",
    goal: "Өнгөт урвалаар (Fe²⁺–фенантролин, Cr(VI)–дифенилкарбазид, фосфат–молибдений хөх) бэлтгэсэн <b>стандарт цуваатай</b> үл мэдэгдэх дээжийг <b>нүдээр тэнцүүлэх аргаар</b> (Хенерийн цилиндр: c₁h₁ " +
      "= c₂h₂) харьцуулж концентрацыг үнэлэх; <b>LED колориметрээр</b> тэглэж, калибровкийн шулуун байгуулж хэмжих; уусмалын харагдах өнгө ба шингээсэн гэрлийн <b>нэмэлт (гүйцээлт) өнгө</b>-ний " +
      "хамаарлаар LED/шүүлтүүрийг сонгож мэдрэмжийг харьцуулах; аддитив RGB холилт ба цагаан гэрлийн полихромат хазайлтыг ажиглах.",
    kit: ["Хенерийн (Несслерийн) цилиндр 8 ш, гэрэлтүүлэгтэй цагаан суурь", "LED колориметр (430–630 нм, 7 LED), 1 см кювет", "Стандарт уусмал: Fe 0–5 мг/л, Cr(VI) 0–1 мг/л, P 0–1 мг/л",
      "Урвалж: 1,10-фенантролин (+ гидроксиламин, ацетатын буфер), дифенилкарбазид (H₂SO₄-тай), молибдат + аскорбины хүчил", "Хэмжүүрийн колба 50 мл, пипетк", "Хоосон (урвалжийн) уусмал"],
    theory: "<p><b>Бэр–Ламбертын хууль:</b> A = lg(I₀/I) = ε·l·c. Нүдэн колориметрт цилиндрийг <b>дээрээс</b> баганаар нь харна: өнгө тэнцвэл ε·c₁·h₁ = ε·c₂·h₂ → <b>c<sub>x</sub> = " +
      "c<sub>ст</sub>·h<sub>ст</sub>/h<sub>x</sub></b> (тэнцүүлэх арга). Хүний нүд CIE Lab өнгөний зөрүү ΔE ≈ 2.3-аас бага ялгааг ялгадаггүй тул нарийвчлал ±5–10 %. Стандартыг дээжтэй ойр (h ≈ 50 " +
      "мм) сонговол хана, ойлтын нөлөө багасна.</p>" +
      "<p><b>Нэмэлт (гүйцээлт) өнгө:</b> уусмал шингээсэн өнгөнийхөө нэмэлт өнгөөр харагдана: улбар улаан Fe(phen)₃²⁺ хөх ногоон (≈ 510 нм) гэрлийг, ягаан нил Cr–дифенилкарбазид ногоон (540 нм)-ыг, " +
      "цэнхэр молибдений хөх улаан ба ойрын ИУ (710, 880 нм)-ыг шингээнэ. Иймээс LED (эсвэл цагаан гэрлийн шүүлтүүр) <b>уусмалын өнгөний нэмэлт өнгөтэй</b> — шингээлтийн оргилд ойр байх ёстой: " +
      "налуу (мэдрэмж) хамгийн их.</p>" +
      "<p><b>Аддитив холилт:</b> улаан + ногоон = шар, ногоон + цэнхэр = хөх ногоон, улаан + цэнхэр = ягаан, гурвуулаа = цагаан (RGB LED, дэлгэц). Цагаан LED (цэнхэр LED + фосфор) өргөн спектртэй " +
      "тул өөр өөр ε-тэй долгионы уртуудын дундаж хэмжигдэж калибровк муруйж (полихромат хазайлт), мэдрэмж буурна. Хоосон уусмалаар тэглэх нь кювет, урвалжийн шингээлтийг хасна. ε: Fe(phen)₃²⁺ " +
      "1.11·10⁴ л/(моль·см) (510 нм); Cr–ДФК ≈ 4·10⁴ (540 нм), молибдений хөх ≈ 2.2·10⁴ (880 нм) — ойролцоо; спектрийн хэлбэр, LED-ийн өргөн, фотодиодын мэдрэмж — сургалтын утга.</p>",
    safety: "Cr(VI) нэгдэл <b>хорт ба хавдар үүсгэгч</b> — бээлий, хамгаалах шил өмсөж татах шүүгээнд ажиллана; хаягдлыг Cr(III) болгон ангижруулж тусгай саванд хийнэ. Хүчлийг шингэлэхдээ <b>хүчлийг " +
      "усанд</b> хийнэ. Кюветийн тунгалаг талыг гараар барихгүй; LED-ийн гэрэл рүү шууд ширтэхгүй.",
    steps: ["Стандарт цуваа ба дээжийг өнгөт урвалаар бэлтгэнэ (бэлэн)", "Дээжтэй ойр стандартыг сонгож, дээрээс харан дээжийн баганын өндрийг өнгө тэнцтэл тохируулна",
      "Нүдэн үнэлгээг c = c_ст·50/h-ээр бүртгэнэ", "LED-үүдийг харьцуулж, уусмалын нэмэлт өнгөтэй LED-ийг сонгоод хоосон уусмалаар тэглэнэ",
      "Стандарт цуваа ба дээжийг хэмжиж калибровкийн шулуунаас c-г олно", "Нүдэн ба LED аргын нарийвчлалыг харьцуулж дүгнэнэ"],
    params: [
      { k: "sys", n: "Тодорхойлох бодис (өнгөт урвал)", opts: Object.entries(SYS).map(([k, v]) => [k, v.n]), v: "fe" },
      { k: "vstd", n: "Харьцуулах стандарт (Хенерийн цилиндр)", opts: [1, 2, 3, 4, 5, 6].map((i) => [String(i), `Стандарт ${i}`]), v: "3" },
      { k: "hx", n: "Дээжийн баганын өндөр h (стандарт 50 мм)", u: "мм", min: 10, max: 120, step: 1, v: 50 },
      { k: "led", n: "LED (гэрлийн шүүлтүүр)", opts: LK.map((k) => [k, LED[k][0]]), v: "w" },
      { k: "cv", n: "График", opts: [["cal", "Калибровк A–C"], ["led", "LED-ийн мэдрэмж (A, Ст-6)"]], v: "cal" },
    ],
    actions: [{ k: "vrec", n: "Нүдэн үнэлгээ бүртгэх", icon: "eye" }, { k: "scan", n: "LED-үүдийг харьцуулах", icon: "search" }, { k: "zero", n: "Хоосон уусмалаар тэглэх", icon: "check" },
      { k: "ser", n: "Стандарт цуваа хэмжих", icon: "rec", pri: true }, { k: "smp", n: "Дээж хэмжих", icon: "zap" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "C, мг/л", y: "Шингээлт A", type: "scatter", fit: true, series: [{ n: "Стандарт", c: "#2563eb" }, { n: "Дээж", c: "#e11d48" }] },
    cols: ["Төрөл", "Уусмал", "LED / h", "Заалт", "A эсвэл c"],
    view: { pos: [-0.3, 6.8, 14.2], target: [-0.4, 1.3, -0.3] },
    reset() { seed = newSeed(); genU(); zero = ""; Iz = 4060; cal = []; calLed = ""; sa = null; lastI = lastA = null; scan = null; vis = []; nM = 0; X.clearRows(); X.result(null); scene(); setChart(); },
    onParam(k) {
      if (k === "sys") { genU(); zero = ""; cal = []; calLed = ""; sa = null; lastI = lastA = null; scan = null; vis = []; X.note("Шинэ өнгөт урвал — стандарт цуваа шинээр"); scene(); setChart(); return; }
      if (k === "led") { ledUpd(); devScr(); drawMon(); if (cal.length || zero) X.note("LED солигдлоо — дахин тэглэж, калибровк хийнэ"); zero = ""; cal = []; calLed = ""; sa = null; setChart(); return; }
      if (k === "vstd" || k === "hx") { tubes(); drawCmp(); if (k === "hx") X.step(1); return; }
      if (k === "cv") setChart();
    },
    onAction(k) {
      seq.finish(); const s = S(), L0 = LED[lk()][0]; X.step(0);
      if (k === "vrec") {
        const v = visCmp(), c = v.cs * HS / +P.hx; vis.push({ k: +P.vstd, h: +P.hx, c, dE: v.d, cs: v.cs }); if (vis.length > 12) vis.shift();
        X.row(["Нүдэн", `Ст-${+P.vstd} (${nf(v.cs, s.d)}) ↔ дээж`, `h = ${+P.hx} мм`, `ΔE = ${nf(v.d, 1)}`, nf(c, s.d)]); X.step(2);
        X.note(v.d <= 2.3 ? `Нүдэн үнэлгээ: ${nf(c, s.d)} мг/л` : "Өнгө тэнцээгүй байна (ΔE > 2.3) — h-ийг тохируулна уу", v.d > 2.3);
      } else if (k === "scan") {
        const cT = s.std[6]; scan = LK.map((q) => { const z = cnt(q, 0), I = cnt(q, cT), A = Math.log10(z / I); return [q, A, A / cT]; });
        X.row(["LED харьцуулалт", `Ст-6 (${nf(cT, s.d)})`, "7 LED", `max: ${LED[scan.slice().sort((a, b) => b[1] - a[1])[0][0]][0]}`, +Math.max(...scan.map((q) => q[1])).toFixed(3)]);
        X.setParam("cv", "led"); anim(6, null, null); X.step(3);
      } else if (k === "zero") {
        Iz = cnt(lk(), 0); zero = lk(); lastI = Iz; lastA = 0; X.row(["Тэглэх", "Хоосон (0)", L0, `I₀ = ${Iz}`, 0]); anim(0, Iz, 0); X.step(3);
      } else if (k === "ser") {
        if (zero !== lk()) X.note("Энэ LED-ээр тэглээгүй — хоосон уусмалын шингээлт заалтад орно", true);
        cal = []; calLed = lk();
        for (let i = 1; i <= 6; i++) { const r = meas(i, s.std[i]); cal.push([s.std[i], r.A]); X.row(["Стандарт", `Ст-${i} (${nf(s.std[i], s.d)})`, L0, `I = ${r.I}`, +r.A.toFixed(4)]); }
        const f = calFit(); if (f) X.note(`Калибровк: A = ${nf(f.a, 4)}·C ${f.b < 0 ? "−" : "+"} ${nf(Math.abs(f.b), 4)}, R² = ${nf(f.r2, 4)}`); if (P.cv !== "cal") X.setParam("cv", "cal"); X.step(4);
      } else if (k === "smp") {
        const r = meas(7, cx); sa = r.A; const f = calLed === lk() ? calFit() : null, cs = cOf(f, sa);
        X.row(["Дээж", "Үл мэдэгдэх", L0, `I = ${r.I}`, Number.isFinite(cs) ? `A ${nf(sa, 3)} → ${nf(cs, s.d)} мг/л` : `A ${nf(sa, 3)}`]);
        if (!f) X.note("Энэ LED-ээр калибровк хийгээгүй — эхлээд стандарт цувааг хэмжинэ", true); else X.step(4);
        if (f && sa > Math.max(...cal.map((q) => q[1])) * 1.05) X.note("Дээжийн A калибровкийн мужаас их — шингэлнэ", true);
      } else if (k === "res") summary();
      setChart();
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); seq.run(dt); },
    read() {
      const v = visCmp(), f = calLed === lk() ? calFit() : null, s = S(), cs = cOf(f, sa);
      return [["Нүдэн: ΔE (дээж ↔ стандарт)", nf(v.d, 1)], ["Нүдэн үнэлгээ c_ст·50/h", nf((v.cs * HS) / +P.hx, s.d), "мг/л"], ["LED", LED[lk()][0]], ["Тэглэсэн", zero === lk() ? "✓" : "✗"],
        ["Калибровк", f ? `${cal.length} цэг, R² = ${nf(f.r2, 4)}` : "—"], ["Налуу (мэдрэмж)", f ? nf(f.a, 4) : "—", f ? "A·л/мг" : ""],
        ["Дээжийн A", sa != null ? nf(sa, 3) : "—"], ["LED-ээр c", Number.isFinite(cs) ? nf(cs, s.d) : "—", Number.isFinite(cs) ? "мг/л" : ""]];
    },
    busy: () => seq.busy(),
    // A-г бүрэн нарийвчлалаар (toFixed(5) → nf(…, 3) давхар тоймлолт сэргээхэд заалтыг 0.001-ээр зөрүүлдэг байсан)
    snap: () => ({ seed, z: zero, Iz, cl: calLed, cal: cal.map(([c, A]) => [c, A]), sa, li: lastI, la: lastA,
      sc: scan ? scan.map(([k, A, s]) => [LK.indexOf(k), A, s]) : null, vis: vis.map((v) => [v.k, v.h, +v.c.toFixed(5), +v.dE.toFixed(3), v.cs]), n: nM }),
    load(s) {
      if (!isObj(s)) return;
      seed = num(s.seed, 1, 4294967295, seed) >>> 0 || 1; genU(); zero = oneOf(s.z, LK, ""); Iz = num(s.Iz, 1, 5000, 4060); calLed = oneOf(s.cl, LK, "");
      cal = arr(s.cal, 7).filter(Array.isArray).map((a) => [num(a[0], 0, 10, 0), num(a[1], -1, 5, 0)]); sa = s.sa == null ? null : num(s.sa, -1, 5, 0);
      lastI = s.li == null ? null : Math.round(num(s.li, 1, 5000, 1)); lastA = s.la == null ? null : num(s.la, -1, 5, 0);
      scan = Array.isArray(s.sc) ? s.sc.slice(0, LK.length).filter((a) => Array.isArray(a) && idx(a[0], LK.length)).map((a) => [LK[a[0]], num(a[1], -1, 5, 0), num(a[2], -10, 100, 0)]) : null;
      vis = arr(s.vis, 12).filter(Array.isArray).map((a) => ({ k: Math.round(num(a[0], 1, 6, 3)), h: num(a[1], 10, 120, 50), c: num(a[2], 0, 100, 0), dE: num(a[3], 0, 200, 0), cs: num(a[4], 0, 10, 0) }));
      nM = Math.round(num(s.n, 0, 1e6, 0)); scene(); setChart();
    },
    dispose() { seq.finish(); },
  };
  return I;
};

L.sim("can", (X, mode, sub) => (M[mode] || M.grav)(X, sub));
})();
