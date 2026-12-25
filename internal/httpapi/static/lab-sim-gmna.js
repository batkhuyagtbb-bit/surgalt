/* surgalt.mn — лабораторийн хөдөлгүүр «gmna»: Монгол орны газарзүйн тусгай лаборатори (mnggeo). Суурь тайз — D.MN.dem-ийн 3D рельеф (гипсометр + hillshade,
   хил, гол, нуур, оргил). Өгөгдөл бүхэлдээ ОЙРОЛЦОО, СУРГАЛТЫН (D.NOTE) — албан ёсны хил, статистик биш.
   phys    — байгалийн мужлал: өндөр, темп., хур, бүсийн давхарга; хээрийн цэгийг 5 мужид ангилах, k-дундажийн мужлал, мужийн шинжийг харьцуулах.
   geol    — тектоникийн бүдүүвч (Төв Азийн атираат бүс, Монгол-Охотын бүс), чулуулгийн насны зураг, дээж; хагарлын урт, суналт, төрөл — геологийн блок.
   mtn     — Алтай, Хангай, Хэнтий: хөндлөн ба дагуу профиль (3D зүсэлтийн хана), оргилын хүснэгт, өндрийн хуваарилалт, үүслийн таамаг.
   dem     — DEM-ийн нягтрал, өндрийн шат, гипсометрийн муруй ба интеграл, дундаж өндөр (лавлах ~1 580 м), хамгийн өндөр/нам цэг, 3D гистограм.
   gobi    — говийн ландшафт 3D (хайргат тал, хотгор, манхан), заг, тэмээ, худаг; Даланзадгад, Сайншанд станцын климатограмм (Уолтер–Лит), хуурайшлын индекс.
   desert  — цөлжилтийн зэрэг: ган, бэлчээрийн ачаалал, уурхай, бүсийн эмзэг байдлын жинлэсэн давхарга («сургалтын загвар»), он дараалсан хандлага, тоос.
   glacier — Алтайн мөсөн гол (Потанины бүдүүвч): масс балансын урсгалын загвар, цасны шугам (ELA), ухралтын цуваа, абляцийн гадас, AAR.
   quake   — 1905, 1957, 1967 оны их газар хөдлөлт, хагарлын урт → магнитуд, магнитуд → энерги, MSK-64 эрчмийн бууралт, аюулын бүсчлэл. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T3 = window.THREE;
const { clamp, lerp, nf, nfi, pack, seed0 } = KIT, { rx, hash } = BIZ;
const { gstats, hav, bearing, h2r, r2h, cmap, textFit, legendBar, rasterize, terrain, profile } = GK;

/* ======================= нийтлэг ======================= */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const D2R = Math.PI / 180, KMD = 111.195;
const sum = (a) => { let s = 0; for (const v of a) s += v; return s; };
const llS = (p) => (p ? `${nf(p[0], 2)}° з.у., ${nf(p[1], 2)}° х.ө.` : "—");
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", sup = (e) => (e < 0 ? "⁻" : "") + String(Math.abs(e)).split("").map((d) => SUP[+d]).join("");
const sci = (v) => { if (!(v > 0) || !Number.isFinite(v)) return "—"; const e = Math.floor(Math.log10(v)), m = v / 10 ** e; return `${nf(m, 1)}·10${sup(e)}`; };
const uniq = (a, v, max = 12) => { if (!a.includes(v)) { a.push(v); if (a.length > max) a.shift(); } };
// цэгээс шугам хүртэлх зай (км, орон нутгийн тэгш өнцөгт проекц)
function lineKm(lon, lat, line) {
  const cx = Math.cos(lat * D2R) * KMD; let best = Infinity, ax = (line[0][0] - lon) * cx, ay = (line[0][1] - lat) * KMD;
  for (let q = 1; q < line.length; q++) {
    const bx = (line[q][0] - lon) * cx, by = (line[q][1] - lat) * KMD, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? clamp(-(ax * dx + ay * dy) / l2, 0, 1) : 0, x = ax + t * dx, y = ay + t * dy, d = x * x + y * y; if (d < best) best = d; ax = bx; ay = by;
  }
  return Math.sqrt(best);
}
const lineLen = (line) => { let s = 0; for (let q = 1; q < line.length; q++) s += hav(line[q - 1], line[q]); return s; };
// шугамыг жигд нягтруулах (n цэг, их тойргийн биш — орон нутгийн шугаман)
function densify(line, n) {
  const cum = [0]; for (let q = 1; q < line.length; q++) cum.push(cum[q - 1] + hav(line[q - 1], line[q])); const Lt = cum[cum.length - 1] || 1, out = [];
  for (let s = 0, q = 1; s < n; s++) { const d = Lt * s / (n - 1); while (q < line.length - 1 && cum[q] < d) q++; const a = line[q - 1], b = line[q], t = clamp((d - cum[q - 1]) / ((cum[q] - cum[q - 1]) || 1), 0, 1);
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  return out;
}
// Монголын атласын гипсометрийн өнгө (500…4 500 м, 10 м-ийн шат)
const HYP = [[500, "#3a8446"], [800, "#63a24a"], [1000, "#9dbf5c"], [1250, "#d5cd6c"], [1500, "#dfb35a"], [2000, "#c98745"], [2500, "#a6623a"], [3000, "#85503a"],
  [3500, "#958076"], [4000, "#d8d2cd"], [4500, "#ffffff"]].map(([z, c]) => [z, h2r(c)]);
const HL = new Uint8Array(401 * 3);
for (let q = 0; q <= 400; q++) { const z = 500 + q * 10; let i = 0; while (i < HYP.length - 2 && z > HYP[i + 1][0]) i++; const [z0, a] = HYP[i], [z1, b] = HYP[i + 1], t = clamp((z - z0) / (z1 - z0), 0, 1);
  const rgb = [0, 1, 2].map((c) => a[c] + (b[c] - a[c]) * t), gy = (rgb[0] + rgb[1] + rgb[2]) / 3;   // насыщенность +25 %, 7 % бараан (тайзны гэрэлд цайрахгүй)
  for (let c = 0; c < 3; c++) HL[q * 3 + c] = Math.round(clamp((gy + (rgb[c] - gy) * 1.25) * 0.93, 0, 255)); }
const hyp = (z) => { const q = Math.round(clamp((z - 500) / 10, 0, 400)) * 3; return [HL[q], HL[q + 1], HL[q + 2]]; };
const hypHex = (z) => r2h(hyp(z));
// жижиг тайлбарын цонх (gter-ийн хэв маяг) — нарийн дэлгэцэнд 3D товчтой давхцахгүй өргөнтэй
const ovl = (X, K, w = 300, h = 60) => X.overlay({ title: "", w: K.small ? 176 : w, h: K.small ? 80 : h });
function swatches(ov, title, items, rows = 1) {
  const c = ov.ctx, W = ov.W, H = ov.H, per = Math.ceil(items.length / rows), bw = (W - 16) / per, rh = (H - 4) / rows; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H); ov.title(title);
  c.font = FNT(11, 700); c.textAlign = "center"; c.textBaseline = "top";
  items.forEach(([t, col], q) => { const x = 8 + (q % per) * bw, y = 6 + Math.floor(q / per) * rh; c.fillStyle = col; c.fillRect(x + 2, y, bw - 4, 14);
    c.strokeStyle = "rgba(255,255,255,.35)"; c.strokeRect(x + 2.5, y + 0.5, bw - 5, 13); c.fillStyle = "#e2e8f0"; c.fillText(textFit(c, t, bw - 2), x + bw / 2, y + 18); });
}
function lbar(ov, title, fn, a, b) { const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H); ov.title(title); legendBar(c, fn, a, b, 10, 8, W - 20, 14, "", { s: 11, color: "#e2e8f0" }); }
function ovText(ov, title, s) { const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H); ov.title(title); c.fillStyle = "#e2e8f0"; c.font = FNT(12, 600);
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(textFit(c, s, W - 12), W / 2, H / 2); }

/* ---------- нүдний мэдээлэл (бүс, аймаг, жилийн темп./хур) — Grid-ийн хэмжээгээр кэштэй ---------- */
const CI = new Map();
function cellInfo(D, g) {
  const key = g.w + "x" + g.h; let o = CI.get(key); if (o) return o;
  const MN = D.MN, n = g.w * g.h, zi = new Uint8Array(n).fill(255), ai = new Uint8Array(n).fill(255), Ta = new Float32Array(n).fill(NaN), Pa = new Float32Array(n).fill(NaN), A = new Float32Array(g.h);
  const ZK = MN.zones.map((z) => z.k), ST = MN.stations.map((s) => ({ at: s.at, el: s.elev, t: sum(s.t) / 12, p: sum(s.p) })), dl = (g.bbox[2] - g.bbox[0]) / g.w, dp = (g.bbox[3] - g.bbox[1]) / g.h;
  for (let j = 0; j < g.h; j++) A[j] = dl * KMD * Math.cos((g.bbox[3] - (j + 0.5) * dp) * D2R) * dp * KMD;
  const ds = ST.map(() => [0, null]);
  for (let j = 0, k = 0; j < g.h; j++) for (let i = 0; i < g.w; i++, k++) {
    const z = g.a[k]; if (z !== z) continue; const ll = D.gridLL(g, i, j), zn = MN.zoneAt(ll[0], ll[1]), am = MN.aimagAt(ll[0], ll[1]);
    zi[k] = zn ? Math.max(0, ZK.indexOf(zn.k)) : 0; ai[k] = am ? MN.aimag.indexOf(am) : 255;
    // D.MN.climate-тэй ижил: ойрын 6 станцын нормын IDW 1/(d + 8)², −6 °C/км, хур +5 %/100 м — жилийн дүнгээр
    ST.forEach((s, q) => { ds[q][0] = hav(ll, s.at); ds[q][1] = s; }); ds.sort((a, b) => a[0] - b[0]); let sw = 0, stt = 0, sp = 0;
    for (let q = 0; q < 6; q++) { const [d, s] = ds[q], wt = 1 / (d + 8) ** 2, dz = z - s.el; sw += wt; stt += wt * (s.t - 6 * dz / 1000); sp += wt * s.p * clamp(1 + 0.0005 * dz, 0.5, 2); }
    Ta[k] = stt / sw; Pa[k] = sp / sw;
  }
  o = { zi, ai, T: Ta, P: Pa, A, ZK }; CI.set(key, o); return o;
}

/* ---------- Монголын 3D рельефийн тайз ---------- */
// mnMap → S: {g, w, h, T (G.terrain), cv, c, CW, CH, LW, kpx (px/км), info, px(lon, lat) → канвас, loc(lon, lat, lift) → тайзны цэг, lxyz (T.g-ийн локал),
//   elev(lon, lat), cellAt(lon, lat), ll(i, j), draw({base, aimag, water, top}), path, pin(color, s), put(pin, lon, lat), dispose()}
function mnMap(X, K, G, D, o = {}) {
  const MN = D.MN, g = MN.dem(o.n || (G.low ? 128 : 192)), w = g.w, h = g.h;
  const T = G.terrain(g, { size: o.size || 12, hx: o.hx || 40, at: o.at || [0, 0, 0], color: () => [236, 232, 224], base: false, pick: o.pick, tag: o.tag || "Монгол орны рельеф — дарж цэг сонгоно" });
  const CW = G.low ? 1024 : 1536, CH = Math.round(CW * (h - 1) / (w - 1)), cv = document.createElement("canvas"); cv.width = CW; cv.height = CH;
  const c = cv.getContext("2d"), LW = CW / 1536, kpx = CW / (w - 1) / (g.cell / 1000), info = cellInfo(D, g), A = g.a;
  const px = (lon, lat) => { const q = D.gridIJ(g, lon, lat); return [q[0] / (w - 1) * CW, q[1] / (h - 1) * CH]; };
  // NaN-ийг алгасах билинеар (хилийн нүдэнд ч тасрахгүй)
  const zAt = (x, y) => {
    x = clamp(x, 0, w - 1); y = clamp(y, 0, h - 1); const i = Math.min(w - 2, Math.floor(x)), j = Math.min(h - 2, Math.floor(y)), fx = x - i, fy = y - j, k = j * w + i; let s = 0, sw = 0, v;
    v = A[k]; if (v === v) { const t = (1 - fx) * (1 - fy); s += v * t; sw += t; } v = A[k + 1]; if (v === v) { const t = fx * (1 - fy); s += v * t; sw += t; }
    v = A[k + w]; if (v === v) { const t = (1 - fx) * fy; s += v * t; sw += t; } v = A[k + w + 1]; if (v === v) { const t = fx * fy; s += v * t; sw += t; }
    return sw > 1e-6 ? s / sw : NaN;
  };
  const lxyz = (lon, lat, lift = 0, out) => { const q = D.gridIJ(g, lon, lat), z = zAt(q[0], q[1]);
    return (out || new T3.Vector3()).set(-T.W / 2 + T.W * clamp(q[0], 0, w - 1) / (w - 1), T.yOf(z === z ? z : 560) + lift, -T.D / 2 + T.D * clamp(q[1], 0, h - 1) / (h - 1)); };
  const loc = (lon, lat, lift = 0, out) => lxyz(lon, lat, lift, out).add(T.g.position);
  const path = (pts, close) => { c.beginPath(); for (let k = 0; k < pts.length; k++) { const p = px(pts[k][0], pts[k][1]); if (k) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } if (close) c.closePath(); };
  function raster(fn) { const r = rasterize(g, fn, { slot: "gmna" }); c.save(); c.imageSmoothingEnabled = true; c.drawImage(r, -0.5 * CW / (w - 1), -0.5 * CH / (h - 1), w * CW / (w - 1), h * CH / (h - 1)); c.restore(); }
  function water() {
    c.save(); c.fillStyle = "#5b9bd5"; c.strokeStyle = "#2f6fae"; c.lineWidth = 1.2 * LW; c.lineCap = c.lineJoin = "round";
    for (const l of MN.lakes) { if (l.poly) path(l.poly, true); else { const p = px(l.at[0], l.at[1]); c.beginPath(); c.arc(p[0], p[1], Math.max(2 * LW, Math.sqrt(l.area / Math.PI) * kpx), 0, 6.2832); }
      c.fill(); c.stroke(); }
    for (const r of MN.rivers) { c.lineWidth = (r.len > 700 ? 3 : r.len > 400 ? 2.2 : 1.5) * LW; path(r.line); c.stroke(); }
    c.restore();
  }
  function aimag() { c.save(); c.strokeStyle = "rgba(70,45,30,.42)"; c.lineWidth = LW; c.setLineDash([6 * LW, 4 * LW]); for (const a of MN.aimag) for (const p of a.polys) { path(p, true); c.stroke(); } c.restore(); }
  function draw(d = {}) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = "#cdbf9f"; c.fillRect(0, 0, CW, CH);
    raster(d.base || ((z) => hyp(z))); if (d.aimag) aimag(); if (d.water !== false) water(); d.top?.(c, S);
    c.save(); path(MN.outline, true); c.strokeStyle = "#5b1d1d"; c.lineWidth = 3.2 * LW; c.lineJoin = "round"; c.stroke(); c.restore(); T.overlay(cv);
  }
  const S = { g, w, h, T, cv, c, CW, CH, LW, kpx, info, px, zAt, lxyz, loc, path, draw, ll: (i, j) => D.gridLL(g, i, j),
    elev: (lon, lat) => { if (!MN.inside(lon, lat)) return NaN; const q = D.gridIJ(g, lon, lat); return zAt(q[0], q[1]); },
    cellAt: (lon, lat) => { const q = D.gridIJ(g, lon, lat), i = Math.round(q[0]), j = Math.round(q[1]); return i >= 0 && j >= 0 && i < w && j < h && A[j * w + i] === A[j * w + i] ? j * w + i : -1; },
    pin(color, s = 1) { const m = T.mark(w >> 1, h >> 1, color, s); m.visible = false; return m; },
    put(m, lon, lat, lift = 0) { if (!lon && lon !== 0) { m.visible = false; return m; } m.position.copy(lxyz(lon, lat, lift)); m.visible = true; return m; },
    recolorPin(m, color) { m.head.material = X.mat(color, { e: color, ei: 0.25 }); },
    dispose() { T.dispose(); } };
  return S;
}
// камер: Монголын 12 дм газрын зураг (утсанд ч багтана)
const mapView = (K, o = {}) => K.view({ w: (K.small ? o.ws : o.w) || (K.small ? 12.6 : 13.8), h: o.h || 7.4, target: o.target || [(K.small ? o.txs : o.tx) || 0, K.small ? 0.75 : 0.45, o.tz ?? 0.35],
  dir: o.dir || (K.small ? [0, 1.75, 1] : [0, 1.3, 1]) });
// оргилын шошго — утсанд эхний 3-аас бусад нь нуугдана
function peakLabels(K, S, list, o = {}) {
  return list.map((p, q) => { const m = S.pin(o.color || "#7c2d12", o.s || 0.8); S.put(m, p.at[0], p.at[1]);
    const v = S.loc(p.at[0], p.at[1], o.lift ?? 0.75); return { m, l: K.label(o.fmt ? o.fmt(p) : `${p.name} ${nfi(p.h)} м`, [v.x, v.y, v.z], { wide: q >= (o.keep ?? 3) }) }; });
}
// 3D зүсэлтийн хана (профиль): N багана, гадаргаас тавцан хүртэл — параметр өөрчлөгдөхөд л шинэчилнэ
let CURT = 0;
function curtain(K, S, N, color) {
  const id = "gmna-curt" + (CURT++), geo = K.geo(id, () => { const g0 = new T3.BufferGeometry(); g0.setAttribute("position", new T3.BufferAttribute(new Float32Array(N * 6), 3)); const ix = [];
    for (let q = 0; q < N - 1; q++) { const a = q * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g0.setIndex(ix); return g0; });
  const m = new T3.Mesh(geo, K.own(color, { op: 0.62, side: true, r: 0.85, e: color, ei: 0.25 })); m.renderOrder = 4; m.frustumCulled = false; K.root.add(m);
  const tr = K.trace(N, color, 0.026), v = new T3.Vector3(), top = Array.from({ length: N }, () => new T3.Vector3());
  return { m, tr, set(pts, zs) { const P = geo.attributes.position.array, y0 = S.T.g.position.y + 0.13;
    for (let q = 0; q < N; q++) { const p = pts[Math.min(q, pts.length - 1)], fin = zs ? zs[Math.min(q, zs.length - 1)] === zs[Math.min(q, zs.length - 1)] : true; S.loc(p[0], p[1], 0.012, v); if (!fin) v.y = y0;
      top[q].copy(v); P[q * 6] = v.x; P[q * 6 + 1] = y0; P[q * 6 + 2] = v.z; P[q * 6 + 3] = v.x; P[q * 6 + 4] = v.y; P[q * 6 + 5] = v.z; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); tr.set(top); },
    show(b) { m.visible = tr.mesh.visible = !!b; } };
}

const M = {};

/* ======================= phys — байгалийн мужлал ======================= */
const REG = [["alt", "Алтай (Баруун Монгол)", "Алтай", "#8b5cf6"], ["han", "Хангай (Хөвсгөлтэй)", "Хангай", "#16a34a"], ["hen", "Хэнтий", "Хэнтий", "#0891b2"],
  ["dor", "Дорнод Монголын тал", "Дорнод тал", "#f59e0b"], ["gob", "Говь", "Говь", "#dc2626"]], REGR = REG.map((r) => h2r(r[3]));
const ZCOL = { alpine: "#cbd5e1", taiga: "#166534", fsteppe: "#4d9a3c", steppe: "#b9c94a", dsteppe: "#ddb15f", desert: "#efcf8c" }, ZRGB = {};
for (const k in ZCOL) ZRGB[k] = h2r(ZCOL[k]);
// бүдүүвч (сургалтын) мужлалын дүрэм: говь — цөл ба өмнөд цөлийн хээр; баруун — 96.3° з.у.-аас баруун; зүүн тал — 111.2°-аас зүүн ба Хэнтийн өмнөд тал
function regionOf(lon, lat, zk) {
  if (zk === "desert" || (zk === "dsteppe" && lat < 46.8 && lon > 95.8)) return 4;
  if (lon < 96.3) return 0;
  if (lon > 111.2 || (lon > 108.2 && lat < 47.7)) return 3;
  return lon > 105.6 ? 2 : 1;
}
const RGC = new Map();
function regGrid(D, S) {
  const key = S.w + "x" + S.h; let r = RGC.get(key); if (r) return r; r = new Uint8Array(S.w * S.h).fill(255);
  for (let k = 0; k < r.length; k++) if (S.g.a[k] === S.g.a[k]) { const q = S.ll(k % S.w, Math.floor(k / S.w)); r[k] = regionOf(q[0], q[1], S.info.ZK[S.info.zi[k]]); }
  RGC.set(key, r); return r;
}
M.phys = (X, K, B, G, D) => {
  const MN = D.MN, P = X.p, SM = K.small, ov = ovl(X, K), LAYS = ["elev", "t", "p", "zone", "reg", "km"], METS = ["cnt", "elev", "t", "p", "area"];
  const st = { seed: seed0(), pts: [], lays: [], mets: [], km: -1 };
  let sites = [], kmMap = null, RS = null, pv = null;
  const S = mnMap(X, K, G, D, { pick: (i, j) => { const q = S.ll(i, j); X.setParam("site", 0); X.setParam("lon", +q[0].toFixed(1)); X.setParam("lat", +q[1].toFixed(1)); probe(); X.step(1); },
    tag: "Монгол орны рельеф — дарж судлах цэг сонгоно" });
  const I = S.info, RG = regGrid(D, S), pin = S.pin("#f8fafc", 1.35), lbl = X.label("", [0, 0, 0], { cls: "hot" }), flags = [], sp = [];
  const spl = Array.from({ length: 8 }, (_, q) => K.label(String(q + 1), [0, -9, 0], { wide: true }));
  for (let q = 0; q < 8; q++) sp.push(S.pin("#111827", 0.7));
  // ургамал: бүс бүрт зохих зүйл (InstancedMesh)
  (() => {
    const KD = { taiga: ["larch", 0.2], fsteppe: ["birch", 0.09], steppe: ["grass", 0.045], dsteppe: ["shrub", 0.05], desert: ["saxaul", 0.04] }, by = {};
    for (let k = 0; k < RG.length; k++) { if (RG[k] > 4) continue; const zk = I.ZK[I.zi[k]], d = KD[zk]; if (d && hash(k, 77) / 4294967296 < d[1] * (G.low ? 0.6 : 1)) (by[zk] ||= []).push(k); }
    const v = new T3.Vector3();
    for (const zk in by) { const ks = by[zk], tr = G.trees(ks.length, { kind: KD[zk][0], scale: 0.15 });
      ks.forEach((k, q) => { const ll = S.ll(k % S.w, Math.floor(k / S.w)); S.loc(ll[0], ll[1], 0, v); tr.set(q, v.x, v.y, v.z, 0.75 + 0.5 * (hash(k, 3) / 4294967296), (hash(k, 9) / 4294967296 - 0.5) * 0.6); }); }
  })();
  const refAt = (lon, lat) => { const zn = MN.zoneAt(lon, lat); return zn ? regionOf(lon, lat, zn.k) : -1; };
  function sitesFrom(seed) {
    const R = rx(hash(seed, "site")), by = REG.map(() => []), out = []; for (let k = 0; k < RG.length; k++) if (RG[k] < 5) by[RG[k]].push(k);
    const all = [].concat(...by), take = (list) => { for (let t = 0; t < 30; t++) { const k = list[Math.floor(R() * list.length)], q = S.ll(k % S.w, Math.floor(k / S.w)), p = [+q[0].toFixed(1), +q[1].toFixed(1)];
      if (MN.inside(p[0], p[1]) && !out.some((o) => Math.abs(o[0] - p[0]) + Math.abs(o[1] - p[1]) < 1)) return p; } return null; };
    for (let r = 0; r < 5; r++) { const p = by[r].length && take(by[r]); if (p) out.push(p); }
    while (out.length < 8) { const p = take(all); if (p) out.push(p); else break; }
    return R.shuffle(out);
  }
  function placeSites() { sites.forEach((p, q) => { S.put(sp[q], p[0], p[1]); const v = S.loc(p[0], p[1], 0.5); spl[q].at([v.x, v.y, v.z]); }); }
  function probe() {
    const s = +P.site; if (s > 0 && sites[s - 1]) { X.setParam("lon", sites[s - 1][0]); X.setParam("lat", sites[s - 1][1]); }
    const lon = +P.lon, lat = +P.lat, inside = MN.inside(lon, lat), k = inside ? S.cellAt(lon, lat) : -1;
    pv = { ll: [lon, lat], inside, z: inside ? S.elev(lon, lat) : NaN, t: k >= 0 ? I.T[k] : NaN, p: k >= 0 ? I.P[k] : NaN, zn: inside ? MN.zoneAt(lon, lat)?.name : null, am: inside ? MN.aimagAt(lon, lat)?.name : null };
    if (inside) { S.put(pin, lon, lat); const v = S.loc(lon, lat, 0.85); lbl.pos = [v.x, v.y, v.z]; lbl.set(`${nf(pv.z, 0)} м · ${nf(pv.t, 1)} °C · ${nf(pv.p, 0)} мм`); lbl.show(true); }
    else { pin.visible = false; lbl.show(false); }
  }
  function regStats() {
    if (RS) return RS; RS = REG.map(() => ({ a: 0, z: 0, t: 0, p: 0, zc: new Float64Array(6) }));
    for (let k = 0; k < RG.length; k++) { const r = RG[k]; if (r > 4) continue; const A = I.A[Math.floor(k / S.w)], o = RS[r]; o.a += A; o.z += A * S.g.a[k]; o.t += A * I.T[k]; o.p += A * I.P[k]; o.zc[I.zi[k]] += A; }
    for (const o of RS) { const a = o.a || 1; o.z /= a; o.t /= a; o.p /= a; o.dz = o.zc.indexOf(Math.max(...o.zc)); } return RS;
  }
  function runKm() {
    const idx = [], F = []; for (let k = 0; k < RG.length; k++) if (RG[k] < 5) { idx.push(k); F.push([S.g.a[k], I.T[k], I.P[k]]); }
    for (let c = 0; c < 3; c++) { let m = 0, s = 0; for (const f of F) m += f[c]; m /= F.length; for (const f of F) s += (f[c] - m) ** 2; s = Math.sqrt(s / F.length) || 1; for (const f of F) f[c] = (f[c] - m) / s; }
    const r = BIZ.kmeans(F, 5, rx(hash(st.seed, "km")), { iter: 40 }), ov5 = Array.from({ length: 5 }, () => new Float64Array(5)); let tot = 0;
    idx.forEach((k, q) => { const A = I.A[Math.floor(k / S.w)]; ov5[r.a[q]][RG[k]] += A; tot += A; });
    const map = new Array(5).fill(-1), used = new Set();
    for (let s = 0; s < 5; s++) { let b = -1, bc = -1, br = -1; for (let c = 0; c < 5; c++) if (map[c] < 0) for (let q = 0; q < 5; q++) if (!used.has(q) && ov5[c][q] > b) { b = ov5[c][q]; bc = c; br = q; }
      if (bc < 0) break; map[bc] = br; used.add(br); }
    let hit = 0; for (let c = 0; c < 5; c++) if (map[c] >= 0) hit += ov5[c][map[c]];
    kmMap = new Uint8Array(RG.length).fill(255); idx.forEach((k, q) => { kmMap[k] = Math.max(0, map[r.a[q]]); }); return +(hit / (tot || 1) * 100).toFixed(1);
  }
  function paint() {
    const lay = P.lay, W = S.w;
    if (lay === "km" && !kmMap) st.km = runKm();
    const fn = lay === "t" ? (v, i, j) => cmap("temp", clamp((I.T[j * W + i] + 8) / 18, 0, 1)) : lay === "p" ? (v, i, j) => cmap("prec", clamp(I.P[j * W + i] / 450, 0, 1))
      : lay === "zone" ? (v, i, j) => ZRGB[I.ZK[I.zi[j * W + i]]] || [200, 200, 200] : lay === "reg" ? (v, i, j) => REGR[RG[j * W + i]] || [200, 200, 200]
      : lay === "km" ? (v, i, j) => REGR[kmMap[j * W + i]] || [200, 200, 200] : null;
    S.draw({ base: fn, aimag: lay === "elev" });
    if (lay === "elev") lbar(ov, SM ? "Өндөршил, м" : "Өндөршил, м (гипсометр)", hyp, 500, 4400);
    else if (lay === "t") lbar(ov, SM ? "Жилийн темп., °C" : "Жилийн дундаж температур, °C", (t) => cmap("temp", clamp((t + 8) / 18, 0, 1)), -8, 10);
    else if (lay === "p") lbar(ov, SM ? "Жилийн хур, мм" : "Жилийн хур тунадас, мм", (p) => cmap("prec", clamp(p / 450, 0, 1)), 0, 450);
    else if (lay === "zone") swatches(ov, "Байгалийн бүс (бүдүүвч)", MN.zones.map((z) => [z.name, ZCOL[z.k]]), SM ? 2 : 1);
    else swatches(ov, lay === "km" ? `k-дундаж (k = 5), давхцал ${nf(st.km, 0)} %` : "Мужлал (бүдүүвч, лавлах)", REG.map((r) => [r[2], r[3]]), SM ? 2 : 1);
  }
  function chart() {
    const m = P.met;
    if (m === "cnt") { const c = REG.map(() => 0); for (const p of st.pts) c[p[2]]++; X.chartCfg({ x: "Байгалийн муж", y: "Таны ангилсан цэг" }); X.bars(REG.map((r, q) => [r[2], c[q], r[3]])); return; }
    const R0 = regStats(), v = (o) => (m === "elev" ? o.z : m === "t" ? o.t : m === "p" ? o.p : o.a / 1000);
    X.chartCfg({ x: "Байгалийн муж (бүдүүвч)", y: m === "elev" ? "Дундаж өндөр, м" : m === "t" ? "Жилийн дундаж темп., °C" : m === "p" ? "Жилийн хур, мм" : "Талбай, мян. км²" });
    X.bars(REG.map((r, q) => [r[2], +v(R0[q]).toFixed(1), r[3]]));
  }
  function setFlags() {
    st.pts.forEach((p, q) => { if (!flags[q]) flags[q] = S.pin(REG[p[2]][3], 0.85); S.recolorPin(flags[q], REG[p[2]][3]); S.put(flags[q], p[0], p[1]); });
    for (let q = st.pts.length; q < flags.length; q++) flags[q].visible = false;
  }
  function classify() {
    probe(); if (!pv.inside) { X.note("Цэг Монголын хилээс гадна байна — газрын зураг дээр дарж сонгоно уу", true); return; }
    if (st.pts.length >= 40) { X.note("Хамгийн ихдээ 40 цэг", true); return; }
    if (st.pts.some((p) => Math.abs(p[0] - pv.ll[0]) < 0.05 && Math.abs(p[1] - pv.ll[1]) < 0.05)) { X.note("Энэ цэгийг аль хэдийн ангилсан", true); return; }
    const r = REG.findIndex((q) => q[0] === P.reg); st.pts.push([+pv.ll[0].toFixed(2), +pv.ll[1].toFixed(2), Math.max(0, r)]);
    X.row([st.pts.length, llS(pv.ll), nf(pv.z, 0), nf(pv.t, 1), nf(pv.p, 0), pv.zn || "—", REG[Math.max(0, r)][2]]); setFlags(); if (P.met === "cnt") chart();
    X.note(`Цэг ${st.pts.length}: «${REG[Math.max(0, r)][2]}» мужид ангиллаа`); X.step(2);
  }
  function score() {
    const n = st.pts.length, hitR = new Set(); let hit = 0;
    for (const [lon, lat, r] of st.pts) if (refAt(lon, lat) === r) { hit++; hitR.add(r); }
    const acc = n ? hit / n * 100 : 0, R0 = regStats(), c1 = n >= 8, c2 = n >= 5 && acc >= 70, c3 = hitR.size >= 5, c4 = st.mets.filter((m) => m !== "cnt").length >= 3, c5 = st.km >= 0, c6 = st.lays.length >= 4;
    const sc = (c1 ? 20 : 0) + (c2 ? 30 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0) + (c6 ? 10 : 0), tot = sum(R0.map((o) => o.a)) || 1;
    const tbl = REG.map((r, q) => `${r[2]}: ${nf(R0[q].a / tot * 100, 0)} %, ${nfi(R0[q].z)} м, ${nf(R0[q].t, 1)} °C, ${nfi(R0[q].p)} мм, ${MN.zones[R0[q].dz]?.name || "—"}`).join("; ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${n} цэг ангилсан (≥ 8, 20)<br>${ok(c2)} Лавлах (бүдүүвч) мужлалтай таарсан: ${hit}/${n} = ${nf(acc, 0)} % (≥ 70 %, 30)<br>` +
      `${ok(c3)} 5 мужийн ${hitR.size}-д нь зөв цэг олсон (15)<br>${ok(c4)} Мужийн шинжийг ${st.mets.filter((m) => m !== "cnt").length} үзүүлэлтээр харьцуулсан (≥ 3, 15)<br>` +
      `${ok(c5)} k-дундажийн мужлал${c5 ? `: лавлахтай ${nf(st.km, 0)} % давхцсан (зөвхөн өндөр, темп., хур — ургамал, рельефийн хэлбэргүй)` : ""} (10)<br>` +
      `${ok(c6)} ${st.lays.length} давхарга үзсэн (≥ 4, 10)<br>Мужийн шинж (талбай, дундаж өндөр, темп., хур, давамгай бүс): ${tbl}.<br>` +
      `Лавлах: Монгол орны дундаж өндөр ≈ 1 580 м; өндөр нь баруун, хойноос зүүн, өмнө рүү намсаж, темп. өсөж, хур буурна. ${MN === D.MN ? D.NOTE : ""}.`);
    X.step(5);
  }
  function sync() { sites = sitesFrom(st.seed); placeSites(); kmMap = null; if (st.km >= 0) st.km = runKm(); setFlags(); probe(); paint(); chart(); }
  return {
    title: "Монгол орны байгалийн мужлал: өндөр, уур амьсгал, ургамлын бүс",
    goal: "Монгол орны 3D рельеф дээр <b>өндөршил, жилийн дундаж температур, хур тунадас, байгалийн бүс</b>-ийн давхаргыг харьцуулж, хээрийн цэгүүдийг " +
      "<b>Алтай, Хангай, Хэнтий, Дорнод тал, Говь</b> гэсэн 5 байгалийн мужид ангилах; мужуудын шинжийг тоогоор харьцуулж, тоон шинжээр (k-дундаж) хийсэн мужлалтай тулгах.",
    kit: ["Монголын 3D рельеф (DEM, гипсометр, сүүдэрлэлт)", "Темп., хур тунадасны растер (станцын нормоос, ойролцоо)", "Байгалийн бүсийн бүдүүвч зураг", "8 хээрийн цэг (seed)",
      "Цэгийн хэмжигч (дарж сонгоно)", "k-дундаж ангилагч"],
    theory: "<b>Физик-газарзүйн мужлал</b> — нутгийг рельеф, уур амьсгал, ус, хөрс, ургамлын нийлмэл шинжээр ижил төстэй хэсгүүдэд хуваах. Монголд <b>өргөргийн бүсчлэл</b> " +
      "(хойноос урагш: тайга → ойт хээр → хээр → цөлийн хээр → цөл) ба <b>өндрийн бүслүүр</b> (уулын тайга, өндөр уулын тундр) давхцана.<br>" +
      "<b>Алтай</b> — өндөр уул, мөсөн гол, Их нууруудын хотгор; <b>Хангай</b> — дунд, өндөр уул, ойт хээр, Хөвсгөл; <b>Хэнтий</b> — тайгатай дунд уул, гол мөрний эх; " +
      "<b>Дорнод тал</b> — 600–1 200 м-ийн өндөрлөг тал, хээр; <b>Говь</b> — хотгор, хайргат тал, жилийн хур < 200 мм.<br>" +
      "Температур өндрөөр ≈ −6 °C/км буурна. Мужлалын дүрэм, хил энд <b>бүдүүвч (сургалтын)</b>; растер нь станцын нормын IDW + өндрийн засвар — ойролцоо.",
    safety: "Хээрийн ажилд: уулархаг мужид цаг агаар хурдан өөрчлөгдөж, зуны дунд ч цас орно; говьд өдрийн халуун, усны хомсдол, зам төөрөх эрсдэлтэй — ус, GPS, " +
      "холбооны хэрэгсэл, маршрутаа бусдад мэдэгдэх. Хил орчмын бүсэд зөвшөөрөлтэй л явна.",
    steps: ["Давхаргыг (өндөршил, темп., хур, бүс) сольж Монгол орны байгалийн ялгааг харна.", "Газрын зураг дээр дарж эсвэл «Хээрийн цэг»-ээр цэг сонгож шинжийг уншина.",
      "Мужийг сонгоод «Цэг ангилах» — 8-аас доошгүй цэгийг 5 мужид хамааруулна.", "«Харьцуулах шинж»-ийг сольж мужуудын өндөр, темп., хур, талбайг харьцуулна.",
      "«k-дундаж мужлал» — тоон шинжээр автоматаар мужилж лавлах мужлалтай тулгана.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "lay", n: "Давхарга", opts: [["elev", "Өндөршил"], ["t", "Жилийн дундаж темп."], ["p", "Жилийн хур тунадас"], ["zone", "Байгалийн бүс"], ["reg", "Мужлал (лавлах)"], ["km", "Мужлал (k-дундаж)"]], v: "elev" },
      { k: "site", n: "Хээрийн цэг", opts: [[0, "Чөлөөт (дарж сонгоно)"]].concat(Array.from({ length: 8 }, (_, q) => [q + 1, `Цэг ${q + 1}`])), v: 0 },
      { k: "lon", n: "Цэгийн уртраг", u: "°", min: 87.8, max: 119.9, step: 0.1, v: 101.5 },
      { k: "lat", n: "Цэгийн өргөрөг", u: "°", min: 41.7, max: 52.1, step: 0.1, v: 47.5 },
      { k: "reg", n: "Ангилах муж", opts: REG.map((r) => [r[0], r[1]]), v: "han" },
      { k: "met", n: "Харьцуулах шинж", opts: [["cnt", "Ангилсан цэгийн тоо"], ["elev", "Дундаж өндөр"], ["t", "Дундаж темп."], ["p", "Жилийн хур"], ["area", "Талбай"]], v: "cnt" },
    ],
    actions: [{ k: "cls", n: "Цэг ангилах", icon: "tag", pri: true }, { k: "km", n: "k-дундаж мужлал", icon: "zap" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Байгалийн муж", y: "Таны ангилсан цэг", type: "line", series: [] },
    cols: ["№", "Цэг", "Өндөр, м", "Темп., °C", "Хур, мм", "Байгалийн бүс", "Муж (таны)"],
    view: mapView(K),
    reset() { st.seed = seed0(); st.pts = []; st.lays = [P.lay]; st.mets = []; st.km = -1; X.clearRows(); X.result(null); sync(); },
    onParam(k) {
      if (k === "lay") { uniq(st.lays, P.lay, 6); paint(); X.step(0); }
      else if (k === "site" || k === "lon" || k === "lat") { if (k !== "site") X.setParam("site", 0); probe(); X.step(1); }
      else if (k === "met") { if (P.met !== "cnt") { uniq(st.mets, P.met, 5); X.step(3); } chart(); }
    },
    onAction(k) {
      if (k === "cls") classify();
      else if (k === "km") { st.km = runKm(); X.setParam("lay", "km"); uniq(st.lays, "km", 6); paint(); X.note(`k-дундаж мужлал: лавлахтай ${nf(st.km, 0)} % давхцлаа`); X.step(4); }
      else if (k === "chk") score();
    },
    read: () => [["Цэг", pv?.inside ? llS(pv.ll) : "хилээс гадна"], ["Өндөр", nf(pv?.z, 0), "м"], ["Жилийн дундаж темп.", nf(pv?.t, 1), "°C"], ["Жилийн хур тунадас", nf(pv?.p, 0), "мм"],
      ["Байгалийн бүс", pv?.zn || "—"], ["Аймаг", pv?.am || "—"], ["Ангилсан цэг", String(st.pts.length)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, pts: st.pts, lays: st.lays, mets: st.mets, km: st.km }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.pts = (Array.isArray(s.pts) ? s.pts.slice(0, 40) : []).filter((p) => Array.isArray(p) && p.length >= 3).map((p) => [num(p[0], 87, 121, 100), num(p[1], 41, 53, 47), Math.round(num(p[2], 0, 4, 0))]);
      st.lays = (Array.isArray(s.lays) ? s.lays : []).filter((v) => LAYS.includes(v)).slice(0, 6); st.mets = (Array.isArray(s.mets) ? s.mets : []).filter((v) => METS.includes(v)).slice(0, 5);
      st.km = num(s.km, -1, 100, -1); sync();
    },
    dispose() {},
  };
};

/* ======================= geol — геологийн бүтэц (бүдүүвч) ======================= */
// тектоник нэгж: [түлхүүр, нэр, өнгө, ердийн чулуулаг, насны индекс]
const TU = [["pc", "Прекембрийн массив", "#c0266d", "гнейс, кристалл занар, гантиг", 0, "Прекембри"], ["cal", "Хойд атираат хэсэг (эрт палеозой)", "#7c4dcc", "офиолит, вулканоген хурдас, гранит", 1, "Хойд атираат"],
  ["mo", "Монгол-Охотын бүс", "#2f6fd0", "турбидит (элсэн чулуу–занарын ээлж), гранит", 2, "Монгол-Охот"],
  ["her", "Өмнөд атираат хэсэг (хожуу палеозой)", "#6b7a90", "андезит, вулканоген хурдас, гранит", 2, "Өмнөд атираат"],
  ["mz", "Мезозойн хотгор", "#2e9e55", "элсэн чулуу, аргиллит, нүүрс", 3, "Мезозой"],
  ["cz", "Кайнозойн хурдас", "#e2b93b", "хайрга, элс, шавар", 4, "Кайнозой"], ["bas", "Кайнозойн базальт", "#2b313b", "базальт", 4, "Базальт"]];
const AGE = [["Архей–протерозой", "> 541 сая жил", "#d6408a"], ["Эрт палеозой", "541–419 сая жил", "#8257d6"], ["Хожуу палеозой", "419–252 сая жил", "#3b8fd9"],
  ["Мезозой", "252–66 сая жил", "#2fa862"], ["Кайнозой", "66 сая жил – одоо", "#e9c23a"]];
const TUR = TU.map((u) => h2r(u[2])), AGR = AGE.map((a) => h2r(a[2]));
// бүдүүвч хил (сургалтын): прекембрийн массивууд, Монгол-Охотын бүсийн тэнхлэг, Гол Монголын хэрчлээс, мезозойн хотгор, кайнозойн базальтын талбай
const PCB = [[[97.8, 50.2], [99.5, 49.9], [101.2, 50.2], [101.8, 51], [100.8, 51.9], [99, 52], [98, 51.4]], [[98.6, 46.2], [100.2, 46], [100.8, 46.7], [99.8, 47.2], [98.6, 47]],
  [[100.6, 48.3], [102.2, 48.2], [102.6, 49], [101.4, 49.4], [100.4, 49]], [[94.8, 47.6], [96.4, 47.2], [97.2, 47.9], [96.2, 48.6], [95, 48.4]]];
const MOL = [[99.8, 46.7], [102, 47], [104.5, 47.4], [106.8, 47.9], [109, 48.7], [111, 49.5], [113.5, 50.3]];
const MML = [[87.7, 47.3], [90.5, 46.9], [93.5, 46.4], [96.5, 46.1], [99.5, 45.9], [103, 45.7], [107, 45.6], [110.5, 45.9], [114, 46.3], [117, 46.8], [120, 47.3]];
const MZB = [[[106.5, 43.4], [109.5, 43.2], [111.8, 44.2], [111.5, 45.6], [109, 45.8], [107, 45]], [[108.2, 46], [109.8, 46], [110, 46.9], [108.6, 47]],
  [[114.8, 46.8], [117.6, 47], [117.8, 48], [115.2, 48.2]]];
const BAS = [[114.6, 45.4, 75], [99.9, 48.2, 55], [102.1, 47.5, 35]];
const mmlLat = (lon) => {
  for (let q = 1; q < MML.length; q++) if (lon <= MML[q][0]) { const a = MML[q - 1], b = MML[q]; return a[1] + (b[1] - a[1]) * clamp((lon - a[0]) / (b[0] - a[0]), 0, 1); } return MML[MML.length - 1][1]; };
function unitOf(lon, lat, z) {
  for (const [x, y, r] of BAS) if (hav([lon, lat], [x, y]) < r) return 6;
  if (PCB.some((p) => GK.pip([lon, lat], p))) return 0;
  if ((lon < 97 && lat > 47 && z < 1350) || (lon > 98.5 && lon < 102.2 && lat > 44.6 && lat < 45.9 && z < 1420) || (lat < 45.4 && z < 1080) || (lon > 112.8 && z < 860)) return 5;
  if (MZB.some((p) => GK.pip([lon, lat], p))) return 4;
  if (lineKm(lon, lat, MOL) < 110) return 2;
  return lat < mmlLat(lon) ? 3 : 1;
}
const UGC = new Map();
function unitGrid(S) {
  const key = S.w + "x" + S.h; let u = UGC.get(key); if (u) return u; u = new Uint8Array(S.w * S.h).fill(255);
  for (let k = 0; k < u.length; k++) { const z = S.g.a[k]; if (z === z) { const q = S.ll(k % S.w, Math.floor(k / S.w)); u[k] = unitOf(q[0], q[1], z); } }
  UGC.set(key, u); return u;
}
// хагарлын төрөл (лавлах, ойролцоо): [нэрийн эхлэл, block-ийн төрөл, тайлбар]
const FTY = [["Болнай", "strike", "зүүн гарын суналтын шилжилт"], ["Цэцэрлэг", "reverse", "түлхэлт + зүүн гарын шилжилт"], ["Хөвсгөл", "normal", "хэвийн (сунал, рифт)"],
  ["Говь-Алтай", "strike", "зүүн гарын шилжилт + түлхэлт"], ["Могод", "strike", "баруун гарын шилжилт"], ["Ховд", "strike", "баруун гарын суналтын шилжилт"]];
const FOPT = [["normal", "Хэвийн (сунал)"], ["reverse", "Урвуу, түлхэлт (шахалт)"], ["strike", "Суналтын шилжилт (хэвтээ)"]];
const fType = (name) => FTY.find((f) => name.startsWith(f[0])) || [name, "strike", "—"];
M.geol = (X, K, B, G, D) => {
  const MN = D.MN, P = X.p, SM = K.small, ov = ovl(X, K, 392, 64), FL = MN.faults, LAYS = ["tect", "age", "elev"];
  const st = { seed: seed0(), smp: [], flt: [], lays: [] };
  let pv = null;
  const S = mnMap(X, K, G, D, { size: 10, at: [-1.3, 0, 0.35], pick: (i, j) => { const q = S.ll(i, j); X.setParam("lon", +q[0].toFixed(1)); X.setParam("lat", +q[1].toFixed(1)); probe(); X.step(1); },
    tag: "Монгол орны рельеф — дарж дээж авах цэг сонгоно" });
  const U = unitGrid(S), pin = S.pin("#f8fafc", 1.35), lbl = X.label("", [0, 0, 0], { cls: "hot" }), smpPins = [];
  // хагарлууд — 3D гэрэлтсэн шугам (гадаргыг дагана)
  const ftr = FL.map((f) => { const pts = densify(f.line, 28), tr = K.trace(28, "#ef4444", 0.022); tr.set(pts.map((p) => S.loc(p[0], p[1], 0.035))); return tr; });
  const flb = K.label("", [0, -9, 0], { cls: "hot" });
  const BLK = [{ h: 0.48, color: "#8b8178", name: "Гранит, гнейс (суурь)", pat: "granite" }, { h: 0.32, color: "#6f7f99", name: "Палеозойн вулканоген хурдас", pat: "shale" },
    { h: 0.28, color: "#9fb873", name: "Мезозойн элсэн чулуу", pat: "sand" }, { h: 0.18, color: "#d9bd6a", name: "Кайнозойн хайрга", pat: "sand" }];
  const FCFG = { normal: { x: -0.1, dipDeg: 60, throw: 0.36, type: "normal" }, reverse: { x: 0.1, dipDeg: 40, throw: 0.32, type: "reverse" }, strike: { x: 0.1, dipDeg: 88, throw: 0.7, type: "strike" } };
  const blk = G.block({ w: 2.4, d: 1.8, layers: BLK, fault: FCFG.strike, at: [5, 0, 0.9] }); let blkT = "strike";
  if (!SM) BLK.forEach((l, q) => blk.label(q, l.name));
  const blkL = K.label("", [5, 1.75, 0.9], { cls: "hot" });
  function setBlock(t) { if (t !== blkT) { blkT = t; blk.set({ fault: FCFG[t] }); if (!SM) BLK.forEach((l, q) => blk.label(q, l.name, true)); } blkL.set(FOPT.find((o) => o[0] === t)[1]); }
  const flen = FL.map((f) => lineLen(f.line)), fstr = FL.map((f) => { const b = bearing(f.line[0], f.line[f.line.length - 1]); return (b + 360) % 180; });
  function probe() {
    const lon = +P.lon, lat = +P.lat, inside = MN.inside(lon, lat), z = inside ? S.elev(lon, lat) : NaN, u = inside ? unitOf(lon, lat, z) : -1;
    let fb = -1, fd = Infinity; FL.forEach((f, q) => { const d = lineKm(lon, lat, f.line); if (d < fd) { fd = d; fb = q; } });
    pv = { ll: [lon, lat], inside, z, u, fb, fd };
    if (inside) { S.put(pin, lon, lat); const v = S.loc(lon, lat, 0.8); lbl.pos = [v.x, v.y, v.z]; lbl.set(`${TU[u][1]} · ${AGE[TU[u][4]][0]}`); lbl.show(true); } else { pin.visible = false; lbl.show(false); }
  }
  function fault() {
    const f = +P.flt; ftr.forEach((tr, q) => tr.color(q === f ? "#facc15" : "#ef4444"));
    const mid = FL[f].line[Math.floor(FL[f].line.length / 2)], v = S.loc(mid[0], mid[1], 0.55); flb.at([v.x, v.y, v.z]); flb.set(FL[f].name); setBlock(P.ftyp);
  }
  function paint() {
    const lay = P.lay, W = S.w;
    S.draw({ base: lay === "tect" ? (v, i, j) => TUR[U[j * W + i]] || [200, 200, 200] : lay === "age" ? (v, i, j) => AGR[TU[U[j * W + i]]?.[4] ?? 0] : null, aimag: lay === "elev", water: lay !== "tect",
      top: (c) => { c.save(); c.lineCap = "round";
        if (lay !== "elev") { c.setLineDash([14 * S.LW, 8 * S.LW]); c.strokeStyle = "#111827"; c.lineWidth = 3 * S.LW; S.path(MML); c.stroke(); c.strokeStyle = "#e0f2fe"; S.path(MOL); c.stroke(); c.setLineDash([]); }
        c.strokeStyle = "#b91c1c"; c.lineWidth = 3.4 * S.LW; for (const f of FL) { S.path(f.line); c.stroke(); } c.restore(); } });
    if (lay === "tect") swatches(ov, "Тектоникийн бүдүүвч", TU.map((u) => [u[5], u[2]]), 2);
    else if (lay === "age") swatches(ov, "Чулуулгийн нас (бүдүүвч)", AGE.map((a) => [a[0], a[2]]), SM ? 2 : 1);
    else swatches(ov, "Өндөршил ба идэвхтэй хагарал", [["< 1000 м", hypHex(800)], ["1500", hypHex(1500)], ["2500", hypHex(2500)], ["> 3500", hypHex(3800)], ["Хагарал", "#b91c1c"]]);
  }
  function chart() {
    if (P.cht === "age") { const c = AGE.map(() => 0); for (const s of st.smp) c[TU[s[2]][4]]++; X.chartCfg({ x: "Чулуулгийн нас", y: "Дээжийн тоо" }); X.bars(AGE.map((a, q) => [a[0].split(" ")[0], c[q], a[2]])); }
    else { X.chartCfg({ x: "Хагарал", y: "Урт, км" }); X.bars(st.flt.map(([f]) => [FL[f].name.split(" ")[0], +flen[f].toFixed(0), "#ef4444"])); }
  }
  function sample() {
    probe(); if (!pv.inside) { X.note("Цэг Монголын хилээс гадна байна", true); return; } if (st.smp.length >= 30) { X.note("Хамгийн ихдээ 30 дээж", true); return; }
    st.smp.push([+pv.ll[0].toFixed(2), +pv.ll[1].toFixed(2), pv.u]); const u = TU[pv.u];
    X.row([st.smp.length, llS(pv.ll), u[1], AGE[u[4]][0], u[3], FL[pv.fb].name, nf(pv.fd, 0)]);
    const m = smpPins[st.smp.length - 1] || (smpPins[st.smp.length - 1] = S.pin(u[2], 0.7)); S.recolorPin(m, u[2]); S.put(m, pv.ll[0], pv.ll[1]); if (P.cht === "age") chart(); X.step(2);
  }
  function measure() {
    const f = +P.flt, i = st.flt.findIndex((q) => q[0] === f); if (i >= 0) st.flt.splice(i, 1); st.flt.push([f, P.ftyp]);
    X.row([`Х${st.flt.length}`, FL[f].name, `${nf(flen[f], 0)} км`, `суналт ${nf(fstr[f], 0)}°`, FOPT.find((o) => o[0] === P.ftyp)[1], "—", "—"]);
    X.note(`${FL[f].name}: урт ${nf(flen[f], 0)} км, суналт ${nf(fstr[f], 0)}°`); setBlock(P.ftyp); if (P.cht === "flt") chart(); X.step(4);
  }
  function score() {
    const ages = new Set(st.smp.map((s) => TU[s[2]][4])), us = new Set(st.smp.map((s) => s[2])), right = st.flt.filter(([f, t]) => fType(FL[f].name)[1] === t);
    const c1 = st.smp.length >= 6, c2 = ages.size >= 4, c3 = us.has(1) && us.has(2) && us.has(3), c4 = st.flt.length >= 4, c5 = right.length >= 4, c6 = st.lays.length >= 3;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 10 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0) + (c6 ? 10 : 0);
    const ft = st.flt.map(([f, t]) => { const r = fType(FL[f].name); return `${FL[f].name.split(" ")[0]} ${nf(flen[f], 0)} км, ${nf(fstr[f], 0)}° — ${r[1] === t ? "✓" : "✗"} ${r[2]}`; }).join("; ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${st.smp.length} дээж (≥ 6, 20)<br>${ok(c2)} ${ages.size} насны бүлгээс дээж авсан (≥ 4, 20)<br>` +
      `${ok(c3)} Хойд, өмнөд атираат хэсэг ба Монгол-Охотын бүс гурвуулангаас дээж (10)<br>${ok(c4)} ${st.flt.length} хагарал хэмжсэн (≥ 4, 20)<br>` +
      `${ok(c5)} Хагарлын төрлийг ${right.length}-д нь зөв тодорхойлсон (≥ 4, 20)${ft ? ` — ${ft}` : ""}<br>${ok(c6)} Гурван давхаргыг бүгдийг үзсэн (10)<br>` +
      "Лавлах: баруун, төв Монголын хагарлууд Энэтхэг–Евразийн мөргөлдөөний шахалтаар (ЗЗ–ББ чиглэл) суналтын шилжилт, түлхэлт; Хөвсгөл — Байгалийн рифтийн сунал. " +
      "Гадаргын тасралтын урт (ойролцоо): Болнай ~375 км, Говь-Алтай (1957) ~260 км, Цэцэрлэг ~130 км, Могод ~45 км. Тектоникийн хил — бүдүүвч.");
    X.step(5);
  }
  function sync() { st.smp.forEach((s, q) => { const m = smpPins[q] || (smpPins[q] = S.pin(TU[s[2]][2], 0.7)); S.recolorPin(m, TU[s[2]][2]); S.put(m, s[0], s[1]); });
    for (let q = st.smp.length; q < smpPins.length; q++) smpPins[q].visible = false; probe(); fault(); paint(); chart(); }
  return {
    title: "Монгол орны геологийн бүтэц: тектоникийн бүс, чулуулгийн нас, идэвхтэй хагарал",
    goal: "Монгол орны 3D рельеф дээр <b>тектоникийн бүдүүвч</b> (Төв Азийн атираат бүсийн хойд ба өмнөд хэсэг, <b>Монгол-Охотын бүс</b>, прекембрийн массив, мезозой, " +
      "кайнозойн хотгор, базальт) ба <b>чулуулгийн насны бүдүүвч зураг</b>-ийг судалж дээж бүртгэх; гол <b>хагарлын</b> урт, суналтыг хэмжиж, төрлийг геологийн блокоор тодорхойлох.",
    kit: ["Монголын 3D рельеф", "Тектоникийн бүдүүвч зураг (7 нэгж)", "Чулуулгийн насны бүдүүвч (5 бүлэг)", "Идэвхтэй хагарал (6)", "Геологийн блок диаграмм", "Дээж авах цэг (дарж сонгоно)"],
    theory: "<b>Төв Азийн атираат бүс</b> — Сибирийн ба Хойд Хятадын платформын хооронд палеозойд далай хаагдаж, арлын нум, микротивүүд нэгдсэн нугалаат бүс; Монгол бүхэлдээ түүнд " +
      "орно. <b>Гол Монголын хэрчлээс</b> (тасархай шугам) хойд (эрт палеозой, «каледон») ба өмнөд (хожуу палеозой, «герцин») хэсгийг заагладаг.<br>" +
      "<b>Монгол-Охотын бүс</b> — Хангайгаас Хэнтий, Онон хүртэл ЗЗ чиглэлтэй, девон–юрын турбидит, гранитоор тогтсон, юра–цэрдийн үед хаагдсан далайн ул мөр.<br>" +
      "<b>Хагарлын төрөл:</b> хэвийн — сунал (дээд жигүүр доош), урвуу/түлхэлт — шахалт (дээд жигүүр дээш), суналтын шилжилт — хэвтээ шилжилт. Суналт = хагарлын шугамын " +
      "азимут (0–180°). Бүх хил <b>бүдүүвч, сургалтын</b>.",
    safety: "Геологийн маршрутад: эгц хад, нуранги, хагарлын бүсийн сул чулуулагт болгоомжтой; дээж цохиход нүдний шил, бээлий; ганцаар явахгүй. Уурхай, ордын талбайд зөвшөөрөлгүй орохгүй.",
    steps: ["«Тектоник», «Чулуулгийн нас», «Өндөршил» давхаргыг сольж харна.", "Газрын зураг дээр дарж цэг сонгоод «Дээж авах» — нэгж, нас, чулуулаг, ойрын хагарлыг бүртгэнэ.",
      "Хойд, өмнөд атираат хэсэг ба Монгол-Охотын бүсээс, 4-өөс доошгүй насны бүлгээс дээж авна.", "Хагарлыг сонгож, төрлийг таамаглан блокоор харна.",
      "«Хагарал хэмжих» — урт, суналтыг 4-өөс доошгүй хагарлаар бүртгэнэ.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "lay", n: "Давхарга", opts: [["tect", "Тектоникийн бүдүүвч"], ["age", "Чулуулгийн нас"], ["elev", "Өндөршил + хагарал"]], v: "tect" },
      { k: "lon", n: "Цэгийн уртраг", u: "°", min: 87.8, max: 119.9, step: 0.1, v: 104.5 },
      { k: "lat", n: "Цэгийн өргөрөг", u: "°", min: 41.7, max: 52.1, step: 0.1, v: 47.4 },
      { k: "flt", n: "Хагарал", opts: FL.map((f, q) => [q, f.name]), v: 0 },
      { k: "ftyp", n: "Хагарлын төрөл (таамаг)", opts: FOPT, v: "strike" },
      { k: "cht", n: "График", opts: [["age", "Дээжийн насны тархалт"], ["flt", "Хэмжсэн хагарлын урт"]], v: "age" },
    ],
    actions: [{ k: "smp", n: "Дээж авах", icon: "plus", pri: true }, { k: "mea", n: "Хагарал хэмжих", icon: "search" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Чулуулгийн нас", y: "Дээжийн тоо", type: "line", series: [] },
    cols: ["№", "Цэг / хагарал", "Нэгж / урт", "Нас / суналт", "Чулуулаг / төрөл", "Ойрын хагарал", "Зай, км"],
    view: mapView(K, { w: 15.8, tx: 0.7, ws: 13, txs: -0.05 }),
    reset() { st.seed = seed0(); st.smp = []; st.flt = []; st.lays = [P.lay]; X.clearRows(); X.result(null); sync(); },
    onParam(k) {
      if (k === "lay") { uniq(st.lays, P.lay, 3); paint(); X.step(0); }
      else if (k === "lon" || k === "lat") { probe(); X.step(1); }
      else if (k === "flt" || k === "ftyp") { fault(); X.step(3); }
      else if (k === "cht") chart();
    },
    onAction(k) { if (k === "smp") sample(); else if (k === "mea") measure(); else if (k === "chk") score(); },
    read: () => { const f = +P.flt; return [["Цэг", pv?.inside ? llS(pv.ll) : "хилээс гадна"], ["Тектоник нэгж", pv?.inside ? TU[pv.u][1] : "—"], ["Чулуулгийн нас", pv?.inside ? AGE[TU[pv.u][4]][0] : "—"],
      ["Ойрын хагарал", pv?.inside ? `${FL[pv.fb].name.split(" ")[0]} · ${nf(pv.fd, 0)} км` : "—"], ["Сонгосон хагарлын урт", nf(flen[f], 0), "км"], ["Суналт (азимут)", nf(fstr[f], 0), "°"],
      ["Дээж / хагарал", `${st.smp.length} / ${st.flt.length}`]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, smp: st.smp, flt: st.flt, lays: st.lays }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.smp = (Array.isArray(s.smp) ? s.smp.slice(0, 30) : []).filter((p) => Array.isArray(p) && p.length >= 3).map((p) => [num(p[0], 87, 121, 100), num(p[1], 41, 53, 47), Math.round(num(p[2], 0, 6, 1))]);
      st.flt = (Array.isArray(s.flt) ? s.flt.slice(0, FL.length) : []).filter((p) => Array.isArray(p) && p.length >= 2)
        .map((p) => [Math.round(num(p[0], 0, FL.length - 1, 0)), oneOf(p[1], ["normal", "reverse", "strike"], "strike")]);
      st.lays = (Array.isArray(s.lays) ? s.lays : []).filter((v) => LAYS.includes(v)).slice(0, 3); sync();
    },
    dispose() {},
  };
};

/* ======================= mtn — уулсын систем ======================= */
const ORG = [["blk", "Блок-хагарлын, залуу (кайнозойн) өргөгдөл"], ["dome", "Бөмбөгөр өргөгдөл, базальтын бүрхэвчтэй"], ["old", "Эртний гранит, мезозойн атираа, элэгдэж намссан"]];
const MRG = [[0, "Монгол Алтай", "blk", "#7c3aed"], [2, "Хангай", "dome", "#15803d"], [3, "Хэнтий", "old", "#0e7490"]];
const ELC = [0, 1000, 1500, 2000, 2500, 3000, 3500, 5000], ELN = ["< 1", "1–1.5", "1.5–2", "2–2.5", "2.5–3", "3–3.5", "> 3.5"];
M.mtn = (X, K, B, G, D) => {
  const MN = D.MN, P = X.p, SM = K.small, ov = ovl(X, K), NP = 160, RL = MRG.map((r) => MN.ranges[r[0]]);
  const st = { seed: seed0(), log: [], pk: [], org: [-1, -1, -1], hist: [] };
  let prof = null; const HC = [];
  const S = mnMap(X, K, G, D, { at: [0, 0, 0.3], pick: (i, j) => onPick(S.ll(i, j)), tag: "Монгол орны рельеф — дарж хөндлөн огтлолын байрлалыг сонгоно" });
  const curt = curtain(K, S, NP, "#f97316"), lE = K.label("", [0, -9, 0], { cls: "hot" }), lS = K.label("", [0, -9, 0], { wide: true });
  const PK = MRG.map(() => []);
  MN.peaks.forEach((p) => { let b = -1, bd = 170; RL.forEach((r, q) => { const d = lineKm(p.at[0], p.at[1], r.line); if (d < bd) { bd = d; b = q; } }); if (b >= 0) PK[b].push(p); });
  const PL = PK.map((list) => peakLabels(K, S, list, { keep: 2 }));
  const dl = RL.map((r) => densify(r.line, 201));
  function onPick(ll) {
    const r = +P.rng; let b = 0, bd = Infinity; dl[r].forEach((p, q) => { const d = (p[0] - ll[0]) ** 2 + (p[1] - ll[1]) ** 2; if (d < bd) { bd = d; b = q; } });
    X.setParam("typ", "cross"); X.setParam("pos", clamp(Math.round(b / 2), 5, 95)); build(); X.step(1);
  }
  function hist(r) {
    if (HC[r]) return HC[r]; const line = RL[r].line, bw = 3 * RL[r].w, c = new Float64Array(ELC.length - 1), mask = new Uint8Array(S.g.a.length); let a = 0, zs = 0, mx = -Infinity, h25 = 0, h30 = 0;
    for (let k = 0; k < mask.length; k++) { const z = S.g.a[k]; if (z !== z) continue; const q = S.ll(k % S.w, Math.floor(k / S.w)); if (lineKm(q[0], q[1], line) > bw) continue;
      const A = S.info.A[Math.floor(k / S.w)]; mask[k] = 1; a += A; zs += A * z; if (z > mx) mx = z; if (z >= 2500) h25 += A; if (z >= 3000) h30 += A; const ci = GK.classOf(z, ELC); if (ci >= 0) c[ci] += A; }
    return (HC[r] = { a, mean: zs / (a || 1), mx, h25, h30, mask, pc: Array.from(c, (v) => v / (a || 1) * 100) });
  }
  function pts() {
    const r = +P.rng; if (P.typ === "along") return densify(RL[r].line, NP);
    const L0 = dl[r], q = Math.round(clamp(+P.pos, 5, 95) / 100 * 200), a = L0[Math.max(0, q - 3)], b = L0[Math.min(200, q + 3)], c0 = L0[q], cx = Math.cos(c0[1] * D2R) * KMD;
    let tx = (b[0] - a[0]) * cx, ty = (b[1] - a[1]) * KMD; const n = Math.hypot(tx, ty) || 1; tx /= n; ty /= n; let nx = -ty, ny = tx; if (ny < 0) { nx = -nx; ny = -ny; }
    const Lk = +P.len, out = []; for (let s = 0; s < NP; s++) { const d = Lk * (0.5 - s / (NP - 1)); out.push([c0[0] + nx * d / cx, c0[1] + ny * d / KMD]); } return out;
  }
  function build() {
    const r = +P.rng, p = pts(), zs = p.map((q) => S.elev(q[0], q[1])), ds = [0]; for (let s = 1; s < p.length; s++) ds.push(ds[s - 1] + hav(p[s - 1], p[s]));
    let mx = -Infinity, mn = Infinity, sz = 0, nz = 0, g1 = 0, d1 = 0, g2 = 0, d2 = 0, kx = 0;
    for (let s = 0; s < p.length; s++) { const z = zs[s]; if (z !== z) continue; nz++; sz += z; if (z > mx) { mx = z; kx = s; } if (z < mn) mn = z;
      if (s && zs[s - 1] === zs[s - 1]) { const dd = ds[s] - ds[s - 1], dz = Math.abs(z - zs[s - 1]); if (s < p.length / 2) { g1 += dz; d1 += dd; } else { g2 += dz; d2 += dd; } } }
    prof = { r, typ: P.typ, p, zs, ds, mx: nz ? mx : NaN, mn: nz ? mn : NaN, mean: nz ? sz / nz : NaN, gr: (g1 + g2) / ((d1 + d2) || 1), g1: g1 / (d1 || 1), g2: g2 / (d2 || 1), Lk: ds[ds.length - 1], kx };
    curt.set(p, zs); const top = S.loc(p[kx][0], p[kx][1], 0.55); lE.at([top.x, top.y, top.z]); lE.set(`${nfi(prof.mx)} м`);
    const e0 = S.loc(p[0][0], p[0][1], 0.45); lS.at([e0.x, e0.y, e0.z]); lS.set(P.typ === "along" ? "эх" : "хойд зах");
    PL.forEach((list, q) => list.forEach((o) => { o.m.visible = q === r; o.l.show(q === r); }));
    paint(); chart();
  }
  function paint() {
    const r = +P.rng, H = hist(r), m = H.mask, W = S.w, col = h2r(MRG[r][3]);
    S.draw({ base: (v, i, j) => { const c0 = hyp(v); if (m[j * W + i]) return c0; const g = (c0[0] + c0[1] + c0[2]) / 3; return [lerp(c0[0], g, 0.5) * 0.82, lerp(c0[1], g, 0.5) * 0.82, lerp(c0[2], g, 0.5) * 0.82]; },
      top: (c) => { c.save(); c.setLineDash([12 * S.LW, 7 * S.LW]); c.strokeStyle = r2h(col); c.lineWidth = 3 * S.LW; S.path(RL[r].line); c.stroke(); c.restore(); } });
    lbar(ov, SM ? `${MRG[r][1]}, м` : `Өндөршил, м — ${MRG[r][1]} (тодруулсан бүс)`, hyp, 500, 4400);
  }
  function chart() {
    const r = +P.rng;
    if (P.cht === "hist") { const H = hist(r); uniq(st.hist, r, 3); X.chartCfg({ x: "Өндрийн шат, км", y: "Талбайн хувь, %" });
      X.bars(ELN.map((n, q) => [n, +H.pc[q].toFixed(1), hypHex((ELC[q] + Math.min(ELC[q + 1], 4400)) / 2)])); X.step(3); return; }
    X.bars(null); X.chartCfg({ x: P.typ === "along" ? "Зай, км (нурууны дагуу)" : "Зай, км (хойд захаас)", y: "Өндөр, м", series: [{ n: `${MRG[r][1]} — профиль`, c: MRG[r][3] }] });
    X.plotSet(0, prof.p.map((_, s) => [+prof.ds[s].toFixed(1), prof.zs[s]]).filter((q) => q[1] === q[1]).map((q) => [q[0], Math.round(q[1])]));
  }
  function record() {
    const r = +P.rng, f = prof; if (!(f.mx === f.mx)) { X.note("Профиль хилээс гадна байна", true); return; }
    st.log.push([r, P.typ === "along" ? 1 : 0, +P.pos, Math.round(f.Lk), Math.round(f.mx), Math.round(f.mean), +f.gr.toFixed(1)]); if (st.log.length > 40) st.log.shift();
    X.row([MRG[r][1], P.typ === "along" ? "дагуу" : `хөндлөн ${P.pos} %`, nf(f.Lk, 0), nfi(f.mx), nfi(f.mean), nfi(f.mx - f.mn), nf(f.gr, 1), P.typ === "along" ? "—" : `${nf(f.g1, 1)} / ${nf(f.g2, 1)}`]);
    X.note(`Бүртгэв: ${MRG[r][1]} — хамгийн өндөр ${nfi(f.mx)} м, дундаж налуу ${nf(f.gr, 1)} м/км`); X.step(P.typ === "along" ? 2 : 1);
  }
  function peaks() {
    const r = +P.rng; uniq(st.pk, r, 3); const list = PK[r];
    if (!list.length) { K.ui(""); return; }
    K.ui(`<div class="lab-tbl"><table><tr><th>Оргил (${MRG[r][1]})</th><th>Лавлах, м</th><th>DEM, м</th><th>Зөрүү, м</th></tr>` +
      list.map((p) => { const z = S.elev(p.at[0], p.at[1]); return `<tr><td>${KIT.esc(p.name)}</td><td>${nfi(p.h)}</td><td>${nfi(z)}</td><td>${nfi(z - p.h)}</td></tr>`; }).join("") + "</table></div>");
    X.note(`${MRG[r][1]}: ${list.length} оргил — DEM-ийн утга нүдний дундаж тул оргилоос бага`); X.step(2);
  }
  function score() {
    const cr = new Set(st.log.filter((l) => !l[1]).map((l) => l[0])), ty = new Set(st.log.map((l) => l[1])), orc = st.org.filter((o, q) => o >= 0 && ORG[o][0] === MRG[q][2]).length;
    const c1 = cr.size >= 3, c2 = ty.size >= 2, c3 = st.pk.length >= 2, c4 = st.hist.length >= 3, sc = (c1 ? 25 : 0) + (c2 ? 10 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + orc * 10;
    const sum3 = MRG.map((m, q) => { const H = hist(q); return `${m[1]}: дундаж ${nfi(H.mean)} м, > 2 500 м ${nfi(H.h25 / 1000)} мян. км², оргил ${nfi(Math.max(...PK[q].map((p) => p.h), H.mx))} м`; }).join("; ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Гурван нурууны хөндлөн профилийг бүртгэсэн: ${cr.size}/3 (25)<br>${ok(c2)} Хөндлөн ба дагуу профиль хоёуланг нь (10)<br>` +
      `${ok(c3)} ${st.pk.length} нурууны оргилын хүснэгт (≥ 2, 20)<br>${ok(c4)} Өндрийн хуваарилалтыг ${st.hist.length} нуруугаар үзсэн (3, 15)<br>` +
      `${ok(orc === 3)} Үүслийн таамаг: ${orc}/3 зөв (тус бүр 10) — Алтай: блок-хагарлын залуу өргөгдөл; Хангай: бөмбөгөр өргөгдөл, базальт; Хэнтий: эртний гранит, элэгдсэн дунд уул<br>` +
      `${sum3}.<br>Лавлах: Хүйтэн оргил 4 374 м, Отгонтэнгэр 4 008 м, Асралт хайрхан 2 800 м. DEM-ийн нүд ~${nf(S.g.cell / 1000, 0)} км тул оргил, хавцал гөлгөрнө (ойролцоо).`);
    X.step(5);
  }
  return {
    title: "Монгол орны уулсын систем: Алтай, Хангай, Хэнтийн профиль, оргил, өндрийн хуваарилалт",
    goal: "Монгол орны 3D рельеф дээр <b>Монгол Алтай, Хангай, Хэнтий</b>-н нурууг хөндлөн ба дагуу <b>профиль</b>-оор огтолж (3D зүсэлтийн хана), хамгийн өндөр цэг, өндрийн зөрүү, " +
      "налуу, хоёр энгэрийн ялгааг хэмжих; <b>оргилын хүснэгт</b> ба <b>өндрийн хуваарилалт</b>-ыг харьцуулж, нуруу бүрийн <b>үүсэл</b>-ийг тодорхойлох.",
    kit: ["Монголын 3D рельеф (DEM)", "Профилийн зүсэлтийн хана (160 цэг)", "Нурууны тэнхлэгийн шугам (3)", "Оргилын лавлах өндөр (13)", "Өндрийн шатны гистограм"],
    theory: "<b>Профиль</b> — шугамын дагуух өндрийн муруй: z(d). Дундаж налуу = Σ|Δz| / Σd (м/км); хоёр энгэрийн налуугийн ялгаа нурууны тэгш бус байдлыг заана.<br>" +
      "<b>Монгол Алтай</b> — ЗБ–ЗЗ чиглэлтэй, урт 900 гаруй км, Энэтхэг–Евразийн мөргөлдөөний алсын шахалтаар кайнозойд хагарлын дагуу блокоор өргөгдсөн; өндөр, эгц, мөсөн голтой.<br>" +
      "<b>Хангай</b> — бөмбөгөр хэлбэрийн өргөгдөл (мантийн дулааны нөлөө гэж үздэг), кайнозойн базальт, хуучин тэгшилгээний гадарга; Отгонтэнгэр 4 008 м.<br>" +
      "<b>Хэнтий</b> — мезозойн гранит, Монгол-Охотын бүсийн атираа, удаан элэгдсэн дугуйвтар дунд уул, тайга; Асралт хайрхан 2 800 м.<br>" +
      "DEM, тэнхлэгийн шугам — <b>ойролцоо, сургалтын</b>.",
    safety: "Өндөр ууланд (3 000 м-ээс дээш) уулын өвчин, хүйтрэл, нуранги, цасан шуурга — дасан зохицох, бүлгээр явах, цаг агаарын мэдээ авах. Мөсөн гол дээр ан цав тул олс, хамгаалалттай л явна.",
    steps: ["Нурууг сонгож, гадарга дээр дарж (эсвэл байрлалын гулсуураар) хөндлөн огтлолыг байрлуулна.", "Гурван нурууны хөндлөн профилийг «Профиль бүртгэх»-ээр бүртгэж, хоёр энгэрийг харьцуулна.",
      "«Нурууны дагуу» профиль ба «Оргилын хүснэгт»-ийг үзнэ.", "«Өндрийн хуваарилалт» графикаар нуруу бүрийн өндрийн шатыг харьцуулна.",
      "Нуруу бүрийн үүслийг сонгож «Үүсэл бүртгэх».", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "rng", n: "Нуруу", opts: MRG.map((m, q) => [q, m[1]]), v: 0 },
      { k: "typ", n: "Профиль", opts: [["cross", "Хөндлөн огтлол"], ["along", "Нурууны дагуу"]], v: "cross" },
      { k: "pos", n: "Огтлолын байрлал (нурууны дагуу)", u: "%", min: 5, max: 95, step: 1, v: 35 },
      { k: "len", n: "Огтлолын урт", u: "км", min: 200, max: 700, step: 50, v: 400 },
      { k: "cht", n: "График", opts: [["prof", "Профиль"], ["hist", "Өндрийн хуваарилалт"]], v: "prof" },
      { k: "org", n: "Үүслийн таамаг", opts: ORG.map((o, q) => [q, o[1]]), v: 0 },
    ],
    actions: [{ k: "rec", n: "Профиль бүртгэх", icon: "rec", pri: true }, { k: "pk", n: "Оргилын хүснэгт", icon: "search" }, { k: "org", n: "Үүсэл бүртгэх", icon: "tag" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай, км", y: "Өндөр, м", type: "line", series: [{ n: "Профиль", c: "#7c3aed" }] },
    cols: ["Нуруу", "Профиль", "Урт, км", "Хамгийн өндөр, м", "Дундаж, м", "Өндрийн зөрүү, м", "Налуу, м/км", "Хойд / өмнөд энгэр, м/км"],
    view: mapView(K),
    reset() { st.seed = seed0(); st.log = []; st.pk = []; st.org = [-1, -1, -1]; st.hist = []; X.clearRows(); X.result(null); K.ui(""); build(); },
    onParam(k) {
      if (k === "rng" || k === "typ" || k === "pos" || k === "len") { build(); X.step(k === "typ" && P.typ === "along" ? 2 : 0); }
      else if (k === "cht") chart();
    },
    onAction(k) {
      if (k === "rec") record(); else if (k === "pk") peaks();
      else if (k === "org") { const r = +P.rng; st.org[r] = +P.org; X.note(`${MRG[r][1]}: «${ORG[+P.org][1]}» гэж бүртгэв`); X.step(4); }
      else if (k === "chk") score();
    },
    read: () => { const f = prof, H = hist(+P.rng); return [["Профилийн урт", nf(f?.Lk, 0), "км"], ["Хамгийн өндөр (профиль)", nfi(f?.mx), "м"], ["Дундаж өндөр (профиль)", nfi(f?.mean), "м"],
      ["Дундаж налуу", nf(f?.gr, 1), "м/км"], ["Нурууны бүсийн дундаж өндөр", nfi(H.mean), "м"], ["2 500 м-ээс өндөр талбай", nfi(H.h25 / 1000), "мян. км²"],
      ["Үүслийн таамаг", st.org[+P.rng] >= 0 ? ORG[st.org[+P.rng]][1].split(",")[0] : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, pk: st.pk, org: st.org, hist: st.hist }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((l) => Array.isArray(l) && l.length >= 7).map((l) => [Math.round(num(l[0], 0, 2, 0)), l[1] ? 1 : 0, num(l[2], 5, 95, 50),
        num(l[3], 0, 5000, 0), num(l[4], 0, 9000, 0), num(l[5], 0, 9000, 0), num(l[6], 0, 1000, 0)]);
      const ix = (a) => (Array.isArray(a) ? [...new Set(a.map((v) => Math.round(num(v, 0, 2, 0))))].slice(0, 3) : []); st.pk = ix(s.pk); st.hist = ix(s.hist);
      st.org = [0, 1, 2].map((q) => Math.round(num(Array.isArray(s.org) ? s.org[q] : -1, -1, 2, -1)));
      build(); if (st.pk.includes(+P.rng)) peaks(); else K.ui("");
    },
    dispose() {},
  };
};

/* ======================= dem — өндөршлийн загвар ======================= */
const DNS = [64, 96, 128, 192, 256];
M.dem = (X, K, B, G, D) => {
  const MN = D.MN, P = X.p, SM = K.small, ov = ovl(X, K), REFM = 1580, RH = MN.peaks[0], RL = MN.lowest, VIEWS = ["hyp", "cls", "shade"], CHS = ["curve", "bars"];
  const st = { seed: seed0(), log: [], probes: 0, views: [], chs: [], steps: [], hi: 0, lo: 0 };
  let S = null, sN = 0, sHx = 0, ds = null, pv = null, pin = null, pHi = null, pLo = null;
  const lbl = X.label("", [0, 0, 0], { cls: "hot" }), lHi = K.label("", [0, -9, 0], { cls: "hot" }), lLo = K.label("", [0, -9, 0], { cls: "hot" }), lRH = K.label("", [0, -9, 0], { wide: true }),
    lRL = K.label("", [0, -9, 0], { wide: true }), lH3 = K.label("Өндрийн шатны талбай, % (3D гистограм)", [0, 2.6, -3.05], { wide: true });
  const cols = K.inst(K.boxGeo(), 20, { r: 0.6 });
  const cellKm = () => (S ? S.g.cell / 1000 : NaN);
  function build() {
    const n = +P.n, hx = +P.hx; if (S && n === sN && hx === sHx) return false; S?.dispose(); sN = n; sHx = hx;
    S = mnMap(X, K, G, D, { n, hx, at: [0, 0, 0.45], pick: (i, j) => { const q = S.ll(i, j); X.setParam("lon", +q[0].toFixed(1)); X.setParam("lat", +q[1].toFixed(1)); st.probes++; probe(); X.step(4); },
      tag: "Монгол орны DEM — дарж цэгийн өндрийг уншина" });
    pin = S.pin("#f8fafc", 1.3); pHi = S.pin("#dc2626", 1.1); pLo = S.pin("#2563eb", 1.1);
    const rp = S.pin("#7c2d12", 0.8), rl = S.pin("#1e3a8a", 0.8); S.put(rp, RH.at[0], RH.at[1]); S.put(rl, RL.at[0], RL.at[1]);
    let v = S.loc(RH.at[0], RH.at[1], 0.95); lRH.at([v.x, v.y, v.z]); lRH.set(`${RH.name.split(" (")[0]} ${nfi(RH.h)} м (лавлах)`);
    v = S.loc(RL.at[0], RL.at[1], 0.6); lRL.at([v.x, v.y, v.z]); lRL.set(`${RL.name.split(" (")[0]} ${nfi(RL.h)} м (лавлах)`);
    analyze(); return true;
  }
  function analyze() {
    const g = S.g, I = S.info, A = g.a, W = S.w, arr = []; let sa = 0, sz = 0, mx = -Infinity, mn = Infinity, kx = -1, kn = -1, a2 = 0;
    for (let k = 0; k < A.length; k++) { const z = A[k]; if (z !== z) continue; const a = I.A[Math.floor(k / W)]; sa += a; sz += a * z; arr.push([z, a]); if (z >= 2000) a2 += a;
      if (z > mx) { mx = z; kx = k; } if (z < mn) { mn = z; kn = k; } }
    arr.sort((p, q) => q[0] - p[0]); const curve = []; let cum = 0, med = NaN, nx = 0;
    for (let q = 0; q < arr.length; q++) { cum += arr[q][1]; const f = cum / sa * 100; if (med !== med && f >= 50) med = arr[q][0];
      if (f >= nx || q === arr.length - 1) { curve.push([+f.toFixed(2), Math.round(arr[q][0])]); nx += 2; } }
    curve.unshift([0, Math.round(mx)]);
    const step = +P.step, edges = []; for (let z = 500; z < 4500; z += step) edges.push(z); edges.push(4500);
    const cls = edges.slice(0, -1).map((lo, q) => ({ lo, hi: edges[q + 1], a: 0 })); for (const [z, a] of arr) { const c = GK.classOf(clamp(z, 500, 4500), edges); if (c >= 0) cls[c].a += a; }
    cls.forEach((c) => (c.p = c.a / sa * 100)); const mean = sz / sa;
    ds = { mean, med, mx, mn, kx, kn, HI: (mean - mn) / ((mx - mn) || 1), sa, cls, curve, p2: a2 / sa * 100, edges };
    paint(); chart(); hist3(); probe(); marks();
  }
  function marks() {
    const ll = (k) => S.ll(k % S.w, Math.floor(k / S.w));
    if (st.hi) { const q = ll(ds.kx); S.put(pHi, q[0], q[1]); const v = S.loc(q[0], q[1], 0.8); lHi.at([v.x, v.y, v.z]); lHi.set(`DEM max ${nfi(ds.mx)} м`); lHi.show(true); }
    else { pHi.visible = false; lHi.show(false); }
    if (st.lo) { const q = ll(ds.kn); S.put(pLo, q[0], q[1]); const v = S.loc(q[0], q[1], 0.8); lLo.at([v.x, v.y, v.z]); lLo.set(`DEM min ${nfi(ds.mn)} м`); lLo.show(true); }
    else { pLo.visible = false; lLo.show(false); }
  }
  function paint() {
    const v = P.view, e = ds.edges;
    const fn = v === "cls" ? (z) => { const c = GK.classOf(clamp(z, 500, 4500), e); return hyp(c < 0 ? z : (e[c] + e[c + 1]) / 2); } : v === "shade" ? () => [214, 210, 204] : null;
    S.draw({ base: fn, water: v !== "shade" });
    if (v === "cls") lbar(ov, SM ? `Өндрийн шат ${P.step} м` : `Өндрийн шат, ${P.step} м-ийн алхам`, (z) => { const c = GK.classOf(clamp(z, 500, 4500), e); return hyp(c < 0 ? z : (e[c] + e[c + 1]) / 2); }, 500, 4500);
    else if (v === "shade") ovText(ov, "Сүүдэрлэлт (нар: 315°, 45°)", `Нүд ≈ ${nf(cellKm(), 1)} км · босоо өсгөлт ×${P.hx}`);
    else lbar(ov, SM ? "Өндөршил, м" : "Өндөршил, м (гипсометрийн өнгө)", hyp, 500, 4400);
  }
  function chart() {
    if (P.cht === "bars") { X.chartCfg({ x: "Өндрийн шатны доод хил, км", y: "Талбайн хувь, %" }); X.bars(ds.cls.map((c) => [nf(c.lo / 1000, c.lo % 1000 ? 2 : 1), +c.p.toFixed(2), hypHex((c.lo + c.hi) / 2)])); return; }
    X.bars(null); X.chartCfg({ x: "Талбайн хувь (тухайн өндрөөс дээш), %", y: "Өндөр, м", 
      series: [{ n: "Гипсометрийн муруй", c: "#92400e" }, { n: "DEM-ийн дундаж", c: "#2563eb" }, { n: "Лавлах дундаж 1 580 м", c: "#16a34a" }] });
    X.plotSet(0, ds.curve); X.plotSet(1, [[0, Math.round(ds.mean)], [100, Math.round(ds.mean)]]); X.plotSet(2, [[0, REFM], [100, REFM]]);
  }
  function hist3() {
    const n = ds.cls.length, W = 10.8, bw = W / n; let q = 0;
    for (; q < n; q++) { const c = ds.cls[q], hh = Math.max(0.01, c.p / 100 * 5.5); cols.set(q, -W / 2 + bw * (q + 0.5), 0, -3.05, bw * 0.78, hh, 0.36); cols.color(q, hypHex((c.lo + c.hi) / 2)); }
    for (; q < 20; q++) cols.hide(q);
  }
  function probe() {
    const lon = +P.lon, lat = +P.lat, inside = MN.inside(lon, lat), z = inside ? S.elev(lon, lat) : NaN, c = GK.classOf(clamp(z, 500, 4500), ds.edges); pv = { ll: [lon, lat], inside, z, c };
    if (inside) { S.put(pin, lon, lat); const v = S.loc(lon, lat, 0.85); lbl.pos = [v.x, v.y, v.z]; lbl.set(`${nfi(z)} м`); lbl.show(true); } else { pin.visible = false; lbl.show(false); }
  }
  function record() {
    const n = +P.n; st.log.push([n, Math.round(ds.mean), Math.round(ds.mx), Math.round(ds.mn), +ds.HI.toFixed(3)]); if (st.log.length > 40) st.log.shift();
    X.row([n, nf(cellKm(), 1), nfi(ds.mean), nfi(ds.med), nfi(ds.mx), nfi(ds.mn), nf(ds.HI, 3), nf(ds.p2, 1)]);
    X.note(`Бүртгэв: ${n} нүд (${nf(cellKm(), 1)} км) — дундаж ${nfi(ds.mean)} м, max ${nfi(ds.mx)} м`); X.step(1);
  }
  function score() {
    const ns = new Set(st.log.map((l) => l[0])), last = st.log[st.log.length - 1];
    const c1 = ns.size >= 3, c2 = !!last, c3 = st.chs.length >= 2, c4 = st.steps.length >= 2, c5 = st.hi && st.lo, c6 = st.probes >= 3;
    const sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 20 : 0) + (c6 ? 15 : 0);
    const byN = [...ns].sort((a, b) => a - b).map((n) => { const l = st.log.filter((q) => q[0] === n).pop(); return `${n}: max ${nfi(l[2])}, min ${nfi(l[3])}`; }).join("; ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${ns.size} нягтралаар хэмжсэн (≥ 3, 25)${byN ? ` — ${byN}` : ""}<br>` +
      `${ok(c2)} Дундаж өндрийг лавлахтай харьцуулсан (15)${last ? ` — DEM ${nfi(last[1])} м, лавлах ≈ 1 580 м (${nf((last[1] / REFM - 1) * 100, 0)} %)` : ""}<br>` +
      `${ok(c3)} Гипсометрийн муруй ба өндрийн шатны графикийг хоёуланг нь үзсэн (15)<br>${ok(c4)} 250 ба 500 м-ийн шатаар ангилсан (10)<br>` +
      `${ok(c5)} Хамгийн өндөр ба нам цэгийг олсон (20) — лавлах: ${KIT.esc(RH.name)} ${nfi(RH.h)} м, ${KIT.esc(RL.name)} ~${nfi(RL.h)} м<br>${ok(c6)} ${st.probes} цэгийн өндөр уншсан (≥ 3, 15)<br>` +
      `Гипсометрийн интеграл ${nf(ds.HI, 3)} (0.5-аас бага — өндөрлөг тал давамгай, цөөн өндөр оргил). Бүдүүвч DEM-д уулсын хяр, оргил гөлгөрч, нүд томрох тусам max буурч, ` +
      `min өснө — иймд DEM-ийн дундаж лавлахаас бага гарч болно (ойролцоо, сургалтын).`);
    X.step(5);
  }
  return {
    title: "Монгол орны өндөршлийн загвар (DEM): өндрийн шат, гипсометрийн муруй, дундаж өндөр",
    goal: "Монгол орны <b>өндрийн тоон загвар (DEM)</b>-ийг 5 нягтралаар 3D-д байгуулж, <b>өндрийн шат</b>-аар ангилах, <b>гипсометрийн муруй</b> ба интегралыг тооцох; " +
      "талбайгаар жинлэсэн <b>дундаж өндөр</b>-ийг лавлах ~1 580 м-тэй, <b>хамгийн өндөр ба нам цэг</b>-ийг Хүйтэн оргил, Хөх нууртай харьцуулж, нягтралын нөлөөг тайлбарлах.",
    kit: ["Монголын DEM: 64…256 нүд (38…10 км)", "Гипсометрийн өнгө, өндрийн шат", "Гипсометрийн муруй", "3D гистограм (өндрийн шатны талбай)", "Цэгийн өндөр хэмжигч"],
    theory: "<b>DEM</b> — нүд бүрт өндрийн утгатай растер. Нүдний талбай a = Δλ·Δφ·R²·cos φ (өргөргөөр жинлэнэ). <b>Дундаж өндөр</b> z̄ = Σ z·a / Σ a.<br>" +
      "<b>Гипсометрийн муруй</b> — тухайн өндрөөс дээш орших талбайн хувь (x) ба өндөр (y); <b>гипсометрийн интеграл</b> HI = (z̄ − z<sub>min</sub>)/(z<sub>max</sub> − z<sub>min</sub>).<br>" +
      "<b>Өндрийн шат</b> — өндрийг тогтмол алхмаар (250, 500 м) ангилж талбайг тоолох. Нүд томрох тусам оргил ба хотгорын утга дундажлагдана.<br>" +
      "Лавлах: Монгол орны дундаж өндөр ≈ 1 580 м, хамгийн өндөр цэг Хүйтэн оргил 4 374 м, хамгийн нам цэг Хөх нуур ~560 м. Энэ DEM <b>бүдүүвч, сургалтын</b>.",
    safety: "Компьютерийн ажил. DEM-ийн утгыг барилга, зам, усны төслийн нарийн тооцоонд ашиглахгүй — нарийвчилсан геодезийн хэмжилт хэрэгтэй.",
    steps: ["DEM-ийн нягтрал ба босоо өсгөлтийг сонгож 3D рельефийг харна.", "«Хэмжилт бүртгэх» — 3-аас доошгүй нягтралаар дундаж, max, min, интегралыг бүртгэнэ.",
      "Өндрийн шатыг 250 ↔ 500 м болгож, «Өндрийн шат» зураглал ба графикийг харна.", "«Хамгийн өндөр цэг», «Хамгийн нам цэг»-ийг олж лавлахтай харьцуулна.",
      "Газрын зураг дээр дарж 3-аас доошгүй цэгийн өндрийг уншина.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "n", n: "DEM-ийн нягтрал (нүдний тоо)", opts: DNS.map((n) => [n, `${n} нүд (≈ ${nf(2447 / n, 0)} км)`]), v: G.low ? 128 : 192 },
      { k: "step", n: "Өндрийн шатны алхам", opts: [[250, "250 м"], [500, "500 м"]], v: 500 },
      { k: "view", n: "Зураглал", opts: [["hyp", "Гипсометрийн өнгө"], ["cls", "Өндрийн шат (ангилал)"], ["shade", "Сүүдэрлэлт"]], v: "hyp" },
      { k: "cht", n: "График", opts: [["curve", "Гипсометрийн муруй"], ["bars", "Өндрийн шатны талбай"]], v: "curve" },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 10, max: 80, step: 5, v: 40 },
      { k: "lon", n: "Цэгийн уртраг", u: "°", min: 87.8, max: 119.9, step: 0.1, v: 106.9 },
      { k: "lat", n: "Цэгийн өргөрөг", u: "°", min: 41.7, max: 52.1, step: 0.1, v: 47.9 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "hi", n: "Хамгийн өндөр цэг", icon: "arrow" }, { k: "lo", n: "Хамгийн нам цэг", icon: "drop" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Талбайн хувь, %", y: "Өндөр, м", type: "line", series: [{ n: "Гипсометрийн муруй", c: "#92400e" }] },
    cols: ["Нүд (n)", "Нүд, км", "Дундаж, м", "Медиан, м", "Хамгийн өндөр, м", "Хамгийн нам, м", "Гипс. интеграл", "> 2 000 м, %"],
    view: mapView(K, { tz: 0.1, h: 8.6 }),
    reset() { st.seed = seed0(); st.log = []; st.probes = 0; st.views = [P.view]; st.chs = [P.cht]; st.steps = [+P.step]; st.hi = st.lo = 0; X.clearRows(); X.result(null); if (!build()) analyze(); },
    onParam(k) {
      if (k === "n" || k === "hx") { const n0 = sN; build(); if (k === "n" && n0 !== sN) X.step(0); }
      else if (k === "step") { uniq(st.steps, +P.step, 2); analyze(); X.step(2); }
      else if (k === "view") { uniq(st.views, P.view, 3); paint(); if (P.view === "cls") X.step(2); }
      else if (k === "cht") { uniq(st.chs, P.cht, 2); chart(); }
      else if (k === "lon" || k === "lat") { st.probes++; probe(); X.step(4); }
    },
    onAction(k) {
      if (k === "rec") record();
      else if (k === "hi") { st.hi = 1; marks(); X.note(`DEM-ийн хамгийн өндөр нүд ${nfi(ds.mx)} м — лавлах ${RH.name} ${nfi(RH.h)} м`); X.step(3); }
      else if (k === "lo") { st.lo = 1; marks(); X.note(`DEM-ийн хамгийн нам нүд ${nfi(ds.mn)} м — лавлах ${RL.name} ~${nfi(RL.h)} м`); X.step(3); }
      else if (k === "chk") score();
    },
    read: () => [["Нүдний хэмжээ", nf(cellKm(), 1), "км"], ["Дундаж өндөр", nfi(ds?.mean), "м"], ["Медиан өндөр", nfi(ds?.med), "м"], ["Хамгийн өндөр (DEM)", nfi(ds?.mx), "м"],
      ["Хамгийн нам (DEM)", nfi(ds?.mn), "м"], ["Гипсометрийн интеграл", nf(ds?.HI, 3)], ["Цэгийн өндөр", pv?.inside ? nfi(pv.z) : "хилээс гадна", pv?.inside ? "м" : ""]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, probes: st.probes, views: st.views, chs: st.chs, steps: st.steps, hi: st.hi, lo: st.lo }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((l) => Array.isArray(l) && l.length >= 5).map((l) => [oneOf(l[0], DNS, 192), num(l[1], 0, 5000, 0), num(l[2], 0, 9000, 0),
        num(l[3], 0, 9000, 0), num(l[4], 0, 1, 0)]);
      st.probes = Math.round(num(s.probes, 0, 1e6, 0)); st.views = (Array.isArray(s.views) ? s.views : []).filter((v) => VIEWS.includes(v)).slice(0, 3);
      st.chs = (Array.isArray(s.chs) ? s.chs : []).filter((v) => CHS.includes(v)).slice(0, 2); st.steps = (Array.isArray(s.steps) ? s.steps : []).filter((v) => v === 250 || v === 500).slice(0, 2);
      st.hi = s.hi ? 1 : 0; st.lo = s.lo ? 1 : 0; if (!build()) analyze();
    },
    dispose() {},
  };
};

/* ======================= gobi — говийн газарзүй ======================= */
// ландшафт: [нэр, terrain-ийн төрөл, доод/дээд өндөр (м), байршил, байршлын нэр, гүний усны суурь гүн (м), гүний өсөлт (м/м)] — ойролцоо, сургалтын
const GL = {
  gravel: ["Хайргат тал (говийн тал)", "plain", 1180, 1310, [104.4, 43.6], "Даланзадгадын орчим", 5, 0.3],
  basin: ["Хотгор (хужирлаг нуурын ёроол)", "basin", 1010, 1260, [100.62, 45.05], "Нууруудын хөндий — Орог нуур", 0.4, 0.12],
  dunes: ["Элсэн манхан (Хонгорын элс)", "dunes", 1240, 1320, [102.2, 43.77], "Хонгорын элс", 1.5, 0.16],
}, GLK = Object.keys(GL), glN = (k) => GL[k][0].split(" (")[0];
const SURF = [["Хайрга (говийн хучаас)", "#6b5440"], ["Элс", "#e3ad52"], ["Шавар, хужир", "#ece4d0"], ["Сайр (хуурай гольдрол)", "#a88e68"], ["Ус (булаг, нуур)", "#3b82c4"]];
const SFR = SURF.map((s) => h2r(s[1])), GST = ["Даланзадгад", "Сайншанд", "Замын-Үүд", "Улаанбаатар"];
function camel(s) {
  const c = "#b4875a", d = "#8a6440";
  s.sph(0.16, 0, 0.34, 0, c, { sx: 1.7, sy: 0.75, sz: 0.85 }).sph(0.085, -0.1, 0.46, 0, d, { sy: 1.2 }).sph(0.085, 0.12, 0.46, 0, d, { sy: 1.2 })
    .cyl(0.035, 0.05, 0.3, 0.27, 0.3, 0, c, { rz: -0.7 }).box(0.13, 0.065, 0.07, 0.44, 0.5, 0, c);
  for (const [x, z] of [[-0.16, -0.06], [-0.16, 0.06], [0.17, -0.06], [0.17, 0.06]]) s.cyl(0.022, 0.028, 0.3, x, 0, z, d);
  return s;
}
function gazelle(s) {
  const c = "#caa679", h = "#3f3a33";
  s.sph(0.075, 0, 0.24, 0, c, { sx: 1.6, sy: 0.75, sz: 0.8 }).cyl(0.02, 0.025, 0.14, 0.11, 0.25, 0, c, { rz: -0.5 }).box(0.07, 0.035, 0.035, 0.18, 0.33, 0, c)
    .cyl(0.006, 0.009, 0.09, 0.16, 0.35, 0.012, h, { rz: 0.4 }).cyl(0.006, 0.009, 0.09, 0.16, 0.35, -0.012, h, { rz: 0.4 });
  for (const [x, z] of [[-0.08, -0.03], [-0.08, 0.03], [0.08, -0.03], [0.08, 0.03]]) s.cyl(0.009, 0.011, 0.2, x, 0, z, "#a3825c");
  return s;
}
const wellM3 = (s) => s.cyl(0.07, 0.08, 0.07, 0, 0, 0, "#9ca3af", { seg: 14 }).cyl(0.012, 0.012, 0.3, -0.07, 0, 0, "#7c5a3a").cyl(0.012, 0.012, 0.3, 0.07, 0, 0, "#7c5a3a")
  .cyl(0.01, 0.01, 0.16, 0.08, 0.3, 0, "#7c5a3a", { rz: Math.PI / 2 }).cyl(0.03, 0.025, 0.05, 0, 0.18, 0, "#3f6fb5");
M.gobi = (X, K, B, G, D) => {
  const MN = D.MN, P = X.p, SM = K.small, NW = G.low ? 97 : 129, NH = Math.round(NW * 0.6), CELL = 40 * 128 / (NW - 1), SZ = 9.6, AT = SM ? [0, 0, 0.6] : [1.6, 0, 0.3];
  const st = { seed: seed0(), smp: [], wells: [], prof: [], clim: [] };
  let T = null, g = null, surf = null, sfr = null, dep = null, slp = null, pv = null, pr = null, tKey = "", wl = -Infinity, mk = null, path = null;
  const sax = G.trees(G.low ? 70 : 140, { kind: "saxaul", scale: 0.55 }), ani = [], wellM = [], lbl = X.label("", [0, 0, 0], { cls: "hot" });
  for (let q = 0; q < 2; q++) ani.push(K.put(K.sculpt("gmna-camel", camel), 0, -9, 0, 0, 1.15));
  for (let q = 0; q < 3; q++) ani.push(K.put(K.sculpt("gmna-gaz", gazelle), 0, -9, 0, 0, 1.2));
  const board = G.board(900, 560, { w: SM ? 4.6 : 4.6, at: SM ? [0, 0, -3.4] : [-5.7, 0, -0.6], tilt: SM ? -0.22 : -0.3, title: "Говийн бүсийн байршлын зураг" });
  if (!SM) board.g.rotation.y = 0.38;
  function gen() {
    const L0 = GL[P.land], t = terrain(hash(st.seed, GLK.indexOf(P.land)), { n: NW, kind: L0[1], cell: CELL }), j0 = (NW - NH) >> 1, gg = GK.grid(NW, NH, 0, CELL);
    gg.a.set(t.a.subarray(j0 * NW, (j0 + NH) * NW)); const s = gstats(gg);
    for (let k = 0; k < gg.a.length; k++) gg.a[k] = L0[2] + (gg.a[k] - s.min) / ((s.max - s.min) || 1) * (L0[3] - L0[2]);
    return gg;
  }
  function classify() {
    const L0 = GL[P.land], n = g.a.length, s = gstats(g), N0 = GK.noise(hash(st.seed, 3)), fl = GK.fill(g), ac = GK.acc(fl, GK.d8(fl)), rg = (s.max - s.min) || 1, ak = 70 * (NW / 129) ** 2;
    surf = new Uint8Array(n); sfr = new Float32Array(n); dep = new Float32Array(n); slp = GK.slope(g); wl = P.land === "basin" ? s.min + 0.03 * rg : -Infinity;
    for (let j = 0, k = 0; j < g.h; j++) for (let i = 0; i < g.w; i++, k++) {
      const z = g.a[k], rel = (z - s.min) / rg, nz = N0.fbm(i * 3 / NW * 2.6, j * 3 / NW * 2.6, { oct: 3 }), wet = ac.a[k] > ak;
      dep[k] = Math.max(0, (L0[6] + L0[7] * (z - s.min)) * (wet ? 0.45 : 1) + 1.2 * nz); sfr[k] = clamp((nz - 0.15) / 0.35, 0, 1);
      surf[k] = P.land === "dunes" ? (rel > 0.3 + 0.08 * nz ? 1 : wet ? 3 : rel < 0.12 ? 2 : 0)
        : P.land === "basin" ? (z <= wl ? 4 : rel < 0.13 ? 2 : wet ? 3 : nz > 0.4 ? 1 : 0) : (wet ? 3 : nz > 0.45 ? 1 : 0);
    }
  }
  // өнгө: ангийн өнгийг элсний бутархай (sfr)-тай зөөлөн холино — нүдний дөрвөлжин хил харагдахгүй
  const colorFn = (z, i, j) => { const k = j * g.w + i, s0 = surf[k], c = SFR[s0], e = SFR[1], t = s0 === 0 || s0 === 3 ? sfr[k] * 0.85 : 0, v = 0.92 + 0.16 * (hash(k, 5) / 4294967296);
    return [0, 1, 2].map((q) => (c[q] + (e[q] - c[q]) * t) * v); };
  const pickFn = (i, j) => { X.setParam("px", Math.round(i / (g.w - 1) * 100)); X.setParam("pz", Math.round(j / (g.h - 1) * 100)); probe(); X.step(1); };
  function build() {
    g = gen(); classify(); const key = String(P.hx);
    if (!T || key !== tKey) {
      T?.dispose(); tKey = key; path = null;
      T = G.terrain(g, { size: SZ, hx: +P.hx, at: AT, color: colorFn, pick: pickFn, tag: "Говийн ландшафт — дарж түүвэр, худгийн цэг сонгоно" }); mk = T.mark(0, 0, "#f8fafc", 1.1);
    } else { T.set(g, { rebase: true }); T.recolor(colorFn); }
    T.sea(wl > -Infinity ? wl + 0.6 : null);
    const R = rx(hash(st.seed, 7, GLK.indexOf(P.land))); let q = 0;
    for (let t = 0; t < 6000 && q < sax.count; t++) {
      const i = Math.floor(R() * g.w), j = Math.floor(R() * g.h), k = j * g.w + i;
      if (surf[k] === 2 || surf[k] === 4 || dep[k] > 9 || R() > 1 - dep[k] / 10) continue;
      const v = T.c2w(i, j); sax.set(q++, v.x, v.y, v.z, 0.7 + 0.6 * R(), (R() - 0.5) * 0.5);
    }
    for (; q < sax.count; q++) sax.hide(q);
    ani.forEach((m) => { for (let t = 0; t < 200; t++) { const i = 6 + Math.floor(R() * (g.w - 12)), j = 4 + Math.floor(R() * (g.h - 8)); if (surf[j * g.w + i] === 4) continue;
      const v = T.c2w(i, j); m.position.set(v.x, v.y, v.z); m.rotation.y = R() * 6.28; break; } });
    wells(); mapBoard(); prof(); probe(); chart();
  }
  function wells() {
    const W0 = st.wells.filter((w) => w[0] === P.land);
    W0.forEach((w, q) => { const m = wellM[q] || (wellM[q] = K.put(K.sculpt("gmna-well", wellM3), 0, 0, 0, 0, 1.5)); const v = T.c2w(w[1], w[2]); m.position.set(v.x, v.y, v.z); m.visible = true; });
    for (let q = W0.length; q < wellM.length; q++) wellM[q].visible = false;
  }
  function mapBoard() {
    const c = board.ctx, W = board.cw, H = board.ch, L0 = GL[P.land]; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#0f172a"; c.font = FNT(30, 800); c.textAlign = "left"; c.textBaseline = "top"; c.fillText("Байгалийн бүс, говийн станцууд", 24, 16);
    const Mp = GK.map2d(c, { x: 10, y: 60, w: W - 20, h: H - 70, bbox: MN.bbox, pad: 14 });
    for (const z of MN.zones) for (const p of z.polys) Mp.poly(p, z.k === "desert" || z.k === "dsteppe" ? ZCOL[z.k] : KIT.mixc(ZCOL[z.k], "#ffffff", 0.55), null);
    Mp.poly(MN.outline, null, "#5b1d1d", 3);
    for (const nm of GST) { const s0 = MN.stations.find((s) => s.name === nm); if (!s0) continue;
      Mp.pt(s0.at, 8, nm === P.stn ? "#dc2626" : "#1e293b", "#ffffff"); Mp.text(s0.at, nm, { size: 22, dy: -16, color: "#0f172a", halo: true }); }
    Mp.pt(L0[4], 12, "#f59e0b", "#7c2d12"); Mp.text(L0[4], `★ ${L0[5]}`, { size: 22, dy: 24, color: "#7c2d12", halo: true }); board.dirty();
  }
  function prof() {
    const j = Math.round(clamp(+P.py, 0, 100) / 100 * (g.h - 1)), Pf = profile(g, [0, j], [g.w - 1, j], 128), zs = Pf.map((p) => p.z), n = zs.length, res = [];
    for (let s = 0; s < n; s++) { let a = 0, c = 0; for (let q = Math.max(0, s - 7); q <= Math.min(n - 1, s + 7); q++) { a += zs[q]; c++; } res.push(zs[s] - a / c); }
    const sd = Math.sqrt(res.reduce((a, v) => a + v * v, 0) / n) || 1, cr = [], tr = [];
    for (let s = 1; s < n - 1; s++) {
      if (res[s] > res[s - 1] && res[s] >= res[s + 1] && res[s] > 0.3 * sd && (!cr.length || s - cr[cr.length - 1] > 2)) cr.push(s);
      if (res[s] < res[s - 1] && res[s] <= res[s + 1] && res[s] < -0.3 * sd) tr.push(s);
    }
    const mc = cr.length ? cr.reduce((a, s) => a + res[s], 0) / cr.length : 0, mt = tr.length ? tr.reduce((a, s) => a + res[s], 0) / tr.length : 0;
    pr = { Pf, nc: cr.length, H: cr.length && tr.length ? mc - mt : 0, lam: cr.length > 1 ? (Pf[cr[cr.length - 1]].d - Pf[cr[0]].d) / (cr.length - 1) : NaN, j };
    const pts = []; for (let s = 0; s <= 40; s++) pts.push([s / 40 * (g.w - 1), j]);
    if (path) path.set(pts); else path = T.line(pts, "#facc15", { max: 41, lift: 0.03 });
  }
  const stnOf = () => MN.stations.find((s) => s.name === P.stn) || MN.stations[0];
  function climOf(s) { const Tm = sum(s.t) / 12, Pa = sum(s.p), ar = s.t.filter((t, m) => s.p[m] < 2 * t).length; return { Tm, Pa, amp: Math.max(...s.t) - Math.min(...s.t), ar, I: Pa / (Tm + 10) }; }
  function chart() {
    if (P.cht === "clim") {
      const s = stnOf(); X.chartCfg({ x: "Сар", y: "T, °C ба P/2, мм", series: [{ n: `${s.name}: температур`, c: "#dc2626" }, { n: "Хур тунадас ÷ 2", c: "#2563eb" }] });
      X.plotSet(0, s.t.map((t, m) => [m + 1, t])); X.plotSet(1, s.p.map((p, m) => [m + 1, p / 2])); return;
    }
    X.chartCfg({ x: "Зай, км (баруунаас зүүн)", y: "Өндөр, м", series: [{ n: "Гадаргын профиль", c: "#92400e" }] });
    X.plotSet(0, pr.Pf.map((p) => [+(p.d / 1000).toFixed(3), +p.z.toFixed(1)]));
  }
  function probe() {
    const i = Math.round(clamp(+P.px, 0, 100) / 100 * (g.w - 1)), j = Math.round(clamp(+P.pz, 0, 100) / 100 * (g.h - 1)), k = j * g.w + i;
    pv = { i, j, z: g.a[k], s: surf[k], d: dep[k], sl: slp.a[k] }; T.place(mk, i, j);
    const v = T.c2w(i, j, 0.75); lbl.pos = [v.x, v.y, v.z]; lbl.set(`${SURF[pv.s][0].split(" (")[0]} · ус ${nf(pv.d, 1)} м`);
  }
  function score() {
    const sf = new Set(st.smp.map((s) => s[3])), lands = new Set(st.smp.map((s) => s[0])), wet = st.wells.filter((w) => w[3] <= 6), dun = st.prof.filter((p) => p[0] === "dunes" && p[1] >= 3);
    const gs = new Set(st.clim.filter((c) => c !== "Улаанбаатар")), c1 = sf.size >= 3, c2 = wet.length >= 1, c3 = dun.length >= 1, c4 = gs.size >= 2, c5 = st.clim.includes("Улаанбаатар");
    const c6 = lands.size >= 2, sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0), cd = climOf(MN.stations.find((s) => s.name === "Даланзадгад"));
    const dl = dun[dun.length - 1];
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${sf.size} төрлийн гадаргаас түүвэр (≥ 3, 20)<br>${ok(c2)} 6 м-ээс гүехэн гүний ус олсон: ${wet.length} худаг (15)<br>` +
      `${ok(c3)} Манханы профиль хэмжсэн (≥ 3 орой, 20)${dl ? ` — өндөр ≈ ${nf(dl[2], 0)} м, долгионы урт ≈ ${nf(dl[3], 0)} м (Хонгорын элс: 15–80 м, хэдэн зуун м)` : ""}<br>` +
      `${ok(c4)} ${gs.size} говийн станцын климатограмм (≥ 2, 20)<br>${ok(c5)} Улаанбаатартай харьцуулсан (10)<br>${ok(c6)} ${lands.size} ландшафтад түүвэр авсан (≥ 2, 15)<br>` +
      `Даланзадгад: жилийн дундаж ${nf(cd.Tm, 1)} °C, хур ${nfi(cd.Pa)} мм, далайц ${nf(cd.amp, 1)} °C, хуурай сар ${cd.ar}, де Мартонны индекс ${nf(cd.I, 1)} (&lt; 10 — хагас цөл). ` +
      "Говьд жилийн хурын 70 гаруй % нь 6–8-р сард орно; хайргат хучаас нь салхинд нарийн ширхэг нь зөөгдсөний үлдэгдэл. Ландшафт, гүний ус — сургалтын загвар; станцын норм — ойролцоо.");
    X.step(5);
  }
  return {
    title: "Говийн газарзүй: хайргат тал, хотгор, элсэн манхан, ус, уур амьсгал",
    goal: "Говийн гурван ландшафтыг (<b>хайргат тал, хужирлаг хотгор, элсэн манхан</b>) 3D-д судалж гадаргын төрлийг түүвэрлэх, <b>манханы өндөр, долгионы урт</b>-ыг профилоор хэмжих, " +
      "<b>худаг</b> гаргаж гүний усны гүнийг тогтоох, заг, амьтныг устай холбох; Даланзадгад, Сайншанд станцын <b>климатограмм</b>-ыг Улаанбаатартай харьцуулах.",
    kit: ["Говийн ландшафтын 3D загвар (≈ 5 × 3 км)", "Заг, тэмээ, хар сүүлт зээр", "Профиль хэмжигч", "Худгийн өрөм", "Климатограмм (Уолтер–Лит)", "Байршлын газрын зураг"],
    theory: "<b>Говь</b> — хайргат, ургамал сийрэг өндөрлөг тал, хотгор; жилийн хур 50–200 мм, ууршуулах чадвар 1 000 мм-ээс их. Хайргат хучаас (говийн хучаас) нь салхи нарийн ширхэгийг " +
      "зөөсний үлдэгдэл; элсэн манхан салхины доод талд хуримтлагдана; хотгорын ёроолд хужир, давсархаг нуур.<br>" +
      "<b>Уолтер–Литийн климатограмм:</b> T ба P/2-ыг нэг тэнхлэгт — P/2 &lt; T сар хуурай. <b>Де Мартонны индекс</b> I = P/(T + 10): &lt; 5 цөл, 5–10 хагас цөл, 10–20 хуурай хээр.<br>" +
      "Гүний ус нам хотгор, сайрт гүехэн (булаг, баянбүрд, заг), хайргат тал дээр гүн. Ландшафт, гүний ус — <b>сургалтын загвар</b>; станцын норм — ойролцоо.",
    safety: "Говьд: зуны 40 °C-ийн халуун, ус дутагдал (хүнд өдөрт 4–5 л), элсэн шуурга, зам төөрөх аюултай; 2-оос доошгүй машинаар, нөөц ус, түлш, холбоотой явна. " +
      "Сайр (хуурай гольдрол)-т бороо ороход гэнэтийн үер буудаг тул буудаллахгүй.",
    steps: ["Ландшафтыг сонгож 3D гадарга, заг, амьтныг харна; байршлын зургийг уншина.", "Гадарга дээр дарж (эсвэл гулсуураар) цэг сонгоод «Түүвэр авах».",
      "«Худаг гаргах» — 6 м-ээс гүехэн ус олтол хотгор, сайр руу шилжинэ.", "«Элсэн манхан»-д профилийн мөрийг сонгож «Профиль хэмжих» — өндөр, долгионы урт.",
      "«Климатограмм бүртгэх» — Даланзадгад, Сайншанд, Улаанбаатар.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "land", n: "Ландшафт", opts: GLK.map((k) => [k, GL[k][0]]), v: "gravel" },
      { k: "px", n: "Цэг: баруунаас зүүн", u: "%", min: 0, max: 100, step: 1, v: 45 },
      { k: "pz", n: "Цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 55 },
      { k: "py", n: "Профилийн мөр (хойноос)", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "stn", n: "Цаг уурын станц", opts: GST.map((s) => [s, s]), v: "Даланзадгад" },
      { k: "cht", n: "График", opts: [["prof", "Гадаргын профиль"], ["clim", "Климатограмм"]], v: "prof" },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 6, step: 0.5, v: 3 },
    ],
    actions: [{ k: "smp", n: "Түүвэр авах", icon: "plus", pri: true }, { k: "well", n: "Худаг гаргах", icon: "drop" }, { k: "prof", n: "Профиль хэмжих", icon: "search" },
      { k: "clim", n: "Климатограмм бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай, км", y: "Өндөр, м", type: "line", series: [{ n: "Гадаргын профиль", c: "#92400e" }] },
    cols: ["Ландшафт / станц", "Төрөл", "Өндөр, м", "Гүний ус, м", "Налуу, ° / орой", "Хэмжээ", "Тэмдэглэл"],
    view: SM ? K.view({ w: 10.4, h: 9.4, target: [0, 1.1, -0.7], dir: [0, 1.25, 1] }) : K.view({ w: 17.2, h: 7.8, target: [-0.6, 0.7, 0.1], dir: [0, 1.05, 1] }),
    reset() { st.seed = seed0(); st.smp = []; st.wells = []; st.prof = []; st.clim = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "land" || k === "hx") { build(); X.step(0); }
      else if (k === "px" || k === "pz") { probe(); X.step(1); }
      else if (k === "py") { prof(); if (P.cht === "prof") chart(); }
      else if (k === "stn") { mapBoard(); if (P.cht === "clim") chart(); }
      else if (k === "cht") chart();
    },
    onAction(k) {
      const ln = glN(P.land);
      if (k === "smp") {
        if (st.smp.length >= 40) { X.note("Хамгийн ихдээ 40 түүвэр", true); return; }
        st.smp.push([P.land, pv.i, pv.j, pv.s, +pv.d.toFixed(1)]);
        X.row([ln, SURF[pv.s][0], nfi(pv.z), nf(pv.d, 1), nf(pv.sl, 1), "—", pv.d < 6 ? "заг ургах боломжтой" : "ус гүн"]); X.step(1);
      } else if (k === "well") {
        if (st.wells.length >= 12) { X.note("Хамгийн ихдээ 12 худаг", true); return; }
        if (pv.s === 4) { X.note("Энд ил ус байна — эрэг дээр гаргана уу", true); return; }
        st.wells.push([P.land, pv.i, pv.j, +pv.d.toFixed(1)]); wells();
        X.row([ln, "Худаг", nfi(pv.z), nf(pv.d, 1), nf(pv.sl, 1), "—", pv.d <= 6 ? "ус гарлаа" : "гүн — гар худагт хүрэхгүй"]);
        X.note(pv.d <= 6 ? `Ус ${nf(pv.d, 1)} м гүнд гарлаа` : `Гүний ус ${nf(pv.d, 1)} м — гүн`, pv.d > 6); X.step(2);
      } else if (k === "prof") {
        st.prof.push([P.land, pr.nc, +pr.H.toFixed(1), Number.isFinite(pr.lam) ? Math.round(pr.lam) : 0]); if (st.prof.length > 30) st.prof.shift();
        X.row([ln, "Профиль", "—", "—", `${pr.nc} орой`, `өндөр ${nf(pr.H, 1)} м`, Number.isFinite(pr.lam) ? `λ ≈ ${nfi(pr.lam)} м` : "—"]); X.step(3);
      } else if (k === "clim") {
        const s = stnOf(), c = climOf(s); uniq(st.clim, s.name, 4);
        X.row([s.name, "Климатограмм", nfi(s.elev), "—", `${c.ar} хуурай сар`, `${nf(c.Tm, 1)} °C · ${nfi(c.Pa)} мм`, `далайц ${nf(c.amp, 1)} °C, I = ${nf(c.I, 1)}`]);
        X.setParam("cht", "clim"); chart(); X.step(4);
      } else if (k === "new") { st.seed = seed0(); st.wells = st.wells.filter((w) => w[0] !== P.land); build(); X.note("Шинэ газар үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => {
      const c = climOf(stnOf());
      return [["Ландшафт", glN(P.land)], ["Цэгийн гадарга", pv ? SURF[pv.s][0] : "—"], ["Цэгийн өндөр", nfi(pv?.z), "м"], ["Гүний усны гүн", nf(pv?.d, 1), "м"],
        ["Профилийн орой", String(pr?.nc ?? 0)], ["Станц: темп. / хур", `${nf(c.Tm, 1)} °C / ${nfi(c.Pa)} мм`], ["Де Мартонны индекс", nf(c.I, 1)]];
    },
    busy: () => false,
    snap: () => pack({ seed: st.seed, smp: st.smp, wells: st.wells, prof: st.prof, clim: st.clim }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      const arr = (a, n, m) => (Array.isArray(a) ? a.slice(-n) : []).filter((p) => Array.isArray(p) && p.length >= m);
      st.smp = arr(s.smp, 40, 5).map((p) => [oneOf(p[0], GLK, "gravel"), Math.round(num(p[1], 0, NW - 1, 0)), Math.round(num(p[2], 0, NH - 1, 0)), Math.round(num(p[3], 0, 4, 0)), num(p[4], 0, 200, 0)]);
      st.wells = arr(s.wells, 12, 4).map((p) => [oneOf(p[0], GLK, "gravel"), Math.round(num(p[1], 0, NW - 1, 0)), Math.round(num(p[2], 0, NH - 1, 0)), num(p[3], 0, 200, 0)]);
      st.prof = arr(s.prof, 30, 4).map((p) => [oneOf(p[0], GLK, "gravel"), Math.round(num(p[1], 0, 200, 0)), num(p[2], 0, 500, 0), num(p[3], 0, 1e4, 0)]);
      st.clim = (Array.isArray(s.clim) ? s.clim : []).filter((v) => GST.includes(v)).slice(0, 4); build();
    },
    dispose() {},
  };
};

/* ======================= desert — цөлжилтийн зэрэг (сургалтын загвар) ======================= */
const YRS = [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2025, 2030];
const LIV = [25.9, 28.6, 30.2, 30.4, 32.7, 56, 67.1, 65, 70];          // мал, сая толгой (ойролцоо; 2025, 2030 — хувилбар)
const DRY = [0, 0.05, 0.18, 0.1, 0.08, 0.14, 0.1, 0.12, 0.15];         // хур тунадасны дутагдал (ган) — сургалтын
const MINE = [0.35, 0.35, 0.45, 0.55, 0.75, 0.9, 1, 1.05, 1.1];          // уул уурхайн идэвх — сургалтын
const RHO = { "хангай": 1.25, "төв": 1.3, "баруун": 0.95, "зүүн": 0.75, "говь": 0.85 }, ZSEN = { desert: 0.95, dsteppe: 0.8, steppe: 0.5, fsteppe: 0.25, taiga: 0.1, alpine: 0.2 };
const DCL = [["Цөлжилтгүй", "#3f8f4e"], ["Сул", "#c2cf62"], ["Дунд", "#f0bf45"], ["Хүчтэй", "#de7432"], ["Маш хүчтэй", "#8f2424"]], DTH = [0.45, 0.53, 0.62, 0.71];
const DCR = DCL.map((c) => h2r(c[1])), FAC = [["dr", "Ган (хуурайшил)"], ["gr", "Бэлчээрийн ачаалал"], ["mn", "Уурхайн нөлөө"], ["zn", "Бүсийн эмзэг байдал"]];
M.desert = (X, K, B, G, D) => {
  const MN = D.MN, P = X.p, SM = K.small, ov = X.overlay({ title: "", w: SM ? 176 : 360, h: SM ? 104 : 60 }), LAYS = ["di", "dr", "gr", "mn", "zn"];
  const st = { seed: seed0(), log: [], lays: [], mon: [] };
  let DI = null, CL = null, res = null, pv = null;
  const S = mnMap(X, K, G, D, { pick: (i, j) => { const q = S.ll(i, j); X.setParam("lon", +q[0].toFixed(1)); X.setParam("lat", +q[1].toFixed(1)); probe(); X.step(3); },
    tag: "Монгол орны рельеф — дарж мониторингийн цэг сонгоно" });
  const I = S.info, n = S.g.a.length, W = S.w, pin = S.pin("#f8fafc", 1.3), lbl = X.label("", [0, 0, 0], { cls: "hot" }), mp = [], v3 = new T3.Vector3();
  // хүчин зүйлийн суурь (нэг удаа): хур, бүсийн эмзэг байдал, малын нягтын коэффициент (аймгийн бүс), ордын зай
  const F = { P: I.P, zs: new Float32Array(n), rho: new Float32Array(n), md: new Float32Array(n) };
  for (let k = 0; k < n; k++) {
    if (S.g.a[k] !== S.g.a[k]) continue; const q = S.ll(k % W, Math.floor(k / W)), am = MN.aimag[I.ai[k]];
    F.zs[k] = ZSEN[I.ZK[I.zi[k]]] ?? 0.5; F.rho[k] = RHO[am?.region] ?? 1; let md = 1e9; for (const d of MN.deposits) md = Math.min(md, hav(q, d.at)); F.md[k] = md;
  }
  const grass = [], tufts = G.trees(G.low ? 160 : 320, { kind: "grass", scale: 0.16 }), dust = G.parts(G.low ? 160 : 320, { size: 0.07, color: "#c9a46a" }), dsrc = [], dph = [];
  { const R = rx(77);
    for (let t = 0; t < 40000 && grass.length < tufts.count; t++) { const k = Math.floor(R() * n); if (S.g.a[k] !== S.g.a[k]) continue; const zk = I.ZK[I.zi[k]];
      if (zk === "steppe" || zk === "fsteppe" || zk === "dsteppe") grass.push(k); } }
  const yi = () => Math.max(0, YRS.indexOf(+P.yr)), wts = () => [+P.wdr, +P.wgr, +P.wmn, +P.wzn], wkey = () => wts().join("·");
  function fac(k, y) {
    const p = F.P[k];
    return [clamp((380 - p * (1 - DRY[y])) / 300, 0, 1), clamp(0.25 * (LIV[y] / 30.2) * F.rho[k] / (0.35 + p / 300), 0, 1), clamp(MINE[y] * Math.exp(-F.md[k] / 45), 0, 1), F.zs[k]];
  }
  const diOf = (f, w) => { const s = w[0] + w[1] + w[2] + w[3]; return s > 0 ? (w[0] * f[0] + w[1] * f[1] + w[2] * f[2] + w[3] * f[3]) / s : 0; };
  const clsOf = (di) => { let c = 0; while (c < 4 && di >= DTH[c]) c++; return c; };
  const cll = (k) => S.ll(k % W, Math.floor(k / W));
  function compute() {
    const y = yi(), w = wts(), ca = [0, 0, 0, 0, 0]; let tot = 0, sm = 0; DI = new Float32Array(n).fill(NaN); CL = new Uint8Array(n).fill(255);
    for (let k = 0; k < n; k++) { if (S.g.a[k] !== S.g.a[k]) continue; const d = diOf(fac(k, y), w), c = clsOf(d), A = I.A[Math.floor(k / W)]; DI[k] = d; CL[k] = c; ca[c] += A; tot += A; sm += d * A; }
    res = { aff: (1 - ca[0] / tot) * 100, sev: (ca[3] + ca[4]) / tot * 100, mean: sm / tot, pc: ca.map((a) => a / tot * 100) };
    const R = rx(hash(st.seed, y, 1));
    grass.forEach((k, q) => { if (CL[k] >= 3) { tufts.hide(q); return; } const ll = cll(k); S.loc(ll[0], ll[1], 0, v3);
      tufts.set(q, v3.x, v3.y, v3.z, (CL[k] >= 2 ? 0.6 : 1.05) * (0.8 + 0.4 * R()), CL[k] >= 2 ? 0.7 : -0.2); });
    dsrc.length = 0; for (let t = 0; t < 20000 && dsrc.length < 60; t++) { const k = Math.floor(R() * n); if (CL[k] === 4) { const ll = cll(k); dsrc.push(S.loc(ll[0], ll[1])); } }
    for (let q = 0; q < dust.n; q++) dph[q] = (q * 0.618034) % 1;
    paint(); chart(); probe();
  }
  function paint() {
    const fi = LAYS.indexOf(P.lay) - 1, y = yi();
    const fn = fi < 0 ? (v, i, j) => DCR[CL[j * W + i]] || [200, 200, 200] : (v, i, j) => cmap("heat", 0.12 + 0.8 * fac(j * W + i, y)[fi]);
    S.draw({ base: fn, water: true });
    if (fi < 0) swatches(ov, SM ? `Цөлжилт, ${P.yr}` : `Цөлжилтийн зэрэг, ${P.yr} он (сургалтын загвар)`, DCL.map((c, q) => [q ? c[0] : "Үгүй", c[1]]), SM ? 3 : 1);
    else lbar(ov, `${FAC[fi][1]}, ${P.yr} (0–1)`, (t) => cmap("heat", 0.12 + 0.8 * t), 0, 1);
  }
  function chart() {
    if (P.cht === "cls") { X.chartCfg({ x: "Цөлжилтийн зэрэг", y: "Талбайн хувь, %" }); X.bars(DCL.map((c, q) => [c[0], +res.pc[q].toFixed(1), c[1]])); return; }
    X.bars(null); const kk = wkey(), L0 = st.log.filter((l) => l[1] === kk).sort((a, b) => a[0] - b[0]);
    X.chartCfg({ x: "Он", y: "Талбайн хувь, %", series: [{ n: `Өртсөн (жин ${kk})`, c: "#b45309" }, { n: "Хүчтэй + маш хүчтэй", c: "#8f2424" }, { n: "Лавлах ≈ 77 % (2020)", c: "#16a34a" }] });
    X.plotSet(0, L0.map((l) => [l[0], l[2]])); X.plotSet(1, L0.map((l) => [l[0], l[3]])); X.plotSet(2, [[2020, 77]]);
  }
  function probe() {
    const lon = +P.lon, lat = +P.lat, k = MN.inside(lon, lat) ? S.cellAt(lon, lat) : -1; pv = { ll: [lon, lat], inside: k >= 0, k };
    if (k < 0) { pin.visible = false; lbl.show(false); return; }
    pv.f = fac(k, yi()); pv.di = DI[k]; pv.c = CL[k]; S.put(pin, lon, lat); const v = S.loc(lon, lat, 0.85); lbl.pos = [v.x, v.y, v.z]; lbl.set(`${DCL[pv.c][0]} · ${nf(pv.di, 2)}`); lbl.show(true);
  }
  function monPins() {
    st.mon.forEach((m, q) => { const p = mp[q] || (mp[q] = S.pin("#111827", 0.8)), k = S.cellAt(m[0], m[1]); S.recolorPin(p, DCL[k >= 0 ? CL[k] : 0][1]); S.put(p, m[0], m[1]); });
    for (let q = st.mon.length; q < mp.length; q++) mp[q].visible = false;
  }
  function record() {
    const kk = wkey(); if (wts().every((v) => !v)) { X.note("Дор хаяж нэг хүчин зүйлд жин өгнө үү", true); return; }
    const i = st.log.findIndex((l) => l[0] === +P.yr && l[1] === kk); if (i >= 0) st.log.splice(i, 1);
    st.log.push([+P.yr, kk, +res.aff.toFixed(1), +res.sev.toFixed(1), +res.mean.toFixed(3)]); if (st.log.length > 40) st.log.shift();
    X.row([P.yr, kk, nf(res.aff, 1), nf(res.sev, 1), nf(res.mean, 3), `${nf(LIV[yi()], 1)} сая`, `${nf(DRY[yi()] * 100, 0)} %`]); chart(); X.step(1);
  }
  function score() {
    const byK = {}; for (const l of st.log) (byK[l[1]] ||= new Set()).add(l[0]);
    const best = Object.values(byK).reduce((a, s) => Math.max(a, s.size), 0), keys = Object.keys(byK).length, r20 = st.log.filter((l) => l[0] === 2020);
    const r00 = st.log.find((l) => l[0] === 2000 && r20.some((q) => q[1] === l[1])), r2 = r00 && r20.find((q) => q[1] === r00[1]);
    const c1 = best >= 4, c2 = keys >= 2, c3 = st.lays.length >= 5, c4 = r20.some((l) => Math.abs(l[2] - 77) <= 12), c5 = st.mon.length >= 3, c6 = !!r2;
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг жингийн хослолоор ${best} оныг бүртгэж хандлага байгуулсан (≥ 4, 25)<br>` +
      `${ok(c2)} ${keys} жингийн хослол — мэдрэмжийн шинжилгээ (≥ 2, 20)<br>${ok(c3)} ${st.lays.length} давхарга үзсэн (5, 15)<br>` +
      `${ok(c4)} 2020 оны өртсөн талбай лавлах ≈ 77 %-аас ±12 нэгжид${r20.length ? ` (${r20.map((l) => nf(l[2], 1) + " %").join(", ")})` : ""} (15)<br>` +
      `${ok(c5)} ${st.mon.length} мониторингийн цэг (≥ 3, 15)<br>${ok(c6)} 2000 ба 2020 оныг харьцуулсан${r2 ? `: ${nf(r00[2], 1)} → ${nf(r2[2], 1)} % (${nf(r2[2] - r00[2], 1)} нэгж)` : ""} (10)<br>` +
      "Лавлах (ойролцоо): үндэсний үнэлгээгээр нутаг дэвсгэрийн ~77 % нь (2020) ямар нэг зэргээр цөлжсөн; малын тоо 2000 онд ~30 сая, 2020 онд ~67 сая. " +
      "Энэ бол хүчин зүйлийн жинлэсэн давхаргын <b>сургалтын загвар</b> — жин, босго нь субъектив сонголт тул үр дүнг мэдрэмжийн шинжилгээгээр шалгана.");
    X.step(5);
  }
  return {
    title: "Монгол орны цөлжилт: хүчин зүйлийн давхарга, зэргийн зураг, хандлага",
    goal: "Цөлжилтийн 4 хүчин зүйлийн (<b>ган, бэлчээрийн ачаалал, уул уурхай, байгалийн бүсийн эмзэг байдал</b>) давхаргыг жинлэн нэгтгэж <b>цөлжилтийн зэргийн зураг</b> гаргах; " +
      "1990–2030 оны <b>хандлага</b>, жингийн <b>мэдрэмж</b>-ийг шинжилж, 2020 оны дүнг үндэсний үнэлгээтэй (≈ 77 %) харьцуулах; мониторингийн цэгт хүчин зүйлийг унших.",
    kit: ["Монголын 3D рельеф", "Хүчин зүйлийн 4 давхарга (0–1)", "Жинлэсэн индекс, 5 зэрэг", "Он: 1990–2030 (мал, ган, уурхай)", "Ургамлын бүрхэвч, тоосны бөөм (3D)", "Мониторингийн цэг"],
    theory: "<b>Цөлжилт</b> — хуурай бүсэд уур амьсгалын хэлбэлзэл ба хүний үйл ажиллагаанаас газрын доройтол. <b>Жинлэсэн давхарга:</b> DI = Σ w<sub>i</sub>·f<sub>i</sub> / Σ w<sub>i</sub>, f ∈ [0, 1].<br>" +
      "f<sub>ган</sub> = (380 − P·(1 − ган))/300; f<sub>бэлчээр</sub> ∝ (малын тоо / 2000 он)·нягт / даац (даац хур тунадастай өсөнө); f<sub>уурхай</sub> = идэвх·e<sup>−d/45 км</sup>; " +
      "f<sub>бүс</sub> — цөл 0.95 … тайга 0.1.<br>Зэрэг: &lt; 0.45 цөлжилтгүй, 0.45–0.53 сул, 0.53–0.62 дунд, 0.62–0.71 хүчтэй, ≥ 0.71 маш хүчтэй.<br>" +
      "Бүх коэффициент, босго — <b>сургалтын</b>; малын тоо, хур тунадас — ойролцоо. 3D: хүчтэй цөлжсөн нүдэнд өвс алга болж, маш хүчтэй нүднээс тоос босно.",
    safety: "Хээрийн мониторингт: элсэн шуурганд амьсгалын хамгаалалт, нүдний шил; уурхайн талбай, хаягдлын далангийн ойролцоо зөвшөөрөлгүй орохгүй; малчдын бэлчээр, худгийг хүндэтгэнэ.",
    steps: ["Хүчин зүйлийн давхарга бүрийг (ган, бэлчээр, уурхай, бүс) харж, жинг тохируулна.", "Он бүрээр (дор хаяж 4 он) «Үр дүн бүртгэх» — хандлагын график байгуулна.",
      "Жинг өөрчилж дахин бүртгэн мэдрэмжийг шинжилнэ.", "Газрын зураг дээр дарж 3 цэгийг «Мониторингийн цэг»-ээр бүртгэнэ.",
      "2020 оны дүнг лавлах ≈ 77 %-тай харьцуулна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "lay", n: "Давхарга", opts: [["di", "Цөлжилтийн зэрэг"]].concat(FAC.map((f) => [f[0], f[1]])), v: "di" },
      { k: "yr", n: "Он", opts: YRS.map((y) => [String(y), y > 2023 ? `${y} (хувилбар)` : String(y)]), v: "2020" },
      { k: "wdr", n: "Жин: ган", min: 0, max: 5, step: 1, v: 3 },
      { k: "wgr", n: "Жин: бэлчээрийн ачаалал", min: 0, max: 5, step: 1, v: 2 },
      { k: "wmn", n: "Жин: уурхай", min: 0, max: 5, step: 1, v: 1 },
      { k: "wzn", n: "Жин: бүсийн эмзэг байдал", min: 0, max: 5, step: 1, v: 2 },
      { k: "cht", n: "График", opts: [["trend", "Хандлага (он)"], ["cls", "Зэргийн талбай"]], v: "trend" },
      { k: "lon", n: "Цэгийн уртраг", u: "°", min: 87.8, max: 119.9, step: 0.1, v: 104.4 },
      { k: "lat", n: "Цэгийн өргөрөг", u: "°", min: 41.7, max: 52.1, step: 0.1, v: 44.2 },
    ],
    actions: [{ k: "rec", n: "Үр дүн бүртгэх", icon: "rec", pri: true }, { k: "mon", n: "Мониторингийн цэг", icon: "plus" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "Талбайн хувь, %", type: "line", series: [{ n: "Өртсөн", c: "#b45309" }] },
    cols: ["Он / цэг", "Жин (ган·бэлч.·уурх.·бүс) / байршил", "Өртсөн, % / зэрэг", "Хүчтэй+, % / хүчин зүйл", "Дундаж индекс", "Мал / бүс", "Ган / аймаг"],
    view: mapView(K),
    tick(dt) {
      dt = clamp(dt || 0, 0, 0.05); if (!dsrc.length) { for (let q = 0; q < dust.n; q++) dust.hide(q); dust.flush(); return; }
      for (let q = 0; q < dust.n; q++) { dph[q] = (dph[q] + dt * 0.25) % 1; const s = dsrc[q % dsrc.length], f = dph[q];
        dust.set(q, s.x + f * 0.9, s.y + 0.05 + f * 0.55, s.z - f * 0.1 + Math.sin(q + f * 6) * 0.04); }
      dust.flush();
    },
    reset() { st.seed = seed0(); st.log = []; st.lays = [P.lay]; st.mon = []; X.clearRows(); X.result(null); compute(); monPins(); },
    onParam(k) {
      if (k === "lay") { uniq(st.lays, P.lay, 5); paint(); X.step(0); }
      else if (k === "yr" || k[0] === "w") { compute(); monPins(); if (k[0] === "w") X.step(2); }
      else if (k === "cht") chart();
      else if (k === "lon" || k === "lat") { probe(); X.step(3); }
    },
    onAction(k) {
      if (k === "rec") record();
      else if (k === "mon") {
        if (!pv.inside) { X.note("Цэг Монголын хилээс гадна байна", true); return; } if (st.mon.length >= 12) { X.note("Хамгийн ихдээ 12 цэг", true); return; }
        st.mon.push([+pv.ll[0].toFixed(2), +pv.ll[1].toFixed(2)]); monPins();
        X.row([`Цэг ${st.mon.length}`, llS(pv.ll), DCL[pv.c][0], pv.f.map((v) => nf(v, 2)).join(" · "), nf(pv.di, 3), MN.zones[I.zi[pv.k]]?.name || "—", MN.aimag[I.ai[pv.k]]?.name || "—"]);
        X.step(3);
      } else if (k === "chk") score();
    },
    read: () => [["Он", String(P.yr)], ["Өртсөн талбай", nf(res?.aff, 1), "%"], ["Хүчтэй ба маш хүчтэй", nf(res?.sev, 1), "%"], ["Дундаж индекс", nf(res?.mean, 3)],
      ["Цэгийн зэрэг", pv?.inside ? `${DCL[pv.c][0]} (${nf(pv.di, 2)})` : "хилээс гадна"], ["Цэг: ган · бэлчээр · уурхай · бүс", pv?.inside ? pv.f.map((v) => nf(v, 2)).join(" · ") : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, lays: st.lays, mon: st.mon }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((l) => Array.isArray(l) && l.length >= 5 && typeof l[1] === "string" && /^[0-5](·[0-5]){3}$/.test(l[1]))
        .map((l) => [oneOf(l[0], YRS, 2020), l[1], num(l[2], 0, 100, 0), num(l[3], 0, 100, 0), num(l[4], 0, 1, 0)]);
      st.lays = (Array.isArray(s.lays) ? s.lays : []).filter((v) => LAYS.includes(v)).slice(0, 5);
      st.mon = (Array.isArray(s.mon) ? s.mon.slice(0, 12) : []).filter((p) => Array.isArray(p) && p.length >= 2).map((p) => [num(p[0], 87, 121, 100), num(p[1], 41, 53, 47)]);
      compute(); monPins();
    },
    dispose() {},
  };
};

/* ======================= glacier — Алтайн хөндийн мөсөн гол (сургалтын загвар) ======================= */
const GYR = [1850, 1940, 1970, 1990, 2010, 2020, 2050, 2100], GDT = [0, 0.3, 0.5, 0.8, 1.3, 1.5, 2.3, 3.8];   // зуны дулаарал 1850 оноос, °C — сургалтын
const ELA0 = 3300, SENS = 140, BETA = 0.006, BMAX = 1.2;   // ELA 1850 (м), мэдрэмж (м/°C), масс балансын градиент (м у.э./м), хуримтлалын дээд хязгаар
const GCOL = ["#1e3a8a", "#1d4ed8", "#0891b2", "#059669", "#ca8a04", "#ea580c", "#dc2626", "#7f1d1d"];
const GCL = [["Фирн, цас", "#f4f7fb"], ["Мөс", "#6fb6dc"], ["Чөлөөлөгдсөн морен", "#8f8577"], ["Хад, асга", "#6e6762"], ["Нуга", "#6f9a4f"], ["Хайрга, хөрс", "#9a8f84"]], GCR = GCL.map((c) => h2r(c[1]));
const stakeM3 = (s) => s.cyl(0.011, 0.011, 0.34, 0, 0, 0, "#dc2626").cyl(0.012, 0.012, 0.06, 0, 0.1, 0, "#f8fafc").cyl(0.012, 0.012, 0.06, 0, 0.22, 0, "#f8fafc");
M.glacier = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, NW = G.low ? 97 : 129, NH = Math.round(NW * 0.62), C = 15400 / (NW - 1), SZ = SM ? 9.6 : 10.6, AT = [0, 0, 0.2], IH = 1;
  const st = { seed: seed0(), log: [], stk: [], fit: [], ser: false };
  const AX = new Float32Array(NW), ZA = new Float32Array(NW), WA = new Float32Array(NW), n = NW * NH;
  let bed = null, slp = null, nz = null, lia = null, cur = null, ser = [], T = null, tKey = "", ela = ELA0, plane = null, mk = null, pv = null, segs = [];
  const lbl = X.label("", [0, 0, 0], { cls: "hot" }), eL = K.label("", [0, -9, 0]), pkL = K.label("", [0, -9, 0], { wide: true }), stakes = [];
  const snow = G.parts(G.low ? 110 : 220, { size: 0.045, color: "#ffffff" }), SX = new Float32Array(snow.n), SY = new Float32Array(snow.n), SZZ = new Float32Array(snow.n);
  const yIdx = () => Math.max(0, GYR.indexOf(+P.yr)), elaOf = (y, dp) => ELA0 + SENS * GDT[y] - 3 * dp;
  // ложбин: баруунаас зүүн тийш урсах U хэлбэрийн хөндий, хажуугийн нуруу, оргил ≈ 4 374 м (сургалтын)
  function bedGen() {
    const N0 = GK.noise(hash(st.seed, 11)), N1 = GK.noise(hash(st.seed, 12)), ph = hash(st.seed, 13) / 4294967296 * 6.28, g0 = GK.grid(NW, NH, 0, C), ZF = new Float32Array(NW);
    for (let i = 0; i < NW; i++) {
      const xk = i * C / 1000; AX[i] = NH / 2 + (850 / C) * Math.sin(xk / 4.2 + ph) * Math.min(1, xk / 3); WA[i] = 800 + 2700 * Math.exp(-xk / 2.6);
      ZF[i] = xk < 0.9 ? 3900 + (0.9 - xk) * 700 : 3900 - 1500 * ((xk - 0.9) / 14.5) ** 0.85;
    }
    const pj = AX[6] - 1600 / C;
    for (let j = 0, k = 0; j < NH; j++) for (let i = 0; i < NW; i++, k++) {
      const xk = i * C / 1000, d = Math.abs(j - AX[i]) * C, wv = 1150 + 650 * Math.exp(-xk / 3), r = N1.ridged(i * 128 / (NW - 1) / 11, j * 128 / (NW - 1) / 11, { oct: 4 });
      let z = ZF[i] + (d < wv ? 380 * (d / wv) ** 2 : 380 + 560 * (1 - Math.exp(-(d - wv) / 900)) + 300 * r * Math.min(1, (d - wv) / 600));
      z += 40 * N0.fbm(i * 128 / (NW - 1) / 8, j * 128 / (NW - 1) / 8, { oct: 4 }) + 520 * Math.exp(-((Math.hypot(i * C - 700, (j - pj) * C) / 1300) ** 2)); g0.a[k] = z;
    }
    const s = gstats(g0), f = s.max > 3900 ? 474 / (s.max - 3900) : 1; for (let k = 0; k < n; k++) if (g0.a[k] > 3900) g0.a[k] = 3900 + (g0.a[k] - 3900) * f;
    for (let i = 0; i < NW; i++) ZA[i] = g0.a[Math.round(clamp(AX[i], 0, NH - 1)) * NW + i];
    nz = new Float32Array(n); for (let j = 0, k = 0; j < NH; j++) for (let i = 0; i < NW; i++, k++) nz[k] = N0.fbm(i * 128 / (NW - 1) / 6 + 40, j * 128 / (NW - 1) / 6, { oct: 3 });
    slp = GK.slope(g0); let pk = 0; for (let k = 1; k < n; k++) if (g0.a[k] > g0.a[pk]) pk = k; bed = g0; bed.pk = pk;
    const L0 = glac(ELA0, false); lia = L0.m;       // 1850 оны (Бяцхан мөстлөгийн төгсгөл) хүрээ — морены дал
    for (let j = 0, k = 0; j < NH; j++) for (let i = 0; i < NW; i++, k++) if (!lia[k] && i > 6) {
      let near = 0; for (let b = -2; b <= 2 && !near; b++) for (let a = -2; a <= 2; a++) { const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii < NW && jj < NH && lia[jj * NW + ii]) { near = 1; break; } }
      if (near && bed.a[k] < ELA0) bed.a[k] += 16;
    }
  }
  // 1D урсгалын шугам: Q(x) = Σ b(z)·w·Δx; Q ≤ 0 болсон газар — төгсгөл. 2D: тэнхлэгээс w/2 доторх нүд + ELA-аас дээрх зөөлөн налуу (фирн) + хажуугийн жижиг мөсөн гол
  function glac(e, full = true) {
    let Q = 0, term = -1, qmax = 1, L = 0; const q = new Float32Array(NW), m = new Uint8Array(n);
    for (let i = IH; i < NW; i++) { const b = clamp(BETA * (ZA[i] + 60 - e), -8, BMAX); Q += b * WA[i] * C; if (Q <= 0) { term = i; break; } q[i] = Q; qmax = Math.max(qmax, Q); }
    if (term < 0) term = NW;
    for (let i = IH; i < term - 1; i++) L += Math.hypot(C, (AX[i + 1] - AX[i]) * C);
    for (let j = 0, k = 0; j < NH; j++) for (let i = 0; i < NW; i++, k++) {
      if (i < IH || i >= term) continue; const d = Math.abs(j - AX[i]) * C, hw = WA[i] / 2 * (1 + 0.18 * nz[k]);
      if (d < hw || (d < hw * 1.5 && bed.a[k] > e + 40 && slp.a[k] < 33)) m[k] = 1;
    }
    let A = 0, Ac = 0, As = 0, H = null; for (let k = 0; k < n; k++) if (m[k]) { A++; if (bed.a[k] + 40 > e) Ac++; }
    if (full) {
      H = new Float32Array(n);
      for (let j = 0, k = 0; j < NH; j++) for (let i = 0; i < NW; i++, k++) {
        if (m[k]) { const d = Math.abs(j - AX[i]) * C, hw = WA[i] / 2 * (1 + 0.18 * nz[k]); H[k] = Math.max(10, (25 + 150 * Math.sqrt(Math.max(0, q[i]) / qmax)) * (1 - Math.min(1, (d / hw) ** 2))); }
        else if (bed.a[k] > e + 180 && slp.a[k] > 6 && slp.a[k] < 26 && nz[k] > 0.12) { m[k] = 2; As++; H[k] = 8; }
      }
    }
    const tz = term < NW ? ZA[Math.max(IH, term - 1)] : ZA[NW - 1];
    return { m, H, A: A * C * C / 1e6, As: As * C * C / 1e6, aar: A ? Ac / A : 0, L: L / 1000, tz, term, ela: e };
  }
  function series() {
    const dp = +P.dp; ser = GYR.map((y, q) => glac(elaOf(q, dp), false));
    const mg = GK.grid(NW, NH, 0, C);
    ser.forEach((r, q) => { for (let k = 0; k < n; k++) mg.a[k] = r.m[k] === 1 ? 1 : 0; const ls = GK.contours(mg, [0.5])[0]?.lines || [];
      if (segs[q]) segs[q].set(ls); else segs[q] = T.segs(ls, GCOL[q], { op: 0.95, lift: 0.02 }); segs[q].mesh.visible = !!P.ser; });
  }
  function cls(k) {
    const z = bed.a[k], s = slp.a[k];
    if (cur.m[k]) return z + cur.H[k] > ela ? 0 : 1;
    if (lia[k]) return 2;
    if (s > 31 || z > 3650) return 3;
    if (z < 2950 && s < 22) return 4;
    return 5;
  }
  const colorFn = (z, i, j) => { const k = j * NW + i, c = GCR[cls(k)], v = 0.94 + 0.12 * (hash(k, 9) / 4294967296); return [c[0] * v, c[1] * v, c[2] * v]; };
  function build(newT) {
    const y = yIdx(); ela = elaOf(y, +P.dp); cur = glac(ela, true); const sg = GK.grid(NW, NH, 0, C);
    for (let k = 0; k < n; k++) sg.a[k] = bed.a[k] + (cur.m[k] ? cur.H[k] : 0);
    const key = String(P.hx);
    if (!T || key !== tKey || newT) {
      T?.dispose(); tKey = key; segs = [];
      T = G.terrain(sg, { size: SZ, hx: +P.hx, at: AT, color: colorFn, base: true, zref: 2300, pick: (i, j) => { X.setParam("px", Math.round(i / (NW - 1) * 100));
        X.setParam("pz", Math.round(j / (NH - 1) * 100)); probe(); X.step(2); }, tag: "Мөсөн голын загвар — дарж шон суулгах цэг сонгоно" });
      plane = G.water(T.W * 1.01, T.D * 1.01, 0, { parent: T.g, opacity: 0.2, amp: 0, color: "#38bdf8" }); mk = T.mark(0, 0, "#facc15", 1.2);
      const R = rx(hash(st.seed, 21)); for (let q = 0; q < snow.n; q++) { SX[q] = (R() - 0.5) * T.W; SZZ[q] = (R() - 0.5) * T.D; SY[q] = R(); }
      series();
    } else { T.set(sg); T.recolor(colorFn); }
    plane.position.y = T.yOf(ela);
    const o = T.g.position; eL.at([o.x - T.W / 2 + (SM ? 2.6 : 1.6), o.y + T.yOf(ela) + 0.18, o.z - T.D / 2 + 0.3]).set(`Цасны шугам (ELA) ≈ ${nfi(ela)} м`);
    const pi = bed.pk % NW, pj = Math.floor(bed.pk / NW), pp = T.c2w(pi, pj, 0.45); pkL.at([pp.x, pp.y, pp.z]).set(`Оргил ≈ ${nfi(bed.a[bed.pk])} м`);
    placeStakes(); probe(); chart();
  }
  const stKey = () => [yIdx(), +P.dp];
  const curStk = () => { const [y, dp] = stKey(); return st.stk.filter((s) => s[0] === y && s[1] === dp); };
  function placeStakes() {
    const L0 = curStk();
    L0.forEach((s, q) => { const m = stakes[q] || (stakes[q] = K.put(K.sculpt("gmna-stake", stakeM3), 0, 0, 0, 0, 1.3)); const v = T.c2w(s[2], s[3]); m.position.set(v.x, v.y, v.z); m.visible = true; });
    for (let q = L0.length; q < stakes.length; q++) stakes[q].visible = false;
  }
  function probe() {
    const i = Math.round(clamp(+P.px, 0, 100) / 100 * (NW - 1)), j = Math.round(clamp(+P.pz, 0, 100) / 100 * (NH - 1)), k = j * NW + i, c = cls(k);
    const zs = bed.a[k] + (cur.m[k] ? cur.H[k] : 0); pv = { i, j, k, c, zs, H: cur.m[k] ? cur.H[k] : 0, b: clamp(BETA * (zs - ela), -8, BMAX), ice: !!cur.m[k] };
    T.place(mk, i, j); const v = T.c2w(i, j, 0.5); lbl.pos = [v.x, v.y, v.z];
    lbl.set(pv.ice ? `${GCL[c][0]} · зузаан ${nfi(pv.H)} м · b ${nf(pv.b, 2)} м` : `${GCL[c][0]} · ${nfi(zs)} м`);
  }
  function fitStk() {
    const L0 = curStk(); if (L0.length < 3) return null; const mx = sum(L0.map((s) => s[5])) / L0.length, my = sum(L0.map((s) => s[4])) / L0.length;
    let sxy = 0, sxx = 0; for (const s of L0) { sxy += (s[5] - mx) * (s[4] - my); sxx += (s[5] - mx) ** 2; } if (sxx < 400) return null;
    const be = sxy / sxx; return be > 1e-5 ? { be, ela: mx - my / be, n: L0.length } : null;
  }
  function chart() {
    if (P.cht === "mb") {
      const L0 = curStk().slice().sort((a, b) => a[5] - b[5]), ml = []; for (let z = 2400; z <= 4400; z += 100) ml.push([z, +clamp(BETA * (z - ela), -8, BMAX).toFixed(2)]);
      X.chartCfg({ x: "Өндөр, м", y: "Масс баланс b, м у.э./жил", series: [{ n: "Шон (хэмжилт)", c: "#dc2626", type: "scatter" }, { n: `Загвар, ELA ${nfi(ela)} м`, c: "#2563eb" }] });
      X.plotSet(0, L0.map((s) => [s[5], s[4]])); X.plotSet(1, ml); return;
    }
    const dp = +P.dp, L0 = st.log.filter((l) => l[1] === dp).sort((a, b) => GYR[a[0]] - GYR[b[0]]);
    X.chartCfg({ x: "Он", y: "Талбай, км²", series: [{ n: "Бүртгэсэн (гол мөсөн гол)", c: "#dc2626", type: "both" }, { n: "Загвар (тэнцвэрийн)", c: "#2563eb" }, { n: "Жижиг мөсөн гол, цас", c: "#94a3b8" }] });
    X.plotSet(0, L0.map((l) => [GYR[l[0]], l[2]])); X.plotSet(1, ser.map((r, q) => [GYR[q], +r.A.toFixed(2)]));
    X.plotSet(2, GYR.map((y, q) => [y, +glac(elaOf(q, dp), true).As.toFixed(2)]));
  }
  function record() {
    const y = yIdx(), dp = +P.dp, i = st.log.findIndex((l) => l[0] === y && l[1] === dp); if (i >= 0) st.log.splice(i, 1);
    st.log.push([y, dp, +cur.A.toFixed(2), +cur.L.toFixed(2), Math.round(cur.tz), +cur.aar.toFixed(2), Math.round(ela), +cur.As.toFixed(2)]); if (st.log.length > 40) st.log.shift();
    X.row([P.yr, nf(GDT[y], 1), nfi(ela), nf(cur.A, 1), nf(cur.L, 1), nfi(cur.tz), `${nf(cur.aar, 2)} · ${nf(cur.As, 1)} км²`]); chart(); X.step(1);
  }
  function score() {
    const byDp = {}; for (const l of st.log) (byDp[l[1]] ||= new Set()).add(l[0]); const best = Object.values(byDp).reduce((a, s) => Math.max(a, s.size), 0);
    const pair = (a, b) => st.log.map((l) => [l, st.log.find((q) => q[0] === b && q[1] === l[1])]).find(([l, q]) => l[0] === a && q);
    const p90 = pair(3, 5), p18 = pair(0, 5), byY = {}; for (const l of st.log) (byY[l[0]] ||= new Set()).add(l[1]);
    const grp = {}; for (const s of st.stk) { const k = s[0] + "|" + s[1]; (grp[k] ||= []).push(s); }
    const sg = Object.values(grp).find((g) => g.length >= 4 && g.some((s) => s[4] > 0) && g.some((s) => s[4] < 0)), f = st.fit.find((q) => Math.abs(q[2] - q[3]) <= 60);
    const c1 = best >= 4, c2 = !!p90, c3 = !!sg, c4 = !!f, c5 = Object.values(byY).some((s) => s.size >= 2), c6 = st.log.some((l) => l[0] >= 6);
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0), pc = (p) => (p ? nf((p[1][2] / p[0][2] - 1) * 100, 0) : "—");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг хур тунадасны хувилбараар ${best} оныг бүртгэсэн (≥ 4, 20)<br>` +
      `${ok(c2)} 1990 → 2020: талбай ${pc(p90)} %${p90 ? `, урт ${nf(p90[0][3], 1)} → ${nf(p90[1][3], 1)} км` : ""} (20)<br>` +
      `${ok(c3)} ELA-ийн хоёр талд ≥ 4 шон суулгасан (15)<br>${ok(c4)} Шонгийн шугамаар ELA-г ±60 м-т тодорхойлсон${f ? `: ${nfi(f[2])} м (загвар ${nfi(f[3])} м), β ≈ ${nf(f[4], 2)} м/100 м` : ""} (15)<br>` +
      `${ok(c5)} Хур тунадасны өөрчлөлтийн мэдрэмжийг шалгасан (15)<br>${ok(c6)} Ирээдүйн хувилбар (2050/2100) бүртгэсэн (15)<br>` +
      (p18 ? `1850 → 2020: талбай ${pc(p18)} %, ELA +${nfi(p18[1][6] - p18[0][6])} м. ` : "") +
      "Лавлах (ойролцоо): Монгол Алтайн мөсөн голын нийт талбай XX зууны дунд үеэс ~30–40 % багассан; том хөндийн мөсөн гол (Потанин) удаан, жижиг мөсөн гол, цасан толбо хурдан " +
      "багасна; ELA ≈ 100–150 м/°C-аар дээшилнэ. Энэ бол <b>тэнцвэрийн сургалтын загвар</b> — бодит мөсөн гол уур амьсгалын өөрчлөлтөд хэдэн арван жилийн хоцролттой хариу үзүүлнэ.");
    X.step(5);
  }
  return {
    title: "Алтайн мөсөн гол: ухралт, цасны шугам (ELA), дулаарлын нөлөө",
    goal: "Таван богдын төст массивын хөндийн мөсөн голын 3D загвараар <b>1850–2100</b> оны <b>талбай, урт, төгсгөлийн өндрийн</b> өөрчлөлтийг бүртгэж, <b>цасны шугам (ELA)</b>-ын дээшлэлтийг " +
      "дулаарал, хур тунадастай холбох; <b>хайлалтын шон</b>-гийн масс балансаас ELA ба масс балансын градиентыг тодорхойлох.",
    kit: ["Хөндийн мөсөн голын 3D загвар (≈ 15 × 10 км)", "Цасны шугамын хавтгай", "Онуудын хүрээний шугам", "Хайлалтын шон (≤ 8)", "Морены дал (1850)", "Масс балансын график"],
    theory: "<b>Масс баланс</b> b(z) = β·(z − ELA), β ≈ 0.6 м у.э./100 м, хуримтлал ≤ 1.2 м (эх газрын уур амьсгал). <b>ELA</b> (тэнцвэрийн шугам) — b = 0 өндөр; ELA ≈ ELA₁₈₅₀ + 140·ΔT − 3·ΔP%.<br>" +
      "Тэнцвэрийн мөсөн голд хуримтлал ба хайлалтын нийлбэр тэнцүү: ∫ b·w dx = 0 — үүгээр төгсгөлийн байрлалыг олно. <b>AAR</b> = хуримтлалын талбай / нийт талбай (тэнцвэрт ≈ 0.6).<br>" +
      "Морены дал — 1850 оны (Бяцхан мөстлөгийн төгсгөл) хамгийн их хүрээ. Дулаарал, ELA, талбайн бүх утга — <b>сургалтын</b>; лавлах тоо — ойролцоо.",
    safety: "Мөсөн гол дээр: мөсөн ан цав (хамгийн аюултай), нурангийн налуу, мөсөн голын урсгалын гэнэтийн үер; олс, туузан хамгаалалттай, хос багаар, мэргэшсэн хөтөчтэй явна. " +
      "Өндрийн өвчин (3 000 м-ээс дээш) — алгуур өгсөж, шингэн их ууна; нарны хүчтэй цацраг — нүдний шил, тос.",
    steps: ["Онуудыг сонгож мөсөн голын хүрээ, ELA-ийн хавтгайн өөрчлөлтийг 3D-д харна.", "Он бүрээр (≥ 4) «Үр дүн бүртгэх» — талбай, урт, төгсгөл, AAR.",
      "Мөсөн дээр дарж ELA-ийн хоёр талд хайлалтын шон суулгана (≥ 4).", "«ELA тодорхойлох» — шонгийн b(z) шугамаас ELA, β.",
      "Хур тунадасны өөрчлөлт, 2050/2100 хувилбарыг шалгана.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "yr", n: "Он", opts: GYR.map((y, q) => [String(y), `${y} (ΔT ${nf(GDT[q], 1)} °C${y > 2023 ? ", хувилбар" : ""})`]), v: "2020" },
      { k: "dp", n: "Хур тунадасны өөрчлөлт", u: "%", min: -20, max: 20, step: 5, v: 0 },
      { k: "ser", n: "Онуудын хүрээг харуулах", bool: true, v: true },
      { k: "cht", n: "График", opts: [["area", "Талбай (он)"], ["mb", "Масс баланс (өндөр)"]], v: "area" },
      { k: "px", n: "Цэг: баруунаас зүүн", u: "%", min: 0, max: 100, step: 1, v: 32 },
      { k: "pz", n: "Цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 3, step: 0.5, v: 1.5 },
    ],
    actions: [{ k: "rec", n: "Үр дүн бүртгэх", icon: "rec", pri: true }, { k: "stake", n: "Шон суулгах", icon: "plus" }, { k: "fit", n: "ELA тодорхойлох", icon: "search" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "Талбай, км²", type: "line", series: [{ n: "Талбай", c: "#dc2626" }] },
    cols: ["Он / шон", "ΔT, °C / өндөр, м", "ELA, м", "Талбай, км²", "Урт, км", "Төгсгөл, м", "AAR · жижиг / b, м"],
    view: SM ? K.view({ w: 10.2, h: 8.6, target: [0, 1.0, 0], dir: [0.15, 1.05, 1] }) : K.view({ w: 12.6, h: 7.2, target: [0, 0.9, 0.1], dir: [0.12, 0.85, 1] }),
    tick(dt) {
      dt = clamp(dt || 0, 0, 0.05); if (!T) return; const o = T.g.position, yE = T.yOf(ela), yT = T.yOf(4700), sp = dt * 0.12;
      for (let q = 0; q < snow.n; q++) { SY[q] -= sp * (0.7 + (q % 5) * 0.12); if (SY[q] < 0) SY[q] += 1; snow.set(q, o.x + SX[q], o.y + yE + (yT - yE) * SY[q], o.z + SZZ[q]); }
      snow.flush();
    },
    reset() { st.seed = seed0(); st.log = []; st.stk = []; st.fit = []; st.ser = !!P.ser; X.clearRows(); X.result(null); bedGen(); build(true); },
    onParam(k) {
      if (k === "yr") { build(); X.step(0); }
      else if (k === "dp") { build(); series(); X.step(4); }
      else if (k === "hx") build(true);
      else if (k === "ser") { segs.forEach((s) => { s.mesh.visible = !!P.ser; }); if (P.ser) st.ser = true; }
      else if (k === "cht") chart();
      else if (k === "px" || k === "pz") { probe(); X.step(2); }
    },
    onAction(k) {
      if (k === "rec") record();
      else if (k === "stake") {
        if (!pv.ice) { X.note("Шонг зөвхөн мөсөн голын гадарга дээр суулгана", true); return; }
        const [y, dp] = stKey(), L0 = curStk(); if (L0.length >= 8) { X.note("Нэг он, хувилбарт хамгийн ихдээ 8 шон", true); return; }
        const R = rx(hash(st.seed, 31, y, dp + 50, L0.length)), b = +(pv.b + R.norm(0, 0.12)).toFixed(2);
        st.stk.push([y, dp, pv.i, pv.j, b, Math.round(pv.zs)]); if (st.stk.length > 40) st.stk.shift(); placeStakes();
        X.row([`Шон ${L0.length + 1} (${P.yr})`, nfi(pv.zs), nfi(ela), "—", "—", "—", `b = ${nf(b, 2)} м`]); if (P.cht === "mb") chart(); X.step(2);
      } else if (k === "fit") {
        const f = fitStk(); if (!f) { X.note("ELA-ийн хоёр талд, өндрийн зөрүүтэй ≥ 3 шон хэрэгтэй", true); return; }
        st.fit.push([yIdx(), +P.dp, Math.round(f.ela), Math.round(ela), +(f.be * 100).toFixed(2)]); if (st.fit.length > 12) st.fit.shift();
        X.row([`Шонгийн шугам (${f.n})`, "—", `${nfi(f.ela)} (загвар ${nfi(ela)})`, "—", "—", "—", `β = ${nf(f.be * 100, 2)} м/100 м`]);
        X.setParam("cht", "mb"); chart(); X.step(3);
      } else if (k === "chk") score();
    },
    read: () => [["Он", String(P.yr)], ["Зуны дулаарал ΔT", nf(GDT[yIdx()], 1), "°C"], ["Цасны шугам (ELA)", nfi(ela), "м"], ["Гол мөсөн голын талбай", nf(cur?.A, 1), "км²"],
      ["Урт", nf(cur?.L, 1), "км"], ["Төгсгөлийн өндөр", nfi(cur?.tz), "м"], ["AAR", nf(cur?.aar, 2)], ["Жижиг мөсөн гол, цас", nf(cur?.As, 1), "км²"],
      ["Цэг", pv ? `${GCL[pv.c][0]}${pv.ice ? `, ${nfi(pv.H)} м` : ""}` : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, stk: st.stk, fit: st.fit, ser: st.ser }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      const arr = (a, n0, m) => (Array.isArray(a) ? a.slice(-n0) : []).filter((p) => Array.isArray(p) && p.length >= m), yi = (v) => Math.round(num(v, 0, 7, 5)), dq = (v) => Math.round(num(v, -20, 20, 0) / 5) * 5;
      st.log = arr(s.log, 40, 8).map((l) => [yi(l[0]), dq(l[1]), num(l[2], 0, 200, 0), num(l[3], 0, 50, 0), Math.round(num(l[4], 0, 6000, 0)), num(l[5], 0, 1, 0), Math.round(num(l[6], 0, 6000, 0)),
        num(l[7], 0, 200, 0)]);
      st.stk = arr(s.stk, 40, 6).map((p) => [yi(p[0]), dq(p[1]), Math.round(num(p[2], 0, NW - 1, 0)), Math.round(num(p[3], 0, NH - 1, 0)), num(p[4], -10, 3, 0), Math.round(num(p[5], 0, 6000, 0))]);
      st.fit = arr(s.fit, 12, 5).map((p) => [yi(p[0]), dq(p[1]), Math.round(num(p[2], 0, 9000, 0)), Math.round(num(p[3], 0, 9000, 0)), num(p[4], 0, 10, 0)]);
      st.ser = !!s.ser; bedGen(); build(true);
    },
    dispose() {},
  };
};

/* ======================= quake — газар хөдлөлтийн бүсчлэл ======================= */
// үйл явдал: [хагарлын нэрийн эхлэл | null, хагарлын урт (лавлах, км, ойролцоо), голомтын гүн (км)]
const QREF = { "Цэцэрлэг": ["Цэцэрлэг", 130, 20], "Болнай": ["Болнай", 375, 20], "Говь-Алтай": ["Говь-Алтай", 260, 15], "Могод": ["Могод", 45, 10], "Фүюнь": [null, 180, 15],
  "Хөвсгөл": ["Хөвсгөл", 40, 10] };
const UBF = [{ name: "Хустайн хагарал (бүдүүвч)", line: [[105.55, 47.55], [106.0, 47.7], [106.45, 47.85]] }, { name: "Эмээлтийн хагарал (бүдүүвч)", line: [[106.33, 47.83], [106.62, 47.96]] }];
const ICL = [["≤ V", "#e5edd3"], ["VI", "#f3dc6b"], ["VII", "#f2a93b"], ["VIII", "#e2682f"], ["IX", "#b72b2b"], ["≥ X", "#5e1630"]], ICR = ICL.map((c) => h2r(c[1]));
const ROM = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"], rom = (I) => (Number.isFinite(I) ? ROM[clamp(Math.round(I), 1, 12)] : "—");
const qE = (M) => 10 ** (1.5 * M + 4.8), qMt = (M) => qE(M) / 4.184e15, wcM = (L) => 5.08 + 1.16 * Math.log10(Math.max(1, L));
const shb = (M, d, h) => 1.5 * M - 3.5 * Math.log10(Math.sqrt(d * d + h * h)) + 3;      // Шебалины эрчмийн бууралт (MSK-64)
const icl = (I) => clamp(Math.round(I) - 5, 0, 5);
M.quake = (X, K, B, G, D) => {
  const MN = D.MN, P = X.p, SM = K.small, ov = X.overlay({ title: "", w: SM ? 176 : 330, h: SM ? 80 : 60 }), EV = MN.quakes, FA = MN.faults.concat(UBF);
  const st = { seed: seed0(), rec: [], srcs: [], hs: [], haz: 0, city: 0, wave: 0 };
  const S = mnMap(X, K, G, D, { at: [0, 0, 0.4], tag: "Монгол орны рельеф ба идэвхтэй хагарал" }), W = S.w, n = S.g.a.length, I = S.info;
  const LL = new Float32Array(n * 2); for (let k = 0; k < n; k++) { const q = S.ll(k % W, Math.floor(k / W)); LL[k * 2] = q[0]; LL[k * 2 + 1] = q[1]; }
  const fMax = FA.map((f) => wcM(lineLen(f.line))), fln = FA.map((f) => densify(f.line, 28));
  FA.forEach((f, q) => { const tr = K.trace(27, q < MN.faults.length ? "#ef4444" : "#f97316", 0.02); tr.set(fln[q].map((p) => S.loc(p[0], p[1], 0.03))); });
  const rup = K.trace(39, "#facc15", 0.04), epi = K.inst(K.ballGeo(), EV.length, { glow: true }), ring = [K.trace(64, "#38bdf8", 0.02), K.trace(64, "#f43f5e", 0.026)];
  const RV = Array.from({ length: 65 }, () => new T3.Vector3()), elab = K.label("", [0, -9, 0], { cls: "hot" }), wl = K.label("", [0, -9, 0]);
  ring.forEach((r) => { r.mesh.visible = false; });
  const cube = K.inst(K.boxGeo(), EV.length, { r: 0.5 }), cl = EV.map(() => K.label("", [0, -9, 0], { wide: true })), Emx = Math.max(...EV.map((e) => qE(e.M)));
  const zb = -S.T.D / 2 - 0.55 + 0.4;
  EV.forEach((e, q) => { const s = 1.0 * Math.cbrt(qE(e.M) / Emx), x = -4.6 + q * 1.84; cube.set(q, x, 0, zb - 0.75, s, s, s); cube.color(q, e.year === 1905 ? "#b91c1c" : e.year < 1970 ? "#ea580c" : "#f59e0b");
    cl[q].at([x, 1.25 + (q % 2) * 0.5, zb - 0.75]).set(`${e.name.split(" ")[0]} ${e.year} · ${nf(qMt(e.M), 1)} Мт`); });
  let cur = null, IG = null, HZ = null, wt = -1, wac = 0;
  const evOf = () => EV[clamp(Math.round(+P.ev), 0, EV.length - 1)] || EV[0];
  function refOf(e) { const r = QREF[e.name.split(" ")[0]] || [null, 50, 15], fi = r[0] ? FA.findIndex((f) => f.name.startsWith(r[0])) : -1; return { fi, L: r[1], h: r[2] }; }
  // хагарлын дагуух тасралт: лавлах уртыг голомтод хамгийн ойр цэгийг төвд нь авч таслана
  function rupture(e, rf) {
    if (rf.fi < 0) return null; const ln = densify(FA[rf.fi].line, 80), cum = [0]; for (let q = 1; q < ln.length; q++) cum.push(cum[q - 1] + hav(ln[q - 1], ln[q]));
    const Lt = cum[cum.length - 1]; let c = 0, bd = Infinity; ln.forEach((p, q) => { const d = hav(p, e.at); if (d < bd) { bd = d; c = q; } });
    if (rf.L >= Lt) return ln; let a = clamp(cum[c] - rf.L / 2, 0, Lt - rf.L); const out = ln.filter((p, q) => cum[q] >= a && cum[q] <= a + rf.L); return out.length >= 2 ? out : ln;
  }
  function compute() {
    const e = evOf(), rf = refOf(e), h = +P.h, ln = P.src === "line" ? rupture(e, rf) : null; IG = new Float32Array(n).fill(NaN); let mx = 0;
    for (let k = 0; k < n; k++) { if (S.g.a[k] !== S.g.a[k]) continue; const lo = LL[k * 2], la = LL[k * 2 + 1], d = ln ? lineKm(lo, la, ln) : hav([lo, la], e.at); IG[k] = shb(e.M, d, h); mx = Math.max(mx, IG[k]); }
    cur = { e, rf, ln, h, mx, I0: shb(e.M, 0, h), Lf: rf.fi >= 0 ? lineLen(FA[rf.fi].line) : 0, Mwc: wcM(rf.L) };
    const rp = ln || [e.at, e.at]; rup.set(densify(rp, 40).map((p) => S.loc(p[0], p[1], 0.05))); rup.mesh.visible = !!ln;
    EV.forEach((q, i) => { const v = S.loc(q.at[0], q.at[1], 0.06), s = 0.045 + 0.04 * (q.M - 6.5); epi.set(i, v.x, v.y, v.z, s); epi.color(i, q === e ? "#facc15" : "#f43f5e"); });
    const v = S.loc(e.at[0], e.at[1], 0.7); elab.at([v.x, v.y, v.z]).set(`${e.name.split(" (")[0]} ${e.year} · M${nf(e.M, 1)} · голомтод ${rom(cur.I0)}`);
    paint(); chart();
  }
  function hazard() {
    if (HZ) return HZ; HZ = new Float32Array(n).fill(NaN);
    for (let k = 0; k < n; k++) { if (S.g.a[k] !== S.g.a[k]) continue; const lo = LL[k * 2], la = LL[k * 2 + 1]; let m = -9;
      for (let f = 0; f < FA.length; f++) m = Math.max(m, shb(fMax[f], lineKm(lo, la, fln[f]), 15)); HZ[k] = m; }
    return HZ;
  }
  function paint() {
    const v = P.view;
    if (v === "elev") { S.draw({ aimag: true }); lbar(ov, "Өндөршил, м", hyp, 500, 4500); return; }
    const A = v === "haz" ? hazard() : IG; S.draw({ base: (z, i, j) => ICR[icl(A[j * W + i])] || [220, 220, 220], aimag: true, water: true });
    swatches(ov, SM ? (v === "haz" ? "Аюул, MSK-64" : "Эрчим, MSK-64") : v === "haz" ? "Аюулын зураг: хамгийн их эрчим (MSK-64, сургалтын)" : "Эрчим, MSK-64 (Шебалины томьёо)", ICL, SM ? 2 : 1);
  }
  function chart() {
    const e = cur.e;
    if (P.cht === "en") { X.chartCfg({ x: "Газар хөдлөлт", y: "Энерги, Мт TNT" }); X.bars(EV.map((q) => [`${q.name.split(" ")[0]} ${q.year}`, +qMt(q.M).toFixed(2), q === e ? "#facc15" : "#ef4444"])); return; }
    X.bars(null); const pts = (h) => { const o = []; for (let d = 0; d <= 600; d += 15) o.push([d, +shb(e.M, d, h).toFixed(2)]); return o; };
    X.chartCfg({ x: "Хагарал / голомтоос зай, км", y: "Эрчим, MSK-64 балл", series: [{ n: "h = 5 км", c: "#94a3b8" }, { n: `h = ${P.h} км (сонгосон)`, c: "#dc2626" }, { n: "h = 40 км", c: "#2563eb" }] });
    X.plotSet(0, pts(5)); X.plotSet(1, pts(+P.h)); X.plotSet(2, pts(40));
  }
  function waveSet() {
    const e = cur.e, t = wt * 40, r = [6 * t, 3.5 * t];      // 1 с = 40 с бодит хугацаа; vP ≈ 6, vS ≈ 3.5 км/с
    ring.forEach((g, q) => { const R0 = r[q]; if (R0 <= 0 || R0 > 900) { g.mesh.visible = false; return; } g.mesh.visible = true;
      for (let a = 0; a <= 64; a++) { const p = GK.dest(e.at, a / 64 * 360, R0); S.loc(clamp(p[0], 87.8, 119.9), clamp(p[1], 41.6, 52.1), 0.08, RV[a]); } g.set(RV); });
    const v = S.loc(e.at[0], e.at[1], 1.1); wl.at([v.x, v.y, v.z]).set(`P ${nfi(r[0])} км · S ${nfi(r[1])} км · ${nfi(t)} с`).show(true);
  }
  const cities = () => MN.aimag.filter((a) => a.at).map((a) => { const k = S.cellAt(a.at[0], a.at[1]), H0 = hazard(); let nf0 = 0, nd = Infinity;
    FA.forEach((f, q) => { const d = lineKm(a.at[0], a.at[1], fln[q]); if (d < nd) { nd = d; nf0 = q; } });
    return { a, ie: k >= 0 ? IG[k] : NaN, ih: k >= 0 ? H0[k] : NaN, f: FA[nf0].name, d: nd }; }).filter((c) => c.ih === c.ih).sort((p, q) => q.ih - p.ih);
  function score() {
    const yr = (y, nm) => st.rec.some((r) => r[1] === y && (!nm || r[0].startsWith(nm))), c1 = st.rec.length >= 4 && yr(1905, "Цэцэрлэг") && yr(1905, "Болнай");
    const c2 = yr(1957) && yr(1967), c3 = st.srcs.length >= 2 && st.hs.length >= 2, c4 = !!st.haz && !!st.city, c5 = !!st.wave, b = st.rec.find((r) => r[0].startsWith("Болнай"));
    const m = st.rec.find((r) => r[0].startsWith("Могод")), c6 = !!(b && m), sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0);
    const ub = S.cellAt(106.92, 47.92), ih = ub >= 0 ? hazard()[ub] : NaN;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${st.rec.length} газар хөдлөлт бүртгэсэн, 1905 оны хоёулаа орсон (≥ 4, 25)<br>${ok(c2)} 1957 ба 1967 оны газар хөдлөлт (15)<br>` +
      `${ok(c3)} Шугаман ба цэгэн эх үүсвэр, ≥ 2 гүнийг харьцуулсан (15)<br>${ok(c4)} Аюулын зураг ба аймгийн төвүүдийн эрчмийн хүснэгт (20)<br>${ok(c5)} P, S долгионы тархалтыг харсан (10)<br>` +
      `${ok(c6)} Энергийн харьцаа${c6 ? `: Болнай / Могод ≈ ${nfi(qE(b[2]) / qE(m[2]))} дахин (10^(1.5·ΔM))` : ""} (15)<br>` +
      `Загвараар Улаанбаатарын аюул ≈ ${ih === ih ? rom(ih) : "—"} (лавлах: VIII, ойролцоо). Лавлах (ойролцоо): Болнай 1905 M8.3 — хагарал ~375 км, Говь-Алтай 1957 M8.1 — ~260 км, ` +
      "Могод 1967 M7.1 — ~45 км. Уэллс–Копперсмитийн M = 5.08 + 1.16·lg L нь хамгийн их хөдлөлтийг хагарлын уртаас үнэлнэ. Эрчим, аюулын зураг — <b>сургалтын загвар</b>.");
    X.step(5);
  }
  return {
    title: "Монголын газар хөдлөлт: идэвхтэй хагарал, 1905, 1957, 1967 он, аюулын бүсчлэл",
    goal: "Монголын <b>идэвхтэй хагарлууд</b> ба <b>1905 (Цэцэрлэг, Болнай), 1957 (Говь-Алтай), 1967 (Могод)</b> оны их газар хөдлөлтийг 3D газрын зураг дээр судалж, " +
      "<b>магнитуд–энерги</b>, <b>хагарлын урт–магнитуд</b>-ын хамаарал, эрчмийн <b>бууралт</b>-ыг тооцоолох; бүх хагарлын хамгийн их эрчмээр <b>аюулын зураг</b> гаргаж аймгийн төвүүдийг үнэлэх.",
    kit: ["Монголын 3D рельеф", "Идэвхтэй хагарал (8, УБ-ын орчмынх бүдүүвч)", "Голомт ба тасралт", "P, S долгионы цагираг", "Энергийн шоо (∝ E^1/3)", "Эрчим, аюулын зураг (MSK-64)"],
    theory: "<b>Энерги:</b> lg E = 1.5·M + 4.8 (Ж) — магнитуд 1-ээр өсөхөд энерги ≈ 32 дахин. 1 Мт TNT = 4.184·10¹⁵ Ж.<br>" +
      "<b>Хагарлын урт:</b> M = 5.08 + 1.16·lg L (км) (Уэллс–Копперсмит, бүх төрөл). <b>Эрчим</b> (MSK-64, Шебалин): I = 1.5·M − 3.5·lg √(Δ² + h²) + 3; Δ — хагарал (шугаман) " +
      "эсвэл голомт (цэгэн)-оос зай, h — гүн.<br><b>Аюулын зураг:</b> хагарал бүрийн хамгийн их M-ээр (урт → M) тооцсон эрчмийн их утга. Улаанбаатарын ойролцоох хагарал — бүдүүвч. " +
      "Бүх үнэлгээ — <b>сургалтын</b>; магнитуд, урт — ойролцоо.",
    safety: "Газар хөдлөхөд: «Тонгой — хамгаал — бариад бай»; цонх, тавиураас холд; сэгсрэлт зогсоход барилгаас гарч задгай талбайд оч; цахилгаан шат бүү ашигла; " +
      "хийн хавхлага хаа. Гамшгийн цүнх (ус, гар чийдэн, эм) бэлэн байлга.",
    steps: ["Газар хөдлөлтийг сонгож голомт, тасралт, эрчмийн зургийг 3D-д харна.", "«Газар хөдлөлт бүртгэх» — M, энерги, TNT, урт → M (1905, 1957, 1967 оныг заавал).",
      "Шугаман ба цэгэн эх үүсвэр, гүнийг өөрчилж эрчмийн бууралтыг харьцуулна.", "«Долгион харах» — P, S долгионы тархалт.",
      "«Аюулын үнэлгээ», «Аймгийн төвүүд» — аюулын зураг, хүснэгт.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "ev", n: "Газар хөдлөлт", opts: EV.map((e, q) => [String(q), `${e.name} ${e.year}, M${nf(e.M, 1)}`]), v: "1" },
      { k: "src", n: "Эх үүсвэр", opts: [["line", "Шугаман (хагарлын тасралт)"], ["point", "Цэгэн (голомт)"]], v: "line" },
      { k: "h", n: "Голомтын гүн", u: "км", min: 5, max: 40, step: 5, v: 20 },
      { k: "view", n: "Газрын зураг", opts: [["int", "Эрчмийн зураг"], ["haz", "Аюулын зураг"], ["elev", "Өндөршил"]], v: "int" },
      { k: "cht", n: "График", opts: [["att", "Эрчмийн бууралт"], ["en", "Энерги (TNT)"]], v: "att" },
    ],
    actions: [{ k: "rec", n: "Газар хөдлөлт бүртгэх", icon: "rec", pri: true }, { k: "wave", n: "Долгион харах", icon: "play" }, { k: "haz", n: "Аюулын үнэлгээ", icon: "zap" },
      { k: "city", n: "Аймгийн төвүүд", icon: "users" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай, км", y: "Эрчим, балл", type: "line", series: [{ n: "Эрчим", c: "#dc2626" }] },
    cols: ["Газар хөдлөлт / хот", "Он / аймаг", "M / эрчим", "Энерги, Ж / аюул", "TNT / ойрын хагарал", "Урт, км → M (W–C)", "Голомтод / зай"],
    view: mapView(K, { tz: -0.35, h: 8.4, w: 14.2 }),
    tick(dt) {
      dt = clamp(dt || 0, 0, 0.05); if (wt < 0) return; wt += dt; wac += dt; if (wac < 1 / 20) return; wac = 0;
      if (wt * 40 * 3.5 > 900) { wt = -1; ring.forEach((g) => { g.mesh.visible = false; }); wl.show(false); return; } waveSet();
    },
    reset() { st.seed = seed0(); st.rec = []; st.srcs = [P.src]; st.hs = [+P.h]; st.haz = 0; st.city = 0; st.wave = 0; wt = -1; wl.show(false); X.clearRows(); X.result(null); compute(); },
    onParam(k) {
      if (k === "ev" || k === "h" || k === "src") { if (k === "src") uniq(st.srcs, P.src, 2); if (k === "h") uniq(st.hs, +P.h, 8); compute(); X.step(k === "ev" ? 0 : 2); }
      else if (k === "view") { paint(); if (P.view === "haz") X.step(4); }
      else if (k === "cht") chart();
    },
    onAction(k) {
      const e = cur.e, rf = cur.rf;
      if (k === "rec") {
        const i = st.rec.findIndex((r) => r[0] === e.name && r[1] === e.year); if (i >= 0) st.rec.splice(i, 1); st.rec.push([e.name, e.year, e.M]); if (st.rec.length > 12) st.rec.shift();
        X.row([e.name, e.year, `M${nf(e.M, 1)}`, `${sci(qE(e.M))} Ж`, `${nf(qMt(e.M), 2)} Мт`, `${nfi(rf.L)} → M${nf(cur.Mwc, 1)}`, rom(cur.I0)]); X.step(1);
      } else if (k === "wave") { wt = 0; wac = 1; st.wave = 1; waveSet(); X.step(3); }
      else if (k === "haz") {
        const H0 = hazard(); let a8 = 0, a9 = 0, tot = 0; for (let q = 0; q < n; q++) { if (H0[q] !== H0[q]) continue; const A = I.A[Math.floor(q / W)]; tot += A; if (H0[q] >= 7.5) a8 += A; if (H0[q] >= 8.5) a9 += A; }
        st.haz = 1; X.setParam("view", "haz"); paint();
        X.row(["Аюулын зураг", `${FA.length} хагарал`, "—", `≥ VIII: ${nf(a8 / tot * 100, 1)} %`, `≥ IX: ${nf(a9 / tot * 100, 1)} %`, "M = 5.08 + 1.16·lg L", "h = 15 км"]); X.step(4);
      } else if (k === "city") {
        const L0 = cities(); st.city = 1; L0.slice(0, 8).forEach((c) => X.row([c.a.center, c.a.name, rom(c.ie), rom(c.ih), c.f.split(" (")[0], "—", `${nfi(c.d)} км`]));
        X.note(`Аюул хамгийн өндөр: ${L0[0]?.a.center || "—"} (${L0[0] ? rom(L0[0].ih) : "—"})`); X.step(4);
      } else if (k === "chk") score();
    },
    read: () => [["Газар хөдлөлт", `${cur.e.name} ${cur.e.year}`], ["Магнитуд", nf(cur.e.M, 1)], ["Энерги", `${sci(qE(cur.e.M))} Ж`], ["TNT-тэй тэнцүү", nf(qMt(cur.e.M), 2), "Мт"],
      ["Голомтын эрчим", rom(cur.I0)], ["Хагарлын урт (лавлах)", nfi(cur.rf.L), "км"], ["M (урт → W–C)", nf(cur.Mwc, 2)], ["Эх үүсвэр, гүн", `${P.src === "line" ? "шугаман" : "цэгэн"}, ${P.h} км`]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, rec: st.rec, srcs: st.srcs, hs: st.hs, haz: st.haz, city: st.city, wave: st.wave }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; const names = EV.map((e) => e.name);
      st.rec = (Array.isArray(s.rec) ? s.rec.slice(-12) : []).filter((r) => Array.isArray(r) && names.includes(r[0])).map((r) => { const e = EV[names.indexOf(r[0])]; return [e.name, e.year, e.M]; });
      st.srcs = (Array.isArray(s.srcs) ? s.srcs : []).filter((v) => v === "line" || v === "point").slice(0, 2);
      st.hs = (Array.isArray(s.hs) ? s.hs : []).map((v) => Math.round(num(v, 5, 40, 20) / 5) * 5).slice(0, 8);
      st.haz = s.haz ? 1 : 0; st.city = s.city ? 1 : 0; st.wave = s.wave ? 1 : 0; compute();
    },
    dispose() {},
  };
};

GK.engine("gmna", M);
})();
