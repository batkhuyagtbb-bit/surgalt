/* surgalt.mn — лабораторийн хөдөлгүүр «gmnd»: Монгол орны хүн ам, хот суурин, эдийн засгийн газарзүй (SGGeoKit + SGGeoData.MN).
   Суурь тайз: Монгол орны 3D рельеф (D.MN.dem 192, хилээс гадна — загварын суурь) эсвэл Улаанбаатарын Туулын хөндийн бүдүүвч рельеф (121 × 77, нүд ≈ 400 м)
   + гадаргад наасан сэдэвчилсэн зураг + ар талын самбар. Бүх тоо — ОЙРОЛЦОО, СУРГАЛТЫН утга (албан ёсны статистик биш).
   pop    — аймгуудын хүн ам (2000, 2010, ≈2020), нягтшил, өсөлт, байгалийн өсөлт ба цэвэр шилжилт (‰), 3D багана, шилжих хөдөлгөөний сум, Лоренцын муруй, Жини,
            хүн амын жинлэсэн төв (2000 → 2020 шилжилт), аймгийн 2030 оны хүн амын таамаг (seed).
   urban  — хотжилтын түвшин (1956–2020), 25 хотын зэрэглэл–хэмжээний (Зипф) хамаарал log–log, q-ийн регресс, тэргүүлэх хотын индекс, хотын шатлалын пирамид,
            нуугдмал хотын хүн амыг Зипфийн дүрмээр таамаглах (seed).
   ub     — Улаанбаатар: Туулын хөндийд тэлэлт 1950–2020 (тохиромжийн оноо + талбайн муруй), орон сууц / гэр хороолол / үйлдвэр, гэр хорооллын дахин
            төлөвлөлт, дүүргийн нягтшил, 3D хот; шинэ хорооллын талбайн сонголт (налуу, үер, ТХГН, зай — seed).
   air    — Улаанбаатарын өвлийн агаарын бохирдол: хөндийн хайрцаг загвар (холилдох өндөр × салхи), гэр хорооллын зуухны хоногийн явц, түлшний төрөл, ДЦС-ын
            утааны «фумигаци», инверсийн давхарга 3D, 8 станцын PM2.5, ДЭМБ ба MNS 4585 стандарттай харьцуулалт, өдрийн цаг уур (seed).
   mining — 13 том орд + шинэ төсөл (seed): боомт хүртэлх зай, авто ба төмөр замын зардал $/т, CO₂, экспортын чиглэл, нөлөөллийн бүс (ТХГН, гол, хот).
   tour   — 16 үзвэр газар: маршрут угсрах, зай/жолоодлогын цаг/өдөр, сарын тохиромж, даацын ачаалал, ойрын хөрш + 2-opt оновчлол, захиалгын шаардлага (seed).
   luse   — газрын нэгдмэл сангийн 7 ангилал (бэлчээр, тариалан, ой, ус, хот суурин, зам шугам, тусгай хэрэгцээ) 96 × 46 торонд хэсэгчилсэн бүтцээр, аймгийн
            бүтэц, 1990–2020 өөрчлөлт, хээрийн цэгийн шалгалт. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, TH = window.THREE;
const { clamp, lerp, nf, pack, seed0, tx, ticks } = KIT, { rx, hash } = BIZ;
const { gstats, map2d, legendBar, textFit, cmap, r2h, polyArea, hav, bil, pip, centroid, rasterize } = GK;

/* ---------- нийтлэг ---------- */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const intIn = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const ok = (b) => (b ? "✓" : "✗");
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const sum = (a) => { let s = 0; for (const v of a) s += v; return s; };
const D2R = Math.PI / 180, KMD = 111.195;
const NOTE = "Тоо, хэлбэр — ойролцоо сургалтын утга (албан ёсны статистик, хил биш)";
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const nfK = (v) => (Number.isFinite(+v) ? String(Math.round(+v)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") : "—");
const pct = (v, d = 1) => (Number.isFinite(v) ? nf(v, d) + " %" : "—");
const RCOL = { баруун: "#7c3aed", хангай: "#16a34a", төв: "#2563eb", зүүн: "#d97706", говь: "#dc2626" }, REG = ["баруун", "хангай", "төв", "зүүн", "говь"];
function lfit(pts) {   // шугаман регресс → {b, a, r2, n}
  const n = pts.length; if (n < 2) return { b: NaN, a: NaN, r2: NaN, n }; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
  const d = n * sxx - sx * sx; if (!(Math.abs(d) > 1e-12)) return { b: NaN, a: NaN, r2: NaN, n }; const b = (n * sxy - sx * sy) / d, a = (sy - b * sx) / n;
  const st = syy - sy * sy / n, se = st - b * (sxy - sx * sy / n); return { b, a, r2: st > 1e-12 ? 1 - se / st : NaN, n };
}
function segD(p, line) {   // цэгээс шугам хүртэлх хамгийн бага зай (км, хавтгай ойролцоолол)
  const kx = Math.cos(p[1] * D2R) * KMD; let best = Infinity;
  for (let q = 1; q < line.length; q++) { const ax = (line[q - 1][0] - p[0]) * kx, ay = (line[q - 1][1] - p[1]) * KMD, bx = (line[q][0] - p[0]) * kx, by = (line[q][1] - p[1]) * KMD;
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, t = L2 > 0 ? clamp(-(ax * dx + ay * dy) / L2, 0, 1) : 0; best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy)); }
  return best;
}
const circ = (at, r, n = 40) => { const k2 = Math.cos(at[1] * D2R) * KMD, o = [];
  for (let s = 0; s <= n; s++) { const t = s / n * Math.PI * 2; o.push([at[0] + Math.cos(t) * r / k2, at[1] + Math.sin(t) * r / KMD]); } return o; };
const chpM = (K) => K.sculpt("gmnd-chp", (s) => s.box(0.14, 0.06, 0.09, 0, 0, 0, "#9ca3af").cyl(0.012, 0.018, 0.23, 0.03, 0.04, 0, "#e5e7eb")
  .cyl(0.0125, 0.0125, 0.03, 0.03, 0.2, 0, "#dc2626"));
const box = (c, x, y, w, h, fill = "#ffffff", stroke = "#cbd5e1") => { c.fillStyle = fill; c.fillRect(x, y, w, h); c.strokeStyle = stroke; c.lineWidth = 1.5; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); };

/* ---------- Монголын DEM (192) — хилээс гадна загварын суурь ---------- */
let DMC = null;
function mdem(D) {
  if (DMC) return DMC;
  const g = D.MN.dem(192), s = gstats(g), base = Math.round(s.min - 170), v = { w: g.w, h: g.h, a: g.a.map((z) => (z === z ? z : base)), cell: g.cell, bbox: g.bbox.slice() };
  const bb = g.bbox, dl = (bb[2] - bb[0]) / g.w, dt = (bb[3] - bb[1]) / g.h;
  return (DMC = { g, v, s, base, cb: [bb[0] + dl / 2, bb[1] + dt / 2, bb[2] - dl / 2, bb[3] - dt / 2] });
}
const SZ = 12, HX = 55, AT = [0, 0, 0.75];
const ZBG = { steppe: "#e4d9a6", dsteppe: "#eadcae", desert: "#efdcb6", fsteppe: "#cddba4", taiga: "#a8c690", alpine: "#d8d2c6" };   // байгалийн бүсийн зөөлөн дэвсгэр
const VIEW = (K) => K.view({ w: 12.9, h: 9.4, target: [0, 2.75, -0.75], dir: [0, 0.62, 1] });
// Монголын 3D тайз: S.paint(fn, op) — хил дотор зурж, дээр нь аймгийн хил, гол, нуур, op.top; S.w(lon, lat, lift) → дэлхийн Vector3
function mscene(X, K, G, D, o = {}) {
  const dm = mdem(D), g = dm.v, MN = D.MN, OW = G.low ? 1024 : 1536, OH = Math.round(OW * (g.h - 1) / (g.w - 1)), k = OW / 1536;
  const Tm = G.terrain(g, { size: SZ, hx: HX, at: AT, color: () => [212, 207, 198], lift: 0.06, tag: o.tag || "Монгол орны рельеф (бүдүүвч, босоо өсгөлт ×55)",
    pick: o.pick ? (i, j) => { const q = D.gridLL(dm.g, i, j); if (MN.inside(q[0], q[1])) o.pick(q[0], q[1]); else X.note("Монгол орны хилээс гадна — хил дотор дарна уу", true); } : null });
  const cv = document.createElement("canvas"); cv.width = OW; cv.height = OH; const c = cv.getContext("2d"), M = map2d(c, { x: 0, y: 0, w: OW, h: OH, bbox: dm.cb, pad: 0 });
  const S = { T: Tm, dm, c, cv, M, OW, OH, k, MN,
    ij: (lon, lat) => { const q = D.gridIJ(dm.g, lon, lat); return [clamp(q[0], 0, g.w - 1), clamp(q[1], 0, g.h - 1)]; },
    w: (lon, lat, lift = 0) => { const q = S.ij(lon, lat); return Tm.c2w(q[0], q[1], lift); },
    top: AT[1] + Tm.yOf(dm.s.max),
    clip() { c.beginPath(); MN.outline.forEach((p, q) => { const a = M.xy(p[0], p[1]); if (q) c.lineTo(a[0], a[1]); else c.moveTo(a[0], a[1]); }); c.closePath(); },
    lake(l, fill) { if (l.poly) M.poly(l.poly, fill, "#1e3a8a", 1.1 * k); else M.pt(l.at, Math.max(4 * k, Math.sqrt(l.area / Math.PI) / KMD * M.s), fill, "#1e3a8a"); },
    paint(fn, op = {}) {
      c.fillStyle = "#cdc8be"; c.fillRect(0, 0, OW, OH);
      c.save(); S.clip(); c.clip(); c.fillStyle = op.bg || "#ece6d6"; c.fillRect(0, 0, OW, OH);
      if (op.zones) for (const z of MN.zones) for (const pl of z.polys || [z.poly]) if (pl && pl.length) M.poly(pl, ZBG[z.k] || "#e6dcae", null);
      try { fn?.(c, M); } catch (e) { console.error(e); } c.restore();
      if (op.aimag !== false) for (const a of MN.aimag) for (const p of a.polys) M.poly(p, null, "rgba(30,41,59,.38)", 1.3 * k);
      if (op.rivers !== false) for (const r of MN.rivers) M.line(r.line, "#2563eb", 1.8 * k);
      if (op.lakes !== false) for (const l of MN.lakes) S.lake(l, "#3b82f6");
      M.poly(MN.outline, null, "#7f1d1d", 3.4 * k);
      try { op.top?.(c, M); } catch (e) { console.error(e); }
      Tm.overlay(cv);
    },
    txt: (ll, s, size = 15, o2 = {}) => M.text(ll, s, Object.assign({ size: size * k }, o2)),
  };
  return S;
}
// ар талын самбар (рельефийн ард, хөлтэй)
function board(X, K, G, title, z = -3.05) {
  const W = 10.2, X0 = 0.35, B = G.board(1024, 576, { w: W, at: [X0, 0.95, z], tilt: -0.08, title });
  for (const s of [-1, 1]) { const r = K.rod(0.05, "#57534e"); K.seg(r, [X0 + s * W * 0.4, 0, z - 0.52], [X0 + s * W * 0.4, 1.02, z - 0.52]); K.root.add(r); }
  B.draw = (head, fn) => { const c = B.ctx, w = B.cw, h = B.ch; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, w, h); c.fillStyle = "#0f172a"; c.fillRect(0, 0, w, 44);
    tx(c, head, w - 16, 22, { s: 21, c: "#f8fafc", a: "right", max: w - 300 }); try { fn(c, w, h); } catch (e) { console.error(e); }
    tx(c, NOTE, w - 12, h - 12, { s: 12, w: 600, c: "#64748b", a: "right", max: w - 24 }); B.dirty(); };
  return B;
}
const ovl = (X, K) => X.overlay({ title: "", w: K.small ? 172 : 300, h: K.small ? 76 : 58 });
function ovBar(ov, title, cm, lo, hi) { const c = ov.ctx; c.fillStyle = "#0b1020"; c.fillRect(0, 0, ov.W, ov.H); ov.title(title); legendBar(c, cm, lo, hi, 10, 8, ov.W - 20, 14, "", { s: 11, color: "#e2e8f0" }); }
function ovSw(ov, K, title, items) {
  const c = ov.ctx, rows = K.small && items.length > 3 ? 2 : 1, per = Math.ceil(items.length / rows), bw = (ov.W - 16) / per, rh = (ov.H - 4) / rows;
  c.fillStyle = "#0b1020"; c.fillRect(0, 0, ov.W, ov.H); ov.title(title); c.font = FNT(11, 700); c.textAlign = "center"; c.textBaseline = "top";
  items.forEach(([t, col], q) => { const x = 8 + (q % per) * bw, y = 6 + Math.floor(q / per) * rh; c.fillStyle = col; c.fillRect(x + 2, y, bw - 4, 13);
    c.fillStyle = "#e2e8f0"; c.fillText(textFit(c, t, bw - 2), x + bw / 2, y + 16); });
}

/* ---------- Улаанбаатар: Туулын хөндийн бүдүүвч рельеф (121 × 77, нүд ≈ 397 м) ба тэлэлтийн загвар ---------- */
const UW = 121, UH = 77, UKX = KMD * Math.cos(47.915 * D2R), UCK = 0.64 * UKX / (UW - 1), UBB = [106.58, 47.78, 107.22, +(47.78 + (UH - 1) * UCK / KMD).toFixed(5)];
const UC = [106.917, 47.919], UCA = UCK * UCK;   // төв талбай, нүдний талбай км²
const UAY = [[1940, 0], [1950, 6], [1960, 22], [1970, 45], [1980, 78], [1990, 112], [2000, 172], [2010, 272], [2020, 336]];   // барилгажсан талбай, км² (сургалтын)
const UPOP = [[1950, 70], [1956, 118], [1963, 195], [1969, 267], [1979, 403], [1989, 548], [2000, 760], [2010, 1240], [2020, 1540]];   // хүн ам, мян. (ойролцоо)
const ipl = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let q = 1; q < T.length; q++) if (x <= T[q][0]) return lerp(T[q - 1][1], T[q][1], (x - T[q - 1][0]) / (T[q][0] - T[q - 1][0])); return T[T.length - 1][1]; };
let UBG = null;
function ubg(D) {
  if (UBG) return UBG;
  const ub = D.MN.ub, N = UW * UH, lon = new Float32Array(N), lat = new Float32Array(N), z = new Float32Array(N), fl = new Float32Array(N), dd = new Float32Array(N), dc = new Float32Array(N);
  const inG = new Uint8Array(N), dist = new Int8Array(N).fill(-1), tl = ub.tuul.slice().sort((a, b) => a[0] - b[0]);
  const latT = (lo) => ipl(tl.map((p) => [p[0], p[1]]), lo), NZ = GK.noise(4719);
  const bumps = [[106.63, 47.925, 290, 4.5], [107.1, 47.94, 240, 3.5], [106.9, 48.03, 300, 3], [106.72, 48.02, 160, 3], [107.15, 48.04, 240, 4]];
  for (let j = 0, k = 0; j < UH; j++) for (let i = 0; i < UW; i++, k++) {
    const lo = UBB[0] + i / (UW - 1) * (UBB[2] - UBB[0]), la = UBB[3] - j / (UH - 1) * (UBB[3] - UBB[1]); lon[k] = lo; lat[k] = la;
    const x = (lo - 106.9) * UKX, d = (la - latT(lo)) * KMD, f = 1350 + 1.0 * x; let h = 0;
    if (d < 0) h += 860 * Math.pow(sstep(0.6, 7.5, -d), 1.1) * (0.4 + 0.6 * Math.exp(-(((lo - 106.99) / 0.17) ** 2)));
    else h += 150 * sstep(0.8, 14, d) + 220 * sstep(10, 22, d) - 60 * Math.exp(-(((lo - 106.92) / 0.022) ** 2)) * sstep(1, 9, d);
    if (d > 0.8) for (const [bx, by, A, r] of bumps) h += A * Math.exp(-(((lo - bx) * UKX) ** 2 + ((la - by) * KMD) ** 2) / (r * r)) * sstep(0.8, 3, d);
    h += h * 0.12 * NZ.fbm(i / 14, j / 14, { oct: 4 }) + 5 * NZ.n2(i / 4, j / 4); if (Math.abs(d) < 0.35) h -= 7 * (1 - Math.abs(d) / 0.35);
    z[k] = f + Math.max(-8, h); fl[k] = f; dd[k] = d; dc[k] = Math.hypot((lo - UC[0]) * UKX, (la - UC[1]) * KMD);
    if (pip([lo, la], ub.ger)) inG[k] = 1;
    for (let q = 0; q < ub.districts.length; q++) { const p = ub.districts[q].poly; if (p && pip([lo, la], p)) { dist[k] = q; break; } }
  }
  const g = { w: UW, h: UH, a: z, cell: UCK * 1000 }, sl = GK.slope(g), R = rx(90417), sc = new Float32Array(N), order = [];
  for (let k = 0; k < N; k++) { const ha = z[k] - fl[k], s = sl.a[k];
    let v = -dc[k] - 0.22 * s + (Math.abs(dd[k]) < 4 ? 2.4 : 0) + (dd[k] > 0 ? 0.6 : 0) + 1.5 * R.g();
    if (Math.abs(dd[k]) < 0.45) v -= 9; if (s > 14 || ha > 420) v -= 25; if (dd[k] < -2.2) v -= 30; sc[k] = v; order.push(k); }
  order.sort((a, b) => sc[b] - sc[a]);
  const yr = new Float32Array(N).fill(NaN), typ = new Int8Array(N).fill(-1), re = new Float32Array(N).fill(NaN), Amax = UAY[UAY.length - 1][1];
  order.forEach((k, r) => { const A = (r + 1) * UCA; if (A > Amax) return; let y = 2020;
    for (let q = 1; q < UAY.length; q++) if (A <= UAY[q][1]) { y = lerp(UAY[q - 1][0], UAY[q][0], (A - UAY[q - 1][1]) / (UAY[q][1] - UAY[q - 1][1])); break; }
    yr[k] = Math.round(y); const ha = z[k] - fl[k];
    typ[k] = y >= 1962 && (inG[k] || (dd[k] > 1.2 && ha > 25)) ? 1 : lon[k] < 106.83 && Math.abs(dd[k]) < 3.5 && R() < 0.45 ? 2 : 0;
    if (typ[k] === 1 && dc[k] < 4.6 && y < 1988) re[k] = Math.round(2008 + R() * 12); });
  return (UBG = { N, lon, lat, z, fl, dd, dc, inG, dist, sl, yr, typ, re, g, R });
}
const utyp = (U, k, Y) => (!(U.yr[k] <= Y) ? -1 : U.typ[k] === 1 && U.re[k] <= Y ? 0 : U.typ[k]);
function ustat(U, Y) {   // Y онд: барилгажсан, гэр, орон сууц, үйлдвэрийн талбай км²
  let a = 0, gr = 0, ap = 0, ind = 0; for (let k = 0; k < U.N; k++) { const t = utyp(U, k, Y); if (t < 0) continue; a++; if (t === 1) gr++; else if (t === 2) ind++; else ap++; }
  return { A: a * UCA, ger: gr * UCA, apt: ap * UCA, ind: ind * UCA };
}
const UAT = [0, 0, 0.45], USZ = 11;
// УБ-ын 3D тайз: рельеф + наасан зураг; S.w(lon, lat, lift)
function uscene(X, K, G, D, o = {}) {
  const U = ubg(D), OW = G.low ? 1024 : 1400, OH = Math.round(OW * (UH - 1) / (UW - 1)), k = OW / 1400;
  const Tm = G.terrain(U.g, { size: USZ, hx: 4, at: UAT, color: () => [214, 208, 196], lift: 0.06, tag: o.tag || "Туулын хөндийн бүдүүвч рельеф (босоо өсгөлт ×4)",
    pick: o.pick ? (i, j) => o.pick(U.lon[j * UW + i], U.lat[j * UW + i], j * UW + i) : null });
  const cv = document.createElement("canvas"); cv.width = OW; cv.height = OH; const c = cv.getContext("2d"), M = map2d(c, { x: 0, y: 0, w: OW, h: OH, bbox: UBB, pad: 0 });
  const S = { T: Tm, U, c, cv, M, OW, OH, k,
    ij: (lon, lat) => [clamp((lon - UBB[0]) / (UBB[2] - UBB[0]) * (UW - 1), 0, UW - 1), clamp((UBB[3] - lat) / (UBB[3] - UBB[1]) * (UH - 1), 0, UH - 1)],
    w: (lon, lat, lift = 0) => { const q = S.ij(lon, lat); return Tm.c2w(q[0], q[1], lift); },
    yF: (lon) => UAT[1] + Tm.yOf(1350 + (lon - 106.9) * UKX),   // хөндийн ёроолын (Туул) өндөр, дэлхийн y
    base(fn) {   // fn(k) → [r,g,b] | null (null = рельефийн өнгө)
      const cvR = rasterize({ w: UW, h: UH, a: U.z }, (v, i, j) => { const q = j * UW + i, r = fn?.(q); if (r) return r; const ha = v - U.fl[q];
        return ha > 600 ? [168, 158, 140] : ha > 180 ? [120, 140, 96] : ha > 40 ? [176, 176, 128] : [200, 194, 150]; }, { slot: "gmnd-ub" });
      c.imageSmoothingEnabled = true; c.drawImage(cvR, 0, 0, OW, OH);
    },
    paint(fn, op = {}) {
      S.base(op.cell); try { fn?.(c, M); } catch (e) { console.error(e); }
      if (op.dist !== false) for (const d of D.MN.ub.districts) if (d.poly) M.poly(d.poly, null, "rgba(30,41,59,.55)", 1.6 * k);
      M.line(D.MN.ub.tuul, "#1d4ed8", 4 * k);
      try { op.top?.(c, M); } catch (e) { console.error(e); }
      M.scale(); Tm.overlay(cv);
    },
    txt: (ll, s, size = 15, o2 = {}) => M.text(ll, s, Object.assign({ size: size * k }, o2)),
  };
  return S;
}
// УБ-ын барилгууд (K.inst): орон сууц/үйлдвэр — хайрцаг, гэр — цилиндр + конус; set(Y) — тухайн оны байдал
function ulots(K, S, low) {
  const U = S.U, cells = []; for (let k = 0; k < U.N; k++) if (U.yr[k] <= 2020 && (!low || k % 2 === 0)) cells.push(k);
  const bx = K.inst(K.boxGeo(), cells.length, { r: 0.8 }), gw = K.inst(K.geo("gmnd-gerw", () => new TH.CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0)), cells.length, { r: 0.9 });
  const gr = K.inst(K.geo("gmnd-gerr", () => new TH.ConeGeometry(1.08, 0.6, 10).translate(0, 1.3, 0)), cells.length, { r: 0.9 }), RR = rx(5521);
  const P = cells.map((k) => { const i = k % UW, j = (k / UW) | 0, p = S.T.c2w(i + (RR() - 0.5) * 0.5, j + (RR() - 0.5) * 0.5, 0); return { k, p, h: RR(), ry: RR() * 3 }; });
  let last = null;
  const set = (Y, colFn) => { last = Y;
    P.forEach((q, n) => { const t = utyp(U, q.k, Y);
      if (t === 0 || t === 2) { const ag = Y - (t === 0 && U.re[q.k] <= Y ? U.re[q.k] : U.yr[q.k]), tall = t === 2 ? 0.03 : 0.02 + 0.03 * q.h + (U.dc[q.k] < 3 ? 0.07 : 0) + (U.re[q.k] <= Y ? 0.09 * q.h : 0);
        bx.set(n, q.p.x, q.p.y - 0.004, q.p.z, t === 2 ? 0.07 : 0.05, tall, t === 2 ? 0.06 : 0.04, q.ry); bx.color(n, colFn ? colFn(q.k, t) : t === 2 ? "#a8a29e" : ag < 12 ? "#f1f5f9" : "#e2d6c3");
        gw.hide(n); gr.hide(n); }
      else if (t === 1) { const s = 0.013; gw.set(n, q.p.x, q.p.y - 0.002, q.p.z, s, s * 0.8, s); gr.set(n, q.p.x, q.p.y - 0.002, q.p.z, s, s * 0.8, s);
        gw.color(n, colFn ? colFn(q.k, t) : "#fafaf9"); gr.color(n, "#d6d3d1"); bx.hide(n); }
      else { bx.hide(n); gw.hide(n); gr.hide(n); } }); };
  return { set, cells, get Y() { return last; } };
}

const M = {};

/* ======================= pop — аймгуудын хүн амын тархалт, нягтшил, шилжилт ======================= */
// 2000, 2010 оны хүн ам (мян., тооллогын ойролцоо); ≈2020-иод — D.MN.aimag.pop. Байгалийн өсөлт ‰ — бүсийн сургалтын утга.
const P00 = { arh: 97, bol: 91, bh: 85, bul: 62, ga: 63, gs: 12, dar: 83, dg: 51, dor: 75, dun: 51, zav: 90, orh: 71, uvr: 112, omn: 47, sb: 56, sel: 100, tov: 99, uvs: 90,
  hov: 87, hvs: 119, hen: 70, ub: 760 };
const P10 = { arh: 90, bol: 88, bh: 80, bul: 60, ga: 55, gs: 15, dar: 95, dg: 60, dor: 72, dun: 44, zav: 68, orh: 92, uvr: 105, omn: 58, sb: 55, sel: 103, tov: 88, uvs: 75,
  hov: 82, hvs: 120, hen: 70, ub: 1240 };
const NAT = { баруун: 19, хангай: 17, төв: 15, зүүн: 17, говь: 17 };
M.pop = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnd: SGGeoData алга");
  const MN = D.MN, AI = MN.aimag, NA = AI.length, UBI = AI.findIndex((a) => a.k === "ub");
  const pv = (a, y) => (y === 2000 ? P00[a.k] : y === 2010 ? P10[a.k] : a.pop) || a.pop, nat = (a) => (a.k === "ub" ? 16 : NAT[a.region] || 17);
  const per = (y) => (y === 2000 ? [2000, 2010] : [y - 10, y]);
  const gro = (a, y) => { const [p0, p1] = per(y); return 1000 * Math.log(pv(a, p1) / pv(a, p0)) / (p1 - p0); }, mig = (a, y) => gro(a, y) - nat(a);
  const tot = (y) => sum(AI.map((a) => pv(a, y))), Atot = sum(AI.map((a) => a.area));
  const IND = { pop: "Хүн ам, мян.", dens: "Нягтшил, хүн/км²", share: "Улсын хүн амд эзлэх хувь, %", grow: "Жилийн өсөлт, ‰", mig: "Цэвэр шилжилт, ‰/жил" };
  const val = (a, y, ind) => (ind === "pop" ? pv(a, y) : ind === "dens" ? pv(a, y) / a.area : ind === "share" ? pv(a, y) / tot(y) * 100 : ind === "grow" ? gro(a, y) : mig(a, y));
  const mig20 = (a) => 1000 * Math.log(a.pop / P00[a.k]) / 20 - nat(a);
  function lorenz(y) { const s = AI.map((a) => [pv(a, y) / a.area, pv(a, y), a.area]).sort((p, q) => p[0] - q[0]), T0 = tot(y); let cx = 0, cy = 0, gi = 0, ho = 0; const pts = [[0, 0]];
    for (const [, p, ar] of s) { const nx = cx + ar / Atot, ny = cy + p / T0; gi += (nx - cx) * (ny + cy); ho += Math.abs(p / T0 - ar / Atot); cx = nx; cy = ny; pts.push([cx * 100, cy * 100]); }
    return { pts, gini: 1 - gi, hoover: ho / 2 * 100 }; }
  function mcen(y) { let sx = 0, sy = 0, sw = 0; for (const a of AI) { const w = pv(a, y); sx += a.at[0] * w; sy += a.at[1] * w; sw += w; } return [sx / sw, sy / sw]; }
  const GC = centroid(MN.outline);
  const st = { seed: seed0(), log: [], cen: [0, 0, 0], lz: [0, 0, 0], mg: 0 };
  let task = null;
  const P = X.p, S = mscene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж аймгийг сонгоно" }), BD = board(X, K, G, "Хүн амын тархалт — дарж томоор харах"), ov = ovl(X, K);
  const cols = K.inst(K.boxGeo(), NA, { r: 0.55 }), base = AI.map((a) => S.w(a.at[0], a.at[1], 0));
  const lbl = X.label("", [0, 0, 0], { cls: "hot" });
  const arw = AI.map((a) => { const m = mig20(a); return a.k === "ub" || m >= 0 ? null : G.arrow([0, -9, 0], [0, -9, 0.1], "#dc2626", 0.007 + 0.005 * Math.sqrt(-m * a.pop / 1000)); });
  const cm = [S.T.mark(0, 0, "#7c3aed", 1.2), S.T.mark(0, 0, "#f59e0b", 1.2), S.T.mark(0, 0, "#0f172a", 1.2)], cmL = [X.label("", [0, 0, 0]), X.label("", [0, 0, 0])];
  function mkTask() { const R = rx(hash(st.seed, 31)), pool = AI.map((a, q) => q).filter((q) => q !== UBI), k = pool[R.int(0, pool.length - 1)], a = AI[k];
    const r = Math.log(a.pop / P10[a.k]) / 10; task = { k, truth: a.pop * Math.exp(10 * r), r }; }
  function onPick(lon, lat) { const a = MN.aimagAt(lon, lat); if (!a) return; X.setParam("aim", AI.indexOf(a)); refresh(); X.step(1); }
  const hgt = (v, ind) => (ind === "pop" ? 0.1 + 3.0 * Math.sqrt(Math.max(0, v) / 1800) : ind === "dens" ? 0.1 + 0.9 * Math.log10(1 + Math.max(0, v)) :
    ind === "share" ? 0.1 + 3.0 * Math.sqrt(Math.max(0, v) / 55) : 0.06 + Math.min(2.6, 0.075 * Math.abs(v)));
  function colOf(v, ind, a) { if (ind === "grow" || ind === "mig") return v >= 0 ? "#2563eb" : "#dc2626"; return RCOL[a.region] || "#64748b"; }
  const PAL6 = ["#fff7bc", "#fee391", "#fec44f", "#fe9929", "#ec7014", "#993404"];
  const BRK = { dens: [1, 2, 5, 20, 100], pop: [60, 80, 100, 120, 500], share: [2, 2.5, 3, 3.5, 10] };
  const brLab = (b) => [`< ${b[0]}`].concat(b.slice(1).map((v, q) => `${b[q]}–${v}`), [`≥ ${b[b.length - 1]}`]);
  function fillCol(v, ind) { const b = BRK[ind]; if (b) { let q = 0; while (q < b.length && v >= b[q]) q++; return PAL6[q]; } return r2h(cmap("div", clamp(v / 30, -1, 1))); }
  function refresh() {
    const y = +P.yr, ind = P.ind, sel = clamp(+P.aim, 0, NA - 1);
    AI.forEach((a, q) => { const v = val(a, y, ind), h = hgt(v, ind), p = base[q], w = a.k === "ub" ? 0.2 : 0.14; cols.set(q, p.x, p.y - 0.01, p.z, w, h, w);
      cols.color(q, q === sel ? "#facc15" : colOf(v, ind, a)); });
    const a = AI[sel], v = val(a, y, ind), p = base[sel]; lbl.pos = [p.x, p.y + hgt(v, ind) + 0.25, p.z];
    lbl.set(`${a.name}: ${nf(v, IND[ind].includes("мян.") ? 0 : 1)} ${IND[ind].split(", ")[1] || ""}`);
    const fl = !!P.flow, ub = base[UBI];
    arw.forEach((ar, q) => { if (!ar) return; ar.g.visible = fl; if (!fl) return; const b = base[q], f = b.clone().setY(b.y + 0.2), t = ub.clone().setY(ub.y + 0.4);
      t.lerp(f, 0.12); ar.set(f, t); });
    const c0 = mcen(2000), c1 = mcen(y), sh = [S.ij(c0[0], c0[1]), S.ij(c1[0], c1[1]), S.ij(GC[0], GC[1])];
    cm.forEach((m, q) => { S.T.place(m, sh[q][0], sh[q][1]); m.visible = q === 2 || st.cen[YRI(q ? y : 2000)] > 0; });
    const w0 = S.T.c2w(sh[1][0], sh[1][1], 0.42), w2 = S.T.c2w(sh[2][0], sh[2][1], 0.42); cmL[0].pos = [w0.x, w0.y, w0.z]; cmL[0].set(`Хүн амын төв ${y}`);
    cmL[0].show(st.cen[YRI(y)] > 0 && !K.small); cmL[1].pos = [w2.x, w2.y, w2.z]; cmL[1].set("Газарзүйн төв"); cmL[1].show(!K.small);
    const lz = lorenz(y), l0 = lorenz(2000); X.plotSet(0, lz.pts); X.plotSet(1, y !== 2000 ? l0.pts : []); X.plotSet(2, [[0, 0], [100, 100]]);
    paintMap(); drawBoard();
  }
  const YRI = (y) => (y === 2000 ? 0 : y === 2010 ? 1 : 2);
  function paintMap() {
    const y = +P.yr, ind = P.ind, sel = clamp(+P.aim, 0, NA - 1), ord = AI.map((a, q) => q).sort((p, q) => AI[q].area - AI[p].area);
    S.paint((c, M) => { for (const q of ord) { const a = AI[q]; for (const pl of a.polys) M.poly(pl, fillCol(val(a, y, ind), ind), null); } }, { rivers: false, top: (c, M) => {
      for (const pl of AI[sel].polys) M.poly(pl, null, "#facc15", 4 * S.k);
      AI.forEach((a) => { if (a.area < 6 && a.k !== "ub") return; S.txt(a.at, a.name, 19, { dy: -20 * S.k }); });
      if (P.flow) AI.forEach((a) => { const m = mig20(a); if (a.k !== "ub" && m > 0) M.pt(a.at, 9 * S.k, "rgba(37,99,235,.85)", "#ffffff"); });
    } });
    if (ind === "grow" || ind === "mig") ovBar(ov, (K.small ? "" : IND[ind] + " · ") + "−30…+30 ‰", "div", -30, 30);
    else ovSw(ov, K, IND[ind], brLab(BRK[ind]).map((t, q) => [t, PAL6[q]]));
  }
  function drawBoard() {
    const y = +P.yr, ind = P.ind, sel = clamp(+P.aim, 0, NA - 1), T0 = tot(y), lz = lorenz(y), c0 = mcen(2000), c1 = mcen(y);
    BD.draw(`${IND[ind]} — ${y === 2020 ? "≈2020" : y} он`, (c, W, H) => {
      const L1 = AI.map((a, q) => [a.name, val(a, y, ind), q]).sort((p, q) => q[1] - p[1]), signed = ind === "grow" || ind === "mig";
      const mx = Math.max(1e-6, ...L1.map((r) => Math.abs(r[1]))), fmt = (v) => nf(v, ind === "pop" ? 0 : 1);
      for (let h = 0; h < 2; h++) KIT.bars(c, 12 + h * 300, 56, 288, 470, L1.slice(h * 11, h * 11 + 11).map(([n, v, q]) =>
        [q === sel ? "▶ " + n : n, Math.abs(v), q === sel ? "#ca8a04" : signed ? (v >= 0 ? "#2563eb" : "#dc2626") : RCOL[AI[q].region], fmt(v)]), { s: 14, max: mx, lw: 0.42 });
      box(c, 620, 56, 392, 470, "#f1f5f9"); let yy = 80; const ln = (t, col = "#0f172a", s = 16) => { tx(c, t, 636, yy, { s, c: col, max: 362 }); yy += s + 9; };
      ln(`Улсын хүн ам: ${nfK(T0)} мян. · нягт ${nf(T0 / Atot, 2)} хүн/км²`);
      ln(`Улаанбаатарын хувь: ${pct(pv(AI[UBI], y) / T0 * 100)} (талбайн ${pct(AI[UBI].area / Atot * 100, 2)})`);
      ln(`Жини (хүн ам — талбай): ${nf(lz.gini, 3)} · Хуверын индекс ${nf(lz.hoover, 1)} %`);
      const a = AI[sel]; ln(`${a.name} (${a.region}): ${nf(pv(a, y), 0)} мян., ${nf(pv(a, y) / a.area, 1)} хүн/км²`, "#92400e");
      ln(`  өсөлт ${nf(gro(a, y), 1)} ‰ = байгалийн ${nf(nat(a), 0)} ‰ + шилжилт ${nf(mig(a, y), 1)} ‰ (${per(y).join("–")})`, "#92400e", 14);
      yy += 4; ln("Хүн амын жинлэсэн төв:", "#5b21b6");
      ln(st.cen[0] ? `  2000: ${nf(c0[0], 2)}° з.у., ${nf(c0[1], 2)}° х.ө.` : "  2000: — («Хүн амын төв тооцох»)", "#5b21b6", 14);
      ln(st.cen[YRI(y)] ? `  ${y}: ${nf(c1[0], 2)}°, ${nf(c1[1], 2)}° · шилжилт ${nf(hav(c0, c1), 0)} км` : `  ${y}: —`, "#5b21b6", 14);
      ln(`  Газарзүйн төв: ${nf(GC[0], 2)}°, ${nf(GC[1], 2)}° (зай ${nf(hav(GC, c1), 0)} км)`, "#334155", 14);
      yy += 6; ln("Даалгавар (seed):", "#0f766e");
      ln(`  ${AI[task.k].name}: 2010 → ${nf(P10[AI[task.k].k], 0)}, ≈2020 → ${nf(AI[task.k].pop, 0)} мян.`, "#0f766e", 14);
      ln("  2030 оны хүн амыг P₂₀₃₀ = P₂₀₂₀·e^(10r)-ээр тооцоол", "#0f766e", 14);
      ln(+P.fc > 0 ? `  Таны таамаг: ${nf(+P.fc, 0)} мян.` : "  Таны таамаг: —", "#0f766e", 14);
    });
  }
  function rec() {
    const y = +P.yr, k = clamp(+P.aim, 0, NA - 1), a = AI[k], code = k * 10000 + y;
    X.row([a.name, a.region, y === 2020 ? "≈2020" : String(y), nf(pv(a, y), 0), nf(a.area, 1), nf(pv(a, y) / a.area, 2), nf(gro(a, y), 1), nf(mig(a, y), 1)]);
    if (!st.log.includes(code)) { st.log.push(code); if (st.log.length > 60) st.log.shift(); }
    const ks = new Set(st.log.map((q) => Math.floor(q / 10000))); X.note(`Бүртгэв: ${a.name} — ${nf(pv(a, y) / a.area, 1)} хүн/км², шилжилт ${nf(mig(a, y), 1)} ‰`); if (ks.size >= 6) X.step(1);
  }
  function regMig() {   // 2010–2020 бүсийн цэвэр шилжилт (мян. хүн)
    const r = {}; for (const g of REG) r[g] = 0; for (const a of AI) if (a.k !== "ub") r[a.region] += (mig(a, 2020) / 1000) * (a.pop + P10[a.k]) / 2 * 10; return r;
  }
  function score() {
    const ks = [...new Set(st.log.map((q) => Math.floor(q / 10000)))].filter((q) => q < NA), regs = new Set(ks.map((q) => AI[q].region));
    const rm = regMig(), worst = REG.reduce((b, g) => (rm[g] < rm[b] ? g : b), REG[0]), fc = +P.fc, fe = task.truth > 0 ? Math.abs(fc - task.truth) / task.truth * 100 : NaN;
    const c1 = ks.length >= 6, c2 = regs.size >= 4, c3 = !!st.mg, c4 = !!(st.lz[0] && st.lz[2]), c5 = !!(st.cen[0] && st.cen[2]), c6 = fc > 0 && fe <= 5, c7 = P.rg === worst;
    const sc = (c1 ? 15 : 0) + (c2 ? 10 : 0) + (c3 ? 10 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 20 : 0) + (c7 ? 15 : 0), l0 = lorenz(2000), l2 = lorenz(2020), m0 = mcen(2000), m2 = mcen(2020);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${ks.length} аймаг бүртгэсэн (≥ 6, 15)<br>${ok(c2)} ${regs.size} бүс (≥ 4, 10)` +
      `<br>${ok(c3)} Цэвэр шилжилтийг сумтай харсан (10)<br>${ok(c4)} Лоренцын муруйг 2000 ба ≈2020 онд харьцуулсан — Жини ${nf(l0.gini, 3)} → ${nf(l2.gini, 3)} (15)` +
      `<br>${ok(c5)} Хүн амын төвийн шилжилт: ${nf(hav(m0, m2), 0)} км ${m2[0] > m0[0] ? "зүүн" : "баруун"} тийш (Улаанбаатар руу) (15)` +
      `<br>${ok(c6)} ${AI[task.k].name}-ын 2030 оны таамаг: таны ${fc > 0 ? nf(fc, 0) : "—"}, тооцоо ${nf(task.truth, 1)} мян. (r = ${nf(task.r * 1000, 1)} ‰; ±5 %, 20)` +
      `<br>${ok(c7)} 2010–2020 онд хамгийн их цэвэр шилжин явсан бүс: <b>${worst}</b> (${nf(rm[worst], 0)} мян. хүн) (15)` +
      `<br>Лавлах: Монгол Улсын нягтшил ≈ 2 хүн/км² (дэлхийд хамгийн сийрэгийн нэг), хүн амын ~ 46–49 % Улаанбаатарт; тоо — ойролцоо, сургалтын.`);
    X.step(5);
  }
  return {
    title: "Монгол орны хүн амын газарзүй: тархалт, нягтшил, шилжих хөдөлгөөн",
    goal: "Аймгуудын хүн ам, <b>нягтшил</b>, <b>өсөлт</b>-ийг 3D багана ба хартограммаар харьцуулж, өсөлтийг <b>байгалийн өсөлт</b> ба <b>цэвэр шилжилт</b>-д задлах; " +
      "<b>Лоренцын муруй</b>, Жини индексээр тархалтын тэгш бус байдлыг, <b>хүн амын жинлэсэн төв</b>-өөр төвлөрлийн чиглэлийг хэмжих; аймгийн хүн амыг таамаглах.",
    kit: ["Монгол орны 3D рельефийн загвар (бүдүүвч)", "22 нэгжийн хүн амын хүснэгт (2000, 2010, ≈2020 — ойролцоо)", "3D багана (сонгосон үзүүлэлтээр)",
      "Шилжих хөдөлгөөний сум", "Лоренцын муруй, Жини индекс", "Хүн амын төвийн тэмдэг"],
    theory: "<b>Нягтшил</b> = хүн ам / талбай (хүн/км²). <b>Жилийн өсөлт</b> r = ln(P₁/P₀)/t (‰). Өсөлт = <b>байгалийн өсөлт</b> (төрөлт − нас баралт) + " +
      "<b>цэвэр шилжилт</b> (ирсэн − явсан). Энд байгалийн өсөлтийг бүсээр тогтмол (15–19 ‰, сургалтын) гэж үзэж, шилжилтийг үлдэгдлээр тооцно.<br>" +
      "<b>Лоренцын муруй</b>: аймгуудыг нягтшлаар эрэмбэлж, талбайн хуримтлагдсан хувийн эсрэг хүн амын хуримтлагдсан хувийг зурна; <b>Жини</b> = 1 − Σ(xₖ − xₖ₋₁)(yₖ + yₖ₋₁) " +
      "(0 — тэгш, 1 — бүрэн төвлөрсөн). <b>Хүн амын жинлэсэн төв</b> = Σ Pᵢ·(λᵢ, φᵢ) / Σ Pᵢ.<br>1990-ээд оноос хойш хөдөөнөөс Улаанбаатар, Эрдэнэт, Дархан, " +
      "уул уурхайн бүс рүү чиглэсэн шилжилт хүчтэй. Хүн амын тоо — тооллого, тооцооны <b>ойролцоо</b> утга.",
    safety: "Хээрийн судалгаа (өрхийн ярилцлага)-нд: хувь хүний мэдээллийг зөвшөөрөлгүй бүү тэмдэглэ, нэргүйжүүл; өвөл алслагдсан суманд явахдаа маршрутаа бусдад мэдэгдэж, " +
      "түлш, дулаан хувцас, холбооны хэрэгсэл авч яв.",
    steps: ["Үзүүлэлт ба оныг сонгож 3D багана, хартограммыг уншина.", "Аймгийг (жагсаалт эсвэл рельеф дээр дарж) сонгоод «Аймаг бүртгэх» — 4-өөс доошгүй бүсийн 6+ аймаг.",
      "«Цэвэр шилжилт»-ийг сумтай харж, хүн ам хаанаас хаашаа нүүж байгааг тодорхойлно.", "Лоренцын муруйг 2000 ба ≈2020 онд харьцуулж, Жини индексийг уншина.",
      "«Хүн амын төв тооцох» — 2000 ба ≈2020 оны жинлэсэн төвийн шилжилтийг хэмжинэ.", "Таамаг ба бүсийн дүгнэлтээ оруулаад «Дүгнэлт»."],
    params: [
      { k: "ind", n: "Үзүүлэлт", opts: Object.keys(IND).map((q) => [q, IND[q]]), v: "dens" },
      { k: "yr", n: "Он", opts: [[2000, "2000"], [2010, "2010"], [2020, "≈2020"]], v: 2020 },
      { k: "aim", n: "Аймаг", opts: AI.map((a, q) => [q, a.name]), v: 0 },
      { k: "flow", n: "Шилжилтийн сум (2000–2020)", bool: true, v: true },
      { k: "fc", n: "Таамаг: 2030 оны хүн ам", u: "мян.", min: 0, max: 250, step: 1, v: 0 },
      { k: "rg", n: "Хамгийн их шилжин явсан бүс (2010–2020)", opts: [["none", "— (сонгоогүй)"]].concat(REG.map((g) => [g, g[0].toUpperCase() + g.slice(1)])), v: "none" },
    ],
    actions: [{ k: "rec", n: "Аймаг бүртгэх", icon: "rec", pri: true }, { k: "cen", n: "Хүн амын төв тооцох", icon: "target" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Талбайн хуримтлагдсан хувь, %", y: "Хүн амын хуримтлагдсан хувь, %", type: "line", xr: [0, 100], yr: [0, 100],
      series: [{ n: "Лоренц — сонгосон он", c: "#dc2626" }, { n: "Лоренц — 2000", c: "#94a3b8" }, { n: "Тэгш тархалт", c: "#16a34a" }] },
    cols: ["Аймаг", "Бүс", "Он", "Хүн ам, мян.", "Талбай, мян. км²", "Нягт, хүн/км²", "Өсөлт, ‰", "Шилжилт, ‰"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; st.cen = [0, 0, 0]; st.lz = [0, 0, 0]; st.lz[YRI(+P.yr)] = 1; st.mg = P.ind === "mig" && P.flow ? 1 : 0; X.clearRows(); X.result(null); mkTask(); refresh(); },
    onParam(k) {
      if (k === "yr") { st.lz[YRI(+P.yr)] = 1; if (st.lz[0] && st.lz[2]) X.step(3); }
      if ((k === "ind" || k === "flow") && P.ind === "mig" && P.flow) { st.mg = 1; X.step(2); }
      if (k === "ind") X.step(0);
      refresh(); if (k === "fc" || k === "rg") X.step(5);
    },
    onAction(k) {
      if (k === "rec") rec();
      else if (k === "cen") { const y = +P.yr, c = mcen(y); st.cen[YRI(y)] = 1; refresh(); X.note(`Хүн амын төв ${y}: ${nf(c[0], 2)}° з.у., ${nf(c[1], 2)}° х.ө.`); if (st.cen[0] && st.cen[2]) X.step(4); }
      else if (k === "chk") score();
    },
    tick() {},
    read: () => { const y = +P.yr, a = AI[clamp(+P.aim, 0, NA - 1)], lz = lorenz(y), c = mcen(y);
      return [["Аймаг", a.name], ["Хүн ам", nf(pv(a, y), 0), "мян."], ["Нягтшил", nf(pv(a, y) / a.area, 2), "хүн/км²"], ["Жилийн өсөлт", nf(gro(a, y), 1), "‰"],
        ["Цэвэр шилжилт", nf(mig(a, y), 1), "‰/жил"], ["Улсын хүн ам", nfK(tot(y)), "мян."], ["УБ-ын хувь", nf(pv(AI[UBI], y) / tot(y) * 100, 1), "%"], ["Жини", nf(lz.gini, 3)],
        ["Хүн амын төв", st.cen[YRI(y)] ? `${nf(c[0], 2)}°, ${nf(c[1], 2)}°` : "—"], ["Бүртгэсэн аймаг", String(new Set(st.log.map((q) => Math.floor(q / 10000))).size)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, cen: st.cen, lz: st.lz, mg: st.mg }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-60) : []).filter((q) => Number.isInteger(q) && q >= 0 && Math.floor(q / 10000) < NA && [2000, 2010, 2020].includes(q % 10000));
      const f3 = (a) => (Array.isArray(a) ? [0, 1, 2].map((q) => (a[q] ? 1 : 0)) : [0, 0, 0]); st.cen = f3(s.cen); st.lz = f3(s.lz); st.mg = s.mg ? 1 : 0; mkTask(); refresh();
    },
  };
};

/* ======================= urban — хотжилт, хотын шатлал, зэрэглэл–хэмжээний дүрэм ======================= */
const UR = [[1956, 21.6], [1963, 40.4], [1969, 44.0], [1979, 51.9], [1989, 57.0], [2000, 57.2], [2010, 64.0], [2020, 68.9]];   // хотын хүн амын хувь (ойролцоо)
const TIER = [["I нийслэл (≥ 500)", "#7c2d12"], ["II том хот (50–500)", "#c2410c"], ["III дунд хот (20–50)", "#f59e0b"], ["IV жижиг хот (< 20)", "#65a30d"]];
const tierOf = (p) => (p >= 500 ? 0 : p >= 50 ? 1 : p >= 20 ? 2 : 3);
M.urban = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnd: SGGeoData алга");
  const MN = D.MN, CS = MN.cities.slice().sort((a, b) => b.pop - a.pop), NC = CS.length, lg = Math.log10;
  const st = { seed: seed0(), log: [], fit: [0, 0], per: [] };
  let hid = 5;
  const P = X.p, S = mscene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж ойрын хотыг сонгоно" }), BD = board(X, K, G, "Хот суурин — дарж томоор харах"), ov = ovl(X, K);
  const RB = rx(7703), bl = [];
  CS.forEach((c, q) => { const nb = clamp(Math.round(2.2 * Math.sqrt(c.pop / 10)), 3, 30), p0 = S.w(c.at[0], c.at[1], 0), rr = 0.05 + 0.016 * Math.sqrt(nb);
    for (let b = 0; b < nb; b++) { const a = RB() * Math.PI * 2, r = rr * Math.sqrt(RB()); bl.push({ q, x: p0.x + Math.cos(a) * r, y: p0.y, z: p0.z + Math.sin(a) * r * 0.8,
      h: 0.05 + 0.4 * (lg(c.pop) / lg(1800)) ** 2 * (0.35 + 0.65 * RB()) * (b === 0 ? 1.4 : 1), w: 0.04 + 0.018 * RB() }); } });
  const blds = K.inst(K.boxGeo(), bl.length, { r: 0.6 }), lbl = X.label("", [0, 0, 0], { cls: "hot" }), hl = X.label("?", [0, 0, 0]);
  const gauge = K.inst(K.geo("gmnd-gcyl", () => new TH.CylinderGeometry(1, 1, 1, 24).translate(0, 0.5, 0)), 2, { r: 0.5 }), gL = X.label("", [-5.3, 1.6, -1.6]);
  const nmin = () => +P.nmin || 15;
  function pts(mode) { return CS.map((c, q) => (q === hid || c.pop < nmin() || (mode === "x1" && q === 0) ? null : [lg(q + 1), lg(c.pop)])).filter(Boolean); }
  const fitOf = (mode) => lfit(pts(mode)), pred = (f, r) => 10 ** (f.a + f.b * lg(r));
  const perOf = (q) => { const a = UR[q], b = UR[q + 1]; return { a, b, rate: (b[1] - a[1]) / (b[0] - a[0]) }; };
  function mkHid() { const R = rx(hash(st.seed, 17)); hid = R.int(3, 11); }
  function onPick(lon, lat) { let b = 0, bd = Infinity; CS.forEach((c, q) => { const d = hav([lon, lat], c.at); if (d < bd) { bd = d; b = q; } });
    if (bd > 150) { X.note(`Ойрын хот ${nf(bd, 0)} км — хотын ойролцоо дарна уу`, true); return; } X.setParam("city", b); refresh(); }
  function refresh() {
    const sel = clamp(+P.city, 0, NC - 1);
    bl.forEach((b, n) => { blds.set(n, b.x, b.y - 0.004, b.z, b.w, b.q === hid ? 0.03 : b.h, b.w); blds.color(n, b.q === hid ? "#94a3b8" : b.q === sel ? "#facc15" : TIER[tierOf(CS[b.q].pop)][1]); });
    const c = CS[sel], p = S.w(c.at[0], c.at[1], 0.5); lbl.pos = [p.x, p.y, p.z]; lbl.set(`${sel + 1}. ${c.name}: ${sel === hid ? "? мян." : nf(c.pop, 0) + " мян."}`);
    const ph = S.w(CS[hid].at[0], CS[hid].at[1], 0.3); hl.pos = [ph.x, ph.y, ph.z]; hl.show(sel !== hid);
    const pq = perOf(clamp(+P.per, 0, UR.length - 2)), u = pq.b[1] / 100, gx = -5.3, gz = -1.6;
    gauge.set(0, gx, 0, gz, 0.24, 1.2 * (1 - u), 0.24); gauge.color(0, "#65a30d"); gauge.set(1, gx, 1.2 * (1 - u), gz, 0.24, 1.2 * u, 0.24); gauge.color(1, "#64748b");
    gL.pos = [gx, 1.42, gz]; gL.set(`${pq.b[0]}: хот ${nf(pq.b[1], 0)} %`); gL.show(!K.small);
    const f = fitOf(P.fit);
    X.plotSet(0, CS.map((cc, q) => (q === hid || cc.pop < nmin() ? null : [lg(q + 1), lg(cc.pop)])).filter(Boolean));
    X.plotSet(1, Number.isFinite(f.b) ? [[0, f.a], [lg(NC), f.a + f.b * lg(NC)]] : []); X.plotSet(2, +P.guess > 0 ? [[lg(hid + 1), lg(+P.guess)]] : []);
    paintMap(); drawBoard();
  }
  function paintMap() {
    const sel = clamp(+P.city, 0, NC - 1);
    S.paint(null, { zones: true, rivers: false, top: (c, M) => {
      for (const r of MN.roads) M.line(r.line, "rgba(120,53,15,.55)", 2.4 * S.k, [8 * S.k, 5 * S.k]);
      for (const r of MN.rail) M.line(r.line, "#334155", 2.2 * S.k);
      CS.forEach((cc, q) => { const t = tierOf(cc.pop), r = q === hid ? 7 : 4 + 26 * Math.sqrt(cc.pop / 1700); M.pt(cc.at, r * S.k, q === hid ? "#94a3b8" : TIER[t][1], q === sel ? "#facc15" : "#ffffff");
        if (q < 12 || q === sel) S.txt(cc.at, q === hid ? `${q + 1}. ?` : `${q + 1}. ${cc.name}`, 18, { dy: -(r + 12) * S.k }); });
    } });
    ovSw(ov, K, "Хотын шатлал (мян. хүн)", TIER.map(([t, c]) => [t.split(" (")[0], c]));
  }
  function drawBoard() {
    const f = fitOf(P.fit), fa = fitOf("all"), fx = fitOf("x1"), pq = perOf(clamp(+P.per, 0, UR.length - 2));
    BD.draw("Зэрэглэл–хэмжээ (log–log) · хотжилт · шатлал", (c, W, H) => {
      const S1 = [{ pts: CS.map((cc, q) => (q === hid || cc.pop < nmin() ? [NaN, NaN] : [q + 1, cc.pop])), c: "#c2410c", w: 2, dots: 5, n: "Хотууд" }];
      if (Number.isFinite(f.b)) S1.push({ pts: [[1, pred(f, 1)], [NC, pred(f, NC)]], c: "#2563eb", w: 3, dash: [9, 6], n: `Зипф: q = ${nf(-f.b, 2)}, R² = ${nf(f.r2, 2)}` });
      if (+P.guess > 0) S1.push({ pts: [[hid + 1, +P.guess]], c: "#7c3aed", w: 1, dots: 8, line: false, n: "Таны таамаг" });
      KIT.plot(c, 8, 52, 560, 420, S1, { logx: true, logy: true, s: 15, xl: "Зэрэглэл r (лог)", yl: "P, мян. хүн (лог)", yr: [5, 3000], xr: [1, 30] });
      tx(c, `P₁/P₂ = ${nf(CS[0].pop / CS[1].pop, 1)} (Зипфээр ≈ 2) · 4 хотын индекс ${nf(CS[0].pop / (CS[1].pop + CS[2].pop + CS[3].pop), 1)}`, 20, 498, { s: 15, c: "#0f172a", max: 540 });
      tx(c, `Бүх хот: q = ${nf(-fa.b, 2)} · УБ-гүй: q = ${nf(-fx.b, 2)}, УБ-ын Зипфийн P̂₁ = ${nf(pred(fx, 1), 0)} мян.`, 20, 524, { s: 14, c: "#334155", max: 540 });
      const R = KIT.plot(c, 584, 52, 430, 250, [{ pts: UR, c: "#64748b", w: 3, dots: 4, n: "Хотын хүн ам, %" }, { pts: [pq.a, pq.b], c: "#dc2626", w: 6 }],
        { s: 13, xr: [1950, 2025], yr: [0, 100], yl: "%", legend: false });
      tx(c, `${pq.a[0]}–${pq.b[0]}: ${nf(pq.rate, 2)} %-ийн нэгж/жил`, 600, 318, { s: 15, c: "#dc2626", max: 400 }); void R;
      const cnt = [0, 0, 0, 0], pp = [0, 0, 0, 0]; CS.forEach((cc) => { const t = tierOf(cc.pop); cnt[t]++; pp[t] += cc.pop; });
      KIT.bars(c, 590, 340, 420, 190, TIER.map(([n, col], t) => [n, cnt[t], col, `${cnt[t]} хот · ${nfK(pp[t])} мян.`]), { s: 13, lw: 0.4 });
    });
  }
  function recC(q) {
    const cc = CS[q], f = fitOf(P.fit), pr = pred(f, q + 1), h = q === hid;
    X.row([String(q + 1), cc.name, h ? "?" : nf(cc.pop, 0), nf(lg(q + 1), 3), h ? "?" : nf(lg(cc.pop), 3), nf(pr, 1), h ? "—" : nf((cc.pop - pr) / pr * 100, 0), TIER[tierOf(cc.pop)][0].split(" (")[0]]);
    if (!st.log.includes(q)) st.log.push(q);
  }
  function score() {
    const f = lfit(pts("x1")), pr = pred(f, hid + 1), g = +P.guess, e = pr > 0 ? Math.abs(g - pr) / pr * 100 : NaN;
    const rates = UR.slice(0, -1).map((_, q) => perOf(q).rate), fq = rates.indexOf(Math.max(...rates));
    const c1 = st.log.length >= 8, c2 = !!(st.fit[0] && st.fit[1]), c3 = st.per.length >= 3, c4 = g > 0 && e <= 15, c5 = +P.fast === fq, c6 = P.prim === "17";
    const sc = (c1 ? 20 : 0) + (c2 ? 10 : 0) + (c3 ? 10 : 0) + (c4 ? 25 : 0) + (c5 ? 20 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${st.log.length} хот бүртгэсэн (≥ 8, 20)<br>${ok(c2)} Шулууныг бүх хотоор ба УБ-гүйгээр тааруулж харьцуулсан (10)` +
      `<br>${ok(c3)} Хотжилтын ${st.per.length} үеийн хурдыг харсан (≥ 3, 10)` +
      `<br>${ok(c4)} Нуугдмал ${hid + 1}-р хот (<b>${CS[hid].name}</b>): таны ${g > 0 ? nf(g, 0) : "—"}, Зипфийн таамаг ${nf(pr, 1)} мян. (±15 %), бодит ≈ ${nf(CS[hid].pop, 0)} мян. (25)` +
      `<br>${ok(c5)} Хотжилт хамгийн хурдан явсан үе: <b>${UR[fq][0]}–${UR[fq + 1][0]}</b> (${nf(rates[fq], 2)} нэгж/жил) (20)` +
      `<br>${ok(c6)} Тэргүүлэх хотын индекс P₁/P₂ ≈ ${nf(CS[0].pop / CS[1].pop, 0)} — Улаанбаатар «тэргүүлэх хот» (primate city) (15)` +
      `<br>Лавлах: Зипфийн дүрмээр q ≈ 1, P₁/P₂ ≈ 2; Монголд УБ-гүй хотуудын q ≈ ${nf(-f.b, 2)}. Тоо — ойролцоо, сургалтын.`);
    X.step(5);
  }
  return {
    title: "Монгол орны хот суурин: хотжилт, хотын шатлал, зэрэглэл–хэмжээний дүрэм",
    goal: "25 хотын хүн амаар <b>зэрэглэл–хэмжээний</b> (Зипфийн) хамаарлыг log–log масштабаар байгуулж, q илтгэгчийг регрессээр тооцох; <b>тэргүүлэх хотын индекс</b>, " +
      "хотын шатлалын пирамидаар Улаанбаатарын онцгой байр суурийг хэмжих; хотжилтын түвшний хурдыг үеээр харьцуулах; нуугдмал хотын хэмжээг таамаглах.",
    kit: ["Монгол орны 3D рельеф, хотын 3D барилгын бөөгнөрөл", "25 хотын хүн ам (мян., ойролцоо)", "Хотжилтын түвшний цуваа 1956–2020", "Log–log график, регресс",
      "Хот/хөдөөгийн хүн амын 3D баган хэмжүүр"],
    theory: "<b>Зэрэглэл–хэмжээний дүрэм</b>: P<sub>r</sub> = P₁ / r<sup>q</sup> ⇔ log P = log P₁ − q·log r. Зипфийн дүрэмд q ≈ 1. <b>Тэргүүлэх хотын индекс</b> = P₁/P₂ " +
      "(Зипфээр 2); <b>4 хотын индекс</b> = P₁/(P₂+P₃+P₄). Индекс их бол хүн ам, эдийн засаг нэг хотод төвлөрсөн (primate city).<br><b>Хотжилтын түвшин</b> = хотын хүн ам / нийт × 100 %. " +
      "Монголд 1956–1969 онд суурьшил, аж үйлдвэржилтээр хурдан өсөж, 1990-ээд онд зогсонги, 2000-аас хойш хөдөөнөөс шилжилтээр дахин өссөн. Хотын шатлал: нийслэл → том хот " +
      "(Эрдэнэт, Дархан) → дунд (аймгийн төвүүд) → жижиг. Тоо — <b>ойролцоо, сургалтын</b>.",
    safety: "Хотын хээрийн судалгаанд: замын хөдөлгөөнд анхаарч, явган хүний гарцаар гар; хувийн өмчийн газарт зөвшөөрөлгүй бүү ор; өвлийн утаатай өдөр амны хаалт зүү.",
    steps: ["Хотыг сонгож (рельеф дээр дарж) зэрэглэл, хүн амыг уншина; «Хот бүртгэх» эсвэл «Бүх хотыг бүртгэх».", "Зипфийн шулууныг бүх хотоор ба Улаанбаатаргүйгээр тааруулж q-г харьцуулна.",
      "Тэргүүлэх хотын индексийг (P₁/P₂) тооцож сонгоно.", "Хотжилтын 3-аас доошгүй үеийн хурдыг харьцуулж, хамгийн хурдан үеийг сонгоно.",
      "Нуугдмал хотын (?) хүн амыг УБ-гүй Зипфийн шулуунаар таамаглана.", "«Дүгнэлт»."],
    params: [
      { k: "city", n: "Хот (зэрэглэлээр)", opts: CS.map((c, q) => [q, `${q + 1}. ${c.name}`]), v: 0 },
      { k: "fit", n: "Шулуун тааруулах", opts: [["all", "Бүх хот"], ["x1", "Улаанбаатаргүй (r ≥ 2)"]], v: "all" },
      { k: "nmin", n: "Хотын доод босго", opts: [[10, "≥ 10 мян."], [15, "≥ 15 мян."], [20, "≥ 20 мян."], [30, "≥ 30 мян."]], v: 10 },
      { k: "per", n: "Хотжилтын үе", opts: UR.slice(0, -1).map((u, q) => [q, `${u[0]}–${UR[q + 1][0]}`]), v: 6 },
      { k: "guess", n: "Нуугдмал хотын хүн ам (таамаг)", u: "мян.", min: 0, max: 120, step: 1, v: 0 },
      { k: "fast", n: "Хамгийн хурдан хотжсон үе", opts: [[-1, "— (сонгоогүй)"]].concat(UR.slice(0, -1).map((u, q) => [q, `${u[0]}–${UR[q + 1][0]}`])), v: -1 },
      { k: "prim", n: "Тэргүүлэх хотын индекс P₁/P₂", opts: [["none", "— (сонгоогүй)"], ["2", "≈ 2"], ["5", "≈ 5"], ["10", "≈ 10"], ["17", "≈ 17"], ["40", "≈ 40"]], v: "none" },
    ],
    actions: [{ k: "rec", n: "Хот бүртгэх", icon: "rec", pri: true }, { k: "all", n: "Бүх хотыг бүртгэх", icon: "list" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "log₁₀ r", y: "log₁₀ P (мян.)", type: "both", series: [{ n: "Хотууд", c: "#c2410c" }, { n: "Зипфийн шулуун", c: "#2563eb" }, { n: "Таны таамаг", c: "#7c3aed" }] },
    cols: ["r", "Хот", "P, мян.", "log r", "log P", "Зипф P̂, мян.", "Зөрүү, %", "Шатлал"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; st.fit = [P.fit === "all" ? 1 : 0, P.fit === "x1" ? 1 : 0]; st.per = [+P.per]; X.clearRows(); X.result(null); mkHid(); refresh(); },
    onParam(k) {
      if (k === "fit") { st.fit[P.fit === "all" ? 0 : 1] = 1; if (st.fit[0] && st.fit[1]) X.step(1); }
      if (k === "per") { const q = +P.per; if (!st.per.includes(q)) st.per.push(q); if (st.per.length >= 3) X.step(3); }
      if (k === "prim") X.step(2); if (k === "guess") X.step(4); if (k === "city") X.step(0);
      refresh();
    },
    onAction(k) {
      if (k === "rec") { recC(clamp(+P.city, 0, NC - 1)); X.note(`Бүртгэв: ${CS[clamp(+P.city, 0, NC - 1)].name}`); }
      else if (k === "all") { for (let q = 0; q < NC; q++) if (!st.log.includes(q)) recC(q); X.note(`${NC} хот бүртгэв`); X.step(0); }
      else if (k === "chk") score();
    },
    tick() {},
    read: () => { const q = clamp(+P.city, 0, NC - 1), f = fitOf(P.fit);
      return [["Хот", CS[q].name], ["Зэрэглэл r", String(q + 1)], ["Хүн ам", q === hid ? "?" : nf(CS[q].pop, 0), "мян."], ["Зипфийн P̂", nf(pred(f, q + 1), 1), "мян."],
        ["q илтгэгч", nf(-f.b, 3)], ["R²", nf(f.r2, 3)], ["P₁/P₂", nf(CS[0].pop / CS[1].pop, 1)], ["Хотжилт (үеийн төгсгөл)", nf(UR[clamp(+P.per, 0, UR.length - 2) + 1][1], 1), "%"],
        ["Бүртгэсэн хот", String(st.log.length)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, fit: st.fit, per: st.per }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = [...new Set((Array.isArray(s.log) ? s.log.slice(0, NC) : []).filter((q) => intIn(q, 0, NC - 1)))];
      st.fit = Array.isArray(s.fit) ? [s.fit[0] ? 1 : 0, s.fit[1] ? 1 : 0] : [0, 0];
      st.per = [...new Set((Array.isArray(s.per) ? s.per.slice(0, 10) : []).filter((q) => intIn(q, 0, UR.length - 2)))]; mkHid(); refresh();
    },
  };
};

/* ======================= ub — Улаанбаатарын орон зайн бүтэц, тэлэлт ======================= */
const USITE = [["Туулын татам (Яармагийн доод хэсэг)", 106.83, 47.857], ["Богд хан уулын хойд энгэр", 106.97, 47.836], ["Хойд гэр хорооллын дээд энгэр", 106.9, 48.03],
  ["Баруун хойд тал (Толгойт)", 106.68, 47.93], ["Зүүн тал (Амгалан–Шархад)", 107.1, 47.905], ["Нисэхийн тал (Хан-Уул)", 106.76, 47.862], ["Сэлбэ голын хөндий", 106.92, 48.0],
  ["Зайсангийн энгэр", 106.925, 47.862]];
const UTC = ["#64748b", "#f59e0b", "#7c3aed"], UTN = ["Орон сууц, олон нийтийн", "Гэр хороолол", "Үйлдвэр, агуулах"];
M.ub = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnd: SGGeoData алга");
  const MN = D.MN, UBD = MN.ub.districts, ND = UBD.length, U = ubg(D), BOG = MN.pa.find((p) => /Богдхан/.test(p.name)) || { at: [107, 47.8], r: 20 };
  const dA = UBD.map((d) => (d.poly ? polyArea(d.poly) : NaN)), dCells = UBD.map(() => [0, 0]);
  for (let k = 0; k < U.N; k++) { const q = U.dist[k]; if (q < 0) continue; const t = utyp(U, k, 2020); if (t >= 0) { dCells[q][0]++; if (t === 1) dCells[q][1]++; } }
  const gerP = (q) => (dCells[q][0] ? dCells[q][1] / dCells[q][0] * 100 : NaN), dDen = (q) => (dA[q] > 0 ? UBD[q].pop * 1000 / dA[q] : NaN);
  const cellOf = (lon, lat) => { const i = clamp(Math.round((lon - UBB[0]) / (UBB[2] - UBB[0]) * (UW - 1)), 0, UW - 1);
    return clamp(Math.round((UBB[3] - lat) / (UBB[3] - UBB[1]) * (UH - 1)), 0, UH - 1) * UW + i; };
  function siteM(q) { const [n, lon, lat] = USITE[q], k = cellOf(lon, lat), sl = U.sl.a[k], ha = U.z[k] - U.fl[k], dc = U.dc[k];
    const flood = Math.abs(U.dd[k]) < 0.8 && ha < 8, pa = hav([lon, lat], BOG.at) < BOG.r && U.dd[k] < -0.5, basin = ha < 60;
    const s = clamp(100 - 3.5 * sl - 2.2 * Math.max(0, dc - 4) - (flood ? 35 : 0) - (pa ? 60 : 0) - (basin ? 8 : 0) - (ha > 250 ? 15 : 0), 0, 100);
    return { n, sl, ha, dc, flood, pa, basin, s, lon, lat }; }
  const st = { seed: seed0(), ms: [], dl: [], sc: [], ty: 0 };
  let sites = [0, 1, 2, 3];
  const P = X.p, S = uscene(X, K, G, D, { pick: onPick, tag: "Туулын хөндийн бүдүүвч — дарж дүүргийг сонгоно" }), BD = board(X, K, G, "Улаанбаатар — дарж томоор харах", -3.4), ov = ovl(X, K);
  const LT = ulots(K, S, G.low), tu = S.T.line(MN.ub.tuul.map(([lo, la]) => S.ij(lo, la)), "#3b82f6", { max: 24, r: 0.018 });
  const chp = MN.ub.chp.map((c) => { const m = chpM(K);
    const [i, j] = S.ij(c.at[0], c.at[1]); S.T.g.add(m); S.T.place(m, i, j); return m; });
  const sm = [0, 1, 2, 3].map(() => S.T.mark(0, 0, "#0ea5e9", 1.1)), sL = [0, 1, 2, 3].map(() => X.label("", [0, 0, 0])), dL = X.label("", [0, 0, 0], { cls: "hot" });
  void chp; void tu;
  function mkSites() { const R = rx(hash(st.seed, 53)), a = USITE.map((_, q) => q); R.shuffle(a); sites = a.slice(0, 4).sort((p, q) => p - q); }
  function onPick(lon, lat) { const q = UBD.findIndex((d) => d.poly && pip([lon, lat], d.poly)); if (q < 0) { X.note("Дүүргийн хилээс гадна — хотын нутагт дарна уу", true); return; }
    X.setParam("dist", q); refresh(); }
  const Y = () => clamp(Math.round(+P.yr), 1950, 2020);
  function refresh() {
    const y = Y(), lay = P.lay; LT.set(y, lay === "type" ? (k, t) => (t === 1 ? "#fbbf24" : t === 2 ? "#a78bfa" : "#94a3b8") : null);
    sites.forEach((q, n) => { const [nm, lo, la] = USITE[q], [i, j] = S.ij(lo, la); S.T.place(sm[n], i, j); sm[n].head.material = X.mat(+P.site === n ? "#facc15" : "#0ea5e9");
      const p = S.T.c2w(i, j, 0.3); sL[n].pos = [p.x, p.y, p.z]; sL[n].set(K.small ? "ABCD"[n] : `${"ABCD"[n]} · ${nm.split(" (")[0]}`); });
    const dq = clamp(+P.dist, 0, ND - 1), d = UBD[dq], dp = d.poly ? centroid(d.poly) : MN.ub.at, w = S.w(dp[0], dp[1], 0.45);
    dL.pos = [w.x, w.y, w.z]; dL.set(`${d.name}: ${nf(dDen(dq), 0)} хүн/км²`); dL.show(!!d.poly && dp[0] > UBB[0] && dp[0] < UBB[2] && dp[1] > UBB[1] && dp[1] < UBB[3]);
    paintMap(); drawBoard();
  }
  function paintMap() {
    const y = Y(), lay = P.lay, dq = clamp(+P.dist, 0, ND - 1), mx = Math.max(...UBD.map((_, q) => dDen(q)).filter(Number.isFinite));
    const cell = (k) => { const t = utyp(U, k, y); if (t < 0) return null; if (lay === "age") return cmap("viridis", clamp((U.yr[k] - 1950) / 70, 0, 1));
      if (lay === "type") return t === 1 ? [245, 158, 11] : t === 2 ? [124, 58, 237] : [100, 116, 139]; return [226, 220, 205]; };
    S.paint((c, M) => { if (lay === "dens") UBD.forEach((d, q) => { if (d.poly) M.poly(d.poly, r2h(cmap("heat", clamp(dDen(q) / mx, 0, 1))).replace(/^#(..)(..)(..)$/, (m, r, g, b) =>
      `rgba(${parseInt(r, 16)},${parseInt(g, 16)},${parseInt(b, 16)},.62)`), null); }); },
    { cell, top: (c, M) => {
      M.poly(MN.ub.ger, null, "rgba(180,83,9,.9)", 2.2 * S.k); M.poly(MN.ub.center, null, "#0f172a", 2.5 * S.k);
      const d = UBD[dq]; if (d.poly) M.poly(d.poly, null, "#facc15", 4 * S.k);
      UBD.forEach((dd) => { if (!dd.poly) return; const cc = centroid(dd.poly); if (cc[0] > UBB[0] && cc[0] < UBB[2] && cc[1] > UBB[1] && cc[1] < UBB[3]) S.txt(cc, dd.name, 15); });
      for (const c2 of MN.ub.chp) { M.pt(c2.at, 6 * S.k, "#dc2626", "#ffffff"); S.txt(c2.at, c2.name, 12, { dy: 13 * S.k }); }
      sites.forEach((q, n) => { const s = USITE[q]; M.pt([s[1], s[2]], 9 * S.k, +P.site === n ? "#facc15" : "#0ea5e9", "#0f172a"); S.txt([s[1], s[2]], "ABCD"[n], 16, { dy: -16 * S.k }); });
      S.txt([UBB[0] + 0.05, UBB[3] - 0.012], `${y} он`, 22, { align: "left" });
    } });
    if (lay === "age") ovBar(ov, "Баригдсан он", "viridis", 1950, 2020);
    else if (lay === "type") ovSw(ov, K, `Газар ашиглалт · ${y}`, UTN.map((t, q) => [t.split(",")[0], ["#64748b", "#f59e0b", "#7c3aed"][q]]));
    else ovBar(ov, "Дүүргийн нягтшил, хүн/км²", "heat", 0, mx);
  }
  function drawBoard() {
    const y = Y(), s0 = ustat(U, y), pop = ipl(UPOP, y);
    BD.draw(`Улаанбаатар ${y}: ${nf(s0.A, 0)} км² барилгажсан · ≈${nfK(pop)} мян. хүн`, (c, W, H) => {
      const yrs = []; for (let q = 1950; q <= 2020; q += 5) yrs.push(q); const sts = yrs.map((q) => ustat(U, q));
      KIT.plot(c, 8, 52, 500, 290, [{ pts: yrs.map((q, n) => [q, sts[n].A]), c: "#334155", w: 3, n: "Барилгажсан" }, { pts: yrs.map((q, n) => [q, sts[n].ger]), c: "#f59e0b", w: 3, n: "Гэр хороолол" },
        { pts: st.ms.map((q) => [q, ustat(U, q).A]), c: "#dc2626", w: 1, dots: 6, line: false, n: "Хэмжсэн" }], { s: 13, xr: [1950, 2020], yl: "км²", lines: [{ x: y, c: "#2563eb" }] });
      KIT.plot(c, 8, 350, 500, 180, [{ pts: UPOP, c: "#0f766e", w: 3, dots: 3, n: "Хүн ам, мян." }], { s: 12, xr: [1950, 2020], yl: "мян.", lines: [{ x: y, c: "#2563eb" }] });
      const L1 = UBD.map((d, q) => [d.name, dDen(q), q]).filter((r) => Number.isFinite(r[1])).sort((a, b) => b[1] - a[1]);
      tx(c, "Дүүргийн нягтшил, хүн/км²", 528, 66, { s: 15, c: "#0f172a" });
      KIT.bars(c, 528, 78, 484, 230, L1.map(([n, v, q]) => [q === +P.dist ? "▶ " + n : n, v, q === +P.dist ? "#ca8a04" : "#ea580c", nfK(v)]), { s: 13, lw: 0.36 });
      tx(c, "Шинэ хорооллын талбай (шалгасан)", 528, 330, { s: 15, c: "#0f172a" });
      const rows = sites.map((q, n) => { if (!st.sc.includes(q)) return [`${"ABCD"[n]} ${USITE[q][0]}`, "—", "—", "—", "—", "—"]; const m = siteM(q);
        return [`${"ABCD"[n]} ${m.n}`, nf(m.sl, 1) + "°", nf(m.ha, 0) + " м", nf(m.dc, 1) + " км", (m.flood ? "үер " : "") + (m.pa ? "ТХГН " : "") + (m.basin ? "хотгор" : "") || "—", nf(m.s, 0)]; });
      KIT.table(c, 528, 342, 484, 30, ["Талбай", "Налуу", "Туулаас", "Төвөөс", "Эрсдэл", "Оноо"], rows, { s: 12, cw: [3.4, 1, 1.1, 1.1, 1.5, 0.9], hl: (r) => (r === +P.site ? "#fef3c7" : null) });
    });
  }
  function meas() { const y = Y(), s0 = ustat(U, y), pop = ipl(UPOP, y);
    X.row(["Тэлэлт", String(y), nf(s0.A, 1), nf(pop, 0), nfK(pop * 1000 / s0.A), nf(s0.ger / s0.A * 100, 0), `орон сууц ${nf(s0.apt, 0)} км², үйлдвэр ${nf(s0.ind, 0)} км²`]);
    if (!st.ms.includes(y)) { st.ms.push(y); st.ms.sort((a, b) => a - b); if (st.ms.length > 16) st.ms.shift(); } X.note(`${y}: барилгажсан ${nf(s0.A, 0)} км², гэр хороолол ${nf(s0.ger / s0.A * 100, 0)} %`);
    if (st.ms.length >= 4) X.step(1); drawBoard(); }
  function drec() { const q = clamp(+P.dist, 0, ND - 1), d = UBD[q]; X.row(["Дүүрэг", d.name, nf(dA[q], 1), nf(d.pop, 0), nfK(dDen(q)), nf(gerP(q), 0), d.kind]);
    if (!st.dl.includes(q)) st.dl.push(q); if (st.dl.length >= 5) X.step(2); X.note(`Бүртгэв: ${d.name}`); }
  function chkSite() { const n = +P.site; if (!(n >= 0 && n < 4)) { X.note("Эхлээд талбай (A–D) сонгоно уу", true); return; } const q = sites[n], m = siteM(q);
    X.row(["Талбай", `${"ABCD"[n]} — ${m.n}`, "—", "—", "—", "—", `налуу ${nf(m.sl, 1)}°, Туулаас +${nf(m.ha, 0)} м, төвөөс ${nf(m.dc, 1)} км${m.flood ? ", үерийн татам" : ""}${m.pa ? ", ТХГН" : ""}` +
      `${m.basin ? ", утааны хотгор" : ""} → оноо ${nf(m.s, 0)}`]);
    if (!st.sc.includes(q)) st.sc.push(q); if (sites.every((v) => st.sc.includes(v))) X.step(4); drawBoard(); }
  function score() {
    const dens = UBD.map((_, q) => dDen(q)), dmax = dens.indexOf(Math.max(...dens.filter(Number.isFinite))), ms = st.ms, span = ms.length ? ms[ms.length - 1] - ms[0] : 0;
    const best = sites.reduce((b, q, n) => (siteM(q).s > siteM(sites[b]).s ? n : b), 0), rate = span > 0 ? (ustat(U, ms[ms.length - 1]).A - ustat(U, ms[0]).A) / span : NaN;
    const c1 = ms.length >= 4 && span >= 40, c2 = st.dl.length >= 5, c3 = !!st.ty, c4 = sites.every((v) => st.sc.includes(v)), c5 = +P.site === best && c4, c6 = +P.dg === dmax;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 10 : 0) + (c4 ? 20 : 0) + (c5 ? 25 : 0) + (c6 ? 10 : 0), s20 = ustat(U, 2020);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Тэлэлтийг ${ms.length} онд хэмжсэн, хамрах хугацаа ${span} жил (≥ 4 он, ≥ 40 жил, 20)` +
      (Number.isFinite(rate) ? ` — дундаж тэлэлт <b>${nf(rate, 2)} км²/жил</b>` : "") + `<br>${ok(c2)} ${st.dl.length} дүүрэг бүртгэсэн (≥ 5, 15)` +
      `<br>${ok(c3)} Газар ашиглалтын (гэр / орон сууц / үйлдвэр) давхаргыг харсан (10)<br>${ok(c4)} 4 талбайг бүгдийг шалгасан (20)` +
      `<br>${ok(c5)} Хамгийн тохиромжтой талбай: <b>${"ABCD"[best]} — ${USITE[sites[best]][0]}</b> (оноо ${nf(siteM(sites[best]).s, 0)}) (25)` +
      `<br>${ok(c6)} Хамгийн нягт дүүрэг: <b>${UBD[dmax].name}</b> (${nfK(dens[dmax])} хүн/км²) (10)` +
      `<br>Лавлах (загвар): 2020 онд ${nf(s20.A, 0)} км² барилгажсан, үүний ${nf(s20.ger / s20.A * 100, 0)} % гэр хороолол; хот Туулын хөндийн дагуу зүүн–баруун тийш сунаж, ` +
      "өмнө талаасаа Богд хан уул (ТХГН), хойд талаасаа эгц энгэрээр хязгаарлагдана. Тоо — ойролцоо, сургалтын.");
    X.step(5);
  }
  return {
    title: "Улаанбаатар хотын газарзүй: Туулын хөндий, тэлэлт, гэр хороолол, дүүрэг",
    goal: "Туулын хөндийн 3D загвар дээр хотын <b>тэлэлтийг</b> 1950–2020 онд хэмжиж (барилгажсан талбай, гэр хорооллын хувь, нягтшил), <b>орон сууц / гэр хороолол / " +
      "үйлдвэрийн</b> бүсийн байршлыг рельеф, голтой холбож тайлбарлах; дүүргүүдийн нягтшлыг харьцуулах; шинэ хорооллын талбайг налуу, үер, ТХГН, зайгаар үнэлж сонгох.",
    kit: ["Туулын хөндийн бүдүүвч 3D рельеф (≈ 48 × 30 км)", "Хотын 3D загвар (орон сууц, гэр, үйлдвэр), ДЦС", "Дүүргийн хил, хүн ам (ойролцоо)", "Тэлэлтийн муруй, хүн амын цуваа",
      "Талбайн үнэлгээний хүснэгт"],
    theory: "Улаанбаатар Туулын хөндийд (≈ 1 350 м) байрлаж, өмнөд талаас Богд хан уул (2 256 м, дархан цаазат), хойноос Чингэлтэй, Сонгино хайрхан, Баянзүрх уулсаар хүрээлэгдэнэ — " +
      "хот голын дагуу <b>зүүн–баруун тийш сунасан</b>. 1950–1980-аад онд төлөвлөгөөт орон сууцны хороолол төв хэсэгт; 1990-ээс хойш хөдөөнөөс шилжилтээр хойд энгэр, хөндийн " +
      "салааг дагасан <b>гэр хороолол</b> хурдан тэлсэн (инженерийн дэд бүтэцгүй, налуу их). <b>Нягтшил</b> = хүн ам / талбай.<br>Загвар: тохиромжийн оноо (төвөөс зай, налуу, " +
      "үерийн татам, ТХГН) өндөр нүднүүдээс эхлэн барилгажсан талбайн муруйгаар (сургалтын) он оноож тэлэлтийг дүрсэлнэ — бүдүүвч.",
    safety: "Хээрийн хэмжилтэд: Туулын татамд хаврын үер, зуны аадрын үед бүү ажилла; гэр хорооллын эгц энгэрт гулгаж унахаас болгоомжил; Богд хан уулын дархан цаазат газарт " +
      "зөвшөөрөлгүй бүү нэвтэр, гал бүү түлэ.",
    steps: ["Оныг 1950 → 2020 гүйлгэж хотын тэлэлтийг 3D-ээр ажиглана.", "4-өөс доошгүй онд (≥ 40 жилийн зайтай) «Тэлэлт хэмжих».",
      "Дүүргийг сонгож (рельеф дээр дарж) «Дүүрэг бүртгэх» — 5+ дүүрэг; хамгийн нягтыг сонгоно.", "«Газар ашиглалт» давхаргаар гэр хороолол, орон сууц, үйлдвэрийн байршлыг рельефтэй холбоно.",
      "A–D талбай бүрийг «Талбай шалгах», хамгийн тохиромжтойг сонгоно.", "«Дүгнэлт»."],
    params: [
      { k: "yr", n: "Он", min: 1950, max: 2020, step: 5, v: 2020 },
      { k: "lay", n: "Давхарга", opts: [["age", "Баригдсан он"], ["type", "Газар ашиглалт (гэр / орон сууц / үйлдвэр)"], ["dens", "Дүүргийн нягтшил"]], v: "age" },
      { k: "dist", n: "Дүүрэг", opts: UBD.map((d, q) => [q, d.name]), v: 3 },
      { k: "site", n: "Шинэ хорооллын талбай", opts: [[-1, "— (сонгоогүй)"], [0, "A"], [1, "B"], [2, "C"], [3, "D"]], v: -1 },
      { k: "dg", n: "Хамгийн нягт дүүрэг (таны дүгнэлт)", opts: [[-1, "— (сонгоогүй)"]].concat(UBD.map((d, q) => [q, d.name])), v: -1 },
    ],
    actions: [{ k: "meas", n: "Тэлэлт хэмжих", icon: "rec", pri: true }, { k: "drec", n: "Дүүрэг бүртгэх", icon: "list" }, { k: "site", n: "Талбай шалгах", icon: "target" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "км²", type: "both", series: [{ n: "Барилгажсан талбай", c: "#334155" }, { n: "Гэр хороолол", c: "#f59e0b" }] },
    cols: ["Төрөл", "Нэр / он", "Талбай, км²", "Хүн ам, мян.", "Нягт, хүн/км²", "Гэр хороолол, %", "Тэмдэглэл"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.ms = []; st.dl = []; st.sc = []; st.ty = P.lay === "type" ? 1 : 0; X.clearRows(); X.result(null); X.plotSet(0, []); X.plotSet(1, []); mkSites(); refresh(); },
    onParam(k) {
      if (k === "lay" && P.lay === "type") { st.ty = 1; X.step(3); }
      if (k === "yr") X.step(0); if (k === "dg") X.step(2);
      refresh();
    },
    onAction(k) {
      if (k === "meas") { meas(); X.plotSet(0, st.ms.map((q) => [q, ustat(U, q).A])); X.plotSet(1, st.ms.map((q) => [q, ustat(U, q).ger])); }
      else if (k === "drec") drec(); else if (k === "site") chkSite(); else if (k === "chk") score();
    },
    tick() {},
    read: () => { const y = Y(), s0 = ustat(U, y), pop = ipl(UPOP, y), q = clamp(+P.dist, 0, ND - 1);
      return [["Он", String(y)], ["Барилгажсан талбай", nf(s0.A, 1), "км²"], ["Гэр хороолол", nf(s0.ger, 1), "км²"], ["Гэр хорооллын хувь", nf(s0.ger / s0.A * 100, 1), "%"],
        ["Хүн ам (ойролцоо)", nfK(pop), "мян."], ["Дундаж нягтшил", nfK(pop * 1000 / s0.A), "хүн/км²"], ["Дүүрэг", UBD[q].name], ["Дүүргийн нягтшил", nfK(dDen(q)), "хүн/км²"],
        ["Шалгасан талбай", `${sites.filter((v) => st.sc.includes(v)).length}/4`]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, ms: st.ms, dl: st.dl, sc: st.sc, ty: st.ty }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.ms = [...new Set((Array.isArray(s.ms) ? s.ms.slice(0, 16) : []).filter((q) => intIn(q, 1950, 2020)))].sort((a, b) => a - b);
      st.dl = [...new Set((Array.isArray(s.dl) ? s.dl.slice(0, ND) : []).filter((q) => intIn(q, 0, ND - 1)))];
      st.sc = [...new Set((Array.isArray(s.sc) ? s.sc.slice(0, 8) : []).filter((q) => intIn(q, 0, USITE.length - 1)))]; st.ty = s.ty ? 1 : 0; mkSites();
      X.plotSet(0, st.ms.map((q) => [q, ustat(U, q).A])); X.plotSet(1, st.ms.map((q) => [q, ustat(U, q).ger])); refresh();
    },
  };
};

/* ======================= air — Улаанбаатарын өвлийн агаарын бохирдол (хөндийн хайрцаг загвар) ======================= */
const EPR = [0.75, 0.6, 0.5, 0.45, 0.45, 0.55, 0.9, 1.25, 1.2, 0.85, 0.6, 0.5, 0.45, 0.45, 0.5, 0.6, 0.85, 1.2, 1.6, 1.9, 1.9, 1.7, 1.35, 1.0];   // гэрийн зуух
const TPR = [0.2, 0.1, 0.1, 0.1, 0.15, 0.3, 0.6, 1.2, 1.5, 1.1, 0.9, 0.9, 1.0, 0.9, 0.9, 1.0, 1.2, 1.5, 1.6, 1.2, 0.8, 0.6, 0.4, 0.3];       // замын хөдөлгөөн
const FUEL = { coal: [1, "Түүхий нүүрс"], briq: [0.6, "Сайжруулсан шахмал түлш"], elec: [0.42, "Цахилгаан халаалт + шахмал"] }, FK = Object.keys(FUEL);
const AQC = [[15, "Сайн", "#16a34a"], [50, "Дунд", "#ca8a04"], [100, "Муу", "#ea580c"], [250, "Маш муу", "#dc2626"], [Infinity, "Аюултай", "#7e22ce"]];
const aqc = (v) => AQC.find((q) => v <= q[0]) || AQC[4];
const WDIR = [[0, "Хойд"], [45, "Зүүн хойд"], [90, "Зүүн"], [135, "Зүүн өмнөд"], [180, "Өмнөд"], [225, "Баруун өмнөд"], [270, "Баруун"], [315, "Баруун хойд"]];
M.air = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnd: SGGeoData алга");
  const MN = D.MN, U = ubg(D), AQ = MN.ub.aq, NS = AQ.length, UBS = MN.stations[0], N = U.N;
  const eg = new Float32Array(N), et = new Float32Array(N), ec = new Float32Array(N), ha = new Float32Array(N);
  for (let k = 0; k < N; k++) { const t = utyp(U, k, 2020); ha[k] = U.z[k] - U.fl[k]; eg[k] = t === 1 ? 1 : t === 0 ? 0.06 : t === 2 ? 0.15 : 0;
    et[k] = t >= 0 ? (pip([U.lon[k], U.lat[k]], MN.ub.center) || (Math.abs(U.lat[k] - 47.917) < 0.005 && U.lon[k] > 106.72 && U.lon[k] < 107.1) ? 1 : 0.12) : 0; }
  const ck = (lon, lat) => clamp(Math.round((UBB[3] - lat) / (UBB[3] - UBB[1]) * (UH - 1)), 0, UH - 1) * UW + clamp(Math.round((lon - UBB[0]) / (UBB[2] - UBB[0]) * (UW - 1)), 0, UW - 1);
  for (const c of MN.ub.chp) ec[ck(c.at[0], c.at[1])] = 1;
  const stK = AQ.map((a) => ck(a.at[0], a.at[1]));
  function blur(a, r) { const t = new Float32Array(N), o = Float32Array.from(a);
    for (let p = 0; p < 3; p++) { for (let j = 0; j < UH; j++) { let s = 0, n = 0;
        for (let i = -r; i < UW + r; i++) { if (i + r < UW) { s += o[j * UW + i + r]; n++; } if (i - r - 1 >= 0) { s -= o[j * UW + i - r - 1]; n--; }
          if (i >= 0 && i < UW) t[j * UW + i] = s / n; } }
      for (let i = 0; i < UW; i++) { let s = 0, n = 0; for (let j = -r; j < UH + r; j++) { if (j + r < UH) { s += t[(j + r) * UW + i]; n++; } if (j - r - 1 >= 0) { s -= t[(j - r - 1) * UW + i]; n--; }
          if (j >= 0 && j < UH) o[j * UW + i] = s / n; } } }
    return o; }
  let PG = null, PT = null, PC = null, pkey = "";
  function pats() { const ws = +P.ws, wd = +P.wd, key = ws + "|" + wd; if (key === pkey) return; pkey = key;
    const r = Math.round(2 + Math.min(3, ws * 0.45)), s = clamp(0.9 * ws, 0.3, 6), to = (wd + 180) * D2R, sx = s * Math.sin(to), sy = -s * Math.cos(to);
    const adv = (a) => { const b = blur(a, r), o = new Float32Array(N), g = { w: UW, h: UH, a: b }; let mx = 1e-9;
      for (let j = 0; j < UH; j++) for (let i = 0; i < UW; i++) { const v = bil(g, clamp(i - sx, 0, UW - 1), clamp(j - sy, 0, UH - 1)); o[j * UW + i] = v; if (v > mx) mx = v; }
      for (let k = 0; k < N; k++) o[k] /= mx; return o; };
    PG = adv(eg); PT = adv(et); PC = adv(ec); }
  const st = { seed: seed0(), ms: [], days: [], pkS: -1 };
  let met = null;
  function mkMet() { const R = rx(hash(st.seed, 71)); met = { lid: Math.round(130 + R() * 130), an: R.g() * 2.2, ig: +(5 + R() * 5).toFixed(1) }; }
  const mo = () => clamp(Math.round(+P.m), 1, 12) - 1, fuel = () => (FUEL[P.fuel] || FUEL.coal)[0];
  const Sm = (m) => clamp((16 - (UBS.t[m] + met.an)) / 38, 0.03, 1.1);
  const H0 = (m) => lerp(600, met.lid, clamp(Sm(m), 0, 1)), Hd = (m) => lerp(1800, 480, clamp(Sm(m), 0, 1));
  const mixH = (m, h) => (h >= 9 && h <= 18 ? H0(m) + (Hd(m) - H0(m)) * Math.sin(Math.PI * (h - 9) / 9) : H0(m));
  const uH = (h, ws) => Math.max(0.3, ws * (h >= 10 && h <= 17 ? 1.25 : 0.8));
  function conc(k, m, h, o = {}) { const ws = o.ws ?? +P.ws, f = o.f ?? fuel(), Hm = mixH(m, h), u = uH(h, ws), tr = 1 / (1 + Math.exp((ha[k] - Hm) / 40)), bg = 6 + (m >= 2 && m <= 4 ? 12 : 0);
    return bg + tr * (90000 * Sm(m) * f * EPR[h] * PG[k] + 8000 * TPR[h] * PT[k]) / (Hm * u) + 40 * sstep(220, 400, Hm) * PC[k] / u; }
  const day = (s, m, o) => { const a = []; for (let h = 0; h < 24; h++) a.push(conc(stK[s], m, h, o)); return a; };
  const P = X.p, S = uscene(X, K, G, D, { tag: "Туулын хөндий — агаарын бохирдлын загвар" }), BD = board(X, K, G, "Агаарын чанар — дарж томоор харах", -3.4), ov = ovl(X, K);
  const LT = ulots(K, S, true); LT.set(2020);
  const lid = G.water(S.T.W, S.T.D, 0, { color: "#a8998a", opacity: 0.26, amp: 0.002, parent: S.T.g });
  const chp = MN.ub.chp.map((c) => { const m = chpM(K);
    const [i, j] = S.ij(c.at[0], c.at[1]); S.T.g.add(m); S.T.place(m, i, j); return S.T.c2w(i, j, 0.27); });
  const aqs = AQ.map((a) => { const m = K.sculpt("gmnd-aqs", (s) => s.box(0.05, 0.035, 0.04, 0, 0, 0, "#e2e8f0").cyl(0.003, 0.003, 0.08, 0.018, 0.035, 0, "#64748b").sph(0.008, 0.018, 0.115, 0, "#0ea5e9"));
    const [i, j] = S.ij(a.at[0], a.at[1]); S.T.g.add(m); S.T.place(m, i, j); return m; });
  void aqs;
  const lbl = X.label("", [0, 0, 0], { cls: "hot" });
  const gerW = []; for (let k = 0; k < N; k += 2) if (utyp(U, k, 2020) === 1) gerW.push(S.T.c2w(k % UW, (k / UW) | 0, 0.01));
  const NP = G.low ? 240 : 560, NPC = 60, PS = G.parts(NP + NPC, { size: G.low ? 0.07 : 0.055, color: "#6b5e52" }), px = new Float32Array((NP + NPC) * 4), RP = rx(3301);
  for (let q = NP; q < NP + NPC; q++) PS.col(q, "#d6d3d1");
  let lidY = 0, act = NP, wv = [0, 0];
  function spawn(q) { if (q < NP) { const p = gerW[Math.floor(RP() * gerW.length)] || { x: 0, y: 0, z: 0 }; px[q * 4] = p.x + (RP() - 0.5) * 0.06; px[q * 4 + 1] = p.y; px[q * 4 + 2] = p.z + (RP() - 0.5) * 0.06; }
    else { const p = chp[q % chp.length]; px[q * 4] = p.x + 0.03; px[q * 4 + 1] = p.y; px[q * 4 + 2] = p.z; } px[q * 4 + 3] = 4 + RP() * 6; }
  for (let q = 0; q < NP + NPC; q++) { spawn(q); px[q * 4 + 3] *= RP(); }
  function upd() {
    pats(); const m = mo(), h = clamp(Math.round(+P.hr), 0, 23), Hm = mixH(m, h);
    lidY = S.T.yOf(1350 + Hm); lid.position.y = lidY; act = Math.round(NP * clamp(Sm(m) * fuel() * EPR[h] / 1.4, 0.06, 1));
    const to = (+P.wd + 180) * D2R, u = uH(h, +P.ws) * 0.02; wv = [Math.sin(to) * u, -Math.cos(to) * u];
    const s = clamp(+P.stn, 0, NS - 1), v = conc(stK[s], m, h), p = S.w(AQ[s].at[0], AQ[s].at[1], 0.28); lbl.pos = [p.x, p.y, p.z];
    lbl.set(`${AQ[s].name}: PM2.5 ${nf(v, 0)} мкг/м³ · ${aqc(v)[1]}`); paintMap(); drawBoard();
    X.plotSet(0, day(s, m).map((c, hh) => [hh, c]));
  }
  function paintMap() {
    const m = mo(), h = clamp(Math.round(+P.hr), 0, 23), C = new Float32Array(N); for (let k = 0; k < N; k++) C[k] = conc(k, m, h);
    const cv = rasterize({ w: UW, h: UH, a: C }, (v) => { const t = clamp(Math.log10(Math.max(1, v)) / Math.log10(800), 0, 1), c = cmap("heat", t);
      return [c[0], c[1], c[2], Math.round(90 + 120 * t)]; }, { slot: "gmnd-pm" });
    S.paint((c) => { c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, S.OW, S.OH); }, { top: (c, M) => {
      M.poly(MN.ub.ger, null, "rgba(120,53,15,.9)", 2.2 * S.k);
      for (const c2 of MN.ub.chp) M.pt(c2.at, 6 * S.k, "#1f2937", "#ffffff");
      AQ.forEach((a, q) => { const v = conc(stK[q], m, h), col = aqc(v)[2]; M.pt(a.at, (q === +P.stn ? 12 : 8) * S.k, col, q === +P.stn ? "#111827" : "#ffffff");
        S.txt(a.at, `${a.name} ${nf(v, 0)}`, 13, { dy: -17 * S.k }); });
      S.txt([UBB[0] + 0.05, UBB[3] - 0.012], `${m + 1}-р сар · ${String(h).padStart(2, "0")}:00`, 22, { align: "left" });
    } });
    ovBar(ov, "PM2.5, мкг/м³ (лог: 1…800)", "heat", 1, 800);
  }
  function drawBoard() {
    const m = mo(), h = clamp(Math.round(+P.hr), 0, 23), s = clamp(+P.stn, 0, NS - 1), d0 = day(s, m), mean = sum(d0) / 24, Hm = mixH(m, h), Ts = UBS.t[m] + met.an + (h >= 10 && h <= 17 ? 3 : -4);
    BD.draw(`${AQ[s].name}: хоногийн явц · дундаж ${nf(mean, 0)} мкг/м³ (${aqc(mean)[1]})`, (c, W, H) => {
      const S1 = [{ pts: d0.map((v, q) => [q, v]), c: "#dc2626", w: 3, dots: 3, n: `${m + 1}-р сар, ${FUEL[P.fuel]?.[1] || ""}` }];
      const last = st.days.filter((d) => d[0] === s).slice(-1)[0];
      if (last) S1.push({ pts: day(s, last[1], { f: FUEL[FK[last[2]]][0], ws: last[3] / 10 }).map((v, q) => [q, v]), c: "#64748b", w: 2, dash: [8, 5], n: "Сүүлд бүртгэсэн" });
      KIT.plot(c, 8, 52, 560, 330, S1, { s: 14, xr: [0, 23], yr: [0, Math.max(80, ...d0) * 1.1], xl: "Цаг", yl: "PM2.5, мкг/м³",
        lines: [{ y: 50, n: "MNS 4585: 50 (24 ц)", c: "#ea580c" }, { y: 15, n: "ДЭМБ: 15", c: "#16a34a" }, { x: h, c: "#2563eb" }] });
      const pr = [], dT = h >= 10 && h <= 17 ? met.ig * 0.3 : met.ig; for (let z = 0; z <= 1500; z += 50) pr.push([z <= Hm ? Ts + dT * z / Hm : Ts + dT - 6.5 * (z - Hm) / 1000, z]);
      KIT.plot(c, 580, 52, 432, 330, [{ pts: pr, c: "#7c3aed", w: 3, n: "Агаарын температур" }],
        { s: 13, yr: [0, 1500], xl: "T, °C", yl: "Өндөр, м", lines: [{ y: Hm, n: `Холилдох өндөр ≈ ${nf(Hm, 0)} м`, c: "#a16207" }] });
      const L1 = AQ.map((a, q) => { const v = conc(stK[q], m, h); return [a.name, v, aqc(v)[2], nf(v, 0)]; }).sort((a, b) => b[1] - a[1]);
      KIT.bars(c, 12, 398, 560, 140, L1.slice(0, 4), { s: 13, lw: 0.3 }); KIT.bars(c, 584, 398, 428, 140, L1.slice(4), { s: 13, lw: 0.36 });
    });
  }
  function meas() { const m = mo(), h = clamp(Math.round(+P.hr), 0, 23), s = clamp(+P.stn, 0, NS - 1), v = conc(stK[s], m, h);
    X.row([AQ[s].name, `${m + 1}-р сар`, `${String(h).padStart(2, "0")}:00`, nf(+P.ws, 1), FUEL[P.fuel]?.[1] || "—", nf(v, 0), aqc(v)[1]]);
    if (!st.ms.includes(s)) st.ms.push(s); if (st.ms.length >= 4) X.step(1); X.note(`${AQ[s].name}: ${nf(v, 0)} мкг/м³`); }
  function rday() { const m = mo(), s = clamp(+P.stn, 0, NS - 1), d0 = day(s, m), mean = sum(d0) / 24, mx = Math.max(...d0), ph = d0.indexOf(mx);
    X.row([AQ[s].name, `${m + 1}-р сар`, "24 цаг", nf(+P.ws, 1), FUEL[P.fuel]?.[1] || "—", `${nf(mean, 0)} (макс ${nf(mx, 0)} @ ${ph}:00)`, aqc(mean)[1]]);
    st.days.push([s, m, Math.max(0, FK.indexOf(P.fuel)), Math.round(+P.ws * 10), Math.round(mean)]); if (st.days.length > 24) st.days.shift();
    X.plotSet(1, d0.map((v, q) => [q, v])); X.note(`Хоногийн дундаж ${nf(mean, 0)} мкг/м³ — ДЭМБ-ын удирдамжаас ${nf(mean / 15, 1)} дахин их`);
    if (new Set(st.days.map((d) => d[0])).size >= 2) X.step(2); drawBoard(); }
  function score() {
    const bk = AQ.findIndex((a) => /Баянхошуу/.test(a.name)), ref = day(Math.max(0, bk), 0, { f: 1, ws: 1.5 }), ph = ref.indexOf(Math.max(...ref));
    const bins = [[0, 3], [6, 9], [10, 13], [14, 17], [18, 23]], tb = bins.findIndex(([a, b]) => ph >= a && ph <= b), ds = st.days;
    const fuelC = ds.find((a) => ds.some((b) => b[0] === a[0] && b[1] === a[1] && b[3] === a[3] && b[2] !== a[2]));
    const fuelP = fuelC ? ds.filter((b) => b[0] === fuelC[0] && b[1] === fuelC[1] && b[3] === fuelC[3]) : [];
    const c1 = st.ms.length >= 4, c2 = new Set(ds.map((d) => d[0])).size >= 2, c3 = !!fuelC, c4 = ds.some((d) => d[1] === 0) && ds.some((d) => d[1] >= 5 && d[1] <= 7);
    const c5 = ds.some((d) => d[3] <= 10) && ds.some((d) => d[3] >= 40), c6 = +P.pk === tb, c7 = P.cause === "ger";
    const sc = (c1 ? 15 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 10 : 0) + (c6 ? 20 : 0) + (c7 ? 15 : 0);
    const fr = fuelP.length >= 2 ? (1 - Math.min(...fuelP.map((d) => d[4])) / Math.max(...fuelP.map((d) => d[4]))) * 100 : NaN;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${st.ms.length} станцад хэмжсэн (≥ 4, 15)<br>${ok(c2)} 2-оос доошгүй станцын хоногийн явцыг бүртгэсэн (15)` +
      `<br>${ok(c3)} Түлшний хувилбарыг харьцуулсан${Number.isFinite(fr) ? ` — хоногийн дундаж ${nf(fr, 0)} %-иар буурсан` : ""} (15)<br>${ok(c4)} 1-р ба зуны (6–8) сарыг харьцуулсан (10)` +
      `<br>${ok(c5)} Салхигүй (≤ 1 м/с) ба салхитай (≥ 4 м/с) нөхцөлийг харьцуулсан — агааржилт (10)` +
      `<br>${ok(c6)} Гэр хорооллын станцын оргил цаг: <b>${ph}:00</b> (${bins[tb][0]}–${bins[tb][1]} ц) — оройн галлагаа + намхан холилдох давхарга (20)` +
      `<br>${ok(c7)} Өвлийн бохирдлын гол эх үүсвэр — гэр хорооллын түүхий нүүрсний зуух (≈ 80 % гэж үнэлдэг) (15)` +
      `<br>Лавлах: PM2.5-ын 24 цагийн хэм — ДЭМБ (2021) 15 мкг/м³, MNS 4585:2016 — 50 мкг/м³. Өвөл Улаанбаатарын гэр хороололд хоногийн дундаж хэдэн зуу хүрдэг. ` +
      `Энэ өдрийн инверсийн давхарга ≈ ${met.lid} м (seed). Загвар — бүдүүвч, сургалтын.`);
    X.step(5);
  }
  return {
    title: "Улаанбаатарын агаарын бохирдол: хөндий, инверс, гэр хорооллын утаа, PM2.5",
    goal: "Туулын хөндийн 3D загвар дээр <b>инверсийн давхарга</b>, холилдох өндөр, салхи, гэр хорооллын зуухны <b>хоногийн галлагаа</b>, түлшний төрлөөс PM2.5 хэрхэн хамаарахыг " +
      "станцаар хэмжиж; хоногийн ба улирлын явцыг ДЭМБ ба MNS 4585 стандарттай харьцуулах; бохирдлын гол эх үүсвэр, оргил цагийг тодорхойлох.",
    kit: ["Туулын хөндийн бүдүүвч 3D рельеф, гэр хороолол, ДЦС-ын яндан", "Инверсийн давхарга (тунгалаг хавтгай)", "Утааны бөөмс (гэр, ДЦС)",
      "Агаарын чанарын 8 станц (PM2.5)", "Хоногийн явцын график, температурын босоо профиль"],
    theory: "Өвөл Улаанбаатарын хөндийд шөнийн цацрагийн хөргөлт, Азийн антициклоны суурин агаараар газрын гадаргын <b>инверс</b> (өндөр өгсөх тусам дулаарах давхарга) " +
      "үүсч, <b>холилдох өндөр</b> H 100–300 м хүртэл намсна. Хөндий уулсаар хүрээлэгдсэн тул салхи сул (≤ 1–2 м/с).<br><b>Хайрцаг загвар</b>: C ≈ C₀ + E/(H·u) — ялгарал E, " +
      "холилдох өндөр H, салхи u. Гэр хорооллын ≈ 200 мянган зуух орой 18–23 цагт галлана → E их, H бага → PM2.5 оргилдоо. Өдөр нар халааж H өсөх тул буурна. Өндөр яндантай " +
      "ДЦС-ын утаа инверсийн дээгүүр гарч, өдөр давхарга өсөхөд л газарт буудаг (фумигаци). Энгэрийн инверсээс дээш хэсэг цэвэр.<br>Стандарт: PM2.5-ын 24 цагийн дундаж — " +
      "ДЭМБ 15, MNS 4585:2016 — 50 мкг/м³. Загварын коэффициент — <b>сургалтын</b>.",
    safety: "Утаатай өдөр гадаа хэмжилт хийхдээ N95/KN95 амны хаалт зүү, хүүхэд, жирэмсэн, зүрх уушгины өвчтэй хүн гадаа удаан бүү бай; зуухны утааны угаарын хий (CO) " +
      "мэдрэгчгүй гэрт хонохоос сэргийл; станцын төхөөрөмжийн цахилгааныг зөвшөөрөлгүй бүү онгойлго.",
    steps: ["Сар, цагийг сонгож 3D-ээр инверсийн давхарга, утааны тархалтыг ажиглана.", "4-өөс доошгүй станцад «Станцаар хэмжих» (гэр хороолол ба төв).",
      "«Хоногийн явц» — 2+ станцын 24 цагийн PM2.5-ыг бүртгэж оргил цагийг тогтооно.", "Түлш, сар, салхины хурдыг өөрчилж хоногийн дундажийг харьцуулна.",
      "Оргил цаг ба гол эх үүсвэрийг сонгоно.", "«Дүгнэлт»."],
    params: [
      { k: "m", n: "Сар", min: 1, max: 12, step: 1, v: 1 },
      { k: "hr", n: "Цаг", u: "ц", min: 0, max: 23, step: 1, v: 21 },
      { k: "ws", n: "Салхины хурд", u: "м/с", min: 0.5, max: 8, step: 0.5, v: 1.5 },
      { k: "wd", n: "Салхины чиглэл (хаанаас)", opts: WDIR, v: 315 },
      { k: "fuel", n: "Гэр хорооллын түлш", opts: FK.map((q) => [q, FUEL[q][1]]), v: "coal" },
      { k: "stn", n: "Станц", opts: AQ.map((a, q) => [q, a.name]), v: 1 },
      { k: "pk", n: "Гэр хорооллын оргил цаг (1-р сар)", opts: [[-1, "— (сонгоогүй)"], [0, "0–3 ц"], [1, "6–9 ц"], [2, "10–13 ц"], [3, "14–17 ц"], [4, "18–23 ц"]], v: -1 },
      { k: "cause", n: "Өвлийн гол эх үүсвэр", opts: [["none", "— (сонгоогүй)"], ["ger", "Гэр хорооллын зуух"], ["chp", "Дулааны цахилгаан станц"], ["car", "Автомашин"],
        ["dust", "Шороо, тоос"]], v: "none" },
    ],
    actions: [{ k: "meas", n: "Станцаар хэмжих", icon: "rec", pri: true }, { k: "day", n: "Хоногийн явц", icon: "chart" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Цаг", y: "PM2.5, мкг/м³", type: "line", lines: [{ y: 50, n: "MNS 50", c: "#ea580c" }, { y: 15, n: "ДЭМБ 15", c: "#16a34a" }],
      series: [{ n: "Одоогийн нөхцөл", c: "#dc2626" }, { n: "Бүртгэсэн хоног", c: "#64748b" }] },
    cols: ["Станц", "Сар", "Цаг", "Салхи, м/с", "Түлш", "PM2.5, мкг/м³", "Ангилал"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.ms = []; st.days = []; X.clearRows(); X.result(null); X.plotSet(1, []); mkMet(); upd(); },
    onParam(k) { if (k === "m" || k === "hr") X.step(0); if (k === "fuel" || k === "ws") X.step(3); if (k === "pk" || k === "cause") X.step(4); upd(); },
    onAction(k) { if (k === "meas") meas(); else if (k === "day") rday(); else if (k === "chk") score(); },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); const top = lidY - 0.01;
      for (let q = 0; q < NP + NPC; q++) { const b = q * 4; if (q < NP && q >= act) { PS.hide(q); continue; } px[b + 3] -= dt;
        if (px[b + 3] <= 0) spawn(q);
        const cap = q < NP ? top : Math.max(top + 0.2, chp[0].y + 0.25);
        if (px[b + 1] < cap) px[b + 1] += dt * (q < NP ? 0.09 : 0.14); else { px[b] += wv[0] * dt * 3; px[b + 2] += wv[1] * dt * 3; }
        px[b] += wv[0] * dt * 0.6; px[b + 2] += wv[1] * dt * 0.6; PS.set(q, px[b], px[b + 1], px[b + 2]); }
      PS.flush();
    },
    read: () => { const m = mo(), h = clamp(Math.round(+P.hr), 0, 23), s = clamp(+P.stn, 0, NS - 1), v = conc(stK[s], m, h), d0 = day(s, m), mean = sum(d0) / 24;
      return [["Станц", AQ[s].name], ["Цаг", `${m + 1}-р сар ${String(h).padStart(2, "0")}:00`], ["PM2.5", nf(v, 0), "мкг/м³"], ["Ангилал", aqc(v)[1]],
        ["Холилдох өндөр", nf(mixH(m, h), 0), "м"], ["Салхи", nf(uH(h, +P.ws), 1), "м/с"], ["Хоногийн дундаж", nf(mean, 0), "мкг/м³"], ["ДЭМБ-ын удирдамжаас", nf(mean / 15, 1), "дахин"],
        ["Инверс (энэ өдөр)", nf(met.lid, 0), "м"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, ms: st.ms, days: st.days }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.ms = [...new Set((Array.isArray(s.ms) ? s.ms.slice(0, NS) : []).filter((q) => intIn(q, 0, NS - 1)))];
      st.days = (Array.isArray(s.days) ? s.days.slice(-24) : []).filter((d) => Array.isArray(d) && d.length === 5 && intIn(d[0], 0, NS - 1) && intIn(d[1], 0, 11) && intIn(d[2], 0, FK.length - 1)
        && intIn(d[3], 5, 80) && intIn(d[4], 0, 5000)).map((d) => d.slice());
      mkMet(); pkey = ""; upd(); const l = st.days[st.days.length - 1]; X.plotSet(1, l ? day(l[0], l[1], { f: FUEL[FK[l[2]]][0], ws: l[3] / 10 }).map((v, q) => [q, v]) : []);
    },
  };
};

/* ======================= mining — уул уурхайн газарзүй: орд, тээвэр, экспорт, нөлөөлөл ======================= */
// жилийн бүтээгдэхүүн, сая т (баяжмал/нүүрс — сургалтын ойролцоо), зах зээл
const OUT = { "Оюу толгой": [0.8, "экспорт"], "Тавантолгой": [15, "экспорт"], "Эрдэнэт": [0.55, "экспорт"], "Цагаан суварга": [0.3, "экспорт (төсөл)"], "Бороо": [0.02, "экспорт"],
  "Багануур": [4, "дотоод (ДЦС)"], "Шивээ-Овоо": [2.5, "дотоод (ДЦС)"], "Нарийн сухайт": [8, "экспорт"], "Төмөртэй": [2, "экспорт"], "Төмөртийн овоо": [0.15, "экспорт"],
  "Бор-Өндөр": [0.15, "экспорт"], "Асгат": [0.05, "экспорт (төсөл)"], "Мардай": [0, "зогссон"] };
const PORTS = [["Гашуунсухайт", 106.9, 42.48, "Хятад"], ["Шивээхүрэн", 101.25, 42.62, "Хятад"], ["Замын-Үүд", 111.9, 43.72, "Хятад"], ["Ханги", 108.75, 42.52, "Хятад"],
  ["Сүхбаатар", 106.2, 50.23, "Орос"], ["Эрээнцав", 115.7, 49.88, "Орос"], ["Улаанбаатар (дотоод хэрэглээ)", 106.92, 47.92, "дотоод"]];
const RNET = [0, 0, 1, 2, 0];   // төмөр замын шугам → сүлжээ (Транс-Монгол + салбар; Чойбалсан; Тавантолгой–Гашуунсухайт)
const TMODE = { truck: ["Авто тээвэр", 0.09, 4, 0.09, 1.25], rail: ["Төмөр зам", 0.035, 6, 0.025, 1.2] };   // нэр, $/т·км, хил/ачилт $/т, кг CO₂/т·км, замын коэфф.
const KCOL = { зэс: "#c2410c", нүүрс: "#1f2937", алт: "#ca8a04", төмөр: "#7f1d1d", "өнгөт металл": "#0e7490", жонш: "#7c3aed", мөнгө: "#94a3b8", уран: "#16a34a" };
const EXPS = [["Хятад", 84, "#dc2626"], ["Швейцарь (алт)", 7, "#64748b"], ["Сингапур", 3, "#0ea5e9"], ["Орос", 1, "#2563eb"], ["Бусад", 5, "#a3a3a3"]];   // экспортын бүтэц, % (ойролцоо)
M.mining = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnd: SGGeoData алга");
  const MN = D.MN, DEP = MN.deposits.map((d) => Object.assign({}, d, { out: (OUT[d.name] || [0.5])[0], mk: (OUT[d.name] || [0, "экспорт"])[1] })), NP = PORTS.length;
  const st = { seed: seed0(), tr: [], imp: [] };   // tr: dep*100 + port*2 + mode; imp: dep*100 + r/5
  let XD = null;
  const nets = (p) => { const s = new Set(); MN.rail.forEach((r, q) => { if (segD(p, r.line) < 25) s.add(RNET[q]); }); return s; };
  const depAt = (q) => (q === DEP.length ? XD : DEP[q]);
  function opt(q, pq, mode) { const d = depAt(q), p = PORTS[pq], pt = [p[1], p[2]], md = TMODE[mode], h = hav(d.at, pt);
    const okR = mode !== "rail" || [...nets(d.at)].some((n) => nets(pt).has(n)), dist = h * md[4], cpt = md[1] * dist + (p[3] === "дотоод" ? 0 : md[2]);
    return { ok: okR && h > 1, dist, cpt, ann: cpt * d.out, co2: md[3] * dist * d.out }; }
  function best(q) { let b = null; PORTS.forEach((p, pq) => { if (p[3] === "дотоод" && q === DEP.length) return; for (const m of ["truck", "rail"]) { const o = opt(q, pq, m);
    if (o.ok && (!b || o.cpt < b.o.cpt)) b = { pq, m, o }; } }); return b; }
  function impact(q, r) { const d = depAt(q), pa = MN.pa.filter((p) => hav(d.at, p.at) < r + p.r).map((p) => p.name), rv = MN.rivers.filter((v) => segD(d.at, v.line) < r).map((v) => v.name);
    const ct = MN.cities.filter((c) => hav(d.at, c.at) < r).map((c) => c.name); return { pa, rv, ct, A: Math.PI * r * r }; }
  function mkX() { const R = rx(hash(st.seed, 89)), kinds = [["нүүрс", "коксжих нүүрс"], ["зэс", "зэсийн баяжмал"], ["төмөр", "төмрийн хүдэр"]], k = kinds[R.int(0, 2)];
    let at = [108, 44.5]; for (let t = 0; t < 60; t++) { const p = [+(100 + R() * 15).toFixed(2), +(42.9 + R() * 3.2).toFixed(2)]; if (MN.inside(p[0], p[1])) { at = p; break; } }
    XD = { name: "X — шинэ төсөл", mineral: k[1], kind: k[0], at, out: +(2 + R() * 10).toFixed(1), mk: "экспорт" }; }
  const P = X.p, S = mscene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж ойрын ордыг сонгоно" }), BD = board(X, K, G, "Уул уурхай — дарж томоор харах"), ov = ovl(X, K);
  const pit = (kind) => K.sculpt("gmnd-pit-" + kind, (s) => { const c = kind === "нүүрс" ? "#292524" : kind === "зэс" ? "#9a3412" : "#78716c";
    s.cyl(0.085, 0.1, 0.025, 0, 0, 0, c).cyl(0.06, 0.075, 0.025, 0, 0.025, 0, c).cyl(0.035, 0.05, 0.025, 0, 0.05, 0, c);
    if (kind === "зэс" || kind === "алт") s.box(0.012, 0.13, 0.012, 0.1, 0, 0.03, "#e5e7eb").box(0.012, 0.13, 0.012, 0.13, 0, 0.03, "#e5e7eb").box(0.05, 0.012, 0.02, 0.115, 0.13, 0.03, "#dc2626");
    if (kind === "нүүрс") s.box(0.16, 0.008, 0.012, 0.11, 0.03, 0, "#a8a29e", { rz: -0.25 }); });
  const pits = DEP.concat([null]).map((d) => { const m = pit(d ? d.kind : "нүүрс"); S.T.g.add(m); return m; });
  const lbl = X.label("", [0, 0, 0], { cls: "hot" }), pL = X.label("", [0, 0, 0]);
  const route = S.T.line([[0, 0], [1, 1]], "#facc15", { max: 40, r: 0.02 }), ring = S.T.line([[0, 0], [1, 1]], "#f97316", { max: 64, r: 0.012 });
  const truck = K.car({ c: "#f97316" }); truck.g.scale.setScalar(0.08); K.root.add(truck.g);
  const train = K.sculpt("gmnd-train", (s) => { s.box(0.32, 0.22, 0.2, 0.42, 0, 0, "#1d4ed8"); for (let q = 0; q < 3; q++) s.box(0.3, 0.18, 0.2, 0.08 - q * 0.34, 0, 0, "#57534e"); });
  train.scale.setScalar(0.32); K.root.add(train);
  let path = [], plen = 0, tt = 0;
  function onPick(lon, lat) { let b = 0, bd = Infinity; DEP.concat([XD]).forEach((d, q) => { const dd = hav([lon, lat], d.at); if (dd < bd) { bd = dd; b = q; } });
    if (bd > 180) { X.note(`Ойрын орд ${nf(bd, 0)} км — ордын ойролцоо дарна уу`, true); return; } X.setParam("dep", b); refresh(); X.step(0); }
  const gc = (a, b, n = 24) => { const o = []; for (let q = 0; q <= n; q++) o.push([lerp(a[0], b[0], q / n), lerp(a[1], b[1], q / n)]); return o; };
  function refresh() {
    const q = clamp(+P.dep, 0, DEP.length), d = depAt(q), pq = clamp(+P.port, 0, NP - 1), p = PORTS[pq], mode = TMODE[P.mode] ? P.mode : "truck", o = opt(q, pq, mode), r = +P.r;
    DEP.concat([XD]).forEach((dd, n) => { const [i, j] = S.ij(dd.at[0], dd.at[1]); S.T.place(pits[n], i, j); pits[n].scale.setScalar(n === q ? 1.6 : 1); });
    const w = S.w(d.at[0], d.at[1], 0.4); lbl.pos = [w.x, w.y, w.z]; lbl.set(`${d.name}: ${d.mineral}, ${nf(d.out, 2)} сая т/жил`);
    const wp = S.w(p[1], p[2], 0.3); pL.pos = [wp.x, wp.y, wp.z]; pL.set(`${p[0]} (${p[3]})`);
    const ll = gc(d.at, [p[1], p[2]]); route.set(ll.map(([lo, la]) => S.ij(lo, la))); route.mesh.visible = o.ok;
    const kx = Math.cos(d.at[1] * D2R) * KMD, cr = []; for (let a = 0; a <= 48; a++) { const t = a / 48 * Math.PI * 2; cr.push(S.ij(d.at[0] + Math.cos(t) * r / kx, d.at[1] + Math.sin(t) * r / KMD)); }
    ring.set(cr);
    path = ll.map(([lo, la]) => S.w(lo, la, 0.03)); plen = 0; for (let n = 1; n < path.length; n++) plen += path[n].distanceTo(path[n - 1]);
    truck.g.visible = o.ok && mode === "truck"; train.visible = o.ok && mode === "rail";
    paintMap(); drawBoard();
  }
  function paintMap() {
    const q = clamp(+P.dep, 0, DEP.length), d = depAt(q), pq = clamp(+P.port, 0, NP - 1), r = +P.r, kx = Math.cos(d.at[1] * D2R) * KMD;
    S.paint((c, M) => { for (const p of MN.pa) M.poly(circ(p.at, p.r), "rgba(22,163,74,.28)", "rgba(21,128,61,.8)", 1.4 * S.k); }, { zones: true, top: (c, M) => {
      for (const rd of MN.roads) M.line(rd.line, "rgba(146,64,14,.7)", 2.4 * S.k, [9 * S.k, 6 * S.k]);
      MN.rail.forEach((rl) => { M.line(rl.line, "#111827", 4 * S.k); M.line(rl.line, "#f8fafc", 1.6 * S.k, [7 * S.k, 7 * S.k]); });
      const pts = []; for (let a = 0; a <= 64; a++) { const t = a / 64 * Math.PI * 2; pts.push([d.at[0] + Math.cos(t) * r / kx, d.at[1] + Math.sin(t) * r / KMD]); }
      M.poly(pts, "rgba(249,115,22,.18)", "#ea580c", 2.4 * S.k);
      PORTS.forEach((p, n) => { const a = M.xy(p[1], p[2]), s = (n === pq ? 11 : 8) * S.k; c.fillStyle = p[3] === "Хятад" ? "#dc2626" : p[3] === "Орос" ? "#2563eb" : "#0f766e";
        c.fillRect(a[0] - s, a[1] - s, 2 * s, 2 * s); c.strokeStyle = n === pq ? "#facc15" : "#ffffff"; c.lineWidth = 2.5 * S.k; c.strokeRect(a[0] - s, a[1] - s, 2 * s, 2 * s);
        S.txt([p[1], p[2]], p[0].split(" (")[0], 17, { dy: 22 * S.k }); });
      DEP.concat([XD]).forEach((dd, n) => { M.pt(dd.at, (n === q ? 12 : 8) * S.k, KCOL[dd.kind] || "#475569", n === q ? "#facc15" : "#ffffff"); S.txt(dd.at, dd.name, 17, { dy: -20 * S.k }); });
    } });
    ovSw(ov, K, "Орд · боомт", [["зэс", KCOL.зэс], ["нүүрс", KCOL.нүүрс], ["алт", KCOL.алт], ["Хятад", "#dc2626"], ["Орос", "#2563eb"], ["ТХГН", "#16a34a"]]);
  }
  function drawBoard() {
    const q = clamp(+P.dep, 0, DEP.length), d = depAt(q), pq = clamp(+P.port, 0, NP - 1), mode = TMODE[P.mode] ? P.mode : "truck", o = opt(q, pq, mode), im = impact(q, +P.r);
    BD.draw(`${d.name} (${d.mineral}) → ${PORTS[pq][0]} · ${TMODE[mode][0]}`, (c, W, H) => {
      const L1 = []; PORTS.forEach((p, n) => { if (p[3] === "дотоод" && q === DEP.length) return;
        for (const m of ["truck", "rail"]) { const oo = opt(q, n, m); if (!oo.ok) continue;
        L1.push([`${p[0].split(" (")[0]} · ${m === "rail" ? "т/з" : "авто"}`, oo.cpt, n === pq && m === mode ? "#ca8a04" : m === "rail" ? "#2563eb" : "#f97316", `${nf(oo.cpt, 1)} $/т · ${nfK(oo.dist)} км`]); } });
      L1.sort((a, b) => a[1] - b[1]); tx(c, "Тээврийн зардал, $/т (боломжит хувилбар)", 16, 64, { s: 15, c: "#0f172a" });
      KIT.bars(c, 12, 76, 560, 330, L1.slice(0, 10), { s: 13, lw: 0.38 });
      box(c, 12, 420, 560, 110, "#f1f5f9"); tx(c, o.ok ? `Зай ${nfK(o.dist)} км · ${nf(o.cpt, 1)} $/т · жилд ${nf(o.ann, 1)} сая $ · CO₂ ${nf(o.co2, 1)} мян. т` :
        "Энэ хувилбар боломжгүй (төмөр замын сүлжээ холбогдоогүй)", 26, 446, { s: 15, c: o.ok ? "#0f172a" : "#b91c1c", max: 540 });
      tx(c, `Бүтээгдэхүүн ${nf(d.out, 2)} сая т/жил · зах зээл: ${d.mk}`, 26, 474, { s: 14, c: "#334155", max: 540 });
      tx(c, `Төмөр зам: ${[...nets(d.at)].length ? "ойрхон (≤ 25 км)" : "холбогдоогүй"} · хил дээр 1520 → 1435 мм-ийн царигийн солилт`, 26, 500, { s: 13, c: "#475569", max: 540 });
      tx(c, "Экспортын бүтэц (ойролцоо, %)", 596, 64, { s: 15, c: "#0f172a" }); KIT.bars(c, 592, 76, 420, 170, EXPS.map(([n, v, col]) => [n, v, col, v + " %"]), { s: 13, lw: 0.42, max: 100 });
      box(c, 592, 262, 420, 268, "#fff7ed", "#fdba74"); let yy = 286; const ln = (t, col = "#0f172a", s = 15) => { tx(c, t, 606, yy, { s, c: col, max: 396 }); yy += s + 9; };
      ln(`Нөлөөллийн бүс r = ${+P.r} км · ${nfK(im.A)} км²`, "#9a3412");
      ln(`ТХГН (${im.pa.length}): ${im.pa.join(", ") || "—"}`, im.pa.length ? "#b91c1c" : "#15803d", 14);
      ln(`Гол (${im.rv.length}): ${im.rv.join(", ") || "—"}`, "#1d4ed8", 14); ln(`Хот (${im.ct.length}): ${im.ct.join(", ") || "—"}`, "#334155", 14);
      ln("Нөлөөлөл: тоос, гүний усны хэрэглээ, бэлчээрийн доройтол, замын ачаалал", "#64748b", 13);
    });
  }
  function recT() { const q = clamp(+P.dep, 0, DEP.length), d = depAt(q), pq = clamp(+P.port, 0, NP - 1), mode = TMODE[P.mode] ? P.mode : "truck", o = opt(q, pq, mode);
    if (!o.ok) { X.note("Энэ хувилбар боломжгүй — төмөр замын сүлжээ холбогдоогүй", true); return; }
    X.row([d.name, d.mineral, `${PORTS[pq][0].split(" (")[0]} · ${TMODE[mode][0]}`, nfK(o.dist), nf(o.cpt, 1), nf(o.ann, 1), nf(o.co2, 1), PORTS[pq][3]]);
    const code = q * 100 + pq * 2 + (mode === "rail" ? 1 : 0); if (!st.tr.includes(code)) { st.tr.push(code); if (st.tr.length > 60) st.tr.shift(); }
    const ds = new Set(st.tr.map((v) => Math.floor(v / 100))); if (ds.size >= 4) X.step(1); X.note(`${d.name}: ${nf(o.cpt, 1)} $/т`); }
  function recI() { const q = clamp(+P.dep, 0, DEP.length), d = depAt(q), r = +P.r, im = impact(q, r);
    X.row([d.name, d.mineral, `Нөлөөллийн бүс r = ${r} км`, "—", "—", "—", "—", `ТХГН ${im.pa.length}${im.pa.length ? " (" + im.pa.join(", ") + ")" : ""}, гол ${im.rv.length}, хот ${im.ct.length}`]);
    const code = q * 100 + Math.round(r / 5); if (!st.imp.includes(code)) { st.imp.push(code); if (st.imp.length > 40) st.imp.shift(); }
    if (new Set(st.imp.map((v) => Math.floor(v / 100))).size >= 3) X.step(3); }
  function score() {
    const XI = DEP.length, b = best(XI), tr = st.tr.map((v) => [Math.floor(v / 100), Math.floor((v % 100) / 2), v % 2]), ds = new Set(tr.map((t) => t[0]));
    const both = [...ds].some((q) => tr.some((t) => t[0] === q && t[2] === 0) && tr.some((t) => t[0] === q && t[2] === 1));
    const xo = b && tr.some((t) => t[0] === XI && t[1] === b.pq && t[2] === (b.m === "rail" ? 1 : 0));
    const im = st.imp.map((v) => [Math.floor(v / 100), (v % 100) * 5]), ids = new Set(im.map((t) => t[0]));
    const paHit = im.some(([q, r]) => q < DEP.length + 1 && r >= 20 && impact(q, r).pa.length > 0);
    const c1 = ds.size >= 4, c2 = both, c3 = !!xo, c4 = ids.size >= 3, c5 = paHit, c6 = P.exp === "Хятад";
    const sc = (c1 ? 15 : 0) + (c2 ? 15 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${ds.size} ордын тээврийн хувилбар бүртгэсэн (≥ 4, 15)<br>${ok(c2)} Нэг ордод авто ба төмөр замыг харьцуулсан (15)` +
      `<br>${ok(c3)} X төсөл (${XD.mineral}, ${nf(XD.out, 1)} сая т/жил): хамгийн хямд — <b>${b ? PORTS[b.pq][0] + " · " + TMODE[b.m][0] : "—"}</b>` +
      (b ? ` (${nf(b.o.cpt, 1)} $/т, жилд ${nf(b.o.ann, 0)} сая $)` : "") + ` (25)<br>${ok(c4)} ${ids.size} ордын нөлөөллийн бүсийг шинжилсэн (≥ 3, 15)` +
      `<br>${ok(c5)} r ≥ 20 км нөлөөллийн бүс ТХГН-тэй давхцаж буй ордыг илрүүлсэн (15)<br>${ok(c6)} Экспортын гол чиглэл — Хятад (≈ 84 %) (15)` +
      "<br>Лавлах: нүүрсний экспортын ихэнх нь авто замаар Гашуунсухайт, Шивээхүрэнээр гардаг байсан; 2022 оноос Тавантолгой–Гашуунсухайт, Зүүнбаян–Ханги төмөр зам ашиглалтад орсон. " +
      "Тарифын утга — сургалтын.");
    X.step(5);
  }
  return {
    title: "Монгол орны уул уурхайн газарзүй: орд, тээвэр, экспорт, нөлөөллийн бүс",
    goal: "Томоохон ордуудын (Оюу толгой, Тавантолгой, Эрдэнэт …) байршлыг 3D рельеф дээр харж, боомт хүртэлх <b>тээврийн зай, зардал ($/т), CO₂</b>-ийг авто ба төмөр замаар " +
      "харьцуулах; <b>экспортын чиглэл</b>-ийг тодорхойлох; <b>нөлөөллийн бүс</b>-д орох ТХГН, гол, хотыг шинжлэх; шинэ төслийн (seed) хамгийн хямд экспортын замыг сонгох.",
    kit: ["Монгол орны 3D рельеф, ордын 3D загвар (ил уурхай, босоо ам)", "13 том орд + шинэ төсөл (seed)", "Төмөр зам, босоо/хэвтээ тэнхлэгийн авто зам, боомт",
      "Тээврийн зардлын тооцоолуур", "Нөлөөллийн бүсийн цагираг, ТХГН-ийн давхарга"],
    theory: "Монголын экспортын ≈ 80–90 % нь эрдэс бүтээгдэхүүн (нүүрс, зэсийн баяжмал, алт, төмрийн хүдэр), гол худалдан авагч — Хятад. Ордын үнэ цэнэд <b>тээврийн зардал</b> " +
      "шийдвэрлэх: зардал = тариф × зай + ачилт/хил. Төмөр зам $/т·км-ээр 2–3 дахин хямд, CO₂ бага боловч баригдсан сүлжээ шаардана; Хятадын хил дээр царигийн солилт (1520 → 1435 мм).<br>" +
      "<b>Нөлөөллийн бүс</b>: тоос, гүний ус, бэлчээр, зам — ордын эргэн тойронд r км радиуст ТХГН, гол, суурин орох эсэхийг үнэлнэ. Байршил — <b>ойролцоо</b>; тариф ($/т·км), " +
      "бүтээгдэхүүн — <b>сургалтын утга</b>.",
    safety: "Уурхайн орчимд хээрийн ажилд: ил уурхайн ирмэг, овоолгоос хол бай, тэсэлгээний цагийн дохиог дага; хүнд даацын машины замаар явахгүй, тоосонд амны хаалт, нүдний шил хэрэглэ; " +
      "лицензийн талбайд зөвшөөрөлгүй бүү нэвтэр.",
    steps: ["Ордыг сонгож (рельеф дээр дарж) байршил, бүтээгдэхүүнийг уншина.", "Боомт ба тээврийн төрлөө сонгоод «Хувилбар бүртгэх» — 4+ ордод.",
      "Нэг ордод авто ба төмөр замыг зай, $/т, CO₂-оор харьцуулна.", "Нөлөөллийн бүсийн радиусыг тохируулж «Нөлөөлөл шинжлэх» — 3+ орд.",
      "X шинэ төслийн хамгийн хямд экспортын хувилбарыг бүртгэж, экспортын гол чиглэлийг сонгоно.", "«Дүгнэлт»."],
    params: [
      { k: "dep", n: "Орд", opts: DEP.map((d, q) => [q, `${d.name} (${d.kind})`]).concat([[DEP.length, "X — шинэ төсөл (seed)"]]), v: 0 },
      { k: "port", n: "Боомт / хэрэглэгч", opts: PORTS.map((p, q) => [q, `${p[0]} — ${p[3]}`]), v: 0 },
      { k: "mode", n: "Тээвэр", opts: [["truck", "Авто тээвэр"], ["rail", "Төмөр зам"]], v: "truck" },
      { k: "r", n: "Нөлөөллийн бүсийн радиус", u: "км", min: 5, max: 60, step: 5, v: 20 },
      { k: "exp", n: "Экспортын гол чиглэл", opts: [["none", "— (сонгоогүй)"], ["Хятад", "Хятад"], ["Орос", "Орос"], ["Япон", "Япон"], ["Швейцарь", "Швейцарь"]], v: "none" },
    ],
    actions: [{ k: "rec", n: "Хувилбар бүртгэх", icon: "rec", pri: true }, { k: "imp", n: "Нөлөөлөл шинжлэх", icon: "target" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хувилбар", y: "$/т", type: "line", series: [] },
    cols: ["Орд", "Ашигт малтмал", "Хувилбар", "Зай, км", "Зардал, $/т", "Жилд, сая $", "CO₂, мян. т", "Тэмдэглэл"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.tr = []; st.imp = []; X.clearRows(); X.result(null); mkX(); refresh(); upBars(); },
    onParam(k) { if (k === "mode" || k === "port") X.step(2); if (k === "exp") X.step(4); if (k === "dep") X.step(0); refresh(); upBars(); },
    onAction(k) { if (k === "rec") recT(); else if (k === "imp") recI(); else if (k === "chk") score(); },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (path.length < 2 || !(plen > 0)) return; tt = (tt + dt * 0.08) % 1; let L0 = tt * plen, n = 1;
      while (n < path.length - 1 && L0 > path[n].distanceTo(path[n - 1])) { L0 -= path[n].distanceTo(path[n - 1]); n++; }
      const a = path[n - 1], b = path[n], f = clamp(L0 / (b.distanceTo(a) || 1), 0, 1), x = lerp(a.x, b.x, f), y = lerp(a.y, b.y, f), z = lerp(a.z, b.z, f), ry = Math.atan2(-(b.z - a.z), b.x - a.x);
      truck.g.position.set(x, y, z); truck.g.rotation.y = ry; train.position.set(x, y, z); train.rotation.y = ry;
    },
    read: () => { const q = clamp(+P.dep, 0, DEP.length), d = depAt(q), pq = clamp(+P.port, 0, NP - 1), mode = TMODE[P.mode] ? P.mode : "truck", o = opt(q, pq, mode), im = impact(q, +P.r);
      return [["Орд", d.name], ["Ашигт малтмал", d.mineral], ["Бүтээгдэхүүн", nf(d.out, 2), "сая т/жил"], ["Боомт", PORTS[pq][0]], ["Зай", o.ok ? nfK(o.dist) : "—", "км"],
        ["Зардал", o.ok ? nf(o.cpt, 1) : "—", "$/т"], ["Жилийн зардал", o.ok ? nf(o.ann, 1) : "—", "сая $"], ["CO₂", o.ok ? nf(o.co2, 1) : "—", "мян. т/жил"],
        ["Нөлөөллийн бүсэд ТХГН", String(im.pa.length)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, tr: st.tr, imp: st.imp }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.tr = [...new Set((Array.isArray(s.tr) ? s.tr.slice(-60) : []).filter((v) => Number.isInteger(v) && v >= 0 && Math.floor(v / 100) <= DEP.length && v % 100 < NP * 2))];
      st.imp = [...new Set((Array.isArray(s.imp) ? s.imp.slice(-40) : []).filter((v) => Number.isInteger(v) && v >= 0 && Math.floor(v / 100) <= DEP.length && v % 100 >= 1 && v % 100 <= 12))];
      mkX(); refresh(); upBars();
    },
  };
  function upBars() { const q = clamp(+P.dep, 0, DEP.length), L1 = [];
    PORTS.forEach((p, n) => { if (p[3] === "дотоод" && q === DEP.length) return; for (const m of ["truck", "rail"]) { const o = opt(q, n, m);
      if (o.ok) L1.push([`${p[0].split(" (")[0]} ${m === "rail" ? "т/з" : "авто"}`, +o.cpt.toFixed(1), m === "rail" ? "#2563eb" : "#f97316"]); } });
    X.bars(L1.sort((a, b) => a[1] - b[1]).slice(0, 8)); }
};

/* ======================= tour — аялал жуулчлал: маршрут, улирал, даац ======================= */
const SEAS = { sum: [0, 0, 0.1, 0.3, 0.6, 0.9, 1, 1, 0.8, 0.4, 0.1, 0], gobi: [0.1, 0.1, 0.3, 0.6, 0.9, 0.9, 0.8, 0.8, 1, 0.8, 0.3, 0.1],
  all: [0.6, 0.6, 0.6, 0.7, 0.8, 0.9, 1, 1, 0.9, 0.8, 0.6, 0.6], ice: [0.3, 0.5, 0.8, 0.2, 0.4, 0.9, 1, 1, 0.8, 0.3, 0.1, 0.2], eagle: [0.1, 0.1, 0.2, 0.3, 0.5, 0.7, 0.8, 0.8, 0.9, 1, 0.3, 0.1] };
// нэр, lon, lat, төрөл (nat/his/cul), байх өдөр, хатуу хучилттай хүртээмж (0–1), даац (хүн/өдөр), оргил ачаалал (хүн/өдөр), улирал — бүгд ойролцоо, сургалтын
const TOUR = [["Улаанбаатар (эхлэл)", 106.92, 47.92, "cul", 0, 1, 50000, 20000, "all"], ["Хөвсгөл нуур (Хатгал)", 100.16, 50.44, "nat", 2, 0.85, 2500, 2600, "ice"],
  ["Хархорин, Эрдэнэ зуу", 102.84, 47.2, "his", 1, 1, 3000, 2000, "all"], ["Орхоны хүрхрээ", 101.96, 46.79, "nat", 1, 0.3, 800, 700, "sum"],
  ["Тэрхийн цагаан нуур", 99.9, 48.17, "nat", 1, 0.8, 1200, 900, "sum"], ["Ёлын ам", 104.07, 43.49, "nat", 1, 0.8, 1500, 1400, "gobi"],
  ["Хонгорын элс", 102.2, 43.77, "nat", 1, 0.4, 1000, 600, "gobi"], ["Баянзаг (Улаан эрэг)", 103.73, 44.14, "nat", 1, 0.5, 1200, 800, "gobi"],
  ["Горхи-Тэрэлж", 107.45, 47.9, "nat", 1, 1, 6000, 5800, "all"], ["Чингис хааны морьт хөшөө", 107.53, 47.81, "cul", 0.5, 1, 5000, 4000, "all"],
  ["Хустайн нуруу (тахь)", 105.88, 47.72, "nat", 1, 0.8, 600, 450, "sum"], ["Амарбаясгалант хийд", 105.09, 49.48, "his", 1, 0.6, 800, 500, "sum"],
  ["Алтай таван богд", 88.2, 48.8, "nat", 2, 0.3, 300, 200, "sum"], ["Увс нуур", 92.8, 50.3, "nat", 1, 0.8, 500, 250, "sum"],
  ["Хамарын хийд", 110.28, 44.6, "his", 1, 0.7, 1500, 900, "gobi"], ["Дадал (Хэнтий)", 111.63, 49.02, "his", 1, 0.6, 600, 300, "sum"],
  ["Өлгий — бүргэдийн баяр", 89.97, 48.97, "cul", 1, 0.9, 1500, 900, "eagle"]];
const TTN = { nat: ["Байгаль", "#16a34a"], his: ["Түүх", "#7c3aed"], cul: ["Соёл", "#ea580c"] };
M.tour = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnd: SGGeoData алга");
  const NT = TOUR.length, PACE = { slow: 6, norm: 8, fast: 10 };
  const st = { seed: seed0(), route: [], log: [], opt: 0 };
  let brief = null;
  const legKm = (a, b) => hav([TOUR[a][1], TOUR[a][2]], [TOUR[b][1], TOUR[b][2]]) * 1.25;
  const legH = (a, b) => { const pf = (TOUR[a][5] + TOUR[b][5]) / 2; return legKm(a, b) * (pf / 70 + (1 - pf) / 30); };
  function evalR(r, m, grp, pace) {
    const seq = [0].concat(r, [0]); let km = 0, h = 0; const legs = [];
    for (let q = 1; q < seq.length; q++) { const a = seq[q - 1], b = seq[q], k = legKm(a, b), hh = legH(a, b); km += k; h += hh; legs.push([a, b, k, hh]); }
    const stay = sum(r.map((q) => TOUR[q][4])), days = r.length ? Math.ceil(stay + h / pace) : 0, suit = r.length ? sum(r.map((q) => SEAS[TOUR[q][8]][m])) / r.length : NaN;
    const loads = r.map((q) => (TOUR[q][7] * SEAS[TOUR[q][8]][m] + grp) / TOUR[q][6]), mxL = loads.length ? Math.max(...loads) : NaN;
    const ty = { nat: 0, his: 0, cul: 0 }; r.forEach((q) => ty[TOUR[q][3]]++);
    return { km, h, legs, stay, days, suit, loads, mxL, ty };
  }
  function bestOrder(r) { if (r.length < 3) return r.slice(); let left = r.slice(), cur = 0; const o = [];
    while (left.length) { let b = 0; left.forEach((q, n) => { if (legKm(cur, q) < legKm(cur, left[b])) b = n; }); cur = left[b]; o.push(cur); left.splice(b, 1); }
    const tl = (s) => { const z = [0].concat(s, [0]); let t = 0; for (let q = 1; q < z.length; q++) t += legKm(z[q - 1], z[q]); return t; };
    let imp = true, it = 0; while (imp && it++ < 50) { imp = false;
      for (let a = 0; a < o.length - 1; a++) for (let b = a + 1; b < o.length; b++) { const c = o.slice(0, a).concat(o.slice(a, b + 1).reverse(), o.slice(b + 1));
      if (tl(c) < tl(o) - 1e-6) { o.splice(0, o.length, ...c); imp = true; } } }
    return o; }
  function mkBrief() { const R = rx(hash(st.seed, 61)), ms = [5, 6, 6, 7, 7, 8, 8, 9, 2, 9], m = ms[R.int(0, ms.length - 1)];
    const pool = TOUR.map((_, q) => q).filter((q) => q > 0 && SEAS[TOUR[q][8]][m] >= 0.7); brief = { m, L: R.int(7, 12), grp: R.int(6, 30), must: pool.length ? pool[R.int(0, pool.length - 1)] : 2 }; }
  const P = X.p, S = mscene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж ойрын үзвэр газрыг сонгоно" }), BD = board(X, K, G, "Аяллын маршрут — дарж томоор харах"), ov = ovl(X, K);
  const mk = TOUR.map((t) => { const [i, j] = S.ij(t[1], t[2]); return S.T.mark(i, j, TTN[t[3]][1], 0.9); });
  const camps = []; for (let q = 0; q < 12; q++) {
    const m = K.sculpt("gmnd-camp", (s) => { for (const [x, z] of [[0, 0], [0.05, 0.03], [-0.05, 0.025]]) s.cyl(0.02, 0.02, 0.018, x, 0, z, "#fafaf9").cone(0.023, 0.014, x, 0.018, z, "#e7e5e4"); });
    m.visible = false; S.T.g.add(m); camps.push(m); }
  const line = S.T.line([[0, 0], [1, 1]], "#facc15", { max: 260, r: 0.018 }), car = K.car({ c: "#0ea5e9" }); car.g.scale.setScalar(0.08); K.root.add(car.g);
  const lbl = X.label("", [0, 0, 0], { cls: "hot" });
  let path = [], plen = 0, tt = 0;
  function onPick(lon, lat) { let b = 1, bd = Infinity; TOUR.forEach((t, q) => { if (!q) return; const d = hav([lon, lat], [t[1], t[2]]); if (d < bd) { bd = d; b = q; } });
    if (bd > 160) { X.note(`Ойрын үзвэр газар ${nf(bd, 0)} км — тэмдэгтэй газрын ойролцоо дарна уу`, true); return; } X.setParam("nx", b); refresh(); }
  const mo = () => clamp(Math.round(+P.m), 1, 12) - 1, pace = () => PACE[P.pace] || 8;
  function refresh() {
    const r = st.route, sel = clamp(+P.nx, 1, NT - 1), m = mo(), e = evalR(r, m, brief.grp, pace());
    mk.forEach((g, q) => { g.head.material = X.mat(q === sel ? "#facc15" : r.includes(q) ? "#0ea5e9" : TTN[TOUR[q][3]][1]); g.scale.setScalar(q === sel || r.includes(q) ? 1.3 : 0.9); });
    camps.forEach((c, n) => { const q = r[n]; c.visible = q != null; if (q != null) { const [i, j] = S.ij(TOUR[q][1], TOUR[q][2]); S.T.place(c, i, j); } });
    const seq = [0].concat(r, [0]), ll = [];
    for (let q = 1; q < seq.length; q++) { const a = TOUR[seq[q - 1]], b = TOUR[seq[q]]; for (let s = 0; s < 12; s++) ll.push([lerp(a[1], b[1], s / 12), lerp(a[2], b[2], s / 12)]); }
    ll.push([TOUR[0][1], TOUR[0][2]]); line.mesh.visible = r.length > 0; if (r.length) line.set(ll.slice(0, 261).map(([lo, la]) => S.ij(lo, la)));
    path = r.length ? ll.map(([lo, la]) => S.w(lo, la, 0.03)) : []; plen = 0; for (let n = 1; n < path.length; n++) plen += path[n].distanceTo(path[n - 1]); car.g.visible = r.length > 0;
    const t = TOUR[sel], w = S.w(t[1], t[2], 0.45); lbl.pos = [w.x, w.y, w.z]; lbl.set(`${t[0]} · ${TTN[t[3]][0]} · тохиромж ${nf(SEAS[t[8]][m], 1)}`);
    const ms = []; for (let q = 0; q < 12; q++) { const ee = evalR(r, q, brief.grp, pace()); ms.push(ee); }
    X.plotSet(0, r.length ? ms.map((ee, q) => [q + 1, +ee.suit.toFixed(3)]) : []); X.plotSet(1, r.length ? ms.map((ee, q) => [q + 1, +ee.mxL.toFixed(3)]) : []);
    paintMap(e); drawBoard(e);
  }
  function paintMap() {
    const r = st.route, sel = clamp(+P.nx, 1, NT - 1), m = mo();
    S.paint(null, { zones: true, top: (c, M) => {
      for (const rd of D.MN.roads) M.line(rd.line, "rgba(120,53,15,.65)", 3 * S.k);
      const seq = [0].concat(r, [0]); for (let q = 1; q < seq.length; q++) M.line([[TOUR[seq[q - 1]][1], TOUR[seq[q - 1]][2]], [TOUR[seq[q]][1], TOUR[seq[q]][2]]], "#f59e0b", 4 * S.k);
      TOUR.forEach((t, q) => { const s = SEAS[t[8]][m]; M.pt([t[1], t[2]], (q === sel ? 12 : 8) * S.k, TTN[t[3]][1], q === sel ? "#facc15" : s >= 0.7 ? "#ffffff" : "#ef4444");
        const ix = r.indexOf(q); S.txt([t[1], t[2]], (ix >= 0 ? `${ix + 1}. ` : "") + t[0].split(" (")[0], 17, { dy: -20 * S.k }); });
    } });
    ovSw(ov, K, K.small ? `${m + 1}-р сар` : `Үзвэр газар · ${m + 1}-р сар (улаан хүрээ — улирал биш)`, Object.values(TTN));
  }
  function drawBoard(e) {
    const r = st.route, m = mo(), b = brief;
    BD.draw(`Захиалга: ${b.m + 1}-р сар · ≤ ${b.L} өдөр · ${b.grp} хүн · заавал: ${TOUR[b.must][0].split(" (")[0]}`, (c, W, H) => {
      const rows = e.legs.slice(0, 12).map(([a, bb, k, h]) => [`${TOUR[a][0].split(" (")[0]} → ${TOUR[bb][0].split(" (")[0]}`, nfK(k), nf(h, 1)]);
      tx(c, "Маршрутын хэсгүүд", 16, 64, { s: 15, c: "#0f172a" });
      if (rows.length) KIT.table(c, 12, 76, 600, 30, ["Хэсэг", "Зай, км", "Цаг"], rows, { s: 12, cw: [4.2, 1, 0.8] });
      else tx(c, "Маршрут хоосон — газар сонгоод «Маршрутад нэмэх»", 16, 100, { s: 15, c: "#64748b" });
      box(c, 628, 56, 384, 216, "#f1f5f9"); let yy = 80; const ln = (t, col = "#0f172a", s = 15) => { tx(c, t, 642, yy, { s, c: col, max: 360 }); yy += s + 9; };
      ln(`Газар: ${r.length} · зай ${nfK(e.km)} км`); ln(`Жолоодлого ${nf(e.h, 1)} цаг · байх ${nf(e.stay, 1)} өдөр`);
      ln(`Нийт ≈ ${e.days} өдөр (${pace()} цаг/өдөр)`, e.days <= b.L ? "#15803d" : "#b91c1c");
      ln(`Тохиромж (${m + 1}-р сар): ${nf(e.suit, 2)}`, e.suit >= 0.7 ? "#15803d" : "#b91c1c"); ln(`Даацын хамгийн их ачаалал: ${nf(e.mxL, 2)}`, e.mxL <= 1 ? "#15803d" : "#b91c1c");
      ln(`Байгаль ${e.ty.nat} · түүх ${e.ty.his} · соёл ${e.ty.cul}`, "#334155", 14);
      tx(c, "Даацын ачаалал (оргил + бүлэг) / даац", 642, 296, { s: 14, c: "#0f172a" });
      KIT.bars(c, 632, 306, 380, 224, r.slice(0, 8).map((q, n) => [TOUR[q][0].split(" (")[0], e.loads[n], e.loads[n] > 1 ? "#dc2626" : "#16a34a", nf(e.loads[n], 2)]), { s: 12, lw: 0.44, max: 1.5 });
    });
  }
  function score() {
    const r = st.route, e = evalR(r, brief.m, brief.grp, pace()), bo = bestOrder(r), eb = evalR(bo, brief.m, brief.grp, pace());
    const c1 = r.length >= 3, c2 = r.includes(brief.must), c3 = r.length > 0 && e.days <= brief.L, c4 = e.suit >= 0.7, c5 = e.ty.nat >= 2 && e.ty.his + e.ty.cul >= 1, c6 = r.length > 0 && e.mxL <= 1;
    const c7 = r.length >= 3 && e.km <= eb.km * 1.05, sc = (c1 ? 10 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0) + (c7 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Маршрутад ${r.length} газар (≥ 3, 10)<br>${ok(c2)} Заавал очих: ${TOUR[brief.must][0]} (15)` +
      `<br>${ok(c3)} Хугацаа ≈ ${e.days} өдөр (≤ ${brief.L}, 20)<br>${ok(c4)} ${brief.m + 1}-р сарын дундаж тохиромж ${nf(e.suit, 2)} (≥ 0.7, 15)` +
      `<br>${ok(c5)} Сонирхол: байгаль ${e.ty.nat} (≥ 2), түүх/соёл ${e.ty.his + e.ty.cul} (≥ 1) (15)<br>${ok(c6)} ${brief.grp} хүний бүлэгтэй даацын ачаалал ${nf(e.mxL, 2)} (≤ 1, 10)` +
      `<br>${ok(c7)} Зай ${nfK(e.km)} км; оновчтой дараалал ${nfK(eb.km)} км (≤ +5 %, 15)` +
      "<br>Лавлах: Монголд жуулчны ≈ 70 % 6–9-р сард ирдэг; шороон замын хурд 25–40 км/ц тул «газрын зураг дээрх зай» хугацааг дутуу үнэлдэг. Тоо — ойролцоо, сургалтын.");
    X.step(5);
  }
  return {
    title: "Монгол орны аялал жуулчлал: үзвэр газар, маршрут, улирал, даац",
    goal: "Үзвэр газруудыг 3D рельеф дээр харж, захиалгын шаардлагад (хугацаа, сар, бүлгийн хэмжээ, сонирхол — seed) нийцсэн <b>аяллын маршрут</b> угсрах; " +
      "<b>зай, жолоодлогын хугацаа, өдөр</b>-ийг тооцох; сараар <b>тохиромж</b>, газар бүрийн <b>даацын ачаалал</b>-ыг шалгах; дарааллыг оновчлох.",
    kit: ["Монгол орны 3D рельеф, үзвэр газрын тэмдэг, жуулчны баазын загвар", "16 үзвэр газрын хүснэгт (төрөл, улирал, даац — ойролцоо)", "Маршрут, машины хөдөлгөөн",
      "Зай/хугацааны тооцоолуур", "Ойрын хөрш + 2-opt оновчлол"],
    theory: "<b>Замын зай</b> ≈ шулуун (их тойргийн) зай × 1.25 (муруйлтын коэффициент). <b>Хугацаа</b> = зай × (f/70 + (1−f)/30) — f нь хатуу хучилттай хэсгийн хувь, хурд км/ц. " +
      "<b>Өдөр</b> = байх өдөр + жолоодлого / өдрийн жолоодох цаг.<br><b>Улирлын тохиромж</b>: Монголын аялал жуулчлал улирлын шинжтэй — зун (6–8) нуур, хангай; хавар, намар " +
      "говь; 3-р сард Хөвсгөлийн мөсний наадам, 10-р сард Өлгийн бүргэдийн баяр. <b>Даац</b>: нэг өдөрт хүлээн авах боломжит жуулчин; ачаалал = (оргил ирц × улирлын хувь + бүлэг) / даац > 1 " +
      "бол байгаль, үйлчилгээнд дарамт. Маршрутын дарааллыг <b>ойрын хөрш</b>, дараа нь <b>2-opt</b> (хоёр ирмэг солих)-оор оновчилно. Утга — <b>ойролцоо, сургалтын</b>.",
    safety: "Хөдөө аялахад: маршрут, буцах хугацаагаа бусдад мэдэгдэж, нөөц түлш, ус, анхны тусламжийн хэрэгсэл, хиймэл дагуулын холбоотой яв; гол гатлахад гүнийг шалга; " +
      "өндөр уул (Таван богд)-д өндрийн өвчин, цасан шуурганаас болгоомжил; ТХГН-д дэглэмийг дага.",
    steps: ["Захиалгыг (самбарын гарчиг) уншиж, сараа тохируулна.", "Үзвэр газрыг сонгож (рельеф дээр дарж) «Маршрутад нэмэх» — заавал очих газрыг оруул.",
      "Зай, хугацаа, өдрийг захиалгын хязгаартай харьцуулна.", "Сарын тохиромж, даацын ачааллыг график, самбараас шалгана.", "«Дарааллыг оновчлох» — зайг бууруулж «Маршрут бүртгэх».",
      "«Дүгнэлт»."],
    params: [
      { k: "nx", n: "Үзвэр газар", opts: TOUR.slice(1).map((t, q) => [q + 1, `${t[0]} (${TTN[t[3]][0]})`]), v: 1 },
      { k: "m", n: "Сар", min: 1, max: 12, step: 1, v: 7 },
      { k: "pace", n: "Өдрийн жолоодлого", opts: [["slow", "6 цаг (тайван)"], ["norm", "8 цаг"], ["fast", "10 цаг (шахуу)"]], v: "norm" },
    ],
    actions: [{ k: "add", n: "Маршрутад нэмэх", icon: "plus", pri: true }, { k: "undo", n: "Сүүлийнхийг хасах", icon: "undo" }, { k: "opt", n: "Дарааллыг оновчлох", icon: "shuffle" },
      { k: "rec", n: "Маршрут бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ захиалга", icon: "refresh" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Сар", y: "Индекс", type: "line", xr: [1, 12], lines: [{ y: 1, n: "Даацын хязгаар", c: "#dc2626" }, { y: 0.7, n: "Тохиромжийн босго", c: "#16a34a" }],
      series: [{ n: "Тохиромж (дундаж)", c: "#16a34a" }, { n: "Даацын хамгийн их ачаалал", c: "#dc2626" }] },
    cols: ["Маршрут", "Газрын тоо", "Зай, км", "Жолоо, цаг", "Өдөр", "Тохиромж", "Макс ачаалал", "Захиалгад"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; st.opt = 0; X.clearRows(); X.result(null); mkBrief(); st.route = [brief.must]; X.setParam("m", brief.m + 1); X.setParam("nx", brief.must); refresh(); },
    onParam(k) { if (k === "m") X.step(3); refresh(); },
    onAction(k) {
      if (k === "add") { const q = clamp(+P.nx, 1, NT - 1); if (st.route.includes(q)) { X.note("Энэ газар маршрутад байна", true); return; } if (st.route.length >= 12) { X.note("Хамгийн ихдээ 12 газар", true); return; }
        st.route.push(q); X.step(1); if (st.route.length >= 3) X.step(2); refresh(); }
      else if (k === "undo") { st.route.pop(); refresh(); }
      else if (k === "opt") { const a = evalR(st.route, mo(), brief.grp, pace()).km; st.route = bestOrder(st.route); st.opt = 1; const b = evalR(st.route, mo(), brief.grp, pace()).km;
        X.note(`Дараалал: ${nfK(a)} → ${nfK(b)} км`); X.step(4); refresh(); }
      else if (k === "rec") { const r = st.route; if (!r.length) { X.note("Маршрут хоосон байна", true); return; } const e = evalR(r, brief.m, brief.grp, pace());
        const okB = e.days <= brief.L && e.suit >= 0.7 && r.includes(brief.must) && e.mxL <= 1;
        X.row([r.map((q) => TOUR[q][0].split(" (")[0].split(",")[0]).join(" → "), String(r.length), nfK(e.km), nf(e.h, 1), String(e.days), nf(e.suit, 2), nf(e.mxL, 2), okB ? "нийцнэ" : "нийцэхгүй"]);
        st.log.push(Math.round(e.km)); if (st.log.length > 20) st.log.shift(); X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.route = []; mkBrief(); X.setParam("m", brief.m + 1); X.note("Шинэ захиалга (seed)"); refresh(); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (path.length < 2 || !(plen > 0)) return; tt = (tt + dt * 0.035) % 1; let L0 = tt * plen, n = 1;
      while (n < path.length - 1 && L0 > path[n].distanceTo(path[n - 1])) { L0 -= path[n].distanceTo(path[n - 1]); n++; }
      const a = path[n - 1], b = path[n], f = clamp(L0 / (b.distanceTo(a) || 1), 0, 1);
      car.g.position.set(lerp(a.x, b.x, f), lerp(a.y, b.y, f), lerp(a.z, b.z, f)); car.g.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x);
    },
    read: () => { const e = evalR(st.route, mo(), brief.grp, pace());
      return [["Газрын тоо", String(st.route.length)], ["Зай", nfK(e.km), "км"], ["Жолоодлого", nf(e.h, 1), "цаг"], ["Нийт хугацаа", String(e.days), "өдөр"],
        ["Тохиромж (сонгосон сар)", nf(e.suit, 2)], ["Даацын хамгийн их ачаалал", nf(e.mxL, 2)], ["Захиалгын хугацаа", `≤ ${brief.L} өдөр`], ["Бүлэг", String(brief.grp), "хүн"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, route: st.route, log: st.log, opt: st.opt }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.route = [...new Set((Array.isArray(s.route) ? s.route.slice(0, 12) : []).filter((q) => intIn(q, 1, NT - 1)))];
      st.log = (Array.isArray(s.log) ? s.log.slice(-20) : []).filter((v) => intIn(v, 0, 100000)); st.opt = s.opt ? 1 : 0; mkBrief(); refresh();
    },
  };
};

/* ======================= luse — газрын нэгдмэл сангийн бүтэц, өөрчлөлт ======================= */
const LUC = [["Бэлчээр", "#d4b86a"], ["Тариалан, хадлан", "#facc15"], ["Ойн сан", "#166534"], ["Усан сан", "#2563eb"], ["Хот, тосгон суурин", "#dc2626"],
  ["Зам, шугам сүлжээ", "#404040"], ["Улсын тусгай хэрэгцээ (ТХГН, хил)", "#a855f7"]], NLC = LUC.length;
const LEMP = [0.55, 3, 1.6, 2.2, 9, 9, 1.3];   // холимог өнгөний жин (бэлчээр давамгайлж бүх зургийг нэг өнгөтэй болгохгүй)
const CROPF = [[1990, 1], [1995, 0.55], [2000, 0.3], [2005, 0.25], [2010, 0.42], [2015, 0.58], [2020, 0.62]];   // тариалсан талбай / 1990 (ойролцоо)
const PAY = [[/Говь гурван/, 1993], [/«А»/, 1975], [/«Б»/, 1975], [/Хан Хэнтий/, 1992], [/Хөвсгөл/, 1992], [/Таван богд/, 1996], [/Хустай/, 1993], [/Отгонтэнгэр/, 1992],
  [/Тэрэлж/, 1993], [/Онон/, 2000], [/дагуур/, 1992], [/Тэрхийн/, 1965], [/Богдхан/, 1974], [/Хорго уул/, 1965]];
const LGW = 96, LGH = 46;
let LGC = null;
function lgrid(D) {
  if (LGC) return LGC;
  const MN = D.MN, bb = MN.bbox, N = LGW * LGH, dl = (bb[2] - bb[0]) / LGW, dt = (bb[3] - bb[1]) / LGH, lon = new Float32Array(N), lat = new Float32Array(N), inm = new Uint8Array(N);
  const ar = new Float32Array(N), aim = new Int8Array(N).fill(-1), zn = [], lake = new Uint8Array(N), road = new Float32Array(N), bord = new Uint8Array(N), nz = GK.noise(6151);
  for (let j = 0, k = 0; j < LGH; j++) for (let i = 0; i < LGW; i++, k++) {
    lon[k] = bb[0] + (i + 0.5) * dl; lat[k] = bb[3] - (j + 0.5) * dt; inm[k] = MN.inside(lon[k], lat[k]) ? 1 : 0; ar[k] = dl * KMD * Math.cos(lat[k] * D2R) * dt * KMD;
    if (!inm[k]) { zn.push(""); continue; } const a = MN.aimagAt(lon[k], lat[k]); aim[k] = a ? MN.aimag.indexOf(a) : -1; zn.push(MN.zoneAt(lon[k], lat[k])?.k || "steppe");
    for (const l of MN.lakes) if (l.poly ? pip([lon[k], lat[k]], l.poly) : hav([lon[k], lat[k]], l.at) < Math.sqrt(l.area / Math.PI)) { lake[k] = 1; break; } }
  for (let j = 0; j < LGH; j++) for (let i = 0; i < LGW; i++) { const k = j * LGW + i; if (!inm[k]) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= LGW || jj >= LGH || !inm[jj * LGW + ii]) { bord[k] = 1; break; } } }
  const cellK = (lo, la) => { const i = Math.floor((lo - bb[0]) / dl), j = Math.floor((bb[3] - la) / dt); return i >= 0 && j >= 0 && i < LGW && j < LGH ? j * LGW + i : -1; };
  for (const L of MN.rail.concat(MN.roads)) for (let q = 1; q < L.line.length; q++) { const a = L.line[q - 1], b = L.line[q], len = hav(a, b), n = Math.max(1, Math.ceil(len / 3));
    for (let s = 0; s < n; s++) { const k = cellK(lerp(a[0], b[0], (s + 0.5) / n), lerp(a[1], b[1], (s + 0.5) / n)); if (k >= 0) road[k] += len / n; } }
  const cityK = MN.cities.map((c) => cellK(c.at[0], c.at[1]));
  const f0 = new Float32Array(N), c0 = new Float32Array(N);
  for (let k = 0; k < N; k++) { if (!inm[k]) continue; const z = zn[k], n = 1 + 0.3 * nz.fbm(lon[k] / 1.3, lat[k] / 1.3, { oct: 3 });
    f0[k] = (z === "taiga" ? 0.62 : z === "fsteppe" ? 0.26 : z === "alpine" ? 0.08 : z === "steppe" && lat[k] > 48.5 ? 0.03 : 0) * n;
    c0[k] = (0.17 * Math.exp(-(((lat[k] - 49.3) / 0.9) ** 2) - (((lon[k] - 105.8) / 2.6) ** 2)) + 0.05 * Math.exp(-(((lat[k] - 48.3) / 0.5) ** 2) - (((lon[k] - 115.2) / 0.9) ** 2))
      + 0.012 * Math.exp(-(((lat[k] - 48.3) / 0.8) ** 2) - (((lon[k] - 91.8) / 1.2) ** 2))) * (z === "steppe" || z === "fsteppe" ? 1 : 0.25) * clamp(n, 0.5, 1.5); }
  return (LGC = { N, lon, lat, inm, ar, aim, zn, lake, road, bord, cityK, f0, c0, dl, dt, bb, cellK, Y: {} });
}
function lfrac(D, Y) {   // Y онд нүд бүрийн 7 ангиллын хувь: Float32Array(N·7)
  const C = lgrid(D); if (C.Y[Y]) return C.Y[Y]; const MN = D.MN, N = C.N, F = new Float32Array(N * NLC), cf = ipl(CROPF, Y), urb = new Float32Array(N);
  MN.cities.forEach((c, q) => { const k = C.cityK[q]; if (k < 0) return;
    const p = c.name === "Улаанбаатар" ? c.pop * ipl(UPOP, Y) / ipl(UPOP, 2020) : c.pop * ipl([[1990, 0.85], [2000, 0.86], [2010, 0.92], [2020, 1]], Y);
    urb[k] += p * 0.2; });
  const pas = MN.pa.map((p) => ({ p, y: (PAY.find(([re]) => re.test(p.name)) || [0, 1990])[1] })).filter((q) => q.y <= Y);
  for (let k = 0; k < N; k++) { if (!C.inm[k]) continue; const b = k * NLC, A = C.ar[k];
    const w = C.lake[k] ? 0.95 : 0.002, fo = C.lake[k] ? 0 : C.f0[k] * (1 - 0.0035 * (Y - 1990)), cr = C.lake[k] ? 0 : C.c0[k] * cf, ur = Math.min(0.6, urb[k] / A + 0.0015);
    const rd = Math.min(0.05, C.road[k] * 0.05 / A + 0.0012); let sp = C.bord[k] ? 0.12 : 0;
    for (const { p } of pas) { const d = hav([C.lon[k], C.lat[k]], p.at); sp = Math.max(sp, 0.92 * clamp((p.r - d) / 14 + 0.5, 0, 1)); }
    let o = [0, cr, fo, w, ur, rd, sp]; const s = cr + fo + w + ur + rd + sp; if (s > 1) o = o.map((v) => v / s); o[0] = Math.max(0, 1 - (o[1] + o[2] + o[3] + o[4] + o[5] + o[6]));
    for (let c = 0; c < NLC; c++) F[b + c] = o[c]; }
  return (C.Y[Y] = F);
}
function lagg(D, Y, q) {   // q = аймгийн индекс | −1 (улс) → {A (км²), sh[7] (%), km[7]}
  const C = lgrid(D), F = lfrac(D, Y), km = new Array(NLC).fill(0); let A = 0;
  for (let k = 0; k < C.N; k++) { if (!C.inm[k] || (q >= 0 && C.aim[k] !== q)) continue; A += C.ar[k]; for (let c = 0; c < NLC; c++) km[c] += F[k * NLC + c] * C.ar[k]; }
  return { A, km, sh: km.map((v) => (A > 0 ? v / A * 100 : NaN)) };
}
const GPB = [[-1, "— (сонгоогүй)"], [50, "≈ 50 %"], [60, "≈ 60 %"], [70, "≈ 70 %"], [80, "≈ 80 %"], [90, "≈ 90 %"]];
const GCB = [[-1, "— (сонгоогүй)"], [0, "−75…−50 %"], [1, "−50…−25 %"], [2, "−25…0 %"], [3, "0…+25 %"], [4, "> +25 %"]];
M.luse = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnd: SGGeoData алга");
  const MN = D.MN, AI = MN.aimag, NA = AI.length, C = lgrid(D);
  const st = { seed: seed0(), log: [], nat: [], fp: 0, chg: 0 };
  const P = X.p, S = mscene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж хээрийн цэгийн газар ашиглалтыг шалгана" }), BD = board(X, K, G, "Газар ашиглалт — дарж томоор харах"), ov = ovl(X, K);
  const fc = []; for (let k = 0; k < C.N; k++) if (C.inm[k] && C.f0[k] > 0.2) fc.push(k);
  const NT = Math.min(G.low ? 220 : 420, fc.length * 3), RT = rx(2207), trees = G.trees(NT, { kind: "conifer" }), tp = [];
  for (let q = 0; q < NT; q++) { const k = fc[Math.floor(RT() * fc.length)], lo = C.lon[k] + (RT() - 0.5) * C.dl, la = C.lat[k] + (RT() - 0.5) * C.dt;
    tp.push({ p: S.w(lo, la, 0), s: 0.055 + RT() * 0.035, key: RT() / Math.max(0.05, C.f0[k]) }); }
  tp.sort((a, b) => a.key - b.key);
  const stack = K.inst(K.boxGeo(), NLC, { r: 0.6 }), lbl = X.label("", [0, 0, 0], { cls: "hot" }), fpM = S.T.mark(0, 0, "#0ea5e9", 1.1); fpM.visible = false;
  let rng = rx(1), LZ = null;
  const Y = () => clamp(Math.round(+P.yr / 5) * 5, 1990, 2020);
  function onPick(lon, lat) {
    const k = C.cellK(lon, lat); if (k < 0 || !C.inm[k]) return; const y = Y(), F = lfrac(D, y), sh = LUC.map((_, c) => F[k * NLC + c] * 100);
    const nz = sh.map((v) => clamp(v + rng.g() * 1.5 * (v > 0.5 ? 1 : 0), 0, 100)), s = sum(nz), o = nz.map((v) => v / s * 100), dom = o.indexOf(Math.max(...o));
    X.row([`Цэг ${nf(lat, 2)}° х.ө., ${nf(lon, 2)}° з.у.`, String(y)].concat(o.map((v) => nf(v, 1)))); st.fp++;
    const [i, j] = S.ij(lon, lat); S.T.place(fpM, i, j); fpM.visible = true; X.note(`Хээрийн цэг: зонхилох — ${LUC[dom][0]} ${nf(o[dom], 0)} %`); if (st.fp >= 5) X.step(2);
  }
  function refresh() {
    const y = Y(), q = clamp(+P.aim, 0, NA - 1), a = AI[q], ag = lagg(D, y, q), p = S.w(a.at[0], a.at[1], 0); let h0 = 0;
    ag.sh.forEach((v, c) => { const h = 1.7 * (Number.isFinite(v) ? v : 0) / 100; stack.set(c, p.x, p.y + h0, p.z, 0.2, Math.max(0.001, h), 0.2); stack.color(c, LUC[c][1]); h0 += h; });
    lbl.pos = [p.x, p.y + h0 + 0.25, p.z]; lbl.set(`${a.name}: бэлчээр ${nf(ag.sh[0], 0)} %, ой ${nf(ag.sh[2], 1)} %, тусгай ${nf(ag.sh[6], 1)} %`);
    const ff = Math.max(0, 1 - 0.0035 * (y - 1990)), nv = Math.round(NT * ff * 0.95);
    tp.forEach((t, n) => { if (n < nv) trees.set(n, t.p.x, t.p.y - 0.004, t.p.z, t.s, 0); else trees.hide(n); });
    X.bars(LUC.map(([n, col], c) => [n.split(" (")[0], +(ag.sh[c] || 0).toFixed(2), col]));
    paintMap(); drawBoard();
  }
  function paintMap() {
    const y = Y(), lay = P.lay, F = lfrac(D, y), F0 = lfrac(D, 1990), q = clamp(+P.aim, 0, NA - 1), rgb = LUC.map((l) => [parseInt(l[1].slice(1, 3), 16), parseInt(l[1].slice(3, 5), 16), parseInt(l[1].slice(5, 7), 16)]);
    const cv = rasterize({ w: LGW, h: LGH, a: LZ || (LZ = new Float32Array(C.N)) }, (v, i, j) => { const k = j * LGW + i; if (!C.inm[k]) return [0, 0, 0, 0]; const b = k * NLC;
      if (lay === "past") { const c = cmap("ndvi", clamp(F[b] * 1.6 - 0.6, -1, 1)); return [c[0], c[1], c[2], 255]; }
      if (lay === "chg") { const d = [F[b + 1] - F0[b + 1], F[b + 2] - F0[b + 2], F[b + 4] - F0[b + 4], F[b + 6] - F0[b + 6]], m = d.map(Math.abs), x = m.indexOf(Math.max(...m));
        if (m[x] < 0.01) return [226, 220, 205, 255]; const t = clamp(m[x] / 0.3, 0.25, 1), col = x === 0 ? (d[0] < 0 ? [234, 88, 12] : [22, 163, 74]) : x === 1 ? [120, 53, 15] : x === 2 ? [220, 38, 38] : [168, 85, 247];
        return [lerp(226, col[0], t), lerp(220, col[1], t), lerp(205, col[2], t), 255]; }
      let r = 0, g = 0, bl = 0, sw = 0; for (let c = 0; c < NLC; c++) { const w = F[b + c] * LEMP[c]; r += rgb[c][0] * w; g += rgb[c][1] * w; bl += rgb[c][2] * w; sw += w; }
      return [r / sw, g / sw, bl / sw, 255]; }, { slot: "gmnd-lu" });
    S.paint((c, M) => { const a = M.xy(C.bb[0], C.bb[3]), b = M.xy(C.bb[2], C.bb[1]); c.imageSmoothingEnabled = lay !== "chg"; c.drawImage(cv, a[0], a[1], b[0] - a[0], b[1] - a[1]); },
      { rivers: false, top: (c, M) => { for (const pl of AI[q].polys) M.poly(pl, null, "#facc15", 4 * S.k);
        for (const p of MN.pa) M.line(circ(p.at, p.r), "rgba(126,34,206,.85)", 1.6 * S.k, [6 * S.k, 4 * S.k]);
        S.txt([C.bb[0] + 0.6, C.bb[1] + 0.45], `${y} он`, 24, { align: "left" }); } });
    if (lay === "past") ovBar(ov, "Бэлчээрийн хувь (нүдэнд)", "ndvi", 0, 100);
    else if (lay === "chg") ovSw(ov, K, `Өөрчлөлт 1990 → ${y}`, [["тариалан −", "#ea580c"], ["тариалан +", "#16a34a"], ["ой −", "#78350f"], ["хот +", "#dc2626"], ["тусгай +", "#a855f7"]]);
    else ovSw(ov, K, "Газрын нэгдмэл сан (холимог өнгө)", LUC.map(([n, c]) => [n.split(" (")[0].split(",")[0], c]));
  }
  function drawBoard() {
    const y = Y(), n0 = lagg(D, 1990, -1), n1 = lagg(D, y, -1), q = clamp(+P.aim, 0, NA - 1);
    BD.draw(`Газрын нэгдмэл сан: улс 1990 ба ${y} · ${AI[q].name}`, (c, W, H) => {
      const bar = (yy, ag, t) => { let x = 140; tx(c, t, 16, yy + 18, { s: 15, c: "#0f172a", max: 120 });
        ag.sh.forEach((v, cc) => { const w = 470 * (v || 0) / 100; c.fillStyle = LUC[cc][1]; c.fillRect(x, yy, w, 36); x += w; }); };
      bar(64, n0, "Улс 1990"); bar(112, n1, `Улс ${y}`); bar(160, lagg(D, y, q), AI[q].name);
      const dlt = (v) => (Math.abs(v) < 0.005 ? "0.00" : (v > 0 ? "+" : "") + nf(v, 2));
      const rows = LUC.map(([n], cc) => [n.split(" (")[0], nf(n0.sh[cc], 2), nf(n1.sh[cc], 2), dlt(n1.sh[cc] - n0.sh[cc]), nf(n1.km[cc] / 1000, 1)]);
      KIT.table(c, 12, 214, 600, 34, ["Ангилал", "1990, %", `${y}, %`, "Өөрчлөлт, п.п.", "мян. км²"], rows, { s: 13, cw: [2.6, 1, 1, 1.3, 1.1] });
      tx(c, "Тусгай хэрэгцээний хувь (аймгаар)", 640, 64, { s: 15, c: "#0f172a" });
      const L1 = AI.map((a, k) => [a.name, lagg(D, y, k).sh[6], k]).sort((a, b) => b[1] - a[1]).slice(0, 7);
      KIT.bars(c, 636, 76, 376, 210, L1.map(([n, v, k]) => [k === q ? "▶ " + n : n, v, "#a855f7", nf(v, 1) + " %"]), { s: 13, lw: 0.4, max: 100 });
      tx(c, "Тариалан, хадлангийн хувь (аймгаар)", 640, 312, { s: 15, c: "#0f172a" });
      const L2 = AI.map((a, k) => [a.name, lagg(D, y, k).sh[1], k]).sort((a, b) => b[1] - a[1]).slice(0, 6);
      KIT.bars(c, 636, 324, 376, 190, L2.map(([n, v, k]) => [k === q ? "▶ " + n : n, v, "#ca8a04", nf(v, 2) + " %"]), { s: 13, lw: 0.4 });
    });
  }
  function recA() { const y = Y(), q = clamp(+P.aim, 0, NA - 1), ag = lagg(D, y, q); X.row([AI[q].name, String(y)].concat(ag.sh.map((v) => nf(v, 2))));
    const code = q * 10000 + y; if (!st.log.includes(code)) { st.log.push(code); if (st.log.length > 60) st.log.shift(); }
    if (new Set(st.log.map((v) => Math.floor(v / 10000))).size >= 5) X.step(1); X.note(`Бүртгэв: ${AI[q].name} ${y}`); }
  function recN() { const y = Y(), ag = lagg(D, y, -1); X.row(["Монгол Улс", String(y)].concat(ag.sh.map((v) => nf(v, 2)))); if (!st.nat.includes(y)) st.nat.push(y);
    if (st.nat.includes(1990) && st.nat.includes(2020)) X.step(3); X.note(`Улсын бэлчээр ${nf(ag.sh[0], 1)} %, тусгай хэрэгцээ ${nf(ag.sh[6], 1)} %`); }
  function score() {
    const n20 = lagg(D, 2020, -1), n90 = lagg(D, 1990, -1), ks = [...new Set(st.log.map((v) => Math.floor(v / 10000)))].filter((q) => q < NA), regs = new Set(ks.map((q) => AI[q].region));
    const pb = GPB.slice(1).reduce((b, g) => (Math.abs(g[0] - n20.sh[0]) < Math.abs(b[0] - n20.sh[0]) ? g : b), GPB[1])[0];
    const cc = (n20.km[1] - n90.km[1]) / n90.km[1] * 100, cb = cc < -50 ? 0 : cc < -25 ? 1 : cc < 0 ? 2 : cc < 25 ? 3 : 4;
    const sp = AI.map((a, k) => lagg(D, 2020, k).sh[6]), spm = sp.indexOf(Math.max(...sp));
    const c1 = ks.length >= 5 && regs.size >= 3, c2 = st.nat.includes(1990) && st.nat.includes(2020), c3 = st.fp >= 5, c4 = !!st.chg, c5 = +P.gp === pb, c6 = +P.gc === cb, c7 = +P.pa === spm;
    const sc = (c1 ? 15 : 0) + (c2 ? 15 : 0) + (c3 ? 10 : 0) + (c4 ? 10 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0) + (c7 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${ks.length} аймаг, ${regs.size} бүс бүртгэсэн (≥ 5 аймаг, ≥ 3 бүс, 15)` +
      `<br>${ok(c2)} Улсын бүтцийг 1990 ба 2020 онд бүртгэсэн (15)<br>${ok(c3)} ${st.fp} хээрийн цэг шалгасан (≥ 5, 10)<br>${ok(c4)} Өөрчлөлтийн давхаргыг харсан (10)` +
      `<br>${ok(c5)} 2020 оны бэлчээрийн хувь (загвар): <b>${nf(n20.sh[0], 1)} %</b> (15)<br>${ok(c6)} Тариалан, хадлангийн 1990 → 2020 өөрчлөлт: <b>${nf(cc, 0)} %</b> (15)` +
      `<br>${ok(c7)} Тусгай хэрэгцээний хувь хамгийн их аймаг: <b>${AI[spm].name}</b> (${nf(sp[spm], 1)} %) (20)` +
      `<br>Лавлах (ойролцоо): газрын нэгдмэл сангийн ≈ 73 % хөдөө аж ахуйн (үүний дийлэнх нь бэлчээр), ≈ 9 % ойн сан, ≈ 16–18 % улсын тусгай хэрэгцээ, хот суурин < 1 %. ` +
      "Тор (96 × 46, нүд ≈ 25 км)-ын хувь — бүдүүвч загвар, сургалтын.");
    X.step(5);
  }
  return {
    title: "Монгол орны газар ашиглалт: газрын нэгдмэл сангийн бүтэц ба өөрчлөлт",
    goal: "Газрын нэгдмэл сангийн 7 ангиллыг (бэлчээр, тариалан, ой, ус, хот суурин, зам шугам, улсын тусгай хэрэгцээ) 3D рельеф дээр харж, <b>аймгаар бүтэц</b>-ийг хэмжиж харьцуулах; " +
      "<b>1990–2020 өөрчлөлт</b> (тариалангийн уналт ба сэргэлт, ТХГН-ий тэлэлт, хотжилт, ойн бууралт)-ийг тооцох; хээрийн цэгээр шалгах.",
    kit: ["Монгол орны 3D рельеф, ойн 3D мод (InstancedMesh)", "Газар ашиглалтын тор 96 × 46 (нүд бүрт 7 ангиллын хувь)", "Аймгийн 3D давхарласан багана",
      "ТХГН-ий хил (бүдүүвч тойрог)", "Бүтцийн самбар, өөрчлөлтийн хүснэгт"],
    theory: "<b>Газрын нэгдмэл сан</b>-г зориулалтаар нь ангилна: хөдөө аж ахуйн (бэлчээр, тариалан, хадлан), хот тосгон бусад суурин, зам шугам сүлжээ, ойн сан, усан сан, " +
      "<b>улсын тусгай хэрэгцээ</b> (тусгай хамгаалалттай газар, хилийн зурвас, батлан хамгаалах).<br>Монголд бэлчээр давамгайлна. 1990-ээд онд тариалан эрс уналаа (≈ 70 %), " +
      "2008 оноос «Атрын III аян»-аар хэсэгчлэн сэргэв. ТХГН 1990-ээд оноос хурдан тэлж, хот суурин Улаанбаатар орчимд өссөн.<br>Энд нүд бүрийн ангиллын хувийг байгалийн бүс, " +
      "нуур, ТХГН, хот, зам, тариалангийн бүсээс (сургалтын коэффициентоор) тооцож, аймгаар нэгтгэнэ — <b>бүдүүвч, ойролцоо</b>.",
    safety: "Хээрийн газар ашиглалтын судалгаанд: малчдын бууц, хашаанд зөвшөөрөлгүй бүү ор, нохойноос болгоомжил; ТХГН-ийн хилийн бүсэд зөвшөөрөл ав; " +
      "тариалангийн талбайд ургацыг гэмтээхгүйгээр хилийн замаар яв.",
    steps: ["Оныг сонгож газар ашиглалтын зураг, ойн 3D модыг ажиглана.", "Аймгийг сонгож «Аймаг бүртгэх» — 3+ бүсийн 5+ аймаг.", "Рельеф дээр дарж 5+ хээрийн цэг шалгана.",
      "«Улсын бүтэц бүртгэх»-ийг 1990 ба 2020 онд хийж, өөрчлөлтийн давхаргыг харна.", "Бэлчээрийн хувь, тариалангийн өөрчлөлт, тусгай хэрэгцээ хамгийн их аймгийг сонгоно.", "«Дүгнэлт»."],
    params: [
      { k: "yr", n: "Он", min: 1990, max: 2020, step: 5, v: 2020 },
      { k: "lay", n: "Давхарга", opts: [["mix", "Газрын нэгдмэл сан (холимог өнгө)"], ["past", "Бэлчээрийн хувь"], ["chg", "Өөрчлөлт 1990 → он"]], v: "mix" },
      { k: "aim", n: "Аймаг", opts: AI.map((a, q) => [q, a.name]), v: 15 },
      { k: "gp", n: "2020 оны бэлчээрийн хувь", opts: GPB, v: -1 },
      { k: "gc", n: "Тариалан 1990 → 2020", opts: GCB, v: -1 },
      { k: "pa", n: "Тусгай хэрэгцээ хамгийн их аймаг", opts: [[-1, "— (сонгоогүй)"]].concat(AI.map((a, q) => [q, a.name])), v: -1 },
    ],
    actions: [{ k: "rec", n: "Аймаг бүртгэх", icon: "rec", pri: true }, { k: "nat", n: "Улсын бүтэц бүртгэх", icon: "list" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Ангилал", y: "%", type: "line", series: [] },
    cols: ["Нэгж", "Он", "Бэлчээр, %", "Тариалан, %", "Ой, %", "Ус, %", "Хот, %", "Зам, %", "Тусгай, %"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; st.nat = []; st.fp = 0; st.chg = P.lay === "chg" ? 1 : 0; rng = rx(hash(st.seed, 3)); fpM.visible = false; X.clearRows(); X.result(null); refresh(); },
    onParam(k) { if (k === "lay" && P.lay === "chg") { st.chg = 1; X.step(3); } if (k === "yr") X.step(0); if (k === "gp" || k === "gc" || k === "pa") X.step(4); refresh(); },
    onAction(k) { if (k === "rec") recA(); else if (k === "nat") recN(); else if (k === "chk") score(); },
    tick() {},
    read: () => { const y = Y(), q = clamp(+P.aim, 0, NA - 1), ag = lagg(D, y, q), n = lagg(D, y, -1);
      return [["Аймаг", AI[q].name], ["Он", String(y)], ["Бэлчээр", nf(ag.sh[0], 1), "%"], ["Тариалан, хадлан", nf(ag.sh[1], 2), "%"], ["Ойн сан", nf(ag.sh[2], 1), "%"],
        ["Тусгай хэрэгцээ", nf(ag.sh[6], 1), "%"], ["Улсын бэлчээр", nf(n.sh[0], 1), "%"], ["Улсын тариалан", nf(n.km[1] / 1000, 1), "мян. км²"], ["Хээрийн цэг", String(st.fp)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, nat: st.nat, fp: st.fp, chg: st.chg }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-60) : []).filter((v) => Number.isInteger(v) && v >= 0 && Math.floor(v / 10000) < NA && intIn(v % 10000, 1990, 2020));
      st.nat = [...new Set((Array.isArray(s.nat) ? s.nat.slice(0, 7) : []).filter((v) => intIn(v, 1990, 2020)))]; st.fp = num(s.fp, 0, 999, 0) | 0; st.chg = s.chg ? 1 : 0;
      rng = rx(hash(st.seed, 3)); refresh();
    },
  };
};

GK.engine("gmnd", M);
})();
