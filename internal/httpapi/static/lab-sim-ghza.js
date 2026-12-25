/* surgalt.mn — лабораторийн хөдөлгүүр «ghza»: Байгалийн аюулт үзэгдлийн лаборатори — ус, мөс, далай, налуу, цас, цөл (SGGeoKit дээр; SGGeoData шаардахгүй).
   flood  — Голын сав газрын үерийн эрсдэл: 30 жилийн хоногийн хамгийн их хурын цувааг Гумбелийн тархалтаар тааруулж (давтагдах хугацаа 2–100 жил), төвлөрөх хугацаа
            (Кирпич), Мононобегийн эрчим, рационал аргаар оргил урсац Q = 0.278·C·i·A; DEM-ээс HAND (ойрын голоос дээших өндөр) ба синтетик түвшин–урсацын муруйгаар
            усны түвшин, үерт автах талбай; 10/50/100 жилийн эрсдэлийн бүс, далан (халих, эсрэг эргийн түвшин өсөх), өртөх барилга, хүн ам.
   glof   — Мөсөн голын нуурын үер: морен далан нурах (Фрёлих, Попов, Хуггелийн эмпирик томьёо), эвдрэлийн хугацаа, гурвалжин гидрограф; долгион хөндийгөөр
            тархах (Маннинг, кинематик долгионы хурд, оргилын бууралт — эзлэхүүн хадгалагдана), тосгон бүрт ирэх хугацаа, гүн; сэрэмжлүүлгийн цэг, нүүлгэх хугацаа.
   coast  — Далайн эргийн элэгдэл: Динийн тэнцвэрт профиль, CERC томьёогоор эрэг дагуух хурдас зөөгдөл, нэг шугамын (Пельнар-Консидер) загвар 50 жил,
            хашлага далан, далайн хана, давалгаа хаалт, элс нэмэх; Брууны дүрмээр түвшин дээшлэхэд эрэг ухрах; шуурганы түрлэгээр элсэн довны ард үер.
   slide  — Хөрсний гулсалтын эрсдэл: налуу, чулуулаг, хөрсний чийг (TWI), ургамал, зам огтлолын давхаргыг 1–5 онооноос жинлэн давхарлах; 3 аргаар ангилах;
            бүртгэгдсэн гулсалтаар амжилтын муруй (AUC), давтамжийн харьцаа; хязгааргүй налуугийн аюулгүйн коэффициент FS; шаварлаг урсгалын зам (H/L өнцөг).
   snow   — Цасан бүрхүүл, цасан шуурга, зуд: цасны шон, жинлүүр цилиндрээр зузаан, нягт, усны нөөц (SWE) хэмжиж, дундаж ба IDW аргаар нөөц тооцох;
            Ли–Помройн босго салхи, Таблерын зөөгдөл, харагдах зай; бэлчээрийн хүртээмж, малын тэжээлийн тэнцвэрээр зудын төрөл, эрсдэл.
   desert — Цөлжилт: Кефи (2007)-ийн ургамал–хөрсний эерэг холбоотой эсийн автомат (ургамал / сул хөрс / доройтсон), хур тунадас ба бэлчээрийн ачаалал,
            ургамлын толбын хэмжээ, огцом шилжилт ба гистерезис; салхины босгоор шороон шуурга, тоосны агууламж, харагдах зай (Чепил–Вудруфф).
   Бүх газар нутаг seed-ээр үүсгэсэн сургалтын загвар; тоон коэффициентуудын ихэнх нь «сургалтын утга» (theory-д тэмдэглэв). */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE; if (!KIT || !BIZ || !T) return;
const { clamp, lerp, nf, pack, seed0 } = KIT, { rx, hash } = BIZ;
const { terrain, fill, d8, acc, slope, aspect, curvature, gstats, grid, bil, lut, legendBar, textFit, D8, edt, cmap, classify, classOf, interp } = GK;

/* ---------- нийтлэг ---------- */
const TAU = Math.PI * 2;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const arr = (v, n) => (Array.isArray(v) ? v.slice(-n) : []);
const rowsOf = (v, n, len) => arr(v, n).filter((q) => Array.isArray(q) && q.length >= len);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const LEL = lut("elev"), hyp = (lo, rng) => (z) => { const q = Math.round(clamp((z - lo) / (rng || 1), 0, 1) * 219) * 3; return [LEL[q], LEL[q + 1], LEL[q + 2]]; };
const ovl = (X, K) => X.overlay({ title: "", w: K.small ? 172 : 300, h: K.small ? 76 : 58 });
const ovClear = (ov) => { const c = ov.ctx; c.fillStyle = "#0b1020"; c.fillRect(0, 0, ov.W, ov.H); return c; };
const LB = { s: 11, color: "#e2e8f0" };
// хажуугийн самбарын ангиллын өнгөт хайрцгууд (rows = 2 — нарийн дэлгэцэнд)
function swatches(c, W, H, items, rows = 1) {
  const per = Math.ceil(items.length / rows), bw = (W - 16) / per, rh = (H - 4) / rows; c.font = FNT(11, 700); c.textAlign = "center"; c.textBaseline = "top";
  items.forEach(([t, col], q) => { const x = 8 + (q % per) * bw, y = 6 + Math.floor(q / per) * rh; c.fillStyle = col; c.fillRect(x + 2, y, bw - 4, 14);
    c.strokeStyle = "rgba(255,255,255,.35)"; c.strokeRect(x + 2.5, y + 0.5, bw - 5, 13); c.fillStyle = "#e2e8f0"; c.fillText(textFit(c, t, bw - 2), x + bw / 2, y + 18); });
}
// самбарын текст (зүүн дээд), мөр тасалгүй — урт бол багасгана
const btxt = (c, s, x, y, px, col = "#0f172a", w = 700, max = 960) => { c.font = FNT(px, w); c.fillStyle = col; c.textAlign = "left"; c.textBaseline = "top"; c.fillText(textFit(c, s, max), x, y); };
const bclr = (bd, title) => { const c = bd.ctx; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, bd.cw, bd.ch); btxt(c, title, 24, 16, 28, "#0f172a", 800, bd.cw - 48); return c; };
// TT.g-ийн локал координат (нүдний координатаар)
const lxyz = (TT, g, i, j, lift = 0) => [-TT.W / 2 + TT.W * i / (g.w - 1), TT.yOf(bil(g, i, j)) + lift, -TT.D / 2 + TT.D * j / (g.h - 1)];
// sheet — усны гадарга (TT.g-ийн хүүхэд, Grid-тэй ижил тор): set(ws) — ws[k] усны түвшин (м) эсвэл NaN; хуурай оройг гадаргаас доош нуух тул эргийн шугам гадаргатай огтлолцоно
function sheet(X, K, TT, g, o = {}) {
  const w = g.w, h = g.h, N = w * h, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), idx = new Uint32Array(Math.max(1, (w - 1) * (h - 1) * 6)), wet = new Uint8Array(N);
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) { pos[k * 3] = -TT.W / 2 + TT.W * i / (w - 1); pos[k * 3 + 2] = -TT.D / 2 + TT.D * j / (h - 1); }
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("color", new T.BufferAttribute(col, 3)); geo.setIndex(new T.BufferAttribute(idx, 1));
  const mat = K.own("#ffffff", { r: 0.16, m: 0.05, op: o.op ?? 0.82 }); mat.vertexColors = true;
  const mesh = new T.Mesh(geo, mat); mesh.renderOrder = 2; mesh.visible = false; TT.g.add(mesh);
  const A = X.col(o.c0 || "#8fd0f5"), B = X.col(o.c1 || "#1d4e89"), A2 = X.col(o.c2 || o.c0 || "#8fd0f5"), B2 = X.col(o.c3 || o.c1 || "#1d4e89"), dm = o.dmax || 3, dm2 = o.dmax2 || dm;
  return { mesh, wet,
    set(ws, zg, alt) { // alt[k] = 1 — хоёр дахь өнгөний хуваарь (жишээ нь нуур ба үерийн ус)
      const Z = (zg || g).a; let n = 0, nw = 0;
      for (let k = 0; k < N; k++) { const s = ws[k], z = Z[k], on = s === s && s > z + 0.01, a2 = alt && alt[k], c0 = a2 ? A2 : A, c1 = a2 ? B2 : B; wet[k] = on ? 1 : 0; nw += wet[k];
        pos[k * 3 + 1] = on ? TT.yOf(s) + 0.004 : TT.yOf(z) - 0.05; const t = on ? clamp((s - z) / (a2 ? dm2 : dm), 0, 1) : 0;
        col[k * 3] = c0.r + (c1.r - c0.r) * t; col[k * 3 + 1] = c0.g + (c1.g - c0.g) * t; col[k * 3 + 2] = c0.b + (c1.b - c0.b) * t; }
      for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
        if (wet[a] | wet[b] | wet[c] | wet[d]) { idx[n++] = a; idx[n++] = c; idx[n++] = b; idx[n++] = b; idx[n++] = c; idx[n++] = d; } }
      geo.index.needsUpdate = true; geo.setDrawRange(0, n); geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
      mesh.visible = n > 0; return nw; },
    dispose() { TT.g.remove(mesh); geo.dispose(); } };
}
// town — газар дээрх байшингууд (их бие + дөрвөн налуу дээвэр, InstancedMesh, TT.g-ийн хүүхэд): put([[i, j, "#hex", хэмжээ] …])
function town(K, TT, cap) {
  const roofG = K.geo("ghz-roof", () => new T.ConeGeometry(0.75, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0));
  const B = K.inst(K.boxGeo(), cap, { parent: TT.g, r: 0.7 }), R = K.inst(roofG, cap, { parent: TT.g, r: 0.85 }); let used = 0;
  return { B, R,
    put(list, s = 0.11) { const g = TT.grid(), n = Math.min(cap, list.length);
      for (let q = 0; q < n; q++) { const [i, j, c, sz] = list[q], f = (sz || 1) * s, [x, y, z] = lxyz(TT, g, i, j), ry = (q * 1.37) % 1.57;
        B.set(q, x, y - 0.01, z, f, f * 0.62, f * 0.8, ry); R.set(q, x, y + f * 0.6, z, f, f * 0.45, f * 0.8, ry); B.color(q, c || "#f1f5f9"); R.color(q, "#9a3412"); }
      for (let q = n; q < used; q++) { B.hide(q); R.hide(q); } used = n; },
    color(q, hex) { B.color(q, hex); }, hide(q) { B.hide(q); R.hide(q); } };
}
// гадарга дээрх босоо хэмжүүр (рейк): улаан-цагаан судал
function staff(X, n = 10, hh = 0.06, r = 0.025) { const g = new T.Group(); for (let q = 0; q < n; q++) { const m = X.cyl(r, r, hh, q % 2 ? "#ef4444" : "#f8fafc"); m.position.y = q * hh; g.add(m); } return g; }
const D8L = D8.map(([a, b]) => (a && b ? Math.SQRT2 : 1));
// ойрын урсгалын зам: dir-ийн дагуух дараагийн нүд (−1 = гарц)
const nextK = (dir, w, h, k) => { const d = dir[k]; if (d < 0) return -1; const i = k % w + D8[d][0], j = ((k / w) | 0) + D8[d][1]; return i < 0 || j < 0 || i >= w || j >= h ? -1 : j * w + i; };
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const fmtMin = (m) => (!Number.isFinite(m) ? "—" : m < 120 ? `${nf(m, 0)} мин` : `${nf(m / 60, 1)} ц`);

const M = {};

/* ======================= flood — голын сав газрын үерийн эрсдэл ======================= */
// урсацын коэффициент C (рационал арга; сурах бичгийн хүрээний дунд утга — сургалтын утга)
const COVER = { forest: ["Ой мод", 0.15], steppe: ["Тал хээр, бэлчээр", 0.3], crop: ["Тариалан", 0.42], mixed: ["Хольмог (тосгон, бэлчээр)", 0.5], urban: ["Хотжсон (хатуу хучилт)", 0.78] };
const CVK = Object.keys(COVER), TRET = [2, 10, 50, 100];
const gumY = (T) => -Math.log(-Math.log(1 - 1 / T)); // Гумбелийн бууруулсан хувьсагч y_T
const ZCOL = ["", "#fde047", "#f59e0b", "#dc2626"], ZRGB = ZCOL.map((c) => (c ? GK.h2r(c) : null));
const DCOL = (d) => (!(d > 0) ? "#f1f5f9" : d < 0.5 ? "#facc15" : d < 1.5 ? "#f97316" : "#dc2626");
M.flood = (X, K, B, G) => {
  const P = X.p, SM = K.small, ov = ovl(X, K), N = G.low ? 81 : 97, CELL = 3840 / (N - 1), CA = CELL * CELL, NMAN = 0.045, QB = 2.5;
  const st = { seed: seed0(), anim: 1, play: 0, zv: 0, ran: 0, log: [] };
  let g = null, TT = null, WS = null, HAND = null, DZ = null, townM = null, hsA = null, hsT = null, Lr = 1, Sr = 0.005, houses = [], levC = [], levB = 0.5, HS = null, LV = null, gauge = null, PT = null, pp = [];
  let ser = [], fit = null, h0 = 0, ZG = null, HG = null, D = null, S = null, res = null, tbl = [], gt = 0, wsA = null, zmn = 0, zr = 1, tc0 = [0, 0];
  const bd = G.board(1024, 720, { w: 6, at: [4.4, 0, -0.8], tilt: -0.3, title: "Үерийн тооцооны самбар" });
  const lbT = K.label("Тосгон", [0, 0, 0]), lbG = K.label("Рейк, хур хэмжигч", [0, 0, 0], { wide: true });
  const hack = (A) => 1.4 * Math.pow(A / 2.59, 0.6) * 1.609; // Хакийн хууль: L (миль) = 1.4·A^0.6 (миль²) → км
  function build() {
    g = terrain(st.seed, { n: N, kind: "valley", cell: CELL, relief: 170, base: 950 });
    const w = N, h = N, NN = w * h, F = fill(g), dir = d8(F), A = acc(F, dir); let mx = 0; for (let k = 0; k < NN; k++) if (A.a[k] > mx) mx = A.a[k];
    const main = new Uint8Array(NN); for (let k = 0; k < NN; k++) main[k] = A.a[k] >= mx * 0.12 ? 1 : 0;
    // HAND: урсгалын замаар гол сувагт хүрэх хүртэл; эхлээд доод нүдийг (F өсөхөөр) боловсруулна
    const ord = Array.from({ length: NN }, (_, k) => k).sort((a, b) => F.a[a] - F.a[b]); DZ = new Float32Array(NN).fill(NaN); HAND = new Float32Array(NN).fill(NaN);
    for (const k of ord) { if (main[k]) DZ[k] = F.a[k]; else { const n = nextK(dir, w, h, k); DZ[k] = n >= 0 ? DZ[n] : NaN; } }
    let nm = 0, zt = -Infinity, zb = Infinity; for (let k = 0; k < NN; k++) { if (DZ[k] === DZ[k]) HAND[k] = Math.max(0, g.a[k] - DZ[k]); if (main[k]) { nm++; zt = Math.max(zt, F.a[k]); zb = Math.min(zb, F.a[k]); } }
    Lr = Math.max(1, nm) * CELL * 1.08; Sr = clamp((zt - zb) / Lr, 0.0008, 0.05);
    // тосгоны бүс: голын зүүн (дорнод) эрэг, хөндийн дунд хэсэг, HAND < 5 м
    const ch = new Int16Array(h).fill(-1); for (let j = 0; j < h; j++) { let b = -1, ba = 0; for (let i = 0; i < w; i++) { const k = j * w + i; if (main[k] && A.a[k] > ba) { ba = A.a[k]; b = i; } } ch[j] = b; }
    townM = new Uint8Array(NN); levC = []; const j0 = Math.round(h * 0.4), j1 = Math.round(h * 0.6);
    for (let j = j0; j <= j1; j++) { if (ch[j] < 0) continue; let first = true; for (let i = ch[j] + 1; i < Math.min(w, ch[j] + 15); i++) { const k = j * w + i; if (!(HAND[k] < 5) || main[k]) { if (!first) break;
      continue; }
      townM[k] = 1; if (first || j === j0 || j === j1) levC.push([i, j]); first = false; } }
    levB = levC.length ? levC.reduce((s, [i, j]) => s + HAND[j * w + i], 0) / levC.length : 0.5;
    const R = rx(hash(st.seed, "flood-h")), cand = [], far = [];
    for (let k = 0; k < NN; k++) { const i = k % w, j = (k / w) | 0; if (main[k] || !(HAND[k] >= 0.15)) continue;
      if (townM[k] && (i + j) % 2 === 0 && HAND[k] < 4.5) cand.push(k); else if (!townM[k] && HAND[k] < 6 && i % 3 === 0 && j % 4 === 0 && (ch[j] < 0 || i < ch[j])) far.push(k); }
    R.shuffle(cand); R.shuffle(far); houses = cand.slice(0, 36).concat(far.slice(0, 10)).map((k) => ({ k, i: k % w, j: (k / w) | 0, pop: R.int(2, 6), town: !!townM[k] }));
    const mk = (skip) => { const v = []; for (let k = 0; k < NN; k++) if (HAND[k] === HAND[k] && !(skip && townM[k])) v.push(HAND[k]); v.sort((a, b) => a - b);
      const s = new Float64Array(v.length + 1); for (let q = 0; q < v.length; q++) s[q + 1] = s[q] + v[q]; return { v: Float32Array.from(v), s }; };
    hsA = mk(false); hsT = mk(true); h0 = stage(QB, hsA);
    // 30 жилийн хоногийн хамгийн их хурын цуваа (Гумбелийн тархалтаас, сургалтын цуваа)
    const Rr = rx(hash(st.seed, "flood-rain")), mu = 30 + 10 * Rr(), sg = mu * (0.3 + 0.1 * Rr()), al = sg * Math.sqrt(6) / Math.PI, u0 = mu - 0.5772 * al;
    ser = Array.from({ length: 30 }, () => Math.max(4, u0 - al * Math.log(-Math.log(Math.min(0.9999, Math.max(1e-4, Rr()))))));
    const m = ser.reduce((a, b) => a + b, 0) / 30, sd = Math.sqrt(ser.reduce((a, b) => a + (b - m) ** 2, 0) / 29), a = sd * Math.sqrt(6) / Math.PI; fit = { m, sd, a, u: m - 0.5772 * a };
    const s0 = gstats(g); zmn = s0.min; zr = (s0.max - s0.min) || 1;
    ZG = grid(w, h, 0, CELL); HG = grid(w, h, 0, CELL); HG.a.set(HAND);
    if (!TT) { TT = G.terrain(g, { size: 7.4, hx: 9, at: [-3.3, 0, 0.3], color: hyp(zmn, zr), tag: "Голын хөндийн 3D загвар (3.84 × 3.84 км, сургалтын DEM)" });
      WS = sheet(X, K, TT, g, { dmax: 1.5, op: 0.88, c0: "#4aa3df", c1: "#1e3a8a" }); wsA = new Float32Array(NN); HS = town(K, TT, 48); LV = K.inst(K.boxGeo(), 90, { parent: TT.g, r: 0.8 });
      gauge = new T.Group(); gauge.add(staff(X, 10, 0.045, 0.02)); const rg = X.cyl(0.04, 0.04, 0.12, "#cbd5e1", { m: 0.5 }); rg.position.set(0.12, 0, 0); gauge.add(rg);
      X.tag(gauge, "Усны түвшний рейк ба хур тунадас хэмжигч"); TT.g.add(gauge); }
    else TT.set(g, { rebase: true });
    const gj = Math.round(h * 0.52), gi = ch[gj] >= 0 ? ch[gj] + 1 : w >> 1; TT.place(gauge, gi, gj);
    const tc = houses.filter((q) => q.town), ti = tc.reduce((s, q) => s + q.i, 0) / (tc.length || 1), tj = tc.reduce((s, q) => s + q.j, 0) / (tc.length || 1); tc0 = [ti, tj];
    let v = TT.c2w(ti, tj, 0.55); lbT.at([v.x, v.y, v.z]); v = TT.c2w(gi, gj, 0.6); lbG.at([v.x, v.y, v.z]);
    if (!PT) { PT = G.parts(G.low ? 140 : 280, { size: 0.045, color: "#bfdbfe" }); const Rp = rx(hash(st.seed, "rain")); pp = Array.from({ length: PT.n }, () => [Rp() - 0.5, Rp() - 0.5, Rp()]); }
    calc();
  }
  function stage(Q, H) { // HAND-аас синтетик түвшин–урсацын муруйг хуваан хайлтаар урвуулна
    const qOf = (h) => { const v = H.v; let lo = 0, hi = v.length; while (lo < hi) { const m = (lo + hi) >> 1; if (v[m] < h) lo = m + 1; else hi = m; }
      if (!lo) return 0; const Aw = (lo * h - H.s[lo]) * CA / Lr, Wd = lo * CA / Lr; return Aw * Math.pow(Aw / Wd, 2 / 3) * Math.sqrt(Sr) / NMAN; };
    let a = 0, b = 40; for (let q = 0; q < 48; q++) { const m = (a + b) / 2; if (qOf(m) < Q) a = m; else b = m; } return (a + b) / 2;
  }
  function design(T, c) {
    const A = +P.area, Lk = hack(A), Sx = +P.chs / 1000, tc = 0.0195 * Math.pow(Lk * 1000, 0.77) * Math.pow(Sx, -0.385), Pt = fit.u + fit.a * gumY(T), i = Pt / 24 * Math.pow(24 / (tc / 60), 2 / 3);
    return { T, A, L: Lk, S: Sx, tc, P: Pt, i, C: c, Q: 0.278 * c * i * A };
  }
  function stageOf(Q) { const Hl = +P.lev; if (Hl > 0) { const h = stage(Q, hsT); if (h <= levB + Hl) return { h, over: false, prot: true }; return { h: stage(Q, hsA), over: true, prot: false }; }
    return { h: stage(Q, hsA), over: false, prot: false }; }
  function expo(sg) { let n = 0, nb = 0, np = 0; const NN = N * N; for (let k = 0; k < NN; k++) if (HAND[k] < sg.h && !(sg.prot && townM[k])) n++;
    const dep = houses.map((q) => (sg.prot && q.town ? 0 : Math.max(0, sg.h - HAND[q.k]))); dep.forEach((d, q) => { if (d > 0.05) { nb++; np += houses[q].pop; } });
    return { area: n * CA / 1e6, nb, np, dep, cls: [dep.filter((d) => d > 0.05 && d < 0.5).length, dep.filter((d) => d >= 0.5 && d < 1.5).length, dep.filter((d) => d >= 1.5).length] }; }
  function calc() {
    const c = COVER[P.cover]?.[1] ?? 0.3; D = design(+P.T, c); S = stageOf(D.Q); res = expo(S);
    tbl = TRET.map((T) => { const d = design(T, c), s = stageOf(d.Q), e = expo(s); return [T, d.P, d.Q, s.h, e.area, e.nb, s]; });
    const NN = N * N; ZG.a.fill(0); for (let z = 1; z <= 3; z++) { const s = tbl[4 - z][6]; for (let k = 0; k < NN; k++) if (HAND[k] < s.h && !(s.prot && townM[k])) ZG.a[k] = z; }
    chart(); scene(); board(); legend();
  }
  function scene() {
    const cw = TT.W / (N - 1), Hl = +P.lev, gg = TT.grid();
    HS.put(houses.map((q, n) => [q.i, q.j, DCOL(res.dep[n]), q.town ? 1 : 0.85]), 0.1);
    for (let q = 0; q < LV.n; q++) { const c = levC[q]; if (!c || !(Hl > 0)) { LV.hide(q); continue; } const [x, y, z] = lxyz(TT, gg, c[0], c[1]);
      LV.set(q, x, y - 0.02, z, cw * 0.9, Hl * TT.vS + 0.03, cw * 0.9); LV.color(q, S.over ? "#b91c1c" : "#78716c"); }
    water(); paint();
  }
  const hNow = () => h0 + (S.h - h0) * ease(st.anim);
  function water() {
    const hd = hNow(), pr = S.prot, NN = N * N; for (let k = 0; k < NN; k++) wsA[k] = HAND[k] < hd && !(pr && townM[k]) ? DZ[k] + hd : NaN;
    WS.set(wsA, g); WS.mesh.visible = WS.mesh.visible && P.view === "depth";
  }
  function paint() {
    const v = P.view; if (v === "zones") { st.zv = 1; X.step(4); }
    const hp = hyp(zmn, zr);
    if (v === "zones") TT.recolor({ g: ZG, fn: (z, i, j) => { const b = hp(g.a[j * N + i]); return z > 0 ? mixc(b, ZRGB[z], 0.75) : mixc(b, [150, 150, 150], 0.35); } });
    else if (v === "hand") TT.recolor({ g: HG, fn: (d) => cmap("viridis", clamp(d / 15, 0, 1)) });
    else TT.recolor(hp);
    WS.mesh.visible = v === "depth" && WS.mesh.visible; if (v === "depth" && !WS.mesh.visible) water();
  }
  function legend() {
    const c = ovClear(ov), v = P.view;
    if (v === "zones") { ov.title(SM ? "Эрсдэлийн бүс" : "Үерийн эрсдэлийн бүс (давтагдах хугацаагаар)"); swatches(c, ov.W, ov.H, [["10 жил", ZCOL[3]], ["50 жил", ZCOL[2]], ["100 жил", ZCOL[1]], ["Аюулгүй",
      "#94a3b8"]], 1); }
    else if (v === "hand") { ov.title(SM ? "HAND, м" : "HAND — ойрын голоос дээших өндөр, м"); legendBar(c, (d) => cmap("viridis", clamp(d / 15, 0, 1)), 0, 15, 10, 8, ov.W - 20, 14, "", LB); }
    else { ov.title(SM ? `Гүн · h = ${nf(S.h, 1)} м` : `Үерийн гүн: T = ${D.T} жил, h = ${nf(S.h, 2)} м`); swatches(c, ov.W, ov.H, [["< 0.5 м", "#facc15"], ["0.5–1.5", "#f97316"], ["> 1.5 м", "#dc2626"], ["Хуурай",
      "#f1f5f9"]], 1); }
  }
  function chart() {
    const n = ser.length, srt = ser.slice().sort((a, b) => b - a), pts = srt.map((x, q) => { const Tq = (n + 1) / (q + 1); return [+gumY(Tq).toFixed(3), +x.toFixed(2)]; }).reverse();
    X.plotSet(0, pts); X.plotSet(1, [[-1.6, +(fit.u - 1.6 * fit.a).toFixed(2)], [4.7, +(fit.u + 4.7 * fit.a).toFixed(2)]]); const y = gumY(+P.T);
    X.plotSet(2, [[+y.toFixed(3), 0], [+y.toFixed(3), +D.P.toFixed(2)]]);
  }
  function board() {
    const c = bclr(bd, `Үерийн тооцоо: T = ${D.T} жил, ${COVER[P.cover]?.[0] ?? ""}`), W = bd.cw - 48; let y = 66;
    const L1 = [`Сав газар: A = ${nf(D.A, 0)} км², гол сувгийн урт L ≈ ${nf(D.L, 1)} км (Хакийн хууль), налуу S = ${nf(D.S * 1000, 0)} ‰`,
      `Төвлөрөх хугацаа (Кирпич): tc = 0.0195·L^0.77·S^−0.385 = ${fmtMin(D.tc)}`,
      `Гумбел (30 жил): x̄ = ${nf(fit.m, 1)} мм, σ = ${nf(fit.sd, 1)} мм → P${D.T} = u + α·y = ${nf(D.P, 1)} мм`,
      `Мононобе: i = (P/24)·(24/tc)^(2/3) = ${nf(D.i, 1)} мм/ц`,
      `Рационал: Q = 0.278·C·i·A = 0.278 × ${nf(D.C, 2)} × ${nf(D.i, 1)} × ${nf(D.A, 0)} = ${nf(D.Q, 1)} м³/с`,
      `HAND муруй (n = ${NMAN}, S = ${nf(Sr * 1000, 1)} ‰): h = ${nf(S.h, 2)} м, үерт ${nf(res.area, 2)} км²` + (+P.lev > 0 ? (S.over ? " — ДАЛАН ХАЛИСАН" : ` — далан тогтсон (орой ${nf(levB + +P.lev, 1)} м)`) : ""),
      `Өртсөн: ${res.nb} барилга, ${res.np} хүн · гүн < 0.5 м: ${res.cls[0]}, 0.5–1.5 м: ${res.cls[1]}, > 1.5 м: ${res.cls[2]}`];
    L1.forEach((t, q) => { btxt(c, t, 24, y, q === 4 || q === 5 ? 23 : 21, q === 4 ? "#1d4ed8" : q === 5 && S.over ? "#b91c1c" : "#0f172a", q === 4 ? 800 : 600, W); y += 42; });
    y += 8; const cx = [24, 170, 330, 510, 660, 850], hd = ["T, жил", "P, мм", "Q, м³/с", "h, м", "Үерт, км²", "Барилга"]; c.fillStyle = "#e2e8f0"; c.fillRect(16, y - 4, bd.cw - 32, 36);
    hd.forEach((t, q) => btxt(c, t, cx[q], y, 20, "#334155", 800, 160)); y += 40;
    tbl.forEach((r) => { const on = r[0] === D.T; if (on) { c.fillStyle = "#dbeafe"; c.fillRect(16, y - 4, bd.cw - 32, 34); }
      [String(r[0]), nf(r[1], 1), nf(r[2], 1), nf(r[3], 2), nf(r[4], 2), String(r[5])].forEach((t, q) => btxt(c, t, cx[q], y, 20, "#0f172a", on ? 800 : 600, 150)); y += 36; });
    btxt(c, "Хурын цуваа, C, Маннингийн n — сургалтын утга; рационал арга жижиг (< 25–50 км²) сав газарт.", 24, bd.ch - 38, 17, "#64748b", 600, W); bd.dirty();
  }
  function rec() {
    const g0 = +P.guess, okG = g0 > 0 && Math.abs(g0 / D.Q - 1) <= 0.1;
    X.row([D.T, COVER[P.cover][0].split(" (")[0], nf(D.C, 2), nf(D.i, 1), nf(D.Q, 1), g0 > 0 ? nf(g0, 0) + (okG ? " ✓" : " ✗") : "—", nf(S.h, 2), nf(res.area, 2), res.nb, res.np,
      +P.lev > 0 ? `${nf(+P.lev, 1)}${S.over ? " (халисан)" : ""}` : "—"]);
    st.log.push([D.T, P.cover, +P.area, +P.chs, +P.lev, +D.Q.toFixed(3), +S.h.toFixed(3), +res.area.toFixed(4), res.nb, res.np, g0, S.over ? 1 : 0]); if (st.log.length > 40) st.log.shift();
    X.step(1); X.note(`Бүртгэв: T = ${D.T} жил — Q = ${nf(D.Q, 1)} м³/с, ${res.nb} барилга өртсөн`);
  }
  function score() {
    const L0 = st.log, Ts = new Set(L0.map((q) => q[0])), c1 = Ts.size >= 3, c2 = L0.some((q) => q[10] > 0 && Math.abs(q[10] / q[5] - 1) <= 0.1);
    const same = (a, b) => a[0] === b[0] && a[2] === b[2] && a[3] === b[3], c3 = L0.some((a) => L0.some((b) => same(a, b) && a[1] !== b[1] && a[4] === b[4]));
    const c4 = L0.some((a) => L0.some((b) => same(a, b) && a[1] === b[1] && a[4] === 0 && b[4] > 0)), c5 = !!st.zv, c6 = !!st.ran;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0), t100 = tbl[3], t10 = tbl[1];
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${Ts.size} өөр давтагдах хугацаагаар тооцсон (≥ 3, 20)<br>${ok(c2)} Рационал томьёогоор Q-г өөрөө бодож, загвартай ±10 %-д тааруулсан (20)<br>` +
      `${ok(c3)} Газрын бүрхэвчийн нөлөөг (бусад нөхцөл ижил) харьцуулсан (15)<br>${ok(c4)} Далангүй ба далантай хувилбарыг харьцуулсан (20)<br>${ok(c5)} Эрсдэлийн бүсийн зураглалыг үзсэн (10)<br>` +
      `${ok(c6)} Үерийн түвшин өсөхийг дуурайлгаж, өртсөн барилгыг тоолсон (15)<br>Энэ сав газарт: 10 жилийн үер Q = ${nf(t10[2], 1)} м³/с (${t10[5]} барилга), 100 жилийн Q = ${nf(t100[2], 1)} м³/с ` +
      `(${t100[5]} барилга). Лавлах: ой → хотжсон бүрхэвч оргил урсацыг ≈ 5 дахин (C 0.15 → 0.78) өсгөнө; далан нь хамгаалсан талыг хуурай байлгах боловч сувгийг нарийсгаж эсрэг эргийн түвшинг өсгөнө.`);
    X.step(5);
  }
  return {
    title: "Голын сав газрын үерийн эрсдэл: Гумбел, рационал арга, HAND, далан",
    goal: "Сав газрын <b>талбай, налуу, газрын бүрхэвч, хур тунадас</b>-аар үерийн <b>оргил урсац</b>-ыг рационал аргаар (Q = 0.278·C·i·A) тооцож, хурын цувааг " +
      "<b>Гумбелийн тархалт</b>-аар тааруулан давтагдах хугацааг (2–100 жил) тодорхойлох; DEM-ээс <b>HAND</b> ба түвшин–урсацын муруйгаар үерт автах талбай, " +
      "<b>эрсдэлийн бүс</b>, өртөх барилга, хүн амыг үнэлж, <b>далан</b>-гийн нөлөөг шинжлэх.",
    kit: ["Голын хөндийн DEM 3.84 × 3.84 км (сургалтын загвар)", "30 жилийн хоногийн хамгийн их хурын цуваа (сургалтын)", "Гумбелийн магадлалын график",
      "HAND (ойрын голоос дээших өндөр) ба синтетик түвшин–урсацын муруй", "Усны түвшний рейк, хур тунадас хэмжигч", "Тохируулдаг өндөртэй далан"],
    theory: "<b>Гумбел:</b> x<sub>T</sub> = u + α·y<sub>T</sub>, y<sub>T</sub> = −ln(−ln(1 − 1/T)), α = √6·σ/π, u = x̄ − 0.5772·α (моментийн арга); график дээр ажиглалтыг T = (n + 1)/m (Вейбулл) байрлалаар.<br>" +
      "<b>Төвлөрөх хугацаа (Кирпич):</b> t<sub>c</sub> = 0.0195·L<sup>0.77</sup>·S<sup>−0.385</sup> (мин; L — м, S — м/м). Голын урт L Хакийн хуулиар: L = 1.4·A<sup>0.6</sup> (миль).<br>" +
      "<b>Эрчим (Мононобе):</b> i = (P<sub>24</sub>/24)·(24/t<sub>c</sub>)<sup>2/3</sup>. <b>Рационал арга:</b> Q = 0.278·C·i·A (м³/с; i — мм/ц, A — км²), C — урсацын коэффициент " +
      "(ой 0.15 … хотжсон 0.78, сургалтын утга); жижиг сав газарт (< 25–50 км²) хэрэглэнэ.<br>" +
      "<b>HAND:</b> нүд бүрийн өндрийг урсгалын замаар хүрэх гол сувгийн өндрөөс хассан утга. Түвшин h-д HAND &lt; h нүд үерт автна, гүн = h − HAND. " +
      "<b>Синтетик муруй:</b> A(h) = Σ(h − HAND)·Δ²/L, B(h) = N·Δ²/L, Q = (1/n)·A·R<sup>2/3</sup>·S<sup>1/2</sup> (Маннинг, R ≈ A/B).<br>" +
      "<b>Далан</b> хамгаалсан хэсгийг урсгалаас хасна — нэг Q-д түвшин өснө; түвшин далангийн оройгоос давбал тосгон бүрэн автна. Эрсдэлийн бүс: 10/50/100 жилийн үерийн хүрээ.",
    safety: "Компьютерийн загвар; хурын цуваа ба коэффициентууд сургалтын утга. Бодит үерийн зураглалд олон жилийн гидрометрийн ажиглалт, нарийвчилсан DEM, гидравлик загвар шаардлагатай. " +
      "Үерийн үед голын эрэг, гүүрэн дээр бүү оч; 0.5 м урсгалтай ус хүнийг, 0.6 м машиныг урсгаж чадна. Сэрэмжлүүлэг ирвэл өндөрлөг газар руу шилжинэ.",
    steps: ["Гумбелийн графикаас 30 жилийн хурын цуваа, тааруулсан шулууныг уншиж, давтагдах хугацааг 2 → 100 жил болгоно.",
      "Самбарын tc, i, C, A-аар Q = 0.278·C·i·A-г өөрөө бодож «Таны тооцоо Q»-д оруулаад «Хэмжилт бүртгэх».",
      "Газрын бүрхэвчийг ой → хотжсон болгож оргил урсац, үерийн талбайг харьцуулж бүртгэнэ.", "«Үер дуурайх»-аар усны түвшин өсөхийг харж, өртсөн барилга, хүн амыг тоолно.",
      "Далан (1–4 м) барьж тосгон хамгаалагдах эсэхийг харьцуулж, «Эрсдэлийн бүс» зураглалыг үзнэ.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "T", n: "Давтагдах хугацаа", opts: TRET.map((t) => [t, `${t} жил (${nf(100 / t, 0)} %)`]), v: 10 },
      { k: "cover", n: "Газрын бүрхэвч (C)", opts: CVK.map((k) => [k, `${COVER[k][0]} — ${COVER[k][1]}`]), v: "steppe" },
      { k: "area", n: "Сав газрын талбай A", u: "км²", min: 2, max: 80, step: 1, v: 25 },
      { k: "chs", n: "Гол сувгийн налуу S", u: "‰", min: 2, max: 40, step: 1, v: 8 },
      { k: "lev", n: "Далангийн өндөр", u: "м", min: 0, max: 4, step: 0.5, v: 0 },
      { k: "view", n: "Зураглал", opts: [["depth", "Үерийн гүн (3D ус)"], ["zones", "Эрсдэлийн бүс 10/50/100"], ["hand", "HAND (голоос дээших өндөр)"]], v: "depth" },
      { k: "guess", n: "Таны тооцоо Q", u: "м³/с", min: 0, max: 400, step: 0.5, v: 0 },
    ],
    actions: [{ k: "run", n: "Үер дуурайх", icon: "play", pri: true }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ сав газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Гумбелийн бууруулсан хувьсагч y", y: "Хоногийн хамгийн их хур, мм", type: "both", series: [{ n: "Ажиглалт (30 жил)", c: "#2563eb" }, { n: "Гумбелийн шулуун", c: "#dc2626" }, { n: "Сонгосон T",
      c: "#16a34a" }] },
    cols: ["T, жил", "Бүрхэвч", "C", "i, мм/ц", "Q, м³/с", "Таны Q", "h, м", "Үерт, км²", "Барилга", "Хүн", "Далан, м"],
    view: K.view({ w: 17, h: 8.4, target: [0.5, SM ? 2.4 : 1.3, 0], dir: [0, 1.05, 1] }),
    reset() { st.seed = seed0(); st.anim = 1; st.play = 0; st.zv = 0; st.ran = 0; st.log = []; X.clearRows(); X.result(null); X.act("run", { n: "Үер дуурайх", icon: "play" }); build(); },
    onParam(k) {
      if (k === "view") { paint(); legend(); return; } if (k === "guess") { X.step(1); return; }
      calc(); X.step(k === "T" ? 0 : k === "cover" ? 2 : k === "lev" ? 4 : 0);
    },
    onAction(k) {
      if (k === "run") { if (st.play) { st.play = 0; X.act("run", { n: "Үер дуурайх", icon: "play" }); } else { if (st.anim >= 1) st.anim = 0; st.play = 1; st.ran = 1; X.act("run", { n: "Зогсоох", icon: "pause" });
        X.step(3); } }
      else if (k === "rec") rec(); else if (k === "chk") score();
      else if (k === "new") { st.seed = seed0(); st.anim = 1; st.play = 0; X.act("run", { n: "Үер дуурайх", icon: "play" }); build(); X.note("Шинэ сав газар (seed)"); }
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!TT) return; const raining = st.play && st.anim < 0.75;
      if (st.play) { st.anim = Math.min(1, st.anim + dt / 6); gt += dt; if (gt >= 0.125 || st.anim >= 1) { gt = 0; water(); } if (st.anim >= 1) { st.play = 0; X.act("run", { n: "Үер дуурайх", icon: "play" }); } }
      const x0 = TT.g.position.x, z0 = TT.g.position.z;
      for (let q = 0; q < pp.length; q++) { const p = pp[q]; if (!raining) { PT.hide(q); continue; } p[2] -= dt * 1.6; if (p[2] < 0) p[2] += 1; PT.set(q, x0 + p[0] * TT.W, 0.4 + p[2] * 3.2, z0 + p[1] * TT.D); }
      PT.flush();
    },
    read: () => (!D ? [] : [["Давтагдах хугацаа", String(D.T), "жил"], ["Хоногийн хур P_T", nf(D.P, 1), "мм"], ["Төвлөрөх хугацаа tc", nf(D.tc, 0), "мин"], ["Хурын эрчим i", nf(D.i, 1), "мм/ц"],
      ["Оргил урсац Q", nf(D.Q, 1), "м³/с"], ["Усны түвшин (HAND)", nf(S.h, 2), "м"], ["Үерт автсан талбай", nf(res.area, 2), "км²"], ["Өртсөн барилга", `${res.nb} / ${houses.length}`],
      ["Өртсөн хүн ам", String(res.np), "хүн"], ["Далан", +P.lev > 0 ? (S.over ? "халисан" : "тогтсон") : "байхгүй"]]),
    busy: () => !!st.play,
    snap: () => pack({ seed: st.seed, anim: +st.anim.toFixed(4), play: st.play, zv: st.zv, ran: st.ran, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.anim = num(s.anim, 0, 1, 1); st.play = s.play ? 1 : 0; st.zv = s.zv ? 1 : 0; st.ran = s.ran ? 1 : 0;
      X.act("run", st.play ? { n: "Зогсоох", icon: "pause" } : { n: "Үер дуурайх", icon: "play" });
      st.log = rowsOf(s.log, 40, 12).map((q) => [oneOf(q[0], TRET, 10), oneOf(q[1], CVK, "steppe"), num(q[2], 2, 80, 25), num(q[3], 2, 40, 8), num(q[4], 0, 4, 0), num(q[5], 0, 1e5, 0), num(q[6], 0, 100, 0),
        num(q[7], 0, 1e3, 0), Math.round(num(q[8], 0, 1e3, 0)), Math.round(num(q[9], 0, 1e4, 0)), num(q[10], 0, 1e4, 0), q[11] ? 1 : 0]);
      if (sd !== st.seed) { st.seed = sd; build(); } else calc();
    },
    dispose() { WS?.dispose(); },
  };
};

/* ======================= glof — мөсөн голын нуурын үер ======================= */
const GMETH = { fro: ["Фрёлих (1995)", "Q = 0.607·V^0.295·H^1.24"], pop: ["Попов (1991)", "Q = 0.0048·V^0.896"], hug: ["Хуггель нар (2002)", "Q = 0.00077·V^1.017"] }, GMK = Object.keys(GMETH);
const qPeak = (m, V, H) => (m === "pop" ? 0.0048 * Math.pow(V, 0.896) : m === "hug" ? 0.00077 * Math.pow(V, 1.017) : 0.607 * Math.pow(V, 0.295) * Math.pow(Math.max(1, H), 1.24));
const VILN = ["Тосгон А", "Тосгон Б", "Тосгон В"], VILC = ["#f97316", "#a855f7", "#0ea5e9"];
M.glof = (X, K, B, G) => {
  const P = X.p, SM = K.small, ov = ovl(X, K), NH = G.low ? 97 : 129, NW = G.low ? 31 : 41, CELL = 14400 / (NH - 1), NMAN = 0.1, QB = 6, KATT = 110;
  const st = { seed: seed0(), t: 0, play: 0, ran: 0, log: [] };
  let g0 = null, g = null, TT = null, WS = null, cx = null, zf = null, jD = 0, lk = null, xs = null, Ss = null, Bw = null, vil = [], H = null, wsA = null, HS = null, PT = null, pp = [], gt = 0, gtb = 0;
  let sensor = null, sOn = null, sOff = null, lastNotch = -1, carveKey = "";
  const bd = G.board(1024, 520, { w: 8.6, at: [0.2, 0, -2.05], tilt: -0.12, title: "Мөсөн голын нуурын үер — сэрэмжлүүлгийн хүснэгт" });
  const lbV = VILN.map((n) => K.label(n, [0, 0, 0])), lbL = K.label("Мөсөн голын нуур", [0, 0, 0], { wide: true }), lbS = K.label("Сэрэмжлүүлгийн цэг", [0, 0, 0], { cls: "hot", wide: true });
  function dem() { // U хэлбэрийн мөстлөгийн хөндий (хойноос урагш урсана), хажуу хана, хяр — seed-ээр
    const w = NW, h = NH, Nz = GK.noise(hash(st.seed, "glof")), R = rx(hash(st.seed, "glof", 1)), ph = R() * TAU, Wv = 650, Hs = 520 + 140 * R(), O4 = { oct: 4 }, O3 = { oct: 3 };
    g0 = grid(w, h, 0, CELL); cx = new Float32Array(h); zf = new Float32Array(h); const s0 = Math.sin(TAU * 0.3 * 1.15 + ph);
    for (let j = 0; j < h; j++) { const v = j / (h - 1); cx[j] = (w - 1) / 2 + (w - 1) * 0.12 * (Math.sin(TAU * v * 1.15 + ph) - s0) * sstep(0.25, 0.45, v); zf[j] = 2350 + 1400 * Math.pow(1 - v, 1.35); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = i * CELL / 3840, y = j * CELL / 3840, d = Math.abs(i - cx[j]) * CELL, q = Math.min(d / (1.6 * Wv), 1);
      g0.a[j * w + i] = zf[j] + Hs * Math.pow(q, 1.8) * (0.8 + 0.4 * (0.5 + 0.5 * Nz.fbm(x * 2, y * 2, O4))) + 160 * q * q * Nz.ridged(x * 3, y * 3, O3) + 5 * Nz.fbm(x * 9, y * 9, O3); }
    jD = Math.round(h * 0.22); carveKey = "";
  }
  function carve() { // нуурын хонхор (параболоид), хажуугийн морен, морен далан — V ба H-аас
    const key = `${P.V}|${P.Hd}`; if (key === carveKey && g) return false; carveKey = key;
    const w = NW, Vm = +P.V * 1e6, Hd = +P.Hd, Dmax = 1.2 * Hd, Ar = Vm / (Dmax / 2), b = Math.sqrt(Ar / (1.7 * Math.PI)) / CELL, a = 1.7 * b, jc = jD - a - 0.6, zc = zf[jD] + Hd, zL = zc - 4;
    g = GK.gclone(g0); const A = g.a; lk = { a, b, jc, zc, zL, Dmax, mask: new Uint8Array(w * NH) };
    for (let j = 0; j < jD + 3; j++) for (let i = 0; i < w; i++) { const k = j * w + i, r = Math.hypot((i - cx[j]) / b, (j - jc) / a);
      if (j < jD && r < 1) { A[k] = Math.min(A[k], zL - Dmax * (1 - r * r) - 0.5); lk.mask[k] = 1; }
      else if (j < jD && r < 1.5) A[k] = Math.max(A[k], zL + 3 + 10 * (1.5 - r));
      if (j >= jD - 1) { const d = Math.abs(i - cx[j]) * CELL, q = d / 1300; if (q < 1) A[k] = Math.max(A[k], zc - (j - jD + 1) * Hd * 0.3 - 30 * q * q); } }
    return true;
  }
  function notch(f) { // далангийн эвдрэл: тэнхлэгийн 3 нүдийг fb·H хүртэл ухна
    const Hb = +P.fb / 100 * +P.Hd, z = lk.zc - Hb * clamp(f, 0, 1), w = NW; for (let j = jD - 1; j <= jD + 1; j++) for (let di = -1; di <= 1; di++) { const i = Math.round(cx[j]) + di, k = j * w + i;
      const base = g0.a[k], d = Math.abs(i - cx[j]) * CELL, q = d / 1300, top = Math.max(base, lk.zc - (j - jD + 1) * +P.Hd * 0.3 - 30 * q * q); g.a[k] = Math.max(base, Math.min(top, z + Math.abs(di) * Hb * 0.25)); }
  }
  function hydro() {
    const Vm = +P.V * 1e6, Hd = +P.Hd, fb = +P.fb / 100, Hb = fb * Hd, fr = 1 - Math.pow(Math.max(0, 1 - fb / 1.2), 2), Vr = Vm * fr, m = P.meth, Qp0 = qPeak(m, Vm, Hb), tf = 0.00254 * Math.pow(Vm, 0.53) * Math.pow(Hb,
      -0.9);
    const tb0 = 2 * Vr / Qp0, tp0 = Math.min(tf * 3600, 0.5 * tb0), h = NH, all = GMK.map((q) => qPeak(q, Vm, Hb));
    xs = new Float32Array(h); Ss = new Float32Array(h); Bw = new Float32Array(h); const R = rx(hash(st.seed, "glofB"));
    for (let j = jD + 1; j < h; j++) xs[j] = j === jD + 1 ? 0 : xs[j - 1] + Math.hypot(CELL, (cx[j] - cx[j - 1]) * CELL);
    for (let j = 0; j < h; j++) { const a0 = zf[Math.max(0, j - 3)], a1 = zf[Math.min(h - 1, j + 3)]; Ss[j] = clamp((a0 - a1) / ((Math.min(h - 1, j + 3) - Math.max(0, j - 3)) * CELL), 0.008, 0.2); }
    const ph = R() * TAU; for (let j = 0; j < h; j++) Bw[j] = 90 + 160 * (0.5 + 0.5 * Math.sin(j / h * 9 + ph));
    const Qx = new Float32Array(h), t0 = new Float32Array(h), hp = new Float32Array(h), hb = new Float32Array(h), dep = (Q, j) => Math.pow(Q * NMAN / (Bw[j] * Math.sqrt(Ss[j])), 0.6);
    for (let j = jD + 1; j < h; j++) { Qx[j] = Math.max(QB * 3, Qp0 * Math.exp(-xs[j] / (KATT * Math.cbrt(Vr)))); hp[j] = dep(Qx[j], j); hb[j] = dep(QB, j);
      const v = Qx[j] / (Bw[j] * hp[j]), c = v; t0[j] = j === jD + 1 ? 0 : t0[j - 1] + (xs[j] - xs[j - 1]) / c; }
    const jS = sensorRow(), tAl = t0[jS] + +P.td * 60;
    H = { Vr, Qp0, tf, tb0, tp0, Qx, t0, hp, hb, all, jS, tAl, dep, fr, Hb };
    H.vil = vil.map((V) => { const j = V.j, ta = t0[j], lead = ta - tAl, dep2 = hp[j], nf2 = V.hs.filter((q) => q.dz < dep2 - hb[j]).length;
      return { j, x: xs[j], ta, Q: Qx[j], dep: dep2, lead, safe: jS < j && lead >= +P.evac * 60, flooded: nf2, pop: V.pop }; });
    H.minLead = Math.min(...H.vil.map((q) => (jS < q.j ? q.lead : -Infinity))); H.nSafe = H.vil.filter((q) => q.safe).length;
    H.tEnd = Math.max(...H.vil.map((q) => q.ta + 2 * Vr / q.Q)) * 1.05;
  }
  const sensorRow = () => { const xk = +P.xs * 1000; let j = jD + 1; while (j < NH - 1 && xs[j] < xk) j++; return j; };
  const qAt = (j, t) => { if (!H || j <= jD) return 0; const Qp = H.Qx[j], tb = 2 * H.Vr / Qp, tp = H.tp0 * tb / H.tb0, u = t - H.t0[j]; return u <= 0 || u >= tb ? 0 : u < tp ? Qp * u / tp : Qp * (tb - u) / (tb - tp);
    };
  const relV = (t) => { const tb = H.tb0, tp = H.tp0; if (t <= 0) return 0; if (t >= tb) return 1; const qs = H.Qp0;
    const v = t < tp ? 0.5 * qs * t * t / tp : 0.5 * qs * tp + (qs * (t - tp) - 0.5 * qs * (t - tp) ** 2 / (tb - tp)) * 1;
    return clamp(v / H.Vr, 0, 1); };
  function villages() {
    const R = rx(hash(st.seed, "glofV")), h = NH, w = NW, fr = [0.38, 0.62, 0.88];
    vil = fr.map((f, q) => { const j = Math.round(jD + 2 + (h - jD - 6) * f + (R() - 0.5) * 4), hs = [];
      for (let n = 0; n < 7; n++) { const jj = clamp(j + R.int(-2, 2), 0, h - 1), side = n % 2 ? 1 : -1, ii = clamp(Math.round(cx[jj] + side * (1 + R.int(0, 2))), 0, w - 1);
        hs.push({ i: ii, j: jj, dz: g0.a[jj * w + ii] - bil(g0, cx[jj], jj) }); }
      return { j, hs, pop: 120 + R.int(0, 16) * 50, q }; });
  }
  function build() {
    dem(); villages(); carve();
    if (!TT) { TT = G.terrain(g, { size: 3.4, hx: 2, at: [0.3, 0, 0.75], color: colorFn, tag: "Мөстлөгийн хөндийн 3D загвар (4.5 × 14.4 км, сургалтын DEM)" }); TT.g.rotation.y = Math.PI / 2;
      WS = sheet(X, K, TT, g, { dmax: 8, op: 0.88, c0: "#a08a6c", c1: "#5b4632", c2: "#7cc3e6", c3: "#1d4f7c", dmax2: 40 }); wsA = new Float32Array(NW * NH); HS = town(K, TT, 24);
      sensor = new T.Group(); const pole = X.cyl(0.015, 0.02, 0.32, "#64748b", { m: 0.6 }), box = X.box(0.08, 0.06, 0.05, "#e5e7eb"); box.position.y = 0.2; sOn = X.sphere(0.03, "#ef4444", { e: "#ef4444" });
      sOff = X.sphere(0.03, "#22c55e", { e: "#22c55e" }); sOn.position.y = sOff.position.y = 0.34; sensor.add(pole, box, sOn, sOff); X.tag(sensor, "Сэрэмжлүүлгийн мэдрэгч (усны түвшин, дуу чимээ) ба дохиоллын станц");
        TT.g.add(sensor);
      PT = G.parts(G.low ? 90 : 180, { size: 0.06, color: "#a8a29e" }); const Rp = rx(hash(st.seed, "spray")); pp = Array.from({ length: PT.n }, () => [Rp(), Rp() - 0.5, Rp()]); }
    else TT.set(g, { rebase: true });
    lastNotch = -1; hydro(); place(); show(true);
  }
  function colorFn(z, i, j) { // хөндийн ёроол (нуга) → хад чулуу → цас; мөсөн гол, морен
    const d = Math.abs(i - cx[j]) * CELL, rel = z - zf[j], ice = j < (lk ? lk.jc - lk.a - 1 : 0) && d < 900;
    if (ice) return mixc([224, 242, 254], [176, 206, 226], clamp(d / 900, 0, 1));
    if (j >= jD - 1 && j <= jD + 2 && d < 1300 && z > zf[jD] + 2) return [146, 128, 106];
    let c = mixc([118, 146, 84], [128, 112, 92], clamp(rel / 220, 0, 1)); c = mixc(c, [112, 106, 100], clamp((rel - 220) / 260, 0, 1));
    return z > 4050 || rel > 720 ? mixc(c, [242, 246, 250], clamp(Math.max((z - 4050) / 150, (rel - 720) / 80), 0, 1)) : c;
  }
  function place() {
    const gg = TT.grid(), list = []; vil.forEach((V, q) => { V.hs.forEach((hh) => list.push([hh.i, hh.j, "#f1f5f9", 1])); const v = TT.c2w(cx[V.j], V.j, 0.42); lbV[q].at([v.x, v.y, v.z]); });
    HS.put(list, 0.085); vcol(); const jS = H.jS; TT.place(sensor, clamp(Math.round(cx[jS]) + 2, 0, NW - 1), jS); let v = TT.c2w(cx[jS] + 2, jS, 0.55); lbS.at([v.x, v.y, v.z]);
    v = TT.c2w(cx[Math.max(0, Math.round(lk.jc))], Math.max(0, lk.jc), 0.5); lbL.at([v.x, v.y, v.z]); void gg;
  }
  function vcol() { let n = 0; H.vil.forEach((V, q) => vil[q].hs.forEach((hh) => { const hit = st.t > 0 && qAt(hh.j, st.t) > 0 && hh.dz < H.dep(Math.max(QB, qAt(hh.j, st.t)), hh.j) - H.hb[hh.j];
    const was = st.t >= V.ta && hh.dz < V.dep - H.hb[V.j]; HS.color(n++, hit ? "#dc2626" : was ? "#f59e0b" : "#f1f5f9"); })); }
  function show(force) {
    const t = st.t, w = NW, h = NH, fN = clamp(t / (H.tf * 3600), 0, 1), nq = Math.round(fN * 8);
    if (force || nq !== lastNotch) { lastNotch = nq; notch(t > 0 ? fN : 0); TT.set(g); }
    const zl = lk.zL - H.Hb * relV(t) * 0.9; wsA.fill(NaN);
    for (let j = 0; j < h; j++) { if (j < jD) { for (let i = 0; i < w; i++) if (lk.mask[j * w + i]) wsA[j * w + i] = zl; continue; } if (j <= jD + 1) continue;
      const Q = Math.max(QB, qAt(j, t)), s = bil(g, cx[j], j) + H.dep(Q, j) * (Q > QB * 1.01 ? 1 : 0.6), c0 = Math.round(cx[j]);
      wsA[j * w + c0] = Math.max(s, g.a[j * w + c0] + 0.4); for (let i = c0 + 1; i < w; i++) { const k = j * w + i; if (g.a[k] < s) wsA[k] = s; else break; }
      for (let i = c0 - 1; i >= 0; i--) { const k = j * w + i; if (g.a[k] < s) wsA[k] = s; else break; } }
    WS.set(wsA, g, lk.mask); vcol(); const al = t >= H.tAl && st.ran; sOn.visible = al; sOff.visible = !al; board(); legend();
  }
  function legend() { const c = ovClear(ov); ov.title(SM ? `${fmtMin(st.t / 60)} · ${nf(qAt(H.jS, st.t), 0)} м³/с` : `Загварын хугацаа ${fmtMin(st.t / 60)} · мэдрэгч дээр ${nf(qAt(H.jS, st.t), 0)} м³/с`);
    swatches(c, ov.W, ov.H, [["Нуур, мөс", "#bae6fd"], ["Үерийн ус", "#7c6a58"], ["Үерт автсан", "#dc2626"], ["Өртсөн", "#f59e0b"]], 1); }
  function chart() {
    const tE = H.tEnd, js = [jD + 1, ...H.vil.map((q) => q.j)];
    js.forEach((j, s) => { const pts = []; for (let q = 0; q <= 90; q++) { const t = tE * q / 90; pts.push([+(t / 60).toFixed(2), +qAt(j, t).toFixed(1)]); } X.plotSet(s, pts); });
  }
  function board() {
    const c = bclr(bd, `Нуур ${nf(+P.V, 0)} сая м³, далан ${nf(+P.Hd, 0)} м → ${GMETH[P.meth][0]}`), W = bd.cw - 48; let y = 62;
    btxt(c, `Оргил зарцуулга: Фрёлих ${nf(H.all[0], 0)} · Попов ${nf(H.all[1], 0)} · Хуггель ${nf(H.all[2], 0)} м³/с; гарах эзлэхүүн ${nf(H.Vr / 1e6, 1)} сая м³ (${nf(H.fr * 100, 0)} %)`, 24, y, 20, "#1d4ed8", 700, W);
      y += 34;
    btxt(c, `Эвдрэлийн хугацаа (Фрёлих) ${nf(H.tf, 2)} ц · гидрографын суурь ${fmtMin(H.tb0 / 60)} · мэдрэгч ${nf(+P.xs, 1)} км, дохио ${fmtMin(H.tAl / 60)}-д`, 24, y, 20, "#0f172a", 600, W); y += 40;
    const cx2 = [24, 170, 280, 420, 560, 670, 790, 900], hd = ["Тосгон", "Зай, км", "Ирэх", "Оргил Q", "Гүн, м", "Хүн", "Үлдэх", "Төлөв"]; c.fillStyle = "#e2e8f0"; c.fillRect(16, y - 4, bd.cw - 32, 34);
    hd.forEach((t, q) => btxt(c, t, cx2[q], y, 19, "#334155", 800, 130)); y += 40;
    H.vil.forEach((V, q) => { const up = H.jS >= V.j; btxt(c, VILN[q], cx2[0], y, 20, VILC[q], 800, 140);
      [nf(V.x / 1000, 1), fmtMin(V.ta / 60), nf(V.Q, 0), nf(V.dep, 1), String(V.pop), up ? "—" : fmtMin(V.lead / 60)].forEach((t, n) => btxt(c, t, cx2[n + 1], y, 20, "#0f172a", 600, 120));
      btxt(c, up ? "✗ мэдрэгчээс дээр" : V.safe ? "✓ амжина" : "✗ амжихгүй", cx2[7], y, 19, V.safe ? "#15803d" : "#b91c1c", 800, 120); y += 40; });
    btxt(c, `Нүүлгэх хугацаа ${nf(+P.evac, 0)} мин, дамжуулах ${nf(+P.td, 0)} мин. Тосгон «амжина» = ирэх − дохио ≥ нүүлгэх хугацаа.`, 24, y + 6, 18, "#334155", 600, W);
    btxt(c, "Эмпирик томьёоны тархалт их (±50–100 %); долгионы бууралт, хурд — сургалтын загвар.", 24, bd.ch - 36, 17, "#64748b", 600, W); bd.dirty();
  }
  function rec() {
    const v = H.vil; X.row([GMETH[P.meth][0].split(" (")[0], nf(+P.V, 0), nf(+P.Hd, 0), nf(+P.fb, 0), nf(H.Qp0, 0), fmtMin(v[0].ta / 60), fmtMin(v[2].ta / 60), nf(+P.xs, 1), nf(+P.td, 0),
      Number.isFinite(H.minLead) ? fmtMin(H.minLead / 60) : "—", `${H.nSafe}/3`]);
    st.log.push([P.meth, +P.V, +P.Hd, +P.fb, +P.xs, +P.td, +P.evac, +H.Qp0.toFixed(1), +v[0].ta.toFixed(1), +v[1].ta.toFixed(1), +v[2].ta.toFixed(1), Number.isFinite(H.minLead) ? +H.minLead.toFixed(1) : -1e5,
      H.nSafe]);
    if (st.log.length > 40) st.log.shift(); X.step(H.nSafe === 3 ? 4 : 2); X.note(`Бүртгэв: Q = ${nf(H.Qp0, 0)} м³/с, аюулгүй нүүлгэх тосгон ${H.nSafe}/3`);
  }
  function score() {
    const L0 = st.log, c1 = L0.some((a) => L0.some((b) => a[0] !== b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3])), c2 = new Set(L0.map((q) => q[1] + "|" + q[2])).size >= 3, c3 = !!st.ran;
    const c4 = L0.some((q) => q[12] === 3), c5 = new Set(L0.map((q) => q[5])).size >= 2, sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 25 : 0) + (c5 ? 20 : 0), v = H.vil;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Ижил нуур, даланд 2-оос олон эмпирик аргыг харьцуулсан (20)<br>${ok(c2)} ${new Set(L0.map((q) => q[1] + "|" + q[2])).size} өөр эзлэхүүн/далангийн өндрөөр ` +
      `тооцсон (≥ 3, 20)<br>` +
      `${ok(c3)} Далан нурах, долгион тархахыг дуурайлгасан (15)<br>${ok(c4)} Гурван тосгон бүгд амжиж нүүх сэрэмжлүүлгийн цэгийн байршлыг олж бүртгэсэн (25)<br>${ok(c5)} Мэдээлэл дамжуулах хугацааны нөлөөг ` +
      `харьцуулсан (20)<br>` +
      `Одоогийн: далан дээр Q = ${nf(H.Qp0, 0)} м³/с → ${VILN[2]}-д ${nf(v[2].Q, 0)} м³/с (${nf(v[2].Q / H.Qp0 * 100, 0)} %), ирэх ${fmtMin(v[2].ta / 60)}. ` +
      "Лавлах: мэдэгдэж буй үерүүдэд оргил зарцуулга 10³–10⁴ м³/с, долгион 10–20 км-т 20–60 минутад хүрдэг; эзлэхүүн хадгалагдах тул оргил буурахад үер удаан үргэлжилнэ.");
    X.step(5);
  }
  return {
    title: "Мөсөн голын нуурын үер: морен далан нурах, долгион, сэрэмжлүүлэг",
    goal: "Мөсөн голын нуурын <b>морен далан нурах</b> үеийн оргил зарцуулгыг эмпирик томьёогоор (Фрёлих, Попов, Хуггель) тооцож, <b>үерийн долгион</b> хөндийгөөр тархах, " +
      "оргил буурах, тосгон бүрт <b>ирэх хугацаа</b>, усны гүнийг тодорхойлох; <b>сэрэмжлүүлгийн цэг</b>-ийн байршил, дамжуулах хугацаагаар өртөх суурингуудыг цагт нь нүүлгэх нөхцөлийг олох.",
    kit: ["Мөстлөгийн хөндийн DEM 4.5 × 14.4 км (сургалтын загвар)", "Морен далантай мөсөн голын нуур", "Далан эвдрэх эмпирик 3 томьёо", "Гурвалжин гидрограф, кинематик долгион",
      "Сэрэмжлүүлгийн мэдрэгч, дохиоллын станц", "Гурван тосгон (байшин, хүн ам)"],
    theory: "<b>Оргил зарцуулга</b> (V — м³, H — эвдрэлийн гүн, м): Фрёлих Q = 0.607·V<sup>0.295</sup>·H<sup>1.24</sup>; Попов (морен нуур) Q = 0.0048·V<sup>0.896</sup>; Хуггель нар Q = 0.00077·V<sup>1.017</sup>. " +
      "Эвдрэлийн хугацаа (Фрёлих) t<sub>f</sub> = 0.00254·V<sup>0.53</sup>·H<sup>−0.9</sup> ц.<br>" +
      "<b>Гарах эзлэхүүн:</b> параболоид нуурт V<sub>r</sub> = V·[1 − (1 − H<sub>b</sub>/D)²]. <b>Гурвалжин гидрограф:</b> суурь t<sub>b</sub> = 2·V<sub>r</sub>/Q<sub>p</sub>.<br>" +
      "<b>Тархалт:</b> өргөн сувагт гүн h = (Q·n/(B·√S))<sup>3/5</sup> (Маннинг, n = 0.1 — чулуу, мод зөөсөн урсгал), хурд v = Q/(B·h); оргилын хурд c ≈ v (хадгалалтаар кинематик 5/3·v-ээс удаан — сургалтын); ирэх " +
      "хугацаа t = Σ Δx/c. " +
      "Оргил Q(x) = Q<sub>p</sub>·exp(−x/(110·V<sub>r</sub><sup>1/3</sup>)) — бууралтын коэффициент сургалтын утга; эзлэхүүн хадгалагдах тул t<sub>b</sub>(x) уртасна.<br>" +
      "<b>Сэрэмжлүүлэг:</b> үлдэх хугацаа = ирэх − (мэдрэгч дээр ирэх + дамжуулах); үлдэх ≥ нүүлгэх хугацаа бол тосгон амжина.",
    safety: "Компьютерийн загвар. Мөсөн голын нуурт ойртох, морен далан дээр гарах нь нуранги, хадны уналт, гэнэтийн эвдрэлийн аюултай — зөвхөн мэргэжлийн багтай, хиймэл дагуулын ажиглалтаар хянана. " +
      "Сэрэмжлүүлэг ирвэл хөндийн ёроолоос хажуу тийш (дээш) шууд гарна; гүүр, голын эргээр бүү яв.",
    steps: ["Хөндий, нуур, морен далан, тосгодыг ажиглаж, «Далан нурах»-аар долгион тархахыг харна.", "Эзлэхүүн, далангийн өндөр, эвдрэх гүнийг өөрчилж оргил зарцуулгыг 3 аргаар харьцуулна.",
      "«Хэмжилт бүртгэх» — тосгон бүрийн ирэх хугацаа, гүнийг гидрографтай нь бүртгэнэ.", "Мэдээлэл дамжуулах ба нүүлгэх хугацааг өөрчилж сэрэмжлүүлгийн хугацааг харьцуулна.",
      "Сэрэмжлүүлгийн цэгийг зөөж гурван тосгон бүгд амжих байршлыг олоод бүртгэнэ.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "V", n: "Нуурын эзэлхүүн", u: "сая м³", min: 2, max: 80, step: 1, v: 20 },
      { k: "Hd", n: "Морен далангийн өндөр", u: "м", min: 15, max: 80, step: 1, v: 45 },
      { k: "fb", n: "Эвдрэлийн гүн (далангийн өндрөөс)", u: "%", min: 30, max: 100, step: 5, v: 70 },
      { k: "meth", n: "Оргил зарцуулгын томьёо", opts: GMK.map((k) => [k, `${GMETH[k][0]}: ${GMETH[k][1]}`]), v: "fro" },
      { k: "xs", n: "Сэрэмжлүүлгийн цэг (далангаас)", u: "км", min: 0, max: 6, step: 0.1, v: 1 },
      { k: "td", n: "Мэдээлэл дамжуулах хугацаа", u: "мин", min: 1, max: 30, step: 1, v: 5 },
      { k: "evac", n: "Нүүлгэх хугацаа", u: "мин", min: 5, max: 60, step: 1, v: 20 },
    ],
    actions: [{ k: "go", n: "Далан нурах", icon: "play", pri: true }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ хөндий", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа (эвдрэлээс), мин", y: "Зарцуулга, м³/с", type: "line", series: [{ n: "Далан", c: "#334155" }, { n: VILN[0], c: VILC[0] }, { n: VILN[1], c: VILC[1] }, { n: VILN[2], c: VILC[2] }] },
    cols: ["Арга", "V, сая м³", "H, м", "Эвдрэл, %", "Q далан, м³/с", "Ирэх А", "Ирэх В", "Мэдрэгч, км", "Дамжуулах, мин", "Хамгийн бага үлдэх", "Амжих"],
    view: K.view({ w: 13.6, h: 8.2, target: [0, SM ? 2.3 : 1.3, 0.2], dir: [0, 1.45, 1] }),
    reset() { st.seed = seed0(); st.t = 0; st.play = 0; st.ran = 0; st.log = []; X.clearRows(); X.result(null); X.act("go", { n: "Далан нурах", icon: "play" }); build(); chart(); },
    onParam(k) {
      if (k === "V" || k === "Hd") { carve(); lastNotch = -1; }
      hydro(); place(); show(true); chart(); X.step(k === "meth" || k === "V" || k === "Hd" || k === "fb" ? 1 : k === "td" || k === "evac" ? 3 : 4);
    },
    onAction(k) {
      if (k === "go") { if (st.play) { st.play = 0; X.act("go", { n: "Үргэлжлүүлэх", icon: "play" }); } else { if (st.t >= H.tEnd) st.t = 0; st.play = 1; st.ran = 1; X.act("go", { n: "Зогсоох", icon: "pause" });
        X.step(0); } }
      else if (k === "rec") rec(); else if (k === "chk") score();
      else if (k === "new") { st.seed = seed0(); st.t = 0; st.play = 0; X.act("go", { n: "Далан нурах", icon: "play" }); build(); chart(); X.note("Шинэ хөндий (seed)"); }
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!H) return;
      if (st.play) { st.t = Math.min(H.tEnd, st.t + dt * H.tEnd / 14); gt += dt; if (gt >= 0.125 || st.t >= H.tEnd) { gt = 0; show(false); }
        if (st.t >= H.tEnd) { st.play = 0; X.act("go", { n: "Далан нурах", icon: "play" }); } }
      gtb += dt; if (gtb < 1 / 30) return; gtb = 0;
      let fj = jD + 1; for (let j = jD + 1; j < NH; j++) if (st.t > 0 && st.t >= H.t0[j]) fj = j; const on = st.play && st.t > 0;
      for (let q = 0; q < pp.length; q++) { const p = pp[q]; if (!on) { PT.hide(q); continue; } p[2] += 0.08; if (p[2] > 1) { p[2] = 0; p[0] = (p[0] * 7.31 + 0.37) % 1; }
        const j = clamp(fj - p[0] * 3, jD + 1, NH - 1), v = TT.c2w(cx[Math.round(j)] + p[1] * 1.6, j, 0.02 + p[2] * 0.18); PT.set(q, v.x, v.y, v.z); }
      PT.flush();
    },
    read: () => (!H ? [] : [["Эвдрэх томьёо", GMETH[P.meth][0]], ["Оргил зарцуулга (далан)", nf(H.Qp0, 0), "м³/с"], ["Гарах эзлэхүүн", nf(H.Vr / 1e6, 1), "сая м³"], ["Эвдрэлийн хугацаа", nf(H.tf, 2), "ц"],
      ...H.vil.map((V, q) => [`${VILN[q]}: ирэх / гүн`, `${fmtMin(V.ta / 60)} / ${nf(V.dep, 1)} м`]), ["Хамгийн бага үлдэх хугацаа", Number.isFinite(H.minLead) ? fmtMin(H.minLead / 60) : "—"],
      ["Амжиж нүүх тосгон", `${H.nSafe} / 3`], ["Загварын хугацаа", fmtMin(st.t / 60)]]),
    busy: () => !!st.play,
    snap: () => pack({ seed: st.seed, t: +st.t.toFixed(2), play: st.play, ran: st.ran, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.play = s.play ? 1 : 0; st.ran = s.ran ? 1 : 0;
      X.act("go", st.play ? { n: "Зогсоох", icon: "pause" } : { n: "Далан нурах", icon: "play" });
      st.log = rowsOf(s.log, 40, 13).map((q) => [oneOf(q[0], GMK, "fro"), num(q[1], 2, 80, 20), num(q[2], 15, 80, 45), num(q[3], 30, 100, 70), num(q[4], 0, 6, 1), num(q[5], 1, 30, 5), num(q[6], 5, 60, 20),
        num(q[7], 0, 1e7, 0), num(q[8], 0, 1e7, 0), num(q[9], 0, 1e7, 0), num(q[10], 0, 1e7, 0), num(q[11], -1e5, 1e7, 0), Math.round(num(q[12], 0, 3, 0))]);
      if (sd !== st.seed) { st.seed = sd; build(); chart(); } else { carve(); hydro(); place(); chart(); }
      st.t = num(s.t, 0, H.tEnd, 0); lastNotch = -1; show(true);
    },
    dispose() { WS?.dispose(); },
  };
};

/* ======================= coast — далайн эргийн элэгдэл ======================= */
const PROT = { none: "Хамгаалалтгүй", groyne: "Хашлага далан (эргээс перпендикуляр)", wall: "Далайн хана (эргийн дагуу)", brk: "Давалгаа хаалт (далайд зэрэгцээ)", nour: "Элс нэмэх (жил бүр 30 000 м³)" };
const PRK = Object.keys(PROT), PRS = { none: "Хамгаалалтгүй", groyne: "Хашлага", wall: "Хана", brk: "Давалгаа хаалт", nour: "Элс нэмэх" };
M.coast = (X, K, B, G) => {
  const P = X.p, SM = K.small, ov = ovl(X, K), W = G.low ? 81 : 97, HH = Math.round((W - 1) * 0.7) + 1, CELL = 2400 / (W - 1), NN = W * HH, NOD = (W - 1) / 2 + 1, DX = 2 * CELL;
  const DEAN = 0.1, BH = 2, WB = 2 * CELL, TW = 8, KC = 0.39 / (16 * 1.65 * 0.6) * Math.sqrt(9.81 / 0.78), OCC = 0.1, YRS = 50, D2R = Math.PI / 180;
  const st = { seed: seed0(), t: 0, play: 0, maxT: 0, log: [] };
  let g = null, L0 = null, TT = null, WS = null, y0 = null, y0i = null, yd = null, Yr = null, Yb = null, simKey = "", baseKey = "", cur = null, houses = [], HS = null, ST = null, arW = null, arD = null, PT = null,
    pp = [], wsA = null, gt = 0, lastY = -1;
  const bd = G.board(1024, 720, { w: 6, at: [4.4, 0, -0.8], tilt: -0.3, title: "Эргийн шугамын загварын самбар" });
  const lbD = K.label("Элсэн дов", [0, 0, 0], { wide: true }), lbS = K.label("", [0, 0, 0], { cls: "hot" }), lbT = K.label("Суурин", [0, 0, 0]);
  const segA = Math.round(NOD * 0.36), segB = Math.round(NOD * 0.64), gN = Math.round(NOD * 0.5);
  function land() { // seed-ээр: анхны эргийн шугам, элсэн дов, ард нам дор газар
    const Nz = GK.noise(hash(st.seed, "coast")), R = rx(hash(st.seed, "coast", 1)), ph = R() * TAU, ys = (HH - 1) * 0.6; y0 = new Float32Array(W); yd = new Float32Array(W);
    for (let i = 0; i < W; i++) { const u = i / (W - 1); y0[i] = ys + 2.2 * Math.sin(TAU * u * 0.8 + ph) + 1.2 * Nz.n2(u * 3, 1.7); yd[i] = y0[i] - 3.6 + 0.6 * Nz.n2(u * 5, 4.2); }
    L0 = grid(W, HH, 0, CELL); for (let j = 0; j < HH; j++) for (let i = 0; i < W; i++) { const u = i / (W - 1), v = j / (HH - 1), hd = 4 + 4 * (0.5 + 0.5 * Nz.fbm(u * 4, 2.3, { oct: 3 }));
      const dune = hd * Math.exp(-(((j - yd[i]) / 1.3) ** 2)), low = 1.1 + Math.max(0, yd[i] - 4 - j) * 0.17 + 0.45 * Nz.fbm(u * 6, v * 6, { oct: 3 });
      L0.a[j * W + i] = j > yd[i] ? Math.max(BH, dune) : Math.max(low, dune); }
    y0i = new Float32Array(W); for (let i = 0; i < W; i++) { const n0 = Math.floor(i / 2), n1 = Math.min(NOD - 1, n0 + 1), f = i / 2 - n0; y0i[i] = y0[2 * n0] * (1 - f) + y0[2 * n1] * f; }
    g = grid(W, HH, 0, CELL); simKey = baseKey = "";
  }
  const hstar = () => { const He = +P.H0 * 1.6; return Math.max(1.5, 2.28 * He - 68.5 * He * He / (9.81 * TW * TW)); };
  const Lstar = () => Math.pow(hstar() / DEAN, 1.5), bruun = (S) => S * Lstar() / (BH + hstar());
  const Hb0 = () => 0.39 * Math.pow(9.81, 0.2) * Math.pow(TW * +P.H0 * +P.H0, 0.4); // Комар–Гаукрогер
  function sim(prot) { // нэг шугамын загвар: y (м, далай тийш +), жил бүрийн төлөв
    const th = +P.dir * D2R, hb = Hb0(), Dc = hstar() + BH, yw = new Float64Array(NOD), y = new Float64Array(NOD), Qc = new Float64Array(NOD + 1), Q = new Float64Array(NOD + 1), out = [];
    for (let n = 0; n < NOD; n++) { y[n] = y0[2 * n] * CELL; yw[n] = (y0[2 * n] - 1) * CELL; }
    for (let q = 1; q < NOD; q++) { const lee = prot === "brk" && q > segA && q <= segB ? 0.4 : 1; Qc[q] = KC * Math.pow(hb * lee, 2.5) * OCC * 3.156e7; }
    const eps = 2 * KC * Math.pow(hb, 2.5) * 0.6 * OCC * 3.156e7 / Dc, dt = Math.min(0.25, 0.4 * DX * DX / eps), ns = Math.ceil(1 / dt), h = 1 / ns, tip = (y0[2 * gN] + 4) * CELL;
    const nour = prot === "nour" ? 30000 / (Dc * (segB - segA + 1) * DX) : 0; out.push(Float32Array.from(y));
    for (let yr = 1; yr <= YRS; yr++) { for (let s = 0; s < ns; s++) {
      for (let q = 1; q < NOD; q++) Q[q] = Qc[q] * Math.sin(1.2 * (th - Math.atan((y[q] - y[q - 1]) / DX)));
      Q[0] = Q[1]; Q[NOD] = Q[NOD - 1];
      if (prot === "groyne") { const up = Q[gN] >= 0 ? y[gN - 1] : y[gN]; Q[gN] *= clamp(1 - (tip - up) / (1.5 * CELL), 0, 1); }
      for (let n = 0; n < NOD; n++) { y[n] += h * (Q[n] - Q[n + 1]) / (Dc * DX) + (n >= segA && n <= segB ? nour * h : 0); if (prot === "wall" && n >= segA && n <= segB && y[n] < yw[n]) y[n] = yw[n]; } }
      out.push(Float32Array.from(y)); }
    return { out, yw, Qm: Qc[1] * Math.sin(1.2 * th), hb, Dc };
  }
  function runs() {
    const kb = `${st.seed}|${P.H0}|${P.dir}`, ks = kb + "|" + P.prot; if (kb !== baseKey) { baseKey = kb; Yb = sim("none"); } if (ks !== simKey) { simKey = ks; Yr = P.prot === "none" ? Yb : sim(P.prot); }
  }
  function state(t) { // t жилийн шугам (багана бүрээр, мөрөөр) ба Брууны ухралттай
    const a = Math.min(YRS, Math.floor(t)), b = Math.min(YRS, a + 1), f = t - a, S = +P.slr / 1000 * t, R = bruun(S), yc = new Float32Array(W), yb = new Float32Array(W), wall = P.prot === "wall";
    for (let i = 0; i < W; i++) { const n = i / 2, n0 = Math.floor(n), n1 = Math.min(NOD - 1, n0 + 1), fn = n - n0, at = (O, q) => O.out[a][q] * (1 - f) + O.out[b][q] * f;
      let v = (at(Yr, n0) * (1 - fn) + at(Yr, n1) * fn - R) / CELL; const wv = (Yr.yw[n0] * (1 - fn) + Yr.yw[n1] * fn) / CELL;
      if (wall && n >= segA && n <= segB) v = Math.max(v, wv); yc[i] = v; yb[i] = (at(Yb, n0) * (1 - fn) + at(Yb, n1) * fn - R) / CELL; }
    return { t, S, R, yc, yb };
  }
  function shape(yc, S) { const A = g.a, La = L0.a; for (let j = 0; j < HH; j++) for (let i = 0; i < W; i++) { const k = j * W + i, s = (j - yc[i]) * CELL;
    A[k] = s > 0 ? S - DEAN * Math.pow(s, 2 / 3) : -s < WB ? Math.min(La[k], S + Math.min(BH, -s * 0.08)) : La[k]; } }
  function surge(S) { // шуурганы үер: далайгаас 4 хөршөөр холбогдсон, түвшнээс нам нүд
    const Ls = S + +P.surge + 0.2 * Hb0(), A = g.a, f = new Uint8Array(NN), q = new Int32Array(NN); let a = 0, b = 0;
    for (let i = 0; i < W; i++) { const k = (HH - 1) * W + i; if (A[k] < Ls) { f[k] = 1; q[b++] = k; } }
    while (a < b) { const k = q[a++], i = k % W, j = (k / W) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= W || jj >= HH) continue;
      const n = jj * W + ii; if (!f[n] && A[n] < Ls) { f[n] = 1; q[b++] = n; } } }
    let land = 0; for (let k = 0; k < NN; k++) if (f[k] && A[k] >= S) land++; return { f, Ls, area: land * CELL * CELL / 1e4 };
  }
  function build() {
    land(); runs(); shape(y0, 0);
    if (!TT) { TT = G.terrain(g, { size: 7.4, hx: 12, at: [-3.3, 0, 0.3], sea: 0, color: colorFn, tag: "Далайн эргийн 3D загвар (2.4 × 1.7 км, сургалтын DEM)" });
      WS = sheet(X, K, TT, g, { dmax: 2, op: 0.8, c0: "#7dd3fc", c1: "#1e3a8a" }); wsA = new Float32Array(NN); HS = town(K, TT, 60); ST = K.inst(K.boxGeo(), 60, { parent: TT.g, r: 0.9 });
      arW = G.arrow([0, -9, 0], [0, -9, 0.1], "#1d4ed8", 0.035); arD = G.arrow([0, -9, 0], [0, -9, 0.1], "#16a34a", 0.04);
      PT = G.parts(G.low ? 80 : 160, { size: 0.06, color: "#fbbf24" }); const Rp = rx(hash(st.seed, "sed")); pp = Array.from({ length: PT.n }, () => [Rp(), Rp()]); }
    else TT.set(g, { rebase: true });
    const R = rx(hash(st.seed, "coastH")), list = []; let jmin = Infinity; for (let i = 0; i < W; i++) jmin = Math.min(jmin, yd[i]);
    for (let j = Math.round(jmin - 14); j <= jmin - 4; j += 3) for (let i = 3 + (j % 2); i < W - 3; i += 4) if (R() < 0.72) list.push({ i, j: j + (R() - 0.5), front: false });
    for (let i = 4; i < W - 4; i += 7) list.push({ i, j: yd[i] + 1.6, front: true });
    houses = list.slice(0, 60); lastY = -1; show(true);
  }
  function colorFn(z, i, j) {
    const dn = j > yd[i] - 1.6, sand = [233, 214, 166]; if (dn && z < 9) return mixc(sand, [214, 190, 140], clamp((z - 2) / 6, 0, 1));
    return mixc([120, 150, 86], [170, 160, 110], clamp((z - 1) / 8, 0, 1));
  }
  function show(force) {
    runs(); cur = state(st.t); const key = Math.round(st.t * 4);
    if (force || key !== lastY) { lastY = key; shape(cur.yc, cur.S); TT.sea(cur.S); }
    const sg = surge(cur.S), on = !!P.storm; for (let k = 0; k < NN; k++) wsA[k] = on && sg.f[k] && g.a[k] >= cur.S - 0.05 ? sg.Ls : NaN; WS.set(wsA, g);
    let lost = 0, fl = 0; const hl = houses.map((q) => { const ii = Math.round(q.i), lo = q.front && cur.yc[ii] - q.j < WB / CELL + 0.3, k = clamp(Math.round(q.j), 0, HH - 1) * W + ii,
      f = !lo && sg.f[k] && g.a[k] < sg.Ls;
      if (lo) lost++; else if (f) fl++; return [q.i, q.j, lo ? "#57534e" : f ? "#dc2626" : q.front ? "#fde68a" : "#f1f5f9", q.front ? 1.25 : 1]; });
    HS.put(hl.filter((q, n) => !(q[2] === "#57534e" && houses[n].front)), 0.1);
    cur.lost = lost; cur.fl = on ? fl : 0; cur.flA = sg.area; cur.flN = fl; cur.Ls = sg.Ls;
    let sum = 0, mn = Infinity, mx = -Infinity; for (let i = 0; i < W; i++) { const d = (cur.yc[i] - y0i[i]) * CELL; sum += d; mn = Math.min(mn, d); mx = Math.max(mx, d); }
    cur.mean = sum / W; cur.ero = mn; cur.acc = mx; cur.areaLost = 0; for (let i = 0; i < W; i++) cur.areaLost += Math.max(0, (y0i[i] - cur.yc[i]) * CELL) * CELL; cur.areaLost /= 1e4;
    structs(); arrows(); chart(); board(); legend();
  }
  function structs() {
    const p = P.prot, gg = TT.grid(), cw = TT.W / (W - 1), list = [];
    if (p === "groyne") { const i = gN * 2; for (let s = -1; s <= 4; s += 0.5) list.push([i, y0[i] + s, cw * 0.9, cw * 0.55, "#57534e"]); }
    else if (p === "wall") for (let n = segA; n <= segB; n++) list.push([n * 2, y0[n * 2] - 1, cw * 2.1, cw * 0.4, "#9ca3af"]);
    else if (p === "brk") for (let n = segA; n <= segB; n += 1) list.push([n * 2, y0[n * 2] + 6, cw * 2, cw * 0.6, "#57534e"]);
    else if (p === "nour") for (let n = segA; n <= segB; n += 2) list.push([n * 2, cur.yc[n * 2] - 1.2, cw * 2.5, cw * 0.7, "#f5deb3"]);
    for (let q = 0; q < ST.n; q++) { const L1 = list[q]; if (!L1) { ST.hide(q); continue; } const [i, j, sx, sz, c] = L1, [x, , z] = lxyz(TT, gg, i, j), y = TT.yOf(Math.max(cur.S + 1.2, Math.min(bil(gg, i, j) + 0.6,
      cur.S + 3)));
      ST.set(q, x, TT.yOf(Math.min(bil(gg, i, j), cur.S)) - 0.02, z, p === "groyne" ? sz : sx, Math.max(0.02, y - TT.yOf(Math.min(bil(gg, i, j), cur.S)) + 0.02), p === "groyne" ? sx : sz); ST.color(q, c); }
  }
  function arrows() {
    const th = +P.dir * D2R, ic = (W - 1) / 2, jc = HH - 3, L1 = 9, a = TT.c2w(ic - Math.sin(th) * L1, jc + Math.cos(th) * L1 * 0.3, 0.15), b = TT.c2w(ic + Math.sin(th) * 2, jc - Math.cos(th) * 2, 0.15);
    arW.set(a, b); const Qm = Yr.Qm, Lq = clamp(Math.abs(Qm) / 2e5, 0.2, 1.6) * 10 * Math.sign(Qm || 1), jl = cur.yc[Math.round(ic)] + 1.2;
    arD.set(TT.c2w(ic - Lq / 2, jl, 0.12), TT.c2w(ic + Lq / 2, jl, 0.12)); lbS.at((() => { const v = TT.c2w(ic, jl + 2, 0.4); return [v.x, v.y, v.z];
      })()).set(`Зөөгдөл ${nf(Math.abs(Qm) / 1000, 0)} мянган м³/жил ${Qm >= 0 ? "→" : "←"}`);
    let v = TT.c2w(W * 0.2, yd[Math.round(W * 0.2)], 0.45); lbD.at([v.x, v.y, v.z]); const hs = houses.filter((q) => !q.front), ti = hs.reduce((s, q) => s + q.i, 0) / (hs.length || 1), tj = hs.reduce((s, q) => s + q.j,
      0) / (hs.length || 1);
    v = TT.c2w(ti, tj, 0.4); lbT.at([v.x, v.y, v.z]);
  }
  function legend() { const c = ovClear(ov); ov.title(SM ? `${nf(cur.t, 0)} жил · S +${nf(cur.S * 100, 0)} см` : `${nf(cur.t, 1)} дэх жил · түвшин +${nf(cur.S * 100, 0)} см · Брууны ухралт ${nf(cur.R, 1)} м`);
    swatches(c, ov.W, ov.H, [["Эрэг, дов", "#e9d6a6"], ["Нам газар", "#78965a"], ["Шуурганы үер", "#3b82f6"], ["Элэгдсэн", "#57534e"]], 1); }
  function chart() {
    const p0 = [], p1 = []; for (let i = 0; i < W; i += 2) { const x = +(i * CELL / 1000).toFixed(3); p0.push([x, +((cur.yc[i] - y0i[i]) * CELL).toFixed(2)]); p1.push([x, +((cur.yb[i] - y0i[i]) * CELL).toFixed(2)]); }
    X.plotSet(0, p0); X.plotSet(1, p1); X.plotSet(2, [[0, +(-cur.R).toFixed(2)], [+((W - 1) * CELL / 1000).toFixed(3), +(-cur.R).toFixed(2)]]);
  }
  function board() {
    const c = bclr(bd, `${PROT[P.prot].split(" (")[0]} · ${nf(cur.t, 1)} дэх жил`), Wd = bd.cw - 48, hb = Yr.hb, ab = 0.6 * +P.dir; let y = 64;
    const L1 = [`Давалгаа: H₀ = ${nf(+P.H0, 1)} м, T = ${TW} с → H_b = 0.39·g^0.2·(T·H₀²)^0.4 = ${nf(hb, 2)} м; өнцөг ${nf(+P.dir, 0)}° → α_b ≈ ${nf(ab, 0)}°`,
      `CERC: Q = 0.087·H_b^2.5·sin 2α_b → ${nf(Math.abs(Yr.Qm) / 1000, 0)} мянган м³/жил ${Yr.Qm >= 0 ? "зүүн тийш →" : "← баруун тийш"} (давалгаа 10 % хугацаанд)`,
      `Хаалтын гүн (Халлермайер) h* = ${nf(hstar(), 1)} м, идэвхтэй өргөн L* = (h*/A)^1.5 = ${nf(Lstar(), 0)} м, B = ${BH} м`,
      `Брууны дүрэм: R = S·L*/(B + h*) = ${nf(Lstar() / (BH + hstar()), 0)}·S → S = ${nf(cur.S * 100, 1)} см үед R = ${nf(cur.R, 1)} м`,
      `Шугамын өөрчлөлт: дундаж ${nf(cur.mean, 1)} м, хамгийн их элэгдэл ${nf(cur.ero, 1)} м, хуримтлал +${nf(cur.acc, 1)} м`,
      `Алдсан эргийн талбай ${nf(cur.areaLost, 2)} га, эргийн ${cur.lost} барилга элэгдэлд өртсөн`,
      `Шуурга: түрлэг ${nf(+P.surge, 1)} м + давалгааны өсөлт ${nf(0.2 * hb, 2)} м → ${nf(cur.Ls, 2)} м; үерт ${nf(cur.flA, 2)} га, ${cur.flN} барилга`];
    L1.forEach((t, q) => { btxt(c, t, 24, y, 21, q === 3 ? "#b45309" : q === 6 ? "#1d4ed8" : "#0f172a", q === 3 || q === 6 ? 800 : 600, Wd); y += 44; });
    const gx = 24, gy = y + 6, gw = bd.cw - 48, gh = bd.ch - gy - 56, ext = Math.max(5, ...Array.from(cur.yc, (v, i) => Math.abs((v - y0i[i]) * CELL)), ...Array.from(cur.yb, (v, i) => Math.abs((v - y0i[i]) * CELL)));
    c.strokeStyle = "#94a3b8"; c.lineWidth = 1.5; c.strokeRect(gx, gy, gw, gh); c.beginPath(); c.moveTo(gx, gy + gh / 2); c.lineTo(gx + gw, gy + gh / 2); c.stroke();
    for (const [Y, col] of [[cur.yb, "#94a3b8"], [cur.yc, "#2563eb"]]) { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < W; i++) { const xx = gx + i / (W - 1) * gw,
      yy = gy + gh / 2 - (Y[i] - y0i[i]) * CELL / ext * gh * 0.45; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); }
    btxt(c, `Δy, м (±${nf(ext, 0)}) — цэнхэр: сонгосон, саарал: хамгаалалтгүй`, gx + 8, gy + 6, 17, "#334155", 700, gw - 16);
    btxt(c, "K = 0.39, A = 0.1 м^⅓, давалгааны давтамж, хугарлын 0.6 — сургалтын утга.", 24, bd.ch - 36, 17, "#64748b", 600, Wd); bd.dirty();
  }
  function rec() {
    X.row([PRS[P.prot], nf(+P.H0, 1), nf(+P.dir, 0), nf(+P.slr, 0), nf(cur.t, 0), nf(Yr.Qm / 1000, 0), nf(cur.R, 1), nf(cur.mean, 1), nf(cur.ero, 1), cur.lost, P.storm ? `${cur.flN} (${nf(+P.surge, 1)} м)` : "—"]);
    st.log.push([P.prot, +P.H0, +P.dir, +P.slr, +P.surge, P.storm ? 1 : 0, +cur.t.toFixed(2), +(Yr.Qm / 1000).toFixed(2), +cur.mean.toFixed(3), +cur.ero.toFixed(3), cur.lost, cur.flN]);
      if (st.log.length > 40) st.log.shift();
    X.step(2); X.note(`Бүртгэв: ${PRS[P.prot]}, ${nf(cur.t, 0)} жил — дундаж ${nf(cur.mean, 1)} м`);
  }
  function score() {
    const L0g = st.log;
    const grp = {}; L0g.forEach((a) => { (grp[`${a[1]}|${a[2]}|${a[3]}`] ||= new Set()).add(a[0]); }); const c1 = Object.values(grp).some((s) => s.size >= 3);
    const c2 = L0g.some((q) => q[3] === 0) && L0g.some((q) => q[3] > 0), c3 = L0g.some((q) => q[2] > 0) && L0g.some((q) => q[2] < 0), c4 = L0g.some((q) => q[5] && q[4] >= 1.5), c5 = st.maxT >= 25;
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Ижил давалгаанд 3-аас олон хамгаалалтын хувилбарыг харьцуулсан (25)<br>${ok(c2)} Далайн түвшин дээшлэхгүй ба дээшлэх хувилбарыг харьцуулсан (Брууны дүрэм, ` +
      `20)<br>` +
      `${ok(c3)} Давалгааны чиглэл солигдоход зөөгдлийн чиглэл эсрэгшихийг бүртгэсэн (15)<br>${ok(c4)} ≥ 1.5 м түрлэгтэй шуурганы үерийн өртөлтийг бүртгэсэн (20)<br>${ok(c5)} Загварыг ≥ 25 жил ажиллуулсан (20)<br>` +
      `Одоогийн: зөөгдөл ${nf(Math.abs(Yr.Qm) / 1000, 0)} мянган м³/жил, Брууны харьцаа R/S = ${nf(Lstar() / (BH + hstar()), 0)} (лавлах 50–100). Хашлага далан дээд талдаа элс хуримтлуулж, ` +
      "доод талдаа элэгдэл үүсгэнэ; хана шугамыг барьж, урд талын эрэг (наран шарлагын газар) алга болно; элс нэмэх нь байнгын зардалтай боловч эргийг байгалийн хэвээр хадгална.");
    X.step(5);
  }
  return {
    title: "Далайн эргийн элэгдэл: эрэг дагуух зөөгдөл, хамгаалалт, түвшин дээшлэх",
    goal: "Давалгааны өндөр, чиглэлээс <b>эрэг дагуух хурдас зөөгдөл</b>-ийг (CERC) тооцож, нэг шугамын загвараар 50 жилийн <b>эргийн шугамын өөрчлөлт</b>-ийг харах; " +
      "<b>хашлага далан, далайн хана, давалгаа хаалт, элс нэмэх</b>-ийн нөлөөг харьцуулах; <b>Брууны дүрэм</b>-ээр далайн түвшин дээшлэхэд эрэг ухрах, шуурганы түрлэгээр суурин үерт автахыг үнэлэх.",
    kit: ["Элсэн эргийн DEM 2.4 × 1.7 км (Динийн профиль, элсэн дов — сургалтын загвар)", "Давалгааны үзүүлэлт (H₀, T, чиглэл)", "Нэг шугамын загвар (50 жил)",
      "Хамгаалалтын 4 хувилбар", "Брууны дүрэм, шуурганы түрлэг", "Эргийн суурин"],
    theory: "<b>Эвдрэх давалгаа (Комар–Гаукрогер):</b> H<sub>b</sub> = 0.39·g<sup>0.2</sup>·(T·H<sub>0</sub>²)<sup>0.4</sup>. <b>CERC:</b> Q = K/(16·(s − 1)·(1 − p))·√(g/γ)·H<sub>b</sub><sup>5/2</sup>·sin " +
      "2α<sub>b</sub>, " +
      "K = 0.39, s = 2.65, p = 0.4, γ = 0.78 (м³/с).<br><b>Нэг шугамын загвар (Пельнар-Консидер):</b> ∂y/∂t = −(1/D<sub>c</sub>)·∂Q/∂x, D<sub>c</sub> = h* + B. α<sub>b</sub> нь давалгаа ба эргийн шугамын " +
      "өнцөг — шугам эргэхэд зөөгдөл өөрчлөгдөнө. Хашлага далан Q-г хаана, хана y-г барина, давалгаа хаалтын ард H<sub>b</sub> буурна.<br>" +
      "<b>Динийн тэнцвэрт профиль:</b> h = A·x<sup>2/3</sup> (A ≈ 0.1 м<sup>1/3</sup> нарийн элсэнд). <b>Хаалтын гүн (Халлермайер):</b> h* = 2.28·H<sub>e</sub> − 68.5·H<sub>e</sub>²/(g·T²).<br>" +
      "<b>Брууны дүрэм:</b> R = S·L*/(B + h*) — профиль S-ээр дээшилж, R-ээр хуурай газар руу шилжинэ (R ≈ 50–100·S). <b>Шуурганы үер:</b> түвшин = S + түрлэг + 0.2·H<sub>b</sub> (давалгааны өсөлт).",
    safety: "Компьютерийн загвар; коэффициентууд сургалтын утга. Эрэг дээр хээрийн хэмжилт хийхдээ шуурга, түрлэгийн урьдчилсан мэдээг шалгаж, эвдэрч буй эрэг, хадны ирмэгт бүү ойрт. " +
      "Эргийн хамгаалалтыг сонгохдоо хөрш эргийн хэсэгт үзүүлэх нөлөөг (доод талын элэгдэл) заавал тооцно.",
    steps: ["Давалгааны өндөр, чиглэлийг өөрчилж эрэг дагуух зөөгдлийн хэмжээ, чиглэлийг (ногоон сум) ажиглана.", "«Загвар ажиллуулах»-аар 50 жилийн эргийн шугамын өөрчлөлтийг харна.",
      "Хамгаалалтын хувилбар бүрийг ажиллуулж «Хэмжилт бүртгэх» (ижил давалгаатай ≥ 3 хувилбар).", "Далайн түвшин дээшлэх хурдыг 0 ба 8–15 мм/жил болгож Брууны ухралтыг харьцуулна.",
      "Шуурганы түрлэгийг ≥ 1.5 м болгож «Шуурганы үер»-ийг асааж суурингийн өртөлтийг бүртгэнэ.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "H0", n: "Далайн давалгааны өндөр H₀", u: "м", min: 0.5, max: 3, step: 0.1, v: 1.5 },
      { k: "dir", n: "Давалгааны чиглэл (эргийн нормалаас)", u: "°", min: -45, max: 45, step: 5, v: 20 },
      { k: "prot", n: "Хамгаалалт", opts: PRK.map((k) => [k, PROT[k]]), v: "none" },
      { k: "slr", n: "Далайн түвшин дээшлэх хурд", u: "мм/жил", min: 0, max: 15, step: 1, v: 4 },
      { k: "surge", n: "Шуурганы түрлэг", u: "м", min: 0, max: 3, step: 0.1, v: 1 },
      { k: "storm", n: "Шуурганы үерийг харуулах", bool: true, v: false },
    ],
    actions: [{ k: "play", n: "Загвар ажиллуулах", icon: "play", pri: true }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ эрэг", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Эрэг дагуу зай, км", y: "Шугамын өөрчлөлт Δy, м", type: "line", series: [{ n: "Сонгосон хувилбар", c: "#2563eb" }, { n: "Хамгаалалтгүй", c: "#94a3b8" }, { n: "Брууны ухралт", c: "#d97706" }] },
    cols: ["Хамгаалалт", "H₀, м", "Чиглэл, °", "S, мм/жил", "Жил", "Q, мян. м³/жил", "R Бруун, м", "Дундаж Δy, м", "Их элэгдэл, м", "Элэгдсэн барилга", "Үерт барилга"],
    view: K.view({ w: 17, h: 8.4, target: [0.5, SM ? 2.4 : 1.3, 0], dir: [0, 1.05, 1] }),
    reset() { st.seed = seed0(); st.t = 0; st.play = 0; st.maxT = 0; st.log = []; X.clearRows(); X.result(null); X.act("play", { n: "Загвар ажиллуулах", icon: "play" }); build(); },
    onParam(k) { show(true); X.step(k === "prot" ? 2 : k === "slr" ? 3 : k === "surge" || k === "storm" ? 4 : 0); },
    onAction(k) {
      if (k === "play") { if (st.play) { st.play = 0; X.act("play", { n: "Үргэлжлүүлэх", icon: "play" }); } else { if (st.t >= YRS) st.t = 0; st.play = 1; X.act("play", { n: "Зогсоох", icon: "pause" }); X.step(1); } }
      else if (k === "rec") rec(); else if (k === "chk") score();
      else if (k === "new") { st.seed = seed0(); st.t = 0; st.play = 0; X.act("play", { n: "Загвар ажиллуулах", icon: "play" }); build(); X.note("Шинэ эрэг (seed)"); }
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!cur) return;
      if (st.play) { st.t = Math.min(YRS, st.t + dt * YRS / 12); st.maxT = Math.max(st.maxT, st.t); gt += dt; if (gt >= 0.25 || st.t >= YRS) { gt = 0; show(false); }
        if (st.t >= YRS) { st.play = 0; X.act("play", { n: "Загвар ажиллуулах", icon: "play" }); } }
      const sp = Yr.Qm / 6e5, gg = TT.grid();
      for (let q = 0; q < pp.length; q++) { const p = pp[q]; p[0] = (p[0] + dt * sp * (0.6 + 0.8 * p[1]) + 1) % 1; const i = 1 + p[0] * (W - 3), j = cur.yc[Math.round(i)] + 0.3 + p[1] * 2.2, v = TT.c2w(i, j, 0);
        PT.set(q, v.x, TT.g.position.y + TT.yOf(Math.max(cur.S, bil(gg, i, j))) + 0.02, v.z); }
      PT.flush();
    },
    read: () => (!cur ? [] : [["Загварын он", nf(cur.t, 1), "жил"], ["Эрэг дагуух зөөгдөл", nf(Yr.Qm / 1000, 0), "мянган м³/жил"], ["Хаалтын гүн h*", nf(hstar(), 1), "м"],
      ["Далайн түвшин", `+${nf(cur.S * 100, 1)}`, "см"], ["Брууны ухралт R", nf(cur.R, 1), "м"], ["Дундаж шугамын өөрчлөлт", nf(cur.mean, 1), "м"], ["Хамгийн их элэгдэл", nf(cur.ero, 1), "м"],
      ["Элэгдэлд өртсөн барилга", String(cur.lost)], ["Шуургаар үерт автах барилга", String(cur.flN)], ["Хамгаалалт", PRS[P.prot]]]),
    busy: () => !!st.play,
    snap: () => pack({ seed: st.seed, t: +st.t.toFixed(3), play: st.play, maxT: +st.maxT.toFixed(2), log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.t = num(s.t, 0, YRS, 0); st.play = s.play ? 1 : 0; st.maxT = num(s.maxT, 0, YRS, 0);
      X.act("play", st.play ? { n: "Зогсоох", icon: "pause" } : { n: "Загвар ажиллуулах", icon: "play" });
      st.log = rowsOf(s.log, 40, 12).map((q) => [oneOf(q[0], PRK, "none"), num(q[1], 0.5, 3, 1.5), num(q[2], -45, 45, 20), num(q[3], 0, 15, 4), num(q[4], 0, 3, 1), q[5] ? 1 : 0, num(q[6], 0, YRS, 0),
        num(q[7], -1e6, 1e6, 0), num(q[8], -1e4, 1e4, 0), num(q[9], -1e4, 1e4, 0), Math.round(num(q[10], 0, 100, 0)), Math.round(num(q[11], 0, 100, 0))]);
      if (sd !== st.seed) { st.seed = sd; build(); } else show(true);
    },
    dispose() { WS?.dispose(); },
  };
};

/* ======================= slide — хөрсний гулсалтын эрсдэл (жинлэсэн давхарлалт) ======================= */
// чулуулаг: [нэр, оноо, наалдац c′ (кПа), дотоод үрэлтийн өнцөг φ′ (°)] — сурах бичгийн хүрээний сургалтын утга
const LITH = [["Гранит", 1, 4, 38], ["Базальт", 2, 3, 35], ["Элсэн чулуу", 3, 2, 33], ["Занар, аргиллит", 4, 1.5, 27], ["Лёсс, шавранцар хурдас", 5, 0.5, 24]];
const SCL = ["#1a9850", "#91cf60", "#fee08b", "#fc8d59", "#d73027"], SCR = SCL.map((c) => GK.h2r(c)), SCN = ["Маш бага", "Бага", "Дунд", "Өндөр", "Маш өндөр"];
const FACT = [["w1", "Налуу"], ["w2", "Чулуулаг"], ["w3", "Хөрсний чийг (TWI)"], ["w4", "Ургамал"], ["w5", "Зам огтлол"]];
const SVIEW = { susc: "Эмзэг байдлын зураг (жинлэсэн)", slope: "Налуугийн оноо", lith: "Чулуулгийн оноо", moist: "Чийгийн (TWI) оноо", veg: "Ургамлын оноо", road: "Замын огтлолын оноо", fs: "Аюулгүйн коэффициент FS" };
M.slide = (X, K, B, G) => {
  const P = X.p, SM = K.small, ov = ovl(X, K), N = G.low ? 81 : 97, CELL = 30, NN = N * N, GAM = 19, GW = 9.81;
  const st = { seed: seed0(), src: -1, flows: 0, fs: 0, log: [] };
  let g = null, TT = null, F = null, dir = null, SL = null, TWI = null, LI = null, VG = null, RD = null, LAY = null, inv = [], invM = null, SUS = null, CLS = null, brk = null, auc = 0.5, roc = [], fr = [], twr = [0,
    1];
  let road = [], roadL = null, scars = null, trees = null, HS = null, vh = [], pathL = null, flow = null, mk = null, fsA = null, fsF = 0, vg = null;
  const bd = G.board(1024, 720, { w: 6, at: [4.4, 0, -0.8], tilt: -0.3, title: "Гулсалтын эмзэг байдлын загварын самбар" });
  const lbR = K.label("Зам", [0, 0, 0], { wide: true }), lbV = K.label("Тосгон", [0, 0, 0]), lbF = K.label("", [0, 0, 0], { cls: "hot" });
  const fsOf = (k, wet) => { // хязгааргүй налуу: FS = (c′ + c_r + (γ − m·γw)·z·cos²β·tanφ′) / (γ·z·sinβ·cosβ)
    const L1 = LITH[LI[k]], b = Math.min(70, SL.a[k] + (RD[k] < 45 ? 8 : 0)) * Math.PI / 180, z = clamp(2 - 0.03 * SL.a[k], 0.4, 2), cr = [5, 3.5, 1.5, 0.6, 0][VG[k]];
    const m = clamp(wet * (0.2 + 0.8 * (TWI.a[k] - twr[0]) / ((twr[1] - twr[0]) || 1)), 0, 1), cb = Math.cos(b), sb = Math.sin(b);
    return sb < 0.017 ? 9 : clamp((L1[2] + cr + (GAM - m * GW) * z * cb * cb * Math.tan(L1[3] * Math.PI / 180)) / (GAM * z * sb * cb), 0, 9);
  };
  function build() {
    g = terrain(st.seed, { n: N, kind: "mount", cell: CELL, relief: 420, base: 1500 }); const s0 = gstats(g), Nz = GK.noise(hash(st.seed, "lith")), R = rx(hash(st.seed, "slide"));
    F = fill(g); dir = d8(F); const A = acc(F, dir); SL = slope(g); const AS = aspect(g); TWI = grid(N, N, 0, CELL);
    for (let k = 0; k < NN; k++) TWI.a[k] = Math.log(A.a[k] * CELL / Math.max(0.01, Math.tan(SL.a[k] * Math.PI / 180))); const ts = gstats(TWI); twr = [ts.min, ts.max];
    LI = new Uint8Array(NN); VG = new Uint8Array(NN); RD = new Float32Array(NN); LAY = [1, 2, 3, 4, 5].map(() => new Uint8Array(NN));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, x = i * CELL / 3840, y = j * CELL / 3840, zr = (g.a[k] - s0.min) / ((s0.max - s0.min) || 1);
      const v = Nz.fbm(x * 1.7, y * 1.7, { oct: 3 }) + 0.9 * (zr - 0.5); LI[k] = SL.a[k] < 6 && TWI.a[k] > ts.mean + ts.sd ? 4 : v > 0.38 ? 0 : v > 0.12 ? 1 : v > -0.1 ? 2 : v > -0.32 ? 3 : 4;
      const a = AS.a[k], nrt = a >= 0 ? Math.cos(a * Math.PI / 180) : 0, nd = 0.32 + 0.3 * nrt * sstep(3, 12, SL.a[k]) * (1 - Math.abs(zr - 0.5) * 1.2) + 0.18 * Nz.fbm(x * 4 + 9, y * 4, { oct: 3 });
      VG[k] = nd > 0.55 ? 0 : nd > 0.43 ? 1 : nd > 0.3 ? 2 : nd > 0.18 ? 3 : 4; }
    // зам: баруунаас зүүн тийш хажуугаар (дунд өндрөөр), дагуу огтлол
    const ph = R() * TAU, jr = N * (0.35 + 0.3 * R()), rm = new Uint8Array(NN); road = [];
    for (let i = 0; i < N; i++) { const j = clamp(jr + N * 0.12 * Math.sin(i / N * 5 + ph), 1, N - 2); road.push([i, j]); rm[Math.round(j) * N + i] = 1; }
    const E = edt(rm, N, N, CELL); RD.set(E.a);
    for (let k = 0; k < NN; k++) { const s = SL.a[k]; LAY[0][k] = s < 8 ? 1 : s < 15 ? 2 : s < 25 ? 3 : s < 35 ? 4 : 5; LAY[1][k] = LITH[LI[k]][1]; LAY[3][k] = VG[k] + 1;
      LAY[4][k] = RD[k] < 45 ? 5 : RD[k] < 90 ? 4 : RD[k] < 180 ? 3 : RD[k] < 360 ? 2 : 1; }
    const tq = Array.from(TWI.a).sort((a, b) => a - b), q = [0.2, 0.4, 0.6, 0.8].map((f) => tq[Math.floor(f * (NN - 1))]);
    for (let k = 0; k < NN; k++) { const t = TWI.a[k]; LAY[2][k] = t < q[0] ? 1 : t < q[1] ? 2 : t < q[2] ? 3 : t < q[3] ? 4 : 5; }
    // бүртгэгдсэн гулсалт: аадар борооны (ханалт 0.9) үеийн FS < 1 нүднээс жингээр + 10 % санамсаргүй
    const cand = []; for (let k = 0; k < NN; k++) { const f = fsOf(k, 0.9); if (f < 1 && SL.a[k] > 8) cand.push([k, 1.15 - f]); }
    invM = new Uint8Array(NN); inv = []; const want = Math.min(60, Math.max(12, Math.round(cand.length * 0.06)));
    for (let n = 0; n < want * 4 && inv.length < want && cand.length; n++) { const [k, w] = cand[R.int(0, cand.length - 1)]; if (R() < w && !invM[k]) { invM[k] = 1; inv.push(k); } }
    for (let n = 0; n < Math.round(want * 0.1); n++) { const k = R.int(0, NN - 1); if (!invM[k] && SL.a[k] > 5) { invM[k] = 1; inv.push(k); } }
    // тосгон: хөндийн ёроолд (их хуримтлал, бага налуу), газрын зургийн доод хагаст
    let best = -1, bs = -Infinity; for (let k = 0; k < NN; k++) { const i = k % N, j = (k / N) | 0; if (j < N * 0.45 || i < 8 || i > N - 9 || j > N - 6) continue; const s = Math.log(A.a[k] + 1) - SL.a[k] * 0.15;
      if (s > bs) { bs = s; best = k; } }
    vh = []; const bi = best % N, bj = (best / N) | 0; for (let n = 0; n < 60 && vh.length < 22; n++) { const i = bi + R.int(-6, 6), j = bj + R.int(-5, 5), k = j * N + i;
      if (i < 0 || j < 0 || i >= N || j >= N || SL.a[k] > 14 || A.a[k] > 300 || vh.some((q) => Math.abs(q[0] - i) + Math.abs(q[1] - j) < 2)) continue; vh.push([i, j]); }
    fsA = new Float32Array(NN); st.src = -1;
    if (!TT) { TT = G.terrain(g, { size: 7.4, hx: 1.6, at: [-3.3, 0, 0.3], color: "elev", pick: onPick, tag: "Уулархаг нутгийн 3D загвар (2.9 × 2.9 км) — дарж шаварлаг урсгалын эхийг сонгоно" });
      scars = K.inst(K.boxGeo(), 80, { parent: TT.g, r: 0.95 }); trees = G.trees(G.low ? 160 : 300, { kind: "larch", scale: 0.1 }); HS = town(K, TT, 24); mk = TT.mark(0, 0, "#dc2626", 0.8); mk.visible = false; }
    else TT.set(g, { rebase: true });
    if (roadL) roadL.set(road); else roadL = TT.line(road, "#334155", { max: N + 2, r: 0.014, lift: 0.01 });
    const cw = TT.W / (N - 1), gg = TT.grid(); for (let q = 0; q < scars.n; q++) { const k = inv[q]; if (k === undefined) { scars.hide(q); continue; } const [x, y, z] = lxyz(TT, gg, k % N, (k / N) | 0, 0.004);
      scars.set(q, x, y - 0.006, z, cw * 1.5, 0.012, cw * 2.1, (AS.a[k] >= 0 ? -AS.a[k] : 0) * Math.PI / 180); scars.color(q, "#7c4a2d"); }
    let t = 0; const Rt = rx(hash(st.seed, "slideT")); for (let k = 0; k < NN && t < trees.count; k++) { if (VG[k] > 0 || Rt() > 0.55) continue; const p = TT.c2w(k % N, (k / N) | 0, 0); trees.set(t++, p.x, p.y, p.z,
      0.7 + 0.6 * Rt(), (Rt() - 0.5) * 0.4); }
    for (; t < trees.count; t++) trees.hide(t);
    HS.put(vh.map(([i, j]) => [i, j, "#f1f5f9", 1]), 0.085); let v = TT.c2w(road[Math.round(N * 0.15)][0], road[Math.round(N * 0.15)][1], 0.3); lbR.at([v.x, v.y, v.z]); v = TT.c2w(bi, bj, 0.5); lbV.at([v.x, v.y, v.z]);
    if (pathL) pathL.mesh.visible = false; flow = null; lbF.show(false); mk.visible = false; fsCalc(); analyze();
  }
  function analyze() { // жинлэсэн давхарлалт → ангилал → амжилтын муруй, давтамжийн харьцаа
    const w = FACT.map(([k]) => +P[k]), ws = w.reduce((a, b) => a + b, 0) || 1; SUS = grid(N, N, 0, CELL);
    for (let k = 0; k < NN; k++) { let s = 0; for (let f = 0; f < 5; f++) s += w[f] * LAY[f][k]; SUS.a[k] = s / ws; }
    brk = classify(SUS, 5, P.cls); CLS = new Uint8Array(NN); for (let k = 0; k < NN; k++) CLS[k] = Math.max(0, classOf(SUS.a[k], brk));
    const ord = Array.from({ length: NN }, (_, k) => k).sort((a, b) => SUS.a[b] - SUS.a[a]), ni = inv.length || 1; roc = [[0, 0]]; auc = 0; let ca = 0, cl = 0, q = 0;
    while (q < NN) { const v = SUS.a[ord[q]]; let na = 0, nl = 0; while (q < NN && SUS.a[ord[q]] === v) { na++; nl += invM[ord[q]]; q++; }
      const a0 = ca, l0 = cl; ca += na / NN; cl += nl / ni; auc += (ca - a0) * (cl + l0) / 2; roc.push([ca, cl]); }
    const ac = [0, 0, 0, 0, 0], lc = [0, 0, 0, 0, 0]; for (let k = 0; k < NN; k++) { ac[CLS[k]]++; lc[CLS[k]] += invM[k]; }
    fr = ac.map((a, c) => ({ a: a / NN * 100, l: lc[c] / ni * 100, fr: a ? (lc[c] / ni) / (a / NN) : NaN }));
    paint(); chart(); board(); legend();
  }
  function fsCalc() { let n = 0; const wet = +P.wet / 100; for (let k = 0; k < NN; k++) { fsA[k] = fsOf(k, wet); if (fsA[k] < 1) n++; } fsF = n / NN * 100; vg ||= { g: grid(N, N, 0, CELL) }; vg.g.a.set(fsA); }
  function fsMap() { fsCalc(); if (P.view === "fs") { paint(); legend(); } board(); }
  function paint() {
    const v = P.view;
    if (v === "susc") TT.recolor({ g: SUS, fn: (s, i, j) => SCR[CLS[j * N + i]] });
    else if (v === "fs") { st.fs = Math.max(st.fs, +P.wet); TT.recolor({ g: vg.g, fn: (f) => (f < 1 ? [215, 48, 39] : f < 1.3 ? [252, 141, 89] : f < 2 ? [217, 239, 139] : [26, 152, 80]) }); }
    else { const f = ["slope", "lith", "moist", "veg", "road"].indexOf(v), Ly = LAY[Math.max(0, f)]; TT.recolor({ g: SUS, fn: (s, i, j) => SCR[Ly[j * N + i] - 1] }); }
    if (v === "fs" && +P.wet >= 70) X.step(3);
  }
  function legend() {
    const c = ovClear(ov), v = P.view;
    if (v === "fs") { ov.title(SM ? `FS · ханалт ${nf(+P.wet, 0)} %` : `Аюулгүйн коэффициент FS (ханалт ${nf(+P.wet, 0)} %), FS < 1: ${nf(fsF, 1)} %`);
      swatches(c, ov.W, ov.H, [["< 1", "#d73027"], ["1–1.3", "#fc8d59"], ["1.3–2", "#d9ef8b"], ["> 2", "#1a9850"]], 1); return; }
    if (v === "lith") { ov.title("Чулуулаг (оноо 1–5)"); swatches(c, ov.W, ov.H, LITH.map((q, n) => [SM ? String(q[1]) : q[0].split(",")[0], SCL[n]]), 1); return; }
    ov.title(SM ? (v === "susc" ? `Эмзэг байдал · AUC ${nf(auc, 2)}` : SVIEW[v]) : v === "susc" ? `Эмзэг байдал (${P.cls === "quant" ? "квантиль" : P.cls === "jenks" ? "Женкс" : "тэнцүү завсар"}) · AUC = ${nf(auc,
      3)}` : `${SVIEW[v]} (1 — бага, 5 — их)`);
    swatches(c, ov.W, ov.H, SCN.map((t, n) => [SM ? String(n + 1) : t, SCL[n]]), 1);
  }
  function chart() { const pts = []; const step = Math.max(1, Math.floor(roc.length / 160)); for (let q = 0; q < roc.length; q += step) pts.push([+(roc[q][0] * 100).toFixed(2), +(roc[q][1] * 100).toFixed(2)]);
    pts.push([100, 100]); X.plotSet(0, pts); X.plotSet(1, [[0, 0], [100, 100]]); }
  function board() {
    const c = bclr(bd, `Эмзэг байдлын загвар: AUC = ${nf(auc, 3)} (${auc >= 0.8 ? "сайн" : auc >= 0.7 ? "дунд" : "сул"})`), Wd = bd.cw - 48; let y = 62;
    const w = FACT.map(([k]) => +P[k]), ws = w.reduce((a, b) => a + b, 0) || 1;
    btxt(c, "Жин: " + FACT.map(([k, n], q) => `${n.split(" (")[0]} ${nf(w[q] / ws * 100, 0)} %`).join(" · "), 24, y, 20, "#1d4ed8", 700, Wd); y += 36;
    btxt(c, `Ангилал: ${P.cls === "quant" ? "квантиль (тэнцүү талбай)" : P.cls === "jenks" ? "байгалийн завсар (Женкс)" : "тэнцүү завсар"} · хил: ${brk.map((b) => nf(b, 2)).join(" | ")}`, 24, y, 19, "#334155", 600,
      Wd); y += 40;
    const cx2 = [24, 260, 470, 690, 860], hd = ["Анги", "Талбай, %", "Гулсалт, %", "Давтамжийн харьцаа", ""]; c.fillStyle = "#e2e8f0"; c.fillRect(16, y - 4, bd.cw - 32, 34);
    hd.forEach((t, q) => btxt(c, t, cx2[q], y, 19, "#334155", 800, 220)); y += 40;
    fr.forEach((r, q) => { c.fillStyle = SCL[q]; c.fillRect(24, y + 2, 22, 22); btxt(c, SCN[q], 56, y, 20, "#0f172a", 700, 190); btxt(c, nf(r.a, 1), cx2[1], y, 20, "#0f172a", 600, 160);
      btxt(c, nf(r.l, 1), cx2[2], y, 20, "#0f172a", 600, 160); btxt(c, nf(r.fr, 2), cx2[3], y, 20, r.fr > 1 ? "#b91c1c" : "#15803d", 800, 160); const bw = clamp(r.fr / 4, 0, 1) * 120;
      c.fillStyle = r.fr > 1 ? "#f87171" : "#86efac"; c.fillRect(cx2[4], y + 4, bw, 20); y += 38; });
    y += 8; btxt(c, `Бүртгэгдсэн гулсалт ${inv.length} · FS < 1 талбай (ханалт ${nf(+P.wet, 0)} %): ${nf(fsF, 1)} %`, 24, y, 20, "#0f172a", 700, Wd); y += 36;
    btxt(c, flow ? `Шаварлаг урсгал: урт ${nf(flow.len, 0)} м, H/L = ${nf(+P.hl, 2)}, өндрийн уналт ${nf(flow.dh, 0)} м, өртсөн байшин ${flow.hit}` : "Шаварлаг урсгал: гадарга дээр дарж эх сонгоод «Шаварлаг урсгал»",
      24, y, 20, flow?.hit ? "#b91c1c" : "#334155", 700, Wd);
    btxt(c, "Давхаргын оноо, c′, φ′, үндэсний наалдац — сургалтын утга; гулсалтын бүртгэл загвараас үүсгэсэн.", 24, bd.ch - 36, 17, "#64748b", 600, Wd); bd.dirty();
  }
  function onPick(i, j) { let b = j * N + i, bd2 = 49; for (const k of inv) { const d = (k % N - i) ** 2 + (((k / N) | 0) - j) ** 2; if (d < bd2) { bd2 = d; b = k; } } st.src = b; runFlow(); }
  function runFlow() {
    if (st.src < 0) { let b = inv[0] ?? (N >> 1) * N + (N >> 1); for (const k of inv) if (g.a[k] > g.a[b]) b = k; st.src = b; }
    const i0 = st.src % N, j0 = (st.src / N) | 0, pth = GK.flowPath(dir, F, i0, j0), z0 = g.a[st.src], tl = +P.hl; let L1 = 0, end = pth.length - 1;
    for (let q = 1; q < pth.length; q++) { const [a, b] = pth[q], [pa, pb] = pth[q - 1]; L1 += Math.hypot(a - pa, b - pb) * CELL; if ((z0 - g.a[b * N + a]) / L1 < tl && L1 > 90) { end = q; break; } }
    const run = pth.slice(0, end + 1), len = run.reduce((s, p, q) => s + (q ? Math.hypot(p[0] - run[q - 1][0], p[1] - run[q - 1][1]) * CELL : 0), 0), e = run[run.length - 1];
    const hit = vh.map(([i, j]) => run.some(([a, b]) => Math.abs(a - i) <= 2 && Math.abs(b - j) <= 2)); flow = { len, dh: z0 - g.a[e[1] * N + e[0]], hit: hit.filter(Boolean).length };
    const pts = run.length > 1 ? run : [run[0], run[0]]; if (pathL) pathL.set(pts.slice(0, 400)); else pathL = TT.line(pts.slice(0, 400), "#dc2626", { max: 400, r: 0.02, lift: 0.02 }); pathL.mesh.visible = true;
    TT.place(mk, i0, j0); mk.visible = true; HS.put(vh.map(([i, j], n) => [i, j, hit[n] ? "#dc2626" : "#f1f5f9", 1]), 0.085);
    const v = TT.c2w(e[0], e[1], 0.45); lbF.at([v.x, v.y, v.z]).set(`Урсгал ${nf(len, 0)} м`).show(true); st.flows++; X.step(4); board();
  }
  function rec() {
    const w = FACT.map(([k]) => +P[k]), hi = fr[3].a + fr[4].a, hl = fr[3].l + fr[4].l;
    X.row([w.join("-"), P.cls === "quant" ? "Квантиль" : P.cls === "jenks" ? "Женкс" : "Тэнцүү", nf(auc, 3), nf(hi, 1), nf(hl, 1), nf(fr[4].fr, 2), nf(fsF, 1), flow ? String(flow.hit) : "—"]);
    st.log.push([...w, P.cls, +auc.toFixed(4), +hi.toFixed(2), +hl.toFixed(2)]); if (st.log.length > 40) st.log.shift(); X.step(auc >= 0.75 ? 2 : 1); X.note(`Бүртгэв: AUC = ${nf(auc, 3)}`);
  }
  function score() {
    const L0 = st.log, c1 = new Set(L0.map((q) => q.slice(0, 5).join("-"))).size >= 3, best = L0.reduce((a, q) => Math.max(a, q[6]), 0), c2 = best >= 0.75, c3 = new Set(L0.map((q) => q[5])).size >= 2;
    const c4 = st.fs >= 70, c5 = st.flows > 0, sc = (c1 ? 20 : 0) + (c2 ? 25 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 25 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 3-аас олон жингийн хослолыг туршиж бүртгэсэн (20)<br>${ok(c2)} Хамгийн сайн загвар AUC = ${nf(best, 3)} (≥ 0.75, 25)<br>` +
      `${ok(c3)} 2-оос олон ангиллын аргыг харьцуулсан (15)<br>${ok(c4)} Хөрсний ханалт ≥ 70 %-д FS-ийн зураглалыг үзсэн (15)<br>${ok(c5)} Шаварлаг урсгалын зам, өртөлтийг тодорхойлсон (25)<br>` +
      "Лавлах: AUC 0.5 — санамсаргүй, 0.7–0.8 — хангалттай, > 0.8 — сайн загвар; давтамжийн харьцаа > 1 нь тухайн ангид гулсалт талбайгаасаа олон байгааг заана. " +
      "Энэ газарт налуу, сул чулуулаг (занар, лёсс), чийглэг хотгор, замын огтлол гулсалтыг хамгийн их тайлбарлана; ой мод үндсээрээ хөрсийг бэхэлнэ.");
    X.step(5);
  }
  return {
    title: "Хөрсний гулсалтын эрсдэл: жинлэсэн давхарлалт, AUC, FS, шаварлаг урсгал",
    goal: "Налуу, чулуулаг, хөрсний чийг, ургамал, зам огтлолын давхаргыг 1–5 оноогоор <b>жинлэн давхарлаж</b> гулсалтын <b>эмзэг байдлын зураг</b> байгуулах; бүртгэгдсэн гулсалтаар " +
      "<b>амжилтын муруй (AUC)</b>, давтамжийн харьцааг тооцож жинг сайжруулах; хязгааргүй налуугийн <b>аюулгүйн коэффициент FS</b>-ийг хөрсний ханалтаар зураглах; <b>шаварлаг урсгалын зам</b>, хүрэх зай, өртөх " +
      "суурингийг тодорхойлох.",
    kit: ["Уулархаг DEM 2.9 × 2.9 км, 30 м (сургалтын загвар)", "5 хүчин зүйлийн давхарга (1–5 оноо)", "Бүртгэгдсэн гулсалтын цэгүүд (сургалтын)", "Ангилах 3 арга (тэнцүү, квантиль, Женкс)",
      "Хязгааргүй налуугийн FS загвар", "Шаварлаг урсгалын зам (H/L өнцөг)"],
    theory: "<b>Жинлэсэн давхарлалт:</b> S = Σ w<sub>i</sub>·r<sub>i</sub> / Σ w<sub>i</sub> (r — 1–5 оноо). <b>TWI</b> = ln(a/tan β) (a — нэгж өргөнд ногдох сав газар, м). " +
      "<b>Амжилтын муруй:</b> нүдийг S-ээр буурахаар эрэмбэлж, хуримтлагдсан талбайн хувь — гулсалтын хувь; доорх талбай AUC (0.5 — санамсаргүй). " +
      "<b>Давтамжийн харьцаа</b> FR = (ангийн гулсалтын %)/(ангийн талбайн %).<br>" +
      "<b>Хязгааргүй налуу:</b> FS = [c′ + c<sub>r</sub> + (γ − m·γ<sub>w</sub>)·z·cos²β·tan φ′] / (γ·z·sin β·cos β), γ = 19 кН/м³, z — хөрсний зузаан, m — ханалт (TWI-ээс), c<sub>r</sub> — үндэсний наалдац. FS " +
      "&lt; 1 — тогтворгүй. " +
      "Замын огтлол налууг эгцлэж (+8°) FS-ийг бууруулна.<br><b>Шаварлаг урсгал:</b> урсгалын замаар доош хөдөлж, H/L (өндрийн уналт / хэвтээ зай) тухайн харьцаанаас (≈ 0.2–0.3) бага болоход зогсоно.",
    safety: "Компьютерийн загвар; хөрсний үзүүлэлтүүд сургалтын утга. Хээрт гулсалтын ан цав, налуу мод, шинэ булаг, замын хагарал зэргийг ажиглаж, аадар борооны үеэр болон дараа эгц налуу, хөндийн ёроолд бүү " +
      "байрла. " +
      "Шаварлаг урсгалын замд байшин, зуслан барихгүй.",
    steps: ["Давхарга бүрийг (налуу, чулуулаг, чийг, ургамал, зам) зураглалаар харж онооны утгыг ойлгоно.", "Жинг өөрчилж эмзэг байдлын зураг ба амжилтын муруйг харьцуулж «Загвар бүртгэх».",
      "AUC ≥ 0.75 болтол жинг сайжруулж, ангилах аргыг солино.", "FS зураглалд хөрсний ханалтыг 30 → 90 % болгож тогтворгүй талбайг харна.",
      "Гадарга дээр дарж эх сонгоод «Шаварлаг урсгал» — урсгалын зам, өртсөн байшинг тодорхойлно.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "view", n: "Зураглал", opts: Object.entries(SVIEW), v: "susc" },
      { k: "w1", n: "Жин: налуу", min: 0, max: 5, step: 1, v: 1 },
      { k: "w2", n: "Жин: чулуулаг", min: 0, max: 5, step: 1, v: 1 },
      { k: "w3", n: "Жин: хөрсний чийг (TWI)", min: 0, max: 5, step: 1, v: 0 },
      { k: "w4", n: "Жин: ургамал", min: 0, max: 5, step: 1, v: 0 },
      { k: "w5", n: "Жин: зам огтлол", min: 0, max: 5, step: 1, v: 4 },
      { k: "cls", n: "Ангилах арга", opts: [["eq", "Тэнцүү завсар"], ["quant", "Квантиль"], ["jenks", "Байгалийн завсар (Женкс)"]], v: "eq" },
      { k: "wet", n: "Хөрсний ханалт (FS-д)", u: "%", min: 0, max: 100, step: 5, v: 50 },
      { k: "hl", n: "Урсгалын H/L харьцаа", min: 0.1, max: 0.4, step: 0.02, v: 0.22 },
    ],
    actions: [{ k: "rec", n: "Загвар бүртгэх", icon: "rec", pri: true }, { k: "flow", n: "Шаварлаг урсгал", icon: "play" }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Талбай (эрсдэлээр эрэмбэлсэн), %", y: "Бүртгэгдсэн гулсалт, %", type: "line", series: [{ n: "Таны загвар", c: "#dc2626" }, { n: "Санамсаргүй (AUC = 0.5)", c: "#94a3b8" }] },
    cols: ["Жин (налуу-чул-чийг-ург-зам)", "Ангилал", "AUC", "Өндөр анги, %", "Гулсалт тэнд, %", "FR (маш өндөр)", "FS < 1, %", "Өртсөн байшин"],
    view: K.view({ w: 17, h: 8.4, target: [0.5, SM ? 2.4 : 1.3, 0], dir: [0, 1.05, 1] }),
    reset() { st.seed = seed0(); st.flows = 0; st.fs = 0; st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "view") { paint(); legend(); X.step(0); return; } if (k === "wet") { fsMap(); return; } if (k === "hl") { if (flow) runFlow(); return; }
      analyze(); X.step(k === "cls" ? 2 : 1);
    },
    onAction(k) { if (k === "rec") rec(); else if (k === "flow") runFlow(); else if (k === "chk") score(); else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed)"); } },
    read: () => (!SUS ? [] : [["AUC (амжилтын муруй)", nf(auc, 3)], ["Өндөр + маш өндөр ангийн талбай", nf(fr[3].a + fr[4].a, 1), "%"], ["Тэдгээрт орсон гулсалт", nf(fr[3].l + fr[4].l, 1), "%"],
      ["Маш өндөр ангийн FR", nf(fr[4].fr, 2)], ["FS < 1 талбай", nf(fsF, 1), "%"], ["Бүртгэгдсэн гулсалт", String(inv.length)], ["Шаварлаг урсгалын урт", flow ? nf(flow.len, 0) : "—", "м"],
      ["Өртсөн байшин", flow ? `${flow.hit} / ${vh.length}` : "—"]]),
    busy: () => false,
    snap: () => pack({ seed: st.seed, src: st.src, flows: st.flows, fs: st.fs, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = rowsOf(s.log, 40, 9).map((q) => [...q.slice(0, 5).map((v) => Math.round(num(v, 0, 5, 1))), oneOf(q[5], ["eq", "quant", "jenks"], "eq"), num(q[6], 0, 1, 0.5), num(q[7], 0, 100, 0), num(q[8], 0, 100, 0)]);
      if (sd !== st.seed) { st.seed = sd; build(); } else { fsCalc(); analyze(); }
      st.flows = Math.round(num(s.flows, 0, 1e6, 0)); st.fs = num(s.fs, 0, 100, 0); const src = Math.round(num(s.src, -1, NN - 1, -1));
      if (src >= 0) { const f0 = st.flows; st.src = src; runFlow(); st.flows = f0; } else { st.src = -1; flow = null; if (pathL) pathL.mesh.visible = false; mk.visible = false; lbF.show(false); HS.put(vh.map(([i,
        j]) => [i, j, "#f1f5f9", 1]), 0.085); board(); }
    },
  };
};

/* ======================= snow — цасан бүрхүүл, цасан шуурга, зуд ======================= */
const STAGE = { early: ["Эрт өвөл (11-р сар, шинэ цас)", 140], mid: ["Өвлийн дунд (1-р сар)", 220], late: ["Хаврын эхэн (3-р сар, нягтарсан)", 300] }, STK = Object.keys(STAGE);
const BZN = ["Шуурга үгүй (салхи босгоос бага)", "Цас шуурах (харагдац ≥ 1 км)", "Цасан шуурга (200 м – 1 км)", "Аюулт цасан шуурга (≥ 18 м/с, < 200 м)"], BZS = ["Үгүй", "Шуурах", "Шуурга", "Аюулт"];
const DZN = ["Бага", "Дунд", "Өндөр", "Маш өндөр"], DZC = ["#16a34a", "#ca8a04", "#ea580c", "#b91c1c"];
M.snow = (X, K, B, G) => {
  const P = X.p, SM = K.small, ov = ovl(X, K), N = G.low ? 73 : 89, CELL = 45, NN = N * N, CA = CELL * CELL, D2R = Math.PI / 180;
  const st = { seed: seed0(), sm: [], best: Infinity, est: null, picks: 0, log: [] };
  let g = null, TT = null, HSg = null, RHO = null, SWE = null, EXPO = null, Vt = 0, zs = null, mks = [], tool = null, sheep = null, ger = null, PT = null, pp = [], bz = null, dz = null, gt = 0, pr = null, slp = null,
    asp = null, cz = null;
  const bd = G.board(1024, 720, { w: 6, at: [4.4, 0, -0.8], tilt: -0.3, title: "Цасны судалгаа, шуурга, зудын самбар" });
  const lbP = K.label("", [0, 0, 0], { cls: "hot" }), lbG = K.label("Малчин айл", [0, 0, 0], { wide: true });
  function build() {
    g = terrain(st.seed, { n: N, kind: "hill", cell: CELL, relief: 300, base: 1600 }); zs = gstats(g); slp = slope(g); asp = aspect(g); cz = curvature(g).total;
    HSg = grid(N, N, 0, CELL); RHO = new Float32Array(NN); SWE = grid(N, N, 0, CELL); EXPO = new Float32Array(NN);
    if (!TT) { TT = G.terrain(g, { size: 7.4, hx: 2.5, at: [-3.3, 0, 0.3], color: "elev", pick: onPick, tag: "Толгодот нутгийн 3D загвар (4 × 4 км) — дарж цасны дээж авах цэг сонгоно" });
      tool = new T.Group(); tool.add(staff(X, 12, 0.03, 0.012)); const tb = X.cyl(0.03, 0.03, 0.3, "#cbd5e1", { m: 0.7, r: 0.3 }); tb.position.set(0.09, 0, 0); const sc = X.box(0.05, 0.08, 0.03, "#f59e0b");
      sc.position.set(0.09, 0.32, 0); tool.add(tb, sc); X.tag(tool, "Цасны шон (зузаан, см) ба жинлүүр цилиндр (нягт, кг/м³)"); TT.g.add(tool);
      ger = new T.Group(); const w0 = X.cyl(0.12, 0.12, 0.08, "#f8fafc", { r: 0.8 }), rf = X.cyl(0.025, 0.13, 0.06, "#e2e8f0", { r: 0.8 }); rf.position.y = 0.08; const dr = X.box(0.04, 0.05, 0.01, "#ea580c");
        dr.position.set(0, 0, 0.12);
      ger.add(w0, rf, dr); X.tag(ger, "Малчин айлын гэр, хашаа"); TT.g.add(ger); sheep = K.inst(K.ballGeo(), 60, { parent: TT.g, r: 0.9 });
      PT = G.parts(G.low ? 220 : 440, { size: 0.05, color: "#f8fafc" }); const Rp = rx(hash(st.seed, "drift")); pp = Array.from({ length: PT.n }, () => [Rp() * (N - 1), Rp() * (N - 1), Rp(), Rp()]); }
    else TT.set(g, { rebase: true });
    let gk = -1, gs = -Infinity; for (let k = 0; k < NN; k++) { const i = k % N, j = (k / N) | 0; if (i < 10 || j < 10 || i > N - 11 || j > N - 11) continue;
      const s = -slp.a[k] * 2 - Math.abs(g.a[k] - zs.mean) * 0.05 - EXPO[k] * 10; if (s > gs) { gs = s; gk = k; } }
    TT.place(ger, gk % N, (gk / N) | 0); ger.userData.k = gk; const v = TT.c2w(gk % N, (gk / N) | 0, 0.4); lbG.at([v.x, v.y, v.z]);
    field();
  }
  function field() { // жинхэнэ цасны орон: өндөр (+12 %/100 м), салхинд ил хажуу ба гүдгэр хяр хуйсна, нөмөр, хотгорт хуримтлагдана (баруун хойд салхи)
    const S0 = +P.swe, r0 = STAGE[P.stage][1], hs0 = S0 / r0 * 100, cs = gstats(cz), Nz = GK.noise(hash(st.seed, "snow")); Vt = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, e = slp.a[k] > 2 && asp.a[k] >= 0 ? Math.sin(slp.a[k] * D2R) * Math.cos((asp.a[k] - 315) * D2R) : 0; EXPO[k] = e;
      const fz = clamp(1 + 0.0012 * (g.a[k] - zs.mean), 0.4, 1.8), fw = clamp(1 - 2.6 * e - 0.22 * (cz.a[k] - cs.mean) / (cs.sd || 1), 0.12, 2.8), n = 0.12 * Nz.fbm(i * CELL / 900, j * CELL / 900, { oct: 3 });
      HSg.a[k] = Math.max(0, hs0 * fz * fw * (1 + n)); RHO[k] = clamp(r0 + 140 * Math.max(0, e) + 0.6 * HSg.a[k] + (P.crust ? 40 : 0), 100, 480); SWE.a[k] = HSg.a[k] / 100 * RHO[k]; Vt += SWE.a[k] / 1000 * CA; }
    Vt /= 1e6; calc();
  }
  const meas = (i, j) => { const k = j * N + i, R = rx(hash(st.seed, "sm", i, j, P.swe, P.stage, P.crust ? 1 : 0)), hs = Math.max(0, Math.round(HSg.a[k] + R.norm(0, 1))), rho = Math.round(RHO[k] * (1 + 0.04 * R.norm(0,
    1)));
    return { i, j, z: g.a[k], hs, rho, swe: hs / 100 * rho, e: EXPO[k] }; };
  const ppos = () => [Math.round(clamp(+P.px, 0, 100) / 100 * (N - 1)), Math.round(clamp(+P.py, 0, 100) / 100 * (N - 1))];
  function onPick(i, j) { X.setParam("px", Math.round(i / (N - 1) * 100)); X.setParam("py", Math.round(j / (N - 1) * 100)); st.picks++; probe(); }
  function probe() { const [i, j] = ppos(); pr = meas(i, j); TT.place(tool, i, j); const v = TT.c2w(i, j, 0.55); lbP.at([v.x, v.y, v.z]).set(`${pr.hs} см · ${pr.rho} кг/м³`); }
  function bliz() { const U = +P.U, Ta = +P.Ta, ut = 9.43 + 0.18 * Ta + 0.0033 * Ta * Ta + (P.stage === "early" ? -2.5 : 0) + (P.crust ? 4 : 0), on = U > ut, Q = on ? Math.pow(U, 3.8) / 233847 : 0;
    const vis = on ? clamp(Math.pow(10, 3.9 - 0.12 * (U - ut)), 20, 10000) : 10000; return { U, Ta, ut, on, Q, vis, cls: !on ? 0 : vis >= 1000 ? 1 : U >= 18 && vis < 200 ? 3 : 2, drift: Q * 6 * 3.6 }; }
  function dzud() {
    const crust = !!P.crust, Ta = +P.Ta; let rs = 0, hs = 0; for (let k = 0; k < NN; k++) { rs += RHO[k]; hs += HSg.a[k]; } const rm = rs / NN, hm = hs / NN, hac = crust ? 8 : rm > 300 ? 12 : 20;
    let a = 0; for (let k = 0; k < NN; k++) if (HSg.a[k] < hac) a++; const fa = a / NN, cold = 1 + Math.max(0, -20 - Ta) * 0.015, demand = +P.load * 1.5 * 180 * cold, supply = +P.bio * 100 * 0.5 * fa;
    const dr = supply > 0 ? demand / supply : Infinity, risk = dr < 0.8 ? 0 : dr < 1.2 ? 1 : dr < 2 ? 2 : 3, ty = [];
    if (hm < 3 && Ta < -12) ty.push("хар зуд"); if (crust) ty.push("төмөр зуд"); if (hm >= hac * 0.8) ty.push("цагаан зуд"); if (Ta <= -30) ty.push("хүйтэн зуд");
    const type = !risk ? "Зуд үгүй" : ty.length > 1 ? `Хавсарсан зуд (${ty.join(", ")})` : ty.length ? ty[0][0].toUpperCase() + ty[0].slice(1) : "Бэлчээрийн дутагдал (гандуу зун)";
    return { fa, hm, rm, hac, demand, supply, dr, risk, loss: clamp((Math.min(dr, 5) - 0.8) * 22, 0, 80), type };
  }
  function calc() { bz = bliz(); dz = dzud(); probe(); scene(); paint(); chart(); board(); legend(); }
  function scene() {
    const gk = ger.userData.k, gi = gk % N, gj = (gk / N) | 0, R = rx(hash(st.seed, "sheep")), gg = TT.grid(), hac = dz.hac; let q = 0;
    for (let n = 0; n < 400 && q < sheep.n; n++) { const i = clamp(gi + R.int(-14, 14), 0, N - 1), j = clamp(gj + R.int(-14, 14), 0, N - 1), k = j * N + i, okA = HSg.a[k] < hac;
      const graze = q < Math.round(sheep.n * Math.min(1, dz.fa * 1.4)); if (graze ? !okA : Math.hypot(i - gi, j - gj) > 3) continue;
      const [x, y, z] = lxyz(TT, gg, graze ? i : gi + (R() - 0.5) * 3, graze ? j : gj + 2 + R() * 2); sheep.set(q, x, y + 0.012, z, 0.022, 0.017, 0.03, R() * 6.28); sheep.color(q, q % 9 ? "#f5f5f4" : "#57534e"); q++; }
    for (; q < sheep.n; q++) sheep.hide(q);
    while (mks.length < st.sm.length) mks.push(TT.mark(0, 0, "#2563eb", 0.65)); mks.forEach((m, n) => { const s = st.sm[n]; m.visible = !!s; if (s) TT.place(m, s[0], s[1]); });
  }
  function paint() {
    const v = P.view, hac = dz.hac;
    if (v === "swe") TT.recolor({ g: SWE, fn: (s) => cmap("snow", clamp(s / 200, 0, 1)) });
    else if (v === "access") TT.recolor({ g: HSg, fn: (h) => (h < hac ? mixc([150, 160, 92], [236, 240, 244], clamp(h / hac, 0, 1) * 0.7) : mixc([214, 228, 242], [150, 180, 220], clamp((h - hac) / 40, 0, 1))) });
    else TT.recolor({ g: HSg, fn: (h) => (h < 3 ? mixc([140, 128, 96], [230, 232, 236], h / 3) : mixc([248, 250, 252], [150, 186, 226], clamp((h - 3) / 70, 0, 1))) });
  }
  function legend() {
    const c = ovClear(ov), v = P.view;
    if (v === "swe") { ov.title(SM ? "SWE, мм" : "Цасны усны нөөц (SWE), мм"); legendBar(c, (s) => cmap("snow", clamp(s / 200, 0, 1)), 0, 200, 10, 8, ov.W - 20, 14, "", LB); }
    else if (v === "access") { ov.title(SM ? `Хүртээмж ${nf(dz.fa * 100, 0)} %` : `Бэлчээрийн хүртээмж (HS < ${dz.hac} см): ${nf(dz.fa * 100, 0)} %`); swatches(c, ov.W, ov.H, [["Бэлчих боломжтой", "#a3a85c"],
      ["Цасанд дарагдсан", "#b4cbe6"]], 1); }
    else { ov.title(SM ? "Цасны зузаан, см" : "Цасны зузаан HS, см (баруун хойд салхи)"); legendBar(c, (h) => (h < 3 ? [190, 180, 160] : mixc([248, 250, 252], [150, 186, 226], clamp((h - 3) / 70, 0, 1))), 0, 70, 10, 8,
      ov.W - 20, 14, "", LB); }
  }
  function chart() {
    const s = st.sm.map(([i, j, hs, rho]) => [g.a[j * N + i], hs / 100 * rho]); X.plotSet(0, s.map(([z, w]) => [+z.toFixed(1), +w.toFixed(1)]));
    if (s.length >= 3) { const n = s.length, mx = s.reduce((a, q) => a + q[0], 0) / n, my = s.reduce((a, q) => a + q[1], 0) / n, sxx = s.reduce((a, q) => a + (q[0] - mx) ** 2, 0), b = sxx > 0 ? s.reduce((a,
      q) => a + (q[0] - mx) * (q[1] - my), 0) / sxx : 0;
      const pts = []; for (let q = 0; q <= 10; q++) { const z = zs.min + (zs.max - zs.min) * q / 10; pts.push([+z.toFixed(1), +(my + b * (z - mx)).toFixed(1)]); } X.plotSet(1, pts); } else X.plotSet(1, []);
  }
  function stats() { const n = st.sm.length; if (!n) return null; let h = 0, r = 0, w = 0; for (const [, , hs, rho] of st.sm) { h += hs; r += rho; w += hs / 100 * rho; } return { n, hs: h / n, rho: r / n, swe: w / n };
    }
  function board() {
    const c = bclr(bd, `${STAGE[P.stage][0].split(" (")[0]} · цасны усны нөөц ${nf(+P.swe, 0)} мм`), Wd = bd.cw - 48, s = stats(), e = st.est; let y = 62;
    btxt(c, "1. Цасны судалгаа", 24, y, 23, "#1d4ed8", 800, Wd); y += 34;
    btxt(c, s ? `${s.n} дээж: дундаж HS ${nf(s.hs, 1)} см, ρ ${nf(s.rho, 0)} кг/м³, SWE = HS·ρ/ρw = ${nf(s.swe, 1)} мм` : "Дээж алга — гадарга дээр дарж «Дээж авах»", 24, y, 20, "#0f172a", 600, Wd); y += 32;
    btxt(c, e ? `Нөөц: дундаж ${nf(e.Vm, 3)} · IDW ${nf(e.Vi, 3)} сая м³ (жинхэнэ ${nf(e.Vt, 3)}) — алдаа ${nf(e.em, 1)} % / ${nf(e.ei, 1)} %` : "Нөөц: «Нөөц тооцох»-оор дундаж ба IDW аргаар тооцно", 24, y, 20,
      "#0f172a", 600, Wd); y += 46;
    btxt(c, "2. Цасан шуурга", 24, y, 23, "#1d4ed8", 800, Wd); y += 34;
    btxt(c, `Босго салхи (Ли–Помрой): U_t = 9.43 + 0.18·T + 0.0033·T² ${P.stage === "early" ? "− 2.5 (шинэ цас)" : ""}${P.crust ? " + 4 (царцдас)" : ""} = ${nf(bz.ut, 1)} м/с; U = ${nf(bz.U, 0)} м/с`, 24, y, 20,
      "#0f172a", 600, Wd); y += 32;
    btxt(c, bz.on ? `Зөөгдөл (Таблер) Q = U^3.8/233847 = ${nf(bz.Q, 3)} кг/м·с → 6 цагт ${nf(bz.drift, 1)} т/м · харагдац ≈ ${nf(bz.vis, 0)} м` : "Салхи босгоос бага — цас зөөгдөхгүй, харагдац сайн", 24, y, 20,
      "#0f172a", 600, Wd); y += 32;
    btxt(c, `Ангилал: ${BZN[bz.cls]}`, 24, y, 21, bz.cls >= 2 ? "#b91c1c" : "#15803d", 800, Wd); y += 46;
    btxt(c, "3. Зуд (өвөл–хаврын 180 хоног)", 24, y, 23, "#1d4ed8", 800, Wd); y += 34;
    btxt(c, `Бэлчээрийн хүртээмж ${nf(dz.fa * 100, 0)} % (HS < ${dz.hac} см) · тэжээл ${nf(dz.supply, 0)} кг/га, хэрэгцээ ${nf(dz.demand, 0)} кг/га`, 24, y, 20, "#0f172a", 600, Wd); y += 32;
    btxt(c, `Дутагдлын харьцаа ${Number.isFinite(dz.dr) ? nf(dz.dr, 2) : "∞"} → эрсдэл: ${DZN[dz.risk]} · ${dz.type} · хорогдол ≈ ${nf(dz.loss, 0)} %`, 24, y, 21, DZC[dz.risk], 800, Wd);
    btxt(c, "Цасны орон, харагдацын хамаарал, тэжээлийн коэффициентууд — сургалтын утга.", 24, bd.ch - 36, 17, "#64748b", 600, Wd); bd.dirty();
  }
  function sample() {
    if (st.sm.length >= 24) { X.note("Хамгийн ихдээ 24 дээж", true); return; } const m = pr; if (st.sm.some((q) => q[0] === m.i && q[1] === m.j)) { X.note("Энэ цэгээс дээж авсан — өөр цэг сонгоно уу", true); return; }
    st.sm.push([m.i, m.j, m.hs, m.rho]); const ex = m.e > 0.12 ? "салхинд ил" : m.e < -0.12 ? "нөмөр (хуримтлал)" : "дунд";
    X.row([`Дээж ${st.sm.length}`, `${nf(m.i / (N - 1) * 100, 0)} %, ${nf(m.j / (N - 1) * 100, 0)} %`, nf(m.z, 0), m.hs, m.rho, nf(m.swe, 1), ex]); scene(); chart(); board(); X.step(0);
      if (st.sm.length >= 8) X.step(1);
  }
  function estimate() {
    const n = st.sm.length; if (n < 3) { X.note("Дор хаяж 3 дээж авна уу", true); return; } const s = stats(), Vm = s.swe / 1000 * CA * NN / 1e6;
    const Gi = interp(st.sm.map(([i, j, hs, rho]) => ({ x: i, y: j, v: hs / 100 * rho })), N, N, { method: "idw", p: 2 }); let vi = 0; for (let k = 0; k < NN; k++) vi += (Gi.a[k] || 0) / 1000 * CA;
    st.est = { n, Vm, Vi: vi / 1e6, Vt, em: (Vm / Vt - 1) * 100, ei: (vi / 1e6 / Vt - 1) * 100 }; if (n >= 5) st.best = Math.min(st.best, Math.abs(st.est.ei));
    X.row(["Нөөц", `${n} дээж`, "—", nf(s.hs, 1), nf(s.rho, 0), nf(s.swe, 1), `дундаж ${nf(Vm, 3)} / IDW ${nf(st.est.Vi, 3)} сая м³ (жинхэнэ ${nf(Vt, 3)}; алдаа ${nf(st.est.ei, 1)} %)`]);
    board(); X.step(2); X.note(`IDW нөөц ${nf(st.est.Vi, 3)} сая м³ — алдаа ${nf(st.est.ei, 1)} %`);
  }
  function cond() {
    X.row(["Нөхцөл", `U ${nf(bz.U, 0)} м/с, T ${nf(bz.Ta, 0)} °C`, "—", nf(dz.hm, 1), nf(dz.rm, 0), "—", `${BZS[bz.cls]} (харагдац ${nf(bz.vis, 0)} м) · зуд: ${DZN[dz.risk]}, ${dz.type}`]);
    st.log.push([+P.U, +P.Ta, +bz.ut.toFixed(2), bz.on ? 1 : 0, bz.cls, dz.risk, P.crust ? 1 : 0, P.stage, +P.bio, +P.load]); if (st.log.length > 40) st.log.shift(); X.step(3); X.step(4);
  }
  function score() {
    const sm = st.sm, c1 = sm.length >= 8, c2 = st.best <= 15, c3 = st.log.some((q) => q[3]) && st.log.some((q) => !q[3]), c4 = new Set(st.log.map((q) => q[5])).size >= 2;
    const zz = sm.map(([i, j]) => g.a[j * N + i]), span = zz.length ? (Math.max(...zz) - Math.min(...zz)) / ((zs.max - zs.min) || 1) : 0, c5 = span >= 0.5;
    const sc = (c1 ? 20 : 0) + (c2 ? 25 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${sm.length} дээж авсан (≥ 8, 20)<br>${ok(c2)} IDW аргын нөөцийн алдаа ${Number.isFinite(st.best) ? nf(st.best, 1) + " %" : "—"} (≥ 5 дээжтэй, ≤ 15 %, 25)<br>` +
      `${ok(c3)} Цас зөөгдөх ба зөөгдөхгүй (босго салхины хоёр тал) нөхцөлийг бүртгэсэн (20)<br>${ok(c4)} Зудын эрсдэлийн 2-оос олон ангийг харьцуулсан (20)<br>` +
      `${ok(c5)} Дээж өндрийн мужийн ${nf(span * 100, 0)} %-ийг хамарсан (≥ 50 %, 15)<br>Жинхэнэ нөөц ${nf(Vt, 3)} сая м³. Лавлах: шинэ цасны нягт 50–150, өвлийн дунд 200–300, ` +
      "хаврын нойтон цас 350–500 кг/м³; салхинд ил хяр, баруун хойд хажуу хуйсж, нөмөр, хотгорт цас 2–3 дахин зузаардаг тул дээжийг газрын хэлбэр бүрээс авна. Мөсөн царцдас бэлчээрийг хаадаг тул цас бага байсан ч " +
      "зуд болдог.");
    X.step(5);
  }
  return {
    title: "Цасан бүрхүүл, цасан шуурга, зуд: зузаан, нягт, усны нөөц, эрсдэл",
    goal: "Цасны шон, жинлүүр цилиндрээр <b>цасан бүрхүүлийн зузаан, нягт</b>-ыг хэмжиж <b>усны нөөц (SWE)</b>-ийг дундаж ба IDW аргаар тооцох; <b>цасан шуурганы</b> босго салхи, " +
      "цас зөөгдөх хэмжээ, <b>харагдах зай</b>-г үнэлэх; цасны зузаан, мөсөн царцдас, бэлчээрийн ургац, малын ачааллаар <b>зуд үүсэх нөхцөл ба эрсдэл</b>-ийг тодорхойлох.",
    kit: ["Толгодот нутгийн DEM 4 × 4 км (сургалтын загвар)", "Цасны шон (см)", "Жинлүүр цилиндр — цасны нягт", "IDW интерполяц", "Салхи, агаарын температур", "Малчин айл, сүрэг (бэлчээрийн хүртээмж)"],
    theory: "<b>Усны нөөц:</b> SWE (мм) = HS (м)·ρ<sub>s</sub> (кг/м³) — 1 кг/м² = 1 мм ус. Талбайн нөөц V = Σ SWE·ΔA. Цас өндрөөр (≈ +12 %/100 м — сургалтын) нэмэгдэж, салхинд ил хажуу, гүдгэр хярт хуйсагдаж, " +
      "нөмөр хажуу, хотгорт хуримтлагдана.<br>" +
      "<b>Босго салхи (Ли–Помрой, 1997):</b> U<sub>t</sub> = 9.43 + 0.18·T + 0.0033·T² м/с (10 м, хуурай цас); шинэ цасанд бага, мөсөн царцдастай үед их. " +
      "<b>Зөөгдөл (Таблер, 1991):</b> Q = U<sup>3.8</sup>/233 847 кг/(м·с). Харагдах зай U − U<sub>t</sub> өсөхөд экспоненциалаар буурна (сургалтын хамаарал). " +
      "Аюулт цасан шуурганы шалгуур: салхи ≥ 18 м/с, харагдац &lt; 200 м (сургалтын).<br>" +
      "<b>Зуд:</b> хонь ≈ 20 см сул цасыг цавчиж бэлчинэ (нягт цасанд 12, царцдастай бол 8 см). Тэжээлийн хэрэгцээ = ачаалал × 1.5 кг/хоног × 180 хоног (хүйтэнд нэмэгдэнэ), " +
      "нөөц = ургац × 50 % × хүртээмж. Төрөл: цагаан (их цас), хар (цасгүй, усгүй), төмөр (мөсөн царцдас), хүйтэн (≤ −30 °C), хавсарсан.",
    safety: "Цасны хэмжилтийг хоёроос доошгүй хүнтэй, дулаан хувцас, холбооны хэрэгсэлтэй хийнэ. Цасан шуурганы сэрэмжлүүлэгтэй үед хээр бүү гар; харагдац муудвал зогсоож, орон байранд хүлээнэ. " +
      "Эгц (30–45°) налуу дээр цасан нурангийн аюултай тул хэмжилт хийхгүй.",
    steps: ["Гадарга дээр дарж (эсвэл X, Y гулсуураар) цэг сонгоод «Дээж авах» — цасны зузаан, нягт, SWE-г уншина.", "Өндөр, салхинд ил ба нөмөр газраас ≥ 8 дээж авч SWE–өндрийн графикийг ажиглана.",
      "«Нөөц тооцох» — дундаж ба IDW аргаар усны нөөцийг жинхэнэ утгатай харьцуулна (алдаа ≤ 15 %).", "Салхи, температурыг өөрчилж босго салхи, харагдах зай, шуурганы ангиллыг «Нөхцөл бүртгэх».",
      "Бэлчээрийн ургац, малын ачаалал, мөсөн царцдасаар зудын эрсдэлийг үнэлж бүртгэнэ.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "view", n: "Зураглал", opts: [["depth", "Цасны зузаан"], ["swe", "Усны нөөц (SWE)"], ["access", "Бэлчээрийн хүртээмж"]], v: "depth" },
      { k: "stage", n: "Улирлын үе", opts: STK.map((k) => [k, STAGE[k][0]]), v: "mid" },
      { k: "swe", n: "Улирлын цасны усны нөөц (дундаж)", u: "мм", min: 10, max: 150, step: 5, v: 50 },
      { k: "crust", n: "Мөсөн царцдас (гэсэлт–хөлдөлт)", bool: true, v: false },
      { k: "U", n: "Салхины хурд (10 м)", u: "м/с", min: 0, max: 30, step: 1, v: 6 },
      { k: "Ta", n: "Агаарын температур", u: "°C", min: -40, max: 0, step: 1, v: -18 },
      { k: "bio", n: "Зуны бэлчээрийн ургац", u: "ц/га", min: 1, max: 8, step: 0.5, v: 4 },
      { k: "load", n: "Малын ачаалал", u: "хонин толгой/га", min: 0.2, max: 2, step: 0.1, v: 0.6 },
      { k: "px", n: "Цэг: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 45 },
      { k: "py", n: "Цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 50 },
    ],
    actions: [{ k: "samp", n: "Дээж авах", icon: "plus", pri: true }, { k: "est", n: "Нөөц тооцох", icon: "rec" }, { k: "cond", n: "Нөхцөл бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ талбай", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Өндөр, м", y: "SWE, мм", type: "scatter", series: [{ n: "Дээж", c: "#2563eb" }, { n: "Шугаман хамаарал", c: "#dc2626" }] },
    cols: ["Төрөл", "Цэг / нөхцөл", "Өндөр, м", "HS, см", "ρ, кг/м³", "SWE, мм", "Тэмдэглэл"],
    view: K.view({ w: 17, h: 8.4, target: [0.5, SM ? 2.4 : 1.3, 0], dir: [0, 1.05, 1] }),
    reset() { st.seed = seed0(); st.sm = []; st.best = Infinity; st.est = null; st.picks = 0; st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "px" || k === "py") { probe(); return; } if (k === "view") { paint(); legend(); return; }
      if (k === "swe" || k === "stage" || k === "crust") { field(); X.step(k === "crust" ? 4 : 0); return; }
      calc(); X.step(k === "U" || k === "Ta" ? 3 : 4);
    },
    onAction(k) {
      if (k === "samp") sample(); else if (k === "est") estimate(); else if (k === "cond") cond(); else if (k === "chk") score();
      else if (k === "new") { st.seed = seed0(); st.sm = []; st.est = null; build(); X.note("Шинэ талбай (seed)"); }
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!bz) return; gt += dt; if (gt < 1 / 30) return; const d = gt; gt = 0;
      const gg = TT.grid(), act = bz.on ? Math.round(PT.n * clamp(0.15 + bz.Q / 0.5, 0, 1)) : 0, sp = bz.U * 0.35, x0 = TT.g.position.x, z0 = TT.g.position.z;
      for (let q = 0; q < pp.length; q++) { const p = pp[q]; if (q >= act) { PT.hide(q); continue; } p[0] += sp * d * (0.7 + 0.6 * p[3]); p[1] += sp * d * (0.7 + 0.6 * p[3]);
        if (p[0] > N - 1) p[0] -= N - 1; if (p[1] > N - 1) p[1] -= N - 1; const [x, y, z] = lxyz(TT, gg, p[0], p[1]); PT.set(q, x0 + x, y + 0.02 + p[2] * 0.25 * (0.4 + bz.Q), z0 + z); }
      PT.flush();
    },
    read: () => { if (!pr) return []; const s = stats(); return [["Дээжийн тоо", String(st.sm.length)], ["Дундаж HS / SWE", s ? `${nf(s.hs, 1)} см / ${nf(s.swe, 1)} мм` : "—"],
      ["Цэгийн HS", String(pr.hs), "см"], ["Цэгийн нягт", String(pr.rho), "кг/м³"], ["Цэгийн SWE", nf(pr.swe, 1), "мм"], ["Босго салхи U_t", nf(bz.ut, 1), "м/с"], ["Харагдах зай", nf(bz.vis, 0), "м"],
      ["Цасан шуурга", BZS[bz.cls]], ["Бэлчээрийн хүртээмж", nf(dz.fa * 100, 0), "%"], ["Зудын эрсдэл", `${DZN[dz.risk]} — ${dz.type}`]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, sm: st.sm, best: Number.isFinite(st.best) ? +st.best.toFixed(3) : -1, est: st.est, picks: st.picks, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.sm = rowsOf(s.sm, 24, 4).map((q) => [Math.round(num(q[0], 0, N - 1, 0)), Math.round(num(q[1], 0, N - 1, 0)), Math.round(num(q[2], 0, 1000, 0)), Math.round(num(q[3], 50, 600, 200))]);
      const b = num(s.best, -1, 1e6, -1); st.best = b < 0 ? Infinity : b; st.picks = Math.round(num(s.picks, 0, 1e6, 0));
      const e = s.est && typeof s.est === "object" ? s.est : null; st.est = e ? { n: Math.round(num(e.n, 0, 24, 0)), Vm: num(e.Vm, 0, 1e6, 0), Vi: num(e.Vi, 0, 1e6, 0), Vt: num(e.Vt, 0, 1e6, 0), em: num(e.em, -1e4,
        1e4, 0), ei: num(e.ei, -1e4, 1e4, 0) } : null;
      st.log = rowsOf(s.log, 40, 10).map((q) => [num(q[0], 0, 30, 0), num(q[1], -40, 0, -18), num(q[2], 0, 40, 9), q[3] ? 1 : 0, Math.round(num(q[4], 0, 3, 0)), Math.round(num(q[5], 0, 3, 0)), q[6] ? 1 : 0, oneOf(q[7],
        STK, "mid"),
        num(q[8], 0, 10, 4), num(q[9], 0, 5, 0.6)]);
      if (sd !== st.seed) { st.seed = sd; build(); } else field();
    },
  };
};

/* ======================= desert — цөлжилт: Кефигийн эсийн автомат, шороон шуурга ======================= */
const CAC = [[200, 178, 130], [92, 140, 58], [232, 217, 176]], CAN = ["Сул хөрс", "Ургамал", "Доройтсон хөрс"], DUSTN = ["Тоосжилт бага", "Шороо шуурах (1–10 км)", "Шороон шуурга (200 м – 1 км)",
  "Хүчтэй шороон шуурга (< 200 м)"];
const PBIN = [1, 2, 4, 8, 16, 32, 64, 128, 256, 1e9];
M.desert = (X, K, B, G) => {
  const P = X.p, SM = K.small, ov = ovl(X, K), N = G.low ? 48 : 64, NN = N * N, CELL = 25, DEL = 0.1, CC = 0.3, DD = 0.2, RR = 0.0001;
  const st = { seed: seed0(), t: 0, play: 0, log: [] };
  let S = new Uint8Array(NN), nv = 0, nd = 0, R = null, g = null, TT = null, plants = null, sheep = null, ger = null, PT = null, pp = [], wp = null, ord = null, acc = 0, gv = 0, pa = null, du = null, sh = [], gp = 0;
  const bd = G.board(1024, 720, { w: 6, at: [4.4, 0, -0.8], tilt: -0.3, title: "Цөлжилтийн эсийн автоматын самбар" });
  const lbG = K.label("Малчин айл", [0, 0, 0], { wide: true });
  const bQ = () => clamp(0.2 + (+P.P - 100) * 0.002, 0, 1), mQ = () => 0.05 + 0.1 * +P.graze;
  function terr() {
    g = terrain(st.seed, { n: N, kind: "plain", cell: CELL, relief: 14, base: 1150 });
    if (!TT) { TT = G.terrain(g, { size: 7, hx: 6, at: [-3.3, 0, 0.3], color: colorFn, tag: "Хуурай хээрийн бэлчээрийн 3D загвар (1.6 × 1.6 км, эс бүр 25 м)" });
      plants = G.trees(G.low ? 500 : 900, { kind: "shrub", scale: 0.09, shadow: false }); sheep = K.inst(K.ballGeo(), 60, { r: 0.9 });
      ger = new T.Group(); const w0 = X.cyl(0.12, 0.12, 0.08, "#f8fafc", { r: 0.8 }), rf = X.cyl(0.025, 0.13, 0.06, "#e2e8f0", { r: 0.8 }); rf.position.y = 0.08; const dr = X.box(0.04, 0.05, 0.01, "#ea580c");
        dr.position.set(0, 0, 0.12);
      ger.add(w0, rf, dr); X.tag(ger, "Малчин айлын гэр — худаг орчмын бэлчээр хамгийн их талхлагдана"); TT.g.add(ger);
      PT = G.parts(G.low ? 240 : 480, { size: 0.09, color: "#c2a06e" }); }
    else TT.set(g, { rebase: true });
    wp = new Float32Array(NN * 3); for (let k = 0; k < NN; k++) { const v = TT.c2w(k % N, (k / N) | 0, 0); wp[k * 3] = v.x; wp[k * 3 + 1] = v.y; wp[k * 3 + 2] = v.z; }
    const Ro = rx(hash(st.seed, "ord")); ord = Ro.shuffle(Array.from({ length: NN }, (_, k) => k)); TT.place(ger, N * 0.5, N * 0.55); let v = TT.c2w(N * 0.5, N * 0.55, 0.45); lbG.at([v.x, v.y, v.z]);
    const Rp = rx(hash(st.seed, "dust")); pp = Array.from({ length: PT.n }, () => [Rp() * (N - 1), Rp() * (N - 1), Rp(), Rp()]); sh = Array.from({ length: 60 }, () => [N * 0.5 + (Rp() - 0.5) * N * 0.6,
      N * 0.55 + (Rp() - 0.5) * N * 0.6, Rp() * 6.28]);
  }
  function colorFn(z, i, j) { const k = j * N + i, c = CAC[S[k]], n = ((Math.imul(k, 2654435761) >>> 24) / 255 - 0.5) * 18; return [c[0] + n, c[1] + n, c[2] + n * 0.6]; }
  function init() {
    const Ri = rx(hash(st.seed, "init", P.init)); nv = nd = 0; for (let k = 0; k < NN; k++) { const u = Ri(); S[k] = P.init === "veg" ? (u < 0.6 ? 1 : u < 0.8 ? 0 : 2) : u < 0.01 ? 1 : u < 0.1 ? 0 : 2;
      nv += S[k] === 1; nd += S[k] === 2; }
    st.t = 0; R = rx(hash(st.seed, "ca", 0)); X.plotClear(); show();
  }
  function sweep() { // асинхрон шинэчлэл: N² санамсаргүй эс (Кефи нар, 2007)
    const b = bQ(), m = mQ(), f = +P.fac;
    for (let q = 0; q < NN; q++) { const k = (R() * NN) | 0, i = k % N, j = (k / N) | 0, s = S[k];
      if (s === 1) { if (R() < m) { S[k] = 0; nv--; } continue; }
      const up = j ? k - N : k + NN - N, dn = j < N - 1 ? k + N : k - NN + N, lf = i ? k - 1 : k + N - 1, rt = i < N - 1 ? k + 1 : k - N + 1, qv = ((S[up] === 1) + (S[dn] === 1) + (S[lf] === 1) + (S[rt] === 1)) / 4;
      if (s === 0) { const rho = nv / NN; if (R() < (DEL * rho + (1 - DEL) * qv) * (b - CC * rho)) { S[k] = 1; nv++; } else if (R() < DD) { S[k] = 2; nd++; } }
      else if (R() < RR + f * qv) { S[k] = 0; nd--; } }
    st.t++;
  }
  function patches() { // ургамлын толбо: 4 хөршөөр холбогдсон бүлэг
    const seen = new Uint8Array(NN), q = new Int32Array(NN), sizes = []; for (let k0 = 0; k0 < NN; k0++) { if (S[k0] !== 1 || seen[k0]) continue; let a = 0, b = 0; q[b++] = k0; seen[k0] = 1;
      while (a < b) { const k = q[a++], i = k % N, j = (k / N) | 0; for (const n of [i ? k - 1 : -1, i < N - 1 ? k + 1 : -1, j ? k - N : -1, j < N - 1 ? k + N : -1]) if (n >= 0 && !seen[n] && S[n] === 1) { seen[n] = 1;
        q[b++] = n; } }
      sizes.push(b); }
    const bins = PBIN.slice(0, -1).map((lo, n) => sizes.filter((s) => s >= lo && s < PBIN[n + 1]).length); return { n: sizes.length, max: sizes.length ? Math.max(...sizes) : 0, bins };
  }
  function dust() { // шороон шуурга: u* (логарифм профиль), босго u*t ургамлаар өснө, тоосны урсгал F ∝ u*³(1 − u*t²/u*²), хайрцагны загвар → C → харагдац
    const rv = nv / NN, r0 = 1 - rv - nd / NN, rd = nd / NN, U = +P.U, z0 = 0.0005 + 0.03 * rv, us = 0.4 * U / Math.log(10 / z0), ut = 0.22 * (1 + 4 * rv), fe = 0.5 * r0 + rd;
    const F = us > ut ? 1.5e-5 * us ** 3 * (1 - (ut / us) ** 2) * fe : 0, C = 20 + (U > 0.5 ? F * 2e4 / (U * 1000) * 1e9 : 0), vis = clamp(Math.pow(5.6e7 / C, 0.8), 30, 5e4);
    return { us, ut, F, C, vis, cls: vis >= 1e4 ? 0 : vis >= 1000 ? 1 : vis >= 200 ? 2 : 3 };
  }
  function show() {
    TT.recolor(colorFn); let n = 0; for (let q = 0; q < NN && n < plants.count; q++) { const k = ord[q]; if (S[k] !== 1) continue; plants.set(n++, wp[k * 3], wp[k * 3 + 1], wp[k * 3 + 2], 0.7 + ((k * 7) % 5) * 0.12,
      0); }
    for (let q = n; q < plants.count; q++) plants.hide(q); pa = patches(); du = dust(); board(); legend();
    X.plot(0, st.t, +(nv / NN * 100).toFixed(2)); X.plot(1, st.t, +(nd / NN * 100).toFixed(2));
  }
  function legend() { const c = ovClear(ov); ov.title(SM ? `${st.t} алхам · ургамал ${nf(nv / NN * 100, 0)} %` : `${st.t}-р алхам: ургамал ${nf(nv / NN * 100, 1)} %, доройтсон ${nf(nd / NN * 100, 1)} %`);
    swatches(c, ov.W, ov.H, [[CAN[1], "#5c8c3a"], [CAN[0], "#c8b282"], [CAN[2], "#e8d9b0"], ["Тоос", "#c2a06e"]], 1); }
  function board() {
    const c = bclr(bd, `Цөлжилт: ${st.t}-р алхам · b = ${nf(bQ(), 2)}, m = ${nf(mQ(), 2)}, f = ${nf(+P.fac, 2)}`), Wd = bd.cw - 48; let y = 62;
    btxt(c, `Хур ${nf(+P.P, 0)} мм/жил → орчны чанар b · бэлчээр ${nf(+P.graze, 1)} хонин толгой/га → үхэл m (сургалтын хувиргалт)`, 24, y, 19, "#334155", 600, Wd); y += 34;
    btxt(c, `Ургамал ρ₊ = ${nf(nv / NN * 100, 1)} % · сул хөрс ${nf((1 - (nv + nd) / NN) * 100, 1)} % · доройтсон ρ₋ = ${nf(nd / NN * 100, 1)} %`, 24, y, 21, "#15803d", 800, Wd); y += 36;
    btxt(c, `Толбо: ${pa.n}, хамгийн том ${pa.max} эс (${nf(pa.max * CELL * CELL / 1e4, 2)} га)`, 24, y, 20, "#0f172a", 600, Wd); y += 34;
    const gx = 40, gy = y + 4, gw = 520, gh = 250, mx = Math.max(1, ...pa.bins); c.strokeStyle = "#94a3b8"; c.lineWidth = 1.5; c.strokeRect(gx, gy, gw, gh);
    pa.bins.forEach((v, n) => { const bw = gw / pa.bins.length, hh = v > 0 ? Math.log10(v + 1) / Math.log10(mx + 1) * (gh - 30) : 0; c.fillStyle = "#65a30d"; c.fillRect(gx + n * bw + 4, gy + gh - hh, bw - 8, hh);
      btxt(c, PBIN[n] >= 256 ? "256+" : String(PBIN[n]), gx + n * bw + 6, gy + gh + 4, 15, "#334155", 600, bw); });
    btxt(c, "Толбын хэмжээний тархалт (эс, log)", gx + 6, gy + 4, 16, "#334155", 700, gw - 12);
    const dx = 600; let dy = gy; btxt(c, "Шороон шуурга", dx, dy, 22, "#1d4ed8", 800, 400); dy += 34;
    [`U₁₀ = ${nf(+P.U, 0)} м/с → u* = ${nf(du.us, 2)} м/с`, `Босго u*t = ${nf(du.ut, 2)} м/с`, `Урсгал F = ${du.F > 0 ? (du.F * 1e6).toFixed(2) : "0"} мг/м²·с`, `PM10 ≈ ${nf(du.C, 0)} мкг/м³`,
      `Харагдац ≈ ${du.vis >= 1e4 ? "> 10 км" : nf(du.vis, 0) + " м"}`]
      .forEach((t) => { btxt(c, t, dx, dy, 19, "#0f172a", 600, 400); dy += 30; });
    btxt(c, DUSTN[du.cls], dx, dy + 4, 20, du.cls >= 2 ? "#b91c1c" : du.cls ? "#b45309" : "#15803d", 800, 400); dy += 34; btxt(c, `ДЭМБ-ын 24 ц-ийн удирдамж 45 мкг/м³ — ${nf(du.C / 45, 1)} дахин`, dx, dy, 17,
      "#334155", 600, 400);
    btxt(c, "Кефи нарын (2007) загварын δ = 0.1, c = 0.3, d = 0.2, r = 0.0001; хур → b, бэлчээр → m, тоосны коэффициентууд — сургалтын утга.", 24, bd.ch - 36, 16, "#64748b", 600, Wd); bd.dirty();
  }
  function rec() {
    const rv = nv / NN * 100, rd = nd / NN * 100; X.row([st.t, nf(+P.P, 0), nf(+P.graze, 1), nf(+P.fac, 2), P.init === "veg" ? "Ургамалтай" : "Доройтсон", nf(rv, 1), nf(rd, 1), pa.n, pa.max,
      du.vis >= 1e4 ? "> 10 км" : nf(du.vis, 0) + " м"]);
    st.log.push([+P.P, +P.graze, +P.fac, P.init, st.t, +(rv / 100).toFixed(4), +(rd / 100).toFixed(4), pa.n, pa.max, Math.round(du.vis)]); if (st.log.length > 40) st.log.shift();
    if (st.t < 100) X.note(`Тэнцвэрт хүрээгүй байж магадгүй (${st.t} алхам < 100)`, true); else X.note(`Бүртгэв: ургамал ${nf(rv, 1)} %`); X.step(1);
  }
  function score() {
    const L0 = st.log, eq = L0.filter((q) => q[4] >= 100), c1 = eq.length >= 4, c2 = eq.some((q) => q[5] < 0.05) && eq.some((q) => q[5] > 0.25);
    const c3 = eq.some((a) => eq.some((b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] !== b[3] && Math.abs(a[5] - b[5]) > 0.15));
    const c4 = L0.some((a) => L0.some((b) => a[0] === b[0] && a[1] === b[1] && a[2] !== b[2])), c5 = L0.some((q) => q[9] < 1000), sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 25 : 0) + (c4 ? 20 : 0) + (c5 ? 15 : 0);
    const col = eq.filter((q) => q[5] < 0.05).sort((a, b) => a[1] - b[1])[0];
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${eq.length} тэнцвэрийг (≥ 100 алхам) бүртгэсэн (≥ 4, 20)<br>${ok(c2)} Ургамалтай (> 25 %) ба цөлжсөн (< 5 %) төлвийг хоёуланг нь олсон (20)` +
      (col ? ` — цөлжсөн хамгийн бага ачаалал ${nf(col[1], 1)} хонин толгой/га (хур ${nf(col[0], 0)} мм)` : "") + "<br>" +
      `${ok(c3)} Ижил нөхцөлд эхний төлвөөс хамаарах хоёр тэнцвэр (гистерезис) илрүүлсэн (25)<br>${ok(c4)} Ургамлын харилцан дэмжлэгийн (f) нөлөөг харьцуулсан (20)<br>${ok(c5)} Шороон шуурга (харагдац < 1 км) ` +
      `бүртгэсэн (15)<br>` +
      "Лавлах: харилцан дэмжлэг их (f ≈ 0.9) үед бүрхэвч аажим буурч, босгод огцом цөлжинө; цөлжсөн газрыг сэргээхэд ачааллыг босгоос нэлээд доош бууруулах шаардлагатай (гистерезис). " +
      "Толбо жижгэрч, том толбо алга болох нь ойртож буй шилжилтийн дохио. Ургамалгүй хөрсөнд салхины босго буурч шороон шуурга олширно.");
    X.step(5);
  }
  return {
    title: "Цөлжилтийн загвар: ургамал–хөрсний эсийн автомат, гистерезис, шороон шуурга",
    goal: "Бэлчээрийн ачаалал, хур тунадас, ургамлын харилцан дэмжлэг бүхий <b>эсийн автомат</b>-аар (Кефи нар, 2007) <b>цөлжилт тархах ба сэргэх</b> нөхцөлийг туршиж, " +
      "ургамлын бүрхэвч <b>огцом шилжих босго</b>, эхний төлвөөс хамаарах <b>гистерезис</b>, толбын хэмжээний өөрчлөлтийг илрүүлэх; ургамалгүй хөрсөнд <b>шороон шуурга</b>, тоосны агууламж, харагдах зайг үнэлэх.",
    kit: [`Эсийн тор ${N} × ${N} (эс бүр 25 м, үеийн хил)`, "Гурван төлөв: ургамал, сул хөрс, доройтсон хөрс", "Хур тунадас, бэлчээрийн ачаалал, харилцан дэмжлэг", "Толбын хэмжээний шинжилгээ",
      "Салхи, тоосны хайрцагны загвар", "Бэлчээрийн 3D загвар (бут, мал, гэр)"],
    theory: "<b>Шилжилтийн магадлал</b> (нэг алхамд): сул → ургамал: [δ·ρ₊ + (1 − δ)·q₊|₀]·(b − c·ρ₊); ургамал → сул: m; сул → доройтсон: d; доройтсон → сул: r + f·q₊|₋. " +
      "q₊ — 4 хөршийн ургамалтай хувь, b — орчны чанар (хур), m — үхэл (бэлчээр), f — харилцан дэмжлэг (ургамал хөрсийг сүүдэрлэж, чийг, шим хуримтлуулна).<br>" +
      "<b>Эерэг холбоо:</b> ургамал ↔ хөрс бие биеэ дэмжих тул f их үед хоёр тогтвортой төлөв (ургамалтай/цөлжсөн) зэрэгцэн оршиж, шилжилт огцом, буцаж сэргэх нь хэцүү (гистерезис).<br>" +
      "<b>Шороон шуурга:</b> u* = κ·U/ln(z/z₀); тоосны урсгал F = C·u*³·(1 − u*t²/u*²) (u* &gt; u*t), ургамал u*t-г өсгөж, z₀-г нэмнэ. Агууламж C ≈ F·L/(U·H) (L = 20 км, H = 1 км). " +
      "<b>Харагдац (Чепил–Вудруфф):</b> C = 5.6·10⁷·V<sup>−1.25</sup> (мкг/м³, V — м).",
    safety: "Компьютерийн загвар; хувиргалтын коэффициентууд сургалтын утга. Шороон шуурганы үед гадаа гарахгүй, амьсгалын хамгаалалт (FFP2) хэрэглэж, нүдээ хамгаална; " +
      "малыг хашаа, хоргодох байранд оруулна. Хээрийн бэлчээрийн судалгааг халуун, ус багатай нөхцөлд хоёроос доошгүй хүнтэй хийнэ.",
    steps: ["«Ажиллуулах»-аар загварыг тэнцвэрт (≥ 150 алхам) хүртэл ажиллуулж ургамлын бүрхэвчийн муруйг харна.", "Бэлчээрийн ачааллыг алхам алхмаар нэмж тэнцвэр бүрийг «Тэнцвэр бүртгэх» — огцом цөлжих босгыг олно.",
      "«Доройтсон» эхний төлвөөс ижил ачаалалтай ажиллуулж сэргэх эсэхийг (гистерезис) харьцуулна.", "Харилцан дэмжлэг f, хур тунадасыг өөрчилж нөлөөг бүртгэнэ.",
      "Салхины хурдыг нэмж ургамалтай ба доройтсон үеийн шороон шуурга, харагдах зайг харьцуулна.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "P", n: "Жилийн хур тунадас", u: "мм", min: 100, max: 400, step: 10, v: 300 },
      { k: "graze", n: "Бэлчээрийн ачаалал", u: "хонин толгой/га", min: 0, max: 2, step: 0.1, v: 0.6 },
      { k: "fac", n: "Ургамлын харилцан дэмжлэг f", min: 0, max: 1, step: 0.05, v: 0.9 },
      { k: "init", n: "Эхний төлөв", opts: [["veg", "Ургамалтай (60 %)"], ["deg", "Доройтсон (90 %)"]], v: "veg" },
      { k: "U", n: "Салхины хурд (10 м)", u: "м/с", min: 0, max: 25, step: 1, v: 8 },
      { k: "speed", n: "Хурд", opts: [[10, "10 алхам/с"], [30, "30 алхам/с"], [100, "100 алхам/с"]], v: 30 },
    ],
    actions: [{ k: "play", n: "Ажиллуулах", icon: "play", pri: true }, { k: "rec", n: "Тэнцвэр бүртгэх", icon: "rec" }, { k: "restart", n: "Эхний төлөвт", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Алхам", y: "Талбайн хувь, %", type: "line", series: [{ n: "Ургамал ρ₊", c: "#16a34a" }, { n: "Доройтсон ρ₋", c: "#b45309" }] },
    cols: ["Алхам", "Хур, мм", "Ачаалал", "f", "Эхний төлөв", "Ургамал, %", "Доройтсон, %", "Толбо", "Том толбо, эс", "Харагдац"],
    view: K.view({ w: 17, h: 8.4, target: [0.5, SM ? 2.4 : 1.3, 0], dir: [0, 1.05, 1] }),
    reset() { st.seed = seed0(); st.play = 0; st.log = []; X.clearRows(); X.result(null); X.act("play", { n: "Ажиллуулах", icon: "play" }); terr(); init(); },
    onParam(k) {
      if (k === "init") { init(); X.step(2); return; } if (k === "speed") return; if (k === "U") { du = dust(); board(); X.step(4); return; }
      board(); X.step(k === "graze" ? 1 : 3);
    },
    onAction(k) {
      if (k === "play") { st.play = st.play ? 0 : 1; X.act("play", st.play ? { n: "Зогсоох", icon: "pause" } : { n: "Ажиллуулах", icon: "play" }); X.step(0); }
      else if (k === "rec") rec(); else if (k === "chk") score();
      else if (k === "restart") { st.seed = seed0(); terr(); init(); X.note("Шинэ эхний төлөв (seed)"); }
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!TT) return;
      if (st.play) { acc += dt * +P.speed; let n = 0; while (acc >= 1 && n < 4) { sweep(); acc -= 1; n++; } if (acc > 4) acc = 0; gv += dt; if (gv >= 0.25) { gv = 0; show(); } }
      gp += dt; if (gp < 1 / 30) return; const d = gp; gp = 0; const am = Math.round(sheep.n * clamp(+P.graze / 2, 0, 1)), gg = TT.grid();
      for (let q = 0; q < sheep.n; q++) { if (q >= am) { sheep.hide(q); continue; } const s = sh[q]; s[2] += (((q * 7919) % 13) / 13 - 0.5) * d * 0.6; s[0] = clamp(s[0] + Math.cos(s[2]) * d * 0.25, 1, N - 2);
        s[1] = clamp(s[1] + Math.sin(s[2]) * d * 0.25, 1, N - 2);
        const [x, y, z] = lxyz(TT, gg, s[0], s[1]); sheep.set(q, TT.g.position.x + x, y + 0.012, TT.g.position.z + z, 0.024, 0.018, 0.034, -s[2]); sheep.color(q, q % 7 ? "#f5f5f4" : "#57534e"); }
      const act = du ? Math.round(PT.n * clamp(du.cls / 3 + (du.F > 0 ? 0.15 : 0), 0, 1)) : 0, sp = +P.U * 0.4, x0 = TT.g.position.x, z0 = TT.g.position.z;
      for (let q = 0; q < pp.length; q++) { const p = pp[q]; if (q >= act) { PT.hide(q); continue; } p[0] += sp * d * (0.6 + 0.8 * p[3]); if (p[0] > N - 1) { p[0] -= N - 1; p[1] = (p[1] * 1.7 + 5.3) % (N - 1); }
        const [x, y, z] = lxyz(TT, gg, p[0], p[1]); PT.set(q, x0 + x, y + 0.03 + p[2] * 0.9 * (0.3 + du.cls / 3), z0 + z); }
      PT.flush();
    },
    read: () => (!pa ? [] : [["Алхам", String(st.t)], ["Ургамлын бүрхэвч ρ₊", nf(nv / NN * 100, 1), "%"], ["Доройтсон хөрс ρ₋", nf(nd / NN * 100, 1), "%"], ["Ургамлын толбо", String(pa.n)],
      ["Хамгийн том толбо", nf(pa.max * CELL * CELL / 1e4, 2), "га"], ["Орчны чанар b / үхэл m", `${nf(bQ(), 2)} / ${nf(mQ(), 2)}`], ["Тоосны агууламж PM10", nf(du.C, 0), "мкг/м³"],
      ["Харагдах зай", du.vis >= 1e4 ? "> 10 км" : `${nf(du.vis, 0)} м`], ["Шороон шуурга", DUSTN[du.cls]]]),
    busy: () => !!st.play,
    snap: () => { let s = ""; for (let k = 0; k < NN; k++) s += S[k]; return pack({ seed: st.seed, t: st.t, play: st.play, cells: s, log: st.log }); },
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.play = s.play ? 1 : 0; X.act("play", st.play ? { n: "Зогсоох", icon: "pause" } : { n: "Ажиллуулах", icon: "play" });
      st.log = rowsOf(s.log, 40, 10).map((q) => [num(q[0], 100, 400, 300), num(q[1], 0, 2, 0.6), num(q[2], 0, 1, 0.9), oneOf(q[3], ["veg", "deg"], "veg"), Math.round(num(q[4], 0, 1e7, 0)), num(q[5], 0, 1, 0), num(q[6],
        0, 1, 0),
        Math.round(num(q[7], 0, NN, 0)), Math.round(num(q[8], 0, NN, 0)), Math.round(num(q[9], 0, 1e5, 1e4))]);
      if (sd !== st.seed) { st.seed = sd; terr(); }
      const c = typeof s.cells === "string" && s.cells.length === NN && /^[012]+$/.test(s.cells) ? s.cells : null;
      if (c) { nv = nd = 0; for (let k = 0; k < NN; k++) { S[k] = c.charCodeAt(k) - 48; nv += S[k] === 1; nd += S[k] === 2; } st.t = Math.round(num(s.t, 0, 1e7, 0)); R = rx(hash(st.seed, "ca", st.t)); X.plotClear();
        show(); } else init();
    },
  };
};

GK.engine("ghza", M);
})();
