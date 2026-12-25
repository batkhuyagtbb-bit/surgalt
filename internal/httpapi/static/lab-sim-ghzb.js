/* surgalt.mn — лабораторийн хөдөлгүүр «ghzb»: байгалийн аюул, эрсдэл (газарзүйн «hazard» салбар) — SGGeoKit дээр.
   wind   — хүчтэй салхи: 10 м-ийн салхины хурдны зураг (барзгарын лог-профиль, z0 — газрын бүрхэвчээр; хяр, салхин талын хурдсалт — рельефийн коэф. c₀),
            Гумбелийн давтагдах хугацаа (30 жилийн цуваа, моментын арга), салхины даралт q = ½ρv² (өндрөөр ρ буурна), гэр, мод, дээвэр, самбарын ачаалал
            F = q·Cf·A, эвдрэлийн (лог-хэвийн) муруй, гэрийн бэхэлгээ, Бофорт ба хохирлын шкал, суурины хохирол.
   storm  — шуурганы замнал: шороон шуурга, аадар-мөндөр (шуурганы эс 3D), цасан шуурга; радарын ажиглалтаас хурд, чиглэл (OLS), тодорхойгүйн конус (90 %),
            сумдад ирэх хугацаа, өртөх магадлал, сэрэмжлүүлгийн босго → POD, FAR, сэрэмжлүүлгийн хугацаа; мөндрийн хэмжээ (√2CAPE), харагдах зай.
   map    — олон аюулын зураглал: үер (HAND), газар хөдлөлт (PGA, хөрсний өсгөлт), гулсалт (налуу × чийгшил), түймэр (шатах материал × экспозиц × налуу)
            давхаргыг нормчилж жинлэсэн нийлбэр / максимум / давхцлын тоогоор нэгтгэх, ангилал (тэнцүү, квантиль, Женкс), давхцлын цэг, газрын зургийн бүрдэл.
   vuln   — нийгмийн эмзэг байдлын индекс: 20 хороо, 6 үзүүлэлт (нас, ядуурал, орлого, барилгын чанар, эмнэлэг ба сургуулийн хүртээмж — зардлын зай), нормчлол,
            чиглэл, жин, нэгтгэл, ангилал, 3D багана; мэдрэмжийн шинжилгээ (нэг үзүүлэлт хасах, Монте-Карло жин), үерийн бүсэд өртөх эмзэг хүн ам.
   impact — гамшгийн нөлөөлөл: газар хөдлөлт / үер / хүчтэй салхи → 4 төрлийн барилгын эвдрэлийн муруй, эвдрэлийн зэрэг, хүний хохирол (өдөр/шөнө),
            эдийн засгийн алдагдал, орон гэргүй хүн ба хамгаалах байрны багтаамж, нүүлгэн шилжүүлэх зам (зардлын зай), бэлэн байдлын арга хэмжээ, 3 хувилбар.
   Газар нутаг, суурин, хүн ам, үзүүлэлт бүгд seed-ээр үүсгэсэн «сургалтын утга» (бодит газар биш). */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T3 = window.THREE;
const { clamp, lerp, nf, nfi, pack, seed0, tx, plot } = KIT, { rx, hash } = BIZ;
const { terrain, slope, aspect, tpi, fill, d8, acc, streams, gstats, grid, classify, classOf, cmap, lut, legendBar, h2r, costDist, drawGrid, D8, bil } = GK;
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const arrN = (a, n, f) => (Array.isArray(a) ? a.slice(-n) : []).filter((r) => Array.isArray(r)).map(f).filter(Boolean);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const Phi = (z) => BIZ.Phi(z);
const pctS = (v, d = 0) => (Number.isFinite(v) ? nf(v * 100, d) + " %" : "—");
const mln = (v) => BIZ.money(v * 1e6);                       // сая ₮ → «1.2 тэрбум ₮»
const bgc = (c, W, H, col = "#f8fafc") => { c.fillStyle = col; c.fillRect(0, 0, W, H); };
const rgbS = (a) => `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`;
const LEL = lut("elev"), hyp = (lo, rng) => (z) => { const q = Math.round(clamp((z - lo) / (rng || 1), 0, 1) * 219) * 3; return [LEL[q], LEL[q + 1], LEL[q + 2]]; };
const SIG = Array.from({ length: 33 }, (_, q) => h2r(KIT.ramp(1 - q / 32, "sig"))), sigC = (t) => SIG[Math.round(clamp(t, 0, 1) * 32)];  // ногоон → улаан
const DIR8 = ["Х", "ЗХ", "З", "ЗӨ", "Ө", "БӨ", "Б", "БХ"], DIRN = ["хойд", "зүүн хойд", "зүүн", "зүүн өмнөд", "өмнөд", "баруун өмнөд", "баруун", "баруун хойд"];
const dirTxt = (deg) => DIRN[Math.round((((deg % 360) + 360) % 360) / 45) % 8];

// DEM: n = w (seed|kind|cell-ээр кэштэй); төвийн h мөрийг тасална. gen — шуугианы масштабыг өөр нүдээр үүсгээд cell-ээр нэрлэх (том нутагт гөлгөр гадарга)
const LC = new Map();
function land(seed, kind, w, h, cell, o = {}) {
  const key = [seed, kind, w, h, cell, o.relief ?? "", o.gen ?? ""].join("|"); let g = LC.get(key); if (g) return g;
  const t = terrain(seed, { n: w, kind, cell: o.gen || cell, relief: o.relief }), j0 = (t.h - h) >> 1; g = grid(w, h, 0, cell); g.a.set(t.a.subarray(j0 * w, (j0 + h) * w)); g.kind = kind;
  LC.set(key, g); if (LC.size > 10) LC.delete(LC.keys().next().value); return g;
}
// HAND — хамгийн ойрын голоос дээших өндөр (м): дүүргэсэн гадаргын өндрөөр эрэмбэлж, урсгалын доод нүдний голын өндрийг өвлүүлнэ
function hand(g, thr) {
  const F = fill(g), dir = d8(F), A = acc(F, dir), S = streams(A, thr), n = g.w * g.h, ord = new Uint32Array(n), base = new Float32Array(n), H = grid(g.w, g.h, 0, g.cell);
  for (let k = 0; k < n; k++) ord[k] = k; ord.sort((a, b) => F.a[a] - F.a[b]);
  for (const k of ord) { const d = dir[k]; if (S[k] || d < 0) base[k] = g.a[k]; else { const i = (k % g.w) + D8[d][0], j = Math.floor(k / g.w) + D8[d][1]; base[k] = base[j * g.w + i]; } }
  for (let k = 0; k < n; k++) H.a[k] = Math.max(0, g.a[k] - base[k]);
  return { H, S, A, dir };
}
// голын сүлжээний хэрчмүүд (T.segs-д)
const streamSegs = (S, dir, w) => { const out = []; for (let k = 0; k < S.length; k++) if (S[k] && dir[k] >= 0) {
  const i = k % w, j = Math.floor(k / w); out.push([[i, j], [i + D8[dir[k]][0], j + D8[dir[k]][1]]]); } return out; };
// T.g-ийн ЛОКАЛ координат (T.place-тэй ижил): i, j — нүдний бутархай координат
const lp = (T, i, j, lift = 0, o = [0, 0, 0]) => { const g = T.grid(); o[0] = -T.W / 2 + T.W * i / (g.w - 1); o[1] = T.yOf(bil(g, i, j)) + lift; o[2] = -T.D / 2 + T.D * j / (g.h - 1); return o; };
// гэр (лате), дээвэр (гурвалжин призм) — K.inst-д
const gerGeo = (K) => K.geo("ghzb-ger", () => new T3.LatheGeometry([[0, 0], [0.5, 0], [0.5, 0.36], [0.47, 0.4], [0.12, 0.62], [0, 0.64]].map(([x, y]) => new T3.Vector2(x, y)), 14));
const roofGeo = (K) => K.geo("ghzb-roof", () => new T3.CylinderGeometry(0.5, 0.5, 1, 3, 1).rotateX(-Math.PI / 2).translate(0, 0.25, 0));
// Кэмпбелл (1981): PGA (g) = 0.0185·e^(1.28M)·(R + 0.147·e^(0.732M))^(−1.75), R — км
const pgaOf = (M, R) => 0.0185 * Math.exp(1.28 * M) * Math.pow(R + 0.147 * Math.exp(0.732 * M), -1.75);
const BRD = (G, title) => G.board(1024, 640, { w: 5.9, at: [4.75, 0, -1.25], tilt: -0.14, title });
const TAT = [-3.2, 0, 0.35], TSZ = 9.2;
const VIEW = (K) => K.view({ w: 19, h: 7.4, target: [-0.1, K.small ? 2.3 : 1.5, 0.2], dir: [0, 0.62, 1] });

const M = {};

/* ======================= wind — хүчтэй салхи: хурдны зураг, ачаалал, эвдрэл ======================= */
const Z0 = [0.03, 0.1, 0.8, 0.5], LCN = ["Тал хээр", "Бут, сөөг", "Ой", "Суурин"], LCC = ["#d4dc9c", "#a3b86c", "#2f6b3a", "#b9a58e"], LCR = LCC.map(h2r);
const crz = (z0, z = 10) => 0.19 * Math.pow(z0 / 0.05, 0.07) * Math.log(z / z0), CR0 = crz(0.05);   // EN 1991-1-4: c_r(z) = k_r·ln(z/z0)
const RHO = (z) => 1.225 * Math.exp(-z / 8434);
// биет: [нэр, Cf, A (м²), гар (м, момент) | 0, даац (Н эсвэл Н·м), өнгө] — сургалтын утга
const OBJ = [["Гэр (5 ханатай)", 0.8, 12, 0, 3400, "#0ea5e9"], ["Нарс мод (15 м)", 0.5, 25, 9, 70000, "#16a34a"],
  ["Хөнгөн төмөр дээвэр 60 м²", 1.0, 60, 0, 27000, "#7c3aed"], ["Самбар 3 × 6 м", 1.8, 18, 0, 25000, "#f97316"]];
const OBS = ["Гэр", "Мод", "Дээвэр", "Самбар"], ANCH = 7000, FBETA = 0.3;
const q50Of = (k, anc) => { const o = OBJ[k], R = k === 0 && anc ? ANCH : o[4]; return R / (o[1] * o[2] * (o[3] || 1)); };
const pFail = (q, k, anc) => (q > 0 ? Phi(Math.log(q / q50Of(k, anc)) / FBETA) : 0);
const BFT = [0.3, 1.6, 3.4, 5.5, 8.0, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7], bfOf = (v) => { let b = 0; while (b < 12 && v >= BFT[b]) b++; return b; };
const BFD = ["тайван", "сул", "сулавтар", "сулавтар", "дунд зэрэг", "ширүүвтэр", "ширүүн", "хүчтэй — мод найгана, алхахад хэцүү", "маш хүчтэй — мөчир хугарна",
  "шуурга — дээвэр, яндан гэмтэнэ, гэр хөдөлнө", "хүчтэй шуурга — мод хуурна, барилга эвдэрнэ", "ширүүн шуурга — өргөн хүрээний эвдрэл", "хар салхи — сүйрлийн хохирол"];
const PCOL = ["#e0f2fe", "#bae6fd", "#7dd3fc", "#fde68a", "#fbbf24", "#f97316", "#ef4444", "#b91c1c"];
const WVW = [["v", "Салхины хурд v₁₀"], ["lc", "Газрын бүрхэвч (z0)"], ["co", "Рельефийн коэф. c₀"], ["dmg", "Гэр эвдрэх магадлал"]], WVK = WVW.map((o) => o[0]);
const RPS = [2, 10, 25, 50, 100], WKIND = [["hill", "Толгодот газар"], ["mount", "Уулс"], ["valley", "Голын хөндий"], ["plain", "Тал"]], WKK = WKIND.map((o) => o[0]);

M.wind = (X, K, B, G) => {
  const P = X.p, SM = K.small, NW = 97, NH = 61, CELL = 40, NT = G.low ? 110 : 200, NP = G.low ? 200 : 420;
  const st = { seed: seed0(), log: [], vw: [], gum: 0 };
  let g = null, SL = null, TP = null, ASP = null, LCG = null, V = null, CO = null, QG = null, DG = null, GU = null, Vref = 0, TW = { i: 48, j: 30 }, TS = {}, pv = {}, dirty = true, spin = 0;
  const gB = KIT.gate(5), ar = KIT.rng(97531), o3 = [0, 0, 0];
  const T = G.terrain(land(1, "hill", NW, NH, CELL), { size: TSZ, hx: 2, at: TAT, color: "elev",
    pick: (i, j) => { X.setParam("px", Math.round(i / (NW - 1) * 100)); X.setParam("py", Math.round(j / (NH - 1) * 100)); probe(); X.step(2); }, tag: "Газрын гадарга — дарж анемометрийн шонг байршуулна" });
  const TR = G.trees(NT, { kind: "conifer", parent: T.g, scale: 0.17 });
  const GI = K.inst(gerGeo(K), 26, { parent: T.g, r: 0.85 }), HB = K.inst(K.boxGeo(), 18, { parent: T.g, r: 0.8 }), HR = K.inst(roofGeo(K), 18, { parent: T.g, r: 0.7 });
  X.tag(GI.mesh, "Гэр (томруулсан) — салхины хажуугийн даралт F = q·Cf·A; бэхэлгээгүй гэр ≈ 24–27 м/с-д хөдөлнө (сургалтын)"); X.tag(HB.mesh, "Байшин — хөнгөн төмөр дээврийг салхи сорж өргөнө");
  const mast = new T3.Group(); T.g.add(mast);
  mast.add(K.sculpt("ghzb-mast", (s) => s.cyl(0.05, 0.06, 0.03, 0, 0, 0, "#334155").cyl(0.011, 0.015, 0.78, 0, 0, 0, "#cbd5e1", { m: 1 }).box(0.13, 0.03, 0.03, 0.06, 0.62, 0, "#f8fafc")));
  const cups = K.sculpt("ghzb-cups", (s) => s.box(0.2, 0.01, 0.01, 0, 0, 0, "#475569").box(0.01, 0.01, 0.2, 0, 0, 0, "#475569").sph(0.028, 0.1, 0, 0, "#ef4444").sph(0.028, -0.1, 0, 0, "#ef4444")
    .sph(0.028, 0, 0, 0.1, "#ef4444").sph(0.028, 0, 0, -0.1, "#ef4444")); cups.position.y = 0.79; mast.add(cups);
  X.tag(mast, "Аяган анемометр (10 м-ийн шон) — 3 секундын хүчтэй түрэлт (gust) хэмжинэ");
  const lbl = K.label("", cups, { cls: "hot" });
  const PT = G.parts(NP, { size: SM ? 0.075 : 0.06, color: "#e0f2fe", parent: T.g }), pI = new Float32Array(NP), pJ = new Float32Array(NP), pA = new Float32Array(NP);
  const WA = G.arrow([0, 2, 0], [0, 2, 0.1], "#0284c7", 0.05), lW = K.label("", [TAT[0], 2.3, TAT[2]], { wide: true });
  const bd = BRD(G, "Салхины ачаалал ба эвдрэлийн муруй");
  const VT = (Tr) => GU.u - GU.a * Math.log(-Math.log(1 - 1 / Tr));
  function gum() { const R = rx(hash(st.seed, 31)), u = 15.5 + 5 * R(), a = 2.3 + 1.5 * R(), xs = [];
    for (let y = 0; y < 30; y++) xs.push(r1(u - a * Math.log(-Math.log(clamp(R(), 0.003, 0.997))))); GU = { u, a, xs }; }
  function gplot() {
    const s = GU.xs.slice().sort((a, b) => a - b), n = s.length; X.plotSet(0, s.map((v, q) => [r3(-Math.log(-Math.log((q + 1) / (n + 1)))), v]));
    if (st.gum) { const E = gfit(), y0 = -1.5, y1 = 5; X.plotSet(1, [[y0, r2(E.u + E.a * y0)], [y1, r2(E.u + E.a * y1)]]); } else X.plotSet(1, []);
  }
  function gfit() { const m = BIZ.mean(GU.xs), s = BIZ.sd(GU.xs), a = Math.sqrt(6) * s / Math.PI; return { u: m - 0.5772 * a, a, m, s }; }
  function build() {
    gum(); g = land(st.seed, P.kind, NW, NH, CELL); T.set(g, { rebase: true }); SL = slope(g); ASP = aspect(g); TP = tpi(g, 6);
    const N = GK.noise(hash(st.seed, 5)), R = rx(hash(st.seed, 6)); LCG = grid(NW, NH, 0, CELL); let best = null;
    for (let q = 0; q < 40; q++) { const i = 22 + Math.floor(R() * 53), j = 15 + Math.floor(R() * 31), k = j * NW + i, s = SL.a[k] + Math.abs(TP.a[k]) * 0.2; if (!best || s < best[2]) best = [i, j, s]; }
    TW = { i: best[0], j: best[1] };
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const k = j * NW + i, x = i / 24, y = j / 24, a = ASP.a[k]; let c = 0;
      if (Math.hypot(i - TW.i, (j - TW.j) * 1.1) < 5.5 + 1.5 * N.n2(x * 3, y * 3)) c = 3;
      else if (a >= 0 && Math.cos(a * D2R) > 0.2 && SL.a[k] > 5 && N.fbm(x, y, { oct: 3 }) > -0.2) c = 2;
      else if (N.fbm(x * 1.7 + 9, y * 1.7, { oct: 3 }) > 0.28) c = 1;
      LCG.a[k] = c; }
    let n = 0; for (let q = 0; q < 5000 && n < NT; q++) { const i = 1 + R() * (NW - 3), j = 1 + R() * (NH - 3); if (LCG.a[Math.round(j) * NW + Math.round(i)] !== 2) continue;
      lp(T, i, j, 0, o3); TR.set(n++, o3[0], o3[1], o3[2], 0.8 + 0.5 * R(), (R() - 0.5) * 0.6); }
    for (; n < NT; n++) TR.hide(n);
    for (let q = 0; q < 26; q++) { const a = R() * TAU, r = 2.6 + R() * 2.6;
      lp(T, clamp(TW.i + Math.cos(a) * r, 0, NW - 1), clamp(TW.j + Math.sin(a) * r, 0, NH - 1), 0, o3); GI.set(q, o3[0], o3[1], o3[2], 0.085, 0.08, 0.085, R() * 3); }
    for (let q = 0; q < 18; q++) { const i = TW.i - 2.6 + (q % 6) * 1.05, j = TW.j - 1.3 + Math.floor(q / 6) * 1.3; lp(T, i, j, 0, o3); const h = 0.05 + 0.03 * R();
      HB.set(q, o3[0], o3[1], o3[2], 0.075, h, 0.06, 0); HR.set(q, o3[0], o3[1] + h, o3[2], 0.085, 0.07, 0.065, 0); HB.color(q, "#e7dcc8"); HR.color(q, "#64748b"); }
    for (let q = 0; q < NP; q++) { pI[q] = ar() * (NW - 1); pJ[q] = ar() * (NH - 1); pA[q] = ar() * 4; }
    analyze(); gplot();
  }
  function analyze() {
    const th = +P.dir * D2R, sd = gstats(TP).sd || 1, anc = !!P.anc, n = NW * NH; Vref = VT(+P.rp);
    V ||= grid(NW, NH, 0, CELL); CO ||= grid(NW, NH, 0, CELL); QG ||= grid(NW, NH, 0, CELL); DG ||= grid(NW, NH, 0, CELL);
    let tn = 0, sv = 0, pg = 0, pr = 0;
    for (let k = 0; k < n; k++) { const t = TP.a[k] / sd, s = clamp(0.5 + t / 2.5, 0, 1), phi = Math.min(0.3, Math.tan(SL.a[k] * D2R)), a = ASP.a[k], wf = a >= 0 ? Math.cos(a * D2R - th) : 0;
      const co = clamp(1 + 2 * phi * s * (0.65 + 0.35 * wf) - 0.12 * (1 - s) * sstep(0, 1.5, -t), 0.7, 1.7), v = Vref * crz(Z0[LCG.a[k]]) / CR0 * co, q = 0.5 * RHO(g.a[k]) * v * v;
      CO.a[k] = co; V.a[k] = v; QG.a[k] = q; DG.a[k] = pFail(q, 0, anc);
      if (LCG.a[k] === 3) { tn++; sv += v; pg += DG.a[k]; pr += pFail(q, 2, false); } }
    TS = { n: tn, v: sv / (tn || 1), pg: pg / (tn || 1), pr: pr / (tn || 1) };
    const dx = -Math.sin(th), dz = Math.cos(th), cx = TAT[0], cz = TAT[2]; WA.set([cx - dx * 1.4, 2.05, cz - dz * 1.4], [cx + dx * 1.4, 2.05, cz + dz * 1.4]);
    lW.set(`Салхи ${DIR8[Math.round(+P.dir / 45) % 8]}-ээс · Vᵣ ${nf(Vref, 1)} м/с (${P.rp} жил)`);
    for (let q = 0; q < 26; q++) GI.color(q, KIT.mixc("#f8fafc", "#dc2626", clamp(TS.pg, 0, 1)));
    paint(); probe();
  }
  function paint() { const v = P.view; if (!st.vw.includes(v)) st.vw.push(v);
    if (v === "v") T.recolor({ g: V, fn: (x) => cmap("temp", clamp(x / 45, 0, 1)) });
    else if (v === "lc") T.recolor({ g: LCG, fn: (c) => LCR[c] });
    else if (v === "co") T.recolor({ g: CO, fn: (c) => cmap("div", -clamp((c - 1) / 0.45, -1, 1)) });
    else T.recolor({ g: DG, fn: (p) => sigC(p) });
    dirty = true; }
  function probe() {
    if (!V) return; const i = Math.round(clamp(+P.px, 0, 100) / 100 * (NW - 1)), j = Math.round(clamp(+P.py, 0, 100) / 100 * (NH - 1)), k = j * NW + i, q = QG.a[k], anc = !!P.anc;
    pv = { i, j, z: g.a[k], v: V.a[k], q, co: CO.a[k], lc: LCG.a[k], rho: RHO(g.a[k]), F: OBJ.map((o) => q * o[1] * o[2] * (o[3] || 1)), P: OBJ.map((o, n) => pFail(q, n, anc)) };
    T.place(mast, i, j); lbl.set(`${nf(pv.v, 1)} м/с · q ${nf(q, 0)} Па`); dirty = true;
  }
  function drawBoard() {
    const c = bd.ctx, W = 1024, H = 640, anc = !!P.anc, rho = pv.rho || 1.1; bgc(c, W, H);
    tx(c, `Эвдрэлийн муруй P(эвдрэл | v), ρ = ${nf(rho, 3)} кг/м³`, 16, 24, { s: 24, w: 800, c: "#1e3a8a", max: 560 });
    const S = OBJ.map((o, n) => { const pts = []; for (let v = 0; v <= 60; v += 1.5) pts.push([v, 100 * pFail(0.5 * rho * v * v, n, anc)]);
      return { pts, c: o[5], w: 3, n: OBS[n] + (n === 0 && anc ? " (бэхэлсэн)" : "") }; });
    plot(c, 8, 44, 580, 400, S, { xr: [0, 60], yr: [0, 100], xl: "Салхины хурд v₁₀, м/с", yl: "Эвдрэх магадлал, %", s: 18, lines: [{ x: r1(pv.v || 0), c: "#0f172a", n: "цэг" }] });
    let y = 26; const x0 = 606, ln = (t, o = {}) => { tx(c, t, x0, y, { s: o.s || 20, w: o.w || 600, c: o.c || "#0f172a", max: 404 }); y += o.dy || 29; };
    const b = bfOf(pv.v || 0);
    ln(`Цэг: ${nf(pv.z, 0)} м, ${LCN[pv.lc] || "—"} (z0 ${nf(Z0[pv.lc] ?? NaN, 2)} м)`, { w: 700 });
    ln(`v₁₀ = Vᵣ·c_r(z0)/c_r(0.05)·c₀ = ${nf(pv.v, 1)} м/с`); ln(`c₀ = ${nf(pv.co, 2)} · Бофорт ${b}`, { w: 700 });
    ln(BFD[b], { s: 17, c: "#b91c1c" }); ln(`q = ½ρv² = ${nf(pv.q, 0)} Па`, { w: 800, c: "#1d4ed8" });
    OBJ.forEach((o, n) => ln(`${OBS[n]}: ${n === 1 ? "M = " + nf((pv.F?.[n] || 0) / 1000, 1) + " кН·м" : "F = " + nf((pv.F?.[n] || 0) / 1000, 2) + " кН"} → ${pctS(pv.P?.[n] || 0)}`, { s: 18, c: o[5] }));
    y += 6; ln("Суурин (томруулсан гэр, байшин):", { w: 800, s: 19 }); ln(`дундаж ${nf(TS.v, 1)} м/с · гэр ${pctS(TS.pg)} · дээвэр ${pctS(TS.pr)}`, { s: 18 });
    const bx = 16, by = 520, bw = 992 / 6; tx(c, "Бофорт ба хохирлын шкал (7–12)", bx, by - 14, { s: 18, w: 800, c: "#334155" });
    for (let q = 7; q <= 12; q++) { const x = bx + (q - 7) * bw; c.fillStyle = q === b ? "#fde047" : KIT.mixc("#fef3c7", "#ef4444", (q - 7) / 5); c.fillRect(x, by, bw - 4, 92);
      tx(c, `${q}: ${nf(BFT[q - 1], 1)}+ м/с`, x + 6, by + 16, { s: 17, w: 800, max: bw - 14 }); tx(c, BFD[q].split(" — ")[0], x + 6, by + 42, { s: 16, max: bw - 14 });
      tx(c, (BFD[q].split(" — ")[1] || "").slice(0, 28), x + 6, by + 68, { s: 14, c: "#334155", max: bw - 14 }); }
    bd.dirty();
  }
  function score() {
    const Lg = st.log, crest = Lg.some((r) => r[5] >= 1.12), shel = Lg.some((r) => r[5] < 0.97 || r[4] === 2), c1 = Lg.length >= 3 && crest && shel;
    const c2 = new Set(Lg.map((r) => r[1])).size >= 2, c3 = !!st.gum, c4 = new Set(Lg.map((r) => r[3])).size >= 2, c5 = st.vw.length >= 3, c6 = new Set(Lg.map((r) => r[2])).size >= 2;
    const sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0), E = gfit();
    const cm = Lg.length ? Math.max(...Lg.map((r) => r[5])) : NaN, cn = Lg.length ? Math.min(...Lg.map((r) => r[5])) : NaN;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ≥ 3 цэгт хэмжиж, хяр (c₀ ≥ 1.12) ба нөмөр (c₀ < 0.97 эсвэл ой)-ийг хоёуланг нь бүртгэсэн (25) — c₀ ${nf(cn, 2)}…${nf(cm, 2)}<br>` +
      `${ok(c2)} ≥ 2 давтагдах хугацааг харьцуулсан (15)<br>${ok(c3)} Гумбелийн шинжилгээ (20) — û = ${nf(E.u, 1)} м/с, α̂ = ${nf(E.a, 2)}; V₅₀ ≈ ${nf(E.u + 3.902 * E.a, 1)} м/с ` +
      `(загварын үнэн: u = ${nf(GU.u, 1)}, α = ${nf(GU.a, 2)})<br>${ok(c4)} Гэрийн бэхэлгээтэй ба бэхэлгээгүйг харьцуулсан (15) — v₅₀: ${nf(Math.sqrt(2 * q50Of(0, false) / 1.06), 1)} → ` +
      `${nf(Math.sqrt(2 * q50Of(0, true) / 1.06), 1)} м/с (1 500 м-т)<br>${ok(c5)} ≥ 3 давхаргын зураг үзсэн (10)<br>${ok(c6)} ≥ 2 салхины чиглэлд хэмжсэн (15)<br>` +
      `Лавлах: q = ½ρv² — 1 500 м өндөрт ρ ≈ 1.03 кг/м³ тул ижил хурдад даралт далайн түвшнийхээс ≈ 16 % бага; ой (z0 ≈ 0.8 м) 10 м-ийн салхийг ≈ 40 % сулруулна.`);
    X.step(5);
  }
  return {
    title: "Хүчтэй салхи: хурдны зураг, рельеф ба барзгарын нөлөө, ачаалал, эвдрэлийн муруй",
    goal: "Давтагдах хугацааны (Гумбел) салхины хурдаас <b>10 м-ийн салхины зураг</b> байгуулж, газрын бүрхэвчийн <b>барзгар (z0)</b> салхийг сулруулах, <b>хяр, салхин тал</b>-д " +
      "хурдсах (c₀)-ыг хэмжих; <b>q = ½ρv²</b> ба F = q·Cf·A-аар гэр, мод, дээвэр, самбарын ачааллыг тооцож <b>эвдрэлийн муруй</b>, Бофорт ба хохирлын шкалаар үнэлэх.",
    kit: ["DEM 97 × 61 нүд (40 м), 3.84 × 2.4 км", "Газрын бүрхэвч: тал, бут, ой, суурин (z0)", "Аяган анемометр (10 м-ийн шон)", "30 жилийн жилийн хамгийн их салхины цуваа",
      "Эвдрэлийн муруйн самбар, Бофортын шкал"],
    theory: "<b>Давтагдах хурд</b> (Гумбел): V<sub>T</sub> = u − α·ln(−ln(1 − 1/T)); моментын арга α = √6·s/π, u = x̄ − 0.5772·α.<br>" +
      "<b>Барзгар:</b> c<sub>r</sub>(z) = k<sub>r</sub>·ln(z/z0), k<sub>r</sub> = 0.19·(z0/0.05)<sup>0.07</sup> (EN 1991-1-4); z0: тал 0.03, бут 0.1, суурин 0.5, ой 0.8 м.<br>" +
      "<b>Рельеф:</b> c₀ = 1 + 2·s·Φ (Φ — налуу ≤ 0.3, s — хяр 1, хөндий 0) салхин талд их, салхины доод талд бага (бүдүүвч). v₁₀ = V<sub>T</sub>·c<sub>r</sub>/c<sub>r</sub>(0.05)·c₀.<br>" +
      "<b>Даралт:</b> q = ½ρv², ρ = 1.225·e<sup>−z/8434</sup> кг/м³; хүч F = q·C<sub>f</sub>·A, мод — момент M = F·h. <b>Эвдрэл:</b> P = Φ(ln(q/q₅₀)/β), β = 0.3. " +
      "Биетийн даац, станцын цуваа — <b>сургалтын утга</b>.",
    safety: "Хүчтэй салхины (≥ 15 м/с) сэрэмжлүүлэгтэй үед гэрийг олсоор бэхэлж, тооно, хаалгыг хааж, хийсэх эд зүйлсийг уяна. Мод, цахилгааны шон, самбар, хөнгөн дээврээс зайдуу, " +
      "бат бөх барилгын салхины доод талд хоргодно. Шон руу авирч багаж засахыг салхитай үед хориглоно.",
    steps: ["Рельеф, давтагдах хугацаа, салхины чиглэлийг сонгож «Салхины хурд» зургийг харна.", "Анемометрийг (гадарга дээр дарж эсвэл X, Y) хяр, хөндий, ойд тавьж «Хэмжилт бүртгэх».",
      "Газрын бүрхэвч, c₀, гэр эвдрэх магадлалын зургийг сольж харна.", "«Гумбелийн шинжилгээ» — 30 жилийн цуваанаас u, α, V₅₀-ийг тооцно.",
      "Гэрийн бэхэлгээ, чиглэл, давтагдах хугацааг сольж дахин бүртгэнэ.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "kind", n: "Рельеф", opts: WKIND, v: "hill" },
      { k: "rp", n: "Давтагдах хугацаа", opts: RPS.map((r) => [r, `${r} жил (P = ${nf(100 / r, r > 10 ? 0 : 0)} %/жил)`]), v: 50 },
      { k: "dir", n: "Салхи ирэх зүг", opts: DIR8.map((d, q) => [q * 45, `${d} — ${DIRN[q]} (${q * 45}°)`]), v: 315 },
      { k: "view", n: "Зураглал", opts: WVW, v: "v" },
      { k: "anc", n: "Гэрийг олсоор бэхэлсэн", bool: true, v: false },
      { k: "px", n: "Анемометр: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "py", n: "Анемометр: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 45 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "gum", n: "Гумбелийн шинжилгээ", icon: "chart" }, { k: "new", n: "Шинэ газар", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Бууруулсан хувьсагч y = −ln(−ln F)", y: "Жилийн хамгийн их салхи, м/с", type: "both", series: [{ n: "30 жилийн цуваа", c: "#2563eb" }, { n: "Гумбелийн шугам", c: "#dc2626" }] },
    cols: ["Газар", "T, жил", "Зүг", "Бүрхэвч", "c₀", "v₁₀, м/с", "q, Па", "Гэр", "Мод", "Дээвэр"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; st.vw = []; st.gum = 0; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind") { build(); X.step(0); } else if (k === "rp" || k === "dir" || k === "anc") { analyze(); X.step(4); }
      else if (k === "view") { paint(); X.step(2); } else if (k === "px" || k === "py") { probe(); X.step(1); }
    },
    onAction(k) {
      if (k === "rec") { const pg = pv.P || [];
        X.row([WKIND.find((o) => o[0] === P.kind)?.[1] || "", +P.rp, DIR8[Math.round(+P.dir / 45) % 8], LCN[pv.lc] + (P.anc ? ", бэхэлсэн гэр" : ""), nf(pv.co, 2), nf(pv.v, 1), nf(pv.q, 0),
          pctS(pg[0]), pctS(pg[1]), pctS(pg[2])]);
        st.log.push([P.kind, +P.rp, +P.dir, P.anc ? 1 : 0, pv.lc, r3(pv.co), r2(pv.v), r3(pg[0] || 0)]); if (st.log.length > 40) st.log.shift();
        X.note(`Бүртгэв: v₁₀ ${nf(pv.v, 1)} м/с, c₀ ${nf(pv.co, 2)}, q ${nf(pv.q, 0)} Па`); X.step(1); }
      else if (k === "gum") { st.gum = 1; gplot(); const E = gfit(); X.note(`Гумбел: û = ${nf(E.u, 1)} м/с, α̂ = ${nf(E.a, 2)} → V₅₀ ≈ ${nf(E.u + 3.902 * E.a, 1)} м/с`); X.step(3); }
      else if (k === "new") { st.seed = seed0(); st.gum = 0; build(); X.note("Шинэ газар (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!V) return; const th = +P.dir * D2R, dx = -Math.sin(th), dz = Math.cos(th);
      for (let n = 0; n < NP; n++) { let i = pI[n], j = pJ[n]; const v = V.a[Math.round(clamp(j, 0, NH - 1)) * NW + Math.round(clamp(i, 0, NW - 1))];
        i += dx * v * 0.2 * dt; j += dz * v * 0.2 * dt; pA[n] += dt;
        if (i < 0 || j < 0 || i > NW - 1 || j > NH - 1 || pA[n] > 4.5) { pI[n] = ar() * (NW - 1); pJ[n] = ar() * (NH - 1); pA[n] = 0; PT.hide(n); continue; }
        pI[n] = i; pJ[n] = j; lp(T, i, j, 0.09 + 0.05 * Math.sin(pA[n] * 3 + n), o3); PT.set(n, o3[0], o3[1], o3[2]); PT.col(n, PCOL[Math.min(7, Math.floor(v / 6))]); }
      PT.flush(); spin += dt * (pv.v || 0) * 0.8; cups.rotation.y = spin;
      if (dirty && gB(dt)) { dirty = false; drawBoard(); }
    },
    read: () => { const b = bfOf(pv.v || 0);
      return [["Vᵣ (задгай газар, T жил)", nf(Vref, 1), "м/с"], ["Цэгийн салхи v₁₀", nf(pv.v, 1), "м/с"], ["Бофорт", `${b} — ${BFD[b].split(" — ")[0]}`],
        ["Агаарын нягт ρ", nf(pv.rho, 3), "кг/м³"], ["Салхины даралт q", nf(pv.q, 0), "Па"], ["Рельефийн коэф. c₀", nf(pv.co, 2)], ["Гэр эвдрэх магадлал", pctS(pv.P?.[0])],
        ["Сууринд эвдрэх гэр", pctS(TS.pg)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, vw: st.vw, gum: st.gum }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arrN(s.log, 40, (r) => (r.length >= 8 ? [oneOf(r[0], WKK, "hill"), oneOf(r[1], RPS, 50), oneOf(r[2], [0, 45, 90, 135, 180, 225, 270, 315], 315), r[3] ? 1 : 0,
        Math.round(num(r[4], 0, 3, 0)), num(r[5], 0.5, 2, 1), num(r[6], 0, 120, 0), num(r[7], 0, 1, 0)] : null));
      st.vw = (Array.isArray(s.vw) ? s.vw : []).filter((v) => WVK.includes(v)).slice(0, 4); st.gum = s.gum ? 1 : 0;
      if (sd !== st.seed) { st.seed = sd; build(); } else { paint(); gplot(); }
    },
  };
};

/* ======================= storm — шуурганы замнал, тодорхойгүйн конус, сэрэмжлүүлэг ======================= */
const STY = { dust: { n: "Шороон шуурга", R: 13, U: [45, 70], col: "#c08a4a", pc: ["#b45309", "#d6a35c", "#a16207"] },
  hail: { n: "Аадар, мөндөртэй шуурганы эс", R: 7, U: [30, 50], col: "#64748b", pc: ["#93c5fd", "#bfdbfe", "#ffffff"] },
  bliz: { n: "Цасан шуурга", R: 15, U: [35, 55], col: "#f1f5f9", pc: ["#ffffff", "#e2e8f0", "#f8fafc"] } };
const STK = Object.keys(STY), TWN = ["А сум", "Б сум", "В сум", "Г баг", "Д баг"];
const hailD = (cape) => clamp((0.3 * Math.sqrt(2 * cape) / 9) ** 2, 0.3, 15);       // см: w ≈ 0.3·√(2·CAPE), D = (w/9)²
const visOf = (ty, u) => (ty === "dust" ? clamp(12 * Math.exp(-0.23 * (u - 6)), 0.05, 12) : ty === "bliz" ? clamp(8 * Math.exp(-0.25 * (u - 5)), 0.03, 10) : clamp(4 * Math.exp(-0.06 * (u - 6)), 0.4, 4));

M.storm = (X, K, B, G) => {
  const P = X.p, SM = K.small, NW = 97, NH = 61, TEND = 240, NPS = G.low ? 220 : 420;
  const st = { seed: seed0(), t: 0, fc: [], warn: [-1, -1, -1, -1, -1], done: 0, log: [] };
  let TRK = [], tEnd = TEND, TW = [], FC = null, FC0 = null, EV = null, disp = [0, 30], ovDirty = true, bdDirty = true, tA = 0, typeShown = "";
  const gO = KIT.gate(4), gB = KIT.gate(5), ar = KIT.rng(4242), o3 = [0, 0, 0], KMD = TSZ / (NW - 1);
  const T = G.terrain(land(1, "hill", NW, NH, 1000, { gen: 40 }), { size: TSZ, hx: 22, at: TAT, color: "elev", tag: "Нутаг дэвсгэр 96 × 60 км (босоо өсгөлт 22×)" });
  const OV = document.createElement("canvas"); OV.width = 576; OV.height = 366;
  const cities = TWN.map((_, c) => { const gr = new T3.Group(); T.g.add(gr); const R = rx(hash(77, c)), lots = [];
    for (let q = 0; q < 9; q++) lots.push({ x: (q % 3 - 1) * 0.075 + (R() - 0.5) * 0.02, z: (Math.floor(q / 3) - 1) * 0.075, w: 0.05, d: 0.05, h: 0.03 + 0.07 * R(), c: q === 4 ? "#e2e8f0" : "#d6c3a1" });
    G.city(lots, { parent: gr }); return gr; });
  const tl = TWN.map((n, q) => K.label(n, cities[q], { wide: true }));
  const radar = K.put(K.sculpt("ghzb-radar", (s) => s.box(0.16, 0.16, 0.16, 0, 0, 0, "#e2e8f0").cyl(0.025, 0.025, 0.2, 0, 0.16, 0, "#94a3b8").sph(0.12, 0, 0.44, 0, "#f8fafc")), 0, 0, 0);
  T.g.add(radar); X.tag(radar, "Цаг уурын радар — 10 минут тутам шуурганы төвийн байрлалыг (±1.2 км) хэмжинэ");
  const SG = new T3.Group(); T.g.add(SG);
  const cb = K.sculpt("ghzb-cb", (s) => s.cyl(0.3, 0.4, 0.1, 0, 0.42, 0, "#64748b").sph(0.42, 0, 0.72, 0, "#cbd5e1", { sy: 0.7 }).sph(0.34, 0.25, 0.84, 0.12, "#e2e8f0", { sy: 0.8 })
    .sph(0.32, -0.24, 0.8, -0.1, "#cbd5e1", { sy: 0.8 }).sph(0.32, 0, 1.12, 0, "#f1f5f9").sph(0.25, 0.04, 1.42, 0.02, "#f8fafc").cyl(0.85, 0.5, 0.14, 0.22, 1.6, 0, "#e2e8f0", { seg: 24 }));
  SG.add(cb); X.tag(cb, "Шуурганы эс (кумулонимбус): хүчтэй өгсөх урсгал мөндөр ургуулна, дээд хэсэг нь дөш хэлбэртэй");
  const haze = new T3.Mesh(K.ballGeo(), K.own("#c08a4a", { op: 0.3 })); SG.add(haze); X.tag(haze, "Шуурганы хамрах хүрээ (харагдах зай эрс буурна)");
  const PS = G.parts(NPS, { size: SM ? 0.06 : 0.05, color: "#ffffff", parent: SG }), sl = K.label("", SG, { cls: "hot" });
  const bd = BRD(G, "Шуурганы таамаг ба сэрэмжлүүлэг");
  const ty = () => STY[P.type] || STY.dust, ti = () => Math.max(0, STK.indexOf(P.type));
  const obsAt = (t) => { const R = rx(hash(st.seed, ti() + 1, t, 43)), p = TRK[Math.min(t, TRK.length - 1)]; return [p[0] + 1.2 * R.g(), p[1] + 1.2 * R.g()]; };
  const nObs = () => Math.floor(st.t / 10) + 1;
  function gen() {
    const Y = ty(), R = rx(hash(st.seed, ti() + 1, 41)), U = (Y.U[0] + R() * (Y.U[1] - Y.U[0])) / 60, om = (-0.16 + 0.32 * R()) * D2R, ph = R() * 6;
    let x = 1, y = 16 + R() * 28, h = (-14 + 28 * R()) * D2R; TRK = [];
    for (let t = 0; t <= TEND; t++) { TRK.push([x, y]); x += U * Math.cos(h); y += U * Math.sin(h); h += om + 0.004 * Math.sin(t / 17 + ph); }
    tEnd = TEND; for (let t = 0; t <= TEND; t++) { const [a, b] = TRK[t]; if (a > NW - 1 + Y.R * 0.4 || b < -Y.R || b > NH - 1 + Y.R) { tEnd = clamp(Math.ceil(t / 10) * 10, 30, TEND); break; } }
    const R2 = rx(hash(st.seed, ti() + 1, 42)), pts = [];
    for (let q = 0; q < 2; q++) { const t = Math.round(tEnd * (0.42 + 0.32 * q)), p = TRK[t], p2 = TRK[Math.min(TEND, t + 1)],
        dx = p2[0] - p[0], dy = p2[1] - p[1], L0 = Math.hypot(dx, dy) || 1, off = (R2() - 0.5) * 1.5 * Y.R;
      pts.push([clamp(p[0] - dy / L0 * off, 4, NW - 4), clamp(p[1] + dx / L0 * off, 4, NH - 4)]); }
    for (let q = 0; pts.length < 5 && q < 400; q++) { const c = [28 + R2() * 64, 5 + R2() * 51]; if (pts.every((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) > 11)) pts.push(c); }
    while (pts.length < 5) pts.push([30 + pts.length * 12, 8 + pts.length * 9]);
    R2.shuffle(pts); TW = pts.map((p, q) => { let ta = NaN; for (let t = 0; t <= tEnd; t++) if (Math.hypot(TRK[t][0] - p[0], TRK[t][1] - p[1]) < Y.R) { ta = t; break; }
      return { x: p[0], y: p[1], pop: Math.round(600 + 7400 * R2() ** 2), ta, n: TWN[q] }; });
    TW.forEach((w, q) => { lp(T, w.x, w.y, 0, o3); cities[q].position.set(o3[0], o3[1], o3[2]); });
    lp(T, 4, 30, 0, o3); radar.position.set(o3[0], o3[1], o3[2]); disp = TRK[0].slice();
    const sc = Y.R * KMD; cb.visible = P.type === "hail"; haze.visible = !cb.visible; cb.scale.setScalar(sc / 0.62); haze.scale.set(sc, 0.32, sc); haze.material.color.copy(X.col(Y.col));
    for (let n = 0; n < NPS; n++) PS.col(n, Y.pc[n % 3]); typeShown = P.type;
  }
  function forecast(tf) {
    const ts = [], xs = [], ys = []; for (let t = 0; t <= tf; t += 10) { const o = obsAt(t); ts.push(t); xs.push(o[0]); ys.push(o[1]); }
    if (ts.length < 3) return null; const fx = BIZ.ols(ts, xs), fy = BIZ.ols(ts, ys); if (!fx.ok || !fy.ok) return null;
    const vx = fx.b[1], vy = fy.b[1], U = Math.hypot(vx, vy), pos = (t) => [fx.b[0] + vx * t, fy.b[0] + vy * t];
    const sig = (tau) => { const a = fx.predict([tf + tau]).se, b = fy.predict([tf + tau]).se; return Math.sqrt((a * a + b * b) / 2 + (0.1 * U * tau) ** 2 + 1); };
    const Rs = ty().R, Pk = TW.map((w) => { let dm = Infinity, tm = 0, te = NaN;
      for (let tau = 0; tau <= TEND - tf; tau += 2) { const p = pos(tf + tau), d = Math.hypot(p[0] - w.x, p[1] - w.y); if (d < dm) { dm = d; tm = tau; } if (te !== te && d <= Rs) te = tau; }
      const s = sig(tm); return { p: clamp(Phi((Rs - dm) / s) - Phi((-Rs - dm) / s), 0, 1), eta: tf + (te === te ? te : tm), d: dm }; });
    return { tf, n: ts.length, vx, vy, U, pos, sig, r90: (tau) => 1.645 * sig(tau), brg: ((Math.atan2(vx, -vy) / D2R) + 360) % 360, P: Pk, x0: xs[xs.length - 1], y0: ys[ys.length - 1] };
  }
  function evaluate() {
    const hits = TW.map((w) => w.ta === w.ta), wr = st.warn.map((t, q) => t >= 0), lead = [];
    let hw = 0, nh = 0, fa = 0, nw = 0; TW.forEach((w, q) => { if (hits[q]) { nh++; if (wr[q] && st.warn[q] <= w.ta) { hw++; lead.push(w.ta - st.warn[q]); } } if (wr[q]) { nw++; if (!hits[q]) fa++; } });
    return { pod: nh ? hw / nh : NaN, far: nw ? fa / nw : 0, lead: lead.length ? lead.reduce((a, b) => a + b, 0) / lead.length : NaN, nh, nw, hw, fa };
  }
  function finish() {
    if (st.done) return; st.done = 1; EV = evaluate(); const f0 = st.fc.length ? Math.floor(st.fc[0] / 10) + 1 : 0;
    st.log.push([ti(), r3(EV.pod === EV.pod ? EV.pod : -1), r3(EV.far), r1(EV.lead === EV.lead ? EV.lead : -1), st.fc.length, f0]); if (st.log.length > 20) st.log.shift();
    X.row([ty().n, `${tEnd} мин`, `${EV.nh} суурин`, `${EV.hw}/${EV.nh}`, nf(EV.pod * 100, 0) + " %", nf(EV.far * 100, 0) + " %", EV.lead === EV.lead ? nf(EV.lead, 0) + " мин" : "—"]);
    X.note(`Шуурга дуусав: POD ${pctS(EV.pod)}, FAR ${pctS(EV.far)}, дундаж сэрэмжлүүлгийн хугацаа ${EV.lead === EV.lead ? nf(EV.lead, 0) + " мин" : "—"}`); X.step(4);
  }
  function refit() { FC = st.fc.length ? forecast(st.fc[st.fc.length - 1]) : null; FC0 = st.fc.length ? forecast(st.fc[0]) : null; EV = st.done ? evaluate() : null;
    const cur = (F) => { const a = []; if (F) for (let tau = 0; tau <= 180; tau += 10) a.push([tau, r2(F.r90(tau))]); return a; };
    X.plotSet(0, cur(FC0)); X.plotSet(1, st.fc.length > 1 ? cur(FC) : []); ovDirty = bdDirty = true; }
  function drawOv() {
    const c = OV.getContext("2d"), W = OV.width, H = OV.height, g = T.grid(), s = gstats(g), sx = W / (NW - 1), sy = H / (NH - 1), Y = ty();
    drawGrid(c, g, hyp(s.min - 40, s.max - s.min + 80), 0, 0, W, H, { slot: "ghzbS" });
    c.strokeStyle = "rgba(15,23,42,.12)"; c.lineWidth = 1; for (let x = 0; x <= 96; x += 10) { c.beginPath(); c.moveTo(x * sx, 0); c.lineTo(x * sx, H); c.stroke(); }
    for (let y = 0; y <= 60; y += 10) { c.beginPath(); c.moveTo(0, y * sy); c.lineTo(W, y * sy); c.stroke(); }
    if (FC) { const L1 = [], L2 = [], C = []; for (let tau = 0; tau <= Math.min(180, TEND - FC.tf); tau += 5) { const p = FC.pos(FC.tf + tau), r = FC.r90(tau), nx = -FC.vy / (FC.U || 1), ny = FC.vx / (FC.U || 1);
        C.push([p[0] * sx, p[1] * sy]); L1.push([(p[0] + nx * r) * sx, (p[1] + ny * r) * sy]); L2.push([(p[0] - nx * r) * sx, (p[1] - ny * r) * sy]); }
      c.fillStyle = "rgba(239,68,68,.2)"; c.beginPath(); L1.concat(L2.reverse()).forEach(([x, y], q) => (q ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
      c.strokeStyle = "#dc2626"; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); C.forEach(([x, y], q) => (q ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.setLineDash([]);
      for (const tau of [30, 60, 90, 120]) { if (tau > TEND - FC.tf) break; const p = FC.pos(FC.tf + tau); c.fillStyle = "#7f1d1d"; c.beginPath(); c.arc(p[0] * sx, p[1] * sy, 3, 0, TAU); c.fill();
        tx(c, `+${tau}`, p[0] * sx + 5, p[1] * sy - 8, { s: 12, c: "#7f1d1d", halo: "#fff" }); } }
    if (st.done) { c.strokeStyle = "#0f172a"; c.lineWidth = 2.5; c.beginPath(); for (let t = 0; t <= tEnd; t += 2) { const p = TRK[t]; t ? c.lineTo(p[0] * sx, p[1] * sy) : c.moveTo(p[0] * sx, p[1] * sy); } c.stroke(); }
    c.fillStyle = "#1d4ed8"; c.strokeStyle = "#1d4ed8"; c.lineWidth = 1.5; c.beginPath();
    for (let t = 0; t <= st.t; t += 10) { const o = obsAt(t); t ? c.lineTo(o[0] * sx, o[1] * sy) : c.moveTo(o[0] * sx, o[1] * sy); } c.stroke();
    for (let t = 0; t <= st.t; t += 10) { const o = obsAt(t); c.beginPath(); c.arc(o[0] * sx, o[1] * sy, 3.2, 0, TAU); c.fill(); }
    const p = TRK[Math.min(st.t, TEND)]; c.fillStyle = Y.col + "55"; c.strokeStyle = "#334155"; c.beginPath(); c.arc(p[0] * sx, p[1] * sy, Y.R * sx, 0, TAU); c.fill(); c.stroke();
    TW.forEach((w, q) => { const hit = st.done && w.ta === w.ta, wn = st.warn[q] >= 0; c.fillStyle = hit ? "#dc2626" : "#f8fafc"; c.strokeStyle = wn ? "#f59e0b" : "#0f172a"; c.lineWidth = wn ? 4 : 2;
      c.beginPath(); c.arc(w.x * sx, w.y * sy, 7, 0, TAU); c.fill(); c.stroke(); tx(c, w.n, w.x * sx + 10, w.y * sy, { s: 13, w: 800, c: "#0f172a", halo: "#fff" }); });
    T.overlay(OV);
  }
  function drawBoard() {
    const c = bd.ctx, W = 1024, H = 640, Y = ty(); bgc(c, W, H);
    tx(c, `${Y.n} — t = ${st.t} мин, радарын ${nObs()} ажиглалт${st.done ? " (дууссан)" : ""}`, 16, 26, { s: 25, w: 800, c: "#1e3a8a", max: W - 32 });
    let y = 64; const ln = (t, o = {}) => { tx(c, t, o.x ?? 16, y, { s: o.s || 20, w: o.w || 600, c: o.c || "#0f172a", max: o.max || 480 }); y += o.dy || 30; };
    if (FC) { ln(`Таамаг (${FC.n} ажиглалт, OLS): ${nf(FC.U * 60, 0)} км/ц, ${nf(FC.brg, 0)}° — ${dirTxt(FC.brg)} зүг рүү`, { w: 700 });
      ln(`Конус r₉₀: 30 мин ${nf(FC.r90(30), 1)} км · 60 мин ${nf(FC.r90(60), 1)} км · 120 мин ${nf(FC.r90(120), 1)} км`); }
    else ln("Таамаг алга — ≥ 3 ажиглалт хийгээд «Замнал таамаглах»", { c: "#b45309" });
    y = 64; const x2 = 520;
    if (P.type === "hail") { const D = hailD(+P.cape); ln(`CAPE ${P.cape} Ж/кг → w ≈ ${nf(0.3 * Math.sqrt(2 * +P.cape), 1)} м/с`, { x: x2 });
      ln(`Мөндөр D ≈ ${nf(D, 1)} см, унах хурд ${nf(9 * Math.sqrt(D), 0)} м/с`, { x: x2, w: 800 });
      ln(D < 2 ? "Бага: ургамал, хүлэмж" : D < 5 ? "Дунд: машин, дээвэр, тариа" : "Их: дээвэр цоолно, хүн, малд аюултай", { x: x2, c: "#b91c1c", s: 18 }); }
    else { const v = visOf(P.type, +P.u); ln(`Салхи ${P.u} м/с → харагдах зай ${nf(v, v < 1 ? 2 : 1)} км`, { x: x2, w: 800 });
      ln(v < 0.2 ? "Маш аюултай: зам хаах, хөдөлгөөн зогсоох" : v < 1 ? "Аюултай: гадуур явахгүй, мал хашаанд" : "Анхааруулга: харагдац муудна", { x: x2, c: "#b91c1c", s: 18 }); }
    const rows = TW.map((w, q) => { const f = FC?.P[q], hit = w.ta === w.ta; return [w.n, nfi(w.pop), f ? nf(f.d, 0) : "—", f ? `${nf(f.eta, 0)}` : "—", f ? nf(f.p * 100, 0) : "—",
      st.warn[q] >= 0 ? `${st.warn[q]} мин` : "—",
      st.done ? (hit ? (st.warn[q] >= 0 && st.warn[q] <= w.ta ? `өртсөн, ${w.ta - st.warn[q]} мин` : "өртсөн, амжаагүй") : st.warn[q] >= 0 ? "хуурамч" : "өртөөгүй") : "…"]; });
    const yb = KIT.table(c, 16, 168, 992, 44, ["Суурин", "Хүн ам", "Ойртох, км", "Ирэх, мин", "P, %", "Сэрэмж", "Үр дүн"], rows,
      { s: 19, cw: [1, 1, 1.1, 1, 0.8, 1, 1.9], hl: (r) => (FC && FC.P[r] && FC.P[r].p * 100 >= +P.thr && st.warn[r] < 0 ? "#fef3c7" : null) });
    y = (yb || 440) + 30; ln(`Сэрэмжлүүлгийн босго: P ≥ ${P.thr} % · гаргасан ${st.warn.filter((t) => t >= 0).length}/5`, { w: 700, max: 980 });
    if (EV) ln(`Шалгалт: POD = ${pctS(EV.pod)} (өртсөн ${EV.nh}, амжиж сэрэмжлүүлсэн ${EV.hw}), FAR = ${pctS(EV.far)}, дундаж хугацаа ${EV.lead === EV.lead ? nf(EV.lead, 0) + " мин" : "—"}`,
      { w: 800, c: "#1d4ed8", max: 980 });
    else ln("Улаан конус — 90 %-ийн тодорхойгүйн муж; хугацаа уртсах тусам өргөсдөг", { s: 18, c: "#64748b", max: 980 });
    bd.dirty();
  }
  function score() {
    const Lg = st.log, f4 = st.fc.length && Math.floor(st.fc[0] / 10) + 1 >= 4 || Lg.some((r) => r[5] >= 4), c2 = st.fc.length >= 2 || Lg.some((r) => r[4] >= 2);
    const good = Lg.filter((r) => r[1] >= 0.999), c3 = good.length > 0, c4 = good.some((r) => r[2] <= 0.34), c5 = good.some((r) => r[2] <= 0.34 && r[3] >= 30) || good.some((r) => r[3] >= 30);
    const c6 = new Set(Lg.map((r) => r[0])).size >= 2, sc = (f4 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0), last = Lg[Lg.length - 1];
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(f4)} Эхний таамгийг ≥ 4 ажиглалтаар хийсэн (20)<br>${ok(c2)} Таамгийг шинэчилж конус нарийсахыг харсан (≥ 2 таамаг, 15)<br>` +
      `${ok(c3)} Өртсөн бүх суурийг амжиж сэрэмжлүүлсэн (POD = 100 %, 25)<br>${ok(c4)} Хуурамч сэрэмжлүүлэг FAR ≤ 34 % (15)<br>${ok(c5)} Дундаж сэрэмжлүүлгийн хугацаа ≥ 30 мин (15)<br>` +
      `${ok(c6)} ≥ 2 төрлийн шуурга дуусгасан (10)` +
      (last ? `<br>Сүүлийн шуурга: POD ${last[1] >= 0 ? nf(last[1] * 100, 0) + " %" : "—"}, FAR ${nf(last[2] * 100, 0)} %, хугацаа ${last[3] >= 0 ? nf(last[3], 0) + " мин" : "—"}.` : "") +
      "<br>Лавлах: босгыг бууруулбал POD өсөж FAR ч өснө — сэрэмжлүүлгийн систем хоёрыг тэнцвэржүүлдэг; ажиглалт олон байх тусам хурдны алдаа (se) буурч конус нарийсна.");
    X.step(5);
  }
  function newStorm() { st.t = 0; st.fc = []; st.warn = [-1, -1, -1, -1, -1]; st.done = 0; gen(); refit(); }
  return {
    title: "Шуурганы хөдөлгөөн: замнал мөрдөх, тодорхойгүйн конус, ирэх хугацаа, сэрэмжлүүлэг",
    goal: "Шороон шуурга, аадар-мөндөртэй шуурганы эс, цасан шуурганы төвийг <b>радараар 10 минут тутам</b> ажиглаж, хурд, чиглэлийг <b>шугаман регресс</b>-ээр тодорхойлох; " +
      "<b>тодорхойгүйн конус</b>, суурин тус бүрд <b>ирэх хугацаа ба өртөх магадлал</b>-ыг тооцож, босгоор <b>сэрэмжлүүлэг</b> гаргах; POD, FAR, сэрэмжлүүлгийн хугацаагаар үнэлэх.",
    kit: ["Нутаг 96 × 60 км (1 км нүд)", "Цаг уурын радар (±1.2 км)", "5 суурин (хүн ам)", "3 төрлийн шуурга: шороон, аадар-мөндөр, цасан", "Сэрэмжлүүлгийн самбар"],
    theory: "<b>Замнал:</b> x(t) = a + v<sub>x</sub>t, y(t) = b + v<sub>y</sub>t (OLS); хурд U = √(v<sub>x</sub>² + v<sub>y</sub>²). <b>Конус:</b> σ(τ)² = se²(t) + (0.1·U·τ)² + 1 км², " +
      "r₉₀ = 1.645·σ — регрессийн алдаа ба замнал муруйх (0.1·U·τ, сургалтын) нийлбэр.<br><b>Өртөх магадлал:</b> хамгийн ойртох зай d, шуурганы радиус R: P = Φ((R − d)/σ) − Φ((−R − d)/σ).<br>" +
      "<b>Шалгалт:</b> POD = амжиж сэрэмжлүүлсэн өртөлт / бүх өртөлт, FAR = хуурамч / бүх сэрэмжлүүлэг; хугацаа = ирсэн − сэрэмжлүүлсэн.<br>" +
      "<b>Мөндөр:</b> өгсөх урсгал w ≈ 0.3·√(2·CAPE) (татлага, усны ачааллын засвар — сургалтын), тогтворжих диаметр D ≈ (w/9)² см, унах хурд ≈ 9√D м/с. " +
      "<b>Харагдах зай:</b> салхи хүчтэй байх тусам экспоненциалаар буурна (шороон, цасан шуургад < 1 км — аюултай үзэгдэл; коэффициент сургалтын).",
    safety: "Шуурганы сэрэмжлүүлэг гармагц малаа хашаанд оруулж, зам хөдөлгөөнөөс татгалзана; замд гацвал машиндаа үлдэж, түлш хэмнэж, утсаар байршлаа мэдэгдэнэ. " +
      "Мөндөртэй аадарт барилга дотор, цонхноос зайдуу; цасан шуурганд гэрээсээ олсгүйгээр гарахгүй — харагдах зай хэдхэн метр болдог.",
    steps: ["Шуурганы төрлийг сонгоод «Радар: +10 мин»-ээр 3–4 ажиглалт хийнэ.", "«Замнал таамаглах» — хурд, чиглэл, конус, суурин бүрийн ирэх хугацаа ба магадлалыг уншина.",
      "Босгоо тавьж «Сэрэмжлүүлэг гаргах»; ажиглалт нэмж таамгаа шинэчилнэ.", "CAPE / салхиар мөндрийн хэмжээ, харагдах зайг үнэлнэ.", "«Дуусгах» — бодит замнал, POD, FAR, хугацааг шалгана.",
      "Өөр төрлийн шуурга дээр давтаж «Дүгнэлт»."],
    params: [
      { k: "type", n: "Шуурганы төрөл", opts: STK.map((k) => [k, STY[k].n]), v: "dust" },
      { k: "thr", n: "Сэрэмжлүүлгийн босго P", u: "%", min: 10, max: 90, step: 5, v: 40 },
      { k: "cape", n: "CAPE (аадар, мөндөр)", u: "Ж/кг", min: 300, max: 4000, step: 100, v: 1800 },
      { k: "u", n: "Гадаргын салхи (шороон, цасан)", u: "м/с", min: 6, max: 30, step: 1, v: 18 },
    ],
    actions: [{ k: "obs", n: "Радар: +10 мин", icon: "rec", pri: true }, { k: "fc", n: "Замнал таамаглах", icon: "chart" }, { k: "warn", n: "Сэрэмжлүүлэг гаргах", icon: "bell" },
      { k: "run", n: "Дуусгах", icon: "play" }, { k: "new", n: "Шинэ шуурга", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Урьдчилах хугацаа τ, мин", y: "Конусын хагас өргөн r₉₀, км", type: "line", series: [{ n: "Эхний таамаг", c: "#94a3b8" }, { n: "Сүүлийн таамаг", c: "#dc2626" }] },
    cols: ["Шуурга", "Үргэлжлэл", "Өртсөн", "Амжсан", "POD", "FAR", "Дундаж хугацаа"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); newStorm(); },
    onParam(k) {
      if (k === "type") { newStorm(); X.step(0); } else if (k === "thr") { bdDirty = true; X.step(2); } else { bdDirty = true; X.step(3); }
    },
    onAction(k) {
      if (k === "obs") { if (st.done) { X.note("Шуурга дууссан — «Шинэ шуурга»", true); return; } st.t = Math.min(tEnd, st.t + 10); ovDirty = bdDirty = true; X.step(0); if (st.t >= tEnd) finish(); }
      else if (k === "fc") { if (nObs() < 3) { X.note("Таамаглахад дор хаяж 3 ажиглалт хэрэгтэй", true); return; } if (st.fc[st.fc.length - 1] !== st.t) { st.fc.push(st.t); if (st.fc.length > 20) st.fc.splice(1, 1); }
        refit(); X.note(`Таамаг: ${nf(FC.U * 60, 0)} км/ц, ${nf(FC.brg, 0)}°; 60 мин-д конус ±${nf(FC.r90(60), 1)} км`); X.step(1); }
      else if (k === "warn") { if (!FC) { X.note("Эхлээд замнал таамаглана уу", true); return; } let n = 0;
        TW.forEach((w, q) => { if (st.warn[q] < 0 && FC.P[q].p * 100 >= +P.thr) { st.warn[q] = st.t; n++; } }); ovDirty = bdDirty = true;
        X.note(n ? `${n} суурин сэрэмжлүүлэг авлаа` : `P ≥ ${P.thr} % суурин алга (эсвэл аль хэдийн сэрэмжлүүлсэн)`, !n); X.step(2); }
      else if (k === "run") { if (st.done) { X.note("Аль хэдийн дууссан", true); return; } st.t = tEnd; finish(); refit(); }
      else if (k === "new") { st.seed = seed0(); newStorm(); X.note("Шинэ шуурга (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); tA += dt; if (typeShown !== P.type) gen(); const Y = ty(), tgt = TRK[Math.min(st.t, TEND)], k = Math.min(1, dt * 2.5);
      disp[0] += (tgt[0] - disp[0]) * k; disp[1] += (tgt[1] - disp[1]) * k; const inside = disp[0] < NW - 1 + 3 && disp[1] > -3 && disp[1] < NH + 2; SG.visible = inside;
      lp(T, clamp(disp[0], 0, NW - 1), clamp(disp[1], 0, NH - 1), 0.05, o3); SG.position.set(-TSZ / 2 + disp[0] * KMD, o3[1], -T.D / 2 + disp[1] * KMD); const R = Y.R * KMD;
      const hd = FC ? Math.atan2(FC.vy, FC.vx) : 0, tp = P.type;
      for (let n = 0; n < NPS; n++) { const u = (n * 0.61803) % 1, w = (n * 0.37139) % 1;
        if (tp === "hail") { const a = u * TAU, r = Math.sqrt(w) * R * 0.45, f = (tA * (0.9 + 0.5 * w) + u * 3) % 1; PS.set(n, Math.cos(a) * r, R / 0.62 * 0.42 * (1 - f), Math.sin(a) * r); }
        else if (tp === "dust") { const a = hd + (u - 0.5) * 2.4, r = R * (0.75 + 0.3 * w) + 0.04 * Math.sin(tA * 3 + n), f = (tA * 0.35 + w) % 1;
          PS.set(n, Math.cos(a) * r, f * 0.55 * (1 - Math.abs(u - 0.5)) * R, Math.sin(a) * r); }
        else { const a = u * TAU + tA * (1.6 - w), r = R * (0.15 + 0.85 * w); PS.set(n, Math.cos(a) * r, 0.03 + 0.25 * R * ((u * 7 + tA * 0.5) % 1) * 0.5, Math.sin(a) * r); } }
      PS.flush(); sl.set(st.done ? "Шуурга өнгөрсөн" : `${Y.n.split(" ")[0]} · t = ${st.t} мин`);
      if (ovDirty && gO(dt)) { ovDirty = false; drawOv(); } if (bdDirty && gB(dt)) { bdDirty = false; drawBoard(); }
    },
    read: () => { const mx = FC ? Math.max(...FC.P.map((p) => p.p)) : NaN, im = FC ? FC.P.findIndex((p) => p.p === mx) : -1;
      return [["Загварын хугацаа", `${st.t} мин`], ["Радарын ажиглалт", String(nObs())], ["Таамгийн хурд", FC ? nf(FC.U * 60, 0) : "—", "км/ц"],
        ["Хөдлөх чиглэл", FC ? `${nf(FC.brg, 0)}° — ${dirTxt(FC.brg)}` : "—"], ["Конус 60 мин-д (r₉₀)", FC ? nf(FC.r90(60), 1) : "—", "км"],
        ["Хамгийн их магадлал", FC ? `${TW[im]?.n || ""} ${nf(mx * 100, 0)} %` : "—"],
        P.type === "hail" ? ["Мөндрийн диаметр", nf(hailD(+P.cape), 1), "см"] : ["Харагдах зай", nf(visOf(P.type, +P.u), 2), "км"],
        ["Сэрэмжлүүлэг", `${st.warn.filter((t) => t >= 0).length}/5`], ["POD / FAR", EV ? `${pctS(EV.pod)} / ${pctS(EV.far)}` : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, t: st.t, fc: st.fc, warn: st.warn, done: st.done, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; gen();
      st.t = Math.round(num(s.t, 0, tEnd, 0) / 10) * 10; st.fc = (Array.isArray(s.fc) ? s.fc : []).slice(-20).map((v) => Math.round(num(v, 0, st.t, 0) / 10) * 10).filter((v) => v >= 20);
      st.warn = [0, 1, 2, 3, 4].map((q) => { const v = Array.isArray(s.warn) ? s.warn[q] : -1; return typeof v === "number" && v >= 0 ? Math.round(num(v, 0, st.t, 0)) : -1; });
      st.done = s.done && st.t >= tEnd ? 1 : 0;
      st.log = arrN(s.log, 20, (r) => (r.length >= 6 ? [Math.round(num(r[0], 0, 2, 0)), num(r[1], -1, 1, -1), num(r[2], 0, 1, 0), num(r[3], -1, 300, -1), Math.round(num(r[4], 0, 20, 0)),
        Math.round(num(r[5], 0, 30, 0))] : null));
      disp = TRK[Math.min(st.t, TEND)].slice(); refit();
    },
  };
};

/* ======================= map — олон аюулын зураглал ======================= */
const HZK = ["F", "Q", "S", "W"], HZN = { F: "Үер", Q: "Газар хөдлөлт", S: "Гулсалт", W: "Түймэр" };
const MVW = [["F", "Үерийн аюул (HAND)"], ["Q", "Газар хөдлөлт (PGA)"], ["S", "Гулсалт"], ["W", "Ой хээрийн түймэр"], ["C", "Нийлмэл аюулын анги"], ["O", "Давхцал (≥ 0.5 аюулын тоо)"]], MVK = MVW.map((o) => o[0]);
const CLN = { 3: ["Бага", "Дунд", "Их"], 4: ["Бага", "Дунд", "Их", "Маш их"], 5: ["Маш бага", "Бага", "Дунд", "Их", "Маш их"] };
const CLC = { 3: ["#1a9850", "#fee08b", "#d73027"], 4: ["#1a9850", "#d9ef8b", "#fc8d59", "#b2182b"], 5: ["#1a9850", "#a6d96a", "#fee08b", "#f46d43", "#a50026"] };
const OVC = ["#e5e7eb", "#fde68a", "#fb923c", "#dc2626", "#7f1d1d"], MKIND = [["valley", "Голын хөндий"], ["mount", "Уулс"], ["hill", "Толгодот газар"], ["basin", "Хотгор"]];
const MKK = MKIND.map((o) => o[0]), FDEP = { 10: 1.5, 100: 3, 500: 4.5 }, METH = { wsum: "Жинлэсэн нийлбэр", max: "Максимум", count: "Давхцлын тоо" }, CMET = { eq: "Тэнцүү завсар", quant: "Квантиль", jenks: "Женкс" };
const STN = ["Баянбулаг", "Хөндий", "Голын эх", "Цагаан ам", "Улаан хад", "Нуурын тохой"];

M.map = (X, K, B, G) => {
  const P = X.p, SM = K.small, NW = 97, NH = 61, CELL = 100, NS = 6;
  const st = { seed: seed0(), vw: [], log: [], probes: 0, pi: 48, pj: 30, sel: [] };
  let g = null, SL = null, HN = null, LY = {}, PGA = null, CG = null, CLG = null, OVG = null, BR = [], fault = [[0, 20], [96, 40]], ST = [], stat = {}, dirty = true;
  const gB = KIT.gate(5), n = NW * NH;
  const T = G.terrain(land(1, "valley", NW, NH, CELL), { size: TSZ, hx: 1.6, at: TAT, color: "elev",
    pick: (i, j) => { st.pi = i; st.pj = j; st.probes++; probe(); X.step(5); }, tag: "Газрын гадарга — дарж цэгийн бүх аюулын утгыг уншина" });
  const SEG = T.segs([], "#1d4ed8", { op: 0.95 }), FL = T.line([[0, 20], [96, 40]], "#dc2626", { max: 24, r: 0.025, glow: true });
  X.tag(FL.mesh, "Идэвхтэй хагарал (газар хөдлөлтийн эх үүсвэр)"); X.tag(SEG.mesh, "Голын сүлжээ (урсацын хуримтлал ≥ 120 нүд)");
  const towns = Array.from({ length: NS }, (_, q) => { const gr = new T3.Group(); T.g.add(gr); const R = rx(hash(91, q)), lots = [];
    for (let a = 0; a < 8; a++) lots.push({ x: (a % 3 - 1) * 0.08 + (R() - 0.5) * 0.02, z: (Math.floor(a / 3) - 1) * 0.08, w: 0.055, d: 0.055, h: 0.03 + 0.06 * R(), c: "#e7dcc8" });
    G.city(lots, { parent: gr }); return gr; });
  const tlb = towns.map((t, q) => K.label(STN[q], t, { wide: true })), mk = T.mark(48, 30, "#7c3aed", 1.2);
  const bd = BRD(G, "Олон аюулын зураг (зохиомж)");
  function build() {
    g = land(st.seed, P.kind, NW, NH, CELL); T.set(g, { rebase: true }); SL = slope(g); const AS = aspect(g), hd = hand(g, 120); HN = hd.H;
    SEG.set(streamSegs(hd.S, hd.dir, NW)); const R = rx(hash(st.seed, 71)), y0 = 8 + R() * 45, y1 = 8 + R() * 45; fault = [[0, y0], [NW - 1, y1]];
    const fp = []; for (let q = 0; q <= 20; q++) fp.push([q / 20 * (NW - 1), y0 + (y1 - y0) * q / 20 + 1.5 * Math.sin(q * 1.3 + R())]); FL.set(fp); fault.pts = fp;
    const s = gstats(g), Nz = GK.noise(hash(st.seed, 73)), A = hd.A; LY = { F: new Float32Array(n), Q: new Float32Array(n), S: new Float32Array(n), W: new Float32Array(n) }; PGA = new Float32Array(n);
    // суурин: тэгш, голд ойр газар (давтагдашгүй, хоорондоо ≥ 12 нүд)
    ST = []; for (let q = 0; q < 600 && ST.length < NS; q++) { const i = 4 + Math.floor(R() * (NW - 8)), j = 4 + Math.floor(R() * (NH - 8)), k = j * NW + i;
      if (SL.a[k] > 7 || HN.a[k] > 25 || ST.some((p) => Math.hypot(p.i - i, p.j - j) < 12)) continue; ST.push({ i, j, pop: Math.round(400 + 4600 * R() ** 2) }); }
    while (ST.length < NS) ST.push({ i: 8 + ST.length * 14, j: 30, pop: 500 });
    const fd = FDEP[+P.rp] || 3, M0 = +P.mag, Wraw = new Float32Array(n); let wmax = 0;
    for (let k = 0; k < n; k++) { const i = k % NW, j = (k / NW) | 0, sd = SL.a[k], h = HN.a[k], a = AS.a[k];
      LY.F[k] = h < fd ? clamp((fd - h) / fd, 0, 1) : 0;
      let dm = Infinity; for (let q = 1; q < fp.length; q++) { const [ax, ay] = fp[q - 1], [bx, by] = fp[q], vx = bx - ax, vy = by - ay, t = clamp(((i - ax) * vx + (j - ay) * vy) / (vx * vx + vy * vy), 0, 1);
        dm = Math.min(dm, Math.hypot(i - ax - t * vx, j - ay - t * vy)); }
      const site = sd < 3 && h < 8 ? 1.4 : sd > 20 ? 0.85 : 1.0; PGA[k] = pgaOf(M0, Math.hypot(dm * CELL / 1000, 8)) * site; LY.Q[k] = clamp(PGA[k] / 0.6, 0, 1);
      const wet = clamp((Math.log(A.a[k] * CELL / Math.max(Math.tan(sd * D2R), 0.01)) - 5) / 7, 0, 1); LY.S[k] = clamp(sstep(8, 35, sd) * (0.55 + 0.45 * wet) * (1 + 0.25 * LY.Q[k]), 0, 1);
      const forest = a >= 0 && Math.cos(a * D2R) > 0.2 && sd > 8 && g.a[k] > s.min + 0.25 * (s.max - s.min), fuel = forest ? 1 : h < 2 ? 0.25 : 0.45 + 0.15 * Nz.fbm(i / 20, j / 20, { oct: 3 });
      const dry = a >= 0 ? (1 + Math.cos((a - 180) * D2R)) / 2 : 0.5, ws = 0.5 + 0.5 * Math.min(1, (Math.exp(0.069 * sd) - 1) / (Math.exp(0.069 * 35) - 1));
      Wraw[k] = fuel * (0.5 + 0.5 * dry) * ws; if (Wraw[k] > wmax) wmax = Wraw[k]; }
    for (const p of ST) for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const i = p.i + di, j = p.j + dj; if (i >= 0 && j >= 0 && i < NW && j < NH) Wraw[j * NW + i] *= 0.25; }
    for (let k = 0; k < n; k++) LY.W[k] = Wraw[k] / (wmax || 1);
    ST.forEach((p, q) => { const o = lp(T, p.i, p.j); towns[q].position.set(o[0], o[1], o[2]); });
    combine();
  }
  function combine() {
    const w = HZK.map((k) => +P["w" + k]), sw = w.reduce((a, b) => a + b, 0), ww = sw > 0 ? w : [1, 1, 1, 1], S = ww.reduce((a, b) => a + b, 0), m = P.meth;
    CG ||= grid(NW, NH, 0, CELL); OVG ||= grid(NW, NH, 0, CELL); CLG ||= grid(NW, NH, 0, CELL);
    for (let k = 0; k < n; k++) { let v = 0, c = 0; HZK.forEach((h, q) => { const x = LY[h][k]; if (x >= 0.5) c++; if (!ww[q]) return; v = m === "max" ? Math.max(v, x) : m === "count" ? v : v + ww[q] * x; });
      CG.a[k] = m === "wsum" ? v / S : m === "count" ? HZK.filter((h, q) => ww[q] && LY[h][k] >= 0.5).length / ww.filter((x) => x).length : v; OVG.a[k] = c; }
    const kc = +P.k; BR = classify(CG, kc, P.cls); for (let q = 1; q < BR.length; q++) if (!(BR[q] > BR[q - 1])) BR[q] = BR[q - 1] + 1e-6;
    const ar = new Array(kc).fill(0), pop = new Array(kc).fill(0); let hot = 0;
    for (let k = 0; k < n; k++) { const c = Math.max(0, classOf(CG.a[k], BR)); CLG.a[k] = c; ar[c]++; if (OVG.a[k] >= 2) hot++; }
    const tm = ST.map((p) => { let s = 0, c = 0; for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
        const i = p.i + di, j = p.j + dj; if (i >= 0 && j >= 0 && i < NW && j < NH) { s += CG.a[j * NW + i]; c++; } }
      const cl = Math.max(0, classOf(CG.a[p.j * NW + p.i], BR)); pop[cl] += p.pop; return { m: s / (c || 1), cl }; });
    const hi = ar.slice(-2).reduce((a, b) => a + b, 0) / n, top = tm.reduce((b, t, q) => (t.m > tm[b].m ? q : b), 0);
    stat = { ar: ar.map((v) => v / n), pop, hot: hot / n, hi, popHi: pop.slice(-2).reduce((a, b) => a + b, 0), tm, top, eqw: sw === 0 };
    X.bars(CLN[kc].map((t, q) => [t, +(stat.ar[q] * 100).toFixed(1), CLC[kc][q]])); paint(); probe();
  }
  function paint() { const v = P.view, kc = +P.k; if (!st.vw.includes(v)) st.vw.push(v); const RG = CLC[kc].map(h2r);
    if (HZK.includes(v)) T.recolor({ g: { w: NW, h: NH, a: LY[v], cell: CELL }, fn: (x) => sigC(x) });
    else if (v === "C") T.recolor({ g: CLG, fn: (c) => RG[c] || RG[0] });
    else T.recolor({ g: OVG, fn: (c) => h2r(OVC[Math.min(4, c)]) });
    dirty = true; }
  function probe() { const i = clamp(st.pi, 0, NW - 1), j = clamp(st.pj, 0, NH - 1); T.place(mk, i, j); dirty = true; }
  const pk = () => clamp(st.pj, 0, NH - 1) * NW + clamp(st.pi, 0, NW - 1);
  function drawBoard() {
    const c = bd.ctx, W = 1024, H = 640, v = P.view, kc = +P.k, mx = 16, my = P.mT ? 62 : 16, mw = 640, mh = Math.round(mw * (NH - 1) / (NW - 1)), RG = CLC[kc]; bgc(c, W, H, "#ffffff");
    const lay = HZK.includes(v) ? { w: NW, h: NH, a: LY[v] } : v === "C" ? CLG : OVG;
    drawGrid(c, lay, (x) => (HZK.includes(v) ? sigC(x) : v === "C" ? h2r(RG[x] || RG[0]) : h2r(OVC[Math.min(4, x)])), mx, my, mw, mh, { slot: "ghzbM", smooth: false });
    c.strokeStyle = "#1d4ed8"; c.lineWidth = 1.5; const sx = mw / (NW - 1), sy = mh / (NH - 1);
    c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.setLineDash([10, 6]); c.beginPath();
    (fault.pts || fault).forEach(([i, j], q) => (q ? c.lineTo(mx + i * sx, my + j * sy) : c.moveTo(mx + i * sx, my + j * sy))); c.stroke(); c.setLineDash([]);
    ST.forEach((p, q) => { c.fillStyle = "#0f172a"; c.fillRect(mx + p.i * sx - 6, my + p.j * sy - 6, 12, 12); c.fillStyle = "#fff"; c.fillRect(mx + p.i * sx - 3, my + p.j * sy - 3, 6, 6);
      tx(c, STN[q], mx + p.i * sx + 10, my + p.j * sy, { s: 16, w: 800, halo: "#fff" }); });
    c.strokeStyle = "#7c3aed"; c.lineWidth = 3; c.beginPath(); c.arc(mx + st.pi * sx, my + st.pj * sy, 9, 0, TAU); c.stroke();
    c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.strokeRect(mx, my, mw, mh);
    if (P.mT) tx(c, `${v === "C" ? "Олон аюулын зураг" : MVW.find((o) => o[0] === v)[1]} — ${METH[P.meth]}, ${CMET[P.cls]} ${kc} анги`, mx, 32, { s: 26, w: 800, c: "#0f172a", max: mw });
    if (P.mS) { const km = 2, L0 = km * 1000 / CELL * sx, y = my + mh - 22; c.fillStyle = "#fff"; c.fillRect(mx + 10, y - 18, L0 + 60, 34); c.fillStyle = "#0f172a"; c.fillRect(mx + 18, y, L0 / 2, 7);
      c.strokeRect(mx + 18, y, L0, 7); tx(c, `0   1   ${km} км`, mx + 18, y - 9, { s: 14, w: 700 }); }
    if (P.mN) { const x = mx + mw - 34, y = my + 16; c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 12, y + 34); c.lineTo(x, y + 26); c.lineTo(x - 12, y + 34); c.closePath(); c.fill();
      tx(c, "Х", x, y + 46, { s: 16, w: 800, a: "center", halo: "#fff" }); }
    if (P.mC) tx(c, "Эх сурвалж: DEM (seed), хагарлын зураг, газрын бүрхэвч — сургалтын өгөгдөл · 2026 · масштаб 1:50 000", mx, my + mh + 20, { s: 14, c: "#475569", max: mw });
    let y = 26; const x0 = 676, ln = (t, o = {}) => { tx(c, t, x0, y, { s: o.s || 18, w: o.w || 600, c: o.c || "#0f172a", max: 336 }); y += o.dy || 27; };
    if (P.mL) { ln("Тайлбар", { w: 800, s: 21 });
      if (v === "C") CLN[kc].forEach((t, q) => { c.fillStyle = RG[q]; c.fillRect(x0, y - 9, 26, 18); ln(`      ${t} (${nf(BR[q], 2)}–${nf(BR[q + 1], 2)})`); });
      else if (v === "O") OVC.forEach((col, q) => { c.fillStyle = col; c.fillRect(x0, y - 9, 26, 18); ln(`      ${q} аюул ≥ 0.5`); });
      else { legendBar(c, (t) => sigC(t), 0, 1, x0, y - 8, 320, 16, "", { s: 14 }); y += 34; ln("0 — аюулгүй, 1 — хамгийн их", { s: 15, c: "#475569" }); }
      ln("■ суурин   ▬ ▬ хагарал", { s: 15, c: "#475569" }); y += 6; }
    ln("Ангийн талбай ба хүн ам", { w: 800, s: 19 }); CLN[kc].forEach((t, q) => ln(`${t}: ${nf(stat.ar[q] * 100, 1)} % · ${nfi(stat.pop[q])} хүн`, { s: 16, c: RG[q] === "#fee08b" ? "#a16207" : RG[q] }));
    ln(`Давхцлын цэг (≥ 2 аюул): ${pctS(stat.hot, 1)}`, { s: 16, w: 700 });
    const k = pk(); ln(`Цэг: үер ${nf(LY.F[k], 2)} · PGA ${nf(PGA[k], 2)} g`, { s: 16, c: "#7c3aed" }); ln(`гулсалт ${nf(LY.S[k], 2)} · түймэр ${nf(LY.W[k], 2)}`, { s: 16, c: "#7c3aed" });
    if (stat.eqw) ln("Бүх жин 0 — тэнцүү жин хэрэглэв", { s: 15, c: "#b91c1c" });
    bd.dirty();
  }
  function score() {
    const lg = st.log, c1 = HZK.every((h) => st.vw.includes(h)), cmp = lg.filter((r) => r[0] === "C"), c2 = new Set(cmp.map((r) => r[1])).size >= 2, c3 = new Set(cmp.map((r) => r[2])).size >= 2;
    const ne = ["mT", "mL", "mS", "mN", "mC"].filter((k) => P[k]).length, c4 = ne === 5, c5 = st.sel.some((r) => r[1]), c6 = st.probes >= 3;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0) + (c6 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 4 аюулын давхарга бүрийг үзсэн (20)<br>${ok(c2)} Нийлмэл зургийг ≥ 2 аргаар нэгтгэж бүртгэсэн (20)<br>` +
      `${ok(c3)} ≥ 2 ангиллын аргыг харьцуулсан (15)<br>${ok(c4)} Газрын зургийн 5 бүрдэл (гарчиг, тайлбар, масштаб, хойд зүг, эх сурвалж) — ${ne}/5 (15)<br>` +
      `${ok(c5)} Хамгийн аюултай суурийг зөв тодорхойлсон (20) — ${STN[stat.top]}<br>${ok(c6)} ≥ 3 цэгт бүх аюулыг уншсан (10) — ${st.probes}<br>` +
      `Одоогийн зураг: их ба маш их анги ${pctS(stat.hi, 1)} талбай, ${nfi(stat.popHi)} хүн; давхцлын цэг ${pctS(stat.hot, 1)}. ` +
      "Лавлах: жинлэсэн нийлбэр нэг аюулын оргилыг «зөөлрүүлдэг», максимум нь хамгийн муу тохиолдлыг харуулна; квантиль ангилал талбайг тэнцүү хуваадаг тул аюулыг хэтрүүлж болно.");
    X.step(5);
  }
  return {
    title: "Байгалийн аюулын зураглал: олон аюулын давхарга, нэгтгэл, ангилал, зохиомж",
    goal: "Нэг нутагт <b>үер, газар хөдлөлт, гулсалт, түймэр</b>-ийн аюулын давхаргыг гадаргын шинжилгээнээс (HAND, хагарлаас зай, налуу, чийгшил, экспозиц) байгуулж <b>0–1 болгон нормчлох</b>; " +
      "жинлэсэн нийлбэр, максимум, давхцлын тоогоор <b>нэгтгэж</b>, ангиллын аргуудыг харьцуулах, давхцлын цэг, өртөх суурин, хүн амыг тооцож газрын зургийг <b>бүрэн зохиох</b>.",
    kit: ["DEM 97 × 61 нүд (100 м), 9.6 × 6 км", "Голын сүлжээ (D8, хуримтлал)", "Идэвхтэй хагарал, Кэмпбеллийн PGA", "6 суурин, хүн ам", "Газрын зургийн зохиомжийн самбар"],
    theory: "<b>Үер:</b> HAND (хамгийн ойрын голоос дээших өндөр); үерийн гүн h<sub>T</sub> (10/100/500 жил: 1.5/3/4.5 м) — F = (h<sub>T</sub> − HAND)/h<sub>T</sub>.<br>" +
      "<b>Газар хөдлөлт:</b> PGA = 0.0185·e<sup>1.28M</sup>·(R + 0.147·e<sup>0.732M</sup>)<sup>−1.75</sup> (Кэмпбелл, 1981; R — гүнтэй зай, км); сул хурдас ×1.4, хад ×0.85; Q = PGA/0.6 g.<br>" +
      "<b>Гулсалт:</b> налуу (8–35°) × чийгшил (ln(a/tanβ)) × газар хөдлөлтийн өдөөлт. <b>Түймэр:</b> шатах материал (ой 1, хээр 0.45, нуга 0.25) × хуурайшил (өмнөд хажуу) × налуу (e<sup>0.069β</sup>).<br>" +
      "<b>Нэгтгэл:</b> Σw<sub>i</sub>H<sub>i</sub>/Σw<sub>i</sub>, max(H<sub>i</sub>), эсвэл H ≥ 0.5 давхаргын тоо. <b>Ангилал:</b> тэнцүү завсар, квантиль, Женкс (байгалийн зааг). " +
      "<b>Зохиомж:</b> гарчиг, тайлбар, масштаб, хойд зүг, эх сурвалж. Коэффициент, босго — <b>сургалтын утга</b>.",
    safety: "Аюулын зураг нь шийдвэрийн суурь — өгөгдлийн огноо, нарийвчлал, аргачлалаа тодорхой бичнэ. Хээрийн баталгаажуулалтад үерийн татам, нуранги, хагарлын бүсэд ганцаараа бүү яв; " +
      "газар хөдлөлтийн дараа нурангийн аюултай налуу, барилгаас зайдуу.",
    steps: ["Рельефийг сонгож 4 аюулын давхарга (үер, газар хөдлөлт, гулсалт, түймэр)-ыг ээлжлэн үзнэ.", "Жин ба нэгтгэлийн аргыг сонгож «Нийлмэл аюулын анги»-г «Бүртгэх».",
      "Ангиллын арга (тэнцүү, квантиль, Женкс) ба ангийн тоог сольж талбайн хуваарилалтыг харьцуулна.", "Газрын зургийн 5 бүрдлийг асааж зургаа бүрэн зохионо.",
      "Хамгийн аюултай суурийг сонгож «Шалгах»; гадарга дээр ≥ 3 цэгт дарж уншина.", "«Дүгнэлт»."],
    params: [
      { k: "kind", n: "Рельеф", opts: MKIND, v: "valley" },
      { k: "view", n: "Зураглал", opts: MVW, v: "C" },
      { k: "rp", n: "Үерийн давтагдал", opts: [[10, "10 жил"], [100, "100 жил"], [500, "500 жил"]], v: 100 },
      { k: "mag", n: "Газар хөдлөлтийн магнитуд M", min: 5.5, max: 8, step: 0.1, v: 7 },
      { k: "wF", n: "Жин: үер", min: 0, max: 5, step: 1, v: 3 }, { k: "wQ", n: "Жин: газар хөдлөлт", min: 0, max: 5, step: 1, v: 3 },
      { k: "wS", n: "Жин: гулсалт", min: 0, max: 5, step: 1, v: 2 }, { k: "wW", n: "Жин: түймэр", min: 0, max: 5, step: 1, v: 2 },
      { k: "meth", n: "Нэгтгэх арга", opts: Object.entries(METH), v: "wsum" },
      { k: "cls", n: "Ангиллын арга", opts: Object.entries(CMET), v: "jenks" },
      { k: "k", n: "Ангийн тоо", opts: [[3, "3"], [4, "4"], [5, "5"]], v: 5 },
      { k: "sel", n: "Хамгийн аюултай суурин", opts: STN.map((s, q) => [q, s]), v: 0 },
      { k: "mT", n: "Зохиомж: гарчиг", bool: true, v: true }, { k: "mL", n: "Зохиомж: тайлбар (легенд)", bool: true, v: true },
      { k: "mS", n: "Зохиомж: масштаб", bool: true, v: false }, { k: "mN", n: "Зохиомж: хойд зүг", bool: true, v: false }, { k: "mC", n: "Зохиомж: эх сурвалж, огноо", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "sel", n: "Сонгосон суурийг шалгах", icon: "target" }, { k: "new", n: "Шинэ газар", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Аюулын анги", y: "Талбай, %", type: "line", series: [] },
    cols: ["Зураглал", "Нэгтгэл", "Ангилал", "Анги", "Их+маш их, %", "Хүн ам (их)", "Давхцал, %", "Цэг"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.vw = []; st.log = []; st.probes = 0; st.sel = []; st.pi = 48; st.pj = 30; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind" || k === "rp" || k === "mag") { build(); X.step(0); } else if (k === "view") { paint(); X.step(0); }
      else if (k === "sel") dirty = true; else if (k[0] === "m" && k.length === 2) { dirty = true; X.step(3); } else { combine(); X.step(k === "cls" || k === "k" ? 2 : 1); }
    },
    onAction(k) {
      if (k === "rec") { const q = pk(), vn = MVW.find((o) => o[0] === P.view)[1];
        X.row([vn, METH[P.meth], CMET[P.cls], +P.k, nf(stat.hi * 100, 1), nfi(stat.popHi), nf(stat.hot * 100, 1), `${HZN.F} ${nf(LY.F[q], 2)}, PGA ${nf(PGA[q], 2)} g`]);
        st.log.push([P.view, P.meth, P.cls, +P.k]); if (st.log.length > 40) st.log.shift(); X.note(`Бүртгэв: их+маш их анги ${pctS(stat.hi, 1)}`); X.step(1); }
      else if (k === "sel") { const okk = +P.sel === stat.top; st.sel.push([+P.sel, okk ? 1 : 0]); if (st.sel.length > 20) st.sel.shift();
        X.note(okk ? `Зөв: ${STN[stat.top]} — дундаж нийлмэл аюул ${nf(stat.tm[stat.top].m, 2)}` : `Үгүй: ${STN[+P.sel]} ${nf(stat.tm[+P.sel].m, 2)} < ${STN[stat.top]} ${nf(stat.tm[stat.top].m, 2)}`, !okk); X.step(4); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); mk.head.scale.setScalar(TSZ * 0.016 * (1 + 0.15 * Math.sin(performance.now() / 300))); if (dirty && gB(dt)) { dirty = false; drawBoard(); } },
    read: () => { const q = pk(), kc = +P.k;
      return [["Цэг (нүд)", `${st.pi}, ${st.pj}`], ["Үерийн аюул · HAND", `${nf(LY.F?.[q], 2)} · ${nf(HN?.a[q], 1)} м`], ["Газар хөдлөлт PGA", nf(PGA?.[q], 2), "g"],
        ["Гулсалт · түймэр", `${nf(LY.S?.[q], 2)} · ${nf(LY.W?.[q], 2)}`], ["Нийлмэл анги", CLN[kc][CLG ? CLG.a[q] : 0] || "—"], ["Их + маш их ангийн талбай", pctS(stat.hi, 1)],
        ["Их ангид амьдрах хүн", nfi(stat.popHi)], ["Давхцлын цэг (≥ 2 аюул)", pctS(stat.hot, 1)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, vw: st.vw, log: st.log, probes: st.probes, pi: st.pi, pj: st.pj, sel: st.sel }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.vw = (Array.isArray(s.vw) ? s.vw : []).filter((v) => MVK.includes(v)).slice(0, 6); st.probes = Math.round(num(s.probes, 0, 1e5, 0));
      st.pi = Math.round(num(s.pi, 0, NW - 1, 48)); st.pj = Math.round(num(s.pj, 0, NH - 1, 30));
      st.log = arrN(s.log, 40, (r) => (r.length >= 4 ? [oneOf(r[0], MVK, "C"), oneOf(r[1], Object.keys(METH), "wsum"), oneOf(r[2], Object.keys(CMET), "jenks"), oneOf(r[3], [3, 4, 5], 5)] : null));
      st.sel = arrN(s.sel, 20, (r) => (r.length >= 2 ? [Math.round(num(r[0], 0, NS - 1, 0)), r[1] ? 1 : 0] : null));
      if (sd !== st.seed) { st.seed = sd; build(); } else { paint(); probe(); }
    },
  };
};

/* ======================= vuln — нийгмийн эмзэг байдлын индекс ======================= */
const VIND = [["age", "Ахмад (65+) ба бага (< 5) насны хүн", "%", 1], ["pov", "Ядуурлын түвшин", "%", 1], ["inc", "Өрхийн дундаж орлого", "мян.₮/сар", -1],
  ["hou", "Гэр, чанар муу орон сууц", "%", 1], ["hos", "Эмнэлэг хүртэл явган", "мин", 1], ["sch", "Сургууль хүртэл явган", "мин", 1]];
const VSH = ["Нас", "Ядуурал", "Орлого", "Барилга", "Эмнэлэг", "Сургууль"], VIK = VIND.map((o) => o[0]);
const VCC = ["#fef0d9", "#fdcc8a", "#fc8d59", "#e34a33", "#b30000"], VCN = ["Маш бага", "Бага", "Дунд", "Их", "Маш их"], VCR = VCC.map(h2r);
const VVW = [["svi", "Эмзэг байдлын индекс (SVI)"], ["flood", "SVI × үерийн бүс"]].concat(VIND.map((o, q) => [o[0], `${VSH[q]}: ${o[1]}`])), VVK = VVW.map((o) => o[0]);
const NORM = { mm: "Мин-макс (0–1)", z: "Z оноо" }, AGG = { add: "Жинлэсэн дундаж", geo: "Геометр дундаж" };
const rankOf = (a) => { const o = a.map((v, q) => [v, q]).sort((x, y) => y[0] - x[0] || x[1] - y[1]), r = new Array(a.length); o.forEach(([, q], k) => (r[q] = k + 1)); return r; };

M.vuln = (X, K, B, G) => {
  const P = X.p, NW = 97, NH = 61, CELL = 50, ND = 20, NG = G.low ? 70 : 120, NB = G.low ? 30 : 50;
  const st = { seed: seed0(), log: [], vw: [], oat: 0, mc: 0, sel: 0, insp: [] };
  let g = null, HN = null, DI = null, DIG = null, DS = [], SV = [], RK = [], CL = [], VN = [], OAT = null, MC = null, EXP = { all: 0, vul: 0 }, HOS = [], SCH = [], dirty = true, cols = [];
  const gB = KIT.gate(5), o3 = [0, 0, 0], n = NW * NH;
  const T = G.terrain(land(1, "valley", NW, NH, CELL, { relief: 160 }), { size: TSZ, hx: 1.6, at: TAT, color: "elev",
    pick: (i, j) => { st.sel = DI[j * NW + i]; if (!st.insp.includes(st.sel)) st.insp.push(st.sel); if (st.insp.length > 20) st.insp.shift(); upd3(); dirty = true; X.step(3); },
    tag: "Хотын нутаг — дарж хороог сонгоно" });
  const BOR = T.segs([], "#1e293b", { op: 0.7 }), RIV = T.segs([], "#1d4ed8", { op: 0.95 });
  const BAR = K.inst(K.boxGeo(), ND, { parent: T.g, r: 0.6 }); X.tag(BAR.mesh, "Хорооны багана — өндөр нь эмзэг байдлын индекс (SVI), өнгө нь анги");
  const GE = K.inst(gerGeo(K), NG, { parent: T.g, r: 0.85 }), BL = K.inst(K.boxGeo(), NB, { parent: T.g, r: 0.75 });
  X.tag(GE.mesh, "Гэр хороолол (томруулсан) — дулаалга, ариун цэврийн байгууламж сул"); X.tag(BL.mesh, "Орон сууцны барилга");
  const hos = [0, 1].map(() => { const m = K.sculpt("ghzb-hos", (s) => s.box(0.2, 0.12, 0.14, 0, 0, 0, "#f8fafc").box(0.1, 0.03, 0.03, 0, 0.13, 0, "#dc2626").box(0.03, 0.03, 0.1, 0, 0.13, 0, "#dc2626"));
    T.g.add(m); X.tag(m, "Эмнэлэг — хүртэх хугацааг зардлын зай (налуу, гол гатлах)-аар тооцно"); return m; });
  const sch = [0, 1, 2, 3, 4].map(() => { const m = K.sculpt("ghzb-sch", (s) => s.box(0.16, 0.09, 0.1, 0, 0, 0, "#fde68a")
    .cyl(0.006, 0.006, 0.22, 0.06, 0.09, 0, "#64748b").box(0.06, 0.035, 0.004, 0.09, 0.27, 0, "#2563eb"));
    T.g.add(m); X.tag(m, "Сургууль"); return m; });
  const sl = K.label("", [0, 0, 0], { cls: "hot" });
  const bd = BRD(G, "Нийгмийн эмзэг байдлын индекс");
  function build() {
    g = land(st.seed, "valley", NW, NH, CELL, { relief: 160 }); T.set(g, { rebase: true }); const SL = slope(g), hd = hand(g, 100); HN = hd.H; RIV.set(streamSegs(hd.S, hd.dir, NW));
    const R = rx(hash(st.seed, 81)), cx = 48 + (R() - 0.5) * 12, cy = 30 + (R() - 0.5) * 8, sd = [];
    for (let q = 0; q < 3000 && sd.length < ND; q++) { const i = 5 + R() * (NW - 11), j = 4 + R() * (NH - 9); if (sd.every((p) => Math.hypot(p[0] - i, p[1] - j) > 9.5)) sd.push([i, j]); }
    while (sd.length < ND) sd.push([6 + (sd.length % 5) * 20, 6 + Math.floor(sd.length / 5) * 14]);
    DI = new Uint8Array(n); DIG = grid(NW, NH, 0, CELL); const cnt = new Array(ND).fill(0), sx = new Array(ND).fill(0), sy = new Array(ND).fill(0);
    for (let k = 0; k < n; k++) { const i = k % NW, j = (k / NW) | 0; let b = 0, bd2 = Infinity; sd.forEach(([a, c], q) => { const d2 = (a - i) ** 2 + (c - j) ** 2; if (d2 < bd2) { bd2 = d2; b = q; } });
      DI[k] = b; DIG.a[k] = b; cnt[b]++; sx[b] += i; sy[b] += j; }
    const L0 = []; for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const k = j * NW + i;
      if (i < NW - 1 && DI[k] !== DI[k + 1]) L0.push([[i + 0.5, j - 0.5], [i + 0.5, j + 0.5]]); if (j < NH - 1 && DI[k] !== DI[k + NW]) L0.push([[i - 0.5, j + 0.5], [i + 0.5, j + 0.5]]); }
    BOR.set(L0);
    let best = 0, bd0 = Infinity; for (let k = 0; k < n; k++) { const d = Math.hypot((k % NW) - cx, ((k / NW) | 0) - cy) + (hd.S[k] ? 50 : 0); if (d < bd0) { bd0 = d; best = k; } }
    HOS = [[best % NW, (best / NW) | 0]]; for (let q = 0; q < 400 && HOS.length < 2; q++) { const i = 6 + Math.floor(R() * (NW - 12)), j = 5 + Math.floor(R() * (NH - 10));
      if (!hd.S[j * NW + i] && Math.hypot(i - HOS[0][0], j - HOS[0][1]) > 26) HOS.push([i, j]); } while (HOS.length < 2) HOS.push([10, 10]);
    SCH = []; for (let q = 0; q < 900 && SCH.length < 5; q++) { const i = 5 + Math.floor(R() * (NW - 10)), j = 4 + Math.floor(R() * (NH - 8));
      if (!hd.S[j * NW + i] && SCH.every((p) => Math.hypot(p[0] - i, p[1] - j) > 15)) SCH.push([i, j]); } while (SCH.length < 5) SCH.push([10 + SCH.length * 18, 50]);
    const cost = grid(NW, NH, 1, CELL); for (let k = 0; k < n; k++) cost.a[k] = 1 + SL.a[k] / 10 + (hd.S[k] ? 4 : 0);
    const dH = costDist(cost, HOS), dS = costDist(cost, SCH), sH = new Array(ND).fill(0), sS = new Array(ND).fill(0), fl = new Array(ND).fill(0);
    for (let k = 0; k < n; k++) { const d = DI[k]; sH[d] += fin0(dH.a[k]) / 75; sS[d] += fin0(dS.a[k]) / 75; if (HN.a[k] < 2.5) fl[d]++; }
    const rmax = Math.max(...sd.map(([a, c]) => Math.hypot(a - cx, c - cy))) || 1;
    DS = sd.map(([a, c], d) => { const r = Math.hypot(a - cx, c - cy) / rmax, N = () => R.g();
      const ind = [clamp(13 + 7 * r + 2.5 * N(), 6, 35), clamp(8 + 40 * r ** 1.3 + 6 * N(), 2, 75), clamp(2600 - 1500 * r + 260 * N(), 500, 4000), clamp(4 + 88 * r ** 1.2 + 8 * N(), 0, 98),
        sH[d] / (cnt[d] || 1), sS[d] / (cnt[d] || 1)];
      return { i: sx[d] / (cnt[d] || 1), j: sy[d] / (cnt[d] || 1), cells: cnt[d], pop: Math.round(cnt[d] * CELL * CELL / 1e6 * 14000 * (1 - 0.6 * r)), ind, fl: fl[d] / (cnt[d] || 1), r }; });
    HOS.forEach((p, q) => T.place(hos[q], p[0], p[1])); SCH.forEach((p, q) => T.place(sch[q], p[0], p[1]));
    const R2 = rx(hash(st.seed, 82)); let ng = 0, nb = 0;
    for (let q = 0; q < 3000 && (ng < NG || nb < NB); q++) { const i = 1 + R2() * (NW - 3), j = 1 + R2() * (NH - 3), k = Math.round(j) * NW + Math.round(i); if (hd.S[k] || SL.a[k] > 14) continue;
      const D = DS[DI[k]]; lp(T, i, j, 0, o3);
      if (R2() < D.ind[3] / 100) { if (ng < NG) GE.set(ng++, o3[0], o3[1], o3[2], 0.055, 0.05, 0.055, 0); }
      else if (nb < NB && R2() < 0.5 + 0.5 * (1 - D.r)) { const h = 0.06 + 0.2 * (1 - D.r) * R2(); BL.set(nb, o3[0], o3[1], o3[2], 0.07, h, 0.12, Math.round(R2()) * Math.PI / 2); BL.color(nb++, "#cbd5e1"); } }
    analyze();
  }
  const fin0 = (v) => (Number.isFinite(v) ? v : 0);
  function idx(w) {
    const s = DS.map(() => 0), sw = w.reduce((a, b) => a + b, 0) || 1, geo = P.agg === "geo";
    VIND.forEach((o, q) => { if (!w[q]) return; const col = DS.map((d) => d.ind[q]), sg = q === 2 ? (P.incDir === "neg" ? -1 : 1) : o[3];
      const mn = Math.min(...col), mx = Math.max(...col), mu = BIZ.mean(col), sdv = BIZ.sd(col) || 1;
      col.forEach((x, d) => { let u; if (P.norm === "z") { const z = sg * (x - mu) / sdv; u = geo ? Phi(z) : z; } else { const m = (x - mn) / ((mx - mn) || 1); u = sg < 0 ? 1 - m : m; }
        s[d] += geo ? w[q] * Math.log(u + 0.05) : w[q] * u; }); });
    return s.map((v) => (geo ? Math.exp(v / sw) : v / sw));
  }
  const W = () => [1, 2, 3, 4, 5, 6].map((q) => +P["w" + q]);
  function analyze() {
    let w = W(); if (!w.some((x) => x > 0)) w = [1, 1, 1, 1, 1, 1]; SV = idx(w); RK = rankOf(SV);
    const br = classify(SV, 5, P.cls); for (let q = 1; q < br.length; q++) if (!(br[q] > br[q - 1])) br[q] = br[q - 1] + 1e-9; CL = SV.map((v) => Math.max(0, classOf(v, br)));
    const mn = Math.min(...SV), mx = Math.max(...SV); VN = SV.map((v) => (v - mn) / ((mx - mn) || 1));
    EXP = { all: 0, vul: 0 }; const pc = [0, 0, 0, 0, 0]; DS.forEach((d, q) => { const e = d.pop * d.fl; EXP.all += e; if (CL[q] >= 3) EXP.vul += e; pc[CL[q]] += d.pop; });
    X.bars(VCN.map((t, q) => [t, +(pc[q] / 1000).toFixed(2), VCC[q]]));
    OAT = st.oat ? VIND.map((o, q) => { const w2 = w.slice(); w2[q] = 0; if (!w2.some((x) => x > 0)) return 0; const r2 = rankOf(idx(w2)); return RK.reduce((a, r, d) => a + Math.abs(r - r2[d]), 0) / ND; }) : null;
    if (st.mc) { const R = rx(hash(st.seed, 9)), mnR = RK.slice(), mxR = RK.slice(); let rho = 0, top = 0; const t1 = RK.indexOf(1);
      for (let it = 0; it < 300; it++) { const r2 = rankOf(idx(w.map((x) => x * (0.5 + R())))); let d2 = 0;
        r2.forEach((r, d) => { d2 += (r - RK[d]) ** 2; if (r < mnR[d]) mnR[d] = r; if (r > mxR[d]) mxR[d] = r; }); rho += 1 - 6 * d2 / (ND * (ND * ND - 1)); if (r2[t1] === 1) top++; }
      MC = { rho: rho / 300, top: top / 300, mn: mnR, mx: mxR, rng: mnR.reduce((a, v, d) => a + mxR[d] - v, 0) / ND }; } else MC = null;
    paint(); upd3();
  }
  function paint() { const v = P.view; if (!st.vw.includes(v)) st.vw.push(v); const q = VIK.indexOf(v);
    if (q >= 0) { const col = DS.map((d) => d.ind[q]), mn = Math.min(...col), mx = Math.max(...col); cols = col.map((x) => cmap("prec", 0.05 + 0.85 * (x - mn) / ((mx - mn) || 1))); }
    else cols = CL.map((c) => VCR[c]);
    const fz = v === "flood", blu = [37, 99, 235], gry = [226, 232, 240];
    T.recolor({ g: DIG, fn: (d, i, j) => { const c = cols[d] || gry; if (!fz) return c; const t = HN.a[j * NW + i] < 2.5 ? 0.45 : 0.6, m = HN.a[j * NW + i] < 2.5 ? blu : gry;
      return [c[0] + (m[0] - c[0]) * t, c[1] + (m[1] - c[1]) * t, c[2] + (m[2] - c[2]) * t]; } });
    dirty = true; }
  function upd3() {
    DS.forEach((d, q) => { lp(T, d.i, d.j, 0, o3); const h = 0.12 + 1.0 * VN[q]; BAR.set(q, o3[0], o3[1], o3[2], q === st.sel ? 0.2 : 0.14, h, q === st.sel ? 0.2 : 0.14, 0); BAR.color(q, VCC[CL[q]]); });
    const d = DS[st.sel]; if (d) { lp(T, d.i, d.j, 0.18 + 1.0 * VN[st.sel], o3); const v = T.g.localToWorld(new T3.Vector3(o3[0], o3[1], o3[2])); sl.at([v.x, v.y, v.z]);
      sl.set(`${st.sel + 1}-р хороо · SVI ${nf(SV[st.sel], 2)} · ${RK[st.sel]}/${ND}`); }
    dirty = true;
  }
  function drawBoard() {
    const c = bd.ctx, Wd = 1024, H = 640, mx = 14, my = 50, mw = 600, mh = Math.round(mw * (NH - 1) / (NW - 1)); bgc(c, Wd, H, "#ffffff");
    tx(c, `SVI — ${NORM[P.norm]}, ${AGG[P.agg]}, орлого ${P.incDir === "neg" ? "сөрөг" : "эерэг (!)"}`, 14, 24, { s: 23, w: 800, c: "#1e3a8a", max: 990 });
    drawGrid(c, DIG, (d) => cols[d] || [200, 200, 200], mx, my, mw, mh, { slot: "ghzbV", smooth: false }); const sx = mw / (NW - 1), sy = mh / (NH - 1);
    if (P.view === "flood") { c.fillStyle = "rgba(37,99,235,.4)"; for (let k = 0; k < n; k++) if (HN.a[k] < 2.5) c.fillRect(mx + (k % NW) * sx - sx / 2, my + ((k / NW) | 0) * sy - sy / 2, sx + 0.5, sy + 0.5); }
    c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.strokeRect(mx, my, mw, mh);
    DS.forEach((d, q) => tx(c, String(q + 1), mx + d.i * sx, my + d.j * sy, { s: q === st.sel ? 20 : 15, w: 800, a: "center", c: q === st.sel ? "#7c3aed" : "#0f172a", halo: "#fff" }));
    HOS.forEach(([i, j]) => tx(c, "✚", mx + i * sx, my + j * sy, { s: 24, a: "center", c: "#dc2626", halo: "#fff" }));
    SCH.forEach(([i, j]) => tx(c, "▲", mx + i * sx, my + j * sy, { s: 16, a: "center", c: "#1d4ed8", halo: "#fff" }));
    VCN.forEach((t, q) => { c.fillStyle = VCC[q]; c.fillRect(mx + q * 120, my + mh + 10, 22, 16); tx(c, t, mx + q * 120 + 28, my + mh + 18, { s: 14, max: 90 }); });
    const top = RK.map((r, q) => [r, q]).sort((a, b) => a[0] - b[0]).slice(0, 5);
    KIT.table(c, 630, 40, 380, 34, ["#", "Хороо", "SVI", "Хүн ам", "Үерт"], top.map(([r, q]) => [String(r), `${q + 1}-р`, nf(SV[q], 2), nfi(DS[q].pop), pctS(DS[q].fl)]),
      { s: 16, cw: [0.5, 1, 1, 1.2, 0.9], hl: (r) => (top[r] && top[r][1] === st.sel ? "#ede9fe" : null) });
    let y = 262; const ln = (t, o = {}) => { tx(c, t, o.x ?? 632, y, { s: o.s || 17, w: o.w || 600, c: o.c || "#0f172a", max: o.max || 378 }); y += o.dy || 25; };
    ln(`Үерийн бүсэд: ${nfi(EXP.all)} хүн, эмзэг (их+) ${nfi(EXP.vul)}`, { w: 800, c: "#1d4ed8" });
    if (OAT) { ln("Хасахад зэрэглэлийн өөрчлөлт |Δr|:", { w: 700 }); const om = Math.max(...OAT, 0.1);
      OAT.forEach((v, q) => { c.fillStyle = "#f97316"; c.fillRect(740, y - 8, 260 * v / om, 15); ln(`${VSH[q]} ${nf(v, 1)}`, { s: 15, dy: 21 }); }); }
    else ln("Нэг үзүүлэлт хасах (OAT) — хийгээгүй", { s: 15, c: "#64748b" });
    if (MC) { ln(`Монте-Карло: ρ = ${nf(MC.rho, 3)}, 1-р байр тогтвортой ${pctS(MC.top)}`, { s: 16, w: 700 }); ln(`зэрэглэлийн дундаж хүрээ ±${nf(MC.rng / 2, 1)} байр`, { s: 15 }); }
    else ln("Монте-Карло — хийгээгүй", { s: 15, c: "#64748b" });
    const d = DS[st.sel]; y = my + mh + 50;
    if (d) { tx(c, `${st.sel + 1}-р хороо: ${nfi(d.pop)} хүн, SVI ${nf(SV[st.sel], 2)} (${VCN[CL[st.sel]]})`, 14, y, { s: 19, w: 800, c: "#7c3aed", max: 600 }); y += 28;
      VIND.forEach((o, q) => { const col = DS.map((e) => e.ind[q]), mn = Math.min(...col), m2 = Math.max(...col), t = (d.ind[q] - mn) / ((m2 - mn) || 1), x = 14 + (q % 3) * 202, yy = y + Math.floor(q / 3) * 44;
        tx(c, `${VSH[q]}: ${nf(d.ind[q], q === 2 ? 0 : 1)} ${o[2]}`, x, yy, { s: 15, max: 196 });
        c.fillStyle = "#e2e8f0"; c.fillRect(x, yy + 12, 190, 10); c.fillStyle = "#7c3aed"; c.fillRect(x, yy + 12, 190 * t, 10); }); }
    bd.dirty();
  }
  function score() {
    const lg = st.log, c1 = P.incDir === "neg" && lg.some((r) => r[2] === "neg"), c2 = new Set(lg.map((r) => r[0])).size >= 2, c3 = new Set(lg.map((r) => r[3])).size >= 2;
    const c4 = (st.oat ? 10 : 0) + (st.mc ? 10 : 0), c5 = st.vw.includes("flood"), c6 = new Set(st.insp).size >= 3, sc = (c1 ? 15 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + c4 + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    const big = OAT ? OAT.indexOf(Math.max(...OAT)) : -1;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Орлогыг сөрөг чиглэлтэй (их орлого → бага эмзэг) тооцож бүртгэсэн (15)<br>${ok(c2)} ≥ 2 нормчлолын аргыг харьцуулсан (15)<br>` +
      `${ok(c3)} ≥ 2 жингийн хувилбараар тооцсон (20)<br>${ok(c4 === 20)} Мэдрэмжийн шинжилгээ: OAT ${st.oat ? "✓" : "✗"}, Монте-Карло ${st.mc ? "✓" : "✗"} (${c4}/20)` +
      (MC ? ` — ρ = ${nf(MC.rho, 3)}` : "") + (big >= 0 ? `, хамгийн нөлөөтэй: ${VSH[big]}` : "") + `<br>${ok(c5)} Үерийн бүстэй давхцуулж өртөх эмзэг хүн амыг тооцсон (15) — ${nfi(EXP.vul)} хүн<br>` +
      `${ok(c6)} ≥ 3 хороог нарийвчлан шинжилсэн (15)<br>Лавлах: ρ > 0.9 бол индекс жингийн сонголтод тогтвортой; эмзэг байдал = өртөмтгий байдал + даван туулах чадварын дутагдал — ` +
      "аюулгүй үед ч бодлогын тэргүүлэх чиглэлийг (эмнэлэг, дулаалга, орлогын дэмжлэг) тодорхойлно.");
    X.step(5);
  }
  return {
    title: "Хүн амын өртөмтгий байдлын зураглал: нийгмийн эмзэг байдлын индекс, мэдрэмжийн шинжилгээ",
    goal: "Хотын 20 хорооны <b>нас, ядуурал, орлого, барилгын чанар, эмнэлэг ба сургуулийн хүртээмж</b>-ийг нормчилж, <b>чиглэл ба жин</b>-гээр нэгтгэн <b>нийгмийн эмзэг байдлын индекс (SVI)</b> " +
      "тооцож ангилах; нэг үзүүлэлт хасах ба <b>Монте-Карло</b>-ийн мэдрэмжийн шинжилгээгээр индексийн тогтвортой байдлыг шалгаж, <b>үерийн бүсэд өртөх эмзэг хүн ам</b>-ыг тодорхойлох.",
    kit: ["Хотын DEM 97 × 61 нүд (50 м), 4.8 × 3 км", "20 хороо (Вороной), хүн ам", "Эмнэлэг 2, сургууль 5 — зардлын зай (Дийкстра)", "6 үзүүлэлтийн хүснэгт", "Үерийн бүс (HAND < 2.5 м)"],
    theory: "<b>Нормчлол:</b> мин-макс x' = (x − min)/(max − min) эсвэл z = (x − x̄)/s. <b>Чиглэл:</b> эмзэг байдлыг ихэсгэх үзүүлэлт (+), бууруулах (орлого) — (−): x' → 1 − x', z → −z.<br>" +
      "<b>Нэгтгэл:</b> SVI = Σw<sub>i</sub>x'<sub>i</sub>/Σw<sub>i</sub> (нөхөх боломжтой) эсвэл геометр дундаж exp(Σw<sub>i</sub>ln x'<sub>i</sub>/Σw<sub>i</sub>) (нэг муу үзүүлэлтийг нөхөхгүй).<br>" +
      "<b>Хүртээмж:</b> явган 4.5 км/ц (75 м/мин), зардал = 1 + налуу/10 (+4 гол гатлах). <b>Мэдрэмж:</b> OAT — үзүүлэлтийг хасахад зэрэглэлийн дундаж |Δr|; Монте-Карло — жинг ×U(0.5, 1.5) " +
      "300 удаа, Спирманы ρ = 1 − 6Σd²/(n(n² − 1)). Хорооны үзүүлэлтүүд — <b>сургалтын утга</b> (бодит статистик биш).",
    safety: "Хүн амын хувийн мэдээллийг зөвхөн нэгтгэсэн (хороо, баг) түвшинд ашиглаж, өрх, хүнийг ялгах боломжгүй болгоно. «Эмзэг» гэж ангилсан хорооны хүмүүсийг гутаахгүй — " +
      "индекс нь дэмжлэгийн тэргүүлэх чиглэлийг тодорхойлох хэрэгсэл. Хээрийн судалгаанд зөвшөөрөл авна.",
    steps: ["«SVI» зураг, хамгийн эмзэг 5 хороог харна; үзүүлэлтийн зураглалуудыг сольж үзнэ.", "Орлогын чиглэлийг зөв (сөрөг) тавьж, хороо сонгоод «Хороог бүртгэх».",
      "Нормчлол, нэгтгэл, жинг сольж дахин бүртгэж зэрэглэлийн өөрчлөлтийг харьцуулна.", "Гадарга дээр ≥ 3 хороо сонгож үзүүлэлтийг нь шинжилнэ.",
      "«Нэг үзүүлэлт хасах» ба «Монте-Карло» — индексийн тогтвортой байдал; «SVI × үерийн бүс» зураг.", "«Дүгнэлт»."],
    params: [
      { k: "view", n: "Зураглал", opts: VVW, v: "svi" },
      { k: "norm", n: "Нормчлол", opts: Object.entries(NORM), v: "mm" },
      { k: "agg", n: "Нэгтгэл", opts: Object.entries(AGG), v: "add" },
      { k: "incDir", n: "Орлогын чиглэл", opts: [["neg", "Сөрөг (их орлого → бага эмзэг)"], ["pos", "Эерэг (их орлого → их эмзэг)"]], v: "pos" },
      ...VSH.map((s, q) => ({ k: "w" + (q + 1), n: `Жин: ${s}`, min: 0, max: 3, step: 0.5, v: 1 })),
      { k: "cls", n: "Ангилал (5 анги)", opts: [["quant", "Квантиль"], ["eq", "Тэнцүү завсар"], ["jenks", "Женкс"]], v: "quant" },
    ],
    actions: [{ k: "rec", n: "Хороог бүртгэх", icon: "rec", pri: true }, { k: "oat", n: "Нэг үзүүлэлт хасах (OAT)", icon: "minus" }, { k: "mc", n: "Монте-Карло (300 жин)", icon: "repeat" },
      { k: "new", n: "Шинэ хот", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Эмзэг байдлын анги", y: "Хүн ам, мянга", type: "line", series: [] },
    cols: ["Хороо", "Нормчлол / нэгтгэл", "Орлого", "Жин", "Нас, %", "Ядуурал, %", "Орлого, мян.₮", "Гэр, %", "Эмнэлэг, мин", "SVI", "Байр"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; st.vw = []; st.oat = 0; st.mc = 0; st.sel = 0; st.insp = []; X.clearRows(); X.result(null); build(); },
    onParam(k) { if (k === "view") { paint(); X.step(k === "view" && P.view === "flood" ? 4 : 0); } else { analyze(); X.step(k === "incDir" ? 1 : 2); } },
    onAction(k) {
      if (k === "rec") { const d = DS[st.sel], q = st.sel, ws = W().join("/");
        X.row([`${q + 1}-р`, `${P.norm === "z" ? "Z" : "мин-макс"} / ${P.agg === "geo" ? "геом." : "нэмэх"}`, P.incDir === "neg" ? "сөрөг" : "эерэг", ws, nf(d.ind[0], 1), nf(d.ind[1], 1), nf(d.ind[2], 0),
          nf(d.ind[3], 0), nf(d.ind[4], 1), nf(SV[q], 3), `${RK[q]}/${ND}`]);
        st.log.push([P.norm, P.agg, P.incDir, ws, q]); if (st.log.length > 40) st.log.shift(); if (!st.insp.includes(q)) st.insp.push(q); X.note(`Бүртгэв: ${q + 1}-р хороо, ${RK[q]}-р байр`); X.step(1); }
      else if (k === "oat") { st.oat = 1; analyze(); const b = OAT.indexOf(Math.max(...OAT)); X.note(`OAT: хамгийн нөлөөтэй — ${VSH[b]} (|Δr| = ${nf(OAT[b], 1)})`); X.step(4); }
      else if (k === "mc") { st.mc = 1; analyze(); X.note(`Монте-Карло: ρ = ${nf(MC.rho, 3)}, 1-р байр ${pctS(MC.top)} тохиолдолд хэвээр`); X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.sel = 0; st.insp = []; build(); X.note("Шинэ хот (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (dirty && gB(dt)) { dirty = false; drawBoard(); } },
    read: () => { const q = st.sel, big = OAT ? OAT.indexOf(Math.max(...OAT)) : -1;
      return [["Сонгосон хороо", `${q + 1}-р (${nfi(DS[q]?.pop)} хүн)`], ["SVI", nf(SV[q], 3)], ["Зэрэглэл", `${RK[q] ?? "—"}/${ND}`], ["Анги", VCN[CL[q]] || "—"],
        ["Үерийн бүсэд өртөх хүн", nfi(EXP.all)], ["Үүнээс эмзэг (их, маш их)", nfi(EXP.vul)], ["Спирманы ρ (Монте-Карло)", MC ? nf(MC.rho, 3) : "—"],
        ["Хамгийн нөлөөтэй үзүүлэлт", big >= 0 ? VSH[big] : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, vw: st.vw, oat: st.oat, mc: st.mc, sel: st.sel, insp: st.insp }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arrN(s.log, 40, (r) => (r.length >= 5 ? [oneOf(r[0], ["mm", "z"], "mm"), oneOf(r[1], ["add", "geo"], "add"), oneOf(r[2], ["neg", "pos"], "pos"),
        typeof r[3] === "string" ? r[3].slice(0, 40).replace(/[^0-9./]/g, "") : "", Math.round(num(r[4], 0, ND - 1, 0))] : null));
      st.vw = (Array.isArray(s.vw) ? s.vw : []).filter((v) => VVK.includes(v)).slice(0, 8); st.oat = s.oat ? 1 : 0; st.mc = s.mc ? 1 : 0; st.sel = Math.round(num(s.sel, 0, ND - 1, 0));
      st.insp = (Array.isArray(s.insp) ? s.insp : []).slice(-20).map((v) => Math.round(num(v, 0, ND - 1, 0)));
      if (sd !== st.seed) { st.seed = sd; build(); } else analyze();
    },
  };
};

/* ======================= impact — гамшгийн нөлөөллийн үнэлгээ ======================= */
// барилгын төрөл: [нэр, хүн/барилга, нөхөн сэргээх өртөг (сая ₮), өнгө] — сургалтын утга
const BTY = [["Гэр", 4.5, 8], ["Модон байшин", 4, 60], ["Тоосгон (арматургүй өрлөг)", 24, 600], ["Төмөр бетон", 60, 2400]], BTS = ["Гэр", "Модон", "Тоосгон", "Т/бетон"];
const BTC = ["#0ea5e9", "#d97706", "#b91c1c", "#475569"];
const IHZ = { eq: { n: "Газар хөдлөлт", u: "g", b: 0.6, med: [[0.5, 0.9, 1.4, 2.0], [0.25, 0.45, 0.8, 1.3], [0.1, 0.2, 0.35, 0.6], [0.18, 0.35, 0.65, 1.1]],
    dth: [0, 0, 0.0005, 0.01, 0.1], inj: [0, 0.001, 0.01, 0.08, 0.3], xr: [5, 8], xl: "Магнитуд M" },
  fl: { n: "Үер", u: "м", b: 0.45, med: [[0.2, 0.5, 1.0, 1.8], [0.3, 0.8, 1.5, 2.5], [0.4, 1.0, 2.0, 3.2], [0.5, 1.3, 2.5, 4.0]], dth: [0, 0, 0, 0.003, 0.02], inj: [0, 0, 0.005, 0.03, 0.1],
    xr: [0.5, 6], xl: "Усны түвшин (голын ёроолоос), м" },
  wd: { n: "Хүчтэй салхи", u: "м/с", b: 0.15, med: [[18, 24, 30, 36], [24, 30, 38, 46], [30, 38, 48, 60], [36, 46, 58, 70]], dth: [0, 0, 0, 0.001, 0.01], inj: [0, 0.001, 0.01, 0.05, 0.15],
    xr: [20, 50], xl: "Салхины түрэлт, м/с" } };
const IHK = Object.keys(IHZ), DSN = ["Гэмтэлгүй", "Бага", "Дунд", "Их", "Нурсан"], DSC = ["#22c55e", "#facc15", "#f97316", "#dc2626", "#1f2937"], DRT = [0, 0.02, 0.1, 0.5, 1.0];

M.impact = (X, K, B, G) => {
  const P = X.p, NW = 97, NH = 61, CELL = 30, NB = G.low ? 110 : 150, NPW = G.low ? 120 : 220;
  const st = { seed: seed0(), sc: [], hz: [], probes: 0, pb: -1 };
  let g = null, SL = null, HN = null, TPg = null, BLD = [], SHL = [], DC = null, CEN = [48, 30], RS = {}, PB = [], route = [], dirty = true, sdT = 1;
  const gB = KIT.gate(5), o3 = [0, 0, 0], ar = KIT.rng(777), pW = new Float32Array(NPW * 2);
  const T = G.terrain(land(1, "valley", NW, NH, CELL, { relief: 120 }), { size: TSZ, hx: 2.2, at: TAT, color: "elev",
    pick: (i, j) => { let b = -1, bd2 = Infinity; BLD.forEach((q, k) => { const d = (q.i - i) ** 2 + (q.j - j) ** 2; if (d < bd2) { bd2 = d; b = k; } }); if (b < 0) return;
      st.pb = b; st.probes++; doRoute(); dirty = true; X.step(4); }, tag: "Суурин — дарж барилга сонгоно (нүүлгэн шилжүүлэх зам)" });
  const RIV = T.segs([], "#1d4ed8", { op: 0.95 });
  const GI = K.inst(gerGeo(K), NB, { parent: T.g, r: 0.85 }), HB = K.inst(K.boxGeo(), NB, { parent: T.g, r: 0.75 }), HR = K.inst(roofGeo(K), NB, { parent: T.g, r: 0.7 });
  X.tag(GI.mesh, "Гэр — өнгө нь хүлээгдэх эвдрэлийн зэрэг"); X.tag(HB.mesh, "Барилга — өнгө нь хүлээгдэх эвдрэлийн зэрэг (ногоон → хар)");
  const shl = [0, 1, 2].map((q) => { const m = K.sculpt("ghzb-shl", (s) => s.box(0.24, 0.12, 0.18, 0, 0, 0, "#16a34a").box(0.12, 0.03, 0.035, 0, 0.12, 0, "#f8fafc").box(0.035, 0.03, 0.12, 0, 0.12, 0, "#f8fafc")
    .cyl(0.006, 0.006, 0.3, 0.1, 0.12, 0.07, "#64748b").box(0.07, 0.04, 0.004, 0.135, 0.38, 0.07, "#16a34a"));
    T.g.add(m); X.tag(m, q < 2 ? "Хамгаалах байр (сургууль, спорт заал)" : "Нэмэлт хамгаалах байр"); return m; });
  const RT = T.line([[0, 0], [1, 1]], "#16a34a", { max: 260, r: 0.03, glow: true }), mk = T.mark(48, 30, "#7c3aed", 1.1);
  const EQA = G.arrow([0, 1, 0], [0, 1, 0.1], "#dc2626", 0.06), lE = K.label("", [0, 0, 0], { wide: true }), lB = K.label("", mk.head, { cls: "hot" });
  const PW = G.parts(NPW, { size: 0.05, color: "#e0f2fe", parent: T.g });
  const bd = BRD(G, "Гамшгийн нөлөөллийн үнэлгээ");
  const HZ = () => IHZ[P.hz] || IHZ.eq;
  const xMain = () => (P.hz === "eq" ? +P.mag : P.hz === "fl" ? +P.wl : +P.vw);
  const xTxt = (hz, x, d) => (hz === "eq" ? `M ${nf(x, 1)}, ${nf(d, 0)} км` : hz === "fl" ? `түвшин ${nf(x, 1)} м` : `түрэлт ${nf(x, 0)} м/с`);
  function build() {
    g = land(st.seed, "valley", NW, NH, CELL, { relief: 120 }); T.set(g, { rebase: true }); SL = slope(g); const hd = hand(g, 80); HN = hd.H; TPg = tpi(g, 5); RIV.set(streamSegs(hd.S, hd.dir, NW));
    const gs = gstats(g); hypAll = hyp(gs.min, gs.max - gs.min); sdT = gstats(TPg).sd || 1; const R = rx(hash(st.seed, 61)); let best = 0, bs = Infinity;
    for (let k = 0; k < NW * NH; k++) { const i = k % NW, j = (k / NW) | 0, h = HN.a[k]; if (h < 1 || h > 6 || SL.a[k] > 5) continue; const s = Math.hypot(i - 48, j - 30); if (s < bs) { bs = s; best = k; } }
    CEN = [best % NW, (best / NW) | 0]; BLD = [];
    for (let q = 0; q < 6000 && BLD.length < NB; q++) { const a = R() * TAU, r = Math.sqrt(R()) * 24, i = CEN[0] + Math.cos(a) * r, j = CEN[1] + Math.sin(a) * r * 0.8;
      if (i < 1 || j < 1 || i > NW - 2 || j > NH - 2) continue; const k = Math.round(j) * NW + Math.round(i); if (hd.S[k] || SL.a[k] > 11 || HN.a[k] > 28) continue;
      if (BLD.some((b) => (b.i - i) ** 2 + (b.j - j) ** 2 < 2.4)) continue; const rn = r / 24, u = R();
      const t = u < 0.25 * (1 - rn) ** 2 ? 3 : u < 0.25 * (1 - rn) ** 2 + 0.3 * (1 - rn) ? 2 : u < 0.6 ? 1 : 0;
      BLD.push({ i, j, k, t, h: HN.a[k], co: clamp(1 + 0.15 * TPg.a[k] / sdT, 0.85, 1.3), sl: SL.a[k], ry: Math.round(R() * 3) * Math.PI / 2 + (R() - 0.5) * 0.3 }); }
    const cand = []; for (let k = 0; k < NW * NH; k++) { const i = k % NW, j = (k / NW) | 0, d = Math.hypot(i - CEN[0], j - CEN[1]); if (HN.a[k] > 9 && HN.a[k] < 40 && SL.a[k] < 9 && d > 6 && d < 30) cand.push(k); }
    SHL = []; for (let q = 0; q < 600 && SHL.length < 3 && cand.length; q++) { const k = cand[Math.floor(R() * cand.length)], i = k % NW, j = (k / NW) | 0;
      if (SHL.every((s) => Math.hypot(s.i - i, s.j - j) > 16)) SHL.push({ i, j, cap: [700, 500, 1500][SHL.length] }); }
    while (SHL.length < 3) SHL.push({ i: CEN[0] + 10 * SHL.length - 10, j: Math.max(2, CEN[1] - 14), cap: [700, 500, 1500][SHL.length] });
    SHL.forEach((s, q) => T.place(shl[q], s.i, s.j));
    BLD.forEach((b, q) => { lp(T, b.i, b.j, 0, o3); const [x, y, z] = o3;
      if (b.t === 0) { GI.set(q, x, y, z, 0.07, 0.065, 0.07, 0); HB.hide(q); HR.hide(q); }
      else { GI.hide(q); const w = b.t === 1 ? 0.075 : b.t === 2 ? 0.1 : 0.12, h = b.t === 1 ? 0.05 : b.t === 2 ? 0.13 : 0.26, d = b.t === 1 ? 0.06 : 0.16;
        HB.set(q, x, y, z, w, h, d, b.ry); if (b.t === 1) HR.set(q, x, y + h, z, w * 1.15, 0.06, d * 1.1, b.ry + Math.PI / 2); else HR.hide(q); } });
    for (let q = BLD.length; q < NB; q++) { GI.hide(q); HB.hide(q); HR.hide(q); }
    for (let q = 0; q < NPW; q++) { pW[q * 2] = ar() * (NW - 1); pW[q * 2 + 1] = ar() * (NH - 1); }
    compute();
  }
  function costGrid() { const c = grid(NW, NH, 1, CELL); for (let k = 0; k < NW * NH; k++) { const d = P.hz === "fl" ? +P.wl - HN.a[k] : 0; c.a[k] = 1 + SL.a[k] / 8 + (d > 0.5 ? 20 : d > 0 ? 3 : 0); } return c; }
  function evalB(b, x, meas, out) {
    const Z = HZ(), m = Z.med[b.t], f = P.hz === "eq" ? (meas && b.t >= 2 ? 1.4 : 1) : P.hz === "wd" ? (meas ? 1.2 : 1) : 1; let v;
    if (P.hz === "eq") v = pgaOf(x, Math.hypot(+P.dist, 10)) * (b.h < 5 ? 1.35 : b.sl > 15 ? 0.9 : 1);
    else if (P.hz === "fl") v = Math.max(0, x - b.h - (meas ? 0.6 : 0)); else v = x * b.co * 0.9;
    const Pe = [1, ...m.map((md) => (v > 0 ? Phi(Math.log(v / (md * f)) / Z.b) : 0)), 0]; for (let d = 0; d < 5; d++) out[d] = Math.max(0, Pe[d] - Pe[d + 1]); return v;
  }
  function compute() {
    const Z = HZ(), x = xMain(), retro = !!P.retro, occ = P.tod === "night" ? 0.95 : 0.45, cap = SHL[0].cap + SHL[1].cap + (P.shel ? SHL[2].cap : 0), p = [0, 0, 0, 0, 0];
    shl[2].visible = !!P.shel; DC = costDist(costGrid(), SHL.slice(0, P.shel ? 3 : 2).map((s) => [s.i, s.j]));
    let loss = 0, dth = 0, inj = 0, disp = 0, d3 = 0, sx = 0, evN = 0, pop = 0; PB = [];
    BLD.forEach((b, q) => { const v = evalB(b, x, retro, p), bt = BTY[b.t], ppl = bt[1], te = (Number.isFinite(DC.a[b.k]) ? DC.a[b.k] : 9e4) / 67 + 10;
      const fe = P.hz === "eq" ? 0 : P.ews ? (te <= +P.lead ? 0.85 : 0.1) : 0.05, dr = Z.dth.map((v0, d) => (P.hz === "eq" && b.t === 2 && d === 4 ? 0.15 : v0));
      let ed = 0, dd = 0, ii = 0, ds = 0; for (let d = 0; d < 5; d++) { ed += p[d] * DRT[d]; dd += p[d] * dr[d]; ii += p[d] * Z.inj[d]; ds += p[d] * d; }
      const red = P.hz === "eq" && P.ews ? 0.8 : 1 - fe; loss += bt[2] * ed; dth += ppl * occ * dd * red; inj += ppl * occ * ii * red;
      disp += ppl * (p[3] + p[4] + (P.hz === "fl" ? 0.5 * p[2] : 0)); d3 += p[3] + p[4]; sx += v; evN += ppl * fe; pop += ppl;
      PB.push({ v, ds, te, p: p.slice() });
      const c = DSC[clamp(Math.round(ds), 0, 4)]; if (b.t === 0) GI.color(q, c); else { HB.color(q, c); if (b.t === 1) HR.color(q, KIT.mixc(c, "#334155", 0.4)); } });
    RS = { loss, dth, inj, disp, short: Math.max(0, disp - cap), cap, d3, xm: sx / (BLD.length || 1), ev: evN / (pop || 1), pop, x };
    if (st.pb < 0 || st.pb >= BLD.length) st.pb = PB.reduce((a, b, q) => (b.te > PB[a].te ? q : a), 0);
    paintT(); doRoute(); curve(); fx3(); dirty = true;
  }
  function paintT() {
    const x = xMain(); if (P.hz === "fl") T.recolor((z, i, j) => { const d = x - HN.a[j * NW + i]; return d > 0 ? cmap("bathy", clamp(1 - d / 4, 0, 1)) : hypAll(z); });
    else if (P.hz === "eq") { const k0 = Math.hypot(+P.dist, 10), base = pgaOf(x, k0);
      T.recolor((z, i, j) => { const s = HN.a[j * NW + i] < 5 ? 1.35 : SL.a[j * NW + i] > 15 ? 0.9 : 1; return cmap("temp", 0.3 + 0.7 * clamp(base * s / 0.6, 0, 1)); }); }
    else T.recolor((z, i, j) => cmap("temp", clamp((x * clamp(1 + 0.15 * TPg.a[j * NW + i] / sdT, 0.85, 1.3) * 0.9 - 15) / 40, 0, 1)));
  }
  let hypAll = (z) => [200, 200, 200];
  function doRoute() {
    const b = BLD[st.pb]; if (!b || !DC) return; let i = Math.round(b.i), j = Math.round(b.j); route = [[i, j]];
    for (let s = 0; s < 400; s++) { const k = j * NW + i; if (!(DC.a[k] > 0)) break; let bi = i, bj = j, bv = DC.a[k];
      for (const [di, dj] of D8) { const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= NW || c >= NH) continue; const v = DC.a[c * NW + a]; if (v < bv) { bv = v; bi = a; bj = c; } }
      if (bi === i && bj === j) break; i = bi; j = bj; route.push([i, j]); }
    while (route.length < 2) route.push(route[0]); RT.set(route.slice(0, 261)); T.place(mk, b.i, b.j);
    const pb = PB[st.pb]; if (pb) lB.set(`${BTS[b.t]} · ${DSN[clamp(Math.round(pb.ds), 0, 4)]} · ${nf(pb.te, 0)} мин`);
  }
  function curve() {
    const Z = HZ(), p = [0, 0, 0, 0, 0], a = [], b = []; for (let q = 0; q <= 12; q++) { const x = Z.xr[0] + (Z.xr[1] - Z.xr[0]) * q / 12; let l1 = 0, l0 = 0;
      for (const bl of BLD) { evalB(bl, x, !!P.retro, p); l1 += BTY[bl.t][2] * p.reduce((s, v, d) => s + v * DRT[d], 0); evalB(bl, x, false, p); l0 += BTY[bl.t][2] * p.reduce((s, v, d) => s + v * DRT[d], 0); }
      a.push([r2(x), r3(l1 / 1000)]); b.push([r2(x), r3(l0 / 1000)]); }
    X.plotSet(0, a); X.plotSet(1, b);
  }
  function fx3() {
    const eq = P.hz === "eq"; EQA.g.visible = eq; lE.show(eq);
    if (eq) { const c = T.c2w(CEN[0], CEN[1], 0.4), d = [-0.8, 0, -0.6]; EQA.set([c.x + d[0] * 4.2, c.y + 0.9, c.z + d[2] * 3.2], [c.x + d[0] * 1.2, c.y + 0.5, c.z + d[2] * 0.9]);
      lE.at([c.x + d[0] * 4.2, c.y + 1.1, c.z + d[2] * 3.2]); lE.set(`Голомт: ${nf(+P.dist, 0)} км, гүн 10 км`); }
    PW.g.visible = P.hz === "wd";
  }
  function setChart() { const Z = HZ(); X.chartCfg({ x: Z.xl, y: "Хүлээгдэх алдагдал, тэрбум ₮", series: [{ n: "Барилга бэхжүүлсэн", c: "#16a34a" }, { n: "Одоогийн байдал", c: "#dc2626" }] }); }
  function drawBoard() {
    const c = bd.ctx, W = 1024, H = 640, Z = HZ(), f = (t) => (P.hz === "eq" ? (P.retro && t >= 2 ? 1.4 : 1) : P.hz === "wd" ? (P.retro ? 1.2 : 1) : 1); bgc(c, W, H);
    tx(c, `${Z.n}: ${xTxt(P.hz, xMain(), +P.dist)} · ${P.tod === "night" ? "шөнө 02:00" : "өдөр 14:00"}`, 16, 24, { s: 24, w: 800, c: "#1e3a8a", max: 990 });
    const xr = P.hz === "eq" ? [0, 1.5] : P.hz === "fl" ? [0, 5] : [10, 70], S = [];
    BTY.forEach((bt, t) => { const pts = []; for (let q = 0; q <= 40; q++) { const v = xr[0] + (xr[1] - xr[0]) * q / 40; pts.push([v, v > 0 ? 100 * Phi(Math.log(v / (Z.med[t][2] * f(t))) / Z.b) : 0]); }
      S.push({ pts, c: BTC[t], w: 3, n: `${BTS[t]} — их эвдрэл` }); });
    plot(c, 6, 40, 520, 330, S, { xr, yr: [0, 100], xl: `Эрчим, ${Z.u}`, yl: "P(≥ их эвдрэл), %", s: 16, lines: [{ x: r2(RS.xm || 0), c: "#0f172a", n: "дундаж" }] });
    let y = 52; const x0 = 548, ln = (t, o = {}) => { tx(c, t, x0, y, { s: o.s || 19, w: o.w || 600, c: o.c || "#0f172a", max: 460 }); y += o.dy || 28; };
    ln(`${BLD.length} барилга, ${nfi(RS.pop)} хүн`, { w: 700 }); ln(`Их эвдрэл, нуралт: ${nf(RS.d3, 0)} барилга`); ln(`Алдагдал: ${mln(RS.loss)}`, { w: 800, c: "#b91c1c" });
    ln(`Амь нас: ${nf(RS.dth, 1)} · гэмтэл: ${nf(RS.inj, 0)}`, { w: 800, c: "#b91c1c" }); ln(`Орон гэргүй: ${nfi(RS.disp)} · байр ${nfi(RS.cap)}`);
    ln(RS.short > 0 ? `Хамгаалах байр дутна: ${nfi(RS.short)} хүн` : "Хамгаалах байр хүрэлцэнэ", { w: 800, c: RS.short > 0 ? "#b91c1c" : "#15803d" });
    ln(P.hz === "eq" ? "Нүүлгэлт: газар хөдлөлтөд урьдчилж боломжгүй" : `Нүүлгэсэн: ${pctS(RS.ev)} (${P.ews ? "сэрэмжлүүлэг " + P.lead + " мин" : "сэрэмжлүүлэггүй"})`, { s: 17 });
    const pb = PB[st.pb], b = BLD[st.pb]; if (pb && b) ln(`Сонгосон: ${BTS[b.t]}, ${DSN[clamp(Math.round(pb.ds), 0, 4)]}, зам ${nf(pb.te, 0)} мин`, { s: 17, c: "#7c3aed" });
    DSN.forEach((t, q) => { c.fillStyle = DSC[q]; c.fillRect(548 + q * 92, y - 6, 18, 14); tx(c, t, 570 + q * 92, y + 1, { s: 13, max: 70 }); }); y += 22;
    const rows = st.sc.map((s, q) => [String.fromCharCode(65 + q), IHZ[s[0]].n, xTxt(s[0], s[1], s[12]), s[2] === "night" ? "шөнө" : "өдөр",
      [s[3] ? "СЭ" : "", s[4] ? "БХ" : "", s[5] ? "ХБ" : ""].filter(Boolean).join("+") || "—", mln(s[7]), nf(s[8], 1), nfi(s[10]), nfi(s[11])]);
    tx(c, "Хувилбарын харьцуулалт (СЭ — сэрэмжлүүлэг, БХ — бэхжүүлэлт, ХБ — нэмэлт байр)", 16, 398, { s: 17, w: 800, c: "#334155", max: 990 });
    KIT.table(c, 16, 412, 992, 40, ["", "Аюул", "Эрчим", "Цаг", "Арга хэмжээ", "Алдагдал", "Амь", "Орон гэргүй", "Дутагдал"], rows.length ? rows : [["—", "«Хувилбар хадгалах»", "", "", "", "", "", "", ""]],
      { s: 16, cw: [0.35, 1.2, 1.5, 0.6, 1.1, 1.2, 0.6, 0.9, 0.8] });
    bd.dirty();
  }
  function score() {
    const S = st.sc, same = (a, b) => a[0] === b[0] && Math.abs(a[1] - b[1]) < 1e-6 && Math.abs(a[12] - b[12]) < 1e-6;
    const c1 = S.length >= 3, c2 = S.some((a) => S.some((b) => same(a, b) && a[2] !== b[2]));
    let red = NaN; S.forEach((a) => S.forEach((b) => { if (same(a, b) && a[2] === b[2] && (a[3] || a[4]) && !b[3] && !b[4] && b[8] > 0) { const r = 1 - a[8] / b[8]; if (!(red >= r)) red = r; } }));
    const c3 = red >= 0.3, c4 = S.some((a) => a[11] === 0 && a[10] > 0), c5 = new Set(st.hz).size >= 2, c6 = st.probes >= 1;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 3 хувилбар хадгалж харьцуулсан (20)<br>${ok(c2)} Ижил аюулыг өдөр ба шөнө харьцуулсан (15)<br>` +
      `${ok(c3)} Бэлэн байдлын арга хэмжээ хүний хохирлыг ≥ 30 % бууруулсан (20)${red === red ? ` — ${nf(red * 100, 0)} %` : ""}<br>${ok(c4)} Хамгаалах байр хүрэлцсэн хувилбар (15)<br>` +
      `${ok(c5)} ≥ 2 төрлийн аюулыг үнэлсэн (15)<br>${ok(c6)} Барилга сонгож нүүлгэн шилжүүлэх замыг шалгасан (15)<br>` +
      "Лавлах: шөнийн газар хөдлөлтөд хүн гэртээ байх тул хохирол ≈ 2 дахин их; арматургүй тоосгон барилга хамгийн эмзэг, гэр — уян, хөнгөн тул газар хөдлөлтөд тэсвэртэй ч салхи, үерт эмзэг.");
    X.step(5);
  }
  return {
    title: "Байгалийн гамшгийн нөлөөллийн үнэлгээ: эвдрэлийн муруй, хохирол, нүүлгэн шилжүүлэлт, хувилбар",
    goal: "Суурин дээр <b>газар хөдлөлт, үер, хүчтэй салхи</b>-ны сценари өгч, 4 төрлийн барилгын <b>эвдрэлийн муруй</b>-гаар эвдрэлийн зэрэг, <b>эдийн засгийн алдагдал, хүний хохирол</b> " +
      "(өдөр/шөнө), орон гэргүй хүнийг тооцох; <b>хамгаалах байр</b>-ны багтаамж, <b>нүүлгэн шилжүүлэх зам</b>, сэрэмжлүүлэг, бэхжүүлэлтийн нөлөөг <b>3 хувилбар</b>-аар харьцуулах.",
    kit: ["Голын хөндийн суурин (30 м DEM, 2.9 × 1.8 км)", "Барилгын сан: гэр, модон, тоосгон, төмөр бетон", "Лог-хэвийн эвдрэлийн муруй (4 зэрэг)", "Хамгаалах байр 2 (+1)",
      "Зардлын зайн нүүлгэлтийн загвар", "Хувилбарын хүснэгт"],
    theory: "<b>Эвдрэлийн муруй:</b> P(DS ≥ d | x) = Φ(ln(x/x<sub>d</sub>)/β); зэрэг бүрийн магадлал p<sub>d</sub> = P(≥ d) − P(≥ d+1). x — PGA (Кэмпбелл, сул хурдас ×1.35), усны гүн (HAND), салхи (рельеф).<br>" +
      "<b>Алдагдал</b> = Σ өртөг × Σ p<sub>d</sub>·r<sub>d</sub> (r = 0, 2, 10, 50, 100 %). <b>Хүний хохирол</b> = хүн × эзэмшил (өдөр 0.45, шөнө 0.95) × Σ p<sub>d</sub>·μ<sub>d</sub> × (1 − нүүлгэсэн).<br>" +
      "<b>Нүүлгэлт:</b> хугацаа = зардлын зай / 67 м/мин + 10 мин; сэрэмжлүүлгийн хугацаанд амжсан 85 % нүүнэ. <b>Орон гэргүй</b> = хүн × (p₃ + p₄) → хамгаалах байрны багтаамжтай харьцуулна.<br>" +
      "<b>Бэхжүүлэлт:</b> газар хөдлөлтөд тоосгон, төмөр бетоны x<sub>d</sub> ×1.4; салхинд ×1.2; үерт шал 0.6 м өргөнө. Муруйн параметр, өртөг, хүн — <b>сургалтын утга</b>.",
    safety: "Үнэлгээ бол төлөвлөлтийн хэрэгсэл — бодит гамшгийн үед Онцгой байдлын байгууллагын зааврыг дагана. Газар хөдлөлтөд «суу — хамгаал — бариарай», дараа нь задгай талбай руу; " +
      "үерт өндөрлөг рүү, урсгалтай усыг гатлахгүй; хүчтэй салхинд барилга дотор цонхноос зайдуу. Гэр бүлийн гамшгийн цүнх, цугларах цэгээ урьдчилан тохиролц.",
    steps: ["Аюулын төрөл, эрчим, цагийг сонгож эвдрэлийн зураг, хохирлыг уншина.", "Барилга дээр дарж нүүлгэн шилжүүлэх зам, хугацааг шалгана.",
      "«Хувилбар хадгалах» — суурь хувилбар; дараа нь өдөр ↔ шөнө, арга хэмжээг өөрчилж хадгална.", "Эрт сэрэмжлүүлэг, бэхжүүлэлт, нэмэлт хамгаалах байрны нөлөөг харьцуулна.",
      "Өөр аюулын төрлөөр давтана.", "«Дүгнэлт»."],
    params: [
      { k: "hz", n: "Аюул", opts: IHK.map((k) => [k, IHZ[k].n]), v: "eq" },
      { k: "mag", n: "Газар хөдлөлт: магнитуд M", min: 5, max: 8, step: 0.1, v: 6.8 },
      { k: "dist", n: "Газар хөдлөлт: голомт хүртэл", u: "км", min: 5, max: 80, step: 1, v: 20 },
      { k: "wl", n: "Үер: усны түвшин", u: "м", min: 0.5, max: 6, step: 0.1, v: 3 },
      { k: "vw", n: "Салхи: түрэлт", u: "м/с", min: 20, max: 50, step: 1, v: 34 },
      { k: "tod", n: "Цаг", opts: [["day", "Өдөр 14:00"], ["night", "Шөнө 02:00"]], v: "night" },
      { k: "ews", n: "Эрт сэрэмжлүүлэг", bool: true, v: false },
      { k: "lead", n: "Сэрэмжлүүлгийн хугацаа", u: "мин", min: 5, max: 120, step: 5, v: 30 },
      { k: "retro", n: "Барилга бэхжүүлэх", bool: true, v: false },
      { k: "shel", n: "Нэмэлт хамгаалах байр (+1 500)", bool: true, v: false },
    ],
    actions: [{ k: "save", n: "Хувилбар хадгалах", icon: "rec", pri: true }, { k: "clr", n: "Хувилбар цэвэрлэх", icon: "x" }, { k: "new", n: "Шинэ суурин", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Магнитуд M", y: "Хүлээгдэх алдагдал, тэрбум ₮", type: "line", series: [{ n: "Барилга бэхжүүлсэн", c: "#16a34a" }, { n: "Одоогийн байдал", c: "#dc2626" }] },
    cols: ["Хувилбар", "Аюул", "Эрчим", "Цаг", "Арга хэмжээ", "Алдагдал", "Амь", "Гэмтэл", "Орон гэргүй", "Дутагдал"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.sc = []; st.hz = []; st.probes = 0; st.pb = -1; X.clearRows(); X.result(null); setChart(); build(); },
    onParam(k) {
      if (k === "hz") { setChart(); compute(); X.step(0); } else { compute(); X.step(k === "ews" || k === "retro" || k === "shel" || k === "lead" ? 3 : k === "tod" ? 2 : 0); }
    },
    onAction(k) {
      if (k === "save") { const s = [P.hz, xMain(), P.tod, P.ews ? 1 : 0, P.retro ? 1 : 0, P.shel ? 1 : 0, +P.lead, r1(RS.loss), r2(RS.dth), r1(RS.inj), Math.round(RS.disp), Math.round(RS.short),
          P.hz === "eq" ? +P.dist : 0]; st.sc.push(s); if (st.sc.length > 3) st.sc.shift(); if (!st.hz.includes(P.hz)) st.hz.push(P.hz);
        const L0 = String.fromCharCode(64 + st.sc.length);
        X.row([L0, HZ().n, xTxt(P.hz, xMain(), +P.dist), P.tod === "night" ? "шөнө" : "өдөр", [P.ews ? "СЭ" : "", P.retro ? "БХ" : "", P.shel ? "ХБ" : ""].filter(Boolean).join("+") || "—",
          mln(RS.loss), nf(RS.dth, 1), nf(RS.inj, 0), nfi(RS.disp), nfi(RS.short)]);
        dirty = true; X.note(`Хувилбар ${L0} хадгалав: алдагдал ${mln(RS.loss)}, амь ${nf(RS.dth, 1)}`); X.step(2); }
      else if (k === "clr") { st.sc = []; dirty = true; X.note("Хувилбарын жагсаалтыг цэвэрлэв"); }
      else if (k === "new") { st.seed = seed0(); st.pb = -1; build(); X.note("Шинэ суурин (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05);
      if (P.hz === "wd") { const v = +P.vw; for (let q = 0; q < NPW; q++) { let i = pW[q * 2] + v * 0.12 * dt, j = pW[q * 2 + 1]; if (i > NW - 1) { i = 0; j = ar() * (NH - 1); } pW[q * 2] = i; pW[q * 2 + 1] = j;
        lp(T, i, j, 0.12 + 0.06 * Math.sin(q + i * 0.3), o3); PW.set(q, o3[0], o3[1], o3[2]); } PW.flush(); }
      if (dirty && gB(dt)) { dirty = false; drawBoard(); }
    },
    read: () => { const pb = PB[st.pb];
      return [["Сценари", `${HZ().n}: ${xTxt(P.hz, xMain(), +P.dist)}`], ["Дундаж эрчим", nf(RS.xm, 2), HZ().u], ["Их эвдрэл, нуралт", nf(RS.d3, 1), "барилга"],
        ["Эдийн засгийн алдагдал", mln(RS.loss)], ["Амь насаа алдах (хүлээгдэх)", nf(RS.dth, 1), "хүн"], ["Гэмтэх", nf(RS.inj, 0), "хүн"], ["Орон гэргүй болох", nfi(RS.disp), "хүн"],
        ["Хамгаалах байрны дутагдал", nfi(RS.short), "хүн"], ["Нүүлгэх хугацаа (сонгосон)", pb ? nf(pb.te, 0) : "—", "мин"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, sc: st.sc, hz: st.hz, probes: st.probes, pb: st.pb }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.sc = arrN(s.sc, 3, (r) => (r.length >= 13 ? [oneOf(r[0], IHK, "eq"), num(r[1], 0, 80, 0), oneOf(r[2], ["day", "night"], "night"), r[3] ? 1 : 0, r[4] ? 1 : 0, r[5] ? 1 : 0, num(r[6], 0, 200, 30),
        num(r[7], 0, 1e9, 0), num(r[8], 0, 1e6, 0), num(r[9], 0, 1e6, 0), Math.round(num(r[10], 0, 1e7, 0)), Math.round(num(r[11], 0, 1e7, 0)), num(r[12], 0, 100, 0)] : null));
      st.hz = (Array.isArray(s.hz) ? s.hz : []).filter((h) => IHK.includes(h)).slice(0, 3); st.probes = Math.round(num(s.probes, 0, 1e5, 0)); st.pb = Math.round(num(s.pb, -1, NB - 1, -1));
      if (sd !== st.seed) { st.seed = sd; build(); } else compute();
    },
  };
};

GK.engine("ghzb", M);
})();
