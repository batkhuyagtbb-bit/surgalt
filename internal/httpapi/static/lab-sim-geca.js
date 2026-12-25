/* surgalt.mn — лабораторийн хөдөлгүүр «geca»: эдийн засгийн газарзүйн лаборатори (SGGeoKit + SGGeoData). Бүх тоо баримт ОЙРОЛЦОО, СУРГАЛТЫН утга.
   world    — 31 улсын ДНБ, нэг хүнд ногдох ДНБ, салбарын бүтэц (1/2/3) бөмбөрцөг дээр 3D баганаар; Кларк–Фишерийн хамаарал (1-р салбар ~ lg ДНБ/хүн, OLS),
              Лоренцын муруй ба Жини, төв – хагас зах – захын загвар (босгоор); нууц улсын (seed) орлогын бүлгийг салбарын бүтцээр тодорхойлно.
   agri     — фон Тюнений тусгаарлагдсан муж: газрын түрээс R = Y(p − c) − Y·f·d, 4 ашиглалтын бүс (Dijkstra-ийн тээврийн зай, усан зам), хөрс/хуурайшлын
              хязгаар (seed), бүсийн хил ба талбай, үр тариа/мал аж ахуйн хилийг тооцоолж шалгах.
   crop     — Монголын тариалангийн бүсчлэл: ≥ 10 °C идэвхтэй температурын нийлбэр, 5–8-р сарын хур, хөрс, өндрөөр улаан буудай/төмс/хүнсний ногооны
              тохиромж (хязгаарлагч хүчин зүйл), усалгаа, дулаарлын хувилбар, 10 жилийн ургацын симуляц (seed).
   stock    — мал аж ахуй: аймгийн малын тоо (ойролцоо) → хонин толгой, бэлчээрийн даац (хур → биомасс), ачаалал, зудын эрсдэл (seed жил), нүүдлийн 3 систем
              (нүүдлийн, суурин, эрчимжсэн) маршрутын анимаци, нууц өрхийн хонин толгойг тооцох.
   mining   — 13 орд + нууц орд (seed): зах зээл (боомт) хүртэлх зай, автозам/төмөр замын зардал, netback ашиг, үнэ/жингийн харьцаа, нөлөөллийн бүс (суурин,
              тусгай хамгаалалттай газар), ажлын байрны үржүүлэгч.
   industry — Веберийн байршлын гурвалжин: 2 түүхий эд + зах, жингийн индекс, нийт тээврийн зардлын гадарга ба изодапан, газрын гадаргын нөлөө (costDist),
              ажиллах хүчний хэмнэлтийн эгзэгтэй изодапан, бөөгнөрлийн бүс; оновчтой цэгийг хэрэглэгч өөрөө хайна.
   energy   — нүүрс, газрын тос, хий, ураны нөөц/олборлолт (ойролцоо), статик ба динамик R/P, нөөцийн төвлөрөл (HHI), эрчим хүчний урсгал бөмбөрцөг дээр. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE;
const { clamp, lerp, nf, pack, seed0, tx } = KIT, { rx, hash, st: ST } = BIZ;
const { cmap, cmapHex, h2r, hav, map2d, gstats, terrain, contours, costDist, grid, pip, legendBar } = GK;

/* ======================= нийтлэг туслахууд ======================= */
const D2R = Math.PI / 180, R2D = 180 / Math.PI, TAU = Math.PI * 2;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const R2 = (seed, ...tags) => rx(hash(seed, ...tags));
const sum = (a) => { let s = 0; for (const v of a) s += v; return s; }, mean = (a) => (a.length ? sum(a) / a.length : NaN);
const T1 = (c, s, x, y, px, col = "#0f172a", a = "left", w = 700, max) => tx(c, String(s), x, y, { s: px, w, c: col, a, b: "middle", max });
const bg = (c, W, H, col = "#fbfaf7") => { c.fillStyle = col; c.fillRect(0, 0, W, H); };
const box = (c, x, y, w, h, fill, stroke) => { if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); } };
const strs = (v, n, len = 40) => (Array.isArray(v) ? v.slice(-n).map((x) => String(x).slice(0, len)) : []);
const ints = (v, n, a, b) => (Array.isArray(v) ? v.slice(-n).map((x) => Math.round(num(x, a, b, a))) : []);
const nums = (v, n, a, b) => (Array.isArray(v) ? v.slice(-n).map((x) => num(x, a, b, a)) : []);
const uniq = (a) => [...new Set(a)];
const usd = (v) => (!Number.isFinite(v) ? "—" : Math.abs(v) >= 1000 ? nf(v / 1000, 2) + " трлн $" : nf(v, v >= 100 ? 0 : 1) + " тэрбум $");
const NOTE = "Тоо баримт — ойролцоо, сургалтын утга";
const sgn = (v, d = 1) => (!Number.isFinite(v) ? "—" : (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(d));

// хуурай газрыг тэгш өнцөгт проекцын (бөмбөрцгийн) канваст зурна
function landPaint(c, D, W, H, fill = "#d8cfae", stroke = "rgba(15,23,42,.45)") {
  const pp = (poly) => { poly.forEach(([lo, la], q) => { const x = (lo + 180) / 360 * W, y = (90 - la) / 180 * H; if (q) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); };
  c.beginPath(); for (const ct of D.W.cont) for (const pl of ct.polys || [ct.poly]) pp(pl); for (const s of D.W.isl) pp(s.poly);
  c.fillStyle = fill; c.fill(); c.strokeStyle = stroke; c.lineWidth = W / 1500; c.stroke();
  c.beginPath(); for (const lk of D.W.lakes) if (lk.poly && lk.poly.length > 2) pp(lk.poly); c.fillStyle = "#3b82c4"; c.fill();
}
// бөмбөрцөг дээр дарсан цэг → [lon, lat] | null (туяа ба бөмбөрцгийн огтлолцол)
function globeLL(G, gl) {
  const ray = G.ray(); if (!ray || !gl.mesh.visible) return null; const c0 = new T.Vector3(); gl.mesh.getWorldPosition(c0);
  const oc = ray.origin.clone().sub(c0), b = oc.dot(ray.direction), cq = oc.lengthSq() - gl.r * gl.r, d = b * b - cq; if (d < 0) return null;
  const p = ray.origin.clone().addScaledVector(ray.direction, -b - Math.sqrt(d)), lp = gl.spin.worldToLocal(p);
  return [Math.atan2(-lp.z, lp.x) * R2D, Math.asin(clamp(lp.y / gl.r, -1, 1)) * R2D];
}
const spinTo = (gl, lon, dt) => { const s = gl.spin.rotation, r = -Math.PI / 2 - lon * D2R, d = Math.atan2(Math.sin(r - s.y), Math.cos(r - s.y)); s.y += d * Math.min(1, dt * 3); };
const gStand = (X, K, x, z) => X.add(K.sculpt("geca-gst", (s) => s.cyl(0.85, 1.0, 0.16, 0, 0, 0, "#3f3a36").cyl(0.06, 0.06, 0.55, 0, 0.16, 0, "#a8a29e", { m: 1 })), x, 0, z);
// хүснэгт хэлбэрийн мөр (самбар): [[текст, өргөн], …]
function rowsT(c, x, y, cols, rows, fs, rh, head = "#e2e8f0") {
  let xx = x; box(c, x, y, sum(cols.map((q) => q[1])), rh, head);
  cols.forEach(([t, w]) => { T1(c, t, xx + 6, y + rh / 2, fs * 0.8, "#0f172a", "left", 800, w - 8); xx += w; });
  rows.forEach((r, q) => { xx = x; const yy = y + rh * (q + 1); if (r.bg) box(c, x, yy, sum(cols.map((k) => k[1])), rh, r.bg);
    r.v.forEach((t, k) => { T1(c, t, xx + 6, yy + rh / 2, fs * 0.8, r.col || "#1e293b", "left", r.b ? 800 : 600, cols[k][1] - 8); xx += cols[k][1]; }); });
}

/* ---------- Монголын рельефийн тайз (D.MN.dem 144) — оверлейн шугаман проекцтой (нүдний төвүүд = гадаргын оройнууд) ---------- */
let MDC = null;
function mdem(D) {
  if (MDC) return MDC;
  const g = D.MN.dem(144), s = gstats(g), base = Math.round(s.min - 170), v = { w: g.w, h: g.h, a: g.a.map((z) => (z === z ? z : base)), cell: g.cell, bbox: g.bbox.slice() };
  const bb = g.bbox, dl = (bb[2] - bb[0]) / g.w, dt = (bb[3] - bb[1]) / g.h;
  return (MDC = { g, v, s, cb: [bb[0] + dl / 2, bb[1] + dt / 2, bb[2] - dl / 2, bb[3] - dt / 2] });
}
function mnStage(X, K, G, D, o) {
  const dm = mdem(D), g = dm.v, MN = D.MN, cb = dm.cb, OW = G.low ? 1024 : 1536, OH = Math.round(OW * (g.h - 1) / (g.w - 1)), k = OW / 1536;
  const Tm = G.terrain(g, { size: o.size, hx: 55, at: o.at, color: () => [214, 208, 196], lift: 0.05, tag: o.tag,
    pick: o.pick ? (i, j) => { const q = D.gridLL(dm.g, i, j); if (MN.inside(q[0], q[1])) o.pick(q[0], q[1]); else X.note("Монгол орны хилээс гадна — хил дотор дарна уу", true); } : null });
  const cv = document.createElement("canvas"); cv.width = OW; cv.height = OH; const c = cv.getContext("2d");
  const proj = { name: "mnlin", opt: {}, fwd: (lo, la) => [(lo - cb[0]) / (cb[2] - cb[0]) * OW, (la - cb[1]) / (cb[3] - cb[1]) * OH],
    inv: (x, y) => [cb[0] + x / OW * (cb[2] - cb[0]), cb[1] + y / OH * (cb[3] - cb[1])] };
  const M = map2d(c, { x: 0, y: 0, w: OW, h: OH, bbox: cb, proj, pad: 0 });
  const S = { T: Tm, c, cv, M, k, OW, OH, MN,
    ij(lon, lat) { const q = D.gridIJ(dm.g, lon, lat); return [clamp(q[0], 0, g.w - 1), clamp(q[1], 0, g.h - 1)]; },
    w(lon, lat, lift = 0) { const q = S.ij(lon, lat); return Tm.c2w(q[0], q[1], lift); },
    clip() { c.beginPath(); MN.outline.forEach((p, q) => { const a = M.xy(p[0], p[1]); if (q) c.lineTo(a[0], a[1]); else c.moveTo(a[0], a[1]); }); c.closePath(); },
    paint(fn, op = {}) {
      c.fillStyle = "#cfc6b4"; c.fillRect(0, 0, OW, OH); c.save(); S.clip(); c.clip(); c.fillStyle = "#e9e2cf"; c.fillRect(0, 0, OW, OH); fn(c, M); c.restore();
      if (op.aimag !== false) for (const a of MN.aimag) M.poly(a.polys || a.poly, null, "rgba(30,41,59,.45)", 1.2 * k);
      if (op.rivers) for (const r of MN.rivers) M.line(r.line, "#2563eb", 1.8 * k);
      M.poly(MN.outline, null, "#7f1d1d", 2.6 * k); if (op.top) op.top(c, M); Tm.overlay(cv);
    },
  };
  return S;
}

/* ---------- Монголын уур амьсгалын тор 64 × 32 (D.MN.climate-ийн ижил томьёо: 6 ойр станцын IDW, −6 °C/км, хур +5 %/100 м) — нэг удаа, кэштэй ---------- */
const CW = 64, CH = 32, ZK = ["steppe", "dsteppe", "desert", "fsteppe", "taiga", "alpine"]; let CLM = null;
function mclim(D) {
  if (CLM) return CLM;
  const MN = D.MN, bb = MN.bbox, N = CW * CH, ST0 = MN.stations, lon = new Float32Array(N), lat = new Float32Array(N), inm = new Uint8Array(N), z = new Float32Array(N);
  const aim = new Int8Array(N).fill(-1), zone = new Int8Array(N).fill(-1), t = new Float32Array(N * 12).fill(NaN), p = new Float32Array(N * 12).fill(NaN), ar = new Float32Array(N);
  const dlo = (bb[2] - bb[0]) / CW, dla = (bb[3] - bb[1]) / CH;
  for (let j = 0, k = 0; j < CH; j++) for (let i = 0; i < CW; i++, k++) {
    lon[k] = bb[0] + (i + 0.5) * dlo; lat[k] = bb[3] - (j + 0.5) * dla; ar[k] = dlo * 111.195 * Math.cos(lat[k] * D2R) * dla * 111.195;
    if (!MN.inside(lon[k], lat[k])) continue; inm[k] = 1; const e = MN.elev(lon[k], lat[k]); z[k] = e === e ? e : 1400;
    const a = MN.aimagAt(lon[k], lat[k]); aim[k] = a ? MN.aimag.indexOf(a) : -1; const zn = MN.zoneAt(lon[k], lat[k]); zone[k] = zn ? ZK.indexOf(zn.k) : 0;
    const near = ST0.map((s) => ({ s, d: hav([lon[k], lat[k]], s.at) })).sort((a2, b2) => a2.d - b2.d).slice(0, 6);
    for (let m = 0; m < 12; m++) { let sw = 0, st = 0, sp = 0;
      for (const { s, d } of near) { const w = 1 / (d + 8) ** 2, dz = z[k] - s.elev; sw += w; st += w * (s.t[m] - 6 * dz / 1000); sp += w * s.p[m] * clamp(1 + 0.0005 * dz, 0.5, 2); }
      t[k * 12 + m] = st / sw; p[k * 12 + m] = sp / sw; }
  }
  // тулгалт: D.MN.climate-тэй 4 нүдээр (зөрвөл тэр нүдийг шууд дуудна)
  for (let q = 0, k = 0; q < 4 && k < N; k += 397) { if (!inm[k]) continue; q++; for (const m of [0, 6]) { const r = MN.climate(lon[k], lat[k], m, z[k]);
    if (Math.abs(r.t - t[k * 12 + m]) > 0.05 || Math.abs(r.p - p[k * 12 + m]) > 0.3) for (let kk = 0; kk < N; kk++) if (inm[kk]) for (let mm = 0; mm < 12; mm++) {
      const r2 = MN.climate(lon[kk], lat[kk], mm, z[kk]); t[kk * 12 + mm] = r2.t; p[kk * 12 + mm] = r2.p; } } }
  return (CLM = { N, lon, lat, inm, z, aim, zone, t, p, ar, bb, dlo, dla });
}
const cellOf = (C, lon, lat) => { const i = clamp(Math.floor((lon - C.bb[0]) / C.dlo), 0, CW - 1), j = clamp(Math.floor((C.bb[3] - lat) / C.dla), 0, CH - 1); return j * CW + i; };
// өдөр тутмын T-г сарын дундаас шугаман интерполяцлаж: ≥ base өдрийн тоо ба идэвхтэй температурын нийлбэр
const MID = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349];
function gdd(t12, base = 10, dT = 0) {
  let s = 0, n = 0;
  for (let d = 0; d < 365; d++) { let m = 11; while (m > 0 && MID[m] > d) m--; let a = m, b = (m + 1) % 12, da = MID[a], db = b ? MID[b] : MID[0] + 365; if (d < MID[0]) { a = 11; b = 0; da = MID[11] - 365; db = MID[0];
    }
    const v = lerp(t12[a], t12[b], (d - da) / (db - da)) + dT; if (v >= base) { s += v; n++; } }
  return { s, n };
}
// 64 × 32 уур амьсгалын торыг Монголын тайзны оверлейд (хилээр clip хийсэн хэсэгт) гөлгөр зурна; colOf(k) → [r, g, b] | null
function cgPaint(c, M, C, colOf, cvs) {
  const x = cvs.getContext("2d"), im = x.createImageData(CW, CH), d = im.data, has = new Uint8Array(CW * CH);
  for (let k = 0; k < CW * CH; k++) { if (!C.inm[k]) continue; const q = colOf(k); if (!q) continue; d[k * 4] = q[0]; d[k * 4 + 1] = q[1]; d[k * 4 + 2] = q[2]; d[k * 4 + 3] = 255; has[k] = 1; }
  for (let it = 0; it < 2; it++) { const h2 = has.slice(); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const k = j * CW + i; if (h2[k]) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= CW || jj >= CH) continue; const q = jj * CW + ii; if (!h2[q]) continue; d.copyWithin(k * 4,
      q * 4, q * 4 + 4); has[k] = 1; break; } } }
  x.putImageData(im, 0, 0); const a = M.xy(C.bb[0], C.bb[3]), b = M.xy(C.bb[2], C.bb[1]); c.imageSmoothingEnabled = true; c.drawImage(cvs, a[0], a[1], b[0] - a[0], b[1] - a[1]);
}
const mkCv = () => { const v = document.createElement("canvas"); v.width = CW; v.height = CH; return v; };
const cyr = (D, lon, lat) => { const z = D.MN.elev(lon, lat), t = [], p = []; for (let m = 0; m < 12; m++) { const q = D.MN.climate(lon, lat, m, z); t.push(q.t); p.push(q.p); } return { t, p, z }; };
// цаг уурын жижиг хашлага ба хур тунадас хэмжигч (K.sculpt — нэг геометр)
const mkMet = (K) => K.sculpt("geca-met", (s) => {
  for (const [x, z] of [[-0.3, -0.22], [0.3, -0.22], [-0.3, 0.22], [0.3, 0.22]]) s.box(0.05, 1.1, 0.05, x, 0, z, "#d6d3d1");
  s.box(0.78, 0.6, 0.58, 0, 1.1, 0, "#f8fafc"); for (let k = 0; k < 5; k++) s.box(0.8, 0.03, 0.02, 0, 1.15 + k * 0.11, 0.3, "#cbd5e1"); s.box(0.9, 0.05, 0.7, 0, 1.7, 0, "#f1f5f9");
  s.cyl(0.04, 0.04, 0.6, 0.85, 0, 0, "#57534e").cyl(0.15, 0.15, 0.5, 0.85, 0.6, 0, "#cbd5e1", { m: 1 });
});

const M = {};

/* ======================= world — дэлхийн эдийн засгийн газарзүй ======================= */
// улс: нэр, lon, lat, хүн ам (сая), ДНБ (тэрбум $, 2023 орчим), салбарын бүтэц 1/2/3 (нэмэгдсэн өртгийн %), тив — ОЙРОЛЦОО, сургалтын
const CTRY = [
  ["АНУ", -98, 39, 335, 27360, 1, 18, 81, "nam"], ["Хятад", 104, 35, 1410, 17790, 7, 38, 55, "asia"], ["Герман", 10.4, 51, 84, 4460, 1, 27, 72, "eur"],
  ["Япон", 138, 36, 124, 4210, 1, 29, 70, "asia"], ["Энэтхэг", 79, 22, 1430, 3550, 17, 28, 55, "asia"], ["Их Британи", -2, 53, 68, 3340, 1, 18, 81, "eur"],
  ["Франц", 2.5, 46.5, 68, 3030, 2, 18, 80, "eur"], ["Бразил", -52, -10, 216, 2170, 7, 22, 71, "sam"], ["Канад", -100, 56, 40, 2140, 2, 24, 74, "nam"],
  ["Орос", 60, 57, 144, 2020, 4, 33, 63, "eur"], ["Мексик", -102, 23, 128, 1790, 4, 32, 64, "nam"], ["Австрали", 134, -25, 27, 1720, 3, 27, 70, "aus"],
  ["Өмнөд Солонгос", 128, 36, 52, 1710, 2, 33, 65, "asia"], ["Индонез", 110, -7, 278, 1370, 13, 41, 46, "asia"], ["Турк", 35, 39, 85, 1110, 6, 28, 66, "asia"],
  ["Саудын Араб", 45, 24, 37, 1070, 3, 45, 52, "asia"], ["Швейцарь", 8, 47, 8.8, 885, 1, 25, 74, "eur"], ["Аргентин", -64, -34, 46, 640, 6, 24, 70, "sam"],
  ["Норвеги", 9, 61, 5.5, 485, 2, 40, 58, "eur"], ["Бангладеш", 90, 24, 173, 440, 11, 35, 54, "asia"], ["Вьетнам", 106, 16, 99, 430, 12, 38, 50, "asia"],
  ["Египет", 30, 27, 113, 400, 11, 33, 56, "afr"], ["ӨАБНУ", 25, -29, 60, 380, 3, 25, 72, "afr"], ["Нигери", 8, 9, 224, 360, 24, 28, 48, "afr"],
  ["Пакистан", 70, 30, 240, 340, 23, 19, 58, "asia"], ["Казахстан", 68, 48, 20, 260, 5, 33, 62, "asia"], ["Этиоп", 39, 9, 127, 160, 35, 23, 42, "afr"],
  ["Кени", 38, 0.5, 55, 108, 21, 17, 62, "afr"], ["Конго (АНУ)", 23, -3, 102, 66, 19, 45, 36, "afr"], ["Мозамбик", 35, -18, 34, 21, 26, 19, 55, "afr"],
  ["Монгол", 104, 46.8, 3.5, 20, 11, 38, 51, "asia"],
].map(([n, lon, lat, pop, gdp, a, i, s, ct]) => ({ n, at: [lon, lat], pop, gdp, a, i, s, ct, pc: gdp / pop * 1000 }));
const CTN = { asia: "Ази", eur: "Европ", afr: "Африк", nam: "Хойд Америк", sam: "Өмнөд Америк", aus: "Австрали, Далайн орнууд" };
const INC = [1145, 4515, 14005], INCN = ["Бага орлоготой", "Доод-дунд орлоготой", "Дээд-дунд орлоготой", "Өндөр орлоготой"], INCC = ["#b91c1c", "#f97316", "#eab308", "#16a34a"];
const incOf = (pc) => (pc <= INC[0] ? 0 : pc <= INC[1] ? 1 : pc <= INC[2] ? 2 : 3);
const SCOL = ["#16a34a", "#f59e0b", "#3b82f6"], SECN = ["1-р (анхдагч)", "2-р (хоёрдогч)", "3-р (гуравдагч)"], CPN = ["Төв", "Хагас зах", "Зах"], CPC = ["#dc2626", "#f59e0b", "#64748b"];
function lorenz(list) { // хүн амаар жинлэсэн улс хоорондын Лоренцын муруй ба Жини
  const a = list.slice().sort((p, q) => p.pc - q.pc), P = sum(a.map((q) => q.pop)), Y = sum(a.map((q) => q.gdp)), pts = [[0, 0]]; let cx = 0, cy = 0, g = 0;
  for (const q of a) { const nx = cx + q.pop / P, ny = cy + q.gdp / Y; g += (nx - cx) * (ny + cy); pts.push([nx, ny]); cx = nx; cy = ny; }
  return { pts, gini: 1 - g };
}
M.world = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, N = CTRY.length, MNI = CTRY.findIndex((c) => c.n === "Монгол"), WHO = CTRY.map((_, i) => "c" + i).concat(["x"]);
  const st = { seed: seed0(), mys: 1, rev: 0, log: [], gs: [], thrs: [], bvs: [] };
  let cur = null, rlon = 104, F = null;
  const gl = G.globe({ r: 2.1, at: [-3.7, 2.75, -0.8], tilt: 0, paint: (c, W, H) => landPaint(c, D, W, H) }); gl.g.rotation.x = 0.38; gStand(X, K, -3.7, -0.8);
  X.tag(gl.mesh, "Бөмбөрцөг — улсын байршил дээр дарж сонгоно", () => { const q = globeLL(G, gl); if (!q) return; let bi = -1, bd = 1800;
    CTRY.forEach((c, i) => { const d = hav(q, c.at); if (d < bd) { bd = d; bi = i; } }); if (bi < 0) { X.note("Ойролцоо улс алга — улсын тэмдэг дээр дарна уу", true); return; }
    X.setParam("who", "c" + bi); upd(); X.step(0); });
  const BI = K.inst(K.rodGeo(), N * 3, { parent: gl.spin, r: 0.45 }), mk = gl.marker(0, 0, "#ef4444", 0.075);
  const bd = G.board(1024, 640, { w: 7.2, at: [3.75, 0, -0.9], tilt: -0.22, title: "Эдийн засгийн үзүүлэлт" });
  X.add(K.sculpt("geca-plinth", (s) => s.rbox(2.5, 0.12, 1.0, 0.04, 0, 0, 0, "#57534e")), -0.1, 0, 2.1);
  const SB = [0, 1, 2].map((q) => X.add(X.box(0.6, 1, 0.6, SCOL[q]), -0.85 + q * 0.75, 0.12, 2.1)), lS = K.label("", [-0.1, 2.9, 2.1], { wide: true });
  const thr = () => +P.thr, cpOf = (pc) => (pc >= thr() ? 0 : pc >= thr() / 4 ? 1 : 2), hid = () => P.who === "x" && !st.rev;
  const mysI = () => Math.floor(R2(st.seed, st.mys)() * N);
  function core() { const c = [0, 1, 2].map(() => ({ n: 0, pop: 0, gdp: 0 })), Pp = sum(CTRY.map((q) => q.pop)), Y = sum(CTRY.map((q) => q.gdp));
    for (const q of CTRY) { const o = c[cpOf(q.pc)]; o.n++; o.pop += q.pop / Pp * 100; o.gdp += q.gdp / Y * 100; } return c; }
  function bars3d() {
    const v = P.ind, rr = 0.032, ci = P.who === "x" ? mysI() : -1;
    CTRY.forEach((c, k) => { const [lo, la] = c.at, base = gl.ll(la, lo, 1.0);
      for (let q = 0; q < 3; q++) BI.hide(k * 3 + q); if (k === ci && !st.rev) return;
      const top = (h) => gl.ll(la, lo, 1 + h / gl.r), lg = clamp(Math.log10(c.pc / 300) / Math.log10(100000 / 300), 0, 1);
      if (v === "sec") { let h0 = 0; [c.a, c.i, c.s].forEach((sh, q) => { const h1 = h0 + 0.8 * sh / 100; BI.seg(k * 3 + q, top(h0), top(h1), rr); BI.color(k * 3 + q, SCOL[q]); h0 = h1; }); return; }
      const h = v === "gdp" ? 0.05 + 1.35 * Math.sqrt(c.gdp / 27360) : 0.05 + 1.1 * lg; BI.seg(k * 3, base, top(h), rr);
      BI.color(k * 3, v === "gdp" ? "#f59e0b" : v === "pc" ? INCC[incOf(c.pc)] : CPC[cpOf(c.pc)]); });
  }
  function upd() {
    const i = P.who === "x" ? mysI() : Math.max(0, WHO.indexOf(P.who)); cur = CTRY[i]; cur.k = i; F = lorenz(CTRY);
    const h = hid(); mk.visible = !h; if (!h) { mk.position.copy(gl.ll(cur.at[1], cur.at[0], 1.03)); rlon = cur.at[0]; }
    [cur.a, cur.i, cur.s].forEach((sh, q) => { SB[q].scale.y = Math.max(0.02, sh / 100 * 2.6); });
    lS.set(`Салбарын бүтэц: ${h ? "нууц улс №" + st.mys : cur.n} — ${cur.a} / ${cur.i} / ${cur.s} %`); bars3d(); draw();
  }
  function draw() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, fs = SM ? 24 : 20, h = hid(), q = cur; bg(c, W, H);
    // зүүн — улсын карт
    T1(c, h ? `Нууц улс №${st.mys}` : q.n, 18, 30, fs * 1.25, "#0f172a", "left", 800, 380);
    const L1 = [["Тив", h ? "?" : CTN[q.ct]], ["Хүн ам", nf(q.pop, 1) + " сая"], ["ДНБ", h ? "?" : usd(q.gdp)], ["ДНБ / хүн", h ? "?" : nf(q.pc, 0) + " $"],
      ["Орлогын бүлэг", h ? "?" : INCN[incOf(q.pc)]], ["Төв-захын байр", h ? "?" : CPN[cpOf(q.pc)]]];
    L1.forEach(([a, b], k) => { T1(c, a, 18, 74 + k * fs * 1.6, fs * 0.85, "#475569", "left", 600, 170); T1(c, b, 190, 74 + k * fs * 1.6, fs * 0.9, "#0f172a", "left", 800, 210); });
    const yb = 74 + 6 * fs * 1.6, bw = 382; T1(c, "Салбарын бүтэц (нэмэгдсэн өртөг), %", 18, yb, fs * 0.8, "#334155", "left", 700, bw); let x0 = 18;
    [q.a, q.i, q.s].forEach((sh, k) => { const w = bw * sh / 100; box(c, x0, yb + 16, w, 44, SCOL[k]); if (w > 34) T1(c, sh, x0 + w / 2, yb + 38, fs * 0.85, "#ffffff", "center", 800); x0 += w; });
    SECN.forEach((t, k) => { box(c, 18 + k * 128, yb + 74, 14, 14, SCOL[k]); T1(c, t, 36 + k * 128, yb + 81, fs * 0.6, "#334155", "left", 600, 108); });
    T1(c, NOTE, 18, H - 18, fs * 0.6, "#64748b", "left", 600, 390);
    // баруун — сонгосон самбар
    const X0 = 430, Y0 = 40, PW = W - X0 - 26, PH = H - Y0 - 70, v = P.bv; box(c, X0, Y0, PW, PH, "#ffffff", "#94a3b8");
    if (v === "clark") {
      T1(c, "Кларк–Фишер: 1-р салбар ~ lg(ДНБ/хүн)", X0, 20, fs * 0.9, "#0f172a", "left", 800, PW);
      const xs = (pc) => X0 + (Math.log10(pc) - 2.5) / 2.5 * PW, ys = (a) => Y0 + PH - a / 40 * PH;
      c.strokeStyle = "#e2e8f0"; c.lineWidth = 1; for (const e of [3, 3.5, 4, 4.5]) { c.beginPath(); c.moveTo(xs(10 ** e), Y0); c.lineTo(xs(10 ** e), Y0 + PH); c.stroke(); T1(c, nf(10 ** e, 0), xs(10 ** e), Y0 + PH +
        14, fs * 0.6, "#475569", "center", 600); }
      for (const a of [10, 20, 30]) { c.beginPath(); c.moveTo(X0, ys(a)); c.lineTo(X0 + PW, ys(a)); c.stroke(); T1(c, a + "%", X0 + 4, ys(a) - 9, fs * 0.6, "#475569", "left", 600); }
      T1(c, "ДНБ/хүн, $ (лог хуваарь)", X0 + PW / 2, Y0 + PH + 34, fs * 0.65, "#475569", "center", 700);
      CTRY.forEach((p, k) => { if (k === q.k && h) return; const rec = st.log.includes(k); c.beginPath(); c.arc(xs(p.pc), ys(p.a), rec ? 7 : 4.5, 0, TAU); c.fillStyle = rec ? "#2563eb" : "#cbd5e1"; c.fill(); });
      if (!h) { c.beginPath(); c.arc(xs(q.pc), ys(q.a), 11, 0, TAU); c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.stroke(); }
      const r = reg(); if (r) { c.strokeStyle = "#0f172a"; c.setLineDash([8, 5]); c.lineWidth = 2; c.beginPath(); c.moveTo(xs(10 ** 2.5), ys(r.b[0] + r.b[1] * 2.5)); c.lineTo(xs(1e5), ys(r.b[0] + r.b[1] * 5));
        c.stroke(); c.setLineDash([]);
        T1(c, `a = ${nf(r.b[0], 1)} ${r.b[1] < 0 ? "−" : "+"} ${nf(Math.abs(r.b[1]), 1)}·lg x, R² = ${nf(r.r2, 2)} (n = ${r.n})`, X0 + PW - 8, Y0 + 18, fs * 0.7, "#0f172a", "right", 800, PW - 16); }
      else T1(c, "Регресс: ≥ 3 улс бүртгэнэ", X0 + PW - 8, Y0 + 18, fs * 0.7, "#64748b", "right", 700);
    } else if (v === "lor") {
      T1(c, `Лоренцын муруй (улс хоорондын, хүн амаар жинлэсэн) — Жини = ${nf(F.gini, 3)}`, X0, 20, fs * 0.85, "#0f172a", "left", 800, PW);
      const xs = (t) => X0 + 20 + t * (PW - 40), ys = (t) => Y0 + PH - 20 - t * (PH - 40);
      c.beginPath(); F.pts.forEach(([a, b], k) => (k ? c.lineTo(xs(a), ys(b)) : c.moveTo(xs(a), ys(b)))); c.lineTo(xs(1), ys(0)); c.closePath(); c.fillStyle = "rgba(220,38,38,.16)"; c.fill();
      c.strokeStyle = "#94a3b8"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(xs(0), ys(0)); c.lineTo(xs(1), ys(1)); c.stroke();
      c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.beginPath(); F.pts.forEach(([a, b], k) => (k ? c.lineTo(xs(a), ys(b)) : c.moveTo(xs(a), ys(b)))); c.stroke();
      T1(c, "Хүн амын хуримтлагдсан хувь →", xs(0.5), Y0 + PH - 6, fs * 0.65, "#475569", "center", 700); T1(c, "ДНБ-ий хувь ↑", xs(0) + 4, ys(1) + 6, fs * 0.65, "#475569", "left", 700);
      const b20 = F.pts.find((p) => p[0] >= 0.5) || [0.5, 0]; T1(c, `Хамгийн ядуу ≈ ${nf(b20[0] * 100, 0)} % хүн ам → ДНБ-ий ${nf(b20[1] * 100, 1)} %`, xs(0.05), ys(0.8), fs * 0.7, "#0f172a", "left", 700, PW * 0.6);
    } else {
      const cc = core(); T1(c, `Төв – хагас зах – зах (босго ${nf(thr(), 0)} $ ба ${nf(thr() / 4, 0)} $)`, X0, 20, fs * 0.85, "#0f172a", "left", 800, PW);
      cc.forEach((o, k) => { const y = Y0 + 30 + k * (PH - 40) / 3, bh = 26; T1(c, `${CPN[k]} — ${o.n} улс`, X0 + 12, y + 8, fs * 0.85, CPC[k], "left", 800, PW - 24);
        box(c, X0 + 150, y + 26, (PW - 170) * o.pop / 100, bh, "#94a3b8"); T1(c, `хүн ам ${nf(o.pop, 1)} %`, X0 + 156, y + 26 + bh / 2, fs * 0.7, "#0f172a", "left", 700);
        box(c, X0 + 150, y + 30 + bh, (PW - 170) * o.gdp / 100, bh, CPC[k]); T1(c, `ДНБ ${nf(o.gdp, 1)} %`, X0 + 156, y + 30 + bh * 1.5, fs * 0.7, "#0f172a", "left", 700); });
    }
    T1(c, "31 улсын дээж — ДНБ/хүн-ийг ҮНД-ийн оронд ойролцоо хэмжүүр болгосон", X0, H - 18, fs * 0.6, "#64748b", "left", 600, PW);
    bd.dirty();
  }
  function reg() { if (st.log.length < 3) return null; const xs = st.log.map((k) => Math.log10(CTRY[k].pc)), ys = st.log.map((k) => CTRY[k].a), r = ST.ols(xs, ys); return r.ok ? Object.assign(r, { n: xs.length }) :
    null; }
  function plot() { X.plotSet(0, st.log.map((k) => [+Math.log10(CTRY[k].pc).toFixed(3), CTRY[k].a])); }
  function check() {
    if (P.who !== "x") { X.note("Эхлээд «Нууц улс»-ыг сонгоно уу", true); return; } if (P.guess === "?") { X.note("Орлогын бүлгийг сонгоно уу", true); return; }
    const i = mysI(), g = +P.guess, right = incOf(CTRY[i].pc) === g;
    if (!st.gs.some((r) => r[0] === st.mys)) { st.gs.push([st.mys, i, g, right ? 1 : 0]); if (st.gs.length > 20) st.gs.shift(); }
    st.rev = 1; upd(); X.note(right ? `Зөв: ${CTRY[i].n} — ${INCN[g]}` : `Буруу: ${CTRY[i].n} нь ${INCN[incOf(CTRY[i].pc)]} (ДНБ/хүн ≈ ${nf(CTRY[i].pc, 0)} $)`, !right); X.step(3);
  }
  function score() {
    const n = st.log.length, cts = uniq(st.log.map((k) => CTRY[k].ct)), r = reg(), gr = st.gs.filter((q) => q[3]).length;
    const c1 = n >= 8, c2 = cts.length >= 4, c3 = !!r && r.n >= 6 && r.b[1] < 0, c4 = gr >= 2, c5 = st.thrs.length >= 2 && st.bvs.includes("lor");
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 25 : 0) + (c5 ? 20 : 0), cc = core();
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${n} улс бүртгэсэн (≥ 8, 20)<br>${ok(c2)} ${cts.length} тивээс (≥ 4, 15)<br>` +
      `${ok(c3)} Кларк–Фишерийн регресс (≥ 6 улс, налуу сөрөг, 20)${r ? `: 1-р салбар = ${nf(r.b[0], 1)} ${r.b[1] < 0 ? "−" : "+"} ${nf(Math.abs(r.b[1]), 1)}·lg(ДНБ/хүн), R² = ${nf(r.r2,
        2)} — ДНБ/хүн 10 дахин өсөхөд 1-р салбар ≈ ${nf(Math.abs(r.b[1]), 1)} пунктээр ${r.b[1] < 0 ? "буурна" : "өснө"}` : ""}<br>` +
      `${ok(c4)} Нууц улсын орлогын бүлгийг зөв тодорхойлсон: ${gr}/${st.gs.length} (≥ 2, 25)<br>${ok(c5)} Төвийн босгыг ${st.thrs.length} утгаар харьцуулж, Лоренцын муруйг харсан (20)<br>` +
      `Төв: хүн амын ${nf(cc[0].pop, 1)} % ↔ ДНБ-ий ${nf(cc[0].gdp, 1)} % · Жини = ${nf(F.gini, 2)}. Лавлах (ойролцоо): өндөр орлоготой орнууд дэлхийн хүн амын ≈ 16 %, ДНБ-ий ≈ 60 %; ` +
      `улс хоорондын жинлэсэн Жини ≈ 0.5–0.6; хөгжингүй оронд 1-р салбар < 3 %, 3-р салбар > 70 %.`);
    X.step(5);
  }
  return {
    title: "Дэлхийн эдийн засгийн газарзүй: ДНБ, салбарын бүтэц, төв ба зах",
    goal: "31 улсын <b>ДНБ, нэг хүнд ногдох ДНБ</b>, <b>салбарын бүтэц</b> (1-р — хөдөө аж ахуй, уул уурхай; 2-р — аж үйлдвэр, барилга; 3-р — үйлчилгээ)-ийг бөмбөрцөг дээр " +
      "3D баганаар харьцуулж, <b>Кларк–Фишерийн</b> хамаарлыг регрессээр хэмжих; Лоренцын муруй, Жинигээр тэгш бус байдлыг, <b>төв – хагас зах – зах</b>-ын бүтцийг үнэлэх; " +
      "салбарын бүтцээс нь нууц улсын хөгжлийн түвшинг тодорхойлох.",
    kit: ["Бөмбөрцөг, 31 улсын 3D багана", "Улсын өгөгдөл (2023 орчим, ойролцоо)", "Салбарын бүтцийн 3D загвар", "Самбар: Кларк–Фишер, Лоренц, төв-зах", "Нууц улс (seed)"],
    theory: "<b>ДНБ</b> — улсын нутаг дэвсгэрт нэг жилд үйлдвэрлэсэн эцсийн бүтээгдэхүүний үнэ; <b>ДНБ/хүн</b> = ДНБ / хүн ам. Дэлхийн банкны ангилал (ҮНД/хүн, 2024 оны босго): " +
      "бага ≤ 1 145 $, доод-дунд ≤ 4 515 $, дээд-дунд ≤ 14 005 $, өндөр > 14 005 $ (энд ДНБ/хүн-ийг ойролцоо хэмжүүр болгов).<br>" +
      "<b>Кларк–Фишерийн загвар:</b> хөгжлийн явцад хөдөлмөр, нэмэгдсэн өртөг 1-р салбараас 2-р, дараа нь 3-р салбар руу шилжинэ: a₁ = b₀ + b₁·lg(ДНБ/хүн), b₁ < 0.<br>" +
      "<b>Лоренцын муруй:</b> улсуудыг ДНБ/хүн-ээр эрэмбэлж, хүн амын ба ДНБ-ий хуримтлагдсан хувийг тавина; Жини G = 1 − Σ(X<sub>k</sub> − X<sub>k−1</sub>)(Y<sub>k</sub> + Y<sub>k−1</sub>).<br>" +
      "<b>Төв – захын загвар</b> (Валлерстайн, Фридман): өндөр орлоготой, үйлчилгээ, технологид суурилсан төв; түүхий эд экспортлогч зах; хагас зах — завсрын байр. " +
      "Монгол — уул уурхайгаас хамааралтай (2-р салбар ≈ 38 %), дээд-дунд орлоготой (ойролцоо).",
    safety: "Компьютерийн ажил. Улсын тоо баримт — бөөрөнхийлсөн ойролцоо, сургалтын утга (албан ёсны статистик биш); ДНБ-ийг ам.доллараар хөрвүүлэхэд ханшийн хэлбэлзэл, " +
      "худалдан авах чадварын ялгаа (PPP) нөлөөлнө — бодлогын дүгнэлтэд албан эх сурвалжийг ашиглана.",
    steps: ["Үзүүлэлтийг (ДНБ, ДНБ/хүн, салбар, төв-зах) сольж бөмбөрцгийн баганыг харна; улсын тэмдэг дээр дарж сонгоно.", "Дор хаяж 4 тивийн 8-аас олон улсыг «Улс бүртгэх».",
      "Кларк–Фишерийн самбарт 1-р салбар ба lg(ДНБ/хүн)-ийн регрессийг уншина.", "«Нууц улс»-ын салбарын бүтцээр орлогын бүлгийг таамаглаж «Ангиллыг шалгах» (≥ 2 удаа).",
      "Төвийн босгыг өөрчилж, Лоренцын муруй ба төв-захын хувийг харьцуулна.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "ind", n: "Бөмбөрцгийн багана", opts: [["pc", "Нэг хүнд ногдох ДНБ (орлогын бүлэг)"], ["gdp", "ДНБ, тэрбум $"], ["sec", "Салбарын бүтэц 1/2/3"], ["core", "Төв – хагас зах – зах"]], v: "pc" },
      { k: "who", n: "Улс", opts: CTRY.map((c, i) => ["c" + i, c.n]).concat([["x", "Нууц улс (seed)"]]), v: "c" + MNI },
      { k: "guess", n: "Нууц улсын орлогын бүлэг (таамаг)", opts: [["?", "— сонгох —"], ["0", INCN[0]], ["1", INCN[1]], ["2", INCN[2]], ["3", INCN[3]]], v: "?" },
      { k: "bv", n: "Самбар", opts: [["clark", "Кларк–Фишерийн хамаарал"], ["lor", "Лоренцын муруй, Жини"], ["core", "Төв-захын бүтэц"]], v: "clark" },
      { k: "thr", n: "Төвийн босго (ДНБ/хүн)", u: "$", min: 6000, max: 30000, step: 1000, v: 14000 },
    ],
    actions: [{ k: "rec", n: "Улс бүртгэх", icon: "rec", pri: true }, { k: "chk", n: "Ангиллыг шалгах", icon: "check" }, { k: "mys", n: "Шинэ нууц улс", icon: "shuffle" },
      { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "lg(ДНБ/хүн, $)", y: "1-р салбар, %", type: "scatter", fit: true, series: [{ n: "Бүртгэсэн улс", c: "#2563eb" }] },
    cols: ["Улс", "Тив", "Хүн ам, сая", "ДНБ, тэрбум $", "ДНБ/хүн, $", "1 / 2 / 3, %", "Орлогын бүлэг", "Төв-зах"],
    view: K.view({ w: 15.2, h: 6.4, target: [0, 2.4, -0.2], dir: [0, 0.3, 1] }),
    reset() { st.seed = seed0(); st.mys = 1; st.rev = 0; st.log = []; st.gs = []; st.thrs = [+P.thr]; st.bvs = [P.bv]; X.clearRows(); X.result(null); X.plotClear(); upd(); },
    onParam(k) {
      if (k === "thr") { if (!st.thrs.includes(+P.thr)) { st.thrs.push(+P.thr); if (st.thrs.length > 10) st.thrs.shift(); } X.step(4); }
      if (k === "bv" && !st.bvs.includes(P.bv)) { st.bvs.push(P.bv); X.step(P.bv === "lor" ? 4 : 2); }
      if (k === "who") { if (P.who === "x") X.setParam("guess", "?"); X.step(0); }
      if (k !== "guess") upd();
    },
    onAction(k) {
      if (k === "rec") { if (hid()) { X.note("Нууц улсыг эхлээд ангилж шалгана уу", true); return; } const i = cur.k;
        if (st.log.includes(i)) { X.note(`${cur.n} аль хэдийн бүртгэгдсэн`, true); return; } st.log.push(i); if (st.log.length > 40) st.log.shift();
        X.row([cur.n, CTN[cur.ct], nf(cur.pop, 1), nf(cur.gdp, 0), nf(cur.pc, 0), `${cur.a} / ${cur.i} / ${cur.s}`, INCN[incOf(cur.pc)], CPN[cpOf(cur.pc)]]);
        plot(); draw(); X.note(`Бүртгэв: ${cur.n}`); X.step(1); if (st.log.length >= 3) X.step(2); }
      else if (k === "chk") check();
      else if (k === "mys") { st.mys++; st.rev = 0; X.setParam("who", "x"); X.setParam("guess", "?"); upd(); X.note(`Нууц улс №${st.mys}: салбарын бүтцээр нь орлогын бүлгийг таамаглана уу`); }
      else if (k === "res") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); spinTo(gl, rlon, dt); },
    read: () => { const h = hid(), cc = core(); return [["Улс", h ? `Нууц улс №${st.mys}` : cur?.n ?? "—"], ["ДНБ / хүн", h ? "?" : nf(cur?.pc, 0), "$"], ["ДНБ", h ? "?" : usd(cur?.gdp)],
      ["Хүн ам", nf(cur?.pop, 1), "сая"], ["Салбар 1 / 2 / 3", cur ? `${cur.a} / ${cur.i} / ${cur.s}` : "—", "%"], ["Орлогын бүлэг", h || !cur ? "?" : INCN[incOf(cur.pc)]],
      ["Жини (улс хоорондын)", nf(F?.gini, 3)], ["Төвийн ДНБ-ий хувь", nf(cc[0].gdp, 1), "%"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, mys: st.mys, rev: st.rev, log: st.log, gs: st.gs, thrs: st.thrs, bvs: st.bvs }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.mys = Math.round(num(s.mys, 1, 1e6, 1)); st.rev = s.rev ? 1 : 0;
      st.log = uniq(ints(s.log, 40, 0, N - 1)); st.gs = (Array.isArray(s.gs) ? s.gs.slice(-20) : []).filter((r) => Array.isArray(r) && r.length >= 4)
        .map((r) => [Math.round(num(r[0], 1, 1e6, 1)), Math.round(num(r[1], 0, N - 1, 0)), Math.round(num(r[2], 0, 3, 0)), r[3] ? 1 : 0]);
      st.thrs = nums(s.thrs, 10, 6000, 30000); st.bvs = strs(s.bvs, 3).filter((v) => ["clark", "lor", "core"].includes(v)); plot(); upd();
    },
    dispose() {},
  };
};

/* ======================= agri — фон Тюнений загвар ======================= */
// газар ашиглалт: Y — ургац (т/га; ой — м³/га), p — зах дээрх үнэ ($/т), c — үйлдвэрлэлийн зардал ($/т), f — тээврийн тариф ($/т·км) — СУРГАЛТЫН утга
const USES = [
  { k: "veg", n: "Хүнсний ногоо, сүүний аж ахуй", s: "Ногоо, сүү", Y: 20, p: 60, c: 34, f: 1.25, col: "#22c55e" },
  { k: "wood", n: "Ой (түлээ, барилгын мод)", s: "Ой", Y: 12, p: 40, c: 16, f: 0.5, col: "#166534" },
  { k: "grain", n: "Үр тариа", s: "Үр тариа", Y: 3, p: 110, c: 53, f: 0.6, col: "#facc15" },
  { k: "ranch", n: "Бэлчээрийн мал аж ахуй", s: "Мал аж ахуй", Y: 0.4, p: 400, c: 200, f: 1.25, col: "#d6b27a" },
];
const UNONE = "#a8a29e", UCITY = "#475569", AN = 129, ACELL = 3125, AC = 64, NATS = ["iso", "soil", "dry"], NATN = { iso: "Жигд тал", soil: "Хөрсний ялгаа", dry: "Хуурайшлын хязгаар" };
function agGrid(seed) {
  const nz = GK.noise(seed), g = grid(AN, AN, 0, ACELL), ph = R2(seed, 3)() * TAU, riv = new Int16Array(AN);
  for (let i = 0; i < AN; i++) riv[i] = Math.round(AC + 7 * Math.sin((i - AC) / 16 + ph) - 7 * Math.sin(ph));
  for (let j = 0; j < AN; j++) for (let i = 0; i < AN; i++) { const dr = Math.abs(j - riv[i]); g.a[j * AN + i] = 820 + 95 * nz.fbm(i / 38, j / 38, { oct: 4 }) - 28 * Math.exp(-dr * dr / 5); }
  const nz2 = GK.noise(seed + 7), soil = new Float32Array(AN * AN);
  for (let j = 0; j < AN; j++) for (let i = 0; i < AN; i++) soil[j * AN + i] = clamp(1 + 0.5 * nz2.fbm(i / 22 + 50, j / 22 + 50, { oct: 3 }), 0.45, 1.5);
  return { g, riv, soil };
}
M.agri = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [], gc: [] };
  let A = null, Tm = null, cls = null, dkm = null, area = [0, 0, 0, 0, 0], pr = null, bnd = [], riverL = null, mk = null, cityG = null;
  const bd = G.board(1024, 640, { w: 6.2, at: [4.55, 0, -0.9], tilt: -0.22, title: "Фон Тюнений загвар" }), lb = K.label("", [0, 0, 0], { cls: "hot" });
  const cow = K.sculpt("geca-cow", (s) => s.box(0.5, 0.24, 0.22, 0, 0.16, 0, "#ffffff").box(0.17, 0.15, 0.15, 0.3, 0.3, 0, "#ffffff").box(0.06, 0.16, 0.18, -0.18, 0, 0, "#ffffff").box(0.06, 0.16, 0.18, 0.18, 0, 0,
    "#ffffff")).geometry;
  const sheaf = K.sculpt("geca-sheaf", (s) => s.cyl(0.07, 0.12, 0.34, 0, 0, 0, "#ffffff").cone(0.12, 0.12, 0, 0.34, 0, "#ffffff")).geometry;
  const CAP = G.low ? 90 : 170, TR = G.trees(CAP, { kind: "broad", scale: 0.32 }), CW1 = K.inst(cow, CAP, {}), SH = K.inst(sheaf, CAP, {}), GH = K.inst(K.boxGeo(), CAP, { r: 0.3 });
  const AT = [-2.5, 0, 0.35], SZ = 7.4, fx = () => +P.fx, price = (u) => (u.k === "grain" ? +P.pg : u.k === "veg" ? +P.pv : u.p);
  const coefA = (u) => u.Y * (price(u) - u.c), coefB = (u) => u.Y * u.f * fx();
  function mult(q, k) { const i = k % AN; if (P.nat === "soil") return q === 3 ? 0.8 + 0.2 * A.soil[k] : A.soil[k];
    if (P.nat === "dry") { const mc = clamp((i - 18) / 40, 0, 1); return q === 3 ? 0.55 + 0.45 * mc : q === 1 ? mc ** 1.5 : mc; } return 1; }
  function build() {
    A = agGrid(st.seed);
    if (!Tm) { Tm = G.terrain(A.g, { size: SZ, hx: 40, at: AT, color: colorFn, pick: (i, j) => { const dx = (i - AC) * ACELL / 1000, dy = (j - AC) * ACELL / 1000, d = Math.hypot(dx, dy);
        X.setParam("d", clamp(Math.round(d), 0, 200)); X.setParam("az", (Math.round(((Math.atan2(dx, -dy) * R2D + 360) % 360) / 5) * 5) % 360); probe(); draw(); X.step(1); },
      tag: "Тусгаарлагдсан муж (400 × 400 км) — дарж газрын түрээсийг хэмжинэ" });
      mk = Tm.mark(AC, AC, "#dc2626", 0.9); cityG = new T.Group(); X.g.add(cityG); const Rc = R2(7, 1), lots = [];
      for (let q = 0; q < 26; q++) { const a = q * 2.4, r = 0.05 + 0.2 * Math.sqrt(q / 26); lots.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, w: 0.07, d: 0.07, h: 0.07 + 0.32 * (1 - r / 0.25) * (0.6 + 0.4 * Rc()), c:
        "#cbd5e1" }); }
      G.city(lots, { parent: cityG }); }
    else Tm.set(A.g);
    const c0 = Tm.c2w(AC, AC, 0); cityG.position.set(c0.x, c0.y, c0.z); const pts = []; for (let i = 0; i < AN; i += 4) pts.push([i, A.riv[i]]); pts.push([AN - 1, A.riv[AN - 1]]);
    if (riverL) riverL.set(pts); else riverL = Tm.line(pts, "#1d4ed8", { r: 0.028, lift: 0.03, max: 40 }); compute();
  }
  function colorFn(z, i, j) { if (!cls) return [200, 200, 190]; const k = j * AN + i, q = cls[k]; return h2r(q === 9 ? UCITY : q < 0 ? UNONE : USES[q].col); }
  function rents(k) { const d = dkm[k]; return USES.map((u, q) => { const m = mult(q, k); return u.Y * m * (price(u) - u.c) - u.Y * m * u.f * fx() * d; }); }
  function compute() {
    dkm = new Float32Array(AN * AN);
    if (P.river) { const cg = grid(AN, AN, 1, ACELL); for (let i = 0; i < AN; i++) cg.a[A.riv[i] * AN + i] = 1 / 3; const dc = costDist(cg, [[AC, AC]]); for (let k = 0; k < AN * AN; k++) dkm[k] = dc.a[k] / 1000; }
    else for (let k = 0; k < AN * AN; k++) dkm[k] = Math.hypot(k % AN - AC, Math.floor(k / AN) - AC) * ACELL / 1000;   // жигд тал — шулуун зай
    cls = new Int8Array(AN * AN); area = [0, 0, 0, 0, 0];
    for (let k = 0; k < AN * AN; k++) { if (dkm[k] < 4) { cls[k] = 9; continue; } const r = rents(k); let b = -1, bv = 0; r.forEach((v, q) => { if (v > bv) { bv = v; b = q; } }); cls[k] = b; area[b < 0 ? 4 : b]++; }
    const tot = sum(area) || 1; area = area.map((v) => v / tot * 100); Tm.recolor(colorFn); riverL.mesh.visible = !!P.river; dress(); probe(); draw(); plot();
  }
  function dress() { // 3D: ой — мод, үр тариа — боодол, мал — үхэр, ногоо — хүлэмж
    const L4 = [[], [], [], []]; for (let j = 2; j < AN; j += 3) for (let i = 2; i < AN; i += 3) { const q = cls[j * AN + i]; if (q >= 0 && q < 4) L4[q].push([i, j]); }
    const put = (arr, f) => { const s = Math.max(1, arr.length / CAP); for (let n = 0; n < CAP; n++) { const p = arr[Math.floor(n * s)]; if (!p || n * s >= arr.length) { f(n, null); continue; } f(n, Tm.c2w(p[0], p[1],
      0)); } };
    put(L4[1], (n, v) => (v ? TR.set(n, v.x, v.y, v.z, 0.9 + 0.2 * ((n * 7) % 5) / 5, 0) : TR.hide(n)));
    put(L4[2], (n, v) => { if (!v) return SH.hide(n); SH.set(n, v.x, v.y, v.z, 0.32); SH.color(n, "#ca8a04"); });
    put(L4[3], (n, v) => { if (!v) return CW1.hide(n); CW1.set(n, v.x, v.y, v.z, 0.22, 0.22, 0.22, n * 1.7); CW1.color(n, n % 3 ? "#7c4a21" : "#f5f5f4"); });
    put(L4[0], (n, v) => { if (!v) return GH.hide(n); GH.set(n, v.x, v.y, v.z, 0.07, 0.04, 0.1); GH.color(n, "#e0f2fe"); });
  }
  function probe() {
    const a = +P.az * D2R, d = +P.d, i = clamp(Math.round(AC + Math.sin(a) * d * 1000 / ACELL), 0, AN - 1), j = clamp(Math.round(AC - Math.cos(a) * d * 1000 / ACELL), 0, AN - 1), k = j * AN + i;
    pr = { i, j, k, d: dkm[k], r: rents(k), q: cls[k] }; Tm.place(mk, i, j); const v = Tm.c2w(i, j, 0.75); lb.at([v.x, v.y, v.z]);
    lb.set(`${pr.q === 9 ? "Зах (хот)" : pr.q < 0 ? "Ашиглагдахгүй" : USES[pr.q].s} · ${nf(pr.d, 0)} км`);
    bnd = []; let prev = null; for (let s = 0; s <= 200; s++) { const ii = Math.round(AC + Math.sin(a) * s * 1000 / ACELL), jj = Math.round(AC - Math.cos(a) * s * 1000 / ACELL);
      if (ii < 0 || jj < 0 || ii >= AN || jj >= AN) break; const q = cls[jj * AN + ii]; if (q === 9) continue; if (prev !== null && q !== prev) bnd.push([s, prev, q]); prev = q; }
  }
  const gbR = () => bnd.find((b) => b[1] === 2 && b[2] === 3), outer = () => { const b = bnd.filter((q) => q[2] < 0 && q[1] >= 0).pop(); return b ? b[0] : NaN; };
  const dStar = () => { const g = USES[2], r = USES[3], a = coefA(g) - coefA(r), b = coefB(g) - coefB(r); return b > 0 && a > 0 ? a / b : NaN; };
  function plot() { USES.forEach((u, q) => { const a = coefA(u), b = coefB(u), pts = []; for (let d = 0; d <= 200; d += 5) { const v = a - b * d; if (v < 0) { if (pts.length) pts.push([+(a / b).toFixed(2), 0]); break;
    } pts.push([d, +v.toFixed(1)]); }
    X.plotSet(q, pts.length ? pts : [[0, 0]]); }); }
  function draw() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, fs = SM ? 24 : 20; bg(c, W, H);
    T1(c, "Газрын түрээс R = Y(p − c) − Y·f·d (жигд тал, усан замгүй)", 16, 22, fs * 0.95, "#0f172a", "left", 800, W - 32);
    rowsT(c, 16, 44, [["Ашиглалт", 210], ["Y", 60], ["p", 60], ["c", 54], ["f", 70], ["A=Y(p−c)", 110], ["B=Yf", 84], ["d₀, км", 84]],
      USES.map((u) => ({ v: [u.s, nf(u.Y, 1), nf(price(u), 0), nf(u.c, 0), nf(u.f * fx(), 2), nf(coefA(u), 0), nf(coefB(u), 2), nf(coefA(u) / coefB(u), 0)], col: "#1e293b" })), fs, fs * 1.55);
    // түрээсийн шугам ба бүрхүүл
    const x0 = 40, y0 = 44 + fs * 1.55 * 5 + 18, w = W - 80, h = H - y0 - 70, mx = Math.max(...USES.map(coefA)) * 1.05, xs = (d) => x0 + d / 200 * w, ys = (v) => y0 + h - v / mx * h;
    box(c, x0, y0, w, h, "#ffffff", "#94a3b8");
    for (let d = 0; d < 200; d += 2) { let b = -1, bv = 0; USES.forEach((u, q) => { const v = coefA(u) - coefB(u) * (d + 1); if (v > bv) { bv = v; b = q; } }); if (b >= 0) box(c, xs(d), ys(bv), w / 100 + 0.6, y0 +
      h - ys(bv), USES[b].col + "55"); }
    USES.forEach((u) => { c.strokeStyle = u.col; c.lineWidth = 3; c.beginPath(); c.moveTo(xs(0), ys(coefA(u))); const d0 = Math.min(200, coefA(u) / coefB(u)); c.lineTo(xs(d0), ys(coefA(u) - coefB(u) * d0)); c.stroke();
      });
    for (let d = 0; d <= 200; d += 50) T1(c, d + " км", xs(d), y0 + h + 14, fs * 0.65, "#475569", "center", 600);
    const ds = dStar(); if (ds > 0 && ds < 200) { c.setLineDash([6, 4]); c.strokeStyle = "#0f172a"; c.beginPath(); c.moveTo(xs(ds), y0); c.lineTo(xs(ds), y0 + h); c.stroke(); c.setLineDash([]); }
    T1(c, "Түрээс, $/га ↑", x0 + 6, y0 + 14, fs * 0.65, "#475569", "left", 700);
    USES.forEach((u, q) => { box(c, 16 + q * 200, H - 40, 16, 16, u.col); T1(c, `${u.s} ${nf(area[q], 1)} %`, 38 + q * 200, H - 32, fs * 0.62, "#0f172a", "left", 700, 160); });
    T1(c, `Ашиглагдахгүй ${nf(area[4], 1)} % · ${NOTE}`, 16, H - 12, fs * 0.58, "#64748b", "left", 600, W - 32); bd.dirty();
  }
  function rec() {
    const b = gbR(), o = outer(), q = [P.nat, +fx().toFixed(2), +P.pg, +P.pv, P.river ? 1 : 0, b ? b[0] : -1, Number.isFinite(o) ? o : -1].concat(area.slice(0, 4).map((v) => +v.toFixed(1)));
    st.log.push(q); if (st.log.length > 40) st.log.shift();
    X.row([NATN[P.nat], nf(fx(), 1) + "×", nf(+P.pg, 0), nf(+P.pv, 0), P.river ? "тийм" : "үгүй", b ? nf(b[0], 0) : "—", Number.isFinite(o) ? nf(o, 0) : "—", area.slice(0, 4).map((v) => nf(v, 0)).join(" / ")]);
    X.note(`Бүртгэв: тээвэр ${nf(fx(), 1)}× — гадна хил ${Number.isFinite(o) ? nf(o, 0) + " км" : "—"}`); X.step(2);
  }
  function gchk() {
    const ds = dStar(); if (!Number.isFinite(ds)) { X.note("Одоогийн үнээр үр тариа мал аж ахуйгаас ашигтай бүс үүсэхгүй байна — үнийг өөрчилнө үү", true); return; }
    const good = Math.abs(+P.gb - ds) <= 4; st.gc.push([+ds.toFixed(1), +P.gb, good ? 1 : 0]); if (st.gc.length > 20) st.gc.shift();
    X.note(good ? `Зөв: d* = (A₃ − A₄)/(B₃ − B₄) = ${nf(ds, 1)} км` : `Зөрүүтэй: таных ${nf(+P.gb, 0)} км, загвар ${nf(ds, 1)} км (A, B-г самбараас ав)`, !good); X.step(4);
  }
  function score() {
    const Lg = st.log, f3 = uniq(Lg.map((r) => r[1])).length, p2 = uniq(Lg.map((r) => r[2])).length, rv = uniq(Lg.map((r) => r[4])).length, nt = uniq(Lg.map((r) => r[0])).length, g1 = st.gc.some((r) => r[2]);
    const c1 = f3 >= 3, c2 = p2 >= 2, c3 = rv >= 2, c4 = nt >= 2, c5 = g1, sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    const fr = Lg.filter((r) => r[6] > 0).sort((a, b) => a[1] - b[1]), lo = fr[0], hi = fr[fr.length - 1];
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${f3} тээврийн тарифаар бүртгэсэн (≥ 3, 20)${lo && hi && lo[1] !== hi[1] ? `: ${nf(lo[1], 1)}× → гадна хил ${nf(lo[6], 0)} км, ${nf(hi[1], 1)}× → ${nf(hi[6],
      0)} км (тариф буурахад бүсүүд тэлнэ)` : ""}<br>` +
      `${ok(c2)} Үр тарианы ${p2} үнээр (≥ 2, 20)<br>${ok(c3)} Усан замтай ба усан замгүй харьцуулсан (20) — бүсүүд голын дагуу сунана<br>${ok(c4)} ${nt} байгалийн нөхцөлөөр (≥ 2, 20)<br>` +
      `${ok(c5)} Үр тариа / мал аж ахуйн хилийг ±4 км нарийвчлалтай тооцоолсон (20)${st.gc.length ? `: сүүлийн оролдлого ${nf(st.gc[st.gc.length - 1][1], 0)} км, загвар ${nf(st.gc[st.gc.length - 1][0], 1)} км` :
        ""}<br>` +
      `Лавлах: фон Тюнен (1826) — зах руу ойр эрчимжсэн (ногоо, сүү), дараа нь ой (түлээ хүнд, тээвэр үнэтэй), үр тариа, хамгийн гадна` +
      ` бэлчээрийн мал аж ахуй; хил d* = (A<sub>i</sub> − A<sub>j</sub>)/(B<sub>i</sub> − B<sub>j</sub>).`);
    X.step(5);
  }
  return {
    title: "Хөдөө аж ахуйн газарзүй: фон Тюнений бүсчлэл",
    goal: "Тусгаарлагдсан мужид зах зээл (хот) хүртэлх <b>зай</b>, <b>тээврийн зардал</b>, үнээс хамаарсан <b>газрын түрээс</b>-ийг газар ашиглалт бүрээр тооцож, " +
      "газар ашиглалтын <b>бүс</b> хэрхэн үүсэхийг 3D гадарга дээр харах; тариф, үнэ, усан зам, хөрс, хуурайшлын хязгаарын нөлөөг хэмжиж, бүсийн хилийг өөрөө тооцоолох.",
    kit: ["Тусгаарлагдсан муж 400 × 400 км (129 × 129 нүд, seed)", "Түрээсийн тооцоо 4 ашиглалтаар", "Тээврийн зай — Дийкстрагийн арга (усан зам 1/3 зардал)",
      "3D: хот, ой, үр тариа, мал, хүлэмж", "Самбар: түрээсийн шугам (bid-rent)"],
    theory: "<b>Байршлын түрээс</b> (фон Тюнен, 1826): R = Y(p − c) − Y·f·d, Y — 1 га-гийн ургац, p — зах дээрх үнэ, c — үйлдвэрлэлийн зардал, f — тээврийн тариф, d — зах хүртэлх зай. " +
      "Шулуун R = A − B·d: A = Y(p − c), B = Y·f. Нүд бүрт хамгийн их R > 0 өгөх ашиглалт ялна → хот тойрон цагираг бүсүүд.<br>" +
      "<b>Хоёр ашиглалтын хил:</b> A<sub>i</sub> − B<sub>i</sub>d = A<sub>j</sub> − B<sub>j</sub>d → d* = (A<sub>i</sub> − A<sub>j</sub>)/(B<sub>i</sub> − B<sub>j</sub>). Ашиглалтын гадна хил d₀ = A/B.<br>" +
      "<b>Өөрчлөлт:</b> усан зам (тариф ≈ 1/3) — бүс голын дагуу сунана; хөрсний үржил шим Y-г өөрчилнө; хуурай нутагт газар тариалан боломжгүй (хур ≈ 250 мм-ээс бага) — " +
      "мал аж ахуй давамгайлна (Монголын бэлчээрийн мал аж ахуйн байршлын нэг шалтгаан). Тоо — сургалтын утга.",
    safety: "Компьютерийн ажил. Загвар нь хялбарчилсан: нэг зах, жигд тал, ижил технологи гэж үзнэ. Бодит газар ашиглалтад зам, бодлого, өмчлөл, уур амьсгал нөлөөлнө.",
    steps: ["Жигд талд бүсүүдийг харж, самбарын хүснэгтээс A, B, d₀-ийг уншина.", "Гадарга дээр дарж (эсвэл зай, азимутаар) цэгийн түрээсийг хэмжинэ.",
      "Тээврийн тарифыг 3 утгаар, үр тарианы үнийг 2 утгаар өөрчилж «Бүсийн хилийг бүртгэх».", "Усан зам ба байгалийн нөхцөлийг (хөрс, хуурайшил) асааж харьцуулна.",
      "Үр тариа/мал аж ахуйн хилийг томьёогоор тооцоолж «Тооцоог шалгах».", "«Дүгнэлт» — оноо ба лавлах."],
    params: [
      { k: "nat", n: "Байгалийн нөхцөл", opts: [["iso", "Тусгаарлагдсан муж (жигд тал)"], ["soil", "Хөрсний үржил шим ялгаатай (seed)"], ["dry", "Хуурайшлын хязгаар (баруун тийш)"]], v: "iso" },
      { k: "fx", n: "Тээврийн тарифын коэффициент", u: "×", min: 0.4, max: 2, step: 0.1, v: 1 },
      { k: "pg", n: "Үр тарианы үнэ", u: "$/т", min: 70, max: 200, step: 5, v: 110 },
      { k: "pv", n: "Ногоо, сүүний үнэ", u: "$/т", min: 40, max: 100, step: 2, v: 60 },
      { k: "river", n: "Усан зам (тариф 1/3)", bool: true, v: false },
      { k: "d", n: "Хэмжих цэг: хотоос зай", u: "км", min: 0, max: 200, step: 1, v: 40 },
      { k: "az", n: "Хэмжих цэг: азимут", u: "°", min: 0, max: 355, step: 5, v: 90 },
      { k: "gb", n: "Таны тооцоо: үр тариа / мал аж ахуйн хил", u: "км", min: 0, max: 200, step: 1, v: 100 },
    ],
    actions: [{ k: "rec", n: "Бүсийн хилийг бүртгэх", icon: "rec", pri: true }, { k: "gchk", n: "Тооцоог шалгах", icon: "check" }, { k: "new", n: "Шинэ газар (seed)", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хот хүртэлх зай, км", y: "Түрээс, $/га", type: "line", xr: [0, 200], series: USES.map((u) => ({ n: u.s, c: u.col === "#facc15" ? "#ca8a04" : u.col })) },
    cols: ["Нөхцөл", "Тариф", "Үр тариа, $/т", "Ногоо, $/т", "Усан зам", "Үр тариа/мал хил, км", "Гадна хил, км", "Талбай 1/2/3/4, %"],
    view: K.view({ w: 16.6, h: 7.4, target: [0.55, 1.2, 0.2], dir: [0, 0.62, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.gc = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "d" || k === "az") { probe(); draw(); X.step(1); return; } if (k === "gb") return;
      compute(); X.step(k === "river" || k === "nat" ? 3 : 2);
    },
    onAction(k) {
      if (k === "rec") rec(); else if (k === "gchk") gchk();
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed)"); }
      else if (k === "chk") score();
    },
    read: () => { const b = gbR(), o = outer(); return [["Цэгийн ашиглалт", !pr ? "—" : pr.q === 9 ? "зах (хот)" : pr.q < 0 ? "ашиглагдахгүй" : USES[pr.q].s],
      ["Тээврийн зай (жинхэнэ)", nf(pr?.d, 0), "км"], ["Хамгийн их түрээс", nf(pr ? Math.max(0, ...pr.r) : NaN, 0), "$/га"], ["Үр тариа/мал хил (азимутаар)", b ? nf(b[0], 0) : "—", "км"],
      ["Гадна хил (азимутаар)", nf(o, 0), "км"], ["Онолын хил d*", nf(dStar(), 1), "км"], ["Үр тарианы талбай", nf(area[2], 1), "%"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, gc: st.gc }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 11).map((r) => [oneOf(r[0], NATS, "iso"), num(r[1], 0.4, 2, 1), num(r[2], 70, 200, 110),
        num(r[3], 40, 100, 60), r[4] ? 1 : 0, num(r[5], -1, 300, -1), num(r[6], -1, 300, -1), num(r[7], 0, 100, 0), num(r[8], 0, 100, 0), num(r[9], 0, 100, 0), num(r[10], 0, 100, 0)]);
      st.gc = (Array.isArray(s.gc) ? s.gc.slice(-20) : []).filter((r) => Array.isArray(r) && r.length >= 3).map((r) => [num(r[0], 0, 1e4, 0), num(r[1], 0, 200, 0), r[2] ? 1 : 0]);
      if (sd !== st.seed || !A) { st.seed = sd; build(); } else compute();
    },
    dispose() {},
  };
};

/* ======================= crop — тариалангийн бүсчлэл (Монгол) ======================= */
// таримлын шаардлага: ≥ 10 °C-ийн нийлбэр g0 (доод) … g1 (хангалттай), 5–8-р сарын хур p0 … p1 мм, хөрсний үнэлгээ ≥ s0, өндөр ≤ zMax м — СУРГАЛТЫН утга
// (хурын босгыг D.MN.climate-ийн загварын хуртай уялдуулсан: өндрийн засвар нь хөндийн хурыг бага гаргадаг)
const CROPS = {
  wheat: { n: "Хаврын улаан буудай", s: "Улаан буудай", g0: 1400, g1: 1800, p0: 105, p1: 190, s0: 0.45, zMax: 2000, Ym: 2.6, ref: "1.2–1.8 т/га", col: "#ca8a04" },
  potato: { n: "Төмс", s: "Төмс", g0: 1100, g1: 1500, p0: 115, p1: 205, s0: 0.4, zMax: 2300, Ym: 22, ref: "14–18 т/га", col: "#a16207" },
  veg: { n: "Хүнсний ногоо (байцаа, лууван)", s: "Хүнсний ногоо", g0: 1600, g1: 2100, p0: 140, p1: 240, s0: 0.55, zMax: 1800, Ym: 25, ref: "15–25 т/га", col: "#16a34a" },
};
const CK = Object.keys(CROPS), ZSOIL = [0.8, 0.5, 0.15, 1.0, 0.55, 0.25];   // ZK дарааллаар: хээр, хуурай хээр, цөл, ойт хээр, тайга, өндөр уул
const ZSN = ["хүрэн хөрс (хээр)", "цайвар хүрэн (хуурай хээр)", "говийн бор (цөл)", "хар шороо (ойт хээр)", "ойн саарал, цэвдэг (тайга)", "уулын нугын (өндөр уул)"];
const SCLS = [[0.25, "Тохиромжгүй", "#d6d3d1"], [0.5, "Хязгаарлагдмал", "#fde68a"], [0.75, "Дунд зэрэг", "#a3e635"], [9, "Тохиромжтой", "#15803d"]];
const sclsOf = (s) => SCLS.findIndex((q) => s < q[0]), LIMN = ["дулаан (GDD)", "хур тунадас", "хөрс", "өндөр"], LIMC = ["#ef4444", "#3b82f6", "#a16207", "#7c3aed"];
const SITES = ["Дархан", "Сүхбаатар", "Булган", "Зуунмод", "Улаанбаатар", "Мөрөн", "Ховд", "Улаангом", "Баянхонгор", "Арвайхээр", "Даланзадгад", "Сайншанд", "Чойбалсан", "Баруун-Урт", "Улиастай"];
function suit(cr, g10, ps, so, z, irr) {
  const f = [clamp((g10 - cr.g0) / (cr.g1 - cr.g0), 0, 1), irr ? 1 : clamp((ps - cr.p0) / (cr.p1 - cr.p0), 0, 1), clamp((so - cr.s0) / (0.85 - cr.s0), 0, 1), z <= cr.zMax ? 1 : clamp(1 - (z - cr.zMax) / 400, 0, 1)];
  let li = 0; f.forEach((v, q) => { if (v < f[li]) li = q; }); return { f, s: f[li], li };
}
M.crop = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, MN = D.MN, C = mclim(D), cvs = mkCv(), st = { seed: seed0(), pick: null, log: [], sims: [], nsim: 0 };
  const SK = SITES.filter((n) => MN.cities.some((c) => c.name === n)), SAT = (k) => MN.cities.find((c) => c.name === k).at;
  let site = null, sim = null, area = 0, GG = null;
  const S = mnStage(X, K, G, D, { size: 9.6, at: [-2.6, 0, 0.6], tag: "Монгол орны рельеф (бүдүүвч) — дарж тариалах цэг сонгоно", pick: (lon, lat) => {
    st.pick = [+lon.toFixed(2), +lat.toFixed(2)]; if (P.site !== "p") X.setParam("site", "p"); analyze(); X.step(1); } });
  const bd = G.board(1024, 640, { w: 5.5, at: [5.05, 0, -0.9], tilt: -0.22, title: "Тариалангийн цэгийн шинжилгээ" }), mk = S.T.mark(0, 0, "#dc2626", 1);
  const lb = K.label("", [0, 0, 0], { cls: "hot" }), FLD = G.trees(36, { kind: "grass", scale: 0.5 }); X.add(mkMet(K), 1.9, 0, 2.7, -0.3);
  const crop = () => CROPS[P.crop] || CROPS.wheat, irr = () => !!P.irr, dT = () => +P.dT;
  function grids() { // нүд бүрийн GDD10, 5–8-р сарын хур, тохиромж (параметр өөрчлөгдөхөд)
    const N = C.N, cr = crop(); GG = { g: new Float32Array(N), p: new Float32Array(N), s: new Float32Array(N), li: new Int8Array(N) }; area = 0;
    for (let k = 0; k < N; k++) { if (!C.inm[k]) continue; const t12 = Array.from(C.t.subarray(k * 12, k * 12 + 12)), g = gdd(t12, 10, dT()).s, ps = C.p[k * 12 + 4] + C.p[k * 12 + 5] + C.p[k * 12 + 6] + C.p[k * 12 +
      7];
      const q = suit(cr, g, ps, ZSOIL[C.zone[k]], C.z[k], irr()); GG.g[k] = g; GG.p[k] = ps; GG.s[k] = q.s; GG.li[k] = q.s >= 0.75 ? -1 : q.li; if (q.s >= 0.75) area += C.ar[k]; }
  }
  function paint() {
    const v = P.lay, ZC = ["#d9c27e", "#e6d39a", "#efe2bd", "#5b4636", "#8a9a7b", "#b8b0a2"];
    S.paint((c, M) => cgPaint(c, M, C, (k) => v === "gdd" ? cmap("temp", clamp(GG.g[k] / 3000, 0, 1)) : v === "prec" ? cmap("prec", clamp(GG.p[k] / 400, 0, 1)) : v === "soil" ? h2r(ZC[C.zone[k]])
      : v === "lim" ? h2r(GG.li[k] < 0 ? "#16a34a" : LIMC[GG.li[k]]) : h2r(SCLS[sclsOf(GG.s[k])][2]), cvs),
    { rivers: true, top: (c, M) => { for (const n of SK) { const a = SAT(n); M.pt(a, 5 * S.k, "#0f172a", "#ffffff"); M.text(a, n, { size: 15 * S.k, dy: -13 * S.k }); } } });
  }
  function analyze() {
    const at = P.site === "p" && st.pick ? st.pick : SAT(oneOf(P.site, SK, "Дархан")), y = cyr(D, at[0], at[1]), zn = MN.zoneAt(at[0], at[1]), zi = zn ? Math.max(0, ZK.indexOf(zn.k)) : 0;
    const gd = gdd(y.t, 10, dT()), ps = y.p[4] + y.p[5] + y.p[6] + y.p[7], so = ZSOIL[zi], q = suit(crop(), gd.s, ps, so, y.z, irr());
    site = { name: P.site === "p" && st.pick ? `Цэг ${nf(at[1], 2)}° х.ө., ${nf(at[0], 2)}° з.у.` : P.site, at, t: y.t, p: y.p, z: y.z, g: gd.s, n: gd.n, ps, pY: sum(y.p), so, zi, q }; sim = null;
    const [i, j] = S.ij(at[0], at[1]); S.T.place(mk, i, j); const v = S.T.c2w(i, j, 0.6); lb.at([v.x, v.y, v.z]); lb.set(`${crop().s}: ${SCLS[sclsOf(q.s)][1]} (S = ${nf(q.s, 2)})`);
    for (let n = 0; n < 36; n++) { const a = (n % 6 - 2.5) * 0.06, b = (Math.floor(n / 6) - 2.5) * 0.06, w = S.T.c2w(i, j, 0); if (q.s < 0.25) FLD.hide(n); else FLD.set(n, w.x + 0.35 + a, w.y, w.z + 0.25 + b, 0.4 +
      0.6 * q.s, q.s - 0.5); }
    X.bars([["GDD", +(q.f[0] * 100).toFixed(0), LIMC[0]], ["Хур", +(q.f[1] * 100).toFixed(0), LIMC[1]], ["Хөрс", +(q.f[2] * 100).toFixed(0), LIMC[2]], ["Өндөр", +(q.f[3] * 100).toFixed(0), LIMC[3]],
      ["S", +(q.s * 100).toFixed(0), "#0f172a"]]); draw();
  }
  function simulate() {
    const R = R2(st.seed, ++st.nsim), cr = crop(), ys = [];
    for (let y = 0; y < 10; y++) { const tA = R.g() * 1.0, pA = clamp(1 + R.g() * 0.28, 0.3, 1.9), fr = R() < 0.08 ? 0.6 : 1, g = gdd(site.t, 10, dT() + tA).s;
      const q = suit(cr, g, site.ps * pA, site.so, site.z, irr()); ys.push(+(cr.Ym * q.s ** 0.8 * fr).toFixed(2)); }
    const m = mean(ys), sd = ST.sd(ys), cv = m > 0 ? sd / m * 100 : NaN; sim = { ys, m, cv };
    st.sims.push([P.crop, irr() ? 1 : 0, +m.toFixed(2), Number.isFinite(cv) ? +cv.toFixed(1) : -1, +dT()]); if (st.sims.length > 20) st.sims.shift();
    X.bars(ys.map((v, q) => [String(q + 1), v, cr.col])); draw(); X.note(`10 жилийн дундаж ургац ${nf(m, 2)} т/га, хэлбэлзэл CV = ${nf(cv, 0)} %`); X.step(3);
  }
  function draw() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, fs = SM ? 24 : 20, s = site, cr = crop(); bg(c, W, H);
    T1(c, `${s.name} — ${cr.n}`, 16, 22, fs * 1.05, "#0f172a", "left", 800, W - 32);
    T1(c, `Өндөр ${nf(s.z, 0)} м · жилийн хур ${nf(s.pY, 0)} мм · ${ZSN[s.zi]}${irr() ? " · усалгаатай" : ""}${dT() ? ` · дулаарал +${nf(dT(), 1)} °C` : ""}`, 16, 50, fs * 0.72, "#475569", "left", 600, W - 32);
    // өдрийн T ба 10 °C-ийн босго, сарын хур
    const x0 = 46, y0 = 70, w = 470, h = 300, tmin = -35, tmax = 30, ys = (t) => y0 + h - (t - tmin) / (tmax - tmin) * h, xs = (d) => x0 + d / 365 * w; box(c, x0, y0, w, h, "#ffffff", "#94a3b8");
    const pm = Math.max(60, ...s.p); s.p.forEach((p, m) => box(c, xs(MID[m] - 12), y0 + h - p / pm * h * 0.45, w / 12 - 8, p / pm * h * 0.45, "rgba(59,130,246,.35)"));
    const td = (d) => { let m = 11; while (m > 0 && MID[m] > d) m--; let a = m, b = (m + 1) % 12, da = MID[a], db = b ? MID[b] : MID[0] + 365; if (d < MID[0]) { a = 11; b = 0; da = MID[11] - 365; db = MID[0]; }
      return lerp(s.t[a], s.t[b], (d - da) / (db - da)) + dT(); };
    for (let d = 0; d < 365; d += 2) { const t = td(d); if (t >= 10) box(c, xs(d), ys(t), w / 182 + 0.5, ys(10) - ys(t), "rgba(239,68,68,.35)"); }
    c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.beginPath(); for (let d = 0; d < 365; d += 3) (d ? c.lineTo(xs(d), ys(td(d))) : c.moveTo(xs(d), ys(td(d)))); c.stroke();
    c.setLineDash([6, 4]); c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, ys(10)); c.lineTo(x0 + w, ys(10)); c.stroke(); c.setLineDash([]);
    for (const t of [-30, -20, -10, 0, 10, 20, 30]) T1(c, t, x0 - 6, ys(t), fs * 0.55, "#b91c1c", "right", 600);
    for (let m = 0; m < 12; m += 2) T1(c, `${m + 1}-р сар`, xs(MID[m]), y0 + h + 13, fs * 0.55, "#475569", "center", 600);
    T1(c, `Σt≥10 °C = ${nf(s.g, 0)} °C · ${s.n} хоног · 5–8-р сарын хур ${nf(s.ps, 0)} мм`, x0, y0 + h + 40, fs * 0.75, "#0f172a", "left", 800, w);
    // хүчин зүйлийн хүснэгт
    const X0 = 540, cw = W - X0 - 16, rh = fs * 1.7, q = s.q;
    rowsT(c, X0, 70, [["Хүчин зүйл", 150], ["Утга", 110], ["Шаардлага", cw - 330], ["Оноо", 70]], [
      { v: ["GDD ≥ 10 °C", nf(s.g, 0), `${cr.g0}–${cr.g1}`, nf(q.f[0], 2)], bg: q.li === 0 ? "#fee2e2" : null }, { v: ["Хур 5–8 сар", nf(s.ps, 0) + " мм", irr() ? "усалгаатай" : `${cr.p0}–${cr.p1} мм`, nf(q.f[1], 2)],
        bg: q.li === 1 ? "#dbeafe" : null },
      { v: ["Хөрс", nf(s.so, 2), `≥ ${cr.s0}`, nf(q.f[2], 2)], bg: q.li === 2 ? "#fef3c7" : null }, { v: ["Өндөр", nf(s.z, 0) + " м", `≤ ${cr.zMax} м`, nf(q.f[3], 2)], bg: q.li === 3 ? "#ede9fe" : null }], fs, rh);
    const yS = 70 + rh * 5 + 14, k = sclsOf(q.s); box(c, X0, yS, cw, rh * 1.3, SCLS[k][2]); T1(c, `S = min(…) = ${nf(q.s, 2)} → ${SCLS[k][1]}`, X0 + 10, yS + rh * 0.65, fs * 0.9, k >= 2 ? "#ffffff" : "#0f172a", "left",
      800, cw - 20);
    T1(c, q.s >= 0.75 ? "Хязгаарлагч хүчин зүйлгүй" : `Хязгаарлагч: ${LIMN[q.li]}`, X0, yS + rh * 1.9, fs * 0.8, "#0f172a", "left", 700, cw);
    T1(c, sim ? `10 жил: дундаж ${nf(sim.m, 2)} т/га, CV ${nf(sim.cv, 0)} % (потенциал ${cr.Ym} т/га)` : "«Ургацын симуляц» — 10 жилийн цаг агаарын хэлбэлзэл (seed)", X0, yS + rh * 2.7, fs * 0.72, "#334155", "left",
      700, cw);
    T1(c, `Тохиромжтой талбай (загвар): ${nf(area / 1000, 1)} мян. км² · Монголын дундаж: ${cr.ref}`, X0, yS + rh * 3.5, fs * 0.68, "#475569", "left", 600, cw);
    T1(c, `Уур амьсгал — D.MN.climate (станцын IDW, ойролцоо) · ${NOTE}`, 16, H - 14, fs * 0.58, "#64748b", "left", 600, W - 32); bd.dirty();
  }
  function rec() {
    const s = site, q = s.q, key = P.site === "p" ? `p${nf(s.at[0], 1)},${nf(s.at[1], 1)}` : P.site;
    st.log.push([key.slice(0, 24), P.crop, +q.s.toFixed(3), irr() ? 1 : 0, +dT()]); if (st.log.length > 40) st.log.shift();
    X.row([s.name, crop().s, nf(s.g, 0), s.n, nf(s.ps, 0), nf(s.so, 2), nf(q.s, 2), SCLS[sclsOf(q.s)][1], q.s >= 0.75 ? "—" : LIMN[q.li], irr() ? "тийм" : "үгүй", "+" + nf(dT(), 1)]);
    X.note(`Бүртгэв: ${s.name} — ${crop().s}, S = ${nf(q.s, 2)}`); X.step(2);
  }
  function score() {
    const Lg = st.log, ns = uniq(Lg.map((r) => r[0])).length, nc = uniq(Lg.map((r) => r[1])).length, hi = Lg.some((r) => r[2] >= 0.75), lo = Lg.some((r) => r[2] < 0.25);
    const sv = uniq(st.sims.map((r) => r[0] + r[1] + "|" + r[4])).length, cmp = uniq(Lg.map((r) => r[3])).length >= 2 || uniq(Lg.map((r) => r[4])).length >= 2;
    const c1 = ns >= 5, c2 = nc >= 3, c3 = hi && lo, c4 = sv >= 2, c5 = cmp, sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    const ls = st.sims.slice(-3).map((r) => `${CROPS[r[0]].s}${r[1] ? " (усалгаа)" : ""}: ${nf(r[2], 2)} т/га, CV ${r[3] >= 0 ? nf(r[3], 0) : "—"} %`).join("; ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${ns} цэг шинжилсэн (≥ 5, 20)<br>${ok(c2)} ${nc} таримал (3, 20)<br>${ok(c3)} Тохиромжтой (S ≥ 0.75) ба тохиромжгүй (S < 0.25) цэг хоёуланг бүртгэсэн (20)<br>` +
      `${ok(c4)} ${sv} өөр нөхцөлд ургацын симуляц (≥ 2, 20)${ls ? ": " + ls : ""}<br>${ok(c5)} Усалгаа эсвэл дулаарлын хувилбарын нөлөөг харьцуулсан (20)<br>` +
      `Лавлах (ойролцоо): Монголын тариалангийн гол бүс — Сэлэнгэ, Төв, Булган, Дархан-Уул (Σt≥10 ≈ 1 600–2 000 °C, 5–8-р сарын хур 200–300 мм, хар шороо, хүрэн хөрс); ` +
      `улаан буудайн дундаж ургац 1.2–1.8 т/га, төмс 14–18 т/га; Говьд дулаан хангалттай ч хур хязгаарлагч — усалгаатай ногоо тариална.`);
    X.step(5);
  }
  return {
    title: "Газар тариалангийн бүсчлэл: дулаан, чийг, хөрс, ургац",
    goal: "Монгол орны уур амьсгалын тороос <b>≥ 10 °C идэвхтэй температурын нийлбэр</b>, <b>5–8-р сарын хур тунадас</b>, <b>хөрс</b>, өндрийг тооцож улаан буудай, төмс, хүнсний " +
      "ногооны <b>тохиромжтой бүс</b>-ийг тогтоох; хязгаарлагч хүчин зүйлийг тодорхойлж, усалгаа ба дулаарлын нөлөөг харьцуулах; сонгосон цэгт 10 жилийн <b>ургацын симуляц</b> хийх.",
    kit: ["Монголын рельеф (D.MN.dem) ба уур амьсгалын тор 64 × 32", "3 таримлын шаардлага (сургалтын)", "Хөрсний үнэлгээ байгалийн бүсээр", "Цаг уурын хашлага, хур хэмжигч", "Ургацын симуляц (seed)"],
    theory: "<b>Идэвхтэй температурын нийлбэр</b> Σt≥10 = өдрийн дундаж ≥ 10 °C байх өдрүүдийн T-ийн нийлбэр (сарын дунджаас өдөр бүрт шугаман интерполяцлав) — ургамлын дулааны хангамж; " +
      "Монголд 1 000 (уулархаг) – 3 000 °C (Говь).<br><b>Тохиромжийн индекс</b> (Либихийн хамгийн бага хуулиар): S = min(f<sub>GDD</sub>, f<sub>хур</sub>, f<sub>хөрс</sub>, f<sub>өндөр</sub>), " +
      "f = (x − доод)/(хангалттай − доод) ∈ [0, 1]; хамгийн бага f — <b>хязгаарлагч хүчин зүйл</b>. Анги: < 0.25 тохиромжгүй, 0.25–0.5 хязгаарлагдмал, 0.5–0.75 дунд, ≥ 0.75 тохиромжтой.<br>" +
      "<b>Ургац</b> = Y<sub>потенциал</sub>·S<sup>0.8</sup>·(эрт хяруу 0.6); жил бүрийн T ± 1 °C, хур ± 28 % (seed). Шаардлага, ургацын утга — сургалтын, ойролцоо.",
    safety: "Компьютерийн ажил. Уур амьсгал нь станцын нормын интерполяц (бүдүүвч); хөрсийг байгалийн бүсээр ерөнхийлсөн. Тариалангийн газар сонгоход хөрсний шинжилгээ, " +
      "налуу, салхины элэгдэл, усны эх үүсвэрийг газар дээр нь шалгана; хээрийн ажилд хяруу, аянга, хүчтэй салхинаас болгоомжил.",
    steps: ["Таримал сонгож тохиромжийн зураглалыг харна; давхаргыг (GDD, хур, хөрс, хязгаарлагч) сольж харьцуулна.", "Хот сонгох эсвэл гадарга дээр дарж цэгийн шинжилгээг уншина.",
      "5-аас олон цэгийг 3 таримлаар «Цэгийг бүртгэх».", "«Ургацын симуляц» — 10 жилийн ургац, хэлбэлзэл (≥ 2 нөхцөлд).", "Усалгаа, дулаарлын хувилбарыг асааж бүсийн шилжилтийг харна.",
      "«Дүгнэлт» — оноо ба лавлах."],
    params: [
      { k: "crop", n: "Таримал", opts: CK.map((k) => [k, CROPS[k].n]), v: "wheat" },
      { k: "lay", n: "Зураглал", opts: [["suit", "Тохиромжийн анги"], ["gdd", "Σt ≥ 10 °C"], ["prec", "5–8-р сарын хур"], ["soil", "Хөрс (байгалийн бүс)"], ["lim", "Хязгаарлагч хүчин зүйл"]], v: "suit" },
      { k: "site", n: "Цэг", opts: SITES.map((n) => [n, n]).concat([["p", "Гадарга дээр дарсан цэг"]]), v: "Дархан" },
      { k: "irr", n: "Усалгаа", bool: true, v: false },
      { k: "dT", n: "Дулаарлын хувилбар", u: "°C", min: 0, max: 3, step: 0.5, v: 0 },
    ],
    actions: [{ k: "rec", n: "Цэгийг бүртгэх", icon: "rec", pri: true }, { k: "sim", n: "Ургацын симуляц (10 жил)", icon: "play" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хүчин зүйл / жил", y: "Оноо, % · ургац, т/га", type: "line", series: [] },
    cols: ["Цэг", "Таримал", "Σt≥10, °C", "Хоног", "Хур 5–8, мм", "Хөрс", "S", "Анги", "Хязгаарлагч", "Усалгаа", "Дулаарал"],
    view: K.view({ w: 15.8, h: 6.2, target: [0.2, 1.1, 0.2], dir: [0, 0.78, 1] }),
    reset() { st.seed = seed0(); st.pick = null; st.log = []; st.sims = []; st.nsim = 0; X.clearRows(); X.result(null); grids(); paint(); analyze(); },
    onParam(k) {
      if (k === "site") { if (P.site === "p" && !st.pick) X.note("Гадарга дээр дарж цэг сонгоно уу"); analyze(); X.step(1); return; }
      if (k === "lay") { paint(); X.step(0); return; } grids(); paint(); analyze(); X.step(k === "crop" ? 0 : 4);
    },
    onAction(k) { if (k === "rec") rec(); else if (k === "sim") simulate(); else if (k === "chk") score(); },
    read: () => [["Цэг", site?.name ?? "—"], ["Σt ≥ 10 °C", nf(site?.g, 0), "°C"], ["Ургалтын үе (≥ 10 °C)", nf(site?.n, 0), "хоног"], ["5–8-р сарын хур", nf(site?.ps, 0), "мм"],
      ["Тохиромж S", nf(site?.q.s, 2)], ["Хязгаарлагч", !site ? "—" : site.q.s >= 0.75 ? "байхгүй" : LIMN[site.q.li]], ["Дундаж ургац (симуляц)", sim ? nf(sim.m, 2) : "—", "т/га"],
      ["Тохиромжтой талбай", nf(area / 1000, 1), "мян. км²"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, pick: st.pick, log: st.log, sims: st.sims, nsim: st.nsim, sim: sim ? 1 : 0 }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.nsim = Math.round(num(s.nsim, 0, 1e6, 0));
      st.pick = Array.isArray(s.pick) && s.pick.length === 2 && D.MN.inside(+s.pick[0], +s.pick[1]) ? [num(s.pick[0], 80, 125, 105), num(s.pick[1], 40, 55, 47)] : null;
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 5).map((r) => [String(r[0]).slice(0, 24), oneOf(r[1], CK, "wheat"), num(r[2], 0, 1, 0), r[3] ? 1 : 0,
        num(r[4], 0, 3, 0)]);
      st.sims = (Array.isArray(s.sims) ? s.sims.slice(-20) : []).filter((r) => Array.isArray(r) && r.length >= 5).map((r) => [oneOf(r[0], CK, "wheat"), r[1] ? 1 : 0, num(r[2], 0, 100, 0), num(r[3], -1, 1e3, -1),
        num(r[4], 0, 3, 0)]);
      grids(); paint(); analyze(); if (s.sim && st.nsim > 0) { st.nsim--; st.sims.pop(); simulate(); }
    },
    dispose() {},
  };
};

/* ======================= stock — мал аж ахуйн газарзүй ======================= */
// аймгийн малын тоо, мян. толгой [тэмээ, адуу, үхэр, хонь, ямаа] — 2022 оны орчим, ОЙРОЛЦОО (сургалтын); бэлчээрийн эзлэх хувь — бүдүүвч
const STK = { arh: [1, 420, 620, 2300, 1900], bol: [6, 120, 150, 1100, 1000], bh: [50, 330, 200, 1800, 2400], bul: [3, 330, 300, 1500, 1000], ga: [70, 200, 100, 1200, 1700],
  gs: [3, 30, 15, 200, 150], dar: [1, 30, 40, 150, 100], dg: [55, 140, 50, 800, 900], dor: [4, 280, 200, 1700, 700], dun: [60, 240, 80, 1600, 1900], zav: [15, 330, 220, 2000, 1900],
  orh: [0.5, 25, 25, 120, 80], uvr: [40, 450, 250, 2300, 2700], omn: [160, 150, 40, 800, 1500], sb: [25, 380, 250, 2400, 1200], sel: [1, 150, 200, 900, 500], tov: [10, 600, 500, 2200, 1300],
  uvs: [20, 230, 200, 2000, 1600], hov: [30, 200, 150, 1600, 1900], hvs: [2, 450, 750, 2600, 2100], hen: [6, 450, 450, 2400, 1100], ub: [0.5, 40, 40, 150, 120] };
const PFR = { sel: 0.5, hvs: 0.6, bul: 0.7, hen: 0.7, dar: 0.6, orh: 0.5, ub: 0.3, arh: 0.8 };
const SUK = [5, 7, 6, 1, 0.9], SPN = ["Тэмээ", "Адуу", "Үхэр", "Хонь", "Ямаа"], SPC = ["#b45309", "#7c2d12", "#292524", "#f5f5f4", "#a8a29e"];
const SYS = { nomad: { n: "Нүүдлийн (4 улирал)", feed: 5, milk: 1, risk: "дунд (нүүдэл эрсдэлийг бууруулна)" }, semi: { n: "Бэлчээрийн суурин (2 бууц)", feed: 20, milk: 1.3, risk:
  "өндөр (суурингийн ойр бэлчээр доройтно)" },
  int: { n: "Эрчимжсэн (ферм, тэжээл)", feed: 80, milk: 3, risk: "бага (хашаа, тэжээлтэй), зардал өндөр" } };
const SEAS = ["Өвөлжөө", "Хаваржаа", "Зуслан", "Намаржаа"];
M.stock = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, MN = D.MN, C = mclim(D), cvs = mkCv(), AK = MN.aimag.map((a) => a.k), st = { seed: seed0(), yr: 0, hh: 1, hhok: [], log: [], syss: [], run: 0, t: 0 };
  let A = null, cur = null, route = null, routeL = null, fP = null, wS = null;
  const S = mnStage(X, K, G, D, { size: 9.6, at: [-2.6, 0, 0.6], tag: "Монгол орны рельеф — аймаг дээр дарж сонгоно", pick: (lon, lat) => { const a = MN.aimagAt(lon, lat); if (!a) return;
    X.setParam("aim", a.k); focus(); X.step(0); } });
  const bd = G.board(1024, 640, { w: 5.5, at: [5.05, 0, -0.9], tilt: -0.22, title: "Мал аж ахуй ба бэлчээр" });
  const ag = K.sculpt("geca-anim", (s) => s.box(0.5, 0.24, 0.2, 0, 0.18, 0, "#ffffff").box(0.16, 0.16, 0.14, 0.3, 0.3, 0, "#ffffff").box(0.05, 0.18, 0.16, -0.18, 0, 0, "#ffffff").box(0.05, 0.18, 0.16, 0.18, 0, 0,
    "#ffffff")).geometry;
  const NA = G.low ? 260 : 460, AN3 = K.inst(ag, NA, {}), herd = new T.Group(), HA = K.inst(ag, 8, { parent: herd }); X.g.add(herd);
  herd.add(K.sculpt("geca-ger", (s) => s.cyl(0.16, 0.16, 0.12, 0, 0, 0, "#f8fafc", { seg: 16 }).cone(0.18, 0.08, 0, 0.12, 0, "#e2e8f0", { seg: 16 }).box(0.05, 0.08, 0.02, 0, 0, 0.16, "#ea580c")));
  for (let n = 0; n < 8; n++) { HA.set(n, 0.22 + (n % 4) * 0.08, 0, -0.1 + Math.floor(n / 4) * 0.12, 0.13, 0.13, 0.13, n); HA.color(n, SPC[n % 5]); }
  const lb = K.label("", herd, { cls: "hot" });
  // аймаг бүрийн санамсаргүй цэгүүд (3D малын нягт) — нэг удаа
  const PTS = MN.aimag.map((a, q) => { const R = R2(11, q), poly = a.polys || [a.poly], bb = GK.bbox(poly[0]), out = [];
    for (let t = 0; t < 900 && out.length < 70; t++) { const lo = lerp(bb[0], bb[2], R()), la = lerp(bb[1], bb[3], R()); if (poly.some((pl) => pip([lo, la], pl)) && !(a.holes || []).some((h) => pip([lo, la],
      h))) out.push([lo, la]); } return out; });
  const suOf = (k) => STK[k].map((v, q) => v * SUK[q]);
  function year() { // жилийн хувилбар: зуны хурын коэф. ба өвлийн хүндрэл (0 = хэвийн жил)
    fP = new Float32Array(C.N).fill(1); wS = new Float32Array(C.N).fill(0.3); if (!st.yr) return;
    const R = R2(st.seed, 5, st.yr), nz = GK.noise(hash(st.seed, st.yr)), bias = R.g() * 0.15, wb = R.g() * 0.2;
    for (let k = 0; k < C.N; k++) { if (!C.inm[k]) continue; fP[k] = clamp(1 + 0.32 * nz.fbm(C.lon[k] / 6, C.lat[k] / 6, { oct: 3 }) + bias, 0.4, 1.5); wS[k] = clamp(0.45 + 0.5 * nz.fbm(C.lon[k] / 5 + 40, C.lat[k] / 5,
      { oct: 3 }) + wb, 0, 1); }
  }
  function calc() {
    const use = +P.use, need = +P.need; A = MN.aimag.map((a) => ({ a, cap: 0, ar: 0, P: 0, fp: 0, w: 0, n: 0 }));
    for (let k = 0; k < C.N; k++) { const q = C.aim[k]; if (q < 0) continue; let py = 0; for (let m = 0; m < 12; m++) py += C.p[k * 12 + m];
      const b = clamp(3 * py * fP[k], 80, 1500), cap = b * use / (need * 365), o = A[q], pf = PFR[o.a.k] ?? 0.85; o.cap += cap * C.ar[k] * 100 * pf / 1000; o.ar += C.ar[k]; o.P += py; o.fp += fP[k]; o.w += wS[k];
        o.n++; }
    for (const o of A) { const su = sum(suOf(o.a.k)); o.su = su; o.head = sum(STK[o.a.k]); if (o.n) { o.P /= o.n; o.fp /= o.n; o.w /= o.n; } o.L = o.cap > 0 ? su / o.cap : NaN;
      const dr = clamp((1 - o.fp) / 0.5, 0, 1); o.risk = clamp(0.4 * dr + 0.35 * o.w + 0.25 * clamp((o.L - 1) / 2, 0, 1), 0, 1); o.loss = 1 + 30 * o.risk * o.risk; }
  }
  function paint() {
    const v = P.lay, mx = Math.max(...A.map((o) => o.su / (o.a.area || 1))), col = (o) => (v === "su" ? cmapHex("heat", clamp(o.su / (o.a.area || 1) / Math.min(mx, 150), 0, 1)) : v === "load"
      ? cmapHex("div", clamp(-(Math.log2(o.L || 1)) / 2, -1, 1)) : cmapHex("heat", o.risk));
    S.paint((c, M) => { if (v === "cap") { const use = +P.use, need = +P.need; cgPaint(c, M, C, (k) => { let py = 0; for (let m = 0; m < 12; m++) py += C.p[k * 12 + m];
        return cmap("viridis", clamp(clamp(3 * py * fP[k], 80, 1500) * use / (need * 365) / 1.2, 0, 1)); }, cvs); }
      else for (const o of A) M.poly(o.a.polys || o.a.poly, col(o), null); },
    { top: (c, M) => { const a = cur.a; M.poly(a.polys || a.poly, null, "#1d4ed8", 4 * S.k); } });
  }
  function animals() {
    const sp = P.sp === "all" ? -1 : +P.sp, w = A.map((o) => (sp < 0 ? o.su : suOf(o.a.k)[sp])), tot = sum(w) || 1; let n = 0;
    A.forEach((o, q) => { const cnt = Math.min(PTS[q].length, Math.round(NA * w[q] / tot)), shares = suOf(o.a.k), R = R2(13, q);
      for (let m = 0; m < cnt && n < NA; m++, n++) { const [lo, la] = PTS[q][m], v = S.w(lo, la, 0); AN3.set(n, v.x, v.y, v.z, 0.11, 0.11, 0.11, m * 2.1);
        AN3.color(n, SPC[sp >= 0 ? sp : R.wpick(shares)]); } });
    for (; n < NA; n++) AN3.hide(n);
  }
  function mkRoute() { // өрхийн бууц (seed): нүүдлийн — 4, суурин — 2, эрчимжсэн — 1
    const a = cur.a, R = R2(st.seed, 9, AK.indexOf(a.k)), gobi = a.region === "говь" || a.region === "баруун", sc = (gobi ? 2 : 1) / 111, c0 = [a.at[0] + (R() - 0.5) * 0.6, a.at[1] + (R() - 0.5) * 0.4];
    const sys = P.sys, off = sys === "nomad" ? [[-30, -25], [-10, -40], [45, 35], [20, 10]] : sys === "semi" ? [[-6, -4], [6, 5]] : [[0, 0]], j = () => (R() - 0.5) * 16;
    const camps = off.map(([dx, dy]) => { const p = [c0[0] + (dx + j()) * sc / Math.cos(c0[1] * D2R), c0[1] + (dy + j()) * sc]; return MN.inside(p[0], p[1]) ? p : c0.slice(); });
    let km = 0; for (let q = 0; q < camps.length && camps.length > 1; q++) km += hav(camps[q], camps[(q + 1) % camps.length]); route = { camps, km };
    const pts = []; camps.concat([camps[0]]).forEach((p, q, arr) => { if (q === 0) return; const a0 = arr[q - 1]; for (let s = 0; s <= 6; s++) { const [i, jj] = S.ij(lerp(a0[0], p[0], s / 6), lerp(a0[1], p[1], s / 6));
      pts.push([i, jj]); } });
    if (pts.length < 2) { const [i, jj] = S.ij(c0[0], c0[1]); pts.push([i, jj], [i + 0.01, jj]); }
    if (routeL) routeL.set(pts); else routeL = S.T.line(pts, "#f59e0b", { r: 0.03, lift: 0.04, max: 60 }); placeHerd();
  }
  function placeHerd() {
    const cs = route.camps, n = cs.length, f = n > 1 ? (st.t % 1) * n : 0, q = Math.floor(f) % n, u = clamp((f - q - 0.75) / 0.25, 0, 1), a = cs[q], b = cs[(q + 1) % n];
    const p = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], v = S.w(p[0], p[1], 0); herd.position.set(v.x, v.y, v.z); herd.scale.setScalar(1.5);
    lb.set(P.sys === "int" ? "Ферм (жилийн турш)" : `${n === 4 ? SEAS[q] : q ? "Зуны бууц" : "Өвлийн бууц"}${u > 0 && u < 1 ? " → нүүж байна" : ""}`);
  }
  function focus() { cur = A[Math.max(0, AK.indexOf(P.aim))]; mkRoute(); paint(); bars(); draw(); }
  function bars() { X.bars(suOf(cur.a.k).map((v, q) => [SPN[q], +v.toFixed(0), SPC[q] === "#f5f5f4" ? "#cbd5e1" : SPC[q]])); }
  function hhHerd() { const R = R2(st.seed, 21, st.hh); return [R.int(0, 8), R.int(4, 40), R.int(4, 45), R.int(60, 420), R.int(40, 380)]; }
  const hhSU = () => sum(hhHerd().map((v, q) => v * SUK[q]));
  function draw() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, fs = SM ? 24 : 20, o = cur; bg(c, W, H);
    T1(c, `${o.a.name} аймаг — ${o.a.region} бүс${st.yr ? ` · жилийн хувилбар №${st.yr}` : " · хэвийн жил"}`, 16, 22, fs * 1.0, "#0f172a", "left", 800, W - 32);
    const sk = suOf(o.a.k); rowsT(c, 16, 44, [["Мал", 110], ["мян. толгой", 130], ["коэф.", 80], ["мян. хонин толгой", 180]],
      SPN.map((n, q) => ({ v: [n, nf(STK[o.a.k][q], 0), nf(SUK[q], 1), nf(sk[q], 0)] })).concat([{ v: ["Нийт", nf(o.head, 0), "", nf(o.su, 0)], b: 1, bg: "#f1f5f9" }]), fs, fs * 1.45);
    const y2 = 44 + fs * 1.45 * 7 + 12;
    T1(c, `Хур ${nf(o.P * o.fp, 0)} мм → биомасс ≈ 3·P = ${nf(clamp(3 * o.P * o.fp, 80, 1500), 0)} кг/га`, 16, y2, fs * 0.75, "#334155", "left", 700, 500);
    T1(c, `Даац = биомасс·${nf(+P.use, 2)} / (${nf(+P.need, 1)} кг·365) · бэлчээр ${nf(o.ar / 1000, 0)} мян. км² ≈ ${nf(o.cap, 0)} мян. х.т.`, 16, y2 + fs * 1.2, fs * 0.72, "#334155", "left", 700, 500);
    const Lc = o.L > 1.5 ? "#dc2626" : o.L > 1 ? "#f59e0b" : "#16a34a"; box(c, 16, y2 + fs * 2.1, 500, fs * 1.7, Lc);
    T1(c, `Ачаалал = ${nf(o.su, 0)} / ${nf(o.cap, 0)} = ${nf(o.L, 2)} ${o.L > 1 ? "(даацаас хэтэрсэн)" : "(даацад багтсан)"}`, 26, y2 + fs * 2.95, fs * 0.82, "#ffffff", "left", 800, 480);
    T1(c, `Зудын эрсдэл ${nf(o.risk, 2)} → хорогдол ≈ ${nf(o.loss, 1)} %`, 16, y2 + fs * 4.4, fs * 0.82, "#0f172a", "left", 800, 500);
    // баруун: систем ба өрх
    const X0 = 540, cw = W - X0 - 16, sy = SYS[P.sys]; T1(c, "Мал аж ахуйн систем", X0, 60, fs * 0.9, "#0f172a", "left", 800, cw);
    rowsT(c, X0, 76, [["", 170], [sy.n, cw - 170]], [{ v: ["Нүүдлийн зам", route.km > 0 ? nf(route.km, 0) + " км/жил" : "нүүдэлгүй"] }, { v: ["Бууц", String(route.camps.length)] },
      { v: ["Худалдан авах тэжээл", sy.feed + " %"] }, { v: ["Сүүний гарц (харьц.)", "×" + nf(sy.milk, 1)] }, { v: ["Зудын эмзэг байдал", sy.risk] }], fs, fs * 1.45);
    const hy = 76 + fs * 1.45 * 6 + 20, hd = hhHerd(); box(c, X0, hy, cw, fs * 5.2, "#fef9c3", "#ca8a04");
    T1(c, `Нууц өрх №${st.hh}: хонин толгойд шилжүүлнэ үү`, X0 + 10, hy + fs * 0.8, fs * 0.82, "#713f12", "left", 800, cw - 20);
    T1(c, hd.map((v, q) => `${SPN[q]} ${v}`).join(" · "), X0 + 10, hy + fs * 2.0, fs * 0.72, "#0f172a", "left", 700, cw - 20);
    T1(c, `Таны хариу: ${nf(+P.ans, 0)} х.т.${st.hhok.includes(st.hh) ? ` ✓ зөв (${nf(hhSU(), 1)})` : ""}`, X0 + 10, hy + fs * 3.2, fs * 0.75, "#0f172a", "left", 700, cw - 20);
    T1(c, "Коэф.: тэмээ 5, адуу 7, үхэр 6, хонь 1, ямаа 0.9", X0 + 10, hy + fs * 4.3, fs * 0.65, "#475569", "left", 600, cw - 20);
    T1(c, NOTE + " · хур — D.MN.climate", 16, H - 14, fs * 0.58, "#64748b", "left", 600, W - 32); bd.dirty();
  }
  function rec() {
    const o = cur, q = AK.indexOf(o.a.k); st.log.push([q, +o.L.toFixed(3), +o.risk.toFixed(3), P.sys, st.yr]); if (st.log.length > 40) st.log.shift(); if (!st.syss.includes(P.sys)) st.syss.push(P.sys);
    X.row([o.a.name, o.a.region, nf(o.head, 0), nf(o.su, 0), nf(o.cap, 0), nf(o.L, 2), nf(o.risk, 2), nf(o.loss, 1), SYS[P.sys].n.split(" (")[0], st.yr ? "№" + st.yr : "хэвийн"]);
    X.note(`Бүртгэв: ${o.a.name} — ачаалал ${nf(o.L, 2)}`); X.step(1);
  }
  function hhChk() {
    const v = hhSU(), good = Math.abs(+P.ans - v) <= Math.max(1, v * 0.01);
    if (good) { if (!st.hhok.includes(st.hh)) st.hhok.push(st.hh); draw(); X.note(`Зөв: ${nf(v, 1)} хонин толгой — дараагийн өрх`); st.hh++; X.step(2); draw(); }
    else X.note(`Буруу: Σ (тоо × коэф.) — дахин тооцоолно уу`, true);
  }
  function score() {
    const Lg = st.log, na = uniq(Lg.map((r) => r[0])), rg = uniq(na.map((q) => MN.aimag[q].region)).length, hi = Lg.some((r) => r[1] > 1), lo = Lg.some((r) => r[1] < 1), ny = uniq(Lg.map((r) => r[4])).length;
    const c1 = na.length >= 4 && rg >= 3, c2 = st.hhok.length >= 1, c3 = hi && lo, c4 = st.syss.length >= 3, c5 = ny >= 2, sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    const nsu = sum(A.map((o) => o.su)), ncap = sum(A.map((o) => o.cap));
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${na.length} аймаг, ${rg} бүс (≥ 4 ба ≥ 3, 20)<br>${ok(c2)} Нууц өрхийн хонин толгойг зөв тооцсон: ${st.hhok.length} (≥ 1, 20)<br>` +
      `${ok(c3)} Даацаас хэтэрсэн (L > 1) ба багтсан (L < 1) аймгийг хоёуланг илрүүлсэн (20)<br>${ok(c4)} ${st.syss.length} мал аж ахуйн системийг харьцуулсан (3, 20)<br>` +
      `${ok(c5)} ${ny} жилийн хувилбараар зудын эрсдэлийг харьцуулсан (≥ 2, 20)<br>Улсын дүн (загвар): ${nf(nsu / 1000, 1)} сая хонин толгой / даац ${nf(ncap / 1000, 1)} сая = ${nf(nsu / ncap, 2)}. ` +
      `Лавлах (ойролцоо): 2022 онд ≈ 71 сая толгой мал ≈ 120 сая хонин толгой, бэлчээрийн даацаас 1.5–2 дахин хэтэрсэн гэж үнэлдэг; 2009/10 оны зудад ≈ 10 сая (≈ 22 %) мал хорогдсон.`);
    X.step(5);
  }
  return {
    title: "Мал аж ахуйн газарзүй: хонин толгой, бэлчээрийн даац, нүүдэл, зуд",
    goal: "Аймгийн малын тоог <b>хонин толгой</b>-д шилжүүлж, хур тунадаснаас бэлчээрийн <b>биомасс ба даац</b>-ыг тооцоолон <b>ачаалал</b>-ыг аймгаар харьцуулах; малын тархалтыг 3D-ээр " +
      "харах; <b>нүүдлийн, суурин, эрчимжсэн</b> системийн бууц, нүүдлийн замыг харьцуулах; жилийн хувилбараар (ган, цас) <b>зудын эрсдэл</b>-ийг үнэлэх.",
    kit: ["Монголын рельеф, аймгийн хил (бүдүүвч)", "Аймгийн малын тоо (ойролцоо)", "Уур амьсгалын тор → биомасс", "3D мал (нягтаар), гэр, нүүдлийн зам", "Нууц өрх (seed)"],
    theory: "<b>Хонин толгой</b> (х.т.) — бэлчээрийн хэрэгцээгээр нэгтгэсэн нэгж: тэмээ 5, адуу 7, үхэр 6, хонь 1, ямаа 0.9.<br>" +
      "<b>Бэлчээрийн даац</b> = B·k / (q·365): B — ургамлын хуурай биомасс (кг/га; энд B ≈ 3·P<sub>жил</sub>, " +
      "хурын үр ашиг ≈ 3 кг/га·мм — сургалтын), k — ашиглалтын коэф. (0.5–0.6), q — 1 х.т.-ний өдрийн хэрэгцээ (≈ 1.8 кг).<br>" +
      "<b>Ачаалал</b> L = бодит х.т. / даац; L > 1 — бэлчээр доройтно. <b>Зуд</b> — зуны ган (өвс тэжээл бага) + өвлийн их цас, хүйтэн + бэлчээрийн хэт ачаалал: " +
      "эрсдэл = 0.4·ган + 0.35·өвлийн хүндрэл + 0.25·ачаалал (бүдүүвч).<br><b>Нүүдэл</b> — улирлын бууц (өвөлжөө, хаваржаа, зуслан, намаржаа) сэлгэж бэлчээрийг амраана; Говь, баруун бүсэд зай их.",
    safety: "Компьютерийн ажил. Малын тоо, даац — ойролцоо, сургалтын утга; бодит даацыг бэлчээрийн ургамлын хээрийн хэмжилтээр (талбай, хадаж жигнэх) тогтооно. " +
      "Хээрийн ажилд малчин өрхөөс зөвшөөрөл аваарай; өвөл, хаврын цаг агаарын эрс өөрчлөлтөд бэлтгэлтэй яв.",
    steps: ["Аймаг сонгож (эсвэл газрын зураг дээр дарж) малын тоо, хонин толгойг уншина.", "Ачааллын давхаргаар 3 бүсийн 4-өөс олон аймгийг «Аймгийг бүртгэх».",
      "Нууц өрхийн малыг хонин толгойд шилжүүлж «Өрхийн хонин толгойг шалгах».", "Нүүдлийн 3 системийг сонгож «Нүүдэл» анимациар бууц, замыг харьцуулна.",
      "«Шинэ жил» — ган, цасны хувилбараар зудын эрсдэлийг бүртгэнэ.", "«Дүгнэлт» — оноо ба лавлах."],
    params: [
      { k: "lay", n: "Зураглал", opts: [["load", "Ачаалал = бодит / даац"], ["su", "Малын нягт, х.т./км²"], ["cap", "Бэлчээрийн даац, х.т./га"], ["risk", "Зудын эрсдэл"]], v: "load" },
      { k: "aim", n: "Аймаг", opts: MN.aimag.map((a) => [a.k, a.name]), v: "uvr" },
      { k: "sp", n: "3D мал", opts: [["all", "Бүх мал"]].concat(SPN.map((n, q) => [String(q), n])), v: "all" },
      { k: "sys", n: "Мал аж ахуйн систем", opts: Object.keys(SYS).map((k) => [k, SYS[k].n]), v: "nomad" },
      { k: "use", n: "Бэлчээр ашиглалтын коэф.", min: 0.4, max: 0.7, step: 0.05, v: 0.55 },
      { k: "need", n: "1 х.т.-ний өдрийн хэрэгцээ", u: "кг", min: 1.4, max: 2.2, step: 0.1, v: 1.8 },
      { k: "ans", n: "Өрхийн хонин толгой (таны тооцоо)", u: "х.т.", min: 0, max: 3000, step: 1, v: 0 },
    ],
    actions: [{ k: "rec", n: "Аймгийг бүртгэх", icon: "rec", pri: true }, { k: "mig", n: "Нүүдэл: эхлүүлэх / зогсоох", icon: "play" }, { k: "yr", n: "Шинэ жил (ган, цас)", icon: "shuffle" },
      { k: "hh", n: "Өрхийн хонин толгойг шалгах", icon: "check" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Мал", y: "Мян. хонин толгой", type: "line", series: [] },
    cols: ["Аймаг", "Бүс", "Мал, мян.", "Х.т., мян.", "Даац, мян.", "Ачаалал", "Зудын эрсдэл", "Хорогдол, %", "Систем", "Жил"],
    view: K.view({ w: 15.8, h: 6.2, target: [0.2, 1.1, 0.2], dir: [0, 0.78, 1] }),
    reset() { st.seed = seed0(); st.yr = 0; st.hh = 1; st.hhok = []; st.log = []; st.syss = []; st.run = 0; st.t = 0; X.clearRows(); X.result(null); year(); calc(); animals(); focus(); },
    onParam(k) {
      if (k === "ans") { draw(); return; } if (k === "sp") { animals(); return; } if (k === "aim") { focus(); X.step(0); return; }
      if (k === "sys") { st.t = 0; mkRoute(); draw(); if (!st.syss.includes(P.sys)) st.syss.push(P.sys); X.step(3); return; }
      if (k === "lay") { paint(); return; } calc(); focus();
    },
    onAction(k) {
      if (k === "rec") rec(); else if (k === "hh") hhChk(); else if (k === "chk") score();
      else if (k === "mig") { st.run = st.run ? 0 : 1; if (!st.syss.includes(P.sys)) st.syss.push(P.sys); X.note(st.run ? "Нүүдэл эхэллээ (1 жил ≈ 24 с)" : "Нүүдлийг зогсоов"); X.step(3); }
      else if (k === "yr") { st.yr++; year(); calc(); focus(); X.note(`Жилийн хувилбар №${st.yr}: зуны хур ${nf(cur.fp * 100, 0)} %, өвлийн хүндрэл ${nf(cur.w, 2)}`); X.step(4); }
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (st.run && route) { st.t = (st.t + dt / 24) % 1; placeHerd(); } },
    read: () => [["Аймаг", cur?.a.name ?? "—"], ["Нийт мал", nf(cur?.head, 0), "мян. толгой"], ["Хонин толгой", nf(cur?.su, 0), "мян."], ["Бэлчээрийн даац", nf(cur?.cap, 0), "мян. х.т."],
      ["Ачаалал", nf(cur?.L, 2)], ["Зудын эрсдэл", nf(cur?.risk, 2)], ["Нүүдлийн зам", route && route.km > 0 ? nf(route.km, 0) : "0", "км/жил"]],
    busy: () => !!st.run,
    snap: () => pack({ seed: st.seed, yr: st.yr, hh: st.hh, hhok: st.hhok, log: st.log, syss: st.syss, run: st.run, t: st.t }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.yr = Math.round(num(s.yr, 0, 1e6, 0)); st.hh = Math.round(num(s.hh, 1, 1e6, 1));
      st.hhok = ints(s.hhok, 20, 1, 1e6); st.syss = strs(s.syss, 3).filter((v) => SYS[v]); st.run = s.run ? 1 : 0; st.t = num(s.t, 0, 1, 0);
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 5).map((r) => [Math.round(num(r[0], 0, MN.aimag.length - 1, 0)), num(r[1], 0, 100, 0),
        num(r[2], 0, 1, 0), oneOf(r[3], Object.keys(SYS), "nomad"), Math.round(num(r[4], 0, 1e6, 0))]);
      year(); calc(); animals(); focus();
    },
    dispose() {},
  };
};

/* ======================= mining — уул уурхайн газарзүй ======================= */
// орд: бүтээгдэхүүн, олборлолт (т/жил), үнэ ($/т), өртөг ($/т), шууд ажлын байр — СУРГАЛТЫН, ойролцоо (D.MN.deposits-ийн нэрээр)
const MINE = { "Оюу толгой": ["зэсийн баяжмал", 9e5, 2200, 1100, 12000], "Тавантолгой": ["коксжих нүүрс", 1.5e7, 140, 45, 6000], "Эрдэнэт": ["зэс, молибдены баяжмал", 5.5e5, 1800, 950, 7000],
  "Цагаан суварга": ["зэсийн баяжмал (төсөл)", 2e5, 1800, 1150, 1500], "Бороо": ["алтны хайлш", 3, 6.0e7, 3.5e7, 600], "Багануур": ["хүрэн нүүрс", 4e6, 25, 15, 1800, 1],
  "Шивээ-Овоо": ["хүрэн нүүрс", 2.5e6, 22, 14, 900, 1], "Нарийн сухайт": ["чулуун нүүрс", 8e6, 90, 38, 2500], "Төмөртэй": ["төмрийн баяжмал", 2e6, 85, 40, 800],
  "Төмөртийн овоо": ["цайрын баяжмал", 1.5e5, 1100, 650, 700], "Бор-Өндөр": ["жоншны баяжмал", 2e5, 260, 140, 1200], "Асгат": ["мөнгөний баяжмал (төсөл)", 4e4, 1500, 1100, 500],
  "Мардай": ["ураны исэл (төсөл)", 300, 1.3e5, 9.5e4, 400] };
// зах зээл / боомт: нэр, lon, lat, төмөр замтай эсэх, экспорт эсэх — ойролцоо байршил
const PORTS = [["Гашуунсухайт (Хятад)", 106.95, 42.33, 1, 1], ["Замын-Үүд (Хятад)", 111.9, 43.72, 1, 1], ["Шивээхүрэн (Хятад)", 101.25, 42.58, 0, 1], ["Сүхбаатар (Орос)", 106.2, 50.23, 1, 1],
  ["Эрээнцав (Орос)", 115.7, 49.88, 1, 1], ["Цагааннуур (Орос)", 89.75, 49.53, 0, 1], ["Улаанбаатар (дотоод)", 106.92, 47.92, 1, 0]].map(([n, lo, la, rail, ex]) => ({ n, at: [lo, la], rail, ex }));
const KTPL = [["зэс", "зэсийн баяжмал", 4e5, 2000, 1150, 4000], ["нүүрс", "чулуун нүүрс", 5e6, 110, 50, 2000], ["төмөр", "төмрийн баяжмал", 1.5e6, 85, 45, 700],
  ["алт", "алтны хайлш", 4, 6.0e7, 3.8e7, 500], ["жонш", "жоншны баяжмал", 1.5e5, 260, 150, 600]];
const FR = 0.035, HND = 6, ROY = 0.05, BRD = 4;   // төмөр замын тариф $/т·км, ачаа шилжүүлэх $/т, роялти, хилийн зардал $/т — сургалтын
const fmtT = (v) => (!Number.isFinite(v) ? "—" : v >= 1e6 ? nf(v / 1e6, 2) + " сая т" : v >= 1e3 ? nf(v / 1e3, 0) + " мян. т" : nf(v, 0) + " т");
const nfb = (v, d = 1) => (Number.isFinite(v) && Math.abs(v) >= 1e6 ? nf(v / 1e6, 2) + " сая" : nf(v, d));
const fmtU = (v) => (!Number.isFinite(v) ? "—" : Math.abs(v) >= 1e6 ? nf(v / 1e6, 1) + " сая $" : Math.abs(v) >= 1e4 ? nf(v / 1e3, 0) + " мян. $" : nf(v, 0) + " $");
M.mining = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, MN = D.MN, DK = MN.deposits.map((d) => d.name), st = { seed: seed0(), nd: 1, log: [], bufs: [] };
  let dep = null, res = null, all = null, routeL = null, pathPts = [], tt = 0;
  const RP = []; for (const r of MN.rail) for (let q = 1; q < r.line.length; q++) for (let s = 0; s < 6; s++) RP.push([lerp(r.line[q - 1][0], r.line[q][0], s / 6), lerp(r.line[q - 1][1], r.line[q][1], s / 6)]);
  const S = mnStage(X, K, G, D, { size: 9.6, at: [-2.6, 0, 0.6], tag: "Монгол орны рельеф — ордын байршил, тээвэр, нөлөөллийн бүс" });
  const bd = G.board(1024, 640, { w: 5.5, at: [5.05, 0, -0.9], tilt: -0.22, title: "Уурхайн байршлын шийдвэр" }), mk = S.T.mark(0, 0, "#dc2626", 1.1), lb = K.label("", [0, 0, 0], { cls: "hot" });
  X.add(K.sculpt("geca-mine", (s) => { s.box(2.0, 0.1, 1.3, 0, 0, 0, "#78716c"); for (let k = 0; k < 4; k++) s.cyl(0.62 - k * 0.13, 0.7 - k * 0.13, 0.13, -0.45, 0.1 + k * 0.13, 0, ["#a8a29e", "#9c8f80", "#8b7d6b",
    "#7c6f5f"][k], { seg: 24 });
    for (const x of [0.38, 0.72]) s.rod([x, 0.1, -0.3], [0.55, 1.15, -0.3], 0.03, "#57534e", { m: 1 }); s.cyl(0.13, 0.13, 0.06, 0.55, 1.12, -0.3, "#334155", { rz: Math.PI / 2 });
    s.box(0.5, 0.35, 0.4, 0.6, 0.1, 0.3, "#e7e5e4").box(0.18, 0.5, 0.18, 0.15, 0.1, 0.4, "#94a3b8"); }), 1.9, 0, 2.6, -0.4);
  const TK = K.inst(K.boxGeo(), 14, { r: 0.4 });
  const portsOk = () => PORTS.map((p, q) => [String(q), p.n]);
  function newDep() { const R = R2(st.seed, 31, st.nd), t = KTPL[R.int(0, KTPL.length - 1)]; let at = null;
    for (let k = 0; k < 400 && !at; k++) { const p = [lerp(92, 117, R()), lerp(42.6, 49.5, R())]; if (MN.inside(p[0], p[1])) at = p; } at = at || [105, 44];
    return { name: `Шинэ орд №${st.nd}`, kind: t[0], prod: t[1], out: Math.round(t[2] * (0.6 + 0.8 * R())), price: t[3], cost: Math.round(t[4] * (0.85 + 0.3 * R())), jobs: Math.round(t[5] * (0.7 + 0.6 * R())), at:
      [+at[0].toFixed(2), +at[1].toFixed(2)], dom: 0, x: 1 }; }
  function getDep() { if (P.dep === "x") return newDep(); const d = MN.deposits[Math.max(0, DK.indexOf(P.dep))], m = MINE[d.name] || ["хүдэр", 1e5, 100, 60, 300];
    return { name: d.name, kind: d.kind, prod: m[0], out: m[1], price: m[2], cost: m[3], jobs: m[4], at: d.at, dom: m[5] ? 1 : 0, x: 0 }; }
  function cost(d, p, mode) { // → {ok, tr, km, feed, rkm, rp, net, fac}
    const fac = d.dom ? (p.ex ? 0.6 : 1) : (p.ex ? 1 : 0.75), price = d.price * +P.pr * fac, km = 1.25 * hav(d.at, p.at);
    let tr = +P.ft * km, feed = km, rkm = 0, rp = null, okR = true;
    if (mode === "rail") { if (!p.rail) okR = false; else { let bi = 0, bd2 = 1e9; RP.forEach((q, k) => { const v = hav(d.at, q); if (v < bd2) { bd2 = v; bi = k; } }); rp = RP[bi]; feed = 1.25 * bd2;
      rkm = 1.15 * hav(rp, p.at);
      tr = +P.ft * feed + FR * rkm + HND; } }
    const extra = (p.ex ? BRD : 0) + ROY * price, net = price - d.cost - tr - extra; return { ok: okR, tr, km: mode === "rail" && okR ? feed + rkm : km, feed, rkm, rp, net, price, extra };
  }
  function impact(d) { const r = +P.buf, set = MN.cities.filter((c) => hav(c.at, d.at) <= r), pa = MN.pa.filter((q) => hav(q.at, d.at) <= r + q.r), zn = MN.zoneAt(d.at[0], d.at[1]);
    const dens = zn && (zn.k === "desert" || zn.k === "dsteppe") ? 0.12 : 0.35, area = Math.PI * r * r; return { set, pa, area, hh: area * dens, jobs: d.jobs * +P.mult }; }
  function calc() {
    dep = getDep(); const p = PORTS[clamp(+P.mkt || 0, 0, PORTS.length - 1)]; res = cost(dep, p, P.mode); res.p = p; res.im = impact(dep);
    all = PORTS.map((q) => ["truck", "rail"].map((m) => cost(dep, q, m))); let best = -Infinity; all.forEach((r) => r.forEach((c) => { if (c.ok && c.net > best) best = c.net; })); res.best = best;
    const [i, j] = S.ij(dep.at[0], dep.at[1]); S.T.place(mk, i, j); const v = S.T.c2w(i, j, 0.7); lb.at([v.x, v.y, v.z]); lb.set(`${dep.name}: ${dep.prod}`);
    route(); paint(); draw(); X.bars([["Үнэ", +res.price.toFixed(1), "#0f172a"], ["Өртөг", +dep.cost.toFixed(1), "#a16207"], ["Тээвэр", +res.tr.toFixed(1), "#2563eb"],
      ["Татвар, хил", +res.extra.toFixed(1), "#7c3aed"], ["Ашиг", +res.net.toFixed(1), res.net >= 0 ? "#16a34a" : "#dc2626"]]);
  }
  function route() {
    const p = res.p, pts = [], seg = (a, b, n) => { for (let s = 0; s <= n; s++) pts.push(S.ij(lerp(a[0], b[0], s / n), lerp(a[1], b[1], s / n))); };
    if (P.mode === "rail" && res.ok && res.rp) { seg(dep.at, res.rp, 8); seg(res.rp, p.at, 20); } else seg(dep.at, p.at, 24); pathPts = pts;
    if (routeL) routeL.set(pts); else routeL = S.T.line(pts, "#f59e0b", { r: 0.03, lift: 0.04, max: 60 }); routeL.mesh.visible = res.ok;
  }
  function paint() {
    const d = dep, KC = { "зэс": "#b45309", "нүүрс": "#111827", "алт": "#eab308", "төмөр": "#7f1d1d", "өнгөт металл": "#64748b", "жонш": "#7c3aed", "мөнгө": "#94a3b8", "уран": "#16a34a" };
    S.paint((c, M) => { for (const z of MN.zones) if (z.k !== "steppe") M.poly(z.polys || z.poly, { taiga: "#d3dcc4", fsteppe: "#dfe3c6", dsteppe: "#efe6c9", desert: "#f3e7c4", alpine: "#ddd6cc" }[z.k] || null, null);
      },
      { top: (c, M) => { const k = S.k;
        for (const r of MN.roads) M.line(r.line, "#78716c", 3 * k, [10 * k, 6 * k]); for (const r of MN.rail) M.line(r.line, "#1f2937", 3.6 * k);
        for (const q of MN.pa) { c.beginPath(); const a = M.xy(q.at[0], q.at[1]), b = M.xy(q.at[0] + q.r / (111 * Math.cos(q.at[1] * D2R)), q.at[1]); c.arc(a[0], a[1], Math.abs(b[0] - a[0]), 0, TAU);
          c.fillStyle = "rgba(22,163,74,.18)"; c.fill(); }
        const a = M.xy(d.at[0], d.at[1]), b = M.xy(d.at[0] + +P.buf / (111 * Math.cos(d.at[1] * D2R)), d.at[1]); c.beginPath(); c.arc(a[0], a[1], Math.abs(b[0] - a[0]), 0, TAU);
        c.fillStyle = "rgba(220,38,38,.18)"; c.fill(); c.strokeStyle = "#dc2626"; c.lineWidth = 3 * k; c.stroke();
        for (const q of MN.deposits) { M.pt(q.at, 7 * k, KC[q.kind] || "#334155", "#ffffff"); M.text(q.at, q.name, { size: 14 * k, dy: -14 * k }); }
        if (d.x) { M.pt(d.at, 9 * k, KC[d.kind] || "#334155", "#facc15"); M.text(d.at, d.name, { size: 15 * k, dy: -15 * k, color: "#7f1d1d" }); }
        PORTS.forEach((p) => { const q = M.xy(p.at[0], p.at[1]); c.fillStyle = p.ex ? "#1d4ed8" : "#0f766e"; c.fillRect(q[0] - 7 * k, q[1] - 7 * k, 14 * k, 14 * k); M.text(p.at, p.n.split(" (")[0], { size: 13 * k, dy:
          16 * k, color: "#1e3a8a" }); });
        for (const q of MN.cities) if (q.pop >= 20) M.pt(q.at, 3.5 * k, "#475569", null); } });
  }
  function draw() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, fs = SM ? 24 : 20, d = dep, r = res, im = r.im; bg(c, W, H);
    T1(c, `${d.name} — ${d.prod} (${d.kind})`, 16, 22, fs, "#0f172a", "left", 800, W - 32);
    T1(c, `Олборлолт ${fmtT(d.out)}/жил · үнэ ${fmtU(d.price * +P.pr)}/т · өртөг ${fmtU(d.cost)}/т · зах: ${r.p.n}`, 16, 50, fs * 0.72, "#475569", "left", 600, W - 32);
    const lines = !r.ok ? ["Энэ зах руу төмөр зам холбогдоогүй — автозамаар тооцно уу"] : [`Зай ${nf(r.km, 0)} км${P.mode === "rail" ? ` (автозам ${nf(r.feed, 0)} + төмөр зам ${nf(r.rkm, 0)})` : ""}`,
      `Тээвэр ${nf(r.tr, 1)} $/т = ${nf(r.tr / Math.max(1e-9, r.price) * 100, 1)} % үнийн`, `Цэвэр ашиг (netback) ${nfb(r.net, 1)} $/т → ${fmtU(r.net * d.out)}/жил`];
    lines.forEach((t, q) => T1(c, t, 16, 84 + q * fs * 1.35, fs * 0.8, q === 2 ? (r.net >= 0 ? "#15803d" : "#b91c1c") : "#0f172a", "left", 700, 500));
    const iy = 84 + 3 * fs * 1.35 + 10; box(c, 16, iy, 500, fs * 6.6, "#fef2f2", "#fca5a5");
    T1(c, `Нөлөөллийн бүс r = ${nf(+P.buf, 0)} км (${nf(im.area, 0)} км²)`, 26, iy + fs * 0.8, fs * 0.8, "#7f1d1d", "left", 800, 480);
    T1(c, `Суурин: ${im.set.length ? im.set.map((q) => `${q.name} (${q.pop} мян.)`).join(", ") : "байхгүй"}`, 26, iy + fs * 2.0, fs * 0.7, "#0f172a", "left", 700, 480);
    T1(c, `ТХГН: ${im.pa.length ? im.pa.map((q) => q.name).join(", ") : "давхцахгүй"}`, 26, iy + fs * 3.1, fs * 0.7, im.pa.length ? "#b91c1c" : "#0f172a", "left", 700, 480);
    T1(c, `Малчин өрх ≈ ${nf(im.hh, 0)} · ажлын байр ≈ ${nf(d.jobs, 0)} × ${nf(+P.mult, 1)} = ${nf(im.jobs, 0)}`, 26, iy + fs * 4.2, fs * 0.7, "#0f172a", "left", 700, 480);
    T1(c, `Роялти (5 %) ≈ ${fmtU(ROY * r.price * d.out)}/жил — орон нутгийн төсөвт хэсэгчлэн`, 26, iy + fs * 5.3, fs * 0.66, "#475569", "left", 600, 480);
    // зах × тээврийн хувилбарын хүснэгт
    const X0 = 540, cw = W - X0 - 16; T1(c, "Netback, $/т (зах × тээвэр)", X0, 84, fs * 0.85, "#0f172a", "left", 800, cw);
    rowsT(c, X0, 100, [["Зах / боомт", cw - 200], ["Автозам", 100], ["Төмөр зам", 100]], PORTS.map((p, q) => { const a = all[q][0], b = all[q][1], hb = Math.max(a.net, b.ok ? b.net : -Infinity) === r.best;
      return { v: [p.n, nfb(a.net, 0), b.ok ? nfb(b.net, 0) : "—"], bg: hb ? "#dcfce7" : q === +P.mkt ? "#e0f2fe" : null, b: hb }; }), fs, fs * 1.45);
    T1(c, `Ногоон — хамгийн ашигтай хувилбар (${nfb(r.best, 0)} $/т)`, X0, 100 + fs * 1.45 * 8 + 14, fs * 0.66, "#15803d", "left", 700, cw);
    T1(c, `Тариф: автозам ${nf(+P.ft, 2)}, төмөр зам ${FR} $/т·км, ачаа шилжүүлэх ${HND} $/т, хил ${BRD} $/т · ${NOTE}`, 16, H - 14, fs * 0.58, "#64748b", "left", 600, W - 32); bd.dirty();
  }
  function rec() {
    const d = dep, r = res; if (!r.ok) { X.note("Төмөр замгүй зах — автозамыг сонгоно уу", true); return; }
    const key = d.x ? "x" + st.nd : d.name, hv = d.price >= 1000 ? 2 : d.price <= 150 ? 1 : 0;
    st.log.push([key.slice(0, 24), d.kind, +P.mkt, P.mode, +r.net.toFixed(1), d.x && r.net >= r.best - Math.abs(r.best) * 0.02 ? 1 : 0, +P.buf, r.im.set.length, r.im.pa.length, hv, +(r.tr / Math.max(1e-9,
      r.price) * 100).toFixed(2)]);
    if (!st.bufs.includes(+P.buf)) st.bufs.push(+P.buf); if (st.log.length > 40) st.log.shift();
    X.row([d.name, d.prod, r.p.n.split(" (")[0], P.mode === "rail" ? "төмөр зам" : "автозам", nf(r.km, 0), nf(r.tr, 1), nf(r.tr / Math.max(1e-9, r.price) * 100, 1), nfb(r.net, 1), nf(r.net * d.out / 1e6, 1),
      `${r.im.set.length} / ${r.im.pa.length}`, nf(r.im.jobs, 0)]);
    X.note(d.x ? (r.net >= r.best - Math.abs(r.best) * 0.02 ? "Шинэ орд: хамгийн ашигтай хувилбарыг сонгосон ✓" : `Шинэ орд: илүү ашигтай хувилбар бий (${nfb(r.best, 0)} $/т)`) : `Бүртгэв: ${d.name}`, d.x &&
      r.net < r.best - Math.abs(r.best) * 0.02);
    X.step(d.x ? 3 : 1);
  }
  function score() {
    const Lg = st.log, nd = uniq(Lg.map((r) => r[0])).length, nk = uniq(Lg.map((r) => r[1])).length, both = uniq(Lg.filter((r) => r[3] === "rail").map((r) => r[0])).some((k) => Lg.some((r) => r[0] === k &&
      r[3] === "truck"));
    const bx = Lg.some((r) => r[5]), hv = Lg.some((r) => r[9] === 2) && Lg.some((r) => r[9] === 1), im = st.bufs.length >= 2 && Lg.some((r) => r[7] + r[8] > 0);
    const c1 = nd >= 4 && nk >= 3, c2 = both, c3 = bx, c4 = hv, c5 = im, sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    const hs = Lg.filter((r) => r[9] === 2).map((r) => r[10]), ls = Lg.filter((r) => r[9] === 1).map((r) => r[10]);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${nd} орд, ${nk} төрлийн ашигт малтмал (≥ 4 ба ≥ 3, 20)<br>${ok(c2)} Нэг ордод автозам ба төмөр замыг харьцуулсан (20)<br>` +
      `${ok(c3)} Шинэ ордод хамгийн ашигтай зах, тээврийг сонгосон (≤ 2 %, 20)<br>${ok(c4)} Үнэтэй (≥ 1 000 $/т) ба хямд (≤ 150 $/т) бүтээгдэхүүнийг харьцуулсан (20)` +
      `${hs.length && ls.length ? `: тээврийн хувь ${nf(mean(hs), 1)} % ↔ ${nf(mean(ls), 1)} % — хямд, овортой бүтээгдэхүүн зах, төмөр замд ойр байх шаардлагатай` : ""}<br>` +
      `${ok(c5)} Нөлөөллийн бүсийг ${st.bufs.length} радиусаар үнэлж, суурин/ТХГН-тай давхцлыг илрүүлсэн (20)<br>` +
      `Лавлах (ойролцоо): автозамаар нүүрс тээвэрлэх ≈ 0.08–0.15 $/т·км, төмөр замаар ≈ 0.03–0.05 $/т·км; Монголын экспортын ≈ 90 % нь уул уурхайн бүтээгдэхүүн, гол зах — Хятад.`);
    X.step(5);
  }
  return {
    title: "Уул уурхайн газарзүй: байршил, тээвэр, зах, нөлөөлөл",
    goal: "Монголын томоохон <b>ордын байршил</b>-ыг зах зээл (хилийн боомт, дотоод) хүртэлх <b>зай</b>, <b>тээврийн хэлбэр</b> (автозам, төмөр зам)-ээр шинжилж, нэгж бүтээгдэхүүний " +
      "<b>цэвэр ашиг</b> (netback)-ийг харьцуулах; үнэ/жингийн харьцааны нөлөөг тайлбарлах; шинэ ордод хамгийн ашигтай тээвэр, захыг сонгох; уурхайн <b>нөлөөллийн бүс</b>-д " +
      "орох суурин, тусгай хамгаалалттай газар (ТХГН), ажлын байрны үржүүлэгчийг үнэлэх.",
    kit: ["Монголын рельеф, төмөр зам, автозам, боомт", "13 орд (D.MN.deposits) + шинэ орд (seed)", "Тээврийн зардлын загвар", "Нөлөөллийн бүс (буфер), ТХГН", "Уурхайн 3D загвар"],
    theory: "<b>Netback</b> (нэгж цэвэр ашиг) = p·k − c − T − хил − роялти, k — захын үнийн коэф. (дотоод зах 0.75; хүрэн нүүрс экспортод 0.6), c — олборлолт, баяжуулалтын өртөг.<br>" +
      "<b>Тээвэр:</b> автозам T = f<sub>а</sub>·1.25·d (замын муруйлтын коэф. 1.25); төмөр зам T = f<sub>а</sub>·d<sub>хүргэх</sub> + f<sub>т</sub>·d<sub>т.з</sub> + ачаа шилжүүлэх. " +
      "<b>Үнэ/жингийн харьцаа:</b> хямд, овортой бүтээгдэхүүн (нүүрс, төмөр) зах, төмөр замд ойр байрлана; үнэтэй (алт, баяжмал) — зайнаас бараг хамаарахгүй.<br>" +
      "<b>Нөлөөллийн бүс:</b> тоос, дуу чимээ, гүний усны түвшин буурах, бэлчээр алдах — буфер r км; <b>үржүүлэгч</b> — нэг шууд ажлын байр нийлүүлэгч, үйлчилгээнд 1–2 ажлын байр нэмнэ.",
    safety: "Компьютерийн ажил. Үнэ, өртөг, тариф — ойролцоо сургалтын утга (бизнесийн шийдвэрт ашиглахгүй). Хээрийн ажилд ажиллаж буй уурхайн талбайд зөвшөөрөлгүй бүү ор; " +
      "тэсэлгээ, хүнд машин, ил уурхайн ирмэгээс зай барь; тоосонд амьсгалын хамгаалалт хэрэглэ.",
    steps: ["Орд сонгож, газрын зураг дээр байршил, тээврийн зам, нөлөөллийн бүсийг харна.", "Зах, тээврийн хэлбэрийг сольж netback-ийн хүснэгтийг уншина; ≥ 4 ордыг «Хувилбар бүртгэх».",
      "Нэг ордод автозам ба төмөр замыг харьцуулна.", "«Шинэ орд»-д хамгийн ашигтай зах, тээврийг сонгож бүртгэнэ.", "Нөлөөллийн бүсийн радиус, үнийн индекс, тарифыг өөрчилж нөлөөг үнэлнэ.",
      "«Дүгнэлт» — оноо ба лавлах."],
    params: [
      { k: "dep", n: "Орд", opts: DK.map((n) => [n, n]).concat([["x", "Шинэ орд (хайгуулын, seed)"]]), v: "Тавантолгой" },
      { k: "mkt", n: "Зах / боомт", opts: portsOk(), v: "0" },
      { k: "mode", n: "Тээвэр", opts: [["truck", "Автозам"], ["rail", "Төмөр зам (+ автозамаар хүргэх)"]], v: "truck" },
      { k: "ft", n: "Автозамын тариф", u: "$/т·км", min: 0.05, max: 0.2, step: 0.01, v: 0.1 },
      { k: "pr", n: "Үнийн индекс", u: "×", min: 0.5, max: 1.5, step: 0.05, v: 1 },
      { k: "buf", n: "Нөлөөллийн бүсийн радиус", u: "км", min: 5, max: 60, step: 5, v: 20 },
      { k: "mult", n: "Ажлын байрны үржүүлэгч", u: "×", min: 1.2, max: 3, step: 0.1, v: 2 },
    ],
    actions: [{ k: "rec", n: "Хувилбар бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ орд (seed)", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Нэгж бүтээгдэхүүн", y: "$/т", type: "line", series: [] },
    cols: ["Орд", "Бүтээгдэхүүн", "Зах", "Тээвэр", "Зай, км", "Тээвэр, $/т", "Үнийн %", "Netback, $/т", "Ашиг, сая $/жил", "Суурин / ТХГН", "Ажлын байр"],
    view: K.view({ w: 15.8, h: 6.2, target: [0.2, 1.1, 0.2], dir: [0, 0.78, 1] }),
    reset() { st.seed = seed0(); st.nd = 1; st.log = []; st.bufs = [+P.buf]; X.clearRows(); X.result(null); calc(); },
    onParam(k) { calc(); X.step(k === "dep" ? 0 : k === "mode" || k === "mkt" ? 1 : 4); },
    onAction(k) {
      if (k === "rec") rec(); else if (k === "chk") score();
      else if (k === "new") { st.nd++; X.setParam("dep", "x"); calc(); X.note(`Шинэ орд №${st.nd}: ${dep.kind} — хамгийн ашигтай зах, тээврийг сонгоно уу`); X.step(3); }
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); tt += dt; const n = pathPts.length; if (n < 2 || !res?.ok) { for (let q = 0; q < 14; q++) TK.hide(q); return; }
      for (let q = 0; q < 14; q++) { const f = ((tt * 0.05 + q / 14) % 1) * (n - 1), a = Math.floor(f), u = f - a, p0 = pathPts[a], p1 = pathPts[Math.min(n - 1, a + 1)];
        const v = S.T.c2w(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), 0.02), rl = P.mode === "rail" && a >= 9; TK.set(q, v.x, v.y, v.z, rl ? 0.16 : 0.09, 0.07, 0.07, Math.atan2(-(p1[1] - p0[1]), p1[0] - p0[0]));
        TK.color(q, rl ? "#334155" : "#facc15"); } },
    read: () => [["Орд", dep?.name ?? "—"], ["Зай", nf(res?.km, 0), "км"], ["Тээврийн зардал", nf(res?.tr, 1), "$/т"], ["Тээврийн хувь", nf(res ? res.tr / Math.max(1e-9, res.price) * 100 : NaN, 1), "%"],
      ["Netback", nfb(res?.net, 1), "$/т"], ["Хамгийн их netback", nfb(res?.best, 1), "$/т"], ["Нөлөөлөлд өртөх суурин", String(res?.im.set.length ?? 0)], ["Нийт ажлын байр", nf(res?.im.jobs, 0)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, nd: st.nd, log: st.log, bufs: st.bufs }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.nd = Math.round(num(s.nd, 1, 1e6, 1)); st.bufs = nums(s.bufs, 12, 5, 60);
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 11).map((r) => [String(r[0]).slice(0, 24), String(r[1]).slice(0, 20), Math.round(num(r[2], 0, 6, 0)),
        oneOf(r[3], ["truck", "rail"], "truck"), num(r[4], -1e9, 1e9, 0), r[5] ? 1 : 0, num(r[6], 5, 60, 20), Math.round(num(r[7], 0, 50, 0)), Math.round(num(r[8], 0, 50, 0)), Math.round(num(r[9], 0, 2, 0)), num(r[10],
          0, 1e4, 0)]);
      calc();
    },
    dispose() {},
  };
};

/* ======================= industry — Веберийн байршлын онол ======================= */
// 1 т бүтээгдэхүүнд шаардлагатай орон нутгийн түүхий эд (т) ба бүтээгдэхүүн (1 т) — сургалтын утга
const IND = { steel: { n: "Төмөрлөгийн үйлдвэр (жин хорогддог)", s: "Төмөрлөг", w: [1.6, 1.2, 1], m: ["Төмрийн хүдэр", "Коксжих нүүрс"] },
  bev: { n: "Ундааны үйлдвэр (жин нэмэгддэг)", s: "Ундаа", w: [0.15, 0.05, 1], m: ["Элсэн чихэр, амтлагч", "Сав, баглаа боодол"] },
  cement: { n: "Цементийн үйлдвэр", s: "Цемент", w: [1.5, 0.3, 1], m: ["Шохойн чулуу", "Нүүрс"] }, custom: { n: "Өөрийн жин (гулсуураар)", s: "Өөрийн", w: null, m: ["Түүхий эд 1", "Түүхий эд 2"] } };
const IK = Object.keys(IND), IN = 97, ICELL = 1000, FW = 2;   // 97 × 97 нүд (1 км), бөөгнөрлийн пүүсийн жин 2 т/т
M.industry = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [], rev: 0 };
  let g = null, Tm = null, SL = null, pts = null, TC = null, mn = null, mxv = 0, pl = null, isoS = null, crS = null, agS = null, AG = null, agA = 0, lines = [], dec = null;
  const bd = G.board(1024, 640, { w: 6.0, at: [4.65, 0, -0.9], tilt: -0.22, title: "Байршлын гурвалжин" });
  const AT = [-2.5, 0, 0.35], SZ = 7.4, NIC = ["#b45309", "#111827", "#2563eb"];
  const mHF = K.sculpt("geca-hf", (s) => { s.box(0.5, 0.06, 0.5, 0, 0, 0, "#78716c"); for (const x of [-0.15, 0.15]) s.rod([x, 0.06, -0.12], [0, 0.7, 0], 0.025, "#57534e", { m: 1 }); s.cyl(0.1, 0.1, 0.04, 0, 0.68, 0,
    "#334155", { rx: Math.PI / 2 }); });
  const mCP = K.sculpt("geca-cp", (s) => s.cone(0.3, 0.3, 0, 0, 0, "#1c1917", { seg: 12 }).cone(0.2, 0.22, 0.25, 0, 0.1, "#292524", { seg: 10 }));
  const mHS = K.sculpt("geca-hs", (s) => { for (let q = 0; q < 5; q++) { const x = (q % 3 - 1) * 0.22, z = Math.floor(q / 3) * 0.22 - 0.1; s.box(0.14, 0.1, 0.14, x, 0, z, "#fde68a").cone(0.12, 0.08, x, 0.1, z,
    "#b45309", { seg: 4, ry: 0.785 }); } });
  const mFC = (c) => K.sculpt("geca-fc|" + c, (s) => s.box(0.46, 0.22, 0.32, 0, 0, 0, c).box(0.46, 0.05, 0.1, 0, 0.22, -0.08, "#64748b").box(0.46, 0.05, 0.1, 0, 0.22, 0.06, "#64748b").cyl(0.04, 0.05, 0.55, 0.16, 0,
    -0.1, "#9ca3af"));
  const oM1 = X.add(mHF), oM2 = X.add(mCP), oL = X.add(mHS), oPl = X.add(mFC("#e2e8f0")), oF = [0, 1, 2].map(() => X.add(mFC("#c4b5fd"))), cityG = new T.Group(); X.g.add(cityG);
  oPl.scale.setScalar(1.3); const Rc = R2(5, 5), lots = []; for (let q = 0; q < 18; q++) { const a = q * 2.4, r = 0.04 + 0.16 * Math.sqrt(q / 18); lots.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, w: 0.06, d: 0.06,
    h: 0.06 + 0.25 * (1 - r / 0.2) * (0.6 + 0.4 * Rc()), c: "#cbd5e1" }); }
  G.city(lots, { parent: cityG });
  const lM1 = K.label("", oM1), lM2 = K.label("", oM2), lC = K.label("", cityG), lP = K.label("", oPl, { cls: "hot" }), SMK = G.parts(G.low ? 24 : 48, { size: 0.09, color: "#d6d3d1" });
  const W3 = () => (P.ind === "custom" ? [+P.w1, +P.w2, +P.wc] : IND[P.ind].w), rate = () => +P.rate;
  function layout() { // seed: 2 түүхий эд, зах, ажиллах хүчний хот, 3 пүүс
    const R = R2(st.seed, 41), pick = (far) => { for (let t = 0; t < 400; t++) { const p = [R.int(10, IN - 11), R.int(10, IN - 11)]; if (far.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 34)) return p;
      } return [R.int(10, 86), R.int(10, 86)]; };
    const m1 = pick([]), m2 = pick([m1]), c = pick([m1, m2]), cx = (m1[0] + m2[0] + c[0]) / 3, cy = (m1[1] + m2[1] + c[1]) / 3, a = R() * TAU, l = [clamp(Math.round(cx + Math.cos(a) * 26), 6, 90), clamp(Math.round(cy +
      Math.sin(a) * 26), 6, 90)];
    const fc = [clamp(Math.round(cx + (R() - 0.5) * 30), 15, 81), clamp(Math.round(cy + (R() - 0.5) * 30), 15, 81)], f = [0, 1, 2].map((q) => [clamp(Math.round(fc[0] + Math.cos(q * 2.1 + a) * (9 + R() * 8)), 3, 93),
      clamp(Math.round(fc[1] + Math.sin(q * 2.1 + a) * (9 + R() * 8)), 3, 93)]);
    return { m: [m1, m2, c], l, f };
  }
  function build() {
    g = terrain(st.seed, { n: IN, kind: "hill", cell: ICELL, relief: 320 });
    for (let it = 0; it < 4; it++) { const a = Float32Array.from(g.a); for (let j = 0; j < IN; j++) for (let i = 0; i < IN; i++) { let s = 0, n = 0;   // гөлгөрүүлэх: долгионт толгод
      for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const ii = i + c, jj = j + b; if (ii >= 0 && jj >= 0 && ii < IN && jj < IN) { s += a[jj * IN + ii]; n++; } } g.a[j * IN + i] = s / n; } }
    SL = GK.slope(g); pts = layout();
    if (!Tm) Tm = G.terrain(g, { size: SZ, hx: 16, at: AT, color: colorFn, pick: (i, j) => { X.setParam("px", Math.round(i / (IN - 1) * 100)); X.setParam("py", Math.round(j / (IN - 1) * 100)); place(); draw();
      X.step(1); },
      tag: "Бүс нутаг 96 × 96 км — дарж үйлдвэрийн байршлыг сонгоно" });
    else Tm.set(g, { rebase: true });
    Tm.place(oM1, ...pts.m[0]); Tm.place(oM2, ...pts.m[1]); Tm.place(oL, ...pts.l); Tm.place(cityG, ...pts.m[2]); pts.f.forEach((p, q) => Tm.place(oF[q], ...p)); compute();
  }
  function colorFn(z, i, j) { if (!TC) return [200, 200, 190]; const k = j * IN + i, t = clamp((TC[k] - mn.v) / ((mxv - mn.v) || 1), 0, 1), c0 = cmap("viridis", 1 - t);
    return AG && AG[k] ? [c0[0] * 0.5 + 92, c0[1] * 0.5 + 40, c0[2] * 0.5 + 120] : c0; }
  function compute() {
    const w = W3(), r = rate(), N = IN * IN, Dk = [];
    if (P.terr) { const cg = grid(IN, IN, 1, ICELL); for (let k = 0; k < N; k++) cg.a[k] = 1 + SL.a[k] / 3; for (const p of pts.m) { const d = costDist(cg, [p]); Dk.push(d.a.map((v) => v / 1000)); } }
    else for (const p of pts.m) { const a = new Float32Array(N); for (let k = 0; k < N; k++) a[k] = Math.hypot(k % IN - p[0], Math.floor(k / IN) - p[1]) * ICELL / 1000; Dk.push(a); }
    TC = new Float32Array(N); mn = { v: Infinity, k: 0 }; mxv = 0; for (let k = 0; k < N; k++) { const v = r * (w[0] * Dk[0][k] + w[1] * Dk[1][k] + w[2] * Dk[2][k]); TC[k] = v; if (v < mn.v) mn = { v, k };
      if (v > mxv) mxv = v; }
    TC.D = Dk; const tg = { w: IN, h: IN, a: TC, cell: ICELL }, step = +P.iso || 5, lv = []; for (let q = 1; q <= 14; q++) lv.push(mn.v + q * step);
    const L1 = []; for (const c of contours(tg, lv)) for (const ln of c.lines) L1.push(ln); if (isoS) isoS.set(L1); else isoS = Tm.segs(L1, "#f8fafc", { op: 0.7, lift: 0.03 });
    const L2 = []; if (+P.lab > 0) for (const c of contours(tg, [mn.v + +P.lab])) for (const ln of c.lines) L2.push(ln); if (crS) crS.set(L2); else crS = Tm.segs(L2, "#ef4444", { op: 1, lift: 0.05 });
      crS.mesh.visible = L2.length > 0;
    const tl = TC[pts.l[1] * IN + pts.l[0]]; dec = { tl, extra: tl - mn.v, move: +P.lab > 0 && tl - mn.v < +P.lab };
    // бөөгнөрөл: бүх пүүсийн нэмэлт тээврийн зардал (r·2·зай) < хэмнэлт байх нүд
    AG = null; agA = 0; const ag = +P.agg, L3 = [];
    if (ag > 0) { AG = new Uint8Array(N); const rr = ag / (r * FW) * 1000 / ICELL;
      for (let k = 0; k < N; k++) { const i = k % IN, j = Math.floor(k / IN); if (pts.f.every((p) => Math.hypot(i - p[0], j - p[1]) <= rr)) { AG[k] = 1; agA++; } }
      for (const p of pts.f) { const ln = []; for (let q = 0; q <= 48; q++) { const a = q / 48 * TAU; ln.push([clamp(p[0] + Math.cos(a) * rr, 0, IN - 1), clamp(p[1] + Math.sin(a) * rr, 0, IN - 1)]); } L3.push(ln); } }
    if (agS) agS.set(L3.length ? L3 : [[[0, 0], [0, 0]]]); else agS = Tm.segs(L3.length ? L3 : [[[0, 0], [0, 0]]], "#7c3aed", { op: 0.95, lift: 0.04 }); agS.mesh.visible = L3.length > 0;
    oF.forEach((o) => { o.visible = ag > 0; }); Tm.recolor(colorFn); place(); draw();
  }
  function place() {
    const i = Math.round(clamp(+P.px, 0, 100) / 100 * (IN - 1)), j = Math.round(clamp(+P.py, 0, 100) / 100 * (IN - 1)), k = j * IN + i, w = W3(), r = rate();
    pl = { i, j, k, tc: TC[k], gap: (TC[k] - mn.v) / Math.max(1e-9, mn.v) * 100, d: TC.D.map((a) => a[k]), w, r }; Tm.place(oPl, i, j);
    const ends = [pts.m[0], pts.m[1], pts.m[2]]; ends.forEach((e, q) => { const L0 = [[i, j], [(i + e[0]) / 2, (j + e[1]) / 2], e]; if (lines[q]) lines[q].set(L0); else lines[q] = Tm.line(L0, NIC[q], { r: 0.018 +
      0.012 * Math.min(2, w[q]), lift: 0.06, max: 4 }); });
    const ind = IND[P.ind]; lM1.set(`${ind.m[0]} · ${nf(w[0], 2)} т`); lM2.set(`${ind.m[1]} · ${nf(w[1], 2)} т`); lC.set(`Зах (хот) · ${nf(w[2], 2)} т`); lP.set(`Үйлдвэр: ${nf(pl.tc, 1)} $/т`);
    if (st.rev) { if (!place.star) place.star = Tm.mark(0, 0, "#facc15", 1.2); Tm.place(place.star, mn.k % IN, Math.floor(mn.k / IN)); place.star.visible = true; } else if (place.star) place.star.visible = false;
  }
  function draw() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, fs = SM ? 24 : 20, w = pl.w, ind = IND[P.ind], MI = (w[0] + w[1]) / Math.max(1e-9, w[2]); bg(c, W, H);
    T1(c, `${ind.n} — материалын индекс MI = ${nf(MI, 2)}`, 16, 22, fs * 0.95, "#0f172a", "left", 800, W - 32);
    const x0 = 20, y0 = 46, sz = 420, xs = (i) => x0 + i / (IN - 1) * sz, ys = (j) => y0 + j / (IN - 1) * sz; box(c, x0, y0, sz, sz, "#f1f5f9", "#94a3b8");
    c.strokeStyle = "rgba(15,23,42,.35)"; c.setLineDash([6, 5]); c.lineWidth = 1.5; c.beginPath(); pts.m.forEach((p, q) => (q ? c.lineTo(xs(p[0]), ys(p[1])) : c.moveTo(xs(p[0]), ys(p[1])))); c.closePath(); c.stroke();
      c.setLineDash([]);
    if (AG) for (const p of pts.f) { const rr = +P.agg / (rate() * FW) * 1000 / ICELL / (IN - 1) * sz; c.beginPath(); c.arc(xs(p[0]), ys(p[1]), rr, 0, TAU); c.strokeStyle = "#7c3aed"; c.lineWidth = 2; c.stroke(); }
    pts.m.forEach((p, q) => { c.strokeStyle = NIC[q]; c.lineWidth = 2 + 3 * Math.min(2, w[q]); c.beginPath(); c.moveTo(xs(pl.i), ys(pl.j)); c.lineTo(xs(p[0]), ys(p[1])); c.stroke();
      c.beginPath(); c.arc(xs(p[0]), ys(p[1]), 10, 0, TAU); c.fillStyle = NIC[q]; c.fill(); T1(c, q < 2 ? `M${q + 1}` : "C", xs(p[0]), ys(p[1]) - 20, fs * 0.8, NIC[q], "center", 800); });
    c.fillStyle = "#16a34a"; c.fillRect(xs(pts.l[0]) - 8, ys(pts.l[1]) - 8, 16, 16); T1(c, "L", xs(pts.l[0]), ys(pts.l[1]) - 20, fs * 0.8, "#15803d", "center", 800);
    c.beginPath(); c.arc(xs(pl.i), ys(pl.j), 9, 0, TAU); c.fillStyle = "#ffffff"; c.fill(); c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.stroke();
    if (st.rev) { const oi = mn.k % IN, oj = Math.floor(mn.k / IN); c.fillStyle = "#facc15"; c.beginPath(); for (let q = 0; q < 10; q++) { const a = q * Math.PI / 5 - Math.PI / 2, r = q % 2 ? 6 : 14; c.lineTo(xs(oi) +
      Math.cos(a) * r, ys(oj) + Math.sin(a) * r); } c.fill(); }
    T1(c, `${P.terr ? "Зай — газрын гадаргын өртөгтэй (налуу)" : "Зай — шулуун"} · 96 × 96 км`, x0, y0 + sz + 16, fs * 0.62, "#475569", "left", 600, sz);
    const X0 = 470, cw = W - X0 - 16, nm = [ind.m[0], ind.m[1], "Зах (бүтээгдэхүүн)"];
    rowsT(c, X0, 46, [["Цэг", cw - 290], ["w, т", 70], ["d, км", 80], ["r·w·d", 90], ["", 50]], nm.map((n, q) => ({ v: [n, nf(w[q], 2), nf(pl.d[q], 1), nf(pl.r * w[q] * pl.d[q], 1), ""], col: NIC[q] }))
      .concat([{ v: ["Нийт тээврийн зардал TC", "", "", nf(pl.tc, 1), "$/т"], b: 1, bg: "#f1f5f9" }]), fs, fs * 1.45);
    const yy = 46 + fs * 1.45 * 5 + 16;
    T1(c, st.rev ? `Оновчтой (Веберийн) цэг: TC = ${nf(mn.v, 1)} $/т → таны зөрүү ${nf(pl.gap, 1)} %` : "Оновчтой цэг нууц — TC-ийг хамгийн бага болгох цэгийг өөрөө хайна уу", X0, yy, fs * 0.75, "#0f172a", "left", 800,
      cw);
    T1(c, MI > 1 ? "MI > 1 → түүхий эдийн эх үүсвэр рүү татагдана" : "MI < 1 → зах (хэрэглэгч) рүү татагдана", X0, yy + fs * 1.3, fs * 0.72, "#334155", "left", 700, cw);
    box(c, X0, yy + fs * 2.1, cw, fs * 3.0, dec.move ? "#dcfce7" : "#f1f5f9", "#86efac");
    T1(c, `Ажиллах хүч (L): нэмэлт тээвэр ${nf(dec.extra, 1)} $/т ${dec.move ? "<" : "≥"} хэмнэлт ${nf(+P.lab, 0)} $/т`, X0 + 8, yy + fs * 2.8, fs * 0.72, "#0f172a", "left", 700, cw - 16);
    T1(c, +P.lab > 0 ? (dec.move ? "→ L руу шилжинэ (эгзэгтэй изодапан дотор)" : "→ шилжихгүй (эгзэгтэй изодапанаас гадна)") : "Хэмнэлт 0 — шинжилгээгүй", X0 + 8, yy + fs * 4.1, fs * 0.72, dec.move ? "#15803d" :
      "#475569", "left", 800, cw - 16);
    T1(c, +P.agg > 0 ? `Бөөгнөрөл: 3 пүүсийн хүрээ давхцах талбай ${nf(agA, 0)} км²${agA ? " — кластер үүсч болно" : " — давхцалгүй"}` : "Бөөгнөрлийн хэмнэлт 0", X0, yy + fs * 5.7, fs * 0.72, "#6d28d9", "left", 700,
      cw);
    T1(c, `Тариф ${nf(rate(), 2)} $/т·км · изодапан ${P.iso} $/т алхамтай (цагаан), эгзэгтэй — улаан · ${NOTE}`, 16, H - 14, fs * 0.58, "#64748b", "left", 600, W - 32); bd.dirty();
  }
  function plot() { X.plotSet(0, st.log.map((r, q) => [q + 1, +r[3].toFixed(2)])); }
  function rec() {
    const w = W3(), MI = (w[0] + w[1]) / Math.max(1e-9, w[2]); st.log.push([P.ind, P.terr ? 1 : 0, rate(), +pl.gap.toFixed(3), st.rev, +P.lab > 0 ? (dec.move ? 1 : 0) : -1, +P.lab, agA, +P.agg, +MI.toFixed(2)]);
    if (st.log.length > 40) st.log.shift(); plot();
    X.row([IND[P.ind].s, P.terr ? "налуутай" : "шулуун", nf(rate(), 2), `${nf(pl.i, 0)}, ${nf(pl.j, 0)} км`, nf(pl.tc, 1), st.rev ? nf(mn.v, 1) : "?", nf(pl.gap, 1), +P.lab > 0 ? (dec.move ? "L руу" : "үгүй") : "—",
      nf(agA, 0)]);
    X.note(st.rev ? `Бүртгэв: зөрүү ${nf(pl.gap, 1)} %` : pl.gap <= 3 ? "Маш сайн — оновчтой цэгээс 3 %-иас бага зөрүүтэй!" : "Бүртгэв — TC-ийг улам бууруулж үзнэ үү"); X.step(2);
  }
  function score() {
    const Lg = st.log, c1 = Lg.some((r) => !r[4] && r[3] <= 3), c2 = Lg.some((r) => r[0] === "steel") && Lg.some((r) => r[0] === "bev"), c3 = Lg.some((r) => r[5] === 1) && Lg.some((r) => r[5] === 0);
    const c4 = uniq(Lg.map((r) => r[1])).length >= 2, c5 = Lg.some((r) => r[7] > 0), sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0);
    const bestG = Lg.filter((r) => !r[4]).reduce((a, r) => Math.min(a, r[3]), Infinity);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Оновчтой цэгийг харуулахаас өмнө ≤ 3 % зөрүүтэй байршил олсон (25)${Number.isFinite(bestG) ? `: хамгийн бага зөрүү ${nf(bestG, 1)} %` : ""}<br>` +
      `${ok(c2)} Жин хорогддог (төмөрлөг) ба жин нэмэгддэг (ундаа) үйлдвэрийг харьцуулсан (20)<br>${ok(c3)} Ажиллах хүчний байршил: шилжих ба шилжихгүй тохиолдлыг хоёуланг тогтоосон (20)<br>` +
      `${ok(c4)} Газрын гадаргын нөлөөг (налуу) асааж/унтрааж харьцуулсан (15)<br>${ok(c5)} Бөөгнөрлийн давхцах бүсийг олсон (20)<br>` +
      `Лавлах: Вебер (1909) — MI > 1 бол түүхий эд рүү (төмөрлөг, цемент, баяжуулах үйлдвэр), MI < 1 бол зах руу (ундаа, талх); ажиллах хүчний хэмнэлт эгзэгтэй изодапанаас их бол шилжинэ.`);
    X.step(5);
  }
  return {
    title: "Аж үйлдвэрийн байршил: Веберийн гурвалжин, изодапан, бөөгнөрөл",
    goal: "Хоёр түүхий эдийн эх үүсвэр ба зах зээлтэй <b>байршлын гурвалжин</b>-д нийт <b>тээврийн зардал</b>-ыг хамгийн бага болгох үйлдвэрийн цэгийг өөрөө хайж олох; " +
      "<b>материалын индекс</b>-ээр (жин хорогддог/нэмэгддэг) байршлын чиг хандлагыг тайлбарлах; газрын гадаргын нөлөө, <b>ажиллах хүч</b>-ний хэмнэлт (эгзэгтэй изодапан), <b>бөөгнөрөл</b>-ийг шинжлэх.",
    kit: ["Бүс нутгийн гадарга 96 × 96 км (seed)", "Түүхий эд M1, M2, зах C, ажиллах хүчний хот L", "Нийт тээврийн зардлын гадарга, изодапан", "Үйлдвэр, уурхай, хотын 3D загвар", "Бөөгнөрлийн 3 пүүс"],
    theory: "<b>Нийт тээврийн зардал:</b> TC(x) = r·(w₁d₁ + w₂d₂ + w<sub>C</sub>d<sub>C</sub>), w — 1 т бүтээгдэхүүнд тээвэрлэх жин (т), d — зай (км), r — тариф ($/т·км). " +
      "Хамгийн бага TC-тэй цэг — Веберийн цэг (жинлэсэн медиан; Вариньоны механик загвар).<br><b>Материалын индекс</b> MI = (w₁ + w₂)/w<sub>C</sub>: > 1 — түүхий эд рүү, < 1 — зах руу.<br>" +
      "<b>Изодапан</b> — TC тэнцүү шугам. <b>Эгзэгтэй изодапан</b> TC<sub>min</sub> + S: ажиллах хүчний хот энэ шугамын дотор бол цалингийн хэмнэлт S нэмэлт тээврийг нөхөж, үйлдвэр тийш шилжинэ.<br>" +
      "<b>Бөөгнөрөл:</b> пүүс бүрийн эгзэгтэй тойрог (r = хэмнэлт/(r·w)) давхцах бүсэд хамтдаа байрлавал дэд бүтэц, нийлүүлэгч хуваалцана. Газрын гадаргатай бол зай = Дийкстрагийн өртөг (1 + налуу°/3).",
    safety: "Компьютерийн ажил. Загварт тариф зайтай шугаман, нэг бүтээгдэхүүн, тогтмол эрэлт гэж үзсэн; бодит байршилд газрын үнэ, бодлого, усан хангамж, байгаль орчны нөлөө чухал.",
    steps: ["Үйлдвэрийн төрөл сонгож, гадарга дээр дарж (эсвэл X, Y-ээр) үйлдвэрийг байрлуулна.", "TC-ийн өнгө, изодапан, самбарын хүснэгтээр TC-ийг багасгаж «Байршлыг бүртгэх».",
      "Төмөрлөг ба ундааны үйлдвэрийг харьцуулна; дараа нь «Оновчтой цэгийг харуулах».", "Ажиллах хүчний хэмнэлтийг өөрчилж L руу шилжих эсэхийг тогтооно.",
      "Газрын гадарга ба бөөгнөрлийн хэмнэлтийг асааж бүртгэнэ.", "«Дүгнэлт» — оноо ба лавлах."],
    params: [
      { k: "ind", n: "Үйлдвэр", opts: IK.map((k) => [k, IND[k].n]), v: "steel" },
      { k: "w1", n: "w₁ (түүхий эд 1)", u: "т/т", min: 0, max: 3, step: 0.1, v: 1 },
      { k: "w2", n: "w₂ (түүхий эд 2)", u: "т/т", min: 0, max: 3, step: 0.1, v: 0.5 },
      { k: "wc", n: "w_C (бүтээгдэхүүн)", u: "т/т", min: 0.2, max: 3, step: 0.1, v: 1 },
      { k: "rate", n: "Тээврийн тариф", u: "$/т·км", min: 0.02, max: 0.2, step: 0.01, v: 0.08 },
      { k: "terr", n: "Газрын гадаргын нөлөө (налуу)", bool: true, v: false },
      { k: "px", n: "Үйлдвэр: баруунаас зүүн", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "py", n: "Үйлдвэр: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "lab", n: "Ажиллах хүчний хэмнэлт (L хотод)", u: "$/т", min: 0, max: 40, step: 1, v: 12 },
      { k: "agg", n: "Бөөгнөрлийн хэмнэлт", u: "$/т", min: 0, max: 30, step: 1, v: 0 },
      { k: "iso", n: "Изодапаны алхам", opts: [["2", "2 $/т"], ["5", "5 $/т"], ["10", "10 $/т"]], v: "5" },
    ],
    actions: [{ k: "rec", n: "Байршлыг бүртгэх", icon: "rec", pri: true }, { k: "opt", n: "Оновчтой цэгийг харуулах", icon: "eye" }, { k: "new", n: "Шинэ газар (seed)", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Оролдлого", y: "Оновчтойгоос зөрүү, %", type: "both", series: [{ n: "Зөрүү, %", c: "#2563eb" }], lines: [{ y: 3, n: "3 %", c: "#16a34a" }] },
    cols: ["Үйлдвэр", "Зай", "Тариф", "Байршил", "TC, $/т", "TC_min", "Зөрүү, %", "Ажиллах хүч", "Бөөгнөрөл, км²"],
    view: K.view({ w: 16.4, h: 7.4, target: [0.6, 1.2, 0.2], dir: [0, 0.68, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.rev = 0; X.clearRows(); X.result(null); X.plotClear(); X.paramVis("w1", P.ind === "custom"); X.paramVis("w2", P.ind === "custom"); X.paramVis("wc", P.ind === "custom");
      build(); },
    onParam(k) {
      if (k === "px" || k === "py") { place(); draw(); X.step(1); return; }
      if (k === "ind") { ["w1", "w2", "wc"].forEach((q) => X.paramVis(q, P.ind === "custom")); X.step(2); }
      compute(); if (k === "lab") X.step(3); if (k === "terr" || k === "agg") X.step(4);
    },
    onAction(k) {
      if (k === "rec") rec(); else if (k === "chk") score();
      else if (k === "opt") { st.rev = 1; place(); draw(); X.note(`Веберийн цэг: TC = ${nf(mn.v, 1)} $/т (таных ${nf(pl.tc, 1)})`); X.step(2); }
      else if (k === "new") { st.seed = seed0(); st.rev = 0; build(); X.note("Шинэ бүс нутаг (seed) — оновчтой цэг дахин нууц"); }
    },
    tick(dt, t) { dt = clamp(dt, 0, 0.05); const p = oPl.position, n = SMK.n; for (let q = 0; q < n; q++) { const f = ((t || 0) * 0.35 + q / n) % 1; SMK.set(q, p.x + 0.2 + Math.sin(q * 7.1) * 0.05 * f, p.y + 0.72 +
      f * 1.1, p.z - 0.13 + Math.cos(q * 3.3) * 0.05 * f); } SMK.flush(); },
    read: () => [["Нийт тээврийн зардал", nf(pl?.tc, 1), "$/т"], ["Оновчтой TC", st.rev ? nf(mn?.v, 1) : "?", "$/т"], ["Материалын индекс", nf(pl ? (pl.w[0] + pl.w[1]) / Math.max(1e-9, pl.w[2]) : NaN, 2)],
      ["Зах хүртэлх зай", nf(pl?.d[2], 1), "км"], ["L руу шилжих", !dec || +P.lab <= 0 ? "—" : dec.move ? "тийм" : "үгүй"], ["Бөөгнөрлийн бүс", nf(agA, 0), "км²"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, rev: st.rev }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.rev = s.rev ? 1 : 0;
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 10).map((r) => [oneOf(r[0], IK, "steel"), r[1] ? 1 : 0, num(r[2], 0.02, 0.2, 0.08), num(r[3], 0, 1e4, 0),
        r[4] ? 1 : 0, Math.round(num(r[5], -1, 1, -1)), num(r[6], 0, 40, 0), num(r[7], 0, 1e4, 0), num(r[8], 0, 30, 0), num(r[9], 0, 100, 0)]);
      ["w1", "w2", "wc"].forEach((q) => X.paramVis(q, P.ind === "custom")); if (sd !== st.seed || !g) { st.seed = sd; build(); } else compute(); plot();
    },
    dispose() {},
  };
};

/* ======================= energy — эрчим хүчний нөөцийн газарзүй ======================= */
// улс: нэр, lon, lat, тив, [нөөц, олборлолт] — нүүрс [тэрбум т, сая т/жил], тос [тэрбум баррель, сая баррель/хоног], хий [трлн м³, тэрбум м³/жил],
// уран [мян. т U (< 130 $/кг), мян. т U/жил] — 2020–2023 оны орчим, ОЙРОЛЦОО (сургалтын)
const ENC = [
  ["АНУ", -98, 39, "nam", [249, 525], [55, 19.4], [12.6, 1035], [59, 0.08]], ["Орос", 85, 60, "eur", [162, 435], [80, 11.1], [37.4, 586], [481, 2.5]],
  ["Хятад", 104, 35, "asia", [143, 4560], [26, 4.2], [8.4, 234], [224, 1.7]], ["Австрали", 134, -25, "aus", [150, 450], null, [2.4, 153], [1684, 4.55]],
  ["Энэтхэг", 79, 22, "asia", [111, 1010], null, null, null], ["Индонез", 113, -1, "asia", [35, 775], null, null, null], ["Герман", 10.4, 51, "eur", [36, 100], null, null, null],
  ["Казахстан", 68, 48, "asia", [26, 115], [30, 2.0], null, [815, 21.2]], ["Польш", 19, 52, "eur", [28, 99], null, null, null], ["ӨАБНУ", 25, -29, "afr", [10, 230], null, null, [320, 0.2]],
  ["Монгол", 104, 46.8, "asia", [2.5, 80], null, null, [144, 0]], ["Колумб", -74, 4, "sam", [4.6, 55], null, null, null], ["Венесуэл", -66, 7, "sam", null, [303, 0.8], [6.3, 27], null],
  ["Саудын Араб", 45, 24, "asia", null, [267, 11.4], [6.0, 114], null], ["Иран", 53, 32, "asia", null, [209, 4.7], [32, 251], null], ["Канад", -100, 56, "nam", null, [168, 5.7], [2.4, 190], [588, 7.35]],
  ["Ирак", 44, 33, "asia", null, [145, 4.4], null, null], ["АНЭУ", 54, 24, "asia", null, [113, 4.0], [5.9, 57], null], ["Кувейт", 47.7, 29.3, "asia", null, [102, 2.9], null, null],
  ["Ливи", 17, 27, "afr", null, [48, 1.3], null, null], ["Нигери", 8, 9, "afr", null, [37, 1.6], [5.5, 45], null], ["Бразил", -52, -10, "sam", null, [13, 3.4], null, [277, 0.04]],
  ["Норвеги", 9, 61, "eur", null, [8, 2.0], [1.4, 117], null], ["Катар", 51.2, 25.3, "asia", null, null, [24.7, 181], null], ["Туркменистан", 59, 39, "asia", null, null, [13.6, 80], null],
  ["Алжир", 3, 28, "afr", null, null, [4.5, 101], null], ["Намиби", 17, -22, "afr", null, null, null, [470, 5.6]], ["Нигер", 9, 17, "afr", null, null, null, [311, 2.0]],
  ["Узбекистан", 64, 41, "asia", null, null, null, [132, 3.3]],
].map(([n, lon, lat, ct, coal, oil, gas, uran]) => ({ n, at: [lon, lat], ct, f: { coal, oil, gas, uran } }));
const FU = { coal: { n: "Нүүрс", ru: "тэрбум т", pu: "сая т/жил", py: (p) => p / 1000, er: 20, ep: 0.02, w: [1074, 8700, 139], col: "#1f2937" },
  oil: { n: "Газрын тос", ru: "тэрбум баррель", pu: "сая баррель/хоног", py: (p) => p * 0.365, er: 6.1, ep: 2.23, w: [1730, 96, 50], col: "#b45309" },
  gas: { n: "Байгалийн хий", ru: "трлн м³", pu: "тэрбум м³/жил", py: (p) => p / 1000, er: 36, ep: 0.036, w: [188, 4000, 49], col: "#2563eb" },
  uran: { n: "Уран", ru: "мян. т U", pu: "мян. т U/жил", py: (p) => p, er: 0.48, ep: 0.48, w: [6080, 49, 124], col: "#ca8a04" } };
const FK = Object.keys(FU);
// эрчим хүчний гол урсгал (бүдүүвч): [эхлэл, төгсгөл, түлш, нэр]
const FLOWS = [[[50, 27], [121, 31], "oil", "Персийн булан → Зүүн Ази"], [[50, 27], [73, 19], "oil", "Персийн булан → Энэтхэг"], [[50, 27], [5, 50], "oil", "Персийн булан → Европ"],
  [[-106, 57], [-90, 40], "oil", "Канад → АНУ"], [[70, 62], [12, 52], "gas", "Орос → Европ (хоолой)"], [[110, 55], [116, 40], "gas", "Орос → Хятад («Сибирийн хүч»)"],
  [[51, 25], [135, 35], "gas", "Катар → Япон, Солонгос (ШПХ)"], [[-95, 29], [2, 47], "gas", "АНУ → Европ (ШПХ)"], [[118, -21], [121, 31], "coal", "Австрали → Хятад"],
  [[113, -1], [73, 19], "coal", "Индонез → Энэтхэг"], [[105.5, 43.6], [116, 40], "coal", "Монгол → Хятад"], [[68, 45], [116, 40], "uran", "Казахстан → Хятад"],
  [[68, 45], [2, 47], "uran", "Казахстан → Европ"], [[134, -25], [-90, 40], "uran", "Австрали → АНУ"]];
const rpOf = (c, k) => { const d = c.f[k]; if (!d) return NaN; const py = FU[k].py(d[1]); return py > 0 ? d[0] / py : Infinity; };
const dynRP = (rp, g) => (!(g > 0) ? rp : rp === Infinity ? Infinity : Math.log(1 + g * rp) / Math.log(1 + g));
const fRP = (v) => (v === Infinity ? "∞" : nf(v, 0));
const rpCol = (v) => (v === Infinity ? "#94a3b8" : v < 30 ? "#dc2626" : v < 60 ? "#f97316" : v < 120 ? "#eab308" : v < 300 ? "#16a34a" : "#2563eb");
M.energy = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, N = ENC.length, MNI = ENC.findIndex((c) => c.n === "Монгол"), st = { seed: seed0(), task: 1, tok: [], log: [], flow: 0 };
  let cur = null, rlon = 80, tt = 0, sh = null;
  const gl = G.globe({ r: 2.1, at: [-3.7, 2.75, -0.8], tilt: 0, paint: (c, W, H) => landPaint(c, D, W, H, "#cfc5a5") }); gl.g.rotation.x = 0.38; gStand(X, K, -3.7, -0.8);
  X.tag(gl.mesh, "Бөмбөрцөг — улс дээр дарж сонгоно", () => { const q = globeLL(G, gl); if (!q) return; let bi = -1, bd2 = 2200;
    ENC.forEach((c, i) => { if (!c.f[P.fuel]) return; const d = hav(q, c.at); if (d < bd2) { bd2 = d; bi = i; } }); if (bi < 0) { X.note("Энэ түлшний өгөгдөлтэй улс ойролцоо алга", true); return; }
    X.setParam("who", "e" + bi); upd(); X.step(0); });
  const BI = K.inst(K.rodGeo(), N, { parent: gl.spin, r: 0.45 }), mk = gl.marker(0, 0, "#ef4444", 0.075);
  const ARC = FLOWS.map((f) => gl.arc(f[0], f[1], FU[f[2]].col, 0.12)), PTH = FLOWS.map((f) => GK.gcPath(f[0], f[1], 49).map(([lo, la], s) => gl.ll(la, lo, 1.004 + 0.12 * Math.sin(Math.PI * s / 48))));
  const NP = G.low ? 56 : 112, PP = G.parts(NP, { size: 0.09, parent: gl.spin, add: true });
  const bd = G.board(1024, 640, { w: 7.2, at: [3.75, 0, -0.9], tilt: -0.22, title: "Эрчим хүчний нөөц" });
  X.add(K.sculpt("geca-plinth2", (s) => s.rbox(3.2, 0.12, 1.0, 0.04, 0, 0, 0, "#57534e")), -0.15, 0, 2.15);
  const ICN = [K.sculpt("geca-coal", (s) => s.cone(0.32, 0.36, 0, 0, 0, "#1c1917", { seg: 10 }).cone(0.18, 0.22, 0.18, 0, 0.1, "#292524", { seg: 8 })),
    K.sculpt("geca-pump", (s) => { s.box(0.5, 0.06, 0.2, 0, 0, 0, "#57534e").rod([-0.12, 0.06, 0], [0, 0.42, 0], 0.025, "#334155", { m: 1 }).rod([0.12, 0.06, 0], [0, 0.42, 0], 0.025, "#334155", { m: 1 })
      .box(0.56, 0.06, 0.06, 0.04, 0.42, 0, "#b45309").box(0.07, 0.16, 0.12, 0.31, 0.32, 0, "#78350f").rod([0.3, 0.32, 0], [0.3, 0.06, 0], 0.012, "#111827"); }),
    K.sculpt("geca-gas", (s) => s.sph(0.24, 0, 0.32, 0, "#e2e8f0", { m: 1 }).cyl(0.03, 0.03, 0.12, -0.15, 0, -0.15, "#94a3b8").cyl(0.03, 0.03, 0.12, 0.15, 0, 0.15, "#94a3b8").cyl(0.03, 0.03, 0.12, -0.15, 0, 0.15,
      "#94a3b8").cyl(0.03, 0.03, 0.12, 0.15, 0, -0.15, "#94a3b8")),
    K.sculpt("geca-u", (s) => s.cyl(0.17, 0.17, 0.42, 0, 0, 0, "#facc15", { seg: 20 }).tor(0.17, 0.015, 0, 0.12, 0, "#a16207", { rx: Math.PI / 2 }).tor(0.17, 0.015, 0, 0.3, 0, "#a16207", { rx: Math.PI / 2 }))];
  const IKF = ["coal", "oil", "gas", "uran"]; ICN.forEach((m, q) => X.add(m, -1.35 + q * 0.8, 0.12, 2.15)); const lF = K.label("", [-0.15, 1.2, 2.15], { wide: true });
  const avail = () => ENC.map((c, i) => (c.f[P.fuel] ? "e" + i : null)).filter(Boolean);
  function shares() { const k = P.fuel, L0 = ENC.map((c, i) => ({ i, c, d: c.f[k] })).filter((q) => q.d), R = sum(L0.map((q) => q.d[0])), Pp = sum(L0.map((q) => FU[k].py(q.d[1])));
    L0.forEach((q) => { q.sr = q.d[0] / R * 100; q.sp = FU[k].py(q.d[1]) / Pp * 100; }); L0.sort((a, b) => b.sr - a.sr); return { L0, R, Pp, hhi: sum(L0.map((q) => q.sr * q.sr)), rp: R / Pp }; }
  function bars3d() {
    const k = P.fuel, v = P.met, mxs = Math.max(...sh.L0.map((q) => (v === "prod" ? q.sp : q.sr)));
    ENC.forEach((c, i) => { const d = c.f[k]; if (!d) { BI.hide(i); return; } const q = sh.L0.find((o) => o.i === i), rp = rpOf(c, k), [lo, la] = c.at;
      const h = v === "rp" ? 0.05 + 0.95 * (rp === Infinity ? 1 : clamp(Math.log10(Math.max(1, rp)) / 3, 0, 1)) : 0.05 + 1.3 * Math.sqrt((v === "prod" ? q.sp : q.sr) / mxs);
      BI.seg(i, gl.ll(la, lo, 1), gl.ll(la, lo, 1 + h / gl.r), 0.04); BI.color(i, rpCol(rp)); });
  }
  function flows() { const on = !!P.flow; FLOWS.forEach((f, q) => { ARC[q].mesh.visible = on && f[2] === P.fuel; }); if (!on) for (let n = 0; n < NP; n++) PP.hide(n); PP.flush(); }
  function upd() {
    if (!avail().includes(P.who)) X.setParam("who", avail()[0]); cur = ENC[Math.max(0, +String(P.who).slice(1))]; cur.k = ENC.indexOf(cur); sh = shares();
    mk.position.copy(gl.ll(cur.at[1], cur.at[0], 1.03)); rlon = cur.at[0]; ICN.forEach((m, q) => { m.position.y = IKF[q] === P.fuel ? 0.32 : 0.12; m.scale.setScalar(IKF[q] === P.fuel ? 1.25 : 1); });
    lF.set(`${FU[P.fuel].n}: дэлхийн R/P ≈ ${FU[P.fuel].w[2]} жил (ойролцоо)`); X.paramVis("who", true, avail()); bars3d(); flows(); draw();
    X.bars(sh.L0.slice(0, 8).map((q) => [q.c.n, +q.sr.toFixed(1), rpCol(rpOf(q.c, P.fuel))]));
  }
  function task() { const pairs = []; ENC.forEach((c, i) => FK.forEach((k) => { if (c.f[k] && c.f[k][1] > 0) pairs.push([i, k]); })); const R = R2(st.seed, 61, st.task); return pairs[Math.floor(R() * pairs.length)]; }
  function draw() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, fs = SM ? 24 : 20, k = P.fuel, u = FU[k], g = +P.g / 100; bg(c, W, H);
    T1(c, `${u.n}: нөөцийн тархалт (дээж ${sh.L0.length} улс)`, 16, 22, fs, "#0f172a", "left", 800, 440);
    const top = sh.L0.slice(0, 10), mx = top[0]?.sr || 1, rh = (H - 160) / 10; let cum = 0;
    top.forEach((q, n) => { const y = 46 + n * rh, w = (300) * q.sr / mx; cum += q.sr; T1(c, q.c.n, 16, y + rh / 2, fs * 0.68, q.i === cur.k ? "#dc2626" : "#0f172a", "left", 700, 120);
      box(c, 140, y + 4, w, rh - 8, rpCol(rpOf(q.c, k))); T1(c, `${nf(q.sr, 1)} %`, 146 + w, y + rh / 2, fs * 0.62, "#334155", "left", 700); });
    const t3 = sum(sh.L0.slice(0, 3).map((q) => q.sr));
    T1(c, `Эхний 3 улс: ${nf(t3, 0)} % · HHI = ${nf(sh.hhi, 0)} ${sh.hhi > 2500 ? "(өндөр төвлөрөл)" : sh.hhi > 1500 ? "(дунд)" : "(бага)"}`, 16, H - 92, fs * 0.72, "#0f172a", "left", 800, 470);
    T1(c, `Дээжийн R/P = ${fRP(sh.rp)} жил · дэлхий (ойролцоо) ≈ ${u.w[2]} жил`, 16, H - 64, fs * 0.72, "#334155", "left", 700, 470);
    [["< 30", "#dc2626"], ["30–60", "#f97316"], ["60–120", "#eab308"], ["120–300", "#16a34a"], ["> 300", "#2563eb"]].forEach(([t, col], q) => { box(c, 16 + q * 92, H - 42, 14, 14, col); T1(c, t, 34 + q * 92, H - 35,
      fs * 0.58, "#334155", "left", 600); });
    // баруун — улсын карт
    const X0 = 500, cw = W - X0 - 16, d = cur.f[k], rp = rpOf(cur, k), dr = dynRP(rp, g);
    T1(c, `${cur.n} — ${u.n}`, X0, 22, fs, "#0f172a", "left", 800, cw);
    rowsT(c, X0, 40, [["Үзүүлэлт", 230], ["Утга", cw - 230]], [{ v: ["Батлагдсан нөөц", `${nf(d[0], 1)} ${u.ru}`] }, { v: ["Олборлолт", `${nf(d[1], 2)} ${u.pu}`] },
      { v: ["R/P (статик)", `${fRP(rp)} жил`], b: 1 }, { v: [`R/P (өсөлт ${nf(+P.g, 1)} %/жил)`, `${fRP(dr)} жил`], b: 1 }], fs, fs * 1.45);
    const ey = 40 + fs * 1.45 * 5 + 14, eR = FK.map((q) => (cur.f[q] ? cur.f[q][0] * FU[q].er : 0)), eP = FK.map((q) => (cur.f[q] ? cur.f[q][1] * FU[q].ep : 0)), tR = sum(eR) || 1, tP = sum(eP) || 1;
    T1(c, `Нөөцийн бүтэц, ЭЖ (нийт ${nf(tR, 0)} ЭЖ)`, X0, ey, fs * 0.72, "#0f172a", "left", 800, cw); let xx = X0;
    eR.forEach((v, q) => { const w = cw * v / tR; box(c, xx, ey + 12, w, 28, FU[FK[q]].col); if (w > 46) T1(c, nf(v / tR * 100, 0) + "%", xx + w / 2, ey + 26, fs * 0.62, "#ffffff", "center", 800); xx += w; });
    T1(c, `Олборлолтын бүтэц, ЭЖ/жил (нийт ${nf(tP, 1)})`, X0, ey + 60, fs * 0.72, "#0f172a", "left", 800, cw); xx = X0;
    eP.forEach((v, q) => { const w = cw * v / tP; box(c, xx, ey + 72, w, 28, FU[FK[q]].col); if (w > 46) T1(c, nf(v / tP * 100, 0) + "%", xx + w / 2, ey + 86, fs * 0.62, "#ffffff", "center", 800); xx += w; });
    FK.forEach((q, n) => { box(c, X0 + n * 120, ey + 110, 14, 14, FU[q].col); T1(c, FU[q].n, X0 + 18 + n * 120, ey + 117, fs * 0.56, "#334155", "left", 600, 100); });
    const [ti, tk] = task(), td = ENC[ti].f[tk], ty = ey + 140; box(c, X0, ty, cw, fs * 3.6, "#fef9c3", "#ca8a04");
    T1(c, `Даалгавар №${st.task}: ${ENC[ti].n} — ${FU[tk].n}`, X0 + 8, ty + fs * 0.75, fs * 0.78, "#713f12", "left", 800, cw - 16);
    T1(c, `Нөөц ${nf(td[0], 1)} ${FU[tk].ru}, олборлолт ${nf(td[1], 2)} ${FU[tk].pu} → R/P = ? жил`, X0 + 8, ty + fs * 1.85, fs * 0.68, "#0f172a", "left", 700, cw - 16);
    T1(c, `Таны хариу: ${nf(+P.ans, 0)} жил${st.tok.includes(st.task) ? " ✓" : ""}`, X0 + 8, ty + fs * 2.9, fs * 0.68, "#0f172a", "left", 700, cw - 16);
    T1(c, `1 т нүүрс ≈ 20 ГЖ, 1 баррель ≈ 6.1 ГЖ, 1 м³ хий ≈ 36 МЖ, 1 т U ≈ 0.48 ПЖ (дулааны) · ${NOTE}`, 16, H - 12, fs * 0.56, "#64748b", "left", 600, W - 32); bd.dirty();
  }
  function rec() {
    const k = P.fuel, rp = rpOf(cur, k), g = +P.g, dr = dynRP(rp, g / 100), q = sh.L0.find((o) => o.i === cur.k);
    if (st.log.some((r) => r[0] === cur.k && r[1] === k && r[3] === g)) { X.note("Энэ хувилбар аль хэдийн бүртгэгдсэн", true); return; }
    st.log.push([cur.k, k, rp === Infinity ? -1 : +rp.toFixed(1), g, dr === Infinity ? -1 : +dr.toFixed(1)]); if (st.log.length > 40) st.log.shift();
    X.row([cur.n, FU[k].n, `${nf(cur.f[k][0], 1)} ${FU[k].ru}`, `${nf(cur.f[k][1], 2)} ${FU[k].pu}`, fRP(rp), `${fRP(dr)} (${nf(g, 1)} %)`, nf(q.sr, 1)]);
    X.note(`Бүртгэв: ${cur.n}, ${FU[k].n} — R/P ${fRP(rp)} жил`); X.step(1);
  }
  function rpChk() {
    const [ti, tk] = task(), v = rpOf(ENC[ti], tk), good = Math.abs(+P.ans - v) <= Math.max(1, v * 0.05);
    if (good) { if (!st.tok.includes(st.task)) st.tok.push(st.task); X.note(`Зөв: R/P = ${nf(v, 1)} жил — дараагийн даалгавар`); st.task++; X.setParam("ans", 0); }
    else X.note(`Буруу: R/P = нөөц / жилийн олборлолт (нэгжийг тааруулна: хоног → жил ×365, сая → тэрбум ÷1000)`, true); draw(); X.step(2);
  }
  function score() {
    const Lg = st.log, nf4 = uniq(Lg.map((r) => r[1])).length, cts = uniq(Lg.map((r) => ENC[r[0]].ct)).length, sd = Lg.some((r) => r[3] === 0) && Lg.some((r) => r[3] > 0);
    const c1 = nf4 >= 4, c2 = Lg.length >= 8, c3 = st.tok.length >= 2, c4 = sd, c5 = !!st.flow && cts >= 3, sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    const dy = Lg.filter((r) => r[3] > 0 && r[2] > 0).pop();
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${nf4} төрлийн түлш (4, 20)<br>${ok(c2)} ${Lg.length} бүртгэл (≥ 8, 20)<br>${ok(c3)} R/P-ийг зөв тооцсон: ${st.tok.length} (≥ 2, 20)<br>` +
      `${ok(c4)} Статик ба динамик R/P-ийг харьцуулсан (20)${dy ? `: ${ENC[dy[0]].n} — ${fRP(dy[2])} → ${dy[4] < 0 ? "∞" : fRP(dy[4])} жил (${nf(dy[3], 1)} %/жил)` : ""}<br>` +
      `${ok(c5)} Эрчим хүчний урсгалыг харж, ${cts} тивийн улсыг бүртгэсэн (≥ 3, 20)<br>` +
      `Лавлах (ойролцоо, дэлхий): газрын тос R/P ≈ 50, хий ≈ 50, нүүрс ≈ 130–140, уран ≈ 120 жил; тосны нөөцийн ≈ 48 % Ойрх Дорнодод, ураны олборлолтын ≈ 43 % Казахстанд. ` +
      `Монгол: нүүрсний нөөц ≈ 2.5 тэрбум т (батлагдсан), олборлолт ≈ 80 сая т/жил, гол экспорт Хятад руу.`);
    X.step(5);
  }
  return {
    title: "Эрчим хүчний нөөцийн газарзүй: нүүрс, тос, хий, уран",
    goal: "Нүүрс, газрын тос, байгалийн хий, ураны <b>нөөц ба олборлолт</b>-ын улс орнуудын тархалтыг бөмбөрцөг дээр 3D баганаар харьцуулж, <b>нөөц/олборлолтын харьцаа</b> (R/P)-г " +
      "статик ба олборлолтын өсөлттэй (динамик) тооцох; нөөцийн <b>төвлөрөл</b> (эхний 3 улс, HHI), улсын эрчим хүчний бүтцийг (ЭЖ) харьцуулах; гол <b>урсгал</b>-ыг тайлбарлах.",
    kit: ["Бөмбөрцөг, 29 улсын 3D багана", "Нөөц, олборлолтын өгөгдөл (ойролцоо)", "Эрчим хүчний урсгал (нум, бөөмс)", "Түлшний 3D загвар: овоолго, станок-качалка, хийн сав, ураны торх", "R/P даалгавар (seed)"],
    theory: "<b>R/P</b> = батлагдсан нөөц / жилийн олборлолт (жил) — одоогийн хэмжээгээр хэдэн жил хүрэх. Нэгжийг тааруулна: сая баррель/хоног × 365 = сая баррель/жил.<br>" +
      "<b>Динамик R/P</b> (олборлолт жил бүр g-ээр өсөхөд): T = ln(1 + g·R/P) / ln(1 + g) — статикаас богино.<br>" +
      "<b>Төвлөрөл:</b> HHI = Σ s<sub>i</sub>² (s — хувь, %): > 2 500 — өндөр (нийлүүлэлтийн эрсдэл). <b>Эрчим хүчний нэгж:</b> 1 ЭЖ = 10<sup>18</sup> Ж; 1 т нүүрс ≈ 20 ГЖ, 1 баррель ≈ 6.1 ГЖ, " +
      "1 м³ хий ≈ 36 МЖ, 1 т байгалийн уран ≈ 0.48 ПЖ (дулааны, нэг удаагийн түлшний мөчлөг).<br>Нөөц нь үнэ, технологиор өөрчлөгдөнө (батлагдсан ≠ нийт); тоо — ойролцоо, сургалтын.",
    safety: "Компьютерийн ажил. Нөөц, олборлолтын тоо — бөөрөнхийлсөн ойролцоо утга (2020–2023), өөр эх сурвалжид ялгаатай; R/P нь «хэдэн жилийн дараа дуусах»-ыг шууд заахгүй.",
    steps: ["Түлш сонгож, бөмбөрцгийн баганыг (нөөц, олборлолт, R/P) харьцуулна; улс дээр дарж сонгоно.", "4 түлшээр 8-аас олон улсыг «Бүртгэх».",
      "Даалгаврын R/P-ийг тооцоолж «R/P шалгах» (≥ 2).", "Олборлолтын өсөлтийг 0-ээс их болгож динамик R/P-ийг бүртгэнэ.", "«Урсгал»-ыг асааж экспортлогч, импортлогч бүсийг тодорхойлно.",
      "«Дүгнэлт» — оноо ба лавлах."],
    params: [
      { k: "fuel", n: "Түлш", opts: FK.map((k) => [k, FU[k].n]), v: "coal" },
      { k: "met", n: "Бөмбөрцгийн багана", opts: [["res", "Нөөц (хувь)"], ["prod", "Олборлолт (хувь)"], ["rp", "R/P, жил (лог)"]], v: "res" },
      { k: "who", n: "Улс", opts: ENC.map((c, i) => ["e" + i, c.n]), v: "e" + MNI },
      { k: "g", n: "Олборлолтын жилийн өсөлт", u: "%", min: 0, max: 5, step: 0.5, v: 0 },
      { k: "flow", n: "Эрчим хүчний урсгал", bool: true, v: false },
      { k: "ans", n: "Даалгавар: R/P (таны тооцоо)", u: "жил", min: 0, max: 1000, step: 1, v: 0 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "rp", n: "R/P шалгах", icon: "check" }, { k: "task", n: "Шинэ даалгавар", icon: "shuffle" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Улс", y: "Нөөцийн хувь, %", type: "line", series: [] },
    cols: ["Улс", "Түлш", "Нөөц", "Олборлолт", "R/P, жил", "Динамик R/P", "Нөөцийн хувь, %"],
    view: K.view({ w: 15.2, h: 6.4, target: [0, 2.4, -0.2], dir: [0, 0.3, 1] }),
    reset() { st.seed = seed0(); st.task = 1; st.tok = []; st.log = []; st.flow = P.flow ? 1 : 0; X.clearRows(); X.result(null); upd(); },
    onParam(k) {
      if (k === "ans") { draw(); return; } if (k === "flow") { if (P.flow) st.flow = 1; flows(); X.step(4); return; }
      if (k === "g") { draw(); X.step(3); return; } upd(); X.step(0);
    },
    onAction(k) {
      if (k === "rec") rec(); else if (k === "rp") rpChk(); else if (k === "res") score();
      else if (k === "task") { st.task++; X.setParam("ans", 0); draw(); X.note(`Даалгавар №${st.task}`); }
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); tt += dt; spinTo(gl, rlon, dt); if (!P.flow) return; const act = FLOWS.map((f, q) => (f[2] === P.fuel ? q : -1)).filter((q) => q >= 0);
      if (!act.length) return; for (let n = 0; n < NP; n++) { const q = act[n % act.length], pth = PTH[q], f = ((tt * 0.12 + n / NP * act.length) % 1) * 48, a = Math.floor(f), u = f - a, p0 = pth[a], p1 = pth[a + 1];
        PP.set(n, lerp(p0.x, p1.x, u), lerp(p0.y, p1.y, u), lerp(p0.z, p1.z, u)); PP.col(n, FU[P.fuel].col === "#1f2937" ? "#f97316" : "#fde047"); } PP.flush(); },
    read: () => { const k = P.fuel, rp = cur ? rpOf(cur, k) : NaN, q = sh?.L0.find((o) => o.i === cur?.k); return [["Улс", cur?.n ?? "—"], ["Түлш", FU[k].n],
      ["Нөөц", cur?.f[k] ? nf(cur.f[k][0], 1) : "—", FU[k].ru], ["Олборлолт", cur?.f[k] ? nf(cur.f[k][1], 2) : "—", FU[k].pu], ["R/P (статик)", fRP(rp), "жил"],
      ["R/P (динамик)", fRP(dynRP(rp, +P.g / 100)), "жил"], ["Нөөцийн хувь (дээж)", nf(q?.sr, 1), "%"], ["HHI (төвлөрөл)", nf(sh?.hhi, 0)]]; },
    busy: () => !!P.flow,
    snap: () => pack({ seed: st.seed, task: st.task, tok: st.tok, log: st.log, flow: st.flow }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.task = Math.round(num(s.task, 1, 1e6, 1)); st.tok = ints(s.tok, 30, 1, 1e6); st.flow = s.flow ? 1 : 0;
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 5).map((r) => [Math.round(num(r[0], 0, N - 1, 0)), oneOf(r[1], FK, "coal"), num(r[2], -1, 1e6, 0),
        num(r[3], 0, 5, 0), num(r[4], -1, 1e6, 0)]).filter((r) => ENC[r[0]].f[r[1]]);
      upd();
    },
    dispose() {},
  };
};

GK.engine("geca", M);
})();
