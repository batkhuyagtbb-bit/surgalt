/* surgalt.mn — лабораторийн хөдөлгүүр «gsea»: усан мандал — мөсөн гол, далай (SGGeoKit + SGGeoData).
   glacier — хөндийн мөсөн голын 3D загвар (U хөндий, морен): өндрийн шугаман массын баланс b(z), шонгоор хэмжиж регрессээр ELA ба градиентыг олох,
             AAR, Глений хуулиар урсах хурд (хөндлөн профиль), дулаарал/хур тунадасны өөрчлөлтөөр мөсөн голын урт өөрчлөгдөх (эзэлхүүн-уртын хариу).
   melt    — градус-хоногийн загвар: хайлалтын улирлын өдрийн температур, эерэг градус-хоног (PDD), цас/мөсний DDF-ийг шонгоор тодорхойлох, урсац,
             дулаарлаар хайлалт ба мөсөн голын ухралт; хуурай газрын ба хөвөгч мөсний аяганы туршилт, дулааны тэлэлт, далайн түвшин ба эргийн үерийн талбай.
   sst     — далайн гадаргын температурын зураг (D.climRaster-аас загварчилсан) бөмбөрцөг дээр, сараар; CTD зондоор гүний профиль (холимог давхарга,
             термоклин), давсжилт ба нягт (шугаман төлөвийн тэгшитгэл), өргөрөг ба улирлын ялгааг хэмжих.
   current — D.W.currents (дулаан/хүйтэн) бөмбөрцөг дээр урсах бөөмсөөр; хөвүүр хаяж замыг мөрдөх (эргүүлгийн чиглэл), Экманы спираль ба шилжилт,
             термохалины эргэлт («дэлхийн дамжуулагч тууз») ба Стоммелийн хоёр хайрцгийн загвар (цэнгэг усны нөлөө).
   tide    — Дэлхий–Сар–Нарны загвар, түрлэгийн товгор: M2, S2, K1, O1 бүрэлдэхүүнээр эргийн түвшний цуваа, их ба бага түрлэг, хоёр түрлэгийн үе,
             өдрийн тэгш бус байдал (Сарны хазайлт), перигей/апогей; түрлэг хэмжигч шон дээр хэмжих.
   wave    — салхины хурд, үргэлжлэх хугацаа, fetch-ээс долгионы өндөр, үе (SPM-1984), дисперсийн тэгшитгэлээр урт, эрэгт ойртоход өндөр өсөх (shoaling)
             ба H/d = 0.78-д хагарах; усны бөөмийн тойрог/эллипс зам, долгионы 3D гадарга.
   Тоон загварын коэффициентуудыг «сургалтын утга» гэж тэмдэглэв; газарзүйн өгөгдөл ойролцоо (D.NOTE). */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE;
const { clamp, lerp, nf, nfi, pack, seed0 } = KIT, { rx, hash } = BIZ;
const { grid, noise, cmap, textFit, terrain, gstats, hav } = GK;
const D2R = Math.PI / 180, R2D = 180 / Math.PI, TAU = Math.PI * 2, G0 = 9.81;

/* ======================= нийтлэг ======================= */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const arrIn = (a, n) => (Array.isArray(a) ? a.slice(-n).filter(Array.isArray) : []);
const sg = (v, d = 1) => (Number.isFinite(v) ? (v > 0.5 * 10 ** -d ? "+" : v < -0.5 * 10 ** -d ? "−" : "") + nf(Math.abs(v), d) : "—");
const mixA = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const latS = (v, d = 0) => (Number.isFinite(v) ? `${nf(Math.abs(v), d)}° ${v >= 0 ? "х.ө." : "ө.ө."}` : "—");
const lonS = (v, d = 0) => (Number.isFinite(v) ? `${nf(Math.abs(v), d)}° ${v >= 0 ? "з.у." : "б.у."}` : "—");
const nice = (v) => { const m = 10 ** Math.floor(Math.log10(Math.max(Math.abs(v), 1e-9))), r = v / m; return (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * m; };
// самбарын график: хүрээ, тор, тэнхлэгийн тэмдэглэгээ → {X(v), Y(v)}
function axes(c, x, y, w, h, xr, yr, o = {}) {
  const X = (v) => x + (v - xr[0]) / ((xr[1] - xr[0]) || 1) * w, Y = (v) => y + h - (v - yr[0]) / ((yr[1] - yr[0]) || 1) * h;
  c.fillStyle = o.bg || "#111a2e"; c.fillRect(x, y, w, h); c.strokeStyle = "rgba(148,163,184,.22)"; c.lineWidth = 1; c.font = FNT(o.fs || 16, 600); c.fillStyle = "#94a3b8";
  const sx = nice((xr[1] - xr[0]) / (o.nx || 5)), sy = nice((yr[1] - yr[0]) / (o.ny || 4)); c.textAlign = "center"; c.textBaseline = "top";
  for (let v = Math.ceil(xr[0] / sx - 1e-9) * sx; v <= xr[1] + sx * 1e-6; v += sx) { const p = X(v); c.beginPath(); c.moveTo(p, y); c.lineTo(p, y + h); c.stroke(); c.fillText(nf(v, o.dx), p, y + h + 5); }
  c.textAlign = "right"; c.textBaseline = "middle";
  for (let v = Math.ceil(yr[0] / sy - 1e-9) * sy; v <= yr[1] + sy * 1e-6; v += sy) { const p = Y(v); c.beginPath(); c.moveTo(x, p); c.lineTo(x + w, p); c.stroke(); c.fillText(nf(v, o.dy), x - 6, p); }
  c.strokeStyle = "#64748b"; c.strokeRect(x + 0.5, y + 0.5, w, h); c.fillStyle = "#cbd5e1"; c.font = FNT(o.fs || 16, 700);
  if (o.xl) { c.textAlign = "center"; c.textBaseline = "top"; c.fillText(textFit(c, o.xl, w), x + w / 2, y + h + 28); }
  if (o.yl) { c.save(); c.translate(x - (o.ylx || 56), y + h / 2); c.rotate(-Math.PI / 2); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(textFit(c, o.yl, h), 0, 0); c.restore(); }
  return { X, Y };
}
function poly(c, pts, A, col, lw = 3, dash) { c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []); c.beginPath(); pts.forEach(([u, v], i) => (i ? c.lineTo(A.X(u), A.Y(v)) : c.moveTo(A.X(u), A.Y(v))));
  c.stroke(); c.setLineDash([]); }
function head(c, W, t, col = "#e2e8f0") { c.fillStyle = col; c.font = FNT(24, 800); c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(textFit(c, t, W - 32), 16, 26); }
// дэлхийн суурь зураг (тэгш өнцөгт тор): далай, эх газар, арал — бөмбөрцгийн текстурт
function ring(c, p, W, H) { p.forEach(([lo, la], i) => { const x = (lo + 180) / 360 * W, y = (90 - la) / 180 * H; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); }
function lineLL(c, pts, W, H) { let px = null; for (const [lo, la] of pts) { const x = (lo + 180) / 360 * W, y = (90 - la) / 180 * H; if (px !== null && Math.abs(x - px) < W / 2) c.lineTo(x, y);
  else c.moveTo(x, y); px = x; } }
const landPolys = (D) => D.W.cont.flatMap((c) => c.polys || [c.poly]).concat(D.W.isl.map((i) => i.poly));
function paintLand(c, D, W, H, fill = "#8a9a6b", stroke = "rgba(20,40,30,.6)") {
  c.fillStyle = fill; c.beginPath(); for (const p of landPolys(D)) ring(c, p, W, H); c.fill("evenodd");
  c.fillStyle = "rgba(240,244,248,.92)"; for (const k of ["ant"]) { const q = D.W.cont.find((x) => x.k === k); if (q) { c.beginPath(); for (const p of q.polys || [q.poly]) ring(c, p, W, H); c.fill(); } }
  const gr = D.W.isl.find((q) => /Гренланд/.test(q.name)); if (gr) { c.beginPath(); ring(c, gr.poly, W, H); c.fill(); }
  c.strokeStyle = stroke; c.lineWidth = Math.max(1, W / 1400); c.beginPath(); for (const p of landPolys(D)) ring(c, p, W, H); c.stroke();
}
// бөмбөрцгийн тавиур ба дарсан цэгийн [lon, lat]
function stand(K, r, at) {
  const h = at[1], R = r * 1.1, m = K.sculpt(`gs-std|${r}|${h}`, (s) => s.cyl(r * 0.45, r * 0.52, 0.12, 0, 0, 0, "#33302c").cyl(r * 0.045, r * 0.06, Math.max(0.1, h - R - 0.12), 0, 0.12, 0, "#a8844f", { m: 1 })
    .tor(R, r * 0.02, 0, h, 0, "#a8844f", { arc: Math.PI, rz: Math.PI, m: 1, seg: 40 }));
  m.position.set(at[0], 0, at[2]); K.root.add(m); return m;
}
const _c = new T.Vector3(), _w = new T.Vector3(), _s = new T.Sphere();
function pickLL(G, gb) {
  const ray = G.ray(); if (!ray) return null; gb.g.updateWorldMatrix(true, true); gb.g.getWorldPosition(_c); _s.set(_c, gb.r);
  const p = ray.intersectSphere(_s, _w); if (!p) return null; const q = gb.spin.worldToLocal(p.clone()).normalize();
  return [Math.atan2(-q.z, q.x) * R2D, Math.asin(clamp(q.y, -1, 1)) * R2D];
}
const wrapPi = (v) => v - TAU * Math.floor((v + Math.PI) / TAU);

const M = {};

/* ======================= glacier — мөсөн голын массын баланс ======================= */
M.glacier = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, NW = 121, NH = 61, CELL = 70, LX = (NW - 1) * CELL, JC = (NH - 1) / 2, Z0 = 4350, SL = 0.165, HC = 110, HW = 460, BMAX = 2.2, AG = 2.4e-24;
  const st = { seed: seed0(), L: 5000, Lmax: 6000, y0: 2025, year: 2025, run: false, stk: [], hist: [], fit: null };
  const EW = new Float32Array(NW), SN = new Float32Array(NW * NH), base = new Float32Array(NW * NH), mor = new Float32Array(NW * NH), ice = new Float32Array(NW * NH), gr = grid(NW, NH, 0, CELL), AT = [-2.3, 0, 0];
  let tru = { ela0: 3450, beta: 0.0075 }, Tm = null, bAc = 1, bDirty = true, cAc = 0, lastL = -1, area = 0, last = null;
  const zb = (x) => Z0 - SL * x, ela = () => tru.ela0 + 140 * +P.dT - 2.2 * (+P.pr - 100);
  const bOf = (z, E = ela()) => Math.min(BMAX, tru.beta * (z - E));
  const Hx = (x, Lm = st.L) => (x >= Lm || x < 0 ? 0 : HC * Math.sqrt(Math.min(1, (Lm - x) / 900)) * (0.55 + 0.45 * Math.min(1, (x + 150) / 700)));
  const zs = (x, Lm = st.L) => zb(x) + Hx(x, Lm);
  function Bn(Lm, E = ela()) { let s = 0; for (let q = 0; q < 60; q++) s += bOf(zs((q + 0.5) / 60 * Lm, Lm), E); return s / 60; }
  function Leq(E) { let a = 200, b = LX - 150; if (Bn(b, E) >= 0) return b; if (Bn(a, E) <= 0) return a; for (let it = 0; it < 40; it++) { const m = (a + b) / 2; if (Bn(m, E) > 0) a = m; else b = m;
    } return (a + b) / 2; }
  // гадаргын хурд: Глений хууль (n = 3, A = 2.4·10⁻²⁴ Па⁻³с⁻¹) + гулсалт (сургалтын утга 25 м/жил·H/H₀); f = |y|/хагас өргөн
  function vel(x, f = 0) { const H = Hx(x); if (H <= 0) return 0; const sa = clamp(SL - (Hx(x + 40) - Hx(x - 40)) / 80, 0.03, 0.6);
    return 25 * H / HC + 0.5 * AG * (900 * G0 * sa) ** 3 * H ** 4 * 3.156e7 * (1 - Math.min(1, f) ** 4); }
  function mkBase() {
    const N = noise(st.seed), R = rx(hash(st.seed, "gl")); tru = { ela0: 3380 + R() * 240, beta: 0.006 + R() * 0.003 };
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const x = i * CELL, dy = Math.abs(j - JC) * CELL, u = Math.max(0, (dy - 170) / 1500), hd = Math.max(0, (650 - x) / 650);
      base[j * NW + i] = zb(x) + 380 * u ** 1.4 + 200 * u + 650 * hd * hd * (1 - 0.5 * Math.min(1, dy / 1500)) + N.fbm(i / 16, j / 16) * (10 + 60 * Math.min(1, u * 3)) + N.ridged(i / 9, j / 9) * 80 * Math.min(1, u * 2);
      SN[j * NW + i] = N.fbm(i / 7 + 40, j / 7); }
  }
  function edgeOf(i, Lm) { const x = i * CELL, H = Hx(x, Lm); if (H <= 0) return -1; const zc = zb(x) + H;
    for (let j = Math.ceil(JC); j < NH; j++) { const dy = (j - JC) * CELL; if (zc - 30 * (dy / HW) ** 2 <= base[j * NW + i]) return dy; } return (NH - JC) * CELL; }
  function mkMor() {
    const Lm = st.Lmax, ie = clamp(Math.round(Lm / CELL) - 2, 0, NW - 1), E = new Float32Array(NW); for (let i = 0; i < NW; i++) E[i] = edgeOf(i, Lm); const eT = E[ie] > 0 ? E[ie] : 220;
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const x = i * CELL, dy = Math.abs(j - JC) * CELL; let m = 0;
      if (E[i] > 0 && x < Lm - 60) m += 22 * Math.exp(-(((dy - E[i] - 25) / 55) ** 2)) * Math.min(1, x / 1500);
      const w = eT + 130; if (dy < w) m += 34 * Math.exp(-(((x - (Lm + 50 - 70 * (dy / w) ** 2)) / 95) ** 2)) * (1 - (dy / w) ** 2);
      mor[j * NW + i] = m; }
  }
  function compose() {
    let n = 0; for (let i = 0; i < NW; i++) { const x = i * CELL, H = Hx(x), zc = zb(x) + H;
      for (let j = 0; j < NH; j++) { const k = j * NW + i, b0 = base[k] + mor[k], dy = (j - JC) * CELL; let t = H > 0 ? zc - 30 * (dy / HW) ** 2 - b0 : 0; if (t < 0.5) t = 0; ice[k] = t; gr.a[k] = b0 + t; if (t) n++; } }
    area = n * CELL * CELL / 1e6; lastL = st.L; for (let i = 0; i < NW; i++) { const e = edgeOf(i, st.L); EW[i] = e > 0 ? e * 0.8 : 0; }
  }
  const colorFn = (z, i, j) => {
    const k = j * NW + i, t = ice[k], E = ela(), v = P.view;
    if (t > 0) {
      if (v === "mb") { const b = bOf(z, E); return b >= 0 ? mixA([236, 242, 252], [29, 78, 216], clamp(b / BMAX, 0, 1)) : mixA([252, 236, 230], [200, 30, 30], clamp(-b / 5, 0, 1)); }
      if (v === "vel") return cmap("viridis", clamp(vel(i * CELL, Math.abs(j - JC) * CELL / HW) / 70, 0, 1));
      const f = clamp((i * CELL / st.L - 0.82) / 0.18, 0, 1); return z > E ? [244, 247, 252] : mixA([140, 184, 222], [112, 108, 102], f * 0.7);
    }
    if (mor[k] > 5) return [128, 118, 104];
    if (z > E + 640 + 420 * SN[k]) return [226, 231, 239];
    return z < 3150 ? [108, 122, 80] : z < 3500 ? [122, 114, 100] : [104, 98, 92];
  };
  const stkM = () => K.sculpt("gs-stake", (s) => s.cyl(0.016, 0.016, 0.55, 0, 0, 0, "#f8fafc").cyl(0.018, 0.018, 0.1, 0, 0.1, 0, "#dc2626").cyl(0.018, 0.018, 0.1, 0, 0.3, 0, "#dc2626")
    .box(0.13, 0.075, 0.01, 0.065, 0.46, 0, "#f97316"));
  const stake = stkM(), pool = [], NPT = G.low ? 150 : 300, PT = G.parts(NPT, { size: G.low ? 0.09 : 0.07, color: "#1e3a8a" }), px = new Float32Array(NPT), pf = new Float32Array(NPT), RP = rx(911);
  const lS = X.label("", [0, 0, 0], { cls: "hot" }), lA = X.label("Хуримтлалын бүс", [0, 0, 0]), lB = X.label("Хайлалтын бүс", [0, 0, 0]), lM = X.label("Төгсгөлийн морен", [0, 0, 0]);
  let elaLn = null;
  const bd = G.board(1024, 470, { w: 5.4, at: [5.7, 0.25, -1.5], tilt: -0.2, title: "Мөсөн голын уртын профиль ба урт" });
  const w2 = (i, j, lift = 0) => { const v = Tm.c2w(i, j, lift); return [v.x, v.y, v.z]; };
  function onPick(i) { const x = i * CELL; if (x > st.L) { X.note("Шонг мөсөн дээр (мөсөн голын хязгаар дотор) байрлуулна уу", true); return; }
    X.setParam("sp", clamp(Math.round(x / st.L * 100), 2, 98)); place(); X.step(0); }
  function build(rebase) {
    compose(); if (!Tm) Tm = G.terrain(gr, { size: 10, hx: 1.1, at: AT, color: colorFn, pick: onPick, tag: "Хөндийн мөсөн гол — дарж шонгийн байрыг сонгоно" }); else Tm.set(gr, { rebase: !!rebase });
    if (!elaLn) elaLn = Tm.line([[0, 0], [1, 1]], "#facc15", { max: 4, lift: 0.04 }); fitLine(); place(); bDirty = true;
  }
  function fitLine() { const f = st.fit; if (!f || !Tm) { if (elaLn) elaLn.mesh.visible = false; return; }
    let xe = -1; for (let x = 0; x < st.L; x += 20) if (zs(x) < f.ela) { xe = x; break; } if (xe < 0) { elaLn.mesh.visible = false; return; }
    const i = xe / CELL, e = edgeOf(Math.round(i), st.L) / CELL || 4; elaLn.set([[i, JC - e], [i, JC + e]]); elaLn.mesh.visible = true; }
  function place() {
    if (!Tm) return; const x = clamp(+P.sp, 2, 98) / 100 * st.L, i = x / CELL; Tm.place(stake, i, JC); lS.pos = w2(i, JC, 0.85);
    lS.set(`Шон: ${nfi(zs(x))} м${last && Math.abs(last.x - x) < 1 ? ` · b ${sg(last.b, 2)}` : ""}`);
    const E = ela(); let xe = st.L; for (let x2 = 0; x2 < st.L; x2 += 30) if (zs(x2) < E) { xe = x2; break; }
    lA.pos = w2(Math.max(4, xe * 0.6 / CELL), JC - 10, 0.5); lB.pos = w2(Math.min(NW - 3, (xe + st.L) / 2 / CELL), JC + 5, 0.5); lA.show(xe > 600); lB.show(st.L - xe > 400);
    lM.pos = w2(Math.min(NW - 2, (st.Lmax + 60) / CELL), JC, 0.45); lM.show(!SM);
    pool.forEach((m, n) => { const s = st.stk[n]; m.visible = !!s; if (s) Tm.place(m, s[0] / CELL, JC + (n % 2 ? 1.5 : -1.5)); });
  }
  function newGlacier(rebase) {
    mkBase(); st.Lmax = Leq(tru.ela0 - 120); const Le = Leq(tru.ela0); st.L = Le + 0.4 * (st.Lmax - Le); st.year = st.y0 = 2025; st.hist = [[2025, +st.L.toFixed(1), 0]];
    st.stk = []; st.fit = null; last = null; mkMor(); for (let q = 0; q < NPT; q++) { px[q] = RP() * st.L; pf[q] = RP() * 2 - 1; } build(rebase); plotStk();
  }
  function plotStk() { X.plotSet(0, st.stk.map((s) => [s[1], s[2]]).sort((a, b) => a[0] - b[0])); }
  function measure() {
    if (st.stk.length >= 20) { X.note("Хамгийн ихдээ 20 шон — «Шинэ мөсөн гол»-оор дахин эхэлнэ", true); return; }
    const x = clamp(+P.sp, 2, 98) / 100 * st.L; if (Hx(x) < 1) { X.note("Энэ цэгт мөс алга", true); return; }
    const R = rx(hash(st.seed, "stk", st.stk.length + 1)), z = zs(x), b = bOf(z) + (R() + R() + R() - 1.5) * 0.16, u = vel(x) * (1 + (R() - 0.5) * 0.08);
    last = { x, z, b, u }; st.stk.push([+x.toFixed(1), +z.toFixed(1), +b.toFixed(3), +u.toFixed(2)]); while (pool.length < st.stk.length) { const m = stkM(); m.scale.setScalar(0.7); K.root.add(m); pool.push(m); }
    X.row([String(st.stk.length), nf(x / 1000, 2), nfi(z), sg(b, 2), nf(u, 1), b >= 0 ? "хуримтлал" : "хайлалт"]); plotStk(); place(); bDirty = true;
    X.note(`Шон №${st.stk.length}: ${nfi(z)} м — b = ${sg(b, 2)} м у.э./жил, хурд ${nf(u, 0)} м/жил`); X.step(b >= 0 ? 0 : 1);
  }
  function doFit() {
    const pts = st.stk.filter((s) => s[2] < BMAX - 0.1).map((s) => [s[1], s[2]]), f = pts.length >= 3 ? X.linfit(pts) : null;
    if (!f || !(f.a > 0)) { X.note("Регресст хуримтлал ба хайлалтын бүсээс дор хаяж 3 шон хэрэгтэй", true); return; }
    const E = -f.b / f.a; let na = 0; for (let q = 0; q < 200; q++) if (zs((q + 0.5) / 200 * st.L) > E) na++;
    st.fit = { ela: +E.toFixed(1), beta: +f.a.toFixed(6), r2: +f.r2.toFixed(4), aar: +(na / 200).toFixed(3), n: pts.length }; fitLine(); bDirty = true; X.step(2);
    X.note(`ELA ≈ ${nfi(E)} м, градиент ${nf(f.a * 1000, 2)} мм у.э./м, AAR = ${nf(na / 2, 0)} %`);
  }
  function actRun() { X.act("run", { n: st.run ? "Зогсоох" : "Хугацаа явуулах", icon: st.run ? "pause" : "play" }); }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, bn = Bn(st.L), f = st.fit; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    head(c, W, `Он ${Math.floor(st.year)} · урт ${nf(st.L / 1000, 2)} км · Bn ${sg(bn, 2)} м у.э./жил · талбай ${nf(area, 2)} км²`);
    const A = axes(c, 84, 62, 560, 320, [0, LX / 1000], [2700, 4700], { xl: "Мөсөн голын эхнээс, км", yl: "Өндөр, м", ylx: 66 });
    c.fillStyle = "rgba(186,230,253,.85)"; c.beginPath(); for (let q = 0; q <= 80; q++) { const x = q / 80 * st.L; c.lineTo(A.X(x / 1000), A.Y(zs(x))); }
    for (let q = 80; q >= 0; q--) { const x = q / 80 * st.L; c.lineTo(A.X(x / 1000), A.Y(zb(x))); } c.fill();
    const bed = []; for (let q = 0; q <= 60; q++) bed.push([q / 60 * LX / 1000, zb(q / 60 * LX)]); poly(c, bed, A, "#a16207", 3);
    c.fillStyle = "#a8a29e"; const mx = A.X((st.Lmax + 50) / 1000), my = A.Y(zb(st.Lmax + 50)); c.beginPath(); c.moveTo(mx - 12, my); c.lineTo(mx, my - 16); c.lineTo(mx + 12, my); c.fill();
    if (f) { poly(c, [[0, f.ela], [LX / 1000, f.ela]], A, "#facc15", 2.5, [10, 7]); c.fillStyle = "#facc15"; c.font = FNT(17, 700); c.textAlign = "right"; c.textBaseline = "bottom";
      c.fillText(`ELA ≈ ${nfi(f.ela)} м`, A.X(LX / 1000) - 6, A.Y(f.ela) - 4); }
    for (const s of st.stk) { c.fillStyle = s[2] >= 0 ? "#3b82f6" : "#ef4444"; c.beginPath(); c.arc(A.X(s[0] / 1000), A.Y(s[1]), 6, 0, TAU); c.fill(); }
    const h = st.hist, y1 = Math.max(st.y0 + 40, st.year), B2 = axes(c, 730, 62, 270, 320, [st.y0, y1], [0, LX / 1000], { xl: "Он", yl: "Урт, км", ylx: 40, nx: 3 });
    poly(c, h.map((q) => [q[0], q[1] / 1000]), B2, "#38bdf8", 3); c.fillStyle = "#94a3b8"; c.font = FNT(15, 600); c.textAlign = "left"; c.textBaseline = "top";
    c.fillText(textFit(c, "▲ — төгсгөлийн морен (хамгийн их тархалт); цэг — шон (цэнхэр: b > 0, улаан: b < 0)", W - 40), 20, H - 30); bd.dirty();
  }
  function score() {
    const S = st.stk, up = S.filter((s) => s[2] > 0).length, dn = S.filter((s) => s[2] < 0).length, f = st.fit, h = st.hist;
    const c1 = S.length >= 5 && up >= 2 && dn >= 2, eE = f ? Math.abs(f.ela - tru.ela0) : NaN, c2 = eE <= 60, eB = f ? Math.abs(f.beta / tru.beta - 1) * 100 : NaN, c3 = eB <= 25;
    const us = S.map((s) => s[3]), c4 = S.length >= 3 && Math.max(...us) - Math.min(...us) > 5;
    let wy = 0, dL = 0; for (let a = 0; a < h.length; a++) { if (!(h[a][2] >= 1)) continue; let b = a; while (b + 1 < h.length && h[b + 1][2] >= 1) b++; if (h[b][0] - h[a][0] > wy) { wy = h[b][0] - h[a][0];
      dL = h[b][1] - h[a][1]; } a = b; }
    const c5 = wy >= 30 && dL < -100, c6 = !!f && f.aar > 0, sc = (c1 ? 20 : 0) + (c2 ? 25 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 20 : 0) + (c6 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${S.length} шон, хуримтлалын бүсэд ${up}, хайлалтын бүсэд ${dn} (≥ 5, хоёр бүсэд ≥ 2; 20)<br>` +
      `${ok(c2)} ELA-г регрессээр олсон (±60 м; 25)${f ? ` — ${nfi(f.ela)} м, загварын үнэн утга ${nfi(tru.ela0)} м (зөрүү ${nfi(eE)} м)` : ""}<br>` +
      `${ok(c3)} Массын балансын градиент (±25 %; 15)${f ? ` — ${nf(f.beta * 1000, 2)} ба ${nf(tru.beta * 1000, 2)} мм у.э./м (${nf(eB, 0)} %)` : ""}<br>` +
      `${ok(c4)} Урсах хурдыг өөр өөр цэгт хэмжсэн (10) — дээд, доод хэсэгт удаан, дунд хэсэгт хурдан<br>` +
      `${ok(c5)} ΔT ≥ +1 °C үед ≥ 30 жил загварчилж ухралтыг хэмжсэн (20)${wy ? ` — ${nf(wy, 0)} жилд ${sg(dL / 1000, 2)} км` : ""}<br>` +
      `${ok(c6)} Хуримтлалын талбайн харьцаа AAR (10)${f ? ` — ${nf(f.aar * 100, 0)} % (тэнцвэртэй уулын мөсөн голд ≈ 55–65 %)` : ""}<br>` +
      "Лавлах: ELA дээр b = 0; уулын мөсөн голын градиент 5–10 мм у.э./м; 1 °C дулаарал ELA-г ≈ 100–150 м өргөнө (сургалтын утга 140 м/°C).");
    X.step(5);
  }
  return {
    title: "Мөсөн голын массын баланс: ELA, AAR, урсах хурд, дулаарлын хариу",
    goal: "Хөндийн мөсөн голын <b>хуримтлалын ба хайлалтын бүс</b>-д шон суулгаж жилийн массын балансыг хэмжих; b(z) регрессээр <b>тэнцвэрийн шугам (ELA)</b>, " +
      "балансын градиент, <b>AAR</b>-ийг тооцох; мөсний <b>урсах хурд</b>-ыг Глений хуулиар харьцуулах; дулаарал ба хур тунадасны өөрчлөлтөөр мөсөн голын урт хэрхэн өөрчлөгдөж морен үлдэхийг загварчлах.",
    kit: ["Хөндийн мөсөн голын 3D загвар (U хөндий, хажуугийн ба төгсгөлийн морен)", "Абляцийн шон (улаан-цагаан, тугтай)", "Мөсний урсгалын тэмдэгт бөөмс",
      "Уртын профиль ба урт–хугацааны самбар", "Массын балансын регресс (b ба өндөр)"],
    theory: "<b>Массын баланс</b> b = хуримтлал (цас) − хайлалт, м усны эквивалент (у.э.)/жил. Өндрөөр бараг шугаман: b(z) = β·(z − ELA), β — балансын градиент. " +
      "<b>ELA</b> (тэнцвэрийн шугам) дээр b = 0; дээр нь хуримтлалын бүс (цас үлдэнэ), доор нь хайлалтын бүс (мөс ил гарна). <b>AAR</b> = хуримтлалын талбай / нийт талбай.<br>" +
      "Хувийн баланс B<sub>n</sub> = (1/S)∫b dS: B<sub>n</sub> < 0 бол мөсөн гол нимгэрч ухарна. Энэ загварт dL/dt ≈ B<sub>n</sub>·L/(0.9·H̄) (эзэлхүүн-уртын бүдүүвч).<br>" +
      "<b>Урсах хурд:</b> u<sub>s</sub> = u<sub>b</sub> + (2A/(n+1))·(ρg sin α)<sup>n</sup>·H<sup>n+1</sup>, n = 3, A = 2.4·10⁻²⁴ Па⁻³с⁻¹ (0 °C мөс), ρ = 900 кг/м³ — " +
      "зузаан, налуу их газар хурдан; хөндлөн огтлолд төвдөө хурдан, хажуудаа үрэлтээр удаан. <b>Морен</b> — мөсөн голын зөөсөн чулуу, хамгийн их тархалтын хилд үлдэнэ.<br>" +
      "Сургалтын утга: ELA ≈ 3 380–3 620 м (seed), β = 6–9 мм у.э./м, ΔELA = 140 м/°C, хур 1 %-д −2.2 м; гулсалт 25 м/жил.",
    safety: "Мөсөн гол дээр ан цав (цасаар далдлагдсан) аюултай: олсоор холбогдон, муур, мөсний сүх, дуулгатай, хамгийн багадаа 3 хүний багаар явна. " +
      "Төгсгөлийн нуурын (мөсөн голын) хаалт нурж үер буух, мөсөн хана нурахаас болгоомжил; үдээс хойш хайлсан усны гол огцом их болдог.",
    steps: ["Мөсөн гол дээр дарж (эсвэл гулсуураар) шонгийн байрыг сонгож, хуримтлалын бүсэд «Шон хэмжих».", "Хайлалтын бүсэд хэд хэдэн өндөрт шон хэмжинэ (хурд ч бүртгэгдэнэ).",
      "«ELA тооцох» — b(z) регрессээс ELA, градиент, AAR-ийг олно.", "ΔT-г +1…+3 °C болгож «Хугацаа явуулах» — урт, морены байрлалыг ажиглана.",
      "Хур тунадас ба «Өнгө: урсах хурд»-аар харьцуулна.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "dT", n: "Агаарын температурын өөрчлөлт ΔT", u: "°C", min: -2, max: 4, step: 0.5, v: 0 },
      { k: "pr", n: "Өвлийн хур тунадас (нормын %)", u: "%", min: 60, max: 150, step: 10, v: 100 },
      { k: "sp", n: "Шонгийн байр (мөсөн голын уртын %)", u: "%", min: 2, max: 98, step: 1, v: 25 },
      { k: "spd", n: "Хугацааны хурд", opts: [[5, "5 жил/с"], [20, "20 жил/с"], [60, "60 жил/с"]], v: 20 },
      { k: "view", n: "Өнгө", opts: [["nat", "Байгалийн (цас, мөс, морен)"], ["mb", "Массын баланс b"], ["vel", "Урсах хурд"]], v: "nat" },
    ],
    actions: [{ k: "stk", n: "Шон хэмжих (1 жил)", icon: "rec", pri: true }, { k: "fit", n: "ELA тооцох", icon: "chart" }, { k: "run", n: "Хугацаа явуулах", icon: "play" },
      { k: "new", n: "Шинэ мөсөн гол", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Өндөр, м", y: "Массын баланс b, м у.э./жил", type: "scatter", fit: true, series: [{ n: "Шон", c: "#2563eb" }] },
    cols: ["№", "Зай, км", "Өндөр, м", "b, м у.э.", "Хурд, м/жил", "Бүс"],
    view: K.view(SM ? { w: 15.6, h: 7, target: [0.5, 1.4, -0.3], dir: [0, 1.0, 1] } : { w: 15.8, h: 7, target: [0.5, 1.5, -0.3], dir: [0, 0.95, 1] }),
    reset() { st.seed = seed0(); st.run = false; X.clearRows(); X.result(null); newGlacier(true); actRun(); },
    onParam(k) {
      if (k === "sp") { place(); X.step(0); }
      else if (k === "view") { Tm.recolor(colorFn); if (P.view === "vel") X.step(4); }
      else if (k === "dT" || k === "pr") { Tm.recolor(colorFn); place(); bDirty = true; X.step(k === "dT" ? 3 : 4); }
    },
    onAction(k) {
      if (k === "stk") measure(); else if (k === "fit") doFit();
      else if (k === "run") { st.run = !st.run; actRun(); if (st.run) X.step(3); }
      else if (k === "new") { st.seed = seed0(); st.run = false; actRun(); X.clearRows(); newGlacier(true); X.note("Шинэ мөсөн гол (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!Tm) return;
      if (st.run) { const yrs = dt * +P.spd, bn = Bn(st.L); st.L = clamp(st.L + bn * st.L / (0.9 * 0.75 * HC) * yrs, 150, LX - 150); st.year += yrs;
        if (st.L > st.Lmax + 40) { st.Lmax = st.L; mkMor(); lastL = -1; }
        const h = st.hist; if (st.year - h[h.length - 1][0] >= 1) { h.push([+st.year.toFixed(2), +st.L.toFixed(1), +P.dT]); if (h.length > 150) h.splice(1, 1); }
        if (st.year - st.y0 >= 400) { st.run = false; actRun(); X.note("400 жил өнгөрлөө — загвар зогслоо"); } bDirty = true;
        if ((cAc += dt) > 0.25 && Math.abs(st.L - lastL) > 10) { cAc = 0; compose(); Tm.set(gr); fitLine(); place(); } }
      const yr = dt * (st.run ? +P.spd : 3), W = Tm.W, Dd = Tm.D;
      for (let q = 0; q < NPT; q++) { let x = px[q]; x += vel(x, Math.abs(pf[q])) * yr; if (x >= st.L * 0.97 || x < 0) { x = RP() * st.L * 0.35; pf[q] = (RP() * 2 - 1) * 0.85; } px[q] = x;
        const i = x / CELL, dy = pf[q] * EW[clamp(Math.round(i), 0, NW - 1)], j = JC + dy / CELL, k = clamp(Math.round(j), 0, NH - 1) * NW + clamp(Math.round(i), 0, NW - 1);
        if (ice[k] <= 0) { PT.hide(q); continue; } PT.set(q, AT[0] - W / 2 + W * i / (NW - 1), AT[1] + Tm.yOf(gr.a[k] + 4), AT[2] - Dd / 2 + Dd * j / (NH - 1)); }
      PT.flush(); if ((bAc += dt) >= 0.12 && bDirty) { bAc = 0; bDirty = false; drawBoard(); }
    },
    read: () => { const f = st.fit; return [["Он (загвар)", String(Math.floor(st.year))], ["Мөсөн голын урт", nf(st.L / 1000, 2), "км"], ["Төгсгөлийн өндөр", nfi(zs(st.L - 30)), "м"],
      ["Хувийн баланс Bn", sg(Bn(st.L), 2), "м у.э./жил"], ["Шонгийн өндөр", nfi(zs(clamp(+P.sp, 2, 98) / 100 * st.L)), "м"], ["Шон: баланс b", last ? sg(last.b, 2) : "—", "м у.э./жил"],
      ["Шон: урсах хурд", last ? nf(last.u, 1) : "—", "м/жил"], ["ELA (регресс)", f ? nfi(f.ela) : "—", "м"], ["AAR", f ? nf(f.aar * 100, 0) : "—", "%"]]; },
    busy: () => st.run,
    snap: () => pack({ seed: st.seed, L: st.L, Lmax: st.Lmax, y0: st.y0, year: st.year, run: st.run, stk: st.stk, hist: st.hist, fit: st.fit, last }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed) && s.seed !== st.seed) { st.seed = s.seed; mkBase(); }
      st.Lmax = num(s.Lmax, 150, LX, st.Lmax); st.L = num(s.L, 150, LX - 150, st.L); st.y0 = num(s.y0, 0, 1e4, 2025); st.year = num(s.year, st.y0, st.y0 + 1e3, st.y0); st.run = !!s.run;
      st.stk = arrIn(s.stk, 20).filter((r) => r.length >= 4).map((r) => [num(r[0], 0, LX, 0), num(r[1], 0, 9000, 0), num(r[2], -20, 5, 0), num(r[3], 0, 1e3, 0)]);
      st.hist = arrIn(s.hist, 150).filter((r) => r.length >= 3).map((r) => [num(r[0], 0, 1e4, 2025), num(r[1], 0, LX, 0), num(r[2], -5, 5, 0)]); if (!st.hist.length) st.hist = [[st.year, st.L, 0]];
      const f = s.fit; st.fit = f && typeof f === "object" ? { ela: num(f.ela, 0, 9000, 0), beta: num(f.beta, 0, 1, 0), r2: num(f.r2, 0, 1, 0), aar: num(f.aar, 0, 1, 0), n: Math.round(num(f.n, 0, 20, 0)) } : null;
      const l = s.last; last = l && typeof l === "object" ? { x: num(l.x, 0, LX, 0), z: num(l.z, 0, 9000, 0), b: num(l.b, -20, 5, 0), u: num(l.u, 0, 1e3, 0) } : null;
      while (pool.length < st.stk.length) { const m = stkM(); m.scale.setScalar(0.7); K.root.add(m); pool.push(m); }
      mkMor(); build(false); plotStk(); actRun();
    },
    dispose() {},
  };
};

/* ======================= melt — градус-хоногийн хайлалт, далайн түвшин ======================= */
const MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function dateOf(doy) { let d = Math.floor(((Math.round(doy) - 1) % 365 + 365) % 365) + 1, m = 0; while (m < 11 && d > MD[m]) d -= MD[m++]; return `${m + 1}/${String(d).padStart(2, "0")}`; }
M.melt = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, D0 = 121, D1 = 304, AREA = 12, LG = 4000, HM = 80;
  const SRC = [["mtn", "Уулын мөсөн голууд", 0.32], ["grl", "Гренландын мөсөн бүрхүүл", 7.4], ["ant", "Антарктидын мөсөн бүрхүүл", 58], ["sea", "Хойд туйлын хөвөгч мөс", 0]];
  const st = { seed: seed0(), day: D0, run: false, rd: [], ss: [], sl: [], cup: 0, cupRun: false, cupDone: false };
  let tru = { ds: 3.5, di: 7.5, swe: 900 }, cur = null, bAc = 1, bDirty = true, Tc = null, flood = { a: 0, p: 0, dh: 0 };
  const Tn = new Float32Array(366);
  // өдрийн дундаж температур (шонгийн өндөрт): жилийн явц + AR(1) шуугиан (seed); сургалтын утга: дундаж −4 °C, далайц 10 °C
  function mkSeries() { const R = rx(hash(st.seed, "dd")); tru = { ds: 3 + R() * 1.6, di: 6.5 + R() * 2.5, swe: 750 + R() * 350 }; let e = 0;
    for (let d = 1; d <= 365; d++) { e = 0.7 * e + 2.4 * R.g() * Math.sqrt(1 - 0.49); Tn[d] = -4 + 10 * Math.cos(TAU * (d - 200) / 365) + e; } }
  const Td = (d) => Tn[clamp(Math.floor(d), 1, 365)] + +P.dT;
  function season(dT, upto) { let pdd = 0, ms = 0, mi = 0, swe = tru.swe;
    for (let d = D0; d < Math.min(upto, D1 + 1); d++) { const t = Math.max(0, Tn[d] + dT), f = Math.min(1, upto - d); pdd += t * f; let m = t * f;
      if (swe > 0) { const a = Math.min(swe, tru.ds * m); swe -= a; ms += a; m -= a / tru.ds; } if (swe <= 0 && m > 0) mi += tru.di * m; }
    return { pdd, ms, mi, m: ms + mi, swe }; }
  // 3D: мөсөн гадаргын талбай (мөс + цас + шон), цаг уурын саравч, эргийн гадарга, хоёр аяга, самбар
  const FX = -5.1, FZ = 0.4, iceM = K.own("#b9d7ee", { r: 0.25 }), snowM = K.own("#f8fafc", { r: 0.9 }), ice = X.box(2.6, 1, 2.2, iceM), snow = X.box(2.6, 1, 2.2, snowM);
  X.add(ice, FX, 0, FZ); X.add(snow, FX, 0, FZ); X.tag(ice, "Мөсөн голын хайлалтын бүсийн гадарга (мөс)"); X.tag(snow, "Өвлийн цасан бүрхүүл");
  const pole = K.sculpt("gs-mpole", (s) => { for (let q = 0; q < 8; q++) s.cyl(0.03, 0.03, 0.4, 0, q * 0.4, 0, q % 2 ? "#dc2626" : "#f8fafc"); }); X.add(pole, FX + 0.6, 0.05, FZ + 0.3);
  X.tag(pole, "Абляцийн шон — ил гарсан уртаар гадаргын доошлолтыг хэмжинэ");
  const scr = K.sculpt("gs-stev", (s) => { for (const [a, b] of [[-0.25, -0.2], [0.25, -0.2], [-0.25, 0.2], [0.25, 0.2]]) s.cyl(0.025, 0.025, 1.3, a, 0, b, "#e7e5e4");
    s.box(0.7, 0.55, 0.55, 0, 1.3, 0, "#ffffff").box(0.78, 0.05, 0.62, 0, 1.85, 0, "#e2e8f0").box(0.04, 0.3, 0.02, 0, 1.42, 0.29, "#ef4444"); });
  X.add(scr, FX + 2.2, 0, FZ - 1.4); X.tag(scr, "Цаг уурын саравч — агаарын температурын мэдрэгч (2 м)");
  const g0 = terrain(424242, { n: 97, kind: "coast", relief: 40, cell: 30 }), CT = [1.5, 0, 0.2];
  const lP = X.label("", [0, 0, 0]), lT = X.label("", [0, 0, 0], { cls: "hot" }), lF = X.label("", [0, 0, 0]);
  const glass = K.own("#e0f2fe", { op: 0.22, r: 0.05 }), wat = K.own("#3b82f6", { op: 0.55, r: 0.1 }), cupI = K.own("#e0f2fe", { op: 0.85, r: 0.15 });
  const CUP = [[5.4, 1.9], [6.75, 1.9]], CR = 0.55, cups = CUP.map(([x, z], q) => { const g = X.cyl(CR, CR, 1.5, glass, { open: true }), w = X.cyl(CR - 0.03, CR - 0.03, 1, wat), c = X.box(0.5, 0.5, 0.5, cupI);
    X.add(g, x, 0.02, z); X.add(w, x, 0.03, z); X.add(c, x, 0, z); X.tag(g, q ? "Аяга B: хөвөгч мөс (далайн мөс)" : "Аяга A: чулуун дээрх мөс (хуурай газрын мөсөн бүрхүүл)"); return { w, c }; });
  const rock = X.box(0.5, 0.95, 0.5, "#57534e"); X.add(rock, CUP[0][0], 0.03, CUP[0][1]); X.tag(rock, "Чулуу («эх газар»)");
  const lA = X.label("A", [CUP[0][0], 1.75, CUP[0][1]]), lB = X.label("B", [CUP[1][0], 1.75, CUP[1][1]]); lA.show(!SM); lB.show(!SM); lP.show(!SM);
  const bd = G.board(1024, 520, { w: 6.4, at: [-2.2, 0.3, -2.7], tilt: -0.16, title: "Градус-хоног ба хайлалтын самбар" });
  const NR = G.low ? 60 : 120, drip = G.parts(NR, { size: 0.06, color: "#60a5fa" }), dr = new Float32Array(NR * 2), RD = rx(77);
  const slr = () => { const s = SRC.find((q) => q[0] === P.src) || SRC[0]; return s[2] * +P.frac / 100 + 2.1e-4 * +P.dTo * 700; };
  function coast() {
    const dh = slr(); if (!Tc) Tc = G.terrain(g0, { size: 5.6, hx: 9, at: CT, color: "elev", sea: 0, tag: "Нам дор эргийн гадарга — далайн түвшин өсөхөд үерт автах талбай" });
    Tc.sea(dh); let n = 0, l = 0; for (const z of g0.a) { if (z > 0) { l++; if (z <= dh) n++; } } flood = { a: n * 0.03 * 0.03, p: l ? n / l * 100 : 0, dh };
    const v = Tc.c2w(48, 8, 0.7); lF.pos = [v.x, v.y, v.z]; lF.set(SM ? `${sg(dh, 2)} м · ${nf(flood.a, 2)} км²` : `Далайн түвшин ${sg(dh, 2)} м · үерт ${nf(flood.a, 2)} км²`);
  }
  // аяганы усны түвшин (дм): A — мөс хайлсан ус нэмэгдэнэ (чулууны эзэлсэн хэсгийг хасна), B — хөвөгч мөс түлхсэн усаа л орлоно
  function cupLv(p) { const V = 0.125, A0 = Math.PI * (CR - 0.03) ** 2; return [0.5 + V * 0.917 * p / (A0 - 0.25), 0.5]; }
  function scene() {
    cur = season(+P.dT, st.day); const sd = cur.swe / 400 * 0.4, il = cur.mi / 900 * 0.4, top = 2.2 - il;
    ice.scale.y = top; snow.position.y = top; snow.scale.y = Math.max(0.001, sd); snow.visible = sd > 0.002; const t = Td(st.day);
    lP.pos = [FX + 0.6, 3.5, FZ + 0.3]; lP.set(`Шон: ил ${nf((3.2 - top - sd) / 0.4, 2)} м`); lT.pos = [FX + 2.2, 2.3, FZ - 1.4]; lT.set(`${dateOf(st.day)} · T ${sg(t, 1)} °C`);
    const [a, b] = cupLv(st.cup), s = Math.cbrt(Math.max(0.001, 1 - st.cup));
    cups[0].w.scale.y = a; cups[1].w.scale.y = b; cups[0].c.scale.setScalar(s); cups[0].c.position.y = 0.98; cups[0].c.visible = st.cup < 0.999;
    cups[1].c.scale.setScalar(s); cups[1].c.position.y = b + 0.03 - 0.5 * s * 0.917; cups[1].c.visible = st.cup < 0.999;
    lA.set(`A: ${nf(a * 100, 1)} мм`); lB.set(`B: ${nf(b * 100, 1)} мм`); bDirty = true;
  }
  function actRun() { X.act("run", { n: st.run ? "Зогсоох" : st.day >= D1 ? "Шинэ улирал" : "Улирал явуулах", icon: st.run ? "pause" : "play" }); }
  function plotRd() { X.plotSet(0, st.rd.filter((r) => !r[3]).map((r) => [r[1], r[2]])); X.plotSet(1, st.rd.filter((r) => r[3]).map((r) => [r[1], r[2]])); }
  function ddf(ph) { const p = st.rd.filter((r) => r[3] === ph).map((r) => [r[1], r[2]]); const f = p.length >= 3 ? X.linfit(p) : null; return f && f.a > 0 ? f.a : NaN; }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    head(c, W, `${dateOf(st.day)} · PDD ${nf(cur.pdd, 0)} °C·хоног · хайлалт ${nfi(cur.m)} мм у.э.${cur.swe > 0 ? ` · цас ${nfi(cur.swe)} мм у.э.` : " · мөс ил"}`);
    const A = axes(c, 76, 64, 410, 360, [D0, D1], [-15, 15], { xl: "Өдрийн дундаж T (5–10-р сар)", yl: "T, °C", ylx: 52, nx: 4 }), bw = 410 / (D1 - D0 + 1);
    for (let d = D0; d < Math.min(st.day, D1 + 1); d++) { const t = clamp(Td(d), -15, 15); c.fillStyle = t > 0 ? "#f87171" : "#60a5fa";
      c.fillRect(A.X(d), Math.min(A.Y(t), A.Y(0)), Math.max(1, bw), Math.abs(A.Y(t) - A.Y(0))); }
    const mx = Math.max(600, nice(season(+P.dT + 1, D1 + 1).pdd * 1.1)), my = Math.max(2000, nice(tru.ds * 300 + tru.di * (mx - 300)));
    const B2 = axes(c, 600, 64, 400, 360, [0, mx], [0, my], { xl: "Хуримтлагдсан PDD, °C·хоног", yl: "Хайлалт, мм у.э.", ylx: 68, nx: 4 });
    const cv = []; for (let d = D0; d <= Math.min(st.day, D1 + 1); d += 2) { const q = season(+P.dT, d); cv.push([q.pdd, q.m]); } poly(c, cv, B2, "rgba(148,163,184,.6)", 2, [6, 5]);
    for (const r of st.rd) { c.fillStyle = r[3] ? "#38bdf8" : "#f8fafc"; c.beginPath(); c.arc(B2.X(r[1]), B2.Y(r[2]), 6, 0, TAU); c.fill(); }
    c.fillStyle = "#94a3b8"; c.font = FNT(15, 600); c.textAlign = "left"; c.textBaseline = "top"; c.fillText(textFit(c, "Цагаан цэг — цасны үе, цэнхэр — мөсний үе (налуу = DDF)", 420), 590, H - 32); bd.dirty();
  }
  function seasonRec() {
    const q = season(+P.dT, D1 + 1), mg = 0.6 * q.m / 1000, bn = 1.2 - mg, dL = bn * LG / (0.9 * HM), ro = AREA * mg;
    X.row(["Улирал", `ΔT ${sg(+P.dT, 1)} °C`, `PDD ${nf(q.pdd, 0)}`, `${nf(q.m / 1000, 2)} м у.э.`, `${nf(ro, 1)} сая м³ · ${sg(dL, 0)} м/жил`]);
    st.ss.push([+P.dT, +q.pdd.toFixed(1), +q.m.toFixed(1), +ro.toFixed(2), +dL.toFixed(1)]); if (st.ss.length > 30) st.ss.shift();
    X.note(`ΔT ${sg(+P.dT, 1)} °C: улирлын хайлалт ${nf(q.m / 1000, 2)} м у.э., урсац ${nf(ro, 1)} сая м³, төгсгөл ${dL < 0 ? "ухарна" : "урагшилна"} ${nf(Math.abs(dL), 0)} м/жил`); X.step(2);
  }
  function score() {
    const n0 = st.rd.filter((r) => !r[3]).length, n1 = st.rd.filter((r) => r[3]).length, a0 = ddf(0), a1 = ddf(1), e0 = Math.abs(a0 / tru.ds - 1) * 100, e1 = Math.abs(a1 / tru.di - 1) * 100;
    const c1 = n0 >= 3 && e0 <= 20, c2 = n1 >= 3 && e1 <= 20, dts = [...new Set(st.ss.map((r) => r[0]))], f = dts.length >= 3 ? X.linfit(st.ss.map((r) => [r[0], r[2]])) : null, c3 = !!f;
    const c4 = st.cupDone, srcs = new Set(st.sl.map((r) => r[0])), c5 = srcs.size >= 3 && srcs.has(3) && st.sl.some((r) => r[0] !== 3 && r[3] > 0), c6 = st.sl.some((r) => r[2] > 0);
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 20 : 0) + (c6 ? 15 : 0), th = st.sl.find((r) => r[2] > 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Цасны DDF (≥ 3 уншилт, ±20 %; 20) — ${nf(a0, 2)} мм/(°C·хоног), загвар ${nf(tru.ds, 2)}<br>` +
      `${ok(c2)} Мөсний DDF (≥ 3 уншилт, ±20 %; 20) — ${nf(a1, 2)}, загвар ${nf(tru.di, 2)} (мөс бараан, альбедо бага тул цаснаас ≈ 2 дахин их)<br>` +
      `${ok(c3)} ${dts.length} өөр ΔT-д улирал загварчилсан (≥ 3; 15)${f ? ` — мэдрэмж ${nfi(f.a)} мм у.э./°C` : ""}<br>${ok(c4)} Аяганы туршилт (10) — хуурай газрын мөс түвшинг өсгөнө, хөвөгч мөс өсгөхгүй<br>` +
      `${ok(c5)} Далайн түвшний ≥ 3 хувилбар, хөвөгч мөс ба хуурай газрын мөс орсон (20)<br>${ok(c6)} Дулааны тэлэлтийг тооцсон (15)${th ? ` — ΔT ${nf(th[2], 1)} °C → ${nf(2.1e-4 * th[2] * 700, 2)} м` : ""}<br>` +
      "Лавлах: DDF цас 3–5, мөс 6–9 мм у.э./(°C·хоног); далайн түвшний эквивалент: Гренланд ≈ 7.4 м, Антарктид ≈ 58 м, уулын мөсөн гол ≈ 0.32 м; " +
      "дулааны тэлэлт α ≈ 2·10⁻⁴ 1/K (700 м давхаргад ≈ 0.15 м/°C).");
    X.step(5);
  }
  return {
    title: "Мөстлөгийн хайлалт: градус-хоногийн загвар, урсац, далайн түвшин",
    goal: "Хайлалтын улиралд агаарын температурыг хэмжиж <b>эерэг градус-хоног (PDD)</b> хуримтлуулж, абляцийн шонгоор хайлалтыг уншин цас ба мөсний <b>градус-хоногийн коэффициент (DDF)</b>-ийг " +
      "тодорхойлох; дулаарлаар хайлалт, урсац, мөсөн голын <b>ухралт</b> хэрхэн өсөхийг хэмжих; хуурай газрын ба хөвөгч мөсний ялгааг аяганы туршилтаар батлах, " +
      "мөсөн бүрхүүл хайлах ба дулааны тэлэлтээр далайн түвшин өсөж эргийн нам дор газар үерт автахыг тооцох.",
    kit: ["Мөсөн гадарга, цасан бүрхүүл, абляцийн шон", "Цаг уурын саравч (термометр)", "Градус-хоногийн самбар", "Нам дор эргийн 3D гадарга (босоо 9×)", "Хоёр аяга: чулуун дээрх ба хөвөгч мөс"],
    theory: "<b>Градус-хоногийн загвар:</b> M = DDF·Σ max(T<sub>d</sub>, 0) — хайлалт (мм у.э.) эерэг градус-хоногтой (PDD) пропорциональ. Цас бүрэн хайлсны дараа илүү бараан мөс ил гарч " +
      "DDF өснө (альбедо). Шонгийн уншилтыг PDD-ийн эсрэг зурахад налуу = DDF.<br><b>Урсац</b> = хайлалт × талбай; <b>ухралт</b>: B<sub>n</sub> = хуримтлал − хайлалт < 0 бол dL/dt ≈ B<sub>n</sub>·L/(0.9·H̄).<br>" +
      "<b>Далайн түвшин:</b> Δh = V<sub>ус</sub>/S<sub>далай</sub> (S = 361.8 сая км²). Хөвөгч мөс өөрийн жинтэй тэнцүү ус түлхдэг (Архимед) тул хайлахад түвшин бараг өөрчлөгдөхгүй; " +
      "хуурай газрын мөс шинэ ус нэмнэ. <b>Дулааны тэлэлт:</b> Δh = α·ΔT·H.<br>Сургалтын утга: шонгийн өндрийн дундаж T = −4 °C, далайц 10 °C, DDF (seed): цас 3–4.6, мөс 6.5–9; " +
      "мөсөн голын талбай 12 км², урт 4 км, H̄ = 80 м, хуримтлал 1.2 м у.э., мөсөн голын дундаж хайлалт = 0.6 × шонгийн; эргийн гадарга бүдүүвч (2.9 × 2.9 км).",
    safety: "Мөсөн гол дээр шон уншихдаа ан цав, хайлсан усны суваг (мулен), чулуу нурахаас болгоомжил; нарны хүчтэй цацрагаас нүд, арьсаа хамгаал. " +
      "Үерийн эрсдэлийн зураглалыг загвараар биш, геодезийн нарийн өндрийн хэмжилттэй хамт хийнэ.",
    steps: ["«Улирал явуулах» — температур, PDD, цасны хайлалтыг ажиглаж, цасны үед 3-аас доошгүй удаа «Шон унших».", "Цас хайлж мөс ил гарсны дараа дахин 3+ уншилт — DDF ялгааг харна.",
      "ΔT-г 0, +1, +2, +3 °C болгож «Улирлыг бүтнээр тооцох» — хайлалт, урсац, ухралт.", "«Аяганы туршилт» — хуурай газрын ба хөвөгч мөсний түвшинг харьцуулна.",
      "Мөсний эх үүсвэр, хайлах хувь, далайн дулаарлыг сонгож «Далайн түвшин бүртгэх».", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "dT", n: "Дулаарал ΔT (агаар)", u: "°C", min: -1, max: 4, step: 0.5, v: 0 },
      { k: "dps", n: "Хугацааны хурд", opts: [[5, "5 хоног/с"], [15, "15 хоног/с"], [40, "40 хоног/с"]], v: 15 },
      { k: "src", n: "Мөсний эх үүсвэр", opts: SRC.map((s) => [s[0], s[1]]), v: "grl" },
      { k: "frac", n: "Хайлах хэсэг", u: "%", min: 0, max: 100, step: 5, v: 10 },
      { k: "dTo", n: "Далайн дээд давхаргын дулаарал", u: "°C", min: 0, max: 3, step: 0.5, v: 0 },
    ],
    actions: [{ k: "run", n: "Улирал явуулах", icon: "play" }, { k: "rd", n: "Шон унших", icon: "rec", pri: true }, { k: "ss", n: "Улирлыг бүтнээр тооцох", icon: "calc" },
      { k: "cup", n: "Аяганы туршилт", icon: "drop" }, { k: "sl", n: "Далайн түвшин бүртгэх", icon: "plus" }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хуримтлагдсан PDD, °C·хоног", y: "Хайлалт, мм у.э.", type: "both", series: [{ n: "Цасны үе", c: "#64748b" }, { n: "Мөсний үе", c: "#0284c7" }] },
    cols: ["Хэмжилт", "Нөхцөл", "Утга 1", "Утга 2", "Утга 3"],
    view: K.view(SM ? { w: 16.4, h: 7.4, target: [0.4, 1.5, 0], dir: [0, 0.85, 1] } : { w: 16.8, h: 7.8, target: [0.4, 1.6, 0], dir: [0, 0.75, 1] }),
    reset() { st.seed = seed0(); Object.assign(st, { day: D0, run: false, rd: [], ss: [], sl: [], cup: 0, cupRun: false, cupDone: false }); X.clearRows(); X.result(null); mkSeries(); plotRd(); coast(); scene();
      actRun(); },
    onParam(k) { if (k === "src" || k === "frac" || k === "dTo") { coast(); X.step(4); } else if (k === "dT") { scene(); X.step(2); } },
    onAction(k) {
      if (k === "run") { if (!st.run && st.day >= D1) { st.day = D0; st.rd = []; plotRd(); } st.run = !st.run; actRun(); X.step(0); }
      else if (k === "rd") { if (st.day <= D0 + 1) { X.note("Эхлээд улирлыг явуулна уу (хайлалт эхлээгүй)", true); return; } if (st.rd.length >= 40) { X.note("Уншилт 40 хүрлээ", true); return; }
        const R = rx(hash(st.seed, "rd", st.rd.length + 1)), m = Math.max(0, cur.m + (R() - 0.5) * 16), ph = cur.swe > 0 ? 0 : 1;
        st.rd.push([+st.day.toFixed(2), +cur.pdd.toFixed(1), +m.toFixed(1), ph]); plotRd(); X.row(["Шон", dateOf(st.day), `PDD ${nf(cur.pdd, 0)}`, `${nfi(m)} мм у.э.`, ph ? "мөс" : "цас"]); X.step(ph ? 1 : 0);
          bDirty = true;
        X.note(`${dateOf(st.day)}: PDD ${nf(cur.pdd, 0)} °C·хоног, хайлалт ${nfi(m)} мм у.э. (${ph ? "мөс" : "цас"})`); }
      else if (k === "ss") seasonRec();
      else if (k === "cup") { if (st.cupRun) return; st.cup = 0; st.cupRun = true; X.note("Хоёр аяганд мөс хайлж байна — түвшинг ажиглана уу"); X.step(3); }
      else if (k === "sl") { const si = Math.max(0, SRC.findIndex((s) => s[0] === P.src)); st.sl.push([si, +P.frac, +P.dTo, +flood.dh.toFixed(3), +flood.a.toFixed(3)]); if (st.sl.length > 30) st.sl.shift();
        X.row(["Далайн түвшин", `${SRC[si][1]} ${P.frac} %${+P.dTo ? ` + тэлэлт ${P.dTo} °C` : ""}`, `${sg(flood.dh, 2)} м`, `${nf(flood.a, 2)} км²`, `${nf(flood.p, 1)} % хуурай газар`]); X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.day = D0; st.run = false; st.rd = []; mkSeries(); plotRd(); scene(); actRun(); X.note("Шинэ газар, шинэ улирал (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05);
      if (st.run) { st.day = Math.min(D1, st.day + dt * +P.dps); if (st.day >= D1) { st.run = false; actRun(); X.note("Хайлалтын улирал дууслаа (10-р сарын 31)"); } scene(); }
      if (st.cupRun) { st.cup = Math.min(1, st.cup + dt / 8); if (st.cup >= 1) { st.cupRun = false; if (!st.cupDone) { const [a, b] = cupLv(1);
        X.row(["Аяга", "A: чулуун дээр · B: хөвөгч", `A ${sg((a - 0.5) * 100, 1)} мм`, `B ${sg((b - 0.5) * 100, 1)} мм`, "мөс бүрэн хайлсан"]); }
        st.cupDone = true; X.note("A аяганы түвшин өслөө, B-гийнх өөрчлөгдсөнгүй"); } scene(); }
      const melt = cur && st.run && Td(st.day) > 0;
      for (let q = 0; q < NR; q++) { if (!melt) { drip.hide(q); continue; } dr[q * 2] -= dt * 0.9; if (dr[q * 2] <= 0) { dr[q * 2] = 0.6 + RD() * 0.6; dr[q * 2 + 1] = RD(); }
        drip.set(q, FX - 1.3 + dr[q * 2 + 1] * 2.6, 0.05 + ice.scale.y * (dr[q * 2] / 1.2), FZ + 1.12); }
      drip.flush(); if ((bAc += dt) >= 0.15 && bDirty) { bAc = 0; bDirty = false; drawBoard(); }
    },
    read: () => { const a0 = ddf(0), a1 = ddf(1), [ca, cb] = cupLv(st.cup); return [["Огноо", dateOf(st.day)], ["Өдрийн температур", sg(Td(st.day), 1), "°C"], ["PDD (хуримтлагдсан)", nf(cur?.pdd, 0), "°C·хоног"],
      ["Хайлалт", nfi(cur?.m), "мм у.э."], ["Үлдсэн цас", nfi(cur?.swe), "мм у.э."], ["DDF цас / мөс", `${nf(a0, 2)} / ${nf(a1, 2)}`, "мм/(°C·хоног)"],
      ["Далайн түвшин", sg(flood.dh, 2), "м"], ["Үерт өртөх талбай", nf(flood.a, 2), "км²"], ["Аяга A / B", `${nf(ca * 100, 1)} / ${nf(cb * 100, 1)}`, "мм"]]; },
    busy: () => st.run || st.cupRun,
    snap: () => pack({ seed: st.seed, day: st.day, run: st.run, rd: st.rd, ss: st.ss, sl: st.sl, cup: st.cup, cupRun: st.cupRun, cupDone: st.cupDone }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed) && s.seed !== st.seed) { st.seed = s.seed; mkSeries(); }
      st.day = num(s.day, D0, D1, D0); st.run = !!s.run; st.cup = num(s.cup, 0, 1, 0); st.cupRun = !!s.cupRun; st.cupDone = !!s.cupDone;
      st.rd = arrIn(s.rd, 40).filter((r) => r.length >= 4).map((r) => [num(r[0], D0, D1, D0), num(r[1], 0, 5000, 0), num(r[2], 0, 1e5, 0), r[3] ? 1 : 0]);
      st.ss = arrIn(s.ss, 30).filter((r) => r.length >= 5).map((r) => [num(r[0], -5, 5, 0), num(r[1], 0, 5000, 0), num(r[2], 0, 1e5, 0), num(r[3], 0, 1e4, 0), num(r[4], -1e5, 1e5, 0)]);
      st.sl = arrIn(s.sl, 30).filter((r) => r.length >= 5).map((r) => [Math.round(num(r[0], 0, 3, 0)), num(r[1], 0, 100, 0), num(r[2], 0, 3, 0), num(r[3], 0, 100, 0), num(r[4], 0, 1e4, 0)]);
      plotRd(); coast(); scene(); actRun();
    },
    dispose() {},
  };
};

/* ======================= sst — далайн усны температур, гүний профиль ======================= */
// далайн гадаргын температур (загварчилсан): D.climRaster-ийн агаарын T + 1 °C, −1.8 °C (далайн усны хөлдөх цэг)…30.5 °C-д тайрна; хуурай газар NaN
const SSTC = {};
function sstGrid(D, m) {
  if (SSTC[m]) return SSTC[m]; const r = D.climRaster(m, 180, 90).t, lm = D.landMask(180, 90), g = { w: 180, h: 90, a: new Float32Array(180 * 90), cell: 1, bbox: [-180, -90, 180, 90] };
  for (let k = 0; k < g.a.length; k++) g.a[k] = lm[k] ? NaN : clamp(r.a[k] + 1, -1.8, 30.5);
  const zm = new Float32Array(90); for (let j = 0; j < 90; j++) { let s = 0, n = 0; for (let i = 0; i < 180; i++) { const v = g.a[j * 180 + i]; if (v === v) { s += v; n++; } } zm[j] = n ? s / n : NaN; }
  g.zm = zm; return (SSTC[m] = g);
}
const S0lat = (f) => { const a = Math.abs(f); return 34.1 + 2.5 * Math.exp(-(((a - 24) / 13) ** 2)) - 0.6 * Math.exp(-((f / 7) ** 2)) - 1.1 * clamp((a - 55) / 20, 0, 1); };
const rhoEOS = (t, s) => 1027 * (1 - 1.7e-4 * (t - 10) + 7.6e-4 * (s - 35));   // шугаман төлөвийн тэгшитгэл (сургалтын)
M.sst = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, R0 = 2.05, AT = [-3.4, 2.75, -0.5], CX = 3.3, CZ = 0.3, YT = 4.6, HC = 4.2, NS = 48;
  const st = { seed: seed0(), casts: [], cast: null };
  let cur = null, spin = 0, tl = 0, bAc = 1, bDirty = true, pKey = "";
  const sampleSST = (lon, lat, m) => { const g = sstGrid(D, m), x = (lon + 180) / 2 - 0.5, y = (90 - lat) / 2 - 0.5, i = clamp(Math.round(x), 0, 179), j = clamp(Math.round(y), 0, 89);
    let s = 0, w = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const ii = (i + a + 180) % 180, jj = clamp(j + b, 0, 89), v = g.a[jj * 180 + ii];
      if (v === v) { const q = 1 / (1 + Math.hypot(x - i - a, y - j - b)); s += v * q; w += q; } }
    return w ? s / w : NaN; };
  function prof(lon, lat, m) {
    const R = rx(hash(st.seed, Math.round(lon), Math.round(lat), m)), sst = sampleSST(lon, lat, m), a = clamp(Math.abs(lat) / 60, 0, 1), sN = Math.cos(TAU * (m - 0.5) / 12), w = (1 + (lat >= 0 ? sN : -sN)) / 2;
    const mld = (28 + 40 * a + 140 * a * w * w) * (0.9 + 0.2 * R()), tb = 2 + 2.6 * Math.cos(lat * D2R) ** 2, dz = 130 + 170 * a, s0 = S0lat(lat) + (R() - 0.5) * 0.2;
    const f = (z) => { const t = z <= mld ? sst - 0.04 * z / mld : tb + (sst - 0.04 - tb) * Math.exp(-(z - mld) / dz), s = z <= mld ? s0 : 34.7 + (s0 - 34.7) * Math.exp(-(z - mld) / (dz * 1.5));
      return [t, s, rhoEOS(t, s) - 1000]; };
    let tcz = NaN, gm = 0, mz = NaN; for (let z = 5; z <= 995; z += 5) { const g = (f(z - 5)[0] - f(z + 5)[0]) / 10 * 100; if (g > gm) { gm = g; tcz = z; } if (!(mz === mz) && f(z)[0] < sst - 0.5) mz = z; }
    return { lon, lat, m, sst, mld, tb, dz, s0, f, tcz: gm > 0.6 ? tcz : NaN, grad: gm, mz };
  }
  // 3D: бөмбөрцөг (SST зураг), судалгааны хөлөг, CTD зонд, усны баганын огтлол (өнгө = температур), гүний хуваарь
  const gb = G.globe({ r: R0, at: AT, tilt: 0, grid: true, paint: (c, W, H) => paint(c, W, H), tag: "Далайн гадаргын температурын бөмбөрцөг — дарж станц сонгоно" }); stand(K, R0, AT);
  const mk = gb.marker(0, 0, "#f43f5e", R0 * 0.045); X.tag(mk, "CTD станц");
  X.tag(gb.mesh, "Далайн гадаргын температурын бөмбөрцөг — дарж станц сонгоно", () => { const q = pickLL(G, gb); if (!q) return;
    X.setParam("lat", clamp(Math.round(q[1]), -70, 70)); X.setParam("lon", clamp(Math.round(q[0]), -180, 180)); upd(); X.step(0); });
  const cg = new T.CylinderGeometry(0.62, 0.62, 1, 28, NS, true); cg.translate(0, 0.5, 0); const ccol = new Float32Array(cg.attributes.position.count * 3); cg.setAttribute("color", new T.BufferAttribute(ccol, 3));
  const cm = K.own("#ffffff", { op: 0.6, r: 0.3, side: true }); cm.vertexColors = true; const col = new T.Mesh(cg, cm); col.scale.y = HC; X.add(col, CX, YT - HC, CZ);
    X.tag(col, "Усны баганын огтлол 0–1 000 м (өнгө — температур; хуваарь √гүн)");
  const plate = K.sculpt("gs-cstd", (s) => s.cyl(0.8, 0.86, 0.12, 0, 0, 0, "#334155").cyl(0.05, 0.05, YT - HC - 0.1, 0, 0.1, 0, "#94a3b8", { m: 1 })); X.add(plate, CX, 0, CZ);
  const ship = K.sculpt("gs-ship", (s) => s.box(1.9, 0.26, 0.62, 0, 0, 0, "#1e3a8a").box(1.7, 0.06, 0.56, 0, 0.26, 0, "#e2e8f0").box(0.6, 0.34, 0.46, -0.45, 0.32, 0, "#f8fafc")
    .box(0.06, 0.7, 0.06, 0.55, 0.32, 0.2, "#f97316").box(0.06, 0.7, 0.06, 0.55, 0.32, -0.2, "#f97316").box(0.5, 0.06, 0.46, 0.75, 0.98, 0, "#f97316")); X.add(ship, CX - 0.6, YT - 0.06, CZ);
  X.tag(ship, "Судалгааны хөлөг (A хүрээ, эргүүлэг)");
  const ros = K.sculpt("gs-ros", (s) => { s.cyl(0.2, 0.2, 0.04, 0, 0, 0, "#94a3b8", { m: 1 }).cyl(0.2, 0.2, 0.04, 0, 0.34, 0, "#94a3b8", { m: 1 }).cyl(0.06, 0.06, 0.3, 0, 0.04, 0, "#fbbf24");
    for (let q = 0; q < 8; q++) s.cyl(0.035, 0.035, 0.3, Math.cos(q * TAU / 8) * 0.15, 0.04, Math.sin(q * TAU / 8) * 0.15, "#e2e8f0"); }); X.add(ros, CX + 0.4, YT - 0.4, CZ);
      X.tag(ros, "CTD зонд (дамжуурга, температур, гүн) ба лонхнууд");
  const cab = K.rod(0.008, "#0f172a"); X.add(cab, 0, 0, 0);
  const yOf = (z) => YT - HC * Math.sqrt(clamp(z, 0, 1000) / 1000);
  for (const z of [0, 50, 100, 200, 500, 1000]) { const t = K.text(`${z} м`, { h: 0.2, color: "#e2e8f0", bg: "#0f172a" }); t.position.set(CX + 0.95, yOf(z), CZ + 0.2); X.g.add(t); }
  const lC = X.label("", [CX, YT + 0.95, CZ], { cls: "hot" }), lM = X.label("", [CX - 1.05, YT - 0.5, CZ + 0.3]), lTc = X.label("", [CX - 1.05, YT - 1, CZ + 0.3]);
  const bd = G.board(1024, 520, { w: 4.3, at: [0.2, 0.9, -2.5], tilt: -0.08, title: "CTD профиль ба өргөргийн хамаарал" });
  function paint(c, W, H) {
    const g = sstGrid(D, +P.mon - 1), an = P.view === "anom", cv = document.createElement("canvas"); cv.width = 180; cv.height = 90; const x = cv.getContext("2d"), im = x.createImageData(180, 90);
    for (let j = 0; j < 90; j++) for (let i = 0; i < 180; i++) { const k = j * 180 + i, v = g.a[k]; if (!(v === v)) continue;
      const rgb = an ? cmap("div", -clamp((v - g.zm[j]) / 6, -1, 1)) : cmap("temp", clamp((v + 2) / 33, 0, 1));
      im.data[k * 4] = rgb[0]; im.data[k * 4 + 1] = rgb[1]; im.data[k * 4 + 2] = rgb[2]; im.data[k * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, W, H); paintLand(c, D, W, H, "#9a917f");
    if (!an) { c.strokeStyle = "rgba(15,23,42,.55)"; c.lineWidth = W / 900; c.setLineDash([W / 200, W / 300]); for (const iso of [0, 10, 20, 26]) { c.beginPath();
      for (let i = 0; i < 180; i++) for (let j = 0; j < 89; j++) { const a = g.a[j * 180 + i], b = g.a[(j + 1) * 180 + i];
        if (a === a && b === b && (a - iso) * (b - iso) < 0) { const y = (j + 0.5 + (a - iso) / (a - b)) / 90 * H, xx = (i + 0.5) / 180 * W; c.moveTo(xx - 1, y); c.lineTo(xx + 1, y); } } c.stroke(); }
      c.setLineDash([]); }
  }
  function colColor() {
    const p = cur, A = cg.attributes.position, n = A.count; for (let v = 0; v < n; v++) { const y = A.getY(v), z = 1000 * (1 - y) ** 2, t = p.sst === p.sst ? p.f(z)[0] : 4, c = cmap("temp", clamp((t + 2) / 33, 0, 1));
      ccol[v * 3] = G.lin[c[0] | 0]; ccol[v * 3 + 1] = G.lin[c[1] | 0]; ccol[v * 3 + 2] = G.lin[c[2] | 0]; }
    A.needsUpdate = true; cg.attributes.color.needsUpdate = true;
  }
  function upd() {
    const lat = +P.lat, lon = +P.lon, m = +P.mon - 1; cur = prof(lon, lat, m); mk.position.copy(gb.ll(lat, lon, 1.02)); colColor();
    lC.set(cur.sst === cur.sst ? `${latS(lat)}, ${lonS(lon)} · SST ${nf(cur.sst, 1)} °C` : `${latS(lat)}, ${lonS(lon)} · хуурай газар`);
    lM.pos = [CX - 1.05, yOf(cur.mld), CZ + 0.3]; lM.set(`Холимог давхарга ≈ ${nfi(cur.mld)} м`); lTc.pos = [CX + 1.75, yOf(cur.tcz === cur.tcz ? cur.tcz : 600), CZ + 0.3];
    lTc.set(cur.tcz === cur.tcz ? `Термоклин ≈ ${nfi(cur.tcz)} м` : "Термоклин сул"); lM.show(cur.sst === cur.sst && !SM); lTc.show(cur.sst === cur.sst && !SM); bDirty = true;
  }
  function startCast() {
    if (st.cast) return; if (!(cur.sst === cur.sst)) { X.note("Энэ цэг хуурай газар — далай дээр станц сонгоно уу", true); return; } if (st.casts.length >= 30) { X.note("Хамгийн ихдээ 30 станц", true); return; }
    st.cast = { lon: cur.lon, lat: cur.lat, m: cur.m, z: 0 }; X.plotSet(0, []); X.plotSet(1, []); X.note("CTD зонд доош буулгаж байна…"); X.step(1);
  }
  function endCast() {
    const p = cur, s = p.f(0); st.casts.push([p.lon, p.lat, p.m, +p.sst.toFixed(2), +p.mz.toFixed(0), p.tcz === p.tcz ? p.tcz : -1, +s[1].toFixed(2), +s[2].toFixed(2), +p.f(1000)[2].toFixed(2)]);
    X.row([`${latS(p.lat)}, ${lonS(p.lon)}`, String(p.m + 1), nf(p.sst, 1), nfi(p.mz), p.tcz === p.tcz ? nfi(p.tcz) : "сул", nf(s[1], 2), nf(s[2], 2)]);
    X.note(`SST ${nf(p.sst, 1)} °C, холимог давхарга ${nfi(p.mz)} м (ΔT = 0.5 °C), ${p.tcz === p.tcz ? `термоклин ${nfi(p.tcz)} м (${nf(p.grad, 1)} °C/100 м)` : "термоклин сул"}`); st.cast = null; bDirty = true;
      X.step(2);
  }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, p = cur; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    head(c, W, `Станц ${latS(p.lat)}, ${lonS(p.lon)} · ${p.m + 1}-р сар · ${p.sst === p.sst ? `SST ${nf(p.sst, 1)} °C, S ${nf(p.s0, 1)} ‰` : "хуурай газар"}`);
    const A = axes(c, 76, 64, 400, 370, [-2, 32], [-1000, 0], { xl: "Температур, °C", yl: "Гүн, м", ylx: 60, nx: 4 });
    if (p.sst === p.sst) { const pts = []; for (let z = 0; z <= 1000; z += 10) pts.push([p.f(z)[0], -z]); poly(c, pts, A, "#f87171", 3); poly(c, [[-2, -p.mld], [32, -p.mld]], A, "#facc15", 2, [8, 6]); }
    const lat = st.casts.map((r) => [Math.abs(r[1]), r[3], r[2]]), B2 = axes(c, 590, 64, 410, 370, [0, 75], [-2, 32], { xl: "|өргөрөг|, °", yl: "SST, °C", ylx: 48, nx: 5 });
    for (const [a, t, m] of lat) { c.fillStyle = m >= 4 && m <= 8 ? "#fb923c" : "#60a5fa"; c.beginPath(); c.arc(B2.X(a), B2.Y(t), 6, 0, TAU); c.fill(); }
    const f = lat.length >= 3 ? X.linfit(lat.map((q) => [q[0], q[1]])) : null; if (f) poly(c, [[0, f.b], [75, f.b + 75 * f.a]], B2, "#e2e8f0", 2, [8, 6]);
    c.fillStyle = "#94a3b8"; c.font = FNT(15, 600); c.textAlign = "left"; c.textBaseline = "top";
    c.fillText(textFit(c, `Шар тасархай — холимог давхаргын хил · улбар — 5–9-р сар, цэнхэр — бусад сар${f ? ` · налуу ${nf(f.a, 2)} °C/°` : ""}`, W - 40), 20, H - 32); bd.dirty();
  }
  function score() {
    const C = st.casts, ab = C.map((r) => Math.abs(r[1])), c1 = C.length >= 4 && ab.some((a) => a < 20) && ab.some((a) => a >= 30 && a <= 50) && ab.some((a) => a > 55);
    let pair = null; for (const a of C) for (const b of C) if (a !== b && Math.abs(a[1] - b[1]) <= 5 && Math.abs(a[0] - b[0]) <= 8 && Math.abs(a[1]) >= 25 && Math.min(Math.abs(a[2] - b[2]),
      12 - Math.abs(a[2] - b[2])) >= 5) pair = pair || [a, b];
    const c2 = !!pair && Math.abs(pair[0][4] - pair[1][4]) >= 30, f = C.length >= 3 ? X.linfit(C.map((r) => [Math.abs(r[1]), r[3]])) : null, c3 = !!f && f.a < -0.2;
    const c4 = C.some((r) => r[5] > 0 && Math.abs(r[1]) < 45), sub = C.filter((r) => Math.abs(r[1]) >= 15 && Math.abs(r[1]) <= 35), oth = C.filter((r) => Math.abs(r[1]) < 8 || Math.abs(r[1]) > 50);
    const c5 = sub.length && oth.length && Math.max(...sub.map((r) => r[6])) > Math.max(...oth.map((r) => r[6])), c6 = C.some((r) => r[1] > 0) && C.some((r) => r[1] < 0);
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${C.length} станц: халуун (|φ| < 20°), сэрүүн (30–50°), өндөр өргөрөг (> 55°) бүс бүрт (25)<br>` +
      `${ok(c2)} Нэг газарт өвөл ба зун хэмжсэн — холимог давхаргын зузаан ялгаатай (20)${pair ? ` — ${nfi(pair[0][4])} ба ${nfi(pair[1][4])} м` : ""}<br>` +
      `${ok(c3)} SST өргөрөг ихсэхэд буурна (15)${f ? ` — ${nf(f.a, 2)} °C/° (R² = ${nf(f.r2, 2)})` : ""}<br>${ok(c4)} Халуун/сэрүүн бүсэд термоклин тодорхойлсон (15)<br>` +
      `${ok(c5)} Давсжилт субтропикт хамгийн их (ууршилт > хур), экватор ба туйлд бага (15)<br>${ok(c6)} Хоёр хагас бөмбөрцөгт хэмжсэн — улирал эсрэг (10)<br>` +
      "Лавлах: далайн гадаргын T −1.8…30 °C; холимог давхарга халуун бүсэд 20–50 м, өндөр өргөрөгт өвөл 200 м+; гүний ус 1 000 м-т 2–5 °C; дундаж давсжилт ≈ 35 ‰; σ<sub>t</sub> ≈ 22–28 кг/м³.");
    X.step(5);
  }
  const MON = ["1-р сар", "2-р сар", "3-р сар", "4-р сар", "5-р сар", "6-р сар", "7-р сар", "8-р сар", "9-р сар", "10-р сар", "11-р сар", "12-р сар"];
  return {
    title: "Далайн усны температур: гадаргын тархалт, холимог давхарга, термоклин",
    goal: "Бөмбөрцөг дээр <b>далайн гадаргын температур (SST)</b>-ын тархалтыг сараар харж, өргөрөг ба далайн урсгалын нөлөөг (дунджаас хазайлт) таних; CTD зондоор " +
      "<b>гүний профиль</b> хэмжиж <b>холимог давхарга</b>, <b>термоклин</b>-ийг тодорхойлох; давсжилт ба нягтыг тооцож өргөрөг, улирлын ялгааг харьцуулах.",
    kit: ["Далайн гадаргын температурын бөмбөрцөг (изотерм 0, 10, 20, 26 °C)", "Судалгааны хөлөг, CTD зонд (лонхны бүлэгтэй)", "Усны баганын огтлол 0–1 000 м",
      "Профиль ба өргөргийн самбар", "Шугаман төлөвийн тэгшитгэлээр нягт"],
    theory: "<b>SST</b> нь нарны цацрагийн хүрэлтээр өргөрөг ихсэхэд буурна; баруун эргийн <b>дулаан урсгал</b> (Гольфстрим, Куросио) " +
      "ба зүүн эргийн <b>хүйтэн урсгал</b>, апвеллинг (Перу, Калифорни) изотермийг муруйлгана.<br>" +
      "<b>Холимог давхарга</b> — салхи, конвекцоор хутгагдсан жигд температуртай дээд давхарга (ΔT = 0.5 °C шалгуураар); өвөл гүнзгий, зун нимгэн. Доор нь температур огцом буурах <b>термоклин</b>, " +
      "давсжилт өөрчлөгдөх <b>галоклин</b>, нягт өсөх <b>пикноклин</b>.<br>" +
      "<b>Нягт:</b> ρ ≈ ρ₀[1 − α(T − 10) + β(S − 35)], ρ₀ = 1 027 кг/м³, α = 1.7·10⁻⁴ 1/K, β = 7.6·10⁻⁴ 1/‰ (шугаман, сургалтын); σ<sub>t</sub> = ρ − 1 000.<br>" +
      "Сургалтын утга: SST = загварчилсан агаарын T + 1 °C (D.climRaster, ойролцоо); холимог давхарга, термоклины масштаб, гадаргын давсжилт S(φ) — бүдүүвч томьёо.",
    safety: "Хөлөг дээр CTD-г эргүүлгээр буулгахад туслах ажилтан хамгаалалтын дуулга, аврах хантааз өмсөж, кабелийн чангарсан шугамын дагуу зогсохгүй. Давалгаа их үед тавцан дээрх ажлыг зогсооно.",
    steps: ["Бөмбөрцөг дээр дарж (эсвэл өргөрөг, уртрагаар) далай дээр станц сонгоно; сар ба «Дунджаас хазайлт» зураглалаар урсгалыг таниарай.", "«CTD буулгах» — зонд 1 000 м хүрэхэд профиль зурагдана.",
      "Холимог давхарга, термоклины гүнийг хүснэгтээс уншина.", "Халуун, сэрүүн, туйлын бүс ба хоёр хагас бөмбөрцөгт станцууд хийнэ.", "Нэг газарт 1-р ба 7-р сард хэмжиж холимог давхаргыг харьцуулна.",
      "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "lat", n: "Станц: өргөрөг (+ хойд)", u: "°", min: -70, max: 70, step: 1, v: 35 },
      { k: "lon", n: "Станц: уртраг (+ зүүн)", u: "°", min: -180, max: 180, step: 1, v: -45 },
      { k: "mon", n: "Сар", opts: MON.map((n, i) => [i + 1, n]), v: 1 },
      { k: "view", n: "Бөмбөрцгийн зураг", opts: [["sst", "Гадаргын температур"], ["anom", "Өргөргийн дунджаас хазайлт"]], v: "sst" },
    ],
    actions: [{ k: "cast", n: "CTD буулгах", icon: "rec", pri: true }, { k: "new", n: "Шинэ хэмжилтийн цуврал", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "T, °C (улаан) · σt, кг/м³ (цэнхэр)", y: "Гүн, м", type: "line", xr: [-2, 32], yr: [-1000, 0], series: [{ n: "Температур", c: "#dc2626" }, { n: "Нягт σt", c: "#2563eb" }] },
    cols: ["Станц", "Сар", "SST, °C", "Холимог д., м", "Термоклин, м", "S, ‰", "σt"],
    view: K.view(SM ? { w: 13.6, h: 8, target: [0, 2.6, 0.3], dir: [0, 0.4, 1] } : { w: 13.6, h: 7.4, target: [0, 2.6, 0.3], dir: [0, 0.38, 1] }),
    reset() { st.seed = seed0(); st.casts = []; st.cast = null; X.clearRows(); X.result(null); X.plotSet(0, []); X.plotSet(1, []); pKey = ""; refresh(); },
    onParam(k) { if (k === "mon" || k === "view") { refresh(); X.step(k === "mon" ? 4 : 0); } else { upd(); X.step(0); } },
    onAction(k) { if (k === "cast") startCast(); else if (k === "new") { st.seed = seed0(); st.casts = []; st.cast = null; X.clearRows(); upd(); X.note("Шинэ цуврал (seed)"); } else if (k === "chk") score(); },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); const k = 1 - Math.exp(-dt * 4); spin += wrapPi(-Math.PI / 2 - +P.lon * D2R - spin) * k; tl += (clamp(+P.lat * D2R * 0.8 - 0.33, -1.1, 1) - tl) * k; gb.spin.rotation.y = spin;
        gb.tilt.rotation.x = tl;
      const c = st.cast; let z = 0;
      if (c) { const z0 = c.z; c.z = Math.min(1000, c.z + dt * 260); for (let q = Math.ceil(z0 / 10) * 10; q <= c.z; q += 10) { const f = cur.f(q); X.plot(0, f[0], -q); X.plot(1, f[2], -q); } z = c.z;
        if (c.z >= 1000) endCast(); }
      const y = yOf(z) - 0.38; ros.position.y = y; K.seg(cab, [CX + 0.4, YT + 0.95, CZ], [CX + 0.4, y + 0.38, CZ], 0.008);
      if ((bAc += dt) >= 0.12 && bDirty) { bAc = 0; bDirty = false; drawBoard(); }
    },
    read: () => { const p = cur, w = p && p.sst === p.sst, s = w ? p.f(0) : [NaN, NaN, NaN]; return [["Станц", `${latS(+P.lat)}, ${lonS(+P.lon)}`], ["Гадаргын температур", w ? nf(p.sst, 1) : "—", "°C"],
      ["Холимог давхарга", w ? nfi(p.mz) : "—", "м"], ["Термоклин", w && p.tcz === p.tcz ? nfi(p.tcz) : "—", "м"], ["Гадаргын давсжилт", w ? nf(s[1], 2) : "—", "‰"],
      ["Нягт σt (гадарга / 1 000 м)", w ? `${nf(s[2], 2)} / ${nf(p.f(1000)[2], 2)}` : "—", "кг/м³"], ["Зондын гүн", st.cast ? nfi(st.cast.z) : "—", "м"], ["Станцын тоо", String(st.casts.length)]]; },
    busy: () => !!st.cast,
    snap: () => pack({ seed: st.seed, casts: st.casts }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.casts = arrIn(s.casts, 30).filter((r) => r.length >= 9).map((r) => [num(r[0], -180, 180, 0), num(r[1], -90, 90, 0), Math.round(num(r[2], 0, 11, 0)), num(r[3], -2, 40, 0), num(r[4], 0, 1000, 0),
        num(r[5], -1, 1000, -1), num(r[6], 30, 40, 35), num(r[7], 15, 35, 25), num(r[8], 15, 35, 27)]);
      st.cast = null; refresh();
    },
    dispose() {},
  };
  function refresh() { const k = P.mon + "|" + P.view; if (k !== pKey) { pKey = k; gb.repaint(); } upd(); }
};

/* ======================= current — далайн урсгал, хөвүүр, Экман, термохалин эргэлт ======================= */
const wrapL = (x) => ((x + 540) % 360 + 360) % 360 - 180;
const VF = {};
// гадаргын урсгалын хурдны тор (2°): D.W.currents-ийн шугамаас гауссын жингээр (Гольфстрим, Куросио, Агульяс ≈ 1.1 м/с, бусад 0.35, Антарктидын тойрог 0.45 м/с —
// сургалтын утга) + ализе (баруун тийш) ба баруун салхины (зүүн тийш) бүсийн суурь урсгал
function vfield(D) {
  if (VF.u) return VF; const W = 180, H = 90, u = new Float32Array(W * H), v = new Float32Array(W * H), lm = D.landMask(180, 90), segs = [];
  for (const c of D.W.currents) { const sp = /Гольфстрим|Куросио|Агульяс/.test(c.name) ? 1.1 : /Баруун салхины/.test(c.name) ? 0.45 : 0.35; for (let q = 0; q < c.line.length - 1;
    q++) segs.push([c.line[q], c.line[q + 1], sp]); }
  for (let j = 0; j < H; j++) { const lat = 89 - 2 * j, cl = Math.max(0.1, Math.cos(lat * D2R));
    for (let i = 0; i < W; i++) { const k = j * W + i; if (lm[k]) continue; const lon = -179 + 2 * i; let su = 0, sv = 0, sw = 0;
      for (const [a, b, sp] of segs) { const ax = wrapL(a[0] - lon) * cl, ay = a[1] - lat, bx = wrapL(b[0] - lon) * cl, by = b[1] - lat; if (Math.abs(ax) > 60 || Math.abs(bx) > 60) continue;
        const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9, t = clamp(-(ax * dx + ay * dy) / L2, 0, 1), px = ax + t * dx, py = ay + t * dy, d2 = px * px + py * py; if (d2 > 64) continue;
        const w = Math.exp(-d2 / 6.25), L = Math.sqrt(L2); su += w * sp * dx / L; sv += w * sp * dy / L; sw += w; }
      if (sw > 1) { su /= sw; sv /= sw; } const bg = (-0.13 * Math.exp(-((lat / 12) ** 2)) + 0.1 * Math.exp(-(((Math.abs(lat) - 45) / 10) ** 2))) * (1 - Math.min(1, sw));
      u[k] = su + bg; v[k] = sv; } }
  VF.u = u; VF.v = v; VF.lm = lm; return VF;
}
function vAt(F, lon, lat) { const x = (wrapL(lon) + 179) / 2, y = clamp((89 - lat) / 2, 0, 89), i0 = Math.floor(x), j0 = Math.min(88, Math.floor(y)), fx = x - i0, fy = y - j0; let u = 0, v = 0;
  for (const [a, b, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) { const k = (j0 + b) * 180 + ((i0 + a + 180) % 180); u += F.u[k] * w; v += F.v[k] * w;
    } return [u, v]; }
const basinOf = (lon, lat) => (lat < -56 ? "Өмнөд далай" : lon >= 20 && lon <= 125 && lat < 28 ? "Энэтхэгийн далай" : (lon > -100 && lon < 20 && lat > 8) || (lon > -68 && lon < 20) ? "Атлантын далай" : "Номхон далай");
// «дэлхийн дамжуулагч тууз» — бүдүүвч зам (гадаргын дулаан ба гүний хүйтэн салаа)
const BELT_S = [[-150, -5], [-170, 2], [150, 2], [125, -4], [100, -10], [70, -18], [40, -30], [18, -37], [0, -25], [-25, -10], [-40, 2], [-60, 12], [-80, 22], [-75, 33], [-55, 41], [-35, 50], [-15, 58], [0, 65],
  [-15, 67], [-30, 62]];
const BELT_D = [[-30, 62], [-45, 50], [-50, 30], [-35, 5], [-25, -20], [-15, -42], [10, -52], [50, -52], [90, -50], [130, -52], [170, -55], [-150, -52], [-120, -40], [-135, -20], [-150, -5]];
const densify = (P) => { const o = []; for (let q = 0; q < P.length - 1; q++) { const g = GK.gcPath(P[q], P[q + 1], 10); o.push(...(q ? g.slice(1) : g)); } return o; };
M.current = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, R0 = 2.3, AT = [-2.9, 2.95, -0.7], EK = [4.6, 0, 0.7], RHOA = 1.225, CD = 1.3e-3, OM = 7.292e-5, AV = 0.02, F0 = 0.1, FC = 0.2, QMAX = 20;
  const st = { seed: seed0(), bu: [], ek: [], th: [], off: false, drift: null };
  let spin = 0, tl = 0, bAc = 1, bDirty = true, trk = null, cAc = 0, ekv = null, amoc = 0;
  const F = vfield(D), CL = D.W.currents.map((c) => { const p = densify(c.line.map((q) => [q[0], q[1]])); let s = [0]; for (let q = 1; q < p.length; q++) s.push(s[q - 1] + hav(p[q - 1], p[q]));
    return { p, s, warm: c.warm, L: s[s.length - 1] }; });
  const BS = densify(BELT_S), BD = densify(BELT_D);
  const gb = G.globe({ r: R0, at: AT, tilt: 0, grid: true, paint: (c, W, H) => paint(c, W, H), tag: "Дэлхийн бөмбөрцөг — далайн урсгал; дарж хөвүүр хаях цэгийг сонгоно" }); stand(K, R0, AT);
  X.tag(gb.mesh, "Дэлхийн бөмбөрцөг — дарж хөвүүр хаях цэгийг сонгоно", () => { const q = pickLL(G, gb); if (!q) return; X.setParam("lat", clamp(Math.round(q[1]), -65, 65));
    X.setParam("lon", clamp(Math.round(q[0]), -180, 180)); upd(); X.step(0); });
  const LLV = (lat, lon, rr, out) => { const f = lat * D2R, l = lon * D2R, R = R0 * rr; return out.set(R * Math.cos(f) * Math.cos(l), R * Math.sin(f), -R * Math.cos(f) * Math.sin(l)); }, _v = new T.Vector3();
  function paint(c, W, H) {
    c.fillStyle = "#1c4f86"; c.fillRect(0, 0, W, H); paintLand(c, D, W, H, "#8f9c74"); const s = W / 2048;
    if (P.lay === "thc") { for (const [p, col, dsh] of [[BS, "rgba(248,113,113,.95)", 0], [BD, "rgba(96,165,250,.95)", 1]]) { c.strokeStyle = col; c.lineWidth = 9 * s; c.setLineDash(dsh ? [22 * s, 12 * s] : []);
      c.beginPath(); lineLL(c, p, W, H); c.stroke(); } c.setLineDash([]); return; }
    for (const q of CL) { c.strokeStyle = q.warm ? "rgba(239,68,68,.9)" : "rgba(56,189,248,.95)"; c.lineWidth = 7 * s; c.beginPath(); lineLL(c, q.p, W, H); c.stroke();
      const n = q.p.length, a = q.p[n - 2], b = q.p[n - 1], x1 = (b[0] + 180) / 360 * W, y1 = (90 - b[1]) / 180 * H, an = Math.atan2(-(b[1] - a[1]), wrapL(b[0] - a[0])); c.fillStyle = c.strokeStyle; c.beginPath();
      c.moveTo(x1 + Math.cos(an) * 16 * s, y1 + Math.sin(an) * 16 * s); c.lineTo(x1 + Math.cos(an + 2.5) * 16 * s, y1 + Math.sin(an + 2.5) * 16 * s);
        c.lineTo(x1 + Math.cos(an - 2.5) * 16 * s, y1 + Math.sin(an - 2.5) * 16 * s); c.fill(); }
  }
  // урсгалын бөөмс (бөмбөрцгийн spin-ий хүүхэд): гадаргын урсгал эсвэл туузан дамжуулга
  const NP = G.low ? 220 : 420, PT = G.parts(NP, { size: G.low ? 0.08 : 0.065, parent: gb.spin }), ps = new Float32Array(NP), pc = new Int16Array(NP), RP = rx(4401);
  for (let q = 0; q < NP; q++) { pc[q] = q % CL.length; ps[q] = RP() * CL[pc[q]].L; PT.col(q, CL[pc[q]].warm ? "#fecaca" : "#e0f2fe"); }
  const BL = [BS, BD].map((p) => { const s = [0]; for (let q = 1; q < p.length; q++) s.push(s[q - 1] + hav(p[q - 1], p[q])); return { p, s, L: s[s.length - 1] }; });
  const at = (C, s) => { let lo = 0, hi = C.s.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (C.s[m] <= s) lo = m; else hi = m;
    } const t = (s - C.s[lo]) / ((C.s[hi] - C.s[lo]) || 1), a = C.p[lo], b = C.p[hi];
    return [a[0] + wrapL(b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const buoy = gb.marker(0, 0, "#facc15", R0 * 0.04); X.tag(buoy, "Хөвүүр (GPS дамжуулагчтай дрифтер)"); const rel = gb.marker(0, 0, "#f43f5e", R0 * 0.03);
  const TRC = ["#facc15", "#f472b6", "#a3e635", "#fb923c", "#c084fc"], trs = TRC.map((c) => K.trace(370, c, R0 * 0.006, { parent: gb.spin }));
  // Экманы спираль: усны багана, салхины сум, гүнээр эргэх урсгалын сумнууд, нийт шилжилт
  const box = X.box(1.9, 2.5, 1.9, K.own("#60a5fa", { op: 0.24, r: 0.1 })); X.add(box, EK[0], 0.02, EK[2]); X.add(K.sculpt("gs-ekb", (s) => s.box(2.1, 0.08, 2.1, 0, 0, 0, "#1e3a8a")), EK[0], 0, EK[2]);
    X.tag(box, "Экманы давхаргын загвар — салхинаас гүн рүү эргэх урсгал");
  const ekA = Array.from({ length: 6 }, (_, k) => G.arrow([0, 0, 0], [0, 0, 0.1], k ? "#0284c7" : "#0369a1", 0.045)), ekW = G.arrow([0, 0, 0], [0, 0, 0.1], "#f8fafc", 0.06), ekT = G.arrow([0, 0, 0], [0, 0, 0.1],
    "#facc15", 0.07);
  const lW = X.label("Салхи", [EK[0] - 0.9, 3.1, EK[2]]), lE = X.label("", [EK[0], 0.3, EK[2] + 1.3], { cls: "hot" }), lQ = X.label("", [AT[0], AT[1] + R0 + 0.45, AT[2]], { cls: "hot" });
  const bd = G.board(1024, 560, { w: 4.6, at: [1.5, 0.95, -2.8], tilt: -0.08, title: "Урсгалын зураг ба хөвүүрийн зам" });
  const qOf = (fw) => { const Fv = F0 + fw; if (st.off) return Fv < 0.5 * FC ? (st.off = false, QMAX * (1 + Math.sqrt(1 - Fv / FC)) / 2) : 0; if (Fv > FC) { st.off = true; return 0;
    } return QMAX * (1 + Math.sqrt(1 - Fv / FC)) / 2; };
  function ekman() {
    const lat = +P.lat, s = lat >= 0 ? 1 : -1, f = 2 * OM * Math.sin(lat * D2R), U = +P.U, tau = RHOA * CD * U * U, Mt = Math.abs(f) > 1e-6 ? tau / (1025 * Math.abs(f)) : Infinity;
    const De = Math.abs(f) > 1e-6 ? Math.PI * Math.sqrt(2 * AV / Math.abs(f)) : Infinity, v0 = Math.abs(f) > 1e-6 ? tau / (1025 * Math.sqrt(AV * Math.abs(f))) : Infinity;
    ekv = { lat, f, tau, Mt, De, v0 }; const cx = EK[0], cz = EK[2], Lw = 0.35 + U / 25 * 0.6; ekW.set([cx - Lw, 2.85, cz], [cx + Lw, 2.85, cz]);
    for (let k = 0; k < 6; k++) { const th = s * (Math.PI / 4 + k * Math.PI / 5), L = 0.95 * Math.exp(-k * Math.PI / 5) * Math.min(1, 0.45 + U / 20), y = 2.4 - k * 0.42;
      ekA[k].set([cx, y, cz], [cx + L * Math.cos(th), y, cz + L * Math.sin(th)]); ekA[k].g.visible = Math.abs(lat) >= 3; }
    ekT.set([cx, 1.25, cz], [cx, 1.25, cz + s * Math.min(1.1, 0.35 + Mt / 6)]); ekT.g.visible = Math.abs(lat) >= 3;
    lE.set(Math.abs(lat) < 3 ? "Экваторт f ≈ 0 — Экманы онол хүчингүй" : `Экманы шилжилт ${nf(Mt, 2)} м²/с · ${s > 0 ? "баруун" : "зүүн"} тийш 90°`);
  }
  function upd() { const lat = +P.lat, lon = +P.lon; rel.position.copy(gb.ll(lat, lon, 1.02)); ekman(); amoc = qOf(+P.fw);
    lQ.set(P.lay === "thc" ? `AMOC ≈ ${nf(amoc, 1)} Sv${st.off ? " (зогссон)" : ""}` : `Хаях цэг: ${latS(lat)}, ${lonS(lon)}`); bDirty = true; }
  function drift(lon, lat) {
    const R = rx(hash(st.seed, "bu", st.bu.length + 1)), k = 86.4 / 111.2, pts = [[lon, lat]]; let x = lon, y = lat, strand = 0, dist = 0, turn = 0, hd = null, vs = 0;
    for (let d = 1; d <= 730; d++) { let [u, v] = vAt(F, x, y); u += R.g() * 0.06; v += R.g() * 0.06; const sp = Math.hypot(u, v); vs += sp; let ok2 = false, nx = x, ny = y;
      for (const rot of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) { const cu = u * Math.cos(rot) - v * Math.sin(rot), cv = u * Math.sin(rot) + v * Math.cos(rot);
        nx = wrapL(x + cu * k / Math.max(0.2, Math.cos(y * D2R))); ny = clamp(y + cv * k, -78, 85); if (!D.W.isLand(nx, ny)) { ok2 = true; break; } }
      if (!ok2) { strand = d; break; } dist += hav([x, y], [nx, ny]); x = nx; y = ny; if (d % 2 === 0) pts.push([+x.toFixed(2), +y.toFixed(2)]);
      if (d % 10 === 0) { const p0 = pts[Math.max(0, pts.length - 6)], h = Math.atan2(y - p0[1], wrapL(x - p0[0]) * Math.cos(y * D2R)); if (hd !== null) turn += wrapPi(h - hd); hd = h; } }
    const days = strand || 730; return { pts, days, dist, sp: vs / days * 100, net: hav([lon, lat], [x, y]), turn: turn * R2D, strand: !!strand, end: [x, y] };
  }
  function release() {
    if (st.drift) return; const lon = +P.lon, lat = +P.lat; if (D.W.isLand(lon, lat)) { X.note("Хаях цэг хуурай газар дээр байна — далай сонгоно уу", true); return; }
    if (P.lay !== "surf") { X.setParam("lay", "surf"); gb.repaint(); } const r = drift(lon, lat); trk = trs[st.bu.length % TRC.length]; st.drift = { r, t: 0 }; X.note("Хөвүүр урсгалаар хөвж байна…"); X.step(0);
  }
  function endDrift() {
    const r = st.drift.r, lon = r.pts[0][0], lat = r.pts[0][1], rot = Math.abs(r.turn) < 200 ? 0 : r.turn > 0 ? 1 : -1, rs = rot === 0 ? "тодорхойгүй" : rot > 0 ? "цагийн зүүний эсрэг" : "цагийн зүүгээр";
    st.bu.push([lon, lat, r.days, +r.dist.toFixed(0), +r.sp.toFixed(1), rot, r.strand ? 1 : 0, r.pts.length > 1 ? +r.end[0].toFixed(1) : lon, +r.end[1].toFixed(1)]); if (st.bu.length > 20) st.bu.shift();
    X.row(["Хөвүүр", `${latS(lat)}, ${lonS(lon)} · ${basinOf(lon, lat)}`, `${r.days} хоног · ${nfi(r.dist)} км`, `${nf(r.sp, 1)} см/с`, `${rs}${r.strand ? " · эрэгт гарсан" : ""}`]);
    X.note(`Хөвүүр ${r.days} хоногт ${nfi(r.dist)} км замнаж, дунджаар ${nf(r.sp, 1)} см/с; эргэлт ${rs}`); st.drift = null; bDirty = true; X.step(1);
  }
  function setTrack(tr, pts, n) { const a = []; for (let q = 0; q < Math.min(n, pts.length); q++) a.push(LLV(pts[q][1], pts[q][0], 1.008, new T.Vector3()));
    while (a.length < 2) a.push(a[0] ? a[0].clone() : new T.Vector3()); tr.set(a); }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    head(c, W, P.lay === "thc" ? `Термохалин эргэлт: F = ${nf(F0 + +P.fw, 2)} Sv → AMOC ${nf(amoc, 1)} Sv${st.off ? " — ЗОГССОН" : ""}` : `Хөвүүр: ${st.bu.length} · урсгал 18 (улаан — дулаан, цэнхэр — хүйтэн)`);
    const x0 = 16, y0 = 54, mw = W - 32, mh = mw / 2 > H - 110 ? H - 110 : mw / 2, mw2 = mh * 2, ox = (W - mw2) / 2; c.fillStyle = "#1c4f86"; c.fillRect(ox, y0, mw2, mh);
    c.save(); c.translate(ox, y0); paintLand(c, D, mw2, mh, "#8f9c74"); for (const q of CL) { c.strokeStyle = q.warm ? "#ef4444" : "#38bdf8"; c.lineWidth = 3; c.beginPath(); lineLL(c, q.p, mw2, mh); c.stroke(); }
    if (P.lay === "thc") for (const [p, col] of [[BS, "#f87171"], [BD, "#60a5fa"]]) { c.strokeStyle = col; c.lineWidth = 5; c.setLineDash(col === "#60a5fa" ? [12, 8] : []); c.beginPath(); lineLL(c, p, mw2, mh);
      c.stroke(); c.setLineDash([]); }
    st.bu.forEach((b, n) => { const x = (b[0] + 180) / 360 * mw2, y = (90 - b[1]) / 180 * mh, e = [(b[7] + 180) / 360 * mw2, (90 - b[8]) / 180 * mh]; c.fillStyle = TRC[n % TRC.length];
      c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); c.strokeStyle = TRC[n % TRC.length]; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(x, y); c.lineTo(e[0], e[1]); c.stroke(); c.setLineDash([]); });
    c.restore(); const e = ekv; c.fillStyle = "#cbd5e1"; c.font = FNT(19, 700); c.textAlign = "left"; c.textBaseline = "top";
    c.fillText(textFit(c, e && Math.abs(e.lat) >= 3 ? `Экман (${latS(e.lat)}, U = ${P.U} м/с): τ = ${nf(e.tau, 3)} Н/м², M = ${nf(e.Mt,
      2)} м²/с, гүн πD ≈ ${nfi(e.De)} м` : "Экман: экваторт Кориолисын параметр f ≈ 0", W - 32), 16, y0 + mh + 12); bd.dirty();
  }
  function plotTh() { X.plotSet(0, st.th.map((r) => [r[0], r[1]]).sort((a, b) => a[0] - b[0])); const th = []; for (let f = 0; f <= FC - F0 + 1e-9;
    f += 0.01) th.push([+f.toFixed(2), QMAX * (1 + Math.sqrt(Math.max(0, 1 - (F0 + f) / FC))) / 2]); X.plotSet(1, th); }
  function score() {
    const U2 = st.bu, bs = new Set(U2.map((b) => basinOf(b[0], b[1]))), c1 = U2.length >= 3 && bs.size >= 2;
    const nh = U2.some((b) => b[1] >= 12 && b[1] <= 42 && b[5] === -1), sh = U2.some((b) => b[1] <= -12 && b[1] >= -42 && b[5] === 1), c2 = nh && sh;
    const fast = U2.some((b) => b[4] >= 40), slow = U2.some((b) => b[4] <= 20), c3 = fast && slow, c4 = st.ek.length >= 2 && new Set(st.ek.map((r) => r[0] + "|" + r[1])).size >= 2;
    const c5 = st.th.length >= 3 && st.th.some((r) => r[2]), c6 = st.ek.some((r) => r[0] > 3) && st.ek.some((r) => r[0] < -3);
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0) + (c6 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${U2.length} хөвүүр, ${bs.size} далайд (≥ 3 хөвүүр, ≥ 2 далай; 20)<br>` +
      `${ok(c2)} Субтропикийн эргүүлэг: хойд хагаст цагийн зүүгээр, өмнөд хагаст эсрэг (20)<br>${ok(c3)} Хурдан (≥ 40 см/с, баруун эргийн урсгал) ба удаан (≤ 20 см/с, эргүүлгийн төв) замыг харьцуулсан (15)<br>` +
      `${ok(c4)} Экманы шилжилтийг өөр өргөрөг/салхинд тооцсон (15)<br>${ok(c5)} Цэнгэг усны нөлөөг ≥ 3 утгаар, AMOC зогсохыг оролцуулан бүртгэсэн (20)<br>` +
      `${ok(c6)} Экманы шилжилт хойд хагаст баруун, өмнөд хагаст зүүн тийш (10)<br>` +
      "Лавлах: Гольфстрим 1–2 м/с, эргүүлгийн төв < 0.1 м/с; Экманы шилжилт салхинаас 90° (х.х. баруун); AMOC ≈ 17 Sv (1 Sv = 10⁶ м³/с); туузан дамжуулгын нэг эргэлт ≈ 1 000 жил.");
    X.step(5);
  }
  return {
    title: "Далайн урсгал: дулаан ба хүйтэн урсгал, эргүүлэг, Экман, термохалин эргэлт",
    goal: "Бөмбөрцөг дээр <b>дулаан, хүйтэн урсгал</b>-ыг мөрдөж, <b>хөвүүр</b> хаяж замыг нь хэмжин субтропикийн <b>эргүүлэг (gyre)</b>-ийн чиглэл, баруун эргийн урсгалын хурдыг тодорхойлох; " +
      "салхины урсгалын <b>Экманы спираль ба шилжилт</b>-ийг тооцох; <b>термохалин эргэлт</b> («дэлхийн дамжуулагч тууз») цэнгэг усны нөлөөгөөр сулрахыг загварчлах.",
    kit: ["Дэлхийн бөмбөрцөг: 18 урсгал (улаан — дулаан, цэнхэр — хүйтэн)", "GPS хөвүүр (дрифтер), замын шугам", "Экманы давхаргын загвар (салхи, спираль, шилжилт)",
      "Туузан дамжуулгын зам, Стоммелийн хайрцгийн загвар", "Урсгалын газрын зургийн самбар"],
    theory: "<b>Салхины урсгал:</b> ализе ба баруун салхи, Кориолисын хүч, эх газрын хаалтаар субтропикийн <b>эргүүлэг</b> үүснэ — хойд хагаст цагийн зүүгээр, өмнөд хагаст эсрэг; баруун эрэгт нарийн, хурдан, " +
      "дулаан (Гольфстрим, Куросио), зүүн эрэгт өргөн, удаан, хүйтэн (Канар, Калифорни, Перу).<br>" +
      "<b>Экман:</b> τ = ρ<sub>агаар</sub>C<sub>D</sub>U², f = 2Ω sin φ; гадаргын урсгал салхинаас 45°, гүн рүү эргэж суларна; " +
      "нийт шилжилт M = τ/(ρf) салхинаас 90° (х.х. баруун тийш) — эргийн апвеллинг. D = √(2A<sub>v</sub>/|f|), A<sub>v</sub> = 0.02 м²/с (сургалтын).<br>" +
      "<b>Термохалин эргэлт:</b> Хойд Атлантад хүйтэн, давслаг ус живж гүний урсгал болно. <b>Стоммелийн загвар:</b> q = q<sub>max</sub>(1 + √(1 − F/F<sub>c</sub>))/2; F > F<sub>c</sub> үед эргэлт зогсоно, " +
      "буцаж сэргэхэд F &lt; 0.5F<sub>c</sub> хэрэгтэй (гистерезис). Сургалтын утга: F₀ = 0.1, F<sub>c</sub> = 0.2 Sv, q<sub>max</sub> = 20 Sv; хурдны тор — D.W.currents-ээс бүдүүвч.",
    safety: "Хөлөг дээрээс хөвүүр хаяхдаа аврах хантааз өмсөж, тавцангийн хашлагаас бүү тонгой; хөвүүрийн батарей, GPS-ийг усны хамгаалалттай эсэхийг шалгана.",
    steps: ["Бөмбөрцөг дээр дарж (эсвэл гулсуураар) хаях цэгийг сонгоод «Хөвүүр хаях».", "Хойд ба өмнөд хагасын субтропикт (15–40°) хөвүүр хаяж эргэлтийн чиглэлийг харьцуулна.",
      "Баруун эргийн урсгал (Гольфстрим, Куросио) ба эргүүлгийн төвийн хурдыг харьцуулна.", "Өргөрөг, салхины хурдыг өөрчилж «Экман бүртгэх».",
      "«Термохалин эргэлт» давхаргад цэнгэг усны урсгалыг нэмж «Эргэлт бүртгэх» — зогсох босгыг олно.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "lay", n: "Давхарга", opts: [["surf", "Гадаргын урсгал"], ["thc", "Термохалин эргэлт (тууз)"]], v: "surf" },
      { k: "lat", n: "Хаях цэг / Экман: өргөрөг", u: "°", min: -65, max: 65, step: 1, v: 28 },
      { k: "lon", n: "Хаях цэг: уртраг", u: "°", min: -180, max: 180, step: 1, v: -45 },
      { k: "U", n: "Салхины хурд (10 м)", u: "м/с", min: 2, max: 25, step: 1, v: 8 },
      { k: "fw", n: "Хойд Атлантын цэнгэг усны нэмэлт", u: "Sv", min: 0, max: 0.3, step: 0.02, v: 0 },
    ],
    actions: [{ k: "buoy", n: "Хөвүүр хаях", icon: "rec", pri: true }, { k: "ek", n: "Экман бүртгэх", icon: "plus" }, { k: "th", n: "Эргэлт бүртгэх", icon: "repeat" },
      { k: "new", n: "Шинэ цуврал", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Цэнгэг усны нэмэлт, Sv", y: "AMOC, Sv", type: "both", xr: [0, 0.3], yr: [0, 21], series: [{ n: "Бүртгэсэн", c: "#dc2626" }, { n: "Тогтвортой салаа", c: "#2563eb" }] },
    cols: ["Хэмжилт", "Байршил / нөхцөл", "Утга 1", "Утга 2", "Утга 3"],
    view: K.view(SM ? { w: 13.4, h: 8, target: [0.6, 2.6, 0], dir: [0, 0.45, 1] } : { w: 15, h: 7.4, target: [0.8, 2.6, 0], dir: [0, 0.42, 1] }),
    reset() { st.seed = seed0(); Object.assign(st, { bu: [], ek: [], th: [], off: false, drift: null }); trs.forEach((t) => setTrack(t, [], 0)); X.clearRows(); X.result(null); plotTh(); gb.repaint(); upd(); },
    onParam(k) { if (k === "lay") { gb.repaint(); upd(); if (P.lay === "thc") X.step(4); } else { upd(); X.step(k === "U" ? 3 : k === "fw" ? 4 : 0); } },
    onAction(k) {
      if (k === "buoy") release();
      else if (k === "ek") { const e = ekv; if (Math.abs(e.lat) < 3) { X.note("Экваторт (|φ| < 3°) Экманы онол хэрэглэгдэхгүй", true); return; }
        st.ek.push([e.lat, +P.U, +e.tau.toFixed(4), +e.Mt.toFixed(3), +e.De.toFixed(0)]); if (st.ek.length > 30) st.ek.shift();
        X.row(["Экман", `${latS(e.lat)}, U = ${P.U} м/с`, `τ = ${nf(e.tau, 3)} Н/м²`, `M = ${nf(e.Mt, 2)} м²/с`, `${e.lat > 0 ? "баруун" : "зүүн"} тийш · гүн ${nfi(e.De)} м`]); X.step(3); }
      else if (k === "th") { if (P.lay !== "thc") { X.setParam("lay", "thc"); gb.repaint(); } const q = qOf(+P.fw); amoc = q; st.th.push([+P.fw, +q.toFixed(2), st.off ? 1 : 0]);
        if (st.th.length > 30) st.th.shift(); plotTh();
        X.row(["Термохалин", `F = ${nf(F0 + +P.fw, 2)} Sv`, `AMOC ${nf(q, 1)} Sv`, st.off ? "зогссон" : "идэвхтэй", st.off ? "Европын хойд хэсэг хүйтэрнэ" : "дулаан урсгал хойш"]); upd(); X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.bu = []; st.drift = null; trs.forEach((t) => setTrack(t, [], 0)); bDirty = true; X.note("Шинэ цуврал (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); const kk = 1 - Math.exp(-dt * 3), lon0 = P.lay === "thc" ? -30 : +P.lon, lat0 = P.lay === "thc" ? 25 : +P.lat;
      spin += wrapPi(-Math.PI / 2 - lon0 * D2R - spin) * kk; tl += (clamp(lat0 * D2R * 0.7 - 0.3, -1, 0.9) - tl) * kk; gb.spin.rotation.y = spin; gb.tilt.rotation.x = tl;
      const thc = P.lay === "thc", vq = thc ? amoc / 17 : 1;
      for (let q = 0; q < NP; q++) { if (thc) { const C = BL[q % 2]; ps[q] = (ps[q] + dt * 1500 * vq) % C.L; const p = at(C, ps[q]); LLV(p[1], p[0], q % 2 ? 1.006 : 1.014, _v); PT.col(q, q % 2 ? "#93c5fd" : "#fca5a5"); }
        else { const C = CL[pc[q]]; ps[q] = (ps[q] + dt * 700) % C.L; const p = at(C, ps[q]); LLV(p[1], p[0], 1.012, _v); PT.col(q, C.warm ? "#fecaca" : "#e0f2fe"); } PT.set(q, _v.x, _v.y, _v.z); }
      PT.flush(); const d = st.drift;
      if (d) { d.t += dt * 110; const n = Math.min(d.r.pts.length, Math.floor(d.t / 2) + 1), p = d.r.pts[n - 1]; buoy.position.copy(LLV(p[1], p[0], 1.02, _v)); if ((cAc += dt) > 0.1) { cAc = 0;
        setTrack(trk, d.r.pts, n); }
        if (n >= d.r.pts.length) { setTrack(trk, d.r.pts, n); endDrift(); } }
      if ((bAc += dt) >= 0.15 && bDirty) { bAc = 0; bDirty = false; drawBoard(); }
    },
    read: () => { const e = ekv, b = st.bu[st.bu.length - 1], w = e && Math.abs(e.lat) >= 3; return [["Хаях цэг", `${latS(+P.lat)}, ${lonS(+P.lon)}`], ["Сүүлийн хөвүүр: зам", b ? nfi(b[3]) : "—", "км"],
      ["Сүүлийн хөвүүр: дундаж хурд", b ? nf(b[4], 1) : "—", "см/с"], ["Салхины үрэлт τ", nf(e?.tau, 3), "Н/м²"], ["Экманы шилжилт", w ? nf(e.Mt, 2) : "—", "м²/с"],
      ["Экманы гүн πD", w ? nfi(e.De) : "—", "м"], ["AMOC (Стоммел)", nf(amoc, 1), "Sv"], ["Хөвүүрийн тоо", String(st.bu.length)]]; },
    busy: () => !!st.drift,
    snap: () => pack({ seed: st.seed, bu: st.bu, ek: st.ek, th: st.th, off: st.off }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.off = !!s.off; st.drift = null;
      st.bu = arrIn(s.bu, 20).filter((r) => r.length >= 9).map((r) => [num(r[0], -180, 180, 0), num(r[1], -90, 90, 0), Math.round(num(r[2], 0, 730, 0)), num(r[3], 0, 1e5, 0), num(r[4], 0, 500, 0),
        Math.round(num(r[5], -1, 1, 0)), r[6] ? 1 : 0, num(r[7], -180, 180, 0), num(r[8], -90, 90, 0)]);
      st.ek = arrIn(s.ek, 30).filter((r) => r.length >= 5).map((r) => [num(r[0], -90, 90, 0), num(r[1], 0, 50, 0), num(r[2], 0, 10, 0), num(r[3], 0, 1e3, 0), num(r[4], 0, 1e4, 0)]);
      st.th = arrIn(s.th, 30).filter((r) => r.length >= 3).map((r) => [num(r[0], 0, 0.3, 0), num(r[1], 0, 30, 0), r[2] ? 1 : 0]);
      plotTh(); gb.repaint(); upd(); bDirty = true;
    },
    dispose() {},
  };
};

/* ======================= tide — түрлэг, татралт ======================= */
// тэнцвэрийн түрлэг: η = k·(a/r)³·[(3/4)cos²φ cos²δ cos2H + (3/4)sin2φ sin2δ cosH] (хагас өдрийн + өдрийн хэсэг), k: Сар 0.357 м, Нар 0.164 м
const SYN = 29.5306, TROP = 27.3217, ANOM = 27.5546;
M.tide = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, EA = [-3.4, 2.4, -0.7], RE = 1.05, RM = 2.75, HX = 3.6, HZ = 0.5, Y0 = 1.05, SC = 0.36;
  const LOC = { semi: ["Атлантын эрэг (хоёр түрлэгтэй)", 1, 0.25], mixed: ["Номхон далайн эрэг (холимог)", 1, 1.5], diur: ["Хаалттай булан (өдөрт нэг)", 0.22, 2.6] };
  const st = { seed: seed0(), t: 0, run: true, rd: [], ext: [], mk: [], locs: [] };
  let tru = { G: 4, tau: 30, E0: 0, pd: 0, pa: 0 }, hist = [], acc = 0, bAc = 1, bDirty = true, cur = { h: 0 }, pq = [];
  function mkTrue() { const R = rx(hash(st.seed, "tide")); tru = { G: 3 + R() * 3.5, tau: 18 + R() * 30, E0: R() * 360, pd: R() * TAU, pa: R() * TAU }; }
  const elong = (t) => (tru.E0 + 360 * t / (SYN * 24)) % 360, decM = (t) => +P.decl * Math.sin(TAU * t / (TROP * 24) + tru.pd), rF = (t) => (1 / (1 - 0.0549 * Math.cos(TAU * t / (ANOM * 24) + tru.pa))) ** 3;
  function eta(t) { // [хагас өдрийн, өдрийн] тэнцвэрийн түвшин, м
    const f = +P.lat * D2R, Hs = (15 * (t % 24) - 180) * D2R, Hm = Hs - elong(t) * D2R, dm = decM(t) * D2R, c2 = Math.cos(f) ** 2, s2 = Math.sin(2 * f);
    const m = 0.357 * rF(t), s = 0.164; return [0.75 * c2 * (m * Math.cos(dm) ** 2 * Math.cos(2 * Hm) + s * Math.cos(2 * Hs)), 0.75 * s2 * m * Math.sin(2 * dm) * Math.cos(Hm)]; }
  function level(t) { const L = LOC[P.loc] || LOC.semi, a = eta(t - tru.tau), b = eta(t - tru.tau * 0.6); return tru.G * (L[1] * a[0] + L[2] * 0.5 * b[1]); }
  const phaseName = (e) => (e < 22 || e > 338 ? "Шинэ сар" : e < 68 ? "Шинэ сарын хавирга" : e < 112 ? "Эхний хагас" : e < 158 ? "Тэргэл дөхөж"
    : e < 202 ? "Тэргэл сар" : e < 248 ? "Тэргэлээс хойш" : e < 292 ? "Сүүлийн хагас" : "Хуучин сарын хавирга");
  // 3D: Дэлхий (бөмбөрцөг) + усан бүрхүүлийн товгор (томруулсан), Сар, Нар; боомт: түрлэг хэмжигч шон, ус, эрэг, завь
  const gb = G.globe({ r: RE, at: EA, tilt: 0, grid: true, paint: (c, W, H) => { c.fillStyle = "#1d4f8f"; c.fillRect(0, 0, W, H); paintLand(c, D, W, H, "#7f9363"); }, tag: "Дэлхий — эргэлт" });
  const env = new T.Mesh(new T.SphereGeometry(RE * 1.07, 48, 32), K.own("#38bdf8", { op: 0.28, r: 0.2 })); env.position.set(...EA); X.g.add(env); X.tag(env, "Түрлэгийн товгор (усан бүрхүүл, ≈ 10⁵ дахин томруулсан)");
  const moon = new T.Mesh(K.ballGeo(), X.mat("#cbd5e1", { r: 0.9 })); moon.scale.setScalar(0.3); X.g.add(moon); X.tag(moon, "Сар — таталцал Нарнаас 2.2 дахин их түрлэг үүсгэнэ (M/r³)");
  const sunM = new T.Mesh(K.ballGeo(), K.own("#fff3b0", { e: "#ffc933", ei: 2.2 })); sunM.scale.setScalar(0.55); sunM.position.set(EA[0] - 3.4, EA[1] + 0.9, EA[2] - 0.6); X.g.add(sunM);
    X.tag(sunM, "Нар (зай, хэмжээ масштабгүй)");
  const orb = K.trace(97, "#64748b", 0.008); { const a = []; for (let q = 0; q <= 96; q++) { const e = q / 96 * TAU; a.push(new T.Vector3(EA[0] - RM * Math.cos(e), EA[1], EA[2] + RM * Math.sin(e))); } orb.set(a); }
  const stM = gb.marker(0, 0, "#f43f5e", RE * 0.07); X.tag(stM, "Түрлэг хэмжих боомт");
  const sunA = G.arrow([EA[0] - 2.4, EA[1] + 0.6, EA[2] - 0.4], [EA[0] - 1.5, EA[1] + 0.3, EA[2] - 0.2], "#fbbf24", 0.03);
  const wall = K.sculpt("gs-pier", (s) => s.box(3.6, 1.5, 0.5, 0, 0, -1.3, "#78716c").box(0.9, 1.6, 2.4, 1.35, 0, -0.3, "#57534e").box(4.2, 0.3, 3.2, 0, 0, 0, "#c2a878"));
  X.add(wall, HX, 0, HZ); X.tag(wall, "Боомтын далан ба цутгамал хана");
  const staff = K.sculpt("gs-staff", (s) => { for (let q = 0; q < 12; q++) s.box(0.12, SC / 2, 0.03, 0, 0.2 + q * SC / 2, 0, q % 2 ? "#f8fafc" : "#dc2626"); s.box(0.03, 2.4, 0.03, -0.08, 0.2, -0.02, "#334155"); });
  X.add(staff, HX + 0.7, 0, HZ - 0.95); X.tag(staff, "Түрлэгийн хэмжих шон (1 хэрчим = 0.5 м)");
  const beach = X.box(1.8, 0.08, 2.6, "#d6bf8f"); beach.rotation.z = -0.42; X.add(beach, HX - 1.2, 0.62, HZ + 0.1); X.tag(beach, "Түрлэгийн бүс (литораль) — татралтаар ил гарна");
  const sea = G.water(4.1, 3.1, Y0, { at: [HX, 0, HZ], color: "#2563eb", opacity: 0.7, amp: 0.02 }); X.tag(sea, "Боомтын ус");
  const boat = K.sculpt("gs-boat", (s) => s.box(0.8, 0.16, 0.3, 0, 0, 0, "#b45309").box(0.3, 0.22, 0.22, -0.1, 0.16, 0, "#f8fafc").cyl(0.015, 0.015, 0.6, 0.15, 0.16, 0, "#334155")); X.add(boat, HX + 0.4, Y0, HZ + 0.6);
  const lH = X.label("", [HX + 0.7, 2.75, HZ - 0.95], { cls: "hot" }), lPh = X.label("", [EA[0], EA[1] + 1.75, EA[2]]), lMo = X.label("Сар", [0, 0, 0]);
  const bd = G.board(1024, 520, { w: SM ? 4.6 : 5, at: [0.2, 0.55, -2.6], tilt: -0.1, title: "Түрлэгийн самбар: Сарны фаз, их ба бага ус" });
  function scene() {
    const t = st.t, E = elong(t) * D2R, dm = decM(t) * D2R, Hs = (15 * (t % 24) - 180) * D2R; gb.spin.rotation.y = Math.PI + Hs; stM.position.copy(gb.ll(+P.lat, 0, 1.03));
    moon.position.set(EA[0] - RM * Math.cos(E), EA[1] + RM * Math.sin(dm) * 0.6, EA[2] + RM * Math.sin(E)); lMo.pos = [moon.position.x, moon.position.y + 0.45, moon.position.z];
    const am = 0.357 * rF(t), th = Math.atan2(Math.sin(E), -Math.cos(E)), ax = am * Math.cos(2 * th) + 0.164 * Math.cos(2 * Math.PI), ay = am * Math.sin(2 * th), A = Math.hypot(ax, ay), psi = Math.atan2(ay,
      ax) / 2, e = A / 0.6 * 0.2;
    env.rotation.set(0, -psi, 0); env.scale.set(1 + e, 1 - e * 0.35, 1 - e * 0.5);
    cur = { h: level(t), e: elong(t), A }; sea.position.y = Y0 + cur.h * SC / 1; boat.position.y = Y0 + cur.h * SC; lH.set(`Түвшин ${sg(cur.h, 2)} м`);
    lPh.set(`${phaseName(cur.e)} · ${nf(cur.e / 360 * SYN, 1)} хоног`); bDirty = true;
  }
  function stepSim(dh) {
    let n = Math.round((acc += dh) / 0.1); if (n <= 0) return; acc -= n * 0.1; n = Math.min(n, 400);
    for (let q = 0; q < n; q++) { st.t = +(st.t + 0.1).toFixed(4); const h = level(st.t); pq.push([st.t, h]); if (pq.length > 3) pq.shift();
      if (pq.length === 3) { const [a, b, c] = pq; if ((b[1] > a[1] && b[1] >= c[1]) || (b[1] < a[1] && b[1] <= c[1])) { const den = a[1] - 2 * b[1] + c[1], dx = den ? 0.5 * (a[1] - c[1]) / den : 0,
        hh = b[1] - 0.25 * (a[1] - c[1]) * dx;
        st.ext.push([+(b[0] + dx * 0.1).toFixed(3), +hh.toFixed(3), b[1] > a[1] ? 1 : 0, +elong(b[0]).toFixed(1)]); if (st.ext.length > 80) st.ext.shift(); } }
      if (Math.round(st.t * 10) % 5 === 0) { hist.push([+st.t.toFixed(2), +h.toFixed(3)]); if (hist.length > 600) hist.shift(); } }
    X.plotSet(0, hist.slice(-480)); X.plotSet(2, st.ext.filter((e) => e[0] >= (hist[0]?.[0] ?? 0)).map((e) => [e[0], e[1]]));
  }
  function rangeNow() { const E2 = st.ext.filter((e) => e[0] > st.t - 25); const hi = E2.filter((e) => e[2]).map((e) => e[1]), lo = E2.filter((e) => !e[2]).map((e) => e[1]);
    return hi.length && lo.length ? Math.max(...hi) - Math.min(...lo) : NaN; }
  function hwStats() { const hs = st.ext.filter((e) => e[2]).map((e) => e[0]); if (hs.length < 3) return null; const d = []; for (let q = 1; q < hs.length; q++) d.push(hs[q] - hs[q - 1]); d.sort((a, b) => a - b);
    return { med: d[d.length >> 1], n: hs.length }; }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); const e = cur.e, day = Math.floor(st.t / 24) + 1, hr = st.t % 24;
    head(c, W, `${day}-р өдөр ${String(Math.floor(hr)).padStart(2, "0")}:${String(Math.floor(hr % 1 * 60)).padStart(2, "0")} · ${phaseName(e)} · түвшин ${sg(cur.h, 2)} м`);
    const cx = 200, cy = 285, R = 150; c.strokeStyle = "#475569"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); c.fillStyle = "#fbbf24"; c.beginPath(); c.arc(cx - R - 22, cy, 14, 0, TAU);
      c.fill();
    c.fillStyle = "#fbbf24"; c.font = FNT(17, 700); c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("← Нар", 20, cy - 40);
    c.fillStyle = "#3b82f6"; c.beginPath(); c.arc(cx, cy, 30, 0, TAU); c.fill(); const mx = cx - R * Math.cos(e * D2R), my = cy + R * Math.sin(e * D2R);
    c.fillStyle = "#1e293b"; c.beginPath(); c.arc(mx, my, 18, 0, TAU); c.fill(); c.fillStyle = "#e2e8f0"; c.beginPath(); c.arc(mx, my, 18, Math.PI / 2, -Math.PI / 2); c.fill();
    c.fillStyle = "#94a3b8"; c.font = FNT(16, 600); c.textAlign = "center";
      c.fillText(Math.abs(Math.cos(e * D2R)) > 0.85 ? "Сар–Нар нэг шугамд → ХҮЧТЭЙ түрлэг" : Math.abs(Math.cos(e * D2R)) < 0.35 ? "Сар–Нар 90° → СУЛ түрлэг" : "", cx, cy + R + 32);
    c.textAlign = "left"; c.font = FNT(19, 800); c.fillStyle = "#e2e8f0"; c.fillText("Сүүлийн их (▲) ба бага (▼) ус", 430, 82); c.font = FNT(18, 600);
    st.ext.slice(-10).forEach((x, n) => { const d = Math.floor(x[0] / 24) + 1, h = x[0] % 24; c.fillStyle = x[2] ? "#f87171" : "#60a5fa";
      c.fillText(`${x[2] ? "▲" : "▼"} ${d}-р өдөр ${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor(h % 1 * 60)).padStart(2, "0")}   ${sg(x[1], 2)} м`, 430, 120 + n * 34); });
    const hs = hwStats(), r = rangeNow(); c.fillStyle = "#facc15"; c.font = FNT(18, 700);
    c.fillText(textFit(c, `Их усны завсар ≈ ${hs ? nf(hs.med, 2) : "—"} ц · өдрийн далайц ${nf(r, 2)} м`, W - 450), 430, H - 40); bd.dirty();
  }
  function score() {
    const hs = hwStats(), sp = st.mk.filter((m) => m[3] === 1), np = st.mk.filter((m) => m[3] === 0), c1 = st.rd.length >= 6 && !!hs, c2 = sp.length > 0, c3 = np.length > 0;
    const rs = sp.length ? Math.max(...sp.map((m) => m[1])) : NaN, rn = np.length ? Math.min(...np.map((m) => m[1])) : NaN, ratio = rs / rn, c4 = c2 && c3 && ratio > 1.3;
    const his = st.ext.filter((e) => e[2]).slice(-6).map((e) => e[1]), ineq = his.length >= 4 ? Math.max(...his) - Math.min(...his) : 0, c5 = st.locs.length >= 2, c6 = !!hs && hs.n >= 6;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Шонгоос ${st.rd.length} уншилт (≥ 6), их ус ≥ 3 удаа (20)<br>${ok(c2)} Хүчтэй түрлэгийн далайцыг тэмдэглэсэн (15)${sp.length ? ` — ${nf(rs, 2)} м` : ""}<br>` +
      `${ok(c3)} Сул түрлэгийн далайцыг тэмдэглэсэн (15)${np.length ? ` — ${nf(rn, 2)} м` : ""}<br>${ok(c4)} Хүчтэй/сул харьцаа (15)${c2 && c3 ? ` — ${nf(ratio, 2)} (онол (M₂+S₂)/(M₂−S₂) ≈ 2.7)` : ""}<br>` +
      `${ok(c5)} ${st.locs.length} төрлийн эрэгт харьцуулсан (≥ 2; 15)<br>${ok(c6)} Их усны завсар (≥ 6 их ус; 20)${hs ? ` — ${nf(hs.med,
        2)} цаг (хоёр түрлэгт 12.42 ц, өдөрт нэгд 24.84 ц); сүүлийн их усны зөрүү ${nf(ineq, 2)} м` : ""}<br>` +
      `Загварын нууц утга: өсгөлт ${nf(tru.G, 1)}×, түрлэгийн нас ${nf(tru.tau, 0)} ц (хүчтэй түрлэг шинэ/тэргэл сараас ≈ ${nf(tru.tau / 24, 1)} хоногийн дараа).<br>` +
      "Лавлах: Сарны хоног 24 ц 50 мин → их ус өдөр бүр ≈ 50 мин хоцорно; Нарны түрлэг Сарныхаас 0.46 дахин; хүчтэй түрлэг — шинэ ба тэргэл сар, сул — хагас сар.");
    X.step(5);
  }
  return {
    title: "Түрлэг ба татралт: Сар, Нарны таталцал, хүчтэй ба сул түрлэг",
    goal: "Сар ба Нарны <b>түрлэг үүсгэх хүч</b>-ээр усан бүрхүүлийн товгор хэрхэн үүсэхийг 3D загвараар харж, боомтын <b>түрлэгийн шонгоор</b> түвшинг хэмжин " +
      "<b>өдөрт хоёр түрлэг</b>, их усны хоцролт, <b>хүчтэй ба сул түрлэг</b>-ийн далайц, Сарны хазайлтын <b>өдрийн тэгш бус байдал</b>, эргийн төрлөөр түрлэгийн хэлбэр өөрчлөгдөхийг тодорхойлох.",
    kit: ["Дэлхий, Сар, Нарны загвар (масштабгүй)", "Түрлэгийн товгор (томруулсан усан бүрхүүл)", "Боомт: далан, түрлэгийн шон, завь", "Түвшний цуваа (график)", "Сарны фаз ба их/бага усны самбар"],
    theory: "Түрлэг үүсгэх хүч ∝ M/r³: Дэлхийн Сар руу харсан ба эсрэг талд хоёр товгор үүсч, Дэлхий эргэхэд нэг цэгт <b>өдөрт хоёр их ус</b> (Сарны хоног 24 ц 50 мин тул 12 ц 25 мин тутам).<br>" +
      "<b>Тэнцвэрийн түрлэг:</b> η = k(a/r)³[¾cos²φ cos²δ cos 2H + ¾ sin 2φ sin 2δ cos H], k<sub>Сар</sub> = 0.357 м, k<sub>Нар</sub> = 0.164 м (харьцаа 0.46). " +
      "Сар, Нар нэг шугамд (шинэ, тэргэл сар) — <b>хүчтэй түрлэг</b>, " +
      "90° (хагас сар) — <b>сул түрлэг</b>. Сарны хазайлт δ ≠ 0 үед өдрийн гишүүн гарч хоёр их ус тэгш бус болно; перигейд түрлэг ≈ 18 % их.<br>" +
      "Бодит эрэгт далайн сав, тавиурын резонансаар түрлэг өсгөгдөж (энд seed: 3–6.5×), хоцорно («түрлэгийн нас» 18–48 ц). Эргийн төрлийн жин (хагас өдрийн/өдрийн): сургалтын утга.",
    safety: "Түрлэгийн бүсэд (литораль) ажиллахдаа түрлэгийн хүснэгтийг урьдчилан шалгаж, их ус ирэхээс өмнө эрэг рүү буц — ус маш хурдан өсдөг; намаг, шаварт бүү ор.",
    steps: ["Загвар ажиллаж байхад Сар, товгор, боомтын түвшинг ажиглана; шонгоос «Түвшин унших» (≥ 6).", "Их усны хоорондох хугацаа, өдөр бүрийн хоцролтыг самбараас уншина.",
      "Шинэ/тэргэл сарын үед «Хүчтэй түрлэг тэмдэглэх», хагас сарын үед «Сул түрлэг тэмдэглэх».", "Өргөрөг ба Сарны хамгийн их хазайлтыг өсгөж өдрийн тэгш бус байдлыг харна.",
      "Эргийн төрлийг сольж түрлэгийн хэлбэрийг харьцуулна.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "spd", n: "Хугацааны хурд", opts: [[1, "1 цаг/с"], [4, "4 цаг/с"], [12, "12 цаг/с"]], v: 4 },
      { k: "lat", n: "Боомтын өргөрөг", u: "°", min: 0, max: 60, step: 5, v: 30 },
      { k: "decl", n: "Сарны хамгийн их хазайлт", u: "°", min: 0, max: 28, step: 2, v: 18 },
      { k: "loc", n: "Эргийн төрөл", opts: Object.keys(LOC).map((k) => [k, LOC[k][0]]), v: "semi" },
    ],
    actions: [{ k: "rd", n: "Түвшин унших", icon: "rec", pri: true }, { k: "sp", n: "Хүчтэй түрлэг тэмдэглэх", icon: "plus" }, { k: "np", n: "Сул түрлэг тэмдэглэх", icon: "minus" },
      { k: "run", n: "Зогсоох", icon: "pause" }, { k: "new", n: "Шинэ боомт", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, цаг", y: "Түвшин, м", type: "line", series: [{ n: "Түвшин", c: "#2563eb" }, { n: "Шонгийн уншилт", c: "#dc2626" }, { n: "Их/бага ус", c: "#f59e0b" }] },
    cols: ["Хэмжилт", "Хугацаа", "Түвшин / далайц", "Сарны фаз", "Тайлбар"],
    view: K.view(SM ? { w: 13.2, h: 7.6, target: [0.2, 2.1, 0], dir: [0, 0.5, 1] } : { w: 14.4, h: 7, target: [0.2, 2.1, 0], dir: [0, 0.48, 1] }),
    reset() { st.seed = seed0(); Object.assign(st, { t: 0, run: true, rd: [], ext: [], mk: [], locs: [P.loc] }); hist = []; pq = []; acc = 0; mkTrue(); X.clearRows(); X.result(null); X.plotClear(); scene(); actRun(); },
    onParam(k) { if (k === "loc" && !st.locs.includes(P.loc)) { st.locs.push(P.loc); X.step(4); } if (k === "lat" || k === "decl") X.step(3); scene(); },
    onAction(k) {
      const ts = () => { const d = Math.floor(st.t / 24) + 1, h = st.t % 24; return `${d}-р өдөр ${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor(h % 1 * 60)).padStart(2, "0")}`; };
      if (k === "rd") { const R = rx(hash(st.seed, "rd", st.rd.length + 1)), h = cur.h + (R() - 0.5) * 0.04; st.rd.push([+st.t.toFixed(2), +h.toFixed(3)]); if (st.rd.length > 60) st.rd.shift();
        X.plot(1, st.t, h); X.row(["Шон", ts(), `${sg(h, 2)} м`, phaseName(cur.e), LOC[P.loc][0]]); X.step(0); }
      else if (k === "sp" || k === "np") { const r = rangeNow(); if (!(r > 0)) { X.note("Далайц тооцоход сүүлийн 25 цагт их ба бага ус хэрэгтэй — загварыг хэсэг явуулна уу", true); return; }
        st.mk.push([+st.t.toFixed(2), +r.toFixed(3), +(cur.e / 360 * SYN).toFixed(2), k === "sp" ? 1 : 0]); if (st.mk.length > 30) st.mk.shift();
        X.row([k === "sp" ? "Хүчтэй түрлэг" : "Сул түрлэг", ts(), `далайц ${nf(r, 2)} м`, phaseName(cur.e), `${nf(cur.e / 360 * SYN, 1)} хоног шинэ сараас`]); X.step(2); }
      else if (k === "run") { st.run = !st.run; actRun(); }
      else if (k === "new") { st.seed = seed0(); mkTrue(); st.t = 0; st.ext = []; st.rd = []; st.mk = []; hist = []; pq = []; X.plotClear(); scene(); X.note("Шинэ боомт: өсгөлт ба түрлэгийн нас өөр (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (st.run) { stepSim(dt * +P.spd); scene(); } if ((bAc += dt) >= 0.15 && bDirty) { bAc = 0; bDirty = false; drawBoard(); } },
    read: () => { const hs = hwStats(); return [["Хугацаа (эхнээс)", nf(st.t, 1), "цаг"], ["Түвшин", sg(cur.h, 2), "м"], ["Сарны фаз", phaseName(cur.e)], ["Шинэ сараас", nf(cur.e / 360 * SYN, 1), "хоног"],
      ["Сарны хазайлт", sg(decM(st.t), 1), "°"], ["Өдрийн далайц", nf(rangeNow(), 2), "м"], ["Их усны завсар", hs ? nf(hs.med, 2) : "—", "цаг"], ["Уншилт", String(st.rd.length)]]; },
    busy: () => st.run,
    snap: () => pack({ seed: st.seed, t: st.t, run: st.run, rd: st.rd, ext: st.ext.slice(-40), mk: st.mk, locs: st.locs }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) { st.seed = s.seed; mkTrue(); } st.t = num(s.t, 0, 1e5, 0); st.run = !!s.run;
      st.rd = arrIn(s.rd, 60).filter((r) => r.length >= 2).map((r) => [num(r[0], 0, 1e5, 0), num(r[1], -20, 20, 0)]);
      st.ext = arrIn(s.ext, 40).filter((r) => r.length >= 4).map((r) => [num(r[0], 0, 1e5, 0), num(r[1], -20, 20, 0), r[2] ? 1 : 0, num(r[3], 0, 360, 0)]);
      st.mk = arrIn(s.mk, 30).filter((r) => r.length >= 4).map((r) => [num(r[0], 0, 1e5, 0), num(r[1], 0, 40, 0), num(r[2], 0, 30, 0), r[3] ? 1 : 0]);
      st.locs = (Array.isArray(s.locs) ? s.locs : []).filter((k) => typeof k === "string" && LOC[k]).slice(0, 3); if (!st.locs.length) st.locs = [P.loc];
      hist = []; pq = []; acc = 0; X.plotClear(); X.plotSet(1, st.rd.map((r) => [r[0], r[1]])); scene(); actRun();
    },
    dispose() {},
  };
  function actRun() { X.act("run", { n: st.run ? "Зогсоох" : "Үргэлжлүүлэх", icon: st.run ? "pause" : "play" }); }
};

/* ======================= wave — далайн давалгаа ======================= */
// дисперсийн тэгшитгэл ω² = gk·tanh(kd) → k (Ньютон)
function waveK(T0, d) { const w = TAU / T0; let k = Math.max(w * w / G0, w / Math.sqrt(G0 * Math.max(d, 0.01))); for (let q = 0; q < 30;
  q++) { const th = Math.tanh(k * d), f = G0 * k * th - w * w, df = G0 * th + G0 * k * d * (1 - th * th); const dk = f / df; k -= dk; if (Math.abs(dk) < 1e-10) break; } return k; }
M.wave = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, NX = 240, LXm = 600, X0 = -6, WX = 12, ZW = 2.6, YW = 2.4, VS = 0.04, HS = WX / LXm, D0 = 50;
  const st = { seed: seed0(), recs: [], pr: [] };
  let gam = 0.78, wv = null, t = 0, bAc = 1, bDirty = true, prb = null;
  const dep = (xm) => (xm < 150 ? D0 : xm < 560 ? D0 * (560 - xm) / 410 : -(xm - 560) * 0.15);
  const xs = (xm) => X0 + xm * HS, ybed = (xm) => YW - dep(xm) * VS;
  // долгионы үүсэл: JONSWAP (fetch-ээр хязгаарлагдсан), Пирсон–Московицын бүрэн хөгжсөн хязгаар, үргэлжлэх хугацааны шалгуур (CEM)
  function grow(U, Fkm, th) {
    const F = Fkm * 1000, tmin = 77.23 * F ** 0.67 / (U ** 0.34 * G0 ** 0.33) / 3600; let Fe = F, reg = 0;
    if (th < tmin) { Fe = (th * 3600 * U ** 0.34 * G0 ** 0.33 / 77.23) ** (1 / 0.67); reg = 1; }
    let H = 1.6e-3 * U * Math.sqrt(Fe / G0), Tp = 0.286 * U / G0 * (G0 * Fe / (U * U)) ** (1 / 3); const Hf = 0.243 * U * U / G0, Tf = 8.13 * U / G0;
    if (H >= Hf) { H = Hf; Tp = Tf; reg = 2; } return { H, T: Tp, tmin, Fe: Fe / 1000, reg };
  }
  function build() {
    const g = grow(+P.U, +P.F, +P.dur), k0 = TAU * TAU / (g.T * g.T * G0), cg0 = G0 * g.T / (4 * Math.PI), A = []; let th = 0, br = -1;
    for (let i = 0; i <= NX; i++) { const xm = i / NX * LXm, d = dep(xm); if (d <= 0.05) { A.push({ xm, d, k: 0, H: 0, th, wet: false }); continue; }
      const k = waveK(g.T, d), kd = k * d, n = 0.5 * (1 + 2 * kd / Math.sinh(2 * kd)), cg = n * TAU / g.T / k; let H = g.H * Math.sqrt(cg0 / cg);
      if (br < 0 && H >= gam * d) br = i; if (br >= 0) H = Math.min(H, gam * d); if (i) th += k * (LXm / NX); A.push({ xm, d, k, H, th, wet: true, kd, L: TAU / k, C: TAU / g.T / k }); }
    wv = { ...g, L0: G0 * g.T * g.T / TAU, A, br, k0 }; mkOrbits(); probe(); bDirty = true;
  }
  // 3D: долгионы суваг — гадарга (оройн хөөс), ёроол (налуу эрэг), шилэн хана, долгион үүсгэгч, анемометр, хэмжих шон, бөөмийн тойрог
  const sg2 = new T.PlaneGeometry(WX, ZW, NX, 4); sg2.rotateX(-Math.PI / 2); sg2.translate(X0 + WX / 2, 0, 0); const SPn = sg2.attributes.position, SC2 = new Float32Array(SPn.count * 3);
  sg2.setAttribute("color", new T.BufferAttribute(SC2, 3)); const sm = K.own("#ffffff", { r: 0.18, m: 0.05, op: 0.82 }); sm.vertexColors = true;
  const surf = new T.Mesh(sg2, sm); surf.renderOrder = 2; X.g.add(surf); X.tag(surf, "Далайн гадарга — долгион (босоо масштаб 3× томруулсан)");
  const bg = new T.PlaneGeometry(WX, ZW, 120, 1); bg.rotateX(-Math.PI / 2); bg.translate(X0 + WX / 2, 0, 0); { const p = bg.attributes.position; for (let v = 0; v < p.count;
    v++) p.setY(v, ybed((p.getX(v) - X0) / HS)); bg.computeVertexNormals(); }
  const bed = new T.Mesh(bg, X.mat("#d8c08f", { r: 0.95 })); bed.receiveShadow = true; X.g.add(bed); X.tag(bed, "Далайн ёроол: 50 м гүнээс эрэг хүртэл налуу (1:8)");
  const fg = new T.PlaneGeometry(WX, 1, 120, 1); fg.translate(X0 + WX / 2, 0.5, 0); { const p = fg.attributes.position; for (let v = 0; v < p.count;
    v++) if (p.getY(v) > 0.5) p.setY(v, ybed((p.getX(v) - X0) / HS)); else p.setY(v, 0); }
  const fr = new T.Mesh(fg, X.mat("#a8875a", { r: 0.95 })); fr.position.z = ZW / 2; X.g.add(fr); const bk = fr.clone(); bk.position.z = -ZW / 2; bk.rotation.y = Math.PI; bk.scale.x = -1; X.g.add(bk);
  const glass = X.box(WX, YW + 0.5 - 0.05, 0.03, K.own("#e0f2fe", { op: 0.12, r: 0.05 })); X.add(glass, X0 + WX / 2, 0, ZW / 2 + 0.03); X.tag(glass, "Сувгийн шилэн хана");
  const pad = X.box(0.12, 2.3, ZW - 0.1, "#475569"); X.add(pad, X0 - 0.1, 0.6, 0); X.tag(pad, "Долгион үүсгэгч хавтан (салхины долгионыг дуурайна)");
  const mast = K.sculpt("gs-anem", (s) => s.cyl(0.03, 0.03, 1.6, 0, 0, 0, "#94a3b8", { m: 1 }).box(0.5, 0.03, 0.03, 0, 1.6, 0, "#94a3b8").box(0.03, 0.03, 0.5, 0, 1.6, 0, "#94a3b8"));
  X.add(mast, X0 + 1.2, YW + 0.1, -ZW / 2 + 0.3); X.tag(mast, "Анемометр (10 м өндөрт салхины хурд)");
  const cups = new T.Group(); for (let q = 0; q < 4; q++) { const c = new T.Mesh(K.ballGeo(), X.mat("#f8fafc")); c.scale.set(0.07, 0.07, 0.07);
    c.position.set(Math.cos(q * Math.PI / 2) * 0.25, 0, Math.sin(q * Math.PI / 2) * 0.25); cups.add(c); }
  cups.position.set(X0 + 1.2, YW + 1.72, -ZW / 2 + 0.3); X.g.add(cups);
  const pole = K.sculpt("gs-wpole", (s) => { for (let q = 0; q < 10; q++) s.cyl(0.025, 0.025, 0.3, 0, q * 0.3, 0, q % 2 ? "#f8fafc" : "#f97316"); }); X.add(pole, 0, 0, 0.6);
    X.tag(pole, "Долгион хэмжих шон (давалгааны өндөр, гүн)");
  const NW2 = G.low ? 50 : 90, wind = G.parts(NW2, { size: 0.05, color: "#f1f5f9" }), wpx = new Float32Array(NW2 * 3), RW = rx(31);
  for (let q = 0; q < NW2; q++) { wpx[q * 3] = X0 + RW() * WX; wpx[q * 3 + 1] = YW + 0.5 + RW() * 1.1; wpx[q * 3 + 2] = (RW() - 0.5) * ZW; }
  const OST = [70, 330, 470], OFR = [0.1, 0.32, 0.55, 0.8], OC = ["#facc15", "#fb923c", "#f43f5e"], NO = 12, orbP = G.parts(NO, { size: 0.11 }), orbT = Array.from({ length: NO }, (_, n) => K.trace(33,
    OC[Math.floor(n / 4)], 0.006));
  for (let n = 0; n < NO; n++) orbP.col(n, OC[Math.floor(n / 4)]);
  const OSC = 3, lPr = X.label("", [0, 0, 0], { cls: "hot" }), lBr = X.label("Хагарлын бүс", [0, 0, 0]), lU = X.label("", [X0 + 1.2, YW + 2.05, -ZW / 2 + 0.3]);
  const bd = G.board(1024, 500, { w: 5, at: [0.2, 2.3, -2.5], tilt: -0.08, title: "Долгионы үүсэл ба эрэгт ойртох" });
  function orbAx(e, z) { const kd = e.k * e.d, s = Math.sinh(kd), a = e.H / 2; return [a * Math.cosh(e.k * (e.d + z)) / s, a * Math.sinh(e.k * (e.d + z)) / s]; }
  function mkOrbits() { for (let n = 0; n < NO; n++) { const e = wv.A[Math.round(OST[Math.floor(n / 4)] / LXm * NX)], z = -OFR[n % 4] * e.d, [ax, bz] = e.wet ? orbAx(e, z) : [0, 0], x0 = xs(e.xm),
    y0 = YW + z * VS, pts = [];
    for (let q = 0; q <= 32; q++) { const a = q / 32 * TAU; pts.push(new T.Vector3(x0 + ax * VS * OSC * Math.sin(a), y0 + bz * VS * OSC * Math.cos(a), ZW / 2 - 0.02)); } orbT[n].set(pts);
      orbT[n].mesh.visible = !!P.orb && e.wet; } }
  function probe() {
    const i = Math.round(clamp(+P.px, 0, 100) / 100 * NX), e = wv.A[i]; if (!e.wet) { prb = { e, dry: true }; } else { const [a, b] = orbAx(e, -0.02), dl = e.d / e.L,
      reg = wv.br >= 0 && i >= wv.br ? 3 : dl > 0.5 ? 0 : dl < 0.05 ? 2 : 1;
      prb = { e, dl, reg, ab: b > 1e-6 ? a / b : Infinity }; }
    pole.position.x = xs(e.xm); pole.position.y = ybed(e.xm); lPr.pos = [xs(e.xm), YW + 1.05, 0.6];
    lPr.set(prb.dry ? "Эрэг (хуурай)" : SM ? `d ${nf(e.d, 0)} · H ${nf(e.H, 1)} м` : `d = ${nf(e.d, 1)} м · H = ${nf(e.H, 2)} м · L = ${nf(e.L, 0)} м`); bDirty = true;
    if (wv.br >= 0) { const b = wv.A[wv.br]; lBr.pos = [xs(b.xm), YW + 0.75, -ZW / 2]; lBr.show(true); } else lBr.show(false); lU.set(`U = ${P.U} м/с`);
  }
  const REG = ["гүн ус (d/L > 0.5)", "завсрын", "гүехэн (d/L < 0.05)", "хагарлын бүс"], RG = ["Fetch-ээр хязгаарлагдсан", "Хугацаагаар хязгаарлагдсан", "Бүрэн хөгжсөн"];
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, w = wv; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    head(c, W, `U = ${P.U} м/с, F = ${P.F} км, t = ${P.dur} ц → H = ${nf(w.H, 2)} м, T = ${nf(w.T, 1)} с, L₀ = ${nf(w.L0, 0)} м · ${RG[w.reg]}`);
    const A = axes(c, 76, 64, 900, 330, [0, LXm], [-D0, Math.max(6, nice(w.H * 1.2))], { xl: "Эргээс холын зай (сувгийн дагуу), м", yl: "Гүн / өндөр, м", ylx: 58, nx: 6 });
    c.fillStyle = "rgba(216,192,143,.85)"; c.beginPath(); c.moveTo(A.X(0), A.Y(-D0)); for (let q = 0; q <= 60; q++) c.lineTo(A.X(q * 10), A.Y(-dep(q * 10))); c.lineTo(A.X(LXm), A.Y(-D0)); c.fill();
    poly(c, w.A.filter((e) => e.wet).map((e) => [e.xm, e.H]), A, "#38bdf8", 3); poly(c, w.A.filter((e) => e.wet).map((e) => [e.xm, gam * e.d]), A, "#f87171", 2, [8, 6]);
    if (w.br >= 0) { const b = w.A[w.br]; c.fillStyle = "#facc15"; c.beginPath(); c.arc(A.X(b.xm), A.Y(b.H), 8, 0, TAU); c.fill(); }
    c.font = FNT(16, 600); c.textAlign = "left"; c.textBaseline = "top"; c.fillStyle = "#94a3b8";
    c.fillText(textFit(c, "Цэнхэр — давалгааны өндөр H(x) (shoaling), улаан тасархай — хагарлын хязгаар γ·d, шар — хагарах цэг", W - 40), 20, H - 34); bd.dirty();
  }
  function score() {
    const R = st.recs, by = (f) => { const m = {}; for (const r of R) (m[f(r)] ||= new Set()); return m; };
    const gU = {}; for (const r of R) (gU[r[1] + "|" + r[2]] ||= new Set()).add(r[0]); const c1 = Object.values(gU).some((s) => s.size >= 3);
    const gF = {}; for (const r of R) (gF[r[0] + "|" + r[2]] ||= new Set()).add(r[1]); const c2 = Object.values(gF).some((s) => s.size >= 2);
    const c3 = R.some((r) => r[5] === 1) && R.some((r) => r[5] === 2), Q = st.pr, c4 = Q.some((q) => q[6] === 0) && Q.some((q) => q[6] === 2 || q[6] === 3);
    const bp = Q.filter((q) => q[7]), c5 = bp.length > 0, c6 = Q.some((q) => q[5] < 1.2) && Q.some((q) => q[5] > 2); void by;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0) + (c6 ? 15 : 0), b = bp[bp.length - 1];
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг fetch, хугацаанд ≥ 3 салхины хурдаар (H ∝ U, бүрэн хөгжсөнд ∝ U²; 20)<br>${ok(c2)} Нэг салхинд ≥ 2 fetch (H ∝ √F; 15)<br>` +
      `${ok(c3)} Хугацаагаар хязгаарлагдсан ба бүрэн хөгжсөн тохиолдол (15)<br>${ok(c4)} Гүн ба гүехэн усанд L, C-г хэмжсэн (15)<br>` +
      `${ok(c5)} Хагарах цэгт хэмжсэн (20)${b ? ` — H<sub>b</sub>/d<sub>b</sub> = ${nf(b[2] / b[1], 2)} (Маккоуэн 0.78; энэ эргийн γ = ${nf(gam, 2)})` : ""}<br>` +
      `${ok(c6)} Бөөмийн замыг харьцуулсан: гүнд тойрог (A/B ≈ 1), гүехэнд хавтгай эллипс (15)<br>` +
      "Лавлах: гүн усанд L₀ = gT²/2π = 1.56·T² м, C₀ = 1.56·T м/с; гүехэнд C = √(gd); бүрэн хөгжсөн тэнгист H ≈ 0.24·U²/g (Пирсон–Московиц).");
    X.step(5);
  }
  return {
    title: "Далайн давалгаа: салхи, fetch, хугацаа; эрэгт ойртох ба хагарах",
    goal: "<b>Салхины хурд</b>, <b>үргэлжлэх хугацаа</b>, <b>давалгааны зай (fetch)</b>-аас долгионы өндөр, үе, уртыг тооцож аль хүчин зүйлээр хязгаарлагдаж байгааг тодорхойлох; " +
      "долгионы сувагт эрэгт ойртох тусам урт, хурд багасч өндөр өсөх (shoaling), <b>H/d ≈ 0.78</b>-д хагарахыг хэмжих; усны <b>бөөмийн тойрог хөдөлгөөн</b> гүнд хэрхэн өөрчлөгдөхийг харьцуулах.",
    kit: ["Долгионы суваг 600 м (налуу эрэг, шилэн хана)", "Долгион үүсгэгч хавтан, анемометр", "Долгион хэмжих шон (гүн, H, L)", "Усны бөөмийн зам (3 цэг × 4 гүн)", "Долгионы профилийн самбар"],
    theory: "<b>Үүсэл (JONSWAP):</b> gH/U² = 1.6·10⁻³(gF/U²)<sup>1/2</sup>, gT/U = 0.286(gF/U²)<sup>1/3</sup>; <b>бүрэн хөгжсөн</b> (Пирсон–Московиц): gH/U² = 0.243, gT/U = 8.13. " +
      "Fetch-д хүрэх хугацаа t = 77.23·F<sup>0.67</sup>/(U<sup>0.34</sup>g<sup>0.33</sup>) с — үүнээс богино бол <b>хугацаагаар хязгаарлагдсан</b>.<br>" +
      "<b>Дисперс:</b> ω² = gk·tanh(kd); гүн усанд L₀ = gT²/2π, гүехэнд C = √(gd). <b>Shoaling:</b> H = H₀√(C<sub>g0</sub>/C<sub>g</sub>); <b>хагарах:</b> H<sub>b</sub> ≈ γ·d<sub>b</sub>, γ ≈ 0.78.<br>" +
      "<b>Бөөмийн зам:</b> A = (H/2)cosh k(d+z)/sinh kd, B = (H/2)sinh k(d+z)/sinh kd — гүнд тойрог, e<sup>kz</sup>-ээр багасна; гүехэнд хэвтээ эллипс. " +
      "Сургалтын утга: хагарлын индекс γ (seed) 0.72–0.84; 3D-д босоо масштаб 3×, тойрог дахин 3× томруулсан.",
    safety: "Хүчтэй давалгаатай үед эргийн хагарлын бүс, буцах урсгал (rip current) аюултай: усанд орохгүй, хад, далангийн ирмэгт бүү зогс. Сувагт туршилт хийхдээ долгион үүсгэгчийн хөдлөх хэсэгт гараа бүү хүргэ.",
    steps: ["Салхины хурдыг өөрчилж (fetch, хугацаа тогтмол) «Долгион бүртгэх» — H, T хэрхэн өсөхийг харна.", "Fetch-ийг өөрчилж H ∝ √F хамаарлыг шалгана; богино хугацаа ба бүрэн хөгжсөн тохиолдлыг бүртгэнэ.",
      "Хэмжих шонг гүн уснаас эрэг рүү зөөж «Цэгт хэмжих» — L, C, H-ийн өөрчлөлт.", "Шонг хагарах цэгт (шар) аваачиж H/d-г хэмжинэ.", "Бөөмийн замыг гүн ба гүехэн цэгт харьцуулна.",
        "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "U", n: "Салхины хурд (10 м)", u: "м/с", min: 5, max: 30, step: 1, v: 12 },
      { k: "F", n: "Давалгааны зай (fetch)", opts: [[10, "10 км (нуур)"], [50, "50 км"], [150, "150 км"], [400, "400 км"], [1000, "1 000 км (далай)"]], v: 150 },
      { k: "dur", n: "Салхины үргэлжлэх хугацаа", opts: [[2, "2 цаг"], [6, "6 цаг"], [12, "12 цаг"], [24, "24 цаг"], [48, "48 цаг"]], v: 12 },
      { k: "px", n: "Хэмжих шон (сувгийн дагуу)", u: "%", min: 0, max: 100, step: 1, v: 20 },
      { k: "orb", n: "Бөөмийн замыг харуулах", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Долгион бүртгэх", icon: "rec", pri: true }, { k: "pr", n: "Цэгт хэмжих", icon: "ruler" }, { k: "new", n: "Шинэ эрэг", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Салхины хурд U, м/с", y: "Давалгааны өндөр H, м", type: "scatter", series: [{ n: "Бүртгэсэн", c: "#2563eb" }] },
    cols: ["Хэмжилт", "Нөхцөл", "H, м", "T, с / d, м", "L, м", "Тайлбар"],
    view: K.view(SM ? { w: 13.2, h: 7.6, target: [0, 1.9, 0.6], dir: [0, 0.55, 1] } : { w: 13.6, h: 6.8, target: [0, 1.9, 0.6], dir: [0, 0.5, 1] }),
    reset() { st.seed = seed0(); st.recs = []; st.pr = []; gam = 0.72 + rx(hash(st.seed, "gam"))() * 0.12; X.clearRows(); X.result(null); X.plotSet(0, []); build(); },
    onParam(k) { if (k === "px") { probe(); X.step(2); } else if (k === "orb") mkOrbits(); else { build(); X.step(k === "U" ? 0 : 1); } },
    onAction(k) {
      const w = wv;
      if (k === "rec") { st.recs.push([+P.U, +P.F, +P.dur, +w.H.toFixed(3), +w.T.toFixed(2), w.reg]); if (st.recs.length > 40) st.recs.shift(); X.plotSet(0, st.recs.map((r) => [r[0], r[3]]));
        X.row(["Долгион", `U ${P.U} м/с, F ${P.F} км, ${P.dur} ц`, nf(w.H, 2), `T ${nf(w.T, 1)}`, nf(w.L0, 0), `${RG[w.reg]}${w.reg === 1 ? ` (бүрэн fetch-д ${nf(w.tmin, 1)} ц)` : ""}`]); X.step(w.reg ? 1 : 0); }
      else if (k === "pr") { if (prb.dry) { X.note("Шон хуурай эрэг дээр байна", true); return; } const e = prb.e, R = rx(hash(st.seed, "pr", st.pr.length + 1)), Hm = e.H * (1 + (R() - 0.5) * 0.05);
        const isB = w.br >= 0 && Math.abs(e.xm - w.A[w.br].xm) <= 10; st.pr.push([+e.xm.toFixed(1), +e.d.toFixed(2), +Hm.toFixed(3), +e.L.toFixed(1), +e.C.toFixed(2), +Math.min(99, prb.ab).toFixed(2), prb.reg,
          isB ? 1 : 0]);
        if (st.pr.length > 40) st.pr.shift(); X.row(["Шон", `${nfi(e.xm)} м`, nf(Hm, 2), `d ${nf(e.d, 1)}`, nf(e.L, 0), `C ${nf(e.C, 1)} м/с · ${REG[prb.reg]}${isB ? " · ХАГАРАХ ЦЭГ" : ""} · A/B ${nf(Math.min(99,
          prb.ab), 1)}`]); X.step(isB ? 3 : 2); }
      else if (k === "new") { st.seed = seed0(); gam = 0.72 + rx(hash(st.seed, "gam"))() * 0.12; build(); X.note("Шинэ эрэг: хагарлын индекс өөр (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); t += dt * 1.5; const w = wv, om = TAU / w.T, nv = SPn.count;
      for (let v = 0; v < nv; v++) { const i = clamp(Math.round((SPn.getX(v) - X0) / WX * NX), 0, NX), e = w.A[i]; let y, f = 0;
        if (!e.wet) y = ybed(e.xm) - 0.02; else { const th = e.th - om * t, s = clamp(0.3 * e.H / e.d / Math.max(0.3, e.kd), 0, 0.42), eta = e.H / 2 * (Math.cos(th) + s * Math.cos(2 * th));
          y = YW + eta * VS * 3; const brk = w.br >= 0 && i >= w.br; f = brk ? clamp(0.35 + 0.65 * Math.cos(th), 0, 1) : clamp((Math.cos(th) - 0.8) * 3 * e.H / (0.6 * e.d + 1), 0, 0.6); }
        SPn.setY(v, y); const c0 = mixA([0.03, 0.2, 0.55], [0.92, 0.95, 1], f); SC2[v * 3] = c0[0]; SC2[v * 3 + 1] = c0[1]; SC2[v * 3 + 2] = c0[2]; }
      SPn.needsUpdate = true; sg2.attributes.color.needsUpdate = true; sg2.computeVertexNormals();
      for (let n = 0; n < NO; n++) { const e = w.A[Math.round(OST[Math.floor(n / 4)] / LXm * NX)]; if (!e.wet || !P.orb) { orbP.hide(n); continue; } const z = -OFR[n % 4] * e.d, [a, b] = orbAx(e, z), th = e.th - om * t;
        orbP.set(n, xs(e.xm) - a * VS * OSC * Math.sin(th), YW + z * VS + b * VS * OSC * Math.cos(th), ZW / 2 - 0.02); } orbP.flush();
      pad.position.x = X0 - 0.1 + 0.08 * Math.sin(-om * t); cups.rotation.y += dt * +P.U * 0.6;
      for (let q = 0; q < NW2; q++) { wpx[q * 3] += dt * +P.U * 0.12; if (wpx[q * 3] > X0 + WX) wpx[q * 3] = X0; wind.set(q, wpx[q * 3], wpx[q * 3 + 1], wpx[q * 3 + 2]); } wind.flush();
      if ((bAc += dt) >= 0.15 && bDirty) { bAc = 0; bDirty = false; drawBoard(); }
    },
    read: () => { const w = wv, e = prb?.e; return [["Давалгааны өндөр H", nf(w?.H, 2), "м"], ["Үе T", nf(w?.T, 1), "с"], ["Гүн усны урт L₀", nf(w?.L0, 0), "м"], ["Хязгаарлагч хүчин зүйл", w ? RG[w.reg] : "—"],
      ["Шон: гүн d", prb && !prb.dry ? nf(e.d, 1) : "—", "м"], ["Шон: H / L", prb && !prb.dry ? `${nf(e.H, 2)} / ${nf(e.L, 0)}` : "—", "м"], ["Шон: хурд C", prb && !prb.dry ? nf(e.C, 1) : "—", "м/с"],
      ["Хагарах гүн", w && w.br >= 0 ? nf(w.A[w.br].d, 1) : "—", "м"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, recs: st.recs, pr: st.pr }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) { st.seed = s.seed; gam = 0.72 + rx(hash(st.seed, "gam"))() * 0.12; }
      st.recs = arrIn(s.recs, 40).filter((r) => r.length >= 6).map((r) => [num(r[0], 5, 30, 12), num(r[1], 1, 1000, 150), num(r[2], 1, 48, 12), num(r[3], 0, 50, 0), num(r[4], 0, 40, 0), Math.round(num(r[5], 0, 2, 0))]);
      st.pr = arrIn(s.pr, 40).filter((r) => r.length >= 8).map((r) => [num(r[0], 0, LXm, 0), num(r[1], 0, 100, 0), num(r[2], 0, 50, 0), num(r[3], 0, 2000, 0), num(r[4], 0, 100, 0), num(r[5], 0, 99, 1),
        Math.round(num(r[6], 0, 3, 0)), r[7] ? 1 : 0]);
      X.plotSet(0, st.recs.map((r) => [r[0], r[3]])); build();
    },
    dispose() {},
  };
};

GK.engine("gsea", M);
})();
