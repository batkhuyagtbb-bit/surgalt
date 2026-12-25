/* surgalt.mn — лабораторийн хөдөлгүүр «gmnc»: Монгол орны газарзүй — хөрс, ургамал, бэлчээр, ой, биологийн олон янз байдал, ТХГН, мониторинг
   (SGGeoKit + SGGeoData.MN). Суурь тайз: Монгол орны 3D рельеф (D.MN.dem 192 × 92, босоо өсгөлт ×55; хилээс гадна — загварын суурь) + гадаргад наасан
   сэдэвчилсэн зураг (overlay) + ар талын самбар (G.board). Нүдний тор 96 × 46: D.MN.zones (байгалийн бүс), D.MN.elev, уур амьсгал (D.MN.climate-ийн станцын
   IDW-г жингийн кэшээр, D.MN.climate-тэй тулгана). Бүх тоо ОЙРОЛЦОО, СУРГАЛТЫН утга (албан ёсны статистик биш).
   soil   — хөрсний 6 бүс (өндөр уулын, уулын ойн, хар шороо, хүрэн, цайвар хүрэн, говийн бор) бүс + өндрөөр, мөнх цэвдгийн тархалт (жилийн дундаж T);
            рельеф дээр дарж хөрсний зүсэлт (3D монолит: A, B, C давхрага, ялзмаг, pH, карбонатын гүн) бүртгэх, ялзмаг ~ хур тунадасны регресс, үл мэдэгдэх дээж.
   veg    — ургамлын 6 бүс (3D мод, бут, өвс), 1 м² талбайн бичиглэл (бүрхэц, өндөр, зүйлийн тоо, биомасс), уулын өндрийн бүслүүр (Хангай, Монгол Алтай,
            Говь-Алтай, Хэнтий) хойд/өмнөд энгэрээр — трансект, ойн дээд хил, энгэрийн ялгаа, үл мэдэгдэх бичиглэлийг таних.
   past   — бэлчээрийн ургац (1 м² хадаж жигнэх), даац (хонин толгой), малын тоо → ачаалал %, доройтлын зэрэг, улирлын бэлчээр (зуслан … хаваржаа),
            ган/зудын жил (seed), отрын чиглэл сонгох, малын тоог бууруулах шийдвэр.
   forest — ойн бүрхэвч, зонхилох мод (шинэс, нарс, хуш, хус, заг), ойн тооллогын талбай (диаметр, өндөр → хөндлөн огтлолын талбай, нөөц м³/га),
            түймрийн эрсдэл, хортон шавж; ойжуулалт × түймэр × хортон × огтлолтын 2025–2050 оны төсөөлөл (зорилт 9 %).
   bio    — 7 ховор амьтны ойролцоо тархалт (мазаалай, цоохор ирвэс, тахь, бөхөн, хавтгай, цагаан зээр, аргаль), зүйлийн баялгийн бүдүүвч зураг; фото хавх
            байрлуулж 30 хоногийн бичлэг (seed), илрэлт, Шенноны индекс H′, бүсээр баялаг, хамгийн бага тархалттай зүйл.
   pa     — ТХГН-ийн сүлжээ (D.MN.pa, бүдүүвч тойрог): ангилал, хамрах хувь, байгалийн бүсээр төлөөлөл, ойрын хөршийн зай; шинэ ТХГН төлөвлөж 30 %-ийн
            зорилтод хүрэх (ордын талбай, хоттой зөрчил), дотоод бүсчлэл (онгон, хамгаалалтын, хязгаарлалтын …).
   pchg   — 2000–2024 оны NDVI цуваа аймгаар (хур тунадасны аномали + малын ачаалал, seed), шугаман хандлага (налалт/10 жил, r², t), малын тоотой харьцуулах,
            доройтол/тогтвортой/сайжрал ангилал, хандлагын зураг, хамгийн хуурай жил.
   mon    — хиймэл дагуулын мониторинг (3D тойрог зам, зурвас): цасан бүрхүүл, NDVI, ус/мөс, түймрийн халуун цэг, газрын гадаргын температур (LST) сараар;
            хээрийн хяналтын цэгт газар дээрх хэмжилт → баталгаажуулалт (RMSE, хазайлт), тайлан, энэ оны төлөвийг (хэвийн, ган, их цас) тодорхойлох. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, TH = window.THREE;
const { clamp, lerp, nf, pack, seed0, tx, ticks } = KIT, { rx, hash } = BIZ;
const { map2d, legendBar, textFit, cmap, h2r, r2h, hav, bil } = GK;

/* ---------- нийтлэг ---------- */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const intIn = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d);
const ok = (b) => (b ? "✓" : "✗");
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const sum = (a) => { let s = 0; for (const v of a) s += v; return s; };
const avg = (a) => (a.length ? sum(a) / a.length : NaN);
const D2R = Math.PI / 180, KMD = 111.195, N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
const NOTE = "Өгөгдөл, хэлбэр ойролцоо — сургалтын утга (албан ёсны хил, статистик биш)";
const nfK = (v) => (Number.isFinite(+v) ? String(Math.round(+v)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") : "—");
const MON = (m) => `${m + 1}-р сар`;
// шугаман регресс → {b, a, r2, n, t (налалтын t)}
function lfit(pts) {
  const n = pts.length; if (n < 2) return { b: NaN, a: NaN, r2: NaN, n, t: NaN }; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
  const d = n * sxx - sx * sx; if (!(Math.abs(d) > 1e-12)) return { b: NaN, a: NaN, r2: NaN, n, t: NaN }; const b = (n * sxy - sx * sy) / d, a = (sy - b * sx) / n;
  const st = syy - sy * sy / n, se = Math.max(0, st - b * (sxy - sx * sy / n)), r2 = st > 1e-12 ? 1 - se / st : NaN, sxx0 = sxx - sx * sx / n;
  const t = n > 2 && se > 1e-12 && sxx0 > 0 ? b / Math.sqrt(se / (n - 2) / sxx0) : NaN; return { b, a, r2, n, t };
}
const corr = (a, b) => { const n = Math.min(a.length, b.length); if (n < 3) return NaN; const ma = avg(a), mb = avg(b); let s = 0, x = 0, y = 0;
  for (let i = 0; i < n; i++) { s += (a[i] - ma) * (b[i] - mb); x += (a[i] - ma) ** 2; y += (b[i] - mb) ** 2; } return x > 0 && y > 0 ? s / Math.sqrt(x * y) : NaN; };

/* ---------- DEM (D.MN.dem 192) ба хилээс гадуурх загварын суурь ---------- */
let DMC = null;
function mdem(D) {
  if (DMC) return DMC;
  const g = D.MN.dem(192), s = GK.gstats(g), base = Math.round(s.min - 170), v = { w: g.w, h: g.h, a: g.a.map((z) => (z === z ? z : base)), cell: g.cell, bbox: g.bbox.slice() };
  const bb = g.bbox, dl = (bb[2] - bb[0]) / g.w, dt = (bb[3] - bb[1]) / g.h;
  return (DMC = { g, v, s, base, cb: [bb[0] + dl / 2, bb[1] + dt / 2, bb[2] - dl / 2, bb[3] - dt / 2] });
}

/* ---------- нүдний тор 96 × 46: бүс, өндөр, уур амьсгал, аймаг + сэдэвчилсэн шинж ---------- */
// D.MN.climate нь дуудлага бүрт 15 станцын зайг дахин тооцдог (≈ 35–300 мкс) тул нүд бүрийн ойрын 6 станц, жинг нэг удаа тооцно (ижил томьёо:
// w = 1/(d + 8)², −6 °C/км, хур +5 %/100 м) ба санамсаргүй нүдээр D.MN.climate-тэй ТУЛГАНА; зөрвөл шууд дуудна.
const CW = 96, CH = 46, ZK = ["steppe", "dsteppe", "desert", "fsteppe", "taiga", "alpine"]; let CCH = null;
function cc(D) {
  if (CCH) return CCH;
  const MN = D.MN, bb = MN.bbox, N = CW * CH, F = () => new Float32Array(N).fill(NaN), lon = new Float32Array(N), lat = new Float32Array(N), inm = new Uint8Array(N);
  const z = F(), ar = new Float32Array(N), zk = new Int8Array(N).fill(-1), ai = new Int8Array(N).fill(-1), dlo = (bb[2] - bb[0]) / CW, dla = (bb[3] - bb[1]) / CH;
  for (let j = 0, k = 0; j < CH; j++) for (let i = 0; i < CW; i++, k++) {
    lon[k] = bb[0] + (i + 0.5) * dlo; lat[k] = bb[3] - (j + 0.5) * dla; ar[k] = dlo * KMD * Math.cos(lat[k] * D2R) * dla * KMD; if (!MN.inside(lon[k], lat[k])) continue;
    inm[k] = 1; const e = MN.elev(lon[k], lat[k]); z[k] = e === e ? e : 1200; const zn = MN.zoneAt(lon[k], lat[k]); zk[k] = Math.max(0, ZK.indexOf(zn ? zn.k : "steppe"));
    const a = MN.aimagAt(lon[k], lat[k]); ai[k] = a ? MN.aimag.indexOf(a) : -1;
  }
  const ST = MN.stations, wi = new Int8Array(N * 6), ww = new Float32Array(N * 6);
  for (let k = 0; k < N; k++) { if (!inm[k]) continue; const d = ST.map((s, q) => [hav([lon[k], lat[k]], s.at), q]).sort((a, b) => a[0] - b[0]);
    for (let q = 0; q < 6; q++) { wi[k * 6 + q] = d[q][1]; ww[k * 6 + q] = 1 / (d[q][0] + 8) ** 2; } }
  const C = { w: CW, h: CH, N, bb, lon, lat, inm, z, ar, zk, ai, wi, ww, M: [], fast: true, area: 0 };
  for (let k = 0; k < N; k++) if (inm[k]) C.area += ar[k];
  for (let q = 0; q < 8 && C.fast; q++) { let k = Math.floor((q + 0.5) / 8 * N); while (k < N - 1 && !inm[k]) k++; if (!inm[k]) continue;
    for (const m of [0, 6]) { const a = MN.climate(lon[k], lat[k], m, z[k]), b = cpt(C, D, k, m); if (Math.abs(a.t - b.t) > 0.02 || Math.abs(a.p - b.p) > 0.15) C.fast = false; } }
  const tY = F(), pY = F(), t7 = F(), t1 = F(), M12 = []; for (let m = 0; m < 12; m++) M12.push(cmon(C, D, m));
  for (let k = 0; k < N; k++) { if (!inm[k]) continue; let ts = 0, ps = 0; for (let m = 0; m < 12; m++) { ts += M12[m].t[k]; ps += M12[m].p[k]; } tY[k] = ts / 12; pY[k] = ps; t7[k] = M12[6].t[k]; t1[k] = M12[0].t[k]; }
  Object.assign(C, { tY, pY, t7, t1 });
  // сэдэвчилсэн шинж (сургалтын загвар): хөрс/ургамлын анги, ойн бүрхэвч, зонхилох мод, бэлчээрийн ургац, NDVI оргил, зүйлийн баялаг
  const sk = new Int8Array(N).fill(-1), fc = new Float32Array(N), ft = new Int8Array(N).fill(-1), yl = F(), nv = F(), sr = F(), NZ = GK.noise(5150);
  for (let k = 0; k < N; k++) { if (!inm[k]) continue; const s = sclass(zk[k], z[k], tY[k], pY[k]), n = NZ.fbm(lon[k] / 1.3, lat[k] / 1.3, { oct: 3 }); sk[k] = s;
    fc[k] = Math.max(0, [4, 58, 17, 0.6, 0, 0][s] * (1 + 0.45 * n) + (s === 5 && z[k] < 1500 && n > -0.1 ? 3.5 : 0));
    if (fc[k] > 0.5) ft[k] = s === 5 ? 4 : s === 1 && z[k] > 1900 ? 2 : lat[k] > 48.9 && lat[k] < 50.6 && lon[k] > 104 && lon[k] < 110.5 && z[k] < 1350 ? 1 : s === 2 && lon[k] > 105.5 && n > 0.05 ? 3 : 0;
    yl[k] = clamp(2.2 * (pY[k] - 55), 40, 1300) * (s === 0 ? 0.7 : s === 1 ? 0.45 : 1) * (1 + 0.15 * n);
    nv[k] = clamp([0.38, 0.62, 0.56, 0.36, 0.18, 0.08][s] * (0.75 + 0.25 * pY[k] / 280) + 0.04 * n, 0.03, 0.8);
    sr[k] = Math.max(5, [62, 72, 96, 55, 34, 19][s] * (1 + 0.25 * n) + (z[k] > 1800 && s > 2 ? 12 : 0)); }
  Object.assign(C, { sk, fc, ft, yl, nv, sr });
  return (CCH = C);
}
// хөрс/ургамлын анги: 0 өндөр уулын · 1 уулын ойн (тайга) · 2 хар шороо (ойт хээр) · 3 хүрэн (хээр) · 4 цайвар хүрэн (цөлийн хээр) · 5 говийн бор (цөл)
function sclass(zk, z, tY, pY) {
  if (zk === 5 || z > 2750) return 0;
  if (zk === 4 || (z > 1950 && tY < -3.2 && (zk === 3 || zk === 0) && pY > 300)) return 1;
  if (zk === 3) return 2; if (zk === 0) return 3; if (zk === 1) return z > 2300 ? 3 : 4; return z > 2400 ? 4 : 5;
}
function cpt(C, D, k, m) {
  if (!C.fast) return D.MN.climate(C.lon[k], C.lat[k], m, C.z[k]);
  const ST = D.MN.stations, z = C.z[k]; let sw = 0, st = 0, sp = 0;
  for (let q = 0; q < 6; q++) { const s = ST[C.wi[k * 6 + q]], w = C.ww[k * 6 + q], dz = z === z ? z - s.elev : 0; sw += w; st += w * (s.t[m] - 6 * dz / 1000); sp += w * s.p[m] * clamp(1 + 0.0005 * dz, 0.5, 2); }
  return { t: Math.round(st / sw * 100) / 100, p: Math.round(sp / sw * 10) / 10 };
}
function cmon(C, D, m) {
  let r = C.M[m]; if (r) return r; const t = new Float32Array(C.N).fill(NaN), p = new Float32Array(C.N).fill(NaN);
  for (let k = 0; k < C.N; k++) if (C.inm[k]) { const q = cpt(C, D, k, m); t[k] = q.t; p[k] = q.p; }
  return (C.M[m] = { t, p });
}
const cgrid = (C, a) => ({ w: C.w, h: C.h, a, cell: 25000, bbox: C.bb.slice() });
function cellOf(C, lon, lat) { const i = Math.floor((lon - C.bb[0]) / (C.bb[2] - C.bb[0]) * C.w), j = Math.floor((C.bb[3] - lat) / (C.bb[3] - C.bb[1]) * C.h);
  if (i < 0 || j < 0 || i >= C.w || j >= C.h) return -1; const k = j * C.w + i; if (C.inm[k]) return k;
  for (const [a, b] of N8) { const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii < C.w && jj < C.h && C.inm[jj * C.w + ii]) return jj * C.w + ii; } return -1; }
// бүсийн (анги) масктай талбайн жигнэсэн дундаж
function cmean(C, a, test) { let s = 0, w = 0; for (let k = 0; k < C.N; k++) { if (!C.inm[k] || (test && !test(k))) continue; const v = a[k]; if (v !== v) continue; s += v * C.ar[k]; w += C.ar[k];
  } return w ? s / w : NaN; }
// ангиллын растер (RGBA өнгө) — нүдний өнгө fn(k) → [r,g,b] | null
function catGrid(C, fn) { const a = new Float32Array(C.N).fill(NaN); for (let k = 0; k < C.N; k++) if (C.inm[k]) { const v = fn(k); if (v != null && v === v) a[k] = v; } return cgrid(C, a); }
const SCL = [["Өндөр уулын (уулын тундр, нуга)", "#8b9bb4"], ["Уулын ойн (тайгын, цэвдэгт)", "#4b6b3c"], ["Хар шороо (ойт хээрийн)", "#3b2f2a"],
  ["Хүрэн, бараан хүрэн (хээрийн)", "#8a5a3a"], ["Цайвар хүрэн (цөлийн хээрийн)", "#c49a6c"], ["Говийн бор саарал (цөлийн)", "#d9c39a"]];
const VCL = [["Өндөр уулын (тундр, нуга)", "#9fb0c4"], ["Тайга (уулын ой)", "#2f5d34"], ["Ойт хээр", "#6b9a45"], ["Хээр", "#c2b85a"], ["Цөлийн хээр", "#d8c27e"], ["Цөл", "#e8d6a8"]];
// өнгөний шат (функц): rampF(["#hex" …], lo, hi) → (v) => [r, g, b]
const rampF = (cols, lo, hi) => { const R = cols.map((q) => h2r(q)), n = R.length - 1; return (v) => { const u = clamp((v - lo) / (hi - lo || 1), 0, 1) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i,
  a = R[i], b = R[i + 1]; return [Math.round(a[0] + (b[0] - a[0]) * f), Math.round(a[1] + (b[1] - a[1]) * f), Math.round(a[2] + (b[2] - a[2]) * f)]; }; };
const AIM = (D) => D.MN.aimag.slice(0, 21);   // 21 аймаг (Улаанбаатарыг хасав)

/* ---------- 3D тайз: рельеф + наасан зураг + самбар (gmnb-ийн загвар) ---------- */
const SZ = 12, HX = 55, AT = [0, 0, 0.75];
const VIEW = (K) => K.view({ w: 12.9, h: 9.4, target: [0, 2.75, -0.75], dir: [0, 0.62, 1] });
function scene(X, K, G, D, o = {}) {
  const dm = mdem(D), g = dm.v, MN = D.MN, OW = G.low ? 1024 : 1536, OH = Math.round(OW * (g.h - 1) / (g.w - 1)), k = OW / 1536;
  const Tm = G.terrain(g, { size: SZ, hx: HX, at: AT, color: () => [210, 206, 198], lift: 0.06, tag: o.tag || "Монгол орны рельеф (бүдүүвч, босоо өсгөлт ×55)",
    pick: o.pick ? (i, j) => { const q = D.gridLL(dm.g, i, j); if (MN.inside(q[0], q[1])) o.pick(q[0], q[1], i, j); else X.note("Монгол орны хилээс гадна — хил дотор дарна уу", true); } : null });
  const cv = document.createElement("canvas"); cv.width = OW; cv.height = OH; const c = cv.getContext("2d"), M = map2d(c, { x: 0, y: 0, w: OW, h: OH, bbox: dm.cb, pad: 0 });
  const lakeR = (l) => Math.sqrt(l.area / Math.PI) / KMD * M.s;
  const S = { T: Tm, dm, c, cv, M, OW, OH, k, MN,
    ij: (lon, lat) => { const q = D.gridIJ(dm.g, lon, lat); return [clamp(q[0], 0, g.w - 1), clamp(q[1], 0, g.h - 1)]; },
    w: (lon, lat, lift = 0) => { const q = S.ij(lon, lat); return Tm.c2w(q[0], q[1], lift); },
    top: AT[1] + Tm.yOf(dm.s.max),
    clipMN() { c.beginPath(); MN.outline.forEach((p, q) => { const a = M.xy(p[0], p[1]); if (q) c.lineTo(a[0], a[1]); else c.moveTo(a[0], a[1]); }); c.closePath(); },
    lake(l, fill, stroke) { if (l.poly) M.poly(l.poly, fill, stroke, 1.2 * k); else { const a = M.xy(l.at[0], l.at[1]); c.beginPath(); c.arc(a[0], a[1], Math.max(4 * k, lakeR(l)), 0, Math.PI * 2);
      c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.2 * k; c.stroke(); } } },
    circ(at, rkm, fill, stroke, lw = 2) { const a = M.xy(at[0], at[1]), rx0 = rkm / (KMD * Math.cos(at[1] * D2R)) * M.s, ry0 = rkm / KMD * M.s; c.beginPath(); c.ellipse(a[0], a[1], rx0, ry0, 0, 0, Math.PI * 2);
      if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw * k; c.stroke(); } },
    // paint(fn, {aimag, rivers, lakes, top}) — fn нь Монголын хил дотор (clip) зурна; дараа нь хил, гол, нуур, top
    paint(fn, op = {}) {
      c.fillStyle = "#cbc6bc"; c.fillRect(0, 0, OW, OH);
      c.save(); S.clipMN(); c.clip(); c.fillStyle = "#e8e2d0"; c.fillRect(0, 0, OW, OH); try { fn?.(c, M); } catch (e) { console.error(e); } c.restore();
      if (op.aimag !== false) for (const a of MN.aimag) for (const p of a.polys) M.poly(p, null, op.ac || "rgba(30,41,59,.32)", 1.3 * k);
      if (op.rivers !== false) for (const r of MN.rivers) M.line(r.line, "#1d4ed8", 1.6 * k);
      if (op.lakes !== false) for (const l of MN.lakes) S.lake(l, op.lc?.(l) || "#3b82f6", "#1e3a8a");
      M.poly(MN.outline, null, "#7f1d1d", 3.4 * k);
      try { op.top?.(c, M); } catch (e) { console.error(e); }
      Tm.overlay(cv);
    },
    txt: (ll, s, size = 15, o2 = {}) => M.text(ll, s, Object.assign({ size: size * k }, o2)),
    raster: (C, a, cm, lo, hi, o2 = {}) => M.raster(cgrid(C, a), cm, o2.alpha ?? 1, Object.assign({ min: lo, max: hi, smooth: true }, o2)),
    // ангиллын растер: өнгөний жагсаалт cols[] ба нүдний анги fn(k)
    cats(C, fn, cols) { const rgb = cols.map((q) => h2r(q)); M.raster(catGrid(C, fn), (v) => rgb[v | 0] || null, 1, { smooth: true }); },
  };
  return S;
}
// самбар: ар талд, 0.95 дм өндөрт (рельефийн ард харагдана), хөлтэй
function board(X, K, G, title) {
  const W = 10.2, X0 = 0.35, B = G.board(1024, 576, { w: W, at: [X0, 0.95, -3.05], tilt: -0.08, title });
  for (const s of [-1, 1]) { const r = K.rod(0.05, "#57534e"); K.seg(r, [X0 + s * W * 0.4, 0, -3.57], [X0 + s * W * 0.4, 1.02, -3.57]); K.root.add(r); }
  B.draw = (head, fn) => { const c = B.ctx, w = B.cw, h = B.ch; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, w, h); c.fillStyle = "#0f172a"; c.fillRect(0, 0, w, 44);
    tx(c, head, w - 16, 22, { s: 22, c: "#f8fafc", a: "right", max: w - 300 }); try { fn(c, w, h); } catch (e) { console.error(e); }
    tx(c, NOTE, w - 12, h - 12, { s: 12, w: 600, c: "#64748b", a: "right", max: w - 24 }); B.dirty(); };
  return B;
}
const ovl = (X, K) => X.overlay({ title: "", w: K.small ? 172 : 300, h: K.small ? 76 : 58 });
function ovBar(ov, title, cm, lo, hi) { const c = ov.ctx; c.fillStyle = "#0b1020"; c.fillRect(0, 0, ov.W, ov.H); ov.title(title); legendBar(c, cm, lo, hi, 10, 8, ov.W - 20, 14, "", { s: 11, color: "#e2e8f0" }); }
function ovSw(ov, K, title, items) {
  const c = ov.ctx, W = ov.W, H = ov.H, rows = K.small && items.length > 3 ? 2 : 1; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H); ov.title(title);
  const per = Math.ceil(items.length / rows), bw = (W - 16) / per, rh = (H - 4) / rows; c.font = FNT(11, 700); c.textAlign = "center"; c.textBaseline = "top";
  items.forEach(([t, col], q) => { const x = 8 + (q % per) * bw, y = 6 + Math.floor(q / per) * rh; c.fillStyle = col; c.fillRect(x + 2, y, bw - 4, 14);
    c.strokeStyle = "rgba(255,255,255,.35)"; c.strokeRect(x + 2.5, y + 0.5, bw - 5, 13); c.fillStyle = "#e2e8f0"; c.fillText(textFit(c, t, bw - 2), x + bw / 2, y + 18); });
}
const box = (c, x, y, w, h, fill = "#ffffff", stroke = "#cbd5e1") => { c.fillStyle = fill; c.fillRect(x, y, w, h); c.strokeStyle = stroke; c.lineWidth = 1.5; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); };
// хэвтээ баганан диаграм: items [[нэр, утга, өнгө]], vmax, fmt
function hbars(c, x, y, w, h, items, o = {}) {
  const n = items.length || 1, rh = h / n, lw = o.lw ?? 200, vmax = o.max || Math.max(1e-9, ...items.map((q) => (Number.isFinite(q[1]) ? q[1] : 0))), bw = w - lw - 70;
  items.forEach(([t, v, col], q) => { const yy = y + q * rh, vv = Number.isFinite(v) ? Math.max(0, v) : 0; tx(c, t, x + lw - 8, yy + rh / 2, { s: o.s || 15, w: 600, c: "#334155", a: "right", max: lw - 10 });
    c.fillStyle = "#e2e8f0"; c.fillRect(x + lw, yy + rh * 0.18, bw, rh * 0.64); c.fillStyle = col || "#2563eb"; c.fillRect(x + lw, yy + rh * 0.18, bw * Math.min(1, vv / vmax), rh * 0.64);
    tx(c, o.fmt ? o.fmt(v) : nf(v, 1), x + lw + bw + 6, yy + rh / 2, { s: o.s || 15, c: "#0f172a", max: 66 }); });
  if (o.line != null) { const xx = x + lw + bw * Math.min(1, o.line / vmax); c.strokeStyle = "#dc2626"; c.lineWidth = 2; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(xx, y - 4); c.lineTo(xx, y + h + 2); c.stroke();
    c.setLineDash([]); }
}
// дөрвөн хөлт амьтны загвар (sculpt): o = {c, d (хар хэсэг), L (биеийн урт), H (хөл), neck, horn, hump, tail}
function beast(s, o) {
  const c = o.c, d = o.d || c, L0 = o.L || 0.3, h = o.H || 0.2, by = h + L0 * 0.2;
  s.sph(L0 * 0.5, 0, by, 0, c, { sx: 1, sy: 0.48, sz: 0.42 });
  if (o.hump) s.sph(L0 * 0.16, -L0 * 0.12, by + L0 * 0.2, 0, d, { sy: 1.1 }).sph(L0 * 0.16, L0 * 0.14, by + L0 * 0.2, 0, d, { sy: 1.1 });
  const nx = L0 * 0.48, ny = by + (o.neck || 0.12) * L0 * 3; s.cyl(L0 * 0.07, L0 * 0.1, (o.neck || 0.12) * L0 * 3.3, nx, by, 0, c, { rz: -0.55 });
  s.sph(L0 * 0.13, nx + L0 * 0.16, ny, 0, d, { sx: 1.4, sy: 0.85, sz: 0.8 });
  if (o.horn) for (const zz of [-1, 1]) s.cyl(L0 * 0.015, L0 * 0.03, L0 * 0.28, nx + L0 * 0.12, ny + L0 * 0.08, zz * L0 * 0.06, o.horn, { rz: 0.5, rx: zz * 0.25 });
  if (o.ear) for (const zz of [-1, 1]) s.sph(L0 * 0.045, nx + L0 * 0.1, ny + L0 * 0.12, zz * L0 * 0.07, d);
  if (o.tail) s.cyl(L0 * 0.02, L0 * 0.05, L0 * 0.5, -L0 * 0.5, by + L0 * 0.05, 0, o.tailc || d, { rz: o.tail });
  for (const [x, zz] of [[-L0 * 0.3, -L0 * 0.12], [-L0 * 0.3, L0 * 0.12], [L0 * 0.3, -L0 * 0.12], [L0 * 0.3, L0 * 0.12]]) s.cyl(L0 * 0.04, L0 * 0.05, by - L0 * 0.05, x, 0, zz, d);
  return s;
}
const ger = (s) => s.cyl(0.1, 0.105, 0.07, 0, 0, 0, "#f8fafc", { seg: 14 }).cone(0.105, 0.05, 0, 0.07, 0, "#e5e7eb", { seg: 14 }).cyl(0.012, 0.012, 0.01, 0, 0.118, 0, "#94a3b8")
  .box(0.035, 0.05, 0.01, 0, 0, 0.102, "#c2410c");

const M = {};

/* ======================= soil — Монгол орны хөрсний бүс, мөнх цэвдэг, хөрсний зүсэлт ======================= */
// хөрсний ангийн зүсэлт (сургалтын): hz — давхрага [нэр, зузаан см, өнгө]; hu — A давхрагын ялзмаг %, ph, ca — карбонатын (CaCO₃) давхрагын гүн, см (0 = үгүй), A — A-ийн зузаан
const SPROF = [
  { hz: [["O — ширэгт", 5, "#3a3329"], ["A — ялзмагт", 10, "#4a3f35"], ["B — шилжилтийн", 17, "#7a6a55"], ["C — чулуурхаг", 68, "#8f8a80"]], hu: 7, ph: 5.6, ca: 0, A: 12 },
  { hz: [["O — ойн дэвсгэр", 6, "#5b4a32"], ["A — ялзмагт", 12, "#3f3428"], ["Bg — гилэйжсэн", 26, "#7b6d5b"], ["C — эх чулуулаг", 56, "#9a9284"]], hu: 6, ph: 5.8, ca: 0, A: 12 },
  { hz: [["A — ялзмагт (хар)", 42, "#231b16"], ["AB — шилжилтийн", 20, "#3d2f25"], ["Bk — карбонатлаг", 23, "#7a634b"], ["Ck — эх чулуулаг", 15, "#b8a98a"]], hu: 8, ph: 7.0, ca: 65, A: 42 },
  { hz: [["A — ялзмагт", 24, "#5b4030"], ["B — хүрэн", 18, "#80603f"], ["Bk — карбонатлаг", 22, "#a8875d"], ["C — эх чулуулаг", 36, "#c2ad8a"]], hu: 3, ph: 7.8, ca: 38, A: 24 },
  { hz: [["A — ялзмагт", 15, "#8f6e4c"], ["Bk — карбонатлаг", 20, "#b39066"], ["C — элсэрхэг", 65, "#cbb48e"]], hu: 1.4, ph: 8.2, ca: 18, A: 15 },
  { hz: [["Хайрган хучаас", 3, "#6b5440"], ["A — сул ялзмагт", 8, "#b49a74"], ["Bk — гипс, карбонат", 16, "#d1bd96"], ["C — хайрга, элс", 73, "#ddd0b0"]], hu: 0.7, ph: 8.6, ca: 6, A: 8 },
];
const PERM = [["Цэвдэггүй", "#f5f5f4"], ["Арлын цэвдэг", "#bae6fd"], ["Тасалдсан цэвдэг", "#60a5fa"], ["Тасралтгүй цэвдэг", "#1e3a8a"]];
const permOf = (t) => (t < -3 ? 3 : t < -1.5 ? 2 : t < 0 ? 1 : 0);
// хөрсний монолит (3D): зузаан давхрагууд + 10 см-ийн хуваарьтай шугам
function monolith(K, X, Hh = 0.9) {
  const g = new TH.Group(), Wd = 0.22, parts = [], back = K.mesh(K.boxGeo(), "#3f3a36"); back.scale.set(Wd + 0.05, Hh + 0.03, 0.03); back.position.set(0, -0.015, -0.05); g.add(back);
  for (let q = 0; q < 4; q++) { const m = K.mesh(K.boxGeo(), "#8a6a4a"); m.scale.set(Wd, 0.1, 0.07); g.add(m); parts.push(m); }
  const rul = K.sculpt("gmnc-ruler-" + Hh, (s) => { for (let q = 0; q < 10; q++) s.box(0.03, Hh / 10, 0.01, 0, q * Hh / 10, 0, q % 2 ? "#f8fafc" : "#dc2626"); }); rul.position.set(Wd / 2 + 0.03, 0, 0); g.add(rul);
  return { g, H: Hh, set(hz) { let y = Hh; parts.forEach((m, q) => { const h = hz[q]; if (!h) { m.visible = false; return; } m.visible = true; const hh = Math.max(0.004, Hh * h[1] / 100); y -= hh;
    m.position.set(0, y, 0); m.scale.y = hh; m.material = X.mat(h[2]); }); } };
}
// зүсэлтийн зураг (самбар): x, y, w, h — 100 см
function profDraw(c, x, y, w, h, hz, o = {}) {
  let yy = y; for (const [n, d, col] of hz) { const hh = h * d / 100; c.fillStyle = col; c.fillRect(x, yy, w, hh); c.strokeStyle = "rgba(255,255,255,.45)"; c.strokeRect(x + 0.5, yy + 0.5, w - 1, hh - 1);
    if (hh > 16 && o.names !== false) tx(c, n, x + w + 8, yy + hh / 2, { s: o.s || 14, w: 600, c: "#334155", max: o.nw || 170 }); yy += hh; }
  c.fillStyle = "#334155"; c.font = FNT(12, 600); c.textAlign = "right"; c.textBaseline = "middle"; for (let d = 0; d <= 100; d += 20) { const py = y + h * d / 100; c.fillRect(x - 6, py, 6, 1); c.fillText(String(d),
    x - 9, py); }
  if (o.ca) { const py = y + h * o.ca / 100; c.strokeStyle = "#f8fafc"; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(x, py); c.lineTo(x + w, py); c.stroke(); c.setLineDash([]); }
}
M.soil = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnc: SGGeoData алга");
  const MN = D.MN, C = cc(D), P = X.p, st = { seed: seed0(), pits: [], cur: [102.77, 46.9], lay: [0, 0, 0, 0] };
  const S = scene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж хөрсний зүсэлт гаргана" }), BD = board(X, K, G, "Хөрсний зүсэлт ба бүс — дарж томоор харах"), ov = ovl(X, K);
  const share = SCL.map((_, s) => sum(Array.from(C.sk).map((v, k) => (v === s ? C.ar[k] : 0))) / C.area * 100);
  const pshare = PERM.map((_, q) => sum(Array.from(C.tY).map((v, k) => (C.inm[k] && permOf(v) === q ? C.ar[k] : 0))) / C.area * 100);
  const pm = SCL.map((_, s) => cmean(C, C.pY, (k) => C.sk[k] === s)), big = share.indexOf(Math.max(...share));
  const mono = monolith(K, X), unkM = monolith(K, X), curM = S.T.mark(0, 0, "#f59e0b", 1.1); S.T.g.add(mono.g); S.T.g.add(unkM.g);
  const shovel = K.sculpt("gmnc-shovel", (s) => s.cyl(0.008, 0.008, 0.36, 0, 0.1, 0, "#a16207").box(0.07, 0.1, 0.01, 0, 0, 0, "#94a3b8", { m: 1 }).box(0.07, 0.012, 0.012, 0, 0.46, 0, "#a16207"));
  S.T.g.add(shovel); const lbl = X.label("", [0, 0, 0], { cls: "hot" }), ulb = X.label("Үл мэдэгдэх дээж", [0, 0, 0]);
  { const [i, j] = S.ij(106.6, 51.75); S.T.place(unkM.g, i, j); const p = S.T.c2w(i, j, unkM.H + 0.12); ulb.pos = [p.x, p.y, p.z]; }
  let unk = null;
  function mkUnk() { const R = rx(hash(st.seed, 7)), s = R.int(0, 5), p = SPROF[s];
    unk = { s, hz: p.hz.map(([n, d, col]) => [n, Math.max(2, Math.round(d * (0.85 + 0.3 * R()))), col]), hu: p.hu * (0.85 + 0.3 * R()), ph: p.ph + 0.15 * R.g(), ca: p.ca ? p.ca * (0.85 + 0.3 * R()) : 0 };
    const t = sum(unk.hz.map((q) => q[1])); unk.hz[unk.hz.length - 1][1] += 100 - t; unkM.set(unk.hz); }
  function pit(lon, lat) {
    const k = cellOf(C, lon, lat); if (k < 0) return null; const s = C.sk[k], p = SPROF[s], R = rx(hash(st.seed, Math.round(lon * 40) + 9000, Math.round(lat * 40)));
    const e = MN.elev(lon, lat), z = Number.isFinite(e) ? e : C.z[k], t = C.tY[k] - 0.006 * (z - C.z[k]), pY = C.pY[k];
    const hz = p.hz.map(([n, d, col]) => [n, Math.max(2, Math.round(d * (0.85 + 0.3 * R()))), col]); hz[hz.length - 1][1] += 100 - sum(hz.map((q) => q[1]));
    const hu = Math.max(0.2, p.hu * (0.85 + 0.3 * clamp((pY - pm[s]) / Math.max(40, pm[s]), -1, 1)) * (1 + 0.08 * R.g()));
    return { k, s, z, t, pY, hz, hu, ph: p.ph + 0.15 * R.g(), ca: p.ca ? p.ca * (0.85 + 0.3 * R()) : 0, A: hz[0][0].startsWith("A") ? hz[0][1] : hz[1][1], pf: permOf(t),
      a: MN.aimagAt(lon, lat)?.name || "—", zn: MN.zoneAt(lon, lat)?.name || "—" };
  }
  function onPick(lon, lat) { st.cur = [+lon.toFixed(3), +lat.toFixed(3)]; setPit(); drawBoard(); X.step(1); }
  function setPit() { const q = pit(st.cur[0], st.cur[1]); if (!q) return; const [i, j] = S.ij(st.cur[0], st.cur[1]); S.T.place(curM, i, j); S.T.place(mono.g, i, j);
    mono.g.position.x += 0.22; S.T.place(shovel, i, j); shovel.position.x -= 0.12; mono.set(q.hz);
    const p = S.T.c2w(i, j, mono.H + 0.14); lbl.pos = [p.x + 0.22, p.y, p.z]; lbl.set(`${SCL[q.s][0].split(" (")[0]} · ялзмаг ${nf(q.hu, 1)} %`); }
  const LAY = { zone: "Хөрсний бүс", perm: "Мөнх цэвдэг", humus: "Ялзмаг (A), %", ph: "Хөрсний pH" };
  function paintMap() {
    const L0 = P.lay; st.lay[Object.keys(LAY).indexOf(L0)] = 1; if (st.lay[0] && st.lay[1]) X.step(0);
    S.paint((c, M) => {
      if (L0 === "zone") S.cats(C, (k) => C.sk[k], SCL.map((q) => q[1]));
      else if (L0 === "perm") S.cats(C, (k) => permOf(C.tY[k]), PERM.map((q) => q[1]));
      else { const a = new Float32Array(C.N).fill(NaN); for (let k = 0; k < C.N; k++) if (C.inm[k]) { const s = C.sk[k], p = SPROF[s];
          a[k] = L0 === "humus" ? p.hu * (0.85 + 0.3 * clamp((C.pY[k] - pm[s]) / Math.max(40, pm[s]), -1, 1)) : p.ph; }
        S.raster(C, a, L0 === "humus" ? "soil" : "viridis", L0 === "humus" ? 0 : 5.5, L0 === "humus" ? 10 : 8.8); }
    }, { top: (c, M) => { st.pits.forEach((p) => M.pt(p, 6 * S.k, "#f59e0b", "#111827")); M.pt(st.cur, 8 * S.k, "#ef4444", "#ffffff");
      for (const pk of [MN.peaks[0], MN.peaks[6], MN.peaks[9]]) S.txt(pk.at, pk.name.split(" (")[0], 13, { dy: -14 * S.k }); } });
    if (L0 === "zone") ovSw(ov, K, LAY.zone, SCL.map((q) => [q[0].split(" (")[0], q[1]]));
    else if (L0 === "perm") ovSw(ov, K, LAY.perm, PERM.map((q) => [q[0].split(" ")[0], q[1]]));
    else ovBar(ov, LAY[L0], L0 === "humus" ? "soil" : "viridis", L0 === "humus" ? 0 : 5.5, L0 === "humus" ? 10 : 8.8);
  }
  function fit() { const pts = st.pits.map((p) => pit(p[0], p[1])).filter(Boolean).map((q) => [q.pY, q.hu]); return lfit(pts); }
  function drawBoard() {
    const q = pit(st.cur[0], st.cur[1]), f = fit();
    BD.draw("Хөрсний зүсэлт · бүсийн талбай · үл мэдэгдэх дээж", (c) => {
      if (q) { tx(c, `Зүсэлт: ${q.a} аймаг, ${nf(q.z, 0)} м`, 18, 512, { s: 18, c: "#0f172a", max: 470 });
        profDraw(c, 46, 92, 110, 392, q.hz, { ca: q.ca, nw: 150 });
        const L1 = [["Хөрс", SCL[q.s][0]], ["Байгалийн бүс", q.zn], ["Жилийн T / P", `${nf(q.t, 1)} °C · ${nf(q.pY, 0)} мм`], ["Ялзмаг (A)", `${nf(q.hu, 1)} %`],
          ["A давхрага", `${nf(q.A, 0)} см`], ["pH", nf(q.ph, 1)], ["Карбонатын гүн", q.ca ? `${nf(q.ca, 0)} см` : "илрээгүй"], ["Мөнх цэвдэг", PERM[q.pf][0]]];
        L1.forEach(([a, b], r) => { tx(c, a, 330, 100 + r * 46, { s: 13, w: 600, c: "#64748b", max: 170 }); tx(c, b, 330, 120 + r * 46, { s: 16, c: "#0f172a", max: 172 }); }); }
      box(c, 516, 54, 492, 262, "#f1f5f9"); tx(c, "Хөрсний бүсийн талбай (загвар), %", 530, 74, { s: 16, c: "#0f172a", max: 460 });
      hbars(c, 524, 88, 476, 168, SCL.map((s, r) => [s[0].split(" (")[0], share[r], s[1]]), { lw: 150, s: 13, fmt: (v) => nf(v, 1) + " %" });
      tx(c, `Мөнх цэвдэгтэй: ${nf(pshare[1] + pshare[2] + pshare[3], 0)} % (тасралтгүй ${nf(pshare[3], 0)}, тасалдсан ${nf(pshare[2], 0)}, арлын ${nf(pshare[1], 0)})`, 530, 274,
        { s: 13, w: 600, c: "#1e3a8a", max: 470 });
      tx(c, `Ялзмаг ~ P: ${st.pits.length} зүсэлт · налалт ${nf(f.b * 100, 2)} %/100 мм · r² = ${nf(f.r2, 2)}`, 530, 300, { s: 13, w: 600, c: "#334155", max: 470 });
      box(c, 516, 324, 492, 214, "#fff7ed"); tx(c, "Үл мэдэгдэх дээж (seed)", 530, 344, { s: 16, c: "#9a3412", max: 300 });
      if (unk) { profDraw(c, 560, 360, 70, 170, unk.hz, { ca: unk.ca, s: 12, nw: 130 });
        tx(c, `Ялзмаг ${nf(unk.hu, 1)} % · pH ${nf(unk.ph, 1)}`, 800, 380, { s: 15, c: "#0f172a", max: 200 }); tx(c, unk.ca ? `Карбонат ${nf(unk.ca, 0)} см-ээс` : "Карбонат илрээгүй", 800, 408, { s: 15, c: "#0f172a",
          max: 200 });
        tx(c, `A давхрага ${nf(unk.hz[0][0].startsWith("A") ? unk.hz[0][1] : unk.hz[1][1], 0)} см`, 800, 436, { s: 15, c: "#0f172a", max: 200 });
        tx(c, +P.guess >= 0 ? `Таны хариу: ${SCL[+P.guess][0].split(" (")[0]}` : "Таны хариу: —", 800, 476, { s: 14, c: "#9a3412", max: 200 }); }
    });
  }
  function rec() {
    const q = pit(st.cur[0], st.cur[1]); if (!q) { X.note("Хил дотор цэг сонгоно уу", true); return; }
    if (st.pits.some((p) => hav(p, st.cur) < 15)) { X.note("Энэ цэгт аль хэдийн зүсэлт бүртгэсэн — өөр газар сонгоно уу", true); return; }
    st.pits.push(st.cur.slice()); if (st.pits.length > 30) st.pits.shift();
    X.row([st.pits.length, q.a, nf(q.z, 0), nf(q.t, 1), nf(q.pY, 0), SCL[q.s][0].split(" (")[0], nf(q.hu, 1), nf(q.A, 0), nf(q.ph, 1), PERM[q.pf][0]]);
    X.plot(0, Math.round(q.pY), +q.hu.toFixed(2)); const cls = new Set(st.pits.map((p) => pit(p[0], p[1])?.s));
    if (st.pits.length >= 6 && cls.size >= 5) X.step(2); if (st.pits.length >= 5) X.step(3); paintMap(); drawBoard();
    X.note(`Бүртгэв: ${SCL[q.s][0].split(" (")[0]}, ялзмаг ${nf(q.hu, 1)} %`);
  }
  function score() {
    const Q = st.pits.map((p) => pit(p[0], p[1])).filter(Boolean), cls = new Set(Q.map((q) => q.s)), f = fit(), pf = Q.some((q) => q.pf >= 2);
    const c1 = Q.length >= 6, c2 = cls.size >= 5, c3 = !!(st.lay[0] && st.lay[1]) && pf, c4 = f.n >= 5 && f.b > 0 && f.r2 >= 0.4, c5 = +P.guess === unk.s, c6 = +P.big === big;
    const sc = (c1 ? 15 : 0) + (c2 ? 20 : 0) + (c3 ? 10 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${Q.length} зүсэлт бүртгэсэн (≥ 6, 15)<br>${ok(c2)} ${cls.size} хөрсний бүс хамарсан (≥ 5, 20)` +
      `<br>${ok(c3)} Мөнх цэвдгийн зураглал харж, тасалдсан/тасралтгүй цэвдэгт зүсэлт гаргасан (10)` +
      `<br>${ok(c4)} Ялзмаг ~ хур: налалт ${nf(f.b * 100, 2)} %/100 мм, r² = ${nf(f.r2, 2)} (эерэг, r² ≥ 0.4, 20)` +
      `<br>${ok(c5)} Үл мэдэгдэх дээж = <b>${SCL[unk.s][0]}</b> (20)<br>${ok(c6)} Хамгийн их талбайтай: ${SCL[big][0]} — ${nf(share[big], 1)} % (15)` +
      `<br>Лавлах (ойролцоо): хар шороонд ялзмаг 6–10 %, хүрэнд 2–4 %, цайвар хүрэнд 1–1.5 %, говийн борт &lt; 1 %; хойноос урагш хур багасах тусам ялзмаг буурч, ` +
      `карбонатын давхрага гадаргад ойртоно. Мөнх цэвдэг нутгийн ≈ 60 гаруй %-д (бүх хэлбэр) тархсан; загварт ${nf(pshare[1] + pshare[2] + pshare[3], 0)} %.`);
    X.step(5);
  }
  return {
    title: "Монгол орны хөрс: хөрсний бүс, мөнх цэвдэг, хөрсний зүсэлт",
    goal: "Монгол орны <b>хөрсний бүс</b>ийг (өндөр уулын, уулын ойн, хар шороо, хүрэн, цайвар хүрэн, говийн бор) байгалийн бүс ба өндрөөр зураглаж, " +
      "<b>хөрсний зүсэлт</b> гарган давхрага, ялзмаг, pH, карбонатын гүнийг хэмжих; ялзмаг ба хур тунадасны хамаарлыг тогтоож, <b>мөнх цэвдгийн</b> тархалтыг харьцуулах.",
    kit: ["Монгол орны 3D рельефийн загвар (бүдүүвч)", "Хөрсний монолит (3D зүсэлт), 10 см-ийн хуваарьтай шугам", "Хүрз, хөрсний өнгөний хүснэгт (Манселл — бүдүүвч)",
      "pH ба ялзмагийн шинжилгээний үр дүн (сургалтын)", "Мөнх цэвдгийн бүдүүвч зураг (жилийн дундаж температураар)"],
    theory: "Хөрс үүсэлд уур амьсгал, ургамал, эх чулуулаг, гадаргын хэлбэр, цаг хугацаа нөлөөлнө. Монголд хойноос урагш <b>өргөргийн бүсчлэл</b> (хар шороо → хүрэн → " +
      "цайвар хүрэн → говийн бор), ууланд <b>өндрийн бүслүүр</b> (уулын ойн → уулын нуга, тундр) илэрнэ. Хур багасах тусам ургамлын биомасс, ялзмаг буурч, угаагдал " +
      "сулрах тул карбонатын (CaCO₃) давхрага гадаргад ойртож, pH өснө. <b>Мөнх цэвдэг</b> — 2-оос доошгүй жил 0 °C-аас доош байх хөрс, чулуулаг; жилийн дундаж " +
      "агаарын T &lt; −3 °C бол тасралтгүй, −3…−1.5 тасалдсан, −1.5…0 арлын (загварын босго).<br>Зураг, тоо — ойролцоо, сургалтын загвар (D.MN.zones + өндөр + станцын IDW).",
    safety: "Хөрсний зүсэлт ухахдаа 1.2 м-ээс гүн нүхний ханыг бэхэл, нүхэнд ганцаараа бүү ор. Газар доорх кабель, шугам хоолой байж болзошгүй газарт ухахаас өмнө " +
      "шалга. Хүрз, хутгыг зөв барьж, ажлын дараа нүхийг буцааж булж, ширгийг сэргээ (бэлчээр, мал хамгаална).",
    steps: ["Зураглалаас хөрсний бүс ба мөнх цэвдгийн давхаргыг харна.", "Рельеф дээр дарж хөрсний зүсэлт (монолит) гаргаж давхрага, ялзмаг, pH-г уншина.",
      "5-аас доошгүй хөрсний бүсэд 6+ зүсэлт «Зүсэлт бүртгэх».", "Ялзмаг ~ жилийн хур тунадасны хамаарлыг (налалт, r²) графикаар тогтооно.",
      "Үл мэдэгдэх дээжийг давхрагын шинжээр таньж, хамгийн их талбайтай хөрсийг сонгоно.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "lay", n: "Зураглал", opts: Object.keys(LAY).map((q) => [q, LAY[q]]), v: "zone" },
      { k: "guess", n: "Үл мэдэгдэх дээж бол …", opts: [[-1, "— (сонгоогүй)"]].concat(SCL.map((s, q) => [q, s[0]])), v: -1 },
      { k: "big", n: "Хамгийн их талбайтай хөрсний бүс", opts: [[-1, "— (сонгоогүй)"]].concat(SCL.map((s, q) => [q, s[0]])), v: -1 },
    ],
    actions: [{ k: "rec", n: "Зүсэлт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ дээж", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Жилийн хур P, мм", y: "Ялзмаг, %", type: "scatter", series: [{ n: "Зүсэлт", c: "#7c2d12" }] },
    cols: ["№", "Аймаг", "Өндөр, м", "T, °C", "P, мм", "Хөрс", "Ялзмаг, %", "A, см", "pH", "Цэвдэг"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.pits = []; st.cur = [102.77, 46.9]; st.lay = [0, 0, 0, 0]; X.clearRows(); X.plotClear(); X.result(null); mkUnk(); setPit(); paintMap(); drawBoard(); },
    onParam(k) { if (k === "lay") paintMap(); else { drawBoard(); X.step(4); } },
    onAction(k) {
      if (k === "rec") rec();
      else if (k === "new") { st.seed = seed0(); mkUnk(); X.setParam("guess", -1); setPit(); drawBoard(); X.note("Шинэ үл мэдэгдэх дээж (seed)"); }
      else if (k === "chk") score();
    },
    tick() {},
    read: () => { const q = pit(st.cur[0], st.cur[1]); return q ? [["Хөрс", SCL[q.s][0]], ["Аймаг", q.a], ["Өндөр", nf(q.z, 0), "м"], ["Жилийн T", nf(q.t, 1), "°C"],
      ["Жилийн хур", nf(q.pY, 0), "мм"], ["Ялзмаг (A)", nf(q.hu, 1), "%"], ["pH", nf(q.ph, 1)], ["Карбонатын гүн", q.ca ? nf(q.ca, 0) : "—", "см"], ["Мөнх цэвдэг", PERM[q.pf][0]],
      ["Бүртгэсэн зүсэлт", String(st.pits.length)]] : [["Бүртгэсэн зүсэлт", String(st.pits.length)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, pits: st.pits, cur: st.cur, lay: st.lay }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      const ll = (p) => Array.isArray(p) && p.length === 2 && MN.inside(num(p[0], 85, 122, 0), num(p[1], 40, 53, 0)) ? [num(p[0], 85, 122, 0), num(p[1], 40, 53, 0)] : null;
      st.pits = (Array.isArray(s.pits) ? s.pits.slice(-30) : []).map(ll).filter(Boolean); st.cur = ll(s.cur) || st.cur;
      st.lay = Array.isArray(s.lay) ? [0, 1, 2, 3].map((q) => (s.lay[q] ? 1 : 0)) : [0, 0, 0, 0];
      X.plotClear(); st.pits.forEach((p) => { const q = pit(p[0], p[1]); if (q) X.plot(0, Math.round(q.pY), +q.hu.toFixed(2)); });
      mkUnk(); setPit(); paintMap(); drawBoard();
    },
  };
};

/* ======================= veg — ургамлын бүс, өндрийн бүслүүр, талбайн бичиглэл ======================= */
// 1 м² талбайн дундаж (сургалтын): бүрхэц %, өндөр см, зүйл/м², биомасс г/м² (хуурай, газрын дээрх)
const VQ = [[62, 8, 18, 85], [82, 28, 15, 125], [74, 34, 24, 150], [55, 24, 15, 90], [26, 14, 8, 36], [9, 22, 3, 12]];
const VSP = [["хаг", "хөвд", "одой хус", "бадан", "уулын улаалзай", "дэрс-ботууль (уулын нугын өвс)"], ["шинэс", "хуш", "гацуур", "нэрс", "аньс", "ногоон хөвд"],
  ["шинэс", "хус", "улиас", "ерхөг", "хиаг", "өвслөг (нугын) өвс"], ["хялгана", "ерхөг", "агь", "хиаг", "хазаар өвс", "мангир"],
  ["бударгана", "таана", "хөмүүл", "говийн хялгана (ширэг)", "шарилж", "баглуур"], ["заг", "сухай", "тарна", "бударгана", "хармаг", "зээргэнэ"]];
// бүслүүр: 0 уулын тундр · 1 тайга (шинэс) · 2 ойт хээр · 3 уулын хээр · 4 цөлийн хээр · 5 цөл · 6 субальпийн бут (одой хус) · 7 мөнх цас, мөс · 8 уулын нуга-хээр
const BN = [["Уулын тундр", "#9fb0c4"], ["Тайга (шинэс)", "#2f5d34"], ["Ойт хээр", "#6b9a45"], ["Уулын хээр", "#c2b85a"], ["Цөлийн хээр", "#d8c27e"], ["Цөл", "#e8d6a8"],
  ["Субальпийн бут (одой хус)", "#6f8b6a"], ["Мөнх цас, мөс", "#f1f5f9"], ["Уулын нуга-хээр", "#9bb56a"]];
const BQ = [[60, 8, 17, 80], [80, 28, 14, 120], [74, 34, 24, 150], [52, 22, 15, 85], [25, 14, 8, 34], [8, 20, 3, 10], [70, 45, 16, 160], [0, 0, 0, 0], [72, 18, 22, 110]];
// уулын бүслүүр (ойролцоо, сургалтын): [дээд хил м, бүслүүр]; fl — хойд энгэрийн ойн дээд хил (0 = ойгүй)
const BELT = {
  hang: { n: "Хангай (Отгонтэнгэр)", pk: 6, foot: 1700, N: [[2000, 3], [2200, 2], [2550, 1], [2800, 6], [3250, 0], [9e3, 7]], S: [[2350, 3], [2850, 8], [3300, 0], [9e3, 7]], fl: 2550 },
  alt: { n: "Монгол Алтай (Мөнххайрхан)", pk: 1, foot: 1500, N: [[1900, 4], [2350, 3], [2650, 1], [2950, 8], [3400, 0], [9e3, 7]], S: [[2150, 4], [2750, 3], [3050, 8], [3500, 0], [9e3, 7]], fl: 2650 },
  galt: { n: "Говь-Алтай (Их Богд)", pk: 7, foot: 1300, N: [[1600, 5], [2150, 4], [2900, 3], [3450, 8], [9e3, 0]], S: [[1900, 5], [2450, 4], [3150, 3], [3650, 8], [9e3, 0]], fl: 0 },
  hen: { n: "Хэнтий (Асралт хайрхан)", pk: 9, foot: 1250, N: [[1450, 2], [2250, 1], [2520, 6], [9e3, 0]], S: [[1600, 3], [1900, 2], [2300, 1], [2560, 6], [9e3, 0]], fl: 2250 },
};
const beltAt = (L0, z) => { for (const [u, b] of L0) if (z <= u) return b; return L0[L0.length - 1][1]; };
M.veg = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnc: SGGeoData алга");
  const MN = D.MN, C = cc(D), P = X.p, st = { seed: seed0(), qd: [], tr: [], cur: [101.45, 47.47], seen: 0 };
  const S = scene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж 1 м² талбайн бичиглэл хийнэ" }), BD = board(X, K, G, "Ургамлын бүслүүр — дарж томоор харах"), ov = ovl(X, K);
  /* 3D ургамал: бүс бүрт тохирох загвар (InstancedMesh) */
  const lowF = G.low ? 0.5 : 1, KIND = [["grass", 45, 0.08, 0.3], ["larch", 170, 0.13, 0], ["birch", 90, 0.11, 0], ["grass", 120, 0.09, 0.15], ["shrub", 90, 0.08, 0.35], ["saxaul", 60, 0.09, 0.5]];
  const RT = rx(4711), cls = KIND.map((_, s) => { const a = []; for (let k = 0; k < C.N; k++) if (C.inm[k] && C.sk[k] === s) a.push(k); return a; });
  KIND.forEach(([kind, n0, sc, tint], s) => { const n = Math.round(n0 * lowF), T3 = G.trees(n, { kind, scale: sc, shadow: false }), L0 = cls[s]; if (!L0.length) return;
    for (let q = 0; q < n; q++) { const k = L0[Math.floor(RT() * L0.length)], lo = C.lon[k] + (RT() - 0.5) * 0.33, la = C.lat[k] + (RT() - 0.5) * 0.23; if (!MN.inside(lo, la)) { T3.hide(q); continue; }
      const p = S.w(lo, la, 0); T3.set(q, p.x, p.y, p.z, 0.7 + 0.6 * RT(), tint + (RT() - 0.5) * 0.3); } });
  const frame = K.sculpt("gmnc-quad", (s) => { for (const [x, z, r] of [[0, -0.09, 0], [0, 0.09, 0], [-0.09, 0, 1], [0.09, 0, 1]]) s.box(r ? 0.012 : 0.19, 0.012, r ? 0.19 : 0.012, x, 0.005, z, "#f97316");
    s.cyl(0.006, 0.006, 0.25, 0.09, 0, 0.09, "#475569"); }), curM = S.T.mark(0, 0, "#f97316", 0.9); S.T.g.add(frame);
  const pkM = S.T.mark(0, 0, "#7c3aed", 1.4), lbl = X.label("", [0, 0, 0], { cls: "hot" }), plb = X.label("", [0, 0, 0]);
  let unk = null;
  function mkUnk() { const R = rx(hash(st.seed, 3)), s = R.int(0, 5), q = VQ[s]; unk = { s, sp: R.shuffle(VSP[s].slice()).slice(0, 4), cov: Math.round(q[0] * (0.85 + 0.3 * R())),
    h: Math.round(q[1] * (0.8 + 0.4 * R())), n: Math.max(1, Math.round(q[2] * (0.8 + 0.4 * R()))), bm: Math.round(q[3] * (0.8 + 0.4 * R())) }; }
  function quad(lon, lat) {
    const k = cellOf(C, lon, lat); if (k < 0) return null; const s = C.sk[k], q = VQ[s], R = rx(hash(st.seed, Math.round(lon * 40) + 9000, Math.round(lat * 40))), f = clamp(C.pY[k] / 260, 0.5, 1.6);
    const e = MN.elev(lon, lat), z = Number.isFinite(e) ? e : C.z[k];
    return { k, s, z, cov: clamp(Math.round(q[0] * (0.8 + 0.25 * f) * (0.9 + 0.2 * R())), 1, 100), h: Math.round(q[1] * (0.8 + 0.4 * R())), n: Math.max(1, Math.round(q[2] * (0.75 + 0.3 * f) * (0.9 + 0.2 * R()))),
      bm: Math.round(q[3] * (0.7 + 0.35 * f) * (0.9 + 0.2 * R())), sp: R.shuffle(VSP[s].slice()).slice(0, 3), a: MN.aimagAt(lon, lat)?.name || "—" };
  }
  function trq(mk, sl, z) { const Bt = BELT[mk], b = beltAt(Bt[sl], z), q = BQ[b], R = rx(hash(st.seed, 77, Math.round(z), sl === "N" ? 1 : 2));
    return { b, cov: b === 7 ? 0 : clamp(Math.round(q[0] * (0.88 + 0.24 * R())), 0, 100), n: b === 7 ? 0 : Math.max(1, Math.round(q[2] * (0.85 + 0.3 * R()))), bm: b === 7 ? 0 : Math.round(q[3] * (0.85 + 0.3 * R())) }; }
  function onPick(lon, lat) { st.cur = [+lon.toFixed(3), +lat.toFixed(3)]; setCur(); X.step(0); }
  function setCur() { const q = quad(st.cur[0], st.cur[1]); if (!q) return; const [i, j] = S.ij(st.cur[0], st.cur[1]); S.T.place(curM, i, j); S.T.place(frame, i, j);
    const p = S.T.c2w(i, j, 0.5); lbl.pos = [p.x, p.y, p.z]; lbl.set(`${VCL[q.s][0]} · бүрхэц ${q.cov} %`); }
  function setMtn() { const Bt = BELT[P.mtn] || BELT.hang, pk = MN.peaks[Bt.pk], [i, j] = S.ij(pk.at[0], pk.at[1]); S.T.place(pkM, i, j);
    const p = S.T.c2w(i, j, 0.62); plb.pos = [p.x, p.y, p.z]; plb.set(`${pk.name.split(" (")[0]} ${nfK(pk.h)} м`); }
  const LAY = { veg: "Ургамлын бүс", t7: "7-р сарын T, °C", pY: "Жилийн хур, мм" };
  function paintMap() {
    S.paint(() => { if (P.lay === "veg") S.cats(C, (k) => C.sk[k], VCL.map((q) => q[1])); else if (P.lay === "t7") S.raster(C, C.t7, "temp", 4, 24); else S.raster(C, C.pY, "prec", 40, 420); },
      { top: (c, M) => { st.qd.forEach((p) => M.pt(p, 6 * S.k, "#f97316", "#111827")); M.pt(st.cur, 8 * S.k, "#ef4444", "#ffffff");
        for (const b of Object.values(BELT)) { const pk = MN.peaks[b.pk]; M.pt(pk.at, 7 * S.k, "#7c3aed", "#ffffff"); } } });
    if (P.lay === "veg") ovSw(ov, K, LAY.veg, VCL.map((q) => [q[0].split(" (")[0], q[1]])); else ovBar(ov, LAY[P.lay], P.lay === "t7" ? "temp" : "prec", P.lay === "t7" ? 4 : 40, P.lay === "t7" ? 24 : 420);
  }
  function drawBoard() {
    const Bt = BELT[P.mtn] || BELT.hang, pk = MN.peaks[Bt.pk], top = pk.h, q = quad(st.cur[0], st.cur[1]);
    BD.draw(`Өндрийн бүслүүр: ${Bt.n}`, (c) => {
      const x0 = 40, x1 = 640, y0 = 500, yT = 80, zy = (z) => y0 - (z - 1000) / (top + 200 - 1000) * (y0 - yT), cx = (x0 + x1) / 2;
      const prof = (u) => Bt.foot + (top - Bt.foot) * Math.pow(1 - Math.abs(u), 1.35);   // u −1 (өмнөд) … 1 (хойд)
      for (let s0 = 0; s0 < 2; s0++) { const L0 = s0 ? Bt.N : Bt.S, sg = s0 ? 1 : -1;   // зүүн тал = өмнөд, баруун = хойд
        for (let q2 = 0; q2 < 120; q2++) { const u = sg * q2 / 120, u2 = sg * (q2 + 1) / 120, z = prof((u + u2) / 2), b = beltAt(L0, z);
          const xa = cx + u * (x1 - x0) / 2, xb = cx + u2 * (x1 - x0) / 2; c.fillStyle = BN[b][1]; c.beginPath(); c.moveTo(xa, y0); c.lineTo(xa, zy(prof(u))); c.lineTo(xb, zy(prof(u2))); c.lineTo(xb, y0); c.fill(); } }
      c.strokeStyle = "#1f2937"; c.lineWidth = 2; c.beginPath(); for (let q2 = 0; q2 <= 240; q2++) { const u = -1 + q2 / 120, x = cx + u * (x1 - x0) / 2, y = zy(prof(u)); if (q2) c.lineTo(x, y); else c.moveTo(x, y);
        } c.stroke();
      c.fillStyle = "#334155"; c.font = FNT(12, 600); c.textAlign = "right"; c.textBaseline = "middle"; for (let z = 1000; z <= top + 100; z += 500) { const y = zy(z); c.fillRect(x0 - 8, y, 6, 1); c.fillText(String(z),
        x0 - 10, y); }
      tx(c, "Өмнөд энгэр", x0 + 6, y0 + 22, { s: 15, c: "#9a3412" }); tx(c, "Хойд энгэр", x1 - 6, y0 + 22, { s: 15, c: "#1e3a8a", a: "right" }); tx(c, `${pk.name.split(" (")[0]} ${nfK(top)} м`, cx, zy(top) - 14,
        { s: 14, a: "center", c: "#0f172a" });
      for (const r of st.tr.filter((t) => t[0] === P.mtn)) { const sg = r[1] === "N" ? 1 : -1, z = r[2], u = sg * (1 - Math.pow(clamp((z - Bt.foot) / (top - Bt.foot), 0, 1), 1 / 1.35));
        c.fillStyle = "#dc2626"; c.beginPath(); c.arc(cx + u * (x1 - x0) / 2, zy(z), 4, 0, 6.29); c.fill(); }
      if (+P.fl > 0) { const y = zy(+P.fl); c.strokeStyle = "#7c3aed"; c.setLineDash([8, 5]); c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.setLineDash([]);
        tx(c, `Таны ойн дээд хил ${nfK(+P.fl)} м`, x1 - 4, y - 12, { s: 13, a: "right", c: "#5b21b6" }); }
      const used = [...new Set(Bt.N.concat(Bt.S).map((q2) => q2[1]))]; used.forEach((b, r) => { c.fillStyle = BN[b][1]; c.fillRect(664, 62 + r * 26, 18, 18); c.strokeStyle = "#94a3b8"; c.strokeRect(664.5,
        62.5 + r * 26, 17, 17);
        tx(c, BN[b][0], 690, 71 + r * 26, { s: 14, w: 600, c: "#334155", max: 320 }); });
      box(c, 656, 300, 352, 120, "#f1f5f9"); if (q) { tx(c, `Талбай: ${q.a}, ${nfK(q.z)} м — ${VCL[q.s][0]}`, 668, 320, { s: 14, c: "#0f172a", max: 330 });
        tx(c, `Бүрхэц ${q.cov} % · өндөр ${q.h} см · ${q.n} зүйл/м² · ${q.bm} г/м²`, 668, 346, { s: 14, w: 600, c: "#334155", max: 330 });
        tx(c, `Жишээ: ${q.sp.join(", ")}`, 668, 372, { s: 13, w: 600, c: "#15803d", max: 330 }); tx(c, "1 м² хүрээ — 3D-д улбар шар", 668, 398, { s: 12, w: 600, c: "#64748b", max: 330 }); }
      box(c, 656, 428, 352, 104, "#fff7ed"); tx(c, "Үл мэдэгдэх бичиглэл (seed)", 668, 448, { s: 15, c: "#9a3412", max: 330 });
      if (unk) { tx(c, `${unk.sp.join(", ")}`, 668, 474, { s: 13, w: 600, c: "#0f172a", max: 330 }); tx(c, `Бүрхэц ${unk.cov} % · ${unk.n} зүйл/м² · ${unk.bm} г/м²`, 668, 498, { s: 13, w: 600, c: "#334155", max: 330 });
        tx(c, +P.guess >= 0 ? `Таны хариу: ${VCL[+P.guess][0]}` : "Таны хариу: —", 668, 520, { s: 13, c: "#9a3412", max: 330 }); }
    });
  }
  function rec() {
    const q = quad(st.cur[0], st.cur[1]); if (!q) { X.note("Хил дотор цэг сонгоно уу", true); return; }
    if (st.qd.some((p) => hav(p, st.cur) < 15)) { X.note("Энэ цэгт бичиглэл хийсэн — өөр газар сонгоно уу", true); return; }
    st.qd.push(st.cur.slice()); if (st.qd.length > 30) st.qd.shift();
    X.row(["Талбай", q.a, nfK(q.z), VCL[q.s][0], q.cov, q.h, q.n, q.bm]); const n = new Set(st.qd.map((p) => quad(p[0], p[1])?.s)).size; if (st.qd.length >= 5 && n >= 4) X.step(1);
    paintMap(); drawBoard(); X.note(`Бичиглэл: ${VCL[q.s][0]} — ${q.sp.join(", ")}`);
  }
  function transect() {
    const mk = P.mtn, sl = P.asp === "S" ? "S" : "N", Bt = BELT[mk], top = MN.peaks[Bt.pk].h; if (st.tr.some((t) => t[0] === mk && t[1] === sl)) { X.note("Энэ энгэрийн трансектыг хийсэн", true); return; }
    for (let z = Bt.foot; z <= top; z += 200) { const q = trq(mk, sl, z); st.tr.push([mk, sl, z]); X.row([`Трансект (${sl === "N" ? "хойд" : "өмнөд"})`, Bt.n.split(" (")[0], nfK(z), BN[q.b][0], q.cov, "—", q.n, q.bm]);
      X.plot(sl === "N" ? 0 : 1, z, q.cov); }
    if (st.tr.length > 80) st.tr = st.tr.slice(-80);
    const both = Object.keys(BELT).some((m) => st.tr.some((t) => t[0] === m && t[1] === "N") && st.tr.some((t) => t[0] === m && t[1] === "S")); if (both) X.step(2);
    drawBoard(); X.note(`${Bt.n}: ${sl === "N" ? "хойд" : "өмнөд"} энгэрийн трансект — ${Math.floor((top - Bt.foot) / 200) + 1} талбай`);
  }
  function score() {
    const Q = st.qd.map((p) => quad(p[0], p[1])).filter(Boolean), cl = new Set(Q.map((q) => q.s)), Bt = BELT[P.mtn] || BELT.hang;
    const both = Object.keys(BELT).filter((m) => st.tr.some((t) => t[0] === m && t[1] === "N") && st.tr.some((t) => t[0] === m && t[1] === "S"));
    const c1 = Q.length >= 5 && cl.size >= 4, c2 = both.length > 0, c3 = Bt.fl > 0 && Math.abs(+P.fl - Bt.fl) <= 150, c4 = +P.guess === unk.s, c5 = P.side === "N";
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${Q.length} талбай, ${cl.size} бүс (≥ 5 ба ≥ 4, 20)` +
      `<br>${ok(c2)} Нэг уулын хойд ба өмнөд энгэрийн трансект (${both.length ? both.map((m) => BELT[m].n).join(", ") : "—"}, 20)` +
      `<br>${ok(c3)} ${Bt.n}: ойн дээд хил ${Bt.fl ? nfK(Bt.fl) + " м" : "— (ойгүй)"}, таны тооцоо ${nfK(+P.fl)} м (±150, 20)` +
      `<br>${ok(c4)} Үл мэдэгдэх бичиглэл = <b>${VCL[unk.s][0]}</b> (20)<br>${ok(c5)} Ой хойд энгэрт ургадаг (сүүдэртэй, чийг ууршилт бага, цэвдэгтэй) (20)` +
      "<br>Лавлах (ойролцоо): Хангайн хойд энгэрт шинэсэн ой ≈ 2 000–2 500 м, Хэнтийд ≈ 1 400–2 300 м; өмнөд энгэр нарны цацраг их, хуурай тул хээр 2 300 м хүртэл. " +
      "Говь-Алтайд ой бараг байхгүй — цөл → цөлийн хээр → уулын хээр → уулын нуга.");
    X.step(5);
  }
  return {
    title: "Монгол орны ургамалжилт: ургамлын бүс ба уулын өндрийн бүслүүр",
    goal: "Монгол орны <b>ургамлын бүс</b>ийг (өндөр уул, тайга, ойт хээр, хээр, цөлийн хээр, цөл) 3D загвар, 1 м² талбайн бичиглэлээр судалж, Хангай, Алтай, " +
      "Хэнтийн <b>өндрийн бүслүүр</b>ийг хойд, өмнөд энгэрийн трансектээр харьцуулан <b>ойн дээд хил</b> ба энгэрийн ялгааг тогтоох.",
    kit: ["Монгол орны 3D рельеф, бүсийн ургамал (мод, бут, өвс)", "1 × 1 м талбайн хүрээ, шугам, хайч, жин", "GPS, өндөр хэмжигч", "Ургамал тодорхойлох гарын авлага (бүдүүвч)",
      "Өндрийн бүслүүрийн профиль самбар"],
    theory: "Ургамлын бүсчлэл нь дулаан (7-р сарын T) ба чийг (жилийн хур)-ийн харьцаагаар тодорхойлогдоно: хойд хэсэгт тайга, ойт хээр; дунд хэсэгт хээр; урагш " +
      "цөлийн хээр, цөл. Ууланд 100 м өгсөх тутам T ≈ 0.6 °C буурч, хур нэмэгддэг тул <b>өндрийн бүслүүр</b> үүснэ. Монголд ой голчлон <b>хойд энгэрт</b> ургадаг " +
      "(нарны цацраг бага, ууршилт сул, мөнх цэвдэг чийг хадгална), өмнөд энгэрт хээр. <b>Проекцийн бүрхэц</b> — ургамлын сүүдрийн талбайн хувь; <b>биомасс</b> — " +
      "1 м²-ээс хадсан хуурай жин.<br>Бүслүүрийн хил, талбайн тоо — ойролцоо, сургалтын утга.",
    safety: "Уулын трансектэд цаг агаарын мэдээг урьдчилан шалгаж, багаар явж, өндөрт гэнэт хүйтэрч болох тул дулаан хувцас ав. Өвс хадах хайчийг хаалттай авч яв; " +
      "хортой ургамал (хорт хорхойт өвс г.м.) танихгүй бол гараар бүү ул. Ховор ургамлыг бүү түүнэ.",
    steps: ["Ургамлын бүсийн зураг ба 3D ургамлыг ажиглаж, рельеф дээр цэг сонгоно.", "4-өөс доошгүй бүсэд 5+ талбайн бичиглэл «Талбай бичих».",
      "Уул, энгэрээ сонгож «Трансект» — хойд ба өмнөд энгэрээр.", "Ойн дээд хилийг тогтоож, ой аль энгэрт ургадгийг тайлбарлана.", "Үл мэдэгдэх бичиглэлийг бүсээр нь таньна.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "lay", n: "Зураглал", opts: Object.keys(LAY).map((q) => [q, LAY[q]]), v: "veg" },
      { k: "mtn", n: "Уул", opts: Object.keys(BELT).map((q) => [q, BELT[q].n]), v: "hang" },
      { k: "asp", n: "Трансектын энгэр", opts: [["N", "Хойд энгэр"], ["S", "Өмнөд энгэр"]], v: "N" },
      { k: "fl", n: "Ойн дээд хил (таны тооцоо)", u: "м", min: 1200, max: 3400, step: 50, v: 1800 },
      { k: "side", n: "Ой аль энгэрт ургадаг вэ", opts: [["none", "— (сонгоогүй)"], ["N", "Хойд энгэр"], ["S", "Өмнөд энгэр"], ["B", "Хоёр энгэрт адил"]], v: "none" },
      { k: "guess", n: "Үл мэдэгдэх бичиглэл бол …", opts: [[-1, "— (сонгоогүй)"]].concat(VCL.map((s, q) => [q, s[0]])), v: -1 },
    ],
    actions: [{ k: "rec", n: "Талбай бичих", icon: "rec", pri: true }, { k: "tr", n: "Трансект", icon: "play" }, { k: "new", n: "Шинэ бичиглэл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Өндөр, м", y: "Бүрхэц, %", type: "both", series: [{ n: "Хойд энгэр", c: "#1d4ed8" }, { n: "Өмнөд энгэр", c: "#ea580c" }] },
    cols: ["Төрөл", "Байршил", "Өндөр, м", "Бүс / бүслүүр", "Бүрхэц, %", "Өндөр, см", "Зүйл/м²", "Биомасс, г/м²"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.qd = []; st.tr = []; st.cur = [101.45, 47.47]; X.clearRows(); X.plotClear(); X.result(null); mkUnk(); setCur(); setMtn(); paintMap(); drawBoard(); },
    onParam(k) {
      if (k === "lay") { paintMap(); X.step(0); } else if (k === "mtn") { setMtn(); drawBoard(); } else if (k === "fl" || k === "side") { drawBoard(); X.step(3); }
      else if (k === "guess") { drawBoard(); X.step(4); } else drawBoard();
    },
    onAction(k) {
      if (k === "rec") rec(); else if (k === "tr") transect();
      else if (k === "new") { st.seed = seed0(); mkUnk(); X.setParam("guess", -1); drawBoard(); X.note("Шинэ үл мэдэгдэх бичиглэл (seed)"); }
      else if (k === "chk") score();
    },
    tick() {},
    read: () => { const q = quad(st.cur[0], st.cur[1]), Bt = BELT[P.mtn] || BELT.hang; return (q ? [["Бүс", VCL[q.s][0]], ["Өндөр", nfK(q.z), "м"], ["Бүрхэц", String(q.cov), "%"],
      ["Зүйлийн тоо", String(q.n), "/м²"], ["Биомасс", String(q.bm), "г/м²"]] : []).concat([["Уул", Bt.n], ["Бичиглэл", String(st.qd.length)], ["Трансектын талбай", String(st.tr.length)]]); },
    busy: () => false,
    snap: () => pack({ seed: st.seed, qd: st.qd, tr: st.tr, cur: st.cur }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      const ll = (p) => Array.isArray(p) && p.length === 2 && MN.inside(num(p[0], 85, 122, 0), num(p[1], 40, 53, 0)) ? [num(p[0], 85, 122, 0), num(p[1], 40, 53, 0)] : null;
      st.qd = (Array.isArray(s.qd) ? s.qd.slice(-30) : []).map(ll).filter(Boolean); st.cur = ll(s.cur) || st.cur;
      st.tr = (Array.isArray(s.tr) ? s.tr.slice(-80) : []).filter((t) => Array.isArray(t) && BELT[t[0]] && (t[1] === "N" || t[1] === "S")).map((t) => [t[0], t[1], num(t[2], 0, 5000, 2000)]);
      X.plotClear(); st.tr.forEach((t) => X.plot(t[1] === "N" ? 0 : 1, t[2], trq(t[0], t[1], t[2]).cov));
      mkUnk(); setCur(); setMtn(); paintMap(); drawBoard();
    },
  };
};

/* ======================= past — бэлчээрийн ургац, даац, ачаалал, улирлын бэлчээр, отор ======================= */
const SHU = [["Тэмээ", 5], ["Адуу", 7], ["Үхэр", 6], ["Хонь", 1], ["Ямаа", 0.9]];   // хонин толгойд шилжүүлэх коэффициент
const HERD = { "говь": [0.04, 0.06, 0.03, 0.35, 0.52], "баруун": [0.01, 0.06, 0.07, 0.42, 0.44], "хангай": [0.003, 0.09, 0.11, 0.45, 0.347], "төв": [0.002, 0.1, 0.12, 0.48, 0.298],
  "зүүн": [0.005, 0.13, 0.15, 0.52, 0.195] };
const LF = { "төв": 1.75, "хангай": 1.5, "баруун": 1.15, "зүүн": 0.62, "говь": 1.05 };   // ачааллын бүсийн хүчин зүйл (сургалтын)
const SEAS = [["sum", "Зуслан (6–8-р сар)", 1, "#16a34a"], ["aut", "Намаржаа (9–10-р сар)", 0.85, "#ca8a04"], ["win", "Өвөлжөө (11–2-р сар)", 0.6, "#2563eb"], ["spr", "Хаваржаа (3–5-р сар)", 0.42, "#9333ea"]];
const YRT = [["norm", "Хэвийн жил", 1], ["drought", "Гантай жил", 0.55], ["good", "Ургац сайтай жил", 1.18]];
const DEGR = (r) => (r < 0.7 ? ["Хэвийн", "#16a34a"] : r < 1 ? ["Ачаалал өндөр", "#ca8a04"] : r < 1.5 ? ["Дунд зэрэг доройтол", "#ea580c"] : ["Хүчтэй доройтол", "#b91c1c"]);
const KU = 0.5, INT = 1.5;   // ашиглалтын коэффициент, 1 хонин толгойн хоногийн хэрэгцээ (кг хуурай бодис)
// аймгийн бэлчээр: талбай (мян. га), жинхэнэ ургац (кг/га), даац (мян. х.т.), мал (мян. х.т., толгой)
function pastAimag(C, D) {
  if (C.PA) return C.PA; const A = AIM(D);
  C.PA = A.map((a, q) => { let s = 0, w = 0, tot = 0;
    for (let k = 0; k < C.N; k++) { if (C.ai[k] !== q) continue; const h = C.ar[k] * 100, sh = C.sk[k] === 1 ? 0.3 : 0.82; s += C.yl[k] * h * sh; w += h * sh; tot += h; }
    const Y = w ? s / w : 300, pa = a.area * 100 * (tot ? w / tot : 0.8);   // мян. га
    const cap = Y * KU * pa * 1000 / (INT * 365) / 1000, R = rx(hash(2023, q)), ls = cap * (LF[a.region] || 1) * (0.9 + 0.2 * R());
    const hs = HERD[a.region] || HERD["хангай"], per = sum(hs.map((f, i) => f * SHU[i][1]));
    return { a, q, Y, pa, cap, ls, heads: hs.map((f) => ls / per * f) }; });
  return C.PA;
}
M.past = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnc: SGGeoData алга");
  const MN = D.MN, C = cc(D), P = X.p, A = AIM(D), PA = pastAimag(C, D), st = { seed: seed0(), qd: [], cur: null, seen: [0, 0, 0, 0] };   // qd: [lon, lat, улирал]
  const S = scene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж 1 м² бэлчээрийн ургац хадаж жигнэнэ" }), BD = board(X, K, G, "Бэлчээрийн даац — дарж томоор харах"), ov = ovl(X, K);
  const yt = () => { const R = rx(hash(st.seed, 5)), u = R(); return u < 0.45 ? 0 : u < 0.8 ? 1 : 2; };
  const gers = [0, 1, 2, 3, 4].map(() => { const m = K.sculpt("gmnc-ger", ger); m.scale.setScalar(1.25); S.T.g.add(m); return m; }), camp = [];
  const NS = G.low ? 50 : 90, flock = K.inst(K.ballGeo(), NS, { r: 0.8 }), RF = rx(808);
  const sOff = Array.from({ length: NS }, () => [(RF() - 0.5) * 0.7, (RF() - 0.5) * 0.45, RF() < 0.78 ? "#f8fafc" : RF() < 0.5 ? "#78350f" : "#1c1917"]);
  const arw = G.arrow([0, -9, 0], [0, -9, 0.1], "#dc2626", 0.045), qm = S.T.mark(0, 0, "#16a34a", 0.9), lbl = X.label("", [0, 0, 0], { cls: "hot" }), olb = X.label("", [0, 0, 0]);
  const CAMP = [[0.75, 0.8], [1.05, -0.4], [-0.55, -0.7], [-0.95, 0.3]], YCM = rampF(["#92400e", "#d97706", "#facc15", "#a3e635", "#16a34a", "#14532d"], 0, 8);   // зуслан, намаржаа, өвөлжөө, хаваржаа — төвөөс (°)
  for (let q = 0; q < 4; q++) camp.push(X.label(SEAS[q][1].split(" (")[0], [0, 0, 0]));
  const aOf = () => PA[clamp(+P.aim, 0, A.length - 1)];
  function bm(lon, lat, sea) { const k = cellOf(C, lon, lat); if (k < 0) return null; const R = rx(hash(st.seed, Math.round(lon * 40) + 9000, Math.round(lat * 40), sea));
    const f = SEAS[sea][2] * YRT[yt()][2], g = Math.max(1, C.yl[k] / 10 * f * Math.exp(0.25 * R.g() - 0.03)); return { k, g: Math.round(g * 10) / 10, q: C.ai[k] }; }
  function onPick(lon, lat) { const k = cellOf(C, lon, lat); if (k < 0 || C.ai[k] < 0 || C.ai[k] >= A.length) { X.note("Аймгийн бэлчээр дээр дарна уу (Улаанбаатарыг оруулаагүй)", true); return;
    } st.cur = [+lon.toFixed(3), +lat.toFixed(3)]; if (C.ai[k] !== +P.aim) X.setParam("aim", C.ai[k]); setScene(); paintMap(); drawBoard(); }
  // аймгийн хэмжсэн ургац (зуны хадлангаас) → даац, ачаалал
  function meas(q) { const L0 = st.qd.filter((r) => r[3] === q && r[2] === 0); if (L0.length < 3) return null; const g = avg(L0.map((r) => r[4])), Y = g * 10, p = PA[q];
    const cap = Y * KU * p.pa * 1000 / (INT * 365) / 1000; return { n: L0.length, g, Y, cap, load: p.ls / cap }; }
  function trueLoad(q, cut = 0) { const p = PA[q]; return p.ls * (1 - cut / 100) / (p.cap * YRT[yt()][2]); }
  function setScene() {
    const p = aOf(), c0 = p.a.at, put = (m, lo, la) => { const [i, j] = S.ij(lo, la); S.T.place(m, i, j); };
    const sea = clamp(+P.sea, 0, 3), cp = CAMP.map(([dx, dy]) => { let f = 1; while (f > 0.2 && !MN.inside(c0[0] + dx * f, c0[1] + dy * f)) f *= 0.6; return [dx * f, dy * f]; });
    put(gers[0], c0[0], c0[1]); cp.forEach(([dx, dy], q) => { put(gers[q + 1], c0[0] + dx, c0[1] + dy); const w = S.w(c0[0] + dx, c0[1] + dy, 0.22); camp[q].pos = [w.x, w.y, w.z]; camp[q].show(q === sea); });
    const [dx, dy] = cp[sea];
    for (let q = 0; q < NS; q++) { const lo = c0[0] + dx + sOff[q][0] * 0.5, la = c0[1] + dy + sOff[q][1] * 0.5, w = S.w(lo, la, 0); flock.set(q, w.x, w.y + 0.012, w.z, 0.018, 0.014, 0.024); flock.color(q, sOff[q][2]); }
    const w0 = S.w(c0[0], c0[1], 0.42); lbl.pos = [w0.x, w0.y, w0.z]; const m = meas(p.q); lbl.set(`${p.a.name}: ${m ? "ачаалал " + nf(m.load * 100, 0) + " %" : "хэмжээгүй"}`);
    const o = PA[clamp(+P.otor, -1, A.length - 1)]; if (o && o.q !== p.q) { arw.g.visible = true; arw.set(S.w(c0[0], c0[1], 0.15), S.w(o.a.at[0], o.a.at[1], 0.15)); const w1 = S.w(o.a.at[0], o.a.at[1], 0.35);
      olb.pos = [w1.x, w1.y, w1.z]; olb.set(`Отор → ${o.a.name}`); olb.show(true); } else { arw.g.visible = false; olb.show(false); }
    if (st.cur) { const [i, j] = S.ij(st.cur[0], st.cur[1]); S.T.place(qm, i, j); qm.visible = true; } else qm.visible = false;
  }
  const LAY = { yl: "Бэлчээрийн ургац (зун, хэвийн жил), ц/га", load: "Ачаалал (хэмжсэн аймаг), %" };
  function paintMap() {
    const sel = aOf();
    S.paint(() => { if (P.lay === "yl") S.M.raster(cgrid(C, C.yl.map((v) => v / 100)), YCM, 1, { smooth: true });
      else for (const p of PA) { const m = meas(p.q); for (const pl of p.a.polys) S.M.poly(pl, m ? DEGR(m.load)[1] + "cc" : "rgba(148,163,184,.55)", null); } },
    { ac: "rgba(30,41,59,.45)", top: (c, M) => { for (const pl of sel.a.polys) M.poly(pl, null, "#111827", 4 * S.k); st.qd.forEach((r) => M.pt([r[0], r[1]], 5 * S.k, SEAS[r[2]][3], "#ffffff"));
      for (const p of PA) { const m = meas(p.q); if (m && P.lay === "load") S.txt(p.a.at, `${nf(m.load * 100, 0)} %`, 15, { color: "#111827", halo: "#ffffff" }); } } });
    if (P.lay === "yl") ovBar(ov, K.small ? "Ургац, ц/га" : LAY.yl, YCM, 0, 8); else ovSw(ov, K, LAY.load, [["< 70", "#16a34a"], ["70–100", "#ca8a04"], ["100–150", "#ea580c"], ["> 150", "#b91c1c"]]);
  }
  function drawBoard() {
    const p = aOf(), m = meas(p.q);
    BD.draw(`Бэлчээрийн даац: ${p.a.name} аймаг`, (c) => {
      tx(c, "Даац = Y · A · k / (I · 365)", 20, 486, { s: 20, c: "#0f172a", max: 480 });
      tx(c, `Y — ургац (кг/га, зуны оргил) · A — бэлчээрийн талбай · k = ${KU} (ашиглах хувь) · I = ${INT} кг/хоног (1 хонин толгой)`, 20, 514, { s: 13, w: 600, c: "#475569", max: 490 });
      const L1 = [["Бэлчээрийн талбай", `${nfK(p.pa)} мян. га`], ["Хэмжсэн хадлан (зун)", m ? `${m.n} × 1 м², дундаж ${nf(m.g, 1)} г/м²` : "— (≥ 3 шаардлагатай)"],
        ["Ургац Y", m ? `${nf(m.Y / 100, 2)} ц/га (${nfK(m.Y)} кг/га)` : "—"], ["Даац", m ? `${nfK(m.cap)} мян. х.т.` : "—"], ["Малын тоо (сургалтын)", `${nfK(p.ls)} мян. х.т.`],
        ["Ачаалал", m ? `${nf(m.load * 100, 0)} % — ${DEGR(m.load)[0]}` : "—"], ["Нэг х.т.-д ногдох бэлчээр", m ? `${nf(p.pa / p.ls, 2)} га` : "—"]];
      L1.forEach(([a, b], r) => { tx(c, a, 20, 112 + r * 50, { s: 13, w: 600, c: "#64748b", max: 220 }); tx(c, b, 20, 132 + r * 50, { s: 17, c: r === 5 && m ? DEGR(m.load)[1] : "#0f172a", max: 470 }); });
      box(c, 516, 54, 492, 200, "#f1f5f9"); tx(c, "Мал сүрэг (мян. толгой) → хонин толгой", 530, 74, { s: 15, c: "#0f172a", max: 460 });
      SHU.forEach(([n, k], r) => { tx(c, `${n} × ${k}`, 540, 104 + r * 28, { s: 14, w: 600, c: "#334155", max: 120 }); tx(c, `${nfK(p.heads[r])} мян.`, 700, 104 + r * 28, { s: 14, c: "#0f172a", max: 140 });
        tx(c, `${nfK(p.heads[r] * k)} мян. х.т.`, 880, 104 + r * 28, { s: 14, c: "#0f172a", max: 120 }); });
      box(c, 516, 262, 492, 150, "#ecfdf5"); tx(c, "Улирлын бэлчээр (3D: гэр, сүрэг)", 530, 282, { s: 15, c: "#065f46", max: 460 });
      SEAS.forEach((s, r) => { c.fillStyle = s[3]; c.fillRect(534, 300 + r * 26, 14, 14); tx(c, `${s[1]} — ургацын ${nf(s[2] * 100, 0)} %`, 556, 307 + r * 26, { s: 14, w: 600, c: "#334155", max: 440 }); });
      box(c, 516, 420, 492, 116, "#fff7ed"); tx(c, "Шийдвэр", 530, 440, { s: 15, c: "#9a3412", max: 460 });
      const o = PA[+P.otor]; tx(c, o ? `Отор: ${p.a.name} → ${o.a.name} (${nfK(hav(p.a.at, o.a.at))} км)` : "Отор: — (сонгоогүй)", 530, 466, { s: 14, w: 600, c: "#0f172a", max: 470 });
      tx(c, `Малыг бууруулах: ${+P.cut} %`, 530, 492, { s: 14, w: 600, c: "#0f172a", max: 470 }); tx(c, `Энэ жил: ${+P.yr >= 0 ? YRT[+P.yr][1] + " (таны дүгнэлт)" : "— (хадлангаар тодорхойл)"}`, 530, 518, { s: 13,
        w: 600, c: "#64748b", max: 470 });
    });
  }
  function clip() {
    if (!st.cur) { X.note("Эхлээд рельеф дээр дарж аймгийн бэлчээр сонгоно уу", true); return; }
    const sea = clamp(+P.sea, 0, 3), r = bm(st.cur[0], st.cur[1], sea); if (!r || r.q < 0 || r.q >= A.length) { X.note("Хил дотор цэг сонгоно уу", true); return; }
    if (st.qd.filter((q) => hav([q[0], q[1]], st.cur) < 8 && q[2] === sea).length) { X.note("Энэ цэгт энэ улиралд хадсан — ойролцоо өөр цэг сонго", true); return; }
    st.qd.push([st.cur[0], st.cur[1], sea, r.q, r.g]); if (st.qd.length > 80) st.qd.shift(); st.seen[sea] = 1;
    X.row([A[r.q].name, SEAS[sea][1].split(" (")[0], nf(r.g, 1), nf(r.g / 10, 2), "", "", ""]); X.note(`${A[r.q].name}: ${nf(r.g, 1)} г/м² = ${nf(r.g / 10, 2)} ц/га`);
    const m = meas(r.q); if (m && sea === 0) { X.row([A[r.q].name, "Нийт (зун)", nf(m.g, 1), nf(m.Y / 100, 2), nfK(m.cap), nfK(PA[r.q].ls), nf(m.load * 100, 0) + " % · " + DEGR(m.load)[0]]); X.step(1); }
    const ms = PA.map((p) => [p, meas(p.q)]).filter((q) => q[1]); X.bars(ms.map(([p, mm]) => [p.a.name, Math.round(mm.load * 100), DEGR(mm.load)[1]]));
    if (ms.length >= 4) X.step(2); X.step(0); setScene(); paintMap(); drawBoard();
  }
  function score() {
    const ms = PA.map((p) => [p, meas(p.q)]).filter((q) => q[1]), mx = ms.reduce((b, q) => (!b || q[1].load > b[1].load ? q : b), null), y = yt(), p = aOf(), o = PA[+P.otor];
    const c1 = ms.length >= 4, c2 = st.seen[0] && st.seen[3], c3 = !!mx && +P.over === mx[0].q, c4 = +P.yr === y, oL = o ? trueLoad(o.q) : NaN, oD = o ? hav(p.a.at, o.a.at) : NaN;
    const c5 = !!o && o.q !== p.q && oL < 0.8 && oD <= 700, need = Math.max(0, (1 - 1 / trueLoad(p.q)) * 100), c6 = trueLoad(p.q, +P.cut) <= 1.0001 && +P.cut <= need + 15;
    const sc = (c1 ? 20 : 0) + (c2 ? 10 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0) + (c6 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Зуны хадлангаар ${ms.length} аймгийн даац тооцсон (≥ 4 аймаг × 3 талбай, 20)` +
      `<br>${ok(c2)} Зуслан ба хаваржааны ургацыг харьцуулсан — хаваржаанд ≈ ${nf(SEAS[3][2] * 100, 0)} % (10)` +
      `<br>${ok(c3)} Хэмжсэн дотроос хамгийн их ачаалалтай: ${mx ? mx[0].a.name + " " + nf(mx[1].load * 100, 0) + " %" : "—"} (15)<br>${ok(c4)} Энэ жил: <b>${YRT[y][1]}</b> (ургацын ×${YRT[y][2]}, 15)` +
      `<br>${ok(c5)} Отор: ${o ? o.a.name + ", ачаалал " + nf(oL * 100, 0) + " %, " + nfK(oD) + " км" : "—"} (&lt; 80 %, ≤ 700 км, 20)` +
      `<br>${ok(c6)} ${p.a.name}: энэ жилийн ачаалал ${nf(trueLoad(p.q) * 100, 0)} % → ${+P.cut} % бууруулбал ${nf(trueLoad(p.q, +P.cut) * 100, 0)} % (шаардлага ≈ ${nf(need, 0)} %, 20)` +
      "<br>Лавлах (ойролцоо): Монголын бэлчээрийн ургац 7–8-р сард оргилдоо хүрч хээрт 3–6, цөлийн хээрт 1–3, говьд 0.5–1.5 ц/га; малын тоо 2019 онд ≈ 71 сая толгой " +
      "(≈ 100 сая гаруй х.т.), нийт бэлчээр ≈ 110 сая га. Бэлчээрийн ихэнх хэсэгт ачаалал даацаас давсан — тоо, коэффициент нь сургалтын.");
    X.step(5);
  }
  return {
    title: "Монгол орны бэлчээр: ургац, даац, ачаалал, улирлын бэлчээр",
    goal: "Бэлчээрийн <b>ургацыг</b> 1 м² талбайгаас хадаж жигнэн, аймгийн <b>даацыг</b> хонин толгойгоор тооцож, малын тоотой харьцуулан <b>ачаалал</b> ба доройтлын " +
      "зэргийг тогтоох; улирлын бэлчээр, гантай жилийн нөхцөлд <b>отор</b> ба малын тоог бууруулах шийдвэр гаргах.",
    kit: ["Монгол орны 3D рельеф, гэр, мал сүрэг (загвар)", "1 × 1 м хүрээ, хайч, уут, жин (0.1 г)", "Хатаах шүүгээ (65 °C)", "Хонин толгойн хувиргах коэффициент",
      "Аймгийн малын тоо (сургалтын)"],
    theory: "<b>Ургац</b> Y (ц/га) = хадсан хуурай жин (г/м²) / 10. <b>Даац</b> — бэлчээр доройтуулахгүйгээр жилийн турш тэжээх малын тоо: Даац = Y·A·k/(I·365), " +
      `k ≈ ${KU} (ургацын идэгдэж болох хувь), I ≈ ${INT} кг/хоног. <b>Хонин толгой</b> (х.т.): тэмээ 5, адуу 7, үхэр 6, хонь 1, ямаа 0.9. <b>Ачаалал</b> = мал / даац: ` +
      "&lt; 70 % хэвийн, 70–100 % өндөр, 100–150 % дунд зэрэг доройтол, &gt; 150 % хүчтэй доройтол. Улирлын бэлчээр (зуслан, намаржаа, өвөлжөө, хаваржаа) ээлжилж " +
      "ашиглахад ургамал сэргэнэ; ган, зудын үед <b>отор</b> — ургац сайтай нутаг руу түр нүүх.<br>Ургац, малын тоо — сургалтын утга.",
    safety: "Хээрт хадлан хийхдээ хайчийг хаалттай авч яв, малчдын зөвшөөрөлгүй хашаа, хотонд бүү ор. Нохойноос болгоомжил; зудын үед хүйтэн, цасан шуургын мэдээг " +
      "шалгаж, машинд түлш, дулаан хувцас, холбооны хэрэгсэлтэй яв.",
    steps: ["Аймаг сонгож (рельеф дээр дарж) бэлчээрийн цэг тогтооно.", "Зуслангийн (зун) улиралд нэг аймагт 3+ талбай «Хадаж жигнэх» → даац, ачаалал.",
      "4-өөс доошгүй аймгийн ачааллыг харьцуулж, хаваржааны ургацтай жишнэ.", "Энэ жилийн төрлийг (хэвийн, ган, сайн) ургацаар тодорхойлно.",
      "Отрын чиглэл, малын тоог бууруулах хувийг сонгоно.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "lay", n: "Зураглал", opts: Object.keys(LAY).map((q) => [q, LAY[q]]), v: "yl" },
      { k: "aim", n: "Аймаг", opts: A.map((a, q) => [q, a.name]), v: 16 },
      { k: "sea", n: "Улирал (хадлан хийх)", opts: SEAS.map((s, q) => [q, s[1]]), v: 0 },
      { k: "yr", n: "Энэ жил (таны дүгнэлт)", opts: [[-1, "— (сонгоогүй)"]].concat(YRT.map((y, q) => [q, y[1]])), v: -1 },
      { k: "over", n: "Хамгийн их ачаалалтай аймаг (хэмжсэн)", opts: [[-1, "— (сонгоогүй)"]].concat(A.map((a, q) => [q, a.name])), v: -1 },
      { k: "otor", n: "Отрын чиглэл", opts: [[-1, "— (отор хийхгүй)"]].concat(A.map((a, q) => [q, a.name])), v: -1 },
      { k: "cut", n: "Малын тоог бууруулах", u: "%", min: 0, max: 60, step: 5, v: 0 },
    ],
    actions: [{ k: "clip", n: "Хадаж жигнэх", icon: "rec", pri: true }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Аймаг", y: "Ачаалал, %", type: "line", series: [{ n: "Ачаалал", c: "#ea580c" }], lines: [{ y: 100, n: "Даац", c: "#dc2626" }] },
    cols: ["Аймаг", "Улирал", "Биомасс, г/м²", "Ургац, ц/га", "Даац, мян. х.т.", "Мал, мян. х.т.", "Ачаалал"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.qd = []; st.seen = [0, 0, 0, 0]; const a = aOf().a; st.cur = a.at.slice(); X.clearRows(); X.plotClear(); X.bars([]); X.result(null); setScene(); paintMap(); drawBoard(); },
    onParam(k) {
      if (k === "aim") { const a = aOf().a; st.cur = a.at.slice(); setScene(); paintMap(); drawBoard(); }
      else if (k === "lay") paintMap(); else if (k === "sea") { setScene(); drawBoard(); }
      else if (k === "otor" || k === "cut") { setScene(); drawBoard(); X.step(4); } else { drawBoard(); X.step(3); }
    },
    onAction(k) { if (k === "clip") clip(); else if (k === "chk") score(); },
    tick() {},
    read: () => { const p = aOf(), m = meas(p.q); return [["Аймаг", p.a.name], ["Бэлчээр", nfK(p.pa), "мян. га"], ["Хадлан (зун)", String(m ? m.n : 0)], ["Ургац", m ? nf(m.Y / 100, 2) : "—", "ц/га"],
      ["Даац", m ? nfK(m.cap) : "—", "мян. х.т."], ["Мал", nfK(p.ls), "мян. х.т."], ["Ачаалал", m ? nf(m.load * 100, 0) : "—", "%"], ["Бүх хадлан", String(st.qd.length)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, qd: st.qd, cur: st.cur, seen: st.seen }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.qd = (Array.isArray(s.qd) ? s.qd.slice(-80) : []).filter((r) => Array.isArray(r) && r.length === 5).map((r) => [num(r[0], 85, 122, 100), num(r[1], 40, 53, 47), intIn(r[2], 0, 3, 0),
        intIn(r[3], 0, A.length - 1, 0), num(r[4], 0, 500, 0)]);
      st.cur = Array.isArray(s.cur) && s.cur.length === 2 ? [num(s.cur[0], 85, 122, 100), num(s.cur[1], 40, 53, 47)] : aOf().a.at.slice();
      st.seen = Array.isArray(s.seen) ? [0, 1, 2, 3].map((q) => (s.seen[q] ? 1 : 0)) : [0, 0, 0, 0];
      const ms = PA.map((p) => [p, meas(p.q)]).filter((q) => q[1]); X.bars(ms.map(([p, mm]) => [p.a.name, Math.round(mm.load * 100), DEGR(mm.load)[1]]));
      setScene(); paintMap(); drawBoard();
    },
  };
};

/* ======================= forest — ойн нөөц, тооллогын талбай, түймэр, хортон, ойжуулалтын төсөөлөл ======================= */
// мод: [нэр, өнгө, загвар, диаметр (дундаж, sd, см), Неслундын a, b (H = 1.3 + d²/(a + b·d)²), нягт (мод/га бүрэн бүрхэвчид)]
const FT = [["Шинэс", "#65a30d", "larch", 27, 9, 1.6, 0.19, 900], ["Нарс", "#15803d", "conifer", 24, 7, 1.5, 0.2, 1100], ["Хуш", "#14532d", "conifer", 33, 11, 1.8, 0.2, 700],
  ["Хус", "#bef264", "birch", 17, 5, 1.4, 0.24, 1400], ["Заг", "#a8a29e", "saxaul", 9, 3, 1.2, 0.45, 260]];
const FAREA = 156412, F0 = 7.9, TGT = 9, BUDGET = 450;   // мян. га (нутгийн талбай), 2024 оны ойн бүрхэвч % (ойролцоо), зорилт %, жилийн төсөв (тэрбум ₮, сургалтын)
const FAIM = ["hen", "sel", "bul", "hvs", "arh", "tov", "dor", "zav"];
M.forest = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnc: SGGeoData алга");
  const MN = D.MN, C = cc(D), P = X.p, A = AIM(D), st = { seed: seed0(), plots: [], cur: [107.9, 49.2], runs: 0, seen: [0, 0, 0] };
  const S = scene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — ойд дарж тооллогын талбай тавина" }), BD = board(X, K, G, "Ойн нөөц — дарж томоор харах"), ov = ovl(X, K);
  // загварын үзүүлэлт: ойн талбай (мян. га), модны төрлийн хувь, түймрийн эрсдэл (4–5-р сарын хур, түлш)
  const fArea = sum(Array.from(C.fc).map((v, k) => (C.inm[k] ? v / 100 * C.ar[k] * 100 : 0))) / 1000, fCov = fArea / FAREA * 100;
  const fSp = FT.map((_, q) => sum(Array.from(C.ft).map((v, k) => (v === q ? C.fc[k] / 100 * C.ar[k] * 100 : 0))) / 1000), dom = fSp.indexOf(Math.max(...fSp));
  const m3 = cmon(C, D, 3), m4 = cmon(C, D, 4), risk = new Float32Array(C.N).fill(NaN);
  for (let k = 0; k < C.N; k++) if (C.inm[k]) { const fuel = clamp(C.fc[k] / 45 + (C.sk[k] === 2 || C.sk[k] === 3 ? 0.35 : C.sk[k] === 4 ? 0.12 : 0), 0, 1), dry = clamp(1 - (m3.p[k] + m4.p[k]) / 55, 0, 1);
    risk[k] = clamp(fuel * (0.35 + 0.65 * dry) * 1.25, 0, 1); }
  const aRisk = FAIM.map((key) => { const q = A.findIndex((a) => a.k === key); return [q, cmean(C, risk, (k) => C.ai[k] === q)]; }), rMax = aRisk.reduce((b, r) => (r[1] > b[1] ? r : b))[0];
  /* 3D: ойн мод (нүдний зонхилох төрлөөр) + тооллогын талбайн мод + ойч */
  const RT = rx(9191), FK = [], fcl = []; for (let k = 0; k < C.N; k++) if (C.inm[k] && C.fc[k] > 6) fcl.push(k);
  FT.forEach((f, q) => { const L0 = fcl.filter((k) => C.ft[k] === q), n = Math.round((G.low ? 0.5 : 1) * Math.min(260, 20 + L0.length * 3)), T3 = G.trees(n, { kind: f[2], scale: 0.1, shadow: false });
    for (let i = 0; i < n; i++) { if (!L0.length) { T3.hide(i); continue; } const k = L0[Math.floor(RT() * L0.length)], lo = C.lon[k] + (RT() - 0.5) * 0.33, la = C.lat[k] + (RT() - 0.5) * 0.23;
      if (!MN.inside(lo, la)) { T3.hide(i); continue; } const w = S.w(lo, la, 0); T3.set(i, w.x, w.y, w.z, 0.7 + 0.5 * RT(), (RT() - 0.5) * 0.4); } FK.push(T3); });
  const NP = 40, PT = FT.map((f) => G.trees(NP, { kind: f[2], scale: 0.2 })), ring = K.sculpt("gmnc-plotring", (s) => s.tor(0.2, 0.006, 0, 0.01, 0, "#f97316", { rx: Math.PI / 2, seg: 40 }));
  S.T.g.add(ring); const ranger = K.person({ c: "#166534" }); ranger.g.scale.setScalar(0.07); S.T.g.add(ranger.g); const lbl = X.label("", [0, 0, 0], { cls: "hot" });
  function pests() { const R = rx(hash(st.seed, 13)), L0 = fcl.filter((k) => C.ft[k] === 0 || C.ft[k] === 2); return [0, 1, 2].map(() => { const k = L0[Math.floor(R() * L0.length)] ?? fcl[0];
    return { at: [C.lon[k], C.lat[k]], r: 25 + R() * 35, a: Math.round(15 + R() * 45) }; }); }
  function plot(lon, lat) {
    const k = cellOf(C, lon, lat); if (k < 0 || C.fc[k] < 5 || C.ft[k] < 0) return null; const sp = C.ft[k], f = FT[sp], R = rx(hash(st.seed, Math.round(lon * 40) + 9000, Math.round(lat * 40)));
    const n = Math.max(3, Math.min(NP, Math.round(f[7] * 0.05 * clamp(C.fc[k] / 70 + 0.25, 0.3, 1.2) * (0.8 + 0.4 * R())))), tr = [];
    for (let i = 0; i < n; i++) { const d = Math.max(6, f[3] + f[4] * R.g()), H = 1.3 + d * d / (f[5] + f[6] * d) ** 2 * (0.92 + 0.16 * R()); tr.push([Math.round(d * 10) / 10, Math.round(H * 10) / 10, R(), R()]); }
    const g = sum(tr.map((t) => Math.PI * t[0] * t[0] / 40000)), v = sum(tr.map((t) => Math.PI * t[0] * t[0] / 40000 * t[1] * 0.45));
    return { k, sp, tr, n, G: g / 0.05, V: v / 0.05, d: avg(tr.map((t) => t[0])), H: avg(tr.map((t) => t[1])), a: MN.aimagAt(lon, lat)?.name || "—" };
  }
  function onPick(lon, lat) { const q = plot(lon, lat); if (!q) { X.note("Энд ой (бүрхэвч ≥ 5 %) алга — ногоон модтой газар дарна уу", true); return; } st.cur = [+lon.toFixed(3), +lat.toFixed(3)]; setPlot();
    drawBoard(); }
  function setPlot() {
    const q = plot(st.cur[0], st.cur[1]); PT.forEach((T3) => { for (let i = 0; i < NP; i++) T3.hide(i); }); if (!q) { ring.visible = false; ranger.g.visible = false; lbl.show(false); return; }
    const [i, j] = S.ij(st.cur[0], st.cur[1]), c0 = S.T.c2w(i, j, 0); S.T.place(ring, i, j); ring.visible = true; S.T.place(ranger.g, i, j); ranger.g.position.x += 0.24; ranger.g.visible = true;
    q.tr.forEach((t, n) => { const a = t[2] * Math.PI * 2, r = 0.18 * Math.sqrt(t[3]); PT[q.sp].set(n, c0.x + Math.cos(a) * r, c0.y, c0.z + Math.sin(a) * r, t[1] / 18, (t[0] - FT[q.sp][3]) / 30); });
    const p = S.T.c2w(i, j, 0.62); lbl.pos = [p.x, p.y, p.z]; lbl.show(true); lbl.set(`${FT[q.sp][0]} · ${nfK(q.V)} м³/га`);
  }
  // төсөөлөл 2024 → 2050 (мян. га/жил): ойжуулалт × амьдралт + сэргэлт 0.3 % − түймэр − хортон − огтлолт
  function proj() {
    const pa = sum(pests().map((p) => p.a)), out = [], cost = +P.plant * (2 + 0.04 * (+P.surv - 40)) + +P.supp * 0.8 + (P.pestc ? 20 : 0); let F = F0 / 100 * FAREA;
    for (let y = 2024; y <= 2050; y++) { out.push([y, F / FAREA * 100]); const fire = 45 * (1 - 0.007 * +P.supp), pest = pa * 0.12 * (P.pestc ? 0.3 : 1);
      F += +P.plant * +P.surv / 100 + 0.003 * F - fire - pest - +P.log; }
    return { out, cost, c50: out[out.length - 1][1], y9: (out.find((r) => r[1] >= TGT) || [null])[0] };
  }
  const LAY = { cov: "Ойн бүрхэвч, %", sp: "Зонхилох мод", risk: "Хаврын түймрийн эрсдэл (индекс) · хортны голомт" }, FCM = rampF(["#f5f5f4", "#bbf7d0", "#4ade80", "#15803d", "#052e16"], 0, 70);
  function paintMap() {
    st.seen[Object.keys(LAY).indexOf(P.lay)] = 1; const PS = pests();
    S.paint(() => { if (P.lay === "cov") S.M.raster(cgrid(C, C.fc), FCM, 1, { smooth: true }); else if (P.lay === "sp") S.cats(C, (k) => (C.ft[k] >= 0 ? C.ft[k] : 5), FT.map((f) => f[1]).concat(["#efe9dc"]));
      else S.raster(C, risk, "heat", 0, 1); },
    { top: (c, M) => { if (P.lay === "risk") PS.forEach((p) => { S.circ(p.at, p.r, "rgba(124,58,237,.25)", "#6d28d9", 2.5); S.txt(p.at, `хортон ${p.a} мян. га`, 13, { dy: -16 * S.k, color: "#4c1d95" }); });
      st.plots.forEach((p) => M.pt(p, 6 * S.k, "#f97316", "#111827")); M.pt(st.cur, 8 * S.k, "#ef4444", "#ffffff"); } });
    if (P.lay === "cov") ovBar(ov, LAY.cov, FCM, 0, 70); else if (P.lay === "sp") ovSw(ov, K, LAY.sp, FT.map((f) => [f[0], f[1]])); else ovBar(ov, K.small ? "Түймрийн эрсдэл" : LAY.risk, "heat", 0, 1);
    if (st.seen[2]) X.step(3);
  }
  function drawBoard() {
    const q = plot(st.cur[0], st.cur[1]), pr = proj();
    BD.draw("Ойн тооллого · модны төрөл · 2050 оны төсөөлөл", (c) => {
      if (q) { tx(c, `Тооллогын талбай 0.05 га: ${q.a}, ${FT[q.sp][0]}`, 300, 66, { s: 16, c: "#0f172a", max: 300 });
        const bins = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; q.tr.forEach((t) => { bins[clamp(Math.floor(t[0] / 6), 0, 9)]++; }); const mx = Math.max(1, ...bins);
        bins.forEach((v, r) => { const x = 40 + r * 44, h = 200 * v / mx; c.fillStyle = FT[q.sp][1]; c.fillRect(x, 330 - h, 36, h); c.strokeStyle = "#334155"; c.strokeRect(x + 0.5, 330 - h + 0.5, 35, h);
          tx(c, `${r * 6}`, x, 344, { s: 11, w: 600, c: "#475569" }); if (v) tx(c, String(v), x + 18, 320 - h, { s: 12, a: "center", c: "#0f172a" }); });
        tx(c, "Диаметр (1.3 м-т), см → модны тоо", 40, 368, { s: 13, w: 600, c: "#475569", max: 440 });
        const L1 = [["Мод", `${q.n} (${nfK(q.n / 0.05)} мод/га)`], ["Дундаж d / H", `${nf(q.d, 1)} см / ${nf(q.H, 1)} м`], ["Хөндлөн огтлолын талбай G", `${nf(q.G, 1)} м²/га`],
          ["Нөөц V = G·H·0.45", `${nfK(q.V)} м³/га`]];
        L1.forEach(([a, b], r) => { tx(c, a, 40 + (r % 2) * 240, 400 + Math.floor(r / 2) * 56, { s: 13, w: 600, c: "#64748b", max: 230 }); tx(c, b, 40 + (r % 2) * 240, 422 + Math.floor(r / 2) * 56, { s: 17,
          c: "#0f172a", max: 230 }); }); }
      else tx(c, "Ойтой газар дарж тооллогын талбай сонгоно уу", 40, 200, { s: 18, c: "#64748b", max: 440 });
      box(c, 516, 54, 492, 206, "#f1f5f9"); tx(c, `Модны төрлийн хувь (загвар) · ойн бүрхэвч ${nf(fCov, 1)} %`, 530, 74, { s: 15, c: "#0f172a", max: 470 });
      hbars(c, 524, 88, 476, 160, FT.map((f, r) => [f[0], fSp[r] / Math.max(1e-9, sum(fSp)) * 100, f[1]]), { lw: 90, s: 14, fmt: (v) => nf(v, 0) + " %" });
      box(c, 516, 268, 492, 268, pr.c50 >= TGT && pr.cost <= BUDGET ? "#ecfdf5" : "#fff7ed"); tx(c, "Ойжуулалт ба хамгаалалт → 2050", 530, 288, { s: 15, c: "#0f172a", max: 470 });
      const x0 = 560, y0 = 470, pw = 420, ph = 150, yr = [6, 11], yy = (v) => y0 - (v - yr[0]) / (yr[1] - yr[0]) * ph, xx = (y) => x0 + (y - 2024) / 26 * pw;
      c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; for (let v = 6; v <= 11; v++) { c.beginPath(); c.moveTo(x0, yy(v)); c.lineTo(x0 + pw, yy(v)); c.stroke(); tx(c, `${v} %`, x0 - 6, yy(v), { s: 11, a: "right",
        c: "#475569" }); }
      c.strokeStyle = "#dc2626"; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(x0, yy(TGT)); c.lineTo(x0 + pw, yy(TGT)); c.stroke(); c.setLineDash([]);
      c.strokeStyle = "#15803d"; c.lineWidth = 3; c.beginPath(); pr.out.forEach(([y, v], r) => { const X1 = xx(y), Y1 = yy(clamp(v, 5.5, 11.5)); if (r) c.lineTo(X1, Y1); else c.moveTo(X1, Y1); }); c.stroke();
      for (const y of [2024, 2030, 2040, 2050]) tx(c, String(y), xx(y), y0 + 14, { s: 11, a: "center", c: "#475569" });
      tx(c, `2050: ${nf(pr.c50, 2)} % · ${pr.y9 ? pr.y9 + " онд 9 %" : "9 %-д хүрэхгүй"} · зардал ${nfK(pr.cost)} / ${BUDGET} тэрбум ₮/жил`, 530, 512, { s: 14, c: pr.cost > BUDGET ? "#b91c1c" : "#0f172a", max: 470 });
    });
  }
  function rec() {
    const q = plot(st.cur[0], st.cur[1]); if (!q) { X.note("Ойтой газар сонгоно уу", true); return; } if (st.plots.some((p) => hav(p, st.cur) < 10)) { X.note("Энэ цэгт талбай тавьсан — өөр газар", true); return; }
    st.plots.push(st.cur.slice()); if (st.plots.length > 30) st.plots.shift();
    X.row([q.a, FT[q.sp][0], q.n, nfK(q.n / 0.05), nf(q.d, 1), nf(q.H, 1), nf(q.G, 1), nfK(q.V)]); if (st.plots.length >= 3) X.step(1); paintMap(); X.step(0);
    X.note(`Тооллого: ${FT[q.sp][0]}, ${nfK(q.V)} м³/га`);
  }
  function runProj() { const pr = proj(); st.runs++; X.plotSet(0, pr.out.map(([y, v]) => [y, +v.toFixed(3)]));
    X.note(`2050 онд ойн бүрхэвч ${nf(pr.c50, 2)} %, зардал ${nfK(pr.cost)} тэрбум ₮/жил`); X.step(4); drawBoard(); }
  function score() {
    const Q = st.plots.map((p) => plot(p[0], p[1])).filter(Boolean), sp = new Set(Q.map((q) => q.sp)), pr = proj(), ran = st.runs > 0;
    const c1 = Q.length >= 3, c2 = sp.size >= 2, c3 = +P.dom === dom, c4 = +P.riskA === rMax, c5 = ran && pr.c50 >= TGT, c6 = ran && pr.cost <= BUDGET;
    const sc = (c1 ? 15 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 25 : 0) + (c6 ? 15 : 0), Vm = avg(Q.filter((q) => q.sp !== 4).map((q) => q.V));
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${Q.length} тооллогын талбай (≥ 3, 15)` + (Q.length ? ` — ойн дундаж нөөц ${nfK(Vm)} м³/га` : "") +
      `<br>${ok(c2)} ${sp.size} төрлийн ой хэмжсэн (≥ 2, 15)<br>${ok(c3)} Ойн сангийн зонхилох мод: <b>${FT[dom][0]}</b> (${nf(fSp[dom] / sum(fSp) * 100, 0)} %, 15)` +
      `<br>${ok(c4)} Хаврын түймрийн эрсдэл хамгийн өндөр: ${A[rMax].name} (15)<br>${ok(c5)} Төсөөлөл: 2050 онд ${nf(pr.c50, 2)} % (зорилт ≥ ${TGT} %, 25)` +
      `<br>${ok(c6)} Зардал ${nfK(pr.cost)} тэрбум ₮/жил (≤ ${BUDGET}, 15)<br>Лавлах (ойролцоо): ойн бүрхэвч ≈ 7.9 %, ойн сангийн ≈ 70 %-ийг шинэс эзэлнэ; шинэсэн ойн нөөц ` +
      "≈ 100–200 м³/га, зааган ойд ≈ 5–10 м³/га. Түймэр 3–5 ба 9–10-р сард их, ихэнх нь хүний буруутай. Модны тоо, хувь, зардал — сургалтын.");
    X.step(5);
  }
  return {
    title: "Монгол орны ой: ойн нөөц, тооллого, түймэр, ойжуулалт",
    goal: "Ойн <b>тархалт</b>, <b>зонхилох мод</b>ыг (шинэс, нарс, хуш, хус, заг) зураглаж, <b>тооллогын талбай</b>д модны диаметр, өндрийг хэмжин хөндлөн огтлолын талбай, " +
      "<b>нөөц (м³/га)</b>-ийг тооцох; түймэр, хортон шавжийн эрсдэлийг үнэлж, ойжуулалтын хувилбараар 2050 онд ойн бүрхэвчийг <b>9 %</b>-д хүргэх шийдвэр гаргах.",
    kit: ["Монгол орны 3D рельеф, ойн мод (загвар)", "Тооллогын тойрог талбай 0.05 га (r ≈ 12.6 м)", "Диаметрийн хэмжүүр (штангенциркуль), өндөр хэмжигч", "Ойн бүрхэвчийн бүдүүвч зураг",
      "Түймрийн эрсдэл, хортны голомтын зураг (сургалтын)"],
    theory: "<b>Ойн бүрхэвч</b> — ойгоор бүрхэгдсэн талбайн нутаг дэвсгэрт эзлэх хувь. Монголын ой хойд хэсэгт (Хэнтий, Хөвсгөл, Хангай) ойт хээр, тайгад, говьд " +
      "зааган ой. <b>Хөндлөн огтлолын талбай</b> g = π·d²/40 000 (м², d — 1.3 м өндөрт диаметр, см); G = Σg/талбай (м²/га). <b>Нөөц</b> V ≈ G·H·f (f ≈ 0.45 — хэлбэрийн " +
      "коэффициент). Өндөр H = 1.3 + d²/(a + b·d)² (Неслунд). Ойн талбай: + ойжуулалт × амьдралт + байгалийн сэргэлт − түймэр − хортон − огтлолт.<br>" +
      "Бүрхэвч, тооллогын мод, зардал — ойролцоо, сургалтын загвар.",
    safety: "Ойд хоёроос доошгүй хүнтэй, GPS, холбоотой яв; хачиг (энцефалит) ихтэй 5–7-р сард хамгаалалтын хувцас өмс. Ойд гал түлэхгүй; түймэр харвал салхины " +
      "эсрэг тал руу, гол, задгай газар руу зайл, 101/105-д мэдээл. Унасан мод, хадан цохиотой энгэрт болгоомжтой.",
    steps: ["Ойн бүрхэвч, зонхилох модны зургийг харж, ойтой газар дарна.", "3+ тооллогын талбай «Талбай тоолох» — диаметр, өндөр → G, нөөц.",
      "2-оос доошгүй төрлийн (шинэс, нарс, хуш, хус, заг) ойг харьцуулна.", "Түймрийн эрсдэл, хортны голомтыг харж, эрсдэлтэй аймгийг сонгоно.",
      "Ойжуулалт, амьдралт, түймэр унтраалт, огтлолтыг тохируулж «Төсөөлөл» (2050 онд ≥ 9 %, төсөвт багтаах).", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "lay", n: "Зураглал", opts: Object.keys(LAY).map((q) => [q, LAY[q]]), v: "cov" },
      { k: "plant", n: "Ойжуулалт", u: "мян. га/жил", min: 0, max: 200, step: 10, v: 40 },
      { k: "surv", n: "Тарьцын амьдралт", u: "%", min: 40, max: 90, step: 5, v: 50 },
      { k: "supp", n: "Түймэр унтраах чадавх", u: "%", min: 0, max: 100, step: 10, v: 30 },
      { k: "log", n: "Огтлолт", u: "мян. га/жил", min: 0, max: 40, step: 5, v: 20 },
      { k: "pestc", n: "Хортон шавжтай тэмцэх (20 тэрбум ₮)", bool: true, v: false },
      { k: "dom", n: "Ойн сангийн зонхилох мод", opts: [[-1, "— (сонгоогүй)"]].concat(FT.map((f, q) => [q, f[0]])), v: -1 },
      { k: "riskA", n: "Түймрийн эрсдэл хамгийн өндөр аймаг", opts: [[-1, "— (сонгоогүй)"]].concat(aRisk.map(([q]) => [q, A[q].name])), v: -1 },
    ],
    actions: [{ k: "rec", n: "Талбай тоолох", icon: "rec", pri: true }, { k: "proj", n: "Төсөөлөл", icon: "play" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "Ойн бүрхэвч, %", type: "line", series: [{ n: "Төсөөлөл", c: "#15803d" }], lines: [{ y: TGT, n: "Зорилт 9 %", c: "#dc2626" }] },
    cols: ["Аймаг", "Мод", "Тоо", "Мод/га", "d, см", "H, м", "G, м²/га", "V, м³/га"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.plots = []; st.cur = [107.9, 49.2]; st.runs = 0; st.seen = [0, 0, 0]; X.clearRows(); X.plotClear(); X.result(null);
      if (!plot(st.cur[0], st.cur[1])) { const k = fcl.find((k2) => C.ft[k2] === 0); if (k != null) st.cur = [C.lon[k], C.lat[k]]; } setPlot(); paintMap(); drawBoard(); },
    onParam(k) { if (k === "lay") paintMap(); else if (k === "dom" || k === "riskA") { drawBoard(); X.step(k === "dom" ? 2 : 3); } else drawBoard(); },
    onAction(k) { if (k === "rec") rec(); else if (k === "proj") runProj(); else if (k === "chk") score(); },
    tick() {},
    read: () => { const q = plot(st.cur[0], st.cur[1]), pr = proj(); return (q ? [["Мод", FT[q.sp][0]], ["Нягт", nfK(q.n / 0.05), "мод/га"], ["G", nf(q.G, 1), "м²/га"], ["Нөөц", nfK(q.V), "м³/га"]] : [])
      .concat([["Ойн бүрхэвч (загвар)", nf(fCov, 1), "%"], ["2050 оны төсөөлөл", nf(pr.c50, 2), "%"], ["Зардал", nfK(pr.cost), "тэрбум ₮"], ["Тооллогын талбай", String(st.plots.length)]]); },
    busy: () => false,
    snap: () => pack({ seed: st.seed, plots: st.plots, cur: st.cur, runs: st.runs, seen: st.seen }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      const ll = (p) => Array.isArray(p) && p.length === 2 && MN.inside(num(p[0], 85, 122, 0), num(p[1], 40, 53, 0)) ? [num(p[0], 85, 122, 0), num(p[1], 40, 53, 0)] : null;
      st.plots = (Array.isArray(s.plots) ? s.plots.slice(-30) : []).map(ll).filter(Boolean); const c0 = ll(s.cur); if (c0 && plot(c0[0], c0[1])) st.cur = c0;
      st.runs = intIn(s.runs, 0, 1e6, 0); st.seen = Array.isArray(s.seen) ? [0, 1, 2].map((q) => (s.seen[q] ? 1 : 0)) : [0, 0, 0];
      if (st.runs) X.plotSet(0, proj().out.map(([y, v]) => [y, +v.toFixed(3)])); setPlot(); paintMap(); drawBoard();
    },
  };
};

/* ======================= bio — ховор амьтны тархалт, зүйлийн баялаг, фото хавх ======================= */
const gau = (d, r) => Math.exp(-(d * d) / (2 * r * r)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// зүйл: нэр, төлөв (IUCN — ойролцоо), өнгө, загвар, тархалтын тохироц f(lon, lat, k, C), хоногийн илрэлтийн хурд, тоо толгой (ойролцоо), голомт (3D дүрс)
const SPB = [
  { n: "Мазаалай", st: "CR — нэн ховор", c: "#c2410c", m: { c: "#7c5a3a", d: "#4a3424", L: 0.34, H: 0.13, neck: 0.06, ear: 1 }, rate: 0.08, pop: "≈ 50", at: [97.2, 43.3],
    f: (lo, la, k, C) => gau(hav([lo, la], [97.2, 43.3]), 75) * (C.sk[k] >= 4 ? 1 : 0.3) },
  { n: "Цоохор ирвэс", st: "VU — эмзэг", c: "#a16207", m: { c: "#d6d3d1", d: "#78716c", L: 0.32, H: 0.12, neck: 0.05, ear: 1, tail: 0.9, tailc: "#a8a29e" }, rate: 0.06, pop: "≈ 1 000", at: [91.4, 49.6],
    f: (lo, la, k, C) => sst(1900, 2800, C.z[k]) * (lo < 106 ? 1 : 0.15) },
  { n: "Тахь", st: "EN — устах аюултай", c: "#b45309", m: { c: "#c9a46b", d: "#4b3621", L: 0.3, H: 0.2, neck: 0.16, tail: 0.5 }, rate: 0.25, pop: "≈ 900", at: [105.85, 47.75],
    f: (lo, la) => Math.max(gau(hav([lo, la], [105.85, 47.75]), 25), gau(hav([lo, la], [93.65, 45.55]), 45), gau(hav([lo, la], [95.1, 47.6]), 35)) },
  { n: "Бөхөн", st: "EN — устах аюултай", c: "#ca8a04", m: { c: "#d8c3a0", d: "#8b7355", L: 0.22, H: 0.13, neck: 0.08, horn: "#fef3c7" }, rate: 0.3, pop: "≈ 5 000–15 000", at: [95.6, 46.3],
    f: (lo, la, k, C) => Math.max(gau(hav([lo, la], [95.6, 46.3]), 60), gau(hav([lo, la], [93.7, 46.8]), 45), gau(hav([lo, la], [92.5, 47.3]), 40)) * (C.sk[k] >= 3 ? 1 : 0.3) },
  { n: "Хавтгай", st: "CR — нэн ховор", c: "#92400e", m: { c: "#b4875a", d: "#8a6440", L: 0.34, H: 0.22, neck: 0.14, hump: 1 }, rate: 0.1, pop: "≈ 800", at: [95.2, 44.1],
    f: (lo, la, k, C) => gau(hav([lo, la], [96.3, 43.6]), 130) * (C.sk[k] === 5 ? 1 : 0.4) },
  { n: "Цагаан зээр", st: "LC — элбэг", c: "#65a30d", m: { c: "#e7c79a", d: "#a3825c", L: 0.2, H: 0.15, neck: 0.1, horn: "#3f3a33" }, rate: 0.6, pop: "≈ 1–2 сая", at: [114.2, 46.8],
    f: (lo, la, k, C) => sst(108, 112, lo) * (C.sk[k] === 3 || C.sk[k] === 2 ? 1 : 0.4) * (1 - sst(1300, 1650, C.z[k])) },
  { n: "Аргаль", st: "NT — ховордох шахам", c: "#0f766e", m: { c: "#a8865c", d: "#6b5440", L: 0.26, H: 0.17, neck: 0.1, horn: "#d6c7a1" }, rate: 0.2, pop: "≈ 18 000", at: [100.3, 44.9],
    f: (lo, la, k, C) => sst(1500, 2300, C.z[k]) * (C.sk[k] !== 1 ? 1 : 0.3) * (lo < 112 ? 1 : 0.3) },
  { n: "Чоно", st: "LC — элбэг", c: "#475569", rate: 0.05, f: () => 0.9 },
  { n: "Үнэг", st: "LC — элбэг", c: "#f97316", rate: 0.08, f: (lo, la, k, C) => (C.sk[k] === 1 ? 0.5 : 1) },
];
const RARE = [0, 1, 2, 3, 4];
M.bio = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnc: SGGeoData алга");
  const MN = D.MN, C = cc(D), P = X.p, st = { seed: seed0(), traps: [] };   // traps: [lon, lat, done]
  const S = scene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж фото хавх байрлуулна (≤ 10)" }), BD = board(X, K, G, "Биологийн олон янз байдал — дарж томоор харах"), ov = ovl(X, K);
  const SU = SPB.map((s) => { const a = new Float32Array(C.N).fill(NaN); for (let k = 0; k < C.N; k++) if (C.inm[k]) a[k] = clamp(s.f(C.lon[k], C.lat[k], k, C), 0, 1); return a; });
  const rng = SPB.slice(0, 7).map((_, q) => sum(Array.from(SU[q]).map((v, k) => (v >= 0.5 ? C.ar[k] : 0)))), small = rng.indexOf(Math.min(...rng));
  const zr = VCL.map((_, s) => cmean(C, C.sr, (k) => C.sk[k] === s)), rich = zr.indexOf(Math.max(...zr.filter(Number.isFinite)));
  /* 3D: амьтны дүрс (тархалтын голомтод) + фото хавх */
  const figs = SPB.slice(0, 7).map((s, q) => { const m = K.sculpt("gmnc-beast-" + q, (sc) => beast(sc, s.m)); m.scale.setScalar(0.55); const [i, j] = S.ij(s.at[0], s.at[1]); S.T.place(m, i, j);
    m.rotation.y = (q * 1.7) % 6.28; S.T.g.add(m); X.tag(m, `${s.n} — ${s.st}`); return m; });
  const flb = SPB.slice(0, 7).map((s) => { const w = S.w(s.at[0], s.at[1], 0.36); return X.label(s.n, [w.x, w.y, w.z]); });
  const cams = Array.from({ length: 10 }, () => { const m = K.sculpt("gmnc-cam", (s) => s.cyl(0.006, 0.006, 0.16, 0, 0, 0, "#57534e").box(0.045, 0.06, 0.035, 0, 0.12, 0.012, "#3f6212")
    .cyl(0.011, 0.011, 0.01, 0, 0.15, 0.032, "#0f172a", { rx: Math.PI / 2 }).sph(0.005, 0.015, 0.165, 0.03, "#ef4444")); m.visible = false; S.T.g.add(m); return m; });
  function det(t) { const k = cellOf(C, t[0], t[1]); if (k < 0) return null; const R = rx(hash(st.seed, Math.round(t[0] * 40) + 9000, Math.round(t[1] * 40)));
    const n = SPB.map((s, q) => R.pois(Math.max(0, SU[q][k]) * s.rate * 30)); return { k, n, a: MN.aimagAt(t[0], t[1])?.name || "—" }; }
  function onPick(lon, lat) { if (st.traps.length >= 10) { X.note("10 хавх байрлуулсан — «Хавх цэвэрлэх»", true); return; } if (st.traps.some((t) => hav(t, [lon,
    lat]) < 20)) { X.note("Хэт ойр — 20 км-ээс хол байрлуул", true); return; }
    st.traps.push([+lon.toFixed(3), +lat.toFixed(3), 0]); setCams(); paintMap(); drawBoard(); X.step(1); X.note(`Хавх №${st.traps.length} байрлуулав`); }
  function setCams() { cams.forEach((m, q) => { const t = st.traps[q]; if (!t) { m.visible = false; return; } const [i, j] = S.ij(t[0], t[1]); S.T.place(m, i, j); m.visible = true; }); }
  function tot() { const n = SPB.map(() => 0), tr = SPB.map(() => 0), zs = VCL.map(() => new Set()); let nt = 0;
    for (const t of st.traps) { if (!t[2]) continue; const d = det(t); if (!d) continue; nt++; d.n.forEach((v, q) => { n[q] += v; if (v) { tr[q]++; zs[C.sk[d.k]].add(q); } }); }
    const N = sum(n), H = N ? -sum(n.map((v) => (v ? v / N * Math.log(v / N) : 0))) : NaN; return { n, tr, N, H, nt, zs }; }
  const LAY = { sr: "Зүйлийн баялаг (индекс)", range: "Сонгосон зүйлийн тархалт (тохироц)", zone: "Ургамлын бүс" };
  function paintMap() {
    const sp = clamp(+P.sp, 0, 6);
    S.paint(() => { if (P.lay === "sr") S.raster(C, C.sr, "viridis", 10, 110); else if (P.lay === "range") S.raster(C, SU[sp], "heat", 0, 1); else S.cats(C, (k) => C.sk[k], VCL.map((q) => q[1])); },
      { top: (c, M) => { st.traps.forEach((t, q) => { M.pt(t, 8 * S.k, t[2] ? "#22c55e" : "#f59e0b", "#111827"); S.txt(t, String(q + 1), 13, { dy: -15 * S.k, color: "#111827", halo: "#ffffff" }); });
        for (const pa of MN.pa) S.circ(pa.at, pa.r, null, "rgba(22,101,52,.7)", 1.6); } });
    if (P.lay === "sr") ovBar(ov, LAY.sr, "viridis", 10, 110); else if (P.lay === "range") ovBar(ov, K.small ? SPB[sp].n : `${SPB[sp].n}: тархалтын тохироц`, "heat", 0, 1);
    else ovSw(ov, K, LAY.zone, VCL.map((q) => [q[0].split(" (")[0], q[1]]));
    figs.forEach((m, q) => { const on = P.lay !== "range" || q === sp; m.visible = on; flb[q].show(on && !K.small); });
  }
  function drawBoard() {
    const T0 = tot();
    BD.draw("Фото хавхны бичлэг (30 хоног) · тархалт", (c) => {
      tx(c, `Хавх ${st.traps.length} (боловсруулсан ${T0.nt}) · бичлэг ${T0.N} · Шенноны H′ = ${nf(T0.H, 2)}`, 300, 66, { s: 15, c: "#0f172a", max: 210 });
      const hd = ["Зүйл", "Төлөв", "Бичлэг", "Хавх"], xs = [30, 170, 360, 440]; hd.forEach((h, q) => tx(c, h, xs[q], 106, { s: 13, w: 700, c: "#64748b" }));
      SPB.forEach((s, q) => { const y = 136 + q * 40; c.fillStyle = q % 2 ? "#f8fafc" : "#f1f5f9"; c.fillRect(20, y - 18, 476, 38); c.fillStyle = s.c; c.fillRect(22, y - 12, 4, 26);
        tx(c, s.n, xs[0], y, { s: 15, c: "#0f172a", max: 135 }); tx(c, s.st, xs[1], y, { s: 12, w: 600, c: RARE.includes(q) ? "#b91c1c" : "#475569", max: 185 });
        tx(c, String(T0.n[q]), xs[2], y, { s: 15, c: "#0f172a" }); tx(c, String(T0.tr[q]), xs[3], y, { s: 15, c: "#0f172a" }); });
      tx(c, "H′ = −Σ pᵢ·ln pᵢ (pᵢ — зүйлийн бичлэгийн хувь)", 30, 512, { s: 13, w: 600, c: "#475569", max: 470 });
      box(c, 516, 54, 492, 250, "#f1f5f9"); tx(c, "Тархалтын талбай (тохироц ≥ 0.5), мян. км²", 530, 74, { s: 15, c: "#0f172a", max: 470 });
      hbars(c, 524, 90, 476, 200, SPB.slice(0, 7).map((s, q) => [s.n, rng[q] / 1000, s.c]), { lw: 120, s: 13, fmt: (v) => nf(v, 0) });
      box(c, 516, 312, 492, 224, "#ecfdf5"); tx(c, "Бүсээр илэрсэн зүйл (хавхаар) ба баялгийн индекс", 530, 332, { s: 15, c: "#065f46", max: 470 });
      VCL.forEach((v, q) => { const y = 362 + q * 28; c.fillStyle = v[1]; c.fillRect(532, y - 8, 14, 14); tx(c, v[0].split(" (")[0], 554, y, { s: 14, w: 600, c: "#334155", max: 170 });
        tx(c, `${T0.zs[q].size} зүйл`, 740, y, { s: 14, c: "#0f172a" }); tx(c, `индекс ${nf(zr[q], 0)}`, 860, y, { s: 14, w: 600, c: "#475569" }); });
    });
  }
  function run() {
    const todo = st.traps.filter((t) => !t[2]); if (!todo.length) { X.note(st.traps.length ? "Бүх хавхны бичлэгийг татсан — шинэ хавх байрлуул" : "Эхлээд рельеф дээр дарж хавх байрлуул", true); return; }
    for (const t of todo) { const d = det(t); t[2] = 1; if (!d) continue; const q = st.traps.indexOf(t) + 1, sp = SPB.map((s, i) => (d.n[i] ? `${s.n} ${d.n[i]}` : null)).filter(Boolean);
      X.row([q, d.a, VCL[C.sk[d.k]][0].split(" (")[0], nfK(C.z[d.k]), sp.length ? sp.join(", ") : "илрээгүй", sum(d.n), sp.length]); }
    const T0 = tot(); X.bars(SPB.map((s, q) => [s.n, T0.n[q], s.c])); if (T0.nt >= 6) X.step(2); setCams(); paintMap(); drawBoard(); X.note(`${todo.length} хавхны 30 хоногийн бичлэг татав`);
  }
  function score() {
    const T0 = tot(), rd = RARE.filter((q) => T0.n[q] > 0), zn = new Set(st.traps.filter((t) => t[2]).map((t) => { const k = cellOf(C, t[0], t[1]); return k >= 0 ? C.sk[k] : -1; }));
    const c1 = T0.nt >= 6, c2 = rd.length >= 3, c3 = zn.size >= 4, c4 = T0.H >= 1, c5 = +P.gz === rich, c6 = +P.gs === small;
    const sc = (c1 ? 15 : 0) + (c2 ? 25 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 15 : 0) + (c6 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${T0.nt} хавхны бичлэг боловсруулсан (≥ 6, 15)<br>${ok(c2)} Ховор зүйл илрүүлсэн: ${rd.length ? rd.map((q) => SPB[q].n).join(", ") : "—"} (≥ 3, 25)` +
      `<br>${ok(c3)} Хавх ${zn.size} ургамлын бүсэд (≥ 4, 15)<br>${ok(c4)} Шенноны индекс H′ = ${nf(T0.H, 2)} (≥ 1.0, 10)<br>${ok(c5)} Зүйлийн баялаг хамгийн их бүс: <b>${VCL[rich][0]}</b> (15)` +
      `<br>${ok(c6)} Хамгийн бага тархалттай: <b>${SPB[small].n}</b> — ${nfK(rng[small] / 1000)} мян. км² (20)<br>Лавлах (ойролцоо): мазаалай ≈ 50, хавтгай ≈ 800, тахь ≈ 900 (Хустай, Тахийн тал, ` +
      "Хомын тал — нутагшуулсан), цоохор ирвэс ≈ 1 000; Монголд ≈ 3 000 гаруй дээд ургамал, ≈ 140 хөхтөн, ≈ 480 шувуу бүртгэгдсэн. Тархалт, бичлэг — сургалтын загвар.");
    X.step(5);
  }
  return {
    title: "Монгол орны биологийн олон янз байдал: ховор амьтан, тархалт, фото хавх",
    goal: "<b>Ховор амьтны</b> (мазаалай, цоохор ирвэс, тахь, бөхөн, хавтгай …) ойролцоо тархалт ба <b>зүйлийн баялгийн</b> бүсчлэлийг судалж, <b>фото хавх</b>аар 30 хоногийн " +
      "бичлэг цуглуулан илрэлт, Шенноны индексийг тооцох; хамгийн баялаг бүс ба хамгийн бага тархалттай зүйлийг тогтоох.",
    kit: ["Монгол орны 3D рельеф, амьтны дүрс (загвар)", "Хөдөлгөөн мэдрэгчтэй фото хавх ×10", "GPS, газрын зураг", "Улаан номын ангилал (IUCN — ойролцоо)", "Тархалтын тохироцын бүдүүвч зураг"],
    theory: "<b>Биологийн олон янз байдал</b> — ген, зүйл, экосистемийн олон янз байдал. <b>Зүйлийн баялаг</b> S — тоолсон зүйлийн тоо; <b>Шенноны индекс</b> " +
      "H′ = −Σ pᵢ·ln pᵢ нь зүйлийн тоо ба жигд байдлыг хамтад нь илэрхийлнэ. Монголд ойт хээр, уулын бүс (Хангай, Хэнтий, Алтай) хамгийн баялаг, говьд цөөн боловч " +
      "<b>эндемик, ховор</b> зүйл (мазаалай, хавтгай) бий. <b>Фото хавх</b> — хөдөлгөөнд асдаг камер; илрэлтийн давтамж ≈ нягт × идэвх. Тархалт нь хүрээлэн буй " +
      "орчны тохироц (өндөр, бүс, голомтоос зай)-оор загварчлагдсан — ойролцоо, сургалтын.",
    safety: "Зэрлэг амьтанд ойртохгүй, тэжээхгүй; мазаалай, ирвэсний мөр харвал чимээ гарган холдо. Хавхыг ТХГН-ийн захиргааны зөвшөөрөлтэй байрлуулж, үүр, " +
      "ус уух газар руу шууд бүү чиглүүл. Говьд ус, түлш, хиймэл дагуулын утастай яв.",
    steps: ["Зүйлийн баялаг ба сонгосон зүйлийн тархалтын зургийг харна.", "Рельеф дээр дарж фото хавх байрлуулна (ялгаатай бүсэд).", "«Бичлэг татах» — 6+ хавхны 30 хоногийн илрэлт.",
      "Шенноны H′, бүсээр илэрсэн зүйлийг харьцуулна.", "Хамгийн баялаг бүс, хамгийн бага тархалттай зүйлийг сонгоно.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "lay", n: "Зураглал", opts: Object.keys(LAY).map((q) => [q, LAY[q]]), v: "sr" },
      { k: "sp", n: "Зүйл (тархалт)", opts: SPB.slice(0, 7).map((s, q) => [q, s.n]), v: 0 },
      { k: "gz", n: "Зүйлийн баялаг хамгийн их бүс", opts: [[-1, "— (сонгоогүй)"]].concat(VCL.map((v, q) => [q, v[0]])), v: -1 },
      { k: "gs", n: "Хамгийн бага тархалттай зүйл", opts: [[-1, "— (сонгоогүй)"]].concat(SPB.slice(0, 7).map((s, q) => [q, s.n])), v: -1 },
    ],
    actions: [{ k: "run", n: "Бичлэг татах", icon: "play", pri: true }, { k: "clr", n: "Хавх цэвэрлэх", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зүйл", y: "Бичлэг (30 хоног)", type: "line", series: [{ n: "Бичлэг", c: "#0f766e" }] },
    cols: ["Хавх", "Аймаг", "Бүс", "Өндөр, м", "Илэрсэн зүйл", "Бичлэг", "Зүйлийн тоо"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.traps = []; X.clearRows(); X.plotClear(); X.bars([]); X.result(null); setCams(); paintMap(); drawBoard(); },
    onParam(k) { if (k === "lay" || k === "sp") { paintMap(); X.step(0); } else { drawBoard(); X.step(4); } },
    onAction(k) {
      if (k === "run") { run(); X.step(3); }
      else if (k === "clr") { st.traps = []; X.bars([]); setCams(); paintMap(); drawBoard(); X.note("Хавхуудыг цэвэрлэв"); }
      else if (k === "chk") score();
    },
    tick() {},
    read: () => { const T0 = tot(); return [["Хавх", String(st.traps.length)], ["Боловсруулсан", String(T0.nt)], ["Нийт бичлэг", String(T0.N)], ["Илэрсэн зүйл", String(T0.n.filter((v) => v).length)],
      ["Ховор зүйл", String(RARE.filter((q) => T0.n[q]).length)], ["Шенноны H′", nf(T0.H, 2)], ["Тархалт (сонгосон)", nfK(rng[clamp(+P.sp, 0, 6)] / 1000), "мян. км²"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, traps: st.traps }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.traps = (Array.isArray(s.traps) ? s.traps.slice(0, 10) : []).filter((t) => Array.isArray(t) && t.length === 3).map((t) => [num(t[0], 85, 122, 100), num(t[1], 40, 53, 47), t[2] ? 1 : 0])
        .filter((t) => MN.inside(t[0], t[1]));
      const T0 = tot(); X.bars(T0.nt ? SPB.map((sp, q) => [sp.n, T0.n[q], sp.c]) : []); setCams(); paintMap(); drawBoard();
    },
  };
};

/* ======================= pa — тусгай хамгаалалттай газрын сүлжээ, хамрах хувь, төлөвлөлт, бүсчлэл ======================= */
const PCAT = [["дархан", "Дархан цаазат газар", "#166534"], ["байгалийн цогцолбор", "Байгалийн цогцолборт газар", "#0f766e"], ["байгалийн нөөц", "Байгалийн нөөц газар", "#65a30d"],
  ["дурсгалт", "Дурсгалт газар", "#a16207"]];
// дотоод бүсчлэл (ангиллаар): [бүсийн нэр, талбайн хувь, өнгө] — төвөөс гадагш
const PZON = { "дархан": [["Онгон бүс", 45, "#14532d"], ["Хамгаалалтын бүс", 35, "#16a34a"], ["Хязгаарлалтын бүс", 20, "#86efac"]],
  "байгалийн цогцолбор": [["Онгон бүс", 30, "#134e4a"], ["Аялал жуулчлалын бүс", 30, "#14b8a6"], ["Хязгаарлалтын бүс", 40, "#99f6e4"]],
  "байгалийн нөөц": [["Хамгаалалтын (нөөц) бүс", 60, "#4d7c0f"], ["Зохистой ашиглалтын бүс", 40, "#bef264"]], "дурсгалт": [["Дурсгалт газар (бүхэлдээ)", 100, "#ca8a04"]] };
const ZNM = { steppe: "Хээр", dsteppe: "Цөлийн хээр", desert: "Цөл", fsteppe: "Ойт хээр", taiga: "Тайга", alpine: "Өндөр уулын" }, ZCOL = ["#c2b85a", "#d8c27e", "#e8d6a8", "#6b9a45", "#2f5d34", "#9fb0c4"];
M.pa = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnc: SGGeoData алга");
  const MN = D.MN, C = cc(D), P = X.p, BASE = MN.pa.map((p) => [p.at[0], p.at[1], p.r, Math.max(0, PCAT.findIndex((c) => c[0] === p.cat))]);
  const st = { seed: seed0(), add: [], cand: [111.5, 46.5], zv: [] };   // add: [lon, lat, r, cat]
  const S = scene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж шинэ ТХГН-ий төвийг сонгоно" }), BD = board(X, K, G, "ТХГН-ий сүлжээ — дарж томоор харах"), ov = ovl(X, K);
  const all = () => BASE.concat(st.add), nameOf = (q) => (q < BASE.length ? MN.pa[q].name : `Шинэ ТХГН-${q - BASE.length + 1}`);
  const flags = Array.from({ length: 22 }, (_, q) => { const m = S.T.mark(0, 0, q < BASE.length ? "#16a34a" : "#f97316", 1.1); m.visible = false; return m; });
  const cand = S.T.mark(0, 0, "#ef4444", 1.3), hut = K.sculpt("gmnc-hut", (s) => s.box(0.12, 0.07, 0.09, 0, 0, 0, "#f5f5f4").cone(0.1, 0.05, 0, 0.07, 0, "#166534", { seg: 4, ry: Math.PI / 4 })
    .box(0.006, 0.16, 0.006, 0.08, 0, 0.05, "#57534e").box(0.05, 0.03, 0.003, 0.105, 0.13, 0.05, "#15803d")); S.T.g.add(hut); const lbl = X.label("", [0, 0, 0], { cls: "hot" });
  function cover(list) { const m = new Uint8Array(C.N); for (let k = 0; k < C.N; k++) { if (!C.inm[k]) continue; for (const p of list) if (hav([C.lon[k], C.lat[k]], p) <= p[2]) { m[k] = 1; break; } } return m; }
  function stats(list) { const m = cover(list); let a = 0; const za = ZK.map(() => 0), zt = ZK.map(() => 0);
    for (let k = 0; k < C.N; k++) { if (!C.inm[k]) continue; zt[C.zk[k]] += C.ar[k]; if (m[k]) { a += C.ar[k]; za[C.zk[k]] += C.ar[k]; } }
    const gaps = list.map((p, q) => { let b = Infinity, bi = -1; list.forEach((o, r) => { if (r === q) return; const d = Math.max(0, hav(p, o) - p[2] - o[2]); if (d < b) { b = d; bi = r; } }); return [b, bi]; });
    return { m, pct: a / C.area * 100, zp: za.map((v, i) => (zt[i] ? v / zt[i] * 100 : NaN)), gap: avg(gaps.map((g) => g[0]).filter(Number.isFinite)), gaps }; }
  const S0 = stats(BASE);
  function conflicts(p) { const dep = MN.deposits.filter((d) => hav(d.at, p) <= p[2]).map((d) => d.name), city = MN.cities.filter((c) => c.pop >= 10 && hav(c.at, p) <= p[2]).map((c) => c.name); return { dep, city }; }
  function onPick(lon, lat) { st.cand = [+lon.toFixed(3), +lat.toFixed(3)]; setScene(); paintMap(); drawBoard(); X.step(1); }
  function setScene() {
    const L0 = all(); flags.forEach((m, q) => { const p = L0[q]; if (!p) { m.visible = false; return; } const [i, j] = S.ij(p[0], p[1]); S.T.place(m, i, j); m.visible = true; });
    const [i, j] = S.ij(st.cand[0], st.cand[1]); S.T.place(cand, i, j); const sel = L0[clamp(+P.sel, 0, L0.length - 1)];
    if (sel) { const [a, b] = S.ij(sel[0], sel[1]); S.T.place(hut, a, b); hut.position.x += 0.12; const w = S.T.c2w(a, b, 0.5); lbl.pos = [w.x, w.y, w.z];
      lbl.set(`${nameOf(clamp(+P.sel, 0, L0.length - 1))} · ${PCAT[sel[3]][1]}`); }
  }
  const LAY = { net: "ТХГН-ий ангилал", zone: "Байгалийн бүс ба хамрагдсан хэсэг" };
  function paintMap() {
    const L0 = all(), s = stats(L0), sq = clamp(+P.sel, 0, L0.length - 1), sel = L0[sq];
    S.paint(() => { if (P.lay === "zone") { S.cats(C, (k) => C.zk[k], ZCOL); S.M.raster(cgrid(C, Float32Array.from(s.m, (v, k) => (C.inm[k] ? v : NaN))), (v) => (v ? [22, 101, 52, 120] : null), 1, { smooth: false });
      } },
      { top: (c, M) => {
        s.gaps.forEach(([g, r], q) => { if (r >= 0 && Number.isFinite(g)) M.line([L0[q], L0[r]].map((p) => [p[0], p[1]]), "rgba(30,64,175,.55)", 1.6 * S.k, [6 * S.k, 5 * S.k]); });
        L0.forEach((p, q) => { const col = PCAT[p[3]][2], nw = q >= BASE.length; S.circ(p, p[2], col + (P.lay === "zone" ? "00" : "88"), nw ? "#ea580c" : col, nw ? 3 : 2);
          if (p[2] >= 30 || nw) S.txt(p, nameOf(q).split(" (")[0], 12, { dy: -14 * S.k, color: "#052e16", halo: "#ffffff" }); });
        if (sel) { const zs = PZON[PCAT[sel[3]][0]]; let acc = 100; for (const z of zs) { S.circ(sel, sel[2] * Math.sqrt(acc / 100), z[2] + "cc", "#1f2937", 1.2); acc -= z[1]; } }
        S.circ(st.cand, +P.r, null, "#dc2626", 2.4); M.pt(st.cand, 7 * S.k, "#dc2626", "#ffffff");
        for (const d of MN.deposits) M.pt(d.at, 5 * S.k, "#111827", "#fbbf24"); } });
    if (P.lay === "net") ovSw(ov, K, LAY.net, PCAT.map((c) => [c[1].split(" ")[0], c[2]])); else ovSw(ov, K, LAY.zone, ZK.map((z, q) => [ZNM[z], ZCOL[q]]));
    X.bars(ZK.map((z, q) => [ZNM[z], Math.round(s.zp[q] * 10) / 10, ZCOL[q]]));
  }
  function drawBoard() {
    const L0 = all(), s = stats(L0), sq = clamp(+P.sel, 0, L0.length - 1), sel = L0[sq], cf = conflicts([st.cand[0], st.cand[1], +P.r]);
    BD.draw(`ТХГН: хамрах хувь ${nf(s.pct, 1)} % (зорилт 30 %)`, (c) => {
      box(c, 16, 54, 488, 236, "#f1f5f9"); tx(c, "Байгалийн бүсээр хамрагдсан хувь", 300, 74, { s: 15, c: "#0f172a", max: 200 });
      hbars(c, 24, 92, 472, 186, ZK.map((z, q) => [ZNM[z], s.zp[q], ZCOL[q]]), { lw: 110, s: 14, max: 60, line: 30, fmt: (v) => nf(v, 1) + " %" });
      tx(c, "Ангилал", 30, 314, { s: 15, c: "#0f172a" }); PCAT.forEach((p, q) => { const L1 = L0.filter((x) => x[3] === q), a = sum(L1.map((x) => Math.PI * x[2] * x[2]));
        c.fillStyle = p[2]; c.fillRect(30, 334 + q * 30, 16, 16); tx(c, `${p[1]}: ${L1.length} · ${nfK(a / 1000)} мян. км²`, 56, 342 + q * 30, { s: 14, w: 600, c: "#334155", max: 440 }); });
      tx(c, `Ойрын хөрш хүртэлх дундаж зай (захаас): ${nfK(s.gap)} км (анх ${nfK(S0.gap)} км)`, 30, 474, { s: 14, c: "#1e40af", max: 470 });
      tx(c, `Анхны сүлжээ: ${BASE.length} газар, ${nf(S0.pct, 1)} % · нэмсэн: ${st.add.length}`, 30, 500, { s: 14, w: 600, c: "#475569", max: 470 });
      box(c, 516, 54, 492, 220, "#fff7ed"); tx(c, "Шинэ ТХГН-ий санал (улаан тойрог)", 530, 74, { s: 15, c: "#9a3412", max: 470 });
      const ar = Math.PI * (+P.r) ** 2, zn = MN.zoneAt(st.cand[0], st.cand[1]);
      [["Төв", `${nf(st.cand[0], 2)}° з.у., ${nf(st.cand[1], 2)}° х.ө. — ${MN.aimagAt(st.cand[0], st.cand[1])?.name || "—"}`], ["Радиус / талбай", `${+P.r} км · ${nfK(ar / 1000)} мян. км²`],
        ["Бүс, ангилал", `${zn ? zn.name : "—"} · ${PCAT[+P.cat] ? PCAT[+P.cat][1] : "—"}`], ["Ордтой давхцал", cf.dep.length ? cf.dep.join(", ") : "үгүй"], ["Хот, сууринтай",
          cf.city.length ? cf.city.join(", ") : "үгүй"]]
        .forEach(([a, b], r) => { tx(c, a, 530, 104 + r * 34, { s: 13, w: 600, c: "#64748b", max: 130 }); tx(c, b, 664, 104 + r * 34, { s: 14, c: r >= 3 && b !== "үгүй" ? "#b91c1c" : "#0f172a", max: 336 }); });
      box(c, 516, 282, 492, 254, "#ecfdf5"); if (sel) { const zs = PZON[PCAT[sel[3]][0]]; tx(c, `Дотоод бүсчлэл: ${nameOf(sq)}`, 530, 302, { s: 15, c: "#065f46", max: 470 });
        tx(c, PCAT[sel[3]][1], 530, 326, { s: 13, w: 600, c: "#475569", max: 470 }); let x = 540; const tw = 452;
        zs.forEach((z) => { const w = tw * z[1] / 100; c.fillStyle = z[2]; c.fillRect(x, 344, w, 26); x += w; });
        zs.forEach((z, r) => { c.fillStyle = z[2]; c.fillRect(540, 388 + r * 30, 14, 14); tx(c, `${z[0]} — ${z[1]} % (${nfK(Math.PI * sel[2] * sel[2] * z[1] / 100)} км²)`, 562, 395 + r * 30, { s: 14, w: 600,
          c: "#334155", max: 430 }); });
        tx(c, "Онгон бүсэд аж ахуйн үйл ажиллагаа хориотой; хязгаарлалтын бүсэд уламжлалт мал аж ахуй зөвшөөрнө.", 530, 512, { s: 12, w: 600, c: "#64748b", max: 470 }); }
    });
  }
  function add() {
    if (st.add.length >= 8) { X.note("8 хүртэл шинэ ТХГН нэмнэ", true); return; } const p = [st.cand[0], st.cand[1], +P.r, clamp(+P.cat, 0, 3)];
    if (all().some((o) => hav(o, p) < Math.max(o[2], p[2]) * 0.5)) { X.note("Одоо байгаа ТХГН-тэй их давхцаж байна — өөр газар сонго", true); return; }
    const before = stats(all()).pct; st.add.push(p); const s = stats(all()), cf = conflicts(p), zn = MN.zoneAt(p[0], p[1]);
    X.row([BASE.length + st.add.length, PCAT[p[3]][1], `${nf(p[0], 2)}, ${nf(p[1], 2)}`, p[2], nf(Math.PI * p[2] * p[2] / 1000, 1), zn ? zn.name : "—",
      cf.dep.length + cf.city.length ? [...cf.dep, ...cf.city].join(", ") : "үгүй", `+${nf(s.pct - before, 1)} → ${nf(s.pct, 1)}`]);
    X.setParam("sel", BASE.length + st.add.length - 1); if (s.pct >= 30) X.step(2); setScene(); paintMap(); drawBoard();
    X.note(cf.dep.length + cf.city.length ? `Анхаар: ${[...cf.dep, ...cf.city].join(", ")}-тай давхцаж байна` : `Нэмэв: хамрах хувь ${nf(s.pct, 1)} %`, !!(cf.dep.length + cf.city.length));
  }
  function score() {
    const s = stats(all()), cfN = st.add.reduce((n, p) => n + conflicts(p).dep.length + conflicts(p).city.length, 0), zmin = Math.min(...s.zp.filter(Number.isFinite));
    const c1 = s.pct >= 30, c2 = zmin >= 12, c3 = st.add.length > 0 && cfN === 0, c4 = st.add.length > 0 && s.gap <= S0.gap * 0.9, c5 = new Set(st.zv).size >= 2;
    const sc = (c1 ? 30 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Хамрах хувь ${nf(s.pct, 1)} % (анх ${nf(S0.pct, 1)} %, зорилт ≥ 30 %, 30)` +
      `<br>${ok(c2)} Бүх байгалийн бүс ≥ 12 % хамрагдсан — хамгийн бага ${nf(zmin, 1)} % (${ZNM[ZK[s.zp.indexOf(zmin)]]}, 20)` +
      `<br>${ok(c3)} Шинэ ТХГН орд, хоттой давхцаагүй (${cfN} зөрчил, 20)<br>${ok(c4)} Сүлжээний холбоос: дундаж зай ${nfK(s.gap)} км ≤ ${nfK(S0.gap * 0.9)} км (15)` +
      `<br>${ok(c5)} 2-оос доошгүй ангиллын дотоод бүсчлэлийг харсан (15)<br>Лавлах (ойролцоо): Монголын ТХГН нутгийн ≈ 21 %-ийг (2023) эзэлдэг; Куньмин–Монреалийн ` +
      "зорилт — 2030 онд хуурай газрын 30 % («30×30»). Тойрог хил, талбай — бүдүүвч, сургалтын.");
    X.step(5);
  }
  return {
    title: "Монгол орны тусгай хамгаалалттай газар: сүлжээ, хамрах хувь, бүсчлэл",
    goal: "<b>ТХГН-ий сүлжээ</b>ний ангилал, байршил, <b>хамрах хувь</b>, байгалийн бүсийн <b>төлөөлөл</b>, газруудын хоорондын зайг шинжилж, шинэ ТХГН төлөвлөн " +
      "<b>30 %</b>-ийн зорилтод хүргэх (ордын талбай, хот суурьтай зөрчилгүй); дотоод <b>бүсчлэл</b>ийг тайлбарлах.",
    kit: ["Монгол орны 3D рельеф, ТХГН-ий туг, хамгаалагчийн байр (загвар)", "ТХГН-ий бүдүүвч хил (D.MN.pa — тойрог)", "Байгалийн бүсийн зураг", "Ашигт малтмалын ордын байршил",
      "Хот, суурины байршил"],
    theory: "Монголд ТХГН 4 ангилалтай: <b>дархан цаазат газар</b> (онгон байдлыг хадгалах), <b>байгалийн цогцолборт газар</b> (байгаль, түүх, соёл, аялал), " +
      "<b>байгалийн нөөц газар</b>, <b>дурсгалт газар</b>. Сүлжээ үр дүнтэй байхын тулд: талбай хангалттай, бүх байгалийн бүсийг <b>төлөөлсөн</b>, газрууд хоорондоо " +
      "<b>холбогдсон</b> (шилжилтийн зам), хүний үйл ажиллагаатай зөрчил бага байна. Дотоод бүсчлэл: онгон, хамгаалалтын (аялал), хязгаарлалтын бүс.<br>" +
      "Хил нь бүдүүвч тойрог, хамрах хувь нь 96 × 46 тороор тооцсон — ойролцоо, сургалтын.",
    safety: "ТХГН-д зөвшөөрөлгүй орохгүй, онгон бүсэд хөдөлгөөн хязгаарлагдана. Гал түлэх, ан агнах, ургамал түүхийг хориглоно. Хээрийн ажилд хамгаалагчтай хамт, " +
      "тогтоосон замаар явна.",
    steps: ["Одоогийн ТХГН-ий ангилал, хамрах хувь, бүсийн төлөөллийг үнэлнэ.", "Дутуу төлөөлөгдсөн бүсэд рельеф дээр дарж шинэ ТХГН-ий төвийг сонгоно.",
      "Радиус, ангиллыг тохируулж «ТХГН нэмэх» — 30 %-д хүрэх.", "Ордын талбай, хоттой давхцал ба сүлжээний холбоосыг шалгана.", "Дотоод бүсчлэлийг 2-оос доошгүй ангиллаар харна.",
      "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "lay", n: "Зураглал", opts: Object.keys(LAY).map((q) => [q, LAY[q]]), v: "net" },
      { k: "r", n: "Шинэ ТХГН-ий радиус", u: "км", min: 20, max: 150, step: 10, v: 80 },
      { k: "cat", n: "Шинэ ТХГН-ий ангилал", opts: PCAT.map((c, q) => [q, c[1]]), v: 1 },
      { k: "sel", n: "Бүсчлэл харах газар", opts: MN.pa.map((p, q) => [q, p.name]).concat(Array.from({ length: 8 }, (_, q) => [BASE.length + q, `Шинэ ТХГН-${q + 1}`])), v: 0 },
    ],
    actions: [{ k: "add", n: "ТХГН нэмэх", icon: "plus", pri: true }, { k: "undo", n: "Сүүлийнхийг хасах", icon: "minus" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Байгалийн бүс", y: "Хамрагдсан, %", type: "line", series: [{ n: "Хамрах хувь", c: "#166534" }], lines: [{ y: 30, n: "30 %", c: "#dc2626" }] },
    cols: ["№", "Ангилал", "Төв (з.у., х.ө.)", "r, км", "Талбай, мян. км²", "Бүс", "Зөрчил", "Хамрах хувь, %"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.add = []; st.cand = [111.5, 46.5]; st.zv = [BASE[0][3]]; X.clearRows(); X.result(null); X.setParam("sel", 0); setScene(); paintMap(); drawBoard(); X.step(0); },
    onParam(k) {
      if (k === "sel") { const L0 = all(), q = +P.sel; if (q >= L0.length) { X.note("Энэ шинэ ТХГН-ийг хараахан нэмээгүй", true); } else { const c0 = L0[q][3]; if (!st.zv.includes(c0)) st.zv.push(c0);
        if (st.zv.length >= 2) X.step(4); } }
      if (k === "r" || k === "cat") X.step(3); setScene(); paintMap(); drawBoard();
    },
    onAction(k) {
      if (k === "add") add();
      else if (k === "undo") { if (!st.add.length) { X.note("Хасах шинэ ТХГН алга", true); return; } st.add.pop(); X.setParam("sel", 0); setScene(); paintMap(); drawBoard(); }
      else if (k === "chk") score();
    },
    tick() {},
    read: () => { const s = stats(all()); return [["Хамрах хувь", nf(s.pct, 1), "%"], ["ТХГН-ий тоо", String(all().length)], ["Шинэ ТХГН", String(st.add.length)],
      ["Хамгийн бага бүс", nf(Math.min(...s.zp.filter(Number.isFinite)), 1), "%"], ["Дундаж зай", nfK(s.gap), "км"], ["Саналын радиус", String(+P.r), "км"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, add: st.add, cand: st.cand, zv: st.zv }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.add = (Array.isArray(s.add) ? s.add.slice(0, 8) : []).filter((p) => Array.isArray(p) && p.length === 4).map((p) => [num(p[0], 85, 122, 100), num(p[1], 40, 53, 47), num(p[2], 20, 150, 50), intIn(p[3], 0, 3, 1)]);
      st.cand = Array.isArray(s.cand) && s.cand.length === 2 ? [num(s.cand[0], 85, 122, 111.5), num(s.cand[1], 40, 53, 46.5)] : st.cand;
      st.zv = (Array.isArray(s.zv) ? s.zv.slice(0, 4) : []).filter((q) => intIn(q, 0, 3, -1) >= 0); setScene(); paintMap(); drawBoard();
    },
  };
};

/* ======================= pchg — бэлчээрийн ургамлын бүрхэвчийн өөрчлөлт: NDVI цуваа, хандлага, малын тоо ======================= */
const Y0 = 2000, NY = 25;
// улсын малын тоо, сая толгой (ойролцоо; 2010, 2024 — зудын жил) ба хур тунадасны аномали (хувь, сургалтын)
const LIV = [30.2, 26.1, 23.9, 25.4, 28.0, 30.4, 34.8, 40.3, 43.3, 44.0, 32.7, 36.3, 40.9, 45.1, 51.9, 56.0, 61.5, 66.2, 66.5, 70.9, 67.1, 67.3, 71.1, 64.7, 57.0];
const PAN = [-0.12, -0.2, -0.28, 0.18, -0.05, 0.02, 0, -0.22, 0.05, -0.12, 0.04, 0.06, 0.24, 0.18, -0.02, -0.22, 0.02, -0.3, 0.2, 0.04, -0.06, 0.12, 0.08, 0.1, 0];
const TCL = [["Доройтол", "#b91c1c"], ["Тогтвортой", "#a3a3a3"], ["Сайжрал", "#15803d"]];
M.pchg = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnc: SGGeoData алга");
  const MN = D.MN, C = cc(D), P = X.p, A = AIM(D), PA = pastAimag(C, D), st = { seed: seed0(), done: [], seen: 0, play: false, acc: 0 };
  const S = scene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — аймаг дээр дарж NDVI цувааг харна" }), BD = board(X, K, G, "NDVI ба малын тоо — дарж томоор харах"), ov = ovl(X, K);
  const base = A.map((a, q) => { const v = cmean(C, C.nv, (k) => C.ai[k] === q); return Number.isFinite(v) ? v : 0.3; }), share = PA.map((p) => p.ls / sum(PA.map((x) => x.ls)));
  let ND = null;   // ND[a][y]
  const ld = (q) => PA[q].ls / PA[q].cap;   // бэлчээрийн ачаалал (сургалтын)
  function mkData() { const R = rx(hash(st.seed, 21)), reg = {}; for (const r of ["баруун", "хангай", "төв", "зүүн", "говь"]) reg[r] = PAN.map(() => 0.07 * R.g());
    ND = A.map((a, q) => { const sens = a.region === "говь" ? 0.95 : a.region === "баруун" ? 0.8 : a.region === "зүүн" ? 0.7 : 0.6, tr = -0.13 * (ld(q) - 1) - 0.015 + 0.03 * R.g();
      return PAN.map((p, y) => Math.round(clamp(base[q] * (1 + sens * (p + reg[a.region][y]) + tr * (y - 12) / 12 + 0.03 * R.g()), 0.02, 0.85) * 1000) / 1000); }); }
  function trend(q) { const pts = ND[q].map((v, y) => [Y0 + y, v]), f = lfit(pts), m = avg(ND[q]), rel = f.b * 10 / m * 100, sig = Math.abs(f.t) >= 2.07;
    return { f, m, rel, sig, cls: !sig ? 1 : rel < 0 ? 0 : 2, lg: (LIV[NY - 1] / LIV[0] - 1) * 100 }; }
  const natN = () => PAN.map((_, y) => sum(A.map((a, q) => ND[q][y] * a.area)) / sum(A.map((a) => a.area)));
  /* 3D: аймгийн төвд малын тооны багана (InstancedMesh) */
  const cols = K.inst(K.boxGeo(), A.length, { r: 0.6 }), lbl = X.label("", [0, 0, 0], { cls: "hot" }), yl = X.label("", [0, 0, 0]);
  const yrI = () => clamp(Math.round(+P.yr) - Y0, 0, NY - 1), aI = () => clamp(+P.aim, 0, A.length - 1);
  function setCols() { const y = yrI(); A.forEach((a, q) => { const w = S.w(a.at[0], a.at[1], 0), h = 0.02 + LIV[y] * share[q] * 0.09, dn = st.done.includes(q);
    cols.set(q, w.x, w.y, w.z, q === aI() ? 0.13 : 0.09, h, q === aI() ? 0.13 : 0.09); cols.color(q, dn ? TCL[trend(q).cls][1] : q === aI() ? "#f59e0b" : "#64748b"); });
    const a = A[aI()], w = S.w(a.at[0], a.at[1], 0.12 + LIV[y] * share[aI()] * 0.09); lbl.pos = [w.x, w.y, w.z]; lbl.set(`${a.name} ${Y0 + y}: NDVI ${nf(ND[aI()][y], 3)} · мал ${nfK(LIV[y] * share[aI()] * 1000)} мян.`);
    yl.pos = [-5.2, S.top + 0.4, -2.0]; yl.set(`${Y0 + y} он`); }
  function onPick(lon, lat) { const k = cellOf(C, lon, lat); if (k < 0 || C.ai[k] < 0 || C.ai[k] >= A.length) { X.note("Аймгийн нутаг дээр дарна уу (Улаанбаатарыг оруулаагүй)", true); return; } X.setParam("aim",
    C.ai[k]); upd(); X.step(0); }
  const LAY = { ndvi: "NDVI (7–8-р сарын дээд утга)", trend: "NDVI-ийн хандлага (тооцсон аймаг)" }, NCM = rampF(["#8c510a", "#d8b365", "#f6e8c3", "#c7eae5", "#5ab4ac", "#01665e"], 0, 0.7);
  function paintMap() {
    const y = yrI();
    S.paint(() => { if (P.lay === "ndvi") { const a = new Float32Array(C.N).fill(NaN); for (let k = 0; k < C.N; k++) if (C.inm[k] && C.ai[k] >= 0 && C.ai[k] < A.length) a[k] = C.nv[k] * ND[C.ai[k]][y] / base[C.ai[k]];
        S.M.raster(cgrid(C, a), NCM, 1, { smooth: true }); }
      else A.forEach((a, q) => { const dn = st.done.includes(q), t = dn ? trend(q) : null; for (const pl of a.polys) S.M.poly(pl, dn ? TCL[t.cls][1] + "cc" : "rgba(148,163,184,.5)", null); }); },
    { ac: "rgba(30,41,59,.5)", top: (c, M) => { for (const pl of A[aI()].polys) M.poly(pl, null, "#111827", 4 * S.k);
      if (P.lay === "trend") st.done.forEach((q) => S.txt(A[q].at, `${trend(q).rel > 0 ? "+" : ""}${nf(trend(q).rel, 1)} %`, 14, { color: "#111827", halo: "#ffffff" })); } });
    if (P.lay === "ndvi") ovBar(ov, K.small ? `NDVI ${Y0 + y}` : `${LAY.ndvi}, ${Y0 + y}`, NCM, 0, 0.7); else ovSw(ov, K, "Хандлага (%/10 жил)", TCL.map((t) => [t[0], t[1]]));
  }
  function upd() { setCols(); paintMap(); drawBoard(); X.chartCfg({ series: [{ n: `${A[aI()].name} NDVI`, c: "#0f766e" }, { n: "Шугаман хандлага", c: "#dc2626" }] });
    X.plotSet(0, ND[aI()].map((v, y) => [Y0 + y, v])); if (st.done.includes(aI())) { const t = trend(aI()); X.plotSet(1, [[Y0, t.f.a + t.f.b * Y0], [Y0 + NY - 1, t.f.a + t.f.b * (Y0 + NY - 1)]]); } else X.plotSet(1,
      []); }
  function drawBoard() {
    const q = aI(), y = yrI(), nd = ND[q], hs = LIV.map((v) => v * share[q] * 1000), t = st.done.includes(q) ? trend(q) : null;
    BD.draw(`${A[q].name}: NDVI ба малын тоо, ${Y0}–${Y0 + NY - 1}`, (c) => {
      const x0 = 70, x1 = 600, y0 = 470, ph = 360, bw = (x1 - x0) / NY, hm = Math.max(...hs) * 1.1, nm = Math.max(0.1, ...nd) * 1.15, xx = (i) => x0 + (i + 0.5) * bw;
      hs.forEach((v, i) => { const h = ph * v / hm; c.fillStyle = i === y ? "#f59e0b" : PAN[i] <= -0.2 ? "#fca5a5" : "#cbd5e1"; c.fillRect(x0 + i * bw + 2, y0 - h, bw - 4, h); });
      c.strokeStyle = "#0f766e"; c.lineWidth = 3; c.beginPath(); nd.forEach((v, i) => { const Y1 = y0 - ph * v / nm; if (i) c.lineTo(xx(i), Y1); else c.moveTo(xx(i), Y1); }); c.stroke();
      if (t) { c.strokeStyle = "#dc2626"; c.lineWidth = 2; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(xx(0), y0 - ph * (t.f.a + t.f.b * Y0) / nm); c.lineTo(xx(NY - 1),
        y0 - ph * (t.f.a + t.f.b * (Y0 + NY - 1)) / nm); c.stroke(); c.setLineDash([]); }
      for (const yy of [0, 5, 10, 15, 20, 24]) tx(c, String(Y0 + yy), xx(yy), y0 + 14, { s: 12, a: "center", c: "#475569" });
      for (const v of ticks(0, nm, 4)) tx(c, nf(v, 2), x0 - 6, y0 - ph * v / nm, { s: 12, a: "right", c: "#0f766e" }); for (const v of ticks(0, hm, 4)) tx(c, nfK(v), x1 + 6, y0 - ph * v / hm, { s: 12, c: "#475569" });
      tx(c, "NDVI", x0 - 8, 92, { s: 13, a: "right", c: "#0f766e" }); tx(c, "Мал, мян. толгой", x1 + 2, 92, { s: 13, c: "#475569", max: 120 });
      tx(c, "Ягаан багана — гантай жил (хур ≤ −20 %); шар — сонгосон он", x0, 512, { s: 12, w: 600, c: "#64748b", max: 520 });
      box(c, 730, 54, 278, 482, "#f1f5f9"); tx(c, "Тооцсон хандлага", 744, 74, { s: 15, c: "#0f172a", max: 250 });
      st.done.slice(-11).forEach((q2, r) => { const t2 = trend(q2), yy = 104 + r * 32; c.fillStyle = TCL[t2.cls][1]; c.fillRect(744, yy - 8, 12, 16);
        tx(c, A[q2].name, 762, yy, { s: 13, c: "#0f172a", max: 120 }); tx(c, `${t2.rel > 0 ? "+" : ""}${nf(t2.rel, 1)} % · t ${nf(t2.f.t, 1)}`, 1000, yy, { s: 12, w: 600, c: "#334155", a: "right", max: 130 }); });
      if (!st.done.length) tx(c, "«Хандлага тооцох» — аймгаар", 744, 110, { s: 13, w: 600, c: "#64748b", max: 250 });
      if (t) tx(c, `${A[q].name}: ${nf(t.f.b * 10, 3)} NDVI/10 жил (${nf(t.rel, 1)} %), r² ${nf(t.f.r2, 2)} — ${TCL[t.cls][0]}`, 744, 486, { s: 12, w: 600, c: TCL[t.cls][1], max: 256 });
      tx(c, "|t| ≥ 2.07 (n = 25, 95 %) — ач холбогдолтой", 744, 512, { s: 11, w: 600, c: "#64748b", max: 256 });
    });
  }
  function calc() {
    const q = aI(); if (st.done.includes(q)) { X.note("Энэ аймгийн хандлагыг тооцсон", true); return; } st.done.push(q); const t = trend(q), d = ND[q];
    X.row([A[q].name, A[q].region, nf(t.m, 3), nf(t.f.b * 10, 3), nf(t.rel, 1), nf(t.f.r2, 2), nf(t.f.t, 2),
      `${nf((d.slice(-5).reduce((s, v) => s + v, 0) / 5) / (d.slice(0, 5).reduce((s, v) => s + v, 0) / 5) * 100 - 100, 1)} %`, TCL[t.cls][0]]);
    if (st.done.length >= 6) X.step(2); X.step(1); upd(); X.note(`${A[q].name}: ${nf(t.rel, 1)} %/10 жил — ${TCL[t.cls][0]}`);
  }
  function score() {
    const T = A.map((_, q) => trend(q)), dec = T.reduce((b, t, q) => (t.rel < T[b].rel ? q : b), 0), nn = natN(), dry = nn.indexOf(Math.min(...nn)), reg = new Set(st.done.map((q) => A[q].region));
    const r = corr(T.map((t) => t.rel), A.map((_, q) => ld(q))), sign = r < -0.2 ? "neg" : r > 0.2 ? "pos" : "none";
    const c1 = st.done.length >= 6, c2 = reg.size >= 3, c3 = +P.gd === dec, c4 = +P.gy === Y0 + dry, c5 = P.gs === sign, c6 = !!st.seen;
    const sc = (c1 ? 20 : 0) + (c2 ? 10 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0) + (c6 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${st.done.length} аймгийн хандлага тооцсон (≥ 6, 20)<br>${ok(c2)} ${reg.size} бүсийн аймаг (≥ 3, 10)` +
      `<br>${ok(c3)} Хамгийн хүчтэй бууралт: <b>${A[dec].name}</b> ${nf(T[dec].rel, 1)} %/10 жил (20)<br>${ok(c4)} Улсын дундаж NDVI хамгийн бага он: <b>${Y0 + dry}</b> (20)` +
      `<br>${ok(c5)} NDVI-ийн хандлага ба бэлчээрийн ачаалал: r = ${nf(r, 2)} — ${sign === "neg" ? "сөрөг" : sign === "pos" ? "эерэг" : "сул"} хамаарал (20)` +
      `<br>${ok(c6)} Хандлагын зураглалыг харсан (10)<br>Лавлах (ойролцоо): малын тоо 2000 онд ≈ 30 сая → 2022 онд ≈ 71 сая толгой; 2000–2002, 2010, 2024 оны зуд, ` +
      "2002, 2007, 2015, 2017 оны ган. Бэлчээрийн доройтлыг уур амьсгал (хур) ба малын ачаалал хамтдаа нөхцөлдүүлдэг. NDVI цуваа — сургалтын загвар.");
    X.step(5);
  }
  return {
    title: "Монгол орны бэлчээрийн өөрчлөлт: NDVI цуваа, хандлага, малын тоо",
    goal: "2000–2024 оны <b>NDVI</b> (ургамлын индекс)-ийн цувааг аймгаар шинжилж <b>шугаман хандлага</b> (налалт, r², t)-г тооцох, <b>малын тоо</b> ба гантай жилтэй " +
      "харьцуулан бэлчээрийн <b>доройтол</b>, тогтвортой, сайжирсан аймгийг ялгах; хамгийн хуурай жил ба ачааллын нөлөөг тогтоох.",
    kit: ["Монгол орны 3D рельеф, аймгийн малын тооны багана", "Хиймэл дагуулын NDVI цуваа (7–8-р сарын дээд утга, сургалтын)", "Улсын малын тооллогын цуваа (ойролцоо)",
      "Шугаман регресс (OLS), t-шинжүүр"],
    theory: "<b>NDVI</b> = (NIR − Red)/(NIR + Red): ногоон ургамал улаан гэрлийг шингээж, ойрын хэт улаан туяаг ойлгоно; бэлчээрт 0.1–0.6. Олон жилийн цувааны " +
      "<b>хандлага</b> — OLS налалт b (NDVI/жил), харьцангуй өөрчлөлт = 10·b/дундаж (%/10 жил); ач холбогдол t = b/SE(b), n = 25-д |t| ≥ 2.07. Жилээс жилийн " +
      "хэлбэлзлийг хур тунадас (ган) тодорхойлдог бол урт хугацааны бууралтад <b>малын ачаалал</b> нөлөөлнө.<br>Цуваа нь хур тунадасны аномали + ачаалал + санамсаргүй " +
      "хэлбэлзлээр (seed) загварчлагдсан — сургалтын.",
    safety: "Хээрийн баталгаажуулалтад (NDVI-г газар дээр шалгах) малчдын зөвшөөрөлтэй, зам дагуу яв. Зуны халуунд ус, малгай, нарны тос ав; аянга цахилгаантай үед " +
      "задгай талд машиндаа хүлээ.",
    steps: ["Аймаг сонгож NDVI ба малын тооны цувааг харьцуулна (он гулсуураар).", "«Хандлага тооцох» — налалт, r², t, ангилал.", "3-аас доошгүй бүсийн 6+ аймгийг шинжилнэ.",
      "Хандлагын зураглалаар доройтсон аймгуудыг харна.", "Хамгийн их бууралттай аймаг, хамгийн хуурай он, ачааллын нөлөөг сонгоно.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "lay", n: "Зураглал", opts: Object.keys(LAY).map((q) => [q, LAY[q]]), v: "ndvi" },
      { k: "aim", n: "Аймаг", opts: A.map((a, q) => [q, a.name]), v: 12 },
      { k: "yr", n: "Он", min: Y0, max: Y0 + NY - 1, step: 1, v: 2017 },
      { k: "gd", n: "Хамгийн хүчтэй бууралттай аймаг", opts: [[-1, "— (сонгоогүй)"]].concat(A.map((a, q) => [q, a.name])), v: -1 },
      { k: "gy", n: "Хамгийн хуурай (NDVI бага) он", opts: [[-1, "— (сонгоогүй)"]].concat(PAN.map((_, y) => [Y0 + y, String(Y0 + y)])), v: -1 },
      { k: "gs", n: "NDVI-ийн хандлага ба малын ачаалал", opts: [["", "— (сонгоогүй)"], ["neg", "Сөрөг хамааралтай"], ["pos", "Эерэг хамааралтай"], ["none", "Хамааралгүй"]], v: "" },
    ],
    actions: [{ k: "calc", n: "Хандлага тооцох", icon: "chart", pri: true }, { k: "play", n: "Он тоглуулах", icon: "play" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "NDVI", type: "both", series: [{ n: "NDVI", c: "#0f766e" }, { n: "Шугаман хандлага", c: "#dc2626" }] },
    cols: ["Аймаг", "Бүс", "NDVI дундаж", "Налалт /10 жил", "%/10 жил", "r²", "t", "2020–24 / 2000–04", "Ангилал"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.done = []; st.seen = 0; st.play = false; X.clearRows(); X.plotClear(); X.result(null); mkData(); upd(); },
    onParam(k) {
      if (k === "yr") { setCols(); paintMap(); drawBoard(); } else if (k === "aim") { upd(); X.step(0); } else if (k === "lay") { if (P.lay === "trend") { st.seen = 1; X.step(3); } paintMap(); }
      else { drawBoard(); X.step(4); }
    },
    onAction(k) {
      if (k === "calc") calc(); else if (k === "play") { st.play = !st.play; X.act("play", { n: st.play ? "Зогсоох" : "Он тоглуулах", icon: st.play ? "pause" : "play" }); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (!st.play) return; st.acc += dt; if (st.acc < 0.45) return; st.acc = 0; const y = Math.round(+P.yr) + 1; X.setParam("yr", y > Y0 + NY - 1 ? Y0 : y); setCols(); paintMap();
      drawBoard(); },
    read: () => { const q = aI(), y = yrI(), t = st.done.includes(q) ? trend(q) : null; return [["Аймаг", A[q].name], ["Он", String(Y0 + y)], ["NDVI", nf(ND[q][y], 3)],
      ["Мал (аймаг)", nfK(LIV[y] * share[q] * 1000), "мян. толгой"], ["Хур тунадасны аномали", nf(PAN[y] * 100, 0), "%"], ["Хандлага", t ? nf(t.rel, 1) : "—", "%/10 жил"],
      ["Тооцсон аймаг", String(st.done.length)]]; },
    busy: () => st.play,
    snap: () => pack({ seed: st.seed, done: st.done, seen: st.seen }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.done = [...new Set((Array.isArray(s.done) ? s.done.slice(0, 21) : []).filter((q) => intIn(q, 0, A.length - 1, -1) >= 0))]; st.seen = s.seen ? 1 : 0; mkData(); upd();
    },
  };
};

/* ======================= mon — хиймэл дагуулын мониторинг: цас, NDVI, ус, түймэр, LST + хээрийн баталгаажуулалт ======================= */
// индикатор: [түлхүүр, нэр, нэгж, өнгөний шат, lo, hi, газрын шуугиан, дагуулын хазайлт, дагуулын шуугиан]
const IND = [["snow", "Цасан бүрхүүл", "хувь", ["#1f2937", "#475569", "#94a3b8", "#e2e8f0", "#ffffff"], 0, 1, 0.05, 0.04, 0.08],
  ["ndvi", "Ургамлын индекс NDVI", "", ["#8c510a", "#d8b365", "#f6e8c3", "#80cdc1", "#018571"], -0.05, 0.7, 0.02, -0.02, 0.03],
  ["water", "Усны индекс (NDWI)", "", ["#a16207", "#e7d6a8", "#e0f2fe", "#38bdf8", "#1e3a8a"], -0.4, 0.7, 0.03, 0, 0.05],
  ["fire", "Түймрийн халуун цэг", "цэг", null, 0, 1, 0, 0, 0],
  ["lst", "Газрын гадаргын температур (LST, өдөр)", "°C", ["#313695", "#74add1", "#ffffbf", "#f46d43", "#a50026"], -35, 50, 1, 1.8, 1.5]];
const YTYP = [["norm", "Хэвийн жил"], ["drought", "Гантай жил"], ["snowy", "Их цастай жил (зудын эрсдэл)"]];
const FIREB = [2, 4, 25, 70, 55, 10, 6, 8, 25, 40, 12, 3];   // хэвийн жилийн сарын халуун цэг (сургалтын)
M.mon = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnc: SGGeoData алга");
  const MN = D.MN, C = cc(D), P = X.p, ST = MN.stations, st = { seed: seed0(), ms: [], seen: [0, 0, 0, 0, 0], rep: 0, t: 0 };   // ms: [инд, сар, станц]
  const S = scene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж ойрын хяналтын цэгийг сонгоно" }), BD = board(X, K, G, "Хиймэл дагуулын мониторинг — дарж томоор харах"), ov = ovl(X, K);
  const lake = new Uint8Array(C.N); for (let k = 0; k < C.N; k++) if (C.inm[k]) for (const l of MN.lakes) { const p = [C.lon[k], C.lat[k]];
    if (l.poly ? GK.pip(p, l.poly) : hav(p, l.at) <= Math.sqrt(l.area / Math.PI) + 8) { lake[k] = 1; break; } }
  const yt = () => { const R = rx(hash(st.seed, 31)), u = R(); return u < 0.4 ? 0 : u < 0.7 ? 1 : 2; };
  const mI = () => clamp(Math.round(+P.m) - 1, 0, 11), iI = () => Math.max(0, IND.findIndex((q) => q[0] === P.ind));
  const CACHE = new Map();
  // үнэн утгын тор (индикатор, сар, жилийн төрөл)
  function field(ii, m, ty) {
    const key = `${ii}|${m}|${ty}`; if (CACHE.has(key)) return CACHE.get(key); const cm = cmon(C, D, m), a = new Float32Array(C.N).fill(NaN), doy = 15 + m * 30.4, g = GK.green(doy),
      sunF = 0.35 + 0.65 * Math.sin(Math.PI * clamp((doy - 15) / 350, 0, 1));
    for (let k = 0; k < C.N; k++) { if (!C.inm[k]) continue; const T = cm.t[k], s = C.sk[k];
      const sf = T < -1 ? clamp(clamp((-T - 1) / 7, 0, 1) * clamp(0.35 + cm.p[k] / 12, 0.3, 1) * (ty === 2 ? 1.5 : ty === 1 ? 0.8 : 1), 0, 1) : 0;
      if (ii === 0) a[k] = sf;
      else if (ii === 1) a[k] = sf > 0.5 ? -0.03 : 0.06 + (C.nv[k] - 0.06) * g * (ty === 1 ? 0.72 : 1);
      else if (ii === 2) a[k] = lake[k] ? (T < -5 ? 0.18 : 0.62 - (ty === 1 ? 0.08 : 0)) : -0.36 + 0.28 * clamp(C.pY[k] / 400, 0, 1) + (m === 3 || m === 4 ? 0.08 : 0) - (ty === 1 ? 0.05 : 0) + (sf > 0.5 ? 0.25 : 0);
      else if (ii === 4) a[k] = T + [3, 1, 4, 6, 9, 13][s] * sunF * (sf > 0.5 ? 0.2 : 1) + (ty === 1 ? 2.5 : ty === 2 && T < 0 ? -2 : 0); }
    CACHE.set(key, a); return a;
  }
  function fires(m, ty) {
    const key = `f|${m}|${ty}|${st.seed}`; if (CACHE.has(key)) return CACHE.get(key); const R = rx(hash(st.seed, 41, m, ty)), n = Math.round(FIREB[m] * (ty === 1 ? 2 : ty === 2 ? 0.6 : 1) * (0.8 + 0.4 * R()));
    const W = [0.1, 0.8, 1, 0.6, 0.2, 0.02], cw = []; let s = 0; for (let k = 0; k < C.N; k++) { s += C.inm[k] ? W[C.sk[k]] * (C.lon[k] > 105 ? 1.6 : 1) : 0; cw.push(s); }
    const out = []; for (let q = 0; q < Math.min(140, n); q++) { const u = R() * s; let lo = 0, hi = C.N - 1; while (lo < hi) { const md = (lo + hi) >> 1; if (cw[md] < u) lo = md + 1; else hi = md; }
      out.push([C.lon[lo] + (R() - 0.5) * 0.3, C.lat[lo] + (R() - 0.5) * 0.2, R() < 0.85 ? 1 : 0]); }
    CACHE.set(key, out); return out;
  }
  const nat = (ii, m, ty) => (ii === 3 ? fires(m, ty).length : cmean(C, field(ii, m, ty)));
  /* 3D: дагуул (туйлын тойрог зам), зурвас, халуун цэг */
  const sat = K.satellite(); sat.g.scale.setScalar(0.32); K.root.add(sat.g); const beam = K.beam([0, 0, 0], [0, 1, 0], { c: "#38bdf8", r: 0.05, op: 0.25 });
  const swath = K.mesh(K.boxGeo(), K.own("#38bdf8", { op: 0.22 })); swath.scale.set(2.2, 0.01, 0.5); K.root.add(swath);
  const NH = 140, HP = G.parts(NH, { size: G.low ? 0.2 : 0.16, color: "#ef4444", add: true }), stM = S.T.mark(0, 0, "#2563eb", 1.3), lbl = X.label("", [0, 0, 0], { cls: "hot" });
  function setFires() { const L0 = P.ind === "fire" ? fires(mI(), yt()) : []; for (let q = 0; q < NH; q++) { const f = L0[q]; if (!f) { HP.hide(q); continue; } const w = S.w(f[0], f[1], 0.04); HP.set(q, w.x,
    w.y + 0.04, w.z); } HP.flush(); }
  function onPick(lon, lat) { let b = 0, bd = Infinity; ST.forEach((s, q) => { const d = hav([lon, lat], s.at); if (d < bd) { bd = d; b = q; } }); X.setParam("pt", b); setPt(); drawBoard(); }
  function setPt() { const s = ST[clamp(+P.pt, 0, ST.length - 1)], [i, j] = S.ij(s.at[0], s.at[1]); S.T.place(stM, i, j); const w = S.T.c2w(i, j, 0.55); lbl.pos = [w.x, w.y, w.z]; lbl.set(`Хяналтын цэг: ${s.name}`); }
  function obs(r) {   // r = [инд, сар, станц] → {g (газар), s (дагуул)} | гал: {real, d}
    const [ii, m, si] = r, s = ST[si], ty = yt(), R = rx(hash(st.seed, 51, ii, m, si));
    if (ii === 3) { const F = fires(m, ty); let b = null, bd = Infinity; for (const f of F) { const d = hav(f, s.at); if (d < bd) { bd = d; b = f; } } return b && bd <= 250 ? { real: b[2], d: bd } : { real: -1,
      d: bd }; }
    const k = cellOf(C, s.at[0], s.at[1]), v = field(ii, m, ty)[k], q = IND[ii], bias = q[7] * (0.7 + 0.6 * rx(hash(st.seed, 61, ii))());
    const g = v + q[6] * R.g(), sv = v + bias + q[8] * R.g(); return ii === 0 ? { g: clamp(g, 0, 1), s: clamp(sv, 0, 1) } : { g, s: sv };
  }
  function replot() { const ii = iI(); X.plotSet(0, ii === 3 ? [] : st.ms.filter((r) => r[0] === ii).map((r) => { const o = obs(r); return [+o.g.toFixed(3), +o.s.toFixed(3)]; })); }
  function val(ii) { const L0 = st.ms.filter((r) => r[0] === ii).map(obs).filter((o) => o.g !== undefined); if (!L0.length) return { n: 0, rmse: NaN, bias: NaN };
    return { n: L0.length, rmse: Math.sqrt(avg(L0.map((o) => (o.s - o.g) ** 2))), bias: avg(L0.map((o) => o.s - o.g)) }; }
  const LAY = () => IND[iI()];
  function paintMap() {
    const ii = iI(), m = mI(), ty = yt(), q = IND[ii]; st.seen[ii] = 1; if (sum(st.seen) >= 5) X.step(0);
    const cm = q[3] ? rampF(q[3], q[4], q[5]) : null, cmT = cmon(C, D, m).t;
    S.paint(() => { if (cm) S.M.raster(cgrid(C, field(ii, m, ty)), cm, 1, { smooth: true }); else S.M.raster(cgrid(C, Float32Array.from(C.sk, (v) => (v >= 0 ? v : NaN))), (v) => h2r(VCL[v | 0][1]).concat(150), 1,
      { smooth: true }); },
      { lc: (l) => { const k = cellOf(C, l.at[0], l.at[1]); return k >= 0 && cmT[k] < -5 ? "#e0f2fe" : "#2563eb"; },
        top: (c, M) => { ST.forEach((s, r) => { M.pt(s.at, (r === +P.pt ? 9 : 6) * S.k, r === +P.pt ? "#2563eb" : "#ffffff", "#111827"); if (r === +P.pt || !K.small) S.txt(s.at, s.name, 12, { dy: -13 * S.k }); });
          if (ii === 3) fires(m, ty).forEach((f) => M.pt(f, 5 * S.k, "#ef4444", "#7f1d1d")); } });
    if (cm) ovBar(ov, K.small ? q[1].split(" (")[0] : `${q[1]} · ${MON(m)}`, cm, q[4], q[5]); else ovSw(ov, K, `${q[1]} · ${MON(m)}: ${fires(m, ty).length} цэг`, [["Халуун цэг", "#ef4444"], ["Ой, хээр", "#6b9a45"],
      ["Говь", "#e8d6a8"]]);
    setFires();
  }
  function drawBoard() {
    const ii = iI(), m = mI(), ty = yt(), q = IND[ii];
    BD.draw(`Мониторинг: ${q[1]} · ${MON(m)}`, (c) => {
      // 12 сарын улсын дундаж: энэ жил ба хэвийн
      const x0 = 300, x1 = 500, y0 = 222, ph = 130, a = [], b = []; for (let mm = 0; mm < 12; mm++) { a.push(nat(ii, mm, ty)); b.push(nat(ii, mm, 0)); }
      const lo = Math.min(...a, ...b), hi = Math.max(...a, ...b) + 1e-6, yy = (v) => y0 - (v - lo) / (hi - lo) * ph, xx = (mm) => x0 + mm / 11 * (x1 - x0);
      tx(c, "Улсын дундаж, 1–12-р сар: энэ жил (улаан), хэвийн (саарал)", 300, 252, { s: 12, w: 600, c: "#475569", max: 210 });
      for (const [L1, col, w] of [[b, "#94a3b8", 2], [a, "#dc2626", 3]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); L1.forEach((v, mm) => (mm ? c.lineTo(xx(mm), yy(v)) : c.moveTo(xx(mm), yy(v))));
        c.stroke(); }
      c.fillStyle = "#2563eb"; c.beginPath(); c.arc(xx(m), yy(a[m]), 5, 0, 6.29); c.fill(); for (const mm of [0, 3, 6, 9, 11]) tx(c, String(mm + 1), xx(mm), y0 + 14, { s: 11, a: "center", c: "#475569" });
      tx(c, ii === 3 ? `${a[m]} цэг (хэвийн ${b[m]})` : `${nf(a[m], 2)} ${q[2]} (хэвийн ${nf(b[m], 2)})`, 30, 120, { s: 18, c: "#0f172a", max: 250 });
      tx(c, ii === 3 ? "Нийт халуун цэг" : "Талбайн жигнэсэн дундаж", 30, 96, { s: 12, w: 600, c: "#64748b", max: 250 });
      // баталгаажуулалт
      box(c, 16, 262, 488, 274, "#f1f5f9"); tx(c, "Хээрийн баталгаажуулалт (газар дээр ↔ дагуул)", 30, 282, { s: 15, c: "#0f172a", max: 460 });
      if (ii === 3) { const L1 = st.ms.filter((r) => r[0] === 3).map(obs).filter((o) => o.real >= 0), nr = L1.filter((o) => o.real).length;
        tx(c, `Шалгасан голомт: ${L1.length} · бодит түймэр ${nr} · худал дохио ${L1.length - nr}`, 30, 320, { s: 15, c: "#0f172a", max: 460 });
        tx(c, `Худал дохионы хувь: ${L1.length ? nf((L1.length - nr) / L1.length * 100, 0) + " %" : "—"}`, 30, 350, { s: 15, c: "#b91c1c", max: 460 });
        tx(c, "Халуун говийн гадарга, үйлдвэрийн яндан нь түймэр мэт дохио өгч болно.", 30, 384, { s: 12, w: 600, c: "#64748b", max: 460 }); }
      else { const L1 = st.ms.filter((r) => r[0] === ii).map(obs), v = val(ii), lo2 = q[4], hi2 = q[5], px = (u) => 60 + (u - lo2) / (hi2 - lo2) * 200, py = (u) => 516 - (u - lo2) / (hi2 - lo2) * 200;
        c.strokeStyle = "#cbd5e1"; c.strokeRect(60, 316, 200, 200); c.strokeStyle = "#94a3b8"; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(60, 516); c.lineTo(260, 316); c.stroke(); c.setLineDash([]);
        L1.forEach((o) => { c.fillStyle = "#2563eb"; c.beginPath(); c.arc(px(clamp(o.g, lo2, hi2)), py(clamp(o.s, lo2, hi2)), 4.5, 0, 6.29); c.fill(); });
        tx(c, "газар →", 200, 530, { s: 11, w: 600, c: "#475569" }); tx(c, "дагуул ↑", 64, 306, { s: 11, w: 600, c: "#475569" });
        tx(c, `n = ${v.n}`, 290, 340, { s: 16, c: "#0f172a" }); tx(c, `RMSE = ${nf(v.rmse, 2)} ${q[2]}`, 290, 372, { s: 16, c: "#0f172a", max: 210 }); tx(c, `Хазайлт = ${nf(v.bias, 2)} ${q[2]}`, 290, 404, { s: 16,
          c: "#0f172a", max: 210 });
        tx(c, ii === 4 ? "LST нь агаарын T-ээс өдөр өндөр" : ii === 0 ? "Үүлийг цас гэж андуурч болно" : "Атмосферийн засвар хэрэгтэй", 290, 440, { s: 12, w: 600, c: "#64748b", max: 210 }); }
      // тайлан
      box(c, 516, 54, 492, 482, st.rep ? "#ecfdf5" : "#fff7ed"); tx(c, st.rep ? `Тайлан: ${MON(m)}` : "Тайлан — «Тайлан гаргах»", 530, 74, { s: 16, c: "#0f172a", max: 460 });
      if (st.rep) IND.forEach((q2, r) => { const v1 = nat(r, m, ty), v0 = nat(r, m, 0), an = r === 3 ? (v0 ? (v1 / v0 - 1) * 100 : 0) : r === 4 ? v1 - v0 : v1 - v0, y = 112 + r * 70;
        const bad = r === 3 ? an > 40 : r === 1 ? an < -0.03 : r === 0 ? an > 0.08 : r === 4 ? an > 1.5 : an < -0.03;
        tx(c, q2[1], 530, y, { s: 14, w: 600, c: "#334155", max: 460 }); tx(c, r === 3 ? `${v1} цэг · хэвийнээс ${an > 0 ? "+" : ""}${nf(an, 0)} %` : `${nf(v1, 2)} ${q2[2]} · аномали ${an > 0 ? "+" : ""}${nf(an, 2)}`,
          530, y + 24, { s: 16, c: bad ? "#b91c1c" : "#15803d", max: 330 }); tx(c, bad ? "анхаарах" : "хэвийн", 1000, y + 24, { s: 13, a: "right", c: bad ? "#b91c1c" : "#15803d" }); });
      else tx(c, "Индикатор бүрийн улсын дундаж, хэвийнээс зөрүү (аномали), анхааруулга", 530, 110, { s: 13, w: 600, c: "#64748b", max: 460 });
      tx(c, `Таны дүгнэлт: ${+P.yt >= 0 ? YTYP[+P.yt][1] : "—"}`, 530, 500, { s: 14, c: "#9a3412", max: 460 });
    });
  }
  function meas() {
    const r = [iI(), mI(), clamp(+P.pt, 0, ST.length - 1)]; if (st.ms.some((q) => q[0] === r[0] && q[1] === r[1] && q[2] === r[2])) { X.note("Энэ цэг, сар, индикаторт хэмжсэн — өөр цэг эсвэл сар", true); return; }
    const o = obs(r), s = ST[r[2]]; if (r[0] === 3 && o.real < 0) { X.note(`${s.name}-аас 250 км дотор халуун цэг алга — өөр цэг эсвэл сар сонго`, true); return; }
    st.ms.push(r); if (st.ms.length > 60) st.ms.shift(); const q = IND[r[0]];
    if (r[0] === 3) X.row([s.name, q[1], MON(r[1]), `${nf(o.d, 0)} км`, o.real ? "Бодит түймэр" : "Худал дохио", "—"]);
    else X.row([s.name, q[1], MON(r[1]), nf(o.s, 2), nf(o.g, 2), nf(o.s - o.g, 2)]);
    replot();
    if (st.ms.length >= 8) X.step(1); if (new Set(st.ms.map((x) => x[0])).size >= 3) X.step(2); drawBoard();
    X.note(r[0] === 3 ? `${s.name}: ${o.real ? "бодит түймэр" : "худал дохио"}` : `${s.name}: дагуул ${nf(o.s, 2)}, газар ${nf(o.g, 2)}`);
  }
  function score() {
    const ty = yt(), cnt = IND.map((_, i) => st.ms.filter((r) => r[0] === i).length), nI = cnt.filter((v) => v >= 2).length, fb = FIREB.indexOf(Math.max(...FIREB));
    const fs = fb >= 2 && fb <= 4 ? "spr" : fb <= 7 ? "sum" : fb <= 10 ? "aut" : "win", vn = val(1);
    const c1 = st.ms.length >= 8, c2 = nI >= 3, c3 = sum(st.seen) >= 5, c4 = !!st.rep, c5 = +P.yt === ty, c6 = P.gf === fs, c7 = vn.n >= 3;
    const sc = (c1 ? 15 : 0) + (c2 ? 15 : 0) + (c3 ? 10 : 0) + (c4 ? 10 : 0) + (c5 ? 25 : 0) + (c6 ? 15 : 0) + (c7 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${st.ms.length} хээрийн хэмжилт (≥ 8, 15)<br>${ok(c2)} ${nI} индикаторт ≥ 2 хэмжилт (≥ 3, 15)<br>${ok(c3)} 5 индикаторын зургийг бүгдийг харсан (10)` +
      `<br>${ok(c4)} Сарын тайлан гаргасан (10)<br>${ok(c5)} Энэ жил: <b>${YTYP[ty][1]}</b> (25)<br>${ok(c6)} Түймрийн оргил улирал — хавар (4–5-р сар) (15)` +
      `<br>${ok(c7)} NDVI-ийн баталгаажуулалт: n = ${vn.n}, хазайлт ${nf(vn.bias, 3)}, RMSE ${nf(vn.rmse, 3)} (n ≥ 3, 10)` +
      "<br>Лавлах (ойролцоо): Монголд түймрийн ≈ 80 % нь 3–5 ба 9–10-р сард; цасан бүрхүүл 11–3-р сард, LST өдөр говьд 7-р сард 50 °C хүрнэ. Цас, NDVI-г өдөр бүр " +
      "(250–500 м), LST-г өдөр/шөнө хэмждэг дагуулын бүтээгдэхүүн байдаг. Утгууд — сургалтын загвар.");
    X.step(5);
  }
  return {
    title: "Монгол орны байгаль орчны мониторинг: хиймэл дагуул ба хээрийн хяналт",
    goal: "Хиймэл дагуулын <b>цасан бүрхүүл, NDVI, ус, түймрийн халуун цэг, газрын гадаргын температур (LST)</b>-ын сарын зургийг харьцуулж, хээрийн хяналтын цэгт " +
      "газар дээрх хэмжилт хийн <b>баталгаажуулах</b> (RMSE, хазайлт, худал дохио), сарын <b>тайлан</b> гарган энэ жилийн төлөвийг (хэвийн, ган, их цас) тодорхойлох.",
    kit: ["Монгол орны 3D рельеф, хиймэл дагуул (туйлын тойрог зам), харах зурвас", "Хээрийн хяналтын 15 цэг (цаг уурын станц)", "Цасны зузаан хэмжигч, NDVI спектрометр, " +
      "хэт улаан термометр", "Түймрийн халуун цэгийн жагсаалт", "Тайлангийн загвар"],
    theory: "Хиймэл дагуул гадаргаас ойсон ба ялгарсан цацрагийг хэмжинэ: <b>NDVI</b> = (NIR − Red)/(NIR + Red), <b>NDWI</b> = (Green − NIR)/(Green + NIR) — ус, чийг, " +
      "<b>цас</b> — харагдах гэрэлд цагаан, богино долгионы хэт улаанд бараан (NDSI), <b>LST</b> — дулааны хэт улаан сувгаар (өдөр агаарын T-ээс өндөр), <b>халуун цэг</b> — " +
      "3.9 ба 11 мкм-ийн ялгаа. Дагуулын бүтээгдэхүүнийг газар дээрх хэмжилтээр <b>баталгаажуулна</b>: хазайлт = дундаж(дагуул − газар), RMSE. <b>Аномали</b> — " +
      "олон жилийн хэвийн утгаас зөрүү.<br>Сарын тор, станцын утга — ойролцоо, сургалтын загвар.",
    safety: "Хээрийн хэмжилтэд өвөл −30 °C-аас хүйтэнд хөлдөлтөөс сэргийлж, хоёулаа яв. Түймрийн голомтыг баталгаажуулахдаа салхины дээд талаас, аюулгүй зайнаас " +
      "(≥ 1 км) ажигла, утааны дунд бүү ор; 101-д мэдээл. Мөстэй нуур дээр мөсний зузааныг шалгалгүй бүү гар.",
    steps: ["5 индикаторын сарын зургийг харж, улсын дундажийг хэвийнтэй жишнэ.", "Хяналтын цэг сонгож (рельеф дээр дарж) «Хээрийн хэмжилт» — 8+ хэмжилт.",
      "3-аас доошгүй индикаторт дагуул ба газрын утгыг харьцуулна (RMSE, хазайлт, худал дохио).", "«Тайлан гаргах» — аномали, анхааруулга.",
      "Энэ жилийн төлөв, түймрийн оргил улирлыг тодорхойлно.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "ind", n: "Индикатор", opts: IND.map((q) => [q[0], q[1]]), v: "ndvi" },
      { k: "m", n: "Сар", min: 1, max: 12, step: 1, v: 7 },
      { k: "pt", n: "Хяналтын цэг", opts: ST.map((s, q) => [q, s.name]), v: 0 },
      { k: "yt", n: "Энэ жилийн төлөв (таны дүгнэлт)", opts: [[-1, "— (сонгоогүй)"]].concat(YTYP.map((y, q) => [q, y[1]])), v: -1 },
      { k: "gf", n: "Түймрийн оргил улирал", opts: [["", "— (сонгоогүй)"], ["spr", "Хавар (3–5-р сар)"], ["sum", "Зун (6–8-р сар)"], ["aut", "Намар (9–11-р сар)"], ["win", "Өвөл"]], v: "" },
    ],
    actions: [{ k: "meas", n: "Хээрийн хэмжилт", icon: "rec", pri: true }, { k: "rep", n: "Тайлан гаргах", icon: "board" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Газар дээрх утга", y: "Дагуулын утга", type: "scatter", series: [{ n: "Хэмжилт", c: "#2563eb" }] },
    cols: ["Цэг", "Индикатор", "Сар", "Дагуул", "Газар дээр", "Зөрүү"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.ms = []; st.seen = [0, 0, 0, 0, 0]; st.rep = 0; X.clearRows(); X.plotClear(); X.result(null); setPt(); paintMap(); drawBoard(); },
    onParam(k) { if (k === "ind" || k === "m") { paintMap(); drawBoard(); replot(); } else if (k === "pt") { setPt(); drawBoard(); } else { drawBoard(); X.step(4); } },
    onAction(k) { if (k === "meas") meas(); else if (k === "rep") { st.rep = 1; drawBoard(); X.step(3); X.note("Сарын тайлан гарлаа (самбар)"); } else if (k === "chk") score(); },
    tick(dt) { dt = clamp(dt, 0, 0.05); st.t += dt; const ph = (st.t * 0.12) % 1, lane = Math.floor(st.t * 0.12) % 5, x = -4.4 + lane * 2.2, z = -2.6 + ph * 6.6, y = S.top + 2.2;
      sat.g.position.set(x, y, z); beam.set([x, y - 0.1, z], [x, S.top - 0.4, z]); swath.position.set(x, S.top + 0.05, z); },
    read: () => { const ii = iI(), m = mI(), ty = yt(), v = val(ii), q = IND[ii], s = ST[clamp(+P.pt, 0, ST.length - 1)]; return [["Индикатор", q[1]], ["Сар", MON(m)],
      ["Улсын дундаж", ii === 3 ? String(nat(ii, m, ty)) : nf(nat(ii, m, ty), 2), q[2]], ["Хэвийн", ii === 3 ? String(nat(ii, m, 0)) : nf(nat(ii, m, 0), 2), q[2]], ["Хяналтын цэг", s.name],
      ["Хэмжилт", String(st.ms.length)], ["RMSE (индикатор)", nf(v.rmse, 2), q[2]]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, ms: st.ms, seen: st.seen, rep: st.rep }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.ms = (Array.isArray(s.ms) ? s.ms.slice(-60) : []).filter((r) => Array.isArray(r) && r.length === 3).map((r) => [intIn(r[0], 0, 4, 1), intIn(r[1], 0, 11, 6), intIn(r[2], 0, ST.length - 1, 0)]);
      st.seen = Array.isArray(s.seen) ? [0, 1, 2, 3, 4].map((q) => (s.seen[q] ? 1 : 0)) : [0, 0, 0, 0, 0]; st.rep = s.rep ? 1 : 0;
      replot(); setPt(); paintMap(); drawBoard();
    },
  };
};
GK.engine("gmnc", M);
})();
