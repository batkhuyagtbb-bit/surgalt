/* surgalt.mn — лабораторийн хөдөлгүүр «gdem»: газрын гадаргын хэлбэр, өндөршил, налуу, DEM (SGGeoKit; SGGeoData шаардахгүй — гадаргыг seed-ээр үүсгэнэ).
   relief   — 6 хэлбэртэй нийлмэл гадарга (уул, өндөрлөг, тал, гүдгэр, хотгор, хөндий; 9.6 × 5.4 км): маркер бүрт үнэмлэхүй ба харьцангуй өндөр, налуу хэмжиж
              ангилах; маркерийг дайруулан профиль татаж (∩, ∪, налуу) хэлбэрийн шинжийг тодорхойлох.
   hyps     — Дэлхийн гипсометрийн хүснэгтээр (ойролцоо) тохируулсан зохиомол гариг: өндрийн шатны талбайн хувь, гипсографийн муруй, хуурай газрын дундаж
              өндөр, далайн дундаж гүн; цэгэн түүврээр талбай тооцох, далайн түвшин өөрчлөх, нэг оргилт гаригтай харьцуулах.
   slope    — изошугамтай газрын зураг (самбар) ба 3D гадарга: A, B цэгийн өндрийг изошугамаар, хэвтээ зайг масштабаар олж налууг (°, %) гараар тооцох;
              налуугийн масштабаар унших; налууг ангилах.
   dem      — өндрийн цэг, тор, изошугамаас IDW, ойрын хөрш, TIN-ээр DEM үүсгэж хяналтын цэгийн RMSE, нягт, нүдний хэмжээг харьцуулах; алдааны 3D зураг.
   slopecls — DEM-ээс налуу тооцож ангилах (градус ба хувийн схем), ангиллын талбай, давамгай шүүлтүүр; газар ашиглалтын тохиромжийн зураг (босго өөрчлөх).
   geomap   — TPI-ээр гадаргын хэлбэрийг (6 ба 10 анги) ангилж геоморфологийн зураг, тэмдэглэгээ, домог (ерөнхийлөлт), масштаб, хойд зүгтэй загвар гаргах.
   mtn      — уулын массив: орой, хяр, даваа, хөндий, хажуу, бэлийг гадарга дээр тэмдэглэж харьцангуй өндөр, налуу, TPI, муруйлтаар шалгах. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, T3 = window.THREE; if (!KIT || !T3) return;
const { clamp, nf, pack, seed0, rng } = KIT;
const { terrain, slope, hillshade, tpi, landform, curvature, contours, profile, interp, delaunay, cv, gstats, ghist, gmap, grid, classOf, cmap, lut,
  legendBar, textFit, h2r, r2h, noise, bil, LANDFORM, LANDCOL, TKN } = GK;

/* ---------- нийтлэг ---------- */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const arr = (v, n) => (Array.isArray(v) ? v.slice(-n) : []);
const sgn = (v, d = 0) => (Number.isFinite(v) ? (v > 0 ? "+" : "") + nf(v, d) : "—");
const pop = (m) => { let n = 0; for (let v = m >>> 0; v; v >>>= 1) n += v & 1; return n; };
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const D2R = Math.PI / 180, R2D = 180 / Math.PI, O3 = { oct: 3 }, O4 = { oct: 4 }, O5 = { oct: 5 };
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const KS = (k) => (TKN[k] || "").split(" (")[0];
// гипсометрийн өнгө («elev» хуваарийн 0…0.86 хэсэг)
const LEL = lut("elev"), hyp = (lo, span) => (z) => { const q = Math.round(clamp((z - lo) / (span || 1), 0, 1) * 219) * 3; return [LEL[q], LEL[q + 1], LEL[q + 2]]; };
const niceStep = (v) => { const m = 10 ** Math.floor(Math.log10(Math.max(v, 1e-6))), r = v / m; return (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * m; };
// isoLines(g, n | null, алхам?) → {lines, lv (шугам бүрийн түвшин), step}
function isoLines(g, n = 10, st0) {
  const s = gstats(g), st = st0 || niceStep((s.max - s.min) / n), lv0 = []; for (let z = Math.ceil(s.min / st) * st; z <= s.max; z += st) lv0.push(z);
  const lines = [], lv = []; for (const c of contours(g, lv0)) for (const ln of c.lines) { lines.push(ln); lv.push(c.level); } return { lines, lv, step: st };
}
// налуугийн ерөнхий 6 анги (°)
const SCLS = [0, 2, 5, 15, 30, 45, 90], SCOL = ["#1a9850", "#91cf60", "#d9ef8b", "#fee08b", "#fc8d59", "#d73027"], SCRGB = SCOL.map(h2r);
const SCLN = ["0–2° хавтгай", "2–5° бага налуу", "5–15° дунд", "15–30° эгц", "30–45° маш эгц", "> 45° цохио"];
const sclOf = (d) => Math.max(0, classOf(clamp(d, 0, 90), SCLS));
// overlay-ийн жижиг тайлбар (нарийн дэлгэцэнд 2 мөр)
function swatches(c, W, H, items, rows = 1) {
  const per = Math.ceil(items.length / rows), bw = (W - 16) / per, rh = (H - 4) / rows; c.font = FNT(11, 700); c.textAlign = "center"; c.textBaseline = "top";
  items.forEach(([t, col], q) => { const x = 8 + (q % per) * bw, y = 6 + Math.floor(q / per) * rh; c.fillStyle = col; c.fillRect(x + 2, y, bw - 4, 14);
    c.strokeStyle = "rgba(255,255,255,.35)"; c.strokeRect(x + 2.5, y + 0.5, bw - 5, 13); c.fillStyle = "#e2e8f0"; c.fillText(textFit(c, t, bw - 2), x + bw / 2, y + 18); });
}
const ovl = (X, K, hs = 76) => X.overlay({ title: "", w: K.small ? 172 : 300, h: K.small ? hs : 58 });
const ovBg = (ov) => { ov.ctx.fillStyle = "#0b1020"; ov.ctx.fillRect(0, 0, ov.W, ov.H); };
const ovMsg = (ov, s) => { const c = ov.ctx; c.fillStyle = "#e2e8f0"; c.font = FNT(12, 600); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(textFit(c, s, ov.W - 12), ov.W / 2, ov.H / 2); };
// терраин (n × n)-ээс төвийн h мөрийг тасална (тавцанд багтах тэгш өнцөгт)
function band(t, h) { const w = t.w, j0 = (t.h - h) >> 1, g = grid(w, h, 0, t.cell); g.a.set(t.a.subarray(j0 * w, (j0 + h) * w)); g.kind = t.kind; return g; }
const CACHE = new Map();
const memo = (k, f) => { let v = CACHE.get(k); if (!v) { v = f(); CACHE.set(k, v); if (CACHE.size > 10) CACHE.delete(CACHE.keys().next().value); } return v; };
const demK = (seed, kind, n, h, cell) => memo(`t|${seed}|${kind}|${n}|${h}|${cell}`, () => band(terrain(seed, { n, kind, cell }), h));
// цагираг r0 ≤ d ≤ r1 (нүд) доторх min, max, mean
function winStat(g, i, j, r0, r1) {
  const { w, h, a } = g, R = Math.ceil(r1); let mn = Infinity, mx = -Infinity, s = 0, n = 0;
  for (let y = Math.max(0, j - R); y <= Math.min(h - 1, j + R); y++) for (let x = Math.max(0, i - R); x <= Math.min(w - 1, i + R); x++) {
    const d2 = (x - i) ** 2 + (y - j) ** 2; if (d2 > r1 * r1 || d2 < r0 * r0) continue; const v = a[y * w + x]; if (v !== v) continue; n++; s += v; if (v < mn) mn = v; if (v > mx) mx = v; }
  return { min: n ? mn : NaN, max: n ? mx : NaN, mean: n ? s / n : NaN, n };
}
// (i, j)-оос (dx, dy) чиглэлд d нүд — Grid-ийн хүрээнд тайрна
function clipTo(g, i, j, dx, dy, d) {
  let t = d; if (dx > 1e-9) t = Math.min(t, (g.w - 1 - i) / dx); if (dx < -1e-9) t = Math.min(t, -i / dx); if (dy > 1e-9) t = Math.min(t, (g.h - 1 - j) / dy);
  if (dy < -1e-9) t = Math.min(t, -j / dy); t = Math.max(0, t); return [i + dx * t, j + dy * t];
}
const lc = (T, i, j, lift = 0) => T.c2w(i, j, lift).sub(T.g.position); // гадаргын бүлгийн локал координат
const pctI = (g, v) => Math.round(clamp(+v, 0, 100) / 100 * (g.w - 1)), pctJ = (g, v) => Math.round(clamp(+v, 0, 100) / 100 * (g.h - 1));
const VIEW = (K) => K.view({ w: 15, h: 8.5, target: [0, K.small ? 2.7 : 0.8, 0.4], dir: [0, 1.15, 1] });
const VIEWB = (K) => K.view({ w: 17.2, h: 8, target: [0, K.small ? 2.6 : 1.2, 0.4], dir: [0, 0.95, 1] });
// хэмжигч хүн (суурь y = 0) — гадаргад T.place-ээр байрлуулна
const walker = (K, c = "#f97316", s = 0.2) => { const p = K.person({ c }); p.g.scale.setScalar(s); return K.group(p.g); };
// 3D хөшиг (профилийн босоо зүсэлт): n цэг, set(T, p0, p1)
function curtain(K, n, color) {
  const geo = new T3.BufferGeometry(), P = new Float32Array(n * 6), ix = []; for (let q = 0; q < n - 1; q++) { const a = q * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  geo.setAttribute("position", new T3.BufferAttribute(P, 3)); geo.setIndex(ix); const mesh = new T3.Mesh(geo, K.own(color, { op: 0.6, side: true })); mesh.renderOrder = 2;
  return { mesh, set(T, p0, p1) { for (let q = 0; q < n; q++) { const t = q / (n - 1), v = lc(T, p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, 0.01); P.set([v.x, 0.13, v.z, v.x, v.y, v.z], q * 6); }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); } };
}
// газрын зургийн хойд зүг, масштабын шугам (канвас)
function northArrow(c, x, y, s) {
  c.save(); c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.45, y + s * 0.6); c.lineTo(x, y + s * 0.25); c.closePath(); c.fill();
  c.fillStyle = "#94a3b8"; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x - s * 0.45, y + s * 0.6); c.lineTo(x, y + s * 0.25); c.closePath(); c.fill();
  c.font = FNT(s * 0.8, 800); c.textAlign = "center"; c.textBaseline = "bottom"; c.fillStyle = "#0f172a"; c.fillText("Х", x, y - s - 2); c.restore();
}
function scaleBar(c, x, y, pxPerM, maxPx) {
  const m = niceStep(maxPx / pxPerM * 0.8), w = m * pxPerM; c.save(); c.fillStyle = "#0f172a"; c.fillRect(x, y, w / 2, 7); c.fillStyle = "#ffffff"; c.fillRect(x + w / 2, y, w / 2, 7);
  c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; c.strokeRect(x, y, w, 7); c.font = FNT(15, 700); c.textAlign = "center"; c.textBaseline = "top"; c.fillStyle = "#0f172a";
  c.fillText("0", x, y + 10); c.fillText(m >= 1000 ? `${nf(m / 1000, m % 1000 ? 1 : 0)} км` : `${nf(m, 0)} м`, x + w, y + 10); c.restore();
}

const M = {};

/* ======================= relief — дэлхийн гадаргын хэлбэр ======================= */
const RK = ["mount", "plat", "plain", "hill", "basin", "valley"];
const RKN = { mount: "Уул", plat: "Өндөрлөг", plain: "Тал", hill: "Гүдгэр (толгод)", basin: "Хотгор", valley: "Хөндий" };
const MKL = ["А", "Б", "В", "Г", "Д", "Е"], MKC = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#a855f7"];
const RW = 161, RH = 91, RC = 60, RKM = (RW - 1) * RC / 1000, RKY = (RH - 1) * RC / 1000; // 9.6 × 5.4 км
// 3 × 2 бүсэд 6 хэлбэрийг санамсаргүй дарааллаар байрлуулна; суурь — бага зэрэг налуу тал (≈ 950 м)
function reliefDem(seed) {
  return memo("rel|" + seed, () => {
    const R = rng(seed * 7 + 3), N = noise(seed + 11), g = grid(RW, RH, 0, RC), a = g.a, kinds = R.shuffle(RK.slice());
    const F = kinds.map((k, q) => ({ k, cx: ((q % 3) + 0.5) * RKM / 3 + (R() - 0.5) * 0.5, cy: (Math.floor(q / 3) + 0.5) * RKY / 2 + (R() - 0.5) * 0.4, ph: R() * 6, ey: q < 3 ? 0 : RKY,
      s: 0.88 + 0.24 * R() }));
    const vx = (f, s) => f.cx + 0.22 * Math.sin(s * 2.4 + f.ph);
    for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) {
      const x = i * RC / 1000, y = j * RC / 1000; let z = 940 + 22 * x / RKM + 5 * N.fbm(x * 0.7, y * 0.7, O4) + 1.5 * N.fbm(x * 3.1, y * 3.1, O3);
      for (const f of F) { const dx = x - f.cx, dy = y - f.cy;
        if (f.k === "mount") { const d = Math.hypot(dx, dy * 1.15) / (1.25 * f.s) + 0.1 * N.fbm(x * 1.3 + 4, y * 1.3, O3);
          if (d < 1.2) z += 640 * f.s * (1 - sstep(0.2, 1.05, d)) * (0.4 + 0.6 * N.ridged(x * 1.5 + 9, y * 1.5 + 2, O5)) * (0.55 + 0.45 * (1 - Math.min(1, d))); }
        else if (f.k === "plat") { const d = Math.hypot(dx, dy) / (1.1 * f.s) + 0.14 * N.fbm(x * 1.1 + 7, y * 1.1 - 3, O3); z += (320 * f.s + 5 * N.fbm(x * 2.2, y * 2.2, O3)) * (1 - sstep(0.72, 1.08, d)); }
        else if (f.k === "hill") { const d = Math.hypot(dx, dy) / (0.62 * f.s); if (d < 1) z += 120 * f.s * (1 - sstep(0, 1, d)); }
        else if (f.k === "basin") { const d = Math.hypot(dx, dy * 1.1) / (0.85 * f.s) + 0.06 * N.fbm(x * 2, y * 2, O3); if (d < 1.1) z -= 115 * f.s * (1 - sstep(0.12, 1, d)); }
        else if (f.k === "valley") { const Lv = Math.abs(f.ey - f.cy), s = f.ey > f.cy ? y - f.cy : f.cy - y; // хөндий: төвөөс хамгийн ойр зах руу гүнзгийрч, газрын зургаас гарна (нээлттэй)
          if (s > -0.8) z -= (55 + 75 * clamp(s / Lv, 0, 1)) * f.s * sstep(-0.7, 0.05, s) * (1 - sstep(0.03, 0.5, Math.abs(x - vx(f, s)))); }
      }
      a[j * RW + i] = z;
    }
    const mk = F.map((f) => { let ci = f.cx * 1000 / RC, cj = f.cy * 1000 / RC;
      if (f.k === "valley") { const s = 0.5 * Math.abs(f.ey - f.cy); cj = (f.ey > f.cy ? f.cy + s : f.cy - s) * 1000 / RC; ci = vx(f, s) * 1000 / RC; }
      ci = clamp(Math.round(ci), 2, RW - 3); cj = clamp(Math.round(cj), 2, RH - 3);
      if (f.k === "mount" || f.k === "basin") { let bk = cj * RW + ci; // уулын орой / хотгорын ёроол
        for (let y = Math.max(1, cj - 6); y <= Math.min(RH - 2, cj + 6); y++) for (let x = Math.max(1, ci - 6); x <= Math.min(RW - 2, ci + 6); x++) { const k = y * RW + x;
          if (f.k === "mount" ? a[k] > a[bk] : a[k] < a[bk]) bk = k; }
        ci = bk % RW; cj = (bk / RW) | 0; }
      return { k: f.k, i: ci, j: cj };
    });
    return { g, mk };
  });
}
M.relief = (X, K, B, G) => {
  const NP = 121, NC = 31, st = { seed: seed0(), ans: ["", "", "", "", "", ""], vis: 0, pl: [] }, P = X.p, ov = ovl(X, K), SM = K.small;
  let T = null, tKey = "", D0 = null, g = null, S = null, HS = null, CT = null, ISO = null, zs = null, MK = [], line = null, ms = null, pr = null;
  const LB = MKL.map((t, q) => K.label(t, [0, 0, 0], { cls: q ? "" : "hot" })), cur = curtain(K, NC, "#fde68a"), sv = walker(K, "#f97316", 0.22);
  sv.add(K.sculpt("gd-gps", (s) => s.cyl(0.012, 0.012, 0.55, 0.16, 0, 0, "#e2e8f0").cyl(0.06, 0.06, 0.035, 0.16, 0.55, 0, "#fbbf24").box(0.08, 0.06, 0.03, 0.16, 0.32, 0.03, "#1f2937")));
  function build() {
    D0 = reliefDem(st.seed); g = D0.g; S = slope(g); HS = hillshade(g, { z: +P.hx }); zs = gstats(g); ISO = isoLines(g, 14); const key = String(P.hx);
    if (!T || key !== tKey) { T?.dispose(); tKey = key; CT = null;
      T = G.terrain(g, { size: 12, hx: +P.hx, at: [0, 0, 0.1], color: "elev", pick: onPick, tag: "Нийлмэл гадарга — маркерийн ойролцоо дарж сонгоно" });
      MK = D0.mk.map((m, q) => T.mark(m.i, m.j, MKC[q], 1)); line = T.line([[0, 0], [1, 1]], "#facc15", { max: 40, lift: 0.03 }); T.g.add(cur.mesh); T.g.add(sv); }
    else { T.set(g, { rebase: true }); D0.mk.forEach((m, q) => T.place(MK[q], m.i, m.j)); }
    if (CT) CT.set(ISO.lines); else CT = T.segs(ISO.lines, "#3b2a1a", { op: 0.45 });
    paint(); measure();
  }
  function onPick(i, j) {
    let b = -1, bd = 1e9; D0.mk.forEach((m, q) => { const d = Math.hypot(m.i - i, m.j - j); if (d < bd) { bd = d; b = q; } });
    if (bd > 18) { X.note("Маркерийн (А–Е) ойролцоо дарна уу", true); return; } X.setParam("mk", b); onMk();
  }
  function onMk() { X.setParam("cls", st.ans[+P.mk] || "none"); measure(); X.step(0); }
  function measure() {
    const q = clamp(+P.mk | 0, 0, 5), m = D0.mk[q], z = g.a[m.j * RW + m.i], w15 = winStat(g, m.i, m.j, 0, 25), an = winStat(g, m.i, m.j, 13, 23), w10 = winStat(g, m.i, m.j, 0, 17);
    ms = { z, rel: z - w15.min, dev: z - an.mean, sl: winStat(S, m.i, m.j, 0, 5).mean, amp: w10.max - w10.min }; st.vis |= 1 << q; prof(); scene();
  }
  function prof() {
    const q = clamp(+P.mk | 0, 0, 5), m = D0.mk[q], a = +P.paz * D2R, dx = Math.sin(a), dy = -Math.cos(a), hl = +P.plen * 500 / RC;
    const p0 = clipTo(g, m.i, m.j, -dx, -dy, hl), p1 = clipTo(g, m.i, m.j, dx, dy, hl), Pf = profile(g, p0, p1, NP), d0 = Math.hypot(m.i - p0[0], m.j - p0[1]) * RC;
    const zA = Pf[0].z, zB = Pf[NP - 1].z, zc = g.a[m.j * RW + m.i]; let mn = Infinity, mx = -Infinity, sg = 0;
    for (let s = 0; s < NP; s++) { mn = Math.min(mn, Pf[s].z); mx = Math.max(mx, Pf[s].z); if (s) sg += Math.abs(Pf[s].z - Pf[s - 1].z) / ((Pf[s].d - Pf[s - 1].d) || 1); }
    const hi = zc - Math.max(zA, zB), lo = Math.min(zA, zB) - zc;
    pr = { p0, p1, len: Pf[NP - 1].d, rel: mx - mn, gr: Math.atan(sg / (NP - 1)) * R2D, shape: mx - mn < 15 ? "тэгш (—)" : hi > 15 ? "∩ дунд нь өндөр" : lo > 15 ? "∪ дунд нь нам" : "／ нэг тийш налуу" };
    X.plotSet(0, Pf.map((p) => [+(p.d / 1000).toFixed(3), +p.z.toFixed(1)])); X.chartCfg({ lines: [{ x: +(d0 / 1000).toFixed(3), n: MKL[q], c: MKC[q] }] });
    const pts = []; for (let s = 0; s < NP; s += 4) pts.push([p0[0] + (p1[0] - p0[0]) * s / (NP - 1), p0[1] + (p1[1] - p0[1]) * s / (NP - 1)]); line.set(pts); cur.set(T, p0, p1);
  }
  function scene() {
    const q0 = clamp(+P.mk | 0, 0, 5);
    D0.mk.forEach((m, q) => { const on = q === q0; MK[q].scale.setScalar(on ? 1.4 : 1); const t = T.c2w(m.i, m.j, on ? 1.0 : 0.75); LB[q].at([t.x, t.y, t.z]).hot(on); });
    const m = D0.mk[q0]; T.place(sv, clamp(m.i + 3, 0, RW - 1), m.j);
  }
  function paint() {
    const v = P.view; T.shade(v !== "shade");
    if (v === "slope") T.recolor({ g: S, fn: (d) => SCRGB[sclOf(d)] });
    else if (v === "shade") T.recolor({ g: HS, fn: (h) => { const q = 28 + 222 * h; return [q, q * 0.99, q * 0.96]; } });
    else T.recolor(hyp(zs.min, zs.max - zs.min));
    CT.mesh.visible = v === "elev"; legend();
  }
  function legend() {
    const c = ov.ctx, W = ov.W, H = ov.H, v = P.view, LBo = { s: 11, color: "#e2e8f0" }; ovBg(ov);
    if (v === "slope") { ov.title(SM ? "Налуу, °" : "Налуугийн анги, °"); swatches(c, W, H, SCLN.map((t, q) => [t.split(" ")[0], SCOL[q]]), SM ? 2 : 1); }
    else if (v === "shade") { ov.title(SM ? "Сүүдэрлэлт" : "Сүүдэрлэлт (нар: азимут 315°, өндөр 45°)"); legendBar(c, "gray", 0, 1, 10, 8, W - 20, 14, "", LBo); }
    else { ov.title(SM ? "Өндөр, м" : `Өндөр, м · изошугам ${nf(ISO.step, 0)} м`); legendBar(c, hyp(zs.min, zs.max - zs.min), zs.min, zs.max, 10, 8, W - 20, 14, "", LBo); }
  }
  function score() {
    const good = D0.mk.map((m, q) => st.ans[q] === m.k), nOk = good.filter(Boolean).length, nA = st.ans.filter(Boolean).length, pm = new Set(st.pl.map((p) => p[0]));
    let perp = false; for (const a of st.pl) for (const b of st.pl) if (a[0] === b[0]) { const d = Math.abs(a[1] - b[1]) % 180; if (Math.min(d, 180 - d) >= 60) perp = true; }
    const c1 = nA === 6, c3 = pm.size >= 3, c5 = pop(st.vis) >= 6, sc = (c1 ? 10 : 0) + nOk * 8 + (c3 ? 15 : 0) + (perp ? 12 : 0) + (c5 ? 15 : 0);
    const det = D0.mk.map((m, q) => `${MKL[q]}: ${st.ans[q] ? RKN[st.ans[q]] : "—"} ${good[q] ? "✓" : "✗ (зөв нь: " + RKN[m.k] + ")"}`).join(" · ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 6 маркерийг бүгдийг ангилсан (${nA}/6, 10)<br>${ok(nOk === 6)} Зөв ангилал ${nOk}/6 (тус бүр 8, 48)<br><small>${det}</small><br>` +
      `${ok(c3)} ${pm.size} маркерийг дайруулан профиль бүртгэсэн (≥ 3, 15)<br>${ok(perp)} Нэг маркерт хоорондоо ≥ 60° өнцөгтэй 2 профиль татсан — хотгор (битүү), хөндий (сунасан)-г ялгах (12)<br>` +
      `${ok(c5)} ${pop(st.vis)} маркерийн заалтыг уншсан (≥ 6, 15)<br>Шалгуур (сургалтын): уул — харьцангуй өндөр > 200 м, налуу > 15°; өндөрлөг — орчноосоо өндөр, орой нь тэгш (< 5°); ` +
      "тал — налуу < 2°, хэлбэлзэл < 30 м; гүдгэр — орчноосоо +50…+150 м; хотгор — бүх профиль ∪; хөндий — нэг профиль ∪, хөндлөн чиглэлд тасралтгүй доошилно.");
    X.step(4);
  }
  return {
    title: "Дэлхийн гадаргын хэлбэр: уул, өндөрлөг, тал, гүдгэр, хотгор, хөндий",
    goal: "Нийлмэл 3D гадаргын 6 маркер (А–Е) дээр <b>үнэмлэхүй өндөр</b>, <b>харьцангуй өндөр</b>, орчноосоо өндөр/нам, налууг хэмжиж гадаргын хэлбэрийг ангилах; " +
      "маркерийг дайруулан <b>профиль</b> татаж хэлбэр бүрийн хөндлөн зүсэлтийн шинжийг (∩, ∪, налуу, тэгш) тодорхойлох.",
    kit: ["Нийлмэл гадарга 9.6 × 5.4 км (60 м нүд), 6 хэлбэр", "GPS өндөр хэмжигчтэй хэмжигч (маркер дээр)", "Профиль татагч (азимут, урт) ба 3D зүсэлт", "Изошугам, налуу, сүүдэрлэлтийн зураглал"],
    theory: "<b>Үнэмлэхүй өндөр</b> — далайн түвшнээс дээших өндөр (м). <b>Харьцангуй өндөр</b> — орчны хамгийн нам цэгээс (бэлээс) дээших өндөр. " +
      "<b>Гүдгэр (эерэг)</b> хэлбэр орчноосоо өндөр (уул, толгод, өндөрлөг), <b>хотгор (сөрөг)</b> хэлбэр нам (хотгор, хөндий).<br>" +
      "<b>Уул</b> — харьцангуй өндөр 200 м-ээс их, хажуу эгц, орой, хяртай. <b>Өндөрлөг</b> — орчноосоо өргөгдсөн, орой нь харьцангуй тэгш, захаараа эгц. " +
      "<b>Тал</b> — өндрийн хэлбэлзэл бага (< 30 м), налуу 2°-аас бага. <b>Гүдгэр (толгод)</b> — харьцангуй өндөр 200 м хүртэл, бөмбөгөр орой, зөөлөн налуу.<br>" +
      "<b>Хотгор</b> — бүх талаараа өргөгдсөн битүү нам газар. <b>Хөндий</b> — нэг чиглэлд сунасан, тэр чиглэлдээ тасралтгүй доошилдог (ус урсдаг) нам газар.<br>" +
      "Профиль — гадаргын босоо зүсэлт: хэвтээ тэнхлэг зай, босоо тэнхлэг өндөр. Нэг цэгт перпендикуляр 2 профиль нь битүү (хотгор) ба сунасан (хөндий) хэлбэрийг ялгана. " +
      "Энэ гадарга сургалтын зориулалттай (зохиомол); шалгуурын тоо — сургалтын утга.",
    safety: "Компьютерийн ажил. Хээрт өндөр хэмжихдээ (GPS, барометр) уулын эгц хажуу, хадан цохионы захад болгоомжтой байж, аянга цахилгаантай үед өндөрлөг, оройд бүү зогс.",
    steps: ["Маркерийг сонгож (эсвэл ойролцоо дарж) үнэмлэхүй, харьцангуй өндөр, налууг уншина.", "Маркерийг дайруулан профиль татаж (азимут, урт) «Профиль бүртгэх».",
      "Хотгор ба хөндийг ялгахын тулд нэг маркерт перпендикуляр 2 профиль татна.", "«Таны ангилал»-аас хэлбэрийг сонгож «Ангилал бүртгэх» — 6 маркер бүгдэд.", "«Дүгнэлт» — оноо ба зөв хариу."],
    params: [
      { k: "mk", n: "Маркер", opts: MKL.map((t, q) => [q, t + " маркер"]), v: 0 },
      { k: "cls", n: "Таны ангилал", opts: [["none", "— сонгоно уу —"]].concat(RK.map((k) => [k, RKN[k]])), v: "none" },
      { k: "paz", n: "Профилийн азимут", u: "°", min: 0, max: 175, step: 5, v: 90 },
      { k: "plen", n: "Профилийн урт", u: "км", min: 2, max: 8, step: 0.5, v: 5 },
      { k: "view", n: "Зураглал", opts: [["elev", "Өндөршил, изошугам"], ["slope", "Налуугийн анги"], ["shade", "Сүүдэрлэлт"]], v: "elev" },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 4, step: 0.5, v: 2 },
    ],
    actions: [{ k: "rec", n: "Ангилал бүртгэх", icon: "rec", pri: true }, { k: "prof", n: "Профиль бүртгэх", icon: "plus" }, { k: "new", n: "Шинэ газар", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай, км", y: "Өндөр, м", type: "line", series: [{ n: "Профиль", c: "#92400e" }] },
    cols: ["Маркер", "Бүртгэл", "Өндөр, м", "Харьц. өндөр, м", "Орчноосоо, м", "Налуу, °", "Үр дүн"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.ans = ["", "", "", "", "", ""]; st.vis = 0; st.pl = []; X.clearRows(); X.result(null); X.setParam("cls", "none"); build(); },
    onParam(k) {
      if (k === "mk") onMk(); else if (k === "paz" || k === "plen") { prof(); X.step(1); } else if (k === "view") paint(); else if (k === "hx") build();
    },
    onAction(k) {
      const q = clamp(+P.mk | 0, 0, 5), base = [MKL[q], "", nf(ms.z, 0), nf(ms.rel, 0), sgn(ms.dev), nf(ms.sl, 1)];
      if (k === "rec") { if (!RKN[P.cls]) { X.note("Эхлээд «Таны ангилал»-аас хэлбэрийг сонгоно уу", true); return; }
        st.ans[q] = P.cls; base[1] = "Ангилал"; X.row(base.concat(RKN[P.cls])); X.note(`${MKL[q]} маркер — ${RKN[P.cls]}`); X.step(3); }
      else if (k === "prof") { st.pl.push([q, +P.paz, +P.plen]); if (st.pl.length > 40) st.pl.shift(); base[1] = `Профиль ${nf(+P.paz, 0)}°, ${nf(+P.plen, 1)} км`;
        X.row(base.concat(`${pr.shape}, хэлбэлзэл ${nf(pr.rel, 0)} м`)); X.step(1);
        if (st.pl.some((a) => a[0] === q && Math.min(Math.abs(a[1] - +P.paz) % 180, 180 - Math.abs(a[1] - +P.paz) % 180) >= 60)) X.step(2); }
      else if (k === "new") { st.seed = seed0(); st.ans = ["", "", "", "", "", ""]; st.vis = 0; st.pl = []; X.setParam("cls", "none"); build(); X.note("Шинэ гадарга (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Маркер", MKL[clamp(+P.mk | 0, 0, 5)]], ["Үнэмлэхүй өндөр", nf(ms?.z, 0), "м"], ["Харьцангуй өндөр (1.5 км доторх хамгийн нам цэгээс)", nf(ms?.rel, 0), "м"],
      ["Орчноосоо (0.8–1.4 км цагирагийн дунджаас)", sgn(ms?.dev), "м"], ["Дундаж налуу (300 м радиус)", nf(ms?.sl, 1), "°"], ["Өндрийн хэлбэлзэл (1 км радиус)", nf(ms?.amp, 0), "м"],
      ["Профилийн хэлбэр", pr?.shape || "—"], ["Профилийн хэлбэлзэл", nf(pr?.rel, 0), "м"], ["Таны ангилал", RKN[st.ans[clamp(+P.mk | 0, 0, 5)]] || "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, ans: st.ans, vis: st.vis, pl: st.pl }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.ans = MKL.map((_, q) => oneOf(Array.isArray(s.ans) ? s.ans[q] : "", RK, ""));
      st.vis = Math.round(num(s.vis, 0, 63, 0));
      st.pl = arr(s.pl, 40).filter((r) => Array.isArray(r) && r.length >= 3).map((r) => [Math.round(num(r[0], 0, 5, 0)), num(r[1], 0, 175, 0), num(r[2], 2, 8, 5)]);
      if (sd !== st.seed) { st.seed = sd; build(); } else measure();
    },
    dispose() { CACHE.clear(); },
  };
};

/* ======================= hyps — дэлхийн гадаргын өндөршил (гипсометр) ======================= */
// Дэлхийн гипсографийн хүснэгт (сурах бичгийн утга, ойролцоо): [өндөр, м; түүнээс өндөр талбай, %]. 0–1 км шатыг 200, 500 м-ээр нарийвчилсан нь ойролцоо.
const HB = [[8849, 0], [5000, 0.1], [4000, 0.5], [3000, 1.6], [2000, 3.8], [1000, 8.4], [500, 14], [200, 21.3], [0, 29.2], [-200, 34.5], [-1000, 37.7], [-2000, 40.7],
  [-3000, 45.3], [-4000, 59.4], [-5000, 82.8], [-6000, 98.7], [-7000, 99.8], [-10935, 100]];
const HTAB = [-11000, -7000, -6000, -5000, -4000, -3000, -2000, -1000, 0, 1000, 2000, 3000, 4000, 5000, 9000];
const HREF = [0.2, 1.1, 15.9, 23.4, 14.1, 4.6, 3.0, 8.5, 20.8, 4.6, 2.2, 1.1, 0.4, 0.1]; // HTAB-ийн шат бүрийн талбай, % (лавлах, ойролцоо)
const HTL = ["< −7", "−7…−6", "−6…−5", "−5…−4", "−4…−3", "−3…−2", "−2…−1", "−1…0", "0…1", "1…2", "2…3", "3…4", "4…5", "> 5"];
const zOfA = (A) => { for (let q = 1; q < HB.length; q++) if (A <= HB[q][1]) { const [z0, a0] = HB[q - 1], [z1, a1] = HB[q]; return z0 + (z1 - z0) * (A - a0) / ((a1 - a0) || 1); } return -10935; };
// стандарт хэвийн тархалтын урвуу функц (Абрамовиц–Стиган 26.2.23, алдаа < 5·10⁻⁴)
const qnorm = (p) => { p = clamp(p, 1e-6, 1 - 1e-6); const t = Math.sqrt(-2 * Math.log(p < 0.5 ? p : 1 - p)), x = t - (2.515517 + 0.802853 * t + 0.010328 * t * t) /
  (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t * t * t); return p < 0.5 ? -x : x; };
const PW = 360, PH = 180, TOPO = lut("topo");
// planet — бөмбөрцөг дээрх шуугианыг талбайгаар жинлэн эрэмбэлж, Дэлхийн хүснэгтээр (earth) эсвэл хэвийн тархалтаар (uni) өндөр оноох (histogram matching)
function planet(seed, kind) {
  return memo(`pl|${seed}|${kind}`, () => {
    const N = noise(seed + 5), n = PW * PH, raw = new Float32Array(n), wt = new Float32Array(n), z = new Float32Array(n), cur = new Float32Array(201);
    for (let j = 0, k = 0; j < PH; j++) { const la = (90 - (j + 0.5) * 180 / PH) * D2R, cl = Math.cos(la), sz = Math.sin(la);
      for (let i = 0; i < PW; i++, k++) { const lo = ((i + 0.5) * 360 / PW - 180) * D2R, x = cl * Math.cos(lo), y = cl * Math.sin(lo);
        raw[k] = N.fbm(x * 1.3 + 3.1, y * 1.3 - 1.7, O5) + N.fbm(y * 1.3 + 7.3, sz * 1.3 + 2.2, O5) + N.fbm(sz * 1.3 - 4.4, x * 1.3 + 5.5, O5) + 0.3 * N.fbm(x * 4 + sz, y * 4 - sz * 2, O3);
        wt[k] = cl; } }
    const ord = Array.from({ length: n }, (_, k) => k).sort((a, b) => raw[b] - raw[a]); let tot = 0; for (let k = 0; k < n; k++) tot += wt[k];
    let acc = 0, q = 0; for (const k of ord) { const A = (acc + wt[k] / 2) / tot * 100; acc += wt[k]; z[k] = kind === "uni" ? 900 * qnorm(1 - A / 100) : zOfA(A); while (q <= 200 && q / 2 <= A) cur[q++] = z[k]; }
    while (q <= 200) cur[q++] = z[ord[n - 1]];
    return { z, wt, tot, cur };
  });
}
function hstats(PL, sea, E) {
  const { z, wt, tot } = PL, ba = new Array(E.length - 1).fill(0); let la = 0, lz = 0, oz = 0, az = 0, mx = -Infinity, mn = Infinity;
  for (let k = 0; k < z.length; k++) { const v = z[k], w = wt[k]; az += w * v; if (v > sea) { la += w; lz += w * (v - sea); } else oz += w * (sea - v); if (v > mx) mx = v; if (v < mn) mn = v;
    const b = classOf(v, E); if (b >= 0) ba[b] += w; }
  return { land: la / tot * 100, lmean: la ? lz / la : NaN, omean: tot - la > 0 ? oz / (tot - la) : NaN, mean: az / tot - sea, max: mx - sea, min: mn - sea, bands: ba.map((v) => v / tot * 100) };
}
const hcol = (z, sea) => { const t = z < sea ? -clamp((sea - z) / 9000, 0, 1) : clamp((z - sea) / 6500, 0, 1), q = Math.round((t + 1) / 2 * 255) * 3; return [TOPO[q], TOPO[q + 1], TOPO[q + 2]]; };
M.hyps = (X, K, B, G) => {
  const P = X.p, ov = ovl(X, K, 50), SM = K.small, NS = 1000, st = { seed: seed0(), gen: 1, sn: 0, sN: 0, cv: 0, log: [] };
  const X0 = 0.7, LX = 6.6, ZD = 1.0, Z0 = -1.05, VK = 0.00023, YB = 0.55, yOf = (z) => YB + (z + 11000) * VK, zE = (z) => (z === "tab" ? 0 : z === 1000 ? 1 : 2);
  let PL = null, hs = null, sm = null, E = HTAB, solid = null, water = null, xs = X0;
  const off = document.createElement("canvas"); off.width = PW; off.height = PH; const oc = off.getContext("2d"), im = oc.createImageData(PW, PH);
  const globe = G.globe({ r: 2.2, at: [-4.4, 2.75, -0.3], tag: "Зохиомол гариг — гипсометрийн өнгө (өндрийн шат)",
    paint: (c, W, H) => c.drawImage(off, 0, 0, W, H) });
  const pts = G.parts(NS, { size: 0.075, parent: globe.spin }), mSolid = X.mat("#8a6a4c", { r: 0.8 }), mWater = K.own("#2b7fc4", { op: 0.72, r: 0.2 });
  K.put(X.box(LX + 1.5, 5.0, 0.05, "#0f172a"), X0 + LX / 2 - 0.3, 0, Z0 - 0.08);
  for (let z = -10000; z <= 8000; z += 2000) { K.put(X.box(LX, 0.014, 0.014, z ? "#475569" : "#94a3b8"), X0 + LX / 2, yOf(z), Z0 - 0.04);
    K.put(K.text(`${z > 0 ? "+" : ""}${z / 1000} км`, { h: 0.26, color: "#e2e8f0" }), X0 - 0.5, yOf(z), Z0 - 0.03); }
  for (const A of [0, 25, 50, 75, 100]) K.put(K.text(`${A} %`, { h: 0.26, color: "#e2e8f0" }), X0 + LX * A / 100, YB - 0.2, Z0 - 0.03);
  K.put(K.text("Талбай (дээрээс хуримтлагдсан), %", { h: 0.24, color: "#93c5fd" }), X0 + LX / 2, YB - 0.44, Z0 - 0.03);
  const seaP = K.put(X.box(LX + 0.1, 0.02, ZD + 0.12, K.own("#38bdf8", { op: 0.35 })), X0 + LX / 2, yOf(0), Z0 + ZD / 2);
  const rod = K.rod(0.028, "#f97316"); K.put(rod); const lbl = K.label("", [0, 0, 0], { cls: "hot" });
  const stp = () => (P.step === "tab" ? "tab" : +P.step === 2000 ? 2000 : 1000);
  function edges() {
    const s = stp(); if (s === "tab") return HTAB; let mn = Infinity, mx = -Infinity; for (const v of PL.z) { if (v < mn) mn = v; if (v > mx) mx = v; }
    const e = []; for (let v = Math.floor(mn / s) * s; v < mx; v += s) e.push(v); e.push(Math.ceil(mx / s) * s); if (e.length < 2) e.push(e[0] + s); return e;
  }
  function build() {
    PL = planet(st.seed, P.kind); if (solid) solid.geometry.dispose(); else { solid = new T3.Mesh(new T3.BufferGeometry(), mSolid); solid.castShadow = solid.receiveShadow = true; K.put(solid); }
    const s = new T3.Shape(); s.moveTo(X0, YB); for (let q = 0; q <= 200; q++) s.lineTo(X0 + LX * q / 200, yOf(PL.cur[q])); s.lineTo(X0 + LX, YB); s.closePath();
    solid.geometry = new T3.ExtrudeGeometry(s, { depth: ZD, bevelEnabled: false }); solid.position.z = Z0; X.tag(solid, "Гипсографийн муруй (3D): хэвтээ — талбай, босоо — өндөр");
    refresh();
  }
  function refresh() {
    const sea = +P.sea; E = edges(); hs = hstats(PL, sea, E);
    for (let k = 0, D = im.data; k < PL.z.length;
      k++) { const v = PL.z[k], b = classOf(v, E), mid = b >= 0 ? (E[b] + E[b + 1]) / 2 : v, c = v > sea ? hcol(Math.max(mid, sea + 1), sea) : hcol(Math.min(mid, sea - 1), sea);
      D[k * 4] = c[0]; D[k * 4 + 1] = c[1]; D[k * 4 + 2] = c[2]; D[k * 4 + 3] = 255; }
    oc.putImageData(im, 0, 0); globe.repaint();
    // далайн түвшин ба усны эзлэхүүн (муруйн доорх хэсэг)
    let q0 = 0; while (q0 <= 200 && PL.cur[q0] > sea) q0++; const ys = yOf(sea); xs = X0 + LX * Math.min(q0, 200) / 200;
    if (q0 > 0 && q0 <= 200) { const a = PL.cur[q0 - 1], b = PL.cur[q0]; xs = X0 + LX * (q0 - 1 + (a - sea) / ((a - b) || 1)) / 200; }
    if (water) water.geometry.dispose(); else { water = new T3.Mesh(new T3.BufferGeometry(), mWater); water.renderOrder = 2; K.put(water); }
    if (q0 <= 200) { const s = new T3.Shape(); s.moveTo(xs, ys); for (let q = q0; q <= 200; q++) s.lineTo(X0 + LX * q / 200, yOf(PL.cur[q])); s.lineTo(X0 + LX, ys); s.closePath();
      water.geometry = new T3.ExtrudeGeometry(s, { depth: ZD * 0.96, bevelEnabled: false }); water.visible = true; } else { water.geometry = new T3.BufferGeometry(); water.visible = false; }
    water.position.z = Z0 + 0.02; seaP.position.y = ys; K.seg(rod, [xs, YB, Z0 + ZD + 0.03], [xs, ys + 0.5, Z0 + ZD + 0.03]);
    lbl.at([xs, ys + 0.75, Z0 + ZD]).set(`Хуурай газар ${nf(hs.land, 1)} %`);
    if (st.sn) sample(); else { for (let q = 0; q < NS; q++) pts.hide(q); pts.flush(); sm = null; }
    chart(); legend();
  }
  function sample() {
    const n = st.sN, sea = +P.sea, R = rng((Math.imul(st.seed, 2654435761) + st.sn * 97 + 13) >>> 0); let nl = 0, lz = 0;
    for (let q = 0; q < n; q++) { const la = Math.asin(2 * R() - 1) * R2D, lo = R() * 360 - 180, i = clamp(Math.floor((lo + 180) / 360 * PW), 0, PW - 1), j = clamp(Math.floor((90 - la) / 180 * PH), 0, PH - 1);
      const z = PL.z[j * PW + i], land = z > sea; if (land) { nl++; lz += z - sea; } const v = globe.ll(la, lo, 1.015); pts.set(q, v.x, v.y, v.z); pts.col(q, land ? "#ef4444" : "#f8fafc"); }
    for (let q = n; q < NS; q++) pts.hide(q); pts.flush(); sm = { n, land: nl / Math.max(1, n) * 100, lmean: nl ? lz / nl : NaN };
  }
  function bandLab(b) { if (E === HTAB) return HTL[b]; const v = E[b] / 1000; return (v > 0 ? "+" : "") + nf(v, 0); }
  function chart() {
    if (P.chart === "curve") { X.bars(null);
      X.chartCfg({ x: "Талбай (дээрээс хуримтлагдсан), %", y: "Өндөр, м", series: [{ n: "Загвар (тор)", c: "#92400e" }, { n: "Дэлхий (лавлах)", c: "#2563eb" }],
        lines: [{ y: +P.sea, n: "Далайн түвшин", c: "#0891b2" }] });
      X.plotSet(0, Array.from({ length: 101 }, (_, q) => [q, Math.round(PL.cur[q * 2])])); X.plotSet(1, HB.map(([z, a]) => [a, z])); }
    else { X.chartCfg({ x: E === HTAB ? "Өндрийн шат, км" : "Шатны доод хил, км", y: "Талбай, %", lines: [] });
      X.bars(hs.bands.map((v, b) => [bandLab(b), +v.toFixed(2), r2h(hcol((E[b] + E[b + 1]) / 2, +P.sea))])); }
  }
  function legend() {
    const c = ov.ctx, W = ov.W, sea = +P.sea; ovBg(ov); ov.title(SM ? "Өндөр, км" : `Гипсометрийн өнгө, км (далайн түвшин ${sgn(sea)} м)`);
    const x0 = 10, w = W - 20, X1 = (v) => x0 + (v + 8) / 14 * w; for (let q = 0; q < 56; q++) { const v = -8 + 14 * (q + 0.5) / 56; c.fillStyle = r2h(hcol(v * 1000, 0));
      c.fillRect(x0 + w * q / 56, 8, w / 56 + 0.8, 14); }
    c.strokeStyle = "#475569"; c.strokeRect(x0 + 0.5, 8.5, w - 1, 13); c.fillStyle = "#e2e8f0"; c.font = FNT(11, 600); c.textAlign = "center"; c.textBaseline = "top";
    for (const v of SM ? [-8, -4, 0, 4] : [-8, -6, -4, -2, 0, 2, 4, 6]) c.fillText(v > 0 ? "+" + v : String(v).replace("-", "−"), clamp(X1(v), x0 + 8, x0 + w - 8), 25);
  }
  function score() {
    const Lg = st.log, g0 = Lg.filter((r) => r[2] === 0), sp = Lg.filter((r) => r[2] > 0), ns = new Set(sp.map((r) => r[2]));
    const c1 = g0.some((r) => r[4] === 0), c2 = !!st.cv, c3 = ns.size >= 3, c4 = g0.some((r) => r[1] < 0) && g0.some((r) => r[1] > 0), c5 = new Set(g0.map((r) => r[0])).size >= 2;
    const c6 = new Set(g0.filter((r) => r[0] === "earth").map((r) => r[5])).size >= 2, sc = (c1 ? 15 : 0) + (c2 ? 10 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0) + (c6 ? 15 : 0);
    const e0 = PL && P.kind === "earth" ? hstats(planet(st.seed, "earth"), 0, HTAB) : null, mae = e0 ? e0.bands.reduce((s, v, b) => s + Math.abs(v - HREF[b]), 0) / HREF.length : NaN;
    const se = sp.slice(-6).map((r) => `N = ${r[2]}: ${nf(r[3], 1)} % (тороос ${sgn(r[3] - r[6], 1)}; онолын ±${nf(100 * Math.sqrt(Math.max(0.01, r[6] / 100 * (1 - r[6] / 100)) / r[2]), 1)})`).join("; ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Бүх тороор сурах бичгийн 14 шатаар хэмжсэн (15)<br>${ok(c2)} Гипсографийн муруйг байгуулж харсан (10)<br>` +
      `${ok(c3)} ${ns.size} өөр хэмжээтэй цэгэн түүвэр (≥ 3, 20)${se ? " — " + se : ""}<br>${ok(c4)} Далайн түвшинг буулгаж (−) ба өргөж (+) хэмжсэн (20)<br>` +
      `${ok(c5)} Хоёр оргилт (Дэлхий) ба нэг оргилт гаригийг харьцуулсан (20)<br>${ok(c6)} Дэлхийн загварыг 2 өөр гариг (seed) дээр давтсан — тархалт байршлаас үл хамаарна (15)<br>` +
      (e0 ? `Загвар (далайн түвшин 0): хуурай газар ${nf(e0.land, 1)} % (лавлах ≈ 29 %), дундаж өндөр ${nf(e0.lmean, 0)} м (≈ 840–875 м), далайн дундаж гүн ${nf(e0.omean, 0)} м ` +
        `(≈ 3 700 м), бүх гадарга ${nf(e0.mean, 0)} м (≈ −2 400 м); 14 шатны лавлахаас дундаж зөрүү ${nf(mae, 2)} п.н.` : "Нэг оргилт загвар: лавлах утга байхгүй (зохиомол)."));
    X.step(5);
  }
  return {
    title: "Дэлхийн гадаргын өндөршил: гипсометрийн зураг ба муруй",
    goal: "Зохиомол гарагийн (Дэлхийн <b>гипсографийн хүснэгтээр</b> тохируулсан) өндрийн тороос өндрийн шат бүрийн <b>талбайн хувь</b>, хуурай газар ба далайн эзлэх хувь, " +
      "хуурай газрын <b>дундаж өндөр</b>, далайн <b>дундаж гүн</b>-ийг тооцох; гипсографийн муруй байгуулах; цэгэн түүврээр талбай үнэлэх; далайн түвшний өөрчлөлтийн нөлөөг хэмжих.",
    kit: ["Зохиомол гариг 360 × 180 нүд (1° — өргөргөөр талбайг cos φ-ээр жинлэнэ)", "Гипсометрийн өнгөт бөмбөрцөг", "3D гипсографийн муруй (усны эзлэхүүнтэй)",
      "Цэгэн түүвэр (50–1 000 цэг)", "Далайн түвшний тохируулга (−150…+150 м)"],
    theory: "<b>Гипсометрийн (өндөршил-гүний) зураг</b> — өндөр, гүнийг шатаар өнгөлсөн зураг (хуурай газар ногооноос хүрэн, цагаан; далай цайвараас хар хөх). " +
      "<b>Гипсографийн муруй</b> — тухайн өндрөөс дээш орших талбайн хуримтлагдсан хувь (хэвтээ) ба өндөр (босоо).<br>" +
      "Дэлхийн тархалт <b>хоёр оргилт</b>: эх газрын царцдас (0–1 км, ≈ 21 %) ба далайн ёроол (−4…−5 км, ≈ 23 %) — эх газрын (боржин) ба далайн (базальт) царцдасын нягт, " +
      "зузааны ялгаа (изостаз). Лавлах (ойролцоо): хуурай газар ≈ 29 %, дундаж өндөр ≈ 840–875 м, далайн дундаж гүн ≈ 3 700 м, бүх гадаргын дундаж ≈ −2 400 м; " +
      "хамгийн өндөр 8 849 м (Жомолунгма), хамгийн гүн ≈ −10 935 м (Марианы гүн суваг).<br>" +
      "Талбайн жин: өргөрөг φ-ийн нүдний талбай ∝ cos φ. <b>Цэгэн түүвэр</b>: N санамсаргүй цэгийн хэдэн хувь нь хуурай газарт буусан — стандарт алдаа ≈ 100·√(p(1 − p)/N) %.<br>" +
      "Энэ гариг зохиомол: газрын байршил санамсаргүй, харин өндрийн тархалтыг Дэлхийн хүснэгтэд тааруулсан (шат доторх тархалт шугаман — ойролцоо). " +
      "Нэг оргилт загвар (σ = 900 м) — Сугар гаригийн гадаргатай төстэй зохиомол тархалт.",
    safety: "Компьютерийн ажил. Далайн түвшний өсөлтийн загварын үр дүнг эрэг орчмын нутгийн бодит үерийн эрсдэлийн дүгнэлт болгон бүү ашигла — бодит тооцоонд нарийвчилсан DEM хэрэгтэй.",
    steps: ["«Сурах бичгийн 14 шат»-аар шатны талбайн хувийг (багана) харж «Хэмжилт бүртгэх».", "«Гипсографийн муруй» графикт шилжиж, муруйн хоёр тэгш хэсгийг (эх газар, далайн ёроол) олно.",
      "N = 50, 200, 1 000 цэгээр «Цэгэн түүвэр» авч, тороос зөрүүг харьцуулна.",
      "Далайн түвшинг −120 м (мөстлөг) ба +70 м болгож бүртгэнэ.", "Нэг оргилт гаригтай харьцуулж, өөр гариг дээр давтана.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "kind", n: "Гарагийн загвар", opts: [["earth", "Дэлхий (хоёр оргилт тархалт)"], ["uni", "Нэг оргилт (зохиомол, Сугартай төстэй)"]], v: "earth" },
      { k: "step", n: "Өндрийн шат", opts: [["tab", "Сурах бичгийн 14 шат"], [1000, "1 000 м"], [2000, "2 000 м"]], v: "tab" },
      { k: "chart", n: "График", opts: [["bars", "Шатны талбай (багана)"], ["curve", "Гипсографийн муруй"]], v: "bars" },
      { k: "sea", n: "Далайн түвшин", u: "м", min: -150, max: 150, step: 10, v: 0 },
      { k: "ns", n: "Түүврийн цэгийн тоо", min: 50, max: 1000, step: 50, v: 200 },
      { k: "spin", n: "Бөмбөрцгийг эргүүлэх", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "samp", n: "Цэгэн түүвэр авах", icon: "plus" }, { k: "new", n: "Шинэ гариг", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Өндрийн шат, км", y: "Талбай, %", type: "line", series: [] },
    cols: ["Загвар", "Далайн түвшин, м", "Арга", "Хуурай газар, %", "Хуурай газрын дундаж, м", "Далайн дундаж гүн, м", "Бүх гадаргын дундаж, м", "Зөрүү, п.н."],
    view: K.view({ w: 15.6, h: 6.4, target: [0, K.small ? 3.4 : 2.7, 0], dir: [0, 0.32, 1] }),
    reset() { st.seed = seed0(); st.gen = 1; st.sn = st.sN = st.cv = 0; st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind") { build(); X.step(4); } else if (k === "sea") { refresh(); X.step(3); }
      else if (k === "step" || k === "chart") { refresh(); if (P.chart === "curve") { st.cv = 1; X.step(1); } }
    },
    onAction(k) {
      const KN = P.kind === "earth" ? "Дэлхий" : "Нэг оргилт", sea = +P.sea;
      if (k === "rec") { const ref = P.kind === "earth" && sea === 0 ? sgn(hs.land - 29.2, 1) : "—";
        X.row([KN, sgn(sea), `Бүх тор, ${E === HTAB ? "14 шат" : stp() + " м шат"}`, nf(hs.land, 1), nf(hs.lmean, 0), nf(hs.omean, 0), nf(hs.mean, 0), ref]);
        st.log.push([P.kind, sea, 0, +hs.land.toFixed(2), zE(stp()), st.gen, +hs.land.toFixed(2)]); if (st.log.length > 60) st.log.shift(); X.step(0); if (sea) X.step(3); }
      else if (k === "samp") { st.sn++; st.sN = Math.round(clamp(+P.ns, 50, 1000)); sample();
        X.row([KN, sgn(sea), `Түүвэр N = ${sm.n}`, nf(sm.land, 1), nf(sm.lmean, 0), "—", "—", sgn(sm.land - hs.land, 1)]);
        st.log.push([P.kind, sea, sm.n, +sm.land.toFixed(2), zE(stp()), st.gen, +hs.land.toFixed(2)]); if (st.log.length > 60) st.log.shift();
        X.note(`Түүвэр: ${sm.n} цэгийн ${nf(sm.land, 1)} % нь хуурай газарт`); X.step(2); }
      else if (k === "new") { st.seed = seed0(); st.gen++; st.sn = st.sN = 0; build(); X.note("Шинэ гариг (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt) { if (P.spin) globe.spin.rotation.y += clamp(dt, 0, 0.05) * 0.15; },
    read: () => [["Хуурай газар", nf(hs?.land, 1), "%"], ["Далай", nf(hs ? 100 - hs.land : NaN, 1), "%"], ["Хуурай газрын дундаж өндөр", nf(hs?.lmean, 0), "м"],
      ["Далайн дундаж гүн", nf(hs?.omean, 0), "м"], ["Бүх гадаргын дундаж өндөр", nf(hs?.mean, 0), "м"], ["Хамгийн өндөр цэг", nf(hs?.max, 0), "м"], ["Хамгийн гүн цэг", nf(hs?.min, 0), "м"],
      ["Цэгэн түүвэр: хуурай газар", sm ? `${nf(sm.land, 1)} % (N = ${sm.n})` : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, gen: st.gen, sn: st.sn, sN: st.sN, cv: st.cv, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.gen = Math.round(num(s.gen, 1, 1e6, 1)); st.sn = Math.round(num(s.sn, 0, 1e6, 0)); st.sN = Math.round(num(s.sN, 0, 1000, 0)); if (st.sN < 50) st.sn = 0; st.cv = s.cv ? 1 : 0;
      st.log = arr(s.log, 60).filter((r) => Array.isArray(r) && r.length >= 7).map((r) => [oneOf(r[0], ["earth", "uni"], "earth"), num(r[1], -150, 150, 0), Math.round(num(r[2], 0, 1000, 0)),
        num(r[3], 0, 100, 0), Math.round(num(r[4], 0, 2, 0)), Math.round(num(r[5], 1, 1e6, 1)), num(r[6], 0, 100, 0)]);
      if (sd !== st.seed) { st.seed = sd; build(); } else refresh();
    },
    dispose() { CACHE.clear(); solid?.geometry.dispose(); water?.geometry.dispose(); },
  };
};

/* ======================= slope — изошугамтай зураг дээр налуу хэмжих ======================= */
const SW = 161, SH = 91, SC = 24; // 3.84 × 2.16 км
const MSC = [[10000, "1:10 000"], [25000, "1:25 000"], [50000, "1:50 000"]], MSN = { 10000: "1:10 000", 25000: "1:25 000", 50000: "1:50 000" };
const SKN = ["hill", "valley", "mount", "basin"], SKOPT = SKN.map((k) => [k, TKN[k]]);
// нивелирийн рейк (улаан/цагаан судалтай, суурь y = 0)
const staff = (K, c) => K.sculpt("gd-staff|" + c, (s) => { for (let q = 0; q < 8; q++) s.box(0.045, 0.075, 0.022, 0, 0.02 + q * 0.075, 0, q % 2 ? "#f8fafc" : c); s.box(0.07, 0.02, 0.07, 0, 0, 0, "#1f2937"); });
// зургийн хүрээ (самбарын канвас 1024 × 640): газрын зураг 720 × 405
const MX = 16, MY = 16, MWp = 720, MHp = 405;
function drawContours(c, ISO, w, h, idx5, col = "#b5651d") {
  const sx = MWp / (w - 1), sy = MHp / (h - 1); c.save(); c.beginPath(); c.rect(MX, MY, MWp, MHp); c.clip(); c.lineJoin = "round";
  ISO.lines.forEach((ln, q) => { const big = Math.abs(ISO.lv[q] / idx5 - Math.round(ISO.lv[q] / idx5)) < 1e-6; c.strokeStyle = big ? "#7c3f12" : col; c.lineWidth = big ? 2.2 : 1;
    c.beginPath(); ln.forEach(([x, y], k) => (k ? c.lineTo(MX + x * sx, MY + y * sy) : c.moveTo(MX + x * sx, MY + y * sy))); c.stroke(); });
  let nl = 0; c.font = FNT(13, 800); c.textAlign = "center"; c.textBaseline = "middle";
  ISO.lines.forEach((ln, q) => { const big = Math.abs(ISO.lv[q] / idx5 - Math.round(ISO.lv[q] / idx5)) < 1e-6; if (!big || ln.length < 24 || nl > 16) return; nl++;
    const p = ln[ln.length >> 1], s = nf(ISO.lv[q], 0), x = MX + p[0] * sx, y = MY + p[1] * sy; c.lineWidth = 4; c.strokeStyle = "#fbf7ee"; c.strokeText(s, x, y); c.fillStyle = "#7c3f12"; c.fillText(s, x, y); });
  c.restore();
}
M.slope = (X, K, B, G) => {
  const st = { seed: seed0(), log: [], ss: 0 }, P = X.p;
  let T = null, tKey = "", g = null, ISO = null, CT = null, A = null, Bp = null, ab = null, rdB = null;
  const bd = G.board(1024, 640, { w: 6.4, at: [4.6, 0, 0.55], tilt: -0.42, title: "Изошугамтай газрын зураг" }), c = bd.ctx;
  const sA = staff(K, "#dc2626"), sB = staff(K, "#2563eb"), wk = walker(K, "#f97316", 0.16), legH = K.trace(1, "#f8fafc", 0.012), legV = K.trace(1, "#facc15", 0.014);
  const hyp3 = K.trace(1, "#22c55e", 0.016), lA = K.label("A", [0, 0, 0], { cls: "hot" }), lB = K.label("B", [0, 0, 0], { cls: "hot" }), lT = K.label("", [0, 0, 0], { wide: true });
  const Msc = () => (+P.scale === 10000 || +P.scale === 50000 ? +P.scale : 25000), ci = () => clamp(+P.ci || 5, 2.5, 20);
  function build() {
    g = demK(st.seed, oneOf(P.kind, SKN, "hill"), SW, SH, SC); const key = String(P.hx);
    if (!T || key !== tKey) { T?.dispose(); tKey = key; CT = null;
      T = G.terrain(g, { size: 9, hx: +P.hx, at: [-3.3, 0, -0.2], color: "elev", pick: onPick, tag: "Газрын гадарга — дарж A эсвэл B цэг сонгоно" }); T.g.add(sA, sB, wk); }
    else T.set(g, { rebase: true });
    const s = gstats(g); T.recolor(hyp(s.min, s.max - s.min)); iso();
  }
  function iso() { ISO = isoLines(g, null, ci()); if (CT) CT.set(ISO.lines); else CT = T.segs(ISO.lines, "#5b3a1e", { op: 0.5 }); measure(); }
  function onPick(i, j) { const u = Math.round(i / (g.w - 1) * 100), v = Math.round(j / (g.h - 1) * 100);
    if (P.pk === "B") { X.setParam("bx", u); X.setParam("by", v); } else { X.setParam("ax", u); X.setParam("ay", v); } measure(); X.step(0); }
  // цэгийн изошугамын уншлага: доод түвшин, доод/дээд шугам хүртэлх зай (мм), заложение (мм)
  function readPt(i, j) {
    const z = bil(g, i, j), h = ci(), Mv = Msc(), gx = (bil(g, i + 1, j) - bil(g, i - 1, j)) / (2 * SC), gy = (bil(g, i, j + 1) - bil(g, i, j - 1)) / (2 * SC), gr = Math.hypot(gx, gy);
    const spM = Math.min(5000, h / Math.max(gr, 1e-6)), spmm = spM * 1000 / Mv, lo = Math.floor(z / h) * h, f = (z - lo) / h;
    return { i, j, z, lo, dLo: f * spmm, dUp: (1 - f) * spmm, spM, spmm, ang: Math.atan(h / spM) * R2D, ux: gr > 1e-9 ? gx / gr : 1, uy: gr > 1e-9 ? gy / gr : 0 };
  }
  function measure() {
    A = readPt(pctI(g, P.ax), pctJ(g, P.ay)); Bp = readPt(pctI(g, P.bx), pctJ(g, P.by));
    const dh = Bp.z - A.z, d = Math.hypot(Bp.i - A.i, Bp.j - A.j) * SC, Pf = profile(g, [A.i, A.j], [Bp.i, Bp.j], 80); let mx = 0;
    for (let s = 1; s < Pf.length; s++) { const dd = Pf[s].d - Pf[s - 1].d; if (dd > 0) mx = Math.max(mx, Math.abs(Pf[s].z - Pf[s - 1].z) / dd); }
    ab = { dh, d, mm: d * 1000 / Msc(), ang: d > 0 ? Math.atan(Math.abs(dh) / d) * R2D : 0, pct: d > 0 ? Math.abs(dh) / d * 100 : 0, mx: Math.atan(mx) * R2D };
    scene(); chart(); draw();
  }
  function scene() {
    T.place(sA, A.i, A.j); T.place(sB, Bp.i, Bp.j); T.place(wk, clamp(A.i - 3, 0, SW - 1), A.j);
    const pa = T.c2w(A.i, A.j, 0.02), pb = T.c2w(Bp.i, Bp.j, 0.02), lo = pa.y <= pb.y ? pa : pb, hi = lo === pa ? pb : pa, cn = new T3.Vector3(hi.x, lo.y, hi.z);
    legH.set([lo, cn]); legV.set([cn, hi]); hyp3.set([lo, hi]);
    const ta = T.c2w(A.i, A.j, 0.75), tb = T.c2w(Bp.i, Bp.j, 0.75); lA.at([ta.x, ta.y, ta.z]); lB.at([tb.x, tb.y, tb.z]);
    lT.at([(lo.x + hi.x) / 2, Math.max(lo.y, hi.y) + 0.35, (lo.z + hi.z) / 2]).set(ab.d > 0 ? "Δh ба d → tan α = Δh / d" : "A ба B давхацсан");
  }
  function chart() {
    const h = ci(), Mv = Msc(), pts = []; for (let a = 1; a <= 30; a += 0.5) pts.push([a, +(h / Math.tan(a * D2R) * 1000 / Mv).toFixed(2)]);
    X.chartCfg({ series: [{ n: `Налуугийн масштаб (h = ${nf(h, 1)} м, ${MSN[Mv]})`, c: "#7c3f12" }],
      lines: rdB ? [{ x: +rdB.ang.toFixed(2), n: `≈ ${nf(rdB.ang, 1)}°`, c: "#2563eb" }, { y: +rdB.spmm.toFixed(2), n: `B: ${nf(rdB.spmm, 1)} мм`, c: "#2563eb" }] : [] });
    X.plotSet(0, pts);
  }
  function draw() {
    const Mv = Msc(), h = ci(), s = gstats(g), pxm = MWp / (3840 * 1000 / Mv), sx = MWp / (SW - 1), sy = MHp / (SH - 1);
    c.fillStyle = "#e7e5e4"; c.fillRect(0, 0, 1024, 640); c.fillStyle = "#fbf7ee"; c.fillRect(MX, MY, MWp, MHp);
    GK.drawGrid(c, g, (v) => { const q = hyp(s.min, s.max - s.min)(v); return [q[0], q[1], q[2], 70]; }, MX, MY, MWp, MHp, { smooth: true });
    drawContours(c, ISO, SW, SH, h * 5); c.strokeStyle = "#1f2937"; c.lineWidth = 2; c.strokeRect(MX, MY, MWp, MHp);
    const ax = MX + A.i * sx, ay = MY + A.j * sy, bx = MX + Bp.i * sx, by = MY + Bp.j * sy;
    c.setLineDash([10, 7]); c.strokeStyle = "#111827"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.setLineDash([]);
    if (rdB) { const L2 = Math.min(160, rdB.spmm * pxm) / 2; c.strokeStyle = "#2563eb"; c.lineWidth = 3; c.beginPath(); c.moveTo(bx - rdB.ux * L2, by - rdB.uy * L2); c.lineTo(bx + rdB.ux * L2, by + rdB.uy * L2);
      c.stroke(); }
    for (const [x, y, t, col] of [[ax, ay, "A", "#dc2626"], [bx, by, "B", "#2563eb"]]) { c.fillStyle = col; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 2.5; c.stroke();
      c.font = FNT(22, 900); c.textAlign = "left"; c.textBaseline = "bottom"; c.lineWidth = 5; c.strokeStyle = "#ffffff"; c.strokeText(t, x + 10, y - 6); c.fillText(t, x + 10, y - 6); }
    // баруун самбар: масштаб, изошугамын алхам, масштабын шугам, хойд зүг
    c.fillStyle = "#ffffff"; c.fillRect(752, 16, 256, 405); c.strokeStyle = "#94a3b8"; c.lineWidth = 1.5; c.strokeRect(752, 16, 256, 405);
    KIT.tx(c, "Газрын зураг", 768, 44, { s: 24, w: 800, c: "#0f172a" }); KIT.tx(c, MSN[Mv], 768, 84, { s: 30, w: 900, c: "#7c3f12" });
    KIT.tx(c, `Изошугам: h = ${nf(h, 1)} м`, 768, 124, { s: 19, c: "#334155", max: 228 }); KIT.tx(c, `Тод шугам: ${nf(h * 5, 0)} м тутам`, 768, 152, { s: 17, c: "#64748b", max: 228 });
    KIT.tx(c, `1 мм = ${nf(Mv / 1000, 0)} м газарт`, 768, 182, { s: 17, c: "#64748b", max: 228 }); scaleBar(c, 772, 214, pxm * 1000 / Mv, 200);
    northArrow(c, 968, 300, 26); KIT.tx(c, "A, B — хэмжих цэг", 768, 352, { s: 16, c: "#334155", max: 228 }); KIT.tx(c, "Өндрийг изошугамаар", 768, 378, { s: 16, c: "#334155", max: 228 });
    KIT.tx(c, "интерполяцлана", 768, 400, { s: 16, c: "#334155", max: 228 });
    // доод самбар: налуугийн масштаб (заложение — изошугам хоорондын зай, мм)
    const bx0 = 16, by0 = 436, bw = 992, bh = 188, base = by0 + bh - 34, AG = [0.5, 1, 2, 3, 4, 5, 7, 10, 15, 20, 30], step = (bw - 120) / (AG.length - 1);
    c.fillStyle = "#ffffff"; c.fillRect(bx0, by0, bw, bh); c.strokeStyle = "#94a3b8"; c.strokeRect(bx0, by0, bw, bh);
    KIT.tx(c, `Налуугийн масштаб (h = ${nf(h, 1)} м, ${MSN[Mv]}): босоо зураас — изошугам хоорондын зай`, bx0 + 14, by0 + 22, { s: 17, w: 800, c: "#0f172a", max: bw - 28 });
    c.strokeStyle = "#7c3f12"; c.lineWidth = 2; c.beginPath(); c.moveTo(bx0 + 60, base); c.lineTo(bx0 + 60 + step * (AG.length - 1), base); c.stroke();
    const tops = AG.map((a, q) => { const mm = h / Math.tan(a * D2R) * 1000 / Mv, hp = Math.min(bh - 70, mm * pxm), x = bx0 + 60 + step * q;
      c.beginPath(); c.moveTo(x, base); c.lineTo(x, base - hp); c.stroke(); KIT.tx(c, `${a}°`, x, base + 16, { s: 15, c: "#334155", a: "center" });
      if (mm * pxm > bh - 70) KIT.tx(c, "↑", x + 8, base - hp + 8, { s: 15, c: "#b91c1c" }); return [x, base - hp]; });
    c.beginPath(); tops.forEach(([x, y], q) => (q ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    if (rdB) { const hp = Math.min(bh - 70, rdB.spmm * pxm), x = bx0 + 60 + step * (AG.length - 1) + 30; c.strokeStyle = "#2563eb"; c.lineWidth = 4; c.beginPath(); c.moveTo(x, base); c.lineTo(x, base - hp); c.stroke();
      KIT.tx(c, "B", x, base + 16, { s: 15, w: 900, c: "#2563eb", a: "center" }); }
    bd.dirty();
  }
  function check() {
    const ans = +P.ans, ansP = +P.ansP, acl = clamp(+P.acls | 0, 0, 5), cl = sclOf(ab.ang), okA = Math.abs(ans - ab.ang) <= Math.max(1, ab.ang * 0.1);
    const okP = Math.abs(ansP - ab.pct) <= Math.max(1.5, ab.pct * 0.1), okC = acl === cl, all = okA && okP && okC;
    X.row([`${MSN[Msc()]}, h ${nf(ci(), 1)} м`, "Тооцоо шалгах", nf(Math.abs(ab.dh), 1), nf(ab.d, 0), `${nf(ans, 1)} / ${nf(ab.ang, 1)} ${ok(okA)}`, `${nf(ansP, 0)} / ${nf(ab.pct, 1)} ${ok(okP)}`,
      `${SCLN[cl]} ${ok(okC)}`, `${ok(all)} (шугамын дагуу max ${nf(ab.mx, 1)}°)`]);
    st.log.push([Msc(), ci(), oneOf(P.kind, SKN, "hill"), okA ? 1 : 0, okP ? 1 : 0, okC ? 1 : 0, +ab.ang.toFixed(2), +ab.mx.toFixed(2)]); if (st.log.length > 40) st.log.shift();
    X.note(all ? "Зөв! Налуу, хувь, ангилал таарлаа" : `Зөрүүтэй: α = ${nf(ab.ang, 1)}°, ${nf(ab.pct, 1)} %`, !all); X.step(3);
  }
  function score() {
    const Lg = st.log, nA = Lg.filter((r) => r[3]).length, nP = Lg.filter((r) => r[4]).length, nC = Lg.filter((r) => r[5]).length;
    const c1 = nA >= 3, c2 = nP >= 2, c3 = nC >= 3, c4 = st.ss >= 2, c5 = new Set(Lg.map((r) => r[0] + "|" + r[1])).size >= 2, c6 = new Set(Lg.map((r) => r[2])).size >= 2;
    const sc = (c1 ? 30 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0), last = Lg[Lg.length - 1];
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Налуугийн өнцгийг ${nA} удаа зөв тооцсон (±1°, ≥ 3, 30)<br>${ok(c2)} Налуугийн хувийг ${nP} удаа зөв тооцсон (≥ 2, 15)<br>` +
      `${ok(c3)} Налууг ${nC} удаа зөв ангилсан (≥ 3, 15)<br>${ok(c4)} Налуугийн масштабаар ${st.ss} удаа уншсан (≥ 2, 15)<br>${ok(c5)} 2 ба түүнээс олон масштаб/изошугамын алхмаар (10)<br>` +
      `${ok(c6)} ${new Set(Lg.map((r) => r[2])).size} төрлийн рельефт (≥ 2, 15)` +
      (last ? `<br>Сүүлийн хэмжилт: AB-ийн дундаж налуу ${nf(last[6], 1)}°, шугамын дагуух хамгийн их налуу ${nf(last[7], 1)}° — хоёр цэгийн налуу нь дундаж, жижиг хэлбэрийг харуулахгүй.` : ""));
    X.step(5);
  }
  return {
    title: "Газрын гадаргын налуу: изошугамтай зураг дээр хэмжих",
    goal: "Изошугамтай газрын зураг ба 3D гадарга дээр хоёр цэгийн (A, B) <b>өндрийн зөрүү</b>-г изошугамаар, <b>хэвтээ зай</b>-г масштабаар олж налуугийн <b>өнцөг</b> (°) ба " +
      "<b>хувь</b> (%)-ийг гараар тооцох; <b>налуугийн масштаб</b>-аар налуу унших; налууг ангилах.",
    kit: ["Изошугамтай газрын зураг (самбар, дарж томруулна)", "Нивелирийн 2 рейк (A, B) ба налуугийн гурвалжин", "Масштаб 1:10 000 – 1:50 000, изошугам 2.5–20 м", "Налуугийн масштаб (график)"],
    theory: "<b>Изошугамаар өндөр унших:</b> цэг хоёр изошугамын хооронд байвал z = z<sub>доод</sub> + h·a/(a + b), a, b — доод ба дээд шугам хүртэлх зай (мм), h — изошугамын алхам.<br>" +
      "<b>Хэвтээ зай:</b> d = l·M/1000 (м), l — зураг дээрх зай (мм), M — масштабын хуваагч (1:25 000 → M = 25 000, 1 мм = 25 м).<br>" +
      "<b>Налуу:</b> tan α = Δh/d, α = arctan(Δh/d); хувь = 100·Δh/d (45° = 100 %, 5° ≈ 8.7 %).<br>" +
      "<b>Налуугийн масштаб:</b> хоёр зэргэлдээ изошугамын хоорондох зай (заложение) a = h/tan α — тухайн масштаб, алхамд зориулсан график; зай бага бол налуу их.<br>" +
      "<b>Анги:</b> 0–2° хавтгай, 2–5° бага налуу, 5–15° дунд, 15–30° эгц, 30–45° маш эгц, > 45° цохио. Хоёр цэгийн налуу нь AB шугамын дундаж — замд жижиг эгц хэсэг байж болно.",
    safety: "Компьютерийн ажил. Хээрт налууг эклиметр, нивелирээр хэмжихдээ эгц, нурамтгай хажуу, хадан цохионы захаас зайдуу байж, хоёр хүнээр ажиллана.",
    steps: ["Гадарга дээр дарж (эсвэл гулсуураар) A ба B цэгийг сонгож, зураг дээрх байрлалыг харна.", "A, B-ийн өндрийг изошугамын хооронд интерполяцлаж (заалт), Δh-ийг олно.",
      "AB-ийн зураг дээрх зайг (мм) масштабаар газрын зай (м) болгоно.", "tan α = Δh/d, хувь = 100·Δh/d-г тооцож «Таны хариу»-д оруулаад «Хариу шалгах».",
      "«Налуугийн масштабаар унших» — B орчмын изошугам хоорондын зайгаар налууг графикаас уншина.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "kind", n: "Рельеф", opts: SKOPT, v: "hill" },
      { k: "scale", n: "Масштаб", opts: MSC, v: 25000 },
      { k: "ci", n: "Изошугамын алхам", opts: [[2.5, "2.5 м"], [5, "5 м"], [10, "10 м"], [20, "20 м"]], v: 5 },
      { k: "pk", n: "Гадаргад дарахад", opts: [["A", "A цэгийг зөөнө"], ["B", "B цэгийг зөөнө"]], v: "A" },
      { k: "ax", n: "A: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 32 },
      { k: "ay", n: "A: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 40 },
      { k: "bx", n: "B: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 58 },
      { k: "by", n: "B: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 62 },
      { k: "ans", n: "Таны хариу: налуу", u: "°", min: 0, max: 45, step: 0.5, v: 0 },
      { k: "ansP", n: "Таны хариу: налуу", u: "%", min: 0, max: 100, step: 1, v: 0 },
      { k: "acls", n: "Таны хариу: анги", opts: SCLN.map((t, q) => [q, t]), v: 0 },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 5, step: 0.5, v: 2 },
    ],
    actions: [{ k: "chk1", n: "Хариу шалгах", icon: "check", pri: true }, { k: "rd", n: "Налуугийн масштабаар унших (B)", icon: "plus" }, { k: "new", n: "Шинэ газар", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Налуу, °", y: "Изошугам хоорондын зай, мм", type: "line", series: [{ n: "Налуугийн масштаб", c: "#7c3f12" }] },
    cols: ["Масштаб, h", "Хэмжилт", "Δh, м", "d, м", "Налуу, ° (таны / үнэн)", "Хувь, % (таны / үнэн)", "Анги", "Дүн"],
    view: VIEWB(K),
    reset() { st.seed = seed0(); st.log = []; st.ss = 0; rdB = null; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind" || k === "hx") { rdB = null; build(); } else if (k === "ci") { rdB = null; iso(); X.step(1); } else if (k === "scale") { rdB = null; measure(); X.step(2); }
      else if (k === "ax" || k === "ay" || k === "bx" || k === "by") { rdB = null; measure(); X.step(0); }
      else if (k === "pk") X.note(P.pk === "B" ? "Гадарга дээр дарж B цэгийг сонгоно уу" : "Гадарга дээр дарж A цэгийг сонгоно уу");
    },
    onAction(k) {
      if (k === "chk1") { if (ab.d <= 0) { X.note("A ба B цэг давхацсан байна — зөөнө үү", true); return; } check(); }
      else if (k === "rd") { rdB = Bp; st.ss++; chart(); draw();
        X.row([`${MSN[Msc()]}, h ${nf(ci(), 1)} м`, "Налуугийн масштаб (B)", nf(ci(), 1), nf(rdB.spM, 0), `≈ ${nf(rdB.ang, 1)}`, nf(Math.tan(rdB.ang * D2R) * 100, 1), SCLN[sclOf(rdB.ang)], "—"]);
        X.note(`B орчимд изошугам хоорондын зай ${nf(rdB.spmm, 1)} мм → ≈ ${nf(rdB.ang, 1)}°`); X.step(4); }
      else if (k === "new") { st.seed = seed0(); rdB = null; build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => {
      const fz = (v) => nf(v, Number.isInteger(+(+v).toFixed(3)) ? 0 : 1), f = (p) => (p ? `${fz(p.lo)}–${fz(p.lo + ci())} м` : "—"), dd = (p) => (p ? `${nf(p.dLo, 1)} / ${nf(p.dUp, 1)}` : "—");
      return [["A: изошугамын хооронд", f(A)], ["A: доод / дээд шугам хүртэл", dd(A), "мм"], ["B: изошугамын хооронд", f(Bp)], ["B: доод / дээд шугам хүртэл", dd(Bp), "мм"],
        ["AB зай (зураг дээр)", nf(ab?.mm, 1), "мм"], ["Масштаб", MSN[Msc()]], ["B орчмын изошугам хоорондын зай", nf(Bp?.spmm, 1), "мм"],
        ["Таны хариу", `${nf(+P.ans, 1)}° · ${nf(+P.ansP, 0)} % · ${SCLN[clamp(+P.acls | 0, 0, 5)].split(" ")[0]}`]];
    },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, ss: st.ss, rd: rdB ? 1 : 0 }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.ss = Math.round(num(s.ss, 0, 1e6, 0));
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [oneOf(r[0], [10000, 25000, 50000], 25000), oneOf(r[1], [2.5, 5, 10, 20], 5), oneOf(r[2], SKN, "hill"),
        r[3] ? 1 : 0, r[4] ? 1 : 0, r[5] ? 1 : 0, num(r[6], 0, 90, 0), num(r[7], 0, 90, 0)]);
      if (sd !== st.seed) { st.seed = sd; rdB = null; build(); } else measure();
      if (s.rd) { rdB = Bp; chart(); draw(); }
    },
    dispose() { CACHE.clear(); },
  };
};

/* ======================= dem — DEM үүсгэх: IDW, ойрын хөрш, TIN, RMSE ======================= */
const EW = 129, EH = 73, EC = 30, EAREA = (EW - 1) * EC * (EH - 1) * EC / 1e6; // 3.84 × 2.16 км
const EKN = ["mount", "hill", "valley", "canyon"], EMS = { idw: "IDW", nn: "Ойрын хөрш", tin: "TIN" };
const ESN = { pts: "Өндрийн цэг", grid: "Тогтмол тор", cont: "Изошугамын цэг" }, EMC = { idw: "#2563eb", nn: "#f59e0b", tin: "#16a34a" };
// тахеометр (гурван хөлтэй, суурь y = 0)
const tstation = (K) => K.sculpt("gd-ts", (s) => { const ap = [0, 1.22, 0]; for (let q = 0; q < 3; q++) { const a = q * 2.094 + 0.5; s.rod([Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42], ap, 0.025, "#a16207"); }
  s.cyl(0.11, 0.13, 0.08, 0, 1.2, 0, "#374151").box(0.22, 0.26, 0.17, 0, 1.28, 0, "#facc15").cyl(0.05, 0.05, 0.3, 0, 1.47, -0.12, "#1f2937", { rx: Math.PI / 2 })
    .box(0.13, 0.09, 0.02, 0, 1.35, 0.095, "#0ea5e9"); });
M.dem = (X, K, B, G) => {
  const st = { seed: seed0(), log: [] }, P = X.p, ov = ovl(X, K, 50), SM = K.small, NMAX = 400, NCK = 60;
  let T = null, tKey = "", tru = null, ts0 = null, smp = [], chk = [], dem = null, err = null, f = 1, rs = null, tinS = null, CT = null;
  const balls = K.inst(K.ballGeo(), NMAX, {}), cks = K.inst(K.ballGeo(), NCK, {});
  for (let q = 0; q < NMAX; q++) balls.color(q, "#1d4ed8"); for (let q = 0; q < NCK; q++) cks.color(q, "#dc2626");
  const tsm = K.put(tstation(K), 6.75, 0, 2.95, -0.6, 0.8); X.tag(tsm, "Тахеометр — өндрийн цэгийг хэмжинэ");
  const res = () => (+P.res === 60 || +P.res === 120 ? +P.res : 30), kind = () => oneOf(P.kind, EKN, "hill"), meth = () => oneOf(P.method, ["idw", "nn", "tin"], "idw");
  function build() {
    tru = demK(st.seed, kind(), EW, EH, EC); ts0 = gstats(tru); const R = rng((Math.imul(st.seed, 31) + 5) >>> 0); chk = [];
    for (let q = 0; q < NCK; q++) { const x = 2 + R() * (EW - 5), y = 2 + R() * (EH - 5); chk.push({ x, y, v: bil(tru, x, y) }); }
    resample();
  }
  function resample() {
    const src = P.src, N = Math.round(clamp(+P.n, 25, NMAX)), R = rng((Math.imul(st.seed, 7919) + 17) >>> 0), out = [];
    if (src === "grid") { const nx = Math.max(2, Math.round(Math.sqrt(N * (EW - 1) / (EH - 1)))), ny = Math.max(2, Math.round(N / nx));
      for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) { const x = a * (EW - 1) / (nx - 1), y = b * (EH - 1) / (ny - 1); out.push({ x, y, v: bil(tru, x, y) }); } }
    else if (src === "cont") { const I = isoLines(tru, null, clamp(+P.ci || 20, 5, 80)); let tot = 0;
      for (const ln of I.lines) for (let q = 1; q < ln.length; q++) tot += Math.hypot(ln[q][0] - ln[q - 1][0], ln[q][1] - ln[q - 1][1]);
      const sp = Math.max(0.5, tot / N); let acc = sp / 2;
      I.lines.forEach((ln, li) => { for (let q = 1; q < ln.length; q++) { const [x0, y0] = ln[q - 1], [x1, y1] = ln[q], Lq = Math.hypot(x1 - x0, y1 - y0);
        while (acc <= Lq) { const t = acc / (Lq || 1); out.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, v: I.lv[li] }); acc += sp; } acc -= Lq; } }); }
    else for (let q = 0; q < N; q++) { const x = R() * (EW - 1), y = R() * (EH - 1); out.push({ x, y, v: bil(tru, x, y) }); }
    smp = out.slice(0, NMAX); run();
  }
  function run() {
    f = Math.round(res() / EC); const w2 = Math.floor((EW - 1) / f) + 1, h2 = Math.floor((EH - 1) / f) + 1, m = meth(), pts = smp.map((p) => ({ x: p.x / f, y: p.y / f, v: p.v }));
    dem = interp(pts, w2, h2, { method: m, p: +P.pw, cell: EC * f }); const tc = grid(w2, h2, 0, EC * f);
    for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) tc.a[j * w2 + i] = tru.a[Math.min(EH - 1, j * f) * EW + Math.min(EW - 1, i * f)];
    err = gmap(dem, (v, i, j) => v - tc.a[j * w2 + i]); let s2 = 0, n = 0, me = 0, mx = 0, c2 = 0, cn = 0;
    for (const v of err.a) if (v === v) { s2 += v * v; me += v; n++; mx = Math.max(mx, Math.abs(v)); }
    for (const p of chk) { const v = bil(dem, p.x / f, p.y / f); if (v === v) { c2 += (v - p.v) ** 2; cn++; } }
    rs = { all: n ? Math.sqrt(s2 / n) : NaN, me: n ? me / n : NaN, mx, cov: n / (w2 * h2) * 100, chk: cn ? Math.sqrt(c2 / cn) : NaN, ncv: cn, w2, h2, tc, pts,
      loo: m !== "tin" && pts.length > 2 ? cv(pts, { method: m, p: +P.pw }).rmse : NaN };
    show();
  }
  function show() {
    const v = P.view, disp = v === "truth" ? rs.tc : dem, key = rs.w2 + "x" + rs.h2 + "|" + P.hx;
    if (!T || key !== tKey) { T?.dispose(); tKey = key; tinS = null; CT = null;
      T = G.terrain(disp, { size: 12, hx: +P.hx, at: [0, 0, 0.1], color: "elev", tag: "DEM — өндрийн цэгээс интерполяцалсан гадарга" }); T.g.add(balls.mesh, cks.mesh); }
    else T.set(disp, { rebase: true });
    if (v === "err") { const em = Math.max(5, 2.5 * (rs.all || 0)); T.shade(false); T.recolor({ g: err, fn: (e) => cmap("div", -clamp(e / em, -1, 1)) }); }
    else { T.shade(true); T.recolor(hyp(ts0.min, ts0.max - ts0.min)); }
    const IL = isoLines(disp, 12).lines; if (CT) CT.set(IL); else CT = T.segs(IL, "#3b2a1a", { op: 0.4 }); CT.mesh.visible = v !== "err";
    smp.forEach((p, q) => { const w = lc(T, p.x / f, p.y / f); balls.set(q, w.x, T.yOf(p.v) + 0.04, w.z, 0.05); }); for (let q = smp.length; q < NMAX; q++) balls.hide(q);
    chk.forEach((p, q) => { const w = lc(T, p.x / f, p.y / f); cks.set(q, w.x, T.yOf(p.v) + 0.035, w.z, 0.04); });
    const tinOn = meth() === "tin" && !!P.showT; let lines = [];
    if (tinOn) { const E = new Set(); for (const t of delaunay(rs.pts)) for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const k = a < b ? a * 4096 + b : b * 4096 + a; if (E.has(k)) continue; E.add(k);
      lines.push([[rs.pts[a].x, rs.pts[a].y], [rs.pts[b].x, rs.pts[b].y]]); } }
    if (tinS) tinS.set(lines); else tinS = T.segs(lines, "#0f172a", { op: 0.55, lift: 0.03 }); tinS.mesh.visible = tinOn;
    legend(); chart();
  }
  function legend() {
    const c = ov.ctx, W = ov.W, LBo = { s: 11, color: "#e2e8f0" }; ovBg(ov);
    if (P.view === "err") { const em = Math.max(5, 2.5 * (rs.all || 0)); ov.title(SM ? "Алдаа, м" : "Алдаа: DEM − жинхэнэ, м (улаан — нам, хөх — өндөр)");
      legendBar(c, (t) => cmap("div", -clamp(t / em, -1, 1)), -Math.round(em), Math.round(em), 10, 8, W - 20, 14, "", LBo); }
    else { ov.title(SM ? "Өндөр, м" : (P.view === "truth" ? "Жинхэнэ гадарга, м" : `DEM (${EMS[meth()]}), м · ● цэг ● хяналт`));
      legendBar(c, hyp(ts0.min, ts0.max - ts0.min), ts0.min, ts0.max, 10, 8, W - 20, 14, "", LBo); }
  }
  function chart() {
    const sel = st.log.filter((r) => r[0] === kind() && r[1] === P.src && r[5] === res());
    ["idw", "nn", "tin"].forEach((m, q) => { const by = new Map(); for (const r of sel) if (r[3] === m) by.set(r[2], r[6]); X.plotSet(q, [...by].sort((a, b) => a[0] - b[0])); });
  }
  function score() {
    const Lg = st.log, grp = (f0) => { const o = {}; for (const r of Lg) (o[f0(r)] ||= new Set()).add(r); return Object.values(o); };
    const m3 = grp((r) => [r[0], r[1], r[2], r[5]].join("|")).find((s) => new Set([...s].map((r) => r[3])).size >= 3);
    const n3 = grp((r) => [r[0], r[1], r[3], r[5]].join("|")).find((s) => new Set([...s].map((r) => r[2])).size >= 3);
    const c3 = Lg.some((r) => r[1] === "cont") && Lg.some((r) => r[1] !== "cont"), c4 = new Set(Lg.map((r) => r[5])).size >= 2;
    const c5 = new Set(Lg.filter((r) => r[3] === "idw").map((r) => r[4])).size >= 2, c6 = new Set(Lg.map((r) => r[0])).size >= 2;
    const sc = (m3 ? 25 : 0) + (n3 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0);
    let t1 = "", t2 = ""; if (m3) { const best = {}; for (const r of m3) if (!(best[r[3]] <= r[6])) best[r[3]] = r[6]; const s = Object.entries(best).sort((a, b) => a[1] - b[1]);
      t1 = " — " + s.map(([m, v]) => `${EMS[m]} ${nf(v, 2)} м`).join(" < ") + ` (хамгийн бага алдаа: ${EMS[s[0][0]]})`; }
    if (n3) { const s = [...n3].sort((a, b) => a[2] - b[2]), a = s[0], b = s[s.length - 1]; t2 = ` — N ${a[2]}: ${nf(a[6], 2)} м → N ${b[2]}: ${nf(b[6], 2)} м`; }
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(!!m3)} Ижил цэг дээр 3 аргыг харьцуулсан (25)${t1}<br>${ok(!!n3)} Нэг аргаар 3 ба түүнээс олон N-ээр (20)${t2}<br>` +
      `${ok(c3)} Цэг/тор ба изошугамын эх өгөгдлийг хоёуланг нь (15)<br>${ok(c4)} 2 ба түүнээс олон нүдний хэмжээгээр (15)<br>${ok(c5)} IDW-ийн зэргийг (p) өөрчилсөн (10)<br>` +
      `${ok(c6)} ${new Set(Lg.map((r) => r[0])).size} төрлийн рельефт (≥ 2, 15)<br>Лавлах: RMSE-г бие даасан хяналтын цэгээр үнэлнэ; цэгийн нягт 4 дахин өсөхөд RMSE ойролцоогоор 2 дахин буурна ` +
      "(жигд гадаргад); изошугамаас IDW нь «шат», TIN нь «тэгш гурвалжин» (хавтгай орой, ёроол) алдаа өгдөг.");
    X.step(5);
  }
  return {
    title: "Гадаргын 3D загвар: өндрийн цэг, изошугамаас DEM үүсгэх",
    goal: "Өндрийн цэг, тогтмол тор, изошугамын цэгээс <b>IDW</b>, <b>ойрын хөрш</b>, <b>TIN</b> аргаар DEM үүсгэж, бие даасан <b>хяналтын 60 цэг</b>-ийн RMSE, бүх нүдний алдаа, " +
      "хөндлөн шалгалтаар чанарыг харьцуулах; цэгийн нягт ба нүдний хэмжээний нөлөөг хэмжих; алдааны 3D зургийг унших.",
    kit: ["Жинхэнэ гадарга 129 × 73 нүд (30 м), 3.84 × 2.16 км", "Тахеометр — өндрийн 25–400 цэг (● хөх)", "Хяналтын 60 цэг (● улаан)", "IDW, ойрын хөрш, TIN интерполяц",
      "Алдааны зураг (DEM − жинхэнэ)"],
    theory: "<b>IDW:</b> z(x) = Σ w<sub>i</sub>z<sub>i</sub>/Σ w<sub>i</sub>, w<sub>i</sub> = 1/d<sub>i</sub><sup>p</sup> — p их бол ойрын цэг давамгайлж «бөөрөнхий» дугуй хэлбэр гарна.<br>" +
      "<b>Ойрын хөрш:</b> хамгийн ойрын цэгийн утга (Вороной олон өнцөгт — шатлаг гадарга). <b>TIN:</b> Делонэгийн гурвалжинд шугаман интерполяц — цэгүүдийн бүрхүүлийн гадна өгөгдөлгүй.<br>" +
      "<b>RMSE</b> = √(Σ(z<sub>DEM</sub> − z<sub>үнэн</sub>)²/n) — хяналтын (загварт ороогүй) цэгээр; <b>дундаж алдаа</b> — системийн хазайлт; <b>нэгийг хасах</b> хөндлөн шалгалт — " +
      "цэг бүрийг хасаж бусдаар таамаглана.<br><b>Нягтрал:</b> нүд томрох тусам жижиг хэлбэр алга болж алдаа өснө; цэгийн тоо нүдний тооноос хэт бага бол нарийн нүд утгагүй (Найквист).",
    safety: "Компьютерийн ажил. Хээрийн хэмжилтэд тахеометр, GPS-ийн цэгийг тогтвортой суурин дээр байрлуулж, замын хөдөлгөөн, эгц хажуу, усан сангийн захад болгоомжтой ажиллана.",
    steps: ["«Өндрийн цэг», N = 100, IDW-ээр DEM үүсгэж «Хэмжилт бүртгэх».", "Ижил цэг дээр ойрын хөрш ба TIN-ээр бүртгэж RMSE-г харьцуулна.", "N-ийг 25 → 400 болгож RMSE-ийн бууралтыг (график) бүртгэнэ.",
      "Изошугамын цэгээс DEM үүсгэж «Алдааны зураг»-аар шатлаг алдааг харна; нүдний хэмжээ, IDW-ийн p-г өөрчилнө.", "Өөр рельефт давтана.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "kind", n: "Рельеф", opts: EKN.map((k) => [k, TKN[k]]), v: "mount" },
      { k: "src", n: "Эх өгөгдөл", opts: Object.entries(ESN), v: "pts" },
      { k: "n", n: "Цэгийн тоо N", min: 25, max: 400, step: 25, v: 100 },
      { k: "ci", n: "Изошугамын алхам (изошугамын цэгт)", opts: [[10, "10 м"], [20, "20 м"], [40, "40 м"]], v: 20 },
      { k: "method", n: "Интерполяцын арга", opts: [["idw", "IDW (зайн урвуу жин)"], ["nn", "Ойрын хөрш"], ["tin", "TIN (Делонэгийн гурвалжин)"]], v: "idw" },
      { k: "pw", n: "IDW-ийн зэрэг p", min: 1, max: 4, step: 0.5, v: 2 },
      { k: "res", n: "DEM-ийн нүд", opts: [[30, "30 м"], [60, "60 м"], [120, "120 м"]], v: 30 },
      { k: "view", n: "Харагдац", opts: [["dem", "Интерполяцалсан DEM"], ["err", "Алдааны зураг"], ["truth", "Жинхэнэ гадарга"]], v: "dem" },
      { k: "showT", n: "TIN-ий гурвалжинг харуулах", bool: true, v: true },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 5, step: 0.5, v: 2 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Цэгийн тоо N", y: "RMSE (хяналт), м", type: "both", series: [{ n: "IDW", c: EMC.idw }, { n: "Ойрын хөрш", c: EMC.nn }, { n: "TIN", c: EMC.tin }] },
    cols: ["Рельеф", "Эх өгөгдөл", "N", "Арга", "Нүд, м", "RMSE хяналт, м", "RMSE бүх нүд, м", "Хамрах, %"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind") { build(); X.step(4); } else if (k === "src" || k === "n" || k === "ci") { resample(); if (k === "n") X.step(2); if (P.src === "cont") X.step(3); }
      else if (k === "method" || k === "pw" || k === "res") { run(); X.step(k === "method" ? 1 : 3); } else if (k === "view" || k === "showT") { show(); if (P.view === "err") X.step(3); }
      else if (k === "hx") show();
    },
    onAction(k) {
      if (k === "rec") { const m = meth();
        X.row([KS(kind()), ESN[P.src] || "—", smp.length, m === "idw" ? `IDW p = ${nf(+P.pw, 1)}` : EMS[m], res(), nf(rs.chk, 2), nf(rs.all, 2), nf(rs.cov, 1)]);
        st.log.push([kind(), P.src, smp.length, m, +P.pw, res(), +(+rs.chk || 0).toFixed(3), +(+rs.all || 0).toFixed(3)]); if (st.log.length > 60) st.log.shift();
        chart(); X.note(`Бүртгэв: ${EMS[m]}, N = ${smp.length} — RMSE ${nf(rs.chk, 2)} м`); X.step(0); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["RMSE (хяналтын 60 цэг)", nf(rs?.chk, 2), "м"], ["RMSE (бүх нүд)", nf(rs?.all, 2), "м"], ["Дундаж алдаа (хазайлт)", sgn(rs?.me, 2), "м"],
      ["Хамгийн их |алдаа|", nf(rs?.mx, 1), "м"], ["Хөндлөн шалгалт (нэгийг хасах)", nf(rs?.loo, 2), "м"], ["Хамрах талбай", nf(rs?.cov, 1), "%"],
      ["Цэгийн нягт", `${smp.length} цэг · ${nf(smp.length / EAREA, 1)} /км²`], ["DEM", rs ? `${rs.w2} × ${rs.h2} нүд, ${res()} м` : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 60).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [oneOf(r[0], EKN, "hill"), oneOf(r[1], ["pts", "grid", "cont"], "pts"), Math.round(num(r[2], 0, 400, 0)),
        oneOf(r[3], ["idw", "nn", "tin"], "idw"), num(r[4], 1, 4, 2), oneOf(r[5], [30, 60, 120], 30), num(r[6], 0, 1e4, 0), num(r[7], 0, 1e4, 0)]);
      if (sd !== st.seed) { st.seed = sd; build(); } else chart();
    },
    dispose() { CACHE.clear(); },
  };
};

/* ======================= slopecls — налуугийн ангилал ба газар ашиглалтын тохиромж ======================= */
const CW = 161, CH = 91, CCELL = 24, CKN = ["hill", "mount", "valley", "plain", "basin"];
const SCH = {
  deg6: { n: "Ерөнхий 6 анги (°)", pct: false, br: [0, 2, 5, 15, 30, 45, 90], lab: ["0–2°", "2–5°", "5–15°", "15–30°", "30–45°", "> 45°"], col: SCOL },
  agri: { n: "Газар ашиглалтын 5 анги (°)", pct: false, br: [0, 3, 8, 12, 20, 90], lab: ["0–3°", "3–8°", "8–12°", "12–20°", "> 20°"], col: ["#1a9850", "#a6d96a", "#fee08b", "#fdae61", "#d73027"] },
  pct: { n: "Хувиар 6 анги (%)", pct: true, br: [0, 2, 8, 15, 30, 60, 1e9], lab: ["0–2 %", "2–8 %", "8–15 %", "15–30 %", "30–60 %", "> 60 %"], col: SCOL },
};
// газар ашиглалтын налуугийн босго (°): [нэр, тохиромжтой ≤, хязгаарлагдмал ≤] — сургалтын утга
const USE = { crop: ["Тариалан", 3, 7], past: ["Бэлчээр", 15, 25], build: ["Суурьшил, барилга", 5, 10], road: ["Авто зам", 4, 8], forest: ["Ойжуулалт", 25, 35] };
const UK = Object.keys(USE), SUITC = ["#16a34a", "#facc15", "#dc2626"], SUITR = SUITC.map(h2r), SUITN = ["Тохиромжтой", "Хязгаарлагдмал", "Тохиромжгүй"];
// 3 × 3 давамгай (mode) шүүлтүүр — ангиллын «давс-перец» жижиг хэсгийг арилгана
function majority(a, w, h, k) {
  const o = new Int8Array(a.length), c = new Int32Array(k);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { c.fill(0);
    for (let y = Math.max(0, j - 1); y <= Math.min(h - 1, j + 1); y++) for (let x = Math.max(0, i - 1); x <= Math.min(w - 1, i + 1); x++) c[a[y * w + x]]++;
    const z = a[j * w + i]; let b = z; for (let q = 0; q < k; q++) if (c[q] > c[b]) b = q; o[j * w + i] = b; }
  return o;
}
// val утгатай 4-холбоост хэсгийн тоо (≥ minN нүд)
function patches(a, w, h, val, minN) {
  const seen = new Uint8Array(a.length), Q = new Int32Array(a.length); let n = 0;
  for (let s = 0; s < a.length; s++) { if (seen[s] || a[s] !== val) continue; let qh = 0, qt = 0, sz = 0; Q[qt++] = s; seen[s] = 1;
    while (qh < qt) { const k = Q[qh++], i = k % w; sz++; for (const nb of [i > 0 ? k - 1 : -1, i < w - 1 ? k + 1 : -1, k - w, k + w]) if (nb >= 0 && nb < a.length && !seen[nb] && a[nb] === val) { seen[nb] = 1;
      Q[qt++] = nb; } }
    if (sz >= minN) n++; }
  return n;
}
M.slopecls = (X, K, B, G) => {
  const st = { seed: seed0(), log: [] }, P = X.p, ov = ovl(X, K), SM = K.small;
  let T = null, tKey = "", g = null, S = null, SP = null, ss = null, CG = null, SG = null, ar = [], sa = null, CT = null, ISO = null;
  const trC = G.trees(70, { kind: "conifer", scale: 0.36 }), trG = G.trees(90, { kind: "grass", scale: 0.55 }), hb = K.inst(K.boxGeo(), 50, {});
  const kind = () => oneOf(P.kind, CKN, "valley"), sch = () => SCH[P.sch] || SCH.deg6, use = () => (USE[P.use] ? P.use : "crop"), t1 = () => +P.t1, t2 = () => Math.max(+P.t2, +P.t1 + 1);
  function build() {
    g = demK(st.seed, kind(), CW, CH, CCELL); S = slope(g); SP = slope(g, { unit: "pct" }); ss = gstats(S); ISO = isoLines(g, 12); CG = grid(CW, CH, 0, CCELL); SG = grid(CW, CH, 0, CCELL);
    const key = String(P.hx);
    if (!T || key !== tKey) { T?.dispose(); tKey = key; CT = null; T = G.terrain(g, { size: 12, hx: +P.hx, at: [0, 0, 0.1], color: "elev", tag: "DEM — налуугийн ангилал, тохиромжийн зураг" });
      T.g.add(trC.g, trG.g, hb.mesh); }
    else T.set(g, { rebase: true });
    if (CT) CT.set(ISO.lines); else CT = T.segs(ISO.lines, "#3b2a1a", { op: 0.4 });
    classify();
  }
  function classify() {
    const sc = sch(), src = sc.pct ? SP : S, n = CW * CH, nk = sc.lab.length; let c = new Int8Array(n);
    for (let k = 0; k < n; k++) c[k] = Math.max(0, classOf(Math.min(src.a[k], sc.br[nk]), sc.br)); if (P.smooth) c = majority(c, CW, CH, nk);
    const cnt = new Array(nk).fill(0); for (let k = 0; k < n; k++) { cnt[c[k]]++; CG.a[k] = c[k]; } ar = cnt.map((v) => v / n * 100);
    X.bars(sc.lab.map((t, q) => [t, +ar[q].toFixed(2), sc.col[q]])); suitCalc();
  }
  function suitCalc() {
    const n = CW * CH, a = t1(), b = t2(); let s = new Int8Array(n); for (let k = 0; k < n; k++) { const d = S.a[k]; s[k] = d <= a ? 0 : d <= b ? 1 : 2; } if (P.smooth) s = majority(s, CW, CH, 3);
    const c = [0, 0, 0]; for (let k = 0; k < n; k++) { c[s[k]]++; SG.a[k] = s[k]; }
    sa = { p: c.map((v) => v / n * 100), km: c.map((v) => v * CCELL * CCELL / 1e6), np: patches(s, CW, CH, 0, 18) }; icons(s); paint();
  }
  function icons(s) {
    const u = use(), R = rng((Math.imul(st.seed, 131) + UK.indexOf(u) * 977 + 7) >>> 0), tg = u === "forest" ? trC : u === "build" || u === "road" ? null : trG, NI = tg ? tg.count : 50;
    for (let q = 0; q < trC.count; q++) trC.hide(q); for (let q = 0; q < trG.count; q++) trG.hide(q); hb.clear(); let m = 0;
    for (let t = 0; t < 900 && m < NI; t++) { const i = 2 + Math.floor(R() * (CW - 4)), j = 2 + Math.floor(R() * (CH - 4)); if (s[j * CW + i] !== 0) continue; const w = lc(T, i, j);
      if (tg) tg.set(m, w.x, w.y, w.z, 0.8 + 0.4 * R(), u === "crop" ? 0.85 : -0.15);
      else if (u === "build") { hb.set(m, w.x, w.y, w.z, 0.12, 0.08 + 0.06 * R(), 0.1, R() * 3); hb.color(m, m % 3 ? "#f8ead2" : "#e2e8f0"); }
      else { hb.set(m, w.x, w.y, w.z, 0.09, 0.015, 0.09, R() * 3); hb.color(m, "#475569"); } m++; }
  }
  function paint() {
    const v = P.view, sc = sch(), CR = sc.col.map(h2r); T.shade(true);
    if (v === "cls") T.recolor({ g: CG, fn: (q) => CR[q | 0] || CR[0] }); else if (v === "suit") T.recolor({ g: SG, fn: (q) => SUITR[q | 0] || SUITR[0] });
    else T.recolor(hyp(gstats(g).min, gstats(g).max - gstats(g).min));
    CT.mesh.visible = v !== "suit"; trC.g.visible = trG.g.visible = hb.mesh.visible = v === "suit"; legend();
  }
  function legend() {
    const c = ov.ctx, W = ov.W, H = ov.H, v = P.view, sc = sch(); ovBg(ov);
    if (v === "cls") { ov.title(SM ? "Налуугийн анги" : `Налуугийн анги: ${sc.n}${P.smooth ? " · 3×3 шүүлтүүр" : ""}`); swatches(c, W, H, sc.lab.map((t, q) => [t, sc.col[q]]), SM ? 2 : 1); }
    else if (v === "suit") { ov.title(SM ? USE[use()][0] : `${USE[use()][0]}: ≤ ${nf(t1(), 0)}° тохиромжтой, ≤ ${nf(t2(), 0)}° хязгаарлагдмал`); swatches(c, W, H, SUITN.map((t, q) => [t, SUITC[q]])); }
    else { const s = gstats(g); ov.title(SM ? "Өндөр, м" : `Өндөр, м · изошугам ${nf(ISO.step, 0)} м`); legendBar(c, hyp(s.min, s.max - s.min), s.min, s.max, 10, 8, W - 20, 14, "", { s: 11, color: "#e2e8f0" }); }
  }
  function score() {
    const L0 = st.log.filter((r) => r[0] === 0), L1 = st.log.filter((r) => r[0] === 1), u1 = new Set(L1.map((r) => r[2]));
    const c1 = new Set(L0.map((r) => r[1])).size >= 2, c2 = new Set(L0.map((r) => r[2])).size >= 2, c3 = u1.size >= 3;
    const by = (f0) => { const o = {}; for (const r of L1) (o[f0(r)] ||= new Set()).add(r); return Object.values(o); };
    const c4 = by((r) => r[1] + "|" + r[2]).some((s) => new Set([...s].map((r) => r[4])).size >= 2), c6 = by((r) => r[2]).some((s) => new Set([...s].map((r) => r[1])).size >= 2);
    const sm = {}; for (const r of st.log) (sm[r[1]] ||= new Set()).add(r[3]); const c5 = Object.values(sm).some((s) => s.size >= 2);
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0);
    const tl = UK.filter((u) => u1.has(u)).map((u) => { const r = L1.filter((x) => x[2] === u).pop(); return `${USE[u][0]} ${nf(r[6], 1)} %`; }).join(", ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Ангиллын талбайг 2 ба түүнээс олон рельефт бүртгэсэн (20)<br>${ok(c2)} 2 өөр ангиллын схемээр (градус ба хувь) (15)<br>` +
      `${ok(c3)} ${u1.size} төрлийн газар ашиглалтын тохиромж (≥ 3, 25)${tl ? " — " + tl : ""}<br>${ok(c4)} Нэг ашиглалтын босгыг өөрчилж мэдрэмжийг шалгасан (15)<br>` +
      `${ok(c5)} Давамгай шүүлтүүртэй ба шүүлтүүргүй харьцуулсан (10)<br>${ok(c6)} Нэг ашиглалтыг 2 рельефт харьцуулсан (15)<br>` +
      `Одоогийн газар: дундаж налуу ${nf(ss.mean, 1)}°, ангиллын нийлбэр ${nf(ar.reduce((a, b) => a + b, 0), 1)} % (= 100 %). Босго нь сургалтын утга — бодит төлөвлөлтөд хөрс, ус, эрсдэлийг давхар тооцно.`);
    X.step(5);
  }
  const base = () => [KS(kind()), "", P.smooth ? "3×3 давамгай" : "—", nf(ss.mean, 1), nf(ar[0], 1), nf(ar.length > 1 ? ar[ar.length - 1] + ar[ar.length - 2] : 0, 1)];
  return {
    title: "Гадаргын налуугийн шинжилгээ: ангилал ба газар ашиглалтын тохиромж",
    goal: "DEM-ээс <b>налуу</b> тооцож градус ба хувийн схемээр <b>ангилах</b>, ангилал бүрийн <b>талбай</b>-г тооцох; давамгай шүүлтүүрээр зургийг цэвэрлэх; налуугийн босгоор " +
      "тариалан, бэлчээр, барилга, зам, ойжуулалтын <b>тохиромжийн зураг</b> гаргаж, тохиромжтой талбай ба хэсгийн тоог харьцуулах.",
    kit: ["DEM 161 × 91 нүд (24 м), 3.84 × 2.16 км", "Налуу (Хорн), 3 ангиллын схем", "3×3 давамгай шүүлтүүр", "Газар ашиглалтын 5 төрөл, босго тохируулга", "Тохиромжийн 3D зураг (мод, барилга)"],
    theory: "<b>Налуу:</b> Хорны 3 × 3 цонхоор β = arctan√(p² + q²); хувь = 100·tan β. <b>Дахин ангилал</b> — тасралтгүй утгыг хилээр анги болгох (0–2°, 2–5°, 5–15° …).<br>" +
      "<b>Талбай</b> = нүдний тоо × нүдний талбай (24 м × 24 м = 576 м²); бүх ангийн нийлбэр 100 %. <b>Давамгай шүүлтүүр</b> — нүдийг 3 × 3 цонхны хамгийн олон ангиар солино: " +
      "жижиг тусгаар хэсэг арилж, газрын зураг уншигдахуйц болно (талбай бага зэрэг өөрчлөгдөнө).<br>" +
      "<b>Тохиромж</b> (сургалтын босго): тариалан ≤ 3° (хязгаарлагдмал ≤ 7°) — механикжсан хагалгаа, элэгдэл; бэлчээр ≤ 15° (≤ 25°); барилга ≤ 5° (≤ 10°); " +
      "авто зам ≤ 4° (≈ 7 %, ≤ 8°); ойжуулалт ≤ 25° (≤ 35°). <b>Хэсгийн тоо</b> (≥ 1 га) — тохиромжтой газрын хуваагдмал байдал.",
    safety: "Компьютерийн ажил. Налуугаар л газар ашиглалтыг бүү шийд: хөрсний элэгдэл, үер, нуралт, мөнх цэвдэг, хамгаалалттай газрыг давхар шалгана.",
    steps: ["Рельеф ба ангиллын схемийг сонгож «Налуугийн анги» зураг, баганан графикийг харна — «Ангиллын талбай бүртгэх».", "Хувийн схем ба давамгай шүүлтүүрийг асааж/унтрааж харьцуулна.",
      "«Тохиромжийн зураг»-т шилжиж газар ашиглалтын төрлийг сонгоод «Тохиромж бүртгэх» — 3 ба түүнээс олон төрөл.", "Нэг төрлийн босгыг өөрчилж тохиромжтой талбайн өөрчлөлтийг бүртгэнэ.",
      "Өөр рельефт давтаж харьцуулна.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "kind", n: "Рельеф", opts: CKN.map((k) => [k, TKN[k]]), v: "valley" },
      { k: "sch", n: "Ангиллын схем", opts: Object.entries(SCH).map(([k, o]) => [k, o.n]), v: "deg6" },
      { k: "use", n: "Газар ашиглалт", opts: UK.map((k) => [k, USE[k][0]]), v: "crop" },
      { k: "t1", n: "Тохиромжтой: налуу ≤", u: "°", min: 1, max: 30, step: 1, v: 3 },
      { k: "t2", n: "Хязгаарлагдмал: налуу ≤", u: "°", min: 2, max: 45, step: 1, v: 7 },
      { k: "smooth", n: "3×3 давамгай шүүлтүүр", bool: true, v: false },
      { k: "view", n: "Зураглал", opts: [["cls", "Налуугийн анги"], ["suit", "Тохиромжийн зураг"], ["elev", "Өндөршил, изошугам"]], v: "cls" },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 5, step: 0.5, v: 2 },
    ],
    actions: [{ k: "rcls", n: "Ангиллын талбай бүртгэх", icon: "rec", pri: true }, { k: "rsuit", n: "Тохиромж бүртгэх", icon: "plus" }, { k: "new", n: "Шинэ газар", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Налуугийн анги", y: "Талбай, %", type: "line", series: [] },
    cols: ["Рельеф", "Бүртгэл", "Шүүлтүүр", "Дундаж налуу, °", "1-р анги, %", "Сүүлийн 2 анги, %", "Тохиромжтой, %", "Хэсэг (≥ 1 га)"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind" || k === "hx") { build(); if (k === "kind") X.step(4); } else if (k === "sch" || k === "smooth") { classify(); X.step(1); }
      else if (k === "use") { X.setParam("t1", USE[use()][1]); X.setParam("t2", USE[use()][2]); suitCalc(); X.step(2); }
      else if (k === "t1" || k === "t2") { suitCalc(); X.step(3); } else if (k === "view") { paint(); if (P.view === "suit") X.step(2); }
    },
    onAction(k) {
      if (k === "rcls") { const r = base(); r[1] = sch().n; X.row(r.concat(["—", "—"])); st.log.push([0, kind(), P.sch in SCH ? P.sch : "deg6", P.smooth ? 1 : 0, 0, 0, +ar[0].toFixed(2)]);
        if (st.log.length > 60) st.log.shift(); X.note("Ангиллын талбайг бүртгэв"); X.step(0); }
      else if (k === "rsuit") { const r = base(); r[1] = `${USE[use()][0]} ≤ ${nf(t1(), 0)}° / ≤ ${nf(t2(), 0)}°`; X.row(r.concat([nf(sa.p[0], 1), sa.np]));
        st.log.push([1, kind(), use(), P.smooth ? 1 : 0, t1(), t2(), +sa.p[0].toFixed(2)]); if (st.log.length > 60) st.log.shift(); X.note(`${USE[use()][0]}: тохиромжтой ${nf(sa.p[0], 1)} %`); X.step(2); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => { const sc = sch(), b = ar.length ? ar.indexOf(Math.max(...ar)) : -1;
      return [["Дундаж налуу", nf(ss?.mean, 1), "°"], ["Хамгийн их налуу", nf(ss?.max, 1), "°"], ["Давамгай анги", b >= 0 ? `${sc.lab[b]} (${nf(ar[b], 1)} %)` : "—"],
        ["Ангиллын нийлбэр", nf(ar.reduce((a, c) => a + c, 0), 1), "%"], ["Тохиромжтой", sa ? `${nf(sa.p[0], 1)} % · ${nf(sa.km[0], 2)} км²` : "—"], ["Хязгаарлагдмал", nf(sa?.p[1], 1), "%"],
        ["Тохиромжгүй", nf(sa?.p[2], 1), "%"], ["Тохиромжтой хэсэг (≥ 1 га)", sa ? String(sa.np) : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 60).filter((r) => Array.isArray(r) && r.length >= 7).map((r) => { const t = r[0] ? 1 : 0;
        return [t, oneOf(r[1], CKN, "hill"), t ? oneOf(r[2], UK, "crop") : oneOf(r[2], Object.keys(SCH), "deg6"), r[3] ? 1 : 0, num(r[4], 0, 45, 0), num(r[5], 0, 46, 0), num(r[6], 0, 100, 0)]; });
      if (sd !== st.seed) { st.seed = sd; build(); }
    },
    dispose() { CACHE.clear(); },
  };
};

/* ======================= geomap — геоморфологийн зураглал (TPI) ======================= */
const GMK = ["mount", "hill", "valley", "canyon", "basin"], GW = 161, GH = 91, GC = 24;
const S6N = ["Хөндий, жалга", "Доод налуу", "Тэгш газар", "Дунд налуу", "Дээд налуу", "Хяр, орой"], S6C = ["#1e40af", "#60a5fa", "#d9f99d", "#facc15", "#f97316", "#b91c1c"];
// налуугийн байрлалын 6 анги (Вейсс 2001): TPI/σ ≤ −t хөндий; −t…−t/2 доод налуу; |·| < t/2 — налуу ≤ 5° тэгш, эс бөгөөс дунд налуу; t/2…t дээд налуу; ≥ t хяр
function tpi6(g, S, r, t) {
  const tp = tpi(g, r), sd = gstats(tp).sd || 1, o = new Int8Array(g.a.length);
  for (let k = 0; k < o.length; k++) { const z = tp.a[k] / sd; o[k] = z <= -t ? 0 : z < -0.5 * t ? 1 : z < 0.5 * t ? (S.a[k] <= 5 ? 2 : 3) : z < t ? 4 : 5; } return { c: o, tp, sd };
}
M.geomap = (X, K, B, G) => {
  const NA = 12, st = { seed: seed0(), ann: [], na: 0, nok: 0, typ: 0, maps: [] }, P = X.p;
  let T = null, tKey = "", g = null, S = null, HS = null, C6 = null, CW10 = null, CG = null, cls = null, ar = [], cur = null, mkC = null;
  const bd = G.board(1024, 640, { w: 6.4, at: [4.6, 0, 0.55], tilt: -0.42, title: "Геоморфологийн зураг" }), c = bd.ctx, mk = [], lb = [];
  for (let q = 0; q < NA; q++) lb.push(K.label(String(q + 1), [0, 0, 0], { wide: true, show: false }));
  const kind = () => oneOf(P.kind, GMK, "mount"), w10 = () => P.sch === "w10", r1 = () => clamp(Math.round(+P.r1), 2, 8), r2 = () => Math.max(clamp(Math.round(+P.r2), 8, 30), r1() + 2);
  const names = () => (w10() ? LANDFORM : S6N), cols = () => (w10() ? LANDCOL : S6C);
  function build() {
    // 24 м-ийн нүдэнд уулын 500 м рельеф хэт эгц харагдах тул 340 м (сургалтын утга)
    const kd = kind(); g = memo(`gm|${st.seed}|${kd}`, () => band(terrain(st.seed, { n: GW, kind: kd, cell: GC, relief: kd === "mount" ? 340 : undefined }), GH));
    S = slope(g); HS = hillshade(g, { z: 2 }); CG = grid(GW, GH, 0, GC); const key = String(P.hx);
    if (!T || key !== tKey) { T?.dispose(); tKey = key; mk.length = 0;
      T = G.terrain(g, { size: 9, hx: +P.hx, at: [-3.3, 0, -0.2], color: "elev", pick: onPick, tag: "Гадарга — дарж тэмдэглэх цэг сонгоно" });
      for (let q = 0; q < NA; q++) { const m = T.mark(0, 0, "#ffffff", 0.8); m.visible = false; mk.push(m); } mkC = T.mark(0, 0, "#0f172a", 1.1); }
    else T.set(g, { rebase: true });
    analyze();
  }
  function analyze() {
    C6 = tpi6(g, S, r1(), +P.t); CW10 = w10() ? landform(g, { r1: r1(), r2: r2(), t: +P.t }) : null; const n = GW * GH, nk = names().length, cnt = new Array(nk).fill(0);
    cls = new Int8Array(n); for (let k = 0; k < n; k++) { const v = w10() ? CW10.a[k] : C6.c[k]; cls[k] = v === v ? v : 4; cnt[cls[k]]++; CG.a[k] = cls[k]; } ar = cnt.map((v) => v / n * 100);
    const CR = cols().map(h2r); T.recolor({ g: CG, fn: (q) => CR[q | 0] || CR[0] }); X.bars(names().map((t, q) => [t.split(/[ ,]/)[0], +ar[q].toFixed(2), cols()[q]])); probe(); scene(); draw();
  }
  function onPick(i, j) { X.setParam("px", Math.round(i / (GW - 1) * 100)); X.setParam("py", Math.round(j / (GH - 1) * 100)); probe(); draw(); X.step(2); }
  function probe() { const i = pctI(g, P.px), j = pctJ(g, P.py), k = j * GW + i; cur = { i, j, z: g.a[k], tp: C6.tp.a[k], sl: S.a[k], c6: C6.c[k], cl: cls[k] }; T.place(mkC, i, j); }
  function scene() {
    mk.forEach((m, q) => { const a = st.ann[q]; m.visible = !!a; lb[q].show(!!a); if (!a) return; T.place(m, a[1], a[2]); m.head.material = X.mat(S6C[a[0]], { e: S6C[a[0]], ei: 0.3 });
      const t = T.c2w(a[1], a[2], 0.55); lb[q].at([t.x, t.y, t.z]).set(`${q + 1} ${a[3] ? "✓" : "✗"}`); });
  }
  // домог: minA %-иас бага ангийг «Бусад» болгон нэгтгэх, дараалал — ангиар эсвэл талбайгаар
  function legendItems() {
    const N = names(), Cc = cols(), mA = +P.minA, it = N.map((t, q) => ({ q, t, c: Cc[q], a: ar[q] })).filter((o) => o.a > 0); let rest = 0;
    const keep = it.filter((o) => { if (mA > 0 && o.a < mA) { rest += o.a; return false; } return true; }); if (P.lg === "area") keep.sort((a, b) => b.a - a.a);
    if (rest > 0) keep.push({ q: -1, t: `Бусад (< ${nf(mA, 0)} %)`, c: "#cbd5e1", a: rest }); return keep;
  }
  function draw() {
    const Cc = cols(), CR = Cc.map(h2r), mx = 16, my = 70, mw = 640, mh = 360, sx = mw / (GW - 1), sy = mh / (GH - 1);
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 1024, 640); KIT.tx(c, "Геоморфологийн зураг", 16, 30, { s: 28, w: 900, c: "#0f172a" });
    KIT.tx(c, `${KS(kind())} · ${w10() ? "Вейссийн 10 анги" : "Налуугийн байрлалын 6 анги"} · сургалтын (зохиомол) гадарга`, 16, 56, { s: 16, c: "#475569", max: 640 });
    const mA = +P.minA, merged = new Set(names().map((_, q) => q).filter((q) => mA > 0 && ar[q] > 0 && ar[q] < mA));
    GK.drawGrid(c, CG, (v, i, j) => { const q = v | 0, h = 0.62 + 0.5 * HS.a[j * GW + i], b = merged.has(q) ? [203, 213, 225] : CR[q] || CR[0]; return [b[0] * h, b[1] * h, b[2] * h];
      }, mx, my, mw, mh, { smooth: false });
    c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.strokeRect(mx, my, mw, mh);
    st.ann.forEach((a, q) => { const x = mx + a[1] * sx, y = my + a[2] * sy; c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.strokeStyle = S6C[a[0]]; c.lineWidth = 4; c.stroke();
      KIT.tx(c, String(q + 1), x, y + 1, { s: 13, w: 900, c: "#0f172a", a: "center" }); });
    if (cur) { const x = mx + cur.i * sx, y = my + cur.j * sy; c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x + 10, y); c.moveTo(x, y - 10); c.lineTo(x, y + 10); c.stroke(); }
    northArrow(c, mx + mw - 26, my + 34, 20); scaleBar(c, mx + 10, my + mh + 14, mw / ((GW - 1) * GC), 220);
    KIT.tx(c, `TPI: r₁ = ${r1() * GC} м${w10() ? `, r₂ = ${r2() * GC} м` : ""}, t = ${nf(+P.t, 2)}σ · DEM ${GC} м · налуу ≤ 5° — тэгш`, mx + 260, my + mh + 22, { s: 14, c: "#475569", max: 380 });
    // домог
    const items = legendItems(), lx = 676, ly = 70, lh = Math.min(34, 360 / Math.max(1, items.length)); c.fillStyle = "#ffffff"; c.fillRect(lx - 8, ly - 4, 340, 520); c.strokeStyle = "#94a3b8"; c.lineWidth = 1.5;
    c.strokeRect(lx - 8, ly - 4, 340, 520); KIT.tx(c, "Домог", lx + 4, ly + 16, { s: 20, w: 800, c: "#0f172a" });
    items.forEach((o, q) => { const y = ly + 40 + q * lh; c.fillStyle = o.c; c.fillRect(lx + 4, y - lh * 0.32, 30, lh * 0.64); c.strokeStyle = "#475569"; c.lineWidth = 1;
      c.strokeRect(lx + 4, y - lh * 0.32, 30, lh * 0.64);
      KIT.tx(c, o.t, lx + 42, y, { s: Math.min(16, lh * 0.5), c: "#0f172a", max: 220 }); KIT.tx(c, `${nf(o.a, 1)} %`, lx + 320, y, { s: Math.min(15, lh * 0.48), c: "#334155", a: "right" }); });
    const yA = ly + 48 + items.length * lh; KIT.tx(c, "Тэмдэглэгээ: ○ дугаар — 3D туг", lx + 4, Math.min(560, yA), { s: 14, c: "#475569", max: 320 });
    bd.dirty();
  }
  function addAnn() {
    if (st.ann.length >= NA) { X.note(`Хамгийн ихдээ ${NA} тэмдэглэгээ — сүүлийнхийг арилгана уу`, true); return; }
    const ty = clamp(+P.ann | 0, 0, 5), { i, j } = cur; let n = 0; for (let y = Math.max(0, j - 1); y <= Math.min(GH - 1, j + 1); y++) for (let x = Math.max(0, i - 1); x <= Math.min(GW - 1, i + 1);
      x++) if (C6.c[y * GW + x] === ty) n++;
    const good = C6.c[j * GW + i] === ty || n >= 3; st.ann.push([ty, i, j, good ? 1 : 0]); st.na++; if (good) { st.nok++; st.typ |= 1 << ty; }
    X.row([`Тэмдэглэгээ ${st.ann.length}`, "6 анги", `${r1() * GC}`, S6N[ty], nf(cur.z, 0), sgn(cur.tp, 1), nf(cur.sl, 1), good ? "✓" : `✗ (энд: ${S6N[cur.c6]})`]);
    X.note(good ? `${S6N[ty]} — зөв` : `Энэ цэг «${S6N[cur.c6]}» ангид байна`, !good); scene(); draw(); X.step(2);
  }
  function score() {
    const Mp = st.maps, c1 = new Set(Mp.map((m) => m[2] + "|" + m[3])).size >= 2, c2 = new Set(Mp.map((m) => m[1])).size >= 2, acc = st.na ? st.nok / st.na : 0;
    const c3 = st.nok >= 4 && acc >= 0.75, c4 = pop(st.typ) >= 4, c5 = Mp.some((m) => m[5] > 0) && Mp.some((m) => m[6] === "area"), c6 = new Set(Mp.map((m) => m[0])).size >= 2;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 25 : 0) + (c4 ? 10 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 2 ба түүнээс олон радиусаар зураг бүртгэсэн (20) — радиус томрох тусам том хэлбэр (хяр, хөндий) ялгарна<br>` +
      `${ok(c2)} 6 ба 10 ангийн схемийг хоёуланг нь (15)<br>${ok(c3)} Тэмдэглэгээ: ${st.nok}/${st.na} зөв (${nf(acc * 100, 0)} %, ≥ 4 ба ≥ 75 %, 25)<br>` +
      `${ok(c4)} ${pop(st.typ)} төрлийн хэлбэрийг зөв тэмдэглэсэн (≥ 4, 10)<br>${ok(c5)} Домгийг ерөнхийлж (жижиг анги нэгтгэх) ба талбайгаар эрэмбэлсэн (15)<br>` +
      `${ok(c6)} ${new Set(Mp.map((m) => m[0])).size} төрлийн рельефт зураг гаргасан (≥ 2, 15)<br>Лавлах: геоморфологийн зурагт гарчиг, домог, масштаб, хойд зүг, эх сурвалж (DEM, арга) заавал байна.`);
    X.step(5);
  }
  return {
    title: "Геоморфологийн зураглал: TPI-ээр гадаргын хэлбэрийг ангилах",
    goal: "DEM-ээс <b>TPI</b> (байрлалын топографийн индекс) тооцож гадаргын хэлбэрийг <b>6 анги</b> (налуугийн байрлал) ба <b>10 анги</b> (Вейсс)-д ангилж геоморфологийн зураг гаргах; " +
      "гадарга дээр хэлбэрийг <b>тэмдэглэж</b> ангилалтай тулгах; <b>домог</b> зохиож (ерөнхийлөх, эрэмбэлэх), масштаб, хойд зүгтэй зургийн загвар бүрдүүлэх.",
    kit: ["DEM 161 × 91 нүд (24 м), 3.84 × 2.16 км", "TPI (жижиг ба том цонх), налуу", "Зургийн самбар: гарчиг, домог, масштаб, хойд зүг", "Тэмдэглэгээний туг (≤ 12)"],
    theory: "<b>TPI</b> = z<sub>0</sub> − z̄ (радиус r-ийн цонхны дундаж): эерэг — орчноосоо өндөр (хяр, орой), сөрөг — нам (хөндий), 0 орчим — тэгш эсвэл жигд налуу.<br>" +
      "<b>6 анги</b> (Вейсс 2001): TPI/σ ≤ −t хөндий; −t…−t/2 доод налуу; |TPI| < t/2 ба налуу ≤ 5° тэгш, > 5° дунд налуу; t/2…t дээд налуу; ≥ t хяр, орой.<br>" +
      "<b>10 анги</b> — жижиг (r₁) ба том (r₂) цонхны TPI-г хослуулна: хавцал, жалга, U хөндий, тал, задгай налуу, дээд налуу, жижиг хяр, уулын орой …<br>" +
      "<b>Радиус</b> — масштабын сонголт: жижиг r нарийн хэлбэрийг, том r томоохон хэлбэрийг ялгана. <b>Домог</b> — ангийн өнгө, нэр, талбай; бага талбайтай ангийг нэгтгэх нь ерөнхийлөлт.",
    safety: "Компьютерийн ажил. Автомат ангиллыг хээрийн ажиглалт, агаарын зургаар шалгана; зохиомол гадаргын зураг бодит газрыг илэрхийлэхгүй.",
    steps: ["Рельеф, схем, радиусыг сонгож зураглалыг 3D ба самбар дээр харна — «Зургийг бүртгэх».", "Радиус (r₁, r₂) ба босго (t)-ыг өөрчилж дахин бүртгэнэ.",
      "Гадарга дээр дарж (эсвэл X, Y) цэг сонгоод хэлбэрийн төрлийг сонгож «Тэмдэглэх» — 4-өөс олон.", "Домгийг ерөнхийлж (жижиг анги нэгтгэх %), талбайгаар эрэмбэлж бүртгэнэ.",
      "Өөр рельефт давтана.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "kind", n: "Рельеф", opts: GMK.map((k) => [k, TKN[k]]), v: "mount" },
      { k: "sch", n: "Ангиллын схем", opts: [["s6", "Налуугийн байрлал (6 анги)"], ["w10", "Вейсс (10 анги)"]], v: "s6" },
      { k: "r1", n: "Жижиг цонх r₁ (нүд, × 24 м)", min: 2, max: 8, step: 1, v: 4 },
      { k: "r2", n: "Том цонх r₂ (нүд, × 24 м)", min: 8, max: 30, step: 1, v: 16 },
      { k: "t", n: "Босго t", u: "σ", min: 0.5, max: 1.5, step: 0.25, v: 1 },
      { k: "ann", n: "Тэмдэглэх хэлбэр", opts: S6N.map((t, q) => [q, t]), v: 5 },
      { k: "px", n: "Цэг: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "py", n: "Цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "minA", n: "Домог: жижиг анги нэгтгэх (<)", u: "%", min: 0, max: 10, step: 1, v: 0 },
      { k: "lg", n: "Домгийн дараалал", opts: [["order", "Ангийн дарааллаар"], ["area", "Талбайгаар (ихээс)"]], v: "order" },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 0.5, max: 4, step: 0.5, v: 1 },
    ],
    actions: [{ k: "rec", n: "Зургийг бүртгэх", icon: "rec", pri: true }, { k: "add", n: "Тэмдэглэх", icon: "plus" }, { k: "undo", n: "Сүүлийн тэмдэглэгээг арилгах", icon: "x" },
      { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Гадаргын хэлбэр", y: "Талбай, %", type: "line", series: [] },
    cols: ["Бүртгэл", "Схем", "Радиус, м", "Хэлбэр", "Өндөр, м", "TPI, м", "Налуу, °", "Дүн"],
    view: VIEWB(K),
    reset() { st.seed = seed0(); st.ann = []; st.na = st.nok = st.typ = 0; st.maps = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind" || k === "hx") { if (k === "kind") st.ann = []; build(); if (k === "kind") X.step(4); }
      else if (k === "sch" || k === "r1" || k === "r2" || k === "t") { analyze(); X.step(1); } else if (k === "px" || k === "py") { probe(); draw(); X.step(2); }
      else if (k === "minA" || k === "lg") { draw(); X.step(3); }
    },
    onAction(k) {
      if (k === "rec") { const it = legendItems(), dom = ar.indexOf(Math.max(...ar)), N = names();
        X.row(["Зураг", w10() ? "10 анги" : "6 анги", w10() ? `${r1() * GC} / ${r2() * GC}` : `${r1() * GC}`, `давамгай: ${N[dom]} ${nf(ar[dom], 1)} %`, "—", `σ ${nf(C6.sd, 1)}`, nf(gstats(S).mean, 1),
          `домог ${it.length} мөр${+P.minA > 0 ? ", ерөнхийлсөн" : ""}`]);
        st.maps.push([kind(), w10() ? "w10" : "s6", r1(), w10() ? r2() : 0, +P.t, +P.minA, P.lg === "area" ? "area" : "order"]); if (st.maps.length > 40) st.maps.shift();
        X.note("Зургийг бүртгэв"); X.step(0); if (st.maps.length > 1) X.step(1); if (+P.minA > 0) X.step(3); }
      else if (k === "add") addAnn();
      else if (k === "undo") { if (!st.ann.length) { X.note("Тэмдэглэгээ алга", true); return; } st.ann.pop(); scene(); draw(); }
      else if (k === "new") { st.seed = seed0(); st.ann = []; build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Цэгийн өндөр", nf(cur?.z, 0), "м"], ["TPI (r₁)", sgn(cur?.tp, 1), "м"], ["TPI / σ", sgn(cur ? cur.tp / (C6.sd || 1) : NaN, 2)], ["Налуу", nf(cur?.sl, 1), "°"],
      ["Ангилал (энэ цэг)", cur ? names()[cur.cl] || "—" : "—"], ["Давамгай хэлбэр", ar.length ? `${names()[ar.indexOf(Math.max(...ar))]} (${nf(Math.max(...ar), 1)} %)` : "—"],
      ["Домгийн мөр", String(legendItems().length)], ["Тэмдэглэгээ (зөв / нийт)", `${st.nok} / ${st.na}`]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, ann: st.ann, na: st.na, nok: st.nok, typ: st.typ, maps: st.maps }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.ann = arr(s.ann, NA).filter((a) => Array.isArray(a) && a.length >= 4).map((a) => [Math.round(num(a[0], 0, 5, 0)), Math.round(num(a[1], 0, GW - 1, 0)), Math.round(num(a[2], 0, GH - 1, 0)), a[3] ? 1 : 0]);
      st.na = Math.round(num(s.na, 0, 1e6, 0)); st.nok = Math.round(num(s.nok, 0, st.na, 0)); st.typ = Math.round(num(s.typ, 0, 63, 0));
      st.maps = arr(s.maps, 40).filter((m) => Array.isArray(m) && m.length >= 7).map((m) => [oneOf(m[0], GMK, "mount"), oneOf(m[1], ["s6", "w10"], "s6"), Math.round(num(m[2], 2, 8, 4)),
        Math.round(num(m[3], 0, 30, 0)), num(m[4], 0.5, 1.5, 1), num(m[5], 0, 10, 0), oneOf(m[6], ["order", "area"], "order")]);
      if (sd !== st.seed) { st.seed = sd; build(); } else { scene(); draw(); }
    },
    dispose() { CACHE.clear(); },
  };
};

/* ======================= mtn — уулын гадаргын хэлбэр ======================= */
const UW = 161, UH = 91, UC = 30, UKX = (UW - 1) * UC / 1000, UKY = (UH - 1) * UC / 1000; // 4.8 × 2.7 км
const UEL = ["peak", "ridge", "pass", "valley", "flank", "foot"];
const UEN = { peak: "Орой", ridge: "Хяр", pass: "Даваа", valley: "Хөндий", flank: "Хажуу", foot: "Бэл" };
const UEC = { peak: "#dc2626", ridge: "#f97316", pass: "#a855f7", valley: "#2563eb", flank: "#65a30d", foot: "#a16207" };
const UCN = ["тал (уулын гадна)", "бэл", "хяр", "хөндий", "хажуу"], UMT = { single: "Нэг оргилт массив", ridge: "Сунасан хяр уул", multi: "Олон оргилт уул" };
// massif — уулын шуугианыг (terrain mount) массивын бүрхүүлээр (E: 1 — гол хэсэг, 0 — тал) үржүүлнэ; орой, даваа, нүдний ангийг тооцно
function massif(seed, mt) {
  return memo(`mt|${seed}|${mt}`, () => {
    const f0 = band(terrain(seed, { n: UW, kind: "mount", cell: UC, relief: 1, base: 0 }), UH), N = noise(seed + 23), R = rng(seed * 13 + 1), g = grid(UW, UH, 0, UC), n = UW * UH, E = new Float32Array(n);
    const th = (R() - 0.5) * 0.7, cx = UKX / 2 + (R() - 0.5) * 0.5, cy = UKY / 2 + (R() - 0.5) * 0.3, ux = Math.cos(th), uy = Math.sin(th);
    const bl = [0, 1, 2].map((q) => [cx + (q - 1) * 1.35 + (R() - 0.5) * 0.3, cy + (R() - 0.5) * 0.6, 0.72 + 0.2 * R()]);
    for (let j = 0; j < UH; j++) for (let i = 0; i < UW; i++) {
      const x = i * UC / 1000, y = j * UC / 1000, k = j * UW + i, dx = x - cx, dy = y - cy; let d;
      if (mt === "ridge") d = Math.hypot(Math.max(0, Math.abs(dx * ux + dy * uy) - 1.35) / 0.9, (-dx * uy + dy * ux) / 0.72);
      else if (mt === "multi") { d = 9; for (const [bx, by, br] of bl) d = Math.min(d, Math.hypot(x - bx, (y - by) * 1.1) / br); }
      else d = Math.hypot(dx / 1.55, dy / 1.0);
      const e = 1 - sstep(0.3, 1.15, d + 0.1 * N.fbm(x * 1.2, y * 1.2, O3)); E[k] = e;
      g.a[k] = 1226 + 13 * N.fbm(x * 0.8 + 3, y * 0.8, O4) + 4 * N.fbm(x * 4, y * 4, O3) + e * (120 + 780 * Math.pow(e, 0.6) * (0.3 + 0.7 * f0.a[k]));
    }
    const S = slope(g), tS = tpi(g, 3), sdS = gstats(tS).sd || 1, t2 = tpi(g, 2), gs = gmap(g, (v, i, j) => v - t2.a[j * UW + i]), cls = new Int8Array(n);
    for (let k = 0; k < n; k++) { const e = E[k]; cls[k] = e < 0.05 ? 0 : e < 0.3 ? 1 : tS.a[k] > 0.7 * sdS ? 2 : tS.a[k] < -0.7 * sdS ? 3 : 4; }
    // 16 чиглэлийн цагираг (r = 6 нүд = 180 м) дээрх өндрийн тэмдэг: орой — бүгд доор; даваа — дээш/доош ≥ 4 удаа солигдоно
    const ring = (i, j, z0, thr) => { let ch = 0, first = 0, prev = 0, hi = 0, lo = 0;
      for (let q = 0; q < 16; q++) { const a = q * Math.PI / 8, v = bil(gs, i + Math.cos(a) * 6, j + Math.sin(a) * 6) - z0, s = v > thr ? 1 : v < -thr ? -1 : 0; if (!s) continue; if (s > 0) hi++; else lo++;
        if (!first) first = s; else if (s !== prev) ch++; prev = s; }
      if (first && prev !== first) ch++; return { ch, hi, lo }; };
    const pk = [], ps = [];
    for (let j = 7; j < UH - 7; j++) for (let i = 7; i < UW - 7; i++) { const k = j * UW + i; if (E[k] < 0.3) continue; const z = gs.a[k];
      let mx = true; for (let b = -1; b <= 1 && mx; b++) for (let a = -1; a <= 1; a++) if ((a || b) && gs.a[k + b * UW + a] > z) { mx = false; break; }
      if (mx) { const r = ring(i, j, z, 8); if (r.hi === 0 && r.lo >= 12) pk.push([i, j, g.a[k]]); continue; }
      const r = ring(i, j, z, 18); if (r.ch >= 4 && r.hi >= 3 && r.lo >= 3) ps.push([i, j, tS.a[k]]); }
    const nms = (L, rad, cap) => { const o = []; for (const p of L) { if (o.length >= cap) break; if (o.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > rad)) o.push(p); } return o; };
    return { g, E, S, tS, sdS, cls, peaks: nms(pk.sort((a, b) => b[2] - a[2]), 7, 10), passes: nms(ps.sort((a, b) => b[2] - a[2]), 7, 8), cv: curvature(g).plan };
  });
}
M.mtn = (X, K, B, G) => {
  const NT = 16, st = { seed: seed0(), tags: [], nT: 0, nOk: 0, found: 0, lays: 1, mts: 1 }, P = X.p, ov = ovl(X, K), SM = K.small;
  let T = null, tKey = "", D0 = null, g = null, CT = null, ISO = null, cur = null, mkP = null, zs = null, TPG = null;
  const mk = [], lb = []; for (let q = 0; q < NT; q++) lb.push(K.label("", [0, 0, 0], { wide: true, show: false }));
  const wk = walker(K, "#0ea5e9", 0.2), mtK = () => oneOf(P.mt, Object.keys(UMT), "single"), elK = () => oneOf(P.tag, UEL, "peak");
  function build() {
    D0 = massif(st.seed, mtK()); g = D0.g; zs = gstats(g); ISO = isoLines(g, 16); TPG = grid(UW, UH, 0, UC); TPG.a.set(D0.tS.a); const key = String(P.hx);
    if (!T || key !== tKey) { T?.dispose(); tKey = key; CT = null; mk.length = 0;
      T = G.terrain(g, { size: 12, hx: +P.hx, at: [0, 0, 0.1], color: "elev", pick: onPick, tag: "Уулын гадарга — дарж цэг сонгоод «Тэмдэглэх»" });
      for (let q = 0; q < NT; q++) { const m = T.mark(0, 0, "#ffffff", 0.9); m.visible = false; mk.push(m); } mkP = T.mark(0, 0, "#0ea5e9", 1.2); T.g.add(wk); }
    else T.set(g, { rebase: true });
    if (CT) CT.set(ISO.lines); else CT = T.segs(ISO.lines, "#3b2a1a", { op: 0.45 });
    paint(); probe(); scene();
  }
  function onPick(i, j) { X.setParam("px", Math.round(i / (UW - 1) * 100)); X.setParam("py", Math.round(j / (UH - 1) * 100)); probe(); X.step(0); }
  function probe() {
    const i = pctI(g, P.px), j = pctJ(g, P.py), k = j * UW + i, w1 = winStat(g, i, j, 0, 33);
    cur = { i, j, k, z: g.a[k], rel: g.a[k] - w1.min, top: g.a[k] - w1.max, sl: D0.S.a[k], tp: D0.tS.a[k], cv: D0.cv.a[k] };
    T.place(mkP, i, j); T.place(wk, clamp(i + 2, 0, UW - 1), j); prof();
  }
  function prof() {
    const ew = P.pdir !== "ns", p0 = ew ? [0, cur.j] : [cur.i, 0], p1 = ew ? [UW - 1, cur.j] : [cur.i, UH - 1], Pf = profile(g, p0, p1, 121);
    X.plotSet(0, Pf.map((p) => [+(p.d / 1000).toFixed(3), +p.z.toFixed(1)])); X.chartCfg({ lines: [{ x: +((ew ? cur.i : cur.j) * UC / 1000).toFixed(3), n: "Цэг", c: "#0ea5e9" }] });
  }
  function paint() {
    const v = P.lay; T.shade(true);
    if (v === "slope") T.recolor({ g: D0.S, fn: (d) => SCRGB[sclOf(d)] });
    else if (v === "tpi") T.recolor({ g: TPG, fn: (t) => cmap("div", clamp(t / (2 * D0.sdS), -1, 1)) });
    else if (v === "curv") T.recolor({ g: D0.cv, fn: (t) => cmap("div", clamp(t / 1.5, -1, 1)) });
    else T.recolor(hyp(zs.min, zs.max - zs.min));
    CT.mesh.visible = v === "elev"; legend();
  }
  function legend() {
    const c = ov.ctx, W = ov.W, H = ov.H, v = P.lay, LBo = { s: 11, color: "#e2e8f0" }; ovBg(ov);
    if (v === "slope") { ov.title(SM ? "Налуу, °" : "Налуугийн анги, °"); swatches(c, W, H, SCLN.map((t, q) => [t.split(" ")[0], SCOL[q]]), SM ? 2 : 1); }
    else if (v === "tpi") { ov.title(SM ? "TPI (90 м), м" : "TPI (90 м): улаан — хөндий, хөх — хяр, орой");
      legendBar(c, (t) => cmap("div", clamp(t / (2 * D0.sdS), -1, 1)), -Math.round(2 * D0.sdS), Math.round(2 * D0.sdS), 10, 8, W - 20, 14, "", LBo); }
    else if (v === "curv") { ov.title(SM ? "Хэвтээ муруйлт" : "Хэвтээ муруйлт, 1/(100 м): хөх — гүдгэр (хяр)"); legendBar(c, (t) => cmap("div", clamp(t / 1.5, -1, 1)), -1.5, 1.5, 10, 8, W - 20, 14, "", LBo); }
    else { ov.title(SM ? "Өндөр, м" : `Өндөр, м · изошугам ${nf(ISO.step, 0)} м`); legendBar(c, hyp(zs.min, zs.max - zs.min), zs.min, zs.max, 10, 8, W - 20, 14, "", LBo); }
  }
  function scene() {
    mk.forEach((m, q) => { const a = st.tags[q]; m.visible = !!a; lb[q].show(!!a); if (!a) return; T.place(m, a[1], a[2]); const col = UEC[a[0]]; m.head.material = X.mat(col, { e: col, ei: 0.3 });
      const t = T.c2w(a[1], a[2], 0.62); lb[q].at([t.x, t.y, t.z]).set(`${UEN[a[0]]} ${a[3] ? "✓" : "✗"}`); });
  }
  // шалгах: орой/даваа — илэрсэн цэгээс ≤ 3.5 нүд (≈ 100 м); бусад — нүдний анги (эсвэл 3 × 3-ын ≥ 3 нүд)
  function verify(el, i, j) {
    const near = (L) => L.reduce((m, p) => Math.min(m, Math.hypot(p[0] - i, p[1] - j)), Infinity), want = { ridge: 2, valley: 3, flank: 4, foot: 1 }[el];
    if (el === "peak" || el === "pass") { const d = near(el === "peak" ? D0.peaks : D0.passes);
      return { good: d <= 3.5, why: Number.isFinite(d) ? `ойрын ${UEN[el].toLowerCase()} ${nf(d * UC, 0)} м зайд` : "илрээгүй" }; }
    let n = 0; for (let y = Math.max(0, j - 1); y <= Math.min(UH - 1, j + 1); y++) for (let x = Math.max(0, i - 1); x <= Math.min(UW - 1, i + 1); x++) if (D0.cls[y * UW + x] === want) n++;
    const c0 = D0.cls[j * UW + i], good = (c0 === want || n >= 3) && (el !== "flank" || D0.S.a[j * UW + i] >= 10);
    return { good, why: `энэ цэг: ${UCN[c0]}${el === "flank" && D0.S.a[j * UW + i] < 10 ? ", налуу < 10°" : ""}` };
  }
  function tagIt() {
    if (st.tags.length >= NT) { X.note(`Хамгийн ихдээ ${NT} тэмдэглэгээ — сүүлийнхийг арилгана уу`, true); return; }
    const el = elK(), r = verify(el, cur.i, cur.j); st.tags.push([el, cur.i, cur.j, r.good ? 1 : 0]); st.nT++; if (r.good) { st.nOk++; st.found |= 1 << UEL.indexOf(el); }
    st.mts |= 1 << Object.keys(UMT).indexOf(mtK());
    X.row([st.nT, UEN[el], nf(cur.z, 0), nf(cur.rel, 0), nf(cur.sl, 1), sgn(cur.tp, 1), sgn(cur.cv, 2), r.good ? "✓" : `✗ (${r.why})`]);
    X.note(r.good ? `${UEN[el]} — зөв` : `${UEN[el]} биш: ${r.why}`, !r.good); scene(); X.step(r.good ? 2 : 1);
  }
  function score() {
    const fd = UEL.filter((e, q) => st.found & (1 << q)), acc = st.nT ? st.nOk / st.nT : 0, c7 = st.nT >= 8 && acc >= 0.7, c8 = pop(st.lays) >= 3, c9 = pop(st.mts) >= 2;
    const sc = fd.length * 12 + (c7 ? 12 : 0) + (c8 ? 8 : 0) + (c9 ? 8 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>` + UEL.map((e, q) => `${ok(st.found & (1 << q))} ${UEN[e]}`).join(" · ") + ` — ${fd.length}/6 элемент зөв (тус бүр 12, 72)<br>` +
      `${ok(c7)} Тэмдэглэгээ ${st.nOk}/${st.nT} зөв (${nf(acc * 100, 0)} %, ≥ 8 ба ≥ 70 %, 12)<br>${ok(c8)} ${pop(st.lays)} давхарга ашигласан (өндөр, налуу, TPI, муруйлт; ≥ 3, 8)<br>` +
      `${ok(c9)} ${pop(st.mts)} төрлийн уулын массивт тэмдэглэсэн (≥ 2, 8)<br>Одоогийн массив: орой ${D0.peaks.length}, даваа ${D0.passes.length} илэрсэн; хамгийн өндөр ${nf(zs.max, 0)} м, ` +
      `бэлээс харьцангуй өндөр ≈ ${nf(zs.max - zs.min, 0)} м.`);
    X.step(5);
  }
  return {
    title: "Уулын гадаргын хэлбэр: орой, хяр, даваа, хөндий, хажуу, бэл",
    goal: "3D уулын массив дээр <b>орой, хяр, даваа, хөндий, хажуу, бэл</b>-ийг таньж тэмдэглэх; цэг бүрийн <b>харьцангуй өндөр</b>, налуу, TPI, хэвтээ муруйлт ба хөндлөн профилиар " +
      "хэлбэрийг шалгах; гурван төрлийн массивт харьцуулах.",
    kit: ["Уулын массив 161 × 91 нүд (30 м), 4.8 × 2.7 км", "Хэмжигч хүн ба цэгийн туг", "Давхарга: өндөр, налуу, TPI, муруйлт", "Хөндлөн профиль (баруун–зүүн, хойд–өмнөд)", "Тэмдэглэгээний туг (≤ 16)"],
    theory: "<b>Орой</b> — орчныхоо бүх чиглэлд хамгийн өндөр цэг (TPI ≫ 0). <b>Хяр</b> — оройг холбосон гүдгэр шугам (хоёр тийш налуу, TPI > 0, хэвтээ муруйлт гүдгэр). " +
      "<b>Даваа</b> — хярын хамгийн нам цэг: хяр дагуу доош хотгор, хөндлөн чиглэлд өндөр (эмээлэн хэлбэр — эргэн тойронд өндөр/нам 2 удаа ээлжилнэ).<br>" +
      "<b>Хөндий</b> — хотгор сунасан хэлбэр (TPI < 0, ус хурна). <b>Хажуу</b> — орой ба хөндийн хоорондох налуу (≥ 10°). <b>Бэл</b> — уул тал руу шилжих доод хэсэг: налуу багасаж, " +
      "профиль хотгор болно.<br><b>Харьцангуй өндөр</b> = z − орчны (1 км) хамгийн нам цэг; <b>TPI</b> = z − 90 м радиусын дундаж. Шалгалт: орой/даваа — илэрсэн цэгээс ≈ 100 м-т; " +
      "бусад — нүдний анги (TPI ± 0.7σ, массивын бүс). Гадарга зохиомол, шалгуур — сургалтын утга.",
    safety: "Компьютерийн ажил. Ууланд явахдаа даваа, хяраар салхи, аянга, цасан нуранги, хөндийгөөр үерийн аюултайг санаж, маршрутаа урьдчилан мэдэгдэнэ.",
    steps: ["Гадарга дээр дарж (эсвэл X, Y) цэг сонгож өндөр, харьцангуй өндөр, налуу, TPI-г уншина.", "Элементийг сонгож «Тэмдэглэх» — буруу бол тайлбарыг уншина.",
      "Давхаргыг (TPI, муруйлт, налуу) сольж, хөндлөн профилиар 6 элементийг бүгдийг олно.", "Даваа: хяр дагуу профиль ∪, хөндлөн ∩ байх цэгийг хайна.", "Өөр төрлийн массивт давтана.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "mt", n: "Уулын массив", opts: Object.entries(UMT), v: "single" },
      { k: "tag", n: "Тэмдэглэх элемент", opts: UEL.map((e) => [e, UEN[e]]), v: "peak" },
      { k: "lay", n: "Давхарга", opts: [["elev", "Өндөршил, изошугам"], ["slope", "Налуугийн анги"], ["tpi", "TPI (байрлалын индекс)"], ["curv", "Хэвтээ муруйлт"]], v: "elev" },
      { k: "pdir", n: "Хөндлөн профиль", opts: [["ew", "Баруун — зүүн"], ["ns", "Хойд — өмнөд"]], v: "ew" },
      { k: "px", n: "Цэг: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "py", n: "Цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 3, step: 0.5, v: 1.5 },
    ],
    actions: [{ k: "tag", n: "Тэмдэглэх", icon: "plus", pri: true }, { k: "undo", n: "Сүүлийнхийг арилгах", icon: "x" }, { k: "new", n: "Шинэ уул", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай, км", y: "Өндөр, м", type: "line", series: [{ n: "Хөндлөн профиль", c: "#92400e" }] },
    cols: ["№", "Элемент", "Өндөр, м", "Харьц. өндөр, м", "Налуу, °", "TPI, м", "Муруйлт", "Дүн"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.tags = []; st.nT = st.nOk = st.found = 0; st.lays = 1; st.mts = 1; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "mt") { st.tags = []; st.mts |= 1 << Object.keys(UMT).indexOf(mtK()); build(); X.step(4); } else if (k === "hx") build();
      else if (k === "lay") { st.lays |= 1 << ["elev", "slope", "tpi", "curv"].indexOf(P.lay); paint(); X.step(2); }
      else if (k === "px" || k === "py") { probe(); X.step(0); } else if (k === "pdir") { prof(); X.step(3); }
    },
    onAction(k) {
      if (k === "tag") tagIt();
      else if (k === "undo") { if (!st.tags.length) { X.note("Тэмдэглэгээ алга", true); return; } st.tags.pop(); scene(); }
      else if (k === "new") { st.seed = seed0(); st.tags = []; build(); X.note("Шинэ уул (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Өндөр", nf(cur?.z, 0), "м"], ["Харьцангуй өндөр (1 км доторх нам цэгээс)", nf(cur?.rel, 0), "м"], ["Орчны (1 км) хамгийн өндөр цэгээс", sgn(cur?.top, 0), "м"],
      ["Налуу", nf(cur?.sl, 1), "°"], ["TPI (90 м)", sgn(cur?.tp, 1), "м"], ["Хэвтээ муруйлт", sgn(cur?.cv, 2), "1/100 м"], ["Тэмдэглэгээ (зөв / нийт)", `${st.nOk} / ${st.nT}`],
      ["Олдсон элемент", `${pop(st.found)} / 6`]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, tags: st.tags, nT: st.nT, nOk: st.nOk, found: st.found, lays: st.lays, mts: st.mts }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.tags = arr(s.tags, NT).filter((a) => Array.isArray(a) && a.length >= 4).map((a) => [oneOf(a[0], UEL, "peak"), Math.round(num(a[1], 0, UW - 1, 0)), Math.round(num(a[2], 0, UH - 1, 0)), a[3] ? 1 : 0]);
      st.nT = Math.round(num(s.nT, 0, 1e6, 0)); st.nOk = Math.round(num(s.nOk, 0, st.nT, 0)); st.found = Math.round(num(s.found, 0, 63, 0));
      st.lays = Math.round(num(s.lays, 0, 15, 1)); st.mts = Math.round(num(s.mts, 0, 7, 1));
      if (sd !== st.seed) { st.seed = sd; build(); } else scene();
    },
    dispose() { CACHE.clear(); },
  };
};

GK.engine("gdem", M);
})();
