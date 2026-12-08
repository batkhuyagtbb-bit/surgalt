/* surgalt.mn — лабораторийн хөдөлгүүрүүд «map», «weather», «quake»: газарзүй, цаг уур (9 горим).
   map:     scale — масштаб, координат, азимут · contour — өндрийн шугам, профиль, налуу · gis — давхаргын орон зайн шинжилгээ
   weather: station — цаг уурын станцын хоногийн ажиглалт (психрометр) · data — климатограмм, Кёппений ангилал · season — улирал, өдрийн урт
   quake:   seis — сейсмограф, S–P хугацаа, голомтыг гурван станцаар · volcano — магмын зуурамтгай чанар, хий, дэлбэрэлтийн хэлбэр
            plate — хавтангийн хил (шумбалт, мөргөлдөөн, тэлэлт, гулсалт)
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Канвас дэлгэцийг ≤10 Гц-ээр, зөвхөн өөрчлөгдсөн үед шинэчилнэ.
   Газрын зураг, станц, голомт зохиомол (сургалтын); уур амьсгалын сарын дундаж нь олон жилийн дундажтай ойролцоо утгууд. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const gs = (dx, dy, s) => Math.exp(-(dx * dx + dy * dy) / (2 * s * s));
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const sp3 = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, " ");
const sg = (v, d = 1) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(d);
const hhmm = (h) => { const m = Math.round(h * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };

/* ---------- 2D канвас ---------- */
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function curve(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); const e = pts[pts.length - 1]; c.lineTo(e[0], e[1]); }
function ticks(a, b, n = 5) { const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 30; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, fill}], {xr, yr, xl, yl, lines:[{x|y, n, c}], dark, fs}) → {sx, sy}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.4, b = o.b ?? fs * 1.9, t = o.t ?? 8, r = o.r ?? 12, pw = w - l - r, ph = h - t - b, dk = !!o.dark;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (p[0] < xa) xa = p[0]; if (p[0] > xb) xb = p[0]; if (p[1] < ya) ya = p[1]; if (p[1] > yb) yb = p[1]; }
  if (o.xr) [xa, xb] = o.xr;
  if (o.yr) [ya, yb] = o.yr; else if (isFinite(ya)) { const pd = (yb - ya) * 0.1 || 1; ya -= pd; yb += pd; }
  if (!isFinite(xa) || !(xb > xa)) { xa = isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!isFinite(ya) || !(yb > ya)) { ya = isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = dk ? "#081022" : "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = dk ? "#1c2742" : "#e2e8f0"; c.font = F(fs, 600);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of ticks(ya, yb, o.ny || 4)) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = dk ? "#8a9ab5" : "#475569"; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of ticks(xa, xb, o.nx || 5)) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = dk ? "#8a9ab5" : "#475569"; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = dk ? "#33415a" : "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.fill) { c.beginPath(); c.moveTo(sx(s.pts[0][0]), Y0 + ph); for (const p of s.pts) c.lineTo(sx(p[0]), sy(p[1])); c.lineTo(sx(s.pts[s.pts.length - 1][0]), Y0 + ph); c.closePath(); c.fillStyle = s.fill; c.fill(); c.fillStyle = s.c || "#2563eb"; }
    if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
    else { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); }
  }
  c.setLineDash([]);
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top" });
  }
  c.restore();
  if (o.yl) txt(c, o.yl, X0 + 8, Y0 + 6, { f: F(fs * 0.95, 700), c: dk ? "#9fb0cc" : "#334155", b: "top", halo: dk ? "#081022" : "#ffffff" });
  if (o.xl) txt(c, o.xl, X0 + pw - 6, Y0 + ph - 5, { f: F(fs * 0.95, 700), c: dk ? "#9fb0cc" : "#334155", a: "right", b: "bottom", halo: dk ? "#081022" : "#ffffff" });
  return { sx, sy, X0, Y0, pw, ph };
}
// Изошугам (marching squares): G — (n+1)² тор, мөр j нь хойд зүг рүү; зурагт (i·sx, (n−j)·sy)
function contourPath(c, G, n, lev, sx, sy) {
  const m = n + 1, seg = (x1, y1, x2, y2) => { c.moveTo(x1 * sx, (n - y1) * sy); c.lineTo(x2 * sx, (n - y2) * sy); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = G[j * m + i], b = G[j * m + i + 1], d = G[(j + 1) * m + i], e = G[(j + 1) * m + i + 1];
    const k = (a > lev ? 1 : 0) | (b > lev ? 2 : 0) | (e > lev ? 4 : 0) | (d > lev ? 8 : 0); if (!k || k === 15) continue;
    const Sx = i + (lev - a) / (b - a), Ey = j + (lev - b) / (e - b), Nx = i + (lev - d) / (e - d), Wy = j + (lev - a) / (d - a);
    switch (k) {
      case 1: case 14: seg(i, Wy, Sx, j); break;
      case 2: case 13: seg(Sx, j, i + 1, Ey); break;
      case 3: case 12: seg(i, Wy, i + 1, Ey); break;
      case 4: case 11: seg(i + 1, Ey, Nx, j + 1); break;
      case 6: case 9: seg(Sx, j, Nx, j + 1); break;
      case 7: case 8: seg(i, Wy, Nx, j + 1); break;
      case 5: seg(i, Wy, Nx, j + 1); seg(Sx, j, i + 1, Ey); break;
      case 10: seg(i, Wy, Sx, j); seg(i + 1, Ey, Nx, j + 1); break;
    }
  }
}
// гипсометрийн өнгө (0..1) → [r,g,b]
const HYP = [[0, [112, 158, 92]], [0.3, [176, 196, 118]], [0.55, [214, 190, 128]], [0.78, [170, 132, 98]], [0.92, [150, 128, 118]], [1, [240, 240, 240]]];
function hyps(t) { t = clamp(t, 0, 1); for (let i = 1; i < HYP.length; i++) if (t <= HYP[i][0]) { const [t0, c0] = HYP[i - 1], [t1, c1] = HYP[i], f = (t - t0) / (t1 - t0); return [lerp(c0[0], c1[0], f), lerp(c0[1], c1[1], f), lerp(c0[2], c1[2], f)]; } return HYP[HYP.length - 1][1]; }

/* ---------- 3D туслах ---------- */
const ctex = (X, cv) => { const t = new X.T.CanvasTexture(cv); t.encoding = X.T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new X.T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = X.T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new X.T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? X.T.DoubleSide : X.T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? X.T.AdditiveBlending : X.T.NormalBlending }); };
const flat = (X, w, d, m) => { const p = new X.T.Mesh(new X.T.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; return p; };
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new X.T.Group(), y0 = o.y ?? 0.9;
  const scr = X.screen(w, h, { px: o.px || 800, bg: o.bg || "#f8fafc" });
  const back = X.rbox(w + 0.26, h + 0.26, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.13, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.012); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.6, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.35), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 1.0, "#475569"); ft.position.set(s * (w / 2 - 0.35), 0, -0.17); g.add(ft); });
  return { g, scr };
}
function pin(X, hex, name) {
  const g = new X.T.Group(), n = X.cyl(0.014, 0.004, 0.38, "#cbd5e1", { m: 0.8, r: 0.3, seg: 8 }); g.add(n);
  const hd = X.sphere(0.09, hex, { r: 0.3, seg: 14 }); hd.position.y = 0.42; g.add(hd); X.tag(g, name); return g;
}
const ZERO = (T) => new T.Matrix4().makeScale(0, 0, 0);
function inst(X, geo, m, n, parent) { const im = new X.T.InstancedMesh(geo, m, n); im.frustumCulled = false; im.instanceMatrix.setUsage(X.T.DynamicDrawUsage); const Z = ZERO(X.T); for (let i = 0; i < n; i++) im.setMatrixAt(i, Z); (parent || X.g).add(im); return im; }

const MAP = {}, WEA = {}, QUA = {};

/* ======================= map.scale — масштаб, координат, азимут ======================= */
MAP.scale = (X) => {
  const T = X.T, MW = 70, MH = 50, K = 20, CX = -1.5, CZ = 0.3, SY = 0.075, LAT0 = 47.9, LON0 = 106.9;
  const PL = { tov: ["Төвийн сум", 35, 26], ovoo: ["Баян-Овоо", 11, 40], nart: ["Нарт", 27, 9], huj: ["Хужирт", 58, 11], uul: ["Өндөр-Уул оргил", 56, 41], nuur: ["Цагаан нуур", 14, 17], guur: ["Голын гүүр", 45, 32], bul: ["Булаг", 64, 27], free: ["Чөлөөт цэг", 0, 0] };
  const GRID = { 25000: 1, 50000: 2, 100000: 5, 200000: 10, 500000: 20, 1000000: 50 }, SCS = Object.keys(GRID).map(Number);
  const scF = (s) => "1:" + sp3(s);
  const kpc = () => +X.p.sc / 1e5; // 1 см → км
  const pos = (k) => k === "free" ? [+X.p.fx, +X.p.fy] : [PL[k][1], PL[k][2]];
  const ll = (x, y) => { const lat = LAT0 + (y - MH / 2) * kpc() / 111.2; return [lat, LON0 + (x - MW / 2) * kpc() / (111.32 * Math.cos(LAT0 * D2R))]; };
  const dms = (v) => { let s = Math.round(Math.abs(v) * 3600); const d = Math.floor(s / 3600); s -= d * 3600; const m = Math.floor(s / 60); return `${d}°${String(m).padStart(2, "0")}′${String(s - m * 60).padStart(2, "0")}″`; };
  const w2 = (x, y) => [CX + (x - MW / 2) / 10, CZ - (y - MH / 2) / 10];
  const geo = () => { const [ax, ay] = pos(X.p.a), [bx, by] = pos(X.p.b), dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy); return { ax, ay, bx, by, d, az: d < 0.05 ? 0 : (Math.atan2(dx, dy) * R2D + 360) % 360, th: Math.atan2(dy, dx) }; };

  /* ---- 3D: зургийн хуудас, шугам, зүү, транспортир, луужин, тэмдэглэлийн самбар ---- */
  X.add(X.rbox(7.5, 0.07, 5.5, 0.04, "#8a6a45", { r: 0.7 }), CX, 0, CZ);
  const [mcv, mc] = canvas(MW * K, MH * K), mtex = ctex(X, mcv);
  const sheet = X.add(flat(X, MW / 10, MH / 10, basic(X, { map: mtex })), CX, SY, CZ); X.tag(sheet, "Байр зүйн зураг — километрийн тор, суурин, гол, зам");
  const P = (x, y) => [x * K, (MH - y) * K];
  function drawMap() {
    const c = mc, W = MW * K, H = MH * K, k = kpc();
    c.fillStyle = "#f3eedb"; c.fillRect(0, 0, W, H);
    const blob = (x, y, r, col) => { const [px, py] = P(x, y), g = c.createRadialGradient(px, py, 0, px, py, r * K); g.addColorStop(0, col); g.addColorStop(1, "rgba(243,238,219,0)"); c.fillStyle = g; c.fillRect(px - r * K, py - r * K, 2 * r * K, 2 * r * K); };
    blob(56, 41, 15, "rgba(196,150,96,.75)"); blob(21, 31, 11, "rgba(205,170,110,.6)"); blob(40, 8, 12, "rgba(214,190,128,.5)");
    blob(14, 17, 13, "rgba(160,200,130,.6)"); blob(36, 24, 14, "rgba(176,206,140,.45)"); blob(62, 20, 10, "rgba(170,205,140,.45)");
    // ой
    const R = rng(11); c.fillStyle = "rgba(74,140,80,.38)";
    [[48, 44, 6, 3.5], [64, 44, 5, 4], [18, 37, 5, 3], [8, 30, 4, 4]].forEach(([x, y, a, b]) => { const [px, py] = P(x, y); c.beginPath(); c.ellipse(px, py, a * K, b * K, 0.3, 0, TAU); c.fill(); });
    c.fillStyle = "rgba(34,110,60,.6)"; for (let i = 0; i < 150; i++) { const q = [[48, 44, 6, 3.5], [64, 44, 5, 4], [18, 37, 5, 3], [8, 30, 4, 4]][i % 4], a = R() * TAU, r = Math.sqrt(R()) * 0.9, [px, py] = P(q[0] + Math.cos(a) * q[2] * r, q[1] + Math.sin(a) * q[3] * r); c.beginPath(); c.arc(px, py, 4, 0, TAU); c.fill(); }
    // өндрийн шугам (тойм)
    c.strokeStyle = "rgba(150,95,45,.75)"; c.lineWidth = 1.6;
    [[56, 41, 5, 12, 9, 0.35], [21, 31, 3, 8, 6, -0.4], [40, 7, 2, 7, 4, 0.1]].forEach(([x, y, n, a, b, rot]) => { for (let i = 1; i <= n; i++) { const [px, py] = P(x, y), f = i / (n + 0.3); c.beginPath(); c.ellipse(px, py, a * K * f, b * K * f, rot + i * 0.12, 0, TAU); c.stroke(); } });
    // гол, нуур
    c.strokeStyle = "#3b82c4"; c.lineWidth = 7; c.lineCap = "round"; curve(c, [[38, 50], [41, 43], [45, 32], [41, 25], [31, 21], [20, 20], [14, 17]].map(([x, y]) => P(x, y))); c.stroke();
    c.lineWidth = 5; curve(c, [[14, 17], [8, 13], [0, 11]].map(([x, y]) => P(x, y))); c.stroke();
    c.lineWidth = 4; curve(c, [[66, 36], [58, 33], [50, 35], [45, 32]].map(([x, y]) => P(x, y))); c.stroke();
    { const [px, py] = P(14, 17); c.fillStyle = "#8cc4ee"; c.strokeStyle = "#3b82c4"; c.lineWidth = 3; c.beginPath(); c.ellipse(px, py, 3.4 * K, 2.2 * K, -0.3, 0, TAU); c.fill(); c.stroke(); }
    txt(c, "Хар гол", ...P(33.5, 19.2), { f: `italic ${F(22, 700)}`, c: "#1d5fa0", halo: "#f3eedb" });
    // зам
    const road = (pts, w, col, dash) => { c.setLineDash(dash || []); c.lineCap = "butt"; if (!dash) { c.strokeStyle = "#3f2a1a"; c.lineWidth = w + 3; curve(c, pts.map(([x, y]) => P(x, y))); c.stroke(); } c.strokeStyle = col; c.lineWidth = w; curve(c, pts.map(([x, y]) => P(x, y))); c.stroke(); c.setLineDash([]); };
    road([[11, 40], [22, 35], [28, 29], [35, 26], [41, 28], [45, 32], [54, 30], [64, 27], [70, 26.5]], 6, "#e2543a");
    road([[0, 42], [11, 40]], 6, "#e2543a");
    road([[35, 26], [32, 17], [27, 9], [42, 8], [58, 11], [64, 27]], 4, "#f2c230");
    road([[45, 32], [50, 38], [56, 41]], 3, "#3f2a1a", [10, 7]);
    road([[27, 9], [20, 13], [14, 17]], 3, "#3f2a1a", [10, 7]);
    // километрийн тор
    const g = GRID[+X.p.sc] / k; c.strokeStyle = "rgba(30,64,120,.5)"; c.lineWidth = 1.5; c.fillStyle = "#1e3a6a";
    for (let i = 0, x = 0; x <= MW + 1e-6; x += g, i++) { c.beginPath(); c.moveTo(x * K, 0); c.lineTo(x * K, H); c.stroke(); if (x > 1 && x < MW - 2) txt(c, String(i * GRID[+X.p.sc]), x * K + 4, H - 14, { f: F(17, 800), c: "#1e3a6a", halo: "#f3eedb", hw: 3 }); }
    for (let i = 0, y = 0; y <= MH + 1e-6; y += g, i++) { c.beginPath(); c.moveTo(0, H - y * K); c.lineTo(W, H - y * K); c.stroke(); if (y > 1 && y < MH - 2) txt(c, String(i * GRID[+X.p.sc]), 8, H - y * K - 11, { f: F(17, 800), c: "#1e3a6a", halo: "#f3eedb", hw: 3 }); }
    // суурин, оргил
    for (const kx in PL) { if (kx === "free") continue; const [n, x, y] = PL[kx], [px, py] = P(x, y);
      if (kx === "uul") { c.fillStyle = "#3f2a1a"; c.beginPath(); c.moveTo(px, py - 12); c.lineTo(px + 11, py + 8); c.lineTo(px - 11, py + 8); c.closePath(); c.fill(); txt(c, "▲ 2245", px + 16, py + 22, { f: F(18, 700), c: "#3f2a1a", halo: "#f3eedb" }); }
      else if (kx === "nuur") { /* нуурын нэр л */ }
      else if (kx === "guur") { c.strokeStyle = "#111827"; c.lineWidth = 3; c.beginPath(); c.moveTo(px - 12, py - 9); c.lineTo(px + 6, py - 14); c.moveTo(px - 6, py + 14); c.lineTo(px + 12, py + 9); c.stroke(); }
      else { c.fillStyle = "#111827"; c.beginPath(); c.arc(px, py, kx === "tov" ? 12 : 9, 0, TAU); c.fill(); c.fillStyle = "#ffffff"; c.beginPath(); c.arc(px, py, kx === "tov" ? 5 : 3.5, 0, TAU); c.fill(); }
      txt(c, n, px + (kx === "nuur" ? 0 : 16), py - (kx === "nuur" ? 0 : 20), { f: kx === "nuur" ? `italic ${F(21, 700)}` : F(kx === "tov" ? 26 : 22, 800), c: kx === "nuur" ? "#1d5fa0" : "#111827", a: kx === "nuur" ? "center" : "left", halo: kx === "nuur" ? null : "#f3eedb", hw: 5 }); }
    // хүрээ, булангийн координат, гарчиг, шугаман масштаб
    c.strokeStyle = "#111827"; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8);
    const cl = (x, y, a, b) => { const [la, lo] = ll(x, y); rr(c, a === "left" ? 14 : W - 14 - 250, b === "top" ? 14 : H - 14 - 30, 250, 30, 4); c.fillStyle = "rgba(255,255,255,.9)"; c.fill(); txt(c, `${dms(la)} Х  ${dms(lo)} З`, a === "left" ? 139 : W - 139, b === "top" ? 30 : H - 28, { f: F(16, 700), a: "center", c: "#111827" }); };
    cl(0, MH, "left", "top"); cl(MW, MH, "right", "top"); cl(MW, 0, "right", "bottom");
    rr(c, 300, 14, 470, 44, 6); c.fillStyle = "rgba(255,255,255,.92)"; c.fill(); txt(c, `СУРГАЛТЫН ЗУРАГ · масштаб ${scF(+X.p.sc)}`, 535, 37, { f: F(24, 800), a: "center" });
    const bl = Math.min(10, g * 2), bx = W - 60 - bl * K, by = H - 78; rr(c, bx - 26, by - 34, bl * K + 52, 58, 6); c.fillStyle = "rgba(255,255,255,.92)"; c.fill();
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? "#ffffff" : "#111827"; c.fillRect(bx + i * bl * K / 4, by, bl * K / 4, 9); } c.strokeStyle = "#111827"; c.lineWidth = 1.5; c.strokeRect(bx, by, bl * K, 9);
    txt(c, "0", bx, by - 14, { f: F(17, 800), a: "center" }); txt(c, `${+(bl * k).toFixed(2)} км`, bx + bl * K, by - 14, { f: F(17, 800), a: "center" });
    // хойд зүгийн сум
    c.fillStyle = "#111827"; c.beginPath(); c.moveTo(W - 60, 70); c.lineTo(W - 46, 122); c.lineTo(W - 60, 110); c.lineTo(W - 74, 122); c.closePath(); c.fill(); txt(c, "Х", W - 60, 140, { f: F(22, 800), a: "center" });
    mtex.needsUpdate = true;
  }
  // транспортир (A цэг дээр төвлөнө)
  const [pcv, pc] = canvas(420, 420), ptex = ctex(X, pcv);
  const prot = X.add(flat(X, 2.1, 2.1, basic(X, { map: ptex, tr: true })), 0, SY + 0.012, 0); prot.renderOrder = 2; X.tag(prot, "Транспортир — хойд зүгээс цагийн зүүний дагуу азимут");
  function drawProt(az) {
    const c = pc; c.clearRect(0, 0, 420, 420); c.save(); c.translate(210, 210);
    c.fillStyle = "rgba(186,230,253,.38)"; c.beginPath(); c.arc(0, 0, 200, 0, TAU); c.fill(); c.strokeStyle = "rgba(12,74,110,.9)"; c.lineWidth = 3; c.stroke();
    c.fillStyle = "rgba(244,63,94,.3)"; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 150, -Math.PI / 2, -Math.PI / 2 + az * D2R); c.closePath(); c.fill();
    for (let d = 0; d < 360; d += 5) { const a = d * D2R, r0 = d % 30 === 0 ? 168 : d % 10 === 0 ? 180 : 188; c.strokeStyle = "#0c4a6e"; c.lineWidth = d % 30 === 0 ? 3 : 1.5; c.beginPath(); c.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0); c.lineTo(Math.sin(a) * 198, -Math.cos(a) * 198); c.stroke();
      if (d % 30 === 0) txt(c, String(d), Math.sin(a) * 148, -Math.cos(a) * 148, { f: F(21, 800), a: "center", c: "#0c4a6e" }); }
    c.strokeStyle = "#0c4a6e"; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -166); c.stroke(); c.setLineDash([]);
    c.restore(); ptex.needsUpdate = true;
  }
  // шугам (66 см)
  const RL = 6.6, [rcv, rc] = canvas(1320, 60);
  rc.fillStyle = "#f6d55c"; rc.fillRect(0, 0, 1320, 60); rc.strokeStyle = "#3b2f0b"; rc.fillStyle = "#3b2f0b";
  for (let mm = 0; mm <= 660; mm += 5) { const x = mm * 2 + 0.5, cm = mm % 10 === 0; rc.lineWidth = cm ? 2 : 1; rc.beginPath(); rc.moveTo(x, 0); rc.lineTo(x, cm ? 20 : 11); rc.stroke(); if (cm && mm) txt(rc, String(mm / 10), x, 36, { f: F(mm % 50 === 0 ? 17 : 12.5, 800), a: "center", c: "#3b2f0b" }); }
  txt(rc, "см", 16, 38, { f: F(14, 800), c: "#3b2f0b", a: "center" });
  const ruler = new T.Group(); X.add(ruler, 0, SY + 0.02, 0);
  const rb = X.box(RL + 0.1, 0.028, 0.3, "#e9c545", { r: 0.35 }); rb.position.set(RL / 2, 0, 0.15); ruler.add(rb);
  const rt = flat(X, RL, 0.3, basic(X, { map: ctex(X, rcv) })); rt.position.set(RL / 2, 0.03, 0.15); ruler.add(rt); X.tag(ruler, "Шугам — миллиметрийн хуваарьтай (66 см)");
  const lineG = new T.BoxGeometry(1, 0.012, 0.035); lineG.translate(0.5, 0, 0);
  const line = X.add(new T.Mesh(lineG, basic(X, { c: "#dc2626" })), 0, SY + 0.016, 0);
  const pA = X.add(pin(X, "#dc2626", "A цэгийн зүү"), 0, SY, 0), pB = X.add(pin(X, "#2563eb", "B цэгийн зүү"), 0, SY, 0);
  const lA = X.label("A", pA.children[1]), lB = X.label("B", pB.children[1]);
  // луужин
  const cmp = new T.Group(); X.add(cmp, 5.7, 0, 2.3); cmp.add(X.cyl(0.52, 0.55, 0.16, "#b8892d", { m: 0.75, r: 0.3 })); X.tag(cmp, "Луужин — соронзон зүү хойд зүгийг заана");
  const [ccv, cc] = canvas(256, 256); cc.fillStyle = "#fdfcf4"; cc.beginPath(); cc.arc(128, 128, 126, 0, TAU); cc.fill();
  for (let d = 0; d < 360; d += 15) { const a = d * D2R; cc.strokeStyle = "#1f2937"; cc.lineWidth = d % 90 === 0 ? 4 : 2; cc.beginPath(); cc.moveTo(128 + Math.sin(a) * (d % 90 === 0 ? 96 : 108), 128 - Math.cos(a) * (d % 90 === 0 ? 96 : 108)); cc.lineTo(128 + Math.sin(a) * 122, 128 - Math.cos(a) * 122); cc.stroke(); }
  [["Х", 0, "#b91c1c"], ["З", 90, "#111827"], ["Ө", 180, "#111827"], ["Б", 270, "#111827"]].forEach(([s, d, col]) => txt(cc, s, 128 + Math.sin(d * D2R) * 76, 128 - Math.cos(d * D2R) * 76, { f: F(30, 800), a: "center", c: col }));
  const dial = new T.Mesh(new T.CircleGeometry(0.48, 40), basic(X, { map: ctex(X, ccv) })); dial.rotation.x = -Math.PI / 2; dial.position.y = 0.165; cmp.add(dial);
  const needle = new T.Group(); needle.position.y = 0.2; cmp.add(needle);
  const n1 = X.box(0.07, 0.02, 0.36, "#dc2626"); n1.position.z = -0.18; const n2 = X.box(0.07, 0.02, 0.36, "#f1f5f9"); n2.position.z = 0.18; needle.add(n1, n2, X.cyl(0.04, 0.04, 0.05, "#b8892d", { m: 0.8 }));
  const pen = X.cyl(0.04, 0.04, 1.7, "#f59e0b", { seg: 6 }); pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.5; X.add(pen, 4.3, 0.05, 2.9); X.tag(pen, "Харандаа");
  const bd = board(X, 3.8, 2.7, { px: 760, y: 0.7 }); X.add(bd.g, 5.3, 0, -1.7, -0.5); X.tag(bd.g, "Тэмдэглэлийн самбар — хэмжилт, тооцоо");
  X.label("Байр зүйн зураг", [CX - 2.6, 0.5, CZ - 2.6]);

  let dirtyMap = true, dirty = true, last = null, coordDone = false;
  const g10 = gate(10);
  function place() {
    const G = geo(), [ax, az] = w2(G.ax, G.ay), [bx, bz] = w2(G.bx, G.by);
    pA.position.set(ax, SY, az); pB.position.set(bx, SY, bz);
    ruler.position.set(ax, SY + 0.02, az); ruler.rotation.y = G.th; line.position.set(ax, SY + 0.016, az); line.rotation.y = G.th; line.scale.x = Math.max(0.001, G.d / 10);
    prot.position.set(ax, SY + 0.012, az); drawProt(G.az);
    lA.set("A · " + PL[X.p.a][0]); lB.set("B · " + PL[X.p.b][0]);
    const [la, lo] = ll(G.ax, G.ay), [lb, lob] = ll(G.bx, G.by), k = kpc();
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#1e3a8a"; c.fillRect(0, 0, W, 62); txt(c, "Хэмжилтийн дэвтэр", 20, 32, { f: F(30, 800), c: "#ffffff" });
      const rows = [["Масштаб", `${scF(+X.p.sc)}  →  1 см = ${k >= 1 ? k : k * 1000} ${k >= 1 ? "км" : "м"}`],
        ["A", `${PL[X.p.a][0]}`], ["", `${dms(la)} Х   ${dms(lo)} З`], ["B", `${PL[X.p.b][0]}`], ["", `${dms(lb)} Х   ${dms(lob)} З`],
        ["Зураг дээр", `d = ${G.d.toFixed(1)} см`], ["Газар дээр", `D = d · M = ${(G.d * k).toFixed(k < 1 ? 2 : 1)} км`], ["Азимут A→B", `${G.az.toFixed(0)}°  (буцах ${((G.az + 180) % 360).toFixed(0)}°)`]];
      rows.forEach(([a, b], i) => { const y = 100 + i * 54; if (a) txt(c, a, 20, y, { f: F(24, 700), c: "#64748b" }); txt(c, b, 210, y, { f: F(i === 6 ? 28 : 25, 800), c: i === 6 ? "#b91c1c" : "#0f172a" }); });
    });
  }
  return {
    title: "Масштаб, координат, азимут — газрын зураг дээр хэмжилт хийх",
    goal: "Байр зүйн зураг дээрх хоёр цэгийн зайг шугамаар хэмжиж, масштабаар газар дээрх зайд шилжүүлэх; цэгийн өргөрөг, уртраг, чиглэлийн азимутыг тодорхойлох.",
    kit: ["Байр зүйн зураг 70 × 50 см (километрийн тортой)", "Шугам 66 см (1 мм хуваарь)", "Транспортир 360°", "Хатгах зүү A, B", "Луужин", "Харандаа, тэмдэглэлийн самбар"],
    theory: "<p><b>Тоон масштаб</b> 1:M — зураг дээрх 1 см нь газар дээр M см. Иймд <b>D = d · M</b>; 1:100 000-д 1 см = 1 км, 1:25 000-д 1 см = 250 м.</p><p><b>Азимут</b> — хойд зүгээс цагийн зүүний дагуу чиглэл хүртэлх өнцөг (0°–360°): tg A = Δx / Δy. Буцах азимут = A ± 180°.</p><p><b>Газарзүйн координат:</b> өргөргийн 1° ≈ <b>111.2 км</b>, уртрагийн 1° ≈ 111.3·cos φ км (47.9°-д ≈ 74.6 км). Δφ = Δy / 111.2, Δλ = Δx / (111.3·cos φ).</p><p>Масштаб жижгэрэх тусам (1:1 000 000) ижил хуудсанд их талбай багтах боловч нарийвчлал буурна: шугамын 1 мм-ийн алдаа 1:25 000-д 25 м, 1:1 000 000-д 1 км болно.</p>",
    safety: "Зүүг зөвхөн зургийн хавтан дээр хатгана. Шугамын тэг хуваарийг A цэгтэй яг давхцуулж, нүдээ хуваарьт эгц дээрээс харж уншина (параллаксын алдаа).",
    steps: ["Масштабаа сонгож, 1 см нь газар дээр хэдэн км болохыг тодорхойлно", "A ба B цэгийг сонгож зүү хатгана", "Шугамаар зураг дээрх зай d-г 1 мм нарийвчлалтай хэмжинэ", "D = d · M томьёогоор газар дээрх зайг тооцно", "Транспортираар A→B чиглэлийн азимутыг уншина", "Хүрээний хуваариар A, B цэгийн өргөрөг, уртрагийг уншина", "Өөр масштаб, өөр цэгээр давтаж, координатаас тооцсон зайтай тулгаж шалгана"],
    params: [
      { k: "sc", n: "Масштаб", opts: SCS.map((s) => [s, scF(s)]), v: 100000 },
      { k: "a", n: "A цэг", opts: Object.entries(PL).map(([k, v]) => [k, v[0]]), v: "ovoo" },
      { k: "b", n: "B цэг", opts: Object.entries(PL).map(([k, v]) => [k, v[0]]).sort((p, q) => (q[0] === "huj") - (p[0] === "huj")), v: "huj" },
      { k: "fx", n: "Чөлөөт цэг: зүүн захаас", u: "см", min: 5, max: 65, step: 0.5, v: 40 },
      { k: "fy", n: "Чөлөөт цэг: доод захаас", u: "см", min: 5, max: 45, step: 0.5, v: 18 },
    ],
    actions: [{ k: "meas", n: "Шугамаар хэмжих", icon: "rec", pri: true }, { k: "coord", n: "Координат унших", icon: "eye" }, { k: "check", n: "Шалгах", icon: "zap" }],
    chart: { x: "Зураг дээрх зай d, см", y: "Газар дээрх зай D, км", type: "scatter", series: SCS.map(() => ({ n: "" })) },
    cols: ["Цэгүүд", "Масштаб", "d, см", "D, км", "Азимут, °", "Жинхэнэ D, км", "Алдаа, %"],
    view: { pos: [0.9, 9.6, 10.6], target: [0.9, 0, 0.4] },
    reset() { dirtyMap = dirty = true; last = null; coordDone = false; X.plotClear(); X.result(null); },
    onParam(k) { if (k === "sc") { dirtyMap = true; X.step(0); } else X.step(1); dirty = true; },
    onAction(k) {
      const G = geo(), kk = kpc(), nm = `${PL[X.p.a][0]} → ${PL[X.p.b][0]}`;
      if (k === "meas") {
        if (G.d < 0.3) return X.note("A ба B цэг давхцаж байна — өөр цэг сонгоно уу", true);
        const d = Math.max(0.1, Math.round((G.d + X.noise(0.04)) * 10) / 10), D = d * kk, Dt = G.d * kk, az = Math.round(G.az + X.noise(0.5)), err = (D - Dt) / Dt * 100;
        last = { d, D, az, Dt }; X.row([nm, scF(+X.p.sc), d, +D.toFixed(3), (az + 360) % 360, +Dt.toFixed(3), +err.toFixed(2)]); X.plot(SCS.indexOf(+X.p.sc), d, +D.toFixed(3));
        [1, 2, 3, 4].forEach(X.step); if (X.rows.length >= 3) X.step(6);
        X.result(`${nm}: зураг дээр <b>d = ${d.toFixed(1)} см</b>. Масштаб ${scF(+X.p.sc)} тул D = ${d.toFixed(1)} см × ${sp3(+X.p.sc)} = ${sp3(d * +X.p.sc)} см = <b>${D.toFixed(kk < 1 ? 2 : 1)} км</b>. Азимут A→B = <b>${(az + 360) % 360}°</b>, буцах азимут ${(az + 180) % 360}°. ${G.d > 66 ? "Зай шугамнаас урт тул хоёр хэсэгчлэн хэмжив. " : ""}Шугамын ±0.5 мм-ийн алдаа газар дээр ±${(0.05 * kk * 1000).toFixed(0)} м болно.`);
      } else if (k === "coord") {
        const [la, lo] = ll(G.ax, G.ay), [lb, lob] = ll(G.bx, G.by); coordDone = true; X.step(5);
        X.result(`<b>A · ${PL[X.p.a][0]}:</b> ${dms(la)} х.ө., ${dms(lo)} з.у.<br><b>B · ${PL[X.p.b][0]}:</b> ${dms(lb)} х.ө., ${dms(lob)} з.у.<br>Өргөргийн зөрүү Δφ = ${(Math.abs(lb - la) * 60).toFixed(1)}′ → ${(Math.abs(lb - la) * 111.2).toFixed(2)} км (хойд–өмнөд); уртрагийн зөрүү Δλ = ${(Math.abs(lob - lo) * 60).toFixed(1)}′ → ${(Math.abs(lob - lo) * 111.32 * Math.cos(LAT0 * D2R)).toFixed(2)} км (зүүн–баруун).`);
      } else if (k === "check") {
        const [la, lo] = ll(G.ax, G.ay), [lb, lob] = ll(G.bx, G.by), f1 = la * D2R, f2 = lb * D2R, h = Math.sin((f2 - f1) / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin((lob - lo) * D2R / 2) ** 2, Dh = 2 * 6371 * Math.asin(Math.sqrt(h));
        X.step(6);
        X.result(`Координатаас (гаверсинусын томьёо, R = 6371 км) тооцсон зай: <b>${Dh.toFixed(kk < 1 ? 2 : 1)} км</b>; зургийн жинхэнэ зай d·M = ${(G.d * kk).toFixed(kk < 1 ? 2 : 1)} км.${last ? ` Таны сүүлийн хэмжилт D = <b>${last.D.toFixed(kk < 1 ? 2 : 1)} км</b> (зөрүү ${Math.abs((last.D - last.Dt) / last.Dt * 100).toFixed(2)}%), азимут ${last.az}° (жинхэнэ ${G.az.toFixed(1)}°).` : " Эхлээд «Шугамаар хэмжих» товчоор хэмжилтээ хийнэ үү."} ${X.rows.length >= 2 ? "График дээр ижил масштабын цэгүүд нэг шулуунд оршино — түүний налалт нь M." : ""}`);
      }
    },
    tick(dt, t) {
      needle.rotation.y = 0.06 * Math.sin(t * 2.3) * Math.exp(-((t % 9) * 0.5)) + 0.01 * Math.sin(t * 0.7);
      if (g10(dt) && (dirty || dirtyMap)) { if (dirtyMap) drawMap(); place(); dirty = dirtyMap = false; }
    },
    read() { const G = geo(), k = kpc(), [la, lo] = ll(G.ax, G.ay), [lb, lob] = ll(G.bx, G.by);
      return [["Масштаб", scF(+X.p.sc)], ["1 см =", k >= 1 ? String(k) : String(k * 1000), k >= 1 ? "км" : "м"], ["d (зураг)", G.d.toFixed(1), "см"], ["D (газар)", (G.d * k).toFixed(k < 1 ? 2 : 1), "км"], ["Азимут A→B", G.az.toFixed(0), "°"], ["A өргөрөг", dms(la)], ["A уртраг", dms(lo)], ["B өргөрөг", dms(lb)], ["B уртраг", dms(lob)]]; },
    snap: () => ({ l: last, c: coordDone }),
    load(s) { if (!s) return; last = s.l || null; coordDone = !!s.c; dirty = dirtyMap = true; },
  };
};

/* ======================= map.contour — өндрийн шугам, профиль, налуу ======================= */
MAP.contour = (X) => {
  const T = X.T, EXT = 4, NG = 100, HB = 1150, HR = 600, S = 5, BX = -3.5, MX = 2.6, VS = 1.9;
  const Hf = (x, y) => 1250 + 430 * gs(x - 1.15, y - 2.75, 0.62) + 340 * gs(x - 2.95, y - 2.45, 0.55) + 170 * gs(x - 2.3, y - 0.75, 0.5) + 60 * gs(x - 0.5, y - 0.6, 0.6)
    - 70 * Math.exp(-((y - (1.55 + 0.28 * Math.sin(1.5 * x + 0.4))) ** 2) / 0.06) * (1 - 0.6 * gs(x - 2.3, y - 0.75, 0.6)) + 12 * Math.sin(3.1 * x + 1) * Math.cos(2.7 * y);
  const G = new Float32Array((NG + 1) ** 2); let hmin = 1e9, hmax = -1e9;
  for (let j = 0; j <= NG; j++) for (let i = 0; i <= NG; i++) { const h = Hf(i / NG * EXT, j / NG * EXT); G[j * (NG + 1) + i] = h; if (h < hmin) hmin = h; if (h > hmax) hmax = h; }
  const wy = (h) => 0.3 + (h - HB) / HR * VS;
  /* ---- 3D: газрын гадаргын блок ---- */
  const NS = 80, tg = new T.PlaneGeometry(S, S, NS, NS); tg.rotateX(-Math.PI / 2);
  { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, wy(Hf((p.getX(i) / S + 0.5) * EXT, (-p.getZ(i) / S + 0.5) * EXT))); tg.computeVertexNormals(); }
  const [tcv, tc] = canvas(512, 512), ttex = ctex(X, tcv), [bcv, bc] = canvas(256, 256);
  { const im = bc.createImageData(256, 256), d = im.data; // гипсометрийн өнгө + гэрэл сүүдэр
    for (let py = 0; py < 256; py++) for (let px = 0; px < 256; px++) { const x = px / 255 * EXT, y = (1 - py / 255) * EXT, h = Hf(x, y), gx = (Hf(x + 0.02, y) - h) / 20, gy = (Hf(x, y + 0.02) - h) / 20;
      const sh = clamp(0.92 + 1.1 * (-gx * 0.7 + gy * 0.7), 0.55, 1.25), [r, g, b] = hyps((h - 1180) / 540), o = (py * 256 + px) * 4; d[o] = clamp(r * sh, 0, 255); d[o + 1] = clamp(g * sh, 0, 255); d[o + 2] = clamp(b * sh, 0, 255); d[o + 3] = 255; }
    bc.putImageData(im, 0, 0); }
  const terr = X.add(new T.Mesh(tg, own(X, "#ffffff", { map: ttex, r: 0.92 })), BX, 0, 0); X.tag(terr, "Газрын гадаргын загвар — хоёр оргил, эмээл, голын хөндий (босоо масштаб ×2.5)");
  { // хажуугийн хана (зүсэлт)
    const pos = [], idx = [], put = (x, z) => { pos.push(x, wy(Hf((x / S + 0.5) * EXT, (-z / S + 0.5) * EXT)), z, x, 0, z); };
    const edge = (fx) => { const b = pos.length / 3; for (let i = 0; i <= NS; i++) { const [x, z] = fx(i / NS * S - S / 2); put(x, z); } for (let i = 0; i < NS; i++) { const a = b + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
    edge((u) => [u, S / 2]); edge((u) => [S / 2, -u]); edge((u) => [-u, -S / 2]); edge((u) => [-S / 2, u]);
    const sgeo = new T.BufferGeometry(); sgeo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); sgeo.setIndex(idx); sgeo.computeVertexNormals();
    X.tag(X.add(new T.Mesh(sgeo, own(X, "#9a7650", { r: 0.95, side: 1 })), BX, 0, 0), "Блокийн зүсэлт — чулуулгийн давхарга");
    X.add(X.rbox(S + 0.3, 0.06, S + 0.3, 0.03, "#3f3f46", { r: 0.6 }), BX, -0.0, 0);
  }
  const water = X.box(S - 0.03, 1, S - 0.03, own(X, "#38a3e8", { op: 0.5, r: 0.15 })); X.add(water, BX, 0.03, 0); water.renderOrder = 2; X.tag(water, "Усны түвшин — хэвтээ зүсэгч хавтгай");
  const bead = inst(X, new T.SphereGeometry(0.035, 8, 6), own(X, "#dc2626", { e: "#dc2626", ei: 0.4 }), 60), m4 = new T.Matrix4();
  const pA = X.add(pin(X, "#dc2626", "A цэг"), 0, 0, 0), pB = X.add(pin(X, "#2563eb", "B цэг"), 0, 0, 0), qA = X.add(pin(X, "#dc2626", "A цэг (зураг дээр)"), 0, 0, 0), qB = X.add(pin(X, "#2563eb", "B цэг (зураг дээр)"), 0, 0, 0);
  const lA = X.label("A", pA.children[1]), lB = X.label("B", pB.children[1]);
  /* ---- өндрийн шугамтай зураг + профилийн самбар ---- */
  X.add(X.rbox(S + 0.4, 0.06, S + 0.4, 0.03, "#8a6a45", { r: 0.7 }), MX, 0, 0.3);
  const MC = 800, [mcv, mc] = canvas(MC, MC), mtex = ctex(X, mcv);
  const sheet = X.add(flat(X, S, S, basic(X, { map: mtex })), MX, 0.066, 0.3); X.tag(sheet, "Өндрийн шугамтай байр зүйн зураг (1:8 000)");
  const bd = board(X, 4.9, 2.3, { px: 980, y: 1.25 }); X.add(bd.g, MX, 0, -3.0); X.tag(bd.g, "A–B шугамын дагуух өндрийн профиль");
  const lW = X.label("", [BX + 2.7, 1.2, 2.5], { cls: "big" });
  X.label("Газрын гадаргын загвар", [BX, 2.75, -2.2]); X.label("Өндрийн шугамтай зураг", [MX, 0.35, 2.9]);

  let dirty = true, sweep = false, prof = null;
  const g8 = gate(8);
  const levels = () => { const iv = +X.p.iv, out = []; for (let h = Math.ceil(hmin / iv) * iv; h <= hmax; h += iv) out.push(h); return out; };
  function profile() {
    const ax = +X.p.ax, ay = +X.p.ay, bx = +X.p.bx, by = +X.p.by, n = 80, d = Math.hypot(bx - ax, by - ay) * 1000, pts = []; let smax = 0;
    for (let i = 0; i <= n; i++) { const f = i / n; pts.push([f * d, Hf(lerp(ax, bx, f), lerp(ay, by, f))]); if (i) smax = Math.max(smax, Math.abs(pts[i][1] - pts[i - 1][1]) / Math.max(1e-6, d / n)); }
    const hA = pts[0][1], hB = pts[n][1], dh = hB - hA, sl = d > 1 ? dh / d : 0;
    return { pts, d, hA, hB, dh, sl, ang: Math.atan(sl) * R2D, smax, hi: Math.max(...pts.map((p) => p[1])), lo: Math.min(...pts.map((p) => p[1])) };
  }
  function redraw() {
    const lv = +X.p.lvl, iv = +X.p.iv, LV = levels(), idxIv = iv >= 50 ? iv * 2 : iv * 5; prof = profile();
    // 3D гадаргын текстур
    tc.drawImage(bcv, 0, 0, 512, 512); tc.lineWidth = 1.3; tc.strokeStyle = "rgba(92,52,20,.85)"; tc.beginPath(); for (const h of LV) contourPath(tc, G, NG, h, 512 / NG, 512 / NG); tc.stroke();
    tc.lineWidth = 4; tc.strokeStyle = "#0b5cad"; tc.beginPath(); contourPath(tc, G, NG, lv, 512 / NG, 512 / NG); tc.stroke(); ttex.needsUpdate = true;
    // цаасан зураг
    const c = mc, k = MC / NG, kx = MC / EXT; c.fillStyle = "#fbf7e9"; c.fillRect(0, 0, MC, MC);
    c.strokeStyle = "rgba(30,64,120,.3)"; c.lineWidth = 1; for (let i = 1; i < EXT; i++) { c.beginPath(); c.moveTo(i * kx, 0); c.lineTo(i * kx, MC); c.moveTo(0, i * kx); c.lineTo(MC, i * kx); c.stroke(); txt(c, i + " км", i * kx + 4, MC - 14, { f: F(15, 700), c: "#1e3a6a" }); }
    c.fillStyle = "rgba(56,163,232,.28)"; // усан дор орсон хэсэг
    for (let j = 0; j < NG; j += 1) for (let i = 0; i < NG; i += 1) if (G[j * (NG + 1) + i] < lv) c.fillRect(i * k, (NG - j - 1) * k, k + 0.5, k + 0.5);
    c.strokeStyle = "#2f7fd0"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 60; i++) { const x = i / 60 * EXT, y = 1.55 + 0.28 * Math.sin(1.5 * x + 0.4); i ? c.lineTo(x * kx, MC - y * kx) : c.moveTo(x * kx, MC - y * kx); } c.stroke();
    for (const pass of [0, 1, 2, 3]) { // 0: дээд түвшний бүдэг · 1: ердийн · 2: тод (индекс) · 3: усны түвшин
      c.beginPath(); c.lineWidth = pass === 2 ? 2.8 : pass === 3 ? 5 : 1.4; c.strokeStyle = pass === 0 ? "rgba(150,110,70,.3)" : pass === 3 ? "#0b5cad" : "#8a4b1c";
      if (pass === 3) contourPath(c, G, NG, lv, k, k); else for (const h of LV) { const idx = Math.round(h) % idxIv === 0; if (pass === 0 ? h > lv : (h <= lv && (pass === 2) === idx)) contourPath(c, G, NG, h, k, k); }
      c.stroke(); }
    for (const h of LV) if (Math.round(h) % idxIv === 0) { const i = Math.round(NG * 0.3); for (let j = 1; j < NG; j++) { const a = G[j * (NG + 1) + i], b = G[(j + 1) * (NG + 1) + i]; if ((a - h) * (b - h) < 0) { txt(c, String(h), i * k, (NG - j - 0.5) * k, { f: F(15, 800), c: "#6b3410", a: "center", halo: "#fbf7e9", hw: 6 }); } } }
    [[1.15, 2.75], [2.95, 2.45], [2.3, 0.75]].forEach(([x, y]) => { c.fillStyle = "#3f2a1a"; c.beginPath(); c.moveTo(x * kx, MC - y * kx - 9); c.lineTo(x * kx + 8, MC - y * kx + 6); c.lineTo(x * kx - 8, MC - y * kx + 6); c.closePath(); c.fill(); txt(c, Hf(x, y).toFixed(0), x * kx + 12, MC - y * kx - 2, { f: F(16, 800), c: "#3f2a1a", halo: "#fbf7e9" }); });
    const ax = +X.p.ax * kx, ay = MC - +X.p.ay * kx, bx = +X.p.bx * kx, by = MC - +X.p.by * kx;
    c.strokeStyle = "#dc2626"; c.lineWidth = 3.5; c.setLineDash([12, 7]); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.setLineDash([]);
    [[ax, ay, "A", "#dc2626"], [bx, by, "B", "#2563eb"]].forEach(([x, y, s, col]) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); txt(c, s, x + 13, y - 13, { f: F(24, 800), c: col, halo: "#fbf7e9", hw: 5 }); });
    c.strokeStyle = "#111827"; c.lineWidth = 6; c.strokeRect(3, 3, MC - 6, MC - 6);
    rr(c, 14, 14, 420, 40, 6); c.fillStyle = "rgba(255,255,255,.92)"; c.fill(); txt(c, `Огтлолын өндөр ${iv} м · масштаб 1:8 000`, 26, 35, { f: F(20, 800) });
    mtex.needsUpdate = true;
    // 3D: ус, зүү, профилийн шугам
    water.scale.y = Math.max(0.01, wy(lv) - 0.03); lW.set(`Түвшин ${lv.toFixed(0)} м`);
    const gw = (x, y) => [BX + (x / EXT - 0.5) * S, wy(Hf(x, y)), -(y / EXT - 0.5) * S], mw = (x, y) => [MX + (x / EXT - 0.5) * S, 0.07, 0.3 - (y / EXT - 0.5) * S];
    pA.position.set(...gw(+X.p.ax, +X.p.ay)); pB.position.set(...gw(+X.p.bx, +X.p.by)); qA.position.set(...mw(+X.p.ax, +X.p.ay)); qB.position.set(...mw(+X.p.bx, +X.p.by));
    for (let i = 0; i < 60; i++) { const f = (i + 0.5) / 60, [x, y, z] = gw(lerp(+X.p.ax, +X.p.bx, f), lerp(+X.p.ay, +X.p.by, f)); m4.makeTranslation(x, y + 0.03, z); bead.setMatrixAt(i, m4); } bead.instanceMatrix.needsUpdate = true;
    lA.set(`A · ${prof.hA.toFixed(0)} м`); lB.set(`B · ${prof.hB.toFixed(0)} м`);
    bd.scr.set((cc, W, H) => {
      txt(cc, "A–B шугамын өндрийн профиль", 18, 26, { f: F(26, 800) }); txt(cc, `Δh = ${sg(prof.dh, 0)} м · зай ${prof.d.toFixed(0)} м · налуу ${(prof.sl * 100).toFixed(1)}% (${prof.ang.toFixed(1)}°)`, W - 18, 26, { f: F(21, 700), c: "#b91c1c", a: "right" });
      gplot(cc, 8, 48, W - 16, H - 56, [{ pts: prof.pts, c: "#8a4b1c", w: 4, fill: "rgba(196,150,96,.45)" }], { yr: [1150, 1750], xr: [0, Math.max(100, prof.d)], xl: "A цэгээс зай, м", yl: "Өндөр, м", fs: 19, lines: [{ y: lv, n: `усны түвшин ${lv.toFixed(0)} м`, c: "#0b5cad" }] });
    });
  }
  const plotProf = () => { X.plotSet(0, prof.pts.filter((_, i) => i % 2 === 0).map(([d, h]) => [+d.toFixed(0), +h.toFixed(1)])); X.plotSet(1, [[0, +X.p.lvl], [+prof.d.toFixed(0), +X.p.lvl]]); };
  return {
    title: "Өндрийн шугам — гадаргын загвараас байр зүйн зураг, профиль, налуу",
    goal: "Гадаргыг тэнцүү өндрийн хэвтээ хавтгайгаар зүсэхэд өндрийн шугам (горизонталь) хэрхэн үүсэхийг ажиглаж, A–B шугамын дагуух профиль байгуулан налууг тооцоолох.",
    kit: ["Газрын гадаргын блок загвар 4 × 4 км (босоо масштаб ×2.5)", "Усны түвшин тохируулагч сав (зүсэгч хавтгай)", "Өндрийн шугамтай зураг 1:8 000", "Зүү A, B · профилийн самбар", "Шугам, миллиметрийн цаас"],
    theory: "<p><b>Өндрийн шугам (горизонталь)</b> — далайн түвшнээс ижил өндөртэй цэгүүдийг холбосон битүү муруй. Зэргэлдээ хоёр шугамын өндрийн зөрүүг <b>огтлолын өндөр h</b> гэнэ.</p><p>Шугамууд <b>ойрхон</b> бол хажуу эгц, <b>сийрэг</b> бол налуу. Битүү цагиргууд — толгой эсвэл хотгор; хоёр оргилын хоорондох «элсэн цаг» хэлбэр — <b>эмээл (хөтөл)</b>; гол руу V хэлбэрээр нугарсан шугам — хөндий (V-ийн үзүүр урсгалын эсрэг заана).</p><p><b>Налуу:</b> i = Δh / d (тоогоор буюу %), өнцөг α = arctg(Δh / d). Жишээ: Δh = 100 м, d = 500 м → i = 20%, α ≈ 11.3°.</p><p>Профиль байгуулахдаа A–B шугам горизонталь бүрийг огтлох цэгийн зай, өндрийг графикт буулгана.</p>",
    safety: "Блок загвар босоо чиглэлд 2.5 дахин сунгасан тул харагдах налуу бодит налуугаас эгц. Налууг заавал тоон утгаар (Δh / d) тооцно.",
    steps: ["Гадаргын загвар дээрх оргил, эмээл, хөндийг зураг дээрх дүрстэй харьцуулна", "Усны түвшинг өргөж, эргийн шугам бүр нэг өндрийн шугам болохыг ажиглана", "Огтлолын өндрийг өөрчилж, шугамын нягтрал хэрхэн өөрчлөгдөхийг тэмдэглэнэ", "A, B цэгийг сонгож профилийн шугам татна", "Профилийг байгуулж, хамгийн өндөр, нам цэгийг олно", "Δh, d-ээр налуу (%) ба өнцгийг тооцоолж бүртгэнэ"],
    params: [
      { k: "iv", n: "Огтлолын өндөр", opts: [[10, "10 м"], [20, "20 м"], [25, "25 м"], [50, "50 м"], [100, "100 м"]], v: 20 },
      { k: "lvl", n: "Усны түвшин (зүсэгч хавтгай)", u: "м", min: 1180, max: 1720, step: 10, v: 1400 },
      { k: "ax", n: "A: зүүн тийш", u: "км", min: 0.2, max: 3.8, step: 0.05, v: 1.15 },
      { k: "ay", n: "A: хойд зүг рүү", u: "км", min: 0.2, max: 3.8, step: 0.05, v: 2.75 },
      { k: "bx", n: "B: зүүн тийш", u: "км", min: 0.2, max: 3.8, step: 0.05, v: 2.3 },
      { k: "by", n: "B: хойд зүг рүү", u: "км", min: 0.2, max: 3.8, step: 0.05, v: 0.75 },
    ],
    actions: [{ k: "sweep", n: "Түвшинг өргөх", icon: "play", pri: true }, { k: "prof", n: "Профиль байгуулах", icon: "zap" }, { k: "rec", n: "Налуу бүртгэх", icon: "rec" }],
    chart: { x: "A цэгээс зай, м", y: "Өндөр, м", type: "line", series: [{ n: "Профиль", c: "#8a4b1c" }, { n: "Усны түвшин", c: "#0b5cad" }] },
    cols: ["A, м", "B, м", "Зай d, м", "Δh, м", "Налуу, %", "Өнцөг, °", "Хамгийн эгц, %"],
    view: { pos: [-0.5, 9.4, 12], target: [-0.5, 0.6, -0.4] },
    reset() { sweep = false; dirty = true; X.plotClear(); X.result(null); X.step(0); X.act("sweep", { n: "Түвшинг өргөх", icon: "play", on: false }); },
    onParam(k) { dirty = true; if (k === "iv") X.step(2); else if (k === "lvl") X.step(1); else X.step(3); },
    onAction(k) {
      if (k === "sweep") { sweep = !sweep; if (sweep && +X.p.lvl >= 1715) X.setParam("lvl", 1180); X.act("sweep", { n: sweep ? "Зогсоох" : "Түвшинг өргөх", icon: sweep ? "pause" : "play", on: sweep }); X.step(1); }
      else if (k === "prof") { prof = profile(); plotProf(); X.step(4);
        X.result(`A–B профиль: зай <b>${prof.d.toFixed(0)} м</b>, A = ${prof.hA.toFixed(0)} м, B = ${prof.hB.toFixed(0)} м; хамгийн өндөр цэг <b>${prof.hi.toFixed(0)} м</b>, хамгийн нам <b>${prof.lo.toFixed(0)} м</b>. Шугам ${Math.max(0, Math.round(Math.abs(prof.dh) / +X.p.iv))}+ горизонталийг огтолно (h = ${X.p.iv} м).`); }
      else if (k === "rec") { prof = profile(); plotProf(); X.row([+prof.hA.toFixed(0), +prof.hB.toFixed(0), +prof.d.toFixed(0), +prof.dh.toFixed(0), +(prof.sl * 100).toFixed(1), +prof.ang.toFixed(1), +(prof.smax * 100).toFixed(1)]); X.step(4); X.step(5);
        const a = Math.abs(prof.ang);
        X.result(`Налуу i = Δh / d = ${prof.dh.toFixed(0)} / ${prof.d.toFixed(0)} = <b>${(prof.sl * 100).toFixed(1)}%</b>, α = arctg(${prof.sl.toFixed(3)}) = <b>${prof.ang.toFixed(1)}°</b> (${a < 3 ? "бараг тэгш" : a < 8 ? "налуу" : a < 20 ? "нэлээд эгц" : "маш эгц"} хажуу). Замын дагуух хамгийн эгц хэсэг ${(prof.smax * 100).toFixed(0)}% (${(Math.atan(prof.smax) * R2D).toFixed(0)}°) — тэнд өндрийн шугамууд хамгийн нягт байна.`); }
    },
    tick(dt) {
      if (sweep) { const v = Math.min(1720, +X.p.lvl + dt * 55); X.p.lvl = v; dirty = true; if (v >= 1720) { sweep = false; X.setParam("lvl", 1720); X.act("sweep", { n: "Түвшинг өргөх", icon: "play", on: false }); X.result(`Усны түвшин ${hmin.toFixed(0)} м-ээс ${hmax.toFixed(0)} м хүртэл өргөгдөхөд эргийн шугам ${levels().length} удаа огтлолын өндрийн (${X.p.iv} м) үржвэрийг дайрч, тэр бүрд зураг дээр нэг өндрийн шугам үлдэв. Хамгийн сүүлд хоёр оргил тус тусдаа «арал» болж харагдана — тэдгээрийн хоорондох хамгийн нам цэг нь эмээл.`); } }
      if (g8(dt) && dirty) { dirty = false; if (sweep) X.setParam("lvl", Math.round(+X.p.lvl)); redraw(); }
    },
    read() { const p = prof || profile(); return [["Огтлолын өндөр", String(X.p.iv), "м"], ["Усны түвшин", (+X.p.lvl).toFixed(0), "м"], ["Өндрийн шугам", String(levels().length)], ["A", p.hA.toFixed(0), "м"], ["B", p.hB.toFixed(0), "м"], ["Зай", p.d.toFixed(0), "м"], ["Налуу", (p.sl * 100).toFixed(1), "%"], ["Өнцөг", p.ang.toFixed(1), "°"]]; },
    busy: () => sweep,
    snap: () => ({ s: sweep, l: +X.p.lvl }),
    load(s) { if (!s) return; sweep = !!s.s; if (s.l) X.p.lvl = s.l; dirty = true; X.act("sweep", { n: sweep ? "Зогсоох" : "Түвшинг өргөх", icon: sweep ? "pause" : "play", on: sweep }); },
  };
};

/* ======================= map.gis — давхарга, орон зайн шинжилгээ ======================= */
MAP.gis = (X) => {
  const T = X.T, N = 48, EXT = 12, CELL = EXT / N, PX = 8, CS = N * PX, S = 4.4, BX = -3.6;
  const RIV = [[[0, 7.5], [2.5, 6.6], [4.5, 6.9], [6.5, 5.2], [8.2, 4.6], [12, 3.2]], [[5.5, 12], [5.2, 9.5], [4.5, 6.9]]];
  const ROAD = [[[0, 2.2], [3.5, 3.0], [6, 3.2], [9, 5.8], [12, 6.6]], [[6, 3.2], [6.8, 0]], [[3.5, 3.0], [2.6, 5.8], [1.8, 9.2]]];
  const SET = [[6, 3.2, "Сумын төв"], [2.6, 5.8, "1-р баг"], [9.2, 5.9, "2-р баг"]];
  const dseg = (px, py, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, t = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(px - ax - vx * t, py - ay - vy * t); };
  const dpoly = (px, py, polys) => { let d = 1e9; for (const pl of polys) for (let i = 1; i < pl.length; i++) d = Math.min(d, dseg(px, py, pl[i - 1][0], pl[i - 1][1], pl[i][0], pl[i][1])); return d; };
  const elev = (x, y) => 1300 + 620 * gs(x - 9.3, y - 9.3, 2.0) + 420 * gs(x - 2.0, y - 10.4, 1.5) + 300 * gs(x - 10.6, y - 1.6, 1.3) + 16 * Math.sin(x * 1.3) * Math.cos(y * 1.1) - 40 * Math.exp(-(dpoly(x, y, RIV) ** 2) / 0.5);
  const el = new Float32Array(N * N), sl = new Float32Array(N * N), dR = new Float32Array(N * N), dD = new Float32Array(N * N), dS = new Float32Array(N * N), lu = new Uint8Array(N * N), pr = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL, k = j * N + i, h = elev(x, y);
    el[k] = h; sl[k] = Math.atan(Math.hypot(elev(x + 0.05, y) - elev(x - 0.05, y), elev(x, y + 0.05) - elev(x, y - 0.05)) / 100) * R2D;
    dR[k] = dpoly(x, y, RIV); dD[k] = dpoly(x, y, ROAD); dS[k] = Math.min(...SET.map((s) => Math.hypot(x - s[0], y - s[1])));
    pr[k] = ((x - 9.3) / 2.8) ** 2 + ((y - 9.4) / 2.4) ** 2 < 1 ? 1 : 0;
    lu[k] = dR[k] < 0.17 ? 3 : dS[k] < 0.45 ? 4 : h > 1470 + 40 * Math.sin(x * 2.1 + y) ? 1 : (dR[k] < 1.0 && sl[k] < 2.5) ? 2 : 0; }
  const LUC = ["#dbe3a0", "#3f8f4f", "#e9c858", "#5aa9e6", "#9ca3af"], LUN = ["Бэлчээр", "Ой", "Тариалан", "Ус", "Суурин"];
  const LAY = [["rel", "Гадарга, налуу"], ["lu", "Газар ашиглалт"], ["prot", "Тусгай хамгаалалттай газар"], ["riv", "Гол, ус"], ["road", "Авто зам"], ["set", "Суурин"]];
  const kp = (x, y) => [x / EXT * CS, (1 - y / EXT) * CS];
  /* ---- давхаргын канвас ---- */
  const lay = {};
  const sheetBg = (c, a = 0.16) => { c.clearRect(0, 0, CS, CS); c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(0, 0, CS, CS); c.strokeStyle = "rgba(15,23,42,.7)"; c.lineWidth = 3; c.strokeRect(1.5, 1.5, CS - 3, CS - 3); };
  const DRAW = {
    rel(c) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, [r, g, b] = hyps((el[k] - 1270) / 650), x = (i + 0.5) * CELL, y = (j + 0.5) * CELL, sh = clamp(0.95 + ((elev(x, y + 0.1) - elev(x + 0.1, y)) / 100) * 1.6, 0.6, 1.25); c.fillStyle = `rgb(${r * sh | 0},${g * sh | 0},${b * sh | 0})`; c.fillRect(i * PX, (N - 1 - j) * PX, PX, PX); } c.strokeStyle = "rgba(15,23,42,.7)"; c.lineWidth = 3; c.strokeRect(1.5, 1.5, CS - 3, CS - 3); },
    lu(c) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { c.fillStyle = LUC[lu[j * N + i]]; c.fillRect(i * PX, (N - 1 - j) * PX, PX, PX); } c.strokeStyle = "rgba(15,23,42,.7)"; c.lineWidth = 3; c.strokeRect(1.5, 1.5, CS - 3, CS - 3); },
    prot(c) { sheetBg(c); const [px, py] = kp(9.3, 9.4); c.save(); c.beginPath(); c.ellipse(px, py, 2.8 / EXT * CS, 2.4 / EXT * CS, 0, 0, TAU); c.fillStyle = "rgba(220,38,38,.3)"; c.fill(); c.clip(); c.strokeStyle = "rgba(185,28,28,.8)"; c.lineWidth = 2; for (let d = -CS; d < CS * 2; d += 12) { c.beginPath(); c.moveTo(d, 0); c.lineTo(d - CS, CS); c.stroke(); } c.restore(); c.strokeStyle = "#b91c1c"; c.lineWidth = 4; c.beginPath(); c.ellipse(px, py, 2.8 / EXT * CS, 2.4 / EXT * CS, 0, 0, TAU); c.stroke(); txt(c, "ТХГ", px, py, { f: F(26, 800), c: "#7f1d1d", a: "center", halo: "rgba(255,255,255,.8)" }); },
    riv(c) { sheetBg(c); c.strokeStyle = "#1d6fd0"; c.lineCap = "round"; RIV.forEach((pl, i) => { c.lineWidth = i ? 5 : 8; curve(c, pl.map(([x, y]) => kp(x, y))); c.stroke(); }); },
    road(c) { sheetBg(c); ROAD.forEach((pl, i) => { c.lineCap = "round"; c.strokeStyle = "#3f2a1a"; c.lineWidth = i ? 6 : 9; c.beginPath(); pl.forEach(([x, y], q) => { const [px, py] = kp(x, y); q ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); c.strokeStyle = i ? "#f2c230" : "#e2543a"; c.lineWidth = i ? 3 : 5; c.stroke(); }); },
    set(c) { sheetBg(c); SET.forEach(([x, y, n], i) => { const [px, py] = kp(x, y); c.fillStyle = "#111827"; c.beginPath(); c.arc(px, py, i ? 9 : 13, 0, TAU); c.fill(); c.fillStyle = "#fde047"; c.beginPath(); c.arc(px, py, i ? 4 : 6, 0, TAU); c.fill(); txt(c, n, px + 16, py - 14, { f: F(20, 800), halo: "rgba(255,255,255,.9)", hw: 5 }); }); },
  };
  /* ---- 3D: тавиур дээрх тунгалаг давхаргууд ---- */
  X.add(X.rbox(S + 0.5, 0.07, S + 0.5, 0.04, "#334155", { r: 0.6 }), BX, 0, 0);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => X.add(X.cyl(0.035, 0.035, 5.0, "#cbd5e1", { m: 0.85, r: 0.25, seg: 10 }), BX + sx * (S / 2 + 0.08), 0.05, sz * (S / 2 + 0.08)));
  LAY.forEach(([k, n], i) => { const [cv, c] = canvas(CS, CS); DRAW[k](c); const tex = ctex(X, cv), y = 1.0 + i * 0.6;
    const m = X.add(flat(X, S, S, basic(X, { map: tex, op: i < 2 ? 0.9 : 1, side: 1 })), BX, y, 0); m.renderOrder = 2 + i; X.tag(m, "Давхарга: " + n);
    lay[k] = { cv, m, lbl: X.label(n, [BX + S / 2 + 0.1, y + 0.05, S / 2]) }; });
  const [rcv, rc] = canvas(CS, CS), rtex = ctex(X, rcv);
  const resM = X.add(flat(X, S, S, basic(X, { map: rtex, tr: true, side: 1 })), BX, 4.72, 0); resM.renderOrder = 10; X.tag(resM, "Үр дүнгийн давхарга — бүх шалгуурт тэнцсэн нүднүүд");
  X.label("Үр дүн: тохиромжтой талбай", [BX + S / 2 + 0.1, 4.78, S / 2], { cls: "hot" });
  const [bcv, bc] = canvas(768, 768), btex = ctex(X, bcv);
  const base = X.add(flat(X, S, S, basic(X, { map: btex })), BX, 0.076, 0); X.tag(base, "Нийлмэл зураг — идэвхтэй давхаргууд давхцсан байдал");
  const flag = new T.Group(); X.add(flag, BX, 0.08, 0); flag.add(X.cyl(0.02, 0.02, 0.75, "#e5e7eb", { m: 0.7, seg: 8 })); const fl = X.box(0.34, 0.2, 0.02, "#f59e0b", { e: "#f59e0b", ei: 0.5 }); fl.position.set(0.17, 0.55, 0); flag.add(fl); X.tag(flag, "Санал болгож буй байршил");
  const lF = X.label("Санал болгох цэг", fl, { cls: "hot" });
  const mon = X.monitor({ w: 5.6, h: 3.6 }); X.add(mon.g, 4.1, 0, -0.9, -0.3); X.tag(mon.g, "Компьютер — GIS программ");
  const kb = X.add(X.rbox(2.6, 0.09, 0.85, 0.04, "#1f2937", { r: 0.5 }), 3.4, 0, 1.3, -0.3); X.tag(kb, "Гар");
  X.add(X.rbox(0.32, 0.1, 0.5, 0.1, "#e5e7eb", { r: 0.35 }), 5.4, 0, 0.9, -0.3);

  let ok = new Uint8Array(N * N), nOk = 0, scan = N, dirty = true, best = null, cnt = {};
  const g10 = gate(10);
  const cur = () => ({ rd: +X.p.rd, rv: +X.p.rv, sl: +X.p.sl, rel: !!X.p.rel, lu: !!X.p.lu, prot: !!X.p.prot, riv: !!X.p.riv, road: !!X.p.road, set: !!X.p.set });
  const pass = (k, P) => !(lu[k] >= 3 || (P.road && dD[k] > P.rd) || (P.riv && dR[k] < P.rv) || (P.rel && sl[k] > P.sl) || (P.prot && pr[k]) || (P.set && dS[k] > 4) || (P.lu && lu[k] !== 0));
  const count = (P) => { let n = 0; for (let k = 0; k < N * N; k++) if (pass(k, P)) n++; return n; };
  function analyse() {
    const P = cur(); nOk = 0; best = null; let bs = 1e9; cnt = { road: 0, riv: 0, rel: 0, prot: 0, set: 0, lu: 0 };
    for (let k = 0; k < N * N; k++) { ok[k] = pass(k, P) ? 1 : 0; if (dD[k] <= P.rd) cnt.road++; if (dR[k] >= P.rv) cnt.riv++; if (sl[k] <= P.sl) cnt.rel++; if (!pr[k]) cnt.prot++; if (dS[k] <= 4) cnt.set++; if (lu[k] === 0) cnt.lu++;
      if (ok[k]) { nOk++; const x = (k % N + 0.5) * CELL, y = ((k / N | 0) + 0.5) * CELL, sc = SET.reduce((s, q, i) => s + Math.hypot(x - q[0], y - q[1]) * (i ? 1 : 2), 0) + dD[k]; if (sc < bs) { bs = sc; best = [x, y]; } } }
  }
  function draw() {
    const P = cur();
    rc.clearRect(0, 0, CS, CS); rc.strokeStyle = "rgba(15,23,42,.7)"; rc.lineWidth = 3; rc.strokeRect(1.5, 1.5, CS - 3, CS - 3);
    for (let j = 0; j < N; j++) { if (N - 1 - j >= scan) continue; for (let i = 0; i < N; i++) if (ok[j * N + i]) { rc.fillStyle = "rgba(22,163,74,.88)"; rc.fillRect(i * PX, (N - 1 - j) * PX, PX, PX); rc.strokeStyle = "rgba(5,80,40,.9)"; rc.lineWidth = 1; rc.strokeRect(i * PX + 0.5, (N - 1 - j) * PX + 0.5, PX - 1, PX - 1); } }
    if (scan < N) { rc.fillStyle = "rgba(250,204,21,.9)"; rc.fillRect(0, scan * PX - 2, CS, 4); }
    rtex.needsUpdate = true;
    const comp = (c, s, x0, y0) => { c.fillStyle = "#eef2e6"; c.fillRect(x0, y0, s, s); for (const [k] of LAY) if (P[k]) { c.globalAlpha = k === "lu" && P.rel ? 0.6 : 1; c.drawImage(lay[k].cv, x0, y0, s, s); } c.globalAlpha = 1; c.drawImage(rcv, x0, y0, s, s);
      if (best && scan >= N) { const px = x0 + best[0] / EXT * s, py = y0 + (1 - best[1] / EXT) * s; c.strokeStyle = "#f59e0b"; c.lineWidth = 4; c.beginPath(); c.arc(px, py, 13, 0, TAU); c.stroke(); c.fillStyle = "#f59e0b"; c.beginPath(); c.arc(px, py, 4, 0, TAU); c.fill(); }
      c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.strokeRect(x0 + 1.5, y0 + 1.5, s - 3, s - 3); };
    comp(bc, 768, 0, 0); btex.needsUpdate = true;
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H); c.fillStyle = "#121b36"; c.fillRect(0, 0, W, 46); c.fillStyle = "#34d399"; c.fillRect(0, 46, W, 2);
    txt(c, "GIS — шинэ сургуулийн байршлын шинжилгээ", 16, 24, { f: F(23, 800), c: "#e2e8f0" }); txt(c, "12 × 12 км · нүд 250 м", W - 16, 24, { f: F(18, 700), c: "#34d399", a: "right" });
    const ms = H - 70; comp(c, ms, 14, 58);
    const x0 = ms + 34, rows = [["road", `Зам ≤ ${P.rd.toFixed(1)} км`, cnt.road], ["riv", `Гол ≥ ${P.rv.toFixed(2)} км`, cnt.riv], ["rel", `Налуу ≤ ${P.sl.toFixed(0)}°`, cnt.rel], ["prot", "ТХГ-ын гадна", cnt.prot], ["set", "Суурин ≤ 4 км", cnt.set], ["lu", "Зөвхөн бэлчээр", cnt.lu]];
    txt(c, "Шалгуур (давхарга)", x0, 78, { f: F(19, 800), c: "#94a3b8" }); txt(c, "тэнцсэн нүд", W - 16, 78, { f: F(16, 700), c: "#94a3b8", a: "right" });
    rows.forEach(([k, n, v], i) => { const y = 112 + i * 40; c.fillStyle = P[k] ? "#0f2a22" : "#161d33"; rr(c, x0 - 8, y - 17, W - x0 - 6, 34, 6); c.fill(); c.fillStyle = P[k] ? "#34d399" : "#475569"; c.beginPath(); c.arc(x0 + 8, y, 7, 0, TAU); c.fill(); txt(c, n, x0 + 26, y, { f: F(19, 700), c: P[k] ? "#e2e8f0" : "#64748b" }); txt(c, P[k] ? `${v} (${(v / N / N * 100).toFixed(0)}%)` : "унтраалттай", W - 18, y, { f: F(17, 700), c: P[k] ? "#a7f3d0" : "#64748b", a: "right" }); });
    const yb = 372; c.fillStyle = "#0f1730"; rr(c, x0 - 8, yb, W - x0 - 6, 150, 10); c.fill(); c.strokeStyle = "#26335a"; c.lineWidth = 2; c.stroke();
    txt(c, "Бүх шалгуурт тэнцсэн", x0 + 6, yb + 24, { f: F(18, 700), c: "#94a3b8" });
    txt(c, `${(nOk * CELL * CELL).toFixed(2)} км²`, x0 + 6, yb + 68, { f: F(44, 800), c: "#4ade80" });
    txt(c, `${nOk} нүд · нийт талбайн ${(nOk / N / N * 100).toFixed(1)}%`, x0 + 6, yb + 118, { f: F(19, 700), c: "#e2e8f0" });
    LUC.forEach((col, i) => { c.fillStyle = col; c.fillRect(x0 + (i % 3) * 132, 548 + (i / 3 | 0) * 30, 20, 20); txt(c, LUN[i], x0 + 26 + (i % 3) * 132, 558 + (i / 3 | 0) * 30, { f: F(16, 700), c: "#cbd5e1" }); });
    c.fillStyle = "rgba(22,163,74,.9)"; c.fillRect(x0 + 264, 578, 20, 20); txt(c, "Тохиромжтой", x0 + 290, 588, { f: F(16, 700), c: "#cbd5e1" });
    if (scan < N) txt(c, `Шинжилж байна… ${(scan / N * 100).toFixed(0)}%`, x0, H - 24, { f: F(19, 800), c: "#fde047" }); else if (best) txt(c, `Санал болгох цэг: ${best[0].toFixed(1)} км З, ${best[1].toFixed(1)} км Х`, x0, H - 24, { f: F(17, 700), c: "#fbbf24" });
    mon.refresh();
    for (const [k] of LAY) { lay[k].m.visible = P[k]; lay[k].lbl.show(P[k]); }
    flag.visible = !!best && scan >= N; lF.show(flag.visible); if (best) flag.position.set(BX + (best[0] / EXT - 0.5) * S, 0.08, -(best[1] / EXT - 0.5) * S);
  }
  const concl = () => { const a = nOk * CELL * CELL; return `Идэвхтэй шалгуураар <b>${nOk} нүд = ${a.toFixed(2)} км²</b> (нийт 144 км²-ийн <b>${(nOk / N / N * 100).toFixed(1)}%</b>) тохиромжтой. ${best ? `Сумын төв, багуудад хамгийн ойр тохиромжтой цэг: зүүн тийш ${best[0].toFixed(1)} км, хойш ${best[1].toFixed(1)} км.` : "Нэг ч нүд тэнцсэнгүй — шалгуураа сулруулна уу."} Давхаргыг унтраахад тухайн шалгуур тооцогдохгүй тул талбай өснө.`; };
  return {
    title: "GIS давхарга — шинэ сургуулийн байршлыг орон зайн шинжилгээгээр сонгох",
    goal: "Газарзүйн мэдээллийн системийн (GIS) давхаргуудыг давхцуулж, зам, гол, налуу, хамгаалалттай газрын шалгуураар шинэ сургууль барихад тохиромжтой талбайг тодорхойлох.",
    kit: ["Растер давхарга: гадарга/налуу, газар ашиглалт (нүд 250 м)", "Вектор давхарга: гол, авто зам, суурин, тусгай хамгаалалттай газар (ТХГ)", "Тунгалаг хальсан зургийн тавиур", "GIS программтай компьютер"],
    theory: "<p><b>GIS</b> нь нэг нутгийн мэдээллийг сэдэвчилсэн <b>давхарга</b>-аар хадгалж, тэдгээрийг давхцуулан шинжилдэг. <b>Растер</b> — тэнцүү нүднүүдийн тор (нүд бүр нэг утга); <b>вектор</b> — цэг, шугам, талбай.</p><p><b>Буфер:</b> объектоос тогтоосон зайн доторх бүс (замаас ≤ X км, голоос ≥ Y км — үерийн аюулгүй зай).</p><p><b>Налуу:</b> α = arctg(√((∂h/∂x)² + (∂h/∂y)²)) — өндрийн растераас тооцно.</p><p><b>Давхцуулалт (overlay):</b> нүд бүрд шалгуур бүрийн үнэн/худал утгыг логик <b>БА</b>-аар нэгтгэнэ. Талбай = тэнцсэн нүдний тоо × (0.25 км)².</p>",
    safety: "Шинжилгээний үр дүн өгөгдлийн нарийвчлалаас (нүдний хэмжээ 250 м) хамаарна. Бодит шийдвэр гаргахад газар дээрх судалгаа, иргэдийн санал заавал хэрэгтэй.",
    steps: ["Давхарга бүрийг асааж, унтрааж юу дүрсэлснийг танина", "Шалгуурын босгыг тохируулна: замаас хол байх дээд зай, голоос аюулгүй зай, налуу", "«Шинжилгээ хийх» — нүд бүрийг шалгуураар шүүнэ", "Тохиромжтой талбай, эзлэх хувийг бүртгэнэ", "Нэг давхаргыг унтрааж үр дүн хэрхэн өөрчлөгдөхийг харьцуулна", "Замын зайн босгоос талбай хэрхэн хамаарахыг графикаар судална"],
    params: [
      { k: "rd", n: "Замаас хол байх дээд зай", u: "км", min: 0.25, max: 5, step: 0.25, v: 1.5 },
      { k: "rv", n: "Голоос аюулгүй зай (доод)", u: "км", min: 0, max: 3, step: 0.25, v: 0.5 },
      { k: "sl", n: "Налуугийн дээд хязгаар", u: "°", min: 1, max: 15, step: 0.5, v: 4 },
      ...LAY.map(([k, n]) => ({ k, n: "Давхарга: " + n, bool: true, v: true })),
    ],
    actions: [{ k: "run", n: "Шинжилгээ хийх", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "sens", n: "Босгын нөлөө", icon: "zap" }],
    chart: { x: "Зам хүртэлх зайн босго, км", y: "Тохиромжтой талбай, км²", type: "both", series: [{ n: "Одоогийн шалгуур", c: "#16a34a" }, { n: "ТХГ тооцохгүй", c: "#dc2626" }] },
    cols: ["Зам ≤, км", "Гол ≥, км", "Налуу ≤, °", "Давхарга", "Нүд", "Талбай, км²", "Хувь, %"],
    view: { pos: [0.6, 7.8, 14.4], target: [0.1, 2.3, 0] },
    reset() { scan = N; analyse(); dirty = true; X.plotClear(); X.result(null); },
    onParam(k) { analyse(); scan = N; dirty = true; X.step(LAY.some((l) => l[0] === k) ? 0 : 1); if (LAY.some((l) => l[0] === k) && X.rows.length) X.step(4); },
    onAction(k) {
      if (k === "run") { analyse(); scan = 0; dirty = true; X.step(2); X.result(null); }
      else if (k === "rec") { scan = N; analyse(); dirty = true; const P = cur(); X.row([P.rd, P.rv, P.sl, LAY.filter(([q]) => P[q]).length + "/6", nOk, +(nOk * CELL * CELL).toFixed(2), +(nOk / N / N * 100).toFixed(1)]); X.step(3); X.result(concl()); }
      else if (k === "sens") { const P = cur(), a = [], b = []; for (let r = 0.25; r <= 5.001; r += 0.25) { a.push([r, +(count({ ...P, road: true, rd: r }) * CELL * CELL).toFixed(2)]); b.push([r, +(count({ ...P, road: true, rd: r, prot: false }) * CELL * CELL).toFixed(2)]); }
        X.plotSet(0, a); X.plotSet(1, b); X.step(5);
        X.result(`Замын буферийг 0.25 км-ээс 5 км хүртэл өргөтгөхөд тохиромжтой талбай <b>${a[0][1]} → ${a[a.length - 1][1]} км²</b> болж өснө, гэхдээ бусад шалгуур (налуу, гол, ТХГ) хязгаарлах тул ханана. ТХГ-ыг тооцохгүй бол ${b[b.length - 1][1]} км² — зөрүү ${(b[b.length - 1][1] - a[a.length - 1][1]).toFixed(2)} км² нь хамгаалалтад үлдэх газар.`); }
    },
    tick(dt) {
      if (scan < N) { scan = Math.min(N, scan + dt * 20); dirty = true; if (scan >= N) X.result(concl()); }
      if (g10(dt) && dirty) { dirty = false; draw(); }
    },
    read: () => [["Тохиромжтой нүд", String(nOk)], ["Талбай", (nOk * CELL * CELL).toFixed(2), "км²"], ["Эзлэх хувь", (nOk / N / N * 100).toFixed(1), "%"], ["Идэвхтэй давхарга", LAY.filter(([q]) => X.p[q]).length + " / 6"], ["Санал болгох цэг", best ? `${best[0].toFixed(1)}; ${best[1].toFixed(1)}` : "—", best ? "км" : ""]],
    busy: () => scan < N,
    snap: () => ({ s: +scan.toFixed(1) }),
    load(s) { analyse(); scan = s && s.s != null ? s.s : N; dirty = true; },
  };
};

/* ======================= weather.station — цаг уурын станцын хоногийн ажиглалт ======================= */
WEA.station = (X) => {
  const T = X.T, GY = 0.06, T0 = 16.2, T1 = 17.4, OBS = [2, 5, 8, 11, 14, 17, 20, 23];
  // [нэр, T дундаж, далайц, шүүдэр цэг, нар мандах, жаргах, даралт, аадрын тунадас мм] — Улаанбаатар (1350 м)
  const SEAS = { sum: ["Зун (7-р сар)", 18.5, 7, 8.5, 5.1, 20.9, 861, 7.6], spr: ["Хавар (4-р сар)", 2.5, 8, -9, 6.3, 19.6, 864, 2.4], aut: ["Намар (10-р сар)", 0.5, 7.5, -8, 7.3, 18.2, 868, 1.8], win: ["Өвөл (1-р сар)", -21.5, 5.5, -27, 8.6, 17.3, 873, 0.6] };
  const es = (t) => 6.112 * Math.exp(17.62 * t / (243.12 + t)); // Магнусын томьёо, гПа
  const DIRN = ["Х", "ЗХ", "З", "ЗӨ", "Ө", "БӨ", "Б", "БХ"], dirN = (d) => DIRN[Math.round(d / 45) % 8];
  const ovl = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
  function wx(h) {
    const [, Tm, A, Td0, sr, ss, P0, Rt] = SEAS[X.p.seas] || SEAS.sum, rain = !!X.p.rain, tmin = sr + 0.4, tmax = 15;
    let Tt = h >= tmin && h <= tmax ? Tm - A * Math.cos(Math.PI * (h - tmin) / (tmax - tmin)) : Tm + A * Math.cos(Math.PI * ((h < tmin ? h + 24 : h) - tmax) / (24 - tmax + tmin));
    const w = rain ? sstep(T0, T0 + 0.4, h) * Math.exp(-Math.max(0, h - T0 - 0.4) / 2.5) : 0;
    const cl = rain ? sstep(T0 - 1.6, T0 - 0.3, h) * (1 - sstep(T1 + 0.2, T1 + 1.4, h)) : 0;
    Tt -= (Tm > 10 ? 4.5 : 2) * w + cl;
    const Td = Math.min(Td0 + 1.2 * Math.sin(TAU * (h - 9) / 24) + (Tm > 10 ? 3.5 : 1.5) * w, Tt - 0.4);
    const P = P0 + 0.8 * Math.cos(TAU * (h - 10) / 12) - (rain ? 2.6 * sstep(T0 - 3.5, T0, h) * (1 - sstep(T1, T1 + 2.5, h)) : 0);
    const e = es(Td), RH = clamp(100 * e / es(Tt), 3, 99);
    let lo = Td - 1, hi = Tt; for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; if (es(m) - 6.62e-4 * P * (Tt - m) > e) hi = m; else lo = m; }
    const up = h > sr && h < ss, sun = up ? Math.sin(Math.PI * (h - sr) / (ss - sr)) : 0;
    const inten = rain && h > T0 && h < T1 ? Math.sin(Math.PI * (h - T0) / (T1 - T0)) ** 1.3 : 0;
    const v = Math.max(0.3, 1.3 + 2.8 * sun ** 0.8 + (rain ? 6.5 * Math.exp(-(((h - T0 - 0.15) / 0.45) ** 2)) : 0) + 0.5 * Math.sin(h * 2.9) + 0.3 * Math.sin(h * 7.3 + 1));
    const dir = (315 + 22 * Math.sin(h / 2.7) - 70 * w + 360) % 360;
    const sunH = Math.max(0, Math.min(h, ss) - sr) - (rain ? ovl(sr, Math.min(h, ss), T0 - 1, T1 + 0.8) : 0);
    return { T: Tt, Tw: (lo + hi) / 2, Td, RH, P, v, dir, R: rain ? Rt * sstep(T0, T1, h) : 0, sun, up, cl, inten, sunH, sr, ss, snow: Tm < -5 };
  }
  const rhCalc = (t, tw, P) => clamp(100 * (es(tw) - 6.62e-4 * P * (t - tw)) / es(t), 1, 100);

  /* ---- 3D: талбай, үүр, шон, барометр, тунадас хэмжигч, нарны бичигч ---- */
  X.add(X.rbox(15.2, GY, 6.4, 0.03, "#7fae56", { r: 0.98 }), 0, 0, 0);
  const W = "#f8fafc";
  // Стивенсоны үүр
  const sv = new T.Group(); X.add(sv, -5.1, GY, -0.2); X.tag(sv, "Цаг уурын үүр (Стивенсон) — термометрийг нарны шууд цацраг, бороонос хамгаална; газраас 2 м өндөрт");
  [[-0.66, -0.42], [0.66, -0.42], [-0.66, 0.42], [0.66, 0.42]].forEach(([x, z]) => { const l = X.cyl(0.045, 0.045, 1.5, W, { seg: 8 }); l.position.set(x, 0, z); sv.add(l); });
  const bx = (w, h, d, x, y, z, c = W) => { const m = X.box(w, h, d, c, { r: 0.6 }); m.position.set(x, y, z); sv.add(m); return m; };
  bx(1.56, 0.06, 1.08, 0, 1.5, 0); bx(1.56, 0.06, 1.08, 0, 2.86, 0); bx(1.56, 1.36, 0.05, 0, 1.5, -0.52, "#eef2f7"); bx(0.05, 1.36, 1.08, -0.76, 1.5, 0); bx(0.05, 1.36, 1.08, 0.76, 1.5, 0);
  for (let i = 0; i < 7; i++) [-0.8, 0.8].forEach((x) => { const s = bx(0.09, 0.025, 1.04, x, 1.62 + i * 0.18, 0, "#e2e8f0"); s.rotation.z = x < 0 ? 0.6 : -0.6; });
  const roof = bx(1.95, 0.07, 1.5, 0, 2.98, 0.02); roof.rotation.x = 0.1;
  [-1, 1].forEach((s) => { const d = new T.Group(); d.position.set(s * 0.76, 1.53, 0.54); d.rotation.y = s * 1.95; sv.add(d); const p = X.box(0.74, 1.3, 0.04, W); p.position.set(-s * 0.37, 0, 0); d.add(p); for (let i = 0; i < 6; i++) { const q = X.box(0.66, 0.03, 0.05, "#dbe2ea"); q.position.set(-s * 0.37, 0.12 + i * 0.2, -0.02); d.add(q); } });
  const [scv, sc] = canvas(64, 320); sc.fillStyle = "#fffdf0"; sc.fillRect(0, 0, 64, 320); sc.strokeStyle = "#111827";
  for (let t = -40; t <= 40; t += 5) { const y = 310 - (t + 40) / 80 * 300; sc.lineWidth = t % 10 === 0 ? 2 : 1; sc.beginPath(); sc.moveTo(40, y); sc.lineTo(t % 10 === 0 ? 62 : 54, y); sc.stroke(); if (t % 20 === 0) txt(sc, String(t), 36, y, { f: F(15, 800), a: "right" }); }
  const stex = ctex(X, scv), colM = own(X, "#dc2626", { e: "#dc2626", ei: 0.35, r: 0.3 });
  const thermo = (x, wet) => { const g = new T.Group(); g.position.set(x, 1.62, -0.3); sv.add(g);
    g.add(X.box(0.26, 1.12, 0.03, "#e5e7eb")); const sp = new T.Mesh(new T.PlaneGeometry(0.22, 1.07), basic(X, { map: stex })); sp.position.set(0, 0.56, 0.02); g.add(sp);
    const tube = X.cyl(0.03, 0.03, 1.0, X.glass(), { seg: 10 }); tube.position.set(0.06, 0.04, 0.06); tube.renderOrder = 2; g.add(tube);
    const colG = new T.BoxGeometry(0.03, 1, 0.03); colG.translate(0, 0.5, 0); const col = new T.Mesh(colG, colM); col.position.set(0.06, 0.04, 0.06); g.add(col);
    const bulb = X.sphere(0.06, wet ? "#f8fafc" : "#dc2626", { seg: 12 }); bulb.position.set(0.06, 0.0, 0.06); g.add(bulb);
    if (wet) { const cup = X.cyl(0.1, 0.08, 0.1, "#60a5fa", { op: 0.8 }); cup.position.set(0.06, -0.12, 0.06); g.add(cup); }
    X.tag(g, wet ? "Нойтон термометр — булцууг нойтон даавуугаар ороосон; ууршилтаар хөрнө" : "Хуурай термометр — агаарын температур"); return col; };
  const cDry = thermo(-0.32, false), cWet = thermo(0.32, true);
  const lT = X.label("", [-5.1, 3.55, 0.3], { cls: "big" });
  // шон: аяган анемометр + салхин сэнс (флюгер)
  const mast = new T.Group(); X.add(mast, -1.7, GY, -0.9);
  mast.add(X.cyl(0.4, 0.45, 0.08, "#64748b", { m: 0.5 })); mast.add(X.cyl(0.05, 0.065, 4.5, "#cbd5e1", { m: 0.8, r: 0.3, seg: 12 }));
  const arm = X.cyl(0.035, 0.035, 2.0, "#cbd5e1", { m: 0.8, r: 0.3, seg: 8 }); arm.rotation.z = Math.PI / 2; arm.position.set(1.0, 4.4, 0); mast.add(arm);
  [-0.95, 0.95].forEach((x) => { const p = X.cyl(0.03, 0.03, 0.4, "#94a3b8", { m: 0.8, seg: 8 }); p.position.set(x, 4.4, 0); mast.add(p); });
  const hub = new T.Group(); hub.position.set(-0.95, 4.85, 0); mast.add(hub); hub.add(X.cyl(0.07, 0.07, 0.12, "#1f2937", { m: 0.5 })); X.tag(hub, "Аяган анемометр — эргэлтийн давтамж салхины хурдтай шууд хамааралтай");
  const cupG = new T.SphereGeometry(0.15, 14, 10, 0, Math.PI), cupM = own(X, "#111827", { r: 0.4, side: 1 });
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3, r = new T.Group(); r.rotation.y = a; hub.add(r); const s = X.cyl(0.018, 0.018, 0.48, "#475569", { m: 0.7, seg: 6 }); s.rotation.z = Math.PI / 2; s.position.set(0.24, 0.06, 0); r.add(s); const c = new T.Mesh(cupG, cupM); c.position.set(0.5, 0.06, 0); r.add(c); }
  const vane = new T.Group(); vane.position.set(0.95, 4.85, 0); mast.add(vane); X.tag(vane, "Салхин сэнс (флюгер) — үзүүр нь салхи үлээж буй зүг рүү заана");
  { const r = X.cyl(0.022, 0.022, 1.1, "#b91c1c", { m: 0.5, seg: 8 }); r.rotation.x = Math.PI / 2; vane.add(r); const tip = new T.Mesh(new T.ConeGeometry(0.08, 0.26, 12), X.mat("#b91c1c", { m: 0.5 })); tip.rotation.x = -Math.PI / 2; tip.position.z = -0.66; vane.add(tip); const fin = X.box(0.02, 0.34, 0.4, "#b91c1c"); fin.position.set(0, -0.17, 0.42); vane.add(fin); }
  { const cr = new T.Group(); cr.position.set(0.95, 4.55, 0); mast.add(cr); [0, 1].forEach((i) => { const r = X.cyl(0.015, 0.015, 0.9, "#64748b", { m: 0.7, seg: 6 }); r.rotation.x = Math.PI / 2; r.rotation.z = i * Math.PI / 2; cr.add(r); }); const n = X.text("Х", { w: 0.26, size: 60, color: "#b91c1c" }); n.position.set(0, 0.02, -0.58); cr.add(n); }
  const lV = X.label("", [-1.7, 5.6, -0.9], { cls: "big" });
  // анероид барометр
  const bar = new T.Group(); X.add(bar, 1.15, GY, 0.5); bar.add(X.rbox(1.1, 1.0, 0.8, 0.05, "#e2e8f0", { r: 0.6 })); X.tag(bar, "Анероид барометр — агаарын даралт (гПа)");
  const drum = X.cyl(0.62, 0.62, 0.24, "#b8892d", { m: 0.75, r: 0.3, seg: 36 }); drum.rotation.x = Math.PI / 2; drum.position.set(0, 1.66, -0.12); bar.add(drum);
  const [dcv, dc] = canvas(320, 320); dc.fillStyle = "#fffdf5"; dc.beginPath(); dc.arc(160, 160, 158, 0, TAU); dc.fill();
  for (let p = 840; p <= 890; p += 1) { const a = (p - 865) / 25 * 135 * D2R, r0 = p % 10 === 0 ? 118 : p % 5 === 0 ? 128 : 136; dc.strokeStyle = "#111827"; dc.lineWidth = p % 10 === 0 ? 3 : 1.2; dc.beginPath(); dc.moveTo(160 + Math.sin(a) * r0, 160 - Math.cos(a) * r0); dc.lineTo(160 + Math.sin(a) * 148, 160 - Math.cos(a) * 148); dc.stroke(); if (p % 10 === 0) txt(dc, String(p), 160 + Math.sin(a) * 96, 160 - Math.cos(a) * 96, { f: F(22, 800), a: "center" }); }
  txt(dc, "гПа", 160, 232, { f: F(22, 800), a: "center", c: "#64748b" });
  const dial = new T.Mesh(new T.CircleGeometry(0.57, 40), basic(X, { map: ctex(X, dcv) })); dial.position.set(0, 1.66, 0.125); bar.add(dial);
  const ndG = new T.BoxGeometry(0.03, 0.5, 0.012); ndG.translate(0, 0.2, 0); const nd = new T.Mesh(ndG, X.mat("#b91c1c")); nd.position.set(0, 1.66, 0.14); bar.add(nd);
  const lP = X.label("", [1.15, 2.6, 0.5], { cls: "big" });
  // тунадас хэмжигч
  const rg = X.vessel("cyl", { r: 0.3, h: 2.0, color: "#60a5fa", level: 0, marks: 20, every: 4, markLabels: (i) => i / 2 }); X.add(rg.g, 3.3, GY, 0.6); X.tag(rg.g, "Тунадас хэмжигч — 1 мм = 1 м² талбайд 1 л ус");
  const fun = X.lathe([[0.06, 0], [0.5, 0.36], [0.52, 0.37]], "#cbd5e1", { m: 0.7, r: 0.3 }); fun.material = own(X, "#cbd5e1", { m: 0.7, r: 0.3, side: 1 }); X.add(fun, 3.3, GY + 1.98, 0.6);
  const lR = X.label("", [3.3, 2.9, 0.6], { cls: "big" });
  // нарны гэрэлтэлтийн бичигч (Кэмпбелл–Стокс)
  const ss0 = new T.Group(); X.add(ss0, 5.5, GY, -0.5); ss0.add(X.cyl(0.3, 0.38, 1.2, W)); const bowl = X.cyl(0.46, 0.3, 0.14, "#b8892d", { m: 0.75, r: 0.3 }); bowl.position.y = 1.2; ss0.add(bowl);
  const gb = X.sphere(0.34, X.glass(), { seg: 24 }); gb.position.y = 1.72; gb.renderOrder = 2; ss0.add(gb);
  const card = new T.Mesh(new T.TorusGeometry(0.43, 0.035, 6, 24, Math.PI), X.mat("#b8892d", { m: 0.75, r: 0.3 })); card.position.set(0, 1.72, 0); card.rotation.x = -Math.PI / 2 - 0.5; ss0.add(card);
  X.tag(ss0, "Нарны гэрэлтэлтийн бичигч (Кэмпбелл–Стокс) — шилэн бөмбөлөг туузыг түлж нартай цагийг бичнэ");
  const lS = X.label("", [5.5, 2.5, -0.5]);
  const lg = X.device({ w: 2.0, h: 1.15, d: 0.9, screen: { w: 1.6, h: 0.56, px: 320 }, label: "АВТОМАТ СТАНЦ" }); X.add(lg.g, 5.3, GY, 2.0, -0.35); X.tag(lg.g, "Автомат бүртгэгч");
  // нар, үүл, бороо
  const sunM = X.add(X.sphere(0.5, own(X, "#fff3b0", { e: "#ffd34d", ei: 2.2 }), { seg: 18 }), 0, 5, -3.3); X.tag(sunM, "Нар — тэнгэрийн замаараа шилжинэ");
  const cloud = new T.Group(); X.add(cloud, 0, 6.0, -0.8); const cloudM = own(X, "#e5e7eb", { op: 0.93, r: 1 });
  [[0, 0, 0, 1.1], [1.2, -0.1, 0.2, 0.85], [-1.2, -0.12, -0.1, 0.9], [0.5, 0.35, -0.3, 0.8], [-0.5, 0.3, 0.3, 0.75], [2.1, -0.2, -0.1, 0.6], [-2.1, -0.22, 0.1, 0.62]].forEach(([x, y, z, r]) => { const s = new T.Mesh(new T.SphereGeometry(r, 14, 10), cloudM); s.position.set(x, y, z); s.scale.y = 0.62; cloud.add(s); });
  X.tag(cloud, "Борооны үүл (Cumulonimbus)");
  const NR = 150, rain = inst(X, new T.BoxGeometry(0.02, 0.2, 0.02), basic(X, { c: "#dbeafe", op: 0.85 }), NR), RP = Array.from({ length: NR }, () => ({ x: 0, y: -1, z: 0, v: 1 })), m4 = new T.Matrix4();

  let hr = 14, run = false, lastPlot = -1, nextObs = 0, cnt = 0, obs = [], spin = 0, dirty = true, sawRain = false;
  const g6 = gate(6), cdark = X.col("#6b7280"), clight = X.col("#eef2f7");
  function record(h, auto) {
    const w = wx(h), t = Math.round((w.T + X.noise(0.05)) * 10) / 10, tw = Math.min(t, Math.round((w.Tw + X.noise(0.05)) * 10) / 10), P = Math.round((w.P + X.noise(0.1)) * 10) / 10, v = Math.max(0, Math.round((w.v + X.noise(0.15)) * 10) / 10), rh = rhCalc(t, tw, P);
    X.row([hhmm(h), t, tw, +rh.toFixed(0), P, v, `${dirN(w.dir)} ${Math.round(w.dir / 10) * 10}°`, +w.R.toFixed(1)]); obs.push({ h, t, rh, v, P });
    X.step(1); X.step(2); X.step(3); if (w.R > 0.05) { sawRain = true; X.step(6); }
    if (!auto) X.result(`${hhmm(h)}: хуурай t = <b>${t.toFixed(1)} °C</b>, нойтон t′ = <b>${tw.toFixed(1)} °C</b> (зөрүү ${(t - tw).toFixed(1)} °C). e = E(t′) − A·P·(t − t′) = ${es(tw).toFixed(2)} − 0.000662·${P.toFixed(0)}·${(t - tw).toFixed(1)} = ${(es(tw) - 6.62e-4 * P * (t - tw)).toFixed(2)} гПа; E(t) = ${es(t).toFixed(2)} гПа → харьцангуй чийг <b>φ = ${rh.toFixed(0)}%</b>. Даралт ${P.toFixed(1)} гПа, салхи ${dirN(w.dir)} ${v.toFixed(1)} м/с, тунадас ${w.R.toFixed(1)} мм.`);
  }
  function finish() {
    run = false; X.act("play", { n: "Хоногийг гүйлгэх", icon: "play", on: false }); X.step(4); X.step(5);
    let tx = -99, tn = 99, hx = 0, hn = 0, vmax = 0; for (let h = 0; h <= 24; h += 0.25) { const w = wx(h); if (w.T > tx) { tx = w.T; hx = h; } if (w.T < tn) { tn = w.T; hn = h; } vmax = Math.max(vmax, w.v); }
    const m = obs.length ? obs.reduce((s, o) => s + o.t, 0) / obs.length : (tx + tn) / 2, mr = obs.length ? obs.reduce((s, o) => s + o.rh, 0) / obs.length : 0, e = wx(24);
    X.result(`<b>Хоногийн дүн (${SEAS[X.p.seas][0]}):</b> T<sub>их</sub> = <b>${tx.toFixed(1)} °C</b> (${hhmm(hx)}), T<sub>бага</sub> = <b>${tn.toFixed(1)} °C</b> (${hhmm(hn)}), хоногийн далайц ${(tx - tn).toFixed(1)} °C; ${obs.length} ажиглалтын дундаж T = ${m.toFixed(1)} °C, φ = ${mr.toFixed(0)}%. Салхины хамгийн их хурд ${vmax.toFixed(1)} м/с, тунадас <b>${e.R.toFixed(1)} мм</b>, нарны гэрэлтэлт ${e.sunH.toFixed(1)} ц. Температур нар мандахын өмнөхөн хамгийн бага, 15 цагийн орчим хамгийн их; харьцангуй чийг эсрэгээр өөрчлөгдөнө.${X.p.rain ? " Аадрын өмнө даралт буурч, орох үед салхи ширүүсэж, температур огцом унаж, чийг өснө." : ""}`);
  }
  return {
    title: "Цаг уурын станц — температур, чийг, даралт, салхи, тунадасны хоногийн ажиглалт",
    goal: "Цаг уурын талбайн багажуудаар агаарын температур, харьцангуй чийг (психрометрийн аргаар), даралт, салхины хурд чиглэл, тунадасыг хэмжиж, хоногийн явцыг тайлбарлах.",
    kit: ["Цаг уурын үүр, хуурай ба нойтон термометр (психрометр)", "Анероид барометр", "Аяган анемометр, салхин сэнс (флюгер)", "Тунадас хэмжигч (10 мм хүртэл)", "Нарны гэрэлтэлтийн бичигч", "Автомат бүртгэгч, ажиглалтын дэвтэр"],
    theory: "<p><b>Психрометрийн томьёо:</b> e = E(t′) − A·P·(t − t′), A = 6.62·10⁻⁴ °C⁻¹; харьцангуй чийг <b>φ = e / E(t) · 100%</b>. Ханасан уурын даралт (Магнус): E(t) = 6.112·exp(17.62·t / (243.12 + t)) гПа.</p><p>Агаар хуурай байх тусам нойтон термометрээс ус хурдан ууршиж, t − t′ зөрүү их болно.</p><p><b>Хоногийн явц:</b> температур нар мандахын өмнө хамгийн бага, 14–15 цагт хамгийн их. Усны уурын хэмжээ бараг тогтмол тул φ нь температурын эсрэг өөрчлөгдөнө (шөнө их, өдөр бага).</p><p><b>Даралт:</b> 1350 м өндөрт ≈ 865 гПа (далайн түвшинд 1013 гПа); 8 м өгсөхөд ≈ 1 гПа буурна. Олон улсын ажиглалтын хугацаа 3 цаг тутам (Улаанбаатарын цагаар 02, 05, … 23 цаг).</p><p>Салхины чиглэл — салхи <b>хаанаас</b> үлээж буйгаар нэрлэгдэнэ.</p>",
    safety: "Термометрийг нарны шууд тусгалд бүү гарга — заалт хэдэн градусаар их гарна. Нойтон термометрийн даавуу үргэлж чийгтэй байх ёстой. Аянгатай үед шонд бүү ойрт.",
    steps: ["Улирлаа сонгож, станцын багаж бүрийн зориулалттай танилцана", "Цагаа тохируулж, хуурай ба нойтон термометрийн заалтыг уншина", "Психрометрийн томьёогоор харьцангуй чийгийг тооцно", "Даралт, салхины хурд чиглэл, тунадсыг бүртгэнэ", "Хоногийг гүйлгэж, 3 цаг тутмын 8 ажиглалтыг хийнэ", "Температур, чийгийн хоногийн явцыг графикаас тайлбарлана", "Аадар орох үеийн огцом өөрчлөлтийг тэмдэглэнэ"],
    params: [
      { k: "seas", n: "Улирал", opts: Object.entries(SEAS).map(([k, v]) => [k, v[0]]), v: "sum" },
      { k: "h", n: "Цаг", u: "ц", min: 0, max: 24, step: 0.25, v: 14, fmt: (v) => hhmm(v) + " ·" },
      { k: "rain", n: "Үдээс хойш аадар (16–17 цаг)", bool: true, v: true },
    ],
    actions: [{ k: "play", n: "Хоногийг гүйлгэх", icon: "play", pri: true }, { k: "rec", n: "Ажиглалт бүртгэх", icon: "rec" }],
    chart: { x: "Цаг", y: "T, °C  ·  φ, %", type: "line", xr: [0, 24], series: [{ n: "T, °C", c: "#dc2626" }, { n: "φ, %", c: "#2563eb" }] },
    cols: ["Цаг", "t хуурай, °C", "t′ нойтон, °C", "φ, %", "P, гПа", "Салхи, м/с", "Чиглэл", "Тунадас, мм"],
    view: { pos: [0.2, 5.6, 13.6], target: [0.1, 2.5, 0] },
    reset() { hr = 14; run = false; lastPlot = -1; nextObs = 0; obs = []; dirty = true; sawRain = false; X.plotClear(); X.result(null); X.step(0); X.act("play", { n: "Хоногийг гүйлгэх", icon: "play", on: false }); for (const p of RP) p.y = -1; },
    onParam(k, v) { if (k === "h") { hr = +v; X.step(1); } else if (k === "seas") X.step(0); dirty = true; },
    onAction(k) {
      if (k === "play") {
        if (!run && (hr >= 23.99 || lastPlot < 0)) { hr = 0; lastPlot = -1; nextObs = 0; obs = []; X.plotClear(); X.clearRows(); X.result(null); }
        run = !run; X.act("play", { n: run ? "Зогсоох" : "Үргэлжлүүлэх", icon: run ? "pause" : "play", on: run });
      } else if (k === "rec") record(hr, false);
    },
    tick(dt, t) {
      if (run) {
        hr = Math.min(24, hr + dt * 1.6);
        while (lastPlot + 0.5 <= hr) { lastPlot = lastPlot < 0 ? 0 : lastPlot + 0.5; const w = wx(lastPlot); X.plot(0, lastPlot, +w.T.toFixed(2)); X.plot(1, lastPlot, +w.RH.toFixed(1)); }
        while (nextObs < OBS.length && OBS[nextObs] <= hr) record(OBS[nextObs++], true);
        dirty = true; if (hr >= 24) finish();
      }
      const w = wx(hr); spin += dt * w.v * 1.7; hub.rotation.y = -spin;
      vane.rotation.y = -(w.dir + 4 * Math.sin(t * 3.1) * Math.min(1, w.v / 4)) * D2R;
      // бороо / цас
      const act = Math.round(NR * w.inten), cx = cloud.position.x, vf = w.snow ? 1.6 : 9;
      for (let i = 0; i < NR; i++) { const p = RP[i];
        if (p.y > GY) p.y -= p.v * vf * dt; else if (i < act) { p.x = clamp(cx + (Math.random() - 0.5) * 9, -7.3, 7.3); p.z = (Math.random() - 0.5) * 6; p.y = 5.2 + Math.random() * 0.6; p.v = 0.8 + Math.random() * 0.4; } else p.y = -1;
        if (p.y > GY) { m4.makeScale(w.snow ? 2 : 1, w.snow ? 0.2 : 1, w.snow ? 2 : 1); m4.setPosition(p.x + (w.snow ? Math.sin(t * 2 + i) * 0.1 : 0), p.y, p.z); } else m4.makeScale(0, 0, 0);
        rain.setMatrixAt(i, m4); }
      rain.instanceMatrix.needsUpdate = true;
      if (g6(dt) && (dirty || run)) {
        dirty = false; if (run) X.setParam("h", Math.round(hr * 4) / 4);
        cDry.scale.y = 0.04 + clamp((w.T + 40) / 80, 0, 1) * 0.94; cWet.scale.y = 0.04 + clamp((w.Tw + 40) / 80, 0, 1) * 0.94;
        nd.rotation.z = -(w.P - 865) / 25 * 135 * D2R; rg.setLevel(clamp(w.R / 10, 0, 1));
        const a = Math.PI * (hr - w.sr) / (w.ss - w.sr); sunM.visible = w.up; sunM.position.set(-7.2 * Math.cos(a), 1.6 + 4.6 * Math.sin(a), -3.3);
        cloud.visible = w.cl > 0.02; cloud.position.x = lerp(-9.5, 9.5, clamp((hr - (T0 - 1.6)) / (T1 + 1.4 - (T0 - 1.6)), 0, 1)); cloud.scale.setScalar(0.5 + 0.6 * w.cl); cloudM.color.copy(clight).lerp(cdark, clamp(w.cl * 0.4 + w.inten * 0.6, 0, 1));
        lT.set(`t ${w.T.toFixed(1)} °C · t′ ${w.Tw.toFixed(1)} °C`); lV.set(`${dirN(w.dir)} · ${w.v.toFixed(1)} м/с`); lP.set(`${w.P.toFixed(1)} гПа`); lR.set(`${w.R.toFixed(1)} мм`); lS.set(`Нартай ${w.sunH.toFixed(1)} ц`);
        lg.scr.set([hhmm(hr), `${w.T.toFixed(1)}°C ${w.RH.toFixed(0)}%`]);
      }
    },
    read() { const w = wx(hr); return [["Цаг", hhmm(hr)], ["t хуурай", w.T.toFixed(1), "°C"], ["t′ нойтон", w.Tw.toFixed(1), "°C"], ["Чийг φ", w.RH.toFixed(0), "%"], ["Шүүдэр цэг", w.Td.toFixed(1), "°C"], ["Даралт", w.P.toFixed(1), "гПа"], ["Салхи", `${dirN(w.dir)} ${w.v.toFixed(1)}`, "м/с"], ["Тунадас", w.R.toFixed(1), "мм"], ["Нарны гэрэлтэлт", w.sunH.toFixed(1), "ц"]]; },
    busy: () => run,
    snap: () => ({ h: +hr.toFixed(2), r: run, lp: lastPlot, no: nextObs }),
    load(s) { if (!s) return; hr = s.h ?? hr; run = !!s.r; lastPlot = s.lp ?? -1; nextObs = s.no || 0; dirty = true; X.act("play", { n: run ? "Зогсоох" : "Хоногийг гүйлгэх", icon: run ? "pause" : "play", on: run }); },
  };
};

/* ======================= weather.data — климатограмм, уур амьсгалын ангилал ======================= */
WEA.data = (X) => {
  const T = X.T;
  // [нэр, өргөрөг, өндөр м, сарын дундаж T °C ×12, сарын тунадас мм ×12] — олон жилийн дундажтай ойролцоо
  const ST = {
    ub: ["Улаанбаатар", 47.9, 1350, [-21.6, -16.6, -7.4, 2.0, 10.1, 15.7, 18.2, 16.0, 9.6, 0.5, -11.9, -19.0], [2, 3, 4, 10, 21, 46, 64, 70, 27, 10, 6, 4]],
    dz: ["Даланзадгад", 43.6, 1465, [-14.5, -10.3, -2.5, 6.5, 14.5, 20.1, 22.3, 20.3, 13.9, 5.3, -4.8, -12.3], [1, 2, 3, 5, 11, 24, 35, 34, 13, 4, 2, 1]],
    mr: ["Мөрөн", 49.6, 1285, [-22.5, -17.5, -7.0, 2.5, 9.6, 15.5, 17.2, 14.8, 8.3, 0.0, -11.5, -19.8], [2, 2, 4, 9, 20, 48, 76, 66, 25, 8, 4, 4]],
    hv: ["Ховд", 48.0, 1405, [-24.3, -19.0, -7.5, 4.0, 12.2, 17.8, 19.6, 17.5, 11.1, 2.2, -9.5, -20.0], [1, 1, 3, 6, 10, 24, 34, 26, 10, 4, 2, 2]],
    ld: ["Лондон", 51.5, 25, [5.2, 5.3, 7.6, 9.9, 13.3, 16.5, 18.7, 18.5, 15.7, 12.0, 8.0, 5.5], [55, 41, 42, 44, 49, 45, 45, 50, 49, 69, 59, 55]],
    sg: ["Сингапур", 1.4, 15, [26.5, 27.1, 27.5, 28.0, 28.3, 28.3, 27.9, 27.9, 27.6, 27.6, 27.0, 26.4], [235, 113, 170, 155, 171, 132, 146, 148, 157, 155, 254, 333]],
    ca: ["Каир", 30.1, 75, [14.0, 15.1, 17.6, 21.5, 24.9, 27.0, 28.4, 28.2, 26.6, 23.3, 19.5, 15.4], [5, 4, 4, 1, 0.5, 0, 0, 0, 0, 1, 4, 6]],
    sy: ["Сидней", -33.9, 40, [22.5, 22.4, 21.3, 18.8, 15.9, 13.4, 12.5, 13.7, 16.0, 18.1, 19.7, 21.6], [102, 117, 131, 127, 102, 128, 97, 82, 69, 77, 84, 77]],
  };
  const KN = { BWk: "Сэрүүн цөл", BWh: "Халуун цөл", BSk: "Сэрүүн хуурай хээр", BSh: "Халуун хагас цөл", Af: "Экваторын чийглэг ой", Am: "Халуун орны муссон", Aw: "Саванна", ET: "Тундр", EF: "Мөнх мөс" };
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  function stats(k) {
    const [n, lat, alt, Tm, Pm] = ST[k], Ta = sum(Tm) / 12, Pa = sum(Pm), tx = Math.max(...Tm), tn = Math.min(...Tm), SI = lat >= 0 ? [3, 4, 5, 6, 7, 8] : [9, 10, 11, 0, 1, 2];
    const Ps = sum(SI.map((i) => Pm[i])), Pw = Pa - Ps, thr = 20 * Ta + (Ps >= 0.7 * Pa ? 280 : Pw >= 0.7 * Pa ? 0 : 140);
    const sm = SI.map((i) => Pm[i]), wm = Pm.filter((_, i) => !SI.includes(i)); let code, why;
    if (Pa < thr) { code = (Pa < thr / 2 ? "BW" : "BS") + (Ta >= 18 ? "h" : "k"); why = `жилийн тунадас ${Pa.toFixed(0)} мм < хуурайшлын босго ${thr.toFixed(0)} мм (20·T + ${Ps >= 0.7 * Pa ? 280 : Pw >= 0.7 * Pa ? 0 : 140})`; }
    else if (tn >= 18) { const pd = Math.min(...Pm); code = pd >= 60 ? "Af" : pd >= 100 - Pa / 25 ? "Am" : "Aw"; why = `хамгийн хүйтэн сар ${tn.toFixed(1)} °C ≥ 18 °C`; }
    else if (tx < 10) { code = tx > 0 ? "ET" : "EF"; why = `хамгийн дулаан сар ${tx.toFixed(1)} °C < 10 °C`; }
    else { const g = tn > -3 ? "C" : "D", s2 = Math.min(...sm) < 40 && Math.min(...sm) < Math.max(...wm) / 3 ? "s" : Math.min(...wm) < Math.max(...sm) / 10 ? "w" : "f", n10 = Tm.filter((v) => v >= 10).length, t3 = tx >= 22 ? "a" : n10 >= 4 ? "b" : tn < -38 ? "d" : "c";
      code = g + s2 + t3; why = `хамгийн хүйтэн сар ${tn.toFixed(1)} °C ${g === "C" ? "> −3 °C" : "≤ −3 °C"}, хамгийн дулаан сар ${tx.toFixed(1)} °C, ${s2 === "w" ? "өвөл хуурай" : s2 === "s" ? "зун хуурай" : "жилийн турш чийглэг"}`; }
    const name = KN[code] || (code[0] === "C" ? (code[1] === "s" ? "Газар дундын тэнгисийн" : code[2] === "a" ? "Чийглэг субтропик" : "Далайн зөөлөн сэрүүн") : `Эх газрын эрс тэс${code[1] === "w" ? " (өвөл хуурай)" : ""}${code[2] === "c" || code[2] === "d" ? ", сэрүүн богино зунтай" : ""}`);
    return { n, lat, alt, Tm, Pm, Ta, Pa, tx, tn, rng: tx - tn, ix: Tm.indexOf(tx), in: Tm.indexOf(tn), ip: Pm.indexOf(Math.max(...Pm)), code, name, why, thr, arid: Tm.filter((t, i) => Pm[i] < 2 * t).length };
  }
  /* ---- 3D: сарын 12 тунадас хэмжигч + термометр, климатограммын самбар ---- */
  X.add(X.rbox(12.8, 0.1, 2.5, 0.04, "#8a6a45", { r: 0.75 }), 0, 0, 2.05);
  const watM = own(X, "#3b82f6", { op: 0.88, r: 0.15 }), mR = X.mat("#dc2626", { e: "#dc2626", ei: 0.3 }), mB = X.mat("#2563eb", { e: "#2563eb", ei: 0.3 });
  const G = [], GH = 2.0, TH = 1.7, tf = (t) => (t + 30) / 65;
  for (let i = 0; i < 12; i++) { const x = -5.5 + i;
    X.add(X.cyl(0.27, 0.27, 0.05, "#475569", { seg: 20 }), x - 0.2, 0.1, 1.9);
    const gl = X.add(X.cyl(0.2, 0.2, GH, X.glass(), { seg: 20, open: true }), x - 0.2, 0.15, 1.9); gl.renderOrder = 3;
    const wat = X.add(X.cyl(0.175, 0.175, 1, watM, { seg: 16 }), x - 0.2, 0.15, 1.9); wat.renderOrder = 1;
    X.add(X.box(0.24, TH + 0.1, 0.04, "#fefce8"), x + 0.28, 0.1, 1.9);
    X.add(X.box(0.24, 0.014, 0.05, "#111827"), x + 0.28, 0.1 + 0.05 + tf(0) * TH, 1.9);
    const colG = new T.BoxGeometry(0.06, 1, 0.03); colG.translate(0, 0.5, 0); const col = X.add(new T.Mesh(colG, mR), x + 0.28, 0.15, 1.93);
    const ml = X.text(String(i + 1), { w: 0.3, size: 60, color: "#111827", bg: "#ffffff" }); ml.rotation.x = -Math.PI / 2; X.add(ml, x, 0.108, 2.98);
    G.push({ gl, wat, col }); }
  const lGa = X.label("Тунадас", [-5.7, 2.75, 1.9]), lTh = X.label("Температур (улаан +, цэнхэр −)", [4.6, 2.75, 1.9]);
  const bd = board(X, 8.6, 4.1, { px: 1290, y: 2.0 }); X.add(bd.g, 0, 0, -2.3); X.tag(bd.g, "Климатограмм — багана: тунадас, муруй: температур");
  let shown = 12, dirty = true, cur = null, cmp = null, psc = 100, barsOn = false;
  const g10 = gate(10);
  function draw() {
    bd.scr.set((c, W, H) => {
      const x0 = 96, x1 = W - 330, y0 = 84, y1 = H - 62, pw = x1 - x0, ph = y1 - y0, sw = pw / 12, TA = -30, TB = 35, sy = (t) => y1 - (t - TA) / (TB - TA) * ph, sp = (p) => y1 - p / psc * ph;
      c.fillStyle = "#0f3d5c"; c.fillRect(0, 0, W, 58); txt(c, `${cur.n} · ${Math.abs(cur.lat).toFixed(1)}° ${cur.lat >= 0 ? "х.ө." : "ө.ө."} · ${cur.alt} м`, 22, 30, { f: F(31, 800), c: "#ffffff" });
      if (cmp) txt(c, `харьцуулалт: ${cmp.n} (тасархай)`, x1, 30, { f: F(22, 700), c: "#fde68a", a: "right" });
      c.fillStyle = "#ffffff"; c.fillRect(x0, y0, pw, ph); c.lineWidth = 1;
      for (let t = TA; t <= TB; t += 10) { c.strokeStyle = t === 0 ? "#475569" : "#e2e8f0"; c.lineWidth = t === 0 ? 2 : 1; c.beginPath(); c.moveTo(x0, sy(t)); c.lineTo(x1, sy(t)); c.stroke(); txt(c, String(t), x0 - 8, sy(t), { f: F(19, 700), c: "#b91c1c", a: "right" }); }
      for (const p of ticks(0, psc, 5)) txt(c, String(p), x1 + 8, sp(p), { f: F(19, 700), c: "#1d4ed8" });
      txt(c, "T, °C", x0 - 8, y0 - 18, { f: F(20, 800), c: "#b91c1c", a: "right" }); txt(c, "P, мм", x1 + 8, y0 - 18, { f: F(20, 800), c: "#1d4ed8" });
      for (let i = 0; i < 12; i++) { const f = clamp(shown - i, 0, 1), x = x0 + sw * i; txt(c, String(i + 1), x + sw / 2, y1 + 18, { f: F(20, 700), c: "#334155", a: "center" });
        if (f > 0) { c.fillStyle = "#3b82f6"; const h = (y1 - sp(cur.Pm[i])) * f; c.fillRect(x + sw * 0.2, y1 - h, sw * 0.6, h); if (f >= 1 && cur.Pm[i] >= 1) txt(c, String(Math.round(cur.Pm[i])), x + sw / 2, y1 - h - 11, { f: F(15, 700), c: "#1e3a8a", a: "center" }); }
        if (cmp) { c.strokeStyle = "#1d4ed8"; c.lineWidth = 2; c.setLineDash([5, 4]); const h = y1 - sp(Math.min(cmp.Pm[i], psc)); c.strokeRect(x + sw * 0.12, y1 - h, sw * 0.76, h); c.setLineDash([]); } }
      txt(c, "сар", x1 - 4, y1 + 44, { f: F(18, 700), c: "#64748b", a: "right" });
      const lineT = (Tm, n, col, dash) => { c.strokeStyle = col; c.lineWidth = dash ? 3 : 5; c.setLineDash(dash || []); c.lineJoin = "round"; c.beginPath(); for (let i = 0; i < n; i++) { const x = x0 + sw * (i + 0.5); i ? c.lineTo(x, sy(Tm[i])) : c.moveTo(x, sy(Tm[i])); } c.stroke(); c.setLineDash([]); if (!dash) for (let i = 0; i < n; i++) { c.fillStyle = col; c.beginPath(); c.arc(x0 + sw * (i + 0.5), sy(Tm[i]), 7, 0, TAU); c.fill(); c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x0 + sw * (i + 0.5), sy(Tm[i]), 3, 0, TAU); c.fill(); } };
      if (cmp) lineT(cmp.Tm, 12, "#f97316", [10, 7]); lineT(cur.Tm, Math.floor(shown), "#dc2626");
      c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(x0, y0, pw, ph);
      const px = x1 + 74, full = shown >= 12; c.fillStyle = "#f1f5f9"; rr(c, px, y0 - 6, W - px - 14, ph + 12, 10); c.fill();
      [["Жилийн дундаж T", full ? sg(cur.Ta) + " °C" : "…", "#b91c1c"], ["Жилийн агууриг", full ? cur.rng.toFixed(1) + " °C" : "…", "#b91c1c"], ["Нийлбэр тунадас", full ? cur.Pa.toFixed(0) + " мм" : "…", "#1d4ed8"], ["Хамгийн дулаан / хүйтэн", full ? `${cur.ix + 1}-р / ${cur.in + 1}-р сар` : "…", "#0f172a"], ["Хамгийн чийглэг", full ? `${cur.ip + 1}-р сар (${cur.Pm[cur.ip]} мм)` : "…", "#0f172a"]]
        .forEach(([a, b, col], i) => { txt(c, a, px + 14, y0 + 20 + i * 62, { f: F(20, 700), c: "#64748b" }); txt(c, b, px + 14, y0 + 49 + i * 62, { f: F(27, 800), c: col }); });
      if (full) { c.fillStyle = "#0f3d5c"; rr(c, px + 8, y1 - 92, W - px - 30, 90, 8); c.fill(); txt(c, cur.code, px + 20, y1 - 62, { f: F(30, 800), c: "#fde047" }); const wds = cur.name.split(" "); let l1 = "", l2 = ""; for (const w of wds) (l1.length + w.length < 17 && !l2 ? (l1 += (l1 ? " " : "") + w) : (l2 += (l2 ? " " : "") + w)); txt(c, l1, px + 20 + (cur.code.length > 2 ? 78 : 62), y1 - 62, { f: F(17, 800), c: "#ffffff" }); txt(c, l2, px + 20, y1 - 26, { f: F(17, 800), c: "#ffffff" }); }
    });
    G.forEach((g, i) => { const f = clamp(shown - i, 0, 1), p = cur.Pm[i], t = cur.Tm[i];
      g.wat.scale.y = Math.max(0.004, Math.min(1, p / psc) * (GH - 0.05) * f); g.wat.visible = p * f > 0.2;
      const z = tf(0) * TH, y = tf(lerp(0, t, f)) * TH; g.col.position.y = 0.15 + Math.min(z, y); g.col.scale.y = Math.max(0.006, Math.abs(y - z)); g.col.material = t >= 0 ? mR : mB;
      g.gl.userData.tag = `${i + 1}-р сар: тунадас ${p} мм, дундаж температур ${sg(t)} °C`; });
    lGa.set(`Тунадас (дүүрэн = ${psc} мм)`);
  }
  function setup(anim) {
    cur = stats(X.p.st); cmp = X.p.cmp && X.p.cmp !== "none" && X.p.cmp !== X.p.st ? stats(X.p.cmp) : null;
    const mx = Math.max(...cur.Pm, ...(cmp ? cmp.Pm : [0])); psc = mx <= 80 ? 80 : mx <= 120 ? 120 : mx <= 200 ? 200 : 350;
    shown = anim ? 0 : 12; dirty = true;
    if (barsOn) { barsOn = false; X.chartCfg({ x: "Сар", y: "T, °C  ·  P/2, мм" }); }
    X.plotClear(); X.plotSet(0, cur.Tm.map((t, i) => [i + 1, t])); X.plotSet(1, cur.Pm.map((p, i) => [i + 1, p / 2]));
  }
  const row = (s) => [s.n, +s.Ta.toFixed(1), +s.rng.toFixed(1), +s.Pa.toFixed(0), `${s.ix + 1}-р сар`, `${s.ip + 1}-р сар`, `${s.code} — ${s.name}`];
  return {
    title: "Климатограмм — сарын температур, тунадсаар уур амьсгалыг тодорхойлох",
    goal: "Станцын сарын дундаж температур, тунадасны өгөгдлөөр климатограмм байгуулж, жилийн дундаж, агууриг, нийлбэр тунадсыг тооцоолон уур амьсгалын хэв шинжийг (Кёппен) тодорхойлох.",
    kit: ["8 станцын олон жилийн дундаж өгөгдөл", "Сар бүрийн тунадас хэмжигч, термометрийн загвар", "Климатограммын самбар", "Кёппений ангиллын түлхүүр"],
    theory: "<p><b>Климатограмм:</b> багана — сарын тунадас (мм), муруй — сарын дундаж температур (°C).</p><p><b>Жилийн дундаж</b> T = ΣT<sub>i</sub>/12; <b>жилийн агууриг</b> A = T<sub>их</sub> − T<sub>бага</sub> (эх газрын эрс тэс уур амьсгалд их, далайн ба экваторын уур амьсгалд бага).</p><p><b>Вальтер–Литийн дүрэм:</b> P &lt; 2·T (мм, °C) сар — хуурай сар. Хажуугийн графикт P/2 муруй T муруйгаас доош орсон үе нь гандуу улирал.</p><p><b>Кёппений ангилал:</b> A — халуун орны (хамгийн хүйтэн сар ≥ 18 °C); B — хуурай (жилийн тунадас &lt; босго 20·T + 280/140/0); C — зөөлөн сэрүүн (хамгийн хүйтэн сар −3…18 °C); D — эх газрын (≤ −3 °C, хамгийн дулаан ≥ 10 °C); E — туйлын (хамгийн дулаан &lt; 10 °C). Хоёр, гурав дахь үсэг — тунадасны горим (f, s, w), зуны дулаан (a, b, c, d).</p>",
    safety: "Сарын дундаж утга нь олон жилийн (30 жил) дундаж — тухайн нэг жилийн цаг агаар үүнээс нэлээд зөрж болно. Өмнөд хагас бөмбөрцөгт улирал эсрэгээр солигдоно (Сидней).",
    steps: ["Станцаа сонгож, сарын тунадас (багана) ба температурыг (муруй) самбарт буулгана", "Хамгийн дулаан, хүйтэн, хамгийн чийглэг сарыг олно", "Жилийн дундаж температур, агууриг, нийлбэр тунадсыг тооцоолно", "Кёппений түлхүүрээр уур амьсгалын хэв шинжийг тодорхойлно", "Хоёр дахь станцтай давхцуулж харьцуулна", "Бүх станцыг хүснэгтээр харьцуулж, далайн ба эх газрын уур амьсгалын ялгааг дүгнэнэ"],
    params: [
      { k: "st", n: "Станц", opts: Object.entries(ST).map(([k, v]) => [k, v[0]]), v: "ub" },
      { k: "cmp", n: "Харьцуулах станц", opts: [["none", "— (харьцуулахгүй)"]].concat(Object.entries(ST).map(([k, v]) => [k, v[0]])), v: "none" },
    ],
    actions: [{ k: "anim", n: "Климатограмм байгуулах", icon: "play", pri: true }, { k: "calc", n: "Тооцоолж бүртгэх", icon: "rec" }, { k: "all", n: "Бүх станцыг харьцуулах", icon: "zap" }],
    chart: { x: "Сар", y: "T, °C  ·  P/2, мм", type: "both", xr: [1, 12], series: [{ n: "T, °C", c: "#dc2626" }, { n: "P/2, мм", c: "#2563eb" }] },
    cols: ["Станц", "T дундаж, °C", "Агууриг, °C", "ΣP, мм", "Хамгийн дулаан", "Хамгийн чийглэг", "Хэв шинж (Кёппен)"],
    view: { pos: [0, 6.8, 13.4], target: [0, 3.0, 0] },
    reset() { barsOn = false; setup(false); X.result(null); X.step(0); },
    onParam(k) { setup(true); if (k === "cmp" && cmp) X.step(4); X.result(null); },
    onAction(k) {
      if (k === "anim") { setup(true); X.step(0); }
      else if (k === "calc") { if (shown < 12) { shown = 12; dirty = true; } const s = cur; X.row(row(s)); [1, 2, 3].forEach(X.step);
        X.result(`<b>${s.n}:</b> жилийн дундаж T = ΣT/12 = <b>${sg(s.Ta)} °C</b>; агууриг = ${sg(s.tx)} − (${sg(s.tn)}) = <b>${s.rng.toFixed(1)} °C</b>; нийлбэр тунадас <b>${s.Pa.toFixed(0)} мм</b> (хамгийн их нь ${s.ip + 1}-р сард ${s.Pm[s.ip]} мм). Хуурай сар (P &lt; 2T): ${s.arid}. Кёппен: <b>${s.code} — ${s.name}</b>, учир нь ${s.why}.${cmp ? ` Харьцуулбал ${cmp.n}: T = ${sg(cmp.Ta)} °C, агууриг ${cmp.rng.toFixed(1)} °C, ΣP = ${cmp.Pa.toFixed(0)} мм (${cmp.code}).` : ""}`); }
      else if (k === "all") { X.clearRows(); const all = Object.keys(ST).map(stats); all.forEach((s) => X.row(row(s))); barsOn = true; X.chartCfg({ x: "Станц", y: "Жилийн агууриг, °C" }); X.bars(all.map((s) => [s.n.slice(0, 5), +s.rng.toFixed(1), s.rng > 30 ? "#dc2626" : s.rng > 12 ? "#f59e0b" : "#16a34a"])); X.step(5);
        const mx = all.reduce((a, b) => (b.rng > a.rng ? b : a)), mn = all.reduce((a, b) => (b.rng < a.rng ? b : a));
        X.result(`Жилийн агууриг хамгийн их нь <b>${mx.n} (${mx.rng.toFixed(1)} °C)</b> — далайгаас алслагдсан, эх газрын эрс тэс уур амьсгал; хамгийн бага нь <b>${mn.n} (${mn.rng.toFixed(1)} °C)</b> — экваторын бүс. Ойролцоо өргөрөгт орших Лондон (51.5°) ба Улаанбаатар (47.9°)-ын ялгаа нь далайн нөлөө, өндөршлөөс шалтгаална. Монголын станцуудад тунадасны 65–75% нь зуны 3 сард унадаг.`); }
    },
    tick(dt) { if (shown < 12) { shown = Math.min(12, shown + dt * 5); dirty = true; } if (g10(dt) && dirty) { dirty = false; draw(); } },
    read: () => cur ? [["Станц", cur.n], ["T дундаж", sg(cur.Ta), "°C"], ["Агууриг", cur.rng.toFixed(1), "°C"], ["ΣP", cur.Pa.toFixed(0), "мм"], ["Хуурай сар", String(cur.arid)], ["Кёппен", cur.code]] : [],
    busy: () => shown < 12,
    snap: () => ({ b: barsOn }),
    load() { setup(false); },
  };
};

/* ======================= weather.season — нар, дэлхий, улирал ======================= */
WEA.season = (X) => {
  const T = X.T, SX = -3.3, SYc = 2.3, RO = 2.85, RE = 0.42, BGX = 4.7, BGY = 2.75, RB = 1.5, S0 = 1361;
  const MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const date = (n) => { let d = Math.round(n), m = 0; while (m < 11 && d > MD[m]) d -= MD[m++]; return `${m + 1}-р сарын ${d}`; };
  const lonS = (n) => TAU * (n - 80) / 365;
  const decl = (n, tilt) => Math.asin(Math.sin(tilt * D2R) * Math.sin(lonS(n))) * R2D;
  function sunCalc(n, lat, tilt) {
    const d = decl(n, tilt), x = -Math.tan(lat * D2R) * Math.tan(d * D2R), H = x >= 1 ? 0 : x <= -1 ? Math.PI : Math.acos(x);
    const alt = Math.max(-90, 90 - Math.abs(lat - d)), Q = S0 / Math.PI * (H * Math.sin(lat * D2R) * Math.sin(d * D2R) + Math.cos(lat * D2R) * Math.cos(d * D2R) * Math.sin(H));
    return { d, len: H * R2D * 2 / 15, alt, Q: Math.max(0, Q) };
  }
  const hm = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} ц ${String(m % 60).padStart(2, "0")} мин`; };
  /* ---- дэлхийн гадаргын текстур (тив, далай, мөс) ---- */
  const [ecv, ec] = canvas(1024, 512), etex = ctex(X, ecv);
  { const c = ec, P = (lo, la) => [(lo + 180) / 360 * 1024, (90 - la) / 180 * 512];
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "#1b4f8f"); g.addColorStop(0.5, "#2a6fc0"); g.addColorStop(1, "#1b4f8f"); c.fillStyle = g; c.fillRect(0, 0, 1024, 512);
    const land = (pts, col = "#5d9b4a") => { c.fillStyle = col; c.beginPath(); pts.forEach(([lo, la], i) => { const [x, y] = P(lo, la); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill(); };
    land([[-165, 62], [-150, 70], [-125, 71], [-95, 73], [-80, 68], [-62, 58], [-55, 50], [-70, 43], [-76, 35], [-81, 26], [-90, 29], [-97, 22], [-88, 16], [-83, 9], [-78, 8], [-96, 16], [-106, 22], [-117, 32], [-124, 42], [-125, 50], [-140, 59], [-158, 57]]);
    land([[-78, 8], [-62, 10], [-50, 0], [-35, -7], [-39, -18], [-48, -27], [-57, -37], [-66, -46], [-70, -53], [-74, -45], [-71, -30], [-70, -18], [-80, -5]]);
    land([[-17, 15], [-16, 26], [-6, 35], [10, 37], [22, 32], [32, 31], [35, 24], [43, 11], [51, 11], [41, -3], [39, -16], [33, -26], [26, -34], [18, -34], [12, -17], [9, 3], [-5, 5], [-13, 9]], "#b9a45a");
    land([[12, -17], [9, 3], [-5, 5], [-13, 9], [-10, 12], [10, 13], [33, 10], [41, -3], [39, -16], [33, -26], [20, -28]], "#5d9b4a");
    land([[-10, 36], [-9, 43], [-2, 48], [5, 53], [9, 57], [6, 62], [15, 69], [28, 71], [45, 68], [68, 69], [80, 73], [105, 77], [130, 72], [160, 70], [179, 67], [170, 60], [156, 52], [141, 53], [135, 44], [128, 38], [121, 31], [118, 23], [108, 20], [105, 9], [99, 8], [97, 17], [90, 22], [80, 14], [77, 8], [72, 20], [66, 25], [57, 26], [51, 24], [44, 13], [35, 28], [36, 36], [27, 37], [22, 39], [14, 44], [6, 43], [-1, 38]]);
    land([[52, 37], [62, 44], [78, 46], [92, 49], [108, 51], [118, 48], [112, 40], [100, 38], [88, 36], [76, 36], [66, 30], [58, 30]], "#c9b46a");
    land([[75, 34], [84, 29], [92, 28], [100, 30], [102, 36], [92, 38], [80, 37]], "#a89c8a");
    land([[114, -22], [122, -17], [131, -12], [137, -15], [142, -11], [146, -19], [153, -27], [150, -37], [141, -38], [131, -32], [116, -34]], "#c9a45a");
    land([[-52, 61], [-44, 60], [-22, 70], [-20, 80], [-45, 83], [-68, 78], [-58, 70]], "#f1f5f9");
    land([[95, 5], [104, -5], [117, -8], [119, 4], [110, 6]]); land([[131, 31], [137, 35], [141, 39], [142, 44], [140, 36]]); land([[166, -46], [174, -41], [178, -37], [173, -35]]); land([[44, -16], [50, -14], [48, -25], [44, -24]]); land([[-8, 51], [-5, 58], [0, 53], [1, 51], [-5, 50]]);
    c.fillStyle = "#f1f5f9"; c.fillRect(0, 0, 1024, 26); c.fillRect(0, 512 - 44, 1024, 44);
    c.fillStyle = "#facc15"; { const [x, y] = P(104, 46.5); c.beginPath(); c.ellipse(x, y, 30, 10, 0, 0, TAU); c.fill(); }
    c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1.5; for (let la = -60; la <= 60; la += 30) { c.beginPath(); c.moveTo(0, P(0, la)[1]); c.lineTo(1024, P(0, la)[1]); c.stroke(); } for (let lo = -150; lo <= 180; lo += 30) { c.beginPath(); c.moveTo(P(lo, 0)[0], 0); c.lineTo(P(lo, 0)[0], 512); c.stroke(); }
    c.strokeStyle = "rgba(255,230,120,.8)"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 256); c.lineTo(1024, 256); c.stroke(); etex.needsUpdate = true; }
  const eM = own(X, "#ffffff", { map: etex, r: 0.8 }), nightM = basic(X, { c: "#020617", op: 0.62 }), axM = X.mat("#e2e8f0", { m: 0.6, r: 0.3 }), ringM = basic(X, { c: "#f43f5e" }), eqM = basic(X, { c: "#fde047" }), mkM = own(X, "#ef4444", { e: "#ef4444", ei: 1.2 });
  function globe(r, big) {
    const pos = new T.Group(), tilt = new T.Group(), spin = new T.Mesh(new T.SphereGeometry(r, big ? 48 : 28, big ? 32 : 18), eM); pos.add(tilt); tilt.add(spin);
    const ax = X.cyl(r * 0.022, r * 0.022, r * 2.7, axM, { seg: 8 }); ax.position.y = -r * 1.35; tilt.add(ax);
    const lr = new T.Mesh(new T.TorusGeometry(1, big ? 0.012 : 0.03, 6, 64), ringM); lr.rotation.x = Math.PI / 2; tilt.add(lr);
    const eq = new T.Mesh(new T.TorusGeometry(r * 1.004, r * 0.008, 6, 64), eqM); eq.rotation.x = Math.PI / 2; tilt.add(eq);
    const mk = new T.Mesh(new T.SphereGeometry(r * 0.055, 10, 8), mkM); spin.add(mk);
    const night = new T.Mesh(new T.SphereGeometry(r * 1.012, 32, 12, 0, TAU, 0, Math.PI / 2), nightM); night.renderOrder = 3; pos.add(night);
    return { pos, tilt, spin, lr, mk, night, r };
  }
  /* ---- 3D: нарны загвар, тойрог зам, жижиг дэлхий; томруулсан бөмбөрцөг ---- */
  X.add(X.cyl(0.5, 0.56, 0.1, "#334155", { m: 0.4 }), SX, 0, 0); X.add(X.cyl(0.05, 0.05, SYc - 0.5, "#94a3b8", { m: 0.8, r: 0.3, seg: 10 }), SX, 0.1, 0);
  const sun = X.add(X.sphere(0.6, own(X, "#fff3b0", { e: "#ffc933", ei: 2.4 }), { seg: 28 }), SX, SYc, 0); X.tag(sun, "Нар — гэрэл, дулааны эх үүсвэр (хэмжээ, зай масштабгүй)");
  const glow = X.add(new T.Mesh(new T.SphereGeometry(0.85, 20, 14), basic(X, { c: "#ffd34d", op: 0.22, add: true })), SX, SYc, 0);
  const orb = new T.Mesh(new T.RingGeometry(RO - 0.03, RO + 0.03, 96), basic(X, { c: "#fde68a", op: 0.9, side: 1 })); orb.rotation.x = -Math.PI / 2; X.add(orb, SX, 0.012, 0); X.tag(orb, "Дэлхийн тойрог зам (365.25 хоног)");
  const post = X.add(X.cyl(0.03, 0.03, 1, "#94a3b8", { m: 0.8, r: 0.3, seg: 8 }), 0, 0, 0), foot = X.add(X.cyl(0.2, 0.22, 0.05, "#334155"), 0, 0, 0);
  const E = globe(RE, false); X.g.add(E.pos); X.tag(E.spin, "Дэлхий — тэнхлэг нь тойрог замын хавтгайд перпендикуляраас хазайсан, чиглэл нь огторгуйд тогтмол");
  [[80, "3/21 · хаврын тэгшитгэл"], [172, "6/21 · зуны туйл"], [266, "9/23 · намрын тэгшитгэл"], [355, "12/21 · өвлийн туйл"]].forEach(([n, s]) => { const Lr = lonS(n); X.label(s, [SX - (RO + 0.5) * Math.cos(Lr), 0.25, (RO + 0.5) * Math.sin(Lr)]); });
  X.add(X.cyl(0.7, 0.8, 0.12, "#334155", { m: 0.4 }), BGX, 0, 0); X.add(X.cyl(0.07, 0.09, BGY - RB * 1.3, "#94a3b8", { m: 0.8, r: 0.3, seg: 12 }), BGX, 0.1, 0);
  const B = globe(RB, true), bOut = new T.Group(); X.add(bOut, BGX, BGY, 0); bOut.add(B.tilt); X.add(B.night, BGX, BGY, 0); B.night.rotation.z = -Math.PI / 2;
  X.tag(B.spin, "Томруулсан дэлхий — нарны цацраг зүүн талаас тусна; сүүдэрлэсэн тал шөнө"); X.tag(B.mk, "Сонгосон өргөрөг дэх цэг");
  const rayM = basic(X, { c: "#ffd34d", op: 0.75 }), rays = new T.Group(); X.add(rays, BGX, BGY, 0);
  for (let i = 0; i < 5; i++) { const y = (i - 2) * 0.62, r = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 1.3, 6), rayM); r.rotation.z = Math.PI / 2; r.position.set(-2.55, y, 0.2); rays.add(r); const h = new T.Mesh(new T.ConeGeometry(0.07, 0.2, 8), rayM); h.rotation.z = -Math.PI / 2; h.position.set(-1.85, y, 0.2); rays.add(h); }
  X.tag(rays, "Нарны параллель цацраг");
  const lE = X.label("Дэлхий", E.spin), lD = X.label("", [BGX, BGY + RB + 0.75, 0], { cls: "big" }), lM = X.label("", B.mk, { cls: "hot" });
  X.label("Нар", [SX, SYc + 0.85, 0]);
  let day = 172, run = false, dirty = true, sp = 0; const v3 = new T.Vector3(), up = new T.Vector3(0, 1, 0), g10 = gate(10);
  function place() {
    const Lr = lonS(day), tilt = +X.p.tilt, lat = +X.p.lat, ex = SX - RO * Math.cos(Lr), ez = RO * Math.sin(Lr);
    E.pos.position.set(ex, SYc, ez); E.tilt.rotation.x = -tilt * D2R; post.position.set(ex, 0, ez); post.scale.y = SYc - RE * 1.3; foot.position.set(ex, 0, ez);
    v3.set(-Math.cos(Lr), 0, Math.sin(Lr)); E.night.quaternion.setFromUnitVectors(up, v3);
    bOut.rotation.y = Math.PI - Lr; B.tilt.rotation.x = -tilt * D2R;
    for (const G of [E, B]) { const rc = Math.max(0.02, G.r * 1.006 * Math.cos(lat * D2R)); G.lr.scale.set(rc, rc, G === B ? rc : 1); G.lr.position.y = G.r * 1.006 * Math.sin(lat * D2R); const ph = (106.9 + 180) * D2R; G.mk.position.set(-G.r * Math.cos(ph) * Math.cos(lat * D2R), G.r * Math.sin(lat * D2R), G.r * Math.sin(ph) * Math.cos(lat * D2R)); }
    const s = sunCalc(day, lat, tilt); lD.set(`${date(day)} · өдөр ${hm(s.len)} · нар ${s.alt.toFixed(1)}°`); lM.set(`${Math.abs(lat).toFixed(1)}° ${lat >= 0 ? "х.ө." : "ө.ө."}`);
  }
  const season = (n, lat) => { const k = n < 80 || n >= 355 ? 3 : n < 172 ? 0 : n < 266 ? 1 : 2, N = ["хавар", "зун", "намар", "өвөл"]; return lat >= 0 ? N[k] : N[(k + 2) % 4]; };
  const yearPlot = () => { const a = [], b = []; for (let n = 1; n <= 365; n += 4) { a.push([n, +sunCalc(n, +X.p.lat, +X.p.tilt).len.toFixed(3)]); b.push([n, +sunCalc(n, +X.p.lat, 0).len.toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b); };
  return {
    title: "Улирал солигдох — дэлхийн тэнхлэгийн хазайлт, өдрийн урт, нарны өндөр",
    goal: "Дэлхийн тэнхлэгийн 23.5°-ийн хазайлт улирал солигдох шалтгаан болохыг загвараар ажиглаж, сонгосон өргөрөгт өдрийн урт, үд дундын нарны өндрийг тооцоолох.",
    kit: ["Нар–Дэлхийн тойрог замын загвар (теллури)", "Хазайлт тохируулдаг томруулсан бөмбөрцөг", "Өргөргийн цагираг, тэмдэглэгээ", "Параллель цацрагийн үүсгүүр"],
    theory: "<p><b>Нарны хазайлт</b> (нар зенитэд тусах өргөрөг): sin δ = sin ε · sin(2π(N − 80)/365), ε = 23.44°, N — жилийн өдөр. δ нь −23.44° (12/21) … +23.44° (6/21).</p><p><b>Өдрийн урт:</b> cos H = −tg φ · tg δ, урт = 2H / 15° цаг. |tg φ · tg δ| ≥ 1 бол туйлын өдөр эсвэл туйлын шөнө.</p><p><b>Үд дундын нарны өндөр:</b> h = 90° − |φ − δ|. Улаанбаатарт (47.9°): зуны туйлд 65.5°, өвлийн туйлд 18.7°.</p><p>Нарны өндөр багасахад ижил цацраг илүү том талбайд тархаж (∝ sin h), өдөр богиносдог тул өвөл хүйтэн. Улирал нь нар хүртэлх <b>зайнаас биш</b> (дэлхий 1-р сард наранд хамгийн ойр байдаг!), тэнхлэгийн хазайлтаас шалтгаална.</p><p>Хоногийн дундаж цацраг: Q = (S₀/π)(H·sin φ·sin δ + cos φ·cos δ·sin H), S₀ = 1361 Вт/м².</p>",
    safety: "Загварт нар, дэлхийн хэмжээ болон хоорондын зай масштабгүй (бодитоор нарны диаметр дэлхийнхээс 109 дахин том, зай нь 150 сая км).",
    steps: ["Дэлхийг тойрог замаар гүйлгэж, тэнхлэгийн чиглэл огторгуйд өөрчлөгддөггүйг ажиглана", "Зуны ба өвлийн туйлын өдөр гэрэл–сүүдрийн заагийг харьцуулна", "Өргөргөө сонгож өдрийн урт, нарны өндрийг бүртгэнэ", "Тэгшитгэлийн өдөр бүх өргөрөгт өдөр шөнө тэнцдэгийг шалгана", "Өдрийн уртын жилийн явцын графикийг байгуулна", "Хазайлтыг 0° болгож улирал байхгүй болохыг батална"],
    params: [
      { k: "day", n: "Жилийн өдөр", min: 1, max: 365, step: 1, v: 172, fmt: (v) => `${date(v)} · №${v}` },
      { k: "lat", n: "Өргөрөг", u: "°", min: -90, max: 90, step: 0.1, v: 47.9 },
      { k: "tilt", n: "Тэнхлэгийн хазайлт ε", u: "°", min: 0, max: 45, step: 0.5, v: 23.5 },
    ],
    actions: [{ k: "play", n: "Жилийг гүйлгэх", icon: "play", pri: true }, { k: "next", n: "Дараагийн туйл / тэгшитгэл", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "year", n: "Жилийн график", icon: "zap" }],
    chart: { x: "Жилийн өдөр N", y: "Өдрийн урт, цаг", type: "line", xr: [0, 365], yr: [0, 24], series: [{ n: "Одоогийн хазайлт", c: "#dc2626" }, { n: "Хазайлт 0°", c: "#64748b" }] },
    cols: ["Огноо", "Өргөрөг, °", "ε, °", "δ, °", "Өдрийн урт, ц", "Нарны өндөр, °", "Q, Вт/м²"],
    view: { pos: [0.5, 8.4, 14.6], target: [0.5, 1.7, 0] },
    reset() { day = 172; run = false; dirty = true; X.plotClear(); X.result(null); yearPlot(); X.act("play", { n: "Жилийг гүйлгэх", icon: "play", on: false }); },
    onParam(k, v) { if (k === "day") { day = +v; X.step(1); } else { yearPlot(); X.step(k === "lat" ? 2 : 5); } dirty = true; },
    onAction(k) {
      const lat = +X.p.lat, tilt = +X.p.tilt;
      if (k === "play") { run = !run; X.act("play", { n: run ? "Зогсоох" : "Жилийг гүйлгэх", icon: run ? "pause" : "play", on: run }); X.step(0); }
      else if (k === "next") { const K = [80, 172, 266, 355], n = K.find((q) => q > day + 0.5) || K[0]; day = n; X.setParam("day", n); dirty = true; X.step(1); if (n === 80 || n === 266) X.step(3); }
      else if (k === "year") { yearPlot(); X.step(4); const a = sunCalc(172, lat, tilt), b = sunCalc(355, lat, tilt);
        X.result(`${Math.abs(lat).toFixed(1)}° ${lat >= 0 ? "х.ө." : "ө.ө."}, ε = ${tilt}°: өдрийн урт 6/21-нд <b>${hm(a.len)}</b>, 12/21-нд <b>${hm(b.len)}</b> — зөрүү ${Math.abs(a.len - b.len).toFixed(1)} цаг. Саарал шугам (ε = 0°) — жилийн турш яг 12 цаг: тэнхлэг хазайгаагүй бол улирал солигдохгүй. Өргөрөг ихсэх тусам муруйн далайц өсч, туйлын тойргоос (${(90 - tilt).toFixed(1)}°) цааш туйлын өдөр, шөнө ажиглагдана.`); }
      else if (k === "rec") { const s = sunCalc(day, lat, tilt); X.row([date(day), lat, tilt, +s.d.toFixed(2), +s.len.toFixed(2), +s.alt.toFixed(1), +s.Q.toFixed(0)]); X.step(2);
        X.result(`${date(day)} (N = ${Math.round(day)}), φ = ${lat}°: δ = arcsin(sin ${tilt}° · sin(2π(${Math.round(day)} − 80)/365)) = <b>${sg(s.d, 2)}°</b>. cos H = −tg φ · tg δ → өдрийн урт <b>${hm(s.len)}</b>${s.len >= 23.99 ? " (туйлын өдөр)" : s.len <= 0.01 ? " (туйлын шөнө)" : ""}. Үд дундын нарны өндөр h = 90° − |φ − δ| = <b>${s.alt.toFixed(1)}°</b>${s.alt < 0 ? " (нар мандахгүй)" : ""}; хоногийн дундаж цацраг Q = ${s.Q.toFixed(0)} Вт/м². Тэнд одоо <b>${tilt < 1 ? "улиралгүй" : season(day, lat)}</b>.`); }
    },
    tick(dt) {
      if (run) { day += dt * 22; if (day > 365) day -= 365; dirty = true; }
      sp += dt * 0.9; E.spin.rotation.y = sp * 2; B.spin.rotation.y = sp * 0.45;
      glow.scale.setScalar(1 + 0.05 * Math.sin(sp * 3));
      if (dirty) { place(); if (g10(dt)) { dirty = false; if (run) X.setParam("day", Math.max(1, Math.round(day))); } }
    },
    read() { const s = sunCalc(day, +X.p.lat, +X.p.tilt); return [["Огноо", date(day)], ["Хазайлт δ", sg(s.d, 2), "°"], ["Өдрийн урт", hm(s.len)], ["Нарны өндөр", s.alt.toFixed(1), "°"], ["Цацраг Q", s.Q.toFixed(0), "Вт/м²"], ["Улирал", +X.p.tilt < 1 ? "—" : season(day, +X.p.lat)]]; },
    busy: () => run,
    snap: () => ({ d: +day.toFixed(1), r: run }),
    load(s) { if (!s) return; day = s.d || day; run = !!s.r; dirty = true; X.act("play", { n: run ? "Зогсоох" : "Жилийг гүйлгэх", icon: run ? "pause" : "play", on: run }); },
  };
};

/* @@WEATHER@@ */

/* ======================= quake.seis — сейсмограф, S–P хугацаа, голомтыг тодорхойлох ======================= */
QUA.seis = (X) => {
  const T = X.T, VP = 6.0, VS = 3.5, KF = VP * VS / (VP - VS), TEND = 200, SPD = 12, EXT = 600, LINE = 50, DL = 2.6, DR = 0.62;
  const STN = [["Ст-1 Хангай", 150, 420, "#2563eb"], ["Ст-2 Дорнод", 470, 470, "#16a34a"], ["Ст-3 Говь", 330, 120, "#d97706"]];
  let ev = null, t = 0, run = false, picks = null, loc = null, dirty = true, td = 0, nq = 0;
  const mkEv = () => { const d = +X.p.d, az = +X.p.az * D2R, x = clamp(STN[0][1] + d * Math.sin(az), 15, EXT - 15), y = clamp(STN[0][2] + d * Math.cos(az), 15, EXT - 15), M = +X.p.M;
    const st = STN.map((s, i) => { const dd = Math.max(5, Math.hypot(x - s[1], y - s[2])), dt = dd / KF; return { d: dd, tP: dd / VP, tS: dd / VS, A: 10 ** (M - 3 * Math.log10(8 * dt) + 2.92), ph: i * 2.1 + nq * 1.3 }; });
    return { x, y, M, st }; };
  // сейсмограмм (Вуд–Андерсоны эквивалент далайц, мм)
  function tr(i, tt) {
    const s = ev.st[i], n = 0.12 * (Math.sin(tt * 5.1 + s.ph) + 0.6 * Math.sin(tt * 8.7 + 2 * s.ph) + 0.4 * Math.sin(tt * 13.3 + 0.5));
    let v = 0;
    if (tt > s.tP) { const x = (tt - s.tP) / 2.5; v += 0.32 * s.A * x * Math.exp(1 - x) * (0.75 + 0.25 * Math.sin(tt * 1.9 + s.ph)) * Math.sin(TAU * 0.83 * (tt - s.tP) + s.ph) + 0.1 * s.A * Math.exp(-(tt - s.tP) / 25) * Math.sin(TAU * 0.61 * tt + s.ph); }
    if (tt > s.tS) { const x = (tt - s.tS) / 5; v += s.A * Math.min(1, x * 4) * Math.exp(-Math.max(0, x - 0.25) * 0.55) * (0.7 + 0.3 * Math.sin(tt * 0.9 + 2 * s.ph)) * Math.sin(TAU * 0.42 * (tt - s.tS) + 1.3 * s.ph); }
    return v + n;
  }
  const gainOf = (i) => Math.max(0.6, ev.st[i].A * 1.05);
  /* ---- 3D: бөмбөрт сейсмограф (Ст-1) ---- */
  const BXs = -5.1, BY = 0.2;
  X.add(X.rbox(4.6, BY, 2.6, 0.06, "#374151", { r: 0.5 }), BXs + 0.4, 0, 0.2);
  const [dcv, dc] = canvas(1024, 512), dtex = ctex(X, dcv);
  const drum = new T.Mesh(new T.CylinderGeometry(DR, DR, DL, 48), [own(X, "#ffffff", { map: dtex, r: 0.7 }), X.mat("#9ca3af", { m: 0.6 }), X.mat("#9ca3af", { m: 0.6 })]); drum.rotation.z = Math.PI / 2;
  X.add(drum, BXs, BY + 0.95, 0.3); X.tag(drum, "Бичлэгийн бөмбөр — 50 секундэд нэг эргэж, үзэг мушгиа мөр үлдээнэ");
  [-1, 1].forEach((s) => { X.add(X.box(0.12, 1.05, 0.5, "#64748b", { m: 0.5 }), BXs + s * (DL / 2 + 0.12), BY, 0.3); });
  const axle = X.cyl(0.05, 0.05, DL + 0.5, "#cbd5e1", { m: 0.8, seg: 10 }); axle.rotation.z = Math.PI / 2; X.add(axle, BXs + DL / 2 + 0.25, BY + 0.95, 0.3);
  const pen = new T.Group(); X.add(pen, BXs, BY + 0.95 + DR, 0.3); { const a = X.box(0.04, 0.03, 1.35, "#111827"); a.position.set(0, 0.07, -0.66); pen.add(a); const tip = new T.Mesh(new T.ConeGeometry(0.035, 0.1, 8), X.mat("#dc2626")); tip.rotation.x = Math.PI; tip.position.y = 0.05; pen.add(tip); }
  const rail = X.cyl(0.035, 0.035, DL + 0.3, "#94a3b8", { m: 0.8, seg: 8 }); rail.rotation.z = Math.PI / 2; X.add(rail, BXs + DL / 2 + 0.15, BY + 0.95 + DR + 0.07, 0.3 - 1.32);
  [-1, 1].forEach((s) => X.add(X.box(0.1, 0.95 + DR + 0.12, 0.1, "#64748b", { m: 0.5 }), BXs + s * (DL / 2 + 0.1), BY, 0.3 - 1.32));
  // дүүжин масс (инерцийн мэдрэгч)
  const sm = new T.Group(); X.add(sm, BXs + 2.25, BY, 0.9); X.tag(sm, "Сейсмометр — пүршинд дүүжилсэн масс инерцээрээ байрандаа үлдэж, хүрээ газартай хамт хөдөлнө");
  sm.add(X.box(0.1, 1.7, 0.1, "#94a3b8", { m: 0.6 })); const top = X.box(0.9, 0.08, 0.1, "#94a3b8", { m: 0.6 }); top.position.set(0.4, 1.7, 0); sm.add(top);
  const spr = X.cyl(0.02, 0.02, 1, "#e5e7eb", { m: 0.8, seg: 6 }); spr.position.set(0.7, 0.9, 0); sm.add(spr);
  const mass = X.rbox(0.42, 0.36, 0.42, 0.05, "#b45309", { m: 0.5, r: 0.35 }); mass.position.set(0.7, 0.6, 0); sm.add(mass);
  X.label("Сейсмограф (Ст-1)", [BXs, BY + 2.3, 0.3]);
  /* ---- гурван станцын бичлэгийн самбар + газрын зураг ---- */
  const bd = board(X, 7.4, 3.5, { px: 1184, y: 1.35, bg: "#fdfdf8" }); X.add(bd.g, 1.6, 0, -2.7); X.tag(bd.g, "Гурван станцын сейсмограмм");
  X.add(X.rbox(4.6, 0.06, 4.6, 0.03, "#8a6a45", { r: 0.7 }), 3.6, 0, 0.9);
  const MS = 640, [mcv, mc] = canvas(MS, MS), mtex = ctex(X, mcv), mk = MS / EXT;
  const sheet = X.add(flat(X, 4.3, 4.3, basic(X, { map: mtex })), 3.6, 0.066, 0.9); X.tag(sheet, "Газрын зураг 600 × 600 км — станцууд, зайн тойрог");
  const [bgcv, bgc] = canvas(MS, MS);
  { const c = bgc; c.fillStyle = "#eef0dc"; c.fillRect(0, 0, MS, MS); const R = rng(7);
    for (let i = 0; i < 9; i++) { const x = R() * MS, y = R() * MS, r = 60 + R() * 110, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, i % 3 ? "rgba(196,170,120,.5)" : "rgba(150,190,120,.5)"); g.addColorStop(1, "rgba(238,240,220,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
    c.strokeStyle = "#5aa0d8"; c.lineWidth = 4; curve(c, [[0, 250], [140, 300], [260, 250], [400, 330], [640, 300]]); c.stroke();
    c.strokeStyle = "rgba(30,64,120,.3)"; c.lineWidth = 1; for (let k = 100; k < EXT; k += 100) { c.beginPath(); c.moveTo(k * mk, 0); c.lineTo(k * mk, MS); c.moveTo(0, k * mk); c.lineTo(MS, k * mk); c.stroke(); txt(c, String(k), k * mk + 3, MS - 10, { f: F(13, 700), c: "#1e3a6a" }); txt(c, String(EXT - k), 4, k * mk - 8, { f: F(13, 700), c: "#1e3a6a" }); }
    txt(c, "км", MS - 8, MS - 10, { f: F(13, 700), c: "#1e3a6a", a: "right" }); }
  const mp = (x, y) => [x * mk, (EXT - y) * mk];
  function drawMap() {
    const c = mc; c.drawImage(bgcv, 0, 0);
    if (ev && t > 0 && t < TEND && !loc) { const [ex, ey] = mp(ev.x, ev.y); [[VP, "rgba(220,38,38,.75)", "P"], [VS, "rgba(37,99,235,.75)", "S"]].forEach(([v, col, n]) => { const r = v * t * mk; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(ex, ey, r, 0, TAU); c.stroke(); if (r < MS) txt(c, n, ex + r * 0.71 + 6, ey - r * 0.71, { f: F(18, 800), c: col, halo: "#eef0dc" }); }); }
    if (loc) { STN.forEach((s, i) => { const [sx, sy] = mp(s[1], s[2]); c.strokeStyle = s[3]; c.lineWidth = 3; c.setLineDash([9, 6]); c.beginPath(); c.arc(sx, sy, picks[i].d * mk, 0, TAU); c.stroke(); c.setLineDash([]); });
      const [tx, ty] = mp(ev.x, ev.y), [lx, ly] = mp(loc.x, loc.y); c.fillStyle = "#facc15"; c.strokeStyle = "#111827"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 7 : 16; c.lineTo(tx + Math.cos(a) * r, ty + Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = "#dc2626"; c.lineWidth = 4; c.beginPath(); c.moveTo(lx - 12, ly); c.lineTo(lx + 12, ly); c.moveTo(lx, ly - 12); c.lineTo(lx, ly + 12); c.stroke(); txt(c, "голомт", lx + 14, ly + 18, { f: F(17, 800), c: "#b91c1c", halo: "#ffffff" }); }
    STN.forEach((s) => { const [sx, sy] = mp(s[1], s[2]); c.fillStyle = s[3]; c.strokeStyle = "#111827"; c.lineWidth = 2; c.beginPath(); c.moveTo(sx, sy - 13); c.lineTo(sx + 12, sy + 9); c.lineTo(sx - 12, sy + 9); c.closePath(); c.fill(); c.stroke(); txt(c, s[0], sx + 15, sy - 12, { f: F(17, 800), halo: "#ffffff", hw: 5 }); });
    c.strokeStyle = "#111827"; c.lineWidth = 5; c.strokeRect(2.5, 2.5, MS - 5, MS - 5); mtex.needsUpdate = true;
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#1e293b"; c.fillRect(0, 0, W, 50); txt(c, "Сейсмограмм — босоо бүрэлдэхүүн", 18, 26, { f: F(25, 800), c: "#ffffff" }); txt(c, ev ? `t = ${t.toFixed(0)} с` : "", W - 18, 26, { f: F(23, 800), c: "#fde047", a: "right" });
      const x0 = 150, pw = W - x0 - 20, sh = (H - 50 - 40) / 3, sx = (v) => x0 + v / TEND * pw;
      for (let i = 0; i < 3; i++) { const yc = 50 + sh * (i + 0.5), g = ev ? gainOf(i) : 1, ky = sh * 0.42 / g;
        c.fillStyle = i % 2 ? "#f6f7f1" : "#fdfdf8"; c.fillRect(0, 50 + sh * i, W, sh);
        txt(c, STN[i][0], 12, yc - 14, { f: F(19, 800), c: STN[i][3] }); if (ev) txt(c, `±${g >= 10 ? g.toFixed(0) : g.toFixed(1)} мм`, 12, yc + 12, { f: F(15, 700), c: "#64748b" });
        c.strokeStyle = "#e2e8f0"; c.lineWidth = 1; for (let s = 0; s <= TEND; s += 20) { c.beginPath(); c.moveTo(sx(s), 50 + sh * i); c.lineTo(sx(s), 50 + sh * (i + 1)); c.stroke(); }
        if (!ev) continue;
        c.strokeStyle = "#0f172a"; c.lineWidth = 1.6; c.beginPath(); for (let s = 0; s <= t; s += 0.2) { const y = yc - clamp(tr(i, s) * ky, -sh * 0.47, sh * 0.47); s ? c.lineTo(sx(s), y) : c.moveTo(sx(s), y); } c.stroke();
        if (picks) { const p = picks[i]; [[p.tP, "#dc2626", "P"], [p.tS, "#2563eb", "S"]].forEach(([tt, col, n]) => { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(sx(tt), yc - sh * 0.46); c.lineTo(sx(tt), yc + sh * 0.46); c.stroke(); txt(c, n, sx(tt) + 5, yc - sh * 0.36, { f: F(20, 800), c: col }); });
          c.strokeStyle = "#7c3aed"; c.lineWidth = 2.5; const yb = yc + sh * 0.4; c.beginPath(); c.moveTo(sx(p.tP), yb); c.lineTo(sx(p.tS), yb); c.stroke(); txt(c, `S−P = ${p.dt.toFixed(1)} с → ${p.d.toFixed(0)} км`, sx(p.tS) + 10, yb - 2, { f: F(18, 800), c: "#6d28d9", halo: "#ffffff" }); } }
      for (let s = 0; s <= TEND; s += 20) txt(c, String(s), sx(s), H - 22, { f: F(16, 700), c: "#475569", a: "center" }); txt(c, "хугацаа, с", 12, H - 22, { f: F(16, 700), c: "#475569" });
    });
  }
  const lineY = (k) => (k + 0.5) / 4 * 512, g12 = gate(12);
  function drumClear() { dc.fillStyle = "#fbfaf2"; dc.fillRect(0, 0, 1024, 512); dc.strokeStyle = "rgba(100,116,139,.25)"; dc.lineWidth = 1; for (let x = 0; x < 1024; x += 102.4) { dc.beginPath(); dc.moveTo(x, 0); dc.lineTo(x, 512); dc.stroke(); } td = 0; dtex.needsUpdate = true; }
  function drumDraw(to) { if (!ev || to <= td) return; const g = gainOf(0), ky = 52 / g; dc.strokeStyle = "#111827"; dc.lineWidth = 2.5;
    for (let s = td; s < to - 1e-6; s += 0.2) { const k = Math.min(3, Math.floor(s / LINE)), e = Math.min(to, s + 0.2); if (Math.floor(e / LINE) > k && k < 3) continue; dc.beginPath(); dc.moveTo((s - k * LINE) / LINE * 1024, lineY(k) - clamp(tr(0, s) * ky, -60, 60)); dc.lineTo((e - k * LINE) / LINE * 1024, lineY(k) - clamp(tr(0, e) * ky, -60, 60)); dc.stroke(); }
    td = Math.floor(to / 0.2) * 0.2; dtex.needsUpdate = true; }
  function start() { nq++; ev = mkEv(); t = 0; run = true; picks = null; loc = null; dirty = true; drumClear(); X.act("quake", { n: "Шинэ газар хөдлөлт", icon: "bolt" }); X.step(0); }
  function doPick() {
    if (!ev) start(); if (t < TEND) { t = TEND; run = false; drumDraw(TEND); }
    picks = ev.st.map((s, i) => { const tP = s.tP + X.noise(0.2), tS = s.tS + X.noise(0.35), dt = Math.max(0.3, tS - tP), A = s.A * (1 + X.noise(0.06)); return { tP, tS, dt, d: dt * KF, A, ML: Math.log10(A) + 3 * Math.log10(8 * dt) - 2.92 }; });
    picks.forEach((p, i) => { X.row([STN[i][0], +p.tP.toFixed(1), +p.tS.toFixed(1), +p.dt.toFixed(1), +p.d.toFixed(0), +p.A.toPrecision(3), +p.ML.toFixed(1)]); X.plot(0, +p.dt.toFixed(2), +p.d.toFixed(1)); });
    [1, 2, 3].forEach(X.step); dirty = true;
  }
  function doLocate() {
    if (!picks) doPick();
    let x = 300, y = 300; for (let it = 0; it < 40; it++) { let a = 0, b = 0, cc = 0, gx = 0, gy = 0; STN.forEach((s, i) => { const dx = x - s[1], dy = y - s[2], r = Math.max(1e-6, Math.hypot(dx, dy)), e = r - picks[i].d, jx = dx / r, jy = dy / r; a += jx * jx; b += jx * jy; cc += jy * jy; gx += jx * e; gy += jy * e; }); const det = a * cc - b * b || 1e-9; x -= (cc * gx - b * gy) / det; y -= (a * gy - b * gx) / det; }
    const M = picks.reduce((s, p) => s + p.ML, 0) / 3, t0 = picks.reduce((s, p) => s + p.tP - p.d / VP, 0) / 3;
    loc = { x, y, err: Math.hypot(x - ev.x, y - ev.y), M, t0 }; dirty = true; X.step(4); X.step(5);
    X.result(`Гурван тойрог <b>x = ${x.toFixed(0)} км, y = ${y.toFixed(0)} км</b> цэгт огтлолцов — энэ нь голомтын төв (эпицентр). Жинхэнэ байрлал (${ev.x.toFixed(0)}; ${ev.y.toFixed(0)}) — зөрүү <b>${loc.err.toFixed(1)} км</b>. Зай: d = (t<sub>S</sub> − t<sub>P</sub>) · v<sub>P</sub>v<sub>S</sub>/(v<sub>P</sub> − v<sub>S</sub>) = Δt · ${KF.toFixed(1)} км/с. Магнитуд M<sub>L</sub> = lg A + 3·lg(8Δt) − 2.92 → гурван станцын дундаж <b>${M.toFixed(1)}</b> (өгсөн ${ev.M.toFixed(1)}). Голомтод хөдөлсөн агшин бичлэгийн эхнээс ${t0.toFixed(1)} с. Нэг станц зөвхөн зайг, гурван станц байрлалыг өгнө.`);
  }
  return {
    title: "Сейсмограф — P, S долгионы зөрүүгээр зай, гурван станцаар голомтыг тодорхойлох",
    goal: "Сейсмограммаас P ба S долгионы ирсэн хугацааг тэмдэглэж, S–P зөрүүгээр станцаас голомт хүртэлх зайг, гурван станцын тойргийн огтлолцлоор голомтын төвийг, далайцаар магнитудыг тодорхойлох.",
    kit: ["Бөмбөрт сейсмограф (дүүжин масс, үзэг, цаасан бөмбөр)", "Гурван станцын тоон сейсмограмм", "600 × 600 км-ийн газрын зураг, гортиг", "Рихтерийн номограмм (томьёо)"],
    theory: "<p><b>P (анхдагч, тууш)</b> долгион v<sub>P</sub> ≈ 6.0 км/с, <b>S (хоёрдогч, хөндлөн)</b> долгион v<sub>S</sub> ≈ 3.5 км/с хурдтай тархдаг (царцдаст). S долгион шингэнээр тархдаггүй.</p><p>Станцад S нь P-ээс Δt = d/v<sub>S</sub> − d/v<sub>P</sub> хугацаагаар хоцорно. Эндээс <b>d = Δt · v<sub>P</sub>·v<sub>S</sub> / (v<sub>P</sub> − v<sub>S</sub>) = 8.4·Δt</b> (км, с).</p><p><b>Гурвалжинчлал:</b> станц бүрийг төв болгож d радиустай тойрог татахад гурван тойргийн огтлолцол — голомтын төв (эпицентр).</p><p><b>Рихтерийн магнитуд:</b> M<sub>L</sub> = lg A + 3·lg(8·Δt) − 2.92 (A — хамгийн их далайц, мм). Магнитуд 1-ээр өсөхөд далайц 10 дахин, энерги ≈ 32 дахин нэмэгдэнэ.</p>",
    safety: "Газар хөдлөх үед: бат бөх ширээн доор хоргодож, толгойгоо хамгаал; цонх, шилнээс хол бай; чичирхийлэл зогссоны дараа шатаар гар (лифт бүү ашигла).",
    steps: ["Магнитуд, зайг сонгож газар хөдлөлт үүсгэнэ; P, S долгионы фронт тархахыг зураг дээр ажиглана", "Сейсмограмм бүрээс P ба S долгионы ирсэн агшинг тэмдэглэнэ", "S–P зөрүүгээр станц бүрээс голомт хүртэлх зайг тооцоолно", "Хамгийн их далайцыг хэмжиж магнитудыг үнэлнэ", "Гурван станцыг тойруулан зайн тойрог татаж голомтыг олно", "Жинхэнэ байрлал, магнитудтай харьцуулж алдааг үнэлнэ", "Өөр зай, магнитудаар давтаж S–P ба зайн шугаман хамаарлыг батална"],
    params: [
      { k: "M", n: "Магнитуд", min: 3, max: 8, step: 0.1, v: 5.8 },
      { k: "d", n: "Голомт: Ст-1-ээс зай", u: "км", min: 40, max: 400, step: 5, v: 180 },
      { k: "az", n: "Голомт: Ст-1-ээс азимут", u: "°", min: 0, max: 355, step: 5, v: 120 },
    ],
    actions: [{ k: "quake", n: "Газар хөдлөлт үүсгэх", icon: "bolt", pri: true }, { k: "pick", n: "P, S-ийг тэмдэглэх", icon: "rec" }, { k: "locate", n: "Голомтыг тодорхойлох", icon: "zap" }],
    chart: { x: "S−P хугацаа, с", y: "Голомт хүртэлх зай, км", type: "scatter", fit: true, series: [{ n: "Станцууд", c: "#7c3aed" }] },
    cols: ["Станц", "t P, с", "t S, с", "S−P, с", "Зай, км", "A, мм", "M"],
    view: { pos: [0.2, 7.2, 14.2], target: [0.2, 1.9, -0.3] },
    reset() { X.plotClear(); X.result(null); nq = 0; start(); },
    onParam() { X.note("Шинэ утга дараагийн газар хөдлөлтөд хэрэгжинэ"); },
    onAction(k) { if (k === "quake") { X.result(null); start(); if (X.rows.length >= 6) X.step(6); } else if (k === "pick") { doPick(); X.result(`P, S долгионы ирсэн агшинг гурван станцад тэмдэглэв. S–P: ${picks.map((p, i) => `${STN[i][0].split(" ")[0]} — ${p.dt.toFixed(1)} с → <b>${p.d.toFixed(0)} км</b>`).join("; ")}. Хол станцад долгион хожуу ирж, S–P зөрүү ихэснэ.`); } else if (k === "locate") doLocate(); },
    tick(dt, tt) {
      if (run) { t = Math.min(TEND, t + dt * SPD); dirty = true; if (t >= TEND) run = false; }
      const v = ev ? tr(0, t) / gainOf(0) : 0, k = Math.min(3, Math.floor(t / LINE)), fr = (t - k * LINE) / LINE;
      drum.rotation.x = TAU * (Math.min(fr, 1) - 0.25); pen.position.x = BXs + DL * ((k + 0.5) / 4 - 0.5) + clamp(v, -1.1, 1.1) * 52 / 512 * DL; mass.position.y = 0.6 + clamp(v, -1, 1) * 0.07 * (run ? 1 : 0); spr.scale.y = (1.7 - mass.position.y - 0.36) / 1; spr.position.y = mass.position.y + 0.36;
      if (g12(dt) && dirty) { dirty = run; drumDraw(t); drawBoard(); drawMap(); }
    },
    read() { if (!ev) return []; const r = [["Хугацаа", t.toFixed(0), "с"], ["P фронт", Math.min(999, VP * t).toFixed(0), "км"], ["S фронт", Math.min(999, VS * t).toFixed(0), "км"]];
      if (picks) picks.forEach((p, i) => r.push([`S−P ${STN[i][0].split(" ")[0]}`, p.dt.toFixed(1), "с"])); if (loc) r.push(["Голомт x; y", `${loc.x.toFixed(0)}; ${loc.y.toFixed(0)}`, "км"], ["Магнитуд", loc.M.toFixed(1)], ["Алдаа", loc.err.toFixed(1), "км"]); return r; },
    busy: () => run,
    snap: () => ({ e: ev, t: +t.toFixed(1), r: run, p: picks, l: loc, n: nq }),
    load(s) { if (!s || !s.e) return; ev = s.e; nq = s.n || 1; picks = s.p || null; loc = s.l || null; run = !!s.r; drumClear(); t = s.t || 0; drumDraw(t); dirty = true; },
  };
};

/* ======================= quake.volcano — магмын зуурамтгай чанар, хий, дэлбэрэлтийн хэлбэр ======================= */
QUA.volcano = (X) => {
  const T = X.T, HW = 4.6, DZ = 2.4, Y0 = 1.8, CH = 5.4, CWp = 1150, CHp = Math.round(1150 * CH / (2 * HW)), NRd = 44, NAn = 36;
  const ROCK = (S) => S < 52 ? "базальт" : S < 57 ? "базальт-андезит" : S < 63 ? "андезит" : S < 69 ? "дацит" : "риолит";
  function model(S, w, dP) {
    const lg = Math.max(2, 2 + 0.32 * (S - 48)), Tc = 1200 - 16 * (S - 50), Tk = Tc + 273, x = Math.max(0, w / 100 - 0.0013), k = 1 / (1 + Math.sqrt(1e4 / 10 ** lg)), xe = x * k;
    const rhoG = 5e6 * 0.018 / (8.314 * Tk), phi = xe <= 0 ? 0 : 1 / (1 + (1 - xe) * rhoG / (xe * 2400)), expl = phi >= 0.75, RT = xe * 8.314 * Tk / 0.018, u = Math.sqrt(Math.max(0, 2 * RT * Math.log((dP * 0.3e6 + 1e5) / 1e5)));
    const Q = Math.min(1500, Math.PI * 81 * dP * 1e6 / (8 * 10 ** lg * 5000)); let H, Lk, vei, type, mer = 0;
    if (expl) { const rv = 8 + dP * 1.5; mer = dP * 0.02e6 / RT * u * Math.PI * rv * rv; H = Math.min(45, 0.236 * mer ** 0.25); const vol = mer * (1 + dP / 8) * 3600 / 1000; vei = clamp(Math.floor(Math.log10(vol) - 4), 1, 8); Lk = 0;
      type = H < 10 ? "Вулкан маягийн (тэсрэлттэй)" : H < 25 ? "Плиний дэд (хүчтэй тэсрэлт)" : "Плиний (аварга тэсрэлт)"; }
    else { H = (u * 0.5) ** 2 / (2 * 9.81) / 1000; Lk = Math.max(0.1, 1.3 * Q ** 0.47); vei = lg < 3.5 ? 0 : 1; type = lg < 3.5 ? "Хавай маягийн (лаавын оргилуур, урсгал)" : lg < 5 ? "Стромболи маягийн (үе үе шидэлт)" : "Лаавын бөмбөгөр (зуурамтгай шахалт)"; }
    return { lg, Tc, xe, phi, expl, u, Q, H, Lk, vei, type, mer, k: clamp((S - 45) / 30, 0, 1) };
  }
  const shape = (k) => ({ Hc: lerp(0.9, 2.7, k ** 0.8), wc: lerp(2.6, 1.15, k), pw: lerp(1.6, 1.1, k) });
  let SH = shape(0.5);
  const hp = (r) => SH.Hc * Math.exp(-((r / SH.wc) ** SH.pw)) - 0.16 * Math.sqrt(SH.Hc) * Math.exp(-((r / 0.17) ** 2));
  const ventY = () => Y0 + hp(0);
  /* ---- 3D: суурь блок, хагас конус (өнгөт оройтой тор), зүсэлтийн нүүр ---- */
  X.add(X.box(2 * HW, Y0, DZ, "#7a5a3c", { r: 0.95 }), 0, 0, -DZ / 2); X.add(X.rbox(2 * HW + 0.3, 0.05, DZ + 0.5, 0.02, "#3f3f46"), 0, 0, -DZ / 2 + 0.05);
  const sgeo = new T.BufferGeometry(), nV = (NRd + 1) * (NAn + 1), spos = new Float32Array(nV * 3), scol = new Float32Array(nV * 3), sidx = [];
  for (let a = 0; a < NAn; a++) for (let r = 0; r < NRd; r++) { const i = a * (NRd + 1) + r; sidx.push(i, i + 1, i + NRd + 1, i + 1, i + NRd + 2, i + NRd + 1); }
  sgeo.setAttribute("position", new T.BufferAttribute(spos, 3)); sgeo.setAttribute("color", new T.BufferAttribute(scol, 3)); sgeo.setIndex(sidx);
  const surf = X.add(new T.Mesh(sgeo, own(X, "#ffffff", { vc: true, r: 0.95, side: 1 })), 0, 0, 0); X.tag(surf, "Галт уулын гадаргуу — конусын хэлбэр магмын зуурамтгай чанараас хамаарна");
  const C = { g: X.col("#6f9a4c"), b: X.col("#5b4a3e"), d: X.col("#3b3533"), s: X.col("#eef2f5"), t: X.col("#000000") };
  function buildSurf(k) {
    for (let a = 0; a <= NAn; a++) { const th = Math.PI + Math.PI * a / NAn, cs = Math.cos(th), sn = Math.sin(th), rm = Math.min(HW / Math.max(1e-6, Math.abs(cs)), DZ / Math.max(1e-6, Math.abs(sn)));
      for (let r = 0; r <= NRd; r++) { const rr2 = rm * (r / NRd) ** 1.5, i = (a * (NRd + 1) + r) * 3, h = hp(rr2); spos[i] = rr2 * cs; spos[i + 1] = Y0 + 0.012 + Math.max(0, h); spos[i + 2] = rr2 * sn;
        const f = clamp(h / SH.Hc, 0, 1); C.t.copy(C.g).lerp(k < 0.35 ? C.d : C.b, sstep(0.04, 0.3, f)); if (k > 0.45) C.t.lerp(C.s, sstep(0.72, 0.9, f) * sstep(0.45, 0.7, k)); if (rr2 < 0.2) C.t.copy(C.d); scol[i] = C.t.r; scol[i + 1] = C.t.g; scol[i + 2] = C.t.b; } }
    sgeo.attributes.position.needsUpdate = true; sgeo.attributes.color.needsUpdate = true; sgeo.computeVertexNormals(); sgeo.computeBoundingSphere();
  }
  const [fcv, fc] = canvas(CWp, CHp), ftex = ctex(X, fcv), fm = basic(X, { map: ftex, tr: true, side: 1 }); fm.alphaTest = 0.5; fm.transparent = false; fm.depthWrite = true;
  const face = new T.Mesh(new T.PlaneGeometry(2 * HW, CH), fm); X.add(face, 0, CH / 2, 0.004); X.tag(face, "Зүсэлт — магмын голомт, суваг, лаав ба үнсний үе давхарга");
  const px = (x) => (x + HW) / (2 * HW) * CWp, py = (y) => (1 - y / CH) * CHp, ku = CWp / (2 * HW);
  let mlev = 0, flowL = 0, glowI = 0, R = null;
  function drawFace() {
    const c = fc, k = R.k; c.clearRect(0, 0, CWp, CHp);
    const prof = (sc, dy) => { c.beginPath(); c.moveTo(px(-HW), py(Y0)); for (let i = 0; i <= 120; i++) { const x = -HW + 2 * HW * i / 120; c.lineTo(px(x), py(Y0 + Math.max(0, hp(Math.abs(x) / sc) * sc - dy))); } c.lineTo(px(HW), py(Y0)); };
    // царцдас
    [["#8a6a48", Y0, 1.25], ["#9c7a55", 1.25, 0.8], ["#7c5f47", 0.8, 0.35], ["#5f4a3d", 0.35, 0]].forEach(([col, a, b]) => { c.fillStyle = col; c.fillRect(0, py(a), CWp, py(b) - py(a) + 1); });
    c.strokeStyle = "rgba(40,25,15,.35)"; c.lineWidth = 2; [1.25, 0.8, 0.35].forEach((y) => { c.beginPath(); for (let i = 0; i <= 40; i++) { const x = -HW + 2 * HW * i / 40; i ? c.lineTo(px(x), py(y + 0.03 * Math.sin(i * 0.9 + y * 7))) : c.moveTo(px(x), py(y)); } c.stroke(); });
    // конус: лаав/үнсний ээлжилсэн үе
    c.save(); prof(1, 0); c.closePath(); c.clip(); c.fillStyle = k < 0.35 ? "#4a403b" : "#6b5546"; c.fillRect(0, 0, CWp, py(Y0) + 1);
    for (let j = 1; j <= 6; j++) { prof(1 - j * 0.13, 0); c.strokeStyle = j % 2 ? (k < 0.35 ? "rgba(20,16,14,.6)" : "rgba(200,190,175,.55)") : "rgba(60,40,30,.6)"; c.lineWidth = k < 0.35 ? 2.5 : 4; c.stroke(); }
    c.restore();
    // магмын голомт
    const gx = px(0), gy = py(0.62), g = c.createRadialGradient(gx, gy, 5, gx, gy, 1.7 * ku); g.addColorStop(0, `rgb(255,${200 + glowI * 40 | 0},${90 + glowI * 60 | 0})`); g.addColorStop(0.55, "#f97316"); g.addColorStop(1, "#9a2a0a");
    c.fillStyle = g; c.beginPath(); c.ellipse(gx, gy, 1.65 * ku, 0.44 * ku, 0, 0, TAU); c.fill(); c.strokeStyle = "#5c1a06"; c.lineWidth = 4; c.stroke();
    c.fillStyle = "#c2410c"; c.beginPath(); c.moveTo(px(1.1), py(0.8)); c.lineTo(px(2.6), py(1.42)); c.lineTo(px(2.7), py(1.36)); c.lineTo(px(1.3), py(0.72)); c.closePath(); c.fill();
    // суваг
    const vy = ventY(), cw = lerp(0.1, 0.06, k); c.fillStyle = "#3a1c10"; c.beginPath(); c.moveTo(px(-cw * 1.6), py(1.0)); c.lineTo(px(-cw), py(vy)); c.lineTo(px(cw), py(vy)); c.lineTo(px(cw * 1.6), py(1.0)); c.closePath(); c.fill();
    const my = lerp(1.0, vy + 0.02, mlev); c.fillStyle = mix("#ef4444", "#fdba74", 0.4 + 0.4 * glowI); c.beginPath(); c.moveTo(px(-cw * 1.4), py(1.0)); c.lineTo(px(-cw * 0.8), py(my)); c.lineTo(px(cw * 0.8), py(my)); c.lineTo(px(cw * 1.4), py(1.0)); c.closePath(); c.fill();
    // лаавын урсгал (зүсэлт дээр нимгэн үе)
    if (flowL > 0.03) { c.strokeStyle = "#f97316"; c.lineWidth = 7; c.lineCap = "round"; [-1, 1].forEach((s) => { c.beginPath(); for (let i = 0; i <= 30; i++) { const r = 0.12 + flowL * i / 30; i ? c.lineTo(px(s * r), py(Y0 + Math.max(0, hp(r)) + 0.02)) : c.moveTo(px(s * r), py(Y0 + Math.max(0, hp(r)) + 0.02)); } c.stroke(); }); }
    c.strokeStyle = "#1f1611"; c.lineWidth = 3; prof(1, 0); c.stroke(); c.strokeRect(1.5, py(Y0), CWp - 3, CHp - py(Y0) - 1.5);
    txt(c, "Магмын голомт", gx, gy + 4, { f: F(24, 800), a: "center", c: "#3b0d02" }); txt(c, "Дайк", px(2.75), py(1.5), { f: F(18, 700), c: "#fde68a" }); txt(c, "Царцдас", px(-4.4), py(0.18), { f: F(19, 700), c: "#e7d7c2" });
    ftex.needsUpdate = true;
  }
  // бөөмс: үнс, улайссан бөмбөг, лаавын урсгал
  const NA = 230, NB = 90, NF = 70, m4 = new T.Matrix4();
  const ash = inst(X, new T.IcosahedronGeometry(0.13, 0), own(X, "#8b8f97", { flat: true, r: 1 }), NA), bomb = inst(X, new T.SphereGeometry(0.05, 8, 6), own(X, "#ff8a1f", { e: "#ff5a00", ei: 2.2 }), NB), flowMat = own(X, "#ff6a1a", { e: "#ff3d00", ei: 1.8, r: 0.6 }), flow = inst(X, new T.SphereGeometry(0.1, 8, 6), flowMat, NF);
  const PA = Array.from({ length: NA }, () => ({ a: -1 })), PB = Array.from({ length: NB }, () => ({ a: -1 })), rf = rng(5), PF = Array.from({ length: NF }, (_, i) => ({ th: i < 8 ? (i % 2 ? Math.PI + 0.04 : TAU - 0.04) : Math.PI + rf() * Math.PI, ph: rf(), s: 0.7 + rf() * 0.6 }));
  const glowS = X.add(X.sphere(0.16, own(X, "#ffb347", { e: "#ff6a00", ei: 3 }), { seg: 12 }), 0, 0, -0.05);
  const lV = X.label("Тогоо (кратер)", [0, 5, 0]), lC = X.label("", [0, 6.2, 0], { cls: "big" }), lCh = X.label("", [-3.2, 0.9, 0.2]);
  let te = -1, dirty = true, shapeDirty = true, done = false; const g10 = gate(10);
  const cur = () => model(+X.p.si, +X.p.gas, +X.p.dp);
  const hd = () => R.expl ? clamp(1.0 + 1.25 * Math.log(1 + R.H / 3), 1.2, 4.4) : clamp(R.H * 2.2, 0.12, 1.5); // харагдах баганын өндөр
  const concl = () => `SiO₂ ${X.p.si}% (${ROCK(+X.p.si)}), T ≈ ${R.Tc.toFixed(0)} °C → зуурамтгай чанар η ≈ 10<sup>${R.lg.toFixed(1)}</sup> Па·с. Хий ${(+X.p.gas).toFixed(1)}%-иас магмд баригдан үлдэх нь ${(R.xe * 100).toFixed(2)}% → суваг дахь хийн эзлэхүүний хувь φ = ${(R.phi * 100).toFixed(0)}% ${R.expl ? "≥ 75% — магма <b>бутарч тэсэрнэ</b>" : "&lt; 75% — хий чөлөөтэй гарч магма <b>тайван асгарна</b>"}. Хэлбэр: <b>${R.type}</b>. ${R.expl ? `Гарах хурд ${R.u.toFixed(0)} м/с, массын зарцуулалт ${R.mer.toExponential(1).replace("e+", "·10^")} кг/с → баганын өндөр H = 0.236·Ṁ<sup>¼</sup> = <b>${R.H.toFixed(1)} км</b>, VEI <b>${R.vei}</b>. Үнс, пирокласт урсгал — эгц давхраат галт уул (стратовулкан).` : `Лаавын зарцуулалт Q = ${R.Q >= 1 ? R.Q.toFixed(0) : R.Q.toExponential(1)} м³/с, урсгалын урт ≈ <b>${R.Lk.toFixed(1)} км</b>, оргилуурын өндөр ${(R.H * 1000).toFixed(0)} м, VEI ${R.vei}. ${R.lg < 3.5 ? "Шингэн лаав хол урсаж налуу бамбай галт уул үүсгэнэ." : "Зуурамтгай лаав амсрын ойролцоо хуримтлагдана."}`}`;
  return {
    title: "Галт уулын дэлбэрэлт — магмын найрлага, хий, даралт хэлбэрийг хэрхэн тодорхойлох",
    goal: "Магмын цахиурын агууламж (зуурамтгай чанар), ууссан хийн хэмжээ, голомтын даралтыг өөрчилж, дэлбэрэлт тайван (лаавын урсгал) эсвэл тэсрэлттэй (үнсний багана) болох нөхцөлийг тогтоох.",
    kit: ["Галт уулын зүсэлттэй загвар (конус, суваг, магмын голомт)", "Магмын найрлага тохируулагч (SiO₂ 45–75%)", "Хийн агууламж, даралтын хяналт", "Баганын өндөр, лаавын урсгалын хэмжүүр"],
    theory: "<p><b>Зуурамтгай чанар:</b> SiO₂ ихсэхэд магмын Si–O сүлжээ нягтарч η огцом өснө: базальт (50%) ~10²–10³ Па·с, андезит (60%) ~10⁵–10⁶, риолит (72%) ~10⁹–10¹⁰ Па·с. Загварт lg η = 2 + 0.32·(SiO₂ − 48).</p><p><b>Хий:</b> магма дээшлэхэд даралт буурч ууссан H₂O, CO₂ бөмбөлөг болон ялгарна. Шингэн магмаас хий чөлөөтэй гарна; зуурамтгай магмд баригдана. Бөмбөлгийн эзлэхүүний хувь <b>φ ≥ 75%</b> болоход магма бутарч (фрагментаци) тэсэрнэ.</p><p><b>Баганын өндөр:</b> H ≈ 0.236·Ṁ<sup>1/4</sup> км (Ṁ — массын зарцуулалт, кг/с). Гарах хурд u² ≈ 2·n·R·T/μ · ln(P/P₀).</p><p><b>Лаавын зарцуулалт</b> (Пуазейль): Q = π·r⁴·ΔP / (8·η·L); урсгалын урт ≈ 1.3·Q<sup>0.47</sup> км.</p><p><b>VEI</b> — гарсан материалын эзлэхүүний логарифм хэмжээс (0–8): VEI 5 ≥ 1 км³.</p>",
    safety: "Загвар хялбаршуулсан. Бодит галт уулын аюул: пирокласт урсгал (700 °C, 100+ км/ц), лахар (шавар урсгал), үнс, хорт хий. Идэвхтэй галт уулын хориотой бүсэд нэвтэрч болохгүй.",
    steps: ["Базальт магмаар (SiO₂ ≈ 50%) дэлбэрүүлж лаавын урсгал, оргилуурыг ажиглана", "SiO₂-г нэмэгдүүлж конусын хэлбэр, зуурамтгай чанар хэрхэн өөрчлөгдөхийг тэмдэглэнэ", "Хийн агууламжийг өсгөж тэсрэлттэй горимд шилжих босгыг олно", "Баганын өндөр, лаавын урт, VEI-г бүртгэнэ", "Хийн агууламжаас баганын өндөр хамаарах графикийг байгуулна", "Бамбай ба давхраат галт уулын ялгааг дүгнэнэ"],
    params: [
      { k: "si", n: "SiO₂ (цахиурын агууламж)", u: "%", min: 45, max: 75, step: 1, v: 60 },
      { k: "gas", n: "Ууссан хий (H₂O)", u: "%", min: 0.2, max: 6, step: 0.1, v: 3 },
      { k: "dp", n: "Голомтын илүүдэл даралт", u: "МПа", min: 5, max: 50, step: 1, v: 20 },
    ],
    actions: [{ k: "erupt", n: "Дэлбэрүүлэх", icon: "fire", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "curve", n: "Хийн нөлөөг судлах", icon: "zap" }],
    chart: { x: "Ууссан хий, %", y: "Багана / оргилуурын өндөр, км", type: "both", logy: true, series: [{ n: "Загварын муруй", c: "#dc2626" }, { n: "Бүртгэсэн", c: "#2563eb" }] },
    cols: ["SiO₂, %", "Хий, %", "ΔP, МПа", "lg η", "Хэлбэр", "Өндөр, км", "Лаав, км", "VEI"],
    view: { pos: [0.3, 5.6, 15], target: [0, 3.4, 0] },
    reset() { te = -1; done = false; mlev = 0.25; flowL = 0; glowI = 0; dirty = shapeDirty = true; for (const p of PA) p.a = -1; for (const p of PB) p.a = -1; X.plotClear(); X.result(null); flowMat.emissiveIntensity = 1.8; },
    onParam(k) { dirty = true; if (k === "si") { shapeDirty = true; X.step(1); } else if (k === "gas") X.step(2); if (te < 0) { flowL = 0; done = false; } },
    onAction(k) {
      R = cur();
      if (k === "erupt") { te = 0; done = false; flowL = 0; flowMat.emissiveIntensity = 1.8; X.result(null); X.step(0); }
      else if (k === "rec") { X.row([+X.p.si, +X.p.gas, +X.p.dp, +R.lg.toFixed(1), R.type.split(" (")[0], +R.H.toFixed(R.H < 1 ? 3 : 1), +R.Lk.toFixed(1), R.vei]); X.plot(1, +X.p.gas, +Math.max(0.001, R.H).toFixed(3)); X.step(3); X.result(concl()); if (X.rows.length >= 3) X.step(5); }
      else if (k === "curve") { const pts = []; let thr = null; for (let w = 0.2; w <= 6.001; w += 0.1) { const m = model(+X.p.si, w, +X.p.dp); pts.push([+w.toFixed(1), +Math.max(0.001, m.H).toFixed(3)]); if (m.expl && thr == null) thr = w; } X.plotSet(0, pts); X.step(4);
        X.result(`SiO₂ = ${X.p.si}%, ΔP = ${X.p.dp} МПа үед: ${thr == null ? "хийн агууламж 6% хүртэл нэмэгдсэн ч магма шингэн тул хий чөлөөтэй гарч <b>тэсрэхгүй</b> — зөвхөн лаавын оргилуурын өндөр өснө." : `хий <b>≈ ${thr.toFixed(1)}%</b>-д хүрэхэд тайван асгаралтаас тэсрэлттэй горимд огцом шилжиж, баганын өндөр метрээс хэдэн арван километр болж үсэрнэ (логарифм тэнхлэг).`} Хий — дэлбэрэлтийн «хөдөлгүүр», зуурамтгай чанар — хийг барих «таг».`); }
    },
    tick(dt, tt) {
      if (!R || dirty) R = cur();
      if (shapeDirty && g10(dt)) { shapeDirty = false; SH = shape(R.k); buildSurf(R.k); dirty = true; glowS.position.y = ventY() - 0.05; lV.pos = [0, ventY() + 0.35, -0.2]; }
      let I = 0;
      if (te >= 0) { te += dt; I = sstep(1.6, 2.6, te) * (1 - sstep(11, 13.5, te)); mlev = Math.max(mlev, sstep(0, 2.2, te)); glowI = 0.5 + 0.5 * Math.sin(te * 9); if (!R.expl) flowL = clamp(R.Lk, 0.2, 4.2) * sstep(2, 12, te);
        if (te > 14) { te = -1; done = true; mlev = 0.3; glowI = 0; X.result(concl()); } dirty = true; }
      if (done && !R.expl) flowMat.emissiveIntensity = Math.max(0.25, flowMat.emissiveIntensity - dt * 0.25);
      // үнсний багана
      const vy = ventY(), H = hd(), nA = R.expl ? Math.round(NA * I) : Math.round(18 * I), drift = 0.5;
      for (let i = 0; i < NA; i++) { const p = PA[i];
        if (p.a < 0) { if (i < nA && Math.random() < dt * 3) { p.a = 0; p.x = (Math.random() - 0.5) * 0.14; p.z = -Math.random() * 0.14; p.y = vy; const a = Math.random() * Math.PI + Math.PI; p.dx = Math.cos(a); p.dz = Math.sin(a) * 0.6; p.v = (R.expl ? 2.2 + H * 0.5 : 0.7) * (0.75 + Math.random() * 0.5); p.top = vy + H * (0.82 + Math.random() * 0.25); p.life = R.expl ? 3.6 + Math.random() * 2 : 2 + Math.random(); p.s = 0.6 + Math.random() * 0.7; } }
        else { p.a += dt; const up = p.top - p.y; if (up > 0.05) { p.y += Math.min(p.v, up * 2.2 + 0.25) * dt; const sp = 0.1 + 0.25 * (p.y - vy) / Math.max(0.5, H); p.x += p.dx * sp * dt; p.z += p.dz * sp * dt; } else { p.x += (p.dx * (R.expl ? 0.9 : 0.2) + drift) * dt; p.z += p.dz * 0.5 * dt; p.y -= 0.05 * dt; } if (p.a > p.life) p.a = -1; }
        if (p.a < 0) m4.makeScale(0, 0, 0); else { const s = p.s * (0.5 + 1.5 * Math.min(1, p.a / 2.2)) * Math.min(1, (p.life - p.a) * 2) * (R.expl ? 1 : 0.5); m4.makeScale(s, s, s); m4.setPosition(p.x, p.y, Math.min(p.z, -0.12 * s)); }
        ash.setMatrixAt(i, m4); }
      ash.instanceMatrix.needsUpdate = true;
      // улайссан бөмбөг (оргилуур)
      const nB = Math.round(NB * I * (R.expl ? 0.35 : 1)), v0 = Math.sqrt(2 * 6 * (R.expl ? 1.1 : H));
      for (let i = 0; i < NB; i++) { const p = PB[i];
        if (p.a < 0) { if (i < nB && Math.random() < dt * 5) { p.a = 0; p.x = 0; p.z = -0.05; p.y = vy; const a = Math.PI + Math.random() * Math.PI, sp = 0.15 + Math.random() * (R.expl ? 0.9 : 0.45); p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp * 0.6; p.vy = v0 * (0.6 + Math.random() * 0.45); } }
        else { p.a += dt; p.vy -= 6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < Y0 + Math.max(0, hp(Math.hypot(p.x, p.z)))) p.a = -1; }
        if (p.a < 0) m4.makeScale(0, 0, 0); else m4.makeTranslation(p.x, p.y, Math.min(p.z, -0.05)); bomb.setMatrixAt(i, m4); }
      bomb.instanceMatrix.needsUpdate = true;
      // лаавын урсгал
      const mv = te >= 0 ? tt * 0.12 : 0;
      for (let i = 0; i < NF; i++) { const p = PF[i]; if (flowL < 0.05) m4.makeScale(0, 0, 0); else { const f = (p.ph + mv) % 1, r = 0.1 + f * flowL * (0.55 + 0.45 * p.s / 1.3), cs = Math.cos(p.th), sn = Math.sin(p.th), rm = Math.min(HW / Math.max(1e-6, Math.abs(cs)), DZ / Math.max(1e-6, Math.abs(sn))), rc = Math.min(r, rm - 0.05), s = p.s * (R.lg > 5 ? 1.5 : 1); m4.makeScale(s, s * 0.45, s); m4.setPosition(rc * cs, Y0 + Math.max(0, hp(rc)) + 0.03, rc * sn); } flow.setMatrixAt(i, m4); }
      flow.instanceMatrix.needsUpdate = true;
      glowS.visible = te >= 0 || mlev > 0.9; glowS.scale.setScalar(1 + 0.25 * Math.sin(tt * 11));
      if (g10(dt) && dirty) { dirty = te >= 0; drawFace();
        lC.set(R.expl ? `Үнсний багана ${R.H.toFixed(1)} км · VEI ${R.vei}` : `Лаав ${R.Lk.toFixed(1)} км · оргилуур ${(R.H * 1000).toFixed(0)} м`); lC.pos = [0, Math.min(8.6, ventY() + (te >= 0 || done ? hd() : 0.6) + 0.9), 0]; lCh.set(`ΔP = ${X.p.dp} МПа · η ≈ 10^${R.lg.toFixed(1)} Па·с`); }
    },
    read() { const m = R || cur(); return [["Чулуулаг", ROCK(+X.p.si)], ["Температур", m.Tc.toFixed(0), "°C"], ["lg η", m.lg.toFixed(1), "Па·с"], ["Хийн хувь φ", (m.phi * 100).toFixed(0), "%"], ["Горим", m.expl ? "тэсрэлттэй" : "тайван"], [m.expl ? "Баганын өндөр" : "Оргилуур", m.expl ? m.H.toFixed(1) : (m.H * 1000).toFixed(0), m.expl ? "км" : "м"], ["Лаавын урт", m.expl ? "—" : m.Lk.toFixed(1), m.expl ? "" : "км"], ["VEI", String(m.vei)]]; },
    busy: () => te >= 0,
    snap: () => ({ t: +te.toFixed(1), d: done }),
    load(s) { if (!s) return; te = s.t ?? -1; done = !!s.d; R = cur(); if (done && !R.expl) flowL = clamp(R.Lk, 0.2, 4.2); dirty = shapeDirty = true; },
  };
};

/* ======================= quake.plate — литосферийн хавтангийн хил ======================= */
QUA.plate = (X) => {
  const T = X.T, U = 250, HX = 6, HZ = 1.5, YM = 2.8, DIP = 40 * D2R, NE = 44;
  const TY = { oc: "Далай–эх газрын мөргөлдөөн (шумбалт)", cc: "Эх газар–эх газрын мөргөлдөөн", div: "Тэлэлт (далайн дундын нуруу)", tr: "Хажуу гулсалт (трансформ хагарал)" };
  /* ---- манти ---- */
  const [mcv, mc] = canvas(960, 224); { const g = mc.createLinearGradient(0, 0, 0, 224); g.addColorStop(0, "#f59e0b"); g.addColorStop(0.35, "#ea580c"); g.addColorStop(1, "#9a2c0a"); mc.fillStyle = g; mc.fillRect(0, 0, 960, 224); const R = rng(3); for (let i = 0; i < 260; i++) { mc.fillStyle = `rgba(255,${180 + R() * 60 | 0},90,${0.05 + R() * 0.1})`; mc.beginPath(); mc.ellipse(R() * 960, R() * 224, 10 + R() * 40, 3 + R() * 6, 0, 0, TAU); mc.fill(); }
    mc.strokeStyle = "rgba(255,255,255,.35)"; mc.lineWidth = 2; mc.setLineDash([10, 8]); mc.beginPath(); mc.moveTo(0, 224 * (1 - (YM - 660 / U) / YM)); mc.lineTo(960, 224 * (1 - (YM - 660 / U) / YM)); mc.stroke(); mc.setLineDash([]); txt(mc, "660 км", 10, 224 * (1 - (YM - 660 / U) / YM) - 12, { f: F(15, 700), c: "rgba(255,255,255,.8)" }); txt(mc, "Астеносфер (уян манти)", 10, 24, { f: F(17, 800), c: "#431407" }); }
  const mtex = ctex(X, mcv), mant = X.add(X.box(2 * HX, YM, 2 * HZ - 0.2, own(X, "#ea580c", { r: 0.8, e: "#7c2d12", ei: 0.35 })), 0, 0, -0.1); X.tag(mant, "Манти — халуун, уян; дотоод урсгал (конвекци) хавтанг хөдөлгөнө");
  X.add(new T.Mesh(new T.PlaneGeometry(2 * HX, YM), basic(X, { map: mtex })), 0, YM / 2, HZ - 0.198);
  X.add(X.rbox(2 * HX + 0.4, 0.05, 2 * HZ + 0.4, 0.02, "#3f3f46"), 0, 0, 0);
  // хөдөлгөөний чиглэлийн сумтай гадаргуу
  const [acv, ac] = canvas(256, 128); ac.clearRect(0, 0, 256, 128); ac.strokeStyle = "rgba(255,255,255,.75)"; ac.lineWidth = 7; ac.lineCap = "round"; [32, 96].forEach((y) => [40, 168].forEach((x) => { ac.beginPath(); ac.moveTo(x, y); ac.lineTo(x + 48, y); ac.moveTo(x + 30, y - 16); ac.lineTo(x + 48, y); ac.lineTo(x + 30, y + 16); ac.stroke(); }));
  const arrowTop = (w, d, flip) => { const t = ctex(X, acv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w / 2 * (flip ? -1 : 1), d / 1.5); const m = flat(X, w, d, basic(X, { map: t, tr: true })); m.renderOrder = 4; m.userData.tex = t; return m; };
  const bgeo = (c, o) => { const g = new T.BoxGeometry(1, 1, 1); g.translate(0.5, 0.5, 0); return new T.Mesh(g, typeof c === "string" ? X.mat(c, o || { r: 0.85 }) : c); }; // x: 0..1, y: 0..1
  const OC = "#3f4652", CO = "#b79a68", GR = "#7fae56", waterM = own(X, "#3b9be0", { op: 0.55, r: 0.1 });
  const G = {}; for (const k in TY) { G[k] = new T.Group(); X.g.add(G[k]); }
  /* ---- oc: шумбалт ---- */
  const A = {}; {
    const g = G.oc; A.oc = bgeo(OC); A.oc.scale.set(HX, 0.32, 2 * HZ); A.oc.position.set(-HX, YM, 0); g.add(A.oc); X.tag(A.oc, "Далайн хавтан — нягт базальт (≈3.0 г/см³), нимгэн");
    A.wat = bgeo(waterM); A.wat.scale.set(HX + 0.25, 0.14, 2 * HZ); A.wat.position.set(-HX, YM + 0.32, 0); A.wat.renderOrder = 3; g.add(A.wat); X.tag(A.wat, "Далай");
    A.co = bgeo(CO); A.co.scale.set(HX, 0.62, 2 * HZ); A.co.position.set(0, YM - 0.1, 0); g.add(A.co); X.tag(A.co, "Эх газрын хавтан — хөнгөн боржин (≈2.7 г/см³), зузаан");
    A.top = flat(X, HX - 0.3, 2 * HZ, X.mat(GR, { r: 0.95 })); A.top.position.set(HX / 2 + 0.15, YM + 0.522, 0); g.add(A.top);
    A.piv = new T.Group(); A.piv.position.set(0, YM + 0.32, 0); A.piv.rotation.z = -DIP; g.add(A.piv); const sg2 = new T.BoxGeometry(1, 0.32, 2 * HZ); sg2.translate(0.5, -0.16, 0); A.slab = new T.Mesh(sg2, X.mat(OC, { r: 0.85 })); A.piv.add(A.slab); X.tag(A.slab, "Шумбаж буй хавтан (слэб) — Бениоффын бүс");
    A.arr = arrowTop(HX - 0.4, 2 * HZ, false); A.arr.position.set(-HX / 2 - 0.2, YM + 0.33, 0); g.add(A.arr);
    A.vol = [-0.9, 0, 0.9].map((z) => { const v = new T.Group(); v.position.set(0.85 + Math.abs(z) * 0.1, YM + 0.52, z); const c = new T.Mesh(new T.ConeGeometry(0.3, 0.42, 14), X.mat("#6b5546", { flat: true, r: 1 })); c.position.y = 0.21; v.add(c); const tp = X.sphere(0.06, "#ff7a1a", { e: "#ff4500", ei: 2.5, seg: 8 }); tp.position.y = 0.42; v.add(tp); g.add(v); X.tag(v, "Галт уулын нум — слэб ≈110 км гүнд хүрэхэд ус ялгарч манти хайлна"); return v; });
    A.mag = [0, 1, 2].map(() => { const m = X.sphere(0.07, "#ffb347", { e: "#ff6a00", ei: 2.5, seg: 8 }); g.add(m); return m; });
  }
  /* ---- cc: уул үүсэх ---- */
  const B = {}; {
    const g = G.cc; B.l = bgeo(CO); B.l.scale.set(3, 0.6, 2 * HZ); B.l.position.set(-HX, YM - 0.1, 0); g.add(B.l); B.r = bgeo(CO); B.r.scale.set(3, 0.6, 2 * HZ); B.r.position.set(3, YM - 0.1, 0); g.add(B.r); X.tag(B.l, "Эх газрын хавтан A"); X.tag(B.r, "Эх газрын хавтан B");
    B.tl = arrowTop(3, 2 * HZ, false); B.tl.position.set(-4.5, YM + 0.505, 0); g.add(B.tl); B.tr = arrowTop(3, 2 * HZ, true); B.tr.position.set(4.5, YM + 0.505, 0); g.add(B.tr);
    [-4.5, 4.5].forEach((x) => { const p = flat(X, 3, 2 * HZ, X.mat(GR, { r: 0.95 })); p.position.set(x, YM + 0.502, 0); g.add(p); });
    B.N = 48; const n = B.N + 1, pos = new Float32Array(n * 4 * 3), idx = [], col = new Float32Array(n * 4 * 3);
    for (let i = 0; i < B.N; i++) { const a = i * 4, b = a + 4; idx.push(a, a + 1, b, a + 1, b + 1, b, /* top: tf(a) tb(a+1) */ a + 2, b + 2, a + 3, a + 3, b + 2, b + 3, /* bottom */ a + 2, a, b, a + 2, b, b + 2, /* front */ a + 1, a + 3, b + 1, a + 3, b + 3, b + 1); }
    B.geo = new T.BufferGeometry(); B.geo.setAttribute("position", new T.BufferAttribute(pos, 3)); B.geo.setAttribute("color", new T.BufferAttribute(col, 3)); B.geo.setIndex(idx);
    B.m = new T.Mesh(B.geo, own(X, "#ffffff", { vc: true, flat: true, r: 0.95, side: 1 })); g.add(B.m); X.tag(B.m, "Үрчийсэн царцдас — уулын нуруу ба гүн «үндэс» (изостази)");
    B.cT = X.col(CO); B.cG = X.col("#8f7a55"); B.cS = X.col("#f1f5f9"); B.cR = X.col("#8a7350"); B.t = X.col("#000000");
  }
  /* ---- div: тэлэлт ---- */
  const D = {}; {
    const g = G.div; D.l = bgeo(OC); D.l.position.set(-HX, YM, 0); g.add(D.l); D.r = bgeo(OC); g.add(D.r); X.tag(D.l, "Хуучин далайн хавтан"); X.tag(D.r, "Хуучин далайн хавтан");
    D.n = bgeo("#5b6472"); D.n.position.y = YM + 0.02; g.add(D.n); X.tag(D.n, "Шинээр үүссэн далайн царцдас");
    const [scv, s] = canvas(1024, 16), R = rng(21); let x = 0, pol = 1; const segs = []; while (x < 512) { const w = 10 + R() * 34; segs.push([x, w, pol]); x += w; pol = -pol; }
    for (const [a, w, p] of segs) { s.fillStyle = p > 0 ? "#1f2937" : "#e5e7eb"; s.fillRect(512 + a, 0, w + 1, 16); s.fillRect(512 - a - w, 0, w + 1, 16); }
    D.st = ctex(X, scv); D.top = flat(X, 1, 2 * HZ, basic(X, { map: D.st })); D.top.position.set(0, YM + 0.325, 0); g.add(D.top); X.tag(D.top, "Соронзон судал — туйл солигдох бүрд царцдаст тэгш хэмтэй бичигдэнэ (тэлэлтийн нотолгоо)");
    D.ridge = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 2 * HZ, 3), X.mat("#7c2d12", { e: "#ff4500", ei: 0.8, flat: true })); D.ridge.rotation.x = Math.PI / 2; D.ridge.rotation.y = Math.PI / 6; D.ridge.position.set(0, YM + 0.3, 0); D.ridge.scale.set(1.6, 1, 0.7); g.add(D.ridge); X.tag(D.ridge, "Далайн дундын нуруу — магма дээшилж шинэ царцдас үүсгэнэ");
    D.up = bgeo(own(X, "#ffb347", { e: "#ff6a00", ei: 1.6 })); D.up.scale.set(0.3, 1.5, 2 * HZ + 0.02); D.up.position.set(-0.15, YM - 1.5, 0); g.add(D.up);
    D.wat = bgeo(waterM); D.wat.scale.set(2 * HX, 0.16, 2 * HZ); D.wat.position.set(-HX, YM + 0.33, 0); D.wat.renderOrder = 5; g.add(D.wat);
    D.al = arrowTop(2.4, 2 * HZ, true); g.add(D.al); D.ar = arrowTop(2.4, 2 * HZ, false); g.add(D.ar);
  }
  /* ---- tr: трансформ ---- */
  const E = {}; {
    const g = G.tr, mkp = (z, s) => { const p = new T.Group(); g.add(p); const b = X.box(2 * HX, 0.6, HZ - 0.01, CO, { r: 0.85 }); b.position.set(0, YM - 0.1, z); p.add(b); const tp = flat(X, 2 * HX, HZ - 0.01, X.mat(GR, { r: 0.95 })); tp.position.set(0, YM + 0.502, z); p.add(tp);
      const rd = X.box(0.14, 0.012, HZ, "#374151"); rd.position.set(-1.2, YM + 0.503, z); p.add(rd); const rv = X.box(0.2, 0.012, HZ, "#3b9be0"); rv.position.set(1.8, YM + 0.503, z); p.add(rv);
      for (let i = -5; i <= 5; i += 1) { const f = X.cyl(0.02, 0.02, 0.14, "#f8fafc", { seg: 6 }); f.position.set(i * 1.05, YM + 0.5, z - s * (HZ / 2 - 0.12)); p.add(f); }
      const ar = arrowTop(2 * HX, 0.5, s < 0); ar.position.set(0, YM + 0.506, z + s * 0.2); p.add(ar); p.userData.ar = ar; return p; };
    E.b = mkp(-HZ / 2, -1); E.f = mkp(HZ / 2, 1); X.tag(E.b, "Арын хавтан — зүүн тийш гулсана"); X.tag(E.f, "Урд хавтан — баруун тийш гулсана");
    E.fault = X.box(2 * HX + 5, 0.02, 0.05, "#dc2626", { e: "#dc2626", ei: 0.8 }); E.fault.position.set(0, YM + 0.5, 0); g.add(E.fault); X.tag(E.fault, "Трансформ хагарал — царцдас үүсэхгүй, устахгүй; зөвхөн хажуу тийш шилжинэ");
  }
  const eq = inst(X, new T.SphereGeometry(0.07, 10, 8), own(X, "#fde047", { e: "#ef4444", ei: 2 }), NE), EQ = Array.from({ length: NE }, () => ({ x: 0, y: -9, z: 0, ph: 0, on: false })), m4 = new T.Matrix4();
  const lL = X.label("", [-4.2, YM + 1.2, 0]), lR = X.label("", [4.2, YM + 1.2, 0]), lC = X.label("", [0, YM + 2.3, 0], { cls: "big" }), lX = X.label("", [0, 1.2, HZ], { cls: "hot" });
  let tm = 8, run = false, dirty = true, lastPlot = -1, res = {}; const g10 = gate(10);
  const calc = (type, v, t) => { const Dk = v * t * 10, r = { D: Dk };
    if (type === "oc") { r.sub = Math.min(Dk, 1100); r.depth = Math.min(660, r.sub * Math.sin(DIP)); r.tv = 110 / Math.sin(DIP) / (v * 10); r.volc = r.depth >= 110; r.out = `Слэб ${r.depth.toFixed(0)} км гүнд${r.volc ? ", галт уул идэвхтэй" : ""}`; }
    else if (type === "cc") { r.W = 300 + 0.3 * Dk; r.dh = Dk * 35 / r.W; const raw = r.dh * (3300 - 2800) / 3300; r.e = 6 * (1 - Math.exp(-raw / 6)); r.root = r.dh - r.e; r.out = `Уул ${r.e.toFixed(1)} км, үндэс ${r.root.toFixed(0)} км`; }
    else if (type === "div") { r.age = t; r.depth = 2.5 + 0.35 * Math.sqrt(t); r.out = `Далайн өргөн ${Dk.toFixed(0)} км`; }
    else r.out = `Хажуу шилжилт ${Dk.toFixed(0)} км`;
    return r; };
  function build() {
    const type = X.p.type, v = +X.p.v, r = res = calc(type, v, tm), Dd = r.D / U, R = rng(17 + Object.keys(TY).indexOf(type)); let ne = 0;
    for (const k in TY) G[k].visible = k === type;
    const put = (x, y, z) => { if (ne < NE) { const e = EQ[ne++]; e.x = x; e.y = y; e.z = z; e.ph = R() * TAU; e.on = true; } };
    if (type === "oc") { const Ls = r.sub / U; A.slab.scale.x = Math.max(0.02, Ls); A.vol.forEach((vv) => vv.scale.setScalar(Math.max(0.001, sstep(110, 260, r.depth)))); A.vv = r.volc;
      for (let i = 0; i < 30; i++) { const s = R() * Ls, z = i < 20 ? HZ + 0.01 : (R() - 0.5) * 2.6; put(s * Math.cos(DIP), YM + 0.3 - s * Math.sin(DIP) - 0.05, z); R(); } for (let i = 0; i < 8; i++) put(-0.3 + R() * 0.8, YM + 0.2, HZ + 0.01);
      lL.set("Далайн хавтан →"); lR.set("Эх газрын хавтан"); lX.set(`Шумбалт: ${r.sub.toFixed(0)} км · слэбийн гүн ${r.depth.toFixed(0)} км`); lX.pos = [1.6, 1.4, HZ]; }
    else if (type === "cc") { const p = B.geo.attributes.position, c = B.geo.attributes.color, sg0 = Math.max(0.35, r.W / U / 2.6), eD = r.e / U * 22, rtD = r.root / U;
      for (let i = 0; i <= B.N; i++) { const x = -3 + 6 * i / B.N, gq = Math.exp(-((x / sg0) ** 2) / 2), rough = 1 + 0.35 * Math.sin(i * 2.3) * Math.sin(i * 0.9 + 1), yt = YM + 0.5 + eD * gq * rough, yb = YM - 0.1 - rtD * gq, a = i * 4;
        p.setXYZ(a, x, yt, HZ); p.setXYZ(a + 1, x, yt, -HZ); p.setXYZ(a + 2, x, yb, HZ); p.setXYZ(a + 3, x, yb, -HZ);
        B.t.copy(B.cT).lerp(B.cG, sstep(0.02, 0.2, eD * gq)).lerp(B.cS, sstep(0.38, 0.55, eD * gq * rough)); c.setXYZ(a, B.t.r, B.t.g, B.t.b); c.setXYZ(a + 1, B.t.r, B.t.g, B.t.b); c.setXYZ(a + 2, B.cR.r, B.cR.g, B.cR.b); c.setXYZ(a + 3, B.cR.r, B.cR.g, B.cR.b); }
      p.needsUpdate = true; c.needsUpdate = true; B.geo.computeVertexNormals(); B.geo.computeBoundingSphere();
      for (let i = 0; i < 34; i++) { const x = (R() - 0.5) * 2.4 * sg0 * 1.6, y = YM + 0.3 - R() * (0.35 + rtD * 0.6); put(x, y, HZ + 0.01); } if (r.D < 5) ne = 0;
      lL.set("Эх газрын хавтан →"); lR.set("← Эх газрын хавтан"); lX.set(`Агшилт ${r.D.toFixed(0)} км → уул ${r.e.toFixed(1)} км (босоо ×22)`); lX.pos = [0, 1.4, HZ]; }
    else if (type === "div") { const h = Math.min(HX - 0.3, Dd / 2); D.l.scale.set(Math.max(0.01, HX - h), 0.32, 2 * HZ); D.r.scale.set(Math.max(0.01, HX - h), 0.32, 2 * HZ); D.r.position.set(h, YM, 0);
      D.n.scale.set(Math.max(0.01, 2 * h), 0.3, 2 * HZ); D.n.position.x = -h; D.top.scale.x = Math.max(0.01, 2 * h); const fr = clamp(tm / 20, 0.001, 1); D.st.repeat.x = fr; D.st.offset.x = 0.5 - fr / 2;
      D.al.position.set(-h - 1.4, YM + 0.326, 0); D.ar.position.set(h + 1.4, YM + 0.326, 0);
      for (let i = 0; i < 16; i++) put((R() - 0.5) * 0.5, YM + 0.25 - R() * 0.25, i < 9 ? HZ + 0.01 : (R() - 0.5) * 2.6); if (r.D < 5) ne = 0;
      lL.set("← Хавтан A"); lR.set("Хавтан B →"); lX.set(`Шинэ далайн өргөн ${r.D.toFixed(0)} км · захын нас ${tm.toFixed(1)} сая жил`); lX.pos = [0, 1.4, HZ]; }
    else { const o = Math.min(2.5, Dd / 2); E.b.position.x = -o; E.f.position.x = o; for (let i = 0; i < 26; i++) put((R() - 0.5) * 9, YM + 0.52, (R() - 0.5) * 0.12); for (let i = 0; i < 8; i++) put(HX - 0.3 - R() * 0.2, YM + 0.4 - R() * 0.3, 0.02); if (r.D < 5) ne = 0;
      lL.set("← Арын хавтан"); lR.set("Урд хавтан →"); lX.set(`Хажуу шилжилт ${r.D.toFixed(0)} км${Dd / 2 > 2.5 ? " (загварт хязгаарлав)" : ""}`); lX.pos = [0, 1.4, HZ]; }
    for (let i = ne; i < NE; i++) EQ[i].on = false;
    lC.set(`${TY[type].split(" (")[0]} · ${v} см/жил · ${tm.toFixed(1)} сая жил`);
  }
  const concl = () => { const type = X.p.type, v = +X.p.v, r = res, base = `v = ${v} см/жил × t = ${tm.toFixed(1)} сая жил → шилжилт <b>D = v·t = ${r.D.toFixed(0)} км</b>. `;
    if (type === "oc") return base + `Нягт далайн хавтан эх газрын доогуур ≈40° налуугаар шумбаж, үзүүр нь <b>${r.depth.toFixed(0)} км</b> гүнд хүрэв. Гүний суваг (траншей) үүснэ; слэб ≈110 км гүнд (${r.tv.toFixed(1)} сая жилийн дараа) ус ялгаруулж манти хайлснаар траншейгаас ≈130 км зайд <b>галт уулын нум</b> ${r.volc ? "идэвхжсэн" : "хараахан үүсээгүй"}. Газар хөдлөлтийн голомт слэбийг дагаж 660 км хүртэл гүнзгийрнэ (Бениоффын бүс). Жишээ: Андын нуруу, Япон.`;
    if (type === "cc") return base + `Хоёр эх газар хоёулаа хөнгөн тул шумбахгүй, царцдас үрчийж зузаарна: бүсийн өргөн ${r.W.toFixed(0)} км, зузаарал Δh = D·35/W = ${r.dh.toFixed(0)} км. Изостазиар үүний ≈15% нь дээш <b>уул (${r.e.toFixed(1)} км)</b>, үлдсэн нь доош <b>үндэс (${r.root.toFixed(0)} км)</b> болно; элэгдэл өндрийг ≈6 км-ээр хязгаарлана. Галт уулгүй, гүехэн хүчтэй газар хөдлөлттэй. Жишээ: Гималай (Энэтхэг ≈5 см/жил), Монгол Алтай, Говь-Алтайн нурууд энэ шахалтын алсын нөлөөгөөр өргөгдсөн.`;
    if (type === "div") return base + `Хавтангууд холдож, завсраар магма дээшлэн шинэ далайн царцдас үүсэв: далайн өргөн <b>${r.D.toFixed(0)} км</b> (тал бүрд ${(r.D / 2).toFixed(0)} км). Захын царцдасны нас ${tm.toFixed(1)} сая жил, хөрч агшсанаар далайн гүн ≈ 2.5 + 0.35·√t = ${r.depth.toFixed(1)} км. Соронзон судлууд нуруунаас хоёр тийш тэгш хэмтэй. Жишээ: Атлантын дундын нуруу (≈2.5 см/жил), Зүүн Африкийн рифт.`;
    return base + `Хавтангууд бие биеэ дайран хажуу тийш гулсаж, хагарлыг хөндлөн гарсан зам, гол <b>${r.D.toFixed(0)} км</b>-ээр зөрөв. Царцдас үүсэхгүй, устахгүй; үрэлтээр хуримтлагдсан хүчдэл огцом суларч гүехэн хүчтэй газар хөдлөлт болно. Жишээ: Сан-Андреас (≈3.5 см/жил), Монголын Булнайн хагарал (1905 оны M 8+ газар хөдлөлт, ≈375 км урт хагарал).`; };
  return {
    title: "Хавтангийн тектоник — мөргөлдөх, холдох, гулсах хил",
    goal: "Литосферийн хавтангийн дөрвөн төрлийн хилийг загварчилж, хөдөлгөөний хурд ба хугацаанаас шилжилт, далайн өргөн, уулын өндөр, слэбийн гүн хэрхэн хамаарахыг тооцоолох.",
    kit: ["Литосфер–мантийн блок загвар (хэвтээ масштаб 1 дм = 250 км)", "Далайн ба эх газрын хавтангийн блок", "Газар хөдлөлтийн голомтын тэмдэглэгээ", "Соронзон судлын зураглал"],
    theory: "<p>Литосфер (царцдас + мантийн дээд хатуу хэсэг, 70–150 км) нь уян астеносфер дээр жилд 1–10 см хурдтай хөдөлдөг хавтангуудад хуваагдана. <b>Шилжилт D = v·t</b>: 1 см/жил × 1 сая жил = 10 км.</p><p><b>Ойртох хил:</b> далайн хавтан (ρ ≈ 3.0) эх газрын (ρ ≈ 2.7) доогуур шумбана → траншей, галт уулын нум, гүний газар хөдлөлт. Хоёр эх газар мөргөлдвөл царцдас зузаарч уул үүснэ; изостазийн тэнцвэрээр өндөр ≈ Δh·(ρ<sub>м</sub> − ρ<sub>ц</sub>)/ρ<sub>м</sub> ≈ 0.15·Δh.</p><p><b>Холдох хил:</b> далайн дундын нуруунд шинэ царцдас үүснэ; далайн гүн ≈ 2.5 + 0.35·√(нас, сая жил) км.</p><p><b>Гулсах хил:</b> трансформ хагарал — хавтангууд хажуу тийш зөрнө.</p><p>Газар хөдлөлтийн 90 гаруй хувь, идэвхтэй галт уулын дийлэнх нь хавтангийн хилийн дагуу оршино.</p>",
    safety: "Загварт уулын өндрийг 22 дахин томруулсан; гүн, зайн масштаб бодит. Хавтангийн хөдөлгөөн хурууны хумс ургах хурдтай тэнцүү — өөрчлөлт сая сая жилээр хуримтлагдана.",
    steps: ["Хилийн төрлийг сонгож хавтангийн төрөл (далайн / эх газрын), хөдөлгөөний чиглэлийг тодорхойлно", "Хугацааг гүйлгэж гадаргын хэлбэр хэрхэн өөрчлөгдөхийг ажиглана", "Газар хөдлөлтийн голомт, галт уулын байрлалыг тэмдэглэнэ", "Шилжилт D = v·t-г тооцож бүртгэнэ", "Хурдыг өөрчилж ижил хугацаанд үр дүн хэрхэн өөрчлөгдөхийг харьцуулна", "Дөрвөн төрлийн хилийг харьцуулж дүгнэнэ"],
    params: [
      { k: "type", n: "Хилийн төрөл", opts: Object.entries(TY), v: "oc" },
      { k: "v", n: "Хөдөлгөөний хурд", u: "см/жил", min: 1, max: 10, step: 0.5, v: 5 },
      { k: "t", n: "Хугацаа", u: "сая жил", min: 0, max: 20, step: 0.5, v: 8 },
    ],
    actions: [{ k: "play", n: "Хугацааг гүйлгэх", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хугацаа, сая жил", y: "Шилжилт D, км", type: "line", xr: [0, 20], series: [{ n: "D = v·t", c: "#dc2626" }, { n: "Бүртгэсэн", c: "#2563eb", type: "scatter" }] },
    cols: ["Хилийн төрөл", "v, см/жил", "t, сая жил", "D, км", "Үр дүн"],
    view: { pos: [0.6, 7.2, 14.6], target: [0, 2.3, 0] },
    reset() { tm = 8; run = false; dirty = true; lastPlot = -1; X.plotClear(); X.result(null); X.act("play", { n: "Хугацааг гүйлгэх", icon: "play", on: false }); X.plotSet(0, [[0, 0], [20, 5 * 20 * 10]]); },
    onParam(k, v) { if (k === "t") tm = +v; else if (k === "type") X.step(0); else X.step(4); if (!run) X.plotSet(0, [[0, 0], [20, +X.p.v * 200]]); dirty = true; },
    onAction(k) {
      if (k === "play") { if (!run && tm >= 19.99) tm = 0; if (!run) { tm = tm > 19.5 ? 0 : tm; } run = !run; if (run) { tm = 0; lastPlot = -1; X.plotSet(0, []); X.result(null); } X.act("play", { n: run ? "Зогсоох" : "Хугацааг гүйлгэх", icon: run ? "pause" : "play", on: run }); X.step(1); }
      else if (k === "rec") { build(); X.row([TY[X.p.type].split(" (")[0], +X.p.v, +tm.toFixed(1), +res.D.toFixed(0), res.out]); X.plot(1, +tm.toFixed(1), +res.D.toFixed(0)); X.step(2); X.step(3); X.result(concl()); if (new Set(X.rows.map((r) => r[0])).size >= 3) X.step(5); }
    },
    tick(dt, tt) {
      if (run) { tm = Math.min(20, tm + dt * 1.6); while (lastPlot + 0.5 <= tm) { lastPlot = lastPlot < 0 ? 0 : lastPlot + 0.5; X.plot(0, lastPlot, +X.p.v * lastPlot * 10); } dirty = true;
        if (tm >= 20) { run = false; X.act("play", { n: "Хугацааг гүйлгэх", icon: "play", on: false }); build(); X.result(concl()); } }
      const sp = (run ? 0.5 : 0.12) * (+X.p.v / 5) * dt, type = X.p.type;
      if (type === "oc") { A.arr.userData.tex.offset.x -= sp; A.mag.forEach((m, i) => { const f = (tt * 0.25 + i / 3) % 1; m.visible = !!A.vv; m.position.set(0.62 + 0.25 * f, YM + 0.32 - 0.5 + 0.7 * f, HZ - 0.02 - i * 0.03); }); }
      else if (type === "cc") { B.tl.userData.tex.offset.x -= sp; B.tr.userData.tex.offset.x -= sp; }
      else if (type === "div") { D.al.userData.tex.offset.x -= sp; D.ar.userData.tex.offset.x -= sp; D.up.material.emissiveIntensity = 1.4 + 0.5 * Math.sin(tt * 3); }
      else { E.b.userData.ar.userData.tex.offset.x -= sp; E.f.userData.ar.userData.tex.offset.x -= sp; }
      for (let i = 0; i < NE; i++) { const e = EQ[i]; if (!e.on) m4.makeScale(0, 0, 0); else { const s = 0.35 + 0.9 * Math.max(0, Math.sin(tt * (run ? 5 : 2.2) + e.ph)) ** 6; m4.makeScale(s, s, s); m4.setPosition(e.x, e.y, e.z); } eq.setMatrixAt(i, m4); }
      eq.instanceMatrix.needsUpdate = true;
      if (dirty && g10(dt)) { dirty = false; if (run) X.setParam("t", Math.round(tm * 2) / 2); build(); }
    },
    read() { const r = calc(X.p.type, +X.p.v, tm), o = [["Хугацаа", tm.toFixed(1), "сая жил"], ["Хурд", (+X.p.v).toFixed(1), "см/жил"], ["Шилжилт D", r.D.toFixed(0), "км"]];
      if (X.p.type === "oc") o.push(["Слэбийн гүн", r.depth.toFixed(0), "км"], ["Галт уул", r.volc ? "идэвхтэй" : "үгүй"]); else if (X.p.type === "cc") o.push(["Уулын өндөр", r.e.toFixed(1), "км"], ["Үндэс", r.root.toFixed(0), "км"], ["Бүсийн өргөн", r.W.toFixed(0), "км"]); else if (X.p.type === "div") o.push(["Далайн өргөн", r.D.toFixed(0), "км"], ["Захын гүн", r.depth.toFixed(1), "км"]); else o.push(["Зам, голын зөрүү", r.D.toFixed(0), "км"]); return o; },
    busy: () => run,
    snap: () => ({ t: +tm.toFixed(2), r: run }),
    load(s) { if (!s) return; tm = s.t ?? tm; run = !!s.r; dirty = true; X.act("play", { n: run ? "Зогсоох" : "Хугацааг гүйлгэх", icon: run ? "pause" : "play", on: run }); },
  };
};

/* @@QUAKE@@ */

L.sim("map", (X, mode, sub) => (MAP[mode] || MAP.scale)(X, sub));
L.sim("weather", (X, mode, sub) => (WEA[mode] || WEA.station)(X, sub));
L.sim("quake", (X, mode, sub) => (QUA[mode] || QUA.seis)(X, sub));
})();
