/* surgalt.mn — лабораторийн хөдөлгүүр «gslb»: Хөрс судлал — хөрсний химийн лаборатори (ширээн дээрх багаж + туршилтын талбай, SGGeoKit).
   ph    — pH-метрийг буфероор (4.01/6.86 эсвэл 6.86/9.18) калибровк хийж, катенагийн 6 цэгийн (өвөр ↔ ар энгэр) хөрсийг H₂O, 1 М KCl,
           0.01 М CaCl₂-ын 1 : 2.5 суспензээр хэмжинэ; ΔpH, ATC-ийн нөлөө, буферийн (SMP төст) аргаар шохойн тун, тэжээлийн шингэх чанар (Труог).
   salt  — хөрсний багана (лизиметр): гүний усны хялгасан өгсөлт ба ууршилтаар давсжуулах, угаах, гипс; давхарга бүрээс дээж авч EC₁:₅ → ECe,
           SAR = Na/√((Ca+Mg)/2), ESP, USSL ангилал, давсжилтын зэрэг, гипсийн хэрэгцээ.
   om    — шатаах (LOI: 105 °C → 360–950 °C, муфель зуух, аналитик жин) ба исэлдүүлэх (Уолкли–Блэк: K₂Cr₂O₇ + H₂SO₄, Fe²⁺-ээр титрлэх, хоосон
           туршилт) аргаар органик нүүрстөрөгч, OM = OC × 1.724; шаврын ус, карбонатын CO₂-ын алдаа, дээжийн жингийн сонголт.
   humus — инкубацийн туршилт: ялзмагийн төрөл (C:N 15–400), температур, чийг, эрдэс N → CO₂-C, үлдсэн масс, Q₁₀ тооцох, ялзмагжих
           коэффициент; мулль, модер, мор хэлбэрийг хөрсний монолит, pH, C:N-ээр тодорхойлох.
   fert  — хөрсний шинжилгээ (N, P₂O₅, K₂O), хасах туршилт (NPK, −N, −P, −K), тунгийн туршилт, Либигийн торх, Либиг ба Митчерлих–Баулегийн
           загвар, бордооны (мочевин, аммофос, KCl) тооцоо, эдийн засгийн оновчтой тун.
   degr  — худгийн эргэн тойрны бэлчээр (пиосфер): малын ачаалал, жил, менежмент → бүрхэвч, биомасс, эзэлхүүн жин, пенетрометр, EC, OC, A үе;
           хашаалсан лавлах талбайтай харьцуулж доройтлын зэрэг, хэлбэр, даац тогтоох.
   Бүх тоон утга нь «сургалтын утга» (Монголын хөрсний ойролцоо хүрээнд), газарзүйн байршил ойролцоо. Нэгж: 1 = 1 дм. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE;
const { clamp, lerp, nf, pack, seed0, mixc, tx } = KIT, { rx, hash } = BIZ, { terrain, grid, gstats } = GK;

/* ---------- нийтлэг ---------- */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const rowsOf = (a, n, len) => (Array.isArray(a) ? a.slice(-n) : []).filter((r) => Array.isArray(r) && r.length >= len);
const sum = (a) => a.reduce((s, v) => s + v, 0);
// ipl — хэсэгчилсэн шугаман интерпол (xs өсөх эрэмбэтэй)
const ipl = (xs, ys, x) => { if (!(x > xs[0])) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
  return ys[ys.length - 1]; };
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
// pH-ийн өнгө (универсал индикатор), 0.25 алхмаар (материалын кэш хязгаартай)
const PHC = [[3, "#991b1b"], [4, "#dc2626"], [5, "#f97316"], [6, "#eab308"], [7, "#22c55e"], [8, "#0ea5e9"], [9, "#6366f1"], [10, "#7c3aed"]];
function pHcol(p) {
  if (!Number.isFinite(p)) return "#94a3b8"; p = Math.round(clamp(p, 3, 10) * 4) / 4;
  for (let i = 1; i < PHC.length; i++) if (p <= PHC[i][0]) return mixc(PHC[i - 1][1], PHC[i][1], p - PHC[i - 1][0]); return PHC[PHC.length - 1][1];
}
const view = (K, o = {}) => K.view({ w: o.w || 16, h: o.h || 7.6, target: [o.x || 0, K.small ? (o.ys ?? 2.4) : (o.y ?? 1.3), o.z ?? -0.2], dir: o.dir || [0, 0.62, 1] });
// dev — ширээний багаж (X.device): дэлгэц +z тийш харна
function dev(X, o) {
  const w = o.w || 2, d = X.device({ w, h: o.h || 1, d: o.d || 1.4, color: o.color || "#e8edf3", label: o.label, labelY: o.ly ?? 0.2,
    screen: { w: o.sw || w * 0.74, h: o.sh || 0.46, y: o.sy ?? 0.66, bg: "#06140d", fg: "#7dffb2", px: 384 }, knobs: o.knobs || [] });
  X.add(d.g, o.x || 0, 0, o.z || 0, o.ry || 0); if (o.tag) X.tag(d.g.children[0], o.tag); return d;
}
// screen — багажийн дижитал дэлгэц: [том мөр, нэгж, доод мөр зүүн, доод мөр баруун, баруун доод өнгө]
function lcd(scr, big, unit, l1, r1, rc) {
  scr.set((c, W, H) => {
    c.fillStyle = "#06140d"; c.fillRect(0, 0, W, H);
    tx(c, big, W * 0.06, H * 0.4, { s: H * 0.46, c: "#7dffb2", m: true, max: W * 0.66 }); if (unit) tx(c, unit, W * 0.94, H * 0.4, { s: H * 0.2, c: "#7dffb2", a: "right", max: W * 0.26 });
    if (l1) tx(c, l1, W * 0.06, H * 0.83, { s: H * 0.16, c: "#86efac", max: W * 0.5 }); if (r1) tx(c, r1, W * 0.94, H * 0.83, { s: H * 0.16, c: rc || "#86efac", a: "right", max: W * 0.42 });
  });
}
// board — ширээний арын самбар (G.board): босоо, бага зэрэг хойш хазайсан
function board(G, o) { const b = G.board(1024, 640, { w: o.w || 5.4, at: o.at, tilt: o.tilt ?? -0.2, title: o.title }); b.g.rotation.y = o.ry || 0; return b; }
function bhead(c, W, H, t, foot) {
  c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); c.fillStyle = "#1e3a8a"; c.fillRect(0, 0, W, 66); tx(c, t, 24, 34, { s: 31, c: "#ffffff", w: 800, max: W - 48 });
  if (foot) tx(c, foot, 24, H - 24, { s: 21, c: "#64748b", w: 600, max: W - 48 });
}
// тасархай босоо шугам + бичвэр
function vmark(c, x, y0, y1, col, t) { c.strokeStyle = col; c.lineWidth = 4; c.setLineDash([12, 7]); c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); c.setLineDash([]); if (t) tx(c, t, x,
  y0 - 16, { s: 22, c: col, a: "center", w: 800 }); }
// дуслын бөөмс (G.parts): дусал унагаж, газардмагц нуугдана — кадр бүрд геометр үүсгэхгүй
function drips(G, n, color, size = 0.07) {
  const P = G.parts(n, { size, color }), d = Array.from({ length: n }, () => null); let k = 0;
  return { g: P.g,
    add(x, y, z, y1) { d[k] = [x, y, z, y1, 0]; k = (k + 1) % n; },
    tick(dt) { for (let i = 0; i < n; i++) { const q = d[i]; if (!q) { P.hide(i); continue; } q[4] += 30 * dt; q[1] -= q[4] * dt; if (q[1] <= q[3]) { d[i] = null; P.hide(i); } else P.set(i, q[0], q[1],
      q[2]); } P.flush(); },
    clear() { d.fill(null); for (let i = 0; i < n; i++) P.hide(i); P.flush(); } };
}

const M = {};

/* ======================= ph — хөрсний pH: калибровк, суспенз, катена, шохойн тун, тэжээлийн шингэх чанар ======================= */
M.ph = (X, K, B, G) => {
  const P = X.p, SM = K.small, LOW = GK.isLow();
  const PN = ["Өвөр энгэрийн орой (хээр)", "Өвөр энгэрийн дунд (хээр)", "Хөндийн ёроол (нуга)", "Ар энгэрийн бэл (холимог ой)", "Ар энгэрийн дунд (шинэс)", "Ар энгэрийн орой (хуш, хүлэрт)"];
  const PS = ["1 · өвөр орой", "2 · өвөр дунд", "3 · хөндий", "4 · ар бэл", "5 · ар дунд", "6 · ар орой"];
  // сургалтын утга: pH(H₂O), ΔpH = pH(H₂O) − pH(KCl), буфер чадвар β (смоль(+)/кг/pH), эзэлхүүн жин ρb (т/м³), суспензийн өнгө
  const BASE = [7.9, 7.45, 6.85, 6.1, 5.35, 4.75], DEL = [0.32, 0.38, 0.55, 0.75, 0.9, 1.05], BET = [0.5, 0.7, 1.4, 2.2, 3.0, 4.0], RHO = [1.3, 1.28, 1.15, 1.1, 1.0, 0.85];
  const SUS = ["#8c6b4a", "#7f6043", "#4d3b2c", "#5c4636", "#4a392c", "#2f251c"];
  const SN = { w: "H₂O", k: "1 М KCl", c: "0.01 М CaCl₂" }, SK = ["w", "k", "c"], CBV = { a: [4.01, 6.86], b: [6.86, 9.18] }, TH = { w: 0.55, k: 0, c: -0.55, cal: 1.15 };
  const MAT = { cc: ["Шохойн чулуу CaCO₃", 100], dol: ["Доломит CaMg(CO₃)₂", 109], sl: ["Унтраасан шохой Ca(OH)₂", 135], ql: ["Шатаасан шохой CaO", 179] };
  // Труогийн диаграм (ойролцоо): харьцангуй шингэх чанар pH 4.0, 4.5 … 10.0
  const NUT = [["N", "#2563eb", [0.2, 0.3, 0.45, 0.7, 0.95, 1, 1, 1, 0.9, 0.7, 0.5, 0.35, 0.25]], ["P", "#dc2626", [0.15, 0.2, 0.3, 0.5, 0.85, 1, 0.9, 0.65, 0.4, 0.4, 0.55, 0.5, 0.4]],
    ["K", "#7c3aed", [0.3, 0.4, 0.55, 0.75, 0.95, 1, 1, 1, 1, 0.95, 0.9, 0.85, 0.8]], ["S", "#ca8a04", [0.3, 0.4, 0.55, 0.75, 0.95, 1, 1, 1, 1, 1, 0.95, 0.9, 0.85]],
    ["Ca, Mg", "#0891b2", [0.15, 0.2, 0.35, 0.55, 0.8, 0.95, 1, 1, 1, 0.95, 0.7, 0.5, 0.4]], ["Fe", "#9a3412", [1, 1, 1, 0.95, 0.8, 0.6, 0.45, 0.3, 0.2, 0.15, 0.15, 0.15, 0.15]],
    ["Mn", "#be185d", [1, 1, 1, 0.95, 0.8, 0.6, 0.45, 0.35, 0.25, 0.25, 0.25, 0.2, 0.2]], ["B", "#15803d", [0.3, 0.4, 0.55, 0.8, 1, 1, 0.85, 0.55, 0.35, 0.5, 0.7, 0.6, 0.5]],
    ["Cu, Zn", "#b45309", [1, 1, 1, 0.95, 0.85, 0.7, 0.5, 0.35, 0.25, 0.2, 0.2, 0.2, 0.2]], ["Mo", "#4338ca", [0.15, 0.2, 0.3, 0.45, 0.6, 0.75, 0.9, 1, 1, 1, 1, 1, 1]],
    ["Al³⁺ (хорт)", "#991b1b", [1, 0.8, 0.55, 0.25, 0.05, 0, 0, 0, 0, 0, 0, 0, 0]]];
  const PHX = NUT[0][2].map((_, q) => 4 + q / 2), avail = (q, p) => ipl(PHX, NUT[q][2], p);
  const st = { seed: seed0(), cal: 0, cb: "a", calT: 25, calN: 0, n: 0, log: [], smp: [] };
  let tr = null, TR = null, g = null, jcs = null, rows = [], mk = [], trees = null, grass = null, tline = null, ring = null;
  const I0 = 32, NT = LOW ? 50 : 96, NG = LOW ? 40 : 80, disp = { v: 7, to: 7 }, gate = KIT.gate(10);

  /* ---------- үнэн утга (seed) ---------- */
  function truth() {
    const R = rx(hash(st.seed, "ph")), pw = BASE.map((b) => +(b + (R() - 0.5) * 0.5).toFixed(2));
    tr = { pw, d: DEL.map((d) => d + (R() - 0.5) * 0.16), dc: pw.map(() => 0.48 + R() * 0.2), bet: BET.map((b) => b * (0.8 + 0.4 * R())),
      s: 0.925 + 0.065 * R(), off: (R() < 0.5 ? -1 : 1) * (0.14 + 0.3 * R()) };
  }
  const trueOf = (k, s) => (s === "w" ? tr.pw[k] : s === "k" ? tr.pw[k] - tr.d[k] : tr.pw[k] - tr.dc[k]);
  // хэмжигчийн загвар: калибргүй — налалт s, шилжилт off; ATC-гүй — калибровкийн ба хэмжилтийн температурын ялгаа; буферийн мужаас гадна бага шугаман бус алдаа
  function reading(pH, n) {
    const Tc = st.cal ? st.calT : 25, eff = P.atc ? pH : 7 + (pH - 7) * (+P.T + 273.15) / (Tc + 273.15), nz = (rx(hash(st.seed, "nz", n))() - 0.5) * 0.024;
    if (!st.cal) return 7 + (eff - 7) * tr.s + tr.off + nz;
    const [a, b] = CBV[st.cb]; return eff + (eff > b ? 0.045 * (eff - b) : eff < a ? -0.045 * (a - eff) : 0) + nz;
  }
  const lastV = (k, q) => { for (let i = st.log.length - 1; i >= 0; i--) { const r = st.log[i]; if (r[0] === k && r[1] === q) return r[4]; } return null; };
  const lastSmp = (k) => { for (let i = st.smp.length - 1; i >= 0; i--) if (st.smp[i][0] === k) return st.smp[i]; return null; };
  // шохойн тун (т/га): β = 4(7.5 − pHбуф)/(7 − pH), хэрэгцээ β(pHзорилт − pH) смоль(+)/кг × 0.05 × h(см) × ρb × 100/ЦНЧ
  function lime(k, pb, w) { const tg = +P.tgt; if (!(w < tg)) return 0; const beta = 4 * Math.max(0, 7.5 - pb) / Math.max(0.3, 7 - w); return beta * (tg - w) * 0.05 * +P.dep * RHO[k] * 100 / MAT[P.mat][1];
    }
  const limeTrue = (k) => (tr.pw[k] >= +P.tgt ? 0 : tr.bet[k] * (+P.tgt - tr.pw[k]) * 0.05 * +P.dep * RHO[k] * 100 / MAT[P.mat][1]);
  const dTxt = (k) => { const w = lastV(k, 0), q = lastV(k, 1); return w != null && q != null ? nf(w - q, 2) : "—"; };
  const clsTxt = (p) => (p < 4.5 ? "хүчтэй хүчиллэг" : p < 5.5 ? "хүчиллэг" : p < 6.5 ? "сул хүчиллэг" : p <= 7.5 ? "саармаг" : p <= 8.5 ? "шүлтлэг" : "хүчтэй шүлтлэг");

  /* ---------- катенагийн загвар (хөндийг зүүн–баруун чиглэлд эргүүлсэн DEM) ---------- */
  function field() {
    const t = terrain(st.seed, { n: 65, kind: "valley", cell: 30 }); g = grid(65, 65, 0, 30);
    for (let j = 0; j < 65; j++) for (let i = 0; i < 65; i++) g.a[j * 65 + i] = t.a[i * 65 + j];
    jcs = new Int16Array(65);
    for (let i = 0; i < 65; i++) { let zm = Infinity; for (let j = 6; j < 59; j++) { const z = g.a[j * 65 + i]; if (z < zm) { zm = z; jcs[i] = j; } } }
    const jc = jcs[I0]; rows = [jc * 0.14, jc * 0.58, jc, jc + (64 - jc) * 0.3, jc + (64 - jc) * 0.6, jc + (64 - jc) * 0.9].map((v) => Math.round(v));
    const zs = gstats(g), ST = [182, 172, 104], MD = [104, 152, 72], FO = [52, 92, 52];
    const col = (z, i, j) => { const d = j - jcs[i], e = clamp((z - zs.min) / ((zs.max - zs.min) || 1), 0, 1), f = 0.86 + 0.28 * e;
      const c = d <= -3 ? ST : d < 0 ? ST.map((v, q) => lerp(v, MD[q], (d + 3) / 3)) : d < 3 ? MD.map((v, q) => lerp(v, FO[q], d / 3)) : FO; return [c[0] * f, c[1] * f, c[2] * f]; };
    if (!TR) {
      TR = G.terrain(g, { size: 5.4, hx: 1.6, at: [-5.0, 0, -0.75], color: col, pick: onPick, tag: "Катенагийн загвар — дарж дээж авах цэг сонгоно" }); TR.g.updateMatrixWorld(true);
        // c2w эхний рендерээс өмнө
      mk = rows.map(() => TR.mark(0, 0, "#94a3b8", 0.9)); trees = G.trees(NT, { kind: "larch", scale: 0.3 }); grass = G.trees(NG, { kind: "grass", scale: 0.55 });
    } else { TR.set(g, { rebase: true }); TR.recolor(col); }
    const R = rx(hash(st.seed, "veg"));
    for (let n = 0; n < NT; n++) { let i = 0, j = 0, q = 0; do { i = 1 + R() * 62; j = 1 + R() * 62; q++; } while (j < jcs[Math.round(i)] + 3 && q < 40);
      const p = TR.c2w(i, j, 0); trees.set(n, p.x, p.y, p.z, 0.7 + 0.6 * R(), (R() - 0.5) * 0.4); }
    for (let n = 0; n < NG; n++) { let i = 0, j = 0, q = 0; do { i = 1 + R() * 62; j = 1 + R() * 62; q++; } while (j > jcs[Math.round(i)] - 1 && q < 40);
      const p = TR.c2w(i, j, 0); grass.set(n, p.x, p.y, p.z, 0.6 + 0.6 * R(), 0.3 + 0.4 * R()); }
    rows.forEach((j, k) => TR.place(mk[k], I0, j)); const pts = []; for (let j = rows[0]; j <= rows[5]; j++) pts.push([I0, j]);
    if (tline) tline.set(pts); else tline = TR.line(pts, "#f8fafc", { max: 64 });
  }
  function onPick(i, j) { let b = 0; rows.forEach((r, k) => { if (Math.abs(r - j) < Math.abs(rows[b] - j)) b = k; }); X.setParam("pt", b); sel(); X.step(1); }

  /* ---------- ширээний багаж ---------- */
  const SX = 0.6, SZ = -1.0, RA = 1.35, AY = 2.05, UPY = 0.18, DNY = -0.42;
  const meter = dev(X, { x: -0.95, z: -1.95, w: 2.0, h: 1.0, d: 1.4, label: "pH / мВ", tag: "pH-метр (мВ ↔ pH, температурын нөхцөл ATC)", knobs: [[-0.7, 0.3], [0.7, 0.3]] });
  K.put(K.sculpt("gslb-stand", (s) => s.rbox(1.0, 0.1, 0.8, 0.04, 0, 0, 0, "#334155").cyl(0.045, 0.045, AY + 0.25, 0, 0.08, 0, "#cbd5e1", { m: 1 })), SX, 0, SZ);
  const arm = new T.Group(); X.add(arm, SX, AY, SZ); arm.rotation.y = TH.w;
  arm.add(K.sculpt("gslb-arm", (s) => s.box(0.16, 0.14, 0.16, 0, -0.07, 0, "#475569").box(RA, 0.06, 0.08, RA / 2, -0.03, 0, "#94a3b8", { m: 1 }).box(0.16, 0.16, 0.18, RA, -0.08, 0, "#475569")));
  const el = K.sculpt("gslb-el", (s) => s.cyl(0.05, 0.05, 0.95, 0, -1.25, 0, "#e0f2fe").cyl(0.065, 0.065, 0.36, 0, -0.32, 0, "#1e293b").sph(0.052, 0, -1.25, 0, "#93c5fd")
    .cyl(0.018, 0.018, 0.5, 0, 0.04, 0, "#111827").cyl(0.02, 0.02, 0.6, 0.1, -1.2, 0, "#94a3b8", { m: 1 }));
  el.position.set(RA, UPY, 0); arm.add(el); X.tag(el, "Комбинацлагдсан шилэн электрод + температурын мэдрэгч (ATC)");
  X.wire([-0.55, 0.9, -2.55], [SX, AY + 0.3, SZ], "#111827", { sag: 0.45, r: 0.024 });
  const bk = SK.map((s) => { const v = X.vessel("beaker", { r: 0.27, h: 0.78, color: SUS[0], level: 0.6, op: 0.95 }), th = TH[s]; X.add(v.g, SX + RA * Math.cos(th), 0, SZ - RA * Math.sin(th));
    const t = K.text(SN[s], { h: 0.12, size: 44, color: "#0f172a", bg: "#f8fafc" }); t.position.set(0, 0.2, 0.285); v.g.add(t); X.tag(v.glass, `Суспенз: хөрс + ${SN[s]} (1 : 2.5), 1 цаг сэгсэрсэн`);
      return v; });
  const cup = X.vessel("beaker", { r: 0.22, h: 0.6, color: "#fde68a", level: 0.6, op: 0.7 }); X.add(cup.g, SX + RA * Math.cos(TH.cal), 0, SZ - RA * Math.sin(TH.cal)); X.tag(cup.glass,
    "Калибровкийн буферийн аяга");
  [["pH 4.01", "#b91c1c", -1.75], ["pH 6.86", "#ca8a04", -1.15], ["pH 9.18", "#1d4ed8", -0.55]].forEach(([t, c, x]) => { const b = X.bottle({ label: t, color: c, r: 0.22, h: 0.72 }); X.add(b, x, 0, 0.55);
    X.tag(b.children[0], `Буферийн уусмал ${t} (25 °C)`); });
  K.put(K.sculpt("gslb-wash", (s) => s.cyl(0.19, 0.21, 0.62, 0, 0, 0, "#e0f2fe").cone(0.12, 0.2, 0, 0.62, 0, "#e0f2fe").rod([0, 0.78, 0], [0.26, 0.9, 0], 0.016, "#bae6fd")), 0.35, 0, 0.75);
  const tray = K.sculpt("gslb-cups", (s) => { s.rbox(3.1, 0.06, 0.72, 0.03, 0, 0, 0, "#cbd5e1"); for (let k = 0; k < 6; k++) s.cyl(0.2, 0.17, 0.3, -1.25 + k * 0.5, 0.06, 0, "#f1f5f9").cyl(0.175, 0.175,
    0.02, -1.25 + k * 0.5, 0.33, 0, SUS[k]); });
  K.put(tray, 1.95, 0, 1.55); X.tag(tray, "Катенагийн 6 цэгийн хөрсний дээж (агаарт хатаасан, 2 мм шигшсэн)");
  ring = new T.Mesh(K.geo("gslb-ring", () => new T.TorusGeometry(0.25, 0.028, 8, 30)), K.lit("#22c55e")); ring.rotation.x = -Math.PI / 2; X.add(ring, 0, 0.42, 1.55);
  const bd = board(G, { at: [5.25, 0, -2.0], w: 5.2, ry: -0.38, title: "Хөрсний pH — самбар" });
  K.label("pH-метр", [-0.95, 1.3, -1.95]); K.label("Катена: өвөр ↔ ар энгэр", [-5.0, 2.3, -0.75], { wide: true }); K.label("Буферийн уусмал", [-1.15, 1.0, 0.75], { wide: true });

  /* ---------- хөдөлгөөн, дэлгэц ---------- */
  function moveTo(key, dip, done) {
    const a0 = arm.rotation.y, th = TH[key], y0 = el.position.y;
    K.tween(0.28, (t) => { el.position.y = lerp(y0, UPY, t); }, () => K.tween(0.45, (t) => { arm.rotation.y = lerp(a0, th, t); },
      () => K.tween(0.32, (t) => { el.position.y = lerp(UPY, dip ? DNY : UPY, t); }, done, "el"), "arm"), "el");
  }
  function screen() {
    lcd(meter.scr, nf(disp.v, 2), "pH", `${nf(+P.T, 1)} °C · ${P.atc ? "ATC" : "гар"}`, st.cal ? `налалт ${nf(tr.s * 100, 1)} %` : "калибргүй", st.cal ? (tr.s < 0.95 ? "#fde047" : "#86efac") : "#fca5a5");
  }
  function sel() {
    const k = +P.pt; bk.forEach((v) => v.setColor(SUS[k], 0.95)); ring.position.x = 1.95 - 1.25 + k * 0.5;
    mk.forEach((m, q) => m.scale.setScalar(q === k ? 1.45 : 1)); drawBoard();
  }
  function marks() { mk.forEach((m, k) => { const v = lastV(k, 0), c = pHcol(v ?? NaN); m.head.material = X.mat(c, { e: c, ei: 0.28 }); }); }
  function plotAll() { SK.forEach((s, q) => { const pts = []; for (let k = 0; k < 6; k++) { const v = lastV(k, q); if (v != null) pts.push([k + 1, v]); } X.plotSet(q, pts); }); }

  /* ---------- самбар ---------- */
  function drawTruog(c, W, H) {
    const k = +P.pt, w = lastV(k, 0); bhead(c, W, H, "Тэжээлийн бодисын шингэх чанар ба pH (Труог, ойролцоо)", "Ногоон бүс — ихэнх таримлын тохиромжтой pH 6.0–7.0");
    const x0 = 196, x1 = W - 34, y0 = 92, rh = (H - y0 - 96) / NUT.length, px = (p) => x0 + (p - 4) / 6 * (x1 - x0);
    c.fillStyle = "rgba(34,197,94,.14)"; c.fillRect(px(6), y0 - 6, px(7) - px(6), rh * NUT.length + 12);
    NUT.forEach(([nm, col, a], q) => { const yc = y0 + rh * (q + 0.5); tx(c, nm, 22, yc, { s: 23, w: 800, c: "#334155", max: x0 - 30 });
      c.beginPath(); for (let i = 0; i < a.length; i++) c.lineTo(px(PHX[i]), yc - a[i] * rh * 0.42); for (let i = a.length - 1; i >= 0; i--) c.lineTo(px(PHX[i]), yc + a[i] * rh * 0.42);
      c.closePath(); c.fillStyle = col; c.globalAlpha = 0.85; c.fill(); c.globalAlpha = 1; });
    c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, H - 90); c.lineTo(x1, H - 90); c.stroke();
    for (let p = 4; p <= 10; p++) { tx(c, String(p), px(p), H - 70, { s: 22, a: "center", c: "#475569" }); c.beginPath(); c.moveTo(px(p), H - 96); c.lineTo(px(p), H - 86); c.stroke(); }
    tx(c, "pH", x1, H - 70, { s: 22, a: "right", c: "#1e3a8a", w: 800 });
    if (w != null) vmark(c, px(clamp(w, 4, 10)), y0 + 4, H - 92, "#0f172a", `цэг ${k + 1}: ${nf(w, 2)}`);
  }
  function drawCat(c, W, H) {
    bhead(c, W, H, "Катена: хойд (өвөр энгэр) → өмнөд (ар энгэр)", "Цэнхэр — pH(H₂O), улаан — pH(KCl); тойргийн өнгө — pH(H₂O)");
    const x0 = 70, x1 = W - 70, yb = H - 70, yt = 250, zz = []; for (let j = 0; j < 65; j++) zz.push(g.a[j * 65 + I0]);
    const zn = Math.min(...zz), zx = Math.max(...zz), px = (j) => x0 + j / 64 * (x1 - x0), py = (z) => yb - (z - zn) / ((zx - zn) || 1) * (yb - yt), jc = jcs[I0];
    c.beginPath(); c.moveTo(px(0), yb + 30); zz.forEach((z, j) => c.lineTo(px(j), py(z))); c.lineTo(px(64), yb + 30); c.closePath(); c.fillStyle = "#8b6b4f"; c.fill();
    c.lineWidth = 7; for (let j = 1; j < 65; j++) { c.strokeStyle = j < jc - 2 ? "#b5ad66" : j > jc + 2 ? "#3f6b3a" : "#6fa04a"; c.beginPath(); c.moveTo(px(j - 1), py(zz[j - 1])); c.lineTo(px(j),
      py(zz[j])); c.stroke(); }
    for (let j = jc + 4; j < 64; j += 3) { const x = px(j), y = py(zz[j]); c.fillStyle = "#2f5d34"; c.beginPath(); c.moveTo(x, y - 46); c.lineTo(x - 13, y - 6); c.lineTo(x + 13, y - 6); c.closePath();
      c.fill(); }
    rows.forEach((j, k) => { const x = px(j), y = py(zz[j]), w = lastV(k, 0), q = lastV(k, 1), on = k === +P.pt;
      c.strokeStyle = "#cbd5e1"; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(x, 162); c.lineTo(x, y - 18); c.stroke(); c.setLineDash([]);
      c.beginPath(); c.arc(x, y, on ? 20 : 15, 0, Math.PI * 2); c.fillStyle = pHcol(w ?? NaN); c.fill(); c.lineWidth = on ? 5 : 3; c.strokeStyle = "#0f172a"; c.stroke();
      tx(c, String(k + 1), x, y + 1, { s: 20, a: "center", c: "#0f172a", w: 800 });
      tx(c, w == null ? "—" : nf(w, 2), x, 104, { s: 26, a: "center", c: "#1d4ed8", w: 800 }); tx(c, q == null ? "—" : nf(q, 2), x, 138, { s: 24, a: "center", c: "#dc2626", w: 800 }); });
  }
  function drawBoard() { if (!tr || !g) return; const c = bd.ctx; if (P.brd === "cat") drawCat(c, bd.cw, bd.ch); else drawTruog(c, bd.cw, bd.ch); bd.dirty(); }

  /* ---------- үйлдэл ---------- */
  function calibrate() {
    st.cal = 1; st.cb = P.cb; st.calT = +P.T; st.calN++; const [a, b] = CBV[st.cb]; cup.setColor(st.cb === "a" ? "#fca5a5" : "#93c5fd", 0.7);
    disp.to = a; moveTo("cal", true, () => K.tween(0.9, () => {}, () => { disp.to = b; }, "cal2"));
    X.note(`Калибровк (${a} ба ${b}, ${nf(st.calT, 0)} °C): налалт ${nf(tr.s * 100, 1)} %, E₀ = ${nf(-tr.off * 59.16, 0)} мВ` + (tr.s < 0.95 ? " — налалт < 95 %: электродыг цэвэрлэх/солих" : ""),
      tr.s < 0.95);
    X.step(0); screen();
  }
  function measure() {
    const k = +P.pt, s = P.sol, v = +reading(trueOf(k, s), st.n++).toFixed(2), cb = st.cal ? (st.cb === "a" ? 1 : 2) : 0;
    st.log.push([k, SK.indexOf(s), +P.T, P.atc ? 1 : 0, v, cb, st.cal ? st.calT : 25]); if (st.log.length > 80) st.log.shift();
    disp.to = v; moveTo(s, true); X.row([PS[k], SN[s], nf(+P.T, 0), P.atc ? "тийм" : "үгүй", st.cal ? "тийм" : "үгүй", nf(v, 2), dTxt(k)]);
    X.note(`${PS[k]}: pH(${SN[s]}) = ${nf(v, 2)}` + (st.cal ? "" : " — калибргүй хэмжигч!"), !st.cal);
    marks(); plotAll(); drawBoard(); X.step(s === "w" ? 1 : 2); if (new Set(st.log.filter((r) => r[1] === 0).map((r) => r[0])).size >= 6) X.step(3);
  }
  function buffer() {
    const k = +P.pt, w = lastV(k, 0); if (w == null) { X.note("Эхлээд энэ цэгийн H₂O-ийн pH-ийг хэмжинэ үү", true); return; }
    const Ha = tr.bet[k] * Math.max(0, 7 - tr.pw[k]), pb = clamp(7.5 - Ha / 4, 4.0, 7.5), v = +reading(pb, 5000 + st.n++).toFixed(2);
    st.smp.push([k, v, w]); if (st.smp.length > 30) st.smp.shift(); disp.to = v; moveTo("w", true); const Lm = lime(k, v, w);
    X.row([PS[k], "SMP буфер", nf(+P.T, 0), P.atc ? "тийм" : "үгүй", st.cal ? "тийм" : "үгүй", nf(v, 2), Lm > 0 ? `${nf(Lm, 1)} т/га` : "шаардлагагүй"]);
    X.note(Lm > 0 ? `Буфер pH ${nf(v, 2)} → ${MAT[P.mat][0]}: ${nf(Lm, 1)} т/га (0–${P.dep} см, pH ${nf(+P.tgt, 1)} хүртэл)` : `Буфер pH ${nf(v, 2)} — шохойжуулах шаардлагагүй`);
    X.step(4); drawBoard();
  }
  function score() {
    const Lg = st.log, cal = Lg.filter((r) => r[5]), wPts = new Set(Lg.filter((r) => r[1] === 0).map((r) => r[0]));
    const both = [0, 1, 2, 3, 4, 5].filter((k) => lastV(k, 0) != null && lastV(k, 1) != null);
    const errs = cal.filter((r) => r[1] === 0).map((r) => Math.abs(r[4] - tr.pw[r[0]])), mae = errs.length ? sum(errs) / errs.length : NaN;
    const acid = st.smp.filter((s) => tr.pw[s[0]] < 6.2), sm = acid[acid.length - 1], Lm = sm ? lime(sm[0], sm[1], sm[2]) : NaN, Lt = sm ? limeTrue(sm[0]) : NaN;
    const atcT = Lg.some((a) => a[3] && Lg.some((b) => !b[3] && b[0] === a[0] && b[1] === a[1] && Math.abs(b[2] - b[6]) >= 8));
    const c1 = st.calN > 0 && cal.length > 0, c2 = both.length >= 3, c3 = wPts.size >= 6, c4 = errs.length >= 3 && mae <= 0.06, c5 = !!sm && Lt > 0 && Math.abs(Lm - Lt) / Lt <= 0.15, c6 = atcT;
    const sc = (c1 ? 15 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0) + (c6 ? 15 : 0);
    const dl = both.map((k) => `${k + 1}: ${nf(lastV(k, 0) - lastV(k, 1), 2)}`).join(", ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Электродыг калибровк хийж, дараа нь хэмжсэн (15)${st.calN ? ` — налалт ${nf(tr.s * 100, 1)} %` : ""}<br>` +
      `${ok(c2)} H₂O ба KCl-ээр ${both.length} цэгт хэмжсэн (≥ 3, 20)${dl ? ` — ΔpH ${dl} (лавлах 0.5–1.0; карбонаттай хөрсөнд бага)` : ""}<br>` +
      `${ok(c3)} Катенагийн ${wPts.size}/6 цэгийн pH(H₂O)-ийг хэмжсэн (15)<br>${ok(c4)} Калибровктой хэмжилтийн дундаж алдаа ${nf(mae, 3)} (≤ 0.06, 15)<br>` +
      `${ok(c5)} Хүчиллэг цэгийн шохойн тун: ${nf(Lm, 2)} т/га, жинхэнэ ${nf(Lt, 2)} т/га (±15 %, 20)<br>${ok(c6)} ATC-тэй ба ATC-гүй (калибровкоос ≥ 8 °C ялгаатай) хэмжиж харьцуулсан (15)<br>` +
      `Лавлах: pH 6.0–7.0-д N, P, K, S хамгийн сайн шингэнэ; ` +
      `pH < 5.0 — Al³⁺ хорт, P Fe/Al-тай холбогдоно; pH > 8.0 — P, Fe, Mn, Zn-ийн дутагдал. Өвөр энгэр ${nf(tr.pw[0], 1)}, ар энгэр ${nf(tr.pw[5], 1)} (сургалтын утга).`);
    X.step(5);
  }
  return {
    title: "Хөрсний pH: калибровк, H₂O ба KCl суспенз, катена, шохойжуулалт",
    goal: "pH-метрийг <b>буферийн уусмалаар калибровк</b> хийж, уулын хөндийн <b>катенагийн 6 цэгийн</b> (өвөр ↔ ар энгэр) хөрсийг <b>H₂O, 1 М KCl, 0.01 М CaCl₂</b>-ын суспензээр хэмжих; " +
      "идэвхтэй ба солилцох хүчиллэгийн ялгаа (ΔpH), температурын нөхцлийн (ATC) нөлөөг тогтоох; хүчиллэг хөрсөнд <b>буферийн аргаар шохойн тун</b>-г тооцож, pH-ээс " +
      "<b>тэжээлийн бодисын шингэх чанар</b> хэрхэн хамаарахыг унших.",
    kit: ["pH-метр, комбинацлагдсан шилэн электрод, ATC мэдрэгч", "Буферийн уусмал pH 4.01, 6.86, 9.18", "Суспенз 1 : 2.5 — H₂O, 1 М KCl, 0.01 М CaCl₂", "Катенагийн 6 цэгийн хөрсний дээж",
      "Буферийн уусмал (SMP төст, pH 7.5)", "Шохойн материал: CaCO₃, доломит, Ca(OH)₂, CaO"],
    theory: "<b>pH = −lg a(H⁺).</b> Шилэн электрод: E = E₀ − S·pH, Нернстийн налалт S = 2.303RT/F = 59.16 мВ/pH (25 °C) = 0.1984·T(K). Хоёр буферээр E₀, S-ийг тогтооно; налалт 95–102 % бол хэвийн. " +
      "ATC-гүй үед калибровк ба хэмжилтийн температур ялгаатай бол алдаа = (pH − 7)·(T/T<sub>калибр</sub> − 1).<br>" +
      "<b>Идэвхтэй хүчиллэг</b> — pH(H₂O). <b>Солилцох хүчиллэг</b> — K⁺ нь шингээх цогцолбороос H⁺, Al³⁺-ийг шахаж гаргадаг тул " +
      "pH(KCl) нь pH(H₂O)-аас 0.5–1.0-аар бага; 0.01 М CaCl₂ ≈ 0.5–0.7-оор бага (давсны нөлөөг тэгшилнэ).<br>" +
      "<b>Ангилал:</b> < 4.5 хүчтэй хүчиллэг · 4.5–5.5 хүчиллэг · 5.5–6.5 сул хүчиллэг · 6.5–7.5 саармаг · 7.5–8.5 шүлтлэг · > 8.5 хүчтэй шүлтлэг (Na₂CO₃).<br>" +
      "<b>Шохойн тун</b> (буферийн арга, сургалтын шугаман тохируулга): H<sub>a</sub> = 4(7.5 − pH<sub>буф</sub>) смоль(+)/кг, β = H<sub>a</sub>/(7 − pH), " +
      "CaCO₃ (т/га) = β(pH<sub>зорилт</sub> − pH)·0.05·h(см)·ρ<sub>b</sub>; " +
      "материалын тун = CaCO₃ × 100/ЦНЧ (саармагжуулах чадвар: CaCO₃ 100, доломит 109, Ca(OH)₂ 135, CaO 179 %).<br>" +
      "<b>Катена:</b> Монголын уулархаг нутагт ар (хойд) энгэрт ой, хүчиллэг ойн саарал хөрс; өвөр (өмнөд) энгэрт хээр, карбонаттай хүрэн хөрс. Утгууд — сургалтын утга (ойролцоо).",
    safety: "KCl, CaCl₂-ын уусмал нүдэнд орвол 15 мин усаар угаана. Электродын шилэн бөмбөлгийг арчиж үрэхгүй — нэрмэл усаар зайлж, 3 М KCl-д хадгална. " +
      "Шохой (ялангуяа CaO, Ca(OH)₂) арьс, нүд түлэнхийлнэ — бээлий, нүдний шил, тоосны амны хаалт зүүнэ. Хээрт эгц, нойтон налуу дээр болгоомжтой; ойд хачигнаас хамгаалах хувцас өмсөнө.",
    steps: ["pH-метрийг хоёр буфероор калибровк хийж, электродын налалтыг (95–102 %) шалгана.", "Катенагийн цэгийг сонгож (эсвэл загвар дээр дарж) H₂O суспензийн pH-ийг хэмжинэ.",
      "Ижил цэгийг 1 М KCl ба 0.01 М CaCl₂-оор хэмжиж ΔpH-ийг харьцуулна.", "6 цэгийг бүгдийг хэмжиж, катенагийн самбар ба Труогийн диаграмаар өвөр, ар энгэрийг харьцуулна.",
      "Хүчиллэг цэгт буферийн pH хэмжиж шохойн тунг тооцно; ATC-гүй, өөр температурт хэмжиж алдааг харна.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "pt", n: "Катенагийн цэг", opts: PN.map((t, k) => [k, `${k + 1}. ${t}`]), v: 4 },
      { k: "sol", n: "Суспенз (1 : 2.5)", opts: SK.map((s) => [s, SN[s]]), v: "w" },
      { k: "cb", n: "Калибровкийн буфер", opts: [["a", "pH 4.01 ба 6.86 (хүчиллэг хөрсөнд)"], ["b", "pH 6.86 ба 9.18 (шүлтлэг хөрсөнд)"]], v: "a" },
      { k: "T", n: "Суспензийн температур", u: "°C", min: 5, max: 35, step: 1, v: 22 },
      { k: "atc", n: "Температурын автомат нөхцөл (ATC)", bool: true, v: true },
      { k: "tgt", n: "Зорилтот pH", min: 5.5, max: 7, step: 0.1, v: 6.5 },
      { k: "dep", n: "Шохой холих гүн", u: "см", min: 10, max: 30, step: 5, v: 20 },
      { k: "mat", n: "Шохойн материал", opts: Object.keys(MAT).map((q) => [q, `${MAT[q][0]} (${MAT[q][1]} %)`]), v: "cc" },
      { k: "brd", n: "Самбар", opts: [["truog", "Тэжээлийн шингэх чанар (Труог)"], ["cat", "Катенагийн pH"]], v: "truog" },
    ],
    actions: [{ k: "meas", n: "Хэмжих", icon: "play", pri: true }, { k: "cal", n: "Калибровк", icon: "check" }, { k: "smp", n: "Буфер pH ба шохойн тун", icon: "plus" },
      { k: "new", n: "Шинэ талбай", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Катенагийн цэг (1 — өвөр орой … 6 — ар орой)", y: "pH", type: "both", xr: [1, 6], yr: [3.5, 9], series: [{ n: "H₂O", c: "#2563eb" }, { n: "KCl", c: "#dc2626" }, { n: "CaCl₂",
      c: "#16a34a" }] },
    cols: ["Цэг", "Уусмал", "T, °C", "ATC", "Калибр", "pH", "ΔpH / тун"],
    view: view(K, { w: 17.2, h: 7.6, y: 1.2, ys: 2.3 }),
    reset() { st.seed = seed0(); st.cal = 0; st.cb = "a"; st.calT = 25; st.calN = 0; st.n = 0; st.log = []; st.smp = []; X.clearRows(); X.result(null);
      truth(); field(); K.settle(); arm.rotation.y = TH.w; el.position.y = UPY; disp.v = disp.to = 7; sel(); marks(); plotAll(); screen(); drawBoard(); },
    onParam(k) {
      if (k === "pt") { sel(); X.step(1); } else if (k === "sol") moveTo(P.sol, false); else if (k === "T" || k === "atc") screen();
      else if (k === "cb") { if (st.cal && P.cb !== st.cb) X.note("Буфер солигдсон — калибровкийг дахин хийнэ үү"); } else drawBoard();
    },
    onAction(k) {
      if (k === "meas") measure(); else if (k === "cal") calibrate(); else if (k === "smp") buffer();
      else if (k === "new") { st.seed = seed0(); st.log = []; st.smp = []; truth(); field(); marks(); plotAll(); drawBoard(); X.note("Шинэ талбай (seed) — дээжүүд шинэчлэгдэв"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); const d = disp.to - disp.v;
      if (Math.abs(d) > 0.004) { disp.v += d * (1 - Math.exp(-dt / 0.45)); if (gate(dt)) screen(); } else if (disp.v !== disp.to) { disp.v = disp.to; screen(); }
    },
    read() {
      const k = +P.pt, w = lastV(k, 0), q = lastV(k, 1), sm = lastSmp(k), Lm = sm && w != null ? lime(k, sm[1], w) : NaN, lr = st.log[st.log.length - 1];
      return [["Цэг", PS[k]], ["Сүүлийн заалт", lr ? nf(lr[4], 2) : "—", lr ? `pH (${SN[SK[lr[1]]]})` : ""], ["pH (H₂O)", w == null ? "—" : `${nf(w, 2)} · ${clsTxt(w)}`],
        ["ΔpH = H₂O − KCl", w != null && q != null ? nf(w - q, 2) : "—"], ["Электродын налалт", st.cal ? nf(tr.s * 100, 1) : "—", "%"],
        ["Шохойн тун", sm ? nf(Lm, 1) : "—", "т/га"], ["P-ийн шингэх чанар", w == null ? "—" : nf(avail(1, w) * 100, 0), "%"]];
    },
    busy: () => K.moving > 0 || Math.abs(disp.v - disp.to) > 0.004,
    snap: () => pack({ seed: st.seed, cal: st.cal, cb: st.cb, calT: st.calT, calN: st.calN, n: st.n, log: st.log, smp: st.smp }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.cal = s.cal ? 1 : 0; st.cb = oneOf(s.cb, ["a", "b"], "a"); st.calT = num(s.calT, 0, 40, 25); st.calN = int(s.calN, 0, 1e4, 0); st.n = int(s.n, 0, 1e7, 0);
      st.log = rowsOf(s.log, 80, 7).map((r) => [int(r[0], 0, 5, 0), int(r[1], 0, 2, 0), num(r[2], 0, 40, 20), r[3] ? 1 : 0, num(r[4], 0, 14, 7), int(r[5], 0, 2, 0), num(r[6], 0, 40, 25)]);
      st.smp = rowsOf(s.smp, 30, 3).map((r) => [int(r[0], 0, 5, 0), num(r[1], 0, 14, 7), num(r[2], 0, 14, 7)]);
      if (sd !== st.seed) { st.seed = sd; truth(); field(); }
      K.settle(); const lr = st.log[st.log.length - 1]; arm.rotation.y = lr ? TH[SK[lr[1]]] : TH.w; el.position.y = lr ? DNY : UPY; disp.v = disp.to = lr ? lr[4] : 7;
      sel(); marks(); plotAll(); screen(); drawBoard();
    },
    dispose() {},
  };
};

/* ======================= salt — давсжилт: хөрсний багана, хялгасан өгсөлт, угаалт, гипс; EC₁:₅ → ECe, SAR, ESP, USSL ======================= */
M.salt = (X, K, B, G) => {
  const P = X.p, SM = K.small, NL = 10;
  // [нэр, ECe/EC₁:₅ коэф. M (Славич, Петтерсон 1993, ойролцоо), ханасан чийг θs, CEC смоль(+)/кг, ρb т/м³, өнгө] — сургалтын утга
  const TEX = { ls: ["Элсэнцэр", 17, 0.38, 6, 1.55, "#b08d62"], sl: ["Хөнгөн шавранцар", 13.8, 0.41, 10, 1.5, "#9a7a55"], l: ["Дунд шавранцар", 9.5, 0.45, 16, 1.42, "#8a6a4a"],
    cl: ["Хүнд шавранцар", 8.6, 0.48, 22, 1.36, "#7a5c40"], c: ["Шавар", 7.5, 0.52, 30, 1.3, "#6b4f37"] };
  const IW = { river: ["Голын ус (EC 0.35, SAR 1.2)", 0.35, 1.2], well: ["Худгийн ус (EC 1.8, SAR 5)", 1.8, 5] };
  const PR = ["Ууршилт + хялгасан өгсөлт", "Угаалт", "Гипс + угаалт"], PRK = ["evap", "leach", "gyp"];
  const CLN = ["Хэвийн", "Давсархаг (шорвог)", "Натрижсан (мараа)", "Давсархаг-натрижсан"], CLC = ["#16a34a", "#ca8a04", "#7c3aed", "#dc2626"];
  const st = { seed: seed0(), tex: "l", day: 0, na: [], ca: [], xn: [], gyp: 0, lea: 0, drn: 0, run: null, runs: [], log: [], prof: [], n: 0 };
  let gw = [0, 0];
  const split = (ec, sar) => { const tot = ec * 10, x = (-sar + Math.sqrt(sar * sar + 8 * tot)) / 4; return [sar * x, 2 * x * x]; }; // EC, SAR → [Na, Ca+Mg] мэкв/л
  const SARf = (na, ca) => na / Math.sqrt(Math.max(0.05, ca) / 2);
  const ESPeq = (sar) => { const e = Math.max(0, -0.0126 + 0.01475 * sar); return 100 * e / (1 + e); }; // USSL (1954)
  const ECe = (k) => (st.na[k] + st.ca[k]) / 10, ESP = (k) => clamp(st.xn[k] / TEX[st.tex][3] * 100, 0, 100);
  const pHs = (esp, ec) => clamp(7.35 + 0.045 * esp - 0.03 * ec, 6.8, 10.3);
  const clsOf = (ec, esp) => (ec >= 4 ? (esp >= 15 ? 3 : 1) : esp >= 15 ? 2 : 0);
  const degTxt = (ec) => (ec < 2 ? "давсжаагүй" : ec < 4 ? "маш сул" : ec < 8 ? "сул" : ec < 16 ? "дунд" : "хүчтэй");
  const perm = () => (ESP(0) > 15 && ECe(0) < 4 ? clamp(1 - (ESP(0) - 15) / 35, 0.25, 1) : 1);
  const evapQ = () => +P.ev * Math.exp(-(+P.gw - 0.6) / 0.55);
  const lastPr = () => (st.runs.length ? st.runs[st.runs.length - 1][0] : -1);
  function init() {
    const R = rx(hash(st.seed, "salt")), cec = TEX[st.tex][3]; gw = split(6 + 6 * R(), 10 + 14 * R()); const ec0 = 0.8 + 1.4 * R(), sar0 = 2 + 5 * R();
    for (let k = 0; k < NL; k++) { const [na, ca] = split(ec0 * (0.8 + 0.05 * k + 0.1 * R()), sar0 * (0.9 + 0.2 * R())); st.na[k] = na; st.ca[k] = ca; st.xn[k] = ESPeq(SARf(na, ca)) * cec / 100; }
    st.day = 0; st.gyp = 0; st.lea = 0; st.drn = 0; st.run = null;
  }
  /* ---------- нэг хоногийн алхам: урсгал (мм/хоног) + солилцоо ---------- */
  function day() {
    const r = st.run, [, , th, cec, rho] = TEX[st.tex], W = th * 100, F = 10 * rho / th, na = st.na, ca = st.ca, q = r.pr === 0 ? r.qe : r.qd * perm();
    const n = Math.max(1, Math.ceil(q / (0.45 * W))), f = q / n / W, iw = split(IW[P.iw][1], IW[P.iw][2]);
    for (let s = 0; s < n; s++) {
      if (r.pr === 0) {
        for (let k = 0; k < NL; k++) { const bn = k < NL - 1 ? na[k + 1] : gw[0], bc = k < NL - 1 ? ca[k + 1] : gw[1]; na[k] += f * bn - (k ? f * na[k] : 0); ca[k] += f * bc - (k ? f * ca[k] : 0); }
        if (ca[0] > 60) ca[0] = 60; // CaCO₃, гипс тунадасжина → SAR өснө
        const t0 = na[0] + ca[0]; if (t0 > 700) { na[0] *= 700 / t0; ca[0] *= 700 / t0; } // давс (NaCl, Na₂SO₄) хөрсний гадаргад хуурдас болно
      } else {
        st.lea = (na[NL - 1] + ca[NL - 1]) / 10; st.drn += f * W;
        for (let k = NL - 1; k >= 0; k--) { const an = k ? na[k - 1] : iw[0], ac = k ? ca[k - 1] : iw[1]; na[k] += f * (an - na[k]); ca[k] += f * (ac - ca[k]); }
        if (r.pr === 2 && st.gyp > 0) for (let k = 0; k < 2; k++) { const d = Math.min(st.gyp / W, Math.max(0, 30 - ca[k])); ca[k] += d; st.gyp -= d * W; }
      }
    }
    for (let k = 0; k < NL; k++) { const tg = ESPeq(SARf(na[k], ca[k])) * cec / 100; let dX = (tg - st.xn[k]) * 0.2;
      dX = dX > 0 ? Math.min(dX, Math.max(0, na[k] - 0.1) / F) : Math.max(dX, -Math.max(0, ca[k] - 0.3) / F); st.xn[k] += dX; na[k] -= dX * F; ca[k] += dX * F; }
    st.day++;
  }

  /* ---------- 3D: багана, гүний ус, дэнлүү, EC-метр ---------- */
  const CX = -4.3, CZ = -0.7, Y0 = 0.86, LH = 0.26, CR = 0.6;
  K.put(K.sculpt("gslb-tank", (s) => s.rbox(1.9, 0.08, 1.3, 0.03, 0, 0, 0, "#334155").box(1.7, 0.04, 1.1, 0, Y0 - 0.06, 0, "#64748b", { m: 1 })), CX, 0, CZ);
  const tank = X.box(1.7, 0.74, 1.1, X.glass()); X.add(tank, CX, 0.08, CZ); X.tag(tank, "Гүний усны сав (Мариоттын түвшин тогтоогч)");
  const gwm = new T.Mesh(K.boxGeo(), K.own("#3b82f6", { op: 0.62 })); X.add(gwm, CX, 0.1, CZ); gwm.scale.set(1.62, 0.4, 1.02);
  const col = X.cyl(CR, CR, NL * LH + 0.4, X.glass(), { open: true, seg: 40 }); X.add(col, CX, Y0, CZ); X.tag(col, "Хөрсний багана (лизиметр), 0–100 см, 10 давхарга");
  const lay = K.inst(K.geo("gslb-disc", () => new T.CylinderGeometry(1, 1, 1, 30).translate(0, 0.5, 0)), NL + 2, { r: 0.9 });
  for (let k = 0; k < NL; k++) lay.set(k, CX, Y0 + (NL - 1 - k) * LH, CZ, CR - 0.04, LH, CR - 0.04);
  K.put(K.sculpt("gslb-taps", (s) => { for (let k = 0; k < NL; k++) { const y = Y0 + (NL - 1 - k) * LH + LH / 2; s.cyl(0.035, 0.035, 0.22, 0, y, CR - 0.02, "#e2e8f0", { rx: Math.PI / 2 }).box(0.08, 0.05,
    0.05, 0, y - 0.025, CR + 0.2, "#dc2626"); } }), CX, 0, CZ);
  [["0", NL], ["50", NL / 2], ["100 см", 0]].forEach(([t, k]) => { const m = K.text(t, { h: 0.15, size: 44, color: "#f8fafc", bg: "#1e293b" }); m.position.set(CX - CR - 0.32, Y0 + k * LH, CZ + 0.1);
    X.g.add(m); });
  const YT = Y0 + NL * LH, bulbM = K.own("#fde68a", { e: "#fb923c", ei: 0.05 });
  K.put(K.sculpt("gslb-lamp", (s) => s.cyl(0.04, 0.04, YT + 1.05, -1.05, 0, -0.45, "#94a3b8", { m: 1 }).rod([-1.05, YT + 1.0, -0.45], [-0.32, YT + 1.0, 0], 0.025, "#94a3b8", { m: 1 })
    .cyl(0.035, 0.035, 0.2, -0.32, YT + 0.82, 0, "#64748b").cone(0.36, 0.3, -0.32, YT + 0.52, 0, "#475569", { rz: -0.3 })), CX, 0, CZ);
  const bulb = new T.Mesh(K.ballGeo(), bulbM); bulb.scale.setScalar(0.17); X.add(bulb, CX - 0.3, YT + 0.6, CZ); X.tag(bulb, "Инфраулаан дэнлүү — ууршилтын эрчим");
  const pond = new T.Mesh(K.geo("gslb-disc", null), K.own("#38bdf8", { op: 0.6 })); X.add(pond, CX, YT, CZ); pond.scale.set(CR - 0.05, 0.001, CR - 0.05); pond.visible = false;
  // дусаагч юүлүүр (угаалгын ус) — тулгууртай
  K.put(K.sculpt("gslb-fst", (s) => s.cyl(0.04, 0.04, YT + 1.3, 0.95, 0, -0.45, "#94a3b8", { m: 1 }).rod([0.95, YT + 1.25, -0.45], [0.2, YT + 1.25, 0.02], 0.025, "#94a3b8", { m: 1 })
    .tor(0.09, 0.02, 0.2, YT + 1.25, 0.02, "#64748b", { rx: Math.PI / 2 })), CX, 0, CZ);
  const FP = [[0.02, 0], [0.02, 0.22], [0.05, 0.3], [0.26, 0.55], [0.28, 0.74], [0.17, 0.9], [0.07, 0.96], [0.07, 1.06]];
  const fun = X.lathe(FP, X.glass()); X.add(fun, CX + 0.2, YT + 0.42, CZ + 0.02); X.tag(fun, "Дусаагч юүлүүр — угаалгын ус");
  const funW = X.lathe(FP.slice(0, 6).map(([r, y]) => [Math.max(0.005, r - 0.02), y]), K.own("#7dd3fc", { op: 0.62 })); X.add(funW, CX + 0.2, YT + 0.42, CZ + 0.02);
  X.g.add(X.tube([[CX + CR - 0.02, Y0 + 0.08, CZ + 0.2], [CX + CR + 0.35, Y0 + 0.02, CZ + 0.6], [CX + 1.3, 0.92, CZ + 1.15]], 0.03, "#94a3b8"));
  const lea = X.vessel("beaker", { r: 0.33, h: 0.82, color: "#fef3c7", level: 0.05, op: 0.85 }); X.add(lea.g, CX + 1.35, 0, CZ + 1.2); X.tag(lea.glass, "Шүүрүүлсэн ус (дренаж)");
  const dr = drips(G, 14, "#7dd3fc", 0.08);
  const meter = dev(X, { x: -0.7, z: -1.95, w: 2.0, h: 1.0, d: 1.4, label: "EC / TDS", tag: "Цахилгаан дамжуулалт хэмжигч (25 °C-д шилжүүлсэн)", knobs: [[-0.7, 0.3], [0.7, 0.3]] });
  const ext = X.vessel("beaker", { r: 0.3, h: 0.8, color: "#d6c2a3", level: 0.6, op: 0.9 }); X.add(ext.g, 0.75, 0, -1.2); X.tag(ext.glass, "Хөрс : ус = 1 : 5 ханд (1 цаг сэгсэрсэн, шүүсэн)");
  K.put(K.sculpt("gslb-ecst", (s) => s.rbox(0.7, 0.08, 0.6, 0.03, 0, 0, 0, "#334155").cyl(0.035, 0.035, 2.0, -0.25, 0.06, 0, "#cbd5e1", { m: 1 }).box(0.62, 0.05, 0.06, 0.06, 1.95, 0, "#94a3b8", { m: 1 })),
    0.75, 0, -1.65);
  const cell = K.sculpt("gslb-cell", (s) => s.cyl(0.07, 0.07, 1.1, 0, -1.1, 0, "#1e293b").cyl(0.075, 0.075, 0.12, 0, -1.12, 0, "#9ca3af", { m: 1 }).cyl(0.016, 0.016, 0.5, 0, 0, 0, "#111827"));
  X.add(cell, 0.75, 1.92, -1.2); X.tag(cell, "Дамжуулалтын нүд (платин электрод, K = 1 см⁻¹)"); X.wire([-0.3, 0.9, -2.6], [0.75, 2.35, -1.2], "#111827", { sag: 0.4, r: 0.022 });
  const vial = K.inst(K.geo("gslb-vial", () => new T.CylinderGeometry(0.12, 0.12, 0.42, 16).translate(0, 0.21, 0)), NL, { r: 0.5 });
  K.put(K.sculpt("gslb-vrack", (s) => s.rbox(3.0, 0.08, 0.5, 0.03, 0, 0, 0, "#cbd5e1").rbox(3.0, 0.05, 0.5, 0.02, 0, 0.26, 0, "#e2e8f0")), -0.1, 0, 1.45);
  for (let k = 0; k < NL; k++) { vial.set(k, -1.45 + k * 0.3, 0.08, 1.45); vial.color(k, "#e2e8f0"); }
  const sack = K.sculpt("gslb-gyp", (s) => s.rbox(0.9, 1.05, 0.55, 0.18, 0, 0, 0, "#e7e5e4").cyl(0.16, 0.22, 0.2, 0, 1.0, 0, "#d6d3d1"));
  K.put(sack, 2.15, 0, 0.75, -0.3); const gt = K.text("Гипс CaSO₄·2H₂O", { h: 0.14, size: 44, color: "#0f172a", bg: "#fafaf9" }); gt.position.set(0, 0.55, 0.285); sack.add(gt); X.tag(sack,
    "Гипс (CaSO₄·2H₂O) — натрижсан хөрсийг сайжруулагч");
  const bd = board(G, { at: [5.0, 0, -1.95], w: 5.6, ry: -0.36, title: "Давсжилтын ангилал — самбар" });
  K.label("Хөрсний багана", [CX, Y0 + NL * LH + 0.5, CZ + 0.7]); K.label("EC-метр", [-0.7, 1.3, -1.95]); K.label("Гүний ус", [CX - 0.5, 0.55, CZ + 0.9], { wide: true });
  K.label("Шүүрүүлсэн ус", [CX + 1.5, 0.95, CZ + 1.2], { wide: true });
  let ecShow = 0; const gate = KIT.gate(10);
  function visual() {
    const base = TEX[st.tex][5];
    for (let k = 0; k < NL; k++) { const e = Math.round(ECe(k) * 2) / 2, sp = Math.round(ESP(k) / 5) * 5; let h = mixc(base, "#f8fafc", clamp(e / 35, 0, 0.82)); if (sp > 15) h = mixc(h, "#1f2937",
      clamp((sp - 15) / 70, 0, 0.4)); lay.color(k, h); }
    const cr = clamp((ECe(0) - 6) / 50, 0, 1) * 0.12; if (cr > 0.003) { lay.set(NL, CX, Y0 + NL * LH, CZ, CR - 0.05, cr, CR - 0.05); lay.color(NL, "#f8fafc"); } else lay.hide(NL);
    const r = st.run, wet = r && r.pr > 0; bulbM.emissiveIntensity = r && r.pr === 0 ? 1.8 : 0.05;
    const pm = perm(); pond.visible = !!wet && pm < 0.95; pond.position.y = Y0 + NL * LH + cr; pond.scale.y = (1 - pm) * 0.25 + 0.01;
    gwm.scale.y = clamp((3.2 - +P.gw) / 2.4, 0.05, 1) * 0.66; lea.setLevel(clamp(st.drn / 500, 0.03, 0.9)); lea.setColor(mixc("#fef9c3", "#fbbf24", clamp(st.lea / 30, 0, 1)), 0.85);
    funW.scale.y = wet ? 0.72 : 1;
  }
  function screen() { lcd(meter.scr, nf(ecShow, 3), "дС/м", "EC₁:₅ · 25 °C", st.run ? `${st.day} хоног` : "бэлэн"); }
  function plotAll() {
    const cur = st.log.filter((r) => r[5] === st.runs.length), by = new Map(); cur.forEach((r) => by.set(r[0], r[1]));
    X.plotSet(0, [...by.keys()].sort((a, b) => a - b).map((k) => [k * 10 + 5, by.get(k)]));
    for (let q = 0; q < 3; q++) { const p = st.prof[q]; X.plotSet(q + 1, p ? p.map((v, k) => (v >= 0 ? [k * 10 + 5, v] : null)).filter(Boolean) : []); }
  }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch; bhead(c, W, H, "USSL ангилал: ECe — ESP (хэмжсэн дээж)", "Хил: ECe 4 дС/м, ESP 15 %; pH > 8.5 — натрижсан хөрсний шинж");
    const x0 = 330, x1 = W - 40, y0 = 96, y1 = H - 86, ex = 40, ey = 60, px = (v) => x0 + clamp(v, 0, ex) / ex * (x1 - x0), py = (v) => y1 - clamp(v, 0, ey) / ey * (y1 - y0);
    [[0, 0, 4, 15, 0], [4, 0, ex, 15, 1], [0, 15, 4, ey, 2], [4, 15, ex, ey, 3]].forEach(([a, b, c2, d, q]) => { c.fillStyle = CLC[q] + "22"; c.fillRect(px(a), py(d), px(c2) - px(a), py(b) - py(d));
      tx(c, CLN[q], (px(a) + px(c2)) / 2, py(d) + 26, { s: q === 0 ? 19 : 22, a: "center", c: CLC[q], w: 800, max: px(c2) - px(a) - 8 }); });
    c.strokeStyle = "#475569"; c.lineWidth = 2; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    for (const v of [0, 4, 10, 20, 30, 40]) tx(c, String(v), px(v), y1 + 22, { s: 20, a: "center", c: "#475569" }); for (const v of [0, 15, 30, 45, 60]) tx(c, String(v), x0 - 10, py(v), { s: 20,
      a: "right", c: "#475569" });
    tx(c, "ECe, дС/м", x1, y1 + 50, { s: 21, a: "right", c: "#1e3a8a", w: 800 }); tx(c, "ESP, %", x0 + 6, y0 + 14, { s: 21, c: "#1e3a8a", w: 800 });
    const Lg = st.log.slice(-24); Lg.forEach((r, q) => { c.beginPath(); c.arc(px(r[1]), py(r[3]), q === Lg.length - 1 ? 12 : 8, 0, Math.PI * 2); c.fillStyle = mixc("#38bdf8", "#7c2d12", r[0] / 9);
      c.fill();
      c.lineWidth = q === Lg.length - 1 ? 4 : 2; c.strokeStyle = "#0f172a"; c.stroke(); });
    tx(c, "Хэмжсэн ECe, дС/м", 24, 92, { s: 21, c: "#1e3a8a", w: 800 }); const cur = new Map(); st.log.filter((r) => r[5] === st.runs.length).forEach((r) => cur.set(r[0], r));
    for (let k = 0; k < NL; k++) { const y = 112 + k * 42, r = cur.get(k); tx(c, `${k * 10}–${k * 10 + 10}`, 24, y + 16, { s: 19, c: "#475569" });
      c.fillStyle = "#e2e8f0"; c.fillRect(110, y + 4, 190, 26); if (r) { c.fillStyle = CLC[r[4]]; c.fillRect(110, y + 4, 190 * clamp(r[1] / 40, 0.02, 1), 26); tx(c, nf(r[1], 1), 296, y + 17, { s: 18,
        a: "right", c: "#0f172a", w: 800 }); } }
    bd.dirty();
  }
  /* ---------- үйлдэл ---------- */
  function start() {
    if (st.run) { st.run = null; X.act("run", { n: "Ажиллуулах" }); X.note("Зогсоов"); visual(); screen(); return; }
    const pr = PRK.indexOf(P.proc); if (pr === 2) st.gyp += +P.gr * 1163; // 1 т/га гипс = 1 163 мэкв/м²
    st.run = { pr, left: +P.days, acc: 0, qe: evapQ(), qd: +P.lw / +P.days }; st.drn = 0;
    st.runs.push([pr, +P.gw, +P.ev, +P.lw, +P.days, pr === 2 ? +P.gr : 0]); if (st.runs.length > 30) st.runs.shift();
    X.act("run", { n: "Зогсоох" }); X.note(pr === 0 ? `Ууршилт: гүний ус ${nf(+P.gw, 1)} м, хялгасан өгсөлт ${nf(st.run.qe, 2)} мм/хоног` : `${PR[pr]}: ${P.lw} мм, ${P.days} хоног`);
      X.step(pr === 0 ? 2 : 3);
  }
  function finish() { st.run = null; X.act("run", { n: "Ажиллуулах" }); X.note(`Дууслаа — ${st.day} хоног. Давхаргаас дээж авч хэмжинэ үү`); visual(); screen(); drawBoard(); }
  function sample() {
    const k = +P.dep, Mf = TEX[st.tex][1], R = rx(hash(st.seed, "smp", st.n++)), e = () => 1 + (R() - 0.5) * 0.05;
    const ece = ECe(k) * e(), ec5 = ece / Mf, sar = SARf(st.na[k] * e(), st.ca[k] * e()), esp = ESP(k) * e(), ph = pHs(esp, ece), c = clsOf(ece, esp);
    st.log.push([k, +ece.toFixed(2), +sar.toFixed(1), +esp.toFixed(1), c, st.runs.length, lastPr(), +ec5.toFixed(3), +ph.toFixed(2)]); if (st.log.length > 60) st.log.shift();
    X.row([`${k * 10}–${k * 10 + 10}`, nf(ec5, 3), nf(ece, 1), nf(sar, 1), nf(esp, 1), nf(ph, 1), CLN[c]]);
    ecShow = ec5; vial.color(k, mixc(TEX[st.tex][5], "#f8fafc", clamp(ece / 30, 0, 0.8))); ext.setColor(mixc("#d6c2a3", "#f5f5f4", clamp(ece / 30, 0, 0.7)), 0.9);
    K.tween(0.35, (t) => { cell.position.y = lerp(1.92, 1.45, t); }, () => K.tween(0.5, (t) => { cell.position.y = lerp(1.45, 1.92, t); }, null, "cell"), "cell");
    X.note(`${k * 10}–${k * 10 + 10} см: ECe ${nf(ece, 1)} дС/м (${degTxt(ece)}), SAR ${nf(sar, 1)}, ESP ${nf(esp, 1)} % — ${CLN[c]}`);
    screen(); plotAll(); drawBoard(); X.step(1);
  }
  const gypReq = (esp) => Math.max(0, esp - 10) * TEX[st.tex][3] * 0.86 * 20 * TEX[st.tex][4] / 1000; // т/га, 0–20 см, ESP → 10 %
  function score() {
    const Lg = st.log, by = new Map(); Lg.forEach((r) => { const s = by.get(r[5]) || new Set(); s.add(r[0]); by.set(r[5], s); });
    const c1 = [...by.values()].some((s) => s.size >= 3);
    const ev = st.runs.filter((r) => r[0] === 0), c2 = ev.some((r) => r[1] <= 1.5) && Lg.some((r) => r[0] <= 1 && r[1] >= 4 && r[6] === 0);
    const gws = ev.map((r) => r[1]), c3 = gws.length >= 2 && Math.max(...gws) - Math.min(...gws) >= 1;
    const i4 = Lg.findIndex((r) => r[0] === 0 && r[1] >= 4), c4 = i4 >= 0 && Lg.slice(i4 + 1).some((r) => r[0] === 0 && r[1] < 4 && r[6] >= 1);
    const i5 = Lg.findIndex((r) => r[3] >= 15), c5 = i5 >= 0 && Lg.slice(i5 + 1).some((r) => r[0] === Lg[i5][0] && r[3] < 15 && r[6] === 2);
    const cls = new Set(Lg.map((r) => r[4])), c6 = cls.size >= 2;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0), top = Lg.filter((r) => r[0] <= 1).pop();
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг төлөвт ≥ 3 гүнээс дээж авч профиль байгуулсан (20)<br>` +
      `${ok(c2)} Гүний ус ≤ 1.5 м үед ууршуулж, өнгөн давхаргын ECe ≥ 4 дС/м болохыг хэмжсэн (15)<br>` +
      `${ok(c3)} Гүний усны 2 гүнийг (≥ 1 м зөрүү) харьцуулсан (15)${gws.length ? ` — ${gws.map((v) => nf(v, 1)).join(", ")} м` : ""}<br>` +
      `${ok(c4)} Угаалтаар 0–10 см-ийн ECe-г 4 дС/м-ээс доош буулгасан (20)<br>${ok(c5)} Гипсээр ESP-ийг 15 %-иас доош буулгасан (15)<br>${ok(c6)} ${cls.size} төрлийн USSL ангилал илрүүлсэн (≥ 2, 15)<br>` +
      (top ? `Сүүлийн өнгөн дээж: ECe ${nf(top[1], 1)} дС/м (${degTxt(top[1])}), ESP ${nf(top[3], 1)} % → гипсийн хэрэгцээ ≈ ${nf(gypReq(top[3]), 1)} т/га.<br>` : "") +
      `Лавлах: хялгасан өгсөлтийн критик гүн ≈ 2.5–3 м (Ковда); натрижсан хөрсийг зөвхөн усаар угаавал ESP бараг буурахгүй — Ca²⁺ (гипс) хэрэгтэй. Утгууд — сургалтын утга.`);
    X.step(5);
  }
  return {
    title: "Хөрсний давсжилт: хөрсний багана, EC ба SAR, угаалт",
    goal: "Хөрсний баганад <b>гүний усны хялгасан өгсөлт ба ууршилтаар давсжилт</b> хэрхэн үүсэхийг загварчилж, давхарга бүрээс дээж авч <b>EC₁:₅ → ECe</b>, " +
      "<b>SAR = Na/√((Ca+Mg)/2)</b>, <b>ESP</b>-ийг тодорхойлох; давсжилтын зэрэг, USSL ангиллыг (хэвийн, давсархаг, натрижсан) тогтоож, <b>угаалт</b> ба <b>гипс</b>-ийн нөлөөг харьцуулах.",
    kit: ["Хөрсний багана 0–100 см (10 давхарга, дээж авах цорго)", "Гүний усны сав, инфраулаан дэнлүү, угаалгын ус", "EC-метр, дамжуулалтын нүд (K = 1 см⁻¹)", "Хөрс : ус = 1 : 5 ханд",
      "Na⁺, Ca²⁺ + Mg²⁺-ийн шинжилгээ (ханасан зуурмагийн ханд)", "Гипс CaSO₄·2H₂O"],
    theory: "<b>EC</b> — уусмалын цахилгаан дамжуулалт (дС/м, 25 °C). Ханасан зуурмагийн ханд ECe ≈ EC₁:₅ × M (M: элсэнцэр 17, хөнгөн шавранцар 13.8, дунд 9.5, хүнд 8.6, шавар 7.5 — ойролцоо). " +
      "Нийт катион (мэкв/л) ≈ 10 × EC.<br><b>SAR</b> = Na⁺/√((Ca²⁺ + Mg²⁺)/2) (мэкв/л). <b>ESP</b> = 100·солилцох Na/CEC; тэнцвэрт байдалд ESP = 100·E/(1+E), E = −0.0126 + 0.01475·SAR (USSL, 1954).<br>" +
      "<b>Ангилал (USSL):</b> хэвийн — ECe < 4, ESP < 15; давсархаг — ECe ≥ 4, ESP < 15, pH < 8.5; натрижсан — ECe < 4, ESP ≥ 15, pH > 8.5; давсархаг-натрижсан — ECe ≥ 4, ESP ≥ 15. " +
      "<b>Зэрэг (ECe):</b> < 2 давсжаагүй, 2–4 маш сул, 4–8 сул, 8–16 дунд, > 16 хүчтэй.<br>" +
      "<b>Давсжих процесс:</b> гүний ус ойр (< 2.5–3 м) бол хялгасан өгсөлт q ≈ E·exp(−(d − 0.6)/0.55) (сургалтын загвар) — " +
      "ус ууршиж, давс өнгөн хэсэгт хуримтлагдана; Ca нь CaCO₃, гипс болж тунадасжих тул SAR өснө.<br>" +
      "<b>Угаалт</b> давсыг доош зөөнө; натрижсан хөрсний ус нэвчилт муу. <b>Гипсийн хэрэгцээ</b> = (ESP<sub>1</sub> − ESP<sub>2</sub>)/100·CEC·0.86 г/кг × хөрсний масс (0–20 см).",
    safety: "Хөрсний ханд, давсны уусмалыг амтлахгүй; EC-ийн нүдийг нэрмэл усаар зайлж, 0.01 М KCl-ээр (1.413 дС/м) шалгана. Дэнлүү халуун — хүрэхгүй, ус цахилгаантай ойртуулахгүй. " +
      "Хээрт шорвог хотгор, намагт шавар гүн байж болох тул ганцаараа орохгүй; гипсийн тоосноос амны хаалт хэрэглэнэ.",
    steps: ["Анхны баганаас 0–10, 40–50, 90–100 см-ийн дээж авч EC₁:₅, ECe, SAR, ESP-ийг хэмжинэ.", "Гүний ус ойр (≤ 1.5 м) үед «Ууршилт»-ыг ажиллуулж, давс өнгөн хэсэгт хуримтлагдахыг хэмжинэ.",
      "Гүний усны гүнийг өөрчилж (≥ 2.5 м) давтаж, критик гүнийг тогтооно.", "«Угаалт»-аар давсыг угааж, ECe ба ESP хэрхэн өөрчлөгдөхийг хэмжинэ.",
      "Натрижсан бол «Гипс + угаалт»-ыг хийж, ESP-ийг 15 %-иас доош буулгана; профилийг хадгалж харьцуулна.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "proc", n: "Процесс", opts: PR.map((t, q) => [PRK[q], t]), v: "evap" },
      { k: "gw", n: "Гүний усны гүн", u: "м", min: 0.8, max: 3.2, step: 0.1, v: 1.2 },
      { k: "ev", n: "Ууршилт", u: "мм/хоног", min: 1, max: 8, step: 0.5, v: 5 },
      { k: "lw", n: "Угаалгын усны хэмжээ", u: "мм", min: 50, max: 800, step: 50, v: 300 },
      { k: "iw", n: "Угаалгын ус", opts: Object.keys(IW).map((q) => [q, IW[q][0]]), v: "river" },
      { k: "gr", n: "Гипсийн тун", u: "т/га", min: 1, max: 15, step: 1, v: 6 },
      { k: "days", n: "Хугацаа", u: "хоног", min: 10, max: 150, step: 10, v: 30 },
      { k: "dep", n: "Дээж авах гүн", opts: Array.from({ length: NL }, (_, k) => [k, `${k * 10}–${k * 10 + 10} см`]), v: 0 },
      { k: "tex", n: "Хөрсний механик бүрэлдэхүүн", opts: Object.keys(TEX).map((q) => [q, `${TEX[q][0]} (M = ${TEX[q][1]})`]), v: "l" },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", icon: "play", pri: true }, { k: "samp", n: "Дээж авч хэмжих", icon: "plus" }, { k: "prof", n: "Профиль хадгалах", icon: "rec" },
      { k: "new", n: "Шинэ багана", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Гүн, см", y: "ECe, дС/м", type: "both", xr: [0, 100], lines: [{ y: 4, n: "давсархаг хил 4 дС/м", c: "#dc2626" }],
      series: [{ n: "ECe — одоо", c: "#2563eb" }, { n: "Хадгалсан 1", c: "#94a3b8" }, { n: "Хадгалсан 2", c: "#f59e0b" }, { n: "Хадгалсан 3", c: "#7c3aed" }] },
    cols: ["Гүн, см", "EC₁:₅", "ECe", "SAR", "ESP, %", "pH", "Ангилал"],
    view: view(K, { w: 16.5, h: 7.8, y: 1.7, ys: 2.7, dir: [0, 0.5, 1] }),
    reset() { st.seed = seed0(); st.tex = P.tex || "l"; st.runs = []; st.log = []; st.prof = []; st.n = 0; init(); X.clearRows(); X.result(null); X.act("run", { n: "Ажиллуулах" });
      K.settle(); dr.clear(); ecShow = 0; for (let k = 0; k < NL; k++) vial.color(k, "#e2e8f0"); visual(); screen(); plotAll(); drawBoard(); },
    onParam(k) {
      if (k === "tex") { st.tex = P.tex; st.runs = []; st.log = []; st.prof = []; init(); X.act("run", { n: "Ажиллуулах" }); X.note(`Шинэ багана: ${TEX[st.tex][0]}`); visual(); screen(); plotAll();
        drawBoard(); }
      else if (k === "gw" || k === "proc") visual();
    },
    onAction(k) {
      if (k === "run") start(); else if (k === "samp") sample();
      else if (k === "prof") { const cur = new Map(); st.log.filter((r) => r[5] === st.runs.length).forEach((r) => cur.set(r[0], r[1]));
        if (!cur.size) { X.note("Эхлээд дээж авч хэмжинэ үү", true); return; } st.prof.push(Array.from({ length: NL }, (_, q) => (cur.has(q) ? cur.get(q) : -1))); if (st.prof.length > 3) st.prof.shift();
        plotAll(); X.note(`Профиль хадгалав (${cur.size} гүн)`); X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.runs = []; st.log = []; st.prof = []; init(); X.act("run", { n: "Ажиллуулах" }); visual(); screen(); plotAll(); drawBoard();
        X.note("Шинэ багана, шинэ гүний ус (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); dr.tick(dt); const r = st.run;
      if (r) { r.acc += dt * 45; while (st.run && r.acc >= 1) { r.acc -= 1; day(); if (--r.left <= 0) finish(); }
        if (st.run && r.pr > 0 && Math.floor((r.left + r.acc) * 4) % 3 === 0) dr.add(CX + 0.2 + Math.sin(r.left) * 0.03, YT + 0.4, CZ + 0.02, YT + 0.02);
        if (st.run && gate(dt)) { visual(); screen(); } }
    },
    read() {
      const r = st.log[st.log.length - 1];
      return [["Хоног", String(st.day)], ["Явц", st.run ? PR[st.run.pr] : "зогссон"], ["Сүүлийн дээж", r ? `${r[0] * 10}–${r[0] * 10 + 10} см` : "—"], ["EC₁:₅", r ? nf(r[7], 3) : "—", "дС/м"],
        ["ECe", r ? `${nf(r[1], 1)} · ${degTxt(r[1])}` : "—", "дС/м"], ["SAR", r ? nf(r[2], 1) : "—"], ["ESP", r ? nf(r[3], 1) : "—", "%"], ["Ангилал", r ? CLN[r[4]] : "—"],
        ["Гипсийн хэрэгцээ (0–20 см)", r ? nf(gypReq(r[3]), 1) : "—", "т/га"], ["Шүүрүүлсэн усны EC", nf(st.lea, 1), "дС/м"]];
    },
    busy: () => !!st.run || K.moving > 0,
    snap: () => pack({ seed: st.seed, tex: st.tex, day: st.day, na: st.na, ca: st.ca, xn: st.xn, gyp: st.gyp, lea: st.lea, drn: st.drn, run: st.run, runs: st.runs, log: st.log, prof: st.prof, n: st.n }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seed = okS(s.seed) ? s.seed : st.seed; st.tex = oneOf(s.tex, Object.keys(TEX), st.tex); init();
      const arr10 = (a, lo, hi, d) => Array.from({ length: NL }, (_, k) => num(Array.isArray(a) ? a[k] : NaN, lo, hi, d[k]));
      st.na = arr10(s.na, 0, 2000, st.na); st.ca = arr10(s.ca, 0, 2000, st.ca); st.xn = arr10(s.xn, 0, 60, st.xn);
      st.day = int(s.day, 0, 1e6, 0); st.gyp = num(s.gyp, 0, 1e6, 0); st.lea = num(s.lea, 0, 500, 0); st.drn = num(s.drn, 0, 1e5, 0); st.n = int(s.n, 0, 1e7, 0);
      const r = s.run; st.run = r && typeof r === "object" ? { pr: int(r.pr, 0, 2, 0), left: int(r.left, 0, 1000, 0), acc: num(r.acc, 0, 1, 0), qe: num(r.qe, 0, 20, 0), qd: num(r.qd, 0, 100, 0) } : null;
      st.runs = rowsOf(s.runs, 30, 6).map((q) => [int(q[0], 0, 2, 0), num(q[1], 0, 10, 1), num(q[2], 0, 20, 5), num(q[3], 0, 2000, 0), num(q[4], 0, 1000, 0), num(q[5], 0, 50, 0)]);
      st.log = rowsOf(s.log, 60, 9).map((q) => [int(q[0], 0, NL - 1, 0), num(q[1], 0, 300, 0), num(q[2], 0, 500, 0), num(q[3], 0, 100, 0), int(q[4], 0, 3, 0), int(q[5], 0, 1e4, 0), int(q[6], -1, 2, -1),
        num(q[7], 0, 50, 0), num(q[8], 0, 14, 7)]);
      st.prof = rowsOf(s.prof, 3, NL).map((p) => p.slice(0, NL).map((v) => num(v, -1, 300, -1)));
      K.settle(); dr.clear(); X.act("run", { n: st.run ? "Зогсоох" : "Ажиллуулах" }); const lr = st.log[st.log.length - 1]; ecShow = lr ? lr[7] : 0;
      for (let k = 0; k < NL; k++) { const q = st.log.filter((x) => x[0] === k).pop(); vial.color(k, q ? mixc(TEX[st.tex][5], "#f8fafc", clamp(q[1] / 30, 0, 0.8)) : "#e2e8f0"); }
      visual(); screen(); plotAll(); drawBoard();
    },
    dispose() {},
  };
};

/* ======================= om — органик бодис: шатаах (LOI) ба исэлдүүлэх (Уолкли–Блэк) ======================= */
M.om = (X, K, B, G) => {
  const P = X.p, SM = K.small;
  // [нэр, богино, OC %, шавар %, CaCO₃ %, гигроскоп чийг %, OM/OC, өнгө] — сургалтын утга
  const SMP = { cher: ["Хар шороон хөрс (Сэлэнгэ)", "Хар шороо", 3.6, 32, 0, 4.5, 1.85, "#2e241d"], kast: ["Хүрэн хөрс (Төв)", "Хүрэн", 1.4, 20, 2.5, 2.6, 1.8, "#7a5a3a"],
    gobi: ["Говийн бор хөрс (Дундговь)", "Говийн бор", 0.45, 9, 7, 1.2, 1.78, "#b8996a"], forest: ["Ойн саарал хөрс (Хэнтий)", "Ойн саарал", 4.6, 24, 0, 4.0, 1.9, "#4a3a2c"],
    peat: ["Хүлэрт хөрс (Дархад)", "Хүлэр", 27, 6, 0, 9, 1.95, "#3b2f26"], unk: ["Үл мэдэгдэх дээж X", "X", 0, 0, 0, 0, 0, "#5b4636"] };
  const SK = Object.keys(SMP), TQ = { 360: [0.9, 0.9, 0.006, 0], 400: [0.96, 0.6, 0.012, 0], 550: [1, 0.35, 0.045, 0.04], 950: [1, 0.1, 0.09, 1] }; // [OM-ийн шаталт, τ ц, шаврын ус, карбонат]
  const RATE = { fast: 2, slow: 0.1 }, OR = "#c2410c", GR = "#15803d", FE = "#9f1239";
  const st = { seed: seed0(), n: 0, loi: [], wb: null, B: null, wbl: [], bal: 0, fire: 0 };
  let tr = null, drip = false, dropT = 0;
  function truth() {
    const R = rx(hash(st.seed, "om")); tr = { N: 0.5 * (0.96 + 0.08 * R()), s: {} };
    SK.forEach((k) => { const q = SMP[k]; tr.s[k] = k === "unk" ? { oc: 0.8 + 5.2 * R(), clay: 8 + 27 * R(), cc: R() < 0.5 ? 0 : 1 + 5 * R(), hyg: 1.5 + 3.5 * R(), fo: 1.75 + 0.2 * R() }
      : { oc: q[2] * (0.92 + 0.16 * R()), clay: q[3], cc: q[4], hyg: q[5], fo: q[6] }; });
  }
  const S = () => tr.s[P.smp], oxid = (k, m) => m * tr.s[k].oc / 100 / 0.003 * 0.77; // мэкв исэлдсэн C (77 % — Уолкли–Блэкийн гарц)
  const short = (k) => SMP[k][1];

  /* ---------- 3D: муфель зуух, жин, эксикатор, бюретка ---------- */
  const FX = -5.3, FZ = -1.25, BX = -2.0, BZ = -1.75, DX = -3.1, DZ = 0.95, WX = 1.5, WZ = -1.3;
  const muf = K.sculpt("gslb-muf", (s) => s.rbox(2.5, 2.2, 2.0, 0.08, 0, 0, 0, "#d4d4d8").rbox(2.52, 0.22, 2.02, 0.04, 0, 0, 0, "#52525b")
    .box(1.36, 1.02, 0.04, -0.3, 0.68, 0.99, "#18181b").box(0.7, 1.6, 0.04, 0.82, 0.4, 1.0, "#3f3f46")); K.put(muf, FX, 0, FZ); X.tag(muf, "Муфель зуух (≤ 1 000 °C)");
  const glowM = K.own("#431407", { e: "#ff6a1a", ei: 0 }), glow = new T.Mesh(K.geo("gslb-pl", () => new T.PlaneGeometry(1, 1)), glowM); glow.scale.set(1.24, 0.92, 1); X.add(glow, FX - 0.3, 1.19,
    FZ + 1.02);
  const door = new T.Group(); X.add(door, FX - 1.03, 0.62, FZ + 1.06);
  const dm = K.sculpt("gslb-door", (s) => s.box(1.46, 1.14, 0.12, 0.73, 0, 0, "#a1a1aa").box(0.07, 0.34, 0.1, 1.3, 0.4, 0.1, "#27272a")); door.add(dm); X.tag(dm, "Муфель зуухны хаалга");
  const fscr = X.screen(0.56, 0.28, { px: 320, bg: "#1c0a00", fg: "#fb923c" }); X.add(fscr.mesh, FX + 0.82, 1.55, FZ + 1.03);
  const led = new T.Mesh(K.ballGeo(), K.own("#7f1d1d", { e: "#ef4444", ei: 0 })); led.scale.setScalar(0.05); X.add(led, FX + 0.82, 1.18, FZ + 1.04);
  K.put(K.sculpt("gslb-bal", (s) => s.rbox(1.6, 0.34, 1.5, 0.06, 0, 0, 0, "#e5e7eb").box(1.45, 0.04, 0.14, 0, 0.33, 0.68, "#cbd5e1").cyl(0.34, 0.34, 0.03, 0, 0.35, -0.05, "#cbd5e1", { m: 1 })), BX, 0, BZ);
  const shield = X.box(1.5, 1.05, 1.3, X.glass()); X.add(shield, BX, 0.34, BZ - 0.05); X.tag(shield, "Аналитик жин (0.0001 г), салхинаас хамгаалах шилтэй");
  const bscr = X.screen(0.86, 0.22, { px: 320 }); X.add(bscr.mesh, BX, 0.17, BZ + 0.76);
  const DP = [[0, 0], [0.55, 0], [0.62, 0.1], [0.62, 0.55], [0.7, 0.6], [0.7, 0.66]], LP = [[0.72, 0], [0.7, 0.08], [0.5, 0.3], [0.12, 0.38], [0.12, 0.5], [0.001, 0.52]];
  const des = X.lathe(DP, X.glass()); X.add(des, DX, 0, DZ); X.tag(des, "Эксикатор (силикагель) — хөргөх");
  const lid = X.lathe(LP, X.glass()); X.add(lid, DX, 0.66, DZ); const gel = X.cyl(0.55, 0.55, 0.12, "#60a5fa"); X.add(gel, DX, 0.02, DZ); const plt = X.cyl(0.5, 0.5, 0.03, "#f5f5f4"); X.add(plt, DX, 0.3,
    DZ);
  const cru = new T.Group(), cruM = K.own("#2e241d", { r: 0.9 });
  cru.add(K.sculpt("gslb-cru", (s) => s.cyl(0.17, 0.11, 0.24, 0, 0, 0, "#f5f5f4").tor(0.17, 0.012, 0, 0.24, 0, "#e7e5e4", { rx: Math.PI / 2 })));
  const cruS = new T.Mesh(K.geo("gslb-cs", () => new T.CylinderGeometry(0.155, 0.12, 0.1, 20).translate(0, 0.05, 0)), cruM); cruS.position.y = 0.09; cru.add(cruS);
  const PAN = [BX, 0.38, BZ - 0.05], FUR = [FX - 0.3, 0.7, FZ + 0.45], DES = [DX, 0.33, DZ]; X.add(cru, ...PAN); X.tag(cru.children[0], "Шаазан тигель");
  // Уолкли–Блэк: соронзон хутгагч, колбо, бюретка, урвалж
  K.put(K.sculpt("gslb-stir", (s) => s.rbox(1.1, 0.28, 1.1, 0.06, 0, 0, 0, "#f1f5f9").cyl(0.42, 0.42, 0.02, 0, 0.28, 0, "#94a3b8", { m: 1 }).cyl(0.07, 0.07, 0.05, 0.38, 0.1, 0.55, "#111827",
    { rx: Math.PI / 2 })
    .rbox(0.9, 0.08, 0.7, 0.03, 0, 0, -1.0, "#334155").cyl(0.04, 0.04, 4.3, 0, 0.06, -1.0, "#cbd5e1", { m: 1 }).rod([0, 3.3, -1.0], [0, 3.3, -0.12], 0.028, "#94a3b8", { m: 1 })
    .box(0.2, 0.16, 0.16, 0, 3.22, -0.1, "#475569")), WX, 0, WZ);
  const fl = X.vessel("flask", { r: 0.5, h: 1.05, color: "#e0f2fe", level: 0.12, op: 0.85 }); X.add(fl.g, WX, 0.3, WZ); X.tag(fl.glass, "Конус колбо 500 мл (хөрс + K₂Cr₂O₇ + H₂SO₄)");
  const bur = X.vessel("burette", { r: 0.085, h: 2.8, color: "#bbf7d0", level: 1, op: 0.75, marks: 50, every: 10, markLabels: (i) => 50 - i }); X.add(bur.g, WX, 1.48, WZ); X.tag(bur.glass,
    "Бюретка 50 мл — Fe²⁺ 0.5 н (Морын давс)");
  const bar = X.box(0.18, 0.04, 0.05, "#f8fafc"); X.add(bar, WX, 0.36, WZ);
  [["K₂Cr₂O₇ 1 н", "#c2410c", 0.05, 0.75], ["H₂SO₄ конц.", "#78716c", 0.65, 0.9], ["Fe²⁺ 0.5 н", "#65a30d", 1.25, 1.0], ["Ферроин", "#be123c", 1.85, 1.05]]
    .forEach(([t, c, x, z]) => { const b = X.bottle({ label: t, color: c, r: 0.21, h: 0.7 }); X.add(b, x, 0, z); X.tag(b.children[0], t); });
  const dr = drips(G, 10, "#bbf7d0", 0.06);
  const bd = board(G, { at: [5.3, 0, -1.9], w: 5.4, ry: -0.36, title: "Органик бодис — үр дүн" });
  K.label("Муфель зуух", [FX, 2.5, FZ + 0.4]); K.label("Аналитик жин", [BX, 1.6, BZ], { wide: true }); K.label("Бюретка (Fe²⁺)", [WX, 4.55, WZ], { wide: true }); K.label("Эксикатор", [DX, 1.4, DZ],
    { wide: true });
  const gate = KIT.gate(10);
  const furn = (t) => lcd(fscr, `${Math.round(t)}`, "°C", st.fire ? `${P.T} °C, ${P.hr} ц` : "бэлэн", "");
  const balShow = (v) => lcd(bscr, nf(v, 4), "г", "", "");
  const chain = (list) => { const go = (i) => { if (i >= list.length) return; const [d, f, done] = list[i]; K.tween(d, f, () => { done?.(); go(i + 1); }, "loi"); }; go(0); };
  const mv = (a, b, arc) => (t) => cru.position.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t) + arc * 4 * t * (1 - t), lerp(a[2], b[2], t));

  /* ---------- LOI ---------- */
  function loi() {
    if (K.moving) { X.note("Өмнөх шатаалт дуусаагүй байна", true); return; }
    const k = P.smp, s = tr.s[k], m = +P.m, Tq = TQ[+P.T], h = +P.hr, R = rx(hash(st.seed, "loi", st.n++)), wn = () => (R() - 0.5) * 0.0004;
    const md = m * (1 - s.hyg / 100), mW = P.dry ? md : m, om = s.oc * s.fo / 100;
    const lo = om * Tq[0] * (1 - Math.exp(-h / Tq[1])) + s.clay / 100 * Tq[2] * (1 - Math.exp(-h / 2)) + s.cc / 100 * 0.44 * Tq[3] * (1 - Math.exp(-h / 1.5));
    const cr = 15 + 10 * R(), w1 = +(cr + mW + wn()).toFixed(4), w2 = +(cr + md * (1 - lo) + wn()).toFixed(4), L = (w1 - w2) / mW * 100;
    st.loi.push([SK.indexOf(k), +P.T, h, P.dry ? 1 : 0, m, +L.toFixed(3)]); if (st.loi.length > 40) st.loi.shift(); st.bal = w2;
    X.row([short(k), `LOI ${P.T} °C, ${h} ц${P.dry ? "" : ", 105 °C-гүй"}`, nf(m, 2), nf(w1 - w2, 4), `LOI ${nf(L, 2)}`, `≈ ${nf(L, 1)}`]);
    X.note(`${short(k)}: ${nf(w1, 4)} → ${nf(w2, 4)} г, LOI = ${nf(L, 2)} %` + (+P.T >= 950 && s.cc > 0 ? " — карбонатын CO₂ орсон!" : ""));
    const c0 = SMP[k][7], c1 = +P.T >= 950 ? mixc(c0, "#f5f5f4", 0.75) : mixc(c0, "#c2805a", 0.7), op = (t) => { door.rotation.y = -1.7 * t; }, cl = (t) => { door.rotation.y = -1.7 * (1 - t); };
    cruM.color.copy(X.col(c0)); cru.position.set(...PAN); balShow(w1); st.fire = 1;
    chain([[0.3, op], [0.7, mv(PAN, FUR, 0.6)], [0.3, cl], [1.6, (t) => { glowM.emissiveIntensity = 2.2 * Math.sin(Math.PI * t); led.material.emissiveIntensity = 1.5;
      furn(25 + (+P.T - 25) * Math.sin(Math.PI * Math.min(1, t * 1.4) / 2)); },
      () => { cruM.color.copy(X.col(c1)); led.material.emissiveIntensity = 0; }], [0.3, op], [0.7, mv(FUR, DES, 0.5)], [0.3, cl], [0.6, mv(DES, PAN, 0.5), () => { balShow(w2); st.fire = 0; furn(25); }]]);
    drawBoard(); plotAll(); X.step(P.dry ? 0 : 1); if (+P.T >= 950) X.step(1);
  }
  /* ---------- Уолкли–Блэк ---------- */
  function prep(blank) {
    if (st.wb && st.wb.V > 0) X.note("Өмнөх колбыг бүртгэлгүй солив", true);
    const k = P.smp, m = +P.wm, E = blank ? 10 : Math.max(0, 10 - oxid(k, m));
    st.wb = blank ? { k: 2, si: -1, m: 0, E: 10, V: 0 } : { k: 1, si: SK.indexOf(k), m, E: +E.toFixed(4), V: 0 }; drip = false; flask();
    if (blank) X.note("Хоосон туршилт: хөрсгүй 10 мл K₂Cr₂O₇ + 20 мл H₂SO₄ — Fe²⁺-ийн концентрацийг тогтооно");
    else if (E < 2.5) X.note(`Дихроматын ${nf((1 - E / 10) * 100, 0)} % зарцуулагдсан (> 75 %) — дээжийн жинг багасгаж давтана уу`, true);
    else X.note(`${short(k)} ${nf(m, 2)} г + 10 мл 1 н K₂Cr₂O₇ + 20 мл H₂SO₄ → 30 мин, 200 мл ус, ферроин. Титрлэнэ үү (дарж байх)`);
    X.step(2);
  }
  function flask() {
    const w = st.wb; if (!w) { fl.setColor("#e0f2fe", 0.5); fl.setLevel(0.12); return; }
    const Ve = w.E / tr.N, f = Ve > 0 ? clamp(w.V / Ve, 0, 1) : 1, c0 = mixc(OR, GR, clamp(1 - w.E / 10, 0, 1) * 0.75);
    fl.setColor(w.V > Ve + 0.02 ? FE : mixc(c0, "#14532d", f), 0.9); fl.setLevel(0.5 + 0.12 * w.V / 50); bur.setLevel(clamp(1 - w.V / 50, 0, 1));
  }
  function rec() {
    const w = st.wb; if (!w) { X.note("Колбо бэлтгэгдээгүй — «Исэлдүүлэх» эсвэл «Хоосон туршилт»", true); return; }
    if (!(w.V > 0)) { X.note("Титрлээгүй байна — «Титрлэх»-ийг дарж байна уу", true); return; }
    const Ve = w.E / tr.N, V = +w.V.toFixed(2);
    if (w.k === 2) { st.B = V; X.row(["Хоосон туршилт", "УБ, хөрсгүй", "—", `B = ${nf(V, 2)} мл`, `N = ${nf(10 / V, 4)}`, "—"]);
      X.note(`B = ${nf(V, 2)} мл → N(Fe²⁺) = 10/B = ${nf(10 / V, 4)} н` + (Math.abs(V - Ve) > 0.15 ? " — төгсгөлийн цэгээс зөрүүтэй" : ""), Math.abs(V - Ve) > 0.15); }
    else {
      const k = SK[w.si], valid = w.E >= 2.5, B = st.B, OC = B ? 3.9 * (1 - V / B) / w.m : NaN;
      st.wbl.push([w.si, w.m, V, B || 0, Number.isFinite(OC) ? +OC.toFixed(4) : -1, valid ? 1 : 0, +Ve.toFixed(3)]); if (st.wbl.length > 40) st.wbl.shift();
      X.row([short(k), `УБ ${nf(w.m, 2)} г`, nf(w.m, 2), `S = ${nf(V, 2)} мл`, B ? `OC ${nf(OC, 2)}` : "B алга", B ? nf(OC * 1.724, 2) : "—"]);
      const msg = !B ? "Хоосон туршилт (B) хийгдээгүй — OC тооцох боломжгүй"
        : !valid ? `OC ${nf(OC, 2)} % — хүчингүй (дихромат > 75 % зарцуулагдсан)`
        : `OC = 3.9·(1 − S/B)/m = ${nf(OC, 2)} %, OM = ${nf(OC * 1.724, 2)} %`;
      X.note(msg, !B || !valid);
      X.step(3);
    }
    st.wb = null; drip = false; flask(); drawBoard(); plotAll();
  }

  /* ---------- график, самбар ---------- */
  const lastLoi = (si, grp) => { for (let i = st.loi.length - 1; i >= 0; i--) { const r = st.loi[i]; if (r[0] === si && r[3] && (grp === 0 ? r[1] <= 400 : r[1] === grp)) return r[5]; } return null; };
  const lastWb = (si) => { for (let i = st.wbl.length - 1; i >= 0; i--) { const r = st.wbl[i]; if (r[0] === si && r[5] && r[4] >= 0) return r[4]; } return null; };
  function plotAll() {
    const pts = [[], [], []]; let mx = 1;
    SK.forEach((k, si) => { const oc = lastWb(si); if (oc == null) return; const om = oc * 1.724; [0, 550, 950].forEach((gq, q) => { const v = lastLoi(si, gq); if (v != null) { pts[q].push([om, v]);
      mx = Math.max(mx, om, v); } }); });
    pts.forEach((p, q) => X.plotSet(q, p.sort((a, b) => a[0] - b[0]))); X.plotSet(3, [[0, 0], [mx * 1.05, mx * 1.05]]);
  }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch; bhead(c, W, H, "Шатаах ба исэлдүүлэх аргын харьцуулалт", "LOI — 105 °C-т хатаасан жингээс; OM(УБ) = OC × 1.724; утгууд %");
    const cols = ["Дээж", "LOI ≤ 400", "LOI 550", "LOI 950", "OC (УБ)", "OM (УБ)"], cw = [1.5, 1, 1, 1, 1, 1], tot = sum(cw), x0 = 24, w = W - 48;
    let x = x0; c.fillStyle = "#e2e8f0"; c.fillRect(x0, 84, w, 44); cols.forEach((t, q) => { tx(c, t, x + 10, 106, { s: 22, w: 800, c: "#1e3a8a", max: w * cw[q] / tot - 14 }); x += w * cw[q] / tot; });
    const xs = [], ys = [];
    SK.forEach((k, si) => { const y = 150 + si * 52, v = [lastLoi(si, 0), lastLoi(si, 550), lastLoi(si, 950), lastWb(si)], cur = k === P.smp;
      if (cur) { c.fillStyle = "#dbeafe"; c.fillRect(x0, y - 22, w, 46); } let xx = x0; const cells = [short(k), ...v.map((q) => (q == null ? "—" : nf(q, 2))), v[3] == null ? "—" : nf(v[3] * 1.724, 2)];
      cells.forEach((t, q) => { tx(c, t, xx + 10, y, { s: 23, w: q ? 700 : 800, c: q === 0 ? "#0f172a" : "#334155", max: w * cw[q] / tot - 14 }); xx += w * cw[q] / tot; });
      if (v[1] != null && v[3] != null) { xs.push(v[3] * 1.724); ys.push(v[1]); } });
    if (xs.length >= 3) { const f = BIZ.ols(xs, ys); if (f.ok) tx(c, `LOI₅₅₀ = ${nf(f.b[0], 2)} + ${nf(f.b[1], 3)}·OM(УБ), R² = ${nf(f.r2, 3)}`, 24, H - 62, { s: 24, w: 800, c: "#0f172a", max: W - 48 }); }
    else tx(c, "≥ 3 дээжийг хоёр аргаар хэмжвэл регресс гарна", 24, H - 62, { s: 22, c: "#64748b", max: W - 48 });
    bd.dirty();
  }
  function score() {
    const dl = st.loi.filter((r) => r[3] && r[1] <= 550), c1 = new Set(dl.map((r) => r[0])).size >= 2;
    const vw = st.wbl.filter((r) => r[5] && r[3] > 0 && r[4] >= 0), c2 = new Set(vw.map((r) => r[0])).size >= 2;
    const errs = vw.map((r) => Math.abs(r[4] - tr.s[SK[r[0]]].oc) / tr.s[SK[r[0]]].oc), best = errs.length ? Math.min(...errs) : NaN, c3 = best <= 0.1;
    const calc = SK.map((k, si) => si).filter((si) => tr.s[SK[si]].cc >= 2), c4 = calc.some((si) => lastLoi(si, 550) != null && lastLoi(si, 950) != null);
    const c5 = vw.some((r) => tr.s[SK[r[0]]].oc >= 10) || st.wbl.some((a, i) => !a[5] && st.wbl.slice(i + 1).some((b) => b[0] === a[0] && b[5] && b[1] < a[1]));
    const ux = SK.indexOf("unk"), c6 = dl.some((r) => r[0] === ux) && vw.some((r) => r[0] === ux);
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0), u = tr.s.unk, uo = lastWb(ux), ul = lastLoi(ux, 550) ?? lastLoi(ux, 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 105 °C-т хатаасны дараа ≤ 550 °C-т ≥ 2 дээжийн LOI тодорхойлсон (20)<br>` +
      `${ok(c2)} Хоосон туршилттай, хүчинтэй Уолкли–Блэкийг ≥ 2 дээжид хийсэн (20)<br>${ok(c3)} УБ-ийн OC жинхэнэ утгаас ${nf(best * 100, 1)} % зөрүүтэй (≤ 10 %, 15)<br>` +
      `${ok(c4)} Карбонаттай дээжийг 550 ба 950 °C-т харьцуулсан (15)<br>${ok(c5)} Органик ихтэй дээжид жинг багасгаж хүчинтэй УБ хийсэн (15)<br>` +
      `${ok(c6)} Үл мэдэгдэх X дээж: LOI ${nf(ul, 2)} %, OM(УБ) ${uo == null ? "—" : nf(uo * 1.724, 2)} % — жинхэнэ OC ${nf(u.oc, 2)} %, OM ${nf(u.oc * u.fo, 2)} % (15)<br>` +
      "Лавлах: OM = OC × 1.724 (Ван Бемелен, OC = 58 %); бодит харьцаа 1.7–2.0. " +
      "УБ нь OC-ийн ≈ 77 %-ийг исэлдүүлдэг (×1.3 засвар). LOI нь шаврын бүтцийн ус, 550 °C-аас дээш карбонатын CO₂-оор хэтрүүлнэ. Сургалтын утга.");
    X.step(5);
  }
  return {
    title: "Хөрсний органик бодис: шатаах (LOI) ба Уолкли–Блэкийн арга",
    goal: "Хөрсний <b>органик нүүрстөрөгч (OC)</b> ба <b>органик бодис (OM)</b>-ийг хоёр аргаар тодорхойлох: <b>шатаах</b> (105 °C-т хатаагаад муфель зууханд 360–950 °C, жингийн алдагдал LOI) ба " +
      "<b>исэлдүүлэх</b> (Уолкли–Блэк: K₂Cr₂O₇ + H₂SO₄, илүүдлийг Fe²⁺-ээр титрлэх, хоосон туршилт). Температур, шавар, карбонатын нөлөө, дээжийн жингийн зөв сонголт, OM = OC × 1.724 хувиргалтыг харьцуулах.",
    kit: ["Муфель зуух (≤ 1 000 °C), шаазан тигель", "Аналитик жин (0.0001 г), эксикатор", "Хатаах шүүгээ 105 °C", "1 н K₂Cr₂O₇, конц. H₂SO₄, 0.5 н Fe²⁺ (Морын давс), ферроин",
      "Бюретка 50 мл, конус колбо 500 мл, соронзон хутгагч", "6 дээж (хар шороо, хүрэн, говийн бор, ойн саарал, хүлэр, X)"],
    theory: "<b>LOI</b> = (m<sub>105</sub> − m<sub>T</sub>)/m<sub>105</sub> × 100 %. 360–400 °C — органик бодис шатна, шаврын ус бага; 550 °C — бүрэн шатна, шаврын OH-ус (≈ 4 % шаврын массаас) нэмэгдэнэ; " +
      "950 °C — CaCO₃ → CaO + CO₂ (масс 44 % алдана). 105 °C-т урьдчилан хатаагаагүй бол гигроскоп чийг LOI-д орно.<br>" +
      "<b>Уолкли–Блэк:</b> 2Cr₂O₇²⁻ + 3C + 16H⁺ → 4Cr³⁺ + 3CO₂ + 8H₂O; илүүдэл Cr₂O₇²⁻ + 6Fe²⁺ → 2Cr³⁺ + 6Fe³⁺. Ферроин: ногоон → улаан хүрэн (төгсгөлийн цэг). " +
      "OC (%) = (B − S)·N·0.003·100·1.3/m; N = 10/B (хоосон туршилтаар) → OC = 3.9·(1 − S/B)/m. 0.003 г — 1 мэкв C, 1.3 — исэлдэлтийн гарц 77 %-ийн засвар.<br>" +
      "Дихроматын > 75 % зарцуулагдвал (S < B/4) исэлдэлт бүрэн биш — жинг багасгана. <b>OM = OC × 1.724</b> (Ван Бемелен). Утгууд — сургалтын утга.",
    safety: "Конц. H₂SO₄ ба K₂Cr₂O₇ (хорт, хорт хавдар үүсгэгч, хүчтэй исэлдүүлэгч) — татах шүүгээнд, нүдний шил, хүчилд тэсвэртэй бээлий, хормогчтой. Хүчлийг ус руу хийнэ, эсрэгээр БИШ; урвал халууныг ялгаруулна. " +
      "Cr(VI)-тэй хаягдлыг тусгай саванд цуглуулна. Муфель зуухны тигелийг хавчаараар, халуун тэсвэртэй бээлийтэй барина; халуун тигелийг шууд жинлэхгүй — эксикаторт хөргөнө.",
    steps: ["Дээжийг сонгож, 105 °C-т хатаагаад 550 °C, 4 цагт шатааж LOI-г тодорхойлно.", "Ижил дээжийг 360/400 ба 950 °C-т (карбонаттай дээжид) давтаж температурын нөлөөг харьцуулна.",
      "Уолкли–Блэк: «Хоосон туршилт» → титрлэх → «Бүртгэх» (B); дараа нь дээжийг «Исэлдүүлэх» → титрлэх → «Бүртгэх» (S).",
        "Органик ихтэй (хүлэр) дээжид жинг багасгаж, дихромат 75 %-иас бага зарцуулагдахыг хангана.",
      "X дээжийг хоёр аргаар тодорхойлж, LOI ба OM(УБ)-ийн хамаарлыг самбар, графикаар унших.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "smp", n: "Хөрсний дээж", opts: SK.map((k) => [k, SMP[k][0]]), v: "cher" },
      { k: "m", n: "LOI: дээжийн жин", u: "г", min: 2, max: 10, step: 1, v: 5 },
      { k: "dry", n: "LOI: 105 °C-т урьдчилан хатаах", bool: true, v: true },
      { k: "T", n: "Зуухны температур", opts: [[360, "360 °C"], [400, "400 °C"], [550, "550 °C"], [950, "950 °C (карбонат задрана)"]], v: 550 },
      { k: "hr", n: "Шатаах хугацаа", opts: [[1, "1 цаг"], [2, "2 цаг"], [4, "4 цаг"], [8, "8 цаг"], [16, "16 цаг"]], v: 4 },
      { k: "wm", n: "УБ: дээжийн жин", u: "г", min: 0.05, max: 1, step: 0.05, v: 0.5 },
      { k: "rate", n: "Бюреткийн урсгал", opts: [["fast", "Хурдан (2 мл/с)"], ["slow", "Дуслаар (0.1 мл/с)"]], v: "fast" },
    ],
    actions: [{ k: "loi", n: "LOI: хатааж, шатааж, жинлэх", icon: "play", pri: true }, { k: "prep", n: "Исэлдүүлэх (УБ)", icon: "plus" }, { k: "blank", n: "Хоосон туршилт", icon: "plus" },
      { k: "titr", n: "Титрлэх (дарж байх)", icon: "play", hold: true }, { k: "rec", n: "Төгсгөлийн цэгийг бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ дээжүүд", icon: "shuffle" }, { k: "chk",
        n: "Дүгнэлт", icon: "check" }],
    chart: { x: "OM (Уолкли–Блэк, OC × 1.724), %", y: "LOI, %", type: "both",
      series: [{ n: "LOI 360–400 °C", c: "#2563eb" }, { n: "LOI 550 °C", c: "#ea580c" }, { n: "LOI 950 °C", c: "#7c3aed" }, { n: "1 : 1 шугам", c: "#94a3b8" }] },
    cols: ["Дээж", "Арга", "Жин, г", "Δm, г / V, мл", "LOI / OC, %", "OM, %"],
    view: view(K, { w: 16.5, h: 7.4, y: 1.3, ys: 2.4 }),
    reset() { st.seed = seed0(); st.n = 0; st.loi = []; st.wb = null; st.B = null; st.wbl = []; st.bal = 0; st.fire = 0; drip = false; truth(); X.clearRows(); X.result(null);
      K.settle(); dr.clear(); door.rotation.y = 0; glowM.emissiveIntensity = 0; cru.position.set(...PAN); cruM.color.copy(X.col(SMP[P.smp || "cher"][7])); bur.setLevel(1); flask(); balShow(0); furn(25);
        plotAll(); drawBoard(); },
    onParam(k) { if (k === "smp") { if (!K.moving) cruM.color.copy(X.col(SMP[P.smp][7])); drawBoard(); } },
    onAction(k, down) {
      if (k === "titr") { if (down && !st.wb) X.note("Эхлээд колбыг бэлтгэнэ үү («Исэлдүүлэх» эсвэл «Хоосон туршилт»)", true); drip = !!down && !!st.wb; return; }
      if (k === "loi") loi(); else if (k === "prep") prep(false); else if (k === "blank") prep(true); else if (k === "rec") rec();
      else if (k === "new") { st.seed = seed0(); st.loi = []; st.wbl = []; st.B = null; st.wb = null; truth(); flask(); plotAll(); drawBoard();
        X.note("Шинэ дээжүүд (seed), Fe²⁺-ийн шинэ уусмал — хоосон туршилтыг дахин хийнэ"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); dr.tick(dt); const w = st.wb;
      if (drip && w) { const r = RATE[P.rate]; w.V = Math.min(50, w.V + r * dt); bar.rotation.y += dt * 12;
        dropT += dt; if (dropT >= (r > 1 ? 0.1 : 0.4)) { dropT = 0; dr.add(WX, 1.46, WZ, 0.95); }
        if (w.V >= 50) { drip = false; X.note("Бюретка хоосорлоо (50 мл)", true); } if (gate(dt)) flask(); }
    },
    read() {
      const k = P.smp, w = st.wb, lw = st.wbl[st.wbl.length - 1], ll = st.loi[st.loi.length - 1];
      return [["Дээж", SMP[k][0]], ["Жингийн заалт", nf(st.bal, 4), "г"], ["LOI (сүүлийн)", ll ? `${nf(ll[5], 2)} % · ${ll[1]} °C` : "—"],
        ["Бюреткийн заалт", w ? nf(w.V, 2) : "—", "мл"], ["Колбо", !w ? "хоосон" : w.k === 2 ? "хоосон туршилт" : w.E < 2.5 ? "дихромат дутсан" : "исэлдүүлсэн"],
        ["Хоосон туршилт B", st.B == null ? "—" : nf(st.B, 2), "мл"], ["OC (УБ, сүүлийн)", lw && lw[4] >= 0 ? nf(lw[4], 2) : "—", "%"], ["OM = OC × 1.724", lw && lw[4] >= 0 ? nf(lw[4] * 1.724, 2) : "—",
          "%"]];
    },
    busy: () => K.moving > 0 || drip,
    snap: () => pack({ seed: st.seed, n: st.n, loi: st.loi, wb: st.wb, B: st.B, wbl: st.wbl, bal: st.bal }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; if (sd !== st.seed) { st.seed = sd; truth(); }
      st.n = int(s.n, 0, 1e7, 0); st.bal = num(s.bal, 0, 1000, 0); st.B = s.B == null ? null : num(s.B, 0, 50, 20);
      st.loi = rowsOf(s.loi, 40, 6).map((r) => [int(r[0], 0, SK.length - 1, 0), oneOf(r[1], [360, 400, 550, 950], 550), oneOf(r[2], [1, 2, 4, 8, 16], 4), r[3] ? 1 : 0, num(r[4], 0, 20, 5), num(r[5], -10,
        100, 0)]);
      st.wbl = rowsOf(s.wbl, 40, 7).map((r) => [int(r[0], 0, SK.length - 1, 0), num(r[1], 0, 2, 0.5), num(r[2], 0, 50, 0), num(r[3], 0, 50, 0), num(r[4], -1, 200, -1), r[5] ? 1 : 0, num(r[6], 0, 60, 0)]);
      const w = s.wb; st.wb = w && typeof w === "object" ? { k: oneOf(w.k, [1, 2], 1), si: int(w.si, -1, SK.length - 1, -1), m: num(w.m, 0, 2, 0), E: num(w.E, 0, 10, 10), V: num(w.V, 0, 50, 0) } : null;
      drip = false; K.settle(); door.rotation.y = 0; glowM.emissiveIntensity = 0; st.fire = 0; cru.position.set(...PAN); balShow(st.bal); furn(25); flask(); plotAll(); drawBoard();
    },
    dispose() {},
  };
};

/* ======================= humus — ялзмагжилт: инкубаци, C:N, Q₁₀, чийг, ялзмагийн хэлбэр (мулль, модер, мор) ======================= */
M.humus = (X, K, B, G) => {
  const P = X.p, SM = K.small, LOW = GK.isLow();
  // [нэр, C:N, амархан задрах хэсэг, лигнин, өнгө] — сургалтын утга
  const LIT = { alf: ["Царгасны иш, навч", 15, 0.62, 0.07, "#7c9a3a"], gr: ["Хээрийн өвс (хялгана)", 32, 0.45, 0.12, "#c2b280"], str: ["Улаан буудайн сүрэл", 80, 0.35, 0.18, "#e0c068"],
    pine: ["Нарсны шилмүүс", 95, 0.25, 0.3, "#8b5a2b"], saw: ["Модны үртэс", 400, 0.08, 0.28, "#d2a679"] };
  // [нэр, pH муж, O давхаргын C:N муж, хөрсний амьтны идэвх]
  const SOIL = { st: ["Хээрийн хар шороо (Сэлэнгэ)", [6.8, 7.6], [11, 16], 1], fo: ["Ойн саарал хөрс (Хэнтий)", [5.0, 6.0], [16, 26], 0.55], ta: ["Тайгын хүчиллэг хөрс (Хөвсгөл)", [3.9, 4.8], [25, 40],
    0.15] };
  const FN = ["Мулль", "Модер", "Мор"], FK = ["mull", "moder", "mor"], LK = Object.keys(LIT), SKs = Object.keys(SOIL), L0 = 450; // 1 г ялзмаг ≈ 450 мг C
  const st = { seed: seed0(), runs: [], ids: [], n: 0, ol: [] };
  let tr = null, anim = 0, animD = 0;
  const OD = [15, 30, 60, 90, 120]; // тор уутыг авах хоногууд (Олсоны цуврал)
  function truth() {
    const R = rx(hash(st.seed, "humus")); tr = { q10: 1.8 + R(), kl: 0.045 * (0.9 + 0.2 * R()), kr: 0.0035, site: {} };
    SKs.forEach((k) => { const s = SOIL[k]; tr.site[k] = { pH: +lerp(s[1][0], s[1][1], R()).toFixed(1), cn: +lerp(s[2][0], s[2][1], R()).toFixed(1) }; });
  }
  const formOf = (k) => { const s = tr.site[k]; return s.pH >= 5.5 && s.cn <= 22 ? 0 : s.pH < 4.5 || s.cn >= 30 ? 2 : 1; };
  // задралын хурдны коэффициент f = f(T)·f(W)·f(N)·f(амьтан)
  function rate(lit, T, W, N, soil) {
    const fT = T <= 0 ? 0.04 : Math.pow(tr.q10, (T - 20) / 10), fW = W <= 60 ? Math.pow(W / 60, 1.3) : 1 - 0.0115 * (W - 60), fN = N ? 1 : clamp(Math.sqrt(30 / LIT[lit][1]), 0.3, 1);
    return fT * fW * fN * (0.65 + 0.35 * SOIL[soil][3]);
  }
  const remF = (lit, f, t) => { const [, , fl, lg] = LIT[lit]; return fl * Math.exp(-tr.kl * f * t) + (1 - fl) * Math.exp(-tr.kr * (1 - 0.8 * lg) * f * t); };
  const humC = (lit) => 0.12 + 0.6 * LIT[lit][3];
  const cnAt = (lit, N, r) => { const c0 = N ? Math.max(12, LIT[lit][1] * 0.55) : LIT[lit][1]; return 10 + (c0 - 10) * Math.pow(r, 1.2); };
  function simulate() {
    const lit = P.lit, T = +P.T, W = +P.W, N = P.N ? 1 : 0, soil = P.soil, D = +P.days, f = rate(lit, T, W, N, soil), R = rx(hash(st.seed, "run", st.n++)), nz = 1 + (R() - 0.5) * 0.04;
    const r = remF(lit, f, D), r1 = L0 * (1 - remF(lit, f, 1)) * (1 - humC(lit)) * nz, co2 = (1 - r) * (1 - humC(lit)) * 100, cn = cnAt(lit, N, r);
    const c0 = N ? Math.max(12, LIT[lit][1] * 0.55) : LIT[lit][1], nmin = L0 / c0 - L0 * r / cn;
    const run = [LK.indexOf(lit), T, W, N, SKs.indexOf(soil), D, +r1.toFixed(3), +co2.toFixed(2), +(r * 100).toFixed(2), +cn.toFixed(1), +nmin.toFixed(2), +(f).toFixed(5)];
    st.runs.push(run); if (st.runs.length > 30) st.runs.shift(); return run;
  }
  const q10est = () => { const R = st.runs; for (let a = R.length - 1; a >= 0; a--) for (let b = a - 1; b >= 0; b--) { const p = R[a], q = R[b];
    if (p[0] === q[0] && p[2] === q[2] && p[3] === q[3] && p[4] === q[4] && p[1] > 0 && q[1] > 0 && Math.abs(p[1] - q[1]) >= 10) return Math.pow(p[6] / q[6], 10 / (p[1] - q[1])); } return NaN; };
  const lbl = (r) => `${LIT[LK[r[0]]][0].split(" ")[0]} ${r[1]}°C ${r[2]}%${r[3] ? " +N" : ""}`;
  // Олсоны цуврал: 5 уутыг 15…120 хоногт авч жинлэнэ; ln(M/M₀) = a − k·t (OLS). 2 сангийн задрал тул шулуун биш — r² < 1, a < 0
  function olson() {
    const lit = P.lit, T = +P.T, W = +P.W, N = P.N ? 1 : 0, soil = P.soil, f = rate(lit, T, W, N, soil), R = rx(hash(st.seed, "ol", st.n++));
    const ms = OD.map((d) => clamp(remF(lit, f, d) * (1 + (R() - 0.5) * 0.03), 0.001, 1)), fit = BIZ.ols(OD, ms.map((m) => Math.log(m)));
    const k = fit.ok ? Math.max(0, -fit.b[1]) : 0, r2 = fit.ok ? clamp(fit.r2, 0, 1) : 0;
    const o = [LK.indexOf(lit), T, W, N, SKs.indexOf(soil), +k.toFixed(6), +r2.toFixed(4), ...ms.map((m) => +(m * 100).toFixed(2))];
    st.ol.push(o); if (st.ol.length > 10) st.ol.shift(); return o;
  }
  const olKey = (o) => o.slice(0, 5).join("|"), half = (k) => (k > 1e-6 ? nf(Math.LN2 / k, 0) : "—");

  /* ---------- 3D: инкубатор, жин, C:N анализатор, хөрсний монолит ---------- */
  const IX = -5.0, IZ = -1.3, JX = [-5.8, -5.0, -4.2], JY = 1.22, JZ = -1.15;
  // нээлттэй урдтай шүүгээ (дотор нь савнууд харагдана) + шилэн хаалга
  const inc = K.sculpt("gslb-inc", (s) => s.box(2.9, 0.2, 1.9, 0, 0, 0, "#e5e7eb").box(2.9, 0.22, 1.9, 0, 2.48, 0, "#e5e7eb").box(0.12, 2.3, 1.9, -1.39, 0.2, 0, "#e5e7eb")
    .box(0.12, 2.3, 1.9, 1.39, 0.2, 0, "#e5e7eb").box(2.7, 2.3, 0.06, 0, 0.2, -0.92, "#cbd5e1").box(2.66, 0.05, 1.7, 0, JY - 0.05, 0.05, "#94a3b8", { m: 1 })
    .box(2.66, 0.05, 1.7, 0, 0.55, 0.05, "#94a3b8", { m: 1 }).box(0.08, 0.4, 0.08, 1.2, 1.1, 0.98, "#475569"));
  K.put(inc, IX, 0, IZ); X.tag(inc, "Инкубатор (термостат) — тогтмол температур, харанхуй");
  const door = X.box(2.6, 2.3, 0.03, X.glass()); X.add(door, IX, 0.2, IZ + 0.96);
  const iscr = X.screen(1.0, 0.24, { px: 360 }); X.add(iscr.mesh, IX, 2.56, IZ + 0.97);
  const jars = JX.map((x) => { const g0 = new T.Group(); X.add(g0, x, JY, JZ);
    const gl = X.cyl(0.3, 0.3, 0.82, X.glass(), { open: true, seg: 30 }); g0.add(gl); X.tag(gl, "Инкубацийн сав: 100 г хөрс + 1 г ялзмагийн уут + NaOH-ийн CO₂ шингээгч");
    const soil = X.cyl(0.28, 0.28, 0.26, "#4a3a2c"); g0.add(soil); const bag = X.box(0.34, 0.06, 0.3, "#c2b280"); bag.position.set(-0.04, 0.26, 0); g0.add(bag);
    const vial = X.cyl(0.07, 0.07, 0.22, "#e0f2fe", { op: 0.8 }); vial.position.set(0.16, 0.26, 0.05); g0.add(vial); const lid = X.cyl(0.32, 0.32, 0.05, "#334155"); lid.position.y = 0.82; g0.add(lid);
    return { g: g0, bag, soil }; });
  const bub = G.parts(LOW ? 24 : 48, { size: 0.045, color: "#e2e8f0" }), BN = bub.n, bq = Array.from({ length: BN }, (_, i) => [((i * 0.618) % 1) * 0.4 - 0.2, (i * 0.37) % 1,
    ((i * 0.29) % 1) * 0.4 - 0.2]);
  const BX = -1.9, BZ = -1.8;
  K.put(K.sculpt("gslb-bal", (s) => s.rbox(1.6, 0.34, 1.5, 0.06, 0, 0, 0, "#e5e7eb").box(1.45, 0.04, 0.14, 0, 0.33, 0.68, "#cbd5e1").cyl(0.34, 0.34, 0.03, 0, 0.35, -0.05, "#cbd5e1", { m: 1 })), BX, 0, BZ);
  const bscr = X.screen(0.86, 0.22, { px: 320 }); X.add(bscr.mesh, BX, 0.17, BZ + 0.76);
  const bag = K.sculpt("gslb-lbag", (s) => s.rbox(0.62, 0.1, 0.5, 0.04, 0, 0, 0, "#f5f5f4").box(0.56, 0.02, 0.44, 0, 0.1, 0, "#d6d3d1")); X.add(bag, BX, 0.38, BZ - 0.05); X.tag(bag,
    "Ялзмагийн тор уут (1 мм нүхтэй) — үлдсэн масс жинлэх");
  const fill = new T.Mesh(K.boxGeo(), K.own("#c2b280", { r: 0.95 })); fill.scale.set(0.5, 0.06, 0.4); X.add(fill, BX, 0.43, BZ - 0.05);
  const cnd = dev(X, { x: 0.0, z: -1.95, w: 2.1, h: 1.0, d: 1.4, label: "C:N анализатор", tag: "Хуурай шаталтын C, N анализатор (CO₂, N₂ детектор)", knobs: [[-0.75, 0.3]] });
  const MX = 2.05, MZ = 0.6, MW = 1.0, MD = 0.34;
  K.put(K.sculpt("gslb-mst", (s) => s.rbox(1.5, 0.1, 0.7, 0.03, 0, 0, 0, "#57534e").box(0.08, 3.2, 0.08, -0.6, 0.1, -0.25, "#78716c")), MX, 0, MZ);
  // хөрсний монолит: [нэр, зузаан (дм), өнгө] дээрээс доош
  const HZ = [[["L", 0.05, "#a3a35a"], ["A₁", 0.95, "#2b2118"], ["AB", 0.5, "#4a3728"], ["B", 0.85, "#7a5a3a"], ["C", 0.55, "#a08060"]],
    [["L", 0.1, "#b08850"], ["F", 0.16, "#6b4a2a"], ["H", 0.12, "#2a1d14"], ["A₁", 0.4, "#4a3a2c"], ["B", 1.12, "#8a6a4a"], ["C", 0.9, "#a68a6a"]],
    [["L", 0.15, "#b0884a"], ["F", 0.3, "#5c4022"], ["H", 0.24, "#1c140e"], ["E", 0.36, "#c9c2b8"], ["Bhs", 0.6, "#8b4513"], ["C", 1.25, "#9c8a72"]]];
  const mono = HZ.map((hz, q) => { const g0 = new T.Group(); X.add(g0, MX, 0.1, MZ);
    const m = K.sculpt("gslb-mono" + q, (s) => { let y = 2.9; for (const [, h, c] of hz) { y -= h; s.box(MW, h, MD, 0, Math.max(0, y), 0, c); }
      if (q === 0) for (let k = 0; k < 5; k++) s.tor(0.09, 0.022, -0.3 + k * 0.15, 2.3 - (k % 3) * 0.28, MD / 2, "#e88b8b", { arc: Math.PI * 1.3, rz: k });
      if (q === 2) for (let k = 0; k < 14; k++) s.rod([-0.45 + k * 0.065, 2.62 - (k % 4) * 0.08, MD / 2 + 0.002], [-0.4 + k * 0.065, 2.32 + (k % 3) * 0.05, MD / 2 + 0.002], 0.006, "#f5f5f4"); });
    g0.add(m); X.tag(m, `Хөрсний монолит — ${FN[q]} хэлбэр (давхаргыг дарж харна)`); let y = 2.9;
    for (const [nm, h] of hz) { y -= h; const t = K.text(nm, { h: 0.19, size: 48, color: "#0f172a", bg: "#f8fafc" }); t.position.set(MW / 2 + 0.16, Math.max(0.05, y + h / 2), 0.02); g0.add(t); }
    g0.visible = false; return g0; });
  const bd = board(G, { at: [5.75, 0, -2.0], w: 5.0, ry: -0.36, title: "Ялзмагжилт — самбар" });
  K.label("Инкубатор", [IX, 3.0, IZ + 0.6]); K.label("Хөрсний монолит", [MX, 3.35, MZ]); K.label("C:N анализатор", [0.0, 1.3, -1.95], { wide: true }); K.label("Жин", [BX, 0.95, BZ], { wide: true });
  const gate = KIT.gate(10);

  function scene() {
    const s = P.soil, f = formOf(s); mono.forEach((g0, q) => { g0.visible = q === f; });
    const last = st.runs.slice(-3); jars.forEach((j, q) => { const r = last[q]; j.g.visible = true; j.bag.material = X.mat(r ? LIT[LK[r[0]]][4] : "#d6d3d1"); j.bag.scale.set(1, 1, r ? clamp(r[8] / 100,
      0.3, 1) : 1); });
    const lr = st.runs[st.runs.length - 1]; fill.material.color.copy(X.col(LIT[P.lit][4])); fill.scale.set(0.5 * (lr ? clamp(Math.sqrt(lr[8] / 100), 0.3, 1) : 1), 0.06, 0.4);
    lcd(bscr, lr ? nf(lr[8] / 100, 4) : nf(1, 4), "г", "", ""); lcd(cnd.scr, lr ? nf(lr[9], 1) : "—", "C:N", lr ? `${lr[5]} хоногийн дараа` : "дээж алга",
      lr ? `N ${lr[10] >= 0 ? "+" : ""}${nf(lr[10], 1)} мг` : "", lr && lr[10] < 0 ? "#fca5a5" : "#86efac");
    screen();
  }
  function screen() { lcd(iscr, `${nf(+P.T, 0)} °C`, "", `чийг ${P.W} % УББ`, anim > 0 ? `${Math.round(animD * (1 - anim / 2.5))} хоног` : "бэлэн"); }
  function plotAll() {
    const R = st.runs.slice(-6), PAL6 = ["#2563eb", "#dc2626", "#16a34a", "#9333ea", "#ea580c", "#0891b2"], O = st.ol[st.ol.length - 1];
    const ser = R.map((r, q) => ({ n: lbl(r), c: PAL6[q] }));
    if (O) ser.push({ n: `Уут: ${lbl(O)} · k ${nf(O[5] * 365, 2)}/жил`, c: "#0f172a" });
    X.chartCfg({ series: ser.length ? ser : [{ n: "Инкубаци хийгээгүй", c: "#94a3b8" }] });
    R.forEach((r, q) => { const lit = LK[r[0]], f = r[11], pts = []; for (let d = 0; d <= r[5]; d += Math.max(1, Math.round(r[5] / 30))) pts.push([d, +(remF(lit, f, d) * 100).toFixed(2)]); X.plotSet(q,
      pts); });
    if (O) X.plotSet(R.length, [[0, 100], ...OD.map((d, q) => [d, O[7 + q]])]);
  }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, q = q10est(); bhead(c, W, H, "Амьсгал ба температур · ялзмагийн хэлбэр", `Q₁₀ = (R₂/R₁)^(10/(T₂ − T₁)) — тооцоолсон: ${nf(q, 2)}`);
    const PAL = { alf: "#16a34a", gr: "#ca8a04", str: "#ea580c", pine: "#7c2d12", saw: "#64748b" }, S = [];
    LK.forEach((k, li) => { const pts = st.runs.filter((r) => r[0] === li && r[1] > 0).map((r) => [r[1], r[6]]); if (pts.length) S.push({ pts: pts.sort((a, b) => a[0] - b[0]), c: PAL[k], w: 3, dots: true,
      n: LIT[k][0].split(" ")[0] }); });
    if (!S.length) S.push({ pts: [[0, 0], [35, 0]], c: "#cbd5e1", w: 1, n: "өгөгдөл алга" });
    KIT.plot(c, 16, 80, 540, H - 130, S, { xr: [0, 35], s: 20, xl: "T, °C", yl: "CO₂-C, мг/хоног (1-р хоног)", legend: true });
    const x0 = 580, cw = [120, 92, 92, 120], hd = ["Хэлбэр", "C:N", "pH", "Амьтан"], rows = [["Мулль", "< 20", "> 5.5", "хорхой их"], ["Модер", "20–30", "4.5–5.5", "үе хөл"], ["Мор", "> 30", "< 4.5",
      "мөөг"]];
    let x = x0; c.fillStyle = "#e2e8f0"; c.fillRect(x0, 92, W - x0 - 20, 42); hd.forEach((t, k) => { tx(c, t, x + 8, 113, { s: 20, w: 800, c: "#1e3a8a", max: cw[k] - 10 }); x += cw[k]; });
    rows.forEach((r, i) => { let xx = x0; r.forEach((t, k) => { tx(c, t, xx + 8, 162 + i * 52, { s: 21, w: k ? 600 : 800, c: "#334155", max: cw[k] - 10 }); xx += cw[k]; }); });
    const s = tr.site[P.soil]; tx(c, SOIL[P.soil][0], x0, 340, { s: 22, w: 800, c: "#0f172a", max: W - x0 - 20 });
    tx(c, `pH(H₂O) ${nf(s.pH, 1)} · O давхаргын C:N ${nf(s.cn, 1)}`, x0, 376, { s: 22, c: "#334155", max: W - x0 - 20 });
    const id = st.ids.filter((r) => r[0] === SKs.indexOf(P.soil)).pop(); tx(c, id ? `Таны тодорхойлолт: ${FN[id[1]]} ${id[2] ? "✓" : "✗"}` : "Хэлбэрийг тодорхойлоогүй", x0, 416, { s: 22, w: 800,
      c: id ? (id[2] ? "#15803d" : "#dc2626") : "#64748b", max: W - x0 - 20 });
    const O = st.ol[st.ol.length - 1]; tx(c, "Тор уутны цуврал (Олсон)", x0, 470, { s: 22, w: 800, c: "#1e3a8a", max: W - x0 - 20 });
    tx(c, O ? `k = ${nf(O[5] * 365, 2)} /жил · t½ = ${half(O[5])} хоног · r² = ${nf(O[6], 3)}` : "Цуврал жинлэлт хийгээгүй", x0, 506, { s: 21, c: O ? "#0f172a" : "#64748b",
      max: W - x0 - 20 });
    bd.dirty();
  }
  function score() {
    const R = st.runs, q = q10est(), c1 = Number.isFinite(q) && Math.abs(q - tr.q10) <= 0.25;
    const grp = (f, key) => { const m = new Map(); R.forEach((r) => { const k = f(r); const s = m.get(k) || new Set(); s.add(key(r)); m.set(k, s); }); return Math.max(0,
      ...[...m.values()].map((s) => s.size)); };
    const c2 = grp((r) => [r[0], r[1], r[3], r[4]].join("|"), (r) => r[2]) >= 3, c3 = grp((r) => [r[1], r[2], r[3], r[4]].join("|"), (r) => r[0]) >= 3;
    const c4 = R.some((a) => LIT[LK[a[0]]][1] >= 80 && a[3] && R.some((b) => b[0] === a[0] && !b[3] && b[1] === a[1] && b[2] === a[2] && b[4] === a[4]));
    const good = new Set(st.ids.filter((r) => r[2]).map((r) => r[0])), c5 = good.size >= 2, lg = R.filter((r) => r[5] >= 90), c6 = lg.length > 0;
    const OK = new Map(); st.ol.forEach((o) => OK.set(olKey(o), o)); const c7 = OK.size >= 2, ks = [...OK.values()].slice(-3);
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0) + (c7 ? 10 : 0), h = lg.length ? lg[lg.length - 1] : null;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Q₁₀ = ${nf(q, 2)} (жинхэнэ ${nf(tr.q10, 2)}, ±0.25, 20)<br>${ok(c2)} Ижил нөхцөлд ≥ 3 чийгийг харьцуулсан (15)<br>` +
      `${ok(c3)} Ижил нөхцөлд ≥ 3 ялзмагийн төрлийг (C:N) харьцуулсан (15)<br>${ok(c4)} C:N өндөр ялзмагт эрдэс N нэмсэн ба нэмээгүйг харьцуулсан (15)<br>` +
      `${ok(c5)} ${good.size} хөрсний ялзмагийн хэлбэрийг зөв тодорхойлсон (≥ 2, 15)<br>${ok(c6)} ≥ 90 хоногийн инкубаци (10)` +
      (h ? ` — ${lbl(h)}: үлдсэн ${nf(h[8], 1)} %, ялзмагжих коэф. ≈ ${nf(humC(LK[h[0]]), 2)}` : "") +
      `<br>${ok(c7)} Олсоны k-г ≥ 2 нөхцөлд тооцсон (10)` + (ks.length ? " — " + ks.map((o) => `${lbl(o)}: ${nf(o[5] * 365, 2)}/жил`).join("; ") : "") +
      "<br>Лавлах: Q₁₀ ≈ 2 (1.5–3); чийг УББ-ын 50–70 %-д задрал хамгийн хурдан; C:N > 25–30 бол бичил биетэн N-ийг шингээж (иммобилизаци), N нэмэхэд задрал хурдасна. Сургалтын утга.");
    X.step(5);
  }
  return {
    title: "Хөрсний ялзмаг: задралын хурд, C:N, Q₁₀, ялзмагийн хэлбэр",
    goal: "Ургамлын үлдэгдлийг <b>инкубацийн</b> саванд задлуулж, ялгарах <b>CO₂-C</b>, үлдсэн масс, <b>C:N</b> харьцааг хэмжих; задралын хурд <b>температур (Q₁₀)</b>, <b>чийг</b>, " +
      "ялзмагийн төрөл, эрдэс N-ээс хэрхэн хамаарахыг тогтоох; хөрсний монолит, pH, C:N-ээр <b>мулль, модер, мор</b> хэлбэрийг тодорхойлох.",
    kit: ["Инкубатор (0–35 °C), инкубацийн сав, NaOH-ийн CO₂ шингээгч", "Ялзмагийн тор уут, аналитик жин", "Хуурай шаталтын C:N анализатор", "5 төрлийн ургамлын үлдэгдэл (C:N 15–400)",
      "Эрдэс бордоо NH₄NO₃", "Хөрсний монолит: хээр, ой, тайга"],
    theory: "<b>Задрал</b> — 2 сангийн загвар: L(t)/L₀ = f<sub>л</sub>·e<sup>−k<sub>л</sub>·f·t</sup> + (1 − f<sub>л</sub>)·e<sup>−k<sub>у</sub>·f·t</sup> (амархан ба удаан задрах хэсэг, лигнин удаашруулна). " +
      "Ялзмагжих коэффициент h ≈ 0.12 + 0.6·лигнин — задарсан C-ийн h хэсэг ялзмаг болж, үлдсэн нь CO₂ болно.<br>" +
      "<b>Олсоны тогтмол:</b> тор уутыг цувруулан авч ln(M/M₀) = −k·t шулуунаар k (1/жил), хагас задрах хугацаа t½ = ln 2/k-г олно; " +
      "амархан задрах хэсэг эхэндээ хурдан алга болдог тул хугацаа уртсах тусам k буурч, шулуун биш (r² < 1) болно.<br>" +
      "<b>Температур:</b> f(T) = Q₁₀<sup>(T − 20)/10</sup>; Q₁₀ = (R₂/R₁)<sup>10/(T₂ − T₁)</sup> — эхний хоногийн амьсгалаар (субстрат дуусаагүй үед) тооцно. " +
      "<b>Чийг:</b> усны хамгийн их багтаамжийн (УББ) 50–70 %-д хамгийн их; хуурайд — бичил биетэн идэвхгүй, хэт нойтонд — O₂ дутна.<br>" +
      "<b>C:N:</b> бичил биетний C:N ≈ 8–10, ашиглалтын үр ашиг ≈ 0.4 тул C:N > 25–30 ялзмаг задрахад хөрсний эрдэс N шингэнэ (иммобилизаци); C:N < 20 бол N ялгарна (эрдэсжилт).<br>" +
      "<b>Ялзмагийн хэлбэр:</b> мулль (C:N < 20, pH > 5.5, шороон хорхой — L нимгэн, A₁ зузаан), модер (20–30, pH 4.5–5.5, L-F-H нимгэн), мор (> 30, pH < 4.5, мөөгөнцөр — зузаан F, H, хурц хил, E үе). Сургалтын утга.",
    safety: "NaOH-ийн шингээгч идэмхий — бээлий, нүдний шил. Ялзмагийн дээжинд хөгц мөөг ургадаг тул инкубацийн савыг амны хаалттай нээнэ. " +
      "Монолитыг хээрээс авахдаа хөрсний зүсэлтийн хана нурахаас болгоомжилж, 1.2 м-ээс гүн нүхэнд бэхэлгээгүй орохгүй; ойд хачигнаас хамгаална.",
    steps: ["Ялзмагийн төрөл, 20 °C, 60 % чийгийг сонгож «Инкубаци»-г ажиллуулж, CO₂-C ба үлдсэн массыг уншина.", "Ижил ялзмагийг 10 ба 30 °C-т давтаж Q₁₀-ийг тооцно.",
      "Чийгийг 20 → 60 → 100 % болгож хамаарлыг тогтооно; «Уутны цуврал»-аар Олсоны k ба t½-ийг 2 нөхцөлд тооцно.",
      "Царгас, сүрэл, үртэсийг харьцуулж, C:N өндөр үлдэгдэлд эрдэс N нэмнэ.",
      "Хөрс бүрийн монолит, pH, C:N-ийг харж ялзмагийн хэлбэрийг сонгоод «Тодорхойлох»; ≥ 90 хоногийн инкубаци хийнэ.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "lit", n: "Ургамлын үлдэгдэл", opts: LK.map((k) => [k, `${LIT[k][0]} (C:N ${LIT[k][1]})`]), v: "gr" },
      { k: "T", n: "Температур", u: "°C", min: 0, max: 35, step: 5, v: 20 },
      { k: "W", n: "Чийг (УББ-ын %)", u: "%", min: 10, max: 100, step: 10, v: 60 },
      { k: "N", n: "Эрдэс N нэмэх (NH₄NO₃)", bool: true, v: false },
      { k: "days", n: "Инкубацийн хугацаа", u: "хоног", min: 10, max: 120, step: 10, v: 60 },
      { k: "soil", n: "Хөрс (монолит)", opts: SKs.map((k) => [k, SOIL[k][0]]), v: "st" },
      { k: "form", n: "Таны тодорхойлсон хэлбэр", opts: FK.map((k, q) => [k, FN[q]]), v: "mull" },
    ],
    actions: [{ k: "run", n: "Инкубаци", icon: "play", pri: true }, { k: "ser", n: "Уутны цуврал", icon: "plus" }, { k: "id", n: "Хэлбэр тодорхойлох", icon: "check" },
      { k: "new", n: "Шинэ туршилт", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хоног", y: "Ялзмагийн үлдсэн масс, %", type: "line", yr: [0, 100], series: [{ n: "Инкубаци хийгээгүй", c: "#94a3b8" }] },
    cols: ["Үлдэгдэл", "T, °C", "Чийг, %", "N", "Хоног", "CO₂-C 1-р хоног, мг", "CO₂-C нийт, %", "Үлдсэн, %", "C:N"],
    view: view(K, { w: 16.5, h: 7.6, y: 1.4, ys: 2.5 }),
    reset() { st.seed = seed0(); st.runs = []; st.ids = []; st.ol = []; st.n = 0; anim = 0; truth(); X.clearRows(); X.result(null); bub.g.visible = false; plotAll(); scene(); drawBoard(); },
    onParam(k) { if (k === "soil" || k === "lit") { scene(); drawBoard(); } else if (k === "T" || k === "W") screen(); },
    onAction(k) {
      if (k === "run") { const r = simulate(); anim = 2.5; animD = r[5]; bub.g.visible = true;
        X.row([LIT[P.lit][0], r[1], r[2], r[3] ? "+N" : "—", r[5], nf(r[6], 2), nf(r[7], 1), nf(r[8], 1), nf(r[9], 1)]);
        X.note(`${lbl(r)}: эхний хоногт ${nf(r[6], 2)} мг C, ${r[5]} хоногт үлдсэн ${nf(r[8], 1)} %, C:N ${nf(r[9], 1)}, N ${r[10] >= 0 ? "эрдэсжилт" : "иммобилизаци"} ${nf(Math.abs(r[10]), 1)} мг`);
        plotAll(); scene(); drawBoard(); X.step(0); if (Number.isFinite(q10est())) X.step(1); if (r[5] >= 90) X.step(4); }
      else if (k === "ser") { const o = olson(), last = o[11]; anim = 2.5; animD = OD[OD.length - 1]; bub.g.visible = true;
        X.row([`${LIT[P.lit][0]} (цуврал)`, o[1], o[2], o[3] ? "+N" : "—", `${OD[0]}–${animD}`, `k ${nf(o[5] * 365, 2)}/жил`, `t½ ${half(o[5])} хоног`, nf(last, 1), `r² ${nf(o[6], 3)}`]);
        X.note(`Олсон: ${OD.map((d, q) => `${d} хоногт ${nf(o[7 + q], 1)} %`).join(", ")} → k = ${nf(o[5] * 365, 2)}/жил, t½ = ${half(o[5])} хоног, r² = ${nf(o[6], 3)}`);
        plotAll(); drawBoard(); X.step(2); }
      else if (k === "id") { const s = SKs.indexOf(P.soil), g0 = FK.indexOf(P.form), t = formOf(P.soil), okk = g0 === t ? 1 : 0; st.ids.push([s, g0, okk]); if (st.ids.length > 20) st.ids.shift();
        X.note(okk ? `Зөв: ${SOIL[P.soil][0]} — ${FN[t]}` : `Буруу: pH ${nf(tr.site[P.soil].pH, 1)}, C:N ${nf(tr.site[P.soil].cn, 1)} — шалгуурыг дахин харна уу`, !okk); drawBoard(); X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.runs = []; st.ids = []; st.ol = []; truth(); plotAll(); scene(); drawBoard(); X.note("Шинэ туршилт (seed) — Q₁₀ ба талбайн утгууд шинэчлэгдэв"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (anim <= 0) return; anim = Math.max(0, anim - dt); const j = jars[Math.min(2, st.runs.slice(-3).length - 1)], p = j ? j.g.position : null;
      for (let i = 0; i < BN; i++) { const q = bq[i]; q[1] = (q[1] + dt * (0.5 + (i % 5) * 0.12)) % 1; if (p) bub.set(i, p.x + q[0], p.y + 0.3 + q[1] * 0.48, p.z + q[2]); } bub.flush();
      if (gate(dt) || anim === 0) screen(); if (anim === 0) bub.g.visible = false;
    },
    read() {
      const r = st.runs[st.runs.length - 1], q = q10est(), s = tr.site[P.soil], id = st.ids[st.ids.length - 1], O = st.ol[st.ol.length - 1];
      return [["Сүүлийн инкубаци", r ? lbl(r) : "—"], ["1-р хоногийн CO₂-C", r ? nf(r[6], 2) : "—", "мг/хоног"], ["Үлдсэн масс", r ? nf(r[8], 1) : "—", "%"], ["C:N (эцэст)", r ? nf(r[9], 1) : "—"],
        ["Цэвэр N (+ эрдэсжилт)", r ? nf(r[10], 1) : "—", "мг"], ["Q₁₀ (тооцоолсон)", nf(q, 2)], ["Талбай: pH · C:N", `${nf(s.pH, 1)} · ${nf(s.cn, 1)}`],
        ["Сүүлийн тодорхойлолт", id ? `${FN[id[1]]} ${id[2] ? "✓" : "✗"}` : "—"],
        ["Олсоны k · t½", O ? `${nf(O[5] * 365, 2)}/жил · ${half(O[5])} хоног` : "—"]];
    },
    busy: () => anim > 0,
    snap: () => pack({ seed: st.seed, runs: st.runs, ids: st.ids, n: st.n, ol: st.ol }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; if (sd !== st.seed) { st.seed = sd; truth(); }
      st.n = int(s.n, 0, 1e7, 0);
      st.runs = rowsOf(s.runs, 30, 12).map((r) => [int(r[0], 0, LK.length - 1, 0), num(r[1], 0, 35, 20), num(r[2], 10, 100, 60), r[3] ? 1 : 0, int(r[4], 0, SKs.length - 1, 0), int(r[5], 0, 1000, 60),
        num(r[6], 0, 1e4, 0), num(r[7], 0, 100, 0), num(r[8], 0, 100, 100), num(r[9], 0, 1000, 20), num(r[10], -1e3, 1e3, 0), num(r[11], 0, 100, 1)]);
      st.ids = rowsOf(s.ids, 20, 3).map((r) => [int(r[0], 0, SKs.length - 1, 0), int(r[1], 0, 2, 0), r[2] ? 1 : 0]);
      st.ol = rowsOf(s.ol, 10, 12).map((r) => [int(r[0], 0, LK.length - 1, 0), num(r[1], 0, 35, 20), num(r[2], 10, 100, 60), r[3] ? 1 : 0, int(r[4], 0, SKs.length - 1, 0),
        num(r[5], 0, 1, 0), num(r[6], 0, 1, 0), ...r.slice(7, 12).map((v) => num(v, 0, 100, 100))]);
      anim = 0; bub.g.visible = false; plotAll(); scene(); drawBoard();
    },
    dispose() {},
  };
};

/* ======================= fert — үржил шим: NPK шинжилгээ, хасах ба тунгийн туршилт, Либигийн торх, бордооны тооцоо ======================= */
M.fert = (X, K, B, G) => {
  const P = X.p, SM = K.small, LOW = GK.isLow();
  const PR = { wheat: 850, urea: 2100, an: 1900, map: 2700, kcl: 1800 }; // ₮/кг — сургалтын үнэ
  const NS = { urea: ["Мочевин CO(NH₂)₂", 0.46], an: ["Аммонийн шүрс NH₄NO₃", 0.34] }, EL = ["N", "P", "K"], ELN = ["N", "P₂O₅", "K₂O"];
  const OMN = ["Хяналт", "NPK", "PK (−N)", "NK (−P)", "NP (−K)"], MUL = [0, 0.5, 1, 1.5, 2], PC = ["#a8a29e", "#16a34a", "#2563eb", "#dc2626", "#7c3aed"];
  const st = { seed: seed0(), test: 0, calc: 0, season: 0, tr: [], fit: [] };
  let sl = null; // хөрсний үнэн утга (seed)
  function truth() { const R = rx(hash(st.seed, "fert")); sl = { N: 18 + 40 * R(), P: 7 + 24 * R(), K: R() < 0.25 ? 60 + 40 * R() : 110 + 190 * R() }; }
  // Митчерлих: f = 1 − e^(−c(b + x)); Либиг — хамгийн бага хүчин зүйл, Митчерлих–Бауле — үржвэр
  const fN = (n) => 1 - Math.exp(-0.022 * (sl.N + 0.55 * n)), fP = (p) => 1 - Math.exp(-0.053 * (sl.P + 0.45 * p / 2.6)), fK = (k) => 1 - Math.exp(-0.012 * (sl.K + 0.5 * k / 2.6));
  const fW = (r) => clamp((r - 80) / 250, 0.05, 1);
  const yld = (n, p, k, rain = +P.rain, mdl = P.mdl) => 4.5 * fW(rain) * (mdl === "lb" ? Math.min(fN(n), fP(p), fK(k)) : fN(n) * fP(p) * fK(k));
  function prods(n, p, k, src = P.nsrc) { const ap = p / 0.52, nr = Math.max(0, n - 0.12 * ap), nn = nr / NS[src][1], kc = k / 0.6; return { ap, nn, kc, cost: ap * PR.map + nn * PR[src] + kc * PR.kcl }; }
  const profit = (n, p, k) => yld(n, p, k) * 1000 * PR.wheat - prods(n, p, k).cost;
  function optimum() { let b = { v: -Infinity, n: 0, p: 0, k: 0 }; for (let n = 0; n <= 150; n += 10) for (let p = 0; p <= 120; p += 10) for (let k = 0; k <= 120; k += 10) { const v = profit(n, p, k);
    if (v > b.v) b = { v, n, p, k }; } return b; }
  const lim = (n, p, k) => { const f = [fN(n), fP(p), fK(k)]; return f.indexOf(Math.min(...f)); };
  const cls = (v, a, b) => (v < a ? "бага" : v <= b ? "дунд" : "их");
  // Митчерлихийн муруй Y = A(1 − e^(−c(b + x))): c-ийн сүлжээ, A ба b — шугаман OLS (Y = α + β·e^(−cx)); x* — ∂Y/∂x·P_үр = P_бордоо
  const UP = [PR.urea / 0.46, PR.map / 0.52, PR.kcl / 0.6]; // ₮ / кг идэвхт бодис (N, P₂O₅, K₂O)
  function fitM(t) {
    const xs = t.slice(12, 17), ys = t.slice(7, 12); let best = null;
    for (let c = 0.002; c <= 0.12; c += 0.001) { const f = BIZ.ols(xs.map((x) => Math.exp(-c * x)), ys); if (!f.ok) continue; const A = f.b[0], q = -f.b[1] / (A || 1);
      if (A > 0 && q > 0.02 && q < 1 && (!best || f.r2 > best.r2)) best = { A, c, b: -Math.log(q) / c, r2: f.r2 }; }
    if (!best || best.r2 < 0.5) return null; const e = t[1], xo = Math.log(best.A * 1000 * best.c * PR.wheat / UP[e]) / best.c - best.b;
    return [e, +best.A.toFixed(4), +best.c.toFixed(4), +best.b.toFixed(2), +clamp(Number.isFinite(xo) ? xo : 0, 0, 300).toFixed(1), +clamp(best.r2, 0, 1).toFixed(4)];
  }
  const mY = (m, x) => m[1] * (1 - Math.exp(-m[2] * (m[3] + x)));
  function plots(type, e) { const n = +P.nR, p = +P.pR, k = +P.kR;
    if (type === 0) return [[0, 0, 0], [n, p, k], [0, p, k], [n, 0, k], [n, p, 0]];
    const base = [n, p, k], b = base[e] > 0 ? base[e] : 50; return MUL.map((m) => base.map((v, q) => (q === e ? b * m : v))); }

  /* ---------- 3D: Либигийн торх, 5 талбай, шуудай, спектрофотометр ---------- */
  const BXc = -5.7, BZc = -0.5, NST = 14, BH = 2.5, BR = 0.85, STC = ["#2563eb", "#dc2626", "#7c3aed", "#0891b2"];
  const stv = K.inst(K.boxGeo(), NST, { r: 0.8 });
  const water = new T.Mesh(K.geo("gslb-wcyl", () => new T.CylinderGeometry(1, 1, 1, 30).translate(0, 0.5, 0)), K.own("#38bdf8", { op: 0.7 })); X.add(water, BXc, 0.12, BZc); water.scale.set(BR - 0.08, 1,
    BR - 0.08);
  K.put(K.sculpt("gslb-barb", (s) => s.cyl(BR + 0.02, BR + 0.02, 0.12, 0, 0, 0, "#78350f").tor(BR + 0.03, 0.035, 0, 0.45, 0, "#57534e", { rx: Math.PI / 2, m: 1 }).tor(BR + 0.03, 0.035, 0, 1.1, 0,
    "#57534e", { rx: Math.PI / 2, m: 1 })), BXc, 0, BZc);
  const sLbl = EL.concat(["Ус"]).map((t, q) => { const m = K.text(t, { h: 0.24, size: 56, color: "#ffffff", bg: STC[q] }); X.g.add(m); return m; });
  const PX = [-3.4, -1.6, 0.2, 2.0, 3.8], PZ = 1.0, NPL = LOW ? 12 : 20, GX = LOW ? 4 : 5, GZ = NPL / GX;
  PX.forEach((x) => K.put(K.sculpt("gslb-plot", (s) => s.box(1.6, 0.16, 1.3, 0, 0, 0, "#6b4f36").box(1.7, 0.2, 0.06, 0, 0, 0.68, "#a8a29e").box(1.7, 0.2, 0.06, 0, 0, -0.68, "#a8a29e")
    .box(0.06, 0.2, 1.4, 0.83, 0, 0, "#a8a29e").box(0.06, 0.2, 1.4, -0.83, 0, 0, "#a8a29e")), x, 0, PZ));
  const wheat = G.trees(PX.length * NPL, { kind: "grass", scale: 1 });
  const pl = PX.map((x, q) => { const t = K.text(OMN[q], { h: 0.2, size: 44, color: "#0f172a", bg: "#f8fafc" }); t.position.set(x, 0.32, PZ + 0.76); X.g.add(t); return t; });
  [["Мочевин 46-0-0", "#f8fafc", -3.0], ["Аммофос 12-52-0", "#fde68a", -2.0], ["KCl 0-0-60", "#fecaca", -1.0]].forEach(([t, c, x]) => {
    const m = K.sculpt("gslb-sack|" + c, (s) => s.rbox(0.8, 1.0, 0.5, 0.16, 0, 0, 0, c).cyl(0.14, 0.2, 0.18, 0, 0.96, 0, c)); K.put(m, x, 0, -1.95, 0.1); X.tag(m, `Бордоо: ${t}`);
    const tl = K.text(t, { h: 0.13, size: 40, color: "#0f172a", bg: "#ffffff" }); tl.position.set(0, 0.55, 0.26); m.add(tl); });
  const spec = dev(X, { x: 0.9, z: -2.0, w: 2.2, h: 1.0, d: 1.4, label: "Спектрофотометр", tag: "Спектрофотометр, дөлний фотометр — N, P₂O₅, K₂O", knobs: [[-0.8, 0.3]] });
  const bd = board(G, { at: [5.4, 0, -1.9], w: 5.2, ry: -0.36, title: "Бордооны тооцоо — самбар" });
  K.label("Либигийн торх", [BXc, BH + 0.7, BZc]); K.label("Туршилтын талбай", [5.05, 0.7, PZ + 0.2], { wide: true }); K.label("Спектрофотометр", [0.9, 1.3, -2.0], { wide: true });
  let grow = 0, Y5 = [0, 0, 0, 0, 0], tint5 = [0, 0, 0, 0, 0];
  function barrel() {
    const t = [...st.tr].reverse().find((r) => r[0] === 0), rel = t && t[8] > 0 ? [t[9] / t[8], t[10] / t[8], t[11] / t[8]].map((v) => clamp(v, 0.05, 1)) : null, w = fW(+P.rain);
    const hs = rel ? rel.concat([w]) : [1, 1, 1, w], lv = Math.min(...hs);
    for (let i = 0; i < NST; i++) { const a = i / NST * Math.PI * 2 + Math.PI / 2, q = i < 4 ? i : -1, h = (q >= 0 ? hs[q] : 1) * BH, x = BXc + Math.cos(a) * BR, z = BZc + Math.sin(a) * BR;
      stv.set(i, x, 0.1, z, 0.36, h, 0.09, -a + Math.PI / 2); stv.color(i, q >= 0 ? (rel || q === 3 ? STC[q] : "#94a3b8") : "#a16207");
      if (q >= 0) { sLbl[q].position.set(BXc + Math.cos(a) * (BR + 0.22), 0.1 + h + 0.2, BZc + Math.sin(a) * (BR + 0.22)); } }
    water.scale.y = Math.max(0.02, lv * BH - 0.05);
  }
  function plants(k) {
    const R = rx(hash(st.seed, "wheat"));
    for (let q = 0; q < PX.length; q++) { const h = k * clamp(Y5[q] / 4, 0.12, 1.2) + (1 - k) * 0.12;
      for (let i = 0; i < NPL; i++) { const gx = i % GX, gz = Math.floor(i / GX), x = PX[q] - 0.62 + gx * (1.24 / (GX - 1)) + (R() - 0.5) * 0.08,
        z = PZ - 0.48 + gz * (0.96 / (GZ - 1)) + (R() - 0.5) * 0.08;
        wheat.set(q * NPL + i, x, 0.16, z, (0.6 + 3.6 * h) * (0.85 + 0.3 * R()), tint5[q]); } }
  }
  function labels() { const t = P.trial === "omit" ? 0 : 1, e = EL.indexOf(P.el), pr = plots(t, e);
    pl.forEach((m, q) => K.setText(m, t === 0 ? OMN[q] : `${ELN[e]} ${Math.round(pr[q][e])}`)); }
  function chart() {
    const om = [...st.tr].reverse().find((r) => r[0] === 0);
    if (P.trial === "omit") { X.bars(om ? OMN.map((t, q) => [t, +om[7 + q].toFixed(2), PC[q]]) : []); return; }
    X.bars(null); EL.forEach((_, e) => { const t = [...st.tr].reverse().find((r) => r[0] === 1 && r[1] === e); X.plotSet(e, t ? MUL.map((m, q) => [t[12 + q], +t[7 + q].toFixed(2)]) : []); });
    const m = [...st.fit].reverse().find((r) => r[0] === EL.indexOf(P.el)), pts = [];
    if (m) for (let x = 0; x <= 200; x += 10) pts.push([x, +mY(m, x).toFixed(3)]); X.plotSet(3, pts);
  }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, n = +P.nR, p = +P.pR, k = +P.kR, pd = prods(n, p, k); bhead(c, W, H, "Хөрсний шинжилгээ ба бордооны тооцоо (1 га)",
      "Үнэ (сургалтын): улаан буудай 850 ₮/кг; мочевин 2 100, аммофос 2 700, KCl 1 800 ₮/кг");
    tx(c, "Хөрсний шинжилгээ (0–20 см)", 28, 100, { s: 24, w: 800, c: "#1e3a8a" });
    const T3 = st.test ? [["Эрдэс N (0–40 см)", `${nf(sl.N, 0)} кг/га`, cls(sl.N, 30, 60)], ["P₂O₅ (Мачигин)", `${nf(sl.P, 0)} мг/кг`, cls(sl.P, 15, 30)], ["K₂O (Мачигин)", `${nf(sl.K, 0)} мг/кг`,
      cls(sl.K, 100, 200)]]
      : [["Эрдэс N", "—", ""], ["P₂O₅", "—", ""], ["K₂O", "—", ""]];
    T3.forEach((r, q) => { const y = 146 + q * 44; tx(c, r[0], 28, y, { s: 22, c: "#334155", max: 250 }); tx(c, r[1], 300, y, { s: 22, w: 800, c: "#0f172a" });
      if (r[2]) tx(c, r[2], 440, y, { s: 22, w: 800, c: r[2] === "бага" ? "#dc2626" : r[2] === "дунд" ? "#ca8a04" : "#16a34a" }); });
    tx(c, "Тунгийн төлөвлөгөө", 540, 100, { s: 24, w: 800, c: "#1e3a8a" });
    [[`N ${n} · P₂O₅ ${p} · K₂O ${k} кг/га`, "#0f172a"], [`Аммофос: ${nf(pd.ap, 0)} кг`, "#334155"], [`${NS[P.nsrc][0]}: ${nf(pd.nn, 0)} кг`, "#334155"], [`KCl: ${nf(pd.kc, 0)} кг`, "#334155"],
      [`Зардал: ${BIZ.money(pd.cost)}/га`, "#b91c1c"], [`Нөхөх ургацын өсөлт: ${nf(pd.cost / PR.wheat / 1000, 2)} т/га`, "#0f172a"]].forEach(([t, cc], q) => tx(c, t, 540, 146 + q * 40, { s: 22,
        w: q ? 600 : 800, c: cc, max: W - 560 }));
    const fm = st.fit[st.fit.length - 1]; tx(c, "Митчерлихийн загвар", 28, 300, { s: 22, w: 800, c: "#1e3a8a" });
    tx(c, fm ? `${ELN[fm[0]]}: A = ${nf(fm[1], 2)} т/га, c = ${nf(fm[2], 3)}, b = ${nf(fm[3], 0)} кг/га, r² = ${nf(fm[5], 3)}` : "Муруй тааруулаагүй", 28, 336, { s: 21, c: "#334155", max: 490 });
    if (fm) tx(c, `Оновчтой тун x* ≈ ${nf(fm[4], 0)} кг/га ${ELN[fm[0]]} (үнийн харьцаа ${nf(UP[fm[0]] / PR.wheat, 1)})`, 28, 372, { s: 21, w: 800, c: "#15803d", max: 490 });
    const om = [...st.tr].reverse().find((r) => r[0] === 0); tx(c, "Хасах туршилтын харьцангуй ургац (NPK = 100 %)", 28, 420, { s: 22, w: 800, c: "#1e3a8a" });
    if (om) KIT.bars(c, 28, 440, W - 56, 130, OMN.slice(2).map((t, q) => [t, om[9 + q] / Math.max(1e-6, om[8]) * 100, PC[q + 2], `${nf(om[9 + q] / Math.max(1e-6, om[8]) * 100, 0)} %`]), { max: 110,
      s: 21 });
    else tx(c, "Хасах туршилт хийгээгүй", 28, 470, { s: 21, c: "#64748b" });
    bd.dirty();
  }
  function season() {
    const t = P.trial === "omit" ? 0 : 1, e = EL.indexOf(P.el), pr = plots(t, e), ss = st.season++, ys = pr.map(([n, p, k], q) => +(yld(n, p, k) * (1 + 0.04 * rx(hash(st.seed, "plot", ss,
      q)).g())).toFixed(3));
    const row = [t, e, +P.nR, +P.pR, +P.kR, +P.rain, P.mdl === "lb" ? 0 : 1, ...ys, ...pr.map((r) => r[e >= 0 ? e : 0])]; st.tr.push(row); if (st.tr.length > 20) st.tr.shift();
    pr.forEach(([n, p, k], q) => X.row([`${ss + 1}`, t === 0 ? OMN[q] : `${ELN[e]} ×${MUL[q]}`, Math.round(n), Math.round(p), Math.round(k), nf(ys[q], 2), BIZ.money(ys[q] * 1000 * PR.wheat - prods(n, p,
      k).cost)]));
    Y5 = ys.slice(); tint5 = pr.map(([n, p, k]) => { const f = [fN(n), fP(p), fK(k)], m = Math.min(...f); return m === f[0] ? 0.9 * (1 - f[0]) : m === f[1] ? -0.6 * (1 - f[1]) : 0.4 * (1 - f[2]); });
    grow = 1e-3; X.note(t === 0 ? `Хасах туршилт: NPK ${nf(ys[1], 2)}, −N ${nf(ys[2], 2)}, −P ${nf(ys[3], 2)}, −K ${nf(ys[4], 2)} т/га` : `${ELN[e]}-ийн тунгийн туршилт: ${ys.map((v) => nf(v, 2)).join(" · ")} т/га`);
    chart(); barrel(); drawBoard(); X.step(t === 0 ? 1 : 2);
  }
  function score() {
    const om = st.tr.filter((r) => r[0] === 0 && r[2] > 0 && r[3] > 0 && r[4] > 0), rs = st.tr.filter((r) => r[0] === 1 && r[6] === 0);
    const c1 = !!st.test, c2 = om.length > 0, c3 = rs.some((r) => r[1] === lim(r[2], r[3], r[4])), c4 = rs.some((r) => r[1] !== lim(r[2], r[3], r[4]) && r[11] <= r[7] * 1.05 + 1e-9);
    const c5 = st.calc > 0, o = optimum(), p0 = profit(0, 0, 0), pc = profit(+P.nR, +P.pR, +P.kR), c6 = o.v - p0 <= 0 ? pc >= p0 - 1 : pc - p0 >= 0.9 * (o.v - p0);
    const fm = st.fit[st.fit.length - 1], c7 = !!fm && Math.abs([+P.nR, +P.pR, +P.kR][fm[0]] - fm[4]) <= 20;
    const sc = (c1 ? 10 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0) + (c7 ? 10 : 0), L = lim(+P.nR, +P.pR, +P.kR);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Хөрсний N, P₂O₅, K₂O-ийг шинжилсэн (10)<br>${ok(c2)} Хасах туршилт (NPK, −N, −P, −K) хийсэн (20)<br>` +
      `${ok(c3)} Хязгаарлагч элементийн тунгийн туршилт хийсэн (Либиг, 20)<br>${ok(c4)} Хязгаарлагч биш элемент нэмэхэд ургац өсөхгүйг (≤ 5 %) харуулсан (15)<br>` +
      `${ok(c5)} Бордооны бүтээгдэхүүний хэмжээ, зардлыг тооцсон (10)<br>` +
      `${ok(c7)} Митчерлихийн муруйгаар x*-ийг тооцож, тунг ±20 кг/га-д тохируулсан (10)${fm ? ` — ${ELN[fm[0]]} x* ≈ ${nf(fm[4], 0)} кг/га` : ""}<br>` +
      `${ok(c6)} Одоогийн тун (N ${P.nR}, P₂O₅ ${P.pR}, K₂O ${P.kR}) ашгийн ${nf(o.v - p0 > 0 ? (pc - p0) / (o.v - p0) * 100 : 100, 0)} %-ийг өгнө (≥ 90 %, 15)<br>` +
      `Одоогийн тунд хязгаарлагч: ${ELN[L]}; хөрс: N ${nf(sl.N, 0)} кг/га, P₂O₅ ${nf(sl.P, 0)}, K₂O ${nf(sl.K, 0)} мг/кг. Оновчтой ойролцоо тун: N ${o.n}, P₂O₅ ${o.p}, K₂O ${o.k} кг/га. ` +
      "Лавлах: Монголын хөрс K-оор ихэвчлэн хангалттай, P ба N дутмаг; бордооны тунг хөрсний шинжилгээ, ургацын төлөвлөгөөгөөр тогтооно. Сургалтын утга.");
    X.step(5);
  }
  return {
    title: "Хөрсний үржил шим: NPK, Либигийн хууль, бордооны тооцоо",
    goal: "Хөрсний <b>N, P₂O₅, K₂O</b>-ийн агууламжийг шинжилж, <b>хасах туршилт</b>-аар (NPK, −N, −P, −K) хязгаарлагч элементийг тогтоох; <b>Либигийн хамгийн бага хэмжээний хууль</b>-ийг " +
      "тунгийн туршилтаар шалгаж, Митчерлих–Баулегийн загвартай харьцуулах; бордооны бүтээгдэхүүний (мочевин, аммофос, KCl) хэмжээ, зардал, <b>эдийн засгийн оновчтой тун</b>-г тооцох.",
    kit: ["Спектрофотометр, дөлний фотометр (N, P₂O₅, K₂O)", "5 туршилтын талбай (улаан буудай)", "Мочевин 46-0-0, аммофос 12-52-0, KCl 0-0-60", "Либигийн торх (загвар)", "Хур тунадасны мэдээ"],
    theory: "<b>Либигийн хууль:</b> ургац хамгийн бага хангагдсан хүчин зүйлээр хязгаарлагдана — Y = Y<sub>max</sub>·min(f<sub>N</sub>, f<sub>P</sub>, f<sub>K</sub>, f<sub>ус</sub>) (торхны хамгийн богино хавтас). " +
      "<b>Митчерлих:</b> f = 1 − e<sup>−c(b + x)</sup> (b — хөрсний нөөц, x — бордоо, хорогдох өгөөж). <b>Митчерлих–Бауле:</b> Y = Y<sub>max</sub>·f<sub>N</sub>·f<sub>P</sub>·f<sub>K</sub>.<br>" +
      "<b>Хасах туршилт:</b> харьцангуй ургац RY = Y(−элемент)/Y(NPK) — хамгийн бага RY нь хязгаарлагч элемент.<br>" +
      "<b>Бордооны тооцоо:</b> аммофос = P₂O₅/0.52 (түүнээс N = 0.12 × аммофос), мочевин = (N − N<sub>аммофос</sub>)/0.46, KCl = K₂O/0.6. " +
      "<b>Оновчтой тун</b> — нэмэлт ургацын үнэ = нэмэлт бордооны зардал (∂Y/∂x·P<sub>үр</sub> = P<sub>бордоо</sub>): " +
      "x* = ln(A·c·P<sub>үр</sub>/P<sub>бордоо</sub>)/c − b. Агрономийн үр ашиг AE = (Y<sub>x</sub> − Y<sub>0</sub>)/x — тун өсөх тусам буурна (хорогдох өгөөж).<br>" +
      "Шинжилгээний ангилал (сургалтын): N < 30 бага, 30–60 дунд; P₂O₅ < 15 бага, 15–30 дунд; K₂O < 100 бага, 100–200 дунд мг/кг. Ургацын загвар — сургалтын утга.",
    safety: "Бордоог бээлий, амны хаалттай хийнэ; аммонийн шүрс (NH₄NO₃) исэлдүүлэгч — галаас хол, хуурай газар хадгална. Хүүхэд, малаас хол хадгалж, усан сан, худгаас 50 м-ээс ойр бордохгүй. " +
      "Хэт бордолт нитратаар гүний усыг бохирдуулна — тунг шинжилгээгээр тогтооно.",
    steps: ["«Хөрсний шинжилгээ»-г хийж N, P₂O₅, K₂O-ийн ангиллыг уншина.", "Хасах туршилтыг (NPK, −N, −P, −K) нэг улирал ургуулж, харьцангуй ургацаар хязгаарлагч элементийг олно.",
      "Хязгаарлагч элементийн тунгийн туршилт (0 … 2×) хийж, «Муруй тааруулах»-аар Митчерлихийн A, c, b ба оновчтой тун x*-ийг олно.",
      "Хязгаарлагч биш элементийн тунг өсгөж Либигийн хуулийг шалгана; Митчерлих–Баулегийн загвартай харьцуулна.",
      "Тунг сонгож «Бордооны тооцоо» — бүтээгдэхүүний хэмжээ, зардлыг тооцож оновчтой тунг шийднэ.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "trial", n: "Туршилт", opts: [["omit", "Хасах туршилт (NPK, −N, −P, −K)"], ["resp", "Тунгийн туршилт (0, ½, 1, 1½, 2×)"]], v: "omit" },
      { k: "el", n: "Тунгийн туршилтын элемент", opts: EL.map((e, q) => [e, ELN[q]]), v: "N" },
      { k: "nR", n: "N тун", u: "кг/га", min: 0, max: 150, step: 10, v: 60 },
      { k: "pR", n: "P₂O₅ тун", u: "кг/га", min: 0, max: 120, step: 10, v: 40 },
      { k: "kR", n: "K₂O тун", u: "кг/га", min: 0, max: 120, step: 10, v: 30 },
      { k: "rain", n: "Ургалтын үеийн хур тунадас", u: "мм", min: 150, max: 350, step: 25, v: 250 },
      { k: "mdl", n: "Ургацын загвар", opts: [["lb", "Либиг (хамгийн бага)"], ["mb", "Митчерлих–Бауле (үржвэр)"]], v: "lb" },
      { k: "nsrc", n: "N-ийн эх үүсвэр", opts: Object.keys(NS).map((q) => [q, `${NS[q][0]} (${Math.round(NS[q][1] * 100)} % N)`]), v: "urea" },
    ],
    actions: [{ k: "grow", n: "Улирал ургуулах", icon: "play", pri: true }, { k: "test", n: "Хөрсний шинжилгээ", icon: "plus" }, { k: "calc", n: "Бордооны тооцоо", icon: "rec" }, { k: "fit",
      n: "Муруй тааруулах", icon: "plus" },
      { k: "new", n: "Шинэ талбай", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Бордооны тун, кг/га", y: "Ургац, т/га", type: "both", series: [{ n: "N", c: "#2563eb" }, { n: "P₂O₅", c: "#dc2626" }, { n: "K₂O", c: "#7c3aed" },
      { n: "Митчерлих (загвар)", c: "#0f172a" }] },
    cols: ["Улирал", "Талбай", "N", "P₂O₅", "K₂O", "Ургац, т/га", "Ашиг/га"],
    view: view(K, { w: 16.5, h: 7.2, y: 1.1, ys: 2.2 }),
    reset() { st.seed = seed0(); st.test = 0; st.calc = 0; st.season = 0; st.tr = []; st.fit = []; truth(); X.clearRows(); X.result(null); Y5 = [0, 0, 0, 0, 0]; tint5 = [0, 0, 0, 0, 0]; grow = 0;
      lcd(spec.scr, "—", "", "дээж бэлтгээгүй", ""); K.settle(); plants(0); labels(); barrel(); chart(); drawBoard(); },
    onParam(k) { if (k === "trial" || k === "el" || k === "nR" || k === "pR" || k === "kR") { labels(); chart(); } if (k === "rain") barrel(); drawBoard(); },
    onAction(k) {
      if (k === "grow") season();
      else if (k === "test") { st.test = 1; lcd(spec.scr, `N ${nf(sl.N, 0)}`, "кг/га", `P₂O₅ ${nf(sl.P, 0)} мг/кг`, `K₂O ${nf(sl.K, 0)} мг/кг`);
        X.note(`Шинжилгээ: эрдэс N ${nf(sl.N, 0)} кг/га (${cls(sl.N, 30, 60)}), P₂O₅ ${nf(sl.P, 0)} мг/кг (${cls(sl.P, 15, 30)}), K₂O ${nf(sl.K, 0)} мг/кг (${cls(sl.K, 100, 200)})`); drawBoard();
          X.step(0); }
      else if (k === "calc") { const pd = prods(+P.nR, +P.pR, +P.kR); st.calc++; drawBoard(); X.step(4);
        X.note(`Аммофос ${nf(pd.ap, 0)} кг, ${NS[P.nsrc][0].split(" ")[0]} ${nf(pd.nn, 0)} кг, KCl ${nf(pd.kc, 0)} кг/га — зардал ${BIZ.money(pd.cost)}/га`); }
      else if (k === "new") { st.seed = seed0(); st.test = 0; st.tr = []; st.fit = []; st.season = 0; truth(); Y5 = [0, 0, 0, 0, 0]; plants(0); lcd(spec.scr, "—", "", "дээж бэлтгээгүй", ""); barrel();
        chart();
        drawBoard(); X.note("Шинэ талбай (seed)"); }
      else if (k === "fit") { const e = EL.indexOf(P.el), t = [...st.tr].reverse().find((r) => r[0] === 1 && r[1] === e);
        if (!t) { X.note(`Эхлээд ${ELN[e]}-ийн тунгийн туршилтыг («Тунгийн туршилт») ургуулна уу`, true); return; }
        const m = fitM(t); if (!m) { X.note(`${ELN[e]}: ургацын хариу урвал бараг алга — энэ элемент хязгаарлагч биш (Либиг)`, true); return; }
        st.fit.push(m); if (st.fit.length > 6) st.fit.shift(); const y0 = t[7], ae = MUL.slice(1).map((_, q) => (t[13 + q] > 0 ? (t[8 + q] - y0) * 1000 / t[13 + q] : 0));
        X.note(`${ELN[e]}: A ${nf(m[1], 2)} т/га, c ${nf(m[2], 3)}, b ${nf(m[3], 0)} кг/га (r² ${nf(m[5], 3)}) → x* ≈ ${nf(m[4], 0)} кг/га; AE: ${ae.map((v) => nf(v, 0)).join(" → ")} кг үр/кг`);
        chart(); drawBoard(); X.step(2); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (grow > 0) { grow = Math.min(1, grow + dt / 2.2); plants(grow); if (grow >= 1) grow = 0; } },
    read() {
      const t = st.tr[st.tr.length - 1], pd = prods(+P.nR, +P.pR, +P.kR);
      return [["Хөрсний шинжилгээ", st.test ? `N ${nf(sl.N, 0)} · P₂O₅ ${nf(sl.P, 0)} · K₂O ${nf(sl.K, 0)}` : "хийгээгүй"], ["Сүүлийн улирал",
        t ? (t[0] === 0 ? "хасах туршилт" : `${ELN[t[1]]}-ийн тун`) : "—"],
        ["NPK / дээд ургац", t ? nf(Math.max(...t.slice(7, 12)), 2) : "—", "т/га"], ["Харьцангуй ургац −N · −P · −K", t && t[0] === 0 && t[8] > 0 ? [9, 10, 11].map((q) => nf(t[q] / t[8] * 100,
          0)).join(" · ") : "—", "%"],
        ["Бордооны зардал", BIZ.money(pd.cost), "/га"], ["Нөхөх ургацын өсөлт", nf(pd.cost / PR.wheat / 1000, 2), "т/га"],
        ["Митчерлих x*", st.fit.length ? `${ELN[st.fit[st.fit.length - 1][0]]} ${nf(st.fit[st.fit.length - 1][4], 0)}` : "—", "кг/га"]];
    },
    busy: () => grow > 0,
    snap: () => pack({ seed: st.seed, test: st.test, calc: st.calc, season: st.season, tr: st.tr, fit: st.fit }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; if (sd !== st.seed) { st.seed = sd; truth(); }
      st.test = s.test ? 1 : 0; st.calc = int(s.calc, 0, 1e4, 0); st.season = int(s.season, 0, 1e4, 0);
      st.tr = rowsOf(s.tr, 20, 17).map((r) => [int(r[0], 0, 1, 0), int(r[1], 0, 2, 0), num(r[2], 0, 300, 0), num(r[3], 0, 300, 0), num(r[4], 0, 300, 0), num(r[5], 0, 500, 250), int(r[6], 0, 1, 0),
        ...r.slice(7, 12).map((v) => num(v, 0, 20, 0)), ...r.slice(12, 17).map((v) => num(v, 0, 600, 0))]);
      st.fit = rowsOf(s.fit, 6, 6).map((r) => [int(r[0], 0, 2, 0), num(r[1], 0, 50, 0), num(r[2], 0, 1, 0), num(r[3], -1e3, 1e4, 0), num(r[4], 0, 300, 0), num(r[5], 0, 1, 0)]);
      const t = st.tr[st.tr.length - 1]; Y5 = t ? t.slice(7, 12) : [0, 0, 0, 0, 0]; grow = 0; K.settle();
      if (st.test) lcd(spec.scr, `N ${nf(sl.N, 0)}`, "кг/га", `P₂O₅ ${nf(sl.P, 0)} мг/кг`, `K₂O ${nf(sl.K, 0)} мг/кг`); else lcd(spec.scr, "—", "", "дээж бэлтгээгүй", "");
      plants(1); labels(); barrel(); chart(); drawBoard();
    },
    dispose() {},
  };
};

/* ======================= degr — хөрсний доройтол: худгийн эргэн тойрны бэлчээр, олон үзүүлэлтийн үнэлгээ ======================= */
M.degr = (X, K, B, G) => {
  const P = X.p, SM = K.small, LOW = GK.isLow();
  // [нэр, бүрхэвч %, биомасс ц/га (муж), сайн идэштэй %, ρb г/см³, пенетрометр МПа, OC %, A үе см, EC₁:₅ дС/м] — сургалтын утга
  const ZN = { st: ["Хээр (Төв аймаг)", 62, [5, 8], 68, 1.18, 0.9, 1.9, 24, 0.12], ds: ["Цөлөрхөг хээр (Дундговь)", 38, [2.5, 4], 55, 1.32, 1.2, 0.8, 14, 0.2] };
  const MG = { cont: ["Тасралтгүй бэлчээх", 1], rot: ["Сэлгэх (4 хэсэг)", 0.75], rest: ["Хаврын амралттай", 0.65] }, MK = Object.keys(MG), ZK = Object.keys(ZN);
  const DIST = [0.1, 0.3, 0.6, 1, 2, 4], PN = DIST.map((d) => `${nf(d, 1)} км`).concat(["Лавлах (хашаа)"]);
  // үзүүлэлт: [нэр, нэгж, түлхүүр, чиглэл (−1 — буурах муу), жин, ангийн хил (харьцангуй өөрчлөлт | EC — үнэмлэхүй)]
  const IND = [["Ургамлан бүрхэвч", "%", 5, -1, 0.2, [0.1, 0.25, 0.5, 0.75]], ["Биомасс", "ц/га", 6, -1, 0.15, [0.1, 0.25, 0.5, 0.75]], ["Сайн идэштэй ургамал", "%", 7, -1, 0.15, [0.1, 0.25, 0.5, 0.75]],
    ["Эзэлхүүн жин", "г/см³", 8, 1, 0.15, [0.05, 0.1, 0.18, 0.28]], ["Пенетрометр", "МПа", 9, 1, 0.1, [0.15, 0.35, 0.7, 1.2]], ["Органик C", "%", 10, -1, 0.1, [0.1, 0.25, 0.5, 0.75]],
    ["A үеийн зузаан", "см", 11, -1, 0.1, [0.1, 0.25, 0.5, 0.75]], ["EC₁:₅", "дС/м", 12, 1, 0.05, [0.2, 0.4, 0.8, 1.6]]];
  const IS = ["Бүрхэвч", "Биомасс", "Идэштэй", "ρb", "Пенетр.", "OC", "A үе", "EC"], DEC = [0, 1, 0, 2, 1, 2, 0, 2];
  const CN = ["Доройтоогүй", "Сул", "Дунд", "Хүчтэй", "Маш хүчтэй (цөлжилт)"], CC = ["#16a34a", "#84cc16", "#eab308", "#ea580c", "#b91c1c"];
  const FRM = [["нягтрал", [3, 4]], ["давсжилт", [7]], ["элэгдэл", [0, 6]], ["үржил шим алдагдах", [1, 2, 5]]];
  const st = { seed: seed0(), sc: { sr: 0.8, mg: 0, Y: 10, z: 0 }, log: [], ev: [], n: 0 };
  let tr = null, TR = null, g = null, prev = null, vt = 1, gr = null, sh = null, mk = [], dKm = null, sheep = null, NSH = LOW ? 30 : 50, sp = null;
  const NGR = LOW ? 180 : 320, NSB = LOW ? 30 : 60, WI = 8, WJ = 24, RI = 64, RJ = 40, CELL = 64;
  function truth() { const R = rx(hash(st.seed, "degr")); tr = { b: ZK.map((k) => lerp(ZN[k][2][0], ZN[k][2][1], R())) }; }
  const CCt = (z) => tr.b[z] * 100 * 0.5 / (1.8 * 365); // хонин толгой/га: биомасс × 0.5 ашиглалт / (1.8 кг/хоног × 365)
  const dmg = (d, sc) => { const I = sc.sr / CCt(sc.z) * (0.35 + 2.4 * Math.exp(-d / 0.7)) * MG[MK[sc.mg]][1]; return 1 - Math.exp(-Math.max(0, I - 0.8) * sc.Y / 7); };
  function indOf(D, d, z, R) {
    const Z = ZN[ZK[z]], e = () => (R ? 1 + (R() - 0.5) * 0.08 : 1);
    return [Z[1] * (1 - 0.8 * D) * e(), tr.b[z] * (1 - 0.85 * D) * e(), Z[3] * (1 - 0.85 * D) * e(), Z[4] * (1 + 0.32 * D) * e(), Z[5] * (1 + 1.6 * D) * e(), Z[6] * (1 - 0.5 * D) * e(),
      Z[7] * (1 - 0.6 * D) * e(), (Z[8] + 1.4 * D * D * Math.exp(-(Number.isFinite(d) ? d : 9) / 0.5) + 0.25 * D) * e()];
  }
  const refOf = (z) => { for (let i = st.log.length - 1; i >= 0; i--) { const r = st.log[i]; if (r[0] === 6 && r[4] === z) return r; } return null; };
  function evalRow(r) {
    const ref = refOf(r[4]); if (!ref) return null;
    const c = IND.map(([, , k, dir, , br], q) => { const v = r[k], v0 = ref[k], ch = q === 7 ? v : dir < 0 ? (v0 - v) / (v0 || 1) : (v - v0) / (v0 || 1); let s = 0; for (const b of br) if (ch > b) s++;
      return s; });
    const idx = sum(c.map((s, q) => s * IND[q][4])), f = FRM.map(([nm, ks]) => [nm, sum(ks.map((k) => c[k])) / ks.length]).sort((a, b) => b[1] - a[1]);
    return { c, idx, cls: clamp(Math.round(idx), 0, 4), form: f[0][1] > 0 ? f[0][0] : "—" };
  }
  const scKey = (r) => `${r[1]}|${r[2]}|${r[3]}|${r[4]}`, scLbl = (r) => `${nf(r[1], 1)} хон/га · ${r[3]} жил${r[2] ? " · " + MG[MK[r[2]]][0].split(" ")[0].toLowerCase() : ""}`;

  /* ---------- 3D: бэлчээр, худаг, гэр, мал, хашаа, багаж ---------- */
  function field() {
    const t = terrain(st.seed, { n: 81, kind: "plain", cell: CELL }), j0 = 16; g = grid(81, 49, 0, CELL); g.a.set(t.a.subarray(j0 * 81, (j0 + 49) * 81));
    dKm = new Float32Array(81 * 49); for (let j = 0; j < 49; j++) for (let i = 0; i < 81; i++) dKm[j * 81 + i] = Math.hypot(i - WI, j - WJ) * CELL / 1000;
    if (!TR) {
      TR = G.terrain(g, { size: 8.2, hx: 6, at: [-3.7, 0, -0.55], color: (z, i, j) => colAt(i, j), pick: onPick, tag: "Бэлчээрийн загвар — дарж дээж авах цэг сонгоно" }); TR.g.updateMatrixWorld(true);
        // c2w эхний рендерээс өмнө
      const wl = K.sculpt("gslb-well", (s) => s.cyl(0.5, 0.55, 0.35, 0, 0, 0, "#78716c").cyl(0.38, 0.38, 0.36, 0, 0.01, 0, "#1e293b").box(0.08, 1.0, 0.08, -0.5, 0, 0, "#7c5a3a").box(0.08, 1.0, 0.08, 0.5,
        0, 0, "#7c5a3a")
        .box(1.1, 0.08, 0.08, 0, 1.0, 0, "#7c5a3a").box(1.6, 0.25, 0.35, 0.2, 0, 0.8, "#8b6b4a").box(1.5, 0.05, 0.27, 0.2, 0.22, 0.8, "#38bdf8")); wl.scale.setScalar(0.2); TR.g.add(wl); TR.place(wl, WI,
          WJ); X.tag(wl, "Худаг ба тэвш — малын усалгааны цэг");
      const ger = K.sculpt("gslb-ger", (s) => s.cyl(0.9, 0.9, 0.55, 0, 0, 0, "#f5f5f4").cone(0.95, 0.5, 0, 0.55, 0, "#e7e5e4").cyl(0.1, 0.1, 0.1, 0, 1.02, 0, "#a16207").box(0.3, 0.45, 0.05, 0, 0, 0.9,
        "#c2410c"));
      ger.scale.setScalar(0.16); TR.g.add(ger); TR.place(ger, 5, 17); X.tag(ger, "Малчны гэр");
      const fence = K.sculpt("gslb-fence", (s) => { const a = 0.45; for (let k = 0; k < 4; k++) for (let q = 0; q < 5; q++) { const t2 = -a + q * a / 2, [x, z] = [[t2, -a], [a, t2], [-t2, a], [-a,
        -t2]][k]; s.cyl(0.012, 0.012, 0.12, x, 0, z, "#7c5a3a"); }
        for (const y of [0.05, 0.1]) { s.box(0.9, 0.008, 0.008, 0, y, -a, "#a8a29e").box(0.9, 0.008, 0.008, 0, y, a, "#a8a29e").box(0.008, 0.008, 0.9, -a, y, 0, "#a8a29e").box(0.008, 0.008, 0.9, a, y, 0,
          "#a8a29e"); } });
      TR.g.add(fence); TR.place(fence, RI, RJ); X.tag(fence, "Хашаалсан лавлах талбай (бэлчээхгүй)");
      mk = PN.map(() => TR.mark(0, 0, "#94a3b8", 0.75)); gr = G.trees(NGR, { kind: "grass", scale: 0.42 }); sh = G.trees(NSB, { kind: "shrub", scale: 0.32 });
      sheep = K.inst(K.sculpt("gslb-sheep", (s) => s.sph(0.5, 0, 0.55, 0, "#f5f5f4", { sx: 1.4, sy: 0.85 }).sph(0.24, 0.72, 0.7, 0, "#f5f5f4").cyl(0.06, 0.06, 0.4, -0.35, 0, -0.2, "#f5f5f4")
        .cyl(0.06, 0.06, 0.4, 0.35, 0, -0.2, "#f5f5f4").cyl(0.06, 0.06, 0.4, -0.35, 0, 0.2, "#f5f5f4").cyl(0.06, 0.06, 0.4, 0.35, 0, 0.2, "#f5f5f4")).geometry, NSH, { r: 0.9 });
      for (let i = 0; i < NSH; i++) sheep.color(i, i % 4 === 3 ? "#7c5a3a" : i % 7 === 5 ? "#1c1917" : "#f1f5f9");
    } else TR.set(g, { rebase: true });
    DIST.forEach((d, k) => TR.place(mk[k], WI + d * 1000 / CELL, WJ)); TR.place(mk[6], RI, RJ);
    const R = rx(hash(st.seed, "veg")); sp = { gr: Array.from({ length: NGR }, () => [1 + R() * 78, 1 + R() * 46, R(), 0.7 + 0.6 * R()]), sb: Array.from({ length: NSB }, () => [2 + R() * 76, 2 + R() * 44,
      R(), 0.7 + 0.6 * R()]),
      sh: Array.from({ length: NSH }, () => { const a = (R() - 0.5) * Math.PI * 1.4, d = -Math.log(1 - R() * 0.97) * 7; return [WI + Math.cos(a) * d, WJ + Math.sin(a) * d * 0.8, R() * 6.28]; }) };
    paint();
  }
  const inF = (i, j) => Math.abs(i - RI) <= 4.4 && Math.abs(j - RJ) <= 4.4;
  const Dv = (d) => { const a = prev ? dmg(d, prev) : 0, b = dmg(d, st.sc); return lerp(a, b, vt); };
  function colAt(i, j) { const k = Math.round(j) * 81 + Math.round(i), D = inF(i, j) ? 0 : Dv(dKm ? dKm[k] : 9), gC = st.sc.z ? [150, 150, 86] : [104, 146, 62], bC = [178, 152, 112];
    return [lerp(gC[0], bC[0], D), lerp(gC[1], bC[1], D), lerp(gC[2], bC[2], D)]; }
  function paint() {
    if (!TR) return; TR.recolor((z, i, j) => colAt(i, j));
    for (let n = 0; n < NGR; n++) { const [i, j, u, s] = sp.gr[n], D = inF(i, j) ? 0 : Dv(Math.hypot(i - WI, j - WJ) * CELL / 1000), cov = (1 - 0.85 * D) * (st.sc.z ? 0.62 : 1);
      if (u > cov) { gr.hide(n); continue; } const p = TR.c2w(i, j, 0); gr.set(n, p.x, p.y, p.z, s * (0.55 + 0.6 * (1 - D)), D * 0.8); }
    for (let n = 0; n < NSB; n++) { const [i, j, u, s] = sp.sb[n], D = inF(i, j) ? 0 : Dv(Math.hypot(i - WI, j - WJ) * CELL / 1000), pr = D > 0.2 && D < 0.85 ? 0.8 : 0.08;
      if (u > pr) { sh.hide(n); continue; } const p = TR.c2w(i, j, 0); sh.set(n, p.x, p.y, p.z, s, 0.2); }
    sheepPut();
  }
  function sheepPut() { const nv = clamp(Math.round(st.sc.sr / 3 * NSH), 0, NSH);
    for (let n = 0; n < NSH; n++) { if (n >= nv) { sheep.hide(n); continue; } const q = sp.sh[n], i = clamp(q[0], 0.5, 79.5), j = clamp(q[1], 0.5, 47.5), p = TR.c2w(i, j, 0); sheep.set(n, p.x, p.y, p.z,
      0.1, 0.1, 0.1, q[2]); } }
  function onPick(i, j) { let b = 6, bd0 = Math.hypot(i - RI, j - RJ); DIST.forEach((d, k) => { const q = Math.hypot(i - (WI + d * 1000 / CELL), j - WJ); if (q < bd0) { bd0 = q; b = k; } });
    X.setParam("pt", b); sel(); X.step(1); }
  function sel() { mk.forEach((m, k) => m.scale.setScalar(k === +P.pt ? 1.5 : 1)); quad(); drawBoard(); }
  const qd = K.sculpt("gslb-quad", (s) => { const a = 0.5; s.rod([-a, 0.02, -a], [a, 0.02, -a], 0.012, "#f8fafc").rod([a, 0.02, -a], [a, 0.02, a], 0.012, "#f8fafc").rod([a, 0.02, a], [-a, 0.02, a], 0.012,
    "#f8fafc").rod([-a, 0.02, a], [-a, 0.02, -a], 0.012, "#f8fafc"); });
  qd.scale.setScalar(0.35); X.g.add(qd);
  function quad() { if (!TR) return; const k = +P.pt, i = k < 6 ? WI + DIST[k] * 1000 / CELL : RI, p = TR.c2w(i, k < 6 ? WJ : RJ, 0.01); qd.position.copy(p); }
  // ширээний багаж: квадрат 1 м², эзэлхүүн жингийн цилиндр, пенетрометр, EC-метр
  const QF = K.sculpt("gslb-quadb", (s) => { const a = 0.55; s.rod([-a, 0.03, -a], [a, 0.03, -a], 0.025, "#e2e8f0").rod([a, 0.03, -a], [a, 0.03, a], 0.025, "#e2e8f0").rod([a, 0.03, a], [-a, 0.03, a],
    0.025, "#e2e8f0").rod([-a, 0.03, a], [-a, 0.03, -a], 0.025, "#e2e8f0")
    .rod([0, 0.03, -a], [0, 0.03, a], 0.008, "#94a3b8").rod([-a, 0.03, 0], [a, 0.03, 0], 0.008, "#94a3b8"); }); K.put(QF, 1.9, 0, 1.5); X.tag(QF, "Квадрат 1 × 1 м — ургамлан бүрхэвч, биомасс");
  const core = K.sculpt("gslb-core", (s) => s.cyl(0.16, 0.16, 0.3, 0, 0, 0, "#94a3b8", { m: 1, open: true }).cyl(0.17, 0.17, 0.03, 0, 0.3, 0, "#64748b", { m: 1 }).cyl(0.035, 0.035, 0.6, 0.55, 0, 0,
    "#7c5a3a")
    .box(0.34, 0.16, 0.16, 0.55, 0.6, 0, "#334155", { m: 1 })); K.put(core, 3.0, 0, 1.7); X.tag(core, "Эзэлхүүн жингийн цилиндр (100 см³) ба алх");
  const pen = K.sculpt("gslb-pen", (s) => s.cyl(0.02, 0.02, 1.6, 0, 0, 0, "#cbd5e1", { m: 1 }).cone(0.03, 0.06, 0, -0.05, 0, "#64748b", { m: 1, rx: Math.PI }).cyl(0.16, 0.16, 0.08, 0, 1.3, 0, "#f8fafc",
    { rx: Math.PI / 2 })
    .box(0.6, 0.06, 0.06, 0, 1.6, 0, "#1f2937")); K.put(pen, 3.8, 0.05, 1.2); X.tag(pen, "Пенетрометр — хөрсний нягтралын эсэргүүцэл");
  const ecm = dev(X, { x: 2.1, z: -1.9, w: 1.8, h: 0.9, d: 1.2, label: "EC / ρb", tag: "Талбайн EC-метр ба жин (эзэлхүүн жин)", knobs: [[-0.6, 0.28]] });
  const bd = board(G, { at: [5.4, 0, -1.9], w: 5.2, ry: -0.36, title: "Доройтлын үнэлгээ — самбар" });
  const yl = K.label("", [0, 0, 0], { cls: "hot", wide: true }); K.label("Худаг", [-6.98, 0.55, 0.45], { wide: true }); K.label("Багаж", [2.9, 1.0, 1.5], { wide: true });
  const gate = KIT.gate(8);
  function apply(note) {
    prev = { ...st.sc }; st.sc = { sr: +P.sr, mg: MK.indexOf(P.mgmt), Y: +P.yrs, z: ZK.indexOf(P.zone) }; vt = 0;
    if (note) X.note(`${scLbl([0, st.sc.sr, st.sc.mg, st.sc.Y])}, даац ${nf(CCt(st.sc.z), 2)} хон/га — ${st.sc.Y} жил бэлчээв`);
  }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, k = +P.pt, r = lastAt(k), ev = r ? evalRow(r) : null; bhead(c, W, H, `Үзүүлэлтийн ангилал: ${PN[k]}`,
      "0 — доройтоогүй … 4 — маш хүчтэй; лавлах талбайтай харьцуулна");
    const cx = 270, cy = 360, R0 = 200; c.strokeStyle = "#cbd5e1"; c.lineWidth = 2;
    for (let q = 1; q <= 4; q++) { c.beginPath(); IND.forEach((_, i) => { const a = -Math.PI / 2 + i / 8 * Math.PI * 2; c.lineTo(cx + Math.cos(a) * R0 * q / 4, cy + Math.sin(a) * R0 * q / 4); });
      c.closePath(); c.stroke(); }
    IND.forEach((_, i) => { const a = -Math.PI / 2 + i / 8 * Math.PI * 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R0, cy + Math.sin(a) * R0); c.stroke();
      tx(c, IS[i], cx + Math.cos(a) * (R0 + 40), cy + Math.sin(a) * (R0 + 26), { s: 20, a: "center", w: 800, c: "#334155" }); });
    if (ev) { c.beginPath(); ev.c.forEach((s, i) => { const a = -Math.PI / 2 + i / 8 * Math.PI * 2; c.lineTo(cx + Math.cos(a) * R0 * Math.max(0.04, s / 4), cy + Math.sin(a) * R0 * Math.max(0.04, s / 4));
      }); c.closePath();
      c.fillStyle = CC[ev.cls] + "88"; c.fill(); c.strokeStyle = CC[ev.cls]; c.lineWidth = 4; c.stroke(); }
    const x0 = 560; if (!r) tx(c, "Энэ цэгт дээж аваагүй", x0, 120, { s: 23, c: "#64748b" });
    else { const ref = refOf(r[4]); IND.forEach(([nm, u, kk], q) => { const y = 112 + q * 44; tx(c, nm, x0, y, { s: 20, c: "#334155", max: 220 });
        tx(c, `${nf(r[kk], DEC[q])}${ref ? " / " + nf(ref[kk], DEC[q]) : ""} ${u}`, x0 + 230, y, { s: 20, w: 800, c: "#0f172a", max: 200 });
        if (ev) { c.fillStyle = CC[ev.c[q]]; c.fillRect(W - 54, y - 12, 26, 24); tx(c, String(ev.c[q]), W - 41, y + 1, { s: 18, a: "center", c: "#ffffff", w: 800 }); } });
      tx(c, ev ? `Индекс ${nf(ev.idx, 2)} → ${CN[ev.cls]}; зонхилох: ${ev.form}` : "Лавлах талбайн дээж хэрэгтэй", x0, 480, { s: 22, w: 800, c: ev ? CC[ev.cls] : "#dc2626", max: W - x0 - 24 }); }
    bd.dirty();
  }
  function lastAt(k) { const key = `${st.sc.sr}|${st.sc.mg}|${st.sc.Y}|${st.sc.z}`; for (let i = st.log.length - 1; i >= 0; i--) { const r = st.log[i];
    if (r[0] === k && (k === 6 ? r[4] === st.sc.z : scKey(r) === key)) return r; } return null; }
  function plotAll() {
    const keys = []; st.log.forEach((r) => { if (r[0] < 6) { const k = scKey(r); const i = keys.indexOf(k); if (i >= 0) keys.splice(i, 1); keys.push(k); } }); const use = keys.slice(-3), PAL3 = ["#2563eb",
      "#dc2626", "#16a34a"];
    X.chartCfg({ series: use.length ? use.map((k, q) => ({ n: scLbl(st.log.find((r) => scKey(r) === k)), c: PAL3[q] })) : [{ n: "Дээж аваагүй", c: "#94a3b8" }] });
    use.forEach((k, q) => { const by = new Map(); st.log.forEach((r) => { if (r[0] < 6 && scKey(r) === k) { const e = evalRow(r); if (e) by.set(r[0], e.idx); } });
      X.plotSet(q, [...by.keys()].sort((a, b) => a - b).map((i) => [DIST[i], +by.get(i).toFixed(3)])); });
  }
  function sample() {
    const k = +P.pt, D = k === 6 ? 0 : dmg(DIST[k], st.sc), v = indOf(D, k === 6 ? NaN : DIST[k], st.sc.z, rx(hash(st.seed, "s", st.n++))), s = st.sc;
    const r = [k, s.sr, s.mg, s.Y, s.z, ...v.map((x) => +x.toFixed(3))]; st.log.push(r); if (st.log.length > 40) st.log.shift();
    X.row([PN[k], k === 6 ? "хашаа" : scLbl(r), nf(v[0], 0), nf(v[1], 1), nf(v[3], 2), nf(v[5], 2), nf(v[6], 0), nf(v[7], 2)]);
    lcd(ecm.scr, nf(v[7], 2), "дС/м", `ρb ${nf(v[3], 2)} г/см³`, `${nf(v[4], 1)} МПа`);
    X.note(`${PN[k]}: бүрхэвч ${nf(v[0], 0)} %, биомасс ${nf(v[1], 1)} ц/га, ρb ${nf(v[3], 2)}, EC ${nf(v[7], 2)}` + (k === 6 ? ` → даац ≈ ${nf(v[1] * 50 / 657, 2)} хон/га` : ""));
    K.tween(0.6, (t) => { core.position.y = 0.25 * Math.sin(Math.PI * t); pen.position.y = 0.05 + 0.2 * Math.sin(Math.PI * t); }, null, "tool");
    plotAll(); drawBoard(); X.step(k === 6 ? 0 : 1);
  }
  function evaluate() {
    const k = +P.pt, r = lastAt(k); if (!r) { X.note("Энэ цэгт одоогийн хувилбарт дээж аваагүй байна", true); return; }
    const e = evalRow(r); if (!e) { X.note("Эхлээд хашаалсан лавлах талбайгаас дээж авна уу", true); return; }
    st.ev.push([k, e.cls, Math.round(e.idx * 100)]); if (st.ev.length > 30) st.ev.shift();
    X.row([PN[k], "Үнэлгээ", "", "", "", "", "", `${CN[e.cls]}`]); X.note(`${PN[k]}: индекс ${nf(e.idx, 2)} → ${CN[e.cls]}; зонхилох хэлбэр — ${e.form}`); drawBoard(); X.step(2);
  }
  function score() {
    const Lg = st.log, c1 = Lg.some((r) => r[0] === 6), by = new Map(); Lg.forEach((r) => { if (r[0] < 6) { const s = by.get(scKey(r)) || new Set(); s.add(r[0]); by.set(scKey(r), s); } });
    const c2 = [...by.values()].some((s) => s.size >= 4), c3 = new Set(st.ev.map((r) => r[1])).size >= 2;
    const c4 = DIST.some((_, k) => new Set(Lg.filter((r) => r[0] === k).map((r) => `${r[1]}|${r[2]}`)).size >= 2), c5 = DIST.some((_,
      k) => new Set(Lg.filter((r) => r[0] === k).map((r) => r[3])).size >= 2);
    const ref = refOf(ZK.indexOf(P.zone)), ccm = ref ? ref[6] * 50 / 657 : NaN, cce = ccm / MG[P.mgmt][1], c6 = !!ref && +P.sr >= 0.7 * cce - 1e-9 && +P.sr <= cce + 0.05;
    const sc = (c1 ? 15 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Хашаалсан лавлах талбайгаас дээж авсан (15)<br>${ok(c2)} Нэг хувилбарт худгаас ≥ 4 зайд дээж авч градиент байгуулсан (20)<br>` +
      `${ok(c3)} Доройтлын ≥ 2 өөр зэргийг үнэлгээгээр тогтоосон (15)<br>${ok(c4)} Нэг цэгт малын ачаалал/менежментийн ≥ 2 хувилбарыг харьцуулсан (15)<br>` +
      `${ok(c5)} Нэг цэгт бэлчээсэн жилийн ≥ 2 хувилбарыг харьцуулсан (15)<br>` +
      `${ok(c6)} Санал болгох ачаалал ${nf(+P.sr, 1)} хон/га — лавлах биомассаар даац ${nf(cce, 2)} хон/га (${MG[P.mgmt][0].toLowerCase()}; 0.7–1.0 × даац, 20)<br>` +
      `Жинхэнэ даац ≈ ${nf(CCt(ZK.indexOf(P.zone)), 2)} хон/га. Лавлах: ` +
      `худгийн орчмын 0.5–1 км-т бэлчээрийн доройтол хамгийн хүчтэй (пиосфер); даац хэтрэхэд эхлээд бүрхэвч, идэштэй ургамал, дараа нь нягтрал, элэгдэл, OC алдагдана. Сургалтын утга.`);
    X.step(5);
  }
  return {
    title: "Хөрсний доройтол: бэлчээрийн даац, олон үзүүлэлтийн үнэлгээ",
    goal: "Худгийн эргэн тойрны бэлчээрт (<b>пиосфер</b>) малын ачаалал, бэлчээсэн жил, менежментийн нөлөөг загварчилж, худгаас өөр зайд ба <b>хашаалсан лавлах талбайд</b> дээж авч " +
      "бүрхэвч, биомасс, сайн идэштэй ургамал, <b>эзэлхүүн жин</b>, пенетрометр, <b>EC</b>, OC, A үеийн зузааныг хэмжих; доройтлын <b>хэлбэр</b> (нягтрал, давсжилт, элэгдэл, үржил шим алдагдах), " +
      "<b>зэрэг</b>-ийг олон үзүүлэлтээр үнэлж, бэлчээрийн <b>даац</b>-ад тохирох ачааллыг санал болгох.",
    kit: ["Квадрат 1 × 1 м, хайч, жин (биомасс)", "Эзэлхүүн жингийн цилиндр 100 см³", "Пенетрометр", "Талбайн EC-метр", "Хашаалсан лавлах талбай", "Бэлчээрийн загвар (5 × 3 км, худаг, гэр, мал)"],
    theory: "<b>Пиосфер:</b> мал усны цэг рүү байнга ирдэг тул бэлчээх, гишгэх эрчим худгаас холдох тусам буурна: I(d) = (ачаалал/даац)·(0.35 + 2.4·e<sup>−d/0.7 км</sup>) (сургалтын загвар). " +
      "Эрчим даацын 80 %-иас давбал доройтол хуримтлагдана: D = 1 − e<sup>−(I − 0.8)·жил/7</sup>.<br>" +
      "<b>Даац</b> = биомасс (кг/га) × 0.5 (ашиглалтын коэф.) / (1.8 кг/хоног × 365) хонин толгой/га; сэлгэх бэлчээрт ×1/0.75, хаврын амралттай ×1/0.65.<br>" +
      "<b>Үнэлгээ:</b> үзүүлэлт бүрийг лавлах талбайтай харьцуулж 0–4 анги (бүрхэвч, биомасс, идэштэй, OC, A үе: 10, 25, 50, 75 % буурсан; " +
      "ρb: 5, 10, 18, 28 % өссөн; пенетрометр: 15, 35, 70, 120 %; EC₁:₅: 0.2, 0.4, 0.8, 1.6 дС/м), " +
      "жинлэсэн индекс (бүрхэвч 0.2; биомасс, идэштэй, ρb 0.15; пенетрометр, OC, A үе 0.1; EC 0.05) → доройтоогүй, сул, дунд, хүчтэй, маш хүчтэй (цөлжилт). " +
      "<b>Хэлбэр:</b> нягтрал (ρb, пенетрометр), давсжилт (EC), элэгдэл (A үе, бүрхэвч), үржил шим алдагдах (OC, биомасс, идэштэй). Утгууд — сургалтын утга.",
    safety: "Хээрийн ажилд малчдын зөвшөөрөл авч, худаг, тэвшний орчинд малыг үргээхгүй; худгийн амсар руу тонгойхгүй. Эзэлхүүн жингийн цилиндрийг алхаар цохихдоо нүдний шил, бээлий хэрэглэнэ. " +
      "Халуун, салхитай өдөр ус, малгай, нарны тос авч, GPS, холбооны хэрэгсэлтэй, хоёроос доошгүй хүн явна.",
    steps: ["Хашаалсан лавлах талбайгаас дээж авч, биомассаар бэлчээрийн даацыг тооцно.", "Худгаас 0.1–4 км-ийн зайд дээж авч, үзүүлэлтүүдийн градиентыг хэмжинэ.",
      "Цэг бүрийг «Доройтлын зэрэг»-ээр үнэлж, зонхилох хэлбэрийг тодорхойлно.", "Малын ачаалал, менежментийг өөрчилж «Бэлчээх» — ижил цэгт харьцуулна.",
      "Бэлчээсэн жилийг өөрчилж нөлөөг тогтоож, даацад тохирох ачааллыг сонгоно.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "pt", n: "Дээж авах цэг (худгаас)", opts: PN.map((t, k) => [k, t]), v: 2 },
      { k: "sr", n: "Малын ачаалал", u: "хон/га", min: 0.1, max: 3, step: 0.1, v: 0.8 },
      { k: "yrs", n: "Бэлчээсэн хугацаа", u: "жил", min: 1, max: 20, step: 1, v: 10 },
      { k: "mgmt", n: "Менежмент", opts: MK.map((k) => [k, MG[k][0]]), v: "cont" },
      { k: "zone", n: "Байгалийн бүс", opts: ZK.map((k) => [k, ZN[k][0]]), v: "st" },
    ],
    actions: [{ k: "samp", n: "Дээж авч хэмжих", icon: "plus", pri: true }, { k: "eval", n: "Доройтлын зэрэг", icon: "check" }, { k: "sim", n: "Бэлчээх (хувилбар)", icon: "play" },
      { k: "new", n: "Шинэ бэлчээр", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Худгаас зай, км", y: "Доройтлын индекс (0–4)", type: "both", xr: [0, 4.2], yr: [0, 4], series: [{ n: "Дээж аваагүй", c: "#94a3b8" }] },
    cols: ["Цэг", "Хувилбар", "Бүрхэвч, %", "Биомасс, ц/га", "ρb, г/см³", "OC, %", "A үе, см", "EC₁:₅ / зэрэг"],
    view: view(K, { w: 17.5, h: 7.4, y: 1.0, ys: 2.1, dir: [0, 0.75, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.ev = []; st.n = 0; truth(); st.sc = { sr: +P.sr, mg: MK.indexOf(P.mgmt), Y: +P.yrs, z: ZK.indexOf(P.zone) }; prev = null; vt = 1;
      X.clearRows(); X.result(null); field(); lcd(ecm.scr, "—", "дС/м", "дээж алга", ""); sel(); plotAll(); },
    onParam(k) { if (k === "pt") { sel(); X.step(1); } else if (k === "zone") { apply(true); paint(); drawBoard(); } },
    onAction(k) {
      if (k === "samp") sample(); else if (k === "eval") evaluate();
      else if (k === "sim") { apply(true); X.step(3); if (prev && prev.Y !== st.sc.Y) X.step(4); drawBoard(); }
      else if (k === "new") { st.seed = seed0(); st.log = []; st.ev = []; truth(); prev = null; vt = 1; field(); sel(); plotAll(); X.note("Шинэ бэлчээр (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05); if (!TR) return;
      if (vt < 1) { vt = Math.min(1, vt + dt / 2.5); if (gate(dt) || vt >= 1) paint(); }
      const nv = clamp(Math.round(st.sc.sr / 3 * NSH), 0, NSH), R = sp.sh;
      for (let n = 0; n < nv; n++) { const q = R[n]; q[2] += Math.sin(t * 0.7 + n) * dt * 0.8; q[0] += Math.cos(q[2]) * dt * 0.35; q[1] += Math.sin(q[2]) * dt * 0.35;
        const dd = Math.hypot(q[0] - WI, q[1] - WJ); if (dd > 28 || q[0] < 1 || q[1] < 1 || q[1] > 47) q[2] = Math.atan2(WJ - q[1], WI - q[0]) + Math.sin(n) * 0.5; }
      if (gate(dt)) sheepPut();
      const wp = TR.c2w(WI, WJ, 0.6); yl.at([wp.x, wp.y, wp.z]); yl.set(vt < 1 ? `${Math.round(lerp(prev ? prev.Y : 0, st.sc.Y, vt))} жил` : `${st.sc.Y} жил · ${nf(st.sc.sr, 1)} хон/га`);
    },
    read() {
      const k = +P.pt, r = lastAt(k), e = r ? evalRow(r) : null, ref = refOf(st.sc.z), s = st.sc;
      return [["Цэг", PN[k]], ["Хувилбар", `${nf(s.sr, 1)} хон/га · ${s.Y} жил · ${MG[MK[s.mg]][0]}`], ["Бүрхэвч", r ? nf(r[5], 0) : "—", "%"], ["Эзэлхүүн жин", r ? nf(r[8], 2) : "—", "г/см³"],
        ["Доройтлын индекс", e ? nf(e.idx, 2) : "—"], ["Зэрэг", e ? CN[e.cls] : "—"], ["Зонхилох хэлбэр", e ? e.form : "—"], ["Даац (лавлахаар)", ref ? nf(ref[6] * 50 / 657, 2) : "—", "хон/га"]];
    },
    busy: () => vt < 1 || K.moving > 0,
    snap: () => pack({ seed: st.seed, sc: st.sc, log: st.log, ev: st.ev, n: st.n }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed, rf = sd !== st.seed; st.seed = sd; if (rf) truth();
      const c = s.sc && typeof s.sc === "object" ? s.sc : {}; st.sc = { sr: num(c.sr, 0.1, 3, 0.8), mg: int(c.mg, 0, 2, 0), Y: int(c.Y, 1, 20, 10), z: int(c.z, 0, 1, 0) };
      st.log = rowsOf(s.log, 40, 13).map((r) => [int(r[0], 0, 6, 0), num(r[1], 0, 3, 1), int(r[2], 0, 2, 0), int(r[3], 0, 20, 10), int(r[4], 0, 1, 0), ...r.slice(5, 13).map((v) => num(v, 0, 1000, 0))]);
      st.ev = rowsOf(s.ev, 30, 3).map((r) => [int(r[0], 0, 6, 0), int(r[1], 0, 4, 0), int(r[2], 0, 400, 0)]); st.n = int(s.n, 0, 1e7, 0);
      prev = null; vt = 1; K.settle(); if (rf) field(); else paint(); sel(); plotAll();
      const lr = st.log[st.log.length - 1]; if (lr) lcd(ecm.scr, nf(lr[12], 2), "дС/м", `ρb ${nf(lr[8], 2)} г/см³`, `${nf(lr[9], 1)} МПа`); else lcd(ecm.scr, "—", "дС/м", "дээж алга", "");
    },
    dispose() {},
  };
};

GK.engine("gslb", M);
})();
