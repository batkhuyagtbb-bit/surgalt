/* surgalt.mn — лабораторийн хөдөлгүүр «gwld»: физик газарзүй — дэлхийн эх газар, далай, байгалийн бүс, ландшафт, мужлал, урт хугацааны өөрчлөлт.
   SGGeoKit (бөмбөрцөг, газрын зураг, гадарга) ба SGGeoData (эх газар, worldDem, уур амьсгалын загвар, биом) дээр суурилна. Бүх тоо — ойролцоо, сургалтын.
   cont   — 7 эх газар бөмбөрцөг ба зураг дээр: бөмбөрцөг дээрх олон өнцөгтийн талбай, хүрээ (хойд, өмнөд, зүүн, баруун цэг), DEM-ийн хамгийн өндөр/нам/дундаж
            өндөр; эргийн шугамыг циркулиар 125–2 000 км алхмаар хэмжиж Ричардсоны графикаар фрактал хэмжээс D, эргийн хэрчмэл байдлын коэффициент (SDI).
   ocean  — 5 далайн талбайг нүд тоолох аргаар; хөлгийн цуурай гүн хэмжигч (h = c·t/2, c = 1 500 м/с) 6 огтлолд, CTD-ээр дууны хурдны засвар;
            ёроолын хэлбэр (тавиур, налуу, гүний тал, нуруу, гүн суваг)-ийг профиль дээр таньж тэмдэглэх.
   zone   — D.biome-оор бүсийн бөмбөрцөг; цэг бүрд жилийн T, P, Σt ≥ 10 °C, Торнтвейтийн боломжит ууршилт, чийгшлийн коэффициент K = P/PET;
            меридианы профиль, дулаан–чийгийн диаграмм, бүсийн диорама (G.trees), нууц цэгийн бүсийг хэмжилтээр таних.
   land   — ландшафтын 7 бүрэлдэхүүн (чулуулаг, гадарга, уур амьсгал, ус, хөрс, ургамал, амьтан)-ийг давхаргаар задлах/угсрах; нэгийг өөрчилж
            бусдад гарах нөлөөг (ой, элэгдэл, голын нягт) таамаглаж хэмжих; энгэрийн хэлбэр × ургамлын хослолоор ландшафтын нэгж ялгах.
   region — олон үзүүлэлтийн растер (өндөр, T, P, далайц, ургамлын индекс)-ийг стандартчилж k-дундажаар мужлах; хил, тохойн муруй, силуэт,
            салангид хэсэг, мужийн шинж ба нэр.
   change — Миланковичийн мөчлөг (e — 100/405 мян. жил, ε — 41, прецесс — 23; сургалтын хялбарчлал) → 65° х.ө.-ийн зуны инсоляц → мөсөн бүрхүүл,
            далайн түвшин (LGM ≈ −120 м) → эргийн шугам, хуурай газрын гүүр (worldDem + тавиурын бүдүүвч засвар), 400 мян. жилийн цагийн гулсуур. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE; if (!KIT || !BIZ || !T) return;
const { clamp, nf, nfi, pack, seed0, esc, tx } = KIT, { rx, hash } = BIZ;
const { hav, polyArea, pip, cmap, cmapHex, lut, rasterize, map2d, legendBar, textFit, gstats, catPal, h2r, r2h, proj, gcPath, dest, bearing, sun } = GK;

/* ---------- нийтлэг ---------- */
const D2R = Math.PI / 180, RE = 6371, TAU = Math.PI * 2;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const lat$ = (v, d = 1) => (Number.isFinite(v) ? `${nf(Math.abs(v), d)}° ${v >= 0 ? "х.ө." : "ө.ө."}` : "—");
const lon$ = (v, d = 1) => (Number.isFinite(v) ? `${nf(Math.abs(v), d)}° ${v >= 0 ? "з.у." : "б.у."}` : "—");
const w180 = (l) => l - 360 * Math.floor((l + 180) / 360);
const wPi = (a) => a - TAU * Math.floor((a + Math.PI) / TAU);
const pct$ = (v, d = 1) => (Number.isFinite(v) ? (v > 0 ? "+" : v < 0 ? "−" : "") + nf(Math.abs(v), d) + " %" : "—");
// 1° (dl × df) нүдний талбай, км² — бөмбөрцөг дээр
const cellKm2 = (lat, dl = 1, df = 1) => RE * RE * dl * D2R * Math.abs(Math.sin((lat + df / 2) * D2R) - Math.sin((lat - df / 2) * D2R));
const fitLin = (pts) => { const n = pts.length; if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; }
  const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-12) return null; const b = (n * sxy - sx * sy) / d; return { b, a: (sy - b * sx) / n }; };

/* ---------- дэлхийн DEM (worldDem + эх газрын тавиурын бүдүүвч засвар) ---------- */
// worldDem-д нимгэн тавиурууд (Хойд тэнгис, Зонд, Сахул, Беринг, Сибирь …) гүн гарсан тул эдгээр олон өнцөгт дотор далайн нүдийг эргээс зайгаар
// −12 … −120 м болгон гүехэн болгоно (ойролцоо, сургалтын засвар; хуурай газарт хүрэхгүй).
const SHELF = [
  [[-6.5, 48.3], [-1, 50.4], [2, 51], [4.5, 52.4], [8.7, 53.6], [8.7, 57.2], [5, 58.6], [4.5, 61.2], [-1, 61], [-3.2, 59], [-2.2, 57], [-5.2, 55.6], [-6.4, 53], [-5.6, 51], [-7, 49.6]],
  [[10, 54], [14, 53.7], [21, 54.4], [24, 57.2], [30.5, 60], [26, 62.5], [25.5, 65.8], [21.5, 65.8], [18.5, 63], [18.2, 60], [16.5, 56.2], [12.5, 56.2]],
  [[95, 7.5], [99.5, 13.8], [104.5, 13], [106.5, 9.5], [110.5, 7.5], [117.5, 6.2], [119, 1], [117, -3.5], [115.5, -8.2], [106, -7.2], [103.5, -5], [100, -1], [97.5, 3]],
  [[122.5, -12.5], [127.5, -8.8], [133, -8.2], [137.5, -6.8], [142.3, -9], [144.2, -10], [142, -17.8], [136, -16], [132, -12.2], [129, -15.2], [124.5, -14.5]],
  [[-180, 62.6], [-170, 58.6], [-160.5, 57.6], [-157, 59], [-163, 63.2], [-157, 71.6], [-170, 73.2], [-180, 72.2]], [[169.5, 69.8], [180, 69.2], [180, 64.4], [177, 62.8], [172.5, 64.4]],
  [[55, 69], [70, 73.5], [80, 77.2], [100, 79], [115, 77.5], [130, 77.2], [145, 77], [160, 75], [180, 72.4], [180, 69.4], [160, 69.4], [140, 71.6], [130, 71], [115, 73], [100, 75], [80, 72], [65, 68.6]],
  [[117, 39.5], [122, 41], [126.5, 37.5], [127, 34], [128.5, 30.5], [124, 27], [120, 26], [121.5, 31], [119.5, 35]],
  [[47.5, 30.5], [50.5, 30.5], [54, 27.2], [56.6, 27], [56.6, 24.5], [52, 24], [50, 25.2], [48, 28]],
  [[-65, -38], [-56, -38.5], [-57, -45], [-62, -52], [-66, -55.6], [-69, -52], [-67, -46], [-65, -42]],
];
const DEMC = {};
function demP(D, w = 360) {
  if (DEMC[w]) return DEMC[w];
  const g = D.worldDem(w, w / 2), h = g.h, a = g.a, dd = 360 / w, dist = new Float32Array(w * h).fill(1e9), BIG = 1e9;
  for (let k = 0; k < a.length; k++) if (a[k] >= 0) dist[k] = 0;
  const dy = 111.195 * dd, dxj = (j) => Math.max(1, 111.195 * dd * Math.cos((90 - (j + 0.5) * dd) * D2R));
  for (let j = 0; j < h; j++) { const dx = dxj(j), dg = Math.hypot(dx, dy); for (let i = 0; i < w; i++) { const k = j * w + i; let v = dist[k]; if (!v) continue;
    v = Math.min(v, dist[j * w + ((i + w - 1) % w)] + dx); if (j) { v = Math.min(v, dist[k - w] + dy, dist[(j - 1) * w + ((i + w - 1) % w)] + dg, dist[(j - 1) * w + ((i + 1) % w)] + dg); } dist[k] = v; } }
  for (let j = h - 1; j >= 0; j--) { const dx = dxj(j), dg = Math.hypot(dx, dy); for (let i = w - 1; i >= 0; i--) { const k = j * w + i; let v = dist[k]; if (!v) continue;
    v = Math.min(v, dist[j * w + ((i + 1) % w)] + dx); if (j < h - 1) { v = Math.min(v, dist[k + w] + dy, dist[(j + 1) * w + ((i + 1) % w)] + dg, dist[(j + 1) * w + ((i + w - 1) % w)] + dg); } dist[k] = v; } }
  const bbs = SHELF.map((p) => GK.bbox(p));
  for (let j = 0; j < h; j++) { const la = 90 - (j + 0.5) * dd; for (let i = 0; i < w; i++) { const k = j * w + i; if (!(a[k] < -12)) continue; const lo = -180 + (i + 0.5) * dd;
    for (let q = 0; q < SHELF.length; q++) { const b = bbs[q]; if (lo < b[0] || lo > b[2] || la < b[1] || la > b[3] || !pip([lo, la], SHELF[q])) continue;
      const d0 = Math.min(dist[k], BIG); a[k] = Math.max(a[k], -(12 + 108 * (1 - Math.exp(-d0 / 320)))); break; } } }
  g.shelf = true; return (DEMC[w] = g);
}
const LE = lut("elev"), LB = lut("bathy"), RGB = [0, 0, 0];
// дэлхийн өнгө: далай — гүнээр (bathy), хуурай газар — гипсометр; sl — далайн түвшин (м)
function wcol(z, sl = 0, o = RGB) {
  if (!(z === z)) { o[0] = o[1] = o[2] = 90; return o; }
  let q; if (z < sl) { q = Math.round(clamp(1 - (sl - z) / 6800, 0, 1) * 255) * 3; o[0] = LB[q]; o[1] = LB[q + 1]; o[2] = LB[q + 2]; return o; }
  q = Math.round(clamp(Math.pow(Math.max(0, z) / 5800, 0.6), 0, 1) * 236) * 3; o[0] = LE[q]; o[1] = LE[q + 1]; o[2] = LE[q + 2]; return o;
}
const wfn = (z) => wcol(z, 0, [0, 0, 0]);
// тэгш өнцөгт торын канвас (бөмбөрцгийн текстур) дээр олон өнцөгт: x = (lon + 180)/360·W
function gpath(c, W, H, ring, close = true) {
  let pv = null; for (let i = 0; i < ring.length; i++) { const p = ring[i], x = (p[0] + 180) / 360 * W, y = (90 - p[1]) / 180 * H;
    if (pv === null || Math.abs(x - pv) > W / 2) c.moveTo(x, y); else c.lineTo(x, y); pv = x; }
  if (close) c.closePath();
}
// бөмбөрцгийг (lat, lon) цэгээр нь камер (+z) руу зөөлөн эргүүлнэ
function facer(Gb, k = 0.85) {
  let ty = 0, tx0 = 0;
  return { to(lat, lon) { ty = -(lon + 90) * D2R; tx0 = clamp(lat, -80, 80) * D2R * k; },
    tick(dt, now) { const r = Gb.spin.rotation, f = now ? 1 : Math.min(1, dt * 3); r.y += wPi(ty - r.y) * f; Gb.g.rotation.x += (tx0 - Gb.g.rotation.x) * f; } };
}
// туяа × бөмбөрцөг → [lat, lon] | null
const _v1 = new T.Vector3(), _v2 = new T.Vector3(), _v3 = new T.Vector3();
function globeHit(Gb, ray) {
  if (!ray) return null; Gb.mesh.getWorldPosition(_v1); const r = Gb.r * Gb.g.scale.x; _v2.subVectors(ray.origin, _v1);
  const b = _v2.dot(ray.direction), c = _v2.lengthSq() - r * r, dsc = b * b - c; if (dsc < 0) return null; const t = -b - Math.sqrt(dsc); if (t < 0) return null;
  _v3.copy(ray.direction).multiplyScalar(t).add(ray.origin); Gb.spin.worldToLocal(_v3); const R0 = _v3.length() || 1;
  return [Math.asin(clamp(_v3.y / R0, -1, 1)) / D2R, Math.atan2(-_v3.z, _v3.x) / D2R];
}

const M = {};

/* ======================= cont — эх газрын бүтэц ======================= */
const CI = {};
function cinfo(c) {
  if (CI[c.k]) return CI[c.k];
  const ring = c.k === "ant" ? c.poly.filter((q) => q[1] > -89.5) : c.poly, n = ring.length, all = [].concat(...c.polys), full = c.k === "ant";
  let per = 0; for (let i = 0; i < n; i++) per += hav(ring[i], ring[(i + 1) % n]);
  let xs = all.map((p) => p[0]); const r0 = Math.max(...xs) - Math.min(...xs), xs2 = xs.map((x) => (x < 0 ? x + 360 : x)), r1 = Math.max(...xs2) - Math.min(...xs2); if (r1 < r0 - 1) xs = xs2;
  let iN = 0, iS = 0, iE = 0, iW = 0; all.forEach((p, i) => { if (p[1] > all[iN][1]) iN = i; if (p[1] < all[iS][1]) iS = i; if (xs[i] > xs[iE]) iE = i; if (xs[i] < xs[iW]) iW = i; });
  const lat1 = all[iN][1], lat0 = full ? -90 : all[iS][1], lon0 = xs[iW], lon1 = xs[iE];
  return (CI[c.k] = { ring, per, full, A: polyArea(c.poly), At: c.polys.reduce((s, p) => s + polyArea(p), 0), lat0, lat1, lon0, lon1, cLat: (lat0 + lat1) / 2, cLon: w180((lon0 + lon1) / 2),
    ext: { n: all[iN], s: full ? [0, -90] : all[iS], e: full ? null : [w180(lon1), all[iE][1]], w: full ? null : [w180(lon0), all[iW][1]] } });
}
// DEM-ийн нүд (төв нь эх газрын олон өнцөгт дотор) — хамгийн өндөр, нам, дундаж
function cdem(c, g) {
  const I = cinfo(c); if (I.dem) return I.dem; const bbs = c.polys.map((p) => GK.bbox(p)); let hi = -1e9, lo = 1e9, s = 0, n = 0, hiAt = null, loAt = null;
  for (let j = 0; j < g.h; j++) { const la = 90 - (j + 0.5) * 180 / g.h; if (la < I.lat0 - 1 || la > I.lat1 + 1) continue;
    for (let i = 0; i < g.w; i++) { const lo0 = -180 + (i + 0.5) * 360 / g.w; let inn = false;
      for (let q = 0; q < bbs.length && !inn; q++) { const b = bbs[q]; if (lo0 >= b[0] && lo0 <= b[2] && la >= b[1] && la <= b[3] && pip([lo0, la], c.polys[q])) inn = true; }
      if (!inn) continue; const z = g.a[j * g.w + i]; if (!(z === z)) continue; const z0 = Math.max(z, -500); s += z0; n++; if (z0 > hi) { hi = z0; hiAt = [lo0, la]; } if (z0 < lo) { lo = z0; loAt = [lo0, la]; } } }
  return (I.dem = { hi, lo, mean: n ? s / n : NaN, n, hiAt, loAt });
}
// циркуль (divider): эхлэх цэгээс эргийн дагуу ruler км-ийн шулуун алхмаар (их тойргийн зай) — Ричардсоны арга
function divider(ring, rk, s0) {
  const n = ring.length, at = (s) => ring[(s0 + s) % n], lp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  let seg = 0, t = 0, P = at(0), steps = 0; const pts = [P];
  while (seg < n && steps < 3000) { const A = at(seg), Bq = at(seg + 1); if (hav(P, Bq) < rk) { seg++; t = 0; continue; }
    let lo = t, hi = 1; for (let q = 0; q < 30; q++) { const m = (lo + hi) / 2; if (hav(P, lp(A, Bq, m)) < rk) lo = m; else hi = m; } t = hi; P = lp(A, Bq, t); pts.push(P); steps++; }
  const rem = hav(P, at(0)); pts.push(at(0)); return { steps, L: steps * rk + rem, pts };
}
const CMEAN = { asia: 960, europe: 340, africa: 750, nam: 720, sam: 590, aus: 340, ant: 2200 };
M.cont = (X, K, B, G, D) => {
  const C7 = D.W.cont, KS = C7.map((c) => c.k), SM = K.small, P = X.p, RUL = [125, 250, 500, 1000, 2000], WD = demP(D), WD2 = demP(D, 720);
  const st = { seed: seed0(), m: {}, coast: {}, rec: [] };
  const cur = () => C7.find((c) => c.k === P.ct) || C7[0], s0 = (c) => hash(st.seed, KS.indexOf(c.k), +P.st0 || 0) % cinfo(c).ring.length;
  let walk = null, anim = null, Mp = null, lastK = "";
  // 3D: бөмбөрцөг, газрын зургийн самбар, циркуль
  const Gb = G.globe({ r: SM ? 1.9 : 2.3, at: SM ? [0, 5.3, -1.8] : [-4.3, 2.95, -0.6], tilt: 0, paint: (c, W, H) => gpaint(c, W, H), tag: "Дэлхийн бөмбөрцөг — сонгосон эх газар шараар" });
  const aim = facer(Gb), mHi = Gb.marker(0, 0, "#dc2626", 0.07), mLo = Gb.marker(0, 0, "#2563eb", 0.07);
  const bd = G.board(1024, 640, { w: SM ? 7.4 : 7.8, at: SM ? [0, 0, 1.3] : [3.5, 0, 0.5], tilt: SM ? -0.62 : -0.5, title: "Эх газрын зураг" });
  const legA = K.rod(0.03, "#cbd5e1", { m: 0.85, r: 0.25 }), legB = K.rod(0.03, "#cbd5e1", { m: 0.85, r: 0.25 });
  const hinge = K.sculpt("gwld-div", (s) => s.sph(0.09, 0, 0, 0, "#475569", { m: 1 }).cyl(0.035, 0.035, 0.36, 0, 0.02, 0, "#1f2937"));
  K.put(legA); K.put(legB); K.put(hinge); X.tag(hinge, "Циркуль (хэмжүүр) — эргийн шугамыг тогтмол алхмаар хэмжинэ");
  const bw = (px, py, lift, out) => out.set((px / bd.cw - 0.5) * bd.w, (0.5 - py / bd.ch) * bd.h, lift).applyMatrix4(bd.mesh.matrixWorld);
  const pA = new T.Vector3(), pB = new T.Vector3(), pM = new T.Vector3(), nV = new T.Vector3();
  function placeDiv(a, b) {
    bd.g.updateMatrixWorld(true); bw(a[0], a[1], 0.01, pA); bw(b[0], b[1], 0.01, pB); bw(a[0], a[1], 1, nV).sub(pA).normalize();
    const d = pA.distanceTo(pB), Lg = Math.max(1.15, d * 0.8), hh = Math.sqrt(Math.max(0.01, Lg * Lg - d * d / 4)); pM.addVectors(pA, pB).multiplyScalar(0.5).addScaledVector(nV, hh);
    K.seg(legA, pM, pA, 0.03); K.seg(legB, pM, pB, 0.03); hinge.position.copy(pM); hinge.quaternion.setFromUnitVectors(_v1.set(0, 1, 0), nV);
  }
  function gpaint(c, W, H) {
    c.imageSmoothingEnabled = true; c.drawImage(rasterize(WD, wfn, { slot: "gwld-w" }), 0, 0, W, H); const lw = W / 2048, cc = cur(), I = cinfo(cc);
    for (const q of C7) for (const p of q.polys) { c.beginPath(); gpath(c, W, H, p); if (q === cc) { c.fillStyle = "rgba(250,204,21,.3)"; c.fill(); c.strokeStyle = "#facc15"; c.lineWidth = 5 * lw; }
      else { c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 1.8 * lw; } c.stroke(); }
    if (st.m[cc.k] & 1 && !I.full) { const x0 = (I.lon0 + 180) / 360 * W, x1 = (I.lon1 + 180) / 360 * W, y0 = (90 - I.lat1) / 180 * H, y1 = (90 - I.lat0) / 180 * H; c.setLineDash([16 * lw, 10 * lw]);
      c.strokeStyle = "#f97316"; c.lineWidth = 4 * lw; c.strokeRect(x0, y0, x1 - x0, y1 - y0); if (x1 > W) c.strokeRect(x0 - W, y0, x1 - x0, y1 - y0); c.setLineDash([]); }
    else if (st.m[cc.k] & 1) { const y0 = (90 - I.lat1) / 180 * H; c.strokeStyle = "#f97316"; c.lineWidth = 4 * lw; c.setLineDash([16 * lw, 10 * lw]); c.beginPath(); c.moveTo(0, y0);
      c.lineTo(W, y0); c.stroke(); c.setLineDash([]); }
  }
  // самбар: эх газрын зураг (төвтэй тэгш өнцөгт тор; Антарктид — туйлын азимут)
  function draw() {
    const c = bd.ctx, Wc = bd.cw, Hc = bd.ch, cc = cur(), I = cinfo(cc), k = cc.k, m = st.m[k] || 0, top = 50; c.fillStyle = "#cfe6f5"; c.fillRect(0, 0, Wc, Hc);
    const pj = I.full ? proj("aeqd", { lat0: -90, lon0: 0 }) : proj("eqc", { lon0: I.cLon, lat1: I.cLat }), bb = I.full ? [-180, -90, 180, -57] : [I.lon0 - 7, I.lat0 - 6, I.lon1 + 7, I.lat1 + 6];
    Mp = map2d(c, { x: 0, y: top, w: Wc, h: Hc - top, bbox: bb, proj: pj, pad: 8 }); Mp.bg("#8fc3e6").raster(WD2, wfn, 1).grat(I.full ? 15 : 10, { labels: true, color: "rgba(15,23,42,.28)", size: 13 });
    for (const p of cc.polys) Mp.poly(p, "rgba(255,255,255,.12)", "#0f172a", 2.4);
    if (m & 1) { const ex = I.ext, O = "#ea580c";
      if (!I.full) Mp.line([[I.lon0, I.lat1], [I.lon1, I.lat1], [I.lon1, I.lat0], [I.lon0, I.lat0], [I.lon0, I.lat1]].flatMap((p, q, A) => (q ? [0.25, 0.5, 0.75, 1].map((t) => [A[q - 1][0] + (p[0] - A[q - 1][0]) * t,
        A[q - 1][1] + (p[1] - A[q - 1][1]) * t]) : [p])), O, 2, [10, 7]);
      for (const [q, t] of [[ex.n, "Х"], [ex.s, "Ө"], [ex.e, "З"], [ex.w, "Б"]]) if (q) { Mp.pt(q, 6, O, "#fff"); Mp.text(q, t, { size: 15, dy: -14, color: "#7c2d12" }); } }
    if (m & 2) { const dm = cdem(cc, WD); Mp.pt(cc.hi.at, 7, "#dc2626", "#fff").text(cc.hi.at, `${cc.hi.name} ${nfi(cc.hi.h)} м`, { size: 14, dy: -16, max: 300 });
      Mp.pt(cc.lo.at, 7, "#2563eb", "#fff").text(cc.lo.at, `${cc.lo.name} ${nfi(cc.lo.h)} м`, { size: 14, dy: 17, max: 300 }); if (dm.hiAt) Mp.pt(dm.hiAt, 4, "#fde047", "#7f1d1d"); }
    if (walk && walk.k === k) { const n = anim ? Math.min(walk.pts.length, anim.i + 2) : walk.pts.length, pts = walk.pts.slice(0, n); Mp.line(pts, "#e11d48", 2.6); for (const q of pts) Mp.pt(q, 3, "#e11d48", null); }
    Mp.scale(); Mp.north(); Mp.frame("#334155", 2);
    c.fillStyle = "#0f172a"; c.fillRect(0, 0, Wc, top); tx(c, cc.name, 16, top / 2, { s: 26, w: 800, c: "#f8fafc", max: 330 });
    const info = [m & 1 ? `Талбай ${nf(I.At / 1e6, 2)} сая км²` : "", walk && walk.k === k ? `Эрэг ${nfi(walk.L)} км (${walk.r} км алхам)` : ""].filter(Boolean).join(" · ");
    tx(c, info || "Хэмжилт хийгээгүй", Wc - 16, top / 2, { s: 19, w: 700, c: "#fde68a", a: "right", max: Wc - 380 }); bd.dirty();
  }
  function divIdle() { placeDiv([bd.cw - 120, bd.ch - 60], [bd.cw - 40, bd.ch - 60]); }
  function divAt(i) { if (!walk || !Mp) return divIdle(); const a = Mp.xy(...walk.pts[Math.min(i, walk.pts.length - 1)]), b = Mp.xy(...walk.pts[Math.min(i + 1, walk.pts.length - 1)]); if (a && b) placeDiv(a, b); }
  function markers() { const cc = cur(), on = !!(st.m[cc.k] & 2); mHi.visible = mLo.visible = on;
    if (on) { mHi.position.copy(Gb.ll(cc.hi.at[1], cc.hi.at[0], 1.03)); mLo.position.copy(Gb.ll(cc.lo.at[1], cc.lo.at[0], 1.03)); } }
  function chart() {
    const cs = st.coast[P.ct] || {}, pts = Object.keys(cs).map(Number).sort((a, b) => a - b).map((r) => [Math.log10(r), Math.log10(cs[r])]), f = fitLin(pts);
    X.plotSet(0, pts); X.plotSet(1, f && pts.length >= 2 ? [[pts[0][0], f.a + f.b * pts[0][0]], [pts[pts.length - 1][0], f.a + f.b * pts[pts.length - 1][0]]] : []);
  }
  const Dfr = (k) => { const cs = st.coast[k] || {}, pts = Object.keys(cs).map(Number).map((r) => [Math.log10(r), Math.log10(cs[r])]), f = pts.length >= 3 ? fitLin(pts) : null; return f ? 1 - f.b : NaN; };
  const sdi = (k, r) => { const L0 = st.coast[k]?.[r], I = cinfo(C7.find((c) => c.k === k)); return L0 ? L0 / (2 * Math.sqrt(Math.PI * I.A)) : NaN; };
  function select(now) { const cc = cur(), I = cinfo(cc); aim.to(I.full ? -80 : I.cLat, I.full ? 0 : I.cLon); if (now) aim.tick(0, true); if (lastK !== cc.k) { lastK = cc.k; Gb.repaint(); } markers(); draw(); chart();
    if (!anim) divIdle(); }
  function measureCoast() {
    const cc = cur(), I = cinfo(cc), r = +P.ruler, w0 = divider(I.ring, r, s0(cc)); walk = { k: cc.k, r, L: w0.L, pts: w0.pts, steps: w0.steps }; anim = { i: 0, t: 0 };
    (st.coast[cc.k] ||= {})[r] = Math.round(w0.L); chart(); draw(); X.step(3);
    X.note(`${cc.name}: ${w0.steps} алхам × ${r} км + үлдэгдэл = ${nfi(w0.L)} км`);
  }
  function rec() {
    const cc = cur(), k = cc.k, I = cinfo(cc), m = st.m[k] || 0, dm = m & 2 ? cdem(cc, WD) : null, r = +P.ruler, Lc = st.coast[k]?.[r];
    X.row([cc.name, m & 1 ? nf(I.At / 1e6, 2) : "—", nf(cc.area, 2), m & 1 ? `${nf(I.lat0, 1)}…${nf(I.lat1, 1)}°` : "—", dm ? nfi(dm.hi) : "—", dm ? nfi(dm.mean) : "—", Lc ? nfi(Lc) : "—",
      Lc ? nf(sdi(k, r), 2) : "—", nf(Dfr(k), 3)]);
    st.rec.push([k, r]); if (st.rec.length > 40) st.rec.shift(); X.step(4); X.note(`Бүртгэв: ${cc.name}`);
  }
  function score() {
    const ms = KS.filter((k) => st.m[k] & 1), dm = KS.filter((k) => st.m[k] & 2), d3 = KS.filter((k) => Object.keys(st.coast[k] || {}).length >= 3);
    const byR = {}; for (const k of KS) for (const r of Object.keys(st.coast[k] || {})) (byR[r] ||= []).push(k); const rB = Object.keys(byR).sort((a, b) => byR[b].length - byR[a].length)[0];
    const same = rB ? byR[rB] : [], best = same.length ? same.reduce((a, b) => (sdi(b, +rB) > sdi(a, +rB) ? b : a)) : null, rk = new Set(st.rec.map((q) => q[0]));
    const c1 = ms.length >= 4, c2 = dm.length >= 3, c3 = d3.length >= 1, c4 = same.length >= 4, c5 = c4 && P.ans === best, c6 = rk.size >= 4;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0), nm = (k) => esc(C7.find((c) => c.k === k)?.name || "—");
    const errA = ms.map((k) => { const c = C7.find((q) => q.k === k); return `${nm(k)} ${pct$((cinfo(c).At / 1e6 / c.area - 1) * 100, 0)}`; }).join(", ");
    const dl = d3.map((k) => `${nm(k)} D = ${nf(Dfr(k), 3)}`).join(", ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${ms.length} эх газрын талбай, хүрээг хэмжсэн (≥ 4, 20)${errA ? ` — лавлахаас: ${errA} (арал, эргийн хялбарчлал)` : ""}<br>` +
      `${ok(c2)} DEM-ээс өндөр, нам цэгийг ${dm.length} эх газарт хайсан (≥ 3, 15)<br>${ok(c3)} Нэг эх газарт ≥ 3 алхмаар эрэг хэмжиж Ричардсоны D олсон (25)${dl ? " — " + dl : ""}<br>` +
      `${ok(c4)} ${same.length} эх газрыг ижил (${rB || "—"} км) алхмаар хэмжсэн (≥ 4, 15)<br>` +
      `${ok(c5)} Хамгийн хэрчмэл эргийг зөв сонгосон (15)${c4 ? ` — хэмжилтээр: ${nm(best)}, SDI ${nf(sdi(best, +rB), 2)}` : ""}<br>` +
      `${ok(c6)} ${rk.size} эх газрыг бүртгэсэн (≥ 4, 10)<br>Лавлах: Британийн баруун эрэг D ≈ 1.25, Австралийн эрэг ≈ 1.13, Өмнөд Африкийн эрэг ≈ 1.02 (Ричардсон, Мандельброт); ` +
      `тойрог SDI = 1. Бүдүүвч тойм (45–105 цэг) нь жижиг булан, хойгийг алгасдаг тул D бага гарна.`);
    X.step(5);
  }
  return {
    title: "Эх газрын бүтэц: талбай, хүрээ, өндөршил, эргийн шугам",
    goal: "Бөмбөрцөг ба газрын зураг дээр <b>7 эх газрын</b> байршлыг тогтоож, бөмбөрцөг дээрх олон өнцөгтөөр <b>талбай</b>, хойд-өмнөд, зүүн-баруун туйлын цэгээр " +
      "<b>өргөрөг-уртрагийн хүрээ</b>, тоон өндрийн загвараас <b>хамгийн өндөр, нам, дундаж өндөр</b>-ийг хэмжиж; эргийн шугамыг циркулиар өөр өөр алхмаар хэмжин " +
      "<b>фрактал хэмжээс</b> ба <b>хэрчмэл байдлын коэффициент</b>-оор эх газруудыг харьцуулах.",
    kit: ["Дэлхийн бөмбөрцөг (глобус)", "Эх газрын газрын зураг (төвтэй тэгш өнцөгт тор, туйлын азимут)", "Циркуль — алхам 125–2 000 км", "Тоон өндрийн загвар (DEM, 1° нүд)",
      "Бөмбөрцөг дээрх олон өнцөгтийн талбай тооцоолох арга"],
    theory: "<b>Талбай:</b> бөмбөрцөг дээрх олон өнцөгт A = R²/2·|Σ Δλ·(2 + sin φ<sub>i</sub> + sin φ<sub>i+1</sub>)|, R = 6 371 км. Лавлах талбайд арал, хойгийг бүрэн оруулдаг.<br>" +
      "<b>Хүрээ:</b> хойд-өмнөд урт ≈ Δφ·111.2 км; зүүн-баруун өргөн ≈ Δλ·111.2·cos φ км (уртрагийн 1° өргөрөг ихсэхэд богиносно).<br>" +
      "<b>Эргийн шугамын парадокс (Ричардсон):</b> алхам ε жижиг байх тусам урт L(ε) ихэснэ: L = F·ε<sup>1−D</sup>, log L-ийг log ε-ээр зурахад налуу 1 − D; " +
      "D = 1 — гөлгөр, D → 1.3 — их хэрчмэл.<br><b>SDI</b> = L / (2√(πA)) — ижил талбайтай тойргийн урттай харьцуулсан эргийн хэрчмэл байдал.<br>" +
      "<b>Дундаж өндөр (ойролцоо):</b> Антарктид ≈ 2 200 м (мөсөөр), Ази ≈ 960, Африк ≈ 750, Хойд Америк ≈ 720, Өмнөд Америк ≈ 590, Европ ≈ 340, Австрали ≈ 340 м.",
    safety: "Компьютерийн ажил. Эх газрын тойм ба DEM нь бүдүүвч (ойролцоо) — албан ёсны талбай, хилийг орлохгүй; хээрийн GPS хэмжилтэд газрын зургийн масштаб, " +
      "хэмжсэн алхмыг заавал тэмдэглэнэ.",
    steps: ["Эх газрыг сонгож, бөмбөрцөг ба зураг дээр байршлыг (өргөрөг, уртраг, хөрш далай) харна.",
      "«Талбай, хүрээ хэмжих» — талбайг лавлахтай, хойд-өмнөд, зүүн-баруун цэгийг харьцуулна.", "«Өндөр, нам цэг (DEM)» — хамгийн өндөр, нам, дундаж өндрийг уншина.",
      "Циркулийн алхмыг 125 → 2 000 км болгож «Эргийн шугам хэмжих» — Ричардсоны график, D.",
      "Дор хаяж 4 эх газрыг ижил алхмаар хэмжиж «Бүртгэх»; хамгийн хэрчмэлийг сонгоно.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "ct", n: "Эх газар", opts: C7.map((c) => [c.k, c.name]), v: "asia" },
      { k: "ruler", n: "Циркулийн алхам", opts: RUL.map((r) => [r, `${nfi(r)} км`]), v: 500 },
      { k: "st0", n: "Эхлэх цэг", opts: [[0, "А"], [1, "Б"], [2, "В"], [3, "Г"]], v: 0 },
      { k: "ans", n: "Хамгийн хэрчмэл эрэгтэй эх газар", opts: [["none", "— сонгоогүй"]].concat(C7.map((c) => [c.k, c.name])), v: "none" },
    ],
    actions: [{ k: "area", n: "Талбай, хүрээ хэмжих", icon: "board" }, { k: "dem", n: "Өндөр, нам цэг (DEM)", icon: "search" },
      { k: "coast", n: "Эргийн шугам хэмжих", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "log₁₀ алхам ε, км", y: "log₁₀ эргийн урт L, км", type: "both", series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "Шугаман тохируулга", c: "#64748b" }] },
    cols: ["Эх газар", "Талбай, сая км²", "Лавлах", "Өргөрөг", "Дээд өндөр (DEM), м", "Дундаж, м", "Эрэг, км", "SDI", "D"],
    view: SM ? K.view({ w: 8.2, h: 10.6, target: [0, 3.4, -0.3], dir: [0, 0.3, 1] }) : K.view({ w: 15.2, h: 6.8, target: [-0.3, 2.4, 0], dir: [0, 0.3, 1] }),
    reset() { st.seed = seed0(); st.m = {}; st.coast = {}; st.rec = []; walk = anim = null; X.clearRows(); X.result(null); lastK = ""; select(true); },
    onParam(k) {
      if (k === "ct") { walk = walk && walk.k === P.ct ? walk : null; anim = null; select(); X.step(0); }
      else if (k === "ruler" || k === "st0") { anim = null; draw(); divIdle(); }
      else if (k === "ans") X.step(4);
    },
    onAction(k) {
      const cc = cur();
      if (k === "area") { st.m[cc.k] = (st.m[cc.k] || 0) | 1; Gb.repaint(); draw(); X.step(1); const I = cinfo(cc);
        X.note(`${cc.name}: ${nf(I.At / 1e6, 2)} сая км² (лавлах ${nf(cc.area, 2)}); ${nf((I.lat1 - I.lat0) * 111.2, 0)} км хойд-өмнөд`); }
      else if (k === "dem") { st.m[cc.k] = (st.m[cc.k] || 0) | 2; markers(); draw(); X.step(2); const dm = cdem(cc, WD); X.note(`DEM: дээд ${nfi(dm.hi)} м, дундаж ${nfi(dm.mean)} м`); }
      else if (k === "coast") measureCoast();
      else if (k === "rec") rec();
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); aim.tick(dt);
      if (anim && walk) { anim.t += dt; if (anim.t > 0.12) { anim.t = 0; anim.i++; if (anim.i >= walk.pts.length - 1) { anim = null; draw(); divAt(walk.pts.length - 2); } else { draw(); divAt(anim.i); } } }
    },
    read() {
      const cc = cur(), k = cc.k, I = cinfo(cc), m = st.m[k] || 0, dm = m & 2 ? cdem(cc, WD) : null, r = +P.ruler, Lc = st.coast[k]?.[r];
      return [["Эх газар", cc.name], ["Талбай (хэмжсэн)", m & 1 ? nf(I.At / 1e6, 2) : "—", "сая км²"], ["Лавлах талбай", nf(cc.area, 2), "сая км²"],
        ["Өргөргийн хүрээ", m & 1 ? `${lat$(I.lat0)} – ${lat$(I.lat1)}` : "—"], ["Уртрагийн хүрээ", m & 1 ? (I.full ? "бүх уртраг (туйлыг хамарна)" : `${lon$(w180(I.lon0))} – ${lon$(w180(I.lon1))}`) : "—"],
        ["Хойд–өмнөд урт", m & 1 ? nfi((I.lat1 - I.lat0) * 111.2) : "—", "км"], ["Хамгийн өндөр (DEM / лавлах)", dm ? `${nfi(dm.hi)} / ${nfi(cc.hi.h)}` : "—", "м"],
        ["Хамгийн нам (DEM / лавлах)", dm ? `${nfi(dm.lo)} / ${nfi(cc.lo.h)}` : "—", "м"], ["Дундаж өндөр (DEM / лавлах)", dm ? `${nfi(dm.mean)} / ${nfi(CMEAN[k])}` : "—", "м"],
        ["Эргийн урт (алхам " + nfi(r) + " км)", Lc ? nfi(Lc) : "—", "км"], ["SDI", Lc ? nf(sdi(k, r), 2) : "—"], ["Фрактал хэмжээс D", nf(Dfr(k), 3)]];
    },
    busy: () => !!anim,
    snap: () => pack({ seed: st.seed, m: st.m, coast: st.coast, rec: st.rec }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.m = {}; if (s.m && typeof s.m === "object") for (const k of KS) { const v = Math.round(num(s.m[k], 0, 3, 0)); if (v) st.m[k] = v; }
      st.coast = {}; if (s.coast && typeof s.coast === "object") for (const k of KS) { const o = s.coast[k]; if (!o || typeof o !== "object") continue;
        for (const r of RUL) { const v = num(o[r], 1, 2e5, 0); if (v) (st.coast[k] ||= {})[r] = Math.round(v); } }
      st.rec = (Array.isArray(s.rec) ? s.rec.slice(-40) : []).filter((q) => Array.isArray(q)).map((q) => [oneOf(q[0], KS, "asia"), oneOf(q[1], RUL, 500)]);
      walk = anim = null; lastK = ""; select(true);
    },
  };
};

/* ======================= ocean — далайн бүтэц ======================= */
const OCK = ["pac", "atl", "ind", "sou", "arc"], OCC = ["#7fb4f0", "#5fd3a5", "#f6c453", "#b39cf5", "#e6eef7"];
const ISTH = [[7, -77.5], [9, -80], [10, -84], [13, -87.5], [15, -92], [17, -95], [20, -100], [25, -103], [32, -106]];
const isth = (la) => { for (let q = 1; q < ISTH.length; q++) if (la <= ISTH[q][0]) { const [a, x0] = ISTH[q - 1], [b, x1] = ISTH[q]; return x0 + (x1 - x0) * (la - a) / (b - a); } return -106; };
// 5 далайн бүдүүвч хил: Өмнөд — 60° ө.ө.-ээс өмнө; Хойд мөсөн — 66° х.ө.-ээс хойш ба Гудзон, Баффин; Атлант/Энэтхэг — 20° з.у.; Энэтхэг/Номхон —
// Индонез, 147° з.у. (Тасмани); Атлант/Номхон — Төв Америкийн хоолой, Дрейкийн хоолой (≈ 70° б.у.)
function oceanOf(lo, la) {
  if (la <= -60) return 3;
  if (la >= 66 || (lo >= -95 && lo <= -64 && la >= 51 && !(lo > -66 && la < 60))) return 4;
  if (lo >= 20 && lo <= 147) { if (lo < 45 && la > 30) return 1; if (la < 31 && (lo < 100 || (la < -9 && lo < 129) || la < -12 || (lo < 104 && la < 6))) return 2; return 0; }
  if (la >= 7 && la <= 32 && lo > -120 && lo < -60) return lo > isth(la) ? 1 : 0;
  if (la > 32 && lo > -106 && lo < 20) return 1;
  if (la > -60 && la < 7 && lo > -70 && lo < 20) return 1;
  return lo > -70 && lo < 20 && la >= 7 ? 1 : 0;
}
let OGR = null;
function oceanGrid(D) {
  if (OGR) return OGR; const lm = D.landMask(360, 180), WD = demP(D), g = { w: 360, h: 180, a: new Float32Array(64800).fill(NaN), cell: 111195, bbox: [-180, -90, 180, 90] };
  const lk = D.W.lakes.filter((l) => l.poly).map((l) => [GK.bbox(l.poly), l.poly]), area = [0, 0, 0, 0, 0], deep = [0, 0, 0, 0, 0], at = [null, null, null, null, null];
  for (let j = 0; j < 180; j++) { const la = 89.5 - j, ca = cellKm2(la); for (let i = 0; i < 360; i++) { const k = j * 360 + i, lo = -179.5 + i; if (lm[k]) continue;
    if (lk.some(([b, p]) => lo >= b[0] && lo <= b[2] && la >= b[1] && la <= b[3] && pip([lo, la], p))) continue;
    const o = oceanOf(lo, la); g.a[k] = o; area[o] += ca; if (WD.a[k] < deep[o]) { deep[o] = WD.a[k]; at[o] = [lo, la]; } } }
  return (OGR = { g, area, deep, at });
}
// цуурай хэмжилтийн 6 огтлол: c — усны баганын дундаж дууны хурдны суурь (сургалтын утга, м/с; seed ±8)
const TRS = [
  { k: "atl", n: "Атлант: Уругвай → Өмнөд Африк", s: "Атлант", oc: 1, a: [-53, -34.5], b: [18, -33.5], c: 1503 },
  { k: "mar", n: "Номхон: Филиппин → Марианы суваг", s: "Мариан", oc: 0, a: [125.5, 11.5], b: [168, 11], c: 1522 },
  { k: "epr", n: "Номхон: Чили → Зүүн Номхон далайн өргөгдөл", s: "Чили", oc: 0, a: [-70.3, -20], b: [-125, -20], c: 1512 },
  { k: "ind", n: "Энэтхэгийн: Мадагаскар → Австрали", s: "Энэтхэг", oc: 2, a: [48, -21], b: [113.5, -23], c: 1516 },
  { k: "arc", n: "Хойд мөсөн: Лаптевын тэнгис → Гренланд", s: "Хойд мөсөн", oc: 4, a: [125, 74], b: [-35, 83], c: 1462 },
  { k: "sou", n: "Өмнөд: Антарктидын хойг → Өмнөд Сандвич", s: "Өмнөд", oc: 3, a: [-60, -64], b: [-15, -56], c: 1468 },
];
const FT = [["shelf", "Эх газрын тавиур"], ["slope", "Эх газрын налуу, өргөгдөл"], ["plain", "Далайн гүний тал"], ["ridge", "Далайн дунд нуруу"], ["trench", "Гүн суваг"]];
const TRC = {};
function transect(D, t) {
  if (TRC[t.k]) return TRC[t.k];
  const W7 = demP(D, 720), NS = 241, route = gcPath(t.a, t.b, NS), Lt = hav(t.a, t.b), dS = Lt / (NS - 1), z = new Float32Array(NS), cls = new Int8Array(NS);
  route.forEach((p, i) => { z[i] = D.sample(W7, p[0], p[1], true); });
  // профилийн хэлбэр (лавлах): тавиур > −200 м; гүн суваг < −6 000 м; эргээс (тавиураас) 350 км дотор — налуу; > −3 600 м — нуруу; бусад — гүний тал
  for (let i = 0; i < NS; i++) { const zz = z[i]; if (zz >= 0) { cls[i] = -1; continue; } if (zz > -200) { cls[i] = 0; continue; } if (zz < -6000) { cls[i] = 4; continue; }
    let dc = 1e9; for (let q = 0; q < NS; q++) if (z[q] > -200) dc = Math.min(dc, Math.abs(q - i) * dS); cls[i] = dc < 350 && zz > -4200 ? 1 : zz > -3600 ? 3 : 2; }
  const GW = 161, GH = 17, g = { w: GW, h: GH, a: new Float32Array(GW * GH), cell: Lt * 1000 / (GW - 1) };
  for (let i = 0; i < GW; i++) { const f = i / (GW - 1) * (NS - 1), i0 = Math.min(NS - 2, Math.floor(f)), p = route[Math.round(f)], br = bearing(route[i0], route[i0 + 1]);
    for (let j = 0; j < GH; j++) { const off = (j - (GH - 1) / 2) * Lt / (GW - 1), q = off ? dest(p, br + (off > 0 ? 90 : -90), Math.abs(off)) : p; g.a[j * GW + i] = D.sample(W7, q[0], q[1], true); } }
  return (TRC[t.k] = { route, Lt, dS, NS, z, cls, g });
}
M.ocean = (X, K, B, G, D) => {
  const SM = K.small, P = X.p, TK = TRS.map((t) => t.k), FK = FT.map((f) => f[0]), DXS = [25, 50, 100, 200], OC = D.W.ocean, OG = oceanGrid(D);
  const st = { seed: seed0(), pos: {}, pings: {}, ctd: {}, tags: [], area: 0, run: 0 };
  const ti = () => Math.max(0, TK.indexOf(P.tr)), TQ = (i = ti()) => transect(D, TRS[i]);
  const cTrue = (i) => Math.round(TRS[i].c + (rx(hash(st.seed, i, 99))() - 0.5) * 16), cUse = (i = ti()) => (P.cv === "ctd" && st.ctd[TRS[i].k] ? cTrue(i) : 1500);
  const zAt = (Q, d) => { const f = clamp(d / Q.dS, 0, Q.NS - 1), i = Math.min(Q.NS - 2, Math.floor(f)), u = f - i; return Q.z[i] * (1 - u) + Q.z[i + 1] * u; };
  const clsAt = (Q, d) => Q.cls[clamp(Math.round(d / Q.dS), 0, Q.NS - 1)];
  // цуурайны хоёр тийшийн хугацаа t = 2h/c (жинхэнэ гүн + ёроолын жижиг барзгар, seed-ээр); хуурай газар → NaN
  const echo = (i, d) => { const h0 = -zAt(TQ(i), d); if (!(h0 > 5)) return NaN; const R = rx(hash(st.seed, i, Math.round(d))); return 2 * Math.max(3, h0 * (1 + 0.003 * R.g()) + 6 * R.g()) / cTrue(i); };
  const pos = () => st.pos[P.tr] || 0, pings = () => st.pings[P.tr] || [];
  let TT = null, hxN = 1, flash = 0, ctdA = -1, gate = 0, bob = 0;
  const ship = K.sculpt("gwld-ship", (s) => s.box(0.78, 0.13, 0.26, 0, 0, 0, "#b91c1c").box(0.74, 0.04, 0.24, 0, 0.13, 0, "#f8fafc").box(0.2, 0.17, 0.18, -0.16, 0.17, 0, "#e2e8f0")
    .box(0.1, 0.06, 0.19, -0.16, 0.34, 0, "#1e3a8a").cyl(0.012, 0.012, 0.32, -0.16, 0.34, 0, "#334155").cyl(0.04, 0.045, 0.14, 0.12, 0.17, 0, "#f59e0b").box(0.16, 0.08, 0.2, 0.28, 0.17, 0, "#94a3b8"));
  K.put(ship); X.tag(ship, "Судалгааны хөлөг — ёроол руу дууны импульс илгээж, цуурайны хугацааг хэмжинэ");
  const beam = K.beam([0, 0, 0], [0, -1, 0], { c: "#67e8f9", r: 0.03, op: 0.5 }), cable = K.rod(0.006, "#0f172a"), probe = K.sculpt("gwld-ctd", (s) => s.cyl(0.055, 0.055, 0.22, 0, -0.22, 0, "#f59e0b")
    .cyl(0.075, 0.075, 0.035, 0, 0, 0, "#334155").cyl(0.02, 0.02, 0.05, 0, -0.27, 0, "#64748b")); K.put(cable); K.put(probe); probe.visible = cable.visible = false;
  const dots = G.parts(300, { size: SM ? 0.09 : 0.075, color: "#fde047" });
  const dev = X.device({ w: 2.9, h: 2.0, d: 1.2, color: "#e2e8f0", screen: { w: 2.5, h: 1.3, y: 1.2, px: 520, bg: "#04111f", fg: "#7dd3fc" }, label: "Цуурай гүн хэмжигч" });
  X.add(dev.g, SM ? 2.5 : 5.7, 0, SM ? 2.4 : 2.1, SM ? -0.3 : -0.5); if (SM) dev.g.scale.setScalar(0.72); X.tag(dev.g, "Цуурай гүн хэмжигч (эхолот) — эхограмм: хугацаа ↔ зай");
  const bd = G.board(1024, 520, { w: SM ? 5.4 : 5.0, at: SM ? [-1.5, 0, 2.5] : [-5.3, 0, 0.9], tilt: SM ? -1.2 : -0.38, title: "Дэлхийн далай" }); if (!SM) bd.g.rotation.y = 0.5;
  const _a = new T.Vector3(), _b = new T.Vector3(), waterY = () => TT.g.localToWorld(_a.set(0, TT.yOf(0), 0)).y;
  const gi = (d) => clamp(d / TQ().Lt, 0, 1) * (TQ().g.w - 1), mid = () => (TQ().g.h - 1) / 2;
  function build() {
    const Q = TQ(), s = gstats(Q.g), rel = Math.max(4000, -s.min + Math.max(0, s.max)), size = SM ? 8.6 : 10.6; TT?.dispose(); hxN = 2.5 * Q.Lt * 1000 / (size * rel);
    TT = G.terrain(Q.g, { size, hx: hxN, at: SM ? [0, 0.05, -1.3] : [1.6, 0.05, -1.5], color: (z) => wcol(z), sea: 0, pick: (i) => { if (st.run) return; setPos(i / (Q.g.w - 1) * Q.Lt); },
      tag: "Далайн ёроолын огтлол (DEM) — дарж хөлгийг тэр цэгт аваачна" });
    TT.g.traverse((o) => { if (o.isMesh && o.renderOrder === 2 && o.material?.transparent) o.material.opacity = 0.34; });
    placeShip(); dotsSet(); chart(); drawBoard(); screen();
  }
  function placeShip() {
    const p = TT.c2w(gi(pos()), mid()), wy = waterY(); ship.position.set(p.x, wy, p.z); const f = TT.c2w(gi(pos()), mid(), 0.01);
    beam.set([p.x, wy - 0.02, p.z], [f.x, f.y, f.z]); beam.show(flash > 0);
  }
  function dotsSet() {
    const L0 = pings(), wy = waterY(), c = cUse(); let n = 0;
    for (const d of L0) { if (n >= dots.n) break; const t = echo(ti(), d); if (!(t > 0)) continue; const p = TT.c2w(gi(d), mid()); dots.set(n++, p.x, wy - c * t / 2 * TT.vS, p.z); }
    for (let q = n; q < dots.n; q++) dots.hide(q); dots.flush();
  }
  function chart() {
    const Q = TQ(), c = cUse(), pts = []; for (const d of pings()) { const t = echo(ti(), d); if (t > 0) pts.push([+d.toFixed(1), -Math.round(c * t / 2)]); }
    X.plotSet(0, pts); X.plotSet(1, P.ref ? Array.from({ length: 121 }, (_, q) => { const d = q / 120 * Q.Lt; return [+d.toFixed(1), Math.round(Math.min(0, zAt(Q, d)))]; }) : []);
    X.chartCfg({ lines: st.tags.filter((g) => g[0] === P.tr).slice(-8).map((g) => ({ x: g[1], n: FT[FK.indexOf(g[2])][1].split(" ").pop(), c: "#e11d48" })) });
  }
  function screen() {
    const Q = TQ(), c = cUse(), L0 = pings(), tm = Math.max(4, ...L0.map((d) => echo(ti(), d)).filter((v) => v > 0)) * 1.1, d0 = pos(), t0 = echo(ti(), d0);
    dev.scr.set((x, W, H) => {
      const l = 54, r = 12, tp = 44, bt = 26, pw = W - l - r, ph = H - tp - bt; x.fillStyle = "#04111f"; x.fillRect(0, 0, W, H); x.strokeStyle = "#12344f"; x.lineWidth = 1;
      for (let q = 0; q <= 4; q++) { const y = tp + ph * q / 4; x.beginPath(); x.moveTo(l, y); x.lineTo(l + pw, y); x.stroke(); tx(x, nf(tm * q / 4, 1), l - 6, y, { s: 15, c: "#7dd3fc", a: "right" }); }
      tx(x, "t, с", 8, tp - 14, { s: 15, c: "#7dd3fc" }); tx(x, `0 … ${nfi(Q.Lt)} км`, l + pw, H - 12, { s: 15, c: "#7dd3fc", a: "right" });
      x.fillStyle = "#fde047"; for (const d of L0) { const t = echo(ti(), d); if (t > 0) x.fillRect(l + d / Q.Lt * pw - 2, tp + t / tm * ph - 2, 4, 4); }
      const sx = l + d0 / Q.Lt * pw; x.strokeStyle = "#f43f5e"; x.beginPath(); x.moveTo(sx, tp); x.lineTo(sx, tp + ph); x.stroke();
      tx(x, t0 > 0 ? `t = ${nf(t0, 3)} с → h = ${nfi(c * t0 / 2)} м (c = ${nfi(c)} м/с)` : "Хөлөг эрэг/хуурай газар дээр", 10, 20, { s: 19, c: "#e0f2fe", max: W - 20 });
    });
  }
  function drawBoard() {
    const c = bd.ctx, Wc = bd.cw, Hc = bd.ch, Q = TQ(); c.fillStyle = "#0f172a"; c.fillRect(0, 0, Wc, Hc);
    const Mp = map2d(c, { x: 0, y: 40, w: Wc, h: Hc - 40, bbox: [-180, -78, 180, 85], pad: 4 });
    if (st.area) Mp.raster(OG.g, (v) => h2r(OCC[v | 0]), 1).raster(demP(D), (z) => (z >= 0 ? wcol(z) : null), 1); else Mp.raster(demP(D), wfn, 1);
    Mp.grat(30, { color: "rgba(255,255,255,.25)" });
    for (const t of TRS) Mp.line(gcPath(t.a, t.b, 40), t.k === P.tr ? "#facc15" : "rgba(255,255,255,.55)", t.k === P.tr ? 3.5 : 1.6, t.k === P.tr ? null : [6, 5]);
    const sp = Q.route[clamp(Math.round(pos() / Q.dS), 0, Q.NS - 1)]; Mp.pt(sp, 7, "#ef4444", "#fff");
    for (const s of D.W.sea.slice(0, SM ? 10 : 26)) Mp.pt(s.at, 2.5, "#f8fafc", null);
    OC.forEach((o, q) => Mp.text(o.at, st.area ? `${o.name} ${nf(OG.area[OCK.indexOf(o.k)] / 1e6, 1)}` : o.name, { size: 15, color: "#0f172a", max: 260 }));
    tx(c, st.area ? "5 далай (нүд тоолсон талбай, сая км²) · шар — огтлол" : "Далайн ёроолын гүн · шар — огтлол, улаан — хөлөг", 14, 21, { s: 20, c: "#f8fafc", max: Wc - 28 }); bd.dirty();
  }
  function setPos(d) { st.pos[P.tr] = clamp(Math.round(d), 0, Math.round(TQ().Lt)); placeShip(); screen(); drawBoard(); }
  function ping(d) { const a = (st.pings[P.tr] ||= []); if (a.length >= 300) return; a.push(Math.round(d)); flash = 0.12; }
  function sail(on) { st.run = on ? 1 : 0; X.act("sail", { n: on ? "Зогсоох" : "Хэмжилт эхлүүлэх", on }); if (on) { if (pos() >= TQ().Lt - 1) { st.pos[P.tr] = 0; st.pings[P.tr] = []; } X.step(1); } }
  function tag() {
    const Q = TQ(), d = pos(), a = pings(), near = a.reduce((b, q) => (Math.abs(q - d) < Math.abs(b - d) ? q : b), -1e9);
    if (Math.abs(near - d) > Math.max(+P.dx, Q.dS)) { X.note("Энэ цэгт цуурай хэмжилт алга — хөлгийг хэмжсэн хэсэгт аваачна уу", true); return; }
    const t = echo(ti(), near), au = clsAt(Q, near), hM = cUse() * t / 2, h0 = -zAt(Q, near), my = FK.indexOf(P.ft);
    if (!(t > 0)) { X.note("Хуурай газар — ёроол алга", true); return; }
    st.tags.push([P.tr, near, P.ft]); if (st.tags.length > 30) st.tags.shift();
    X.row([TRS[ti()].s, `${nfi(near)} км`, `${nfi(hM)} м`, `${nfi(h0)} м`, pct$((hM / h0 - 1) * 100, 1), `${FT[my][1]} (профиль: ${au >= 0 ? FT[au][1] : "хуурай газар"} ${ok(au === my)})`]);
    chart(); X.step(3); X.note(au === my ? "Хэлбэр профильтой таарав ✓" : "Профилийн шинжээр өөр хэлбэр байна ✗", au !== my);
  }
  function countArea() {
    st.area = 1; drawBoard(); X.step(0);
    OC.forEach((o) => { const q = OCK.indexOf(o.k), a = OG.area[q] / 1e6; X.row([o.name, "нүд тоолсон (1°)", `${nf(a, 1)} сая км²`, `${nf(o.area, 1)} сая км²`, pct$((a / o.area - 1) * 100, 1),
      `хамгийн гүн: ${o.depthMax.name} ${nfi(o.depthMax.h)} м (DEM ${nfi(OG.deep[q])} м)`]); });
    X.note("5 далайн талбайг 1° нүдээр тоолов (хил — бүдүүвч)");
  }
  const cover = (k) => { const a = st.pings[k] || []; if (a.length < 2) return 0; const Lt = transect(D, TRS[TK.indexOf(k)]).Lt; return (Math.max(...a) - Math.min(...a)) / Lt; };
  function score() {
    const full = TK.filter((k) => cover(k) >= 0.8), occ = new Set(TK.filter((k) => cover(k) >= 0.3).map((k) => TRS[TK.indexOf(k)].oc));
    const good = new Set(); for (const [k, d, f] of st.tags) { const Q = transect(D, TRS[TK.indexOf(k)]); if (clsAt(Q, d) === FK.indexOf(f)) good.add(f); }
    const im = TK.indexOf("mar"), Qm = transect(D, TRS[im]), am = st.pings.mar || [], cm = cUse(im);
    let dmx = 0, dref = 0; for (const d of am) { const t = echo(im, d); if (t > 0 && cm * t / 2 > dmx) { dmx = cm * t / 2; dref = -zAt(Qm, d); } }
    const c1 = !!st.area, c2 = full.length >= 2, c3 = good.size, c4 = Object.keys(st.ctd).length >= 1 && P.cv === "ctd", c5 = dref > 0 && Math.abs(dmx / dref - 1) < 0.02 && dmx > 8000, c6 = occ.size >= 3;
    const sc = (c1 ? 10 : 0) + (c2 ? 20 : 0) + c3 * 5 + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 5 далайн талбайг нүд тоолох аргаар олсон (10)<br>${ok(c2)} ${full.length} огтлолыг ≥ 80 % хэмжсэн (≥ 2, 20)<br>` +
      `${ok(c3 >= 5)} Ёроолын ${c3} хэлбэрийг профилиар зөв таньсан (5 оноо тус бүр, 25)${c3 ? ": " + [...good].map((f) => FT[FK.indexOf(f)][1]).join(", ") : ""}<br>` +
      `${ok(c4)} CTD-ээр дууны хурдыг хэмжиж тооцоонд засвар хийсэн (15)<br>${ok(c5)} Марианы сувгийн хамгийн гүнийг ±2 %-д хэмжсэн (15)${dmx ? ` — ${nfi(dmx)} м (DEM ${nfi(dref)} м; лавлах ` +
      `Челленджерийн гүн ≈ 10 935 м)` : ""}<br>${ok(c6)} ${occ.size} далайд хэмжилт хийсэн (≥ 3, 15)<br>` +
      `Жишээ: c = 1 500 м/с, t = 13.4 с → h = 1 500 × 13.4 / 2 ≈ 10 050 м; дууны хурд 1 % зөрөхөд гүн 1 % зөрнө (10 км-т 100 м).`);
    X.step(5);
  }
  return {
    title: "Далайн бүтэц: далайн талбай, цуурай гүн хэмжигч, ёроолын профиль",
    goal: "<b>5 далай</b> ба томоохон тэнгисийн тархалт, талбайг (нүд тоолох арга) тодорхойлж, судалгааны хөлгийн <b>цуурай гүн хэмжигч</b>-ээр дууны импульсийн хоёр тийшийн " +
      "хугацаанаас гүнийг (h = c·t/2) хэмжин <b>далайн ёроолын профиль</b> зураглах; эх газрын тавиур, налуу, гүний тал, далайн дунд нуруу, гүн сувгийг профилиар таньж, " +
      "дууны хурдны (CTD) засварын нөлөөг үнэлэх.",
    kit: ["Судалгааны хөлөг", "Цуурай гүн хэмжигч (эхолот) — эхограмм", "CTD зонд (температур, давсжилт, гүн → дууны хурд)", "Ёроолын огтлол (DEM, 1/2° нүд)",
      "Дэлхийн далайн зураг (1° нүд)"],
    theory: "<b>Цуурай гүн хэмжигч:</b> h = c·t/2, t — импульс ёроолд ойж ирэх хоёр тийшийн хугацаа, c ≈ 1 500 м/с (далайн усны дундаж; 1 450–1 540 м/с температур, давсжилт, " +
      "даралтаас хамаарна — CTD-ээр хэмжиж засна).<br><b>Ёроолын хэлбэр:</b> эх газрын тавиур (0 … −200 м, налуу < 0.1°), эх газрын налуу ба өргөгдөл (−200 … −4 000 м, 2–5°), " +
      "далайн гүний тал (−4 000 … −6 000 м, хамгийн хавтгай), далайн дунд нуруу (тэлэх хил, −2 500 м орчим), гүн суваг (шингээх хил, −6 000 … −11 000 м).<br>" +
      "<b>Талбай:</b> 1° нүдний талбай = R²·Δλ·(sin φ<sub>2</sub> − sin φ<sub>1</sub>); далайн хил нь тохиролцоо (лавлах утга захын тэнгисийг өөрөөр оруулдаг).<br>" +
      "Лавлах (ойролцоо): Номхон 165.2, Атлант 106.5, Энэтхэгийн 70.6, Өмнөд 22.0, Хойд мөсөн 15.6 сая км²; ёроолын огтлолыг DEM-ээс авсан (босоо өсгөлттэй).",
    safety: "Компьютерийн ажил. Бодит хөлгийн судалгаанд тавцан дээр аврах хантааз, зонд буулгах өлгүүрийн аюулгүйн бүс, цахилгаан хэмжигчийн ус хамгаалалт заавал; " +
      "далайн шуургатай үед зонд буулгахгүй.",
    steps: ["«Далайн талбай тоолох» — 5 далайн талбайг лавлахтай харьцуулна.", "Огтлолыг сонгож «Хэмжилт эхлүүлэх» — хөлөг явж, цуурай хэмжилт хийнэ.",
      "«CTD зонд» — дууны хурдыг хэмжиж «Тооцооны дууны хурд»-ыг CTD болгож гүнийг засна.", "Профиль дээр ёроолын хэлбэрийг сонгоод хөлгийн байрлалд «Хэлбэр тэмдэглэх».",
      "Дор хаяж 3 далайн огтлолыг хэмжиж, Марианы сувгийн гүнийг олно.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "tr", n: "Огтлол", opts: TRS.map((t) => [t.k, t.n]), v: "atl" },
      { k: "dx", n: "Хэмжилтийн алхам", opts: DXS.map((d) => [d, `${d} км`]), v: 50 },
      { k: "spd", n: "Хөлгийн хурд (хурдасгасан)", opts: [[250, "250 км/с"], [500, "500 км/с"], [1000, "1 000 км/с"]], v: 500 },
      { k: "cv", n: "Тооцооны дууны хурд", opts: [["1500", "1 500 м/с (стандарт)"], ["ctd", "CTD-ээр хэмжсэн"]], v: "1500" },
      { k: "ft", n: "Ёроолын хэлбэр (тэмдэглэх)", opts: FT, v: "shelf" },
      { k: "ref", n: "DEM-ийн профилийг харуулах", bool: true, v: false },
    ],
    actions: [{ k: "sail", n: "Хэмжилт эхлүүлэх", icon: "play", pri: true }, { k: "ctd", n: "CTD зонд", icon: "drop" }, { k: "tag", n: "Хэлбэр тэмдэглэх", icon: "tag" },
      { k: "area", n: "Далайн талбай тоолох", icon: "search" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай, км", y: "Гүн, м", type: "line", series: [{ n: "Цуурай хэмжигч", c: "#0284c7" }, { n: "DEM-ийн профиль (лавлах)", c: "#92400e" }] },
    cols: ["Объект", "Байршил", "Хэмжсэн", "Лавлах (DEM)", "Зөрүү", "Тайлбар"],
    view: SM ? K.view({ w: 9.0, h: 7.4, target: [0, 1.4, 0.4], dir: [0, 0.5, 1] }) : K.view({ w: 15.6, h: 7, target: [0.2, 1.7, 0.2], dir: [0, 0.36, 1] }),
    reset() { st.seed = seed0(); st.pos = {}; st.pings = {}; st.ctd = {}; st.tags = []; st.area = 0; sail(false); X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "tr") { sail(false); build(); }
      else if (k === "cv") { if (P.cv === "ctd" && !st.ctd[P.tr]) X.note("Энэ огтлолд CTD хэмжээгүй — 1 500 м/с-ээр тооцно", true); dotsSet(); chart(); screen(); X.step(2); }
      else if (k === "ref") chart();
      else if (k === "ft") X.step(3);
    },
    onAction(k) {
      if (k === "sail") sail(!st.run);
      else if (k === "ctd") { if (!(zAt(TQ(), pos()) < -10)) { X.note("CTD-г далайд буулгана — хөлгийг усан дээр аваачна уу", true); return; } st.ctd[P.tr] = 1; ctdA = 0;
        X.note(`CTD: усны баганын дундаж дууны хурд ${nfi(cTrue(ti()))} м/с`); X.step(2); if (P.cv === "ctd") { dotsSet(); chart(); screen(); } }
      else if (k === "tag") tag();
      else if (k === "area") countArea();
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05); if (!TT) return; bob += dt; ship.rotation.z = Math.sin(bob * 1.7) * 0.03; ship.rotation.x = Math.sin(bob * 1.3) * 0.02;
      if (st.run) { const Q = TQ(), d0 = pos(), d1 = Math.min(Q.Lt, d0 + +P.spd * dt), a = pings(), dx = +P.dx; let nx = a.length ? a[a.length - 1] + dx : Math.ceil(d0 / dx) * dx;
        for (; nx <= d1; nx += dx) if (zAt(Q, nx) < -5) ping(nx); st.pos[P.tr] = d1; if (d1 >= Q.Lt) { sail(false); X.note("Огтлол дууслаа — профилийг DEM-тэй харьцуулна уу"); }
        placeShip(); if ((gate += dt) > 0.1) { gate = 0; dotsSet(); chart(); screen(); drawBoard(); } }
      if (flash > 0) { flash -= dt; if (flash <= 0) beam.show(false); else beam.show(true); }
      if (ctdA >= 0) { ctdA += dt / 3; const p = ship.position, h = -zAt(TQ(), pos()) * TT.vS * 0.85, y = p.y - h * Math.sin(Math.PI * Math.min(1, ctdA));
        probe.visible = cable.visible = ctdA < 1; probe.position.set(p.x + 0.3, y, p.z); K.seg(cable, [p.x + 0.3, p.y + 0.2, p.z], [p.x + 0.3, y, p.z], 0.006); if (ctdA >= 1) ctdA = -1; }
    },
    read() {
      const Q = TQ(), d = pos(), sp = Q.route[clamp(Math.round(d / Q.dS), 0, Q.NS - 1)], t = echo(ti(), d), c = cUse(), a = pings();
      let mx = 0; for (const q of a) { const e = echo(ti(), q); if (e > 0) mx = Math.max(mx, c * e / 2); }
      return [["Огтлол", TRS[ti()].n], ["Хөлгийн байрлал", `${nfi(d)} / ${nfi(Q.Lt)}`, "км"], ["Өргөрөг, уртраг", `${lat$(sp[1])}, ${lon$(sp[0])}`],
        ["Цуурайны хугацаа (хоёр тийш)", t > 0 ? nf(t, 3) : "—", "с"], ["Гүн h = c·t/2", t > 0 ? nfi(c * t / 2) : "—", "м"], ["Тооцооны дууны хурд", nfi(c), "м/с"],
        ["CTD хэмжилт", st.ctd[P.tr] ? `${nfi(cTrue(ti()))} м/с` : "хийгээгүй"], ["Хэмжилтийн тоо", String(a.length)], ["Хамгийн их гүн (хэмжсэн)", mx ? nfi(mx) : "—", "м"],
        ["Босоо өсгөлт", "×" + nfi(hxN)]];
    },
    busy: () => !!st.run,
    snap: () => pack({ seed: st.seed, pos: st.pos, pings: st.pings, ctd: st.ctd, tags: st.tags, area: st.area, run: st.run }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.seed = sd;
      st.pos = {}; st.pings = {}; st.ctd = {};
      for (const k of TK) { const Lt = transect(D, TRS[TK.indexOf(k)]).Lt; if (s.pos && typeof s.pos === "object") { const v = num(s.pos[k], 0, Lt, 0); if (v) st.pos[k] = Math.round(v); }
        if (s.pings && Array.isArray(s.pings[k])) st.pings[k] = s.pings[k].slice(0, 300).filter((v) => typeof v === "number" && Number.isFinite(v)).map((v) => Math.round(clamp(v, 0, Lt)));
        if (s.ctd && s.ctd[k]) st.ctd[k] = 1; }
      st.tags = (Array.isArray(s.tags) ? s.tags.slice(-30) : []).filter((g) => Array.isArray(g) && g.length >= 3).map((g) => [oneOf(g[0], TK, "atl"), Math.round(num(g[1], 0, 2e4, 0)), oneOf(g[2], FK, "shelf")]);
      st.area = s.area ? 1 : 0; sail(!!s.run); build();
    },
  };
};

/* ======================= бүсийн диорама (биом → ургамал, газрын өнгө) ======================= */
const BCOMP = {
  ice: ["#eef5fb", []], tundra: ["#94a083", [["shrub", 12, 0.55], ["grass", 18, 0.6]]], taiga: ["#4a5a3a", [["conifer", 22, 0.9], ["larch", 8, 0.85], ["shrub", 6, 0.5]]],
  cdesert: ["#d3bd8b", [["saxaul", 7, 0.9], ["shrub", 5, 0.45], ["grass", 6, 0.45]]], steppe: ["#b3b067", [["grass", 38, 0.7], ["shrub", 3, 0.45]]],
  medit: ["#b39a5c", [["shrub", 16, 0.7], ["broad", 4, 0.55]]], tforest: ["#557636", [["broad", 18, 0.85], ["birch", 7, 0.85], ["shrub", 6, 0.5]]],
  train: ["#3d6838", [["conifer", 12, 1.15], ["broad", 10, 1.0], ["shrub", 8, 0.6]]], hdesert: ["#e6cc8c", [["cactus", 5, 0.8], ["shrub", 3, 0.4]]],
  savanna: ["#c6a54c", [["grass", 34, 0.75], ["broad", 4, 0.7]]], tseason: ["#7d9739", [["broad", 14, 0.85], ["palm", 4, 0.9], ["grass", 10, 0.6]]],
  train2: ["#2e562a", [["broad", 20, 1.15], ["palm", 10, 1.05], ["shrub", 8, 0.6]]], ocean: ["#2b6cb0", []], unk: ["#a8a29e", []],
};
const TKIND = ["conifer", "larch", "broad", "birch", "palm", "shrub", "cactus", "grass", "saxaul"];
function diorama(X, K, G, at, r) {
  const gm = K.own("#94a083", { r: 0.95 }), disc = X.cyl(r, r * 1.03, 0.14, gm, { seg: 44 }), rim = X.cyl(r * 1.07, r * 1.1, 0.1, "#3f3a36", { seg: 44 }), tr = {};
  X.add(rim, at[0], at[1], at[2]); X.add(disc, at[0], at[1] + 0.02, at[2]); X.tag(disc, "Бүсийн диорама — ургамлын бүрхэвч (сургалтын загвар)");
  for (const k of TKIND) tr[k] = G.trees(40, { kind: k });
  return { disc, set(bk, seed) {
    const [gc, comp] = BCOMP[bk] || BCOMP.steppe; gm.color.copy(X.col(gc)); const R = rx(hash(seed, Object.keys(BCOMP).indexOf(bk) + 1, 7));
    for (const k of TKIND) { const c = comp.find((q) => q[0] === k), n = c ? c[1] : 0, T0 = tr[k];
      for (let i = 0; i < 40; i++) { if (i >= n) { T0.hide(i); continue; } const a = R() * TAU, rr = Math.sqrt(R()) * r * 0.86;
        T0.set(i, at[0] + Math.cos(a) * rr, at[1] + 0.16, at[2] + Math.sin(a) * rr, c[2] * (0.75 + 0.5 * R()), (R() - 0.5) * 0.5); } } } };
}

/* ======================= zone — дэлхийн байгалийн бүс ======================= */
const MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MDOY = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349];
const dayL = (lat, m) => clamp(+sun(lat, MDOY[m]).dayLen0 || 0, 0, 24);
// Торнтвейтийн боломжит ууршилт (мм/жил): I = Σ(t/5)^1.514, PET = 16·(L/12)·(N/30)·(10t/I)^a (t ≥ 26.5 °C — хүснэгтийн томьёо)
function thorn(t12, lat) {
  let I = 0; for (const t of t12) if (t > 0) I += Math.pow(t / 5, 1.514); if (I <= 0) return 0; const a = 6.75e-7 * I ** 3 - 7.71e-5 * I ** 2 + 1.792e-2 * I + 0.49239; let pet = 0;
  for (let m = 0; m < 12; m++) { const t = t12[m]; if (t <= 0) continue; const f = dayL(lat, m) / 12 * MD[m] / 30; pet += (t < 26.5 ? 16 * Math.pow(10 * t / I, a) : -415.85 + 32.24 * t - 0.43 * t * t) * f; }
  return pet;
}
const s10 = (t12) => t12.reduce((s, t, m) => s + (t >= 10 ? t * MD[m] : 0), 0);
function climAt(D, lon, lat) {
  const y = D.climYear(lon, lat), T = y.t.reduce((a, b) => a + b, 0) / 12, P = y.p.reduce((a, b) => a + b, 0), pet = thorn(y.t, lat), b = D.biomeAt(lon, lat);
  return { T, P, tw: Math.max(...y.t), tc: Math.min(...y.t), S: s10(y.t), pet, K: pet > 1 ? P / pet : P > 0 ? 9.99 : 0, b, land: b.k !== "ocean", y };
}
let ZG = null;
function zgrid(D) {
  if (ZG) return ZG; const w = 180, h = 90, N = w * h, o = { w, h, T: new Float32Array(N).fill(NaN), P: new Float32Array(N).fill(NaN), S: new Float32Array(N).fill(NaN),
    K: new Float32Array(N).fill(NaN), B: new Int8Array(N).fill(-1) }, BK = D.BIOMES.map((b) => b.k);
  for (let j = 0; j < h; j++) { const la = 89 - j * 2; for (let i = 0; i < w; i++) { const lo = -179 + i * 2, k = j * w + i; if (!D.W.isLand(lo, la)) continue; const c = climAt(D, lo, la);
    o.T[k] = c.T; o.P[k] = c.P; o.S[k] = c.S; o.K[k] = c.K; o.B[k] = BK.indexOf(c.b.k); } }
  return (ZG = o);
}
const kCls = (K) => (!(K >= 0) ? "—" : K >= 1 ? "хангалттай, илүүдэлтэй (K ≥ 1)" : K >= 0.6 ? "дунд зэрэг (0.6–1)" : K >= 0.3 ? "дутагдалтай (0.3–0.6)" : K >= 0.13 ? "хуурай (0.13–0.3)" : "маш хуурай (< 0.13)");
const sCls = (S) => (!(S >= 0) ? "—" : S < 1000 ? "хүйтэн (< 1 000)" : S < 2200 ? "сэрүүн (1 000–2 200)" : S < 4000 ? "дунд (2 200–4 000)" : S < 7000 ? "дулаан (4 000–7 000)" : "халуун (> 7 000)");
M.zone = (X, K, B, G, D) => {
  const SM = K.small, P = X.p, BI = D.BIOMES, BK = BI.map((b) => b.k), Z = zgrid(D), FOR = ["taiga", "tforest", "train", "train2", "tseason"], DRY = ["cdesert", "hdesert", "steppe"];
  const st = { seed: seed0(), pts: [], mer: [], qa: [0, 0, 0, 0, 0], qp: [] };
  let cur = null, lastLay = "";
  const lay = () => (P.qz ? "relief" : P.lay);
  const Gb = G.globe({ r: SM ? 1.9 : 2.4, at: SM ? [0, 5.3, -2.0] : [-3.7, 3.0, -0.9], tilt: 0, paint: (c, W, H) => gpaint(c, W, H), tag: "Байгалийн бүсийн бөмбөрцөг" });
  const aim = facer(Gb, 0.7), pin = Gb.marker(0, 0, "#ef4444", SM ? 0.09 : 0.08);
  X.tag(Gb.mesh, "Бөмбөрцөг — дарж хэмжих цэгийг сонгоно", () => { const h = globeHit(Gb, G.ray()); if (!h) return; X.setParam("qz", 0); X.setParam("lat", clamp(Math.round(h[0]), -80, 80));
    X.setParam("lon", Math.round(h[1])); probe(); });
  const bd = G.board(1024, 640, { w: SM ? 7.0 : 7.4, at: SM ? [0, 0, 1.2] : [3.6, 0, 0.2], tilt: SM ? -0.7 : -0.45, title: "Дулаан–чийгийн диаграмм" });
  const dio = diorama(X, K, G, SM ? [2.7, 0, 3.0] : [-0.2, 0, 2.5], SM ? 0.85 : 1.25);
  function layerFn(L0) {
    if (L0 === "biome") return (k) => (Z.B[k] >= 0 ? h2r(BI[Z.B[k]].col) : null);
    if (L0 === "t") return (k) => (Z.B[k] >= 0 ? cmap("temp", clamp((Z.T[k] + 25) / 55, 0, 1)) : null);
    if (L0 === "p") return (k) => (Z.B[k] >= 0 ? cmap("prec", clamp(Math.log10(Math.max(10, Z.P[k])) / 3.6 - 0.2, 0, 1)) : null);
    if (L0 === "k") return (k) => (Z.B[k] >= 0 ? cmap("div", clamp(Math.log10(Math.max(0.02, Z.K[k])) / 1.2, -1, 1)) : null);
    if (L0 === "s") return (k) => (Z.B[k] >= 0 ? cmap("heat", clamp(Z.S[k] / 10000, 0, 1) * 0.85 + 0.1) : null);
    return null;
  }
  function gpaint(c, W, H) {
    const L0 = lay(), f = layerFn(L0); c.imageSmoothingEnabled = true;
    if (!f) { c.drawImage(rasterize(demP(D), wfn, { slot: "gwld-w" }), 0, 0, W, H); return; }
    c.fillStyle = "#1f4f8a"; c.fillRect(0, 0, W, H); const g = { w: Z.w, h: Z.h, a: Float32Array.from({ length: Z.w * Z.h }, (_, k) => k), cell: 1 };
    c.drawImage(rasterize(g, (v) => f(v | 0), { slot: "gwld-z" }), 0, 0, W, H);
  }
  // нууц 5 цэг: seed-ээр 5 өөр биомоос, 3 × 3 хөрш нь ижил биомтой нүд
  function mystery() {
    const R = rx(hash(st.seed, 5)), cand = R.shuffle(["tundra", "taiga", "steppe", "cdesert", "tforest", "hdesert", "savanna", "train2", "tseason", "medit"]).slice(0, 5); st.qp = [];
    for (const bk of cand) { const bi = BK.indexOf(bk), cells = [];
      for (let j = 6; j < Z.h - 6; j++) for (let i = 1; i < Z.w - 1; i++) { const k = j * Z.w + i; if (Z.B[k] !== bi) continue; let same = true;
        for (let b = -1; b <= 1 && same; b++) for (let a = -1; a <= 1; a++) if (Z.B[(j + b) * Z.w + i + a] !== bi) { same = false; break; } if (same) cells.push(k); }
      const k = cells.length ? cells[R.int(0, cells.length - 1)] : 0; st.qp.push([-179 + (k % Z.w) * 2, 89 - Math.floor(k / Z.w) * 2]); }
  }
  const at = () => (P.qz && st.qp[P.qz - 1] ? st.qp[P.qz - 1] : [+P.lon, +P.lat]);
  function probe() {
    const [lo, la] = at(), q = P.qz; cur = climAt(D, lo, la); cur.lo = lo; cur.la = la; pin.position.copy(Gb.ll(la, lo, 1.03)); aim.to(la, lo);
    dio.set(q && !st.qa[q - 1] ? "unk" : cur.b.k, st.seed); draw();
  }
  function merid() {
    const lo = +P.lon, i = clamp(Math.round((lo + 179) / 2), 0, Z.w - 1), s1 = [], s2 = [];
    for (let j = 5; j < Z.h - 5; j++) { const k = j * Z.w + i, la = 89 - j * 2; if (Z.B[k] < 0) { s1.push([la, NaN]); s2.push([la, NaN]); continue; }
      s1.push([la, +(Z.S[k] / 1000).toFixed(2)]); s2.push([la, +Math.min(3, Z.K[k]).toFixed(2)]); }
    X.plotSet(0, s1.filter((p) => Number.isFinite(p[1]))); X.plotSet(1, s2.filter((p) => Number.isFinite(p[1])));
    if (!st.mer.includes(lo)) { st.mer.push(lo); if (st.mer.length > 12) st.mer.shift(); } draw(); X.step(2); X.note(`${lon$(lo, 0)} меридианы профиль: хойноос урагш бүсийн дараалал`);
  }
  function draw() {
    const c = bd.ctx, Wc = bd.cw, Hc = bd.ch, q = !!P.qz; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, Wc, Hc); c.fillStyle = "#0f172a"; c.fillRect(0, 0, Wc, 48);
    tx(c, "Дулаан (Σt ≥ 10 °C) — чийг (K) диаграмм", 16, 24, { s: 22, w: 800, c: "#f8fafc", max: 640 });
    const S = []; if (!q) for (let b = 0; b < BI.length - 1; b++) { const pts = []; for (let k = 0; k < Z.B.length; k += 2) if (Z.B[k] === b) pts.push([Z.S[k], Math.max(0.03, Z.K[k])]);
      if (pts.length) S.push({ pts, c: BI[b].col, line: false, dots: 2.4 }); }
    const mp = st.pts.map(([la, lo]) => { const v = climAt(D, lo, la); return [v.S, Math.max(0.03, v.K)]; });
    KIT.plot(c, 6, 54, 676, Hc - 60, S, { xr: [0, 11000], yr: [0.03, 6], logy: true, s: 17, xl: "Σt ≥ 10 °C, °C·хоног", yl: "K = P / PET", legend: false,
      over: (sx, sy) => { for (const [x, y] of mp) { c.beginPath(); c.arc(sx(x), sy(y), 6, 0, TAU); c.fillStyle = "#111827"; c.fill(); }
        if (cur && cur.land) { c.beginPath(); c.arc(sx(cur.S), sy(Math.max(0.03, cur.K)), 10, 0, TAU); c.strokeStyle = "#ef4444"; c.lineWidth = 4; c.stroke(); } } });
    const x0 = 700, y0 = 70, hh = Hc - 100, lo = st.mer.length ? st.mer[st.mer.length - 1] : null;
    tx(c, lo == null ? "Меридианы профиль хийгээгүй" : `Меридиан ${lon$(lo, 0)}`, x0, 62, { s: 18, w: 800, c: "#0f172a", max: 310 });
    if (lo != null) { const i = clamp(Math.round((lo + 179) / 2), 0, Z.w - 1); let run = -2, rs = 0;
      const lab = (j1, b) => { if (b >= 0 && j1 - rs >= 3) tx(c, BI[b].name, x0 + 62, y0 + 14 + ((rs + j1) / 2 - 5) / (Z.h - 10) * hh, { s: 14, w: 700, c: "#1f2937", max: 250 }); };
      for (let j = 5; j < Z.h - 5; j++) { const b = Z.B[j * Z.w + i], y = y0 + 14 + (j - 5) / (Z.h - 10) * hh; c.fillStyle = b >= 0 ? BI[b].col : "#9cc5e8"; c.fillRect(x0, y, 50, hh / (Z.h - 10) + 1);
        if (b !== run) { lab(j, run); run = b; rs = j; } } lab(Z.h - 5, run);
      for (let la = 80; la >= -80; la -= 20) { const y = y0 + 14 + (89 - la - 10) / 2 / (Z.h - 10) * hh; tx(c, `${Math.abs(la)}°`, x0 - 4, y, { s: 13, c: "#475569", a: "right" }); } }
    bd.dirty();
  }
  function re() { if (lay() !== lastLay) { lastLay = lay(); Gb.repaint(); } probe(); aim.tick(0, true); }
  function rec() {
    if (!cur) return; const q = P.qz, nm = q ? `Нууц цэг ${q}` : `${lat$(cur.la, 0)}, ${lon$(cur.lo, 0)}`;
    if (!cur.land) { X.note("Далай — хуурай газрын цэг сонгоно уу", true); return; }
    X.row([nm, nf(cur.T, 1), nfi(cur.P), nfi(cur.S), nfi(cur.pet), nf(cur.K, 2), q && !st.qa[q - 1] ? "?" : cur.b.name]);
    st.pts.push([+cur.la.toFixed(2), +cur.lo.toFixed(2), q]); if (st.pts.length > 40) st.pts.shift(); draw(); X.step(q ? 3 : 1);
  }
  function answer() {
    const q = P.qz; if (!q) { X.note("Эхлээд «Нууц цэг»-ийг сонгоно уу", true); return; } if (st.qa[q - 1]) { X.note("Энэ цэгт хариулсан", true); return; }
    const okk = P.guess === cur.b.k; st.qa[q - 1] = okk ? 1 : 2; probe(); X.row([`Нууц цэг ${q} — хариу`, nf(cur.T, 1), nfi(cur.P), nfi(cur.S), nfi(cur.pet), nf(cur.K, 2),
      `${BI[BK.indexOf(P.guess)]?.name || "—"} ${ok(okk)} (зөв: ${cur.b.name})`]); X.note(okk ? "Зөв ✓" : `Буруу ✗ — ${cur.b.name}`, !okk); X.step(3);
  }
  function score() {
    const fr = st.pts.filter((p) => !p[2]), bs = new Set(fr.map(([la, lo]) => D.biomeAt(lo, la).k)), nN = st.pts.filter((p) => p[0] > 0).length, nS = st.pts.filter((p) => p[0] < 0).length;
    const ks = (L0) => { const v = st.pts.map(([la, lo]) => climAt(D, lo, la)).filter((c) => L0.includes(c.b.k)).map((c) => c.K); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; };
    const kf = ks(FOR), kd = ks(DRY), xs = st.pts.map((p) => Math.abs(p[0])), ys = st.pts.map(([la, lo]) => climAt(D, lo, la).S), r = st.pts.length >= 4 ? BIZ.corr(xs, ys) : NaN;
    const nq = st.qa.filter((v) => v === 1).length, c1 = fr.length >= 8 && bs.size >= 5, c2 = st.mer.length >= 2, c4 = nN >= 2 && nS >= 2, c5 = kf > 2 * kd, c6 = r < -0.7;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + nq * 6 + (c4 ? 10 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${fr.length} цэг, ${bs.size} бүсэд хэмжсэн (≥ 8 цэг, ≥ 5 бүс, 20)<br>${ok(c2)} ${st.mer.length} меридианы профиль (≥ 2, 15)<br>` +
      `${ok(nq >= 4)} Нууц цэгийн бүсийг ${nq}/5 зөв таньсан (6 оноо тус бүр, 30)<br>${ok(c4)} Хойд (${nN}) ба өмнөд (${nS}) хагас бөмбөрцөгт хэмжсэн (≥ 2, 10)<br>` +
      `${ok(c5)} Ойн бүсийн K (${nf(kf, 2)}) хуурай бүсийнхээс (${nf(kd, 2)}) 2 дахин их (15)<br>${ok(c6)} |өргөрөг| ба Σt-ийн хамаарал r = ${nf(r, 2)} (< −0.7, 10)<br>` +
      `Лавлах (ойролцоо): тундр Σt < 600–1 000, тайга 1 000–2 000, навчит ой 2 000–4 000, халуун бүс > 7 000 °C; K > 1 — ой, 0.3–0.6 — хээр, < 0.13 — цөл (Иванов–Высоцкийн зарчим).`);
    X.step(5);
  }
  return {
    title: "Дэлхийн байгалийн бүс: дулаан ба чийгийн харьцаа",
    goal: "Өргөргийн бүсчлэлийг <b>дулаан</b> (идэвхтэй температурын нийлбэр Σt ≥ 10 °C) ба <b>чийг</b> (чийгшлийн коэффициент K = P / PET)-ийн харьцаагаар тайлбарлах: " +
      "бөмбөрцөг дээр цэг сонгож уур амьсгалыг хэмжин тундр, тайга, ой, хээр, цөл, саванн, ширэнгэн ойн бүсийн нөхцөлийг тодорхойлох; меридианы дагуух бүсийн дараалал, " +
      "нууц цэгийн бүсийг хэмжилтээр таних.",
    kit: ["Байгалийн бүсийн бөмбөрцөг (2° нүд)", "Уур амьсгалын загвар (сар бүрийн T, P — ойролцоо)", "Торнтвейтийн боломжит ууршилт", "Дулаан–чийгийн диаграмм",
      "Бүсийн диорама (ургамлын бүрхэвч)"],
    theory: "<b>Идэвхтэй температурын нийлбэр</b> Σt ≥ 10 °C = Σ t<sub>сар</sub>·хоног (t ≥ 10 °C сарууд) — ургамлын ургалтын дулааны хангамж.<br>" +
      "<b>Торнтвейт:</b> I = Σ(t/5)<sup>1.514</sup>, a = 6.75·10⁻⁷I³ − 7.71·10⁻⁵I² + 0.01792I + 0.492, PET<sub>сар</sub> = 16·(L/12)·(N/30)·(10t/I)<sup>a</sup> мм " +
      "(L — өдрийн урт, N — сарын хоног).<br><b>Чийгшлийн коэффициент</b> K = P / PET: K ≥ 1 — ой, тундр (чийг илүүдэлтэй); 0.6–1 — ойт хээр, саванн; 0.3–0.6 — хээр; " +
      "0.13–0.3 — цөлөрхөг хээр; < 0.13 — цөл.<br><b>Бүсчлэлийн хууль:</b> дулааны хангамж өргөргөөр (нарны тусгалын өнцөг) өөрчлөгдөж, чийгийн хангамж агаар мандлын " +
      "ерөнхий эргэлт (ITCZ, субтропикийн өндөр даралт, баруун салхи), далайгаас алслагдсан байдлаар өөрчлөгдөнө — хоёулангийн харьцаа бүсийг тодорхойлно.<br>" +
      "Уур амьсгал — загварчилсан (сургалтын, ойролцоо); бодит станцын норм өөр байж болно.",
    safety: "Компьютерийн ажил. Хээрийн судалгаанд бүс бүрийн аюулыг тооц: цөлд ус, нарны хамгаалалт; тундр, тайгад хүйтэн, шумуул; ширэнгэн ойд халуун чийг, " +
      "халдвар — маршрутаа бусдад мэдэгдэнэ.",
    steps: ["Бөмбөрцөг дээр дарж (эсвэл өргөрөг, уртрагаар) цэг сонгоод «Цэг хэмжих» — T, P, Σt, K, бүсийг бүртгэнэ.", "Дор хаяж 8 цэгийг 5 өөр бүс, хоёр хагас бөмбөрцөгт хэмжинэ.",
      "«Меридианы профиль» — 2 меридианаар хойноос урагш бүсийн дарааллыг харна (эх газрын гүн ба эрэг).", "«Нууц цэг 1–5»: зөвхөн хэмжилтээр бүсийг тодорхойлж «Хариулах».",
      "Дулаан–чийгийн диаграмм дээр бүс бүрийн нөхцөлийг тайлбарлана.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "lay", n: "Бөмбөрцгийн давхарга", opts: [["biome", "Байгалийн бүс (биом)"], ["t", "Жилийн дундаж температур"], ["p", "Жилийн хур тунадас"], ["k", "Чийгшлийн коэф. K"],
        ["s", "Σt ≥ 10 °C"], ["relief", "Гадарга (бүсгүй)"]], v: "biome" },
      { k: "lat", n: "Өргөрөг", u: "°", min: -80, max: 80, step: 1, v: 48 },
      { k: "lon", n: "Уртраг", u: "°", min: -180, max: 180, step: 1, v: 107 },
      { k: "qz", n: "Нууц цэг", opts: [[0, "— (чөлөөт цэг)"], [1, "Нууц цэг 1"], [2, "Нууц цэг 2"], [3, "Нууц цэг 3"], [4, "Нууц цэг 4"], [5, "Нууц цэг 5"]], v: 0 },
      { k: "guess", n: "Таны хариу (бүс)", opts: BI.filter((b) => b.k !== "ocean").map((b) => [b.k, b.name]), v: "steppe" },
    ],
    actions: [{ k: "meas", n: "Цэг хэмжих", icon: "rec", pri: true }, { k: "mer", n: "Меридианы профиль", icon: "arrow" }, { k: "ans", n: "Хариулах", icon: "check" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Өргөрөг, °", y: "Утга", type: "line", series: [{ n: "Σt ≥ 10 °C, мянга", c: "#dc2626" }, { n: "K = P/PET (≤ 3)", c: "#2563eb" }], lines: [{ y: 1, n: "K = 1", c: "#64748b" }] },
    cols: ["Цэг", "T, °C", "P, мм", "Σt ≥ 10", "PET, мм", "K", "Бүс"],
    view: SM ? K.view({ w: 8.2, h: 10.4, target: [0, 3.4, -0.2], dir: [0, 0.3, 1] }) : K.view({ w: 14.6, h: 6.8, target: [-0.1, 2.4, 0.2], dir: [0, 0.32, 1] }),
    reset() { st.seed = seed0(); st.pts = []; st.mer = []; st.qa = [0, 0, 0, 0, 0]; mystery(); X.clearRows(); X.result(null); X.plotClear(); lastLay = ""; re(); },
    onParam(k) {
      if (k === "lay") { re(); X.step(4); }
      else if (k === "lat" || k === "lon") { if (P.qz) X.setParam("qz", 0); re(); }
      else if (k === "qz") { if (P.qz && st.qp[P.qz - 1]) { X.setParam("lat", Math.round(st.qp[P.qz - 1][1])); X.setParam("lon", Math.round(st.qp[P.qz - 1][0])); } re(); X.step(3); }
      else if (k === "guess") X.step(3);
    },
    onAction(k) { if (k === "meas") rec(); else if (k === "mer") merid(); else if (k === "ans") answer(); else if (k === "chk") score(); },
    tick(dt) { aim.tick(clamp(dt, 0, 0.05)); },
    read() {
      const c = cur; if (!c) return [["Цэг", "—"]]; const q = P.qz, hide = q && !st.qa[q - 1];
      return [["Цэг", q ? `Нууц цэг ${q}: ${lat$(c.la, 0)}, ${lon$(c.lo, 0)}` : `${lat$(c.la, 0)}, ${lon$(c.lo, 0)}`], ["Жилийн дундаж темп.", c.land ? nf(c.T, 1) : "—", "°C"],
        ["Хамгийн дулаан / хүйтэн сар", c.land ? `${nf(c.tw, 1)} / ${nf(c.tc, 1)}` : "—", "°C"], ["Жилийн хур тунадас", c.land ? nfi(c.P) : "—", "мм"],
        ["Σt ≥ 10 °C", c.land ? nfi(c.S) : "—", "°C·хоног"], ["Боломжит ууршилт (Торнтвейт)", c.land ? nfi(c.pet) : "—", "мм"], ["Чийгшлийн коэф. K", c.land ? nf(c.K, 2) : "—"],
        ["Чийгийн хангамж", c.land ? kCls(c.K) : "—"], ["Дулааны хангамж", c.land ? sCls(c.S) : "—"], ["Байгалийн бүс", hide ? "? (хэмжилтээр тодорхойл)" : c.b.name],
        ["Нууц цэг — зөв хариу", `${st.qa.filter((v) => v === 1).length} / 5`]];
    },
    busy: () => false,
    snap: () => pack({ seed: st.seed, pts: st.pts, mer: st.mer, qa: st.qa }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; if (sd !== st.seed) { st.seed = sd; mystery(); }
      st.pts = (Array.isArray(s.pts) ? s.pts.slice(-40) : []).filter((p) => Array.isArray(p) && p.length >= 3).map((p) => [num(p[0], -90, 90, 0), num(p[1], -180, 180, 0), Math.round(num(p[2], 0, 5, 0))]);
      st.mer = (Array.isArray(s.mer) ? s.mer.slice(-12) : []).filter((v) => typeof v === "number" && Number.isFinite(v)).map((v) => Math.round(clamp(v, -180, 180)));
      st.qa = Array.from({ length: 5 }, (_, q) => Math.round(num(Array.isArray(s.qa) ? s.qa[q] : 0, 0, 2, 0)));
      if (st.mer.length) { const keep = P.lon; P.lon = st.mer[st.mer.length - 1]; const m0 = st.mer.slice(); merid(); st.mer = m0; P.lon = keep; } lastLay = ""; re();
    },
  };
};

/* ======================= land — ландшафтын бүрэлдэхүүн ======================= */
// чулуулаг: wf — өгөршлийн хурд (хөрсний зузаан), hum — ялзмагийн засвар, perm — чийг хадгалалт, run — гадаргын урсац, kf — элэгдэмтгий байдал (сургалтын утга)
const LROCK = {
  gran: { n: "Боржин", tex: "хайрга-элсэнцэр", pm: "бага (ан цаваар)", wf: 0.7, hum: 0.9, perm: 0.95, run: 1.3, kf: 0.22, dip: 0,
    lay: [{ h: 0.62, color: "#b7a39b", name: "Боржин", pat: "granite" }, { h: 0.22, color: "#cdb593", name: "Өгөршлийн хаг", pat: "sand" }] },
  sand: { n: "Элсэн чулуу, занар", tex: "элсэрхэг", pm: "их", wf: 1.0, hum: 0.75, perm: 0.8, run: 0.85, kf: 0.3, dip: 7,
    lay: [{ h: 0.2, color: "#8b7d6b", name: "Занар", pat: "shale" }, { h: 0.22, color: "#d8b77a", name: "Элсэн чулуу", pat: "sand" }, { h: 0.16, color: "#8b7d6b", name: "Занар", pat: "shale" },
      { h: 0.26, color: "#e0c08a", name: "Элсэн чулуу", pat: "sand" }] },
  lime: { n: "Шохойн чулуу (карст)", tex: "карбонатлаг шавранцар", pm: "маш их (карст хөндий)", wf: 0.6, hum: 1.05, perm: 0.75, run: 0.35, kf: 0.25, dip: 4,
    lay: [{ h: 0.3, color: "#c9c5b5", name: "Шохойн чулуу", pat: "lime" }, { h: 0.12, color: "#8f8a7a", name: "Мергель", pat: "shale" }, { h: 0.42, color: "#d8d4c4", name: "Шохойн чулуу", pat: "lime" }] },
  loess: { n: "Лёсс (тоосон хурдас)", tex: "тоосорхог шавранцар", pm: "дунд", wf: 1.4, hum: 1.15, perm: 1.08, run: 0.9, kf: 0.45, dip: 0,
    lay: [{ h: 0.34, color: "#a8865a", name: "Элсэн чулуу", pat: "sand" }, { h: 0.5, color: "#d9b97c", name: "Лёсс" }] },
};
const LRK = Object.keys(LROCK), LREL = [["mount", "Уулархаг"], ["hill", "Толгодорхог"], ["valley", "Голын хөндий"], ["plain", "Тал"], ["basin", "Хотгор (нууртай)"]];
const LHUM = [["none", "Байгалийн (нөлөөгүй)"], ["cut", "Ой огтлолт"], ["graze", "Хэт бэлчээрлэлт"], ["irr", "Усалгаатай тариалан"]];
// ургамал: нэр, өнгө, бүрхэвчийн C (элэгдэл), бүтээмж 0…1, хөрс, мод [[төрөл, магадлал, хэмжээ]], амьтан
const LV = [
  ["Хад, мөсөн оргил", "#cfcac4", 0, 0, 0, [], ["Цасан ирвэс", "Янгир"]],
  ["Уулын тундр, нуга", "#9fae84", 0.05, 0.25, 1, [["shrub", 0.25, 0.7], ["grass", 0.3, 0.7]], ["Аргаль", "Янгир", "Хойлог"]],
  ["Шилмүүст ой (тайга)", "#2f5a37", 0.01, 0.7, 2, [["conifer", 0.5, 1], ["larch", 0.35, 1]], ["Хандгай", "Хүдэр", "Хэрэм", "Баавгай"]],
  ["Навчит ой", "#4f7d33", 0.01, 0.85, 3, [["broad", 0.5, 1], ["birch", 0.3, 1]], ["Халиун буга", "Зэрлэг гахай", "Хэрэм"]],
  ["Ойт хээр, нуга", "#8db35a", 0.03, 0.6, 4, [["birch", 0.08, 0.9], ["grass", 0.4, 0.75]], ["Бор гөрөөс", "Тарвага", "Чоно"]],
  ["Хээр", "#c4b86a", 0.08, 0.4, 5, [["grass", 0.45, 0.7]], ["Цагаан зээр", "Тарвага", "Үлийн цагаан оготно"]],
  ["Цөлөрхөг хээр", "#d2ba88", 0.18, 0.2, 6, [["grass", 0.16, 0.55], ["shrub", 0.1, 0.55]], ["Хар сүүлт зээр", "Хулан", "Зурам"]],
  ["Цөл", "#e6d3a2", 0.3, 0.06, 7, [["saxaul", 0.07, 0.8]], ["Хавтгай", "Алаг даага", "Гүрвэл"]],
  ["Голын эргийн ой, намаг", "#3d8c68", 0.01, 0.9, 8, [["larch", 0.25, 0.9], ["shrub", 0.3, 0.7]], ["Халиу", "Усны шувуу", "Минж"]],
  ["Усалгаатай тариалан", "#d8c84c", 0.25, 0.7, 9, [], ["Мэрэгч", "Шувуу"]],
  ["Огтлолт (сэргэж буй)", "#a2835a", 0.3, 0.3, 10, [["shrub", 0.15, 0.55]], ["Туулай", "Үнэг"]],
  ["Доройтсон бэлчээр", "#cdb083", 0.25, 0.15, 11, [["grass", 0.1, 0.5]], ["Үлийн цагаан оготно", "Царцаа"]],
  ["Нуур", "#3b82f6", 0, 0, 12, [], ["Усны шувуу", "Загас"]],
  ["Хужирт хотгор", "#ece7dc", 0.1, 0.02, 13, [], ["Гүрвэл"]],
];
const LSO = [["Чулуурхаг нимгэн", "#9ca3af", 8, 0.5], ["Уулын нугын, тундрын", "#6b705c", 30, 4], ["Ойн саарал (подзол)", "#958a76", 55, 3], ["Ойн хүрэн", "#7a5236", 70, 4.5],
  ["Хар шороо", "#3b302a", 90, 7], ["Хар хүрэн (каштан)", "#6f4e37", 50, 3.2], ["Бор", "#a27b55", 30, 1.5], ["Цайвар бор, элсэнцэр", "#d1b27f", 15, 0.6], ["Нугын намгийн", "#4b4a3a", 65, 8],
  ["Тариалангийн", "#7c5a3c", 60, 3], ["Элэгдсэн (огтлолт)", "#b08b62", 25, 1.5], ["Элэгдсэн хуурай", "#c7a57a", 20, 1], ["Нуурын лаг", "#57606a", 0, 0], ["Хужирлаг", "#e2ddd0", 10, 0.3]];
const LF = ["Нуруу, оргил", "Ар (хойд) энгэр", "Өвөр (өмнөд) энгэр", "Хөндий, тал"], GW = 65, FOR2 = (v) => v === 2 || v === 3;
const LGC = new Map(), LMC = new Map();
function lgrid(seed, rel) {
  const key = seed + "|" + rel; if (LGC.has(key)) return LGC.get(key); const g = GK.terrain(seed, { n: GW, kind: rel, cell: 90 }), f = GK.fill(g), dir = GK.d8(f), tp = GK.tpi(g, 3);
  const o = { g, s: GK.slope(g), a: GK.aspect(g), tp, f, A: GK.acc(f, dir), st: gstats(g), ts: gstats(tp) }; if (LGC.size > 5) LGC.delete(LGC.keys().next().value); LGC.set(key, o); return o;
}
// загвар: орон нутгийн T (−6.5 °C/км, энгэрийн нар), P (+50 %/км), PET = 330 + 42T (мм), K = P/PET · чулуулаг · TWI → ургамал → хөрс → элэгдэл (RUSLE маягийн)
function lmod(seed, c) {
  const key = [seed, c.rock, c.rel, c.T, c.P, c.hum].join("|"); if (LMC.has(key)) return LMC.get(key);
  const G0 = lgrid(seed, c.rel), { g, s, a, tp, f, A, st, ts } = G0, N = g.a.length, R = LROCK[c.rock], cell = g.cell, zm = st.mean, bas = c.rel === "basin";
  const o = { veg: new Int8Array(N), lf: new Int8Array(N), K: new Float32Array(N), Tl: new Float32Array(N), Pl: new Float32Array(N), riv: new Uint8Array(N), dep: new Float32Array(N),
    hum: new Float32Array(N), er: new Float32Array(N) };
  const pet0 = (t) => Math.max(120, 330 + 42 * t), Kb = c.P / pet0(c.T), Q = Math.max(4, c.P - 0.75 * Math.min(c.P, pet0(c.T))) * R.run * (c.hum === "cut" ? 1.3 : 1);
  const thr = clamp(Math.round(8000 / Q), 6, 2000); let nr = 0;
  for (let k = 0; k < N; k++) {
    const z = g.a[k], sl = s.a[k], as = a.a[k], ins = as < 0 ? 0 : -Math.cos(as * D2R) * Math.sin(Math.min(sl, 40) * D2R) / 0.5;
    const Tl = c.T - 0.0065 * (z - zm) + 1.2 * ins, Pl = c.P * (1 + 0.5 * (z - zm) / 1000), pet = pet0(Tl) * clamp(1 + 0.6 * ins, 0.45, 1.7);
    const twi = Math.log(A.a[k] * cell / Math.max(0.005, Math.tan(sl * D2R))), wet = clamp((twi - 8.5) / 6, -0.25, 0.6), K = Pl / pet * R.perm * (1 + wet);
    o.K[k] = K; o.Tl[k] = Tl; o.Pl[k] = Pl; const lake = bas && f.a[k] - z > 2; if (!lake && A.a[k] >= thr) { o.riv[k] = 1; nr++; }
    let v = sl > 40 || Tl < -11 ? 0 : Tl < -7 ? 1 : K >= 1 ? (Tl < 3 ? 2 : 3) : K >= 0.7 ? 4 : K >= 0.4 ? 5 : K >= 0.2 ? 6 : 7;
    if ((o.riv[k] || wet > 0.4) && v >= 4 && K >= 0.3 && Tl > -7) v = 8;
    const u = (hash(seed, k, 3) >>> 0) / 4294967296;
    if (c.hum === "cut" && FOR2(v) && u < 0.85) v = 10;
    else if (c.hum === "graze") v = v === 4 ? 5 : v === 5 ? 11 : v === 6 ? 7 : v === 8 ? 4 : v;
    else if (c.hum === "irr" && sl < 4 && v >= 5 && v <= 7) v = 9;
    if (lake) v = Kb >= 0.45 ? 12 : 13;
    o.veg[k] = v; const sp = LSO[LV[v][4]];
    o.dep[k] = v === 12 ? 0 : Math.max(3, sp[2] * R.wf * Math.exp(-sl / 22)); o.hum[k] = sp[3] * R.hum;
    const lam = Math.min(300, A.a[k] * cell), LS = Math.pow(lam / 22.13, 0.4) * Math.pow(Math.sin(sl * D2R) / 0.0896, 1.3); o.er[k] = 0.15 * Pl * R.kf * LS * LV[v][2];
    o.lf[k] = tp.a[k] > Math.max(6, 0.6 * ts.sd) && sl > 3 ? 0 : sl >= 5 ? (Math.cos(as * D2R) > 0 ? 1 : 2) : 3;
  }
  const km = cell / 1000, area = (GW - 1) * (GW - 1) * km * km; o.Dd = nr * km * 1.12 / area; o.thr = thr; o.area = area;
  const cnt = new Array(LV.length).fill(0); for (let k = 0; k < N; k++) cnt[o.veg[k]]++; o.sh = cnt.map((n) => (100 * n) / N);
  let ns = 0, nfN = 0, ss = 0, nfS = 0, sd = 0, sh = 0, se = 0, nl = 0; const U = new Map();
  for (let k = 0; k < N; k++) { const v = o.veg[k], fo = FOR2(v) ? 1 : 0; if (o.lf[k] === 1) { ns++; nfN += fo; } else if (o.lf[k] === 2) { ss++; nfS += fo; }
    if (v >= 12) { nl++; continue; } sd += o.dep[k]; sh += o.hum[k]; se += o.er[k]; const u = o.lf[k] * 16 + v; U.set(u, (U.get(u) || 0) + 1); }
  const nL = Math.max(1, N - nl); o.fN = ns ? 100 * nfN / ns : 0; o.fS = ss ? 100 * nfS / ss : 0; o.depM = sd / nL; o.humM = sh / nL; o.erM = se / nL; o.lakeP = 100 * nl / N;
  o.units = [...U.entries()].filter((q) => q[1] >= 0.015 * N).sort((p, q) => q[1] - p[1]); o.forest = o.sh[2] + o.sh[3]; o.grass = o.sh[1] + o.sh[4] + o.sh[5] + o.sh[8];
  o.dry = o.sh[6] + o.sh[7] + o.sh[11] + o.sh[13];
  if (LMC.size > 40) LMC.delete(LMC.keys().next().value); LMC.set(key, o); return o;
}
const LFK = ["rock", "rel", "T", "P", "hum"], LFN = { rock: "Чулуулаг", rel: "Гадарга", T: "Температур", P: "Хур тунадас", hum: "Хүний нөлөө" };
const lval = (f, v) => (f === "rock" ? LROCK[v].n : f === "rel" ? (LREL.find((q) => q[0] === v) || [0, "—"])[1] : f === "T" ? `${v} °C` : f === "P" ? `${v} мм` : (LHUM.find((q) => q[0] === v) || [0, "—"])[1]);
const LPRED = [["none", "— (таамаглаагүй)"], ["f+", "Ой нэмэгдэнэ"], ["f-", "Ой багасна"], ["e+", "Хөрсний элэгдэл нэмэгдэнэ"], ["e-", "Хөрсний элэгдэл багасна"],
  ["d+", "Голын сүлжээ нягтарна"], ["d-", "Голын сүлжээ сийрэгжинэ"]];
M.land = (X, K, B, G) => {
  const SM = K.small, P = X.p, S0 = SM ? 3.9 : 4.3, X0 = SM ? 0 : -2.9, Z0 = SM ? 0.4 : -0.3, N = GW * GW, mixc = KIT.mixc;
  const st = { seed: seed0(), rec: [], un: [], pk: [40, 34] };
  const cfg = () => ({ rock: P.rock, rel: P.rel, T: Math.round(+P.T), P: Math.round(+P.P), hum: P.hum });
  // X.p-д анхны утга factory-ийн дараа орно → энд өгөгдмөлөөр
  let gd = lgrid(st.seed, "hill"), mo = lmod(st.seed, { rock: "gran", rel: "hill", T: 0, P: 350, hum: "none" }), eX = 1, gap = 1, gate = 1, lastRock = "gran", lastG = "", lastM = null, dirty = false;
  const fl = () => { if (dirty) { dirty = false; rebuild(false); } };
  const blk = G.block({ w: S0, d: S0, layers: LROCK.gran.lay, cut: false, at: [X0, 0, Z0] }), BH = 0.84;
  const C3 = [0, 0, 0], rgbA = (A) => (z, i, j) => { const q = (j * GW + i) * 3; C3[0] = A[q]; C3[1] = A[q + 1]; C3[2] = A[q + 2]; return C3; };
  const cS = new Uint8Array(N * 3), cW = new Uint8Array(N * 3), cV = new Uint8Array(N * 3);
  const TAGS = ["Гадарга — өндрийн өнгө (дарж цэг сонгоно)", "Хөрсний бүрхэвч (дарж цэг сонгоно)", "Ус: гол горхи, нуур, чийглэг хэсэг (дарж цэг сонгоно)",
    "Ургамлын бүрхэвч ба амьтан (дарж цэг сонгоно)"];
  const sl = [0, 1, 2, 3].map((q) => G.terrain(gd.g, { size: S0, hx: 1.8, lift: 0.06, at: [X0, BH, Z0], base: q === 0 || q === 3, color: q ? rgbA([cS, cW, cV][q - 1]) : "elev", tag: TAGS[q],
    pick: (i, j) => pick(i, j) }));
  const vT = sl[3], TR = {}, TK = ["conifer", "larch", "broad", "birch", "shrub", "grass", "saxaul"], NT = G.low ? 40 : 64;
  for (const k of TK) TR[k] = G.trees(NT, { kind: k, parent: vT.g, shadow: false });
  const ani = G.parts(70, { size: SM ? 0.085 : 0.07, color: "#f97316", parent: vT.g }), pin = vT.mark(st.pk[0], st.pk[1], "#ef4444", 0.9);
  const col = K.rod(0.018, "#ef4444"); K.put(col);
  const cg = new T.Group(); K.put(cg); const cl = G.cloud(7, { at: [0, 0, 0], spread: S0 * 0.5, y: 0, parent: cg }), cpos = [];
  { const R = rx(hash(5, "lcl")); for (let i = 0; i < 7; i++) cpos.push([(R() - 0.5) * S0, R() * 0.35, (R() - 0.5) * S0 * 0.8, 0.32 + 0.22 * R()]); }
  const an = [blk.g, ...sl.map((t) => t.g)].map((g0, q) => { const o = new T.Object3D(); o.position.set(-S0 / 2 - 0.08, q ? 0.2 : BH * 0.55, S0 / 2); g0.add(o); return o; });
  const ac = new T.Object3D(); ac.position.set(-S0 / 2, 0.3, 0); cg.add(ac);
  // 3D текст шошго (HTML шошгоос хөнгөн), давхаргын зүүн өмнөд буланд, баруун ирмэгээр тэгшилнэ
  const lab3 = (o, t0) => { const m = K.text(t0, { h: SM ? 0.3 : 0.26, color: "#0f172a", bg: "#ffffff" }), fit = () => m.position.set(-m.geometry.parameters.width / 2, 0, 0.02);
    fit(); o.add(m); return { show(b) { m.visible = !!b; }, set(t) { K.setText(m, t); fit(); } }; };
  const LBN = ["Чулуулаг", "Гадарга", "Хөрс", "Ус", "Ургамал, амьтан"], lbs = an.map((o, q) => lab3(o, LBN[q])); lab3(ac, "Уур амьсгал");
  // утсанд самбар давхаргын ард, дээш өргөгдсөн (давхаргыг халхлахгүй)
  const bd = G.board(1024, 640, { w: SM ? 7.0 : 7.2, at: SM ? [0, 6.3, -2.6] : [4.0, 0, 0.6], tilt: SM ? -0.12 : -0.42, title: "Ландшафтын шинжилгээ" });
  const ucv = document.createElement("canvas"); ucv.width = ucv.height = GW; const ux = ucv.getContext("2d"), uim = ux.createImageData(GW, GW);
  const unitCol = (u) => { const lf = u >> 4, v = u & 15, b = LV[v][1]; return lf === 0 ? mixc(b, "#ffffff", 0.4) : lf === 1 ? mixc(b, "#0f172a", 0.3) : lf === 2 ? mixc(b, "#fff3c4", 0.25) : b; };
  const UC = new Map(), ucol = (u) => { if (!UC.has(u)) UC.set(u, h2r(unitCol(u))); return UC.get(u); };
  function paintAll() {
    const m = mo, Kb = +P.P / Math.max(120, 330 + 42 * +P.T);
    for (let k = 0; k < N; k++) { const v = m.veg[k], q = k * 3, s0 = h2r(LSO[LV[v][4]][1]), v0 = h2r(LV[v][1]);
      cS[q] = s0[0]; cS[q + 1] = s0[1]; cS[q + 2] = s0[2]; cV[q] = v0[0]; cV[q + 1] = v0[1]; cV[q + 2] = v0[2];
      const w0 = v === 12 ? [59, 130, 246] : v === 13 ? [236, 231, 220] : m.riv[k] ? (Kb < 0.3 ? [125, 160, 210] : [29, 78, 216]) : null;
      if (w0) { cW[q] = w0[0]; cW[q + 1] = w0[1]; cW[q + 2] = w0[2]; }
      else { const t = clamp((m.K[k] - 0.2) / 1.4, 0, 1); cW[q] = 238 - 120 * t; cW[q + 1] = 234 - 70 * t; cW[q + 2] = 226 - 10 * t; }
      const uc = v >= 12 ? h2r(LV[v][1]) : ucol(m.lf[k] * 16 + v); uim.data[k * 4] = uc[0]; uim.data[k * 4 + 1] = uc[1]; uim.data[k * 4 + 2] = uc[2]; uim.data[k * 4 + 3] = 255; }
    ux.putImageData(uim, 0, 0); for (let q = 1; q < 4; q++) sl[q].recolor();
    // мод: 2 нүд тутамд, seed ба нүдээр тодорхойлогдоно (параметр өөрчлөхөд мод «үсрэхгүй»)
    const cnt = {}; for (const k of TK) cnt[k] = 0; const W = vT.W, Dd = vT.D;
    for (let j = 1; j < GW - 1; j += 2) for (let i = 1; i < GW - 1; i += 2) { const k = j * GW + i, v = m.veg[k], tl = LV[v][5]; if (!tl.length) continue;
      for (let t = 0; t < tl.length; t++) { const [kd, p, sc] = tl[t], u = (hash(st.seed, k, 20 + t) >>> 0) / 4294967296; if (u >= p * 0.4 || cnt[kd] >= NT) continue;
        const jx = (hash(st.seed, k, 40 + t) >>> 0) / 4294967296 - 0.5, jz = (hash(st.seed, k, 60 + t) >>> 0) / 4294967296 - 0.5, ii = i + jx * 1.6, jj = j + jz * 1.6;
        TR[kd].set(cnt[kd]++, -W / 2 + W * ii / (GW - 1), vT.yOf(GK.bil(gd.g, ii, jj)) - 0.01, -Dd / 2 + Dd * jj / (GW - 1), sc * (SM ? 0.38 : 0.34) * (0.8 + 0.4 * u / (p * 0.4)), u - 0.2); } }
    for (const k of TK) for (let i = cnt[k]; i < NT; i++) TR[k].hide(i);
    // амьтан: нүдийг seed-ээр, бүтээмжээр шүүнэ (нягт ∝ бүтээмж)
    for (let a = 0; a < ani.n; a++) { const k = (hash(st.seed, a, 77) >>> 0) % N, v = m.veg[k], u = (hash(st.seed, a, 78) >>> 0) / 4294967296, i = k % GW, j = (k / GW) | 0;
      if (v >= 12 || u > LV[v][3] * 0.9) { ani.hide(a); continue; } ani.set(a, -W / 2 + W * i / (GW - 1), vT.yOf(gd.g.a[k]) + 0.05, -Dd / 2 + Dd * j / (GW - 1));
      ani.col(a, v === 8 ? "#38bdf8" : v <= 1 ? "#f5f5f4" : "#f97316"); }
    ani.flush(); const nC = clamp(Math.round(+P.P / 170), 0, 7); for (let i = 0; i < 7; i++) if (i >= nC) cl.hide(i); cg.userData.n = nC;
  }
  function layout() {
    const e = eX; blk.g.visible = true; for (let q = 0; q < 4; q++) { const t = sl[q]; t.g.position.y = BH + 0.02 + q * gap * e; t.g.visible = q === 3 || e > 0.04; lbs[q + 1].show(q === 3 || e > 0.5); }
    lbs[0].show(e > 0.5); cg.position.set(X0, vT.g.position.y + vT.yOf(gd.st.max) + 0.75, Z0); lbs[4].set(e > 0.5 ? "Ургамал, амьтан" : "Ландшафт (угсарсан)");
    const [i, j] = st.pk, x = X0 - S0 / 2 + S0 * i / (GW - 1), z = Z0 - S0 / 2 + S0 * j / (GW - 1); K.seg(col, [x, 0.02, z], [x, vT.g.position.y + vT.yOf(gd.g.a[j * GW + i]) + 0.02, z], 0.018);
    col.visible = e > 0.3;
  }
  // зөвхөн өөрчлөгдсөн хэсгийг дахин байгуулна (GPU текстурыг давхар ачаалахгүй)
  function rebuild(force) {
    const c = cfg(), gk = st.seed + "|" + c.rel, g0 = gk !== lastG; if (g0) { gd = lgrid(st.seed, c.rel); for (const t of sl) t.set(gd.g, { rebase: true }); lastG = gk; gap = 0.6 * vT.yOf(gd.st.max) + 0.72; }
    if (c.rock !== lastRock) { const R = LROCK[c.rock]; blk.set({ layers: R.lay, dip: R.dip }); lastRock = c.rock; }
    mo = lmod(st.seed, c); if (force || g0 || mo !== lastM) { paintAll(); lastM = mo; } vT.place(pin, st.pk[0], st.pk[1]); layout(); draw();
  }
  function pick(i, j) { fl(); st.pk = [clamp(i | 0, 0, GW - 1), clamp(j | 0, 0, GW - 1)]; vT.place(pin, st.pk[0], st.pk[1]); layout(); draw(); X.step(2); }
  const cellInfo = () => { const [i, j] = st.pk, k = j * GW + i, m = mo, v = m.veg[k]; return { k, m, v, lf: m.lf[k], so: LSO[LV[v][4]], z: gd.g.a[k], s: gd.s.a[k] }; };
  const water$ = (q) => (q.v === 12 ? "Цэнгэг нуур" : q.v === 13 ? "Шорвог нуур, хужир (ууршилт > тунадас)" : q.m.riv[q.k] ? (+P.P / Math.max(120, 330 + 42 * +P.T) < 0.3 ? "Түр урсацтай гол (хуурай сайр)" :
    "Байнгын гол горхи") : q.m.K[q.k] >= 1 ? "Чийглэг, гүний ус ойр" : q.m.K[q.k] >= 0.5 ? "Дунд чийгтэй" : "Хуурай, гүний ус гүн");
  function draw() {
    const c = bd.ctx, W0 = bd.cw, H0 = bd.ch, m = mo, R = LROCK[P.rock], q = cellInfo(), k = q.k; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W0, H0); c.fillStyle = "#0f172a"; c.fillRect(0, 0, W0, 46);
    tx(c, `${R.n} · ${lval("rel", P.rel)} · T ${nfi(+P.T)} °C · P ${nfi(+P.P)} мм · ${lval("hum", P.hum)}`, 14, 23, { s: 19, w: 800, c: "#f8fafc", max: W0 - 28 });
    tx(c, "Босоо багана — сонгосон цэг", 14, 64, { s: 17, w: 800, c: "#0f172a", max: 320 });
    const band = [["Уур амьсгал", "#93c5fd", `T ${nf(m.Tl[k], 1)} °C · P ${nfi(m.Pl[k])} мм`, `K = P/PET ${nf(m.K[k], 2)} — ${kCls(m.K[k])}`],
      ["Ургамал", LV[q.v][1], LV[q.v][0], `бүтээмж (харьц.) ${nf(LV[q.v][3], 2)}`], ["Амьтан", "#f97316", LV[q.v][6].slice(0, 3).join(", "), "ургамал → хүнс, нөмөр"],
      ["Ус", "#3b82f6", water$(q), `голын нягт ${nf(m.Dd, 2)} км/км²`], ["Хөрс", q.so[1], q.so[0], q.v === 12 ? "усан доор" : `${nfi(m.dep[k])} см · ялзмаг ${nf(m.hum[k], 1)} % · ${R.tex}`],
      ["Гадарга", "#a8a29e", `${nfi(q.z)} м · налуу ${nfi(q.s)}°`, LF[q.lf]], ["Чулуулаг", R.lay[R.lay.length - 1].color, R.n, `ус нэвчүүлэх: ${R.pm}`]];
    band.forEach(([t, cc, a, b], i) => { const y = 76 + i * 79; c.fillStyle = "#ffffff"; c.fillRect(12, y, 322, 72); c.fillStyle = cc; c.fillRect(12, y, 12, 72); c.strokeStyle = "#cbd5e1"; c.lineWidth = 1;
      c.strokeRect(12.5, y + 0.5, 321, 71); tx(c, t, 32, y + 15, { s: 14, w: 800, c: "#475569", max: 290 }); tx(c, a, 32, y + 37, { s: 16, w: 700, c: "#0f172a", max: 296 });
      tx(c, b, 32, y + 58, { s: 13, w: 600, c: "#475569", max: 296 }); });
    tx(c, "Ургамлын бүрхэвч, %", 352, 64, { s: 17, w: 800, c: "#0f172a", max: 310 });
    const sh = m.sh.map((v, i) => [i, v]).filter((p) => p[1] >= 0.5).sort((a, b) => b[1] - a[1]).slice(0, 8);
    sh.forEach(([i, v], r) => { const y = 82 + r * 34; c.fillStyle = LV[i][1]; c.fillRect(352, y, Math.max(2, v / 100 * 150), 22); c.strokeStyle = "#94a3b8"; c.strokeRect(352.5, y + 0.5, 150, 21);
      tx(c, `${nfi(v)}`, 508, y + 11, { s: 14, w: 800, c: "#0f172a" }); tx(c, LV[i][0], 540, y + 11, { s: 13, w: 600, c: "#334155", max: 125 }); });
    const ind = [["Ой: ар / өвөр энгэр", `${nfi(m.forest)} % (${nfi(m.fN)} / ${nfi(m.fS)})`], ["Хөрс: зузаан, ялзмаг", `${nfi(m.depM)} см, ${nf(m.humM, 1)} %`],
      ["Хөрсний элэгдэл", `${nf(m.erM, 1)} т/га·жил`], ["Голын нягт", `${nf(m.Dd, 2)} км/км²`], ["Нуур, хужир", `${nf(m.lakeP, 1)} %`], ["Ландшафтын нэгж (≥ 1.5 %)", String(m.units.length)]];
    ind.forEach(([a, b], r) => { const y = 370 + r * 42; c.fillStyle = r % 2 ? "#f1f5f9" : "#e2e8f0"; c.fillRect(350, y, 318, 38); tx(c, a, 358, y + 12, { s: 13, w: 700, c: "#475569", max: 300 });
      tx(c, b, 358, y + 29, { s: 16, w: 800, c: "#0f172a", max: 300 }); });
    tx(c, "Ландшафтын нэгж (хэлбэр × ургамал)", 686, 64, { s: 17, w: 800, c: "#0f172a", max: 330 });
    c.imageSmoothingEnabled = false; c.drawImage(ucv, 686, 78, 260, 260); c.imageSmoothingEnabled = true; c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.strokeRect(686, 78, 260, 260);
    const px = 686 + (st.pk[0] + 0.5) / GW * 260, py = 78 + (st.pk[1] + 0.5) / GW * 260; c.strokeStyle = "#ef4444"; c.lineWidth = 3; c.strokeRect(px - 6, py - 6, 12, 12);
    tx(c, "Х", 958, 86, { s: 14, w: 800, c: "#0f172a" }); c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(958, 96); c.lineTo(952, 110); c.lineTo(964, 110); c.fill();
    m.units.slice(0, 6).forEach(([u, n], r) => { const y = 352 + r * 30, v = u & 15; c.fillStyle = v >= 12 ? LV[v][1] : unitCol(u); c.fillRect(686, y, 22, 22); c.strokeStyle = "#475569"; c.lineWidth = 1;
      c.strokeRect(686.5, y + 0.5, 21, 21); const okU = st.un.includes(u); tx(c, `${v >= 12 ? LV[v][0] : `${LF[u >> 4]} · ${LV[v][0]}`}${okU ? " ✓" : ""}`, 716, y + 11,
        { s: 13, w: okU ? 800 : 600, c: "#1f2937", max: 250 }); tx(c, `${nfi(100 * n / N)} %`, 1012, y + 11, { s: 13, w: 800, c: "#0f172a", a: "right" }); });
    tx(c, `Тодорхойлсон нэгж: ${st.un.length} · сургалтын загвар (ойролцоо)`, 686, 538, { s: 13, w: 700, c: "#64748b", max: 330 }); bd.dirty();
  }
  const cmpOf = (a, b) => {
    const df = LFK.filter((f) => a[f] !== b[f]); if (df.length !== 1) return { f: null, n: df.length }; const f = df[0], A0 = lmod(st.seed, a), B0 = lmod(st.seed, b);
    const dF = B0.forest - A0.forest, dE = A0.erM > 0.01 ? (B0.erM / A0.erM - 1) * 100 : 0, dD = A0.Dd > 0.001 ? (B0.Dd / A0.Dd - 1) * 100 : B0.Dd > 0 ? 100 : 0, q = b.q;
    const okk = q === "f+" ? dF >= 1 : q === "f-" ? dF <= -1 : q === "e+" ? dE >= 5 : q === "e-" ? dE <= -5 : q === "d+" ? dD >= 5 : q === "d-" ? dD <= -5 : null;
    return { f, dF, dE, dD, q, ok: okk, t: `${LFN[f]}: ${lval(f, a[f])} → ${lval(f, b[f])}; ой ${dF >= 0 ? "+" : "−"}${nfi(Math.abs(dF))} пп, элэгдэл ${pct$(dE, 0)}, гол ${pct$(dD, 0)}` +
      (okk == null ? "" : ` · таамаг ${ok(okk)}`) };
  };
  function rec() {
    const c = Object.assign(cfg(), { q: P.pred }), pv = st.rec[st.rec.length - 1], m = mo, cm = pv ? cmpOf(pv, c) : null; st.rec.push(c); if (st.rec.length > 30) st.rec.shift();
    X.row([`${LROCK[c.rock].n} · ${lval("rel", c.rel)} · ${c.T} °C · ${c.P} мм · ${lval("hum", c.hum)}`, nfi(m.forest), nfi(m.grass), nfi(m.dry), nfi(m.depM), nf(m.humM, 1), nf(m.erM, 1),
      nf(m.Dd, 2), String(m.units.length), !cm ? "эхний хэмжилт" : cm.f ? cm.t : `${cm.n} хүчин зүйл өөрчлөгдсөн — харьцуулахгүй`]);
    if (cm && cm.f && cm.ok != null) X.note(cm.ok ? "Таамаг батлагдлаа ✓" : "Таамаг батлагдсангүй ✗ — шалтгааныг давхаргаас хай", !cm.ok);
    if (P.pred !== "none") X.setParam("pred", "none"); X.step(st.rec.length >= 2 ? 3 : 1);
  }
  function unit() {
    const q = cellInfo(); if (q.v >= 12) { X.note("Усан гадарга — хуурай газрын цэг сонгоно уу", true); return; } const u = q.lf * 16 + q.v;
    if (!st.un.includes(u)) { st.un.push(u); if (st.un.length > 30) st.un.shift(); }
    X.note(`Ландшафтын нэгж: ${LF[q.lf]} · ${LV[q.v][0]} · хөрс ${q.so[0]} (${nfi(q.m.dep[q.k])} см) · ${LROCK[P.rock].n}`); draw(); X.step(4);
  }
  function score() {
    const R0 = st.rec, ms = R0.map((r) => lmod(st.seed, r)), cm = R0.map((r, i) => (i ? cmpOf(R0[i - 1], r) : null)).filter((x) => x && x.f), fs = new Set(cm.map((x) => x.f));
    const pr = cm.filter((x) => x.ok != null), pk = pr.filter((x) => x.ok).length, asp = ms.some((m) => m.fN - m.fS >= 15), nP = new Set(R0.map((r) => r.P)).size;
    const rP = nP >= 3 && R0.length >= 4 ? BIZ.corr(R0.map((r) => r.P), ms.map((m) => m.forest)) : NaN, nu = st.un.length;
    const s2 = fs.size >= 3 ? 25 : fs.size * 8, s3 = Math.min(20, pk * 10), s5 = Math.min(15, nu * 5), c1 = R0.length >= 6, c6 = rP > 0.5;
    const sc = (c1 ? 10 : 0) + s2 + s3 + (asp ? 15 : 0) + s5 + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${R0.length} хэмжилт (≥ 6, 10)<br>${ok(fs.size >= 3)} Нэг хүчин зүйлийг өөрчилсөн харьцуулалт: ${fs.size ? [...fs].map((f) => LFN[f]).join(", ") : "—"}` +
      ` (≥ 3 хүчин зүйл, ${s2}/25)<br>${ok(pk >= 2)} Таамаг: ${pk}/${pr.length} батлагдсан (${s3}/20)<br>${ok(asp)} Ар энгэрт ой, өвөр энгэрт хээр (ойн хувь ≥ 15 пп ялгаатай, 15)<br>` +
      `${ok(nu >= 3)} ${nu} ландшафтын нэгж тодорхойлсон (≥ 3, ${s5}/15)<br>${ok(c6)} Хур тунадас ба ойн хувийн хамаарал r = ${nf(rP, 2)} (> 0.5, ${nP} өөр P; 15)<br>` +
      "Лавлах (сургалтын утга): ой K ≥ 1, ойт хээр 0.7–1, хээр 0.4–0.7, цөлөрхөг хээр 0.2–0.4, цөл < 0.2; карст ба элсэрхэг чулуулагт гадаргын урсац бага, лёсс хамгийн элэгдэмтгий; " +
      "ой огтлоход элэгдэл 10–30 дахин өснө.");
    X.step(5);
  }
  return {
    title: "Ландшафтын бүрэлдэхүүн ба харилцан хамаарал",
    goal: "Ландшафтын бүрэлдэхүүн — <b>чулуулаг, гадарга, уур амьсгал, ус, хөрс, ургамал, амьтан</b>-ыг давхаргаар задлан угсарч, нэг хүчин зүйлийг өөрчлөхөд бусад нь " +
      "хэрхэн өөрчлөгдөхийг (ойн хувь, хөрсний элэгдэл, голын нягт) хэмжих; энгэрийн хэлбэр × ургамал × хөрсний хослолоор <b>ландшафтын нэгж</b> ялгах.",
    kit: ["Ландшафтын давхаргат загвар (чулуулаг — гадарга — хөрс — ус — ургамал, амьтан — уур амьсгал)", "Тоон өндрийн загвар (65 × 65 нүд, 90 м)", "Урсацын загвар (D8, хуримтлал)",
      "Чийгшлийн коэффициент K = P/PET", "Хөрсний элэгдлийн тооцоо (RUSLE маягийн)", "Ландшафтын нэгжийн зураг"],
    theory: "<b>Ландшафт</b> — бүрэлдэхүүнүүд нь бодис, энергийн солилцоогоор холбогдсон байгалийн цогц. <b>Чулуулаг</b> → өгөршлөөр хөрсний эх материал, ус нэвчилт (карст, элс — " +
      "гадаргын урсац бага); <b>гадарга</b> → өндөр (−6.5 °C/км), энгэрийн чиг (өвөр энгэр нартай, хуурай; ар энгэр сэрүүн, чийглэг — Монголын ойт хээрт ой ар энгэрт), " +
      "хотгорт ус хуримтлагдана; <b>уур амьсгал</b> → K = P/PET (PET ≈ 330 + 42T мм — сургалтын хялбарчлал); <b>ус</b> → гол горхи (хуримтлал ≥ босго), нуур, хужир; " +
      "<b>ургамал</b> → K ба T-ээс; <b>хөрс</b> → ургамал × чулуулаг × налуу; <b>элэгдэл</b> A = R·K<sub>х</sub>·LS·C (C — ургамлын бүрхэвч). " +
      "<b>Ландшафтын нэгж</b> — хэлбэр (нуруу, ар/өвөр энгэр, хөндий) ба ургамал, хөрсний нэгэн төрлийн хослол. Бүх утга — ойролцоо, сургалтын загвар.",
    safety: "Компьютерийн ажил. Хээрийн ландшафтын судалгаанд: эгц энгэр, нуранги, голын гатлагад болгоомжил; хөрсний зүсэлтийг ухсаны дараа буцааж булж, ургамлыг сэргээнэ.",
    steps: ["Давхаргыг задалж (чулуулаг → уур амьсгал) бүрэлдэхүүн бүрийг харна; «Хэмжилт бүртгэх» — эхний хэмжилт.",
      "Гадарга дээр дарж цэг сонгоно — самбарт тухайн цэгийн босоо багана (чулуулгаас уур амьсгал хүртэл).",
      "Таамгаа сонгоод ЗӨВХӨН нэг хүчин зүйлийг (чулуулаг, гадарга, T, P, хүний нөлөө) өөрчилж дахин бүртгэнэ — ≥ 3 хүчин зүйл.",
      "Ар ба өвөр энгэр, хөндий, нуруун дээрх цэгүүдээр «Нэгж тодорхойлох» — ≥ 3 ландшафтын нэгж.", "«Дүгнэлт» — оноо ба лавлах."],
    params: [
      { k: "rock", n: "Чулуулаг", opts: LRK.map((k) => [k, LROCK[k].n]), v: "gran" },
      { k: "rel", n: "Гадаргын хэлбэр", opts: LREL, v: "hill" },
      { k: "T", n: "Жилийн дундаж температур", u: "°C", min: -10, max: 20, step: 1, v: 0 },
      { k: "P", n: "Жилийн хур тунадас", u: "мм", min: 50, max: 1200, step: 25, v: 350 },
      { k: "hum", n: "Хүний нөлөө", opts: LHUM, v: "none" },
      { k: "pred", n: "Таамаг (дараагийн өөрчлөлтөд)", opts: LPRED, v: "none" },
      { k: "exp", n: "Давхаргаар задлах", bool: true, v: true },
    ],
    actions: [{ k: "meas", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "unit", n: "Нэгж тодорхойлох", icon: "tag" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: null,
    cols: ["Нөхцөл", "Ой, %", "Нуга, хээр, %", "Хуурай, %", "Хөрс, см", "Ялзмаг, %", "Элэгдэл, т/га", "Голын нягт", "Нэгж", "Харьцуулалт"],
    view: SM ? K.view({ w: 7.8, h: 11.2, target: [0, 4.9, 0], dir: [0, 0.3, 1] }) : K.view({ w: 15.4, h: 7.6, target: [0.4, 3.0, 0.2], dir: [0, 0.34, 1] }),
    reset() { st.seed = seed0(); st.rec = []; st.un = []; st.pk = [40, 34]; eX = P.exp ? 1 : 0; dirty = false; X.clearRows(); X.result(null); rebuild(true); },
    // параметр бүрт биш, дараагийн кадрт нэг удаа дахин байгуулна (снапшот сэргээхэд олон параметр зэрэг ирдэг)
    onParam(k) { if (k === "exp") X.step(0); else if (k === "pred") X.step(2); else { dirty = true; X.step(2); } },
    onAction(k) { fl(); if (k === "meas") rec(); else if (k === "unit") unit(); else if (k === "chk") score(); },
    tick(dt) {
      fl(); dt = clamp(dt, 0, 0.05); const tg = P.exp ? 1 : 0; if (Math.abs(eX - tg) > 1e-3) { eX += (tg - eX) * Math.min(1, dt * 5); if (Math.abs(eX - tg) < 2e-3) eX = tg; layout(); }
      if ((gate += dt) >= 0.1) { const n = cg.userData.n || 0;
        for (let i = 0; i < n; i++) { const p = cpos[i]; p[0] += gate * 0.12; if (p[0] > S0 * 0.55) p[0] -= S0 * 1.1; cl.set(i, p[0], p[1], p[2], p[3]); } gate = 0; }
    },
    read() {
      fl(); const q = cellInfo(), m = q.m, k = q.k;
      return [["Цэг (нүд)", `${st.pk[0]}, ${st.pk[1]}`], ["Өндөр", nfi(q.z), "м"], ["Налуу", nfi(q.s), "°"], ["Хэлбэр", LF[q.lf]], ["Орон нутгийн T", nf(m.Tl[k], 1), "°C"],
        ["Хур тунадас", nfi(m.Pl[k]), "мм"], ["K = P/PET", nf(m.K[k], 2)], ["Ургамал", LV[q.v][0]], ["Хөрс", q.so[0]], ["Хөрсний зузаан", q.v === 12 ? "—" : nfi(m.dep[k]), "см"],
        ["Ус", water$(q)], ["Элэгдэл (цэг)", nf(m.er[k], 1), "т/га·жил"], ["Ойн эзлэх хувь", nfi(m.forest), "%"], ["Голын нягт", nf(m.Dd, 2), "км/км²"],
        ["Ландшафтын нэгж", String(m.units.length)]];
    },
    busy: () => false,
    snap: () => pack({ seed: st.seed, rec: st.rec.map((r) => [r.rock, r.rel, r.T, r.P, r.hum, r.q]), un: st.un, pk: st.pk }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seed = okS(s.seed) ? s.seed : st.seed; const RK = LREL.map((q) => q[0]), HK = LHUM.map((q) => q[0]), QK = LPRED.map((q) => q[0]);
      st.rec = (Array.isArray(s.rec) ? s.rec.slice(-30) : []).filter((r) => Array.isArray(r) && r.length >= 6).map((r) => ({ rock: oneOf(r[0], LRK, "gran"), rel: oneOf(r[1], RK, "hill"),
        T: Math.round(num(r[2], -10, 20, 0)), P: Math.round(num(r[3], 50, 1200, 350)), hum: oneOf(r[4], HK, "none"), q: oneOf(r[5], QK, "none") }));
      st.un = (Array.isArray(s.un) ? s.un.slice(-30) : []).filter((u) => Number.isInteger(u) && u >= 0 && u < 64);
      st.pk = Array.isArray(s.pk) ? [Math.round(num(s.pk[0], 0, GW - 1, 40)), Math.round(num(s.pk[1], 0, GW - 1, 34))] : [40, 34]; dirty = true;
    },
  };
};

/* ======================= region — олон үзүүлэлтээр байгалийн мужлал (Монгол) ======================= */
const RF = [["z", "Өндөр", "м"], ["t", "Жилийн дундаж T", "°C"], ["p", "Хур тунадас", "мм"], ["a", "Температурын далайц", "°C"], ["v", "Ургамлын индекс", ""]];
const RN = [["alp", "Өндөр уулын (тундр, мөнх цас)", (s) => s.z > 2300], ["for", "Уулын ой, ойт хээр", (s) => s.p >= 270 && s.z <= 2300],
  ["stp", "Хээр", (s) => s.p >= 190 && s.p < 270 && s.z <= 2300], ["dst", "Цөлөрхөг хээр", (s) => s.p >= 130 && s.p < 190 && s.z <= 2300], ["des", "Говь, цөл", (s) => s.p < 130 && s.z <= 2300]];
let RG = null;
// Монголын 96 нүдний DEM + станцын нормоос (IDW, өндрийн засвар) сар бүрийн T, P → 5 үзүүлэлт; ургамлын индекс — P ба 7-р сарын T-ээс (загвар)
function rgrid(D) {
  if (RG) return RG; const MN = D.MN, g = MN.dem(96), w = g.w, h = g.h, N = w * h, bb = MN.bbox, F = RF.map(() => new Float32Array(N).fill(NaN)), id = [], ZK = MN.zones.map((z) => z.k);
  const zr = new Int8Array(N).fill(-1), SN = MN.stations;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, z = g.a[k]; if (!(z === z)) continue; const lo = bb[0] + i / (w - 1) * (bb[2] - bb[0]), la = bb[3] - j / (h - 1) * (bb[3] - bb[1]);
    // 15 станцын нормыг далайн түвшинд шилжүүлж IDW (ойрын 6, p = 2), дараа нь нүдний өндрөөр буцаана (−6 °C/км, хур +5 %/100 м)
    const nb = SN.map((q) => [hav([lo, la], q.at), q]).sort((p0, q0) => p0[0] - q0[0]).slice(0, 6); let ts = 0, ps = 0, tx0 = -99, tn = 99;
    for (let m = 0; m < 12; m++) { let sw = 0, t0 = 0, p0 = 0; for (const [d, q] of nb) { const wq = 1 / Math.max(1, d) ** 2; sw += wq; t0 += wq * (q.t[m] + 0.006 * q.elev); p0 += wq * q.p[m] / (1 + 5e-4 * q.elev); }
      const t = t0 / sw - 0.006 * z, pm = p0 / sw * (1 + 5e-4 * z); ts += t; ps += pm; tx0 = Math.max(tx0, t); tn = Math.min(tn, t); }
    F[0][k] = z; F[1][k] = ts / 12; F[2][k] = ps; F[3][k] = tx0 - tn; F[4][k] = clamp(0.05 + 0.72 * (1 - Math.exp(-ps / 260)) * clamp((tx0 - 4) / 12, 0, 1), 0, 0.8); id.push(k);
    const zo = MN.zoneAt(lo, la); zr[k] = zo ? ZK.indexOf(zo.k) : -1; }
  const st = F.map((a) => { let s = 0, s2 = 0; for (const k of id) { s += a[k]; s2 += a[k] * a[k]; } const m = s / id.length; return [m, Math.sqrt(Math.max(1e-9, s2 / id.length - m * m))]; });
  const gm = Object.assign({}, g, { a: g.a, cell: 25000 }); return (RG = { g: gm, w, h, N, F, id, st, zr, ZK, bb });
}
M.region = (X, K, B, G, D) => {
  const SM = K.small, P = X.p, R0 = rgrid(D), { w, h, N, F, id } = R0, ZN = D.MN.zones.map((z) => z.name);
  const st = { seed: seed0(), rec: [], elb: null, nm: [] };
  let cl = new Int8Array(N).fill(-1), res = null;
  const vS = (SM ? 0.38 : 0.48) / 3800, size = SM ? 6.8 : 8.2, sH = size / ((w - 1) * 25000);
  const TT = G.terrain(R0.g, { size, hx: vS / sH, at: SM ? [0, 0, 0.9] : [-3.3, 0, 0.3], lift: 0.12, color: (z, i, j) => ccol(i, j), tag: "Мужлалын гадарга — дарж мужийг сонгоно",
    pick: (i, j) => { const c = cl[j * w + i]; if (c >= 0) { X.setParam("rg", c + 1); draw(); } } });
  const segs = TT.segs([], "#111827", { lift: 0.03 });
  const bd = G.board(1024, 640, { w: SM ? 7.0 : 7.2, at: SM ? [0, 0.9, -2.6] : [4.5, 0, 0.5], tilt: SM ? -0.1 : -0.45, title: "Үзүүлэлтийн зураг ба мужийн шинж" });
  const mkc = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, tiles = RF.map(mkc), ccv = mkc(), cx = ccv.getContext("2d"), cim = cx.createImageData(w, h);
  const CM = ["elev", "temp", "prec", "heat", "ndvi"];
  RF.forEach((f, q) => { const a = F[q], [m, s] = R0.st[q]; let lo = 1e9, hi = -1e9; for (const k of id) { lo = Math.min(lo, a[k]); hi = Math.max(hi, a[k]); } void m; void s;
    const c = tiles[q].getContext("2d"), im = c.createImageData(w, h); for (const k of id) { const t = (a[k] - lo) / ((hi - lo) || 1), [r, g0, b] = cmap(CM[q], CM[q] === "ndvi" ? t * 1.6 - 0.6 : t);
      im.data[k * 4] = r; im.data[k * 4 + 1] = g0; im.data[k * 4 + 2] = b; im.data[k * 4 + 3] = 255; } c.putImageData(im, 0, 0); RF[q].r = [lo, hi]; });
  let pal = catPal(8).map(h2r);
  function ccol(i, j) { const c = cl[j * w + i]; return c >= 0 ? pal[c] : [200, 200, 200]; }
  const sel = () => RF.map((f, q) => (P["f" + f[0]] ? q : -1)).filter((q) => q >= 0), cfgKey = () => [sel().join(""), P.std ? 1 : 0, P.meth, +P.k, P.sm ? 1 : 0].join("|");
  const rowsOf = (S, std) => id.map((k) => S.map((q) => (std ? (F[q][k] - R0.st[q][0]) / R0.st[q][1] : F[q][k])));
  function kmRun(S, k, std, tag) { const Pm = rowsOf(S, std), r = BIZ.kmeans(Pm, k, rx(hash(st.seed, k, S.join(""), tag)), { iter: 40 }); return { Pm, a: r.a, sse: r.sse }; }
  const sstOf = (Pm) => { const d = Pm[0].length, m = new Array(d).fill(0); for (const p of Pm) for (let q = 0; q < d; q++) m[q] += p[q] / Pm.length; let s = 0;
    for (const p of Pm) for (let q = 0; q < d; q++) s += (p[q] - m[q]) ** 2; return s; };
  function run() {
    const S = sel(), k = Math.round(+P.k); if (!S.length) { X.note("Дор хаяж нэг үзүүлэлт сонгоно уу", true); return; }
    let a, Pm = rowsOf(S, !!P.std);
    if (P.meth === "q") { const v = id.map((kk) => F[S[0]][kk]), br = GK.classify(v, k, "quant"); a = v.map((x) => clamp(GK.classOf(x, br), 0, k - 1)); }
    else a = kmRun(S, k, !!P.std, 1).a;
    cl.fill(-1); id.forEach((kk, n) => { cl[kk] = a[n]; });
    if (P.sm) { const c2 = cl.slice(); for (const kk of id) { const i = kk % w, j = (kk / w) | 0, cnt = new Array(k).fill(0);
      for (let b = -1; b <= 1; b++) for (let a0 = -1; a0 <= 1; a0++) { const ii = i + a0, jj = j + b; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const v = cl[jj * w + ii]; if (v >= 0) cnt[v]++; }
      let bm = cl[kk]; for (let q = 0; q < k; q++) if (cnt[q] > cnt[bm]) bm = q; c2[kk] = bm; } cl = c2; }
    // өндрийн дунджаар эрэмбэлж өнгийг тогтвортой болгоно
    const zs = Array.from({ length: k }, (_, q) => { let s = 0, n = 0; for (const kk of id) if (cl[kk] === q) { s += F[0][kk]; n++; } return [q, n ? s / n : -1e9]; }).sort((p, q) => q[1] - p[1]);
    const map = new Int8Array(k); zs.forEach(([q], r) => { map[q] = r; }); for (const kk of id) cl[kk] = map[cl[kk]];
    const stats = Array.from({ length: k }, () => ({ n: 0, s: RF.map(() => 0) })); for (const kk of id) { const S0 = stats[cl[kk]]; S0.n++; RF.forEach((f, q) => { S0.s[q] += F[q][kk]; }); }
    stats.forEach((S0) => { S0.m = { z: S0.s[0] / (S0.n || 1), t: S0.s[1] / (S0.n || 1), p: S0.s[2] / (S0.n || 1), a: S0.s[3] / (S0.n || 1), v: S0.s[4] / (S0.n || 1) }; });
    // SSE (сонгосон орон зайд), силуэт (360 түүвэр), салангид хэсэг (4 хөрш), албан бүстэй таарц
    const lab = id.map((kk) => cl[kk]), d = S.length, cen = Array.from({ length: k }, () => new Array(d).fill(0)), cn = new Array(k).fill(0);
    Pm.forEach((p, n) => { cn[lab[n]]++; for (let q = 0; q < d; q++) cen[lab[n]][q] += p[q]; }); cen.forEach((c, q) => { for (let r = 0; r < d; r++) c[r] /= cn[q] || 1; });
    let sse = 0; Pm.forEach((p, n) => { for (let q = 0; q < d; q++) sse += (p[q] - cen[lab[n]][q]) ** 2; }); const sst = sstOf(Pm);
    const Rr = rx(hash(st.seed, "sil")), sub = []; for (let q = 0; q < Math.min(360, id.length); q++) sub.push(Rr.int(0, id.length - 1));
    const sil = BIZ.silhouette(sub.map((n) => Pm[n]), sub.map((n) => lab[n]));
    const seen = new Uint8Array(N); let patches = 0; const Q = new Int32Array(N);
    for (const kk of id) { if (seen[kk]) continue; patches++; let qa = 0, qb = 0; Q[qb++] = kk; seen[kk] = 1;
      while (qa < qb) { const c = Q[qa++], i = c % w, j = (c / w) | 0; for (const [a0, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a0, jj = j + b; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue;
        const n2 = jj * w + ii; if (!seen[n2] && cl[n2] === cl[c]) { seen[n2] = 1; Q[qb++] = n2; } } } }
    let pur = 0, pn = 0; for (let q = 0; q < k; q++) { const zc = new Array(R0.ZK.length).fill(0); let n = 0; for (const kk of id) if (cl[kk] === q && R0.zr[kk] >= 0) { zc[R0.zr[kk]]++; n++; }
      pur += Math.max(0, ...zc); pn += n; }
    res = { k, S, std: !!P.std, meth: P.meth, stats, sse, sst, ev: sst > 0 ? 100 * sse / sst : 0, sil, patches, pur: pn ? 100 * pur / pn : 0, key: cfgKey() };
    pal = catPal(k).map(h2r); for (const kk of id) { const c = pal[cl[kk]]; cim.data[kk * 4] = c[0]; cim.data[kk * 4 + 1] = c[1]; cim.data[kk * 4 + 2] = c[2]; cim.data[kk * 4 + 3] = 255; }
    cx.putImageData(cim, 0, 0); TT.recolor();
    const L0 = []; for (const kk of id) { const i = kk % w, j = (kk / w) | 0, c = cl[kk];
      if (i + 1 < w && cl[kk + 1] >= 0 && cl[kk + 1] !== c) L0.push([[i + 0.5, j - 0.5], [i + 0.5, j + 0.5]]);
      if (j + 1 < h && cl[kk + w] >= 0 && cl[kk + w] !== c) L0.push([[i - 0.5, j + 0.5], [i + 0.5, j + 0.5]]); }
    const fin2 = ([x, y]) => Number.isFinite(GK.bil(R0.g, x, y)); // хилийн гаднах (NaN) хөршгүй хэсгийг л зурна
    segs.set(L0.map((ln) => ln.map(([x, y]) => [clamp(x, 0, w - 1), clamp(y, 0, h - 1)])).filter((ln) => fin2(ln[0]) && fin2(ln[1]))); draw();
  }
  function elbow() {
    const S = sel(); if (!S.length) { X.note("Дор хаяж нэг үзүүлэлт сонгоно уу", true); return; } const e = [], s = [], out = [];
    for (let k = 2; k <= 8; k++) { const r = kmRun(S, k, !!P.std, 2), sst = sstOf(r.Pm), Rr = rx(hash(st.seed, "sil", k)), sub = []; for (let q = 0; q < 300; q++) sub.push(Rr.int(0, id.length - 1));
      const ev = 100 * r.sse / sst, si = BIZ.silhouette(sub.map((n) => r.Pm[n]), sub.map((n) => r.a[n])); e.push([k, +ev.toFixed(1)]); s.push([k, +(si * 100).toFixed(1)]); out.push(ev); }
    let kn = 3, bd2 = -1e9; for (let q = 1; q < out.length - 1; q++) { const d2 = out[q - 1] - 2 * out[q] + out[q + 1]; if (d2 > bd2) { bd2 = d2; kn = q + 2; } }
    st.elb = { e, s, kn, key: sel().join("") + (P.std ? 1 : 0) }; X.plotSet(0, e); X.plotSet(1, s); X.note(`Тохойн муруй: ${kn} мужид муруйлт хамгийн их (тохой)`); draw(); X.step(3);
  }
  function draw() {
    const c = bd.ctx, W0 = bd.cw, H0 = bd.ch; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W0, H0); c.fillStyle = "#0f172a"; c.fillRect(0, 0, W0, 44);
    tx(c, `Монгол — ${res ? `${res.k} муж · ${res.meth === "q" ? "квантиль (1 үзүүлэлт)" : "k-дундаж"} · ${res.std ? "стандартчилсан" : "түүхий утга"}` : "мужлаагүй"}`, 14, 22,
      { s: 19, w: 800, c: "#f8fafc", max: W0 - 28 });
    const T6 = [...RF.map((f, q) => [f[1] + (f[2] ? `, ${f[2]}` : ""), tiles[q], P["f" + f[0]], RF[q].r]), ["Мужлал", ccv, true, null]];
    T6.forEach(([t, cv, on, r], n) => { const x = 10 + (n % 2) * 258, y = 52 + Math.floor(n / 2) * 196; c.globalAlpha = on ? 1 : 0.35; c.imageSmoothingEnabled = false;
      c.drawImage(cv, x, y + 24, 250, 125); c.imageSmoothingEnabled = true; c.globalAlpha = 1; c.strokeStyle = "#475569"; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 24.5, 249, 124);
      tx(c, (on ? "● " : "○ ") + t, x, y + 12, { s: 14, w: 800, c: on ? "#0f172a" : "#94a3b8", max: 250 });
      if (r) tx(c, `${nf(r[0], r[1] < 2 ? 2 : 0)} … ${nf(r[1], r[1] < 2 ? 2 : 0)}`, x, y + 164, { s: 12, w: 600, c: "#64748b", max: 250 }); });
    const x0 = 534; tx(c, "Мужийн шинж (дундаж)", x0, 62, { s: 17, w: 800, c: "#0f172a", max: 470 });
    const hd = ["", "Талбай", "Өндөр", "T", "P", "Далайц", "Ург.", "Нэр"], cxs = [x0, x0 + 30, x0 + 92, x0 + 160, x0 + 210, x0 + 262, x0 + 322, x0 + 370];
    hd.forEach((t, q) => tx(c, t, cxs[q], 88, { s: 13, w: 800, c: "#475569" }));
    if (res) res.stats.forEach((S0, q) => { const y = 102 + q * 32, m = S0.m, on = +P.rg === q + 1, nm = st.nm.find((x) => x[0] === res.key && x[1] === q + 1);
      if (on) { c.fillStyle = "#fef3c7"; c.fillRect(x0 - 4, y - 2, 482, 30); } c.fillStyle = r2h(pal[q]); c.fillRect(x0, y + 3, 22, 22);
      const v = [`${nfi(100 * S0.n / id.length)} %`, nfi(m.z), nf(m.t, 1), nfi(m.p), nf(m.a, 0), nf(m.v, 2)]; v.forEach((t, r) => tx(c, t, cxs[r + 1], y + 14, { s: 14, w: 700, c: "#0f172a" }));
      tx(c, nm ? `${RN.find((x) => x[0] === nm[2])[1]} ${ok(nm[3])}` : "—", cxs[7], y + 14, { s: 12, w: 700, c: "#334155", max: 140 }); });
    if (res) { const y = 372, L = [["Тайлбарлагдаагүй хэлбэлзэл (SSE/SST)", `${nf(res.ev, 1)} %`], ["Силуэт (−1…1)", nf(res.sil, 2)], ["Салангид хэсгийн тоо", nfi(res.patches)],
      ["Албан байгалийн бүстэй таарц", `${nf(res.pur, 0)} %`], ["Тохой (k)", st.elb ? String(st.elb.kn) : "—"]];
      L.forEach(([a, b], q) => { c.fillStyle = q % 2 ? "#f1f5f9" : "#e2e8f0"; c.fillRect(x0, y + q * 40, 480, 36); tx(c, a, x0 + 8, y + q * 40 + 18, { s: 14, w: 700, c: "#334155", max: 330 });
        tx(c, b, x0 + 470, y + q * 40 + 18, { s: 16, w: 800, c: "#0f172a", a: "right" }); }); }
    tx(c, `Бүсийн лавлах: ${ZN.join(", ")} (бүдүүвч) · утга — ойролцоо, сургалтын`, x0, 588, { s: 12, w: 600, c: "#64748b", max: 480 }); bd.dirty();
  }
  function rec() {
    if (!res) return; const r = res; st.rec.push([r.S.join(""), r.std ? 1 : 0, r.meth, r.k, P.sm ? 1 : 0, +r.ev.toFixed(1), +r.sil.toFixed(3), r.patches, +r.pur.toFixed(1)]); if (st.rec.length > 30) st.rec.shift();
    X.row([r.S.map((q) => RF[q][1]).join(", "), r.std ? "тийм" : "үгүй", r.meth === "q" ? "квантиль" : "k-дундаж", String(r.k), nf(r.ev, 1), nf(r.sil, 2), nfi(r.patches), nf(r.pur, 0)]); X.step(2);
  }
  function name() {
    if (!res) return; const q = Math.round(+P.rg); if (q > res.k) { X.note(`Муж ${q} алга — ${res.k} муж байна`, true); return; } const S0 = res.stats[q - 1], nm = RN.find((x) => x[0] === P.nm);
    const okk = !!nm[2](S0.m); st.nm = st.nm.filter((x) => !(x[0] === res.key && x[1] === q)); st.nm.push([res.key, q, nm[0], okk]); if (st.nm.length > 40) st.nm.shift();
    const fit = RN.filter((x) => x[2](S0.m)).map((x) => x[1]); X.note(okk ? `Муж ${q} — «${nm[1]}» ✓` : `Муж ${q}: шинж нь «${fit[0] || "холимог"}»-т ойр ✗`, !okk); draw(); X.step(4);
  }
  function score() {
    const R = st.rec, c1 = R.some((r) => r[0].length >= 3 && r[1] && r[2] === "km");
    const c2 = R.some((a) => R.some((b) => a[0] === b[0] && a[3] === b[3] && a[2] === b[2] && a[1] !== b[1])), c3 = !!st.elb;
    const c4 = !!st.elb && R.some((r) => r[1] && r[2] === "km" && Math.abs(r[3] - st.elb.kn) <= 1), c5 = R.some((r) => r[6] >= 0.3), c6 = R.some((r) => r[8] >= 55);
    const nOk = new Set(st.nm.filter((x) => x[3]).map((x) => x[0] + "#" + x[1])).size, s7 = Math.min(20, nOk * 7);
    const sc = (c1 ? 15 : 0) + (c2 ? 15 : 0) + (c3 ? 10 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0) + s7;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ≥ 3 үзүүлэлт, стандартчилсан k-дундажаар мужилсан (15)<br>${ok(c2)} Стандартчилсан ба түүхий утгын үр дүнг харьцуулсан (15)<br>` +
      `${ok(c3)} Тохойн муруй байгуулсан (10)<br>${ok(c4)} Сонгосон k нь тохойтой ойр (±1, 15)<br>${ok(c5)} Силуэт ≥ 0.3 мужлал (10)<br>${ok(c6)} Албан байгалийн бүстэй таарц ≥ 55 % (15)<br>` +
      `${ok(nOk >= 3)} ${nOk} мужийг шинжээр нь зөв нэрлэсэн (7 оноо тус бүр, ${s7}/20)<br>Лавлах (сургалтын): Монголд 6 байгалийн бүс — өндөр уулын, тайга, ойт хээр, хээр, цөлөрхөг хээр, ` +
      "цөл; стандартчлалгүй бол өндөр (м) ба хур тунадас (мм) их тархалттай тул мужлалыг давамгайлна.");
    X.step(5);
  }
  return {
    title: "Олон үзүүлэлтээр байгалийн мужлал хийх",
    goal: "Монголын нутгийг <b>өндөр, температур, хур тунадас, температурын далайц, ургамлын индекс</b>-ээр байгалийн муж болгон хуваах: үзүүлэлт сонгох, стандартчлах, " +
      "ангиллын арга (k-дундаж ба нэг үзүүлэлтийн квантиль) харьцуулах, тохойн муруйгаар мужийн тоог сонгох, хил татах, мужийн шинжээр нэрлэх.",
    kit: ["Монголын тоон өндрийн загвар (96 нүд)", "Уур амьсгалын растер (станцын норм + өндрийн засвар, ойролцоо)", "Ургамлын индексийн загвар", "k-дундажийн ангилагч",
      "Тохойн муруй, силуэтийн үнэлгээ", "Байгалийн бүсийн бүдүүвч (харьцуулах)"],
    theory: "<b>Байгалийн мужлал</b> — нутгийг дотроо нэгэн төрлийн, хоорондоо ялгаатай нэгжид хуваах. <b>Стандартчлал</b> z = (x − x̄)/σ — нэгж, тархалт өөр үзүүлэлтийг тэнцүү жинтэй болгоно. " +
      "<b>k-дундаж</b>: төвөөс зайн квадратын нийлбэр (SSE)-ийг багасгана; <b>тохойн муруй</b> — SSE/SST-ийн бууралт огцом удаашрах k; <b>силуэт</b> s = (b − a)/max(a, b) — " +
      "> 0.5 сайн, 0.25–0.5 дунд. <b>Хил</b> — өөр ангид орсон хөрш нүдний зааг; олонхийн шүүлтүүр салангид жижиг хэсгийг арилгана. Мужийн <b>нэр</b> — дундаж шинжээр (өндөр, чийг). " +
      "Өгөгдөл ойролцоо, сургалтын.",
    safety: "Компьютерийн ажил. Автомат ангилал нь шинжээчийн дүгнэлтийг орлохгүй — хээрийн шалгалт, албан мужлалтай тулгана.",
    steps: ["Үзүүлэлтээ сонгож (≥ 3), «Стандартчлах»-ыг асаагаад мужлалыг харна; «Бүртгэх».", "Стандартчлалгүйгээр ижил тохиргоог бүртгэж харьцуулна (аль үзүүлэлт давамгайлав?).",
      "«Тохойн муруй» — k = 2…8-ийн SSE/SST ба силуэт; тохойд ойр k-г сонгож бүртгэнэ.", "Гадарга дээр мужийг дарж, шинжээр нь нэрлэнэ («Нэрлэх») — ≥ 3 муж.", "«Дүгнэлт»."],
    params: [
      ...RF.map((f, q) => ({ k: "f" + f[0], n: f[1], bool: true, v: q !== 3 })),
      { k: "std", n: "Стандартчлах (z-оноо)", bool: true, v: true },
      { k: "meth", n: "Ангиллын арга", opts: [["km", "k-дундаж (олон үзүүлэлт)"], ["q", "Квантиль (эхний үзүүлэлт)"]], v: "km" },
      { k: "k", n: "Мужийн тоо k", min: 2, max: 8, step: 1, v: 5 },
      { k: "sm", n: "Олонхийн шүүлтүүр (3 × 3)", bool: true, v: false },
      { k: "rg", n: "Сонгосон муж", min: 1, max: 8, step: 1, v: 1 },
      { k: "nm", n: "Мужийн нэр", opts: RN.map((x) => [x[0], x[1]]), v: "stp" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "elb", n: "Тохойн муруй", icon: "arrow" }, { k: "name", n: "Нэрлэх", icon: "tag" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Мужийн тоо k", y: "%", type: "both", series: [{ n: "SSE/SST, %", c: "#dc2626" }, { n: "Силуэт × 100", c: "#2563eb" }] },
    cols: ["Үзүүлэлт", "Стандарт", "Арга", "k", "SSE/SST, %", "Силуэт", "Хэсэг", "Бүстэй таарц, %"],
    view: SM ? K.view({ w: 7.6, h: 9.6, target: [0, 2.2, 0], dir: [0, 0.5, 1] }) : K.view({ w: 16.4, h: 7.2, target: [0.5, 1.8, 0.3], dir: [0, 0.48, 1] }),
    reset() { st.seed = seed0(); st.rec = []; st.elb = null; st.nm = []; X.clearRows(); X.result(null); X.plotClear(); run(); },
    onParam(k) { if (k === "rg") draw(); else if (k === "nm") X.step(4); else { run(); X.step(1); } },
    onAction(k) { if (k === "rec") rec(); else if (k === "elb") elbow(); else if (k === "name") name(); else if (k === "chk") score(); },
    tick() {},
    read() {
      if (!res) return [["Мужлал", "—"]]; const q = clamp(Math.round(+P.rg), 1, res.k), S0 = res.stats[q - 1], m = S0.m;
      return [["Үзүүлэлт", res.S.map((x) => RF[x][1]).join(", ")], ["Мужийн тоо", String(res.k)], ["SSE/SST", nf(res.ev, 1), "%"], ["Силуэт", nf(res.sil, 2)], ["Салангид хэсэг", nfi(res.patches)],
        ["Бүстэй таарц", nf(res.pur, 0), "%"], [`Муж ${q}: талбай`, nfi(100 * S0.n / id.length), "%"], [`Муж ${q}: өндөр`, nfi(m.z), "м"], [`Муж ${q}: T`, nf(m.t, 1), "°C"],
        [`Муж ${q}: P`, nfi(m.p), "мм"], [`Муж ${q}: ургамлын индекс`, nf(m.v, 2)]];
    },
    busy: () => false,
    snap: () => pack({ seed: st.seed, rec: st.rec, elb: st.elb ? { kn: st.elb.kn, key: st.elb.key } : null, nm: st.nm }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seed = okS(s.seed) ? s.seed : st.seed;
      st.rec = (Array.isArray(s.rec) ? s.rec.slice(-30) : []).filter((r) => Array.isArray(r) && r.length >= 9 && typeof r[0] === "string" && /^[0-4]{0,5}$/.test(r[0]))
        .map((r) => [r[0], r[1] ? 1 : 0, oneOf(r[2], ["km", "q"], "km"), Math.round(num(r[3], 2, 8, 5)), r[4] ? 1 : 0, num(r[5], 0, 100, 0), num(r[6], -1, 1, 0), Math.round(num(r[7], 0, 1e5, 0)), num(r[8], 0, 100, 0)]);
      st.nm = (Array.isArray(s.nm) ? s.nm.slice(-40) : []).filter((x) => Array.isArray(x) && x.length >= 4 && typeof x[0] === "string" && x[0].length < 40)
        .map((x) => [x[0], Math.round(num(x[1], 1, 8, 1)), oneOf(x[2], RN.map((q) => q[0]), "stp"), !!x[3]]);
      st.elb = null; run(); if (s.elb && typeof s.elb === "object") elbow();
    },
  };
};

/* ======================= change — урт хугацааны өөрчлөлт (Миланкович → мөс → далайн түвшин) ======================= */
// далайн түвшин, м — ойролцоо сургалтын муруй (далайн хурдсын изотопын нэгтгэсэн муруйтай ерөнхийдөө нийцнэ): [мян. жилийн өмнө, м]
const SLK = [[0, 0], [8, -15], [12, -60], [15, -100], [20, -125], [30, -90], [45, -75], [60, -85], [70, -90], [80, -30], [90, -55], [100, -25], [110, -55], [118, -5], [125, 5], [130, -60],
  [135, -110], [145, -120], [160, -105], [175, -80], [190, -60], [200, -50], [210, -15], [220, -70], [240, -10], [245, -30], [255, -95], [270, -90], [290, -70], [310, -55], [325, -10],
  [330, 0], [335, -40], [345, -110], [350, -120], [370, -80], [390, -60], [400, -10]];
const slAt = (t) => { for (let q = 1; q < SLK.length; q++) if (t <= SLK[q][0]) { const [a, y0] = SLK[q - 1], [b, y1] = SLK[q]; return y0 + (y1 - y0) * (t - a) / (b - a); } return -10; };
// тойрог замын параметр — сургалтын хялбарчлал (цэвэр синус): e — 100 ба 405 мян., ε — 41 мян., перигелийн уртраг — 23 мян. жил
const ecc = (t) => 0.0275 - 0.006 * Math.cos(TAU * t / 405) - 0.0048 * Math.cos(TAU * t / 100);
const obl = (t) => 23.3 + 0.95 * Math.cos(TAU * (t - 9.5) / 41);
const peri = (t) => (((283 - 360 * t / 23) % 360) + 360) % 360;
// 65° х.ө.-ийн зуны туйлын өдрийн (λ = 90°) өдрийн дундаж инсоляц, Вт/м²: Q = S₀/π · (a/r)² · (h₀ sinφ sinδ + cosφ cosδ sin h₀)
function q65(t) {
  const e = ecc(t), de = obl(t) * D2R, f = 65 * D2R, nu = (90 - peri(t)) * D2R, rho = (1 - e * e) / (1 + e * Math.cos(nu)), h0 = Math.acos(clamp(-Math.tan(f) * Math.tan(de), -1, 1));
  return 1361 / Math.PI / (rho * rho) * (h0 * Math.sin(f) * Math.sin(de) + Math.cos(f) * Math.cos(de) * Math.sin(h0));
}
const ISH = [["Лаврентийн", -88, 60, 2300], ["Кордильерийн", -124, 56, 900], ["Скандинавын", 22, 63, 1500], ["Баренцын", 48, 76, 700], ["Британийн", -4, 56, 420], ["Патагонийн", -72, -47, 350]];
// хуурай газрын гүүр: нэр, босго (м, ойролцоо), цонх [lon0, lat0, lon1, lat1] (lon1 > 180 бол 180-ыг давна)
const BRG = [["Беринг (Ази–Америк)", -50, [160, 54, 210, 72]], ["Сахул (Австрали–Шинэ Гвиней)", -12, [126, -16, 152, 2]], ["Зонд (Суматра–Ява–Борнео)", -40, [94, -9, 122, 9]],
  ["Доггерланд (Британи–Европ)", -45, [-10, 47, 14, 61]]];
const CSER = (() => { const o = []; for (let t = 0; t <= 400; t++) o.push({ t, e: ecc(t), o: obl(t), p: peri(t), q: q65(t), sl: slAt(t) }); return o; })();
const localMax = (key) => { const o = []; for (let t = 1; t < 400; t++) if (CSER[t][key] > CSER[t - 1][key] && CSER[t][key] >= CSER[t + 1][key]) o.push(t); return o; };
const QMX = localMax("q"), OMX = localMax("o");
M.change = (X, K, B, G, D) => {
  const SM = K.small, P = X.p, DM = demP(D, 360), DH = demP(D, 720), st = { seed: seed0(), rec: [], pk: { o: [], q: [] }, ans: 0, run: 0 };
  let gate = 1, lastT = -1, sl = 0;
  const iceF = (s) => clamp(-s / 125, 0, 1);
  const tt = () => clamp(Math.round(+P.t || 0), 0, 400), slM = (t) => slAt(t) + (rx(hash(st.seed, t, 9))() - 0.5) * 6;
  const Gb = G.globe({ r: SM ? 1.7 : 2.1, at: SM ? [-1.2, 4.6, -1.6] : [-4.6, 2.7, -0.6], tilt: 23.44, paint: (c, W, H) => gpaint(c, W, H), tag: "Дэлхий — мөсөн бүрхүүл ба эргийн шугам" });
  Gb.spin.rotation.y = 0.9; Gb.g.rotation.x = 0.5; // Хойд Атлант, Лаврентийн бүрхүүл камер руу
  // тойрог замын загвар: Нар, эллипс (e-г 8 дахин өсгөсөн), 6-р сарын 21-ний байрлал
  const OC = SM ? [1.7, 4.3, -1.6] : [-1.2, 4.7, -1.2], orb = K.trace(97, "#fbbf24", 0.014), sunM = K.sculpt("gwld-sun", (s) => s.sph(0.2, 0, 0, 0, "#fbbf24", { e: "#f59e0b" }));
  const ear = K.sculpt("gwld-ear", (s) => s.sph(0.09, 0, 0, 0, "#2563eb")), per = K.sculpt("gwld-per", (s) => s.sph(0.04, 0, 0, 0, "#ef4444"));
  K.put(sunM); K.put(ear); K.put(per); X.tag(sunM, "Тойрог зам (эксцентриситетийг 8 дахин өсгөсөн): цэнхэр — 6-р сарын 21, улаан — перигелий");
  const bd = G.board(1024, 640, { w: SM ? 7.0 : 7.6, at: SM ? [0, 0, 1.6] : [3.6, 0, 0.5], tilt: SM ? -0.85 : -0.45, title: "Миланковичийн мөчлөг ба далайн түвшин" });
  const tcv = BRG.map(() => { const c = document.createElement("canvas"); c.width = 160; c.height = 100; return c; });
  function gpaint(c, W, H) {
    const s = sl; c.imageSmoothingEnabled = true; c.drawImage(rasterize(DM, (z) => wcol(z, s, [0, 0, 0]), { slot: "gwld-ch" }), 0, 0, W, H);
    const f = iceF(s); c.fillStyle = "rgba(248,250,252,0.94)"; c.strokeStyle = "#cbd5e1"; c.lineWidth = 2;
    const blob = (lo, la, r) => { if (r < 30) return; const ring = []; for (let b = 0; b < 360; b += 6) ring.push(dest([lo, la], b, r)); c.beginPath(); gpath(c, W, H, ring); c.fill(); c.stroke(); };
    for (const [, lo, la, r] of ISH) blob(lo, la, r * Math.sqrt(f)); blob(-41, 73, 650 + 350 * f);
    c.fillRect(0, H * (1 - 26 / 180), W, H * 26 / 180);
  }
  function orbit(t) {
    const e = Math.min(0.32, ecc(t) * 8), a = SM ? 0.9 : 1.15, b = a * Math.sqrt(1 - e * e), w0 = peri(t) * D2R, pts = [];
    // фокус дээр Нар; θ — жинхэнэ аномали; λ = θ + ϖ (нарны уртраг)
    const at = (th) => { const r = a * (1 - e * e) / (1 + e * Math.cos(th)), L = th + w0; return [OC[0] + r * Math.cos(L), OC[1], OC[2] - r * Math.sin(L) * 0.55]; };
    for (let q = 0; q <= 96; q++) pts.push(at(q / 96 * TAU)); orb.set(pts); sunM.position.set(OC[0], OC[1], OC[2]); const pj = at((90 * D2R) - w0), pp = at(0);
    ear.position.set(pj[0], pj[1], pj[2]); per.position.set(pp[0], pp[1], pp[2]); void b;
  }
  function tiles(s) {
    BRG.forEach(([, , bb], n) => { const c = tcv[n].getContext("2d"), im = c.createImageData(160, 100), o = [0, 0, 0];
      for (let y = 0; y < 100; y++) for (let x = 0; x < 160; x++) { const lo = w180(bb[0] + (x + 0.5) / 160 * (bb[2] - bb[0])), la = bb[3] - (y + 0.5) / 100 * (bb[3] - bb[1]);
        const i = clamp(Math.floor((lo + 180) / 0.5), 0, 719), j = clamp(Math.floor((90 - la) / 0.5), 0, 359), q = (y * 160 + x) * 4; wcol(DH.a[j * 720 + i], s, o);
        im.data[q] = o[0]; im.data[q + 1] = o[1]; im.data[q + 2] = o[2]; im.data[q + 3] = 255; } c.putImageData(im, 0, 0); });
  }
  // ил гарсан тавиурын талбай (сая км²): одоо далай (z < 0), тухайн үед хуурай (z ≥ SL)
  const SHA = new Map(); function shelf(s) { const k = Math.round(s); if (SHA.has(k)) return SHA.get(k); let A = 0;
    for (let j = 0; j < 180; j++) { const ar = cellKm2(89.5 - j); for (let i = 0; i < 360; i++) { const z = DM.a[j * 360 + i]; if (z < 0 && z >= k && z > -200) A += ar; } } A /= 1e6; SHA.set(k, A); return A; }
  const open = (s) => BRG.filter((b) => s <= b[1]).map((b) => b[0]);
  function update(force) {
    const t = tt(); if (t === lastT && !force) return; lastT = t; sl = slAt(t); Gb.setTilt(obl(t)); Gb.repaint(); orbit(t); tiles(sl); draw();
  }
  function draw() {
    const c = bd.ctx, W0 = bd.cw, H0 = bd.ch, t = tt(), s = CSER[t]; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W0, H0); c.fillStyle = "#0f172a"; c.fillRect(0, 0, W0, 44);
    tx(c, `${t} мянган жилийн өмнө · далайн түвшин ${nfi(s.sl)} м · мөсөн бүрхүүл ${nfi(iceF(s.sl) * 100)} % (сүүлийн мөстлөгийн оргилтой харьцуулбал)`, 14, 22, { s: 18, w: 800, c: "#f8fafc", max: W0 - 28 });
    const PN = [["e — эксцентриситет", "e", [0.008, 0.045], "#7c3aed", 3], ["ε — тэнхлэгийн хазайлт, °", "o", [22.2, 24.4], "#0891b2", 2], ["Q65 — 6-р сарын инсоляц, Вт/м²", "q", [410, 560], "#ea580c", 0],
      ["Далайн түвшин, м", "sl", [-130, 15], "#2563eb", 0]], x0 = 70, x1 = 600, ph = 128;
    PN.forEach(([nm, key, [lo, hi], cc, dg], r) => { const y0 = 56 + r * (ph + 14), sy = (v) => y0 + ph - (v - lo) / (hi - lo) * ph, sx = (tq) => x0 + tq / 400 * (x1 - x0);
      c.fillStyle = "#ffffff"; c.fillRect(x0, y0, x1 - x0, ph); c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(x0 + 0.5, y0 + 0.5, x1 - x0, ph);
      if (key === "sl") for (const [, th] of BRG) { c.strokeStyle = "#94a3b8"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(x0, sy(th)); c.lineTo(x1, sy(th)); c.stroke(); c.setLineDash([]); }
      c.strokeStyle = cc; c.lineWidth = 2.4; c.beginPath(); CSER.forEach((q, n) => { const X1 = sx(q.t), Y1 = sy(q[key]); if (n) c.lineTo(X1, Y1); else c.moveTo(X1, Y1); }); c.stroke();
      const mk = key === "o" ? st.pk.o : key === "q" ? st.pk.q : []; for (const tq of mk) { c.fillStyle = "#111827"; c.beginPath(); c.arc(sx(tq), sy(CSER[tq][key]), 5, 0, TAU); c.fill(); }
      tx(c, nm, x0 + 6, y0 + 12, { s: 13, w: 800, c: cc, max: 330 }); tx(c, nf(hi, dg), x0 - 6, y0 + 6, { s: 11, c: "#64748b", a: "right" }); tx(c, nf(lo, dg), x0 - 6, y0 + ph - 6, { s: 11, c: "#64748b", a: "right" });
      tx(c, nf(s[key], dg + (key === "e" ? 1 : 1)), x1 - 6, y0 + 12, { s: 14, w: 800, c: "#0f172a", a: "right" }); });
    for (let tq = 0; tq <= 400; tq += 50) tx(c, String(tq), x0 + tq / 400 * (x1 - x0), 56 + 4 * (ph + 14) - 4, { s: 12, c: "#475569", a: "center" });
    tx(c, "мянган жилийн өмнө →", x1, 56 + 4 * (ph + 14) + 12, { s: 12, w: 700, c: "#475569", a: "right" });
    const cx0 = x0 + t / 400 * (x1 - x0); c.strokeStyle = "#ef4444"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx0, 52); c.lineTo(cx0, 56 + 4 * (ph + 14) - 14); c.stroke();
    const op = open(s.sl); BRG.forEach(([nm, th], n) => { const x = 618 + (n % 2) * 200, y = 60 + Math.floor(n / 2) * 160; c.imageSmoothingEnabled = true;
      c.drawImage(tcv[n], x, y + 20, 190, 119);
      c.strokeStyle = "#475569"; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 20.5, 189, 118); const on = op.includes(nm);
      tx(c, `${on ? "✓" : "✗"} ${nm}`, x, y + 9, { s: 12, w: 800, c: on ? "#15803d" : "#64748b", max: 192 }); tx(c, `босго ≈ ${th} м`, x + 186, y + 130, { s: 11, w: 700, c: "#0f172a", a: "right", halo: "#ffffff" }); });
    const L = [["Перигелий ϖ", `${nfi(s.p)}°`], ["6-р сард Дэлхий", Math.cos((90 - s.p) * D2R) > 0 ? "Нартай ойр (перигелийн тал)" : "Нараас хол (афелийн тал)"],
      ["Ил гарсан тавиур", `${nf(shelf(s.sl), 1)} сая км²`]];
    L.forEach(([a, b], r) => { const y = 386 + r * 40; c.fillStyle = r % 2 ? "#f1f5f9" : "#e2e8f0"; c.fillRect(618, y, 392, 36); tx(c, a, 626, y + 18, { s: 13, w: 700, c: "#334155", max: 150 });
      tx(c, b, 1002, y + 18, { s: 14, w: 800, c: "#0f172a", a: "right", max: 240 }); });
    tx(c, "Бүх муруй — сургалтын хялбарчлал, ойролцоо", 618, 520, { s: 12, w: 600, c: "#64748b", max: 392 }); bd.dirty();
  }
  function rec() {
    const t = tt(), s = CSER[t], m = slM(t), op = open(s.sl); st.rec.push(t); if (st.rec.length > 40) st.rec.shift();
    X.row([String(t), nf(s.e, 4), nf(s.o, 2), nfi(s.p), nfi(s.q), nfi(m), nfi(iceF(s.sl) * 100), nf(shelf(s.sl), 1), op.length ? op.map((n) => n.split(" ")[0]).join(", ") : "—"]); X.step(t >= 15 && t <= 25 ? 2 : 1);
  }
  function mark() {
    const t = tt(), key = P.cv, ar = st.pk[key]; if (ar.includes(t)) { X.note("Энэ цэгийг тэмдэглэсэн", true); return; } ar.push(t); ar.sort((a, b) => a - b); if (ar.length > 20) ar.shift();
    const TM = key === "o" ? OMX : QMX, near = TM.some((m) => Math.abs(m - t) <= 3);
    X.note(near ? `Оргил ${t} мян. жил ✓` : `${t} мян. жил — ойролцоо оргил алга ✗ (муруйн дээд цэгт тавина уу)`, !near); draw(); X.step(3);
  }
  const perOf = (key) => { const TM = key === "o" ? OMX : QMX, a = st.pk[key].filter((t) => TM.some((m) => Math.abs(m - t) <= 3)); return a.length >= 3 ? (a[a.length - 1] - a[0]) / (a.length - 1) : NaN; };
  function answer() {
    if (P.q === "none") { X.note("Хариултаа сонгоно уу", true); return; } st.ans = P.q === "qup" ? 1 : 2; X.note(st.ans === 1 ? "Зөв ✓" : "Буруу ✗ — терминацын үед Q65 муруйг ажигла", st.ans !== 1); X.step(4); }
  function score() {
    const R = st.rec, sls = R.map((t) => slAt(t)), c1 = R.some((t, n) => t >= 15 && t <= 25 && sls[n] <= -110), c2 = R.some((t, n) => t >= 100 && sls[n] >= -10);
    const br = new Set(); R.forEach((t, n) => open(sls[n]).forEach((b) => br.add(b))); const s3 = Math.min(20, br.size * 5), po = perOf("o"), pq = perOf("q");
    const c4 = Math.abs(po - 41) <= 5, c5 = Math.abs(pq - 22) <= 4, c6 = R.length >= 8 && Math.max(...R, 0) - Math.min(...R, 400) >= 300, c7 = st.ans === 1;
    const sc = (c1 ? 20 : 0) + (c2 ? 10 : 0) + s3 + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0) + (c7 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Сүүлийн мөстлөгийн оргил (15–25 мян. жил, SL ≤ −110 м) бүртгэсэн (20)<br>${ok(c2)} Мөс хоорондын дулаан үе (> 100 мян. жил, SL ≥ −10 м) (10)<br>` +
      `${ok(br.size >= 3)} Нээгдсэн гүүр: ${br.size ? [...br].join(", ") : "—"} (${s3}/20)<br>${ok(c4)} ε-ийн үе (оргилоор) ${nf(po, 1)} мян. жил (41 ± 5, 15)<br>` +
      `${ok(c5)} Q65-ын үе (прецесс) ${nf(pq, 1)} мян. жил (22 ± 4, 15)<br>${ok(c6)} ≥ 8 хэмжилт, ≥ 300 мян. жилийг хамарсан (10)<br>${ok(c7)} Мөстлөгийн төгсгөл ба инсоляцын холбоо (10)<br>` +
      "Лавлах (ойролцоо): LGM ≈ 20–26 мян. жил, далайн түвшин −120…−130 м; Ээм ≈ 125 мян. жил, +5 м; ε 22.1–24.5°, үе 41 мян.; прецесс 19–23 мян.; e 0.005–0.058, 100 ба 405 мян. жил.");
    X.step(5);
  }
  return {
    title: "Урт хугацааны өөрчлөлт: мөстлөг, далайн түвшин, Миланковичийн мөчлөг",
    goal: "Сүүлийн <b>400 мянган жилийн</b> мөстлөг ба мөс хоорондын үеийг цагийн гулсуураар судлах: Миланковичийн мөчлөг (эксцентриситет, тэнхлэгийн хазайлт, прецесс) → " +
      "65° х.ө.-ийн зуны инсоляц → мөсөн бүрхүүл → далайн түвшний хэлбэлзэл (−120 м хүртэл) → эргийн шугам, хуурай газрын гүүр; мөчлөгийн үеийг оргилоор хэмжих.",
    kit: ["Дэлхийн бөмбөрцөг (мөсөн бүрхүүл, эргийн шугам)", "Тойрог замын загвар (Нар, эллипс, перигелий)", "Миланковичийн муруй (e, ε, Q65 — хялбарчилсан)",
      "Далайн түвшний муруй (изотопын нэгтгэлээс, ойролцоо)", "Хуурай газрын гүүрийн 4 зураг (DEM + тавиурын засвар)"],
    theory: "<b>Эксцентриситет</b> e — тойрог замын сунгалт (~100 ба 405 мян. жил); <b>тэнхлэгийн хазайлт</b> ε 22.1–24.5° (41 мян.) — улирлын ялгаа; <b>прецесс</b> — " +
      "перигелий аль улиралд тохиохыг (19–23 мян.) тодорхойлно. Өндөр өргөргийн <b>зуны инсоляц</b> Q65 = S₀/π·(a/r)²·(h₀ sinφ sinδ + cosφ cosδ sin h₀) " +
      "бага үед зуны цас хайлахгүй хуримтлагдаж мөсөн бүрхүүл томорно; Q65 ихсэхэд мөс огцом хайлна (терминац). Мөсөн бүрхүүлд ус хуримтлагдаж далайн түвшин " +
      "буурна (LGM ≈ −120 м) → тавиур ил гарч хуурай газрын гүүр (Беринг, Сахул, Зонд, Доггерланд) үүснэ. Энд мөчлөгийг цэвэр синусаар, далайн түвшинг " +
      "ойролцоо муруйгаар өгсөн — <b>сургалтын хялбарчлал</b>.",
    safety: "Компьютерийн ажил. Палеоуур амьсгалын бодит дахин байгуулалт нь олон проксийн (мөсний цөм, далайн хурдас) хэмжилт, тодорхойгүй байдлын үнэлгээтэй.",
    steps: ["Цагийн гулсуурыг 0 → 400 мян. жил хөдөлгөж (эсвэл «Тоглуулах») мөс, далайн түвшин, эргийн шугамыг ажиглана.", "Сүүлийн мөстлөгийн оргил (~20 мян.) ба Ээмийн дулаан үе (~125 мян.)-ийг бүртгэнэ.",
      "Муруйг сонгож оргил бүр дээр «Оргил тэмдэглэх» — ε ба Q65-ын үеийг хэмжинэ (≥ 3 оргил тус бүр).", "Терминац (огцом дулаарал)-ын үед Q65 ямар байгааг ажиглаж хариулна.",
      "Гүүр бүр хэзээ нээгдсэнийг бүртгээд «Дүгнэлт»."],
    params: [
      { k: "t", n: "Хугацаа (мянган жилийн өмнө)", u: "мян. жил", min: 0, max: 400, step: 1, v: 0 },
      { k: "cv", n: "Оргил тэмдэглэх муруй", opts: [["o", "ε — тэнхлэгийн хазайлт"], ["q", "Q65 — зуны инсоляц"]], v: "o" },
      { k: "q", n: "Мөстлөг ямар үед төгсдөг вэ?", opts: [["none", "— (сонгоогүй)"], ["qup", "65° х.ө.-ийн зуны инсоляц ихсэхэд"], ["qdn", "65° х.ө.-ийн зуны инсоляц багасахад"],
        ["edn", "Эксцентриситет тэг болоход"], ["obl", "Тэнхлэгийн хазайлт хамгийн бага үед"]], v: "none" },
    ],
    actions: [{ k: "play", n: "Тоглуулах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "mark", n: "Оргил тэмдэглэх", icon: "tag" }, { k: "ans", n: "Хариулах", icon: "check" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Мянган жилийн өмнө", y: "м | Вт/м²", type: "line", series: [{ n: "Далайн түвшин, м", c: "#2563eb" }, { n: "Q65 − 480, Вт/м²", c: "#ea580c" }] },
    cols: ["Үе, мян. жил", "e", "ε, °", "Перигелий ϖ, °", "Q65, Вт/м²", "Далайн түвшин, м", "Мөс, %", "Ил тавиур, сая км²", "Гүүр"],
    view: SM ? K.view({ w: 7.6, h: 10.4, target: [0, 3.0, 0], dir: [0, 0.4, 1] }) : K.view({ w: 15.8, h: 7.0, target: [-0.2, 2.4, 0.2], dir: [0, 0.32, 1] }),
    reset() {
      st.seed = seed0(); st.rec = []; st.pk = { o: [], q: [] }; st.ans = 0; st.run = 0; X.act("play", { n: "Тоглуулах", on: false }); X.clearRows(); X.result(null);
      const sp = [], qp = []; for (let t = 0; t <= 400; t += 2) { sp.push([t, Math.round(CSER[t].sl)]); qp.push([t, Math.round(CSER[t].q - 480)]); } X.plotSet(0, sp); X.plotSet(1, qp); update(true);
    },
    onParam(k) { if (k === "t") update(false); else if (k === "cv") X.step(3); else if (k === "q") X.step(4); },
    onAction(k) {
      if (k === "play") { st.run = st.run ? 0 : 1; if (st.run && tt() >= 400) X.setParam("t", 0); X.act("play", { n: st.run ? "Зогсоох" : "Тоглуулах", on: !!st.run }); X.step(0); }
      else if (k === "rec") rec(); else if (k === "mark") mark(); else if (k === "ans") answer(); else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!st.run) return; gate += dt; if (gate < 0.1) return; const t = Math.min(400, tt() + Math.round(gate * 40)); gate = 0;
      X.setParam("t", t); update(false); if (t >= 400) { st.run = 0; X.act("play", { n: "Тоглуулах", on: false }); }
    },
    read() {
      const t = tt(), s = CSER[t];
      return [["Хугацаа", String(t), "мян. жилийн өмнө"], ["Эксцентриситет e", nf(s.e, 4)], ["Тэнхлэгийн хазайлт ε", nf(s.o, 2), "°"], ["Перигелийн уртраг ϖ", nfi(s.p), "°"],
        ["Q65 (6-р сарын 21)", nfi(s.q), "Вт/м²"], ["Далайн түвшин", nfi(s.sl), "м"], ["Мөсөн бүрхүүл", nfi(iceF(s.sl) * 100), "%"], ["Ил гарсан тавиур", nf(shelf(s.sl), 1), "сая км²"],
        ["Нээлттэй гүүр", String(open(s.sl).length)], ["ε-ийн оргил / Q65-ын оргил", `${st.pk.o.length} / ${st.pk.q.length}`]];
    },
    busy: () => !!st.run,
    snap: () => pack({ seed: st.seed, rec: st.rec, pk: st.pk, ans: st.ans, run: st.run }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seed = okS(s.seed) ? s.seed : st.seed; const ints = (a, n) => (Array.isArray(a) ? a.slice(-n) : []).filter((v) => Number.isInteger(v) && v >= 0 && v <= 400);
      st.rec = ints(s.rec, 40); st.pk = { o: ints(s.pk && s.pk.o, 20), q: ints(s.pk && s.pk.q, 20) }; st.ans = Math.round(num(s.ans, 0, 2, 0)); st.run = s.run ? 1 : 0;
      X.act("play", { n: st.run ? "Зогсоох" : "Тоглуулах", on: !!st.run }); update(true);
    },
  };
};

GK.engine("gwld", M);
})();
