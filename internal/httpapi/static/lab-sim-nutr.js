/* surgalt.mn — лабораторийн хөдөлгүүр «nutr»: хоол зүй, шим судлал (ангилал «Хоол зүй, шим судлал»).
   prox    — ерөнхий найрлага: чийг (ISO 712 / AOAC 950.46 / AOAC 934.06 вакуум, тогтмол масс хүртэл), үнс (AOAC 923.03, муфель),
             хоолны эслэг (AOAC 991.43 ферментийн-жинлэх: α-амилаза, протеаз, амилоглюкозидаза; үлдэгдлийн уураг, үнс, хоосон залруулга)
   energy  — энергийн баланс: бөмбөгөн калориметрээр хоол, баас, шээсний GE → шингэх (DE) ба бодисын солилцооны (ME) энерги; Атуотерын
             ерөнхий, FAO-гийн эслэгтэй, Меррилл–Ваттын тусгай коэффициентийг хэмжсэн ME-тэй тулгах; эслэгийн нөлөө, PABA шалгалт
   macro   — Кьельдаль (задлал, нэрэлт, борын хүчилд шингээж HCl-ээр титрлэх, N × Жонсын коэффициент), Сокслет (уусгагч, циклийн тоо,
             Вейбулл–Штольдтын хүчлийн гидролиз), нүүрс усыг ялгавраар ба тодорхойгүй байдлын тархалт
   micro   — С аминдэм: DCPIP-ийн титр (AOAC 967.21), түүхий/боловсруулсан дээж; төмөр: 1,10-фенантролин 510 нм (AOAC 944.02), стандарт
             муруй, LOD; чанах аргын үнэн хадгалалт (TR, Murphy 1975) ба илэрхий хадгалалт
   formula — жорын масс, уураг, өөх, энергийн зорилтыг шугаман тэгшитгэлийн системээр (Гаусс) бодох; Fe ба А аминдэмийн премикс
             (биоидэвхжил, алдагдлын нөөц), холилтын жигд байдал (CV)
   assess  — антропометр (ISAK өндөр, жин, бэлхүүс, өгзөг), BMI ба WHR (ДЭМБ, Азийн босго), BMR (Миффлин–Сан Жеор, FAO/WHO/UNU 1985),
             24 цагийн тэмдэглэлээр PAL, эрчим хүч ба уургийн хэрэгцээ
   label   — шим тэжээлийн хүснэгт (EU 1169/2011): энергийн коэффициент, дугуйлалт, порц, %RI, гэрлэн дохионы FOP, нэхэмжлэлийн босго
             (EC 1924/2006), багцын шинжилгээг зөвшөөрөгдөх хазайлттай тулгах
   menu    — өртөг хамгийн бага цэс: шаардлага ба дээд хязгаартай шугаман програмчлал (хоёр үет симплекс), сүүдрийн үнэ, улирал
   data    — 24 цагийн хоолны мэдээлэл (1 ба 5 шатлалт ярилцлага), найрлагын хүснэгтээр боловсруулах, хадгалалтын коэффициент,
             хоног хоорондын хэлбэлзлийг NRC/ISU-гаар тохируулах, EAR-ийн босгоор дутагдлын хувь
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Тоон утгууд (найрлага, үнэ) — сургалтын утга.
   Кадр бүрд геометр, материал үүсгэхгүй; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const pk = (o, k, d) => has(o, String(k)) ? String(k) : d;
const sum = (a) => { let s = 0; for (const v of a) s += v; return s; };
const mean = (a) => a.length ? sum(a) / a.length : 0;
const sdev = (a) => { if (a.length < 2) return 0; const m = mean(a); let s = 0; for (const v of a) s += (v - m) ** 2; return Math.sqrt(s / (a.length - 1)); };
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const ok = (b) => b ? "✓" : "✗";
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна; f.g() — стандарт хэвийн
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Math.random() * 2 ** 31) >>> 0) || 1;
const seedOf = (v, d) => { const s = +v >>> 0; return s || d; };
// хэвийн тархалтын функц Φ (A&S 7.1.26)
function Phi(z) { const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2), p = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t, e = 1 - p * Math.exp(-z * z / 2); return z >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e); }
// Гауссын арга (мөрийн сонголттой): A·x = b → x | null
function gsolve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let k = 0; k < n; k++) {
    let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    if (Math.abs(M[p][k]) < 1e-10) return null; const t = M[k]; M[k] = M[p]; M[p] = t;
    for (let i = k + 1; i < n; i++) { const f = M[i][k] / M[k][k]; for (let j = k; j <= n; j++) M[i][j] -= f * M[k][j]; }
  }
  const x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
  return x;
}
// хоёр үет симплекс (Бландын дүрэм): min cᵀx, A_i·x {">","<","="} b_i, x ≥ 0 → {x, z} | {inf} | {unb}
function lp(c, A, b, sg) {
  const m = A.length, n = c.length;
  const R = A.map((r, i) => { let q = r.slice(), bi = b[i], s = sg[i]; if (bi < 0) { q = q.map((v) => -v); bi = -bi; s = s === ">" ? "<" : s === "<" ? ">" : "="; } return { q, bi, s }; });
  let nS = 0, nA = 0; for (const r of R) { if (r.s !== "=") nS++; if (r.s !== "<") nA++; }
  const N = n + nS + nA, W = N + 1, Tb = R.map(() => new Float64Array(W)), bas = new Int32Array(m);
  let si = n, ai = n + nS;
  R.forEach((r, i) => { for (let j = 0; j < n; j++) Tb[i][j] = r.q[j]; Tb[i][N] = r.bi;
    if (r.s === "<") { Tb[i][si] = 1; bas[i] = si++; } else if (r.s === ">") { Tb[i][si++] = -1; Tb[i][ai] = 1; bas[i] = ai++; } else { Tb[i][ai] = 1; bas[i] = ai++; } });
  const piv = (r, k) => { const Q = Tb[r], p = Q[k]; for (let j = 0; j < W; j++) Q[j] /= p; for (let i = 0; i < m; i++) if (i !== r) { const f = Tb[i][k]; if (f) { const Z = Tb[i]; for (let j = 0; j < W; j++) Z[j] -= f * Q[j]; } } bas[r] = k; };
  const run = (cost, lim) => {
    for (let it = 0; it < 800; it++) {
      let k = -1;
      for (let j = 0; j < lim && k < 0; j++) { let d = cost[j]; for (let i = 0; i < m; i++) d -= cost[bas[i]] * Tb[i][j]; if (d < -1e-9) k = j; }
      if (k < 0) return 0;
      let r = -1, best = Infinity;
      for (let i = 0; i < m; i++) if (Tb[i][k] > 1e-9) { const t = Tb[i][N] / Tb[i][k]; if (t < best - 1e-12 || (r >= 0 && Math.abs(t - best) <= 1e-12 && bas[i] < bas[r])) { best = t; r = i; } }
      if (r < 0) return 2; piv(r, k);
    }
    return 3;
  };
  if (nA) {
    const c1 = new Float64Array(N); for (let j = n + nS; j < N; j++) c1[j] = 1; run(c1, N);
    let w = 0; for (let i = 0; i < m; i++) if (bas[i] >= n + nS) w += Tb[i][N]; if (w > 1e-7) return { inf: true };
    for (let i = 0; i < m; i++) if (bas[i] >= n + nS) { for (let j = 0; j < n + nS; j++) if (Math.abs(Tb[i][j]) > 1e-9) { piv(i, j); break; } }
  }
  const c2 = new Float64Array(N); for (let j = 0; j < n; j++) c2[j] = c[j];
  if (run(c2, n + nS) === 2) return { unb: true };
  const x = new Float64Array(n); for (let i = 0; i < m; i++) if (bas[i] < n) x[bas[i]] = Tb[i][N];
  let z = 0; for (let j = 0; j < n; j++) z += c[j] * x[j]; return { x, z };
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(o.px || 18, o.w || 700); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// fit — текстийг mw өргөнд багтаана (≥ 16 px; багтахгүй бол «…»-ээр таслана)
function fit(c, s, x, y, mw, o = {}) {
  s = String(s); let px = o.px || 20; const w = o.w || 700; c.font = F(px, w);
  while (px > 16 && c.measureText(s).width > mw) { px--; c.font = F(px, w); }
  if (c.measureText(s).width > mw) { while (s.length > 1 && c.measureText(s + "…").width > mw) s = s.slice(0, -1); s += "…"; }
  txt(c, s, x, y, { a: o.a, c: o.c, b: o.b, f: F(px, w) });
}
function badge(c, s, x, y, w, h, cc) { c.globalAlpha = 0.16; c.fillStyle = cc; rr(c, x, y, w, h, 10); c.fill(); c.globalAlpha = 1; c.strokeStyle = cc; c.lineWidth = 2; rr(c, x, y, w, h, 10); c.stroke(); fit(c, s, x + w / 2, y + h / 2, w - 24, { px: 20, a: "center", c: cc }); }
// sheet — самбарын «хуудас»: гарчиг, [нэр, утга, өнгө?] мөрүүд, доод төлөвийн мөр
function sheet(scr, title, rows, foot, fc) {
  scr.set((c, W, H) => {
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    fit(c, title, 24, 34, W - 48, { px: 24, w: 800, c: "#5eead4" });
    const top = 70, bot = foot ? H - 70 : H - 12, rh = Math.min(42, (bot - top) / Math.max(1, rows.length));
    rows.forEach((r, i) => { const y = top + (i + 0.5) * rh; if (i % 2) { c.fillStyle = "rgba(148,163,184,.08)"; c.fillRect(14, y - rh / 2, W - 28, rh); }
      fit(c, r[0], 26, y, W * 0.52, { px: 19, w: 600, c: "#cbd5e1" }); fit(c, r[1], W - 26, y, W * 0.44, { px: 20, w: 800, c: r[2] || "#f8fafc", a: "right" }); });
    if (foot) badge(c, foot, 14, H - 60, W - 28, 46, fc || "#4ade80");
  });
}

/* ---------- 3D туслах ---------- */
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const recol = (X, m, hex) => { if (m._h !== hex) { m._h = hex; m.color.copy(X.col(hex)); } };
const mixHex = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); t = clamp(t, 0, 1); let o = "#"; for (const s of [16, 8, 0]) o += Math.round(lerp((A >> s) & 255, (B >> s) & 255, t)).toString(16).padStart(2, "0"); return o; };
// хөлтэй мэдээллийн дэлгэц: {g, scr}
function panel(X, w, h, x, y0, z, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 900, bg: "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.08; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.08; g.add(ft); }
  X.add(g, x, 0, z, o.ry || 0); X.tag(scr.mesh, o.tag || "Шинжилгээний хуудас"); return { g, scr };
}
// аналитик жин (0.1 мг): {g, scr, pan:[x,y,z], set(str)}
function balance(X, x, z, o = {}) {
  const g = new T.Group();
  g.add(X.rbox(1.7, 0.35, 2.0, 0.08, "#e8ecf1", { r: 0.45 }));
  const pan = X.cyl(0.42, 0.42, 0.03, "#cbd5e1", { m: 0.85, r: 0.25 }); pan.position.set(0, 0.35, -0.15); g.add(pan);
  const sh = X.box(1.5, 1.1, 1.45, X.glass()); sh.position.set(0, 0.36, -0.2); sh.renderOrder = 2; g.add(sh);
  const scr = X.screen(1.1, 0.24, { px: 420, bg: "#0b1a12" }); scr.mesh.position.set(0, 0.19, 1.005); g.add(scr.mesh);
  X.add(g, x, 0, z); X.tag(g, o.tag || "Аналитик жин (уншилт 0.1 мг)");
  return { g, scr, pan: [x, 0.39, z - 0.15], set(s) { if (scr._s !== s) { scr._s = s; scr.set(s); } } };
}
// хатаах шүүгээ / муфель: хөндий камер, нугастай хаалга, гэрэлтэх дотор хана → {g, scr, at(dx), open(0..1), glow(0..1)}
function cabinet(X, x, z, o = {}) {
  const w = o.w || 2.5, h = o.h || 2.3, d = o.d || 2.0, cw = o.cw || 1.5, ch = o.ch || 1.0, cb = o.cb || 0.55, cx = o.cx ?? -0.35, cd = d * 0.8, g = new T.Group(), C = o.color || "#e2e6eb";
  const part = (bw, bh, bd, px, py, pz, m) => { const b = X.box(bw, bh, bd, m || C, { r: 0.45 }); b.position.set(px, py, pz); g.add(b); return b; };
  part(w, cb, d, 0, 0, 0); part(w, h - cb - ch, d, 0, cb + ch, 0);
  const lw = cx - cw / 2 + w / 2, rw = w / 2 - cx - cw / 2;
  part(lw, ch, d, -w / 2 + lw / 2, cb, 0); part(rw, ch, d, w / 2 - rw / 2, cb, 0);
  const lin = own(X, o.lining || "#a8b0ba", { e: o.glow || "#ff7a2a", ei: 0, r: 0.85 });
  part(cw, ch, d - cd, cx, cb, -d / 2 + (d - cd) / 2, lin);
  const dp = new T.Group(); dp.position.set(cx - cw / 2 - 0.06, cb + ch / 2, d / 2 + 0.05); g.add(dp);
  const door = X.rbox(cw + 0.16, ch + 0.16, 0.09, 0.03, o.door || "#c7ced8", { r: 0.4 }); door.position.set((cw + 0.16) / 2, -(ch + 0.16) / 2, 0); dp.add(door);
  const hd = X.box(0.07, ch * 0.45, 0.08, "#334155", { m: 0.6 }); hd.position.set(cw + 0.04, -ch * 0.22, 0.09); dp.add(hd);
  const scr = X.screen(Math.min(rw * 0.84, 0.8), 0.3, { px: 260, bg: "#140b06", fg: "#ffb27a" }); scr.mesh.position.set(w / 2 - rw / 2, cb + ch * 0.72, d / 2 + 0.005); g.add(scr.mesh);
  X.add(g, x, 0, z);
  return { g, scr, at: (dx) => [x + cx + dx, cb + 0.01, z + d / 2 - cd / 2], open(f) { dp.rotation.y = -clamp(f, 0, 1) * 1.75; }, glow(v) { lin.emissiveIntensity = clamp(v, 0, 1.4); }, set(s) { if (scr._s !== s) { scr._s = s; scr.set(s); } } };
}
// mover(obj) — объектыг X.g-ийн цэгүүдээр зөөлөн зөөнө: go([[x,y,z],…], сек); step(dt) — tick-ээс
function mover(o) {
  const q = [], a = new Float64Array(3); let b = null, t = 0, d = 1;
  return {
    go(pts, dur = 0.5) { for (const p of pts) q.push(p, dur); },
    jump(p) { q.length = 0; b = null; o.position.set(p[0], p[1], p[2]); },
    get busy() { return !!b || q.length > 0; },
    step(dt) {
      if (!b) { if (!q.length) return; b = q.shift(); d = Math.max(0.05, q.shift()); a[0] = o.position.x; a[1] = o.position.y; a[2] = o.position.z; t = 0; }
      t = Math.min(1, t + dt / d); const e = ease(t); o.position.set(lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)); if (t >= 1) b = null;
    },
  };
}
const up = (p, dy = 0.9) => [p[0], p[1] + dy, p[2]];

const M = {};

/* ======================= prox — чийг, үнс, хоолны эслэг ======================= */
M.prox = (X) => {
  const P = X.p, g10 = gate(8);
  // г / 100 г (нойтон): w чийг, ash үнс, tdf нийт хоолны эслэг, st цардуул, pr уураг; tau — чийг гарах хугацааны тогтмол (ц), dk — 130 °C-д задрал (%/ц),
  // vol — 600 °C-аас дээш дэгдэх эрдсийн (K, Na, Cl) хувь; ok — тохирох хатаах арга
  const SM = {
    flour: { n: "Улаан буудайн гурил (дээд)", w: 13.6, ash: 0.55, tdf: 2.9, st: 71, pr: 10.8, tau: 0.3, dk: 0.02, vol: 0.02, c: "#f3ecdc", ok: ["air130", "air102"] },
    oat: { n: "Овъёосны ширхэг", w: 9.8, ash: 1.75, tdf: 10.2, st: 55, pr: 13.2, tau: 0.35, dk: 0.03, vol: 0.02, c: "#dcc392", ok: ["air130", "air102"] },
    lent: { n: "Улаан сэвэг зарам (нунтаг)", w: 10.5, ash: 2.6, tdf: 10.8, st: 44, pr: 24.6, tau: 0.35, dk: 0.03, vol: 0.03, c: "#d9803f", ok: ["air130", "air102"] },
    apr: { n: "Хатаасан чангаанз (нухсан)", w: 25.0, ash: 2.55, tdf: 7.3, st: 0, pr: 3.4, tau: 1.2, dk: 0.65, vol: 0.06, c: "#d9792a", ok: ["vac70"] },
    borts: { n: "Үхрийн борц (давстай, нунтаг)", w: 11.5, ash: 6.2, tdf: 0, st: 0, pr: 72, tau: 1.0, dk: 0.12, vol: 0.22, c: "#7b3326", ok: ["air102"] },
  };
  const METH = {
    air130: { n: "Агаарын шүүгээ 130 °C (ISO 712)", T: 130, st: 0.5, k: 1 },
    air102: { n: "Агаарын шүүгээ 102 °C (AOAC 950.46)", T: 102, st: 2, k: 0.35 },
    vac70: { n: "Вакуум шүүгээ 70 °C, ≤ 13 кПа (AOAC 934.06)", T: 70, st: 2, k: 0.9 },
  };
  const S = () => SM[pk(SM, P.smp, "flour")], MT = () => METH[pk(METH, P.meth, "air130")];
  const loss = (s, m, t) => s.w * (1 - Math.exp(-m.k * t / s.tau)) + (m.T > 90 ? s.dk * (m.T - 90) / 40 * t : 0);

  /* ---- 3D ---- */
  const bal = balance(X, -6.4, 0.9);
  const ov = cabinet(X, -3.5, -1.3, { lining: "#b8c0c9", glow: "#ffb04a", color: "#e7ebf0" }); X.tag(ov.g, "Хатаах шүүгээ (агаарын / вакуум)");
  const mf = cabinet(X, -0.4, -1.3, { w: 2.3, cw: 1.2, ch: 0.85, cb: 0.8, cx: -0.3, lining: "#cdb89c", glow: "#ff5a12", color: "#d5d9df" }); X.tag(mf.g, "Муфель зуух (525–600 °C)");
  const des = new T.Group(); des.add(X.lathe([[0, 0], [0.6, 0], [0.7, 0.45], [0.7, 0.58], [0, 0.58]], X.glass()));
  const dl = X.lathe([[0.72, 0], [0.58, 0.2], [0.12, 0.28], [0.12, 0.4], [0, 0.4]], X.glass()); dl.position.y = 0.58; des.add(dl);
  const sg = X.cyl(0.55, 0.55, 0.12, "#60a5fa", { r: 0.8 }); sg.position.y = 0.02; des.add(sg);
  X.add(des, -6.0, 0, -1.6); X.tag(des, "Эксикатор (силикагель) — дээжийг хөргөж жинлэнэ");
  const bath = X.rbox(2.8, 0.62, 1.5, 0.06, "#dfe5ec", { r: 0.4 }); X.add(bath, 3.0, 0, 0.9); X.tag(bath, "Сэгсэрдэг усан ванн (95–100 °C / 60 °C)");
  const wat = new T.Mesh(new T.PlaneGeometry(2.6, 1.3), own(X, "#7cc4e8", { op: 0.55 })); wat.rotation.x = -Math.PI / 2; X.add(wat, 3.0, 0.585, 0.9);
  const bk = [0, 1, 2, 3].map((i) => { const v = X.vessel("beaker", { r: 0.2, h: 0.62, level: 0.3, color: "#efe2c4", op: 0.8 }); X.add(v.g, 2.1 + i * 0.6, 0.42, 0.9); X.tag(v.g, i < 2 ? `Дээж ${i + 1}: 1 г + MES–TRIS (pH 8.2)` : `Хоосон дээж ${i - 1} (ферментийн залруулга)`); return v; });
  const bub = X.bubbles({ x: 3.0, z: 0.9, r: 1.1, y0: 0.35, y1: 0.58, n: isLow() ? 16 : 36, size: 0.025 });
  const man = X.rbox(2.4, 0.5, 0.5, 0.05, "#94a3b8", { m: 0.6, r: 0.35 }); X.add(man, 6.0, 0, 1.3); X.tag(man, "Вакуум шүүлтийн коллектор: Celite-тэй шүүлтүүр тигель");
  const fr = [0, 1, 2, 3].map((i) => { const gg = new T.Group(); gg.add(X.lathe([[0.1, 0], [0.17, 0.32], [0.185, 0.32], [0.115, 0]], X.glass()));
    const res = X.cyl(0.13, 0.15, 0.04, own(X, "#f1efe9")); res.position.y = 0.04; gg.add(res); X.add(gg, 5.25 + i * 0.5, 0.5, 1.3); return res; });
  const pn = panel(X, 3.2, 2.0, 6.0, 1.05, -2.2, { px: 960 });
  const mkD = (i) => { const gg = new T.Group(); gg.add(X.cyl(0.26, 0.23, 0.09, "#cfd6de", { m: 0.8, r: 0.3 })); const s = X.cyl(0.22, 0.22, 0.03, own(X, "#f3ecdc")); s.position.y = 0.05; gg.add(s); X.g.add(gg); X.tag(gg, `Хөнгөн цагаан аяга ${i + 1} (тагтай)`); return { gg, s, mv: mover(gg) }; };
  const mkC = (i) => { const gg = new T.Group(); gg.add(X.lathe([[0, 0], [0.12, 0], [0.18, 0.3], [0.165, 0.3], [0.11, 0.02], [0, 0.02]], "#f4f4f2", { r: 0.25 })); const a = X.cyl(0.13, 0.13, 0.02, own(X, "#e7e5e4")); a.position.y = 0.04; gg.add(a); X.g.add(gg); X.tag(gg, `Фарфор тигель ${i + 1}`); return { gg, a, mv: mover(gg) }; };
  const dish = [mkD(0), mkD(1)], crc = [mkC(0), mkC(1)];
  const DH = [[-5.1, 0, 1.4], [-4.5, 0, 1.4]], CH = [[-1.6, 0, 1.4], [-1.0, 0, 1.4]], BS = [-5.3, 0, 0.2], PAN = new T.Vector3(...bal.pan);

  /* ---- загвар ---- */
  let seed = 1, nDry = 0, D = null, A = null, FB = null, job = null, dirty = true, verdict = null;
  function calcDry() {
    const s = S(), m = MT(), r = rng(seed ^ 0x5d1), dm = [28 + 4 * r(), 28 + 4 * r()], sm = [0, 1].map(() => +P.mass * (0.97 + 0.06 * r())), hf = [1 + 0.004 * r.g(), 1 + 0.004 * r.g()];
    const pts = [];
    for (let i = 0; i <= nDry; i++) { const t = i * m.st, l = loss(s, m, t); pts.push([t, dm[0] + sm[0] * (1 - l * hf[0] / 100) + 1e-4 * r.g(), dm[1] + sm[1] * (1 - l * hf[1] / 100) + 1e-4 * r.g()]); }
    const wv = (i, j) => (dm[j] + sm[j] - pts[i][j + 1]) / sm[j] * 100;
    const n = pts.length - 1, dW = n ? Math.max(Math.abs(pts[n][1] - pts[n - 1][1]), Math.abs(pts[n][2] - pts[n - 1][2])) : 1;
    D = { dm, sm, pts, wv, w: n ? [wv(n, 0), wv(n, 1)] : null, dW, cst: n >= 2 && dW <= 0.002, t: n * m.st };
  }
  function calcAsh(Tc, h) {
    const s = S(), r = rng(seed ^ 0xa5 ^ (Tc * 7 + h * 131)), org = (100 - s.w - s.ash) / 100;
    const char = 0.02 * Math.exp(-1.2 * Math.exp((Tc - 550) / 70) * h), volL = s.vol * Math.pow(clamp((Tc - 560) / 140, 0, 1), 1.5) * (1 - Math.exp(-h / 3));
    const v = [0, 1].map(() => { const cm = 22 + 4 * r(), sm = +P.mass * (0.97 + 0.06 * r()), a = s.ash * (1 - volL) * (1 + 0.006 * r.g()) + 100 * org * char;
      return (cm + sm * a / 100 + 1e-4 * r.g() - cm) / sm * 100; });
    A = { T: Tc, h, v, char, volL };
  }
  function calcTdf() {
    const s = S(), amy = !!P.amy, prot = !!P.prot, amg = !!P.amg, r = rng(seed ^ 0x7df ^ (amy * 1 + prot * 2 + amg * 4));
    const sl = amy ? (amg ? 0.004 : 0.10) : (amg ? 0.30 : 0.45), pf = prot ? 0.05 : 0.30;
    const m = [1 + 0.004 * r.g(), 1 + 0.004 * r.g()], R = m.map((mm) => mm * (s.tdf * (1 + 0.012 * r.g()) + s.st * sl + s.pr * pf + s.ash * 0.25) / 100 + 2e-4 * r.g());
    const mb = mean(m), Pp = mb * s.pr * pf / 100 * (1 + 0.03 * r.g()), Aa = mb * s.ash * 0.25 / 100 * (1 + 0.03 * r.g());
    const RB = 0.0045 + 4e-4 * r.g(), PB = 0.0012 + 2e-4 * r.g(), AB = 0.0008 + 1e-4 * r.g(), B = RB - PB - AB;
    FB = { m, R, Pp, Aa, B, v: m.map((mm, j) => (R[j] - Pp - Aa - B) / mm * 100), sl, pf, amy, prot, amg };
  }
  const resetDry = () => { nDry = 0; D = null; calcDry(); };

  /* ---- харагдац ---- */
  function draw() {
    const s = S(), m = MT(), w = D?.w, rows = [["Дээж", s.n], ["Хатаах арга", m.n]];
    rows.push(["Жинлэлт / нийт хугацаа", `${nDry} удаа / ${nf(D?.t || 0, 1)} ц`]);
    rows.push(["Чийг (давт. 1 / 2), %", w ? `${nf(w[0], 2)} / ${nf(w[1], 2)}` : "—"]);
    rows.push(["Тогтмол масс (Δ ≤ 2 мг)", nDry >= 2 ? `${D.cst ? "тийм" : "үгүй"} (Δ = ${nf(D.dW * 1000, 1)} мг)` : "—", nDry >= 2 ? (D.cst ? "#4ade80" : "#fbbf24") : null]);
    rows.push([A ? `Үнс ${A.T} °C, ${A.h} ц, %` : "Үнс, %", A ? `${nf(A.v[0], 3)} / ${nf(A.v[1], 3)}` : "—"]);
    rows.push(["Хоолны эслэг (ТЭС), %", FB ? `${nf(FB.v[0], 2)} / ${nf(FB.v[1], 2)}` : "—"]);
    rows.push(["Хоосон дээж B, мг", FB ? nf(FB.B * 1000, 2) : "—"]);
    if (w && A) { const wm = mean(w); rows.push(["Хуурай сууриар: үнс / ТЭС, %", `${nf(mean(A.v) / (1 - wm / 100), 2)} / ${FB ? nf(mean(FB.v) / (1 - wm / 100), 2) : "—"}`]); }
    const foot = job ? "Явагдаж байна…" : verdict ? verdict.msg : !s.ok.includes(pk(METH, P.meth, "air130")) ? "Анхаар: энэ дээжинд хатаах арга тохирохгүй байж болзошгүй" : "Аяга, тигелийг урьдчилан хатааж, жинлэ";
    sheet(pn.scr, "ЕРӨНХИЙ НАЙРЛАГА — " + s.n, rows, foot, job ? "#38bdf8" : verdict ? verdict.c : !s.ok.includes(pk(METH, P.meth, "air130")) ? "#fbbf24" : "#4ade80");
    ov.set([`${m.T} °C`, m.T < 90 ? "вакуум" : "агаар"]); mf.set([`${A ? A.T : +P.tA} °C`, `${A ? A.h : +P.hA} ц`]);
    const top = D && nDry && dish[0].gg.position.distanceToSquared(PAN) < 0.01 ? D.pts[D.pts.length - 1][1] : 0;
    bal.set(top ? nf(top, 4) + " г" : "0.0000 г");
    const ash = A ? clamp(A.char / 0.004, 0, 1) : 0; for (const c of crc) recol(X, c.a.material, mixHex("#f2f1ec", "#2b2b2b", ash));
    for (const d of dish) recol(X, d.s.material, mixHex(s.c, "#5b3a1e", D && nDry ? clamp((D.t * (s.dk + 0.01)) / 6, 0, 0.6) : 0));
    for (let i = 0; i < 4; i++) recol(X, fr[i].material, FB ? (i < 2 ? mixHex("#f1efe9", "#c9b48a", clamp(FB.R[i] * 10, 0, 1)) : "#ece8df") : "#f1efe9");
  }
  function setChart() {
    X.plotClear();
    if (P.gr === "dry") {
      X.chartCfg({ x: "Хатаах хугацаа, ц", y: "Массын алдагдал, %", type: "both", series: [{ n: "Давталт 1", c: "#2563eb" }, { n: "Давталт 2", c: "#e11d48" }], lines: [{ y: S().w, n: "Лавлах чийг", c: "#94a3b8" }] });
      if (D) { X.plotSet(0, D.pts.map((p, i) => [p[0], D.wv(i, 0)])); X.plotSet(1, D.pts.map((p, i) => [p[0], D.wv(i, 1)])); }
    } else {
      X.chartCfg({ x: "Бүрэлдэхүүн (нойтон суурь)", y: "г / 100 г", type: "line", series: [] });
      const w = D?.w ? mean(D.w) : 0, a = A ? mean(A.v) : 0, f = FB ? mean(FB.v) : 0;
      X.bars([["Чийг", w, "#38bdf8"], ["Үнс", a, "#94a3b8"], ["Эслэг (ТЭС)", f, "#65a30d"], ["Бусад (уураг, өөх, НУ)", Math.max(0, 100 - w - a - f), "#f59e0b"]]);
    }
  }
  const refresh = () => { draw(); setChart(); };

  /* ---- үйлдэл ---- */
  function finish(k) {
    if (k === "dry") {
      nDry++; calcDry(); X.step(1); dish[0].mv.go([up(ov.at(-0.35), 0.1), [ov.at(-0.35)[0], 0.5, 1.6], up(bal.pan, 0.4), bal.pan], 0.35); dish[1].mv.go([up(ov.at(0.35), 0.1), [ov.at(0.35)[0], 0.5, 1.6], BS], 0.35);
      const n = D.pts.length - 1;
      X.row([`Чийг: ${nf(D.t, 1)} ц`, nf(D.wv(n, 0), 3), nf(D.wv(n, 1), 3), nf(mean(D.w), 3), `Δm ${nf(D.dW * 1000, 1)} мг`, nDry >= 2 ? (D.cst ? "тогтмол ✓" : "үргэлжлүүл") : "—"]);
      if (D.cst) { X.step(2); X.note(`Тогтмол масс: чийг ${nf(mean(D.w), 2)} %`); }
    } else if (k === "ash") {
      calcAsh(+P.tA, +P.hA); X.step(3); crc.forEach((c, i) => c.mv.go([up(mf.at(i ? 0.25 : -0.25), 0.1), [mf.at(0)[0] + (i ? 0.3 : -0.3), 0.6, 1.6], CH[i]], 0.35));
      const dd = Math.abs(A.v[0] - A.v[1]);
      X.row([`Үнс ${A.T} °C, ${A.h} ц`, nf(A.v[0], 3), nf(A.v[1], 3), nf(mean(A.v), 3), nf(dd, 3), A.char > 5e-4 ? "нүүрсжсэн үлдэгдэл ✗" : A.volL > 0.02 ? "эрдэс дэгдсэн ✗" : ok(dd <= Math.max(0.03, 0.02 * mean(A.v)))]);
    } else if (k === "tdf") {
      calcTdf(); X.step(4); bk.forEach((v) => { v.setLevel(0.3); v.setColor("#efe2c4", 0.8); });
      const dd = Math.abs(FB.v[0] - FB.v[1]);
      X.row(["ТЭС (AOAC 991.43)", nf(FB.v[0], 2), nf(FB.v[1], 2), nf(mean(FB.v), 2), nf(dd, 2), FB.amy && FB.amg ? ok(dd <= Math.max(0.5, 0.05 * mean(FB.v))) : "цардуул үлдсэн ✗"]);
    }
    refresh(); X.sync();
  }
  function evaluate() {
    const s = S(), mk = pk(METH, P.meth, "air130");
    if (!D?.cst || !A || !FB) { X.note("Эхлээд чийгийг тогтмол масс хүртэл, үнс, эслэгийг тодорхойл", true); return; }
    const w = mean(D.w), a = mean(A.v), f = mean(FB.v), ew = w - s.w, ea = a - s.ash, ef = f - s.tdf;
    const c1 = Math.abs(ew) <= 0.25 && s.ok.includes(mk), c2 = Math.abs(ea) <= Math.max(0.04, 0.04 * s.ash), c3 = Math.abs(ef) <= Math.max(0.4, 0.06 * s.tdf), c4 = Math.abs(D.wv(D.pts.length - 1, 0) - D.wv(D.pts.length - 1, 1)) <= 0.2;
    const sc = (c1 + c2 + c3 + c4) * 25;
    verdict = { sc, msg: `Оноо ${sc}/100 — ${sc >= 75 ? "найрлага найдвартай" : "алдаатай шатыг давт"}`, c: sc >= 75 ? "#4ade80" : sc >= 50 ? "#fbbf24" : "#f87171" };
    X.row(["Хуурай суурь", "—", "—", `үнс ${nf(a / (1 - w / 100), 2)}`, `ТЭС ${nf(f / (1 - w / 100), 2)}`, `${sc}/100`]); X.step(5);
    X.result(`<b>Ерөнхий найрлага (${s.n}):</b> чийг <b>${nf(w, 2)} %</b> (лавлах ${nf(s.w, 1)}; ${c1 ? "зөв" : s.ok.includes(mk) ? "хатаалт дутуу/илүү" : "арга тохироогүй — " + (s.dk > 0.3 ? "сахар задарч чийг хэт өндөр гарна, вакуум 70 °C хэрэглэ" : "өөх тос, дэгдэмхий бодис алдагдана")}), ` +
      `үнс <b>${nf(a, 3)} %</b> (лавлах ${nf(s.ash, 2)}; ${c2 ? "зөв" : A.char > 5e-4 ? "бүрэн шатаагүй — 525–550 °C-д хугацааг нэм" : "өндөр температурт K, Na, Cl дэгдэв"}), ` +
      `хоолны эслэг <b>${nf(f, 2)} %</b> (лавлах ${nf(s.tdf, 1)}; ${c3 ? "зөв" : !FB.amy || !FB.amg ? "цардуул задраагүй — α-амилаза ба амилоглюкозидаза заавал" : "давталт ба залруулгыг шалга"}).<br>` +
      `Хуурай сууриар: X<sub>х</sub> = X/(1 − w) → үнс ${nf(a / (1 - w / 100), 2)} %, ТЭС ${nf(f / (1 - w / 100), 2)} %. Давталтын зөрүү чийгт ${nf(Math.abs(D.w[0] - D.w[1]), 2)} % (≤ 0.2). <b>Оноо ${sc}/100.</b>`);
    refresh();
  }
  const runDry = () => { dish.forEach((d, i) => d.mv.go([[ov.at(i ? 0.35 : -0.35)[0], 0.5, 1.6], up(ov.at(i ? 0.35 : -0.35), 0.1), ov.at(i ? 0.35 : -0.35)], 0.35)); job = { k: "dry", t: 0, d: 2.6 }; };
  const runAsh = () => { crc.forEach((c, i) => c.mv.go([[mf.at(0)[0] + (i ? 0.3 : -0.3), 0.6, 1.6], up(mf.at(i ? 0.25 : -0.25), 0.1), mf.at(i ? 0.25 : -0.25)], 0.35)); job = { k: "ash", t: 0, d: 3.0 }; };

  const I = {
    title: "Ерөнхий найрлага: чийг (тогтмол масс), үнс (муфель) ба хоолны эслэг (AOAC 991.43)",
    goal: "Хүнсний дээжийн <b>чийгийг</b> тохирох аргаар тогтмол масс хүртэл хатааж, <b>үнсийг</b> муфель зууханд шатааж, <b>нийт хоолны эслэгийг</b> ферментийн-жинлэх аргаар (α-амилаза → протеаз → амилоглюкозидаза → 78 % спирт) тодорхойлох; давталтын зөрүү, хоосон дээжийн залруулга, хуурай суурьт шилжүүлэлтийг хийж аргын алдааг (сахарын задрал, бүрэн бус шаталт, эрдэс дэгдэлт, цардуулын үлдэгдэл) тайлбарлах.",
    kit: ["Аналитик жин 0.1 мг", "Агаарын ба вакуум хатаах шүүгээ", "Хөнгөн цагаан тагтай аяга", "Эксикатор (силикагель)", "Муфель зуух 1000 °C хүртэл, фарфор тигель", "Сэгсэрдэг усан ванн", "Термостабил α-амилаза, протеаз, амилоглюкозидаза", "MES–TRIS буфер pH 8.2, 95 % ба 78 % этанол, ацетон", "Celite-тэй шүүлтүүр тигель, вакуум коллектор"],
    theory: "<p><b>Чийг:</b> w = (m<sub>1</sub> − m<sub>2</sub>)/m<sub>0</sub>·100 %, m<sub>1</sub> — аяга + нойтон дээж, m<sub>2</sub> — хатаасны дараа. Хатаалт <b>тогтмол масс</b> хүртэл (дараалсан жинлэлтийн зөрүү ≤ 2 мг — сургалтын шалгуур). Гурилд 130 °C (ISO 712), маханд 102 °C-д 16–18 ц (AOAC 950.46), сахар ихтэй хатаасан жимсэнд вакуум ≤ 70 °C (AOAC 934.06) — фруктоз 100 °C-аас дээш задарч ус, дэгдэмхий бодис ялгаруулан чийгийг хэтрүүлнэ.</p>" +
      "<p><b>Үнс:</b> a = (m<sub>тигель+үнс</sub> − m<sub>тигель</sub>)/m<sub>0</sub>·100 %; 525–550 °C (AOAC 923.03). Бага температурт нүүрсжсэн үлдэгдэл (саарал үнс) их гаргана, 600 °C-аас дээш K, Na-ийн хлорид дэгдэж бага гаргана.</p>" +
      "<p><b>Хоолны эслэг (AOAC 991.43):</b> ТЭС = (R̄ − P − A − B)/m̄·100 %, R̄ — давхар дээжийн үлдэгдлийн дундаж, P — нэг үлдэгдлийн уураг (Кьельдаль, N×6.25), A — нөгөөгийн үнс, B = R<sub>B</sub> − P<sub>B</sub> − A<sub>B</sub> — хоосон дээж (ферментийн бохирдол). Цардуул бүрэн задраагүй бол үлдэгдэлд орж ТЭС-ийг хэтрүүлнэ.</p>" +
      "<p><b>Хуурай суурь:</b> X<sub>х</sub> = X<sub>н</sub>/(1 − w/100).</p>",
    safety: "Халуун аяга, тигелийг зөвхөн хавчаараар барьж, хамгаалалтын бээлий, нүүрний хамгаалалт хэрэглэ. Муфелийн хаалгыг 550 °C-д нээхдээ нүүрээ хол байлга; хагарсан фарфорыг хурц хаягдлын саванд. Этанол, ацетон шатамхай — халаагуур, муфелээс хол, татах шүүгээнд ажилла. Эксикаторын тагийг гулсуулж нээ.",
    steps: ["Аяга, тигелийг урьдчилан хатааж/шатааж, эксикаторт хөргөөд жинлэнэ", "Дээжийг хатааж, эксикаторт хөргөөд жинлэнэ", "Дараалсан жинлэлтийн зөрүү ≤ 2 мг болтол давтана (тогтмол масс)", "Тигельд дээжийг нүүрсжүүлж, муфельд шатаана", "Эслэг: 3 ферментийн задлал → 78 % спирт → шүүлт → залруулга", "Хуурай сууриар илэрхийлж, лавлах утгатай харьцуулна"],
    params: [
      { k: "smp", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v.n]), v: "flour" },
      { k: "meth", n: "Хатаах арга", opts: Object.entries(METH).map(([k, v]) => [k, v.n]), v: "air130" },
      { k: "mass", n: "Дээжийн жин (чийг, үнс)", u: "г", min: 2, max: 10, step: 0.5, v: 5 },
      { k: "tA", n: "Муфелийн температур", u: "°C", min: 450, max: 700, step: 25, v: 550 },
      { k: "hA", n: "Шатаах хугацаа", u: "ц", min: 1, max: 8, step: 1, v: 5 },
      { k: "amy", n: "Термостабил α-амилаза (95 °C)", bool: true, v: true },
      { k: "prot", n: "Протеаз (60 °C)", bool: true, v: true },
      { k: "amg", n: "Амилоглюкозидаза (60 °C)", bool: true, v: true },
      { k: "gr", n: "График", opts: [["comp", "Найрлага (баган)"], ["dry", "Хатаалтын жинлэлтүүд"]], v: "comp" },
    ],
    actions: [{ k: "dry", n: "Хатааж, хөргөөд жинлэх", pri: true, icon: "timer" }, { k: "ash", n: "Муфельд шатаах", icon: "fire" }, { k: "tdf", n: "Эслэг: ферментийн задлал → шүүлт", icon: "flask" }, { k: "eval", n: "Дүгнэх (хуурай суурь)", icon: "check" }, { k: "new", n: "Шинэ дээжийн хэсэг", icon: "shuffle" }],
    chart: { x: "Бүрэлдэхүүн", y: "г / 100 г", type: "line", series: [] },
    cols: ["Шинжилгээ", "Давт. 1, %", "Давт. 2, %", "Дундаж, %", "Зөрүү", "Шалгуур"],
    view: { pos: [0, 8.4, 14.6], target: [0, 1.0, -0.4] },
    reset() { seed = newSeed(); job = null; A = null; FB = null; verdict = null; resetDry(); dish.forEach((d, i) => d.mv.jump(DH[i])); crc.forEach((c, i) => c.mv.jump(CH[i])); ov.open(0); mf.open(0); ov.glow(0.15); mf.glow(0.3); bub.set(0); for (const r of fr) r.scale.y = 1; bk.forEach((v, i) => { v.setLevel(0.3); v.g.position.x = 2.1 + i * 0.6; }); X.result(null); refresh(); },
    onParam(k) {
      if (k === "smp" || k === "meth" || k === "mass") { resetDry(); verdict = null; if (k !== "meth") { A = null; FB = null; } }
      refresh();
    },
    onAction(k) {
      if (job) { X.note("Өмнөх үйлдэл дуусаагүй байна", true); return; }
      verdict = k === "eval" ? verdict : null;
      if (k === "dry") { X.step(0); runDry(); }
      else if (k === "ash") runAsh();
      else if (k === "tdf") { job = { k: "tdf", t: 0, d: 4.5 }; }
      else if (k === "eval") { evaluate(); return; }
      else if (k === "new") { seed = newSeed(); A = null; FB = null; resetDry(); X.note("Шинэ дээжийн хэсэг — бүх шинжилгээг дахин хий"); }
      refresh();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      for (const d of dish) d.mv.step(dt); for (const c of crc) c.mv.step(dt);
      if (job) {
        job.t += dt; const f = job.t / job.d;
        if (job.k === "dry") { ov.open(f < 0.35 ? 1 : f < 0.45 ? 1 - (f - 0.35) / 0.1 : f > 0.85 ? (f - 0.85) / 0.15 : 0); ov.glow(f > 0.4 && f < 0.85 ? 0.7 : 0.15); }
        else if (job.k === "ash") { mf.open(f < 0.35 ? 1 : f < 0.45 ? 1 - (f - 0.35) / 0.1 : f > 0.85 ? (f - 0.85) / 0.15 : 0); mf.glow(f > 0.4 && f < 0.9 ? 0.4 + 0.9 * clamp((+P.tA - 400) / 300, 0, 1) : 0.3); }
        else if (job.k === "tdf") {
          const st = f * 5; bub.set(st < 3 ? 0.8 : 0);
          for (let i = 0; i < 4; i++) { const v = bk[i]; v.g.position.x = 2.1 + i * 0.6 + (st < 3 ? Math.sin(job.t * 14 + i) * 0.03 : 0); if (st >= 3 && st < 4) { v.setLevel(lerp(0.3, 0.82, st - 3)); v.setColor("#f3ecd8", 0.6); } if (st >= 4) v.setLevel(lerp(0.82, 0.05, st - 4)); }
          for (let i = 0; i < 4; i++) fr[i].scale.y = st >= 4 ? 1 + (st - 4) * 0.8 : 1;
        }
        if (f >= 1) { const k = job.k; job = null; bub.set(0); finish(k); }
        if (g10(dt)) draw();
      } else if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() {
      const r = [["Шүүгээний температур", MT().T, "°C"], ["Жинлэлтийн тоо", nDry]];
      if (D?.w) r.push(["Чийг (дундаж)", nf(mean(D.w), 2), "%"]); if (A) r.push(["Үнс (дундаж)", nf(mean(A.v), 3), "%"]); if (FB) r.push(["Хоолны эслэг (ТЭС)", nf(mean(FB.v), 2), "%"]);
      return r;
    },
    busy: () => !!job,
    snap: () => ({ seed, nDry, ash: A ? [A.T, A.h] : null, tdf: !!FB, sc: verdict ? verdict.sc : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = seedOf(s.seed, seed), nd = num(s.nDry, 0, 60, 0) | 0;
      if (ns !== seed || nd !== nDry) { seed = ns; nDry = nd; calcDry(); }
      if (Array.isArray(s.ash)) calcAsh(num(s.ash[0], 450, 700, 550), num(s.ash[1], 1, 8, 5) | 0); else A = null;
      if (s.tdf) calcTdf(); else FB = null;
      if (s.sc == null) verdict = null; dirty = true; refresh();
    },
    dispose() {},
  };
  return I;
};

/* ======================= energy — GE, DE, ME, Атуотерын коэффициент ======================= */
M.energy = (X) => {
  const P = X.p, g10 = gate(8);
  // өдрийн хэрэглээ, г: p уураг, f өөх, c шингэх нүүрс ус, fb хоолны эслэг, al спирт; sf — Меррилл–Ваттын тусгай коэффициент [уураг, өөх, нийт НУ] (сургалтын утга)
  const DIET = {
    mix: { n: "Холимог хоол (хот суурин)", p: 85, f: 80, c: 300, fb: 18, al: 0, sf: [4.05, 8.93, 3.95] },
    trad: { n: "Мах-сүүн уламжлалт хоол", p: 120, f: 115, c: 210, fb: 9, al: 0, sf: [4.27, 9.02, 3.87] },
    veg: { n: "Ургамлын гаралтай, эслэг ихтэй", p: 70, f: 60, c: 330, fb: 45, al: 0, sf: [3.55, 8.84, 3.70] },
    alc: { n: "Боловсруулсан хүнс + спирт 20 г", p: 75, f: 95, c: 280, fb: 12, al: 20, sf: [4.10, 8.95, 3.98] },
  };
  const HC = { p: 5.65, f: 9.40, c: 4.15, fb: 4.20, al: 7.10 }, EPS = 10050, KJ = 4.184; // ккал/г шаталтын дулаан; ε, Ж/К
  const DI = () => DIET[pk(DIET, P.diet, "mix")];
  function model(fbx = +P.fbx) {
    const d = DI(), r = rng(seed ^ 0xe1), fb = d.fb + fbx, fer = (d.fb * 0.75 + fbx * 0.45) / Math.max(1, fb), k = fb - 15;
    const iv = [1 + 0.01 * r.g(), 1 + 0.01 * r.g(), 1 + 0.004 * r.g()];
    const dP = clamp((0.92 - 0.0022 * k) * iv[0], 0.7, 0.97), dF = clamp((0.955 - 0.0012 * k) * iv[1], 0.8, 0.98), dC = clamp((0.985 - 0.0004 * k) * iv[2], 0.9, 0.995);
    const GEs = HC.p * d.p + HC.f * d.f + HC.c * d.c + HC.fb * fb, GE = GEs + HC.al * d.al, DM = d.p + d.f + d.c + fb + 15;
    const FE = (1 - dP) * HC.p * d.p + (1 - dF) * HC.f * d.f + (1 - dC) * HC.c * d.c + HC.fb * (1 - fer) * fb + 0.75 * fer * fb + 8;
    const fDM = (1 - dP) * d.p + (1 - dF) * d.f + (1 - dC) * d.c + (1 - fer) * fb + 0.15 * fer * fb + 6;
    const UE = 1.25 * dP * d.p + 0.02 * HC.al * d.al + 6, uDM = 40 + 0.15 * d.p, GAS = 0.6 * fer * fb;
    const rc = +P.rc / 100, cvF = 0.25 / Math.sqrt(+P.days), uc = 0.86 + 0.14 * r(), paba = uc * (0.94 + 0.03 * r.g());
    const FEm = FE * rc * (1 + cvF * r.g()), UEm = UE * uc;
    return { d, fb, fer, dP, dF, dC, GE, GEs, DM, FE, fDM, UE, uDM, GAS, DE: GE - FE, ME: GE - FE - UE - GAS, FEm, UEm, paba, cvF,
      gen: 4 * d.p + 9 * d.f + 4 * (d.c + fb) + 7 * d.al, fao: 4 * d.p + 9 * d.f + 4 * d.c + 2 * fb + 7 * d.al, spec: d.sf[0] * d.p + d.sf[1] * d.f + d.sf[2] * (d.c + fb) + 6.93 * d.al };
  }
  // бөмбөгөөр шатаах: дээж → {m, dT, corr, ge (кЖ/г), day (ккал/өдөр)}
  function bomb(kind) {
    const E = model(), r = rng(seed ^ (kind === "diet" ? 0xd1 : kind === "feces" ? 0xfe : 0x0e)), m = 0.95 + 0.1 * r();
    const gt = kind === "diet" ? E.GEs * KJ / E.DM : kind === "feces" ? E.FEm * KJ / E.fDM : E.UEm * KJ / E.uDM;
    const ea = kind === "diet" ? 32 : kind === "feces" ? 26 : 48, ef = 55, Q = m * gt * 1000 + ea + ef, dT = Q / EPS * (1 + 0.002 * r.g());
    const ge = (EPS * dT - ea - ef) / m / 1000, mass = kind === "diet" ? E.DM : kind === "feces" ? E.fDM : E.uDM;
    return { m, dT, corr: ea + ef, ge, day: ge * mass / KJ + (kind === "diet" ? HC.al * E.d.al : 0), mass };
  }

  /* ---- 3D ---- */
  const cal = X.device({ w: 3.0, h: 1.4, d: 2.4, label: "Изопериболын бөмбөгөн калориметр", labelY: 0.28, screen: { w: 1.3, h: 0.5, x: 0.7, y: 1.0, px: 300 }, knobs: [[-1.05, 0.32]] });
  X.add(cal.g, -3.0, 0, -1.2); X.tag(cal.g, "Бөмбөгөн калориметр (ε = 10 050 Ж/К, бензойн хүчлээр тохируулсан)");
  const BUK = [-3.6, 1.4, -1.2];
  X.add(X.cyl(0.6, 0.6, 0.04, "#111827"), BUK[0], 1.4, BUK[2]);
  const lid = X.cyl(0.62, 0.62, 0.12, "#cbd5e1", { m: 0.6, r: 0.3 }); X.add(lid, BUK[0], 1.42, BUK[2]);
  const bombG = new T.Group(); bombG.add(X.cyl(0.24, 0.24, 0.62, "#9ca3af", { m: 0.85, r: 0.25 })); const bh = X.cyl(0.27, 0.27, 0.1, "#6b7280", { m: 0.8 }); bh.position.y = 0.62; bombG.add(bh);
  X.g.add(bombG); X.tag(bombG, "Бөмбөг (зэвэрдэггүй ган, O₂ 3 МПа)"); const bmv = mover(bombG); const BH = [-1.3, 0, -1.6];
  const press = new T.Group(); press.add(X.rbox(0.9, 0.2, 0.9, 0.04, "#334155")); const col = X.cyl(0.08, 0.08, 1.3, "#94a3b8", { m: 0.8 }); col.position.set(-0.3, 0.2, -0.2); press.add(col);
  const ph = X.box(0.7, 0.2, 0.5, "#475569", { m: 0.5 }); ph.position.set(0, 1.2, 0); press.add(ph); X.add(press, -5.6, 0, -1.6); X.tag(press, "Таблетка шахагч (1 г хуурай дээж)");
  const bal = balance(X, -6.2, 1.1);
  const jar = (x, c, nm, h = 0.8, r = 0.32, op) => { const gg = new T.Group(); gg.add(X.cyl(r, r, h, own(X, c, op ? { op, r: 0.2 } : { r: 0.5 }))); const cp = X.cyl(r * 1.05, r * 1.05, 0.1, "#1f2937"); cp.position.y = h; gg.add(cp); X.add(gg, x, 0, 1.3); X.tag(gg, nm); return gg; };
  jar(-3.6, "#e9d8b0", "Хоолны нийлмэл дээж (өдөр бүрийн хоолны давхар хэсэг, хөлдөөж хатаасан)");
  jar(-2.8, "#7a5634", "Баасны дээж (тэмдэглэгчээр хязгаарласан, хөлдөөж хатаасан)", 0.6);
  jar(-1.9, "#e5b93a", "24 цагийн шээс (PABA тэмдэглэгч, хөлдөөж хатаана)", 1.2, 0.36, 0.6);
  const plat = X.rbox(4.0, 0.12, 1.4, 0.05, "#1e293b"); X.add(plat, 4.8, 0, 0.1);
  const CN = ["GE", "DE", "ME", "Атуотер", "FAO", "Тусгай"], CC = ["#f59e0b", "#3b82f6", "#16a34a", "#a855f7", "#ec4899", "#14b8a6"];
  const cols = CN.map((n, i) => { const b = X.box(0.42, 1, 0.42, own(X, CC[i], { r: 0.4 })); X.add(b, 3.2 + i * 0.64, 0.12, 0.1); X.tag(b, n + " (ккал/өдөр; 1 дм = 1000 ккал)");
    const t = X.text(n, { w: 0.6, size: 64, color: "#f8fafc", bg: "#0f172a" }); X.add(t, 3.2 + i * 0.64, 0.3, 0.84); return b; });
  const pn = panel(X, 3.4, 1.9, 1.2, 1.0, -2.3, { px: 960, tag: "Энергийн балансын хуудас" });

  let seed = 1, done = 0, R = {}, calc = false, job = null, dirty = true, sc = null;
  const KN = { diet: ["Хоол (нийлмэл)", 1], feces: ["Баас", 2], urine: ["Шээс", 4] };
  function draw() {
    const E = model(), g = (k) => R[k] ? grp(R[k].day) : "—";
    const rows = [["Хоол: " + E.d.n, `эслэг ${nf(E.fb, 0)} г/өдөр`], ["Хоолны GE (+ спирт)", g("diet") + " ккал"], ["Баасны энерги FE", g("feces") + " ккал"], ["Шээсний энерги UE", g("urine") + " ккал"],
      ["PABA-ийн нөхөн гаргалт", R.urine ? nf(E.paba * 100, 0) + " %" : "—", R.urine ? (E.paba >= 0.85 ? "#4ade80" : "#f87171") : null]];
    if (calc && R.diet && R.feces && R.urine) { const de = R.diet.day - R.feces.day, me = de - R.urine.day;
      rows.push(["DE / ME (хэмжсэн)", `${grp(de)} / ${grp(me)} ккал`], ["Атуотер / FAO / тусгай", `${grp(E.gen)} / ${grp(E.fao)} / ${grp(E.spec)}`]); }
    sheet(pn.scr, "ЭНЕРГИЙН БАЛАНС — " + P.days + " хоногийн цуглуулга", rows, job ? "Бөмбөгөөр шатааж байна…" : sc != null ? `Оноо ${sc}/100` : "Гурван дээжийг шатааж, балансаа тооц", job ? "#38bdf8" : sc != null ? (sc >= 75 ? "#4ade80" : "#fbbf24") : "#94a3b8");
    const v = calc ? [R.diet?.day, R.diet && R.feces ? R.diet.day - R.feces.day : 0, R.diet && R.feces && R.urine ? R.diet.day - R.feces.day - R.urine.day : 0, E.gen, E.fao, E.spec] : [R.diet?.day || 0, 0, 0, E.gen, E.fao, E.spec];
    cols.forEach((b, i) => { b.scale.y = Math.max(0.01, fin(v[i]) / 1000); });
  }
  function setChart() {
    X.plotClear();
    if (P.gr === "fib") {
      X.chartCfg({ x: "Нийт хоолны эслэг, г/өдөр", y: "Хувь GE-ээс, %", type: "line", xr: [0, 80], series: [{ n: "DE/GE", c: "#3b82f6" }, { n: "ME/GE", c: "#16a34a" }, { n: "Одоогийн хоол", c: "#e11d48" }] });
      const A = [], B = [], f0 = DI().fb; for (let x = f0; x <= 84; x += 4) { const E = model(x - f0); A.push([x, E.DE / E.GE * 100]); B.push([x, E.ME / E.GE * 100]); }
      const E = model(); X.plotSet(0, A); X.plotSet(1, B); X.plotSet(2, [[E.fb, E.DE / E.GE * 100], [E.fb, E.ME / E.GE * 100]]);
    } else {
      const E = model(); X.chartCfg({ x: "Энергийн урсгал", y: "ккал / өдөр", type: "line", series: [] });
      const g = (k) => R[k]?.day || 0, de = g("diet") - g("feces"), me = de - g("urine");
      X.bars([["GE", g("diet"), "#f59e0b"], ["FE", g("feces"), "#78350f"], ["DE", R.feces ? de : 0, "#3b82f6"], ["UE", g("urine"), "#eab308"], ["ME", R.urine && R.feces ? me : 0, "#16a34a"], ["Атуотер", E.gen, "#a855f7"], ["FAO", E.fao, "#ec4899"], ["Тусгай", E.spec, "#14b8a6"]]);
    }
  }
  const refresh = () => { draw(); setChart(); };
  function finish(kind) {
    R[kind] = bomb(kind); done |= KN[kind][1]; const b = R[kind];
    X.row([KN[kind][0], nf(b.m, 4), nf(b.dT, 3), nf(b.corr, 0), nf(b.ge, 2), grp(b.day)]);
    X.step(kind === "diet" ? 1 : kind === "feces" ? 2 : 3); bmv.go([up(BUK, 0.6), BH], 0.45); refresh(); X.sync();
  }
  function evaluate() {
    if ((done & 7) !== 7) { X.note("Хоол, баас, шээсний гурван дээжийг шатаа", true); return; }
    calc = true; const E = model(), GE = R.diet.day, FE = R.feces.day, UE = R.urine.day, DE = GE - FE, ME = DE - UE;
    const err = (v) => (v - ME) / ME * 100, eg = err(E.gen), ef = err(E.fao), es = err(E.spec), pab = E.paba >= 0.85;
    const best = [["Атуотерын ерөнхий", Math.abs(eg)], ["FAO (эслэг 2 ккал/г)", Math.abs(ef)], ["Тусгай", Math.abs(es)]].sort((a, b) => a[1] - b[1])[0][0];
    sc = (pab ? 25 : 0) + (+P.rc >= 95 ? 25 : 0) + (+P.days >= 5 ? 25 : 10) + (Math.abs(ME - E.ME - E.GAS) / E.ME < 0.04 ? 25 : 0);
    X.row(["Баланс", "—", "—", "—", `DE ${nf(DE / GE * 100, 1)} %`, `ME ${grp(ME)}`]); X.step(4);
    X.result(`<b>Энергийн баланс (${E.d.n}, эслэг ${nf(E.fb, 0)} г/өдөр):</b> GE ${grp(GE)}, FE ${grp(FE)}, UE ${grp(UE)} ккал/өдөр → <b>DE = ${grp(DE)}</b> (шингэц ${nf(DE / GE * 100, 1)} %), <b>ME = ${grp(ME)} ккал/өдөр</b> (ME/GE ${nf(ME / GE * 100, 1)} %). ` +
      `Илэрхий шингэц: уураг ${nf(E.dP * 100, 1)} %, өөх ${nf(E.dF * 100, 1)} %, нүүрс ус ${nf(E.dC * 100, 1)} %; бүдүүн гэдсэнд исгэгдсэн эслэг ${nf(E.fer * 100, 0)} % (хий ба исгэлтийн дулаан ≈ ${grp(E.GAS)} ккал — хүнд хэмжихгүй).<br>` +
      `Тооцоолсон ME: Атуотер ${grp(E.gen)} (${eg >= 0 ? "+" : ""}${nf(eg, 1)} %), FAO ${grp(E.fao)} (${ef >= 0 ? "+" : ""}${nf(ef, 1)} %), тусгай ${grp(E.spec)} (${es >= 0 ? "+" : ""}${nf(es, 1)} %) — хамгийн ойр: <b>${best}</b>. ` +
      `${E.fb > 30 ? "Эслэг ихтэй хоолонд 4 ккал/г-ийн ерөнхий коэффициент ME-г хэтрүүлнэ. " : ""}${E.d.al ? "Спирт хатаахад дэгдэх тул GE-д 7.1 ккал/г-аар тусад нь нэмэв. " : ""}` +
      `${pab ? "" : "PABA < 85 % — шээсний цуглуулга дутуу, UE багасна. "}${+P.rc < 95 ? "Баасны цуглуулга бүрэн биш — FE багасч DE хэтэрнэ. " : ""}<b>Оноо ${sc}/100.</b>`);
    refresh();
  }
  const I = {
    title: "Хоолны энергийн баланс: бөмбөгөн калориметрээр GE, шингэх ба бодисын солилцооны энерги, Атуотерын коэффициент",
    goal: "Хоолны нийлмэл дээж, баас, шээсний <b>нийт энергийг (GE)</b> бөмбөгөн калориметрээр хэмжиж, <b>DE = GE − FE</b>, <b>ME = DE − UE</b>-г тодорхойлох; Атуотерын ерөнхий (4–9–4), FAO-гийн эслэгтэй (эслэг 2 ккал/г) ба Меррилл–Ваттын тусгай коэффициентоор тооцсон ME-г хэмжсэнтэй харьцуулах; эслэг, цуглуулгын бүрэн байдал, PABA шалгалтын нөлөөг үнэлэх.",
    kit: ["Изопериболын бөмбөгөн калориметр (ISO 9831 зарчим)", "O₂ баллон 3 МПа, гал асаах утас", "Таблетка шахагч, аналитик жин", "Хөлдөөж хатаагч, гомогенизатор", "Баасны тэмдэглэгч (кармин), PABA шахмал", "0.0709 N Na₂CO₃ (азотын хүчлийн залруулга)"],
    theory: "<p><b>Бөмбөгөн калориметр:</b> GE = (ε·ΔT − e<sub>утас</sub> − e<sub>HNO₃</sub>)/m; ε — бензойн хүчлээр (26 454 Ж/г) тогтоосон энергийн эквивалент.</p>" +
      "<p><b>Энергийн шат:</b> DE = GE − FE; ME = DE − UE − (хий); шээсний энерги ≈ 1.25 ккал/г шингэсэн уураг (мочевин). Хүнд хий, исгэлтийн дулааныг ихэвчлэн тооцдоггүй.</p>" +
      "<p><b>Атуотерын ерөнхий коэффициент:</b> уураг 4, өөх 9, нүүрс ус 4, спирт 7 ккал/г. <b>FAO (2003):</b> шингэх нүүрс ус 4, хоолны эслэг 2 ккал/г. <b>Тусгай (Merrill &amp; Watt, 1955):</b> хүнсний бүлэг бүрийн шаталтын дулаан × шингэц − шээсний алдагдал.</p>" +
      "<p><b>Шаталтын дулаан:</b> уураг 5.65, өөх 9.40, цардуул/сахар ≈ 4.15, эслэг 4.2, спирт 7.1 ккал/г. Эслэг ихсэх тусам уураг, өөхний шингэц буурч FE өснө.</p>" +
      "<p><b>Цуглуулгын бүрэн байдал:</b> PABA 3×80 мг уугаад шээснээс ≥ 85 % гарвал бүрэн; баасыг өнгөт тэмдэглэгчээр хязгаарлана. Өдөр хоорондын хэлбэлзэл CV ≈ 25 %/√n.</p>",
    safety: "Бөмбөгийг 3 МПа хүчилтөрөгчөөр дүүргэхдээ тос, өөх тосны бохирдолгүй байлга (O₂ + тос → дэлбэрэх аюул); гал асаахаас өмнө хамгаалах таг хаа. Биологийн дээж (баас, шээс)-тэй бээлий, нүүрний маск зүүж, хөлдөөж хатаасан хэлбэрээр ажилла; хаягдлыг биологийн хаягдлын журмаар устга. Хүн оролцсон судалгаанд ёс зүйн зөвшөөрөл, мэдээлэлтэй зөвшөөрөл шаардлагатай.",
    steps: ["Цуглуулгын хоног, хоол, эслэгийг сонгоно", "Хоолны нийлмэл дээжийг шатааж GE-г тодорхойлно", "Баасны дээжийг шатааж FE-г тодорхойлно", "Шээсний дээж: PABA шалгаад UE-г тодорхойлно", "DE, ME-г тооцож Атуотерын коэффициентуудтай харьцуулна"],
    params: [
      { k: "diet", n: "Хоолны дэглэм", opts: Object.entries(DIET).map(([k, v]) => [k, v.n]), v: "mix" },
      { k: "fbx", n: "Нэмэлт эслэг (улаан буудайн хивэг)", u: "г/өдөр", min: 0, max: 40, step: 2, v: 0 },
      { k: "days", n: "Цуглуулгын хугацаа", opts: [["3", "3 хоног"], ["5", "5 хоног"], ["7", "7 хоног"]], v: "5" },
      { k: "rc", n: "Баасны цуглуулгын бүрэн байдал", u: "%", min: 80, max: 100, step: 1, v: 100 },
      { k: "gr", n: "График", opts: [["bal", "Энергийн урсгал (баган)"], ["fib", "Эслэгийн нөлөө (DE/GE, ME/GE)"]], v: "bal" },
    ],
    actions: [{ k: "diet", n: "Хоолны дээжийг шатаах", pri: true, icon: "fire" }, { k: "feces", n: "Баасны дээжийг шатаах", icon: "fire" }, { k: "urine", n: "Шээсний дээж (PABA, GE)", icon: "drop" }, { k: "calc", n: "Баланс ба Атуотер", icon: "check" }, { k: "new", n: "Шинэ оролцогч", icon: "users" }],
    chart: { x: "Энергийн урсгал", y: "ккал / өдөр", type: "line", series: [] },
    cols: ["Дээж", "m, г", "ΔT, K", "Залруулга, Ж", "GE, кЖ/г", "ккал/өдөр"],
    view: { pos: [0, 8.0, 14.0], target: [0, 1.1, -0.5] },
    reset() { seed = newSeed(); done = 0; R = {}; calc = false; job = null; sc = null; bmv.jump(BH); lid.position.y = 1.42; cal.scr.set(["25.000 °C", "бэлэн"]); X.result(null); refresh(); },
    onParam(k) { if (k !== "gr") { done = 0; R = {}; calc = false; sc = null; } refresh(); },
    onAction(k) {
      if (job) { X.note("Шаталт дуусаагүй байна", true); return; }
      if (has(KN, k)) { X.step(0); bmv.go([up(BH, 0.8), up(BUK, 0.8), [BUK[0], 0.75, BUK[2]]], 0.45); job = { k, t: 0, d: 3.4, dT: bomb(k).dT }; }
      else if (k === "calc") { evaluate(); return; }
      else if (k === "new") { seed = newSeed(); done = 0; R = {}; calc = false; sc = null; X.note("Шинэ сайн дурын оролцогч — шингэцийн хувь хүний ялгаа өөр"); }
      refresh();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); bmv.step(dt);
      if (job) {
        job.t += dt; const f = job.t / job.d; lid.position.y = 1.42 + (f > 0.4 && f < 0.9 ? 0 : 0.35);
        if (g10(dt)) { const tf = Math.max(0, job.t - 1.6), T0 = 25; cal.scr.set([`${nf(T0 + job.dT * (1 - Math.exp(-tf / 0.5)) * (job.t > 1.6 ? 1 : 0), 3)} °C`, job.t < 1.6 ? "тэнцвэржүүлэлт" : "шаталт"]); }
        if (f >= 1) { const k = job.k; job = null; lid.position.y = 1.42; finish(k); }
      } else if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { const E = model(); return [["Хоолны GE (тооцоо)", grp(E.GE), "ккал/өдөр"], ["Нийт эслэг", nf(E.fb, 0), "г/өдөр"], ["Шатаасан дээж", `${(done & 1 ? 1 : 0) + (done & 2 ? 1 : 0) + (done & 4 ? 1 : 0)}/3`]]; },
    busy: () => !!job,
    snap: () => ({ seed, done, calc, sc }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.seed, seed); done = num(s.done, 0, 7, 0) | 0; R = {};
      for (const k of Object.keys(KN)) if (done & KN[k][1]) R[k] = bomb(k);
      calc = !!s.calc && (done & 7) === 7; sc = s.sc == null ? null : num(s.sc, 0, 100, 0); dirty = true; refresh();
    },
    dispose() {},
  };
  return I;
};

/* ======================= macro — Кьельдаль, Сокслет, нүүрс ус ялгавраар ======================= */
M.macro = (X) => {
  const P = X.p, g10 = gate(8);
  // г/100 г: N азот, Fj — Жонсын коэффициент, fat өөх тос, bd — гидролизгүй ялгардаггүй (холбоот) хэсэг, w чийг, ash үнс, fb эслэг (өмнөх шинжилгээ)
  const SM = {
    flour: { n: "Улаан буудайн гурил", N: 1.89, Fj: "5.70", fat: 1.4, bd: 0.25, w: 13.6, ash: 0.55, fb: 2.9, c: "#f3ecdc" },
    milk: { n: "Хуурай сүү (бүтэн)", N: 4.12, Fj: "6.38", fat: 26.7, bd: 0.06, w: 2.5, ash: 6.1, fb: 0, c: "#fbf7ea" },
    soy: { n: "Шар буурцгийн гурил", N: 6.31, Fj: "5.71", fat: 20.0, bd: 0.08, w: 8.0, ash: 5.0, fb: 9.6, c: "#e8d49a" },
    beef: { n: "Үхрийн татсан мах (түүхий)", N: 3.04, Fj: "6.25", fat: 15.0, bd: 0.05, w: 63.0, ash: 0.95, fb: 0, c: "#a3413a" },
    bisc: { n: "Жигнэмэг (элсэн чихэр, өөхтэй)", N: 1.12, Fj: "5.70", fat: 21.0, bd: 0.35, w: 3.5, ash: 1.2, fb: 2.4, c: "#d9a25c" },
  };
  const FAC = { "6.25": "6.25 — ерөнхий (мах, өндөг)", "5.70": "5.70 — улаан буудай, гурил", "6.38": "6.38 — сүү, сүүн бүтээгдэхүүн", "5.71": "5.71 — шар буурцаг" };
  const SOL = { pe: ["Петролейн эфир 40–60 °C", 0.22, 0.05], dee: ["Диэтил эфир", 0.28, 0.25], hex: ["н-Гексан", 0.18, 0.04] }; // [нэр, k 1/цикл, хамт ялгарах туйлт бодис %]
  const S = () => SM[pk(SM, P.smp, "flour")];
  const kjPar = () => ({ m: +P.mk, c: +P.hcl, t: +P.dig, cat: !!P.cat }), sxPar = () => ({ ms: +P.ms, sol: pk(SOL, P.sol, "pe"), n: +P.cyc, hyd: !!P.hyd, pd: !!P.pd });
  const recOf = (t, cat) => 1 - 0.6 * Math.exp(-t / (cat ? 14 : 32));
  function kj(o) {
    const s = S(), rec = recOf(o.t, o.cat), r = rng(seed ^ 0x41 ^ (Math.round(o.m * 100) * 7 + Math.round(o.t) * 131 + (o.cat ? 1 : 0) + Math.round(o.c * 1000) * 3));
    const v = [0, 1].map(() => { const mm = o.m * (0.98 + 0.04 * r()), V = mm * s.N / 100 * rec * (1 + 0.004 * r.g()) * 1000 / (14.007 * o.c) + VB + 0.02 * r.g(); return { mm, V }; });
    return { ...o, rec, v };
  }
  function sox(o) {
    const s = S(), so = SOL[o.sol], wet = s.w > 15 && !o.pd, k = so[1] * (wet ? 0.25 : 1), r = rng(seed ^ 0x50 ^ (o.n * 17 + (o.hyd ? 3 : 0) + (o.pd ? 7 : 0) + Object.keys(SOL).indexOf(o.sol) * 1000 + Math.round(o.ms * 10) * 31));
    const frac = (o.hyd ? 1 : 1 - s.bd) * (1 - Math.exp(-k * o.n)), co = so[2] * (wet ? 0.2 : 1) + (o.hyd ? 0.1 : 0);
    const v = [0, 1].map(() => { const mm = o.ms * (0.98 + 0.04 * r()), fl = 95 + 10 * r(), dm = mm * (s.fat * frac * (1 + 0.008 * r.g()) + co) / 100 + 2e-4 * r.g(); return { mm, fl, dm, pc: dm / mm * 100 }; });
    return { ...o, frac, v };
  }
  const pOf = (K) => { const vb = blank ? VBm : 0, F = +pk(FAC, P.fac, "6.25"); return K.v.map((q) => { const N = (q.V - vb) * K.c * 1.4007 / q.mm; return { N, p: N * F }; }); };

  /* ---- 3D ---- */
  const blk = X.rbox(2.3, 0.55, 1.0, 0.06, "#374151", { m: 0.4, r: 0.4 }); X.add(blk, -5.4, 0, -1.2); X.tag(blk, "Задлах блок 420 °C (H₂SO₄ + K₂SO₄/CuSO₄ шахмал)");
  const dgM = own(X, "#2a1a10", { op: 0.85, r: 0.2 }), TX = [];
  for (let i = 0; i < 6; i++) { const x = -6.25 + i * 0.34; const tb = X.cyl(0.11, 0.11, 1.5, X.glass(), { open: true }); tb.renderOrder = 2; X.add(tb, x, 0.25, -1.2); X.add(X.cyl(0.09, 0.09, 0.32, dgM), x, 0.27, -1.2); TX.push(x); }
  X.add(X.box(2.2, 0.12, 0.16, "#9ca3af", { m: 0.5 }), -5.4, 1.75, -1.2); X.tag(X.add(X.cyl(0.07, 0.07, 1.4, "#9ca3af"), -4.2, 0.5, -1.2), "Утааны соруулга (скруббер руу)");
  const fume = X.bubbles({ x: -5.4, z: -1.2, r: 0.8, y0: 1.85, y1: 2.9, color: "#f1f5f9", size: 0.05, n: isLow() ? 14 : 30, speed: 0.6 });
  const dst = X.device({ w: 1.6, h: 2.4, d: 1.3, label: "Нэрэх төхөөрөмж", labelY: 0.3, screen: { w: 1.0, h: 0.42, y: 1.9, px: 300 } }); X.add(dst.g, -2.7, 0, -1.3); X.tag(dst.g, "Уурын нэрэх төхөөрөмж: 40 % NaOH → NH₃ → 4 % H₃BO₃");
  const FL0 = [-2.7, 0, 0.1], FL1 = [-0.9, 0, 0.75];
  const fl = X.vessel("flask", { r: 0.42, h: 1.0, color: "#c0396b", level: 0.35, op: 0.8 }); X.add(fl.g, ...FL0); X.tag(fl.g, "Хүлээн авах колб: борын хүчил + Ташигийн холимог индикатор"); const flm = mover(fl.g);
  X.g.add(X.tube([[-2.7, 1.25, -0.62], [-2.7, 1.3, -0.2], [-2.7, 1.05, 0.1]], 0.035, X.glass()));
  const bur = X.vessel("burette", { r: 0.075, h: 3.4, color: "#e8f4ff", op: 0.42, level: 1, marks: 50, every: 10, markLabels: (i) => 50 - i }); X.add(bur.g, -0.9, 1.35, 0.75); X.tag(bur.g, "Бюретка 50 мл — HCl стандарт уусмал");
  const st0 = X.stand(5.0); X.add(st0.g, -0.3, 0, 1.25); st0.clamp(4.2, 0.71, -0.885); st0.clamp(2.2, 0.71, -0.885);
  const man = X.cyl(0.62, 0.52, 0.5, "#475569", { r: 0.6 }); X.add(man, 1.6, 0, -0.9); X.tag(man, "Халаах үүр (40–60 °C уусгагчид)");
  const rbf = X.vessel("rbf", { r: 0.42, level: 0.45, color: "#f6f1d0", op: 0.7 }); X.add(rbf.g, 1.6, 0.32, -0.9); X.tag(rbf.g, "Урьдчилан жинлэсэн колб (өөх тос энд хуримтлагдана)");
  X.add(X.cyl(0.27, 0.27, 1.3, X.glass(), { open: true }), 1.6, 1.25, -0.9).renderOrder = 2;
  const exM = own(X, "#f3efc2", { op: 0.5 }), exL = X.cyl(0.24, 0.24, 1, exM); X.add(exL, 1.6, 1.27, -0.9); exL.scale.y = 0.01;
  const thb = X.cyl(0.16, 0.16, 0.9, "#efe7d2", { r: 0.9 }); X.add(thb, 1.6, 1.32, -0.9); X.tag(thb, "Целлюлозын гильз (дээж + элс)");
  X.g.add(X.tube([[1.86, 1.3, -0.9], [2.02, 1.4, -0.9], [2.02, 2.3, -0.9], [1.9, 2.4, -0.9], [1.86, 2.2, -0.9]], 0.03, X.glass()));
  const cnd = X.cyl(0.17, 0.17, 1.4, own(X, "#7dd3fc", { op: 0.35 })); X.add(cnd, 1.6, 2.6, -0.9); X.tag(cnd, "Аллины хөргөгч (хүйтэн ус)");
  const st1 = X.stand(4.6); X.add(st1.g, 2.65, 0, -0.85); st1.clamp(3.2, 0.5, -Math.PI / 2); st1.clamp(1.9, 0.5, -Math.PI / 2);
  const drip = X.bubbles({ x: 1.6, z: -0.9, r: 0.05, y0: 2.0, y1: 2.55, color: "#fef9c3", size: 0.03, n: 8, speed: -0.8 });
  const bal = balance(X, 4.3, 1.3);
  const pn = panel(X, 3.2, 2.0, 5.6, 1.05, -2.2, { px: 960 });

  /* ---- төлөв ---- */
  const VB = 0.12; let seed = 1, KJ = null, SX = null, blank = false, VBm = 0, job = null, sc = null, dirty = true, CD = null;
  function blankRun() { const r = rng(seed ^ 0xb1); VBm = VB + 0.015 * r.g(); blank = true; }
  function draw() {
    const s = S(), rows = [["Дээж", s.n]];
    if (KJ) { const p = pOf(KJ); rows.push(["V дээж (1 / 2), мл", KJ.v.map((q) => nf(q.V, 2)).join(" / "), KJ.v.some((q) => q.V > 50) ? "#f87171" : null], ["V хоосон, мл", blank ? nf(VBm, 2) : "хийгээгүй", blank ? null : "#fbbf24"],
      ["Азот N, %", p.map((q) => nf(q.N, 3)).join(" / ")], [`Уураг (N × ${pk(FAC, P.fac, "6.25")}), %`, p.map((q) => nf(q.p, 2)).join(" / ")]); }
    else rows.push(["Кьельдаль", "хийгээгүй"]);
    if (SX) rows.push([`Сокслет: ${SOL[SX.sol][0]}, ${SX.n} цикл`, SX.hyd ? "гидролизтэй" : "гидролизгүй"], ["Өөх тос (1 / 2), %", SX.v.map((q) => nf(q.pc, 2)).join(" / ")]); else rows.push(["Сокслет", "хийгээгүй"]);
    if (CD) rows.push(["Нийт / шингэх НУ, %", `${nf(CD.tot, 1)} / ${nf(CD.av, 1)} ± ${nf(CD.u, 1)}`]);
    sheet(pn.scr, "УУРАГ, ӨӨХ ТОС, НҮҮРС УС — " + s.n, rows, job ? "Явагдаж байна…" : sc != null ? `Оноо ${sc}/100` : "Кьельдаль, хоосон дээж, Сокслет → НУ ялгавраар", job ? "#38bdf8" : sc != null ? (sc >= 75 ? "#4ade80" : "#fbbf24") : "#94a3b8");
    dst.scr.set(job?.k === "kj" ? ["NH₃ нэрэлт", "уур 100 %"] : ["Бэлэн", "NaOH 40 %"]);
    bal.set(SX ? nf(SX.v[0].fl + SX.v[0].dm, 4) + " г" : "0.0000 г");
  }
  function setChart() {
    X.plotClear(); const s = S();
    if (P.gr === "sox") {
      const so = SOL[pk(SOL, P.sol, "pe")], k = so[1] * (s.w > 15 && !P.pd ? 0.25 : 1);
      X.chartCfg({ x: "Сокслетын циклийн тоо", y: "Ялгарсан өөх, г/100 г", type: "line", xr: [0, 40], series: [{ n: "Хүчлийн гидролизтэй", c: "#16a34a" }, { n: "Гидролизгүй", c: "#f59e0b" }, { n: "Хэмжилт", c: "#e11d48" }], lines: [{ y: s.fat, n: "Нийт өөх (лавлах)", c: "#94a3b8" }] });
      const A = [], B = []; for (let n = 0; n <= 40; n += 2) { A.push([n, s.fat * (1 - Math.exp(-k * n))]); B.push([n, s.fat * (1 - s.bd) * (1 - Math.exp(-k * n))]); }
      X.plotSet(0, A); X.plotSet(1, B); if (SX) X.plotSet(2, SX.v.map((q) => [SX.n, q.pc]));
    } else if (P.gr === "kj") {
      X.chartCfg({ x: "Задлах хугацаа, мин", y: "Азотын нөхөн гаргалт, %", type: "line", xr: [0, 120], yr: [40, 101], series: [{ n: "Катализатортой (Cu)", c: "#2563eb" }, { n: "Катализаторгүй", c: "#94a3b8" }, { n: "Одоогийн", c: "#e11d48" }], lines: [{ y: 98, n: "98 % шалгуур", c: "#16a34a" }] });
      const A = [], B = []; for (let t = 0; t <= 120; t += 5) { A.push([t, recOf(t, true) * 100]); B.push([t, recOf(t, false) * 100]); }
      X.plotSet(0, A); X.plotSet(1, B); X.plotSet(2, [[+P.dig, recOf(+P.dig, !!P.cat) * 100]]);
    } else {
      X.chartCfg({ x: "Бүрэлдэхүүн", y: "г / 100 г", type: "line", series: [] });
      const p = KJ ? mean(pOf(KJ).map((q) => q.p)) : 0, f = SX ? mean(SX.v.map((q) => q.pc)) : 0;
      X.bars([["Чийг", s.w, "#38bdf8"], ["Үнс", s.ash, "#94a3b8"], ["Уураг", p, "#e11d48"], ["Өөх тос", f, "#f59e0b"], ["Эслэг", s.fb, "#65a30d"], ["Шингэх НУ", CD ? CD.av : 0, "#a855f7"]]);
    }
  }
  const refresh = () => { draw(); setChart(); };
  function finish(k) {
    if (k === "kj") {
      KJ = kj(kjPar()); const p = pOf(KJ), over = KJ.v.some((q) => q.V > 50), lowV = KJ.v.some((q) => q.V < 5), dd = Math.abs(p[0].p - p[1].p);
      KJ.v.forEach((q, i) => X.row([`Кьельдаль ${i + 1}`, nf(q.mm, 4), over ? "> 50 мл" : nf(q.V, 2), over ? "—" : nf(p[i].p, 2), i ? nf(dd, 2) : "—", over ? "бюретка хэтэрсэн ✗" : lowV ? "V < 5 мл — уншилтын алдаа их" : i ? ok(dd <= 0.3) : "—"]));
      if (over) X.note("Титрлэлтийн эзэлхүүн 50 мл-ээс хэтэрлээ — жинг багасга эсвэл HCl-ийн концентрацийг ихэсгэ", true);
      X.step(blank ? 2 : 1); bur.setLevel(clamp(1 - Math.max(...KJ.v.map((q) => q.V)) / 50, 0, 1));
    } else if (k === "blank") { blankRun(); X.row(["Хоосон дээж", "0", nf(VBm, 2), "—", "—", "сахароз + урвалж"]); X.step(1); bur.setLevel(1); }
    else if (k === "sox") {
      SX = sox(sxPar()); const dd = Math.abs(SX.v[0].pc - SX.v[1].pc);
      SX.v.forEach((q, i) => X.row([`Сокслет ${i + 1}`, nf(q.mm, 4), nf(q.dm, 4), nf(q.pc, 2), i ? nf(dd, 2) : "—", i ? ok(dd <= Math.max(0.2, 0.02 * q.pc)) : SOL[SX.sol][0]]));
      X.step(3); rbf.setColor(mixHex("#f6f1d0", "#e0b43a", clamp(S().fat / 30, 0, 1)), 0.8);
    }
    CD = null; refresh(); X.sync();
  }
  function calcCD() {
    const s = S(), p = pOf(KJ), pr = mean(p.map((q) => q.p)), fa = mean(SX.v.map((q) => q.pc)), tot = 100 - (s.w + s.ash + pr + fa), av = tot - s.fb;
    const uP = Math.max(0.1, Math.abs(p[0].p - p[1].p) / Math.SQRT2), uF = Math.max(0.05, Math.abs(SX.v[0].pc - SX.v[1].pc) / Math.SQRT2), u = Math.sqrt(0.1 ** 2 + 0.03 ** 2 + uP ** 2 + uF ** 2 + 0.3 ** 2);
    CD = { tot, av, u }; return { s, p, pr, fa, tot, av, u };
  }
  function evaluate() {
    if (!KJ || !SX) { X.note("Эхлээд Кьельдаль ба Сокслетыг гүйцэтгэ", true); return; }
    const { s, p, pr, fa, tot, av, u } = calcCD();
    const pT = s.N * +s.Fj, cT = 100 - s.w - s.ash - pT - s.fat - s.fb, fOK = pk(FAC, P.fac, "6.25") === s.Fj, vOK = KJ.v.every((q) => q.V >= 5 && q.V <= 50), rOK = KJ.rec >= 0.98, fatOK = Math.abs(fa - s.fat) <= Math.max(0.3, 0.03 * s.fat);
    sc = (fOK ? 25 : 0) + (blank ? 15 : 0) + (rOK ? 20 : 0) + (fatOK ? 25 : 0) + (vOK ? 15 : 0);
    X.row(["НУ ялгавраар", "—", "—", nf(av, 1), `± ${nf(u, 1)}`, `${sc}/100`]); X.step(4);
    X.result(`<b>${s.n}:</b> уураг <b>${nf(pr, 2)} %</b> (лавлах ${nf(pT, 1)}; N = ${nf(mean(p.map((q) => q.N)), 3)} %, ${fOK ? "коэффициент зөв" : `коэффициент буруу — ${FAC[s.Fj]} хэрэглэ`}${rOK ? "" : `, задлал бүрэн биш (нөхөн гаргалт ${nf(KJ.rec * 100, 1)} %)`}${blank ? "" : ", хоосон дээжийг хасаагүй"}), ` +
      `өөх тос <b>${nf(fa, 2)} %</b> (лавлах ${nf(s.fat, 1)}; ${fatOK ? "бүрэн ялгарсан" : !SX.hyd && s.bd > 0.1 ? "холбоот өөх — Вейбулл–Штольдтын хүчлийн гидролиз хэрэгтэй" : s.w > 15 && !SX.pd ? "чийгтэй дээжинд уусгагч нэвтэрсэнгүй — элстэй хольж хатаа" : "циклийн тоог нэм"}).<br>` +
      `Нүүрс ус ялгавраар: нийт = 100 − (${nf(s.w, 1)} + ${nf(s.ash, 2)} + ${nf(pr, 1)} + ${nf(fa, 1)}) = <b>${nf(tot, 1)} %</b>, шингэх = нийт − эслэг ${nf(s.fb, 1)} = <b>${nf(av, 1)} ± ${nf(u, 1)} %</b> (лавлах ${nf(cT, 1)}). Бүх алдаа ялгаварт хуримтлагдана: u = √Σu<sub>i</sub>². <b>Оноо ${sc}/100.</b>`);
    refresh();
  }
  const I = {
    title: "Уураг (Кьельдаль), өөх тос (Сокслет) ба нүүрс усыг ялгавраар тодорхойлох",
    goal: "Дээжийг <b>Кьельдалийн</b> аргаар задлаж, NH₃-ийг борын хүчилд нэрж HCl-ээр титрлэн азот, уургийг (N × Жонсын коэффициент) тодорхойлох; <b>Сокслетоор</b> уусгагч, циклийн тоо, хүчлийн гидролизийн нөлөөг харьцуулан өөх тосыг жинлэх; чийг, үнс, эслэгийн өмнөх үр дүнтэй нийлүүлж <b>нүүрс усыг ялгавраар</b> тооцож тодорхойгүй байдлын тархалтыг үнэлэх.",
    kit: ["Задлах блок 420 °C, Кьельдалийн хоолой", "H₂SO₄ (конц.), K₂SO₄ + CuSO₄ катализаторын шахмал", "Уурын нэрэх төхөөрөмж, 40 % NaOH", "4 % H₃BO₃ + Ташигийн холимог индикатор", "0.05 / 0.1 / 0.2 М HCl стандарт уусмал, бюретка 50 мл", "Сокслетын экстрактор, целлюлозын гильз, халаах үүр", "Петролейн эфир, диэтил эфир, н-гексан; 3 М HCl (гидролиз)"],
    theory: "<p><b>Кьельдаль</b> (ISO 20483, AOAC 2001.11): органик N → (NH₄)₂SO₄ (H₂SO₄, 420 °C, Cu катализатор) → NaOH-оор NH₃ нэрж H₃BO₃-д шингээнэ → HCl-ээр титрлэнэ.<br>N, % = (V − V<sub>0</sub>)·c·14.007/(m·1000)·100; уураг = N × F. Жонсын коэффициент: ерөнхий 6.25, улаан буудай 5.70, сүү 6.38, шар буурцаг 5.71.</p>" +
      "<p><b>Сокслет</b> (AOAC 920.39, ISO 1444): өөх, % = (m<sub>колб+өөх</sub> − m<sub>колб</sub>)/m·100. Цикл бүрт үлдсэн өөхний хувь e<sup>−k</sup>-ээр буурна: ялгарсан = W·(1 − e<sup>−kn</sup>). Гурилан, жигнэсэн бүтээгдэхүүнд өөх тос цардуул, уурагтай холбогдсон тул хүчлийн гидролиз (Вейбулл–Штольдт, AOAC 922.06) хэрэгтэй. Чийгтэй дээжийг элстэй хольж хатаана.</p>" +
      "<p><b>Нүүрс ус ялгавраар:</b> нийт НУ = 100 − (ус + үнс + уураг + өөх); шингэх НУ = нийт − хоолны эслэг. u<sub>НУ</sub> = √(u<sub>ус</sub>² + u<sub>үнс</sub>² + u<sub>уураг</sub>² + u<sub>өөх</sub>² + u<sub>эслэг</sub>²).</p>",
    safety: "Төвлөрсөн H₂SO₄-ээр задлахдаа SO₂-ын утааг соруулгад холбож, хүчилд тэсвэртэй бээлий, нүдний шил, нүүрний хамгаалалт хэрэглэ. 40 % NaOH түлэгдэл үүсгэнэ. Эфир, гексан маш шатамхай, эфир хэт исэл үүсгэдэг — ил галгүй, татах шүүгээнд, хаалттай халаах үүрээр. Халуун хоолойг блокоос гаргахдаа тусгай тавиур ашигла.",
    steps: ["Дээж, коэффициент, HCl-ийн концентрацийг сонгоно", "Хоосон дээжийг (урвалж + сахароз) задалж титрлэнэ", "Давхар дээжийг задалж, нэрж, титрлэнэ", "Сокслетоор өөх тосыг ялгаж колбыг жинлэнэ", "Нүүрс усыг ялгавраар тооцож тодорхойгүй байдлыг үнэлнэ"],
    params: [
      { k: "smp", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v.n]), v: "flour" },
      { k: "fac", n: "Уургийн коэффициент F", opts: Object.entries(FAC), v: "6.25" },
      { k: "mk", n: "Кьельдалийн дээжийн жин", u: "г", min: 0.2, max: 2, step: 0.1, v: 1 },
      { k: "hcl", n: "HCl-ийн концентрац", opts: [["0.05", "0.05 М"], ["0.1", "0.1 М"], ["0.2", "0.2 М"]], v: "0.1" },
      { k: "dig", n: "Задлах хугацаа", u: "мин", min: 15, max: 120, step: 5, v: 60 },
      { k: "cat", n: "K₂SO₄ + CuSO₄ катализатор", bool: true, v: true },
      { k: "ms", n: "Сокслетын дээжийн жин", u: "г", min: 2, max: 10, step: 0.5, v: 5 },
      { k: "sol", n: "Уусгагч", opts: Object.entries(SOL).map(([k, v]) => [k, v[0]]), v: "pe" },
      { k: "cyc", n: "Циклийн тоо", min: 2, max: 40, step: 1, v: 20 },
      { k: "hyd", n: "Хүчлийн гидролиз (Вейбулл–Штольдт)", bool: true, v: false },
      { k: "pd", n: "Дээжийг элстэй хольж хатаасан", bool: true, v: true },
      { k: "gr", n: "График", opts: [["comp", "Найрлага (баган)"], ["sox", "Сокслетын ялгаралт"], ["kj", "Задлалын нөхөн гаргалт"]], v: "comp" },
    ],
    actions: [{ k: "kj", n: "Кьельдаль: задлах → нэрэх → титрлэх", pri: true, icon: "flask" }, { k: "blank", n: "Хоосон дээж (V₀)", icon: "drop" }, { k: "sox", n: "Сокслет экстракц", icon: "fire" }, { k: "diff", n: "Нүүрс ус ялгавраар, дүгнэлт", icon: "check" }, { k: "new", n: "Шинэ дээжийн хэсэг", icon: "shuffle" }],
    chart: { x: "Бүрэлдэхүүн", y: "г / 100 г", type: "line", series: [] },
    cols: ["Шинжилгээ", "Жин, г", "V, мл / Δm, г", "Үр дүн, %", "Зөрүү", "Шалгуур"],
    view: { pos: [0, 8.2, 14.2], target: [0, 1.3, -0.5] },
    reset() { seed = newSeed(); KJ = null; SX = null; CD = null; blank = false; job = null; sc = null; flm.jump(FL0); fl.setColor("#c0396b", 0.8); bur.setLevel(1); rbf.setColor("#f6f1d0", 0.7); recol(X, dgM, "#2a1a10"); exL.scale.y = 0.01; fume.set(0); drip.set(0); X.result(null); refresh(); },
    onParam(k) { if (k === "smp") { KJ = null; SX = null; CD = null; blank = false; sc = null; } if (k === "fac") CD = null; refresh(); },
    onAction(k) {
      if (job) { X.note("Өмнөх үйлдэл дуусаагүй байна", true); return; }
      if (k === "kj" || k === "blank") { X.step(0); flm.jump(FL0); fl.setColor("#c0396b", 0.8); recol(X, dgM, "#2a1a10"); job = { k, t: 0, d: k === "kj" ? 4.6 : 3.0, rec: recOf(+P.dig, !!P.cat), vf: k === "kj" ? clamp(kj(kjPar()).v[0].V / 50, 0, 1) : VB / 50 }; }
      else if (k === "sox") { job = { k, t: 0, d: 4.0 }; }
      else if (k === "diff") { evaluate(); return; }
      else if (k === "new") { seed = newSeed(); KJ = null; SX = null; CD = null; blank = false; sc = null; X.note("Шинэ дээжийн хэсэг"); }
      refresh();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); flm.step(dt);
      if (job) {
        job.t += dt; const f = job.t / job.d;
        if (job.k === "kj" || job.k === "blank") {
          fume.set(f < 0.4 ? 0.8 : 0);
          if (f < 0.4) recol(X, dgM, mixHex("#2a1a10", mixHex("#3d2a12", "#5fb8a8", job.rec), f / 0.4));
          else if (f < 0.62) { fl.setColor(mixHex("#c0396b", "#3f9b5a", (f - 0.4) / 0.22), 0.8); if (f > 0.58 && !flm.busy && fl.g.position.x < -1.5) flm.go([up(FL0, 0.3), up(FL1, 0.3), FL1], 0.3); }
          else { const q = (f - 0.62) / 0.38; bur.setLevel(1 - job.vf * q); fl.setColor(q < 0.92 ? "#3f9b5a" : "#8e6b7a", 0.8); }
        } else if (job.k === "sox") {
          const cyc = Math.min(8, Math.max(2, +P.cyc / 3)), ph = (f * cyc) % 1; exL.scale.y = Math.max(0.01, ph < 0.85 ? ph / 0.85 * 0.95 : 0.95 * (1 - (ph - 0.85) / 0.15)); drip.set(0.6);
          rbf.setColor(mixHex("#f6f1d0", "#e0b43a", clamp(S().fat / 30, 0, 1) * f), 0.8);
        }
        if (f >= 1) { const k = job.k; job = null; fume.set(0); drip.set(0); exL.scale.y = 0.01; finish(k); }
        if (g10(dt)) draw();
      } else if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() {
      const r = [["Задлалын нөхөн гаргалт", nf(recOf(+P.dig, !!P.cat) * 100, 1), "%"]];
      if (KJ) r.push(["Уураг (дундаж)", nf(mean(pOf(KJ).map((q) => q.p)), 2), "%"]); if (SX) r.push(["Өөх тос (дундаж)", nf(mean(SX.v.map((q) => q.pc)), 2), "%"]); if (CD) r.push(["Шингэх НУ", nf(CD.av, 1), "%"]);
      return r;
    },
    busy: () => !!job,
    snap: () => ({ seed, blank, kj: KJ ? [KJ.m, KJ.c, KJ.t, KJ.cat ? 1 : 0] : null, sx: SX ? [SX.ms, SX.sol, SX.n, SX.hyd ? 1 : 0, SX.pd ? 1 : 0] : null, cd: !!CD, sc }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.seed, seed); blank = !!s.blank; if (blank) blankRun();
      const a = Array.isArray(s.kj) ? s.kj : null, b = Array.isArray(s.sx) ? s.sx : null;
      KJ = a ? kj({ m: num(a[0], 0.2, 2, 1), c: [0.05, 0.1, 0.2].includes(+a[1]) ? +a[1] : 0.1, t: num(a[2], 15, 120, 60), cat: !!a[3] }) : null;
      SX = b ? sox({ ms: num(b[0], 2, 10, 5), sol: pk(SOL, b[1], "pe"), n: num(b[2], 2, 40, 20) | 0, hyd: !!b[3], pd: !!b[4] }) : null;
      sc = s.sc == null ? null : num(s.sc, 0, 100, 0); CD = null;
      if (s.cd && KJ && SX) calcCD();
      dirty = true; refresh();
    },
    dispose() {},
  };
  return I;
};

/* ======================= micro — С аминдэм (DCPIP), төмөр (фенантролин), чанахад хадгалалт ======================= */
M.micro = (X) => {
  const P = X.p, g10 = gate(8);
  // мг/100 г түүхий: vc С аминдэм, fe төмөр; lv — уусалтын мэдрэг чанар (навч > булцуу)
  const FD = {
    cab: { n: "Цагаан байцаа", vc: 36.6, fe: 0.47, lv: 0.9, c: "#cfe8a9", pig: 0 },
    pot: { n: "Төмс", vc: 19.7, fe: 0.81, lv: 0.45, c: "#e8d9a0", pig: 0 },
    pep: { n: "Улаан чинжүү", vc: 128, fe: 0.43, lv: 0.7, c: "#d6362b", pig: 1 },
    spin: { n: "Бууцай", vc: 28.1, fe: 2.71, lv: 1.2, c: "#3f7a2a", pig: 0.4 },
  };
  // kd — дулааны задрал, kl — уусалт (1/мин), fl — Fe-ийн уусах дээд хувь, y — гарц (боловсруулсан/түүхий жин), fe — ширмэн тогооноос шилжих Fe (мг/100 г·мин)
  const CK = {
    boil: { n: "Буцалгах (ус 1:5, 100 °C)", kd: 0.012, kl: 0.055, fl: 0.18, y: 1.03, fe: 0, wl: 0.75 },
    steam: { n: "Уураар жигнэх (100 °C)", kd: 0.012, kl: 0.008, fl: 0.03, y: 0.98, fe: 0, wl: 0.15 },
    micro: { n: "Бичил долгион (бага устай)", kd: 0.009, kl: 0.006, fl: 0.02, y: 0.94, fe: 0, wl: 0.1 },
    iron: { n: "Ширмэн тогоонд жигнэж чанах", kd: 0.02, kl: 0.01, fl: 0.04, y: 0.9, fe: 0.06, wl: 0.3 },
  };
  const FS = () => FD[pk(FD, P.food, "cab")], CS = (k) => CK[pk(CK, k ?? P.ck, "boil")];
  const trVc = (f, c, t) => Math.exp(-(c.kd + c.kl * f.lv) * t), trFe = (f, c, t) => 1 - c.fl * f.lv * (1 - Math.exp(-t / 8)) + c.fe * t / f.fe;
  const TNOM = 0.152, STDS = [0, 0.5, 1, 2, 3, 4], EPSF = 0.199, VB = 0.05;

  /* ---- 3D ---- */
  const hp = X.hotplate(); X.add(hp.g, -5.3, 0, -0.6); X.tag(hp.g, "Халаагч (100 °C)");
  const potM = own(X, "#cfd6de", { m: 0.7, r: 0.35, side: true }), pot = X.cyl(0.85, 0.75, 0.9, potM, { open: true }); X.add(pot, -5.3, 0.68, -0.6); X.tag(pot, "Тогоо (зэвэрдэггүй ган / ширэм)");
  X.add(X.cyl(0.75, 0.75, 0.03, potM), -5.3, 0.68, -0.6);
  const watM = own(X, "#9fd3ff", { op: 0.55 }), wat = X.cyl(0.8, 0.8, 0.02, watM); X.add(wat, -5.3, 1.2, -0.6);
  const vegM = own(X, "#cfe8a9", { r: 0.6 }), NV = 16, veg = new T.InstancedMesh(new T.BoxGeometry(0.2, 0.12, 0.2), vegM, NV); veg.instanceMatrix.setUsage(T.DynamicDrawUsage); X.g.add(veg); X.tag(veg, "Хүнсний зүсмэл (1.5 см шоо)");
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(1, 1, 1);
  const steam = X.bubbles({ x: -5.3, z: -0.6, r: 0.6, y0: 1.3, y1: 2.6, color: "#f8fafc", size: 0.06, n: isLow() ? 14 : 30, speed: 0.7 });
  const jar = X.vessel("beaker", { r: 0.36, h: 1.0, color: "#f1f5d0", level: 0.5, op: 0.7 }); X.add(jar.g, -3.4, 0, -1.4); X.tag(jar.g, "Гомогенизатор: дээж + 3 % HPO₃ – 8 % цууны хүчил → 100 мл");
  [["DCPIP 0.25 мг/мл", "#1e3a8a", -3.6], ["Аскорбины хүчил 1 мг/мл", "#f8fafc", -3.0], ["HPO₃ – HOAc", "#e5e7eb", -2.4]].forEach(([l, c, x]) => { const b = X.bottle({ label: l, color: c, h: 1.0, r: 0.26 }); X.add(b, x, 0, 0.6); X.tag(b, l); });
  const bur = X.vessel("burette", { r: 0.075, h: 3.4, color: "#2f4fb8", op: 0.85, level: 1, marks: 50, every: 10, markLabels: (i) => 50 - i }); X.add(bur.g, -1.2, 1.3, 0.8); X.tag(bur.g, "Бюретка 50 мл — DCPIP (2,6-дихлориндофенол)");
  const st0 = X.stand(5.0); X.add(st0.g, -0.6, 0, 1.3); st0.clamp(4.1, 0.71, -0.885);
  const fl = X.vessel("flask", { r: 0.4, h: 0.95, color: "#f3f4e8", level: 0.3, op: 0.7 }); X.add(fl.g, -1.2, 0, 0.8); X.tag(fl.g, "Колб: 10 мл ханд — цэг: 5 с хадгалагдах ягаан өнгө");
  const sp = X.device({ w: 2.4, h: 1.0, d: 1.8, label: "Спектрофотометр 510 нм", labelY: 0.25, screen: { w: 1.2, h: 0.42, x: 0.4, y: 0.7, px: 300 } }); X.add(sp.g, 1.6, 0, -1.2); X.tag(sp.g, "Спектрофотометр, 1 см кювет");
  const cuvM = own(X, "#fff7ed", { op: 0.8 }), cuv = X.box(0.14, 0.4, 0.14, cuvM); X.add(cuv, 1.0, 1.0, -1.2);
  const rk = X.rack(8, { gap: 0.42 }); X.add(rk.g, 1.6, 0, 0.9); X.tag(rk.g, "Стандарт 0–4 мг/л Fe ба дээжүүд");
  const tubes = rk.slots.map(([x, y, z], i) => { const v = X.vessel("tube", { r: 0.08, h: 0.95, color: "#fdf6ec", level: 0.6, op: 0.8 }); v.g.position.set(x, y, z); rk.g.add(v.g); return v; });
  const pn = panel(X, 3.2, 2.0, 5.6, 1.05, -2.0, { px: 960 });

  /* ---- төлөв ---- */
  let seed = 1, cooked = null, STD = null, TI = null, CAL = null, FE = null, TR = null, job = null, dirty = true;
  const tTrue = () => TNOM * (0.86 + 0.12 * rng(seed ^ 0x777)());
  const cookedVal = (c) => { const f = FS(), k = CS(c.ck); return { vc: f.vc * trVc(f, k, c.t) / k.y, fe: f.fe * trFe(f, k, c.t) / k.y, y: k.y }; };
  function calcStd() { const r = rng(seed ^ 0x5d), Tt = tTrue(), v = [0, 1, 2].map(() => 2.0 / Tt + VB + 0.02 * r.g()); STD = { v, T: 2.0 / (mean(v) - VB) }; }
  function calcTi() {
    const f = FS(), r = rng(seed ^ 0x71 ^ (cooked ? Math.round(cooked.t) * 13 + Object.keys(CK).indexOf(cooked.ck) * 101 : 0)), Tt = tTrue(), T = STD ? STD.T : TNOM, m = +P.mvc;
    const one = (C) => [0, 1].map(() => { const mm = m * (0.98 + 0.04 * r()), V = C * mm / 100 * 0.1 / Tt + VB + f.pig * 0.2 + (0.03 + f.pig * 0.08) * r.g(); return { mm, V, C: (V - VB) * T * 10 * 100 / mm }; });
    TI = { raw: one(f.vc), ck: cooked ? one(cookedVal(cooked).vc) : null, T };
  }
  function calcCal() {
    const r = rng(seed ^ 0xca1), b0 = 0.004 + 0.002 * r.g(), pts = STDS.map((c) => [c, EPSF * c * (1 + 0.01 * r.g()) + b0 + 0.003 * r.g()]);
    const lf = X.linfit(pts), n = pts.length, syx = Math.sqrt(pts.reduce((s, [x, y]) => s + (y - (lf.a * x + lf.b)) ** 2, 0) / (n - 2));
    CAL = { pts, a: lf.a, b: lf.b, r2: lf.r2, syx, lod: 3.3 * syx / lf.a, loq: 10 * syx / lf.a, b0 };
  }
  function calcFe() {
    const f = FS(), r = rng(seed ^ 0xfe ^ (cooked ? Math.round(cooked.t) * 17 + Object.keys(CK).indexOf(cooked.ck) * 7 : 0)), m = +P.mfe;
    const one = (C) => [0, 1].map(() => { const mm = m * (0.98 + 0.04 * r()), cf = C * mm * 0.08, A = EPSF * cf + CAL.b0 + 0.003 * r.g(), c = (A - CAL.b) / CAL.a; return { mm, A, c, C: c * 12.5 / mm, low: c < CAL.loq, hi: c > 4.2 }; });
    FE = { raw: one(f.fe), ck: cooked ? one(cookedVal(cooked).fe) : null };
  }
  function draw() {
    const f = FS(), k = cooked ? CS(cooked.ck) : null, mv = (a) => a ? nf(mean(a.map((q) => q.C)), 2) : "—";
    const rows = [["Хүнс", f.n], ["Боловсруулалт", cooked ? `${k.n}, ${cooked.t} мин` : "хийгээгүй"], ["DCPIP-ийн титр T, мг/мл", STD ? nf(STD.T, 4) : `стандартчлаагүй (${TNOM})`, STD ? null : "#fbbf24"],
      ["С аминдэм түүхий / боловс., мг/100 г", TI ? `${mv(TI.raw)} / ${mv(TI.ck)}` : "—"], ["Fe муруй: налуу, r²", CAL ? `${nf(CAL.a, 4)} · ${nf(CAL.r2, 4)}` : "—"], ["LOD / LOQ, мг/л", CAL ? `${nf(CAL.lod, 3)} / ${nf(CAL.loq, 3)}` : "—"],
      ["Fe түүхий / боловс., мг/100 г", FE ? `${mv(FE.raw)} / ${mv(FE.ck)}` : "—"], ["Үнэн хадгалалт TR: С / Fe", TR ? `${nf(TR.vc, 0)} % / ${nf(TR.fe, 0)} %` : "—"]];
    sheet(pn.scr, "АМИНДЭМ, ЭРДЭС — " + f.n, rows, job ? "Явагдаж байна…" : TR ? `Оноо ${TR.sc}/100` : "Чанах → титр → титрлэх → муруй → Fe → TR", job ? "#38bdf8" : TR ? (TR.sc >= 75 ? "#4ade80" : "#fbbf24") : "#94a3b8");
    sp.scr.set(FE ? ["A = " + nf(FE.raw[0].A, 3), "510 нм"] : CAL ? ["муруй ✓", "510 нм"] : ["510 нм", "бэлэн"]);
    recol(X, potM, pk(CK, P.ck, "boil") === "iron" ? "#2b2b2e" : "#cfd6de");
    tubes.forEach((v, i) => v.setColor(i < 6 ? (CAL ? mixHex("#fdf6ec", "#e0531f", STDS[i] / 4) : "#fdf6ec") : FE ? mixHex("#fdf6ec", "#e0531f", clamp((i === 6 ? FE.raw : FE.ck || FE.raw)[0].c / 4, 0, 1)) : "#fdf6ec", 0.85));
  }
  function setChart() {
    X.plotClear(); const f = FS();
    if (P.gr === "cal") {
      X.chartCfg({ x: "Fe, мг/л", y: "Шингээлт A (510 нм)", type: "both", xr: [0, 4.2], series: [{ n: "Стандарт", c: "#e0531f" }, { n: "Шулуун", c: "#64748b" }, { n: "Дээж", c: "#2563eb" }] });
      if (CAL) { X.plotSet(0, CAL.pts); X.plotSet(1, [[0, CAL.b], [4.2, CAL.a * 4.2 + CAL.b]]); if (FE) X.plotSet(2, [...FE.raw, ...(FE.ck || [])].map((q) => [q.c, q.A])); }
    } else if (P.gr === "ret") {
      X.chartCfg({ x: "Чанах хугацаа, мин", y: "С аминдэмийн үнэн хадгалалт, %", type: "line", xr: [0, 30], yr: [0, 100], series: Object.values(CK).map((k, i) => ({ n: k.n.split(" (")[0], c: ["#2563eb", "#16a34a", "#a855f7", "#111827"][i] })).concat([{ n: "Хэмжсэн", c: "#e11d48" }]) });
      Object.values(CK).forEach((k, i) => { const A = []; for (let t = 0; t <= 30; t += 2) A.push([t, trVc(f, k, t) * 100]); X.plotSet(i, A); });
      if (TR) X.plotSet(4, [[TR.t, TR.vc]]);
    } else {
      X.chartCfg({ x: "Шим бодис", y: "мг / 100 г (бодит жингээр)", type: "line", series: [] });
      const mv = (a) => a ? mean(a.map((q) => q.C)) : 0;
      X.bars([["С түүхий", mv(TI?.raw), "#f59e0b"], ["С боловс.", mv(TI?.ck), "#fbbf24"], ["Fe×10 түүхий", mv(FE?.raw) * 10, "#b91c1c"], ["Fe×10 боловс.", mv(FE?.ck) * 10, "#ef4444"]]);
    }
  }
  const refresh = () => { draw(); setChart(); };
  function retention() {
    if (!cooked || !TI?.ck || !FE?.ck) { X.note("Боловсруулсан дээжийн С аминдэм ба Fe-ийг хэмжсэн байх ёстой", true); return; }
    const f = FS(), k = CS(cooked.ck), m = (a) => mean(a.map((q) => q.C)), vr = m(TI.raw), vc = m(TI.ck), fr = m(FE.raw), fc = m(FE.ck);
    const tv = vc * k.y / vr * 100, tf = fc * k.y / fr * 100, av = vc / vr * 100, af = fc / fr * 100, tT = trVc(f, k, cooked.t) * 100;
    const okT = !!STD, okV = Math.abs(tv - tT) <= 8, okL = CAL && CAL.r2 >= 0.995 && ![...FE.raw, ...FE.ck].some((q) => q.low || q.hi), okD = Math.abs(TI.raw[0].C - TI.raw[1].C) <= 0.05 * vr + 0.5;
    const sc = (okT ? 30 : 0) + (okV ? 30 : 0) + (okL ? 20 : 0) + (okD ? 20 : 0);
    TR = { vc: tv, fe: tf, t: cooked.t, sc };
    X.row(["TR (Murphy)", `С ${nf(tv, 0)} %`, `Fe ${nf(tf, 0)} %`, `AR С ${nf(av, 0)} %`, `AR Fe ${nf(af, 0)} %`, `${sc}/100`]); X.step(5);
    X.result(`<b>${f.n}, ${k.n}, ${cooked.t} мин:</b> С аминдэм ${nf(vr, 1)} → ${nf(vc, 1)} мг/100 г, <b>TR = ${nf(tv, 0)} %</b> (загвар ${nf(tT, 0)} %); Fe ${nf(fr, 2)} → ${nf(fc, 2)} мг/100 г, <b>TR = ${nf(tf, 0)} %</b>. ` +
      `Гарц ${nf(k.y * 100, 0)} % тул илэрхий хадгалалт (AR = N<sub>б</sub>/N<sub>т</sub>) С-д ${nf(av, 0)} %, Fe-д ${nf(af, 0)} % — ${k.y > 1 ? "ус шингээснээр шингэрч AR бага" : "ус алдсанаар өтгөрч AR их"} гарна; иймээс TR-ийг жингийн өөрчлөлтөөр залруулна. ` +
      `${k.fe ? "Ширмэн тогооноос Fe шилжиж TR 100 %-иас давав. " : ""}${okT ? "" : "DCPIP-ийн титрийг стандартчлаагүй — шошгоны утгаар тооцсон тул С аминдэм хазайсан. "}${f.pig >= 1 ? "Өнгөт ханд цэгийг далдлана — потенциометрийн цэг эсвэл HPLC (EN 14130) хэрэглэ. " : ""}${okL ? "" : "Стандарт муруй (r² ≥ 0.995) эсвэл хэмжих хүрээ (LOQ … 4 мг/л) хангаагүй — дээжийн жинг өөрчил. "}<b>Оноо ${sc}/100.</b>`);
    refresh();
  }
  function finish(k) {
    if (k === "cook") { cooked = { ck: pk(CK, P.ck, "boil"), t: +P.tc }; TI = TI ? (calcTi(), TI) : null; FE = FE && CAL ? (calcFe(), FE) : FE; TR = null; X.step(0); X.note(`Боловсруулав: ${CS(cooked.ck).n}, ${cooked.t} мин, гарц ${nf(CS(cooked.ck).y * 100, 0)} %`); }
    else if (k === "std") { calcStd(); STD.v.forEach((v, i) => X.row([`DCPIP стандарт ${i + 1}`, "2.00 мг АХ", nf(v, 2) + " мл", nf(2 / (v - VB), 4), "—", i === 2 ? `T = ${nf(STD.T, 4)} мг/мл` : "—"])); X.step(1); bur.setLevel(1); }
    else if (k === "titr") { calcTi(); const put = (a, nm) => a && a.forEach((q, i) => X.row([`С ${nm} ${i + 1}`, nf(q.mm, 2) + " г", nf(q.V, 2) + " мл", nf(q.C, 1), "мг/100 г", i ? ok(Math.abs(a[0].C - a[1].C) <= 0.05 * mean(a.map((z) => z.C)) + 0.5) : "—"])); put(TI.raw, "түүхий"); put(TI.ck, "боловс."); X.step(2); bur.setLevel(clamp(1 - TI.raw[0].V / 50, 0.05, 1)); }
    else if (k === "cal") { calcCal(); CAL.pts.forEach(([c, A]) => X.row([`Fe стандарт ${nf(c, 1)} мг/л`, "—", nf(A, 4), "—", "A", "—"])); X.row(["Шулуун", `a = ${nf(CAL.a, 4)}`, `b = ${nf(CAL.b, 4)}`, `r² = ${nf(CAL.r2, 4)}`, `LOD ${nf(CAL.lod, 3)}`, ok(CAL.r2 >= 0.995)]); X.step(3); }
    else if (k === "fe") { calcFe(); const put = (a, nm) => a && a.forEach((q, i) => X.row([`Fe ${nm} ${i + 1}`, nf(q.mm, 2) + " г", nf(q.A, 4), nf(q.C, 2), "мг/100 г", q.low ? "< LOQ ✗" : q.hi ? "муруйгаас дээш — шингэлэх ✗" : "✓"])); put(FE.raw, "түүхий"); put(FE.ck, "боловс."); X.step(4); }
    refresh(); X.sync();
  }
  const I = {
    title: "С аминдэм (DCPIP титрлэлт), төмөр (спектрофотометр) ба чанаж боловсруулахад алдагдал",
    goal: "DCPIP-ийн титрийг стандарт аскорбины хүчлээр тогтоож, түүхий ба чанасан хүнсний <b>С аминдэмийг</b> титрлэх (AOAC 967.21); 1,10-фенантролины <b>стандарт муруй</b> (0–4 мг/л, 510 нм) барьж LOD/LOQ-г үнэлэн <b>төмрийг</b> тодорхойлох; чанах арга, хугацааны нөлөөг <b>үнэн хадгалалт (TR)</b> ба илэрхий хадгалалтаар (AR) харьцуулах.",
    kit: ["Бюретка 50 мл, 2,6-дихлориндофенол (DCPIP) 0.25 мг/мл", "L-аскорбины хүчил 1.00 мг/мл стандарт", "3 % HPO₃ – 8 % цууны хүчлийн уусгагч, гомогенизатор", "Спектрофотометр 510 нм, 1 см кювет", "Fe стандарт 0–4 мг/л, гидроксиламин, 1,10-фенантролин, ацетатын буфер", "Муфель (550 °C хуурай үнсжүүлэлт), 6 М HCl", "Халаагч, зэвэрдэггүй ба ширмэн тогоо"],
    theory: "<p><b>DCPIP титрлэлт</b> (AOAC 967.21): аскорбины хүчил цэнхэр DCPIP-ийг өнгөгүй болгон ангижруулна; илүүдэл будаг хүчиллэг орчинд 5 с хадгалагдах ягаан өнгө өгнө. Титр T = m<sub>АХ</sub>/(V<sub>ст</sub> − V<sub>0</sub>), мг/мл.<br>C, мг/100 г = (V − V<sub>0</sub>)·T·(V<sub>нийт</sub>/V<sub>аликвот</sub>)·100/m. Будаг өдөр бүр задрах тул T-г өдөр бүр тогтооно.</p>" +
      "<p><b>Төмөр</b> (AOAC 944.02 зарчим): үнсийг HCl-д уусгаж, Fe³⁺-ийг гидроксиламинаар Fe²⁺ болгоод 1,10-фенантролинтой улбар шар цогцолбор (ε ≈ 11 100 л/(моль·см), 510 нм). A = a·c + b (Бер–Ламберт), LOD = 3.3·s<sub>y/x</sub>/a, LOQ = 10·s<sub>y/x</sub>/a.</p>" +
      "<p><b>Хадгалалт</b> (Murphy и др., 1975): TR, % = (N<sub>б</sub>·W<sub>б</sub>)/(N<sub>т</sub>·W<sub>т</sub>)·100; AR = N<sub>б</sub>/N<sub>т</sub>·100. С аминдэм: TR = e<sup>−(k<sub>д</sub> + k<sub>у</sub>)t</sup> — дулааны исэлдэлт ба усанд уусалт; их устай буцалгахад хамгийн их алдагдана.</p>",
    safety: "HPO₃ ба HCl идэмхий — бээлий, нүдний шил зүү. 1,10-фенантролин хортой — арьсанд хүргэхгүй, хаягдлыг тусгай саванд цуглуул. Буцалж буй тогоо, муфелийн халуун тигелийг хавчаараар барь. Спектрофотометрийн кюветийг гадна талаас нь арчиж, хурууны хээгүй байлга.",
    steps: ["Хүнсийг сонгосон аргаар боловсруулна", "DCPIP-ийн титрийг стандарт аскорбины хүчлээр тогтооно", "Түүхий ба боловсруулсан дээжийн С аминдэмийг титрлэнэ", "Fe-ийн стандарт муруй барьж LOD/LOQ-г тооцно", "Үнсжүүлсэн дээжийн Fe-ийг хэмжинэ", "Үнэн ба илэрхий хадгалалтыг тооцож дүгнэнэ"],
    params: [
      { k: "food", n: "Хүнс", opts: Object.entries(FD).map(([k, v]) => [k, v.n]), v: "cab" },
      { k: "ck", n: "Боловсруулах арга", opts: Object.entries(CK).map(([k, v]) => [k, v.n]), v: "boil" },
      { k: "tc", n: "Чанах хугацаа", u: "мин", min: 2, max: 30, step: 1, v: 10 },
      { k: "mvc", n: "С аминдэмийн дээжийн жин", u: "г", min: 10, max: 50, step: 5, v: 20 },
      { k: "mfe", n: "Fe-ийн дээжийн жин (үнсжүүлэх)", u: "г", min: 5, max: 25, step: 1, v: 10 },
      { k: "gr", n: "График", opts: [["bar", "Түүхий / боловсруулсан"], ["cal", "Fe-ийн стандарт муруй"], ["ret", "С аминдэмийн хадгалалт"]], v: "bar" },
    ],
    actions: [{ k: "cook", n: "Боловсруулах", pri: true, icon: "fire" }, { k: "std", n: "DCPIP-ийн титр тогтоох", icon: "drop" }, { k: "titr", n: "С аминдэм титрлэх", icon: "drop" }, { k: "cal", n: "Fe стандарт муруй", icon: "rec" }, { k: "fe", n: "Fe-ийн дээж хэмжих", icon: "eye" }, { k: "tr", n: "Хадгалалт (TR) тооцох", icon: "check" }],
    chart: { x: "Шим бодис", y: "мг / 100 г", type: "line", series: [] },
    cols: ["Хэмжилт", "Жин / дээж", "V, мл / A", "Үр дүн", "Нэгж", "Шалгуур"],
    view: { pos: [0, 8.0, 13.6], target: [0, 1.2, -0.4] },
    reset() { seed = newSeed(); cooked = null; STD = null; TI = null; CAL = null; FE = null; TR = null; job = null; hp.set(0); steam.set(0); bur.setLevel(1); fl.setColor("#f3f4e8", 0.7); recol(X, vegM, FS().c); veg.visible = false; X.result(null); refresh(); },
    onParam(k) {
      if (k === "food") { cooked = null; TI = null; FE = null; TR = null; recol(X, vegM, FS().c); }
      if (k === "mvc") { TI = null; TR = null; } if (k === "mfe") { FE = null; TR = null; }
      refresh();
    },
    onAction(k) {
      if (job) { X.note("Өмнөх үйлдэл дуусаагүй байна", true); return; }
      if (k === "titr" && !TI && !STD) X.note("Анхаар: титрийг тогтоогоогүй — шошгоны утгаар тооцно", true);
      if (k === "fe" && !CAL) { X.note("Эхлээд стандарт муруй барь", true); return; }
      if (k === "tr") { retention(); return; }
      if (k === "cook") { veg.visible = true; recol(X, vegM, FS().c); }
      if (k === "std" || k === "titr") { bur.setLevel(1); fl.setColor("#f3f4e8", 0.7); }
      job = { k, t: 0, d: k === "cook" ? 3.2 : k === "titr" || k === "std" ? 3.0 : 2.0 };
      refresh();
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05);
      if (veg.visible) { const c = pk(CK, P.ck, "boil"), lv = c === "steam" ? 1.32 : 1.16;
        for (let i = 0; i < NV; i++) { const a = i * 2.4, rr0 = 0.18 + (i % 4) * 0.13; _p.set(-5.3 + Math.cos(a) * rr0, lv + (job?.k === "cook" ? 0.04 * Math.sin(t * 6 + i) : 0), -0.6 + Math.sin(a) * rr0); _e.set(i * 0.7, i * 1.3, 0); _q.setFromEuler(_e); _m.compose(_p, _q, _s); veg.setMatrixAt(i, _m); }
        veg.instanceMatrix.needsUpdate = true; }
      if (job) {
        job.t += dt; const f = job.t / job.d;
        if (job.k === "cook") { const c = CS(); hp.set(f < 0.95 ? 1 : 0); steam.set(f < 0.95 ? 0.4 + c.wl * 0.6 : 0); wat.scale.y = 1; wat.position.y = 0.7 + 0.5 * c.wl; recol(X, vegM, mixHex(FS().c, "#9a8f5a", f * (1 - trVc(FS(), c, +P.tc)) * 0.6)); }
        else if (job.k === "std" || job.k === "titr") { bur.setLevel(1 - 0.25 * f); fl.setColor(f < 0.9 ? (Math.sin(job.t * 9) > 0.6 ? "#f2c6d6" : "#f3f4e8") : "#f0a7c4", 0.75); }
        else if (job.k === "fe" || job.k === "cal") { recol(X, cuvM, mixHex("#fff7ed", "#e0531f", f * 0.6)); }
        if (f >= 1) { const k = job.k; job = null; hp.set(0); steam.set(0); finish(k); }
        if (g10(dt)) draw();
      } else if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() {
      const f = FS(), c = CS(), r = [["Загвар TR (С)", nf(trVc(f, c, +P.tc) * 100, 0), "%"], ["Загвар TR (Fe)", nf(trFe(f, c, +P.tc) * 100, 0), "%"]];
      if (STD) r.push(["DCPIP-ийн титр", nf(STD.T, 4), "мг/мл"]); if (CAL) r.push(["Fe-ийн муруйн r²", nf(CAL.r2, 4)]); return r;
    },
    busy: () => !!job,
    snap: () => ({ seed, ck: cooked ? [cooked.ck, cooked.t] : null, std: !!STD, ti: !!TI, cal: !!CAL, fe: !!FE, tr: TR ? TR.sc : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.seed, seed);
      cooked = Array.isArray(s.ck) ? { ck: pk(CK, s.ck[0], "boil"), t: num(s.ck[1], 2, 30, 10) | 0 } : null; veg.visible = !!cooked;
      if (s.std) calcStd(); else STD = null; if (s.ti) calcTi(); else TI = null; if (s.cal) calcCal(); else CAL = null; if (s.fe && CAL) calcFe(); else FE = null;
      if (s.tr == null) TR = null; dirty = true; refresh();
    },
    dispose() { veg.geometry.dispose(); },
  };
  return I;
};

/* ======================= formula — жорын шугаман систем, баяжуулалт, холилтын жигд байдал ======================= */
M.formula = (X) => {
  const P = X.p, g10 = gate(8);
  // орц 100 г-д: p уураг, f өөх, c шингэх НУ (г), ca мг, fb эслэг г, fe мг, va мкг RAE, pr ₮/кг (сургалтын утга); k4 — 4-р тэгшитгэлийн шим бодис
  const PROD = {
    csb: { n: "Нэмэгдэл хоолны холимог (эрдэнэ шиш–шар буурцаг–сүү)", k4: "ca", n4: "Кальци", u4: "мг", emin: 380, ing: [
      { n: "Эрдэнэ шишийн гурил", p: 8.1, f: 3.6, c: 73.0, ca: 7, fb: 7.3, fe: 2.4, va: 11, pr: 2200, col: "#f2c94c" },
      { n: "Шар буурцгийн гурил", p: 36.0, f: 20.0, c: 23.0, ca: 206, fb: 9.6, fe: 6.4, va: 2, pr: 4800, col: "#e8d49a" },
      { n: "Тосгүй хуурай сүү", p: 35.0, f: 1.0, c: 52.0, ca: 1257, fb: 0, fe: 0.3, va: 6, pr: 14000, col: "#fbf7ea" },
      { n: "Наранцэцгийн тос", p: 0, f: 100, c: 0, ca: 0, fb: 0, fe: 0, va: 0, pr: 6500, col: "#f5c542" }] },
    flour: { n: "Уураг, эслэгээр баяжуулсан гурил", k4: "fb", n4: "Хоолны эслэг", u4: "г", emin: 350, ing: [
      { n: "Улаан буудайн гурил", p: 10.8, f: 1.3, c: 72.0, ca: 15, fb: 2.7, fe: 1.2, va: 0, pr: 1600, col: "#f3ecdc" },
      { n: "Ийлдэсний уураг WPC 80", p: 80, f: 6, c: 6, ca: 500, fb: 0, fe: 0.5, va: 30, pr: 38000, col: "#fff7e0" },
      { n: "Овъёосны хивэг", p: 17.3, f: 7.0, c: 50.8, ca: 58, fb: 15.4, fe: 5.4, va: 0, pr: 3500, col: "#d8c08a" },
      { n: "Рапсын тос", p: 0, f: 100, c: 0, ca: 0, fb: 0, fe: 0, va: 0, pr: 7000, col: "#f2b632" }] },
  };
  // [нэр, Fe-ийн хувь, харьцангуй биоидэвх RBV (FeSO₄ = 1), нягтын ялгаралт (CV-д нэмэгдэх %), ₮/кг]
  const FEC = { fum: ["Феррос фумарат (32.6 % Fe)", 0.326, 1.0, 0, 25000], edta: ["NaFeEDTA (13 % Fe), фитат ихтэй орчинд", 0.13, 2.0, 0, 90000], elec: ["Электролит төмөр (97 % Fe)", 0.97, 0.5, 2.5, 18000] };
  const RP = 75000, RPP = 160000, PRX = 250; // ретинил пальмитат 250 CWS ≈ 75 000 мкг RAE/г; ₮/кг; премиксийн тун г/100 кг
  const PR = () => PROD[pk(PROD, P.prod, "csb")], FC = () => FEC[pk(FEC, P.fec, "fum")];
  const en = (q) => 4 * q.p + 9 * q.f + 4 * q.c;
  const t4 = () => PR().k4 === "ca" ? +P.ca : +P.fbt;
  function solve() {
    const pr = PR(), I4 = pr.ing, A = [[1, 1, 1, 1], I4.map((q) => q.p), I4.map((q) => q.f), I4.map((q) => q[pr.k4])], b = [100, 100 * +P.pt, 100 * +P.ft, 100 * t4()];
    const x = gsolve(A, b); if (!x) return { A, b, x: null };
    const mixv = (k) => x.reduce((s, v, i) => s + v * I4[i][k], 0) / 100, fc = FC();
    const feI = mixv("fe"), vaI = mixv("va"), addFe = Math.max(0, (+P.fe - feI) / fc[2]), comp = addFe / fc[1], loss = +P.loss / 100, vaD = Math.max(0, +P.va - vaI) / (1 - loss), vaG = vaD * 1000 / RP;
    const cost = x.reduce((s, v, i) => s + v * I4[i].pr, 0) / 100 + (comp / 1000 * fc[4] + vaG / 1000 * RPP) / 100;
    return { A, b, x, neg: x.some((v) => v < -1e-6), E: x.reduce((s, v, i) => s + v * en(I4[i]), 0) / 100, feI, vaI, addFe, comp, vaD, vaG, cost, over: loss / (1 - loss) * 100 };
  }
  const cvAt = (t) => 35 * Math.exp(-t / 2.2) + 3.5 + FC()[3];

  /* ---- 3D ---- */
  const HX = [-6.0, -4.6, -3.2, -1.8], shell = own(X, "#cbd5e1", { op: 0.32, m: 0.3, r: 0.3 }), steel = "#9aa5b1";
  const fills = HX.map((x, i) => {
    X.add(X.cyl(0.55, 0.55, 1.3, shell, { open: true }), x, 1.5, -1.7).renderOrder = 2; X.add(X.cyl(0.55, 0.12, 0.5, steel, { m: 0.6, r: 0.35 }), x, 1.0, -1.7); X.add(X.cyl(0.06, 0.06, 1.0, steel, { m: 0.6 }), x, 0, -1.7);
    const fm = own(X, "#ffffff", { r: 0.9 }), f = X.cyl(0.5, 0.5, 1, fm); X.add(f, x, 1.5, -1.7); f.scale.y = 0.01;
    X.g.add(X.tube([[x, 1.0, -1.7], [x, 0.95, -0.9], [lerp(-5.2, -2.6, i / 3), 1.95, 0.7]], 0.05, steel, { m: 0.6 }));
    const lb = X.text(`${i + 1}`, { w: 0.34, size: 72, color: "#0f172a", bg: "#f8fafc" }); X.add(lb, x, 2.4, -1.14); X.tag(f, `Орц ${i + 1}`);
    return { f, fm };
  });
  const tg = new T.CylinderGeometry(0.75, 0.75, 3.6, 28, 1, true, Math.PI, Math.PI), trough = new T.Mesh(tg, own(X, "#cbd5e1", { m: 0.7, r: 0.3, side: true }));
  trough.rotation.z = Math.PI / 2; X.add(trough, -3.9, 1.35, 0.7); X.tag(trough, "Туузан холигч (ribbon blender) 200 л");
  [-5.5, -2.3].forEach((x) => X.add(X.box(0.2, 0.62, 1.2, "#64748b", { m: 0.5 }), x, 0, 0.7));
  X.add(X.rbox(0.6, 0.5, 0.6, 0.05, "#1e40af"), -1.75, 1.1, 0.7);
  const rib = new T.Group(); rib.position.set(-3.9, 1.35, 0.7); X.g.add(rib);
  const hp = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * 4 * Math.PI; hp.push([-1.65 + 3.3 * i / 64, 0.55 * Math.cos(a), 0.55 * Math.sin(a)]); }
  rib.add(X.tube(hp, 0.035, "#e5e7eb", { m: 0.8, r: 0.25, seg: 160 })); const shaft = X.cyl(0.05, 0.05, 3.7, "#94a3b8", { m: 0.8 }); shaft.rotation.z = Math.PI / 2; shaft.position.x = 1.85; rib.add(shaft);
  const mixM = own(X, "#efe3c0", { r: 0.95 }), mixS = X.box(3.4, 0.04, 1.2, mixM); X.add(mixS, -3.9, 0.9, 0.7); mixS.visible = false;
  const pmx = X.cyl(0.3, 0.1, 0.5, "#b91c1c", { r: 0.6 }); X.add(pmx, -1.0, 1.9, 1.3); X.tag(pmx, "Премикс тунлагч (Fe + А аминдэм, 250 г/100 кг)"); X.add(X.cyl(0.04, 0.04, 1.9, steel), -1.0, 0, 1.3);
  const bagM = [], bags = []; for (let i = 0; i < 10; i++) { const m = own(X, "#e2e8f0", { r: 0.8 }); bagM.push(m); const b = X.rbox(0.32, 0.42, 0.14, 0.04, m); X.add(b, 0.3 + i * 0.42, 0, 1.6); X.tag(b, `Дээж ${i + 1} (холигчийн өөр цэгээс)`); bags.push(b); }
  const pn = panel(X, 3.8, 2.2, 3.0, 1.05, -1.8, { px: 1000, tag: "Тэгшитгэлийн систем ба шийд" });

  /* ---- төлөв ---- */
  let seed = 1, SOL = null, mixT = null, HOM = null, LAB = null, job = null, dirty = true;
  function homog() {
    const r = rng(seed ^ 0x40 ^ Math.round(mixT * 10)), s = SOL, cv = cvAt(mixT) / 100, tot = s.feI + s.addFe;
    const v = Array.from({ length: 10 }, () => s.feI * (1 + 0.02 * r.g()) + s.addFe * (1 + cv * r.g()));
    const m = mean(v), c = sdev(v) / m * 100; HOM = { v, m, cv: c, ok: c <= 10, tot };
  }
  function lab() {
    const r = rng(seed ^ 0x1ab), pr = PR(), dv = pr.ing.map(() => ({ p: 1 + 0.04 * r.g(), f: 1 + 0.05 * r.g(), k: 1 + 0.05 * r.g() })), x = SOL.x;
    const g = (k, j) => x.reduce((s, v, i) => s + v * pr.ing[i][k] * dv[i][j], 0) / 100 * (1 + 0.015 * r.g());
    const p = g("p", "p"), f = g("f", "f"), k4 = g(pr.k4, "k"), E = 4 * p + 9 * f + 4 * x.reduce((s, v, i) => s + v * pr.ing[i].c, 0) / 100;
    const fe = (SOL.feI + SOL.addFe * (HOM ? HOM.m / HOM.tot : 1)) * (1 + 0.03 * r.g()), va0 = SOL.vaI + SOL.vaD * (1 - +P.loss / 100 * 0.4), vaE = SOL.vaI + SOL.vaD * (1 - +P.loss / 100);
    LAB = { p, f, k4, E, fe, va0, vaE };
  }
  function draw() {
    const pr = PR(), s = SOL;
    pn.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      fit(c, "ЖОР: " + pr.n, 22, 30, W - 44, { px: 22, w: 800, c: "#5eead4" });
      const nm = ["x₁", "x₂", "x₃", "x₄"], rowsE = [["Масс", [1, 1, 1, 1], "100 кг"], ["Уураг", pr.ing.map((q) => q.p), `${nf(+P.pt, 1)} × 100`], ["Өөх", pr.ing.map((q) => q.f), `${nf(+P.ft, 1)} × 100`], [pr.n4, pr.ing.map((q) => q[pr.k4]), `${nf(t4(), 1)} × 100`]];
      rowsE.forEach(([n, a, b], i) => { const y = 72 + i * 36; fit(c, n, 22, y, 150, { px: 18, w: 700, c: "#94a3b8" }); fit(c, a.map((v, j) => `${nf(v, v >= 100 ? 0 : 1)}·${nm[j]}`).join(" + ") + " = " + b, 180, y, W - 200, { px: 19, w: 600, c: "#e2e8f0" }); });
      c.strokeStyle = "#334155"; c.beginPath(); c.moveTo(16, 214); c.lineTo(W - 16, 214); c.stroke();
      pr.ing.forEach((q, i) => { const y = 242 + i * 34, v = s?.x?.[i]; c.fillStyle = q.col; c.fillRect(22, y - 11, 22, 22);
        fit(c, `${nm[i]} ${q.n}`, 54, y, W * 0.55, { px: 18, w: 600, c: "#cbd5e1" }); fit(c, v == null ? "—" : `${nf(v, 1)} кг`, W - 22, y, W * 0.3, { px: 20, w: 800, c: v != null && v < 0 ? "#f87171" : "#f8fafc", a: "right" }); });
      const y2 = 242 + 4 * 34 + 6;
      if (s?.x) { fit(c, `Энерги ${nf(s.E, 0)} ккал/100 г · өртөг ${grp(s.cost)} ₮/кг · Fe нэгдэл ${nf(s.comp, 1)} г/100 кг · ретинил ${nf(s.vaG, 2)} г/100 кг (нөөц +${nf(s.over, 0)} %)`, 22, y2, W - 44, { px: 18, w: 600, c: "#a5b4fc" }); }
      const msg = job ? "Холиж байна…" : !s ? "Тэгшитгэлийн системийг бод" : !s.x ? "Систем шийдгүй (матриц бөхөөгдсөн)" : s.neg ? "Сөрөг шийд — зорилт энэ орцоор хүрэх боломжгүй" : s.E < pr.emin ? `Энерги ${pr.emin} ккал/100 г-аас бага` : HOM ? `Жигд байдал CV = ${nf(HOM.cv, 1)} % ${HOM.ok ? "✓" : "✗ (≤ 10 %)"}` : "Шийд эерэг — холих боломжтой";
      badge(c, msg, 14, H - 58, W - 28, 44, job ? "#38bdf8" : !s?.x || s.neg ? "#f87171" : s.E < pr.emin || (HOM && !HOM.ok) ? "#fbbf24" : "#4ade80");
    });
    const x = SOL?.x; fills.forEach((h, i) => { recol(X, h.fm, pr.ing[i].col); h.f.scale.y = x && !SOL.neg ? clamp(x[i] / 100 * 1.25, 0.02, 1.25) : 0.6; });
    bags.forEach((b, i) => recol(X, bagM[i], HOM ? (Math.abs(HOM.v[i] - HOM.m) / HOM.m > 0.15 ? "#f87171" : "#86efac") : "#e2e8f0"));
  }
  function setChart() {
    X.plotClear(); const pr = PR();
    if (P.gr === "cv") {
      X.chartCfg({ x: "Холих хугацаа, мин", y: "Fe-ийн хэлбэлзлийн коэффициент CV, %", type: "line", xr: [0, 15], series: [{ n: "Загвар", c: "#2563eb" }, { n: "Хэмжсэн", c: "#e11d48" }], lines: [{ y: 10, n: "10 % шалгуур", c: "#16a34a" }] });
      const A = []; for (let t = 0.5; t <= 15; t += 0.5) A.push([t, cvAt(t)]); X.plotSet(0, A); if (HOM) X.plotSet(1, [[mixT, HOM.cv]]);
    } else if (P.gr === "smp" && HOM) {
      X.chartCfg({ x: "Дээжийн дугаар", y: "Fe, мг/100 г", type: "line", series: [], lines: [{ y: HOM.tot, n: "Зорилт", c: "#16a34a" }] });
      X.bars(HOM.v.map((v, i) => [String(i + 1), v, Math.abs(v - HOM.m) / HOM.m > 0.15 ? "#ef4444" : "#22c55e"]));
    } else {
      X.chartCfg({ x: "Үзүүлэлт", y: "Зорилтын %", type: "line", series: [], lines: [{ y: 100, n: "Зорилт", c: "#16a34a" }] });
      const s = SOL; if (!s?.x) { X.bars([]); return; }
      const L2 = LAB || { p: +P.pt, f: +P.ft, k4: t4(), E: s.E, fe: s.feI + s.addFe, va0: s.vaI + s.vaD, vaE: s.vaI + s.vaD * (1 - +P.loss / 100) };
      X.bars([["Уураг", L2.p / +P.pt * 100, "#e11d48"], ["Өөх", L2.f / +P.ft * 100, "#f59e0b"], [pr.n4, L2.k4 / Math.max(1e-6, t4()) * 100, "#0891b2"], ["Энерги/мин", L2.E / pr.emin * 100, "#7c3aed"], ["Fe", L2.fe / +P.fe * 100, "#b91c1c"], ["Vit A (эцэст)", L2.vaE / +P.va * 100, "#65a30d"]]);
    }
  }
  const refresh = () => { draw(); setChart(); };
  const I = {
    title: "Бүтээгдэхүүний жор: шим тэжээлийн зорилтын шугаман систем, баяжуулалт ба холилтын жигд байдал",
    goal: "Дөрвөн орцын массын хувийг <b>масс, уураг, өөх, 4-р шим бодисын</b> зорилтоор <b>A·x = b</b> систем болгон Гауссын аргаар бодож, сөрөг шийд, энергийн доод хязгаар, өртгийг шалгах; <b>Fe</b> (нэгдлийн биоидэвх RBV) ба <b>А аминдэмийн</b> премиксийн тунг алдагдлын нөөцтэй тооцох; холих хугацааны <b>CV</b>-г 10 дээжээр баталгаажуулж, лабораторийн шинжилгээгээр зорилтод хүрснийг үнэлэх.",
    kit: ["4 орцын бункер, жинлүүр", "Туузан холигч 200 л", "Премикс тунлагч", "Феррос фумарат / NaFeEDTA / электролит төмөр", "Ретинил пальмитат 250 CWS", "Fe-ийн шинжилгээ (AAS эсвэл фенантролин), Кьельдаль, Сокслет"],
    theory: "<p><b>Шугаман систем:</b> Σx<sub>i</sub> = 100; Σx<sub>i</sub>·p<sub>i</sub> = 100·P*; Σx<sub>i</sub>·f<sub>i</sub> = 100·F*; Σx<sub>i</sub>·n<sub>i</sub> = 100·N* → A·x = b, мөрийн сонголттой Гауссын арга. Шийд нь бүгд x<sub>i</sub> ≥ 0 үед л биелэх боломжтой (эс бөгөөс зорилтыг өөрчлөх эсвэл орц солих; олон орцтой бол шугаман програмчлал).</p>" +
      "<p><b>Энерги:</b> E = 4P + 9F + 4C ккал/100 г (Атуотер); нэмэгдэл хоолонд ≥ 380 ккал/100 г (сургалтын шалгуур).</p>" +
      "<p><b>Fe-ийн баяжуулалт:</b> нэмэх Fe = (Fe* − Fe<sub>орц</sub>)/RBV; нэгдлийн масс = Fe/Fe-ийн хувь. RBV: FeSO₄ ≈ феррос фумарат = 1, NaFeEDTA фитат ихтэй орчинд ≈ 2–3, электролит төмөр ≈ 0.5 (ДЭМБ 2009 зөвлөмжийн зарчим).</p>" +
      "<p><b>Алдагдлын нөөц (overage):</b> тун = (VA* − VA<sub>орц</sub>)/(1 − L), L — боловсруулалт ба хадгалалтын нийт алдагдал; нөөц = L/(1 − L)·100 %.</p>" +
      "<p><b>Холилтын жигд байдал:</b> CV = s/x̄·100 % (≥ 10 дээж); CV ≤ 10 % — хүлээн зөвшөөрнө (тэжээлийн үйлдвэрийн практик). Нягт өндөр бөөмс (электролит төмөр) ялгарч CV-г өсгөнө.</p>",
    safety: "Нунтагтай ажиллахдаа тоосны маск (FFP2), нүдний шил зүү; хүнсний тоос дэлбэрэх аюултай тул очлох эх үүсвэргүй, газардуулгатай тоног төхөөрөмж ашигла. Холигчийн таг нээлттэй үед хөдөлгүүрийг түгжиж (LOTO) ажилла. Премиксийн бодисыг (А аминдэм, төмөр) хэт тунлах нь хортой — жинг хоёр хүн баталгаажуулна.",
    steps: ["Бүтээгдэхүүн, зорилтыг тохируулна", "Тэгшитгэлийн системийг бодож шийдийг шалгана", "Туршилтын багцыг холино (холих хугацаа)", "10 цэгээс дээж авч Fe-ийн CV-г тодорхойлно", "Лабораторийн шинжилгээгээр зорилтыг баталгаажуулна"],
    params: [
      { k: "prod", n: "Бүтээгдэхүүн", opts: Object.entries(PROD).map(([k, v]) => [k, v.n]), v: "csb" },
      { k: "pt", n: "Уургийн зорилт", u: "г/100 г", min: 8, max: 30, step: 0.5, v: 16 },
      { k: "ft", n: "Өөхний зорилт", u: "г/100 г", min: 2, max: 20, step: 0.5, v: 9 },
      { k: "ca", n: "Кальцийн зорилт (нэмэгдэл хоол)", u: "мг/100 г", min: 50, max: 500, step: 10, v: 250 },
      { k: "fbt", n: "Эслэгийн зорилт (гурил)", u: "г/100 г", min: 2, max: 12, step: 0.5, v: 5 },
      { k: "fe", n: "Fe-ийн зорилт (FeSO₄-тэй тэнцэх)", u: "мг/100 г", min: 4, max: 20, step: 0.5, v: 9 },
      { k: "fec", n: "Төмрийн нэгдэл", opts: Object.entries(FEC).map(([k, v]) => [k, v[0]]), v: "fum" },
      { k: "va", n: "А аминдэмийн зорилт (хадгалалтын эцэст)", u: "мкг RAE/100 г", min: 100, max: 800, step: 25, v: 400 },
      { k: "loss", n: "А аминдэмийн нийт алдагдал L", u: "%", min: 5, max: 50, step: 5, v: 25 },
      { k: "mix", n: "Холих хугацаа", u: "мин", min: 1, max: 15, step: 1, v: 6 },
      { k: "gr", n: "График", opts: [["ach", "Зорилтод хүрсэн %"], ["cv", "CV ба холих хугацаа"], ["smp", "10 дээжийн Fe"]], v: "ach" },
    ],
    actions: [{ k: "solve", n: "Тэгшитгэлийн системийг бодох", pri: true, icon: "rec" }, { k: "mix", n: "Туршилтын багц холих", icon: "play" }, { k: "homog", n: "Жигд байдал: 10 дээж", icon: "eye" }, { k: "lab", n: "Лабораторийн баталгаажуулалт", icon: "check" }, { k: "batch", n: "Шинэ түүхий эдийн багц", icon: "shuffle" }],
    chart: { x: "Үзүүлэлт", y: "Зорилтын %", type: "line", series: [] },
    cols: ["Алхам", "Үзүүлэлт 1", "Үзүүлэлт 2", "Үзүүлэлт 3", "Үзүүлэлт 4", "Дүгнэлт"],
    view: { pos: [-0.6, 7.4, 12.6], target: [-0.8, 1.3, -0.3] },
    reset() { seed = newSeed(); SOL = null; mixT = null; HOM = null; LAB = null; job = null; mixS.visible = false; rib.rotation.x = 0; X.result(null); refresh(); },
    onParam(k) {
      if (k === "prod") { const p = PR(); X.setParam("pt", p.k4 === "ca" ? 16 : 18); X.setParam("ft", p.k4 === "ca" ? 9 : 6); }
      if (k !== "gr" && k !== "mix") { SOL = null; mixT = null; HOM = null; LAB = null; mixS.visible = false; }
      refresh();
    },
    onAction(k) {
      if (job) { X.note("Холилт дуусаагүй байна", true); return; }
      if (k === "solve") {
        SOL = solve(); HOM = null; LAB = null; mixT = null; X.step(1);
        if (!SOL.x) { X.note("Систем шийдгүй", true); refresh(); return; }
        const s = SOL; X.row(["Шийд, кг/100 кг", ...s.x.map((v, i) => `${nf(v, 1)} (${PR().ing[i].n.split(" ")[0]})`), s.neg ? "сөрөг ✗" : `E ${nf(s.E, 0)}`]);
        if (s.neg) X.note("Сөрөг шийд — зорилтыг өөрчил", true);
      } else if (k === "mix") {
        if (!SOL?.x || SOL.neg) { X.note("Эхлээд эерэг шийд ол", true); return; }
        job = { k, t: 0, d: 3.2 }; mixS.visible = true; recol(X, mixM, mixHex(PR().ing[0].col, PR().ing[1].col, 0.3));
      } else if (k === "homog") {
        if (mixT == null) { X.note("Эхлээд багцыг холи", true); return; }
        homog(); X.step(3); X.row(["Жигд байдал", `${mixT} мин`, `x̄ ${nf(HOM.m, 2)} мг`, `s ${nf(sdev(HOM.v), 2)}`, `CV ${nf(HOM.cv, 1)} %`, HOM.ok ? "✓" : "✗ холих хугацааг нэм"]); X.setParam("gr", "smp");
      } else if (k === "lab") {
        if (mixT == null) { X.note("Эхлээд багцыг холи", true); return; }
        lab(); X.step(4); const s = SOL, pr = PR(), L2 = LAB, d = (a, b) => (a - b) / b * 100;
        X.row(["Шинжилгээ", `уураг ${nf(L2.p, 1)}`, `өөх ${nf(L2.f, 1)}`, `${pr.n4} ${nf(L2.k4, 1)}`, `Fe ${nf(L2.fe, 1)}`, `VA ${grp(L2.vaE)}`]);
        const okP = Math.abs(d(L2.p, +P.pt)) <= 5, okF = Math.abs(d(L2.f, +P.ft)) <= 8, okE = L2.E >= pr.emin, okFe = Math.abs(d(L2.fe, +P.fe)) <= 15 || L2.fe >= +P.fe, okV = L2.vaE >= +P.va * 0.9, okH = HOM?.ok;
        const sc = (okP + okF + okE + okFe + okV + !!okH) * 100 / 6 | 0;
        X.result(`<b>${pr.n}:</b> шийд ${s.x.map((v, i) => `${pr.ing[i].n} ${nf(v, 1)} кг`).join(", ")} (100 кг-д), өртөг <b>${grp(s.cost)} ₮/кг</b>. ` +
          `Шинжилгээ: уураг ${nf(L2.p, 1)} (${okP ? "✓" : "✗"}), өөх ${nf(L2.f, 1)} (${okF ? "✓" : "✗"}), ${pr.n4.toLowerCase()} ${nf(L2.k4, 1)} ${pr.u4}, энерги ${nf(L2.E, 0)} ккал (${okE ? "✓" : `✗ < ${pr.emin}`}).<br>` +
          `Fe: орцоос ${nf(s.feI, 2)} + нэмсэн ${nf(s.addFe, 2)} мг/100 г (${FC()[0]}, ${nf(s.comp, 1)} г/100 кг) → хэмжсэн ${nf(L2.fe, 2)} (${okFe ? "✓" : "✗"}). ` +
          `А аминдэм: тун ${nf(s.vaD, 0)} мкг (нөөц +${nf(s.over, 0)} %) → үйлдвэрлэсний дараа ${grp(L2.va0)}, хадгалалтын эцэст ≈ ${grp(L2.vaE)} мкг RAE/100 г (${okV ? "✓" : "✗"}). ` +
          `Холилтын CV ${HOM ? nf(HOM.cv, 1) + " %" : "шалгаагүй"} (${okH ? "✓" : "✗"}). <b>Оноо ${sc}/100.</b>`);
      } else if (k === "batch") { seed = newSeed(); HOM = null; LAB = null; X.note("Шинэ түүхий эдийн багц — найрлага ±4–5 % хэлбэлзэнэ"); }
      refresh();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (job) {
        job.t += dt; const f = job.t / job.d; rib.rotation.x += dt * 5;
        recol(X, mixM, mixHex(mixHex(PR().ing[0].col, PR().ing[1].col, 0.3), "#e8dcb8", f));
        if (f >= 1) { job = null; mixT = +P.mix; HOM = null; LAB = null; X.step(2); X.row(["Холилт", `${mixT} мин`, `CV загвар ${nf(cvAt(mixT), 1)} %`, "—", "—", cvAt(mixT) <= 10 ? "хангалттай байх магадлалтай" : "хугацаа богино"]); refresh(); X.sync(); }
        if (g10(dt)) draw();
      } else if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { const s = SOL || solve(); return s.x ? [["x₁…x₄, кг", s.x.map((v) => nf(v, 1)).join(" / ")], ["Энерги", nf(s.E, 0), "ккал/100 г"], ["Өртөг", grp(s.cost), "₮/кг"], ["CV (загвар)", nf(cvAt(+P.mix), 1), "%"]] : [["Систем", "шийдгүй"]]; },
    busy: () => !!job,
    snap: () => ({ seed, sol: !!SOL, mixT, hom: !!HOM, lab: !!LAB }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.seed, seed); SOL = s.sol ? solve() : null; mixT = s.mixT == null || !SOL?.x ? null : num(s.mixT, 1, 15, 6) | 0; mixS.visible = mixT != null;
      if (s.hom && mixT != null) homog(); else HOM = null; if (s.lab && mixT != null && SOL?.x) lab(); else LAB = null; dirty = true; refresh();
    },
    dispose() { tg.dispose(); },
  };
  return I;
};

/* ======================= assess — антропометр, BMR, PAL, хэрэгцээ ======================= */
M.assess = (X) => {
  const P = X.p, g10 = gate(8);
  const PROF = [["Оффисын ажилтан", [7.5, 10, 3, 1, 0]], ["Малчин", [8, 4, 4, 4, 3]], ["Оюутан", [8, 9, 3, 2, 0]], ["Барилгын ажилчин", [7, 4, 3, 2, 6]], ["Тэтгэвэрт гарсан", [9, 8, 4, 1.5, 0]], ["Тамирчин", [9, 6, 3, 2, 2.5]]];
  const PAR = [1.0, 1.5, 2.2, 3.2, 4.8], PARO = 1.7, HK = ["sleep", "sit", "light", "walk", "heavy"]; // FAO/WHO/UNU 2004-ийн PAR (сургалтын утга)
  const CUT = { who: { n: "ДЭМБ (дэлхий нийт)", b: [18.5, 25, 30], w: [94, 80] }, asia: { n: "Ази (ДЭМБ 2004, IDF бэлхүүс)", b: [18.5, 23, 27.5], w: [90, 80] } };
  const LM = { mid: ["ДЭМБ: доод хавирга – аарцгийн дунд цэг", 0, 0], umb: ["Хүйсний түвшин", 1.5, 3.5], ilc: ["Аарцгийн оройн дээгүүр (NIH)", 2.0, 2.5] };
  const CT = () => CUT[pk(CUT, P.cut, "who")], LK = () => pk(LM, P.lm, "mid");
  const bmrM = (s, w) => 10 * w + 6.25 * s.h - 5 * s.age + (s.sex === "M" ? 5 : -161);
  const bmrF = (s, w) => s.sex === "M" ? (s.age < 30 ? 15.3 * w + 679 : s.age < 60 ? 11.6 * w + 879 : 13.5 * w + 487) : (s.age < 30 ? 14.7 * w + 496 : s.age < 60 ? 8.7 * w + 829 : 10.5 * w + 596);
  function cohort() {
    const r = rng(seed ^ 0xa55);
    return [0, 1, 2, 3, 4, 5].map((i) => {
      const sex = i % 2 ? "F" : "M", pr = PROF[(i * 5 + ((r() * 6) | 0)) % 6], age = pr[0] === "Тэтгэвэрт гарсан" ? 62 + ((r() * 10) | 0) : pr[0] === "Оюутан" ? 19 + ((r() * 5) | 0) : 25 + ((r() * 30) | 0);
      const h = sex === "M" ? 171 + 6.5 * r.g() : 158 + 6 * r.g(), bmi = clamp((pr[0] === "Тамирчин" ? 23 : 26) + 4.2 * r.g(), 17.5, 40);
      return { i, sex, age, h, w: bmi * (h / 100) ** 2, wst: (sex === "M" ? 2.4 * bmi + 30 : 2.3 * bmi + 22) + 3.5 * r.g(), hip: (sex === "M" ? 1.6 * bmi + 60 : 2.0 * bmi + 52) + 3 * r.g(), pr: pr[0], hrs: pr[1] };
    });
  }
  const SB = () => C[clamp(cur, 0, 5)];
  function measHt(i) { const s = C[i], r = rng(seed ^ (0x100 + i)), v = [s.h + 0.3 * r.g(), s.h + 0.3 * r.g()]; if (Math.abs(v[0] - v[1]) > 0.5) v.push(s.h + 0.3 * r.g()); const so = v.slice().sort((a, b) => a - b); return { v, m: v.length === 3 ? so[1] : mean(v) }; }
  const measWt = (i) => C[i].w + 0.1 * rng(seed ^ (0x200 + i)).g();
  function measCir(i, lk) { const s = C[i], r = rng(seed ^ (0x300 + i) ^ (Object.keys(LM).indexOf(lk) * 977)), d = LM[lk][s.sex === "M" ? 1 : 2]; return { lk, wst: s.wst + d + 0.8 * r.g(), hip: s.hip + 0.8 * r.g() }; }
  function pal() { const h = HK.map((k) => +P[k]), t = sum(h), o = Math.max(0, 24 - t), sc = t > 24 ? 24 / t : 1; return { pal: (h.reduce((s, v, i) => s + v * PAR[i] * sc, 0) + o * PARO) / 24, t, o }; }
  function evalOf(i, pv) {
    const s = C[i], m = MS[i]; if (!m.h || m.w == null || !m.c) return null;
    const hm = m.h.m, bmi = m.w / (hm / 100) ** 2, ct = CT(), cls = bmi < ct.b[0] ? 0 : bmi < ct.b[1] ? 1 : bmi < ct.b[2] ? 2 : 3, whr = m.c.wst / m.c.hip, wl = ct.w[s.sex === "M" ? 0 : 1];
    const sh = { ...s, h: hm }, bm = bmrM(sh, m.w), bf = bmrF(sh, m.w), b = P.eq === "fao" ? bf : bm;
    return { bmi, cls, whr, whrR: whr >= (s.sex === "M" ? 0.9 : 0.85), wR: m.c.wst >= wl, bm, bf, pal: pv, tee: b * pv, prot: 0.83 * m.w, wT: (cls >= 2 ? ct.b[1] - 2 : 22) * (hm / 100) ** 2 };
  }
  const CLN = ["Тураал", "Хэвийн", "Илүүдэл жин", "Таргалалт"], CLC = ["#38bdf8", "#4ade80", "#fbbf24", "#f87171"];

  /* ---- 3D: 1:4 масштабтай эмнэлгийн диорама ---- */
  const SC = 1 / 40, BX = -2.4, BZ = -0.5;
  X.add(X.rbox(5.2, 0.04, 3.4, 0.02, "#e5e7eb", { r: 0.9 }), -1.4, 0, -0.4);
  const plat = X.rbox(1.2, 0.12, 1.0, 0.04, "#475569", { r: 0.5 }); X.add(plat, BX, 0, BZ); X.tag(plat, "Цахим жин 0.1 кг (өндөр хэмжигчтэй)");
  const ws = X.screen(0.6, 0.11, { px: 240, bg: "#0b1a12" }); X.add(ws.mesh, BX, 0.06, BZ + 0.505);
  const rod = X.box(0.08, 5.1, 0.08, "#cbd5e1", { m: 0.6 }); X.add(rod, BX, 0.12, BZ - 0.55); X.tag(rod, "Өндөр хэмжигч (стадиометр) 0–200 см");
  const [rcv, rcx] = (() => { const cv = document.createElement("canvas"); cv.width = 96; cv.height = 1024; return [cv, cv.getContext("2d")]; })();
  rcx.fillStyle = "#f8fafc"; rcx.fillRect(0, 0, 96, 1024); rcx.fillStyle = "#0f172a";
  for (let cm = 0; cm <= 200; cm++) { const y = 1024 - cm / 200 * 1024; rcx.fillRect(0, y - 1, cm % 10 ? 18 : 40, 2); if (cm % 10 === 0 && cm > 0 && cm < 200) txt(rcx, String(cm), 46, y, { px: 20, w: 700, c: "#0f172a" }); }
  const rtex = new T.CanvasTexture(rcv); rtex.encoding = T.sRGBEncoding; const rpl = new T.Mesh(new T.PlaneGeometry(0.22, 5.0), new T.MeshBasicMaterial({ map: rtex, toneMapped: false })); X.add(rpl, BX + 0.15, 2.62, BZ - 0.5);
  const hb = X.box(0.14, 0.04, 0.62, "#1e293b", { m: 0.4 }); X.add(hb, BX, 5.0, BZ - 0.25); X.tag(hb, "Толгойн хавтан"); const hbm = mover(hb);
  const skin = own(X, "#d9b08c", { r: 0.7 }), shirt = own(X, "#3b82f6", { r: 0.8 }), pants = own(X, "#334155", { r: 0.8 });
  const body = new T.Group(); X.add(body, BX, 0.12, BZ); X.tag(body, "Үнэлэгдэж буй хүн (1:4 загвар)");
  const legG = new T.CylinderGeometry(1, 0.8, 1, 14); legG.translate(0, 0.5, 0); const armG = new T.CylinderGeometry(1, 0.8, 1, 10); armG.translate(0, -0.5, 0); const sphG = new T.SphereGeometry(1, 20, 14);
  const legs = [0, 1].map(() => { const m = new T.Mesh(legG, pants); body.add(m); return m; }), arms = [0, 1].map(() => { const m = new T.Mesh(armG, skin); body.add(m); return m; });
  let torsoG = new T.BufferGeometry(); const torso = new T.Mesh(torsoG, shirt); body.add(torso); const head = new T.Mesh(sphG, skin); body.add(head);
  const tapeM = own(X, "#facc15", { r: 0.5 }), tape = new T.Mesh(new T.TorusGeometry(1, 0.035, 6, 40), tapeM); tape.rotation.x = Math.PI / 2; body.add(tape); tape.visible = false;
  function build() {
    const s = SB(), H = s.h * SC, lL = 0.47 * H, hR = s.hip / TAU * SC, wR = s.wst / TAU * SC, cR = Math.max(wR * 1.04, hR * 0.95), shR = cR * 1.1;
    torsoG.dispose(); torsoG = new T.LatheGeometry([[0.001, lL - 0.02], [hR * 0.92, lL - 0.02], [hR, lL + 0.05 * H], [wR, lL + 0.15 * H], [cR, lL + 0.25 * H], [shR, lL + 0.31 * H], [shR * 0.3, 0.82 * H], [0.001, 0.82 * H]].map(([r, y]) => new T.Vector2(r, y)), 28);
    torso.geometry = torsoG; torso.scale.z = 0.72;
    legs.forEach((m, i) => { m.scale.set(hR * 0.42, lL, hR * 0.38); m.position.x = (i ? 1 : -1) * hR * 0.48; });
    arms.forEach((m, i) => { const ar = 0.03 * H * Math.sqrt(s.w / (s.h / 100) ** 2 / 24); m.scale.set(ar, 0.36 * H, ar); m.position.set((i ? 1 : -1) * (shR + ar * 0.8), lL + 0.3 * H, 0); m.rotation.z = (i ? 1 : -1) * 0.08; });
    head.scale.setScalar(0.062 * H); head.position.y = 0.82 * H + 0.07 * H; tape.scale.set(wR * 1.03, wR * 0.78, 1); tape.position.y = lL + 0.15 * H;
  }
  const pn = panel(X, 3.8, 2.3, 2.6, 1.0, -1.6, { px: 1000, tag: "Хоол тэжээлийн үнэлгээний хуудас" });

  /* ---- төлөв ---- */
  let seed = 1, C = [], MS = [], cur = 0, job = null, dirty = true;
  const blankMS = () => C.map(() => ({ h: null, w: null, c: null, ev: null }));
  function draw() {
    const s = SB(), m = MS[cur], e = m.ev, pl = pal(), ct = CT();
    const rows = [[`Хүн ${cur + 1}: ${s.sex === "M" ? "эрэгтэй" : "эмэгтэй"}, ${s.age} нас`, s.pr],
      ["Өндөр, см (ISAK)", m.h ? `${m.h.v.map((v) => nf(v, 1)).join(" / ")} → ${nf(m.h.m, 1)}` : "—"], ["Жин, кг", m.w != null ? nf(m.w, 1) : "—"],
      ["Бэлхүүс / өгзөг, см", m.c ? `${nf(m.c.wst, 1)} / ${nf(m.c.hip, 1)}` : "—"],
      ["BMI, кг/м²", e ? `${nf(e.bmi, 1)} — ${CLN[e.cls]}` : "—", e ? CLC[e.cls] : null], ["WHR", e ? `${nf(e.whr, 2)} ${e.whrR ? "— эрсдэл өндөр" : "— хэвийн"}` : "—", e ? (e.whrR ? "#f87171" : "#4ade80") : null],
      ["BMR Миффлин / FAO, ккал", e ? `${grp(e.bm)} / ${grp(e.bf)}` : "—"], ["PAL (24 ц тэмдэглэл)", `${nf(pl.pal, 2)} (${nf(pl.t, 1)} ц + бусад ${nf(pl.o, 1)} ц)`, pl.t > 24 ? "#f87171" : null],
      ["TEE / уураг", e ? `${grp(e.tee)} ккал · ${nf(e.prot, 0)} г` : "—"]];
    sheet(pn.scr, "ХООЛ ТЭЖЭЭЛИЙН ҮНЭЛГЭЭ — " + ct.n, rows, job ? "Хэмжиж байна…" : pl.t > 24 ? "Тэмдэглэлийн нийлбэр 24 цагаас хэтэрсэн" : e ? `Дүгнэсэн: ${CLN[e.cls]}, ${e.wR ? "бэлхүүс эрсдэлтэй" : "бэлхүүс хэвийн"}` : "Өндөр → жин → тойрог → үнэлгээ", job ? "#38bdf8" : pl.t > 24 ? "#f87171" : e ? CLC[e.cls] : "#94a3b8");
    const wv = m.w != null ? nf(m.w, 1) + " кг" : "0.0 кг"; if (ws._s !== wv) { ws._s = wv; ws.set(wv); }
  }
  function setChart() {
    X.plotClear(); const ct = CT();
    X.chartCfg({ x: "BMI, кг/м²", y: "Бэлхүүс/өгзөг (WHR)", type: "scatter", xr: [16, 40], yr: [0.65, 1.1], series: [{ n: "Эрэгтэй", c: "#2563eb" }, { n: "Эмэгтэй", c: "#e11d48" }],
      lines: [{ x: ct.b[1], n: "Илүүдэл", c: "#f59e0b" }, { x: ct.b[2], n: "Таргалалт", c: "#ef4444" }, { y: 0.9, n: "WHR эр 0.90", c: "#2563eb" }, { y: 0.85, n: "WHR эм 0.85", c: "#e11d48" }] });
    X.plotSet(0, MS.map((m, i) => m.ev && C[i].sex === "M" ? [m.ev.bmi, m.ev.whr] : null).filter(Boolean)); X.plotSet(1, MS.map((m, i) => m.ev && C[i].sex === "F" ? [m.ev.bmi, m.ev.whr] : null).filter(Boolean));
  }
  const refresh = () => { draw(); setChart(); };
  function pick(i, hrs = true) { cur = clamp(i | 0, 0, 5); build(); hbm.jump([BX, 5.0, BZ - 0.25]); tape.visible = false; if (hrs) { const s = SB(); HK.forEach((k, j) => X.setParam(k, s.hrs[j])); } }
  C = cohort(); MS = blankMS(); build();
  function evaluate() {
    const m = MS[cur], s = SB(), pl = pal();
    if (!m.h || m.w == null || !m.c) { X.note("Өндөр, жин, тойргийг эхлээд хэмж", true); return; }
    if (pl.t > 24) { X.note("Үйл ажиллагааны цагийн нийлбэр 24-өөс хэтэрсэн", true); return; }
    m.ev = evalOf(cur, pl.pal); const e = m.ev, ct = CT(), lvl = pl.pal < 1.7 ? "суугаа (1.40–1.69)" : pl.pal < 2.0 ? "идэвхтэй (1.70–1.99)" : "хүнд (2.00–2.40)";
    X.row([`${cur + 1}`, `${s.sex === "M" ? "Эр" : "Эм"} ${s.age}`, nf(e.bmi, 1), nf(m.c.wst, 1), nf(e.whr, 2), grp(P.eq === "fao" ? e.bf : e.bm), nf(e.pal, 2), grp(e.tee)]); X.step(4);
    const lmok = LK() === "mid";
    X.result(`<b>Хүн ${cur + 1} (${s.sex === "M" ? "эрэгтэй" : "эмэгтэй"}, ${s.age} нас, ${s.pr}):</b> BMI = ${nf(m.w, 1)}/${nf(m.h.m / 100, 3)}² = <b>${nf(e.bmi, 1)} кг/м²</b> — ${CLN[e.cls]} (${ct.n}: ${ct.b[1]}/${ct.b[2]}). ` +
      `Бэлхүүс ${nf(m.c.wst, 1)} см (${e.wR ? "≥" : "<"} ${ct.w[s.sex === "M" ? 0 : 1]} см), WHR ${nf(e.whr, 2)} (${e.whrR ? "төв хэвшлийн таргалалтын эрсдэл" : "хэвийн"}).${lmok ? "" : " Анхаар: бэлхүүсийг ДЭМБ-ын цэгээс өөр түвшинд хэмжсэн — босготой харьцуулахдаа ижил протокол хэрэглэ."}<br>` +
      `BMR: Миффлин–Сан Жеор ${grp(e.bm)}, FAO/WHO/UNU ${grp(e.bf)} ккал/өдөр (зөрүү ${nf((e.bm - e.bf) / e.bf * 100, 0)} %). PAL = Σ(PAR·ц)/24 = <b>${nf(e.pal, 2)}</b> — ${lvl}. ` +
      `<b>TEE = BMR × PAL = ${grp(e.tee)} ккал/өдөр</b>, уураг 0.83 г/кг → ${nf(e.prot, 0)} г/өдөр.${e.cls >= 2 ? ` Жин хасах: зорилтот жин ≈ ${nf(e.wT, 0)} кг, өдөрт ≈ ${grp(e.tee - 500)} ккал (−500 ккал, 0.5 кг/7 хоног).` : e.cls === 0 ? " Тураалтай — энерги, уургийн нягтралыг нэмэх." : ""}`);
    refresh(); X.sync();
  }
  const I = {
    title: "Хоол тэжээлийн байдлын үнэлгээ: антропометр, BMR, PAL ба хэрэгцээ",
    goal: "Зургаан хүний <b>өндөр</b> (ISAK, давхар хэмжилт), <b>жин</b>, <b>бэлхүүс ба өгзгийн тойргийг</b> стандарт цэгээр хэмжиж BMI, WHR-ийг ДЭМБ ба Азийн босгоор ангилах; <b>BMR</b>-ийг Миффлин–Сан Жеор ба FAO/WHO/UNU тэгшитгэлээр, <b>PAL</b>-ийг 24 цагийн үйл ажиллагааны тэмдэглэлээр тооцож эрчим хүч, уургийн хэрэгцээг тодорхойлох.",
    kit: ["Стадиометр 0.1 см, толгойн хавтантай", "Цахим жин 0.1 кг", "Сунадаггүй хэмжих тууз (ISAK)", "24 цагийн үйл ажиллагааны тэмдэглэлийн хуудас", "PAR-ийн хүснэгт (FAO/WHO/UNU 2004)"],
    theory: "<p><b>BMI</b> = жин/өндөр² (кг/м²). ДЭМБ: < 18.5 тураал, 18.5–24.9 хэвийн, 25–29.9 илүүдэл, ≥ 30 таргалалт. Азийн нийгмийн эрүүл мэндийн цэг (ДЭМБ 2004): 23 ба 27.5.</p>" +
      "<p><b>Бэлхүүс</b> (ДЭМБ 2008): доод хавирга ба аарцгийн оройн дунд цэгт, хэвийн амьсгал гаргасны дараа. Эрсдэл: эр ≥ 94 / эм ≥ 80 см (Ази эр ≥ 90). <b>WHR</b> эр ≥ 0.90, эм ≥ 0.85 — эрсдэл өндөр.</p>" +
      "<p><b>Өндөр (ISAK):</b> 2 хэмжилт, зөрүү > 0.5 см бол 3 дахь; 2 бол дундаж, 3 бол медиан.</p>" +
      "<p><b>BMR:</b> Миффлин–Сан Жеор (1990): 10W + 6.25H − 5A + 5 (эр) / −161 (эм). FAO/WHO/UNU (1985): жишээ нь 30–60 насны эр 11.6W + 879, эм 8.7W + 829 ккал/өдөр.</p>" +
      "<p><b>PAL</b> = Σ(PAR<sub>i</sub>·t<sub>i</sub>)/24; TEE = BMR × PAL. Уургийн аюулгүй хэрэглээ 0.83 г/кг·өдөр (WHO/FAO/UNU 2007).</p>",
    safety: "Хэмжилтийн өмнө зөвшөөрөл ав, хүндэтгэлтэй харьц; гутал, хүнд хувцсыг тайлуулж, нууцлалтай орчинд хэмж. Тууз, жинг ажлын өмнө тохируулж, халдваргүйжүүл. Хувь хүний мэдээллийг кодлож хадгална.",
    steps: ["Хүнийг сонгож, үйл ажиллагааны тэмдэглэлийг шалгана", "Өндрийг стадиометрээр давхар хэмжинэ", "Жинг хэмжинэ", "Бэлхүүс, өгзгийн тойргийг хэмжинэ", "BMI, WHR, BMR, PAL, TEE-г тооцож дүгнэнэ"],
    params: [
      { k: "who", n: "Хүн", opts: [0, 1, 2, 3, 4, 5].map((i) => [String(i), `Хүн ${i + 1} (${i % 2 ? "эмэгтэй" : "эрэгтэй"})`]), v: "0" },
      { k: "cut", n: "Ангиллын босго", opts: Object.entries(CUT).map(([k, v]) => [k, v.n]), v: "who" },
      { k: "lm", n: "Бэлхүүс хэмжих цэг", opts: Object.entries(LM).map(([k, v]) => [k, v[0]]), v: "mid" },
      { k: "eq", n: "TEE-д хэрэглэх BMR", opts: [["mif", "Миффлин–Сан Жеор"], ["fao", "FAO/WHO/UNU 1985"]], v: "mif" },
      { k: "sleep", n: "Унтах (PAR 1.0)", u: "ц", min: 4, max: 11, step: 0.5, v: 8 },
      { k: "sit", n: "Суугаа ажил (PAR 1.5)", u: "ц", min: 0, max: 14, step: 0.5, v: 9 },
      { k: "light", n: "Хөнгөн зогсоо ажил (PAR 2.2)", u: "ц", min: 0, max: 10, step: 0.5, v: 3 },
      { k: "walk", n: "Алхах (PAR 3.2)", u: "ц", min: 0, max: 6, step: 0.5, v: 1 },
      { k: "heavy", n: "Хүнд биеийн ажил (PAR 4.8)", u: "ц", min: 0, max: 8, step: 0.5, v: 0 },
    ],
    actions: [{ k: "ht", n: "Өндөр хэмжих (ISAK)", pri: true, icon: "rec" }, { k: "wt", n: "Жин хэмжих", icon: "timer" }, { k: "cir", n: "Бэлхүүс, өгзгийн тойрог", icon: "reset" }, { k: "eval", n: "Үнэлгээ ба хэрэгцээ", icon: "check" }, { k: "next", n: "Дараагийн хүн", icon: "users" }],
    chart: { x: "BMI, кг/м²", y: "WHR", type: "scatter", series: [{ n: "Эрэгтэй" }, { n: "Эмэгтэй" }] },
    cols: ["Хүн", "Хүйс/нас", "BMI", "Бэлх., см", "WHR", "BMR", "PAL", "TEE, ккал"],
    view: { pos: [0.2, 5.6, 10.6], target: [-0.6, 1.6, -0.6] },
    reset() { seed = newSeed(); C = cohort(); MS = blankMS(); job = null; X.setParam("who", "0"); pick(0); X.result(null); refresh(); },
    onParam(k) {
      if (k === "who") pick(+P.who);
      if (k === "cut" || k === "eq") MS.forEach((m, i) => { if (m.ev) m.ev = evalOf(i, m.ev.pal); });
      refresh();
    },
    onAction(k) {
      if (job) { X.note("Хэмжилт дуусаагүй байна", true); return; }
      const m = MS[cur];
      if (k === "ht") { m.ev = null; job = { k, t: 0, d: 1.6 }; hbm.go([[BX, 0.12 + SB().h * SC * 0.96 + 0.02, BZ - 0.25]], 1.0); X.step(0); }
      else if (k === "wt") { m.ev = null; job = { k, t: 0, d: 1.2 }; }
      else if (k === "cir") { m.ev = null; job = { k, t: 0, d: 1.6 }; tape.visible = true; }
      else if (k === "eval") { evaluate(); return; }
      else if (k === "next") { const n = (cur + 1) % 6; X.setParam("who", String(n)); pick(n); }
      refresh();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); hbm.step(dt);
      if (job) {
        job.t += dt; const f = job.t / job.d, m = MS[cur];
        if (job.k === "cir") { const s = SB(), H = s.h * SC, lL = 0.47 * H; tape.position.y = f < 0.5 ? lL + 0.15 * H : lL + 0.05 * H; }
        if (job.k === "wt" && g10(dt)) { const v = nf(SB().w * ease(f), 1) + " кг"; ws._s = v; ws.set(v); }
        if (f >= 1) {
          const k = job.k; job = null;
          if (k === "ht") { m.h = measHt(cur); X.step(1); X.note(`Өндөр: ${m.h.v.map((v) => nf(v, 1)).join(", ")} см${m.h.v.length === 3 ? " — зөрүү > 0.5 см тул 3 дахь, медиан" : ""}`); }
          else if (k === "wt") { m.w = measWt(cur); X.step(2); }
          else if (k === "cir") { m.c = measCir(cur, LK()); tape.visible = false; X.step(3); }
          refresh(); X.sync();
        }
      } else if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { const s = SB(), pl = pal(); return [["Хүн", `${cur + 1} · ${s.pr}`], ["PAL", nf(pl.pal, 2)], ["Тэмдэглэлийн цаг", nf(pl.t, 1), "ц"]]; },
    busy: () => !!job,
    snap: () => ({ seed, cur, ms: MS.map((m) => [m.h ? 1 : 0, m.w != null ? 1 : 0, m.c ? Object.keys(LM).indexOf(m.c.lk) + 1 : 0, m.ev ? +m.ev.pal.toFixed(3) : 0]) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = seedOf(s.seed, seed), nc = num(s.cur, 0, 5, 0) | 0, ch = ns !== seed;
      if (ch) { seed = ns; C = cohort(); } if (ch || nc !== cur) pick(nc, false);
      MS = blankMS(); if (Array.isArray(s.ms)) s.ms.slice(0, 6).forEach((a, i) => { if (!Array.isArray(a)) return; const m = MS[i];
        if (a[0]) m.h = measHt(i); if (a[1]) m.w = measWt(i); const li = num(a[2], 0, 3, 0) | 0; if (li) m.c = measCir(i, Object.keys(LM)[li - 1]); const pv = num(a[3], 0, 3, 0); if (pv >= 1) m.ev = evalOf(i, pv); });
      dirty = true; refresh();
    },
    dispose() { torsoG.dispose(); legG.dispose(); armG.dispose(); sphG.dispose(); tape.geometry.dispose(); rtex.dispose(); },
  };
  return I;
};

/* ======================= label — шим тэжээлийн хүснэгт, %RI, FOP, нэхэмжлэл, хазайлт ======================= */
M.label = (X) => {
  const P = X.p, g10 = gate(8);
  // 100 г (мл)-т бодит найрлага: f өөх, sf ханасан, c нүүрс ус, s сахар, fb эслэг, p уураг, salt давс (г); vc, ca, fe (мг); rb — жорын тооцоо/бодит харьцаа
  const PRD = {
    yog: { n: "Жимстэй тараг (150 г стакан)", liq: false, srv: 150, f: 2.8, sf: 1.8, c: 13.5, s: 12.5, fb: 0.3, p: 3.6, salt: 0.12, vc: 1.5, ca: 125, fe: 0.05, shape: "cup", col: "#f9a8d4", rb: { s: 0.8, vc: 1.8 } },
    bar: { n: "Овъёосны баар (40 г)", liq: false, srv: 40, f: 14.5, sf: 5.8, c: 60, s: 24, fb: 6.5, p: 8.5, salt: 0.35, vc: 0, ca: 50, fe: 2.5, shape: "bar", col: "#d6a24e", rb: { f: 0.82, s: 0.92, fb: 1.4, p: 0.85 } },
    saus: { n: "Чанасан хиам (50 г зүсмэл)", liq: false, srv: 50, f: 22, sf: 8.4, c: 3, s: 1.2, fb: 0, p: 12, salt: 2.1, vc: 0, ca: 20, fe: 1.6, shape: "saus", col: "#e8a0a0", rb: { f: 0.8, salt: 0.85, p: 1.05 } },
    juice: { n: "Чацарганы ундаа, С-ээр баяжуулсан (250 мл)", liq: true, srv: 250, f: 0.4, sf: 0.05, c: 11, s: 10.4, fb: 0.2, p: 0.3, salt: 0.02, vc: 32, ca: 8, fe: 0.1, shape: "carton", col: "#f59e0b", rb: { vc: 1.45, s: 0.97 } },
  };
  const RI = { kj: 8400, kcal: 2000, f: 70, sf: 20, c: 260, s: 90, p: 50, salt: 6 }, NRV = { vc: 80, ca: 800, fe: 14 };
  const CV = { f: 0.06, sf: 0.06, c: 0.03, s: 0.04, fb: 0.08, p: 0.03, salt: 0.07, vc: 0.12, ca: 0.05, fe: 0.08 };
  const KEYS = ["f", "sf", "c", "s", "fb", "p", "salt", "vc", "ca", "fe"], KN = { kj: "Энерги", f: "Өөх тос", sf: "— үүнээс ханасан", c: "Нүүрс ус", s: "— үүнээс сахар", fb: "Хоолны эслэг", p: "Уураг", salt: "Давс", vc: "С аминдэм", ca: "Кальци", fe: "Төмөр" };
  const CLM = {
    lowfat: ["«Өөх тос багатай»", (d, q) => d.f <= (q.liq ? 1.5 : 3), "≤ 3 г/100 г (ундаа ≤ 1.5 г/100 мл)"],
    lowsug: ["«Сахар багатай»", (d, q) => d.s <= (q.liq ? 2.5 : 5), "≤ 5 г/100 г (ундаа ≤ 2.5 г/100 мл)"],
    srcprot: ["«Уургийн эх үүсвэр»", (d) => d.p * 4 / d.kcal >= 0.12, "уураг ≥ 12 % энерги"],
    highprot: ["«Уураг ихтэй»", (d) => d.p * 4 / d.kcal >= 0.2, "уураг ≥ 20 % энерги"],
    srcfib: ["«Эслэгийн эх үүсвэр»", (d) => d.fb >= 3 || d.fb / d.kcal * 100 >= 1.5, "≥ 3 г/100 г эсвэл ≥ 1.5 г/100 ккал"],
    highfib: ["«Эслэг ихтэй»", (d) => d.fb >= 6 || d.fb / d.kcal * 100 >= 3, "≥ 6 г/100 г эсвэл ≥ 3 г/100 ккал"],
    lowsalt: ["«Давс багатай»", (d) => d.salt <= 0.3, "≤ 0.12 г Na (0.3 г давс)/100 г"],
    srcvc: ["«С аминдэмийн эх үүсвэр»", (d, q) => d.vc >= 80 * (q.liq ? 0.075 : 0.15), "≥ 15 % NRV/100 г (ундаа 7.5 %/100 мл)"],
    highvc: ["«С аминдэм ихтэй»", (d, q) => d.vc >= 160 * (q.liq ? 0.075 : 0.15), "эх үүсвэрийн босгоос 2 дахин"],
    srcca: ["«Кальцийн эх үүсвэр»", (d, q) => d.ca >= 800 * (q.liq ? 0.075 : 0.15), "≥ 15 % NRV/100 г (ундаа 7.5 %)"],
  };
  const FOPT = { food: { f: [3, 17.5, 21], sf: [1.5, 5, 6], s: [5, 22.5, 27], salt: [0.3, 1.5, 1.8] }, drink: { f: [1.5, 8.75, 10.5], sf: [0.75, 2.5, 3], s: [2.5, 11.25, 13.5], salt: [0.3, 0.75, 0.9] } };
  const FC = ["#22c55e", "#f59e0b", "#ef4444"], FN = ["бага", "дунд", "өндөр"];
  const Q = () => PRD[pk(PRD, P.prod, "yog")], U = () => (Q().liq ? "мл" : "г");
  const enOf = (d) => ({ kj: 37 * d.f + 17 * d.c + 17 * d.p + 8 * d.fb, kcal: 9 * d.f + 4 * d.c + 4 * d.p + 2 * d.fb });
  function rnd(k, v) {
    if (k === "kj" || k === "kcal") return [String(Math.round(v)), Math.round(v)];
    if (k === "sf") return v >= 10 ? [String(Math.round(v)), Math.round(v)] : v > 0.1 ? [v.toFixed(1), +v.toFixed(1)] : ["<0.1", 0.1];
    if (k === "salt") return v >= 1 ? [v.toFixed(1), +v.toFixed(1)] : v > 0.0125 ? [v.toFixed(2), +v.toFixed(2)] : ["<0.01", 0.01];
    if (k === "vc" || k === "ca" || k === "fe") return [String(+v.toPrecision(3)), +v.toPrecision(3)];
    return v >= 10 ? [String(Math.round(v)), Math.round(v)] : v > 0.5 ? [v.toFixed(1), +v.toFixed(1)] : ["<0.5", 0.5];
  }
  function tol(k, D) {
    const r = (a) => [D - a, D + a];
    if (k === "c" || k === "s" || k === "fb" || k === "p") return D < 10 ? r(2) : D <= 40 ? r(0.2 * D) : r(8);
    if (k === "f") return D < 10 ? r(1.5) : D <= 40 ? r(0.2 * D) : r(8);
    if (k === "sf") return D < 4 ? r(0.8) : r(0.2 * D);
    if (k === "salt") return D < 1.25 ? r(0.375) : r(0.2 * D);
    return k === "vc" ? [D * 0.65, D * 1.5] : [D * 0.65, D * 1.45];
  }

  /* ---- 3D ---- */
  const lcv = document.createElement("canvas"); lcv.width = 512; lcv.height = 640; const lcx = lcv.getContext("2d"), ltex = new T.CanvasTexture(lcv); ltex.encoding = T.sRGBEncoding; ltex.anisotropy = 4;
  const lpl = new T.Mesh(new T.PlaneGeometry(1.0, 1.25), new T.MeshBasicMaterial({ map: ltex, toneMapped: false })); X.tag(lpl, "Савлагааны шим тэжээлийн хүснэгт");
  const PK = {}, pm = own(X, "#ffffff", { r: 0.5 });
  PK.cup = (() => { const g = new T.Group(); g.add(X.lathe([[0.001, 0], [0.52, 0], [0.66, 1.6], [0.7, 1.6], [0.7, 1.64], [0.001, 1.64]], pm)); return [g, 0.71, 0.75]; })();
  PK.bar = (() => { const g = new T.Group(); g.add(X.rbox(1.3, 2.2, 0.32, 0.06, pm)); return [g, 0.17, 1.1]; })();
  PK.saus = (() => { const g = new T.Group(); const c = X.cyl(0.55, 0.55, 2.4, pm); g.add(c); const t = X.sphere(0.55, pm); t.position.y = 2.4; g.add(t); return [g, 0.56, 1.1]; })();
  PK.carton = (() => { const g = new T.Group(); g.add(X.rbox(1.2, 2.3, 0.8, 0.04, pm)); const r = X.box(1.2, 0.35, 0.05, pm); r.position.y = 2.3; g.add(r); return [g, 0.41, 1.15]; })();
  for (const k in PK) { X.add(PK[k][0], -3.2, 0, -0.4); PK[k][0].visible = false; X.tag(PK[k][0], "Бүтээгдэхүүний савлагаа (томруулсан)"); }
  const fopM = [0, 1, 2, 3].map(() => own(X, "#94a3b8", { r: 0.5 })), fop = fopM.map((m, i) => { const d = X.cyl(0.22, 0.22, 0.06, m); d.rotation.x = Math.PI / 2; X.add(d, -4.05 + i * 0.56, 0.35, 0.9); return d; });
  ["Өөх", "Ханасан", "Сахар", "Давс"].forEach((n, i) => { const t = X.text(n, { w: 0.5, size: 56, color: "#0f172a", bg: "#f8fafc" }); X.add(t, -4.05 + i * 0.56, 0.72, 0.9); });
  X.tag(fop[0], "Гэрлэн дохионы FOP (UK FSA 2016)");
  const sc = X.cyl(0.6, 0.65, 0.18, "#e5e7eb", { r: 0.4 }); X.add(sc, -6.2, 0, 0.6); X.tag(sc, "Гал тогооны жин — порцын хэмжээ");
  const sScr = X.screen(0.6, 0.16, { px: 240, bg: "#0b1a12" }); X.add(sScr.mesh, -6.2, 0.09, 1.22);
  const prt = X.cyl(0.45, 0.45, 0.05, own(X, "#f1f5f9", { r: 0.4 })); X.add(prt, -6.2, 0.18, 0.6); const portM = own(X, "#f9a8d4", { r: 0.7 }), port = X.cyl(0.32, 0.36, 0.3, portM); X.add(port, -6.2, 0.23, 0.6);
  const lotM = [], lots = []; for (let i = 0; i < 5; i++) { const m = own(X, "#e2e8f0", { r: 0.6 }); lotM.push(m); const b = X.rbox(0.42, 0.6, 0.42, 0.05, m); X.add(b, -1.2 + i * 0.6, 0, 1.3); X.tag(b, `Үйлдвэрлэлийн багц ${i + 1}`); lots.push(b); }
  const mon = X.monitor({ w: 5.6, h: 3.4 }); X.add(mon.g, 3.6, 0, -1.4); X.tag(mon.g, "Шошгоны загвар ба шалгалт");

  /* ---- төлөв ---- */
  let seed = 1, DEC = null, CLR = null, LOT = null, FP = null, dirty = true, spin = 0;
  const srcVal = () => { const q = Q(), lab = P.src !== "rec", r = rng(seed ^ 0x1ab), o = {}; for (const k of KEYS) o[k] = q[k] * (lab ? 1 + 0.02 * r.g() : q.rb[k] || 1); return o; };
  function declare() {
    const v = srcVal(), d = {}, s = {}; for (const k of KEYS) { const [t, n] = rnd(k, v[k]); s[k] = t; d[k] = n; }
    const e = enOf(v); s.kj = rnd("kj", e.kj)[0]; s.kcal = rnd("kcal", e.kcal)[0]; d.kj = Math.round(e.kj); d.kcal = Math.round(e.kcal);
    DEC = { d, s, raw: v };
  }
  function fopOf() { const q = Q(), T5 = FOPT[q.liq ? "drink" : "food"], big = q.liq ? +P.srv > 150 : +P.srv > 100, d = DEC.d;
    return ["f", "sf", "s", "salt"].map((k) => { const [lo, hi, hp] = T5[k], vp = d[k] * +P.srv / 100; return d[k] <= lo ? 0 : d[k] > hi || (big && vp > hp) ? 2 : 1; }); }
  function runLots() {
    const q = Q(), r = rng(seed ^ 0x707);
    const L5 = [0, 1, 2, 3, 4].map(() => { const o = {}; for (const k of KEYS) o[k] = Math.max(0, q[k] * (1 + CV[k] * r.g()) * (k === "vc" ? 0.78 + 0.06 * r() : 1)); return o; });
    const mk = micro(), ks = KEYS.filter((k, i) => i < 7 || mk.includes(k)), bad = (o, k) => { const [lo, hi] = tol(k, DEC.d[k]); return o[k] < lo - 1e-9 || o[k] > hi + 1e-9; };
    const out = {}; for (const k of ks) out[k] = L5.filter((o) => bad(o, k)).length;
    LOT = { L5, out, bad: L5.map((o) => ks.some((k) => bad(o, k))) };
  }
  const micro = () => KEYS.slice(7).filter((k) => DEC && DEC.d[k] >= NRV[k] * (Q().liq ? 0.075 : 0.15));
  function drawTable(c, x0, y0, w, big) {
    const q = Q(), sv = +P.srv, u = U(), fs = big ? 20 : 22, rh = big ? 34 : 38;
    c.fillStyle = "#ffffff"; c.fillRect(x0, y0, w, (big ? 16 : 14) * rh); c.strokeStyle = "#111827"; c.lineWidth = 3; c.strokeRect(x0 + 2, y0 + 2, w - 4, (big ? 16 : 14) * rh - 4);
    fit(c, "Шим тэжээлийн мэдээлэл", x0 + 14, y0 + rh * 0.6, w - 28, { px: fs + 4, w: 800, c: "#111827" });
    const cx = [x0 + 14, x0 + w * 0.5, x0 + w * 0.74, x0 + w - 12];
    fit(c, `100 ${u}-т`, cx[1], y0 + rh * 1.5, w * 0.2, { px: fs - 2, w: 700, c: "#111827" }); fit(c, `${sv} ${u}-т`, cx[2], y0 + rh * 1.5, w * 0.2, { px: fs - 2, w: 700, c: "#111827" }); if (big) fit(c, "%RI*", cx[3], y0 + rh * 1.5, w * 0.1, { px: fs - 2, w: 700, c: "#111827", a: "right" });
    if (!DEC) { fit(c, "Хүснэгт үүсгээгүй", x0 + w / 2, y0 + rh * 4, w - 40, { px: fs, a: "center", c: "#64748b" }); return; }
    const d = DEC.d, raw = DEC.raw, e = enOf(raw), por = (k) => k === "kj" ? Math.round(e.kj * sv / 100) + " кЖ / " + Math.round(e.kcal * sv / 100) + " ккал" : rnd(k, raw[k] * sv / 100)[0] + (k === "vc" || k === "ca" || k === "fe" ? " мг" : " г");
    const rows = ["kj", "f", "sf", "c", "s", "fb", "p", "salt", ...micro()];
    rows.forEach((k, i) => { const y = y0 + rh * (2.6 + i); c.fillStyle = "#111827"; c.fillRect(x0 + 10, y - rh / 2, w - 20, 1);
      fit(c, KN[k], cx[0], y, w * 0.34, { px: fs - 2, w: k === "sf" || k === "s" ? 500 : 700, c: "#111827" });
      fit(c, k === "kj" ? `${DEC.s.kj} кЖ / ${DEC.s.kcal} ккал` : DEC.s[k] + (k === "vc" || k === "ca" || k === "fe" ? " мг" : " г"), cx[1], y, w * 0.23, { px: fs - 2, w: 600, c: "#111827" });
      fit(c, por(k), cx[2], y, big ? w * 0.16 : w * 0.25, { px: fs - 2, w: 600, c: "#111827" });
      if (big) { const ri = k === "kj" ? e.kj * sv / 100 / RI.kj * 100 : RI[k] ? raw[k] * sv / 100 / RI[k] * 100 : raw[k] * sv / 100 / NRV[k] * 100; fit(c, nf(ri, 0) + " %", cx[3], y, w * 0.1, { px: fs - 2, w: 700, c: "#111827", a: "right" }); } });
    if (big) fit(c, "*Насанд хүрэгчийн лавлах хэрэглээ (8400 кЖ / 2000 ккал); аминдэм, эрдэс — NRV", x0 + 14, y0 + rh * 15.4, w - 28, { px: 16, w: 500, c: "#334155" });
  }
  function draw() {
    const q = Q(), ctx = mon.ctx, W = mon.W, H = mon.H;
    ctx.fillStyle = "#0b1020"; ctx.fillRect(0, 0, W, H); drawTable(ctx, 16, 14, 600, true);
    const x = 640, wR = W - x - 16; fit(ctx, q.n, x, 34, wR, { px: 20, w: 800, c: "#5eead4" });
    if (FP) ["Өөх", "Ханасан", "Сахар", "Давс"].forEach((n, i) => { const lv = FP[i], y = 70 + i * 46; ctx.fillStyle = FC[lv]; rr(ctx, x, y, wR, 38, 8); ctx.fill(); fit(ctx, `${n}: ${FN[lv]} (${DEC.s[["f", "sf", "s", "salt"][i]]} г/100)`, x + 12, y + 19, wR - 24, { px: 18, w: 700, c: "#0b1020" }); });
    else fit(ctx, "FOP: шалгаагүй", x, 90, wR, { px: 18, c: "#94a3b8" });
    let y = 270;
    if (CLR) { fit(ctx, CLR.name, x, y, wR, { px: 19, w: 800, c: CLR.ok ? "#4ade80" : "#f87171" }); fit(ctx, (CLR.ok ? "Зөвшөөрнө: " : "Хориглоно: ") + CLR.rule, x, y + 30, wR, { px: 16, w: 600, c: "#cbd5e1" }); y += 74; }
    if (LOT) { fit(ctx, `5 багцын шалгалт: ${LOT.bad.filter(Boolean).length} багц хазайлттай`, x, y, wR, { px: 19, w: 800, c: LOT.bad.some(Boolean) ? "#fbbf24" : "#4ade80" });
      Object.entries(LOT.out).filter(([, n]) => n).slice(0, 5).forEach(([k, n], i) => fit(ctx, `${KN[k].replace("— үүнээс ", "")}: ${n}/5 хүлцлээс гадуур`, x, y + 32 + i * 28, wR, { px: 17, w: 600, c: "#fca5a5" })); }
    mon.refresh();
    lcx.fillStyle = "#ffffff"; lcx.fillRect(0, 0, 512, 640); drawTable(lcx, 0, 0, 512, false); ltex.needsUpdate = true;
    for (const k in PK) PK[k][0].visible = k === q.shape; const pkg = PK[q.shape]; if (lpl.parent !== pkg[0]) pkg[0].add(lpl); lpl.position.set(0, pkg[2], pkg[1]); recol(X, pm, q.col);
    fopM.forEach((m, i) => recol(X, m, FP ? FC[FP[i]] : "#94a3b8"));
    lots.forEach((b, i) => recol(X, lotM[i], LOT ? (LOT.bad[i] ? "#f87171" : "#86efac") : "#e2e8f0"));
    const sv = `${+P.srv} ${U()}`; if (sScr._s !== sv) { sScr._s = sv; sScr.set(sv); } port.scale.set(Math.cbrt(+P.srv / 150), Math.cbrt(+P.srv / 150), Math.cbrt(+P.srv / 150)); recol(X, portM, q.col);
  }
  function setChart() {
    X.plotClear(); const q = Q();
    if (P.gr === "lots" && LOT) {
      X.chartCfg({ x: "Үзүүлэлт", y: "Багцын дундаж / шошго, %", type: "line", series: [], lines: [{ y: 100, n: "Шошгоны утга", c: "#16a34a" }] });
      X.bars(Object.keys(LOT.out).map((k) => [KN[k].replace("— үүнээс ", ""), mean(LOT.L5.map((o) => o[k])) / Math.max(1e-6, DEC.d[k]) * 100, LOT.out[k] ? "#ef4444" : "#22c55e"]));
    } else {
      X.chartCfg({ x: "Үзүүлэлт (1 порц)", y: "%RI", type: "line", series: [], lines: [{ y: 25, n: "25 %", c: "#94a3b8" }] });
      if (!DEC) { X.bars([]); return; } const raw = DEC.raw, e = enOf(raw), sv = +P.srv / 100, fc = (i) => FP ? FC[FP[i]] : "#64748b";
      X.bars([["Энерги", e.kj * sv / RI.kj * 100, "#7c3aed"], ["Өөх", raw.f * sv / RI.f * 100, fc(0)], ["Ханасан", raw.sf * sv / RI.sf * 100, fc(1)], ["НУ", raw.c * sv / RI.c * 100, "#0891b2"], ["Сахар", raw.s * sv / RI.s * 100, fc(2)], ["Уураг", raw.p * sv / RI.p * 100, "#e11d48"], ["Давс", raw.salt * sv / RI.salt * 100, fc(3)]]);
    }
  }
  const refresh = () => { draw(); setChart(); };
  const I = {
    title: "Хүнсний шошго: шим тэжээлийн хүснэгт, порц, %RI, гэрлэн дохио ба нэхэмжлэлийн босго",
    goal: "Бүтээгдэхүүний найрлагаас (лабораторийн шинжилгээ эсвэл жорын тооцоо) <b>энергийг</b> EU 1169/2011-ийн коэффициентоор тооцож, <b>дугуйлалтын дүрмээр</b> шим тэжээлийн хүснэгт үүсгэх, <b>порц ба %RI</b>, <b>гэрлэн дохионы FOP</b>-ийг тодорхойлох; сонгосон <b>нэхэмжлэлийг</b> EC 1924/2006-ийн босготой тулгаж, 5 үйлдвэрлэлийн багцын шинжилгээг <b>зөвшөөрөгдөх хазайлттай</b> харьцуулах.",
    kit: ["Бүтээгдэхүүний лабораторийн шинжилгээний дүн (3 давталт)", "Жорын тооцоо (найрлагын хүснэгт)", "Гал тогооны жин (порц)", "EU 1169/2011 XIII хавсралтын RI/NRV", "EC 1924/2006 нэхэмжлэлийн хавсралт", "Хүлцлийн удирдамж (ЕК, 2012)"],
    theory: "<p><b>Энерги</b> (EU 1169/2011 XIV хавсралт): кЖ = 37·өөх + 17·НУ + 17·уураг + 8·эслэг; ккал = 9·өөх + 4·НУ + 4·уураг + 2·эслэг. Давс = Na × 2.5.</p>" +
      "<p><b>Дугуйлалт</b> (ЕК-ийн удирдамж 2012): өөх, НУ, сахар, уураг, эслэг ≥ 10 г → 1 г; 0.5–10 г → 0.1 г; ≤ 0.5 г → «<0.5 г»; ханасан ≤ 0.1 г → «<0.1 г»; давс ≥ 1 г → 0.1 г, < 1 г → 0.01 г; аминдэм, эрдэс — 3 оронтой тоо.</p>" +
      "<p><b>%RI</b> = порцын агуулга / лавлах хэрэглээ (8400 кЖ, өөх 70, ханасан 20, НУ 260, сахар 90, уураг 50, давс 6 г). Аминдэм, эрдэс 100 г-д ≥ 15 % NRV (ундаа 100 мл-т ≥ 7.5 %) бол «их хэмжээ» гэж үзэж зааж болно.</p>" +
      "<p><b>FOP</b> (UK FSA 2016, хүнс 100 г-д): өөх ≤ 3 / > 17.5, ханасан ≤ 1.5 / > 5, сахар ≤ 5 / > 22.5, давс ≤ 0.3 / > 1.5 г; порц > 100 г бол порцоор (21/6/27/1.8 г) ч шалгана.</p>" +
      "<p><b>Хүлцэл:</b> НУ, сахар, уураг, эслэг < 10 г ±2 г, 10–40 г ±20 %, > 40 г ±8 г; өөх < 10 г ±1.5 г; ханасан < 4 г ±0.8 г; давс < 1.25 г ±0.375 г, бусад ±20 %; аминдэм −35…+50 %, эрдэс −35…+45 % (хадгалалтын хугацааны туршид).</p>",
    safety: "Шошгоны мэдээлэл хэрэглэгчийн эрүүл мэнд, харшилд шууд нөлөөлнө: харшил үүсгэгч бүрэлдэхүүнийг (сүү, глютен, самар г.м.) найрлагын жагсаалтад тодруулж, нэхэмжлэлийг баталгаажсан шинжилгээгээр л хий. Хуурамч, төөрөгдүүлэх нэхэмжлэл хуулиар хориотой.",
    steps: ["Бүтээгдэхүүн, порц, өгөгдлийн эх сурвалжийг сонгоно", "Энергийг тооцож, дугуйлалтын дүрмээр хүснэгт үүсгэнэ", "Порц ба %RI, гэрлэн дохиог тодорхойлно", "Нэхэмжлэлийг босготой тулгана", "5 багцын шинжилгээг хүлцэлтэй харьцуулна"],
    params: [
      { k: "prod", n: "Бүтээгдэхүүн", opts: Object.entries(PRD).map(([k, v]) => [k, v.n]), v: "yog" },
      { k: "srv", n: "Порцын хэмжээ", u: "г/мл", min: 10, max: 400, step: 5, v: 150 },
      { k: "src", n: "Утгын эх сурвалж", opts: [["lab", "Лабораторийн шинжилгээ"], ["rec", "Жорын тооцоо (найрлагын хүснэгт)"]], v: "lab" },
      { k: "claim", n: "Нэхэмжлэл", opts: Object.entries(CLM).map(([k, v]) => [k, v[0]]), v: "lowfat" },
      { k: "gr", n: "График", opts: [["ri", "%RI (1 порц)"], ["lots", "Багцын дундаж / шошго"]], v: "ri" },
    ],
    actions: [{ k: "make", n: "Хүснэгт үүсгэх (дугуйлах)", pri: true, icon: "tag" }, { k: "fop", n: "Гэрлэн дохио (FOP)", icon: "eye" }, { k: "claim", n: "Нэхэмжлэл шалгах", icon: "check" }, { k: "lots", n: "5 багцыг шинжлэх (хүлцэл)", icon: "flask" }, { k: "new", n: "Шинэ үйлдвэрлэлийн багцууд", icon: "shuffle" }],
    chart: { x: "Үзүүлэлт (1 порц)", y: "%RI", type: "line", series: [] },
    cols: ["Үзүүлэлт", "100 г-д (эх)", "Дугуйлсан", "Порцод", "%RI порц", "Шалгалт"],
    view: { pos: [0, 6.6, 12.4], target: [0, 1.6, -0.6] },
    reset() { seed = newSeed(); DEC = null; CLR = null; LOT = null; FP = null; X.result(null); refresh(); },
    onParam(k) {
      if (k === "prod") { X.setParam("srv", Q().srv); DEC = null; CLR = null; LOT = null; FP = null; }
      if (k === "src") { if (DEC) declare(); CLR = null; LOT = null; FP = null; }
      if (k === "srv" && DEC) FP = FP ? fopOf() : null;
      if (k === "claim") CLR = null;
      refresh();
    },
    onAction(k) {
      if (k === "new") { seed = newSeed(); if (DEC) declare(); LOT = null; X.note("Шинэ багцууд"); refresh(); return; }
      if (k !== "make" && !DEC) { X.note("Эхлээд хүснэгтийг үүсгэ", true); return; }
      if (k === "make") {
        declare(); X.step(1); const sv = +P.srv / 100, e = enOf(DEC.raw);
        X.row(["Энерги", `${nf(e.kj, 0)} кЖ`, `${DEC.s.kj} кЖ / ${DEC.s.kcal} ккал`, `${Math.round(e.kj * sv)} кЖ`, nf(e.kj * sv / RI.kj * 100, 0), "—"]);
        for (const kk of ["f", "sf", "c", "s", "fb", "p", "salt", ...micro()]) X.row([KN[kk].replace("— үүнээс ", ""), nf(DEC.raw[kk], 3), DEC.s[kk], rnd(kk, DEC.raw[kk] * sv)[0], nf(DEC.raw[kk] * sv / (RI[kk] || NRV[kk]) * 100, 0), P.src === "rec" ? "жорын тооцоо" : "шинжилгээ"]);
        X.step(2);
      } else if (k === "fop") { FP = fopOf(); X.step(2); X.row(["FOP", ...FP.map((l, i) => `${["Өөх", "Ханасан", "Сахар", "Давс"][i]}: ${FN[l]}`), "—"]); }
      else if (k === "claim") {
        const c = CLM[pk(CLM, P.claim, "lowfat")], ok2 = c[1](DEC.d, Q()); CLR = { name: c[0], ok: ok2, rule: c[2] }; X.step(3);
        X.row(["Нэхэмжлэл", c[0], c[2], "—", "—", ok2 ? "зөвшөөрнө ✓" : "хориглоно ✗"]);
      } else if (k === "lots") {
        runLots(); X.step(4); const nb = LOT.bad.filter(Boolean).length;
        for (const kk of Object.keys(LOT.out)) { const [lo, hi] = tol(kk, DEC.d[kk]); X.row([`Багц: ${KN[kk].replace("— үүнээс ", "")}`, `${nf(Math.min(...LOT.L5.map((o) => o[kk])), 2)}–${nf(Math.max(...LOT.L5.map((o) => o[kk])), 2)}`, DEC.s[kk], `${nf(Math.max(0, lo), 2)}–${nf(hi, 2)}`, "—", LOT.out[kk] ? `${LOT.out[kk]}/5 ✗` : "5/5 ✓"]); }
        const q = Q(), badK = Object.entries(LOT.out).filter(([, n]) => n).map(([kk]) => KN[kk].replace("— үүнээс ", ""));
        X.result(`<b>${q.n}:</b> ${P.src === "rec" ? "жорын тооцоогоор" : "лабораторийн шинжилгээгээр"} зарласан утгыг 5 багцын шинжилгээтэй тулгахад <b>${nb}/5 багц</b> хүлцлээс гадуур${badK.length ? ` (${badK.join(", ")})` : ""}. ` +
          `${P.src === "rec" && badK.length ? "Жорын тооцоо жигнэх, хатаах, хадгалахад гарах өөрчлөлтийг (ус алдах, аминдэм задрах) тооцдоггүй — шошгыг бүтээгдэхүүний шинжилгээгээр тогтоо. " : ""}` +
          `${q.vc > 5 ? "С аминдэмийг хадгалалтын хугацааны эцэст ч −35 %-аас дээш хангахаар нөөцтэй нэмнэ. " : ""}${CLR ? `Нэхэмжлэл ${CLR.name}: ${CLR.ok ? "босгыг хангана" : "хангахгүй"}. ` : ""}${FP ? `FOP: ${FP.map((l, i) => ["өөх", "ханасан", "сахар", "давс"][i] + " — " + FN[l]).join(", ")}.` : ""}`);
      }
      refresh(); X.sync();
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); spin += dt * 0.25; const pkg = PK[Q().shape][0]; pkg.rotation.y = Math.sin(spin) * 0.25; if (dirty && g10(dt)) { dirty = false; draw(); } },
    read() { const q = Q(), d = DEC?.d; return d ? [["Энерги", `${DEC.s.kj} кЖ / ${DEC.s.kcal} ккал`, "/100"], ["Порц", +P.srv, U()], ["Нэхэмжлэл", CLR ? (CLR.ok ? "зөвшөөрнө" : "хориглоно") : "—"]] : [["Бүтээгдэхүүн", q.n]]; },
    busy: () => false,
    snap: () => ({ seed, dec: !!DEC, fop: !!FP, clm: CLR ? 1 : 0, lots: !!LOT }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.seed, seed); if (s.dec) declare(); else DEC = null;
      FP = s.fop && DEC ? fopOf() : null; if (s.clm && DEC) { const c = CLM[pk(CLM, P.claim, "lowfat")]; CLR = { name: c[0], ok: c[1](DEC.d, Q()), rule: c[2] }; } else CLR = null;
      if (s.lots && DEC) runLots(); else LOT = null; dirty = true; refresh();
    },
    dispose() { ltex.dispose(); lpl.geometry.dispose(); lpl.material.dispose(); },
  };
  return I;
};

/* ======================= menu — өртөг хамгийн бага цэс (шугаман програмчлал) ======================= */
M.menu = (X) => {
  const P = X.p, g10 = gate(8);
  // 100 г идэх хэсэгт: ккал, уураг г, өөх г, НУ г, эслэг г, Ca мг, Fe мг, С мг, А мкг RAE, Na мг, үнэ ₮/100 г, дээд г/өдөр, дүрс, өнгө, бүлэг (m мах, v ногоо/жимс)
  const FD = [
    ["Гурил (гоймон, бууз)", 364, 10.3, 1.0, 76, 2.7, 15, 1.2, 0, 0, 2, 250, 400, "pile", "#f3ecdc", ""], ["Цагаан будаа", 360, 6.7, 0.6, 79, 1.0, 9, 0.8, 0, 0, 5, 420, 300, "pile", "#f8fafc", ""],
    ["Овъёос", 379, 13.2, 6.5, 67.7, 10.1, 52, 4.3, 0, 0, 6, 900, 120, "pile", "#dcc392", ""], ["Хонины мах", 294, 16.6, 25, 0, 0, 10, 1.9, 0, 0, 60, 1800, 250, "meat", "#b45252", "m"],
    ["Үхрийн мах (туранхай)", 180, 20, 11, 0, 0, 12, 2.6, 0, 0, 60, 2200, 250, "meat", "#9b2c2c", "m"], ["Үхрийн элэг", 135, 20.4, 3.6, 3.9, 0, 5, 4.9, 1.3, 4968, 69, 1500, 60, "meat", "#6b1d1d", "m"],
    ["Сүү 3.2 %", 61, 3.2, 3.2, 4.8, 0, 113, 0.03, 0, 46, 43, 300, 600, "cup", "#fbfaf2", ""], ["Тараг", 63, 3.5, 3.3, 4.7, 0, 121, 0.05, 0.5, 27, 46, 400, 400, "cup", "#f5f0e1", ""],
    ["Өндөг", 143, 12.6, 9.5, 0.7, 0, 56, 1.75, 0, 160, 142, 750, 150, "ball", "#fde68a", ""], ["Төмс", 77, 2.0, 0.1, 17.5, 2.2, 12, 0.8, 19.7, 0, 6, 150, 500, "ball", "#d6b77a", "v"],
    ["Лууван", 41, 0.9, 0.2, 9.6, 2.8, 33, 0.3, 5.9, 835, 69, 250, 300, "ball", "#f97316", "v"], ["Байцаа", 25, 1.3, 0.1, 5.8, 2.5, 40, 0.47, 36.6, 5, 18, 200, 400, "ball", "#a3e635", "v"],
    ["Алим", 52, 0.3, 0.2, 13.8, 2.4, 6, 0.12, 4.6, 3, 1, 600, 300, "ball", "#ef4444", "v"], ["Чацаргана", 82, 1.2, 7.0, 5.0, 4.0, 22, 0.4, 200, 120, 4, 1200, 60, "ball", "#f59e0b", "v"],
    ["Ургамлын тос", 884, 0, 100, 0, 0, 0, 0, 0, 0, 0, 600, 40, "bottle", "#fcd34d", ""],
  ].map(([n, kcal, p, f, c, fb, ca, fe, vc, va, na, pr, mx, sh, col, gr]) => ({ n, kcal, p, f, c, fb, ca, fe, vc, va, na, pr, mx, sh, col, gr }));
  const NF = FD.length;
  // хэрэгцээ (сургалтын утга, IOM/ДЭМБ): E ккал, p г, fb г, ca мг, fe мг, vc мг, va мкг (vaU — дээд хязгаар), na — Na-ийн дээд хязгаар мг
  const GRP = {
    man: { n: "Эрэгтэй 19–50", E: 2600, p: 56, fb: 30, ca: 1000, fe: 8, vc: 90, va: 900, vaU: 3000, na: 2000 },
    wom: { n: "Эмэгтэй 19–50", E: 2100, p: 46, fb: 25, ca: 1000, fe: 18, vc: 75, va: 700, vaU: 3000, na: 2000 },
    kid: { n: "Хүүхэд 9–13", E: 1900, p: 34, fb: 26, ca: 1300, fe: 8, vc: 45, va: 600, vaU: 1700, na: 1800 },
    preg: { n: "Жирэмсэн эмэгтэй (II–III улирал)", E: 2400, p: 71, fb: 28, ca: 1000, fe: 27, vc: 85, va: 770, vaU: 3000, na: 2000 },
  };
  const NUT = [["p", "Уураг", "г"], ["fb", "Эслэг", "г"], ["ca", "Кальци", "мг"], ["fe", "Төмөр", "мг"], ["vc", "С аминдэм", "мг"], ["va", "А аминдэм", "мкг"]];
  const BASE = [300, 100, 0, 200, 0, 0, 250, 0, 0, 150, 40, 50, 0, 0, 15]; // ердийн цэс, г/өдөр
  const G = () => GRP[pk(GRP, P.grp, "wom")];
  const price = (j) => { const f = FD[j], w = P.sea === "win"; return f.pr * (w ? (f.gr === "v" ? (j === 13 ? 1.6 : 1.7) : f.gr === "m" ? 0.9 : 1) : 1) * pf[j]; };
  const ub = (j) => (FD[j].gr === "m" && !P.meat ? 0 : FD[j].mx * +P.mxf / 100) / 100;
  // мөрүүд: [нэр, коэффициент(j), тэмдэг, rhs, түлхүүр]
  function rows(g, scale = {}) {
    const R = [], E = g.E, fm = +P.fmax / 100, k = (key) => (scale[key] || 1);
    R.push(["E≥", (j) => FD[j].kcal, ">", 0.97 * E * k("E"), "E"], ["E≤", (j) => FD[j].kcal, "<", 1.03 * E * k("E"), "Eu"]);
    for (const [key] of NUT) R.push([key, (j) => FD[j][key], ">", g[key] * k(key), key]);
    R.push(["vaU", (j) => FD[j].va, "<", g.vaU, "vaU"], ["na", (j) => FD[j].na, "<", g.na, "na"], ["fmax", (j) => 9 * FD[j].f - fm * FD[j].kcal, "<", 0, "fmax"], ["fmin", (j) => 9 * FD[j].f - 0.2 * FD[j].kcal, ">", 0, "fmin"]);
    for (let j = 0; j < NF; j++) R.push(["ub" + j, (q) => (q === j ? 1 : 0), "<", ub(j), "ub"]);
    return R;
  }
  function solveLP(scale) {
    const g = G(), R = rows(g, scale), c = FD.map((_, j) => price(j)), A = R.map((r) => FD.map((_, j) => r[1](j))), b = R.map((r) => r[3]), s = R.map((r) => r[2]);
    const out = lp(c, A, b, s); return out;
  }
  const totals = (x) => { const t = { kcal: 0, p: 0, f: 0, fb: 0, ca: 0, fe: 0, vc: 0, va: 0, na: 0, cost: 0 }; x.forEach((v, j) => { for (const k in t) if (k !== "cost") t[k] += v * FD[j][k]; t.cost += v * price(j); }); return t; };
  function bottleneck() { const g = G(); for (const [key, n] of NUT) { let mx = 0; for (let j = 0; j < NF; j++) mx += ub(j) * FD[j][key]; if (mx < g[key]) return `${n}: хамгийн ихдээ ${nf(mx, 0)} < ${g[key]}`; } return "энерги эсвэл өөхний хязгаар зөрчилдөж байна"; }

  /* ---- 3D: 15 хүнсний тавиур ---- */
  X.add(X.rbox(9.6, 0.1, 3.4, 0.04, "#e7e0d4", { r: 0.8 }), -1.2, 0, 0);
  const SL = FD.map((f, j) => {
    const x = -5.0 + (j % 5) * 1.9, z = -1.15 + Math.floor(j / 5) * 1.15, plate = X.cyl(0.42, 0.36, 0.05, "#f8fafc", { r: 0.3 }); X.add(plate, x, 0.1, z);
    const m = f.sh === "pile" ? X.cyl(0.02, 0.36, 0.34, f.col, { r: 0.9 }) : f.sh === "meat" ? X.rbox(0.56, 0.22, 0.38, 0.06, f.col, { r: 0.7 }) : f.sh === "cup" ? X.cyl(0.24, 0.2, 0.42, f.col, { r: 0.3 }) : f.sh === "bottle" ? X.cyl(0.12, 0.14, 0.6, f.col, { op: 0.85, r: 0.2 }) : X.sphere(0.22, f.col, { seg: 16 });
    if (f.sh === "ball") m.position.y = 0.2; const gg = new T.Group(); gg.add(m); X.add(gg, x, 0.15, z); X.tag(plate, `${f.n}: ${f.kcal} ккал, Fe ${f.fe} мг, С ${f.vc} мг / 100 г`);
    const lb = X.label("", [x, 0.85, z]); lb.show(false); return { gg, lb, x, z };
  });
  const pn = panel(X, 3.4, 2.1, 5.6, 1.0, -1.6, { px: 960, tag: "Цэсийн оновчлолын хуудас" });

  /* ---- төлөв ---- */
  let seed = 1, pf = new Array(NF).fill(1), SOLN = null, BASEC = null, SH = null, dirty = true;
  const setPf = () => { const r = rng(seed ^ 0x9e); pf = FD.map(() => 1 + 0.12 * r.g()); };
  function showX(x) { SL.forEach((s, j) => { const g = x ? x[j] * 100 : 0, k = Math.cbrt(clamp(g / 200, 0, 3)); s.gg.visible = g >= 1; s.gg.scale.setScalar(Math.max(0.05, k)); s.lb.show(g >= 1); if (g >= 1) s.lb.set(`${FD[j].n.split(" (")[0]} ${grp(g)} г`); }); }
  function cov(t) { const g = G(); return [["Энерги", t.kcal / g.E * 100], ...NUT.map(([k, n]) => [n, t[k] / g[k] * 100]), ["Na (дээд)", t.na / g.na * 100], ["Өөх %E", 9 * t.f / t.kcal * 100 / +P.fmax * 100]]; }
  function draw() {
    const g = G(), rowsS = [["Бүлэг", `${g.n}, ${grp(g.E)} ккал`], ["Улирал / мах", `${P.sea === "win" ? "өвөл" : "зун"} / ${P.meat ? "оролцоно" : "хасна"}`]];
    if (SOLN?.x) { const t = totals(SOLN.x); rowsS.push(["Оновчтой цэсийн үнэ", `${grp(t.cost)} ₮/өдөр`, "#4ade80"], ["Энерги / өөх %E", `${grp(t.kcal)} ккал / ${nf(9 * t.f / t.kcal * 100, 0)} %`], ["Fe / С / А", `${nf(t.fe, 1)} мг / ${nf(t.vc, 0)} мг / ${grp(t.va)} мкг`], ["Хүнсний тоо", `${SOLN.x.filter((v) => v * 100 >= 1).length} нэр`]); }
    else if (SOLN?.inf) rowsS.push(["Шийд", "байхгүй", "#f87171"], ["Хязгаарлагч", bottleneck(), "#fbbf24"]);
    if (BASEC) rowsS.push(["Ердийн цэс", `${grp(BASEC.cost)} ₮, хангалт ${BASEC.ok}/${NUT.length + 1}`]);
    if (SH) rowsS.push(["Сүүдрийн үнэ (хамгийн их)", SH[0] ? `${SH[0][0]}: ${nf(SH[0][1], 1)} ₮/${SH[0][2]}` : "—"]);
    sheet(pn.scr, "ЦЭСИЙН ОНОВЧЛОЛ — " + g.n, rowsS, SOLN?.x ? "Бүх шаардлага хангагдсан, өртөг хамгийн бага" : SOLN?.inf ? "Шийдгүй — хязгаарлалтыг сулруул эсвэл баяжуулсан хүнс нэм" : "Оновчлох товчийг дар", SOLN?.x ? "#4ade80" : SOLN?.inf ? "#f87171" : "#94a3b8");
  }
  function setChart() {
    X.plotClear();
    const src = SOLN?.x ? totals(SOLN.x) : BASEC ? BASEC.t : null;
    if (P.gr === "cost" && SOLN?.x) { X.chartCfg({ x: "Хүнс", y: "₮ / өдөр", type: "line", series: [] }); X.bars(SOLN.x.map((v, j) => [FD[j].n.split(" ")[0], v * price(j), FD[j].col]).filter((b) => b[1] > 1)); return; }
    X.chartCfg({ x: "Шим бодис", y: "Хэрэгцээний %", type: "line", series: [], lines: [{ y: 100, n: "100 %", c: "#16a34a" }] });
    if (!src) { X.bars([]); return; }
    X.bars(cov(src).map(([n, v], i) => [n, v, i >= 7 ? (v > 100 ? "#ef4444" : "#22c55e") : v < 99.5 ? "#ef4444" : "#22c55e"]));
  }
  const refresh = () => { draw(); setChart(); };
  function optimize(silent) {
    SOLN = solveLP(); SH = null;
    if (!SOLN.x) { showX(null); if (!silent) { X.note("Шийдгүй: " + bottleneck(), true); X.row(["Шийдгүй", "—", "—", "—", "—", bottleneck()]); } return; }
    showX(SOLN.x); if (silent) return; X.step(1);
    SOLN.x.forEach((v, j) => { if (v * 100 >= 1) X.row([FD[j].n, grp(v * 100), grp(v * price(j)), grp(v * FD[j].kcal), nf(v * FD[j].p, 1), nf(v * FD[j].fe, 2)]); });
    const t = totals(SOLN.x); X.row(["НИЙТ", grp(sum([...SOLN.x]) * 100), grp(t.cost), grp(t.kcal), nf(t.p, 1), nf(t.fe, 1)]);
  }
  function shadow() {
    if (!SOLN?.x) { X.note("Эхлээд оновчтой шийд ол", true); return; }
    const z0 = SOLN.z, g = G(), out = [];
    for (const [key, n, u] of NUT) { const r = solveLP({ [key]: 1.05 }); const dz = r.x ? (r.z - z0) / (0.05 * g[key]) : Infinity; if (dz > 1e-3) out.push([n, dz, u, 0.05 * g[key]]); }
    { const r = solveLP({ E: 1.05 }); if (r.x && r.z - z0 > 1e-3) out.push(["Энерги", (r.z - z0) / (0.05 * g.E), "ккал", 0.05 * g.E]); }
    out.sort((a, b) => b[1] * b[3] - a[1] * a[3]); SH = out; X.step(3);
    out.forEach(([n, v, u, d]) => X.row([`Сүүдрийн үнэ: ${n}`, `+${nf(d, 0)} ${u}`, Number.isFinite(v) ? `+${grp(v * d)} ₮` : "шийдгүй", "—", "—", Number.isFinite(v) ? `${nf(v, 2)} ₮/${u}` : "∞"]));
    const t = totals(SOLN.x), bind = out.map((o) => o[0]);
    X.result(`<b>Оновчтой цэс (${g.n}, ${P.sea === "win" ? "өвөл" : "зун"}):</b> ${SOLN.x.map((v, j) => v * 100 >= 1 ? `${FD[j].n} ${grp(v * 100)} г` : "").filter(Boolean).join(", ")} — <b>${grp(t.cost)} ₮/өдөр</b>${BASEC ? ` (ердийн цэс ${grp(BASEC.cost)} ₮, ${BASEC.ok}/${NUT.length + 1} шаардлага)` : ""}.<br>` +
      `Идэвхтэй (хязгаарлагч) шаардлага: ${bind.length ? bind.join(", ") : "зөвхөн энерги ба дээд хэмжээ"}. Сүүдрийн үнэ нь тухайн шаардлагыг 1 нэгжээр өсгөхөд өдрийн өртөг хэдээр нэмэгдэхийг харуулна — хамгийн «үнэтэй» шим бодис нь баяжуулалт, нэмэлтийн эхний зорилт.` +
      `${t.va > G().va * 2.5 ? " А аминдэм элгээс ихээр орж байна — дээд хязгаарт (UL) ойртсон." : ""}${P.grp === "preg" ? " Жирэмсэн үед Fe 27 мг-ийг зөвхөн хүнсээр хангахад үнэтэй/боломжгүй — төмрийн нэмэлт, баяжуулсан гурил шаардлагатай." : ""}`);
  }
  function baseC() { const t = totals(BASE.map((g) => g / 100)), c = cov(t); return { t, c, cost: t.cost, ok: c.slice(1, 7).filter((q) => q[1] >= 99.5).length + (c[7][1] <= 100 ? 1 : 0) }; }
  function baseline() {
    BASEC = baseC(); const t = BASEC.t, c = BASEC.c;
    X.step(2); X.row(["Ердийн цэс", grp(sum(BASE)), grp(t.cost), grp(t.kcal), nf(t.p, 1), nf(t.fe, 1)]);
    X.note(`Ердийн цэс: ${grp(t.cost)} ₮, дутуу: ${c.slice(1, 7).filter((q) => q[1] < 99.5).map((q) => q[0]).join(", ") || "байхгүй"}`);
  }
  const I = {
    title: "Цэс төлөвлөлт: шаардлага хангах, үнийг багасгах шугаман програмчлал",
    goal: "15 хүнсний найрлага, үнээр <b>өдрийн өртөгийг хамгийн бага</b> байлгаж энерги, уураг, эслэг, Ca, Fe, С ба А аминдэмийн <b>шаардлагыг хангах</b>, Na ба А аминдэмийн дээд хязгаар, өөхний энергийн хувь, хүнс тус бүрийн дээд хэмжээг <b>хязгаарлалт</b> болгон симплекс аргаар бодох; ердийн цэстэй харьцуулж, <b>сүүдрийн үнээр</b> хамгийн өндөр өртөгтэй шим бодисыг тодорхойлох.",
    kit: ["Хүнсний найрлагын хүснэгт (100 г идэх хэсэг)", "Зах зээлийн үнийн судалгаа (₮/100 г)", "Шим тэжээлийн хэрэгцээ (RDA/AI, UL)", "Шугаман програмчлалын шийдэгч (симплекс)"],
    theory: "<p><b>Загвар (Stigler, 1945; Dantzig):</b> min Σc<sub>j</sub>x<sub>j</sub>; Σa<sub>ij</sub>x<sub>j</sub> ≥ RDA<sub>i</sub>; Σa<sub>kj</sub>x<sub>j</sub> ≤ UL<sub>k</sub>; 0.97E ≤ Σe<sub>j</sub>x<sub>j</sub> ≤ 1.03E; 0.20·E<sub>x</sub> ≤ 9·Σf<sub>j</sub>x<sub>j</sub> ≤ f<sub>max</sub>·E<sub>x</sub>; 0 ≤ x<sub>j</sub> ≤ u<sub>j</sub>.</p>" +
      "<p><b>Хоёр үет симплекс:</b> I үе — хиймэл хувьсагчийн нийлбэрийг багасгаж боломжит шийд олно (> 0 бол шийдгүй); II үе — өртөгийг багасгана. Бландын дүрэм эргэлдэхээс сэргийлнэ.</p>" +
      "<p><b>Сүүдрийн үнэ</b> (хос хувьсагч) y<sub>i</sub> = ∂z*/∂b<sub>i</sub> ≈ Δz/Δb — шаардлагыг 5 %-иар өсгөж дахин бодсоноор үнэлнэ. y<sub>i</sub> > 0 бол тухайн хязгаарлалт идэвхтэй.</p>" +
      "<p>Оновчтой цэс ихэвчлэн цөөн хүнс (≤ хязгаарлалтын тоо) агуулж, хүлээн авахад хэцүү байдаг — хүнс тус бүрийн дээд хэмжээ, олон янз байдлын хязгаарлалтаар засна (WHO/FAO Optifood зарчим).</p>",
    safety: "Оновчлолын үр дүн нь зөвлөмж — бодит цэсийг хоол зүйч соёл, амт, хүртээмж, харшлыг харгалзан батална. А аминдэмийн дээд хязгаарыг (элэг) жирэмсэн эмэгтэйд онцгой анхаар.",
    steps: ["Зорилтот бүлэг, улирал, хязгаарлалтыг сонгоно", "Ердийн цэсийн өртөг, хангалтыг тооцно", "Симплексээр өртөг хамгийн бага цэсийг олно", "Сүүдрийн үнээр хязгаарлагч шим бодисыг тодорхойлно"],
    params: [
      { k: "grp", n: "Зорилтот бүлэг", opts: Object.entries(GRP).map(([k, v]) => [k, v.n]), v: "wom" },
      { k: "sea", n: "Улирал (үнэ)", opts: [["sum", "Зун"], ["win", "Өвөл (ногоо, жимс үнэтэй)"]], v: "sum" },
      { k: "meat", n: "Мах, элэг оруулах", bool: true, v: true },
      { k: "mxf", n: "Хүнс тус бүрийн дээд хэмжээ", u: "%", min: 50, max: 150, step: 10, v: 100 },
      { k: "fmax", n: "Өөхний дээд хувь", u: "%E", min: 25, max: 40, step: 1, v: 35 },
      { k: "gr", n: "График", opts: [["cov", "Хэрэгцээний хангалт"], ["cost", "Өртгийн бүтэц"]], v: "cov" },
    ],
    actions: [{ k: "opt", n: "Оновчлох (симплекс)", pri: true, icon: "play" }, { k: "base", n: "Ердийн цэстэй харьцуулах", icon: "board" }, { k: "shadow", n: "Сүүдрийн үнэ", icon: "info" }, { k: "price", n: "Үнийн хэлбэлзэл (±12 %)", icon: "shuffle" }],
    chart: { x: "Шим бодис", y: "Хэрэгцээний %", type: "line", series: [] },
    cols: ["Хүнс", "г/өдөр", "₮/өдөр", "ккал", "Уураг, г", "Fe, мг"],
    view: { pos: [0, 7.6, 11.4], target: [-0.6, 0.6, -0.4] },
    reset() { seed = newSeed(); pf = new Array(NF).fill(1); SOLN = null; BASEC = null; SH = null; showX(BASE.map((g) => g / 100)); X.result(null); refresh(); },
    onParam(k) { if (k !== "gr") { SH = null; if (SOLN) optimize(true); if (BASEC) BASEC = baseC(); } refresh(); },
    onAction(k) {
      if (k === "opt") optimize(false);
      else if (k === "base") { baseline(); showX(BASE.map((g) => g / 100)); SOLN = null; SH = null; }
      else if (k === "shadow") shadow();
      else if (k === "price") { seed = newSeed(); setPf(); SH = null; if (SOLN) optimize(true); X.step(0); X.note("Зах зээлийн үнэ өөрчлөгдөв — дахин оновчил"); }
      refresh(); X.sync();
    },
    tick(dt) { if (dirty && g10(clamp(fin(dt), 0, 0.05))) { dirty = false; draw(); } },
    read() { if (SOLN?.x) { const t = totals(SOLN.x); return [["Өртөг", grp(t.cost), "₮/өдөр"], ["Энерги", grp(t.kcal), "ккал"], ["Хүнсний тоо", SOLN.x.filter((v) => v * 100 >= 1).length]]; } return [["Бүлэг", G().n], ["Шийд", SOLN?.inf ? "байхгүй" : "—"]]; },
    busy: () => false,
    snap: () => ({ seed, pr: pf.some((v) => v !== 1), opt: !!SOLN, base: !!BASEC, sh: !!SH }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.seed, seed); if (s.pr) setPf(); else pf = new Array(NF).fill(1);
      BASEC = s.base ? baseC() : null;
      if (s.opt) optimize(true); else { SOLN = null; showX(BASE.map((g) => g / 100)); } SH = null; dirty = true; refresh();
    },
    dispose() {},
  };
  return I;
};

/* ======================= data — 24 цагийн хоолны мэдээлэл, найрлагын хүснэгт, EAR-ийн дутагдал ======================= */
M.data = (X) => {
  const P = X.p, g10 = gate(8);
  // med — хүн амын хэрэглээний медиан (эр ×1.15, эм ×0.85), cvB — хүн хоорондын, cvW — хоног хоорондын CV; fc — чанасан хүнснээс орох хувь, rf — хадгалалтын коэффициент (сургалтын утга)
  const NUT = {
    ca: { n: "Кальци", u: "мг", ear: [800, 800], med: 560, cvB: 0.35, cvW: 0.5, fc: 0.3, rf: 0.95, hi: 2000 },
    vc: { n: "С аминдэм", u: "мг", ear: [75, 60], med: 62, cvB: 0.45, cvW: 0.8, fc: 0.6, rf: 0.55, hi: 260 },
    va: { n: "А аминдэм (RAE)", u: "мкг", ear: [625, 500], med: 480, cvB: 0.4, cvW: 1.1, fc: 0.4, rf: 0.85, hi: 2400 },
    zn: { n: "Цайр", u: "мг", ear: [9.4, 6.8], med: 8.6, cvB: 0.3, cvW: 0.4, fc: 0.5, rf: 0.95, hi: 24 },
  };
  const NU = () => NUT[pk(NUT, P.nut, "ca")], NMAX = 300;
  function sim() {
    const nu = NU(), r = rng(seed ^ 0xd47a), N = clamp(+P.N | 0, 10, NMAX), sB = Math.sqrt(Math.log(1 + nu.cvB ** 2)), sW = Math.sqrt(Math.log(1 + nu.cvW ** 2)), pe = +P.pe / 100, sP = Math.sqrt(Math.log(1 + pe * pe));
    const bias = P.meth === "ampm" ? 0.96 : 0.85, rfac = P.ret ? 1 : 1 - nu.fc + nu.fc / nu.rf, k2 = Math.round(N * +P.rep / 100), pp = [];
    for (let i = 0; i < N; i++) {
      const sx = i % 2, U = nu.med * (sx ? 0.85 : 1.15) * Math.exp(sB * r.g());
      const day = () => U * Math.exp(sW * r.g() - sW * sW / 2) * bias * (1 + 0.04 * r.g()) * Math.exp(sP * r.g() - sP * sP / 2) * rfac;
      const d1 = day(), d2 = day(); pp.push({ sx, U, R: i < k2 ? [d1, d2] : [d1], ear: nu.ear[sx] });
    }
    // NRC/ISU (хялбаршуулсан): log хэмжүүрт хоног доторх s²_w-г давхар өдрөөс, хүн хоорондын s²_b = s²_1өдөр − s²_w; хувь хүний дунджийг агшаана
    const y = pp.map((p) => p.R.map(Math.log)), yb = y.map((a) => mean(a)), m = mean(yb), pairs = y.filter((a) => a.length === 2);
    const sw2 = pairs.length >= 2 ? mean(pairs.map((a) => (a[0] - a[1]) ** 2 / 2)) : null, s1 = sdev(y.map((a) => a[0])) ** 2, sb2 = Math.max(1e-6, s1 - (sw2 ?? 0));
    pp.forEach((p, i) => { p.d1 = p.R[0]; p.mn = mean(p.R); p.adj = sw2 == null ? p.d1 : Math.exp(m + (yb[i] - m) * Math.sqrt(sb2 / (sb2 + sw2 / p.R.length))); });
    const st = (k) => { const v = pp.map((p) => p[k]), so = v.slice().sort((a, b) => a - b); return { mean: mean(v), med: so[so.length >> 1], sd: sdev(v), pr: pp.filter((p) => p[k] < p.ear).length / pp.length * 100 }; };
    return { pp, N, k2, sw2, sb2, s1, S: { d1: st("d1"), mn: st("mn"), adj: st("adj"), U: st("U") }, bias, rfac };
  }

  /* ---- 3D ---- */
  X.add(X.rbox(2.8, 0.08, 1.5, 0.03, "#a07850", { r: 0.6 }), -5.0, 0.9, 0.5); [[-6.2, -0.1], [-3.8, -0.1], [-6.2, 1.1], [-3.8, 1.1]].forEach(([x, z]) => X.add(X.box(0.08, 0.9, 0.08, "#6b4f35"), x, 0, z));
  [[-5.0, -0.5], [-5.0, 1.55]].forEach(([x, z]) => { X.add(X.rbox(0.8, 0.5, 0.7, 0.05, "#334155"), x, 0, z); X.add(X.rbox(0.8, 0.8, 0.1, 0.04, "#334155"), x, 0.5, z + (z < 0 ? -0.32 : 0.32)); });
  const tab = X.screen(0.8, 0.52, { px: 400, bg: "#0b1220" }); tab.mesh.rotation.x = -1.1; X.add(tab.mesh, -5.6, 1.05, 0.6); X.tag(tab.mesh, "Планшет: 24 цагийн ярилцлагын програм (5 шатлалт)");
  const atl = X.screen(1.1, 0.7, { px: 440, bg: "#f8fafc" }); atl.mesh.rotation.x = -Math.PI / 2 + 0.12; X.add(atl.mesh, -4.6, 1.0, 0.5); X.tag(atl.mesh, "Хоолны зургийн атлас — порцын хэмжээ A/B/C");
  atl.set((c, W, H) => { c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); [0.5, 0.75, 1].forEach((s, i) => { const x = W * (0.18 + i * 0.32), y = H * 0.48; c.fillStyle = "#e5e7eb"; c.beginPath(); c.arc(x, y, 62, 0, TAU); c.fill(); c.fillStyle = "#d97706"; c.beginPath(); c.arc(x, y, 48 * s, 0, TAU); c.fill(); txt(c, "ABC"[i], x, H * 0.88, { px: 30, w: 800, a: "center", c: "#0f172a" }); }); txt(c, "Будаатай хуурга", W / 2, 32, { px: 26, w: 800, a: "center", c: "#0f172a" }); });
  [0.3, 0.55, 0.8].forEach((f, i) => { const x = -4.0 + i * 0.32; X.add(X.cyl(0.13, 0.09, 0.12, "#f1f5f9", { r: 0.3 }), x, 0.94, 1.05); X.add(X.cyl(0.1, 0.1, 0.1 * f, "#d97706", { r: 0.8 }), x, 0.96, 1.05); });
  X.add(X.rbox(8.0, 0.06, 3.9, 0.03, "#cbd5e1", { r: 0.9 }), 3.7, 0, -0.2);
  const bodyG = new T.CylinderGeometry(0.06, 0.08, 0.3, 8); bodyG.translate(0, 0.15, 0); const headG = new T.SphereGeometry(0.055, 10, 8); headG.translate(0, 0.37, 0);
  const crowdM = new T.MeshStandardMaterial({ roughness: 0.6 }), headM = new T.MeshStandardMaterial({ color: X.col("#e7c9a9"), roughness: 0.7 });
  const crowd = new T.InstancedMesh(bodyG, crowdM, NMAX), heads = new T.InstancedMesh(headG, headM, NMAX); X.g.add(crowd); X.g.add(heads); X.tag(crowd, "Түүврийн оролцогчид (өнгө: саарал — ярилцаагүй, цэнхэр — ярилцсан, улаан — EAR-аас доош, ногоон — хангалттай)");
  const _m = new T.Matrix4(), CG = ["#64748b", "#3b82f6", "#ef4444", "#22c55e"].map((h) => X.col(h));
  function place(N) { for (let i = 0; i < NMAX; i++) { if (i < N) _m.makeTranslation(0.0 + (i % 25) * 0.3, 0.06, -1.9 + Math.floor(i / 25) * 0.3); else _m.makeScale(0, 0, 0); crowd.setMatrixAt(i, _m); heads.setMatrixAt(i, _m); } crowd.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; }
  function paint(fn) { for (let i = 0; i < NMAX; i++) crowd.setColorAt(i, CG[fn(i)]); crowd.instanceColor.needsUpdate = true; }
  const pn = panel(X, 3.2, 2.0, -4.0, 1.05, -2.2, { px: 960, tag: "Судалгааны боловсруулалтын хуудас" });

  /* ---- төлөв ---- */
  let seed = 1, st = 0, R = null, job = null, dirty = true, shown = 0;
  const DN = { d1: "1 өдрийн түүхий", mn: "Хүний дундаж (1–2 өдөр)", adj: "NRC/ISU тохируулсан" };
  const colorBy = () => { const k = pk(DN, P.dist, "adj"); paint((i) => !R || i >= R.N ? 0 : st < 3 ? (i < shown ? 1 : 0) : R.pp[i][k] < R.pp[i].ear ? 2 : 3); };
  function draw() {
    const nu = NU(), rows = [["Шим бодис / EAR", `${nu.n}: эр ${nu.ear[0]}, эм ${nu.ear[1]} ${nu.u}`], ["Түүвэр / 2 дахь өдөр", `${+P.N} хүн / ${Math.round(+P.N * +P.rep / 100)} хүн`], ["Ярилцлагын арга", P.meth === "ampm" ? "5 шатлалт (AMPM)" : "1 шатлалт", P.meth === "ampm" ? null : "#fbbf24"]];
    if (R && st >= 2) { rows.push(["1 өдөр: дундаж / % < EAR", `${nf(R.S.d1.mean, 0)} ${nu.u} / ${nf(R.S.d1.pr, 1)} %`], ["Хадгалалтын коэф.", P.ret ? "хэрэглэсэн" : `хэрэглээгүй (×${nf(R.rfac, 2)})`, P.ret ? null : "#fbbf24"]); }
    if (R && st >= 3) rows.push(["s²ᵥ / s²ᵦ (log)", R.sw2 == null ? "2 дахь өдөр алга" : `${nf(R.sw2, 3)} / ${nf(R.sb2, 3)}`, R.sw2 == null ? "#f87171" : null], ["Тохируулсан % < EAR", `${nf(R.S.adj.pr, 1)} % (жинхэнэ ${nf(R.S.U.pr, 1)} %)`, "#4ade80"]);
    sheet(pn.scr, "24 ЦАГИЙН ХООЛНЫ СУДАЛГАА — " + nu.n, rows, job ? `Ярилцлага ${Math.min(shown, R ? R.N : 0)} / ${+P.N}…` : st === 0 ? "Ярилцлага хийх" : st === 1 ? "Найрлагын хүснэгтээр боловсруул" : st === 2 ? "Тархалтыг тохируулж EAR-тай тулга" : "Дүгнэлт бэлэн", job ? "#38bdf8" : st === 3 ? "#4ade80" : "#94a3b8");
    tab.set(job ? ["Ярилцлага " + Math.min(shown, +P.N), "шат " + (1 + (Math.floor(job.t * 3) % 5)) + "/5"] : [st ? "Бүртгэл: " + (R ? R.N + R.k2 : 0) : "Бэлэн", P.meth === "ampm" ? "AMPM" : "1 шат"]);
  }
  function setChart() {
    X.plotClear(); const nu = NU(), B = 30, hi = nu.hi, w = hi / B;
    X.chartCfg({ x: `${nu.n}, ${nu.u}/өдөр`, y: "Оролцогчдын хувь, %", type: "line", xr: [0, hi], series: [{ n: "1 өдөр", c: "#94a3b8" }, { n: "NRC/ISU тохируулсан", c: "#2563eb" }, { n: "Жинхэнэ (загвар)", c: "#16a34a" }],
      lines: nu.ear[0] === nu.ear[1] ? [{ x: nu.ear[0], n: "EAR", c: "#e11d48" }] : [{ x: nu.ear[0], n: "EAR эр", c: "#e11d48" }, { x: nu.ear[1], n: "EAR эм", c: "#f97316" }] });
    if (!R || st < 2) return;
    const h = (k) => { const c = new Array(B).fill(0); for (const p of R.pp) c[clamp(Math.floor(p[k] / w), 0, B - 1)]++; return c.map((v, i) => [(i + 0.5) * w, v / R.N * 100]); };
    X.plotSet(0, h("d1")); if (st >= 3) { X.plotSet(1, h("adj")); X.plotSet(2, h("U")); }
  }
  const refresh = () => { draw(); setChart(); colorBy(); };
  function rowsOut() {
    const nu = NU(), put = (k, n) => { const s = R.S[k]; X.row([n, k === "mn" || k === "adj" ? R.N + " (" + R.k2 + "×2)" : R.N, nf(s.mean, 0), nf(s.med, 0), nf(s.sd, 0), nf(s.pr, 1)]); };
    if (st === 2) put("d1", "1 өдөр (түүхий)");
    if (st === 3) { put("mn", "Хүний дундаж"); put("adj", "NRC/ISU тохируулсан"); put("U", "Жинхэнэ хэрэглээ (загвар)");
      const e = R.S.adj.pr - R.S.U.pr, e1 = R.S.d1.pr - R.S.U.pr;
      X.result(`<b>${nu.n} (${R.N} хүн, ${R.k2} хүнд 2 дахь өдөр):</b> % < EAR — 1 өдрийн тархалтаар <b>${nf(R.S.d1.pr, 1)} %</b>, NRC/ISU тохируулгаар <b>${nf(R.S.adj.pr, 1)} %</b>, жинхэнэ ${nf(R.S.U.pr, 1)} % (алдаа ${e1 >= 0 ? "+" : ""}${nf(e1, 1)} → ${e >= 0 ? "+" : ""}${nf(e, 1)} пункт).<br>` +
        `1 өдрийн хэрэглээнд хоног хоорондын хэлбэлзэл (s²ᵥ = ${R.sw2 == null ? "тодорхойгүй" : nf(R.sw2, 3)}) нэмэгдэж тархалт өргөсдөг тул хоёр сүүл хэтэрдэг; EAR-ийн босгын арга (IOM 2000) зөвхөн «ердийн хэрэглээ»-ний тархалтад хүчинтэй. ` +
        `${R.k2 < 30 ? "2 дахь өдрийн түүвэр < 30 хүн — s²ᵥ-ийн үнэлгээ тогтворгүй. " : ""}${P.meth === "ampm" ? "" : "1 шатлалт ярилцлага мартсан хоол, хачирыг орхиж хэрэглээг ~15 % дутуу үнэлнэ. "}${P.ret ? "" : `Хадгалалтын коэффициентгүй тооцсон тул чанасан хүнсний ${nu.n.toLowerCase()} ×${nf(R.rfac, 2)} хэтэрсэн. `}${+P.pe > 25 ? "Порцын алдаа их — атлас, загварыг сайжруул." : ""}`);
    }
  }
  const I = {
    title: "24 цагийн хоолны мэдээлэл: найрлагын хүснэгтээр боловсруулах, ердийн хэрэглээ ба EAR-ийн дутагдлын хувь",
    goal: "Хүн амын түүвэрт <b>24 цагийн давтан ярилцлага</b> (1 ба 5 шатлалт) хийж, порцыг зургийн атласаар үнэлэн <b>найрлагын хүснэгт</b> ба <b>хадгалалтын коэффициентоор</b> шим бодисын хэрэглээ болгох; 2 дахь өдрийн дэд түүврээр хоног доторх ба хүн хоорондын хэлбэлзлийг салгаж (<b>NRC/ISU</b>) ердийн хэрэглээний тархалтыг тооцоод <b>EAR-ийн босгоор</b> дутагдлын хувийг тодорхойлох.",
    kit: ["24 цагийн ярилцлагын протокол (USDA AMPM 5 шат)", "Хоолны зургийн атлас, порцын загвар", "Үндэсний хүнсний найрлагын хүснэгт, жорын задаргаа", "Хадгалалтын коэффициент (USDA)", "EAR (IOM 2000–2011)", "Статистикийн програм"],
    theory: "<p><b>Хэрэглээ:</b> I = Σ m<sub>j</sub>·c<sub>j</sub>/100·RF<sub>j</sub>, m — порц (г), c — найрлага (100 г-д), RF — чанахад хадгалалт.</p>" +
      "<p><b>Ердийн хэрэглээ (NRC 1986, ISU):</b> log хэмжүүрт s²<sub>w</sub> = Σ(y<sub>1</sub> − y<sub>2</sub>)²/2n, s²<sub>b</sub> = s²<sub>1өдөр</sub> − s²<sub>w</sub>; тохируулсан утга y′ = ȳ + (ȳ<sub>i</sub> − ȳ)·√(s²<sub>b</sub>/(s²<sub>b</sub> + s²<sub>w</sub>/k<sub>i</sub>)).</p>" +
      "<p><b>EAR-ийн босгын арга:</b> дутагдлын хувь ≈ P(ердийн хэрэглээ < EAR) — хэрэгцээ ба хэрэглээ хамааралгүй, хэрэгцээний тархалт тэгш хэмтэй, хэрэглээний хэлбэлзэл хэрэгцээнийхээс их үед хүчинтэй (Fe-д тохирохгүй — магадлалын арга).</p>" +
      "<p><b>Алдааны эх үүсвэр:</b> мартсан хоол (1 шатлалтад ~15 % дутуу), порцын үнэлгээ, найрлагын хүснэгтийн тохироо, хадгалалтын коэффициент, хоног хоорондын хэлбэлзэл (С, А аминдэмд CV 80–110 %).</p>",
    safety: "Оролцогчийн мэдээлэлтэй зөвшөөрөл, нууцлалыг хангаж, хувийн мэдээллийг кодлон хадгална; ёс зүйн хорооны зөвшөөрөлтэй судалгаа хий. Ярилцлагад шүүмжлэлгүй, чиглүүлэхгүй асуулт тавина.",
    steps: ["Түүвэр, шим бодис, ярилцлагын аргыг сонгоно", "24 цагийн ярилцлага хийж, порцыг атласаар үнэлнэ", "Найрлагын хүснэгт, хадгалалтын коэффициентоор боловсруулна", "2 дахь өдрөөр хэлбэлзлийг салгаж тархалтыг тохируулна", "EAR-ийн босгоор дутагдлын хувийг тооцож дүгнэнэ"],
    params: [
      { k: "nut", n: "Шим бодис", opts: Object.entries(NUT).map(([k, v]) => [k, v.n]), v: "ca" },
      { k: "N", n: "Түүврийн хэмжээ", u: "хүн", min: 50, max: 300, step: 10, v: 150 },
      { k: "rep", n: "2 дахь өдөр ярилцсан хувь", u: "%", min: 0, max: 100, step: 5, v: 30 },
      { k: "meth", n: "Ярилцлагын арга", opts: [["ampm", "5 шатлалт (USDA AMPM)"], ["one", "1 шатлалт (энгийн)"]], v: "ampm" },
      { k: "pe", n: "Порцын үнэлгээний алдаа (CV)", u: "%", min: 5, max: 40, step: 5, v: 20 },
      { k: "ret", n: "Хадгалалтын коэффициент хэрэглэх", bool: true, v: true },
      { k: "dist", n: "Оролцогчийн өнгө", opts: Object.entries(DN), v: "adj" },
    ],
    actions: [{ k: "survey", n: "Ярилцлага хийх", pri: true, icon: "users" }, { k: "fct", n: "Найрлагын хүснэгтээр боловсруулах", icon: "board" }, { k: "adj", n: "Тархалт тохируулах ба EAR", icon: "check" }, { k: "new", n: "Шинэ түүвэр", icon: "shuffle" }],
    chart: { x: "Хэрэглээ", y: "Оролцогчдын хувь, %", type: "line", series: [] },
    cols: ["Арга", "N", "Дундаж", "Медиан", "SD", "% < EAR"],
    view: { pos: [0.6, 8.2, 13.8], target: [0.6, 0.8, -0.4] },
    reset() { seed = newSeed(); st = 0; R = null; job = null; shown = 0; place(+P.N | 0); X.result(null); refresh(); },
    onParam(k) {
      if (k === "N" || k === "rep" || k === "meth" || k === "pe") { st = 0; R = null; shown = 0; place(clamp(+P.N | 0, 10, NMAX)); X.result(null); }
      else if ((k === "nut" || k === "ret") && st >= 2) { R = sim(); st = 2; X.result(null); rowsOut(); }
      refresh();
    },
    onAction(k) {
      if (job) { X.note("Ярилцлага үргэлжилж байна", true); return; }
      if (k === "survey") { R = sim(); st = 0; shown = 0; job = { t: 0, d: 3.0 }; X.step(0); }
      else if (k === "fct") { if (st < 1) { X.note("Эхлээд ярилцлага хий", true); return; } R = sim(); st = 2; X.step(2); rowsOut(); }
      else if (k === "adj") { if (st < 2) { X.note("Эхлээд найрлагын хүснэгтээр боловсруул", true); return; } R = sim(); st = 3; X.step(3); X.step(4); if (R.sw2 == null) X.note("2 дахь өдрийн мэдээлэлгүй — тархалтыг тохируулах боломжгүй", true); rowsOut(); }
      else if (k === "new") { seed = newSeed(); st = 0; R = null; shown = 0; X.result(null); X.note("Шинэ санамсаргүй түүвэр"); }
      refresh(); X.sync();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (job) { job.t += dt; const f = job.t / job.d, n = Math.floor(f * (R ? R.N : 0)); if (n !== shown) { shown = n; if (g10(dt)) { colorBy(); draw(); } }
        if (f >= 1) { job = null; shown = R ? R.N : 0; st = 1; X.step(1); X.row(["Ярилцлага", R.N, `${R.k2} хүн 2 удаа`, P.meth === "ampm" ? "5 шат" : "1 шат", `порц CV ${+P.pe} %`, "—"]); refresh(); X.sync(); } }
      else if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { const nu = NU(); return R && st >= 2 ? [["% < EAR (1 өдөр)", nf(R.S.d1.pr, 1), "%"], ["% < EAR (тохируулсан)", st >= 3 ? nf(R.S.adj.pr, 1) : "—", "%"], ["Дундаж хэрэглээ", nf(R.S.d1.mean, 0), nu.u]] : [["Шат", ["бэлэн", "ярилцсан", "боловсруулсан", "дүгнэсэн"][st]]]; },
    busy: () => !!job,
    snap: () => ({ seed, st }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = seedOf(s.seed, seed); st = num(s.st, 0, 3, 0) | 0; R = st ? sim() : null; shown = R ? R.N : 0; place(clamp(+P.N | 0, 10, NMAX)); dirty = true; refresh();
    },
    dispose() { bodyG.dispose(); headG.dispose(); crowdM.dispose(); headM.dispose(); },
  };
  place(150); paint(() => 0);
  return I;
};

L.sim("nutr", (X, mode, sub) => (M[mode] || M.prox)(X, sub));
})();
