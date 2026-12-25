/* surgalt.mn — лабораторийн хөдөлгүүр «gurb»: хотын газарзүй (салбар urbgeo). SGGeoKit дээр; SGGeoData ашиглахгүй — хот, газар, барилга, хүн ам бүгд
   seed-ээр үүсгэсэн ЗОХИОМОЛ сургалтын өгөгдөл (өргөрөг 47.9° орчим, 48 × 48 нэгж талбар × 150 м = 7.2 × 7.2 км; тоонууд — «сургалтын утга»).
   lumap  — агаарын/хиймэл дагуулын зургийн (NDVI, NDBI, ойлт, лидарын өндөр) шийдвэрийн модоор газар ашиглалт ангилах: пиксел, объект (нэгж талбар),
            олонхын нэгтгэл; пикселийн хэмжээ 2/10/30 м, улирал; газрын бүртгэлтэй тулгаж алдааны матриц, нийт нарийвчлал, каппа; хээрийн шалгалт.
   luse   — Бёрджессийн цагираг, Хойтын сектор, олон цөмт (Харрис–Уллман) ба газрын үнийн өрсөлдөөний (Алонсо) загварыг зохиомол хоттой тулгах (тохирол, каппа);
            төвөөс гарах огтлолоор газрын үнэ хэмжиж экспоненциал градиент, bid-rent шугамуудын огтлолцол = бүсийн хил; 3D — газрын үнийн гадарга.
   sprawl — эсийн автомат (SLEUTH маягийн: аяндаа, шинэ төв, захаас, замын дагуу; налуугийн эсэргүүцэл, хамгаалалттай газар): 1990→2020 цуваагаар тохируулах
            (Ли–Салли индекс), тэлэлтийн хэв маяг (дүүргэлт/захаас/үсрэлт/шугаман), Шенноны энтропи, нягтын бууралт, 2040 таамгийн хувилбар.
   city3d — дүүргийн 3D загвар (DSM 5 м): тэнгэр харагдах хүчин зүйл (SVF, загасны нүдэн зураг), гудамжны хавцал H/W, барилгын өндрийн тархалт, skyline,
            өвлийн/зуны туйлын үдийн сүүдэр, салхины урд талын талбайн индекс λf ба салхины коридор.
   dens   — хороолол бүрийн барилгын эзлэх хувь (BCR), давхрын талбайн коэффициент (FAR), орон сууц/га, хүн/га, Spacematrix; Кларкийн D(r) = D0·e^(−br)
            цагирагаар, моно/поли төвт регресс, он цагийн градиент хавтгайрах.
   green  — ногоон байгууламж хүртэх зай (300/500/800 м; шулуун ба голын гүүрээр), нэг хүнд ногдох ногоон талбай (хороогоор), NDVI, гадаргын температур ба
            хөргөх нөлөө; парк нэмэх төлөвлөгөө — шинээр хамрагдсан хүн амыг шуналтай (greedy) оновчтой хувилбартай харьцуулна. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T3 = window.THREE; if (!KIT || !BIZ || !T3) return;
const { clamp, lerp, nf, nfi, pack, seed0, tx, mixc, ramp } = KIT, { rx, hash } = BIZ;
const { terrain, grid, gstats, bil, slope, edt, costDist, noise, accuracy, sun, legendBar, textFit, h2r } = GK;
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;

/* ======================= нийтлэг туслах ======================= */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const arr = (v, n) => (Array.isArray(v) ? v.slice(-n) : []);
const pc = (v, d = 1) => nf(v * 100, d);
const angD = (a, b) => { let d = Math.abs(a - b) % TAU; return d > Math.PI ? TAU - d : d; };
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const LAT = 47.9; // зохиомол хотын өргөрөг (ойролцоо)
const OFFC = {};
// нүд бүрийг нэг пиксел болгон далд канваст бичиж, томруулж (бүдгэрүүлэхгүй) буулгана
function cellImg(w, h, fn, slot = "a") {
  const key = slot + w + "x" + h; let c = OFFC[key];
  if (!c) { c = OFFC[key] = document.createElement("canvas"); c.width = w; c.height = h; c._x = c.getContext("2d"); c._d = c._x.createImageData(w, h); }
  const d = c._d.data; for (let k = 0; k < w * h; k++) { const q = fn(k); if (q) { d[k * 4] = q[0]; d[k * 4 + 1] = q[1]; d[k * 4 + 2] = q[2]; d[k * 4 + 3] = q[3] ?? 255; } else d[k * 4 + 3] = 0; }
  c._x.putImageData(c._d, 0, 0); return c;
}
function blit(ctx, src, x, y, w, h) { ctx.imageSmoothingEnabled = false; ctx.drawImage(src, x, y, w, h); ctx.imageSmoothingEnabled = true; }
const rgb = (hex) => h2r(hex);
// самбарын гарчиг ба хайрцаг
function head(c, W, t, sub) { c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 54); tx(c, t, 18, 27, { s: 27, w: 800, c: "#f8fafc", max: W * 0.6 });
  if (sub) tx(c, sub, W - 18, 27, { s: 20, w: 600, c: "#93c5fd", a: "right", max: W * 0.38 }); }
function lines(c, L0, x, y, w, lh = 34, s = 23) { for (const q of L0) { if (!q) { y += lh * 0.45; continue; } const [t, col, wt] = Array.isArray(q) ? q : [q];
  tx(c, t, x, y, { s, w: wt || 600, c: col || "#1e293b", max: w }); y += lh; } return y; }
function swatch(c, items, x, y, w, s = 19, cols = 2) {
  const cw = w / cols, rh = s * 1.55; items.forEach(([t, col], q) => { const xx = x + (q % cols) * cw, yy = y + Math.floor(q / cols) * rh; c.fillStyle = col; c.fillRect(xx, yy - s * 0.45, s * 1.1, s * 0.9);
    c.strokeStyle = "#475569"; c.lineWidth = 1; c.strokeRect(xx + 0.5, yy - s * 0.45 + 0.5, s * 1.1 - 1, s * 0.9 - 1); tx(c, t, xx + s * 1.5, yy, { s, w: 600, c: "#334155", max: cw - s * 1.8 }); });
  return y + Math.ceil(items.length / cols) * rh;
}

/* ---------- тайз: гадарга (зүүн/доор) + самбар (баруун/дээр) ---------- */
const sview = (K) => (K.small ? K.view({ w: 7.0, h: 9.6, target: [0, 2.45, 0.6], dir: [0, 0.78, 1] }) : K.view({ w: 15.8, h: 6.9, target: [-0.45, 1.9, 0.3], dir: [0, 0.64, 1] }));
function stage(X, K, G, g, o = {}) {
  const SM = K.small, size = SM ? 6.2 : 6.8, ray = new T3.Raycaster();
  const T = G.terrain(g, { size, hx: o.hx ?? 1, at: SM ? [0, 0, 1.55] : [-3.75, 0, 0.3], color: o.color || "elev", lift: o.lift ?? 0.1, pick: o.pick ? () => o.pick() : null, tag: o.tag });
  const B = G.board(1024, 768, { w: SM ? 6.3 : 7.0, at: SM ? [0, 0, -2.0] : [3.85, 0, -0.55], tilt: -0.2, title: o.title });
  const view = sview(K);
  const ov = document.createElement("canvas"); ov.width = ov.height = o.ovs || 384;
  // cellAt(n) — заагчийн туяа гадаргыг огтолсон цэгийн нүд [i, j] (нүдний тор n × n; барилгын ард ч гадаргыг онодог)
  const cellAt = (n, nz = n) => { const r = G.ray(); if (!r) return null; ray.ray.copy(r); const q = ray.intersectObject(T.mesh)[0]; if (!q) return null;
    T.g.updateWorldMatrix(true, false); const p = T.g.worldToLocal(q.point.clone()), i = Math.floor((p.x / T.W + 0.5) * n), j = Math.floor((p.z / T.D + 0.5) * nz);
    return i >= 0 && j >= 0 && i < n && j < nz ? [i, j] : null; };
  // нүдний төвийн локал байрлал (T.g дотор)
  const at = (i, j, n, nz = n) => { const gr = T.grid(); return [-T.W / 2 + T.W * (i + 0.5) / n, T.yOf(bil(gr, (i + 0.5) / n * (gr.w - 1), (j + 0.5) / nz * (gr.h - 1))), -T.D / 2 + T.D * (j + 0.5) / nz]; };
  const wp = (p, lift = 0) => { T.g.updateWorldMatrix(true, false); const v = T.g.localToWorld(new T3.Vector3(p[0], p[1] + lift, p[2])); return [v.x, v.y, v.z]; };
  return { T, B, view, ov, oc: ov.getContext("2d"), cellAt, at, wp };
}

/* ======================= зохиомол хот ======================= */
const NC = 48, CM = 150, CA = CM * CM; // 48 × 48 нэгж талбар, 150 м (2.25 га)
const COM = 0, RES = 1, GER = 2, IND = 3, GRN = 4, WAT = 5, VAC = 6;
const LU = [["Худалдаа, үйлчилгээ", "#e4572e"], ["Орон сууц (олон давхар)", "#f2a541"], ["Гэр хороолол, амины сууц", "#e9d68a"], ["Үйлдвэр, агуулах", "#8e7dbe"],
  ["Ногоон байгууламж", "#4caf50"], ["Ус (гол)", "#3b82c4"], ["Сул газар, хээр", "#cfc6b4"]];
const LUS = ["Худалдаа", "Орон сууц", "Гэр хороолол", "Үйлдвэр", "Ногоон", "Ус", "Сул газар"], LUR = LU.map((q) => rgb(q[1]));
const CITY = new Map();
// genCity(seed, {t: 0…1 өсөлтийн үе, poly: дэд төвийн хүч 0…1}) → нэгж талбар бүрийн зориулалт, давхар, BCR, хүн ам, гол зам
function genCity(seed, o = {}) {
  const t = o.t ?? 1, poly = o.poly ?? 1, key = seed + "|" + t + "|" + poly; let C = CITY.get(key); if (C) return C;
  const n = NC, R = rx(hash(seed, 7101)), Nz = noise(hash(seed, 7102)), A = n * n, O3 = { oct: 3 };
  const c0 = [n * (0.44 + 0.12 * R()), n * (0.42 + 0.12 * R())], aI = R() * TAU, aH = aI + Math.PI * (0.75 + 0.5 * R()), ph = R() * TAU;
  const subs = [-1, 1].map((s) => { const a = aI + s * (1.75 + 0.45 * R()), r = n * (0.2 + 0.05 * R()); return [c0[0] + Math.cos(a) * r, c0[1] + Math.sin(a) * r]; });
  const ry = (x) => c0[1] + n * (0.14 + 0.04 * Math.sin(x / n * 5 + ph));
  const arts = Array.from({ length: 5 }, (_, q) => aI + 0.3 + q * TAU / 5 + 0.25 * (R() - 0.5));
  const parks = Array.from({ length: 5 }, () => { const a = R() * TAU, r = n * (0.08 + 0.2 * R()); return [c0[0] + Math.cos(a) * r, c0[1] + Math.sin(a) * r, 1 + 1.3 * R()]; });
  const lu = new Uint8Array(A), fl = new Float32Array(A), bcr = new Float32Array(A), pop = new Float32Array(A), d0 = new Float32Array(A), road = new Uint8Array(A), dsub = new Float32Array(A);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, x = i + 0.5, y = j + 0.5, dx = x - c0[0], dy = y - c0[1], d = Math.hypot(dx, dy) / n, a = Math.atan2(dy, dx), e = Nz.fbm(x / n * 3, y / n * 3, O3);
    const ds = Math.min(Math.hypot(x - subs[0][0], y - subs[0][1]), Math.hypot(x - subs[1][0], y - subs[1][1])) / n, re = (0.25 + 0.16 * t) * (1 + 0.18 * e + 0.12 * Math.cos(a - aH)), wy = ry(x);
    d0[k] = Math.hypot(dx, dy) * CM; dsub[k] = ds * n * CM;
    for (const ar of arts) { const al = dx * Math.cos(ar) + dy * Math.sin(ar), pp = Math.abs(-dx * Math.sin(ar) + dy * Math.cos(ar)); if (al > 0 && pp < 0.55 && d < re + 0.06) road[k] = 1; }
    let u;
    if (Math.abs(y - wy) < 0.75) u = WAT;
    else if (d < 0.06 + 0.012 * e || (poly > 0.2 && ds < 0.03 * poly && d < re)) u = COM;
    else if (angD(a, aI) < 0.36 + 0.1 * e && d > 0.09 && d < re * 1.04) u = IND;
    else if (d > re) u = VAC;
    else if (Math.min(d, poly > 0.2 ? ds * 1.7 + 0.06 : 9) > re * 0.68 + 0.03 * e) u = GER;
    else u = RES;
    if (u !== WAT && u !== COM && d < re * 1.02) { for (const p of parks) if (Math.hypot(x - p[0], y - p[1]) < p[2] * (1 + 0.3 * Nz.n2(x / 3, y / 3))) u = GRN; if (Math.abs(y - wy) < 1.8 && e > 0) u = GRN; }
    lu[k] = u; const h = R();
    if (u === COM) { const m = Math.max(Math.exp(-d / 0.07), 0.5 * poly * Math.exp(-ds / 0.03)); fl[k] = Math.round(3 + 13 * m + 3 * h); bcr[k] = 0.48 + 0.14 * h; }
    else if (u === RES) { fl[k] = Math.round(3 + 9 * Math.exp(-d / (0.14 + 0.1 * t)) + 3 * h + 6 * poly * Math.exp(-ds / 0.07)); bcr[k] = 0.2 + 0.1 * h; }
    else if (u === GER) { fl[k] = 1; bcr[k] = 0.1 + 0.08 * h; }
    else if (u === IND) { fl[k] = 1 + Math.round(h * 1.4); bcr[k] = 0.35 + 0.18 * h; }
    const fa = fl[k] * bcr[k] * CA;
    pop[k] = u === RES ? fa * 0.75 / 30 : u === COM ? fa * 0.1 / 30 : u === GER ? CA / 650 * 3.9 * (0.8 + 0.4 * R()) : 0;
  }
  C = { n, lu, fl, bcr, pop, d0, dsub, road, c0, subs, aI, aH, ry, arts, parks, seed, t, poly };
  CITY.set(key, C); if (CITY.size > 8) CITY.delete(CITY.keys().next().value); return C;
}
// хотын гадарга: зөөлөн тал (49 × 49 зангилаа = нүдний булан), голын хөндий
function cityGround(C, seed) {
  const g = terrain(seed, { n: NC + 1, kind: "plain", relief: 24, base: 1300, cell: CM }), n = NC;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const dy = j - C.ry(i); g.a[j * (n + 1) + i] -= 9 * Math.exp(-(dy * dy) / 8); }
  return g;
}
// барилга: K.inst (гадаргын өндөрт тус бүр суурьтай), ex — босоо өсгөлт
function mkBld(K, T, nMax) { return K.inst(K.boxGeo(), nMax, { parent: T.g, r: 0.78 }); }
function putCity(S, I, C, colOf, ex = 4) {
  const n = C.n, T = S.T, cw = T.W / n, R = rx(hash(C.seed, 7111)), bk = []; let q = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, fl = C.fl[k]; if (!(fl > 0) || q >= I.n - 3) { if (fl > 0) R(); continue; }
    const [x, y, z] = S.at(i, j, n), col = colOf(k), r0 = R();
    if (C.lu[k] === GER) { for (let m = 0; m < 3 && q < I.n; m++) { const ox = ((m % 2) - 0.5) * cw * 0.45 + (r0 - 0.5) * cw * 0.1, oz = (m - 1) * cw * 0.3, s = cw * 0.2;
      I.set(q, x + ox, y - 0.01, z + oz, s, 3.5 * T.sH * ex + 0.01, s); I.color(q, col); bk[q++] = k; } }
    else { const s = Math.sqrt(C.bcr[k]) * cw * 0.95, ry0 = C.lu[k] === RES ? (r0 < 0.5 ? 0 : Math.PI / 2) : 0, sw = C.lu[k] === RES ? s * 1.35 : s, sd = C.lu[k] === RES ? s * 0.7 : s;
      I.set(q, x, y - 0.01, z, sw, fl * 3.2 * T.sH * ex + 0.01, sd, ry0); I.color(q, col); bk[q++] = k; }
  }
  for (let m = q; m < I.n; m++) I.hide(m);
  return bk;
}
function paintCity(I, bk, colOf) { for (let q = 0; q < bk.length; q++) I.color(q, colOf(bk[q])); }
// ногоон нүдэнд мод
function putTrees(S, Tr, C, step = 1) {
  const n = C.n, R = rx(hash(C.seed, 7121)), cw = S.T.W / n; let q = 0;
  for (let k = 0; k < n * n && q < Tr.count; k++) { if (C.lu[k] !== GRN) continue; const i = k % n, j = (k / n) | 0;
    for (let m = 0; m < 3; m += step) { if (q >= Tr.count) break; const [x, y, z] = S.at(i, j, n); Tr.set(q++, x + (R() - 0.5) * cw * 0.8, y, z + (R() - 0.5) * cw * 0.8, 0.05 + 0.03 * R(), R() * 0.6 - 0.3); } }
  for (let m = q; m < Tr.count; m++) Tr.hide(m);
}
// гол зам ба голыг overlay-д
function drawRoads(c, C, s, col = "rgba(55,65,81,.85)", lw = 2) {
  c.strokeStyle = col; c.lineWidth = lw; c.lineCap = "round"; const n = C.n;
  for (const a of C.arts) { c.beginPath(); c.moveTo(C.c0[0] * s, C.c0[1] * s); c.lineTo((C.c0[0] + Math.cos(a) * n * 0.75) * s, (C.c0[1] + Math.sin(a) * n * 0.75) * s); c.stroke(); }
}
const M = {};

/* ======================= lumap — газар ашиглалтын зураглал ======================= */
M.lumap = (X, K, B, G) => {
  const LMN = ["Орон сууц", "Худалдаа", "Үйлдвэр", "Ногоон", "Бусад (ус, сул газар)"], LMC = ["#f2a541", "#e4572e", "#8e7dbe", "#4caf50", "#cfc6b4"], LMR = LMC.map(rgb);
  const TOLM = [1, 0, 0, 2, 3, 4, 4]; // LU → 5 анги
  const MTH = { pix: "Пиксел бүрээр", obj: "Объект (нэгж талбар)", maj: "Пиксел → олонхоор нэгтгэх" }, MK = Object.keys(MTH), SEA = { sum: "Зун (7-р сар)", win: "Өвөл (1-р сар)" };
  // материал: 0 дээвэр, 1 хучилт, 2 ургамал, 3 хөрс, 4 ус, 5 хатсан өвс; харьяалал LU-аар (хуримтлагдсан магадлал)
  const COMP = [[0.58, 0.94, 1, 1, 1], [0.3, 0.54, 0.84, 1, 1], [0.2, 0.26, 0.38, 1, 1], [0.52, 0.76, 0.8, 1, 1], [0, 0.08, 0.94, 1, 1], [0, 0, 0.12, 0.12, 1], [0, 0, 0, 0.45, 0.45]];
  const MCOL = [[176, 170, 160], [92, 96, 104], [70, 130, 60], [168, 140, 100], [40, 80, 140], [196, 176, 110]], SNOW = [236, 240, 246], SP = 16;
  const st = { seed: seed0(), fc: [], log: [] };
  const P = X.p, SM = K.small; let C = null, S = null, Ib = null, bk = [], Tr = null, F = null, sm = {}, sel = -1;
  const lbl = X.label("", [0, 0, 0], { cls: "hot" }); lbl.show(false);
  function feats() { // пикселийн шинж: [ndvi, ndbi, ойлт, өндөр] × SP нүд бүрт; өнгө
    const n = C.n, A = n * n, R = rx(hash(st.seed, 7201, P.px === "30" ? 3 : P.px === "10" ? 2 : 1, P.sea === "win" ? 1 : 0)), win = P.sea === "win";
    const f = new Float32Array(A * SP * 4), col = new Uint8Array(A * SP * 3), mix = P.px === "2" ? 1 : P.px === "10" ? 5 : 9, tmp = [0, 0, 0, 0, 0, 0, 0];
    const draw = (k) => { const lu = C.lu[k], cp = COMP[lu], u = R(); let m = 0; while (m < 4 && u >= cp[m]) m++; if (lu === VAC && m === 4) m = 5; else if (lu === VAC && m < 3) m = 3;
      let nd, nb, al, h = 0, c0 = MCOL[m];
      if (m === 0) { nd = 0.05; nb = 0.16; al = lu === IND ? 0.52 : lu === GER ? 0.32 : 0.24; h = C.fl[k] * 3.1 + R.g(); }
      else if (m === 1) { nd = 0.03; nb = 0.1; al = 0.15; }
      else if (m === 2) { const tree = R() < (lu === GRN ? 0.6 : 0.45); h = tree ? 7 + 4 * R() : 0; nd = win ? (tree && R() < 0.3 ? 0.32 : 0.13) : 0.62; nb = win ? -0.04 : -0.3; al = win ? 0.18 : 0.11;
        if (win) c0 = [120, 112, 90]; }
      else if (m === 3) { nd = win ? 0.08 : 0.1; nb = 0.07; al = 0.28; }
      else if (m === 4) { nd = win ? 0 : -0.35; nb = win ? -0.2 : -0.45; al = win ? 0.6 : 0.06; if (win) c0 = [210, 222, 232]; }
      else { nd = win ? 0.1 : 0.26; nb = win ? 0 : -0.06; al = win ? 0.3 : 0.24; }
      if (win && (m === 3 || m === 5 || (m === 2 && h === 0)) && R() < 0.5) { nd = 0.0; nb = -0.25; al = 0.75; c0 = SNOW; }
      tmp[0] = nd; tmp[1] = nb; tmp[2] = al; tmp[3] = h; tmp[4] = c0[0]; tmp[5] = c0[1]; tmp[6] = c0[2]; };
    for (let k = 0; k < A; k++) { const i = k % n, j = (k / n) | 0;
      for (let s = 0; s < SP; s++) { let a0 = 0, a1 = 0, a2 = 0, a3 = 0, r0 = 0, g0 = 0, b0 = 0;
        for (let q = 0; q < mix; q++) { let kk = k; if (q >= 6) { const d = R.int(0, 3), ii = clamp(i + [1, -1, 0, 0][d], 0, n - 1), jj = clamp(j + [0, 0, 1, -1][d], 0, n - 1); kk = jj * n + ii; }
          draw(kk); a0 += tmp[0]; a1 += tmp[1]; a2 += tmp[2]; a3 += tmp[3]; r0 += tmp[4]; g0 += tmp[5]; b0 += tmp[6]; }
        const o = (k * SP + s) * 4; f[o] = a0 / mix + 0.035 * R.g(); f[o + 1] = a1 / mix + 0.03 * R.g(); f[o + 2] = a2 / mix + 0.03 * R.g(); f[o + 3] = Math.max(0, a3 / mix + R.g());
        const c = (k * SP + s) * 3; col[c] = r0 / mix; col[c + 1] = g0 / mix; col[c + 2] = b0 / mix; } }
    F = { f, col };
  }
  const rule = (nd, nb, al, h) => (nd < -0.08 ? 4 : nd >= +P.tN ? 3 : h >= +P.tH ? 1 : al >= +P.tA ? 2 : h >= 2.5 || nb >= +P.tB ? 0 : 4);
  function classify() {
    const n = C.n, A = n * n, f = F.f, pp = new Uint8Array(A * SP), po = new Uint8Array(A), pm = new Uint8Array(A), tr = new Uint8Array(A), trp = new Uint8Array(A * SP), hs = new Float32Array(SP);
    for (let k = 0; k < A; k++) { tr[k] = TOLM[C.lu[k]]; let s0 = 0, s1 = 0, s2 = 0; const cnt = [0, 0, 0, 0, 0];
      for (let s = 0; s < SP; s++) { const o = (k * SP + s) * 4, c = rule(f[o], f[o + 1], f[o + 2], f[o + 3]); pp[k * SP + s] = c; trp[k * SP + s] = tr[k]; cnt[c]++; s0 += f[o]; s1 += f[o + 1]; s2 += f[o + 2];
        hs[s] = f[o + 3]; }
      hs.sort(); const hTop = (hs[SP - 1] + hs[SP - 2] + hs[SP - 3] + hs[SP - 4]) / 4; po[k] = rule(s0 / SP, s1 / SP, s2 / SP, hTop);
      let b = 0; for (let c = 1; c < 5; c++) if (cnt[c] > cnt[b]) b = c; pm[k] = b; }
    const acc = P.meth === "pix" ? accuracy(trp, pp, 5) : accuracy(tr, P.meth === "obj" ? po : pm, 5), pred = P.meth === "obj" ? po : pm;
    const ar = [0, 0, 0, 0, 0], at = [0, 0, 0, 0, 0]; if (P.meth === "pix") for (let q = 0; q < A * SP; q++) ar[pp[q]]++; else for (let k = 0; k < A; k++) ar[pred[k]]++;
    for (let k = 0; k < A; k++) at[tr[k]]++; const nt = P.meth === "pix" ? A * SP : A;
    sm = { acc, pp, pred, tr, share: ar.map((v) => v / nt), shareT: at.map((v) => v / A) };
  }
  const colOf = (k) => { const v = P.view; if (v === "img") return C.lu[k] === IND ? "#d5dbe1" : C.lu[k] === GER ? "#c9a27a" : "#b9b4aa";
    if (v === "ref") return LMC[sm.tr[k]]; if (v === "cls") return LMC[sm.pred[k]]; return sm.pred[k] === sm.tr[k] ? "#22c55e" : "#ef4444"; };
  function paint() {
    const n = C.n, c = S.oc, W = S.ov.width, v = P.view, sub = Math.sqrt(SP);
    if (v === "img" || (v === "cls" && P.meth === "pix")) { const m = n * sub, im = cellImg(m, m, (q) => { const i = q % m, j = (q / m) | 0, k = ((j / sub) | 0) * n + ((i / sub) | 0), s = (j % sub) * sub + (i % sub);
        if (v === "img") { const o = (k * SP + s) * 3; return [F.col[o], F.col[o + 1], F.col[o + 2]]; } return LMR[sm.pp[k * SP + s]]; }, "lm"); blit(c, im, 0, 0, W, W); }
    else { const im = cellImg(n, n, (k) => (v === "ref" ? LMR[sm.tr[k]] : v === "cls" ? LMR[sm.pred[k]] : sm.pred[k] === sm.tr[k] ? [190, 230, 200] : [239, 68, 68])); blit(c, im, 0, 0, W, W); }
    if (v === "img") drawRoads(c, C, W / n, "rgba(70,70,76,.9)", 2.5);
    c.strokeStyle = "rgba(15,23,42,.25)"; c.lineWidth = 1; for (let q = 0; q <= n; q += 4) { c.beginPath(); c.moveTo(q * W / n, 0); c.lineTo(q * W / n, W); c.moveTo(0, q * W / n); c.lineTo(W, q * W / n); c.stroke(); }
    if (sel >= 0) { const i = sel % n, j = (sel / n) | 0; c.strokeStyle = "#facc15"; c.lineWidth = 3; c.strokeRect(i * W / n, j * W / n, W / n, W / n); }
    S.T.overlay(S.ov); paintCity(Ib, bk, colOf); board();
  }
  function board() {
    const c = S.B.ctx, W = S.B.cw, H = S.B.ch, a = sm.acc; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    head(c, W, "Алдааны матриц (газрын бүртгэл × ангилал)", MTH[P.meth]);
    const mx = 70, my = 120, cs = 64; tx(c, "Бүртгэл ↓ / Ангилал →", mx, 84, { s: 19, w: 700, c: "#475569" });
    const M0 = a.cm.map((r) => { const s = r.reduce((x, y) => x + y, 0) || 1; return r.map((v) => v / s); });
    KIT.heat(c, mx + 36, my, cs * 5, cs * 5, M0, { min: 0, max: 1, ramp: "cool", txt: (v) => nf(v * 100, 0) });
    LMN.forEach((t, q) => { c.fillStyle = LMC[q]; c.fillRect(mx, my + q * cs + 8, 26, cs - 16); c.fillRect(mx + 36 + q * cs + 8, my + cs * 5 + 8, cs - 16, 22); });
    tx(c, "мөр бүр 100 %", mx + 36, my + cs * 5 + 52, { s: 17, w: 600, c: "#64748b" });
    const x2 = 470, L0 = [[`Нийт нарийвчлал (OA): ${pc(a.oa)} %`, "#0f172a", 800], [`Каппа (κ): ${nf(a.kappa, 3)}`, "#0f172a", 800], null,
      ["Анги: хэрэглэгчийн / үйлдвэрлэгчийн нарийвч., %", "#475569", 700]];
    LMN.forEach((t, q) => L0.push([`${t.split(" (")[0]}: ${pc(a.ua[q], 0)} / ${pc(a.pa[q], 0)}`, LMC[q] === "#cfc6b4" ? "#78716c" : LMC[q], 700]));
    L0.push(null, [`Пиксел ${P.px} м · ${SEA[P.sea]}`, "#334155"], [`Босго: NDVI ≥ ${nf(+P.tN, 2)}, H ≥ ${P.tH} м, ойлт ≥ ${nf(+P.tA, 2)}, NDBI ≥ ${nf(+P.tB, 2)}`, "#334155"],
      [`Хээрийн шалгалт: ${st.fc.length} нэгж талбар, ${sm.fcBad ?? 0} зөрүүтэй`, "#334155"]);
    lines(c, L0, x2, 96, W - x2 - 20, 36, 22);
    c.fillStyle = "#e2e8f0"; c.fillRect(20, H - 150, W - 40, 1);
    swatch(c, LMN.map((t, q) => [t, LMC[q]]), 30, H - 118, W - 60, 20, 3);
    tx(c, "Шийдвэрийн мод: NDVI < −0.08 → ус · NDVI ≥ босго → ногоон · H ≥ босго → худалдаа · ойлт ≥ босго → үйлдвэр · H ≥ 2.5 м эсвэл NDBI ≥ босго → орон сууц", 30, H - 30,
      { s: 16, w: 600, c: "#64748b", max: W - 60 });
    S.B.dirty();
  }
  function chart() { X.bars(LMN.flatMap((t, q) => [[t.split(" (")[0] + " — бүртгэл", +(sm.shareT[q] * 100).toFixed(1), mixc(LMC[q], "#ffffff", 0.45)], [t.split(" (")[0] + " — ангилал", +(sm.share[q] * 100).toFixed(1),
    LMC[q]]])); }
  function fcount() { let b = 0; for (const k of st.fc) if (sm.pred[k] !== sm.tr[k]) b++; sm.fcBad = b; }
  function run(full) { if (full) feats(); classify(); fcount(); paint(); chart(); probe(); }
  function build() {
    C = genCity(st.seed, { t: 1, poly: 1 }); const g = cityGround(C, st.seed);
    if (!S) { S = stage(X, K, G, g, { pick: onPick, tag: "Хотын зураг — дарж нэгж талбарыг хээрээр шалгана", title: "Ангиллын нарийвчлал" }); Ib = mkBld(K, S.T, NC * NC + 1200);
      X.tag(Ib.mesh, "Барилга — дарж нэгж талбарыг шалгана", onPick); Tr = G.trees(G.low ? 300 : 700, { kind: "broad", parent: S.T.g }); }
    else S.T.set(g, { rebase: true });
    bk = putCity(S, Ib, C, () => "#b9b4aa"); putTrees(S, Tr, C, G.low ? 2 : 1); sel = -1; run(true);
  }
  function onPick() { const c = S.cellAt(C.n); if (!c) return; sel = c[1] * C.n + c[0]; if (!st.fc.includes(sel)) { st.fc.push(sel); if (st.fc.length > 60) st.fc.shift(); } fcount(); paint(); probe(); X.step(3); }
  function probe() {
    if (sel < 0 || !C) { lbl.show(false); return; } const n = C.n, i = sel % n, j = (sel / n) | 0;
    let s0 = 0, s1 = 0; for (let s = 0; s < SP; s++) { s0 += F.f[(sel * SP + s) * 4]; s1 += F.f[(sel * SP + s) * 4 + 1]; }
    lbl.pos = S.wp(S.at(i, j, n), 0.35); lbl.set(`Бүртгэл: ${LMN[sm.tr[sel]].split(" (")[0]} · Ангилал: ${LMN[sm.pred[sel]].split(" (")[0]} ${ok(sm.tr[sel] === sm.pred[sel])} · NDVI ${nf(s0 / SP, 2)}`); lbl.show(true);
  }
  function score() {
    const L0 = st.log, ms = new Set(L0.map((r) => r[0])), ss = new Set(L0.map((r) => r[2])), px = new Set(L0.map((r) => r[1])), best = L0.reduce((b, r) => (r[6] > (b?.[6] ?? -1) ? r : b), null);
    const bm = {}; for (const r of L0) bm[r[0]] = Math.max(bm[r[0]] ?? 0, r[6]);
    const bs = {}; for (const r of L0) bs[r[2]] = Math.max(bs[r[2]] ?? 0, r[6]);
    const c1 = L0.length >= 3, c2 = ms.size >= 3, c3 = (best?.[6] ?? 0) >= 80, c4 = (best?.[7] ?? 0) >= 0.7, c5 = ss.size >= 2, c6 = st.fc.length >= 5, c7 = px.size >= 2;
    const sc = (c1 ? 10 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0) + (c7 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 3-аас олон тохиргоо бүртгэсэн: ${L0.length} (10)<br>${ok(c2)} 3 аргыг харьцуулсан (20)` +
      (ms.size ? ` — ${MK.filter((m) => bm[m] != null).map((m) => `${MTH[m]}: ${nf(bm[m], 1)} %`).join("; ")}` : "") +
      `<br>${ok(c3)} Хамгийн сайн нийт нарийвчлал ≥ 80 %: ${nf(best?.[6], 1)} % (20)<br>${ok(c4)} Каппа ≥ 0.70: ${nf(best?.[7], 2)} (15; лавлах: κ > 0.8 — маш сайн, 0.6–0.8 — сайн)` +
      `<br>${ok(c5)} Зун ба өвлийн зургийг харьцуулсан (15)${ss.size >= 2 ? ` — зун ${nf(bs.sum, 1)} %, өвөл ${nf(bs.win, 1)} %: навчгүй ургамал, цас ногоон байгууламж, үйлдвэрийг андуулна` : ""}` +
      `<br>${ok(c6)} Хээрийн шалгалт ≥ 5 нэгж талбар: ${st.fc.length} (10)<br>${ok(c7)} 2 ба түүнээс олон пикселийн хэмжээ (10)` +
      `<br>Сургамж: 2 м-ийн пиксел газрын <i>бүрхэвч</i>-ийг (дээвэр, мод, хучилт) ялгадаг тул газар <i>ашиглалт</i>-ын нарийвчлал бага — нэгж талбараар нэгтгэх (объект) нь газрын бүртгэлтэй илүү тулгарна.`);
    X.step(5);
  }
  return {
    title: "Хотын газар ашиглалтын зураглал: зургийн ангилал ба газрын бүртгэл",
    goal: "Хотын агаарын/хиймэл дагуулын зургийн <b>NDVI, NDBI, ойлт, лидарын өндөр</b>-өөс шийдвэрийн модоор нэгж талбар бүрийн газар ашиглалтыг (орон сууц, худалдаа, үйлдвэр, ногоон) " +
      "ангилж, <b>газрын бүртгэл</b>-тэй тулган алдааны матриц, нийт нарийвчлал, каппа гаргах; пикселийн хэмжээ, улирал, ангиллын нэгж (пиксел ба объект) нарийвчлалд хэрхэн нөлөөлөхийг хэмжих.",
    kit: ["Зохиомол хот 7.2 × 7.2 км, 2 304 нэгж талбар (2.25 га)", "Олон сувгийн зураг: NDVI, NDBI, ойлт; лидарын өндөр (nDSM)", "Пикселийн хэмжээ 2 / 10 / 30 м", "Газрын бүртгэл (кадастр)",
      "Алдааны матриц, OA, каппа", "3D хотын загвар"],
    theory: "<b>Газрын бүрхэвч ба ашиглалт:</b> зураг дээр <i>бүрхэвч</i> (дээвэр, хучилт, ургамал, хөрс, ус) харагдана; <i>ашиглалт</i> (орон сууц, худалдаа) нь хүний үйл ажиллагаа — нэг нэгж талбарт олон бүрхэвч" +
      " холилдоно.<br>" +
      "<b>Индекс:</b> NDVI = (NIR − Red)/(NIR + Red) — ногоон ургамал 0.5–0.8; NDBI = (SWIR − NIR)/(SWIR + NIR) — барилгажсан газар эерэг; нүцгэн хөрс ч эерэг гарч андуурагдана.<br>" +
      "<b>Холимог пиксел:</b> пиксел том бол нэг пикселд хэд хэдэн материал холилдож, захын нэгж талбарын утга хөршөөсөө «урсана».<br>" +
      "<b>Объект суурьтай ангилал:</b> нэгж талбарын дундаж шинжээр (өндөр — дээд 25 %) ангилна. <b>Олонхын нэгтгэл:</b> пикселийн ангиллаас нэгж талбарт хамгийн их гарсныг сонгоно.<br>" +
      "<b>Нарийвчлал:</b> OA = Σ зөв / N; хэрэглэгчийн (UA) = зөв / тухайн ангилалд оруулсан; үйлдвэрлэгчийн (PA) = зөв / бүртгэлд байгаа; κ = (OA − p<sub>e</sub>)/(1 − p<sub>e</sub>).<br>" +
      "Зургийн утга, хот бүгд зохиомол — <b>сургалтын утга</b>.",
    safety: "Хээрийн шалгалтад: замын хөдөлгөөн ихтэй гудамжинд зөвхөн явган хүний замаар явж, хувийн эзэмшлийн хашаа, барилгад зөвшөөрөлгүй бүү ор; хүмүүсийн зургийг тэдний " +
      "зөвшөөрөлгүй бүү ав. Газрын бүртгэлийн мэдээлэл хувь хүний эзэмшилтэй холбоотой тул зөвхөн зориулалтаар нь ашиглана.",
    steps: ["«Агаарын зураг»-ийг харж, дээвэр, мод, хучилт, хөрс, усыг таниад «Газрын бүртгэл»-тэй харьцуулна.", "NDVI, өндөр, ойлтын босгыг тааруулж нийт нарийвчлалыг дээшлүүлнэ.",
      "Аргыг пиксел → объект → олонхын нэгтгэл болгон сольж, тус бүрийг «Хэмжилт бүртгэх».", "Гадарга дээр дарж (эсвэл «Хээрийн шалгалт») нэгж талбарыг газар дээр нь шалгана.",
      "Пикселийн хэмжээ 2/10/30 м, өвлийн зургаар давтаж бүртгэнэ.", "«Дүгнэлт» — оноо ба сургамж."],
    params: [
      { k: "view", n: "Зураглал", opts: [["img", "Агаарын зураг"], ["cls", "Ангилсан зураг"], ["ref", "Газрын бүртгэл"], ["err", "Алдаа (зөв/буруу)"]], v: "img" },
      { k: "meth", n: "Ангиллын нэгж", opts: MK.map((k) => [k, MTH[k]]), v: "pix" },
      { k: "px", n: "Пикселийн хэмжээ", opts: [["2", "2 м (нарийн)"], ["10", "10 м"], ["30", "30 м (бүдүүн)"]], v: "2" },
      { k: "sea", n: "Зургийн улирал", opts: Object.entries(SEA), v: "sum" },
      { k: "tN", n: "Ногоон: NDVI ≥", min: 0.1, max: 0.7, step: 0.05, v: 0.45 },
      { k: "tH", n: "Худалдаа: өндөр ≥", u: "м", min: 6, max: 60, step: 2, v: 30 },
      { k: "tA", n: "Үйлдвэр: ойлт ≥", min: 0.2, max: 0.7, step: 0.02, v: 0.46 },
      { k: "tB", n: "Орон сууц: NDBI ≥", min: -0.1, max: 0.15, step: 0.01, v: 0.08 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "fc", n: "Хээрийн шалгалт (5 талбар)", icon: "search" }, { k: "new", n: "Шинэ хот", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Анги", y: "Талбай, %", type: "line", series: [] },
    cols: ["Арга", "Пиксел, м", "Улирал", "NDVI ≥", "H ≥, м", "Ойлт ≥", "OA, %", "Каппа"],
    view: sview(K),
    reset() { st.seed = seed0(); st.fc = []; st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "px" || k === "sea") { run(true); X.step(4); }
      else if (k === "view") { paint(); X.step(0); }
      else { run(false); X.step(k === "meth" ? 2 : 1); }
    },
    onAction(k) {
      if (k === "rec") { const a = sm.acc; X.row([MTH[P.meth], P.px, SEA[P.sea], nf(+P.tN, 2), P.tH, nf(+P.tA, 2), nf(a.oa * 100, 1), nf(a.kappa, 3)]);
        st.log.push([P.meth, P.px, P.sea, +P.tN, +P.tH, +P.tA, +(a.oa * 100).toFixed(2), +a.kappa.toFixed(4)]); if (st.log.length > 40) st.log.shift();
        X.note(`Бүртгэв: ${MTH[P.meth]} — OA ${nf(a.oa * 100, 1)} %, κ ${nf(a.kappa, 2)}`); X.step(2); }
      else if (k === "fc") { const R = rx(hash(st.seed, 7301, st.fc.length)); let add = 0;
        for (let q = 0; q < 40 && add < 5; q++) { const kk = R.int(0, C.n * C.n - 1); if (!st.fc.includes(kk)) { st.fc.push(kk); add++; sel = kk; } }
        if (st.fc.length > 60) st.fc.splice(0, st.fc.length - 60); fcount(); paint(); probe(); X.note(`Хээрийн шалгалт: ${st.fc.length} талбар, ${sm.fcBad} нь ангиллаас зөрсөн`); X.step(3); }
      else if (k === "new") { st.seed = seed0(); st.fc = []; build(); X.note("Шинэ зохиомол хот үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => { const a = sm.acc || {}; return [["Нийт нарийвчлал (OA)", pc(a.oa), "%"], ["Каппа", nf(a.kappa, 3)], ["Орон сууц: UA / PA", `${pc(a.ua?.[0], 0)} / ${pc(a.pa?.[0], 0)}`, "%"],
      ["Ногоон: UA / PA", `${pc(a.ua?.[3], 0)} / ${pc(a.pa?.[3], 0)}`, "%"], ["Ногоон талбай: ангилал / бүртгэл", `${pc(sm.share?.[3])} / ${pc(sm.shareT?.[3])}`, "%"],
      ["Хээрийн шалгалт", `${st.fc.length} (${sm.fcBad ?? 0} зөрүү)`]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, fc: st.fc, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [oneOf(r[0], MK, "pix"), oneOf(r[1], ["2", "10", "30"], "2"), oneOf(r[2], ["sum", "win"], "sum"),
        num(r[3], 0, 1, 0.45), num(r[4], 0, 100, 30), num(r[5], 0, 1, 0.46), num(r[6], 0, 100, 0), num(r[7], -1, 1, 0)]);
      st.fc = arr(s.fc, 60).filter((v) => Number.isInteger(v) && v >= 0 && v < NC * NC);
      if (sd !== st.seed) { st.seed = sd; build(); } else { fcount(); paint(); }
    },
    dispose() { CITY.clear(); },
  };
};

/* ======================= luse — газар ашиглалтын бүтцийн загвар ======================= */
M.luse = (X, K, B, G) => {
  const MOD = { burg: "Бёрджессийн цагираг", hoyt: "Хойтын сектор", mult: "Олон цөмт (Харрис–Уллман)", bid: "Газрын үнийн өрсөлдөөн (Алонсо)" }, MKs = Object.keys(MOD);
  const MCOL = { burg: "#2563eb", hoyt: "#f97316", mult: "#16a34a", bid: "#db2777" };
  const UC = [COM, IND, RES, GER, VAC], UN = ["Худалдаа (ТБД)", "Үйлдвэр, шилжилтийн бүс", "Орон сууц", "Гэр хороолол", "Хөдөө аж ахуй, сул газар"], UCOL = UC.map((u) => LU[u][1]), URGB = UCOL.map(rgb);
  const UI = new Int8Array(7).fill(-1); UC.forEach((u, q) => (UI[u] = q));
  const BA = [1427, 1022, 626, 266, 30], BB = [1600, 700, 260, 80, 0], RB = [0.45, 0.9, 2.0, 2.95]; // мянга ₮/м², налуу — км тутамд; хил, км (сургалтын утга)
  const st = { seed: seed0(), tr: [], log: [] };
  const P = X.p; let C = null, S = null, dk = null, de = null, ang = null, ac = null, pr = null, md = null, sm = {}, cM = null, sM = [], tl = null, TP = [], ind = [0, 0];
  const lbl = X.label("ТБД — хотын төв", [0, 0, 0], { cls: "hot" });
  function prep() {
    C = genCity(st.seed, { t: 1, poly: 1 }); const n = C.n, A = n * n, R = rx(hash(st.seed, 7401)), dr = edt(C.road, n, n, CM);
    dk = new Float32Array(A); de = new Float32Array(A); ang = new Float32Array(A); ac = new Int8Array(A); pr = new Float32Array(A); md = new Int8Array(A);
    let ix = 0, iy = 0, ni = 0;
    for (let k = 0; k < A; k++) { const i = k % n, j = (k / n) | 0, dx = i + 0.5 - C.c0[0], dy = j + 0.5 - C.c0[1]; dk[k] = C.d0[k] / 1000; ang[k] = Math.atan2(dy, dx);
      const r0 = dr.a[k]; de[k] = dk[k] * (1 - 0.35 * Math.exp(-(r0 === r0 ? r0 : 1e4) / 250)); ac[k] = UI[C.lu[k]]; if (C.lu[k] === IND) { ix += i + 0.5; iy += j + 0.5; ni++; } }
    ind = ni ? [ix / ni, iy / ni] : [C.c0[0] + 8, C.c0[1]];
    for (let k = 0; k < A; k++) { const q = ac[k], d = de[k]; let b = 0; for (let u = 0; u < 5; u++) b = Math.max(b, BA[u] - BB[u] * d);
      let v = q >= 0 ? Math.max(15, BA[q] - BB[q] * d) : b * 0.7; const i = k % n, j = (k / n) | 0;
      for (let jj = Math.max(0, j - 1); jj <= Math.min(n - 1, j + 1); jj++) for (let ii = Math.max(0, i - 1); ii <= Math.min(n - 1, i + 1); ii++) if (C.lu[jj * n + ii] === GRN) { v *= 1.03; }
      pr[k] = v * Math.exp(0.13 * R.g()); }
  }
  const clsAt = (k) => {
    const z = +P.zw, d = dk[k], m = P.model;
    if (m === "burg") return d < RB[0] * z ? 0 : d < RB[1] * z ? 1 : d < RB[2] * z ? 2 : d < RB[3] * z ? 3 : 4;
    if (m === "hoyt") { const a = angD(ang[k], (+P.ang - 90) * D2R); return d < RB[0] * z ? 0 : d > RB[3] * z ? 4 : a < 0.42 ? 1 : a < 0.95 || d > RB[2] * z ? 3 : 2; }
    if (m === "mult") { const i = k % C.n, j = (k / C.n) | 0, ds = C.dsub[k] / 1000, di = Math.hypot(i + 0.5 - ind[0], j + 0.5 - ind[1]) * CM / 1000;
      return d < RB[0] * z || ds < 0.32 * z ? 0 : di < 0.95 * z ? 1 : Math.min(d, ds + 0.6) < RB[2] * z ? 2 : d < RB[3] * z ? 3 : 4; }
    const tc = +P.tc; let b = 0, bv = -1e9; for (let u = 0; u < 5; u++) { const v = BA[u] - tc * BB[u] * de[k]; if (v > bv) { bv = v; b = u; } } return b;
  };
  function evalModel() {
    const A = C.n * C.n, t = [], p = []; let m = 0;
    for (let k = 0; k < A; k++) { md[k] = clsAt(k); if (ac[k] >= 0) { t.push(ac[k]); p.push(md[k]); if (ac[k] === md[k]) m++; } }
    const a = accuracy(t, p, 5); sm = { agree: t.length ? m / t.length : NaN, kappa: a.kappa, pa: a.pa, n: t.length, fit: sm.fit };
    sm.bounds = P.model === "bid" ? [0, 1, 2, 3].map((u) => (BA[u] - BA[u + 1]) / (+P.tc * (BB[u] - BB[u + 1]))) : RB.map((r) => r * +P.zw);
  }
  function transect() {
    const n = C.n, a = (+P.tr - 90) * D2R, seen = new Set(), pts = [], line = [];
    for (let r = 0.5; r < n * 0.72; r += 0.5) { const x = C.c0[0] + Math.cos(a) * r, y = C.c0[1] + Math.sin(a) * r, i = Math.floor(x), j = Math.floor(y); if (i < 0 || j < 0 || i >= n || j >= n) break;
      line.push([x, y]); const k = j * n + i; if (seen.has(k) || ac[k] < 0) continue; seen.add(k); pts.push([dk[k], pr[k]]); }
    const f = BIZ.ols(pts.map((q) => q[0]), pts.map((q) => Math.log(q[1])));
    TP = pts; sm.fit = f.ok ? { P0: Math.exp(f.b[0]), g: -f.b[1], r2: f.r2 } : { P0: NaN, g: NaN, r2: NaN };
    if (line.length >= 2) { if (tl) tl.set(line); else tl = S.T.line(line, "#facc15", { max: 120, r: 0.022, glow: true, lift: 0.05 }); }
  }
  function priceGrid() {
    const n = C.n, g = grid(n + 1, n + 1, 0, CM);
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { let s = 0, c = 0; for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) if (a >= 0 && b >= 0 && a < n && b < n) { s += pr[b * n + a];
      c++; }
      g.a[j * (n + 1) + i] = s / c; }
    return g;
  }
  function paint() {
    const n = C.n, c = S.oc, W = S.ov.width, v = P.view, L0 = lut0;
    const im = cellImg(n, n, (k) => { if (v === "act") return LUR[C.lu[k]]; if (v === "price") { const q = Math.round(clamp(pr[k] / 1500, 0, 1) * 255) * 3; return [L0[q], L0[q + 1], L0[q + 2]]; }
      if (ac[k] < 0) return LUR[C.lu[k]]; if (v === "diff") return ac[k] === md[k] ? [190, 228, 196] : [232, 72, 72]; return URGB[md[k]]; }, "lu");
    blit(c, im, 0, 0, W, W); drawRoads(c, C, W / n, "rgba(30,41,59,.55)", 2);
    if (v === "model" || v === "diff") { c.strokeStyle = "rgba(15,23,42,.8)"; c.setLineDash([6, 5]); c.lineWidth = 2;
      for (const b of sm.bounds) { const r = b * 1000 / CM * W / n; if (P.model !== "hoyt" && P.model !== "mult") { c.beginPath(); c.arc(C.c0[0] * W / n, C.c0[1] * W / n, r, 0, TAU); c.stroke(); } } c.setLineDash([]); }
    S.T.overlay(S.ov); board(); chart();
  }
  const lut0 = GK.lut("heat");
  function board() {
    const c = S.B.ctx, W = S.B.cw, H = S.B.ch, tc = +P.tc; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    head(c, W, "Газрын үнийн муруй (bid-rent)", `Огтлол ${P.tr}° · ${TP.length} талбар`);
    const ser = [{ pts: TP, c: "#0f172a", dots: 5, line: false, n: "Хэмжсэн үнэ" }];
    UN.forEach((t, u) => { if (u < 4) ser.push({ pts: [[0, BA[u]], [Math.max(0.01, Math.min(4.5, BA[u] / (tc * BB[u] || 1))), Math.max(0, BA[u] - tc * BB[u] * Math.min(4.5, BA[u] / (tc * BB[u] || 1)))]], c: UCOL[u],
      w: 3, n: t.split(" (")[0] }); });
    ser.push({ pts: [[0, BA[4]], [4.5, BA[4]]], c: "#a8a29e", w: 3, n: "Хөдөө аж ахуй" });
    if (sm.fit && Number.isFinite(sm.fit.P0)) ser.push({ pts: Array.from({ length: 31 }, (_, q) => [q * 0.15, sm.fit.P0 * Math.exp(-sm.fit.g * q * 0.15)]), c: "#7c3aed", w: 3, dash: [8, 6], n: "Экспоненциал" });
    ser.forEach((q) => delete q.n); KIT.plot(c, 20, 66, W - 40, 430, ser, { xr: [0, 4.5], yr: [0, 1600], xl: "Төвөөс зай, км", yl: "Үнэ, мянга ₮/м²", s: 19 });
    tx(c, "● хэмжсэн үнэ · — bid-rent шугам · - - экспоненциал", W - 30, 84, { s: 17, w: 700, c: "#475569", a: "right" });
    const f = sm.fit || {}, L0 = [[`${MOD[P.model]}: тохирол ${pc(sm.agree)} %, κ ${nf(sm.kappa, 2)}`, MCOL[P.model], 800],
      [`Үнийн градиент: P(d) = ${nf(f.P0, 0)}·e^(−${nf(f.g, 2)}·d), R² = ${nf(f.r2, 2)}`, "#0f172a", 700],
      [`Бүсийн хил (км): ${sm.bounds.map((b) => nf(b, 2)).join(" · ")}${P.model === "bid" ? ` — тээврийн зардал ×${nf(tc, 1)}` : ""}`, "#334155"]];
    lines(c, L0, 24, 530, W - 48, 34, 21);
    swatch(c, UN.map((t, u) => [t, UCOL[u]]), 24, 650, W - 48, 18, 3);
    S.B.dirty();
  }
  function chart() {
    const best = {}; for (const r of st.log) best[r[0]] = Math.max(best[r[0]] ?? 0, r[1]);
    X.bars(MKs.map((m) => [MOD[m].split(" (")[0] + (m === P.model ? " (одоо)" : ""), +(m === P.model ? Math.max(best[m] ?? 0, sm.agree * 100) : best[m] ?? 0).toFixed(1), MCOL[m]]));
  }
  function build() {
    prep(); const g = priceGrid();
    if (!S) { S = stage(X, K, G, g, { hx: 1.55, pick: onPick, tag: "Газрын үнийн гадарга — дарж огтлолын чиглэл сонгоно", title: "Газрын үнийн муруй" });
      cM = S.T.mark(C.c0[0], C.c0[1], "#dc2626", 1.3); sM = [S.T.mark(0, 0, "#f97316", 0.9), S.T.mark(0, 0, "#f97316", 0.9)]; }
    else { S.T.set(g, { rebase: true }); }
    S.T.place(cM, C.c0[0], C.c0[1]); C.subs.forEach((s, q) => S.T.place(sM[q], clamp(s[0], 0, C.n), clamp(s[1], 0, C.n)));
    lbl.pos = S.wp(S.at(C.c0[0] - 0.5, C.c0[1] - 0.5, C.n), 0.45); evalModel(); transect(); paint();
  }
  function onPick() { const c = S.cellAt(C.n); if (!c) return; const az = (Math.atan2(c[1] + 0.5 - C.c0[1], c[0] + 0.5 - C.c0[0]) * R2D + 90 + 360) % 360;
    X.setParam("tr", Math.round(az / 15) * 15 % 360); transect(); board(); X.step(2); }
  function score() {
    const L0 = st.log, ms = new Set(L0.map((r) => r[0])), best = L0.reduce((b, r) => (r[1] > (b?.[1] ?? -1) ? r : b), null), dirs = new Set(st.tr.map((r) => r[0]));
    const fitB = st.tr.reduce((b, r) => Math.max(b, r[3]), 0), tcs = new Set(L0.filter((r) => r[0] === "bid").map((r) => r[4])), trueAz = ((C.aI * R2D + 90) % 360 + 360) % 360;
    const hoytOk = L0.some((r) => r[0] === "hoyt" && Math.min(Math.abs(r[3] - trueAz), 360 - Math.abs(r[3] - trueAz)) <= 30);
    const c1 = ms.size >= 4, c2 = (best?.[1] ?? 0) >= 60, c3 = dirs.size >= 3, c4 = fitB >= 0.6, c5 = tcs.size >= 2, c6 = hoytOk;
    const sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0), bm = {}; for (const r of L0) bm[r[0]] = Math.max(bm[r[0]] ?? 0, r[1]);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 4 загварыг бүгдийг тулгаж бүртгэсэн (25)` +
      (ms.size ? ` — ${MKs.filter((m) => bm[m] != null).map((m) => `${MOD[m].split(" (")[0]}: ${nf(bm[m], 1)} %`).join("; ")}` : "") +
      `<br>${ok(c2)} Хамгийн сайн загвар ≥ 60 % тохирсон: ${best ? MOD[best[0]] + " " + nf(best[1], 1) + " %" : "—"} (15)<br>${ok(c3)} 3 ба түүнээс олон чиглэлд газрын үнийн огтлол хэмжсэн: ${dirs.size} (20)` +
      `<br>${ok(c4)} Экспоненциал градиентийн R² ≥ 0.6: ${nf(fitB, 2)} (15)<br>${ok(c5)} Алонсогийн загварт тээврийн зардлыг өөрчилж харьцуулсан: ${tcs.size} утга (15; зардал өсөхөд хот шахагдана)` +
      `<br>${ok(c6)} Хойтын секторын чиглэлийг үйлдвэрийн бүстэй ±30°-аар тааруулсан (10; бодит чиглэл ≈ ${nf(Math.round(trueAz / 10) * 10, 0)}°)` +
      `<br>Сургамж: бодит хот цагираг (төв → захын гэр хороолол), сектор (гол, замын дагуух үйлдвэр), олон цөм (дэд төв) гурвын холимог — нэг загвар бүрэн тайлбарлахгүй.`);
    X.step(5);
  }
  return {
    title: "Хотын газар ашиглалтын бүтэц: цагираг, сектор, олон цөм ба газрын үнэ",
    goal: "Бёрджессийн <b>цагираг</b>, Хойтын <b>сектор</b>, Харрис–Уллманы <b>олон цөмт</b> ба Алонсогийн <b>газрын үнийн өрсөлдөөний (bid-rent)</b> загварыг зохиомол хотын газар " +
      "ашиглалттай тулгаж аль нь илүү тохирохыг (тохирлын хувь, каппа) тодорхойлох; төвөөс гарах огтлолоор газрын үнэ хэмжиж, үнийн градиент ба бүсийн хилийг тооцох.",
    kit: ["Зохиомол хот 7.2 × 7.2 км (2 304 нэгж талбар)", "4 загварын бүсчлэл", "Газрын үнийн гадарга (3D)", "Огтлолын хэмжилт, экспоненциал регресс", "Bid-rent шугамууд"],
    theory: "<b>Бёрджесс (1925):</b> төвийн бизнесийн дүүрэг (ТБД) → шилжилтийн бүс (үйлдвэр, агуулах) → ажилчдын → дундаж → захын орон сууц — төвлөрсөн цагиргууд.<br>" +
      "<b>Хойт (1939):</b> ашиглалт тээврийн тэнхлэг (төмөр зам, гол)-ийн дагуу <i>сектор</i>-оор тэлнэ; үйлдвэрийн секторын хажууд бага орлоготой, эсрэг талд нь баян сектор.<br>" +
      "<b>Харрис–Уллман (1945):</b> хот хэд хэдэн цөмтэй (дэд төв, үйлдвэрийн бүс, их сургууль) — ашиглалт цөм бүрийн эргэн тойронд.<br>" +
      "<b>Алонсо (1964), bid-rent:</b> хэрэглэгч бүр R<sub>i</sub>(d) = a<sub>i</sub> − t·b<sub>i</sub>·d үнэ санал болгоно; газрыг хамгийн их санал болгогч эзэмшинэ → хил: d* = (a<sub>i</sub> −" +
        " a<sub>j</sub>)/(t(b<sub>i</sub> − b<sub>j</sub>)). " +
      "Энд зай нь гол замаас хамаарсан <i>үр ашигтай зай</i> (зам дагуу 35 % хүртэл богино) тул бүсүүд одон хэлбэртэй.<br>" +
      "<b>Үнийн градиент:</b> P(d) = P<sub>0</sub>·e<sup>−gd</sup>, ln P-г d-ээр регресслэнэ. Үнэ, коэффициент — <b>сургалтын утга</b>.",
    safety: "Компьютерийн ажил. Газрын үнийн бодит мэдээлэл (зарын, бүртгэлийн) хувь хүний мэдээлэлтэй холбоотой — нэгтгэсэн хэлбэрээр л ашиглана. Хээрээр огтлол хийхдээ " +
      "явган хүний замаар явж, хувийн эзэмшилд бүү ор.",
    steps: ["«Бодит хот»-ын зураглалыг харж төв, үйлдвэрийн бүс, гэр хорооллын байршлыг тэмдэглэнэ.", "Загвар бүрийг сонгож масштаб/чиглэлийг тааруулаад «Загвар бүртгэх».",
      "Гадарга дээр дарж (эсвэл чиглэлийн гулсуураар) огтлол сонгоод «Огтлолоор үнэ хэмжих» — 3 чиглэлд.", "Алонсогийн загварт тээврийн зардлыг өөрчилж бүсийн хил хэрхэн шилжихийг харна.",
      "Тохирлын зураглалаар загварын алдааны байршлыг тайлбарлана.", "«Дүгнэлт»."],
    params: [
      { k: "model", n: "Загвар", opts: MKs.map((k) => [k, MOD[k]]), v: "burg" },
      { k: "view", n: "Зураглал", opts: [["model", "Загварын бүс"], ["act", "Бодит (зохиомол) хот"], ["diff", "Тохирол (зөв / зөрүү)"], ["price", "Газрын үнэ"]], v: "model" },
      { k: "zw", n: "Бүсийн масштаб", u: "×", min: 0.6, max: 1.4, step: 0.05, v: 1 },
      { k: "ang", n: "Секторын чиглэл (Хойт)", u: "°", min: 0, max: 350, step: 10, v: 0 },
      { k: "tc", n: "Тээврийн зардал (Алонсо)", u: "×", min: 0.6, max: 1.6, step: 0.1, v: 1 },
      { k: "tr", n: "Огтлолын чиглэл", u: "°", min: 0, max: 345, step: 15, v: 90 },
    ],
    actions: [{ k: "rec", n: "Загвар бүртгэх", icon: "rec", pri: true }, { k: "trn", n: "Огтлолоор үнэ хэмжих", icon: "ruler" }, { k: "new", n: "Шинэ хот", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Загвар", y: "Тохирол, %", type: "line", series: [] },
    cols: ["Хэмжилт", "Загвар / чиглэл", "Тохирол, %", "Каппа", "P₀", "g, 1/км", "R²"],
    view: sview(K),
    reset() { st.seed = seed0(); st.tr = []; st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "tr") { transect(); board(); X.step(2); return; }
      if (k === "view") { paint(); X.step(0); return; }
      evalModel(); paint(); X.step(k === "tc" ? 3 : 1);
    },
    onAction(k) {
      if (k === "rec") { X.row(["Загвар", MOD[P.model] + (P.model === "hoyt" ? ` ${P.ang}°` : P.model === "bid" ? ` ×${nf(+P.tc, 1)}` : ` ×${nf(+P.zw, 2)}`), nf(sm.agree * 100, 1), nf(sm.kappa, 3), "—", "—", "—"]);
        st.log.push([P.model, +(sm.agree * 100).toFixed(2), +nf(sm.kappa, 3) || 0, +P.ang, +P.tc, +P.zw]); if (st.log.length > 40) st.log.shift(); chart();
          X.note(`${MOD[P.model]}: ${nf(sm.agree * 100, 1)} % тохирсон`); X.step(1); }
      else if (k === "trn") { const f = sm.fit; X.row(["Огтлол", `${P.tr}° (${TP.length} талбар)`, "—", "—", nf(f.P0, 0), nf(f.g, 3), nf(f.r2, 3)]);
        st.tr = st.tr.filter((r) => r[0] !== +P.tr); st.tr.push([+P.tr, +nf(f.g, 4) || 0, +nf(f.P0, 1) || 0, Number.isFinite(f.r2) ? +f.r2.toFixed(4) : 0]); if (st.tr.length > 24) st.tr.shift();
        X.note(`Огтлол ${P.tr}°: градиент ${nf(f.g, 2)} 1/км, R² ${nf(f.r2, 2)}`); X.step(2); }
      else if (k === "new") { st.seed = seed0(); st.tr = []; build(); X.note("Шинэ зохиомол хот"); }
      else if (k === "chk") score();
    },
    read: () => [["Загварын тохирол", pc(sm.agree), "%"], ["Каппа", nf(sm.kappa, 3)], ["Үнийн градиент g", nf(sm.fit?.g, 3), "1/км"], ["Төвийн үнэ P₀", nf(sm.fit?.P0, 0), "мянга ₮/м²"],
      ["R² (огтлол)", nf(sm.fit?.r2, 2)], ["ТБД-ийн хил", nf(sm.bounds?.[0], 2), "км"], ["Хотын хил (хөдөө аж ахуй)", nf(sm.bounds?.[3], 2), "км"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, tr: st.tr, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 6).map((r) => [oneOf(r[0], MKs, "burg"), num(r[1], 0, 100, 0), num(r[2], -1, 1, 0), num(r[3], 0, 360, 0), num(r[4], 0.6, 1.6, 1), num(r[5],
        0.6, 1.4, 1)]);
      st.tr = arr(s.tr, 24).filter((r) => Array.isArray(r) && r.length >= 4).map((r) => [num(r[0], 0, 345, 0), num(r[1], -10, 10, 0), num(r[2], 0, 1e5, 0), num(r[3], 0, 1, 0)]);
      if (sd !== st.seed) { st.seed = sd; build(); } else { evalModel(); transect(); paint(); }
    },
    dispose() { CITY.clear(); },
  };
};

/* ======================= sprawl — хотын тэлэлт ба эсийн автомат ======================= */
M.sprawl = (X, K, B, G) => {
  const n = 64, CS = 120, A = n * n, CK = CS * CS / 1e6, SMAX = 21; // нүд 120 м (0.0144 км²)
  const VW = { hist: "Түүхэн цуваа 1990–2020", cal: "Тохируулга: загвар × бодит 2020", pat: "Тэлэлтийн хэв маяг", pred: "Таамаг 2040", lim: "Налуу ба хязгаарлалт" }, VK = Object.keys(VW);
  const PAT = ["Дүүргэлт", "Захаас ургах", "Үсрэлт (тасархай)", "Шугаман (замын дагуу)"], PATC = ["#0ea5e9", "#f59e0b", "#dc2626", "#7c3aed"];
  const YRS = [1990, 2000, 2010, 2020], YCOL = ["#7f1d1d", "#dc2626", "#f97316", "#facc15"], PCOL = "#a855f7", PK = ["diff", "breed", "spread", "slopeR", "road"];
  const D8 = GK.D8, pop = (y) => 4e4 * Math.pow(1.035, y - 1990); // хүн ам — сургалтын утга
  const st = { seed: seed0(), log: [], calP: null, predP: null, saw: 0, preds: [] };
  const P = X.p; let S = null, Ib = null, zc, slp, wat, prot, road0, road1, ctr = [32, 32], yb, cb = null, pb = null, fl, patC, hist = {}, cal = null, pred = null, anim = -1, yv = 2040, TP = null;
  const lbl = X.label("Хотын төв", [0, 0, 0], { cls: "hot" });
  // CA-ийн нэг жил (SLEUTH маягийн 4 дүрэм); U — баригдсан он (0 = үгүй), exc — хориотой, rd — зам, sw — налуугийн жин
  function stepCA(U, yr, R, p, exc, rd, sw) {
    const nw = [], tryU = (k) => (!U[k] && !exc[k] && R() < sw[k] ? ((U[k] = yr), nw.push(k), 1) : 0), nb = (k, d) => { const i = (k % n) + d[0], j = ((k / n) | 0) + d[1]; return i >= 0 && j >= 0 && i < n &&
      j < n ? j * n + i : -1; };
    const sp = []; for (let q = 0, nS = Math.round(p.diff * 0.1); q < nS; q++) { const k = R.int(0, A - 1); if (tryU(k)) sp.push(k); }
    for (const k of sp) if (R() * 100 < p.breed) for (let t = 0, c = 0; t < 8 && c < 2; t++) { const m = nb(k, D8[R.int(0, 7)]); if (m >= 0) c += tryU(m); }
    const pe = p.spread / 100 * 0.2;
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; if (U[k] || exc[k]) continue; let c = 0; for (const d of D8) { const u = U[k + d[1] * n + d[0]]; if (u && u < yr) c++; }
      if (c >= 2 && R() < pe * (c >= 4 ? 1.6 : 1)) tryU(k); }
    for (let q = 0, nR = Math.round(nw.length * p.road / 100 * 0.45); q < nR && nw.length; q++) {
      const k0 = nw[R.int(0, nw.length - 1)], i0 = k0 % n, j0 = (k0 / n) | 0; let r0 = -1;
      for (let r = 1; r <= 6 && r0 < 0; r++) for (let dj = -r; dj <= r && r0 < 0; dj++) for (let di = -r; di <= r; di++) { const i = i0 + di, j = j0 + dj; if (i >= 0 && j >= 0 && i < n && j < n && rd[j * n +
        i]) { r0 = j * n + i; break; } }
      if (r0 < 0) continue; for (let s = 0, ns = Math.round(p.road / 100 * 14); s < ns; s++) { const m = nb(r0, D8[R.int(0, 7)]); if (m >= 0 && rd[m]) r0 = m; }
      for (let t = 0; t < 4; t++) { const m = nb(r0, D8[R.int(0, 7)]); if (m >= 0 && tryU(m)) { const m2 = nb(m, D8[R.int(0, 7)]); if (m2 >= 0 && R() * 100 < p.breed) tryU(m2); break; } }
    }
    return nw.length;
  }
  const swOf = (sr) => { const w = new Float32Array(A); for (let k = 0; k < A; k++) w[k] = slp[k] >= SMAX ? 0 : Math.pow(1 - slp[k] / SMAX, sr / 25); return w; };
  const built = (U, y) => { let c = 0; for (let k = 0; k < A; k++) if (U[k] && U[k] <= y) c++; return c; };
  function entropy(U, y) { const rg = new Float64Array(8); let s = 0; for (let k = 0; k < A; k++) if (U[k] && U[k] <= y) { const r = Math.hypot((k % n) + 0.5 - ctr[0], ((k / n) | 0) + 0.5 - ctr[1]);
    rg[Math.min(7, Math.floor(r / 5))]++; s++; } let h = 0; for (const v of rg) if (v > 0) { const p = v / s; h -= p * Math.log(p); } return s ? h / Math.log(8) : NaN; }
  function excOf(withProt) { const e = new Uint8Array(A); for (let k = 0; k < A; k++) e[k] = wat[k] || slp[k] >= SMAX || (withProt && prot[k]) ? 1 : 0; return e; }
  function world() {
    const g = terrain(st.seed, { n: n + 1, kind: "valley", relief: 260, cell: CS }), sg = slope(g), R = rx(hash(st.seed, 7501)), w1 = n + 1;
    zc = new Float32Array(A); slp = new Float32Array(A); wat = new Uint8Array(A); prot = new Uint8Array(A); road0 = new Uint8Array(A); road1 = new Uint8Array(A); fl = new Uint8Array(A); yb = new Int16Array(A);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, a = j * w1 + i; zc[k] = (g.a[a] + g.a[a + 1] + g.a[a + w1] + g.a[a + w1 + 1]) / 4; slp[k] = (sg.a[a] + sg.a[a + 1] + sg.a[a + w1] +
      sg.a[a + w1 + 1]) / 4; fl[k] = R.int(0, 99); }
    const rv = new Int16Array(n); for (let j = 0; j < n; j++) { let b = 0; for (let i = 0; i < n; i++) if (zc[j * n + i] < zc[j * n + b]) b = i; rv[j] = b; }
    for (let j = 1; j < n - 1; j++) rv[j] = Math.round((rv[j - 1] + rv[j] * 2 + rv[j + 1]) / 4); for (let j = 0; j < n; j++) wat[j * n + rv[j]] = 1;
    const j0 = Math.round(n * (0.42 + 0.16 * R())), side = R() < 0.5 ? -1 : 1; ctr = [clamp(rv[j0] + side * 3, 3, n - 4) + 0.5, j0 + 0.5];
    for (let j = 0; j < n; j++) road0[j * n + clamp(rv[j] + side * 2, 0, n - 1)] = 1;
    for (let i = 0; i < n; i++) if (slp[j0 * n + i] < 17 || Math.abs(i - ctr[0]) < 4) road0[j0 * n + i] = 1;
    const e1 = [side > 0 ? n - 2 : 1, clamp(j0 - 22, 2, n - 3)]; for (let q = 0; q <= 60; q++) { const i = Math.round(lerp(ctr[0], e1[0], q / 60)), j = Math.round(lerp(ctr[1], e1[1], q / 60)); road1[j * n + i] = 1; }
    const pc0 = [clamp(ctr[0] - side * 11, 7, n - 8), clamp(ctr[1] + 13, 7, n - 8)], Nz = noise(hash(st.seed, 7502));
    for (let k = 0; k < A; k++) { const i = k % n, j = (k / n) | 0; if (!wat[k] && Math.hypot(i - pc0[0], j - pc0[1]) < 6.5 * (1 + 0.3 * Nz.n2(i / 5, j / 5))) prot[k] = 1; }
    const vil = [[clamp(rv[clamp(j0 - 15, 0, n - 1)] + side * 3, 1, n - 2), clamp(j0 - 15, 0, n - 1)], [clamp(rv[clamp(j0 + 17, 0, n - 1)] + side * 3, 1, n - 2), clamp(j0 + 17, 0, n - 1)]];
    for (let k = 0; k < A; k++) { const i = k % n + 0.5, j = ((k / n) | 0) + 0.5; if (wat[k] || slp[k] >= SMAX || prot[k]) continue;
      if (Math.hypot(i - ctr[0], j - ctr[1]) < 4.3 || vil.some((v) => Math.hypot(i - v[0] - 0.5, j - v[1] - 0.5) < 1.6)) yb[k] = 1990; }
    const rr = (a, b) => Math.round((a + (b - a) * R()) / 5) * 5; TP = { diff: rr(5, 30), breed: rr(20, 60), spread: rr(35, 70), slopeR: rr(25, 70), road: rr(25, 75) };
    const RH = rx(hash(st.seed, 7503)), eH = excOf(true), swH = swOf(TP.slopeR); for (let y = 1991; y <= 2020; y++) stepCA(yb, y, RH, TP, eH, road0, swH);
    // тэлэлтийн хэв маяг (10 жил тутам): 5 × 5 цонхонд өмнөх үеийн барилгажсан хувь
    patC = new Int8Array(A).fill(-1); hist = { area: YRS.map((y) => built(yb, y) * CK), ent: YRS.map((y) => entropy(yb, y)), pat: [] };
    for (let d = 1; d < 4; d++) { const y0 = YRS[d - 1], y1 = YRS[d], c = [0, 0, 0, 0];
      for (let k = 0; k < A; k++) { if (!(yb[k] > y0 && yb[k] <= y1)) continue; const i = k % n, j = (k / n) | 0; let b = 0, t = 0, nr = 0;
        for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { if (!di && !dj) continue; const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue; t++; const m = jj * n + ii;
          if (yb[m] && yb[m] <= y0) b++; if (Math.abs(di) <= 1 && Math.abs(dj) <= 1 && road0[m]) nr = 1; }
        const f = t ? b / t : 0, q = f >= 0.5 ? 0 : f > 0 ? 1 : nr ? 3 : 2; patC[k] = q; c[q]++; }
      const s = c.reduce((a, b) => a + b, 0) || 1; hist.pat.push(c.map((v) => v / s)); }
    return g;
  }
  const curP = () => PK.map((k) => +P[k]);
  function runCal(pv) {
    const p = {}; PK.forEach((k, q) => (p[k] = pv[q])); cb = new Int16Array(A); for (let k = 0; k < A; k++) if (yb[k] === 1990) cb[k] = 1990;
    const R = rx(hash(st.seed, 7504, ...pv)), e = excOf(true), sw = swOf(p.slopeR), ser = [[1990, built(cb, 1990) * CK]];
    for (let y = 1991; y <= 2020; y++) { stepCA(cb, y, R, p, e, road0, sw); ser.push([y, built(cb, 2020) * CK]); }
    let I = 0, U = 0, In = 0, Un = 0; for (let k = 0; k < A; k++) { const a = yb[k] > 0, b = cb[k] > 0; if (a && b) I++; if (a || b) U++; const an = yb[k] > 1990, bn = cb[k] > 1990; if (an && bn) In++; if (an ||
      bn) Un++; }
    const sa = built(cb, 2020) * CK; cal = { L: U ? I / U : NaN, Ln: Un ? In / Un : NaN, err: (sa - hist.area[3]) / hist.area[3], area: sa, ser, p: pv.slice(), ent: entropy(cb, 2020) };
  }
  function runPred(pv, pr, nr) {
    const p = {}; PK.forEach((k, q) => (p[k] = pv[q])); pb = Int16Array.from(yb); const R = rx(hash(st.seed, 7505, ...pv, pr ? 1 : 0, nr ? 1 : 0)), e = excOf(!!pr), sw = swOf(p.slopeR), rd = Uint8Array.from(road0);
    if (nr) for (let k = 0; k < A; k++) if (road1[k] && !wat[k]) rd[k] = 1; const ser = [[2020, hist.area[3]]];
    for (let y = 2021; y <= 2040; y++) { stepCA(pb, y, R, p, e, rd, sw); ser.push([y, built(pb, y) * CK]); }
    let lost = 0; for (let k = 0; k < A; k++) if (prot[k] && pb[k] > 2020) lost++;
    pred = { area: built(pb, 2040) * CK, ent: entropy(pb, 2040), lost: lost * CK, ser, pr: !!pr, nr: !!nr, p: pv.slice() };
  }
  function bColor(k) { const v = P.view, y = (v === "pred" && pb ? pb[k] : yb[k]);
    if (v === "hist") return YCOL[Math.max(0, YRS.findIndex((Y) => y <= Y))]; if (v === "pat") return patC[k] >= 0 ? PATC[patC[k]] : "#94a3b8";
    if (v === "cal") return !cb ? "#94a3b8" : cb[k] && yb[k] ? "#9ca3af" : "#ef4444"; if (v === "pred") return y > 2020 ? PCOL : "#9ca3af"; return slp[k] > 12 ? "#a8a29e" : "#d6d3d1"; }
  function place() {
    const v = P.view, cw = S.T.W / n, sH = S.T.sH;
    for (let k = 0; k < A; k++) { const y = v === "pred" && pb ? (pb[k] <= yv ? pb[k] : 0) : v === "cal" && cb ? cb[k] : yb[k]; if (!y) { Ib.hide(k); continue; }
      const i = k % n, j = (k / n) | 0, p = S.at(i, j, n), f = y <= 1990 ? 3 + fl[k] % 7 : y <= 2000 ? 2 + fl[k] % 4 : 1 + fl[k] % 2, s = cw * (y <= 2000 ? 0.7 : 0.5);
      Ib.set(k, p[0], p[1] - 0.01, p[2], s, f * 3.2 * sH * 5 + 0.01, s); Ib.color(k, bColor(k)); }
  }
  function paint() {
    const c = S.oc, W = S.ov.width, s = W / n, v = P.view, sl = GK.lut("heat");
    const im = cellImg(n, n, (k) => { if (wat[k]) return [59, 130, 196]; const y = yb[k];
      if (v === "lim") { const q = Math.round(clamp(slp[k] / 30, 0, 1) * 255) * 3; return slp[k] >= SMAX ? [120, 113, 108] : [sl[q], sl[q + 1], sl[q + 2]]; }
      if (v === "cal" && cb) { const a = yb[k] > 0, b = cb[k] > 0; return a && b ? [120, 120, 128] : a ? [59, 130, 246] : b ? [239, 68, 68] : null; }
      if (v === "pred" && pb) return pb[k] > 2020 && pb[k] <= yv ? [168, 85, 247] : pb[k] ? [150, 150, 158] : null;
      if (v === "pat") return y > 1990 ? rgb(PATC[patC[k]]) : y ? [110, 110, 118] : null;
      return y ? rgb(YCOL[Math.max(0, YRS.findIndex((Y) => y <= Y))]) : null; }, "sp");
    c.fillStyle = "#e9e4d8"; c.fillRect(0, 0, W, W); blit(c, im, 0, 0, W, W);
    c.fillStyle = "rgba(34,197,94,.28)"; for (let k = 0; k < A; k++) if (prot[k]) c.fillRect((k % n) * s, ((k / n) | 0) * s, s, s);
    c.strokeStyle = "#15803d"; c.lineWidth = 1.5; for (let k = 0; k < A; k++) if (prot[k]) { const i = k % n, j = (k / n) | 0; if (!prot[k - 1] || i === 0) { c.beginPath(); c.moveTo(i * s, j * s); c.lineTo(i * s,
      j * s + s); c.stroke(); }
      if (j === 0 || !prot[k - n]) { c.beginPath(); c.moveTo(i * s, j * s); c.lineTo(i * s + s, j * s); c.stroke(); } }
    c.fillStyle = "#374151"; for (let k = 0; k < A; k++) if (road0[k] && !wat[k]) c.fillRect((k % n) * s + s * 0.3, ((k / n) | 0) * s + s * 0.3, s * 0.4, s * 0.4);
    if (P.nroad) { c.fillStyle = "#1d4ed8"; for (let k = 0; k < A; k++) if (road1[k] && !wat[k]) c.fillRect((k % n) * s + s * 0.25, ((k / n) | 0) * s + s * 0.25, s * 0.5, s * 0.5); }
    S.T.overlay(S.ov); place(); board();
  }
  function board() {
    const c = S.B.ctx, W = S.B.cw, H = S.B.ch; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); head(c, W, "Хотын тэлэлт 1990–2040", VW[P.view]);
    const rows = YRS.map((y, q) => [String(y), nf(hist.area[q], 1), nf(hist.ent[q], 3), nf(pop(y) / (hist.area[q] * 100), 0)]);
    if (pred) rows.push([`2040 (таамаг${pred.pr ? "" : ", хамгаалалтгүй"})`, nf(pred.area, 1), nf(pred.ent, 3), nf(pop(2040) / (pred.area * 100), 0)]);
    KIT.table(c, 20, 70, 600, 42, ["Он", "Талбай, км²", "Энтропи Hn", "Нягт, хүн/га"], rows, { s: 20, cw: [1.5, 1, 1, 1] });
    tx(c, "Шинэ барилгажилтын хэв маяг", 650, 90, { s: 21, w: 800, c: "#0f172a" });
    hist.pat.forEach((p, d) => { let x = 650; const y = 120 + d * 66, w = 350; tx(c, `${YRS[d]}–${YRS[d + 1]}`, 650, y + 8, { s: 18, w: 700, c: "#334155" });
      p.forEach((f, q) => { c.fillStyle = PATC[q]; c.fillRect(x, y + 22, w * f, 30); if (f > 0.09) tx(c, nf(f * 100, 0) + "%", x + w * f / 2, y + 37, { s: 16, w: 800, c: "#fff", a: "center" }); x += w * f; }); });
    swatch(c, PAT.map((t, q) => [t, PATC[q]]), 650, 340, 360, 17, 2);
    const L0 = [["Тохируулга (1990 → 2020)", "#1d4ed8", 800]];
    if (cal) L0.push([`Ли–Салли L = ${nf(cal.L, 3)} · шинэ тэлэлтийн L = ${nf(cal.Ln, 3)} · талбайн алдаа ${cal.err >= 0 ? "+" : "−"}${nf(Math.abs(cal.err) * 100, 1)} %`, "#0f172a", 700],
      [`Параметр: ${PK.map((k, q) => `${["аяндаа", "төв", "захаас", "налуу", "зам"][q]} ${cal.p[q]}`).join(", ")}`, "#334155"]);
    else L0.push(["«1990→2020 тохируулга» товчийг дарна уу", "#64748b"]);
    L0.push(null, ["Таамгийн хувилбарууд (2040)", "#7c3aed", 800]);
    if (st.preds.length) for (const r of st.preds.slice(-3)) L0.push([`${r[1] ? "Хамгаалалттай" : "Хамгаалалтгүй"}${r[2] ? " + шинэ зам" : ""}: ${nf(r[3], 1)} км², алдагдсан хамгаалалттай газар ${nf(r[4], 2)} км²`,
      "#334155"]);
    else L0.push(["«2040 таамаг» товчийг дарна уу", "#64748b"]);
    lines(c, L0, 24, 420, W - 48, 34, 20);
    c.fillStyle = "#e2e8f0"; c.fillRect(20, H - 64, W - 40, 1);
    swatch(c, [["1990", YCOL[0]], ["2000", YCOL[1]], ["2010", YCOL[2]], ["2020", YCOL[3]], ["Таамаг", PCOL], ["Хамгаалалттай", "#86efac"]], 30, H - 34, W - 60, 17, 6);
    S.B.dirty();
  }
  function chart() {
    X.plotSet(0, YRS.map((y, q) => [y, +hist.area[q].toFixed(3)])); X.plotSet(1, cal ? cal.ser.map(([y, a]) => [y, +a.toFixed(3)]) : []); X.plotSet(2, pred ? pred.ser.map(([y, a]) => [y, +a.toFixed(3)]) : []);
  }
  function build() {
    const g = world(); cal = null; pred = null; cb = null; pb = null; anim = -1; yv = 2040;
    if (!S) { S = stage(X, K, G, g, { hx: 1.6, tag: "Хотын хөндийн гадарга (зохиомол DEM)", title: "Хотын тэлэлт" }); Ib = mkBld(K, S.T, A); }
    else S.T.set(g, { rebase: true });
    lbl.pos = S.wp(S.at(ctr[0] - 0.5, ctr[1] - 0.5, n), 0.4);
    if (st.calP) runCal(st.calP); if (st.predP) runPred(st.predP.slice(0, 5), st.predP[5], st.predP[6]); paint(); chart();
  }
  function score() {
    const L0 = st.log, best = L0.reduce((b, r) => (r[5] > (b?.[5] ?? -1) ? r : b), null), srs = new Set(L0.map((r) => r[3])), bestE = L0.reduce((b, r) => Math.min(b, Math.abs(r[7])), 9);
    const hasP = st.preds.some((r) => r[1]), hasN = st.preds.some((r) => !r[1]), hasR = st.preds.some((r) => r[2]);
    const c1 = (best?.[5] ?? 0) >= 0.5, c2 = L0.length >= 3, c3 = (st.saw & 4) > 0, c4 = srs.size >= 2, c5 = hasP && hasN, c6 = hasR, c7 = bestE <= 0.1;
    const sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 10 : 0) + (c4 ? 10 : 0) + (c5 ? 20 : 0) + (c6 ? 10 : 0) + (c7 ? 10 : 0), pa = hist.pat[2] || [0, 0, 0, 0];
    const pP = st.preds.filter((r) => r[1]).pop(), pN = st.preds.filter((r) => !r[1]).pop();
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Тохируулгын Ли–Салли L ≥ 0.5: ${nf(best?.[5], 3)} (25; лавлах: 0.5–0.7 — хангалттай)<br>${ok(c2)} 3-аас олон тохируулга бүртгэсэн: ${L0.length} (15)` +
      `<br>${ok(c3)} Тэлэлтийн хэв маягийг шинжилсэн (10) — 2010–2020: дүүргэлт ${pc(pa[0], 0)} %, захаас ${pc(pa[1], 0)} %, үсрэлт ${pc(pa[2], 0)} %, шугаман ${pc(pa[3], 0)} %` +
      `<br>${ok(c4)} Налуугийн эсэргүүцлийг өөрчилж туршсан (10)<br>${ok(c5)} Хамгаалалттай ба хамгаалалтгүй хувилбарыг харьцуулсан (20)` + (pP &&
        pN ? ` — ${nf(pP[3], 1)} ба ${nf(pN[3], 1)} км², хамгаалалт алдвал ${nf(pN[4], 2)} км² байгалийн газар барилгажна` : "") +
      `<br>${ok(c6)} Шинэ замын нөлөөг таамагласан (10)<br>${ok(c7)} Талбайн алдаа ≤ 10 %: ${nf(bestE * 100, 1)} % (10)` +
      `<br>Энтропи 1990 → 2020: ${nf(hist.ent[0], 2)} → ${nf(hist.ent[3], 2)} (1-д ойртох тусам тархмал); нягт ${nf(pop(1990) / (hist.area[0] * 100), 0)} → ${nf(pop(2020) / (hist.area[3] * 100), 0)} хүн/га.`);
    X.step(5);
  }
  return {
    title: "Хотын тэлэлт: цуваа зураг, хэв маяг ба эсийн автоматын таамаг",
    goal: "1990–2020 оны барилгажсан талбайн цуваагаар хотын <b>тэлэлтийн хурд, хэв маяг</b> (дүүргэлт, захаас ургах, үсрэлт, замын дагуу), <b>Шенноны энтропи</b>, нягтын бууралтыг хэмжих; " +
      "<b>эсийн автомат (CA)</b>-ын 5 коэффициентыг 1990 → 2020-оор тохируулж (Ли–Салли индекс), 2040 оны тэлэлтийг хамгаалалттай газар, шинэ замын хувилбараар таамаглах.",
    kit: ["Хотын хөндийн DEM 64 × 64 нүд (120 м)", "Барилгажсан талбайн цуваа 1990/2000/2010/2020 (зохиомол)", "SLEUTH маягийн эсийн автомат", "Налуу, ус, хамгаалалттай газрын хязгаарлалт",
      "Ли–Салли индекс, энтропи, хэв маягийн ангилал"],
    theory: "<b>Эсийн автомат (SLEUTH маягийн):</b> жил бүр — (1) <i>аяндаа</i> санамсаргүй нүд, (2) <i>шинэ төв</i> — аяндаа үүссэн нүдний хөрш, (3) <i>захаас</i> — ≥ 2 барилгажсан хөрштэй нүд, " +
      "(4) <i>замын дагуу</i> — шинэ нүднээс ойрын зам руу шилжиж, замын дагуу явж суурьшина. Магадлалыг налуугийн жин w = (1 − s/21°)<sup>эсэргүүцэл/25</sup> бууруулна; ус, > 21° налуу, хамгаалалттай газар —" +
        " хориотой.<br>" +
      "<b>Ли–Салли:</b> L = |A ∩ B| / |A ∪ B| (загвар ба бодит барилгажсан талбай). <b>Хэв маяг:</b> шинэ нүдний 5 × 5 цонхонд өмнөх үеийн барилгажсан хувь f: f ≥ 0.5 дүүргэлт, 0 < f < 0.5 захаас, f = 0 — замын хажууд" +
        " бол шугаман, үгүй бол үсрэлт.<br>" +
      "<b>Шенноны энтропи:</b> H<sub>n</sub> = −Σ p<sub>i</sub> ln p<sub>i</sub> / ln n (n = 8 цагираг, 0.6 км) — 1-д ойр бол тархмал (sprawl). <b>Нягт</b> = хүн ам / талбай. Хүн ам, коэффициент — <b>сургалтын" +
        " утга</b>.",
    safety: "Компьютерийн ажил. Таамаг нь нэг санамсаргүй хувилбар (Монте-Карло биш) — шийдвэр гаргахад олон удаагийн загварчлал, бодит хиймэл дагуулын зураг, газрын бүртгэлийг хослуулна.",
    steps: ["«Түүхэн цуваа»-г харж 1990–2020 оны тэлэлтийг тэмдэглэнэ.", "«Тэлэлтийн хэв маяг» ба самбарын энтропи, нягтыг уншина.", "5 коэффициентыг тааруулж «1990→2020 тохируулга» → «Хэмжилт бүртгэх» (≥ 3 удаа).",
      "Налуугийн эсэргүүцлийг өөрчилж нөлөөг харна.", "Хамгаалалттай газар асаалттай/унтраалттай, шинэ замтай «2040 таамаг» хийнэ.", "«Дүгнэлт»."],
    params: [
      { k: "view", n: "Зураглал", opts: VK.map((k) => [k, VW[k]]), v: "hist" },
      { k: "diff", n: "Аяндаа тархалт", min: 0, max: 100, step: 5, v: 25 },
      { k: "breed", n: "Шинэ төв үүсэх", min: 0, max: 100, step: 5, v: 25 },
      { k: "spread", n: "Захаас тэлэх", min: 0, max: 100, step: 5, v: 50 },
      { k: "slopeR", n: "Налуугийн эсэргүүцэл", min: 0, max: 100, step: 5, v: 50 },
      { k: "road", n: "Замын татах хүч", min: 0, max: 100, step: 5, v: 50 },
      { k: "prot", n: "Хамгаалалттай газар (таамагт)", bool: true, v: true },
      { k: "nroad", n: "Шинэ зам (таамагт)", bool: true, v: false },
    ],
    actions: [{ k: "cal", n: "1990→2020 тохируулга", icon: "play", pri: true }, { k: "pred", n: "2040 таамаг", icon: "play" }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" },
      { k: "new", n: "Шинэ хот", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "Барилгажсан талбай, км²", type: "both", series: [{ n: "Бодит (зураг)", c: "#0f172a" }, { n: "Загвар (тохируулга)", c: "#2563eb" }, { n: "Таамаг 2040", c: "#a855f7" }] },
    cols: ["Аяндаа", "Төв", "Захаас", "Налуу", "Зам", "Ли–Салли", "Шинэ L", "Талбайн алдаа, %"],
    view: sview(K),
    reset() { st.seed = seed0(); st.log = []; st.calP = null; st.predP = null; st.preds = []; st.saw = 0; X.clearRows(); X.result(null); X.plotClear(); build(); },
    onParam(k) {
      if (k === "view") { st.saw |= 1 << VK.indexOf(P.view); paint(); X.step(P.view === "pat" ? 1 : 0); }
      else if (k === "nroad" || k === "prot") paint();
      else if (k === "slopeR") X.step(3);
    },
    onAction(k) {
      if (k === "cal") { st.calP = curP(); runCal(st.calP); if (P.view !== "cal") { X.setParam("view", "cal"); st.saw |= 2; } paint(); chart();
        X.note(`Тохируулга: L = ${nf(cal.L, 3)}, талбайн алдаа ${nf(cal.err * 100, 1)} %`); X.step(2); }
      else if (k === "pred") { st.predP = [...curP(), P.prot ? 1 : 0, P.nroad ? 1 : 0]; runPred(curP(), P.prot, P.nroad);
        st.preds.push([st.preds.length, pred.pr ? 1 : 0, pred.nr ? 1 : 0, +pred.area.toFixed(3), +pred.lost.toFixed(3)]); if (st.preds.length > 12) st.preds.shift();
        X.setParam("view", "pred"); st.saw |= 8; anim = 0; yv = 2020; paint(); chart(); X.note(`2040 таамаг: ${nf(pred.area, 1)} км²`); X.step(4); }
      else if (k === "rec") { if (!cal) { X.note("Эхлээд «1990→2020 тохируулга» хийнэ үү"); return; }
        X.row([...cal.p, nf(cal.L, 3), nf(cal.Ln, 3), nf(cal.err * 100, 1)]); st.log.push([...cal.p, +cal.L.toFixed(4), +cal.Ln.toFixed(4), +cal.err.toFixed(4)]); if (st.log.length > 30) st.log.shift(); X.step(2); }
      else if (k === "new") { st.seed = seed0(); st.calP = null; st.predP = null; st.preds = []; X.plotClear(); build(); X.note("Шинэ хот, шинэ түүх"); }
      else if (k === "chk") score();
    },
    tick(dt) { if (anim < 0 || !pred) return; anim += clamp(dt, 0, 0.05); const y = Math.min(2040, 2020 + Math.floor(anim / 0.1)); if (y !== yv) { yv = y; paint(); } if (yv >= 2040) anim = -1; },
    read: () => [["Барилгажсан талбай 2020", nf(hist.area?.[3], 1), "км²"], ["Тэлэлт 1990 → 2020", nf(hist.area?.[3] / hist.area?.[0], 1), "дахин"], ["Энтропи Hn 2020", nf(hist.ent?.[3], 3)],
      ["Нягт 2020", nf(pop(2020) / ((hist.area?.[3] || NaN) * 100), 0), "хүн/га"], ["Ли–Салли L (загвар)", nf(cal?.L, 3)], ["Талбайн алдаа", cal ? nf(cal.err * 100, 1) : "—", "%"],
      ["Таамаг 2040", nf(pred?.area, 1), "км²"], ["Алдагдах хамгаалалттай газар", nf(pred?.lost, 2), "км²"]],
    busy: () => anim >= 0,
    snap: () => pack({ seed: st.seed, log: st.log, calP: st.calP, predP: st.predP, preds: st.preds, saw: st.saw }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed, P5 = (v) => (Array.isArray(v) && v.length >= 5 ? v.slice(0, 5).map((x) => num(x, 0, 100, 25)) : null);
      st.log = arr(s.log, 30).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [...r.slice(0, 5).map((x) => num(x, 0, 100, 25)), num(r[5], 0, 1, 0), num(r[6], 0, 1, 0), num(r[7], -10, 10, 0)]);
      st.calP = P5(s.calP); st.predP = Array.isArray(s.predP) && s.predP.length >= 7 ? [...P5(s.predP), s.predP[5] ? 1 : 0, s.predP[6] ? 1 : 0] : null;
      st.preds = arr(s.preds, 12).filter((r) => Array.isArray(r) && r.length >= 5).map((r) => [num(r[0], 0, 99, 0), r[1] ? 1 : 0, r[2] ? 1 : 0, num(r[3], 0, 100, 0), num(r[4], 0, 100, 0)]);
      st.saw = Math.round(num(s.saw, 0, 31, 0)); anim = -1; yv = 2040; st.seed = sd; build();
    },
    dispose() { },
  };
};

/* ======================= city3d — хотын 3D бүтэц: SVF, H/W, сүүдэр, салхи ======================= */
M.city3d = (X, K, B, G) => {
  const n = 96, CS = 5, EXT = n * CS, NB = 260, NS = 48, NT = 8, TL = EXT / NT; // DSM 96 × 96 (5 м) = 480 м; SVF-ийн түүвэр 48 × 48; λf-ийн хавтан 60 м
  const SCN = { base: "Одоогийн байдал", tower: "Өндөр барилга нэмэх (90–120 м)", vent: "Салхины коридор нээх" }, SK = Object.keys(SCN);
  const VW = { svf: "Тэнгэр харагдах хүчин зүйл (SVF)", sh: "Үдийн сүүдэр", lf: "Салхины λf (урд талын талбай)", h: "Барилгын өндөр (DSM)" }, VK = Object.keys(VW);
  const SEA = { w: ["Өвлийн туйл (12-р сарын 22)", 356], e: ["Хаврын тэгшитгэл (3-р сарын 20)", 79], s: ["Зуны туйл (6-р сарын 21)", 172] }, SEK = Object.keys(SEA);
  const TYC = ["#e7d8c9", "#d4d4d8", "#bfdbfe", "#f5e6c8", "#fca5a5"], TYN = ["Хүрээлсэн хороолол", "Зэрэгцээ блок (бичил хороолол)", "Цамхаг", "Нам давхар", "Шинэ цамхаг"];
  const st = { seed: seed0(), log: [] };
  const P = X.p, SM = K.small; let S = null, city = null, base = [], bl = [], dsm = new Float32Array(n * n), streets = { xs: [], ys: [] }, svfG = new Float32Array(NS * NS), shG = new Uint8Array(NS * NS),
    lf = new Float32Array(NT * NT), sm = {}, mk = null, parts = null, pp = null, fish = [];
  const lbl = X.label("", [0, 0, 0], { cls: "hot" });
  function gen() {
    const R = rx(hash(st.seed, 7601)), xs = [], ys = [], out = [];
    for (const L0 of [xs, ys]) { let p = 8 + 14 * R(); while (p < EXT - 40) { const b = 70 + 55 * R(), w = R.pick([12, 16, 22, 30, 40]); if (p + b + w > EXT - 6) break; L0.push([p + b, p + b + w]); p += b + w; } }
    const ex = [[-20, 0], ...xs, [EXT, EXT + 20]], ey = [[-20, 0], ...ys, [EXT, EXT + 20]];
    for (let a = 0; a < ex.length - 1; a++) for (let b = 0; b < ey.length - 1; b++) {
      const x0 = ex[a][1] + 3, x1 = ex[a + 1][0] - 3, y0 = ey[b][1] + 3, y1 = ey[b + 1][0] - 3, W0 = x1 - x0, D0 = y1 - y0; if (W0 < 30 || D0 < 30) continue;
      const u = R(), ty = u < 0.3 ? 0 : u < 0.6 ? 1 : u < 0.75 ? 2 : u < 0.9 ? 3 : 4;
      if (ty === 0) { const h = 15 + 12 * R(), d = 14, gap = R() < 0.5; out.push({ x: x0, y: y0, w: W0, d, h, t: 0 }, { x: x0, y: y1 - d, w: gap ? W0 * 0.55 : W0, d, h: h + 3 * R(), t: 0 },
        { x: x0, y: y0 + d, w: d, d: D0 - 2 * d, h, t: 0 }, { x: x1 - d, y: y0 + d, w: d, d: D0 - 2 * d, h: h - 3 * R(), t: 0 }); }
      else if (ty === 1) { const h = 27 + 21 * R(); for (let y = y0 + 2; y + 12 <= y1; y += 30 + 10 * R()) out.push({ x: x0 + 4, y, w: W0 - 8, d: 12, h: h + 3 * R(), t: 1 }); }
      else if (ty === 2) { const k = W0 > 80 ? 2 : 1; out.push({ x: x0, y: y0, w: W0, d: D0, h: 8, t: 3 }); for (let q = 0; q < k; q++) out.push({ x: x0 + (q + 0.5) * W0 / k - 11, y: y0 + D0 / 2 - 11, w: 22, d: 22,
        h: 45 + 35 * R(), t: 2 }); }
      else if (ty === 3) { for (let y = y0 + 4; y + 10 <= y1; y += 18) for (let x = x0 + 4; x + 10 <= x1; x += 18) if (R() < 0.75) out.push({ x, y, w: 10, d: 10, h: 6 + 2 * R(), t: 3 }); }
    }
    streets = { xs, ys }; base = out.slice(0, NB - 6);
  }
  const hit = (b, x, y, m = 0) => x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + b.d + m;
  function scen() {
    bl = base.slice(); const R = rx(hash(st.seed, 7602));
    if (P.scen === "tower") { const cand = []; for (let a = 0; a < streets.xs.length; a++) for (let b = 0; b < streets.ys.length; b++) cand.push([(streets.xs[a][0] + (a ? streets.xs[a - 1][1] : 0)) / 2,
      (streets.ys[b][0] + (b ? streets.ys[b - 1][1] : 0)) / 2]);
      R.shuffle(cand); for (const [cx, cy] of cand.slice(0, 5)) { const tb = { x: cx - 12, y: cy - 12, w: 24, d: 24, h: 90 + 30 * R(), t: 4 }; bl = bl.filter((b) => !(b.x < tb.x + tb.w + 4 && b.x + b.w > tb.x - 4 &&
        b.y < tb.y + tb.d + 4 && b.y + b.d > tb.y - 4)); bl.push(tb); } }
    if (P.scen === "vent") { const a = +P.wdir * D2R, ux = Math.sin(a), uy = -Math.cos(a), c = EXT / 2, dl = (x, y) => Math.abs((x - c) * uy - (y - c) * ux);
      bl = bl.filter((b) => { for (const [x, y] of [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.d], [b.x + b.w, b.y + b.d], [b.x + b.w / 2, b.y + b.d / 2]]) if (dl(x, y) < 26) return false; return true; }); }
    bl = bl.slice(0, NB); dsm.fill(0);
    for (const b of bl) for (let j = Math.max(0, Math.floor(b.y / CS)); j <= Math.min(n - 1, Math.floor((b.y + b.d) / CS)); j++) for (let i = Math.max(0, Math.floor(b.x / CS)); i <= Math.min(n - 1, Math.floor((b.x +
      b.w) / CS)); i++) {
      const cx = (i + 0.5) * CS, cy = (j + 0.5) * CS; if (hit(b, cx, cy)) dsm[j * n + i] = Math.max(dsm[j * n + i], b.h); }
  }
  function hor(x, y, az, h0 = 1.5, maxD = 150, stp = 3) { const dx = Math.sin(az), dy = -Math.cos(az); let m = 0;
    for (let d = stp; d <= maxD; d += stp) { const px = x + dx * d, py = y + dy * d; if (px < 0 || py < 0 || px >= EXT || py >= EXT) break; const h = dsm[((py / CS) | 0) * n + ((px / CS) | 0)];
      if (h > h0) { const t = (h - h0) / d; if (t > m) m = t; } }
    return Math.atan(m); }
  const svfAt = (x, y, nd = 16, maxD = 150) => { let s = 0; for (let q = 0; q < nd; q++) { const b = hor(x, y, q * TAU / nd, 1.5, maxD); s += Math.sin(b) ** 2; } return 1 - s / nd; };
  function analyze() {
    const sn = sun(LAT, SEA[P.sea][1], 12, 0, 0), alt = sn.alt * D2R, az = sn.az * D2R; let ss = 0, sc = 0, sh = 0, so = 0;
    for (let j = 0; j < NS; j++) for (let i = 0; i < NS; i++) { const x = (2 * i + 1) * CS, y = (2 * j + 1) * CS, k = j * NS + i; if (dsm[((y / CS) | 0) * n + ((x / CS) | 0)] > 0) { svfG[k] = NaN; shG[k] = 2; continue; }
      const v = svfAt(x, y); svfG[k] = v; const s = alt <= 0 || hor(x, y, az, 1.5, 300) > alt ? 1 : 0; shG[k] = s;
      if (inStreet(x, y)) { ss += v; sc++; sh += s; } so++; }
    const th = +P.wdir * D2R; lf.fill(0); for (const b of bl) { const ti = clamp(Math.floor((b.x + b.w / 2) / TL), 0, NT - 1), tj = clamp(Math.floor((b.y + b.d / 2) / TL), 0, NT - 1);
      lf[tj * NT + ti] += b.h * (b.w * Math.abs(Math.cos(th)) + b.d * Math.abs(Math.sin(th))) / (TL * TL); }
    let lm = 0, lb = 0; for (const v of lf) { lm += v; if (v > 0.35) lb++; }
    const hs = bl.filter((b) => b.t !== 3 || b.h > 7).map((b) => b.h), aw = bl.reduce((a, b) => a + b.w * b.d, 0), hw = bl.reduce((a, b) => a + b.h * b.w * b.d, 0);
    sm = { svfS: sc ? ss / sc : NaN, shS: sc ? sh / sc : NaN, lf: lm / lf.length, lfBad: lb / lf.length, hMean: aw ? hw / aw : NaN, hMax: Math.max(0, ...bl.map((b) => b.h)), hs, sun: sn,
      bcr: aw / (EXT * EXT) };
    probe();
  }
  function inStreet(x, y) { return streets.xs.some((s) => x >= s[0] && x <= s[1]) || streets.ys.some((s) => y >= s[0] && y <= s[1]); }
  function probe() {
    const i = Math.round(+P.px / 100 * (n - 1)), j = Math.round(+P.py / 100 * (n - 1)), x = (i + 0.5) * CS, y = (j + 0.5) * CS, onB = dsm[j * n + i] > 0;
    fish = Array.from({ length: 72 }, (_, q) => (onB ? 0 : hor(x, y, q * TAU / 72, 1.5, 220, 2)));
    const v = onB ? NaN : 1 - fish.reduce((a, b) => a + Math.sin(b) ** 2, 0) / fish.length; let W = NaN, H = NaN, dir = "";
    const sy = streets.ys.find((s) => y >= s[0] && y <= s[1]), sx = streets.xs.find((s) => x >= s[0] && x <= s[1]), pick = sy && (!sx || sy[1] - sy[0] <= sx[1] - sx[0]) ? ["y", sy] : sx ? ["x", sx] : null;
    if (pick && !onB) { const [ax, s] = pick; W = s[1] - s[0]; let hs = 0, c = 0;
      const q0 = ax === "y" ? i : j; for (let q = Math.max(0, q0 - 12); q <= Math.min(n - 1, q0 + 12); q++) { for (const side of [-1, 1]) { let m = 0; for (let o = 1; o <= 3;
        o++) { const e = side < 0 ? s[0] - o * CS : s[1] + o * CS; const ii = ax === "y" ? q : clamp(Math.floor(e / CS), 0,
        n - 1),
        jj = ax === "y" ? clamp(Math.floor(e / CS), 0, n - 1) : q; m = Math.max(m, dsm[jj * n + ii]); } if (m > 0) { hs += m; c++; } } }
      H = c ? hs / c : 0; dir = ax === "y" ? "зүүн–баруун" : "хойд–урд"; }
    const sn = sm.sun, shd = onB ? NaN : sn.alt <= 0 || hor(x, y, sn.az * D2R, 1.5, 300) > sn.alt * D2R ? 1 : 0;
    pp = { i, j, svf: v, W, H, hw: W > 0 ? H / W : NaN, dir, onB, shd, lf: lf[clamp(Math.floor(y / TL), 0, NT - 1) * NT + clamp(Math.floor(x / TL), 0, NT - 1)] };
    if (mk) { S.T.place(mk, i + 0.5, j + 0.5); lbl.pos = S.wp(S.at(i, j, n), 0.55); lbl.set(onB ? "Барилгын дээвэр — гудамж сонгоно уу" : `SVF ${nf(v, 2)}${W > 0 ? ` · H/W ${nf(pp.hw, 2)}` : ""}`); }
  }
  const cls = (hw) => (!(hw >= 0) ? "гудамж биш" : hw < 0.5 ? "задгай" : hw < 1 ? "дунд зэрэг" : hw < 2 ? "гүн хавцал" : "маш гүн хавцал");
  function place() {
    const sH = S.T.sH, W = S.T.W, D = S.T.D;
    for (let q = 0; q < NB; q++) { const b = bl[q]; if (!b) { city.set(q, { x: 0, z: 0, w: 1e-4, d: 1e-4, h: 1e-4 }); continue; }
      const c = P.view === "h" ? ramp(clamp(b.h / 110, 0, 1), "heat") : TYC[b.t]; city.set(q, { x: -W / 2 + (b.x + b.w / 2) * sH, z: -D / 2 + (b.y + b.d / 2) * sH, w: b.w * sH, d: b.d * sH, h: b.h * sH, c }); }
  }
  function paint() {
    const c = S.oc, Wc = S.ov.width, s = Wc / EXT, v = P.view; c.fillStyle = "#d6d3d1"; c.fillRect(0, 0, Wc, Wc);
    c.fillStyle = "#4b5563"; for (const [a, b] of streets.xs) c.fillRect(a * s, 0, (b - a) * s, Wc); for (const [a, b] of streets.ys) c.fillRect(0, a * s, Wc, (b - a) * s);
    if (v === "svf" || v === "sh") { const im = cellImg(NS, NS, (k) => { const q = svfG[k]; if (!(q === q)) return null;
        if (v === "sh") return shG[k] ? [55, 65, 120, 210] : [253, 224, 120, 200]; const t = clamp((q - 0.3) / 0.7, 0, 1), r = GK.cmap("viridis", t); return [r[0], r[1], r[2], 225]; }, "c3"); blit(c, im, 0, 0, Wc, Wc); }
    else if (v === "lf") { for (let k = 0; k < NT * NT; k++) { const t = clamp(lf[k] / 0.6, 0, 1); c.fillStyle = ramp(t, "heat") + "b0"; c.fillRect((k % NT) * TL * s, ((k / NT) | 0) * TL * s, TL * s - 1, TL * s - 1); }
      const a = +P.wdir * D2R; c.strokeStyle = "#0f172a"; c.lineWidth = 3; for (let q = 0; q < 3; q++) { const cx = Wc * (0.25 + 0.25 * q), cy = Wc / 2, ux = -Math.sin(a), uy = Math.cos(a);
        KIT.arrow(c, cx - ux * 50, cy - uy * 50, cx + ux * 50, cy + uy * 50, { c: "#0f172a", w: 4 }); } }
    S.T.overlay(S.ov); place(); board();
  }
  function board() {
    const c = S.B.ctx, W = S.B.cw, H = S.B.ch, f = pp || {}; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); head(c, W, "Гудамжны түвшний шинжилгээ", SCN[P.scen]);
    const cx = 200, cy = 250, r = 165; const g0 = c.createRadialGradient(cx, cy, 10, cx, cy, r); g0.addColorStop(0, "#e0f2fe"); g0.addColorStop(1, "#60a5fa"); c.fillStyle = g0; c.beginPath(); c.arc(cx, cy, r, 0, TAU);
      c.fill();
    if (fish.length) { c.beginPath(); fish.forEach((b, q) => { const a = q * TAU / 72, rr = r * (1 - b / (Math.PI / 2)), x = cx + Math.sin(a) * rr, y = cy - Math.cos(a) * rr; if (q) c.lineTo(x, y); else c.moveTo(x, y);
      });
      c.closePath(); c.arc(cx, cy, r, 0, TAU, true); c.fillStyle = "#334155"; c.fill("evenodd"); }
    c.strokeStyle = "#f59e0b"; c.setLineDash([5, 5]); c.lineWidth = 2; c.beginPath(); let first = true;
    for (let hr = 4; hr <= 20; hr += 0.25) { const sp = sun(LAT, SEA[P.sea][1], hr, 0, 0); if (sp.alt <= 0) { first = true; continue; } const rr = r * (1 - sp.alt / 90), a = sp.az * D2R, x = cx + Math.sin(a) * rr,
      y = cy - Math.cos(a) * rr;
      if (first) c.moveTo(x, y); else c.lineTo(x, y); first = false; } c.stroke(); c.setLineDash([]);
    if (sm.sun && sm.sun.alt > 0) { const rr = r * (1 - sm.sun.alt / 90), a = sm.sun.az * D2R; c.fillStyle = "#facc15"; c.beginPath(); c.arc(cx + Math.sin(a) * rr, cy - Math.cos(a) * rr, 11, 0, TAU); c.fill(); }
    c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
    [["Х", 0], ["З", 90], ["Ө", 180], ["Б", 270]].forEach(([t, a]) => tx(c, t, cx + Math.sin(a * D2R) * (r + 18), cy - Math.cos(a * D2R) * (r + 18), { s: 20, w: 800, c: "#0f172a", a: "center" }));
    tx(c, "Загасны нүдэн зураг (тэнгэрийн харагдац)", cx, 446, { s: 17, w: 700, c: "#475569", a: "center", max: 380 });
    const L0 = [[`SVF (цэг): ${nf(f.svf, 2)}`, "#0f172a", 800], [`H/W: ${nf(f.hw, 2)} — ${cls(f.hw)}`, "#0f172a", 800], [`Гудамж: ${f.dir || "—"}, өргөн ${nf(f.W, 0)} м, хананы H ${nf(f.H, 1)} м`, "#334155"],
      [`Үдийн нар (${SEA[P.sea][0].split(" (")[0]}): ${nf(sm.sun?.alt, 1)}° · цэг ${f.onB ? "—" : f.shd ? "сүүдэрт" : "наранд"}`, "#334155"], null,
      [`Гудамжны дундаж SVF: ${nf(sm.svfS, 2)}`, "#1d4ed8", 700], [`Сүүдэртэй гудамж (12 цаг): ${pc(sm.shS, 0)} %`, "#1d4ed8", 700],
      [`λf (салхи ${P.wdir}°-аас): дундаж ${nf(sm.lf, 2)}, > 0.35 хавтан ${pc(sm.lfBad, 0)} %`, "#1d4ed8", 700], [`Барилгын жигнэсэн дундаж өндөр ${nf(sm.hMean, 1)} м, хамгийн өндөр ${nf(sm.hMax, 0)} м`, "#334155"]];
    lines(c, L0, 410, 92, W - 430, 37, 21);
    const by = H - 30, bh = 200, x0 = 24, w0 = 610; tx(c, "Skyline (өмнөөс харахад), м", x0, by - bh - 22, { s: 18, w: 700, c: "#475569" });
    c.fillStyle = "#cbd5e1"; c.fillRect(x0, by - bh, w0, bh); c.fillStyle = "#1e293b"; c.beginPath(); c.moveTo(x0, by);
    for (let i = 0; i < n; i++) { let m = 0; for (let j = 0; j < n; j++) m = Math.max(m, dsm[j * n + i]); const y = by - clamp(m / 130, 0, 1) * bh; c.lineTo(x0 + i * w0 / n, y); c.lineTo(x0 + (i + 1) * w0 / n, y); }
    c.lineTo(x0 + w0, by); c.closePath(); c.fill();
    const hb = [0, 10, 20, 30, 45, 60, 90, 130], cnt = new Array(hb.length - 1).fill(0); for (const h of sm.hs || []) { const q = GK.classOf(h, hb); if (q >= 0) cnt[q]++; }
    const mx = Math.max(1, ...cnt), hx0 = 670, hw = 330; tx(c, "Барилгын өндөр, тоо", hx0, by - bh - 22, { s: 18, w: 700, c: "#475569" });
    cnt.forEach((v, q) => { const bw = hw / cnt.length, hh = v / mx * (bh - 30); c.fillStyle = ramp(q / (cnt.length - 1), "heat"); c.fillRect(hx0 + q * bw + 3, by - hh, bw - 6, hh);
      tx(c, String(hb[q]), hx0 + q * bw + bw / 2, by + 14, { s: 14, w: 600, c: "#475569", a: "center" }); tx(c, String(v), hx0 + q * bw + bw / 2, by - hh - 12, { s: 15, w: 800, c: "#0f172a", a: "center" }); });
    S.B.dirty();
  }
  function rebuild() { scen(); analyze(); paint(); }
  function build() {
    gen(); const g = grid(n + 1, n + 1, 0, CS);
    if (!S) { S = stage(X, K, G, g, { pick: onPick, tag: "Гудамж — дарж хэмжих цэг сонгоно", title: "Гудамжны шинжилгээ" });
      city = G.city(Array.from({ length: NB }, () => ({ x: 0, z: 0, w: 1e-4, d: 1e-4, h: 1e-4 })), { parent: S.T.g }); city.g.position.y = S.T.yOf(0) - 0.005;
      X.tag(city.g.children[0], "Барилга — дарж хэмжих цэг сонгоно", onPick); mk = S.T.mark(0, 0, "#dc2626", 1.2); const np = G.low ? 140 : 360; parts = G.parts(np, { size: 0.07, color: "#38bdf8", parent: S.T.g });
      parts.st = Array.from({ length: np }, (_, q) => [((q * 0.618) % 1) * EXT, ((q * 0.382 + 0.1) % 1) * EXT, 0.4 + (q % 5) * 0.12]); }
    rebuild();
  }
  function onPick() { const c = S.cellAt(n); if (!c) return; X.setParam("px", Math.round(c[0] / (n - 1) * 100)); X.setParam("py", Math.round(c[1] / (n - 1) * 100)); probe(); board(); X.step(1); }
  function score() {
    const L0 = st.log, sv = L0.filter((r) => r[3] >= 0).map((r) => r[3]), hw = L0.filter((r) => r[3] >= 0 && r[4] >= 0), r = hw.length >= 4 ? BIZ.corr(hw.map((q) => q[3]), hw.map((q) => q[4])) : NaN;
    const scs = new Set(L0.map((q) => q[0])), wd = new Set(L0.map((q) => q[9])), ss = new Set(L0.map((q) => q[8]));
    const c1 = L0.length >= 4, c2 = sv.length && Math.min(...sv) < 0.6 && Math.max(...sv) > 0.8, c3 = r <= -0.4, c4 = scs.has("base") && scs.has("tower"), c5 = scs.has("vent") || wd.size >= 2, c6 = ss.has("w") &&
      ss.has("s");
    const sc = (c1 ? 15 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 20 : 0), mean = (f) => { const a = L0.filter(f).map((q) => q[6]); return a.length ? a.reduce((x, y) => x + y,
      0) / a.length : NaN; };
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 4-өөс олон цэг бүртгэсэн: ${L0.length} (15)<br>${ok(c2)} SVF-ийн муж: ${sv.length ? nf(Math.min(...sv), 2) + " …" +
      " " + nf(Math.max(...sv), 2) : "—"} (< 0.6 ба > 0.8, 15)` +
      `<br>${ok(c3)} SVF ба H/W сөрөг хамааралтай: r = ${nf(r, 2)} (≤ −0.4, 20; онол: хязгааргүй хавцлын төвд SVF = cos(arctan(2H/W)))` +
      `<br>${ok(c4)} Одоогийн ба цамхагтай хувилбарыг харьцуулсан (15)<br>${ok(c5)} Салхины чиглэл/коридорын нөлөөг туршсан (15)` +
      `<br>${ok(c6)} Өвлийн ба зуны туйлын үдийн сүүдрийг харьцуулсан (20)` + (c6 ? ` — гудамжны сүүдэр: өвөл ${nf(mean((q) => q[8] === "w") * 100, 0)} %, зун ${nf(mean((q) => q[8] === "s") * 100, 0)} %` : "") +
      `<br>Сургамж: H/W > 1 гүн хавцалд SVF бага — шөнийн дулаан алдагдал удааширч дулааны арал, агаарын бохирдол хуримтлагдана; өвөл үд дунд ч гудамж сүүдэрт.`);
    X.step(5);
  }
  return {
    title: "Хотын 3D бүтэц: тэнгэрийн харагдац (SVF), гудамжны хавцал, сүүдэр, салхи",
    goal: "Дүүргийн 3D загвар (DSM 5 м)-аас гудамжны цэг бүрийн <b>тэнгэр харагдах хүчин зүйл (SVF)</b>, <b>H/W</b> харьцаа, туйлын өдрийн үдийн <b>сүүдэр</b>, салхины <b>урд талын талбайн индекс λf</b>-ийг хэмжиж; " +
      "барилгын өндрийн тархалт, skyline-ыг уншин, цамхаг нэмэх ба салхины коридор нээх хувилбарын нөлөөг харьцуулах.",
    kit: ["Зохиомол дүүрэг 480 × 480 м, ≈ 150 барилга", "DSM 96 × 96 нүд (5 м)", "Загасны нүдэн зураг (72 чиглэлийн тэнгэрийн хаяа)", "Нарны байрлал (NOAA), өргөрөг 47.9°", "λf хавтан 60 × 60 м", "Салхины бөөмс"],
    theory: "<b>SVF</b> = 1 − (1/n)Σ sin²β<sub>i</sub> — β<sub>i</sub> нь i чиглэлийн тэнгэрийн хаяаны өндрийн өнцөг (энд n = 16/72, 1.5 м өндрөөс). Задгай талбай 1, гүн хавцал < 0.5.<br>" +
      "<b>Гудамжны хавцал:</b> H/W (цэгээс ±60 м-т гудамжийг хүрээлсэн барилгын дундаж өндөр / гудамжны өргөн); хязгааргүй хавцлын төвд SVF = cos(arctan(2H/W)) (Оук). H/W < 0.5 задгай, 0.5–1 дунд, > 1 гүн.<br>" +
      "<b>Сүүдэр:</b> нарны чиглэлийн тэнгэрийн хаяа β<sub>☉</sub> > нарны өндөр h бол сүүдэрт; 47.9°-т үдийн h ≈ 90° − φ ± 23.44°: өвөл ≈ 18.7°, зун ≈ 65.5°.<br>" +
      "<b>λf</b> = Σ(H·салхинд перпендикуляр өргөн)/хавтангийн талбай — λf > 0.35 бол агаар солилцоо муу (<b>сургалтын утга</b>); салхины коридор нь λf бага зурвас.<br>" +
      "Дүүрэг, барилга бүгд зохиомол; дүүргийн хилээс гадна задгай гэж үзнэ.",
    safety: "Хээрээр SVF хэмжихдээ (загасны нүдэн линзтэй камер) замын хөдөлгөөнгүй явган хүний зам, талбайд зогсож, гудамж хөндлөн гарахдаа гэрлэн дохиог мөрдөнө. Өвөл мөстэй, сүүдэртэй " +
      "гудамжинд хальтрахаас болгоомжил.",
    steps: ["Гудамж, хашаа, задгай талбай дээр дарж (эсвэл X, Y гулсуураар) цэг сонгоно; загасны нүдэн зураг ба SVF-ийг уншина.", "Нарийн ба өргөн гудамжинд H/W-г хэмжиж «Хэмжилт бүртгэх» — ≥ 4 цэг.",
      "«Өндөр барилга нэмэх» хувилбарт ижил цэгүүдийг дахин хэмжинэ.", "Салхины чиглэлийг сольж λf ба «Салхины коридор нээх»-ийг харьцуулна.", "Өвлийн ба зуны туйлын үдийн сүүдрийг бүртгэнэ.", "«Дүгнэлт»."],
    params: [
      { k: "scen", n: "Хувилбар", opts: SK.map((k) => [k, SCN[k]]), v: "base" },
      { k: "view", n: "Зураглал", opts: VK.map((k) => [k, VW[k]]), v: "svf" },
      { k: "sea", n: "Өдөр (12 цаг)", opts: SEK.map((k) => [k, SEA[k][0]]), v: "w" },
      { k: "wdir", n: "Салхины чиглэл (хаанаас)", u: "°", min: 0, max: 345, step: 15, v: 315 },
      { k: "px", n: "Цэг: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "py", n: "Цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 50 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ дүүрэг", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "H/W", y: "SVF", type: "scatter", xr: [0, 3], yr: [0, 1], series: [{ n: "Хэмжсэн цэг", c: "#dc2626" }, { n: "Онол: cos(arctan(2H/W))", c: "#94a3b8" }] },
    cols: ["Хувилбар", "Цэг (X, Y)", "SVF", "H/W", "Өргөн, м", "Сүүдэртэй гудамж, %", "λf", "Өдөр"],
    view: sview(K),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); X.plotClear(); build(); X.plotSet(1, Array.from({ length: 31 }, (_, q) => [q * 0.1, +Math.cos(Math.atan(2 * q * 0.1)).toFixed(4)])); },
    onParam(k) {
      if (k === "scen" || (k === "wdir" && P.scen === "vent")) { rebuild(); X.step(k === "scen" ? 2 : 3); }
      else if (k === "wdir" || k === "sea") { analyze(); paint(); X.step(k === "sea" ? 4 : 3); }
      else if (k === "view") paint();
      else if (k === "px" || k === "py") { probe(); board(); X.step(0); }
    },
    onAction(k) {
      if (k === "rec") { const f = pp; X.row([SCN[P.scen].split(" (")[0], `${P.px}, ${P.py}`, nf(f.svf, 2), nf(f.hw, 2), nf(f.W, 0), pc(sm.shS, 0), nf(sm.lf, 2), SEA[P.sea][0].split(" (")[0]]);
        st.log.push([P.scen, +P.px, +P.py, Number.isFinite(f.svf) ? +f.svf.toFixed(4) : -1, Number.isFinite(f.hw) ? +f.hw.toFixed(4) : -1, Number.isFinite(f.W) ? f.W : -1, +sm.shS.toFixed(4) || 0, +sm.lf.toFixed(4) ||
          0, P.sea, +P.wdir]);
        if (st.log.length > 40) st.log.shift(); X.plotSet(0, st.log.filter((r) => r[3] >= 0 && r[4] >= 0).map((r) => [r[4], r[3]])); X.step(1); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ зохиомол дүүрэг"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      if (!parts) return; const on = P.view === "lf"; parts.g.visible = on; if (!on) return; dt = clamp(dt, 0, 0.05);
      const a = +P.wdir * D2R, ux = -Math.sin(a), uy = Math.cos(a), sH = S.T.sH, y0 = S.T.yOf(0);
      parts.st.forEach((p, q) => { const ti = clamp(Math.floor(p[0] / TL), 0, NT - 1), tj = clamp(Math.floor(p[1] / TL), 0, NT - 1), ins = dsm[clamp((p[1] / CS) | 0, 0, n - 1) * n + clamp((p[0] / CS) | 0, 0,
        n - 1)] > p[2] * 20;
        const v = 60 * Math.exp(-3 * lf[tj * NT + ti]) * (ins ? 0.15 : 1); p[0] += ux * v * dt; p[1] += uy * v * dt;
        if (p[0] < 0 || p[1] < 0 || p[0] > EXT || p[1] > EXT) { const t = ((q * 0.618 + p[2] * 3.1) % 1) * EXT; if (Math.abs(ux) > Math.abs(uy)) { p[0] = ux > 0 ? 0 : EXT; p[1] = t; } else { p[1] = uy > 0 ? 0 : EXT;
          p[0] = t; } }
        parts.set(q, -S.T.W / 2 + p[0] * sH, y0 + p[2] * 0.35, -S.T.D / 2 + p[1] * sH); });
      parts.flush();
    },
    read: () => [["SVF (цэг)", nf(pp?.svf, 2)], ["H/W (цэг)", nf(pp?.hw, 2)], ["Гудамжны өргөн", nf(pp?.W, 0), "м"], ["Гудамжны дундаж SVF", nf(sm.svfS, 2)], ["Сүүдэртэй гудамж (12 цаг)", pc(sm.shS, 0), "%"],
      ["λf дундаж", nf(sm.lf, 2)], ["Барилгын дундаж өндөр", nf(sm.hMean, 1), "м"], ["Барилгын эзлэх хувь", pc(sm.bcr, 0), "%"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 10).map((r) => [oneOf(r[0], SK, "base"), num(r[1], 0, 100, 0), num(r[2], 0, 100, 0), num(r[3], -1, 1, -1), num(r[4], -1, 99, -1),
        num(r[5], -1, 200, -1), num(r[6], 0, 1, 0), num(r[7], 0, 10, 0), oneOf(r[8], SEK, "w"), num(r[9], 0, 345, 0)]);
      X.plotSet(0, st.log.filter((r) => r[3] >= 0 && r[4] >= 0).map((r) => [r[4], r[3]]));
      if (sd !== st.seed) { st.seed = sd; build(); } else rebuild();
    },
    dispose() { },
  };
};

/* ======================= dens — нягтралын градиент ба барилгажилтын нягтшил ======================= */
M.dens = (X, K, B, G) => {
  const YR = { 1990: 0, 2005: 0.5, 2020: 1 }, YK = ["1990", "2005", "2020"], STR = { mono: "Моно төвт", poly: "Поли төвт (дэд төвтэй)" }, SK = Object.keys(STR);
  const VW = { pop: "Хүн амын нягт, хүн/га", far: "FAR (давхрын талбайн коэф.)", bcr: "Барилгын эзлэх хувь (BCR)", lu: "Газар ашиглалт" }, VK = Object.keys(VW);
  const BS = 3, NB = NC / BS, SITE = BS * BS * CA, DU = 60, PH = 3.6; // хороолол 3 × 3 нүд (450 м, 20.25 га); орон сууц 60 м², өрх 3.6 хүн (сургалтын утга)
  const st = { seed: seed0(), log: [] };
  const P = X.p; let C = null, S = null, Ib = null, bk = [], Tr = null, blk = [], sm = {}, sel = 0, ln = null;
  const lbl = X.label("", [0, 0, 0], { cls: "hot" });
  function blocks() {
    blk = []; const n = C.n;
    for (let bj = 0; bj < NB; bj++) for (let bi = 0; bi < NB; bi++) { let fp = 0, fa = 0, du = 0, pp = 0; const cnt = new Array(7).fill(0);
      for (let j = bj * BS; j < bj * BS + BS; j++) for (let i = bi * BS; i < bi * BS + BS; i++) { const k = j * n + i, u = C.lu[k], a = C.fl[k] * C.bcr[k] * CA; cnt[u]++; fp += C.bcr[k] * CA; fa += a; pp += C.pop[k];
        du += u === RES ? a * 0.75 / DU : u === COM ? a * 0.1 / DU : u === GER ? CA / 650 : 0; }
      let dm = 0; for (let u = 1; u < 7; u++) if (cnt[u] > cnt[dm]) dm = u;
      blk.push({ bcr: fp / SITE, far: fa / SITE, du: du / (SITE / 1e4), pp: pp / (SITE / 1e4), lu: dm, L: fp > 0 ? fa / fp : 0, osr: fa > 0 ? (1 - fp / SITE) / (fa / SITE) : NaN }); }
  }
  function gradient() {
    const n = C.n, dr = +P.dr, nr = Math.ceil(4.2 / dr), ps = new Float64Array(nr), ar = new Float64Array(nr), xs = [], ys = [], X2 = [];
    for (let k = 0; k < n * n; k++) { if (C.lu[k] === WAT) continue; const r = C.d0[k] / 1000, q = Math.floor(r / dr); if (q < nr) { ps[q] += C.pop[k]; ar[q] += CA / 1e4; }
      if (C.pop[k] > 0) { xs.push(r); X2.push([r, C.dsub[k] / 1000]); ys.push(Math.log(C.pop[k] / (CA / 1e4))); } }
    const ring = []; for (let q = 0; q < nr; q++) if (ar[q] > 0) ring.push([(q + 0.5) * dr, ps[q] / ar[q]]);
    const rp = ring.filter((r) => r[1] > 0.5), f = BIZ.ols(rp.map((r) => r[0]), rp.map((r) => Math.log(r[1]))), fm = BIZ.ols(xs, ys), fp = BIZ.ols(X2, ys);
    let tp = 0, ta = 0; for (let k = 0; k < n * n; k++) { if (C.lu[k] === WAT) continue; tp += C.pop[k]; if (C.pop[k] > 0 || C.fl[k] > 0) ta += CA / 1e4; }
    sm = { ring, D0: f.ok ? Math.exp(f.b[0]) : NaN, b: f.ok ? -f.b[1] : NaN, r2: f.ok ? f.r2 : NaN, r2m: fm.ok ? fm.r2 : NaN, r2p: fp.ok ? fp.r2 : NaN, bs: fp.ok ? -fp.b[2] : NaN, pop: tp, gross: ta ? tp / ta : NaN };
  }
  const colOf = (k) => { const v = P.view; if (v === "lu") return LU[C.lu[k]][1]; return C.lu[k] === GER ? "#d6b98c" : C.lu[k] === IND ? "#b8b2c9" : "#cbd5e1"; };
  function paint() {
    const n = C.n, c = S.oc, W = S.ov.width, v = P.view;
    const im = cellImg(n, n, (k) => { if (C.lu[k] === WAT) return [59, 130, 196]; if (v === "lu") return LUR[C.lu[k]]; const d = C.pop[k] / (CA / 1e4), fa = C.fl[k] * C.bcr[k];
      const t = v === "pop" ? Math.sqrt(clamp(d / 900, 0, 1)) : v === "far" ? clamp(fa / 4, 0, 1) : clamp(C.bcr[k] / 0.65, 0, 1); if (t <= 0.001) return C.lu[k] === GRN ? [170, 210, 160] : [235, 232, 222];
        return rgb(ramp(t, "heat")); }, "dn");
    blit(c, im, 0, 0, W, W); drawRoads(c, C, W / n, "rgba(30,41,59,.45)", 1.5); c.strokeStyle = "rgba(15,23,42,.35)"; c.lineWidth = 1;
    for (let q = 0; q <= n; q += BS) { c.beginPath(); c.moveTo(q * W / n, 0); c.lineTo(q * W / n, W); c.moveTo(0, q * W / n); c.lineTo(W, q * W / n); c.stroke(); }
    S.T.overlay(S.ov); paintCity(Ib, bk, colOf); select(); board(); chart();
  }
  function select() {
    sel = clamp(Math.floor(+P.py / 100 * NB - 1e-9), 0, NB - 1) * NB + clamp(Math.floor(+P.px / 100 * NB - 1e-9), 0, NB - 1); const bi = sel % NB, bj = (sel / NB) | 0, b = blk[sel];
    const pts = [[bi * BS, bj * BS], [bi * BS + BS, bj * BS], [bi * BS + BS, bj * BS + BS], [bi * BS, bj * BS + BS], [bi * BS, bj * BS]];
    if (ln) ln.set(pts); else ln = S.T.line(pts, "#facc15", { max: 8, r: 0.025, glow: true, lift: 0.06 });
    lbl.pos = S.wp(S.at(bi * BS + 1, bj * BS + 1, C.n), 0.5); lbl.set(`FAR ${nf(b.far, 2)} · ${nf(b.pp, 0)} хүн/га`);
  }
  function board() {
    const c = S.B.ctx, W = S.B.cw, H = S.B.ch, b = blk[sel]; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); head(c, W, "Spacematrix: GSI (BCR) × FSI (FAR)", `${P.yr} он · ${STR[P.struct]}`);
    const x0 = 80, y0 = 80, w = 470, h = 470, FY = 8, gx = (v) => x0 + clamp(v / 0.7, 0, 1) * w, gy = (v) => y0 + h - clamp(v / FY, 0, 1) * h;
    c.fillStyle = "#ffffff"; c.fillRect(x0, y0, w, h); c.strokeStyle = "#cbd5e1"; c.strokeRect(x0, y0, w, h);
    for (const Lf of [1, 2, 4, 8, 16, 32]) { c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(gx(0), gy(0)); const xe = Math.min(0.7, FY / Lf); c.lineTo(gx(xe), gy(xe * Lf)); c.stroke();
      tx(c, `${Lf} давхар`, gx(xe) - (xe < 0.7 ? 8 : 4), gy(xe * Lf) + (xe < 0.7 ? 14 : -12), { s: 15, w: 600, c: "#94a3b8", a: "right" }); }
    for (const q of blk) { c.fillStyle = LU[q.lu][1]; c.beginPath(); c.arc(gx(q.bcr), gy(q.far), 6, 0, TAU); c.fill(); }
    c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.beginPath(); c.arc(gx(b.bcr), gy(b.far), 13, 0, TAU); c.stroke();
    for (const t of [0, 0.2, 0.4, 0.6]) tx(c, nf(t, 1), gx(t), y0 + h + 16, { s: 16, w: 600, c: "#475569", a: "center" });
    for (const t of [0, 2, 4, 6, 8]) tx(c, String(t), x0 - 10, gy(t), { s: 16, w: 600, c: "#475569", a: "right" });
    tx(c, "GSI = BCR", x0 + w / 2, y0 + h + 42, { s: 18, w: 700, c: "#334155", a: "center" }); tx(c, "FSI", x0 - 46, y0 + 10, { s: 18, w: 700, c: "#334155" });
    const L0 = [["Сонгосон хороолол (20.25 га)", "#0f172a", 800], [`Давамгай: ${LUS[b.lu]}`, LU[b.lu][1] === "#e9d68a" ? "#a16207" : LU[b.lu][1], 700], [`BCR ${pc(b.bcr, 1)} % · FAR ${nf(b.far, 2)}`, "#0f172a", 700],
      [`Дундаж давхар L = ${nf(b.L, 1)} · OSR ${nf(b.osr, 2)}`, "#334155"], [`Орон сууц ${nf(b.du, 0)}/га · ${nf(b.pp, 0)} хүн/га`, "#334155"], null,
      ["Кларкийн загвар D(r) = D₀·e^(−br)", "#1d4ed8", 800], [`D₀ = ${nf(sm.D0, 0)} хүн/га, b = ${nf(sm.b, 3)} 1/км`, "#0f172a", 700], [`R² (цагираг) = ${nf(sm.r2, 2)}`, "#334155"],
      [`Нүдээр: моно R² ${nf(sm.r2m, 2)} · поли R² ${nf(sm.r2p, 2)}`, "#334155"], [`Хотын нийт хүн ам ≈ ${nfi(sm.pop)}`, "#334155"]];
    lines(c, L0, 590, 92, W - 610, 36, 20);
    swatch(c, [0, 1, 2, 3, 4, 6].map((u) => [LUS[u], LU[u][1]]), 30, H - 120, W - 60, 17, 6);
    tx(c, "FSI = GSI × L (давхар) · OSR = (1 − GSI)/FSI — задгай талбай / давхрын талбай", 30, H - 70, { s: 17, w: 600, c: "#64748b", max: W - 60 });
    S.B.dirty();
  }
  function chart() { X.plotSet(0, sm.ring.map(([r, d]) => [+r.toFixed(3), +d.toFixed(2)])); X.plotSet(1, Number.isFinite(sm.D0) ? Array.from({ length: 22 }, (_, q) => [q * 0.2,
    +(sm.D0 * Math.exp(-sm.b * q * 0.2)).toFixed(2)]) : []); }
  function build() {
    C = genCity(st.seed, { t: YR[P.yr], poly: P.struct === "poly" ? 1 : 0 }); const g = cityGround(C, st.seed);
    if (!S) { S = stage(X, K, G, g, { pick: onPick, tag: "Хот — дарж хороолол сонгоно", title: "Spacematrix" }); Ib = mkBld(K, S.T, NC * NC + 1200); X.tag(Ib.mesh, "Барилга — дарж хороолол сонгоно", onPick);
      Tr = G.trees(G.low ? 300 : 700, { kind: "broad", parent: S.T.g }); }
    else S.T.set(g, { rebase: true });
    bk = putCity(S, Ib, C, colOf); putTrees(S, Tr, C, G.low ? 2 : 1); blocks(); gradient(); paint();
  }
  function onPick() { const c = S.cellAt(C.n); if (!c) return; X.setParam("px", Math.round((Math.floor(c[0] / BS) + 0.5) / NB * 100)); X.setParam("py", Math.round((Math.floor(c[1] / BS) + 0.5) / NB * 100)); select();
    board(); X.step(0); }
  function score() {
    const L0 = st.log, fars = L0.map((r) => r[4]), c1 = L0.length >= 4, c2 = fars.some((v) => v < 0.3) && fars.some((v) => v > 1.5), c3 = L0.some((r) => r[8] >= 0.5);
    const lp = L0.filter((r) => r[1] === "poly"), lm = L0.filter((r) => r[1] === "mono"), c4 = lp.length > 0 && lm.length > 0 && lp.some((r) => r[10] > r[9] + 0.02);
    const byY = {}; for (const r of L0) if (r[1] === "mono" || !byY[r[0]]) byY[r[0]] = r[7]; const ys = Object.keys(byY).sort(), c5 = ys.length >= 2 && byY[ys[ys.length - 1]] < byY[ys[0]];
    const c6 = new Set(L0.map((r) => r[11])).size >= 2, sc = (c1 ? 15 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0) + (c6 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 4-өөс олон хороолол хэмжсэн: ${L0.length} (15)<br>${ok(c2)} Гэр хороолол (FAR < 0.3) ба орон сууцны (FAR > 1.5) хороолол хоёуланг хэмжсэн (15)` +
      `<br>${ok(c3)} Кларкийн загварын R² ≥ 0.5 (20)<br>${ok(c4)} Моно ба поли төвт хотыг харьцуулж, поли хотод 2 хувьсагчтай загвар илүү тохирсон (20)` +
      `<br>${ok(c5)} Он цагаар градиент b буурсан (хавтгайрсан)${ys.length >= 2 ? `: ${ys.map((y) => `${y} — ${nf(byY[y], 3)}`).join(", ")} 1/км` : ""} (20)<br>${ok(c6)} Цагирагийн өргөнийг өөрчилсөн (10)` +
      `<br>Сургамж: төвд худалдаа давамгайлж оршин суугч цөөн тул «нягтын тогоо» үүснэ; гэр хорооллын FAR ≈ 0.1–0.2 боловч хот тэлэхийн хэрээр b буурч, нягт хавтгайрна.`);
    X.step(5);
  }
  return {
    title: "Барилгажилтын нягтшил ба хүн амын нягтын градиент (Кларк)",
    goal: "Хороолол бүрийн <b>барилгын эзлэх хувь (BCR)</b>, <b>давхрын талбайн коэффициент (FAR)</b>, нэг га-д ногдох <b>орон сууц, хүн ам</b>-ыг хэмжиж Spacematrix дээр байршуулах; " +
      "хотын төвөөс зайгаар нягтын <b>Кларкийн экспоненциал загвар</b> D(r) = D₀·e<sup>−br</sup>-ийг байгуулж, моно ба поли төвт хот, он цагийн өөрчлөлтийг харьцуулах.",
    kit: ["Зохиомол хот 7.2 × 7.2 км, 256 хороолол (20.25 га)", "Барилгын давхар, ул мөр, хүн ам (нэгж талбараар)", "Spacematrix (GSI × FSI)", "Цагирагийн нягт, OLS регресс", "3D хотын загвар"],
    theory: "<b>BCR (GSI)</b> = барилгын ул мөрийн талбай / талбай; <b>FAR (FSI)</b> = нийт давхрын талбай / талбай; дундаж давхар L = FAR/BCR; <b>OSR</b> = (1 − BCR)/FAR.<br>" +
      "<b>Орон сууц/га</b> = орон сууцны давхрын талбай / 60 м²; гэр хороололд нэг хашаа ≈ 650 м². <b>Хүн/га</b> — нийт (gross) нягт.<br>" +
      "<b>Кларк (1951):</b> D(r) = D₀·e<sup>−br</sup> → ln D = ln D₀ − b·r (OLS). b — нягтын градиент: тээвэр сайжирч, хот тэлэхэд буурна (хавтгайрна).<br>" +
      "<b>Поли төвт:</b> ln D = a − b₁r<sub>төв</sub> − b₂r<sub>дэд төв</sub> — дэд төвтэй хотод R² нэмэгдэнэ.<br>" +
      "Орон сууцны хэмжээ, өрхийн хүн, хот бүгд — <b>сургалтын утга</b>.",
    safety: "Компьютерийн ажил. Хээрээр хороолол тоолоход орцонд зөвшөөрөлгүй бүү ор, оршин суугчдын хувийн мэдээллийг бүү цуглуул; хүн амын тоог статистикийн нэгтгэсэн мэдээллээс авна.",
    steps: ["Хот дээр дарж (эсвэл гулсуураар) хороолол сонгоно — BCR, FAR, орон сууц/га, хүн/га-г уншина.", "Гэр хороолол, орон сууцны, төвийн хорооллыг хэмжиж «Хэмжилт бүртгэх» — ≥ 4.",
      "Хүн амын нягтын графикаас Кларкийн D₀, b, R²-г уншина; цагирагийн өргөнийг сольж үзнэ.", "Бүтцийг моно ↔ поли болгож R²-г харьцуулна.", "1990 → 2005 → 2020 онд b хэрхэн өөрчлөгдөхийг бүртгэнэ.", "«Дүгнэлт»."],
    params: [
      { k: "yr", n: "Он", opts: YK.map((y) => [y, y]), v: "2020" },
      { k: "struct", n: "Хотын бүтэц", opts: SK.map((k) => [k, STR[k]]), v: "poly" },
      { k: "view", n: "Зураглал", opts: VK.map((k) => [k, VW[k]]), v: "pop" },
      { k: "dr", n: "Цагирагийн өргөн", opts: [["0.25", "0.25 км"], ["0.5", "0.5 км"], ["1", "1 км"]], v: "0.5" },
      { k: "px", n: "Хороолол: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "py", n: "Хороолол: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 50 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ хот", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Төвөөс зай, км", y: "Нягт, хүн/га", type: "both", series: [{ n: "Цагирагийн нягт", c: "#dc2626" }, { n: "Кларк D₀·e^(−br)", c: "#2563eb" }] },
    cols: ["Он", "Бүтэц", "Хороолол", "BCR, %", "FAR", "Орон сууц/га", "Хүн/га", "b, 1/км", "R² моно / поли"],
    view: sview(K),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "yr" || k === "struct") { build(); X.step(k === "yr" ? 4 : 3); }
      else if (k === "dr") { gradient(); board(); chart(); X.step(2); }
      else if (k === "view") paint();
      else { select(); board(); X.step(0); }
    },
    onAction(k) {
      if (k === "rec") { const b = blk[sel]; X.row([P.yr, STR[P.struct].split(" (")[0], `${sel % NB + 1}-${((sel / NB) | 0) + 1} ${LUS[b.lu]}`, pc(b.bcr, 1), nf(b.far, 2), nf(b.du, 0), nf(b.pp, 0), nf(sm.b, 3),
        `${nf(sm.r2m, 2)} / ${nf(sm.r2p, 2)}`]);
        const f4 = (v) => (Number.isFinite(v) ? +v.toFixed(4) : 0);
        st.log.push([P.yr, P.struct, sel, f4(b.bcr), f4(b.far), f4(b.du), f4(b.pp), f4(sm.b), f4(sm.r2), f4(sm.r2m), f4(sm.r2p), P.dr]); if (st.log.length > 40) st.log.shift(); X.step(1); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ зохиомол хот"); }
      else if (k === "chk") score();
    },
    read: () => { const b = blk[sel] || {}; return [["BCR (хороолол)", pc(b.bcr, 1), "%"], ["FAR (хороолол)", nf(b.far, 2)], ["Орон сууц", nf(b.du, 0), "/га"], ["Хүн ам", nf(b.pp, 0), "хүн/га"],
      ["Кларк D₀", nf(sm.D0, 0), "хүн/га"], ["Градиент b", nf(sm.b, 3), "1/км"], ["R² (цагираг)", nf(sm.r2, 2)], ["R² моно / поли (нүд)", `${nf(sm.r2m, 2)} / ${nf(sm.r2p, 2)}`]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 12).map((r) => [oneOf(r[0], YK, "2020"), oneOf(r[1], SK, "poly"), Math.round(num(r[2], 0, NB * NB - 1, 0)),
        ...r.slice(3, 11).map((v) => num(v, -100, 1e5, 0)), oneOf(r[11], ["0.25", "0.5", "1"], "0.5")]);
      if (sd !== st.seed) { st.seed = sd; build(); } else paint();
    },
    dispose() { CITY.clear(); },
  };
};

/* ======================= green — ногоон байгууламжийн хүртээмж ======================= */
M.green = (X, K, B, G) => {
  const F = 4, NF = NC * F, FC = CM / F, FA = FC * FC, ND = 4, DS = NC / ND, MAXA = 8; // нарийн тор 192 × 192 (37.5 м); 16 хороо (1.8 × 1.8 км)
  const VW = { acc: "Хүртээмж (ойрын парк хүртэл)", ndvi: "NDVI (ногоон индекс)", lst: "Гадаргын температур", m2: "Хороогоор м²/хүн" }, VK = Object.keys(VW);
  const DM = { eu: "Шулуун зай", net: "Голоор хаагдсан (гүүрээр л гарна)" }, DK = Object.keys(DM), WHO = 9; // ДЭМБ-ын түгээмэл дурддаг доод хэмжээ, м²/хүн
  const st = { seed: seed0(), add: [], log: [], probes: 0, unc: 0, sawL: 0 };
  const P = X.p; let C = null, Cv = null, S = null, Ib = null, bk = [], Tr = null, pk0 = null, pk = null, wat = null, brg = null, popF = null, dist = null, sm = {}, base = null, ndvi = null, lst = null;
  const lbl = X.label("", [0, 0, 0], { cls: "hot" }); lbl.show(false);
  function prep() {
    C = genCity(st.seed, { t: 1, poly: 1 }); const R = rx(hash(st.seed, 7701)), Nz = noise(hash(st.seed, 7702)); pk0 = new Uint8Array(NF * NF); wat = new Uint8Array(NF * NF); brg = new Uint8Array(NF * NF);
    for (let J = 0; J < NF; J++) for (let I = 0; I < NF; I++) { const k = ((J / F) | 0) * NC + ((I / F) | 0), q = J * NF + I; if (C.lu[k] === GRN) pk0[q] = 1; if (C.lu[k] === WAT) wat[q] = 1; }
    for (let t = 0, c = 0; t < 80 && c < 14; t++) { const k = R.int(0, NC * NC - 1); if (C.lu[k] !== RES && C.lu[k] !== COM) continue; const s = R.int(2, 4), I0 = (k % NC) * F + R.int(0, F - s + 1),
      J0 = ((k / NC) | 0) * F + R.int(0, F - s + 1);
      for (let J = J0; J < Math.min(NF, J0 + s); J++) for (let I = I0; I < Math.min(NF, I0 + s); I++) pk0[J * NF + I] = 1; c++; }
    for (const dx of [-8, 9]) { const I = clamp(Math.round((C.c0[0] + dx) * F), 0, NF - 1); for (let J = 0; J < NF; J++) if (wat[J * NF + I]) for (let a = -1; a <= 1; a++) brg[J * NF + clamp(I + a, 0, NF - 1)] = 1; }
    ndvi = new Float32Array(NF * NF); lst = new Float32Array(NF * NF);
    const NV = [0.08, 0.24, 0.16, 0.1, 0.7, -0.25, 0.3], LT = [37.5, 34.5, 33.5, 37, 29, 24, 35.5]; // NDVI ба гадаргын температур (°C, 7-р сарын үд) — сургалтын утга
    for (let J = 0; J < NF; J++) for (let I = 0; I < NF; I++) { const q = J * NF + I, k = ((J / F) | 0) * NC + ((I / F) | 0), e = Nz.fbm(I / 30, J / 30, { oct: 3 }), u = pk0[q] ? GRN : C.lu[k];
      ndvi[q] = clamp(NV[u] + 0.08 * e, -0.4, 0.9); lst[q] = LT[u] + 1.2 * e; }
  }
  function label(m) { // 4 хөршөөр бүрэлдэхүүн хэсэг, талбай (га)
    const lab = new Int32Array(NF * NF).fill(-1), area = [], qu = new Int32Array(NF * NF);
    for (let s = 0; s < NF * NF; s++) { if (!m[s] || lab[s] >= 0) continue; const id = area.length; let h = 0, t = 0, c = 0; qu[t++] = s; lab[s] = id;
      while (h < t) { const q = qu[h++], I = q % NF, J = (q / NF) | 0; c++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = I + a, jj = J + b; if (ii < 0 || jj < 0 || ii >= NF || jj >= NF) continue;
        const r = jj * NF + ii; if (m[r] && lab[r] < 0) { lab[r] = id; qu[t++] = r; } } }
      area.push(c * FA / 1e4); }
    return { lab, area };
  }
  function evalState(adds, method) {
    const m = Uint8Array.from(pk0), pf = new Float32Array(NF * NF), addSet = new Set(adds);
    for (const k of adds) { const I0 = (k % NC) * F, J0 = ((k / NC) | 0) * F; for (let J = J0; J < J0 + F; J++) for (let I = I0; I < I0 + F; I++) m[J * NF + I] = 1; }
    for (let q = 0; q < NF * NF; q++) { const k = ((((q / NF) | 0) / F) | 0) * NC + (((q % NF) / F) | 0); pf[q] = m[q] || wat[q] || addSet.has(k) ? 0 : C.pop[k] / (F * F); }
    const { lab, area } = label(m), va = new Uint8Array(NF * NF), mA = +P.minA; let nv = 0; for (let q = 0; q < NF * NF; q++) if (m[q] && area[lab[q]] >= mA) { va[q] = 1; nv++; }
    let d;
    if (method === "net") { const cg = grid(NF, NF, 1, FC), src = []; for (let q = 0; q < NF * NF; q++) { if (wat[q] && !brg[q]) cg.a[q] = 0; if (va[q]) src.push([q % NF, (q / NF) | 0]); } d = costDist(cg, src).a; }
    else d = edt(va, NF, NF, FC).a;
    const buf = +P.buf; let tp = 0, cp = 0; const cdf = new Float64Array(31), dpop = Array.from({ length: ND * ND }, () => [0, 0, 0]);
    for (let q = 0; q < NF * NF; q++) { const I = q % NF, J = (q / NF) | 0, di = Math.floor(J / F / DS) * ND + Math.floor(I / F / DS); if (m[q]) dpop[di][2] += FA; const p = pf[q]; if (!p) continue;
      const dd = d[q] === d[q] ? d[q] : Infinity; tp += p; dpop[di][0] += p; if (dd <= buf) { cp += p; dpop[di][1] += p; } const b = Math.ceil(dd / 50); if (b <= 30) cdf[b] += p; }
    for (let b = 1; b <= 30; b++) cdf[b] += cdf[b - 1];
    let ga = 0; for (let q = 0; q < NF * NF; q++) if (m[q]) ga += FA;
    return { m, va, d, pf, cov: tp ? cp / tp : NaN, cp, tp, cdf: Array.from(cdf, (v) => (tp ? v / tp * 100 : 0)), dist: dpop.map(([p, c, a]) => ({ pop: p, cov: p ? c / p : NaN, m2: p ? a / p : NaN })),
      m2: tp ? ga / tp : NaN, nComp: area.length, nValid: nv };
  }
  function cooling(m) { const d = edt(m, NF, NF, FC).a; let s = 0, c = 0, s3 = 0, c3 = 0, base0 = 0;
    for (let q = 0; q < NF * NF; q++) { if (m[q] || wat[q]) continue; const dd = d[q] === d[q] ? d[q] : 1e9, dT = -2.2 * Math.exp(-dd / 120); s += lst[q] + dT; c++; base0 += lst[q]; if (dd <= 300) { s3 += dT; c3++; } }
    return { mean: c ? s / c : NaN, dT: c3 ? s3 / c3 : NaN, d }; }
  function compute() { base = evalState([], P.dist); sm = st.add.length ? evalState(st.add, P.dist) : base; sm.cool = cooling(sm.m); sm.unc = sm.dist.filter((q) => q.cov < 0.5).length;
    let s = 0, c = 0; for (let q = 0; q < NF * NF; q++) if (!wat[q]) { s += sm.m[q] ? 0.7 : ndvi[q]; c++; } sm.ndvi = c ? s / c : NaN; }
  const colOf = (k) => (P.view === "acc" ? (C.lu[k] === GER ? "#d6b98c" : "#cbd5e1") : C.lu[k] === GER ? "#d6b98c" : "#d4d4d8");
  function paint() {
    const c = S.oc, W = S.ov.width, v = P.view, buf = +P.buf, LN = GK.lut("ndvi"), cd = sm.cool.d;
    const im = cellImg(NF, NF, (q) => { if (wat[q]) return brg[q] ? [120, 113, 108] : [59, 130, 196]; if (sm.m[q]) return sm.va[q] ? [22, 128, 61] : [110, 170, 110];
      if (v === "acc") { const d = sm.d[q]; if (!sm.pf[q]) return [226, 222, 212]; return !(d === d) || d > buf ? (d > 2 * buf || !(d === d) ? [220, 38, 38] : [249, 115, 22]) : [134, 239, 172]; }
      if (v === "ndvi") { const t = Math.round(clamp((ndvi[q] + 1) / 2, 0, 1) * 255) * 3; return [LN[t], LN[t + 1], LN[t + 2]]; }
      if (v === "lst") { const dd = cd[q] === cd[q] ? cd[q] : 1e9, T = lst[q] - 2.2 * Math.exp(-dd / 120); return rgb(ramp(clamp((T - 26) / 14, 0, 1), "heat")); }
      const di = Math.floor(((q / NF) | 0) / F / DS) * ND + Math.floor((q % NF) / F / DS), m2 = sm.dist[di].m2; return rgb(!(m2 >= 0) ? "#e5e7eb" : m2 < WHO ? "#fca5a5" : m2 < 2 * WHO ? "#fde68a" : "#86efac"); }, "gr");
    blit(c, im, 0, 0, W, W); drawRoads(c, C, W / NC, "rgba(30,41,59,.4)", 1.5);
    c.strokeStyle = "rgba(15,23,42,.6)"; c.lineWidth = 2; for (let q = 0; q <= ND; q++) { const p = q * W / ND; c.beginPath(); c.moveTo(p, 0); c.lineTo(p, W); c.moveTo(0, p); c.lineTo(W, p); c.stroke(); }
    c.strokeStyle = "#facc15"; c.lineWidth = 3; for (const k of st.add) c.strokeRect((k % NC) * W / NC, ((k / NC) | 0) * W / NC, W / NC, W / NC);
    S.T.overlay(S.ov); paintCity(Ib, bk, colOf); board(); chart();
  }
  function scene3d() {
    Cv = { ...C, lu: Uint8Array.from(C.lu), fl: Float32Array.from(C.fl) }; for (const k of st.add) { Cv.lu[k] = GRN; Cv.fl[k] = 0; }
    bk = putCity(S, Ib, Cv, colOf); const R = rx(hash(st.seed, 7711)), stp = G.low ? 3 : 2, cw = S.T.W / NF; let t = 0;
    for (let J = 0; J < NF && t < Tr.count; J += stp) for (let I = (J / stp) % 2 ? 1 : 0; I < NF && t < Tr.count; I += stp) { const q = J * NF + I, k = ((J / F) | 0) * NC + ((I / F) | 0); if (!pk0[q] &&
      !st.add.includes(k)) continue;
      const p = S.at(I, J, NF); Tr.set(t++, p[0] + (R() - 0.5) * cw, p[1], p[2] + (R() - 0.5) * cw, 0.05 + 0.03 * R(), R() * 0.5 - 0.25); }
    for (let m = t; m < Tr.count; m++) Tr.hide(m);
  }
  function board() {
    const c = S.B.ctx, W = S.B.cw, H = S.B.ch; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); head(c, W, "Хороогоор: ногоон талбай / хүн ба хүртээмж", `${P.buf} м · ${DM[P.dist].split(" (")[0]}`);
    const x0 = 24, y0 = 72, cs = 116;
    sm.dist.forEach((d, q) => { const i = q % ND, j = (q / ND) | 0, x = x0 + i * cs, y = y0 + j * cs; c.fillStyle = !(d.m2 >= 0) ? "#e5e7eb" : d.m2 < WHO ? "#fca5a5" : d.m2 < 2 * WHO ? "#fde68a" : "#86efac";
      c.fillRect(x, y, cs - 4, cs - 4); tx(c, `${q + 1}-р хороо`, x + 8, y + 18, { s: 15, w: 700, c: "#334155", max: cs - 14 });
      tx(c, d.pop > 50 ? nf(d.m2, 1) : "—", x + (cs - 4) / 2, y + 52, { s: 26, w: 800, c: "#0f172a", a: "center" }); tx(c, d.pop > 50 ? `${pc(d.cov, 0)} %` : "хүнгүй", x + (cs - 4) / 2, y + 88, { s: 17, w: 700,
        c: d.cov < 0.5 ? "#b91c1c" : "#166534", a: "center" }); });
    tx(c, "м²/хүн (том) · хүртээмжтэй хүн ам (жижиг)", x0, y0 + ND * cs + 14, { s: 16, w: 600, c: "#64748b", max: ND * cs });
    const gain = sm.cp - base.cp, L0 = [["Хот бүхэлдээ", "#0f172a", 800], [`Хүртээмжтэй хүн ам: ${pc(sm.cov, 1)} % (анх ${pc(base.cov, 1)} %)`, "#166534", 800],
      [`Ногоон талбай: ${nf(sm.m2, 1)} м²/хүн (ДЭМБ ≥ ${WHO})`, sm.m2 < WHO ? "#b91c1c" : "#166534", 700], [`Хүртээмж < 50 % хороо: ${sm.unc} / ${ND * ND}`, "#334155"],
      [`Парк ≥ ${P.minA} га: ${sm.nValid ? nfi(sm.nValid * FA / 1e4) : 0} га тооцогдсон`, "#334155"], null, ["Төлөвлөгөө", "#1d4ed8", 800],
      [`Нэмсэн парк: ${st.add.length} / ${MAXA} (2.25 га тус бүр)`, "#334155"], [`Шинээр хамрагдсан: ${nfi(gain)} хүн`, "#334155"], null, ["Дулааны орчин (7-р сарын үд)", "#b45309", 800],
      [`Барилгажсан газрын дундаж LST ${nf(sm.cool.mean, 1)} °C`, "#334155"], [`Паркаас ≤ 300 м-т хөргөлт ${nf(sm.cool.dT, 2)} °C`, "#334155"], [`Дундаж NDVI ${nf(sm.ndvi, 2)}`, "#334155"]];
    lines(c, L0, 510, 92, W - 530, 35, 20);
    swatch(c, [["< 9 м²/хүн", "#fca5a5"], ["9–18", "#fde68a"], ["≥ 18", "#86efac"], ["Парк", "#16803d"], ["Хүртээмжгүй", "#dc2626"], ["Ус, гүүр", "#3b82c4"]], 30, H - 40, W - 60, 17, 6);
    S.B.dirty();
  }
  function chart() { X.plotSet(0, base.cdf.map((v, b) => [b * 50, +v.toFixed(2)])); X.plotSet(1, sm.cdf.map((v, b) => [b * 50, +v.toFixed(2)])); }
  function build() {
    prep(); const g = cityGround(C, st.seed);
    if (!S) { S = stage(X, K, G, g, { pick: onPick, tag: "Хот — дарж хүртээмж шалгана / парк нэмнэ", title: "Хороогоор" }); Ib = mkBld(K, S.T, NC * NC + 1200); X.tag(Ib.mesh, "Барилга — дарж шалгана / парк нэмнэ",
      onPick);
      Tr = G.trees(G.low ? 700 : 1600, { kind: "broad", parent: S.T.g }); }
    else S.T.set(g, { rebase: true });
    compute(); scene3d(); paint();
  }
  function onPick() {
    const c = S.cellAt(NF); if (!c) return; const [I, J] = c, k = ((J / F) | 0) * NC + ((I / F) | 0), q = J * NF + I;
    if (P.add) { if (C.lu[k] === WAT || C.lu[k] === GRN || st.add.includes(k)) { X.note("Энд парк нэмэх боломжгүй (ус, одоогийн парк)"); return; } if (st.add.length >= MAXA) { X.note(`Төсөв: ${MAXA} паркаас ихгүй`);
      return; }
      st.add.push(k); compute(); scene3d(); paint(); X.note(`Парк нэмэв: ${st.add.length}/${MAXA}, хүртээмж ${pc(sm.cov, 1)} %`); X.step(3); return; }
    const d = sm.d[q], far = !(d <= +P.buf); st.probes++; if (far && sm.pf[q] > 0) st.unc++;
    lbl.pos = S.wp(S.at(I, J, NF), 0.4); lbl.set(sm.m[q] ? "Парк" : wat[q] ? "Ус" : `Ойрын парк ${d === d ? nf(d, 0) + " м" : "хүрэхгүй"} — ${far ? "хүртээмжгүй" : "хүртээмжтэй"}`); lbl.show(true); X.step(1);
  }
  function greedy(k0) { // шуналтай оновчлол: шулуун зай, анхны төлвөөс k0 парк
    const b = evalState([], "eu"), unc = new Float32Array(NF * NF), buf = +P.buf, r = Math.ceil((buf + CM / 2) / FC), picks = []; for (let q = 0; q < NF * NF; q++) unc[q] = b.d[q] === b.d[q] &&
      b.d[q] <= buf ? 0 : b.pf[q];
    let tot = 0;
    for (let t = 0; t < k0; t++) { let bk0 = -1, bg = 0;
      for (let k = 0; k < NC * NC; k++) { if (C.lu[k] === WAT || C.lu[k] === GRN || picks.includes(k)) continue; const cx = (k % NC + 0.5) * F, cy = (((k / NC) | 0) + 0.5) * F; let g0 = 0;
        for (let J = Math.max(0, Math.floor(cy - r)); J < Math.min(NF, cy + r); J++) for (let I = Math.max(0, Math.floor(cx - r)); I < Math.min(NF, cx + r); I++) { const u = unc[J * NF + I]; if (!u) continue;
          const dx = Math.max(0, Math.abs(I + 0.5 - cx) * FC - CM / 2), dy = Math.max(0, Math.abs(J + 0.5 - cy) * FC - CM / 2); if (dx * dx + dy * dy <= buf * buf) g0 += u; }
        if (g0 > bg) { bg = g0; bk0 = k; } }
      if (bk0 < 0) break; picks.push(bk0); tot += bg; const cx = (bk0 % NC + 0.5) * F, cy = (((bk0 / NC) | 0) + 0.5) * F;
      for (let J = Math.max(0, Math.floor(cy - r)); J < Math.min(NF, cy + r); J++) for (let I = Math.max(0, Math.floor(cx - r)); I < Math.min(NF, cx + r); I++) { const dx = Math.max(0, Math.abs(I +
        0.5 - cx) * FC - CM / 2),
        dy = Math.max(0, Math.abs(J + 0.5 - cy) * FC - CM / 2); if (dx * dx + dy * dy <= buf * buf) unc[J * NF + I] = 0; } }
    return tot;
  }
  function score() {
    const L0 = st.log, ms = new Set(L0.map((r) => r[0])), n = st.add.length, gEu = n ? evalState(st.add, "eu").cp - evalState([], "eu").cp : 0, gOpt = n ? greedy(n) : 0, eff = gOpt > 0 ? gEu / gOpt : 0;
    const c1 = L0.length >= 2, c2 = ms.has("eu") && ms.has("net"), c3 = st.unc >= 3, c4 = n >= 3 && sm.cov - base.cov >= 0.05, c5 = n >= 3 && eff >= 0.6, c6 = st.sawL > 0;
    const sc = (c1 ? 10 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 25 : 0) + (c5 ? 20 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 2-оос олон тохиргоо бүртгэсэн (10)<br>${ok(c2)} Шулуун ба голоор хаагдсан зайг харьцуулсан (15)` +
      `<br>${ok(c3)} Хүртээмжгүй ${st.unc} байршлыг газар дээр нь шалгасан (≥ 3, 15)<br>${ok(c4)} ≥ 3 парк нэмж хүртээмжийг ≥ 5 пунктээр өсгөсөн: ${pc(base.cov, 1)} → ${pc(sm.cov, 1)} % (25)` +
      `<br>${ok(c5)} Байршлын үр ашиг: шинээр хамрагдсан ${nfi(gEu)} хүн / шуналтай оновчлол ${nfi(gOpt)} хүн = ${pc(eff, 0)} % (≥ 60 %, 20)` +
      `<br>${ok(c6)} Паркийн хөргөх нөлөөг гадаргын температураар үнэлсэн: ≤ 300 м-т ${nf(sm.cool.dT, 2)} °C (15)` +
      `<br>Ногоон талбай ${nf(sm.m2, 1)} м²/хүн (ДЭМБ-ын түгээмэл дурддаг доод хэмжээ ${WHO} м²/хүн, 0.5 га-аас дээш ногоон байгууламж 300 м дотор). Нягт хүн амтай, паркаас хол хороололд нэмэх нь хамгийн үр ашигтай.`);
    X.step(5);
  }
  return {
    title: "Ногоон байгууламжийн хүртээмж: 300 м, м²/хүн, хөргөх нөлөө, парк төлөвлөх",
    goal: "Хотын хүн ам цэцэрлэгт хүрээлэн хүртэх <b>зай</b> (300/500/800 м; шулуун ба голын гүүрээр), хороо бүрт ногдох <b>ногоон талбай (м²/хүн)</b>, <b>хүртээмжгүй хороолол</b>-ыг тодорхойлж; " +
      "NDVI ба гадаргын температураар паркийн <b>хөргөх нөлөө</b>-г үнэлэх; төсөвт багтаан парк нэмж, шинээр хамрагдах хүн амыг оновчтой хувилбартай харьцуулах.",
    kit: ["Зохиомол хот 7.2 × 7.2 км, нарийн тор 37.5 м", "Парк, жижиг цэцэрлэг (0.5–2 га), гол ба 2 гүүр", "Евклидийн зайн хувиргалт, зардлын зай (Дийкстра)", "16 хороо, хүн ам", "NDVI, гадаргын температур (LST)",
      "Парк нэмэх төсөв: 8 × 2.25 га"],
    theory: "<b>Хүртээмж:</b> хүн амын хэдэн хувь нь ойрын ногоон байгууламжаас ≤ R м-т амьдардаг вэ (Европт түгээмэл: 0.5 га-аас дээш ногоон талбай 300 м дотор). Шулуун зай нь саадыг (гол, төмөр зам) тооцдоггүй — " +
      "бодит явган зам урт; энд гол зөвхөн гүүрээр гатлагдана.<br><b>м²/хүн</b> = ногоон талбай / хүн ам (ДЭМБ-ын түгээмэл дурддаг доод хэмжээ 9 м²/хүн).<br>" +
      "<b>NDVI</b> — ургамлын нягт (парк 0.6–0.8, барилгажсан < 0.2). <b>Хөргөх нөлөө:</b> ΔT(d) = −ΔT<sub>max</sub>·e<sup>−d/L</sup>, ΔT<sub>max</sub> ≈ 2.2 °C, L ≈ 120 м (<b>сургалтын утга</b>).<br>" +
      "<b>Шуналтай (greedy) оновчлол:</b> алхам бүрт шинээр хамгийн олон хүн хамруулах нүдийг сонгоно — төлөвлөлтийн жишиг.",
    safety: "Хээрээр паркийн зай хэмжихдээ явган хүний зам, гарцаар л явж, гол, сувгийн эрэгт ойртохгүй; оройн цагаар гэрэлтүүлэггүй парк руу ганцаараа бүү яв.",
    steps: ["«Хүртээмж» зураглалаас хүртээмжгүй (улаан) хороололд дарж зайг шалгана — ≥ 3 газар.", "Зайн аргыг шулуун ↔ голоор хаагдсан болгож «Хэмжилт бүртгэх».",
      "«Хороогоор м²/хүн» ба самбараас 9 м²/хүн-ээс бага хороог тодорхойлно.", "«Дарж парк нэмэх»-ийг асааж нягт, хүртээмжгүй хороололд парк нэмнэ (≤ 8).",
      "«Гадаргын температур»-аар паркийн хөргөх нөлөөг харна.", "«Дүгнэлт» — оновчтой хувилбартай харьцуулна."],
    params: [
      { k: "view", n: "Зураглал", opts: VK.map((k) => [k, VW[k]]), v: "acc" },
      { k: "dist", n: "Зайн арга", opts: DK.map((k) => [k, DM[k]]), v: "eu" },
      { k: "buf", n: "Хүртээмжийн радиус", opts: [["300", "300 м"], ["500", "500 м"], ["800", "800 м"]], v: "300" },
      { k: "minA", n: "Паркийн доод талбай", opts: [["0.5", "0.5 га"], ["1", "1 га"], ["2", "2 га"]], v: "0.5" },
      { k: "add", n: "Дарж парк нэмэх", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "undo", n: "Сүүлийн паркийг буцаах", icon: "undo" }, { k: "new", n: "Шинэ хот", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Ойрын парк хүртэл, м", y: "Хүн ам (хуримтлагдсан), %", type: "line", xr: [0, 1500], yr: [0, 100], series: [{ n: "Анхны төлөв", c: "#94a3b8" }, { n: "Төлөвлөгөөтэй", c: "#16a34a" }] },
    cols: ["Зайн арга", "Радиус, м", "Доод талбай, га", "Парк нэмсэн", "Хүртээмж, %", "м²/хүн", "Хүртээмжгүй хороо", "LST, °C"],
    view: sview(K),
    reset() { st.seed = seed0(); st.add = []; st.log = []; st.probes = 0; st.unc = 0; st.sawL = 0; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "view") { if (P.view === "lst") st.sawL = 1; paint(); X.step(P.view === "lst" ? 4 : P.view === "m2" ? 2 : 0); }
      else if (k === "add") X.note(P.add ? "Хот дээр дарж парк нэмнэ (ус, одоогийн паркаас бусад нүдэнд)" : "Дарахад хүртээмж шалгана");
      else { compute(); paint(); X.step(1); }
    },
    onAction(k) {
      if (k === "rec") { X.row([DM[P.dist].split(" (")[0], P.buf, P.minA, st.add.length, pc(sm.cov, 1), nf(sm.m2, 1), sm.unc, nf(sm.cool.mean, 1)]);
        st.log.push([P.dist, +P.buf, +P.minA, st.add.length, +(sm.cov * 100).toFixed(2), +sm.m2.toFixed(3) || 0]); if (st.log.length > 30) st.log.shift(); X.step(1); }
      else if (k === "undo") { if (st.add.pop() !== undefined) { compute(); scene3d(); paint(); X.note(`Парк буцаав: ${st.add.length}/${MAXA}`); } }
      else if (k === "new") { st.seed = seed0(); st.add = []; lbl.show(false); build(); X.note("Шинэ зохиомол хот"); }
      else if (k === "chk") score();
    },
    read: () => [["Хүртээмжтэй хүн ам", pc(sm.cov, 1), "%"], ["Ногоон талбай / хүн", nf(sm.m2, 1), "м²"], ["Хүртээмж < 50 % хороо", String(sm.unc ?? "—")], ["Нэмсэн парк", String(st.add.length)],
      ["Шинээр хамрагдсан", nfi((sm.cp ?? NaN) - (base?.cp ?? NaN)), "хүн"], ["Дундаж NDVI", nf(sm.ndvi, 2)], ["Барилгажсан газрын LST", nf(sm.cool?.mean, 1), "°C"], ["Хөргөлт (≤ 300 м)", nf(sm.cool?.dT, 2), "°C"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, add: st.add, log: st.log, probes: st.probes, unc: st.unc, sawL: st.sawL }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 30).filter((r) => Array.isArray(r) && r.length >= 6).map((r) => [oneOf(r[0], DK, "eu"), num(r[1], 0, 1000, 300), num(r[2], 0, 5, 0.5), Math.round(num(r[3], 0, MAXA, 0)), num(r[4], 0, 100, 0),
        num(r[5], 0, 1e4, 0)]);
      st.probes = Math.round(num(s.probes, 0, 1e6, 0)); st.unc = Math.round(num(s.unc, 0, 1e6, 0)); st.sawL = s.sawL ? 1 : 0;
      const add = [...new Set(arr(s.add, MAXA).filter((v) => Number.isInteger(v) && v >= 0 && v < NC * NC))];
      st.seed = sd; prep(); st.add = add.filter((k) => C.lu[k] !== WAT && C.lu[k] !== GRN); build();
    },
    dispose() { CITY.clear(); },
  };
};

GK.engine("gurb", M);
})();
