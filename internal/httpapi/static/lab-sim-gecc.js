/* surgalt.mn — лабораторийн хөдөлгүүр «gecc»: эдийн засгийн газарзүй (салбар econgeo) — орон зайн нөөц, үнэлгээ, байршлын шинжилгээ. SGGeoKit + SGBizKit дээр;
   SGGeoData ашиглахгүй — гадарга, бүс нутаг, хот, орд, үзмэр бүгд seed-ээр үүсгэсэн ЗОХИОМОЛ сургалтын өгөгдөл; коэффициент, үнэ, зардал нь «сургалтын утга».
   Тайз: баруун талд 3D гадарга (G.terrain), зүүн талд газрын зургийн самбар (G.board, дарж томруулна).
   renew  — нарны цацраг (insol × налуу, чиг × үүлшил — Ангстрём–Прескотт) ба салхины (өндөр, хяр → хурд, шилжилтийн илтгэгч α, Вейбулл → чадлын нягт)
            боломжийн зураг; хязгаарлалт (хамгаалалттай газар, суурин, налуу, сүлжээ хүртэлх зай), жинлэсэн давхцуулалт, станцын жилийн үйлдвэрлэл ба CF.
   tour   — үзмэрийн нөөцийн үнэлгээ (онцлог, гоо зүй, хадгалалт, дэд бүтэц, хүртээмж — зардал-зай, харагдац — viewshed), зах зээлийн урсгал (таталцлын
            загвар), улирлын хэлбэлзэл, даац (Сифуэнтес: PCC → RCC → ECC), Батлерын аяллын бүсийн амьдралын мөчлөг.
   resval — шороон ордын геологийн ба эдийн засгийн нөөц (хилийн агуулга), олборлолтын хурд → NPV муруй, түрээс (Хотеллинг), экосистемийн үйлчилгээ
            (ой, ус, бэлчээр) га-д, хорогдуулалтын хувь, гурван хувилбарын NPV.
   region — 6 бүс × 6 салбарын ажил эрхлэлт: байршлын коэффициент (LQ), shift-share (үндэсний өсөлт, салбарын бүтэц, өрсөлдөх чадвар), Кругманы мэргэшлийн
            индекс, Гуверын төвлөрлийн коэффициент, экспортын суурь ба үржүүлэгч; 3D багана-газрын зураг.
   gis    — хотын гудамжны сүлжээгээр зардал-зай (аяллын хугацаа), Хаффын загвар: магадлалын гадарга, зах зээлийн бүс, борлуулалтын таамаг, шинэ дэлгүүрийн
            байршил ба каннибализм; 3D хот, худалдан авагчдын урсгал. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T3 = window.THREE; if (!KIT || !BIZ || !T3) return;
const { clamp, lerp, nf, nfi, pack, seed0, tx } = KIT, { rx, hash, money, huff } = BIZ;
const { terrain, grid, gstats, slope, aspect, tpi, edt, costDist, viewshed, sun, insol, bil, cmap, lut, legendBar, drawGrid, fill, d8, acc, noise } = GK;
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const LG = (x) => (BIZ.lgamma || BIZ.st.lgamma)(x);

/* ======================= нийтлэг туслах ======================= */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const arr = (v, n) => (Array.isArray(v) ? v.slice(-n) : []);
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const h2a = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const DIRN = ["хойд", "зүүн хойд", "зүүн", "зүүн өмнөд", "өмнөд", "баруун өмнөд", "баруун", "баруун хойд"];
const dirOf = (a) => (!(a >= 0) ? "хавтгай" : DIRN[Math.round(a / 45) % 8]);
const usd = (v) => (Number.isFinite(v) ? (Math.abs(v) >= 1e9 ? nf(v / 1e9, 2) + " тэрбум $" : nf(v / 1e6, Math.abs(v) < 1e7 ? 2 : 1) + " сая $") : "—");
// тайзны байрлал: самбар зүүн талд (налуу), гадарга баруун талд — хоёулаа харагдана
const TER = { size: 6.2, at: [3.2, 0, -0.6] }, BRD = { w: 6.5, at: [-3.45, 0, 1.05] };
const view = (K) => K.view({ w: 14.4, h: 7.2, target: [0, K.small ? 1.9 : 1.0, -0.4], dir: [0, 0.62, 1] });
const LEL = lut("elev"), hyp = (lo, rng) => (z) => { const q = Math.round(clamp((z - lo) / (rng || 1), 0, 1) * 150 + 20) * 3; return [LEL[q], LEL[q + 1], LEL[q + 2]]; };
const DC = new Map();
function dem(seed, kind, n, ext, o = {}) {
  const cell = Math.round(ext / (n - 1)), key = [seed, kind, n, cell, o.relief ?? ""].join("|"); let g = DC.get(key); if (g) return g;
  g = terrain(seed, { n, kind, cell, relief: o.relief }); DC.set(key, g); if (DC.size > 8) DC.delete(DC.keys().next().value); return g;
}
const lp = (T, i, j, lift = 0) => T.c2w(i, j, lift).sub(T.g.position); // T.g-ийн локал координат (хүүхэд объектод)
const wa = (T, i, j, lift = 0) => { const v = T.c2w(i, j, lift); return [v.x, v.y, v.z]; }; // дэлхийн координат (шошгонд)
function lxyz(T, g, i, j, lift, out) { out[0] = -T.W / 2 + T.W * i / (g.w - 1); out[1] = T.yOf(bil(g, i, j)) + lift; out[2] = -T.D / 2 + T.D * j / (g.h - 1); return out; }
const ijOf = (g, px, py) => [Math.round(clamp(px, 0, 100) / 100 * (g.w - 1)), Math.round(clamp(py, 0, 100) / 100 * (g.h - 1))];
const ring = (ci, cj, a, b, r, n = 72) => { const o = []; for (let q = 0; q <= n; q++) { const t = q / n * TAU, u = Math.cos(t) * a, v = Math.sin(t) * b;
  o.push([ci + u * Math.cos(r) - v * Math.sin(r), cj + u * Math.sin(r) + v * Math.cos(r)]); } return o; };
function clipRuns(pts, w, h) { const out = []; let cur = []; for (const p of pts) { if (p[0] < 0 || p[1] < 0 || p[0] > w - 1 || p[1] > h - 1) { if (cur.length > 1) out.push(cur); cur = []; }
  else cur.push(p); } if (cur.length > 1) out.push(cur); return out; }
/* самбар (1024 × 640) */
function bHead(c, W, t, sub) { c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, 640); c.fillStyle = "#14213d"; c.fillRect(0, 0, W, 54);
  tx(c, t, 16, 28, { s: 25, w: 800, c: "#f8fafc", max: W - 40 - (sub ? 330 : 0) }); if (sub) tx(c, sub, W - 16, 28, { s: 17, w: 600, c: "#93c5fd", a: "right", max: 320 }); }
function bMap(c, g, fn, x, y, s) { const h = s * g.h / g.w; drawGrid(c, g, fn, x, y, s, h); c.strokeStyle = "#475569"; c.lineWidth = 2; c.strokeRect(x, y, s, h); const k = s / g.w;
  return { s: k, X: (i) => x + (i + 0.5) * k, Y: (j) => y + (j + 0.5) * k }; }
function kv(c, x, y, w, rows, fs = 18, lh = 27) { rows.forEach(([k, v, col], q) => { const yy = y + q * lh; tx(c, k, x, yy, { s: fs, w: 600, c: "#cbd5e1", max: w * 0.6 });
  tx(c, v, x + w, yy, { s: fs, w: 800, c: col || "#f8fafc", a: "right", max: w * 0.4 - 6 }); }); return y + rows.length * lh; }
function swl(c, x, y, items, w, fs = 16, lh = 24) { items.forEach(([t, col], q) => { const yy = y + q * lh; c.fillStyle = col; c.fillRect(x, yy - 8, 18, 16); c.strokeStyle = "rgba(255,255,255,.4)";
  c.lineWidth = 1; c.strokeRect(x + 0.5, yy - 7.5, 17, 15); tx(c, t, x + 26, yy, { s: fs, w: 600, c: "#e2e8f0", max: w - 26 }); }); return y + items.length * lh; }
function dot(c, x, y, r, fill, stroke = "#0f172a", lw = 2) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
function pathL(c, F, pts, col, lw, dash) { c.beginPath(); pts.forEach(([i, j], q) => (q ? c.lineTo(F.X(i), F.Y(j)) : c.moveTo(F.X(i), F.Y(j)))); c.strokeStyle = col; c.lineWidth = lw;
  c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }
function cross(c, x, y, col = "#ffffff") { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 13, 0, TAU); c.moveTo(x - 21, y); c.lineTo(x + 21, y); c.moveTo(x, y - 21); c.lineTo(x, y + 21);
  c.stroke(); dot(c, x, y, 5, "#ef4444", "#ffffff"); }
// хүснэгт (харанхуй самбарт): cols, rows, cw харьцаа, hl(r, c) → өнгө | null
function btab(c, x, y, w, rh, cols, rows, cw, hl, fs = 16) {
  const sum = cw.reduce((a, b) => a + b, 0), W = cw.map((v) => w * v / sum); let xx = x; c.fillStyle = "#1e293b"; c.fillRect(x, y, w, rh);
  cols.forEach((s, i) => { tx(c, s, xx + 6, y + rh / 2, { s: fs, w: 800, c: "#93c5fd", max: W[i] - 10 }); xx += W[i]; });
  rows.forEach((r, k) => { const yy = y + rh * (k + 1); xx = x; r.forEach((v, i) => { c.fillStyle = (hl && hl(k, i)) || (k % 2 ? "#0f1a2e" : "#0b1220"); c.fillRect(xx, yy, W[i], rh);
    tx(c, v, xx + 6, yy + rh / 2, { s: fs, w: i ? 700 : 600, c: "#f1f5f9", max: W[i] - 10 }); xx += W[i]; }); });
  c.strokeStyle = "#334155"; c.lineWidth = 1.5; c.strokeRect(x, y, w, rh * (rows.length + 1)); return y + rh * (rows.length + 1);
}

const M = {};

/* ======================= renew — сэргээгдэх эрчим хүчний байршил ======================= */
const LAT = 47, PR = 0.8, TILT = 1.1, DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const WF0 = [0.86, 0.9, 1.06, 1.26, 1.2, 0.98, 0.84, 0.8, 0.9, 1.02, 1.1, 0.96], WF = WF0.map((v) => v * 12 / WF0.reduce((s, x) => s + x, 0)); // салхины сарын индекс (хавар их)
let SUNM = null;
// сар бүрийн нарны байрлал (цаг тутам) ба цэлмэг тэнгэрийн шууд/сарнисан цацраг; H0 — агаар мандлын дээд хилийн өдрийн нийлбэр (insol)
function sunTab() {
  if (SUNM) return SUNM; SUNM = [];
  for (let m = 0; m < 12; m++) { const doy = Math.round(15 + 30.42 * m), hs = []; let den = 0;
    for (let h = 4.25; h <= 20; h += 0.5) { const s = sun(LAT, doy, h); if (!(s.alt > 1)) continue; const a = s.alt * D2R, z = s.az * D2R, am = 1 / (Math.sin(a) + 0.50572 * Math.pow(s.alt + 6.07995, -1.6364));
      const ib = 1361 * Math.pow(0.7, Math.pow(am, 0.678)), id = 0.1 * ib; hs.push([Math.cos(a) * Math.sin(z), Math.cos(a) * Math.cos(z), Math.sin(a), ib, id]); den += ib * Math.sin(a) + id; }
    SUNM.push({ doy, H0: insol(LAT, doy) / 3.6, hs, den, days: DAYS[m] }); }
  return SUNM;
}
// салхин турбины (2 МВт ангиллын) чадлын муруй × Вейбуллын тархалт → чадлын коэффициент
function wcf(v, k) {
  if (!(v > 0)) return 0; const c = v / Math.exp(LG(1 + 1 / k)); let e = 0;
  for (let u = 0.25; u < 30; u += 0.25) { const x = u / c, f = (k / c) * Math.pow(x, k - 1) * Math.exp(-Math.pow(x, k)), p = u < 3 || u > 25 ? 0 : u >= 12 ? 1 : (u * u * u - 27) / 1701; e += f * p * 0.25; }
  return e;
}
M.renew = (X, K, B, G) => {
  const SM = K.small, P = X.p, N = G.low ? 65 : 97, EXT = 5760, TNM = { hill: "Толгодот газар", mount: "Уулархаг газар", plain: "Тал" }, NPART = G.low ? 90 : 220;
  const LYN = { res: "нөөцийн зураг", cons: "хязгаарлалт", suit: "тохиромжийн зураг" }, EXN = ["зөвшөөрөгдөнө", "хамгаалалттай газар", "суурингийн бүс", "налуу хэт их"];
  const st = { seed: seed0(), log: [], seen: 0 }, _v = [0, 0, 0], PRN = rx(97);
  let T = null, g = null, hy = null, S, A, TP, SOL = null, WND = null, PD = null, DG, SU = null, EXC = null, PZ, sv = null, sm = { max: 1, ok: 0, rmin: 0, rmax: 1 }, gl = [], pz = null, vil = null;
  let gLine = null, pzRing = null, pyl = null, hou = null, solG = null, parts = null, pp = null, lbS, lbV, lbP, lbL; const wG = [];
  const brd = G.board(1024, 640, { ...BRD, title: "Сэргээгдэх эрчим хүчний боломжийн зураг" });
  function layout() {
    const R = rx(hash(st.seed, "renew")), n = g.w, j0 = (0.25 + 0.5 * R()) * (n - 1), j1 = (0.25 + 0.5 * R()) * (n - 1), ph = R() * 6; gl = [];
    for (let q = 0; q <= 12; q++) { const u = q / 12; gl.push([u * (n - 1), clamp(lerp(j0, j1, u) + Math.sin(u * 5 + ph) * n * 0.04, 1, n - 2)]); }
    const up = (j0 + j1) / 2 > (n - 1) / 2;
    pz = { i: (0.3 + 0.4 * R()) * (n - 1), j: (up ? 0.2 : 0.8) * (n - 1), a: (0.13 + 0.05 * R()) * n, b: (0.08 + 0.04 * R()) * n, r: R() * Math.PI };
    const vi = (R() < 0.5 ? 0.2 : 0.8) * (n - 1); vil = { i: vi, j: clamp(lerp(j0, j1, vi / (n - 1)) + (up ? -1 : 1) * n * 0.09, 3, n - 4) };
  }
  function masks() {
    const n = g.w * g.h, m = new Uint8Array(n); PZ = new Uint8Array(n);
    for (let q = 0; q < gl.length - 1; q++) { const [a0, b0] = gl[q], [a1, b1] = gl[q + 1], Ls = Math.ceil(Math.hypot(a1 - a0, b1 - b0) * 3);
      for (let s = 0; s <= Ls; s++) m[Math.round(lerp(b0, b1, s / Ls)) * g.w + Math.round(lerp(a0, a1, s / Ls))] = 1; }
    DG = edt(m, g.w, g.h, g.cell); const bf = 500 / g.cell, cr = Math.cos(pz.r), sr = Math.sin(pz.r);
    for (let j = 0, k = 0; j < g.h; j++) for (let i = 0; i < g.w; i++, k++) { const dx = i - pz.i, dy = j - pz.j, u = dx * cr + dy * sr, v = -dx * sr + dy * cr;
      PZ[k] = (u / pz.a) ** 2 + (v / pz.b) ** 2 <= 1 ? 2 : (u / (pz.a + bf)) ** 2 + (v / (pz.b + bf)) ** 2 <= 1 ? 1 : 0; }
  }
  // нүд бүрийн жилийн нарны цацраг (налуу гадарга дээр), кВт·ц/м²: H = Σ H0·kt·(налуу/хэвтээ харьцаа)·хоног; kt = 0.25 + 0.5·(1 − үүлшил)
  function solar() {
    const SU0 = sunTab(), kt = 0.25 + 0.5 * (1 - +P.cloud / 100), n = g.w * g.h; if (!SOL || SOL.a.length !== n) SOL = grid(g.w, g.h, 0, g.cell);
    for (let k = 0; k < n; k++) { const b = S.a[k] * D2R, as = A.a[k] >= 0 ? A.a[k] * D2R : 0, sb = Math.sin(b), nE = sb * Math.sin(as), nN = sb * Math.cos(as), nU = Math.cos(b), sk = (1 + nU) / 2; let tot = 0;
      for (const M0 of SU0) { let s1 = 0; for (const h of M0.hs) { const cs = nE * h[0] + nN * h[1] + nU * h[2]; s1 += h[3] * (cs > 0 ? cs : 0) + h[4] * sk; } tot += M0.H0 * kt * M0.days * s1 / M0.den; }
      SOL.a[k] = tot; }
  }
  // салхи: v = v0·(өндөр, хярын өсгөлт)·(h/10)^α; чадлын нягт = ½ρv³·Γ(1+3/k)/Γ(1+1/k)³; ρ = 1.225·e^(−z/8434)
  function wind() {
    const n = g.w * g.h, k = +P.kw, gm = Math.exp(LG(1 + 3 / k) - 3 * LG(1 + 1 / k)), zs = gstats(g), sh = Math.pow(+P.hub / 10, +P.alpha);
    if (!WND || WND.a.length !== n) { WND = grid(g.w, g.h, 0, g.cell); PD = grid(g.w, g.h, 0, g.cell); }
    for (let q = 0; q < n; q++) { const z = g.a[q], v = +P.v0 * clamp(1 + 0.0009 * (z - zs.mean) + 0.5 * Math.tanh(TP.a[q] / 40), 0.45, 1.9) * sh, rho = 1.225 * Math.exp(-z / 8434);
      WND.a[q] = v; PD.a[q] = 0.5 * rho * v * v * v * gm; }
  }
  function suit() {
    const sol = P.tech === "solar", R0 = sol ? SOL : PD, rs = gstats(R0), lim = sol ? 10 : 15, vb = sol ? 300 : 1000, wR = +P.wR, wGg = +P.wG, wS = +P.wS, ws = wR + wGg + wS || 1, n = g.w * g.h;
    if (!EXC || EXC.length !== n) { EXC = new Uint8Array(n); SU = grid(g.w, g.h, 0, g.cell); } let mx = 0, okc = 0;
    for (let k = 0; k < n; k++) { const i = k % g.w, j = (k / g.w) | 0, dv = Math.hypot(i - vil.i, j - vil.j) * g.cell, e = P.prot && PZ[k] ? 1 : dv < vb ? 2 : S.a[k] > lim ? 3 : 0; EXC[k] = e;
      const r = (R0.a[k] - rs.min) / ((rs.max - rs.min) || 1), gs = 1 - clamp(DG.a[k] / 4000, 0, 1), ss = 1 - clamp(S.a[k] / lim, 0, 1), v = e ? 0 : (wR * r + wGg * gs + wS * ss) / ws;
      SU.a[k] = v; if (v > mx) mx = v; if (!e) okc++; }
    sm = { max: mx, ok: okc / n, rmin: rs.min, rmax: rs.max };
  }
  function site() {
    const [i, j] = ijOf(g, +P.px, +P.py), k = j * g.w + i, cap = +P.cap, kt = 0.25 + 0.5 * (1 - +P.cloud / 100), b = S.a[k] * D2R, as = A.a[k] >= 0 ? A.a[k] * D2R : 0, sb = Math.sin(b);
    const nE = sb * Math.sin(as), nN = sb * Math.cos(as), nU = Math.cos(b), sk = (1 + nU) / 2, ms = [], mw = []; let Es = 0, Ew = 0;
    sunTab().forEach((M0, m) => { let s1 = 0; for (const h of M0.hs) { const cs = nE * h[0] + nN * h[1] + nU * h[2]; s1 += h[3] * (cs > 0 ? cs : 0) + h[4] * sk; }
      const es = cap * M0.H0 * kt * M0.days * s1 / M0.den * PR * TILT, ew = cap * 24 * M0.days * wcf(WND.a[k] * WF[m], +P.kw) * 0.9;
      ms.push([m + 1, +es.toFixed(1)]); mw.push([m + 1, +ew.toFixed(1)]); Es += es; Ew += ew; });
    sv = { i, j, k, z: g.a[k], sl: S.a[k], asp: A.a[k], sol: SOL.a[k], v: WND.a[k], pd: PD.a[k], dg: DG.a[k], ex: EXC[k], pz: PZ[k], su: SU.a[k], Es, Ew, cfs: Es / (cap * 8760), cfw: Ew / (cap * 8760) };
    X.plotSet(0, ms); X.plotSet(1, mw); place();
  }
  const colorFn = (z, i, j) => {
    const k = j * g.w + i, Ly = P.layer;
    if (Ly === "res") { const R0 = P.tech === "solar" ? SOL : PD, t = (R0.a[k] - sm.rmin) / ((sm.rmax - sm.rmin) || 1); return cmap(P.tech === "solar" ? "heat" : "viridis", clamp(t, 0, 1)); }
    if (Ly === "cons") { const e = EXC[k], b = hy(z); if (e === 1) return mix(b, [22, 163, 74], 0.65); if (e === 2) return mix(b, [168, 85, 247], 0.6); if (e === 3) return mix(b, [87, 83, 78], 0.7);
      if (PZ[k]) return mix(b, [134, 239, 172], 0.45); const d = DG.a[k]; return d < 1000 ? mix(b, [253, 224, 71], 0.5) : d < 2500 ? mix(b, [254, 243, 199], 0.3) : b; }
    return EXC[k] ? mix(hy(z), [55, 55, 66], 0.75) : cmap("viridis", clamp(SU.a[k] / (sm.max || 1), 0, 1));
  };
  function mkSolar() { const grp = new T3.Group(); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const p = X.box(0.085, 0.006, 0.05, "#1e3a8a", { r: 0.25, m: 0.4 });
    p.position.set((c - 2.5) * 0.095, 0.035, (r - 1.5) * 0.085); p.rotation.x = 0.7; grp.add(p); const lg = X.box(0.006, 0.035, 0.006, "#94a3b8"); lg.position.set((c - 2.5) * 0.095, 0, (r - 1.5) * 0.085); grp.add(lg); }
    return grp; }
  function mkTurb() { const grp = new T3.Group(), tw = X.cyl(0.006, 0.011, 0.42, "#e5e7eb", { r: 0.4 }), nac = X.box(0.045, 0.022, 0.022, "#f1f5f9"), rot = new T3.Group(); nac.position.y = 0.42;
    rot.position.set(-0.026, 0.431, 0); for (let q = 0; q < 3; q++) { const b = X.box(0.004, 0.2, 0.012, "#f8fafc"); b.rotation.x = q * TAU / 3; rot.add(b); } grp.add(tw, nac, rot); grp.rot = rot; return grp; }
  function scene() {
    T = G.terrain(g, { size: TER.size, hx: 2.2, at: TER.at, color: colorFn, tag: "Газрын гадарга — дарж станцын цэг сонгоно",
      pick: (i, j) => { X.setParam("px", Math.round(i / (g.w - 1) * 100)); X.setParam("py", Math.round(j / (g.h - 1) * 100)); site(); draw(); X.step(3); } });
    gLine = T.line(gl, "#f59e0b", { max: 24, lift: 0.11, r: 0.012 }); pyl = K.inst(K.rodGeo(), 13, { parent: T.g }); hou = K.inst(K.boxGeo(), 10, { parent: T.g });
    pzRing = T.segs([], "#16a34a", { op: 0.95, lift: 0.04 }); solG = mkSolar(); T.g.add(solG); for (let q = 0; q < 3; q++) { const t = mkTurb(); T.g.add(t); wG.push(t); }
    parts = G.parts(NPART, { size: 0.05, color: "#e0f2fe", parent: T.g }); pp = new Float32Array(NPART * 2);
    lbS = K.label("Станц", [0, 0, 0], { cls: "hot" }); lbV = K.label("Суурин (сум)", [0, 0, 0], { wide: true }); lbP = K.label("Хамгаалалттай газар", [0, 0, 0], { wide: true });
    lbL = K.label("Цахилгаан дамжуулах шугам", [0, 0, 0], { wide: true });
  }
  function objects() {
    gLine.set(gl); for (let q = 0; q < 13; q++) { const [i, j] = gl[q]; pyl.seg(q, lp(T, i, j, 0), lp(T, i, j, 0.11), 0.008); pyl.color(q, "#78716c"); }
    const R = rx(hash(st.seed, "vil")); for (let q = 0; q < 10; q++) { const p = lp(T, clamp(vil.i + R.g() * 1.6, 0, g.w - 1), clamp(vil.j + R.g() * 1.6, 0, g.h - 1));
      hou.set(q, p.x, p.y, p.z, 0.05, 0.03 + R() * 0.025, 0.04, R() * 3); hou.color(q, q % 3 ? "#f1f5f9" : "#fca5a5"); }
    pzRing.set(clipRuns(ring(pz.i, pz.j, pz.a, pz.b, pz.r), g.w, g.h)); lbV.at(wa(T, vil.i, vil.j, 0.3)); lbP.at(wa(T, pz.i, pz.j, 0.25)); lbL.at(wa(T, gl[10][0], gl[10][1], 0.3));
    for (let q = 0; q < NPART; q++) { pp[q * 2] = PRN() * (g.w - 1); pp[q * 2 + 1] = PRN() * (g.h - 1); }
  }
  function place() {
    if (!T || !sv) return; const sol = P.tech === "solar"; solG.visible = sol; T.place(solG, sv.i, sv.j); const sp = 330 / g.cell;
    wG.forEach((t, q) => { t.visible = !sol; T.place(t, sv.i, clamp(sv.j + (q === 0 ? 0 : q === 1 ? -sp : sp), 0, g.h - 1)); }); parts.g.visible = !sol;
    lbS.at(wa(T, sv.i, sv.j, sol ? 0.3 : 0.7)).set(sol ? `Нарны станц · ${nf(sv.Es / 1000, 1)} ГВт·ц/жил` : `Салхин парк · ${nf(sv.Ew / 1000, 1)} ГВт·ц/жил`);
  }
  function paint() { T.recolor(colorFn); draw(); }
  function draw() {
    if (!sv) return; const c = brd.ctx, W = 1024, sol = P.tech === "solar";
    bHead(c, W, `${sol ? "Нарны цахилгаан станц" : "Салхин парк"} — ${LYN[P.layer]}`, `${TNM[P.kind]} · ${nf(EXT / 1000, 2)} × ${nf(EXT / 1000, 2)} км`);
    const F = bMap(c, g, colorFn, 14, 68, 558); pathL(c, F, gl, "#f59e0b", 4); pathL(c, F, ring(pz.i, pz.j, pz.a, pz.b, pz.r), "#22c55e", 3, [9, 6]); dot(c, F.X(vil.i), F.Y(vil.j), 9, "#c084fc");
    cross(c, F.X(sv.i), F.Y(sv.j)); const x = 592, w = 416; let y = 84;
    if (P.layer === "res") { tx(c, sol ? "Жилийн нарны цацраг (налуу дээр), кВт·ц/м²" : `Салхины чадлын нягт (${P.hub} м), Вт/м²`, x, y, { s: 17, w: 700, c: "#e2e8f0", max: w });
      legendBar(c, sol ? "heat" : "viridis", sm.rmin, sm.rmax, x, y + 14, w, 16, "", { s: 14, color: "#cbd5e1" }); y += 66; }
    else if (P.layer === "suit") { tx(c, "Тохиромж (жинлэсэн давхцуулалт), 0…1", x, y, { s: 17, w: 700, c: "#e2e8f0", max: w });
      legendBar(c, "viridis", 0, sm.max || 1, x, y + 14, w, 16, "", { s: 14, color: "#cbd5e1" }); y += 66; }
    else y = swl(c, x, y, [["Хамгаалалттай газар (+500 м бүс)", "#16a34a"], [`Суурингаас ${sol ? 300 : 1000} м дотор`, "#a855f7"], [`Налуу > ${sol ? 10 : 15}°`, "#57534e"],
      ["Шугамаас < 1 км (хямд холболт)", "#fde047"]], w) + 8;
    const E = sol ? sv.Es : sv.Ew, cf = sol ? sv.cfs : sv.cfw;
    kv(c, x, y + 4, w, [["Цэгийн өндөр", nf(sv.z, 0) + " м"], ["Налуу, чиглэл", `${nf(sv.sl, 1)}° · ${dirOf(sv.asp)}`], ["Нарны цацраг (налуу дээр)", nf(sv.sol, 0) + " кВт·ц/м²"],
      [`Салхи ${P.hub} м-т (дундаж)`, nf(sv.v, 1) + " м/с"], ["Салхины чадлын нягт", nf(sv.pd, 0) + " Вт/м²"], ["Шугам хүртэл", nf(sv.dg / 1000, 2) + " км"],
      ["Холболтын зардал (0.25 сая $/км)", usd(sv.dg / 1000 * 2.5e5)], ["Хязгаарлалт", sv.pz && !P.prot && !sv.ex ? "хамгаалалттай (хасаагүй!)" : EXN[sv.ex], sv.ex || sv.pz === 2 ? "#f87171" : "#4ade80"],
      ["Тохиромж (хамгийн их)", `${nf(sv.su * 100, 0)} (${nf(sm.max * 100, 0)})`], [`Жилийн үйлдвэрлэл, ${P.cap} МВт`, nf(E / 1000, 2) + " ГВт·ц"], ["Чадлын коэффициент (CF)", nf(cf * 100, 1) + " %"],
      ["Зөвшөөрөгдөх талбай", nf(sm.ok * 100, 1) + " %"]], 17, 28);
    brd.dirty();
  }
  function build() {
    g = dem(st.seed, P.kind, N, EXT); const zs = gstats(g); hy = hyp(zs.min, zs.max - zs.min); S = slope(g); A = aspect(g); TP = tpi(g, 5);
    layout(); masks(); solar(); wind(); suit(); if (!T) scene(); else T.set(g, { rebase: true }); objects(); site(); paint();
  }
  function score() {
    const Lg = st.log, c1 = Lg.length >= 3, c2 = new Set(Lg.map((r) => r[0])).size >= 2, c3 = Lg.some((r) => !r[2] && r[5] > 0 && r[1] >= 0.9 * r[5]), c4 = new Set(Lg.map((r) => r[6])).size >= 2;
    const c5 = new Set(Lg.filter((r) => r[0] === 0).map((r) => r[7])).size >= 2 || new Set(Lg.filter((r) => r[0] === 1).map((r) => r[8] + "|" + r[9])).size >= 2;
    const c6 = (st.seen & 2) > 0 && !Lg.some((r) => r[3] === 2), sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0);
    const best = (t) => Lg.filter((r) => r[0] === t && !r[2]).sort((a, b) => b[4] - a[4])[0], bs = best(0), bw = best(1);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${Lg.length} цэгийг бүртгэсэн (≥ 3, 20)<br>${ok(c2)} Нар ба салхи хоёуланг нь үнэлсэн (20)<br>` +
      `${ok(c3)} Хязгаарлалтгүй, тохиромж нь хамгийн ихийн ≥ 90 % цэг олсон (20)<br>${ok(c4)} Шалгуурын жинг өөрчилж харьцуулсан (15)<br>` +
      `${ok(c5)} Мэдрэмж: үүлшил эсвэл тулгуурын өндөр/Вейбуллын k-г өөрчилж бүртгэсэн (15)<br>${ok(c6)} Хязгаарлалтын зургийг шалгаж, хамгаалалттай газарт станц тавиагүй (10)<br>` +
      (bs ? `Нар: шилдэг цэг ${nf(bs[4] / 1000, 2)} ГВт·ц/жил, CF ${nf(bs[10] * 100, 1)} % (лавлах: Монголын нарны станц ≈ 15–18 %, тусгай гарц ≈ 1 300–1 600 кВт·ц/кВт — ойролцоо).<br>` : "") +
      (bw ? `Салхи: шилдэг цэг ${nf(bw[4] / 1000, 2)} ГВт·ц/жил, CF ${nf(bw[10] * 100, 1)} % (лавлах: салхи сайтай бүсэд ≈ 30–40 % — ойролцоо).` : ""));
    X.step(5);
  }
  return {
    title: "Сэргээгдэх эрчим хүчний байршил: нар, салхины боломж ба олон шалгуурт сонголт",
    goal: "Нарны цацраг (налуу, чиглэл, үүлшил) ба салхины хурдны (өндөр, хяр, гадаргын барзгар, Вейбуллын тархалт) <b>орон зайн боломжийн зураг</b>-ийг байгуулж, " +
      "хамгаалалттай газар, суурин, налуу, цахилгаан дамжуулах шугам хүртэлх зайгаар <b>хязгаарлалт</b> тавих; шалгуурыг жинлэн давхцуулж (<b>олон шалгуурт шинжилгээ</b>) " +
      "станцын хамгийн тохиромжтой байршлыг сонгон жилийн үйлдвэрлэл, чадлын коэффициентийг тооцох.",
    kit: ["Зохиомол DEM 5.8 × 5.8 км (60 м нүд)", "Нарны байрлал ба цацрагийн загвар (NOAA, Ангстрём–Прескотт)", "Салхины загвар: шилжилтийн хууль, Вейбулл, 2 МВт турбины муруй",
      "Хязгаарлалтын давхарга: хамгаалалттай газар, суурин, шугам", "Жинлэсэн давхцуулалт", "Нарны панель ба салхин турбины 3D загвар"],
    theory: "<b>Нар:</b> агаар мандлын дээд хилийн өдрийн цацраг H<sub>0</sub> (S<sub>0</sub> = 1361 Вт/м²) → гадаргын H = H<sub>0</sub>(a + b·σ), a = 0.25, b = 0.5, σ — нартай цагийн хувь (≈ 1 − үүлшил) " +
      "(Ангстрём–Прескотт). Налуу гадаргад цаг тутмын шууд цацрагийг cos θ<sub>i</sub> (нарны чиглэл ба гадаргын нормалийн өнцөг)-өөр, сарнисныг (1 + cos β)/2-оор жигнэнэ: " +
      "хойд өргөрөгт <b>өмнөд хажуу</b> илүү, хойд хажуу бага. Станцын үйлдвэрлэл E = P·H·PR·1.1 (PR = 0.8 — системийн коэффициент, 1.1 — тавиурын налуугийн өсгөлт).<br>" +
      "<b>Салхи:</b> өндрөөр v(h) = v<sub>10</sub>(h/10)<sup>α</sup> (α = 0.12 цөл … 0.22 ой, суурин); хяр, оройд хурд нэмэгдэнэ (TPI). " +
      "Хурдны тархалт — Вейбулл f(v) = (k/c)(v/c)<sup>k−1</sup>e<sup>−(v/c)<sup>k</sup></sup>, " +
      "c = v̄/Γ(1+1/k). <b>Чадлын нягт</b> P/A = ½ρv̄³·Γ(1+3/k)/Γ(1+1/k)³, ρ = 1.225·e<sup>−z/8434</sup> кг/м³. CF = ∫P(v)f(v)dv / P<sub>н</sub> (3 м/с эхэлж, 12 м/с-д нэрлэсэн, 25 м/с-д зогсоно), алдагдал 10 %.<br>" +
      "<b>Олон шалгуурт шинжилгээ:</b> S = Σw<sub>k</sub>·s<sub>k</sub>/Σw<sub>k</sub> (нөөц, шугам хүртэлх зай, налуу 0…1 болгож хэвийнжүүлнэ) × хязгаарлалт (0/1). Хязгаарлалт: хамгаалалттай газар + 500 м, " +
      "суурингаас нар 300 м, салхи 1 км (дуу чимээ), налуу нар > 10°, салхи > 15°. Тоон коэффициентууд — сургалтын утга, газар зохиомол.",
    safety: "Компьютерийн ажил. Бодит төсөлд дор хаяж 1 жилийн хэмжилт (салхины мачта, нарны пиранометр), байгаль орчинд нөлөөлөх байдлын үнэлгээ, нүүдлийн шувууны зам, " +
      "орон нутгийн иргэдийн санал шаардлагатай. Хээрийн хэмжилтэд аянга, хүчтэй салхи, мачтад авирах аюулгүй ажиллагааг мөрдөнө.",
    steps: ["Технологи (нар/салхи) сонгож, «Нөөц» зураглалаар нарны цацраг эсвэл салхины чадлын нягтын зургийг харна.",
      "«Хязгаарлалт» зураглалаар хамгаалалттай газар, суурин, эгц налуу, шугам хүртэлх зайг шалгана.", "Шалгуурын жинг өөрчилж «Тохиромж» зургийг (жинлэсэн давхцуулалт) байгуулна.",
      "Гадарга дээр дарж (эсвэл X, Y гулсуураар) станцын цэг сонгож, жилийн үйлдвэрлэлийг уншаад «Цэг бүртгэх».",
      "Үүлшил, тулгуурын өндөр, Вейбуллын k-г өөрчилж мэдрэмжийг шалгаад, нөгөө технологиор давтана.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "tech", n: "Технологи", opts: [["solar", "Нарны цахилгаан станц (PV)"], ["wind", "Салхин цахилгаан станц"]], v: "solar" },
      { k: "layer", n: "Зураглал", opts: [["res", "Нөөц (цацраг / чадлын нягт)"], ["cons", "Хязгаарлалт"], ["suit", "Тохиромж (жинлэсэн)"]], v: "res" },
      { k: "kind", n: "Газрын гадарга", opts: [["hill", "Толгодот"], ["mount", "Уулархаг"], ["plain", "Тал"]], v: "hill" },
      { k: "cloud", n: "Жилийн дундаж үүлшил", u: "%", min: 10, max: 70, step: 5, v: 35 },
      { k: "v0", n: "Салхины дундаж хурд (10 м, хавтгай)", u: "м/с", min: 3, max: 8, step: 0.25, v: 5.5 },
      { k: "hub", n: "Турбины тулгуурын өндөр", u: "м", min: 40, max: 140, step: 10, v: 100 },
      { k: "alpha", n: "Гадаргын барзгар (α)", opts: [[0.12, "Цөл, тал (0.12)"], [0.16, "Бэлчээр, бут (0.16)"], [0.22, "Ой, суурин (0.22)"]], v: 0.16 },
      { k: "kw", n: "Вейбуллын хэлбэрийн илтгэгч k", min: 1.4, max: 3, step: 0.1, v: 2 },
      { k: "wR", n: "Жин: нөөц", u: "%", min: 0, max: 100, step: 5, v: 50 },
      { k: "wG", n: "Жин: шугам хүртэлх зай", u: "%", min: 0, max: 100, step: 5, v: 30 },
      { k: "wS", n: "Жин: налуу", u: "%", min: 0, max: 100, step: 5, v: 20 },
      { k: "prot", n: "Хамгаалалттай газрыг хасах", bool: true, v: true },
      { k: "cap", n: "Суурилагдсан хүчин чадал", u: "МВт", min: 5, max: 100, step: 5, v: 20 },
      { k: "px", n: "Цэг: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "py", n: "Цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 50 },
    ],
    actions: [{ k: "rec", n: "Цэг бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Сар", y: "Үйлдвэрлэл, МВт·ц", type: "line", series: [{ n: "Нарны станц", c: "#f59e0b" }, { n: "Салхин парк", c: "#0ea5e9" }] },
    cols: ["Төрөл", "Цэг (x; y), %", "Нөөц", "Налуу, °", "Шугам, км", "Тохиромж", "Үйлдвэрлэл, ГВт·ц", "CF, %", "Хязгаарлалт"],
    view: view(K),
    reset() { st.seed = seed0(); st.log = []; st.seen = 0; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (!g) return;
      if (k === "kind") { build(); X.step(0); }
      else if (k === "tech") { suit(); site(); paint(); X.step(0); }
      else if (k === "layer") { if (P.layer === "cons") { st.seen |= 2; X.step(1); } else if (P.layer === "suit") st.seen |= 4; paint(); }
      else if (k === "cloud") { solar(); suit(); site(); paint(); X.step(4); }
      else if (k === "v0" || k === "hub" || k === "alpha" || k === "kw") { wind(); suit(); site(); paint(); X.step(4); }
      else if (k === "wR" || k === "wG" || k === "wS" || k === "prot") { suit(); site(); paint(); X.step(2); }
      else if (k === "cap") { site(); draw(); }
      else if (k === "px" || k === "py") { site(); draw(); X.step(3); }
    },
    onAction(k) {
      if (!sv) return;
      if (k === "rec") { const sol = P.tech === "solar", E = sol ? sv.Es : sv.Ew, cf = sol ? sv.cfs : sv.cfw;
        X.row([sol ? "Нар" : "Салхи", `${P.px}; ${P.py}`, sol ? nf(sv.sol, 0) + " кВт·ц/м²" : nf(sv.pd, 0) + " Вт/м²", nf(sv.sl, 1), nf(sv.dg / 1000, 2), nf(sv.su * 100, 0), nf(E / 1000, 2), nf(cf * 100, 1),
          sv.pz && !P.prot && !sv.ex ? "хамгаалалттай (хасаагүй)" : EXN[sv.ex]]);
        st.log.push([sol ? 0 : 1, +sv.su.toFixed(4), sv.ex, sv.pz, +E.toFixed(1), +sm.max.toFixed(4), `${P.wR}|${P.wG}|${P.wS}`, +P.cloud, +P.hub, +P.kw, +cf.toFixed(4)]);
        if (st.log.length > 40) st.log.shift(); X.note(`Бүртгэв: ${sol ? "нар" : "салхи"} — ${nf(E / 1000, 2)} ГВт·ц/жил`); X.step(3); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05); if (!T || !sv || P.tech !== "wind") return; const w = sv.v * 0.22; for (const tb of wG) tb.rot.rotation.x += w * dt;
      for (let q = 0; q < NPART; q++) { let i = pp[q * 2], j = pp[q * 2 + 1]; i += bil(WND, i, j) * dt * 0.55; j += Math.sin(t * 0.3 + q) * dt * 0.3;
        if (i > g.w - 1 || j < 0 || j > g.h - 1) { i = 0; j = PRN() * (g.h - 1); } pp[q * 2] = i; pp[q * 2 + 1] = j; lxyz(T, g, i, j, 0.16 + 0.05 * Math.sin(t * 2 + q), _v); parts.set(q, _v[0], _v[1], _v[2]); }
      parts.flush();
    },
    read: () => [["Нарны цацраг (налуу дээр)", nf(sv?.sol, 0), "кВт·ц/м²·жил"], ["Салхины хурд (тулгуурт)", nf(sv?.v, 1), "м/с"], ["Чадлын нягт", nf(sv?.pd, 0), "Вт/м²"],
      ["Шугам хүртэл", nf(sv ? sv.dg / 1000 : NaN, 2), "км"], ["Тохиромж", nf(sv ? sv.su * 100 : NaN, 0), "/ 100"],
      ["Жилийн үйлдвэрлэл", nf(sv ? (P.tech === "solar" ? sv.Es : sv.Ew) / 1000 : NaN, 2), "ГВт·ц"], ["Чадлын коэффициент", nf(sv ? (P.tech === "solar" ? sv.cfs : sv.cfw) * 100 : NaN, 1), "%"],
      ["Зөвшөөрөгдөх талбай", nf(sm.ok * 100, 1), "%"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, seen: st.seen }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seen = Math.round(num(s.seen, 0, 7, 0));
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 11).map((r) => [oneOf(r[0], [0, 1], 0), num(r[1], 0, 1, 0), oneOf(r[2], [0, 1, 2, 3], 0), oneOf(r[3], [0, 1, 2], 0),
        num(r[4], 0, 1e7, 0), num(r[5], 0, 1, 0), typeof r[6] === "string" && /^\d{1,3}\|\d{1,3}\|\d{1,3}$/.test(r[6]) ? r[6] : "0|0|0", num(r[7], 0, 100, 35), num(r[8], 0, 200, 100),
        num(r[9], 1, 4, 2), num(r[10], 0, 1, 0)]);
      const sd = okS(s.seed) ? s.seed : st.seed; if (sd !== st.seed || !g) { st.seed = sd; build(); } else { site(); draw(); }
    },
    dispose() { DC.clear(); },
  };
};

/* ======================= tour — аялал жуулчлалын нөөц, урсгал, даац, мөчлөг ======================= */
M.tour = (X, K, B, G) => {
  const SM = K.small, P = X.p, N = G.low ? 65 : 97, EXT = 5760, NP = G.low ? 60 : 140;
  const TY = { peak: ["Үзэсгэлэнт оргил", 0, "#f8fafc"], fall: ["Хүрхрээ", 0, "#38bdf8"], lake: ["Нуур", 0, "#0284c7"], spring: ["Халуун рашаан", 0, "#fb923c"], rock: ["Хадан тогтоц", 0, "#a8a29e"],
    mon: ["Хийд", 1, "#facc15"], stone: ["Буган хөшөө", 1, "#d97706"], mus: ["Нүүдэлчдийн музей", 1, "#e879f9"], camp: ["Наадмын талбай, жуулчны бааз", 1, "#fb7185"] };
  const WEX = [0.25, 0.2, 0.1, 0.15, 0.2, 0.1], STG = ["Нээгдэх", "Оролцоо", "Хөгжил", "Бэхжилт", "Зогсонги", "Уналт", "Сэргэлт"];
  const STC = ["#94a3b8", "#38bdf8", "#22c55e", "#a3e635", "#facc15", "#ef4444", "#c084fc"], POL = ["none", "limit", "rejuv"];
  const TM = [-18, -14, -5, 4, 11, 17, 19, 17, 10, 1, -9, -16], MR = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  const MKT = [["Нийслэл хот", 1600, 380], ["Хөрш орны том хот", 9000, 1300], ["Алс зах зээл", 60000, 6500]]; // мянган хүн, км — сургалтын утга
  const st = { seed: seed0(), log: [], seen: 0 }, _v = [0, 0, 0];
  let T = null, g = null, S = null, hy = null, town = null, atts = [], LK = null, TT = null, VIS = [], path = [], kmkt = 1, sim = null, sea = null, cc = null, cur = null, fl = null;
  let mks = [], road = null, hou = null, gers = null, parts = null, lbA = null, lbT = null, pcol = "";
  const brd = G.board(1024, 640, { ...BRD, title: "Аялал жуулчлалын нөөцийн үнэлгээ" });
  function layout() {
    const R = rx(hash(st.seed, "tour")), n = g.w, used = [], z = (i, j) => g.a[j * n + i], sl = (i, j) => S.a[j * n + i];
    const far = (i, j, d) => used.every(([a, b]) => Math.hypot(a - i, b - j) >= d);
    const pick = (fn) => { let best = null, bv = -Infinity; for (let q = 0; q < 500; q++) { const i = Math.round(5 + R() * (n - 11)), j = Math.round(5 + R() * (n - 17)); if (!far(i, j, n * 0.15)) continue;
      const v = fn(i, j); if (v > bv) { bv = v; best = [i, j]; } } return best || [Math.round(5 + R() * (n - 11)), Math.round(5 + R() * (n - 17))]; };
    let ti = 4, tz = Infinity; for (let i = 4; i < n - 4; i++) { const v = z(i, n - 6); if (v < tz) { tz = v; ti = i; } } town = { i: ti, j: n - 6 }; used.push([ti, n - 6]);
    const kinds = ["peak", "lake", R() < 0.5 ? "fall" : "rock", "spring", "mon", R() < 0.5 ? "stone" : "mus", "camp"];
    atts = kinds.map((t) => { const [i, j] = t === "peak" ? pick(z) : t === "lake" ? pick((a, b) => -z(a, b)) : t === "fall" || t === "rock" ? pick(sl)
      : t === "camp" ? pick((a, b) => -sl(a, b) - Math.hypot(a - town.i, b - town.j) * 0.4) : pick(() => R()); used.push([i, j]);
      const nat = TY[t][1] === 0; return { t, i, j, cr: [R.int(nat ? 3 : 2, 5), R.int(2, 5), R.int(2, 5), R.int(1, t === "camp" || t === "mus" ? 5 : 3), 0, 0],
        L: Math.round(800 + R() * 2600), tt: 0, vis: 0, tot: 0 }; });
    const lk = atts[1], zl = z(lk.i, lk.j) + 6; LK = new Uint8Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.hypot(i - lk.i, j - lk.j) < 7 && z(i, j) < zl) LK[j * n + i] = 1;
  }
  // хүртээмж: жийп машины хурд 3 + 35·e^(−3.5·tan β) км/ц → хугацааны зардал-зай (ц); харагдац: 1.7 м-ээс 4 км хүртэл
  function access() {
    const n = g.w * g.h, fr = grid(g.w, g.h, 0, g.cell); for (let k = 0; k < n; k++) fr.a[k] = 1 / ((3 + 35 * Math.exp(-3.5 * Math.tan(S.a[k] * D2R))) * 1000);
    TT = costDist(fr, [[town.i, town.j]]); VIS = atts.map((a) => viewshed(g, a.i, a.j, { hObs: 1.7, maxR: 4000 }));
    atts.forEach((a, q) => { a.tt = TT.a[a.j * g.w + a.i]; if (!Number.isFinite(a.tt)) a.tt = 9; let c = 0; for (const v of VIS[q]) c += v; a.vis = c * g.cell * g.cell / 1e6;
      a.cr[4] = clamp(Math.round(5 * Math.exp(-a.tt / 1.2) * 10) / 10, 1, 5); a.cr[5] = clamp(Math.round((1 + 4 * a.vis / 12) * 10) / 10, 1, 5); });
  }
  function routeTo(a) { // зардал-зайн гадаргаар буурах (хамгийн хурдан зам)
    const pts = [[a.i, a.j]]; let i = a.i, j = a.j; for (let s = 0; s < 400; s++) { let bi = i, bj = j, bv = TT.a[j * g.w + i];
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const x = i + di, y = j + dj; if (x < 0 || y < 0 || x >= g.w || y >= g.h) continue;
        const v = TT.a[y * g.w + x]; if (v < bv) { bv = v; bi = x; bj = y; } }
      if (bi === i && bj === j) break; i = bi; j = bj; pts.push([i, j]); } return pts;
  }
  function evalAll() {
    const w = P.wm === "exp" ? WEX : [1, 1, 1, 1, 1, 1], ws = w.reduce((s, x) => s + x, 0);
    atts.forEach((a) => { a.tot = a.cr.reduce((s, v, q) => s + v * w[q], 0) / ws; }); kmkt = Math.round(35000 * atts.reduce((s, a) => s + (a.tot / 5) ** 2, 0));
    const a = atts[+P.att] || atts[0], zt = g.a[town.j * g.w + town.i], camp = atts.some((q) => q.t === "camp"), wi = +P.win / 100;
    const cm = TM.map((t0, m) => { const t = t0 + 0.0065 * (1500 - zt); return Math.exp(-(((t - 19) / 8) ** 2)) + 0.04 + (camp && m === 6 ? 0.25 : 0) + (m === 11 || m <= 1 ? 0.35 * wi : 0); });
    const cs = cm.reduce((s, x) => s + x, 0), sh = cm.map((x) => x / cs), mx = Math.max(...sh), so = sh.slice().sort((p, q) => p - q); let gi = 0; so.forEach((x, q) => { gi += (2 * (q + 1) - 13) * x; });
    sea = { sh, ratio: mx * 12, gini: gi / 12, peakM: sh.indexOf(mx), temp: TM.map((t0) => t0 + 0.0065 * (1500 - zt)) };
    // Сифуэнтес: PCC = L/1 м × (10 ц / 2.5 ц); засварын хүчин зүйл: нийгмийн (бүлэг 25 хүн, 100 м зай), элэгдэл, хур тунадас, ан амьтны үржил
    let ne = 0, nt = 0; for (let dj = -4; dj <= 4; dj++) for (let di = -4; di <= 4; di++) { const x = clamp(a.i + di, 0, g.w - 1), y = clamp(a.j + dj, 0, g.h - 1); nt++; if (S.a[y * g.w + x] > 15) ne++; }
    const nat = TY[a.t][1] === 0, f = [0.8, 0.6 * ne / nt, 0.18, nat ? 0.2 : 0], pcc = a.L * 4, rcc = pcc * f.reduce((s, x) => s * (1 - x), 1), ecc = rcc * +P.mc / 100;
    const vf = clamp(0.25 + 0.6 * (a.tot - 2) / 3, 0.1, 0.9); cc = { pcc, rcc, ecc, f, vf, kenv: ecc * 30 / (mx * vf) };
    talc(); const V = sim.V[+P.yr]; cur = { V, peak: V * mx / 30 * vf, stage: sim.st[+P.yr] }; cur.over = cur.peak > ecc;
    const wk = MKT.map(([, p, d]) => p * Math.pow(d, -+P.beta)), wsum = wk.reduce((s, x) => s + x, 0); fl = MKT.map((m, q) => ({ n: m[0], p: m[1], d: m[2], sh: wk[q] / wsum, v: V * wk[q] / wsum }));
  }
  // Батлер: dV/dt = r·V·(1 − V/(K·A)); байгалийн даацаас (Kenv) хэтэрвэл татах хүч A буурна; квот — V ≤ Kenv; сэргээх хөрөнгө оруулалт (24–28 дахь жил) A-г өсгөнө
  function talc() {
    const r = +P.gr, Km = kmkt, Ke = cc.kenv, pol = P.pol, V = [], ST = []; let v = 0.006 * Km, a = 1;
    for (let y = 0; y <= 40; y++) { if (y) for (let s = 0; s < 4; s++) { v = Math.max(1, v + 0.25 * r * v * (1 - v / (Km * a))); if (pol === "limit") v = Math.min(v, Ke);
        a = clamp(a + 0.25 * (-0.16 * Math.max(0, v / Ke - 1) + (pol === "rejuv" && y >= 24 && y < 28 ? 0.5 * (1.35 - a) : 0)), 0.25, 1.4); }
      V.push(v); const g1 = y ? V[y] / V[y - 1] - 1 : 0.3, u = v / Km;
      ST.push(pol === "rejuv" && y >= 24 && g1 > 0.01 ? 6 : u < 0.05 && y < 10 ? 0 : g1 > 0.15 && u < 0.35 ? 1 : g1 > 0.04 ? 2 : g1 > 0.008 ? 3 : g1 > -0.01 ? 4 : 5); }
    sim = { V, st: ST }; const vm = Math.max(...V, Ke) * 1.05 / 1000;
    X.plotSet(0, V.map((x, y) => [y, +(x / 1000).toFixed(2)])); X.plotSet(1, [[0, +(Ke / 1000).toFixed(2)], [40, +(Ke / 1000).toFixed(2)]]); X.plotSet(2, [[+P.yr, 0], [+P.yr, +vm.toFixed(2)]]);
  }
  const colorFn = (z, i, j) => {
    const k = j * g.w + i, b = LK[k] ? [56, 148, 214] : hy(z), Ly = P.lay;
    if (Ly === "vis") { const V = VIS[+P.att]; return V && V[k] ? mix(b, [74, 222, 128], 0.45) : mix(b, [40, 30, 60], 0.45); }
    if (Ly === "acc") { const t = TT.a[k]; return LK[k] ? b : mix(b, cmap("viridis", clamp(1 - t / 2.5, 0, 1)), 0.7); }
    return b;
  };
  function scene() {
    T = G.terrain(g, { size: TER.size, hx: 2, at: TER.at, color: colorFn, tag: "Аяллын бүсийн гадарга (зохиомол)" });
    for (let q = 0; q < 7; q++) mks.push(T.mark(0, 0, "#ffffff", 1)); road = T.line([[0, 0], [1, 1]], "#fbbf24", { max: 200, lift: 0.03, r: 0.014 });
    hou = K.inst(K.boxGeo(), 10, { parent: T.g }); gers = K.inst(K.ballGeo(), 12, { parent: T.g }); parts = G.parts(NP, { size: 0.07, color: "#fde047", parent: T.g });
    lbA = K.label("", [0, 0, 0], { cls: "hot" }); lbT = K.label("Сум — аяллын төв", [0, 0, 0], { wide: true });
  }
  function objects() {
    atts.forEach((a, q) => { const m = mks[q]; T.place(m, a.i, a.j); m.head.material = X.mat(TY[a.t][2], { e: TY[a.t][2], ei: 0.3 }); });
    const R = rx(hash(st.seed, "town")); for (let q = 0; q < 10; q++) { const p = lp(T, clamp(town.i + R.g() * 1.5, 0, g.w - 1), clamp(town.j + R.g() * 1.2, 0, g.h - 1));
      hou.set(q, p.x, p.y, p.z, 0.05, 0.03 + R() * 0.03, 0.045, R() * 3); hou.color(q, q % 3 ? "#e2e8f0" : "#f87171"); }
    const cp = atts.find((a) => a.t === "camp") || atts[6]; for (let q = 0; q < 12; q++) { const p = lp(T, clamp(cp.i + 1.5 + (q % 4) * 0.9, 0, g.w - 1), clamp(cp.j + 1.5 + Math.floor(q / 4) * 0.9, 0, g.h - 1));
      gers.set(q, p.x, p.y, p.z, 0.028, 0.02, 0.028); gers.color(q, "#f8fafc"); }
    lbT.at(wa(T, town.i, town.j, 0.3));
  }
  function selUpd() {
    const a = atts[+P.att] || atts[0]; path = routeTo(a); road.set(path.length > 1 ? path : [[a.i, a.j], [a.i + 0.5, a.j]]);
    mks.forEach((m, q) => m.scale.setScalar(q === +P.att ? 1.5 : 1)); lbA.at(wa(T, a.i, a.j, 0.62)).set(`${TY[a.t][0]} · ${nf(a.tot, 2)}`);
  }
  function upd() { evalAll(); selUpd(); T.recolor(colorFn); draw(); const pc = cur.over ? "#ef4444" : "#fde047"; if (pc !== pcol) { pcol = pc; for (let q = 0; q < NP; q++) parts.col(q, pc); } }
  function draw() {
    if (!cur) return; const c = brd.ctx, W = 1024, a = atts[+P.att] || atts[0], bv = P.bv;
    if (bv === "res") {
      bHead(c, W, "Үзмэрийн нөөцийн үнэлгээ (1–5 оноо)", P.wm === "exp" ? "Шинжээчийн жин" : "Тэнцүү жин");
      const cls = (t) => (t >= 3.8 ? "Олон улсын" : t >= 3 ? "Үндэсний" : "Орон нутгийн");
      const y1 = btab(c, 14, 66, 996, 44, ["Үзмэр", "Онцлог", "Гоо зүй", "Хадгалалт", "Дэд бүтэц", "Хүртээмж", "Харагдац", "Оноо", "Ангилал"],
        atts.map((q) => [`${atts.indexOf(q) + 1}. ${TY[q.t][0]}`, ...q.cr.map((v) => nf(v, 1)), nf(q.tot, 2), cls(q.tot)]), [3.2, 1, 1, 1, 1, 1, 1, 1, 1.6], (r) => (r === +P.att ? "#1d4ed8" : null), 16);
      kv(c, 24, y1 + 30, 470, [["Хүртэх хугацаа (сумаас)", nf(a.tt, 2) + " ц"], ["Харагдах талбай (4 км)", nf(a.vis, 1) + " км²"], ["Явган замын урт", nfi(a.L) + " м"]], 17, 28);
      kv(c, 540, y1 + 30, 460, [["Зах зээлийн боломж (K)", nfi(kmkt) + " хүн/жил"], ["Үзмэрт очих хувь", nf(cc.vf * 100, 0) + " %"], ["Төрөл", TY[a.t][1] ? "соёлын" : "байгалийн"]], 17, 28);
    } else if (bv === "season") {
      bHead(c, W, `Улирлын хэлбэлзэл ба даац — ${+P.yr}-р жил`, `${nfi(cur.V)} жуулчин/жил`);
      const x0 = 70, y0 = 90, bw = 38, hh = 300, mx = Math.max(...sea.sh); tx(c, "Сарын жуулчин, мянга", 20, 76, { s: 15, w: 700, c: "#93c5fd" });
      sea.sh.forEach((s, m) => { const v = cur.V * s, h = s / mx * hh; c.fillStyle = m === sea.peakM ? "#f97316" : "#38bdf8"; c.fillRect(x0 + m * (bw + 6), y0 + hh - h, bw, h);
        tx(c, MR[m], x0 + m * (bw + 6) + bw / 2, y0 + hh + 16, { s: 14, w: 700, c: "#cbd5e1", a: "center" });
        tx(c, nf(v / 1000, 1), x0 + m * (bw + 6) + bw / 2, y0 + hh - h - 12, { s: 12, w: 700, c: "#f8fafc", a: "center" }); });
      kv(c, 20, y0 + hh + 52, 500, [["Улирлын харьцаа (оргил/дундаж)", nf(sea.ratio, 2)], ["Жини коэффициент (тэгш бус)", nf(sea.gini, 3)], ["Оргил сар", MR[sea.peakM] + " сар"],
        ["Өвлийн бүтээгдэхүүн", nf(+P.win, 0) + " %"]], 17, 28);
      const x = 600, w = 404; tx(c, `Даац — ${TY[a.t][0]}`, x, 80, { s: 19, w: 800, c: "#fde68a", max: w });
      const y = kv(c, x, 114, w, [["PCC = L × 10 ц / 2.5 ц", nfi(cc.pcc) + " хүн/өдөр"], ["  нийгмийн (бүлгийн зай)", "−" + nf(cc.f[0] * 100, 0) + " %"], ["  элэгдэл (налуу > 15°)", "−" + nf(cc.f[1] * 100, 0) + " %"],
        ["  хур тунадас", "−" + nf(cc.f[2] * 100, 0) + " %"], ["  ан амьтны үржил", "−" + nf(cc.f[3] * 100, 0) + " %"], ["RCC (бодит)", nfi(cc.rcc) + " хүн/өдөр"],
        [`ECC (менежмент ${nf(+P.mc, 0)} %)`, nfi(cc.ecc) + " хүн/өдөр", "#4ade80"], ["Оргил өдрийн ачаалал", nfi(cur.peak) + " хүн/өдөр", cur.over ? "#f87171" : "#4ade80"]], 16, 30);
      tx(c, cur.over ? "Даац хэтэрсэн — эвдрэл, сэтгэл ханамж буурна" : "Даацын дотор", x, y + 18, { s: 17, w: 800, c: cur.over ? "#f87171" : "#4ade80", max: w });
    } else {
      bHead(c, W, "Жуулчдын урсгал — таталцлын загвар", `β = ${nf(+P.beta, 1)} · ${+P.yr}-р жил`); const dx = 830, dy = 330; dot(c, dx, dy, 46, "#16a34a", "#f8fafc", 3);
      tx(c, "Аяллын бүс", dx, dy, { s: 18, w: 800, c: "#fff", a: "center" }); const vmax = Math.max(...fl.map((f) => f.v), 1);
      fl.forEach((f, q) => { const oy = 140 + q * 170, ox = 150, wd = 4 + 30 * f.v / vmax; c.strokeStyle = "#f59e0b"; c.lineWidth = wd;
        c.beginPath(); c.moveTo(ox + 60, oy); c.quadraticCurveTo(520, (oy + dy) / 2, dx - 50, dy); c.stroke();
        dot(c, ox, oy, 26 + 8 * Math.log10(f.p / 1000 + 1), "#1e40af", "#93c5fd", 2); tx(c, f.n, ox, oy - 52, { s: 17, w: 800, c: "#f8fafc", a: "center", max: 260 });
        tx(c, `${nfi(f.p)} мянган хүн · ${nfi(f.d)} км`, ox, oy + 50, { s: 14, w: 600, c: "#cbd5e1", a: "center", max: 280 });
        tx(c, `${nf(f.sh * 100, 1)} % · ${nfi(f.v)} хүн`, 480, (oy + dy) / 2 - 18, { s: 16, w: 800, c: "#fde68a", a: "center", halo: "#0b1220" }); });
      tx(c, "T = k·P / d^β — хүн ам их, зай бага эх үүсвэр олон жуулчин илгээнэ", 512, 610, { s: 16, w: 600, c: "#93c5fd", a: "center", max: 990 });
    }
    brd.dirty();
  }
  function build() {
    g = dem(st.seed, P.kind, N, EXT); const zs = gstats(g); hy = hyp(zs.min, zs.max - zs.min); S = slope(g); layout(); access();
    if (!T) scene(); else T.set(g, { rebase: true }); objects(); upd();
  }
  function score() {
    const Lg = st.log, top = atts.reduce((b, a, q) => (a.tot > atts[b].tot ? q : b), 0), c1 = new Set(Lg.map((r) => r[0])).size >= 4, c2 = Lg.some((r) => r[2] === 1);
    const c3 = Lg.some((r) => r[3] === 0) && Lg.some((r) => r[3] === 1), c4 = Lg.some((r) => r[4] === 1) && Lg.some((r) => r[4] === 0), stg = new Set(Lg.map((r) => r[5])), c5 = stg.size >= 4;
    const c6 = new Set(Lg.map((r) => r[6])).size >= 2, sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0) + (c6 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${new Set(Lg.map((r) => r[0])).size} үзмэрийг үнэлж бүртгэсэн (≥ 4, 20)<br>` +
      `${ok(c2)} Хамгийн өндөр оноотой үзмэрийг (${TY[atts[top].t][0]}, ${nf(atts[top].tot, 2)}) бүртгэсэн (20)<br>${ok(c3)} Өвлийн бүтээгдэхүүнтэй ба бүтээгдэхүүнгүй улирлыг харьцуулсан (15)<br>` +
      `${ok(c4)} Даацын дотор ба даац хэтэрсэн тохиолдлыг хоёуланг нь бүртгэсэн (15)<br>${ok(c5)} Батлерын ${stg.size} үе шатыг бүртгэсэн (≥ 4: ${[...stg].map((s) => STG[s]).join(", ") || "—"}, 20)<br>` +
      `${ok(c6)} Хоёроос олон бодлогыг харьцуулсан (10)<br>Лавлах: улирлын харьцаа Монголд ≈ 3–4 (жуулчдын ≈ 70 % нь 6–8 сард — ойролцоо); ECC ≤ RCC ≤ PCC байх ёстой.`);
    X.step(5);
  }
  return {
    title: "Аялал жуулчлалын газарзүй: нөөц, урсгал, улирал, даац, Батлерын мөчлөг",
    goal: "Аяллын бүсийн байгалийн ба соёлын <b>үзмэрийг</b> онцлог, гоо зүй, хадгалалт, дэд бүтэц, <b>хүртээмж</b> (зардал-зай) ба <b>харагдац</b> (viewshed)-аар үнэлж ангилах; " +
      "эх үүсвэрийн зах зээлээс ирэх <b>урсгал</b>-ыг таталцлын загвараар, <b>улирлын хэлбэлзэл</b>-ийг сараар, <b>даац</b>-ыг Сифуэнтесийн аргаар тооцох; " +
      "бодлогоос хамааран аяллын бүсийн <b>амьдралын мөчлөг</b> (Батлер) хэрхэн өөрчлөгдөхийг загварчлах.",
    kit: ["Зохиомол аяллын бүс 5.8 × 5.8 км, 7 үзмэр", "Зардал-зайн шинжилгээ (аяллын хугацаа)", "Харагдацын шинжилгээ (viewshed, 4 км)", "Таталцлын загвар (3 зах зээл)",
      "Сифуэнтесийн даацын тооцоо", "Батлерын мөчлөгийн загвар", "3D: үзмэр, сум, гэр бааз, зам, жуулчдын урсгал"],
    theory: "<b>Нөөцийн үнэлгээ:</b> үзмэр бүрийг 6 шалгуураар 1–5 оноож жинлэсэн дундаж авна (≥ 3.8 — олон улсын, 3–3.8 — үндэсний, < 3 — орон нутгийн ач холбогдолтой). " +
      "Хүртээмж = 5·e<sup>−t/1.2 ц</sup> (t — сумаас хүрэх хугацаа, налуугаас хамаарсан хурдаар), харагдац = 1 + 4·A/12 км² (A — 1.7 м өндрөөс харагдах талбай).<br>" +
      "<b>Урсгал (таталцлын загвар):</b> T<sub>k</sub> = k·P<sub>k</sub>/d<sub>k</sub><sup>β</sup> — β их бол ойрын зах зээл давамгайлна.<br>" +
      "<b>Улирал:</b> сарын эрэлт ∝ дулааны тав тух e<sup>−((t−19)/8)²</sup> (+ наадам, өвлийн бүтээгдэхүүн); улирлын харьцаа = оргил сар / дундаж, Жинигийн коэффициент.<br>" +
      "<b>Даац (Сифуэнтес, 1992):</b> PCC = (L/a)·(H<sub>v</sub>/t<sub>v</sub>), a = 1 м/хүн, H<sub>v</sub> = 10 ц, t<sub>v</sub> = 2.5 ц; RCC = PCC·Π(1 − Cf<sub>i</sub>); ECC = RCC·MC (менежментийн чадавх).<br>" +
      "<b>Батлер (1980):</b> нээгдэх → оролцоо → хөгжил → бэхжилт → зогсонги → уналт эсвэл сэргэлт. Загвар: dV/dt = rV(1 − V/(K·A)); ачаалал байгалийн даацаас хэтэрвэл татах хүч A буурч уналт эхэлнэ. " +
      "Тоон утгууд — сургалтын утга, бүс нутаг зохиомол.",
    safety: "Компьютерийн ажил. Хээрийн судалгаанд (жуулчдын тооллого, замын эвдрэлийн хэмжилт) уулын замд цаг агаарын огцом өөрчлөлт, хад асгын нуралт, ан амьтнаас болгоомжилж, " +
      "хамгаалалттай газрын дэглэм, тахилгат газрын ёс заншлыг хүндэтгэнэ.",
    steps: ["Үзмэр сонгож хүснэгтээс оноог харж, «Хүртээмж» ба «Харагдац» зураглалаар 3D дээр шалгана.", "Шалгуурын жинг (тэнцүү ↔ шинжээчийн) сольж, хамгийн өндөр оноотой үзмэрийг олж «Бүртгэх».",
      "«Урсгал» самбараар зах зээлийн урсгалыг зайн саадаар (β) харьцуулна.", "«Улирал ба даац» самбараар сарын хэлбэлзэл, өвлийн бүтээгдэхүүн, ECC ба оргил өдрийн ачааллыг харьцуулна.",
      "Он ба бодлогыг өөрчилж Батлерын мөчлөгийн үе шатуудыг бүртгэнэ.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "att", n: "Үзмэр", opts: [0, 1, 2, 3, 4, 5, 6].map((q) => [q, `Үзмэр №${q + 1}`]), v: 0 },
      { k: "wm", n: "Шалгуурын жин", opts: [["eq", "Тэнцүү"], ["exp", "Шинжээчийн (онцлог, хүртээмж их)"]], v: "eq" },
      { k: "lay", n: "3D зураглал", opts: [["base", "Гадарга"], ["vis", "Харагдац (сонгосон үзмэр)"], ["acc", "Хүртээмж (аяллын хугацаа)"]], v: "base" },
      { k: "bv", n: "Самбар", opts: [["res", "Нөөцийн үнэлгээ"], ["season", "Улирал ба даац"], ["flow", "Урсгал (зах зээл)"]], v: "res" },
      { k: "beta", n: "Зайн саадын илтгэгч β", min: 1, max: 2.5, step: 0.1, v: 1.6 },
      { k: "win", n: "Өвлийн бүтээгдэхүүн (наадам, цана)", u: "%", min: 0, max: 100, step: 10, v: 0 },
      { k: "mc", n: "Менежментийн чадавх (MC)", u: "%", min: 20, max: 100, step: 5, v: 60 },
      { k: "gr", n: "Эрэлтийн өсөлтийн хурд r", u: "/жил", min: 0.15, max: 0.5, step: 0.05, v: 0.3 },
      { k: "pol", n: "Бодлого", opts: [["none", "Хязгааргүй өсөлт"], ["limit", "Квот (ECC-ээр хязгаарлах)"], ["rejuv", "Сэргээх хөрөнгө оруулалт (24-р жил)"]], v: "none" },
      { k: "yr", n: "Он (хөгжлийн эхнээс)", u: "жил", min: 0, max: 40, step: 1, v: 12 },
      { k: "kind", n: "Гадарга", opts: [["valley", "Голын хөндий"], ["mount", "Уулархаг"], ["hill", "Толгодот"]], v: "valley" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ бүс", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "Жуулчин, мянга/жил", type: "line", series: [{ n: "Жуулчдын тоо", c: "#f59e0b" }, { n: "Байгалийн даац (Kenv)", c: "#22c55e" }, { n: "Сонгосон он", c: "#94a3b8" }] },
    cols: ["Үзмэр", "Оноо", "Ангилал", "Хүртэх, ц", "Харагдац, км²", "ECC, хүн/өдөр", "Оргил өдөр", "Он", "Үе шат", "Бодлого"],
    view: view(K),
    reset() { st.seed = seed0(); st.log = []; st.seen = 0; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (!g) return;
      if (k === "kind") { build(); X.step(0); }
      else if (k === "lay") { T.recolor(colorFn); X.step(0); }
      else if (k === "bv") { st.seen |= P.bv === "flow" ? 2 : P.bv === "season" ? 4 : 1; draw(); X.step(P.bv === "flow" ? 2 : P.bv === "season" ? 3 : 0); }
      else { upd(); X.step(k === "wm" ? 1 : k === "beta" ? 2 : k === "win" || k === "mc" ? 3 : k === "yr" || k === "pol" || k === "gr" ? 4 : 0); }
    },
    onAction(k) {
      if (!cur) return;
      if (k === "rec") { const q = +P.att, a = atts[q], top = atts.reduce((b, x, i) => (x.tot > atts[b].tot ? i : b), 0), cls = a.tot >= 3.8 ? "Олон улсын" : a.tot >= 3 ? "Үндэсний" : "Орон нутгийн";
        X.row([`${q + 1}. ${TY[a.t][0]}`, nf(a.tot, 2), cls, nf(a.tt, 2), nf(a.vis, 1), nfi(cc.ecc), nfi(cur.peak), +P.yr, STG[cur.stage], { none: "хязгааргүй", limit: "квот", rejuv: "сэргээх" }[P.pol]]);
        st.log.push([q, +a.tot.toFixed(3), q === top ? 1 : 0, +P.win > 0 ? 1 : 0, cur.over ? 1 : 0, cur.stage, POL.indexOf(P.pol), +P.yr]); if (st.log.length > 50) st.log.shift();
        X.note(`Бүртгэв: ${TY[a.t][0]} — ${nf(a.tot, 2)}, ${STG[cur.stage]}`); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ аяллын бүс үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05); if (!T || !cur || path.length < 2) return; const on = clamp(Math.round(cur.V / Math.max(kmkt, 1) * NP), 3, NP), n1 = path.length - 1;
      for (let q = 0; q < NP; q++) { if (q >= on) { parts.hide(q); continue; } const u = ((q / on + t * 0.05) % 1) * n1, s = Math.floor(u), f = u - s, a = path[n1 - s], b = path[Math.max(0, n1 - s - 1)];
        lxyz(T, g, a[0] + (b[0] - a[0]) * f + Math.sin(q * 7.1) * 0.6, a[1] + (b[1] - a[1]) * f + Math.cos(q * 3.3) * 0.6, 0.06, _v); parts.set(q, _v[0], _v[1], _v[2]); }
      parts.flush();
    },
    read: () => { const a = atts[+P.att]; return [["Үзмэрийн оноо", nf(a?.tot, 2), "/ 5"], ["Хүртэх хугацаа", nf(a?.tt, 2), "ц"], ["Харагдах талбай", nf(a?.vis, 1), "км²"],
      ["Бодит даац (ECC)", nfi(cc?.ecc), "хүн/өдөр"], ["Оргил өдрийн ачаалал", nfi(cur?.peak), "хүн/өдөр"], ["Жилийн жуулчин", nfi(cur?.V), "хүн"], ["Улирлын харьцаа", nf(sea?.ratio, 2)],
      ["Мөчлөгийн үе шат", cur ? STG[cur.stage] : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, seen: st.seen }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seen = Math.round(num(s.seen, 0, 7, 0));
      st.log = arr(s.log, 50).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [Math.round(num(r[0], 0, 6, 0)), num(r[1], 0, 5, 0), oneOf(r[2], [0, 1], 0), oneOf(r[3], [0, 1], 0),
        oneOf(r[4], [0, 1], 0), Math.round(num(r[5], 0, 6, 0)), Math.round(num(r[6], 0, 2, 0)), Math.round(num(r[7], 0, 40, 0))]);
      const sd = okS(s.seed) ? s.seed : st.seed; if (sd !== st.seed || !g) { st.seed = sd; build(); } else upd();
    },
    dispose() { DC.clear(); },
  };
};

/* ======================= resval — байгалийн нөөцийн эдийн засгийн үнэлгээ ======================= */
M.resval = (X, K, B, G) => {
  const SM = K.small, P = X.p, N = G.low ? 65 : 97, EXT = 5760, HZ = 60, REC = 0.7, ROY = 0.05, C0 = 110000, C1 = 0.012, RH = 9000;
  const CV = [{ n: "Ой (шинэс)", es: 420, col: "#166534", br: "мод 90 · нүүрстөрөгч 150 · ус тохируулга 130 · амралт 50" },
    { n: "Голын эргийн ой, нуга", es: 900, col: "#65a30d", br: "ус цэвэршүүлэх 400 · үерийн хамгаалалт 250 · загас, амьтан 150 · бэлчээр 100" },
    { n: "Бэлчээр", es: 110, col: "#d9f99d", br: "малын тэжээл 80 · хөрсний нүүрстөрөгч 30" }, { n: "Гол, ус", es: 1600, col: "#0ea5e9", br: "ус хангамж 900 · загас 300 · амьдрах орчин 400" }];
  const ALN = ["Хамгаалах", "Олборлох", "Тогтвортой ашиглах"], CVR = CV.map((c) => h2a(c.col)), MIN = [146, 64, 14], RHB = [163, 163, 90];
  const st = { seed: seed0(), log: [] }, _v = [0, 0, 0];
  let T = null, g = null, gm = null, hy = null, COV = null, GR = null, FL = [], geo = 0, E = null, alt = null, qBest = 0, list = [], mined = null, front = null, plant = null;
  let trF = null, trR = null, tF = [], tR = [], drg = null, trucks = [], lbD = null, lbF = null;
  const brd = G.board(1024, 640, { ...BRD, title: "Байгалийн нөөцийн эдийн засгийн үнэлгээ" }), ha = () => g.cell * g.cell / 1e4;
  function prep() {
    g = dem(st.seed, "valley", N, EXT); const n = g.w * g.h, F = fill(g), AC = acc(F, d8(F)), S0 = slope(g), AS = aspect(g), zs = gstats(g), riv = new Uint8Array(n);
    hy = hyp(zs.min, zs.max - zs.min); for (let k = 0; k < n; k++) riv[k] = AC.a[k] > g.w * 1.5 ? 1 : 0;
    const DR = edt(riv, g.w, g.h, g.cell), NZ = noise(hash(st.seed, "gold")); COV = new Uint8Array(n); GR = new Float32Array(n); FL = []; geo = 0;
    for (let j = 0, k = 0; j < g.h; j++) for (let i = 0; i < g.w; i++, k++) { const d = DR.a[k], s = S0.a[k];
      COV[k] = riv[k] ? 3 : d < 110 ? 1 : AS.a[k] >= 0 && Math.cos(AS.a[k] * D2R) > 0.15 && s > 7 && g.a[k] > zs.min + 0.25 * (zs.max - zs.min) ? 0 : 2;
      if (d < 260 && s < 9) { GR[k] = Math.max(0, 5.2 * Math.exp(-d / 180) * (0.35 + 1.3 * (0.5 + 0.5 * NZ.fbm(i * 0.09, j * 0.09, { oct: 3 })))); FL.push(k); geo += GR[k] * ha(); } }
    FL.sort((a, b) => ((a / g.w) | 0) - ((b / g.w) | 0) || (a % g.w) - (b % g.w)); const p0 = FL[0] ?? 0; plant = [clamp((p0 % g.w) + 7, 0, g.w - 1), clamp(((p0 / g.w) | 0) + 3, 0, g.h - 1)];
  }
  const dmg = (dt, rh) => (!rh || dt < 1 ? 1 : dt >= 11 ? 0.3 : 1 - 0.7 * (dt - 1) / 10); // нөхөн сэргээлтээр ЭҮ 10 жилд 70 % сэргэнэ
  // олборлолтын эдийн засаг: хилийн агуулга = нэгж зардал / (үнэ·авалт); дараалан (хойноос урагш) олборлоно
  function econ(q, price, r, rh) {
    const h = ha(), unit = C0 * (1 + C1 * q), cut = unit / (price * 1000 * REC), Ls = FL.filter((k) => GR[k] >= cut), nL = Ls.length, perY = q / h, life = Math.max(1, Math.ceil(nL / perY));
    const capex = 1.5e6 + 1.2e5 * q, coh = []; let npvC = -capex, pvL = 0, rev = 0, opx = 0, gold = 0, esA = 0;
    for (const k of Ls) esA += CV[COV[k]].es * h;
    for (let t = 1; t <= life; t++) { const a0 = Math.floor((t - 1) * perY), a1 = Math.min(nL, Math.floor(t * perY)); let gk = 0, es = 0;
      for (let m = a0; m < a1; m++) { const k = Ls[m]; gk += GR[k] * h; es += CV[COV[k]].es * h; }
      const ar = (a1 - a0) * h, R0 = gk * 1000 * price * REC, O0 = ar * unit, cf = R0 * (1 - ROY) - O0 - (rh ? ar * RH : 0); npvC += cf / (1 + r) ** t; coh.push(es); rev += R0; opx += O0; gold += gk; }
    for (let t = 1; t <= HZ; t++) { let loss = 0; for (let c = 1; c <= Math.min(t, life); c++) loss += coh[c - 1] * dmg(t - c, rh); pvL += loss / (1 + r) ** t; }
    const af = r > 0 ? (1 - (1 + r) ** -HZ) / r : HZ, pvE = esA * af, ann = r > 0 ? capex * r / (1 - (1 + r) ** -life) : capex / life, rent = rev * (1 - ROY) - opx - (rh ? nL * h * RH : 0) - ann * life;
    return { cut, nL, area: nL * h, life, capex, npvC, pvL, gold, rev, opx, rent, rentKg: gold > 0 ? rent / gold : NaN, esA, pvE, Ls, alt: [pvE, pvE - pvL + npvC, pvE * 1.25 - 4e5] };
  }
  function calc() {
    const r = +P.r / 100, pr = +P.price, rh = !!P.rehab; E = econ(+P.q, pr, r, rh); list = E.Ls; const c1 = [], c2 = []; let bq = 5, bv = -Infinity;
    for (let q = 5; q <= 80; q += 2.5) { const e = econ(q, pr, r, rh); c1.push([q, +(e.npvC / 1e6).toFixed(3)]); c2.push([q, +((e.npvC - e.pvL) / 1e6).toFixed(3)]); if (e.npvC > bv) { bv = e.npvC; bq = q; } }
    qBest = bq; E.best = bv; const all = c1.concat(c2).map((p) => p[1]), lo = Math.min(...all), hi = Math.max(...all);
    X.plotSet(0, c1); X.plotSet(1, c2); X.plotSet(2, [[+P.q, +lo.toFixed(3)], [+P.q, +hi.toFixed(3)]]);
    alt = [0.03, r, 0.12].map((rr) => econ(+P.q, pr, rr, rh).alt);
  }
  // жил: олборлосон нүдийг 4 м гүнзгийрүүлж, нөхөн сэргээсэн нүдийг буцааж өргөнө
  function yearUpd() {
    const yr = +P.yr, h = ha(), perY = +P.q / h, nM = Math.min(list.length, Math.floor(yr * perY)); mined = new Int16Array(g.w * g.h).fill(-1); gm.a.set(g.a);
    for (let m = 0; m < nM; m++) { const k = list[m], y0 = Math.floor(m / perY) + 1; mined[k] = y0; gm.a[k] -= P.rehab && yr - y0 >= 2 ? 1 : 4; }
    const fk = list[Math.min(list.length - 1, nM)] ?? 0; front = [fk % g.w, (fk / g.w) | 0]; T.set(gm); place();
  }
  const colorFn = (z, i, j) => {
    const k = j * g.w + i, my = mined ? mined[k] : -1, yr = +P.yr, Ly = P.lay;
    if (my > 0) return P.rehab && yr - my >= 2 ? mix(RHB, CVR[COV[k]], clamp((yr - my - 2) / 10, 0, 0.6)) : MIN;
    if (Ly === "grade") { const v = GR[k]; return v > 0 ? (v >= (E ? E.cut : 1e9) ? cmap("heat", clamp(v / 6, 0, 1)) : mix(hy(z), [120, 120, 130], 0.5)) : mix(hy(z), [30, 41, 59], 0.55); }
    if (Ly === "es") return cmap("viridis", clamp(CV[COV[k]].es / 1600, 0, 1));
    return mix(hy(z), CVR[COV[k]], 0.75);
  };
  function scene() {
    gm = { w: g.w, h: g.h, a: Float32Array.from(g.a), cell: g.cell }; T = G.terrain(gm, { size: TER.size, hx: 2.4, at: TER.at, color: colorFn, tag: "Голын хөндий ба шороон орд (зохиомол)" });
    trF = G.trees(G.low ? 160 : 320, { kind: "larch", parent: T.g }); trR = G.trees(G.low ? 60 : 120, { kind: "birch", parent: T.g });
    drg = new T3.Group(); const bd = X.box(0.16, 0.07, 0.11, "#facc15", { r: 0.5 }), cab = X.box(0.05, 0.05, 0.05, "#334155"), arm = X.box(0.018, 0.17, 0.018, "#475569");
    cab.position.set(0.04, 0.07, 0); arm.position.set(-0.05, 0.06, 0); arm.rotation.z = 0.9; drg.add(bd, cab, arm); T.g.add(drg);
    const pl = X.box(0.22, 0.12, 0.14, "#94a3b8", { r: 0.6 }); pl.name = "plant"; T.g.add(pl); drg.plant = pl;
    for (let q = 0; q < 2; q++) { const tk = new T3.Group(), b1 = X.box(0.07, 0.035, 0.04, "#f97316"), b2 = X.box(0.025, 0.03, 0.038, "#1f2937"); b2.position.x = 0.045; tk.add(b1, b2); T.g.add(tk); trucks.push(tk); }
    lbD = K.label("Угаах үйлдвэр", [0, 0, 0], { wide: true }); lbF = K.label("Олборлолтын фронт", [0, 0, 0], { cls: "hot" });
  }
  function trees() {
    const R = rx(hash(st.seed, "trees")), fc = [], rc = []; for (let k = 0; k < COV.length; k++) { if (COV[k] === 0) fc.push(k); else if (COV[k] === 1) rc.push(k); }
    const put = (tr, cells, arrT, s0) => { arrT.length = 0; for (let q = 0; q < tr.count; q++) { if (!cells.length) { tr.hide(q); continue; } const k = cells[Math.floor(R() * cells.length)];
      arrT.push([k, (k % g.w) + R() - 0.5, ((k / g.w) | 0) + R() - 0.5, s0 * (0.7 + 0.6 * R())]); } };
    put(trF, fc, tF, 0.2); put(trR, rc, tR, 0.14);
  }
  function place() {
    const yr = +P.yr, show = (tr, arrT) => arrT.forEach(([k, i, j, s], q) => { const my = mined[k]; if (my > 0 && !(P.rehab && yr - my >= 6)) { tr.hide(q); return; }
      const f = my > 0 ? clamp((yr - my - 6) / 12, 0.25, 1) : 1, p = lp(T, i, j); tr.set(q, p.x, p.y, p.z, s * f, (q % 7) / 14 - 0.2); });
    show(trF, tF); show(trR, tR); T.place(drg, front[0], front[1]); drg.visible = yr > 0 && yr <= E.life; T.place(drg.plant, plant[0], plant[1]);
    lbD.at(wa(T, plant[0], plant[1], 0.35)); lbF.at(wa(T, front[0], front[1], 0.4)).show(drg.visible);
  }
  function draw() {
    if (!E) return; const c = brd.ctx, W = 1024, r = +P.r; bHead(c, W, "Шороон алтны орд: нөөц, түрээс, NPV", `${nf(+P.q, 1)} га/жил · ${nf(+P.price, 0)} $/г · r ${nf(r, 1)} %`);
    const F = bMap(c, g, colorFn, 14, 68, 470); let y = 68 + 470 + 26;
    y = swl(c, 14, y - 8, P.lay === "grade" ? [["Хилийн агуулгаас дээш (эдийн засгийн нөөц)", "#f97316"], ["Хилээс доош (геологийн нөөц)", "#787882"]] :
      [["Олборлосон", "#92400e"], ["Нөхөн сэргээсэн", "#a3a35a"], ["Ой / голын эрэг", "#166534"]], 470, 15, 22);
    void F; const x = 500, w = 508;
    let yy = kv(c, x, 84, w, [["Геологийн нөөц (хөндийн ёроол)", nfi(geo) + " кг"], ["Хилийн агуулга", nf(E.cut, 2) + " кг/га"], ["Эдийн засгийн нөөц", `${nfi(E.gold)} кг · ${nfi(E.area)} га`],
      ["Ашиглалтын хугацаа", nf(E.life, 0) + " жил"], ["Жилийн дундаж орлого", usd(E.rev / E.life)], ["Нийт түрээс (ресурсын рент)", usd(E.rent)], ["Түрээс 1 кг алтанд", nfi(E.rentKg) + " $/кг"],
      ["NPV (олборлолт)", usd(E.npvC), E.npvC >= 0 ? "#4ade80" : "#f87171"], ["ЭҮ-ний алдагдлын PV", usd(E.pvL), "#fbbf24"], ["Хамгийн их NPV өгөх хурд", nf(qBest, 1) + " га/жил"]], 17, 27);
    const rows = ALN.map((nm, a) => [nm, ...alt.map((v) => usd(v[a]))]), best = [0, 1, 2].map((col) => alt[col].indexOf(Math.max(...alt[col])));
    btab(c, x, yy + 8, w, 34, ["Хувилбар (NPV)", "r = 3 %", `r = ${nf(r, 1)} %`, "r = 12 %"], rows, [1.7, 1, 1, 1], (rw, cl) => (cl && best[cl - 1] === rw ? "#14532d" : null), 15);
    tx(c, `Хотеллинг: түрээс жил бүр r-ээр өсөх ёстой → 10 жилд ${nfi(E.rentKg * (1 + r / 100) ** 10)} $/кг`, x, yy + 8 + 34 * 4 + 22, { s: 15, w: 600, c: "#93c5fd", max: w });
    brd.dirty();
  }
  function upd() { calc(); yearUpd(); draw(); }
  function build() { prep(); if (!T) scene(); else { gm = { w: g.w, h: g.h, a: Float32Array.from(g.a), cell: g.cell }; T.set(gm, { rebase: true }); } trees(); upd(); }
  function score() {
    const Lg = st.log, c1 = new Set(Lg.map((r) => r[0])).size >= 3, c2 = Lg.some((r) => r[5] === 1), rs = Lg.map((r) => r[2]), c3 = rs.length > 0 && Math.max(...rs) - Math.min(...rs) >= 5;
    const c4 = Lg.some((r) => r[3] === 1) && Lg.some((r) => r[3] === 0), c5 = new Set(Lg.map((r) => r[1])).size >= 2, c6 = Lg.some((r) => r[8] === 1);
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${new Set(Lg.map((r) => r[0])).size} өөр олборлолтын хурдаар бүртгэсэн (≥ 3, 20)<br>` +
      `${ok(c2)} NPV-ийн хамгийн ихийн ≥ 95 %-д хүрсэн хурдыг олсон (20) — одоогийн нөхцөлд ${nf(qBest, 1)} га/жил<br>${ok(c3)} Хорогдуулалтын хувийг ≥ 5 пунктээр өөрчилж харьцуулсан (20)<br>` +
      `${ok(c4)} Нөхөн сэргээлттэй ба сэргээлтгүй хувилбарыг харьцуулсан (15)<br>${ok(c5)} Үнийн өөрчлөлтийн нөлөөг шалгасан (15)<br>${ok(c6)} Санал болгосон хувилбар нь хамгийн их NPV-тэй тохирсон (10)<br>` +
      `Лавлах: хорогдуулалтын хувь өндөр бол ирээдүйн экосистемийн үйлчилгээний үнэ цэнэ бага тооцогдож олборлолт давуу болно; нийгмийн хорогдуулалтын хувь ихэвчлэн 3–5 %, ` +
      `хувийн хөрөнгө оруулагчийнх 8–12 % (ойролцоо).`);
    X.step(5);
  }
  return {
    title: "Байгалийн нөөцийн үнэлгээ: нөөц, олборлолтын хурд, түрээс, NPV ба экосистемийн үйлчилгээ",
    goal: "Голын хөндийн шороон ордын <b>геологийн ба эдийн засгийн нөөц</b>-ийг хилийн агуулгаар ялгаж, <b>олборлолтын хурд</b>-аас хамаарах ашиглалтын хугацаа, <b>түрээс</b> (ресурсын рент), " +
      "<b>хорогдуулсан өнөөгийн үнэ цэнэ</b> (NPV)-г тооцох; ой, ус, бэлчээрийн <b>экосистемийн үйлчилгээ</b>-ний га-д ногдох үнэ цэнийг тооцож хамгаалах, олборлох, тогтвортой ашиглах " +
      "хувилбаруудыг хорогдуулалтын янз бүрийн хувиар харьцуулан шийдвэр гаргах.",
    kit: ["Зохиомол голын хөндий 5.8 × 5.8 км (60 м нүд = 0.36 га)", "Шороон ордын агуулгын зураг, кг/га", "Газрын бүрхэвч: ой, голын эрэг, бэлчээр, ус", "Мөнгөн урсгал, NPV, Хотеллингийн түрээс",
      "Экосистемийн үйлчилгээний үнэлгээ, $/га·жил", "3D: экскаватор, угаах үйлдвэр, ой, нөхөн сэргээлт"],
    theory: "<b>Нөөц:</b> геологийн нөөц — бүх агуулга; <b>эдийн засгийн нөөц</b> — агуулга ≥ хилийн агуулга g<sub>c</sub> = c/(p·η) (c — 1 га-гийн зардал, p — үнэ, η = 0.7 авалт). Үнэ өсвөл нөөц нэмэгдэнэ.<br>" +
      "<b>Олборлолтын хурд</b> q (га/жил): T = A/q; нэгж зардал c = c<sub>0</sub>(1 + 0.012·q) — хэт хурдан олборлох нь зардал өсгөж, хэт удаан нь мөнгөний цаг хугацааны үнэ цэнээр алдана → NPV-ийн хамгийн их цэг.<br>" +
      "<b>NPV</b> = −I + Σ CF<sub>t</sub>/(1 + r)<sup>t</sup>, CF = орлого·(1 − 5 % АМНАТ) − зардал − нөхөн сэргээлт (9 000 $/га). <b>Түрээс</b> = орлого − зардал − хөрөнгийн хэвийн өгөөж; " +
      "<b>Хотеллинг (1931):</b> оновчтой замд нэгж түрээс жил бүр r хувиар өснө.<br><b>Экосистемийн үйлчилгээ</b> ($/га·жил, сургалтын утга): ой 420, голын эрэг 900, бэлчээр 110, гол 1 600. " +
      "Олборлосон талбайн үйлчилгээ алдагдаж, нөхөн сэргээвэл 10 жилд 70 % сэргэнэ. Хувилбарууд (60 жил): хамгаалах = PV(ЭҮ); олборлох = PV(ЭҮ) − PV(алдагдал) + NPV; " +
      "тогтвортой ашиглах = 1.25·PV(ЭҮ) − 0.4 сая $ (экоаялал, бэлчээрийн менежмент). Орд, үнэ, зардал — зохиомол сургалтын утга.",
    safety: "Компьютерийн ажил. Шороон алтны олборлолт гол мөрний ус, загас, бэлчээрт урт хугацааны хохирол учруулдаг тул бодит төсөлд байгаль орчинд нөлөөлөх байдлын нарийвчилсан үнэлгээ, " +
      "нөхөн сэргээлтийн баталгаа, орон нутгийн иргэдийн оролцоо заавал шаардлагатай. Хээрт уурхайн ухмал, усан сан, хүнд машинаас зайтай байна.",
    steps: ["Ордын агуулга, газрын бүрхэвч, экосистемийн үйлчилгээний зургийг 3D ба самбар дээр харна.", "Олборлолтын хурдыг өөрчилж NPV-ийн муруйгаар хамгийн их NPV өгөх хурдыг олоод «Бүртгэх».",
      "Үнийг өөрчилж хилийн агуулга, эдийн засгийн нөөц, түрээс хэрхэн өөрчлөгдөхийг харна.", "Он гулсуураар олборлолт, нөхөн сэргээлтийн явцыг харж, экосистемийн үйлчилгээний алдагдлыг тооцно.",
      "Хорогдуулалтын хувийг 2 → 12 % болгож хувилбаруудыг харьцуулж, санал болгох хувилбараа сонгоод бүртгэнэ.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "q", n: "Олборлолтын хурд", u: "га/жил", min: 5, max: 80, step: 2.5, v: 25 },
      { k: "price", n: "Алтны үнэ", u: "$/г", min: 40, max: 100, step: 5, v: 65 },
      { k: "r", n: "Хорогдуулалтын хувь", u: "%", min: 1, max: 15, step: 0.5, v: 8 },
      { k: "rehab", n: "Нөхөн сэргээлт хийх", bool: true, v: true },
      { k: "yr", n: "Он (олборлолт эхэлснээс)", u: "жил", min: 0, max: 60, step: 1, v: 4 },
      { k: "lay", n: "Зураглал", opts: [["cov", "Газрын бүрхэвч"], ["grade", "Агуулга ба хилийн агуулга"], ["es", "Экосистемийн үйлчилгээ, $/га"]], v: "cov" },
      { k: "alt", n: "Таны санал болгох хувилбар", opts: [[-1, "— сонгоогүй —"], [0, "Хамгаалах"], [1, "Олборлох"], [2, "Тогтвортой ашиглах"]], v: -1 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ орд", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Олборлолтын хурд, га/жил", y: "NPV, сая $", type: "line", series: [{ n: "NPV (олборлолт)", c: "#f59e0b" }, { n: "NPV − ЭҮ-ний алдагдал", c: "#22c55e" }, { n: "Сонгосон хурд", c: "#94a3b8" }] },
    cols: ["Хурд, га/жил", "Үнэ, $/г", "r, %", "Нөхөн сэргээлт", "Хугацаа, жил", "NPV олб., сая $", "ЭҮ алдагдал, сая $", "Шилдэг хувилбар", "Таны сонголт"],
    view: view(K),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (!g) return;
      if (k === "lay") { T.recolor(colorFn); draw(); X.step(0); }
      else if (k === "yr") { yearUpd(); draw(); X.step(3); }
      else if (k === "alt") draw();
      else { upd(); X.step(k === "q" ? 1 : k === "price" ? 2 : k === "r" ? 4 : 3); }
    },
    onAction(k) {
      if (!E) return;
      if (k === "rec") { const b = alt[1].indexOf(Math.max(...alt[1])), a = +P.alt;
        X.row([nf(+P.q, 1), nf(+P.price, 0), nf(+P.r, 1), P.rehab ? "тийм" : "үгүй", nf(E.life, 0), nf(E.npvC / 1e6, 2), nf(E.pvL / 1e6, 2), ALN[b], a >= 0 ? ALN[a] : "—"]);
        st.log.push([+P.q, +P.price, +P.r, P.rehab ? 1 : 0, +(E.npvC / 1e6).toFixed(3), E.best > 0 && E.npvC >= 0.95 * E.best ? 1 : 0, a, b, a === b ? 1 : 0]); if (st.log.length > 50) st.log.shift();
        X.note(`Бүртгэв: ${nf(+P.q, 1)} га/жил — NPV ${usd(E.npvC)}`); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ орд (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05); if (!T || !front || !drg.visible) { trucks.forEach((tk) => { tk.visible = false; }); return; }
      trucks.forEach((tk, q) => { tk.visible = true; const u = (t * 0.12 + q * 0.5) % 1, f = u < 0.5 ? u * 2 : 2 - u * 2, i = lerp(front[0], plant[0], f), j = lerp(front[1], plant[1], f);
        lxyz(T, gm, i, j, 0.01, _v); tk.position.set(_v[0], _v[1], _v[2]); tk.rotation.y = Math.atan2(-(plant[1] - front[1]), plant[0] - front[0]) + (u < 0.5 ? 0 : Math.PI); });
      drg.children[2].rotation.z = 0.9 + 0.3 * Math.sin(t * 1.5);
    },
    read: () => [["Эдийн засгийн нөөц", nfi(E?.gold), "кг"], ["Хилийн агуулга", nf(E?.cut, 2), "кг/га"], ["Ашиглалтын хугацаа", nf(E?.life, 0), "жил"],
      ["NPV (олборлолт)", nf(E ? E.npvC / 1e6 : NaN, 2), "сая $"], ["ЭҮ-ний алдагдлын PV", nf(E ? E.pvL / 1e6 : NaN, 2), "сая $"], ["Түрээс", nfi(E?.rentKg), "$/кг"],
      ["Хамгийн их NPV-ийн хурд", nf(qBest, 1), "га/жил"], ["Шилдэг хувилбар", alt ? ALN[alt[1].indexOf(Math.max(...alt[1]))] : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return;
      st.log = arr(s.log, 50).filter((r) => Array.isArray(r) && r.length >= 9).map((r) => [num(r[0], 5, 80, 25), num(r[1], 40, 100, 65), num(r[2], 1, 15, 8), oneOf(r[3], [0, 1], 0),
        num(r[4], -1e4, 1e4, 0), oneOf(r[5], [0, 1], 0), oneOf(r[6], [-1, 0, 1, 2], -1), oneOf(r[7], [0, 1, 2], 0), oneOf(r[8], [0, 1], 0)]);
      const sd = okS(s.seed) ? s.seed : st.seed; if (sd !== st.seed || !g) { st.seed = sd; build(); } else upd();
    },
    dispose() { DC.clear(); },
  };
};

/* ======================= region — бүс нутгийн эдийн засгийн ялгаа: LQ, shift-share, мэргэшил ======================= */
M.region = (X, K, B, G) => {
  const SM = K.small, P = X.p, N = G.low ? 49 : 65, EXT = 9600;
  const RN = ["Хойд бүс", "Баруун бүс", "Төв бүс", "Хот бүс", "Зүүн бүс", "Өмнөд бүс"], SN = ["Хөдөө аж ахуй", "Уул уурхай", "Боловсруулах", "Барилга", "Худалдаа", "Үйлчилгээ"];
  const SS = ["ХАА", "Уурхай", "Боловс.", "Барилга", "Худалдаа", "Үйлчилгээ"], SC = ["#65a30d", "#78716c", "#2563eb", "#f59e0b", "#db2777", "#06b6d4"];
  const PROF = [[0.38, 0.04, 0.08, 0.07, 0.17, 0.26], [0.36, 0.06, 0.07, 0.07, 0.17, 0.27], [0.15, 0.05, 0.22, 0.1, 0.2, 0.28], [0.03, 0.03, 0.12, 0.1, 0.27, 0.45],
    [0.25, 0.12, 0.1, 0.09, 0.18, 0.26], [0.18, 0.28, 0.06, 0.09, 0.15, 0.24]];
  const SIZE = [110, 95, 150, 560, 120, 105], GS = [-0.06, 0.35, 0.12, 0.18, 0.15, 0.22], CEN = [[0.5, 0.14], [0.14, 0.45], [0.4, 0.55], [0.62, 0.42], [0.86, 0.38], [0.55, 0.86]];
  const st = { seed: seed0(), log: [], seen: 0 };
  let T = null, g = null, hy = null, ZN = null, cen = [], E0 = [], E1 = [], T0 = null, T1 = null, LQ = null, KSI = null, HOO = null, MUL = null, SSA = null, RSt = null, bord = null, bars3 = null, lbs = [];
  const brd = G.board(1024, 640, { ...BRD, title: "Бүс нутгийн эдийн засгийн ялгаа" });
  const lqCol = (lq) => { const t = clamp(Math.log2(Math.max(lq, 1e-3)), -1.5, 1.5) / 1.5; return t < 0 ? mix([248, 250, 252], [37, 99, 235], -t) : mix([248, 250, 252], [220, 38, 38], t); };
  const css = (a) => `rgb(${a.map((v) => Math.round(v)).join(",")})`;
  function gen() {
    const R = rx(hash(st.seed, "region")), dI = RN.map(() => R.norm(0, 0.07)), gS = GS.map((v) => v + R.norm(0, 0.04)); E0 = []; E1 = [];
    for (let i = 0; i < 6; i++) { const tot = SIZE[i] * (0.85 + 0.3 * R()), sh = PROF[i].map((p) => p * Math.exp(R.norm(0, 0.18))), ss = sh.reduce((a, b) => a + b, 0);
      E0.push(sh.map((p) => Math.max(0.5, Math.round(tot * p / ss * 10) / 10))); E1.push(E0[i].map((e, s) => Math.max(0.3, Math.round(e * Math.max(0.3, 1 + gS[s] + dI[i] + R.norm(0, 0.06)) * 10) / 10))); }
    const tot = (Mx) => { const ri = Mx.map((r) => r.reduce((a, b) => a + b, 0)), cs = SN.map((_, s) => Mx.reduce((a, r) => a + r[s], 0)); return { ri, cs, E: ri.reduce((a, b) => a + b, 0) }; };
    T0 = tot(E0); T1 = tot(E1); const Ms = [E0, E1], Ts = [T0, T1];
    LQ = Ms.map((Mx, y) => Mx.map((r, i) => r.map((e, s) => (e / Ts[y].ri[i]) / (Ts[y].cs[s] / Ts[y].E))));
    KSI = Ms.map((Mx, y) => Mx.map((r, i) => r.reduce((a, e, s) => a + Math.abs(e / Ts[y].ri[i] - Ts[y].cs[s] / Ts[y].E), 0)));
    HOO = Ms.map((Mx, y) => SN.map((_, s) => 0.5 * Mx.reduce((a, r, i) => a + Math.abs(r[s] / Ts[y].cs[s] - Ts[y].ri[i] / Ts[y].E), 0)));
    MUL = Ms.map((Mx, y) => Mx.map((r, i) => { const b = r.reduce((a, e, s) => a + Math.max(0, e - Ts[y].ri[i] * Ts[y].cs[s] / Ts[y].E), 0); return b > 0 ? Ts[y].ri[i] / b : NaN; }));
    const Gn = T1.E / T0.E - 1; SSA = E0.map((r, i) => r.map((e, s) => { const gs = T1.cs[s] / T0.cs[s] - 1, ns = e * Gn, im = e * (gs - Gn); return [ns, im, E1[i][s] - e - ns - im]; }));
    RSt = SSA.map((r, i) => r.reduce((a, v) => a + v[2], 0) / T0.ri[i]);
    const n = g.w; ZN = new Uint8Array(n * g.h); const Rc = rx(hash(st.seed, "cen")); cen = CEN.map(([u, v]) => [(u + (Rc() - 0.5) * 0.08) * (n - 1), (v + (Rc() - 0.5) * 0.08) * (g.h - 1)]);
    const acc0 = cen.map(() => [0, 0, 0]);
    for (let j = 0, k = 0; j < g.h; j++) for (let i = 0; i < n; i++, k++) { let b = 0, bd = Infinity;
      cen.forEach(([ci, cj], q) => { const d = Math.hypot(i - ci, j - cj) * (q === 3 ? 2.4 : 1); if (d < bd) { bd = d; b = q; } });
      ZN[k] = b; acc0[b][0] += i; acc0[b][1] += j; acc0[b][2]++; }
    cen = acc0.map(([si, sj, c], q) => (c ? [si / c, sj / c] : cen[q]));
  }
  function borders() { const L0 = [], n = g.w; for (let j = 0; j < g.h; j++) for (let i = 0; i < n; i++) { const z = ZN[j * n + i];
    if (i < n - 1 && ZN[j * n + i + 1] !== z) L0.push([[i + 0.5, Math.max(0, j - 0.5)], [i + 0.5, Math.min(g.h - 1, j + 0.5)]]);
    if (j < g.h - 1 && ZN[(j + 1) * n + i] !== z) L0.push([[Math.max(0, i - 0.5), j + 0.5], [Math.min(n - 1, i + 0.5), j + 0.5]]); } return L0; }
  const colorFn = (z, i, j) => { const q = ZN[j * g.w + i], lq = LQ[+P.yr][q][+P.sec]; return mix(hy(z), lqCol(lq), q === +P.reg ? 0.85 : 0.7); };
  function scene() {
    T = G.terrain(g, { size: TER.size, hx: 3, at: TER.at, color: colorFn, tag: "Бүс нутгийн бүдүүвч газрын зураг (зохиомол)" }); bord = T.segs([], "#0f172a", { op: 0.85, lift: 0.02 });
    bars3 = K.inst(K.boxGeo(), 36, { parent: T.g }); for (let q = 0; q < 6; q++) lbs.push(K.label(RN[q], [0, 0, 0], { wide: q !== 3 }));
  }
  function bars() {
    const yr = +P.yr, Mx = yr ? E1 : E0, mx = Math.max(...(yr ? T1 : T0).ri, ...T0.ri), hs = 2.1 / mx, sec = +P.sec, reg = +P.reg;
    for (let i = 0; i < 6; i++) { const p = lp(T, cen[i][0], cen[i][1], 0.01); let y = p.y;
      for (let s = 0; s < 6; s++) { const h = Math.max(0.004, Mx[i][s] * hs); bars3.set(i * 6 + s, p.x, y, p.z, 0.3, h, 0.3); bars3.color(i * 6 + s, s === sec ? SC[s] : KIT.mixc(SC[s], "#cbd5e1", 0.6)); y += h; }
      lbs[i].at([p.x + T.g.position.x, y + T.g.position.y + 0.25, p.z + T.g.position.z]).set(`${RN[i]} · LQ ${nf(LQ[yr][i][sec], 2)}`).hot(i === reg).show(!SM || i === reg); }
  }
  function draw() {
    if (!LQ) return; const c = brd.ctx, W = 1024, yr = +P.yr, reg = +P.reg, sec = +P.sec, bv = P.bv, Tt = yr ? T1 : T0, Mx = yr ? E1 : E0;
    if (bv === "lq") {
      bHead(c, W, "Байршлын коэффициент LQ = (eᵢₛ/Eᵢ) / (Eₛ/E)", yr ? "5 жилийн дараа" : "Суурь он");
      const rows = RN.map((nm, i) => [nm, ...SN.map((_, s) => nf(LQ[yr][i][s], 2)), nf(Tt.ri[i], 0)]); rows.push(["Улс (Eₛ/E, %)", ...Tt.cs.map((v) => nf(v / Tt.E * 100, 1)), nf(Tt.E, 0)]);
      const y1 = btab(c, 14, 70, 996, 48, ["Бүс", ...SS, "Eᵢ, мянга"], rows, [1.7, 1, 1, 1, 1, 1, 1.1, 1.1],
        (r, cl) => (r < 6 && cl >= 1 && cl <= 6 ? (r === reg && cl === sec + 1 ? "#ca8a04" : css(mix(lqCol(LQ[yr][r][cl - 1]), [11, 18, 32], 0.55))) : r === reg ? "#1e3a8a" : null), 17);
      kv(c, 24, y1 + 28, 460, [[`e (${RN[reg]}, ${SN[sec]})`, nf(Mx[reg][sec], 1) + " мянга"], [`Eᵢ (${RN[reg]})`, nf(Tt.ri[reg], 1) + " мянга"]], 16, 26);
      kv(c, 530, y1 + 28, 470, [[`Eₛ (${SN[sec]}, улс)`, nf(Tt.cs[sec], 1) + " мянга"], ["E (улс)", nf(Tt.E, 1) + " мянга"]], 16, 26);
      tx(c, "LQ > 1.25 — мэргэшсэн (экспортын) салбар · LQ < 0.8 — дутмаг (импортлогч)", 512, 616, { s: 15, w: 600, c: "#93c5fd", a: "center", max: 990 });
    } else if (bv === "ss") {
      bHead(c, W, `Shift-share: ${RN[reg]} (суурь он → 5 жилийн дараа)`, `G = ${nf((T1.E / T0.E - 1) * 100, 1)} %`);
      const S0 = SSA[reg], tot = [0, 1, 2].map((q) => S0.reduce((a, v) => a + v[q], 0)), rows = SN.map((nm, s) => [nm, nf(E0[reg][s], 1), nf(E1[reg][s], 1), nf(E1[reg][s] - E0[reg][s], 1),
        nf(S0[s][0], 1), nf(S0[s][1], 1), nf(S0[s][2], 1)]); rows.push(["Нийт", nf(T0.ri[reg], 1), nf(T1.ri[reg], 1), nf(T1.ri[reg] - T0.ri[reg], 1), ...tot.map((v) => nf(v, 1))]);
      const y1 = btab(c, 14, 70, 996, 46, ["Салбар", "e₀", "e₁", "Δe", "NS (улсын)", "IM (бүтэц)", "RS (өрсөлдөх)"], rows, [1.8, 1, 1, 1, 1.2, 1.2, 1.3],
        (r, cl) => (cl >= 4 && r < 6 ? (S0[r][cl - 4] >= 0 ? "#14532d" : "#7f1d1d") : r === 6 ? "#1e293b" : null), 16);
      const mx = Math.max(1, ...tot.map(Math.abs)), x0 = 512, bw = 300; ["NS", "IM", "RS"].forEach((nm, q) => { const y = y1 + 26 + q * 30, w = tot[q] / mx * bw;
        c.fillStyle = ["#38bdf8", "#a78bfa", tot[2] >= 0 ? "#4ade80" : "#f87171"][q]; c.fillRect(w >= 0 ? x0 : x0 + w, y - 10, Math.abs(w), 20);
        tx(c, `${nm}: ${nf(tot[q], 1)} мянга`, 24, y, { s: 16, w: 700, c: "#e2e8f0" }); });
      c.fillStyle = "#94a3b8"; c.fillRect(x0 - 1, y1 + 12, 2, 92);
    } else {
      bHead(c, W, "Мэргэшил ба төвлөрөл", yr ? "5 жилийн дараа" : "Суурь он"); tx(c, "Кругманы мэргэшлийн индекс Σ|sᵢₛ − Sₛ|", 20, 82, { s: 17, w: 800, c: "#fde68a" });
      const km = Math.max(...KSI[yr], 0.01); RN.forEach((nm, i) => { const y = 112 + i * 34; tx(c, nm, 20, y, { s: 16, w: 600, c: "#e2e8f0", max: 140 }); c.fillStyle = i === reg ? "#f59e0b" : "#38bdf8";
        c.fillRect(165, y - 11, KSI[yr][i] / km * 260, 22); tx(c, nf(KSI[yr][i], 3), 170 + KSI[yr][i] / km * 260, y, { s: 15, w: 700, c: "#f8fafc" }); });
      tx(c, "Гуверын төвлөрлийн коэффициент", 530, 82, { s: 17, w: 800, c: "#fde68a" }); const hm = Math.max(...HOO[yr], 0.01);
      SN.forEach((nm, s) => { const y = 112 + s * 34; tx(c, SS[s], 530, y, { s: 16, w: 600, c: "#e2e8f0", max: 110 }); c.fillStyle = s === sec ? "#f59e0b" : SC[s]; c.fillRect(645, y - 11, HOO[yr][s] / hm * 270, 22);
        tx(c, nf(HOO[yr][s], 3), 650 + HOO[yr][s] / hm * 270, y, { s: 15, w: 700, c: "#f8fafc" }); });
      btab(c, 14, 340, 996, 40, ["Экспортын суурь", ...RN.map((r) => r.replace(" бүс", ""))], [["Үржүүлэгч Eᵢ/Bᵢ", ...MUL[yr].map((v) => nf(v, 2))],
        ["Суурь ажил эрхлэлт Bᵢ, мянга", ...MUL[yr].map((v, i) => nf(Tt.ri[i] / v, 1))]], [2.2, 1, 1, 1, 1, 1, 1], (r, cl) => (cl === reg + 1 ? "#1e3a8a" : null), 16);
      tx(c, "Bᵢ = Σ max(0, eᵢₛ − Eᵢ·Eₛ/E) — LQ > 1 салбарын «илүүдэл» ажил эрхлэлт (экспортын суурь)", 512, 500, { s: 15, w: 600, c: "#93c5fd", a: "center", max: 990 });
      tx(c, "Индекс 0 — улсын бүтэцтэй ижил; их байх тусам мэргэшсэн. Гувер 0 — жигд тархсан, 1 — нэг бүсэд төвлөрсөн.", 512, 530, { s: 15, w: 600, c: "#93c5fd", a: "center", max: 990 });
    }
    X.bars(SS.map((nm, s) => [nm, +LQ[yr][reg][s].toFixed(3), LQ[yr][reg][s] >= 1 ? "#dc2626" : "#2563eb"])); brd.dirty();
  }
  function upd() { T.recolor(colorFn); bars(); draw(); }
  function build() {
    g = dem(st.seed, "plain", N, EXT, { relief: 140 }); const zs = gstats(g); hy = hyp(zs.min, zs.max - zs.min); gen();
    if (!T) scene(); else T.set(g, { rebase: true }); bord.set(borders()); upd();
  }
  const spec = () => KSI[1].indexOf(Math.max(...KSI[1])), comp = () => RSt.indexOf(Math.max(...RSt));
  function score() {
    const Lg = st.log, c1 = new Set(Lg.map((r) => r[1])).size >= 3, c2 = new Set(Lg.filter((r) => r[4] === 1).map((r) => r[0])).size >= 2, c3 = +P.ansS === spec(), c4 = +P.ansC === comp();
    const c5 = st.seen === 7, c6 = Lg.some((r) => r[3] >= 1.25), sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 10 : 0) + (c6 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${new Set(Lg.map((r) => r[1])).size} салбарын LQ-г бүртгэсэн (≥ 3, 20)<br>${ok(c2)} Shift-share-ийг ≥ 2 бүсэд бүртгэсэн (20)<br>` +
      `${ok(c3)} Хамгийн мэргэшсэн бүс: ${RN[spec()]} (Кругман ${nf(KSI[1][spec()], 3)}) (20)<br>${ok(c4)} Өрсөлдөх чадвар хамгийн өндөр бүс: ${RN[comp()]} (RS/E₀ = ${nf(RSt[comp()] * 100, 1)} %) (20)<br>` +
      `${ok(c5)} Гурван самбарыг бүгдийг шинжилсэн (10)<br>${ok(c6)} LQ ≥ 1.25 мэргэшсэн салбарыг олж бүртгэсэн (10)<br>` +
      `Шалгах: NS + IM + RS = Δe (бүс бүрт яг тэнцүү); Σᵢ eᵢₛ·(LQ − 1) = 0. Өгөгдөл зохиомол, бүтэц нь хөдөө аж ахуй, уул уурхай, нийслэлийн бүсийн ердийн загварт ойролцоо.`);
    X.step(5);
  }
  return {
    title: "Бүс нутгийн эдийн засгийн ялгаа: LQ, shift-share, мэргэшил",
    goal: "Зургаан бүсийн салбарын ажил эрхлэлтээр <b>байршлын коэффициент</b> (LQ)-ийг тооцож бүс бүрийн мэргэшсэн (экспортын) салбарыг тодорхойлох; <b>shift-share</b> шинжилгээгээр " +
      "ажил эрхлэлтийн өөрчлөлтийг улсын өсөлт, салбарын бүтэц, бүсийн өрсөлдөх чадварын нөлөөнд задлах; Кругманы индекс, Гуверын коэффициент, экспортын суурийн үржүүлэгчээр " +
      "<b>бүс нутгийн мэргэшил</b>-ийг харьцуулж дүгнэлт гаргах.",
    kit: ["6 бүс × 6 салбарын ажил эрхлэлт, 2 он (зохиомол)", "LQ-ийн хүснэгт ба хороплет", "Shift-share задаргаа", "Кругман, Гувер, экспортын суурь", "3D: бүсүүдийн давхаргат багана (салбараар)"],
    theory: "<b>LQ</b><sub>is</sub> = (e<sub>is</sub>/E<sub>i</sub>) / (E<sub>s</sub>/E): 1 — улсын дундажтай ижил, > 1.25 — мэргэшсэн, бүсээс гадагш үйлчилдэг (экспортын) салбар, < 0.8 — дутмаг.<br>" +
      "<b>Shift-share</b> (t₀ → t₁): Δe<sub>is</sub> = NS + IM + RS; NS = e<sub>is</sub>·G (улсын нийт өсөлт), IM = e<sub>is</sub>·(g<sub>s</sub> − G) (салбарын бүтэц — хурдан өсөх салбартай бол +), " +
      "RS = e<sub>is</sub>·(r<sub>is</sub> − g<sub>s</sub>) (бүсийн өрсөлдөх чадвар, байршлын давуу тал). " +
      "<br><b>Кругманы мэргэшлийн индекс</b> K<sub>i</sub> = Σ<sub>s</sub>|e<sub>is</sub>/E<sub>i</sub> − E<sub>s</sub>/E| (0…2). " +
      "<b>Гуверын төвлөрөл</b> H<sub>s</sub> = ½Σ<sub>i</sub>|e<sub>is</sub>/E<sub>s</sub> − E<sub>i</sub>/E| (0…1).<br><b>Экспортын суурь:</b> B<sub>i</sub> = Σ max(0, e<sub>is</sub> − E<sub>i</sub>E<sub>s</sub>/E), " +
      "суурийн үржүүлэгч = E<sub>i</sub>/B<sub>i</sub> — экспортын салбарт 1 ажлын байр нэмэгдэхэд нийт хэдэн ажлын байр бий болох. Өгөгдөл зохиомол (сургалтын).",
    safety: "Компьютерийн ажил. Бодит шинжилгээнд статистикийн албаны ангиллыг (салбарын код) нэг мөр ашиглаж, нууцлалтай жижиг тоог нэгтгэнэ; LQ нь ажил эрхлэлтийн бүтцийг л харуулдаг — " +
      "бүтээмж, цалин, экспортын бодит урсгалыг тусад нь шалгана.",
    steps: ["Салбар сонгож LQ-ийн хороплет ба 3D баганыг харж, мэргэшсэн бүсийг олно.", "LQ-ийн томьёонд e, Eᵢ, Eₛ, E-г орлуулж шалгаад, ≥ 3 салбарт «Бүртгэх».",
      "«Shift-share» самбарт хоёроос олон бүсийн NS, IM, RS-ийг харьцуулж бүртгэнэ.", "«Мэргэшил» самбарт Кругман, Гувер, экспортын суурийн үржүүлэгчийг харна.",
      "Хамгийн мэргэшсэн ба хамгийн өрсөлдөх чадвартай бүсийг хариултаар сонгоно.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "sec", n: "Салбар", opts: SN.map((nm, s) => [s, nm]), v: 1 },
      { k: "reg", n: "Бүс", opts: RN.map((nm, i) => [i, nm]), v: 5 },
      { k: "yr", n: "Он", opts: [[0, "Суурь он"], [1, "5 жилийн дараа"]], v: 1 },
      { k: "bv", n: "Самбар", opts: [["lq", "LQ-ийн хүснэгт"], ["ss", "Shift-share"], ["spec", "Мэргэшил ба төвлөрөл"]], v: "lq" },
      { k: "ansS", n: "Хариулт: хамгийн мэргэшсэн бүс (5 жилийн дараа)", opts: [[-1, "— сонгоогүй —"], ...RN.map((nm, i) => [i, nm])], v: -1 },
      { k: "ansC", n: "Хариулт: өрсөлдөх чадвар (RS) хамгийн өндөр бүс", opts: [[-1, "— сонгоогүй —"], ...RN.map((nm, i) => [i, nm])], v: -1 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Салбар (сонгосон бүс)", y: "LQ", type: "line", series: [] },
    cols: ["Бүс", "Салбар", "Он", "eᵢₛ, мянга", "LQ", "NS", "IM", "RS", "Кругман"],
    view: view(K),
    reset() { st.seed = seed0(); st.log = []; st.seen = 0; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (!g) return;
      if (k === "bv") { st.seen |= P.bv === "ss" ? 2 : P.bv === "spec" ? 4 : 1; draw(); X.step(P.bv === "ss" ? 2 : P.bv === "spec" ? 3 : 0); }
      else if (k === "ansS" || k === "ansC") X.step(4);
      else { upd(); X.step(k === "sec" ? 0 : 1); }
    },
    onAction(k) {
      if (!LQ) return;
      if (k === "rec") { const yr = +P.yr, i = +P.reg, s = +P.sec, e = (yr ? E1 : E0)[i][s], lq = LQ[yr][i][s], ss = SSA[i][s];
        X.row([RN[i], SN[s], yr ? "5 жилийн дараа" : "суурь", nf(e, 1), nf(lq, 2), nf(ss[0], 1), nf(ss[1], 1), nf(ss[2], 1), nf(KSI[yr][i], 3)]);
        st.log.push([i, s, yr, +lq.toFixed(4), P.bv === "ss" ? 1 : 0]); if (st.log.length > 60) st.log.shift(); X.note(`Бүртгэв: ${RN[i]}, ${SN[s]} — LQ ${nf(lq, 2)}`); X.step(1); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ өгөгдөл (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick() {},
    read: () => { if (!LQ) return [["LQ", "—"]]; const yr = +P.yr, i = +P.reg, s = +P.sec, Tt = yr ? T1 : T0, ss = SSA[i].reduce((a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [0, 0, 0]);
      return [["Байршлын коэффициент (LQ)", nf(LQ[yr][i][s], 2)], ["Бүсийн ажил эрхлэлт", nf(Tt.ri[i], 1), "мянга"], ["Салбарын ажил эрхлэлт (бүсэд)", nf((yr ? E1 : E0)[i][s], 1), "мянга"],
        ["Кругманы мэргэшлийн индекс", nf(KSI[yr][i], 3)], ["Экспортын суурийн үржүүлэгч", nf(MUL[yr][i], 2)], ["Улсын өсөлтийн нөлөө (NS)", nf(ss[0], 1), "мянга"],
        ["Бүтцийн нөлөө (IM)", nf(ss[1], 1), "мянга"], ["Өрсөлдөх чадварын нөлөө (RS)", nf(ss[2], 1), "мянга"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, seen: st.seen }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seen = Math.round(num(s.seen, 0, 7, 0));
      st.log = arr(s.log, 60).filter((r) => Array.isArray(r) && r.length >= 5).map((r) => [Math.round(num(r[0], 0, 5, 0)), Math.round(num(r[1], 0, 5, 0)), oneOf(r[2], [0, 1], 0), num(r[3], 0, 50, 1),
        oneOf(r[4], [0, 1], 0)]);
      const sd = okS(s.seed) ? s.seed : st.seed; if (sd !== st.seed || !g) { st.seed = sd; build(); } else upd();
    },
    dispose() { DC.clear(); },
  };
};

/* ======================= gis — Хаффын загвар: зах зээлийн бүс, борлуулалт, шинэ дэлгүүрийн байршил ======================= */
M.gis = (X, K, B, G) => {
  const SM = K.small, P = X.p, N = G.low ? 65 : 97, EXT = 7680, SPEND = 1.6e6, BE = 2.0e6, NB = G.low ? 200 : 380, NPT = G.low ? 80 : 180; // ₮/хүн/жил, ₮/м²/жил — сургалтын утга
  const SNM = ["А төв", "Б төв", "В төв", "Г төв", "Шинэ дэлгүүр"], SCOL = ["#ef4444", "#3b82f6", "#22c55e", "#a855f7", "#f59e0b"], SRGB = SCOL.map(h2a), CND = ["c1", "c2", "c3", "free"];
  const LYN = { area: "Зах зээлийн бүс", prob: "Хаффын магадлал", pop: "Хүн амын нягт", time: "Аяллын хугацаа" };
  const st = { seed: seed0(), log: [], seen: 0 }, _v = [0, 0, 0], PRN = rx(31);
  let T = null, g = null, POP = null, CP = null, ROAD = null, FR = null, TTs = [], TTn = null, stores = [], cands = [], base = null, cur = null, pmax = 1, npos = null, popTot = 0;
  let segR = null, bld = null, sto = null, cmk = [], parts = null, pst = null, lbs = [];
  const brd = G.board(1024, 640, { ...BRD, title: "Хаффын загвар — зах зээлийн бүс" });
  function snapRoad(i, j) { let b = [i, j], bd = Infinity; for (let dj = -8; dj <= 8; dj++) for (let di = -8; di <= 8; di++) { const x = i + di, y = j + dj;
    if (x < 0 || y < 0 || x >= g.w || y >= g.h || !ROAD[y * g.w + x]) continue; const d = di * di + dj * dj; if (d < bd) { bd = d; b = [x, y]; } } return b; }
  function gen() {
    g = dem(st.seed, "plain", N, EXT, { relief: 30 }); const R = rx(hash(st.seed, "gis")), n = g.w * g.h, c = (g.w - 1) / 2, NZ = noise(hash(st.seed, "pop")), km = g.cell / 1000;
    const subs = [0, 1, 2].map((q) => { const a = q * TAU / 3 + R() * 0.8, d = (0.24 + 0.1 * R()) * g.w; return [c + Math.cos(a) * d, c + Math.sin(a) * d]; });
    POP = new Float32Array(n); ROAD = new Uint8Array(n); let tot = 0; const rr = 0.33 * g.w, sp = Math.max(8, Math.round(g.w / 8));
    for (let j = 0, k = 0; j < g.h; j++) for (let i = 0; i < g.w; i++, k++) { const r = Math.hypot(i - c, j - c);
      let d = Math.exp(-r * km / 1.5) + subs.reduce((a, [si, sj]) => a + 0.6 * Math.exp(-Math.hypot(i - si, j - sj) * km / 0.7), 0);
      d *= 0.55 + 0.9 * (0.5 + 0.5 * NZ.fbm(i * 0.08, j * 0.08, { oct: 3 })); if (NZ.n2(i * 0.05 + 9, j * 0.05) > 0.62) d *= 0.05; POP[k] = d; tot += d;
      ROAD[k] = i % sp === sp >> 1 || j % sp === sp >> 1 || Math.abs(r - rr) < 0.6 || (r < 0.42 * g.w && (Math.abs(i - j) < 0.6 || Math.abs(i + j - (g.w - 1)) < 0.6)) ? 1 : 0; }
    CP = new Float64Array(n); let acc0 = 0; for (let k = 0; k < n; k++) { POP[k] *= 320000 / tot; acc0 += POP[k]; CP[k] = acc0; } popTot = acc0; pmax = Math.max(...POP);
    FR = grid(g.w, g.h, 0, g.cell); for (let k = 0; k < n; k++) FR.a[k] = ROAD[k] ? 60 / 40000 : 60 / 12000; // мин/м: гол гудамж 40 км/ц, хороолол 12 км/ц
    const pos = [snapRoad(Math.round(c), Math.round(c)), ...subs.map(([a, b]) => snapRoad(Math.round(a), Math.round(b)))];
    stores = pos.map((p, q) => ({ i: p[0], j: p[1], S: q ? Math.round(10 + 16 * R()) : Math.round(40 + 8 * R()) })); stores.push({ i: 0, j: 0, S: 15 });
    cands = [0, 1, 2].map((q) => { const a = q * TAU / 3 + Math.PI / 3 + (R() - 0.5) * 0.5, d = (0.3 + 0.12 * R()) * g.w;
      return snapRoad(Math.round(clamp(c + Math.cos(a) * d, 3, g.w - 4)), Math.round(clamp(c + Math.sin(a) * d, 3, g.h - 4))); });
    TTs = stores.slice(0, 4).map((s) => costDist(FR, [[s.i, s.j]]));
  }
  function huffAll(withNew, tn) {
    const ns = withNew ? 5 : 4, n = g.w * g.h, att = stores.slice(0, ns).map((s, q) => Math.pow(q === 4 ? +P.sz : s.S, +P.alpha)), Pm = new Float32Array(ns * n), sales = new Array(ns).fill(0), d = new Array(ns);
    for (let k = 0; k < n; k++) { for (let q = 0; q < ns; q++) { const v = (q < 4 ? TTs[q] : tn).a[k]; d[q] = Math.max(0.3, Number.isFinite(v) ? v : 999); }
      const sh = huff(att, d, +P.lam); for (let q = 0; q < ns; q++) { Pm[q * n + k] = sh[q]; sales[q] += POP[k] * SPEND * sh[q]; } }
    return { Pm, sales, ns };
  }
  const posNew = () => (P.cand === "free" ? ijOf(g, +P.px, +P.py) : cands[CND.indexOf(P.cand)] || cands[0]);
  function calc(full) {
    if (full) base = huffAll(false); const p = posNew(); if (!npos || p[0] !== npos[0] || p[1] !== npos[1] || !TTn) { npos = p; TTn = costDist(FR, [[p[0], p[1]]]); }
    stores[4].i = npos[0]; stores[4].j = npos[1]; stores[4].S = +P.sz; cur = P.newOn ? huffAll(true, TTn) : base;
    const n = g.w * g.h, sel = Math.min(+P.sel, cur.ns - 1); let ps = 0, tt = 0, pw = 0;
      for (let k = 0; k < n; k++) { if (cur.Pm[sel * n + k] > 0.5) ps += POP[k];
        const tv = (sel < 4 ? TTs[sel] : TTn).a[k]; if (Number.isFinite(tv)) { tt += tv * POP[k] * cur.Pm[sel * n + k]; pw += POP[k] * cur.Pm[sel * n + k]; } }
    cur.popSel = ps; cur.avgT = pw > 0 ? tt / pw : NaN; cur.sel = sel; cur.canA = P.newOn ? (base.sales[0] - cur.sales[0]) / base.sales[0] : 0;
    cur.net = P.newOn ? cur.sales[4] - (base.sales[0] - cur.sales[0]) : 0; cur.thr = +P.sz * 1000 * BE;
    X.bars(SNM.slice(0, cur.ns).map((nm, q) => [nm, +(cur.sales[q] / 1e9).toFixed(2), SCOL[q]]));
  }
  const colorFn = (z, i, j) => {
    const k = j * g.w + i, n = g.w * g.h, Ly = P.lay, rd = ROAD[k]; let c;
    if (Ly === "pop") c = cmap("heat", clamp(POP[k] / pmax, 0, 1));
    else if (Ly === "prob") c = cmap("viridis", cur.Pm[cur.sel * n + k]);
    else if (Ly === "time") { const t = (cur.sel < 4 ? TTs[cur.sel] : TTn).a[k]; c = cmap("viridis", clamp(1 - t / 30, 0, 1)); }
    else { let b = 0, bv = -1; for (let q = 0; q < cur.ns; q++) { const v = cur.Pm[q * n + k]; if (v > bv) { bv = v; b = q; } } c = mix([241, 245, 249], SRGB[b], clamp(0.25 + 0.75 * bv, 0, 1)); }
    return rd ? mix(c, [30, 41, 59], 0.55) : c;
  };
  function scene() {
    T = G.terrain(g, { size: TER.size, hx: 3, at: TER.at, color: colorFn, tag: "Хотын газрын зураг — дарж шинэ дэлгүүрийн байршил сонгоно",
      pick: (i, j) => { X.setParam("cand", "free"); X.setParam("px", Math.round(i / (g.w - 1) * 100)); X.setParam("py", Math.round(j / (g.h - 1) * 100)); upd(false); X.step(3); } });
    segR = T.segs([], "#1e293b", { op: 0.9, lift: 0.01 }); bld = K.inst(K.boxGeo(), NB, { parent: T.g }); sto = K.inst(K.boxGeo(), 5, { parent: T.g });
    for (let q = 0; q < 3; q++) cmk.push(T.mark(0, 0, "#fde047", 0.75)); parts = G.parts(NPT, { size: 0.06, parent: T.g }); pst = new Float32Array(NPT * 6);
    for (let q = 0; q < 5; q++) lbs.push(K.label(SNM[q], [0, 0, 0], { wide: q !== 4 }));
  }
  function objects() {
    const L0 = [], sp = Math.max(8, Math.round(g.w / 8)), c = (g.w - 1) / 2, rr = 0.33 * g.w;
    for (let q = sp >> 1; q < g.w; q += sp) { L0.push([[q, 0], [q, g.h - 1]]); L0.push([[0, q], [g.w - 1, q]]); }
    const rg = []; for (let q = 0; q <= 96; q++) { const a = q / 96 * TAU; rg.push([c + Math.cos(a) * rr, c + Math.sin(a) * rr]); } L0.push(rg);
    const e = 0.42 * g.w / Math.SQRT2; L0.push([[c - e, c - e], [c + e, c + e]]); L0.push([[c - e, c + e], [c + e, c - e]]); segR.set(L0);
    const R = rx(hash(st.seed, "bld")); for (let q = 0; q < NB; q++) { const k = sample(R()), i = k % g.w, j = (k / g.w) | 0; if (ROAD[k]) { bld.hide(q); continue; }
      const p = lp(T, i + (R() - 0.5) * 0.6, j + (R() - 0.5) * 0.6), d = POP[k] / pmax; bld.set(q, p.x, p.y, p.z, 0.04, 0.03 + 0.3 * d ** 1.3 * (0.6 + 0.8 * R()), 0.04, R() * 0.3);
      bld.color(q, ["#cbd5e1", "#e2e8f0", "#94a3b8", "#fecaca"][q % 4]); }
    cands.forEach((p, q) => T.place(cmk[q], p[0], p[1]));
  }
  function sample(u) { const v = u * popTot; let lo = 0, hi = CP.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (CP[m] < v) lo = m + 1; else hi = m; } return lo; }
  function storesUpd() {
    stores.forEach((s, q) => { if (q === 4 && !P.newOn) { sto.hide(4); lbs[4].show(false); return; } const p = lp(T, s.i, s.j), w = 0.08 + 0.0045 * s.S;
      sto.set(q, p.x, p.y, p.z, w, 0.14 + 0.002 * s.S, w * 0.8); sto.color(q, SCOL[q]);
      lbs[q].at(wa(T, s.i, s.j, 0.45)).set(SM ? `${SNM[q]} · ${nf(cur.sales[q] / 1e9, 0)}` : `${SNM[q]} · ${nf(cur.sales[q] / 1e9, 1)} тэрбум ₮`).show(true); });
    cmk.forEach((m, q) => { m.visible = P.cand !== CND[q] || !P.newOn; });
  }
  function respawn(q) { const k = sample(PRN()), n = g.w * g.h; let u = PRN(), d = 0; for (; d < cur.ns - 1; d++) { u -= cur.Pm[d * n + k]; if (u <= 0) break; }
    pst[q * 6] = k % g.w; pst[q * 6 + 1] = (k / g.w) | 0; pst[q * 6 + 2] = stores[d].i; pst[q * 6 + 3] = stores[d].j; pst[q * 6 + 4] = 0; pst[q * 6 + 5] = 0.25 + 0.3 * PRN(); parts.col(q, SCOL[d]); }
  function draw() {
    if (!cur) return; const c = brd.ctx, W = 1024; bHead(c, W, `Хаффын загвар — ${LYN[P.lay]}`, `λ = ${nf(+P.lam, 2)} · α = ${nf(+P.alpha, 1)} · ${nf(EXT / 1000, 1)} км`);
    const F = bMap(c, g, colorFn, 14, 66, 530); cands.forEach((p, q) => { const x = F.X(p[0]), y = F.Y(p[1]); c.fillStyle = "#fde047"; c.fillRect(x - 9, y - 9, 18, 18); c.strokeStyle = "#0f172a";
      c.lineWidth = 2; c.strokeRect(x - 9, y - 9, 18, 18); tx(c, `K${q + 1}`, x + 13, y, { s: 16, w: 800, c: "#0f172a", halo: "#fde047" }); });
    stores.forEach((s, q) => { if (q === 4 && !P.newOn) return; dot(c, F.X(s.i), F.Y(s.j), 7 + 0.25 * (q === 4 ? +P.sz : s.S), SCOL[q], "#ffffff", 3); });
    if (P.lay === "area") SNM.slice(0, cur.ns).forEach((nm, q) => swl(c, 14 + q * 106, 68 + 530 + 20, [[nm.replace(" дэлгүүр", ""), SCOL[q]]], 104, 14, 20));
    else legendBar(c, P.lay === "pop" ? "heat" : "viridis", P.lay === "time" ? 30 : 0, P.lay === "pop" ? Math.round(pmax) : P.lay === "time" ? 0 : 1, 14, 68 + 530 + 8, 530, 10, "", { s: 12, color: "#cbd5e1" });
    const x = 560, w = 450, rows = SNM.slice(0, cur.ns).map((nm, q) => [nm, nf(q === 4 ? +P.sz : stores[q].S, 0), q < 4 ? nf(base.sales[q] / 1e9, 1) : "—", nf(cur.sales[q] / 1e9, 1),
      q < 4 && P.newOn ? nf((cur.sales[q] / base.sales[q] - 1) * 100, 1) + " %" : "—"]);
    const y1 = btab(c, x, 70, w, 36, ["Төв", "Талбай, мян. м²", "Өмнө", "Одоо", "Өөрчлөлт"], rows, [1.6, 1.2, 0.9, 0.9, 1.1], (r) => (r === cur.sel ? "#1e3a8a" : null), 15);
    tx(c, "Борлуулалт, тэрбум ₮/жил", x, y1 + 18, { s: 14, w: 600, c: "#93c5fd" });
    kv(c, x, y1 + 50, w, P.newOn ? [["Шинэ дэлгүүрийн борлуулалт", money(cur.sales[4])], ["Ашгийн босго (2 сая ₮/м²)", money(cur.thr), cur.sales[4] >= cur.thr ? "#4ade80" : "#f87171"],
      ["Зах зээлийн хувь", nf(cur.sales[4] / (popTot * SPEND) * 100, 1) + " %"], ["А төвөөс булаасан (каннибализм)", nf(cur.canA * 100, 1) + " %", cur.canA > 0.25 ? "#f87171" : "#4ade80"],
      ["Сүлжээний цэвэр өсөлт (А + шинэ)", money(cur.net)], [`${SNM[cur.sel]}: P > 0.5 хүн ам`, nfi(cur.popSel) + " хүн"], ["Дундаж хүрэх хугацаа", nf(cur.avgT, 1) + " мин"]]
      : [[`${SNM[cur.sel]}: P > 0.5 хүн ам`, nfi(cur.popSel) + " хүн"], ["Дундаж хүрэх хугацаа", nf(cur.avgT, 1) + " мин"], ["Нийт зах зээл", money(popTot * SPEND)]], 16, 29);
    brd.dirty();
  }
  function upd(full) { calc(full); T.recolor(colorFn); storesUpd(); draw(); }
  function build() {
    gen(); npos = null; TTn = null; calc(true); if (!T) scene(); else T.set(g, { rebase: true }); objects(); T.recolor(colorFn); storesUpd(); draw();
    for (let q = 0; q < NPT; q++) { respawn(q); pst[q * 6 + 4] = PRN(); }
  }
  function bestCand() { const r = cands.map((p) => { const tn = costDist(FR, [[p[0], p[1]]]); return huffAll(true, tn).sales[4]; }); return r.indexOf(Math.max(...r)); }
  function score() {
    const Lg = st.log, bc = bestCand(), c1 = new Set(Lg.map((r) => r[0] + "|" + r[1])).size >= 3, c2 = +P.ans === bc, c3 = new Set(Lg.map((r) => r[2])).size >= 2;
    const c4 = new Set(Lg.map((r) => r[3] + "|" + r[4])).size >= 2, c5 = [1, 2, 4, 8].filter((b) => st.seen & b).length >= 3, c6 = Lg.some((r) => r[5] >= r[6] && r[7] < 0.25);
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${new Set(Lg.map((r) => r[0] + "|" + r[1])).size} байршлыг үнэлсэн (≥ 3, 20)<br>` +
      `${ok(c2)} Хамгийн их борлуулалттай нэр дэвшигч: K${bc + 1} (одоогийн λ, α, талбайгаар) (20)<br>${ok(c3)} Зайн саадын илтгэгч λ-ийн нөлөөг шалгасан (15)<br>` +
      `${ok(c4)} Татах хүч (α) эсвэл дэлгүүрийн талбайг өөрчилж харьцуулсан (15)<br>${ok(c5)} Зах зээлийн бүс, магадлал, хүн ам, хугацааны зураглалаас ≥ 3-ыг шинжилсэн (15)<br>` +
      `${ok(c6)} Ашгийн босгыг давсан, А төвийн каннибализм < 25 % байршил олсон (15)<br>Лавлах: λ ≈ 1.5–2.5 (хүнсний дэлгүүрт их, тусгай бараанд бага); λ их бол зах зээлийн бүс жижгэрч ойрын төв давамгайлна.`);
    X.step(5);
  }
  return {
    title: "Эдийн засгийн GIS загварчлал: Хаффын загвар, зах зээлийн бүс, шинэ дэлгүүрийн байршил",
    goal: "Хотын гудамжны сүлжээгээр нүд бүрээс худалдааны төв хүртэлх <b>аяллын хугацаа</b>-г (зардал-зай) тооцож, <b>Хаффын загвар</b>-аар худалдан авагч төв бүрийг сонгох магадлалын гадарга, " +
      "<b>зах зээлийн бүс</b>-ийг газрын зураг дээр байгуулах; хүн амын тархалтаар <b>борлуулалтын таамаг</b> гаргаж, гурван нэр дэвшигч болон чөлөөт цэгт <b>шинэ дэлгүүрийн байршил</b>-ыг " +
      "ашгийн босго ба каннибализмаар үнэлж сонгох.",
    kit: ["Зохиомол хот 7.7 × 7.7 км, 320 мянган хүн", "Гудамжны сүлжээ (гол гудамж 40 км/ц, хороолол 12 км/ц)", "Зардал-зайн шинжилгээ (Дийкстра)", "Хаффын магадлалын загвар",
      "Борлуулалтын таамаг, каннибализм", "3D хот: барилга, худалдааны төв, худалдан авагчдын урсгал"],
    theory: "<b>Хаффын загвар (1963):</b> P<sub>ij</sub> = (S<sub>j</sub><sup>α</sup>/T<sub>ij</sub><sup>λ</sup>) / " +
      "Σ<sub>k</sub>(S<sub>k</sub><sup>α</sup>/T<sub>ik</sub><sup>λ</sup>) — i хорооллын оршин суугч j төвийг сонгох магадлал; " +
      "S — талбай (татах хүч), T — аяллын хугацаа, α — татах хүчний мэдрэмж, λ — зайн саадын илтгэгч.<br><b>Аяллын хугацаа:</b> нүд бүрийн зардал (мин/м) — гол гудамж 40 км/ц, хорооллын зам 12 км/ц; " +
      "Дийкстрагийн алгоритмаар (8 хөрш) хамгийн бага хуримтлагдсан зардал. " +
      "<br><b>Борлуулалт:</b> R<sub>j</sub> = Σ<sub>i</sub> H<sub>i</sub>·C·P<sub>ij</sub> (H — хүн ам, C = 1.6 сая ₮/хүн·жил худалдааны төвд зарцуулах). " +
      "<b>Зах зээлийн бүс</b> — P хамгийн их төвөөр ангилсан нүднүүд. <b>Каннибализм</b> — шинэ салбар өөрийн сүлжээний хуучин дэлгүүрээс булаасан борлуулалт; ашгийн босго 2 сая ₮/м²·жил. " +
      "Тоон утгууд — сургалтын утга, хот зохиомол.",
    safety: "Компьютерийн ажил. Бодит шийдвэрт хүн амын тооллогын нэгж, худалдан авалтын судалгаа (хаанаас худалдан авдаг), зогсоол, нийтийн тээвэр, өрсөлдөгчийн хариу үйлдлийг нэмж " +
      "загварыг одоогийн борлуулалтаар тохируулна (λ, α-г үнэлнэ).",
    steps: ["Зах зээлийн бүс ба хүн амын нягтын зургийг харж, одоогийн 4 төвийн борлуулалтыг уншина.", "Төв сонгож «Хаффын магадлал» ба «Аяллын хугацаа» зураглалыг харьцуулна.",
      "λ ба α-г өөрчилж зах зээлийн бүс хэрхэн өөрчлөгдөхийг ажиглана.", "Шинэ дэлгүүрийг K1–K3 эсвэл чөлөөт цэгт (гадаргад дарж) байрлуулж, борлуулалт, каннибализмыг «Бүртгэх».",
      "Хамгийн сайн нэр дэвшигчийг хариултаар сонгоно.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "lay", n: "Зураглал", opts: [["area", "Зах зээлийн бүс"], ["prob", "Хаффын магадлал (сонгосон төв)"], ["pop", "Хүн амын нягт"], ["time", "Аяллын хугацаа (сонгосон төв)"]], v: "area" },
      { k: "sel", n: "Сонгосон төв", opts: SNM.map((nm, q) => [q, nm]), v: 4 },
      { k: "lam", n: "Зайн саадын илтгэгч λ", min: 1, max: 3, step: 0.25, v: 2 },
      { k: "alpha", n: "Татах хүчний илтгэгч α", min: 0.5, max: 1.5, step: 0.1, v: 1 },
      { k: "newOn", n: "Шинэ дэлгүүр нээх", bool: true, v: true },
      { k: "cand", n: "Шинэ дэлгүүрийн байршил", opts: [["c1", "Нэр дэвшигч K1"], ["c2", "Нэр дэвшигч K2"], ["c3", "Нэр дэвшигч K3"], ["free", "Чөлөөт цэг (X, Y)"]], v: "c1" },
      { k: "px", n: "Чөлөөт цэг: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 30 },
      { k: "py", n: "Чөлөөт цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 65 },
      { k: "sz", n: "Шинэ дэлгүүрийн талбай", u: "мян. м²", min: 5, max: 40, step: 1, v: 15 },
      { k: "ans", n: "Хариулт: хамгийн сайн нэр дэвшигч", opts: [[-1, "— сонгоогүй —"], [0, "K1"], [1, "K2"], [2, "K3"]], v: -1 },
    ],
    actions: [{ k: "rec", n: "Байршил бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ хот", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Худалдааны төв", y: "Борлуулалт, тэрбум ₮/жил", type: "line", series: [] },
    cols: ["Байршил", "Талбай, мян. м²", "λ", "α", "Борлуулалт, тэрбум ₮", "Босго, тэрбум ₮", "Каннибализм, %", "Цэвэр өсөлт, тэрбум ₮", "Хувь, %"],
    view: view(K),
    reset() { st.seed = seed0(); st.log = []; st.seen = 0; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (!g) return;
      if (k === "lay") { st.seen |= { area: 1, prob: 2, pop: 4, time: 8 }[P.lay] || 0; T.recolor(colorFn); draw(); X.step(1); }
      else if (k === "ans") X.step(4);
      else if (k === "lam" || k === "alpha") { upd(true); X.step(2); }
      else if (k === "px" || k === "py") { if (P.cand === "free") { upd(false); X.step(3); } }
      else { upd(false); X.step(k === "sel" ? 1 : 3); }
    },
    onAction(k) {
      if (!cur) return;
      if (k === "rec") { if (!P.newOn) { X.note("Эхлээд «Шинэ дэлгүүр нээх»-ийг асаана уу", true); return; } const nm = P.cand === "free" ? `чөлөөт (${P.px}; ${P.py})` : `K${CND.indexOf(P.cand) + 1}`;
        X.row([nm, +P.sz, nf(+P.lam, 2), nf(+P.alpha, 1), nf(cur.sales[4] / 1e9, 2), nf(cur.thr / 1e9, 2), nf(cur.canA * 100, 1), nf(cur.net / 1e9, 2), nf(cur.sales[4] / (popTot * SPEND) * 100, 1)]);
        st.log.push([npos[0], npos[1], +P.lam, +P.alpha, +P.sz, +(cur.sales[4] / 1e9).toFixed(3), +(cur.thr / 1e9).toFixed(3), +cur.canA.toFixed(4)]); if (st.log.length > 50) st.log.shift();
        X.note(`Бүртгэв: ${nm} — ${money(cur.sales[4])}`); X.step(3); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ хот (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!T || !cur) return;
      for (let q = 0; q < NPT; q++) { const o = q * 6; pst[o + 4] += dt * pst[o + 5]; if (pst[o + 4] >= 1) { respawn(q); }
        const f = pst[o + 4]; lxyz(T, g, lerp(pst[o], pst[o + 2], f), lerp(pst[o + 1], pst[o + 3], f), 0.05 + 0.25 * Math.sin(f * Math.PI), _v); parts.set(q, _v[0], _v[1], _v[2]); }
      parts.flush();
    },
    read: () => [["Шинэ дэлгүүрийн борлуулалт", nf(cur && P.newOn ? cur.sales[4] / 1e9 : NaN, 2), "тэрбум ₮/жил"], ["Зах зээлийн хувь", nf(cur && P.newOn ? cur.sales[4] / (popTot * SPEND) * 100 : NaN, 1), "%"],
      ["А төвийн каннибализм", nf(cur ? cur.canA * 100 : NaN, 1), "%"], ["Сүлжээний цэвэр өсөлт", nf(cur ? cur.net / 1e9 : NaN, 2), "тэрбум ₮"], ["Ашгийн босго", nf(cur ? cur.thr / 1e9 : NaN, 2), "тэрбум ₮"],
      ["Сонгосон төвийн хүрээ (P > 0.5)", nfi(cur?.popSel), "хүн"], ["Дундаж хүрэх хугацаа", nf(cur?.avgT, 1), "мин"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, seen: st.seen }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seen = Math.round(num(s.seen, 0, 15, 0));
      st.log = arr(s.log, 50).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [Math.round(num(r[0], 0, 256, 0)), Math.round(num(r[1], 0, 256, 0)), num(r[2], 1, 3, 2), num(r[3], 0.5, 1.5, 1),
        num(r[4], 5, 40, 15), num(r[5], 0, 1e4, 0), num(r[6], 0, 1e4, 0), num(r[7], -1, 1, 0)]);
      const sd = okS(s.seed) ? s.seed : st.seed; if (sd !== st.seed || !g) { st.seed = sd; build(); } else upd(true);
    },
    dispose() { DC.clear(); },
  };
};

GK.engine("gecc", M);
})();
