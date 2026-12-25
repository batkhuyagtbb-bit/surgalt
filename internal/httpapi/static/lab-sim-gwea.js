/* surgalt.mn — лабораторийн хөдөлгүүр «gwea»: цаг уур — агаарын масс, ерөнхий эргэлт, фронт, циклон, урьдчилсан мэдээ, далай–агаар (SGGeoKit + SGGeoData).
   airmass  — бөмбөрцөг дээр агаарын массын 6 төрлийн (A, cP, mP, cT, mT, E) тархалт (D.climRaster-аас ангилсан) ба үүсэх төв; 7 замаар агаарын «бөөм»
              хөөргөж, доорх гадаргын нөлөөгөөр T, q хувирах (сулралтын загвар, τ 2–5 хоног), конденсац; эцсийн массыг таамаглах; Монголд нөлөөлөх масс.
   circ     — ерөнхий эргэлт: гадаргын салхины бөөм (пассат, баруун салхи, туйлын зүүн салхи), тийрэлтэт урсгал, Хэдли/Феррел/туйлын эсийн хүрд (меридианы
              зүсэлт), ITCZ-ийн улирлын шилжилт (D.climate хур тунадаснаас хэмжинэ), Кориолисын туршилт (инерцийн хөдөлгөөн, хазайлт ≈ f·t/2).
   front    — дулаан, хүйтэн, бөглөрсөн фронтын 3D зүсэлт: фронтын гадарга, агаарын масс, үүлний дараалал (Ci → Cs → As → Ns, Cb), бороо; фронт станцаар
              өнгөрөх явц (T, Td, p, салхи, үүл), синоптик зураг дээр станцын тэмдэглэгээгээр фронт тэмдэглэх, үл мэдэгдэх фронтыг таних.
   cyclone  — барометрийн гадарга (даралтын 3D талбар), изобар, газрын салхи (геострофын + үрэлт), Кориолис ба хагас бөмбөрцөг, градиент салхи, Норвегийн
              загварын 6 үе, Азийн (Сибирийн) антициклон (1-р сар); эргэлтийн чиглэлийг таамаглах.
   forecast — Монголын рельеф дээрх синоптик зураг: даралтын системийн шилжилт (экстраполяц), ансамбль (12 гишүүн), хот сонгож 24/48/72 цагийн T, хур, салхины
              мэдээ гаргаж seed-ийн «бодит» үр дүнтэй тулгаж оноо авах.
   ocean    — далайн урсгал ба эргийн уур амьсгал (ижил өргөрөгийн дулаан/хүйтэн урсгалтай эрэг), Номхон далайн экваторын 3D зүсэлт: Уокерын эргэлт, термоклин,
              SST аномали, SOI, Эль-Ниньо/Ла-Нинья, үл мэдэгдэх жилийг ангилах; Өмнөд Азийн муссон (хуурай газар–далайн ΔT, Мумбайн хур тунадас).
   Бүх загвар бүдүүвч — «сургалтын утга»; D.climate нь уур амьсгалын ойролцоо загвар (станцын норм биш). */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE;
const { clamp, lerp, nf, pack, seed0, tx, font } = KIT, { rx, hash } = BIZ;

/* ======================= нийтлэг ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, OM = 7.2921e-5, RE = 6371, RHO = 1.2;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const arrN = (a, n, f) => (Array.isArray(a) ? a.slice(-n) : []).filter((r) => Array.isArray(r)).map(f).filter(Boolean);
const sgn = (v, d = 1) => (Number.isFinite(v) ? (v > 0 ? "+" : v < 0 ? "−" : "") + nf(Math.abs(v), d) : "—");
const sig = (x) => 1 / (1 + Math.exp(-x));
const D = () => window.SGGeoData || null;
const es = (t) => 6.112 * Math.exp(17.62 * t / (243.12 + t));                       // ханасан уурын даралт, гПа (Магнус, ДЦУБ-2008)
const qsat = (t, p = 1000) => { const e = es(t); return 622 * e / (p - 0.378 * e); };   // ханасан хувийн чийг, г/кг
const tdQ = (q, p = 1000) => { const e = q * p / (622 + 0.378 * q), g = Math.log(Math.max(e, 1e-4) / 6.112); return 243.12 * g / (17.62 - g); };
const llTxt = (la, lo) => `${nf(Math.abs(la), 0)}° ${la >= 0 ? "х.ө." : "ө.ө."}, ${nf(Math.abs(lo), 0)}° ${lo >= 0 ? "з.у." : "б.у."}`;
const latTxt = (la) => `${nf(Math.abs(la), 0)}° ${la > 0 ? "х.ө." : la < 0 ? "ө.ө." : ""}`.trim();
const DIR8 = ["хойд", "зүүн хойд", "зүүн", "зүүн өмнөд", "өмнөд", "баруун өмнөд", "баруун", "баруун хойд"];
const dirN = (deg) => (Number.isFinite(deg) ? DIR8[Math.round((((deg % 360) + 360) % 360) / 45) % 8] : "—");
// салхи (u — зүүн тийш, v — хойш, м/с) → салхи ҮЛЭЭХ чиглэл (цаг уурын, 0 = хойдоос)
const wdir = (u, v) => ((Math.atan2(-u, -v) * R2D) + 360) % 360;
const FN = (px, w = 700) => font(px, w);
function bgc(c, W, H, col = "#f8fafc") { c.fillStyle = col; c.fillRect(0, 0, W, H); }
let LANDC = null;
const landP = () => LANDC || (LANDC = D() ? D().W.cont.flatMap((c) => c.polys).concat(D().W.isl.map((i) => i.poly)) : []);
// бөмбөрцгийн тэгш өнцөгт канвас дээр хуурай газар
function eqLand(c, W, H, fill, stroke, lw = 1) {
  c.beginPath(); for (const p of landP()) { p.forEach(([a, b], i) => { const x = (a + 180) / 360 * W, y = (90 - b) / 180 * H; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); }
  if (fill) { c.fillStyle = fill; c.fill("evenodd"); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
const EX = (lo, W) => (lo + 180) / 360 * W, EY = (la, H) => (90 - la) / 180 * H;
// бөмбөрцгийн тавиур (суурь + босоо иш)
function gStand(X, K, x, y, z, r) { X.add(K.sculpt(`gwea-gst|${r}|${y}`, (s) => s.cyl(0.8, 0.9, 0.12, 0, 0, 0, "#3f3a36").cyl(0.06, 0.08, Math.max(0.2, y - r * 0.92), 0, 0.12, 0, "#a16207",
  { m: 0.6 })), x, 0, z); }
// фронтын тэмдэг: cold — гурвалжин, warm — хагас дугуй, occl — ээлжлэн, stat — хоёр талд; тэмдэг нь зурах чиглэлийн ЗҮҮН (дэлгэцийн) талд
function fsym(c, pts, kind, s = 10) {
  if (!pts || pts.length < 2) return; const col = kind === "cold" ? "#2563eb" : kind === "warm" ? "#dc2626" : kind === "occl" ? "#7e22ce" : "#334155";
  c.save(); c.lineWidth = Math.max(2, s * 0.32); c.strokeStyle = kind === "stat" ? "#475569" : col; c.lineJoin = "round"; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x,
    y))); c.stroke();
  let acc = s * 1.3, n = 0; const gap = s * 2.7;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], Lq = Math.hypot(x1 - x0, y1 - y0); if (Lq < 1e-6) continue; const ux = (x1 - x0) / Lq, uy = (y1 - y0) / Lq, nx = uy, ny = -ux;
    while (acc <= Lq) {
      const px = x0 + ux * acc, py = y0 + uy * acc, k = kind === "occl" || kind === "stat" ? (n % 2 ? "warm" : "cold") : kind, sd = kind === "stat" && n % 2 ? -1 : 1;
      c.fillStyle = kind === "stat" ? (k === "cold" ? "#2563eb" : "#dc2626") : col; c.beginPath();
      if (k === "cold") { c.moveTo(px - ux * s * 0.62, py - uy * s * 0.62); c.lineTo(px + nx * s * sd, py + ny * s * sd); c.lineTo(px + ux * s * 0.62, py + uy * s * 0.62); }
      else { const a = Math.atan2(uy, ux); c.arc(px, py, s * 0.62, a, a + Math.PI, sd > 0); }
      c.closePath(); c.fill(); acc += gap; n++;
    }
    acc -= Lq;
  }
  c.restore();
}
// даралтын өнгө (гПа): нам — ягаан/хөх, өндөр — шар/улаан
const PCOL = (p) => { const t = clamp((p - 1013) / 30, -1, 1); return t < 0 ? [236 + (88 - 236) * -t, 240 + (60 - 240) * -t, 255 + (190 - 255) * -t] : [255, 248 + (90 - 248) * t,
  230 + (60 - 230) * t]; };
const chip = (c, x, y, col, t, s = 15, mw = 200) => { c.fillStyle = col; c.fillRect(x, y - s * 0.55, s * 1.1, s * 1.1); c.strokeStyle = "rgba(15,23,42,.4)"; c.strokeRect(x + 0.5, y - s * 0.55 + 0.5,
  s * 1.1, s * 1.1);
  tx(c, t, x + s * 1.5, y, { s, w: 600, b: "middle", max: mw }); };
// салхины сахал (станцын тэмдэглэгээ): dd — үлээх чиглэл (°), ff — м/с (хагас зураас = 2.5 м/с, бүтэн = 5, туг = 25)
function barb(c, x, y, dd, ff, L = 26) {
  const a = (dd - 90) * D2R, ux = Math.cos(a), uy = Math.sin(a), ex = x + ux * L, ey = y + uy * L; c.save(); c.strokeStyle = "#0f172a"; c.fillStyle = "#0f172a"; c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); let v = Math.round(ff / 2.5) * 2.5, p = 0; const nx = -uy, ny = ux;
  while (v >= 25) { c.beginPath(); c.moveTo(ex - ux * p, ey - uy * p); c.lineTo(ex - ux * (p + 6) + nx * 11, ey - uy * (p + 6) + ny * 11); c.lineTo(ex - ux * (p + 8), ey - uy * (p + 8)); c.fill();
    p += 10; v -= 25; }
  while (v >= 5) { c.beginPath(); c.moveTo(ex - ux * p, ey - uy * p); c.lineTo(ex - ux * (p - 3) + nx * 11, ey - uy * (p - 3) + ny * 11); c.stroke(); p += 5; v -= 5; }
  if (v >= 2.5) { c.beginPath(); c.moveTo(ex - ux * (p + 1), ey - uy * (p + 1)); c.lineTo(ex - ux * (p - 1) + nx * 6, ey - uy * (p - 1) + ny * 6); c.stroke(); }
  c.restore();
}
// бөмбөрцөг + самбарын байрлал (утсанд нягт)
const LAYG = (K) => (K.small ? { gx: -2.75, gy: 2.6, gr: 2.0, bw: 5.5, bat: [2.85, 0.12, -0.75], view: K.view({ w: 11.4, h: 5.6, target: [0, 2.55, 0], dir: [0, 0.2, 1] }) }
  : { gx: -4.35, gy: 2.95, gr: 2.3, bw: 7.4, bat: [3.95, 0.1, -0.9], view: K.view({ w: 16.6, h: 6.2, target: [-0.1, 2.75, 0], dir: [0, 0.2, 1] }) });

const M = {};

/* ======================= airmass — агаарын массын төрөл, үүсэх төв, хувирал ======================= */
const AM = [
  { k: "A", n: "Арктикийн (A)", c: "#dbeafe", d: "маш хүйтэн, хуурай, тунгалаг" },
  { k: "cP", n: "Эх газрын сэрүүн (cP)", c: "#3b82f6", d: "хүйтэн, хуурай, тогтвортой" },
  { k: "mP", n: "Далайн сэрүүн (mP)", c: "#14b8a6", d: "сэрүүн, чийглэг, үүлэрхэг" },
  { k: "cT", n: "Эх газрын халуун орны (cT)", c: "#f59e0b", d: "халуун, хуурай, тоостой" },
  { k: "mT", n: "Далайн халуун орны (mT)", c: "#ef4444", d: "дулаан, чийглэг, бүгчим" },
  { k: "E", n: "Экваторын (E)", c: "#a21caf", d: "халуун, маш чийглэг, аадар" },
];
const AMRGB = AM.map((a) => GK.h2r(a.c));
// ангилал (сургалтын босго): s — 0 өвөл … 1 зун (тухайн хагас бөмбөрцөгт); далайн = харьцангуй чийг ≥ 60 %
function amCls(t, q, m, lat) {
  const s = (1 - Math.cos(TAU * (m + 0.5) / 12) * (lat < 0 ? -1 : 1)) / 2, AP = lerp(-30, 3, s), PT = lerp(10, 21, s), mar = q / qsat(t) >= 0.6;
  if (t < AP) return 0; if (t < PT) return mar ? 2 : 1; if (t >= 26 && q >= 20) return 5; return mar ? 4 : 3;
}
const rhLand = (p) => clamp(0.18 + p / 180, 0.18, 0.85), rhSea = (la) => 0.78 + 0.1 * Math.exp(-((la / 12) ** 2));
// [нэр, замын цэгүүд, Монголд төгсөх]
const AMR = [
  ["Арктик → Сибирь → Улаанбаатар", [[95, 80], [100, 64], [106.9, 47.9]], 1],
  ["Сибирь → Шар тэнгис → Токио", [[105, 58], [121, 40], [139.7, 35.7]], 0],
  ["Хойд Атлант → Европ → Улаанбаатар", [[-30, 55], [10, 52], [60, 54], [106.9, 47.9]], 1],
  ["Төв Ази → Зүүнгар → Даланзадгад", [[62, 40], [86, 45], [104.4, 43.6]], 1],
  ["Номхон далай → Зүүн Хятад → Чойбалсан", [[140, 22], [121, 33], [114.5, 48.1]], 1],
  ["Канад → Их нуурууд → Мексикийн булан", [[-100, 62], [-88, 44], [-88, 26]], 0],
  ["Сахар → Газрын дундад тэнгис → Альп", [[5, 25], [12, 36], [11, 47]], 0],
];
const AMS = [[0, [90, 82]], [1, [105, 62]], [1, [-100, 60]], [2, [-35, 52]], [2, [170, 48]], [3, [10, 24]], [3, [62, 38]], [4, [-40, 28]], [4, [-150, 24]], [4, [135, 20]],
  [5, [120, 0]], [5, [-25, 2]]];
const AMC = new Map();
// агаарын массын тархалтын канвас (180 × 90, нэг нүд = 2°) — сараар кэштэй
function amCanvas(m) {
  if (AMC.has(m)) return AMC.get(m);
  const Dd = D(), w = 180, h = 90, R = Dd.climRaster(m, w, h), lm = Dd.landMask(w, h), cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const c = cv.getContext("2d"), im = c.createImageData(w, h), cnt = new Array(6).fill(0);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, la = 90 - (j + 0.5) * 2, t = R.t.a[k], land = lm[k] ? 1 : 0, q = (land ? rhLand(R.p.a[k]) : rhSea(la)) * qsat(t), cl = amCls(t, q, m, la), rgb = AMRGB[cl],
      f = land ? 0.92 : 0.78;
    im.data[k * 4] = rgb[0] * f; im.data[k * 4 + 1] = rgb[1] * f; im.data[k * 4 + 2] = rgb[2] * f; im.data[k * 4 + 3] = 255; cnt[cl] += Math.cos(la * D2R);
  }
  c.putImageData(im, 0, 0); const tot = cnt.reduce((a, b) => a + b, 0) || 1; cv.share = cnt.map((v) => v / tot * 100); AMC.set(m, cv); return cv;
}
// агаарын бөөмийн зам: гадаргын T-д сулрах (τ = 2.2 хоног далай, 3.5 хоног хуурай газар), q — далайн ууршилт / хуурай газрын хатаалт, конденсац
function amFlight(ri, m, v, seed) {
  const Dd = D(), R = rx(hash(seed, ri, m, 7)), rt = AMR[ri][1]; let P = [];
  for (let a = 0; a < rt.length - 1; a++) { const n = Math.max(6, Math.round(GK.hav(rt[a], rt[a + 1]) / 120)), g = GK.gcPath(rt[a], rt[a + 1], n); P = P.concat(a ? g.slice(1) : g); }
  const N = Math.min(P.length, 170), F = (n) => new Float32Array(n), o = { n: N, lo: F(N), la: F(N), d: F(N), day: F(N), ts: F(N), t: F(N), q: F(N), rn: F(N), cls: new Uint8Array(N) };
  let d = 0, day = 0, t = 0, q = 0, rn = 0;
  for (let k = 0; k < N; k++) {
    const [lo, la] = P[k], isL = Dd.W.isLand(lo, la), z = isL ? Math.max(0, Dd.W.elev(lo, la) || 0) : 0, c = Dd.climate(lo, la, m), rs = isL ? rhLand(c.p) : rhSea(la);
    if (k) d += GK.hav(P[k - 1], P[k]);
    if (!k) { t = c.t + (R() - 0.5) * 3; q = rs * qsat(t) * (0.9 + 0.2 * R()); }
    else { const dt = (d - o.d[k - 1]) / (v * 86.4); day += dt; t += (c.t - t) * (1 - Math.exp(-dt / (isL ? 3.5 : 2.2))); q += (rs * qsat(c.t) - q) * (1 - Math.exp(-dt / (isL ? 5 : 1.8))); }
    const qs = qsat(t - (z > 1000 ? 4.5 * (z - 1000) / 1000 : 0), 1013 * Math.exp(-z / 8000)); if (q > qs) { rn += q - qs; q = qs; }
    o.lo[k] = lo; o.la[k] = la; o.d[k] = d; o.day[k] = day; o.ts[k] = c.t; o.t[k] = t; o.q[k] = Math.max(0.05, q); o.rn[k] = rn; o.cls[k] = amCls(t, q, m, la);
  }
  return o;
}
M.airmass = (X, K, B, G) => {
  const P = X.p, SM = K.small, LY = LAYG(K), st = { seed: seed0(), runs: [], nobs: 0, k: 0, on: 0, pg: -1 };
  let FL = null, rot = 0, dirty = true; const gB = KIT.gate(5), MONN = { 0: "1-р сар", 6: "7-р сар" };
  gStand(X, K, LY.gx, LY.gy, 0, LY.gr);
  const GL = G.globe({ r: LY.gr, at: [LY.gx, LY.gy, 0], tilt: 0, grid: true, paint: (c, W, H) => {
    const cv = amCanvas(+P.m); c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, W, H); eqLand(c, W, H, null, "rgba(15,23,42,.75)", 2.2 * W / 2048);
    const s = W / 2048; c.textAlign = "center"; c.textBaseline = "middle"; c.font = FN(46 * s, 800); c.lineWidth = 7 * s; c.strokeStyle = "rgba(15,23,42,.85)"; c.fillStyle = "#ffffff";
    for (const [i, [lo, la]] of AMS) { c.strokeText(AM[i].k, EX(lo, W), EY(la, H)); c.fillText(AM[i].k, EX(lo, W), EY(la, H)); }
  }, tag: "Бөмбөрцөг — агаарын массын тархалт (загвар), үсэг — ердийн үүсэх төв" });
  GL.g.rotation.x = 0.35;
  const pm = GL.marker(0, 0, "#ffffff", LY.gr * 0.07), lP = K.label("", [0, 0, 0], { cls: "hot" }); lP.at(pm);
  const arcs = [0, 1, 2].map(() => GL.arc([0, 0], [1, 1], "#fef08a", 0.03));
  const bd = G.board(1024, 640, { w: LY.bw, at: LY.bat, tilt: -0.12, title: "Агаарын массын зураг" });
  const cur = () => { const k = FL ? Math.min(FL.n - 1, Math.max(0, Math.floor(st.k))) : 0; return k; };
  function build() {
    FL = amFlight(+P.r, +P.m, +P.spd, st.seed); const rt = AMR[+P.r][1];
    arcs.forEach((a, i) => { a.mesh.visible = i < rt.length - 1; if (a.mesh.visible) a.set(rt[i], rt[i + 1], 0.03); });
    place(); chart(); dirty = true;
  }
  function place() {
    const k = cur(), c = FL.cls[k]; pm.position.copy(GL.ll(FL.la[k], FL.lo[k], 1.06)); pm.material = X.mat(AM[c].c, { e: AM[c].c, ei: 0.55 });
    lP.set(`${AM[c].k} · ${nf(FL.t[k], 1)} °C`);
  }
  function chart() {
    const k = cur(), T1 = [], T2 = [], Q = []; for (let i = 0; i <= k; i++) { const x = r2(FL.d[i] / 1000); T1.push([x, r1(FL.t[i])]); T2.push([x, r1(tdQ(FL.q[i]))]); Q.push([x, r1(FL.q[i])]); }
    X.plotSet(0, T1); X.plotSet(1, T2); X.plotSet(2, Q);
  }
  function drawBoard() {
    const c = bd.ctx, W = 1024, H = 640, m = +P.m, cv = amCanvas(m), k = cur(), cl = FL.cls[k], c0 = FL.cls[0]; bgc(c, W, H);
    tx(c, `Агаарын массын тархалт — ${MONN[m]} (загвар) · ${AMR[+P.r][0]}`, 14, 24, { s: 23, w: 800, c: "#1e3a8a", max: W - 28 });
    const Mp = GK.map2d(c, { x: 12, y: 44, w: 640, h: 330, bbox: [-180, -70, 180, 90] }); c.save(); c.imageSmoothingEnabled = false;
    const a = Mp.xy(-180, 90), b = Mp.xy(180, -90); c.beginPath(); c.rect(12, 44, 640, 330); c.clip(); c.drawImage(cv, a[0], a[1], b[0] - a[0], b[1] - a[1]); c.restore();
    for (const p of landP()) Mp.poly(p, null, "rgba(15,23,42,.65)", 1);
    const pts = []; for (let i = 0; i < FL.n; i += 2) pts.push([FL.lo[i], FL.la[i]]); Mp.line(pts, "#111827", 3); Mp.line(pts.slice(0, Math.floor(k / 2) + 1), "#fde047", 3);
    for (const [i, at] of AMS) Mp.text(at, AM[i].k, { size: 15, w: 800, color: "#ffffff", halo: "#0f172acc" });
    Mp.pt([FL.lo[k], FL.la[k]], 8, AM[cl].c, "#0f172a"); Mp.grat(30, { color: "rgba(255,255,255,.3)" }); Mp.frame("#475569", 1.5);
    const x0 = 672; c.fillStyle = "#eef2ff"; c.fillRect(x0, 44, 340, 330); c.fillStyle = AM[cl].c; c.fillRect(x0, 44, 340, 8);
    tx(c, "Агаарын бөөм", x0 + 12, 72, { s: 18, w: 800, c: "#334155" }); tx(c, AM[cl].n, x0 + 12, 102, { s: 22, w: 800, max: 316 }); tx(c, AM[cl].d, x0 + 12, 128, { s: 16, c: "#475569", max: 316 });
    const rh = FL.q[k] / qsat(FL.t[k]) * 100, L1 = [["T", `${nf(FL.t[k], 1)} °C`], ["Гадаргын T", `${nf(FL.ts[k], 1)} °C`], ["Шүүдэр цэг", `${nf(tdQ(FL.q[k]), 1)} °C`], ["q", `${nf(FL.q[k],
      1)} г/кг`],
      ["Харьцангуй чийг", `${nf(rh, 0)} %`], ["Зам", `${nf(FL.d[k], 0)} км · ${nf(FL.day[k], 1)} хоног`], ["Конденсац", `≈ ${nf(FL.rn[k] * 1.5, 1)} мм`]];
    L1.forEach(([n, v], i) => { tx(c, n, x0 + 12, 162 + i * 29, { s: 17, c: "#475569" }); tx(c, v, x0 + 328, 162 + i * 29, { s: 17, w: 800, a: "right" }); });
    tx(c, `Эх үүсвэр: ${AM[c0].k} → одоо: ${AM[cl].k}${c0 !== cl ? " (хувирсан)" : ""}`, x0 + 12, 362, { s: 17, w: 800, c: c0 !== cl ? "#b45309" : "#166534", max: 316 });
    AM.forEach((q, i) => chip(c, 18 + (i % 3) * 336, 404 + Math.floor(i / 3) * 34, q.c, `${q.n} — ${nf(cv.share[i], 0)} %`, 16, 300));
    tx(c, "Хувь — дэлхийн гадаргын хэдэн хувийг эзлэх (загвар, сургалтын утга). Үсэг — ердийн үүсэх төв.", 18, 486, { s: 15, c: "#64748b", max: 990 });
    const rr = st.runs.slice(-4); tx(c, "Дууссан замууд", 18, 520, { s: 17, w: 800, c: "#334155" });
    if (!rr.length) tx(c, "Одоохондоо алга — «Хөөргөх» товчоор агаарын бөөмийг замд гаргана.", 18, 550, { s: 16, c: "#64748b", max: 990 });
    rr.forEach((r, i) => tx(c, `${AMR[r[0]][0]} (${MONN[r[1]]}): ${AM[r[2]].k} → ${AM[r[3]].k}, T ${nf(r[4], 1)} → ${nf(r[5], 1)} °C, q ${nf(r[6], 1)} → ${nf(r[7], 1)} г/кг` +
      (r[9] >= 0 ? ` · таамаг ${AM[r[9]].k} ${r[9] === r[3] ? "✓" : "✗"}` : ""), 18, 550 + i * 22, { s: 15, max: 990 }));
    bd.dirty();
  }
  function arrive() {
    const N = FL.n - 1; st.k = N; st.on = 0; X.act("go", { n: "Хөөргөх", on: false });
    st.runs.push([+P.r, +P.m, FL.cls[0], FL.cls[N], r1(FL.t[0]), r1(FL.t[N]), r1(FL.q[0]), r1(FL.q[N]), r1(FL.rn[N] * 1.5), st.pg]); if (st.runs.length > 30) st.runs.shift();
    X.row([AMR[+P.r][0].split(" → ").pop(), MONN[+P.m], nf(FL.day[N], 1), "төгсгөл", nf(FL.t[N], 1), nf(FL.q[N], 1), `${AM[FL.cls[0]].k} → ${AM[FL.cls[N]].k}`]);
    const g = st.pg; X.note(g >= 0 ? `Хүрэв: ${AM[FL.cls[N]].n} — таны таамаг ${AM[g].k} ${g === FL.cls[N] ? "✓" : "✗"}` : `Хүрэв: ${AM[FL.cls[N]].n}`, g >= 0 && g !== FL.cls[N]);
    st.pg = -1; X.step(AMR[+P.r][2] ? 4 : 3); dirty = true;
  }
  function score() {
    const R = st.runs, ms = new Set(R.map((r) => r[1])), rs = new Set(R.map((r) => r[0])), tr = R.filter((r) => r[2] !== r[3]), gOk = R.filter((r) => r[9] >= 0 && r[9] === r[3]).length;
    const mn = R.filter((r) => AMR[r[0]][2]), mnS = new Set(mn.map((r) => r[1]));
    const c1 = rs.size >= 3, c2 = ms.size >= 2, c3 = tr.length >= 1, c4 = st.nobs >= 6, c5 = gOk >= 2, c6 = mnS.size >= 2;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0) + (c6 ? 15 : 0), t3 = tr[0] ? ` — жишээ: ${AMR[tr[0][0]][0]}: ${AM[tr[0][2]].k} → ${AM[tr[0][3]].k}` : "";
    const w = mn.find((r) => r[1] === 0), s = mn.find((r) => r[1] === 6);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${rs.size} өөр замаар агаарын бөөм хөөргөсөн (≥ 3, 20)<br>${ok(c2)} Өвөл ба зуны аль алинд туршсан (15)<br>` +
      `${ok(c3)} Агаарын массын хувирлыг илрүүлсэн (15)${t3}<br>${ok(c4)} Замын дундах хэмжилт ${st.nobs} (≥ 6, 15)<br>${ok(c5)} Эцсийн массыг зөв таамагласан: ${gOk} (≥ 2, 20)<br>` +
      `${ok(c6)} Монголд хүрэх замыг өвөл, зун хоёуланд нь (15)${w ? ` — өвөл ${AM[w[3]].k} (${nf(w[5], 0)} °C)` : ""}${s ? `, зун ${AM[s[3]].k} (${nf(s[5], 0)} °C)` : ""}<br>` +
      "Лавлах: Монголд өвөл Сибирийн антициклоны эх газрын сэрүүн (cP), заримдаа арктикийн (A) агаар; зун эх газрын агаар халж (cT шинжтэй), зүүн хэсэгт Номхон далайн чийглэг агаар (муссоны захын нөлөө) нэвтэрнэ.");
    X.step(5);
  }
  return {
    title: "Агаарын массын хөдөлгөөн: төрөл, үүсэх төв, хувирал",
    goal: "Бөмбөрцөг дээр <b>агаарын массын төрөл</b> (арктик, сэрүүн, халуун орны, экваторын; далайн ба эх газрын) ба <b>үүсэх төв</b>-ийг танин, агаарын «бөөм»-ийг " +
      "өөр гадарга дээгүүр хөөргөж <b>температур, чийгийн хувирал</b>-ыг хэмжих; эцсийн массыг урьдчилан таамаглаж, <b>Монголд нөлөөлөх агаарын масс</b>-ыг улирлаар тодорхойлох.",
    kit: ["Дэлхийн бөмбөрцөг (агаарын массын тархалт)", "Агаарын бөөмийн загвар (T, q, конденсац)", "7 зам, 2 улирал", "Газрын зургийн самбар", "T, Td, q-ийн замын график"],
    theory: "<b>Агаарын масс</b> — нэг төрлийн гадарга дээр (үүсэх төв) удаан байж T, чийгийн ижил шинж олсон, хэдэн мянган км-ийн агаар. Ангилал: өргөргөөр — <b>A</b> (арктик), <b>P</b> (сэрүүн), " +
      "<b>T</b> (халуун орны), <b>E</b> (экваторын); гадаргаар — <b>c</b> (эх газрын, хуурай), <b>m</b> (далайн, чийглэг).<br><b>Хувирал:</b> шилжихдээ доорх гадаргатай дулаан, чийг солилцоно: " +
      "dT/dt ≈ (T<sub>гадарга</sub> − T)/τ (τ — 2–5 хоног, сургалтын утга); далай дээр ууршилтаар q өснө, q &gt; q<sub>s</sub>(T) болбол конденсац (үүл, хур). " +
      "Хүйтэн масс дулаан гадарга дээр — тогтворгүй (бөөн үүл, аадар), дулаан масс хүйтэн гадарга дээр — тогтвортой (давхраат үүл, манан).<br>" +
      "q<sub>s</sub> = 622·e<sub>s</sub>/(p − 0.378e<sub>s</sub>), e<sub>s</sub> = 6.112·exp(17.62T/(243.12 + T)) гПа. Ангиллын босго ба тархалт — D.climate загвар, <b>сургалтын утга</b>.",
    safety: "Загвар бүдүүвч: бодит агаарын масс босоо бүтэц, фронт, уулын саадтай. Хүйтний давалгаа (A, cP)-ны үед хөлдөлт, малын зудаас сэрэмжлэх мэдээг ЦУОШГ-ын албан мэдээнээс авна.",
    steps: ["Улирлыг сонгож бөмбөрцөг, самбараас агаарын массын тархалт, үүсэх төвийг харна.", "Зам сонгож эцсийн массыг «Таамаг»-аар урьдчилан тааварлана.",
      "«Хөөргөх» — бөөм замаар явахад T, Td, q өөрчлөгдөхийг график, самбараас ажиглаж «Хэмжилт бүртгэх».", "Далай дээгүүр гарах замаар хувирлыг (cP → mP г.м.) илрүүлнэ.",
      "Монголд хүрэх замуудыг өвөл, зун хоёуланд туршина.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "r", n: "Зам", opts: AMR.map((r, i) => [i, r[0]]), v: 0 },
      { k: "m", n: "Улирал", opts: [[0, "1-р сар (өвөл)"], [6, "7-р сар (зун)"]], v: 0 },
      { k: "spd", n: "Салхины хурд (шилжилт)", u: "м/с", min: 4, max: 20, step: 1, v: 9 },
      { k: "gs", n: "Таамаг: эцсийн масс", opts: AM.map((a, i) => [i, a.n]), v: 1 },
    ],
    actions: [{ k: "go", n: "Хөөргөх", icon: "play", pri: true }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "back", n: "Эхлэлд буцаах", icon: "reset" },
      { k: "new", n: "Шинэ нөхцөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай, мян. км", y: "°C / г/кг", type: "line", series: [{ n: "T, °C", c: "#dc2626" }, { n: "Шүүдэр цэг, °C", c: "#2563eb" }, { n: "q, г/кг", c: "#16a34a" }] },
    cols: ["Зам (төгсгөл)", "Сар", "Хоног", "Байршил", "T, °C", "q, г/кг", "Масс"],
    view: LY.view,
    reset() { st.seed = seed0(); st.runs = []; st.nobs = 0; st.k = 0; st.on = 0; st.pg = -1; X.clearRows(); X.result(null); GL.repaint(); build(); rot = (-90 - FL.lo[0]) * D2R; X.step(0); },
    onParam(k) {
      if (k === "m") { GL.repaint(); st.k = 0; st.on = 0; build(); X.step(0); }
      else if (k === "r" || k === "spd") { st.k = 0; st.on = 0; X.act("go", { n: "Хөөргөх", on: false }); build(); }
      else if (k === "gs") { X.step(1); dirty = true; }
    },
    onAction(k) {
      if (k === "go") { if (st.on) { st.on = 0; X.act("go", { n: "Хөөргөх", on: false }); return; } if (st.k >= FL.n - 1) { st.k = 0; place(); chart(); }
        if (st.k < 0.5) st.pg = +P.gs; st.on = 1; X.act("go", { n: "Зогсоох", on: true }); X.step(2); }
      else if (k === "rec") { const i = cur(); st.nobs++; X.row([AMR[+P.r][0].split(" → ").pop(), +P.m === 0 ? "1-р сар" : "7-р сар", nf(FL.day[i], 1), llTxt(FL.la[i], FL.lo[i]), nf(FL.t[i], 1),
        nf(FL.q[i], 1), AM[FL.cls[i]].k]);
        X.note(`Бүртгэв: ${AM[FL.cls[i]].n}, T = ${nf(FL.t[i], 1)} °C`); X.step(2); }
      else if (k === "back") { st.k = 0; st.on = 0; X.act("go", { n: "Хөөргөх", on: false }); place(); chart(); dirty = true; }
      else if (k === "new") { st.seed = seed0(); st.k = 0; st.on = 0; X.act("go", { n: "Хөөргөх", on: false }); build(); X.note("Шинэ нөхцөл (seed) — эхлэлийн T, q өөрчлөгдөв"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05);
      if (st.on && FL) { const rate = (FL.n - 1) / Math.max(0.5, FL.day[FL.n - 1]) * 2.2, k0 = cur(); st.k = Math.min(FL.n - 1, st.k + dt * rate); if (cur() !== k0) { place(); dirty = true;
        } if (st.k >= FL.n - 1) arrive(); }
      const tg = (-90 - (FL ? FL.lo[cur()] : 0)) * D2R, d = Math.atan2(Math.sin(tg - rot), Math.cos(tg - rot)); rot += d * Math.min(1, dt * 2.5); GL.spin.rotation.y = rot;
      if (dirty && gB(dt)) { dirty = false; chart(); drawBoard(); }
    },
    read: () => { const k = cur(); if (!FL) return [["Агаарын масс", "—"]]; const rh = FL.q[k] / qsat(FL.t[k]) * 100;
      return [["Агаарын масс", AM[FL.cls[k]].n], ["Байршил", llTxt(FL.la[k], FL.lo[k])], ["T (бөөм)", nf(FL.t[k], 1), "°C"], ["Гадаргын T", nf(FL.ts[k], 1), "°C"],
        ["Шүүдэр цэг", nf(tdQ(FL.q[k]), 1), "°C"], ["Хувийн чийг q", nf(FL.q[k], 1), "г/кг"], ["Харьцангуй чийг", nf(rh, 0), "%"], ["Явсан зам", `${nf(FL.d[k], 0)} км · ${nf(FL.day[k], 1)} хоног`],
        ["Конденсац (хур)", nf(FL.rn[k] * 1.5, 1), "мм"]]; },
    busy: () => !!st.on,
    snap: () => pack({ seed: st.seed, runs: st.runs, nobs: st.nobs, k: +st.k.toFixed(3), on: st.on, pg: st.pg }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; const I = (v, a, b) => Math.round(num(v, a, b, a));
      st.runs = arrN(s.runs, 30, (r) => r.length >= 10 ? [I(r[0], 0, AMR.length - 1), oneOf(r[1], [0, 6], 0), I(r[2], 0, 5), I(r[3], 0, 5), num(r[4], -80, 60, 0), num(r[5], -80, 60, 0),
        num(r[6], 0, 40, 0), num(r[7], 0, 40, 0), num(r[8], 0, 999, 0), I(r[9], -1, 5)] : null);
      st.nobs = I(s.nobs, 0, 1e5); st.pg = I(s.pg, -1, 5); build(); st.k = num(s.k, 0, FL.n - 1, 0); st.on = s.on ? 1 : 0; X.act("go", { n: st.on ? "Зогсоох" : "Хөөргөх", on: !!st.on });
      GL.repaint(); place(); chart(); rot = (-90 - FL.lo[cur()]) * D2R; dirty = true;
    },
  };
};

/* ======================= circ — агаарын ерөнхий эргэлт, салхины бүс, Кориолис ======================= */
const itczLat = (m) => 5.8 + 6.9 * Math.cos(TAU * (m - 7.2) / 12);            // бүсчилсэн дундаж ITCZ (D.climate-ийн ойролцоо)
const xLat = (la, fi) => la - fi * Math.max(0, 1 - Math.abs(la) / 75);          // ITCZ-ийн шилжилт өндөр өргөрөгт сулрана
// гадаргын бүсчилсэн дундаж салхи → [u (зүүн тийш), v (хойш)] м/с — сургалтын утга
function sfcWind(la, m) {
  const x = xLat(la, itczLat(m)), a = Math.abs(x), h = x >= 0 ? 1 : -1;
  if (a < 30) return [-7 * Math.sin(Math.PI * a / 30), -h * 3 * Math.sin(Math.PI * a / 30)];
  if (a < 60) return [9 * Math.sin(Math.PI * (a - 30) / 30), h * 1.8 * Math.sin(Math.PI * (a - 30) / 30)];
  return [-4 * Math.sin(Math.PI * (a - 60) / 30), -h * 1.2 * Math.sin(Math.PI * (a - 60) / 30)];
}
// салхины бүс: 0/1 пассат х/ө, 2/3 баруун салхи, 4/5 туйлын зүүн салхи, 6 ITCZ, 7 субтропикийн тайван, 8 туйлын фронт
function beltOf(la, m) { const x = xLat(la, itczLat(m)), a = Math.abs(x), s = x >= 0 ? 0 : 1; if (a < 4) return 6; if (Math.abs(a - 30) < 3) return 7; if (Math.abs(a - 60) < 3) return 8;
  return (a < 30 ? 0 : a < 60 ? 2 : 4) + s; }
const BELT = ["Зүүн хойд пассат", "Зүүн өмнөд пассат", "Баруун салхи (х.х.б.)", "Баруун салхи (ө.х.б.)", "Туйлын зүүн салхи (х.х.б.)", "Туйлын зүүн салхи (ө.х.б.)",
  "ITCZ — экваторын тайван бүс", "Субтропикийн тайван бүс (өндөр даралт)", "Туйлын фронт (нам даралт)"];
const BCOL = ["#fde047", "#fde047", "#67e8f9", "#67e8f9", "#f8fafc", "#f8fafc", "#fca5a5", "#fdba74", "#c4b5fd"];
// Кориолис: үрэлтгүй (инерцийн) хөдөлгөөн бөмбөрцөг дээр, 12 цаг; → {pts [[lon, lat]] (15 мин тутам), dev (3 цагийн хазайлт °, баруун +), th (онол f·t/2), off (км)}
function corRun(la0, lo0, brg, v0) {
  const Rm = RE * 1000, dt = 120; let la = la0 * D2R, lo = lo0 * D2R, u = v0 * Math.sin(brg * D2R), v = v0 * Math.cos(brg * D2R); const pts = [[lo0, la0]]; let p3 = null;
  for (let s = 1; s <= 360; s++) {
    const f = 2 * OM * Math.sin(la), tn = Math.tan(la) / Rm, du = (f * v + u * v * tn) * dt, dv = (-f * u - u * u * tn) * dt; u += du; v += dv;
    la = clamp(la + v * dt / Rm, -1.55, 1.55); lo += u * dt / (Rm * Math.max(0.05, Math.cos(la))); if (s % 8 === 0) pts.push([GK.wrap180(lo * R2D), la * R2D]);
      if (s === 90) p3 = [GK.wrap180(lo * R2D), la * R2D];
  }
  const b3 = GK.bearing([lo0, la0], p3), dev = ((b3 - brg + 540) % 360) - 180, d3 = GK.hav([lo0, la0], p3), off = d3 * Math.sin(dev * D2R);
  return { pts, dev, th: 2 * OM * Math.sin(la0 * D2R) * 10800 / 2 * R2D, off, d3 };
}
function itczMeas(m) { const Dd = D(); let best = -1, bl = 0; for (let la = -20; la <= 25; la++) { let s = 0; for (let lo = -175; lo < 180; lo += 10) s += Dd.climate(lo, la, m).p;
  if (s > best) { best = s; bl = la; } } return [bl, best / 36]; }
M.circ = (X, K, B, G) => {
  const P = X.p, SM = K.small, LY = LAYG(K), r = LY.gr, st = { seed: seed0(), w: [], co: [], it: [], cp: 1, nr: 0 };
  let rot = 0, dirty = true, CR = null; const gB = KIT.gate(5), MON = { 0: "1-р сар", 3: "4-р сар", 6: "7-р сар", 9: "10-р сар" };
  gStand(X, K, LY.gx, LY.gy, 0, r);
  const GL = G.globe({ r, at: [LY.gx, LY.gy, 0], tilt: 0, paint: (c, W, H) => {
    const m = +P.m, fi = itczLat(m), s = W / 2048; c.fillStyle = "#1e4f8a"; c.fillRect(0, 0, W, H); eqLand(c, W, H, "#b9a77e", "rgba(15,23,42,.55)", 1.6 * s);
    for (let la = -88; la <= 88; la += 2) { const x = xLat(la, fi), a = Math.abs(x), hi = Math.abs(a - 30) < 6 || a > 84, lo = a < 6 || Math.abs(a - 60) < 6;
      if (hi || lo) { c.fillStyle = hi ? "rgba(251,146,60,.22)" : "rgba(99,102,241,.25)"; c.fillRect(0, EY(la + 1, H), W, 2 / 180 * H); } }
    c.setLineDash([22 * s, 14 * s]); c.strokeStyle = "#f43f5e"; c.lineWidth = 5 * s; c.beginPath(); c.moveTo(0, EY(fi, H)); c.lineTo(W, EY(fi, H)); c.stroke(); c.setLineDash([]);
  }, tag: "Бөмбөрцөг — салхины бөөм (гадарга), тийрэлтэт урсгал, даралтын бүс; тасархай улаан — ITCZ" });
  GL.g.rotation.x = 0.3;
  const pm = GL.marker(45, 105, "#f43f5e", r * 0.045), lP = K.label("", [0, 0, 0], { cls: "hot" }); lP.at(pm);
  /* ---- гадаргын салхины бөөм ---- */
  const NP = G.low ? 600 : 1300, PS = G.parts(NP, { size: G.low ? 0.07 : 0.055, parent: GL.spin }), plo = new Float32Array(NP), pla = new Float32Array(NP), pag = new Float32Array(NP), RV = rx(4242);
  const UT = new Float32Array(181), VT = new Float32Array(181), BT = new Uint8Array(181);
  const spawn = (i) => { plo[i] = RV() * 360 - 180; pla[i] = Math.asin(RV() * 1.96 - 0.98) * R2D; pag[i] = 2 + RV() * 5; };
  for (let i = 0; i < NP; i++) spawn(i);
  const put = (S, i, la, lo, rr) => { const f = la * D2R, l = lo * D2R, R0 = r * rr, cf = Math.cos(f); S.set(i, R0 * cf * Math.cos(l), R0 * Math.sin(f), -R0 * cf * Math.sin(l)); };
  /* ---- тийрэлтэт урсгал ---- */
  const NJ = G.low ? 140 : 300, JS = G.parts(NJ, { size: G.low ? 0.08 : 0.065, parent: GL.spin, add: true }), jlo = new Float32Array(NJ), jk = new Uint8Array(NJ);
  for (let i = 0; i < NJ; i++) { jlo[i] = RV() * 360 - 180; jk[i] = i % 4; JS.col(i, jk[i] < 2 ? "#fb923c" : "#e879f9"); }
  let jph = 0;
  const jetLat = (k, lo, m) => { const fi = itczLat(m) * 0.5, h = k % 2 ? -1 : 1; return k < 2 ? h * 28 + fi : h * (52 + 7 * Math.sin((4 * lo + (h > 0 ? jph : -jph)) * D2R)) + fi * 0.3; };
  /* ---- Хэдли, Феррел, туйлын эсийн зүсэлт (меридианы хавтгай, баруун захад) ---- */
  const NC = G.low ? 240 : 480, CS = G.parts(NC, { size: G.low ? 0.075 : 0.06, parent: GL.tilt }), cc = new Uint8Array(NC), cth = new Float32Array(NC), CELL = [];
  const CC = ["#f97316", "#22c55e", "#60a5fa"], ctr = [0, 1, 2, 3, 4, 5].map((i) => K.trace(40, CC[i % 3], r * 0.006, { parent: GL.tilt }));
  for (let i = 0; i < NC; i++) { cc[i] = i % 6; cth[i] = RV() * TAU; CS.col(i, CC[cc[i] % 3]); }
  const lC = ["Хэдлийн эс", "Феррелийн эс", "Туйлын эс"].map((t) => K.label(t, [0, 0, 0], { wide: true })), lI = K.label("ITCZ", [0, 0, 0], { wide: true });
  const cellPt = (q, th, out) => { const C = CELL[q], la = C.c + C.w * Math.cos(th) * 0.9, h = C.hm + C.hd * Math.sin(th) * 0.85, R0 = r * (1.03 + h); out[0] = R0 * Math.cos(la * D2R);
    out[1] = R0 * Math.sin(la * D2R); return out; };
  const _o = [0, 0], _v = new T.Vector3();
  function cells() {
    const fi = itczLat(+P.m), b1 = 30 + fi * 0.4, b2 = 60 + fi * 0.15, b1s = -30 + fi * 0.4, b2s = -60 + fi * 0.15;
    const def = [[fi, b1, 0.36, -1, 0.9], [b1, b2, 0.27, 1, 0.6], [b2, 90, 0.2, -1, 0.7], [b1s, fi, 0.36, 1, 0.9], [b2s, b1s, 0.27, -1, 0.6], [-90, b2s, 0.2, 1, 0.7]];
    def.forEach(([a, b, ht, dir, sp], q) => { CELL[q] = { c: (a + b) / 2, w: (b - a) / 2, hm: ht / 2 + 0.01, hd: ht / 2, dir, sp };
      const pts = []; for (let s = 0; s <= 40; s++) { cellPt(q, s / 40 * TAU, _o); pts.push([_o[0], _o[1], 0]); } ctr[q].set(pts); });
    GL.g.updateMatrixWorld(true);
    [0, 1, 2].forEach((q) => { cellPt(q, Math.PI / 2, _o); _v.set(_o[0] + 0.25, _o[1] + 0.12, 0); GL.tilt.localToWorld(_v); lC[q].at([_v.x, _v.y, _v.z]); });
    _v.set(r * 1.25 * Math.cos(fi * D2R), r * 1.25 * Math.sin(fi * D2R), 0); GL.tilt.localToWorld(_v); lI.at([_v.x + 0.3, _v.y, _v.z]);
    const show = !!P.cells; CS.g.visible = show; ctr.forEach((t) => (t.mesh.visible = show)); lC.forEach((l) => l.show(show)); lI.show(show);
  }
  function tables() { const m = +P.m; for (let k = 0; k <= 180; k++) { const [u, v] = sfcWind(k - 90, m); UT[k] = u; VT[k] = v; BT[k] = beltOf(k - 90, m); } }
  /* ---- Кориолисын бөмбөг ---- */
  const tr = K.trace(46, "#f43f5e", r * 0.011, { parent: GL.spin }), tr0 = K.trace(46, "#cbd5e1", r * 0.007, { parent: GL.spin }), puck = GL.marker(0, 0, "#facc15", r * 0.05);
  function corDraw() {
    const c = st.co[st.co.length - 1]; if (!c || !CR) { tr.mesh.visible = tr0.mesh.visible = puck.visible = false; return; }
    const n = Math.max(2, Math.round(st.cp * (CR.pts.length - 1)) + 1), S = CR.pts.slice(0, n); tr.set(S.map(([lo, la]) => GL.ll(la, lo, 1.012)));
    const dK = GK.hav(CR.pts[0], CR.pts[n - 1]) || 1, ref = []; for (let s = 0; s <= 20; s++) { const q = GK.dest(CR.pts[0], c[1], dK * s / 20); ref.push(GL.ll(q[1], q[0], 1.01)); } tr0.set(ref);
    const e = S[S.length - 1]; puck.position.copy(GL.ll(e[1], e[0], 1.03)); tr.mesh.visible = tr0.mesh.visible = puck.visible = true;
  }
  const bd = G.board(1024, 640, { w: LY.bw, at: LY.bat, tilt: -0.12, title: "Салхины ба даралтын бүс" });
  function drawBoard() {
    const c = bd.ctx, W = 1024, H = 640, m = +P.m, fi = itczLat(m); bgc(c, W, H);
    tx(c, `Даралтын бүс ба гадаргын салхи — ${MON[m]} (ITCZ ≈ ${latTxt(fi)}, загвар)`, 14, 24, { s: 23, w: 800, c: "#1e3a8a", max: W - 28 });
    const Mp = GK.map2d(c, { x: 12, y: 42, w: 1000, h: 380, bbox: [-180, -80, 180, 80] }); Mp.bg("#dbeafe");
    for (let la = -80; la < 80; la += 2) { const a = Math.abs(xLat(la + 1, fi)), hi = Math.abs(a - 30) < 6 || a > 84, lo = a < 6 || Math.abs(a - 60) < 6;
      if (hi || lo) Mp.poly([[-180, la], [180, la], [180, la + 2], [-180, la + 2]], hi ? "rgba(251,146,60,.28)" : "rgba(99,102,241,.25)", null); }
    for (const p of landP()) Mp.poly(p, "#e7dcc0", "rgba(15,23,42,.45)", 0.8);
    for (let la = -75; la <= 75; la += 10) for (let lo = -165; lo <= 165; lo += 30) { const [u, v] = sfcWind(la, m), sp = Math.hypot(u, v); if (sp < 0.6) continue;
      const a = Mp.xy(lo, la), L0 = 8 + sp * 3.2; if (!a) continue; const ex = a[0] + u / sp * L0, ey = a[1] - v / sp * L0, col = BCOL[beltOf(la, m)] === "#f8fafc" ? "#475569" : BCOL[beltOf(la,
        m)] === "#fde047" ? "#ca8a04" : "#0891b2";
      c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2.4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(ex, ey); c.stroke(); const ang = Math.atan2(ey - a[1], ex - a[0]);
      c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - 8 * Math.cos(ang - 0.45), ey - 8 * Math.sin(ang - 0.45)); c.lineTo(ex - 8 * Math.cos(ang + 0.45), ey - 8 * Math.sin(ang + 0.45)); c.fill(); }
    Mp.line([[-180, fi], [180, fi]], "#e11d48", 3, [12, 8]); Mp.text([-150, fi + 4], "ITCZ", { size: 15, w: 800, color: "#be123c", halo: "#ffffffcc" });
    [[0, "Экваторын нам"], [30, "Субтропикийн өндөр"], [60, "Субполяр нам"]].forEach(([b, t]) => [1, -1].forEach((h) => { if (!b && h < 0) return;
      const la = b ? h * b + fi * (b === 30 ? 0.4 : 0.15) : fi - 7;
      Mp.text([150, la], t, { size: 13, w: 700, color: "#1e293b", halo: "#ffffffcc" }); }));
    Mp.pt([+P.lon, +P.lat], 7, "#f43f5e", "#ffffff"); Mp.grat(30, { labels: true, color: "rgba(15,23,42,.18)" }); Mp.frame("#475569", 1.5);
    chip(c, 18, 446, "rgba(99,102,241,.45)", "Нам даралтын бүс (өгсөх урсгал, хур их)", 15, 470); chip(c, 520, 446, "rgba(251,146,60,.5)", "Өндөр даралтын бүс (уруудах урсгал, хуурай)", 15, 480);
    const i0 = st.it.find((q) => q[0] === 0), i6 = st.it.find((q) => q[0] === 6);
    tx(c, `ITCZ хэмжилт (хур тунадасны бүсчилсэн дундаж): 1-р сар ${i0 ? latTxt(i0[1]) : "—"}, 7-р сар ${i6 ? latTxt(i6[1]) : "—"}${i0 && i6 ? ` → шилжилт ${nf(Math.abs(i6[1] - i0[1]), 0)}°` : ""}`,
      18, 486, { s: 17, w: 700, max: 990 });
    const co = st.co[st.co.length - 1];
    tx(c, co ? `Кориолис: ${latTxt(co[0])}, ${nf(co[2], 0)} м/с, ${nf(co[1], 0)}° чиглэлд — 3 цагт хазайлт ${sgn(co[3], 1)}° (${co[3] >= 0 ? "баруун тийш" : "зүүн тийш"}), онол f·t/2 = ${sgn(co[4],
      1)}°, ` +
      `хажуугийн шилжилт ${nf(Math.abs(co[5]), 0)} км` : "Кориолис: «Кориолисын туршилт» — бөмбөгийг үрэлтгүй гулсуулж хазайлтыг хэмжинэ.", 18, 516, { s: 16, max: 990 });
    const f = 2 * OM * Math.sin(+P.lat * D2R);
    tx(c, `Цэг ${latTxt(+P.lat)}: f = 2Ω·sin φ = ${nf(f * 1e4, 3)}·10⁻⁴ с⁻¹, инерцийн үе 2π/f = ${Math.abs(f) > 1e-7 ? nf(TAU / Math.abs(f) / 3600, 1) + " цаг" : "∞ (экватор)"}`, 18, 546, { s: 16,
      max: 990 });
    tx(c, `Салхины хэмжилт: ${st.w.length} · бүс: ${[...new Set(st.w.map((q) => q[2]).filter((b) => b < 6))].map((b) => BELT[b].split(" (")[0]).join(", ") || "—"}`, 18, 576, { s: 16, max: 990 });
    tx(c, "Бүсчилсэн дундаж салхи, даралтын бүс — бүдүүвч загвар (сургалтын утга).", 18, 610, { s: 14, c: "#64748b" }); bd.dirty();
  }
  function chart() { const m = +P.m, U = [], V = []; for (let la = -85; la <= 85; la += 2.5) { const [u, v] = sfcWind(la, m); U.push([la, r1(u)]); V.push([la, r1(v)]); } X.plotSet(0, U); X.plotSet(1,
    V); }
  function refresh(rep) { pm.position.copy(GL.ll(+P.lat, +P.lon, 1.03)); const [u, v] = sfcWind(+P.lat, +P.m); lP.set(`${dirN(wdir(u, v))} · ${nf(Math.hypot(u, v), 1)} м/с`); if (rep) { GL.repaint();
    tables(); cells(); chart(); } dirty = true; }
  function act(k) {
    const m = +P.m, la = +P.lat, R = rx(hash(st.seed, st.nr++, 3));
    if (k === "wind") { const [u0, v0] = sfcWind(la, m), u = r1(u0 + (R() - 0.5) * 0.8), v = r1(v0 + (R() - 0.5) * 0.6), b = beltOf(la, m), sp = Math.hypot(u, v);
      st.w.push([m, la, b, u, v]); if (st.w.length > 40) st.w.shift();
      X.row([MON[m], latTxt(la), "салхи", `${dirN(wdir(u, v))}, ${nf(sp, 1)} м/с`, `u ${sgn(u)} · v ${sgn(v)}`, BELT[b]]); X.step(b < 6 ? 1 : 0); }
    else if (k === "cor") { CR = corRun(la, +P.lon, +P.cb, +P.v0); st.co.push([la, +P.cb, +P.v0, r1(CR.dev), r1(CR.th), Math.round(CR.off), +P.lon]); if (st.co.length > 30) st.co.shift(); st.cp = 0;
      X.row([MON[m], latTxt(la), "Кориолис", `${nf(+P.v0, 0)} м/с, ${nf(+P.cb, 0)}°`, `3 ц: ${sgn(CR.dev, 1)}° (онол ${sgn(CR.th, 1)}°)`,
        la > 0 ? "баруун тийш хазайна" : la < 0 ? "зүүн тийш хазайна" : "хазайлтгүй"]); X.step(2); }
    else if (k === "itcz") { const [bl, pm0] = itczMeas(m); st.it = st.it.filter((q) => q[0] !== m).concat([[m, bl, r1(pm0)]]);
      X.row([MON[m], latTxt(bl), "ITCZ", `хур ${nf(pm0, 0)} мм/сар`, `загвар ${latTxt(itczLat(m))}`, "хамгийн их хур тунадастай өргөрөг"]); X.step(3); }
    dirty = true;
  }
  function score() {
    const bs = new Set(st.w.map((q) => q[2]).filter((b) => b < 6)), nh = st.co.filter((q) => q[0] > 5), sh = st.co.filter((q) => q[0] < -5);
    const grow = [nh, sh].some((L0) => { const s = L0.slice().sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]));
      return s.length >= 2 && Math.abs(s[s.length - 1][0]) - Math.abs(s[0][0]) >= 15 && Math.abs(s[s.length - 1][3]) > Math.abs(s[0][3]); });
    const i0 = st.it.find((q) => q[0] === 0), i6 = st.it.find((q) => q[0] === 6), sft = i0 && i6 ? i6[1] - i0[1] : NaN, nr = st.w.length + st.co.length + st.it.length;
    const c1 = bs.size >= 4, c2 = nh.length > 0 && sh.length > 0 && nh.every((q) => q[3] > 0) && sh.every((q) => q[3] < 0), c3 = grow, c4 = sft >= 4, c5 = nr >= 6;
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 25 : 0) + (c5 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${bs.size} салхины бүсэд хэмжсэн (≥ 4: пассат, баруун салхи, туйлын зүүн салхи, 25)<br>` +
      `${ok(c2)} Кориолисын хазайлт: хойд хагаст баруун тийш, өмнөд хагаст зүүн тийш (20)<br>${ok(c3)} Өргөрөг ихсэхэд хазайлт ихсэхийг харуулсан (f = 2Ω·sin φ, 15)<br>` +
      `${ok(c4)} ITCZ 1 ба 7-р сард хэмжиж шилжилтийг олсон: ${nf(sft, 0)}° (≥ 4°, 25)<br>${ok(c5)} Хэмжилт ${nr} (≥ 6, 15)<br>` +
      "Лавлах: ITCZ нар илүү халаадаг хагас бөмбөрцөг рүү шилжинэ (7-р сард хойш, хуурай газар дээр 15–20° хүрнэ); 30° орчим — субтропикийн антициклон (цөл), 60° — туйлын фронт.");
    X.step(5);
  }
  return {
    title: "Дэлхийн салхины систем: агаарын ерөнхий эргэлт",
    goal: "Бөмбөрцөг дээр <b>Хэдли, Феррел, туйлын эс</b>, <b>пассат, баруун салхи, туйлын зүүн салхи</b>, <b>тийрэлтэт урсгал</b>-ыг ажиглаж салхийг өргөрөг бүрт хэмжих; " +
      "<b>Кориолисын хазайлт</b>-ыг хоёр хагас бөмбөрцөгт туршиж онолтой тулгах; хур тунадаснаас <b>ITCZ</b>-ийн улирлын шилжилтийг хэмжих.",
    kit: ["Дэлхийн бөмбөрцөг (салхины бөөм)", "Эсүүдийн меридианы зүсэлт", "Тийрэлтэт урсгал", "Кориолисын бөмбөг (үрэлтгүй)", "Даралт, салхины бүсийн самбар"],
    theory: "Экваторт халсан агаар өгсөж (ITCZ — нам даралт, аадар), өндөрт туйл руу урсаад 30° орчим уруудна (<b>Хэдлийн эс</b>, субтропикийн өндөр даралт, цөл). Газрын ойролцоо экватор руу буцах урсгал " +
      "Кориолисоор хазайж <b>пассат</b> болно (х.х.б.-т зүүн хойдоос). 30–60° — <b>Феррелийн эс</b> (дулааны бус, гадаргад туйл руу — <b>баруун салхи</b>), " +
      "60°-аас туйл — <b>туйлын эс</b> (<b>туйлын зүүн салхи</b>).<br>" +
      "<b>Кориолис:</b> a = −2Ω × v, f = 2Ω·sin φ (Ω = 7.292·10⁻⁵ с⁻¹); хойд хагаст баруун тийш, өмнөд хагаст зүүн тийш хазайлгана; экваторт 0. Үрэлтгүй биет t хугацаанд ≈ f·t/2 радианаар хазайна; " +
      "инерцийн тойрог R = v/f, үе 2π/f = 12 цаг/sin φ.<br><b>Тийрэлтэт урсгал</b> — тропопаузын ойролцоо 30–70 м/с (субтропикийн ~30°, туйлын фронтын ~50–60°, долгионтой). " +
      "Салхины утга бүсчилсэн дундаж, <b>сургалтын утга</b>.",
    safety: "Бүсчилсэн дундаж загвар: бодит салхи өдөр бүр циклон, антициклон, муссоноор их өөрчлөгдөнө. Нисэх, далайн замын шийдвэрт цаг уурын албан мэдээ ашиглана.",
    steps: ["Сарыг сонгож бөмбөрцөг дээрх салхины бөөм, эсүүдийн зүсэлтийг ажиглана.", "Өргөргийг өөрчилж 4-өөс олон бүсэд «Салхи хэмжих».",
      "«Кориолисын туршилт»-ыг хойд, өмнөд хагаст, өөр өргөрөгт хийж хазайлтыг онолтой тулгана.", "1 ба 7-р сард «ITCZ хэмжих» — шилжилтийг олно.",
      "Тийрэлтэт урсгалын байрлал, долгионыг ажиглана.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "m", n: "Сар", opts: [[0, "1-р сар"], [3, "4-р сар"], [6, "7-р сар"], [9, "10-р сар"]], v: 0 },
      { k: "lat", n: "Өргөрөг (хэмжих цэг)", u: "°", min: -80, max: 80, step: 1, v: 45 },
      { k: "lon", n: "Уртраг (бөмбөрцгийг эргүүлэх)", u: "°", min: -180, max: 180, step: 5, v: 105 },
      { k: "cb", n: "Кориолис: эхлэх чиглэл", opts: [[0, "Хойш (0°)"], [90, "Зүүн тийш (90°)"], [180, "Урагш (180°)"], [270, "Баруун тийш (270°)"]], v: 0 },
      { k: "v0", n: "Кориолис: эхний хурд", u: "м/с", min: 5, max: 40, step: 5, v: 20 },
      { k: "jet", n: "Тийрэлтэт урсгал", bool: true, v: true },
      { k: "cells", n: "Эсүүдийн зүсэлт", bool: true, v: true },
    ],
    actions: [{ k: "wind", n: "Салхи хэмжих", icon: "search", pri: true }, { k: "cor", n: "Кориолисын туршилт", icon: "play" }, { k: "itcz", n: "ITCZ хэмжих", icon: "drop" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Өргөрөг, °", y: "Салхи, м/с", type: "line", series: [{ n: "u (+ зүүн тийш)", c: "#0891b2" }, { n: "v (+ хойш)", c: "#ca8a04" }], lines: [{ y: 0, n: "0", c: "#94a3b8" }] },
    cols: ["Сар", "Өргөрөг", "Хэмжилт", "Утга", "Бүрэлдэхүүн", "Тайлбар"],
    view: LY.view,
    reset() { st.seed = seed0(); st.w = []; st.co = []; st.it = []; st.cp = 1; st.nr = 0; CR = null; X.clearRows(); X.result(null); rot = (-90 - +P.lon) * D2R; refresh(true); corDraw(); X.step(0); },
    onParam(k) {
      if (k === "m") { refresh(true); X.step(k === "m" ? 0 : 3); }
      else if (k === "lat" || k === "lon") { refresh(false); X.step(1); }
      else if (k === "cells") cells();
      else dirty = true;
    },
    onAction(k) { if (k === "chk") score(); else act(k); },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05); const sc = 0.45 * dt;
      for (let i = 0; i < NP; i++) { pag[i] -= dt; if (pag[i] <= 0 || pla[i] > 88 || pla[i] < -88) spawn(i); const k = clamp(Math.round(pla[i] + 90), 0, 180), cf = Math.max(0.15,
        Math.cos(pla[i] * D2R));
        plo[i] += UT[k] * sc / cf; pla[i] += VT[k] * sc; if (plo[i] > 180) plo[i] -= 360; else if (plo[i] < -180) plo[i] += 360; put(PS, i, pla[i], plo[i], 1.012); PS.col(i, BCOL[BT[k]]); }
      PS.flush();
      const jv = !!P.jet; JS.g.visible = jv; if (jv) { jph += dt * 6; const m = +P.m; for (let i = 0; i < NJ; i++) { jlo[i] += dt * (jk[i] < 2 ? 14 : 18); if (jlo[i] > 180) jlo[i] -= 360; put(JS, i,
        jetLat(jk[i], jlo[i], m), jlo[i], 1.09); } JS.flush(); }
      if (P.cells) { for (let i = 0; i < NC; i++) { const C = CELL[cc[i]]; if (!C) continue; cth[i] += C.dir * C.sp * dt; cellPt(cc[i], cth[i], _o); CS.set(i, _o[0], _o[1], 0); } CS.flush(); }
      if (st.cp < 1 && CR) { st.cp = Math.min(1, st.cp + dt / 2.5); corDraw(); if (st.cp >= 1) dirty = true; }
      const tg = (-90 - +P.lon) * D2R, d = Math.atan2(Math.sin(tg - rot), Math.cos(tg - rot)); rot += d * Math.min(1, dt * 2.5); GL.spin.rotation.y = rot;
      if (dirty && gB(dt)) { dirty = false; drawBoard(); }
    },
    read: () => { const m = +P.m, la = +P.lat, [u, v] = sfcWind(la, m), f = 2 * OM * Math.sin(la * D2R), co = st.co[st.co.length - 1];
      return [["Салхины бүс", BELT[beltOf(la, m)]], ["Салхи", `${dirN(wdir(u, v))} · ${nf(Math.hypot(u, v), 1)} м/с`], ["u / v", `${sgn(u)} / ${sgn(v)}`, "м/с"],
        ["Кориолисын параметр f", nf(f * 1e4, 3), "·10⁻⁴ с⁻¹"], ["Инерцийн үе", Math.abs(f) > 1e-7 ? nf(TAU / Math.abs(f) / 3600, 1) : "∞", "цаг"], ["ITCZ (загвар)", latTxt(itczLat(m))],
        ["Сүүлийн хазайлт (3 ц)", co ? `${sgn(co[3], 1)}° (онол ${sgn(co[4], 1)}°)` : "—"]]; },
    busy: () => st.cp < 1,
    snap: () => pack({ seed: st.seed, w: st.w, co: st.co, it: st.it, cp: +st.cp.toFixed(3), nr: st.nr }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; const LA = (v) => Math.round(num(v, -90, 90, 0)), MM = (v) => oneOf(v, [0, 3, 6, 9], 0);
      st.w = arrN(s.w, 40, (q) => q.length >= 5 ? [MM(q[0]), LA(q[1]), Math.round(num(q[2], 0, 8, 6)), num(q[3], -30, 30, 0), num(q[4], -30, 30, 0)] : null);
      st.co = arrN(s.co, 30, (q) => q.length >= 7 ? [LA(q[0]), oneOf(q[1], [0, 90, 180, 270], 0), num(q[2], 0, 60, 20), num(q[3], -180, 180, 0), num(q[4], -180, 180, 0), num(q[5], -5000, 5000, 0),
        Math.round(num(q[6], -180, 180, 0))] : null);
      st.it = arrN(s.it, 4, (q) => q.length >= 3 ? [MM(q[0]), LA(q[1]), num(q[2], 0, 2000, 0)] : null); st.cp = num(s.cp, 0, 1, 1); st.nr = Math.round(num(s.nr, 0, 1e6, 0));
      const c = st.co[st.co.length - 1]; CR = c ? corRun(c[0], c[6], c[1], c[2]) : null; rot = (-90 - +P.lon) * D2R; refresh(true); corDraw();
    },
  };
};

/* ======================= front — фронтын зүсэлт, үүлний дараалал, станцын явц ======================= */
const FTN = ["Дулаан фронт", "Хүйтэн фронт", "Бөглөрсөн фронт"], FTK = ["warm", "cold", "occl"];
const CLN = ["Ci — хялгасан", "Cs — хялгасан давхраат (гало)", "As — дунд давхраат", "Ns — бороот давхраат", "St, Sc — давхраат", "Ac, Cu — дунд, бөөн",
  "Cb — бороот бөөн (аянга)", "Cu — бөөн (цэлмэгшинэ)", "Ns + Cb", "Цэлмэг"];
const CLC = [0.15, 0.4, 0.75, 1, 0.85, 0.5, 1, 0.35, 1, 0];          // үүлшил 0…1 (станцын тэмдэгт)
const ZT = 2.2, XT = -65 * ZT;                                          // бөглөрсөн фронтын гурвалсан цэг (км)
// фронтын гадаргын шугамууд: [x(z) км (гадаргын фронтоос, + — урагш/зүүн), z0, z1]
const FLINES = [[[(z) => 140 * z, 0, 7.4]], [[(z) => -65 * z + 30 * (z / 0.7) * Math.exp(1 - z / 0.7), 0, 8.5]],
  [[(z) => -65 * z, 0, ZT], [(z) => XT - 65 * (z - ZT), ZT, 8.5], [(z) => XT + 140 * (z - ZT), ZT, 7.8]]];
// агаар: 0 — хүйтэн (ар), 1 — сэрүүн (урд), 2 — дулаан
function airAt(ty, x, z) {
  if (ty === 0) return x > 140 * z ? 1 : 2;
  if (ty === 1) return x < FLINES[1][0][0](z) ? 0 : 2;
  if (z < ZT) return x < -65 * z ? 0 : 1; if (x < XT - 65 * (z - ZT)) return 0; if (x > XT + 140 * (z - ZT)) return 1; return 2;
}
// станцын цаг агаар: s — станц гадаргын фронтоос хэдэн км урд (+ — фронт хараахан ирээгүй); E — seed-ийн нөхцөл (tc, tw, tk, p0)
function wxAt(ty, s, E) {
  let T, Td, p, dd, ff, R = 0, cl;
  if (ty === 0) { const a = sig(s / 25), sp = Math.max(0, s);
    T = lerp(E.tw, E.tc + 0.25 * (E.tw - E.tc) * Math.exp(-sp / 250), a); Td = T - lerp(2.5, 1 + 6 * (1 - Math.exp(-sp / 500)), a); p = E.p0 + (s > 0 ? 0.008 * s : 0.0015 * s);
    dd = lerp(210, 120 + 0.03 * Math.min(sp, 1000), a); ff = lerp(7, 5 + 3 * Math.exp(-Math.abs(s) / 300), a);
    R = s > 0 && s < 280 ? 1.2 + 1.3 * (1 - s / 280) : s <= 0 && s > -80 ? 0.3 : 0; cl = s > 820 ? 0 : s > 550 ? 1 : s > 280 ? 2 : s > 0 ? 3 : s > -350 ? 4 : 9; }
  else if (ty === 1) { const a = sig(s / 12);
    T = lerp(E.tk - 1.5 * (1 - Math.exp(Math.min(0, s) / 300)), E.tw, a); Td = lerp(E.tk - 8, E.tw - 3, a); p = E.p0 + (s > 0 ? 0.004 * s : -0.016 * s);
    dd = lerp(300, 205, a); ff = lerp(9, 6, a) + 8 * Math.exp(-((s / 40) ** 2)); R = Math.abs(s) < 45 ? 8 * Math.exp(-((s / 30) ** 2)) + 1 : 0;
    cl = s > 320 ? 9 : s > 110 ? 5 : s > -45 ? 6 : s > -450 ? 7 : 9; }
  else { const a = sig(s / 25), sp = Math.max(0, s);
    T = lerp(E.tc - 2, E.tc + 0.15 * (E.tw - E.tc) * Math.exp(-sp / 200), a); Td = T - lerp(4, 1 + 5 * (1 - Math.exp(-sp / 500)), a); p = E.p0 - 3 + (s > 0 ? 0.007 * s : -0.009 * s);
    dd = lerp(290, 130, a); ff = lerp(8, 6, a) + 4 * Math.exp(-((s / 60) ** 2)); R = s > -40 && s < 260 ? 1.5 + 3 * Math.exp(-((s / 40) ** 2)) : 0;
    cl = s > 700 ? 0 : s > 500 ? 1 : s > 250 ? 2 : s > -40 ? 8 : s > -300 ? 4 : 9; }
  return { T, Td: Math.min(T, Td), p, dd: ((dd % 360) + 360) % 360, ff, R, cl, ww: R > 4 ? "аадар" : R > 0 ? (T < 0.5 ? "цас" : "бороо") : "хургүй" };
}
// үүлний бөөгнөрөл: [x км, z км, sx, sy, sz (дм), өнгө] — фронттой хамт хөдөлнө
function puffs(ty, R) {
  const L0 = [], add = (n, x0, x1, z0, z1, sx, sy, col) => { for (let i = 0; i < n; i++) { const x = lerp(x0, x1, R()), z = typeof z0 === "function" ? z0(x) + R() * z1 : lerp(z0, z1, R());
    L0.push([x, z, sx * (0.8 + 0.4 * R()), sy * (0.8 + 0.4 * R()), (R() - 0.5) * 1.9, col]); } };
  const warmSeq = (dx) => { add(10, 820 + dx, 1100 + dx, 7.6, 8.4, 0.42, 0.04, "#ffffff"); add(10, 550 + dx, 830 + dx, 6.3, 7.2, 0.5, 0.09, "#f1f5f9");
    add(14, 280 + dx, 560 + dx, (x) => (x - dx) / 140 + 0.6, 1.2, 0.55, 0.2, "#cbd5e1"); add(18, 0 + dx, 300 + dx, (x) => 0.9, 2.2, 0.62, 0.36, "#94a3b8"); };
  if (ty === 0) { warmSeq(0); add(8, -350, -60, 0.6, 1.2, 0.5, 0.15, "#e2e8f0"); }
  else if (ty === 1) { for (let i = 0; i < 14; i++) L0.push([-25 + R() * 50, 0.9 + i * 0.62, 0.42 + 0.1 * R(), 0.38, (R() - 0.5) * 1.4, i < 3 ? "#64748b" : "#e2e8f0"]);
    add(9, -30, 190, 9.1, 9.9, 0.7, 0.12, "#f1f5f9"); add(6, 120, 350, 1.3, 2, 0.32, 0.22, "#ffffff"); add(8, -600, -150, 1.2, 1.9, 0.3, 0.22, "#ffffff"); }
  else { warmSeq(-130); for (let i = 0; i < 8; i++) L0.push([-30 + R() * 60, 1 + i * 0.6, 0.4, 0.34, (R() - 0.5) * 1.4, i < 2 ? "#64748b" : "#cbd5e1"]); add(6, -300, -60, 0.7, 1.3, 0.45, 0.15,
    "#e2e8f0"); }
  return L0;
}
const FENV = (seed, sea) => { const R = rx(hash(seed, sea, 11)), b = sea ? [-14, -6, -24] : [5, 13, -2]; return { tc: b[0] + (R() - 0.5) * 3, tw: b[1] + (R() - 0.5) * 3, tk: b[2] + (R() - 0.5) * 3,
  p0: 1004 + R() * 6, hid: R() * 3 | 0 }; };
M.front = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), t: 0, on: 0, obs: [], mk: [], gu: [], rev: 0 };
  const XC = -3.0, KM = 160, WW = 9.2, ZS = 0.359, Y0 = 0.12, TMAX = 60, xf = () => -1100 + +P.V * st.t, wx = (s) => wxAt(ty(), s, E);
  let E = FENV(st.seed, 0), dirtyW = true, dirtyB = true, lastXf = 1e9, lastH = -1; const gW = KIT.gate(10), gB = KIT.gate(4);
  const ty = () => (P.ft === "unk" ? E.hid : Math.max(0, FTK.indexOf(P.ft))), hidden = () => P.ft === "unk" && !st.rev;
  /* ---- 3D: газар, зүсэлтийн хана, станц ---- */
  X.add(K.sculpt("gwea-fgnd", (s) => s.box(WW + 0.3, 0.12, 2.8, 0, 0, 0, "#7c9a5e").box(WW + 0.3, 0.02, 0.06, 0, 0.12, 1.37, "#475569")), XC, 0, 0);
  const wall = G.board(1024, 400, { w: WW, at: [XC, 0.06, -1.32], tilt: 0, frame: false, title: "Фронтын хөндлөн зүсэлт" });
  const wcv = document.createElement("canvas"); wcv.width = 256; wcv.height = 100; const wcx = wcv.getContext("2d"), wim = wcx.createImageData(256, 100);
  const STX = XC, STZ = 0.75;
  X.add(K.sculpt("gwea-stn", (s) => s.cyl(0.025, 0.03, 1.5, 0, 0, 0, "#cbd5e1", { m: 0.6 }).box(0.34, 0.26, 0.26, 0.45, 0.55, 0, "#f8fafc").box(0.4, 0.03, 0.32, 0.45, 0.81, 0, "#e2e8f0")
    .cyl(0.012, 0.012, 0.55, 0.32, 0, -0.1, "#94a3b8").cyl(0.012, 0.012, 0.55, 0.58, 0, 0.1, "#94a3b8").cyl(0.06, 0.06, 0.3, -0.4, 0, 0.1, "#64748b", { m: 0.5 })), STX, Y0, STZ);
  const vane = new T.Group(); vane.add(K.sculpt("gwea-vane", (s) => s.box(0.5, 0.015, 0.015, 0, 0, 0, "#334155").cone(0.04, 0.1, 0.25, -0.008, 0, "#ef4444", { rz: -Math.PI / 2 })
    .box(0.12, 0.1, 0.01, -0.22, -0.05, 0, "#334155"))); vane.position.set(STX, Y0 + 1.52, STZ); X.g.add(vane);
  const cups = new T.Group(); cups.add(K.sculpt("gwea-cups", (s) => { for (let k = 0; k < 3; k++) { const a = k * TAU / 3; s.box(0.22, 0.012, 0.012, Math.cos(a) * 0.11, 0, Math.sin(a) * 0.11,
    "#334155", { ry: -a });
    s.sph(0.04, Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22, "#1d4ed8"); } })); cups.position.set(STX, Y0 + 1.36, STZ); X.g.add(cups);
  X.tag(vane, "Флюгер — салхины чиглэл (сум салхи үлээх зүг рүү заана)"); X.tag(cups, "Аяган анемометр — салхины хурд");
  const lS = K.label("", [STX, Y0 + 1.85, STZ], { cls: "hot" }), lF = K.label("", [0, 0, 0]);
  const pole = K.rod(0.025, "#a855f7"); pole.scale.y = 3.7; X.g.add(pole); pole.visible = false;
  /* ---- фронтын гадарга (хагас тунгалаг хуудас), үүл, бороо ---- */
  const NS = 25, sheets = [0, 1, 2].map(() => { const g = new T.BufferGeometry(), pa = new Float32Array(NS * 2 * 3), ix = [];
    for (let i = 0; i < NS - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute("position", new T.BufferAttribute(pa, 3)); g.setIndex(ix);
    const m = new T.Mesh(g, K.own("#7c3aed", { op: 0.42, side: true })); m.frustumCulled = false; m.renderOrder = 2; X.g.add(m); return { g, pa, m }; });
  const NPF = 130, PF = K.inst(K.ballGeo(), NPF, { op: 0.9 }); let PL = [];
  const NR = G.low ? 160 : 320, RN = G.parts(NR, { size: G.low ? 0.06 : 0.045, color: "#60a5fa" }), rx0 = new Float32Array(NR), rz = new Float32Array(NR), rd = new Float32Array(NR), RV = rx(919);
  const zone = () => [[0, 280], [-45, 40], [-40, 260]][ty()];
  const respawn = (i, top) => { const [a, b] = zone(); rx0[i] = lerp(a, b, RV()); rz[i] = top ? 1.6 + RV() * 0.8 : RV() * 2.2; rd[i] = (RV() - 0.5) * 1.9; };
  for (let i = 0; i < NR; i++) respawn(i, false);
  function rebuild() {
    E = FENV(st.seed, +P.sea); PL = puffs(ty(), rx(hash(ty(), 5))); const col = ["#ef4444", "#2563eb", "#7e22ce"][ty()];
    sheets.forEach((S, q) => { S.m.material.color.copy(X.col(q === 2 && ty() === 2 ? "#ef4444" : q === 1 && ty() === 2 ? "#2563eb" : col)); });
    for (let i = 0; i < NPF; i++) { const p = PL[i]; if (p) PF.color(i, p[5]); else PF.hide(i); }
    for (let i = 0; i < NR; i++) respawn(i, false); lastXf = 1e9; lastH = -1; dirtyW = dirtyB = true; place(); chart();
  }
  function place() {
    const f = xf(), hid = hidden(), T0 = ty(), Lx = FLINES[T0], half = WW / 2 - 0.05;
    sheets.forEach((S, q) => { const ln = Lx[q]; S.m.visible = !!ln && !hid; if (!S.m.visible) return; let lv = -1; const xs = [], ys = [];
      for (let i = 0; i < NS; i++) { const z = lerp(ln[1], ln[2], i / (NS - 1)), x = (f + ln[0](z)) / KM; xs.push(x); ys.push(Y0 + z * ZS); }
      for (let i = 0; i < NS; i++) if (Math.abs(xs[i]) <= half) { lv = i; break; }
      for (let i = 0; i < NS; i++) { let j = i; if (Math.abs(xs[i]) > half) j = lv < 0 ? 0 : lv; else lv = i; const x = Math.abs(xs[j]) > half ? Math.sign(xs[j]) * half : xs[j];
        for (const [k, zz] of [[0, -1.25], [1, 1.25]]) { const o = (i * 2 + k) * 3; S.pa[o] = XC + x; S.pa[o + 1] = ys[j]; S.pa[o + 2] = zz; } }
      S.g.attributes.position.needsUpdate = true; S.g.computeVertexNormals(); });
    for (let i = 0; i < PL.length && i < NPF; i++) { const p = PL[i], x = (f + p[0]) / KM; if (hid || Math.abs(x) > half - 0.2) PF.hide(i); else PF.set(i, XC + x, Y0 + p[1] * ZS, p[4], p[2], p[3],
      p[3] < 0.08 ? 0.12 : p[3] < 0.15 ? p[2] * 0.45 : p[2] * 0.7); }
    const fx = f / KM; lF.at([XC + clamp(fx, -half, half), Y0 + 0.25, 1.45]); lF.set(hid ? "Фронт ?" : FTN[T0]); lF.show(!hid && Math.abs(fx) < half);
    const w = wx(-f); vane.rotation.y = (90 - w.dd) * D2R; lS.set(`${nf(w.T, 1)} °C · ${nf(w.p, 1)} гПа · ${w.ww}`);
    if (Math.abs(f - lastXf) >= 3) { lastXf = f; dirtyW = true; }
  }
  function drawWall() {
    const c = wall.ctx, W = 1024, H = 400, f = xf(), T0 = ty(), hid = hidden(), D0 = wim.data, COL = [[120, 170, 240], [175, 205, 245], [253, 186, 116]];
    for (let j = 0; j < 100; j++) for (let i = 0; i < 256; i++) { const xk = ((i + 0.5) / 256 - 0.5) * WW * KM - f, zk = (1 - (j + 0.5) / 100) * 10, o = (j * 256 + i) * 4;
      const a = hid ? null : COL[airAt(T0, xk, zk)], g = 1 - zk / 22; D0[o] = (a ? a[0] : 170) * g; D0[o + 1] = (a ? a[1] : 180) * g; D0[o + 2] = (a ? a[2] : 196) * g; D0[o + 3] = 255; }
    wcx.putImageData(wim, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(wcv, 0, 0, W, H);
    const px = (xk) => (xk / (WW * KM) + 0.5) * W, py = (zk) => H * (1 - zk / 10);
    if (!hid) { c.strokeStyle = "rgba(15,23,42,.85)"; c.lineWidth = 3; for (const ln of FLINES[T0]) { c.beginPath(); for (let i = 0; i <= 30; i++) { const z = lerp(ln[1], ln[2], i / 30),
      x = px(f + ln[0](z)); if (i) c.lineTo(x, py(z)); else c.moveTo(x, py(z)); } c.stroke(); }
      const lab = (t, xk, zk, col) => { const x = px(f + xk); if (x > 30 && x < W - 30) tx(c, t, x, py(zk), { s: 20, w: 800, c: col, a: "center", halo: "rgba(255,255,255,.75)" }); };
      if (T0 === 0) { lab("Дулаан агаар", -250, 4.5, "#9a3412"); lab("Сэрүүн агаар", 500, 1.3, "#1e3a8a"); }
      else if (T0 === 1) { lab("Хүйтэн агаар", -400, 1.6, "#1e3a8a"); lab("Дулаан агаар", 300, 4, "#9a3412"); }
      else { lab("Хүйтэн", -420, 1.2, "#1e3a8a"); lab("Сэрүүн", 320, 0.9, "#1e40af"); lab("Дулаан агаар (өргөгдсөн)", 150, 6.2, "#9a3412"); } }
    else { tx(c, "?", W / 2, H * 0.42, { s: 110, w: 800, c: "rgba(30,41,59,.55)", a: "center" }); tx(c, "Фронтын төрөл далд — станцын хэмжилтээр тодорхойлно", W / 2, H * 0.68, { s: 22, w: 700,
      c: "#1e293b", a: "center" }); }
    c.fillStyle = "rgba(15,23,42,.8)"; for (let z = 0; z <= 10; z += 2) { c.fillRect(0, py(z) - 1, 14, 2); tx(c, `${z} км`, 18, py(z) + (z ? 0 : -10), { s: 15, w: 700, c: "#0f172a" }); }
    c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(W / 2, H - 2); c.lineTo(W / 2 - 9, H - 18); c.lineTo(W / 2 + 9, H - 18); c.fill();
    tx(c, `Хөндлөн зүсэлт: хэвтээ 1 дм = ${KM} км, босоо өсгөлт ≈ ${nf(KM * ZS, 0)}× · ▲ — станц`, W - 10, 18, { s: 15, w: 700, a: "right", c: "#0f172a", halo: "rgba(255,255,255,.7)" });
    wall.dirty();
  }
  const bd = G.board(1024, 640, { w: SM ? 5.2 : 5.8, at: [SM ? 4.65 : 4.9, 0.1, -0.7], tilt: -0.1, title: "Синоптик зураг" });
  function frontPlan(f, T0) { return T0 === 0 ? { L: [f - 260, 430], pts: [[f - 230, 400], [f - 80, 190], [f, 0], [f + 60, -170]] } : T0 === 1 ? { L: [f + 220, 430], pts: [[f + 190, 400], [f + 70,
    190], [f, 0], [f - 110, -170]] }
    : { L: [f - 30, 390], pts: [[f - 30, 360], [f - 10, 180], [f, 0], [f + 15, -170]] }; }
  const segD = (x, y, pts) => { let b = 1e9; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay,
    t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    b = Math.min(b, Math.hypot(x - ax - t * dx, y - ay - t * dy)); } return b; };
  function drawBoard() {
    const c = bd.ctx, W = 1024, H = 640, f = xf(), T0 = ty(), hid = hidden(), FP = frontPlan(f, T0); bgc(c, W, H);
    tx(c, `Синоптик зураг (дээрээс) — T+${nf(st.t, 0)} цаг${hid ? " · фронт далд" : " · " + FTN[T0]}`, 14, 24, { s: 23, w: 800, c: "#1e3a8a", max: W - 28 });
    const X0 = 20, Y1 = 44, PW = 984, PH = 400, kx = PW / (WW * KM), ky = PH / 700, mx = (x) => X0 + PW / 2 + x * kx, my = (y) => Y1 + (480 - y) * ky;
    c.fillStyle = "#eef6e8"; c.fillRect(X0, Y1, PW, PH); const gw = 49, gh = 21, g = GK.grid(gw, gh, 0, 1);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const x = (i / (gw - 1) - 0.5) * WW * KM, y = 480 - j / (gh - 1) * 700;
      g.a[j * gw + i] = E.p0 + 6 - 14 * Math.exp(-((x - FP.L[0]) ** 2 + (y - FP.L[1]) ** 2) / (2 * 420 * 420)) - 2.5 * Math.exp(-((segD(x, y, FP.pts) / 90) ** 2)); }
    const lv = []; for (let v = 976; v <= 1040; v += 2) lv.push(v); c.save(); c.beginPath(); c.rect(X0, Y1, PW, PH); c.clip();
    for (const L0 of GK.contours(g, lv)) { const sc0 = L0.level % 4 === 0 ? "rgba(30,41,59,.75)" : "rgba(30,41,59,.3)", lw0 = L0.level % 4 === 0 ? 1.8 : 1;
      for (const ln of L0.lines) { c.strokeStyle = sc0; c.lineWidth = lw0; c.beginPath(); ln.forEach(([i, j], q) => { const x = X0 + i / (gw - 1) * PW, y = Y1 + j / (gh - 1) * PH; if (q) c.lineTo(x,
        y); else c.moveTo(x, y); }); c.stroke();
        if (L0.level % 4 === 0 && ln.length > 8) { const [i, j] = ln[ln.length >> 1]; tx(c, String(L0.level), X0 + i / (gw - 1) * PW, Y1 + j / (gh - 1) * PH, { s: 13, w: 700, a: "center", b: "middle",
          halo: "#eef6e8" }); } } }
    tx(c, "Н", mx(FP.L[0]), my(FP.L[1]), { s: 34, w: 800, c: "#dc2626", a: "center", b: "middle", halo: "#ffffff" });
    if (!hid) fsym(c, FP.pts.map(([x, y]) => [mx(x), my(y)]), FTK[T0], 11);
    { c.setLineDash([10, 7]); c.strokeStyle = "#a855f7"; c.lineWidth = 3; c.beginPath(); c.moveTo(mx(+P.mk), Y1); c.lineTo(mx(+P.mk), Y1 + PH); c.stroke(); c.setLineDash([]); }
    for (let k = -3; k <= 3; k++) { const xs = k * 240, w = wx(xs - f), x = mx(xs), y = my(0); c.fillStyle = "#ffffff"; c.strokeStyle = "#0f172a"; c.lineWidth = k ? 1.8 : 3.4;
      c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); c.stroke(); const cv0 = CLC[w.cl]; if (cv0 > 0) { c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 9, -Math.PI / 2,
        -Math.PI / 2 + TAU * cv0); c.fill(); }
      barb(c, x, y, w.dd, w.ff, 30); tx(c, nf(w.T, 0), x - 12, y - 16, { s: 15, w: 800, c: "#dc2626", a: "right" }); tx(c, nf(w.Td, 0), x - 12, y + 18, { s: 15, w: 800, c: "#16a34a", a: "right" });
      tx(c, nf(w.p % 100 * 10, 0).padStart(3, "0"), x + 12, y - 16, { s: 14, w: 700 }); if (w.R > 0) tx(c, w.R > 4 ? "▽" : w.T < 0.5 ? "✱" : "•", x + 12, y + 18, { s: 15, w: 800, c: "#16a34a" }); }
    c.restore(); c.strokeStyle = "#475569"; c.lineWidth = 1.5; c.strokeRect(X0, Y1, PW, PH);
    const w = wx(-f); tx(c, `Станц: T ${nf(w.T, 1)} °C, Td ${nf(w.Td, 1)} °C, p ${nf(w.p, 1)} гПа, салхи ${dirN(w.dd)} ${nf(w.ff, 0)} м/с, ${CLN[w.cl]}, ${w.ww}`, 20, 470, { s: 17, w: 700,
      max: 984 });
    tx(c, "Станцын тэмдэг: улаан — T, ногоон — Td (°C), баруун дээр — p (гПа-ийн сүүлийн 3 орон ×10), сахал — салхи (бүтэн зураас 5 м/с), дугуйн бараан хэсэг — үүлшил.", 20, 500, { s: 14,
      c: "#475569", max: 984 });
    tx(c, `Ягаан тасархай — таны фронтын тэмдэг (${nf(+P.mk, 0)} км). Изобар 2 гПа тутам; фронтод изобар хугарна.`, 20, 524, { s: 14, c: "#475569", max: 984 });
    const lm = st.mk[st.mk.length - 1]; if (lm) tx(c, `Сүүлийн тэмдэглэл: алдаа ${nf(lm[1], 0)} км ${Math.abs(lm[1]) <= 80 ? "✓" : "✗"}`, 20, 556, { s: 17, w: 800,
      c: Math.abs(lm[1]) <= 80 ? "#166534" : "#b91c1c" });
    const lg = st.gu[st.gu.length - 1]; if (lg) tx(c, `Үл мэдэгдэх фронт: таамаг ${FTN[lg[1]]}, бодит ${FTN[lg[0]]} ${lg[0] === lg[1] ? "✓" : "✗"}`, 20, 586, { s: 17, w: 800,
      c: lg[0] === lg[1] ? "#166534" : "#b91c1c" });
    tx(c, "Бүдүүвч загвар — сургалтын утга.", 20, 618, { s: 13, c: "#64748b" }); bd.dirty();
  }
  function chart() {
    const a = [], b = [], p = []; for (let h = 0; h <= Math.floor(st.t); h++) { const w = wx(-(-1100 + +P.V * h)); a.push([h, r1(w.T)]); b.push([h, r1(w.Td)]); p.push([h, r1(w.p - 1000)]); }
    X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, p);
  }
  function setT(t, fromPlay) { st.t = clamp(t, 0, TMAX); const h = Math.floor(st.t); if (h !== lastH) { lastH = h; chart(); if (fromPlay) X.setParam("tt", h); dirtyB = true; } place(); }
  function score() {
    const byT = [0, 1, 2].map((k) => st.obs.filter((o) => o[0] === k && !o[4])), pass = byT.filter((L0) => L0.some((o) => o[1] > 30) && L0.some((o) => o[1] < -30)).length;
    const cb = byT[1].filter((o) => o[1] > 30), ca = byT[1].filter((o) => o[1] < -30), dT = cb.length && ca.length ? Math.max(...cb.map((o) => o[2])) - Math.min(...ca.map((o) => o[2])) : NaN;
    const mkOk = st.mk.filter((q) => Math.abs(q[1]) <= 80).length, gOk = st.gu.some((q) => q[0] === q[1]);
    const c1 = pass >= 2, c2 = st.obs.length >= 8, c3 = mkOk >= 2, c4 = gOk, c5 = dT >= 5, sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 25 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${pass} төрлийн фронтын өмнө ба дараа хэмжсэн (≥ 2, 20)<br>${ok(c2)} Станцын хэмжилт ${st.obs.length} (≥ 8, 15)<br>` +
      `${ok(c3)} Синоптик зураг дээр фронтыг ±80 км-т ${mkOk} удаа тэмдэглэсэн (≥ 2, 20)<br>${ok(c4)} Үл мэдэгдэх фронтыг зөв таньсан (25)<br>` +
      `${ok(c5)} Хүйтэн фронтын дараах хүйтрэлт ΔT = ${nf(dT, 1)} °C (≥ 5 °C, 20)<br>` +
      "Лавлах: дулаан фронт — 1:100–1:200 налуу, урд нь 300–1000 км-т Ci → Cs → As → Ns, үргэлжилсэн хур, даралт тогтмол буурна; хүйтэн фронт — 1:50–1:100, Cb, богино аадар, " +
      "салхи эрс эргэж, даралт өсч, T огцом буурна; бөглөрсөн фронт — хоёулангийн шинж.");
    X.step(5);
  }
  return {
    title: "Цаг агаарын фронт: 3D зүсэлт, үүл, станцын явц",
    goal: "<b>Дулаан, хүйтэн, бөглөрсөн фронт</b>-ын хөндлөн зүсэлтээр фронтын гадарга, агаарын масс, <b>үүл ба хур тунадасны дараалал</b>-ыг ажиглах; фронт станцаар өнгөрөхөд " +
      "<b>T, Td, даралт, салхи, үүлний</b> өөрчлөлтийг цувааг бүртгэх; синоптик зураг дээр станцын тэмдэгээр <b>фронт тэмдэглэх</b>, үл мэдэгдэх фронтыг таних.",
    kit: ["Агаар мандлын хөндлөн зүсэлт (0–10 км)", "Фронтын гадарга, үүл, бороо (3D)", "Цаг уурын станц: бүхээг, флюгер, анемометр, хур тунадас хэмжигч", "Синоптик зураг (изобар, станцын тэмдэг)",
      "Станцын явцын график"],
    theory: "<b>Фронт</b> — өөр нягттай хоёр агаарын массын зааг. Хүйтэн агаар хүнд тул шаантаг болж доор нь орно. <b>Дулаан фронт</b>: дулаан агаар хүйтэн агаар дээгүүр зөөлөн (1:100–1:200) гулсан өгсөнө — " +
      "фронтоос 800–1000 км урд Ci, Cs (гало), дараа нь As, Ns — үргэлжилсэн хур; даралт удаан буурч, фронт өнгөрөхөд T, Td өснө, салхи баруун тийш эргэнэ (зүүн өмнөдөөс баруун өмнөд). " +
      "<b>Хүйтэн фронт</b>: хүйтэн агаар дулааныг огцом (1:50–1:100) түлхэн өргөнө — Cb, аадар, аянга, шуурга, даралт хамгийн бага болоод өснө, T огцом буурна, салхи баруун хойд руу эргэнэ. " +
      "<b>Бөглөрсөн фронт</b> — хүйтэн фронт дулааныг гүйцэж, дулаан агаар газраас өргөгдөнө.<br>Энэ загварын T, p-ийн утга — <b>сургалтын утга</b>.",
    safety: "Хүйтэн фронтын өмнөх Cb-д аянга, мөндөр, шуурга (хавар — шороон шуурга) байдаг: хээрт өндөр газар, ганц модноос зайлсхийж, малыг хашаанд оруулна. ЦУОШГ-ын анхааруулгыг дагана.",
    steps: ["Фронтын төрлийг сонгож зүсэлтээс фронтын гадарга, агаарын масс, үүлний дарааллыг ажиглана.", "«Эхлүүлэх» — фронт станцаар өнгөрөх явцыг (T, Td, p) график, станцаас ажиглана.",
      "Фронтын өмнө ба дараа «Хэмжилт бүртгэх» — үүл, хур, салхины эргэлтийг тэмдэглэнэ.", "Синоптик зураг дээр станцын тэмдэг, изобарын хугаралаар фронтын байрлалыг тааварлаж «Фронт тэмдэглэх».",
      "«Үл мэдэгдэх фронт»-ыг станцын явцаар тодорхойлж «Таамаг шалгах».", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "ft", n: "Фронт", opts: [["warm", "Дулаан фронт"], ["cold", "Хүйтэн фронт"], ["occl", "Бөглөрсөн фронт"], ["unk", "Үл мэдэгдэх фронт (seed)"]], v: "warm" },
      { k: "sea", n: "Улирал", opts: [[0, "Хавар (бороо)"], [1, "Өвөл (цас)"]], v: 0 },
      { k: "V", n: "Фронтын хурд", u: "км/цаг", min: 20, max: 60, step: 5, v: 35 },
      { k: "tt", n: "Хугацаа", u: "цаг", min: 0, max: TMAX, step: 1, v: 0 },
      { k: "mk", n: "Фронтын тэмдэг (станцаас зүүн тийш +)", u: "км", min: -700, max: 700, step: 20, v: 0 },
      { k: "gs", n: "Таамаг: фронтын төрөл", opts: [[0, "Дулаан"], [1, "Хүйтэн"], [2, "Бөглөрсөн"]], v: 0 },
    ],
    actions: [{ k: "play", n: "Эхлүүлэх", icon: "play", pri: true }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "mark", n: "Фронт тэмдэглэх", icon: "pen" },
      { k: "gchk", n: "Таамаг шалгах", icon: "search" }, { k: "new", n: "Шинэ нөхцөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, цаг", y: "°C · гПа − 1000", type: "line", series: [{ n: "T, °C", c: "#dc2626" }, { n: "Td, °C", c: "#16a34a" }, { n: "p − 1000, гПа", c: "#2563eb" }] },
    cols: ["Фронт", "Цаг", "T, °C", "Td, °C", "p, гПа", "Салхи", "Үүл", "Хур"],
    view: K.view({ w: SM ? 15.2 : 16, h: 4.6, target: [SM ? -0.25 : 0.05, 1.9, 0], dir: [0, 0.3, 1] }),
    reset() { st.seed = seed0(); st.t = 0; st.on = 0; st.obs = []; st.mk = []; st.gu = []; st.rev = 0; X.clearRows(); X.result(null); X.setParam("tt", 0); X.act("play", { n: "Эхлүүлэх", on: false });
      rebuild(); X.step(0); },
    onParam(k) {
      if (k === "ft" || k === "sea") { st.rev = P.ft === "unk" ? st.rev : 0; rebuild(); X.step(k === "ft" && P.ft === "unk" ? 4 : 0); }
      else if (k === "V") { lastH = -1; setT(st.t); dirtyW = true; }
      else if (k === "tt") { st.on = 0; X.act("play", { n: "Эхлүүлэх", on: false }); setT(+P.tt); X.step(1); }
      else if (k === "mk") { pole.visible = true; pole.position.set(XC + clamp(+P.mk / KM, -WW / 2, WW / 2), Y0, 1.2); dirtyB = true; }
      else dirtyB = true;
    },
    onAction(k) {
      if (k === "play") { if (st.on) { st.on = 0; X.act("play", { n: "Эхлүүлэх", on: false }); return; } if (st.t >= TMAX) setT(0); st.on = 1; X.act("play", { n: "Зогсоох", on: true }); X.step(1); }
      else if (k === "rec") { const s = -xf(), w = wx(s); st.obs.push([ty(), Math.round(s), r1(w.T), r1(w.p), hidden() ? 1 : 0]); if (st.obs.length > 60) st.obs.shift();
        X.row([hidden() ? "?" : FTN[ty()].split(" ")[0], nf(st.t, 0), nf(w.T, 1), nf(w.Td, 1), nf(w.p, 1), `${dirN(w.dd)} ${nf(w.ff, 0)} м/с`, CLN[w.cl].split(" — ")[0], w.ww]); X.step(2); }
      else if (k === "mark") { const err = +P.mk - xf(); st.mk.push([ty(), Math.round(err)]); if (st.mk.length > 30) st.mk.shift(); pole.visible = true; pole.position.set(XC + clamp(+P.mk / KM,
        -WW / 2, WW / 2), Y0, 1.2);
        X.note(`Фронтын тэмдэг: алдаа ${nf(err, 0)} км ${Math.abs(err) <= 80 ? "✓" : "✗ (изобарын хугарал, салхины эргэлтийг харна уу)"}`, Math.abs(err) > 80); X.step(3); dirtyB = true; }
      else if (k === "gchk") { if (P.ft !== "unk") { X.note("Эхлээд «Үл мэдэгдэх фронт (seed)»-ийг сонгоно уу", true); return; }
        const g = +P.gs; st.gu.push([E.hid, g]); if (st.gu.length > 20) st.gu.shift(); st.rev = 1; X.note(`Бодит: ${FTN[E.hid]} — ${g === E.hid ? "зөв ✓" : "буруу ✗"}`, g !== E.hid); rebuild();
          X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.rev = 0; setT(0); X.setParam("tt", 0); rebuild(); X.note("Шинэ нөхцөл (seed): агаарын массын T, даралт, үл мэдэгдэх фронт өөрчлөгдөв"); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05);
      if (st.on) { setT(st.t + dt * 3, true); if (st.t >= TMAX) { st.on = 0; X.act("play", { n: "Эхлүүлэх", on: false }); } }
      const w = wx(-xf()); cups.rotation.y -= dt * w.ff * 1.4;
      const hid = hidden(), f = xf(), snow = w.T < 0.5;
      for (let i = 0; i < NR; i++) { rz[i] -= dt * (snow ? 0.5 : 2.4); if (rz[i] < 0) respawn(i, true); const x = (f + rx0[i]) / KM; if (hid || Math.abs(x) > WW / 2 - 0.1) RN.hide(i); else { RN.set(i,
        XC + x, Y0 + rz[i] * ZS, rd[i]); RN.col(i, snow ? "#f8fafc" : "#60a5fa"); } }
      RN.flush();
      if (dirtyW && gW(dt)) { dirtyW = false; drawWall(); } if (dirtyB && gB(dt)) { dirtyB = false; drawBoard(); }
    },
    read: () => { const s = -xf(), w = wx(s), hid = hidden();
      return [["Фронт", hid ? "үл мэдэгдэх" : FTN[ty()]], ["Хугацаа", nf(st.t, 1), "цаг"], ["Фронт хүртэл", s > 0 ? `${nf(s, 0)} км (ирээгүй)` : `${nf(-s, 0)} км (өнгөрсөн)`], ["Температур", nf(w.T,
        1), "°C"],
        ["Шүүдэр цэг", nf(w.Td, 1), "°C"], ["Даралт", nf(w.p, 1), "гПа"], ["Салхи", `${dirN(w.dd)} ${nf(w.ff, 0)} м/с`], ["Үүл", hid ? CLN[w.cl].split(" — ")[0] : CLN[w.cl]], ["Хур тунадас",
          w.R > 0 ? `${w.ww}, ${nf(w.R, 1)} мм/цаг` : "хургүй"]]; },
    busy: () => !!st.on,
    snap: () => pack({ seed: st.seed, t: +st.t.toFixed(3), on: st.on, obs: st.obs, mk: st.mk, gu: st.gu, rev: st.rev }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; const I = (v, a, b) => Math.round(num(v, a, b, a));
      st.obs = arrN(s.obs, 60, (o) => o.length >= 5 ? [I(o[0], 0, 2), I(o[1], -5000, 5000), num(o[2], -60, 50, 0), num(o[3], 900, 1100, 1000), o[4] ? 1 : 0] : null);
      st.mk = arrN(s.mk, 30, (q) => q.length >= 2 ? [I(q[0], 0, 2), I(q[1], -5000, 5000)] : null); st.gu = arrN(s.gu, 20, (q) => q.length >= 2 ? [I(q[0], 0, 2), I(q[1], 0, 2)] : null);
      st.rev = s.rev ? 1 : 0; st.on = s.on ? 1 : 0; st.t = num(s.t, 0, TMAX, 0); X.act("play", { n: st.on ? "Зогсоох" : "Эхлүүлэх", on: !!st.on }); rebuild(); lastH = -1; setT(st.t);
    },
  };
};

/* ======================= cyclone — циклон, антициклон, градиент салхи, Норвегийн загвар ======================= */
const STGN = ["1. Хөдөлгөөнгүй фронт", "2. Фронтын долгион", "3. Залуу циклон (дулаан сектор)", "4. Бөглөрөл эхэлсэн", "5. Бөглөрсөн циклон", "6. Задрал"];
const STGA = [-3, -8, -16, -24, -27, -10], STGS = [700, 600, 520, 470, 520, 700];
// фронтууд (км, циклоны төвөөс; y — хойш): [төрөл, цэгүүд]
const STGF = [
  [["stat", [[-950, -40], [-300, -20], [300, 0], [950, 20]]]],
  [["warm", [[0, 0], [250, -40], [650, -60]]], ["cold", [[0, 0], [-180, -160], [-500, -260]]]],
  [["warm", [[0, 0], [350, -80], [800, -120]]], ["cold", [[0, 0], [-250, -280], [-600, -520]]]],
  [["occl", [[0, 0], [120, -120]]], ["warm", [[120, -120], [480, -180], [850, -200]]], ["cold", [[120, -120], [-100, -380], [-400, -620]]]],
  [["occl", [[0, 0], [200, -80], [330, -260]]], ["warm", [[330, -260], [650, -330], [900, -340]]], ["cold", [[330, -260], [150, -520], [-150, -750]]]],
  [["occl", [[0, 0], [150, -150], [200, -320]]]],
];
const CYW = 97, CYH = 61, SIBB = [70, 32, 140, 62];
const llKm = (lo, la) => [(lo - 105) * 111.32 * Math.cos(47 * D2R), (la - 47) * 110.6];
// сценари → {sys: [{x, y, A, s, k}], pc (км/нүд), fr: фронт, L: төв}
function cyScen(sc, stg) {
  if (sc === "low") { const c = [-150, 120]; return { pc: 25, c, sys: [{ x: c[0], y: c[1], A: STGA[stg], s: STGS[stg], k: 0 }], fr: STGF[stg].map(([k, p]) => [k, p.map(([x, y]) => [x + c[0],
    y + c[1]])]) }; }
  if (sc === "high") return { pc: 25, sys: [{ x: 100, y: 0, A: 24, s: 650, k: 1 }], fr: [] };
  if (sc === "pair") return { pc: 25, sys: [{ x: -520, y: 60, A: -20, s: 450, k: 0 }, { x: 560, y: -40, A: 18, s: 520, k: 1 }], fr: [] };
  const S = [[100, 50, 24, 1200, 1], [170, 52, -18, 1600, 0], [80, 20, -6, 1500, 0]].map(([lo, la, A, s, k]) => { const [x, y] = llKm(lo, la); return { x, y, A, s, k }; });
  return { pc: 55, sys: S, fr: [], sib: true };
}
// нүдний (i, j) км-ийн координат
const cyXY = (S, i, j) => (S.sib ? llKm(SIBB[0] + i / (CYW - 1) * 70, SIBB[3] - j / (CYH - 1) * 30) : [(i - (CYW - 1) / 2) * S.pc, ((CYH - 1) / 2 - j) * S.pc]);
const cyP = (S, x, y) => { let p = 1013; for (const q of S.sys) p += q.A * Math.exp(-((x - q.x) ** 2 + (y - q.y) ** 2) / (2 * q.s * q.s)); return p; };
M.cyclone = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), rg: [], pr: [], stg: [], sib: 0, n: 0 };
  let S = null, g = null, Tr = null, UW = new Float32Array(CYW * CYH), VW = new Float32Array(CYW * CYH), probe = null, dirty = true; const gB = KIT.gate(4);
  const fOf = () => 2 * OM * Math.sin((S && S.sib ? 47 : P.hem === "S" ? -45 : 45) * D2R);
  const SZ = SM ? 9 : 10, AT = [SM ? -2.4 : -2.7, 0, 0.1];
  const ocv = document.createElement("canvas"); ocv.width = 640; ocv.height = Math.round(640 * (CYH - 1) / (CYW - 1)); const oc = ocv.getContext("2d");
  function field() {
    S = cyScen(P.sc, +P.stg - 1); g = g || GK.grid(CYW, CYH, 1013, 25000);
    for (let j = 0; j < CYH; j++) for (let i = 0; i < CYW; i++) { const [x, y] = cyXY(S, i, j); let p = cyP(S, x, y);
      for (const [, pts] of S.fr) { let b = 1e9; for (let q = 1; q < pts.length; q++) { const [ax, ay] = pts[q - 1], [bx, by] = pts[q], dx = bx - ax, dy = by - ay,
        t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        b = Math.min(b, Math.hypot(x - ax - t * dx, y - ay - t * dy)); } p -= 1.6 * Math.exp(-((b / 80) ** 2)); }
      g.a[j * CYW + i] = p; }
    const f = fOf(), al = 25 * D2R * Math.sign(f), ca = Math.cos(al), sa = Math.sin(al), k = 100 / (2 * S.pc * 1000);
    for (let j = 0; j < CYH; j++) for (let i = 0; i < CYW; i++) { const a = g.a, i0 = Math.max(0, i - 1), i1 = Math.min(CYW - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(CYH - 1, j + 1);
      const dx = (a[j * CYW + i1] - a[j * CYW + i0]) * k * 2 / (i1 - i0), dy = -(a[j1 * CYW + i] - a[j0 * CYW + i]) * k * 2 / (j1 - j0), ug = -dy / (RHO * f), vg = dx / (RHO * f), o = j * CYW + i;
      UW[o] = clamp(0.65 * (ug * ca - vg * sa), -40, 40); VW[o] = clamp(0.65 * (ug * sa + vg * ca), -40, 40); }
    if (!Tr) { Tr = G.terrain(g, { size: SZ, hx: 8400, at: AT, base: false, lift: 0.25, color: "elev", tag: "Барометрийн гадарга — даралт (өндөр = их даралт); дарж хэмжих цэг сонгоно",
      pick: (i, j) => { X.setParam("px", Math.round(i / (CYW - 1) * 100)); X.setParam("py", Math.round(j / (CYH - 1) * 100)); measure(); X.step(1); } }); mk = Tr.mark(0, 0, "#f43f5e", 1.1); }
    else Tr.set(g, { rebase: true });
    if (P.sc === "low") { if (!st.stg.includes(+P.stg)) st.stg.push(+P.stg); }
    clouds(); measure(); paintOv(); dirty = true;
  }
  let mk = null; const lP = K.label("", [0, 0, 0], { cls: "hot" }), cl = G.cloud(8, { spread: 3, y: 2 });
  function clouds() {
    const pts = []; if (P.sc === "low") { const st0 = +P.stg - 1; pts.push(S.c); for (const [, q] of S.fr) for (const p of q) pts.push(p); if (st0 === 5) pts.length = 2; }
    else if (P.sc === "pair") pts.push([S.sys[0].x, S.sys[0].y], [S.sys[0].x + 200, S.sys[0].y - 150]); else if (S.sib) { const [x, y] = llKm(165, 50); pts.push([x, y]); }
    for (let n = 0; n < 8; n++) { const p = pts[n]; if (!p) { cl.hide(n); continue; } const ij = xyIJ(p[0], p[1]); if (!ij) { cl.hide(n); continue; } const v = Tr.c2w(ij[0], ij[1], 1.0); cl.set(n,
      v.x, v.y, v.z, 0.45); }
  }
  const xyIJ = (x, y) => { if (S.sib) { const lo = 105 + x / (111.32 * Math.cos(47 * D2R)), la = 47 + y / 110.6, i = (lo - SIBB[0]) / 70 * (CYW - 1), j = (SIBB[3] - la) / 30 * (CYH - 1);
    return i < 0 || j < 0 || i > CYW - 1 || j > CYH - 1 ? null : [i, j]; }
    const i = x / S.pc + (CYW - 1) / 2, j = (CYH - 1) / 2 - y / S.pc; return i < 0 || j < 0 || i > CYW - 1 || j > CYH - 1 ? null : [i, j]; };
  function measure() {
    const i = Math.round(+P.px / 100 * (CYW - 1)), j = Math.round(+P.py / 100 * (CYH - 1)), o = j * CYW + i, [x, y] = cyXY(S, i, j), f = fOf(), k = 100 / (2 * S.pc * 1000);
    const a = g.a, i0 = Math.max(0, i - 1), i1 = Math.min(CYW - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(CYH - 1, j + 1), dx = (a[j * CYW + i1] - a[j * CYW + i0]) * k * 2 / (i1 - i0),
      dy = -(a[j1 * CYW + i] - a[j0 * CYW + i]) * k * 2 / (j1 - j0);
    const G0 = Math.hypot(dx, dy), Vg = G0 / (RHO * Math.abs(f)), V = Math.hypot(UW[o], VW[o]), dd = wdir(UW[o], VW[o]);
    let dom = S.sys[0], bv = 0; for (const q of S.sys) { const v = Math.abs(q.A * Math.exp(-((x - q.x) ** 2 + (y - q.y) ** 2) / (2 * q.s * q.s))); if (v > bv) { bv = v; dom = q; } }
    const r = Math.max(30, Math.hypot(x - dom.x, y - dom.y)) * 1000, af = Math.abs(f), disc = af * af * r * r / 4 + (dom.k ? -1 : 1) * r * G0 / RHO;
    const Vgr = dom.k ? (disc >= 0 ? af * r / 2 - Math.sqrt(disc) : NaN) : -af * r / 2 + Math.sqrt(disc);
    probe = { i, j, p: a[o], gr: G0 * 1e5 / 100, Vg, V, dd, dom, r: r / 1000, Vgr, u: UW[o], v: VW[o] };
    if (Tr) { Tr.place(mk, i, j); const v = Tr.c2w(i, j, 0.75); lP.at([v.x, v.y, v.z]); lP.set(`${nf(probe.p, 1)} гПа · ${dirN(dd)} ${nf(V, 0)} м/с`); }
    dirty = true;
  }
  function paintOv() {
    const W = ocv.width, H = ocv.height, im = oc.createImageData(W, H), Dd = im.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = PCOL(GK.bil(g, x / (W - 1) * (CYW - 1), y / (H - 1) * (CYH - 1))), o = (y * W + x) * 4; Dd[o] = c[0]; Dd[o + 1] = c[1];
      Dd[o + 2] = c[2]; Dd[o + 3] = 255; }
    oc.putImageData(im, 0, 0); const sx = W / (CYW - 1), sy = H / (CYH - 1), ij2 = (i, j) => [i * sx, j * sy];
    if (S.sib) { const LL = (lo, la) => [(lo - SIBB[0]) / 70 * W, (SIBB[3] - la) / 30 * H]; oc.strokeStyle = "rgba(15,23,42,.65)"; oc.lineWidth = 1.6;
      for (const p of landP()) { oc.beginPath(); p.forEach((q, n) => { const [a, b] = LL(q[0], q[1]); if (n) oc.lineTo(a, b); else oc.moveTo(a, b); }); oc.closePath(); oc.stroke(); }
      oc.strokeStyle = "#b91c1c"; oc.lineWidth = 2.4; oc.beginPath(); D().MN.outline.forEach((q, n) => { const [a, b] = LL(q[0], q[1]); if (n) oc.lineTo(a, b); else oc.moveTo(a, b); });
        oc.closePath(); oc.stroke();
      for (const s of D().MN.stations.slice(0, 5)) { const [a, b] = LL(s.at[0], s.at[1]); oc.fillStyle = "#0f172a"; oc.beginPath(); oc.arc(a, b, 3, 0, TAU); oc.fill(); } }
    const lv = []; for (let v = 960; v <= 1060; v += 4) lv.push(v);
    for (const L0 of GK.contours(g, lv)) { const lw0 = L0.level % 8 === 0 ? 2.2 : 1.3;
      for (const ln of L0.lines) { oc.strokeStyle = "rgba(15,23,42,.8)"; oc.lineWidth = lw0; oc.beginPath(); ln.forEach(([i, j], n) => { const [a, b] = ij2(i, j); if (n) oc.lineTo(a, b);
        else oc.moveTo(a, b); }); oc.stroke();
        if (ln.length > 14) { const [a, b] = ij2(...ln[ln.length >> 1]); tx(oc, String(L0.level), a, b, { s: 12, w: 800, a: "center", b: "middle", halo: "rgba(255,255,255,.85)" }); } } }
    for (const [k0, pts] of S.fr) { const q = pts.map(([x, y]) => xyIJ(x, y)).filter(Boolean).map(([i, j]) => ij2(i, j)); fsym(oc, q, k0, 8); }
    for (const q of S.sys) { const ij = xyIJ(q.x, q.y); if (!ij) continue; const [a, b] = ij2(...ij); tx(oc, q.k ? "Ө" : "Н", a, b, { s: 30, w: 800, c: q.k ? "#1d4ed8" : "#dc2626", a: "center",
      b: "middle", halo: "#ffffff" }); }
    Tr.overlay(ocv);
  }
  /* ---- газрын салхины бөөм (барометрийн гадаргын дээгүүр) ---- */
  const NP = G.low ? 320 : 700, PS = G.parts(NP, { size: G.low ? 0.07 : 0.055, parent: null }), pi = new Float32Array(NP), pj = new Float32Array(NP), pa = new Float32Array(NP), RV = rx(31337);
  const respawn = (n) => { pi[n] = RV() * (CYW - 1); pj[n] = RV() * (CYH - 1); pa[n] = 2 + RV() * 4; };
  for (let n = 0; n < NP; n++) respawn(n);
  const bd = G.board(1024, 640, { w: SM ? 5.0 : 5.6, at: [SM ? 4.5 : 5.0, 0.1, -0.6], tilt: -0.1, title: "Циклоны амьдралын мөчлөг" });
  function drawBoard() {
    const c = bd.ctx, W = 1024, H = 640, s0 = +P.stg - 1, pr = probe; bgc(c, W, H);
    tx(c, "Норвегийн загвар: циклоны амьдралын мөчлөг (хойд хагас)", 14, 24, { s: 23, w: 800, c: "#1e3a8a", max: W - 28 });
    for (let k = 0; k < 6; k++) { const x0 = 12 + (k % 3) * 336, y0 = 44 + Math.floor(k / 3) * 176, cx = x0 + 160, cy = y0 + 70, sc = 0.13, on = P.sc === "low" && k === s0;
      c.fillStyle = on ? "#fef3c7" : "#f1f5f9"; c.fillRect(x0, y0, 324, 166); if (on) { c.strokeStyle = "#f59e0b"; c.lineWidth = 3; c.strokeRect(x0 + 1.5, y0 + 1.5, 321, 163); }
      c.strokeStyle = "rgba(30,41,59,.45)"; c.lineWidth = 1.2; const nr = Math.min(4, Math.round(-STGA[k] / 6) + 1); for (let q = 1; q <= nr; q++) { c.beginPath(); c.ellipse(cx, cy, q * 22, q * 15, 0,
        0, TAU); c.stroke(); }
      c.save(); c.beginPath(); c.rect(x0, y0, 324, 140); c.clip(); for (const [k0, pts] of STGF[k]) fsym(c, pts.map(([x, y]) => [cx + x * sc, cy - y * sc]), k0, 6); c.restore();
      tx(c, "Н", cx, cy, { s: 20, w: 800, c: "#dc2626", a: "center", b: "middle", halo: "#ffffff" }); tx(c, `${STGN[k]} · ${1013 + STGA[k]} гПа`, x0 + 8, y0 + 154, { s: 14, w: 700, max: 308 }); }
    const y1 = 410, sys = pr ? (pr.dom.k ? "антициклон" : "циклон") : "—", hem = S.sib || P.hem !== "S" ? "хойд" : "өмнөд";
    tx(c, `Хэмжих цэг (${S.sib ? "Азийн антициклон, 1-р сар" : hem + " хагас бөмбөрцөг"}): ${sys}, төвөөс ${nf(pr?.r, 0)} км`, 14, y1, { s: 18, w: 800, max: 996 });
    const L1 = [["Даралт", `${nf(pr?.p, 1)} гПа`], ["Даралтын градиент", `${nf(pr?.gr, 2)} гПа/100 км`], ["Геострофын салхи", `${nf(pr?.Vg, 1)} м/с`], ["Градиент салхи (муруйлттай)", `${nf(pr?.Vgr,
      1)} м/с`],
      ["Газрын салхи (үрэлт)", `${dirN(pr?.dd)} ${nf(pr?.V, 1)} м/с`], ["Кориолисын параметр", `${nf(fOf() * 1e4, 2)}·10⁻⁴ с⁻¹`]];
    L1.forEach(([n, v], q) => { const x = 14 + (q % 2) * 500, y = y1 + 34 + Math.floor(q / 2) * 30; tx(c, n, x, y, { s: 16, c: "#475569" }); tx(c, v, x + 470, y, { s: 16, w: 800, a: "right" }); });
    tx(c, pr?.dom.k ? "Цаг агаар: уруудах урсгал — цэлмэг, тогтуун; өвөл хүйтэн, манан, утаа хуримтлагдана." : "Цаг агаар: өгсөх урсгал — үүлэрхэг, хур тунадас, салхи ихсэнэ.", 14, y1 + 136, { s: 16,
      w: 700, max: 996 });
    tx(c, "Vg = |∇p|/(ρ·f), ρ = 1.2 кг/м³; үрэлтээр газрын салхи ≈ 0.65·Vg, нам даралт руу ≈ 25° хазайна. Утга — сургалтын.", 14, y1 + 166, { s: 14, c: "#64748b", max: 996 });
    const rg = st.rg[st.rg.length - 1]; if (rg) tx(c, `Сүүлийн таамаг: ${ROTN[rg[2]]} — ${rg[3] ? "зөв ✓" : "буруу ✗"}`, 14, y1 + 196, { s: 16, w: 800, c: rg[3] ? "#166534" : "#b91c1c", max: 996 });
    bd.dirty();
  }
  const ROTN = ["Цагийн зүүний эсрэг, төв рүү", "Цагийн зүүний дагуу, төвөөс гадагш", "Цагийн зүүний дагуу, төв рүү", "Цагийн зүүний эсрэг, төвөөс гадагш"];
  const rotTrue = (k, sh) => (k === 0 ? (sh ? 2 : 0) : (sh ? 3 : 1));
  function chart() { X.plotSet(0, st.pr.map((r) => [r2(r[3]), r1(r[5])])); X.plotSet(1, st.pr.map((r) => [r2(r[3]), r1(r[4])])); }
  function score() {
    const combos = new Set(st.rg.filter((r) => r[3]).map((r) => r[0] + "|" + r[1])), grs = st.pr.map((r) => r[3]), Vs = st.pr.map((r) => r[5]);
    const n = grs.length, mx = n ? Math.max(...grs) : 0, mn = n ? Math.min(...grs) : 0, cor = n >= 3 ? BIZ.st.corr(grs, Vs) : NaN;
    const c1 = combos.size >= 3, c2 = n >= 4 && mn > 0 && mx / mn >= 2 && cor > 0.6, c3 = st.stg.length >= 5, c4 = !!st.sib, c5 = st.n >= 6;
    const sc = (c1 ? 35 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Эргэлтийн чиглэлийг ${combos.size} тохиолдолд зөв таамагласан (циклон/антициклон × хойд/өмнөд хагас, ≥ 3, 35)<br>` +
      `${ok(c2)} Даралтын градиент ба салхины хамаарал: ${n} хэмжилт, r = ${nf(cor,
        2)} (≥ 4, градиент 2 дахин ялгаатай, 20)<br>${ok(c3)} Норвегийн загварын ${st.stg.length} үеийг үзсэн (≥ 5, 15)<br>` +
      `${ok(c4)} Азийн антициклоны төвийн даралтыг (≥ 1028 гПа) хэмжсэн (15)<br>${ok(c5)} Хэмжилт ${st.n} (≥ 6, 15)<br>` +
      "Лавлах: хойд хагаст циклон цагийн зүүний эсрэг, антициклон дагуу; өмнөд хагаст эсрэгээр. Азийн антициклоны төв 1-р сард ≈ 1035–1040 гПа (олон жилийн дундаж); " +
      "далайн түвшинд шилжүүлсэн хамгийн их даралт 1084.8 гПа — Тосонцэнгэл, 2001.12.19.");
    X.step(5);
  }
  return {
    title: "Циклон ба антициклон: изобар, салхи, амьдралын мөчлөг",
    goal: "<b>Барометрийн гадарга</b> ба <b>изобар</b>-аар нам, өндөр даралтын системийг судалж, <b>Кориолис</b>, <b>даралтын градиент</b>, үрэлтээс газрын салхи хэрхэн хамаарахыг хэмжих; " +
      "хойд, өмнөд хагаст <b>эргэлтийн чиглэл</b>-ийг урьдчилан таамаглах; <b>Норвегийн загвар</b>-ын 6 үеийг ажиглаж, <b>Азийн (Сибирийн) антициклон</b>-ы даралтыг Монгол дээр хэмжих.",
    kit: ["Барометрийн гадарга (3D, изобар 4 гПа)", "Газрын салхины бөөм", "Хэмжих цэг (барометр, флюгер)", "Норвегийн загварын самбар", "Градиент–салхины график"],
    theory: "Агаар өндөр даралтаас нам руу <b>даралтын градиентын хүч</b>ээр (−∇p/ρ) хөдөлж, Кориолисоор (f = 2Ω·sin φ) хазайна. Тэнцвэрт <b>геострофын салхи</b> изобарын дагуу: V<sub>g</sub> = |∇p|/(ρf) — " +
      "хойд хагаст нам даралт салхины зүүн талд (Бёйс-Баллотын хууль). <b>Градиент салхи</b> муруйлтыг тооцно: циклонд V &lt; V<sub>g</sub>, антициклонд V &gt; V<sub>g</sub>. " +
      "Газрын ойролцоо <b>үрэлт</b> салхийг сулруулж нам даралт руу 20–40° хазайлгана: циклонд агаар төв рүү цугларч өгсөнө (үүл, хур), антициклонд төвөөс тархаж уруудна (цэлмэг).<br>" +
      "<b>Норвегийн загвар</b> (Бьеркнес): хөдөлгөөнгүй фронт → долгион → дулаан сектортой залуу циклон → бөглөрөл → задрал (3–7 хоног). Энэ загварын даралтын талбар — <b>сургалтын утга</b>.",
    safety: "Гүн циклоны үед хүчтэй салхи, цасан шуурга (Монголд хавар) болно; антициклоны үед өвөл хүйтэн, хотод утаа хуримтлагдана. Цаг агаарын анхааруулгыг дагана.",
    steps: ["Сценари ба хагас бөмбөрцгийг сонгож барометрийн гадарга, изобар, салхины бөөмийг ажиглана.",
      "Гадаргад дарж (эсвэл X, Y) хэмжих цэг сонгож «Хэмжилт бүртгэх» — градиент ихсэхэд салхи хүчтэй болно.",
      "Эргэлтийн чиглэлийг таамаглаж «Эргэлт шалгах» — хойд, өмнөд хагаст циклон, антициклон.", "«Циклон»-д амьдралын үеийг 1 → 6 болгож Норвегийн загварыг ажиглана.",
      "«Азийн антициклон (1-р сар)»-д Монгол дээрх даралтыг хэмжинэ.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "sc", n: "Сценари", opts: [["low", "Циклон (нам даралт)"], ["high", "Антициклон (өндөр даралт)"], ["pair", "Циклон + антициклон"], ["sib", "Азийн (Сибирийн) антициклон, 1-р сар"]],
        v: "low" },
      { k: "hem", n: "Хагас бөмбөрцөг", opts: [["N", "Хойд (45° х.ө.)"], ["S", "Өмнөд (45° ө.ө.)"]], v: "N" },
      { k: "stg", n: "Циклоны үе (Норвегийн загвар)", u: "", min: 1, max: 6, step: 1, v: 3 },
      { k: "px", n: "Цэг: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 62 },
      { k: "py", n: "Цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 40 },
      { k: "gs", n: "Таамаг: салхины эргэлт", opts: ROTN.map((t, i) => [i, t]), v: 0 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "rot", n: "Эргэлт шалгах", icon: "search" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Даралтын градиент, гПа/100 км", y: "Салхи, м/с", type: "scatter", series: [{ n: "Газрын салхи", c: "#0891b2" }, { n: "Геострофын салхи", c: "#a855f7" }] },
    cols: ["Сценари", "Хагас", "p, гПа", "∇p, гПа/100 км", "Vg, м/с", "Салхи", "Систем"],
    view: K.view({ w: SM ? 14.6 : 15.8, h: 6, target: [SM ? -0.1 : 0.1, 1.6, 0], dir: [0, 0.62, 1] }),
    reset() { st.seed = seed0(); st.rg = []; st.pr = []; st.stg = []; st.sib = 0; st.n = 0; X.clearRows(); X.result(null); X.plotClear(); field(); X.step(0); },
    onParam(k) {
      if (k === "sc" || k === "hem" || k === "stg") { field(); X.step(k === "stg" ? 3 : k === "sc" && P.sc === "sib" ? 4 : 0); }
      else if (k === "px" || k === "py") { measure(); X.step(1); }
      else dirty = true;
    },
    onAction(k) {
      const pr = probe; if (!pr) return;
      if (k === "rec") { const sh = !S.sib && P.hem === "S" ? 1 : 0; st.pr.push([P.sc, sh, r1(pr.p), r2(pr.gr), r1(pr.Vg), r1(pr.V)]); if (st.pr.length > 40) st.pr.shift(); st.n++;
        if (S.sib && pr.p >= 1028) st.sib = 1; chart();
        X.row([{ low: "циклон", high: "антициклон", pair: "хос", sib: "Азийн антициклон" }[P.sc], sh ? "өмнөд" : "хойд", nf(pr.p, 1), nf(pr.gr, 2), nf(pr.Vg, 1), `${dirN(pr.dd)} ${nf(pr.V, 1)} м/с`,
          pr.dom.k ? "антициклон" : "циклон"]);
        X.step(S.sib ? 4 : 1); }
      else if (k === "rot") { const sh = !S.sib && P.hem === "S" ? 1 : 0, tr = rotTrue(pr.dom.k, sh), g0 = +P.gs; st.rg.push([pr.dom.k, sh, g0, g0 === tr ? 1 : 0]);
        if (st.rg.length > 30) st.rg.shift();
        X.note(`${pr.dom.k ? "Антициклон" : "Циклон"}, ${sh ? "өмнөд" : "хойд"} хагас: ${ROTN[tr]} — ${g0 === tr ? "зөв ✓" : "буруу ✗"}`, g0 !== tr); X.step(2); dirty = true; }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!Tr) return; const kk = dt * 10800 / (S.pc * 1000), W0 = Tr.W, D0 = Tr.D, gp = Tr.g.position;
      for (let n = 0; n < NP; n++) { pa[n] -= dt; if (pa[n] <= 0 || pi[n] < 0 || pj[n] < 0 || pi[n] > CYW - 1 || pj[n] > CYH - 1) respawn(n);
        const o = Math.round(pj[n]) * CYW + Math.round(pi[n]), u = UW[o], v = VW[o], sp = Math.hypot(u, v); pi[n] += u * kk; pj[n] -= v * kk;
        const ii = clamp(pi[n], 0, CYW - 1), jj = clamp(pj[n], 0, CYH - 1);
        PS.set(n, gp.x - W0 / 2 + W0 * ii / (CYW - 1), gp.y + Tr.yOf(GK.bil(g, ii, jj)) + 0.08, gp.z - D0 / 2 + D0 * jj / (CYH - 1)); PS.col(n,
          sp < 4 ? "#e0f2fe" : sp < 8 ? "#7dd3fc" : sp < 14 ? "#0ea5e9" : "#f472b6"); }
      PS.flush(); if (dirty && gB(dt)) { dirty = false; drawBoard(); }
    },
    read: () => { const pr = probe; if (!pr) return [["Даралт", "—"]];
      return [["Систем", pr.dom.k ? "антициклон (өндөр даралт)" : "циклон (нам даралт)"], ["Даралт", nf(pr.p, 1), "гПа"], ["Даралтын градиент", nf(pr.gr, 2), "гПа/100 км"],
        ["Геострофын салхи", nf(pr.Vg, 1), "м/с"], ["Градиент салхи", nf(pr.Vgr, 1), "м/с"], ["Газрын салхи", `${dirN(pr.dd)} ${nf(pr.V, 1)} м/с`], ["Төв хүртэл", nf(pr.r, 0), "км"],
        ["Циклоны үе", P.sc === "low" ? STGN[+P.stg - 1] : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, rg: st.rg, pr: st.pr, stg: st.stg, sib: st.sib, n: st.n }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; const I = (v, a, b) => Math.round(num(v, a, b, a));
      st.rg = arrN(s.rg, 30, (r) => r.length >= 4 ? [I(r[0], 0, 1), I(r[1], 0, 1), I(r[2], 0, 3), r[3] ? 1 : 0] : null);
      st.pr = arrN(s.pr, 40, (r) => r.length >= 6 ? [oneOf(r[0], ["low", "high", "pair", "sib"], "low"), I(r[1], 0, 1), num(r[2], 900, 1100, 1013), num(r[3], 0, 50, 0), num(r[4], 0, 300, 0), num(r[5],
        0, 200, 0)] : null);
      st.stg = Array.isArray(s.stg) ? [...new Set(s.stg.filter((v) => Number.isInteger(v) && v >= 1 && v <= 6))] : []; st.sib = s.sib ? 1 : 0; st.n = I(s.n, 0, 1e5);
      field(); chart();
    },
  };
};

/* ======================= forecast — синоптик зураг, экстраполяц, ансамбль, мэдээг бодит үр дүнтэй тулгах ======================= */
const FRC = [[0, 0], [-120, -280], [-300, -620]], FRW = [[0, 0], [280, -110], [560, -170]], FBB = [80, 36, 130, 57];
const kmLL = (x, y) => [105 + x / (111.32 * Math.cos(47 * D2R)), 47 + y / 110.6];
// seed → 3 систем (нам — хүйтэн/дулаан фронттой, өндөр, говийн сул нам) + «бодит» ба 12 гишүүний хазайлт (du, dv км/цаг, dA гПа/24 ц)
function fcGen(seed) {
  const R = KIT.rng(hash(seed, 21)), L1 = llKm(87 + 4 * R(), 51.5 + 3 * R()), H1 = llKm(79 + 3 * R(), 45.5 + 4 * R()), L2 = llKm(107 + 6 * R(), 41.5 + 2 * R());
  const S = [{ k: 0, x: L1[0], y: L1[1], A: -(10 + 7 * R()), s: 520, u: 36 + 12 * R(), v: -5 - 7 * R(), dA: -4 + 5 * R(), fr: 1 },
    { k: 1, x: H1[0], y: H1[1], A: 12 + 9 * R(), s: 760, u: 28 + 10 * R(), v: -2 - 4 * R(), dA: -2 + 4 * R(), fr: 0 },
    { k: 0, x: L2[0], y: L2[1], A: -(3 + 3 * R()), s: 430, u: 18 + 12 * R(), v: 3 * R(), dA: -1 + 2 * R(), fr: 0 }];
  const pert = (r) => S.map(() => [r.g() * 7, r.g() * 6, r.g() * 3]);
  return { S, tru: pert(KIT.rng(hash(seed, 77))), ens: Array.from({ length: 12 }, (_, m) => pert(KIT.rng(hash(seed, 100 + m)))) };
}
const fcAt = (F, pr, t) => F.S.map((q, i) => { const d = pr ? pr[i] : [0, 0, 0]; return { k: q.k, x: q.x + (q.u + d[0]) * t, y: q.y + (q.v + d[1]) * t, A: q.A + (q.dA + d[2]) * t / 24, s: q.s,
  fr: q.fr }; });
// ойрын хэрчим хүртэлх зай ба тал (+ — урд, дулаан сектор)
function segSD(x, y, pts) { let bd = 1e9, sd = 0; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay,
  t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
  const d = Math.hypot(x - ax - t * dx, y - ay - t * dy); if (d < bd) { bd = d; sd = Math.sign(dx * (y - ay) - dy * (x - ax)) || 1; } } return [bd, sd]; }
const fronts = (SS) => SS.filter((q) => q.fr).map((q) => [FRC.map(([a, b]) => [q.x + a, q.y + b]), FRW.map(([a, b]) => [q.x + a, q.y + b])]);
const fcP = (SS, x, y) => { let p = 1013; for (const q of SS) p += q.A * Math.exp(-((x - q.x) ** 2 + (y - q.y) ** 2) / (2 * q.s * q.s)); return p; };
function wxF(SS, x, y, Tc, m) {
  const p = fcP(SS, x, y), h = 30, dpx = (fcP(SS, x + h, y) - fcP(SS, x - h, y)) * 100 / (2 * h * 1000), dpy = (fcP(SS, x, y + h) - fcP(SS, x, y - h)) * 100 / (2 * h * 1000),
    f = 2 * OM * Math.sin(47 * D2R);
  const ug = -dpy / (RHO * f), vg = dpx / (RHO * f), a = 25 * D2R, u = 0.6 * (ug * Math.cos(a) - vg * Math.sin(a)), v = 0.6 * (ug * Math.sin(a) + vg * Math.cos(a));
  let pi = 0, hi = 0; for (const q of SS) { const e = Math.exp(-((x - q.x) ** 2 + (y - q.y) ** 2) / (2 * (0.75 * q.s) ** 2)); if (q.A < 0) pi += (-q.A / 14) * e; else hi += q.A / 15 * e; }
  let dC = 1e9, sC = 1, dW = 1e9; for (const [C, Wf] of fronts(SS)) { const [d, s] = segSD(x, y, C); if (d < dC) { dC = d; sC = s; } dW = Math.min(dW, segSD(x, y, Wf)[0]); }
  pi += 0.9 * Math.exp(-((dC / 110) ** 2)) + 0.7 * Math.exp(-((dW / 180) ** 2));
  const rain = pi >= 0.45, summer = m >= 4 && m <= 8, beh = dC < 700 ? sig(-sC * dC / 100) : 0;
  const T = Tc + clamp(0.5 * v, -6, 6) - 6 * beh + (rain ? (summer ? -2.5 : 1.5) : hi > 0.5 ? (summer ? 1.5 : -3) : 0);
  return { p, u, v, ff: Math.min(25, Math.hypot(u, v)), dd: wdir(u, v), pi, rain, T };
}
const LEADS = [24, 48, 72];
M.forecast = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), fc: [], rev: 0, ens: 0 }, Dd = D(), STS = Dd.MN.stations, TCL = new Map();
  let F = fcGen(st.seed), dirty = true; const gB = KIT.gate(4), MON = { 0: "1-р сар", 3: "4-р сар", 6: "7-р сар", 9: "10-р сар" };
  const city = () => STS[+P.city] || STS[0], cXY = () => llKm(city().at[0], city().at[1]);
  const tcl = (ci, m) => { const k = ci + "|" + m; if (!TCL.has(k)) { const s = STS[ci] || STS[0]; TCL.set(k, Number.isFinite(s.t?.[m]) ? s.t[m] : Dd.MN.climate(s.at[0], s.at[1], m).t);
    } return TCL.get(k); };
  const wxC = (pr, t, ci = +P.city) => { const s = STS[ci] || STS[0], [x, y] = llKm(s.at[0], s.at[1]); return wxF(fcAt(F, pr, t), x, y, tcl(ci, +P.mon), +P.mon); };
  const ensAt = (t) => { const T0 = [], R0 = []; for (const pr of F.ens) { const w = wxC(pr, t); T0.push(w.T); R0.push(w.rain ? 1 : 0); } const m = T0.reduce((a, b) => a + b, 0) / T0.length;
    return { m, sd: Math.sqrt(T0.reduce((a, b) => a + (b - m) ** 2, 0) / T0.length), pr: R0.reduce((a, b) => a + b, 0) / R0.length }; };
  const vstate = () => fcAt(F, P.view === "tru" && st.rev ? F.tru : null, +P.tt);
  /* ---- 3D: Монголын рельеф + синоптик overlay ---- */
  const dem = Dd.MN.dem(SM || G.low ? 96 : 128), ds = GK.gstats(dem), bb = dem.bbox, SZ = SM ? 9.4 : 10.4;
  const Tr = G.terrain(dem, { size: SZ, hx: 40, at: [SM ? -2.6 : -3.0, 0, 0.3], base: true, lift: 0.2, color: "elev", tag: "Монголын рельеф — синоптик зураг (изобар, фронт, хур тунадас)" });
  const OW = 640, OH = Math.round(OW * (dem.h - 1) / (dem.w - 1)), ocv = document.createElement("canvas"); ocv.width = OW; ocv.height = OH; const oc = ocv.getContext("2d");
  const base = document.createElement("canvas"); base.width = OW; base.height = OH; { const bc = base.getContext("2d"), im = bc.createImageData(OW, OH), L0 = GK.lut("elev");
    for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) { const z = GK.bil(dem, x / (OW - 1) * (dem.w - 1), y / (OH - 1) * (dem.h - 1)), o = (y * OW + x) * 4,
      q = Math.round(clamp((z - ds.min) / (ds.max - ds.min), 0, 1) * 200) * 3;
      im.data[o] = L0[q]; im.data[o + 1] = L0[q + 1]; im.data[o + 2] = L0[q + 2]; im.data[o + 3] = 255; } bc.putImageData(im, 0, 0); }
  const oLL = (lo, la) => [(lo - bb[0]) / (bb[2] - bb[0]) * OW, (bb[3] - la) / (bb[3] - bb[1]) * OH];
  const mkC = Tr.mark(0, 0, "#f43f5e", 1.2), lC = K.label("", [0, 0, 0], { cls: "hot" }), cl = G.cloud(10, { spread: 3, y: 2 });
  function gridP(SS, bbx, gw, gh) { const g = GK.grid(gw, gh, 0, 1), rn = new Uint8Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const lo = bbx[0] + i / (gw - 1) * (bbx[2] - bbx[0]), la = bbx[3] - j / (gh - 1) * (bbx[3] - bbx[1]), [x, y] = llKm(lo, la),
      k = j * gw + i;
      g.a[k] = fcP(SS, x, y); const w = wxF(SS, x, y, 0, +P.mon); rn[k] = w.rain ? 1 : 0; } return { g, rn }; }
  function paintOv() {
    const SS = vstate(), { g, rn } = gridP(SS, bb, 33, 12); oc.drawImage(base, 0, 0);
    oc.fillStyle = "rgba(34,197,94,.42)"; for (let j = 0; j < 12; j++) for (let i = 0; i < 33; i++) if (rn[j * 33 + i]) oc.fillRect((i - 0.5) / 32 * OW, (j - 0.5) / 11 * OH, OW / 32 + 1, OH / 11 + 1);
    const lv = []; for (let v = 972; v <= 1052; v += 4) lv.push(v);
    for (const L0 of GK.contours(g, lv)) for (const ln of L0.lines) { oc.strokeStyle = "rgba(15,23,42,.85)"; oc.lineWidth = 2; oc.beginPath(); ln.forEach(([i, j], n) => { const x = i / 32 * OW,
      y = j / 11 * OH; if (n) oc.lineTo(x, y); else oc.moveTo(x, y); }); oc.stroke();
      if (ln.length > 6) { const [i, j] = ln[ln.length >> 1]; tx(oc, String(L0.level), i / 32 * OW, j / 11 * OH, { s: 13, w: 800, a: "center", b: "middle", halo: "rgba(255,255,255,.85)" }); } }
    for (const [C, Wf] of fronts(SS)) { fsym(oc, C.map(([x, y]) => oLL(...kmLL(x, y))), "cold", 9); fsym(oc, Wf.map(([x, y]) => oLL(...kmLL(x, y))), "warm", 9); }
    for (const q of SS) { const [a, b] = oLL(...kmLL(q.x, q.y)); if (a > 0 && b > 0 && a < OW && b < OH) tx(oc, q.k ? "Ө" : "Н", a, b, { s: 30, w: 800, c: q.k ? "#1d4ed8" : "#dc2626", a: "center",
      b: "middle", halo: "#fff" }); }
    STS.forEach((s, i) => { const [a, b] = oLL(s.at[0], s.at[1]); oc.fillStyle = i === +P.city ? "#f43f5e" : "#0f172a"; oc.beginPath(); oc.arc(a, b, i === +P.city ? 6 : 3.5, 0, TAU); oc.fill(); });
    Tr.overlay(ocv);
    let n = 0; for (let j = 1; j < 12 && n < 10; j += 2) for (let i = 1; i < 33 && n < 10; i += 3) if (rn[j * 33 + i]) { const lo = bb[0] + i / 32 * (bb[2] - bb[0]),
      la = bb[3] - j / 11 * (bb[3] - bb[1]), ij = Dd.gridIJ(dem, lo, la);
      if (Number.isFinite(dem.a[Math.round(ij[1]) * dem.w + Math.round(ij[0])])) { const v = Tr.c2w(ij[0], ij[1], 0.9); cl.set(n++, v.x, v.y, v.z, 0.4); } }
    for (; n < 10; n++) cl.hide(n);
    const ij = Dd.gridIJ(dem, city().at[0], city().at[1]); Tr.place(mkC, ij[0], ij[1]); const v = Tr.c2w(ij[0], ij[1], 0.7), w = wxC(null, +P.tt); lC.at([v.x, v.y, v.z]);
    lC.set(`${city().name}: ${nf(w.T, 0)} °C${w.rain ? " · хур" : ""} (T+${P.tt})`);
  }
  const bd = G.board(1024, 640, { w: SM ? 5.4 : 6.2, at: [SM ? 4.6 : 4.85, 0.1, -0.7], tilt: -0.1, title: "Синоптик зураг" });
  function drawBoard() {
    const c = bd.ctx, W = 1024, H = 640, SS = vstate(), t = +P.tt, vw = P.view === "tru" && st.rev ? "бодит" : P.view === "ens" ? "ансамбль" : "загвар (экстраполяц)"; bgc(c, W, H);
    tx(c, `Синоптик зураг — T+${t} цаг (${vw}) · ${MON[+P.mon]}`, 14, 24, { s: 23, w: 800, c: "#1e3a8a", max: W - 28 });
    const Mp = GK.map2d(c, { x: 12, y: 40, w: 1000, h: 420, bbox: FBB }); Mp.bg("#dbeafe"); for (const p of landP()) Mp.poly(p, "#f1f5e9", "rgba(15,23,42,.4)", 1);
    Mp.poly(Dd.MN.outline, "#dcfce7", "#15803d", 2.2); const { g, rn } = gridP(SS, FBB, 51, 22);
    for (let j = 0; j < 22; j++) for (let i = 0; i < 51; i++) if (rn[j * 51 + i]) { const lo = FBB[0] + i, la = FBB[3] - j, a = Mp.xy(lo - 0.5, la + 0.5), b = Mp.xy(lo + 0.5, la - 0.5);
      if (a && b) { c.fillStyle = "rgba(34,197,94,.35)"; c.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); } }
    const lv = []; for (let v = 972; v <= 1052; v += 4) lv.push(v);
    for (const L0 of GK.contours(g, lv)) for (const ln of L0.lines) { const pts = ln.map(([i, j]) => [FBB[0] + i, FBB[3] - j]); Mp.line(pts, "#1e293b", L0.level % 8 === 0 ? 2.2 : 1.3);
      if (ln.length > 10) Mp.text(pts[pts.length >> 1], String(L0.level), { size: 13, w: 800, color: "#0f172a", halo: "#ffffffcc" }); }
    for (const [C, Wf] of fronts(SS)) { fsym(c, C.map(([x, y]) => Mp.xy(...kmLL(x, y))).filter(Boolean), "cold", 10); fsym(c, Wf.map(([x, y]) => Mp.xy(...kmLL(x, y))).filter(Boolean), "warm", 10); }
    if (P.view === "ens") F.ens.forEach((pr) => fcAt(F, pr, t).forEach((q) => { if (!q.k) Mp.pt(kmLL(q.x, q.y), 4, "rgba(220,38,38,.55)", null); }));
    for (const q of SS) Mp.text(kmLL(q.x, q.y), q.k ? "Ө" : "Н", { size: 30, w: 800, color: q.k ? "#1d4ed8" : "#dc2626", halo: "#ffffff" });
    STS.forEach((s, i) => { Mp.pt(s.at, i === +P.city ? 7 : 4, i === +P.city ? "#f43f5e" : "#0f172a", "#ffffff"); if (i === +P.city || !SM) Mp.text([s.at[0], s.at[1] - 0.7], s.name,
      { size: i === +P.city ? 15 : 11, w: 700, color: "#0f172a", halo: "#ffffffcc" }); });
    Mp.frame("#475569", 1.5);
    tx(c, "Мэдээ (хот, хугацаа: T / хур / салхи)", 14, 486, { s: 17, w: 800, c: "#334155" });
    if (!st.fc.length) tx(c, "Одоохондоо алга — хот, хугацаа сонгож «Мэдээ бүртгэх».", 14, 514, { s: 16, c: "#64748b" });
    st.fc.slice(-6).forEach((f, q) => { const tr = st.rev ? wxC(F.tru, f[1], f[0]) : null, sc0 = tr ? fcPts(f, tr) : null, x = 14 + (q % 2) * 505, y = 514 + Math.floor(q / 2) * 28;
      tx(c, `${(STS[f[0]] || STS[0]).name} +${f[1]} ц: ${f[2]} °C / ${f[3] ? "хур" : "хургүй"} / ${f[4]} м/с` + (tr ? ` → ${nf(tr.T, 0)} °C / ${tr.rain ? "хур" : "хургүй"} / ${nf(tr.ff,
        0)} м/с · ${sc0}/5` : ""),
        x, y, { s: 15, w: tr ? 700 : 600, c: tr ? (sc0 >= 4 ? "#166534" : sc0 >= 2 ? "#a16207" : "#b91c1c") : "#0f172a", max: 495 }); });
    tx(c, "Н — нам, Ө — өндөр даралт; ногоон — хур тунадас; изобар 4 гПа. Загвар — сургалтын утга.", 14, 618, { s: 14, c: "#64748b", max: 996 }); bd.dirty();
  }
  const fcPts = (f, tr) => { const e = Math.abs(f[2] - tr.T); return (e <= 2 ? 2 : e <= 4 ? 1 : 0) + ((f[3] ? 1 : 0) === (tr.rain ? 1 : 0) ? 2 : 0) + (Math.abs(f[4] - tr.ff) <= 3 ? 1 : 0); };
  function chart() {
    const D0 = [], Mn = [], Hi = [], Lo = [], Tu = []; for (let t = 0; t <= 72; t += 3) { const d = wxC(null, t), e = ensAt(t); D0.push([t, r1(d.T)]); Mn.push([t, r1(e.m)]); Hi.push([t,
      r1(e.m + e.sd)]); Lo.push([t, r1(e.m - e.sd)]);
      if (st.rev) Tu.push([t, r1(wxC(F.tru, t).T)]); }
    X.plotSet(0, D0); X.plotSet(1, Mn); X.plotSet(2, Hi); X.plotSet(3, Lo); X.plotSet(4, Tu);
  }
  function refresh() { paintOv(); chart(); dirty = true; }
  function score() {
    const ld = new Set(st.fc.map((f) => f[1])), c1 = LEADS.every((l) => ld.has(l)), c2 = !!st.ens, pts = st.rev ? st.fc.map((f) => fcPts(f, wxC(F.tru, f[1], f[0]))) : [];
    const avg = pts.length ? pts.reduce((a, b) => a + b, 0) / pts.length : 0, s3 = Math.round(avg / 5 * 50), c4 = st.rev && st.fc.length >= 4;
    const eL = LEADS.map((l) => { const L0 = st.fc.filter((f) => f[1] === l); return L0.length && st.rev ? L0.reduce((a, f) => a + Math.abs(f[2] - wxC(F.tru, l, f[0]).T), 0) / L0.length : NaN; });
    const sc = (c1 ? 20 : 0) + (c2 ? 10 : 0) + s3 + (c4 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 24, 48, 72 цагийн мэдээ бүгдийг гаргасан (20)<br>${ok(c2)} Ансамблийн тархалтыг үзсэн (10)<br>` +
      `${ok(avg >= 3)} Мэдээний оноо: дунджаар ${nf(avg, 1)}/5 → ${s3}/50 (T ±2 °C — 2, хур — 2, салхи ±3 м/с — 1)<br>${ok(c4)} Бодит үр дүнтэй ≥ 4 мэдээг тулгасан (20)<br>` +
      `T-ийн дундаж алдаа: +24 ц ${nf(eL[0], 1)}, +48 ц ${nf(eL[1], 1)}, +72 ц ${nf(eL[2],
        1)} °C — хугацаа уртсах тусам алдаа өсдөг (эмх замбараагүй байдал); ансамблийн тархалт тодорхойгүй байдлыг илэрхийлнэ.`);
    X.step(5);
  }
  return {
    title: "Цаг агаарын урьдчилсан мэдээ: синоптик зураг, ансамбль, тулгалт",
    goal: "<b>Синоптик зураг</b>-аас даралтын систем, фронтын байрлал, хөдөлгөөнийг уншиж <b>экстраполяц</b> (энгийн тоон загвар) ба <b>ансамбль</b>-аар хот сонгон <b>24–72 цагийн</b> " +
      "температур, хур тунадас, салхины мэдээ гаргах; seed-ийн «бодит» үр дүнтэй тулгаж оноо авч, мэдээний алдаа хугацаагаар өсөхийг ойлгох.",
    kit: ["Монголын рельеф ба синоптик давхарга (3D)", "Синоптик зураг (изобар, фронт, хур)", "Экстраполяцын загвар", "12 гишүүнтэй ансамбль", "Хотын T-ийн цуваа (загвар, ансамбль, бодит)"],
    theory: "<b>Синоптик арга:</b> нам даралт (Н) — үүл, хур, салхи; өндөр (Ө) — цэлмэг, өвөл хүйтэн; хүйтэн фронтын ард T буурч салхи баруун хойш эргэнэ. Сэрүүн бүсэд системүүд баруунаас зүүн тийш " +
      "өдөрт 500–1 200 км шилжинэ. <b>Экстраполяц</b> — систем одоогийн хурд, гүнзгийрэлтээ хадгална гэж тооцох. <b>Ансамбль</b> — анхны нөхцөлийг бага зэрэг өөрчилсөн олон гүйлт: " +
      "дундаж нь ихэвчлэн нэг гүйлтээс оновчтой, тархалт (σ) нь тодорхойгүй байдал, хур тунадасны магадлал = хур өгсөн гишүүдийн хувь.<br>" +
      "Агаар мандал эмх замбараагүй систем (Лоренц) тул алдаа хугацаагаар өснө. Энд «бодит» хувилбар — seed-ээр өөрчлөгдсөн хөдөлгөөн; бүх утга <b>сургалтын</b>.",
    safety: "Энэ загвар бодит урьдчилсан мэдээ биш. Аян зам, мал аж ахуй, хээрийн ажилд ЦУОШГ-ын албан ёсны мэдээ, анхааруулгыг ашиглана.",
    steps: ["Синоптик зургаас Н, Ө системүүд, фронт, хур тунадасны бүсийг тодорхойлно.", "Зургийн хугацааг T+0 → T+72 болгож системийн шилжилтийг (экстраполяц) ажиглана.",
      "«Ансамбль» харагдацаар төвүүдийн тархалт, хотын T-ийн σ, хурын магадлалыг уншина.", "Хот, хугацаа (24/48/72) сонгож T, хур, салхиа тохируулаад «Мэдээ бүртгэх».",
      "«Бодит үр дүнтэй тулгах» — оноо, алдааг харна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "city", n: "Хот (станц)", opts: STS.map((s, i) => [i, s.name]), v: 0 },
      { k: "mon", n: "Сар", opts: [[0, "1-р сар"], [3, "4-р сар"], [6, "7-р сар"], [9, "10-р сар"]], v: 3 },
      { k: "view", n: "Зураг", opts: [["det", "Загвар (экстраполяц)"], ["ens", "Ансамбль (12 гишүүн)"], ["tru", "Бодит (тулгасны дараа)"]], v: "det" },
      { k: "tt", n: "Зургийн хугацаа T+", u: "цаг", min: 0, max: 72, step: 3, v: 0 },
      { k: "lead", n: "Мэдээний хугацаа", opts: [[24, "+24 цаг"], [48, "+48 цаг"], [72, "+72 цаг"]], v: 24 },
      { k: "fT", n: "Мэдээ: температур", u: "°C", min: -40, max: 40, step: 1, v: 0 },
      { k: "fP", n: "Мэдээ: хур тунадас орно", bool: true, v: false },
      { k: "fW", n: "Мэдээ: салхины хурд", u: "м/с", min: 0, max: 25, step: 1, v: 5 },
    ],
    actions: [{ k: "send", n: "Мэдээ бүртгэх", icon: "rec", pri: true }, { k: "rev", n: "Бодит үр дүнтэй тулгах", icon: "eye" }, { k: "new", n: "Шинэ нөхцөл", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, цаг", y: "T, °C", type: "line", series: [{ n: "Загвар", c: "#2563eb" }, { n: "Ансамблийн дундаж", c: "#7c3aed" }, { n: "Дундаж + σ", c: "#c4b5fd" },
      { n: "Дундаж − σ", c: "#c4b5fd" }, { n: "Бодит", c: "#dc2626" }] },
    cols: ["Хот", "Хугацаа", "Мэдээ: T", "Хур", "Салхи", "Загвар T", "Ансамбль", "Хурын магадлал"],
    view: K.view({ w: SM ? 15 : 16.4, h: 5.4, target: [SM ? -0.1 : 0, 1.7, 0], dir: [0, 0.45, 1] }),
    reset() { st.seed = seed0(); st.fc = []; st.rev = 0; st.ens = 0; F = fcGen(st.seed); X.clearRows(); X.result(null); if (P.view === "tru") X.setParam("view", "det"); refresh(); X.step(0); },
    onParam(k) {
      if (k === "view") { if (P.view === "tru" && !st.rev) X.note("«Бодит» зураг тулгасны дараа нээгдэнэ — одоохондоо загварыг харуулж байна", true); if (P.view === "ens") { st.ens = 1; X.step(2);
        } refresh(); }
      else if (k === "tt") { refresh(); X.step(1); }
      else if (k === "city" || k === "mon") { TCL.clear(); refresh(); }
      else if (k === "lead") { X.setParam("tt", +P.lead); refresh(); X.step(3); }
      else dirty = true;
    },
    onAction(k) {
      if (k === "send") { if (st.rev) { X.note("Энэ нөхцөлийн бодит үр дүн нээгдсэн — «Шинэ нөхцөл»-өөр дахин эхэлнэ үү", true); return; }
        const f = [+P.city, +P.lead, Math.round(+P.fT), P.fP ? 1 : 0, Math.round(+P.fW)]; st.fc = st.fc.filter((q) => !(q[0] === f[0] && q[1] === f[1])).concat([f]).slice(-12);
        const d = wxC(null, f[1]), e = ensAt(f[1]); X.row([city().name, `+${f[1]} ц`, `${f[2]} °C`, f[3] ? "тийм" : "үгүй", `${f[4]} м/с`, `${nf(d.T, 1)} °C`, `${nf(e.m, 1)} ± ${nf(e.sd, 1)} °C`,
          `${nf(e.pr * 100, 0)} %`]);
        X.note(`Мэдээ бүртгэв: ${city().name}, +${f[1]} цаг`); X.step(3); dirty = true; }
      else if (k === "rev") { if (!st.fc.length) { X.note("Эхлээд дор хаяж нэг мэдээ бүртгэнэ үү", true); return; } st.rev = 1; X.setParam("view", "tru");
        const pts = st.fc.map((f) => fcPts(f, wxC(F.tru, f[1], f[0]))); X.note(`Тулгалт: дунджаар ${nf(pts.reduce((a, b) => a + b, 0) / pts.length, 1)}/5 оноо`); refresh(); X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.fc = []; st.rev = 0; st.ens = 0; F = fcGen(st.seed); if (P.view === "tru") X.setParam("view", "det"); refresh();
        X.note("Шинэ синоптик нөхцөл (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (dirty && gB(dt)) { dirty = false; drawBoard(); } },
    read: () => { const L0 = +P.lead, d = wxC(null, L0), e = ensAt(L0);
      return [["Хот", city().name], ["Мэдээний хугацаа", `+${L0} цаг`], ["Даралт (загвар)", nf(d.p, 1), "гПа"], ["T (загвар)", nf(d.T, 1), "°C"], ["T (ансамбль)", `${nf(e.m, 1)} ± ${nf(e.sd, 1)}`,
        "°C"],
        ["Хур тунадасны магадлал", nf(e.pr * 100, 0), "%"], ["Салхи (загвар)", `${dirN(d.dd)} ${nf(d.ff, 0)} м/с`], ["Бүртгэсэн мэдээ", String(st.fc.length)], ["Тулгалт",
          st.rev ? "хийсэн" : "хийгээгүй"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, fc: st.fc, rev: st.rev, ens: st.ens }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; const I = (v, a, b) => Math.round(num(v, a, b, a));
      st.fc = arrN(s.fc, 12, (f) => f.length >= 5 ? [I(f[0], 0, STS.length - 1), oneOf(f[1], LEADS, 24), I(f[2], -40, 40), f[3] ? 1 : 0, I(f[4], 0, 25)] : null);
      st.rev = s.rev ? 1 : 0; st.ens = s.ens ? 1 : 0; F = fcGen(st.seed); TCL.clear(); refresh();
    },
  };
};

/* ======================= ocean — далайн урсгал ба эргийн уур амьсгал, Эль-Ниньо/Ла-Нинья, муссон ======================= */
const OPAIR = [
  ["Их Британи (Глазго) ↔ Лабрадор", [-4.3, 55.9], [-61, 56], "Хойд Атлантын урсгал", "Лабрадорын урсгал", 1],
  ["Перу (Лима) ↔ Бразил (Салвадор)", [-77, -12], [-38.5, -13], "Перугийн урсгал", "Бразилын урсгал", 0],
  ["Намиби (Уолфиш-Бей) ↔ Мозамбик", [14.5, -23], [35.5, -23.9], "Бенгелийн урсгал", "Агульясын урсгалын эх", 0],
  ["Калифорни (Сан-Франциско) ↔ Виржиниа", [-122.4, 37.8], [-76, 37], "Калифорнийн урсгал", "Гольфстрим", 0],
  ["Норвеги (Берген) ↔ Магадан", [5.3, 60.4], [150.8, 59.6], "Хойд Атлантын урсгал", "Оясио, Охотын тэнгис", 1],
];
// Номхон далайн экваторын бүдүүвч загвар (сургалтын): L — уртраг 120…280 °E, o — ONI (Niño 3.4 аномали)
function enso(o, L) {
  const u = (L - 120) / 160, sn = 29.6 - 5.6 * u ** 1.6, an = o * (Math.exp(-(((L - 225) / 45) ** 2)) + 0.3 * u) - 0.25 * o * Math.exp(-(((L - 140) / 20) ** 2));
  return { sst: sn + an, sn, an, d20: clamp(105 + (55 - 115 * u) * (1 - 0.4 * o), 15, 260), dn: 105 + 55 - 115 * u };
}
// үл мэдэгдэх 3 жил: ангиуд холилдоно (seed)
const genYrs = (seed) => { const R = KIT.rng(hash(seed, 41)), pool = R.shuffle([-1.9, -1.2, -0.7, 0.1, 0.8, 1.5, 2.2]); return pool.slice(0, 3).map((v) => r1(v + (R() - 0.5) * 0.2)); };
const oniCls = (o) => (o >= 0.5 ? 2 : o <= -0.5 ? 0 : 1), ENSN = ["Ла-Нинья", "Хэвийн (саармаг)", "Эль-Ниньо"];
const OCC = new Map();
M.ocean = (X, K, B, G) => {
  const P = X.p, SM = K.small, Dd = D(), st = { seed: seed0(), yrs: [0, 0, 0], cp: [], bu: [], cl: [null, null, null], mo: 0, ex: [], n: 0, last: -1 };
  let dirty = true, rot = 0; const gB = KIT.gate(4), MUM = Dd.STN.find((s) => s.name === "Мумбай");
  const yrI = () => ["A", "B", "C"].indexOf(P.yr), oni = () => (yrI() >= 0 ? st.yrs[yrI()] : +P.oni);
  /* ---- бөмбөрцөг: агаарын T (далай дээр ≈ SST), далайн урсгал, муссоны салхи ---- */
  const GX = SM ? -5.0 : -5.5, GY = 2.45, GR = SM ? 1.75 : 1.85; gStand(X, K, GX, GY, 0, GR);
  const tRas = (m) => { if (!OCC.has(m)) OCC.set(m, Dd.climRaster(m, 180, 90).t); return OCC.get(m); };
  const GL = G.globe({ r: GR, at: [GX, GY, 0], tilt: 0, paint: (c, W, H) => {
    const m = +P.m, cv = GK.rasterize(tRas(m), "temp", { min: -30, max: 32, slot: "gwea-oc" }), s = W / 2048; c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, W, H);
    eqLand(c, W, H, "rgba(214,200,160,.88)", "rgba(15,23,42,.6)", 1.6 * s);
    for (const cu of Dd.W.currents) { const col = cu.warm ? "#dc2626" : "#1d4ed8"; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 7 * s; c.beginPath();
      cu.line.forEach(([a, b], i) => (i ? c.lineTo(EX(a, W), EY(b, H)) : c.moveTo(EX(a, W), EY(b, H)))); c.stroke();
      const n = cu.line.length, [a1, b1] = cu.line[n - 1], [a0, b0] = cu.line[n - 2], x1 = EX(a1, W), y1 = EY(b1, H), an = Math.atan2(y1 - EY(b0, H), x1 - EX(a0, W));
      c.beginPath(); c.moveTo(x1 + Math.cos(an) * 16 * s, y1 + Math.sin(an) * 16 * s); c.lineTo(x1 + Math.cos(an + 2.4) * 22 * s, y1 + Math.sin(an + 2.4) * 22 * s);
        c.lineTo(x1 + Math.cos(an - 2.4) * 22 * s, y1 + Math.sin(an - 2.4) * 22 * s); c.fill(); }
    const mon = [[64, 12], [70, 17], [86, 14], [90, 19]]; c.strokeStyle = c.fillStyle = "#f8fafc"; c.lineWidth = 8 * s;
    for (const [a, b] of mon) { const d = m === 6 ? [6, 5] : [-6, -5], x0 = EX(a, W), y0 = EY(b, H), x1 = EX(a + d[0], W), y1 = EY(b + d[1], H), an = Math.atan2(y1 - y0, x1 - x0);
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.beginPath(); c.moveTo(x1 + Math.cos(an) * 18 * s, y1 + Math.sin(an) * 18 * s); c.lineTo(x1 + Math.cos(an + 2.5) * 20 * s,
        y1 + Math.sin(an + 2.5) * 20 * s);
      c.lineTo(x1 + Math.cos(an - 2.5) * 20 * s, y1 + Math.sin(an - 2.5) * 20 * s); c.fill(); }
  }, tag: "Бөмбөрцөг — агаарын T (далай дээр ≈ гадаргын T), улаан — дулаан, хөх — хүйтэн урсгал, цагаан сум — муссон" });
  GL.g.rotation.x = 0.15;
  const mA = GL.marker(0, 0, "#f97316", GR * 0.05), mB = GL.marker(0, 0, "#22d3ee", GR * 0.05);
  /* ---- Номхон далайн экваторын 3D зүсэлт (120° з.у. … 80° б.у.) ---- */
  const BX0 = SM ? -2.9 : -3.3, BW = SM ? 5.3 : 5.6, BD = 2.0, YB = 0.12, YS = 1.25, ZF = BD / 2, lx = (L) => BX0 + (L - 120) / 160 * BW, ym = (d) => YS - d / 300 * (YS - YB);
  X.add(K.sculpt(`gwea-pac|${BW}`, (s) => s.box(BW, YS - YB, BD, 0, 0, 0, "#0c2a5a").box(0.6, 0.35, BD + 0.2, -BW / 2 - 0.3, YS - YB - 0.05, 0, "#65a30d").box(0.55, 0.3, BD + 0.2, BW / 2 + 0.28,
    YS - YB - 0.05, 0, "#a16207")
    .cone(0.28, 0.9, BW / 2 + 0.3, YS - YB + 0.2, 0, "#78716c", { seg: 7 }).cone(0.12, 0.25, (210 - 120) / 160 * BW - BW / 2, YS - YB, 0.3, "#4d7c0f", { seg: 8 })), BX0 + BW / 2, YB, 0);
  const mkFace = (w, h, cw, ch) => { const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), K.own("#ffffff", { r: 0.6, map: t })); X.g.add(m); return { m, cv, c: cv.getContext("2d"), t }; };
  const fFront = mkFace(BW, YS - YB, 512, 160), fTop = mkFace(BW, BD, 512, 180); fFront.m.position.set(BX0 + BW / 2, (YS + YB) / 2, ZF + 0.004); fTop.m.rotation.x = -Math.PI / 2;
    fTop.m.position.set(BX0 + BW / 2, YS + 0.004, 0);
  fFront.m.userData.zoom = fFront.cv; X.tag(fFront.m, "Босоо зүсэлт: далайн температур, термоклин (20 °C изотерм — хар шугам)"); X.tag(fTop.m,
    "Далайн гадаргын температур (SST), тасархай — Niño 3.4 муж");
  const lW = K.label("Индонез", [BX0 - 0.3, YS + 0.35, 0.9], { wide: true }), lE = K.label("Перу", [BX0 + BW + 0.3, YS + 0.6, 0.9], { wide: true });
  const buoy = new T.Group(); buoy.add(K.sculpt("gwea-buoy", (s) => s.cyl(0.11, 0.13, 0.12, 0, -0.04, 0, "#facc15").cyl(0.012, 0.012, 0.45, 0, 0.08, 0, "#334155", { m: 0.6 }).box(0.1, 0.06, 0.06, 0,
    0.5, 0, "#e2e8f0")
    .sph(0.025, 0, 0.56, 0, "#ef4444", { e: 1 }))); X.g.add(buoy); X.tag(buoy, "Хөвүүр (TAO төрлийн) — SST, термоклины гүн, салхи хэмжинэ");
  const lBu = K.label("", [0, 0, 0], { cls: "hot" }), NW = G.low ? 160 : 300, WP = G.parts(NW, { size: G.low ? 0.075 : 0.06, color: "#e0f2fe" }), wth = new Float32Array(NW), RV = rx(2024);
  for (let i = 0; i < NW; i++) wth[i] = RV() * TAU;
  const ccl = G.cloud(5, { spread: 1, y: 2 }), NRn = G.low ? 60 : 120, RP = G.parts(NRn, { size: 0.045, color: "#60a5fa" }), rr = new Float32Array(NRn * 3);
  for (let i = 0; i < NRn; i++) { rr[i * 3] = RV() - 0.5; rr[i * 3 + 1] = RV(); rr[i * 3 + 2] = (RV() - 0.5) * 1.4; }
  const arrs = [0, 1, 2].map(() => G.arrow([0, 0, 0], [0.1, 0, 0], "#f8fafc", 0.035));
  let EN = null;
  function faces() {
    const o = oni(), hid = yrI() >= 0, c = fFront.c, W = 512, H = 160, im = c.createImageData(W, H);
    for (let x = 0; x < W; x++) { const L = 120 + (x + 0.5) / W * 160, e = enso(o, L);
      for (let y = 0; y < H; y++) { const d = (y + 0.5) / H * 300, t = d < e.d20 - 25 ? e.sst - d * 0.01 : d < e.d20 + 60 ? lerp(e.sst - 0.3, 14, clamp((d - (e.d20 - 25)) / 85, 0, 1)) : lerp(14, 9,
        (d - e.d20 - 60) / 300);
        const col = GK.cmap("temp", clamp((t - 5) / 27, 0, 1)), q = (y * W + x) * 4; im.data[q] = col[0]; im.data[q + 1] = col[1]; im.data[q + 2] = col[2]; im.data[q + 3] = 255; } }
    c.putImageData(im, 0, 0); c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= W; x += 8) { const y = enso(o, 120 + x / W * 160).d20 / 300 * H; if (x) c.lineTo(x, y);
      else c.moveTo(x, y); } c.stroke();
    c.setLineDash([6, 5]); c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= W; x += 8) { const y = enso(0, 120 + x / W * 160).dn / 300 * H;
      if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); c.setLineDash([]);
    tx(c, "0 м", 4, 10, { s: 12, w: 700, c: "#fff" }); tx(c, "300 м", 4, H - 8, { s: 12, w: 700, c: "#fff" }); tx(c, "— термоклин (20 °C) · тасархай — хэвийн", W - 6, H - 8, { s: 12, w: 700,
      c: "#fff", a: "right" }); fFront.t.needsUpdate = true;
    const ct = fTop.c, tw = 512, th = 180, it = ct.createImageData(tw, th);
    for (let x = 0; x < tw; x++) { const L = 120 + (x + 0.5) / tw * 160, e = enso(o, L), u = (L - 120) / 160;
      for (let y = 0; y < th; y++) { const la = 15 - (y + 0.5) / th * 30, t = e.sst - 0.012 * la * la - (1 - o * 0.4) * 1.6 * u * Math.exp(-((la / 4) ** 2)) * 0.6;
        const col = GK.cmap("temp", clamp((t - 5) / 27, 0, 1)), q = (y * tw + x) * 4; it.data[q] = col[0]; it.data[q + 1] = col[1]; it.data[q + 2] = col[2]; it.data[q + 3] = 255; } }
    ct.putImageData(it, 0, 0); const x0 = (190 - 120) / 160 * tw, x1 = (240 - 120) / 160 * tw; ct.setLineDash([8, 6]); ct.strokeStyle = "#0f172a"; ct.lineWidth = 3; ct.strokeRect(x0, th / 2 - th / 6,
      x1 - x0, th / 3); ct.setLineDash([]);
    tx(ct, "Niño 3.4", (x0 + x1) / 2, th / 2 - th / 6 - 10, { s: 15, w: 800, a: "center", c: "#0f172a", halo: "rgba(255,255,255,.7)" }); fTop.t.needsUpdate = true;
    const tau = clamp(1 - 0.45 * o, -0.25, 2), xc = lx(clamp(140 + 30 * o, 125, 215)), xe = lx(272); EN = { o, tau, xc, xe, cx: (xc + xe) / 2, a: Math.max(0.3, (xe - xc) / 2), cy: YS + 1.15,
      b: 1.05 };
    for (let n = 0; n < 5; n++) ccl.set(n, xc + (n % 2 ? 0.15 : -0.12), YS + 1.4 + n * 0.38, -0.1 + (n % 3) * 0.1, 0.42 - n * 0.03);
    arrs.forEach((a, k) => { const z = -0.6 + k * 0.6, x = lx(200 + k * 25), L0 = 0.25 + 0.45 * Math.abs(tau); a.set([x, YS + 0.22, z], [x - Math.sign(tau || 1) * L0, YS + 0.22, z]); });
    lW.show(!SM); lE.show(!SM); buoyPos(); dirty = true; if (hid) lBu.set("?");
  }
  function buoyPos() { const L = +P.bx, e = enso(oni(), L); buoy.position.set(lx(L), YS, 0.2); lBu.at([lx(L), YS + 0.8, 0.2]); lBu.set(yrI() >= 0 ? `SST ${nf(e.sst, 1)} °C` : `SST ${nf(e.sst,
    1)} °C (${sgn(e.an, 1)})`); }
  function pairPos() { const pr = OPAIR[+P.pair]; mA.position.copy(GL.ll(pr[1][1], pr[1][0], 1.04)); mB.position.copy(GL.ll(pr[2][1], pr[2][0], 1.04));
    mA.material = X.mat(pr[5] ? "#f97316" : "#22d3ee", { e: pr[5] ? "#f97316" : "#22d3ee", ei: 0.45 }); mB.material = X.mat(pr[5] ? "#22d3ee" : "#f97316", { e: pr[5] ? "#22d3ee" : "#f97316",
      ei: 0.45 });
    X.tag(mA, `${pr[0].split(" ↔ ")[0]} — ${pr[3]}`); X.tag(mB, `${pr[0].split(" ↔ ")[1]} — ${pr[4]}`); }
  const bd = G.board(1024, 640, { w: SM ? 4.9 : 5.4, at: [SM ? 4.95 : 5.15, 0.1, -0.7], tilt: -0.1, title: "Далай–агаарын харилцан үйлчлэл" });
  function drawBoard() {
    const c = bd.ctx, W = 1024, H = 640, o = oni(), hid = yrI() >= 0; bgc(c, W, H);
    tx(c, `Номхон далайн экватор — ${hid ? `үл мэдэгдэх жил ${P.yr === "A" ? "А" : P.yr === "B" ? "Б" : "В"}` : `ONI ${sgn(o, 1)} (${ENSN[oniCls(o)]})`}`, 14, 24, { s: 22, w: 800, c: "#1e3a8a",
      max: 600 });
    const S1 = [], S0 = [], D1 = [], D0 = []; for (let L = 120; L <= 280; L += 4) { const e = enso(o, L); S1.push([L, r1(e.sst)]); S0.push([L, r1(e.sn)]); D1.push([L, Math.round(-e.d20)]); D0.push([L,
      Math.round(-e.dn)]); }
    KIT.plot(c, 8, 40, 500, 250, [{ pts: S0, c: "#94a3b8", w: 2.5, dash: [8, 6], n: "хэвийн" }, ...(hid ? [] : [{ pts: S1, c: "#dc2626", w: 3.5, n: "одоо" }])], { xr: [120, 280], yr: [20, 32],
      xl: "Уртраг, °з.у.", yl: "SST, °C", s: 15, legend: true });
    KIT.plot(c, 8, 300, 500, 200, [{ pts: D0, c: "#94a3b8", w: 2.5, dash: [8, 6], n: "хэвийн" }, ...(hid ? [] : [{ pts: D1, c: "#0f172a", w: 3.5, n: "одоо" }])], { xr: [120, 280], yr: [-260, 0],
      xl: "Уртраг", yl: "Термоклин, м", s: 15, legend: true });
    if (hid) tx(c, "Төлөв далд — хөвүүрээр хэмжинэ", 258, 170, { s: 18, w: 800, c: "#64748b", a: "center" });
    const x0 = 530; tx(c, "Эргийн уур амьсгал (ижил өргөрөг)", x0, 56, { s: 18, w: 800, c: "#334155" }); const lp = st.cp[st.cp.length - 1];
    if (lp) { const pr = OPAIR[lp[0]]; tx(c, pr[0], x0, 84, { s: 15, w: 700, max: 480 });
      [[pr[3], lp[1], lp[2], lp[3], lp[4], "#ea580c"], [pr[4], lp[5], lp[6], lp[7], lp[8], "#0891b2"]].forEach(([n, t1, t7, ty, py], q) => { const y = 114 + q * 56;
        c.fillStyle = q ? "#cffafe" : "#ffedd5"; c.fillRect(x0, y - 18, 480, 50);
        tx(c, n, x0 + 8, y, { s: 15, w: 800, c: q ? "#155e75" : "#9a3412", max: 460 }); tx(c, `1-р сар ${nf(t1, 1)} °C · 7-р сар ${nf(t7, 1)} °C · жил ${nf(ty, 1)} °C · хур ${nf(py, 0)} мм`, x0 + 8,
          y + 22, { s: 14, max: 464 }); }); }
    else tx(c, "«Эргийн уур амьсгал хэмжих» — хос цэгийг харьцуулна.", x0, 90, { s: 15, c: "#64748b", max: 480 });
    tx(c, "Муссон: Мумбайн хур (мм, станцын норм), ΔT хуурай газар − далай", x0, 260, { s: 15, w: 800, c: "#334155", max: 480 });
    if (st.mo && MUM) { const pm = Math.max(...MUM.p), bw = 480 / 12; MUM.p.forEach((v, m) => { const h = v / pm * 150; c.fillStyle = m === +P.m ? "#1d4ed8" : "#93c5fd"; c.fillRect(x0 + m * bw + 4,
      440 - h, bw - 8, h); tx(c, String(m + 1), x0 + m * bw + bw / 2, 456, { s: 12, a: "center", c: "#475569" }); });
      c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.beginPath(); for (let m = 0; m < 12; m++) { const dT = Dd.climate(78, 23, m).t - Dd.climate(65, 15, m).t, y = 365 - dT * 9;
        if (m) c.lineTo(x0 + m * bw + bw / 2, y); else c.moveTo(x0 + m * bw + bw / 2, y); } c.stroke();
      c.setLineDash([5, 4]); c.strokeStyle = "#64748b"; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, 365); c.lineTo(x0 + 480, 365); c.stroke(); c.setLineDash([]); tx(c, "ΔT = 0", x0 + 478, 360,
        { s: 12, a: "right", c: "#dc2626" }); }
    else tx(c, "«Муссон хэмжих» товчоор байгуулна.", x0, 300, { s: 15, c: "#64748b" });
    const e = enso(o, +P.bx), L1 = hid ? "ONI: ? · SOI: хэмжилтээр" : `Пассат салхи: хэвийний ${nf(clamp(1 - 0.45 * o, -0.25, 2) * 100, 0)} % · конвекцийн төв ≈ ${nf(clamp(140 + 30 * o, 125, 215),
      0)}° з.у. · SOI ≈ ${sgn(-o, 1)} · далайн түвшний зөрүү (Б − З) ≈ ${nf(40 * (1 - 0.4 * o), 0)} см`;
    tx(c, L1, 14, 520, { s: 15, w: 700, max: 996 }); tx(c, `Хөвүүр ${nf(+P.bx, 0)}° з.у.: SST ${nf(e.sst, 1)} °C, термоклин ${nf(e.d20, 0)} м`, 14, 548, { s: 15, max: 996 });
    const cm = (q) => (q ? (q[1] ? "✓" : "✗") : "—");
    tx(c, `Ангилал: А — ${cm(st.cl[0])}, Б — ${cm(st.cl[1])}, В — ${cm(st.cl[2])} (ONI ≥ +0.5 — Эль-Ниньо, ≤ −0.5 — Ла-Нинья)`, 14, 578, { s: 15, w: 700, max: 996 });
    tx(c, "Бүдүүвч загвар, D.climate — ойролцоо; сургалтын утга.", 14, 612, { s: 13, c: "#64748b" }); bd.dirty();
  }
  function score() {
    const ps = new Set(st.cp.map((q) => q[0])), bl = new Set(st.bu.map((q) => Math.round(q[0] / 20))), n34 = st.bu.some((q) => q[0] >= 190 && q[0] <= 240), ex = new Set(st.ex),
      ncl = st.cl.filter((q) => q && q[1]).length;
    const c1 = ps.size >= 2, c2 = bl.size >= 3 && n34, c3 = ex.has(1) && ex.has(-1), c5 = !!st.mo, sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + ncl * 10 + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${ps.size} хос эргийн уур амьсгалыг харьцуулсан (≥ 2, 20)<br>${ok(c2)} Хөвүүрээр ≥ 3 уртрагт, Niño 3.4 мужид хэмжсэн (15)<br>` +
      `${ok(c3)} Эль-Ниньо (ONI ≥ +1) ба Ла-Нинья (ONI ≤ −1) төлөвийг хоёуланг бүртгэсэн (15)<br>${ok(ncl >= 2)} Үл мэдэгдэх жилийг зөв ангилсан: ${ncl}/3 (жил бүр 10)<br>${ok(c5)} Муссоныг хэмжсэн (20)<br>` +
      "Лавлах: ижил өргөрөгт дулаан урсгалтай эрэг өвөл дулаан, чийглэг; хүйтэн урсгалтай эрэг сэрүүн, хуурай (Атакама, Намиб). Эль-Ниньод пассат сулрч дулаан ус зүүн тийш шилжиж, " +
      "Перуд бороо, Индонез, Австралид ган болно; Ла-Нинья — эсрэгээр.");
    X.step(5);
  }
  return {
    title: "Далайн урсгал ба уур амьсгал: Эль-Ниньо, Ла-Нинья, муссон",
    goal: "<b>Дулаан, хүйтэн урсгал</b>-ын эргийн уур амьсгалд үзүүлэх нөлөөг ижил өргөрөгийн хос цэгээр хэмжих; Номхон далайн экваторын 3D зүсэлтээр <b>Уокерын эргэлт</b>, <b>термоклин</b>, " +
      "<b>SST аномали</b>-г ажиглаж <b>Эль-Ниньо, Ла-Нинья</b>-г хөвүүрийн хэмжилтээр ангилах; хуурай газар–далайн дулааны ялгаагаар <b>муссон</b>-ыг тайлбарлах.",
    kit: ["Дэлхийн бөмбөрцөг (урсгал, агаарын T, муссон)", "Номхон далайн экваторын зүсэлт (SST, термоклин)", "Хөвүүр (TAO төрлийн)", "Уокерын эргэлтийн бөөм, үүл", "Харьцуулах самбар"],
    theory: "<b>Далайн урсгал</b> дулааныг экватороос туйл руу зөөнө: дулаан урсгал (Гольфстрим, Хойд Атлант) эргийг өвөл дулаан, чийглэг; хүйтэн урсгал (Перу, Бенгел, Калифорни) агаарыг доороос " +
      "хөргөж тогтвортой болгон эргийн цөл, манан үүсгэнэ.<br><b>Уокерын эргэлт:</b> пассат дулаан усыг баруун тийш (Индонез) хурааж — тэнд конвекц, бороо; зүүн хэсэгт гүний хүйтэн ус дээшилнэ (апвеллинг). " +
      "<b>Эль-Ниньо</b>: пассат сулрч дулаан ус зүүн тийш, термоклин тэгширч, Niño 3.4 (5° ө.ө.–5° х.ө., 170°–120° б.у.) SST аномали ≥ +0.5 °C (ONI); <b>Ла-Нинья</b> ≤ −0.5 °C. " +
      "SOI — Таити, Дарвины даралтын стандартчилсан зөрүү (Эль-Ниньод сөрөг).<br><b>Муссон:</b> зун хуурай газар далайгаас илүү халж нам даралт үүсгэн чийглэг агаарыг татна (Өмнөд Ази — баруун өмнөдөөс), " +
      "өвөл эсрэгээр. Загварын утга — <b>сургалтын</b>.",
    safety: "Эль-Ниньо, Ла-Нинья, муссоны үерийн мэдээг албан ёсны агентлагаас авна. Далайн эрэгт апвеллинг, хүчтэй урсгалтай газарт усанд орох нь аюултай.",
    steps: ["Сарыг сонгож бөмбөрцөг дээр дулаан, хүйтэн урсгал, муссоны салхийг ажиглана.", "Эргийн хос цэгийг сонгож «Эргийн уур амьсгал хэмжих» — 1, 7-р сарын T, хур тунадсыг харьцуулна.",
      "ONI-г −2 → +2 болгож Уокерын эргэлт, термоклин, SST-ийн өөрчлөлтийг ажиглан хөвүүрээр «Хөвүүр хэмжих».", "Үл мэдэгдэх жил А, Б, В-г хөвүүрээр хэмжиж ангилаад «Ангилал шалгах».",
      "«Муссон хэмжих» — хуурай газар–далайн ΔT ба Мумбайн хур тунадас.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "m", n: "Сар", opts: [[0, "1-р сар"], [6, "7-р сар"]], v: 0 },
      { k: "pair", n: "Эргийн хос", opts: OPAIR.map((p, i) => [i, p[0]]), v: 0 },
      { k: "yr", n: "Номхон далайн төлөв", opts: [["man", "Гараар (ONI)"], ["A", "Үл мэдэгдэх жил А"], ["B", "Үл мэдэгдэх жил Б"], ["C", "Үл мэдэгдэх жил В"]], v: "man" },
      { k: "oni", n: "ONI (Niño 3.4 аномали)", u: "°C", min: -2.5, max: 2.5, step: 0.1, v: 0 },
      { k: "bx", n: "Хөвүүрийн уртраг", u: "° з.у.", min: 125, max: 275, step: 5, v: 210 },
      { k: "gs", n: "Таамаг: жилийн төлөв", opts: [[0, "Ла-Нинья"], [1, "Хэвийн"], [2, "Эль-Ниньо"]], v: 1 },
    ],
    actions: [{ k: "coast", n: "Эргийн уур амьсгал хэмжих", icon: "thermo", pri: true }, { k: "buoy", n: "Хөвүүр хэмжих", icon: "search" }, { k: "cls", n: "Ангилал шалгах", icon: "target" },
      { k: "mons", n: "Муссон хэмжих", icon: "drop" }, { k: "new", n: "Шинэ жилүүд", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Сар", y: "T, °C", type: "line", series: [{ n: "Дулаан урсгалтай эрэг", c: "#ea580c" }, { n: "Хүйтэн урсгалтай эрэг", c: "#0891b2" }] },
    cols: ["Хэмжилт", "Байршил", "Утга 1", "Утга 2", "Утга 3", "Тайлбар"],
    view: K.view({ w: SM ? 15.4 : 16, h: 4.6, target: [SM ? 0 : -0.1, 2.0, 0], dir: [0, 0.3, 1] }),
    reset() {
      st.seed = seed0(); st.yrs = genYrs(st.seed); st.cp = []; st.bu = []; st.cl = [null, null, null]; st.mo = 0; st.ex = []; st.n = 0; st.last = -1;
      X.clearRows(); X.result(null); X.plotClear(); GL.repaint(); pairPos(); faces(); rot = (-90 - OPAIR[+P.pair][1][0]) * D2R; X.step(0);
    },
    onParam(k) {
      if (k === "m") { GL.repaint(); dirty = true; X.step(0); }
      else if (k === "pair") { pairPos(); X.step(1); }
      else if (k === "yr" || k === "oni") { faces(); X.step(k === "oni" ? 2 : 3); }
      else if (k === "bx") { buoyPos(); dirty = true; }
      else dirty = true;
    },
    onAction(k) {
      const o = oni(), hid = yrI() >= 0;
      if (k === "coast") { const i = +P.pair, pr = OPAIR[i], A = Dd.climYear(pr[1][0], pr[1][1]), Bq = Dd.climYear(pr[2][0], pr[2][1]), av = (a) => a.reduce((s, v) => s + v, 0) / a.length,
        sm = (a) => a.reduce((s, v) => s + v, 0);
        st.cp.push([i, r1(A.t[0]), r1(A.t[6]), r1(av(A.t)), Math.round(sm(A.p)), r1(Bq.t[0]), r1(Bq.t[6]), r1(av(Bq.t)), Math.round(sm(Bq.p))]); if (st.cp.length > 20) st.cp.shift();
        const W0 = pr[5] ? A : Bq, C0 = pr[5] ? Bq : A; X.chartCfg({ x: "Сар", y: "T, °C", series: [{ n: "Дулаан урсгалтай эрэг", c: "#ea580c" }, { n: "Хүйтэн урсгалтай эрэг", c: "#0891b2" }] });
        X.plotSet(0, W0.t.map((v, m) => [m + 1, r1(v)])); X.plotSet(1, C0.t.map((v, m) => [m + 1, r1(v)]));
        X.row(["эрэг", pr[3], `1-р: ${nf(A.t[0], 1)} °C`, `7-р: ${nf(A.t[6], 1)} °C`, `${nf(sm(A.p), 0)} мм/жил`, pr[5] ? "дулаан урсгал" : "хүйтэн урсгал"]);
        X.row(["эрэг", pr[4], `1-р: ${nf(Bq.t[0], 1)} °C`, `7-р: ${nf(Bq.t[6], 1)} °C`, `${nf(sm(Bq.p), 0)} мм/жил`, pr[5] ? "хүйтэн урсгал" : "дулаан урсгал"]); st.n += 2; X.step(1); }
      else if (k === "buoy") { const L = +P.bx, e = enso(o, L), R = rx(hash(st.seed, st.n++, 9)), ns = hid ? (R() - 0.5) * 0.3 : 0, sst = e.sst + ns, an = sst - e.sn,
        soi = -o + (hid ? (R() - 0.5) * 0.4 : 0);
        st.bu.push([L, hid ? 9 : r1(o), r1(sst), r1(an), Math.round(e.d20)]); if (st.bu.length > 40) st.bu.shift(); if (!hid && o >= 1) st.ex.push(1); if (!hid && o <= -1) st.ex.push(-1);
          st.ex = [...new Set(st.ex)];
        X.row(["хөвүүр", `${nf(L, 0)}° з.у.${hid ? ` (жил ${P.yr === "A" ? "А" : P.yr === "B" ? "Б" : "В"})` : ""}`, `SST ${nf(sst, 1)} °C`, `аномали ${sgn(an, 1)}`, `термоклин ${nf(e.d20, 0)} м`,
          `SOI ${sgn(soi, 1)}`]); X.step(hid ? 3 : 2); }
      else if (k === "cls") { if (!hid) { X.note("Эхлээд «Үл мэдэгдэх жил»-ийг сонгоно уу", true); return; } const tr = oniCls(o), g = +P.gs; st.cl[yrI()] = [g, g === tr ? 1 : 0];
        X.note(`Жил ${P.yr === "A" ? "А" : P.yr === "B" ? "Б" : "В"}: ${ENSN[tr]} (ONI ${sgn(o, 1)}) — ${g === tr ? "зөв ✓" : "буруу ✗"}`, g !== tr); X.step(3); }
      else if (k === "mons") { st.mo = 1; const dT = (m) => Dd.climate(78, 23, m).t - Dd.climate(65, 15, m).t;
        X.chartCfg({ x: "Сар", y: "ΔT, °C · хур ×0.01 мм", series: [{ n: "ΔT хуурай газар − далай", c: "#dc2626" }, { n: "Мумбайн хур, ×0.01 мм", c: "#1d4ed8" }] });
        X.plotSet(0, Array.from({ length: 12 }, (_, m) => [m + 1, r1(dT(m))])); X.plotSet(1, (MUM ? MUM.p : []).map((v, m) => [m + 1, r2(v / 100)]));
        [0, 6].forEach((m) => X.row(["муссон", m ? "7-р сар" : "1-р сар", `ΔT ${sgn(dT(m), 1)} °C`, `Мумбай ${nf(MUM?.p[m], 0)} мм`, m ? "баруун өмнөдөөс, далайгаас" : "зүүн хойдоос, хуурай газраас",
          m ? "чийглэг, бороо" : "хуурай"]));
        st.n += 2; X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.yrs = genYrs(st.seed);
        st.cl = [null, null, null]; faces(); X.note("Шинэ үл мэдэгдэх жилүүд (seed)"); }
      else if (k === "chk") score();
      dirty = true;
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (EN) { const sp = 0.7 * EN.tau;
        for (let i = 0; i < NW; i++) { wth[i] -= sp * dt; const x = EN.cx + EN.a * Math.cos(wth[i]), y = EN.cy + EN.b * Math.sin(wth[i]); WP.set(i, x, y, -0.7 + (i % 7) * 0.22); } WP.flush();
        for (let i = 0; i < NRn; i++) { rr[i * 3 + 1] -= dt * 1.2; if (rr[i * 3 + 1] < 0) rr[i * 3 + 1] += 1; RP.set(i, EN.xc + rr[i * 3] * 0.7, YS + 0.05 + rr[i * 3 + 1] * 1.2, rr[i * 3 + 2]);
          } RP.flush(); }
      const tg = (-90 - OPAIR[+P.pair][1][0]) * D2R, d = Math.atan2(Math.sin(tg - rot), Math.cos(tg - rot)); rot += d * Math.min(1, dt * 2.5); GL.spin.rotation.y = rot;
      if (dirty && gB(dt)) { dirty = false; drawBoard(); }
    },
    read: () => { const o = oni(), hid = yrI() >= 0, e = enso(o, +P.bx), pr = OPAIR[+P.pair];
      return [["ONI (Niño 3.4 аномали)", hid ? "?" : sgn(o, 1), hid ? "" : "°C"], ["Төлөв", hid ? "хэмжиж тодорхойлно" : ENSN[oniCls(o)]], ["Хөвүүр: SST", nf(e.sst, 1), "°C"],
        ["Хөвүүр: термоклин (20 °C)", nf(e.d20, 0), "м"], ["Пассат салхи (хэвийнтэй харьц.)", hid ? "?" : nf(clamp(1 - 0.45 * o, -0.25, 2) * 100, 0), hid ? "" : "%"], ["Эргийн хос", pr[0]],
        ["Ангилсан жил", `${st.cl.filter(Boolean).length}/3`]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, yrs: st.yrs, cp: st.cp, bu: st.bu, cl: st.cl, mo: st.mo, ex: st.ex, n: st.n }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; const I = (v, a, b) => Math.round(num(v, a, b, a)), TT = (v) => num(v, -60, 60, 0);
      st.yrs = (Array.isArray(s.yrs) ? s.yrs : []).slice(0, 3).map((v) => num(v, -3, 3, 0)); while (st.yrs.length < 3) st.yrs.push(0);
      st.cp = arrN(s.cp, 20, (q) => q.length >= 9 ? [I(q[0], 0, OPAIR.length - 1), TT(q[1]), TT(q[2]), TT(q[3]), I(q[4], 0, 20000), TT(q[5]), TT(q[6]), TT(q[7]), I(q[8], 0, 20000)] : null);
      st.bu = arrN(s.bu, 40, (q) => q.length >= 5 ? [I(q[0], 120, 280), num(q[1], -3, 9, 0), TT(q[2]), num(q[3], -10, 10, 0), I(q[4], 0, 400)] : null);
      st.cl = [0, 1, 2].map((i) => { const q = Array.isArray(s.cl) ? s.cl[i] : null; return Array.isArray(q) && q.length >= 2 ? [I(q[0], 0, 2), q[1] ? 1 : 0] : null; });
      st.mo = s.mo ? 1 : 0; st.ex = Array.isArray(s.ex) ? [...new Set(s.ex.filter((v) => v === 1 || v === -1))] : []; st.n = I(s.n, 0, 1e6);
      GL.repaint(); pairPos(); faces(); rot = (-90 - OPAIR[+P.pair][1][0]) * D2R;
    },
  };
};

GK.engine("gwea", M);
})();
