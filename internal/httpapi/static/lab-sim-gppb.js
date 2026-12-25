/* surgalt.mn — лабораторийн хөдөлгүүр «gppb»: хүн амын газарзүй — шилжих хөдөлгөөн, хотжилт, хот–хөдөө, суурьшлын систем, хүн амын төвлөрөл (SGGeoKit).
   migr   — зохиомол улсын 9 бүс: таталцлын загвар M = k·Pᵢ·Pⱼ·F/dᵇ (F = e^{γ(sⱼ−sᵢ)} — түлхэх/татах хүчин зүйл: цалин, ажилгүйдэл, үйлчилгээ, байгалийн эрсдэл),
            3D газрын зураг дээр урсгалын нуман сум ба бөөмс, цэвэр шилжилт, үр ашиг; «ажигласан» урсгалаар зайн бууралтын b-г тааруулж, регрессээр үнэлнэ; бодлогын хувилбар.
   urblvl — 6 зохиомол улсын хотжилтын логистик S муруй (Нортамын 3 үе шат), түвшин ба хурд, тооллогын цэгээр logit регресс, 3D диорама (барилга ↔ гэр) ба S муруйн самбар.
   urbrur — хот–хөдөөгийн тасралтгүй муж: Кларкийн нягтын градиент D = D₀e^{−br}, орлого, ХАА-н эзлэх хувь, эмнэлэгт хүрэх хугацаа (замын сүлжээгээр), хөдөөнөөс хот руу
            шилжих 30 жилийн загвар (орлогын зөрүүгээр), шинэ эмнэлгээр үйлчилгээний хүртээмжийг сайжруулах.
   settle — суурьшлын систем: Кристаллерын төв газар (зургаан өнцөгт тор, K = 3/4/7, шатлал, босго/хүрээ), санамсаргүй/бөөгнөрсөн/шугаман/байршлын хүчин зүйлийн (ус, рельеф,
            зам) хэв маяг 3D рельеф дээр, ойрын хөршийн индекс R (Кларк–Эванс), эрэмбэ-хэмжээний дүрэм, тэргүүлэх хот.
   center — хүн амын төвлөрөл: дундаж ба жинлэсэн дундаж төв, стандарт зай (3D цагираг), төвийн шилжилтийн зам 1960–2040, Лоренцын муруй, Жини ба Хуверын индекс,
            нэгжийн түвшний нөлөө (MAUP: 18 аймаг ↔ 6 бүс).
   Бүх улс, бүс, хот, тоо — seed-ээр үүсгэсэн зохиомол «сургалтын утга»; газрын гадарга SGGeoKit.terrain (97 × 65 нүд; загварын масштаб нүд = 1.25–5 км). */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE; if (!KIT || !BIZ || !T) return;
const { clamp, nf, nfi, pack, seed0, tx, plot, mixc } = KIT, { rx, hash, ols, sdyn, mean, sd } = BIZ;
const { terrain, grid, gstats, lut, noise, edt, costDist, bil, catPal } = GK, slopeG = GK.slope;
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const sgn = (v, d = 1) => (Number.isFinite(v) ? (v > 0 ? "+" : v < 0 ? "−" : "") + nf(Math.abs(v), d) : "—");
const mod = (a, m) => ((a % m) + m) % m;
const HALO = "rgba(255,255,255,.9)";
const NMS = ["Алтанхад", "Шинэтал", "Хадатбулаг", "Тэгшхан", "Улаанхайрхан", "Мөнгөнгол", "Цагаантолгой", "Хөхнуур", "Сайхантал", "Номгонбулаг", "Ихтал", "Борөндөр",
  "Мөрөнам", "Даланзаг", "Өлзийтэл", "Хонгорзул", "Тосонбулаг", "Буурал", "Шаргаланд", "Нарантал", "Оргилхан", "Ногоонхөндий", "Хүрэлтогоот", "Элстэй"];
const LET = ["А", "Б", "В", "Г", "Д", "Е", "Ж", "З", "И", "К", "Л", "М", "Н", "О", "П", "Р", "С", "Т", "У", "Ф"];
const DIRN = ["хойд", "зүүн хойд", "зүүн", "зүүн өмнөд", "өмнөд", "баруун өмнөд", "баруун", "баруун хойд"];
const dirOf = (dx, dy) => DIRN[mod(Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)), 8)]; // dx — зүүн тийш, dy — урагш (j өсөх)
const VIEW = (K) => K.view({ w: 13.4, h: 8.6, target: [0, K.small ? 0.9 : 0.45, 0.5], dir: [0, 1.3, 1] });

/* ---------- газрын гадарга, зураг ---------- */
const GW = 97, GH = 65, DC = new Map();
function dem(seed, kind, relief) {
  const key = seed + "|" + kind + "|" + relief; let g = DC.get(key); if (g) return g;
  const t = terrain(seed, { n: GW, kind, cell: 40, relief }), j0 = (GW - GH) >> 1; g = grid(GW, GH, 0, 40); g.a.set(t.a.subarray(j0 * GW, (j0 + GH) * GW));
  DC.set(key, g); if (DC.size > 8) DC.delete(DC.keys().next().value); return g;
}
const LEL = lut("elev");
// гипсометрийн өнгө: нүд бүр = 1 px (seed өөрчлөгдөхөд л)
function hypCv(g) {
  const cv = document.createElement("canvas"); cv.width = g.w; cv.height = g.h; const c = cv.getContext("2d"), im = c.createImageData(g.w, g.h), s = gstats(g), sp = (s.max - s.min) || 1;
  for (let k = 0; k < g.a.length; k++) { const q = Math.round(25 + clamp((g.a[k] - s.min) / sp, 0, 1) * 170) * 3; im.data[k * 4] = LEL[q]; im.data[k * 4 + 1] = LEL[q + 1]; im.data[k * 4 + 2] = LEL[q + 2];
    im.data[k * 4 + 3] = 255; }
  c.putImageData(im, 0, 0); return cv;
}
// өнгөт давхарга (alpha 0…1) — w × h px
function tintCv(w, h) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const c = cv.getContext("2d"), im = c.createImageData(w, h);
  return { cv, w, h, fill(fn) { const d = im.data; for (let k = 0; k < w * h; k++) { const q = fn(k); d[k * 4] = q[0]; d[k * 4 + 1] = q[1]; d[k * 4 + 2] = q[2]; d[k * 4 + 3] = clamp(Math.round(q[3] * 255), 0, 255); }
    c.putImageData(im, 0, 0); } };
}
// гадаргад наах канвас: нүдний координат (i, j) → px
function mapOv(G, TR, g) {
  const cw = G.low ? 640 : 1024, ch = Math.round(cw * (g.h - 1) / (g.w - 1)), cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
  const c = cv.getContext("2d"), sx = cw / (g.w - 1), sy = ch / (g.h - 1);
  const O = { cv, c, cw, ch, s: sx, X: (i) => i * sx, Y: (j) => j * sy,
    img(src) { c.imageSmoothingEnabled = true; c.drawImage(src, 0.5, 0.5, src.width - 1, src.height - 1, 0, 0, cw, ch); },
    draw(base, fn) { c.clearRect(0, 0, cw, ch); O.img(base); try { fn(c); } catch (e) { console.error(e); } TR.overlay(cv); },
    poly(pts, col, lw, dash) { if (pts.length < 2) return; c.beginPath(); pts.forEach(([i, j], q) => (q ? c.lineTo(O.X(i), O.Y(j)) : c.moveTo(O.X(i), O.Y(j)))); c.strokeStyle = col; c.lineWidth = lw;
      c.lineJoin = c.lineCap = "round"; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); },
    dot(i, j, r, fill, stroke = "#ffffff", lw = 2) { c.beginPath(); c.arc(O.X(i), O.Y(j), r, 0, TAU); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } },
    box(x, y, w, h) { c.fillStyle = "rgba(255,255,255,.88)"; c.fillRect(x, y, w, h); c.strokeStyle = "rgba(15,23,42,.35)"; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); } };
  return O;
}
// Вороной (Тиссен) бүсүүд: хил нь шуугиангаар муруйсан; pre — эхний төв (нийслэл)
function voronoi(seed, g, n, minD, pre) {
  const R = rx(hash(seed, "vor", n)), N = noise(hash(seed, "vb")), P = pre ? [pre.slice()] : []; let md = minD;
  for (let t = 0; P.length < n && t < 12000; t++) { if (t % 1200 === 1199) md *= 0.88; const i = 6 + R() * (g.w - 13), j = 5 + R() * (g.h - 11); if (P.every((p) => Math.hypot(p[0] - i, p[1] - j) >= md)) P.push([i, j]); }
  const lab = new Uint8Array(g.w * g.h), O3 = { oct: 3 };
  for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) {
    const wi = i + 3.5 * N.fbm(i * 0.05, j * 0.05, O3), wj = j + 3.5 * N.fbm(i * 0.05 + 7.3, j * 0.05 + 3.1, O3); let b = 0, bd = Infinity;
    for (let r = 0; r < P.length; r++) { const d = (P[r][0] - wi) ** 2 + (P[r][1] - wj) ** 2; if (d < bd) { bd = d; b = r; } } lab[j * g.w + i] = b;
  }
  return { P, lab };
}
// хил: lab (w × h, f дахин нарийн) ялгаатай хөрш нүдний зааг
function borders(c, O, w, h, lab, f, col, lw) {
  c.beginPath();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i;
    if (i < w - 1 && lab[k] !== lab[k + 1]) { const x = O.X((i + 0.5) / f); c.moveTo(x, O.Y((j - 0.5) / f)); c.lineTo(x, O.Y((j + 0.5) / f)); }
    if (j < h - 1 && lab[k] !== lab[k + w]) { const y = O.Y((j + 0.5) / f); c.moveTo(O.X((i - 0.5) / f), y); c.lineTo(O.X((i + 0.5) / f), y); } }
  c.strokeStyle = col; c.lineWidth = lw; c.lineCap = "round"; c.stroke();
}
// барилгын бөөгнөрөл (InstancedMesh, гадаргад суулгана)
function towns(K, nMax) {
  const I = K.inst(K.boxGeo(), nMax, { r: 0.62 }); let used = 0;
  return { I, clear() { for (let i = 0; i < used; i++) I.hide(i); used = 0; },
    add(TR, ci, cj, n, h, col, sp = 0.55) {
      const cs = TR.W / (GW - 1);
      for (let q = 0; q < n && used < nMax; q++) { const a = q * 2.399, r = q ? sp * Math.sqrt(q) : 0, p = TR.c2w(clamp(ci + Math.cos(a) * r, 0, GW - 1), clamp(cj + Math.sin(a) * r, 0, GH - 1), -0.005);
        I.set(used, p.x, p.y, p.z, cs * 0.5, h * (q ? Math.max(0.25, 1 - 0.55 * Math.sqrt(q / n)) : 1), cs * 0.5); I.color(used, q ? col : mixc(col, "#ffffff", 0.3)); used++; } } };
}
// гэр (ханатай цилиндр + тооно бүхий конус дээвэр)
function gers(K, n) {
  const cg = K.geo("gppb-gc", () => new T.CylinderGeometry(1, 1, 1, 14).translate(0, 0.5, 0)), rg = K.geo("gppb-gr", () => new T.ConeGeometry(1.1, 1, 14).translate(0, 0.5, 0));
  const A = K.inst(cg, n, { r: 0.85 }), Bq = K.inst(rg, n, { r: 0.75 }); for (let i = 0; i < n; i++) { A.color(i, "#f8fafc"); Bq.color(i, "#e7e5e4"); }
  return { set(i, x, y, z, s) { A.set(i, x, y, z, s, s * 0.62, s); Bq.set(i, x, y + s * 0.6, z, s, s * 0.45, s); }, hide(i) { A.hide(i); Bq.hide(i); } };
}
const coneGeo = (K) => K.geo("gppb-cone", () => new T.ConeGeometry(1, 1, 12).translate(0, 0.5, 0));
// дугуй (нүдний координат), торноос гарахгүй
const ringPts = (ci, cj, r, n = 64) => Array.from({ length: n + 1 }, (_, q) => [clamp(ci + Math.cos(q / n * TAU) * r, 0, GW - 1), clamp(cj + Math.sin(q / n * TAU) * r, 0, GH - 1)]);

const M = {};

/* ======================= migr — шилжих хөдөлгөөн: таталцлын загвар, түлхэх/татах хүчин зүйл ======================= */
M.migr = (X, K, B, G) => {
  const NR = 9, KM = 5, SC = [["base", "Суурь нөхцөл"], ["wage", "Нийслэлд цалин +30 %"], ["drought", "Хөдөөд ган, зуд"], ["road", "Шинэ хурдны зам (зай −40 %)"], ["hub", "Бүсийн тулгуур төв хөгжүүлэх"]];
  const SCK = SC.map((s) => s[0]), SCS = { base: "Суурь", wage: "Цалин +30 %", drought: "Ган, зуд", road: "Хурдны зам", hub: "Тулгуур төв" };
  const VC = { out: "#f97316", in: "#16a34a", top: "#a855f7" };
  const st = { seed: seed0(), orgs: [], log: [], fit: null };
  const P = X.p; let W = null, TR = null, MO = null, base = null, F = null, ph = 0, pUsed = 0, paths = [];
  const tint = tintCv(GW, GH), TW = towns(K, NR * 9), ARC = K.inst(K.rodGeo(), 160, { glow: true }), HEAD = K.inst(coneGeo(K), 16, { glow: true });
  const NP = G.low ? 150 : 300, PT = G.parts(NP, { size: G.low ? 0.11 : 0.085, add: true }), pAs = new Float32Array(NP * 2);
  const lbO = K.label("", [0, -9, 0], { cls: "hot" }), lbD = K.label("", [0, -9, 0], { wide: true });
  const TGT = () => 0.012 * W.reg.reduce((t, q) => t + q.pop, 0) * 1000; // нийт шилжилт = хүн амын 1.2 %/жил (сургалтын утга)
  const org = () => clamp(Math.round(+P.org) || 0, 0, W.n - 1);
  function world(seed) {
    const R = rx(hash(seed, "migr")), g = dem(seed, "hill", 300), V = voronoi(seed, g, NR, 17, [44 + R() * 9, 27 + R() * 9]), n = V.P.length, names = R.shuffle(NMS.slice()).slice(0, n);
    const reg = V.P.map((p, r) => ({ i: p[0], j: p[1], name: names[r], pop: r ? Math.round(clamp(R.logn(170, 0.55), 45, 520)) : R.int(950, 1450),
      wage: r ? R.tri(0.85, 1.1, 1.5) : R.tri(1.7, 1.9, 2.2), unemp: r ? R.tri(6, 10, 17) : R.tri(5, 6.5, 8), serv: r ? R.tri(0.3, 0.5, 0.75) : 0.95, risk: r ? R.tri(0.15, 0.4, 0.8) : 0.12 }));
    let hub = 1; for (let r = 2; r < n; r++) if (reg[r].pop > reg[hub].pop) hub = r;
    const near = reg.map((q, r) => [r, Math.hypot(q.i - reg[0].i, q.j - reg[0].j)]).slice(1).sort((a, b) => a[1] - b[1]).slice(0, 2).map((x) => x[0]), D = [], E = [];
    for (let a = 0; a < n; a++) { D.push([]); E.push([]); for (let c = 0; c < n; c++) { D[a].push(a === c ? 0 : Math.hypot(reg[a].i - reg[c].i, reg[a].j - reg[c].j) * KM * 1.2); E[a].push(a === c ? 0 : R.g() * 0.28); } }
    return { g, lab: V.lab, reg, n, D, E, hub, near, bT: +(1.3 + R() * 1.1).toFixed(2), gT: +(0.6 + R() * 0.8).toFixed(2) };
  }
  // түлхэх/татах оноо s = 0.45·z(цалин) − 0.3·z(ажилгүйдэл) + 0.3·z(үйлчилгээ) − 0.3·z(эрсдэл)
  function scores(scen) {
    const rg = W.reg.map((q, r) => ({ wage: q.wage * (scen === "wage" && r === 0 ? 1.3 : scen === "hub" && r === W.hub ? 1.15 : 1), unemp: q.unemp,
      serv: Math.min(1, q.serv + (scen === "hub" && r === W.hub ? 0.3 : 0)), risk: Math.min(1, q.risk + (scen === "drought" && r && q.risk > 0.3 ? 0.35 : 0)) }));
    const z = (k) => { const v = rg.map((q) => q[k]), m = mean(v), s = sd(v) || 1; return v.map((x) => (x - m) / s); }, zw = z("wage"), zu = z("unemp"), zs = z("serv"), zr = z("risk");
    return rg.map((q, r) => 0.45 * zw[r] - 0.3 * zu[r] + 0.3 * zs[r] - 0.3 * zr[r]);
  }
  function raw(b, gm, scen) {
    const n = W.n, s = scores(scen), Mx = []; let tot = 0;
    for (let a = 0; a < n; a++) { const row = new Array(n).fill(0);
      for (let c = 0; c < n; c++) { if (a === c) continue; let d = W.D[a][c]; if (scen === "road" && ((a === 0 && W.near.includes(c)) || (c === 0 && W.near.includes(a)))) d *= 0.6;
        row[c] = W.reg[a].pop * W.reg[c].pop / Math.pow(d / 100, b) * Math.exp(gm * (s[c] - s[a])); tot += row[c]; }
      Mx.push(row); }
    return { M: Mx, tot, s };
  }
  function build() {
    W = world(st.seed);
    if (!TR) { TR = G.terrain(W.g, { size: 11, hx: 0.9, at: [0, 0, 0.35], lift: 0.25, pick: (i, j) => pickAt(i, j), tag: "Зохиомол улсын газрын зураг — бүс дээр дарж гарах бүсийг сонгоно" }); MO = mapOv(G, TR, W.g); }
    else TR.set(W.g, { rebase: true });
    base = hypCv(W.g);
    const ob = raw(W.bT, W.gT, "base"), ko = TGT() / (ob.tot || 1);
    W.O = ob.M.map((row, a) => row.map((v, c) => (a === c ? 0 : Math.max(1, Math.round(v * ko * Math.exp(W.E[a][c]))))));
    TW.clear(); const pm = Math.max(...W.reg.map((q) => q.pop));
    W.reg.forEach((q, r) => { const f = Math.sqrt(q.pop / pm); TW.add(TR, q.i, q.j, Math.round(2 + 7 * f), 0.08 + 0.5 * f, r ? "#cbd5e1" : "#fde68a"); });
    update();
  }
  function pickAt(i, j) { if (!W) return; const r = W.lab[j * GW + i]; X.setParam("org", r); visit(r); update(); X.step(0); }
  function visit(r) { if (!st.orgs.includes(r)) { st.orgs.push(r); if (st.orgs.length > NR) st.orgs.shift(); } }
  function update() {
    const b = +P.b, gm = +P.gam, rb = raw(b, gm, "base"), k = TGT() / (rb.tot || 1), cur = P.scen === "base" ? rb : raw(b, gm, P.scen), n = W.n;
    F = { k, M: cur.M.map((row) => row.map((v) => v * k)), out: [], inn: [], net: [], rate: [], eff: [], tot: 0 };
    for (let r = 0; r < n; r++) { let o = 0, i = 0; for (let c = 0; c < n; c++) { o += F.M[r][c]; i += F.M[c][r]; }
      F.out.push(o); F.inn.push(i); F.net.push(i - o); F.rate.push((i - o) / W.reg[r].pop); F.eff.push(o + i > 0 ? Math.abs(i - o) / (o + i) * 100 : 0); F.tot += o; }
    let se = 0, m = 0; for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) if (a !== c) { const e = Math.log(rb.M[a][c] * k) - Math.log(W.O[a][c]); se += e * e; m++; }
    F.rmse = Math.sqrt(se / Math.max(1, m)); paint(); arcs(); chart();
  }
  function paint() {
    const mxr = Math.max(1, ...F.rate.map(Math.abs)), o = org();
    tint.fill((k) => { const r = W.lab[k], v = F.rate[r] / mxr, a = (r === o ? 0.14 : 0) + 0.08 + 0.42 * Math.abs(v); return v >= 0 ? [37, 99, 235, a] : [220, 38, 38, a]; });
    MO.draw(base, (c) => {
      MO.img(tint.cv); borders(c, MO, GW, GH, W.lab, 1, "rgba(30,41,59,.85)", Math.max(1.5, MO.s * 0.22));
      const fs = MO.s * 1.6, u = MO.s;
      W.reg.forEach((q, r) => { const x = MO.X(q.i), y = MO.Y(q.j);
        tx(c, `${LET[r]} · ${q.name}`, x, y + fs * 1.5, { s: fs, w: 800, c: r === o ? "#7c2d12" : "#0f172a", a: "center", halo: HALO });
        tx(c, `${sgn(F.rate[r], 1)} ‰`, x, y + fs * 2.65, { s: fs * 0.92, w: 800, c: F.rate[r] >= 0 ? "#1d4ed8" : "#b91c1c", a: "center", halo: HALO }); });
      const lx = u, ly = MO.ch - u * 4.4; MO.box(lx, ly, u * 27, u * 3.6);
      tx(c, "Цэвэр шилжилтийн коэф., ‰ (жилд)", lx + u * 0.6, ly + u * 0.95, { s: fs * 0.8, w: 800 });
      c.fillStyle = "rgba(37,99,235,.6)"; c.fillRect(lx + u * 0.6, ly + u * 2, u * 2, u); tx(c, "хүн ам авсан", lx + u * 3, ly + u * 2.5, { s: fs * 0.75, w: 700 });
      c.fillStyle = "rgba(220,38,38,.6)"; c.fillRect(lx + u * 13.6, ly + u * 2, u * 2, u); tx(c, "хүн ам алдсан", lx + u * 16, ly + u * 2.5, { s: fs * 0.75, w: 700 });
    });
  }
  function arcs() {
    const n = W.n, o = org(), list = [], vw = P.view;
    if (vw === "out") { for (let c = 0; c < n; c++) if (c !== o) list.push([o, c, F.M[o][c]]); }
    else if (vw === "in") { for (let a = 0; a < n; a++) if (a !== o) list.push([a, o, F.M[a][o]]); }
    else for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) if (a !== c) list.push([a, c, F.M[a][c]]);
    list.sort((a, b) => b[2] - a[2]); const L0 = list.slice(0, vw === "top" ? 12 : 16), vmax = Math.max(1, ...L0.map((x) => x[2])), col = VC[vw] || VC.out; let si = 0; paths = [];
    L0.forEach(([a, c, v], q) => {
      const A = TR.c2w(W.reg[a].i, W.reg[a].j, 0.28), Bv = TR.c2w(W.reg[c].i, W.reg[c].j, 0.28), hgt = 0.25 + A.distanceTo(Bv) * 0.2, r = 0.012 + 0.05 * Math.sqrt(v / vmax), pts = [];
      for (let s = 0; s <= 10; s++) { const t = s / 10, p = A.clone().lerp(Bv, t); p.y += Math.sin(Math.PI * t) * hgt; pts.push(p); }
      for (let s = 0; s < 9; s++) { ARC.seg(si, pts[s], pts[s + 1], r); ARC.color(si, col); si++; }
      HEAD.seg(q, pts[9], pts[10], r * 2.6); HEAD.color(q, col); paths.push({ pts, w: v / vmax });
    });
    for (let i = si; i < 160; i++) ARC.hide(i); for (let q = L0.length; q < 16; q++) HEAD.hide(q);
    let pi = 0; paths.forEach((p, q) => { const m = Math.max(2, Math.round(p.w * 14)); for (let s = 0; s < m && pi < NP; s++, pi++) { pAs[pi * 2] = q; pAs[pi * 2 + 1] = s / m; PT.col(pi, "#fff7ed"); } });
    for (let i = pi; i < pUsed; i++) PT.hide(i); pUsed = pi; PT.flush();
    const q0 = W.reg[o], top = TR.c2w(q0.i, q0.j, 0.95); lbO.at([top.x, top.y, top.z]).set(`${LET[o]} ${q0.name}: гарсан ${nfi(F.out[o])} · ирсэн ${nfi(F.inn[o])}`);
    if (L0.length) { const m = paths[0].pts[5]; lbD.at([m.x, m.y + 0.15, m.z]).set(`${LET[L0[0][0]]} → ${LET[L0[0][1]]}: ${nfi(L0[0][2])} хүн/жил`).show(true); } else lbD.show(false);
  }
  function chart() {
    const n = W.n, ob = [], ds = [];
    for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) if (a !== c) { const x = Math.log(W.D[a][c] / 100); ds.push(x); ob.push([+x.toFixed(4), +Math.log(W.O[a][c] / (W.reg[a].pop * W.reg[c].pop)).toFixed(4)]); }
    const x0 = Math.min(...ds), x1 = Math.max(...ds), lk = Math.log(F.k), md = [];
    for (let q = 0; q <= 24; q++) { const x = x0 + (x1 - x0) * q / 24; md.push([+x.toFixed(4), +(lk - (+P.b) * x).toFixed(4)]); }
    X.plotSet(0, ob); X.plotSet(1, md);
  }
  function fit() {
    const Xr = [], y = [], s = scores("base");
    for (let a = 0; a < W.n; a++) for (let c = 0; c < W.n; c++) if (a !== c) { Xr.push([Math.log(W.D[a][c] / 100), s[c] - s[a]]); y.push(Math.log(W.O[a][c] / (W.reg[a].pop * W.reg[c].pop))); }
    const r = ols(Xr, y); if (!r.ok) { X.note("Регресс тооцогдсонгүй (өгөгдөл хүрэлцэхгүй)", true); return; }
    st.fit = { b: -r.b[1], g: r.b[2], r2: r.r2 }; X.note(`Регресс: b̂ = ${nf(st.fit.b, 2)}, γ̂ = ${nf(st.fit.g, 2)}, R² = ${nf(st.fit.r2, 3)}`); X.step(2);
  }
  function score() {
    const scs = new Set(st.log.map((l) => l[0])), gs = st.log.map((l) => l[2]), db = Math.abs(+P.b - W.bT);
    const c1 = db <= 0.2, c2 = !!st.fit, c3 = st.orgs.length >= 3, c4 = scs.size >= 2, c5 = gs.some((g) => g === 0) && gs.some((g) => g >= 0.5);
    const sc = (c1 ? 30 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 15 : 0);
    let gi = 0, lo = 0; F.rate.forEach((v, r) => { if (v > F.rate[gi]) gi = r; if (v < F.rate[lo]) lo = r; });
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Зайн бууралтын илтгэгчийг ажиглалттай тааруулсан (|b − b*| ≤ 0.2, 30): таны b = ${nf(+P.b, 2)}, жинхэнэ b* = ${nf(W.bT, 2)}, RMSE = ${nf(F.rmse, 3)}` +
      `<br>${ok(c2)} Регрессээр үнэлсэн (20)${st.fit ? `: b̂ = ${nf(st.fit.b, 2)}, γ̂ = ${nf(st.fit.g, 2)} (жинхэнэ γ* = ${nf(W.gT, 2)}), R² = ${nf(st.fit.r2, 3)}` : ""}` +
      `<br>${ok(c3)} ${st.orgs.length} бүсийн урсгалыг судалсан (≥ 3, 15)<br>${ok(c4)} ${scs.size} бодлогын хувилбарыг бүртгэсэн (≥ 2, 20)` +
      `<br>${ok(c5)} γ = 0 (зөвхөн зай, хүн ам) ба γ ≥ 0.5 (түлхэх/татах хүчин зүйлтэй) хоёуланг бүртгэсэн (15)` +
      `<br>Одоогийн хувилбар (${SCS[P.scen]}): хамгийн их авагч — ${LET[gi]} ${W.reg[gi].name} (${sgn(F.rate[gi], 1)} ‰), хамгийн их алдагч — ${LET[lo]} ${W.reg[lo].name} (${sgn(F.rate[lo], 1)} ‰). ` +
      "Лавлах: эмпирик судалгаанд b ихэвчлэн 0.5–2.5 (тээвэр, харилцаа сайжрах тусам буурна).");
    X.step(5);
  }
  return {
    title: "Шилжих хөдөлгөөн: таталцлын загвар, түлхэх ба татах хүчин зүйл",
    goal: "Зохиомол улсын 9 бүсийн хоорондох шилжилтийг <b>таталцлын загвар</b>-аар (M = k·Pᵢ·Pⱼ/dᵇ) тооцож, урсгалыг 3D газрын зураг дээр нуман сумаар харах; " +
      "<b>түлхэх/татах хүчин зүйл</b> (цалин, ажилгүйдэл, үйлчилгээ, байгалийн эрсдэл)-ийн нөлөө, <b>цэвэр шилжилт</b>, үр ашгийг хэмжих; «ажигласан» урсгалаар b-г тааруулж, регрессээр үнэлэх.",
    kit: ["Зохиомол улсын 3D газрын зураг (9 бүс, 480 × 320 км)", "Урсгалын нуман сум ба хөдөлгөөнт бөөмс", "Тооллогын «ажигласан» шилжилтийн матриц 9 × 9", "Зайн бууралтын график (ln–ln)", "Бодлогын 5 хувилбар"],
    theory: "<b>Равенштейн (1885):</b> ихэнх шилжилт ойрын зайд, том төв рүү; урсгал бүр эсрэг урсгалтай. " +
      "<b>Таталцлын загвар (Зипф, 1946):</b> M<sub>ij</sub> = k·P<sub>i</sub>·P<sub>j</sub>/d<sub>ij</sub><sup>b</sup> — " +
      "b нь зайн бууралтын илтгэгч (зай саад болох хэмжээ), k — тогтмол (энд нийт шилжилтийг хүн амын 1.2 %-тай тэнцүүлж тааруулна).<br>" +
      "<b>Ли (1966) түлхэх/татах:</b> гарах бүсийн сөрөг (ажилгүйдэл, ган, зуд, үйлчилгээ муу) ба очих бүсийн эерэг хүчин зүйл; энд F = e<sup>γ(s<sub>j</sub> − s<sub>i</sub>)</sup>, " +
      "s = 0.45·z(цалин) − 0.3·z(ажилгүйдэл) + 0.3·z(үйлчилгээ) − 0.3·z(эрсдэл). γ = 0 үед M<sub>ij</sub> = M<sub>ji</sub> — цэвэр шилжилт 0: зөвхөн бүсийн ялгаа цэвэр урсгал үүсгэнэ.<br>" +
      "<b>Цэвэр шилжилт</b> = ирсэн − гарсан; коэф. = цэвэр/хүн ам × 1000 (‰); <b>үр ашиг</b> = |цэвэр|/(ирсэн + гарсан) × 100 %.<br>" +
      "<b>Үнэлгээ:</b> ln(M/P<sub>i</sub>P<sub>j</sub>) = ln k − b·ln d + γ·Δs — шугаман регресс. Бүх бүс, тоо — зохиомол, сургалтын утга.",
    safety: "Компьютерийн ажил. Шилжилтийн тооллого, бүртгэлийн өгөгдөл хувь хүний мэдээлэл агуулдаг — нэгтгэсэн (бүсийн) түвшинд л ашиглаж, хувь хүнийг таних боломжгүй болгоно. " +
      "Загварын таамгийг бодлогын шийдвэрт ашиглахдаа тодорхой бус байдлыг (RMSE, R²) заавал дурдана.",
    steps: ["Газрын зураг дээр бүс дээр дарж (эсвэл «Гарах бүс»-ээр) гарсан, ирсэн урсгалын сумыг харна.", "b-г өөрчилж загварын шугамыг ажигласан цэгүүдтэй давхцуулна (RMSE хамгийн бага).",
      "«Регресс» — b̂, γ̂-г үнэлж, гулсуурын утгатай харьцуулна.", "γ = 0 ба γ > 0 үед цэвэр шилжилтийг «Бүртгэх»-ээр бүртгэнэ.",
      "Бодлогын хувилбаруудыг сольж аль бүс хүн ам авч, алдаж байгааг бүртгэнэ.", "«Дүгнэлт» — оноо, жинхэнэ b*-тэй харьцуулалт."],
    params: [
      { k: "org", n: "Гарах бүс", opts: LET.slice(0, NR).map((l, r) => [r, r ? `${l} бүс` : `${l} бүс (нийслэл)`]), v: 0 },
      { k: "view", n: "Урсгал", opts: [["out", "Гарсан урсгал"], ["in", "Ирсэн урсгал"], ["top", "Улсын 12 том урсгал"]], v: "out" },
      { k: "b", n: "Зайн бууралтын илтгэгч b", min: 0.5, max: 3, step: 0.05, v: 1 },
      { k: "gam", n: "Түлхэх/татах хүчин зүйлийн жин γ", min: 0, max: 2, step: 0.1, v: 1 },
      { k: "scen", n: "Бодлогын хувилбар", opts: SC, v: "base" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "fit", n: "Регресс", icon: "chart" }, { k: "new", n: "Шинэ улс", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "ln(d / 100 км)", y: "ln(M / PᵢPⱼ)", type: "scatter", fit: true, series: [{ n: "Ажигласан", c: "#0f172a" }, { n: "Загвар (b)", c: "#f97316" }] },
    cols: ["Хувилбар", "b", "γ", "Бүс", "Гарсан", "Ирсэн", "Цэвэр", "Коэф., ‰", "Үр ашиг, %", "RMSE"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.orgs = []; st.log = []; st.fit = null; X.clearRows(); X.result(null); build(); visit(org()); },
    onParam(k) {
      if (!W) return;
      if (k === "org") { visit(org()); update(); X.step(0); }
      else if (k === "view") arcs();
      else if (k === "b") { update(); X.step(1); }
      else update();
    },
    onAction(k) {
      if (k === "rec") { const o = org();
        X.row([SCS[P.scen], +P.b, +P.gam, `${LET[o]} ${W.reg[o].name}`, Math.round(F.out[o]), Math.round(F.inn[o]), Math.round(F.net[o]), +F.rate[o].toFixed(2), +F.eff[o].toFixed(1), +F.rmse.toFixed(3)]);
        st.log.push([P.scen, +P.b, +P.gam]); if (st.log.length > 60) st.log.shift(); X.note(`Бүртгэв: ${LET[o]} бүс, цэвэр ${sgn(F.net[o], 0)} хүн/жил`);
        const gs = st.log.map((l) => l[2]); if (gs.includes(0) && gs.some((g) => g >= 0.5)) X.step(3); if (new Set(st.log.map((l) => l[0])).size >= 2) X.step(4); }
      else if (k === "fit") fit();
      else if (k === "new") { st.seed = seed0(); st.fit = null; st.orgs = [org()]; build(); X.note("Шинэ зохиомол улс үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!pUsed) return; ph = (ph + dt * 0.22) % 1;
      for (let i = 0; i < pUsed; i++) { const p = paths[pAs[i * 2]]; if (!p) continue; const t = ((pAs[i * 2 + 1] + ph) % 1) * 9.999, s = Math.floor(t), u = t - s, a = p.pts[s], b = p.pts[s + 1];
        PT.set(i, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u + 0.01, a.z + (b.z - a.z) * u); }
      PT.flush();
    },
    read: () => { if (!W || !F) return []; const o = org(); return [["Гарах бүс", `${LET[o]} ${W.reg[o].name}`], ["Хүн ам", nfi(W.reg[o].pop * 1000), "хүн"],
      ["Гарсан / ирсэн", `${nfi(F.out[o])} / ${nfi(F.inn[o])}`, "хүн/жил"], ["Цэвэр шилжилт", sgn(F.net[o], 0), "хүн/жил"], ["Цэвэр шилжилтийн коэф.", sgn(F.rate[o], 2), "‰"],
      ["Шилжилтийн үр ашиг", nf(F.eff[o], 1), "%"], ["Улсын нийт шилжилт", nfi(F.tot), "хүн/жил"], ["k (тааруулсан)", nf(F.k, F.k < 0.1 ? 4 : 3)], ["RMSE (ln M)", nf(F.rmse, 3)],
      ["Регрессийн b̂ / γ̂", st.fit ? `${nf(st.fit.b, 2)} / ${nf(st.fit.g, 2)}` : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, orgs: st.orgs, log: st.log, fit: st.fit }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd0 = okS(s.seed) ? s.seed : st.seed;
      st.orgs = arr(s.orgs, NR).filter((v) => Number.isInteger(v) && v >= 0 && v < NR);
      st.log = arr(s.log, 60).filter((r) => Array.isArray(r) && r.length >= 3).map((r) => [oneOf(r[0], SCK, "base"), num(r[1], 0.5, 3, 1), num(r[2], 0, 2, 0)]);
      const f = s.fit; st.fit = f && typeof f === "object" && Number.isFinite(f.b) ? { b: num(f.b, -10, 10, 0), g: num(f.g, -10, 10, 0), r2: num(f.r2, 0, 1, 0) } : null;
      if (sd0 !== st.seed || !W) { st.seed = sd0; build(); } else update();
    },
    dispose() {},
  };
};

/* ======================= urblvl — хотжилтын түвшин, S муруй (Нортам) ======================= */
M.urblvl = (X, K, B, G) => {
  const NC = 6, CN = ["А улс", "Б улс", "В улс", "Г улс", "Д улс", "Е улс"], CC = ["#2563eb", "#f97316", "#16a34a", "#e11d48", "#7c3aed", "#0891b2"];
  const PROF = [[1890, 0.034, 86, "эрт аж үйлдвэржсэн"], [1950, 0.045, 82, "дунд хөгжилтэй"], [1978, 0.062, 78, "шинээр аж үйлдвэржсэн"], [2002, 0.05, 72, "хожуу, хурдан"],
    [2040, 0.033, 68, "хөдөө аж ахуйн"], [1962, 0.07, 93, "хот-улс маягийн"]];
  const CEN = [1900, 1920, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020], STN = ["I — эхний (удаан өсөлт)", "II — хурдасгах (огцом өсөлт)", "III — төгсгөлийн (тогтворжилт)"];
  const st = { seed: seed0(), cen: [], fits: [], stg: [0, 0, 0, 0, 0, 0] };
  const P = X.p, SM = K.small, NL = 20, NG = 16, NTR = 6, COLS = SM ? 2 : 3, TWd = 3.3, TDp = 2.3, GXs = 3.7, GZs = 2.75, PH = 0.12;
  const U = (q, t) => q.um / (1 + Math.exp(-q.r * (t - q.t0))), stage = (u) => (u < 30 ? 0 : u < 70 ? 1 : 2);
  const pos = (q) => [(q % COLS - (COLS - 1) / 2) * GXs, (Math.floor(q / COLS) - (NC / COLS - 1) / 2) * GZs + 0.7];
  let C = null;
  function world(seed) { const R = rx(hash(seed, "urb"));
    return PROF.map(([t0, r, um, nm]) => { const o = { t0: Math.round(t0 + R.g() * 7), r: +(r * (0.85 + 0.3 * R())).toFixed(4), um: Math.round(clamp(um + R.g() * 3, 60, 97)), nm };
      o.obs = CEN.map((y) => +clamp(U(o, y) + R.g() * 1.2, 0.3, 99).toFixed(1)); return o; }); }
  // 3D: 6 улсын диорама (хавтан, хотын барилга, гэр, мод), сонгосон улсын хүрээ, S муруйн самбар
  const lots = [], gpos = [], R0 = rx(9127);
  for (let q = 0; q < NC; q++) { const [cx, cz] = pos(q), L1 = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) L1.push({ x: cx - 1.38 + c * 0.32, z: cz - 0.55 + r * 0.36, w: 0.24, d: 0.26, h: 0.005, c: "#e2e8f0" });
    L1.sort((a, b) => Math.hypot(a.x - (cx - 0.74), a.z - cz) - Math.hypot(b.x - (cx - 0.74), b.z - cz)); lots.push(...L1);
    for (let k = 0; k < NG; k++) gpos.push([cx + 0.15 + R0() * 1.35, cz - 0.95 + R0() * 1.9]);
    K.put(K.plate(TWd, TDp, "#9cbf7a", { h: PH }), cx, 0, cz); }
  const CT = G.city(lots); CT.g.position.y = PH;
  const GR = gers(K, NC * NG), TRS = G.trees(NC * NTR, { kind: "broad" });
  for (let q = 0; q < NC; q++) { const [cx, cz] = pos(q); for (let k = 0; k < NTR; k++) TRS.set(q * NTR + k, cx - 1.5 + k * 0.6, PH, cz + TDp / 2 - 0.16, 0.26 + 0.06 * (k % 2), (k % 3) * 0.3 - 0.3); }
  const SEL = K.sculpt("gppb-sel", (s) => { const t = 0.05, h = 0.06, w = TWd + 0.12, d = TDp + 0.12, c = "#facc15"; s.box(w, h, t, 0, 0, -d / 2, c).box(w, h, t, 0, 0, d / 2, c).box(t, h, d, -w / 2, 0, 0,
    c).box(t, h, d, w / 2, 0, 0, c); });
  K.root.add(SEL);
  const LB = CN.map((n, q) => { const [cx, cz] = pos(q); return K.label(n, [cx, 0.75, cz + TDp / 2 - 0.1]); });
  const zTop = pos(0)[1] - TDp / 2, BD = G.board(1024, 480, { w: SM ? 7.2 : 9, at: [0, 0, zTop - 0.7], tilt: -0.22, title: "Хотжилтын S муруй (6 улс)" });
  function update() {
    const y = +P.year, sel = +P.c;
    for (let q = 0; q < NC; q++) { const u = U(C[q], y), nb = Math.round(u / 100 * NL), ng = Math.round((100 - u) / 100 * NG);
      for (let k = 0; k < NL; k++) { const vis = k < nb, h = vis ? 0.06 + 0.75 * (u / 100) ** 2 * (1 - 0.55 * k / NL) + 0.04 * ((k * 7) % 3) : 0.005;
        CT.set(q * NL + k, { h, w: vis ? 0.24 : 0.001, d: vis ? 0.26 : 0.001, c: vis ? mixc(CC[q], "#e2e8f0", 0.45 + 0.35 * k / NL) : "#9cbf7a" }); }
      for (let k = 0; k < NG; k++) { const [gx, gz] = gpos[q * NG + k]; if (k < ng) GR.set(q * NG + k, gx, PH, gz, 0.085); else GR.hide(q * NG + k); }
      LB[q].set(`${CN[q]} · ${nf(u, 0)} %`).hot(q === sel); }
    const [sx, sz] = pos(sel); SEL.position.set(sx, PH, sz);
    st.stg[sel] |= 1 << stage(U(C[sel], y)); if (st.stg[sel] === 7) X.step(3);
    board(); chart();
  }
  function board() {
    const c = BD.ctx, Wb = BD.cw, Hb = BD.ch, y = +P.year, sel = +P.c; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, Wb, Hb);
    tx(c, "Хотын хүн амын хувь, % — 6 зохиомол улс", 22, 28, { s: 24, w: 800, max: Wb * 0.62 }); tx(c, `${y} он`, Wb - 22, 28, { s: 24, w: 800, a: "right", c: "#b45309" });
    const S = C.map((q, k) => ({ pts: Array.from({ length: 31 }, (_, s) => [1800 + s * 10, U(q, 1800 + s * 10)]), c: CC[k], w: k === sel ? 7 : 2.5 }));
    plot(c, 8, 50, Wb - 16, Hb - 58, S, { xr: [1800, 2100], yr: [0, 100], s: 17, xf: (v) => String(Math.round(v)),
      lines: [{ y: 30, c: "#94a3b8", n: "I | II" }, { y: 70, c: "#94a3b8", n: "II | III" }, { x: y, c: "#0f172a" }, { x: 2020, c: "#cbd5e1", n: "таамаг →" }] });
    BD.dirty();
  }
  function chart() {
    const q = +P.c, rec = st.cen.filter(([a]) => a === q).map(([, y]) => [y, C[q].obs[CEN.indexOf(y)]]).sort((a, b) => a[0] - b[0]), f = st.fits.find((x) => x[0] === q);
    X.plotSet(0, rec); X.plotSet(1, f ? Array.from({ length: 31 }, (_, s) => [1800 + s * 10, +(f[3] / (1 + Math.exp(-f[1] * (1800 + s * 10 - f[2])))).toFixed(2)]) : []);
    X.plotSet(2, [[+P.year, +U(C[q], +P.year).toFixed(2)]]);
  }
  function record() {
    const y = +P.year, q = +P.c; if (y > 2025) { X.note("2020 оноос хойш тооллого байхгүй — оныг 1900–2020 болгоно уу", true); return; }
    const cy = CEN.reduce((b, v) => (Math.abs(v - y) < Math.abs(b - y) ? v : b), CEN[0]);
    if (st.cen.some(([a, b]) => a === q && b === cy)) { X.note(`${CN[q]} — ${cy} оны тооллого аль хэдийн бүртгэгдсэн`); return; }
    st.cen.push([q, cy]); if (st.cen.length > 60) st.cen.shift();
    const u = C[q].obs[CEN.indexOf(cy)], prev = st.cen.filter(([a, b]) => a === q && b < cy).map(([, b]) => b).sort((a, b) => b - a)[0];
    const rate = prev != null ? (u - C[q].obs[CEN.indexOf(prev)]) / (cy - prev) : NaN;
    X.row([CN[q], cy, u, STN[stage(u)].split(" — ")[0], Number.isFinite(rate) ? +rate.toFixed(2) : "—"]); X.note(`${CN[q]}, ${cy}: ${nf(u, 1)} %`); chart(); X.step(1);
    if (new Set(st.cen.map((c) => c[0])).size >= 3) X.step(4);
  }
  function fitS() {
    const q = +P.c, um = +P.um, pts = st.cen.filter(([a]) => a === q).map(([, y]) => [y, C[q].obs[CEN.indexOf(y)]]).filter(([, u]) => u > 0.2 && u < um - 0.5);
    if (pts.length < 4) { X.note(`${CN[q]}: Uₘₐₓ-аас бага 4 ба түүнээс олон тооллого бүртгэнэ үү (одоо ${pts.length})`, true); return; }
    const r = ols(pts.map((p) => p[0]), pts.map(([, u]) => Math.log(u / (um - u)))); if (!r.ok || !(r.b[1] > 0)) { X.note("Тааруулах боломжгүй — өөр он, Uₘₐₓ сонгоно уу", true); return; }
    const t0 = -r.b[0] / r.b[1]; st.fits = st.fits.filter((x) => x[0] !== q); st.fits.push([q, +r.b[1].toFixed(5), +t0.toFixed(1), um, +r.r2.toFixed(4)]);
    X.note(`${CN[q]}: r̂ = ${nf(r.b[1], 3)}/жил, t₀ = ${nf(t0, 0)}, R² = ${nf(r.r2, 3)}`); chart(); X.step(2);
  }
  const t50 = (f) => (f && f[3] > 50 ? f[2] - Math.log(f[3] / 50 - 1) / f[1] : NaN);
  function score() {
    const fs = st.fits.map((f) => ({ f, n: st.cen.filter(([a]) => a === f[0]).length })).filter((x) => x.n >= 4), best = fs.sort((a, b) => Math.abs(a.f[1] / C[a.f[0]].r - 1) - Math.abs(b.f[1] / C[b.f[0]].r - 1))[0];
    const c1 = !!best, er = best ? Math.abs(best.f[1] / C[best.f[0]].r - 1) : 1, et = best ? Math.abs(best.f[2] - C[best.f[0]].t0) : 99, c2 = er <= 0.25, c3 = et <= 10;
    const cnt = {}; st.cen.forEach(([a]) => (cnt[a] = (cnt[a] || 0) + 1)); const nc = Object.values(cnt).filter((v) => v >= 2).length, c4 = nc >= 3, c5 = st.stg.some((v) => v === 7);
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0), bq = best ? best.f[0] : -1;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 4+ тооллогоор S муруй тааруулсан (25)${best ? ` — ${CN[bq]}: r̂ = ${nf(best.f[1], 3)}, t̂₀ = ${nf(best.f[2], 0)}, Uₘₐₓ = ${best.f[3]} %` : ""}` +
      `<br>${ok(c2)} r̂ жинхэнэ утгаас ≤ 25 % зөрүүтэй (20)${best ? `: жинхэнэ r = ${nf(C[bq].r, 3)} (зөрүү ${nf(er * 100, 0)} %)` : ""}` +
      `<br>${ok(c3)} Гулзайлтын он t₀ ±10 жилд (15)${best ? `: жинхэнэ t₀ = ${C[bq].t0}, Uₘₐₓ = ${C[bq].um} %` : ""}` +
      `<br>${ok(c4)} ${nc} улсыг 2+ тооллогоор харьцуулсан (≥ 3, 20)<br>${ok(c5)} Нэг улсад Нортамын 3 үе шатыг бүгдийг ажигласан (20)` +
      "<br>Лавлах: хотжилтын хурд U = Uₘₐₓ/2 үед хамгийн их (dU/dt = r·Uₘₐₓ/4); дэлхийн хотжилт ≈ 57 % (2020-иод он, НҮБ-ын ойролцоо үнэлгээ).");
    X.step(5);
  }
  return {
    title: "Хотжилтын түвшин ба хурд: Нортамын S муруй",
    goal: "Зохиомол 6 улсын <b>хотжилтын түвшин</b> (хотын хүн амын хувь)-г 1800–2100 онд харьцуулж, <b>S муруй</b>-н 3 үе шат (Нортам)-ыг тодорхойлох; " +
      "тооллогын өгөгдлөөр логистик муруйг тааруулж <b>хотжилтын хурд</b>, гулзайлтын оныг үнэлэх; 3D диорама дээр хот (барилга) ба хөдөө (гэр)-гийн харьцааг харах.",
    kit: ["6 улсын 3D диорама (хотын барилга, гэр, мод)", "S муруйн самбар (1800–2100)", "Тооллогын өгөгдөл (1900–2020, 10 удаа)", "Логистик (logit) регресс", "Нортамын үе шатын хил (30 %, 70 %)"],
    theory: "<b>Хотжилтын түвшин</b> U = хотын хүн ам/нийт × 100 %. <b>Хотжилтын хурд</b> — U-гийн жилийн өөрчлөлт (%-ийн нэгж/жил) эсвэл харьцангуй (1/U)·dU/dt.<br>" +
      "<b>Нортам (1975):</b> I — эхний үе (U &lt; 25–30 %, хөдөө аж ахуйн нийгэм, удаан өсөлт); II — хурдасгах үе (30–70 %, аж үйлдвэржилт, хөдөөнөөс хот руу их шилжилт); " +
      "III — төгсгөлийн үе (&gt; 70 %, өсөлт удааширч тогтворжино, хот-орчмын тэлэлт).<br>" +
      "<b>Логистик загвар:</b> U(t) = U<sub>max</sub>/(1 + e<sup>−r(t − t<sub>0</sub>)</sup>); шугаманчлал: ln[U/(U<sub>max</sub> − U)] = r·t − r·t<sub>0</sub> — тооллогын цэгээр регресс. " +
      "Гулзайлт t<sub>0</sub>-д U = U<sub>max</sub>/2, хурд хамгийн их = r·U<sub>max</sub>/4.<br>Улсуудын параметр — зохиомол, сургалтын утга; 2020 оноос хойших хэсэг — загварын таамаг.",
    safety: "Компьютерийн ажил. Улс бүр «хот»-ыг өөрөөр тодорхойлдог (хүн амын тоо, нягт, засаг захиргаа) — улс хооронд харьцуулахдаа тодорхойлолтыг заавал шалгана. " +
      "Таамаг (2020 оноос хойш) тодорхой бус: Uₘₐₓ-ийн сонголт үр дүнг ихээр өөрчилнө.",
    steps: ["Улс ба оныг сольж 3D диорама (барилга ↔ гэр) ба S муруйг ажиглана.", "1900–2020 оны тооллогыг «Тооллого бүртгэх»-ээр нэг улсад дор хаяж 4-ийг бүртгэнэ.",
      "Uₘₐₓ-ийг тохируулж «S муруй тааруулах» — r̂, t̂₀, хагас (50 %) хүрэх оныг үнэлнэ.", "Оныг 1800 → 2100 болгож Нортамын 3 үе шатыг нэг улсад тодорхойлно.",
      "Дор хаяж 3 улсыг тооллогоор харьцуулж хурдыг бүртгэнэ.", "«Дүгнэлт» — оноо, жинхэнэ параметртэй харьцуулалт."],
    params: [
      { k: "c", n: "Улс", opts: CN.map((n, q) => [q, `${n} (${PROF[q][3]})`]), v: 2 },
      { k: "year", n: "Он", u: "", min: 1800, max: 2100, step: 5, v: 1950 },
      { k: "um", n: "Дээд хязгаар Uₘₐₓ (тааруулахад)", u: "%", min: 60, max: 100, step: 1, v: 85 },
    ],
    actions: [{ k: "rec", n: "Тооллого бүртгэх", icon: "rec", pri: true }, { k: "fit", n: "S муруй тааруулах", icon: "chart" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт",
      icon: "check" }],
    chart: { x: "Он", y: "Хотын хүн ам, %", type: "both", xr: [1800, 2100], yr: [0, 100], lines: [{ y: 30, n: "I | II", c: "#94a3b8" }, { y: 70, n: "II | III", c: "#94a3b8" }],
      series: [{ n: "Тооллого (бүртгэсэн)", c: "#0f172a" }, { n: "Тааруулсан муруй", c: "#f97316" }, { n: "Одоогийн он", c: "#2563eb" }] },
    cols: ["Улс", "Он", "Хотын хүн ам, %", "Үе шат", "Хурд, %-ийн нэгж/жил"],
    view: K.view({ w: SM ? 8.6 : 12.6, h: SM ? 11.5 : 8.6, target: [0, SM ? 1.2 : 1.1, SM ? 0.1 : 0.2], dir: [0, 0.8, 1] }),
    reset() { st.seed = seed0(); st.cen = []; st.fits = []; st.stg = [0, 0, 0, 0, 0, 0]; C = world(st.seed); X.clearRows(); X.result(null); update(); },
    onParam(k) { if (!C) return; if (k === "um") { chart(); return; } update(); if (k === "year" || k === "c") X.step(0); },
    onAction(k) {
      if (k === "rec") record(); else if (k === "fit") fitS();
      else if (k === "new") { st.seed = seed0(); st.cen = []; st.fits = []; C = world(st.seed); X.clearRows(); update(); X.note("Шинэ зохиомол өгөгдөл үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => { if (!C) return []; const q = +P.c, y = +P.year, o = C[q], u = U(o, y), f = st.fits.find((x) => x[0] === q);
      return [["Улс", CN[q]], ["Он", String(y)], ["Хотжилтын түвшин", nf(u, 1), "%"], ["Үе шат (Нортам)", STN[stage(u)]], ["Хотжилтын хурд", nf(o.r * u * (1 - u / o.um), 2), "%-ийн нэгж/жил"],
        ["Харьцангуй хурд", nf(o.r * (1 - u / o.um) * 100, 2), "%/жил"], ["Хөдөөгийн хүн ам", nf(100 - u, 1), "%"], ["Тааруулсан r̂", f ? nf(f[1], 3) : "—", "1/жил"],
        ["Тааруулсан t̂₀", f ? nf(f[2], 0) : "—"], ["50 % хүрэх он (таамаг)", f && Number.isFinite(t50(f)) ? nf(t50(f), 0) : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, cen: st.cen, fits: st.fits, stg: st.stg }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd0 = okS(s.seed) ? s.seed : st.seed;
      st.cen = arr(s.cen, 60).filter((r) => Array.isArray(r) && Number.isInteger(r[0]) && r[0] >= 0 && r[0] < NC && CEN.includes(r[1])).map((r) => [r[0], r[1]]);
      st.fits = arr(s.fits, NC).filter((r) => Array.isArray(r) && Number.isInteger(r[0]) && r[0] >= 0 && r[0] < NC && r.length >= 5)
        .map((r) => [r[0], num(r[1], 1e-4, 1, 0.05), num(r[2], 1500, 2500, 2000), num(r[3], 60, 100, 85), num(r[4], 0, 1, 0)]);
      const sg = arr(s.stg, NC); st.stg = Array.from({ length: NC }, (_, q) => (Number.isInteger(sg[q]) ? sg[q] & 7 : 0));
      if (sd0 !== st.seed || !C) { st.seed = sd0; C = world(sd0); } update();
    },
    dispose() {},
  };
};

/* ======================= urbrur — хот ба хөдөө: градиент, үйлчилгээний хүртээмж, шилжилтийн нөлөө ======================= */
M.urbrur = (X, K, B, G) => {
  const KU = 1.25, CI = 48, CJ = 32, DT = 0.5, NB = 260, NGR = 70, NTR = 50, AREA = KU * KU;
  const ZN = [[5000, "Хотын төв", "#7f1d1d"], [1500, "Хотын суурьшил", "#dc2626"], [400, "Хотын зах", "#f97316"], [100, "Хот орчмын бүс", "#facc15"], [10, "Хөдөө", "#84cc16"], [0, "Алслагдсан хөдөө", "#15803d"]];
  const ZRGB = ZN.map((z) => GK.h2r(z[2])), zoneOf = (d) => Math.max(0, ZN.findIndex((z) => d >= z[0]));
  const IND = { dens: ["Хүн амын нягт, хүн/км² (лог)", true], inc: ["Өрхийн орлого, сая ₮/сар", false], time: ["Эмнэлэгт хүрэх хугацаа, мин", false], agri: ["ХАА-д ажиллагсад, %", false] };
  const INDK = Object.keys(IND), AZK = [0, 45, 90, 135, 180, 225, 270, 315];
  const st = { seed: seed0(), recs: [], fac: [], gain: 0 };
  const P = X.p; let W = null, TR = null, MO = null, base = null, S = null, Fd = null, tm = null, pv = null;
  const tint = tintCv(GW, GH), BL = K.inst(K.boxGeo(), NB, { r: 0.6 }), VT = towns(K, 60), GR = gers(K, NGR), TRS = G.trees(NTR, { kind: "broad", scale: 0.2 });
  const lbP = K.label("", [0, -9, 0], { cls: "hot" });
  let MK = null, FM = [];
  const line = (a, b) => { const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); return Array.from({ length: n + 1 }, (_, q) => [a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n]); };
  function world(seed) {
    const R = rx(hash(seed, "urbrur")), g = dem(seed, "plain", 60), N = noise(hash(seed, "ur")), b0 = +(0.2 + R() * 0.12).toFixed(3), D0 = Math.round(6000 + R() * 4000);
    const U0 = 2 * Math.PI * D0 / (b0 * b0) / 1000, R0 = Math.round(300 + R() * 160), vil = [];
    for (let t = 0; vil.length < 4 && t < 600; t++) { const a = R() * TAU, rr = 16 + R() * 24, i = CI + Math.cos(a) * rr / KU, j = CJ + Math.sin(a) * rr / KU;
      if (i > 5 && i < GW - 6 && j > 5 && j < GH - 6 && vil.every((v) => Math.hypot(v[0] - i, v[1] - j) > 14)) vil.push([i, j, 0.6 + R() * 0.6]); }
    const ra = R() * TAU, roads = [];
    for (let q = 0; q < 4; q++) { const a0 = ra + q * TAU / 4 + (R() - 0.5) * 0.5, pts = [];
      for (let s = 0; s <= 70; s++) { const a = a0 + 0.15 * Math.sin(s * 0.12 + q), i = CI + Math.cos(a) * s, j = CJ + Math.sin(a) * s; if (i < 0 || j < 0 || i > GW - 1 || j > GH - 1) break; pts.push([i, j]);
        } roads.push(pts); }
    for (const v of vil) { let best = null, bd = Infinity; for (const rd of roads.slice(0, 4)) for (const p of rd) { const d = Math.hypot(p[0] - v[0], p[1] - v[1]); if (d < bd) { bd = d; best = p;
      } } if (best) roads.push(line(v, best)); }
    roads.push(ringPts(CI, CJ, 7 / KU, 40));
    const cost = grid(GW, GH, 3, KU * 1000); for (const rd of roads) for (let q = 1; q < rd.length; q++) for (const [i, j] of line(rd[q - 1], rd[q])) cost.a[Math.round(j) * GW + Math.round(i)] = 1;
    const rn = new Float32Array(GW * GH); let rs = 0;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const v = (0.35 + 0.65 * (0.5 + 0.5 * N.fbm(i * 0.07, j * 0.07, { oct: 3 }))) * Math.exp(-Math.hypot(i - CI, j - CJ) * KU / 22);
      rn[j * GW + i] = v; rs += v; }
    const bld = Array.from({ length: NB }, () => { const rr = Math.min(-Math.log(1 - R() * 0.997) / b0 * 0.85, 26), a = R() * TAU; return [clamp(CI + Math.cos(a) * rr / KU, 0, GW - 1), clamp(CJ +
      Math.sin(a) * rr / KU, 0, GH - 1), R()]; });
    const ger = []; for (let t = 0; ger.length < NGR && t < 3000; t++) { const i = 2 + R() * (GW - 5), j = 2 + R() * (GH - 5); if (Math.hypot(i - CI, j - CJ) * KU > 14) ger.push([i, j]); }
    const tre = []; for (let t = 0; tre.length < NTR && t < 3000; t++) { const i = 1 + R() * (GW - 3), j = 1 + R() * (GH - 3), rk = Math.hypot(i - CI, j - CJ) * KU; if (rk > 9 && rk < 30) tre.push([i, j, R()]); }
    const hos = [[CI + 0.6, CJ - 0.4]].concat(vil.slice().sort((a, b) => b[2] - a[2]).slice(0, 2).map((v) => [v[0] + 0.8, v[1]]));
    return { g, b0, D0, U0, R0, vil, roads, cost, rn, rs, bld, ger, tre, hos, yU0: +(2.2 + R() * 0.6).toFixed(2), yR0: +(0.9 + R() * 0.3).toFixed(2) };
  }
  function simulate() {
    const mu = +P.mu;
    S = sdyn({ stocks: { U: W.U0, R: W.R0 }, P: { mu }, dt: DT, T: 30,
      aux: (s) => { const yU = W.yU0 * Math.pow(W.U0 / Math.max(1, s.U), 0.25), yR = W.yR0 * Math.pow(W.R0 / Math.max(1, s.R), 0.35); return { yU, yR, m: mu / 100 * s.R * clamp((yU / yR - 1) / 0.8, 0, 1.5) }; },
      flows: (s, a) => ({ U: 0.009 * s.U + a.m, R: 0.016 * s.R - a.m }) });
  }
  const stIdx = () => clamp(Math.round(+P.yr / DT), 0, S.n - 1);
  function fields() {
    const k = stIdx(), U = S.s.U[k], Rr = S.s.R[k], fu = U / W.U0, fr = Rr / W.R0, D0 = W.D0 * Math.sqrt(fu), b = W.b0 * Math.pow(fu, -0.25), yU = S.a.yU[k], yR = S.a.yR[k];
    const rho = Rr * 1000 * 0.75 / (W.rs * AREA), vs = W.vil.reduce((t, v) => t + v[2], 0), sig = 1.6 / KU, dens = grid(GW, GH, 0, KU * 1000), inc = grid(GW, GH, 0, KU * 1000), agri = grid(GW, GH, 0, KU * 1000);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const kk = j * GW + i, rk = Math.hypot(i - CI, j - CJ) * KU; let vg = 0, vd = 0;
      for (const v of W.vil) { const e = Math.exp(-((i - v[0]) ** 2 + (j - v[1]) ** 2) / (2 * sig * sig)); vg = Math.max(vg, e); vd += Rr * 1000 * 0.25 * (v[2] / vs) / (TAU * 1.6 * 1.6) * e; }
      dens.a[kk] = D0 * Math.exp(-b * rk) + rho * W.rn[kk] + vd; inc.a[kk] = yR + (yU - yR) * Math.exp(-rk / 10) + 0.25 * (yU - yR) * vg; agri.a[kk] = clamp(4 + 66 * (1 - Math.exp(-rk / 14)) - 30 * vg, 2, 80); }
    Fd = { dens, inc, agri, U, Rr, fu, fr, b, D0, yU, yR, share: U / (U + Rr) * 100 }; Fd.acc = access(tm);
  }
  function times() { const src = W.hos.concat(st.fac).map(([i, j]) => [clamp(Math.round(i), 0, GW - 1), clamp(Math.round(j), 0, GH - 1)]); const g = costDist(W.cost, src); for (let k = 0; k < g.a.length;
    k++) g.a[k] /= 1000; return g; }
  function access(t) { let a = 0, s = 0; for (let k = 0; k < GW * GH; k++) { const p = Fd ? Fd.dens.a[k] : 0; s += p; if (t.a[k] <= 30) a += p; } return s > 0 ? a / s * 100 : 0; }
  function build() {
    W = world(st.seed);
    if (!TR) { TR = G.terrain(W.g, { size: 11, hx: 1.2, at: [0, 0, 0.35], lift: 0.22, pick: (i, j) => pickAt(i, j), tag: "Хот–хөдөөгийн муж — дарж хэмжих цэг сонгоно" }); MO = mapOv(G, TR, W.g);
      MK = TR.mark(CI, CJ, "#2563eb", 1.3); for (let q = 0; q < 6; q++) FM.push(TR.mark(CI, CJ, q < 3 ? "#dc2626" : "#16a34a", 1.1)); }
    else TR.set(W.g, { rebase: true });
    base = hypCv(W.g); W.tre.forEach(([i, j, r], q) => { const p = TR.c2w(i, j, -0.01); TRS.set(q, p.x, p.y, p.z, 0.8 + 0.5 * r, r - 0.5); });
    tm = times(); simulate(); refresh();
  }
  function refresh() { Fd = null; fields(); scene(); probe(); }
  function scene() {
    tint.fill((k) => { const z = ZRGB[zoneOf(Fd.dens.a[k])]; return [z[0], z[1], z[2], 0.42]; });
    const fac = W.hos.concat(st.fac); FM.forEach((m) => (m.visible = false)); W.hos.forEach(([i, j], q) => { const m = FM[q]; if (m) { TR.place(m, i, j); m.visible = true; } }); st.fac.forEach(([i, j],
      q) => { const m = FM[3 + q]; if (m) { TR.place(m, i, j); m.visible = true; } });
    let nb = 0; const cs = TR.W / (GW - 1);
    W.bld.forEach(([i, j, r], q) => { const d = bil(Fd.dens, i, j); if (d < 350) { BL.hide(q); return; } const p = TR.c2w(i, j, -0.005), h = 0.03 + 0.55 * clamp(Math.log10(d / 350) / 1.5, 0, 1) * (0.45 + r);
      BL.set(q, p.x, p.y, p.z, cs * 0.55, h, cs * 0.55); BL.color(q, d > 5000 ? "#94a3b8" : d > 1500 ? "#cbd5e1" : "#e7e5e4"); nb++; });
    VT.clear(); W.vil.forEach((v) => VT.add(TR, v[0], v[1], Math.round(3 + 6 * v[2] * Math.sqrt(Fd.fr)), 0.07, "#fde68a", 0.6));
    const ng = Math.round(NGR * clamp(Fd.fr, 0, 1.4) * 0.7); W.ger.forEach(([i, j], q) => { if (q < ng && Fd.dens.a[Math.round(j) * GW + Math.round(i)] < 400) { const p = TR.c2w(i, j, -0.005); GR.set(q, p.x,
      p.y, p.z, 0.05); } else GR.hide(q); });
    Fd.nb = nb;
  }
  const probeIJ = () => { const a = +P.az * D2R, rr = +P.r / KU; return [clamp(CI + Math.sin(a) * rr, 0, GW - 1), clamp(CJ - Math.cos(a) * rr, 0, GH - 1)]; };
  function probe() {
    const [i, j] = probeIJ(), d = bil(Fd.dens, i, j); pv = { i, j, r: Math.hypot(i - CI, j - CJ) * KU, dens: d, inc: bil(Fd.inc, i, j), time: bil(tm, i, j), agri: bil(Fd.agri, i, j), z: zoneOf(d) };
    TR.place(MK, i, j); const top = TR.c2w(i, j, 0.75); lbP.at([top.x, top.y, top.z]).set(`${ZN[pv.z][1]} · ${nfi(d)} хүн/км² · ${nf(pv.time, 0)} мин`);
    paint(); chart();
  }
  function paint() {
    MO.draw(base, (c) => {
      MO.img(tint.cv); const u = MO.s, fs = u * 1.55;
      for (const rk of [10, 20, 30, 40]) MO.poly(ringPts(CI, CJ, rk / KU, 72), "rgba(15,23,42,.35)", Math.max(1, u * 0.12), [u * 0.6, u * 0.5]);
      for (const rd of W.roads) MO.poly(rd, "rgba(51,65,85,.9)", Math.max(1.5, u * 0.3));
      const a = +P.az * D2R; MO.poly([[CI, CJ], [CI + Math.sin(a) * 80, CJ - Math.cos(a) * 80]], "rgba(37,99,235,.85)", Math.max(1.5, u * 0.22), [u, u * 0.6]);
      for (const rk of [10, 20, 30, 40]) { const i = CI + Math.sin(a + 0.12) * rk / KU, j = CJ - Math.cos(a + 0.12) * rk / KU; if (i > 1 && j > 1 && i < GW - 2 && j < GH - 2) tx(c, `${rk} км`, MO.X(i),
        MO.Y(j), { s: fs * 0.75, w: 700, a: "center", halo: HALO, c: "#1e3a8a" }); }
      W.hos.concat(st.fac).forEach(([i, j], q) => { const x = MO.X(i), y = MO.Y(j); c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x, y, u * 0.9, 0, TAU); c.fill(); c.fillStyle = q < 3 ? "#dc2626" : "#16a34a";
        c.fillRect(x - u * 0.6, y - u * 0.18, u * 1.2, u * 0.36); c.fillRect(x - u * 0.18, y - u * 0.6, u * 0.36, u * 1.2); });
      MO.dot(pv.i, pv.j, u * 0.7, "#2563eb");
      const lx = u, ly = MO.ch - u * 7.6, bw = u * 21; MO.box(lx, ly, bw, u * 7);
      ZN.forEach((z, q) => { const x = lx + u * 0.6 + (q % 2) * bw / 2, y = ly + u * 1.1 + Math.floor(q / 2) * u * 2; c.fillStyle = z[2]; c.fillRect(x, y - u * 0.5, u * 1.4, u); tx(c, z[1], x + u * 1.8, y,
        { s: fs * 0.72, w: 700, max: bw / 2 - u * 2.6 }); });
    });
  }
  function chart() {
    const ind = P.ind, key = INDK.indexOf(ind) + 1, rs = st.recs.slice().sort((a, b) => a[0] - b[0]).map((r) => [r[0], r[key]]), a = +P.az * D2R, pr = [];
    for (let s = 0; s <= 24; s++) { const rk = s * 2.5, i = CI + Math.sin(a) * rk / KU, j = CJ - Math.cos(a) * rk / KU; if (i < 0 || j < 0 || i > GW - 1 || j > GH - 1) break;
      const v = ind === "dens" ? bil(Fd.dens, i, j) : ind === "inc" ? bil(Fd.inc, i, j) : ind === "time" ? bil(tm, i, j) : bil(Fd.agri, i, j); pr.push([rk, +v.toFixed(3)]); }
    X.plotSet(0, rs); X.plotSet(1, pr);
  }
  function pickAt(i, j) { const dx = i - CI, dy = j - CJ, az = mod(Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) * 45, 360), r = clamp(Math.round(Math.hypot(dx, dy) * KU), 0, 60);
    X.setParam("az", az); X.setParam("r", r); probe(); X.step(0); }
  function clarkB() {
    const g = {}; st.recs.forEach((r) => { if (r[5] <= 2 && r[0] >= 0.5) (g[r[6] + "|" + r[7]] ||= []).push(r); });
    const best = Object.values(g).sort((a, b) => b.length - a.length)[0]; if (!best || best.length < 4) return null;
    const o = ols(best.map((r) => r[0]), best.map((r) => Math.log(r[1]))); if (!o.ok) return null;
    const mu = best[0][6], yr = best[0][7], sim = sdyn({ stocks: { U: W.U0, R: W.R0 }, P: { mu }, dt: DT, T: 30,
      aux: (s) => { const yU = W.yU0 * Math.pow(W.U0 / Math.max(1, s.U), 0.25), yR = W.yR0 * Math.pow(W.R0 / Math.max(1, s.R), 0.35); return { yU, yR, m: mu / 100 * s.R * clamp((yU / yR - 1) / 0.8, 0, 1.5) }; },
      flows: (s, a) => ({ U: 0.009 * s.U + a.m, R: 0.016 * s.R - a.m }) }), k = clamp(Math.round(yr / DT), 0, sim.n - 1);
    return { b: -o.b[1], n: best.length, bt: W.b0 * Math.pow(sim.s.U[k] / W.U0, -0.25), r2: o.r2 };
  }
  function score() {
    const rr = st.recs.map((r) => r[0]), c1 = st.recs.length >= 5 && Math.min(...rr) < 5 && Math.max(...rr) > 40, cb = clarkB(), eb = cb ? Math.abs(cb.b / cb.bt - 1) : 1, c2 = !!cb && eb <= 0.3;
    const zs = new Set(st.recs.map((r) => r[5])), c3 = zs.size >= 4, c4 = st.recs.some((r) => r[7] === 30 && r[6] === 0) && st.recs.some((r) => r[7] === 30 && r[6] >= 2), c5 = st.gain >= 2;
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 5+ цэгт хэмжсэн, төвөөс &lt; 5 км ба &gt; 40 км хоёуланг хамарсан (25): ${st.recs.length} цэг` +
      `<br>${ok(c2)} Кларкийн градиент b-г хотын хэсгийн (нягт ≥ 400) 4+ цэгээр үнэлсэн, зөрүү ≤ 30 % (20)${cb ? `: b̂ = ${nf(cb.b, 3)}/км, жинхэнэ b = ${nf(cb.bt, 3)}/км (${cb.n} цэг)` : ""}` +
      `<br>${ok(c3)} ${zs.size} төрлийн бүсэд хэмжсэн (≥ 4, 15)<br>${ok(c4)} 30 жилийн дараах төлвийг μ = 0 ба μ ≥ 2 %-д харьцуулсан (20)` +
      `<br>${ok(c5)} Эмнэлэг нэмж 30 минутын хүртээмжийг ${nf(st.gain, 1)} %-ийн нэгжээр нэмэгдүүлсэн (≥ 2, 20)` +
      `<br>Одоо: хотын хүн ам ${nf(Fd.share, 1)} %, орлогын харьцаа хот/хөдөө ${nf(Fd.yU / Fd.yR, 2)}, 30 мин-д эмнэлэгт хүрэх ${nf(Fd.acc, 1)} %. ` +
      "Лавлах: Кларкийн b томоохон хотуудад ойролцоогоор 0.1–0.5/км (хот тэлэх тусам буурна).");
    X.step(5);
  }
  return {
    title: "Хот ба хөдөө: тасралтгүй муж, градиент, үйлчилгээний хүртээмж",
    goal: "Хотын төвөөс алслагдсан хөдөө хүртэлх <b>хот–хөдөөгийн тасралтгүй муж</b>-д хүн амын нягт, орлого, ХАА-н эзлэх хувь, эмнэлэгт хүрэх хугацааг хэмжиж <b>градиент</b> байгуулах; " +
      "<b>Кларкийн загвар</b>-аар нягтын бууралтыг үнэлэх; <b>хөдөөнөөс хот руу шилжих</b> эрчмийн нөлөөг 30 жилээр загварчлах; эмнэлэг байршуулж <b>үйлчилгээний хүртээмж</b>-ийг сайжруулах.",
    kit: ["Хот–хөдөөгийн 3D загвар (120 × 80 км, барилга, тосгон, гэр, мод)", "Замын сүлжээ (радиал, тойруу)", "Хэмжих цэг (чиглэл, зай)", "Эмнэлэг (байгаа 3, нэмэх ≤ 3)", "Шилжилтийн динамик загвар (30 жил)"],
    theory: "<b>Кларк (1951):</b> D(r) = D<sub>0</sub>·e<sup>−b·r</sup> — нягт төвөөс зайгаар экспоненциалаар буурна; ln D = ln D<sub>0</sub> − b·r. Хот томрох тусам D<sub>0</sub> өсөж, b буурна (тэлэлт). " +
      "Хотын хүн ам ≈ 2πD<sub>0</sub>/b².<br><b>Хот–хөдөөгийн тасралтгүй муж:</b> хотын төв → суурьшил → хотын зах → хот орчмын бүс (хосолмол газар ашиглалт) → хөдөө → алслагдсан хөдөө — хил огцом биш.<br>" +
      "<b>Шилжилт (Харрис–Тодаро):</b> хотын хүлээгдэх орлого хөдөөгийнхөөс их байх хооронд шилжилт үргэлжилнэ: m = μ·R·f(y<sub>хот</sub>/y<sub>хөдөө</sub>); хөдөөд хүн цөөрөхөд нэг хүнд ногдох орлого өсөж, " +
      "хотод ажиллах хүч илүүдэж орлого буурна.<br><b>Хүртээмж:</b> замаар 60 км/ц (1 мин/км), замгүй 20 км/ц (3 мин/км) — хамгийн бага хугацааны зам (Дийкстра). Бүх тоо — зохиомол, сургалтын утга.",
    safety: "Хээрийн судалгаанд: өрхийн орлогын асуулгад зөвшөөрөл авч, хувийн мэдээллийг нууцална; алслагдсан хөдөөд ганцаараа бүү яв — маршрут, холбоо барих цагаа мэдэгдэнэ, " +
      "өвлийн улиралд дулаан хувцас, түлш, усны нөөцтэй явна.",
    steps: ["Газрын зураг дээр дарж (эсвэл чиглэл, зайгаар) хэмжих цэгийг сонгоно.", "Төвөөс 0 → 60 км хүртэл 5+ цэгт «Хэмжилт бүртгэх» — градиентийг графикаар харна.",
      "Нягтыг (лог) сонгож хотын хэсгийн цэгүүдээр Кларкийн b-г үнэлнэ.", "Шилжилтийн эрчим μ ба оныг өөрчилж хот, хөдөөгийн өөрчлөлтийг бүртгэнэ (μ = 0 ба μ ≥ 2, 30 жил).",
      "Хүртээмж муу цэгт «Эмнэлэг нэмэх» — 30 минутын хүртээмжийн өөрчлөлтийг хэмжинэ.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "az", n: "Чиглэл (төвөөс)", opts: AZK.map((a, q) => [a, `${DIRN[q]} (${a}°)`]), v: 90 },
      { k: "r", n: "Төвөөс зай", u: "км", min: 0, max: 60, step: 1, v: 6 },
      { k: "mu", n: "Хөдөөнөөс хот руу шилжилт μ", u: "%/жил", min: 0, max: 4, step: 0.5, v: 1 },
      { k: "yr", n: "Хугацаа (одооноос)", u: "жил", min: 0, max: 30, step: 5, v: 0 },
      { k: "ind", n: "Градиентийн үзүүлэлт", opts: INDK.map((k) => [k, IND[k][0]]), v: "dens" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "fac", n: "Эмнэлэг нэмэх", icon: "plus" }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Төвөөс зай, км", y: IND.dens[0], type: "both", logy: true, fit: true, series: [{ n: "Хэмжилт (бүртгэсэн)", c: "#0f172a" }, { n: "Профиль (сонгосон чиглэл)", c: "#2563eb" }] },
    cols: ["Чиглэл", "Зай, км", "Бүс", "Нягт, хүн/км²", "Орлого, сая ₮", "Эмнэлэг, мин", "ХАА, %", "μ, %", "Жил"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.recs = []; st.fac = []; st.gain = 0; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (!W) return;
      if (k === "az" || k === "r") { probe(); X.step(0); }
      else if (k === "mu" || k === "yr") { simulate(); refresh(); }
      else if (k === "ind") { const d = IND[P.ind] || IND.dens; X.chartCfg({ y: d[0], logy: d[1], fit: d[1], series: [{ n: "Хэмжилт (бүртгэсэн)", c: "#0f172a" }, { n: "Профиль (сонгосон чиглэл)",
        c: "#2563eb" }] }); chart(); if (P.ind === "dens") X.step(2); }
    },
    onAction(k) {
      if (k === "rec") { const p = pv; st.recs.push([+p.r.toFixed(2), Math.round(p.dens), +p.inc.toFixed(3), +p.time.toFixed(1), +p.agri.toFixed(1), p.z, +P.mu, +P.yr]); if (st.recs.length > 60) st.recs.shift();
        X.row([DIRN[AZK.indexOf(+P.az)] || "—", +p.r.toFixed(1), ZN[p.z][1], Math.round(p.dens), +p.inc.toFixed(2), Math.round(p.time), Math.round(p.agri), +P.mu, +P.yr]); chart();
        X.note(`${ZN[p.z][1]}: ${nfi(p.dens)} хүн/км², ${nf(p.time, 0)} мин`); if (st.recs.length >= 5) X.step(1);
        if (st.recs.some((r) => r[7] === 30 && r[6] === 0) && st.recs.some((r) => r[7] === 30 && r[6] >= 2)) X.step(3); }
      else if (k === "fac") { if (st.fac.length >= 3) { X.note("Дээд тал нь 3 эмнэлэг нэмнэ", true); return; }
        const a0 = Fd.acc; st.fac.push([+pv.i.toFixed(2), +pv.j.toFixed(2)]); tm = times(); refresh(); const g = Fd.acc - a0; st.gain = Math.max(st.gain, g);
        X.note(`Эмнэлэг нэмэв: 30 мин-ийн хүртээмж ${nf(a0, 1)} → ${nf(Fd.acc, 1)} % (${sgn(g, 1)})`); if (g >= 2) X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.fac = []; st.gain = 0; build(); X.note("Шинэ газар үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => { if (!pv || !Fd) return []; return [["Цэг", `${DIRN[AZK.indexOf(+P.az)] || "—"}, ${nf(pv.r, 1)} км`], ["Бүс", ZN[pv.z][1]], ["Нягт", nfi(pv.dens), "хүн/км²"], ["Өрхийн орлого", nf(pv.inc, 2),
      "сая ₮/сар"],
      ["Эмнэлэгт хүрэх", nf(pv.time, 0), "мин"], ["ХАА-д ажиллагсад", nf(pv.agri, 0), "%"], ["Хотын хүн амын хувь", nf(Fd.share, 1), "%"], ["Хөдөөгийн хүн ам", nfi(Fd.Rr * 1000), "хүн"],
      ["Орлогын харьцаа хот/хөдөө", nf(Fd.yU / Fd.yR, 2)], ["30 мин-д эмнэлэгт хүрэх", nf(Fd.acc, 1), "% хүн ам"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, recs: st.recs, fac: st.fac, gain: st.gain }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd0 = okS(s.seed) ? s.seed : st.seed;
      st.recs = arr(s.recs, 60).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [num(r[0], 0, 80, 0), num(r[1], 0, 1e5, 0), num(r[2], 0, 10, 0), num(r[3], 0, 1e3, 0), num(r[4], 0, 100, 0),
        Math.round(num(r[5], 0, 5, 0)), num(r[6], 0, 4, 0), Math.round(num(r[7], 0, 30, 0))]);
      st.fac = arr(s.fac, 3).filter((p) => Array.isArray(p)).map((p) => [num(p[0], 0, GW - 1, CI), num(p[1], 0, GH - 1, CJ)]); st.gain = num(s.gain, -100, 100, 0);
      if (sd0 !== st.seed || !W) { st.seed = sd0; build(); } else { tm = times(); simulate(); refresh(); }
    },
    dispose() {},
  };
};

/* ======================= settle — суурьшлын систем: Кристаллер, хэв маяг, R, эрэмбэ-хэмжээ ======================= */
M.settle = (X, K, B, G) => {
  const KS = 2, AKM = (GW - 1) * (GH - 1) * KS * KS, F2 = 2, W2 = GW * F2, H2 = GH * F2, RHO = 3;
  const PATS = [["christ", "Төв газар (Кристаллер, зургаан өнцөгт тор)"], ["random", "Санамсаргүй"], ["cluster", "Бөөгнөрсөн"], ["linear", "Шугаман (гол, зам дагуу)"], ["site",
    "Байршлын хүчин зүйлээр (ус, рельеф, зам)"]];
  const PK = PATS.map((p) => p[0]), PS = { christ: "Кристаллер", random: "Санамсаргүй", cluster: "Бөөгнөрсөн", linear: "Шугаман", site: "Хүчин зүйл" };
  const KN = { 3: "K = 3 (зах зээлийн)", 4: "K = 4 (тээврийн)", 7: "K = 7 (засаг захиргааны)" };
  const LVN = ["Тосгон, бааз", "Сум, суурин", "Бүсийн хот", "Төв хот"], LVC = ["#fef3c7", "#fdba74", "#f97316", "#b91c1c"], LB_N = [1, 3, 6, 10], LB_H = [0.05, 0.1, 0.22, 0.42];
  const st = { seed: seed0(), log: [] };
  const P = X.p; let W = null, TR = null, MO = null, base = null, S = [], A = null, rivL = null, wKey = "";
  const TW = towns(K, 480), tint = tintCv(W2, H2), PAL6 = catPal(8), lbC = K.label("", [0, -9, 0], { cls: "hot" });
  function world(seed, land) {
    const g = dem(seed, land, land === "valley" ? 380 : 60), R = rx(hash(seed, "set", land === "valley" ? 1 : 0)), ph = R() * TAU, riv = [];
    for (let j = 0; j < GH; j++) { let bi = 0; if (land === "valley") { let bz = Infinity; for (let i = 8; i < GW - 8; i++) { const z = g.a[j * GW + i]; if (z < bz) { bz = z; bi = i; } } } else bi = 30 +
      9 * Math.sin(j * 0.09 + ph); riv.push([bi, j]); }
    const rs = riv.map(([, j], q) => { let s = 0, n = 0; for (let d = -4; d <= 4; d++) { const p = riv[q + d]; if (p) { s += p[0]; n++; } } return [s / n, j]; });
    const road = rs.map(([i, j]) => [clamp(i + 3.2, 0, GW - 1), j]), jc = Math.round(GH * (0.35 + 0.3 * R())), ph2 = R() * TAU, cross = [];
    for (let i = 0; i < GW; i++) cross.push([i, clamp(jc + 2.5 * Math.sin(i * 0.07 + ph2), 0, GH - 1)]);
    const rm = new Uint8Array(GW * GH), dm = new Uint8Array(GW * GH); rs.forEach(([i, j]) => (rm[j * GW + Math.round(i)] = 1)); road.concat(cross).forEach(([i, j]) => (dm[Math.round(j) * GW + Math.round(i)] = 1));
    const s = gstats(g); return { g, land, riv: rs, road, cross, jc, dR: edt(rm, GW, GH, KS * 1000), dD: edt(dm, GW, GH, KS * 1000), sl: slopeG(g), zmin: s.min, zsp: (s.max - s.min) || 1, c: [road[jc][0], jc] };
  }
  function suit() { const wW = +P.wW, wR = +P.wR, wD = +P.wD, sw = wW + wR + wD || 1, o = new Float32Array(GW * GH);
    for (let k = 0; k < o.length; k++) o[k] = (wW * Math.exp(-W.dR.a[k] / 6000) * (W.dR.a[k] > 500 ? 1 : 0.3) + wR * clamp(1 - W.sl.a[k] / 15, 0, 1) * (1 - 0.4 * (W.g.a[k] - W.zmin) / W.zsp) +
      wD * Math.exp(-W.dD.a[k] / 5000)) / sw; return o; }
  // Кристаллерын түвшин: тэнхлэгийн (q, r) координатад K-ийн дэд тор руу давтан шилжинэ
  function lev(q, r, K0, d = 0) {
    if (d >= 3) return 0;
    if (K0 === 4) return mod(q, 2) === 0 && mod(r, 2) === 0 ? 1 + lev(q / 2, r / 2, K0, d + 1) : 0;
    if (K0 === 3) { if (mod(q - r, 3) !== 0) return 0; const b = (q - r) / 3; return 1 + lev(r + b, b, K0, d + 1); }
    if (mod(r + 3 * q, 7) !== 0) return 0; return 1 + lev((r + 3 * q) / 7, (2 * r - q) / 7, K0, d + 1);
  }
  function gen() {
    const pat = P.pat, K0 = +P.K, R = rx(hash(st.seed, "pat", PK.indexOf(pat), K0)), SU = suit(), out = [], far = (i, j, md) => out.every((p) => Math.hypot(p.i - i, p.j - j) >= md);
    const sAt = (i, j) => SU[clamp(Math.round(j), 0, GH - 1) * GW + clamp(Math.round(i), 0, GW - 1)];
    if (pat === "christ") { const a = 8.5, [cx, cy] = W.c;
      for (let r = -12; r <= 12; r++) for (let q = -18; q <= 18; q++) { const x = cx + a * (q + r / 2), y = cy + a * r * Math.sqrt(3) / 2; if (x < 1.5 || y < 1.5 || x > GW - 2.5 || y > GH - 2.5) continue;
        out.push({ i: x, j: y, lv: lev(q, r, K0) }); }
      out.forEach((p) => (p.p = Math.round(600 * Math.pow(2.2 * K0, p.lv) * (1 + 0.1 * R.g()) * (p.i === cx && p.j === cy ? 1.35 : 1)))); }
    else {
      if (pat === "random") for (let t = 0; out.length < 45 && t < 3000; t++) { const i = 1.5 + R() * (GW - 4), j = 1.5 + R() * (GH - 4); if (far(i, j, 0.8)) out.push({ i, j }); }
      else if (pat === "cluster") { const cs = []; const idx = Array.from(SU.keys()).sort((a, b) => SU[b] - SU[a]);
        for (const k of idx) { const i = k % GW, j = Math.floor(k / GW); if (i > 4 && j > 4 && i < GW - 5 && j < GH - 5 && cs.every((c) => Math.hypot(c[0] - i, c[1] - j) > 15)) cs.push([i, j]);
          if (cs.length >= 5) break; }
        for (const c of cs) for (let t = 0, m = 0; m < 9 && t < 200; t++) { const i = clamp(c[0] + R.g() * 2.2, 1, GW - 2), j = clamp(c[1] + R.g() * 2.2, 1, GH - 2); if (far(i, j, 0.9)) { out.push({ i, j }); m++; } } }
      else if (pat === "linear") { const ln = W.road.concat(W.cross, W.riv); for (let t = 0; out.length < 45 && t < 4000; t++) { const p = ln[Math.floor(R() * ln.length)], i = clamp(p[0] + (R() - 0.5) * 1.6,
        1, GW - 2), j = clamp(p[1] + (R() - 0.5) * 1.6, 1, GH - 2);
        if (far(i, j, 1.8)) out.push({ i, j }); } }
      else { const sc = Array.from(SU, (v, k) => [v + 0.1 * R(), k]).sort((a, b) => b[0] - a[0]);
        for (const [, k] of sc) { const i = k % GW, j = Math.floor(k / GW); if (i < 1 || j < 1 || i > GW - 2 || j > GH - 2) continue; if (far(i, j, 3.5)) out.push({ i, j }); if (out.length >= 45) break; } }
      const q = +P.q; out.sort((a, b) => (pat === "random" ? 0 : sAt(b.i, b.j) - sAt(a.i, a.j))); out.forEach((p, k) => { p.p = Math.round(150000 / Math.pow(k + 1, q));
        p.lv = p.p >= 50000 ? 3 : p.p >= 10000 ? 2 : p.p >= 2500 ? 1 : 0; });
    }
    let top = 0; out.forEach((p, k) => { if (p.p > out[top].p) top = k; }); if (out.length) { out[top].p = Math.round(out[top].p * +P.prim); out[top].lv = 3; out[top].top = true; }
    out.forEach((p) => (p.s = sAt(p.i, p.j))); S = out;
  }
  function analyze() {
    const n = S.length; let s = 0; const nn = [];
    for (let a = 0; a < n; a++) { let bd = Infinity, bj = -1; for (let b = 0; b < n; b++) if (a !== b) { const d = Math.hypot(S[a].i - S[b].i, S[a].j - S[b].j) * KS; if (d < bd) { bd = d; bj = b;
      } } s += Number.isFinite(bd) ? bd : 0; nn.push(bj); }
    const ro = n ? s / n : NaN, re = 0.5 / Math.sqrt(Math.max(1, n) / AKM), Rv = ro / re, se = 0.26136 / Math.sqrt(Math.max(1, n * n) / AKM), z = (ro - re) / se;
    const pops = S.map((p) => p.p).sort((a, b) => b - a), rk = ols(pops.map((_, k) => Math.log10(k + 1)), pops.map((v) => Math.log10(Math.max(1, v)))), cnt = [0, 0, 0, 0]; S.forEach((p) => cnt[p.lv]++);
    const ord = +P.ord, cen = S.map((p, k) => [p, k]).filter(([p]) => p.lv >= ord), C2 = cen.length ? cen : S.map((p, k) => [p, k]).filter(([p]) => p.top), mk = new Int16Array(W2 * H2),
      ac = new Array(C2.length).fill(0), pc = new Array(C2.length).fill(0);
    for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) { const x = i / F2, y = j / F2; let b = 0, bd = Infinity; for (let q = 0; q < C2.length; q++) { const d = (C2[q][0].i - x) ** 2 +
      (C2[q][0].j - y) ** 2; if (d < bd) { bd = d; b = q; } }
      mk[j * W2 + i] = b; ac[b]++; }
    S.forEach((p) => { let b = 0, bd = Infinity; C2.forEach(([c], q) => { const d = (c.i - p.i) ** 2 + (c.j - p.j) ** 2; if (d < bd) { bd = d; b = q; } }); pc[b] += p.p; });
    const am = ac.map((v) => v * KS * KS / (F2 * F2)), amean = am.length ? am.reduce((a, b) => a + b, 0) / am.length : 0, thr = am.length ? am.reduce((t, a, q) => t + pc[q] + RHO * a, 0) / am.length : 0;
    A = { n, ro, re, R: Rv, z, cls: z < -1.96 ? "бөөгнөрсөн" : z > 1.96 ? "тархмал (жигд)" : "санамсаргүй", q: rk.ok ? -rk.b[1] : NaN, r2: rk.ok ? rk.r2 : NaN, prim: pops[1] ? pops[0] / pops[1] : NaN,
      cnt, nn, mk, nc: C2.length, range: Math.sqrt(2 * amean / (3 * Math.sqrt(3))), thr, pops, sth: P.pat === "christ" ? 8.5 * KS * Math.pow(Math.sqrt(+P.K), ord) : NaN };
  }
  function build() {
    const key = st.seed + "|" + P.land;
    if (key !== wKey) { wKey = key; W = world(st.seed, P.land);
      if (!TR) { TR = G.terrain(W.g, { size: 11, hx: 1, at: [0, 0, 0.35], lift: 0.22, tag: "Суурьшлын газар (зохиомол рельеф)" }); MO = mapOv(G, TR, W.g); rivL = TR.line(W.riv, "#1d4ed8", { max: GH + 2,
        r: 0.03, lift: 0.03 }); }
      else { TR.set(W.g, { rebase: true }); rivL.set(W.riv); }
      base = hypCv(W.g); }
    gen(); analyze(); draw();
  }
  function draw() {
    TW.clear(); S.forEach((p) => TW.add(TR, p.i, p.j, LB_N[p.lv], LB_H[p.lv] * (p.top ? 1.25 : 1), LVC[p.lv], 0.42));
    const t = S.find((p) => p.top); if (t) { const v = TR.c2w(t.i, t.j, 0.85); lbC.at([v.x, v.y, v.z]).set(`Төв хот · ${nfi(t.p)} хүн`).show(true); } else lbC.show(false);
    tint.fill((k) => { const c = GK.h2r(PAL6[A.mk[k] % PAL6.length]); return [c[0], c[1], c[2], 0.2]; });
    MO.draw(base, (c) => {
      const u = MO.s, fs = u * 1.5; MO.img(tint.cv); borders(c, MO, W2, H2, A.mk, F2, "rgba(15,23,42,.75)", Math.max(1.5, u * 0.22));
      MO.poly(W.riv, "rgba(29,78,216,.9)", Math.max(2, u * 0.4)); MO.poly(W.road, "rgba(68,64,60,.85)", Math.max(1.5, u * 0.25), [u * 0.8, u * 0.4]); MO.poly(W.cross, "rgba(68,64,60,.85)", Math.max(1.5,
        u * 0.25), [u * 0.8, u * 0.4]);
      c.strokeStyle = "rgba(124,58,237,.55)"; c.lineWidth = Math.max(1, u * 0.12); c.beginPath(); S.forEach((p, k) => { const q = S[A.nn[k]]; if (q) { c.moveTo(MO.X(p.i), MO.Y(p.j)); c.lineTo(MO.X(q.i),
        MO.Y(q.j)); } }); c.stroke();
      S.forEach((p) => MO.dot(p.i, p.j, u * (0.32 + 0.22 * p.lv), LVC[p.lv], "#1f2937", 1.2));
      const lx = u, ly = MO.ch - u * 5.4, bw = u * 24; MO.box(lx, ly, bw, u * 4.8);
      LVN.forEach((n, q) => { const x = lx + u * 0.7 + (q % 2) * bw / 2, y = ly + u * 1.2 + Math.floor(q / 2) * u * 1.9; MO.dot(x / u, y / u, u * (0.32 + 0.22 * q), LVC[q], "#1f2937", 1.2); tx(c, n, x +
        u * 1.3, y, { s: fs * 0.75, w: 700, max: bw / 2 - u * 2 }); });
      tx(c, `Зах зээлийн талбай: ${+P.ord}+ түвшний төв`, lx + u * 0.7, ly + u * 4.2, { s: fs * 0.72, w: 800, c: "#334155", max: bw - u * 1.4 });
    });
    const pops = A.pops; X.plotSet(0, pops.map((v, k) => [+Math.log10(k + 1).toFixed(4), +Math.log10(Math.max(1, v)).toFixed(4)]));
    X.plotSet(1, pops.map((_, k) => [+Math.log10(k + 1).toFixed(4), +Math.log10(Math.max(1, pops[0] / (k + 1))).toFixed(4)]));
  }
  function vis() { const c = P.pat === "christ"; X.paramVis("K", c); X.paramVis("q", !c); for (const k of ["wW", "wR", "wD"]) X.paramVis(k, P.pat === "site" || P.pat === "cluster"); }
  function score() {
    const L0 = st.log, pats = new Set(L0.map((l) => l[0])), c1 = pats.size >= 3 && L0.some((l) => l[2] < -1.96) && L0.some((l) => l[2] > 1.96);
    const ks = new Set(L0.filter((l) => l[0] === "christ").map((l) => l[1])), c2 = ks.size >= 2, c3 = L0.some((l) => l[0] === "christ") && L0.some((l) => l[0] !== "christ");
    const c4 = L0.some((l) => l[4] > 2) && L0.some((l) => l[4] < 2), ws = new Set(L0.filter((l) => l[0] === "site").map((l) => l.slice(5, 8).join("|"))), c5 = ws.size >= 2;
    const sc = (c1 ? 30 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0);
    const rs = PK.map((p) => { const l = L0.filter((x) => x[0] === p).pop(); return l ? `${PS[p]} R = ${nf(l[3], 2)}` : ""; }).filter(Boolean).join(", ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 3+ хэв маягт R хэмжиж, бөөгнөрсөн (z &lt; −1.96) ба тархмал (z &gt; 1.96) хоёуланг олсон (30)${rs ? ": " + rs : ""}` +
      `<br>${ok(c2)} Кристаллерын торыг 2+ K утгаар бүртгэсэн (20): ${[...ks].map((k) => "K = " + k).join(", ") || "—"}` +
      `<br>${ok(c3)} Эрэмбэ-хэмжээг шатлалт (Кристаллер) ба тасралтгүй (Зипф) системд харьцуулсан (15)<br>${ok(c4)} Тэргүүлэх хоттой (P₁/P₂ &gt; 2) ба түүнгүй системийг бүртгэсэн (15)` +
      `<br>${ok(c5)} Байршлын хүчин зүйлийн 2+ жингийн хослолыг туршсан (20)` +
      `<br>Одоо: R = ${nf(A.R, 2)} (${A.cls}), q̂ = ${nf(A.q, 2)}, P₁/P₂ = ${nf(A.prim, 2)}. Лавлах: R = 0 — бүрэн бөөгнөрсөн, 1 — санамсаргүй, 2.149 — зургаан өнцөгт тор; Зипфийн q ≈ 1.`);
    X.step(5);
  }
  return {
    title: "Суурьшлын систем: төв газрын онол, хэв маяг, эрэмбэ-хэмжээ",
    goal: "Зохиомол бүс нутагт суурингийн байршлыг <b>Кристаллерын төв газрын онол</b> (зургаан өнцөгт зах зээлийн талбай, K = 3/4/7, шатлал, босго ба хүрээ), санамсаргүй, бөөгнөрсөн, шугаман ба " +
      "<b>байршлын хүчин зүйл</b> (ус, рельеф, зам)-ээр үүсгэж, <b>ойрын хөршийн индекс R</b>-ээр хэв маягийг хэмжих; <b>эрэмбэ-хэмжээний дүрэм</b>, <b>тэргүүлэх хот</b>, суурьшлын шатлалыг шинжлэх.",
    kit: ["3D рельеф (тал эсвэл голын хөндий, 192 × 128 км)", "Гол, зам, суурин (4 түвшний барилга)", "Тиссен (зах зээлийн) талбайн зураглал", "Ойрын хөршийн холбоос", "Эрэмбэ-хэмжээний график (lg–lg)"],
    theory: "<b>Кристаллер (1933):</b> изотроп тал дээр төв газар бараа, үйлчилгээ нийлүүлнэ. <b>Босго</b> — үйлчилгээг тогтвортой байлгах хамгийн бага хүн ам; <b>хүрээ</b> — хэрэглэгч очих хамгийн их зай. " +
      "Талбайг хоосон зайгүй, давхцалгүй хуваах хамгийн оновчтой хэлбэр — зургаан өнцөгт. K = 3 — зах зээлийн (1, 2, 6, 18 … төв), K = 4 — тээврийн (1, 3, 12, 48), K = 7 — засаг захиргааны (1, 6, 42) зарчим; " +
      "дээд түвшний төвүүдийн зай s<sub>L</sub> = s<sub>0</sub>·√K<sup>L</sup>.<br>" +
      "<b>Кларк–Эванс:</b> R = r̄<sub>o</sub>/r̄<sub>e</sub>, r̄<sub>e</sub> = 0.5/√(n/A); z = (r̄<sub>o</sub> − r̄<sub>e</sub>)/SE, SE = 0.26136/√(n²/A) " +
      "(захын нөлөөг тооцоогүй).<br><b>Эрэмбэ-хэмжээ (Зипф):</b> P<sub>r</sub> = P<sub>1</sub>/r<sup>q</sup>, q ≈ 1; <b>тэргүүлэх хот (Жефферсон, 1939):</b> P<sub>1</sub> &gt; 2·P<sub>2</sub>.<br>" +
      "<b>Байршлын хүчин зүйл:</b> усны ойр, тэгш газар (налуу бага, нам), замын ойр. Хүн ам, жин — зохиомол, сургалтын утга.",
    safety: "Компьютерийн ажил. Хээрийн суурьшлын зураглалд: голын эрэг, үерийн татам, эгц налууд болгоомжтой; хувийн өмчийн газарт зөвшөөрөлгүй бүү ор.",
    steps: ["«Төв газар» хэв маягийг K = 3/4/7-оор сольж зургаан өнцөгт талбай ба шатлалыг харна, «Бүртгэх».", "Санамсаргүй, бөөгнөрсөн, шугаман хэв маягт R ба z-г хэмжиж бүртгэнэ.",
      "Эрэмбэ-хэмжээний графикт шатлалт (Кристаллер) ба тасралтгүй (Зипф q) системийг харьцуулна.", "Тэргүүлэх хотын коэффициентийг өөрчилж P₁/P₂ &gt; 2 ба &lt; 2 тохиолдлыг бүртгэнэ.",
      "«Байршлын хүчин зүйлээр» хэв маягт ус, рельеф, замын жинг өөрчилж суурин хаана төвлөрөхийг харна.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "pat", n: "Хэв маяг", opts: PATS, v: "christ" },
      { k: "K", n: "Кристаллерын зарчим", opts: [[3, KN[3]], [4, KN[4]], [7, KN[7]]], v: 3 },
      { k: "ord", n: "Зах зээлийн талбайн түвшин", opts: [[1, "1 — сум, суурин"], [2, "2 — бүсийн хот"], [3, "3 — төв хот"]], v: 1 },
      { k: "q", n: "Эрэмбэ-хэмжээний илтгэгч q", min: 0.6, max: 1.6, step: 0.05, v: 1 },
      { k: "prim", n: "Тэргүүлэх хотын коэффициент", u: "×", min: 1, max: 4, step: 0.25, v: 1 },
      { k: "wW", n: "Жин: ус", min: 0, max: 1, step: 0.1, v: 0.6 },
      { k: "wR", n: "Жин: рельеф (тэгш)", min: 0, max: 1, step: 0.1, v: 0.3 },
      { k: "wD", n: "Жин: зам", min: 0, max: 1, step: 0.1, v: 0.4 },
      { k: "land", n: "Газар", opts: [["plain", "Изотроп тал"], ["valley", "Голын хөндий"]], v: "plain" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "lg(эрэмбэ)", y: "lg(хүн ам)", type: "scatter", fit: true, series: [{ n: "Суурин", c: "#0f172a" }, { n: "Зипф (q = 1)", c: "#f97316" }] },
    cols: ["Хэв маяг", "K", "n", "r̄ₒ, км", "R", "z", "Ангилал", "q̂", "P₁/P₂", "Шатлал (4·3·2·1)"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); vis(); build(); },
    onParam(k) {
      if (!W) return; if (k === "pat") vis(); build();
      if (k === "K") X.step(0); if (k === "pat" && P.pat !== "christ") X.step(1); if (k === "q") X.step(2); if (k === "prim") X.step(3); if (k === "wW" || k === "wR" || k === "wD") X.step(4);
    },
    onAction(k) {
      if (k === "rec") { const c = P.pat === "christ";
        X.row([PS[P.pat], c ? +P.K : "—", A.n, +A.ro.toFixed(2), +A.R.toFixed(3), +A.z.toFixed(2), A.cls, +A.q.toFixed(3), +A.prim.toFixed(2), `${A.cnt[3]}·${A.cnt[2]}·${A.cnt[1]}·${A.cnt[0]}`]);
        st.log.push([P.pat, c ? +P.K : 0, +A.z.toFixed(3), +A.R.toFixed(3), +A.prim.toFixed(3), +P.wW, +P.wR, +P.wD]); if (st.log.length > 60) st.log.shift();
          X.note(`Бүртгэв: ${PS[P.pat]}, R = ${nf(A.R, 2)} (${A.cls})`);
        if (c && new Set(st.log.filter((l) => l[0] === "christ").map((l) => l[1])).size >= 2) X.step(0); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => { if (!A) return []; return [["Суурингийн тоо", String(A.n)], ["Ойрын хөршийн дундаж зай r̄ₒ", nf(A.ro, 2), "км"], ["Санамсаргүйд хүлээгдэх r̄ₑ", nf(A.re, 2), "км"],
      ["R (Кларк–Эванс)", nf(A.R, 3)], ["z", sgn(A.z, 2)], ["Хэв маяг", A.cls], ["Эрэмбэ-хэмжээ q̂", nf(A.q, 2)], ["Тэргүүлэх индекс P₁/P₂", nf(A.prim, 2)],
      ["Шатлал (4·3·2·1-р түвшин)", `${A.cnt[3]} · ${A.cnt[2]} · ${A.cnt[1]} · ${A.cnt[0]}`], ["Зах зээлийн хүрээ (дундаж)", nf(A.range, 1), "км"], ["Босго (талбайн дундаж хүн ам)", nfi(A.thr), "хүн"],
      ["Онолын төвийн зай s", Number.isFinite(A.sth) ? nf(A.sth, 1) : "—", "км"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd0 = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 60).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [oneOf(r[0], PK, "random"), oneOf(r[1], [0, 3, 4, 7], 0), num(r[2], -100, 100, 0), num(r[3], 0, 3, 1), num(r[4], 0, 1e3, 1),
        num(r[5], 0, 1, 0), num(r[6], 0, 1, 0), num(r[7], 0, 1, 0)]);
      st.seed = sd0; build();
    },
    dispose() {},
  };
};

/* ======================= center — хүн амын төвлөрөл: дундаж төв, стандарт зай, Лоренц, Жини ======================= */
M.center = (X, K, B, G) => {
  const KM = 5, ND = 18, NB = 6, YRS = [1960, 1970, 1980, 1990, 2000, 2010, 2020, 2030, 2040], DCL = [2, 5, 15, 50], DCC = ["#fef9c3", "#fde68a", "#fbbf24", "#f97316", "#b91c1c"];
  const DRGB = DCC.map((h) => GK.h2r(h)), dcl = (d) => { let q = 0; while (q < DCL.length && d >= DCL[q]) q++; return q; };
  const st = { seed: seed0(), log: [], pick: -1 };
  const P = X.p; let W = null, TR = null, MO = null, base = null, CR = null, SDL = null, TJL = null;
  const tint = tintCv(GW, GH), COL = K.inst(K.rodGeo(), ND, { r: 0.5 });
  const flag = (c, k) => K.sculpt("gppb-flag-" + k, (s) => s.cyl(0.018, 0.018, 0.95, 0, 0, 0, "#334155").box(0.36, 0.22, 0.012, 0.18, 0.72, 0, c).sph(0.04, 0, 0.97, 0, "#e5e7eb"));
  const FW = flag("#dc2626", "w"), FU = flag("#64748b", "u"); K.root.add(FW, FU); FU.scale.setScalar(0.75);
  const lbC = K.label("", [0, -9, 0], { cls: "hot" }), lbP = K.label("", [0, -9, 0], { wide: true });
  function world(seed) {
    const R = rx(hash(seed, "cen")), g = dem(seed, "hill", 260), V = voronoi(seed, g, ND, 11, [40 + R() * 16, 22 + R() * 14]), n = V.P.length, names = R.shuffle(NMS.slice()).slice(0, n);
    const cnt = new Array(n).fill(0), si = new Array(n).fill(0), sj = new Array(n).fill(0);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const r = V.lab[j * GW + i]; cnt[r]++; si[r] += i; sj[r] += j; }
    const mine = 1 + Math.floor(R() * (n - 1));
    const D = V.P.map((p, r) => ({ name: names[r], ci: si[r] / Math.max(1, cnt[r]), cj: sj[r] / Math.max(1, cnt[r]), cells: cnt[r], area: cnt[r] * KM * KM,
      p0: r ? clamp(R.logn(55, 0.5), 15, 140) : R.int(110, 160), gr: r === 0 ? R.tri(0.03, 0.036, 0.042) : r === mine ? 0.028 : R.tri(-0.012, 0.006, 0.02) }));
    const km = BIZ.kmeans(D.map((d) => [d.ci, d.cj]), NB, rx(hash(seed, "km")), { iter: 60 }), bus = km.a.slice();
    const used = [...new Set(bus)].sort((a, b) => a - b), remap = new Map(used.map((v, q) => [v, q]));
    return { g, lab: V.lab, D, n, mine, bus: bus.map((v) => remap.get(v)), nb: used.length };
  }
  const popAt = (d, y) => d.p0 * Math.exp(d.gr * (y - 1960));
  function units(uk, y) {
    if (uk === "aim") return W.D.map((d) => ({ name: d.name, ci: d.ci, cj: d.cj, area: d.area, pop: popAt(d, y) }));
    const o = Array.from({ length: W.nb }, (_, q) => ({ name: `${LET[q]} бүс`, ci: 0, cj: 0, area: 0, pop: 0 }));
    W.D.forEach((d, r) => { const u = o[W.bus[r]]; u.ci += d.ci * d.cells; u.cj += d.cj * d.cells; u.area += d.area; u.pop += popAt(d, y); });
    o.forEach((u) => { const c = u.area / (KM * KM); u.ci /= Math.max(1, c); u.cj /= Math.max(1, c); }); return o;
  }
  function calc(y, uk, wt) {
    const U = units(uk, y), w = U.map((u) => (wt === "pop" ? u.pop : 1)), sw = w.reduce((a, b) => a + b, 0) || 1, tp = U.reduce((a, u) => a + u.pop, 0), ta = U.reduce((a, u) => a + u.area, 0);
    const mi = U.reduce((a, u, q) => a + w[q] * u.ci, 0) / sw, mj = U.reduce((a, u, q) => a + w[q] * u.cj, 0) / sw, sdv = Math.sqrt(U.reduce((a, u, q) => a + w[q] * ((u.ci - mi) ** 2 + (u.cj - mj) ** 2), 0) / sw) * KM;
    const ord = U.map((u, q) => q).sort((a, b) => U[a].pop / U[a].area - U[b].pop / U[b].area), lor = [[0, 0]]; let cx = 0, cy = 0, gi = 1;
    for (const q of ord) { const nx = cx + U[q].area / ta, ny = cy + U[q].pop / tp; gi -= (nx - cx) * (ny + cy); cx = nx; cy = ny; lor.push([+(cx * 100).toFixed(2), +(cy * 100).toFixed(2)]); }
    const hoover = 50 * U.reduce((a, u) => a + Math.abs(u.pop / tp - u.area / ta), 0);
    return { U, mi, mj, sd: sdv, lor, gini: gi, hoover, tp, ta };
  }
  function build() {
    W = world(st.seed);
    if (!TR) { TR = G.terrain(W.g, { size: 11, hx: 0.9, at: [0, 0, 0.35], lift: 0.25, pick: (i, j) => { st.pick = W.lab[j * GW + i]; update(); X.step(4); },
      tag: "Зохиомол улсын газрын зураг — аймаг дээр дарж мэдээлэл уншина" });
      MO = mapOv(G, TR, W.g); SDL = TR.line(ringPts(48, 32, 5), "#dc2626", { max: 64, r: 0.028, lift: 0.07, glow: true }); TJL = TR.line([[48, 32], [48, 32]], "#7c3aed", { max: 8, r: 0.035, lift: 0.1, glow: true }); }
    else TR.set(W.g, { rebase: true });
    base = hypCv(W.g); st.pick = clamp(st.pick, -1, W.n - 1); update();
  }
  function update() {
    const y = +P.year, uk = P.units, wt = P.wt; CR = calc(y, uk, wt); CR.uw = wt === "pop" ? calc(y, uk, "none") : CR; CR.w = wt === "pop" ? CR : calc(y, uk, "pop");
    const lab = uk === "aim" ? W.lab : Uint8Array.from(W.lab, (r) => W.bus[r]), U = CR.U, pmax = Math.max(...YRS.map((yy) => popAt(W.D[0], yy)), 1) * (uk === "aim" ? 1 : 1.3);
    tint.fill((k) => { const u = U[lab[k]], c = DRGB[dcl(u.pop * 1000 / u.area)]; return [c[0], c[1], c[2], 0.55]; });
    const cs = TR.W / (GW - 1);
    for (let q = 0; q < ND; q++) { const u = U[q]; if (!u) { COL.hide(q); continue; } const p = TR.c2w(u.ci, u.cj, 0), h = 0.1 + 2.2 * Math.sqrt(u.pop / pmax), r = cs * (uk === "aim" ? 1.05 : 1.6);
      COL.set(q, p.x, p.y, p.z, r, h, r); COL.color(q, DCC[dcl(u.pop * 1000 / u.area)]); }
    const pw = TR.c2w(CR.w.mi, CR.w.mj, -0.01), pu = TR.c2w(CR.uw.mi, CR.uw.mj, -0.01); FW.position.copy(pw); FU.position.copy(pu);
    lbC.at([pw.x, pw.y + 1.15, pw.z]).set(`Жинлэсэн төв · ${y} · SD ${nf(CR.w.sd, 0)} км`);
    const sel = wt === "pop" ? CR.w : CR.uw; SDL.set(ringPts(sel.mi, sel.mj, sel.sd / KM));
    const traj = YRS.filter((yy) => yy <= y).map((yy) => { const c = calc(yy, uk, "pop"); return [c.mi, c.mj]; }); TJL.set(traj.length > 1 ? traj : [traj[0], traj[0]]);
    if (st.pick >= 0) { const u = units("aim", y)[st.pick], v = TR.c2w(u.ci, u.cj, 0.4); lbP.at([v.x, v.y, v.z]).set(`${u.name}: ${nf(u.pop / CR.tp * 100, 1)} % хүн ам`).show(true); }
    else lbP.show(false);
    MO.draw(base, (c) => {
      MO.img(tint.cv); const u = MO.s, fs = u * 1.45; borders(c, MO, GW, GH, lab, 1, "rgba(30,41,59,.8)", Math.max(1.5, u * (uk === "aim" ? 0.18 : 0.32)));
      if (uk === "bus") borders(c, MO, GW, GH, W.lab, 1, "rgba(30,41,59,.25)", Math.max(1, u * 0.1));
      MO.poly(traj, "rgba(124,58,237,.9)", Math.max(2, u * 0.3)); traj.forEach(([i, j], q) => MO.dot(i, j, u * 0.35, "#7c3aed", "#ffffff", 1.2));
      U.forEach((un) => tx(c, `${nf(un.pop * 1000 / un.area, 1)}`, MO.X(un.ci), MO.Y(un.cj) + fs * 1.3, { s: fs * 0.8, w: 800, a: "center", halo: HALO, c: "#0f172a" }));
      const lx = u, ly = MO.ch - u * 4.6, bw = u * 30; MO.box(lx, ly, bw, u * 4);
      tx(c, "Хүн амын нягт, хүн/км²", lx + u * 0.6, ly + u * 0.95, { s: fs * 0.8, w: 800 });
      DCC.forEach((h, q) => { const x = lx + u * 0.6 + q * (bw - u) / 5; c.fillStyle = h; c.fillRect(x, ly + u * 2, u * 1.4, u); tx(c,
        q === 0 ? `< ${DCL[0]}` : q === 4 ? `≥ ${DCL[3]}` : `${DCL[q - 1]}–${DCL[q]}`, x + u * 1.7, ly + u * 2.5, { s: fs * 0.7, w: 700 }); });
    });
    X.plotSet(0, CR.lor); X.plotSet(1, [[0, 0], [100, 100]]);
  }
  function score() {
    const L0 = st.log, ys = new Set(L0.map((l) => l[0])), c1 = ys.size >= 4, ymin = Math.min(...ys), ymax = Math.max(...ys), c2 = ys.size >= 2 && ymax - ymin >= 40;
    const c3 = L0.some((l) => l[2] === "pop") && L0.some((l) => l[2] === "none"), c4 = [...ys].some((y) => L0.some((l) => l[0] === y && l[1] === "aim") && L0.some((l) => l[0] === y && l[1] === "bus"));
    const c5 = L0.some((l) => l[0] <= 1980) && L0.some((l) => l[0] >= 2010), sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 25 : 0);
    let sh = ""; if (c2) { const a = calc(ymin, "aim", "pop"), b = calc(ymax, "aim", "pop"), d = Math.hypot(b.mi - a.mi, b.mj - a.mj) * KM;
      sh = `: ${ymin}→${ymax} онд жинлэсэн төв ${nf(d, 0)} км ${dirOf(b.mi - a.mi, b.mj - a.mj)} тийш, стандарт зай ${nf(a.sd, 0)} → ${nf(b.sd, 0)} км, Жини ${nf(a.gini, 3)} → ${nf(b.gini, 3)}`; }
    const ga = calc(+P.year, "aim", "pop").gini, gb = calc(+P.year, "bus", "pop").gini;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${ys.size} оны хэмжилт бүртгэсэн (≥ 4, 25)<br>${ok(c2)} 40+ жилийн төвийн шилжилтийг хэмжсэн (15)${sh}` +
      `<br>${ok(c3)} Жинлэсэн ба жингүй дундаж төвийг харьцуулсан (15)<br>${ok(c4)} Нэг онд 18 аймаг ба 6 бүсээр (MAUP) Жиниг харьцуулсан (20): ${P.year} онд ${nf(ga, 3)} ↔ ${nf(gb, 3)}` +
      `<br>${ok(c5)} Эрт (≤ 1980) ба сүүлийн (≥ 2010) үеийг харьцуулж төвлөрлийн чиг хандлагыг тогтоосон (25)` +
      `<br>Тайлбар: нэгж томрох тусам доторх ялгаа далдлагдаж Жини буурдаг (MAUP); нийслэлийн хурдан өсөлт төвийг түүн рүү татаж, стандарт зайг багасгана. Жини: 0 — жигд, 1 — нэг нэгжид бүгд.`);
    X.step(5);
  }
  return {
    title: "Хүн амын төвлөрөл: дундаж төв, стандарт зай, Лоренц ба Жини",
    goal: "Зохиомол улсын 18 аймгийн хүн амаар <b>дундаж ба жинлэсэн дундаж төв</b>, <b>стандарт зай</b>-г тооцож 1960–2040 онд төвийн шилжилтийг 3D газрын зураг дээр хянах; " +
      "<b>Лоренцын муруй</b>, <b>Жинигийн коэффициент</b>, Хуверын индексээр төвлөрлийг хэмжиж, нэгжийн түвшин (18 аймаг ↔ 6 бүс)-ий нөлөөг харьцуулах.",
    kit: ["Зохиомол улсын 3D газрын зураг (480 × 320 км, 18 аймаг)", "Хүн амын багана (аймаг бүр)", "Жинлэсэн (улаан) ба жингүй (саарал) дундаж төвийн туг", "Стандарт зайн цагираг, төвийн шилжилтийн зам",
      "Лоренцын муруй"],
    theory: "<b>Дундаж төв:</b> X̄ = Σw<sub>i</sub>x<sub>i</sub>/Σw<sub>i</sub>, Ȳ = Σw<sub>i</sub>y<sub>i</sub>/Σw<sub>i</sub> (w = хүн ам — жинлэсэн; w = 1 — жингүй, нэгжийн төвүүд).<br>" +
      "<b>Стандарт зай:</b> SD = √[Σw<sub>i</sub>((x<sub>i</sub> − X̄)² + (y<sub>i</sub> − Ȳ)²)/Σw<sub>i</sub>] — хүн ам төвөөс хэр тархсаныг харуулна (бага = төвлөрсөн).<br>" +
      "<b>Лоренцын муруй:</b> нэгжийг нягтаар өсөхөөр эрэмбэлж, талбайн хуримтлагдсан хувь (x)-д хүн амын хуримтлагдсан хувь (y)-ийг зурна. " +
      "<b>Жини</b> G = 1 − Σ(X<sub>k</sub> − X<sub>k−1</sub>)(Y<sub>k</sub> + Y<sub>k−1</sub>) " +
      "(0 — жигд, 1 — бүрэн төвлөрсөн). <b>Хувер:</b> H = ½Σ|p<sub>i</sub> − a<sub>i</sub>| × 100 % — жигд тархахын тулд нүүх ёстой хүн амын хувь.<br>" +
      "<b>MAUP (өөрчлөгдөх талбайн нэгжийн асуудал):</b> үр дүн нэгжийн хэмжээ, хилээс хамаарна. Хүн ам, өсөлт — зохиомол, сургалтын утга; 2030, 2040 — таамаг.",
    safety: "Компьютерийн ажил. Хүн амын өгөгдлийг нэгтгэсэн түвшинд ашиглана; жижиг нэгжид хүн цөөн бол хувь хүнийг таних эрсдэлтэй. Газрын зургийн проекцыг зай тооцохдоо харгалзана.",
    steps: ["Оныг 1960 → 2040 болгож багана, жинлэсэн төв (улаан туг), стандарт зайн цагиргийг ажиглана.", "Он бүрд «Хэмжилт бүртгэх» — төвийн солбицол, шилжилт, SD, Жини, Хувер.",
      "Жинг «Хүн амаар» ↔ «Жингүй» сольж дундаж төвүүдийг харьцуулна.", "Нэгжийг 18 аймаг ↔ 6 бүс болгож Лоренцын муруй, Жини хэрхэн өөрчлөгдөхийг (MAUP) бүртгэнэ.",
      "Аймаг дээр дарж хүн ам, талбайн хувийг уншина.", "«Дүгнэлт» — оноо, төвлөрлийн чиг хандлага."],
    params: [
      { k: "year", n: "Он", opts: YRS.map((y) => [y, y > 2020 ? `${y} (таамаг)` : String(y)]), v: 1960 },
      { k: "wt", n: "Дундаж төвийн жин", opts: [["pop", "Хүн амаар"], ["none", "Жингүй (нэгжийн төв)"]], v: "pop" },
      { k: "units", n: "Нэгжийн түвшин", opts: [["aim", "18 аймаг"], ["bus", "6 бүс (нэгтгэсэн)"]], v: "aim" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ улс", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Талбайн хуримтлагдсан хувь, %", y: "Хүн амын хуримтлагдсан хувь, %", type: "line", xr: [0, 100], yr: [0, 100], series: [{ n: "Лоренцын муруй", c: "#dc2626" }, { n: "Тэгш хуваарилалт", c: "#94a3b8" }] },
    cols: ["Он", "Нэгж", "Жин", "X̄, км", "Ȳ, км", "Шилжилт, км", "SD, км", "Жини", "Хувер, %"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; st.pick = -1; X.clearRows(); X.result(null); build(); },
    onParam(k) { if (!W) return; update(); if (k === "year") X.step(0); if (k === "wt") X.step(2); if (k === "units") X.step(3); },
    onAction(k) {
      if (k === "rec") { const y = +P.year, sel = P.wt === "pop" ? CR.w : CR.uw, prev = st.log.filter((l) => l[1] === P.units && l[2] === P.wt && l[0] < y).sort((a, b) => b[0] - a[0])[0];
        const shift = prev ? Math.hypot(sel.mi * KM - prev[3], sel.mj * KM - prev[4]) : NaN;
        X.row([y, P.units === "aim" ? "18 аймаг" : "6 бүс", P.wt === "pop" ? "хүн ам" : "жингүй", Math.round(sel.mi * KM), Math.round(sel.mj * KM), Number.isFinite(shift) ? +shift.toFixed(1) : "—", +sel.sd.toFixed(1),
          +CR.gini.toFixed(3), +CR.hoover.toFixed(1)]);
        st.log.push([y, P.units, P.wt, +(sel.mi * KM).toFixed(2), +(sel.mj * KM).toFixed(2), +CR.gini.toFixed(4)]); if (st.log.length > 60) st.log.shift();
        X.note(`${y}: Жини ${nf(CR.gini, 3)}, SD ${nf(sel.sd, 0)} км`); if (new Set(st.log.map((l) => l[0])).size >= 2) X.step(1); }
      else if (k === "new") { st.seed = seed0(); st.pick = -1; build(); X.note("Шинэ зохиомол улс үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => { if (!CR) return []; const sel = P.wt === "pop" ? CR.w : CR.uw, pk = st.pick >= 0 && W ? units("aim", +P.year)[st.pick] : null, tpA = W ? calc(+P.year, "aim", "pop").tp : 1;
      return [["Нийт хүн ам", nfi(CR.tp * 1000), "хүн"], ["Дундаж төв (X̄, Ȳ)", `${nf(sel.mi * KM, 0)}, ${nf(sel.mj * KM, 0)}`, "км"], ["Жинлэсэн ↔ жингүй төвийн зай", nf(Math.hypot(CR.w.mi - CR.uw.mi,
        CR.w.mj - CR.uw.mj) * KM, 1), "км"],
        ["Стандарт зай", nf(sel.sd, 1), "км"], ["Жинигийн коэффициент", nf(CR.gini, 3)], ["Хуверын индекс", nf(CR.hoover, 1), "%"], ["Дундаж нягт", nf(CR.tp * 1000 / CR.ta, 1), "хүн/км²"],
        ["Сонгосон аймаг", pk ? pk.name : "—"], ["Аймгийн хүн ам / талбай", pk ? `${nf(pk.pop / tpA * 100, 1)} % / ${nf(pk.area / CR.ta * 100, 1)} %` : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, pick: st.pick }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd0 = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 60).filter((r) => Array.isArray(r) && r.length >= 6 && YRS.includes(r[0])).map((r) => [r[0], oneOf(r[1], ["aim", "bus"], "aim"), oneOf(r[2], ["pop", "none"], "pop"),
        num(r[3], -1e4, 1e4, 0), num(r[4], -1e4, 1e4, 0), num(r[5], 0, 1, 0)]);
      st.pick = Number.isInteger(s.pick) ? clamp(s.pick, -1, ND - 1) : -1;
      if (sd0 !== st.seed || !W) { st.seed = sd0; build(); } else { st.pick = clamp(st.pick, -1, W.n - 1); update(); }
    },
    dispose() {},
  };
};

GK.engine("gppb", M);
})();
