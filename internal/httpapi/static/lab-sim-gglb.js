/* surgalt.mn — лабораторийн хөдөлгүүр «gglb»: физик газарзүй — Дэлхий гараг (SGGeoKit + SGGeoData).
   coord — бөмбөрцөг дээрх өргөрөг, уртраг, экватор, Гринвичийн меридиан: нууц цэгийн координатыг олох, их тойргийн зай ба зураг дээрх шулууныг
           харьцуулах, 1° уртрагийн урт = 111.19·cos φ км (бөмбөрцгийн тор, хэмжих шугам, газрын зургийн самбар).
   rot   — тэнхлэгээ тойрох эргэлт: терминатор ба шөнийн гэрэл (бөмбөрцгийн shader-ийн нар), цагийн бүс (онолын 15° ба албан), нар мандах/жаргах
           (kit sun), Фукогийн дүүжин — хавтгай 15.04°·sin φ /цаг эргэнэ (эргэлтийн хугацаа 23.93 цаг / sin φ).
   orbit — Нар-Дэлхийн тойрог замын 3D загвар (орери): перигели/афели зай, vis-viva хурд, Кеплерийн 2-р хууль (тэнцүү хугацааны секторын
           талбай), тэнцэх ба туйлын өдрүүд, улирал ба жилийн урт (цагийн тэмдгээр хэмжих).
   grav  — таталцлын хурдатгал g(φ, h): Сомильянагийн томьёо (GRS80), −0.3086 мГал/м, төвөөс зугтах хурдатгал; гравиметрийн профайл —
           далд биеийн Бугерийн аномали, Неттлтоны нягтын сонголт, гүн тооцох; геоидын бүдүүвч (томруулсан «төмс»).
   mag   — соронзон диполь: хүчний шугам, нарны салхи, туйлын туяаны цагираг (Kp); луужин (деклинаци) ба налалтын зүү (tan I = 2 tan φм),
           изогон/изоклин зураг, хэмжилтээс соронзон туйлыг тооцох.
   drift — эх газрыг хавтангийн Эйлерийн туйлаар эргүүлж 250 сая жилээс өнөөг хүртэл (СУРГАЛТЫН БҮДҮҮВЧ реконструкц): Пангей, Лавраз, Гондван;
           Вегенерийн нотолгоо (олдвор, уулс, мөстлөг, палеосоронзон), Атлантын тэлэлтийн хурд, Өмнөд Америк – Африкийг таарах дасгал.
   belt  — нарны цацрагийн хүрэлт өргөргөөр: insol-оор хоногийн ба жилийн нийлбэр, дулааны 5 бүслүүр (эргэх ба туйлын тойрог: ε, 90° − ε),
           гномоны сүүдэр, тэнхлэгийн хазайлтыг өөрчлөх туршилт, өргөрөг × огнооны цацрагийн зураг. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE;
const { clamp, lerp, nf, nfi, pack, seed0 } = KIT, { rx, hash } = BIZ;
const { hav, bearing, dest, gcPath, sun, insol, orbitPos, rasterize, legendBar, textFit, map2d, lut, cmap, cmapHex, grid, gstats, contours } = GK;
const D2R = Math.PI / 180, R2D = 180 / Math.PI, TAU = Math.PI * 2, KMD = 111.195;

/* ======================= нийтлэг ======================= */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const wrapPi = (v) => v - TAU * Math.floor((v + Math.PI) / TAU);
const arrIn = (a, n) => (Array.isArray(a) ? a.slice(-n).filter(Array.isArray) : []);
const MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function dateOf(doy) { let d = Math.floor((((doy - 1) % 365) + 365) % 365) + 1, m = 0; while (m < 11 && d > MD[m]) d -= MD[m++]; return `${m + 1}-р сарын ${d}`; }
const hhmm = (h) => { if (!Number.isFinite(h)) return "—"; const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
const hm = (h) => { if (!Number.isFinite(h)) return "—"; const m = Math.round(h * 60); return `${Math.floor(m / 60)} ц ${String(m % 60).padStart(2, "0")} мин`; };
const latS = (v, d = 1) => (Number.isFinite(v) ? `${nf(Math.abs(v), d)}° ${v >= 0 ? "х.ө." : "ө.ө."}` : "—");
const lonS = (v, d = 1) => (Number.isFinite(v) ? `${nf(Math.abs(v), d)}° ${v >= 0 ? "з.у." : "б.у."}` : "—");
const sg = (v, d = 1) => (Number.isFinite(v) ? (v > 0.5 * 10 ** -d ? "+" : v < -0.5 * 10 ** -d ? "−" : "") + nf(Math.abs(v), d) : "—");
const DIR8 = ["хойд", "зүүн хойд", "зүүн", "зүүн өмнөд", "өмнөд", "баруун өмнөд", "баруун", "баруун хойд"];
const dir8 = (b) => DIR8[Math.round((((b % 360) + 360) % 360) / 45) % 8];
const r2 = (v, s) => Math.round(v / s) * s;   // гулсуурын алхамд тааруулах
// вектор (ECEF, R = 1): x = cos φ cos λ, y = cos φ sin λ, z = sin φ; кватернион [w, x, y, z]
const vec = (lon, lat) => { const f = lat * D2R, l = lon * D2R, c = Math.cos(f); return [c * Math.cos(l), c * Math.sin(l), Math.sin(f)]; };
const llOf = (v) => [Math.atan2(v[1], v[0]) * R2D, Math.asin(clamp(v[2], -1, 1)) * R2D];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const qAx = (lon, lat, ang) => { const a = vec(lon, lat), h = ang * D2R / 2, s = Math.sin(h); return [Math.cos(h), a[0] * s, a[1] * s, a[2] * s]; };
const qMul = (p, q) => [p[0] * q[0] - p[1] * q[1] - p[2] * q[2] - p[3] * q[3], p[0] * q[1] + p[1] * q[0] + p[2] * q[3] - p[3] * q[2],
  p[0] * q[2] - p[1] * q[3] + p[2] * q[0] + p[3] * q[1], p[0] * q[3] + p[1] * q[2] - p[2] * q[1] + p[3] * q[0]];
const qInv = (q) => [q[0], -q[1], -q[2], -q[3]];
function qRot(q, v) { const [w, x, y, z] = q, [a, b, c] = v, tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a);
  return [a + w * tx + (y * tz - z * ty), b + w * ty + (z * tx - x * tz), c + w * tz + (x * ty - y * tx)]; }
const qMat = (q) => { const [w, x, y, z] = q; return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z),
  2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]; };
const qLL = (q, p) => llOf(qRot(q, vec(p[0], p[1])));

/* ---------- бөмбөрцгийн өнгөт зураг: далай — гүнээр, хуурай газар — өндрөөр (D.worldDem), эрэг — D.W.cont/isl ---------- */
const LEL = lut("elev"), LBA = lut("bathy"), BASE = {}; let LANDP = null;
const landPolys = (D) => LANDP || (LANDP = D.W.cont.flatMap((c) => c.polys).concat(D.W.isl.map((i) => i.poly)));
function landRGB(z, lat) {
  const t = Math.pow(clamp(z / 6200, 0, 1), 0.72), q = Math.round(t * 255) * 3, a = Math.abs(lat), cold = clamp((a - 48) / 24, 0, 1), tr = clamp(1 - a / 20, 0, 1) * (1 - t);
  let r = LEL[q], g = LEL[q + 1], b = LEL[q + 2]; r += (124 - r) * cold * 0.5; g += (128 - g) * cold * 0.42; b += (100 - b) * cold * 0.5;
  return [r * (1 - 0.28 * tr), g * (1 - 0.06 * tr), b * (1 - 0.3 * tr)];
}
function ring(c, poly, W, H, ox = 0, oy = 0) { poly.forEach(([lo, la], i) => { const x = ox + (lo + 180) / 360 * W, y = oy + (90 - la) / 180 * H; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); }
function path(c, pts, W, H, ox = 0, oy = 0) { let px = null; for (const [lo, la] of pts) { const x = ox + (lo + 180) / 360 * W, y = oy + (90 - la) / 180 * H;
  if (px !== null && Math.abs(x - px) < W / 2) c.lineTo(x, y); else c.moveTo(x, y); px = x; } }
function earthBase(D, W, H) {
  const key = W + "x" + H; if (BASE[key]) return BASE[key];
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d"), s = W / 2048, dem = D.worldDem(360, 180);
  const sea = rasterize(dem, (v) => { const q = Math.round(clamp(1 - Math.pow(Math.max(0, -v) / 6500, 0.55), 0, 1) * 255) * 3; return [LBA[q], LBA[q + 1], LBA[q + 2]]; }, { slot: "gglb-sea" });
  c.imageSmoothingEnabled = true; c.drawImage(sea, 0, 0, W, H);
  const land = rasterize(dem, (v, i, j) => landRGB(Math.max(v, 30), 89.5 - j), { slot: "gglb-land" });
  c.save(); c.beginPath(); for (const p of landPolys(D)) ring(c, p, W, H); c.clip(); c.drawImage(land, 0, 0, W, H);
  c.filter = `blur(${Math.max(2, Math.round(7 * s))}px)`; c.fillStyle = "rgba(216,190,130,.6)";
  for (const d of D.W.deserts) if (d.poly && d.poly.length > 2) { c.beginPath(); ring(c, d.poly, W, H); c.fill(); }
  c.filter = "none"; c.restore();
  c.fillStyle = "rgba(242,246,250,.9)"; for (const p of [D.W.cont.find((q) => q.k === "ant")?.poly, D.W.isl.find((q) => q.k === "grl")?.poly]) if (p) { c.beginPath(); ring(c, p, W, H); c.fill(); }
  c.fillStyle = "#3a78b8"; for (const l of D.W.lakes) if (l.poly && l.poly.length > 2) { c.beginPath(); ring(c, l.poly, W, H); c.fill(); }
  c.strokeStyle = "rgba(70,130,205,.75)"; c.lineWidth = Math.max(0.8, 1.2 * s); c.beginPath(); for (const r of D.W.rivers) path(c, r.line, W, H); c.stroke();
  c.strokeStyle = "rgba(18,40,30,.55)"; c.lineWidth = Math.max(0.8, 1.3 * s); c.beginPath(); for (const p of landPolys(D)) ring(c, p, W, H); c.stroke();
  return (BASE[key] = cv);
}
// тавиур: суурь, багана, доод хагас цагираг, тэнгэрийн хаяаны цагираг (тэнхлэгийн хазайлтаас үл хамаарна)
function stand(K, r, at) {
  const h = at[1], R = r * 1.1, m = K.sculpt(`gg-std|${r}|${h}`, (s) => s.cyl(r * 0.5, r * 0.58, 0.14, 0, 0, 0, "#3b3530").cyl(r * 0.05, r * 0.07, Math.max(0.1, h - R - 0.14), 0, 0.14, 0, "#b08d57", { m: 1 })
    .tor(R, r * 0.022, 0, h, 0, "#b08d57", { arc: Math.PI, rz: Math.PI, m: 1, seg: 40 }).tor(R, r * 0.016, 0, h, 0, "#c9a86a", { rx: Math.PI / 2, m: 1, seg: 64 }));
  m.position.set(at[0], 0, at[2]); K.root.add(m); return m;
}
function globe(G, K, D, o) {
  const gb = G.globe({ r: o.r, at: o.at, tilt: o.tilt ?? 23.44, grid: o.grid !== false, night: o.night, amb: o.amb, tag: o.tag,
    paint: o.paint || ((c, W, H) => c.drawImage(earthBase(D, W, H), 0, 0, W, H)) });
  if (o.stand !== false) stand(K, o.r, o.at);
  return gb;
}
// бөмбөрцөг дээр дарсан цэг → [lon, lat] | null
const _c = new T.Vector3(), _w = new T.Vector3();
function pickLL(G, gb) {
  const ray = G.ray(); if (!ray) return null; gb.g.updateWorldMatrix(true, true); gb.g.getWorldPosition(_c);
  const p = ray.intersectSphere(new T.Sphere(_c, gb.r), _w); if (!p) return null; const q = gb.spin.worldToLocal(p.clone()).normalize();
  return [Math.atan2(-q.z, q.x) * R2D, Math.asin(clamp(q.y, -1, 1)) * R2D];
}
// шөнийн гэрэл: хотууд (хүн амаар), гэрэлгүй хуурай газар бүдэг
function nightLights(D) {
  return (c, W, H) => {
    c.globalAlpha = 0.12; c.drawImage(earthBase(D, 1024, 512), 0, 0, W, H); c.globalAlpha = 1;
    const pts = D.W.cities.map((q) => [q.at, q.pop]).concat((D.MN.cities || []).map((q) => [q.at, (q.pop || 20) / 1000]));
    for (const [[lo, la], pop] of pts) { const x = (lo + 180) / 360 * W, y = (90 - la) / 180 * H, r = (2 + 3.2 * Math.sqrt(Math.max(0.02, pop))) * W / 1024, g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,236,170,.95)"); g.addColorStop(0.4, "rgba(255,190,90,.45)"); g.addColorStop(1, "rgba(255,160,60,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  };
}
const lamp = (K, X, at, r = 0.55) => {   // нарны чийдэн (гэрэлтдэг бөмбөлөг + тавиур)
  const g = new T.Group(), s = new T.Mesh(K.ballGeo(), K.own("#fff3b0", { e: "#ffc933", ei: 2.2 })), h = new T.Mesh(K.ballGeo(), K.own("#ffd34d", { op: 0.2, e: "#ffd34d", ei: 1 }));
  s.scale.setScalar(r); h.scale.setScalar(r * 1.55); g.add(s, h); g.position.set(...at); K.root.add(g);
  const p = K.sculpt(`gg-lamp|${at[1]}`, (q) => q.cyl(0.42, 0.5, 0.1, 0, 0, 0, "#334155").cyl(0.04, 0.04, Math.max(0.1, at[1] - r - 0.1), 0, 0.1, 0, "#94a3b8", { m: 1 }));
  p.position.set(at[0], 0, at[2]); K.root.add(p); X.tag(s, "Нар (чийдэн) — гэрэл, цацрагийн эх үүсвэр; хэмжээ, зай масштабгүй"); return g;
};

const M = {};

/* ======================= coord — координатын систем ======================= */
M.coord = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, R0 = 2.3, AT = [-3.7, 3.05, -0.9], CT = D.W.cities, E = 25 * D2R;
  const BN = ["Лондон", "Нью-Йорк", "Токио", "Сидней", "Каир", "Сан-Паулу", "Москва", "Сингапур", "Найроби", "Лос-Анжелес", "Буэнос-Айрес"];
  const BI = BN.map((n) => CT.findIndex((c) => c.name === n)).filter((i) => i >= 0), UB = CT.findIndex((c) => c.name === "Улаанбаатар");
  const MYS = CT.map((_, i) => i).filter((i) => i !== UB);
  const st = { seed: seed0(), my: 0, recs: [], tries: 0 };
  let cur = { lat: 47.9, lon: 106.9, km1: 0, d: 0, md: 0, brg: 0, b: null }, spin = 0, tl = 0, bDirty = true, bAc = 1;
  const gb = globe(G, K, D, { r: R0, at: AT, tilt: 0, paint: (c, W, H) => paint(c, W, H) });
  function paint(c, W, H) {
    c.drawImage(earthBase(D, W, H), 0, 0, W, H); const gs = +P.grid || 15, s = W / 2048;
    if (gs < 15) { c.strokeStyle = "rgba(255,255,255,.2)"; c.lineWidth = 1.2 * s; c.beginPath();
      for (let lo = -180; lo <= 180; lo += gs) { const x = (lo + 180) / 360 * W; c.moveTo(x, 0); c.lineTo(x, H); }
      for (let la = -90 + gs; la < 90; la += gs) { const y = (90 - la) / 180 * H; c.moveTo(0, y); c.lineTo(W, y); } c.stroke(); }
    c.font = FNT(Math.round(19 * s), 800); c.textAlign = "center"; c.textBaseline = "bottom"; c.lineWidth = 4 * s; c.strokeStyle = "rgba(15,23,42,.8)"; c.fillStyle = "#fef9c3";
    for (let lo = -150; lo <= 180; lo += 30) { const x = (lo + 180) / 360 * W, t = lo === 0 ? "0°" : `${Math.abs(lo)}°${lo > 0 ? "з" : "б"}`; c.strokeText(t, x + 2 * s, H / 2 - 3 * s); c.fillText(t, x + 2 * s,
      H / 2 - 3 * s); }
    c.textAlign = "left"; c.textBaseline = "middle";
    for (let la = -60; la <= 60; la += 30) if (la) for (const lo of [0, 120, -120]) { const x = (lo + 180) / 360 * W + 5 * s, y = (90 - la) / 180 * H, t = `${Math.abs(la)}°${la > 0 ? "х" : "ө"}`;
      c.strokeText(t, x, y); c.fillText(t, x, y); }
  }
  X.tag(gb.mesh, "Дэлхийн бөмбөрцөг — дарж A цэгийг байрлуулна", () => { const q = pickLL(G, gb); if (!q) return;
    X.setParam("lat", clamp(r2(q[1], 0.5), -85, 85)); X.setParam("lon", clamp(r2(q[0], 0.5), -180, 180)); update(); X.step(0); });
  const mA = gb.marker(0, 0, "#ef4444", R0 * 0.04), mB = gb.marker(0, 0, "#2563eb", R0 * 0.035), mM = gb.marker(0, 0, "#a855f7", R0 * 0.05);
  X.tag(mM, "Нууц цэг — координатыг нь тодорхойлно уу"); X.tag(mA, "A цэг (хэмжих цэг)");
  const par = K.trace(96, "#fb923c", R0 * 0.0045, { parent: gb.spin }), mer = K.trace(60, "#fb923c", R0 * 0.0045, { parent: gb.spin });
  const one = K.trace(6, "#facc15", R0 * 0.014, { parent: gb.spin }), lonA = K.trace(60, "#22c55e", R0 * 0.008, { parent: gb.spin }), latA = K.trace(30, "#38bdf8", R0 * 0.008, { parent: gb.spin });
  const arc = gb.arc([0, 0], [10, 10], "#ef4444", 0.06), eqA = new T.Object3D(), grA = new T.Object3D(); gb.spin.add(eqA, grA);
  const lA = K.label("A", mA, { cls: "hot" }), lB = K.label("B", mB), lM = K.label("?", mM, { cls: "big" });
  const lE = K.label("Экватор 0°", eqA, { wide: true }), lG = K.label("Гринвичийн меридиан 0°", grA, { wide: true });
  const bd = G.board(1024, 640, { w: 7.0, at: [3.75, 0, 0.9], tilt: -0.95, title: "Газрын зураг (тэгш өнцөгт тор)" });
  const setM = (m, lat, lon) => m.position.copy(gb.ll(lat, lon, 1 + m.scale.x / R0 * 0.4));
  const myPt = () => CT[MYS[st.my % MYS.length]].at;
  function update() {
    const lat = +P.lat, lon = +P.lon, a = [lon, lat], bc = CT[BI[+P.bk] ?? BI[0]], b = bc.at;
    cur = { lat, lon, km1: hav([lon, lat], [lon + 1, lat]), d: hav(a, b), md: Math.hypot(b[0] - lon, b[1] - lat) * KMD, brg: bearing(a, b), b: bc };
    setM(mA, lat, lon); setM(mB, b[1], b[0]); const m = myPt(); setM(mM, m[1], m[0]);
    const pp = []; for (let k = 0; k <= 96; k++) pp.push(gb.ll(lat, -180 + k * 3.75, 1.004)); par.set(pp);
    const mp = []; for (let k = 0; k <= 60; k++) mp.push(gb.ll(-90 + k * 3, lon, 1.004)); mer.set(mp);
    const op = []; for (let k = 0; k <= 6; k++) op.push(gb.ll(lat, lon + k / 6, 1.012)); one.set(op);
    const la = []; for (let k = 0; k <= 60; k++) la.push(gb.ll(0, lon * k / 60, 1.01)); lonA.set(la);
    const lt = []; for (let k = 0; k <= 30; k++) lt.push(gb.ll(lat * k / 30, lon, 1.014)); latA.set(lt);
    arc.set(a, b, 0.05 + Math.min(0.18, cur.d / 60000)); eqA.position.copy(gb.ll(0, lon + 28, 1.03)); grA.position.copy(gb.ll(28, 0, 1.03));
    lA.set(`A: ${latS(lat)}, ${lonS(lon)}`); lB.set(`B: ${bc.name}`); bDirty = true;
  }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, x0 = 12, y0 = 70, mw = W - 24, mh = mw / 2; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, bd.ch);
    c.drawImage(earthBase(D, 1024, 512), x0, y0, mw, mh);
    const Mp = map2d(c, { x: x0, y: y0, w: mw, h: mh, bbox: [-180, -90, 180, 90], pad: 0 }), a = [cur.lon, cur.lat], b = cur.b.at, m = myPt();
    Mp.grat(30, { labels: true, color: "rgba(255,255,255,.4)", ink: "#f1f5f9", size: 15 });
    Mp.line([[-180, 0], [180, 0]], "#fde047", 2.5).line([[0, -90], [0, 90]], "#fde047", 2.5);
    Mp.line(gcPath(a, b, 120), "#ef4444", 4).line([a, b], "#60a5fa", 3, [12, 9]);
    Mp.pt(m, 9, "#a855f7", "#ffffff").text(m, "?", { size: 20, color: "#ffffff", halo: "rgba(76,29,149,.9)", dy: -20 });
    Mp.pt(b, 8, "#2563eb").text(b, cur.b.name, { size: 18, dy: -19, color: "#0f172a" }).pt(a, 8, "#ef4444").text(a, "A", { size: 20, dy: -19, color: "#7f1d1d" });
    c.fillStyle = "#e2e8f0"; c.font = FNT(26, 800); c.textAlign = "left"; c.textBaseline = "middle";
    c.fillText(textFit(c, `A ${latS(cur.lat)}, ${lonS(cur.lon)} → B ${cur.b.name}`, W - 30), 16, 36);
    c.font = FNT(22, 700); c.fillStyle = "#fca5a5"; c.fillText(textFit(c, `Их тойрог (улаан): ${nfi(cur.d)} км`, W / 2 - 20), 16, y0 + mh + 34);
    c.fillStyle = "#93c5fd"; c.fillText(textFit(c, `Зураг дээрх шулуун (тасархай): ${nfi(cur.md)} км`, W / 2 - 10), W / 2, y0 + mh + 34); bd.dirty();
  }
  function rec(kind, row, data) { X.row(row); st.recs.push([kind, ...data]); if (st.recs.length > 60) st.recs.shift(); }
  function plotLon() { const pts = st.recs.filter((r) => r[0] === 0).map((r) => [Math.abs(r[1]), r[3]]).sort((p, q) => p[0] - q[0]); X.plotSet(0, pts); }
  function score() {
    const R = st.recs, L1 = R.filter((r) => r[0] === 0), DS = R.filter((r) => r[0] === 1), MY = R.filter((r) => r[0] === 2 && r[4]);
    const lats = [...new Set(L1.map((r) => Math.round(Math.abs(r[1]))))], span = lats.length ? Math.max(...lats) - Math.min(...lats) : 0;
    const q = new Set(R.map((r) => (r[1] >= 0 ? "N" : "S") + (r[2] >= 0 ? "E" : "W"))), lo = L1.find((r) => Math.abs(r[1]) <= 10), hi = L1.find((r) => Math.abs(r[1]) >= 55 && Math.abs(r[1]) <= 65);
    const c1 = MY.length > 0, c2 = lats.length >= 3 && span >= 40, c3 = DS.length >= 2, c4 = q.size >= 3, c5 = !!(lo && hi);
    const sc = (c1 ? 25 : 0) + (c2 ? 25 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0), err = L1.length ? Math.max(...L1.map((r) => Math.abs(r[3] / (KMD * Math.cos(r[1] * D2R)) - 1) * 100)) : NaN;
    const dx = DS.length ? DS.map((r) => `${nfi(r[3])} км (шулуун ${nfi(r[4])} км, ${sg((r[4] / r[3] - 1) * 100, 0)} %)`).slice(-3).join("; ") : "";
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нууц цэгийн координатыг ≤ 150 км нарийвчлалтай олсон (25)${c1 ? ` — алдаа ${nfi(MY[MY.length - 1][3])} км` : ""}<br>` +
      `${ok(c2)} 1° уртрагийн уртыг ${lats.length} өргөрөгт хэмжсэн (≥ 3, хүрээ ≥ 40°; 25)${L1.length ? ` — онолоос хамгийн их зөрүү ${nf(err, 2)} %` : ""}<br>` +
      `${ok(c3)} Их тойргийн зайг ${DS.length} удаа бүртгэсэн (≥ 2; 20)${dx ? " — " + dx : ""}<br>${ok(c4)} ${q.size} хагас бөмбөрцгийн хослол (х.ө./ө.ө. × з.у./б.у.; ≥ 3; 15)<br>` +
      `${ok(c5)} Экватор (|φ| ≤ 10°) ба 60° орчмын 1° уртрагийг харьцуулсан (15)${c5 ? ` — ${nf(hi[3], 1)} / ${nf(lo[3], 1)} = ${nf(hi[3] / lo[3], 2)} (cos 60° = 0.5)` : ""}<br>` +
      "Лавлах: 1° өргөрөг = πR/180 = 111.19 км (R = 6 371 км); 1° уртраг = 111.19·cos φ км — туйлд 0. Их тойрог бол бөмбөрцөг дээрх хамгийн богино зам.");
    X.step(5);
  }
  return {
    title: "Дэлхийн координатын систем: өргөрөг, уртраг, их тойргийн зай",
    goal: "Бөмбөрцөг дээр <b>өргөрөг</b> (экватороос хойш/урагш), <b>уртраг</b> (Гринвичийн меридианаас зүүн/баруун)-аар цэгийн байршлыг тодорхойлж, нууц цэгийн координатыг олох; " +
      "<b>их тойргийн зай</b>-г газрын зураг дээрх шулуунтай харьцуулах; <b>1° уртрагийн урт</b> өргөргөөс хэрхэн хамаарахыг хэмжиж cos φ-ийн хуулийг батлах.",
    kit: ["Дэлхийн бөмбөрцөг (тавиуртай, торон шугамтай)", "A цэгийн заагч, өргөрөг/уртрагийн нум", "Их тойргийн нум (A–B)", "Тэгш өнцөгт торон газрын зураг (самбар)",
      "Хэмжих шугам: 1° уртрагийн хэрчим", "Нууц цэг (seed-ээр сонгосон хот)"],
    theory: "<b>Өргөрөг φ</b> — экваторын хавтгай ба цэгийн радиусын хоорондох өнцөг (0…90° х.ө./ө.ө.); <b>уртраг λ</b> — Гринвичийн ба цэгийн меридианы хавтгайн хоорондох өнцөг (0…180° з.у./б.у.).<br>" +
      "Бөмбөрцөг (R = 6 371 км): меридианы 1° = πR/180 = <b>111.19 км</b>; параллелийн радиус R·cos φ тул <b>1° уртраг = 111.19·cos φ км</b> (60°-т 55.6 км, туйлд 0).<br>" +
      "<b>Их тойргийн зай</b> (гаверсинусын томьёо): d = 2R·arcsin√(sin²(Δφ/2) + cos φ₁ cos φ₂ sin²(Δλ/2)); эхлэх азимут θ = atan2(sin Δλ cos φ₂, cos φ₁ sin φ₂ − sin φ₁ cos φ₂ cos Δλ).<br>" +
      "Тэгш өнцөгт торон зураг дээр параллелиуд ижил урттай зурагддаг тул өндөр өргөрөгт зай томорч, их тойрог муруй шугам болж харагдана.",
    safety: "Компьютерийн ажил. Хээрийн хэмжилтэд хүлээн авагчийн координатыг газрын зурагтай ижил систем (WGS84)-ээр бичиж, хэмжих нэгжийг (градус, минут, секунд эсвэл аравтын бутархай) " +
      "заавал тэмдэглэнэ — нэгж андуурвал байршил хэдэн зуун км зөрнө.",
    steps: ["Бөмбөрцөг дээр дарж (эсвэл гулсуураар) A цэгийг байрлуулж, өргөрөг, уртраг, хагас бөмбөрцгийг уншина.",
      "Нууц цэг (?)-ийн координатыг торон шугамаар тодорхойлж, A-г тэнд аваачаад «Нууц цэг шалгах».",
      "Экватор, 30°, 60° орчим «1° уртрагийн урт бүртгэх» — графикийг 111.19·cos φ муруйтай харьцуулна.",
      "B хотыг сонгож «A–B зай бүртгэх»: их тойргийн зай ба зураг дээрх шулууныг харьцуулна.", "Өөр хагас бөмбөрцгийн (ө.ө., б.у.) цэгүүдээр давтана.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "lat", n: "A цэг: өргөрөг (+ хойд)", u: "°", min: -85, max: 85, step: 0.5, v: 47.5 },
      { k: "lon", n: "A цэг: уртраг (+ зүүн)", u: "°", min: -180, max: 180, step: 0.5, v: 107 },
      { k: "bk", n: "B цэг (хот)", opts: BI.map((i, q) => [q, CT[i].name]), v: 0 },
      { k: "grid", n: "Торон шугам", opts: [[15, "15° (үндсэн)"], [10, "10°"], [5, "5° (нарийн)"]], v: 15 },
    ],
    actions: [{ k: "one", n: "1° уртрагийн урт бүртгэх", icon: "rec", pri: true }, { k: "dist", n: "A–B зай бүртгэх", icon: "plus" },
      { k: "chk", n: "Нууц цэг шалгах", icon: "search" }, { k: "new", n: "Шинэ нууц цэг", icon: "shuffle" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "|φ|, °", y: "1° уртрагийн урт, км", type: "both", xr: [0, 90], yr: [0, 120], series: [{ n: "Хэмжсэн", c: "#dc2626" }, { n: "111.19·cos φ", c: "#2563eb" }] },
    cols: ["Хэмжилт", "A (φ, λ)", "B / зорилт", "Хэмжсэн", "Лавлах", "Зөрүү"],
    view: K.view(SM ? { w: 13.6, h: 9.6, target: [0, 2.4, 0], dir: [0, 0.6, 1] } : { w: 15.6, h: 8.2, target: [0, 2.6, 0], dir: [0, 0.6, 1] }),
    reset() {
      st.seed = seed0(); st.my = rx(st.seed)() * MYS.length | 0; st.recs = []; st.tries = 0; X.clearRows(); X.result(null);
      const th = []; for (let f = 0; f <= 90; f += 5) th.push([f, +(KMD * Math.cos(f * D2R)).toFixed(3)]); X.plotSet(0, []); X.plotSet(1, th); gb.repaint(); update();
    },
    onParam(k) { if (k === "grid") gb.repaint(); else { update(); if (k === "bk") X.step(3); else X.step(0); } },
    onAction(k) {
      const a = [cur.lon, cur.lat], A = `${latS(cur.lat)}, ${lonS(cur.lon)}`;
      if (k === "one") { const th = KMD * Math.cos(cur.lat * D2R); rec(0, ["1° уртраг", A, "—", `${nf(cur.km1, 2)} км`, `${nf(th, 2)} км (111.19·cos φ)`, `${sg((cur.km1 / th - 1) * 100, 2)} %`], [cur.lat, cur.lon,
        +cur.km1.toFixed(3)]);
        plotLon(); X.step(2); X.note(`1° уртраг ${latS(cur.lat)}-т = ${nf(cur.km1, 1)} км`); }
      else if (k === "dist") { rec(1, ["Их тойрог", A, cur.b.name, `${nfi(cur.d)} км`, `шулуун ${nfi(cur.md)} км`, `${sg((cur.md / cur.d - 1) * 100, 0)} %`], [cur.lat, cur.lon, +cur.d.toFixed(1), +cur.md.toFixed(1)]);
        X.step(3); X.note(`${cur.b.name} хүртэл ${nfi(cur.d)} км, эхлэх азимут ${nf(cur.brg, 0)}°`); }
      else if (k === "chk") { const m = myPt(), e = hav(a, m), f = e <= 150; st.tries++;
        rec(2, ["Нууц цэг", A, f ? CT[MYS[st.my % MYS.length]].name : "?", `алдаа ${nfi(e)} км`, f ? `${latS(m[1])}, ${lonS(m[0])}` : `чиглэл: ${dir8(bearing(a, m))}`, f ? "олдсон" : "дахин"],
          [cur.lat, cur.lon, +e.toFixed(1), f ? 1 : 0]);
        X.note(f ? `Олдлоо! ${CT[MYS[st.my % MYS.length]].name}: ${latS(m[1])}, ${lonS(m[0])}` : `Нууц цэг ${nfi(e)} км зайд, ${dir8(bearing(a, m))} зүгт`, !f); if (f) X.step(1); }
      else if (k === "new") { st.seed = seed0(); st.my = rx(st.seed)() * MYS.length | 0; update(); X.note("Шинэ нууц цэг сонгогдлоо"); }
      else if (k === "res") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); const k = 1 - Math.exp(-dt * 4); spin += wrapPi(-Math.PI / 2 - +P.lon * D2R - spin) * k; tl += (clamp(+P.lat * D2R - E, -1, 1) - tl) * k;
      gb.spin.rotation.y = spin; gb.tilt.rotation.x = tl;
      if ((bAc += dt) >= 0.1 && bDirty) { bAc = 0; bDirty = false; drawBoard(); }
    },
    read: () => [["A цэг", `${latS(cur.lat)}, ${lonS(cur.lon)}`], ["Хагас бөмбөрцөг", `${cur.lat >= 0 ? "хойд" : "өмнөд"}, ${cur.lon >= 0 ? "зүүн" : "баруун"}`],
      ["1° уртрагийн урт (A)", nf(cur.km1, 2), "км"], ["1° өргөргийн урт", "111.19", "км"], ["A–B их тойргийн зай", nfi(cur.d), "км"],
      ["Эхлэх азимут A → B", nf(cur.brg, 1), "°"], ["Нууц цэг шалгасан", String(st.tries)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, my: st.my, recs: st.recs, tries: st.tries }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.my = Math.round(num(s.my, 0, MYS.length - 1, st.my)); st.tries = Math.round(num(s.tries, 0, 1e6, 0));
      st.recs = arrIn(s.recs, 60).filter((r) => r.length >= 4).map((r) => [Math.round(num(r[0], 0, 2, 0)), num(r[1], -90, 90, 0), num(r[2], -180, 180, 0), num(r[3], 0, 1e5, 0)]
        .concat(r.length > 4 ? [num(r[4], 0, 1e5, 0)] : []));
      plotLon(); update();
    },
    dispose() {},
  };
};

/* ======================= rot — Дэлхийн эргэлт ======================= */
// хот: [нэр, уртраг, өргөрөг, албан ёсны стандарт цаг (UTC-ээс, зуны цагийг тооцоогүй)]
const RCITY = [["Улаанбаатар", 106.92, 47.92, 8], ["Ховд", 91.64, 48.01, 7], ["Чойбалсан", 114.53, 48.07, 8], ["Бээжин", 116.4, 39.9, 8], ["Үрүмчи", 87.62, 43.83, 8],
  ["Токио", 139.69, 35.69, 9], ["Москва", 37.62, 55.76, 3], ["Мадрид", -3.7, 40.42, 1], ["Лондон", -0.13, 51.51, 0], ["Нью-Йорк", -74.01, 40.71, -5],
  ["Сидней", 151.21, -33.87, 10], ["Сингапур", 103.82, 1.35, 8], ["Рейкьявик", -21.94, 64.15, 0], ["Кейптаун", 18.42, -33.92, 2]];
const tzS = (n) => (n === 0 ? "UTC" : `UTC${n > 0 ? "+" : "−"}${Math.abs(n)}`);
M.rot = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, R0 = 2.1, AT = [-3.6, 3.0, -0.7], LD = new T.Vector3(-1, 0, 0.42).normalize(), EPS = 23.44, OM = 360 / 23.9345;
  const FPL = { city: null, 90: 90, 60: 60, 30: 30, 0: 0, "-45": -45 }, FP = [4.9, 0, -0.9];
  const st = { seed: seed0(), utc: 4, run: false, fh: 0, fa: 0, recs: [] };
  let sAc = 1, bAc = 1, bDirty = true, ph = 0, now = null;
  const gb = globe(G, K, D, { r: R0, at: AT, tilt: EPS, night: nightLights(D), amb: 0.05, tag: "Дэлхий — нар зүүн талаас гэрэлтүүлнэ; харанхуй тал нь шөнө", paint: (c, W, H) => paint(c, W, H) });
  gb.setSun(LD); lamp(K, X, [AT[0] + LD.x * 4.1, AT[1], AT[2] + LD.z * 4.1]);
  function paint(c, W, H) {
    c.drawImage(earthBase(D, W, H), 0, 0, W, H); if (!P.tz) return; const s = W / 2048;
    for (let n = -12; n <= 12; n++) { const x0 = (15 * n - 7.5 + 180) / 360 * W, w = W / 24; if (n % 2 === 0) { c.fillStyle = "rgba(255,255,255,.09)"; c.fillRect(x0, 0, w, H); } }
    c.font = FNT(Math.round(22 * s), 800); c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 4 * s; c.strokeStyle = "rgba(15,23,42,.85)"; c.fillStyle = "#fde68a";
    for (let n = -12; n <= 12; n++) { const x = (15 * n + 180) / 360 * W, t = n === 0 ? "0" : (n > 0 ? "+" : "−") + Math.abs(n); for (const la of [62, -50]) { const y = (90 - la) / 180 * H; c.strokeText(t, x, y);
      c.fillText(t, x, y); } }
    c.strokeStyle = "rgba(248,113,113,.9)"; c.lineWidth = 3 * s; c.setLineDash([10 * s, 8 * s]); c.beginPath(); c.moveTo(W - 1.5 * s, 0); c.lineTo(W - 1.5 * s, H); c.stroke(); c.setLineDash([]);
  }
  // терминаторын цагираг (нарны чиглэлд перпендикуляр их тойрог)
  const term = K.trace(96, "#fde047", R0 * 0.006), cityM = gb.marker(0, 0, "#f43f5e", R0 * 0.04), lC = K.label("", cityM, { cls: "hot" });
  { const u = new T.Vector3(0, 1, 0), v = new T.Vector3().crossVectors(LD, u).normalize(), c0 = new T.Vector3(...AT), pts = [];
    for (let k = 0; k <= 96; k++) { const a = k / 96 * TAU; pts.push(c0.clone().addScaledVector(u, Math.cos(a) * R0 * 1.012).addScaledVector(v, Math.sin(a) * R0 * 1.012)); } term.set(pts); }
  /* ---- Фукогийн дүүжин: хүрээ, хуваарьтай суурь, утас, ачаа, унах шонгууд ---- */
  const fg = new T.Group(); fg.position.set(...FP); K.root.add(fg);
  fg.add(K.sculpt("gg-fouc", (s) => s.cyl(1.5, 1.6, 0.16, 0, 0, 0, "#3f3a36").cyl(0.07, 0.08, 4.4, -1.62, 0.16, 0, "#8a6d4a", { m: 0.4 }).cyl(0.07, 0.08, 4.4, 1.62, 0.16, 0, "#8a6d4a", { m: 0.4 })
    .box(3.5, 0.14, 0.18, 0, 4.5, 0, "#8a6d4a").cyl(0.06, 0.06, 0.12, 0, 4.4, 0, "#cbd5e1", { m: 1 })));
  const dcv = document.createElement("canvas"); dcv.width = dcv.height = 512; { const c = dcv.getContext("2d"); c.fillStyle = "#f1ede4"; c.beginPath(); c.arc(256, 256, 254, 0, TAU); c.fill();
    c.strokeStyle = "#334155"; c.fillStyle = "#1e293b"; c.textAlign = "center"; c.textBaseline = "middle";
    for (let a = 0; a < 360; a += 5) { const r0 = a % 30 ? (a % 10 ? 236 : 226) : 212, t = (a - 90) * D2R; c.lineWidth = a % 30 ? 2 : 4; c.beginPath(); c.moveTo(256 + Math.cos(t) * r0, 256 + Math.sin(t) * r0);
      c.lineTo(256 + Math.cos(t) * 250, 256 + Math.sin(t) * 250); c.stroke(); if (a % 30 === 0) { c.font = FNT(26, 800); c.fillText(String(a), 256 + Math.cos(t) * 188, 256 + Math.sin(t) * 188); } }
    c.font = FNT(30, 800); c.fillStyle = "#b91c1c"; c.fillText("Х", 256, 92); c.fillStyle = "#475569"; c.font = FNT(20, 700); c.fillText("цагийн зүүгээр, °", 256, 300); }
  const dial = new T.Mesh(new T.CircleGeometry(1.42, 64), K.own("#ffffff", { r: 0.8 })); { const tx = new T.CanvasTexture(dcv); tx.encoding = T.sRGBEncoding; dial.material.map = tx; dial.userData.tx = tx; }
  dial.geometry.rotateX(-Math.PI / 2); dial.position.y = 0.165; fg.add(dial); X.tag(dial, "Фукогийн дүүжингийн хуваарьтай суурь — хавтгайн эргэлтийг уншина");
  const bar0 = K.sculpt("gg-fbar0", (s) => s.box(0.05, 0.012, 2.7, 0, 0, 0, "#dc2626")), bar = K.sculpt("gg-fbar", (s) => s.box(0.07, 0.016, 2.8, 0, 0, 0, "#0f172a"));
  bar0.position.y = 0.17; bar.position.y = 0.18; fg.add(bar0, bar);
  const wire = K.rod(0.009, "#e5e7eb"), bob = new T.Mesh(K.ballGeo(), X.mat("#b08d57", { m: 0.85, r: 0.25 })); bob.scale.setScalar(0.17); fg.add(wire, bob); X.tag(bob,
    "Дүүжингийн ачаа — хавтгай нь огторгуйд тогтвортой, шал эргэнэ");
  const pins = K.inst(K.rodGeo(), 22, { parent: fg }), PIN = []; for (let k = 1; k < 24; k++) if (k !== 12) PIN.push(k * 15);
  PIN.forEach((_, i) => pins.color(i, "#f59e0b"));
  const lF = K.label("", [FP[0], 4.9, FP[2]], { cls: "hot" }), PV = new T.Vector3(0, 4.38, 0), BW = new T.Vector3();
  const bd = G.board(1024, 640, { w: 5.6, at: [0.3, 0, 2.7], tilt: -1.1, title: "Өдөр шөнө, цагийн бүсийн зураг" });
  const ncv = document.createElement("canvas"); ncv.width = 180; ncv.height = 90; const nctx = ncv.getContext("2d"), nim = nctx.createImageData(180, 90);
  const city = () => RCITY[clamp(+P.city | 0, 0, RCITY.length - 1)], fLat = () => (P.fp === "city" || FPL[P.fp] == null ? city()[2] : FPL[P.fp]);
  const doy = () => +P.doy || 172;
  function geom() {   // нар ба бөмбөрцгийн байрлал (Ls → тэнхлэгийн хазайлт нарны эсрэг, UTC → эргэлт)
    const o = orbitPos(doy() + st.utc / 24), sL = Math.sin(o.Ls * D2R), Sx = sL, Sz = -Math.cos(o.Ls * D2R), aS = Math.atan2(Sz, Sx), aL = Math.atan2(LD.z, LD.x);
    gb.g.rotation.y = aS - aL; const e = EPS * D2R, lonS0 = Math.atan2(-Sz, Sx * Math.cos(e)), sc = sun(0, doy(), st.utc, 0, 0), lamS = -15 * (st.utc - 12) - sc.eqt / 4;
    gb.spin.rotation.y = lonS0 - lamS * D2R;
    const c = city(), s = sun(c[2], doy(), st.utc + c[3], c[1], c[3]), solar = st.utc + c[1] / 15 + s.eqt / 60;
    now = { c, s, solar, decl: s.decl, local: st.utc + c[3], ideal: Math.round(c[1] / 15), lamS }; cityM.position.copy(gb.ll(c[2], c[1], 1.02));
    lC.set(`${c[0]} ${hhmm(now.local)}`); bDirty = true;
  }
  function fouc(dt) {
    ph += dt; const th = st.fa * D2R, a = 0.3 * Math.sin(ph * TAU / 2.4), L0 = 3.78, d = new T.Vector3(Math.sin(th), 0, -Math.cos(th));
    BW.set(d.x * L0 * Math.sin(a), PV.y - L0 * Math.cos(a), d.z * L0 * Math.sin(a)); bob.position.copy(BW); K.seg(wire, PV, BW, 0.009); bar.rotation.y = -th;
  }
  function pinsSet() {
    const s = st.fa; PIN.forEach((ang, i) => { const t = (ang - 90) * D2R, x = Math.cos(t) * 1.28, z = Math.sin(t) * 1.28, m = ang % 180, hit = s >= 0 ? m > 0 && m <= s % 360 || s >= 180 : 180 - m <= -s || s <= -180;
      const b = [x, 0.17, z]; if (hit) pins.seg(i, b, [x * 1.16, 0.2, z * 1.16], 0.03); else pins.seg(i, b, [x, 0.42, z], 0.03); });
    lF.set(`Фуко: ${sg(st.fa, 1)}° · ${nf(st.fh, 1)} цаг · φ ${latS(fLat(), 0)}`);
  }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, x0 = 12, y0 = 64, mw = W - 24, mh = mw / 2, n = now; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, bd.ch);
    c.drawImage(earthBase(D, 1024, 512), x0, y0, mw, mh);
    const sd = Math.sin(n.decl * D2R), cd = Math.cos(n.decl * D2R), A = nim.data, eqt = n.s.eqt;
    for (let j = 0; j < 90; j++) { const f = (89 - j * 2) * D2R, sf = Math.sin(f), cf = Math.cos(f);
      for (let i = 0; i < 180; i++) { const lo = -179 + i * 2, H = ((st.utc + lo / 15 + eqt / 60 - 12) * 15) * D2R, al = Math.asin(clamp(sf * sd + cf * cd * Math.cos(H), -1, 1)) * R2D, q = (j * 180 + i) * 4;
        A[q] = 4; A[q + 1] = 8; A[q + 2] = 28; A[q + 3] = Math.round(clamp((-al - 0.5) / 12, 0, 1) * 175); } }
    nctx.putImageData(nim, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(ncv, x0, y0, mw, mh);
    c.font = FNT(15, 800); c.textAlign = "center"; c.textBaseline = "top";
    for (let z = -12; z <= 12; z++) { const x = x0 + (15 * z - 7.5 + 180) / 360 * mw; c.strokeStyle = "rgba(255,255,255,.28)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 + mh); c.stroke();
      const xc = x0 + (15 * z + 180) / 360 * mw; if (xc > x0 + 8 && xc < x0 + mw - 8 && z % (SM ? 2 : 1) === 0) { c.fillStyle = "#fde68a"; c.fillText((z > 0 ? "+" : z < 0 ? "−" : "") + Math.abs(z), xc, y0 + 4);
        c.fillStyle = "#e2e8f0"; c.fillText(String(Math.floor((((st.utc + z) % 24) + 24) % 24)), xc, y0 + 22); } }
    const sx = x0 + (n.lamS + 180 - 360 * Math.floor((n.lamS + 180) / 360)) / 360 * mw, sy = y0 + (90 - n.decl) / 180 * mh;
    c.fillStyle = "#facc15"; c.beginPath(); c.arc(sx, sy, 11, 0, TAU); c.fill(); c.strokeStyle = "#fde047"; c.lineWidth = 3; for (let k = 0; k < 8; k++) { const t = k * TAU / 8; c.beginPath();
      c.moveTo(sx + Math.cos(t) * 15, sy + Math.sin(t) * 15); c.lineTo(sx + Math.cos(t) * 22, sy + Math.sin(t) * 22); c.stroke(); }
    const cx = x0 + (n.c[1] + 180) / 360 * mw, cy = y0 + (90 - n.c[2]) / 180 * mh; c.fillStyle = "#f43f5e"; c.beginPath(); c.arc(cx, cy, 8, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke();
    c.fillStyle = "#e2e8f0"; c.font = FNT(26, 800); c.textAlign = "left"; c.textBaseline = "middle";
    c.fillText(textFit(c, `UTC ${hhmm(st.utc)} · ${dateOf(doy())} · ${n.c[0]} ${hhmm(n.local)} (${tzS(n.c[3])})`, W - 30), 16, 32);
    c.font = FNT(21, 700); c.fillStyle = "#fde68a"; c.fillText(textFit(c, `Мандах ${hhmm(n.s.rise)} · жаргах ${hhmm(n.s.set)} · өдөр ${hm(n.s.dayLen)} · нарны цаг ${hhmm(n.solar)}`, W - 30), 16, y0 + mh + 32);
    bd.dirty();
  }
  function rec(row, data) { X.row(row); st.recs.push(data); if (st.recs.length > 60) st.recs.shift(); }
  function plotF() {
    const f = fLat(), w = 15.041 * Math.sin(f * D2R), pts = st.recs.filter((r) => r[0] === 1 && Math.abs(r[1] - f) < 0.5).map((r) => [r[2], r[3]]).sort((a, b) => a[0] - b[0]);
    X.plotSet(0, pts); X.plotSet(1, [[0, 0], [24, +(w * 24).toFixed(3)]]);
  }
  function score() {
    const C = st.recs.filter((r) => r[0] === 0), F = st.recs.filter((r) => r[0] === 1 && r[2] >= 2), cs = new Set(C.map((r) => r[1]));
    let pair = null; for (const a of C) for (const b of C) { const A = RCITY[a[1]], Bc = RCITY[b[1]];
      if (a !== b && a[2] === b[2] && A[3] === Bc[3] && Bc[1] - A[1] >= 8) { const r = ((a[6] - b[6]) * 60) / (Bc[1] - A[1]);
      if (!pair || Math.abs(r - 4) < Math.abs(pair.r - 4)) pair = { a: A, b: Bc, r }; } }
    const good = F.filter((r) => { const w = 15.041 * Math.sin(r[1] * D2R), m = r[3] / r[2]; return Math.abs(w) < 0.5 ? Math.abs(m) < 0.5 : Math.abs(m / w - 1) <= 0.1; }), lats = new Set(good.map((r) => r[1]));
    let ns = false; for (const a of C) for (const b of C) if (a[2] === b[2] && RCITY[a[1]][2] > 0 && RCITY[b[1]][2] < 0) ns = true;
    const c1 = cs.size >= 3, c2 = !!pair && Math.abs(pair.r - 4) <= 0.6, c3 = lats.size >= 2, c4 = F.some((r) => r[1] < 0) || C.some((r) => RCITY[r[1]][2] < 0), c5 = ns;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0);
    const ft = good.slice(-3).map((r) => `φ ${nf(r[1], 0)}°: ${nf(r[3] / r[2], 2)} °/цаг (онол ${nf(15.041 * Math.sin(r[1] * D2R), 2)})`).join("; ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${cs.size} хотын нар мандах, жаргах цагийг бүртгэсэн (≥ 3; 20)<br>` +
      `${ok(c2)} Нэг цагийн бүсийн хоёр хотын үдийн цагийн зөрүү (≥ 8° уртраг; 20)${pair ? ` — ${pair.a[0]} – ${pair.b[0]}: ${nf(pair.r, 2)} мин/° (лавлах 4 мин/°)` : ""}<br>` +
      `${ok(c3)} Фукогийн дүүжингийн эргэлтийг ${lats.size} өргөрөгт ±10 %-ийн нарийвчлалтай хэмжсэн (≥ 2 цаг, ≥ 2 өргөрөг; 25)${ft ? " — " + ft : ""}<br>` +
      `${ok(c4)} Өмнөд хагас бөмбөрцгийг ажигласан — дүүжин цагийн зүүний эсрэг эргэнэ (15)<br>${ok(c5)} Нэг өдөр хойд ба өмнөд хагас бөмбөрцгийн өдрийн уртыг харьцуулсан (20)<br>` +
      "Лавлах: Дэлхий 23 ц 56 мин-д (одны хоног) 360° эргэнэ = 15.04°/цаг; 1° уртраг = 4 мин; дүүжингийн хавтгай 15.04°·sin φ /цаг (туйлд 23.93 цаг, УБ-д ≈ 32 цагт бүтэн эргэнэ).");
    X.step(5);
  }
  const pAct = () => X.act("run", { n: st.run ? "Зогсоох" : "Эргүүлэх", icon: st.run ? "pause" : "play", on: st.run });
  geom();
  return {
    title: "Дэлхийн эргэлт: өдөр шөнө, цагийн бүс, Фукогийн дүүжин",
    goal: "Дэлхийг тэнхлэгээ тойруулан эргүүлж <b>терминатор</b> (өдөр шөнийн хил), <b>нар мандах, жаргах цаг</b>, <b>цагийн бүс</b>-ийг ажиглах; нэг бүсийн хотуудын үдийн цагийн зөрүүгээр " +
      "«1° = 4 мин»-ийг хэмжих; <b>Фукогийн дүүжин</b>-гийн хавтгайн эргэлтийн хурдыг өргөрөг бүрт хэмжиж 15°·sin φ-тэй харьцуулах.",
    kit: ["Дэлхийн бөмбөрцөг (тавиуртай, 23.44° хазайсан тэнхлэг, шөнийн гэрэлтэй)", "Нарны чийдэн", "Терминаторын цагираг", "Өдөр шөнийн ба цагийн бүсийн зураг (самбар)",
      "Фукогийн дүүжин: 3.8 дм утас, хуваарьтай суурь, унадаг шонгууд", "Цагийн хурдасгагч"],
    theory: "Дэлхий баруунаас зүүн тийш (хойд туйлаас харахад цагийн зүүний эсрэг) <b>23 ц 56 мин</b>-д нэг эргэнэ (нарны хоног 24 цаг). Эргэлтийн өнцгийн хурд 15.04°/цаг → <b>1° уртраг = 4 мин</b>.<br>" +
      "<b>Цагийн бүс:</b> онолын бүс 15° өргөн (n = λ/15), албан ёсны цаг улсын хилээр (Монгол UTC+8, баруун аймгууд UTC+7, Хятад бүхэлдээ UTC+8). Нарны орон нутгийн цаг = UTC + λ/15 + цагийн тэгшитгэл.<br>" +
      "<b>Нар мандах/жаргах:</b> cos H₀ = (sin(−0.833°) − sin φ sin δ)/(cos φ cos δ) — рефракц ба нарны радиусыг тооцно; өдрийн урт 2H₀/15 цаг.<br>" +
      "<b>Фукогийн дүүжин (1851):</b> савлах хавтгай огторгуйд тогтвортой, доорх шал Кориолисын нөлөөгөөр эргэнэ — хурд ω = 15.04°·sin φ /цаг (хойд хагаст цагийн зүүгээр, өмнөдөд эсрэг, экваторт 0).",
    safety: "Компьютерийн загвар. Бодит Фукогийн дүүжин (утас ≥ 10 м, ачаа ≥ 10 кг)-ийн доор зогсохгүй, ачааны замд гар бүү хүргэ; утасны бэхэлгээг байнга шалгана. " +
      "Нар руу шууд, дурангаар хэзээ ч бүү хар — нарны цацраг нүдийг гэмтээнэ.",
    steps: ["Огноо ба UTC цагийг тохируулж, терминатор хаана байгааг бөмбөрцөг ба зураг дээр ажиглана.", "Хотуудыг сонгож «Ажиглалт бүртгэх» — нар мандах, жаргах, үдийн цагийг бүртгэнэ.",
      "Нэг цагийн бүсийн баруун ба зүүн хотын (Үрүмчи – Бээжин, Ховд – Чойбалсан г.м.) үдийн цагийг харьцуулна.", "«Дүүжинг эхлүүлэх» → «Эргүүлэх»: ≥ 2 цагийн дараа «Дүүжинг бүртгэх».",
      "Дүүжинг өөр өргөрөгт (туйл, экватор, өмнөд хагас) давтана.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "doy", n: "Огноо (жилийн өдөр)", u: "", min: 1, max: 365, step: 1, v: 172 },
      { k: "utc", n: "Гринвичийн цаг (UTC)", u: "цаг", min: 0, max: 24, step: 0.25, v: 4 },
      { k: "city", n: "Ажиглагч", opts: RCITY.map((c, i) => [i, `${c[0]} (${tzS(c[3])})`]), v: 0 },
      { k: "fp", n: "Дүүжингийн байршил", opts: [["city", "Ажиглагчийн хот"], ["90", "Хойд туйл (90°)"], ["60", "60° х.ө."], ["30", "30° х.ө."], ["0", "Экватор (0°)"], ["-45", "45° ө.ө."]], v: "city" },
      { k: "spd", n: "Хурд (загварын цаг / сек)", u: "цаг/с", min: 0.5, max: 6, step: 0.5, v: 2 },
      { k: "tz", n: "Цагийн бүсийн зурвас", bool: true, v: true },
    ],
    actions: [{ k: "run", n: "Эргүүлэх", icon: "play", pri: true }, { k: "obs", n: "Ажиглалт бүртгэх", icon: "rec" }, { k: "f0", n: "Дүүжинг эхлүүлэх", icon: "reset" },
      { k: "frec", n: "Дүүжинг бүртгэх", icon: "plus" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, цаг", y: "Хавтгайн эргэлт, °", type: "both", series: [{ n: "Хэмжсэн (одоогийн φ)", c: "#dc2626" }, { n: "15.04°·sin φ · t", c: "#2563eb" }] },
    cols: ["Төрөл", "Байршил", "Бүс / φ", "Мандах / хугацаа", "Жаргах / өнцөг", "Өдөр / хурд", "Үд / онол"],
    view: K.view(SM ? { w: 16.4, h: 9.4, target: [-0.6, 2.4, 0.2], dir: [0, 0.6, 1] } : { w: 16.8, h: 8.4, target: [0, 2.5, 0.2], dir: [0, 0.55, 1] }),
    reset() { st.seed = seed0(); st.utc = +P.utc; st.run = false; st.fh = 0; st.fa = 0; st.recs = []; X.clearRows(); X.result(null); pAct(); gb.repaint(); geom(); pinsSet(); plotF(); },
    onParam(k) {
      if (k === "utc") st.utc = +P.utc; if (k === "tz") gb.repaint(); if (k === "fp") { plotF(); pinsSet(); X.step(4); }
      geom(); if (k === "city") X.step(1);
    },
    onAction(k) {
      if (k === "run") { st.run = !st.run; pAct(); if (st.run) X.step(3); }
      else if (k === "obs") { const n = now, c = n.c, ci = +P.city | 0;
        rec([`Нар (${dateOf(doy())})`, c[0], `${lonS(c[1], 1)} · ${tzS(c[3])}`, hhmm(n.s.rise), hhmm(n.s.set), hm(n.s.dayLen), hhmm(n.s.noon)],
          [0, ci, doy(), +n.s.rise.toFixed(4) || 0, +n.s.set.toFixed(4) || 0, +n.s.dayLen.toFixed(4), +n.s.noon.toFixed(4)]); X.step(1); if (st.recs.filter((r) => r[0] === 0).length >= 2) X.step(2); }
      else if (k === "f0") { st.fh = 0; st.fa = 0; pinsSet(); X.note("Дүүжин эхэлсэн: хавтгай 0°"); }
      else if (k === "frec") { if (st.fh < 0.25) { X.note("Эхлээд «Эргүүлэх»-ээр хугацаа өнгөрүүлнэ үү", true); return; }
        const R = rx(hash(st.seed, st.recs.length + 1)), f = fLat(), m = st.fa + (R() - 0.5) * 0.6, w = 15.041 * Math.sin(f * D2R);
        rec(["Фукогийн дүүжин", latS(f, 0), `${nf(st.fh, 2)} цаг`, "—", `${sg(m, 1)}°`, `${nf(m / st.fh, 2)} °/цаг`, `${nf(w, 2)} °/цаг`], [1, f, +st.fh.toFixed(3), +m.toFixed(2)]);
        plotF(); X.step(4); X.note(`${nf(st.fh, 1)} цагт ${sg(m, 1)}° → ${nf(m / st.fh, 2)} °/цаг`); }
      else if (k === "res") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); fouc(dt);
      if (st.run) { const dh = dt * +P.spd; st.utc += dh; st.fh += dh; st.fa += 15.041 * Math.sin(fLat() * D2R) * dh;
        if (st.utc >= 24) { st.utc -= 24; X.setParam("doy", (doy() % 365) + 1); } geom(); pinsSet();
        if ((sAc += dt) >= 0.25) { sAc = 0; X.setParam("utc", clamp(r2(st.utc, 0.25), 0, 24)); } }
      if ((bAc += dt) >= (st.run ? 0.2 : 0.1) && bDirty) { bAc = 0; bDirty = false; drawBoard(); }
    },
    read: () => { const n = now; return [["Огноо, UTC", `${dateOf(doy())}, ${hhmm(st.utc)}`], ["Ажиглагчийн цаг", `${hhmm(n.local)} (${tzS(n.c[3])}; онолын ${tzS(n.ideal)})`],
      ["Нарны орон нутгийн цаг", hhmm(n.solar)], ["Нар мандах / жаргах", `${hhmm(n.s.rise)} / ${hhmm(n.s.set)}`], ["Өдрийн урт",
        n.s.polar === "day" ? "24 ц (туйлын өдөр)" : n.s.polar === "night" ? "0 (туйлын шөнө)" : hm(n.s.dayLen)],
      ["Нарны өндөр", nf(n.s.alt, 1), "°"], ["Дүүжингийн хавтгай", `${sg(st.fa, 1)}° / ${nf(st.fh, 2)} цаг`]]; },
    busy: () => st.run,
    snap: () => pack({ seed: st.seed, utc: +st.utc.toFixed(4), run: st.run ? 1 : 0, fh: +st.fh.toFixed(4), fa: +st.fa.toFixed(4), recs: st.recs }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.utc = num(s.utc, 0, 24, st.utc); st.run = !!s.run; st.fh = num(s.fh, 0, 1e5, 0); st.fa = num(s.fa, -1e7, 1e7, 0);
      st.recs = arrIn(s.recs, 60).filter((r) => r[0] === 0 ? r.length >= 7 : r.length >= 4).map((r) => (r[0] === 0 ? [0, Math.round(num(r[1], 0, RCITY.length - 1, 0)), Math.round(num(r[2], 1, 365, 172)),
        num(r[3], -48, 48, 0), num(r[4], -48, 48, 0), num(r[5], 0, 24, 0), num(r[6], -48, 48, 12)] : [1, num(r[1], -90, 90, 0), num(r[2], 0, 1e5, 0), num(r[3], -1e7, 1e7, 0)]));
      pAct(); geom(); pinsSet(); plotF();
    },
    dispose() { dial.userData.tx.dispose(); dial.geometry.dispose(); },
  };
};

/* ======================= orbit — Дэлхийн тойрог зам ======================= */
const YR = 365.256, TPER = 3, E0 = 0.0167, AU = 1.495978707e11, GMS = 1.32712440018e20, VARP = 282.94, MKM = 149.598;
// Кеплерийн тэгшитгэл (хазгайг томруулж болно): t — жилийн өдөр → жинхэнэ аномали ν, r (АН), Нарны уртраг Ls, хурд (км/с), Нарны харагдах диаметр (′)
function kep(t, e) {
  const M = TAU * (t - TPER) / YR; let E = M + e * Math.sin(M);
  for (let k = 0; k < 12; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)), r = 1 - e * Math.cos(E);
  return { nu, r, Ls: (((nu * R2D + VARP) % 360) + 360) % 360, v: Math.sqrt(GMS / AU * (2 / r - 1)) / 1000, dia: 2 * Math.atan(696000 / (r * AU / 1000)) * R2D * 60 };
}
function tOfNu(nu, e) { const E = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(nu / 2), Math.sqrt(1 + e) * Math.cos(nu / 2)), t = TPER + (E - e * Math.sin(E)) / TAU * YR; return (((t - 1) % YR) + YR) % YR + 1; }
const tOfLs = (Ls, e) => tOfNu((Ls - VARP) * D2R, e);
const KEYP = [["Перигели", "p", "#f87171", "П"], ["Хаврын тэнцэх өдөр", 0, "#4ade80", "Х"], ["Зуны туйл", 90, "#facc15", "З"], ["Афели", "a", "#60a5fa", "А"],
  ["Намрын тэнцэх өдөр", 180, "#fb923c", "Н"], ["Өвлийн туйл", 270, "#e0f2fe", "Ө"]];
const keyT = (i, e) => (KEYP[i][1] === "p" ? tOfNu(0, e) : KEYP[i][1] === "a" ? tOfNu(Math.PI, e) : tOfLs(KEYP[i][1], e));
const SEAS = ["хавар", "зун", "намар", "өвөл"], EXS = [1, 10, 20];
const dYR = (a, b) => (((b - a) % YR) + YR) % YR;
const seasL = (e) => { const t = [0, 90, 180, 270].map((l) => tOfLs(l, e)); return t.map((a, i) => dYR(a, t[(i + 1) % 4])); };
M.orbit = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, A = 3.6, F = new T.Vector3(-0.9, 2.75, -0.5), NS = 48, NO = 180, RE = 0.55;
  const st = { seed: seed0(), T: 172, run: false, acc: 0, recs: [] };
  let cur = null, bAc = 1, sAc = 0, bDirty = true, TH = [];
  const fans = [null, null], exN = () => oneOf(Math.round(+P.ex || 1), EXS, 1), ec = () => E0 * exN();
  const at = (q, out) => out.set(F.x + A * q.r * Math.cos(q.nu), F.y, F.z - A * q.r * Math.sin(q.nu));
  lamp(K, X, [F.x, F.y, F.z], 0.5); K.label("Нар (фокус)", [F.x, F.y + 0.95, F.z]);
  const gb = globe(G, K, D, { r: RE, at: [F.x + A, F.y, F.z], tilt: 23.44, stand: false, amb: 0.2,
    tag: "Дэлхий — тэнхлэг нь огторгуйд нэг чиглэлд (Алтан гадас руу) 23.44° хазайсан хэвээр; хэмжээ масштабгүй" });
  gb.g.rotation.y = -12.94 * D2R;   // зуны туйлд хойд туйл Нар руу хазайна
  const eA = new T.Object3D(); K.root.add(eA); const lE = K.label("Дэлхий", eA, { cls: "hot" });
  const orb = K.trace(NO, "#93c5fd", 0.016), mon = K.inst(K.ballGeo(), 12, { glow: true }), kp = K.inst(K.ballGeo(), 6, { glow: true });
  const aps = K.trace(2, "#f87171", 0.009), eqL = K.trace(2, "#4ade80", 0.008), soL = K.trace(2, "#facc15", 0.008);
  const KA = KEYP.map(() => { const o = new T.Object3D(); K.root.add(o); return o; }), KL = KEYP.map((k, i) => K.label(k[0], KA[i], { wide: i % 3 !== 0 }));
  const ctr = new T.Mesh(K.ballGeo(), X.mat("#cbd5e1")); ctr.scale.setScalar(0.06); K.root.add(ctr); K.label("Эллипсийн төв", ctr, { wide: true });
  X.tag(ctr, "Эллипсийн төв — Нар (фокус) төвөөс a·e зайд шилжсэн");
  const armH = K.rod(0.03, "#94a3b8", { m: 0.8 }), armV = K.rod(0.025, "#94a3b8", { m: 0.8 }); K.root.add(armH, armV);
  const beam = K.beam([F.x, F.y, F.z], [F.x + A, F.y, F.z], { c: "#fde047", r: 0.018, op: 0.75 }), vel = G.arrow([0, 0, 0], [1, 0, 0], "#22c55e", 0.035);
  X.tag(vel.g.children[0], "Тойрог замын хурдны вектор — урт нь хурдтай пропорциональ");
  // Кеплерийн секторын хавтан: урьдчилан үүсгэсэн BufferGeometry (Нар + NS + 1 оройн цэг)
  function fan(hex) {
    const g = new T.BufferGeometry(), p = new Float32Array((NS + 2) * 3), n = new Float32Array((NS + 2) * 3), ix = [];
    for (let i = 0; i < NS; i++) ix.push(0, i + 1, i + 2); for (let i = 0; i < NS + 2; i++) n[i * 3 + 1] = 1;
    g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("normal", new T.BufferAttribute(n, 3)); g.setIndex(ix);
    const m = new T.Mesh(g, K.own(hex, { op: 0.5, side: true, e: hex, ei: 0.45 })); m.renderOrder = 2; K.root.add(m); return m;
  }
  const FM = [fan("#f43f5e"), fan("#38bdf8")], FA = [new T.Object3D(), new T.Object3D()]; K.root.add(FA[0], FA[1]);
  const FL = [K.label("", FA[0]), K.label("", FA[1])];
  FM.forEach((m, i) => X.tag(m, `Сектор ${i + 1} — радиус-векторын ${i ? "хоёр" : "нэг"} дэх хугацааны мужид зурсан талбай`));
  const bd = G.board(1024, 640, { w: 4.4, at: [5.5, 0, 1.0], tilt: -0.95, title: "Тойрог замын хэмжилтийн самбар" });
  const _v = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3(), EP = new T.Vector3(), SV = new T.Vector3();
  function setFan(i, t0, t1) {
    const m = FM[i], p = m.geometry.attributes.position.array, e = ec(), ab = Math.PI * Math.sqrt(1 - e * e); let a = 0, L = 0, px = 0, pz = 0, n0 = 0, n1 = 0;
    p[0] = F.x; p[1] = F.y; p[2] = F.z;
    for (let k = 0; k <= NS; k++) { const q = kep(t0 + (t1 - t0) * k / NS, e), x = q.r * Math.cos(q.nu), z = -q.r * Math.sin(q.nu);
      p[k * 3 + 3] = F.x + A * x; p[k * 3 + 4] = F.y; p[k * 3 + 5] = F.z + A * z; if (k) { a += 0.5 * Math.abs(px * z - pz * x); L += Math.hypot(x - px, z - pz); } else n0 = q.nu;
      n1 = q.nu; px = x; pz = z; if (k === NS >> 1) FA[i].position.set(F.x + A * x * 0.62, F.y + 0.08, F.z + A * z * 0.62); }
    m.geometry.attributes.position.needsUpdate = true; m.geometry.computeBoundingSphere();
    fans[i] = { pct: a / ab * 100, arc: L * MKM, dnu: (((n1 - n0) * R2D) % 360 + 360) % 360, t0, t1 };
    FL[i].set(`S${i ? "₂" : "₁"} = ${nf(fans[i].pct, 2)} %`);
  }
  function sectors() {
    const s = P.sec || "pa", dt = +P.dt || 30, e = ec(), on = s !== "off"; FM.forEach((m) => (m.visible = on)); FL.forEach((l) => l.show(on));
    if (!on) { fans[0] = fans[1] = null; return; }
    (s === "eq" ? [tOfLs(0, e), tOfLs(180, e)] : [tOfNu(0, e), tOfNu(Math.PI, e)]).forEach((t, i) => setFan(i, t - dt / 2, t + dt / 2));
  }
  function build() {
    const e = ec(), pts = []; for (let k = 0; k <= NO; k++) pts.push(at(kep(1 + k / NO * YR, e), new T.Vector3())); orb.set(pts);
    for (let m = 0, d = 1; m < 12; d += MD[m], m++) { at(kep(d, e), _v); mon.set(m, _v.x, _v.y, _v.z, 0.055); }
    KEYP.forEach((k, i) => { at(kep(keyT(i, e), e), _v); kp.set(i, _v.x, _v.y, _v.z, 0.1); kp.color(i, k[2]); KA[i].position.set(_v.x + (i === 0 ? 1.0 : i === 3 ? -1.0 : 0), _v.y + (i % 3 ? 0.42 : -0.25), _v.z); });
    const PP = (t) => at(kep(t, e), new T.Vector3());
    aps.set([PP(tOfNu(0, e)), PP(tOfNu(Math.PI, e))]); eqL.set([PP(tOfLs(0, e)), PP(tOfLs(180, e))]); soL.set([PP(tOfLs(90, e)), PP(tOfLs(270, e))]);
    ctr.position.set(F.x - A * e, F.y, F.z);
    TH = []; for (let k = 0; k <= 73; k++) { const t = 1 + k * 5; TH.push([t, +kep(t, e).v.toFixed(4)]); }
    X.plotSet(1, TH); sectors(); plotM();
  }
  function update() {
    const e = ec(), q = kep(st.T, e); at(q, EP); gb.g.position.copy(EP); SV.subVectors(F, EP).normalize(); gb.setSun(SV);
    at(kep(st.T - 0.5, e), _a); at(kep(st.T + 0.5, e), _b); _b.sub(_a).normalize();
    _a.copy(EP).addScaledVector(_b, RE + 0.04); _v.copy(_a).addScaledVector(_b, 0.045 * q.v); vel.set(_a, _v); beam.set(F, EP);
    const y0 = F.y - 0.95; _a.set(F.x, y0, F.z); _v.set(EP.x, y0, EP.z); K.seg(armH, _a, _v, 0.03); _a.set(EP.x, EP.y - RE, EP.z); K.seg(armV, _v, _a, 0.025); eA.position.set(EP.x, EP.y + RE + 0.35, EP.z);
    cur = Object.assign(q, { e, T: st.T, sea: SEAS[Math.floor(q.Ls / 90) % 4] }); lE.set(`Дэлхий · ${dateOf(st.T)}`); bDirty = true;
  }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, q = cur, e = q.e; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#f8fafc"; c.font = FNT(36, 800); c.fillText(textFit(c, `${dateOf(q.T)} · ${q.sea} (хойд хагас)`, W - 36), 18, 36);
    const rows = [["Нар хүртэл r", `${nf(q.r * MKM, 2)} сая км (${nf(q.r, 4)} АН)`], ["Хурд (vis-viva)", `${nf(q.v, 2)} км/с`], ["Нарны харагдах диаметр", `${nf(q.dia, 2)}′`],
      ["Нарны уртраг Ls", `${nf(q.Ls, 1)}°`], ["Хазгай e", `${nf(e, 4)}${exN() > 1 ? ` (бодитоос ×${exN()})` : " (бодит)"}`]];
    c.font = FNT(27, 700); rows.forEach(([a, b], i) => { const y = 86 + i * 37; c.fillStyle = "#94a3b8"; c.fillText(a, 18, y); c.fillStyle = "#fde68a"; c.fillText(textFit(c, b, W - 420), 400, y); });
    const gx = 64, gy = 284, gw = W - 92, gh = 196, vs = TH.map((p) => p[1]), v0 = Math.min(...vs), v1 = Math.max(...vs), pd = (v1 - v0) * 0.15 || 0.1;
    const xs = (t) => gx + (t - 1) / YR * gw, ys = (v) => gy + gh - (v - v0 + pd) / (v1 - v0 + 2 * pd) * gh;
    c.fillStyle = "#1e293b"; c.fillRect(gx, gy, gw, gh); c.strokeStyle = "#475569"; c.lineWidth = 1; c.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);
    c.font = FNT(20, 800); c.textAlign = "center"; c.textBaseline = "top";
    KEYP.forEach((k, i) => { const x = xs(keyT(i, e)); c.strokeStyle = k[2]; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(x, gy); c.lineTo(x, gy + gh); c.stroke(); c.setLineDash([]);
      c.fillStyle = k[2]; c.fillText(k[3], x, gy + gh + 4); });
    c.strokeStyle = "#60a5fa"; c.lineWidth = 3; c.beginPath(); TH.forEach(([t, v], i) => (i ? c.lineTo(xs(t), ys(v)) : c.moveTo(xs(t), ys(v)))); c.stroke();
    c.fillStyle = "#f43f5e"; c.beginPath(); c.arc(xs(q.T), ys(q.v), 8, 0, TAU); c.fill();
    c.fillStyle = "#cbd5e1"; c.textAlign = "left"; c.textBaseline = "bottom"; c.fillText(`v, км/с: ${nf(v1, 2)} (дээд) … ${nf(v0, 2)} (доод)`, gx + 6, gy - 4);
    const L4 = seasL(e); c.font = FNT(25, 700); c.textBaseline = "middle"; c.fillStyle = "#e2e8f0";
    c.fillText(textFit(c, `Улирал (хоног): хавар ${nf(L4[0], 1)} · зун ${nf(L4[1], 1)} · намар ${nf(L4[2], 1)} · өвөл ${nf(L4[3], 1)}`, W - 36), 18, H - 64);
    c.fillStyle = "#fde68a"; c.fillText(textFit(c, `Хавар + зун − (намар + өвөл) = ${sg(L4[0] + L4[1] - L4[2] - L4[3], 1)} хоног · одны жил ${nf(YR, 3)} хоног`, W - 36), 18, H - 28); bd.dirty();
  }
  function rec(row, data) { X.row(row); st.recs.push(data); if (st.recs.length > 60) st.recs.shift(); }
  function plotM() {
    const ex = exN(), pts = st.recs.filter((r) => (r[0] === 0 && r[2] === ex) || (r[0] === 1 && r[3] === ex)).map((r) => (r[0] === 0 ? [r[1], r[3]] : [r[2], +kep(r[2], E0 * ex).v.toFixed(4)]));
    X.plotSet(0, pts.sort((a, b) => a[0] - b[0]));
  }
  const vRow = (q) => [dateOf(q.T), nf(q.Ls, 1), nf(q.r * MKM, 2), nf(q.v, 2), `${nf(q.dia, 2)}′`];
  function score() {
    const R = st.recs, K1 = R.filter((r) => r[0] === 1), P0 = R.filter((r) => r[0] === 0), S2 = R.filter((r) => r[0] === 2);
    const pe = K1.filter((r) => r[1] === 0).pop(), ap = pe ? K1.filter((r) => r[1] === 3 && r[3] === pe[3]).pop() : null, c1 = !!(pe && ap);
    let d1 = ""; if (c1) { const e = E0 * pe[3], qp = kep(pe[2], e), qa = kep(ap[2], e);
      d1 = ` — r ${nf(qp.r * MKM, 2)} / ${nf(qa.r * MKM, 2)} сая км, v ${nf(qp.v, 2)} / ${nf(qa.v, 2)} км/с; vп/vа = ${nf(qp.v / qa.v, 4)} ≈ rа/rп = ${nf(qa.r / qp.r, 4)}`; }
    const s2 = S2.filter((r) => Math.abs(r[4] - r[5]) <= 0.01 * Math.max(r[4], 1e-9)).pop(), c2 = !!s2;
    let se = null; for (const ex of EXS) { const t = [1, 2, 4, 5].map((i) => K1.filter((r) => r[1] === i && r[3] === ex).pop()); if (t.every(Boolean)) { const T4 = t.map((r) => r[2]);
      se = { ex, L: T4.map((a, i) => dYR(a, T4[(i + 1) % 4])) }; } }
    const c3 = !!se && se.L[0] + se.L[1] > se.L[2] + se.L[3], c4 = st.acc >= 365, c5 = P0.length >= 6;
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Перигели ба афелийг бүртгэж зай, хурдыг харьцуулсан (25)${d1}<br>` +
      `${ok(c2)} Кеплерийн 2-р хууль: тэнцүү хугацааны хоёр секторын талбай ≤ 1 % зөрүүтэй (20)${s2 ? ` — ${nf(s2[4], 3)} % ба ${nf(s2[5], 3)} % (${nf(s2[2], 0)} хоног, онол ${nf(s2[2] / YR * 100, 3)} %)` : ""}<br>` +
      `${ok(c3)} Дөрвөн улирлын уртыг тэнцэх ба туйлын өдрөөр хэмжсэн, хавар + зун > намар + өвөл (25)` +
      `${se ? ` — ${se.L.map((v, i) => `${SEAS[i]} ${nf(v, 1)}`).join(", ")} хоног (e ×${se.ex})` : ""}<br>` +
      `${ok(c4)} Дэлхийг нэг бүтэн тойрог (≥ 365 хоног) явуулсан (15) — ${nf(st.acc, 0)} хоног<br>${ok(c5)} ≥ 6 байрлалд зай, хурдыг бүртгэсэн (15) — ${P0.length}<br>` +
      "Лавлах: a = 149.6 сая км, e = 0.0167; перигели ≈ 1-р сарын 3 (147.1 сая км, 30.29 км/с), афели ≈ 7-р сарын 4 (152.1 сая км, 29.29 км/с); бодит улирал: хавар 92.8, зун 93.6, " +
      "намар 89.8, өвөл 89.0 хоног; одны жил 365.256, халуун орны (тропик) жил 365.242 хоног.");
    X.step(5);
  }
  const pAct = () => X.act("run", { n: st.run ? "Зогсоох" : "Эргүүлэх", icon: st.run ? "pause" : "play", on: st.run });
  build(); update();
  return {
    title: "Дэлхийн тойрог зам: перигели, афели, Кеплерийн 2-р хууль, улирлын урт",
    goal: "Нар–Дэлхийн 3D загвараар тойрог замын <b>эллипс</b>, <b>перигели</b> ба <b>афели</b>-гийн зай, <b>тойрог замын хурд</b>-ыг хэмжих; тэнцүү хугацааны секторуудын талбайг харьцуулж " +
      "<b>Кеплерийн 2-р хууль</b>-ийг батлах; тэнцэх ба туйлын өдрүүдийн байрлал, улирал ба <b>жилийн урт</b>-ыг тодорхойлох.",
    kit: ["Орери: Нарны чийдэн (фокус), гартай Дэлхийн бөмбөрцөг (23.44°)", "Тойрог замын эллипс, сар бүрийн 1-ний тэмдэг", "Перигели–афели (апсид), тэнцэх ба туйлын шугам",
      "Кеплерийн секторын тунгалаг хавтан (2)", "Хурдны сум, радиус-вектор", "Хэмжилтийн самбар (r, v, Нарны диаметр) — хэмжээ, зай масштабгүй"],
    theory: "Дэлхий Нарыг <b>эллипс</b> замаар тойрно: их хагас тэнхлэг a = 149.6 сая км (1 АН), <b>хазгай e = 0.0167</b>, Нар эллипсийн нэг <b>фокус</b>-т (Кеплерийн 1-р хууль). " +
      "r = a(1 − e cos E), M = E − e sin E = 2π(t − t<sub>п</sub>)/P.<br><b>Перигели</b> (1-р сарын 3 орчим) r = a(1 − e) = 147.1 сая км; <b>афели</b> (7-р сарын 4 орчим) r = a(1 + e) = 152.1 сая км.<br>" +
      "<b>Кеплерийн 2-р хууль:</b> радиус-вектор тэнцүү хугацаанд тэнцүү талбай зурна (r²·dν/dt = const) → Нарт ойр үед хурдан. <b>v² = GM☉(2/r − 1/a)</b>: 30.29 ба 29.29 км/с.<br>" +
      "Тэнхлэг огторгуйд тогтвортой 23.44° хазайсан тул <b>өдөр шөнө тэнцэх</b> (3/20, 9/22) ба <b>туйлын</b> (6/21, 12/21) өдрүүд үүснэ; улирал нь Нараас холдохоос биш, тэнхлэгийн хазайлтаас болно. " +
      "Хойд хагасын хавар + зун ≈ 186 хоног — Дэлхий афелийн орчим удаан явдаг.",
    safety: "Компьютерийн загвар. Нар руу шууд, дуран, бинокль, камераар хэзээ ч бүү хар — Нарны харагдах диаметрийг зөвхөн тусгай шүүлтүүр эсвэл проекцын аргаар (цаасан дэлгэц дээр) хэмжинэ.",
    steps: ["«Эргүүлэх»-ээр Дэлхийг тойрог замаар явуулж, хурд ба Нар хүртэлх зай хэрхэн өөрчлөгдөхийг самбараас ажиглана.",
      "«Дараагийн цэг»-ээр перигели, афели, тэнцэх ба туйлын өдрүүдэд очиж бүртгэнэ (огноо, зай, хурд).",
      "Хазгайг ×10 эсвэл ×20 болгож перигели, афелийн орчмын секторуудыг харьцуулна — «Секторын талбай бүртгэх».",
      "Жилийн туршид ≥ 6 байрлалд «Байрлал бүртгэх» — графикт хурдны муруйг гаргана.", "Хавар + зун ба намар + өвлийн уртыг харьцуулж, нэг бүтэн тойрог (≥ 365 хоног) явуулна.",
      "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "doy", n: "Огноо (жилийн өдөр)", u: "", min: 1, max: 365, step: 1, v: 172 },
      { k: "ex", n: "Тойрог замын хазгай", opts: [[1, "Бодит (e = 0.0167)"], [10, "×10 (e = 0.167)"], [20, "×20 (e = 0.334)"]], v: 1 },
      { k: "sec", n: "Кеплерийн секторууд", opts: [["pa", "Перигели ба афелийн орчим"], ["eq", "Хавар, намрын тэнцэх өдрийн орчим"], ["off", "Нуух"]], v: "pa" },
      { k: "dt", n: "Секторын хугацаа", u: "хоног", min: 10, max: 60, step: 5, v: 30 },
      { k: "spd", n: "Хурд (хоног / сек)", u: "хоног/с", min: 5, max: 60, step: 5, v: 20 },
    ],
    actions: [{ k: "run", n: "Эргүүлэх", icon: "play", pri: true }, { k: "next", n: "Дараагийн цэг", icon: "arrow" }, { k: "rec", n: "Байрлал бүртгэх", icon: "rec" },
      { k: "sect", n: "Секторын талбай бүртгэх", icon: "plus" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Жилийн өдөр", y: "Хурд v, км/с", type: "both", xr: [0, 366], series: [{ n: "Хэмжсэн", c: "#dc2626" }, { n: "vis-viva (онол)", c: "#2563eb" }] },
    cols: ["Цэг", "Огноо", "Ls, °", "r, сая км", "v, км/с", "Нарны диаметр", "Тэмдэглэл"],
    view: K.view(SM ? { w: 10.4, h: 7.4, target: [-0.9, 2.5, 0], dir: [0, 0.95, 1] } : { w: 13.4, h: 7.4, target: [1.2, 2.3, 0.2], dir: [0, 0.95, 1] }),
    reset() { st.seed = seed0(); st.T = +P.doy || 172; st.run = false; st.acc = 0; st.recs = []; X.clearRows(); X.result(null); pAct(); build(); update(); },
    onParam(k) {
      if (k === "doy") { st.T = +P.doy || 1; update(); } else if (k === "ex") { build(); update(); X.step(2); } else if (k === "sec" || k === "dt") { sectors(); X.step(2); }
      bDirty = true;
    },
    onAction(k) {
      const ex = exN();
      if (k === "run") { st.run = !st.run; pAct(); if (st.run) X.step(0); }
      else if (k === "next") {
        const e = ec(); let bi = 0, bd2 = 1e9; for (let i = 0; i < 6; i++) { let d = dYR(st.T, keyT(i, e)); if (d < 0.05) d += YR; if (d < bd2) { bd2 = d; bi = i; } }
        const pv = st.recs.filter((r) => r[0] === 1 && r[3] === ex).pop(); st.T += bd2; if (st.T >= 1 + YR) st.T -= YR; st.acc += bd2;
        X.setParam("doy", clamp(Math.round(st.T), 1, 365)); update();
        rec([KEYP[bi][0], ...vRow(cur), pv ? `${KEYP[pv[1]][3]} → ${KEYP[bi][3]}: ${nf(dYR(pv[2], st.T), 1)} хоног` : "—"], [1, bi, +st.T.toFixed(3), ex]);
        plotM(); X.step(1); X.note(`${KEYP[bi][0]}: ${dateOf(st.T)}, ${nf(cur.r * MKM, 2)} сая км, ${nf(cur.v, 2)} км/с`);
        const sl = [1, 2, 4, 5].every((i) => st.recs.some((r) => r[0] === 1 && r[1] === i && r[3] === ex)); if (sl) X.step(4); }
      else if (k === "rec") { const R = rx(hash(st.seed, st.recs.length + 7)), q = cur, vm = q.v + (R() - 0.5) * 0.04, dm = q.dia + (R() - 0.5) * 0.04;
        rec(["Байрлал", dateOf(q.T), nf(q.Ls, 1), nf(q.r * MKM, 2), nf(vm, 2), `${nf(dm, 2)}′`, `e = ${nf(q.e, 4)}`], [0, +q.T.toFixed(3), ex, +vm.toFixed(4), +dm.toFixed(4)]);
        plotM(); X.step(3); }
      else if (k === "sect") { if (!fans[0] || !fans[1]) { X.note("Секторуудыг харуулна уу («Кеплерийн секторууд»)", true); return; }
        const [a, b] = fans, th = (+P.dt || 30) / YR * 100, si = P.sec === "eq" ? 1 : 0;
        rec(["Кеплер II", `${nfi(+P.dt || 30)} хоног · ${si ? "тэнцэх өдрүүд" : "перигели / афели"}`, `Δν ${nf(a.dnu, 1)}° / ${nf(b.dnu, 1)}°`, `нум ${nf(a.arc, 1)} / ${nf(b.arc, 1)}`,
          `S ${nf(a.pct, 3)} / ${nf(b.pct, 3)} %`, `онол ${nf(th, 3)} %`, `e = ${nf(ec(), 4)}`], [2, ex, +P.dt || 30, si, +a.pct.toFixed(5), +b.pct.toFixed(5)]);
        X.step(2); X.note(`Талбай ${nf(a.pct, 3)} % ба ${nf(b.pct, 3)} % — нумын урт ${nf(a.arc, 1)} ба ${nf(b.arc, 1)} сая км`); }
      else if (k === "res") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05);
      if (st.run) { const d = dt * (+P.spd || 20); st.T += d; st.acc += d; if (st.T >= 1 + YR) st.T -= YR; gb.spin.rotation.y += dt * 2.5; update();
        if ((sAc += dt) >= 0.25) { sAc = 0; X.setParam("doy", clamp(Math.round(st.T), 1, 365)); } }
      if ((bAc += dt) >= (st.run ? 0.2 : 0.1) && bDirty) { bAc = 0; bDirty = false; drawBoard(); }
    },
    read: () => { const q = cur; return [["Огноо", `${dateOf(q.T)} (${nf(q.T, 1)}-р өдөр)`], ["Улирал (хойд хагас)", q.sea], ["Нар хүртэл", `${nf(q.r * MKM, 2)} сая км (${nf(q.r, 4)} АН)`],
      ["Тойрог замын хурд", nf(q.v, 2), "км/с"], ["Нарны харагдах диаметр", nf(q.dia, 2), "′"], ["Сектор S₁ / S₂", fans[0] && fans[1] ? `${nf(fans[0].pct, 3)} / ${nf(fans[1].pct, 3)} %` : "—"],
      ["Ажигласан хугацаа", nf(st.acc, 0), "хоног"]]; },
    busy: () => st.run,
    snap: () => pack({ seed: st.seed, T: +st.T.toFixed(4), run: st.run ? 1 : 0, acc: +st.acc.toFixed(3), recs: st.recs }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.T = num(s.T, 1, 1 + YR, st.T); st.run = !!s.run; st.acc = num(s.acc, 0, 1e7, 0);
      const ex = (v) => oneOf(v, EXS, 1);
      st.recs = arrIn(s.recs, 60).filter((r) => (r[0] === 0 ? r.length >= 5 : r[0] === 1 ? r.length >= 4 : r[0] === 2 && r.length >= 6)).map((r) => (r[0] === 0
        ? [0, num(r[1], 1, 1 + YR, 1), ex(r[2]), num(r[3], 0, 100, 0), num(r[4], 0, 100, 0)] : r[0] === 1 ? [1, Math.round(num(r[1], 0, 5, 0)), num(r[2], 1, 1 + YR, 1), ex(r[3])]
          : [2, ex(r[1]), num(r[2], 1, 100, 30), Math.round(num(r[3], 0, 1, 0)), num(r[4], 0, 100, 0), num(r[5], 0, 100, 0)]));
      pAct(); build(); update();
    },
    dispose() { FM.forEach((m) => m.geometry.dispose()); },
  };
};

/* ======================= grav — таталцлын хурдатгал, гравиметр ======================= */
const OMG = 7.292115e-5, GME = 3.986004418e14, RE6 = 6371000, GCN = 6.674e-11, HREF = 1500, DENS = [2, 2.67, 3];
const somig = (f) => { const s = Math.sin(f * D2R) ** 2; return 9.7803267715 * (1 + 0.001931851353 * s) / Math.sqrt(1 - 0.0066943800229 * s); };
// геоидын өндөр N (м) — гол аномалиудыг Гауссын толбоор ойролцоолсон СУРГАЛТЫН БҮДҮҮВЧ: [уртраг, өргөрөг, далайц, σ°]
const GEOB = [[78, 5, -106, 17], [147, -4, 80, 20], [-20, 58, 62, 18], [-150, -72, -55, 18], [-85, 60, -48, 13], [-72, -15, 32, 13], [15, -40, 28, 18], [-120, 12, -38, 20], [40, 32, 18, 18]];
let GEO = null;
const geoidN = (lon, lat) => { let s = 0; for (const [lo, la, a, w] of GEOB) { const d = hav([lon, lat], [lo, la]) / KMD; s += a * Math.exp(-0.5 * (d / w) ** 2); } return s; };
const geoGrid = () => { if (GEO) return GEO; const g = grid(360, 180); for (let j = 0; j < 180; j++) for (let i = 0; i < 360; i++) g.a[j * 360 + i] = geoidN(-179.5 + i, 89.5 - j); return (GEO = g); };
const nCol = (v) => cmap("div", clamp(-v / 110, -1, 1));
const corr = (a, b) => { const n = a.length; if (n < 3) return NaN; const ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n; let sab = 0, sa = 0, sb = 0;
  for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return sa > 0 && sb > 0 ? sab / Math.sqrt(sa * sb) : 0; };
M.grav = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, R0 = 2.0, AT = [-4.4, 3.0, -0.6], LON = 105, BX = [3.6, 0, -0.9], BW = 6, BD = 2.4, SX = BW / 2000;
  const st = { seed: seed0(), rev: false, recs: [] };
  let body = null, topo = null, bb = null, cur = {}, bDirty = false, bAc = 1, pot = null, est = null;
  const task = () => (P.task === "field" ? "field" : "lat"), rho = () => oneOf(+P.dens, DENS, 2.67), lay = () => oneOf(P.layer, ["relief", "geoid", "potato"], "relief");
  /* ---- бөмбөрцөг, геоид ---- */
  const gb = globe(G, K, D, { r: R0, at: AT, tilt: 0, paint: (c, W, H) => paint(c, W, H) });
  gb.spin.rotation.y = (-20 - LON) * D2R;
  function paint(c, W, H) {
    c.drawImage(earthBase(D, W, H), 0, 0, W, H); if (lay() === "relief") return;
    c.globalAlpha = 0.8; c.imageSmoothingEnabled = true; c.drawImage(rasterize(geoGrid(), (v) => nCol(v), { slot: "gglb-geoid" }), 0, 0, W, H); c.globalAlpha = 1;
    c.strokeStyle = "rgba(15,23,42,.75)"; c.lineWidth = 1.5 * W / 2048; c.beginPath(); for (const p of landPolys(D)) ring(c, p, W, H); c.stroke();
  }
  X.tag(gb.mesh, "Дэлхийн бөмбөрцөг — дарж өргөргийг сонгоно", () => { const q = pickLL(G, gb); if (!q || task() !== "lat") return; X.setParam("lat", clamp(Math.round(q[1]), -90, 90)); upd(); X.step(0); });
  function potato() {
    if (pot) return pot; const g = new T.SphereGeometry(R0, 96, 64), p = g.attributes.position, col = new Float32Array(p.count * 3), L0 = G.lin;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k) / R0, y = p.getY(k) / R0, z = p.getZ(k) / R0, n = geoidN(Math.atan2(-z, x) * R2D, Math.asin(clamp(y, -1, 1)) * R2D), s = R0 * (1 + n * 0.0009), c = nCol(n);
      p.setXYZ(k, x * s, y * s, z * s); col[k * 3] = L0[clamp(Math.round(c[0]), 0, 255)]; col[k * 3 + 1] = L0[clamp(Math.round(c[1]), 0, 255)]; col[k * 3 + 2] = L0[clamp(Math.round(c[2]), 0, 255)]; }
    g.setAttribute("color", new T.BufferAttribute(col, 3)); g.computeVertexNormals(); const m = K.own("#ffffff", { r: 0.75 }); m.vertexColors = true;
    pot = new T.Mesh(g, m); gb.spin.add(pot); X.tag(pot, "Геоид — далайн дундаж түвшний тэгш потенциалын гадарга (N-ийг ≈ 5 700 дахин томруулсан бүдүүвч)"); return pot;
  }
  const tm = new T.Mesh(K.ballGeo(), X.mat("#e2e8f0", { m: 0.6, r: 0.3 })); tm.scale.setScalar(0.12); K.root.add(tm); X.tag(tm, "Сорилын бие — түүнд үйлчлэх хурдатгалын сумнууд");
  const lT = K.label("", tm, { cls: "hot" }), mk = gb.marker(0, LON, "#f43f5e", R0 * 0.035);
  const aG = G.arrow([0, 0, 0], [0, 1, 0], "#ef4444", 0.045), aC = G.arrow([0, 0, 0], [1, 0, 0], "#f59e0b", 0.04), aR = G.arrow([0, 0, 0], [0, -1, 0], "#22c55e", 0.05);
  X.tag(aG.g.children[0], "Таталцал GM/r² — Дэлхийн төв рүү (улаан)"); X.tag(aC.g.children[0], "Төвөөс зугтах хурдатгал ω²r·cos φ — тэнхлэгээс гадагш, ×100 томруулсан (улбар шар)");
  X.tag(aR.g.children[0], "Хүндийн хүч g = таталцал + төвөөс зугтах (ногоон); утсан тэнхлэгийн чиглэл");
  const rad = K.trace(2, "#94a3b8", 0.01);
  /* ---- геологийн блок, профайл ---- */
  const LAY = [{ h: 0.7, color: "#8b8178", name: "Гранит суурь", pat: "granite" }, { h: 0.5, color: "#6b6f74", name: "Занар", pat: "shale" },
    { h: 0.95, color: "#c9a26b", name: "Элсэн чулуу, хурдас", pat: "sand" }], BH = LAY.reduce((s, q) => s + q.h, 0), TR = Math.min(BH * 0.4, 1.2);
  const blk = G.block({ at: BX, w: BW, d: BD, layers: LAY, top: grid(65, 9, 1500, 1) });
  const ySurf = (x) => BX[1] + BH - TR + (topo(x) - bb.mn) / ((bb.mx - bb.mn) || 1) * TR, wx = (x) => BX[0] + x * SX;
  const gmod = K.sculpt("gg-gravm", (s) => s.cyl(0.2, 0.22, 0.04, 0, 0, 0, "#334155").box(0.3, 0.26, 0.3, 0, 0.04, 0, "#e5e7eb").cyl(0.05, 0.05, 0.08, 0, 0.3, 0, "#f97316")
    .box(0.22, 0.03, 0.03, 0, 0.4, 0, "#1f2937")); gmod.scale.setScalar(1.5); K.root.add(gmod); X.tag(gmod, "Гравиметр — пүршний суналтаар g-ийн өөрчлөлтийг 0.01 мГал нарийвчлалтай хэмжинэ");
  const lG = K.label("", gmod, { cls: "hot" }), line = K.trace(64, "#facc15", 0.014), sta = K.inst(K.ballGeo(), 41, { glow: true });
  const bm = new T.Mesh(K.ballGeo(), K.own("#f97316", { op: 0.62, e: "#f97316", ei: 0.7 })); bm.material.depthTest = false; bm.renderOrder = 6; K.root.add(bm);
  const em = new T.Mesh(K.ballGeo(), K.own("#22d3ee", { op: 0.8, e: "#22d3ee", ei: 0.9 })); em.material.depthTest = false; em.renderOrder = 7; em.scale.setScalar(0.07); K.root.add(em);
  const lB = K.label("Далд бие", bm, { wide: true }), lEs = K.label("Тооцсон төв", em, { wide: true });
  const bd = G.board(1024, 640, { w: 4.2, at: [-0.9, 0, 2.9], tilt: -1.0, title: "Гравиметрийн самбар" });
  const dgB = (x, h) => { const zs = body.z + (h - HREF), r2 = (x - body.x0) ** 2 + zs * zs; return 4 / 3 * Math.PI * GCN * body.dr * body.R ** 3 * zs / r2 ** 1.5 * 1e5; };
  const obs = (x) => { const h = topo(x), dh = h - HREF; return -0.3086 * dh + 0.04193 * 2.67 * dh + dgB(x, h); };
  const boug = (go, h, r) => go + 0.3086 * (h - HREF) - 0.04193 * r * (h - HREF);
  function mkField() {
    const R = rx(hash(st.seed, 41)), ph = R() * TAU, p2 = R() * TAU, a1 = 22 + 14 * R(), a2 = 8 + 8 * R(), sl = (R() - 0.5) * 0.03, pos = R() < 0.7;
    topo = (x) => HREF + a1 * Math.sin(x / 330 + ph) + a2 * Math.sin(x / 120 + p2) + sl * x;
    body = { x0: Math.round((R() - 0.5) * 100) * 10, z: Math.round(200 + 200 * R()), R: Math.round(110 + 60 * R()), dr: pos ? Math.round(600 + 500 * R()) : -Math.round(300 + 200 * R()) };
    body.R = Math.min(body.R, body.z - 60);
    const g = grid(65, 9, 0, 1); for (let j = 0; j < 9; j++) for (let i = 0; i < 65; i++) g.a[j * 65 + i] = topo(-1000 + 2000 * i / 64) + 5 * (j - 4) / 4 * Math.sin(i * 0.3);
    const s = gstats(g); bb = { mn: s.min, mx: s.max }; blk.set({ top: g });
    const pts = []; for (let i = 0; i <= 64; i++) { const x = -1000 + i * 2000 / 64; pts.push([wx(x), ySurf(x) + 0.02, BX[2]]); } line.set(pts);
    const yD = BX[1] + BH - TR + (HREF - bb.mn) / ((bb.mx - bb.mn) || 1) * TR; bm.position.set(wx(body.x0), yD - body.z * SX, BX[2]); bm.scale.setScalar(body.R * SX);
    bb.yD = yD;
  }
  function stations() {
    const S = last(); for (let i = 0; i < 41; i++) { const x = -1000 + i * 50, q = S.get(x); if (q == null) { sta.hide(i); continue; }
      sta.set(i, wx(x), ySurf(x) + 0.05, BX[2], 0.05); const v = boug(q, topo(x), rho()); sta.color(i, v > 0.05 ? "#ef4444" : v < -0.05 ? "#3b82f6" : "#e5e7eb"); }
  }
  const last = () => { const m = new Map(); for (const r of st.recs) if (r[0] === 1) m.set(r[1], r[2]); return m; };
  function upd() {
    const f = clamp(+P.lat || 0, -90, 90), h = clamp(+P.h || 0, 0, 9000), cf = Math.cos(f * D2R), sf = Math.sin(f * D2R), ux = Math.cos(20 * D2R), uz = Math.sin(20 * D2R), k = 0.14;
    const c0 = new T.Vector3(...AT), d = new T.Vector3(ux * cf, sf, uz * cf), hh = new T.Vector3(ux, 0, uz), p = c0.clone().addScaledVector(d, R0 * 1.75), r = RE6 + h;
    const gn = GME / r ** 2, ac = OMG * OMG * r * cf, g = somig(f) - 3.086e-6 * h; tm.position.copy(p);
    const e1 = p.clone().addScaledVector(d, -gn * k), e2 = p.clone().addScaledVector(hh, ac * 100 * k), e3 = e1.clone().addScaledVector(hh, ac * 100 * k);
    aG.set(p, e1); aC.set(p, e2); aR.set(p, e3);
    rad.set([c0, p]); mk.position.copy(gb.ll(f, LON, 1.02)); lT.set(`g = ${nf(g, 5)} м/с²`);
    const x = clamp(+P.x || 0, -1000, 1000); gmod.position.set(wx(x), ySurf(x), BX[2]);
    const go = obs(x), N = geoidN(LON, f), lt = task() === "lat"; lG.set(`x = ${sg(x, 0)} м`).show(!lt); lT.show(lt);
    cur = { f, h, g, gn, ac, g0: somig(f), N, x, hx: topo(x), go, gB: boug(go, topo(x), rho()) };
    bm.visible = st.rev; lB.show(st.rev); em.visible = !!est; lEs.show(!!est);
    if (est) em.position.set(wx(est.x0), bb.yD - est.z * SX, BX[2]);
    const pv = lay() === "potato"; if (pv) potato().visible = true; else if (pot) pot.visible = false; gb.mesh.visible = !pv; bDirty = true;
  }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, q = cur; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H); c.textAlign = "left"; c.textBaseline = "middle";
    if (task() === "lat") {
      c.fillStyle = "#f8fafc"; c.font = FNT(32, 800); c.fillText(textFit(c, `g(φ, h): ${latS(q.f)}, h = ${nfi(q.h)} м`, W - 30), 16, 32);
      const x0 = 12, y0 = 64, mw = 740, mh = 370; c.drawImage(earthBase(D, 1024, 512), x0, y0, mw, mh);
      if (lay() !== "relief") { c.globalAlpha = 0.8; c.drawImage(rasterize(geoGrid(), (v) => nCol(v), { slot: "gglb-geoid" }), x0, y0, mw, mh); c.globalAlpha = 1;
        legendBar(c, (v) => nCol(v), -110, 90, 800, 96, 34, 300, "N, м", { color: "#e2e8f0", s: 18 }); }
      else { c.font = FNT(20, 700); c.fillStyle = "#cbd5e1"; ["γ₀ (далайн түвшин):", `90°: ${nf(somig(90), 4)}`, `45°: ${nf(somig(45), 4)}`, `0°: ${nf(somig(0), 4)}`, "м/с²"].forEach((t, i) => c.fillText(t, 770,
        100 + i * 34)); }
      const Mp = map2d(c, { x: x0, y: y0, w: mw, h: mh, bbox: [-180, -90, 180, 90], pad: 0 }); Mp.grat(30, { color: "rgba(255,255,255,.3)" });
      Mp.line([[-180, q.f], [180, q.f]], "#fde047", 2, [10, 8]).pt([LON, q.f], 9, "#f43f5e", "#ffffff");
      c.font = FNT(25, 700); const L1 = [[`g = ${nf(q.g, 5)} м/с² = ${nfi(q.g * 1e5)} мГал`, "#fde68a"], [`γ₀(φ) = ${nf(q.g0, 5)} м/с² · чөлөөт агаар −0.3086·h = ${sg(-0.3086 * q.h, 1)} мГал`, "#e2e8f0"],
        [`Төвөөс зугтах ω²r·cos φ = ${nf(q.ac, 4)} м/с² · геоид N ≈ ${sg(q.N, 0)} м`, "#cbd5e1"], ["Сум: улаан — таталцал, улбар шар — төвөөс зугтах ×100, ногоон — g", "#94a3b8"]];
      L1.forEach(([t, col], i) => { c.fillStyle = col; c.fillText(textFit(c, t, W - 30), 16, 462 + i * 44); });
    } else {
      const r = rho(), S = last(), xs = [...S.keys()].sort((a, b) => a - b), vs = xs.map((x) => boug(S.get(x), topo(x), r));
      c.fillStyle = "#f8fafc"; c.font = FNT(30, 800); c.fillText(textFit(c, `Бугерийн аномали, ρ = ${nf(r, 2)} г/см³ · ${xs.length} станц`, W - 30), 16, 30);
      const gx = 76, gy = 62, gw = W - 100, gh = 250, all = vs.concat(est ? [est.A] : []), lo = Math.min(-0.2, ...all), hi = Math.max(0.2, ...all), pd = (hi - lo) * 0.1;
      const X1 = (x) => gx + (x + 1000) / 2000 * gw, Y1 = (v) => gy + gh - (v - lo + pd) / (hi - lo + 2 * pd) * gh;
      c.fillStyle = "#1e293b"; c.fillRect(gx, gy, gw, gh); c.strokeStyle = "#475569"; c.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);
      c.strokeStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.moveTo(gx, Y1(0)); c.lineTo(gx + gw, Y1(0)); c.stroke();
      c.font = FNT(18, 700); c.fillStyle = "#cbd5e1"; c.textAlign = "right"; for (const v of [lo, 0, hi]) c.fillText(nf(v, 2), gx - 6, Y1(v)); c.textAlign = "left";
      if (est) { c.strokeStyle = "#22d3ee"; c.lineWidth = 2.5; c.setLineDash([8, 6]); c.beginPath();
        for (let k = 0; k <= 80; k++) { const x = -1000 + k * 25, v = est.A / (1 + ((x - est.x0) / est.z) ** 2) ** 1.5; if (k) c.lineTo(X1(x), Y1(v)); else c.moveTo(X1(x), Y1(v)); } c.stroke(); c.setLineDash([]); }
      c.strokeStyle = "#f87171"; c.lineWidth = 2; c.beginPath(); xs.forEach((x, i) => (i ? c.lineTo(X1(x), Y1(vs[i])) : c.moveTo(X1(x), Y1(vs[i])))); c.stroke();
      c.fillStyle = "#ef4444"; xs.forEach((x, i) => { c.beginPath(); c.arc(X1(x), Y1(vs[i]), 5, 0, TAU); c.fill(); });
      c.fillStyle = "#cbd5e1"; c.textBaseline = "top"; c.fillText("мГал", gx + 6, gy + 6); c.textBaseline = "middle";
      const sy = 360, sh = 250, kz = sh / 650, Y2 = (z) => sy + (bb.mx + 20 - z) * kz;   // огтлол: жинхэнэ масштаб (0.4 px/м)
      c.fillStyle = "#57534e"; c.beginPath(); c.moveTo(gx, sy + sh); for (let k = 0; k <= 80; k++) { const x = -1000 + k * 25; c.lineTo(X1(x), Y2(topo(x))); } c.lineTo(gx + gw, sy + sh); c.closePath(); c.fill();
      c.strokeStyle = "#facc15"; c.lineWidth = 3; c.beginPath(); for (let k = 0; k <= 80; k++) { const x = -1000 + k * 25; if (k) c.lineTo(X1(x), Y2(topo(x))); else c.moveTo(X1(x), Y2(topo(x))); } c.stroke();
      c.fillStyle = "#f8fafc"; for (const x of xs) { const y = Y2(topo(x)); c.beginPath(); c.moveTo(X1(x), y - 12); c.lineTo(X1(x) - 6, y - 2); c.lineTo(X1(x) + 6, y - 2); c.closePath(); c.fill(); }
      const px = X1(q.x), py = Y2(q.hx); c.fillStyle = "#f97316"; c.fillRect(px - 7, py - 26, 14, 14);
      const kx = gw / 2000; if (st.rev) { c.strokeStyle = "#fb923c"; c.fillStyle = "rgba(249,115,22,.45)"; c.lineWidth = 2; c.beginPath(); c.ellipse(X1(body.x0), Y2(HREF - body.z), body.R * kx, body.R * kz, 0, 0,
        TAU); c.fill(); c.stroke(); }
      if (est) { const ex = X1(est.x0), ey = Y2(HREF - est.z); c.strokeStyle = "#22d3ee"; c.lineWidth = 3; c.beginPath(); c.moveTo(ex - 12, ey); c.lineTo(ex + 12, ey); c.moveTo(ex, ey - 12); c.lineTo(ex, ey + 12);
        c.stroke(); }
      c.fillStyle = "#cbd5e1"; c.font = FNT(18, 700); c.textBaseline = "bottom"; c.fillText("Огтлол (жинхэнэ масштаб) · 0 … 2 000 м", gx + 6, sy + sh - 6);
    }
    bd.dirty();
  }
  function rec(row, data) { X.row(row); st.recs.push(data); if (st.recs.length > 120) st.recs.shift(); }
  function plot() {
    if (task() === "lat") { const pts = st.recs.filter((r) => r[0] === 0).map((r) => [+(Math.sin(r[1] * D2R) ** 2).toFixed(5), +(r[3] + 3.086e-6 * r[2]).toFixed(6)]).sort((a, b) => a[0] - b[0]);
      const th = []; for (let k = 0; k <= 18; k++) { const f = k * 5; th.push([+(Math.sin(f * D2R) ** 2).toFixed(5), +somig(f).toFixed(6)]); } X.plotSet(0, pts); X.plotSet(1, th); return; }
    const S = last(), r = rho(), xs = [...S.keys()].sort((a, b) => a - b); X.plotSet(0, xs.map((x) => [x, +boug(S.get(x), topo(x), r).toFixed(4)]));
    const th = []; if (est) for (let k = 0; k <= 80; k++) { const x = -1000 + k * 25; th.push([x, +(est.A / (1 + ((x - est.x0) / est.z) ** 2) ** 1.5).toFixed(4)]); } X.plotSet(1, th);
  }
  function chartT() {
    if (task() === "lat") X.chartCfg({ x: "sin²φ", y: "g₀ (далайн түвшинд), м/с²", xr: [0, 1] }); else X.chartCfg({ x: "Станц x, м", y: "Бугерийн аномали, мГал", xr: [-1000, 1000] });
    const lt = task() === "lat"; ["lat", "h", "layer"].forEach((k) => X.paramVis(k, lt)); ["x", "dens"].forEach((k) => X.paramVis(k, !lt)); plot();
  }
  function estimate() {
    const S = last(), r = rho(), xs = [...S.keys()].sort((a, b) => a - b); if (xs.length < 7) { X.note("Дор хаяж 7 станцад хэмжинэ үү", true); return; }
    const v = xs.map((x) => boug(S.get(x), topo(x), r)); let pk = 0; v.forEach((q, i) => { if (Math.abs(q) > Math.abs(v[pk])) pk = i; });
    const A = v[pk], s = Math.sign(A) || 1, hm = Math.abs(A) / 2; let xl = null, xr = null;
    for (let i = pk; i > 0; i--) if (s * v[i - 1] <= hm) { xl = lerp(xs[i - 1], xs[i], (hm - s * v[i - 1]) / ((s * v[i] - s * v[i - 1]) || 1)); break; }
    for (let i = pk; i < xs.length - 1; i++) if (s * v[i + 1] <= hm) { xr = lerp(xs[i + 1], xs[i], (hm - s * v[i + 1]) / ((s * v[i] - s * v[i + 1]) || 1)); break; }
    if (xl == null || xr == null) { X.note("Аномалийн хагас өргөн профайлд багтахгүй байна — профайлын хоёр захад хэмжинэ үү", true); return; }
    const x5 = (xr - xl) / 2, x0 = (xl + xr) / 2, z = 1.305 * x5, cr = corr(v, xs.map((x) => topo(x)));
    est = { x0, z, A, r }; rec(["Тооцоо", `x₀ ≈ ${sg(x0, 0)} м`, `ρ ${nf(r, 2)}`, `Δg макс ${sg(A, 2)} мГал`, `x½ = ${nfi(x5)} м`, `z ≈ 1.305·x½ = ${nfi(z)} м`, `r(Δg, h) = ${nf(cr, 2)}`],
      [2, +x0.toFixed(1), +z.toFixed(1), r, +cr.toFixed(4), +A.toFixed(4)]);
    upd(); plot(); X.step(4); X.note(`Төв x₀ ≈ ${sg(x0, 0)} м, гүн z ≈ ${nfi(z)} м (ρ = ${nf(r, 2)})`);
  }
  function score() {
    const R = st.recs, L0 = R.filter((r) => r[0] === 0), E2 = R.filter((r) => r[0] === 2), S = last();
    const la = L0.map((r) => Math.abs(r[1])), span = la.length ? Math.max(...la) - Math.min(...la) : 0, nl = new Set(L0.map((r) => Math.round(r[1]))).size, c1 = nl >= 3 && span >= 60;
    let sl = NaN; if (L0.length >= 2) { const xs = L0.map((r) => Math.sin(r[1] * D2R) ** 2), ys = L0.map((r) => r[3] + 3.086e-6 * r[2]), n = xs.length, mx = xs.reduce((a, b) => a + b, 0) / n,
      my = ys.reduce((a, b) => a + b, 0) / n; let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; } if (sxx > 1e-9) sl = sxy / sxx; }
    let gr = null; for (const a of L0) for (const b of L0) if (Math.abs(a[1] - b[1]) < 0.5 && b[2] - a[2] >= 1000) { const v = (a[3] - b[3]) * 1e5 / (b[2] - a[2]);
      if (!gr || Math.abs(v - 0.3086) < Math.abs(gr - 0.3086)) gr = v; }
    const c2 = gr != null && Math.abs(gr / 0.3086 - 1) <= 0.05, e = E2[E2.length - 1], c3 = !!e && Math.abs(e[1] - body.x0) <= 100, c4 = !!e && Math.abs(e[2] / body.z - 1) <= 0.25;
    const ds = new Set(E2.map((r) => r[3])), c5 = ds.size >= 2 && ds.has(2.67), c6 = S.size >= 15;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    const cc = [...ds].map((d) => { const q = E2.filter((r) => r[3] === d).pop(); return `ρ ${nf(d, 2)}: r = ${nf(q[4], 2)}`; }).join("; ");
    st.rev = true; upd();
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} g-ийг ${nl} өргөрөгт хэмжсэн (≥ 3, |φ|-ийн хүрээ ≥ 60°; 20)${Number.isFinite(sl) ? ` — налалт dg/d(sin²φ) = ${nf(sl, 4)} м/с² (GRS80 ≈ 0.0516)` : ""}<br>` +
      `${ok(c2)} Чөлөөт агаарын градиент ±5 % (нэг өргөрөг, Δh ≥ 1 000 м; 15)${gr != null ? ` — ${nf(gr, 4)} мГал/м (лавлах 0.3086)` : ""}<br>` +
      `${ok(c3)} Далд биеийн төвийг ±100 м-т олсон (20)${e ? ` — тооцоо ${sg(e[1], 0)} м, бодит ${sg(body.x0, 0)} м` : ""}<br>` +
      `${ok(c4)} Гүнийг ±25 %-д тооцсон (z ≈ 1.305·x½; 15)${e ? ` — ${nfi(e[2])} м, бодит ${nfi(body.z)} м` : ""}<br>` +
      `${ok(c5)} Бугерийн засварыг ≥ 2 нягтаар (2.67 оролцуулж) харьцуулсан — Неттлтон (15)${cc ? " — " + cc : ""}<br>${ok(c6)} Профайлд ≥ 15 станц хэмжсэн (15) — ${S.size}<br>` +
      `Далд бие: R = ${nfi(body.R)} м, Δρ = ${sg(body.dr / 1000, 2)} г/см³ (${body.dr > 0 ? "нягт хүдрийн бие" : "бага нягттай бие (давс, хөндий)"}). ` +
      "Лавлах: g экваторт 9.7803, туйлд 9.8322 м/с²; 1 мГал = 10⁻⁵ м/с²; чөлөөт агаар 0.3086 мГал/м, Бугер 0.1119 мГал/м (ρ = 2.67). Геоидын зураг — сургалтын бүдүүвч (ойролцоо).");
    X.step(5);
  }
  return {
    title: "Таталцлын хурдатгал: өргөрөг, өндөр, гравиметрийн хайгуул, геоид",
    goal: "<b>Хүндийн хүчний хурдатгал</b> g өргөрөг (эргэлтийн <b>төвөөс зугтах хүч</b>, Дэлхийн хавтгайрал) ба <b>өндөр</b>-өөс хэрхэн хамаарахыг (9.78–9.83 м/с²) гравиметрээр хэмжиж " +
      "Сомильянагийн томьёотой харьцуулах; <b>Бугерийн аномали</b>-аар далд биеийн байршил, гүнийг тооцох; <b>геоид</b>-ын хэлбэрийг ажиглах.",
    kit: ["Дэлхийн бөмбөрцөг ба геоидын «төмс» загвар", "Сорилын бие: таталцал, төвөөс зугтах (×100), хүндийн хүчний сум", "Гравиметр (0.01 мГал)",
      "Геологийн блок, 2 км профайл (41 станц)", "Далд бие (seed-ээр санамсаргүй)", "Профайл ба огтлолын самбар"],
    theory: "<b>Хүндийн хүч</b> = таталцал GM/r² + <b>төвөөс зугтах</b> ω²r·cos φ (экваторт 0.0339 м/с², туйлд 0). Дэлхий эргэдэг, туйлаараа хавтгай (экваторын радиус 21 км их) тул " +
      "g экваторт 9.780, туйлд 9.832 м/с².<br><b>Сомильянагийн томьёо (GRS80):</b> γ(φ) = 9.7803267715·(1 + 0.001931851353·sin²φ)/√(1 − 0.00669438·sin²φ).<br>" +
      "<b>Чөлөөт агаарын засвар:</b> өндөр 1 м-ээр нэмэгдэхэд g 0.3086 мГал-аар буурна (1 мГал = 10⁻⁵ м/с²). <b>Бугерийн засвар:</b> станцын доорх чулуулаг 0.04193·ρ мГал/м (ρ = 2.67 г/см³ → 0.112).<br>" +
      "<b>Бугерийн аномали</b> Δg<sub>B</sub> = g − γ + 0.3086·h − 0.04193·ρ·h нь нягтын ялгааг илрүүлнэ. Бөмбөрцөг бие: Δg = (4/3)πGΔρR³·z/(x² + z²)<sup>3/2</sup>, гүн <b>z ≈ 1.305·x½</b> " +
      "(x½ — хагас далайцын хагас өргөн).<br><b>Неттлтоны арга:</b> зөв нягтад аномали рельефтэй хамааралгүй болно. <b>Геоид</b> — далайн дундаж түвшинтэй давхцах тэгш потенциалын гадарга, " +
      "эллипсоидоос −106…+85 м (энд ойролцоо бүдүүвч).",
    safety: "Гравиметр — нарийн багаж: зөөхдөө цохиж, хазайлгаж болохгүй; станц бүрийн өндрийг ±5 см нарийвчлалтай хэмжинэ — 1 м алдаа ≈ 0.2 мГал алдаа өгнө. " +
      "Уулын налуу, хадан хясаанд ганцаараа бүү ажилла; аянгатай үед хээрийн хэмжилтийг зогсооно.",
    steps: ["Бөмбөрцөг дээр өргөргийг сонгож (h = 0) «g хэмжих» — экватор, 45°, туйлын орчим.", "Нэг өргөрөгт өндрийг ≥ 1 000 м өөрчилж дахин хэмжинэ — чөлөөт агаарын градиент.",
      "Давхарга «Геоид»: далайн түвшний бодит хэлбэр ба аномалийг ажиглана.", "«2. Гравиметрийн профайл»: станц бүрт хэмжиж (≥ 15), Бугерийн аномалийг графикаас уншина.",
      "«Бие тооцох» — оргил ба хагас өргөнөөс байршил, гүнийг тооцож, өөр нягтаар давтана.", "«Дүгнэлт» — оноо; далд бие харагдана."],
    params: [
      { k: "task", n: "Даалгавар", opts: [["lat", "1. g ба өргөрөг, өндөр"], ["field", "2. Гравиметрийн профайл"]], v: "lat" },
      { k: "lat", n: "Өргөрөг φ", u: "°", min: -90, max: 90, step: 1, v: 47 },
      { k: "h", n: "Өндөр h (далайн түвшнээс)", u: "м", min: 0, max: 9000, step: 100, v: 0 },
      { k: "layer", n: "Давхарга", opts: [["relief", "Рельеф"], ["geoid", "Геоидын өндөр N (өнгө)"], ["potato", "Геоид ×5 700 («төмс»)"]], v: "relief" },
      { k: "x", n: "Станц x (профайл дээр)", u: "м", min: -1000, max: 1000, step: 50, v: -1000 },
      { k: "dens", n: "Бугерийн засварын нягт ρ", opts: [[2, "2.00 г/см³"], [2.67, "2.67 г/см³ (стандарт)"], [3, "3.00 г/см³"]], v: 2.67 },
    ],
    actions: [{ k: "gm", n: "g хэмжих", icon: "rec", pri: true }, { k: "sta", n: "Станц хэмжих → дараагийн", icon: "plus" }, { k: "line", n: "Профайлыг бүтэн хэмжих", icon: "play" },
      { k: "est", n: "Бие тооцох", icon: "search" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "sin²φ", y: "g₀ (далайн түвшинд), м/с²", type: "both", xr: [0, 1], series: [{ n: "Хэмжсэн", c: "#dc2626" }, { n: "Онол / загвар", c: "#2563eb" }] },
    cols: ["Хэмжилт", "Байршил", "Өндөр, м", "Хэмжсэн", "Засвар", "Онол", "Зөрүү"],
    view: K.view(SM ? { w: 9.6, h: 7.4, target: [-2.9, 2.4, 0.4], dir: [0, 0.55, 1] } : { w: 12, h: 6.8, target: [-2.2, 2.5, 0.4], dir: [0, 0.5, 1] }),
    reset() { st.seed = seed0(); st.rev = false; st.recs = []; est = null; X.clearRows(); X.result(null); mkField(); gb.repaint(); chartT(); upd(); stations(); },
    onParam(k) {
      if (k === "task") { chartT(); const v = task() === "lat" ? (SM ? { w: 9.6, h: 7.4, target: [-2.9, 2.4, 0.4], dir: [0, 0.55, 1] } : { w: 12, h: 6.8, target: [-2.2, 2.5, 0.4], dir: [0, 0.5, 1] })
        : (SM ? { w: 9.6, h: 7.2, target: [2.2, 1.6, 0.6], dir: [0, 0.6, 1] } : { w: 12, h: 6.6, target: [1.4, 1.8, 0.4], dir: [0, 0.55, 1] }); const q = K.view(v); X.view(q.pos, q.target);
        if (task() === "field") X.step(3); }
      if (k === "layer") { gb.repaint(); X.step(2); } if (k === "dens") { plot(); stations(); } if (k === "h") X.step(1);
      upd();
    },
    onAction(k) {
      if (k === "gm") { const q = cur, R = rx(hash(st.seed, st.recs.length + 3)), gm = q.g + (R() - 0.5) * 4e-7, g0 = gm + 3.086e-6 * q.h;
        rec(["g хэмжилт", latS(q.f, 0), nfi(q.h), `${nf(gm, 5)} м/с²`, `g₀ = ${nf(g0, 5)}`, `γ = ${nf(q.g0, 5)}`, `${sg((g0 - q.g0) * 1e5, 2)} мГал`], [0, q.f, q.h, +gm.toFixed(7)]);
        plot(); X.step(0); if (st.recs.some((r) => r[0] === 0 && Math.abs(r[1] - q.f) < 0.5 && Math.abs(r[2] - q.h) >= 1000)) X.step(1); }
      else if (k === "sta" || k === "line") {
        const xs = k === "line" ? Array.from({ length: 41 }, (_, i) => -1000 + i * 50) : [clamp(r2(+P.x || 0, 50), -1000, 1000)];
        for (const x of xs) { const R = rx(hash(st.seed, 7000 + x, st.recs.length)), go = obs(x) + (R() - 0.5) * 0.03, h = topo(x);
          rec(["Станц", `x = ${sg(x, 0)} м`, nf(h, 1), `${nf(go, 3)} мГал`, `Бугер ${sg(boug(go, h, rho()), 3)}`, "—", `ρ ${nf(rho(), 2)}`], [1, x, +go.toFixed(4)]); }
        if (k === "sta" && xs[0] < 1000) X.setParam("x", xs[0] + 50); upd(); stations(); plot(); if (last().size >= 15) X.step(3); }
      else if (k === "est") estimate();
      else if (k === "res") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if ((bAc += dt) >= 0.1 && bDirty) { bAc = 0; bDirty = false; drawBoard(); } },
    read: () => { const q = cur; return task() === "lat" ? [["Цэг", `${latS(q.f)}, ${LON}° з.у.`], ["Өндөр h", nfi(q.h), "м"], ["g (гравиметр)", nf(q.g, 5), "м/с²"],
      ["Нормаль γ₀(φ), GRS80", nf(q.g0, 5), "м/с²"], ["Чөлөөт агаарын засвар", sg(-0.3086 * q.h, 1), "мГал"], ["Төвөөс зугтах хурдатгал", nf(q.ac, 4), "м/с²"], ["Геоидын өндөр N (бүдүүвч)", sg(q.N, 0), "м"]]
      : [["Станц x", sg(q.x, 0), "м"], ["Станцын өндөр", nf(q.hx, 1), "м"], ["Ажигласан Δg (суурь 1 500 м)", nf(q.go, 3), "мГал"], [`Бугерийн аномали (ρ ${nf(rho(), 2)})`, sg(q.gB, 3), "мГал"],
        ["Хэмжсэн станц", String(last().size)], ["Тооцоо", est ? `x₀ ≈ ${sg(est.x0, 0)} м, z ≈ ${nfi(est.z)} м` : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, rev: st.rev ? 1 : 0, recs: st.recs }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.rev = !!s.rev;
      st.recs = arrIn(s.recs, 120).filter((r) => (r[0] === 0 ? r.length >= 4 : r[0] === 1 ? r.length >= 3 : r[0] === 2 && r.length >= 6)).map((r) => (r[0] === 0
        ? [0, num(r[1], -90, 90, 0), num(r[2], 0, 9000, 0), num(r[3], 9, 10.5, 9.8)] : r[0] === 1 ? [1, clamp(r2(num(r[1], -1000, 1000, 0), 50), -1000, 1000), num(r[2], -1e3, 1e3, 0)]
          : [2, num(r[1], -2000, 2000, 0), num(r[2], 0, 5000, 0), oneOf(r[3], DENS, 2.67), num(r[4], -1, 1, 0), num(r[5], -1e3, 1e3, 0)]));
      mkField(); const e = st.recs.filter((r) => r[0] === 2).pop(); est = e ? { x0: e[1], z: e[2], r: e[3], A: e[5] } : null; chartT(); upd(); stations();
    },
    dispose() { if (pot) { pot.geometry.dispose(); } blk.dispose(); },
  };
};

/* ======================= mag — Дэлхийн соронзон орон ======================= */
// төвд байрласан хазайсан диполь (≈ 2025): геосоронзон хойд туйл 80.8° х.ө., 72.7° б.у.; экваторт B₀ ≈ 29.8 мкТл — ОЙРОЛЦОО загвар
const PBM = [-72.7, 80.8], B0M = 29.8;
const MSITE = [["Улаанбаатар", 106.92, 47.92], ["Рейкьявик", -21.94, 64.15], ["Тромсё", 18.96, 69.65], ["Нью-Йорк", -74.0, 40.71], ["Сингапур", 103.82, 1.35],
  ["Найроби", 36.82, -1.29], ["Сидней", 151.21, -33.87], ["Кейптаун", 18.42, -33.92], ["Буэнос-Айрес", -58.38, -34.6], ["Анкориж", -149.9, 61.22], ["Якутск", 129.73, 62.03],
  ["Өөр цэг (гулсуураар)", 0, 0]];
function magAt(lon, lat) {
  const a = [lon, lat], pm = 90 - hav(a, PBM) / KMD, s = Math.sin(pm * D2R); let d = bearing(a, PBM); if (d > 180) d -= 360;
  return { pm, I: Math.atan(2 * Math.tan(pm * D2R)) * R2D, D: d, B: B0M * Math.sqrt(1 + 3 * s * s) };
}
const MG = {}, MCM = { D: (v) => cmap("div", clamp(-v / 40, -1, 1)), I: (v) => cmap("div", clamp(-v / 90, -1, 1)), B: (v) => cmap("heat", clamp((v - 24) / 40, 0, 1)) };
const MLV = { D: [-40, -30, -20, -10, 0, 10, 20, 30, 40], I: [-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75], B: [30, 35, 40, 45, 50, 55] };
const MNM = { D: "Хазайлт D (изогон), °", I: "Налалт I (изоклин), °", B: "Хүчний хэмжээ B, мкТл" };
function magGrid(k) {
  if (MG[k]) return MG[k]; const g = grid(180, 90); for (let j = 0; j < 90; j++) for (let i = 0; i < 180; i++) g.a[j * 180 + i] = magAt(-179 + 2 * i, 89 - 2 * j)[k];
  if (k === "D") { const b = Float32Array.from(g.a); for (let j = 0; j < 90; j++) for (let i = 0; i < 180; i++) { const q = j * 180 + i;   // ±180°-ийн үсрэлтийг тасална
    if ((i < 179 && Math.abs(b[q] - b[q + 1]) > 120) || (j < 89 && Math.abs(b[q] - b[q + 180]) > 120)) { g.a[q] = NaN; if (i < 179) g.a[q + 1] = NaN; if (j < 89) g.a[q + 180] = NaN; } } }
  MG[k + "c"] = contours(g, MLV[k]); return (MG[k] = g);
}
function magPaint(c, W, H, k, al) {
  const g = magGrid(k); c.globalAlpha = al; c.imageSmoothingEnabled = true; c.drawImage(rasterize(g, (v) => MCM[k](v), { slot: "gglb-m" + k }), 0, 0, W, H); c.globalAlpha = 1;
  for (const L of MG[k + "c"]) { const z = L.level === 0 && k !== "B"; c.strokeStyle = z ? "#0f172a" : "rgba(15,23,42,.6)"; c.lineWidth = (z ? 3 : 1.4) * W / 1024; c.beginPath();
    for (const ln of L.lines) ln.forEach(([i, j], n) => { const x = (1 + 2 * i) / 360 * W, y = (1 + 2 * j) / 180 * H; if (n) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); }
}
M.mag = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, R0 = 1.7, AT = [-2.6, 3.2, -1.0], E = new T.Vector3(...AT), CP = [2.7, 0, 1.0], DP = [5.3, 0, -0.1];
  const st = { seed: seed0(), recs: [] }; let cur = null, est = null, spin = 0, tl = 0, bDirty = true, bAc = 1, fAc = 0, cA = 0, cV = 0, dA = 0, dV = 0, aurK = -1;
  const RR = rx(hash(17, "aur")), shw = () => oneOf(P.show, ["lines", "decl", "incl", "B"], "lines"), si = () => clamp(+P.site | 0, 0, MSITE.length - 1), kp = () => clamp(+P.kp || 0, 0, 9);
  const site = () => { const s = MSITE[si()]; return si() === MSITE.length - 1 ? [s[0], clamp(+P.plon || 0, -180, 180), clamp(+P.plat || 0, -89, 89)] : s; };
  const gb = globe(G, K, D, { r: R0, at: AT, tilt: 0, paint: (c, W, H) => paint(c, W, H), tag: "Дэлхий — дарж хэмжих цэгийг сонгоно" });
  function paint(c, W, H) {
    c.drawImage(earthBase(D, W, H), 0, 0, W, H); const s = shw();
    if (s === "lines") { magGrid("I"); c.strokeStyle = "#f472b6"; c.lineWidth = 4 * W / 2048; c.setLineDash([16 * W / 2048, 10 * W / 2048]); c.beginPath();
      for (const L of MG.Ic) if (L.level === 0) for (const ln of L.lines) ln.forEach(([i, j], n) => { const x = (1 + 2 * i) / 360 * W, y = (1 + 2 * j) / 180 * H; if (n) c.lineTo(x, y); else c.moveTo(x, y); });
      c.stroke(); c.setLineDash([]); return; }
    magPaint(c, W, H, s === "decl" ? "D" : s === "incl" ? "I" : "B", 0.72);
  }
  X.tag(gb.mesh, "Дэлхий — дарж хэмжих цэгийг сонгоно", () => { const q = pickLL(G, gb); if (!q) return; X.setParam("site", MSITE.length - 1); X.setParam("plat", clamp(Math.round(q[1]), -89, 89));
    X.setParam("plon", clamp(Math.round(q[0]), -180, 180)); X.paramVis("plat", true); X.paramVis("plon", true); upd(); });
  /* ---- диполь: хүчний шугам, соронзон саваа, туйлын туяа ---- */
  const dip = new T.Group(); gb.spin.add(dip); dip.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), gb.ll(PBM[1], PBM[0], 1).normalize());
  const LS = [1.3, 1.65, 2.05, 2.5], NMER = 8, NSEG = 28, fl = K.inst(K.rodGeo(), LS.length * NMER * NSEG, { glow: true, parent: dip });
  const cone = K.geo("gg-cone", () => new T.ConeGeometry(1, 1, 10).translate(0, 0.5, 0)), fa = K.inst(cone, LS.length * NMER, { glow: true, parent: dip });
  { let n = 0, q = 0; for (let m = 0; m < NMER; m++) { const mu = (m + 0.5) / NMER * TAU; for (const L of LS) { const lm = Math.acos(1 / Math.sqrt(L)); let pv = null;
    for (let s = 0; s <= NSEG; s++) { const la = -lm + 2 * lm * s / NSEG, rr = L * Math.cos(la) ** 2 * R0, p = [rr * Math.cos(la) * Math.cos(mu), rr * Math.sin(la), -rr * Math.cos(la) * Math.sin(mu)];
      if (pv) { fl.seg(n, pv, p, 0.011); fl.color(n, la < 0 ? "#fca5a5" : "#93c5fd"); n++; } pv = p; }
    fa.set(q, L * R0 * Math.cos(mu), -0.06, -L * R0 * Math.sin(mu), 0.05, 0.13, 0.05); fa.color(q++, "#e0f2fe"); } } }
  X.tag(fl.mesh, "Соронзон хүчний шугам — өмнөд хагасаас гарч хойд хагаст орно (сум — чиглэл)");
  const bar = K.sculpt("gg-mbar", (s) => s.cyl(0.07, 0.07, R0 * 1.3, 0, -R0 * 1.3, 0, "#dc2626").cyl(0.07, 0.07, R0 * 1.3, 0, 0, 0, "#2563eb")); dip.add(bar);
  X.tag(bar, "Төсөөллийн соронзон саваа — хойд хагаст түүний S туйл (луужингийн N үзүүрийг татна)");
  const pN = new T.Object3D(), pS = new T.Object3D(); pN.position.y = R0 * 1.42; pS.position.y = -R0 * 1.42; dip.add(pN, pS);
  K.label("Геосоронзон хойд туйл (соронзны S)", pN, { wide: true }); K.label("Соронзны N", pS, { wide: true });
  const aur = G.parts(360, { color: "#4ade80", size: 0.1, add: true, parent: dip }), AUC = ["#4ade80", "#22c55e", "#86efac", "#bbf7d0", "#f472b6", "#16a34a"];
  function aurSet() { const k = kp(); if (k === aurK) return; aurK = k; const c0 = (90 - (67 - 2.2 * k)) * D2R;
    for (let i = 0; i < 360; i++) { const n = i < 180, a = (i % 180) / 180 * TAU + RR() * 0.03, c = c0 + (RR() - 0.5) * 0.05, rr = R0 * (1.03 + 0.05 * RR()), y = rr * Math.cos(c) * (n ? 1 : -1);
      aur.set(i, rr * Math.sin(c) * Math.cos(a), y, -rr * Math.sin(c) * Math.sin(a)); } aur.flush(); }
  /* ---- нарны салхи: бөмбөрцгийг тойрох потенциал урсгал (соронзон мандлын хил — бүдүүвч) ---- */
  const NW = 240, sw = G.parts(NW, { color: "#fde68a", size: 0.08, add: true }), SW = new Float32Array(NW * 3), sp0 = (i, far) => { SW[i * 3] = -9 - RR() * (far ? 9 : 2);
    const r = 3.8 * Math.sqrt(RR()), a = RR() * TAU; SW[i * 3 + 1] = r * Math.cos(a); SW[i * 3 + 2] = r * Math.sin(a); };
  for (let i = 0; i < NW; i++) sp0(i, true);
  lamp(K, X, [AT[0] - 6.6, AT[1] + 0.4, AT[2] - 1.2], 0.6); K.label("Нарны салхи →", [AT[0] - 5.2, AT[1] + 1.6, AT[2]], { wide: true });
  const mp = K.trace(64, "#fbbf24", 0.012); function mpSet() { const a = R0 * (3.2 - 0.08 * kp()), pts = [];
    for (let k = 0; k <= 64; k++) { const t = -Math.PI * 0.62 + k / 64 * Math.PI * 1.24, r = a * 2 / (1 + Math.cos(t)) ** 0.5 / 1.4142; pts.push([AT[0] - r * Math.cos(t), AT[1] + r * Math.sin(t), AT[2]]);
      } mp.set(pts); }
  X.tag(mp.mesh, "Соронзон мандлын хил (магнитопауз) — нарны салхины даралтаар өдрийн талд шахагдана");
  /* ---- луужин ---- */
  const cg = new T.Group(); cg.position.set(...CP); K.root.add(cg);
  cg.add(K.sculpt("gg-comp", (s) => s.cyl(1.05, 1.1, 0.16, 0, 0, 0, "#7c5a3a").tor(0.99, 0.05, 0, 0.17, 0, "#b08d57", { rx: Math.PI / 2, m: 1, seg: 48 })));
  const dcv = (draw) => { const cv = document.createElement("canvas"); cv.width = cv.height = 512; const c = cv.getContext("2d"); draw(c); const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; return tx; };
  const ctx1 = dcv((c) => { c.fillStyle = "#f8f5ec"; c.beginPath(); c.arc(256, 256, 254, 0, TAU); c.fill(); c.strokeStyle = "#334155"; c.fillStyle = "#1e293b"; c.textAlign = "center"; c.textBaseline = "middle";
    for (let a = 0; a < 360; a += 5) { const t = (a - 90) * D2R, r0 = a % 30 ? (a % 10 ? 238 : 228) : 214; c.lineWidth = a % 30 ? 2 : 4; c.beginPath(); c.moveTo(256 + Math.cos(t) * r0, 256 + Math.sin(t) * r0);
      c.lineTo(256 + Math.cos(t) * 252, 256 + Math.sin(t) * 252); c.stroke(); if (a % 30 === 0 && a % 90) { c.font = FNT(24, 700); c.fillText(String(a), 256 + Math.cos(t) * 190, 256 + Math.sin(t) * 190); } }
    c.font = FNT(44, 800); [["Х", 0, "#b91c1c"], ["З", 90, "#1e293b"], ["Ө", 180, "#1e293b"], ["Б", 270, "#1e293b"]].forEach(([t, a, col]) => { const q = (a - 90) * D2R; c.fillStyle = col;
      c.fillText(t, 256 + Math.cos(q) * 184, 256 + Math.sin(q) * 184); }); });
  const dial = new T.Mesh(new T.CircleGeometry(0.95, 48), K.own("#ffffff", { r: 0.8, map: ctx1 })); dial.geometry.rotateX(-Math.PI / 2); dial.position.y = 0.172; cg.add(dial);
  X.tag(dial, "Луужин — хуваарийн Х нь газарзүйн хойд зүг; зүүний улаан үзүүр соронзон хойд зүгийг заана (зөрүү = хазайлт D)");
  const nd = K.sculpt("gg-cneedle", (s) => s.box(0.1, 0.03, 0.82, 0, 0, -0.41, "#dc2626").box(0.1, 0.03, 0.82, 0, 0, 0.41, "#e5e7eb").cyl(0.06, 0.06, 0.06, 0, -0.01, 0, "#334155")); nd.position.y = 0.2; cg.add(nd);
  const lC = K.label("", [CP[0], 0.95, CP[2]], { cls: "hot" });
  /* ---- налалтын тойрог ---- */
  const dg = new T.Group(); dg.position.set(...DP); K.root.add(dg);
  dg.add(K.sculpt("gg-dipc", (s) => s.cyl(0.7, 0.8, 0.12, 0, 0, 0, "#3f3a36").box(0.14, 1.0, 0.14, 0, 0.12, 0, "#8a6d4a").tor(0.97, 0.05, 0, 2.08, 0, "#b08d57", { m: 1, seg: 48 })));
  const ctx2 = dcv((c) => { c.fillStyle = "#f8f5ec"; c.beginPath(); c.arc(256, 256, 254, 0, TAU); c.fill(); c.strokeStyle = "#334155"; c.fillStyle = "#1e293b"; c.textAlign = "center"; c.textBaseline = "middle";
    for (let a = 0; a < 360; a += 5) { const t = a * D2R, r0 = a % 30 ? (a % 10 ? 238 : 228) : 214; c.lineWidth = a % 30 ? 2 : 4; c.beginPath(); c.moveTo(256 + Math.cos(t) * r0, 256 + Math.sin(t) * r0);
      c.lineTo(256 + Math.cos(t) * 252, 256 + Math.sin(t) * 252); c.stroke(); const v = Math.min(a % 180, 180 - (a % 180)); if (a % 30 === 0) { c.font = FNT(24, 700); c.fillText(String(v), 256 + Math.cos(t) * 192,
        256 + Math.sin(t) * 192); } }
    c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.beginPath(); c.moveTo(20, 256); c.lineTo(492, 256); c.stroke(); c.font = FNT(40, 800); c.fillStyle = "#b91c1c"; c.fillText("Х", 420, 214);
    c.fillStyle = "#475569"; c.font = FNT(20, 700); c.fillText("хэвтээгээс, °", 256, 330); });
  const dd = new T.Mesh(new T.CircleGeometry(0.9, 48), K.own("#ffffff", { r: 0.8, map: ctx2 })); dd.position.set(0, 2.08, 0.01); dg.add(dd);
  X.tag(dd, "Налалтын зүү (соронзон меридианы хавтгайд тавьсан) — хэвтээ шугамаас доош хазайх өнцөг = налалт I");
  const dn = K.sculpt("gg-dneedle", (s) => s.box(0.8, 0.07, 0.03, 0.4, -0.035, 0, "#dc2626").box(0.8, 0.07, 0.03, -0.4, -0.035, 0, "#e5e7eb").cyl(0.05, 0.05, 0.08, 0, -0.04, -0.04, "#334155", { rx: Math.PI / 2 }));
  const dnG = new T.Group(); dnG.position.set(0, 2.08, 0.06); dnG.add(dn); dg.add(dnG); const lD = K.label("", [DP[0], 3.35, DP[2]], { cls: "hot" });
  const sM = gb.marker(0, 0, "#f43f5e", R0 * 0.045), lS = K.label("", sM, { cls: "hot" }), eM = gb.marker(PBM[1], PBM[0], "#a855f7", R0 * 0.05); eM.visible = false;
  const tM = gb.marker(PBM[1], PBM[0], "#38bdf8", R0 * 0.035); X.tag(tM, "Геосоронзон хойд туйл (диполийн тэнхлэг, ≈ 80.8° х.ө., 72.7° б.у.)"); X.tag(eM, "Таны хэмжилтээс тооцсон соронзон туйл");
  const bd = G.board(1024, 640, { w: 4.2, at: [-0.6, 0, 3.0], tilt: -1.0, title: "Соронзон орны зураг" });
  const anom = (i) => { const R = rx(hash(st.seed, 300 + i)); return [(R() - 0.5) * 2.4, (R() - 0.5) * 1.2, (R() - 0.5) * 1.5]; };
  function upd() {
    const s = site(), m = magAt(s[1], s[2]), a = anom(si()); cur = { s, pm: m.pm, D: m.D + a[0], I: clamp(m.I + a[1], -90, 90), B: m.B + a[2], Dd: m.D, Id: m.I, oval: 67 - 2.2 * kp() };
    sM.position.copy(gb.ll(s[2], s[1], 1.03)); lS.set(s[0]); lC.set(`Луужин: D = ${sg(cur.D, 1)}°`); lD.set(`Налалт: I = ${sg(cur.I, 1)}°`);
    X.paramVis("plat", si() === MSITE.length - 1); X.paramVis("plon", si() === MSITE.length - 1); aurSet(); mpSet(); bDirty = true;
  }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, q = cur, s = shw(), k = s === "decl" ? "D" : s === "incl" ? "I" : s === "B" ? "B" : "I"; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#f8fafc"; c.font = FNT(30, 800); c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(textFit(c, MNM[k] + " · диполь загвар (ойролцоо)", W - 30), 16, 30);
    const x0 = 12, y0 = 58, mw = 780, mh = 390; c.drawImage(earthBase(D, 1024, 512), x0, y0, mw, mh); c.save(); c.translate(x0, y0); magPaint(c, mw, mh, k, 0.68); c.restore();
    legendBar(c, (v) => MCM[k](v), k === "B" ? 24 : k === "D" ? -40 : -90, k === "B" ? 64 : k === "D" ? 40 : 90, 836, 90, 34, 320, k === "B" ? "мкТл" : "°", { color: "#e2e8f0", s: 18 });
    const Mp = map2d(c, { x: x0, y: y0, w: mw, h: mh, bbox: [-180, -90, 180, 90], pad: 0 });
    for (const r of st.recs) if (r[0] === 0) Mp.pt([r[2], r[3]], 6, "#fde047", "#0f172a");
    Mp.pt(PBM, 9, "#38bdf8", "#ffffff").pt([q.s[1], q.s[2]], 8, "#f43f5e", "#ffffff"); if (est) Mp.pt(est, 9, "#a855f7", "#ffffff");
    c.font = FNT(24, 700); c.fillStyle = "#fde68a";
    c.fillText(textFit(c, `${q.s[0]}: D ${sg(q.D, 1)}°, I ${sg(q.I, 1)}°, B ${nf(q.B, 1)} мкТл, φм ${sg(q.pm, 1)}°`, W - 30), 16, y0 + mh + 36);
    c.fillStyle = "#cbd5e1"; c.font = FNT(21, 700);
    c.fillText(textFit(c, `Цэнхэр — геосоронзон туйл · ягаан — тооцсон туйл${est ? ` (${latS(est[1])}, ${lonS(est[0])})` : ""} · туяа φм ≈ ${nf(q.oval, 0)}° (Kp ${kp()})`, W - 30), 16, y0 + mh + 80);
    bd.dirty();
  }
  function rec(row, data) { X.row(row); st.recs.push(data); if (st.recs.length > 60) st.recs.shift(); }
  const sites = () => { const m = new Map(); for (const r of st.recs) if (r[0] === 0) m.set(r[1] === MSITE.length - 1 ? `c${r[2]},${r[3]}` : r[1], r); return [...m.values()]; };
  function plot() { const S = sites().map((r) => [+magAt(r[2], r[3]).pm.toFixed(3), r[5]]).sort((a, b) => a[0] - b[0]); X.plotSet(0, S); }
  function poleEst() {
    const S = sites(); if (S.length < 2) { X.note("Дор хаяж 2 цэгт хэмжинэ үү", true); return; }
    let v = [0, 0, 0]; const one = S.map((r) => { const pm = Math.atan(Math.tan(r[5] * D2R) / 2) * R2D, q = dest([r[2], r[3]], r[4], (90 - pm) * KMD), w = vec(q[0], q[1]); v = [v[0] + w[0], v[1] + w[1],
      v[2] + w[2]]; return q; });
    est = llOf(unit(v)); const err = hav(est, PBM), sp = Math.max(...one.map((q) => hav(q, est)));
    rec(["Туйлын тооцоо", `${S.length} цэг`, `${latS(est[1])}, ${lonS(est[0])}`, "—", "—", `алдаа ${nfi(err)} км`, `тархалт ≤ ${nfi(sp)} км`], [3, +est[0].toFixed(3), +est[1].toFixed(3), +err.toFixed(1), S.length]);
    eM.position.copy(gb.ll(est[1], est[0], 1.03)); eM.visible = true; bDirty = true; X.step(4); X.note(`Тооцсон туйл: ${latS(est[1])}, ${lonS(est[0])} — бодитоос ${nfi(err)} км`);
  }
  function score() {
    const S = sites(), A = st.recs.filter((r) => r[0] === 2), E3 = st.recs.filter((r) => r[0] === 3).pop(), pms = S.map((r) => magAt(r[2], r[3]).pm);
    const c1 = S.length >= 4 && S.some((r) => r[3] > 0) && S.some((r) => r[3] < 0), c2 = pms.length >= 3 && Math.max(...pms) - Math.min(...pms) >= 40;
    const c3 = !!E3 && E3[3] <= 500 && E3[4] >= 3, c4 = S.some((r) => Math.abs(r[4]) >= 10) && S.some((r) => Math.abs(r[4]) < 3), ks = new Set(A.map((r) => r[1])), c5 = ks.size >= 2;
    const sc = (c1 ? 20 : 0) + (c2 ? 25 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0);
    const ti = S.slice(-3).map((r) => { const pm = magAt(r[2], r[3]).pm;
      return `${r[1] === MSITE.length - 1 ? "цэг" : MSITE[r[1]][0]}: I ${sg(r[5], 1)}° ↔ atan(2 tan ${nf(pm, 1)}°) = ${sg(Math.atan(2 * Math.tan(pm * D2R)) * R2D, 1)}°`; }).join("; ");
    const ax = A.length ? [...ks].sort((a, b) => a - b).map((k) => `Kp ${k}: ${nf(67 - 2.2 * k, 0)}°`).join(", ") : "";
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ≥ 4 цэгт (хойд ба өмнөд хагаст) хэмжсэн (20) — ${S.length} цэг<br>` +
      `${ok(c2)} Налалтын хуулийг геосоронзон өргөргийн ≥ 40° хүрээнд шалгасан (tan I = 2 tan φм; 25)${ti ? " — " + ti : ""}<br>` +
      `${ok(c3)} Соронзон туйлыг ≥ 3 цэгээс ≤ 500 км алдаатай тооцсон (25)${E3 ? ` — ${latS(E3[2])}, ${lonS(E3[1])}, алдаа ${nfi(E3[3])} км` : ""}<br>` +
      `${ok(c4)} Хазайлт их (|D| ≥ 10°) ба бага (|D| < 3°) цэгийг харьцуулсан (15)<br>${ok(c5)} Туйлын туяаг ≥ 2 Kp-д ажигласан — шуургаар экватор руу тэлнэ (15)${ax ? " — " + ax : ""}<br>` +
      "Лавлах: геосоронзон хойд туйл ≈ 80.8° х.ө., 72.7° б.у.; соронзон (налалтын) туйл ≈ 86° х.ө. — жил бүр хэдэн арван км шилждэг; B экваторт ≈ 30, туйлд ≈ 60 мкТл. " +
      "Энэ загвар — төвд байрласан диполь (ойролцоо), бодит орон дипольгүй хэсэг ба царцдасын аномалитай.");
    X.step(5);
  }
  return {
    title: "Дэлхийн соронзон орон: диполь, хазайлт, налалт, туйлын туяа",
    goal: "<b>Соронзон диполь</b>-ийн хүчний шугам, соронзон ба газарзүйн туйлын зөрүүг ажиглах; луужингаар <b>хазайлт (деклинаци)</b>, налалтын зүүгээр <b>налалт (инклинаци)</b>-ыг хэмжиж " +
      "tan I = 2 tan φм хуулийг шалгах, хэмжилтээс соронзон туйлыг тооцох; нарны салхи, <b>соронзон мандал</b> ба <b>туйлын туяа</b>-г Kp индексээр харьцуулах.",
    kit: ["Дэлхийн бөмбөрцөг, төсөөллийн соронзон саваа (диполь)", "Хүчний шугамын загвар (32 шугам)", "Луужин (хуваарьтай)", "Налалтын тойрог (инклинатор)",
      "Нарны салхины бөөмс, соронзон мандлын хил", "Изогон, изоклин, B-ийн зураг (самбар)"],
    theory: "Дэлхийн соронзон орон ойролцоогоор <b>диполь</b>: тэнхлэг нь эргэлтийн тэнхлэгээс ≈ 9.4° хазайсан, " +
      "геосоронзон хойд туйл ≈ 80.8° х.ө., 72.7° б.у. (тэнд соронзны <b>S</b> туйл — луужингийн N үзүүрийг татна).<br>" +
      "<b>Хазайлт D</b> — газарзүйн ба соронзон хойд зүгийн хоорондох өнцөг (зүүн +, баруун −); <b>налалт I</b> — хүчний шугам хэвтээ хавтгайгаас хазайх өнцөг: <b>tan I = 2 tan φм</b> (φм — геосоронзон өргөрөг).<br>" +
      "Хүчний хэмжээ <b>B = B₀√(1 + 3 sin²φм)</b>, B₀ ≈ 30 мкТл (экватор), туйлд ≈ 60 мкТл. Хүчний шугам: r = L·cos²φм.<br>" +
      "<b>Нарны салхи</b> соронзон мандлыг өдрийн талд ≈ 10 Rᴇ хүртэл шахаж, шөнийн талд урт сүүл үүсгэнэ. Цэнэгтэй бөөмс хүчний шугамаар туйл руу орж 100–300 км өндөрт агаарыг гэрэлтүүлнэ — " +
      "<b>туйлын туяа</b> (геосоронзон 65–70°-ийн цагираг, Kp өсөхөд экватор руу ≈ 2°/Kp тэлнэ).",
    safety: "Луужингаар хэмжихдээ төмөр эд зүйл, утас, машин, цахилгааны шугамаас ≥ 5 м зай барина — соронзон саад хэдэн градусын алдаа өгнө. " +
      "Соронзон шуурганы үед өндөр өргөрөгт холбоо, GPS алдагдаж болно; хээрийн ажлыг газрын зураг, луужингаар давхар баталгаажуулна.",
    steps: ["Хүчний шугам, соронзон саваа, газарзүйн ба соронзон туйлын зөрүүг ажиглана.", "Цэгийг сонгож «Хэмжих» — луужин (D), налалтын зүү (I), B-г бүртгэнэ.",
      "Экватор, дунд, өндөр өргөргийн ≥ 4 цэгт давтаж tan I = 2 tan φм-ийг графикаар шалгана.", "Изогон (D), изоклин (I) зургийг харьцуулна; Kp-г өсгөж туйлын туяаг «Туяа ажиглах».",
      "«Туйл тооцох» — цэг бүрийн D, I-ээс соронзон туйлын байрлалыг гаргана.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "site", n: "Хэмжих цэг", opts: MSITE.map((s, i) => [i, s[0]]), v: 0 },
      { k: "plat", n: "Цэгийн өргөрөг", u: "°", min: -89, max: 89, step: 1, v: 30 },
      { k: "plon", n: "Цэгийн уртраг", u: "°", min: -180, max: 180, step: 1, v: 0 },
      { k: "show", n: "Зураг", opts: [["lines", "Хүчний шугам, соронзон экватор"], ["decl", "Хазайлт D (изогон)"], ["incl", "Налалт I (изоклин)"], ["B", "Хүчний хэмжээ B"]], v: "lines" },
      { k: "kp", n: "Соронзон идэвх Kp", u: "", min: 0, max: 9, step: 1, v: 3 },
    ],
    actions: [{ k: "rec", n: "Хэмжих (D, I, B)", icon: "rec", pri: true }, { k: "aur", n: "Туяа ажиглах", icon: "eye" }, { k: "pole", n: "Туйл тооцох", icon: "search" },
      { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Геосоронзон өргөрөг φм, °", y: "Налалт I, °", type: "both", xr: [-90, 90], yr: [-90, 90], series: [{ n: "Хэмжсэн", c: "#dc2626" }, { n: "tan I = 2 tan φм", c: "#2563eb" }] },
    cols: ["Цэг", "Координат", "D, °", "I, °", "φм = atan(tan I / 2)", "B, мкТл", "Тэмдэглэл"],
    view: K.view(SM ? { w: 12.4, h: 8.6, target: [-0.3, 2.6, 0], dir: [0, 0.45, 1] } : { w: 15.2, h: 7.8, target: [0.4, 2.6, 0], dir: [0, 0.42, 1] }),
    reset() {
      st.seed = seed0(); st.recs = []; est = null; eM.visible = false; X.clearRows(); X.result(null); aurK = -1; gb.repaint(); upd(); cA = -cur.D * D2R; dA = -cur.I * D2R;
      const th = []; for (let f = -88; f <= 88; f += 4) th.push([f, +(Math.atan(2 * Math.tan(f * D2R)) * R2D).toFixed(3)]); X.plotSet(1, th); plot();
    },
    onParam(k) { if (k === "show") { gb.repaint(); X.step(3); } upd(); if (k === "kp") X.step(3); },
    onAction(k) {
      const q = cur;
      if (k === "rec") { const R = rx(hash(st.seed, st.recs.length + 11)), Dm = q.D + (R() - 0.5) * 0.4, Im = clamp(q.I + (R() - 0.5) * 0.4, -90, 90), Bm = q.B + (R() - 0.5) * 0.2;
        rec([q.s[0], `${latS(q.s[2])}, ${lonS(q.s[1])}`, sg(Dm, 1), sg(Im, 1), `${sg(Math.atan(Math.tan(Im * D2R) / 2) * R2D, 1)}°`, nf(Bm, 1), `${Dm >= 0 ? "зүүн" : "баруун"} хазайлт`],
          [0, si(), +q.s[1].toFixed(2), +q.s[2].toFixed(2), +Dm.toFixed(3), +Im.toFixed(3), +Bm.toFixed(3)]);
        plot(); X.step(1); if (sites().length >= 4) X.step(2); bDirty = true; }
      else if (k === "aur") { rec(["Туйлын туяа", `Kp ${kp()}`, "—", "—", `цагираг φм ≈ ${nf(q.oval, 0)}°`, "—", kp() >= 5 ? "соронзон шуурга" : "тайван"], [2, kp(), +q.oval.toFixed(2)]); X.step(3);
        X.note(`Kp ${kp()}: туйлын туяаны цагираг геосоронзон ≈ ${nf(q.oval, 0)}°-т`); }
      else if (k === "pole") poleEst();
      else if (k === "res") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); const q = cur, s = q.s, k = 1 - Math.exp(-dt * 3);
      spin += wrapPi(-Math.PI / 2 - s[1] * D2R - spin) * k; tl += (clamp((s[2] - 15) * D2R, -0.6, 0.6) * 0.7 - tl) * k; gb.spin.rotation.y = spin; gb.tilt.rotation.x = tl;
      cV += (-30 * (cA + q.D * D2R) - 3.2 * cV) * dt; cA += cV * dt; nd.rotation.y = cA; dV += (-30 * (dA + q.I * D2R) - 3.2 * dV) * dt; dA += dV * dt; dnG.rotation.z = dA;
      const a = R0 * (3.2 - 0.08 * kp()), a3 = a * a * a, U = 1.6 + 0.22 * kp(), ex = AT[0], ey = AT[1], ez = AT[2];
      for (let i = 0; i < NW; i++) { let x = SW[i * 3], y = SW[i * 3 + 1], z = SW[i * 3 + 2]; const r2_ = x * x + y * y + z * z, r = Math.sqrt(r2_), r3 = r2_ * r, f = 1 + a3 / (2 * r3), g = 1.5 * a3 * x / (r3 * r2_);
        x += U * (f - g * x) * dt; y += -U * g * y * dt; z += -U * g * z * dt; const rn = Math.hypot(x, y, z); if (rn < a * 1.01) { const s2 = a * 1.01 / rn; x *= s2; y *= s2; z *= s2; }
        SW[i * 3] = x; SW[i * 3 + 1] = y; SW[i * 3 + 2] = z; if (x > 7) sp0(i, false); sw.set(i, ex + SW[i * 3], ey + SW[i * 3 + 1], ez + SW[i * 3 + 2]); }
      sw.flush();
      if ((fAc += dt) >= 0.1) { fAc = 0; for (let n = 0; n < 40; n++) { const i = RR() * 360 | 0; aur.col(i, AUC[(RR() * (kp() >= 5 ? 6 : 4)) | 0]); } aur.flush(); }
      if ((bAc += dt) >= 0.1 && bDirty) { bAc = 0; bDirty = false; drawBoard(); }
    },
    read: () => { const q = cur; return [["Цэг", `${q.s[0]} (${latS(q.s[2])}, ${lonS(q.s[1])})`], ["Геосоронзон өргөрөг φм", sg(q.pm, 1), "°"],
      ["Хазайлт D (луужин)", `${sg(q.D, 1)}° (${q.D >= 0 ? "зүүн" : "баруун"})`], ["Налалт I", sg(q.I, 1), "°"], ["Хүчний хэмжээ B", nf(q.B, 1), "мкТл"],
      ["Туйлын туяаны цагираг", `φм ≈ ${nf(q.oval, 0)}° (Kp ${kp()})`], ["Тооцсон туйл", est ? `${latS(est[1])}, ${lonS(est[0])}` : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, recs: st.recs, est: est ? [+est[0].toFixed(3), +est[1].toFixed(3)] : null }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.recs = arrIn(s.recs, 60).filter((r) => (r[0] === 0 ? r.length >= 7 : r[0] === 2 ? r.length >= 3 : r[0] === 3 && r.length >= 5)).map((r) => (r[0] === 0
        ? [0, Math.round(num(r[1], 0, MSITE.length - 1, 0)), num(r[2], -180, 180, 0), num(r[3], -90, 90, 0), num(r[4], -180, 180, 0), num(r[5], -90, 90, 0), num(r[6], 0, 100, 30)]
        : r[0] === 2 ? [2, Math.round(num(r[1], 0, 9, 0)), num(r[2], 0, 90, 67)] : [3, num(r[1], -180, 180, 0), num(r[2], -90, 90, 0), num(r[3], 0, 3e4, 0), Math.round(num(r[4], 0, 99, 0))]));
      est = Array.isArray(s.est) && s.est.length === 2 ? [num(s.est[0], -180, 180, 0), num(s.est[1], -90, 90, 0)] : null; eM.visible = !!est; if (est) eM.position.copy(gb.ll(est[1], est[0], 1.03));
      upd(); plot();
    },
    dispose() { [ctx1, ctx2].forEach((t) => t.dispose()); dial.geometry.dispose(); dd.geometry.dispose(); },
  };
};

/* ======================= drift — эх газрын шилжилт (СУРГАЛТЫН БҮДҮҮВЧ реконструкц) ======================= */
// хавтан: [эцэг хавтан, Эйлерийн туйл (уртраг, өргөрөг), өнцөг °, [[нас, хувь]…]] — бүрэн эргэлт = эцэгтэй нийлсэн байрлал; Африкийн үнэмлэхүй хөдөлгөөн — бүдүүвч
const EUL = { sa: ["afr", -33.48, 42.72, 62.29, [[0, 0], [130, 1]]], na: ["afr", -3, 72.9, 70.7, [[0, 0], [185, 0.98], [200, 1]]], eur: ["na", -114.2, -78.36, 38.23, [[0, 0], [55, 0.9], [120, 1]]],
  ant: ["afr", -24.72, -19.49, 60.09, [[0, 0], [160, 0.95], [180, 1]]], mad: ["afr", -98.91, 0.32, 25.57, [[0, 0], [120, 0], [165, 1]]],
  ind: ["mad", -155.22, -21.76, 57.85, [[0, 0], [50, 0.28], [88, 1]]], aus: ["ant", -149.62, -17.95, 32.75, [[0, 0], [45, 0.8], [85, 1]]],
  nz: ["aus", 40.77, -68.17, 16.57, [[0, 0], [55, 0], [85, 1]]], ara: ["afr", 56.38, -7.79, 2, [[0, 0], [25, 1]]] };
const PLK = ["afr", ...Object.keys(EUL)], PCOL = { na: "#6f9e4f", eur: "#8db35e", afr: "#cfa660", sa: "#a9bb5a", ant: "#e6edf2", ind: "#d38b4f", aus: "#cc7d49", mad: "#c9905a", ara: "#dcb66d", nz: "#7fae6a" };
const IND = [[61.5, 25.3], [66.5, 30], [69, 32.8], [71.5, 34.8], [74.5, 35.8], [78, 33], [81, 30.3], [88, 27.8], [92, 27.8], [96.5, 28.6], [95, 26], [93, 23], [92.4, 21], [91, 21.5], [88, 21.5], [83, 5], [70, 5],
  [66, 24]];
const ARA = [[34.3, 29.5], [35.8, 33.2], [43, 37.4], [48.2, 30.5], [50.5, 26], [56.5, 26], [60, 22], [59, 16], [45, 11.5], [42.5, 12.5], [34, 27.5]];
const ICONT = { asia: "eur", europe: "eur", africa: "afr", nam: "na", sam: "sa", aus: "aus", ant: "ant" }, ISLP = { mdg: "mad", nzs: "nz", nzn: "nz", lka: "ind", ngu: "aus", tas: "aus", alx: "ant", tdf: "sa" };
const FOS = [["Мезозавр", "#22d3ee", [["sa", -52, -28], ["afr", 16, -24]]], ["Киногнат", "#f97316", [["sa", -66, -30], ["afr", 26, -31]]],
  ["Листрозавр", "#a855f7", [["afr", 28, -28], ["ind", 79, 23], ["ant", 175, -85]]], ["Глоссоптерис", "#16a34a", [["ind", 81, 21], ["aus", 146, -32], ["ant", 160, -80], ["afr", 29, -25], ["sa", -50, -24]]]];
const ROCK = [["na", [[-85, 34], [-80, 37], [-77, 40], [-72, 43], [-68, 46], [-60, 47.5], [-56, 49.5]]], ["eur", [[-5, 55], [-4, 57.5], [-5, 58.5], [5, 61], [8, 63], [12, 65], [16, 68], [19, 70]]],
  ["na", [[-24, 70], [-22, 74], [-20, 78]]], ["afr", [[-16, 13], [-14, 17], [-13, 21]]]];
const ICE = [["afr", 25, -28], ["sa", -50, -26], ["ind", 79, 22], ["aus", 140, -30], ["ant", 140, -72]];
const PMS = [["Монгол (УБ)", "eur", 106.9, 47.9], ["Их Британи", "eur", -2, 53], ["Бразил", "sa", -47, -15], ["Энэтхэг (Декан)", "ind", 77, 18], ["Австрали", "aus", 134, -25]];
const AGEN = [[2.6, "дөрөвдөгч"], [23, "неоген"], [66, "палеоген"], [145, "цэрд"], [201, "юра"], [252, "триас"]], perOf = (a) => (AGEN.find((p) => a <= p[0]) || AGEN[5])[1];
const STG = (a) => (a >= 230 ? "Пангей — нэг их эх газар, Панталасса далай" : a >= 175 ? "Пангей задарч эхэлсэн: Лавраз (хойд) ба Гондван (өмнөд), Тетис далай" :
  a >= 120 ? "Хойд Атлант нээгдэж, Гондван хуваагдаж байна" : a >= 70 ? "Өмнөд Атлант нээгдсэн, Энэтхэг хойш хөдөлж байна" : a >= 25 ? "Энэтхэг Азитай мөргөлдөж Гималай үүсэв" : "Өнөөгийн байдалд ойр");
const kf = (kn, t) => { if (t <= kn[0][0]) return kn[0][1]; for (let i = 1; i < kn.length; i++) if (t <= kn[i][0]) return lerp(kn[i - 1][1], kn[i][1], (t - kn[i - 1][0]) / (kn[i][0] - kn[i - 1][0]));
  return kn[kn.length - 1][1]; };
function rotAll(t) { const f = t / 250, R = { afr: qMul(qAx(-70, 0, -36 * f), qAx(20, 0, -12 * f)) };
  const get = (k) => R[k] || (R[k] = qMul(get(EUL[k][0]), qAx(EUL[k][1], EUL[k][2], EUL[k][3] * kf(EUL[k][4], t)))); PLK.forEach(get); return R; }
const RECIFE = [-34.9, -8.05], CAMER = [9.7, 4.0], atlW = (t) => { const R = rotAll(t); return hav(qLL(R.sa, RECIFE), qLL(R.afr, CAMER)); };
function unwrapLL(pts) { const u = [[pts[0][0], pts[0][1]]]; let pl = pts[0][0];
  for (let i = 1; i < pts.length; i++) { let l = pts[i][0]; while (l - pl > 180) l -= 360; while (l - pl < -180) l += 360; u.push([l, pts[i][1]]); pl = l; } return u; }
function rpoly(c, poly, q, W, H) {   // эргүүлсэн олон өнцөгт: уртрагийг тасралтгүй болгож, туйл тойрсон бол туйлаар хаана
  const u = unwrapLL(poly.map((p) => (q ? qLL(q, p) : p))), pl = u[u.length - 1][0]; let l = u[0][0]; while (l - pl > 180) l -= 360; while (l - pl < -180) l += 360;
  if (Math.abs(l - u[0][0]) > 180) { const s = u.reduce((a, p) => a + p[1], 0) < 0 ? -90 : 90; u.push([pl, s], [u[0][0], s]); }
  for (const ox of [-W, 0, W]) { c.beginPath(); u.forEach(([lo, la], i) => { const x = ox + (lo + 180) / 360 * W, y = (90 - la) / 180 * H; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); c.fill();
    c.stroke(); }
}
M.drift = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, R0 = 2.4, AT = [-2.4, 3.3, -0.9], SAP = [-30.6, 44];
  const st = { seed: seed0(), age: 250, run: false, recs: [] }; let R = rotAll(250), bDirty = true, bAc = 1, gAc = 1, gDirty = true, sAc = 0, cur = null;
  const vw = () => oneOf(P.view, ["cont", "fos", "rock", "ice", "pmag", "fit"], "cont");
  const SH = []; for (const c of D.W.cont) for (const p of c.polys) SH.push([ICONT[c.k] || "eur", p, c.k]);
  for (const i of D.W.isl) SH.push([ISLP[i.k] || ICONT[i.cont] || "eur", i.poly, i.k]);
  // Өмнөд Америк – Африкийг таарах дасгал: эргийн цэгүүд, хамгийн бага зөрүүтэй өнцөг (ажиллах үед тооцно)
  const saP = D.W.cont.find((c) => c.k === "sam").polys[0].filter(([lo, la]) => lo > -64 && la > -40 && la < 6), afP = [];
  { const a = D.W.cont.find((c) => c.k === "africa").polys[0]; for (let i = 0; i < a.length; i++) { const p = a[i], q = a[(i + 1) % a.length]; for (let s = 0; s < 6; s++) { const x = lerp(p[0], q[0], s / 6),
    y = lerp(p[1], q[1], s / 6);
    if (x < 20 && y > -36 && y < 16) afP.push([x, y]); } } }
  const misfit = (ang) => { const q = qAx(SAP[0], SAP[1], ang); let s = 0; for (const p of saP) { const r = qLL(q, p); let m = 1e9; for (const a of afP) m = Math.min(m, hav(r, a)); s += m; } return s / Math.max(1,
    saP.length); };
  let best = 0, bm = 1e9; for (let a = 40; a <= 80; a += 0.5) { const m = misfit(a); if (m < bm) { bm = m; best = a; } }
  const gb = globe(G, K, D, { r: R0, at: AT, tilt: 0, paint: (c, W, H) => paint(c, W, H), tag: "Дэлхий — эх газрын байрлал сонгосон насанд (сургалтын бүдүүвч)" });
  gb.spin.rotation.y = -Math.PI / 2 + 15 * D2R; gb.tilt.rotation.x = 0.12;
  function paint(c, W, H) {
    const t = st.age, v = vw(), s = W / 2048; c.fillStyle = "#1f5d99"; c.fillRect(0, 0, W, H); c.lineWidth = 2 * s; c.strokeStyle = "rgba(30,30,20,.6)";
    if (v === "fit") { for (const [pl, p] of SH) if (pl === "afr" || pl === "sa" || pl === "mad" || pl === "ara") { c.fillStyle = PCOL[pl] || PCOL.afr; rpoly(c, p, pl === "sa" ? qAx(SAP[0], SAP[1],
      +P.fit || 0) : null, W, H); }
      return; }
    const eu = SH.filter((q) => q[0] === "eur" && !(q[2] === "ice" && t > 20)); c.fillStyle = PCOL.eur; for (const q of eu) rpoly(c, q[1], R.eur, W, H);
    c.fillStyle = "#1f5d99"; c.strokeStyle = "rgba(0,0,0,0)"; for (const p of [IND, ARA]) rpoly(c, p, R.eur, W, H); c.strokeStyle = "rgba(30,30,20,.6)";
    for (const [pl, p, k] of SH) if (pl !== "eur" && !(k === "haw" && t > 0)) { c.fillStyle = PCOL[pl]; rpoly(c, p, R[pl], W, H); }
    c.fillStyle = PCOL.ind; rpoly(c, IND, R.ind, W, H); c.fillStyle = PCOL.ara; rpoly(c, ARA, R.ara, W, H);
    const X0 = (lo) => ((lo + 540) % 360) / 360 * W, Y0 = (la) => (90 - la) / 180 * H, PT = (pl, lo, la) => qLL(R[pl], [lo, la]);
    c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    const txt = (t2, p, px, col = "#fff7ed") => { c.font = FNT(Math.round(px * s), 800); c.lineWidth = px * 0.22 * s; c.strokeStyle = "rgba(15,23,42,.8)"; c.strokeText(t2, X0(p[0]), Y0(p[1])); c.fillStyle = col;
      c.fillText(t2, X0(p[0]), Y0(p[1])); };
    if (t >= 175) { txt("ЛАВРАЗ", PT("na", -60, 55), 46); txt("ГОНДВАН", PT("afr", 20, -10), 46); } if (t >= 230) txt("П А Н Г Е Й", PT("afr", -5, 20), 58, "#fde68a");
    if (v === "fos") for (const [, col, occ] of FOS) for (const [pl, lo, la] of occ) { const p = PT(pl, lo, la); c.fillStyle = col + "bb"; c.beginPath(); c.arc(X0(p[0]), Y0(p[1]), 26 * s, 0, TAU); c.fill(); }
    if (v === "rock") { c.strokeStyle = "#7f1d1d"; c.lineWidth = 9 * s; c.lineCap = "round"; for (const [pl, ln] of ROCK) { c.beginPath(); unwrapLL(ln.map((p) => qLL(R[pl], p))).forEach(([lo, la], i) => {
      const x = (lo + 180) / 360 * W, y = Y0(la); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); } }
    if (v === "ice") { let cv = [0, 0, 0]; const ps = ICE.map(([pl, lo, la]) => PT(pl, lo, la)); ps.forEach((p) => { const w = vec(p[0], p[1]); cv = [cv[0] + w[0], cv[1] + w[1], cv[2] + w[2]]; });
      const ce = llOf(unit(cv)); c.fillStyle = "rgba(248,250,252,.9)"; c.strokeStyle = "#e0f2fe"; c.lineWidth = 5 * s;
      for (const p of ps) { const x = X0(p[0]), y = Y0(p[1]), b = bearing(ce, p) * D2R; c.beginPath(); c.arc(x, y, 18 * s, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x, y);
        c.lineTo(x + Math.sin(b) * 70 * s, y - Math.cos(b) * 70 * s); c.stroke(); }
      txt("мөсөн бүрхүүлийн төв", ce, 28, "#e0f2fe"); }
    if (v === "pmag") for (const [n, pl, lo, la] of PMS) { const p = PT(pl, lo, la); c.fillStyle = "#facc15"; c.beginPath(); c.arc(X0(p[0]), Y0(p[1]), 12 * s, 0, TAU); c.fill(); txt(`${n}: φп ${nf(p[1], 0)}°`,
      [p[0], p[1] + 6], 24); }
  }
  const lA = K.label("", [AT[0], AT[1] + R0 + 0.7, AT[2]], { cls: "hot" }); K.label("Сургалтын бүдүүвч (ойролцоо реконструкц)", [AT[0], AT[1] - R0 - 0.35, AT[2] + 1.2], { wide: true });
  const bd = G.board(1024, 640, { w: 5.4, at: [3.7, 0, 0.6], tilt: -0.9, title: "Палеогазарзүйн зураг" });
  function update() {
    R = rotAll(st.age); const w = atlW(st.age), a2 = st.age >= 250 ? 240 : st.age, r0 = (atlW(a2) - atlW(a2 + 10)) / 100, rate = Math.abs(r0) < 0.05 ? 0 : r0;
    const fm = vw() === "fit" ? misfit(+P.fit || 0) : NaN; cur = { w, rate, fm, ev: evid(vw(), st.age) };
    lA.set(vw() === "fit" ? `Таарах дасгал: ${nf(+P.fit || 0, 1)}°` : `${nfi(st.age)} сая жилийн өмнө · ${perOf(st.age)}`); gDirty = bDirty = true;
  }
  function evid(v, t) {   // нотолгооны хэмжүүр: ижил олдвор/уулсын хэсгүүдийн хоорондын хамгийн их зай (км)
    const R2 = rotAll(t), d = (pts) => { let m = 0; for (const a of pts) for (const b of pts) m = Math.max(m, hav(a, b)); return m; };
    if (v === "fos") return FOS.reduce((s, f) => s + d(f[2].map(([pl, lo, la]) => qLL(R2[pl], [lo, la]))), 0) / FOS.length;
    if (v === "rock") return d([qLL(R2.na, [-56, 49.5]), qLL(R2.eur, [-5, 55])]);
    if (v === "ice") return d(ICE.map(([pl, lo, la]) => qLL(R2[pl], [lo, la])));
    if (v === "pmag") return Math.abs(qLL(R2.eur, [106.9, 47.9])[1]); return NaN;
  }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, q = cur, x0 = 12, y0 = 62, mw = 1000, mh = 500; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    c.drawImage(gb.cv, x0, y0, mw, mh); c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#f8fafc"; c.font = FNT(30, 800);
    c.fillText(textFit(c, vw() === "fit" ? `Өмнөд Америк → Африк: ${nf(+P.fit || 0, 1)}°, дундаж зөрүү ${nfi(q.fm)} км` : `${nfi(st.age)} с.ж. · ${STG(st.age)}`, W - 30), 16, 32);
    c.font = FNT(24, 700); c.fillStyle = "#fde68a";
    c.fillText(textFit(c, `Атлантын өргөн (Ресифи–Камерун) ${nfi(q.w)} км · тэлэлт ≈ ${nf(q.rate, 1)} см/жил · сургалтын бүдүүвч`, W - 30), 16, y0 + mh + 40); bd.dirty();
  }
  function rec(row, data) { X.row(row); st.recs.push(data); if (st.recs.length > 60) st.recs.shift(); }
  const EVN = ["Олдвор", "Уулсын бүс", "Мөстлөг", "Палеосоронзон"];
  function score() {
    const W0 = st.recs.filter((r) => r[0] === 0), E1 = st.recs.filter((r) => r[0] === 1), F2 = st.recs.filter((r) => r[0] === 2), ag = new Set(W0.map((r) => r[1]));
    const c1 = ag.size >= 3 && ag.has(0) && [...ag].some((a) => a >= 150), ev = (k) => E1.some((r) => r[1] === k && r[2] >= 200);
    const c2 = ev(0), c3 = ev(1), c4 = ev(2) || ev(3), fb = F2.length ? F2.reduce((a, b) => (Math.abs(b[1] - best) < Math.abs(a[1] - best) ? b : a)) : null, c5 = !!fb && Math.abs(fb[1] - best) <= 5;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0), wo = W0.filter((r) => r[1] >= 150).pop(), wz = W0.find((r) => r[1] === 0);
    const rt = wo && wz ? (wz[2] - wo[2]) / wo[1] / 10 : NaN, ee = E1.filter((r) => r[2] >= 200).slice(-3).map((r) => `${EVN[r[1]]}: ${nfi(r[3])}${r[1] === 3 ? "°" : " км"} (${nfi(r[2])} с.ж.)`).join("; ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Атлантын өргөнийг ≥ 3 насанд (0 ба ≥ 150 с.ж. оролцуулж) хэмжсэн (20)${Number.isFinite(rt) ? ` — дундаж тэлэлт ${nf(rt, 1)} см/жил` : ""}<br>` +
      `${ok(c2)} Олдворын нотолгоог Пангейн үед (≥ 200 с.ж.) шалгасан (20)<br>${ok(c3)} Аппалач – Каледони уулсын үргэлжлэлийг шалгасан (20)<br>` +
      `${ok(c4)} Пермь-карбоны мөстлөг эсвэл палеосоронзон нотолгоог шалгасан (20)${ee ? " — " + ee : ""}<br>` +
      `${ok(c5)} Өмнөд Америк – Африкийн эргийг ±5°-т таарулсан (20)${fb ? ` — ${nf(fb[1], 1)}° (зөрүү ${nfi(fb[2])} км), хамгийн сайн ${nf(best, 1)}°` : ""}<br>` +
      "Лавлах: Вегенер (1912) — эргийн хэлбэр, олдвор, уулс, мөстлөгийн ул мөр; 1960-аад онд далайн ёроолын тэлэлт ба палеосоронзонгоор батлагдсан. Атлант жилд ≈ 2–4 см тэлдэг. " +
      "Энэ реконструкц — сургалтын бүдүүвч (ойролцоо Эйлерийн туйл), шинжлэх ухааны загвар биш.");
    X.step(5);
  }
  const pAct = () => X.act("run", { n: st.run ? "Зогсоох" : "Цагийг гүйлгэх", icon: st.run ? "pause" : "play", on: st.run });
  return {
    title: "Эх газрын шилжилт: Пангейгаас өнөөг хүртэл, Вегенерийн нотолгоо",
    goal: "250 сая жилээс өнөөг хүртэл эх газрын шилжилтийг цагийн гулсуураар ажиглах: <b>Пангей</b>, <b>Лавраз</b>, <b>Гондван</b>; Вегенерийн <b>нотолгоо</b>-г (эргийн хэлбэр, олдвор, уулс, " +
      "мөстлөгийн ул мөр, палеосоронзон) шалгах; Атлантын тэлэлтийн хурдыг тооцох.",
    kit: ["Дэлхийн бөмбөрцөг — эх газрын хавтан (10 хавтан, Эйлерийн туйлаар)", "Цагийн гулсуур 0–250 сая жил", "Олдворын тархалт (4 зүйл)", "Уулсын бүс, мөстлөгийн ул мөр, палеосоронзон цэгүүд",
      "Өмнөд Америк – Африкийг таарах дасгал", "Палеогазарзүйн зураг (самбар)"],
    theory: "<b>Эх газрын шилжилт</b> (А. Вегенер, 1912): ≈ 300–200 сая жилийн өмнө бүх эх газар <b>Пангей</b>-д нэгдэж байсан; юрийн галавт хойд <b>Лавраз</b> (Хойд Америк, Евроаз) ба өмнөд " +
      "<b>Гондван</b> (Өмнөд Америк, Африк, Энэтхэг, Антарктид, Австрали) болж хуваагдсан, дундуур нь <b>Тетис</b> далай.<br>Хавтангийн хөдөлгөөнийг бөмбөрцөг дээр <b>Эйлерийн туйл</b>-ыг тойрсон эргэлтээр " +
      "илэрхийлнэ. <b>Нотолгоо:</b> Атлантын эргийн таарц (≈ 1 000 м-ийн изобатаар); Мезозавр, Глоссоптерис, Листрозаврын олдвор тив дамжин тархсан; Аппалач – Каледони уулс үргэлжилдэг; " +
      "пермь-карбоны мөстлөгийн ул мөр одоо халуун бүсэд; <b>палеосоронзон</b> налалт → палеоөргөрөг (tan I = 2 tan φ).",
    safety: "Компьютерийн загвар. Хээрт олдвор, чулуулгийн дээж цуглуулахдаа хадан хясаа, нурангид болгоомжтой; хамгаалалттай газар, дурсгалт газарт дээж авахыг хуулиар хориглодог.",
    steps: ["Цагийн гулсуурыг 250 → 0 с.ж. хөдөлгөж (эсвэл «Цагийг гүйлгэх») Пангейн задралыг ажиглана.", "Атлантын өргөнийг 0, 100, 200 с.ж.-д «Бүртгэх» — тэлэлтийн хурдыг тооцно.",
      "Харагдац «Олдвор», «Уулс», «Мөстлөг»: 250 ба 0 с.ж.-д «Бүртгэх» — тархалтын зайг харьцуулна.", "«Палеосоронзон»: Монголын палеоөргөргийг уншина.",
      "«Таарах дасгал»: Өмнөд Америкийг эргүүлж Африктай хамгийн сайн таарах өнцгийг олж «Бүртгэх».", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "age", n: "Нас (сая жилийн өмнө)", u: "с.ж.", min: 0, max: 250, step: 5, v: 250 },
      { k: "view", n: "Харагдац", opts: [["cont", "Эх газар"], ["fos", "Олдворын нотолгоо"], ["rock", "Уулсын бүс (Аппалач – Каледони)"], ["ice", "Пермь-карбоны мөстлөг"],
        ["pmag", "Палеосоронзон (палеоөргөрөг)"], ["fit", "Өмнөд Америк – Африк таарах дасгал"]], v: "cont" },
      { k: "fit", n: "Өмнөд Америкийг эргүүлэх өнцөг", u: "°", min: 0, max: 80, step: 0.5, v: 0 },
      { k: "spd", n: "Хурд", u: "с.ж./с", min: 5, max: 50, step: 5, v: 20 },
    ],
    actions: [{ k: "run", n: "Цагийг гүйлгэх", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Нас, сая жилийн өмнө", y: "Атлантын өргөн, км", type: "both", xr: [0, 250], series: [{ n: "Хэмжсэн", c: "#dc2626" }, { n: "Реконструкц (бүдүүвч)", c: "#2563eb" }] },
    cols: ["Төрөл", "Нас, с.ж.", "Хэмжсэн", "Тайлбар"],
    view: K.view(SM ? { w: 11.6, h: 8.6, target: [0.2, 2.7, 0], dir: [0, 0.4, 1] } : { w: 14.2, h: 7.6, target: [0.5, 2.8, 0], dir: [0, 0.4, 1] }),
    reset() { st.seed = seed0(); st.age = +P.age >= 0 ? +P.age : 250; st.run = false; st.recs = []; X.clearRows(); X.result(null); pAct();
      const th = []; for (let a = 0; a <= 250; a += 10) th.push([a, +atlW(a).toFixed(1)]); X.plotSet(1, th); X.plotSet(0, []); update(); },
    onParam(k) { if (k === "age") st.age = clamp(+P.age || 0, 0, 250); if (k === "view") X.step(vw() === "fit" ? 4 : vw() === "pmag" ? 3 : 2); update(); },
    onAction(k) {
      const v = vw(), q = cur;
      if (k === "run") { st.run = !st.run; if (st.run && st.age <= 0) st.age = 250; pAct(); if (st.run) X.step(0); }
      else if (k === "rec") {
        if (v === "fit") { rec(["Таарах дасгал", "—", `${nf(+P.fit || 0, 1)}°`, `дундаж зөрүү ${nfi(q.fm)} км`], [2, +P.fit || 0, +q.fm.toFixed(1)]); X.step(4); }
        else if (v === "cont") { rec(["Атлантын өргөн", nfi(st.age), `${nfi(q.w)} км`, `тэлэлт ≈ ${nf(q.rate, 1)} см/жил`], [0, Math.round(st.age), +q.w.toFixed(1)]);
          X.plotSet(0, st.recs.filter((r) => r[0] === 0).map((r) => [r[1], r[2]]).sort((a, b) => a[0] - b[0])); X.step(1); }
        else { const ki = ["fos", "rock", "ice", "pmag"].indexOf(v), e = q.ev;
          rec([EVN[ki], nfi(st.age), ki === 3 ? `φп ${nf(e, 1)}°` : `${nfi(e)} км`, ki === 3 ? "Монгол (УБ)-ын палеоөргөрөг" : "ижил нотолгооны хэсгүүдийн хамгийн их зай"], [1, ki, Math.round(st.age), +e.toFixed(1)]);
          X.step(ki === 3 ? 3 : 2); } }
      else if (k === "res") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05);
      if (st.run) { st.age = Math.max(0, st.age - dt * (+P.spd || 20)); if (st.age <= 0) { st.run = false; pAct(); } update(); if ((sAc += dt) >= 0.25 || !st.run) { sAc = 0; X.setParam("age", r2(st.age, 5)); } }
      if ((gAc += dt) >= (st.run ? 0.2 : 0.1) && gDirty) { gAc = 0; gDirty = false; gb.repaint(); bDirty = true; }
      if ((bAc += dt) >= 0.2 && bDirty && !gDirty) { bAc = 0; bDirty = false; drawBoard(); }
    },
    read: () => { const q = cur; return [["Нас", `${nfi(st.age)} сая жил (${perOf(st.age)})`], ["Үе шат", STG(st.age)], ["Атлантын өргөн (бүдүүвч)", nfi(q.w), "км"],
      ["Тэлэлтийн хурд", nf(q.rate, 1), "см/жил"], ["Нотолгооны хэмжүүр", Number.isFinite(q.ev) ? (vw() === "pmag" ? `φп ${nf(q.ev, 1)}°` : `${nfi(q.ev)} км`) : "—"],
      ["Таарах өнцөг / зөрүү", vw() === "fit" ? `${nf(+P.fit || 0, 1)}° / ${nfi(q.fm)} км` : "—"]]; },
    busy: () => st.run,
    snap: () => pack({ seed: st.seed, age: +st.age.toFixed(3), run: st.run ? 1 : 0, recs: st.recs }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.age = num(s.age, 0, 250, st.age); st.run = !!s.run;
      st.recs = arrIn(s.recs, 60).filter((r) => (r[0] === 0 || r[0] === 2 ? r.length >= 3 : r[0] === 1 && r.length >= 4)).map((r) => (r[0] === 0 ? [0, Math.round(num(r[1], 0, 250, 0)), num(r[2], 0, 2e4, 0)]
        : r[0] === 2 ? [2, num(r[1], 0, 80, 0), num(r[2], 0, 2e4, 0)] : [1, Math.round(num(r[1], 0, 3, 0)), Math.round(num(r[2], 0, 250, 0)), num(r[3], 0, 2e4, 0)]));
      X.plotSet(0, st.recs.filter((r) => r[0] === 0).map((r) => [r[1], r[2]]).sort((a, b) => a[0] - b[0])); pAct(); update();
    },
    dispose() {},
  };
};

/* ======================= belt — нарны цацраг ба дулааны бүслүүр ======================= */
// агаар мандлын дээд хилийн хоногийн цацраг (МЖ/м²): тэнхлэгийн хазайлт ε-ийг өөрчилж болно, зай r — kep()-ээр
const S0 = 1361;
function qDay(lat, doy, eps) {
  const k = kep(doy, E0), d = Math.asin(Math.sin(eps * D2R) * Math.sin(k.Ls * D2R)), f = lat * D2R, x = clamp(-Math.tan(f) * Math.tan(d), -1, 1), h0 = Math.acos(x);
  return Math.max(0, S0 * 86400 / Math.PI / (k.r * k.r) * (h0 * Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.sin(h0)) / 1e6);
}
const qYear = (lat, eps) => { let s = 0; for (let d = 1; d <= 365; d += 2) s += qDay(lat, d, eps) * 2; return s / 1000; };   // ГЖ/м²
const beltOf = (lat, e) => (Math.abs(lat) <= e ? "халуун" : Math.abs(lat) < 90 - e ? `${lat > 0 ? "хойд" : "өмнөд"} сэрүүн` : `${lat > 0 ? "хойд" : "өмнөд"} хүйтэн`);
M.belt = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, R0 = 2.3, AT = [-3.4, 3.1, -0.8], C0 = new T.Vector3(...AT), GP = [2.4, 0, 1.0];
  const st = { seed: seed0(), recs: [] }; let cur = null, bDirty = true, bAc = 1, HM = null, hmE = -1;
  const eps = () => clamp(+P.tilt || 0, 0, 45), lat = () => clamp(+P.lat || 0, -90, 90), doy = () => clamp(+P.doy || 172, 1, 365), shw = () => (P.show === "q" ? "q" : "belts");
  const gb = globe(G, K, D, { r: R0, at: AT, tilt: 0, grid: false, amb: 0.12, paint: (c, W, H) => paint(c, W, H), tag: "Дэлхий — нар зүүн талаас; дулааны бүслүүр (хил нь ε ба 90° − ε)" });
  gb.setSun(new T.Vector3(-1, 0, 0)); lamp(K, X, [AT[0] - 5.4, AT[1], AT[2]], 0.6);
  function paint(c, W, H) {
    c.drawImage(earthBase(D, W, H), 0, 0, W, H); const e = eps(), Y = (la) => (90 - la) / 180 * H, s = W / 2048;
    if (shw() === "q") { const g = grid(180, 90); for (let j = 0; j < 90; j++) { const v = qDay(89 - 2 * j, doy(), e); for (let i = 0; i < 180; i++) g.a[j * 180 + i] = v; }
      c.globalAlpha = 0.62; c.drawImage(rasterize(g, (v) => cmap("heat", clamp(v / 50, 0, 1)), { slot: "gglb-q" }), 0, 0, W, H); c.globalAlpha = 1; }
    else { const band = (a, b, col) => { c.fillStyle = col; c.fillRect(0, Y(b), W, Y(a) - Y(b)); };
      band(-e, e, "rgba(239,68,68,.30)"); band(e, 90 - e, "rgba(34,197,94,.20)"); band(-90 + e, -e, "rgba(34,197,94,.20)"); band(90 - e, 90, "rgba(191,219,254,.55)"); band(-90, -90 + e, "rgba(191,219,254,.55)"); }
    c.strokeStyle = "rgba(255,255,255,.3)"; c.lineWidth = 1.5 * s; c.beginPath(); for (let lo = -180; lo <= 180; lo += 30) { const x = (lo + 180) / 360 * W; c.moveTo(x, 0); c.lineTo(x, H); }
    for (let la = -60; la <= 60; la += 30) { c.moveTo(0, Y(la)); c.lineTo(W, Y(la)); } c.stroke();
    c.lineWidth = 5 * s; for (const [la, col] of [[e, "#fde047"], [-e, "#fde047"], [90 - e, "#93c5fd"], [-90 + e, "#93c5fd"]]) { c.strokeStyle = col; c.beginPath(); c.moveTo(0, Y(la)); c.lineTo(W, Y(la)); c.stroke(); }
    if (shw() === "belts") { c.font = FNT(Math.round(40 * s), 800); c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 7 * s; c.strokeStyle = "rgba(15,23,42,.8)"; c.fillStyle = "#fff7ed";
      for (const lo of [-120, 0, 120]) { const x = (lo + 180) / 360 * W; for (const [t, la] of [["ХАЛУУН", 0], ["СЭРҮҮН", 45], ["СЭРҮҮН", -45], ["ХҮЙТЭН", 79], ["ХҮЙТЭН", -79]]) {
        const y = Y(la === 45 || la === -45 ? Math.sign(la) * (e + (90 - 2 * e) / 2) : la === 79 || la === -79 ? Math.sign(la) * (90 - e / 2) : 0); if (la && Math.abs(Y(0) - y) < 30 * s) continue;
        c.strokeText(t, x, y); c.fillText(t, x, y); } } }
  }
  const rays = K.inst(K.rodGeo(), 9, { glow: true }); for (let i = 0; i < 9; i++) rays.color(i, "#fde68a");
  const sub = gb.marker(0, 0, "#facc15", R0 * 0.05), mk = gb.marker(0, 0, "#f43f5e", R0 * 0.04), lM = K.label("", mk, { cls: "hot" });
  X.tag(rays.mesh, "Нарны параллель туяа — өндөр өргөрөгт налуу тусч, нэг туяа их талбайд тархана");
  /* ---- гномон (үдийн сүүдэр) ба цацраг хэмжигч ---- */
  const gg = new T.Group(); gg.position.set(...GP); K.root.add(gg);
  gg.add(K.sculpt("gg-gnom", (s) => s.cyl(1.4, 1.45, 0.1, 0, 0, 0, "#e7e5e4").cyl(0.035, 0.035, 1.0, 0, 0.1, 0, "#334155", { m: 0.6 }).sph(0.06, 0, 1.12, 0, "#334155")
    .cyl(0.22, 0.26, 0.12, 1.05, 0.1, 0.75, "#1f2937").sph(0.15, 1.05, 0.22, 0.75, "#e0f2fe")));
  X.tag(gg, "Гномон (1 м) — үдийн сүүдрийн уртаар нарны өндрийг хэмжинэ; хажууд нь цацраг хэмжигч (пиранометр)");
  const shadow = K.rod(0.05, "#111827"); gg.add(shadow); const sunB = new T.Mesh(K.ballGeo(), K.own("#fde047", { e: "#facc15", ei: 1.6 })); sunB.scale.setScalar(0.12); gg.add(sunB);
  const arc = K.trace(36, "#fcd34d", 0.012, { parent: gg }); { const pts = []; for (let k = 0; k <= 36; k++) { const a = k / 36 * Math.PI; pts.push([0, 0.1 + Math.sin(a) * 2.2, Math.cos(a) * 2.2]); } arc.set(pts); }
  const lG = K.label("", [GP[0], 2.75, GP[2]], { cls: "hot" });
  const bd = G.board(1024, 640, { w: 4.6, at: [-0.2, 0, 3.0], tilt: -1.0, title: "Цацрагийн зураг: өргөрөг × огноо" });
  function heat() { if (hmE === eps() && HM) return HM; hmE = eps(); const g = grid(73, 90); for (let j = 0; j < 90; j++) for (let i = 0; i < 73; i++) g.a[j * 73 + i] = qDay(89 - 2 * j, 1 + i * 5, hmE);
    return (HM = g); }
  function upd() {
    const e = eps(), f = lat(), n = doy(), k = kep(n, E0), dS = Math.asin(Math.sin(e * D2R) * Math.sin(k.Ls * D2R)) * R2D, alt = 90 - Math.abs(f - dS), x = -Math.tan(f * D2R) * Math.tan(dS * D2R);
    const dl = x <= -1 ? 24 : x >= 1 ? 0 : 2 * Math.acos(x) * R2D / 15, Q = qDay(f, n, e);
    // тэнхлэг: нар руу чиглэсэн бүрдэл = δ (sin δ = sin ε sin Ls), үлдсэн хэсэг нь камерын чиглэлд
    const sd = Math.sin(dS * D2R), se = Math.sin(e * D2R), zc = Math.sqrt(Math.max(0, se * se - sd * sd)) * (Math.cos(k.Ls * D2R) >= 0 ? 1 : -1), A = new T.Vector3(-sd, Math.cos(e * D2R), zc).normalize();
    gb.tilt.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), A); gb.spin.rotation.y = -Math.PI / 2 - 15 * D2R;
    for (let i = 0; i < 9; i++) { const t = (-80 + i * 20) * D2R, hp = new T.Vector3(-Math.cos(t), Math.sin(t), 0).multiplyScalar(R0).add(C0); rays.seg(i, [AT[0] - 4.8, hp.y, AT[2]], hp, 0.02); }
    sub.position.copy(gb.ll(dS, -15, 1.02)); mk.position.copy(gb.ll(f, -15, 1.02)); lM.set(`${latS(f, 0)}: ${nf(Q, 1)} МЖ/м²`);
    const L = alt > 0.5 ? Math.min(3.2, 1 / Math.tan(alt * D2R)) : 0, dir = f >= dS ? -1 : 1; shadow.visible = L > 0; if (L > 0) K.seg(shadow, [0, 0.11, 0], [0, 0.11, dir * L], 0.05);
    const a2 = clamp(alt, 0, 90) * D2R; sunB.position.set(0, 0.1 + Math.sin(a2) * 2.2, -dir * Math.cos(a2) * 2.2); sunB.visible = alt > 0;
    lG.set(alt > 0 ? `Үд: нар ${nf(alt, 1)}°, сүүдэр ${L >= 3.2 ? "> 3.2" : nf(L, 2)} м` : "Туйлын шөнө — нар мандахгүй");
    cur = { e, f, n, dS, alt, dl, Q, Y: qYear(f, e), belt: beltOf(f, e) }; bDirty = true;
  }
  function drawBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, q = cur, x0 = 70, y0 = 60, mw = 860, mh = 480; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    c.imageSmoothingEnabled = true; c.drawImage(rasterize(heat(), (v) => cmap("heat", clamp(v / 50, 0, 1)), { slot: "gglb-hm" }), x0, y0, mw, mh);
    const X1 = (d) => x0 + (d - 1) / 364 * mw, Y1 = (la) => y0 + (90 - la) / 180 * mh; c.lineWidth = 3;
    for (const [la, col] of [[q.e, "#fde047"], [-q.e, "#fde047"], [90 - q.e, "#93c5fd"], [-90 + q.e, "#93c5fd"]]) { c.strokeStyle = col; c.setLineDash([10, 7]); c.beginPath(); c.moveTo(x0, Y1(la));
      c.lineTo(x0 + mw, Y1(la)); c.stroke(); }
    c.setLineDash([]); c.strokeStyle = "#ffffff"; c.lineWidth = 3; c.beginPath(); c.arc(X1(q.n), Y1(q.f), 10, 0, TAU); c.stroke();
    c.font = FNT(18, 700); c.fillStyle = "#cbd5e1"; c.textAlign = "right"; c.textBaseline = "middle"; for (const la of [90, 45, 0, -45, -90]) c.fillText(`${la}°`, x0 - 8, Y1(la));
    c.textAlign = "center"; c.textBaseline = "top"; [[1, "1/1"], [80, "3/21"], [172, "6/21"], [266, "9/23"], [355, "12/21"]].forEach(([d, t]) => c.fillText(t, X1(d), y0 + mh + 6));
    legendBar(c, "heat", 0, 50, x0 + mw + 18, y0, 26, mh, "МЖ/м²", { color: "#e2e8f0", s: 16 });
    c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#f8fafc"; c.font = FNT(28, 800);
    c.fillText(textFit(c, `ε = ${nf(q.e, 2)}° · ${latS(q.f, 0)} · ${dateOf(q.n)} · ${nf(q.Q, 1)} МЖ/м² · жилд ${nf(q.Y, 2)} ГЖ/м²`, W - 30), 16, 30);
    c.font = FNT(20, 700); c.fillStyle = "#fde68a"; c.fillText(textFit(c, `Шар — эргэх тойрог ±${nf(q.e, 1)}°, цэнхэр — туйлын тойрог ±${nf(90 - q.e, 1)}°`, W - 30), 16, H - 28); bd.dirty();
  }
  function rec(row, data) { X.row(row); st.recs.push(data); if (st.recs.length > 80) st.recs.shift(); }
  function plot() { const e = eps(), pts = st.recs.filter((r) => Math.abs(r[3] - e) < 0.01).map((r) => [r[1], r[5]]).sort((a, b) => a[0] - b[0]); X.plotSet(0, pts);
    const th = []; for (let la = -90; la <= 90; la += 5) th.push([la, +qYear(la, e).toFixed(3)]); X.plotSet(1, th); }
  function score() {
    const R = st.recs, nearS = (d, t) => Math.abs(d - t) <= 3;
    const c1 = R.some((r) => Math.abs(Math.abs(r[1]) - r[3]) <= 1 && (r[1] >= 0 ? nearS(r[2], 172) : nearS(r[2], 355)) && r[6] >= 88);
    const c2 = R.some((r) => Math.abs(Math.abs(r[1]) - (90 - r[3])) <= 1 && (nearS(r[2], 172) || nearS(r[2], 355)) && (r[7] <= 0.5 || r[7] >= 23.5));
    const ls = new Set(R.map((r) => Math.round(r[1]))), c3 = ls.size >= 4 && R.some((r) => Math.abs(r[1]) <= 5) && R.some((r) => Math.abs(r[1]) >= 60);
    const c4 = new Set(R.map((r) => r[3])).size >= 2; let c5 = false; for (const a of R) for (const b of R) if (a[1] === b[1] && Math.abs(a[2] - b[2]) >= 60) c5 = true;
    const sc = (c1 ? 25 : 0) + (c2 ? 25 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0), e = eps();
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Эргэх тойрогт (|φ| = ε) туйлын өдөр нар оройд (≈ 90°) гарахыг баталсан (25)<br>` +
      `${ok(c2)} Туйлын тойрогт (|φ| = 90° − ε) туйлын өдөр нар жаргахгүй / мандахгүйг баталсан (25)<br>${ok(c3)} Жилийн нийлбэрийг ${ls.size} өргөрөгт (экватор ба ≥ 60° оролцуулж) тооцсон (≥ 4; 20)<br>` +
      `${ok(c4)} Тэнхлэгийн хазайлтыг өөрчилж бүслүүрийн хилийг харьцуулсан (15)<br>${ok(c5)} Нэг өргөрөгт өөр улиралд хэмжсэн (15)<br>` +
      `Лавлах (ε = ${nf(e, 2)}°): экватор ≈ ${nf(qYear(0, e), 1)}, 45° ≈ ${nf(qYear(45, e), 1)}, туйл ≈ ${nf(qYear(90, e), 1)} ГЖ/м² жилд (агаар мандлын дээд хил); ` +
      "бодит ε = 23.44° → эргэх тойрог 23.44°, туйлын тойрог 66.56°. Газрын гадарга дээр үүл, агаар мандал цацрагийн ≈ 30–50 %-ийг саатуулна.");
    X.step(5);
  }
  return {
    title: "Нарны цацраг ба дулааны бүслүүр: эргэх ба туйлын тойрог",
    goal: "Нарны цацрагийн хүрэлт өргөргөөр хэрхэн өөрчлөгдөхийг тооцож <b>халуун</b>, хоёр <b>сэрүүн</b>, хоёр <b>хүйтэн</b> дулааны бүслүүр, <b>эргэх ба туйлын тойрог</b>-ийн хилийг тогтоох; " +
      "гномоны сүүдрээр нарны өндрийг хэмжиж, <b>жилийн цацрагийн нийлбэр</b>-ийг харьцуулах; тэнхлэгийн хазайлтыг өөрчлөх туршилт хийх.",
    kit: ["Дэлхийн бөмбөрцөг (дулааны бүслүүрийн будагтай)", "Нарны чийдэн, параллель туяа", "Гномон 1 м (үдийн сүүдэр)", "Цацраг хэмжигч (пиранометр)", "Өргөрөг × огнооны цацрагийн зураг (самбар)",
      "Тэнхлэгийн хазайлтын тохируулга"],
    theory: "Нарны цацраг гадаргад <b>налуу</b> тусах тусам нэгж талбайд бага энерги ирнэ: I = S₀·sin h (S₀ = 1 361 Вт/м²). Хоногийн нийлбэр: Q = (S₀·86 400/π)(1/r²)(H₀ sin φ sin δ + cos φ cos δ sin H₀), " +
      "cos H₀ = −tan φ tan δ, нарны хазайлт sin δ = sin ε · sin Ls.<br><b>Эргэх тойрог</b> (±ε = ±23.44°) — нар жилд нэг удаа оройд гарах хил; <b>туйлын тойрог</b> (±(90° − ε) = ±66.56°) — туйлын өдөр, шөнө " +
      "эхлэх хил.<br>Дулааны бүслүүр: <b>халуун</b> (эргэх тойргуудын хооронд), <b>сэрүүн</b> (эргэх ба туйлын тойргийн хооронд), <b>хүйтэн</b> (туйлын тойргоос туйл хүртэл). Нарны үдийн өндөр h = 90° − |φ − δ|; " +
      "гномоны сүүдэр L = H / tan h.",
    safety: "Нар руу шууд хэзээ ч бүү хар — нарны өндрийг зөвхөн сүүдрээр хэмжинэ. Зуны үд дунд гадаа удаан ажиллахдаа малгай, нарны тос хэрэглэж, ус уух; УБ-д ч хэт ягаан туяаны индекс өндөр байдаг.",
    steps: ["Өргөрөг, огноог өөрчилж бөмбөрцөг, гномоны сүүдэр, цацрагийн зургийг ажиглана.", "Эргэх тойрог дээр (φ = ε) туйлын өдөр «Цацраг бүртгэх» — нар оройд байна.",
      "Туйлын тойрог дээр (φ = 90° − ε) туйлын өдрүүдэд бүртгэж өдрийн урт 0 / 24 цагийг батална.", "Экватор, 30°, 45°, 60°, туйлд бүртгэж жилийн нийлбэрийн графикийг гаргана.",
      "Тэнхлэгийн хазайлтыг (0°, 45°) өөрчилж бүслүүрийн хил хэрхэн шилжихийг харьцуулна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "lat", n: "Өргөрөг φ", u: "°", min: -90, max: 90, step: 1, v: 47 },
      { k: "doy", n: "Огноо (жилийн өдөр)", u: "", min: 1, max: 365, step: 1, v: 172 },
      { k: "tilt", n: "Тэнхлэгийн хазайлт ε", u: "°", min: 0, max: 45, step: 0.02, v: 23.44 },
      { k: "show", n: "Бөмбөрцөг", opts: [["belts", "Дулааны бүслүүр"], ["q", "Хоногийн цацраг (огноогоор)"]], v: "belts" },
    ],
    actions: [{ k: "rec", n: "Цацраг бүртгэх", icon: "rec", pri: true }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Өргөрөг φ, °", y: "Жилийн цацраг, ГЖ/м²", type: "both", xr: [-90, 90], series: [{ n: "Бүртгэсэн", c: "#dc2626" }, { n: "Онол (одоогийн ε)", c: "#2563eb" }] },
    cols: ["Өргөрөг", "Огноо", "ε, °", "Нарны үдийн өндөр", "Өдрийн урт", "Хоногийн Q, МЖ/м²", "Жилд, ГЖ/м²", "Бүслүүр"],
    view: K.view(SM ? { w: 12.4, h: 8.6, target: [-0.6, 2.5, 0.2], dir: [0, 0.5, 1] } : { w: 14.6, h: 7.8, target: [-0.3, 2.6, 0.2], dir: [0, 0.5, 1] }),
    reset() { st.seed = seed0(); st.recs = []; X.clearRows(); X.result(null); gb.repaint(); upd(); plot(); },
    onParam(k) { if (k === "tilt" || k === "show" || (k === "doy" && shw() === "q")) gb.repaint(); upd(); if (k === "tilt") { plot(); X.step(4); } },
    onAction(k) {
      const q = cur;
      if (k === "rec") { rec([latS(q.f, 0), dateOf(q.n), nf(q.e, 2), `${nf(q.alt, 1)}°`, hm(q.dl), nf(q.Q, 2), nf(q.Y, 3), q.belt],
        [0, q.f, q.n, +q.e.toFixed(2), +q.Q.toFixed(3), +q.Y.toFixed(4), +q.alt.toFixed(2), +q.dl.toFixed(3)]); plot();
        if (Math.abs(Math.abs(q.f) - q.e) <= 1) X.step(1); if (Math.abs(Math.abs(q.f) - (90 - q.e)) <= 1) X.step(2); if (new Set(st.recs.map((r) => Math.round(r[1]))).size >= 4) X.step(3); else X.step(0); }
      else if (k === "res") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if ((bAc += dt) >= 0.1 && bDirty) { bAc = 0; bDirty = false; drawBoard(); } },
    read: () => { const q = cur; return [["Өргөрөг", latS(q.f, 0)], ["Огноо", dateOf(q.n)], ["Нарны хазайлт δ", sg(q.dS, 2), "°"], ["Нарны үдийн өндөр", nf(Math.max(q.alt, 0), 1), "°"],
      ["Өдрийн урт", hm(q.dl)], ["Хоногийн цацраг Q", nf(q.Q, 2), "МЖ/м²"], ["Жилийн нийлбэр", nf(q.Y, 3), "ГЖ/м²"], ["Дулааны бүслүүр", q.belt]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, recs: st.recs }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.recs = arrIn(s.recs, 80).filter((r) => r.length >= 8).map((r) => [0, num(r[1], -90, 90, 0), Math.round(num(r[2], 1, 365, 172)), num(r[3], 0, 45, 23.44), num(r[4], 0, 100, 0), num(r[5], 0, 20, 0),
        num(r[6], -90, 90, 0), num(r[7], 0, 24, 12)]);
      upd(); plot();
    },
    dispose() {},
  };
};

GK.engine("gglb", M);
})();
