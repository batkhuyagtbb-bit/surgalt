/* surgalt.mn — газарзүйн 15 салбарын (41 хөдөлгүүр: gglb gwld gdem … gmnd) НИЙТЛЭГ KIT: window.SGGeoKit (VERSION 1).
   lab-sim-itk.js (SGLabKit) ба lab-sim-bizk.js (SGBizKit)-ийн дээр суурилна; lab.js-ийн SD-ээр itk → bizk → geok → gdat → хөдөлгүүр дарааллаар ачаалагдана.
   window.SGGeoData (gdat — дэлхий, Монголын өгөгдөл)-аас ХАМААРАХГҮЙ; engine() түүнийг D болгон дамжуулна (байхгүй бол null).
     const GK = window.SGGeoKit, KIT = window.SGLabKit, BIZ = window.SGBizKit;
     const { clamp, nf, nfi, pack, keep, tx } = KIT, { rx, hash } = BIZ, { terrain, slope, viewshed, cmap } = GK;
     const M = {}; M.slope = (X, K, B, G, D, sub) => ({ title, … }); GK.engine("gter", M);
   API ХӨЛДСӨН: нэмж болно, өөрчилж/хасаж болохгүй. Нэгж: өндөр, зай — м (cell — нүдний хэмжээ, м); өнцөг — градус; уртраг/өргөрөг — [lon, lat] градус.
   ── А. Бүртгэл ─────────────────────────────────────────────────────────────────────────────
   engine(key, modes)  modes = {горим: (X, K, B, G, D, sub) => инстанс}; K = SGLabKit(X), B = SGBizKit.make(X, K), G = SGGeoKit.make(X, K), D = window.SGGeoData || null.
                       G, K, B-ийн dispose-ийг engine өөрөө дуудна (инстансын dispose-ийн дараа). Танигдахгүй горим, title-гүй инстанс → Error.
   selftest() → string[]  хоосон = бүгд зөв (≈0.1 с). isLow() → innerWidth < 760 эсвэл deviceMemory < 4 (бөөм, нягтралыг бууруул).
   Хүснэгт: D8 = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]] (0 = зүүн → цагийн зүүгээр; j доош = өмнө) · LANDFORM[10] (нэр) · LANDCOL[10] (өнгө)
            TKN {kind: монгол нэр} · BANDS [{k: "b1"…"b8", name, lam (мкм), w}] · OPT = b1…b7 · WL[25] (мкм) · SPEC {cls: {k, name, col, em, r: Float32Array(25)}}
            CLS (SPEC-ийн түлхүүр 20) · LCK {kind: [cls…]} · PROJS (proj нэрс) · CMAPS (өнгөний хуваарийн нэрс).
   ── Б. Grid ба санамсаргүй ────────────────────────────────────────────────────────────────────
   Grid = энгийн объект {w, h, a: Float32Array(w·h) (мөрөөр: k = j·w + i, j = 0 — ХОЙД зах), cell (м)}; NaN = өгөгдөлгүй (бүх функц алгасна/тунгалаг).
   grid(w, h, fill = 0, cell = 1) · gclone(g) · gget(g, i, j) (ойрын, хязгаарт тайрна) · bil(g, x, y) (нүдний координатаар билинеар) · gsample(g, u, v) (0…1)
   gstats(g | массив) → {min, max, mean, sd (эх олонлогийн), n} (NaN-гүй утгаар; n = 0 → NaN) · gmap(g, (v, i, j) => v') → шинэ Grid
   ghist(g, edges[]) → тоо[] · classOf(v, breaks[]) → 0…k−1 | −1 (мужаас гадуур/NaN; сүүлийн ангид дээд хил орно) · reclass(g, breaks, vals[]) → Grid
   area(mask | Grid, cell?) → м² (тэг биш, NaN биш нүд) · zonal(vg, zones (Uint8Array | Grid), nz) → [{n, sum, mean, min, max}] · heap(cap) — typed min-heap
   noise(seed) → {n2(x, y) (симплекс, −1…1), fbm(x, y, {oct = 5, lac = 2, gain = .5}), ridged(x, y, {oct}) (0…1), warp(x, y, amt = 1)} — тодорхойлогч.
   rx(seed), hash(…) — SGBizKit-ийнх (Math.random БҮҮ ашигла). R-ийг авдаг функцэд тоо (seed) эсвэл rx(…) өгч болно.
   ── В. Цэвэр функц (X шаардахгүй; бүгд SGGeoKit.*) ─────────────────────────────────────────────
   ГАДАРГА  terrain(seed, {n = 129 (9…257), kind = "hill", relief, base, cell = 30}) → Grid (+ .kind). kind: mount hill plain valley basin coast karst dunes volcano
            canyon. relief/base-ийн өгөгдмөл нь kind-аас (mount 500/1500, hill 160/1200, plain 50/900, valley 400/1300, basin 250/1100, coast 170/0 (30 % нь
            далайн түвшнээс доош), karst 120/1100, dunes 36/1000, volcano 750/1400, canyon 350/1300) — n = 129, cell = 30-д дундаж налуу бодит (уул ≈ 27°,
            тал ≈ 1°). Шуугиан нь физик масштабтай (3.84 км = 1): cell/n өөрчлөхөд барзгар байдал хадгалагдана; бүтэц (хөндий, конус) нь бүх талбайг хамарна.
   шинжилгээ slope(g, {method = "horn" | "zt" | "max", unit = "deg" | "pct"}) → Grid · aspect(g) → Grid (0 = хойд, цагийн зүүгээр; хавтгай = −1)
            hillshade(g, {az = 315, alt = 45, z = 1}) → Grid 0…1 · curvature(g) → {prof, plan, total} (Зевенберген–Торн, 1/(100 м); ГҮДГЭР = +, total = prof + plan)
            tpi(g, r = 3) → Grid (дөрвөлжин цонх (2r+1)², нүд − дундаж) · landform(g, {r1 = 3, r2 = 12, t = 1}) → Grid 0…9 (Вейсс; LANDFORM/LANDCOL-ийн индекс)
   ус зүй   fill(g, eps = 1e-3) → ШИНЭ Grid (приоритет-үер + ε налуу; NaN-ийн хөрш хүртэл урсана) · d8(g) → Int8Array (D8 индекс; −1 = гарц/хотгор)
            acc(g, dir) → Grid (өөрийгөө оруулсан нүдний тоо; NaN-д NaN) · streams(accG, thr) → Uint8Array · strahler(dir, mask, g) → Int8Array (0 = гол биш)
            basin(dir, g, i, j) → Uint8Array (тухайн нүдэнд урсах бүх нүд) · snapPour(accG, i, j, r = 3) → [i, j] (r дотор хамгийн их acc) · flowPath(dir, g, i, j) → [[i, j] …]
   изошугам contours(g, levels[]) → [{level, lines: [[[x, y] …] …]}] (марширах дөрвөлжин; x, y — нүдний бутархай координат; битүү шугам эхний цэгээ давтана)
            profile(g, [i0, j0], [i1, j1], n = 100) → [{d (м), z}] (билинеар)
   харагдац viewshed(g, i0, j0, {hObs = 1.7, hTgt = 0, maxR (м) = ∞, curv = false}) → Uint8Array (1 = харагдана). R2 туяа; curv → дэлхийн муруйлт + рефракц (k = .13)
   зай/өртөг costDist(costG, [[i, j] …]) → Grid (Дийкстра 8 хөрш, өртөг × м; costG ≤ 0 эсвэл NaN = саад; хүрэхгүй → NaN) · edt(mask | {a,w,h,cell}, w, h, cell) → Grid
            (тэг биш нүд хүртэлх евклидийн зай, м; Фельценшвалб)
   интерпол interp(pts [{x, y, v}] (нүдний координат), w, h, {method = "idw" | "nn" | "tin", p = 2, cell = 1}) → Grid (tin-ий гадна NaN) · delaunay(pts) → [[a, b, c] …]
            cv(pts, {method, p}) → {rmse, mae, me, err[]} (нэгийг хасах) · cvRmse(pts, o) → тоо
   элэгдэл  (Grid-ийг БАЙРАНД нь өөрчилнө) erodeHydro(g, R, {drops = 2e4, radius = 3, inertia, cap, erode, deposit, evap, life}) → {eroded, deposited} (м³)
            erodeThermal(g, {talus = .6 (tan), k = .5, it = 10}) → {moved} · diffuse(g, κ (м²/жил), dt (жил)) → g (тогтвортой дэд алхмууд)
            streamPower(g, {K = 1e-5, m = .5, n = 1, U = 0 (м/жил), dt = 100}) → {dz} (Браун–Уиллетт далд схем) · landEvo(g, {K, m, n, U, kappa, dt = 500, talus}, steps)
            → {t (жил), relief, mean}
   ДЭЛХИЙ   hav(a, b) → км (R = 6371) · bearing(a, b) → 0…360 · dest(a, brg, км) → [lon, lat] · gcPath(a, b, n = 64) → [[lon, lat] …] · wrap180(lon)
            polyArea(poly) → км² (бөмбөрцөг дээр) · pip(pt, poly) · bbox(poly) → [w, s, e, n] · centroid(poly) → [lon, lat]
   нар      sun(lat, doy, hour = 12 (орон нутгийн цаг), lon = 0, tz = lon/15) → {decl, eqt (мин), ha, alt, az (0 = хойд), dayLen (рефракцтай, −0.833°), dayLen0
            (геометр), noon, rise, set (туйлд NaN), noonAlt, polar: "" | "day" | "night"} (NOAA) · insol(lat, doy) → МДж/м²·хоног (агаар мандлын дээд хил, S₀ = 1361)
            orbitPos(doy) → {x, z (а.н.; Нар (0,0,0)), r, anomaly, Ls (нарны уртраг)}; θ = Ls + 180°, z = −r·sinθ (дээрээс харахад цагийн зүүний эсрэг)
   проекц   proj(name, {lon0 = 0, lat0, lat1, lat2}) → {name, label, kind, prop, opt, fwd(lon, lat) → [x, y] | null (R = 1), inv(x, y) → [lon, lat] | null}
            name: eqc merc mill cea tmerc lcc aea aeqd ortho stere gnom moll robin sinu (lcc/aea: lat1 = 30, lat2 = 60, lat0 = 45; бусад lat0 = 0)
            tissot(p, lon, lat) → {h, k, s (талбайн), a, b, omega (өнцгийн хамгийн их гажилт°), theta} · graticule(p, step = 15) → полилайн[] (+ .mer, .v)
            utm(lon, lat, zone?) → {e, n, zone, hemi: "N" | "S"} (Крюгер n⁴, WGS84; mm нарийвчлал) · utmInv(e, n, zone, hemi = "N") → [lon, lat] · utmZone(lon)
   ӨНГӨ     cmap(name, t) → [r, g, b] (0…255) — муж: topo, ndvi, div нь −1…1, бусад 0…1 (cmDom(name) → [lo, hi]) · cmapHex(name, t) → "#rrggbb" (кэштэй)
            lut(name) → Uint8Array(768) · CMAPS: elev bathy topo ndvi temp prec div viridis gray heat soil snow · catPal(k) → hex[] · h2r(hex) · r2h([r,g,b])
            classify(vals | Grid, k = 5, "eq" | "quant" | "jenks" | "sd") → breaks[k+1] (jenks: Фишер–Женкс, ≤ 800 түүвэр)
   ЗАЙНААС  refl(cls, λ мкм) → 0…1 · green(doy, a = 135, b = 265) → 0…1 (фенологи) · scene(seed, {w = 96, h = 96, cover (Uint8Array | landcover()), cls, mix
            {cls: жин}, doy = 200, noise = .02, haze = 0, lat = 47}) → {w, h, cls[], cover, b: {b1…b7 (ойлт 0…1), b8 (гэрэлтэлтийн темп., K)}, lst (°C), t}
            landcover(seed, {w, h, kind: rural urban forest steppe desert mountain lake mixed, t (жил 0…50, өөрчлөлт)}) → {w, h, cover, cls, kind, t}
            idx.ndvi|ndwi|mndwi|ndbi|ndsi|nbr|evi(scene) · idx.savi(scene, L = .5) · idx.nd(A, B) → Float32Array
            cls.mindist(s, samples, bands?) · cls.ml(s, samples, bands?) · cls.knn(s, samples, k = 5, bands?) · cls.rf(s, samples, {trees = 15, depth = 6, bands}, R)
            → Uint8Array (+ .names = samples-ийн түлхүүрүүд); samples = {нэр: [[i, j] …]} · cls.kmeans(s, k, R, bands?) → Uint8Array (+ .centers; гэрэлтлээр эрэмбэлсэн)
            accuracy(truth, pred, nC) → {cm[үнэн][ангилсан], n, oa, kappa, ua[], pa[]} · sar(cover | landcover(), {seed, look = 4, pol = "VV" | "VH" | "HH"}) → дБ
   ── Г. G = SGGeoKit.make(X, K) (engine өгнө; бүх объект G.dispose()-оор цэвэрлэгдэнэ) ───────────────────────────────
   G.low, G.lin (sRGB → шугаман LUT[256]), G.ray() — сүүлийн заагчийн туяа (X.tag-ийн fn дотор дарсан цэгийг олоход) | null
   G.terrain(grid, {size = 12 (дм, өргөн), hx = 2 (босоо өсгөлт), at, color = "elev" | cmap нэр | (z, i, j) => [r,g,b] | {g: Grid, cmap, min, max, classes, fn},
            sea (м | null), shade = true (hillshade өнгөнд шингэнэ), base = true (суурь, хана), lift = .3, zref, pick(i, j), tag}) → T:
            {g, mesh, W, D, sH (дм/м хэвтээ), vS (дм/м босоо), yOf(z), grid(), set(grid?, {rebase}) (ижил хэмжээ), recolor(color), shade(bool), sea(v | null),
             overlay(canvas | null) (гадаргад наана; канвас өөрчлөгдвөл дахин дууд), c2w(i, j, lift) → Vector3, zAt(i, j), w2c(v3) → [i, j] | null, hit(ray) → [i, j] | null,
             mark(i, j, color, s = 1) → Group, place(obj, i, j), line([[i, j] …], color, {max, r, glow, lift}) → {mesh, color, set(pts)},
             segs(lines (contours-ийн lines), color, {op, lift}) → {mesh, set(lines)}, dispose()}. isLow үед 129-өөс том Grid-ийг 2 алхмаар.
   G.water(w, d, y, {color, opacity, amp, at, parent}) → Mesh (давалгаатай) · G.sky(color, {gnd, r}) → Mesh · G.arrow(from, to, color, r) → {g, set(from, to)}
   G.globe({r = 3, at, tilt = 23.44, paint(ctx, W, H) (тэгш өнцөгт тор: x = (lon+180)/360·W), grid = true, night, sun (Vector3 | [x,y,z]), amb, tag}) →
            {g, tilt, spin, mesh, axis, ctx, cv, W, H, r, ll(lat, lon, rr) → Vector3 (spin-ий локал), repaint(paint?), marker(lat, lon, color, size) → Mesh,
             arc(a, b, color, hgt) → {mesh, color, set(a, b, hgt)}, setTilt(°), setSun(v | null) (өдөр/шөнө), dispose()}
   G.block({w = 8, d = 5, layers: [{h, color, name, pat: granite sand shale lime coal}], dip (°), strike (°), fold {amp, wl}, fault {x, dipDeg, throw, type: normal |
            reverse | strike}, top (Grid — элэгдлийн гадарга), cut = true (зүсэлт), at}) → {g, H, w, d, lay(x, y, z) → давхаргын индекс, set(o), label(k, текст), dispose()}
   G.trees(n, {kind: conifer larch broad birch palm shrub cactus grass saxaul, scale, shadow, parent}) → {g, count, set(i, x, y, z, s, tint −1…1), hide(i)}
   G.parts(n, {size = .05, color, add, parent}) → {g (Points), n, set(i, x, y, z), col(i, hex), hide(i), flush()} — кадр бүрт set → flush
   G.board(cw = 1024, ch = 640, {w = 12, at = [0, 0, 2.9], tilt = −1.15, frame = true, title}) → {g, mesh, cv, ctx, cw, ch, w, h, dirty(), dispose()} (≤ 10 Гц, томруулна)
   G.city(lots [{x, z, w, d, h, c}]) → {g, count, set(i, q)} · G.cloud(n, {at, spread, y}) → {g, count, set(i, x, y, z, s), hide(i), drift(dt, vx)}
   ── Д. 2D газрын зураг (канвас) ─────────────────────────────────────────────────────────────
   map2d(ctx, {x, y, w, h, bbox [w, s, e, n], proj, pad = 6}) → M (бүх арга M-ийг буцаана, тэгш өнцөгтөөр clip): M.box, M.s, M.xy(lon, lat) → [px, py] | null,
            M.ll(px, py) → [lon, lat] | null, bg(color), poly(poly | [rings], fill, stroke, lw) (evenodd), line(pts, stroke, lw, dash), pt(q, r, fill, stroke),
            text(q, str, {size, w, align, base, dx, dy, max, color, halo}), grat(step, {labels, color}), scale(км?), north(), legend([{t, c, line}], "br" | "tl" …, {title, size}),
            raster(g (+ g.bbox), cmap, alpha, {min, max, classes, smooth}) (проекцтой бол дахин түүвэрлэж кэшилнэ), choro([{poly, v}], breaks, cmap | colors[], {stroke, lw, nan}),
            sym(q, v, vmax, rmax, fill) (пропорциональ тойрог), flow(a, b, wd, color), frame(color, lw)
   rasterize(g, cmap | (v, i, j) => [r,g,b,a?], {min, max, classes, alpha, sea, slot}) → канвас (нэг нүд = нэг px; слотоор дахин ашиглана)
   drawGrid(ctx, g, cmap, x, y, w, h, o) · legendBar(ctx, cmap, min, max, x, y, w, h, unit, {s, color}) · textFit(ctx, str, maxW) → "…"-тай мөр
   ── Е. Дүрэм ───────────────────────────────────────────────────────────────────────────────
   spec-chem §3: seeded rng (reset — шинэ seed, snap-д seed), snap ≤ 24 KB, load шалгалттай, «Дүгнэлт» /100, NaN/undefined текстгүй, dt-г тайр, канвас ≤ 10 Гц.
   Кадр бүрт geometry/material/canvas бүү үүсгэ: T.set(), recolor(), overlay(), line.set(), segs.set()-ийг ПАРАМЕТР өөрчлөгдөхөд л дууд. 257 Grid дээр slope/acc/viewshed
   < 20 мс, fill ≈ 20 мс, contours (20 түвшин) ≈ 100 мс, landform ≈ 20 мс. Монгол текст, брэнд/програмын нэргүй. */
(() => {
"use strict";
const L = window.SGLab, T = window.THREE, KIT = window.SGLabKit, BIZ = window.SGBizKit; if (!L || !T || !KIT || !BIZ || window.SGGeoKit) return;
const { clamp, lerp, fin, nf, tx, ticks } = KIT, { rx, hash } = BIZ;
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, RE = 6371.0, SQ2 = Math.SQRT2;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const asR = (R) => (typeof R === "function" ? (R.int ? R : Object.assign(R, { int: (a, b) => a + Math.floor(R() * (b - a + 1)) })) : rx(Math.floor(fin(+R, 1)) || 1));
const fr32 = Math.fround;
// D8 — 8 хөршийн [di, dj] (0 = зүүн/баруун биш: i өсөх = ЗҮҮН (east), j өсөх = ӨМНӨ): → ↘ ↓ ↙ ← ↖ ↑ ↗
const D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const D8L = D8.map(([a, b]) => (a && b ? SQ2 : 1));

/* ======================= шуугиан (simplex 2D, seed-тэй) ======================= */
const GX = new Float32Array(16), GY = new Float32Array(16);
for (let k = 0; k < 16; k++) { GX[k] = Math.cos(k * TAU / 16 + 0.2); GY[k] = Math.sin(k * TAU / 16 + 0.2); }
const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
function noise(seed) {
  const R = rx(hash(fin(+seed, 1), "noise")), p = Array.from({ length: 256 }, (_, i) => i), P = new Uint8Array(512); R.shuffle(p);
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  const n2 = (x, y) => {
    const s = (x + y) * F2, i = Math.floor(x + s), j = Math.floor(y + s), t = (i + j) * G2, x0 = x - i + t, y0 = y - j + t, i1 = x0 > y0 ? 1 : 0, j1 = 1 - i1;
    const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2, ii = i & 255, jj = j & 255; let n = 0, q, g;
    if ((q = 0.5 - x0 * x0 - y0 * y0) > 0) { g = P[ii + P[jj]] & 15; q *= q; n += q * q * (GX[g] * x0 + GY[g] * y0); }
    if ((q = 0.5 - x1 * x1 - y1 * y1) > 0) { g = P[ii + i1 + P[jj + j1]] & 15; q *= q; n += q * q * (GX[g] * x1 + GY[g] * y1); }
    if ((q = 0.5 - x2 * x2 - y2 * y2) > 0) { g = P[ii + 1 + P[jj + 1]] & 15; q *= q; n += q * q * (GX[g] * x2 + GY[g] * y2); }
    return clamp(n * 99, -1, 1);
  };
  const fbm = (x, y, o) => {
    const oc = o?.oct ?? 5, lac = o?.lac ?? 2, gain = o?.gain ?? 0.5; let a = 0, amp = 1, f = 1, s = 0;
    for (let k = 0; k < oc; k++) { a += amp * n2(x * f + k * 19.17, y * f - k * 7.31); s += amp; amp *= gain; f *= lac; } return a / s;
  };
  const ridged = (x, y, o) => {
    const oc = o?.oct ?? 5; let a = 0, amp = 1, f = 1, s = 0, wt = 1;
    for (let k = 0; k < oc; k++) { let v = 1 - Math.abs(n2(x * f + k * 31.7, y * f + k * 11.3)); v *= v * wt; wt = clamp(v * 2, 0, 1); a += v * amp; s += amp; amp *= 0.5; f *= 2.03; }
    return a / s;
  };
  const warp = (x, y, amt = 1) => fbm(x + amt * fbm(x + 1.7, y + 9.2, { oct: 3 }), y + amt * fbm(x + 8.3, y + 2.8, { oct: 3 }));
  return { n2, fbm, ridged, warp };
}

/* ======================= Grid ======================= */
const meta = (g, o) => { for (const k of ["x0", "y0", "bbox"]) if (g[k] !== undefined) o[k] = g[k]; return o; };
function grid(w, h, fill = 0, cell = 1) { w = Math.max(1, w | 0); h = Math.max(1, h | 0); const a = new Float32Array(w * h); if (fill) a.fill(fill); return { w, h, a, cell }; }
const like = (g, fill = 0) => meta(g, grid(g.w, g.h, fill, g.cell));
const gclone = (g) => meta(g, { w: g.w, h: g.h, a: Float32Array.from(g.a), cell: g.cell });
const gget = (g, i, j) => g.a[clamp(Math.round(j), 0, g.h - 1) * g.w + clamp(Math.round(i), 0, g.w - 1)];
// bil — нүдний координатаар (x = i, y = j) билинеар; захаас гарвал хавчина
function bil(g, x, y) {
  const { w, h, a } = g; x = clamp(x, 0, w - 1); y = clamp(y, 0, h - 1);
  const i = Math.min(w - 2, Math.floor(x)), j = Math.min(h - 2, Math.floor(y)), fx = x - Math.max(0, i), fy = y - Math.max(0, j);
  if (w < 2 || h < 2) return a[Math.round(y) * w + Math.round(x)];
  const k = j * w + i; return (a[k] * (1 - fx) + a[k + 1] * fx) * (1 - fy) + (a[k + w] * (1 - fx) + a[k + w + 1] * fx) * fy;
}
const gsample = (g, u, v) => bil(g, clamp(u, 0, 1) * (g.w - 1), clamp(v, 0, 1) * (g.h - 1));
function gstats(g) {
  const a = g.a || g; let n = 0, s = 0, ss = 0, mn = Infinity, mx = -Infinity;
  for (let k = 0; k < a.length; k++) { const v = a[k]; if (v !== v) continue; n++; s += v; ss += v * v; if (v < mn) mn = v; if (v > mx) mx = v; }
  const mean = n ? s / n : NaN; return { min: n ? mn : NaN, max: n ? mx : NaN, mean, sd: n ? Math.sqrt(Math.max(0, ss / n - mean * mean)) : NaN, n };
}
function gmap(g, fn) { const o = like(g), { w, h } = g; for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) o.a[k] = fn(g.a[k], i, j); return o; }
function ghist(g, edges) {
  const a = g.a || g, n = edges.length - 1, c = new Array(Math.max(0, n)).fill(0);
  for (let k = 0; k < a.length; k++) { const q = classOf(a[k], edges); if (q >= 0) c[q]++; } return c;
}
// classOf(v, breaks) → 0…k−1 (сүүлийн ангид дээд хил орно), мужаас гарвал / NaN → −1
function classOf(v, b) {
  const n = b.length - 1; if (!(v >= b[0] && v <= b[n])) return -1; let lo = 0, hi = n - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (b[m] <= v) lo = m; else hi = m - 1; } return lo;
}

/* ======================= гадарга үүсгэх ======================= */
const TK = { mount: [500, 1500], hill: [160, 1200], plain: [50, 900], valley: [400, 1300], basin: [250, 1100], coast: [170, 0], karst: [120, 1100],
  dunes: [36, 1000], volcano: [750, 1400], canyon: [350, 1300] };
const TKN = { mount: "Уулс (хяр, оргил, ам)", hill: "Толгодот газар", plain: "Тал", valley: "Голын хөндий", basin: "Хотгор", coast: "Далайн эрэг",
  karst: "Карст (тогтоол хотгор)", dunes: "Элсэн манхан", volcano: "Галт уул", canyon: "Хавцал (давхаргат өндөрлөг)" };
// terrain — u, v ∈ [0, 1] бүтэц (хөндий, конус, хотгор …), x, y — физик масштабтай шуугиан (3.84 км = 1): n, cell өөрчлөхөд налуу бодитоор хадгалагдана
function terrain(seed, o = {}) {
  const kind = TK[o.kind] ? o.kind : "hill", n = clamp(Math.round(o.n || 129), 9, 257), cell = o.cell || 30, rel = o.relief ?? TK[kind][0], base = o.base ?? TK[kind][1];
  const N = noise(hash(fin(+seed, 1), kind)), R = rx(hash(fin(+seed, 1), kind, 1)), g = grid(n, n, 0, cell), a = g.a, ph = R() * TAU, sh = R() - 0.5, ps = (n - 1) * cell / 3840;
  const pits = kind === "karst" ? Array.from({ length: Math.round(34 * ps * ps) || 1 }, () => [R(), R(), (0.016 + 0.04 * R()) / ps, 0.05 + 0.12 * R()]) : null;
  const wd = 0.35 + 0.3 * R(), cw = Math.cos(wd), sw = Math.sin(wd), vx = 0.5 + 0.05 * sh, vy = 0.5 - 0.04 * sh, O3 = { oct: 3 }, O4 = { oct: 4 }, O5 = { oct: 5 }, OH = { oct: 4, gain: 0.42 };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = i / (n - 1), v = j / (n - 1), x = u * ps, y = v * ps; let f;
    if (kind === "mount") { const r = N.ridged(x * 1.9 + 0.3 * N.fbm(x * 0.6, y * 0.6, O3), y * 1.9 + 0.3 * N.fbm(x * 0.6 + 5, y * 0.6 + 3, O3), O5);
      f = 0.7 * r + 0.3 * (0.5 + 0.5 * N.fbm(x * 0.7, y * 0.7, O4)); }
    else if (kind === "hill") f = 0.5 + 0.5 * N.fbm(x * 2.4, y * 2.4, OH) + 0.12 * (u * 0.6 + v * 0.4);
    else if (kind === "plain") f = 0.6 * (1 - v * 0.7 - u * 0.3) + 0.2 * N.fbm(x * 1.6, y * 1.6, O4) + 0.03 * N.fbm(x * 7, y * 7, O3);
    else if (kind === "valley") { const cx = 0.5 + 0.16 * Math.sin(v * 5.2 + ph) + 0.07 * N.n2(v * 2.3, 7.1), d = Math.abs(u - cx);
      f = 0.14 * (1 - v) + sstep(0.025, 0.42, d) * (0.4 + 0.6 * (0.5 + 0.5 * N.fbm(x * 2.6, y * 2.6, OH))) * 0.86; }
    else if (kind === "basin") { const r = Math.hypot(u - vx, v - vy) * 2 + 0.2 * N.fbm(u * 2.5, v * 2.5, O3);
      f = Math.pow(sstep(0.22, 1.05, r), 0.9) * 0.8 + 0.2 * (0.5 + 0.5 * N.fbm(x * 3, y * 3, OH)) * sstep(0.1, 0.5, r); }
    else if (kind === "coast") f = 0.75 * (u * 1.15 - 0.1) + 0.3 * N.fbm(u * 2.2 + x * 0.5, v * 2.2 + y * 0.5, OH) + 0.08 * N.ridged(x * 3, y * 3, O3);
    else if (kind === "karst") { f = 0.6 + 0.16 * N.fbm(x * 2, y * 2, O4) - 0.1 * Math.pow(1 - Math.abs(N.n2(x * 6, y * 6)), 3);
 }
    else if (kind === "dunes") { const p = (x * cw + y * sw) * 14 + 1.2 * N.fbm(x * 2.2, y * 2.2, O3) + 0.4 * N.n2(x * 5, y * 5), q = p - Math.floor(p);
      const pr = q < 0.72 ? sstep(0, 1, q / 0.72) : 1 - sstep(0, 1, (q - 0.72) / 0.28);
      f = pr * (0.55 + 0.45 * (0.5 + 0.5 * N.fbm(x * 1.8 + 3, y * 1.8, O3))) + 0.25 * (0.5 + 0.5 * N.fbm(x * 1.5, y * 1.5, O3)); }
    else if (kind === "volcano") { const r = Math.hypot(u - vx, v - vy), an = Math.atan2(v - vy, u - vx), rc = 0.05;
      f = r < rc ? Math.exp(-rc / 0.16) - 0.2 * Math.sqrt(1 - (r / rc) ** 2) : Math.exp(-r / 0.16);
      f -= 0.05 * sstep(0.05, 0.3, r) * (1 - Math.abs(N.n2(Math.cos(an) * 5, Math.sin(an) * 5 + r * 3))); f += 0.08 * (0.5 + 0.5 * N.fbm(x * 3, y * 3, O3)); }
    else { const cy = 0.5 + 0.18 * Math.sin(u * 4.4 + ph) + 0.07 * N.n2(u * 3, 2.2), cx2 = 0.62 + 0.06 * Math.sin(v * 6 + ph);
      const d = Math.min(Math.abs(v - cy), v < cy ? Math.abs(u - cx2) * 1.4 + 0.02 : 9), t = sstep(0.008, 0.26, d), q = t * 4, k = Math.floor(Math.min(q, 3.999));
      f = (0.1 + 0.9 * (k + sstep(0.55, 0.85, q - k)) / 4) * (0.93 + 0.05 * N.fbm(x * 2, y * 2, O3)) - 0.05 * u * (1 - t) + 0.006 * N.fbm(x * 12, y * 12, O3); }
    a[j * n + i] = f;
  }
  if (pits) for (const [px, py, rr, dp] of pits) { const m = n - 1, i0 = Math.max(0, Math.floor((px - rr) * m)), i1 = Math.min(m, Math.ceil((px + rr) * m));
    for (let j = Math.max(0, Math.floor((py - rr) * m)), j1 = Math.min(m, Math.ceil((py + rr) * m)); j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = ((i / m - px) ** 2 + (j / m - py) ** 2) / (rr * rr); if (q < 1) a[j * n + i] -= dp * (1 - q) * (1 - q); } }
  const st = gstats(g), sp = (st.max - st.min) || 1;
  for (let k = 0; k < a.length; k++) { let t = (a[k] - st.min) / sp; if (kind === "mount") t = Math.pow(t, 1.35); a[k] = t; }
  if (kind === "coast") { const s = Float32Array.from(a).sort(), q = s[Math.floor(s.length * 0.3)]; for (let k = 0; k < a.length; k++) a[k] = base + rel * (a[k] - q) / (1 - q); }
  else for (let k = 0; k < a.length; k++) a[k] = base + rel * a[k];
  g.kind = kind; return g;
}

/* ======================= гадаргын шинжилгээ ======================= */
// win — 3×3 цонх (захад хамгийн ойрын утга; NaN хөршийг төвөөр орлоно), sx/sy — баруун/зүүн, хойд/өмнөд хөршийн хоорондох нүдний тоо (1 | 2)
function win(g, fn) {
  const { w, h, a } = g;
  for (let j = 0; j < h; j++) {
    const jn = j > 0 ? j - 1 : 0, js = j < h - 1 ? j + 1 : h - 1, rn = jn * w, r0 = j * w, rs = js * w, sy = (js - jn) || 1;
    for (let i = 0; i < w; i++) {
      const iw = i > 0 ? i - 1 : 0, ie = i < w - 1 ? i + 1 : w - 1, e = a[r0 + i], q = (v) => (v === v ? v : e);
      fn(r0 + i, q(a[rn + iw]), q(a[rn + i]), q(a[rn + ie]), q(a[r0 + iw]), e, q(a[r0 + ie]), q(a[rs + iw]), q(a[rs + i]), q(a[rs + ie]), (ie - iw) || 1, sy);
    }
  }
}
// hornPQ — Хорны 3-р эрэмбийн ялгавар: p = ∂z/∂x (зүүн тийш), q = ∂z/∂y (ӨМНӨ тийш)
function hornPQ(g, P, Q) {
  const c = g.cell || 1;
  win(g, (k, a, b, cc, d, e, f, gg, h, i, sx, sy) => { P[k] = ((cc + 2 * f + i) - (a + 2 * d + gg)) / (4 * sx * c); Q[k] = ((gg + 2 * h + i) - (a + 2 * b + cc)) / (4 * sy * c); });
}
const SCR = {};
const scr = (key, n, T0 = Float32Array) => { let s = SCR[key]; if (!s || s.length < n) SCR[key] = s = new T0(n); return s; };
function slope(g, o = {}) {
  const out = like(g), m = o.method || "horn", pct = o.unit === "pct", c = g.cell || 1, { w, h, a } = g, N = w * h, f = (t) => (pct ? t * 100 : Math.atan(t) * R2D);
  if (m === "max") {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = j * w + i, e = a[k]; if (e !== e) { out.a[k] = NaN; continue; } let s = 0;
      for (let q = 0; q < 8; q++) { const ii = i + D8[q][0], jj = j + D8[q][1]; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const z = a[jj * w + ii]; if (z === z) s = Math.max(s, (e - z) / (D8L[q] * c)); }
      out.a[k] = f(s);
    }
    return out;
  }
  if (m === "zt") { win(g, (k, a0, b, cc, d, e, ff, gg, hh, i, sx, sy) => { out.a[k] = e === e ? f(Math.hypot((ff - d) / (sx * c), (hh - b) / (sy * c))) : NaN; }); return out; }
  const P = scr("p", N), Q = scr("q", N); hornPQ(g, P, Q); for (let k = 0; k < N; k++) out.a[k] = a[k] === a[k] ? f(Math.hypot(P[k], Q[k])) : NaN; return out;
}
// aspect — налуугийн харах зүг: 0 = хойд, 90 = зүүн (east), цагийн зүүгээр; тэгш = −1
function aspect(g) {
  const out = like(g), N = g.w * g.h, P = scr("p", N), Q = scr("q", N); hornPQ(g, P, Q);
  for (let k = 0; k < N; k++) { if (g.a[k] !== g.a[k]) { out.a[k] = NaN; continue; } const p = P[k], q = Q[k]; if (p * p + q * q < 1e-12) { out.a[k] = -1; continue; } let az = Math.atan2(-p, q) * R2D;
    if (az < 0) az += 360; out.a[k] = az; }
  return out;
}
function hsInto(g, out, az = 315, alt = 45, z = 1) {
  const N = g.w * g.h, P = scr("p", N), Q = scr("q", N), A = az * D2R, H = alt * D2R, lx = Math.sin(A) * Math.cos(H), ly = Math.cos(A) * Math.cos(H), lz = Math.sin(H); hornPQ(g, P, Q);
  for (let k = 0; k < N; k++) { const p = P[k] * z, q = Q[k] * z, v = (-p * lx + q * ly + lz) / Math.sqrt(p * p + q * q + 1); out[k] = g.a[k] === g.a[k] ? (v > 0 ? v : 0) : NaN; }
  return out;
}
const hillshade = (g, o = {}) => { const out = like(g); hsInto(g, out.a, o.az ?? 315, o.alt ?? 45, o.z ?? 1); return out; };
// curvature — Зевенбергер–Торн; нэгж 1/(100 м); бүгд ЭЕРЭГ = гүдгэр (convex), СӨРӨГ = хотгор; total = prof + plan
function curvature(g) {
  const prof = like(g), plan = like(g), total = like(g), L = g.cell || 1, L2 = L * L;
  win(g, (k, a, b, c, d, e, f, gg, h, i) => {
    if (e !== e) { prof.a[k] = plan.a[k] = total.a[k] = NaN; return; }
    const D = ((d + f) / 2 - e) / L2, E = ((b + h) / 2 - e) / L2, F = (-a + c + gg - i) / (4 * L2), G = (f - d) / (2 * L), H = (b - h) / (2 * L), s = G * G + H * H;
    total.a[k] = -200 * (D + E); if (s < 1e-14) { prof.a[k] = plan.a[k] = total.a[k] / 2; return; }
    prof.a[k] = -200 * (D * G * G + E * H * H + F * G * H) / s; plan.a[k] = -200 * (D * H * H + E * G * G - F * G * H) / s;
  });
  return { prof, plan, total };
}
// tpi — z − (2r+1)² квадрат цонхны (төвгүй) дундаж; нийлбэрийн хүснэгтээр O(N)
function tpi(g, r = 3) {
  const { w, h, a } = g, out = like(g), S = new Float64Array((w + 1) * (h + 1)), C = new Float64Array((w + 1) * (h + 1)), W1 = w + 1; r = Math.max(1, r | 0);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = a[j * w + i], ok = v === v; S[(j + 1) * W1 + i + 1] = (ok ? v : 0) + S[j * W1 + i + 1] + S[(j + 1) * W1 + i] - S[j * W1 + i];
    C[(j + 1) * W1 + i + 1] = (ok ? 1 : 0) + C[j * W1 + i + 1] + C[(j + 1) * W1 + i] - C[j * W1 + i]; }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, e = a[k]; if (e !== e) { out.a[k] = NaN; continue; }
    const i0 = Math.max(0, i - r), i1 = Math.min(w, i + r + 1), j0 = Math.max(0, j - r), j1 = Math.min(h, j + r + 1), q = (A) => A[j1 * W1 + i1] - A[j0 * W1 + i1] - A[j1 * W1 + i0] + A[j0 * W1 + i0];
    const n = q(C) - 1; out.a[k] = n > 0 ? e - (q(S) - e) / n : 0;
  }
  return out;
}
const LANDFORM = ["Хавцал, гүн зүсэгдсэн гол", "Налуугийн жалга, гүехэн хөндий", "Өндөрлөгийн жалга, голын эх", "U хэлбэрийн хөндий", "Тал, тэгш газар", "Задгай налуу",
  "Дээд налуу, тэгш оройт өндөрлөг", "Хөндий дэх толгод, жижиг хяр", "Налуугийн хяр, тал дахь толгод", "Уулын орой, өндөр хяр"];
const LANDCOL = ["#1e3a8a", "#2563eb", "#60a5fa", "#0d9488", "#d9f99d", "#facc15", "#f97316", "#a16207", "#b91c1c", "#f8fafc"];
// landform — Вайссын (2001) TPI ангилал: жижиг (r1) ба том (r2) TPI-г стандартчилж ±t·sd, налуу 5°
function landform(g, o = {}) {
  const s = tpi(g, o.r1 ?? 3), l = tpi(g, o.r2 ?? 12), sl = slope(g), out = like(g), t = o.t ?? 1, ss = gstats(s).sd || 1, ls = gstats(l).sd || 1;
  for (let k = 0; k < out.a.length; k++) {
    const S = s.a[k] / ss, Lq = l.a[k] / ls; if (S !== S || Lq !== Lq) { out.a[k] = NaN; continue; }
    const a = S <= -t ? 0 : S >= t ? 2 : 1, b = Lq <= -t ? 0 : Lq >= t ? 2 : 1;
    out.a[k] = a === 0 ? b : a === 2 ? 7 + b : b === 0 ? 3 : b === 2 ? 6 : sl.a[k] <= 5 ? 4 : 5;
  }
  return out;
}

/* ---------- приоритет дараалал (typed, ургадаг) ---------- */
function heap(cap = 1024) {
  let I = new Int32Array(cap), V = new Float64Array(cap), n = 0;
  return { get n() { return n; },
    push(k, v) { if (n === I.length) { const I2 = new Int32Array(n * 2), V2 = new Float64Array(n * 2); I2.set(I); V2.set(V); I = I2; V = V2; }
      let c = n++; while (c > 0) { const p = (c - 1) >> 1; if (V[p] <= v) break; I[c] = I[p]; V[c] = V[p]; c = p; } I[c] = k; V[c] = v; },
    pop() { const top = I[0], k = I[--n], v = V[n]; let c = 0; for (;;) { let m = 2 * c + 1; if (m >= n) break; if (m + 1 < n && V[m + 1] < V[m]) m++; if (V[m] >= v) break; I[c] = I[m]; V[c] = V[m]; c = m; }
      I[c] = k; V[c] = v; return top; },
    key: () => V[0] };
}
// fill — Priority-Flood + ε (Barnes 2014): хил ба NaN-ий хөршөөс эхэлж хотгорыг z + ε-ээр дүүргэнэ → шинэ Grid
function fill(g, eps = 1e-3) {
  const { w, h } = g, N = w * h, o = gclone(g), a = o.a, cl = new Uint8Array(N), H = heap(N);
  for (let k = 0; k < N; k++) if (a[k] !== a[k]) cl[k] = 1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i; if (cl[k]) continue; let edge = i === 0 || j === 0 || i === w - 1 || j === h - 1;
    if (!edge) for (let q = 0; q < 8 && !edge; q++) { const z = a[(j + D8[q][1]) * w + i + D8[q][0]]; if (z !== z) edge = true; }
    if (edge) { cl[k] = 1; H.push(k, a[k]); }
  }
  while (H.n) {
    const c = H.pop(), zc = a[c], ci = c % w, cj = (c / w) | 0;
    for (let q = 0; q < 8; q++) {
      const ii = ci + D8[q][0], jj = cj + D8[q][1]; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const n = jj * w + ii; if (cl[n]) continue; cl[n] = 1;
      if (a[n] <= zc) { let v = fr32(zc + eps); if (v <= zc) v = fr32(zc + Math.abs(zc) * 2.4e-7 + eps); a[n] = v; }
      H.push(n, a[n]);
    }
  }
  return o;
}
// d8 — хамгийн их уналттай хөрш (0–7), уналтгүй (гарц/хотгор, NaN) → −1
function d8(g) {
  const { w, h, a } = g, c = g.cell || 1, dir = new Int8Array(w * h).fill(-1);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, e = a[k]; if (e !== e) continue; let best = 0, bq = -1;
    for (let q = 0; q < 8; q++) { const ii = i + D8[q][0], jj = j + D8[q][1]; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const z = a[jj * w + ii]; if (z !== z) continue;
      const s = (e - z) / (D8L[q] * c); if (s > best) { best = s; bq = q; } }
    dir[k] = bq;
  }
  return dir;
}
const dOff = (w) => D8.map(([a, b]) => b * w + a);
// acc — урсгалын хуримтлал (өөрийгөө оруулсан нүдний тоо), Каны топологийн дарааллаар O(N)
function acc(g, dir) {
  const { w, h } = g, N = w * h, o = like(g, 1), A = o.a, deg = new Int32Array(N), Q = new Int32Array(N), off = dOff(w); let qa = 0, qb = 0;
  for (let k = 0; k < N; k++) { if (g.a[k] !== g.a[k]) A[k] = NaN; if (dir[k] >= 0) deg[k + off[dir[k]]]++; }
  for (let k = 0; k < N; k++) if (!deg[k] && A[k] === A[k]) Q[qb++] = k;
  while (qa < qb) { const k = Q[qa++], d = dir[k]; if (d < 0) continue; const t = k + off[d]; A[t] += A[k]; if (--deg[t] === 0) Q[qb++] = t; }
  return o;
}
const streams = (accG, thr) => { const m = new Uint8Array(accG.a.length); for (let k = 0; k < m.length; k++) m[k] = accG.a[k] >= thr ? 1 : 0; return m; };
function strahler(dir, mask, g) {
  const w = g.w, N = dir.length, off = dOff(w), deg = new Int32Array(N), mx = new Int8Array(N), cn = new Int8Array(N), ord = new Int8Array(N), Q = new Int32Array(N); let qa = 0, qb = 0;
  for (let k = 0; k < N; k++) if (mask[k] && dir[k] >= 0 && mask[k + off[dir[k]]]) deg[k + off[dir[k]]]++;
  for (let k = 0; k < N; k++) if (mask[k] && !deg[k]) Q[qb++] = k;
  while (qa < qb) {
    const k = Q[qa++]; ord[k] = !mx[k] ? 1 : cn[k] >= 2 ? Math.min(127, mx[k] + 1) : mx[k]; const d = dir[k]; if (d < 0) continue; const t = k + off[d]; if (!mask[t]) continue;
    if (ord[k] > mx[t]) { mx[t] = ord[k]; cn[t] = 1; } else if (ord[k] === mx[t]) cn[t]++;
    if (--deg[t] === 0) Q[qb++] = t;
  }
  return ord;
}
function basin(dir, g, i, j) {
  const { w, h } = g, m = new Uint8Array(w * h), k0 = clamp(j | 0, 0, h - 1) * w + clamp(i | 0, 0, w - 1), S = [k0]; m[k0] = 1;
  while (S.length) { const c = S.pop(), ci = c % w, cj = (c / w) | 0;
    for (let q = 0; q < 8; q++) { const ii = ci + D8[q][0], jj = cj + D8[q][1]; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const n = jj * w + ii; if (!m[n] && dir[n] === ((q + 4) & 7)) { m[n] = 1; S.push(n);
      } } }
  return m;
}
function snapPour(accG, i, j, r = 3) {
  const { w, h, a } = accG; let bi = clamp(i | 0, 0, w - 1), bj = clamp(j | 0, 0, h - 1), bv = -Infinity;
  for (let jj = Math.max(0, j - r); jj <= Math.min(h - 1, j + r); jj++) for (let ii = Math.max(0, i - r); ii <= Math.min(w - 1, i + r); ii++) { const v = a[jj * w + ii]; if (v > bv) { bv = v; bi = ii; bj = jj; } }
  return [bi, bj];
}
function flowPath(dir, g, i, j) {
  const { w, h } = g; i = clamp(i | 0, 0, w - 1); j = clamp(j | 0, 0, h - 1); const p = [[i, j]];
  for (let s = 0; s < w * h; s++) { const d = dir[j * w + i]; if (d < 0) break; i += D8[d][0]; j += D8[d][1]; p.push([i, j]); }
  return p;
}
// contours — marching squares (төвийн дунджаар эмээлийг ялгана), нүдний координат [x = i, y = j]; хаалттай шугамын эхний цэг төгсгөлд давтагдана
function contours(g, levels) {
  const { w, h, a } = g, out = [];
  for (const L of levels) {
    const pt = new Map(), lk = new Map(), lines = [];
    const P = (id, x, y) => { if (!pt.has(id)) pt.set(id, [x, y]); return id; }, link = (p, q) => { (lk.get(p) || lk.set(p, []).get(p)).push(q); (lk.get(q) || lk.set(q, []).get(q)).push(p); };
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
      const k = j * w + i, v0 = a[k], v1 = a[k + 1], v2 = a[k + w + 1], v3 = a[k + w]; if (v0 !== v0 || v1 !== v1 || v2 !== v2 || v3 !== v3) continue;
      const cs = (v0 >= L) << 3 | (v1 >= L) << 2 | (v2 >= L) << 1 | (v3 >= L); if (cs === 0 || cs === 15) continue;
      const T0 = () => P(2 * k, i + (L - v0) / (v1 - v0), j), B0 = () => P(2 * (k + w), i + (L - v3) / (v2 - v3), j + 1);
      const L0 = () => P(2 * k + 1, i, j + (L - v0) / (v3 - v0)), R0 = () => P(2 * (k + 1) + 1, i + 1, j + (L - v1) / (v2 - v1)), up = (v0 + v1 + v2 + v3) / 4 >= L;
      switch (cs) {
        case 1: case 14: link(L0(), B0()); break; case 2: case 13: link(B0(), R0()); break; case 3: case 12: link(L0(), R0()); break;
        case 4: case 11: link(T0(), R0()); break; case 6: case 9: link(T0(), B0()); break; case 7: case 8: link(T0(), L0()); break;
        case 5: if (up) { link(L0(), T0()); link(R0(), B0()); } else { link(T0(), R0()); link(B0(), L0()); } break;
        case 10: if (up) { link(T0(), R0()); link(B0(), L0()); } else { link(L0(), T0()); link(R0(), B0()); } break;
      }
    }
    const seen = new Set(), walk = (s) => { const ln = []; let prev = -1, cur = s;
      for (;;) { seen.add(cur); ln.push(pt.get(cur)); const nb = lk.get(cur), nx = nb.find((q) => q !== prev && !seen.has(q));
        if (nx === undefined) { if (nb.includes(s) && ln.length > 2 && prev !== s) ln.push(pt.get(s)); break; } prev = cur; cur = nx; }
      return ln; };
    for (const [id, nb] of lk) if (nb.length === 1 && !seen.has(id)) lines.push(walk(id));
    for (const id of lk.keys()) if (!seen.has(id)) lines.push(walk(id));
    out.push({ level: L, lines });
  }
  return out;
}
function profile(g, p0, p1, n = 100) {
  const c = g.cell || 1, len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * c, o = []; n = Math.max(2, n | 0);
  for (let s = 0; s < n; s++) { const t = s / (n - 1); o.push({ d: t * len, z: bil(g, lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t)) }); }
  return o;
}
// viewshed — R2 туяа (хүрээний нүд бүр рүү): нүд бүрийг түүнд хамгийн ойр өнгөрсөн туяагаар шийднэ; maxR — м; curv — дэлхийн муруйлт + рефракц (k = 0.13)
function viewshed(g, i0, j0, o = {}) {
  const { w, h, a } = g, c = g.cell || 1, N = w * h, out = new Uint8Array(N); i0 = clamp(Math.round(i0), 0, w - 1); j0 = clamp(Math.round(j0), 0, h - 1);
  const z0 = a[j0 * w + i0] + (o.hObs ?? 1.7), hT = o.hTgt ?? 0, R = Math.min(Math.max(w, h), Math.ceil((o.maxR ?? Infinity) / c)), cv = o.curv ? 0.87 / (2 * 6371000) : 0;
  if (z0 !== z0) return out; out[j0 * w + i0] = 1;
  const best = scr("vsb", N); best.fill(9, 0, N); const iA = Math.max(0, i0 - R), iB = Math.min(w - 1, i0 + R), jA = Math.max(0, j0 - R), jB = Math.min(h - 1, j0 + R), R2 = (o.maxR ?? Infinity) / c;
  const ray = (ti, tj) => {
    const dx = ti - i0, dy = tj - j0, st = Math.max(Math.abs(dx), Math.abs(dy)); if (!st) return; const xm = Math.abs(dx) >= Math.abs(dy), L1 = Math.hypot(dx, dy) / st; let mx = -Infinity;
    for (let s = 1; s <= st; s++) {
      const x = i0 + dx * s / st, y = j0 + dy * s / st, dd = s * L1; if (dd > R2) break; let zl, ci, cj, fo;
      if (xm) { const yf = Math.floor(y), t = y - yf, y2 = Math.min(h - 1, yf + 1); ci = Math.round(x); zl = a[yf * w + ci] * (1 - t) + a[y2 * w + ci] * t; cj = Math.round(y); fo = Math.abs(y - cj); }
      else { const xf = Math.floor(x), t = x - xf, x2 = Math.min(w - 1, xf + 1); cj = Math.round(y); zl = a[cj * w + xf] * (1 - t) + a[cj * w + x2] * t; ci = Math.round(x); fo = Math.abs(x - ci); }
      const k = cj * w + ci, D = dd * c, dr = cv * D * D, zt = a[k] + hT - dr; zl -= dr;
      if (fo < best[k]) { best[k] = fo; out[k] = zt === zt && (zt - z0) / D >= mx - 1e-9 ? 1 : 0; }
      if (zl === zl) mx = Math.max(mx, (zl - z0) / D);
    }
  };
  for (let i = iA; i <= iB; i++) { ray(i, jA); ray(i, jB); }
  for (let j = jA + 1; j < jB; j++) { ray(iA, j); ray(iB, j); }
  return out;
}
// costDist — Дийкстра (8 хөрш): алхмын зардал = cell · (1 | √2) · (c_a + c_b)/2; NaN, ≤ 0 = саад; хүрэхгүй → NaN
function costDist(cg, src) {
  const { w, h, a } = cg, c = cg.cell || 1, N = w * h, o = like(cg, NaN), D = new Float64Array(N).fill(Infinity), H = heap(N);
  for (const [i, j] of src || []) { const k = clamp(j | 0, 0, h - 1) * w + clamp(i | 0, 0, w - 1); if (a[k] > 0) { D[k] = 0; H.push(k, 0); } }
  while (H.n) {
    const d0 = H.key(), k = H.pop(); if (d0 > D[k]) continue; const ci = k % w, cj = (k / w) | 0;
    for (let q = 0; q < 8; q++) { const ii = ci + D8[q][0], jj = cj + D8[q][1]; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const n = jj * w + ii, cn = a[n]; if (!(cn > 0)) continue;
      const nd = d0 + c * D8L[q] * (a[k] + cn) / 2; if (nd < D[n]) { D[n] = nd; H.push(n, nd); } }
  }
  for (let k = 0; k < N; k++) if (D[k] < Infinity) o.a[k] = D[k];
  return o;
}
// edt(mask | Grid, w?, h?, cell?) — Фельценшваб–Хуттенлохерийн яг Евклидийн зай (м) хамгийн ойрын тэгээс өөр нүд хүртэл
function edt(m, w, h, cell) {
  const src = m.a || m; w = m.w ?? w; h = m.h ?? h; cell = cell ?? m.cell ?? 1; const N = w * h, f = new Float64Array(N), BIG = 1e20, o = grid(w, h, 0, cell);
  for (let k = 0; k < N; k++) f[k] = src[k] && src[k] === src[k] ? 0 : BIG;
  const n = Math.max(w, h), F = new Float64Array(n), Dd = new Float64Array(n), V = new Int32Array(n), Z = new Float64Array(n + 1);
  const dt1 = (len) => {
    let k = 0; V[0] = 0; Z[0] = -Infinity; Z[1] = Infinity; const S = (q, p) => ((F[q] + q * q) - (F[p] + p * p)) / (2 * q - 2 * p);
    for (let q = 1; q < len; q++) { let s = S(q, V[k]); while (s <= Z[k]) { k--; s = S(q, V[k]); } k++; V[k] = q; Z[k] = s; Z[k + 1] = Infinity; }
    k = 0; for (let q = 0; q < len; q++) { while (Z[k + 1] < q) k++; const p = V[k]; Dd[q] = (q - p) * (q - p) + F[p]; }
  };
  for (let i = 0; i < w; i++) { for (let j = 0; j < h; j++) F[j] = f[j * w + i]; dt1(h); for (let j = 0; j < h; j++) f[j * w + i] = Dd[j]; }
  for (let j = 0; j < h; j++) { for (let i = 0; i < w; i++) F[i] = f[j * w + i]; dt1(w); for (let i = 0; i < w; i++) f[j * w + i] = Dd[i]; }
  for (let k = 0; k < N; k++) o.a[k] = f[k] >= BIG / 2 ? NaN : Math.sqrt(f[k]) * cell;
  return o;
}
const reclass = (g, br, vals) => gmap(g, (v) => { const k = classOf(v, br); return k < 0 ? NaN : vals[k] ?? NaN; });
function zonal(vg, zones, nz) {
  const z = zones.a || zones, o = Array.from({ length: nz }, () => ({ n: 0, mean: NaN, min: NaN, max: NaN, sum: 0 }));
  for (let k = 0; k < z.length; k++) { const q = z[k], v = vg.a[k]; if (!(q >= 0 && q < nz) || v !== v) continue; const r = o[q | 0]; if (!r.n) r.min = r.max = v; r.n++; r.sum += v; if (v < r.min) r.min = v;
    if (v > r.max) r.max = v; }
  for (const r of o) if (r.n) r.mean = r.sum / r.n;
  return o;
}
function area(m, cell) { const a = m.a || m; cell = cell ?? m.cell ?? 1; let n = 0; for (let k = 0; k < a.length; k++) if (a[k] && a[k] === a[k]) n++; return n * cell * cell; }

/* ======================= интерполяц ======================= */
// delaunay — Боуэр–Уотсон (≤ 2 000 цэг, давхардсан цэгийг алгасна) → [[a, b, c] …] (эх массивын индекс)
function delaunay(pts) {
  const n = Math.min(pts.length, 2000); if (n < 3) return [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) { const p = pts[i]; x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  const dm = Math.max(x1 - x0, y1 - y0, 1e-9) * 20, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, X = new Float64Array(n + 3), Y = new Float64Array(n + 3);
  for (let i = 0; i < n; i++) { X[i] = pts[i].x; Y[i] = pts[i].y; }
  X[n] = mx - dm; Y[n] = my - dm; X[n + 1] = mx + dm; Y[n + 1] = my - dm; X[n + 2] = mx; Y[n + 2] = my + dm;
  const tri = (a, b, c) => { const ax = X[a], ay = Y[a], bx = X[b], by = Y[b], cx = X[c], cy = Y[c], d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(d) < 1e-18) return null; const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
    const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d, uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d; return { a, b, c, x: ux, y: uy, r: (ax - ux) ** 2 + (ay - uy) ** 2 }; };
  let T0 = [tri(n, n + 1, n + 2)]; const seen = new Set();
  for (let i = 0; i < n; i++) {
    const key = X[i] + "," + Y[i]; if (seen.has(key)) continue; seen.add(key);
    const px = X[i], py = Y[i], keep = [], E = new Map();
    for (const t of T0) { if ((px - t.x) ** 2 + (py - t.y) ** 2 < t.r * (1 - 1e-12)) { for (const [p, q] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) { const k = p < q ? p * 4096 + q : q * 4096 + p; E.set(k,
      E.has(k) ? null : [p, q]); } } else keep.push(t); }
    for (const e of E.values()) if (e) { const t = tri(e[0], e[1], i); if (t) keep.push(t); }
    T0 = keep;
  }
  return T0.filter((t) => t.a < n && t.b < n && t.c < n).map((t) => [t.a, t.b, t.c]);
}
function interp(pts, w, h, o = {}) {
  const g = grid(w, h, NaN, o.cell || 1), m = o.method || "idw", P = pts.filter((q) => Number.isFinite(q.x) && Number.isFinite(q.y) && Number.isFinite(q.v)), n = P.length, pw = (o.p ?? 2) / 2;
  if (!n) return g;
  if (m === "tin") {
    for (const [a, b, c] of delaunay(P)) {
      const A = P[a], B = P[b], C = P[c], d = (B.y - C.y) * (A.x - C.x) + (C.x - B.x) * (A.y - C.y); if (Math.abs(d) < 1e-12) continue;
      for (let j = Math.max(0, Math.ceil(Math.min(A.y, B.y, C.y) - 1e-9)); j <= Math.min(h - 1, Math.floor(Math.max(A.y, B.y, C.y) + 1e-9)); j++)
        for (let i = Math.max(0, Math.ceil(Math.min(A.x, B.x, C.x) - 1e-9)); i <= Math.min(w - 1, Math.floor(Math.max(A.x, B.x, C.x) + 1e-9)); i++) {
          const l1 = ((B.y - C.y) * (i - C.x) + (C.x - B.x) * (j - C.y)) / d, l2 = ((C.y - A.y) * (i - C.x) + (A.x - C.x) * (j - C.y)) / d, l3 = 1 - l1 - l2;
          if (l1 >= -1e-9 && l2 >= -1e-9 && l3 >= -1e-9) g.a[j * w + i] = l1 * A.v + l2 * B.v + l3 * C.v;
        }
    }
    return g;
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g.a[j * w + i] = pred(P, i, j, m, pw, -1);
  return g;
}
function pred(P, x, y, m, pw, skip) {
  let s = 0, sw = 0, bd = Infinity, bv = NaN;
  for (let k = 0; k < P.length; k++) { if (k === skip) continue; const q = P[k], d2 = (q.x - x) ** 2 + (q.y - y) ** 2; if (d2 < 1e-12) return q.v;
    if (m === "nn") { if (d2 < bd) { bd = d2; bv = q.v; } } else { const wt = 1 / Math.pow(d2, pw); s += wt * q.v; sw += wt; } }
  return m === "nn" ? bv : sw ? s / sw : NaN;
}
// cv — нэгийг хасах (leave-one-out) хөндлөн шалгалт → {rmse, mae, me, err[]}; tin нь ≤ 300 цэгт (илүү бол idw)
function cv(pts, o = {}) {
  const P = pts.filter((q) => Number.isFinite(q.v)), m = o.method || "idw", err = []; let s2 = 0, sa = 0, s = 0;
  for (let k = 0; k < P.length; k++) {
    let v;
    if (m === "tin" && P.length <= 300) { const Q = P.filter((_, i) => i !== k), p = P[k]; v = NaN;
      for (const [a, b, c] of delaunay(Q)) { const A = Q[a], B = Q[b], C = Q[c], d = (B.y - C.y) * (A.x - C.x) + (C.x - B.x) * (A.y - C.y); if (Math.abs(d) < 1e-12) continue;
        const l1 = ((B.y - C.y) * (p.x - C.x) + (C.x - B.x) * (p.y - C.y)) / d, l2 = ((C.y - A.y) * (p.x - C.x) + (A.x - C.x) * (p.y - C.y)) / d, l3 = 1 - l1 - l2;
        if (l1 >= -1e-9 && l2 >= -1e-9 && l3 >= -1e-9) { v = l1 * A.v + l2 * B.v + l3 * C.v; break; } }
    } else v = pred(P, P[k].x, P[k].y, m === "tin" ? "idw" : m, (o.p ?? 2) / 2, k);
    const e = v - P[k].v; err.push(e); if (e === e) { s2 += e * e; sa += Math.abs(e); s += e; }
  }
  const n = err.filter((e) => e === e).length; return { rmse: n ? Math.sqrt(s2 / n) : NaN, mae: n ? sa / n : NaN, me: n ? s / n : NaN, err };
}
const cvRmse = (pts, o) => cv(pts, o).rmse;

/* ======================= элэгдэл, гадаргын хувьсал (Grid-ийг байранд нь) ======================= */
const BRUSH = {};
function brush(r) {
  if (BRUSH[r]) return BRUSH[r]; const o = [], wt = []; let s = 0;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d < r) { o.push([x, y]); wt.push(r - d); s += r - d; } }
  return (BRUSH[r] = { o, wt: wt.map((v) => v / s) });
}
// erodeHydro — дуслын (particle) усны элэгдэл: өндрийг рельефээр (max − min) хэвийн болгож тооцоод буцаана; NaN-гүй Grid → {eroded, deposited} (м³)
function erodeHydro(g, R, o = {}) {
  R = asR(R); const { w, h, a } = g, st = gstats(g), sc = Math.max(1, st.max - st.min), c2 = (g.cell || 1) ** 2;
  const nd = o.drops ?? 20000, ine = o.inertia ?? 0.05, cap = o.cap ?? 4, er = o.erode ?? 0.3, dep = o.deposit ?? 0.3, ev = o.evap ?? 0.01, mc = o.minCap ?? 0.01, gr = o.grav ?? 4, life = o.life ?? 30;
  const B = brush(o.radius ?? 3); let E = 0, Dp = 0;
  if (w < 4 || h < 4 || st.n < w * h) return { eroded: 0, deposited: 0 };
  for (let k = 0; k < a.length; k++) a[k] = (a[k] - st.min) / sc;
  const hg = (x, y) => { const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * w + i, nw = a[k], ne = a[k + 1], sw = a[k + w], se = a[k + w + 1];
    return [(ne - nw) * (1 - v) + (se - sw) * v, (sw - nw) * (1 - u) + (se - ne) * u, nw * (1 - u) * (1 - v) + ne * u * (1 - v) + sw * (1 - u) * v + se * u * v]; };
  for (let d = 0; d < nd; d++) {
    let x = R() * (w - 1.001), y = R() * (h - 1.001), dx = 0, dy = 0, sp = 1, wa = 1, sed = 0;
    for (let l = 0; l < life; l++) {
      const i = x | 0, j = y | 0, u = x - i, v = y - j, [gx, gy, z] = hg(x, y);
      dx = dx * ine - gx * (1 - ine); dy = dy * ine - gy * (1 - ine); const len = Math.hypot(dx, dy); if (len < 1e-12) break; dx /= len; dy /= len; x += dx; y += dy;
      if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) break;
      const dh = hg(x, y)[2] - z, cp = Math.max(-dh * sp * wa * cap, mc), k = j * w + i;
      if (sed > cp || dh > 0) {
        const amt = dh > 0 ? Math.min(dh, sed) : (sed - cp) * dep; sed -= amt; Dp += amt;
        a[k] += amt * (1 - u) * (1 - v); a[k + 1] += amt * u * (1 - v); a[k + w] += amt * (1 - u) * v; a[k + w + 1] += amt * u * v;
      } else {
        const amt = Math.min((cp - sed) * er, -dh);
        for (let b = 0; b < B.o.length; b++) { const ii = i + B.o[b][0], jj = j + B.o[b][1]; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const q = jj * w + ii, dq = Math.min(a[q], amt * B.wt[b]); a[q] -= dq;
          sed += dq; E += dq; }
      }
      sp = Math.sqrt(Math.max(0, sp * sp - dh * gr)); wa *= 1 - ev;
    }
  }
  for (let k = 0; k < a.length; k++) a[k] = st.min + a[k] * sc;
  return { eroded: E * sc * c2, deposited: Dp * sc * c2 };
}
// erodeThermal — налуу talus (tan)-аас их бол илүүдлийн k/2-ийг доод хөршүүдэд хуваарилна → {moved} (м³)
function erodeThermal(g, o = {}) {
  const { w, h, a } = g, c = g.cell || 1, tal = o.talus ?? 0.6, kk = o.k ?? 0.5, it = o.it ?? 10, dl = scr("th", w * h); let M = 0;
  for (let r = 0; r < it; r++) {
    dl.fill(0, 0, w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = j * w + i, z = a[k]; if (z !== z) continue; let tot = 0, dmx = 0;
      for (let q = 0; q < 8; q++) { const ii = i + D8[q][0], jj = j + D8[q][1]; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const ex = z - a[jj * w + ii] - tal * D8L[q] * c; if (ex > 0) { tot += ex;
        dmx = Math.max(dmx, ex); } }
      if (!tot) continue; const mv = kk * dmx / 2; dl[k] -= mv; M += mv;
      for (let q = 0; q < 8; q++) { const ii = i + D8[q][0], jj = j + D8[q][1]; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const n = jj * w + ii, ex = z - a[n] - tal * D8L[q] * c;
        if (ex > 0) dl[n] += mv * ex / tot; }
    }
    for (let k = 0; k < w * h; k++) a[k] += dl[k];
  }
  return { moved: M * c * c };
}
// diffuse — налуугийн диффуз ∂z/∂t = κ∇²z (κ м²/жил, dt жил); тогтвортой дэд алхмууд (κΔt/Δx² ≤ 0.2), захад урсгалгүй
function diffuse(g, kappa, dt) {
  const { w, h, a } = g, c2 = (g.cell || 1) ** 2, n = Math.max(1, Math.ceil(kappa * dt / (0.2 * c2))), s = kappa * dt / n / c2, b = scr("df", w * h);
  for (let r = 0; r < n; r++) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = j * w + i, z = a[k], q = (v) => (v === v ? v : z); if (z !== z) { b[k] = z; continue; }
      b[k] = z + s * (q(a[j * w + Math.max(0, i - 1)]) + q(a[j * w + Math.min(w - 1, i + 1)]) + q(a[Math.max(0, j - 1) * w + i]) + q(a[Math.min(h - 1, j + 1) * w + i]) - 4 * z);
    }
    a.set(b.subarray(0, w * h));
  }
  return g;
}
// streamPower — ∂z/∂t = U − K·A^m·S^n; Браун–Уиллеттийн (2013) далд схем (дүүргэсэн гадаргын D8 хүлээн авагч, гарцаас дээш), гарцын өндөр тогтмол
function streamPower(g, o = {}) {
  const { w, h, a } = g, N = w * h, c = g.cell || 1, K = o.K ?? 1e-5, m = o.m ?? 0.5, n = o.n ?? 1, U = o.U ?? 0, dt = o.dt ?? 100, f = fill(g), dir = d8(f), A = acc(f, dir).a, off = dOff(w);
  const cnt = new Int32Array(N + 1), don = new Int32Array(N), ord = new Int32Array(N); let qa = 0, qb = 0, dz = 0;
  for (let k = 0; k < N; k++) if (dir[k] >= 0) cnt[k + off[dir[k]] + 1]++;
  for (let k = 0; k < N; k++) cnt[k + 1] += cnt[k]; const pos = Int32Array.from(cnt);
  for (let k = 0; k < N; k++) if (dir[k] >= 0) { const r = k + off[dir[k]]; don[pos[r]++] = k; }
  for (let k = 0; k < N; k++) if (dir[k] < 0 && a[k] === a[k]) ord[qb++] = k;
  while (qa < qb) { const k = ord[qa++]; for (let p = cnt[k]; p < cnt[k + 1]; p++) ord[qb++] = don[p]; }
  for (let q = 0; q < qb; q++) {
    const k = ord[q], d = dir[k]; if (d < 0) continue; const r = k + off[d], L = D8L[d] * c, F = K * Math.pow(A[k] * c * c, m) * dt / Math.pow(L, n), z0 = a[k] + U * dt, zr = a[r];
    let z;
    if (n === 1) z = (z0 + F * zr) / (1 + F);
    else { z = z0; for (let it = 0; it < 20; it++) { const dd = Math.max(z - zr, 0), fz = z - z0 + F * Math.pow(dd, n), fp = 1 + F * n * Math.pow(Math.max(dd, 1e-12), n - 1), nz = z - fz / fp;
      if (Math.abs(nz - z) < 1e-9) { z = nz; break; } z = nz; } }
    dz += Math.abs(z - a[k]); a[k] = z;
  }
  return { dz: qb ? dz / qb : 0 };
}
// landEvo — гадаргын хувьсал: өргөгдөл + голын элэгдэл (streamPower) + налуугийн диффуз (+ талус) × steps → {t (жил), relief, mean}
function landEvo(g, o = {}, steps = 1) {
  const dt = o.dt ?? 500;
  for (let s = 0; s < steps; s++) { streamPower(g, { K: o.K ?? 2e-5, m: o.m ?? 0.5, n: o.n ?? 1, U: o.U ?? 5e-4, dt }); diffuse(g, o.kappa ?? 0.02, dt); if (o.talus) erodeThermal(g, { talus: o.talus, it: 2 }); }
  const st = gstats(g); return { t: steps * dt, relief: st.max - st.min, mean: st.mean };
}

/* ======================= газарзүйн тооцоо (бөмбөрцөг R = 6371.0 км) ======================= */
const wrap180 = (l) => l - 360 * Math.floor((l + 180) / 360);
const wrapPi = (v) => v - TAU * Math.floor((v + Math.PI) / TAU);
function hav(a, b) { const p1 = a[1] * D2R, p2 = b[1] * D2R, dp = p2 - p1, dl = (b[0] - a[0]) * D2R, s = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * RE * Math.asin(Math.min(1, Math.sqrt(s))); }
function bearing(a, b) { const p1 = a[1] * D2R, p2 = b[1] * D2R, dl = (b[0] - a[0]) * D2R; return (Math.atan2(Math.sin(dl) * Math.cos(p2),
  Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) * R2D + 360) % 360; }
function dest(a, brg, km) {
  const p1 = a[1] * D2R, l1 = a[0] * D2R, t = brg * D2R, d = km / RE, p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(t));
  return [wrap180((l1 + Math.atan2(Math.sin(t) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2))) * R2D), p2 * R2D];
}
const v3 = (p) => { const f = p[1] * D2R, l = p[0] * D2R; return [Math.cos(f) * Math.cos(l), Math.cos(f) * Math.sin(l), Math.sin(f)]; };
function gcPath(a, b, n = 64) {
  const A = v3(a), B = v3(b), om = Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1)), so = Math.sin(om), o = []; n = Math.max(2, n | 0);
  for (let s = 0; s < n; s++) { const t = s / (n - 1), ka = so < 1e-12 ? 1 - t : Math.sin((1 - t) * om) / so, kb = so < 1e-12 ? t : Math.sin(t * om) / so, x = ka * A[0] + kb * B[0], y = ka * A[1] + kb * B[1],
    z = ka * A[2] + kb * B[2];
    o.push([Math.atan2(y, x) * R2D, Math.atan2(z, Math.hypot(x, y)) * R2D]); }
  return o;
}
// polyArea — бөмбөрцөг дээрх олон өнцөгтийн талбай (км²): Σ Δλ·(2 + sin φ₁ + sin φ₂)·R²/2 (туйл агуулаагүй)
function polyArea(poly) {
  let s = 0; const n = poly.length; if (n < 3) return 0;
  for (let i = 0; i < n; i++) { const p = poly[i], q = poly[(i + 1) % n]; s += wrapPi((q[0] - p[0]) * D2R) * (2 + Math.sin(p[1] * D2R) + Math.sin(q[1] * D2R)); }
  return Math.abs(s) * RE * RE / 2;
}
function pip(pt, poly) {
  let ins = false; const x = pt[0], y = pt[1];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; }
  return ins;
}
function bbox(poly) { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const p of poly) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return [a, b, c,
  d]; }
function centroid(poly) {
  let A = 0, cx = 0, cy = 0; const n = poly.length;
  for (let i = 0; i < n; i++) { const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % n], f = x0 * y1 - x1 * y0; A += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f; }
  if (Math.abs(A) < 1e-12) { let x = 0, y = 0; for (const p of poly) { x += p[0]; y += p[1]; } return [x / (n || 1), y / (n || 1)]; }
  return [cx / (3 * A), cy / (3 * A)];
}

/* ======================= нар, тойрог зам ======================= */
function sunCore(doy, hour) {
  const g = TAU / 365 * (doy - 1 + (hour - 12) / 24);
  return { eqt: 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)),
    dec: 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g) };
}
// sun — NOAA-ийн хялбар томьёо: alt, az (0 = хойд, цагийн зүүгээр), dayLen — рефракцтай (−0.833°), dayLen0 — геометр (төв тэнгэрийн хаяанд), rise/set — орон нутгийн цаг
function sun(lat, doy, hour = 12, lon = 0, tz = lon / 15) {
  const { eqt, dec } = sunCore(doy, hour), f = lat * D2R, ha = ((hour * 60 + eqt + 4 * lon - 60 * tz) / 4 - 180), H = ha * D2R;
  const cz = clamp(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H), -1, 1), alt = 90 - Math.acos(cz) * R2D;
  const az = (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(f) - Math.tan(dec) * Math.cos(f)) * R2D + 540) % 360;
  const n0 = sunCore(doy, 12), hw = (z) => { const q = (Math.cos(z * D2R) - Math.sin(f) * Math.sin(n0.dec)) / (Math.cos(f) * Math.cos(n0.dec)); return q >= 1 ? 0 : q <= -1 ? 180 : Math.acos(q) * R2D; };
  const h0 = hw(90.833), noon = (720 - 4 * lon - n0.eqt) / 60 + tz, pol = h0 <= 0 || h0 >= 180;
  return { decl: dec * R2D, eqt, ha, alt, az, dayLen: h0 * 2 / 15, dayLen0: hw(90) * 2 / 15, noon, rise: pol ? NaN : noon - h0 / 15, set: pol ? NaN : noon + h0 / 15,
    noonAlt: 90 - Math.abs(lat - n0.dec * R2D), polar: h0 >= 180 ? "day" : h0 <= 0 ? "night" : "" };
}
// insol — агаар мандлын дээд хилийн хоногийн нийлбэр цацраг (МДж/м²), S₀ = 1361 Вт/м², Спенсерийн зайн засвар
function insol(lat, doy) {
  const G = TAU * (doy - 1) / 365, E0 = 1.00011 + 0.034221 * Math.cos(G) + 0.00128 * Math.sin(G) + 0.000719 * Math.cos(2 * G) + 0.000077 * Math.sin(2 * G), d = sunCore(doy, 12).dec, f = lat * D2R;
  const h0 = Math.acos(clamp(-Math.tan(f) * Math.tan(d), -1, 1)); return 86400 / Math.PI * 1361 * E0 * (h0 * Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.sin(h0)) / 1e6;
}
// orbitPos — Кеплерийн тойрог (e = 0.0167, перигели 1-р сарын 3): x, z (а.н.) Нарнаас (0,0,0) Дэлхий хүртэл, θ = λ☉ + 180°;
//   дээрээс (+y) харахад цагийн зүүний эсрэг; хойд туйл −z тийш хазайвал 6-р сарын нарны зогсолтод Нар руу харна
function orbitPos(doy) {
  const e = 0.0167, M = TAU * (doy - 3) / 365.256; let E = M; for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)), r = 1 - e * Math.cos(E), Ls = ((nu * R2D + 282.94) % 360 + 360) % 360, th = (Ls + 180) * D2R;
  return { x: r * Math.cos(th), z: -r * Math.sin(th), r, anomaly: ((nu * R2D) % 360 + 360) % 360, Ls };
}

/* ======================= проекц (R = 1) ======================= */
const ROB = [[1, 0], [0.9986, 0.062], [0.9954, 0.124], [0.99, 0.186], [0.9822, 0.248], [0.973, 0.31], [0.96, 0.372], [0.9427, 0.434], [0.9216, 0.4958], [0.8962, 0.5571],
  [0.8679, 0.6176], [0.835, 0.6769], [0.7986, 0.7346], [0.7597, 0.7903], [0.7186, 0.8435], [0.6732, 0.8936], [0.6213, 0.9394], [0.5722, 0.9761], [0.5322, 1]];
function robT(c, d) { // d — градус (0…90) → хүснэгтийн кубын Эрмит интерполяц
  const u = clamp(d, 0, 90) / 5, i = Math.min(17, Math.floor(u)), t = u - i, y = (k) => ROB[clamp(k, 0, 18)][c], m = (k) => (y(k + 1) - y(k - 1)) / (k <= 0 || k >= 18 ? 1 : 2);
  const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * y(i) + (t3 - 2 * t2 + t) * m(i) + (-2 * t3 + 3 * t2) * y(i + 1) + (t3 - t2) * m(i + 1);
}
const PJ = {
  eqc: ["Тэгш өнцөгт тор (Плате Карре)", "цилиндр", "тэнцүү зайт"], merc: ["Меркатор", "цилиндр", "тэнцүү өнцөгт"], mill: ["Миллер", "цилиндр", "завсрын"],
  cea: ["Ламбертын тэнцүү талбайт цилиндр", "цилиндр", "тэнцүү талбайт"], tmerc: ["Хөндлөн Меркатор", "цилиндр", "тэнцүү өнцөгт"],
  lcc: ["Ламбертын конформ конус", "конус", "тэнцүү өнцөгт"], aea: ["Альберсын тэнцүү талбайт конус", "конус", "тэнцүү талбайт"],
  aeqd: ["Азимутын тэнцүү зайт", "азимут", "тэнцүү зайт"], ortho: ["Ортографик", "азимут", "завсрын"], stere: ["Стереографик", "азимут", "тэнцүү өнцөгт"],
  gnom: ["Гномон (төвийн)", "азимут", "завсрын"], moll: ["Мольвейде", "псевдо", "тэнцүү талбайт"], robin: ["Робинсон", "псевдо", "завсрын"],
  sinu: ["Синусоид (Сансон–Фламстид)", "псевдо", "тэнцүү талбайт"] };
function proj(name, o = {}) {
  if (!PJ[name]) name = "eqc";
  const l0 = (o.lon0 ?? 0) * D2R, f0 = (o.lat0 ?? (name === "lcc" || name === "aea" ? 45 : 0)) * D2R, f1 = (o.lat1 ?? (name === "lcc" || name === "aea" ? 30 : 0)) * D2R,
    f2 = (o.lat2 ?? 60) * D2R, sf0 = Math.sin(f0), cf0 = Math.cos(f0), c1 = Math.cos(f1) || 1e-9;
  let F, I;
  const az = (kf, ci) => {
    F = (dl, f) => { const cz = sf0 * Math.sin(f) + cf0 * Math.cos(f) * Math.cos(dl), k = kf(cz); if (k === null) return null; return [k * Math.cos(f) * Math.sin(dl),
      k * (cf0 * Math.sin(f) - sf0 * Math.cos(f) * Math.cos(dl))]; };
    I = (x, y) => { const r = Math.hypot(x, y), c = ci(r); if (c === null) return null; if (r < 1e-12) return [0, f0]; const sc = Math.sin(c), cc = Math.cos(c);
      return [Math.atan2(x * sc, r * cf0 * cc - y * sf0 * sc), Math.asin(clamp(cc * sf0 + y * sc * cf0 / r, -1, 1))]; };
  };
  if (name === "eqc") { F = (dl, f) => [dl * c1, f]; I = (x, y) => (Math.abs(y) > Math.PI / 2 + 1e-9 || Math.abs(x / c1) > Math.PI + 1e-9 ? null : [x / c1, y]); }
  else if (name === "merc") { F = (dl, f) => (Math.abs(f) > 89.5 * D2R ? null : [dl, Math.log(Math.tan(Math.PI / 4 + f / 2))]); I = (x, y) => (Math.abs(x) > Math.PI + 1e-9 ? null : [x,
    2 * Math.atan(Math.exp(y)) - Math.PI / 2]); }
  else if (name === "mill") { F = (dl, f) => [dl, 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * f))]; I = (x, y) => (Math.abs(x) > Math.PI + 1e-9 ? null : [x, 2.5 * Math.atan(Math.exp(0.8 * y)) - 0.625 * Math.PI]); }
  else if (name === "cea") { F = (dl, f) => [dl * c1, Math.sin(f) / c1]; I = (x, y) => (Math.abs(y * c1) > 1 || Math.abs(x / c1) > Math.PI + 1e-9 ? null : [x / c1, Math.asin(y * c1)]); }
  else if (name === "tmerc") { F = (dl, f) => { const B = Math.cos(f) * Math.sin(dl); return Math.abs(B) > 0.9999 ? null : [Math.atanh(B), Math.atan2(Math.tan(f), Math.cos(dl)) - f0]; };
    I = (x, y) => { const D = y + f0; return [Math.atan2(Math.sinh(x), Math.cos(D)), Math.asin(clamp(Math.sin(D) / Math.cosh(x), -1, 1))]; }; }
  else if (name === "lcc" || name === "aea") {
    const lc = name === "lcc", t = (f) => Math.tan(Math.PI / 4 + f / 2),
      n = lc ? (Math.abs(f1 - f2) < 1e-9 ? Math.sin(f1) : Math.log(Math.cos(f1) / Math.cos(f2)) / Math.log(t(f2) / t(f1))) : (Math.sin(f1) + Math.sin(f2)) / 2;
    const Fc = Math.cos(f1) * Math.pow(t(f1), n) / n, C = Math.cos(f1) ** 2 + 2 * n * Math.sin(f1), rho = (f) => (lc ? Fc / Math.pow(t(f), n) : Math.sqrt(Math.max(0, C - 2 * n * Math.sin(f))) / n), r0 = rho(f0),
      sg = Math.sign(n) || 1;
    F = (dl, f) => { if (lc && sg * f < -89.5 * D2R) return null; const r = rho(f), th = n * dl; return [r * Math.sin(th), r0 - r * Math.cos(th)]; };
    I = (x, y) => { const r = sg * Math.hypot(x, r0 - y), th = Math.atan2(sg * x, sg * (r0 - y)), dl = th / n; if (Math.abs(dl) > Math.PI + 1e-9) return null;
      if (lc) return [dl, Math.abs(r) < 1e-12 ? sg * Math.PI / 2 : 2 * Math.atan(Math.pow(Fc / r, 1 / n)) - Math.PI / 2];
      const s = (C - r * r * n * n) / (2 * n); return Math.abs(s) > 1 + 1e-12 ? null : [dl, Math.asin(clamp(s, -1, 1))]; };
  }
  else if (name === "aeqd") az((cz) => { const c = Math.acos(clamp(cz, -1, 1)); return c > Math.PI - 1e-6 ? null : c < 1e-12 ? 1 : c / Math.sin(c); }, (r) => (r > Math.PI ? null : r));
  else if (name === "ortho") az((cz) => (cz < 0 ? null : 1), (r) => (r > 1 + 1e-12 ? null : Math.asin(Math.min(1, r))));
  else if (name === "stere") az((cz) => (cz <= -0.95 ? null : 2 / (1 + cz)), (r) => 2 * Math.atan(r / 2));
  else if (name === "gnom") az((cz) => (cz <= 0.05 ? null : 1 / cz), (r) => Math.atan(r));
  else if (name === "moll") {
    F = (dl, f) => { let t = f; if (Math.abs(f) > Math.PI / 2 - 1e-9) t = Math.sign(f) * Math.PI / 2; else { let q = f * 2; for (let i = 0; i < 40;
      i++) { const d = -(q + Math.sin(q) - Math.PI * Math.sin(f)) / (1 + Math.cos(q)); q += d; if (Math.abs(d) < 1e-13) break; } t = q / 2; }
      return [2 * SQ2 / Math.PI * dl * Math.cos(t), SQ2 * Math.sin(t)]; };
    I = (x, y) => { const s = y / SQ2; if (Math.abs(s) > 1) return null; const t = Math.asin(s), ct = Math.cos(t), dl = ct < 1e-12 ? 0 : Math.PI * x / (2 * SQ2 * ct); if (Math.abs(dl) > Math.PI + 1e-9) return null;
      return [dl, Math.asin(clamp((2 * t + Math.sin(2 * t)) / Math.PI, -1, 1))]; };
  }
  else if (name === "robin") {
    F = (dl, f) => { const d = Math.abs(f) * R2D; return [0.8487 * robT(0, d) * dl, 1.3523 * robT(1, d) * Math.sign(f)]; };
    I = (x, y) => { const Y = Math.abs(y) / 1.3523; if (Y > 1 + 1e-12) return null; let lo = 0, hi = 90; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (robT(1, m) < Y) lo = m; else hi = m; }
      const d = (lo + hi) / 2, dl = x / (0.8487 * robT(0, d)); return Math.abs(dl) > Math.PI + 1e-9 ? null : [dl, Math.sign(y) * d * D2R]; };
  }
  else { F = (dl, f) => [dl * Math.cos(f), f]; I = (x, y) => { if (Math.abs(y) > Math.PI / 2 + 1e-9) return null; const c = Math.cos(y), dl = c < 1e-12 ? 0 : x / c; return Math.abs(dl) > Math.PI + 1e-9 ? null : [dl,
    y]; }; }
  const P = { name, label: PJ[name][0], kind: PJ[name][1], prop: PJ[name][2], opt: o,
    _f: (l, f) => F(wrapPi(l - l0), f),
    fwd: (lon, lat) => { if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lat) > 90) return null; const r = F(wrapPi(lon * D2R - l0), lat * D2R);
      return r && Number.isFinite(r[0]) && Number.isFinite(r[1]) ? r : null; },
    inv: (x, y) => { if (!Number.isFinite(x) || !Number.isFinite(y)) return null; const r = I(x, y); return r && Number.isFinite(r[0]) && Number.isFinite(r[1]) ? [wrap180((r[0] + l0) * R2D), r[1] * R2D] : null; } };
  return P;
}
// tissot — тоон уламжлалаар: h (меридианы масштаб), k (параллелийн), s = талбайн масштаб, omega — хамгийн их өнцгийн гажилт (°), a ≥ b — эллипсийн тэнхлэг, theta (°, x тэнхлэгээс)
function tissot(p, lon, lat) {
  const l = lon * D2R, f = clamp(lat, -89.9, 89.9) * D2R, d = 1e-5, A = p._f(l + d, f), B = p._f(l - d, f), C = p._f(l, f + d), D = p._f(l, f - d);
  if (!A || !B || !C || !D) return null;
  const xl = (A[0] - B[0]) / (2 * d), yl = (A[1] - B[1]) / (2 * d), xf = (C[0] - D[0]) / (2 * d), yf = (C[1] - D[1]) / (2 * d), cf = Math.cos(f);
  const h = Math.hypot(xf, yf), k = Math.hypot(xl, yl) / cf, s = Math.abs(xl * yf - xf * yl) / cf, ap = Math.sqrt(h * h + k * k + 2 * s), bp = Math.sqrt(Math.max(0, h * h + k * k - 2 * s));
  const a = (ap + bp) / 2, b = (ap - bp) / 2, e1 = xl / cf, e2 = yl / cf, m11 = e1 * e1 + xf * xf, m22 = e2 * e2 + yf * yf, m12 = e1 * e2 + xf * yf;
  return { h, k, s, a, b, omega: 2 * Math.asin(clamp((a - b) / (a + b), 0, 1)) * R2D, theta: 0.5 * Math.atan2(2 * m12, m11 - m22) * R2D };
}
// graticule — проекцлосон тор: полилайн бүр [[x, y] …] + .mer (меридиан эсэх), .v (градус); null/үсрэлтээр тасална
function graticule(p, step = 15) {
  const out = [], push = (pts, mer, v) => { let cur = []; const flush = () => { if (cur.length > 1) { cur.mer = mer; cur.v = v; out.push(cur); } cur = []; };
    for (const q of pts) { const r = p.fwd(q[0], q[1]); if (!r) { flush(); continue; } const pr = cur[cur.length - 1]; if (pr && Math.hypot(r[0] - pr[0], r[1] - pr[1]) > 0.6) flush(); cur.push(r); } flush(); };
  for (let lo = -180; lo <= 180 + 1e-9; lo += step) { const s = []; for (let la = -90; la <= 90; la += 1) s.push([Math.min(lo, 179.999), la]); push(s, true, lo); }
  for (let la = -90 + step; la < 90 - 1e-9; la += step) { const s = []; for (let lo = -180; lo <= 180; lo += 1) s.push([Math.min(lo, 179.999), la]); push(s, false, la); }
  return out;
}
/* ---------- UTM (WGS84, Крюгерийн n⁴ цуваа — бүсийн дотор мм-ийн нарийвчлал) ---------- */
const UA = 6378137, UF = 1 / 298.257223563, UN = UF / (2 - UF), UK0 = 0.9996, UAA = UA / (1 + UN) * (1 + UN * UN / 4 + UN ** 4 / 64), UE = 2 * Math.sqrt(UN) / (1 + UN);
const UAL = [UN / 2 - 2 * UN ** 2 / 3 + 5 * UN ** 3 / 16 + 41 * UN ** 4 / 180, 13 * UN ** 2 / 48 - 3 * UN ** 3 / 5 + 557 * UN ** 4 / 1440, 61 * UN ** 3 / 240 - 103 * UN ** 4 / 140, 49561 * UN ** 4 / 161280];
const UBE = [UN / 2 - 2 * UN ** 2 / 3 + 37 * UN ** 3 / 96 - UN ** 4 / 360, UN ** 2 / 48 + UN ** 3 / 15 - 437 * UN ** 4 / 1440, 17 * UN ** 3 / 480 - 37 * UN ** 4 / 840, 4397 * UN ** 4 / 161280];
const UDE = [2 * UN - 2 * UN ** 2 / 3 - 2 * UN ** 3 + 116 * UN ** 4 / 45, 7 * UN ** 2 / 3 - 8 * UN ** 3 / 5 - 227 * UN ** 4 / 45, 56 * UN ** 3 / 15 - 136 * UN ** 4 / 35, 4279 * UN ** 4 / 630];
const utmZone = (lon) => clamp(Math.floor((wrap180(lon) + 180) / 6) + 1, 1, 60);
function utm(lon, lat, zone) {
  const z = zone || utmZone(lon), l0 = (z * 6 - 183) * D2R, f = lat * D2R, dl = wrapPi(lon * D2R - l0), sf = Math.sin(f), t = Math.sinh(Math.atanh(sf) - UE * Math.atanh(UE * sf));
  const xi = Math.atan2(t, Math.cos(dl)), eta = Math.atanh(Math.sin(dl) / Math.sqrt(1 + t * t)); let E = eta, Nn = xi;
  for (let j = 1; j <= 4; j++) { E += UAL[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); Nn += UAL[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); }
  return { e: 500000 + UK0 * UAA * E, n: (lat < 0 ? 10000000 : 0) + UK0 * UAA * Nn, zone: z, hemi: lat < 0 ? "S" : "N" };
}
function utmInv(e, n, zone, hemi = "N") {
  const xi = (n - (hemi === "S" ? 10000000 : 0)) / (UK0 * UAA), eta = (e - 500000) / (UK0 * UAA); let xp = xi, ep = eta;
  for (let j = 1; j <= 4; j++) { xp -= UBE[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); ep -= UBE[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); }
  const chi = Math.asin(Math.sin(xp) / Math.cosh(ep)); let f = chi; for (let j = 1; j <= 4; j++) f += UDE[j - 1] * Math.sin(2 * j * chi);
  return [wrap180(zone * 6 - 183 + Math.atan2(Math.sinh(ep), Math.cos(xp)) * R2D), f * R2D];
}

/* ======================= өнгө, ангилал ======================= */
const h2r = (h) => { const n = parseInt(String(h).slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const r2h = (c) => "#" + c.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
const toRGB = (c) => (Array.isArray(c) ? c : h2r(c));
// CM — [муж (lo, hi), өнгөний цэгүүд]; topo, ndvi, div нь −1…1, бусад 0…1
const CM = {
  elev: [0, 1, [[0, "#2f6b3a"], [0.12, "#5c9a48"], [0.28, "#a8c66c"], [0.45, "#e6d98c"], [0.6, "#d0a464"], [0.74, "#a8704a"], [0.86, "#8a6d5c"], [0.94, "#cfc8c2"], [1, "#ffffff"]]],
  bathy: [0, 1, [[0, "#08306b"], [0.35, "#1f5fa8"], [0.7, "#5aa0d8"], [1, "#c6e6f7"]]],
  topo: [-1, 1, [[-1, "#0b2a5b"], [-0.5, "#1f5fa8"], [-0.12, "#6aaee0"], [-0.001, "#bfe3f6"], [0, "#3f8a45"], [0.15, "#86b25a"], [0.35, "#e3d68a"], [0.55, "#c99a5e"],
    [0.75, "#9a6a4c"], [0.9, "#c9c2bd"], [1, "#ffffff"]]],
  ndvi: [-1, 1, [[-1, "#1e3a8a"], [-0.1, "#60a5fa"], [0, "#e7e5e4"], [0.15, "#d6b47a"], [0.3, "#c7d36b"], [0.5, "#4d9b3a"], [0.8, "#0b4f1d"], [1, "#05300f"]]],
  temp: [0, 1, [[0, "#313695"], [0.2, "#4575b4"], [0.4, "#abd9e9"], [0.5, "#ffffbf"], [0.65, "#fdae61"], [0.85, "#d73027"], [1, "#7f0000"]]],
  prec: [0, 1, [[0, "#fff7d6"], [0.2, "#d9f0a3"], [0.4, "#78c679"], [0.6, "#2b8cbe"], [0.8, "#253494"], [1, "#4a1486"]]],
  div: [-1, 1, [[-1, "#b2182b"], [-0.5, "#ef8a62"], [0, "#f7f7f7"], [0.5, "#67a9cf"], [1, "#2166ac"]]],
  viridis: [0, 1, [[0, "#440154"], [0.125, "#472d7b"], [0.25, "#3b528b"], [0.375, "#2c728e"], [0.5, "#21918c"], [0.625, "#28ae80"], [0.75, "#5ec962"], [0.875, "#addc30"], [1, "#fde725"]]],
  gray: [0, 1, [[0, "#000000"], [1, "#ffffff"]]],
  heat: [0, 1, [[0, "#000004"], [0.25, "#57106e"], [0.5, "#bc3754"], [0.75, "#f98e09"], [1, "#fcffa4"]]],
  soil: [0, 1, [[0, "#f3e3c3"], [0.3, "#d9b47e"], [0.6, "#a8743f"], [0.85, "#6b4423"], [1, "#3b2414"]]],
  snow: [0, 1, [[0, "#6b5b45"], [0.4, "#a39b8b"], [0.7, "#dfe7ee"], [1, "#ffffff"]]],
};
const CMS = {};
for (const k of Object.keys(CM)) { const [lo, hi, st] = CM[k]; CMS[k] = st.map(([t, c]) => [t, h2r(c)]); }
const cmDom = (name) => (CM[name] ? [CM[name][0], CM[name][1]] : [0, 1]);
function cmap(name, t) {
  const S = CMS[name] || CMS.viridis; t = fin(+t, S[0][0]); if (t <= S[0][0]) return S[0][1].slice(); if (t >= S[S.length - 1][0]) return S[S.length - 1][1].slice();
  let i = 0; while (t > S[i + 1][0]) i++; const [t0, a] = S[i], [t1, b] = S[i + 1], u = (t - t0) / ((t1 - t0) || 1); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}
const LUTS = {};
// lut(name) → Uint8Array(768): мужийг (lo…hi) 256 шатанд — растер будахад (кадрт массив үүсгэхгүй)
function lut(name) {
  if (LUTS[name]) return LUTS[name]; const [lo, hi] = cmDom(name), L = new Uint8Array(768);
  for (let k = 0; k < 256; k++) { const c = cmap(name, lo + (hi - lo) * k / 255); L[k * 3] = c[0]; L[k * 3 + 1] = c[1]; L[k * 3 + 2] = c[2]; }
  return (LUTS[name] = L);
}
const HEXC = {};
const cmapHex = (name, t) => { const [lo, hi] = cmDom(name), k = Math.round(clamp((fin(+t, lo) - lo) / (hi - lo), 0, 1) * 255), K = name + k; return HEXC[K] || (HEXC[K] = r2h(cmap(name, lo + (hi - lo) * k / 255))); };
const PAL12 = ["#2563eb", "#16a34a", "#dc2626", "#f59e0b", "#7c3aed", "#0891b2", "#db2777", "#65a30d", "#ea580c", "#4f46e5", "#0d9488", "#a16207"];
const catPal = (k = 12) => Array.from({ length: Math.max(0, k | 0) }, (_, i) => (i < 12 ? PAL12[i] : r2h(h2r(PAL12[i % 12]).map((v) => v * (i < 24 ? 0.7 : 0.5) + (i < 24 ? 0 : 110)))));
// classify(vals, k, "eq" | "quant" | "jenks" | "sd") → breaks[k+1] (өсөх, эхний = min, сүүлийн = max); jenks — Фишер–Женксийн DP (n > 800 бол тэнцүү түүвэр)
function classify(vals, k = 5, method = "eq") {
  const a = Float64Array.from(Array.from(vals.a || vals).filter((v) => Number.isFinite(v))).sort(), n = a.length; k = Math.max(1, k | 0);
  if (!n) return Array(k + 1).fill(0); const mn = a[0], mx = a[n - 1], q = (p) => { const x = p * (n - 1), i = Math.floor(x), f = x - i; return i + 1 < n ? a[i] + (a[i + 1] - a[i]) * f : a[i]; };
  let b;
  if (method === "quant") b = Array.from({ length: k + 1 }, (_, i) => q(i / k));
  else if (method === "sd") { let s = 0, ss = 0; for (const v of a) { s += v; ss += v * v; } const m = s / n, sd = Math.sqrt(Math.max(0, ss / n - m * m)) || 1;
    b = [mn]; for (let i = 1; i < k; i++) b.push(clamp(m + (i - k / 2) * sd, mn, mx)); b.push(mx); }
  else if (method === "jenks" && k > 1 && n > k) {
    const d = n > 800 ? Float64Array.from({ length: 800 }, (_, i) => a[Math.round(i * (n - 1) / 799)]) : a, m = d.length, LC = new Int32Array((m + 1) * (k + 1)), VC = new Float64Array((m + 1) * (k + 1)).fill(Infinity),
      K1 = k + 1;
    for (let i = 1; i <= k; i++) { LC[K1 + i] = 1; VC[K1 + i] = 0; }
    for (let l = 2; l <= m; l++) {
      let s1 = 0, s2 = 0, wq = 0, v = 0;
      for (let mm = 1; mm <= l; mm++) { const i3 = l - mm + 1, val = d[i3 - 1]; s2 += val * val; s1 += val; wq++; v = s2 - s1 * s1 / wq; const i4 = i3 - 1;
        if (i4) for (let j = 2; j <= k; j++) { const c = v + VC[i4 * K1 + j - 1]; if (VC[l * K1 + j] >= c) { LC[l * K1 + j] = i3; VC[l * K1 + j] = c; } } }
      LC[l * K1 + 1] = 1; VC[l * K1 + 1] = v;
    }
    b = new Array(k + 1); b[k] = d[m - 1]; b[0] = d[0]; let kk = m;
    for (let c = k; c >= 2; c--) { const id = LC[kk * K1 + c] - 2; b[c - 1] = d[Math.max(0, id)]; kk = LC[kk * K1 + c] - 1; }
  } else b = Array.from({ length: k + 1 }, (_, i) => mn + (mx - mn) * i / k);
  for (let i = 1; i <= k; i++) if (b[i] < b[i - 1]) b[i] = b[i - 1];
  return b;
}

/* ======================= олон сувгийн (спектр) ======================= */
const BANDS = [{ k: "b1", name: "Эрэг (цэнхэр)", lam: 0.443, w: 0.02 }, { k: "b2", name: "Хөх", lam: 0.482, w: 0.06 }, { k: "b3", name: "Ногоон", lam: 0.561, w: 0.057 },
  { k: "b4", name: "Улаан", lam: 0.655, w: 0.037 }, { k: "b5", name: "Ойрын ИУ (NIR)", lam: 0.865, w: 0.028 }, { k: "b6", name: "Богино долгионы ИУ 1 (SWIR1)", lam: 1.609, w: 0.085 },
  { k: "b7", name: "Богино долгионы ИУ 2 (SWIR2)", lam: 2.201, w: 0.187 }, { k: "b8", name: "Дулааны ИУ (TIR)", lam: 10.9, w: 0.6 }];
const OPT = ["b1", "b2", "b3", "b4", "b5", "b6", "b7"];
const WL = [0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.675, 0.7, 0.725, 0.75, 0.8, 0.9, 1.0, 1.1, 1.2, 1.35, 1.45, 1.55, 1.65, 1.8, 1.95, 2.05, 2.2, 2.33, 2.5];
// [монгол нэр, газрын зургийн өнгө, ялгаруулалт ε, 25 цэгийн ойлт (WL)] — сургалтын жишиг муруй (бодит хэлбэр: ургамлын улаан шингээлт, NIR тавцан, 1.45/1.95 мкм ус, цасны SWIR уналт,
//   шаврын 2.2 мкм Al–OH, шохойн 2.33 мкм карбонат, төмрийн 0.9 мкм ба хөх шингээлт)
const SPD = {
  water: ["Цэвэр ус", "#1d4ed8", 0.99, [6, 6.5, 6, 5, 3.5, 2.5, 2, 1.5, 1, 0.8, 0.6, 0.4, 0.3, 0.2, 0.2, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1]],
  turbid: ["Шавартай ус", "#3b82a6", 0.985, [7, 8, 10, 12, 12, 11, 10, 9, 8, 7, 5.5, 3.5, 2, 1.2, 0.8, 0.4, 0.2, 0.3, 0.3, 0.2, 0.1, 0.2, 0.2, 0.2, 0.1]],
  snow: ["Цас", "#f8fafc", 0.99, [95, 97, 97, 96, 95, 94, 93, 92, 91, 90, 87, 80, 65, 55, 50, 35, 15, 6, 8, 10, 2, 5, 7, 4, 2]],
  ice: ["Мөс", "#bae6fd", 0.98, [75, 74, 72, 68, 62, 55, 52, 49, 46, 43, 38, 28, 18, 12, 9, 5, 2, 2, 3, 3, 1, 2, 2, 1, 1]],
  cloud: ["Үүл", "#e2e8f0", 0.95, [80, 82, 82, 82, 81, 80, 80, 79, 79, 78, 77, 75, 72, 70, 68, 60, 45, 52, 55, 50, 30, 38, 42, 38, 30]],
  conifer: ["Шилмүүст ой", "#14532d", 0.985, [2.5, 3, 3.5, 6, 4.5, 3, 2.5, 6, 15, 22, 27, 29, 29, 28, 25, 18, 10, 15, 17, 12, 4, 6, 8, 6, 4]],
  broadleaf: ["Навчит ой", "#15803d", 0.98, [3, 3.5, 4.5, 10, 7, 4, 3.5, 10, 30, 42, 46, 48, 47, 46, 42, 32, 18, 26, 30, 22, 8, 12, 16, 12, 8]],
  grass: ["Ногоон өвс", "#65a30d", 0.98, [3, 4, 5, 11, 8, 5, 4.5, 9, 25, 36, 40, 42, 42, 41, 38, 30, 18, 28, 32, 25, 10, 15, 20, 15, 10]],
  drygrass: ["Хатсан өвс", "#d6b45a", 0.96, [6, 8, 11, 15, 18, 21, 22, 24, 26, 28, 30, 33, 36, 38, 38, 34, 27, 38, 42, 38, 24, 29, 33, 28, 24]],
  crop: ["Тариалан", "#84cc16", 0.98, [3, 4, 5, 12, 8, 4, 3.5, 10, 33, 46, 50, 52, 52, 50, 46, 34, 18, 27, 30, 22, 8, 12, 16, 12, 8]],
  soil: ["Нүцгэн хөрс", "#a16207", 0.95, [6, 7.5, 9, 11, 13, 15, 16, 17, 18, 19, 21, 23, 25, 27, 28, 29, 26, 31, 33, 33, 28, 32, 31, 30, 28]],
  sand: ["Элс", "#f2d091", 0.93, [18, 22, 27, 32, 37, 41, 43, 44, 45, 46, 48, 50, 52, 53, 54, 55, 53, 56, 57, 57, 53, 55, 54, 53, 50]],
  rock: ["Шохойн чулуулаг", "#9ca3af", 0.94, [22, 25, 28, 31, 33, 35, 36, 37, 37.5, 38, 39, 40, 41, 42, 43, 44, 42, 45, 46, 46, 43, 45, 42, 30, 40]],
  urban: ["Хот, барилга", "#b91c1c", 0.92, [10, 12, 13, 14, 15, 16, 16, 17, 17, 18, 19, 20, 21, 22, 22, 23, 21, 25, 27, 27, 23, 25, 24, 23, 22]],
  asphalt: ["Асфальт", "#374151", 0.95, [5, 5.5, 6, 6.5, 7, 7.5, 7.5, 8, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11, 10, 12, 12, 12, 11, 12, 11, 10, 10]],
  burn: ["Түймрийн түлэгдэл", "#1c1917", 0.96, [4, 4.5, 5, 5.5, 6, 6.5, 6.5, 7, 7.5, 8, 8.5, 9, 10, 11, 12, 13, 12, 15, 17, 18, 15, 18, 19, 17, 15]],
  wetland: ["Намаг, чийглэг газар", "#0f766e", 0.985, [3, 3.5, 4, 7, 5.5, 4, 3.5, 6, 15, 20, 22, 23, 22, 20, 17, 10, 5, 8, 9, 6, 2, 3, 4, 3, 2]],
  shrub: ["Сөөг, бут", "#7c8c3a", 0.97, [4, 5, 6.5, 10, 10, 9, 8.5, 12, 22, 27, 30, 32, 33, 33, 31, 27, 18, 28, 31, 27, 13, 19, 22, 19, 15]],
  clay: ["Шавар (каолинит)", "#e7d3b0", 0.95, [20, 24, 29, 34, 39, 43, 45, 47, 48, 49, 51, 53, 55, 56, 57, 52, 40, 56, 58, 56, 38, 52, 40, 47, 45]],
  iron: ["Төмөрлөг хөрс", "#b45309", 0.95, [5, 6, 7, 10, 18, 26, 29, 31, 32, 32, 30, 24, 25, 29, 32, 34, 32, 36, 37, 37, 33, 36, 35, 34, 32]],
};
const SPEC = {};
for (const k of Object.keys(SPD)) { const [name, col, em, r] = SPD[k]; SPEC[k] = { k, name, col, em, r: Float32Array.from(r, (v) => v / 100) }; }
const CLS = Object.keys(SPEC);
function refl(cls, lam) {
  const r = (SPEC[cls] || SPEC.soil).r; if (lam <= WL[0]) return r[0]; if (lam >= WL[24]) return r[24];
  let i = 0; while (lam > WL[i + 1]) i++; return r[i] + (r[i + 1] - r[i]) * (lam - WL[i]) / (WL[i + 1] - WL[i]);
}
const BRC = {};
const bandR = (cls, b) => { const K = cls + b.k; if (BRC[K] != null) return BRC[K]; let s = 0; for (let q = 0; q < 5; q++) s += refl(cls, b.lam + b.w * (q / 4 - 0.5)); return (BRC[K] = s / 5); };
// фенологи: хаврын ногоорол (~135-р өдөр), намрын шарлалт (~265) → 0…1
const green = (doy, a = 135, b = 265) => clamp(1 / (1 + Math.exp(-(doy - a) / 8)) - 1 / (1 + Math.exp(-(doy - b) / 9)), 0, 1);
const LSTD = { water: -3, turbid: -2, snow: -4, ice: -5, cloud: -18, conifer: -1, broadleaf: -1.5, grass: 3, drygrass: 8, crop: 0, soil: 10, sand: 14, rock: 11, urban: 9, asphalt: 15,
  burn: 13, wetland: -1, shrub: 6, clay: 9, iron: 11 };
const HAZE = [0.1, 0.085, 0.06, 0.04, 0.015, 0.004, 0.002];
function coverOf(o, w, h, R) {
  if (o.cover?.cover) return [o.cover.cover, o.cover.cls];
  if (o.cover) return [o.cover, o.cls || CLS];
  const mix = o.mix || { grass: 3, soil: 1, water: 1, conifer: 1 }, names = Object.keys(mix).filter((k) => SPEC[k]), wt = names.map((k) => Math.log(Math.max(1e-3, +mix[k] || 0)));
  const N = noise(R.int(1, 1e9)), c = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let b = 0, bv = -Infinity; names.forEach((_, q) => { const v = wt[q] * 0.6 + N.fbm(i / w * 3 + q * 7.3, j / h * 3 - q * 3.1, { oct: 4 }) * 2.2;
    if (v > bv) { bv = v; b = q; } }); c[j * w + i] = b; }
  return [c, names];
}
// scene — синтетик олон сувгийн зураг: ойлт 0…1 (b1–b7), b8 = гэрэлтэлтийн температур (K), lst (°C)
function scene(seed, o = {}) {
  const R = rx(hash(fin(+seed, 1), "scene")), w = o.w || o.cover?.w || 96, h = o.h || o.cover?.h || 96, [cover, cls] = coverOf(o, w, h, R), doy = o.doy ?? 200, nz = o.noise ?? 0.02, hz = o.haze ?? 0, lat = o.lat ?? 47;
  const N = noise(hash(fin(+seed, 1), "scene", 2)), b = {}, n = w * h, lst = new Float32Array(n), g = green(doy), gc = green(doy, 160, 250);
  for (const B of BANDS) b[B.k] = new Float32Array(n);
  const base = cls.map((c) => OPT.map((k, q) => { const B = BANDS[q], r = (x) => bandR(x, B);
    if (c === "grass" || c === "shrub" || c === "wetland" || c === "broadleaf") return r(c) * g + r(c === "wetland" ? "water" : "drygrass") * (1 - g) * (c === "broadleaf" ? 0.8 : 1);
    if (c === "crop") return r("crop") * gc + r("soil") * (1 - gc); if (c === "conifer") return r(c) * (0.75 + 0.25 * g); return r(c); }));
  const Ta = 27 - 0.5 * Math.abs(lat) + 0.42 * Math.abs(lat) * Math.sin(TAU * (doy - 105) / 365) * Math.sign(lat || 1), qf = insol(lat, doy) / 38;
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
    const ci = cover[k] < cls.length ? cover[k] : 0, c = cls[ci], tex = 1 + 0.07 * N.fbm(i * 0.15, j * 0.15, { oct: 3 }), bs = base[ci];
    for (let q = 0; q < 7; q++) b[OPT[q]][k] = clamp(bs[q] * tex * (1 - 0.3 * hz) + hz * HAZE[q] + nz * R.g(), 0, 1);
    const t = c === "snow" || c === "ice" ? Math.min(Ta - 2, -0.5) : Ta + qf * (LSTD[c] ?? 4) + 1.2 * N.fbm(i * 0.09 + 5, j * 0.09, { oct: 2 }) + 0.3 * R.g();
    lst[k] = t; b.b8[k] = (t + 273.15) * Math.pow((SPEC[c] || SPEC.soil).em, 0.25);
  }
  return { w, h, cls, cover, b, lst, t: doy };
}
const LCK = {
  rural: ["grass", "crop", "soil", "drygrass", "water", "wetland", "urban", "asphalt", "broadleaf"],
  urban: ["urban", "asphalt", "grass", "broadleaf", "water", "soil", "drygrass"],
  forest: ["conifer", "broadleaf", "grass", "water", "burn", "soil", "wetland"],
  steppe: ["grass", "drygrass", "soil", "water", "wetland", "sand", "urban"],
  desert: ["sand", "soil", "rock", "clay", "shrub", "water", "drygrass"],
  mountain: ["grass", "conifer", "shrub", "rock", "snow", "ice", "water", "drygrass"],
  lake: ["water", "turbid", "wetland", "grass", "shrub", "soil", "drygrass", "sand"],
  mixed: ["conifer", "broadleaf", "grass", "crop", "soil", "water", "urban", "asphalt", "wetland", "drygrass", "sand"],
};
// landcover — бодит хэлбэртэй газрын бүрхэвч (гол, зам, талбай, хот, ой, нуур); t (жил) — өөрчлөлт: хот тэлэх, ой огтлох/түймэр, нуур багасах, цөлжилт
function landcover(seed, o = {}) {
  const w = o.w || 96, h = o.h || 96, kind = LCK[o.kind] ? o.kind : "mixed", t = clamp(fin(+o.t, 0), 0, 50), cls = LCK[kind], id = (s) => cls.indexOf(s), c = new Uint8Array(w * h);
  const N = noise(hash(fin(+seed, 1), "lc", kind)), R = rx(hash(fin(+seed, 1), "lc", kind, 1)), ph = R() * TAU, fb = (i, j, f, s = 0) => N.fbm(i / w * f + s, j / h * f - s * 0.7, { oct: 4 });
  const put = (i, j, s) => { if (i >= 0 && j >= 0 && i < w && j < h && id(s) >= 0) c[j * w + i] = id(s); };
  const river = (s, wd, bank) => { for (let j = 0; j < h; j++) { const cx = w * (0.42 + 0.13 * Math.sin(j / h * 5 + ph) + 0.05 * N.n2(j / h * 3, 3.3)); for (let i = Math.floor(cx - wd - (bank ? 2 : 0));
    i <= cx + wd + (bank ? 2 : 0); i++) put(i, j, Math.abs(i - cx) <= wd ? s : bank); } };
  const road = (s, horiz, at) => { for (let q = 0; q < (horiz ? w : h); q++) { const p = Math.round(at + 2 * N.n2(q / 40, 9)); if (horiz) put(q, p, s); else put(p, q, s); } };
  const blob = (cx, cy, r, s, rough = 0.35, pred) => { for (let j = Math.max(0, Math.floor(cy - r * 1.6)); j < Math.min(h, cy + r * 1.6); j++) for (let i = Math.max(0, Math.floor(cx - r * 1.6)); i < Math.min(w,
    cx + r * 1.6); i++)
    if (Math.hypot(i - cx, j - cy) < r * (1 + rough * N.n2(i / 9 + cx, j / 9 + cy)) && (!pred || pred(i, j))) put(i, j, s); };
  const each = (f) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = f(i, j); if (s) put(i, j, s); } };
  if (kind === "rural") {
    each((i, j) => (fb(i, j, 3) > 0.15 ? "drygrass" : "grass"));
    const fw = 8 + R.int(0, 6); for (let fy = 2; fy < h * 0.95; fy += fw) for (let fx = 2; fx < w * 0.36; fx += fw + 2) { const s = R.pick(["crop", "crop", "soil", "drygrass"]); for (let j = fy; j < fy + fw - 1;
      j++) for (let i = fx; i < fx + fw; i++) put(i, j, t > 10 && s === "crop" && R() < 0.002 ? "soil" : s); }
    river("water", 1.6, "wetland"); road("asphalt", true, h * 0.62); blob(w * 0.72, h * 0.6, 5 + 0.25 * t, "urban", 0.4);
    each((i, j) => (c[j * w + i] === id("wetland") && fb(i, j, 9, 4) > 0.25 ? "broadleaf" : null));
  } else if (kind === "urban") {
    const r0 = w * (0.3 + 0.006 * t);
    each((i, j) => { const d = Math.hypot(i - w * 0.55, j - h * 0.5) * (1 + 0.25 * N.n2(i / 20, j / 20)); return d < r0 ? (i % 12 === 0 || j % 12 === 0 ? "asphalt" : "urban") : d < r0 + 5 + t * 0.2 ? (fb(i, j,
      6) > 0 ? "soil" : "drygrass") : fb(i, j, 3) > 0.1 ? "drygrass" : "grass"; });
    for (let q = 0; q < 4; q++) blob(w * (0.35 + 0.4 * R()), h * (0.3 + 0.4 * R()), 3 + 3 * R(), R() < 0.5 ? "grass" : "broadleaf", 0.3, (i, j) => c[j * w + i] === id("urban"));
    river("water", 2.2, null);
  } else if (kind === "forest") {
    each((i, j) => { const v = fb(i, j, 3); return v > 0.28 ? "grass" : fb(i, j, 2.2, 5) > 0.05 ? "broadleaf" : "conifer"; });
    river("water", 1.3, "wetland"); blob(w * 0.7, h * 0.3, 4 + 0.6 * t, "burn", 0.45);
    for (let q = 0; q < Math.floor(t / 4); q++) { const x = R.int(5, w - 15), y = R.int(5, h - 15), s = R.int(5, 9); for (let j = y; j < y + s; j++) for (let i = x; i < x + s; i++) put(i, j,
      R() < 0.7 ? "soil" : "grass"); }
  } else if (kind === "steppe") {
    each((i, j) => { const v = fb(i, j, 2.5) + t * 0.012; return v > 0.42 ? "sand" : v > 0.12 ? "drygrass" : "grass"; });
    blob(w * 0.3, h * 0.35, 7 - 0.08 * t, "wetland", 0.3); blob(w * 0.3, h * 0.35, 5 - 0.08 * t, "water", 0.25); blob(w * 0.7, h * 0.7, 3, "urban", 0.5); blob(w * 0.7, h * 0.7, 9 + t * 0.2, "soil", 0.5, (i,
      j) => c[j * w + i] !== id("urban"));
    road("soil", true, h * 0.72); road("soil", false, w * 0.62);
  } else if (kind === "desert") {
    each((i, j) => { const v = fb(i, j, 2), rk = N.ridged(i / w * 4, j / h * 4, { oct: 4 }); return rk > 0.72 ? "rock" : v > 0.05 ? "sand" : "soil"; });
    blob(w * 0.68, h * 0.7, 9, "clay", 0.25);
    for (let j = 0; j < h; j++) { const cx = w * (0.25 + 0.08 * Math.sin(j / h * 4 + ph)); for (let i = Math.floor(cx - 2); i <= cx + 2; i++) put(i, j, R() < 0.55 ? "shrub" : "drygrass"); }
    blob(w * 0.25, h * 0.2, 2.2, "water", 0.2); blob(w * 0.25, h * 0.2, 4.5, "shrub", 0.3, (i, j) => c[j * w + i] !== id("water"));
  } else if (kind === "mountain") {
    each((i, j) => { const e = 0.6 * N.ridged(i / w * 2.4, j / h * 2.4, { oct: 5 }) + 0.4 * (0.5 + 0.5 * fb(i, j, 1.5)), north = fb(i, j, 6, 3);
      return e > 0.8 - t * 0.003 + 0.03 ? "snow" : e > 0.68 ? "rock" : e > 0.6 ? "shrub" : e > 0.42 + 0.06 * north ? "conifer" : e > 0.3 ? "grass" : "drygrass"; });
    blob(w * 0.62, h * 0.3, Math.max(0, 6 - t * 0.15), "ice", 0.3, (i, j) => c[j * w + i] === id("snow") || c[j * w + i] === id("rock")); blob(w * 0.3, h * 0.72, 5, "water", 0.3);
  } else if (kind === "lake") {
    const r = w * (0.32 - 0.004 * t);
    each((i, j) => { const d = Math.hypot(i - w * 0.5, (j - h * 0.48) * 1.25) * (1 + 0.18 * N.n2(i / 14, j / 14));
      return d < r ? (i < w * 0.3 && j < h * 0.45 ? "turbid" : "water") : d < r + 3 + 0.12 * t ? (i > w * 0.6 ? "sand" : t > 0 && d > r + 3 ? "soil" : "wetland") : fb(i, j, 3) > 0.2 ? "drygrass" : fb(i, j, 5,
      2) > 0.1 ? "shrub" : "grass"; });
    for (let j = 0; j < h * 0.35; j++) { const cx = w * (0.18 + 0.05 * Math.sin(j / 6 + ph)); for (let i = Math.floor(cx - 1); i <= cx + 1; i++) put(i, j, "water"); }
  } else {
    each((i, j) => { if (j < h * (0.34 + 0.06 * N.n2(i / 30, 1))) return fb(i, j, 3) > 0.05 ? "broadleaf" : "conifer"; return fb(i, j, 3, 2) > 0.3 ? "drygrass" : "grass"; });
    const fw = 9; for (let fy = Math.floor(h * 0.55); fy < h - 2; fy += fw) for (let fx = 3; fx < w * 0.4; fx += fw + 1) { const s = R.pick(["crop", "crop", "soil"]); for (let j = fy; j < fy + fw - 1;
      j++) for (let i = fx; i < fx + fw; i++) put(i, j, s); }
    blob(w * 0.75, h * 0.72, w * (0.12 + 0.004 * t), "urban", 0.35); road("asphalt", true, h * 0.6); road("asphalt", false, w * 0.76);
    river("water", 1.6, "wetland"); blob(w * 0.2, h * 0.42, 6 - 0.06 * t, "water", 0.25); blob(w * 0.9, h * 0.25, 4 + 0.1 * t, "sand", 0.4);
    for (let q = 0; q < Math.floor(t / 5); q++) blob(R.int(5, w - 5), R.int(3, Math.floor(h * 0.3)), 3, "soil", 0.3);
  }
  return { w, h, cover: c, cls, kind, t };
}
const nd = (A, B) => { const o = new Float32Array(A.length); for (let k = 0; k < A.length; k++) { const s = A[k] + B[k]; o[k] = Math.abs(s) > 1e-9 ? (A[k] - B[k]) / s : 0; } return o; };
const idx = {
  nd, ndvi: (s) => nd(s.b.b5, s.b.b4), ndwi: (s) => nd(s.b.b3, s.b.b5), mndwi: (s) => nd(s.b.b3, s.b.b6), ndbi: (s) => nd(s.b.b6, s.b.b5), ndsi: (s) => nd(s.b.b3, s.b.b6), nbr: (s) => nd(s.b.b5, s.b.b7),
  savi: (s, L0 = 0.5) => { const N = s.b.b5, R = s.b.b4, o = new Float32Array(N.length); for (let k = 0; k < N.length; k++) o[k] = (1 + L0) * (N[k] - R[k]) / (N[k] + R[k] + L0); return o; },
  evi: (s) => { const N = s.b.b5, R = s.b.b4, B = s.b.b2, o = new Float32Array(N.length); for (let k = 0; k < N.length; k++) { const d = N[k] + 6 * R[k] - 7.5 * B[k] + 1;
    o[k] = Math.abs(d) > 1e-9 ? 2.5 * (N[k] - R[k]) / d : 0; } return o; },
};
/* ---------- ангилагч ---------- */
const vecs = (s, bands) => { const B = (bands || OPT).map((k) => s.b[k]); return (k) => B.map((a) => a[k]); };
function train(s, samples, bands) {
  const keys = Object.keys(samples), F = vecs(s, bands), X = [], y = [];
  keys.forEach((c, q) => { for (const [i, j] of samples[c] || []) { if (i < 0 || j < 0 || i >= s.w || j >= s.h) continue; X.push(F((j | 0) * s.w + (i | 0))); y.push(q); } });
  return { keys, F, X, y };
}
const tag = (a, keys) => { a.names = keys; return a; };
function cholInv(S) {
  const d = S.length, L0 = S.map((r) => r.slice()); let ld = 0;
  for (let i = 0; i < d; i++) for (let j = 0; j <= i; j++) { let s = L0[i][j]; for (let k = 0; k < j; k++) s -= L0[i][k] * L0[j][k]; if (i === j) { if (s <= 1e-14) s = 1e-14; L0[i][i] = Math.sqrt(s); ld += Math.log(s);
    } else L0[i][j] = s / L0[j][j]; }
  const inv = Array.from({ length: d }, () => new Array(d).fill(0));
  for (let c = 0; c < d; c++) { const z = new Array(d).fill(0); for (let i = 0; i < d; i++) { let s = i === c ? 1 : 0; for (let k = 0; k < i; k++) s -= L0[i][k] * z[k]; z[i] = s / L0[i][i]; }
    for (let i = d - 1; i >= 0; i--) { let s = z[i]; for (let k = i + 1; k < d; k++) s -= L0[k][i] * inv[k][c]; inv[i][c] = s / L0[i][i]; } }
  for (let i = 0; i < d; i++) for (let j = 0; j < i; j++) L0[i][j] = 0;
  return { inv, ld };
}
const cls = {
  mindist(s, samples, bands) {
    const { keys, F, X, y } = train(s, samples, bands), d = X[0]?.length || 0, mu = keys.map((_, q) => { const m = new Array(d).fill(0); let n = 0; X.forEach((x, i) => { if (y[i] === q) { n++; x.forEach((v,
      k) => (m[k] += v)); } }); return m.map((v) => v / (n || 1)); });
    const o = new Uint8Array(s.w * s.h); for (let k = 0; k < o.length; k++) { const x = F(k); let b = 0, bd = Infinity; mu.forEach((m, q) => { let e = 0; for (let i = 0; i < d; i++) e += (x[i] - m[i]) ** 2;
      if (e < bd) { bd = e; b = q; } }); o[k] = b; }
    return tag(o, keys);
  },
  ml(s, samples, bands) {
    const { keys, F, X, y } = train(s, samples, bands), d = X[0]?.length || 0, M = keys.map((_, q) => { const xs = X.filter((_, i) => y[i] === q), n = xs.length || 1, m = new Array(d).fill(0);
      xs.forEach((x) => x.forEach((v, k) => (m[k] += v / n))); const S = Array.from({ length: d }, (_, a) => Array.from({ length: d }, (_, b) => { let c = 0; xs.forEach((x) => (c += (x[a] - m[a]) * (x[b] - m[b])));
        return c / Math.max(1, n - 1) + (a === b ? 1e-6 : 0); }));
      return { m, ...cholInv(S) }; });
    const o = new Uint8Array(s.w * s.h); for (let k = 0; k < o.length; k++) { const x = F(k); let b = 0, bv = -Infinity;
      M.forEach((C, q) => { let g = -C.ld; for (let a = 0; a < d; a++) { let t = 0; for (let c = 0; c < d; c++) t += C.inv[a][c] * (x[c] - C.m[c]); g -= (x[a] - C.m[a]) * t; } if (g > bv) { bv = g; b = q; } });
        o[k] = b; }
    return tag(o, keys);
  },
  kmeans(s, k, R, bands) {
    const F = vecs(s, bands), n = s.w * s.h, P = Array.from({ length: n }, (_, i) => F(i)), r = BIZ.kmeans(P, k, asR(R ?? 1), { iter: 30 }), ord = r.c.map((c, q) => [c.reduce((a, b) => a + b, 0), q]).sort((a,
      b) => a[0] - b[0]), map = [];
    ord.forEach(([, q], i) => (map[q] = i)); const o = new Uint8Array(n); for (let i = 0; i < n; i++) o[i] = map[r.a[i]] ?? 0; o.centers = ord.map(([, q]) => r.c[q]); return o;
  },
  knn(s, samples, k = 5, bands) {
    const { keys, F, X, y } = train(s, samples, bands), o = new Uint8Array(s.w * s.h), m = X.length; k = clamp(k | 0, 1, Math.max(1, m)); const D = new Float64Array(m), I = new Int32Array(m);
    for (let p = 0; p < o.length; p++) { const x = F(p); for (let i = 0; i < m; i++) { let e = 0; for (let q = 0; q < x.length; q++) e += (x[q] - X[i][q]) ** 2; D[i] = e; I[i] = i; }
      const v = new Array(keys.length).fill(0); for (let t = 0; t < k; t++) { let b = t; for (let i = t + 1; i < m; i++) if (D[I[i]] < D[I[b]]) b = i; const z = I[t]; I[t] = I[b]; I[b] = z;
        v[y[I[t]]] += 1 + 1e-6 / (1 + t); }
      o[p] = v.indexOf(Math.max(...v)); }
    return tag(o, keys);
  },
  rf(s, samples, opt = {}, R) {
    R = asR(R ?? 7); const { keys, F, X, y } = train(s, samples, opt.bands), nt = opt.trees ?? 15, dp = opt.depth ?? 6, d = X[0]?.length || 1, mt = Math.max(1, Math.ceil(Math.sqrt(d))), nc = keys.length;
    const gini = (ix) => { const c = new Array(nc).fill(0); ix.forEach((i) => c[y[i]]++); let g = 1; c.forEach((v) => (g -= (v / ix.length) ** 2)); return [g, c]; };
    const grow = (ix, dep) => { const [g0, c] = gini(ix), maj = c.indexOf(Math.max(...c)); if (dep >= dp || g0 < 1e-9 || ix.length < 4) return maj; let best = null;
      for (let t = 0; t < mt; t++) { const f = R.int(0, d - 1); let lo = Infinity, hi = -Infinity; ix.forEach((i) => { lo = Math.min(lo, X[i][f]); hi = Math.max(hi, X[i][f]); }); if (!(hi > lo)) continue;
        for (let q = 0; q < 8; q++) { const th = lo + (hi - lo) * R(), A = ix.filter((i) => X[i][f] <= th), B2 = ix.filter((i) => X[i][f] > th); if (!A.length || !B2.length) continue;
          const sc = (gini(A)[0] * A.length + gini(B2)[0] * B2.length) / ix.length; if (!best || sc < best.sc) best = { sc, f, th, A, B: B2 }; } }
      return best ? { f: best.f, th: best.th, l: grow(best.A, dep + 1), r: grow(best.B, dep + 1) } : maj; };
    const trees = []; for (let t = 0; t < nt && X.length; t++) trees.push(grow(Array.from({ length: X.length }, () => R.int(0, X.length - 1)), 0));
    const o = new Uint8Array(s.w * s.h); for (let p = 0; p < o.length; p++) { const x = F(p), v = new Array(nc).fill(0); for (const tr of trees) { let n = tr;
      while (typeof n === "object") n = x[n.f] <= n.th ? n.l : n.r; v[n]++; } o[p] = v.indexOf(Math.max(...v)); }
    return tag(o, keys);
  },
};
// accuracy — алдааны матриц cm[үнэн][ангилсан]; ua — хэрэглэгчийн (баганаар), pa — үйлдвэрлэгчийн (мөрөөр) нарийвчлал; nCls-аас их утгыг алгасна
function accuracy(truth, pred, nC) {
  const cm = Array.from({ length: nC }, () => new Array(nC).fill(0)); let n = 0, d = 0;
  for (let k = 0; k < truth.length; k++) { const a = truth[k], b = pred[k]; if (a >= nC || b >= nC || a < 0 || b < 0) continue; cm[a][b]++; n++; if (a === b) d++; }
  const rs = cm.map((r) => r.reduce((x, y) => x + y, 0)), cs = cm[0] ? cm[0].map((_, c) => cm.reduce((x, r) => x + r[c], 0)) : [], oa = n ? d / n : NaN; let pe = 0; for (let c = 0; c < nC; c++) pe += rs[c] * cs[c];
  pe = n ? pe / (n * n) : NaN; return { cm, n, oa, kappa: pe < 1 ? (oa - pe) / (1 - pe) : oa === 1 ? 1 : NaN, ua: cm.map((r, c) => (cs[c] ? cm[c][c] / cs[c] : NaN)), pa: cm.map((r,
    c) => (rs[c] ? cm[c][c] / rs[c] : NaN)) };
}
const SAR = { water: [-22, -29], turbid: [-20, -27], snow: [-12, -19], ice: [-10, -17], cloud: [-12, -19], conifer: [-7.5, -13], broadleaf: [-7, -12.5], grass: [-12, -19], drygrass: [-13, -21],
  crop: [-9.5, -16], soil: [-13, -21], sand: [-18, -27], rock: [-9, -17], urban: [-2, -10], asphalt: [-20, -28], burn: [-13, -20], wetland: [-6, -14], shrub: [-10, -17], clay: [-14, -22], iron: [-12, -20] };
// sar — радарын арын ойлт σ⁰ (дБ): ангиллын дундаж + бүтэц + гамма speckle (look тоо L)
function sar(cover, o = {}) {
  const cv0 = cover.cover || cover, names = cover.cls || o.cls || CLS, w = cover.w || o.w || Math.round(Math.sqrt(cv0.length)), R = rx(hash(fin(+o.seed, 1), "sar")), L0 = Math.max(1, Math.round(o.look ?? 4)),
    p = o.pol === "VH" || o.pol === "HV" ? 1 : 0;
  const N = noise(hash(fin(+o.seed, 1), "sar", 1)), out = new Float32Array(cv0.length);
  for (let k = 0; k < cv0.length; k++) { const c = names[cv0[k]] || "soil", m = (SAR[c] || SAR.soil)[p] + (o.pol === "HH" ? 0.5 : 0) + 1.0 * N.fbm((k % w) * 0.1, ((k / w) | 0) * 0.1, { oct: 3 });
    let gm = 0; for (let q = 0; q < L0; q++) { let u = R(); while (!u) u = R(); gm -= Math.log(u); } out[k] = m + 10 * Math.log10(gm / L0); }
  return out;
}

/* ======================= Б. 3D туслах: G = make(X, K) ======================= */
const UP = new T.Vector3(0, 1, 0), _m = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3(), _d = new T.Vector3();
const V3 = (p, out) => (p.isVector3 ? out.copy(p) : out.set(p[0], p[1], p[2]));
const GLV = "varying vec2 vUv; varying vec3 vN; varying vec3 vW; void main() { vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;"
  + " gl_Position = projectionMatrix * viewMatrix * w; }";
const GLF = `uniform sampler2D map; uniform sampler2D nmap; uniform vec3 sun; uniform float useSun; uniform float useNight; uniform float amb; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main() {
  vec3 N = normalize(vN), Vd = normalize(cameraPosition - vW), day = pow(texture2D(map, vUv).rgb, vec3(2.2)); float d = dot(N, sun), nv = max(dot(N, Vd), 0.0);
  float lit = useSun > 0.5 ? amb + (1.0 - amb) * smoothstep(-0.06, 0.2, d) * (0.4 + 0.6 * max(d, 0.0)) : 0.5 + 0.5 * nv;
  vec3 c = day * lit;
  if (useNight > 0.5 && useSun > 0.5) c += pow(texture2D(nmap, vUv).rgb, vec3(2.2)) * (1.0 - smoothstep(-0.2, 0.05, d));
  c += vec3(0.25, 0.5, 1.0) * pow(1.0 - nv, 3.0) * 0.4 * (useSun > 0.5 ? smoothstep(-0.3, 0.3, d) : 1.0);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`;
// модны загвар (суурь y = 0, өндөр ≈ 1)
const TREE = {
  conifer: (s) => s.cyl(0.035, 0.05, 0.25, 0, 0, 0, "#5b3a22").cone(0.3, 0.5, 0, 0.18, 0, "#2f5d34").cone(0.23, 0.42, 0, 0.45, 0, "#356b3b").cone(0.14, 0.34, 0, 0.72, 0, "#3b7442"),
  larch: (s) => s.cyl(0.03, 0.045, 0.3, 0, 0, 0, "#6b4a2f").cone(0.22, 0.5, 0, 0.22, 0, "#6f9440").cone(0.16, 0.42, 0, 0.5, 0, "#7aa047").cone(0.09, 0.3, 0, 0.78, 0, "#86ab4e"),
  broad: (s) => s.cyl(0.04, 0.06, 0.42, 0, 0, 0, "#5b3a22").sph(0.3, 0, 0.62, 0, "#4f7f2f", { sy: 0.85 }).sph(0.2, 0.15, 0.76, 0.05, "#5d8d36").sph(0.2, -0.14, 0.72, -0.06, "#47752b"),
  birch: (s) => s.cyl(0.025, 0.035, 0.62, 0, 0, 0, "#ece7dd").sph(0.2, 0, 0.78, 0, "#7aa84a", { sy: 1.4 }).sph(0.13, 0.08, 0.62, 0.05, "#86b552", { sy: 1.2 }),
  palm: (s) => { s.cyl(0.04, 0.06, 0.9, 0, 0, 0, "#8a6a45", { rz: 0.06 }); for (let k = 0; k < 7; k++) s.box(0.55, 0.02, 0.12, Math.cos(k * 0.9) * 0.22, 0.86, Math.sin(k * 0.9) * 0.22, "#4c8a3a", { ry: -k * 0.9,
    rz: -0.32 }); return s; },
  shrub: (s) => s.sph(0.18, 0, 0.1, 0, "#5f7d3a", { sy: 0.7 }).sph(0.13, 0.12, 0.08, 0.05, "#6b8a42", { sy: 0.7 }).sph(0.12, -0.1, 0.08, -0.06, "#55733a", { sy: 0.7 }),
  cactus: (s) => s.cyl(0.07, 0.07, 0.62, 0, 0, 0, "#4f8a4a").sph(0.07, 0, 0.62, 0, "#4f8a4a").cyl(0.045, 0.045, 0.22, 0.14, 0.28, 0, "#4f8a4a").box(0.1, 0.06, 0.06, 0.09, 0.27, 0, "#4f8a4a")
    .cyl(0.04, 0.04, 0.18, -0.13, 0.36, 0, "#4f8a4a").box(0.09, 0.05, 0.05, -0.08, 0.35, 0, "#4f8a4a"),
  grass: (s) => { for (let k = 0; k < 6; k++) s.cone(0.022, 0.2 + 0.04 * (k % 3), Math.cos(k) * 0.05, 0, Math.sin(k) * 0.05, k % 2 ? "#7da34a" : "#8fb352", { rz: Math.cos(k * 2.1) * 0.35,
    rx: Math.sin(k * 2.1) * 0.35 }); return s; },
  saxaul: (s) => s.cyl(0.025, 0.04, 0.32, 0, 0, 0, "#6b5a44", { rz: 0.25 }).cyl(0.02, 0.025, 0.25, 0.06, 0.2, 0, "#6b5a44", { rz: -0.5 }).sph(0.14, 0.08, 0.42, 0, "#8c9a5b", { sy: 0.6 })
    .sph(0.11, -0.08, 0.34, 0.05, "#9aa66a", { sy: 0.6 }).sph(0.1, 0.16, 0.3, -0.05, "#879555", { sy: 0.6 }),
};
let LIN = null;
function make(X, K) {
  const root = K.root, OWN = [], OFF = [], upd = [], low = isLow(), G = { X, K, low, small: K.small };
  if (!LIN) { LIN = new Float32Array(256); for (let v = 0; v < 256; v++) LIN[v] = X.col("#" + v.toString(16).padStart(2, "0").repeat(3)).r; }
  const own = (o) => { OWN.push(o); return o; }, cnv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const ctex = (cv, srgb = true) => { const t = own(new T.CanvasTexture(cv)); if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
  const cc = new Map(), colv = (hex) => { let c = cc.get(hex); if (!c) cc.set(hex, (c = X.col(hex))); return c; };
  let lastEv = null; const pev = (e) => { lastEv = { clientX: e.clientX, clientY: e.clientY }; };
  addEventListener("pointerdown", pev, true); addEventListener("pointerup", pev, true); OFF.push(() => { removeEventListener("pointerdown", pev, true); removeEventListener("pointerup", pev, true); });
  X.anim((dt, t) => { for (const f of upd) f(dt, t); });
  G.lin = LIN; G.ray = () => (lastEv ? X.ray(lastEv) : null);

  /* ---------- газрын гадарга ---------- */
  G.terrain = (grid, o = {}) => {
    const size = o.size || 12, hx = o.hx ?? 2, at = o.at || [0, 0, 0], g0 = new T.Group(), w = grid.w, h = grid.h, PL = 0.12, BH = o.lift ?? 0.3; g0.position.set(at[0], at[1], at[2]); root.add(g0);
    const step = low && Math.max(w, h) > 129 ? 2 : 1, nx = Math.ceil((w - 1) / step) + 1, nz = Math.ceil((h - 1) / step) + 1, ci = (i) => Math.min(w - 1, i * step), cj = (j) => Math.min(h - 1, j * step);
    const W = size, D = size * (h - 1) / Math.max(1, w - 1), sH = W / (Math.max(1, w - 1) * (grid.cell || 1)), vS = sH * hx, NV = nx * nz;
    let gr = grid, zref = o.zref ?? gstats(grid).min, cm = o.color || "elev", sea = o.sea ?? null, shade = o.shade !== false, ovTex = null, ovCv = null, nanK = -1, ymax = 1;
    const yOf = (z) => PL + BH + (z - zref) * vS, base = o.base !== false;
    const geo = own(new T.BufferGeometry()), pos = new Float32Array(NV * 3), col = new Float32Array(NV * 3), uv = new Float32Array(NV * 2), idx = new Uint32Array(Math.max(1, (nx - 1) * (nz - 1) * 6)),
      vv = new Uint8Array(NV);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const v = j * nx + i; pos[v * 3] = -W / 2 + W * ci(i) / Math.max(1, w - 1); pos[v * 3 + 2] = -D / 2 + D * cj(j) / Math.max(1, h - 1);
      uv[v * 2] = ci(i) / Math.max(1, w - 1); uv[v * 2 + 1] = 1 - cj(j) / Math.max(1, h - 1); }
    geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("color", new T.BufferAttribute(col, 3)); geo.setAttribute("uv", new T.BufferAttribute(uv, 2)); geo.setIndex(new T.BufferAttribute(idx,
      1));
    const mat = K.own("#ffffff", { r: 0.93 }); mat.vertexColors = true; const mesh = new T.Mesh(geo, mat); mesh.receiveShadow = true; mesh.castShadow = !!o.shadow; g0.add(mesh);
    const hs = new Float32Array(w * h);
    g0.add(K.sculpt(`gk-plinth|${W}|${D}`, (s) => s.rbox(W + 0.3, PL, D + 0.3, 0.04, 0, 0, 0, "#2b2621")));
    // хажуу хана: 4 тууз, канвас текстур (босоо координатаар давхарга, гадаргаас доош хөрс)
    let sk = null;
    if (base) {
      const per = [], side = (n, f, nrm) => { for (let q = 0; q < n; q++) per.push([...f(q), nrm]); };
      side(nx, (q) => [q, 0], [0, 0, -1]); side(nz, (q) => [nx - 1, q], [1, 0, 0]); side(nx, (q) => [nx - 1 - q, nz - 1], [0, 0, 1]); side(nz, (q) => [0, nz - 1 - q], [-1, 0, 0]);
      const n = per.length, sp = new Float32Array(n * 6), sn = new Float32Array(n * 6), su = new Float32Array(n * 4), si = [], cw = low ? 512 : 1024, chh = low ? 128 : 256, scv = cnv(cw, chh);
      per.forEach(([i, j, N], q) => { const x = pos[(j * nx + i) * 3], z = pos[(j * nx + i) * 3 + 2]; sp.set([x, 0, z, x, PL, z], q * 6); sn.set([...N, ...N], q * 6); su.set([q / (n - 1), 0, q / (n - 1), 1], q * 4); });
      let q0 = 0; for (const L1 of [nx, nz, nx, nz]) { for (let q = q0; q < q0 + L1 - 1; q++) { const a = q * 2; si.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } q0 += L1; }
      const sg = own(new T.BufferGeometry()); sg.setAttribute("position", new T.BufferAttribute(sp, 3)); sg.setAttribute("normal", new T.BufferAttribute(sn, 3)); sg.setAttribute("uv", new T.BufferAttribute(su, 2));
        sg.setIndex(si);
      const sm = K.own("#ffffff", { r: 0.95 }); sm.map = ctex(scv); const smesh = new T.Mesh(sg, sm); smesh.receiveShadow = true; g0.add(smesh);
      sk = { per, sp, sg, scv, ctx: scv.getContext("2d"), cw, chh, tex: sm.map, mesh: smesh };
    }
    const SKC = ["#a3836a", "#8c6d55", "#b99a7a", "#7d624d", "#a88b6c", "#93765d"];
    const skirt = () => {
      if (!sk) return; const { per, sp, sg, ctx: c, cw, chh } = sk, n = per.length, ys = yOf(sea ?? -1e9), top = new Float32Array(n), surf = new Float32Array(n);
      per.forEach(([i, j], q) => { const yy = pos[(j * nx + i) * 3 + 1]; surf[q] = yy; top[q] = Math.max(yy, sea != null ? ys : -1e9); sp[q * 6 + 4] = top[q]; });
      ymax = Math.max(PL + 0.1, ...top); for (let q = 0; q < n; q++) sk.sg.attributes.uv.array[q * 4 + 3] = top[q] / ymax;
      sg.attributes.position.needsUpdate = sg.attributes.uv.needsUpdate = true; sg.computeBoundingSphere();
      const py = (y) => chh - y / ymax * chh, band = 0.22; c.fillStyle = SKC[0]; c.fillRect(0, 0, cw, chh);
      for (let k = 0, y = PL; y < ymax; k++, y += band) { c.fillStyle = SKC[k % SKC.length]; c.fillRect(0, py(y + band), cw, py(y) - py(y + band) + 1); }
      for (let x = 0; x < cw; x++) { const q = Math.min(n - 1, Math.round(x / (cw - 1) * (n - 1))), s = surf[q];
        if (top[q] > s + 1e-4) { c.fillStyle = "#2f6fae"; c.fillRect(x, py(top[q]), 1, py(s) - py(top[q]) + 1); }
        c.fillStyle = "#3b2a1c"; c.fillRect(x, py(s), 1, Math.max(1, 0.05 / ymax * chh)); c.fillStyle = "#6b4f36"; c.fillRect(x, py(s - 0.05), 1, Math.max(1, 0.07 / ymax * chh)); }
      sk.tex.needsUpdate = true;
    };
    const paint = () => {
      const A = gr.a, st = gstats(gr), zmn = st.min, zmx = st.max, sp = (zmx - zmn) || 1, nm = typeof cm === "string" ? cm : null, dr = cm && typeof cm === "object" && cm.g ? cm : null;
      const L0 = nm ? lut(nm) : dr && !dr.fn ? lut(dr.cmap || "viridis") : null, [d0, d1] = cmDom(nm || dr?.cmap || "viridis"), LB = sea != null ? lut("bathy") : null, s0 = sea ?? 0;
      let lo = 0, hi = 1; if (dr) { const ds = gstats(dr.g); lo = dr.min ?? ds.min; hi = dr.max ?? ds.max; }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const v = j * nx + i, k = cj(j) * w + ci(i), z = A[k]; let r = 200, g = 200, b = 200, q;
        if (z !== z) r = g = b = 90;
        else if (ovTex) r = g = b = 240;
        else if (LB && z < sea) { q = Math.round(clamp((z - zmn) / ((sea - zmn) || 1), 0, 1) * 255) * 3; r = LB[q]; g = LB[q + 1]; b = LB[q + 2]; }
        else if (dr) { const dv = dr.g.a[k]; if (dv === dv) { if (dr.fn) [r, g, b] = dr.fn(dv, ci(i), cj(j)); else { let t = (dv - lo) / ((hi - lo) || 1); if (dr.classes) { const c0 = classOf(dv, dr.classes);
          t = c0 < 0 ? 0 : (c0 + 0.5) / (dr.classes.length - 1); }
          q = Math.round(clamp(t, 0, 1) * 255) * 3; r = L0[q]; g = L0[q + 1]; b = L0[q + 2]; } } }
        else if (L0) { const t = nm === "topo" ? (z < s0 ? -(s0 - z) / ((s0 - zmn) || 1) : (z - s0) / ((zmx - s0) || 1)) : d0 + (d1 - d0) * (z - zmn) / sp;
          q = Math.round(clamp((t - d0) / (d1 - d0), 0, 1) * 255) * 3; r = L0[q]; g = L0[q + 1]; b = L0[q + 2]; }
        else if (typeof cm === "function") { const c0 = cm(z, ci(i), cj(j)); r = c0[0]; g = c0[1]; b = c0[2]; }
        const f = shade && z === z ? clamp(0.45 + 0.78 * hs[k], 0.4, 1.25) : 1, R0 = clamp(r | 0, 0, 255), G0 = clamp(g | 0, 0, 255), B0 = clamp(b | 0, 0, 255);
        col[v * 3] = LIN[R0] * f; col[v * 3 + 1] = LIN[G0] * f; col[v * 3 + 2] = LIN[B0] * f;
      }
      geo.attributes.color.needsUpdate = true;
    };
    let wat = null; const segL = [];
    const set = (g2, so = {}) => {
      if (g2) { if (g2.w !== w || g2.h !== h) throw new Error("G.terrain.set: Grid-ийн хэмжээ өөр"); gr = g2; }
      if (so.rebase) zref = gstats(gr).min; const A = gr.a; let bad = 0;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const v = j * nx + i, z = A[cj(j) * w + ci(i)], ok = z === z; vv[v] = ok ? 1 : 0; if (!ok) bad++; pos[v * 3 + 1] = ok ? yOf(z) : PL; }
      if (bad !== nanK) { nanK = bad; let n = 0;
        for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; if (vv[a] && vv[b] && vv[c]) { idx[n++] = a; idx[n++] = c; idx[n++] = b;
          } if (vv[b] && vv[c] && vv[d]) { idx[n++] = b; idx[n++] = c; idx[n++] = d; } }
        geo.index.needsUpdate = true; geo.setDrawRange(0, n); }
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); hsInto(gr, hs, 315, 45, hx); paint(); skirt();
      if (wat) { wat.visible = sea != null; wat.position.y = yOf(sea ?? 0); }
    };
    const loc = (i, j, lift = 0) => _p.set(-W / 2 + W * i / Math.max(1, w - 1), yOf(bil(gr, i, j)) + lift, -D / 2 + D * j / Math.max(1, h - 1));
    const T0 = { g: g0, mesh, W, D, sH, vS, yOf, grid: () => gr, set,
      recolor(c) { if (c !== undefined) cm = c; paint(); },
      shade(b) { shade = !!b; paint(); },
      sea(v) { sea = v == null ? null : +v; if (sea != null && !wat) { wat = G.water(W, D, yOf(sea), { parent: g0, opacity: 0.68 }); } set(); },
      overlay(cv) { if (cv) { if (ovCv !== cv) { ovTex?.dispose(); ovTex = ctex(cv); ovCv = cv; } else ovTex.needsUpdate = true; mat.map = ovTex; } else { mat.map = null; ovTex?.dispose(); ovTex = null; ovCv = null;
        } mat.needsUpdate = true; paint(); },
      c2w: (i, j, lift = 0) => (g0.updateWorldMatrix(true, false), g0.localToWorld(loc(i, j, lift).clone())),
      zAt: (i, j) => (g0.updateWorldMatrix(true, false), g0.localToWorld(loc(i, j).clone()).y),
      w2c(v) { g0.updateWorldMatrix(true, false); const p = g0.worldToLocal(V3(v, _a).clone()), i = (p.x + W / 2) / W * (w - 1), j = (p.z + D / 2) / (D || 1) * (h - 1);
        return i < -0.5 || j < -0.5 || i > w - 0.5 || j > h - 0.5 ? null : [clamp(Math.round(i), 0, w - 1), clamp(Math.round(j), 0, h - 1)]; },
      hit(ray) { if (!ray) return null; const rc = new T.Raycaster(); rc.ray.copy(ray); const q = rc.intersectObject(mesh)[0]; return q ? T0.w2c(q.point) : null; },
      mark(i, j, color = "#ef4444", s = 1) { const m = new T.Group(), st = new T.Mesh(K.rodGeo(), X.mat("#334155")), hd = new T.Mesh(K.ballGeo(), X.mat(color, { e: color, ei: 0.25 })), hh = size * 0.045 * s;
        st.scale.set(size * 0.0035 * s, hh, size * 0.0035 * s); hd.scale.setScalar(size * 0.013 * s); hd.position.y = hh; m.add(st, hd); m.head = hd; m.stem = st; g0.add(m); m.position.copy(loc(i, j)); return m; },
      place(m, i, j) { m.position.copy(loc(i, j)); return m; },
      line(pts, color = "#facc15", lo = {}) { const n = Math.max(2, lo.max || pts.length), tr = K.trace(n, color, lo.r ?? size * 0.0035, { parent: g0, glow: lo.glow });
        const L = { mesh: tr.mesh, color: tr.color, set(P) { tr.set(P.slice(0, n + 1).map(([i, j]) => loc(i, j, lo.lift ?? size * 0.004).clone())); } }; L.set(pts); return L; },
      segs(lines, color = "#1f2937", lo = {}) { const m = new T.LineSegments(own(new T.BufferGeometry()), own(new T.LineBasicMaterial({ color: colv(color), transparent: lo.op != null, opacity: lo.op ?? 1 })));
        m.renderOrder = 3; g0.add(m); segL.push(m);
        const S = { mesh: m, set(ls) { const a = []; for (const ln of ls) for (let q = 1; q < ln.length; q++) { const p0 = loc(ln[q - 1][0], ln[q - 1][1], lo.lift ?? size * 0.002); a.push(p0.x, p0.y, p0.z);
          const p1 = loc(ln[q][0], ln[q][1], lo.lift ?? size * 0.002); a.push(p1.x, p1.y, p1.z); }
          m.geometry.dispose(); m.geometry = new T.BufferGeometry(); m.geometry.setAttribute("position", new T.Float32BufferAttribute(a, 3)); } }; S.set(lines); return S; },
      dispose() { root.remove(g0); geo.dispose(); segL.forEach((q) => q.geometry.dispose()); sk?.sg.dispose(); ovTex?.dispose(); sk?.tex.dispose(); },
    };
    if (o.pick) X.tag(mesh, o.tag || "Газрын гадарга — дарж цэг сонгоно", () => { const c = T0.hit(G.ray()); if (c) o.pick(c[0], c[1]); });
    else if (o.tag !== false) X.tag(mesh, o.tag || "Газрын гадаргын загвар");
    if (sea != null) wat = G.water(W, D, yOf(sea), { parent: g0, opacity: 0.68 });
    set(); return T0;
  };

  /* ---------- ус ---------- */
  G.water = (w, d, y = 0, o = {}) => {
    const sx = clamp(Math.round(w * 3), 2, 48), sz = clamp(Math.round(d * 3), 2, 48), geo = own(new T.PlaneGeometry(w, d, sx, sz)); geo.rotateX(-Math.PI / 2);
    const mesh = new T.Mesh(geo, K.own(o.color || "#2b6cb0", { r: 0.12, m: 0.1, op: o.opacity ?? 0.75 })); mesh.position.set(o.at?.[0] || 0, y, o.at?.[2] || 0); mesh.renderOrder = 2; (o.parent || root).add(mesh);
    const P = geo.attributes.position, X0 = Float32Array.from(P.array), amp = o.amp ?? 0.012; let ac = 0;
    upd.push((dt, t) => { if (!mesh.visible || !amp || (ac += dt) < 1 / 24) return; ac = 0; for (let k = 0; k < P.count;
      k++) P.array[k * 3 + 1] = amp * 0.5 * (Math.sin(X0[k * 3] * 2.1 + t * 1.3) + Math.sin(X0[k * 3 + 2] * 2.7 - t * 1.1));
      P.needsUpdate = true; geo.computeVertexNormals(); });
    return mesh;
  };

  /* ---------- бөмбөрцөг ---------- */
  G.globe = (o = {}) => {
    const r = o.r || 3, g = new T.Group(), tilt = new T.Group(), spin = new T.Group(), W = low ? 1024 : 2048, H = W / 2, cv = cnv(W, H), ctx = cv.getContext("2d"), tex = ctex(cv, false);
    g.position.set(...(o.at || [0, r + 0.8, 0])); g.add(tilt); tilt.add(spin); root.add(g); tex.anisotropy = 8;
    let ncv = null, ntex = null; if (o.night) { ncv = cnv(W / 2, H / 2); ntex = ctex(ncv, false); }
    const U = { map: { value: tex }, nmap: { value: ntex || tex }, sun: { value: new T.Vector3(1, 0.3, 0.6).normalize() }, useSun: { value: 0 }, useNight: { value: ncv ? 1 : 0 }, amb: { value: o.amb ?? 0.07 } };
    const mesh = new T.Mesh(own(new T.SphereGeometry(r, low ? 64 : 96, low ? 40 : 64)), own(new T.ShaderMaterial({ uniforms: U, vertexShader: GLV, fragmentShader: GLF }))); spin.add(mesh);
    X.tag(mesh, o.tag || "Дэлхийн бөмбөрцөг");
    const gridP = (c) => { const lw = W / 2048, X0 = (lo) => (lo + 180) / 360 * W, Y0 = (la) => (90 - la) / 180 * H; c.save(); c.strokeStyle = "rgba(255,255,255,.32)"; c.lineWidth = 1.6 * lw;
      for (let lo = -180; lo <= 180; lo += 15) { c.beginPath(); c.moveTo(X0(lo), 0); c.lineTo(X0(lo), H); c.stroke(); } for (let la = -75; la <= 75; la += 15) { c.beginPath(); c.moveTo(0, Y0(la)); c.lineTo(W, Y0(la));
        c.stroke(); }
      c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 3 * lw; c.beginPath(); c.moveTo(0, Y0(0)); c.lineTo(W, Y0(0)); c.moveTo(X0(0), 0); c.lineTo(X0(0), H); c.stroke();
      c.setLineDash([14 * lw, 10 * lw]); c.strokeStyle = "rgba(253,224,71,.8)"; c.lineWidth = 2.4 * lw; for (const la of [23.44, -23.44, 66.56, -66.56]) { c.beginPath(); c.moveTo(0, Y0(la)); c.lineTo(W, Y0(la));
        c.stroke(); } c.restore(); };
    const repaint = (p) => { if (p) o.paint = p; ctx.fillStyle = "#1d4f8f"; ctx.fillRect(0, 0, W, H); try { o.paint?.(ctx, W, H); } catch (e) { console.error(e); } if (o.grid !== false) gridP(ctx);
      tex.needsUpdate = true;
      if (ncv) { const c = ncv.getContext("2d"); c.fillStyle = "#01030a"; c.fillRect(0, 0, W / 2, H / 2); if (typeof o.night === "function") o.night(c, W / 2, H / 2); else { c.globalAlpha = 0.1; c.drawImage(cv, 0, 0,
        W / 2, H / 2); c.globalAlpha = 1; } ntex.needsUpdate = true; } };
    const ll = (lat, lon, rr = 1.002) => { const f = lat * D2R, l = lon * D2R, R0 = r * rr; return new T.Vector3(R0 * Math.cos(f) * Math.cos(l), R0 * Math.sin(f), -R0 * Math.cos(f) * Math.sin(l)); };
    const axis = new T.Mesh(K.rodGeo(), X.mat("#94a3b8", { m: 0.6, r: 0.3 })); axis.scale.set(r * 0.012, r * 2.5, r * 0.012); axis.position.y = -r * 1.25; tilt.add(axis);
    const Gb = { g, tilt, spin, mesh, axis, ctx, cv, W, H, r, ll, repaint,
      marker(lat, lon, color = "#ef4444", size) { const s = size ?? r * 0.035, m = new T.Mesh(K.ballGeo(), X.mat(color, { e: color, ei: 0.45 })); m.scale.setScalar(s); m.position.copy(ll(lat, lon, 1 + s / r * 0.4));
        spin.add(m); return m; },
      arc(a, b, color = "#facc15", hgt = 0.12) { const tr = K.trace(48, color, r * 0.009, { parent: spin }); const A = { mesh: tr.mesh, color: tr.color, set(p, q, hh = hgt) { tr.set(gcPath(p, q, 49).map(([lo, la],
        s) => ll(la, lo, 1.004 + hh * Math.sin(Math.PI * s / 48)))); } };
        A.set(a, b); return A; },
      setTilt(deg) { tilt.rotation.z = -fin(+deg) * D2R; },
      setSun(v) { if (v) { V3(v, U.sun.value).normalize(); U.useSun.value = 1; } else U.useSun.value = 0; },
      dispose() { root.remove(g); tex.dispose(); ntex?.dispose(); mesh.geometry.dispose(); mesh.material.dispose(); },
    };
    Gb.setTilt(o.tilt ?? 23.44); if (o.sun) Gb.setSun(o.sun); repaint(); return Gb;
  };

  /* ---------- геологийн блок диаграмм ---------- */
  const LAY0 = [{ h: 0.9, color: "#8b8178", name: "Гранит суурь", pat: "granite" }, { h: 0.55, color: "#c9a26b", name: "Элсэн чулуу", pat: "sand" }, { h: 0.4, color: "#6b6f74", name: "Занар", pat: "shale" },
    { h: 0.6, color: "#d8d2c2", name: "Шохойн чулуу", pat: "lime" }, { h: 0.35, color: "#a0522d", name: "Улаан элсэн чулуу", pat: "sand" }];
  G.block = (o = {}) => {
    const g = new T.Group(); g.position.set(...(o.at || [0, 0, 0])); root.add(g); let cfg = {}, parts = [], labs = [], fl = null, LS = 0;
    const rgb = (c) => toRGB(c), hsh = (i, j) => { let x = Math.imul(i, 374761393) + Math.imul(j, 668265263); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
    const geom = () => {
      const Ls = cfg.layers?.length ? cfg.layers : LAY0, cum = [0]; Ls.forEach((q) => cum.push(cum[cum.length - 1] + Math.max(0.02, +q.h || 0.3))); const H = cum[cum.length - 1];
      const dip = Math.tan(clamp(fin(+cfg.dip), -80, 80) * D2R), sa = fin(+cfg.strike) * D2R, ca = Math.cos(sa), sn = Math.sin(sa), fo = cfg.fold, fa = cfg.fault;
      const f = (x, y, z) => {
        if (fa) { const fd = clamp(fin(+fa.dipDeg, 60), 5, 90) * D2R, xp = fin(+fa.x) + (H - y) / Math.tan(fd); if (x > xp) { const th = fin(+fa.throw, 0.6), hv = th / Math.tan(fd);
          if (fa.type === "reverse") { x += hv; y -= th; } else if (fa.type === "strike") z -= th; else { x -= hv; y += th; } } }
        const u = x * ca + z * sn; let s = y + u * dip; if (fo && fo.amp) s -= fo.amp * Math.cos(TAU * u / (fo.wl || 4)); LS = s;
        let k = 0; while (k < Ls.length - 1 && s >= cum[k + 1]) k++; return k;
      };
      return { Ls, cum, H, f };
    };
    const face = (Q, c, U0, V0, fw, fh, surf) => {
      const U = new T.Vector3(...U0), V = new T.Vector3(...V0), N = new T.Vector3().crossVectors(U, V), ppu = Math.min(64, (low ? 256 : 512) / Math.max(fw, fh)), pw = Math.max(8, Math.round(fw * ppu)), ph = Math.max(8,
        Math.round(fh * ppu));
      const cv = cnv(pw, ph), cx = cv.getContext("2d"), im = cx.createImageData(pw, ph), D0 = im.data, C = Q.Ls.map((q) => rgb(q.color)), prev = new Int16Array(pw).fill(-1);
      const fa = cfg.fault, fd = fa ? clamp(fin(+fa.dipDeg, 60), 5, 90) * D2R : 1, hwOf = (x, y) => (fa && x > fin(+fa.x) + (Q.H - y) / Math.tan(fd) ? 1 : 0), ph0 = new Int8Array(pw).fill(-1); let clip = false, lh = 0;
      for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
        const a = (x + 0.5) / pw - 0.5, b = 0.5 - (y + 0.5) / ph, px = c[0] + U.x * a * fw + V.x * b * fh, py = c[1] + U.y * a * fw + V.y * b * fh, pz = c[2] + U.z * a * fw + V.z * b * fh, k = Q.f(px, py, pz), s = LS,
          q = (y * pw + x) * 4;
        const pat = Q.Ls[k].pat, along = a * fw, hz = hsh(x + Q.Ls.length * 977, y + k * 131); let m = 0.94 + 0.12 * hz;
        if (pat === "sand" && hz > 0.9) m *= 0.72; else if (pat === "shale" && (s / 0.06 % 1 + 1) % 1 < 0.25) m *= 0.88; else if (pat === "granite") m *= hz > 0.85 ? 1.25 : hz < 0.12 ? 0.7 : 1;
        else if (pat === "lime") { const r0 = Math.floor(s / 0.18), fy = (s / 0.18 % 1 + 1) % 1, fx = ((along + r0 * 0.15) / 0.3 % 1 + 1) % 1; if (fy < 0.07 || fx < 0.035) m *= 0.7; }
        else if (pat === "coal") m *= 0.85;
        if (prev[x] >= 0 && prev[x] !== k) m *= 0.45; prev[x] = k;
        const hw = hwOf(px, py); if (fa && ((x > 0 && hw !== lh) || (ph0[x] >= 0 && hw !== ph0[x]))) m *= 0.22; ph0[x] = hw; lh = hw;
        D0[q] = clamp(C[k][0] * m, 0, 255); D0[q + 1] = clamp(C[k][1] * m, 0, 255); D0[q + 2] = clamp(C[k][2] * m, 0, 255); D0[q + 3] = 255;
        if (surf && py > surf(px, pz)) { D0[q + 3] = 0; clip = true; }
      }
      cx.putImageData(im, 0, 0);
      const mt = K.own("#ffffff", { r: 0.88 }); mt.map = ctex(cv); if (clip) { mt.transparent = false; mt.alphaTest = 0.5; mt.side = T.DoubleSide; }
      const m = new T.Mesh(own(new T.PlaneGeometry(fw, fh)), mt); m.quaternion.setFromRotationMatrix(_m.makeBasis(U, V, N)); m.position.set(...c); m.castShadow = m.receiveShadow = true; g.add(m); parts.push(m);
    };
    const build = () => {
      parts.forEach((m) => { g.remove(m); m.geometry.dispose(); m.material.map?.dispose(); }); parts = []; if (fl) { g.remove(fl); fl = null; }
      const Q = geom(), w = cfg.w ?? 8, d = cfg.d ?? 5, H = Q.H, top = cfg.top, cut = cfg.cut !== false && !top, yc = H * 0.45;
      let surf = null;
      if (top) { const st = gstats(top), tr = Math.min(H * 0.4, 1.2), nxx = Math.min(top.w, low ? 64 : 128), nzz = Math.max(2, Math.round(nxx * d / w)), geo = own(new T.PlaneGeometry(w, d, nxx - 1, nzz - 1));
        geo.rotateX(-Math.PI / 2);
        surf = (x, z) => H - tr + (gsample(top, x / w + 0.5, z / d + 0.5) - st.min) / ((st.max - st.min) || 1) * tr;
        const P = geo.attributes.position, cl = new Float32Array(P.count * 3);
        for (let k = 0; k < P.count; k++) { const x = P.getX(k), z = P.getZ(k), y = surf(x, z); P.setY(k, y); const c0 = rgb(Q.Ls[Q.f(x, y - 1e-4, z)].color); cl[k * 3] = LIN[c0[0]]; cl[k * 3 + 1] = LIN[c0[1]];
          cl[k * 3 + 2] = LIN[c0[2]]; }
        geo.setAttribute("color", new T.BufferAttribute(cl, 3)); geo.computeVertexNormals(); const mt = K.own("#ffffff", { r: 0.9 }); mt.vertexColors = true; const m = new T.Mesh(geo, mt);
          m.castShadow = m.receiveShadow = true; g.add(m); parts.push(m); }
      else if (cut) { face(Q, [0, H, -d / 4], [1, 0, 0], [0, 0, -1], w, d / 2); face(Q, [-w / 4, H, d / 4], [1, 0, 0], [0, 0, -1], w / 2, d / 2); face(Q, [w / 4, yc, d / 4], [1, 0, 0], [0, 0, -1], w / 2, d / 2);
        face(Q, [0, (yc + H) / 2, d / 4], [0, 0, -1], [0, 1, 0], d / 2, H - yc); face(Q, [w / 4, (yc + H) / 2, 0], [1, 0, 0], [0, 1, 0], w / 2, H - yc);
        face(Q, [-w / 4, H / 2, d / 2], [1, 0, 0], [0, 1, 0], w / 2, H); face(Q, [w / 4, yc / 2, d / 2], [1, 0, 0], [0, 1, 0], w / 2, yc);
        face(Q, [w / 2, H / 2, -d / 4], [0, 0, -1], [0, 1, 0], d / 2, H); face(Q, [w / 2, yc / 2, d / 4], [0, 0, -1], [0, 1, 0], d / 2, yc); }
      else face(Q, [0, H, 0], [1, 0, 0], [0, 0, -1], w, d);
      if (!cut) { face(Q, [0, H / 2, d / 2], [1, 0, 0], [0, 1, 0], w, H, surf); face(Q, [w / 2, H / 2, 0], [0, 0, -1], [0, 1, 0], d, H, surf); }
      face(Q, [-w / 2, H / 2, 0], [0, 0, 1], [0, 1, 0], d, H, surf); face(Q, [0, H / 2, -d / 2], [-1, 0, 0], [0, 1, 0], w, H, surf);
      B.H = H; B.w = w; B.d = d; B.lay = Q.f; labs.forEach((l) => B.label(l.k, l.t, true));
    };
    const B = { g, H: 0,
      set(o2) { cfg = Object.assign(cfg, o2 || {}); build(); return B; },
      label(k, t, re) {
        let L = labs.find((l) => l.k === k); if (!L) { L = { k, t, m: null }; labs.push(L); } if (L.m && (!re || L.t !== t)) { g.remove(L.m); L.m = null; } L.t = t;
        const w = B.w, d = B.d, ys = []; for (let s = 0; s <= 200; s++) { const y = B.H * s / 200; if (B.lay(w / 2 - 0.01, y, d / 2 - 0.01) === k) ys.push(y); } if (!ys.length) return null;
        if (!L.m) L.m = K.text(t, { h: 0.26, color: "#0f172a", bg: "#ffffff" }); const tw = L.m.geometry.parameters.width; L.m.position.set(w / 2 + 0.14 + tw / 2, (ys[0] + ys[ys.length - 1]) / 2, d / 2); g.add(L.m);
          return L.m;
      },
      dispose() { parts.forEach((m) => { m.geometry.dispose(); m.material.map?.dispose(); }); root.remove(g); },
    };
    B.set(o); return B;
  };

  /* ---------- ургамал (InstancedMesh, нэг загвар = нэг draw call) ---------- */
  G.trees = (n, o = {}) => {
    const kind = TREE[o.kind] ? o.kind : o.kind === "broadleaf" ? "broad" : "conifer", sc = o.scale ?? 1, src = K.sculpt("gk-tree-" + kind, TREE[kind]), im = new T.InstancedMesh(src.geometry, src.material, n);
    im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.castShadow = im.receiveShadow = o.shadow !== false; im.frustumCulled = false; const tn = new Float32Array(n).fill(NaN), wh = new T.Color(1, 1, 1);
    const I = { g: im, count: n,
      set(i, x, y, z, s = 1, tint = 0) { _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(UP, (i * 2.399963) % TAU), _s.setScalar(s * sc)); im.setMatrixAt(i, _m); im.instanceMatrix.needsUpdate = true;
        if (tn[i] !== tint) { tn[i] = tint; const t = clamp(fin(+tint), -1, 1); wh.setRGB(1 + 0.3 * t, 1 + 0.18 * t - 0.05 * Math.abs(t), 1 - 0.25 * Math.abs(t)); im.setColorAt(i, wh);
          im.instanceColor.needsUpdate = true; } },
      hide(i) { _m.makeScale(0, 0, 0); im.setMatrixAt(i, _m); im.instanceMatrix.needsUpdate = true; } };
    for (let i = 0; i < n; i++) { I.hide(i); im.setColorAt(i, wh); } tn.fill(0); (o.parent || root).add(im); return I;
  };
  /* ---------- бөөмс (Points) ---------- */
  let dot = null;
  G.parts = (n, o = {}) => {
    if (!dot) { const c = cnv(64, 64), x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 31); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.6, "rgba(255,255,255,.85)");
      gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); dot = ctex(c); }
    const geo = own(new T.BufferGeometry()), P = new Float32Array(n * 3), C = new Float32Array(n * 3), c0 = colv(o.color || "#38bdf8");
    for (let i = 0; i < n; i++) { P[i * 3 + 1] = -1e4; C[i * 3] = c0.r; C[i * 3 + 1] = c0.g; C[i * 3 + 2] = c0.b; }
    geo.setAttribute("position", new T.BufferAttribute(P, 3).setUsage(T.DynamicDrawUsage)); geo.setAttribute("color", new T.BufferAttribute(C, 3).setUsage(T.DynamicDrawUsage));
    const m = own(new T.PointsMaterial({ size: o.size ?? 0.05, map: dot, vertexColors: true, transparent: true, depthWrite: false, alphaTest: 0.02, blending: o.add ? T.AdditiveBlending : T.NormalBlending }));
    m.color.copy(colv("#ffffff")); const pts = new T.Points(geo, m); pts.frustumCulled = false; (o.parent || root).add(pts);
    return { g: pts, n,
      set(i, x, y, z) { P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; },
      col(i, hex) { const c = colv(hex); C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; },
      hide(i) { P[i * 3 + 1] = -1e4; },
      flush() { geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; } };
  };
  /* ---------- газрын зургийн самбар (канвас текстур, ≤ 10 Гц) ---------- */
  G.board = (cw = 1024, ch = 640, o = {}) => {
    const w = o.w || 12, h = w * ch / cw, tl = o.tilt ?? -1.15, g = new T.Group(), pv = new T.Group(); g.position.set(...(o.at || [0, 0, 2.9])); g.add(pv); pv.position.y = 0.06; pv.rotation.x = tl; root.add(g);
    const cv = cnv(cw, ch), ctx = cv.getContext("2d"), tex = ctex(cv); ctx.fillStyle = "#f8fafc"; ctx.fillRect(0, 0, cw, ch);
    const mesh = new T.Mesh(own(new T.PlaneGeometry(w, h)), own(new T.MeshBasicMaterial({ map: tex, toneMapped: false }))); mesh.position.y = h / 2; pv.add(mesh); mesh.userData.zoom = cv;
    X.tag(mesh, (o.title || "Газрын зураг") + " — дарж томоор харах");
    if (o.frame !== false) { pv.add(K.sculpt(`gk-bf|${w}|${h}`, (s) => s.rbox(w + 0.3, h + 0.3, 0.08, 0.04, 0, -0.15, -0.05, "#3f3a36")));
      const yt = 0.06 + Math.cos(tl) * h, zt = Math.sin(tl) * h; if (yt > 0.4) for (const k of [-1, 1]) { const r = K.rod(0.05, "#57534e"); K.seg(r, [k * w * 0.4, 0, zt - 0.05], [k * w * 0.4, yt - 0.1, zt - 0.05]);
        g.add(r); } }
    let dt0 = true, ac = 1; upd.push((dt) => { ac += dt; if (dt0 && ac >= 0.1) { ac = 0; dt0 = false; tex.needsUpdate = true; } });
    return { g, mesh, cv, ctx, cw, ch, w, h, dirty() { dt0 = true; }, dispose() { root.remove(g); tex.dispose(); } };
  };
  /* ---------- хот ---------- */
  G.city = (lots, o = {}) => {
    const n = lots.length, g = new T.Group(), body = new T.InstancedMesh(K.boxGeo(), K.own("#ffffff", { r: 0.72 }), Math.max(1, n)), roof = new T.InstancedMesh(K.boxGeo(), K.own("#ffffff", { r: 0.9 }), Math.max(1, n));
    body.castShadow = body.receiveShadow = roof.receiveShadow = true; g.add(body, roof); (o.parent || root).add(g); const L0 = lots.map((q) => Object.assign({}, q));
    const put = (i) => { const q = L0[i], hh = Math.max(0.01, fin(+q.h, 0.5)); _m.compose(_p.set(q.x, 0, q.z), _q.identity(), _s.set(q.w || 0.4, hh, q.d || 0.4)); body.setMatrixAt(i, _m);
      _m.compose(_p.set(q.x, hh, q.z), _q, _s.set((q.w || 0.4) * 0.9, Math.min(0.05, hh * 0.2), (q.d || 0.4) * 0.9)); roof.setMatrixAt(i, _m); const c = q.c || "#cbd5e1";
      body.setColorAt(i, colv(c)); roof.setColorAt(i, colv(KIT.mixc(c, "#334155", 0.45))); body.instanceMatrix.needsUpdate = roof.instanceMatrix.needsUpdate = true;
        body.instanceColor.needsUpdate = roof.instanceColor.needsUpdate = true; };
    for (let i = 0; i < n; i++) put(i);
    return { g, count: n, set(i, q) { if (!L0[i]) return; Object.assign(L0[i], q); put(i); } };
  };
  /* ---------- үүл, тэнгэр, сум ---------- */
  G.cloud = (n = 6, o = {}) => {
    const at = o.at || [0, 0, 0], sp = o.spread ?? 8, y0 = o.y ?? 5, R = rx(hash(n, "cloud")), PF = 5, im = new T.InstancedMesh(K.ballGeo(), K.own("#ffffff", { r: 1, op: 0.94 }), n * PF);
    im.frustumCulled = false; im.castShadow = false; (o.parent || root).add(im); const C = [], off = Array.from({ length: n * PF }, () => [(R() - 0.5) * 1.6, R() * 0.35, (R() - 0.5) * 0.7, 0.35 + 0.35 * R()]);
    const I = { g: im, count: n,
      set(i, x, y, z, s = 1) { C[i] = [x, y, z, s]; for (let k = 0; k < PF; k++) { const f = off[i * PF + k]; _m.compose(_p.set(x + f[0] * s, y + f[1] * s, z + f[2] * s), _q.identity(), _s.set(f[3] * s * 1.3,
        f[3] * s * 0.8, f[3] * s)); im.setMatrixAt(i * PF + k, _m); } im.instanceMatrix.needsUpdate = true; },
      hide(i) { _m.makeScale(0, 0, 0); for (let k = 0; k < PF; k++) im.setMatrixAt(i * PF + k, _m); im.instanceMatrix.needsUpdate = true; },
      drift(dt, vx = 0.3) { for (let i = 0; i < n; i++) { const c = C[i]; if (!c) continue; let x = c[0] + vx * dt; if (x > at[0] + sp) x -= 2 * sp; if (x < at[0] - sp) x += 2 * sp; I.set(i, x, c[1], c[2], c[3]); } } };
    for (let i = 0; i < n; i++) I.set(i, at[0] + (R() - 0.5) * sp * 2, at[1] + y0 + R() * 0.6, at[2] + (R() - 0.5) * sp, 0.7 + 0.6 * R());
    return I;
  };
  G.sky = (color = "#8ec5f2", o = {}) => {
    const cv = cnv(4, 256), c = cv.getContext("2d"), gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, KIT.mixc(color, "#1e3a8a", 0.35)); gr.addColorStop(0.48, KIT.mixc(color, "#ffffff", 0.55));
    gr.addColorStop(0.52, o.gnd || "#c9cfb8"); gr.addColorStop(1, o.gnd || "#c9cfb8"); c.fillStyle = gr; c.fillRect(0, 0, 4, 256);
    const m = new T.Mesh(own(new T.SphereGeometry(o.r || 95, 32, 16)), own(new T.MeshBasicMaterial({ map: ctex(cv), side: T.BackSide, depthWrite: false, fog: false, toneMapped: false }))); m.renderOrder = -10;
      root.add(m); return m;
  };
  G.arrow = (from, to, color = "#ef4444", r = 0.05) => {
    const g = new T.Group(), sh = new T.Mesh(K.rodGeo(), X.mat(color)), hd = new T.Mesh(K.geo("gk-cone", () => new T.ConeGeometry(1, 1, 16).translate(0, 0.5, 0)), X.mat(color)); g.add(sh, hd); root.add(g);
    const a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3();
    const set = (f, t) => { V3(f, a); V3(t, b); d.subVectors(b, a); const Lq = d.length(); g.visible = Lq > 1e-6; if (!g.visible) return; d.divideScalar(Lq); const hl = Math.min(Lq * 0.4, r * 5);
      sh.position.copy(a); sh.quaternion.setFromUnitVectors(UP, d); sh.scale.set(r, Math.max(1e-4, Lq - hl), r); hd.position.copy(a).addScaledVector(d, Lq - hl); hd.quaternion.copy(sh.quaternion); hd.scale.set(r * 2.4,
        hl, r * 2.4); };
    set(from, to); return { g, set };
  };
  G.dispose = () => { OFF.splice(0).forEach((f) => f()); upd.length = 0; OWN.splice(0).forEach((q) => q.dispose?.()); };
  return G;
}

/* ======================= В. 2D газрын зураг (канвас; X шаардахгүй) ======================= */
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const OFFC = {};
const offc = (w, h, slot) => { const k = slot + "|" + w + "x" + h; let c = OFFC[k]; if (!c) { c = OFFC[k] = document.createElement("canvas"); c.width = w; c.height = h; c._x = c.getContext("2d");
  c._im = c._x.createImageData(w, h); } return c; };
// rasterize — Grid → далд канвас (w × h, нэг нүд = нэг px; NaN тунгалаг); slot-оор канвасыг дахин ашиглана
function rasterize(g, cm = "elev", o = {}) {
  const { w, h, a } = g, cv = offc(w, h, o.slot || "r"), D = cv._im.data, fn = typeof cm === "function" ? cm : null, nm = fn ? null : CM[cm] ? cm : "viridis", L0 = fn ? null : lut(nm), [d0, d1] = cmDom(nm);
  const st = o.min == null || o.max == null ? gstats(g) : null, lo = o.min ?? st.min, hi = o.max ?? st.max, br = o.classes, al = Math.round(clamp(o.alpha ?? 1, 0, 1) * 255), s0 = o.sea ?? 0;
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
    const v = a[k], q = k * 4; if (v !== v) { D[q + 3] = 0; continue; }
    if (fn) { const c = fn(v, i, j); if (!c) { D[q + 3] = 0; continue; } D[q] = c[0]; D[q + 1] = c[1]; D[q + 2] = c[2]; D[q + 3] = c[3] ?? al; continue; }
    let u;
    if (br) { const c = classOf(v, br); u = c < 0 ? (v < br[0] ? 0 : 1) : (c + 0.5) / (br.length - 1); }
    else if (nm === "topo") u = ((v < s0 ? -(s0 - v) / ((s0 - lo) || 1) : (v - s0) / ((hi - s0) || 1)) + 1) / 2;
    else if (d0 < 0 && o.min == null) u = (v - d0) / (d1 - d0);
    else u = (v - lo) / ((hi - lo) || 1);
    const p = Math.round(clamp(u, 0, 1) * 255) * 3; D[q] = L0[p]; D[q + 1] = L0[p + 1]; D[q + 2] = L0[p + 2]; D[q + 3] = al;
  }
  cv._x.putImageData(cv._im, 0, 0); return cv;
}
function drawGrid(c, g, cm, x, y, w, h, o = {}) {
  const cv = rasterize(g, cm, o); c.save(); c.imageSmoothingEnabled = o.smooth ?? !(o.classes || typeof cm === "function"); c.drawImage(cv, x, y, w, h); c.restore();
}
function legendBar(c, cm, min, max, x, y, w, h, unit = "", o = {}) {
  const hor = w >= h, n = 64, fn = typeof cm === "function", [d0, d1] = fn ? [0, 1] : cmDom(cm), fs = o.s || Math.max(11, Math.min(18, (hor ? h : w) * 0.9)), ink = o.color || "#334155";
  c.save();
  for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, col = fn ? cm(lerp(min, max, t)) : cmap(cm, d0 + (d1 - d0) * t); c.fillStyle = r2h(col);
    if (hor) c.fillRect(x + w * k / n, y, w / n + 0.8, h); else c.fillRect(x, y + h - h * (k + 1) / n, w, h / n + 0.8); }
  c.strokeStyle = "#475569"; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); c.fillStyle = ink; c.font = FNT(fs, 600);
  const tk = max > min ? ticks(min, max, Math.max(2, Math.round((hor ? w : h) / (fs * 5)))) : [min];
  const st = tk.length > 1 ? Math.abs(tk[1] - tk[0]) : Math.abs(min) || 1, dg = st >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(st) - 1e-9));
  const nf = (v) => { const r = (Math.abs(v) < st * 1e-6 ? 0 : v).toFixed(dg); return r.replace("-", "\u2212"); };
  for (const v of tk) { const t = max > min ? (v - min) / (max - min) : 0.5; if (hor) { const px = x + t * w; c.fillRect(px, y + h, 1, 4); c.textAlign = "center"; c.textBaseline = "top"; const sv = nf(v),
    hw = c.measureText(sv).width / 2; c.fillText(sv, clamp(px, x + hw, x + w - hw), y + h + 5); }
    else { const py = y + h - t * h; c.fillRect(x + w, py, 4, 1); c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(nf(v), x + w + 7, py); } }
  if (unit) { c.textAlign = hor ? "right" : "left"; c.textBaseline = hor ? "bottom" : "bottom"; c.fillText(unit, hor ? x + w : x, hor ? y - 3 : y - 4); }
  c.restore();
}
function textFit(c, s, maxW) { s = String(s ?? ""); if (c.measureText(s).width <= maxW) return s; while (s.length > 1 && c.measureText(s + "…").width > maxW) s = s.slice(0, -1); return s + "…"; }
const niceKm = (v) => { const m = 10 ** Math.floor(Math.log10(Math.max(v, 1e-6))), r = v / m; return (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * m; };
const RCACHE = new WeakMap();
// map2d — bbox (+ proj) мужийг [x, y, w, h] тэгш өнцөгтөд багтаана (проекцгүй бол тэгш өнцөгт тор, өргөргийн cos засвартай); бүх зураг тэгш өнцөгтөөр clip хийгдэнэ
function map2d(c, o = {}) {
  const X0 = o.x ?? 0, Y0 = o.y ?? 0, W = o.w ?? c.canvas.width, H = o.h ?? c.canvas.height, pad = o.pad ?? 6, p = o.proj || null, bb = o.bbox || (p ? null : [-180, -90, 180, 90]);
  const kx = bb && !p ? Math.cos(clamp((bb[1] + bb[3]) / 2, -80, 80) * D2R) : 1, F = p ? (lo, la) => p.fwd(lo, la) : (lo, la) => [lo * kx, la];
  let ex = [Infinity, Infinity, -Infinity, -Infinity]; const add = (r) => { if (!r) return; ex[0] = Math.min(ex[0], r[0]); ex[1] = Math.min(ex[1], r[1]); ex[2] = Math.max(ex[2], r[0]); ex[3] = Math.max(ex[3], r[1]); };
  if (bb) { for (let a = 0; a <= 24; a++) for (let b = 0; b <= 24; b++) add(F(lerp(bb[0], bb[2], a / 24), lerp(bb[1], bb[3], b / 24))); }
  else for (let lo = -180; lo <= 180; lo += 3) for (let la = -90; la <= 90; la += 3) add(F(Math.min(lo, 179.999), la));
  if (!(ex[2] > ex[0])) ex = [ex[0] - 1 || -1, ex[1], (ex[0] || 0) + 1, ex[3]]; if (!(ex[3] > ex[1])) { ex[1] = (ex[1] || 0) - 1; ex[3] = ex[1] + 2; }
  const s = Math.min((W - 2 * pad) / (ex[2] - ex[0]), (H - 2 * pad) / (ex[3] - ex[1])), ox = X0 + (W - (ex[2] - ex[0]) * s) / 2, oy = Y0 + (H - (ex[3] - ex[1]) * s) / 2;
  const xy = (lo, la) => { const r = F(lo, la); return r ? [ox + (r[0] - ex[0]) * s, oy + (ex[3] - r[1]) * s] : null; };
  const ll = (px, py) => { const x = ex[0] + (px - ox) / s, y = ex[3] - (py - oy) / s; return p ? p.inv(x, y) : Math.abs(y) <= 90 ? [x / kx, y] : null; };
  const clip = (f) => { c.save(); c.beginPath(); c.rect(X0, Y0, W, H); c.clip(); try { f(); } catch (e) { console.error(e); } c.restore(); };
  const path = (pts, close) => { let pen = false, pr = null, st = null; for (const q of pts) { const r = q ? xy(q[0], q[1]) : null;
    if (!r || (pr && Math.abs(r[0] - pr[0]) > W * 0.45)) { if (close && pen) c.closePath(); pen = false; pr = r; if (!r) continue; }
    if (pen) c.lineTo(r[0], r[1]); else { c.moveTo(r[0], r[1]); pen = true; st = r; } pr = r; } if (close && pen && st) c.closePath(); };
  const rings = (pts) => (pts.length && Array.isArray(pts[0]) && Array.isArray(pts[0][0]) ? pts : [pts]);
  const M = { box: [X0, Y0, W, H], bbox: bb, proj: p, s, xy, ll,
    bg(color = "#dbeafe") { clip(() => { c.fillStyle = color; if (!p) { c.fillRect(X0, Y0, W, H); return; } c.beginPath(); const e = []; for (let la = -90; la <= 90; la += 2) e.push([-179.999, la]); for (let la = 90;
      la >= -90; la -= 2) e.push([179.999, la]); path(e, true); c.fill(); }); return M; },
    poly(pts, fill, stroke, lw = 1) { if (!pts?.length) return M; clip(() => { c.beginPath(); for (const r of rings(pts)) path(r, true); if (fill) { c.fillStyle = fill; c.fill("evenodd");
      } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = "round"; c.stroke(); } }); return M; },
    line(pts, stroke = "#334155", lw = 1.5, dash) { if (!pts?.length) return M; clip(() => { c.beginPath(); path(pts, false); c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = c.lineCap = "round";
      c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }); return M; },
    pt(q, r = 3.5, fill = "#ef4444", stroke = "#ffffff") { const a = q && xy(q[0], q[1]); if (!a) return M; clip(() => { c.beginPath(); c.arc(a[0], a[1], r, 0, TAU); c.fillStyle = fill; c.fill();
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.stroke(); } }); return M; },
    text(q, str, t = {}) { const a = q && xy(q[0], q[1]); if (!a) return M; const sz = t.size || 12; clip(() => { c.font = FNT(sz, t.w ?? 700); c.textAlign = t.align || "center"; c.textBaseline = t.base || "middle";
      const x = a[0] + (t.dx || 0), y = a[1] + (t.dy || 0), s2 = t.max ? textFit(c, str, t.max) : String(str); if (t.halo !== false) { c.strokeStyle = t.halo || "rgba(255,255,255,.9)"; c.lineWidth = sz * 0.3;
        c.lineJoin = "round"; c.strokeText(s2, x, y); }
      c.fillStyle = t.color || "#0f172a"; c.fillText(s2, x, y); }); return M; },
    grat(step = 10, t = {}) { const b = bb || [-180, -90, 180, 90], lc = t.color || "rgba(71,85,105,.35)", d = Math.max(0.25, Math.min(2, (b[3] - b[1]) / 60)), lab = [];
      clip(() => { c.strokeStyle = lc; c.lineWidth = t.lw || 0.8; c.beginPath();
        for (let lo = Math.ceil(b[0] / step) * step; lo <= b[2] + 1e-9; lo += step) { const q = []; for (let la = b[1]; la <= b[3] + 1e-9; la += d) q.push([Math.min(lo, 179.999), Math.min(la, b[3])]); path(q, false);
          lab.push([lo, true]); }
        for (let la = Math.ceil(b[1] / step) * step; la <= b[3] + 1e-9; la += step) { const q = []; for (let lo = b[0]; lo <= b[2] + 1e-9; lo += d) q.push([Math.min(lo, 179.999), la]); path(q, false); lab.push([la,
          false]); }
        c.stroke();
        if (t.labels) { c.font = FNT(t.size || 10, 600); c.fillStyle = t.ink || "#475569";
          for (const [v, mer] of lab) { const a = mer ? xy(Math.min(v, 179.999), b[1]) : xy(b[0], v); if (!a) continue;
            const s2 = Math.abs(v) + "°" + (v === 0 ? "" : mer ? (v > 0 ? " з.у." : " б.у.") : v > 0 ? " х.ө." : " ө.ө.");
            c.textAlign = mer ? "center" : "left"; c.textBaseline = mer ? "bottom" : "middle"; c.fillText(s2, a[0] + (mer ? 0 : 3), a[1] - (mer ? 3 : 0)); } } }); return M; },
    scale(km) { const cx = X0 + W / 2, cy = Y0 + H / 2, a = ll(cx, cy), b = ll(cx + 50, cy); if (!a || !b) return M; const kpp = hav(a, b) / 50; if (!(kpp > 0)) return M;
      const v = km || niceKm(kpp * W * 0.22), L1 = v / kpp, x = X0 + pad + 10, y = Y0 + H - pad - 16, fs = 11;
      clip(() => { for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? "#ffffff" : "#1f2937"; c.fillRect(x + L1 * k / 4, y, L1 / 4, 5); } c.strokeStyle = "#1f2937"; c.lineWidth = 1; c.strokeRect(x, y, L1, 5);
        c.font = FNT(fs, 700); c.textBaseline = "bottom"; c.fillStyle = "#0f172a"; c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 3;
        for (const [t, s2] of [[0, "0"], [0.5, nf(v / 2)], [1, nf(v) + " км"]]) { c.textAlign = t === 0 ? "left" : t === 1 ? "right" : "center"; c.strokeText(s2, x + L1 * t, y - 2); c.fillText(s2, x + L1 * t, y - 2);
          } }); return M; },
    north() { const a = ll(X0 + W / 2, Y0 + H / 2); if (!a) return M; const p0 = xy(a[0], a[1]), p1 = xy(a[0], Math.min(89.9, a[1] + 0.5)); if (!p0 || !p1) return M; const an = Math.atan2(p1[0] - p0[0], p0[1] - p1[1]),
      x = X0 + W - pad - 18, y = Y0 + pad + 30;
      clip(() => { c.save(); c.translate(x, y); c.rotate(an); c.beginPath(); c.moveTo(0, -16); c.lineTo(8, 9); c.lineTo(0, 4); c.lineTo(-8, 9); c.closePath(); c.fillStyle = "#0f172a"; c.fill();
        c.strokeStyle = "#ffffff"; c.lineWidth = 1.2; c.stroke();
        c.font = FNT(12, 800); c.textAlign = "center"; c.textBaseline = "bottom"; c.fillStyle = "#0f172a"; c.fillText("Х", 0, -18); c.restore(); }); return M; },
    legend(items, at = "br", t = {}) { if (!items?.length) return M; const fs = t.size || 12, lh = fs * 1.5; c.font = FNT(fs, 600); const tw = Math.min(W * 0.5, Math.max(...items.map((q) => c.measureText(q.t).width),
      t.title ? c.measureText(t.title).width : 0));
      const bw = tw + 40, bh = items.length * lh + 10 + (t.title ? lh : 0), x = at[1] === "l" ? X0 + pad + 4 : X0 + W - pad - bw - 4, y = at[0] === "t" ? Y0 + pad + 4 : Y0 + H - pad - bh - 4;
      clip(() => { c.fillStyle = "rgba(255,255,255,.9)"; c.fillRect(x, y, bw, bh); c.strokeStyle = "#94a3b8"; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, bw - 1, bh - 1); let yy = y + 5 + lh / 2;
        if (t.title) { c.font = FNT(fs, 800); c.fillStyle = "#0f172a"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(textFit(c, t.title, bw - 12), x + 6, yy); yy += lh; c.font = FNT(fs, 600); }
        for (const q of items) { if (q.line) { c.strokeStyle = q.c; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 8, yy); c.lineTo(x + 28, yy); c.stroke(); } else { c.fillStyle = q.c; c.fillRect(x + 8, yy - fs * 0.45,
          20, fs * 0.9); c.strokeStyle = "rgba(15,23,42,.35)"; c.strokeRect(x + 8, yy - fs * 0.45, 20, fs * 0.9); }
          c.fillStyle = "#0f172a"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(textFit(c, q.t, tw + 2), x + 34, yy); yy += lh; } }); return M; },
    raster(g, cm = "elev", alpha = 1, t = {}) {
      const b = g.bbox || bb || [-180, -90, 180, 90], src = rasterize(g, cm, Object.assign({ alpha, slot: "m" }, t));
      if (!p) { const a = xy(b[0], b[3]), z = xy(b[2], b[1]); if (!a || !z) return M; clip(() => { c.imageSmoothingEnabled = t.smooth ?? !(t.classes || typeof cm === "function"); c.drawImage(src, a[0], a[1],
        z[0] - a[0], z[1] - a[1]); }); return M; }
      let ck = 0; for (let k = 0, sp = Math.max(1, g.a.length >> 6); k < g.a.length; k += sp) ck = (ck * 31 + (g.a[k] * 997 | 0)) | 0;
      const key = [cm, alpha, p.name, JSON.stringify(p.opt), W, H, s, ox - X0, oy - Y0, b.join(), g.w, g.h, ck, t.min, t.max, t.classes].join("|"), st = 2, pw = Math.ceil(W / st), ph = Math.ceil(H / st);
        let ent = RCACHE.get(g);
      if (!ent || ent.key !== key) { const out = ent && ent.cv.width === pw && ent.cv.height === ph ? ent.cv : Object.assign(document.createElement("canvas"), { width: pw, height: ph });
        if (!out._im) { out._x = out.getContext("2d"); out._im = out._x.createImageData(pw, ph); } const sd = src._im.data, D = out._im.data;
        for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) { const q = (y * pw + x) * 4, r = ll(X0 + (x + 0.5) * st, Y0 + (y + 0.5) * st); D[q + 3] = 0; if (!r) continue;
          const u = (r[0] - b[0]) / (b[2] - b[0]), v = (b[3] - r[1]) / (b[3] - b[1]); if (u < 0 || v < 0 || u > 1 || v > 1) continue; const k = (Math.min(g.h - 1, Math.floor(v * g.h)) * g.w + Math.min(g.w - 1,
            Math.floor(u * g.w))) * 4;
          D[q] = sd[k]; D[q + 1] = sd[k + 1]; D[q + 2] = sd[k + 2]; D[q + 3] = sd[k + 3]; }
        out._x.putImageData(out._im, 0, 0); ent = { key, cv: out }; RCACHE.set(g, ent); }
      clip(() => { c.imageSmoothingEnabled = true; c.drawImage(ent.cv, X0, Y0, pw * st, ph * st); }); return M;
    },
    choro(fs, br, cm = "viridis", t = {}) { const k = br.length - 1, [d0, d1] = Array.isArray(cm) ? [0, 1] : cmDom(cm);
      for (const f of fs || []) { const q = classOf(f.v, br), col = q < 0 ? t.nan || "#e5e7eb" : Array.isArray(cm) ? cm[q % cm.length] : cmapHex(cm, d0 + (d1 - d0) * (q + 0.5) / k); M.poly(f.poly, col,
        t.stroke ?? "#ffffff", t.lw ?? 0.8); }
      return M; },
    sym(q, v, vmax, rmax = 18, fill = "rgba(220,38,38,.55)") { const a = q && xy(q[0], q[1]); if (!a || !(vmax > 0)) return M; const r = rmax * Math.sqrt(clamp(v / vmax, 0, 4));
      clip(() => { c.beginPath(); c.arc(a[0], a[1], Math.max(0.5, r), 0, TAU); c.fillStyle = fill; c.fill(); c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 1; c.stroke(); }); return M; },
    flow(a0, b0, wd = 2, color = "#2563eb") { const A = xy(a0[0], a0[1]), B2 = xy(b0[0], b0[1]); if (!A || !B2) return M; const dx = B2[0] - A[0], dy = B2[1] - A[1], L1 = Math.hypot(dx, dy) || 1,
      cx = (A[0] + B2[0]) / 2 - dy * 0.22, cy = (A[1] + B2[1]) / 2 + dx * 0.22;
      clip(() => { c.strokeStyle = c.fillStyle = color; c.lineWidth = wd; c.lineCap = "round"; c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo(cx, cy, B2[0], B2[1]); c.stroke();
        const an = Math.atan2(B2[1] - cy, B2[0] - cx), hs = Math.max(6, wd * 2.6);
        c.beginPath(); c.moveTo(B2[0], B2[1]); c.lineTo(B2[0] - Math.cos(an - 0.45) * hs, B2[1] - Math.sin(an - 0.45) * hs); c.lineTo(B2[0] - Math.cos(an + 0.45) * hs, B2[1] - Math.sin(an + 0.45) * hs); c.closePath();
          c.fill(); }); return M; },
    frame(color = "#475569", lw = 1.5) { c.save(); c.strokeStyle = color; c.lineWidth = lw; c.strokeRect(X0 + lw / 2, Y0 + lw / 2, W - lw, H - lw); c.restore(); return M; },
  };
  return M;
}

/* ======================= Г. өөрийгөө шалгах ======================= */
function selftest() {
  const E = [], near = (n, a, b, tl) => { if (!(Math.abs(a - b) <= tl)) E.push(`${n}: ${a} ≠ ${b} (±${tl})`); }, ok = (n, c) => { if (!c) E.push(n); };
  try {
    near("hav 1°", hav([0, 0], [0, 1]), 111.195, 0.01); near("hav УБ–Бээжин", hav([106.92, 47.92], [116.4, 39.9]), 1160, 15);
    near("polyArea 1°×1°", polyArea([[0, 0], [1, 0], [1, 1], [0, 1]]), 12364, 124); ok("pip", pip([0.5, 0.5], [[0, 0], [1, 0], [1, 1], [0, 1]]) && !pip([1.5, 0.5], [[0, 0], [1, 0], [1, 1], [0, 1]]));
    near("dest/hav", hav([106.92, 47.92], dest([106.92, 47.92], 37, 500)), 500, 1e-6); near("bearing хойд", bearing([10, 10], [10, 20]), 0, 1e-9);
    near("sun УБ 6/21 dayLen0 (геом.)", sun(47.9, 172).dayLen0, 15.8, 0.15); near("sun УБ 6/21 dayLen (рефр.)", sun(47.9, 172).dayLen, 16.03, 0.15);
    near("sun УБ 12/21 dayLen", sun(47.9, 355).dayLen, 8.4, 0.15); near("sun экватор 3/21 noonAlt", sun(0, 80).noonAlt, 90, 1.5); near("insol(0, 80)", insol(0, 80), 37.6, 1.13);
    near("orbitPos перигели r", orbitPos(3).r, 0.9833, 1e-3); near("orbitPos афели r", orbitPos(186).r, 1.0167, 1e-3);
    const u = utm(106.92, 47.92); ok("utm бүс 48 хойд", u.zone === 48 && u.hemi === "N"); const ui = utmInv(u.e, u.n, u.zone, u.hemi); near("utm тойрог lon", ui[0], 106.92, 1e-6); near("utm тойрог lat", ui[1], 47.92,
      1e-6);
    near("utm (0°, 0°) бүс 31 E", utm(0, 0, 31).e, 166021.443, 0.01); const us = utm(-70.6, -33.4); const us2 = utmInv(us.e, us.n, us.zone, us.hemi); near("utm өмнөд тойрог", Math.hypot(us2[0] + 70.6, us2[1] + 33.4),
      0, 1e-6);
    for (const nm of Object.keys(PJ)) { const p = proj(nm); for (const q of [[20, 30], [-60, -35], [100, 50], [150, -10], [0, 0], [-120, 70], [10, -5]]) { const f = p.fwd(q[0], q[1]); if (!f) continue;
      const r = p.inv(f[0], f[1]);
      ok(`proj ${nm} inv(fwd(${q})) = ${r && r.map((v) => +v.toFixed(8))}`, r && Math.abs(wrap180(r[0] - q[0])) < 1e-6 && Math.abs(r[1] - q[1]) < 1e-6); } }
    const tm = tissot(proj("merc"), 0, 60); near("merc tissot(60°).s", tm.s, 4, 0.04); near("merc omega", tm.omega, 0, 1e-3); near("cea s", tissot(proj("cea"), 30, 50).s, 1, 1e-3);
    near("moll s", tissot(proj("moll"), 40, 35).s, 1, 1e-3); near("aea s", tissot(proj("aea"), 10, 50).s, 1, 1e-3); near("stere omega", tissot(proj("stere", { lat0: 90 }), 10, 60).omega, 0, 1e-3);
    const pl = grid(9, 9, 0, 10); for (let k = 0; k < 81; k++) pl.a[k] = (k % 9) * 10; near("slope 45° (Хорн)", slope(pl).a[40], 45, 0.5); near("slope 45° (ZT)", slope(pl, { method: "zt" }).a[40], 45, 0.5);
    near("slope 100 % (pct)", slope(pl, { unit: "pct" }).a[40], 100, 0.5); const pe = gmap(pl, (v) => -v); near("aspect зүүн тийш доошилсон → 90", aspect(pe).a[40], 90, 1e-6);
    near("aspect хойд тийш доошилсон → 0", aspect(gmap(pl, (v, i, j) => j * 10)).a[40] % 360, 0, 1e-6); near("hillshade тэгш", hillshade(grid(5, 5, 7, 10)).a[12], Math.sin(45 * D2R), 1e-6);
    const kt = terrain(5, { kind: "karst", n: 65 }), f = fill(kt), dr = d8(f); let pits = 0; for (let j = 1; j < 64; j++) for (let i = 1; i < 64; i++) if (dr[j * 65 + i] < 0) pits++;
      ok(`fill → d8 дотоод хотгор ${pits}`, pits === 0);
    let raw = 0; const d0 = d8(kt); for (let j = 1; j < 64; j++) for (let i = 1; i < 64; i++) if (d0[j * 65 + i] < 0) raw++; ok("karst-д fill-ээс өмнө хотгор байна", raw > 0);
    const A = acc(f, dr); let so = 0; for (let k = 0; k < dr.length; k++) if (dr[k] < 0) so += A.a[k]; near("acc Σ гарц = нүдний тоо", so, 65 * 65, 1e-6);
    const st = strahler(dr, streams(A, 30), f); ok("strahler ≥ 2", Math.max(...st) >= 2);
    const cone = grid(41, 41, 0, 1); for (let j = 0; j < 41; j++) for (let i = 0; i < 41; i++) cone.a[j * 41 + i] = -Math.hypot(i - 20, j - 20); const ct = contours(cone, [-10])[0].lines;
    ok(`contours конус → 1 хаалттай шугам (${ct.length})`, ct.length === 1 && ct[0][0][0] === ct[0][ct[0].length - 1][0] && ct[0][0][1] === ct[0][ct[0].length - 1][1]);
    near("contours радиус", ct[0].reduce((s, q) => s + Math.hypot(q[0] - 20, q[1] - 20), 0) / ct[0].length, 10, 0.25);
    const fl = grid(41, 41, 100, 30); ok("viewshed тэгш → бүгд харагдана", viewshed(fl, 20, 20).every((v) => v === 1));
    const wl = gclone(fl); for (let j = 0; j < 41; j++) wl.a[j * 41 + 25] = 200; const vs = viewshed(wl, 20, 20); ok("viewshed хана ард далд", vs[20 * 41 + 30] === 0 && vs[20 * 41 + 22] === 1 && vs[20 * 41 + 25] === 1);
    const mk = new Uint8Array(21 * 21); mk[5 * 21 + 5] = 1; near("edt шулуун зай", edt(mk, 21, 21, 2).a[9 * 21 + 8], 10, 1e-9);
    const cd = costDist(grid(11, 11, 1, 10), [[0, 0]]); near("costDist диагональ", cd.a[10 * 11 + 10], 100 * SQ2, 1e-6);
    const P = [{ x: 3, y: 4, v: 10 }, { x: 10, y: 12, v: 20 }, { x: 15, y: 2, v: 5 }, { x: 18, y: 17, v: 8 }]; near("interp idw эх цэг", interp(P, 20, 20).a[4 * 20 + 3], 10, 1e-9);
    near("interp tin эх цэг", interp(P, 20, 20, { method: "tin" }).a[12 * 20 + 10], 20, 1e-9); ok("delaunay 4 цэг → 2 гурвалжин", delaunay(P).length === 2);
    const jb = classify([1, 2, 3, 10, 11, 12], 2, "jenks"); ok(`classify jenks [${jb}]`, jb[1] >= 3 && jb[1] < 10 && jb[0] === 1 && jb[2] === 12);
    ok("classOf", classOf(5, [0, 4, 8]) === 1 && classOf(8, [0, 4, 8]) === 1 && classOf(9, [0, 4, 8]) === -1);
    const ac = accuracy([0, 1, 2, 1, 0, 2], [0, 1, 2, 1, 0, 2], 3); ok("accuracy бүрэн таарвал oa = kappa = 1", ac.oa === 1 && ac.kappa === 1);
    const t1 = terrain(42, { kind: "mount", n: 33 }), t2 = terrain(42, { kind: "mount", n: 33 }), t3 = terrain(43, { kind: "mount", n: 33 });
    ok("terrain тодорхойлогч", t1.a.every((v, k) => v === t2.a[k]) && !t1.a.every((v, k) => v === t3.a[k])); near("terrain relief", gstats(t1).max - gstats(t1).min, 500, 1e-3);
    for (const kd of Object.keys(TK)) { const g = terrain(7, { kind: kd, n: 33 }); ok(`terrain ${kd} төгсгөлтэй`, g.a.every((v) => Number.isFinite(v))); }
    const sg = scene(3, { w: 16, h: 16, mix: { grass: 1 }, doy: 200, noise: 0 }), sw = scene(3, { w: 16, h: 16, mix: { water: 1 }, noise: 0 });
    near("ndvi ногоон ургамал > 0.5", Math.min(0.5, gstats(idx.ndvi(sg)).mean), 0.5, 1e-9); ok("ndvi ус < 0", gstats(idx.ndvi(sw)).mean < 0);
    ok("ndsi цас > 0.4", gstats(idx.ndsi(scene(1, { w: 8, h: 8, mix: { snow: 1 }, noise: 0 }))).mean > 0.4);
    const s1 = scene(9, { w: 12, h: 12 }), s2 = scene(9, { w: 12, h: 12 }); ok("scene тодорхойлогч", s1.b.b4.every((v, k) => v === s2.b.b4[k]) && s1.lst.every((v, k) => v === s2.lst[k]));
    const lc = landcover(4, { kind: "rural", w: 40, h: 40 }); ok("landcover ангиллын индекс", lc.cover.every((v) => v < lc.cls.length));
    const ss = scene(5, { cover: lc, noise: 0.005 }), smp = {}; lc.cls.forEach((c, q) => { const pts = []; for (let k = 0; k < lc.cover.length && pts.length < 12; k += 7) if (lc.cover[k] === q) pts.push([k % 40,
      (k / 40) | 0]); if (pts.length >= 3) smp[c] = pts; });
    const pr = cls.mindist(ss, smp), tr = Uint8Array.from(lc.cover, (v) => Object.keys(smp).indexOf(lc.cls[v])), ac2 = accuracy(tr.map((v) => (v === 255 ? 255 : v)), pr, Object.keys(smp).length);
    ok(`mindist нарийвчлал ${nf(ac2.oa, 2)} > 0.7`, ac2.oa > 0.7);
    const eg = terrain(11, { kind: "hill", n: 33 }), e0 = gstats(eg), er = erodeHydro(eg, 3, { drops: 300 }); ok("erodeHydro масс өөрчлөгдөнө",
      er.eroded > 0 && Number.isFinite(gstats(eg).mean) && Math.abs(gstats(eg).mean - e0.mean) < 50);
    const dg = terrain(12, { kind: "mount", n: 33 }), dv = gstats(slope(dg)).mean; diffuse(dg, 50, 200); ok("diffuse налууг багасгана", gstats(slope(dg)).mean < dv);
  } catch (e) { E.push("алдаа: " + (e && e.stack || e)); }
  return E;
}

/* ======================= бүртгэл ======================= */
// engine(key, {горим: (X, K, B, G, D, sub) => инстанс}) — G.dispose()-ийг инстансын dispose-ийн дараа өөрөө дуудна
function engine(key, modes) {
  L.sim(key, (X, mode, sub) => {
    if (!Object.prototype.hasOwnProperty.call(modes, mode)) throw new Error(`${key}: «${mode}» горим алга`);
    const K = KIT(X), B = BIZ.make(X, K), G = make(X, K), D = window.SGGeoData || null, inst = modes[mode](X, K, B, G, D, sub);
    if (!inst?.title) { G.dispose(); throw new Error(`${key}.${mode}: инстанс (title) буцаасангүй`); }
    const d0 = inst.dispose; inst.dispose = function () { try { d0?.call(inst); } finally { G.dispose(); K.dispose?.(); B.dispose?.(); } };
    return inst;
  });
}
window.SGGeoKit = Object.assign({ VERSION: 1, engine, selftest, make, isLow, D8, LANDFORM, LANDCOL, TKN, BANDS, OPT, SPEC, CLS, WL, LCK, PROJS: Object.keys(PJ), CMAPS: Object.keys(CM) }, {
  noise, grid, gget, gsample, gstats, gmap, gclone, ghist, bil, terrain, slope, aspect, hillshade, curvature, tpi, landform, fill, d8, acc, streams, strahler, basin, snapPour, flowPath,
  contours, profile, viewshed, costDist, edt, reclass, zonal, area, interp, delaunay, cv, cvRmse, erodeHydro, erodeThermal, diffuse, streamPower, landEvo,
  hav, bearing, dest, gcPath, polyArea, pip, bbox, centroid, wrap180, sun, insol, orbitPos, proj, tissot, graticule, utm, utmInv, utmZone,
  cmap, cmapHex, cmDom, lut, catPal, classify, classOf, h2r, r2h, refl, green, scene, landcover, idx, cls, accuracy, sar, map2d, drawGrid, rasterize, legendBar, textFit, heap });
})();
